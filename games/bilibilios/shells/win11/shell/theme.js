/* ===========================================================
   Win11 · 设置/主题引擎：sys.prefs() / sys.setPref(patch) / 深浅色 / 强调色 / 透明效果 / 壁纸 / Mica / 亮度 / 夜间模式 / 颜色滤镜 / 音量
   NS.mkTheme(sys) —— 在 mount 里调用，状态全部在闭包和 ctx.store 里
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};

  NS.DEF_PREFS = {
    mode: 'light', sysMode: 'dark', appMode: 'light', accent: '#0078d4', accentAuto: false, trans: true, accentBar: false, accentTitle: false, anim: true,
    wall: 'bloom-light', wallFit: 'fill', lockWall: 'bloom-lock', lockInfo: true, artV: 1,
    taskAlign: 'center', tbSearch: 'box', tbTaskview: true, tbWidgets: true, tbAutohide: false, tbBadges: true, tbOtherDesks: false, tbSecs: false,
    startLayout: 'default', startRecent: true, startRecApps: true, startFolders: ['settings', 'explorer'],
    showExt: false, showHidden: false, deskIcons: { pc: true, recycle: true, user: false, network: false, control: false }, deskSize: 'medium', deskAuto: true, deskAlign: true, deskShow: true,
    night: false, nightStrength: 48, brightness: 100, volume: 62, muted: false, wifi: true, wifiNet: 'BiliBiliOS-5G', bt: true, airplane: false, saver: false, dnd: false, hotspot: false, nearby: false,
    colorFilter: 'none', textScale: 100, clock24: true, autoTime: true, tz: 8, unitF: false, city: '北京', location: true, notify: true, notifySound: true, startupSound: false,
    ime: 'zh', snapLayouts: true, snapAssist: true, snapEdge: true, shake: false, focusMins: 30
  };

  /* 颜色工具 */
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hex(r) { return '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function hsl2rgb([h, s, l]) { if (!s) return [l * 255, l * 255, l * 255]; const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; }
  /* 由基色生成 Win11 的 3 档浅色 / 3 档深色 */
  function shades(base) {
    const [h, s, l] = rgb2hsl(hex2rgb(base));
    const L = d => rgb2hex(hsl2rgb([h, Math.min(1, s * (d > 0 ? 1 : 1)), Math.max(0.04, Math.min(0.94, d))]));
    return { base, l1: L(l + (0.95 - l) * 0.28), l2: L(l + (0.95 - l) * 0.55), l3: L(l + (0.95 - l) * 0.8), d1: L(l * 0.78), d2: L(l * 0.52), d3: L(l * 0.3) };
  }
  NS.color = { hex2rgb, rgb2hex, shades };
  NS.ACCENTS = ['#ffb900', '#ff8c00', '#f7630c', '#ca5010', '#da3b01', '#ef6950', '#d13438', '#ff4343', '#e74856', '#e81123', '#ea005e', '#c30052', '#e3008c', '#bf0077', '#c239b3', '#9a0089',
    '#0078d4', '#0063b1', '#8e8cd8', '#6b69d6', '#8764b8', '#744da9', '#b146c2', '#881798', '#0099bc', '#2d7d9a', '#00b7c3', '#038387', '#00b294', '#018574', '#00cc6a', '#10893e',
    '#7a7574', '#5d5a58', '#68768a', '#515c6b', '#567c73', '#486860', '#498205', '#107c10', '#767676', '#4c4a48', '#69797e', '#4a5459', '#647c64', '#525e54', '#847545', '#7e735f'];

  NS.mkTheme = function (sys) {
    const { ctx, root, store } = sys;
    let prefs = Object.assign({}, NS.DEF_PREFS, store.get('prefs', {}));
    if (prefs.mode !== 'custom') { prefs.sysMode = prefs.appMode = prefs.mode; }
    /* 老存档补一次：锁屏默认改成"绽放 · 侧影"，Bloom 壁纸换成与当前深浅色对应的一张 */
    if (!prefs.artV) {
      if (prefs.lockWall === 'lake') prefs.lockWall = 'bloom-lock';
      const dk = prefs.sysMode === 'dark';
      prefs.wall = NS.walls.themed(prefs.wall, dk); prefs.lockWall = NS.walls.themed(prefs.lockWall, dk);
      prefs.artV = 1; store.set('prefs', prefs);
    }
    sys.prefs = () => prefs;
    /* setPref(patch, { live:true })：拖动滑块时用——只立即应用效果（亮度遮罩、音量增益）并发 'prefs-live'；
       写存储合并到下一帧，广播 'prefs'（会让面板/任务栏重绘）等松手（pointerup / change / keyup）时再发，拖动中的滑块不会被重绘掉 */
    let pend = null, saveRaf = 0;
    const saveNow = () => { saveRaf = 0; store.set('prefs', Object.assign({}, prefs)); };
    function flushPrefs() {
      if (!pend) return;
      const ch = Array.from(new Set(pend)); pend = null;
      if (saveRaf) { cancelAnimationFrame(saveRaf); saveRaf = 0; }
      sys.fxEl.classList.remove('dragging');
      saveNow(); sys.emit('prefs', ch);
    }
    sys.flushPrefs = flushPrefs;
    sys.setPref = function (patch, o) {
      const changed = Object.keys(patch).filter(k => JSON.stringify(prefs[k]) !== JSON.stringify(patch[k]));
      if (!changed.length) return;
      prefs = Object.assign({}, prefs, patch);
      if ('mode' in patch && patch.mode !== 'custom') { prefs.sysMode = prefs.appMode = patch.mode; changed.push('sysMode', 'appMode'); }
      // 切换深浅色时，"绽放"壁纸（桌面 / 锁屏）跟着换成对应的浅色 / 深色版
      if ('mode' in patch || 'sysMode' in patch) {
        const dk = prefs.sysMode === 'dark';
        ['wall', 'lockWall'].forEach(k => { if (k in patch) return; const t = NS.walls.themed(prefs[k], dk); if (t !== prefs[k]) { prefs[k] = t; changed.push(k); } });
      }
      apply(changed);
      pend = (pend || []).concat(changed);
      if (o && o.live) { sys.fxEl.classList.add('dragging'); if (!saveRaf) saveRaf = requestAnimationFrame(saveNow); sys.emit('prefs-live', changed); return; }
      flushPrefs();
    };
    let ptr = 0;     // 按住期间的 change（触屏模式按下就会补发一次）不提交，等松手
    ctx.listen(document, 'pointerdown', () => { ptr++; }, true);
    ['pointerup', 'pointercancel', 'change', 'keyup'].forEach(t => ctx.listen(document, t, e => {
      if (t === 'pointerup' || t === 'pointercancel') ptr = 0; else if (t === 'change' && ptr) return;
      if (pend) setTimeout(flushPrefs, 0);
    }, true));
    ctx.listen(window, 'blur', () => flushPrefs());
    ctx.cleanup(() => { if (pend) flushPrefs(); });

    const fx = sys.fxEl;
    fx.innerHTML = '<div class="fx-night"></div><div class="fx-dim"></div>';
    let wallTok = 0;
    function wallKey() { return prefs.wall; }
    sys.wallUrl = null;
    async function applyWall() {
      const tok = ++wallTok, w = prefs.wall;
      let url = null;
      if (/^#/.test(w)) url = null;
      else if (/^[a-z]:\\/i.test(w)) { try { url = sys.fs.read(w); } catch (e) { url = null; } if (url && !/^data:image/.test(url)) url = null; }
      else url = await NS.walls.url(w, ctx.screen.w, ctx.screen.h);
      if (tok !== wallTok) return;
      sys.wallUrl = url;
      const el = sys.wallEl;
      el.style.backgroundColor = /^#/.test(w) ? w : '#0b1a33';
      el.style.backgroundImage = url ? 'url("' + url + '")' : 'none';
      const pos = { fill: ['center', 'cover'], fit: ['center', 'contain'], stretch: ['center', '100% 100%'], tile: ['left top', 'auto'], center: ['center', 'auto'], span: ['center', 'cover'] }[prefs.wallFit] || ['center', 'cover'];
      el.style.backgroundPosition = pos[0]; el.style.backgroundSize = pos[1]; el.style.backgroundRepeat = prefs.wallFit === 'tile' ? 'repeat' : 'no-repeat';
      // Mica 底图
      let mica = null;
      if (url) mica = await NS.walls.mica(url);
      else { const c = /^#/.test(w) ? w : '#808080'; mica = { l: null, d: null, c }; }
      if (tok !== wallTok) return;
      root.style.setProperty('--win11-mica-l', mica && mica.l ? 'url("' + mica.l + '")' : 'none');
      root.style.setProperty('--win11-mica-d', mica && mica.d ? 'url("' + mica.d + '")' : 'none');
      if (prefs.accentAuto && url) { const a = await NS.walls.avgColor(url); if (tok === wallTok && a !== prefs.accent) { prefs.accent = a; store.set('prefs', prefs); applyAccent(); sys.emit('prefs', ['accent']); } }
      sys.emit('wallpaper', url);
    }
    function applyAccent() {
      const s = shades(prefs.accent);
      root.style.setProperty('--win11-acc', s.base);
      ['l1', 'l2', 'l3', 'd1', 'd2', 'd3'].forEach(k => root.style.setProperty('--win11-acc-' + k, s[k]));
      root.classList.toggle('w11-accbar', !!prefs.accentBar);
      root.classList.toggle('w11-acctitle', !!prefs.accentTitle);
    }
    function applyMode() {
      const app = prefs.appMode === 'dark' ? 'D' : 'L', shell = prefs.sysMode === 'dark' ? 'D' : 'L';
      root.classList.toggle('w11-L', app === 'L'); root.classList.toggle('w11-D', app === 'D');
      sys.shellMode = shell;
      root.querySelectorAll('.w11-sys').forEach(el => { el.classList.toggle('w11-L', shell === 'L'); el.classList.toggle('w11-D', shell === 'D'); });
    }
    sys.sysScope = el => { el.classList.add('w11-sys', sys.shellMode === 'D' ? 'w11-D' : 'w11-L'); return el; };
    function applyFx() {
      root.classList.toggle('w11-notrans', !prefs.trans || prefs.saver);
      root.classList.toggle('w11-noanim', !prefs.anim);
      const n = fx.querySelector('.fx-night'), d = fx.querySelector('.fx-dim');
      n.style.opacity = prefs.night ? String(0.12 + prefs.nightStrength / 100 * 0.38) : '0';
      d.style.opacity = String(Math.max(0, (100 - prefs.brightness) / 100 * 0.78));
      const filt = { none: '', gray: 'grayscale(1)', invert: 'invert(1) hue-rotate(180deg)', grayinv: 'grayscale(1) invert(1)', deuter: 'url(#w11-deuter)', protan: 'url(#w11-protan)', tritan: 'url(#w11-tritan)' }[prefs.colorFilter] || '';
      sys.screenEl.style.filter = filt;
      sys.screenEl.style.zoom = prefs.textScale !== 100 ? '' : '';
      root.style.setProperty('--win11-textscale', prefs.textScale / 100);
    }
    /* 色盲滤镜（SVG 颜色矩阵） */
    root.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="w11-deuter"><feColorMatrix type="matrix" values="0.8 0.2 0 0 0  0.258 0.742 0 0 0  0 0.142 0.858 0 0  0 0 0 1 0"/></filter>' +
      '<filter id="w11-protan"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter><filter id="w11-tritan"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter></svg>');

    /* ---------- 声音：所有应用的音频都接到 sys.audioOut()，音量/静音真生效 ---------- */
    let ac = null, master = null;
    sys.audio = function () {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); applyVol(); } catch (e) { return null; } }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    sys.audioOut = () => { sys.audio(); return master; };
    function applyVol() { if (master) master.gain.value = prefs.muted ? 0 : Math.pow(prefs.volume / 100, 1.6); }
    ctx.cleanup(() => { try { ac && ac.close(); } catch (e) {} });
    /* 系统提示音：kind = 'notify' | 'error' | 'alarm' | 'logon' | 'unlock' */
    sys.beep = function (kind) {
      const a = sys.audio(); if (!a) return;
      const out = master, t = a.currentTime + 0.02;
      const tone = (f, at, len, type, vol) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol || .2, at + .015); g.gain.exponentialRampToValueAtTime(.0005, at + len); o.connect(g); g.connect(out); o.start(at); o.stop(at + len + .05); };
      if (kind === 'error') { tone(392, t, .35, 'triangle', .22); tone(330, t + .12, .4, 'triangle', .2); }
      else if (kind === 'alarm') { [0, .18, .36].forEach(d => tone(988, t + d, .14, 'square', .08)); }
      else if (kind === 'logon') { [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .11, .9 - i * .1, 'sine', .14)); }
      else if (kind === 'unlock') { tone(784, t, .25, 'sine', .14); tone(1175, t + .08, .35, 'sine', .12); }
      else { tone(880, t, .35, 'sine', .16); tone(1318, t + .09, .45, 'sine', .12); }
    };

    function apply(changed) {
      const all = !changed;
      const has = (...k) => all || k.some(x => changed.indexOf(x) >= 0);
      if (has('mode', 'sysMode', 'appMode')) applyMode();
      if (has('accent', 'accentBar', 'accentTitle')) applyAccent();
      if (has('trans', 'anim', 'night', 'nightStrength', 'brightness', 'colorFilter', 'textScale', 'saver')) applyFx();
      if (has('wall', 'wallFit')) applyWall();
      if (has('accentAuto') && prefs.accentAuto) applyWall();
      if (has('volume', 'muted')) applyVol();
    }
    sys.refreshWall = applyWall;
    sys.applyMode = applyMode;
    apply(null);
    ctx.on('resize', OSSim.u.debounce(() => { if (!/^#|^[a-z]:\\/i.test(prefs.wall)) applyWall(); }, 300));
  };
})();
