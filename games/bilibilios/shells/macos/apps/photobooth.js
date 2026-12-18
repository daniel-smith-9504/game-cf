/* ===========================================================
   macOS 应用 · Photo Booth（取景框 + 18 种效果 + 单张/四连拍 + 缩略图条）
   摄像头：getUserMedia；拿不到（无设备/拒绝/不支持）就用自绘的"虚拟摄像头"动画画面
   效果：canvas 像素处理（颜色类逐像素、变形类预计算映射表）；倒计时提示音和快门声用 WebAudio 合成
   照片：PNG data URL 存进 ~/Pictures/Photo Booth 图库/，访达里可见；删除 = 移到废纸篓（可撤销）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp } = OSSim.u;
  const LIB = '/Users/user/Pictures/Photo Booth 图库';

  /* ---------------- 效果表（两页，每页 3×3，中间是"普通"） ---------------- */
  const PAGES = [
    [['sepia', '棕褐色调'], ['bw', '黑白'], ['pop', '波普艺术'], ['comic', '漫画'], ['none', '普通'], ['pencil', '彩色铅笔'], ['thermal', '热感相机'], ['xray', 'X 光'], ['glow', '发光']],
    [['bulge', '凸起'], ['dent', '凹陷'], ['twirl', '旋转'], ['squeeze', '挤压'], ['none', '普通'], ['mirror', '镜像'], ['tunnel', '光隧道'], ['fisheye', '鱼眼'], ['stretch', '伸展']]
  ];
  const FXNAME = {}; PAGES.forEach(p => p.forEach(([k, n]) => { FXNAME[k] = n; }));
  const GEO = ['bulge', 'dent', 'twirl', 'squeeze', 'mirror', 'tunnel', 'fisheye', 'stretch', 'pop'];

  /* 热感相机色表 */
  const THERMAL = (function () {
    const stops = [[0, [8, 0, 46]], [.22, [48, 0, 150]], [.42, [170, 0, 160]], [.6, [240, 40, 50]], [.78, [255, 170, 0]], [.92, [255, 240, 80]], [1, [255, 255, 235]]];
    const lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      const a = stops[k], b = stops[k + 1], f = (t - a[0]) / (b[0] - a[0]);
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(a[1][c] + (b[1][c] - a[1][c]) * f);
    }
    return lut;
  })();
  const POP = [[[255, 45, 138], [255, 230, 0]], [[0, 194, 255], [255, 90, 0]], [[124, 230, 0], [138, 43, 226]], [[255, 153, 0], [0, 51, 204]]];

  /* 变形映射表：每个目标像素取哪个源像素（-1 = 黑色） */
  const mapCache = new Map();
  function geoMap(type, w, h) {
    const key = type + ':' + w + 'x' + h;
    if (mapCache.has(key)) return mapCache.get(key);
    const m = new Int32Array(w * h), cx = (w - 1) / 2, cy = (h - 1) / 2, R = Math.min(w, h) / 2;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const u = (x - cx) / R, v = (y - cy) / R, r = Math.sqrt(u * u + v * v);
        let su = u, sv = v;
        if (type === 'bulge') { if (r < 1) { const k = .35 + .65 * r; su = u * k; sv = v * k; } }
        else if (type === 'dent') { if (r < 1) { const k = 1.8 - .8 * r; su = u * k; sv = v * k; } }
        else if (type === 'twirl') { if (r < 1) { const a = Math.atan2(v, u) + Math.pow(1 - r, 2) * 3.4; su = r * Math.cos(a); sv = r * Math.sin(a); } }
        else if (type === 'squeeze') { const U = (x - cx) / (w / 2); su = Math.sign(U) * Math.pow(Math.abs(U), .55) * (w / 2) / R; }
        else if (type === 'stretch') { const V = (y - cy) / (h / 2); sv = Math.sign(V) * Math.pow(Math.abs(V), 1.7) * (h / 2) / R; }
        else if (type === 'mirror') { if (x > cx) su = -u; }
        else if (type === 'tunnel') { if (r > .6) { su = u / r * .6; sv = v / r * .6; } }
        else if (type === 'fisheye') { if (r > 1) { m[i] = -1; continue; } const k = .7 + .75 * r; su = u * k; sv = v * k; }
        else if (type === 'pop') {
          const qx = x < w / 2 ? 0 : 1, qy = y < h / 2 ? 0 : 1;
          const sx = clamp(Math.round((x - qx * w / 2) * 2), 0, w - 1), sy = clamp(Math.round((y - qy * h / 2) * 2), 0, h - 1);
          m[i] = sy * w + sx; continue;
        }
        const sx = clamp(Math.round(cx + su * R), 0, w - 1), sy = clamp(Math.round(cy + sv * R), 0, h - 1);
        m[i] = sy * w + sx;
      }
    }
    if (mapCache.size > 40) mapCache.delete(mapCache.keys().next().value);
    mapCache.set(key, m);
    return m;
  }

  /* 灰度 + Sobel 边缘 */
  function grayOf(d, n) { const g = new Uint8ClampedArray(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114; return g; }
  function edgesOf(g, w, h) {
    const e = new Uint8ClampedArray(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
      const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
      e[i] = Math.sqrt(gx * gx + gy * gy) * .5;
    }
    return e;
  }

  /* 把 src（画布/视频）按效果画到 ctx（w×h）上 */
  let glowCv = null;
  function renderFx(fx, ctx, src, w, h) {
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(src, 0, 0, w, h);
    if (fx === 'none') return;
    if (fx === 'glow') {
      if (!glowCv) glowCv = document.createElement('canvas');
      const sw = Math.max(8, w >> 4), sh = Math.max(6, h >> 4);
      glowCv.width = sw; glowCv.height = sh;
      glowCv.getContext('2d').drawImage(src, 0, 0, sw, sh);
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .75; ctx.drawImage(glowCv, 0, 0, w, h);
      ctx.globalAlpha = .35; ctx.drawImage(glowCv, -w * .03, -h * .03, w * 1.06, h * 1.06);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      return;
    }
    const img = ctx.getImageData(0, 0, w, h), n = w * h, d = img.data;
    if (GEO.includes(fx)) {
      const m = geoMap(fx, w, h), out = new ImageData(w, h);
      const s32 = new Uint32Array(d.buffer), d32 = new Uint32Array(out.data.buffer);
      for (let i = 0; i < n; i++) { const k = m[i]; d32[i] = k < 0 ? 0xff000000 : s32[k]; }
      if (fx === 'pop') popColor(out.data, w, h);
      ctx.putImageData(out, 0, 0);
      if (fx === 'tunnel' || fx === 'fisheye') vignette(ctx, w, h, fx === 'fisheye');
      return;
    }
    if (fx === 'sepia') {
      for (let j = 0; j < n * 4; j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2]; d[j] = r * .393 + g * .769 + b * .189; d[j + 1] = r * .349 + g * .686 + b * .168; d[j + 2] = r * .272 + g * .534 + b * .131; }
    } else if (fx === 'bw') {
      for (let j = 0; j < n * 4; j += 4) { const g = (d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114 - 128) * 1.18 + 128; d[j] = d[j + 1] = d[j + 2] = g; }
    } else if (fx === 'thermal') {
      for (let j = 0; j < n * 4; j += 4) { const k = ((d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114) | 0) * 3; d[j] = THERMAL[k]; d[j + 1] = THERMAL[k + 1]; d[j + 2] = THERMAL[k + 2]; }
    } else if (fx === 'xray') {
      for (let j = 0; j < n * 4; j += 4) { const g = 255 - (d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114); const c = clamp((g - 128) * 1.3 + 128, 0, 255); d[j] = c * .78; d[j + 1] = c * .9; d[j + 2] = Math.min(255, c * 1.05 + 10); }
    } else if (fx === 'comic') {
      const g = grayOf(d, n), e = edgesOf(g, w, h), dot = Math.max(2, Math.round(w / 160));
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const j = i * 4, v = g[i];
        let c;
        if (e[i] > 70) c = 20;
        else if (v > 150) c = 250;
        else if (v > 85) c = ((x % (dot * 2)) < dot && (y % (dot * 2)) < dot) ? 70 : 245;
        else c = 38;
        d[j] = c; d[j + 1] = c * .99; d[j + 2] = c * .93;
      }
    } else if (fx === 'pencil') {
      const g = grayOf(d, n), e = edgesOf(g, w, h);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const j = i * 4, s = Math.min(1, e[i] / 120), hatch = g[i] < 110 && ((x + y) % 7 === 0 || (g[i] < 60 && (x - y + 7000) % 7 === 0)) ? .45 : 0;
        const k = Math.min(1, s + hatch);
        d[j] = 252 - (252 - d[j] * .85) * k; d[j + 1] = 250 - (250 - d[j + 1] * .85) * k; d[j + 2] = 244 - (244 - d[j + 2] * .85) * k;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function popColor(d, w, h) {
    for (let y = 0, i = 0; y < h; y++) {
      const qy = y < h / 2 ? 0 : 2;
      for (let x = 0; x < w; x++, i++) {
        const j = i * 4, P = POP[qy + (x < w / 2 ? 0 : 1)], g = d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114;
        const c = g < 80 ? [P[0][0] * .3, P[0][1] * .3, P[0][2] * .3] : g < 160 ? P[0] : P[1];
        d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2];
      }
    }
  }
  function vignette(ctx, w, h, hard) {
    const R = Math.min(w, h) / 2, g = ctx.createRadialGradient(w / 2, h / 2, R * (hard ? .92 : .6), w / 2, h / 2, R * (hard ? 1.01 : 1.5));
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, hard ? 'rgba(0,0,0,.9)' : 'rgba(0,0,0,.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  /* ---------------- 虚拟摄像头：自绘的小房间 + 一个会动的人（原创形象） ---------------- */
  function drawScene(c, W, H, t) {
    c.save(); c.scale(W / 640, H / 480);
    const w = 640, h = 480;
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e8dcc9'); g.addColorStop(1, '#c9b596');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createRadialGradient(80, 60, 10, 80, 60, 300); g.addColorStop(0, 'rgba(255,236,190,.75)'); g.addColorStop(1, 'rgba(255,236,190,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // 窗户：天空 + 飘动的云 + 远山
    const wx = 410, wy = 40, ww = 190, wh = 170;
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#6fb2ec'); g.addColorStop(1, '#cfe8fb'); c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = 'rgba(255,255,255,.92)';
    [[0, 70, 1], [120, 115, .8], [230, 60, .6]].forEach(([o, y, s]) => {
      const x = wx - 60 + ((o + t * 9 * s) % (ww + 120));
      c.beginPath(); c.ellipse(x, wy + y, 34 * s + 10, 12 * s + 4, 0, 0, 7); c.ellipse(x + 20 * s, wy + y - 9 * s, 22 * s + 6, 13 * s + 4, 0, 0, 7); c.fill();
    });
    c.fillStyle = '#7fa36a'; c.beginPath(); c.moveTo(wx, wy + wh); c.quadraticCurveTo(wx + 60, wy + wh - 40, wx + 120, wy + wh - 18); c.quadraticCurveTo(wx + 160, wy + wh - 34, wx + ww, wy + wh - 22); c.lineTo(wx + ww, wy + wh); c.fill();
    c.restore();
    c.strokeStyle = '#f7f3ec'; c.lineWidth = 10; c.strokeRect(wx, wy, ww, wh);
    c.lineWidth = 6; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
    // 书架
    c.fillStyle = '#8a6a4a'; c.fillRect(20, 250, 150, 8); c.fillRect(20, 160, 150, 8);
    [['#c0504d', 18, 62], ['#4f81bd', 14, 58], ['#9bbb59', 20, 66], ['#f2c14e', 12, 54], ['#8064a2', 16, 60], ['#e07b39', 22, 70]].forEach(([col, bw, bh], i) => {
      c.fillStyle = col; c.fillRect(28 + i * 23, 250 - bh, bw, bh); c.fillRect(30 + ((i * 37) % 120), 160 - bh * .8, bw * .8, bh * .8);
    });
    // 盆栽
    c.fillStyle = '#c26a3d'; c.beginPath(); c.moveTo(540, 480); c.lineTo(548, 410); c.lineTo(612, 410); c.lineTo(620, 480); c.fill();
    c.fillStyle = '#4c8a3f';
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .38 + Math.sin(t * .8 + i) * .04; c.beginPath(); c.ellipse(580 + Math.cos(a) * 34, 405 + Math.sin(a) * 34, 26, 9, a, 0, 7); c.fill(); }
    // 人：呼吸起伏、头部轻摆、眨眼、微笑
    const sway = Math.sin(t * .9) * 7, tilt = Math.sin(t * .6) * .06, br = Math.sin(t * 1.6) * 2;
    c.save(); c.translate(320 + sway * .4, 0);
    c.fillStyle = '#3d6fb6'; c.beginPath(); c.moveTo(-150, 480); c.bezierCurveTo(-150, 380 - br, -100, 352 - br, -40, 345 - br); c.lineTo(40, 345 - br); c.bezierCurveTo(100, 352 - br, 150, 380 - br, 150, 480); c.fill();
    c.fillStyle = '#2f5a98'; c.beginPath(); c.moveTo(-42, 345 - br); c.quadraticCurveTo(0, 392, 42, 345 - br); c.fill();
    c.fillStyle = '#ecbf9a'; c.fillRect(-24, 290, 48, 64);
    c.translate(sway * .6, 250); c.rotate(tilt);
    c.fillStyle = '#3b2a20'; c.beginPath(); c.ellipse(0, -8, 82, 92, 0, 0, 7); c.fill();
    c.fillStyle = '#f2c9a5'; c.beginPath(); c.ellipse(0, 6, 70, 84, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-70, 14, 12, 18, 0, 0, 7); c.ellipse(70, 14, 12, 18, 0, 0, 7); c.fill();
    c.fillStyle = '#3b2a20'; c.beginPath(); c.moveTo(-80, -10); c.quadraticCurveTo(-60, -95, 10, -88); c.quadraticCurveTo(70, -86, 82, -12); c.quadraticCurveTo(40, -58, -18, -52); c.quadraticCurveTo(-55, -48, -80, -10); c.fill();
    c.strokeStyle = '#3b2a20'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-42, -16); c.quadraticCurveTo(-28, -24, -14, -17); c.moveTo(14, -17); c.quadraticCurveTo(28, -24, 42, -16); c.stroke();
    if ((t % 4.3) < .13) { c.lineWidth = 3; c.beginPath(); c.moveTo(-38, 4); c.lineTo(-18, 4); c.moveTo(18, 4); c.lineTo(38, 4); c.stroke(); }
    else {
      c.fillStyle = '#2a1d15'; c.beginPath(); c.ellipse(-28, 4, 8, 10, 0, 0, 7); c.ellipse(28, 4, 8, 10, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-25, 0, 2.6, 0, 7); c.arc(31, 0, 2.6, 0, 7); c.fill();
    }
    c.fillStyle = 'rgba(232,120,110,.35)'; c.beginPath(); c.ellipse(-44, 30, 13, 8, 0, 0, 7); c.ellipse(44, 30, 13, 8, 0, 0, 7); c.fill();
    c.strokeStyle = '#c99474'; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 8); c.quadraticCurveTo(8, 26, -4, 30); c.stroke();
    c.strokeStyle = '#a5503f'; c.lineWidth = 4; c.beginPath(); c.moveTo(-20, 48); c.quadraticCurveTo(0, 58 + Math.sin(t * .5) * 4, 20, 48); c.stroke();
    c.restore();
    // 暗角 + 噪点，像真摄像头
    g = c.createRadialGradient(w / 2, h / 2, 180, w / 2, h / 2, 430); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 0; i < 160; i++) c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    c.restore();
  }

  /* ---------------- 合成音效 ---------------- */
  let actx = null;
  function audio() {
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (e) { return null; }
  }
  function beep(vol, hi) {
    const a = audio(); if (!a || vol <= 0) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = 'sine'; o.frequency.value = hi ? 1320 : 990;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .16);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + .18);
  }
  function shutterSound(vol) {
    const a = audio(); if (!a || vol <= 0) return;
    const len = Math.floor(a.sampleRate * .09), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    [0, .085].forEach((dt, k) => {
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + dt;
      s.buffer = buf; f.type = 'bandpass'; f.frequency.value = k ? 2600 : 3800; f.Q.value = .9;
      g.gain.value = (k ? .55 : .8) * vol;
      s.connect(f).connect(g).connect(a.destination); s.start(t);
    });
  }

  /* ---------------- 小图标 ---------------- */
  const IC = {
    single: '<svg width="20" height="14" viewBox="0 0 20 14"><rect x="1" y="1" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    four: '<svg width="20" height="14" viewBox="0 0 20 14"><g fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1" y="1" width="8" height="5.4" rx="1"/><rect x="11" y="1" width="8" height="5.4" rx="1"/><rect x="1" y="7.6" width="8" height="5.4" rx="1"/><rect x="11" y="7.6" width="8" height="5.4" rx="1"/></g></svg>',
    x: '<svg width="8" height="8" viewBox="0 0 8 8"><path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };
  const isImg = s => !s.isDir && (/^image\//.test(s.mime || '') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(s.ext));

  NS.defineApp({
    id: 'photobooth', name: 'Photo Booth', icon: 'photo-booth', bundle: 'Photo Booth.app', procName: 'Photo Booth', keywords: 'photo booth 拍照 自拍 摄像头 相机 照相 pz',
    titlebar: 'plain', w: 800, h: 690, minW: 560, minH: 470, single: true, cls: 'pb-win',
    about: { version: '13.1', build: '1086' },
    menus(api, S) {
      const P = api.pb, has = !!(P && api.win), sel = has ? P.sel : null;
      const fxItem = has && P.grid;
      return [
        { title: '文件', items: [
          { label: '拍照', key: '⌘T', disabled: !has || P.busy, action: () => P.shoot(true) },
          { label: '导出…', key: '⇧⌘E', disabled: !sel, action: () => P.exportPhoto(sel) }, '-',
          { label: '在访达中显示照片图库', action: () => { if (!S.fs.exists(LIB)) S.fs.mkdir(LIB, { parents: true }); S.openWindow('finder', { path: LIB }); S.setActiveApp('finder'); } }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        { title: '编辑', items: [
          { label: has && P.undo ? '撤销删除照片' : '撤销', key: '⌘Z', disabled: !has || !P.undo, action: () => P.undoDelete() }, '-',
          { label: '拷贝', key: '⌘C', disabled: !sel, action: () => P.copy(sel) },
          { label: '删除', disabled: !sel, action: () => P.del(sel) }, '-',
          { label: '翻转照片', disabled: !sel, action: () => P.flip(sel) },
          { label: '全部删除…', disabled: !has || !P.list().length, action: () => P.delAll() }] },
        { title: '显示', items: [
          { label: '显示效果', key: '⌥⌘E', checked: fxItem, disabled: !has, action: () => P.toggleGrid() },
          { label: '下一页效果', key: '⌘]', disabled: !fxItem, action: () => P.page(1) },
          { label: '上一页效果', key: '⌘[', disabled: !fxItem, action: () => P.page(-1) },
          { label: '重置效果', disabled: !has || P.fx === 'none', action: () => P.setFx('none') }, '-',
          { label: '显示照片预览', checked: has && P.tray, disabled: !has, action: () => P.toggleTray() },
          { label: '返回相机', key: '⌥⌘C', disabled: !sel, action: () => P.view(null) }] },
        { title: '相机', items: (has ? P.cams() : [{ label: 'BiliBiliOS 虚拟摄像头', checked: true }]).concat(['-',
          { label: '镜像', checked: has && P.mirror, disabled: !has, action: () => P.setOpt('mirror', !P.mirror) },
          { label: '启用 3 秒倒计时', checked: has && P.countdown, disabled: !has, action: () => P.setOpt('countdown', !P.countdown) },
          { label: '启用屏幕闪光', checked: has && P.flash, disabled: !has, action: () => P.setOpt('flash', !P.flash) }, '-',
          { label: '拍摄单张照片', key: '⌘1', checked: has && P.mode === 'single', disabled: !has, action: () => P.setMode('single') },
          { label: '拍摄四连拍', key: '⌘2', checked: has && P.mode === 'four', disabled: !has, action: () => P.setMode('four') }]) }
      ];
    },
    render(body, api) {
      const S = api.shell, fs = S.fs, store = api.store;
      const P = api.pb = { fx: store.get('fx', 'none'), mode: store.get('mode', 'single'), mirror: store.get('mirror', true), countdown: store.get('countdown', true),
        flash: store.get('flash', true), tray: store.get('tray', true), grid: false, pg: 0, sel: null, busy: false, cam: 'virtual', devices: [], devId: null, undo: null };
      PAGES.forEach((p, i) => { if (P.fx !== 'none' && p.some(e => e[0] === P.fx)) P.pg = i; });
      if (!fs.exists(LIB)) fs.mkdir(LIB, { parents: true });
      body.innerHTML = '<div class="pb"><div class="pb-stage"><canvas class="pb-view" width="640" height="480"></canvas><img class="pb-photo" alt=""><div class="pb-grid"></div>' +
        '<div class="pb-pager"><button data-pg="-1">' + NS.symSvg('nav-back', 12) + '</button><i data-pi="0"></i><i data-pi="1"></i><button data-pg="1">' + NS.symSvg('nav-fwd', 12) + '</button></div></div>' +
        '<div class="pb-bar"><div class="pb-left"><div class="pb-modes"><button data-mode="four" title="拍摄四连拍">' + IC.four + '</button><button data-mode="single" title="拍摄单张照片">' + IC.single + '</button></div></div>' +
        '<div class="pb-center"><button class="pb-shoot" title="拍照">' + S.A.glyph('camera', { size: 22 }) + '</button>' +
        '<div class="pb-cd"><b>3</b><b>2</b><b>1</b><b class="pb-cd-c">' + S.A.glyph('camera', { size: 13 }) + '</b></div></div>' +
        '<div class="pb-right"><button class="mx-btn pb-sharebtn" title="共享">' + NS.symSvg('share', 14) + '</button><button class="mx-btn pb-fxbtn">效果</button></div></div>' +
        '<div class="pb-tray"><div class="pb-strip"></div></div></div>';
      const $ = s => body.querySelector(s);
      const root = $('.pb'), stage = $('.pb-stage'), view = $('.pb-view'), photo = $('.pb-photo'), grid = $('.pb-grid'), strip = $('.pb-strip'), cd = $('.pb-cd');
      const vctx = view.getContext('2d', { willReadFrequently: true });
      const src = document.createElement('canvas');
      let video = null, stream = null, disposed = false;
      const vol = () => S.settings.soundEffects === false ? 0 : (S.settings.volume == null ? .5 : S.settings.volume);
      const wait = ms => new Promise(r => api.timeout(r, ms));

      /* ---------- 摄像头 ---------- */
      function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video = null; P.cam = 'virtual'; }
      async function listDevices() {
        try { P.devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId); } catch (e) { P.devices = []; }
        api.refreshMenus();
      }
      async function startCam(id) {
        stopCam();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
        try {
          const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id } } : { width: { ideal: 1280 }, height: { ideal: 720 } } });
          if (disposed) { s.getTracks().forEach(t => t.stop()); return; }
          stream = s; video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = s;
          try { await video.play(); } catch (e) {}
          const tr = s.getVideoTracks()[0];
          P.cam = 'real'; P.devId = tr && tr.getSettings ? tr.getSettings().deviceId : id;
          store.set('virtual', false);
          listDevices();
        } catch (e) { stopCam(); api.refreshMenus(); }
      }
      P.cams = function () {
        const real = P.devices.map((d, i) => ({ label: d.label || (i ? '摄像头 ' + (i + 1) : 'FaceTime 高清摄像头'), checked: P.cam === 'real' && P.devId === d.deviceId, action: () => startCam(d.deviceId) }));
        if (!real.length && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) real.push({ label: '系统摄像头', checked: false, action: () => startCam(null) });
        return real.concat([{ label: 'BiliBiliOS 虚拟摄像头', checked: P.cam === 'virtual', action: () => { stopCam(); store.set('virtual', true); api.refreshMenus(); } }]);
      };
      api.cleanup(() => { disposed = true; stopCam(); });

      /* ---------- 画面 ---------- */
      function dims() { return P.cam === 'real' && video && video.videoWidth ? [640, Math.round(640 * video.videoHeight / video.videoWidth)] : [640, 480]; }
      function frame(t) {
        const [w, h] = dims();
        if (src.width !== w || src.height !== h) { src.width = w; src.height = h; }
        const c = src.getContext('2d');
        c.save();
        if (P.mirror) { c.translate(w, 0); c.scale(-1, 1); }
        if (P.cam === 'real' && video && video.readyState >= 2) c.drawImage(video, 0, 0, w, h); else drawScene(c, w, h, t);
        c.restore();
        return [w, h];
      }
      function paintMain(t) {
        const [w, h] = frame(t);
        if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
        renderFx(P.fx, vctx, src, w, h);
      }
      function paintGrid(t) {
        const [w, h] = frame(t), cw = w >> 2, ch = h >> 2;
        grid.querySelectorAll('canvas').forEach(cv => {
          if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
          renderFx(cv.dataset.fx, cv.getContext('2d', { willReadFrequently: true }), src, cw, ch);
        });
      }
      let raf = 0, last = 0;
      const t0 = performance.now();
      function loop(now) {
        raf = requestAnimationFrame(loop);
        if (now - last < (P.grid ? 50 : 33)) return;
        last = now;
        if (P.sel || document.hidden || api.win.state === 'min') return;
        const t = (now - t0) / 1000;
        if (P.grid) paintGrid(t); else paintMain(t);
      }
      raf = requestAnimationFrame(loop);
      api.cleanup(() => cancelAnimationFrame(raf));

      /* ---------- 界面状态 ---------- */
      function paintGridCells() {
        grid.innerHTML = PAGES[P.pg].map(([k, n]) => '<div class="pb-cell' + (k === P.fx ? ' pb-on' : '') + '" data-fx="' + k + '"><canvas data-fx="' + k + '"></canvas><span>' + esc(n) + '</span></div>').join('');
        body.querySelectorAll('.pb-pager i').forEach(i => i.classList.toggle('pb-on', +i.dataset.pi === P.pg));
      }
      function paintUi() {
        root.classList.toggle('pb-gridon', P.grid);
        root.classList.toggle('pb-viewing', !!P.sel);
        root.classList.toggle('pb-busy', P.busy);
        root.classList.toggle('pb-notray', !P.tray);
        body.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('pb-on', b.dataset.mode === P.mode));
        $('.pb-fxbtn').classList.toggle('pb-on', P.grid);
        $('.pb-shoot').title = P.sel ? '返回相机' : '拍照';
        $('.pb-shoot').innerHTML = S.A.glyph('camera', { size: 22 });
        strip.querySelectorAll('.pb-th').forEach(x => x.classList.toggle('pb-on', x.dataset.p === P.sel));
        api.refreshMenus();
      }
      P.toggleGrid = function (on) {
        P.grid = on == null ? !P.grid : on;
        if (P.grid) { P.sel = null; paintGridCells(); }
        paintUi();
      };
      P.page = function (d) { P.pg = (P.pg + d + PAGES.length) % PAGES.length; paintGridCells(); };
      P.setFx = function (fx) { P.fx = fx; store.set('fx', fx); P.grid = false; paintUi(); };
      P.setOpt = function (k, v) { P[k] = v; store.set(k, v); paintUi(); };
      P.setMode = function (m) { P.mode = m; store.set('mode', m); paintUi(); };
      P.toggleTray = function () { P.setOpt('tray', !P.tray); };
      P.view = function (p) {
        P.sel = p && fs.exists(p) ? p : null;
        if (P.sel) { P.grid = false; const d = fs.read(P.sel); photo.src = /^data:/.test(d) ? d : OSSim.u.svgUrl(d); }
        else photo.removeAttribute('src');
        paintUi();
        const th = P.sel && strip.querySelector('.pb-th.pb-on');
        if (th) th.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      };

      /* ---------- 照片图库 ---------- */
      P.list = function () {
        let l = [];
        try { l = fs.list(LIB).filter(isImg); } catch (e) {}
        return l.sort((a, b) => (a.ctime || a.mtime) - (b.ctime || b.mtime) || a.name.localeCompare(b.name, 'zh'));
      };
      const imgSrc = p => { const d = fs.read(p); return /^data:/.test(d) ? d : OSSim.u.svgUrl(d); };
      let shownKey = '', fresh = null;
      function paintTray() {
        const l = P.list(), key = l.map(s => s.path + s.mtime).join('|');
        if (P.sel && !fs.exists(P.sel)) P.view(null);
        if (key === shownKey) return;
        shownKey = key;
        strip.innerHTML = l.map(s => '<div class="pb-th' + (s.path === P.sel ? ' pb-on' : '') + (s.path === fresh ? ' pb-new' : '') + '" data-p="' + esc(s.path) + '" title="' + esc(s.name) + '"><img src="' + imgSrc(s.path) + '" alt="" draggable="false"><button class="pb-th-x" title="删除">' + IC.x + '</button></div>').join('');
        if (fresh) { strip.parentNode.scrollLeft = strip.scrollWidth; fresh = null; }
        api.refreshMenus();
      }
      const offFs = fs.on('change', ev => { if ((ev.path || '').indexOf(LIB) === 0 || (ev.path2 || '').indexOf(LIB) === 0) paintTray(); });
      api.cleanup(offFs);
      function nextName(four) {
        const base = four ? '四连拍 ' : '照片 ', re = new RegExp('^' + base + '(\\d+)\\.[a-z]+$', 'i');
        let n = store.get(four ? 'n4' : 'n1', 0);
        P.list().forEach(s => { const m = re.exec(s.name); if (m) n = Math.max(n, +m[1]); });
        store.set(four ? 'n4' : 'n1', n + 1);
        return fs.uniqueName(LIB, base + (n + 1), '.png');
      }

      /* ---------- 拍照 ---------- */
      /* 倒计时灯：i = 3/2/1 依次点亮"3""2""1"，0 = 连同相机图标全亮，-1 = 熄灭 */
      function setCd(i) { cd.querySelectorAll('b').forEach((b, k) => b.classList.toggle('pb-lit', i === 0 || (i > 0 && k < 3 && k <= 3 - i))); }
      function flashFx() {
        const el = document.createElement('div');
        el.className = P.flash ? 'pb-flashfx' : 'pb-blink';
        (P.flash ? S.el.pop : stage).appendChild(el);
        setTimeout(() => el.remove(), 600);
      }
      function grab() {
        paintMain((performance.now() - t0) / 1000);
        const c = document.createElement('canvas'); c.width = view.width; c.height = view.height;
        c.getContext('2d').drawImage(view, 0, 0);
        return c;
      }
      /* force = 菜单 ⌘T：查看照片时也直接回到相机并拍照；红色按钮在查看照片时只是"返回相机" */
      P.shoot = async function (force) {
        if (P.busy) return;
        if (P.sel) { P.view(null); if (!force) return; }
        P.grid = false; P.busy = true; paintUi();
        const four = P.mode === 'four', v = vol();
        if (P.countdown) { for (let i = 3; i >= 1; i--) { setCd(i); beep(v, false); await wait(850); } }
        setCd(0);
        const frames = [];
        for (let k = 0; k < (four ? 4 : 1); k++) {
          if (k) await wait(700);
          flashFx(); shutterSound(v);
          frames.push(grab());
        }
        await wait(260);
        let out = frames[0];
        if (four) {
          const w = out.width, h = out.height;
          out = document.createElement('canvas'); out.width = w; out.height = h;
          const c = out.getContext('2d');
          c.fillStyle = '#111'; c.fillRect(0, 0, w, h);
          frames.forEach((f, k) => c.drawImage(f, (k % 2) * (w / 2 + 1), (k >> 1) * (h / 2 + 1), w / 2 - 1, h / 2 - 1));
        }
        const name = nextName(four);
        fresh = LIB + '/' + name;
        fs.write(LIB + '/' + name, out.toDataURL('image/png'), { mime: 'image/png', parents: true });
        setCd(-1); P.busy = false; paintTray(); paintUi();
      };

      /* ---------- 删除 / 撤销 / 拷贝 / 翻转 / 导出 ---------- */
      P.del = function (p) {
        if (!p || !fs.exists(p)) return;
        const l = P.list(), i = l.findIndex(s => s.path === p), viewing = P.sel === p;
        S.files.trash([p]);
        P.undo = p;
        if (viewing) { const nx = l[i + 1] || l[i - 1]; P.view(nx && nx.path !== p ? nx.path : null); }
        paintTray(); paintUi();
      };
      P.delAll = async function () {
        const l = P.list(); if (!l.length) return;
        const r = await api.alert({ title: '要将全部 ' + l.length + ' 张照片移到废纸篓吗？', message: '你可以在废纸篓中找回这些照片。', buttons: [{ label: '移到废纸篓', primary: true, danger: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        S.files.trash(l.map(s => s.path)); P.undo = null; P.view(null); paintTray();
      };
      P.undoDelete = function () {
        if (!P.undo) return;
        let hit = null;
        try { hit = fs.list(S.trashDir, null, { hidden: true }).find(s => S.files.trashOrigin(s.path) === P.undo); } catch (e) {}
        P.undo = null;
        if (hit) { const dst = S.files.restore(hit.path); paintTray(); if (dst) P.view(dst); } else paintUi();
      };
      P.copy = function (p) { if (!p) return; S.files.copy([p]); };
      function loadImg(p) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = imgSrc(p); }); }
      P.flip = async function (p) {
        if (!p) return;
        const im = await loadImg(p).catch(() => null); if (!im) return;
        const c = document.createElement('canvas'); c.width = im.naturalWidth || 640; c.height = im.naturalHeight || 480;
        const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(im, 0, 0, c.width, c.height);
        const jpg = /\.jpe?g$/i.test(p);
        fs.write(p, c.toDataURL(jpg ? 'image/jpeg' : 'image/png', .92), { mime: jpg ? 'image/jpeg' : 'image/png' });
        if (P.sel === p) P.view(p);
      };
      P.exportPhoto = function (p) {
        const st = p && fs.stat(p); if (!st) return;
        const dirs = [['/Users/user/Desktop', '桌面'], ['/Users/user/Documents', '文稿'], ['/Users/user/Downloads', '下载'], ['/Users/user/Pictures', '图片']];
        const base = st.name.replace(/\.[^.]+$/, '');
        const sh = api.sheet('<div class="mx-sheet-pad pb-exp"><div class="pb-exp-h">导出“' + esc(st.name) + '”</div>' +
          '<div class="pb-exp-row"><label>存储为：</label><input class="mx-field" value="' + esc(base) + '"></div>' +
          '<div class="pb-exp-row"><label>位置：</label>' + NS.ui.popupHtml(dirs.map(([v, l]) => ({ v, label: l })), store.get('expDir', '/Users/user/Desktop'), 'data-k="dir"') + '</div>' +
          '<div class="pb-exp-row"><label>格式：</label>' + NS.ui.popupHtml([{ v: 'png', label: 'PNG' }, { v: 'jpg', label: 'JPEG' }], store.get('expFmt', 'png'), 'data-k="fmt"') + '</div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">存储</button></div>', { width: 400 });
        const el = sh.el, inp = el.querySelector('input'), opt = { dir: store.get('expDir', '/Users/user/Desktop'), fmt: store.get('expFmt', 'png') };
        NS.ui.bindControls(el, (k, v) => { opt[k] = v; });
        setTimeout(() => { inp.focus(); inp.select(); }, 60);
        async function ok() {
          const nm = (inp.value.trim() || base).replace(/\//g, ':'), ext = opt.fmt === 'jpg' ? '.jpg' : '.png';
          store.set('expDir', opt.dir); store.set('expFmt', opt.fmt);
          sh.close();
          let data = fs.read(p);
          const srcJpg = /\.jpe?g$/i.test(p);
          if ((opt.fmt === 'jpg') !== srcJpg || !/^data:/.test(data)) {
            const im = await loadImg(p).catch(() => null); if (!im) return;
            const c = document.createElement('canvas'); c.width = im.naturalWidth || 640; c.height = im.naturalHeight || 480;
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
            data = c.toDataURL(opt.fmt === 'jpg' ? 'image/jpeg' : 'image/png', .92);
          }
          const name = fs.uniqueName(opt.dir, nm, ext);
          fs.write(opt.dir + '/' + name, data, { mime: opt.fmt === 'jpg' ? 'image/jpeg' : 'image/png', parents: true });
        }
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') sh.close(); });
        el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        el.querySelector('[data-b="1"]').addEventListener('click', ok);
      };
      function thumbMenu(p) {
        return [{ label: '导出…', action: () => P.exportPhoto(p) }, { label: '拷贝', action: () => P.copy(p) }, { label: '删除', action: () => P.del(p) }, '-',
          { label: '在访达中显示', action: () => S.reveal(p) }, { label: '用“预览”打开', action: () => S.openFile(p) }, '-',
          { label: '翻转照片', action: () => P.flip(p) }, { label: '共享…', action: () => S.shareSheet([p], strip.querySelector('[data-p="' + CSS.escape(p) + '"]')) }];
      }

      /* ---------- 事件 ---------- */
      body.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('.pb-shoot')) { P.shoot(); return; }
        const md = t.closest('[data-mode]'); if (md) { P.setMode(md.dataset.mode); return; }
        if (t.closest('.pb-fxbtn')) { P.toggleGrid(); return; }
        if (t.closest('.pb-sharebtn')) { if (P.sel) S.shareSheet([P.sel], t.closest('.pb-sharebtn')); return; }
        const pg = t.closest('[data-pg]'); if (pg) { P.page(+pg.dataset.pg); return; }
        const pi = t.closest('[data-pi]'); if (pi) { P.pg = +pi.dataset.pi; paintGridCells(); return; }
        const cell = t.closest('.pb-cell'); if (cell) { P.setFx(cell.dataset.fx); return; }
        const x = t.closest('.pb-th-x'); if (x) { e.stopPropagation(); P.del(x.parentNode.dataset.p); return; }
        const th = t.closest('.pb-th'); if (th) { P.view(P.sel === th.dataset.p ? null : th.dataset.p); }
      });
      strip.addEventListener('dblclick', e => { const th = e.target.closest('.pb-th'); if (th && !e.target.closest('.pb-th-x')) S.openFile(th.dataset.p); });
      body.addEventListener('contextmenu', e => {
        const th = e.target.closest('.pb-th');
        if (th) { e.preventDefault(); P.view(th.dataset.p); api.menu(thumbMenu(th.dataset.p), S.evPos(e)); return; }
        if (e.target.closest('.pb-stage') && P.sel) { e.preventDefault(); api.menu(thumbMenu(P.sel), S.evPos(e)); }
      });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || NS.ui.menuOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || api.el.classList.contains('mx-has-sheet')) return;
        const l = P.list(), i = l.findIndex(s => s.path === P.sel);
        if ((e.key === 'Backspace' || e.key === 'Delete') && P.sel) { e.preventDefault(); P.del(P.sel); }
        else if (e.key === 'ArrowRight' && l.length) { e.preventDefault(); P.view(l[Math.min(l.length - 1, i + 1)].path); }
        else if (e.key === 'ArrowLeft' && l.length) { e.preventDefault(); P.view(l[i < 0 ? l.length - 1 : Math.max(0, i - 1)].path); }
        else if (e.key === 'Escape') { if (P.grid) P.toggleGrid(false); else if (P.sel) P.view(null); }
      });
      paintTray(); paintUi();
      if (!store.get('virtual', false)) startCam(null);
      listDevices();
    }
  });
})();
