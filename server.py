# -*- coding: utf-8 -*-
"""
教师工作台统一管理后台 · Python 服务端（PythonAnywhere WSGI 部署版）

功能与 Node 版保持一致：
- 管理员登录（HMAC-SHA256 无状态令牌）
- 代理班级管理系统 API（规避浏览器跨域限制）
- 代理 GitHub 仓库 API（浏览、编辑、提交语文教师工作台源码）

本地运行：python3 server.py
PythonAnywhere：由 wsgi.py 暴露 application
"""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from functools import wraps
from urllib.parse import quote, urlparse

import requests
from flask import Flask, g, jsonify, request, send_from_directory

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")


def load_env():
    """读取同目录 .env（若存在），已存在的环境变量优先。"""
    path = os.path.join(BASE_DIR, ".env")
    if not os.path.exists(path):
        return
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                m = re.match(r"^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$", line)
                if not m or m.group(1) in os.environ:
                    continue
                value = m.group(2).strip()
                if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                    value = value[1:-1]
                os.environ[m.group(1)] = value
    except OSError:
        pass


load_env()


def read_admin_password():
    """未配置 ADMIN_PASSWORD 时生成一次并持久化，避免多进程/重载后密码变化。"""
    pwd = os.environ.get("ADMIN_PASSWORD")
    if pwd:
        return pwd
    pwd_file = os.path.join(BASE_DIR, ".admin_password")
    try:
        if os.path.exists(pwd_file):
            with open(pwd_file, "r", encoding="utf-8") as f:
                saved = f.read().strip()
            if saved:
                return saved
        pwd = secrets.token_hex(6)
        with open(pwd_file, "w", encoding="utf-8") as f:
            f.write(pwd)
        os.chmod(pwd_file, 0o600)
        return pwd
    except OSError:
        return secrets.token_hex(6)


ADMIN_USER = os.environ.get("ADMIN_USER") or "admin"
ADMIN_PASSWORD = read_admin_password()
SESSION_SECRET = (
    os.environ.get("SESSION_SECRET")
    or hashlib.sha256(("teacher-workbench-admin:" + ADMIN_PASSWORD).encode("utf-8")).hexdigest()
)
CLASS_API_BASE = (os.environ.get("CLASS_API_BASE") or "https://wangziheng.pythonanywhere.com").rstrip("/")
CLASS_SITE = os.environ.get("CLASS_SITE") or CLASS_API_BASE + "/"
YUWEN_SITE = os.environ.get("YUWEN_SITE") or "https://19150160607.github.io/chinese-teacher-workbench/"
GITHUB_REPO = os.environ.get("GITHUB_REPO") or "19150160607/chinese-teacher-workbench"
GITHUB_BRANCH = os.environ.get("GITHUB_BRANCH") or "main"
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN") or ""
TOKEN_TTL_MS = 12 * 60 * 60 * 1000
OUTBOUND_PROXY = (os.environ.get("OUTBOUND_PROXY") or "").strip()
PROXIES = {"http": OUTBOUND_PROXY, "https": OUTBOUND_PROXY} if OUTBOUND_PROXY else None

# 进程内调用班级系统（同一 PythonAnywhere 单进程部署时避免自请求死锁）
_class_wsgi_app = None


def set_class_wsgi_app(wsgi_app):
    """由 WSGI 入口注入班级系统的 WSGI 应用。"""
    global _class_wsgi_app
    _class_wsgi_app = wsgi_app


