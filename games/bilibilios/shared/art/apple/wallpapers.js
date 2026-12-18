/* ===========================================================
   OSSim 苹果风格美术包 · 壁纸（全部自创，矢量 SVG 生成）
   A.wallpaper(id, { w, h }) → data URL（可放进 CSS url()），按 id+尺寸缓存
   A.wallpapers → [{ id, name, for:'mac'|'ios'|'both', dark? }]
   做法：每张壁纸是一张固定设计画布（mac 1600×1000 横版 / ios 1000×2166 竖版）的 SVG，
   preserveAspectRatio=slice 铺满任意屏幕；层次靠渐变 + 少量高斯模糊（柔光/投影/景深），
   再叠一层极淡的颗粒（防止暗部色带）。矢量渲染，2560 宽屏依然细腻。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim, A = OSSim.art.apple;
  if (!A || A._wallReady) return;
  A._wallReady = true;

  const r1 = v => Math.round(v * 10) / 10;
  const P = p => r1(p[0]) + ' ' + r1(p[1]);
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
  }
  function stops(st) {
    let s = '';
    for (const t of st) s += '<stop offset="' + t[0] + '" stop-color="' + t[1] + '"' + (t[2] != null && t[2] !== 1 ? ' stop-opacity="' + t[2] + '"' : '') + '/>';
    return s;
  }
  /* 每张壁纸一个 defs 收集器 */
  function Defs() {
    let n = 0;
    const list = [];
    const id = () => 'w' + (n++).toString(36);
    return {
      list,
      lg(x1, y1, x2, y2, st) { const i = id(); list.push('<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '">' + stops(st) + '</linearGradient>'); return 'url(#' + i + ')'; },
      rg(cx, cy, rx, ry, st, rot) {
        const i = id();
        const tr = (ry && ry !== rx) || rot ? ' gradientTransform="translate(' + r1(cx) + ' ' + r1(cy) + ') rotate(' + (rot || 0) + ') scale(1 ' + r1((ry || rx) / rx * 1000) / 1000 + ') translate(' + r1(-cx) + ' ' + r1(-cy) + ')"' : '';
        list.push('<radialGradient id="' + i + '" gradientUnits="userSpaceOnUse" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rx) + '"' + tr + '>' + stops(st) + '</radialGradient>');
        return 'url(#' + i + ')';
      },
      blur(sd) { const i = id(); list.push('<filter id="' + i + '" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="' + sd + '"/></filter>'); return 'url(#' + i + ')'; },
      clip(d) { const i = id(); list.push('<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'); return 'url(#' + i + ')'; }
    };
  }
  /* Catmull-Rom 平滑曲线 */
  function smooth(pts, move) {
    let d = (move === false ? 'L' : 'M') + P(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += 'C' + P([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + ' ' + P([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + ' ' + P(p2);
    }
    return d;
  }
  /* 波形曲线：y = y0 + slope·(x - cx) + Σ a·sin(2πx/len + ph) */
  function waveY(L, x) {
    let y = L.y + (L.slope || 0) * (x - (L.cx || 0));
    for (const w of L.waves) y += w[0] * Math.sin(x / w[1] * Math.PI * 2 + w[2]);
    return y;
  }
  function wavePts(L, x0, x1, step) {
    const pts = [];
    for (let x = x0; x <= x1 + .1; x += step) pts.push([x, waveY(L, x)]);
    return pts;
  }

  /* 颗粒（防色带）：小块噪点 PNG，生成一次 */
  let grainUrl = null;
  function grain() {
    if (grainUrl !== null) return grainUrl;
    grainUrl = '';
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d'), im = x.createImageData(96, 96), R = rng(7);
      for (let i = 0; i < im.data.length; i += 4) {
        const v = R() < .5 ? 0 : 255;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
        im.data[i + 3] = Math.round(R() * 7);
      }
      x.putImageData(im, 0, 0);
      grainUrl = c.toDataURL('image/png');
    } catch (e) { grainUrl = ''; }
    return grainUrl;
  }
  function grainLayer(D, W, H, op) {
    const g = grain();
    if (!g) return '';
    const i = 'gr';
    D.list.push('<pattern id="' + i + '" width="96" height="96" patternUnits="userSpaceOnUse"><image href="' + g + '" width="96" height="96"/></pattern>');
    return '<rect width="' + W + '" height="' + H + '" fill="url(#' + i + ')" opacity="' + (op || 1) + '"/>';
  }
  const svgWrap = (W, H, defs, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' + defs.join('') + '</defs>' + body + '</svg>';
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(c1, c2, t) {
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const ch = s => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t));
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  }

  /* =========================================================
     流动光带（Sequoia / Monterey / Ventura / 海浪 / 沙丘 共用）
     p = { W, H, bg:[stops], bgDir:[x1,y1,x2,y2], glows:[[cx,cy,rx,ry,color,op,rot]], layers:[...], vignette, grain }
     layer = { y, slope, cx, waves:[[amp,len,ph]], top, bot, depth, rim, rimOp, rimW, sheen, shadow, shadowCol, blur, rimStops }
     ========================================================= */
  function flow(p) {
    const { W, H } = p, D = Defs();
    let s = '<rect width="' + W + '" height="' + H + '" fill="' + D.lg(p.bgDir[0], p.bgDir[1], p.bgDir[2], p.bgDir[3], p.bg) + '"/>';
    for (const g of p.glows || []) s += '<rect width="' + W + '" height="' + H + '" fill="' + D.rg(g[0], g[1], g[2], g[3], [[0, g[4], g[5]], [1, g[4], 0]], g[6]) + '"/>';
    const x0 = -240, x1 = W + 240, step = p.step || 80;
    for (const L of p.layers) {
      const pts = wavePts(L, x0, x1, step);
      const crest = smooth(pts);
      let minY = Infinity, maxY = -Infinity;
      for (const q of pts) { if (q[0] >= 0 && q[0] <= W) { minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); } }
      const bottom = L.bottomCurve ? smooth(wavePts(L.bottomCurve, x0, x1, step).reverse(), false) : 'L' + x1 + ' ' + (H + 300) + 'L' + x0 + ' ' + (H + 300);
      const body = crest + bottom + 'Z';
      let g = '';
      if (L.shadow) g += '<path d="' + crest + '" transform="translate(0 ' + (-(L.shadowDy || 18)) + ')" fill="none" stroke="' + (L.shadowCol || '#000') + '" stroke-opacity="' + L.shadow + '" stroke-width="' + (L.shadowW || 70) + '" filter="' + D.blur(L.shadowBlur || 26) + '"/>';
      let fill;
      if (L.normal) {
        const sl = L.slope || 0, nl = Math.hypot(sl, 1), nx = -sl / nl, ny = 1 / nl, cx = L.cx || W / 2, amp = L.waves.reduce((a, w) => a + Math.abs(w[0]), 0);
        fill = D.lg(cx - nx * amp, L.y - ny * amp, cx + nx * (L.depth || 320), L.y + ny * (L.depth || 320), L.fillStops || [[0, L.top], [1, L.bot]]);
      } else fill = D.lg(0, minY - 20, 0, maxY + (L.depth || 320), L.fillStops || [[0, L.top], [1, L.bot]]);
      g += '<path d="' + body + '" fill="' + fill + '"/>';
      const rs = L.rimStops || [[0, L.rim, .35], [.3, L.rim, 1], [.62, L.rim, .5], [1, L.rim, .9]];
      const rg = L.rimOp || L.sheen ? D.lg(0, 0, W, 0, rs) : '';
      if (L.sheen) {
        const cp = D.clip(body);
        g += '<g clip-path="' + cp + '"><path d="' + crest + '" transform="translate(0 ' + (L.sheenDy || 40) + ')" fill="none" stroke="' + rg + '" stroke-opacity="' + L.sheen + '" stroke-width="' + (L.sheenW || 150) + '" filter="' + D.blur(L.sheenBlur || 46) + '"/></g>';
      }
      if (L.rimOp) {
        g += '<path d="' + crest + '" fill="none" stroke="' + rg + '" stroke-opacity="' + (L.rimOp * .55) + '" stroke-width="' + (L.glowW || 16) + '" filter="' + D.blur(L.glowBlur || 9) + '"/>';
        g += '<path d="' + crest + '" fill="none" stroke="' + rg + '" stroke-opacity="' + L.rimOp + '" stroke-width="' + (L.rimW || 2.2) + '"/>';
      }
      s += L.blur ? '<g filter="' + D.blur(L.blur) + '">' + g + '</g>' : g;
    }
    for (const g of p.over || []) s += '<rect width="' + W + '" height="' + H + '" fill="' + D.rg(g[0], g[1], g[2], g[3], [[0, g[4], g[5]], [1, g[4], 0]], g[6]) + '"/>';
    if (p.vignette) s += '<rect width="' + W + '" height="' + H + '" fill="' + D.rg(W / 2, H / 2, Math.max(W, H) * .75, null, [[.55, '#000', 0], [1, '#000', p.vignette]]) + '"/>';
    s += grainLayer(D, W, H, p.grain == null ? 1 : p.grain);
    return svgWrap(W, H, D.list, s);
  }
  /* 按深度插值生成一组层 */
  function makeLayers(n, f) { const out = []; for (let i = 0; i < n; i++) out.push(f(i, n > 1 ? i / (n - 1) : 0)); return out; }

  /* ---------------- Sequoia（默认，蓝青流动光带） ---------------- */
  /* 手调光带组：spec 每行 [基线 y, 主波幅, 主波长, 相位, 次波幅, 次波长, 相位]，颜色数组按层给出 */
  function silk(c) {
    const n = c.spec.length;
    const layers = c.spec.map((q, i) => {
      const t = n > 1 ? i / (n - 1) : 0, rim = c.rim[i], pk = (c.pk0 == null ? .12 : c.pk0) + (c.pkStep == null ? .11 : c.pkStep) * i;
      return {
        y: q[0], slope: c.slope, cx: c.W / 2, normal: true, waves: [[q[1], q[2], q[3]], [q[4], q[5], q[6]], [9, 260, i * 1.7]],
        top: c.top[i], bot: c.bot[i], depth: (c.depth || 260) + 60 * t,
        rim, rimOp: c.rimOp0 + (c.rimOp1 - c.rimOp0) * t, rimW: 1.4 + 1.2 * t, glowW: 12 + 16 * t, glowBlur: 7 + 6 * t,
        rimStops: [[0, rim, .2], [pk % 1, rim, 1], [(pk + .22) % 1, rim, .3], [Math.min(.95, (pk + .5) % 1), rim, .9], [1, rim, .35]].sort((a, b) => a[0] - b[0]),
        sheen: c.sheen0 + (c.sheen1 - c.sheen0) * t, sheenW: 130 + 70 * t, sheenBlur: 42, sheenDy: 52,
        shadow: c.shadow, shadowCol: c.shadowCol, shadowW: 90, shadowBlur: 30, shadowDy: 28,
        blur: i === 0 ? 3 : i === 1 ? 1.2 : 0
      };
    });
    return flow({ W: c.W, H: c.H, bg: c.bg, bgDir: c.bgDir || [0, 0, c.W * .55, c.H], glows: c.glows, layers, vignette: c.vignette, over: c.over, step: c.step });
  }

  /* ---------------- Sequoia（默认，蓝青流动光带） ---------------- */
  function sequoia(dark) {
    const spec = [
      [110, 150, 1900, .3, 42, 640, 1.2],
      [270, 125, 1700, .95, 46, 700, 2.4],
      [420, 170, 2050, 1.45, 34, 560, .2],
      [575, 140, 1600, 2.05, 50, 720, 3.1],
      [735, 165, 1850, 2.55, 40, 600, 1.0],
      [905, 120, 1500, 3.05, 46, 650, 2.2]
    ];
    if (dark) return silk({
      W: 1600, H: 1000, slope: -.46, spec,
      bg: [[0, '#040b22'], [.45, '#0a2257'], [1, '#06173a']],
      top: ['#123a7c', '#1757a8', '#1a78c2', '#1b97cf', '#1fb5d8', '#2fd3e2'], bot: ['#071737', '#081d47', '#08214f', '#072450', '#06234a', '#052046'],
      rim: ['#4b86e0', '#5d9cf0', '#6fbaf8', '#86d6ff', '#9de9ff', '#c2fbff'], rimOp0: .5, rimOp1: .95, sheen0: .16, sheen1: .38, shadow: .55, shadowCol: '#000510',
      glows: [[380, 220, 760, 420, '#1d55b8', .55, -22], [1240, 820, 700, 420, '#0e7a9e', .5, -22]], over: [[420, 260, 520, 300, '#7ec8ff', .1, -22]], vignette: .5
    });
    return silk({
      W: 1600, H: 1000, slope: -.46, spec,
      bg: [[0, '#e4f2fc'], [.45, '#bfe1f6'], [1, '#7dbde8']],
      top: ['#f4fbff', '#e2f4fe', '#c9ecfb', '#aee4f6', '#90daf0', '#73cfe8'], bot: ['#bcd9f0', '#a2cbeb', '#86bce4', '#69abdb', '#4a98d0', '#2d86c4'],
      rim: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], rimOp0: .7, rimOp1: 1, sheen0: .3, sheen1: .5, shadow: .2, shadowCol: '#0a3a74',
      glows: [[380, 200, 820, 460, '#ffffff', .6, -22], [1260, 820, 700, 420, '#6fd8ec', .4, -22]], over: [[420, 220, 600, 320, '#ffffff', .18, -22]], vignette: 0
    });
  }

  /* ---------------- Monterey 风格（紫粉蓝波浪，自左上向右下） ---------------- */
  function monterey() {
    return silk({
      W: 1600, H: 1000, slope: .3, pk0: .6, pkStep: -.08,
      spec: [[170, 130, 1800, .6, 40, 620, 1.4], [330, 150, 1650, 1.2, 46, 700, .3], [500, 120, 1900, 1.9, 36, 560, 2.2], [660, 160, 1700, 2.5, 44, 680, 1.1], [830, 130, 1600, 3.1, 40, 600, 2.8]],
      bg: [[0, '#ffc2b0'], [.5, '#f58cc4'], [1, '#7a4be0']], bgDir: [0, 0, 1600, 1000],
      top: ['#ffb0d2', '#f58ad8', '#c97cf0', '#9a74ff', '#6f6bff'], bot: ['#d0609e', '#a94ab8', '#7a3ccc', '#4f2fbf', '#2c1f9a'],
      rim: ['#ffe6f3', '#ffd9f4', '#ecd6ff', '#d8d0ff', '#c9d4ff'], rimOp0: .55, rimOp1: .9, sheen0: .2, sheen1: .35, shadow: .38, shadowCol: '#2a0650',
      glows: [[1200, 140, 760, 380, '#ffe0b0', .75, 12]], vignette: .22
    });
  }

  /* ---------------- Ventura 风格（橙红暖色，陡峭弧线） ---------------- */
  function ventura() {
    return silk({
      W: 1600, H: 1000, slope: -.85, pk0: .3, pkStep: .09,
      spec: [[40, 170, 2100, .2, 50, 760, 1.0], [250, 190, 1900, .85, 44, 640, 2.4], [460, 160, 2200, 1.5, 54, 820, .4], [670, 200, 1950, 2.2, 40, 700, 1.8], [880, 150, 1800, 2.8, 48, 760, 3.0]],
      bg: [[0, '#fff0b8'], [.45, '#ffb052'], [1, '#e2452a']], bgDir: [0, 0, 1100, 1000],
      top: ['#ffe58a', '#ffc04f', '#ff9a3a', '#ff6f2e', '#f2472a'], bot: ['#ff9d3a', '#f2742a', '#d94b22', '#b1261d', '#7c0f1c'],
      rim: ['#fff8d8', '#fff1c4', '#ffe1a8', '#ffd08f', '#ffc07a'], rimOp0: .65, rimOp1: .95, sheen0: .3, sheen1: .45, shadow: .4, shadowCol: '#4a0408',
      glows: [[300, 180, 760, 420, '#fff6d0', .75, -40]], vignette: .3
    });
  }

  /* ---------------- Sonoma  /* ---------------- Sonoma 风格（层叠绿色丘陵） ---------------- */
  function sonoma() {
    const W = 1600, H = 1000;
    const layers = makeLayers(7, (i, t) => ({
      y: 470 + i * 78 + t * t * 60, slope: 0, cx: 800,
      waves: [[34 + i * 10, 900 + i * 120, 1 + i * 1.7], [14 + i * 3, 380, i * 2.1]],
      top: mix('#b9d6c9', '#3f8a3e', Math.pow(t, .7)), bot: mix('#8fb8b0', '#14401e', t), depth: 240,
      rim: mix('#ffffff', '#d9f5a8', t), rimOp: .28 + .3 * t, rimW: 1.6, glowW: 14, glowBlur: 8,
      sheen: .18, sheenW: 120, sheenBlur: 40, sheenDy: 40, shadow: .16 + .12 * t, shadowCol: '#06210c', shadowW: 60, shadowBlur: 22, shadowDy: 18,
      blur: i < 2 ? 2.5 - i : 0
    }));
    return flow({
      W, H, bg: [[0, '#6aa9f0'], [.45, '#b7d8f2'], [.62, '#ffe4cf'], [1, '#ffd0b0']], bgDir: [0, 0, 0, H],
      glows: [[1100, 420, 520, 200, '#fff3d6', .9, 0], [300, 120, 600, 260, '#ffffff', .25, 0]], layers, vignette: .18
    });
  }

  /* ---------------- 渐变 / 纯色 ---------------- */
  function gradient(c) {
    const W = 1600, H = 1000, D = Defs();
    let s = '<rect width="' + W + '" height="' + H + '" fill="' + D.lg(0, 0, W, H, c.bg) + '"/>';
    for (const g of c.glows) s += '<rect width="' + W + '" height="' + H + '" fill="' + D.rg(g[0], g[1], g[2], g[3], [[0, g[4], g[5]], [1, g[4], 0]], g[6]) + '"/>';
    s += grainLayer(D, W, H, .8);
    return svgWrap(W, H, D.list, s);
  }
  function solid(c) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10" preserveAspectRatio="none"><rect width="16" height="10" fill="' + c + '"/></svg>'; }

  /* =========================================================
     iOS（竖版 1000×2166）
     ========================================================= */
  const IW = 1000, IH = 2166;
  /* 柔性流体：大块径向渐变色团 + 模糊的流动光带 */
  function fluid(c) {
    const D = Defs();
    let s = '<rect width="' + IW + '" height="' + IH + '" fill="' + D.lg(0, 0, IW * .4, IH, c.bg) + '"/>';
    for (const g of c.blobs) s += '<rect width="' + IW + '" height="' + IH + '" fill="' + D.rg(g[0], g[1], g[2], g[3], [[0, g[4], g[5]], [.55, g[4], g[5] * .45], [1, g[4], 0]], g[6]) + '"/>';
    for (const r of c.ribbons) {
      const a = wavePts(r.a, -200, IW + 200, 100), b = wavePts(r.b, -200, IW + 200, 100).reverse();
      const d = smooth(a) + smooth(b, false) + 'Z';
      const ys = a.concat(b).map(q => q[1]);
      s += '<path d="' + d + '" fill="' + D.lg(0, Math.min.apply(0, ys), IW, Math.max.apply(0, ys), r.fill) + '" filter="' + D.blur(r.blur) + '"' + (r.op ? ' opacity="' + r.op + '"' : '') + '/>';
      if (r.rim) s += '<path d="' + smooth(a) + '" fill="none" stroke="' + r.rim + '" stroke-opacity="' + (r.rimOp || .6) + '" stroke-width="' + (r.rimW || 6) + '" filter="' + D.blur(r.rimBlur || 5) + '"/>';
    }
    if (c.vignette) s += '<rect width="' + IW + '" height="' + IH + '" fill="' + D.rg(IW / 2, IH / 2, IH * .62, null, [[.5, '#000', 0], [1, '#000', c.vignette]]) + '"/>';
    s += grainLayer(D, IW, IH, c.grain || 1);
    return svgWrap(IW, IH, D.list, s);
  }
  const rib = (y, slope, waves) => ({ y, slope, cx: IW / 2, waves });
  function ios18(dark) {
    if (!dark) return fluid({
      bg: [[0, '#fdf3f6'], [.5, '#eef0fb'], [1, '#e6f3fb']],
      blobs: [[160, 360, 720, 620, '#ffb4c8', .9, 0], [880, 620, 640, 760, '#9fd0ff', .95, 0], [240, 1240, 760, 640, '#c7b4ff', .85, 0], [860, 1760, 700, 560, '#9ff0d6', .8, 0], [520, 2120, 700, 300, '#ffd8a8', .7, 0]],
      ribbons: [
        { a: rib(860, -.55, [[90, 1300, .4], [40, 600, 2]]), b: rib(1120, -.6, [[120, 1300, .9], [30, 500, 1]]), fill: [[0, '#ffffff', .95], [.5, '#ffe3f0', .7], [1, '#ffffff', .2]], blur: 26, rim: '#ffffff', rimOp: .9, rimW: 8, rimBlur: 4 },
        { a: rib(1380, -.5, [[110, 1400, 2.4], [36, 520, .3]]), b: rib(1560, -.48, [[80, 1400, 2.9], [30, 640, 1.7]]), fill: [[0, '#7fb6ff', .55], [1, '#b49cff', .5]], blur: 30, rim: '#ffffff', rimOp: .75, rimW: 6, rimBlur: 4 },
        { a: rib(420, -.62, [[70, 1100, 1.5], [30, 480, 3]]), b: rib(560, -.6, [[60, 1200, 2.1], [24, 440, 1]]), fill: [[0, '#ffffff', .7], [1, '#ffc2d6', .4]], blur: 22, rim: '#ffffff', rimOp: .7, rimW: 5, rimBlur: 3 }
      ], grain: .7
    });
    return fluid({
      bg: [[0, '#0a0b1e'], [.6, '#05060f'], [1, '#020208']],
      blobs: [[180, 420, 700, 640, '#1a3fc4', .75, 0], [900, 760, 620, 760, '#6b25c9', .7, 0], [200, 1380, 700, 620, '#c0247f', .55, 0], [880, 1820, 700, 560, '#0f7a9a', .6, 0], [500, 1080, 420, 420, '#2d5bff', .35, 0]],
      ribbons: [
        { a: rib(860, -.55, [[90, 1300, .4], [40, 600, 2]]), b: rib(1120, -.6, [[120, 1300, .9], [30, 500, 1]]), fill: [[0, '#7aa7ff', .75], [.5, '#c06bff', .55], [1, '#ff6bb5', .3]], blur: 26, rim: '#cfe0ff', rimOp: .85, rimW: 7, rimBlur: 4 },
        { a: rib(1380, -.5, [[110, 1400, 2.4], [36, 520, .3]]), b: rib(1560, -.48, [[80, 1400, 2.9], [30, 640, 1.7]]), fill: [[0, '#2bd1ff', .45], [1, '#6b4dff', .45]], blur: 30, rim: '#a8f0ff', rimOp: .7, rimW: 6, rimBlur: 4 },
        { a: rib(420, -.62, [[70, 1100, 1.5], [30, 480, 3]]), b: rib(560, -.6, [[60, 1200, 2.1], [24, 440, 1]]), fill: [[0, '#5d8bff', .55], [1, '#ff7ac8', .3]], blur: 22, rim: '#d6e4ff', rimOp: .6, rimW: 5, rimBlur: 3 }
      ], vignette: .35
    });
  }
  /* 极光：夜空 + 星点 + 极光帘 + 山影 */
  function aurora() {
    const D = Defs(), R = rng(99);
    let s = '<rect width="' + IW + '" height="' + IH + '" fill="' + D.lg(0, 0, 0, IH, [[0, '#01040f'], [.5, '#06173a'], [.8, '#0b2a4a'], [1, '#04101e']]) + '"/>';
    let st = '';
    for (let i = 0; i < 170; i++) { const r = R() * 1.6 + .5; st += '<circle cx="' + r1(R() * IW) + '" cy="' + r1(R() * IH * .7) + '" r="' + r1(r) + '" opacity="' + r1(.3 + R() * .7) + '"/>'; }
    s += '<g fill="#fff">' + st + '</g>';
    const curtain = (y0, amp, len, ph, h, c1, c2, op, bl) => {
      const L = { y: y0, slope: -.25, cx: IW / 2, waves: [[amp, len, ph], [amp * .35, len * .4, ph * 2]] };
      const pts = wavePts(L, -200, IW + 200, 60);
      const top = pts.map(q => [q[0], q[1] - h]);
      const d = smooth(pts) + smooth(top.reverse(), false) + 'Z';
      const lo = Math.min.apply(0, pts.map(q => q[1] - h)), hi = Math.max.apply(0, pts.map(q => q[1]));
      return '<path d="' + d + '" fill="' + D.lg(0, hi, 0, lo, [[0, c1, 1], [.25, c1, .85], [.7, c2, .35], [1, c2, 0]]) + '" opacity="' + op + '" filter="' + D.blur(bl) + '"/>';
    };
    s += curtain(980, 120, 900, .8, 560, '#2bffb0', '#7d5cff', .75, 22) + curtain(1180, 160, 1100, 2.4, 640, '#3dffc8', '#4aa8ff', .65, 26) + curtain(860, 90, 700, 4, 380, '#c4ff7a', '#ff5ad1', .45, 18);
    s += '<rect width="' + IW + '" height="' + IH + '" fill="' + D.rg(500, 1100, 700, 500, [[0, '#2bffb0', .18], [1, '#2bffb0', 0]]) + '"/>';
    const m1 = wavePts({ y: 1720, slope: .1, cx: 500, waves: [[90, 700, 1], [40, 260, 2]] }, -200, IW + 200, 50);
    const m2 = wavePts({ y: 1860, slope: -.12, cx: 500, waves: [[70, 800, 3], [30, 300, 1]] }, -200, IW + 200, 50);
    s += '<path d="' + smooth(m1) + 'L' + (IW + 200) + ' ' + (IH + 50) + 'L-200 ' + (IH + 50) + 'Z" fill="' + D.lg(0, 1600, 0, IH, [[0, '#0b2238'], [1, '#02070e']]) + '"/>';
    s += '<path d="' + smooth(m2) + 'L' + (IW + 200) + ' ' + (IH + 50) + 'L-200 ' + (IH + 50) + 'Z" fill="' + D.lg(0, 1760, 0, IH, [[0, '#061322'], [1, '#000']]) + '"/>';
    s += grainLayer(D, IW, IH, 1);
    return svgWrap(IW, IH, D.list, s);
  }
  /* 沙丘：暖色天空 + 尖脊沙丘（亮面/暗面） */
  function dunes() {
    const layers = makeLayers(6, (i, t) => ({
      y: 900 + i * 230 + t * t * 120, slope: i % 2 ? .18 : -.2, cx: 500,
      waves: [[60 + i * 14, 900 + i * 90, i * 1.9], [22, 380, i * 2.7]],
      top: mix('#ffd2a8', '#e0773a', t), bot: mix('#f2a676', '#7a2a12', t), depth: 380,
      rim: mix('#fff1df', '#ffd6a8', t), rimOp: .55 + .3 * t, rimW: 2.6, glowW: 18, glowBlur: 9,
      sheen: .3, sheenW: 160, sheenBlur: 44, sheenDy: 50, shadow: .3, shadowCol: '#4a1004', shadowW: 90, shadowBlur: 30, shadowDy: 30,
      blur: i === 0 ? 2.5 : 0
    }));
    return flow({ W: IW, H: IH, bg: [[0, '#ffb98a'], [.35, '#ffd7b0'], [.5, '#ffe8cc'], [1, '#ffd2a8']], bgDir: [0, 0, 0, IH], glows: [[700, 640, 420, 420, '#fff6d8', .95, 0]], layers, vignette: .2, step: 60 });
  }
  /* 海浪：深海蓝绿竖版光带 */
  function ocean() {
    return silk({
      W: IW, H: IH, slope: -.42, step: 60, pk0: .15, pkStep: .12, depth: 380,
      spec: [[430, 150, 1500, .4, 44, 600, 1.2], [760, 130, 1400, 1.1, 50, 640, 2.6], [1080, 170, 1600, 1.8, 40, 560, .4], [1400, 140, 1450, 2.4, 52, 660, 3.0], [1720, 160, 1550, 3.0, 44, 600, 1.4], [2040, 120, 1400, 3.6, 40, 620, 2.2]],
      bg: [[0, '#06204f'], [.5, '#05183c'], [1, '#020a1c']], bgDir: [0, 0, IW, IH],
      top: ['#16508f', '#176fae', '#168fbf', '#14adc4', '#18c6c0', '#36dcc0'], bot: ['#071d44', '#06214a', '#05244c', '#04244a', '#032243', '#021e3a'],
      rim: ['#5a9cf0', '#6fb8ff', '#86d4ff', '#9be9ff', '#b3f7f0', '#d0fff2'], rimOp0: .5, rimOp1: .95, sheen0: .16, sheen1: .38, shadow: .55, shadowCol: '#000510',
      glows: [[260, 360, 700, 520, '#2a6fd0', .5, 0], [760, 1800, 600, 600, '#0fa0a8', .35, 0]], vignette: .4
    });
  }
    /* 绽放：深紫底上半透明花瓣 */
  function bloom() {
    const D = Defs();
    let s = '<rect width="' + IW + '" height="' + IH + '" fill="' + D.lg(0, 0, 0, IH, [[0, '#1a0629'], [.6, '#2c0a3c'], [1, '#0c0214']]) + '"/>';
    s += '<rect width="' + IW + '" height="' + IH + '" fill="' + D.rg(500, 1500, 800, 800, [[0, '#ff4fa3', .45], [1, '#ff4fa3', 0]]) + '"/>';
    const cols = ['#ff6fb5', '#ff9a6b', '#c36bff', '#ff4f8b', '#8f6bff', '#ffb36b', '#e85bff', '#ff7aa8', '#6b8bff'];
    let p = '';
    for (let i = 0; i < 9; i++) {
      const a = -170 + i * 20;
      p += '<ellipse cx="500" cy="1500" rx="200" ry="640" fill="' + D.lg(0, 860, 0, 1500, [[0, cols[i], .9], [1, cols[(i + 3) % 9], .15]]) + '" transform="rotate(' + (a + 90) + ' 500 1500) translate(0 -520)" style="mix-blend-mode:screen"/>';
    }
    s += '<g filter="' + D.blur(8) + '" opacity=".9">' + p + '</g>';
    s += '<circle cx="500" cy="1500" r="120" fill="' + D.rg(500, 1500, 160, null, [[0, '#ffe2f2', .9], [1, '#ffe2f2', 0]]) + '"/>';
    s += '<rect width="' + IW + '" height="' + IH + '" fill="' + D.rg(IW / 2, IH / 2, IH * .6, null, [[.5, '#000', 0], [1, '#000', .4]]) + '"/>';
    s += grainLayer(D, IW, IH, 1);
    return svgWrap(IW, IH, D.list, s);
  }

  /* =========================================================
     目录
     ========================================================= */
  const LIST = [
    { id: 'sequoia-light', name: 'Sequoia 浅色', for: 'mac', dark: 'sequoia-dark', make: () => sequoia(false) },
    { id: 'sequoia-dark', name: 'Sequoia 深色', for: 'mac', make: () => sequoia(true) },
    { id: 'sonoma-hills', name: '丘陵', for: 'mac', make: sonoma },
    { id: 'ventura-flow', name: '暖流', for: 'mac', make: ventura },
    { id: 'monterey-wave', name: '紫浪', for: 'mac', make: monterey },
    { id: 'gradient-blue', name: '蓝色渐变', for: 'both', make: () => gradient({ bg: [[0, '#1d6fe0'], [.5, '#1458c4'], [1, '#0b2f7a']], glows: [[300, 200, 900, 600, '#5fc1ff', .55, 20], [1300, 900, 700, 500, '#0a1f5c', .6, 0]] }) },
    { id: 'gradient-purple', name: '紫色渐变', for: 'both', make: () => gradient({ bg: [[0, '#8b5cf6'], [.5, '#6a3fd0'], [1, '#2e1470']], glows: [[300, 200, 900, 600, '#f0a6ff', .5, 20], [1300, 900, 700, 500, '#1e0a52', .6, 0]] }) },
    { id: 'solid-space-gray', name: '深空灰', for: 'both', make: () => solid('#2e2e33') },
    { id: 'solid-silver', name: '银色', for: 'both', make: () => solid('#c9ccd2') },
    { id: 'solid-blue', name: '蓝色', for: 'both', make: () => solid('#1f5fbf') },
    { id: 'solid-teal', name: '青色', for: 'both', make: () => solid('#13777f') },
    { id: 'solid-purple', name: '紫色', for: 'both', make: () => solid('#5a3e9e') },
    { id: 'solid-gold', name: '沙金', for: 'both', make: () => solid('#c7a676') },
    { id: 'ios18-light', name: '流光 浅色', for: 'ios', dark: 'ios18-dark', make: () => ios18(false) },
    { id: 'ios18-dark', name: '流光 深色', for: 'ios', make: () => ios18(true) },
    { id: 'ios-aurora', name: '极光', for: 'ios', make: aurora },
    { id: 'ios-dunes', name: '沙丘', for: 'ios', make: dunes },
    { id: 'ios-bloom', name: '绽放', for: 'ios', make: bloom },
    { id: 'ios-ocean', name: '海浪', for: 'ios', make: ocean }
  ];
  const MAP = {};
  for (const w of LIST) MAP[w.id] = w;
  const svgCache = new Map(), urlCache = new Map();
  function wallpaper(id, o) {
    o = o || {};
    const def = MAP[id] || MAP['sequoia-light'];
    const key = def.id + '|' + (o.w || 0) + 'x' + (o.h || 0);
    let url = urlCache.get(key);
    if (url) return url;
    let svg = svgCache.get(def.id);
    if (!svg) { svg = def.make(); svgCache.set(def.id, svg); }
    url = OSSim.u.svgUrl(svg);
    urlCache.set(key, url);
    return url;
  }
  A.wallpaper = wallpaper;
  A.wallpapers = LIST.map(w => { const o = { id: w.id, name: w.name, for: w.for }; if (w.dark) o.dark = w.dark; return o; });
  /* 纯色壁纸的颜色（外壳可直接当背景色用） */
  A._wallSvg = id => (MAP[id] ? (svgCache.get(id) || (svgCache.set(id, MAP[id].make()), svgCache.get(id))) : '');
})();
