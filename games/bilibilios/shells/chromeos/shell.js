/* ===========================================================
   ChromeOS · shell.js —— 外壳主体：状态、主题、会话、启动应用、通知、快捷键
   所有运行状态都在 mount() 闭包里的 S 对象上；各模块（windows/shelf/launcher/quick/overview/capture/screens）
   以 NS.xxx.init(S) 的形式挂到 S 上。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc } = OSSim.u;

  const DEFAULTS = () => ({
    wallpaper: 'dawn', theme: 'light', colorMode: 'wallpaper', variant: 'tonal', basic: '#4f6bb0',
    shelfPos: 'bottom', shelfAuto: false, deskBtn: true,
    pins: NS.SHELF_PINS.slice(),
    volume: 60, muted: false, brightness: 85, night: false, nightTemp: 55, nightSchedule: 'off',
    wifi: true, wifiNet: 'BiliBiliOS-5G', knownNets: ['BiliBiliOS-5G'], bt: true, btDevices: { 'k-mouse': true }, dnd: false, airplane: false,
    a11y: { contrast: false, cursor: false, magnifier: false, vox: false, mono: false, reduceMotion: false, bigText: false },
    clock24: true, displayScale: 100, tapToClick: true, naturalScroll: false, keyRepeat: true,
    user: { name: '林夏', email: 'linxia@example.com', avatar: 0 }, password: '', lockOnSleep: true, showPreview: true,
    linux: true, launcherOrder: null, folders: {}, recentApps: [], notifOff: {},
    perm: { camera: true, mic: true, location: true }, searchEngine: 'bing', restoreApps: 'ask', version: '131.0.6778.233'
  });

  function memStore() {
    const m = {};
    return { get: (k, d) => (k in m ? JSON.parse(JSON.stringify(m[k])) : d), set: (k, v) => { m[k] = v; }, del: k => { delete m[k]; }, patch: (k, o) => { m[k] = Object.assign({}, m[k] || {}, o); }, clear: () => Object.keys(m).forEach(k => delete m[k]) };
  }

  NS.mount = async function (root, ctx) {
    const S = { ctx, root, NS, paths: NS.PATHS, guest: false, desks: [], windows: [], notifs: [], locked: false, session: false };
    const em = new OSSim.Emitter();
    S.on = (t, f) => em.on(t, f);
    S.emit = (t, ...a) => em.emit(t, ...a);
    S.ui = NS.ui;
    S.ic = NS.ic;

    /* ---------- 设置（访客模式用内存存储，不落盘） ---------- */
    const mainStore = ctx.store;
    S.store = mainStore;
    function loadSet(store) { return migrate(Object.assign(DEFAULTS(), store.get('set', {}) || {}, { a11y: Object.assign(DEFAULTS().a11y, (store.get('set', {}) || {}).a11y || {}) }), store); }
    /* 一次性迁移（版本 1）：老存档的书架里也固定"虚拟机"、启动器里排到前面；用户之后取消固定就不再补。
       在 loadSet 里做并立即写回（登录时会重新 loadSet，不能等防抖保存） */
    function migrate(set, store) {
      let changed = false;
      if ((set.vmShortcuts | 0) < 1) {
        if (set.pins.indexOf('vm') < 0) { const p = set.pins.slice(), i = p.indexOf('files'); p.splice(i >= 0 ? i + 1 : p.length, 0, 'vm'); set.pins = p; }
        const lo = set.launcherOrder;
        if (Array.isArray(lo) && lo.indexOf('vm') > 2) { lo.splice(lo.indexOf('vm'), 1); lo.splice(2, 0, 'vm'); }
        set.vmShortcuts = 1; changed = true;
      }
      /* 一次性迁移：书架固定应用补全（浏览器、文件、虚拟机、文档、表格、幻灯片、应用商店、相机、图库、设置…），
         缺的按默认顺序插到前一个已固定应用的后面；用户之后取消固定就不再补 */
      if ((set.shelfFill | 0) < 1) {
        const p = set.pins.slice();
        NS.SHELF_PINS.forEach((id, k) => {
          if (p.indexOf(id) >= 0) return;
          let at = 0;
          for (let j = k - 1; j >= 0; j--) { const i = p.indexOf(NS.SHELF_PINS[j]); if (i >= 0) { at = i + 1; break; } }
          p.splice(at, 0, id);
        });
        set.pins = p; set.shelfFill = 1; changed = true;
      }
      if (changed) store.set('set', set);
      return set;
    }
    S.set = loadSet(mainStore);
    const saveSet = OSSim.u.debounce(() => { S.store.set('set', S.set); }, 250);
    S.save = () => saveSet();
    /* 改一项设置：S.setKey('night', true) → 保存 + 事件 'set:night' */
    S.setKey = function (k, v) { S.set[k] = v; saveSet(); S.emit('set:' + k, v); S.emit('set', k, v); };    S.linuxOn = () => !!S.set.linux && S.fs && S.fs.isDir(S.paths.linux);

    /* ---------- 文件系统 ---------- */
    const mainFs = await OSSim.VFS.open({ ns: 'chromeos', style: 'posix', home: NS.PATHS.my, seed: NS.seed });
    S.fs = mainFs;
    if (mainFs.exists(NS.PATHS.dl + '/海边日落.jpg') && /^svgphoto:/.test(mainFs.read(NS.PATHS.dl + '/海边日落.jpg'))) await NS.rasterizeSeeds(mainFs);
    /* 一次性迁移：“下载”里放示例图片和文档/表格/幻灯片（新老存档只补一次；不覆盖同名文件；删掉不再补） */
    if (!mainStore.get('sampleFiles', 0)) {
      mainStore.set('sampleFiles', 1);
      try { await NS.fillSamples(mainFs); } catch (e) { console.warn('[chromeos] 示例文件', e); }
    }

    /* ---------- DOM 骨架 ---------- */
    root.innerHTML =
      '<div class="cr-desktop"><div class="cr-wall"></div><div class="cr-wm"></div><div class="cr-ovl"></div>' +
      '<div class="cr-shelf"></div><div class="cr-layer"></div><div class="cr-popups"></div><div class="cr-toasts"></div></div>' +
      '<div class="cr-screens"></div><div class="cr-fx cr-fx-night"></div><div class="cr-fx cr-fx-dim"></div><div class="cr-fx cr-fx-flash"></div>';
    S.desktop = q('.cr-desktop', root);
    S.wallEl = q('.cr-wall', root);
    S.layer = q('.cr-layer', root);
    S.screens = q('.cr-screens', root);

    /* ---------- 主题（动态取色） ---------- */
    let L = null;
    try { L = await NS.theme.loadLib(); } catch (e) { L = null; }
    const seedCache = {};
    S.wallUrl = function (w) {
      w = w || S.set.wallpaper;
      if (/^file:/.test(w)) { try { return S.fs.read(w.slice(5)); } catch (e) { return NS.wallUrl('dawn'); } }
      return NS.wallUrl(w);
    };
    S.wallSeeds = async function (w) {
      w = w || S.set.wallpaper;
      if (seedCache[w]) return seedCache[w];
      if (!L) return [0xff4f6bb0];
      try { seedCache[w] = await NS.theme.seedsFromImage(L, S.wallUrl(w), 4); } catch (e) { seedCache[w] = [0xff4f6bb0]; }
      return seedCache[w];
    };
    S.isDark = function () {
      if (S.set.theme === 'dark') return true;
      if (S.set.theme === 'auto') { const hr = new Date().getHours(); return hr >= 18 || hr < 6; }
      return false;
    };
    S.lib = () => L;
    S.seed = 0xff4f6bb0;
    let themeSeq = 0;
    S.applyTheme = async function () {
      const my = ++themeSeq;
      const dark = S.isDark();
      let seed;
      if (S.set.colorMode === 'basic' && L) seed = L.argb(S.set.basic);
      else { const seeds = await S.wallSeeds(); seed = seeds[Math.min(seeds.length - 1, S.set.seedIdx | 0)] || seeds[0]; }
      if (my !== themeSeq) return;
      S.seed = seed;
      const v = L ? NS.theme.vars(L, seed, S.set.variant, dark) : NS.theme.fallbackVars(dark);
      Object.keys(v).forEach(k => root.style.setProperty(k, v[k]));
      root.classList.toggle('cr-dark', dark);
      S.dark = dark;
      S.emit('theme', { dark, seed });
    };
    S.setWallpaper = function (w) {
      S.set.wallpaper = w; S.set.seedIdx = 0; saveSet();
      paintWall();
      S.applyTheme();
      S.emit('wallpaper', w);
    };
    function paintWall() { S.wallEl.style.backgroundImage = 'url("' + S.wallUrl() + '")'; }
    paintWall();
    await S.applyTheme();
    ctx.interval(() => { if (S.set.theme === 'auto' && S.isDark() !== S.dark) S.applyTheme(); }, 60000);

    /* ---------- 视觉效果：夜灯、亮度、无障碍 ---------- */
    S.applyFx = function () {
      const night = q('.cr-fx-night', root), dim = q('.cr-fx-dim', root);
      const t = S.set.nightTemp / 100;
      night.style.opacity = S.set.night ? (0.12 + t * 0.3).toFixed(3) : '0';
      /* 亮度：真机调的是背光，画面本身（截图）不会变灰。默认 85% 及以上不加遮罩，往下才逐渐变暗（5% ≈ 0.8），
         原来 85% 就盖一层 12% 的黑，整个屏幕（浏览器白底页面尤其明显）都发灰 */
      dim.style.opacity = (Math.max(0, (85 - S.set.brightness) / 80) * 0.8).toFixed(3);
      const a = S.set.a11y;
      root.classList.toggle('cr-hc', !!a.contrast);
      root.classList.toggle('cr-bigcursor', !!a.cursor);
      root.classList.toggle('cr-mono', !!a.mono);
      root.classList.toggle('cr-reduce', !!a.reduceMotion);
      root.classList.toggle('cr-bigtext', !!a.bigText);
      const sc = String((S.set.displayScale || 100) / 100);   // 拖亮度滑块时每次移动都会调到这里：值没变就不写根元素（避免整树重算样式）
      if (root.style.getPropertyValue('--cr-ui-scale') !== sc) root.style.setProperty('--cr-ui-scale', sc);
      S.emit('fx');
    };
    S.applyFx();
    S.on('set', k => { if (/^(night|nightTemp|brightness|a11y|displayScale)$/.test(k)) S.applyFx(); if (/^(theme|variant|colorMode|basic|seedIdx)$/.test(k)) S.applyTheme(); });

    /* ---------- 声音（音量设置真生效） ---------- */
    let actx = null;
    S.vol = () => (S.set.muted ? 0 : S.set.volume / 100);
    S.sound = function (kind) {
      const v = S.vol(); if (!v) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        const tone = (f, t0, dur, type, g0) => {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = type || 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, actx.currentTime + t0);
          g.gain.exponentialRampToValueAtTime((g0 || 0.18) * v, actx.currentTime + t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t0 + dur);
          o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + t0); o.stop(actx.currentTime + t0 + dur + 0.05);
        };
        if (kind === 'notify') { tone(880, 0, 0.18); tone(1320, 0.09, 0.26); }
        else if (kind === 'shutter') {
          const n = actx.createBufferSource(), b = actx.createBuffer(1, actx.sampleRate * 0.08, actx.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
          const g = actx.createGain(); g.gain.value = 0.35 * v; n.buffer = b; n.connect(g); g.connect(actx.destination); n.start();
        } else if (kind === 'volume') tone(660, 0, 0.12, 'sine', 0.25);
        else if (kind === 'error') { tone(320, 0, 0.2, 'triangle'); }
        else if (kind === 'unlock') { tone(523, 0, 0.12); tone(784, 0.08, 0.2); }
        else if (kind === 'startup') { tone(392, 0, 0.5, 'sine', 0.12); tone(523, 0.15, 0.6, 'sine', 0.12); tone(784, 0.3, 0.9, 'sine', 0.12); }
      } catch (e) {}
    };

    /* ---------- 通知 ---------- */
    let nseq = 0;
    S.notify = function (n) {
      n = Object.assign({ id: 'n' + (++nseq), time: Date.now(), app: '系统', icon: 'notifications' }, n);
      if (n.appId && S.set.notifOff[n.appId]) return null;
      const ex = n.tag && S.notifs.find(x => x.tag === n.tag);
      if (ex) S.notifs.splice(S.notifs.indexOf(ex), 1);
      S.notifs.unshift(n);
      if (S.notifs.length > 40) S.notifs.length = 40;
      S.emit('notifs');
      if (!S.set.dnd && !n.silent) { S.emit('notif-pop', n); if (!ex) S.sound('notify'); }
      return n;
    };
    S.dismiss = function (id) { const i = S.notifs.findIndex(x => x.id === id); if (i >= 0) { const n = S.notifs[i]; S.notifs.splice(i, 1); n.onClose && n.onClose(); S.emit('notifs'); } };
    S.clearNotifs = function () { S.notifs.splice(0).forEach(n => n.onClose && n.onClose()); S.emit('notifs'); };
    S.toast = (t, o) => NS.ui.toast(S.desktop, t, o);

    /* ---------- 应用 ---------- */
    S.appDef = id => NS.appDef(S, id);
    S.iconUrl = id => NS.appIconFor(S, id);
    S.appName = id => { const d = S.appDef(id); return d ? d.name : id; };
    S.allApps = () => NS.allAppIds(S);
    S.launch = function (id, opts) {
      opts = opts || {};
      const def = S.appDef(id);
      if (!def) { S.toast('找不到应用'); return null; }
      if (S.locked) return null;
      S.closeBubbles && S.closeBubbles();
      S.overviewClose && S.overviewClose(true);
      const rec = S.set.recentApps.filter(x => x !== id); rec.unshift(id); S.set.recentApps = rec.slice(0, 8); saveSet();
      if (def.launch) return def.launch(S, opts);
      return S.openWindow(def, opts);
    };
    S.openFile = function (path, o) {
      const st = S.fs.stat(path);
      if (!st) { S.toast('文件不存在'); return; }
      if (st.isDir) { S.launch('files', { path }); return; }
      const app = (o && o.app) || NS.openWith(st);
      if (!app) { NS.ui.alert('无法打开文件', '没有可以打开“' + st.name + '”的应用。'); return; }
      S.launch(app, { path });
      S.addRecentFile(path);
    };
    S.addRecentFile = function (p) {
      const r = (S.store.get('recentFiles', []) || []).filter(x => x !== p); r.unshift(p);
      S.store.set('recentFiles', r.slice(0, 12)); S.emit('recent');
    };
    S.recentFiles = () => (S.store.get('recentFiles', []) || []).filter(p => S.fs.isFile(p));
    S.fs.on('change', ev => { if (ev.op === 'write' || ev.op === 'create') { if (ev.path.indexOf(S.paths.user) === 0 && !/\/\./.test(ev.path)) S.addRecentFile(ev.path); } });

    /* ---------- 子模块 ---------- */
    NS.windows.init(S);
    NS.overview.init(S);
    NS.shelf.init(S);
    NS.quick.init(S);
    NS.calendar.init(S);
    NS.launcher.init(S);
    NS.capture.init(S);
    NS.screens.init(S);

    /* 商店应用变化：启动器/文件架刷新 */
    if (OSSim.storeApps) { const off = OSSim.storeApps.on('change', ev => { if (ev.os === 'chromeos') { if (!ev.installed) { S.set.pins = S.set.pins.filter(x => x !== 'sa:' + ev.id); saveSet(); S.windowsOf('sa:' + ev.id).forEach(w => w.close(true)); } S.emit('apps'); } }); ctx.cleanup(off); }

    /* ---------- 会话 ---------- */
    S.startSession = function (guest) {
      S.guest = !!guest;
      if (guest) {
        S.store = memStore();
        S.set = DEFAULTS(); S.set.user = { name: '访客', email: '', avatar: 1 }; S.set.linux = false;
        S.fsMain = mainFs;
        return OSSim.VFS.open({ ns: 'chromeos-guest', style: 'posix', home: NS.PATHS.my, seed: NS.seed, persist: false, fresh: true }).then(gfs => {
          S.fs = gfs; return NS.rasterizeSeeds(gfs);
        }).then(() => enter());
      }
      S.store = mainStore; S.set = loadSet(mainStore); S.fs = mainFs;
      return Promise.resolve(enter());
      function enter() {
        S.session = true;
        paintWall(); S.applyTheme(); S.applyFx();
        S.desktop.classList.add('on');
        S.emit('session', true);
        S.emit('apps');
      }
    };
    S.endSession = function () {
      S.closeBubbles && S.closeBubbles();
      S.overviewClose && S.overviewClose(true);
      S.wm.closeAll(true);
      S.resetDesks();
      S.notifs.length = 0; S.emit('notifs');
      S.session = false;
      S.desktop.classList.remove('on');
      S.emit('session', false);
      if (S.guest) { S.guest = false; S.store = mainStore; S.set = loadSet(mainStore); S.fs = mainFs; paintWall(); S.applyTheme(); S.applyFx(); }
    };
    /* 后台模块（时钟的闹钟/计时器、behave.js）：放在会话函数定义之后，behave.js 要包装 startSession/endSession/power */
    (NS.inits || []).forEach(f => f(S));

    /* ---------- 全局快捷键 ---------- */
    let altGrave = false;
    ctx.listen(window, 'keydown', e => {
      if (!S.session || S.locked) return;
      const k = e.key, code = e.code;
      if (e.altKey && (code === 'Backquote' || code === 'Tab') && !e.ctrlKey) { e.preventDefault(); altGrave = true; S.cycleWindows(e.shiftKey ? -1 : 1); return; }
      if (k === 'Escape' && S.cycling && S.cycling()) { e.preventDefault(); S.cycleCancel(); return; }
      if (k === 'F3' || (k === 'F5' && !e.ctrlKey && !e.shiftKey)) { e.preventDefault(); S.overviewToggle(); return; }
      if ((e.ctrlKey && e.shiftKey && (k === 'S' || k === 's')) || k === 'PrintScreen') { e.preventDefault(); S.capture.start(); return; }
      if (e.ctrlKey && e.altKey && (k === 't' || k === 'T')) { e.preventDefault(); S.launch('terminal', { crosh: true }); return; }
      if (e.ctrlKey && e.altKey && (k === 'l' || k === 'L')) { e.preventDefault(); S.lock(); return; }
      if (e.ctrlKey && e.altKey && (k === '/' || code === 'Slash')) { e.preventDefault(); S.launch('explore', { page: 'keys' }); return; }
      if (e.ctrlKey && e.shiftKey && (k === 'L' || k === 'l')) { e.preventDefault(); S.lock(); return; }
      if (e.ctrlKey && e.shiftKey && (k === 'Q' || k === 'q')) { e.preventDefault(); S.signOutConfirm(); return; }
      if (e.metaKey && (code === 'BracketLeft' || code === 'BracketRight')) { e.preventDefault(); S.switchDesk(S.deskIndex() + (code === 'BracketRight' ? 1 : -1)); return; }
      if (e.altKey && !e.ctrlKey) {
        const w = S.wm.active();
        if (w && code === 'BracketLeft') { e.preventDefault(); S.snap(w, 'left'); return; }
        if (w && code === 'BracketRight') { e.preventDefault(); S.snap(w, 'right'); return; }
        if (w && (code === 'Equal')) { e.preventDefault(); w.toggleMax(); return; }
        if (w && (code === 'Minus')) { e.preventDefault(); w.minimize(); return; }
        if (code === 'KeyF' && e.shiftKey && w) { e.preventDefault(); S.toggleFloat(w); return; }
      }
      if (e.shiftKey && e.altKey && (k === 'N' || k === 'n')) { e.preventDefault(); S.toggleBubble('calendar'); return; }
      if (e.shiftKey && e.altKey && (k === 'S' || k === 's')) { e.preventDefault(); S.toggleBubble('quick'); return; }
      if (e.ctrlKey && e.shiftKey && (k === 'Escape')) { e.preventDefault(); S.launch('settings', { page: 'apps' }); return; }
    }, true);
    ctx.listen(window, 'keyup', e => {
      if (altGrave && (e.key === 'Alt' || !e.altKey)) { altGrave = false; S.cycleCommit(); }
      if (e.key === 'Meta' && S.session && !S.locked && !metaUsed) S.toggleBubble('launcher');
      if (e.key === 'Meta') metaUsed = false;
    }, true);
    let metaUsed = false;
    ctx.listen(window, 'keydown', e => { if (e.metaKey && e.key !== 'Meta') metaUsed = true; }, true);
    ctx.on('resize', () => { S.wm.relayout(); S.emit('resize'); });

    /* ---------- 电源键（手机外框才有；桌面下用于测试） ---------- */
    ctx.on('power-press', () => S.lock());

    /* ---------- 启动 ---------- */
    ctx._crUnmount = () => { try { S.emit('unmount'); } catch (e) {} };
    NS.S = null; // 不在全局保留状态
    if (ctx.fast) {
      await S.startSession(false);
      if (ctx.openApp) setTimeout(() => S.launch(ctx.openApp), 60);
    } else {
      S.bootSequence();
    }
    return S;
  };
})();
