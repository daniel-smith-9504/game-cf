/* ===========================================================
   Android · shell.js —— 系统外壳核心
   设置 / 动态配色 / 状态栏 / 导航栏 / 全局手势 / 任务（应用窗口）/ 最近任务 / 通知 / Toast / 截屏
   所有运行状态都在 mount() 闭包里；模块（launcher/shade/lock）由 NS.mods.* 工厂创建
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  const { h, q, qa, esc, clamp, lerp, fmtDate } = OSSim.u;

  /* ---------- 缓动 / 补间 ---------- */
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t, dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const d = sx(t) - x, dd = dx(t); if (Math.abs(d) < 1e-5 || Math.abs(dd) < 1e-6) break; t -= d / dd; }
      let lo = 0, hi = 1; if (Math.abs(sx(t) - x) > 1e-3) { t = x; for (let i = 0; i < 20; i++) { if (sx(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return sy(clamp(t, 0, 1));
    };
  }
  const EASE = { std: bez(.2, 0, 0, 1), dec: bez(.05, .7, .1, 1), acc: bez(.3, 0, .8, .15), lin: t => t, out: bez(.25, .1, .25, 1) };
  function tween(dur, ease, fn) {
    let raf = 0, stopped = false;
    const promise = new Promise(res => {
      if (document.hidden || dur <= 0) { fn(1, 1); return res(true); }
      const t0 = performance.now();
      const step = now => {
        if (stopped) return res(false);
        const k = clamp((now - t0) / dur, 0, 1);
        fn(ease(k), k);
        if (k < 1) raf = requestAnimationFrame(step); else res(true);
      };
      raf = requestAnimationFrame(step);
    });
    return { promise, stop() { stopped = true; cancelAnimationFrame(raf); } };
  }

  /* ---------- 默认设置 ---------- */
  const DEF = {
    dark: false, wallpaper: 'bay', lockWallpaper: null, colorSource: 'wallpaper', wallOption: 0, basicSeed: '#4a7bd8', basicVariant: 'tonal',
    themedIcons: false, nav: 'gesture', brightness: .7, autoBright: true, battPct: false, h24: true,
    wifi: true, bt: false, airplane: false, dnd: false, location: true, rotate: false, saver: false, flash: false, night: false,
    hotspot: false, dataSaver: false, lockType: 'swipe', pin: '', timeout: 300, devOpts: false, showTaps: false, layoutBounds: false,
    vol: { media: 9, ring: 10, alarm: 11, call: 5 }, ringer: 'ring', deviceName: 'Pixel 9',
    qsTiles: ['wifi', 'bt', 'flash', 'dnd', 'saver', 'airplane', 'dark', 'location', 'qr', 'night', 'hotspot', 'record', 'dataSaver', 'alarm'],
    displayScale: 1, fontScale: 1, gridCols: 4, blockedNotif: [], notifTone: 'drop', alarmTone: 'sunrise', ringTone: 'ring', btDevice: '',
    lockNotifs: true, wallSeeds: {}
  };

  NS.mods = NS.mods || {};

  NS.mount = async function mount(root, ctx) {
    const ui = NS.ui, art = NS.art, ic = NS.ic;
    const em = new OSSim.Emitter();
    const S = Object.assign({}, JSON.parse(JSON.stringify(DEF)), ctx.store.get('settings', {}));
    const sys = { ctx, root, S, ui, art, ic, EASE, tween, bez, NS };
    ctx._android = sys; // 调试/截图脚本用：OSSim.runtime.current.ctx._android
    sys.on = (t, f) => em.on(t, f);
    sys.emit = (t, ...a) => em.emit(t, ...a);
    const save = OSSim.u.debounce(() => ctx.store.set('settings', S), 150);
    sys.set = (k, v) => {
      if (live) sys.commit();
      if (S[k] === v && typeof v !== 'object') return;
      S[k] = v; save(); em.emit('set', k, v); em.emit('set:' + k, v);
    };
    /* 拖动滑块时用：只改内存并发 'live' / 'live:<键>'（亮度遮罩等轻量监听），不保存、不发 'set'（避免快速设置磁贴、设置页整块重绘）；
       松手 commit() 一次性保存并发 'set' */
    let live = null;
    sys.setLive = (k, v) => { S[k] = v; (live || (live = {}))[k] = v; em.emit('live', k, v); em.emit('live:' + k, v); };
    sys.commit = () => { if (!live) return; const ks = Object.keys(live); live = null; save(); ks.forEach(k => { em.emit('set', k, S[k]); em.emit('set:' + k, S[k]); }); };
    sys.toggle = k => sys.set(k, !S[k]);
    let unmounted = false;
    ctx._androidUnmount = () => { unmounted = true; save.flush(); em.emit('unmount'); };

    /* ---------- 图层 ---------- */
    root.innerHTML =
      '<div class="a-wall"></div><div class="a-home-l"></div><div class="a-recbg"></div><div class="a-tasks"></div><div class="a-rec"></div>' +
      '<div class="a-lock-l"></div><div class="a-hun"></div><div class="a-shade-l"></div><div class="a-sb-l"></div><div class="a-nav-l"></div>' +
      '<div class="a-ovl"></div><div class="a-boot-l"></div><div class="a-night"></div><div class="a-dim"></div><div class="a-taps"></div>';
    const L = sys.layers = {
      wall: q('.a-wall', root), home: q('.a-home-l', root), recbg: q('.a-recbg', root), tasks: q('.a-tasks', root), rec: q('.a-rec', root),
      lock: q('.a-lock-l', root), hun: q('.a-hun', root), shade: q('.a-shade-l', root), sb: q('.a-sb-l', root), nav: q('.a-nav-l', root),
      ovl: q('.a-ovl', root), boot: q('.a-boot-l', root), night: q('.a-night', root), dim: q('.a-dim', root), taps: q('.a-taps', root)
    };
    if (ctx.screen.framed) root.classList.add('framed');
    ui.ripple(root, ctx);

    /* ---------- 尺寸 ---------- */
    sys.W = () => root.offsetWidth || ctx.screen.w;
    sys.H = () => root.offsetHeight || ctx.screen.h;
    sys.SB = () => sys.H() < 700 ? 36 : 44;
    sys.NB = () => S.nav === 'gesture' ? 24 : 48;
    function applyDims() {
      root.style.setProperty('--android-sb', sys.SB() + 'px');
      root.style.setProperty('--android-nb', sys.NB() + 'px');
      root.style.setProperty('--android-w', sys.W() + 'px');
      root.style.setProperty('--android-h', sys.H() + 'px');
      root.classList.toggle('small', sys.H() < 760 || sys.W() < 380);
      root.classList.toggle('tiny', sys.H() < 680);
      root.classList.toggle('nav-gesture', S.nav === 'gesture');
      root.classList.toggle('nav-buttons', S.nav !== 'gesture');
      root.style.setProperty('--android-fz', S.fontScale || 1);
    }
    // 显示大小：整个系统缩放（相当于改屏幕密度，逻辑宽高随之变小）
    function applyZoom() { root.style.zoom = (S.displayScale || 1) === 1 ? '' : String(S.displayScale); applyDims(); em.emit('resize'); }
    if ((S.displayScale || 1) !== 1) root.style.zoom = String(S.displayScale);
    applyDims();
    ctx.on('resize', () => { applyDims(); em.emit('resize'); if (sys.state === 'recents') layoutRecents(false); tasks.forEach(t => { if (t === cur && sys.state === 'app') setG(t, FULL()); }); });
    sys.pt = e => {
      const r = root.getBoundingClientRect(), sc = (r.width / (root.offsetWidth || 1)) || 1;
      return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
    };
    sys.rect = el => ui.relRect(el, root);

    /* ---------- 文件系统 ---------- */
    sys.fs = await OSSim.VFS.open({ ns: 'android', style: 'posix', home: '/storage/emulated/0', seed: () => seedFS(art) });
    if (unmounted) return;
    /* 一次性迁移：Documents 里放示例文档/表格/幻灯片（新老存档只补一次；不覆盖同名文件；删掉不再补） */
    if (!ctx.store.get('sampleFiles', 0)) {
      ctx.store.set('sampleFiles', 1);
      try { NS.fillSamples && NS.fillSamples(sys.fs); } catch (e) { console.warn('[android] 示例文件', e); }
    }

    /* ---------- 动态配色 ---------- */
    let lib = null;
    try { lib = await NS.theme.loadLib(); } catch (e) { lib = null; }
    sys.lib = () => lib;
    const wkey = id => { id = String(id); if (id.length < 40) return id; let h = 0; for (let i = 0; i < id.length; i += 7) h = (h * 31 + id.charCodeAt(i)) | 0; return 'u' + (h >>> 0).toString(36) + id.length; };
    sys.wkey = wkey;
    async function wallSeeds(id) {
      const cache = S.wallSeeds || {};
      const k = wkey(id);
      if (cache[k] && cache[k].length) return cache[k];
      if (!lib) return [];
      let seeds = [];
      try { seeds = await NS.theme.seedsFromImage(lib, art.wallpaperUrl(id), 4); } catch (e) { seeds = []; }
      if (seeds.length) { S.wallSeeds = Object.assign({}, S.wallSeeds, { [k]: seeds }); save(); }
      return seeds;
    }
    sys.wallOptions = async function (id) {
      const seeds = await wallSeeds(id || S.wallpaper);
      const out = seeds.slice(0, 4).map(s => ({ seed: s, v: 'tonal' }));
      const more = ['vibrant', 'expressive', 'neutral'];
      let i = 0;
      while (out.length < 4 && seeds.length && i < more.length) out.push({ seed: seeds[0], v: more[i++] });
      return out;
    };
    sys.themeKey = () => [S.colorSource, wkey(S.wallpaper), S.wallOption, S.basicSeed, S.basicVariant, S.dark || S.saver ? 'd' : 'l'].join('|');
    let themeReq = 0;
    sys.applyTheme = async function () {
      const dark = !!(S.dark || S.saver);
      root.classList.toggle('dark', dark);
      const my = ++themeReq;
      let vars = null;
      const tc = ctx.store.get('themeCache', null);
      if (tc && tc.key === sys.themeKey()) vars = tc.vars;
      else if (lib) {
        let seed, variant;
        if (S.colorSource === 'basic') { seed = lib.argb(S.basicSeed); variant = S.basicVariant || 'tonal'; }
        else {
          const opts = await sys.wallOptions(S.wallpaper);
          const o = opts[S.wallOption] || opts[0];
          seed = o ? o.seed : lib.argb('#4a7bd8'); variant = o ? o.v : 'tonal';
        }
        vars = NS.theme.vars(lib, seed, variant, dark);
        if (my === themeReq) ctx.store.set('themeCache', { key: sys.themeKey(), vars });
      }
      if (my !== themeReq) return;
      if (!vars) vars = (tc && tc.vars) || NS.theme.fallbackVars(dark);
      Object.keys(vars).forEach(k => root.style.setProperty(k, vars[k]));
      em.emit('theme');
    };
    // 先用缓存（如果有）立即上色，再精确计算
    { const tc = ctx.store.get('themeCache', null); const fv = (tc && tc.vars) || NS.theme.fallbackVars(!!(S.dark || S.saver)); Object.keys(fv).forEach(k => root.style.setProperty(k, fv[k])); }
    await sys.applyTheme();
    if (unmounted) return;
    function applyWall() {
      L.wall.style.backgroundImage = 'url("' + art.wallpaperUrl(S.wallpaper) + '")';
      wallLum(S.wallpaper);
      em.emit('wallpaper');
    }
    // 壁纸顶部够亮时，主屏幕/锁屏顶部文字用深色（Android 的“支持深色文字”提示）
    async function wallLum(id) {
      let lum = (S.wallLum || {})[wkey(id)];
      if (!lum || typeof lum !== 'object') {
        try {
          const img = await OSSim.u.loadImage(art.wallpaperUrl(id));
          const c = document.createElement('canvas'); c.width = 40; c.height = 90;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0, 40, 90);
          const avg = (y, hh) => { const d = g.getImageData(0, y, 40, hh).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; return s / (d.length / 4); };
          lum = { t: avg(0, 20), m: avg(50, 25) };
          S.wallLum = Object.assign({}, S.wallLum, { [wkey(id)]: lum }); save();
        } catch (e) { lum = { t: 0, m: 0 }; }
      }
      if (id === S.wallpaper) { root.classList.toggle('wall-light', lum.t > .62); root.classList.toggle('wall-light-mid', lum.m > .6); Promise.resolve().then(updateBars); }
    }
    applyWall();
    sys.on('set', k => {
      if (['dark', 'saver', 'colorSource', 'wallOption', 'basicSeed', 'basicVariant'].includes(k)) sys.applyTheme();
      if (k === 'wallpaper') { applyWall(); sys.applyTheme(); }
      if (k === 'themedIcons') root.classList.toggle('themed-icons', S.themedIcons);
      if (k === 'nav') { applyDims(); renderNav(); updateBars(); }
      if (k === 'brightness' || k === 'night') applyBright();
      if (k === 'showTaps') {}
      if (k === 'layoutBounds') root.classList.toggle('layout-bounds', S.layoutBounds);
      if (k === 'airplane' && S.airplane) { if (S.wifi) sys.set('wifi', false); if (S.bt) sys.set('bt', false); }
      if (['wifi', 'bt', 'airplane', 'dnd', 'battPct', 'hotspot', 'location', 'saver', 'h24', 'dataSaver', 'btDevice', 'hideSilent'].includes(k)) renderSB();
      if (k === 'displayScale') applyZoom();
      if (k === 'fontScale') applyDims();
    });
    root.classList.toggle('themed-icons', !!S.themedIcons);
    const a11y = () => { root.classList.toggle('a11y-invert', !!S.a11yInvert); root.classList.toggle('a11y-noanim', !!S.a11yNoAnim); root.classList.toggle('a11y-bold', !!S.a11yBold); root.classList.toggle('a11y-contrast', !!S.a11yContrast); };
    a11y(); sys.on('set', k => { if (/^a11y/.test(k)) a11y(); });
    root.classList.toggle('layout-bounds', !!S.layoutBounds);
    function applyBright() {
      L.dim.style.opacity = String(clamp((.6 - S.brightness) / .6, 0, 1) * .62);
      L.night.style.opacity = S.night ? '1' : '0';
    }
    applyBright();
    sys.on('live:brightness', applyBright);

    /* ---------- 应用注册表 ---------- */
    const SA = OSSim.storeApps;
    const storeDefs = Object.create(null);
    function storeDef(sid) {
      if (storeDefs[sid]) return storeDefs[sid];
      const m = SA.get(sid); if (!m) return null;
      const ini = NS.data ? NS.data.initial(m.name).toLowerCase() : 'z';
      return (storeDefs[sid] = {
        id: 'sa:' + sid, sid, store: true, name: m.name, py: (ini === '#' ? '0' : ini) + m.name, icon: 'sa:' + sid, small: 'apps', kw: m.short + ' ' + m.category,
        render(view, api) {
          view.classList.add('a-sa');
          const box = h('<div class="sa-box"><div class="sa-load"><svg class="m-spin" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/></svg></div></div>');
          view.appendChild(box);
          const theme = () => ({ dark: root.classList.contains('dark'), accent: getComputedStyle(root).getPropertyValue('--android-primary').trim() || '#3d5f90', font: 'var(--android-font)', radius: 16, platform: 'android' });
          let inst = null;
          SA.mount(sid, box, { os: 'android', theme: theme(), fs: sys.fs, setTitle: () => {}, close: () => api.close(), notify: (t, b) => api.notify({ title: t, text: b }) })
            .then(i => { inst = i; const l = q('.sa-load', box); if (l) l.remove(); })
            .catch(e => { box.innerHTML = '<div class="a-crash">「' + esc(m.name) + '」无法启动：' + esc(e && e.message || e) + '</div>'; });
          const off = sys.on('theme', () => { if (inst) inst.setTheme(theme()); });
          api.on('destroy', () => { off(); if (inst) inst.destroy(); });
        }
      });
    }
    function rebuildApps() {
      sys.apps = Object.values(NS.APPS || {}).concat(SA ? SA.installed('android').map(storeDef).filter(Boolean) : []);
    }
    rebuildApps();
    sys.app = id => (NS.APPS || {})[id] || (/^sa:/.test(id) && SA && SA.isInstalled('android', id.slice(3)) ? storeDef(id.slice(3)) : null);
    if (SA) ctx.cleanup(SA.on('change', ev => {
      if (ev.os !== 'android') return;
      rebuildApps();
      if (!ev.installed) { const t = tasks.find(x => x.app.id === 'sa:' + ev.id); if (t) closeTask(t, true); }
      em.emit('apps', ev);
    }));
    sys.uninstall = function (appId, done) {
      const a = sys.app(appId); if (!a || !a.store) return;
      ui.dialog(L.ovl, { title: '要卸载此应用吗？', text: '“' + a.name + '”及其数据都会从手机中移除。', actions: [{ label: '取消' }, { label: '卸载', value: 1 }], reg: sys.pushBack }).then(v => {
        if (!v) return;
        SA.uninstall('android', a.sid); sys.toast('已卸载“' + a.name + '”'); done && done();
      });
      const d = qa('.m-dialog', L.ovl).pop(); if (d) d.classList.add('a-modal');
    };

    /* ---------- 时间 / 天气 ---------- */
    sys.now = () => new Date();
    sys.fmtTime = d => fmtDate(d || new Date(), S.h24 ? 'HH:mm' : 'h:mm');
    let lastMin = -1;
    ctx.interval(() => {
      const d = new Date();
      if (d.getMinutes() !== lastMin) { lastMin = d.getMinutes(); em.emit('minute', d); }
      em.emit('second', d);
    }, 1000);
    sys.weather = function (day) {
      const d = new Date(); d.setDate(d.getDate() + (day || 0));
      const r = OSSim.u.rng(Math.imul(d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(), 2654435761) >>> 0); r(); r(); r();
      const conds = [['sunny', '晴', 'sunny'], ['partly_cloudy_day', '多云', 'partly'], ['cloud', '阴', 'cloudy'], ['rainy', '小雨', 'rain'], ['partly_cloudy_day', '晴间多云', 'partly']];
      const c = conds[Math.floor(r() * conds.length)];
      const m = d.getMonth();
      const base = [5, 7, 12, 17, 22, 26, 30, 30, 26, 20, 14, 8][m];
      const hi = Math.round(base + 3 + r() * 4), lo = Math.round(base - 4 - r() * 3);
      const hr = new Date().getHours();
      const cur = Math.round(lo + (hi - lo) * Math.max(0, Math.sin(Math.PI * (hr - 6) / 14)));
      return { icon: c[0], text: c[1], kind: c[2], hi, lo, temp: day ? hi : cur, city: '上海市', aqi: 30 + Math.floor(r() * 60), hum: 50 + Math.floor(r() * 35), wind: 1 + Math.floor(r() * 4), uv: Math.floor(r() * 8) };
    };

    /* ---------- 电池 ---------- */
    const batt = { level: .82, charging: false };
    sys.batt = batt;
    try {
      if (navigator.getBattery) navigator.getBattery().then(b => {
        const up = () => { batt.level = b.level; batt.charging = b.charging; renderSB(); em.emit('battery'); };
        up(); b.addEventListener('levelchange', up); b.addEventListener('chargingchange', up);
        ctx.cleanup(() => { b.removeEventListener('levelchange', up); b.removeEventListener('chargingchange', up); });
      }).catch(() => {});
    } catch (e) {}
    ctx.interval(() => { if (!navigator.getBattery) { batt.level = Math.max(.15, batt.level - .01); renderSB(); } }, 240000);

    /* ---------- 状态栏 ---------- */
    L.sb.innerHTML = '<div class="a-sb"><div class="sb-l"><span class="sb-time tnum"></span><span class="sb-carrier">中国移动</span><span class="sb-notifs"></span></div>' +
      '<div class="sb-r"></div></div>' + (ctx.screen.framed ? '<div class="a-cam"></div>' : '');
    const sbEl = q('.a-sb', L.sb);
    function batterySvg() {
      const lv = clamp(batt.level, 0, 1), hgt = 13.2 * lv;
      return '<svg class="sb-bat" viewBox="0 0 11 18"><rect x="3.4" y=".3" width="4.2" height="1.9" rx=".6" fill="currentColor" opacity=".38"/>' +
        '<rect x=".8" y="1.6" width="9.4" height="15.8" rx="1.9" fill="currentColor" opacity=".38"/>' +
        '<rect x=".8" y="' + (1.6 + 15.8 - 1.2 - hgt).toFixed(2) + '" width="9.4" height="' + (hgt + 1.2).toFixed(2) + '" rx="1.9" fill="currentColor"/>' +
        (batt.charging ? '<path d="M6.3 4.6 3 10.2h2.4l-.7 4.2 3.3-5.6H5.6z" fill="var(--android-sb-cut,#000)"/>' : '') +
        (S.saver ? '<path d="M5.5 6.5v6M2.5 9.5h6" stroke="var(--android-sb-cut,#000)" stroke-width="1.6"/>' : '') + '</svg>';
    }
    function renderSB() {
      const r = q('.sb-r', sbEl);
      let s = '';
      if (S.dnd) s += ic('do_not_disturb_on.f', 's16 sbi');
      if (S.hotspot) s += ic('wifi_tethering', 's16 sbi');
      if (S.bt) s += ic(S.btDevice ? 'bluetooth_connected' : 'bluetooth', 's16 sbi');
      if (S.dataSaver) s += ic('data_saver_on', 's16 sbi');
      if (S.location && sys.locationInUse) s += ic('location', 's16 sbi');
      if (sys.alarmSet && sys.alarmSet()) s += ic('alarm', 's16 sbi');
      if (sys.recording) s += '<span class="sb-rec"></span>';
      if (S.airplane) s += ic('flight', 's16 sbi');
      else {
        if (S.wifi) s += ic('wifi_full', 's16 sbi');
        if (!S.wifi) s += '<span class="sb-net">5G</span>';
        s += ic('cell', 's16 sbi');
      }
      s += batterySvg();
      if (S.battPct || batt.charging) s += '<span class="sb-pct tnum">' + Math.round(batt.level * 100) + '%</span>';
      r.innerHTML = s;
      q('.sb-time', sbEl).textContent = sys.fmtTime();
      const ns = q('.sb-notifs', sbEl);
      const apps = []; notifs.forEach(n => { if (!apps.includes(n.app) && !(S.hideSilent && n.silent)) apps.push(n.app); });
      ns.innerHTML = apps.slice(0, 3).map(a => '<span class="sb-ni">' + ic(appSmallIcon(a), 's16') + '</span>').join('') + (apps.length > 3 ? '<span class="sb-more"></span>' : '');
    }
    sys.renderSB = renderSB;
    sys.on('minute', renderSB);
    function appSmallIcon(id) { const a = sys.app(id); return (a && a.small) || 'notifications.f'; }
    sys.appSmallIcon = appSmallIcon;

    /* 状态栏/导航栏的颜色（浅色内容 / 深色内容） */
    sys.updateBars = updateBars;
    function updateBars() {
      let dark = false; // true = 深色图标（浅色背景上）
      const st = sys.state;
      if (sys.shadeOpen && sys.shadeOpen() > .5) dark = !root.classList.contains('dark');
      else if (st === 'app' && cur) {
        const m = cur.sb || 'auto';
        dark = m === 'auto' ? !root.classList.contains('dark') : m === 'dark';
      } else if (st === 'home' && sys.drawerOpen && sys.drawerOpen()) dark = !root.classList.contains('dark');
      else if (st === 'home' || st === 'lock') dark = root.classList.contains('wall-light') && !(st === 'lock' && L.lock.querySelector('.pin-on'));
      sbEl.classList.toggle('on-light', dark);
      L.nav.classList.toggle('on-light', dark);
      L.nav.classList.toggle('in-app', st === 'app');
      sbEl.classList.toggle('locked', st === 'lock');
      L.sb.classList.toggle('hide', !!(st === 'boot' || st === 'aod' || st === 'off' || (st === 'app' && cur && cur.fullscreen)));
    }
    sys.on('theme', updateBars);

    /* ---------- 导航栏 ---------- */
    function renderNav() {
      if (S.nav === 'gesture') L.nav.innerHTML = '<div class="a-handle"></div><div class="a-gz"></div>';
      else L.nav.innerHTML = '<div class="a-3btn">' +
        '<button class="nb rp" data-k="back" aria-label="返回"><svg viewBox="0 0 24 24"><path d="M17.2 4.9v14.2c0 .8-.9 1.3-1.6.8L5.2 12.8a1 1 0 0 1 0-1.6l10.4-7.1c.7-.5 1.6 0 1.6.8z"/></svg></button>' +
        '<button class="nb rp" data-k="home" aria-label="主屏幕"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.6"/></svg></button>' +
        '<button class="nb rp" data-k="recents" aria-label="最近"><svg viewBox="0 0 24 24"><rect x="5.4" y="5.4" width="13.2" height="13.2" rx="2.2"/></svg></button></div>';
      L.nav.classList.toggle('buttons', S.nav !== 'gesture');
    }
    renderNav();
    L.nav.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (lockedOrOff()) return;
      if (k === 'back') sys.back();
      else if (k === 'home') sys.home();
      else if (k === 'recents') { if (sys.state === 'recents') { const o = recOrder(); const t = o[recFocusIdx() - 1] || o[recFocusIdx()]; if (t) openTask(t, null); } else enterRecents(cur); }
    });
    const lockedOrOff = () => ['boot', 'aod', 'off', 'lock'].includes(sys.state);

    /* ---------- 状态 ---------- */
    sys.state = 'boot';
    sys.setState = function (st) {
      sys.state = st;
      root.dataset.state = st;
      L.home.classList.toggle('hidden-l', st === 'app' || st === 'recents');
      L.rec.classList.toggle('on', st === 'recents');
      L.recbg.classList.toggle('on', st === 'recents');
      updateBars();
      em.emit('state', st);
    };

    /* ---------- 通知 ---------- */
    const notifs = [];
    sys.notifs = notifs;
    let nid = 1;
    sys.notify = function (n) {
      n = Object.assign({ app: 'android', time: Date.now(), id: 'n' + (nid++) }, n);
      if ((S.blockedNotif || []).includes(n.app) && !n.ongoing) return n.id;
      if (n.key) { const i = notifs.findIndex(x => x.key === n.key); if (i >= 0) notifs.splice(i, 1); }
      notifs.unshift(n);
      renderSB(); em.emit('notifs', 'add', n);
      if (!n.silent) {
        if (sys.sound) sys.sound.notifySound();
        if (S.flashNotif && !S.dnd) { const f = h('<div class="a-flash soft"></div>'); L.ovl.appendChild(f); setTimeout(() => f.remove(), 700); }
      }
      return n.id;
    };
    sys.unnotify = function (id) {
      const i = notifs.findIndex(x => x.id === id || x.key === id); if (i < 0) return;
      notifs.splice(i, 1); renderSB(); em.emit('notifs', 'remove', id);
    };
    sys.clearNotifs = function () { for (let i = notifs.length - 1; i >= 0; i--) if (!notifs[i].ongoing) notifs.splice(i, 1); renderSB(); em.emit('notifs', 'clear'); };
    sys.clickNotif = function (n) {
      sys.unnotify(n.id);
      if (n.onClick) n.onClick();
      else if (n.app && sys.app(n.app)) sys.openApp(n.app, { args: n.args });
    };

    /* ---------- Toast ---------- */
    sys.toast = function (text, appId) {
      qa('.a-toast', L.ovl).forEach(x => x.remove());
      const t = h('<div class="a-toast">' + (appId && sys.app(appId) ? '<span class="ti">' + art.appIcon(sys.app(appId).icon || appId, S.themedIcons) + '</span>' : '') + '<span>' + esc(text) + '</span></div>');
      L.ovl.appendChild(t);
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2200);
    };

    /* ===================== 任务（应用窗口） ===================== */
    const tasks = [];
    let cur = null;
    sys.tasks = tasks;
    sys.cur = () => cur;
    const FULL = () => ({ x: 0, y: 0, s: 1, ct: 0, cb: 0, R: 0 });
    function setG(t, g) {
      t.g = g;
      t.el.style.transform = 'translate(' + g.x.toFixed(2) + 'px,' + g.y.toFixed(2) + 'px) scale(' + g.s.toFixed(4) + ')';
      t.el.style.clipPath = (g.ct || g.cb || g.R) ? 'inset(' + (g.ct || 0).toFixed(1) + 'px 0px ' + (g.cb || 0).toFixed(1) + 'px 0px round ' + (g.R || 0).toFixed(1) + 'px)' : '';
      if (g.o != null) t.el.style.opacity = g.o; else t.el.style.opacity = '';
    }
    const lerpG = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s, b.s, k), ct: lerp(a.ct || 0, b.ct || 0, k), cb: lerp(a.cb || 0, b.cb || 0, k), R: lerp(a.R || 0, b.R || 0, k), o: (a.o != null || b.o != null) ? lerp(a.o == null ? 1 : a.o, b.o == null ? 1 : b.o, k) : null });
    function animG(t, to, dur, ease, onK) {
      if (t.tw) t.tw.stop();
      const from = t.g || FULL();
      t.tw = tween(dur, ease || EASE.dec, (k, raw) => { setG(t, lerpG(from, to, k)); onK && onK(k, raw); });
      return t.tw.promise;
    }
    function iconG(r) {
      const W = sys.W(), H = sys.H(), s = r.w / W;
      return { x: r.x, y: r.y - s * (H - W) / 2, s, ct: (H - W) / 2, cb: (H - W) / 2, R: W / 2 };
    }
    function splashScale(t, k) { // k: 0=应用全屏 → 1=图标大小
      const sp = t.splash; if (!sp) return;
      const big = sys.W() / 108;
      sp.style.transform = 'scale(' + lerp(1, big, k) + ')';
    }

    function makeApi(t) {
      const id = t.app.id;
      const evs = new OSSim.Emitter();
      const timers = [];
      const api = {
        id, app: t.app, sys, ctx, view: t.view, S, fs: sys.fs, ui, ic, art, task: t,
        store: { get: (k, d) => ctx.store.get('app.' + id + '.' + k, d), set: (k, v) => ctx.store.set('app.' + id + '.' + k, v) },
        on: (type, fn) => evs.on(type, fn),
        emit: (type, ...a) => evs.emit(type, ...a),
        onBack(hd) { t.backs.push(hd); return () => { const i = t.backs.indexOf(hd); if (i >= 0) t.backs.splice(i, 1); }; },
        back() { sys.back(); },
        close() { closeTask(t, true); },
        open(appId, args) { sys.openApp(appId, { args }); },
        notify(n) { return sys.notify(Object.assign({ app: id }, n)); },
        toast(text) { sys.toast(text, id); },
        snack(text, o) { return ui.snack(t.view, text, o); },
        dialog(o) { return ui.dialog(t.view, Object.assign({ reg: api.onBack }, o)); },
        menu(anchor, items, o) { return ui.menu(t.view, anchor, items, Object.assign({ reg: api.onBack }, o)); },
        sheet(content, o) { return ui.sheet(t.view, content, Object.assign({ reg: api.onBack }, o)); },
        stack(host) { return ui.stack(host || t.view, api); },
        statusBar(mode) { t.sb = mode; updateBars(); },
        fullscreen(on) { t.fullscreen = !!on; updateBars(); },
        interval(fn, ms) { const x = setInterval(fn, ms); timers.push(() => clearInterval(x)); return x; },
        timeout(fn, ms) { const x = setTimeout(fn, ms); timers.push(() => clearTimeout(x)); return x; },
        listen(target, type, fn, o) { target.addEventListener(type, fn, o); timers.push(() => target.removeEventListener(type, fn, o)); },
        get active() { return cur === t && sys.state === 'app'; },
        _destroy() { evs.emit('destroy'); timers.splice(0).forEach(f => { try { f(); } catch (e) {} }); }
      };
      return api;
    }

    function createTask(app, args) {
      const t = { app, backs: [], ts: Date.now(), sb: 'auto', g: null };
      t.el = h('<div class="a-task" data-app="' + esc(app.id) + '"><div class="a-view app-' + esc(app.id) + '"></div>' +
        '<div class="a-splash"><div class="sp-ic">' + art.appIcon(app.icon || app.id, S.themedIcons) + '</div></div><div class="a-shield"></div></div>');
      t.view = q('.a-view', t.el); t.splash = q('.sp-ic', t.el); t.splashBox = q('.a-splash', t.el);
      L.tasks.appendChild(t.el);
      t.api = makeApi(t);
      tasks.push(t);
      try {
        const r = app.render(t.view, t.api, args || {});
        if (r && r.catch) r.catch(e => console.error('[android] 应用出错 ' + app.id, e));
      } catch (e) { console.error('[android] 应用出错 ' + app.id, e); t.view.innerHTML = '<div class="a-crash">「' + esc(app.name) + '」已停止运行</div>'; }
      return t;
    }

    sys.openApp = function (id, opt) {
      opt = opt || {};
      const app = sys.app(id); if (!app) return null;
      if (lockedOrOff()) return null;
      if (sys.closeShade) sys.closeShade(true);
      let t = tasks.find(x => x.app.id === id);
      const fresh = !t;
      if (!t) t = createTask(app, opt.args);
      else if (opt.args) t.api.emit('args', opt.args);
      openTask(t, opt.from === undefined ? (sys.launcherIcon ? sys.launcherIcon(id) : null) : opt.from, fresh);
      return t;
    };
    function openTask(t, fromRect, fresh) {
      const prev = cur;
      if (prev && prev !== t) { prev.api.emit('pause'); }
      cur = t; t.ts = Date.now();
      tasks.forEach(x => { x.el.classList.toggle('front', x === t); if (x !== t && sys.state !== 'recents') x.el.style.visibility = 'hidden'; });
      t.el.style.visibility = ''; t.el.classList.remove('in-rec');
      const wasRec = sys.state === 'recents';
      sys.setState('app');
      L.tasks.appendChild(t.el); // 最上层
      if (wasRec) {
        // 从最近任务卡片放大
        tasks.forEach(x => { if (x !== t) animG(x, Object.assign({}, x.g || FULL(), { o: 0 }), 220, EASE.std).then(() => { if (cur !== x) x.el.style.visibility = 'hidden'; }); });
        t.splashBox.style.opacity = '0';
        animG(t, FULL(), 380, EASE.dec).then(() => { if (cur === t) setG(t, FULL()); });
      } else if (fromRect) {
        setG(t, iconG(fromRect));
        t.splashBox.style.opacity = '1'; splashScale(t, 1);
        L.home.classList.add('app-opening');
        animG(t, FULL(), 460, EASE.dec, (k, raw) => {
          splashScale(t, 1 - Math.min(1, raw * 1.6));
          if (raw > (fresh ? .55 : .35)) t.splashBox.style.opacity = String(Math.max(0, 1 - (raw - (fresh ? .55 : .35)) * 4));
        }).then(done => { if (done) { t.splashBox.style.opacity = '0'; setG(t, FULL()); } L.home.classList.remove('app-opening'); if (cur === t && sys.state === 'app') L.home.classList.add('hidden-l'); });
        L.home.classList.remove('hidden-l');
      } else {
        t.splashBox.style.opacity = '0';
        setG(t, { x: sys.W() * .04, y: sys.H() * .04, s: .92, R: 40, o: 0 });
        animG(t, FULL(), 320, EASE.dec);
      }
      t.api.emit('resume');
      updateBars();
      em.emit('tasks');
    }
    sys.openTask = openTask;

    function hideTask(t) { t.el.style.visibility = 'hidden'; t.splashBox.style.opacity = '0'; }
    /* 回到主屏幕：窗口缩回图标 */
    sys.home = function (opt) {
      opt = opt || {};
      if (sys.closeShade) sys.closeShade(true);
      if (sys.state === 'recents') return leaveRecents();
      if (sys.state === 'home') { em.emit('home-press'); return; }
      if (sys.state !== 'app' || !cur) return;
      const t = cur;
      t.api.emit('pause');
      sys.setState('home');
      L.home.classList.remove('hidden-l');
      em.emit('home-enter', t.app.id);
      const r = sys.launcherIcon ? sys.launcherIcon(t.app.id) : null;
      const W = sys.W(), H = sys.H();
      const to = r ? iconG(r) : { x: W * .3, y: H * .3, s: .4, R: 60, o: 0 };
      const showSplashAt = opt.fromGesture ? .3 : .45;
      animG(t, to, opt.fromGesture ? 380 : 420, EASE.dec, (k, raw) => {
        if (r) { t.splashBox.style.opacity = String(clamp((raw - showSplashAt) * 3, 0, 1)); splashScale(t, k); }
      }).then(done => { if (done && sys.state !== 'app') hideTask(t); else if (done && cur !== t) hideTask(t); });
      cur = null;
      updateBars();
    };
    function closeTask(t, goHome) {
      const i = tasks.indexOf(t); if (i < 0) return;
      if (cur === t && goHome !== false && sys.state === 'app') sys.home();
      tasks.splice(i, 1);
      setTimeout(() => { try { t.api._destroy(); } catch (e) {} t.el.remove(); }, 450);
      if (cur === t) cur = null;
      em.emit('tasks');
    }
    sys.closeTask = closeTask;

    /* ---------- 返回 ---------- */
    const sysBacks = [];
    sys.pushBack = fn => { sysBacks.push(fn); return () => { const i = sysBacks.indexOf(fn); if (i >= 0) sysBacks.splice(i, 1); }; };
    function backTarget() {
      if (sysBacks.length) return { kind: 'sys', h: sysBacks[sysBacks.length - 1] };
      if (sys.state === 'app' && cur) {
        const hd = cur.backs[cur.backs.length - 1];
        return hd ? { kind: 'app', h: hd } : { kind: 'home' };
      }
      if (sys.state === 'recents') return { kind: 'recents' };
      if (sys.state === 'home' && sys.launcherBack && sys.launcherBack(true)) return { kind: 'launcher' };
      return null;
    }
    function commitBack(tg, fromGesture) {
      if (!tg) return;
      if (tg.kind === 'sys') { const f = tg.h; f(); return; }
      if (tg.kind === 'app') { const hd = tg.h; if (typeof hd === 'function') hd(); else hd.commit(fromGesture); return; }
      if (tg.kind === 'home') { sys.home({ fromGesture, back: true }); return; }
      if (tg.kind === 'recents') { leaveRecents(); return; }
      if (tg.kind === 'launcher') sys.launcherBack(false);
    }
    sys.back = () => commitBack(backTarget(), false);

    /* ===================== 最近任务 ===================== */
    let recOff = 0, recFocus = null;
    const REC_K = () => sys.H() < 700 ? .6 : .64;
    const recOrder = () => tasks.slice().sort((a, b) => a.ts - b.ts);
    const recFocusIdx = () => Math.max(0, recOrder().indexOf(recFocus));
    function recG(i, extra) {
      const W = sys.W(), H = sys.H(), k = REC_K(), cw = W * k, gap = 18;
      const cx = W / 2 + (i - recFocusIdx()) * (cw + gap) + recOff;
      const cy = H * .45 + (extra && extra.dy || 0);
      return { x: cx - cw / 2, y: cy - H * k / 2, s: k, R: 26 / k, ct: 0, cb: 0, o: extra && extra.o != null ? extra.o : null };
    }
    L.rec.innerHTML = '<div class="rc-icons"></div><div class="rc-empty">无近期使用的应用</div><button class="rc-clear rp">全部清除</button>' +
      '<div class="rc-acts"><button class="rc-btn rp" data-a="shot">' + ic('screenshot', 's18') + '屏幕截图</button><button class="rc-btn rp" data-a="select">' + ic('select_all', 's18') + '选择</button></div>';
    function recFocusTask() {
      const order = recOrder(), W = sys.W();
      let best = null, bd = 1e9;
      order.forEach(t => { if (!t.g) return; const cx = t.g.x + W * t.g.s / 2; const d = Math.abs(cx - W / 2); if (d < bd) { bd = d; best = t; } });
      return best;
    }
    function layoutRecents(anim, from) {
      const order = recOrder();
      const k = REC_K(), W = sys.W(), H = sys.H();
      q('.rc-empty', L.rec).classList.toggle('on', !order.length);
      q('.rc-acts', L.rec).classList.toggle('on', !!order.length);
      const icons = q('.rc-icons', L.rec);
      icons.innerHTML = order.map(t => '<div class="rc-ic" data-app="' + t.app.id + '">' + art.appIcon(t.app.icon || t.app.id, S.themedIcons) + '</div>').join('');
      order.forEach((t, i) => {
        const g = recG(i);
        t.el.classList.add('in-rec'); t.el.style.visibility = '';
        t.splashBox.style.opacity = '0';
        if (anim) {
          if (t !== from && !t.g) setG(t, Object.assign({}, g, { x: g.x - 80, o: 0 }));
          animG(t, g, 420, EASE.dec);
        } else setG(t, g);
        const ie = icons.children[i];
        ie.style.left = (g.x + W * k / 2 - 16) + 'px'; ie.style.top = (g.y - 44) + 'px';
      });
      const first = order.length ? recG(0) : null;
      const cl = q('.rc-clear', L.rec);
      if (first) { cl.style.left = (first.x - 18 - 120) + 'px'; cl.style.top = (H * .45 - 20) + 'px'; }
      cl.classList.toggle('on', order.length > 0 && first.x - 140 > -40);
      q('.rc-acts', L.rec).style.top = (H * .45 + H * k / 2 + 22) + 'px';
    }
    function syncRecIcons() {
      const order = recOrder(), icons = q('.rc-icons', L.rec).children, W = sys.W(), k = REC_K();
      order.forEach((t, i) => { const g = t.g || recG(i); if (icons[i]) { icons[i].style.left = (g.x + W * k / 2 - 16) + 'px'; icons[i].style.top = (g.y - 44) + 'px'; icons[i].style.opacity = g.o == null ? 1 : g.o; } });
      const first = order.length ? (order[0].g || recG(0)) : null, cl = q('.rc-clear', L.rec);
      if (first) { cl.style.left = (first.x - 18 - 120) + 'px'; cl.classList.toggle('on', first.x - 140 > -40); }
    }
    function enterRecents(fromTask) {
      if (lockedOrOff()) return;
      if (sys.closeShade) sys.closeShade(true);
      const order = recOrder();
      recFocus = fromTask || order[order.length - 1] || null;
      recOff = 0;
      if (cur) cur.api.emit('pause');
      sys.setState('recents');
      layoutRecents(true, fromTask);
      const anim = tween(420, EASE.dec, () => syncRecIcons());
      cur = null;
      em.emit('recents');
    }
    sys.recents = enterRecents;
    function leaveRecents() {
      const order = recOrder();
      sys.setState('home');
      L.home.classList.remove('hidden-l');
      order.forEach(t => { animG(t, Object.assign({}, t.g || FULL(), { s: (t.g ? t.g.s : 1) * .9, o: 0 }), 260, EASE.std).then(() => { if (sys.state !== 'app' || cur !== t) { hideTask(t); t.el.classList.remove('in-rec'); } }); });
      em.emit('home-enter');
    }
    sys.leaveRecents = leaveRecents;
    function snapRec(v) {
      const order = recOrder(); if (!order.length) return;
      const W = sys.W(), cw = W * REC_K() + 18;
      let idx = recFocusIdx() - Math.round((recOff + (v || 0) * 160) / cw);
      idx = clamp(idx, 0, order.length - 1);
      const from = recOff, to = (recFocusIdx() - idx) * cw;
      tween(320, EASE.dec, k => { recOff = lerp(from, to, k); order.forEach((t, i) => setG(t, recG(i))); syncRecIcons(); });
    }
    function dismissTask(t, dy) {
      const order = recOrder(); const i = order.indexOf(t);
      animG(t, Object.assign({}, t.g, { y: t.g.y - sys.H() * .6, o: 0 }), 240, EASE.acc).then(() => {
        tasks.splice(tasks.indexOf(t), 1);
        try { t.api._destroy(); } catch (e) {}
        t.el.remove();
        if (recFocus === t) recFocus = recOrder()[Math.min(i, recOrder().length - 1)] || recOrder()[i - 1] || null;
        const o2 = recOrder(); const cw = sys.W() * REC_K() + 18;
        // 保持当前视觉位置
        recOff = 0;
        o2.forEach((x, j) => animG(x, recG(j), 360, EASE.dec));
        tween(360, EASE.dec, () => syncRecIcons());
        layoutRecents(false);
        o2.forEach((x, j) => { x.g = x.g; });
        em.emit('tasks');
        if (!o2.length) setTimeout(() => { if (sys.state === 'recents') leaveRecents(); }, 300);
      });
    }
    // 最近任务手势：横向滚动、上划清除、点按打开
    L.rec.addEventListener('pointerdown', e => {
      if (sys.state !== 'recents' || e.target.closest('button')) return;
      const p0 = sys.pt(e), order = recOrder();
      const hit = order.find(t => { const g = t.g; if (!g) return false; const W = sys.W(), H = sys.H(); return p0.x >= g.x && p0.x <= g.x + W * g.s && p0.y >= g.y - 50 && p0.y <= g.y + H * g.s; });
      let mode = null, last = p0, lt = performance.now(), vx = 0, vy = 0;
      const startOff = recOff, g0 = hit && hit.g ? Object.assign({}, hit.g) : null;
      const mv = ev => {
        const p = sys.pt(ev), dx = p.x - p0.x, dy = p.y - p0.y, now = performance.now();
        vx = (p.x - last.x) / Math.max(1, now - lt); vy = (p.y - last.y) / Math.max(1, now - lt); last = p; lt = now;
        if (!mode) { if (Math.abs(dx) > 8 || Math.abs(dy) > 8) mode = Math.abs(dy) > Math.abs(dx) && hit ? 'v' : 'h'; else return; }
        if (mode === 'h') { recOff = startOff + dx; order.forEach((t, i) => { if (t.tw) t.tw.stop(); setG(t, recG(i)); }); syncRecIcons(); }
        else if (mode === 'v' && g0) { const d = dy < 0 ? dy : dy * .25; setG(hit, Object.assign({}, g0, { y: g0.y + d, o: dy < 0 ? clamp(1 + dy / (sys.H() * .7), .2, 1) : 1 })); syncRecIcons(); }
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (mode) sys.swallowClick();
        if (!mode) {
          if (hit) openTask(hit, null); else leaveRecents();
          return;
        }
        if (mode === 'h') snapRec(vx);
        else if (mode === 'v') {
          const dy = sys.pt(ev).y - p0.y;
          if (dy < -sys.H() * .18 || vy < -.8) dismissTask(hit, dy);
          else animG(hit, g0, 280, EASE.dec).then(syncRecIcons);
        }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    q('.rc-clear', L.rec).addEventListener('click', () => {
      recOrder().forEach((t, i) => animG(t, Object.assign({}, t.g, { y: t.g.y - sys.H() * .5, o: 0 }), 260 + i * 40, EASE.acc));
      setTimeout(() => { tasks.splice(0).forEach(t => { try { t.api._destroy(); } catch (e) {} t.el.remove(); }); em.emit('tasks'); leaveRecents(); }, 340);
    });
    q('.rc-acts', L.rec).addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const t = recFocusTask();
      if (b.dataset.a === 'shot') sys.screenshot(t ? t.view : null);
      else if (t) {
        const txt = (t.view.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
        try { navigator.clipboard.writeText(txt).then(() => sys.toast('已复制“' + t.app.name + '”中的文字'), () => sys.toast('无法访问剪贴板')); } catch (er) { sys.toast('无法访问剪贴板'); }
      }
    });

    /* ===================== 全局手势 ===================== */
    const EDGE = 18;
    let gest = null;
    const arrow = h('<div class="a-backarrow">' + ic('arrow_back', 's20') + '</div>');
    L.ovl.appendChild(arrow);
    // 手势区域里的轻点：浏览器仍会派发原生 click，这里只补上输入框聚焦
    function forwardTap(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el.focus && /^(INPUT|TEXTAREA)$/.test(el.tagName)) el.focus();
    }
    // 拖动/手势结束后浏览器会在共同祖先上补发 click，吞掉它，避免误触
    let swallowUntil = 0;
    sys.swallowClick = () => { swallowUntil = performance.now() + 120; };
    ctx.listen(window, 'click', e => { if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
    /* 鼠标拖动滚动（手机上用手指自然滚动；桌面鼠标按住拖动也能滚） */
    ctx.listen(root, 'pointerdown', e => {
      if (e.button > 0) return;
      const touch = e.pointerType !== 'mouse';
      const t = e.target;
      if (!t.closest || !t.closest('.a-tasks') || t.closest('input,textarea,select,.m-slider,.m-sl,.tp-dial,.vl-sl,[data-nodrag]')) return;
      const p0 = sys.pt(e); let axis = null, el = null, s0 = 0, last = p0, lt = performance.now(), v = 0;
      const findScroller = (node, ax) => {
        for (let n = node; n && n !== root; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (ax === 'y' && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) return n;
          if (ax === 'x' && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) return n;
        }
        return null;
      };
      const mv = ev => {
        const p = sys.pt(ev), dx = p.x - p0.x, dy = p.y - p0.y, now = performance.now();
        if (!axis) {
          if (Math.hypot(dx, dy) < 6) return;
          axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
          if (touch && axis === 'y') { cleanup(); return; }
          el = findScroller(t, axis);
          if (!el) { cleanup(); return; }
          s0 = axis === 'y' ? el.scrollTop : el.scrollLeft;
        }
        const d = axis === 'y' ? dy : dx;
        v = v * .4 + .6 * ((axis === 'y' ? p.y - last.y : p.x - last.x) / Math.max(1, now - lt)); last = p; lt = now;
        if (axis === 'y') el.scrollTop = s0 - d; else el.scrollLeft = s0 - d;
      };
      const up = () => {
        cleanup();
        if (!el) return;
        sys.swallowClick();
        let vel = -v * 16, prev = performance.now();
        const step = now => { const dt = now - prev; prev = now; vel *= Math.pow(.95, dt / 16); if (axis === 'y') el.scrollTop += vel * dt / 16; else el.scrollLeft += vel * dt / 16; if (Math.abs(vel) > .4) requestAnimationFrame(step); };
        if (Math.abs(vel) > 1) requestAnimationFrame(step);
      };
      const cleanup = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    ctx.listen(root, 'pointerdown', e => {
      if (e.button > 0 || gest) return;
      const p = sys.pt(e);
      if (S.showTaps) showTap(p);
      const st = sys.state;
      if (['boot', 'off'].includes(st)) return;
      const shadeOpen = sys.shadeOpen && sys.shadeOpen() > 0;
      if (st === 'aod') return;
      if (p.y < sys.SB() && !shadeOpen && !L.ovl.querySelector('.a-modal')) return claim(e, p, 'shade');
      if (S.nav !== 'gesture' || st === 'lock' || shadeOpen || L.ovl.querySelector('.a-modal')) return;
      if (p.y > sys.H() - 26 && (st === 'app' || st === 'home')) return claim(e, p, 'bottom');
      if ((p.x < EDGE || p.x > sys.W() - EDGE) && p.y > sys.SB() && backTarget()) return claim(e, p, 'back');
    }, true);
    function claim(e, p, kind) {
      e.stopPropagation(); e.preventDefault();
      gest = { kind, p0: p, last: p, lt: performance.now(), vx: 0, vy: 0, moved: false, t0: performance.now(), hist: [] };
      const mv = ev => gestMove(ev), up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        const g = gest; gest = null;
        if (!g.moved) { if (g.started) gestEnd(g, ev); else forwardTap(ev); return; }
        sys.swallowClick();
        gestEnd(g, ev);
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    function gestMove(ev) {
      const g = gest; if (!g) return;
      const p = sys.pt(ev), now = performance.now();
      const dt = Math.max(1, now - g.lt);
      g.vx = g.vx * .4 + .6 * (p.x - g.last.x) / dt; g.vy = g.vy * .4 + .6 * (p.y - g.last.y) / dt;
      g.last = p; g.lt = now;
      g.hist.push({ t: now, x: p.x, y: p.y }); if (g.hist.length > 12) g.hist.shift();
      const dx = p.x - g.p0.x, dy = p.y - g.p0.y;
      if (!g.moved && Math.hypot(dx, dy) < 8) return;
      if (!g.moved) { g.moved = true; gestStart(g, dx, dy); }
      if (g.kind === 'shade') sys.shadePull && sys.shadePull('move', dy);
      else if (g.kind === 'back') backMove(g, dx, p);
      else if (g.kind === 'bottom') bottomMove(g, dx, dy, now);
    }
    function gestStart(g, dx, dy) {
      g.started = true;
      if (g.kind === 'shade') sys.shadePull && sys.shadePull('start', 0);
      else if (g.kind === 'back') { g.edge = g.p0.x < sys.W() / 2 ? 'left' : 'right'; g.tg = backTarget(); arrow.className = 'a-backarrow on ' + g.edge; if (g.tg && g.tg.kind === 'home' && cur) { L.home.classList.remove('hidden-l'); if (cur.tw) cur.tw.stop(); } }
      else if (g.kind === 'bottom') {
        g.mode = Math.abs(dx) > Math.abs(dy) * 1.2 && sys.state === 'app' ? 'switch' : 'up';
        if (sys.state === 'home') { g.home = true; sys.launcherGesture && sys.launcherGesture('start', 0, 0, g); }
        else if (cur) {
          g.t = cur; if (cur.tw) cur.tw.stop();
          L.home.classList.remove('hidden-l'); L.home.classList.add('peek');
          if (g.mode === 'switch') { g.order = recOrder(); g.idx = g.order.indexOf(cur); }
        }
      }
    }
    function backMove(g, dx, p) {
      const W = sys.W();
      const d = g.edge === 'left' ? Math.max(0, dx) : Math.max(0, -dx);
      const pr = clamp(d / (W * .4), 0, 1);
      g.pr = pr; g.armed = d > 64;
      const ax = Math.min(d * .45, 56);
      arrow.style.top = (p.y - 24) + 'px';
      arrow.style.transform = 'translateX(' + (g.edge === 'left' ? ax : -ax) + 'px) scale(' + (0.6 + Math.min(1, d / 64) * .4) + ')';
      arrow.classList.toggle('armed', g.armed);
      const tg = g.tg; if (!tg) return;
      if (tg.kind === 'app' && tg.h.preview) tg.h.preview(EASE.dec(pr), g.edge);
      else if (tg.kind === 'home' && cur) {
        const k = 1 - .1 * EASE.dec(pr), H = sys.H();
        const shift = (g.edge === 'left' ? 1 : -1) * EASE.dec(pr) * W * .06;
        setG(cur, { x: W * (1 - k) / 2 + shift, y: H * (1 - k) / 2 + (p.y - g.p0.y) * .08, s: k, R: 34 / k * Math.min(1, pr * 4) });
      }
    }
    function bottomMove(g, dx, dy, now) {
      const W = sys.W(), H = sys.H();
      if (g.home) {
        // 主屏幕：上滑 = 抽屉；上滑停住 = 最近任务
        const rc = g.hist.filter(x => now - x.t < 110);
        const sp = rc.length > 1 ? Math.hypot(rc[rc.length - 1].x - rc[0].x, rc[rc.length - 1].y - rc[0].y) / Math.max(1, rc[rc.length - 1].t - rc[0].t) : 1;
        if (g.d0 < .5 && -dy > H * .1 && sp < .12) { if (!g.hold) g.hold = now; } else if (sp > .35) g.hold = 0;
        const armed = !!(g.hold && now - g.hold > 90 && tasks.length);
        if (armed !== !!g.recArmed) { g.recArmed = armed; L.recbg.classList.toggle('on', armed); L.home.classList.toggle('peek-rec', armed); }
        sys.launcherGesture && sys.launcherGesture('move', g.recArmed ? 0 : dy, now, g);
        return;
      }
      const t = g.t; if (!t) return;
      if (g.mode === 'switch') {
        const k = .9;
        g.order.forEach((x, i) => {
          if (Math.abs(i - g.idx) > 1) return;
          x.el.style.visibility = ''; x.splashBox.style.opacity = '0';
          const cw = W * k + 14;
          setG(x, { x: W * (1 - k) / 2 + (i - g.idx) * cw + dx, y: H * (1 - k) / 2 - Math.min(0, dy) * .2, s: k, R: 30 / k });
        });
        return;
      }
      const up = Math.max(0, -dy);
      const pr = up / (H * .55);
      const k = clamp(1 - .42 * EASE.out(Math.min(pr, 1)) - Math.max(0, pr - 1) * .05, .45, 1);
      const cx = W / 2 + dx * .9, cy = H / 2 - up * .82;
      setG(t, { x: cx - W * k / 2, y: cy - H * k / 2 + H * (1 - k) * .05, s: k, R: 30 / k * Math.min(1, pr * 5) });
      // 停顿检测 → 最近任务
      const recent = g.hist.filter(x => now - x.t < 110);
      const speed = recent.length > 1 ? Math.hypot(recent[recent.length - 1].x - recent[0].x, recent[recent.length - 1].y - recent[0].y) / Math.max(1, recent[recent.length - 1].t - recent[0].t) : 1;
      if (pr > .16 && speed < .12) { if (!g.hold) g.hold = now; } else if (speed > .35) g.hold = 0;
      const armed = g.hold && now - g.hold > 90;
      if (armed !== g.recArmed) { g.recArmed = armed; L.home.classList.toggle('peek-rec', !!armed); L.recbg.classList.toggle('on', !!armed); }
    }
    function gestEnd(g, ev) {
      L.home.classList.remove('peek', 'peek-rec');
      if (g.kind === 'shade') { sys.shadePull && sys.shadePull('end', g.last.y - g.p0.y, g.vy); return; }
      if (g.kind === 'back') {
        arrow.className = 'a-backarrow ' + (g.edge || '');
        const tg = g.tg; if (!tg) return;
        if (g.armed) {
          if (tg.kind === 'home') sys.home({ fromGesture: true });
          else commitBack(tg, true);
        } else {
          if (tg.kind === 'app' && tg.h.cancel) tg.h.cancel();
          else if (tg.kind === 'home' && cur) animG(cur, FULL(), 300, EASE.dec).then(() => { if (sys.state === 'app') L.home.classList.add('hidden-l'); });
        }
        return;
      }
      if (g.kind === 'bottom') {
        if (g.home) {
          if (g.recArmed) { L.home.classList.remove('peek-rec'); enterRecents(null); return; }
          sys.launcherGesture && sys.launcherGesture('end', g.last.y - g.p0.y, g.vy, g); return;
        }
        const t = g.t; if (!t) return;
        if (g.mode === 'switch') {
          const dx = g.last.x - g.p0.x;
          const dir = (dx > 60 || g.vx > .6) ? -1 : (dx < -60 || g.vx < -.6) ? 1 : 0;
          const target = g.order[g.idx + dir];
          g.order.forEach(x => { if (x !== target && x !== t) hideTask(x); });
          if (target && dir) {
            animG(t, Object.assign({}, t.g, { x: t.g.x + (dir > 0 ? -sys.W() : sys.W()), o: 1 }), 300, EASE.dec).then(() => { if (cur !== t) hideTask(t); });
            cur = null;
            target.ts = Date.now() - 1; t.ts = Date.now() - 2;
            openTask(target, null);
            target.ts = Date.now();
          } else {
            g.order.forEach(x => { if (x !== t) hideTask(x); });
            animG(t, FULL(), 300, EASE.dec).then(() => { if (sys.state === 'app') L.home.classList.add('hidden-l'); });
          }
          return;
        }
        const up = -(g.last.y - g.p0.y);
        if (g.recArmed && g.vy > -.5) { L.recbg.classList.add('on'); enterRecents(t); return; }
        if (up > sys.H() * .1 || g.vy < -.45) { sys.home({ fromGesture: true }); return; }
        animG(t, FULL(), 300, EASE.dec).then(() => { if (sys.state === 'app') L.home.classList.add('hidden-l'); });
      }
    }
    function showTap(p) {
      const d = h('<div class="a-tap"></div>'); d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
      L.taps.appendChild(d); setTimeout(() => d.remove(), 500);
    }
    ctx.listen(window, 'keydown', e => {
      if (e.key === 'Escape') { if (!lockedOrOff()) sys.back(); }
    });

    /* ===================== 截屏 ===================== */
    sys.screenshot = async function (target) {
      const el = target || root;
      let shot;
      try { shot = await NS.snapshot(el); } catch (e) { console.warn('[android] 截屏失败', e); sys.toast('无法截屏'); return; }
      const flash = h('<div class="a-flash"></div>'); L.ovl.appendChild(flash); setTimeout(() => flash.remove(), 400);
      const ext = shot.png ? '.png' : '.svg', name = 'Screenshot_' + fmtDate(new Date(), 'YYYYMMDD-HHmmss') + ext;
      const path = '/storage/emulated/0/Pictures/Screenshots/' + name;
      try { sys.fs.write(path, shot.url, { parents: true, mime: shot.png ? 'image/png' : 'image/svg+xml' }); } catch (e) {}
      qa('.a-shot-pv', L.ovl).forEach(x => x.remove());
      const pv = h('<div class="a-shot-pv"><img src="' + shot.url + '"><div class="sp-acts"><button class="rp" data-s="edit" title="修改">' + ic('edit', 's18') + '</button><button class="rp" data-s="del" title="删除">' + ic('delete', 's18') + '</button></div></div>');
      L.ovl.appendChild(pv);
      const tm = setTimeout(() => { pv.classList.add('out'); setTimeout(() => pv.remove(), 300); }, 4000);
      pv.addEventListener('click', e => {
        clearTimeout(tm); pv.remove();
        const s2 = e.target.closest('[data-s]');
        if (s2 && s2.dataset.s === 'del') { try { sys.fs.rm(path); } catch (er) {} sys.toast('已删除屏幕截图'); return; }
        sys.openApp('photos', { args: { open: path, edit: !!s2 }, from: null });
      });
    };

    /* ===================== 模块 ===================== */
    NS.mods.sound(sys);
    sys.launcher = NS.mods.launcher(sys);
    sys.shade = NS.mods.shade(sys);
    sys.lock = NS.mods.lock(sys);
    // 应用的后台服务（闹钟、计时器等）
    sys.apps.forEach(a => { if (a.service) { try { a.service(sys); } catch (e) { console.error('[android] 服务出错 ' + a.id, e); } } });
    renderSB();
    updateBars();

    /* ---------- 开机流程 ---------- */
    em.emit('ready');
    const openFirst = () => {
      const a = ctx.openApp;
      if (a && sys.app(a)) setTimeout(() => sys.openApp(a, { from: null }), 60);
    };
    if (ctx.fast) {
      sys.lock.skipToHome();
      openFirst();
    } else {
      await sys.lock.boot();
      if (unmounted) return;
    }
    sys.afterUnlock = openFirst;
    // 演示通知：解锁后稍等推送一条短信
    let demoSent = ctx.store.get('demoSent', false);
    sys.on('unlocked', () => {
      if (demoSent) return; demoSent = true; ctx.store.set('demoSent', true);
      setTimeout(() => { if (NS.APPS && NS.APPS.messages && NS.APPS.messages.demo) NS.APPS.messages.demo(sys); }, 5000);
    });
    if (ctx.fast) em.emit('unlocked');
  };

  /* ---------- 文件系统种子 ---------- */
  function seedFS(art) {
    const now = new Date();
    const pics = {};
    const cam = {};
    for (let i = 0; i < 8; i++) {
      const d = new Date(now.getTime() - (i * 2 + 1) * 86400000 * (i < 2 ? .3 : 1) - i * 3600000);
      cam['PXL_' + fmtDate(d, 'YYYYMMDD_HHmmss') + '.jpg'] = { $file: true, data: art.photo(i), mime: 'image/jpeg' };
    }
    pics['壁纸草图.svg'] = { $file: true, data: art.wallpaperUrl('shapes'), mime: 'image/svg+xml' };
    return {
      storage: { emulated: { '0': {
        DCIM: { Camera: cam },
        Pictures: { Screenshots: {}, '壁纸': pics },
        Download: {
          '欢迎使用.txt': '欢迎使用 Android 15（界面复刻学习作品）。\n\n· 从屏幕底部上滑：返回主屏幕；上滑并停住：最近任务\n· 从屏幕左右边缘向内滑：返回\n· 从顶部下滑：通知和快捷设置，再次下滑展开全部\n· 长按主屏幕空白处：壁纸和样式、小组件\n· 长按应用图标：快捷菜单，拖动可以移动图标\n\n本作品与 Google 无关，不含任何 Google 原版素材。',
          'OSSim_用户手册.pdf': { $file: true, data: '%PDF-1.4 (示例文件)', mime: 'application/pdf' },
          'release-notes.md': '# Android 15 版本说明（示例）\n\n- 预测性返回动画\n- 私密空间\n- 应用配对\n- 部分屏幕共享\n'
        },
        Documents: {
          '读书笔记.txt': '《人月神话》\n\n· 向进度落后的项目中增加人手，只会使进度更加落后。\n· 没有银弹。\n',
          '会议纪要 11-12.txt': '项目周会\n\n1. 完成主屏幕与通知栏\n2. 修复深色主题下的对比度问题\n3. 下周评审最近任务界面\n',
          '预算.csv': '项目,金额\n房租,3200\n餐饮,1500\n交通,300\n'
        },
        Music: { 'Lo-fi 雨夜.mp3': { $file: true, data: '', mime: 'audio/mpeg' }, '晨跑歌单.mp3': { $file: true, data: '', mime: 'audio/mpeg' } },
        Movies: { '海边.mp4': { $file: true, data: '', mime: 'video/mp4' } },
        Recordings: {},
        Alarms: {}, Ringtones: {}, Notifications: {}, Podcasts: {}, Audiobooks: {}
      } } },
      system: { 'build.prop': 'ro.build.version.release=15\nro.product.model=Pixel 9\nro.build.display.id=AP4A.241205.013\n' },
      data: {}
    };
  }
})();
