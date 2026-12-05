/* 教师工作台 · 统一管理后台 前端 */
(function () {
  'use strict';

  /* ---------------- 基础工具 ---------------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const root = $('#app');
  const modalRoot = $('#modalRoot');
  const toastRoot = $('#toastRoot');

  const esc = s => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const uid = prefix => (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const now = () => {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  };
  const today = () => now().slice(0, 10);
  const fmtTime = s => {
    if (!s) return '—';
    return String(s).replace('T', ' ').replace(/\.\d+Z?$/, '').replace(/Z$/, '').slice(0, 19);
  };
  const fmtDate = s => (s ? String(s).slice(0, 10) : '—');
  const num = v => {
    const n = Number(v);
    return isNaN(n) ? 0 : n;
  };

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    check: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/>',
    server: '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
    code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
    git: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M18 8.5v2a3 3 0 0 1-3 3H9"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'
  };
  const icon = (name, size) => {
    const s = size || 18;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  const PAGE_KEYS = ['dashboard', 'students', 'scores', 'approvals', 'settings', 'yuwen'];

  const state = {
    token: localStorage.getItem('twa_token') || '',
    adminUser: null,
    classToken: sessionStorage.getItem('twa_class_token') || '',
    classUser: JSON.parse(sessionStorage.getItem('twa_class_user') || 'null'),
    db: null,
    dbVersion: 0,
    page: (location.hash.replace(/^#\/?/, '') || 'dashboard'),
    overview: null,
    examId: '',
    scoreTab: 'scores',
    approvalTab: 'approvals',
    ghPath: '',
    search: {}
  };
  state.page = PAGE_KEYS.indexOf(state.page) >= 0 ? state.page : 'dashboard';

  const SUBJECTS = [
    { key: 'chinese', name: '语文' },
    { key: 'math', name: '数学' },
    { key: 'english', name: '英语' },
    { key: 'physics', name: '物理' },
    { key: 'chemistry', name: '化学' },
    { key: 'biology', name: '生物' }
  ];
  const HOMEWORK_SUBJECTS = ['语文', '数学', '英语', '物理', '化学', '生物', '道德与法治', '历史', '地理', '体育', '音乐', '美术', '信息科技'];
  const APPROVAL_TYPES = ['学生请假', '家访备案', '班级活动', '外出研学', '资助申请', '调课申请'];
  const MESSAGE_TYPES = ['审批', '预警', '作业', '家校', '年级组', '德育处', '培训', '成绩', '系统'];

  /* 当前页面所在目录（支持挂载到 /admin 等子路径） */
  const API_BASE = (function () {
    let p = location.pathname;
    if (!/[^/]$/.test(p)) p = p.replace(/\/+$/, '');
    else p = p.replace(/[^/]*$/, '');
    return p.replace(/\/+$/, '');
  })();

  /* ---------------- API ---------------- */
  async function api(path, opts) {
    opts = opts || {};
    if (path.charAt(0) === '/') path = API_BASE + path;
    const headers = Object.assign({}, opts.headers || {});
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    const res = await fetch(path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    let json = null;
    try { json = await res.json(); } catch (e) { json = null; }
    if (!res.ok) {
      const err = new Error((json && json.message) || ('请求失败（' + res.status + '）'));
      err.status = res.status;
      err.detail = json && json.detail;
      throw err;
    }
    return json;
  }

  function toast(message, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .25s';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function saveClassSession(token, user) {
    state.classToken = token || '';
    state.classUser = user || null;
    if (token) sessionStorage.setItem('twa_class_token', token);
    else sessionStorage.removeItem('twa_class_token');
    if (user) sessionStorage.setItem('twa_class_user', JSON.stringify(user));
    else sessionStorage.removeItem('twa_class_user');
  }

  /* ---------------- 弹窗 ---------------- */
  function openModal(options) {
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML =
      '<div class="modal ' + (options.size || '') + '" role="dialog" aria-modal="true">' +
        '<button class="modal-close" type="button" aria-label="关闭">×</button>' +
        '<div class="modal-head"><h3>' + esc(options.title || '') + '</h3>' +
          (options.subtitle ? '<p>' + esc(options.subtitle) + '</p>' : '') + '</div>' +
        '<div class="modal-body">' + (options.body || '') + '</div>' +
        (options.footer ? '<div class="modal-foot">' + options.footer + '</div>' : '') +
      '</div>';
    modalRoot.appendChild(bd);
    const close = () => bd.remove();
    bd.addEventListener('click', e => { if (e.target === bd) close(); });
    $('.modal-close', bd).addEventListener('click', close);
    if (options.onMount) options.onMount($('.modal', bd), close);
    return { el: $('.modal', bd), close };
  }

  function confirmModal(options) {
    return new Promise(resolve => {
      const m = openModal({
        title: options.title || '请确认',
        subtitle: options.subtitle || '',
        size: 'narrow',
        body: '<div style="font-size:13.5px;line-height:1.8;color:var(--ink-2)">' + (options.message || '') +
          (options.impact ? '<div style="margin-top:10px;padding:10px 12px;background:#f8fafc;border-radius:9px;font-size:12.5px;color:var(--muted)">' + options.impact + '</div>' : '') + '</div>',
        footer: '<button class="btn" data-no>取消</button><button class="btn ' + (options.danger ? 'btn-danger' : 'btn-primary') + '" data-yes>' + esc(options.confirmText || '确定') + '</button>',
        onMount(el, close) {
          $('[data-no]', el).onclick = () => { close(); resolve(false); };
          $('[data-yes]', el).onclick = () => { close(); resolve(true); };
        }
      });
      return m;
    });
  }

  function fieldHtml(f, value) {
    const id = 'f_' + f.key;
    const label = '<label for="' + id + '">' + esc(f.label) + (f.required ? '<span class="req">*</span>' : '') + '</label>';
    let input = '';
    const v = value === undefined || value === null ? '' : value;
    if (f.type === 'textarea') {
      input = '<textarea id="' + id + '" data-field="' + f.key + '"' + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>' + esc(v) + '</textarea>';
    } else if (f.type === 'select') {
      const opts = (f.options || []).map(o => {
        const ov = Array.isArray(o) ? o[0] : o;
        const ol = Array.isArray(o) ? o[1] : o;
        return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>';
      }).join('');
      const empty = f.placeholder && !f.required ? '<option value="">' + esc(f.placeholder) + '</option>' : '';
      input = '<select id="' + id + '" data-field="' + f.key + '">' + empty + opts + '</select>';
    } else {
      input = '<input id="' + id + '" data-field="' + f.key + '" type="' + (f.type || 'text') + '" value="' + esc(v) + '"' +
        (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
        (f.readonly ? ' readonly' : '') +
        (f.min !== undefined ? ' min="' + f.min + '"' : '') +
        (f.max !== undefined ? ' max="' + f.max + '"' : '') +
        (f.step !== undefined ? ' step="' + f.step + '"' : '') + '>';
    }
    return '<div class="field ' + (f.span === 2 ? 'span-2' : '') + '">' + label + input +
      (f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '') + '</div>';
  }

  function formModal(options) {
    return new Promise(resolve => {
      const values = options.values || {};
      const body = '<form class="form-grid" id="modalForm" autocomplete="off">' +
        (options.fields || []).map(f => fieldHtml(f, values[f.key])).join('') +
        '</form><div id="formError" style="color:var(--danger);font-size:12.5px;margin-top:10px"></div>';
      const m = openModal({
        title: options.title,
        subtitle: options.subtitle,
        size: options.size || '',
        body,
        footer: '<button class="btn" data-cancel>取消</button><button class="btn btn-primary" data-ok>' + esc(options.okText || '保存') + '</button>',
        onMount(el, close) {
          const form = $('#modalForm', el);
          const errEl = $('#formError', el);
          const submit = () => {
            const out = {};
            let error = '';
            (options.fields || []).forEach(f => {
              const input = form.querySelector('[data-field="' + f.key + '"]');
              let v = input ? input.value : '';
              if (f.type === 'number' && v !== '') v = Number(v);
              if (f.required && (v === '' || v === null || v === undefined)) {
                if (!error) error = '请填写「' + f.label + '」';
              }
              out[f.key] = v;
            });
            if (!error && options.validate) error = options.validate(out);
            if (error) { errEl.textContent = error; return; }
            close();
            resolve(out);
          };
          $('[data-ok]', el).onclick = submit;
          $('[data-cancel]', el).onclick = () => { close(); resolve(null); };
          form.addEventListener('submit', e => { e.preventDefault(); submit(); });
          form.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); submit(); }
          });
          const first = form.querySelector('input:not([readonly]), textarea, select');
          if (first) setTimeout(() => first.focus(), 60);
        }
      });
      return m;
    });
  }

  /* ---------------- 登录 ---------------- */
  function renderLogin(error) {
    root.innerHTML =
      '<div class="login-page"><div class="login-card">' +
        '<div class="login-brand"><div class="login-logo">台</div>' +
          '<div><h1>教师工作台 · 管理后台</h1><p>班级管理系统 × 语文教师工作台</p></div></div>' +
        (error ? '<div class="login-error">' + esc(error) + '</div>' : '') +
        '<form id="loginForm" autocomplete="off">' +
          '<div class="field"><label for="lgUser">管理员账号</label>' +
            '<input id="lgUser" type="text" placeholder="请输入管理员账号" autocomplete="username"></div>' +
          '<div class="field"><label for="lgPwd">登录密码</label>' +
            '<input id="lgPwd" type="password" placeholder="请输入密码" autocomplete="current-password"></div>' +
          '<button class="btn btn-primary" type="submit">进入管理后台</button>' +
        '</form>' +
        '<div class="login-foot">初始账号 admin，密码由服务端环境变量 <span class="mono">ADMIN_PASSWORD</span> 设置<br>未设置时启动日志中会随机生成</div>' +
      '</div></div>';
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const username = $('#lgUser').value.trim();
      const password = $('#lgPwd').value;
      if (!username || !password) return renderLogin('请输入账号和密码');
      const btn = e.target.querySelector('button');
      btn.disabled = true;
      btn.textContent = '正在登录…';
      try {
        const r = await api('/api/admin/login', { method: 'POST', body: { username, password } });
        state.token = r.token;
        state.adminUser = r.user;
        localStorage.setItem('twa_token', r.token);
        boot();
      } catch (err) {
        renderLogin(err.message);
      }
    });
  }

  /* ---------------- 框架 ---------------- */
  const NAV = [
    { title: '总览', items: [{ key: 'dashboard', label: '数据总览', icon: 'dashboard' }] },
    {
      title: '班级管理系统', items: [
        { key: 'students', label: '学生档案', icon: 'users' },
        { key: 'scores', label: '成绩与作业', icon: 'chart' },
        { key: 'approvals', label: '审批与消息', icon: 'check' },
        { key: 'settings', label: '班级设置', icon: 'settings' }
      ]
    },
    {
      title: '语文教师工作台', accent: true, items: [
        { key: 'yuwen', label: '站点与仓库', icon: 'book' }
      ]
    }
  ];
  const PAGE_META = {
    dashboard: { title: '数据总览', crumb: '总览' },
    students: { title: '学生档案', crumb: '班级管理系统 / 学生档案' },
    scores: { title: '成绩与作业', crumb: '班级管理系统 / 成绩与作业' },
    approvals: { title: '审批与消息', crumb: '班级管理系统 / 审批与消息' },
    settings: { title: '班级设置', crumb: '班级管理系统 / 班级设置' },
    yuwen: { title: '语文教师工作台', crumb: '语文工作台 / 站点与仓库' }
  };

  function navHtml() {
    return NAV.map(g => {
      const items = g.items.map(it =>
        '<button class="nav-item' + (g.accent ? ' accent' : '') + (state.page === it.key ? ' active' : '') + '" data-page="' + it.key + '" type="button">' +
          icon(it.icon) + '<span>' + it.label + '</span></button>'
      ).join('');
      return '<div class="nav-group"><div class="nav-group-title">' + g.title + '</div>' + items + '</div>';
    }).join('');
  }

  function renderShell() {
    const meta = PAGE_META[state.page] || PAGE_META.dashboard;
    root.innerHTML =
      '<div class="shell">' +
        '<aside class="sidebar" id="sidebar">' +
          '<div class="sidebar-brand"><div class="sidebar-logo">台</div>' +
            '<div><h1>教师工作台</h1><p>统一管理后台</p></div></div>' +
          '<nav class="sidebar-nav">' + navHtml() + '</nav>' +
          '<div class="sidebar-foot"><div class="row"><span>管理员 ' + esc(state.adminUser ? state.adminUser.username : '') + '</span>' +
            '<button class="btn btn-ghost btn-sm" id="btnLogout" type="button" style="color:#9fb0c7">' + icon('logout', 14) + '退出</button></div></div>' +
        '</aside>' +
        '<div class="main">' +
          '<header class="topbar">' +
            '<button class="btn btn-ghost btn-icon menu-btn" id="menuBtn" type="button">' + icon('menu', 19) + '</button>' +
            '<div><h2>' + meta.title + '</h2><div class="crumb">' + meta.crumb + '</div></div>' +
            '<div class="topbar-spacer"></div>' +
            '<button class="chip" id="classChip" type="button"></button>' +
            '<button class="btn btn-icon" id="refreshBtn" type="button" title="刷新">' + icon('refresh', 16) + '</button>' +
          '</header>' +
          '<div class="content" id="pageContent"></div>' +
        '</div>' +
      '</div>';
    $('#btnLogout').onclick = () => {
      state.token = '';
      state.db = null;
      localStorage.removeItem('twa_token');
      saveClassSession('', null);
      renderLogin();
    };
    $$('.nav-item').forEach(btn => {
      btn.onclick = () => { go(btn.getAttribute('data-page')); $('#sidebar').classList.remove('open'); };
    });
    $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
    $('#refreshBtn').onclick = () => { state.db = null; renderPage(); };
    renderClassChip();
    renderPage();
  }

  function renderClassChip() {
    const chip = $('#classChip');
    if (!chip) return;
    if (state.classToken) {
      chip.innerHTML = '<span class="dot ok"></span>班级系统 · ' + esc(state.classUser && state.classUser.name ? state.classUser.name : '已连接');
      chip.onclick = () => connectClassModal(true);
    } else {
      chip.innerHTML = '<span class="dot warn"></span>班级系统未连接';
      chip.onclick = () => connectClassModal(false);
    }
  }

  function go(page) {
    state.page = page;
    state.db = null;
    state.ghPath = '';
    if (location.hash !== '#/' + page) history.replaceState(null, '', '#/' + page);
    const meta = PAGE_META[page] || PAGE_META.dashboard;
    $('.topbar h2').textContent = meta.title;
    $('.topbar .crumb').textContent = meta.crumb;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.getAttribute('data-page') === page));
    renderPage();
  }

  async function renderPage() {
    const box = $('#pageContent');
    if (!box) return;
    box.innerHTML = '<div class="grid g-4 mb-16">' + Array(4).fill('<div class="skeleton sk-card"></div>').join('') + '</div>' +
      '<div class="card card-pad"><div class="skeleton sk-line" style="width:40%"></div><div class="skeleton sk-line"></div><div class="skeleton sk-line" style="width:80%"></div></div>';
    try {
      if (state.page === 'dashboard') await pageDashboard(box);
      else if (state.page === 'students') await pageStudents(box);
      else if (state.page === 'scores') await pageScores(box);
      else if (state.page === 'approvals') await pageApprovals(box);
      else if (state.page === 'settings') await pageSettings(box);
      else if (state.page === 'yuwen') await pageYuwen(box);
      else await pageDashboard(box);
    } catch (err) {
      box.innerHTML = '<div class="card card-pad"><div class="notice err"><div><b>页面加载失败</b><br>' + esc(err.message) + '</div></div>' +
        '<div style="margin-top:14px"><button class="btn" id="retryBtn">重新加载</button></div></div>';
      const retry = $('#retryBtn');
      if (retry) retry.onclick = () => renderPage();
      if (err.status === 401 && !/班级/.test(err.message)) {
        state.token = '';
        localStorage.removeItem('twa_token');
        renderLogin('登录已失效，请重新登录');
      }
    }
  }

  /* ---------------- 班级数据 ---------------- */
  async function loadDb(silent) {
    if (!state.classToken) throw new Error('尚未连接班级管理系统');
    try {
      const r = await api('/api/admin/class/db', { headers: { 'X-Class-Token': state.classToken } });
      state.db = r.data || {};
      state.dbVersion = r.version || 0;
      return state.db;
    } catch (err) {
      if (err.status === 401) {
        saveClassSession('', null);
        renderClassChip();
        throw new Error('班级系统登录已失效，请重新连接');
      }
      if (!silent) toast(err.message, 'error');
      throw err;
    }
  }

  async function mutateDb(mutator) {
    if (!state.db) await loadDb();
    const next = JSON.parse(JSON.stringify(state.db));
    mutator(next);
    try {
      const r = await api('/api/admin/class/db', {
        method: 'PUT',
        headers: { 'X-Class-Token': state.classToken },
        body: { data: next }
      });
      state.db = next;
      state.dbVersion = r.version || state.dbVersion;
      return next;
    } catch (err) {
      if (err.status === 401) {
        saveClassSession('', null);
        renderClassChip();
        throw new Error('班级系统登录已失效，请重新连接');
      }
      throw err;
    }
  }

  function connectClassModal(reconnect) {
    return formModal({
      title: reconnect ? '重新连接班级管理系统' : '连接班级管理系统',
      subtitle: '使用班级系统（' + 'wangziheng.pythonanywhere.com' + '）的教师账号登录',
      size: 'narrow',
      fields: [
        { key: 'name', label: '教师姓名', required: true, placeholder: '如 黄思雨' },
        { key: 'password', label: '登录密码', type: 'password', required: true, placeholder: '初始密码为 123456' }
      ],
      values: { name: state.classUser && state.classUser.name ? state.classUser.name : '' },
      okText: '连接',
      validate(v) {
        if (!v.password || String(v.password).length < 4) return '请输入正确的密码';
        return '';
      }
    }).then(async v => {
      if (!v) return false;
      try {
        const r = await api('/api/admin/class/login', { method: 'POST', body: { name: v.name, password: v.password } });
        saveClassSession(r.token, r.user);
        state.db = null;
        renderClassChip();
        try { await loadDb(true); } catch (e) {}
        toast('已连接班级管理系统', 'success');
        renderPage();
        return true;
      } catch (err) {
        toast(err.message, 'error');
        return false;
      }
    });
  }

  function connectPrompt(box, title, desc) {
    box.innerHTML = '<div class="card card-pad"><div class="empty">' +
      '<div class="ico">' + icon('server', 26) + '</div>' +
      '<h4>' + esc(title || '尚未连接班级管理系统') + '</h4>' +
      '<p>' + esc(desc || '连接后可在这里管理学生档案、成绩作业、审批与消息。') + '</p>' +
      '<div style="margin-top:16px"><button class="btn btn-primary" id="connectNow">' + icon('link', 15) + '连接班级管理系统</button></div>' +
      '</div></div>';
    $('#connectNow').onclick = () => connectClassModal(false);
  }

  /* ---------------- 数据总览 ---------------- */
  function statusDot(ok) {
    return '<span class="dot ' + (ok ? 'ok' : 'bad') + '"></span>';
  }

  async function pageDashboard(box) {
    const ov = await api('/api/admin/overview').catch(() => null);
    state.overview = ov;
    if (state.classToken && !state.db) {
      try { await loadDb(true); } catch (e) {}
    }
    const d = state.db || {};
    const arr = k => Array.isArray(d[k]) ? d[k] : [];
    const students = arr('students');
    const approvals = arr('approvals');
    const messages = arr('messages');
    const homework = arr('homework');
    const exams = arr('exams');
    const pending = approvals.filter(a => a.status === '待审批');
    const unread = messages.filter(m => !m.read);

    const classOk = !!(ov && ov.classSystem && ov.classSystem.ok);
    const yuwenOk = !!(ov && ov.yuwen && ov.yuwen.ok);
    const latest = ov && ov.yuwen && ov.yuwen.latestCommit;

    box.innerHTML =
      '<div class="hero mb-20"><h2>' + greeting() + '，欢迎回来</h2>' +
        '<p>统一管理「初2026级4班」班级数据与「语文教师个人工作台」站点内容。</p>' +
        '<div class="hero-actions">' +
          '<a class="btn btn-primary" href="' + esc(classSiteUrl(ov)) + '" target="_blank" rel="noopener">' + icon('external', 15) + '打开班级管理系统</a>' +
          '<a class="btn" href="' + esc(yuwenSiteUrl(ov)) + '" target="_blank" rel="noopener">' + icon('external', 15) + '打开语文教师工作台</a>' +
          '<button class="btn" id="heroRefresh">' + icon('refresh', 15) + '刷新数据</button>' +
        '</div></div>' +

      '<div class="grid g-4 mb-16">' +
        statCard('学生档案', students.length, '人', '在读 ' + students.filter(s => s.status === '在读' || !s.status).length + ' 人', 'users', 'blue') +
        statCard('待审批', pending.length, '项', '审批总数 ' + approvals.length + ' 项', 'check', 'amber') +
        statCard('未读消息', unread.length, '条', '消息总数 ' + messages.length + ' 条', 'alert', 'red') +
        statCard('成绩 / 作业', exams.length + ' / ' + homework.length, '', '考试场次 / 作业记录', 'chart', 'green') +
      '</div>' +

      '<div class="grid g-2 mb-16" style="align-items:start">' +
        '<div class="card"><div class="card-head"><h3>系统状态</h3><span class="sub">实时检测</span></div>' +
          '<div class="card-body"><div class="status-list">' +
            '<div class="status-row">' + statusDot(true) + '<span class="name">管理后台</span><span class="meta">运行正常</span></div>' +
            '<div class="status-row">' + statusDot(classOk) + '<span class="name">班级管理系统 API</span><span class="meta">' +
              (classOk ? 'SQLite · 版本 ' + esc((ov.classSystem.version || 0)) : '无法连接') + '</span></div>' +
            '<div class="status-row">' + statusDot(classOk) + '<span class="name">班级数据更新时间</span><span class="meta">' +
              esc(ov && ov.classSystem ? fmtTime(ov.classSystem.updatedAt) : '—') + '</span></div>' +
            '<div class="status-row">' + statusDot(yuwenOk) + '<span class="name">语文工作台仓库</span><span class="meta">' +
              (yuwenOk ? esc(ov.yuwen.repo.full_name) : '无法读取') + '</span></div>' +
            '<div class="status-row">' + statusDot(yuwenOk) + '<span class="name">最近提交</span><span class="meta">' +
              esc(latest ? fmtTime(latest.date) : (ov && ov.yuwen ? '—' : '无法读取')) + '</span></div>' +
          '</div>' +
          (state.classToken ? '' : '<div class="notice warn" style="margin-top:16px"><div class="grow">班级系统未连接，学生档案等数据暂不可用。</div><button class="btn btn-sm" id="dashConnect">连接</button></div>') +
          '</div></div>' +

        '<div class="card"><div class="card-head"><h3>快速入口</h3><span class="sub">常用管理模块</span></div>' +
          '<div class="card-body"><div class="grid g-2">' +
            quickLink('users', '学生档案', '维护学号、监护人与住宿信息', 'students') +
            quickLink('chart', '成绩与作业', '考试、成绩与作业提交', 'scores') +
            quickLink('check', '审批与消息', '处理请假审批、发送通知', 'approvals') +
            quickLink('book', '语文工作台', '在线编辑仓库并发布', 'yuwen') +
          '</div></div></div>' +
      '</div>' +

      '<div class="grid g-2" style="align-items:start">' +
        '<div class="card"><div class="card-head"><h3>最近审批</h3><span class="sub">最新 5 条</span></div>' +
          (approvals.length ? '<div class="table-wrap"><table class="data" style="min-width:0"><thead><tr><th>事项</th><th>申请人</th><th>状态</th></tr></thead><tbody>' +
            approvals.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5).map(a =>
              '<tr><td><div class="cell-title">' + esc(a.title || a.type || '—') + '</div><div class="cell-sub">' + esc(fmtTime(a.createdAt)) + '</div></td>' +
              '<td>' + esc(a.applicant || '—') + '</td><td>' + approvalBadge(a.status) + '</td></tr>').join('') +
            '</tbody></table></div>' : '<div class="empty" style="padding:30px"><p>暂无审批记录</p></div>') +
        '</div>' +
        '<div class="card"><div class="card-head"><h3>最近消息</h3><span class="sub">最新 5 条</span></div>' +
          (messages.length ? '<div class="table-wrap"><table class="data" style="min-width:0"><thead><tr><th>消息</th><th>类型</th><th>时间</th></tr></thead><tbody>' +
            messages.slice().sort((a, b) => String(b.time).localeCompare(String(a.time))).slice(0, 5).map(m =>
              '<tr><td><div class="cell-title">' + (m.read ? '' : '<span class="dot warn" style="display:inline-block;margin-right:6px"></span>') + esc(m.title || '—') + '</div></td>' +
              '<td><span class="badge gray">' + esc(m.type || '—') + '</span></td><td class="muted" style="font-size:12px">' + esc(fmtTime(m.time)) + '</td></tr>').join('') +
            '</tbody></table></div>' : '<div class="empty" style="padding:30px"><p>暂无消息</p></div>') +
        '</div>' +
      '</div>';

    $('#heroRefresh').onclick = () => { state.db = null; renderPage(); };
    const dc = $('#dashConnect');
    if (dc) dc.onclick = () => connectClassModal(false);
    $$('[data-go]').forEach(b => { b.onclick = () => go(b.getAttribute('data-go')); });
  }

  function classSiteUrl(ov) {
    return (ov && ov.classSystem && ov.classSystem.siteUrl) || 'https://wangziheng.pythonanywhere.com/';
  }
  function yuwenSiteUrl(ov) {
    return (ov && ov.yuwen && ov.yuwen.siteUrl) || 'https://19150160607.github.io/chinese-teacher-workbench/';
  }
  function greeting() {
    const h = new Date().getHours();
    if (h < 6) return '夜深了';
    if (h < 9) return '早上好';
    if (h < 12) return '上午好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function statCard(label, value, unit, foot, ic, tone) {
    return '<div class="stat"><div class="row"><div class="stat-body" style="flex:1"><div class="label">' + label + '</div>' +
      '<div class="value">' + esc(value) + (unit ? '<small>' + unit + '</small>' : '') + '</div>' +
      '<div class="foot">' + esc(foot) + '</div></div>' +
      '<div class="ico tone-' + tone + '">' + icon(ic, 18) + '</div></div></div>';
  }
  function quickLink(ic, title, desc, page) {
    return '<button class="card card-pad" data-go="' + page + '" style="text-align:left;cursor:pointer;width:100%;border:1px solid var(--line)">' +
      '<div class="row" style="gap:10px"><div class="ico tone-blue" style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center">' + icon(ic, 17) + '</div>' +
      '<div><div style="font-weight:600;font-size:13.5px">' + title + '</div><div class="muted" style="font-size:11.5px">' + desc + '</div></div></div></button>';
  }
  function approvalBadge(status) {
    const tone = status === '已通过' ? 'green' : status === '已驳回' ? 'red' : status === '已撤回' ? 'gray' : 'amber';
    return '<span class="badge ' + tone + '">' + esc(status || '—') + '</span>';
  }

  /* ---------------- 学生档案 ---------------- */
  async function pageStudents(box) {
    if (!state.classToken) return connectPrompt(box, '尚未连接班级管理系统', '连接后可查看并维护学生档案。');
    if (!state.db) {
      try { await loadDb(); } catch (e) { return connectPrompt(box, '班级系统连接已失效', e.message); }
    }
    const all = (state.db.students || []);
    const q = state.search.students || '';
    const list = filterStudents(all, q);

    box.innerHTML =
      '<div class="card"><div class="toolbar">' +
        '<input class="search" id="stuSearch" placeholder="搜索学号 / 姓名 / 监护人" value="' + esc(q) + '">' +
        '<span class="muted" id="stuCount"></span><div class="spacer"></div>' +
        '<button class="btn" id="stuExport">导出名单</button>' +
        '<button class="btn btn-primary" id="stuAdd">' + icon('plus', 15) + '新增学生</button>' +
      '</div>' +
      '<div id="stuTableWrap"></div></div>';

    const wrap = $('#stuTableWrap');
    const paint = rows => {
      $('#stuCount').textContent = '共 ' + rows.length + ' 人' + (q ? '（全部 ' + all.length + ' 人）' : '');
      if (!rows.length) {
        wrap.innerHTML = '<div class="empty"><div class="ico">' + icon('users', 24) + '</div><h4>' + (all.length ? '没有匹配的学生' : '还没有学生档案') + '</h4>' +
          '<p>' + (all.length ? '换个关键词试试' : '点击右上角「新增学生」开始录入') + '</p></div>';
        return;
      }
      wrap.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
        '<th>学号</th><th>姓名</th><th>性别</th><th>学籍</th><th>住宿</th><th>监护人</th><th>联系电话</th><th style="width:150px">操作</th>' +
        '</tr></thead><tbody>' + rows.map(s =>
          '<tr><td class="mono">' + esc(s.no) + '</td>' +
          '<td><div class="cell-title">' + esc(s.name) + '</div>' + (s.note ? '<div class="cell-sub">' + esc(s.note) + '</div>' : '') + '</td>' +
          '<td>' + esc(s.gender || '—') + '</td>' +
          '<td><span class="badge ' + (s.status === '在读' || !s.status ? 'green' : 'gray') + '">' + esc(s.status || '在读') + '</span></td>' +
          '<td>' + (s.boarding ? '住宿' : '走读') + (s.boarding && s.dorm ? '<div class="cell-sub">' + esc(s.dorm) + '</div>' : '') + '</td>' +
          '<td>' + esc(s.guardian || '—') + '<div class="cell-sub">' + esc(s.relation || '') + '</div></td>' +
          '<td class="mono" style="font-size:12.5px">' + esc(s.guardianPhone || s.phone || '—') + '</td>' +
          '<td><div class="row" style="gap:6px"><button class="btn btn-sm" data-edit="' + esc(s.id) + '">编辑</button>' +
            '<button class="btn btn-sm btn-danger" data-del="' + esc(s.id) + '">删除</button></div></td></tr>'
        ).join('') + '</tbody></table></div>';
      $$('[data-edit]', wrap).forEach(b => { b.onclick = () => studentForm(b.getAttribute('data-edit')); });
      $$('[data-del]', wrap).forEach(b => { b.onclick = () => removeStudent(b.getAttribute('data-del')); });
    };

    paint(list);
    $('#stuSearch').oninput = e => {
      state.search.students = e.target.value.trim();
      paint(filterStudents(all, state.search.students));
    };
    $('#stuAdd').onclick = () => studentForm('');
    $('#stuExport').onclick = () => exportStudents(all);
  }

  function filterStudents(list, q) {
    q = String(q || '').toLowerCase();
    if (!q) return list;
    return list.filter(s => [s.no, s.name, s.guardian, s.guardianPhone, s.phone, s.dorm]
      .some(v => String(v || '').toLowerCase().indexOf(q) >= 0));
  }

  function exportStudents(list) {
    if (!list.length) return toast('暂无学生数据可导出', 'warn');
    const headers = ['学号', '姓名', '性别', '学籍状态', '出生日期', '民族', '政治面貌', '住宿', '宿舍', '床位', '监护人', '关系', '监护人电话', '学生电话', '家庭住址', '备注'];
    const rows = list.map(s => [s.no, s.name, s.gender, s.status, s.birth, s.nation, s.political,
      s.boarding ? '住宿' : '走读', s.dorm, s.bed, s.guardian, s.relation, s.guardianPhone, s.phone, s.address, s.note]);
    const csv = '\ufeff' + [headers].concat(rows).map(r => r.map(v => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '学生名单_' + today() + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出学生名单', 'success');
  }

  function studentForm(id) {
    const row = id ? (state.db.students || []).find(s => s.id === id) : null;
    const isNew = !row;
    const values = row ? Object.assign({}, row, { boarding: row.boarding ? 'true' : 'false' }) :
      { gender: '男', status: '在读', nation: '汉族', political: '群众', boarding: 'false', relation: '父亲', enroll: '2026-09-01' };
    formModal({
      title: isNew ? '新增学生档案' : '编辑学生档案',
      subtitle: '学号为唯一标识，其他模块通过学号关联',
      size: 'wide',
      values,
      fields: [
        { key: 'no', label: '学号', required: true, readonly: !isNew, placeholder: '如 20260343', hint: isNew ? '保存后不可修改' : '学号不可修改' },
        { key: 'name', label: '姓名', required: true, placeholder: '学生姓名' },
        { key: 'gender', label: '性别', type: 'select', options: ['男', '女'], required: true },
        { key: 'birth', label: '出生日期', type: 'date' },
        { key: 'nation', label: '民族', type: 'select', options: ['汉族', '回族', '满族', '壮族', '蒙古族', '藏族', '其他'] },
        { key: 'political', label: '政治面貌', type: 'select', options: ['群众', '共青团员', '少先队员'] },
        { key: 'status', label: '学籍状态', type: 'select', options: ['在读', '休学', '转学', '毕业'] },
        { key: 'enroll', label: '入学日期', type: 'date' },
        { key: 'boarding', label: '是否住宿', type: 'select', options: [['true', '住宿'], ['false', '走读']] },
        { key: 'dorm', label: '宿舍', placeholder: '如 6号楼301 / 走读' },
        { key: 'bed', label: '床位', placeholder: '如 3号床' },
        { key: 'guardian', label: '监护人姓名', placeholder: '选填' },
        { key: 'relation', label: '与学生关系', type: 'select', options: ['父亲', '母亲', '祖父母', '其他'] },
        { key: 'guardianPhone', label: '监护人电话', placeholder: '选填，11 位手机号' },
        { key: 'phone', label: '学生联系电话', placeholder: '选填' },
        { key: 'address', label: '家庭住址', span: 2, placeholder: '区县 / 街道 / 门牌' },
        { key: 'note', label: '备注', type: 'textarea', span: 2, placeholder: '如班干部职务、社团、特殊关注事项' }
      ],
      validate(v) {
        if (isNew && (state.db.students || []).some(s => String(s.no) === String(v.no))) return '学号「' + v.no + '」已存在，请核对后再录入';
        if (!/^[0-9A-Za-z]{4,20}$/.test(v.no)) return '学号需为 4-20 位数字或字母';
        if (v.guardianPhone && !/^1[3-9]\d{9}$/.test(v.guardianPhone)) return '监护人电话需为 11 位有效手机号，留空则不校验';
        if (v.boarding === 'true' && !v.dorm) return '住宿生请填写宿舍号';
        return '';
      }
    }).then(async v => {
      if (!v) return;
      const obj = Object.assign({}, v, { boarding: String(v.boarding) === 'true' });
      if (!obj.boarding) { obj.dorm = '走读'; obj.bed = '—'; }
      else if (!obj.dorm) obj.dorm = '待分配';
      try {
        if (isNew) {
          obj.id = 'stu_' + obj.no;
          await mutateDb(d => { d.students = d.students || []; d.students.push(obj); });
          toast('已新增学生：' + obj.name, 'success');
        } else {
          await mutateDb(d => {
            const target = (d.students || []).find(s => s.id === row.id);
            if (target) Object.assign(target, obj, { id: row.id });
          });
          toast('已保存修改', 'success');
        }
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  async function removeStudent(id) {
    const row = (state.db.students || []).find(s => s.id === id);
    if (!row) return;
    const ok = await confirmModal({
      title: '删除学生档案',
      message: '确定删除「' + esc(row.name) + '（' + esc(row.no) + '）」的档案吗？',
      impact: '将同时清理该学号的操行分、谈话、违纪、成绩、成长规划与学习记录，删除后不可恢复。',
      danger: true,
      confirmText: '删除并清理关联数据'
    });
    if (!ok) return;
    try {
      await mutateDb(d => {
        ['conduct', 'talks', 'violations', 'scores', 'growth', 'learning'].forEach(k => {
          if (Array.isArray(d[k])) d[k] = d[k].filter(x => String(x.no) !== String(row.no));
        });
        d.students = (d.students || []).filter(s => s.id !== id);
      });
      toast('已删除学生档案并清理关联记录', 'success');
      renderPage();
    } catch (err) { toast(err.message, 'error'); }
  }

  /* ---------------- 成绩与作业 ---------------- */
  function examRows(examId) {
    return (state.db.scores || []).filter(s => s.examId === examId);
  }
  function subTotal(row, key) {
    const a = row[key + 'A'];
    const b = row[key + 'B'];
    if ((a === undefined || a === '') && (b === undefined || b === '')) return null;
    return num(a) + num(b);
  }
  function rowTotal(row) {
    if (typeof row.total === 'number') return row.total;
    let t = 0, has = false;
    SUBJECTS.forEach(s => {
      const v = subTotal(row, s.key);
      if (v !== null) { t += v; has = true; }
    });
    return has ? t : (typeof row.total === 'number' ? row.total : 0);
  }

  async function pageScores(box) {
    if (!state.classToken) return connectPrompt(box, '尚未连接班级管理系统', '连接后可管理考试成绩与作业记录。');
    if (!state.db) {
      try { await loadDb(); } catch (e) { return connectPrompt(box, '班级系统连接已失效', e.message); }
    }
    const exams = (state.db.exams || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!state.examId || !exams.some(e => e.id === state.examId)) state.examId = exams[0] ? exams[0].id : '';
    const isScores = state.scoreTab === 'scores';

    box.innerHTML =
      '<div class="card"><div class="tabs">' +
        '<button class="tab ' + (isScores ? 'active' : '') + '" data-tab="scores">成绩管理</button>' +
        '<button class="tab ' + (!isScores ? 'active' : '') + '" data-tab="homework">作业管理</button>' +
      '</div><div id="tabBody"></div></div>';

    $$('.tab', box).forEach(t => {
      t.onclick = () => { state.scoreTab = t.getAttribute('data-tab'); renderPage(); };
    });
    const body = $('#tabBody', box);
    if (isScores) renderScoresTab(body, exams);
    else renderHomeworkTab(body);
  }

  function renderScoresTab(body, exams) {
    const exam = exams.find(e => e.id === state.examId) || null;
    const rows = exam ? examRows(exam.id).slice().sort((a, b) => num(a.classRank) - num(b.classRank)) : [];
    body.innerHTML =
      '<div class="toolbar">' +
        '<select class="search" id="examSelect" style="min-width:260px">' +
          (exams.length ? exams.map(e => '<option value="' + esc(e.id) + '"' + (e.id === state.examId ? ' selected' : '') + '>' + esc(e.name) + '（' + esc(e.date) + '）</option>').join('') : '<option value="">暂无考试</option>') +
        '</select>' +
        '<span class="muted">' + (exam ? rows.length + ' 条成绩' : '') + '</span><div class="spacer"></div>' +
        '<button class="btn" id="examAdd">' + icon('plus', 15) + '新建考试</button>' +
        (exam ? '<button class="btn btn-danger" id="examDel">删除当前考试</button>' : '') +
        (exam ? '<button class="btn btn-primary" id="scoreAdd">' + icon('plus', 15) + '录入成绩</button>' : '') +
      '</div>' +
      (exam ? scoreTable(rows) : '<div class="empty"><div class="ico">' + icon('chart', 24) + '</div><h4>还没有考试</h4><p>先新建一场考试，再录入学生成绩</p></div>');

    if ($('#examSelect')) $('#examSelect').onchange = e => { state.examId = e.target.value; renderPage(); };
    if ($('#examAdd')) $('#examAdd').onclick = addExam;
    if ($('#examDel')) $('#examDel').onclick = () => deleteExam(exam);
    if ($('#scoreAdd')) $('#scoreAdd').onclick = () => scoreForm(exam, null);

    $$('[data-score-edit]', body).forEach(b => {
      b.onclick = () => {
        const row = rows.find(r => r.id === b.getAttribute('data-score-edit'));
        if (row) scoreForm(exam, row);
      };
    });
    $$('[data-score-del]', body).forEach(b => {
      b.onclick = () => deleteScore(exam, b.getAttribute('data-score-del'));
    });
  }

  function scoreTable(rows) {
    if (!rows.length) {
      return '<div class="empty"><div class="ico">' + icon('chart', 24) + '</div><h4>本次考试还没有成绩</h4><p>点击「录入成绩」开始录入</p></div>';
    }
    return '<div class="table-wrap"><table class="data" style="min-width:900px"><thead><tr>' +
      '<th>排名</th><th>学号</th><th>姓名</th>' +
      SUBJECTS.map(s => '<th style="text-align:right">' + s.name + '</th>').join('') +
      '<th style="text-align:right">总分</th><th style="width:130px">操作</th></tr></thead><tbody>' +
      rows.map((r, i) =>
        '<tr><td class="muted">' + (r.classRank || i + 1) + '</td>' +
        '<td class="mono" style="font-size:12.5px">' + esc(r.no) + '</td>' +
        '<td><div class="cell-title">' + esc(r.name) + '</div></td>' +
        SUBJECTS.map(s => {
          const v = subTotal(r, s.key);
          return '<td style="text-align:right">' + (v === null ? '<span class="muted">—</span>' : '<span style="' + (v < 90 ? 'color:var(--danger)' : '') + '">' + v + '</span>') + '</td>';
        }).join('') +
        '<td style="text-align:right"><b>' + rowTotal(r) + '</b></td>' +
        '<td><div class="row" style="gap:6px"><button class="btn btn-sm" data-score-edit="' + esc(r.id) + '">编辑</button>' +
          '<button class="btn btn-sm btn-danger" data-score-del="' + esc(r.id) + '">删除</button></div></td></tr>'
      ).join('') + '</tbody></table></div>';
  }

  function addExam() {
    formModal({
      title: '新建考试',
      subtitle: '创建后即可录入该场考试的成绩',
      values: { name: '', date: today(), type: '月考' },
      fields: [
        { key: 'name', label: '考试名称', required: true, span: 2, placeholder: '如 2026学年第一学期第二次月考' },
        { key: 'date', label: '考试日期', type: 'date', required: true },
        { key: 'type', label: '考试类型', type: 'select', options: ['月考', '期中考试', '期末考试', '模拟考试'], required: true }
      ]
    }).then(async v => {
      if (!v) return;
      const exam = Object.assign({ id: uid('exam') }, v);
      try {
        await mutateDb(d => { d.exams = d.exams || []; d.exams.push(exam); });
        state.examId = exam.id;
        toast('考试已创建，可开始录入成绩', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  async function deleteExam(exam) {
    const scoped = examRows(exam.id);
    const ok = await confirmModal({
      title: '删除当前考试',
      message: '确定删除考试「' + esc(exam.name) + '」吗？',
      impact: '将同时删除该场考试的 ' + scoped.length + ' 条成绩，删除后不可恢复。',
      danger: true,
      confirmText: '删除考试'
    });
    if (!ok) return;
    try {
      await mutateDb(d => {
        d.scores = (d.scores || []).filter(s => s.examId !== exam.id);
        d.exams = (d.exams || []).filter(e => e.id !== exam.id);
      });
      state.examId = '';
      toast('考试及其成绩已删除', 'success');
      renderPage();
    } catch (err) { toast(err.message, 'error'); }
  }

  function scoreForm(exam, row) {
    const students = (state.db.students || []).slice().sort((a, b) => String(a.no).localeCompare(String(b.no)));
    if (!students.length) return toast('请先在「学生档案」中录入学生', 'warn');
    const isNew = !row;
    const values = row ? Object.assign({}, row) : { no: '' };
    const fields = [
      { key: 'no', label: '学生', type: 'select', required: true, options: students.map(s => [s.no, s.name + '（' + s.no + '）']), readonly: !isNew, span: 2 }
    ];
    SUBJECTS.forEach(s => {
      fields.push({ key: s.key + 'A', label: s.name + ' A卷', type: 'number', min: 0, max: 100, step: 0.5, placeholder: '0-100' });
      fields.push({ key: s.key + 'B', label: s.name + ' B卷', type: 'number', min: 0, max: 50, step: 0.5, placeholder: '0-50' });
    });
    formModal({
      title: isNew ? '录入学生成绩' : '编辑学生成绩',
      subtitle: exam.name + ' · 每科 A卷 100 + B卷 50 = 150',
      size: 'wide',
      values,
      fields,
      validate(v) {
        if (isNew && examRows(exam.id).some(s => String(s.no) === String(v.no))) return '该生本次考试成绩已录入，请在列表中编辑';
        const filled = SUBJECTS.some(s => v[s.key + 'A'] !== '' || v[s.key + 'B'] !== '');
        if (!filled) return '请至少填写一科成绩';
        return '';
      }
    }).then(async v => {
      if (!v) return;
      const student = students.find(s => String(s.no) === String(v.no));
      const rec = { id: isNew ? uid('sc') : row.id, examId: exam.id, no: v.no, name: student ? student.name : (row ? row.name : '') };
      SUBJECTS.forEach(s => {
        const a = v[s.key + 'A'];
        const b = v[s.key + 'B'];
        if (a !== '' && a !== undefined) rec[s.key + 'A'] = Math.max(0, Math.min(100, num(a)));
        if (b !== '' && b !== undefined) rec[s.key + 'B'] = Math.max(0, Math.min(50, num(b)));
        const t = subTotal(rec, s.key);
        if (t !== null) rec[s.key] = t;
      });
      rec.total = rowTotal(rec);
      rec.coreTotal = num(rec.chinese) + num(rec.math) + num(rec.english);
      if (!isNew) rec.gradeRank = row.gradeRank || 0;
      try {
        await mutateDb(d => {
          d.scores = d.scores || [];
          if (isNew) d.scores.push(rec);
          else {
            const idx = d.scores.findIndex(s => s.id === row.id);
            if (idx >= 0) d.scores[idx] = Object.assign({}, rec, { items: undefined });
          }
          const scoped = d.scores.filter(s => s.examId === exam.id);
          scoped.slice().sort((a, b) => rowTotal(b) - rowTotal(a)).forEach((s, i) => { s.classRank = i + 1; });
        });
        toast('成绩已保存，班级排名已更新', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  async function deleteScore(exam, id) {
    const ok = await confirmModal({
      title: '删除成绩',
      message: '确定删除这条成绩记录吗？',
      impact: '删除后将重新计算该场考试的班级排名。',
      danger: true,
      confirmText: '删除'
    });
    if (!ok) return;
    try {
      await mutateDb(d => {
        d.scores = (d.scores || []).filter(s => s.id !== id);
        const scoped = d.scores.filter(s => s.examId === exam.id);
        scoped.slice().sort((a, b) => rowTotal(b) - rowTotal(a)).forEach((s, i) => { s.classRank = i + 1; });
      });
      toast('成绩已删除', 'success');
      renderPage();
    } catch (err) { toast(err.message, 'error'); }
  }

  function renderHomeworkTab(body) {
    const rows = (state.db.homework || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    body.innerHTML =
      '<div class="toolbar"><span class="muted">共 ' + rows.length + ' 条作业</span><div class="spacer"></div>' +
        '<button class="btn btn-primary" id="hwAdd">' + icon('plus', 15) + '布置作业</button></div>' +
      (rows.length ? '<div class="table-wrap"><table class="data"><thead><tr>' +
        '<th>作业</th><th>学科</th><th>布置 / 截止</th><th>提交</th><th style="text-align:right">平均分</th><th>状态</th><th style="width:130px">操作</th>' +
        '</tr></thead><tbody>' + rows.map(r =>
          '<tr><td><div class="cell-title">' + esc(r.title) + '</div><div class="cell-sub">' + esc(r.teacher || '') + (r.note ? ' · ' + esc(r.note) : '') + '</div></td>' +
          '<td><span class="badge gray">' + esc(r.subject || '—') + '</span></td>' +
          '<td>' + esc(fmtDate(r.date)) + ' / ' + esc(fmtDate(r.due)) + '</td>' +
          '<td>' + num(r.submitted) + ' / ' + num(r.total) + ' <span class="muted">(' + (r.total ? Math.round(num(r.submitted) / num(r.total) * 100) : 0) + '%)</span></td>' +
          '<td style="text-align:right">' + (r.avgScore ? r.avgScore : '<span class="muted">—</span>') + '</td>' +
          '<td><span class="badge ' + (r.status === '已截止' ? 'gray' : 'blue') + '">' + esc(r.status || '进行中') + '</span></td>' +
          '<td><div class="row" style="gap:6px"><button class="btn btn-sm" data-hw-edit="' + esc(r.id) + '">编辑</button>' +
            '<button class="btn btn-sm btn-danger" data-hw-del="' + esc(r.id) + '">删除</button></div></td></tr>'
        ).join('') + '</tbody></table></div>' :
        '<div class="empty"><div class="ico">' + icon('edit', 24) + '</div><h4>还没有作业记录</h4><p>点击「布置作业」开始登记</p></div>');

    $('#hwAdd').onclick = () => homeworkForm('');
    $$('[data-hw-edit]', body).forEach(b => { b.onclick = () => homeworkForm(b.getAttribute('data-hw-edit')); });
    $$('[data-hw-del]', body).forEach(b => { b.onclick = () => deleteHomework(b.getAttribute('data-hw-del')); });
  }

  function homeworkForm(id) {
    const row = id ? (state.db.homework || []).find(h => h.id === id) : null;
    const isNew = !row;
    const teacher = (state.db.settings && state.db.settings.teacherName) || '';
    formModal({
      title: isNew ? '布置作业' : '编辑作业',
      subtitle: '登记应交与实交人数，提交率自动计算',
      size: 'wide',
      values: row ? Object.assign({}, row) : { subject: '语文', title: '', date: today(), due: today(), total: (state.db.students || []).length, submitted: 0, avgScore: '', status: '进行中', teacher: teacher === '待填写' ? '' : teacher },
      fields: [
        { key: 'subject', label: '学科', type: 'select', options: HOMEWORK_SUBJECTS, required: true },
        { key: 'title', label: '作业名称', required: true, placeholder: '如 第三单元现代文阅读练习' },
        { key: 'date', label: '布置日期', type: 'date', required: true },
        { key: 'due', label: '截止日期', type: 'date', required: true },
        { key: 'total', label: '应交人数', type: 'number', min: 1, required: true },
        { key: 'submitted', label: '实交人数', type: 'number', min: 0, required: true },
        { key: 'avgScore', label: '平均分', type: 'number', min: 0, max: 100, step: 0.1, hint: '未批改可留空' },
        { key: 'status', label: '状态', type: 'select', options: ['进行中', '已截止'] },
        { key: 'teacher', label: '布置教师', required: true },
        { key: 'note', label: '作业说明', type: 'textarea', span: 2, placeholder: '如 含周末分层选做题' }
      ],
      validate(v) {
        if (num(v.submitted) > num(v.total)) return '实交人数不能大于应交人数';
        if (v.due < v.date) return '截止日期不能早于布置日期';
        return '';
      }
    }).then(async v => {
      if (!v) return;
      const obj = {
        subject: v.subject, title: v.title, date: v.date, due: v.due,
        total: num(v.total), submitted: num(v.submitted),
        avgScore: v.avgScore === '' ? 0 : num(v.avgScore),
        status: v.status, teacher: v.teacher, note: v.note
      };
      try {
        if (isNew) {
          obj.id = uid('hw');
          await mutateDb(d => { d.homework = d.homework || []; d.homework.push(obj); });
          toast('作业已登记', 'success');
        } else {
          await mutateDb(d => {
            const target = (d.homework || []).find(h => h.id === row.id);
            if (target) Object.assign(target, obj);
          });
          toast('作业已更新', 'success');
        }
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  async function deleteHomework(id) {
    const row = (state.db.homework || []).find(h => h.id === id);
    if (!row) return;
    const ok = await confirmModal({
      title: '删除作业记录',
      message: '确定删除「' + esc(row.title) + '」吗？',
      danger: true,
      confirmText: '删除'
    });
    if (!ok) return;
    try {
      await mutateDb(d => { d.homework = (d.homework || []).filter(h => h.id !== id); });
      toast('作业记录已删除', 'success');
      renderPage();
    } catch (err) { toast(err.message, 'error'); }
  }

  /* ---------------- 审批与消息 ---------------- */
  async function pageApprovals(box) {
    if (!state.classToken) return connectPrompt(box, '尚未连接班级管理系统', '连接后可处理审批事项与查看消息。');
    if (!state.db) {
      try { await loadDb(); } catch (e) { return connectPrompt(box, '班级系统连接已失效', e.message); }
    }
    const isAp = state.approvalTab === 'approvals';
    box.innerHTML =
      '<div class="card"><div class="tabs">' +
        '<button class="tab ' + (isAp ? 'active' : '') + '" data-tab="approvals">审批中心</button>' +
        '<button class="tab ' + (!isAp ? 'active' : '') + '" data-tab="messages">消息中心</button>' +
      '</div><div id="tabBody"></div></div>';
    $$('.tab', box).forEach(t => {
      t.onclick = () => { state.approvalTab = t.getAttribute('data-tab'); renderPage(); };
    });
    const body = $('#tabBody', box);
    if (isAp) renderApprovalsTab(body);
    else renderMessagesTab(body);
  }

  function renderApprovalsTab(body) {
    const list = (state.db.approvals || []).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const pending = list.filter(a => a.status === '待审批');
    body.innerHTML =
      '<div class="grid g-3" style="padding:16px 18px">' +
        miniStat('审批总数', list.length, '项') + miniStat('待审批', pending.length, '项', 'amber') + miniStat('已通过', list.filter(a => a.status === '已通过').length, '项', 'green') +
      '</div>' +
      (list.length ? '<div class="table-wrap"><table class="data"><thead><tr>' +
        '<th>审批事项</th><th>类型</th><th>申请人</th><th>关联学生</th><th>金额</th><th>状态</th><th>提交时间</th><th style="width:130px">操作</th>' +
        '</tr></thead><tbody>' + list.map(a =>
          '<tr><td><div class="cell-title">' + esc(a.title) + '</div><div class="cell-sub">' + esc(a.code || '') + '</div></td>' +
          '<td><span class="badge gray">' + esc(a.type || '—') + '</span></td>' +
          '<td>' + esc(a.applicant || '—') + '</td>' +
          '<td>' + (a.no ? esc(studentName(a.no)) : '<span class="muted">—</span>') + '</td>' +
          '<td>' + (a.amount ? '¥' + a.amount : '—') + '</td>' +
          '<td>' + approvalBadge(a.status) + '</td>' +
          '<td class="muted" style="font-size:12px">' + esc(fmtTime(a.createdAt)) + '</td>' +
          '<td><div class="row" style="gap:6px"><button class="btn btn-sm" data-detail="' + esc(a.id) + '">详情</button>' +
            (a.status === '待审批' ? '<button class="btn btn-sm btn-primary" data-act="' + esc(a.id) + '">处理</button>' : '') + '</div></td></tr>'
        ).join('') + '</tbody></table></div>' :
        '<div class="empty"><div class="ico">' + icon('check', 24) + '</div><h4>暂无审批记录</h4><p>审批事项会同步到这里</p></div>');

    $$('[data-detail]', body).forEach(b => { b.onclick = () => approvalDetail(b.getAttribute('data-detail')); });
    $$('[data-act]', body).forEach(b => { b.onclick = () => approvalDetail(b.getAttribute('data-act')); });
  }

  function miniStat(label, value, unit, tone) {
    return '<div class="stat" style="box-shadow:none"><div class="label">' + label + '</div><div class="value" style="color:' +
      (tone === 'amber' ? 'var(--warn)' : tone === 'green' ? 'var(--ok)' : 'var(--ink)') + '">' + value + '<small>' + (unit || '') + '</small></div></div>';
  }

  function studentName(no) {
    const s = (state.db.students || []).find(x => String(x.no) === String(no));
    return s ? s.name + '（' + s.no + '）' : no;
  }

  function approvalDetail(id) {
    const row = (state.db.approvals || []).find(a => a.id === id);
    if (!row) return;
    const flow = Array.isArray(row.flow) ? row.flow : [];
    const flowHtml = flow.length ? '<div class="timeline">' + flow.map(f =>
      '<div class="tl-item ' + (f.action === '驳回' ? 'rose' : f.action === '提交申请' ? '' : 'teal') + '">' +
      '<div class="tl-time">' + esc(fmtTime(f.time)) + '</div><div class="tl-title">' + esc([f.role, f.actor, f.action].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="tl-desc">' + esc(f.comment || '无附加意见') + '</div></div>').join('') + '</div>' : '<p class="muted">暂无流转记录</p>';
    openModal({
      title: '审批详情 · ' + (row.code || ''),
      subtitle: row.type + ' · ' + row.title,
      size: 'wide',
      body:
        '<div class="row" style="margin-bottom:14px"><span class="badge ' + (row.status === '待审批' ? 'amber' : row.status === '已通过' ? 'green' : 'red') + '">' + esc(row.status) + '</span>' +
          '<div class="spacer"></div><span class="muted" style="font-size:12.5px">提交于 ' + esc(fmtTime(row.createdAt)) + '</span></div>' +
        '<dl class="kv">' +
          '<dt>审批编号</dt><dd class="mono">' + esc(row.code || '—') + '</dd>' +
          '<dt>审批类型</dt><dd>' + esc(row.type || '—') + '</dd>' +
          '<dt>申请人</dt><dd>' + esc(row.applicant || '—') + '</dd>' +
          '<dt>关联学生</dt><dd>' + (row.no ? esc(studentName(row.no)) : '不涉及') + '</dd>' +
          '<dt>起止时间</dt><dd>' + esc(row.start || '—') + ' 至 ' + esc(row.end || '—') + '</dd>' +
          '<dt>涉及金额</dt><dd>' + (row.amount ? '¥ ' + esc(row.amount) : '—') + '</dd>' +
          '<dt>当前节点</dt><dd>' + (row.status === '待审批' ? esc(roleName(row.currentRole)) : '流程已结束') + '</dd>' +
        '</dl>' +
        '<div style="margin:16px 0 8px;font-weight:600;font-size:13.5px">申请事由</div>' +
        '<p style="font-size:13.5px;line-height:1.8;color:var(--ink-2);background:#f8fafc;padding:12px 14px;border-radius:10px">' + esc(row.reason || '—') + '</p>' +
        '<div style="margin:16px 0 10px;font-weight:600;font-size:13.5px">审批流转</div>' + flowHtml,
      footer: row.status === '待审批'
        ? '<button class="btn" data-close2>关闭</button><button class="btn btn-danger" data-reject>驳回</button><button class="btn btn-primary" data-approve>审批通过</button>'
        : '<button class="btn" data-close2>关闭</button>',
      onMount(el, close) {
        const c = el.querySelector('[data-close2]');
        if (c) c.onclick = close;
        const ap = el.querySelector('[data-approve]');
        const rj = el.querySelector('[data-reject]');
        if (ap) ap.onclick = () => { close(); approvalAction(id, 'approve'); };
        if (rj) rj.onclick = () => { close(); approvalAction(id, 'reject'); };
      }
    });
  }

  function roleName(key) {
    return ({ homeroom: '班主任', grade: '年级组长', moral: '德育处', admin: '系统管理员' })[key] || key || '—';
  }

  function approvalAction(id, action) {
    const row = (state.db.approvals || []).find(a => a.id === id);
    if (!row) return;
    const isApprove = action === 'approve';
    formModal({
      title: isApprove ? '审批通过' : '审批驳回',
      subtitle: (row.code || '') + ' · ' + row.title,
      values: { comment: isApprove ? '同意，请按要求做好过程记录。' : '' },
      fields: [{ key: 'comment', label: isApprove ? '审批意见' : '驳回原因', type: 'textarea', span: 2, required: !isApprove, placeholder: isApprove ? '填写审批意见（将写入流转记录）' : '请说明驳回原因' }],
      okText: isApprove ? '确认通过' : '确认驳回'
    }).then(async v => {
      if (!v) return;
      try {
        await mutateDb(d => {
          const target = (d.approvals || []).find(a => a.id === id);
          if (!target) return;
          target.flow = target.flow || [];
          target.flow.push({ role: '系统管理员', actor: '管理后台', action: isApprove ? '审批通过' : '驳回', comment: v.comment, time: now() });
          if (isApprove) { target.status = '已通过'; target.currentRole = ''; }
          else { target.status = '已驳回'; target.currentRole = ''; }
          d.messages = d.messages || [];
          d.messages.push({
            id: uid('msg'), type: '审批', to: 'all',
            title: '审批' + (isApprove ? '进展：' : '结果：') + target.title,
            content: (target.code || '') + ' 已由系统管理员' + (isApprove ? '审批通过' : '驳回') + '。意见：' + (v.comment || '无'),
            from: '系统管理员', time: now(), read: false
          });
          d.logs = d.logs || [];
          d.logs.push({ id: uid('log'), module: '审批中心', action: isApprove ? '审批通过' : '审批驳回', object: (target.code || '') + ' ' + target.title, detail: v.comment, actor: '管理后台', createdAt: now() });
        });
        toast(isApprove ? '审批已通过' : '已驳回该申请', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  function renderMessagesTab(body) {
    const list = (state.db.messages || []).slice().sort((a, b) => String(b.time).localeCompare(String(a.time)));
    const unread = list.filter(m => !m.read).length;
    body.innerHTML =
      '<div class="toolbar"><span class="muted">共 ' + list.length + ' 条消息，未读 ' + unread + ' 条</span><div class="spacer"></div>' +
        '<button class="btn" id="msgReadAll">全部标为已读</button>' +
        '<button class="btn btn-primary" id="msgSend">' + icon('plus', 15) + '发送通知</button></div>' +
      (list.length ? '<div class="table-wrap"><table class="data"><thead><tr>' +
        '<th>消息</th><th>类型</th><th>来源</th><th>时间</th><th>状态</th><th style="width:150px">操作</th>' +
        '</tr></thead><tbody>' + list.map(m =>
          '<tr><td><div class="cell-title">' + (m.read ? '' : '<span class="dot warn" style="display:inline-block;margin-right:6px"></span>') + esc(m.title) + '</div>' +
            (m.content ? '<div class="cell-sub" style="max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.content) + '</div>' : '') + '</td>' +
          '<td><span class="badge gray">' + esc(m.type || '—') + '</span></td>' +
          '<td>' + esc(m.from || '—') + '</td>' +
          '<td class="muted" style="font-size:12px">' + esc(fmtTime(m.time)) + '</td>' +
          '<td><span class="badge ' + (m.read ? 'gray' : 'amber') + '">' + (m.read ? '已读' : '未读') + '</span></td>' +
          '<td><div class="row" style="gap:6px">' +
            '<button class="btn btn-sm" data-msg-read="' + esc(m.id) + '">' + (m.read ? '标为未读' : '标为已读') + '</button>' +
            '<button class="btn btn-sm btn-danger" data-msg-del="' + esc(m.id) + '">删除</button></div></td></tr>'
        ).join('') + '</tbody></table></div>' :
        '<div class="empty"><div class="ico">' + icon('alert', 24) + '</div><h4>还没有消息</h4><p>点击「发送通知」发布班级通知</p></div>');

    $('#msgSend').onclick = sendMessageForm;
    $('#msgReadAll').onclick = async () => {
      try {
        await mutateDb(d => { (d.messages || []).forEach(m => { m.read = true; }); });
        toast('已全部标为已读', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    };
    $$('[data-msg-read]', body).forEach(b => {
      b.onclick = async () => {
        const id = b.getAttribute('data-msg-read');
        try {
          await mutateDb(d => { const m = (d.messages || []).find(x => x.id === id); if (m) m.read = !m.read; });
          renderPage();
        } catch (err) { toast(err.message, 'error'); }
      };
    });
    $$('[data-msg-del]', body).forEach(b => {
      b.onclick = async () => {
        const id = b.getAttribute('data-msg-del');
        const ok = await confirmModal({ title: '删除消息', message: '确定删除这条消息吗？', danger: true, confirmText: '删除' });
        if (!ok) return;
        try {
          await mutateDb(d => { d.messages = (d.messages || []).filter(x => x.id !== id); });
          toast('消息已删除', 'success');
          renderPage();
        } catch (err) { toast(err.message, 'error'); }
      };
    });
  }

  function sendMessageForm() {
    formModal({
      title: '发送班级通知',
      subtitle: '通知将进入班级系统消息中心',
      values: { type: '家校', to: 'all', title: '', content: '' },
      fields: [
        { key: 'type', label: '消息类型', type: 'select', options: MESSAGE_TYPES, required: true },
        { key: 'to', label: '接收对象', type: 'select', options: [['all', '班级全体'], ['family', '学生与家长'], ['subject', '学科教师'], ['grade', '年级组长'], ['moral', '德育处']] },
        { key: 'title', label: '通知标题', required: true, span: 2, placeholder: '如 本周五家长会时间调整' },
        { key: 'content', label: '通知正文', type: 'textarea', span: 2, required: true, placeholder: '写清楚时间、地点、需要家长配合的事项' }
      ]
    }).then(async v => {
      if (!v) return;
      const msg = { id: uid('msg'), type: v.type, to: v.to, title: v.title, content: v.content, from: '系统管理员', time: now(), read: false };
      try {
        await mutateDb(d => { d.messages = d.messages || []; d.messages.push(msg); });
        toast('通知已发送', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  /* ---------------- 班级设置 ---------------- */
  async function pageSettings(box) {
    if (!state.classToken) return connectPrompt(box, '尚未连接班级管理系统', '连接后可查看并修改班级基础设置。');
    if (!state.db) {
      try { await loadDb(); } catch (e) { return connectPrompt(box, '班级系统连接已失效', e.message); }
    }
    const st = state.db.settings || {};
    const roles = state.db.roles || [];
    box.innerHTML =
      '<div class="grid g-2" style="align-items:start">' +
        '<div class="card"><div class="card-head"><h3>基础信息</h3><span class="sub">保存后同步到班级系统</span></div>' +
          '<div class="card-body"><form class="form-grid" id="settingsForm">' +
            setField('school', '学校名称', st.school, 2) +
            setField('className', '班级名称', st.className) +
            setField('grade', '年级', st.grade) +
            setField('year', '学年', st.year) +
            setField('term', '学期', st.term) +
            setField('week', '教学周', st.week) +
            setField('teacherName', '班主任姓名', st.teacherName) +
            setField('pageSize', '列表每页条数', st.pageSize, 1, 'number') +
            setField('conductBase', '操行分基准分', st.conductBase, 1, 'number') +
          '</form><div class="row" style="margin-top:18px"><button class="btn btn-primary" id="settingsSave">保存设置</button>' +
            '<span class="muted" style="font-size:12px">注：修改会直接写入班级系统的云端数据</span></div></div></div>' +
        '<div class="card"><div class="card-head"><h3>角色与权限</h3><span class="sub">只读</span></div>' +
          '<div class="card-body"><div style="display:flex;flex-direction:column;gap:10px">' +
            (roles.length ? roles.map(r =>
              '<div style="border:1px solid var(--line);border-radius:11px;padding:12px 14px">' +
                '<div class="row"><b style="font-size:13.5px">' + esc(r.name) + '</b>' +
                  (r.admin ? '<span class="badge brown" style="margin-left:8px">管理权限</span>' : '') +
                  '<span class="muted" style="margin-left:auto;font-size:12px">' + (r.edit && r.edit.length ? r.edit.length + ' 个模块可编辑' : '仅查看') + '</span></div>' +
                '<div class="muted" style="font-size:12.5px;margin-top:4px">' + esc(r.desc || '') + '</div></div>').join('') :
              '<p class="muted">暂无角色数据</p>') +
          '</div></div></div>' +
      '</div>';

    $('#settingsSave').onclick = async () => {
      const form = $('#settingsForm');
      const next = Object.assign({}, st);
      ['school', 'className', 'grade', 'year', 'term', 'week', 'teacherName'].forEach(k => {
        next[k] = form.querySelector('[name="' + k + '"]').value.trim();
      });
      next.pageSize = Math.max(5, Math.min(200, num(form.querySelector('[name="pageSize"]').value) || 20));
      next.conductBase = num(form.querySelector('[name="conductBase"]').value);
      try {
        await mutateDb(d => { d.settings = Object.assign({}, d.settings, next); });
        toast('班级设置已保存', 'success');
        renderPage();
      } catch (err) { toast(err.message, 'error'); }
    };
  }

  function setField(name, label, value, span, type) {
    return '<div class="field' + (span === 2 ? ' span-2' : '') + '"><label for="set_' + name + '">' + label + '</label>' +
      '<input id="set_' + name + '" name="' + name + '" type="' + (type || 'text') + '" value="' + esc(value === undefined || value === null ? '' : value) + '"></div>';
  }

  /* ---------------- 语文工作台 / 仓库 ---------------- */
  async function pageYuwen(box) {
    let ov = null;
    let err = '';
    try { ov = await api('/api/admin/github/overview'); } catch (e) { err = e.message; }
    state.ghOverview = ov;
    let tree = null;
    if (ov) {
      try { tree = await api('/api/admin/github/tree?path=' + encodeURIComponent(state.ghPath)); } catch (e) { tree = null; }
    }
    let commits = [];
    if (ov) {
      try { commits = await api('/api/admin/github/commits?per_page=6'); } catch (e) { commits = []; }
    }

    if (err) {
      box.innerHTML = '<div class="card card-pad"><div class="notice err"><div><b>无法读取 GitHub 仓库</b><br>' + esc(err) + '</div></div>' +
        '<p class="muted" style="margin-top:12px;font-size:13px">请确认网络可访问 GitHub，或检查服务端 GITHUB_REPO 配置。</p></div>';
      return;
    }

    const repo = ov.repo;
    box.innerHTML =
      '<div class="hero mb-20" style="background:linear-gradient(120deg,#3a1f1a 0%,#6b3328 55%,#8a3b2e 100%)">' +
        '<h2 class="serif" style="letter-spacing:.02em">语文教师个人工作台</h2>' +
        '<p>在线管理 GitHub Pages 站点仓库，修改数据与页面后提交即可自动发布。</p>' +
        '<div class="hero-actions">' +
          '<a class="btn btn-primary" href="' + esc(ov.siteUrl) + '" target="_blank" rel="noopener">' + icon('external', 15) + '打开线上站点</a>' +
          '<a class="btn" href="' + esc(repo.html_url) + '" target="_blank" rel="noopener">' + icon('code', 15) + 'GitHub 仓库</a>' +
          '<button class="btn" id="ghRefresh">' + icon('refresh', 15) + '刷新</button>' +
        '</div></div>' +

      (ov.configured ? '' : '<div class="notice warn mb-16"><div class="grow"><b>当前为只读模式</b>：未配置 GITHUB_TOKEN，可浏览文件但不能在线提交。请在服务端环境变量中设置具备仓库写权限的 Token。</div></div>') +

      '<div class="grid g-3 mb-16">' +
        infoCard('仓库', repo.full_name, repo.default_branch + ' 分支' + (repo.private ? ' · 私有' : ' · 公开'), 'git') +
        infoCard('最近提交', ov.latestCommit ? ov.latestCommit.short : '—', ov.latestCommit ? fmtTime(ov.latestCommit.date) : '暂无提交', 'clock') +
        infoCard('线上站点', 'GitHub Pages', ov.pages && ov.pages.status ? '状态：' + ov.pages.status : '已发布', 'external') +
      '</div>' +

      '<div class="grid g-2" style="align-items:start">' +
        '<div class="card"><div class="card-head"><h3>仓库文件</h3><span class="sub">' + (ov.configured ? '点击文件在线编辑' : '只读浏览') + '</span></div>' +
          '<div class="card-body" style="padding-top:12px">' + crumbsHtml(state.ghPath) + '</div>' +
          '<div id="treeBox">' + (tree ? treeHtml(tree.entries) : '<div class="empty"><p>目录读取失败</p></div>') + '</div>' +
          '<div class="card-body" style="border-top:1px solid var(--line-2);padding-top:12px"><div class="muted" style="font-size:12px;margin-bottom:8px">快速编辑</div>' +
            '<div class="row-wrap">' +
              '<button class="btn btn-sm" data-quick="index.html">index.html</button>' +
              '<button class="btn btn-sm" data-quick="assets/js/data.js">data.js</button>' +
              '<button class="btn btn-sm" data-quick="assets/css/app.css">app.css</button>' +
            '</div></div></div>' +

        '<div class="card"><div class="card-head"><h3>最近提交</h3><span class="sub">' + esc(repo.default_branch) + '</span></div>' +
          (commits.length ? '<div class="card-body"><div class="timeline">' + commits.map(c =>
            '<div class="tl-item"><div class="tl-time">' + esc(fmtTime(c.date)) + ' · ' + esc(c.author) + '</div>' +
            '<div class="tl-title mono" style="font-size:12.5px">' + esc(c.short) + '</div>' +
            '<div class="tl-desc">' + esc((c.message || '').split('\n')[0]) + '</div></div>').join('') + '</div></div>' :
            '<div class="empty"><p>暂无提交记录</p></div>') +
        '</div>' +
      '</div>';

    $('#ghRefresh').onclick = () => { renderPage(); };
    $$('[data-dir]', box).forEach(b => {
      b.onclick = () => { state.ghPath = b.getAttribute('data-dir'); renderPage(); };
    });
    $$('[data-file]', box).forEach(b => {
      b.onclick = () => openFileEditor(b.getAttribute('data-file'), ov.configured);
    });
    $$('[data-quick]', box).forEach(b => {
      b.onclick = () => openFileEditor(b.getAttribute('data-quick'), ov.configured);
    });
    $$('[data-crumb]', box).forEach(b => {
      b.onclick = () => { state.ghPath = b.getAttribute('data-crumb'); renderPage(); };
    });
  }

  function infoCard(label, value, foot, ic) {
    return '<div class="stat"><div class="label">' + icon(ic, 14) + label + '</div>' +
      '<div class="value" style="font-size:17px;margin-top:8px;word-break:break-all">' + esc(value) + '</div>' +
      '<div class="foot">' + esc(foot) + '</div></div>';
  }
  function crumbsHtml(p) {
    if (!p) return '<div class="crumbs"><span>仓库根目录</span></div>';
    const parts = p.split('/');
    let acc = '';
    const segs = parts.map((part, i) => {
      acc = acc ? acc + '/' + part : part;
      const path = acc;
      return (i > 0 ? '<span class="sep">/</span>' : '') + '<button data-crumb="' + esc(path) + '">' + esc(part) + '</button>';
    });
    return '<div class="crumbs"><button data-crumb="">根目录</button><span class="sep">/</span>' + segs.join('') + '</div>';
  }
  function treeHtml(entries) {
    if (!entries.length) return '<div class="empty" style="padding:28px"><p>空目录</p></div>';
    return '<ul class="tree">' + entries.map(it =>
      '<li ' + (it.type === 'dir' ? 'data-dir="' + esc(it.path) + '"' : 'data-file="' + esc(it.path) + '"') + '>' +
        '<span class="type">' + icon(it.type === 'dir' ? 'folder' : 'file', 16) + '</span>' +
        '<span>' + esc(it.name) + '</span>' +
        '<span class="sz">' + (it.type === 'dir' ? '目录' : formatSize(it.size)) + '</span>' +
      '</li>').join('') + '</ul>';
  }
  function formatSize(n) {
    if (n === undefined || n === null) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }

  async function openFileEditor(filePath, canWrite) {
    let file;
    try {
      file = await api('/api/admin/github/file?path=' + encodeURIComponent(filePath));
    } catch (e) {
      toast(e.message, 'error');
      return;
    }
    if (file.binary) {
      toast('二进制文件暂不支持在线编辑', 'warn');
      return;
    }
    const m = openModal({
      title: file.name,
      subtitle: file.path + ' · ' + formatSize(file.size),
      size: 'wide',
      body:
        '<div class="editor-wrap"><div class="editor-bar"><span>' + esc(file.path) + '</span><div class="spacer" style="flex:1"></div>' +
          '<span>' + (canWrite ? '可编辑' : '只读') + '</span></div>' +
          '<textarea id="fileEditor" spellcheck="false"' + (canWrite ? '' : ' readonly') + '>' + esc(file.content) + '</textarea></div>' +
        (canWrite ? '<div class="field" style="margin-top:14px"><label for="commitMsg">提交说明</label>' +
          '<input id="commitMsg" placeholder="如 更新学生名单与成绩数据" value="管理后台更新 ' + esc(file.path) + '"></div>' : '') +
        '<div id="editError" style="color:var(--danger);font-size:12.5px;margin-top:10px"></div>',
      footer: '<button class="btn" data-cancel>关闭</button>' +
        (canWrite ? '<button class="btn btn-accent" data-save>提交修改</button>' : ''),
      onMount(el, close) {
        el.querySelector('[data-cancel]').onclick = close;
        const saveBtn = el.querySelector('[data-save]');
        if (!saveBtn) return;
        saveBtn.onclick = async () => {
          const content = el.querySelector('#fileEditor').value;
          const message = el.querySelector('#commitMsg').value.trim() || ('管理后台更新 ' + file.path);
          if (content === file.content) {
            el.querySelector('#editError').textContent = '内容没有变化，无需提交';
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = '正在提交…';
          try {
            const r = await api('/api/admin/github/file', {
              method: 'PUT',
              body: { path: file.path, content, sha: file.sha, message }
            });
            toast('已提交，版本 ' + (r.commit && r.commit.short ? r.commit.short : ''), 'success');
            close();
            renderPage();
          } catch (e) {
            el.querySelector('#editError').textContent = e.message + (e.detail ? '：' + JSON.stringify(e.detail) : '');
            saveBtn.disabled = false;
            saveBtn.textContent = '提交修改';
          }
        };
      }
    });
    return m;
  }

  /* ---------------- 启动 ---------------- */
  async function boot() {
    if (!state.token) return renderLogin();
    try {
      const r = await api('/api/admin/session');
      state.adminUser = r.user;
    } catch (e) {
      state.token = '';
      localStorage.removeItem('twa_token');
      return renderLogin(e.status === 401 ? '登录已失效，请重新登录' : e.message);
    }
    renderShell();
  }

  window.addEventListener('hashchange', () => {
    const p = location.hash.replace(/^#\/?/, '') || 'dashboard';
    if (PAGE_KEYS.indexOf(p) >= 0 && p !== state.page && state.token) {
      state.page = p;
      state.db = null;
      renderShell();
    }
  });

  boot();
})();
