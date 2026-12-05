/*
 * 教师工作台统一管理后台 · 服务端
 * - 管理员登录（HMAC 签名令牌，无状态）
 * - 代理班级管理系统 API（规避浏览器跨域限制）
 * - 代理 GitHub 仓库 API（浏览、编辑、提交语文教师工作台源码）
 */
'use strict';

const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

/* 读取同目录 .env（若存在），已存在的环境变量优先 */
try {
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    fs.readFileSync(envFile, 'utf8').split(/\r?\n/).forEach(line => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) return;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      process.env[m[1]] = v;
    });
  }
} catch (e) { /* 忽略 .env 读取错误 */ }

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || crypto.randomBytes(6).toString('hex');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const CLASS_API_BASE = (process.env.CLASS_API_BASE || 'https://wangziheng.pythonanywhere.com').replace(/\/+$/, '');
const CLASS_SITE = process.env.CLASS_SITE || CLASS_API_BASE + '/';
const YUWEN_SITE = process.env.YUWEN_SITE || 'https://19150160607.github.io/chinese-teacher-workbench/';
const GITHUB_REPO = process.env.GITHUB_REPO || '19150160607/chinese-teacher-workbench';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const TOKEN_TTL = 12 * 60 * 60 * 1000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

/* ---------------- 管理员令牌 ---------------- */
const b64url = buf => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = str => Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

function signToken(payload) {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac('sha256', SESSION_SECRET).update(body).digest());
  return body + '.' + sig;
}

function verifyToken(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const [body, sig] = token.split('.');
  const expect = b64url(crypto.createHmac('sha256', SESSION_SECRET).update(body).digest());
  if (!sig || sig.length !== expect.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try {
    const payload = JSON.parse(unb64url(body).toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const auth = req.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: '登录已失效，请重新登录' });
  req.admin = payload;
  next();
}

/* 登录失败次数限制，防止暴力破解 */
const attempts = new Map();
function guardLogin(ip) {
  const now = Date.now();
  const rec = attempts.get(ip) || { count: 0, first: now };
  if (now - rec.first > 10 * 60 * 1000) {
    rec.count = 0;
    rec.first = now;
  }
  rec.count += 1;
  attempts.set(ip, rec);
  return rec.count <= 12;
}

/* ---------------- 工具 ---------------- */
async function fetchJson(url, options = {}, timeout = 15000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, Object.assign({}, options, { signal: ctl.signal }));
    const text = await r.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch (e) { json = { raw: text.slice(0, 500) }; }
    return { ok: r.ok, status: r.status, json };
  } finally {
    clearTimeout(timer);
  }
}

function githubHeaders() {
  const h = {
    'User-Agent': 'teacher-workbench-admin',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (GITHUB_TOKEN) h.Authorization = 'Bearer ' + GITHUB_TOKEN;
  return h;
}

function ghUrl(p) {
  return 'https://api.github.com' + p;
}

async function ghGet(p) {
  return fetchJson(ghUrl(p), { headers: githubHeaders() });
}

const encodeRepoPath = p => String(p || '').split('/').filter(Boolean).map(encodeURIComponent).join('/');

/* ---------------- 管理员登录 ---------------- */
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!guardLogin(ip)) return res.status(429).json({ message: '登录尝试过于频繁，请 10 分钟后再试' });
  const { username, password } = req.body || {};
  const okUser = String(username || '') === ADMIN_USER;
  const okPwd = String(password || '') === ADMIN_PASSWORD;
  if (!okUser || !okPwd) return res.status(401).json({ message: '账号或密码错误' });
  const token = signToken({ sub: ADMIN_USER, exp: Date.now() + TOKEN_TTL });
  res.json({ token, user: { username: ADMIN_USER } });
});

app.get('/api/admin/session', requireAdmin, (req, res) => {
  res.json({ user: { username: req.admin.sub } });
});

/* ---------------- 班级管理系统代理 ---------------- */
app.post('/api/admin/class/login', requireAdmin, async (req, res) => {
  const { name, password } = req.body || {};
  if (!name || !password) return res.status(400).json({ message: '请填写教师姓名和密码' });
  try {
    const r = await fetchJson(CLASS_API_BASE + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: String(name), password: String(password) })
    });
    if (!r.ok) return res.status(r.status).json({ message: (r.json && r.json.message) || '班级系统登录失败' });
    res.json({ token: r.json.token, user: r.json.user });
  } catch (e) {
    res.status(502).json({ message: '无法连接班级管理系统，请稍后重试' });
  }
});

function classAuth(req) {
  const t = req.get('x-class-token') || '';
  return t;
}

app.get('/api/admin/class/db', requireAdmin, async (req, res) => {
  const token = classAuth(req);
  if (!token) return res.status(401).json({ message: '尚未连接班级管理系统' });
  try {
    const r = await fetchJson(CLASS_API_BASE + '/api/db', {
      headers: { Authorization: 'Bearer ' + token }
    });
    if (!r.ok) return res.status(r.status).json({ message: (r.json && r.json.message) || '读取班级数据失败' });
    res.json({ data: r.json.data || null, version: r.json.version || 0 });
  } catch (e) {
    res.status(502).json({ message: '无法连接班级管理系统，请稍后重试' });
  }
});