def call_class_inprocess(url, method, headers, body):
    from werkzeug.test import Client
    from werkzeug.wrappers import Response

    path = url[len(CLASS_API_BASE):] or "/"
    hdrs = dict(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        hdrs.setdefault("Content-Type", "application/json")
    resp = Client(_class_wsgi_app, Response).open(path, method=method, headers=hdrs, data=data)
    text = resp.get_data(as_text=True)
    try:
        payload = json.loads(text) if text else None
    except ValueError:
        payload = {"raw": text[:500]}
    return {"ok": resp.status_code < 400, "status": resp.status_code, "json": payload}


app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024


# ---------------- 通用工具 ----------------

def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def b64url(data):
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def b64url_decode(text):
    text += "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text.encode("ascii"))


def sign_token(payload):
    body = b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = b64url(hmac.new(SESSION_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest())
    return body + "." + sig


def verify_token(token):
    if not token or "." not in token:
        return None
    body, sig = token.split(".", 1)
    expect = b64url(hmac.new(SESSION_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest())
    if not sig or not hmac.compare_digest(sig, expect):
        return None
    try:
        payload = json.loads(b64url_decode(body).decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return None
    if not payload.get("exp") or payload["exp"] < time.time() * 1000:
        return None
    return payload


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        token = auth[7:] if auth.startswith("Bearer ") else ""
        payload = verify_token(token)
        if not payload:
            return jsonify(message="登录已失效，请重新登录"), 401
        g.admin = payload
        return fn(*args, **kwargs)

    return wrapper


_attempts = {}
_attempts_lock = threading.Lock()


def guard_login(ip):
    """同一 IP 10 分钟内最多 12 次登录尝试。"""
    now = time.time()
    with _attempts_lock:
        rec = _attempts.get(ip) or {"count": 0, "first": now}
        if now - rec["first"] > 10 * 60:
            rec["count"] = 0
            rec["first"] = now
        rec["count"] += 1
        _attempts[ip] = rec
        return rec["count"] <= 12


def client_ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    return forwarded.split(",")[0].strip() if forwarded else (request.remote_addr or "unknown")


def proxies_for(url):
    """仅对外部站点使用出站代理；同域（PythonAnywhere 本机）直连。"""
    if not PROXIES:
        return None
    host = (urlparse(url).hostname or "").lower()
    if host.endswith("pythonanywhere.com"):
        return None
    return PROXIES


def fetch_json(url, method="GET", headers=None, body=None, timeout=15):
    """返回 {ok, status, json}；网络错误返回 None。"""
    if _class_wsgi_app is not None and url.startswith(CLASS_API_BASE + "/"):
        try:
            return call_class_inprocess(url, method, headers, body)
        except Exception:
            return None
    try:
        resp = requests.request(
            method,
            url,
            headers=headers,
            json=body,
            timeout=timeout,
            proxies=proxies_for(url),
        )
    except requests.RequestException:
        return None
    text = resp.text
    try:
        data = json.loads(text) if text else None
    except ValueError:
        data = {"raw": text[:500]}
    return {"ok": resp.status_code < 400, "status": resp.status_code, "json": data}


def upstream_message(result, fallback):
    data = result.get("json") if result else None
    if isinstance(data, dict) and data.get("message"):
        return data["message"]
    return fallback


def github_headers():
    headers = {
        "User-Agent": "teacher-workbench-admin",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = "Bearer " + GITHUB_TOKEN
    return headers


def gh_get(path, timeout=15):
    return fetch_json("https://api.github.com" + path, headers=github_headers(), timeout=timeout)


def encode_repo_path(path):
    return "/".join(quote(seg, safe="") for seg in str(path or "").split("/") if seg)


def no_store(response):
    if request.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-store"
    return response


app.after_request(no_store)


@app.errorhandler(413)
def payload_too_large(_e):
    return jsonify(message="请求内容过大"), 413


# ---------------- 管理员登录 ----------------

@app.post("/api/admin/login")
def admin_login():
    if not guard_login(client_ip()):
        return jsonify(message="登录尝试过于频繁，请 10 分钟后再试"), 429
    body = request.get_json(silent=True) or {}
    username = str(body.get("username") or "")
    password = str(body.get("password") or "")
    ok_user = hmac.compare_digest(username.encode("utf-8"), ADMIN_USER.encode("utf-8"))
    ok_pwd = hmac.compare_digest(password.encode("utf-8"), ADMIN_PASSWORD.encode("utf-8"))
    if not ok_user or not ok_pwd:
        return jsonify(message="账号或密码错误"), 401
    token = sign_token({"sub": ADMIN_USER, "exp": int(time.time() * 1000) + TOKEN_TTL_MS})
    return jsonify(token=token, user={"username": ADMIN_USER})


@app.get("/api/admin/session")
@require_admin
def admin_session():
    return jsonify(user={"username": g.admin.get("sub")})


# ---------------- 班级管理系统代理 ----------------

@app.post("/api/admin/class/login")
@require_admin
def class_login():
    body = request.get_json(silent=True) or {}
    name = body.get("name")
    password = body.get("password")
    if not name or not password:
        return jsonify(message="请填写教师姓名和密码"), 400
    result = fetch_json(
        CLASS_API_BASE + "/api/login",
        method="POST",
        headers={"Content-Type": "application/json"},
        body={"name": str(name), "password": str(password)},
    )
    if result is None:
        return jsonify(message="无法连接班级管理系统，请稍后重试"), 502
    if not result["ok"]:
        return jsonify(message=upstream_message(result, "班级系统登录失败")), result["status"]
    data = result["json"] or {}
    return jsonify(token=data.get("token"), user=data.get("user"))


@app.get("/api/admin/class/db")
@require_admin
def class_get_db():
    token = request.headers.get("X-Class-Token", "")
    if not token:
        return jsonify(message="尚未连接班级管理系统"), 401
    result = fetch_json(CLASS_API_BASE + "/api/db", headers={"Authorization": "Bearer " + token})
    if result is None:
        return jsonify(message="无法连接班级管理系统，请稍后重试"), 502
    if not result["ok"]:
        return jsonify(message=upstream_message(result, "读取班级数据失败")), result["status"]
    data = result["json"] or {}
    return jsonify(data=data.get("data"), version=data.get("version") or 0)


@app.put("/api/admin/class/db")
@require_admin
def class_put_db():
    token = request.headers.get("X-Class-Token", "")
    if not token:
        return jsonify(message="尚未连接班级管理系统"), 401
    body = request.get_json(silent=True) or {}
    data = body.get("data")
    if not isinstance(data, dict):
        return jsonify(message="数据格式不正确"), 400
    result = fetch_json(
        CLASS_API_BASE + "/api/db",
        method="PUT",
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + token},
        body={"data": data},
    )
    if result is None:
        return jsonify(message="无法连接班级管理系统，请稍后重试"), 502
    if not result["ok"]:
        return jsonify(message=upstream_message(result, "保存班级数据失败")), result["status"]
    payload = result["json"] or {}
    return jsonify(ok=True, version=payload.get("version") or 0)


# ---------------- GitHub 仓库 ----------------

@app.get("/api/admin/github/overview")
@require_admin
def github_overview():
    with ThreadPoolExecutor(max_workers=3) as pool:
        repo_f = pool.submit(gh_get, "/repos/" + GITHUB_REPO)
        commit_f = pool.submit(
            gh_get,
            "/repos/" + GITHUB_REPO + "/commits?sha=" + quote(GITHUB_BRANCH, safe="") + "&per_page=1",
        )
        pages_f = pool.submit(gh_get, "/repos/" + GITHUB_REPO + "/pages")
        repo_r, commit_r, pages_r = repo_f.result(), commit_f.result(), pages_f.result()

    if repo_r is None:
        return jsonify(message="读取 GitHub 仓库失败，请检查网络", configured=bool(GITHUB_TOKEN)), 502
    if not repo_r["ok"]:
        status = 404 if repo_r["status"] == 404 else 502
        message = "仓库不存在或无权访问" if status == 404 else "读取 GitHub 仓库失败"
        return jsonify(message=message, configured=bool(GITHUB_TOKEN)), status

    repo = repo_r["json"] or {}
    latest = None
    if commit_r and commit_r["ok"] and isinstance(commit_r["json"], list) and commit_r["json"]:
        latest = commit_r["json"][0]
    pages = None
    if pages_r and pages_r["ok"] and isinstance(pages_r["json"], dict):
        pages = {"status": pages_r["json"].get("status"), "url": pages_r["json"].get("html_url")}

    return jsonify(
        configured=bool(GITHUB_TOKEN),
        repo={
            "full_name": repo.get("full_name"),
            "description": repo.get("description"),
            "html_url": repo.get("html_url"),
            "default_branch": repo.get("default_branch"),
            "updated_at": repo.get("updated_at"),
            "stargazers_count": repo.get("stargazers_count"),
            "private": repo.get("private"),
        },
        branch=GITHUB_BRANCH,
        latestCommit=format_commit(latest),
        pages=pages,
        siteUrl=YUWEN_SITE,
    )


@app.get("/api/admin/github/commits")
@require_admin
def github_commits():
    try:
        limit = min(int(request.args.get("per_page") or 10), 30)
    except ValueError:
        limit = 10
    result = gh_get(
        "/repos/" + GITHUB_REPO + "/commits?sha=" + quote(GITHUB_BRANCH, safe="") + "&per_page=" + str(limit)
    )
    if result is None:
        return jsonify(message="读取提交记录失败"), 502
    if not result["ok"]:
        return jsonify(message="读取提交记录失败"), result["status"]
    commits = result["json"] if isinstance(result["json"], list) else []
    return jsonify([format_commit(c) for c in commits])


def format_commit(item):
    if not item:
        return None
    commit = item.get("commit") or {}
    author = commit.get("author") or {}
    return {
        "sha": item.get("sha"),
        "short": str(item.get("sha") or "")[:7],
        "message": commit.get("message"),
        "date": author.get("date"),
        "author": author.get("name") or ((item.get("author") or {}).get("login") or ""),
        "url": item.get("html_url"),
    }


@app.get("/api/admin/github/tree")
@require_admin
def github_tree():
    directory = str(request.args.get("path") or "").strip("/")
    result = gh_get(
        "/repos/" + GITHUB_REPO + "/contents/" + encode_repo_path(directory)
        + "?ref=" + quote(GITHUB_BRANCH, safe="")
    )
    if result is None:
        return jsonify(message="读取目录失败"), 502
    if not result["ok"]:
        return jsonify(message="目录不存在" if result["status"] == 404 else "读取目录失败"), result["status"]
    if not isinstance(result["json"], list):
        return jsonify(message="该路径不是目录"), 400
    entries = [
        {"name": it.get("name"), "path": it.get("path"), "type": it.get("type"), "size": it.get("size")}
        for it in result["json"]
    ]
    entries.sort(key=lambda e: (0 if e["type"] == "dir" else 1, (e["name"] or "").lower()))
    return jsonify(path=directory, entries=entries)


@app.get("/api/admin/github/file")
@require_admin
def github_file():
    file_path = str(request.args.get("path") or "").lstrip("/")
    if not file_path:
        return jsonify(message="缺少文件路径"), 400
    result = gh_get(
        "/repos/" + GITHUB_REPO + "/contents/" + encode_repo_path(file_path)
        + "?ref=" + quote(GITHUB_BRANCH, safe="")
    )
    if result is None:
        return jsonify(message="读取文件失败"), 502
    if not result["ok"]:
        return jsonify(message="文件不存在" if result["status"] == 404 else "读取文件失败"), result["status"]
    item = result["json"]
    if isinstance(item, list):
        return jsonify(message="该路径是目录，不是文件"), 400
    if (item.get("size") or 0) > 512 * 1024:
        return jsonify(message="文件过大（超过 512KB），请直接在 GitHub 上编辑"), 400
    binary = bool(re.search(r"\.(png|jpe?g|gif|webp|ico|pdf|zip|docx?|xlsx?)$", file_path, re.IGNORECASE))
    content = ""
    if not binary:
        try:
            content = base64.b64decode(item.get("content") or "").decode("utf-8")
        except (ValueError, UnicodeDecodeError):
            content = ""
    return jsonify(
        path=item.get("path"),
        name=item.get("name"),
        sha=item.get("sha"),
        size=item.get("size"),
        binary=binary,
        content=content,
    )


@app.put("/api/admin/github/file")
@require_admin
def github_file_update():
    if not GITHUB_TOKEN:
        return jsonify(message="未配置 GITHUB_TOKEN，无法在线提交修改"), 400
    body = request.get_json(silent=True) or {}
    file_path = body.get("path")
    content = body.get("content")
    if not file_path or not isinstance(content, str):
        return jsonify(message="参数不完整"), 400
    payload = {
        "message": body.get("message") or ("管理后台更新 " + file_path),
        "content": base64.b64encode(content.encode("utf-8")).decode("ascii"),
        "branch": GITHUB_BRANCH,
    }
    if body.get("sha"):
        payload["sha"] = body["sha"]
    result = fetch_json(
        "https://api.github.com/repos/" + GITHUB_REPO + "/contents/" + encode_repo_path(file_path),
        method="PUT",
        headers=dict(github_headers(), **{"Content-Type": "application/json"}),
        body=payload,
    )
    if result is None:
        return jsonify(message="提交失败，请检查网络"), 502
    if not result["ok"]:
        data = result["json"] or {}
        return jsonify(
            message=data.get("message") or "提交失败，请检查 Token 权限",
            detail=data.get("errors"),
        ), result["status"]
    data = result["json"] or {}
    commit = data.get("commit") or {}
    return jsonify(
        ok=True,
        commit={
            "sha": commit.get("sha"),
            "short": str(commit.get("sha") or "")[:7],
            "url": commit.get("html_url"),
        },
    )


# ---------------- 总览 ----------------

@app.get("/api/admin/overview")
@require_admin
def admin_overview():
    result = {
        "admin": {"ok": True, "time": now_iso()},
        "classSystem": {"ok": False},
        "yuwen": {"ok": False},
    }
    with ThreadPoolExecutor(max_workers=3) as pool:
        health_f = pool.submit(fetch_json, CLASS_API_BASE + "/api/health", "GET", None, None, 10)
        repo_f = pool.submit(gh_get, "/repos/" + GITHUB_REPO)
        commit_f = pool.submit(
            gh_get,
            "/repos/" + GITHUB_REPO + "/commits?sha=" + quote(GITHUB_BRANCH, safe="") + "&per_page=1",
        )
        health_r, repo_r, commit_r = health_f.result(), repo_f.result(), commit_f.result()

    if health_r and health_r["ok"] and isinstance(health_r["json"], dict):
        result["classSystem"] = dict(health_r["json"], ok=True, siteUrl=CLASS_SITE)

    if repo_r and repo_r["ok"] and isinstance(repo_r["json"], dict):
        repo = repo_r["json"]
        latest = None
        if commit_r and commit_r["ok"] and isinstance(commit_r["json"], list) and commit_r["json"]:
            latest = commit_r["json"][0]
        result["yuwen"] = {
            "ok": True,
            "siteUrl": YUWEN_SITE,
            "repo": {
                "full_name": repo.get("full_name"),
                "html_url": repo.get("html_url"),
                "default_branch": repo.get("default_branch"),
                "updated_at": repo.get("updated_at"),
                "stargazers_count": repo.get("stargazers_count"),
            },
            "latestCommit": format_commit(latest),
        }
    return jsonify(result)


@app.get("/api/health")
def health():
    return jsonify(ok=True, service="teacher-workbench-admin", time=now_iso())


# ---------------- 前端静态文件与路由回退 ----------------

@app.get("/")
@app.get("/<path:path>")
def serve_frontend(path=""):
    if path.startswith("api/"):
        return jsonify(message="接口不存在"), 404
    if not path:
        path = "index.html"
    full = os.path.join(PUBLIC_DIR, path)
    if os.path.isfile(full):
        return send_from_directory(PUBLIC_DIR, path)
    return send_from_directory(PUBLIC_DIR, "index.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT") or 3000)
    print("")
    print("  教师工作台统一管理后台已启动")
    print("  访问地址: http://localhost:%d" % port)
    print("  管理员账号: " + ADMIN_USER)
    if not os.environ.get("ADMIN_PASSWORD"):
        print("  初始密码(随机生成并保存到 .admin_password): " + ADMIN_PASSWORD)
    print("  GitHub 在线编辑: " + ("已启用" if GITHUB_TOKEN else "未配置 GITHUB_TOKEN（只读）"))
    print("")
    app.run(host="0.0.0.0", port=port)
