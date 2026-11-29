/* ===========================================================
   OSSim 内核 · bugreport.js —— 「汇报 Bug」：入口页页脚右侧的小按钮 + 弹窗；页面一启动就开始收集控制台错误
   index.html 里排在内核第一个（比 util.js 还早），后面所有脚本的报错都能收到；发布包里同样在 core/bundle.js 最前面。
   OSSim.bug:
     errors()      最近 20 条错误 [{ k 种类 error|promise|console|resource, m 消息, f 文件, l 行, c 列, t 时间, n 层数（0 不写）, x 连续重复次数 }]
                   来源：window.onerror（含资源加载失败）、unhandledrejection、console.error（包一层，原样输出）；只留消息 + 文件 + 行号，截断。
                   存在 sessionStorage 'ossim-bug:errors'：同一标签页里各层虚拟机、横屏舞台共用，回选择页（重新载入页面）后还在
     info()        附带的设备信息（UA、平台、语言、屏幕、视口、像素比、触屏点数、是否 B 站 App、是否在 Toy、版本、上次使用的系统、
                   URL 参数（只留调试参数的值，其它参数的值换成"(略)"）、虚拟机层数、是否触屏模式、时间）——不收集账号、位置等个人信息
     endpoint()    上报地址：正式 = API；本机开发（localhost/127.0.0.1/[::1]/file:）默认 null = 不发，
                   URL 带 ?bugapi=<地址>（只写主机也行，自动补 /ossim/bug）才发；记在 sessionStorage，虚拟机内层也用它；?bugapi=0 清掉
     button()      入口页页脚里按钮的 HTML（core/entry.js 放进 .oe-foot，点击调 open）
     open(root)    在入口页根元素（.ossim-entry）里打开汇报弹窗；isOpen()
   网络：除 B 站外，整个项目唯一的请求就是这里 POST 到 API（服务器 = 独立的小服务，仓库 E:/AIMCSET/ossim-bugsvc，
         服务器上 D:/ossim-bugs，经 Caddy 反代；数据按天存成一条一个 json）。样式在 core/entry.css 的"汇报 Bug"一节
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  if (OSSim.bug) return;
  const API = 'https://xz.honghemc.cn:8443/ossim/bug';
  const KEY = 'ossim-bug:errors', API_KEY = 'ossim-bug:api', MAX = 20, TEXT_MAX = 2000, CONTACT_MAX = 60;
  const QS = new URLSearchParams(location.search);
  const NEST = Math.max(0, parseInt(QS.get('nest') || '0', 10) || 0);
  const ss = (() => { try { const s = window.sessionStorage; s.getItem(KEY); return s; } catch (e) { return null; } })();
  const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* ================= 收集控制台错误 ================= */
  // 文件地址只留站内路径（去掉协议、主机、查询串）
  function file(u) {
    if (!u) return '';
    u = String(u).split(/[?#]/)[0];
    const base = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
    return clip(u.indexOf(base) === 0 ? u.slice(base.length) : u.replace(/^[a-z][\w+.-]*:\/\/[^/]*/i, ''), 200);
  }
  // 调用栈里的位置（Chrome "at f (url:1:2)"、Safari/Firefox "f@url:1:2"）；skip = 跳过前几帧
  function frame(stack, skip) {
    const re = /((?:https?|file|blob):[^\s()@]*?):(\d+):(\d+)/g, all = [];
    let m; while ((m = re.exec(String(stack || ''))) && all.length <= (skip || 0)) all.push(m);
    const f = all[skip || 0];
    return f ? { f: file(f[1]), l: +f[2], c: +f[3] } : {};
  }
  function msgOf(v) {
    if (v && typeof v === 'object' && typeof v.message === 'string') return (v.name && v.name !== 'Error' ? v.name + ': ' : '') + v.message;
    if (typeof v === 'string') return v;
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  }
  const same = (a, b) => !!a && !!b && a.k === b.k && a.m === b.m && a.f === b.f && a.l === b.l && (a.n || 0) === (b.n || 0);
  function add(list, e) {   // 和上一条一样就只加次数
    const last = list[list.length - 1];
    if (same(last, e)) { last.x = (last.x || 1) + (e.x || 1); last.t = e.t; }
    else { list.push(Object.assign({}, e)); if (list.length > MAX) list.splice(0, list.length - MAX); }
  }
  let mem = [], pending = [], flushT = 0;   // mem = 本窗口收到的（sessionStorage 用不了时靠它）；pending = 还没写进 sessionStorage 的
  function load() { try { const a = JSON.parse(ss.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function flush() {
    clearTimeout(flushT); flushT = 0;
    if (!ss || !pending.length) { pending = []; return; }
    const list = load();                    // 先读再合并：别的层/窗口也在写
    pending.forEach(e => add(list, e)); pending = [];
    try { ss.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  function record(k, m, w) {
    try {
      if (!m) return;
      const e = { k, m: clip(m, 300), f: w.f || '', l: w.l || 0, c: w.c || 0, t: Date.now() };
      if (NEST) e.n = NEST;
      add(mem, e); add(pending, e);
      if (!flushT) flushT = setTimeout(flush, 400);
    } catch (er) {}
  }
  window.addEventListener('error', ev => {
    const t = ev.target;
    if (t && t !== window && t.nodeType === 1) return record('resource', '加载失败 ' + (t.tagName || '').toLowerCase() + ' ' + file(t.src || t.href || ''), {});
    const er = ev.error;
    record('error', er ? msgOf(er) : ev.message, ev.filename ? { f: file(ev.filename), l: ev.lineno, c: ev.colno } : frame(er && er.stack));
  }, true);   // 捕获阶段：资源加载失败不冒泡
  window.addEventListener('unhandledrejection', ev => { const r = ev.reason; record('promise', msgOf(r) || 'Promise 被拒绝', frame(r && r.stack)); });
  const origError = console.error;
  if (typeof origError === 'function') {
    console.error = function () {
      try {
        const a = Array.prototype.slice.call(arguments), er = a.find(x => x && typeof x === 'object' && typeof x.stack === 'string');
        record('console', a.map(msgOf).join(' '), er ? frame(er.stack) : frame(new Error().stack, 1));   // 第 0 帧是这里，第 1 帧是调用的地方
      } catch (e) {}
      return origError.apply(console, arguments);
    };
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  function errors() { flush(); return ss ? load() : mem.slice(); }

  /* ================= 设备信息 ================= */
  const SAFE = ['os', 'fast', 'app', 'reset', 'w', 'h', 'frame', 'nest', 'touch', 'rot', 'nocache', 'toymock', 'bugapi'];   // 调试参数：值照留
  function params() {
    const out = {}; let i = 0;
    QS.forEach((v, k) => { if (i++ < 20) out[clip(k, 30)] = SAFE.indexOf(k) >= 0 ? clip(v, 60) : '(略)'; });
    return out;
  }
  function info() {
    const n = navigator, s = window.screen || {}, ua = String(n.userAgent || ''), d = new Date();
    let last = null, touch = false;
    try { last = OSSim.store ? OSSim.store.ns('_boot').get('last', null) : null; } catch (e) {}
    try { touch = !!(OSSim.touch && OSSim.touch.wanted && OSSim.touch.wanted()); } catch (e) {}
    return {
      ua: clip(ua, 500), platform: clip((n.userAgentData && n.userAgentData.platform) || n.platform || '', 60),
      lang: n.language || '', langs: Array.from(n.languages || []).slice(0, 6),
      screen: { w: s.width, h: s.height, aw: s.availWidth, ah: s.availHeight, o: (s.orientation && s.orientation.type) || undefined },
      viewport: { w: window.innerWidth, h: window.innerHeight },
      dpr: window.devicePixelRatio || 1, touchPoints: n.maxTouchPoints || 0,
      biliApp: /BiliApp|BiliHarmony|bili-/i.test(ua), inToy: /(^|\.)bilibilitoy\.com$/i.test(location.hostname),
      version: OSSim.version || '', last: last || null, params: params(), nest: NEST, touchMode: touch,
      time: d.toISOString(), tz: -d.getTimezoneOffset()
    };
  }

  /* ================= 上报地址 ================= */
  const LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  function apiFrom(s) {
    s = String(s || '').trim();
    if (!/^https?:\/\/[^/]/i.test(s)) return null;
    try { const u = new URL(s); if (u.pathname === '/') u.pathname = '/ossim/bug'; return u.href; } catch (e) { return null; }
  }
  let devApi = null;
  if (LOCAL) {
    const q = QS.get('bugapi');
    try { if (q !== null && ss) { if (apiFrom(q)) ss.setItem(API_KEY, q); else ss.removeItem(API_KEY); } } catch (e) {}
    devApi = apiFrom(q !== null ? q : ss && ss.getItem(API_KEY));
  }
  const endpoint = () => (LOCAL ? devApi : API);

  /* ================= 按钮 + 弹窗 ================= */
  const IC = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 7.6a3 3 0 0 1 6 0"/><rect x="7" y="8" width="10" height="12.5" rx="5"/><path d="M12 12.5V20M7 13H3.5M17 13h3.5M7.4 17l-3 2M16.6 17l3 2M7.4 9.8l-3-2M16.6 9.8l3-2M10.2 5.2L8.8 3.2M13.8 5.2l1.4-2"/></svg>';
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const OK = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#6cc39f" opacity=".18"/><circle cx="24" cy="24" r="16" fill="#6cc39f"/>' +
    '<path d="M16.5 24.5l5 5 10-11" fill="none" stroke="#0d1a14" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const button = () => '<button class="oe-bug" type="button" title="汇报 Bug" aria-haspopup="dialog">' + IC + '<span>汇报 Bug</span></button>';
  const draft = { text: '', contact: '' };   // 关掉弹窗再打开，写了一半的内容还在（本次打开页面内）
  let cur = null;

  function open(root) {
    if (cur && cur.el.isConnected) { cur.focus(); return; }
    const { h, esc } = OSSim.u;
    const el = h('<div class="oe-bugdlg"><div class="oe-bug-card" role="dialog" aria-modal="true" aria-labelledby="oe-bug-t">' +
      '<div class="oe-bug-head"><span class="oe-bug-ic">' + IC + '</span><h2 id="oe-bug-t">汇报 Bug</h2>' +
        '<button type="button" class="oe-bug-x" data-act="close" aria-label="关闭">' + X + '</button></div>' +
      '<form class="oe-bug-form" novalidate>' +
        '<p class="oe-bug-tip">遇到了什么问题？在哪个系统里、做了什么、结果怎样，写得越具体越好修。会和下面的设备信息一起发给 UP 主。</p>' +
        '<div class="oe-bug-field"><textarea name="text" rows="5" maxlength="' + TEXT_MAX + '" aria-label="问题描述（必填）" ' +
          'placeholder="例如：在 Windows 11 里打开虚拟机再开 iOS，点「设置」后画面卡住不动……"></textarea><span class="oe-bug-count" aria-hidden="true"></span></div>' +
        '<input name="contact" type="text" maxlength="' + CONTACT_MAX + '" autocomplete="off" aria-label="联系方式（选填）" placeholder="联系方式（选填）：B 站昵称 / QQ">' +
        '<details class="oe-bug-dev"><summary>附带的设备信息<span></span></summary>' +
          '<p>只有下面这些：浏览器和设备型号、屏幕、版本、最近的报错，不含账号、位置等个人信息。</p><pre></pre></details>' +
        '<div class="oe-bug-end"><p class="oe-bug-msg" role="status" aria-live="polite"></p>' +   // 提示 + 按钮贴在底部，内容要滚动时也看得见
          '<div class="oe-bug-btns"><button type="button" data-act="close">取消</button><button type="submit" class="primary">提交</button></div></div>' +
      '</form></div></div>');
    const card = el.firstChild, form = card.querySelector('form'), ta = form.elements.text, ci = form.elements.contact;
    const count = form.querySelector('.oe-bug-count'), dev = form.querySelector('details'), pre = dev.querySelector('pre');
    const msgEl = form.querySelector('.oe-bug-msg'), submit = form.querySelector('[type="submit"]');
    let sending = false, ac = null, closed = false;
    ta.value = draft.text; ci.value = draft.contact;
    const counter = () => { count.textContent = ta.value.length + '/' + TEXT_MAX; };
    const preview = () => {
      const errs = errors();
      dev.querySelector('summary span').textContent = errs.length ? '（含 ' + errs.length + ' 条最近的报错）' : '';
      pre.textContent = JSON.stringify({ info: info(), errors: errs }, null, 2);
    };
    const msg = (t, err) => { msgEl.textContent = t || ''; msgEl.classList.toggle('err', !!err); };
    const busy = b => { submit.disabled = b; ta.readOnly = b; ci.readOnly = b; submit.textContent = b ? '提交中…' : submit.dataset.retry ? '重试' : '提交'; };
    counter(); preview();
    ta.addEventListener('input', () => { counter(); if (msgEl.classList.contains('err')) msg(''); });
    dev.addEventListener('toggle', () => { if (dev.open) preview(); });

    // 软键盘弹出时（visualViewport 变小）把遮罩限制在可见区域里，弹窗不被键盘挡住
    const vv = window.visualViewport;
    const fitVV = () => {
      if (!el.isConnected) return cleanup();
      if (vv) { el.style.top = vv.offsetTop + 'px'; el.style.height = vv.height + 'px'; }
    };
    if (vv) { vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); fitVV(); }
    function cleanup() { if (vv) { vv.removeEventListener('resize', fitVV); vv.removeEventListener('scroll', fitVV); } if (cur && cur.el === el) cur = null; }
    function close() {
      if (closed) return;
      closed = true;
      if (ac) try { ac.abort(); } catch (e) {}
      if (form.isConnected) { draft.text = ta.value; draft.contact = ci.value; }
      cleanup(); el.remove();
      const b = root.querySelector('.oe-bug'); if (b) b.focus({ preventScroll: true });
    }
    function done(id) {
      draft.text = ''; draft.contact = '';
      card.innerHTML = '<div class="oe-bug-ok">' + OK + '<h2 id="oe-bug-t">已收到，谢谢！</h2>' +
        '<p>UP 主会尽快查看和修复。' + (id ? '<br><span>编号 ' + esc(String(id)) + '</span>' : '') + '</p>' +
        '<button type="button" class="primary" data-act="close">好的</button></div>';
      card.querySelector('button').focus({ preventScroll: true });
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending) return;
      const text = ta.value.trim();
      if (text.length < 2) { msg('请先写几句描述，说说遇到了什么问题', true); ta.focus(); return; }
      const body = { v: 1, text: text.slice(0, TEXT_MAX), contact: ci.value.trim().slice(0, CONTACT_MAX), info: info(), errors: errors() };
      const url = endpoint();
      if (!url) {
        console.info('[汇报 Bug] 本机开发环境默认不发送（网址加 ?bugapi=<测试服务地址> 才发），本来要发的内容：', body);
        return msg('本机开发环境默认不发送：网址加 ?bugapi=<测试服务地址> 才会提交', true);
      }
      sending = true; busy(true); msg('正在提交…');
      ac = window.AbortController ? new AbortController() : null;
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; if (ac) ac.abort(); }, 15000);
      let ok = false, why = '';
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
          mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ac ? ac.signal : undefined });
        let j = null; try { j = await r.json(); } catch (er) {}
        if (r.ok && j && j.ok) { ok = true; if (!closed) done(j.id); }
        else why = (j && j.error) || '服务器没有收下（HTTP ' + r.status + '），请稍后重试';
      } catch (er) {
        why = timedOut ? '连接超时，请检查网络后重试' : '网络连接失败，请检查网络后重试';
      }
      clearTimeout(timer); sending = false; ac = null;
      if (ok || closed) return;
      submit.dataset.retry = '1'; busy(false); msg('提交失败：' + why, true);
    });
    el.addEventListener('click', e => {
      if (e.target === el) return close();                       // 点遮罩关闭（写了的内容留着）
      const b = e.target.closest('[data-act="close"]'); if (b) close();
    });
    el.addEventListener('keydown', e => {
      e.stopPropagation();                                        // 别让入口页的方向键/回车处理拿走
      if (e.key === 'Escape') { e.preventDefault(); return close(); }
      if (e.key !== 'Tab') return;
      const f = Array.from(card.querySelectorAll('button, textarea, input, summary')).filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    root.appendChild(el);
    const focus = () => {
      // 电脑上直接把光标放进文本框；触屏设备上不自动弹键盘，先让人看清弹窗
      const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
      (fine && ta.isConnected ? ta : card.querySelector('button')).focus({ preventScroll: true });
    };
    cur = { el, focus, close };
    focus();
  }

  OSSim.bug = { errors, info, endpoint, button, open, isOpen: () => !!(cur && cur.el.isConnected), API };
})();