app.put('/api/admin/class/db', requireAdmin, async (req, res) => {
  const token = classAuth(req);
  if (!token) return res.status(401).json({ message: '尚未连接班级管理系统' });
  if (!req.body || typeof req.body.data !== 'object' || req.body.data === null) {
    return res.status(400).json({ message: '数据格式不正确' });
  }
  try {
    const r = await fetchJson(CLASS_API_BASE + '/api/db', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ data: req.body.data })
    });
    if (!r.ok) return res.status(r.status).json({ message: (r.json && r.json.message) || '保存班级数据失败' });
    res.json({ ok: true, version: (r.json && r.json.version) || 0 });
  } catch (e) {
    res.status(502).json({ message: '无法连接班级管理系统，请稍后重试' });
  }
});

/* ---------------- GitHub 仓库 ---------------- */
app.get('/api/admin/github/overview', requireAdmin, async (req, res) => {
  try {
    const repoReq = ghGet('/repos/' + GITHUB_REPO);
    const commitReq = ghGet('/repos/' + GITHUB_REPO + '/commits?sha=' + encodeURIComponent(GITHUB_BRANCH) + '&per_page=1');
    const pagesReq = ghGet('/repos/' + GITHUB_REPO + '/pages');
    const [repoR, commitR, pagesR] = await Promise.all([repoReq, commitReq, pagesReq]);
    if (!repoR.ok) {
      return res.status(repoR.status === 404 ? 404 : 502).json({
        message: repoR.status === 404 ? '仓库不存在或无权访问' : '读取 GitHub 仓库失败',
        configured: !!GITHUB_TOKEN
      });
    }
    const repo = repoR.json;
    const latest = Array.isArray(commitR.json) && commitR.json[0] ? commitR.json[0] : null;
    res.json({
      configured: !!GITHUB_TOKEN,
      repo: {
        full_name: repo.full_name,
        description: repo.description,
        html_url: repo.html_url,
        default_branch: repo.default_branch,
        updated_at: repo.updated_at,
        stargazers_count: repo.stargazers_count,
        private: repo.private
      },
      branch: GITHUB_BRANCH,
      latestCommit: latest ? {
        sha: latest.sha,
        short: String(latest.sha).slice(0, 7),
        message: latest.commit && latest.commit.message,
        date: latest.commit && latest.commit.author && latest.commit.author.date,
        author: (latest.commit && latest.commit.author && latest.commit.author.name) || (latest.author && latest.author.login) || '',
        url: latest.html_url
      } : null,
      pages: pagesR.ok && pagesR.json ? { status: pagesR.json.status, url: pagesR.json.html_url } : null,
      siteUrl: YUWEN_SITE
    });
  } catch (e) {
    res.status(502).json({ message: '读取 GitHub 仓库失败，请检查网络' });
  }
});

app.get('/api/admin/github/commits', requireAdmin, async (req, res) => {
  const limit = Math.min(Number(req.query.per_page) || 10, 30);
  try {
    const r = await ghGet('/repos/' + GITHUB_REPO + '/commits?sha=' + encodeURIComponent(GITHUB_BRANCH) + '&per_page=' + limit);
    if (!r.ok) return res.status(r.status).json({ message: '读取提交记录失败' });
    res.json((r.json || []).map(c => ({
      sha: c.sha,
      short: String(c.sha).slice(0, 7),
      message: c.commit && c.commit.message,
      date: c.commit && c.commit.author && c.commit.author.date,
      author: (c.commit && c.commit.author && c.commit.author.name) || (c.author && c.author.login) || '',
      url: c.html_url
    })));
  } catch (e) {
    res.status(502).json({ message: '读取提交记录失败' });
  }
});

app.get('/api/admin/github/tree', requireAdmin, async (req, res) => {
  const dir = String(req.query.path || '').replace(/^\/+|\/+$/g, '');
  try {
    const r = await ghGet('/repos/' + GITHUB_REPO + '/contents/' + encodeRepoPath(dir) + '?ref=' + encodeURIComponent(GITHUB_BRANCH));
    if (!r.ok) return res.status(r.status).json({ message: r.status === 404 ? '目录不存在' : '读取目录失败' });
    if (!Array.isArray(r.json)) return res.status(400).json({ message: '该路径不是目录' });
    res.json({
      path: dir,
      entries: r.json.map(it => ({
        name: it.name,
        path: it.path,
        type: it.type,
        size: it.size
      })).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1))
    });
  } catch (e) {
    res.status(502).json({ message: '读取目录失败' });
  }
});

