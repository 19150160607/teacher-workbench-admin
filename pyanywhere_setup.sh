#!/usr/bin/env bash
# 在 PythonAnywhere 的 Bash 控制台中执行：
#   curl -sSL -x http://proxy.server:3128 \
#     https://raw.githubusercontent.com/19150160607/teacher-workbench-admin/main/pyanywhere_setup.sh | bash
#
# 作用：
#   1. 拉取管理后台代码到 ~/teacher-workbench-admin
#   2. 生成 .env（管理员密码、会话密钥、外站地址等）
#   3. 备份并重写 WSGI 配置：班级系统保留在 /，管理后台挂载到 /admin/
set -euo pipefail

USER_NAME="$(whoami)"
REPO_URL="${REPO_URL:-https://github.com/19150160607/teacher-workbench-admin.git}"
DEST="${DEST:-$HOME/teacher-workbench-admin}"
WSGI_FILE="/var/www/${USER_NAME}_pythonanywhere_com_wsgi.py"
PROXY="http://proxy.server:3128"

echo "[1/5] 准备代码目录：$DEST"
export http_proxy="$PROXY"
export https_proxy="$PROXY"
if [ -d "$DEST/.git" ]; then
  git -C "$DEST" fetch --depth 1 origin main || true
  git -C "$DEST" reset --hard origin/main || true
else
  git clone --depth 1 "$REPO_URL" "$DEST"
fi
unset http_proxy
unset https_proxy

echo "[2/5] 写入 .env"
ENV_FILE="$DEST/.env"
if [ ! -f "$ENV_FILE" ]; then
  ADMIN_PASSWORD="$(python3 -c 'import secrets;print("TWA-"+secrets.token_hex(4))')"
  SESSION_SECRET="$(python3 -c 'import secrets;print(secrets.token_hex(32))')"
  cat > "$ENV_FILE" <<EOF
ADMIN_USER=admin
ADMIN_PASSWORD=${ADMIN_PASSWORD}
SESSION_SECRET=${SESSION_SECRET}
CLASS_API_BASE=https://${USER_NAME}.pythonanywhere.com
CLASS_SITE=https://${USER_NAME}.pythonanywhere.com/
YUWEN_SITE=https://19150160607.github.io/chinese-teacher-workbench/
GITHUB_REPO=19150160607/chinese-teacher-workbench
GITHUB_BRANCH=main
GITHUB_TOKEN=
OUTBOUND_PROXY=${PROXY}
EOF
  chmod 600 "$ENV_FILE"
  echo "  已生成 .env"
else
  echo "  .env 已存在，保留原配置"
fi

echo "[3/5] 备份并写入 WSGI 配置"
if [ -f "$WSGI_FILE" ] && [ ! -f "${WSGI_FILE}.bak" ]; then
  cp "$WSGI_FILE" "${WSGI_FILE}.bak"
  echo "  原 WSGI 已备份到 ${WSGI_FILE}.bak"
fi

cat > "$WSGI_FILE" <<EOF
# -*- coding: utf-8 -*-
# 由 pyanywhere_setup.sh 生成
# 班级系统保留在 /，管理后台挂载在 /admin/
import os
import sys
import importlib.util

USER_NAME = "${USER_NAME}"
CLASS_DIR = os.path.expanduser(os.environ.get("CTWB_PROJECT_DIR") or "~/classworkbench")
if CLASS_DIR not in sys.path:
    sys.path.insert(0, CLASS_DIR)
os.environ.setdefault("CTWB_ENV", "production")
os.environ.setdefault("CTWB_ALLOW_REGISTER", "0")
os.environ.setdefault("CTWB_DATA_DIR", os.path.join(CLASS_DIR, "server", "data"))

from server.wsgi import application as class_application  # noqa: E402

ADMIN_DIR = os.path.expanduser("~/teacher-workbench-admin")
_spec = importlib.util.spec_from_file_location(
    "twa_admin_server", os.path.join(ADMIN_DIR, "server.py")
)
_admin_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_admin_mod)
admin_application = _admin_mod.app
# 让后台在进程内直接调用班级系统，避免单进程下的自请求死锁
if hasattr(_admin_mod, "set_class_wsgi_app"):
    _admin_mod.set_class_wsgi_app(class_application)


def application(environ, start_response):
    path = environ.get("PATH_INFO") or "/"
    if path == "/admin":
        start_response(
            "301 Moved Permanently",
            [("Location", "/admin/"), ("Content-Type", "text/plain; charset=utf-8")],
        )
        return [b"Redirecting to /admin/"]
    if path == "/admin/" or path.startswith("/admin/"):
        env = environ.copy()
        env["SCRIPT_NAME"] = environ.get("SCRIPT_NAME", "") + "/admin"
        env["PATH_INFO"] = path[len("/admin"):] or "/"
        return admin_application(env, start_response)
    return class_application(environ, start_response)
EOF

echo "[4/5] 配置完成"
echo "  管理后台地址: https://${USER_NAME}.pythonanywhere.com/admin/"
echo "  管理员账号: admin"
echo -n "  管理员密码: "
grep -E '^ADMIN_PASSWORD=' "$ENV_FILE" | head -n1 | cut -d= -f2-
echo ""
echo "[5/5] 请到 Web 页面点击 Reload 按钮重载应用"
