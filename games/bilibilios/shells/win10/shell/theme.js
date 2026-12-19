/* ===========================================================
   Win10 · 设置默认值 + 主题应用（深浅色、主题色、壁纸、亮度、夜间模式、颜色滤镜、指针、动画）
   NS.DEF_CFG；NS.mkTheme(sys) → { apply() }；NS.color 颜色工具
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { svgUrl } = OSSim.u;

  NS.DEF_CFG = {
    mode: 'custom', winDark: true, appDark: false, accent: '#0078d7', autoAccent: false, transparency: true, accentShell: false, accentTitle: false,
    wallType: 'pic', wall: 'hero', wallPath: null, wallColor: '#0063b1', wallFit: 'fill', slideSecs: 60,
    lockWall: 'hero', lockPath: null, lockOnLogin: true, lockShowStatus: true,
    brightness: 100, night: false, nightStrength: 48, nightSchedule: false,
    volume: 60, muted: false, sysSounds: true,
    wifi: true, wifiNet: 'BiliBiliOS-5G', bt: true, airplane: false, location: true, focus: 'off', hotspot: false,
    notifyOn: true, notifyLock: true, notifySound: true, toastSecs: 5, animations: true, scrollbars: true,
    filterOn: false, filter: 'gray', cursorSize: 1, cursorColor: 'white',
    screenOff: 10, sleep: 30, requireSignIn: true,
    snap: true, snapAssist: true, tbAllDesks: false, timelineOn: true, altTabAll: false,
    tbLocked: true, tbAutohide: false, tbSmall: false, tbCombine: 'always', tbTaskview: true, tbSearch: 'box', tbPeek: true,
    tray: { clock: true, volume: true, network: true, power: true, ime: true, action: true }, trayAll: false,
    startMostUsed: true, startRecent: true, startFull: false, startList: true, startSuggest: false,
    startFolders: { explorer: false, settings: true, docs: true, downloads: false, music: false, pics: true, videos: false, network: false, personal: false },
    autoTime: true, timeOffset: 0, tz: 480, autoTz: false, lunar: false, shortDate: 'YYYY/M/D', longDate: 'YYYY年M月D日', shortTime: 'H:mm', firstDay: 1,
    pcName: 'BILIBILIOS-PC', defImg: 'photos', defWeb: 'edge', defTxt: 'notepad',
    startup: { edge: false, clock: false, taskmgr: false },
    showExt: false, showHidden: false, navPane: true, checkboxes: false, previewPane: false, detailsPane: false, openThisPC: false,
    locApps: { weather: true, edge: true }, activity: true,
    deskIcons: { thispc: true, bin: true, user: false, network: false, control: true }, deskSize: 'medium', deskAuto: false, deskGrid: true, deskShow: true,
    ime: 'zh', updatesPaused: 0, lastCheck: 0, powerPlan: 'balanced', mouseSwap: false, wheelLines: 3
  };

  /* ---------- 颜色工具 ---------- */
  function hex2rgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hex(r) { return '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); }
  function lum(hex) { const [r, g, b] = hex2rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  NS.color = { hex2rgb, rgb2hex, mix, lum, light: hex => lum(hex) > 0.45 };

  /* Win10 设置里的 48 种主题色 */
  NS.ACCENTS = ['#ffb900', '#ff8c00', '#f7630c', '#ca5010', '#da3b01', '#ef6950', '#d13438', '#ff4343', '#e74856', '#e81123', '#ea005e', '#c30052',
    '#e3008c', '#bf0077', '#c239b3', '#9a0089', '#0078d7', '#0063b1', '#8e8cd8', '#6b69d6', '#8764b8', '#744da9', '#b146c2', '#881798',
    '#0099bc', '#2d7d9a', '#00b7c3', '#038387', '#00b294', '#018574', '#00cc6a', '#10893e', '#7a7574', '#5d5a58', '#68768a', '#515c6b',
    '#567c73', '#486860', '#498205', '#107c10', '#767676', '#4c4a48', '#69797e', '#4a5459', '#647c64', '#525e54', '#847545', '#7e735f'];

  /* 颜色滤镜（SVG 矩阵，近似 Win10 的色盲滤镜） */
  const MATS = {
    deut: '0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0',
    prot: '0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0',
    trit: '1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0'
  };
  function cursorSvg(size, color) {
    const s = 16 + (size - 1) * 4;
    const fill = color === 'black' ? '#000' : color === 'invert' ? '#fff' : color === 'white' ? '#fff' : color;
    const stroke = color === 'black' ? '#fff' : '#000';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + Math.round(s * 1.5) + '" viewBox="0 0 16 24"><path d="M1 1v19l5-5 3.5 7.5 2.6-1.2L8.6 14H15z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.1" stroke-linejoin="round"/></svg>';
    return 'url("' + svgUrl(svg) + '") 1 1, auto';
  }

  NS.mkTheme = function (sys) {
    const root = sys.root, store = sys.store;
    let slideT = null, wallTok = 0;
    /* set(patch, { live:true })：拖动滑块时用——只立即改亮度/夜间遮罩，发 'settings-live'；写存储合并到下一帧，
       'settings'/'theme' 广播（会重绘任务栏、操作中心、设置页并重排窗口）等松手（pointerup / change / keyup）再发，拖动中的滑块不会被重绘掉 */
    let live = null, saveRaf = 0;
    sys.cfg = () => Object.assign({}, NS.DEF_CFG, store.get('cfg', {}), live || {});
    sys.set = function (patch, o) {
      if (o && o.live) {
        live = Object.assign(live || {}, patch);
        if (!saveRaf) saveRaf = requestAnimationFrame(() => { saveRaf = 0; if (live) store.set('cfg', Object.assign({}, store.get('cfg', {}), live)); });
        applyLive(); sys.emit('settings-live', patch);
        return;
      }
      if (live) { patch = Object.assign({}, live, patch); live = null; if (saveRaf) { cancelAnimationFrame(saveRaf); saveRaf = 0; } }
      const cur = Object.assign({}, store.get('cfg', {}), patch);
      store.set('cfg', cur);
      sys.emit('settings', patch);
      apply(patch);
    };
    sys.commitLive = () => { if (live) sys.set({}); };
    let ptr = 0;     // 按住期间的 change（触屏模式按下就会补发一次）不提交，等松手
    sys.ctx.listen(document, 'pointerdown', () => { ptr++; }, true);
    ['pointerup', 'pointercancel', 'change', 'keyup'].forEach(t => sys.ctx.listen(document, t, () => {
      if (t === 'pointerup' || t === 'pointercancel') ptr = 0; else if (t === 'change' && ptr) return;
      if (live) setTimeout(sys.commitLive, 0);
    }, true));
    sys.ctx.listen(window, 'blur', () => sys.commitLive());
    function applyLive() {
      const c = sys.cfg(), b = Math.max(0, Math.min(100, c.brightness));
      sys.dimEl.style.opacity = String((100 - b) / 100 * 0.78);
      sys.nightEl.style.opacity = c.night ? String(0.12 + c.nightStrength / 100 * 0.45) : '0';
    }
    sys.shellDark = () => { const c = sys.cfg(); return c.mode === 'dark' || (c.mode === 'custom' && c.winDark); };
    sys.appDark = () => { const c = sys.cfg(); return c.mode === 'dark' || (c.mode === 'custom' && c.appDark); };
    sys.accent = () => { const c = sys.cfg(); if (c.autoAccent && c.wallType === 'pic' && !c.wallPath) return NS.walls.avgColor(c.wall); return c.accent; };
    sys.showExt = () => sys.cfg().showExt;

    function wallpaper(c) {
      const el = sys.wallEl, tok = ++wallTok;
      clearInterval(slideT); slideT = null;
      const pos = { fill: 'center / cover', fit: 'center / contain', stretch: 'center / 100% 100%', tile: 'left top / auto', center: 'center / auto', span: 'center / cover' }[c.wallFit] || 'center / cover';
      el.style.backgroundPosition = pos.split(' / ')[0]; el.style.backgroundSize = pos.split(' / ')[1];
      el.style.backgroundRepeat = c.wallFit === 'tile' ? 'repeat' : 'no-repeat';
      el.style.backgroundColor = c.wallType === 'color' ? c.wallColor : (c.wallFit === 'fit' || c.wallFit === 'center' ? c.wallColor : '#000');
      if (c.wallType === 'color') { el.style.backgroundImage = 'none'; sys.emit('wallpaper', null); return; }
      const [W, H] = NS.walls.size(sys.ctx.screen.w, sys.ctx.screen.h);
      const setUrl = u => { if (tok === wallTok && u) { el.style.backgroundImage = 'url("' + u + '")'; sys.emit('wallpaper', u); } };
      if (c.wallType === 'slide') {
        const ids = NS.walls.list.map(x => x.id); let i = Math.max(0, ids.indexOf(c.wall));
        NS.walls.url(ids[i], W, H).then(setUrl);
        slideT = setInterval(() => { i = (i + 1) % ids.length; NS.walls.url(ids[i], W, H).then(setUrl); }, Math.max(10, c.slideSecs) * 1000);
        return;
      }
      if (c.wallPath) { let src = ''; try { src = sys.fs.read(c.wallPath); } catch (e) {} if (src) { setUrl(src); return; } }
      NS.walls.url(c.wall, W, H).then(setUrl);
    }
    sys.lockWallUrl = function () {
      const c = sys.cfg();
      if (c.lockPath) { try { const s = sys.fs.read(c.lockPath); if (s) return Promise.resolve(s); } catch (e) {} }
      const [W, H] = NS.walls.size(sys.ctx.screen.w, sys.ctx.screen.h);
      return NS.walls.url(c.lockWall || 'hero', W, H);
    };

    function apply(patch) {
      const c = sys.cfg();
      const sd = sys.shellDark(), ad = sys.appDark(), acc = sys.accent();
      const M = NS.color.mix;
      root.classList.toggle('w10-sd', sd); root.classList.toggle('w10-sl', !sd);
      root.classList.toggle('w10-ad', ad); root.classList.toggle('w10-al', !ad);
      root.classList.toggle('w10-notrans', !c.transparency);
      root.classList.toggle('w10-accshell', !!c.accentShell);
      root.classList.toggle('w10-acctitle', !!c.accentTitle);
      root.classList.toggle('w10-noanim', !c.animations);
      root.classList.toggle('w10-small', !!c.tbSmall);
      const S = root.style;
      S.setProperty('--win10-acc', acc);
      S.setProperty('--win10-acc-l1', M(acc, '#ffffff', 0.25)); S.setProperty('--win10-acc-l2', M(acc, '#ffffff', 0.45)); S.setProperty('--win10-acc-l3', M(acc, '#ffffff', 0.65));
      S.setProperty('--win10-acc-d1', M(acc, '#000000', 0.2)); S.setProperty('--win10-acc-d2', M(acc, '#000000', 0.4)); S.setProperty('--win10-acc-d3', M(acc, '#000000', 0.6));
      S.setProperty('--win10-acc-fg', NS.color.light(acc) ? '#000' : '#fff');
      const rgb = NS.color.hex2rgb(M(acc, '#000000', 0.45));
      S.setProperty('--win10-acc-shell', 'rgba(' + rgb.join(',') + ',' + (c.transparency ? 0.84 : 1) + ')');
      // 亮度 / 夜间模式
      const b = Math.max(0, Math.min(100, c.brightness));
      sys.dimEl.style.opacity = String((100 - b) / 100 * 0.78);
      sys.nightEl.style.opacity = c.night ? String(0.12 + c.nightStrength / 100 * 0.45) : '0';
      // 颜色滤镜
      let flt = '';
      if (c.filterOn) flt = { gray: 'grayscale(1)', invert: 'invert(1) hue-rotate(180deg)', grayinv: 'grayscale(1) invert(1)', deut: 'url(#win10-f-deut)', prot: 'url(#win10-f-prot)', trit: 'url(#win10-f-trit)' }[c.filter] || '';
      sys.screenEl.style.filter = flt;
      // 指针
      root.style.cursor = (c.cursorSize > 1 || c.cursorColor !== 'white') ? cursorSvg(c.cursorSize, c.cursorColor) : '';
      root.classList.toggle('w10-bigcursor', c.cursorSize > 1 || c.cursorColor !== 'white');
      if (!patch || ['wall', 'wallType', 'wallPath', 'wallColor', 'wallFit', 'slideSecs'].some(k => k in patch)) wallpaper(c);
      sys.emit('theme', c);
    }
    sys.cursorCss = () => root.style.cursor;
    const defs = '<svg width="0" height="0" style="position:absolute"><defs>' + Object.keys(MATS).map(k => '<filter id="win10-f-' + k + '"><feColorMatrix type="matrix" values="' + MATS[k] + '"/></filter>').join('') + '</defs></svg>';
    root.insertAdjacentHTML('beforeend', defs);
    sys.ctx.cleanup(() => clearInterval(slideT));
    return { apply };
  };
})();
