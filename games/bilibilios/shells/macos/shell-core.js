/* ===========================================================
   macOS · 外壳核心：mount、设置、外观（深浅色/强调色/墙纸）、全局快捷键、模块装配
   S = 外壳状态（全部在 mount 闭包里）；各模块 NS.mod.<name>(S) 往 S 上挂功能
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;
  NS.mod = NS.mod || {};

  NS.ACCENTS = {
    multicolor: { c: '#007aff', d: '#0a84ff', name: '多色' }, blue: { c: '#007aff', d: '#0a84ff', name: '蓝色' },
    purple: { c: '#953d96', d: '#a550a7', name: '紫色' }, pink: { c: '#f74f9e', d: '#f74f9e', name: '粉色' },
    red: { c: '#e0383e', d: '#ff5257', name: '红色' }, orange: { c: '#f7821b', d: '#f7821b', name: '橙色' },
    yellow: { c: '#ffc600', d: '#ffc600', name: '黄色' }, green: { c: '#62ba46', d: '#62ba46', name: '绿色' },
    graphite: { c: '#8c8c8c', d: '#8c8c8c', name: '石墨色' }
  };
  NS.DEFAULTS = {
    appearance: 'light', accent: 'multicolor', highlight: 'accent', sidebarIcon: 'medium', wallpaper: 'sequoia-light', wallpaperDynamic: true,
    dockSize: 50, dockMag: true, dockMagSize: 82, dockPos: 'bottom', dockAutohide: false, minimizeEffect: 'genie', minimizeToApp: false,
    dockRecents: true, dockIndicators: true, dockBounce: true, dock: null,
    wifi: true, bluetooth: true, airdrop: 'contacts', focus: false, brightness: .9, volume: .55, nightShift: false, stage: false,
    clock24: true, showSeconds: false, showWeekday: true, showDate: true, batteryPct: false, menubarAutohide: false, mbSound: 'show', mbDisplay: 'active',
    desktopStacks: false, desktopSort: 'none', desktopIconSize: 64, showHD: false, showExt: false,
    scrollbars: 'auto', wifiName: 'Home-5G', userName: '用户', account: 'user', computerName: '用户的MacBook Air',
    screensaver: 'flurry', saverAfter: 20, lockAfter: 5, keyRepeat: 6, trackpadTap: true, naturalScroll: true, mouseSpeed: .5,
    notifyPreview: 'always', soundEffects: true, alertVolume: .7, startupSound: true, tapToClick: true, lowPower: false
  };

  NS.mountShell = async function (root, ctx) {
    const S = {
      ctx, root, NS, A: OSSim.art.apple, ui: NS.ui,
      em: new OSSim.Emitter(), disposed: false,
      user: { account: 'user', home: '/Users/user' }
    };
    ctx._mx = S;
    S.on = (t, f) => S.em.on(t, f);
    S.emit = (t, ...a) => S.em.emit(t, ...a);
    S.dispose = () => { S.disposed = true; NS.ui.closeMenus(true); };

    /* ---------- 设置 ---------- */
    const saved = ctx.store.get('settings', {}) || {};
    S.settings = Object.assign({}, NS.DEFAULTS, saved);
    S.get = k => S.settings[k];
    S.set = function (k, v, o) {
      if (typeof k === 'object') { o = v; Object.keys(k).forEach(x => { S.settings[x] = k[x]; }); }
      else S.settings[k] = v;
      if (!(o && o.live)) ctx.store.set('settings', S.settings);   // live：拖动中只更新界面，松手时再存
      const keys = typeof k === 'object' ? Object.keys(k) : [k];
      keys.forEach(x => S.emit('setting:' + x, S.settings[x]));
      S.emit('settings', keys);
    };
    S.appStore = id => ({
      get: (k, d) => { const all = ctx.store.get('app:' + id, {}) || {}; return k in all ? all[k] : d; },
      set: (k, v) => { const all = ctx.store.get('app:' + id, {}) || {}; all[k] = v; ctx.store.set('app:' + id, all); return v; }
    });

    /* ---------- 文件系统 ---------- */
    S.fs = await OSSim.VFS.open({ ns: 'macos', style: 'posix', home: '/Users/user', seed: () => NS.seed() });
    S.trashDir = '/Users/user/.Trash';
    if (!S.fs.exists(S.trashDir)) S.fs.mkdir(S.trashDir, { parents: true });
    if (NS.migrateVmShortcuts(S.settings, S.fs)) ctx.store.set('settings', S.settings);
    if (NS.ensureIworkBundles) NS.ensureIworkBundles(S.fs);
    if (NS.migrateDesktop && NS.migrateDesktop(S.settings, S.fs)) ctx.store.set('settings', S.settings);

    /* ---------- DOM 骨架 ---------- */
    root.innerHTML = '';
    const stage = h('<div class="mx-stage">' +
      '<div class="mx-wallpaper"></div>' +
      '<div class="mx-desktop"></div>' +
      '<div class="mx-winlayer"></div>' +
      '<div class="mx-docklayer"></div>' +
      '<div class="mx-menubar"></div>' +
      '<div class="mx-overlay"></div>' +
      '<div class="mx-poplayer"></div>' +
      '<div class="mx-nightshift"></div>' +
      '<div class="mx-bright"></div>' +
      '</div>');
    root.appendChild(stage);
    S.el = {
      stage, wallpaper: stage.querySelector('.mx-wallpaper'), desktop: stage.querySelector('.mx-desktop'),
      winlayer: stage.querySelector('.mx-winlayer'), docklayer: stage.querySelector('.mx-docklayer'),
      menubar: stage.querySelector('.mx-menubar'), overlay: stage.querySelector('.mx-overlay'),
      pop: stage.querySelector('.mx-poplayer'), bright: stage.querySelector('.mx-bright'), night: stage.querySelector('.mx-nightshift')
    };
    S.menu = (items, pos, opts) => NS.ui.menu(items, pos, Object.assign({ container: S.el.pop }, opts || {}));
    /* 鼠标事件 → 舞台内逻辑坐标（触屏模式下屏幕有黑边/放大平移，不能直接 clientX / scale） */
    S.evPos = e => { const sr = stage.getBoundingClientRect(), s = ctx.screen.scale || 1; return { x: (e.clientX - sr.left) / s, y: (e.clientY - sr.top) / s }; };
    S.alert = o => NS.ui.alert(Object.assign({ container: S.el.pop }, o));
    S.icon = (id, size) => NS.ui.icon(id, size);
    S.screenW = () => ctx.screen.w || root.clientWidth;
    S.screenH = () => ctx.screen.h || root.clientHeight;

    /* ---------- 外观 ---------- */
    const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
    S.isDark = function () {
      const a = S.settings.appearance;
      if (a === 'dark') return true;
      if (a === 'auto') { const hr = new Date().getHours(); return mq && mq.matches ? true : (hr >= 19 || hr < 7); }
      return false;
    };
    S.applyTheme = function () {
      const dark = S.isDark();
      root.classList.toggle('mx-dark', dark);
      const ac = NS.ACCENTS[S.settings.accent] || NS.ACCENTS.blue;
      const c = dark ? ac.d : ac.c;
      root.style.setProperty('--mx-accent', c);
      root.style.setProperty('--mx-sel', c);
      root.style.setProperty('--mx-accent-soft', hexA(c, .2));
      root.style.setProperty('--mx-focus-ring', '0 0 0 3.5px ' + hexA(c, .45));
      root.classList.toggle('mx-graphite', S.settings.accent === 'graphite');
      S.applyWallpaper();
      S.emit('theme', dark);
    };
    function hexA(hex, a) {
      const n = parseInt(hex.slice(1), 16);
      return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    S.hexA = hexA;
    let wpKey = '';
    S.wallpaperUrl = function (id, w, hgt) {
      try { return S.A.wallpaper(id, { w: w || 2880, h: hgt || 1800 }); } catch (e) { return ''; }
    };
    S.currentWallpaperId = function () {
      let id = S.settings.wallpaper;
      const meta = (S.A.wallpapers || []).find(x => x.id === id);
      if (S.settings.wallpaperDynamic && S.isDark() && meta && meta.dark) id = meta.dark;
      return id;
    };
    S.applyWallpaper = function () {
      const id = S.currentWallpaperId();
      if (id === wpKey) return;
      wpKey = id;
      const url = S.wallpaperUrl(id);
      const el = S.el.wallpaper;
      const next = el.cloneNode(false);
      next.style.backgroundImage = 'url("' + url + '")';
      OSSim.u.rasterBg(next, url);       // 空闲时换成同尺寸位图（WebKit 每次重画都重新渲染带模糊的 SVG）
      next.classList.add('mx-wp-next');
      el.parentNode.insertBefore(next, el.nextSibling);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('mx-wp-next')));
      setTimeout(() => { el.remove(); }, 600);
      S.el.wallpaper = next;
      S.emit('wallpaper', id, url);
    };
    S.applyDisplay = function (instant) {
      S.el.bright.style.transition = instant === true ? 'none' : '';   // 拖动亮度滑块时不带过渡，跟手
      S.el.bright.style.opacity = String(Math.max(0, (.9 - S.settings.brightness) * .8));
      S.el.night.style.opacity = S.settings.nightShift ? '1' : '0';
    };
    S.on('setting:appearance', S.applyTheme);
    S.on('setting:accent', S.applyTheme);
    S.on('setting:wallpaper', S.applyTheme);
    S.on('setting:wallpaperDynamic', S.applyTheme);
    S.on('setting:brightness', S.applyDisplay);
    S.on('setting:nightShift', S.applyDisplay);
    if (mq) ctx.listen(mq, 'change', () => S.settings.appearance === 'auto' && S.applyTheme());
    ctx.interval(() => { if (S.settings.appearance === 'auto') S.applyTheme(); }, 60000);

    /* ---------- 模块 ---------- */
    ['windows', 'winfx', 'files', 'store', 'menubar', 'dock', 'desktop', 'cc', 'spotlight', 'switcher', 'login', 'term'].forEach(m => {
      if (NS.mod[m]) NS.mod[m](S);
      else console.warn('[macos] 缺少模块 ' + m);
    });
    /* 应用的 init(S)：注册小组件钩子等（不在这里开窗口） */
    NS.appList.forEach(id => { const d = NS.apps[id]; if (d.init) { try { d.init(S); } catch (e) { console.error('[macos init ' + id + ']', e); } } });
    S.applyTheme();
    S.applyDisplay();

    /* ---------- 全局快捷键 ---------- */
    const isEditable = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    ctx.listen(document, 'keydown', e => {
      if (S.disposed || S.locked) return;
      if (S.keyHandlers) for (const fn of S.keyHandlers) { if (fn(e) === true) { e.preventDefault(); e.stopPropagation(); return; } }
      if (NS.ui.menuOpen()) return;
      const cmd = e.metaKey || e.ctrlKey;
      if (!cmd && e.key !== 'F3' && e.key !== 'F4') return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const code = e.code || '';
      // 系统级
      if (cmd && (code === 'Space' || k === ' ')) { e.preventDefault(); S.toggleSpotlight && S.toggleSpotlight(); return; }
      if (cmd && e.altKey && (k === 'escape' || k === 'Escape')) { e.preventDefault(); S.openApp('forcequit'); return; }
      if (e.ctrlKey && e.metaKey && code === 'KeyQ') { e.preventDefault(); S.lock && S.lock(); return; }
      if (k === 'F3' || (e.ctrlKey && k === 'ArrowUp')) { e.preventDefault(); S.missionControl && S.missionControl(); return; }
      if (k === 'F4') { e.preventDefault(); S.toggleLaunchpad && S.toggleLaunchpad(); return; }
      if (cmd && e.shiftKey && code === 'Digit3') { e.preventDefault(); S.screenshot && S.screenshot(); return; }
      // 文本框里的编辑快捷键交给浏览器
      if (isEditable(e.target) && !e.shiftKey && !e.altKey && /^Key[CVXAZ]$/.test(code)) return;
      if (isEditable(e.target) && e.shiftKey && code === 'KeyZ') return;
      // 当前应用菜单里的快捷键
      if (S.dispatchMenuKey && S.dispatchMenuKey(e)) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* ---------- 开机 ---------- */
    ctx.on('resize', () => S.emit('resize'));
    if (ctx.fast) S.enterDesktop(true);
    else S.bootSequence();
    return S;
  };
})();
