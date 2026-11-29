/* ===========================================================
   OSSim 内核 · runtime.js —— 系统装载 + 电源（选系统的入口页在 core/entry.js）
   · 系统目录 OSSim.SHELLS（顺序即入口选择页的顺序）
   · 每个系统在 shells/<id>/index.js 里调用 OSSim.defineShell({...}) 注册
   · 运行时按需加载该系统的样式与脚本，然后 mount(root, ctx)
   · 桌面系统：逻辑分辨率 ≥ 1000×620，屏幕不够就整体缩放
   · 手机系统：桌面浏览器里放进手机外框；手机竖屏直接全屏
   URL 参数（调试/截图用）：
     ?os=<id>     直接启动某系统（跳过入口选择页）
     &fast=1      跳过开机动画和登录（系统自行实现）
     &app=<appId> 进入桌面后打开某应用（系统自行实现）
     &reset=1     启动前清空该系统数据
     &w=1440&h=900 强制逻辑分辨率（截图用）
     &frame=0     手机/平板系统不显示外框
     &nest=<n>    套娃：作为第 n 层虚拟机运行（由 OSSim.vm 自动加，存储与外层隔离）
     &touch=1|0   桌面系统强制开/关触屏模式（core/touch.js；默认只在纯触屏设备上开），会传给虚拟机里的下一层
     &rot=1       横屏舞台里的内层（core/entry.js 自动加；存储与顶层相同；关机/回选择页交给顶层处理）
   不带 os 打开（含虚拟机内层）、系统回选择页、关机后点一下、出错后点一下 → 一律是 core/entry.js 的入口选择页；重启 → 直接重开同一个系统
   发布包（tools/build_toy.py 生成）：index.html 在内核之前写 window.OSSim = { BUNDLED: {...} }，
     入口页只加载 core/bundle.css + core/bundle.js；开机时加载 core/bundle-sys.js + shells/<id>/bundle.css + bundle.js（见下文"发布包"）；
     开发时（没有 BUNDLED）照旧按 defineShell 的 styles/scripts 逐个加载散文件
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const { h, q, esc, sleep } = OSSim.u;

  OSSim.version = '0.2.0';
  OSSim.SHELLS = [
    { id: 'xp', name: 'Microsoft Windows XP', sub: 'Professional', form: 'desktop' },
    { id: 'win7', name: 'Windows 7', sub: '旗舰版', form: 'desktop' },
    { id: 'win10', name: 'Windows 10', sub: '专业版', form: 'desktop' },
    { id: 'win11', name: 'Windows 11', sub: '专业版', form: 'desktop' },
    { id: 'ubuntu', name: 'Ubuntu', sub: '24.04 LTS', form: 'desktop' },
    { id: 'chromeos', name: 'ChromeOS', sub: '', form: 'desktop' },
    { id: 'macos', name: 'macOS', sub: 'Sequoia', form: 'desktop' },
    { id: 'ios', name: 'iOS', sub: '18', form: 'phone', device: 'iphone', screen: { w: 393, h: 852 } },
    { id: 'ipados', name: 'iPadOS', sub: '18', form: 'tablet', device: 'ipad', screen: { w: 1180, h: 820 } },
    { id: 'android', name: 'Android', sub: '15', form: 'phone', device: 'pixel', screen: { w: 412, h: 915 } }
  ];
  const NEST = Math.max(0, parseInt(new URLSearchParams(location.search).get('nest') || '0', 10) || 0);
  OSSim.nest = NEST;          // 0 = 最外层；n = 第 n 层虚拟机
  OSSim.MAX_NEST = Infinity;   // 用户要求：套娃不限层数（层数太多时浏览器会变慢，由用户自己决定）
  const DESK_MIN = { w: 1000, h: 620 };

  const defs = Object.create(null);
  OSSim.defineShell = function (def) {
    if (!def || !def.id) throw new Error('defineShell 需要 id');
    defs[def.id] = def;
  };
  OSSim.shells = defs;

  const params = new URLSearchParams(location.search);
  const ROT = OSSim.rot = !NEST && params.get('rot') === '1' && window.parent !== window;   // 横屏舞台里的内层
  const base = (function () {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/core\/(?:runtime|bundle)\.js.*$/, '') : location.href.replace(/[^/]*$/, '');   // 发布包里本文件在 core/bundle.js 中
  })();
  OSSim.base = base;
  OSSim.url = p => base + String(p).replace(/^\//, '');

  const app = document.getElementById('ossim');
  const screen = OSSim.screen = { root: null, scale: 1, w: 0, h: 0, form: null, framed: false };
  const prefs = OSSim.store.ns('_boot');

  /* ================= 屏幕布局 ================= */
  let layoutFn = null;
  function vw() { return window.innerWidth; }
  function vh() { return window.innerHeight; }
  window.addEventListener('resize', () => layoutFn && layoutFn());
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => layoutFn && layoutFn());

  function makeDesktopScreen() {
    app.innerHTML = '';
    const el = h('<div class="ossim-screen"></div>');
    app.appendChild(el);
    screen.root = el; screen.form = 'desktop'; screen.framed = false;
    // 触屏模式（core/touch.js）：手机/平板上固定横屏逻辑分辨率 + 手势转鼠标；电脑上返回 null，走下面原来的布局
    const touchLayout = OSSim.touch && OSSim.touch.attach ? OSSim.touch.attach(el, { params, emit: emitAll }) : null;
    if (touchLayout) { layoutFn = touchLayout; layoutFn(); return el; }
    layoutFn = () => {
      const W = vw(), H = vh();
      const fw = +params.get('w') || 0, fh = +params.get('h') || 0;
      let s, lw, lh;
      if (fw && fh) { s = Math.min(W / fw, H / fh); lw = fw; lh = fh; }
      else { s = Math.min(1, W / DESK_MIN.w, H / DESK_MIN.h); lw = W / s; lh = H / s; }
      lw = Math.round(lw); lh = Math.round(lh);
      Object.assign(el.style, { width: lw + 'px', height: lh + 'px', transform: s === 1 ? '' : 'scale(' + s + ')' });
      el.style.left = fw ? Math.round((W - lw * s) / 2) + 'px' : '0px';
      el.style.top = fw ? Math.round((H - lh * s) / 2) + 'px' : '0px';
      const changed = screen.w !== lw || screen.h !== lh || screen.scale !== s;
      screen.w = lw; screen.h = lh; screen.scale = s;
      if (changed) emitAll('resize', { w: lw, h: lh, scale: s });
    };
    layoutFn();
    return el;
  }

  function makePhoneScreen(meta, onButton) {
    app.innerHTML = '';
    const forceNoFrame = params.get('frame') === '0';
    const W0 = vw(), H0 = vh();
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const fullscreen = meta.form === 'tablet'
      ? forceNoFrame || (!NEST && touch && Math.min(W0, H0) >= 600) // 真平板上直接全屏；虚拟机里（nest>0）保留外框，保证比例不变形
      : forceNoFrame || (W0 < 600 && H0 > W0) || (H0 < 600 && W0 > H0 && Math.min(W0, H0) < 500 && touch);
    screen.form = meta.form;
    if (fullscreen) {
      const el = h('<div class="ossim-screen"></div>');
      app.appendChild(el);
      screen.root = el; screen.framed = false;
      layoutFn = () => {
        const W = vw(), H = vh();
        Object.assign(el.style, { width: W + 'px', height: H + 'px', transform: '' });
        const changed = screen.w !== W || screen.h !== H;
        screen.w = W; screen.h = H; screen.scale = 1;
        if (changed) emitAll('resize', { w: W, h: H, scale: 1 });
      };
      layoutFn();
      return el;
    }
    const sw = meta.screen.w, sh = meta.screen.h;
    const stage = h('<div class="ossim-stage">' +
      '<button class="stage-exit" title="返回选择系统">⏻ 选择系统</button>' +
      '<div class="ossim-device ' + esc(meta.device || 'iphone') + '">' +
        '<div class="dev-btn action" data-btn="action"></div>' +
        '<div class="dev-btn vol-up" data-btn="volume-up"></div>' +
        '<div class="dev-btn vol-down" data-btn="volume-down"></div>' +
        '<div class="dev-btn power" data-btn="power"></div>' +
        '<div class="dev-screen ossim-screen-phone"></div>' +
      '</div></div>');
    app.appendChild(stage);
    const dev = q('.ossim-device', stage);
    const scr = q('.dev-screen', stage);
    const bezel = meta.device === 'pixel' ? 12 : meta.device === 'ipad' ? 22 : 14;
    const ow = sw + bezel * 2, oh = sh + bezel * 2;
    Object.assign(dev.style, { width: ow + 'px', height: oh + 'px' });
    screen.root = scr; screen.framed = true;
    q('.stage-exit', stage).addEventListener('click', () => power('menu'));
    // 硬件按键：电源短按/长按、音量、操作按钮
    stage.querySelectorAll('.dev-btn').forEach(b => {
      const kind = b.getAttribute('data-btn');
      let t = null, long = false;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); long = false;
        if (kind === 'power' || kind === 'action') t = setTimeout(() => { long = true; onButton(kind + '-hold'); }, 800);
        else onButton(kind);
      });
      const up = () => { if (t) { clearTimeout(t); t = null; if (!long) onButton(kind + '-press'); } };
      b.addEventListener('pointerup', up); b.addEventListener('pointerleave', () => { if (t) { clearTimeout(t); t = null; } });
    });
    layoutFn = () => {
      const W = vw(), H = vh();
      const s = Math.min(1.15, (H * 0.94) / oh, (W * 0.94) / ow);
      dev.style.transform = 'scale(' + s + ')';
      dev.style.left = Math.round((W - ow * s) / 2) + 'px';
      dev.style.top = Math.round((H - oh * s) / 2) + 'px';
      const changed = screen.scale !== s || screen.w !== sw;
      screen.w = sw; screen.h = sh; screen.scale = s;
      if (changed) emitAll('resize', { w: sw, h: sh, scale: s });
    };
    layoutFn();
    return scr;
  }

  /* ================= 系统装载 ================= */
  let current = null; // { id, def, ctx, cleanups, em }
  function emitAll(type, data) { if (current) current.em.emit(type, data); }

  // 脚本的 load 事件在脚本执行完之后才触发，所以 loadScript 一完成 defineShell 就已经调用过了（几个系统同时预下载也不会串）
  function loadDef(id) {
    if (defs[id]) return Promise.resolve(defs[id]);
    return OSSim.u.loadScript(OSSim.url('shells/' + id + '/index.js') + cacheBust()).then(() => {
      if (defs[id]) return defs[id];
      throw new Error('shells/' + id + '/index.js 没有调用 OSSim.defineShell({ id: "' + id + '" })');
    });
  }
  function cacheBust() { return params.get('nocache') ? '?t=' + Date.now() : ''; }
  function bust(u) { const b = cacheBust(); return b ? u + (u.indexOf('?') < 0 ? '?' : '&') + b.slice(1) : u; }
  function resolveAsset(id, p) {
    if (/^(https?:)?\/\//.test(p) || /^data:/.test(p)) return p;
    if (p[0] === '/') return OSSim.url(p);
    return OSSim.url('shells/' + id + '/' + p);
  }

  /* ================= 发布包 =================
     tools/build_toy.py 生成的 index.html 在内核之前写：
       window.OSSim = { BUNDLED: { core, sys: 'core/bundle-sys.js?v=…', shells: { <id>: { js: 'shells/<id>/bundle.js?v=…', css: '…bundle.css?v=…' } } } }
     （路径相对项目根，?v= 是内容指纹，内容不变地址就不变，HTTP 缓存能一直用）
     · core/bundle.js     = 入口页必需的内核（index.html 里同步加载）
     · core/bundle-sys.js = 进系统才用的内核（vfs/wm/term/vm），开机时和系统的包一起加载
     · shells/<id>/bundle.js = index.js + defineShell 的 scripts（按顺序拼接）；bundle.css = styles
     运行中按需加载的文件（shared/apps/<id>.js、shared/web/bilibili.js、shared/toy/toy.js、虚拟机里的下一层……）不进包，照旧按需加载 */
  const BUNDLED = OSSim.BUNDLED && OSSim.BUNDLED.shells ? OSSim.BUNDLED : null;
  const bundleOf = id => (BUNDLED && BUNDLED.shells[id]) || null;
  // 开机要加载的文件：{ css: [地址], js: [地址] }。预下载用的是同一份地址，开机时才能直接命中 HTTP 缓存
  function bootFiles(id) {
    const b = bundleOf(id), sys = BUNDLED && BUNDLED.sys ? [bust(OSSim.url(BUNDLED.sys))] : [];   // bundle-sys.js 必须排在系统脚本前面
    if (b) return Promise.resolve({ css: [b.css].filter(Boolean).map(p => bust(OSSim.url(p))), js: sys.concat([b.js].filter(Boolean).map(p => bust(OSSim.url(p)))) });
    return loadDef(id).then(def => ({
      css: (def.styles || []).map(p => bust(resolveAsset(id, p))),
      js: sys.concat((def.scripts || []).map(p => bust(resolveAsset(id, p))))
    }));
  }

  /* ================= 预下载（core/entry.js 调用） =================
     prefetch(id)：入口页画完后空闲时预下载"上次使用"的系统；手指按下 / 鼠标停在设备卡片上时预下载那一个。
     只下载进 HTTP 缓存、不执行：<link rel="prefetch">；不支持的浏览器（如 Safari）用 fetch 读完丢掉。
     发布包 = core/bundle-sys.js + 该系统的 bundle.css/bundle.js（id 为空时只预下载 bundle-sys.js）；开发时 = 先执行很小的 index.js 拿到文件列表，再预下载散文件 */
  const warmed = Object.create(null);
  function warm(url) {
    if (warmed[url] || OSSim.u.isLoaded(url)) return;
    warmed[url] = true;
    try {
      const l = document.createElement('link');
      if (l.relList && l.relList.supports && l.relList.supports('prefetch')) {
        l.rel = 'prefetch'; l.href = url;
        document.head.appendChild(l);
        return;
      }
    } catch (e) {}
    try { fetch(url, { credentials: 'same-origin' }).then(r => r.ok && r.blob()).catch(() => {}); } catch (e) {}
  }
  function prefetch(id) {
    if (params.get('nocache') || current) return Promise.resolve();    // nocache 每次地址都不同，预下载没用
    if (!id || !OSSim.SHELLS.some(s => s.id === id)) { if (BUNDLED && BUNDLED.sys) warm(OSSim.url(BUNDLED.sys)); return Promise.resolve(); }
    return bootFiles(id).then(f => { f.css.concat(f.js).forEach(warm); }, () => {});
  }

  async function boot(id, o) {
    o = o || {};
    const meta = OSSim.SHELLS.find(s => s.id === id);
    if (!meta) return showError('未知系统：' + id);
    prefs.set('last', id);
    app.innerHTML = '<div class="ossim-loading">' + (o.restart ? '正在重新启动 ' : '正在加载 ') + esc(meta.name) + ' …</div>';
    try {
      if (params.get('reset') === '1') await OSSim.store.wipe(id);
      // 并行下载、按顺序执行（loadScript 用 async=false，插入顺序即执行顺序）。逐个 await 在 Toy CDN 上要几十个往返，Win11 要等 20 多秒
      // 发布包只有 core/bundle-sys.js + bundle.css + bundle.js 三个文件（bundle.js 开头就是 index.js，执行时 defineShell）
      const f = await bootFiles(id);
      await Promise.all(f.css.map(u => OSSim.u.loadCSS(u)).concat(f.js.map(u => OSSim.u.loadScript(u))));
      const def = defs[id];
      if (!def) throw new Error((bundleOf(id) ? bundleOf(id).js : 'shells/' + id + '/index.js') + ' 没有调用 OSSim.defineShell({ id: "' + id + '" })');
      // 包里已经执行过的散文件地址记成已加载：之后谁再 loadScript 同一个文件，不会再下载、再执行一遍
      if (bundleOf(id)) OSSim.u.markLoaded(['index.js'].concat(def.styles || [], def.scripts || []).map(p => resolveAsset(id, p)));
      if (def.ready) await def.ready();
      mount(meta, def, o);
    } catch (e) {
      console.error(e);
      showError('无法启动 ' + meta.name + '\n\n' + (e && e.stack || e));
    }
  }

  function mount(meta, def, o) {
    const em = new OSSim.Emitter();
    const cleanups = [];
    const host = meta.form !== 'desktop'
      ? makePhoneScreen(meta, kind => em.emit(kind))
      : makeDesktopScreen();
    const root = h('<div class="ossim-shell-root os-' + meta.id + '"></div>');
    host.appendChild(root);
    const ctx = {
      id: meta.id, meta, def, root, params,
      fast: params.get('fast') === '1' || !!o.fast,
      openApp: params.get('app') || null,
      store: OSSim.store.ns(meta.id),
      screen,
      on: (t, f) => em.on(t, f),
      emit: (t, d) => em.emit(t, d),
      listen(target, type, fn, opts) { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); },
      timeout(fn, ms) { const t = setTimeout(fn, ms); cleanups.push(() => clearTimeout(t)); return t; },
      interval(fn, ms) { const t = setInterval(fn, ms); cleanups.push(() => clearInterval(t)); return t; },
      cleanup(fn) { cleanups.push(fn); },
      asset: p => resolveAsset(meta.id, p),
      url: OSSim.url,
      /* 电源：系统先播完自己的关机/重启动画，再调用这里
         'off' 黑屏（点一下回到入口选择页） / 'restart' 直接重开本系统 / 'menu' 回入口选择页 */
      power: action => power(action),
      /* 恢复出厂：清空本系统设置和文件，然后重启 */
      async wipe() { await OSSim.store.wipe(meta.id); power('restart'); }
    };
    current = { id: meta.id, def, ctx, cleanups, em };
    const vis = () => em.emit('visibility', document.visibilityState);
    document.addEventListener('visibilitychange', vis);
    cleanups.push(() => document.removeEventListener('visibilitychange', vis));
    try {
      const r = def.mount(root, ctx);
      if (r && r.catch) r.catch(e => { console.error(e); showError(meta.name + ' 运行出错\n\n' + (e && e.stack || e)); });
    } catch (e) {
      console.error(e);
      showError(meta.name + ' 运行出错\n\n' + (e && e.stack || e));
    }
  }

  function unmount() {
    if (!current) return;
    try { current.def.unmount && current.def.unmount(current.ctx); } catch (e) { console.error(e); }
    current.cleanups.splice(0).forEach(f => { try { f(); } catch (e) {} });
    if (OSSim.touch && OSSim.touch.detach) OSSim.touch.detach();
    current = null;
    layoutFn = null;
  }

  function cleanUrl() {
    const u = new URL(location.href);
    ['os', 'fast', 'app', 'reset', 'w', 'h', 'frame'].forEach(k => u.searchParams.delete(k)); // nest、touch 保留：虚拟机里回到的是虚拟机自己的选择页，触屏开关也不丢
    return u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash;
  }
  // 回到入口选择页：系统里回选择页、关机后点一下、出错后点一下（重新载入页面，把上一个系统的脚本和状态清干净）
  function toMenu() {
    location.href = cleanUrl();
  }
  function power(action) {
    const id = current && current.id;
    // 横屏舞台里的内层：关机/回选择页交给顶层（拆掉舞台，竖屏显示关机屏或入口选择页）；重启仍在内层原地重启
    if (ROT && action !== 'restart') {
      unmount(); app.innerHTML = '';
      try { window.parent.postMessage({ ossim: 'rot-exit', action, os: id }, '*'); } catch (e) {}
      return;
    }
    // 套娃：告诉外层的虚拟机应用"我关机/重启了"
    if (NEST && window.parent !== window) { try { window.parent.postMessage({ ossim: 'power', action, os: id }, '*'); } catch (e) {} }
    if (action === 'restart') {
      try { sessionStorage.setItem('ossim:reboot', id || ''); } catch (e) {}
      unmount();
      app.innerHTML = '';
      setTimeout(() => location.reload(), 120);
      return;
    }
    if (action === 'menu') {
      unmount();
      app.innerHTML = '';
      toMenu();
      return;
    }
    // off
    unmount();
    app.innerHTML = '';
    const off = h('<div class="ossim-off"><div><div class="pw"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg></div>已关机 · 点一下回到选择页</div></div>');
    app.appendChild(off);
    const go = toMenu;
    setTimeout(() => { off.addEventListener('click', go); window.addEventListener('keydown', go, { once: true }); }, 400);
  }

  function showError(msg) {
    unmount();
    app.innerHTML = '';
    const el = h('<div class="ossim-error"></div>');
    el.textContent = msg + '\n\n按任意键或点击返回选择页';
    app.appendChild(el);
    setTimeout(() => {
      const go = toMenu;
      el.addEventListener('click', go); window.addEventListener('keydown', go, { once: true });
    }, 300);
  }

  /* ================= 入口选择页（core/entry.js） ================= */
  function showEntry() { unmount(); OSSim.entry.show(app); }

  /* ================= 入口 ================= */
  OSSim.runtime = { boot, showEntry, power, unmount, prefetch, get bundled() { return !!BUNDLED; }, get current() { return current; } };

  function start() {
    if (isFinite(OSSim.MAX_NEST) && NEST > OSSim.MAX_NEST) return showError('虚拟机嵌套层数过多（最多 ' + OSSim.MAX_NEST + ' 层）。\n外层电脑的资源不够再启动一台虚拟机了。');
    if (NEST && window.parent !== window) { try { window.parent.postMessage({ ossim: 'ready', nest: NEST }, '*'); } catch (e) {} }
    let reboot = null;
    try { reboot = sessionStorage.getItem('ossim:reboot'); sessionStorage.removeItem('ossim:reboot'); } catch (e) {}
    const direct = params.get('os');
    if (direct) return boot(direct, { restart: reboot === direct });
    if (ROT) return power('menu');              // 横屏舞台内层没有系统可启动：交还顶层
    // 重启：直接重开同一个系统（触屏设备上的桌面系统照常进横屏舞台）
    if (reboot && OSSim.SHELLS.some(s => s.id === reboot)) return OSSim.entry ? OSSim.entry.launch(reboot, { restart: true }) : boot(reboot, { restart: true });
    // 其余情况（首次打开、虚拟机内层、回选择页/关机/出错后）→ 入口选择页
    showEntry();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