app.get('/api/admin/github/file', requireAdmin, async (req, res) => {
  const filePath = String(req.query.path || '').replace(/^\/+/, '');
  if (!filePath) return res.status(400).json({ message: '缺少文件路径' });
  try {
    const r = await ghGet('/repos/' + GITHUB_REPO + '/contents/' + encodeRepoPath(filePath) + '?ref=' + encodeURIComponent(GITHUB_BRANCH));
    if (!r.ok) return res.status(r.status).json({ message: r.status === 404 ? '文件不存在' : '读取文件失败' });
    const it = r.json;
    if (Array.isArray(it)) return res.status(400).json({ message: '该路径是目录，不是文件' });
    if (it.size > 1024 * 512) return res.status(400).json({ message: '文件过大（超过 512KB），请直接在 GitHub 上编辑' });
    const binary = /\.(png|jpe?g|gif|webp|ico|pdf|zip|docx?|xlsx?)$/i.test(filePath);
    res.json({
      path: it.path,
      name: it.name,
      sha: it.sha,
      size: it.size,
      binary,
      content: binary ? '' : Buffer.from(it.content || '', 'base64').toString('utf8')
    });
  } catch (e) {
    res.status(502).json({ message: '读取文件失败' });
  }
});

app.put('/api/admin/github/file', requireAdmin, async (req, res) => {
  if (!GITHUB_TOKEN) return res.status(400).json({ message: '未配置 GITHUB_TOKEN，无法在线提交修改' });
  const { path: filePath, content, sha, message } = req.body || {};
  if (!filePath || typeof content !== 'string') return res.status(400).json({ message: '参数不完整' });
  try {
    const body = {
      message: message || ('管理后台更新 ' + filePath),
      content: Buffer.from(content, 'utf8').toString('base64'),
      branch: GITHUB_BRANCH
    };
    if (sha) body.sha = sha;
    const r = await fetchJson(ghUrl('/repos/' + GITHUB_REPO + '/contents/' + encodeRepoPath(filePath)), {
      method: 'PUT',
      headers: Object.assign({ 'Content-Type': 'application/json' }, githubHeaders()),
      body: JSON.stringify(body)
    });
    if (!r.ok) {
      return res.status(r.status).json({
        message: (r.json && r.json.message) || '提交失败，请检查 Token 权限',
        detail: r.json && r.json.errors
      });
    }
    res.json({
      ok: true,
      commit: {
        sha: r.json.commit && r.json.commit.sha,
        short: r.json.commit ? String(r.json.commit.sha).slice(0, 7) : '',
        url: r.json.commit && r.json.commit.html_url
      }
    });
  } catch (e) {
    res.status(502).json({ message: '提交失败，请检查网络' });
  }
});

/* ---------------- 总览 ---------------- */
app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  const result = {
    admin: { ok: true, time: new Date().toISOString() },
    classSystem: { ok: false },
    yuwen: { ok: false }
  };
  const [health, repoR, commitR] = await Promise.all([
    fetchJson(CLASS_API_BASE + '/api/health', {}, 10000).catch(() => null),
    ghGet('/repos/' + GITHUB_REPO).catch(() => null),
    ghGet('/repos/' + GITHUB_REPO + '/commits?sha=' + encodeURIComponent(GITHUB_BRANCH) + '&per_page=1').catch(() => null)
  ]);
  if (health && health.ok) {
    result.classSystem = Object.assign({ ok: true, siteUrl: CLASS_SITE }, health.json || {});
  }
  if (repoR && repoR.ok) {
    const repo = repoR.json;
    const latest = commitR && commitR.ok && Array.isArray(commitR.json) && commitR.json[0] ? commitR.json[0] : null;
    result.yuwen = {
      ok: true,
      siteUrl: YUWEN_SITE,
      repo: {
        full_name: repo.full_name,
        html_url: repo.html_url,
        default_branch: repo.default_branch,
        updated_at: repo.updated_at,
        stargazers_count: repo.stargazers_count
      },
      latestCommit: latest ? {
        sha: latest.sha,
        short: String(latest.sha).slice(0, 7),
        message: latest.commit && latest.commit.message,
        date: latest.commit && latest.commit.author && latest.commit.author.date,
        author: (latest.commit && latest.commit.author && latest.commit.author.name) || '',
        url: latest.html_url
      } : null
    };
  }
  res.json(result);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'teacher-workbench-admin', time: new Date().toISOString() });
});

/* 前端路由回退 */
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: '接口不存在' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('  教师工作台统一管理后台已启动');
    console.log('  访问地址: http://localhost:' + PORT);
    console.log('  管理员账号: ' + ADMIN_USER);
    if (!process.env.ADMIN_PASSWORD) {
      console.log('  初始密码(随机生成): ' + ADMIN_PASSWORD);
      console.log('  提示: 通过环境变量 ADMIN_PASSWORD 设置固定密码');
    }
    console.log('  GitHub 在线编辑: ' + (GITHUB_TOKEN ? '已启用' : '未配置 GITHUB_TOKEN（只读）'));
    console.log('');
  });
}

module.exports = app;
