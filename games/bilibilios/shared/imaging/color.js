/* ===========================================================
   OSSim 图片编辑引擎 · color.js —— 调色（像素运算，预览与导出用同一套代码，保证一致）
   颜色矩阵 3×4（行：R/G/B；第 4 列为 0..255 偏移），公式与 CSS filter 规范一致；
   高光/阴影用查找表（非线性）。管线：调整矩阵 → 高光阴影曲线 → 滤镜矩阵（按强度插值）→ 晕影。
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

  /* 先做 b 再做 a */
  function mul(a, b) {
    const r = new Array(12);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j];
      r[i * 4 + 3] = a[i * 4] * b[3] + a[i * 4 + 1] * b[7] + a[i * 4 + 2] * b[11] + a[i * 4 + 3];
    }
    return r;
  }
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const isId = m => m.every((v, i) => Math.abs(v - ID[i]) < 1e-4);

  const M = {
    bri: v => [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0],
    con: c => { const o = 127.5 * (1 - c); return [c, 0, 0, o, 0, c, 0, o, 0, 0, c, o]; },
    sat: s => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0,
      0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0,
      0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0],
    sepia: a => { const k = 1 - a; return [0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0,
      0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0,
      0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k, 0]; },
    hue: deg => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
        0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0,
        0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0]; },
    inv: a => { const d = 1 - 2 * a, o = 255 * a; return [d, 0, 0, o, 0, d, 0, o, 0, 0, d, o]; },
    /* 色温：正值偏暖（红黄），负值偏冷（蓝青） */
    temp: t => [1 + 0.2 * t, 0, 0, 6 * t, 0, 1 + 0.04 * t, 0, 0, 0, 0, 1 - 0.2 * t, -6 * t],
    /* 抬黑位（褪色感） */
    lift: l => { const k = 1 - l, o = 255 * l; return [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o]; },
    expo: e => M.bri(Math.pow(2, e))
  };
  function build(ops) { return ops.reduce((m, op) => mul(M[op[0]](op[1]), m), ID.slice()); }

  /* 滤镜预设（至少 8 个） */
  const FILTERS = [
    { id: 'none', name: '原图', ops: [] },
    { id: 'mono', name: '黑白', ops: [['sat', 0], ['con', 1.15]] },
    { id: 'vintage', name: '怀旧', ops: [['sepia', 0.75], ['con', 0.9], ['bri', 1.05], ['lift', 0.06]], vig: 0.35 },
    { id: 'vivid', name: '鲜艳', ops: [['sat', 1.6], ['con', 1.12]] },
    { id: 'cool', name: '冷调', ops: [['temp', -0.9], ['hue', -6], ['sat', 1.05]] },
    { id: 'warm', name: '暖调', ops: [['temp', 0.9], ['sepia', 0.12], ['sat', 1.1]] },
    { id: 'fade', name: '褪色', ops: [['sat', 0.65], ['con', 0.8], ['lift', 0.12]] },
    { id: 'drama', name: '戏剧', ops: [['con', 1.45], ['sat', 0.8], ['bri', 0.94]], vig: 0.55 },
    { id: 'film', name: '胶片', ops: [['con', 1.15], ['sat', 1.2], ['hue', -8], ['temp', 0.25], ['lift', 0.04]] },
    { id: 'silver', name: '银盐', ops: [['sat', 0], ['con', 1.35], ['bri', 1.08]], vig: 0.3 },
    { id: 'noir', name: '黑色电影', ops: [['sat', 0], ['con', 1.75], ['bri', 0.85]], vig: 0.5 },
    { id: 'invert', name: '反转', ops: [['inv', 1]] }
  ];
  FILTERS.forEach(f => { f.m = build(f.ops); });

  /* 调整项：值域 -100..100（晕影 0..100） */
  const ADJ = [
    { id: 'expo', name: '曝光', icon: 'expo' },
    { id: 'bright', name: '亮度', icon: 'sun' },
    { id: 'contrast', name: '对比度', icon: 'contrast' },
    { id: 'hl', name: '高光', icon: 'hl2' },
    { id: 'sh', name: '阴影', icon: 'sh' },
    { id: 'sat', name: '饱和度', icon: 'sat' },
    { id: 'temp', name: '色温', icon: 'temp', hint: ['冷', '暖'] },
    { id: 'vig', name: '晕影', icon: 'vig', min: 0 }
  ];

  function adjMatrix(a) {
    let m = ID.slice();
    if (a.expo) m = mul(M.expo(a.expo / 100 * 1.2), m);
    if (a.bright) m = mul(M.bri(1 + a.bright / 100 * 0.5), m);
    if (a.contrast) m = mul(M.con(1 + a.contrast / 100 * (a.contrast > 0 ? 0.7 : 0.6)), m);
    if (a.temp) m = mul(M.temp(a.temp / 100), m);
    if (a.sat) m = mul(M.sat(1 + a.sat / 100), m);
    return m;
  }
  function toneLut(a) {
    if (!a.hl && !a.sh) return null;
    const lut = new Uint8ClampedArray(256), s = (a.sh || 0) / 100 * 0.32, h = (a.hl || 0) / 100 * 0.32;
    for (let i = 0; i < 256; i++) {
      const x = i / 255, ws = (1 - x) * (1 - x) * x * 6.75, wh = x * x * (1 - x) * 6.75;
      lut[i] = Math.round((x + s * ws + h * wh) * 255);
    }
    return lut;
  }
  function filterOf(id) { return FILTERS.find(f => f.id === id) || FILTERS[0]; }

  /* 由编辑状态得出调色方案 */
  function plan(st) {
    const f = filterOf(st.filter), amt = (st.fAmt == null ? 100 : st.fAmt) / 100;
    const m1 = adjMatrix(st.adj || {}), m2 = f.id === 'none' ? ID : lerp(ID, f.m, amt);
    const lut = toneLut(st.adj || {});
    const vig = Math.min(1, ((st.adj && st.adj.vig) || 0) / 100 * 0.85 + (f.vig || 0) * amt);
    return { m1: isId(m1) ? null : m1, lut, m2: isId(m2) ? null : m2, vig };
  }

  /* 原地处理 ImageData */
  function applyPixels(img, p) {
    if (!p.m1 && !p.lut && !p.m2) return;
    const d = img.data, n = d.length, a = p.m1 || ID, b = p.m2 || ID, lut = p.lut, two = !!p.m2;
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11];
    const b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5], b6 = b[6], b7 = b[7], b8 = b[8], b9 = b[9], b10 = b[10], b11 = b[11];
    for (let i = 0; i < n; i += 4) {
      const r = d[i], g = d[i + 1], bl = d[i + 2];
      let R = a0 * r + a1 * g + a2 * bl + a3, G = a4 * r + a5 * g + a6 * bl + a7, B = a8 * r + a9 * g + a10 * bl + a11;
      if (lut || two) {
        R = R < 0 ? 0 : R > 255 ? 255 : R; G = G < 0 ? 0 : G > 255 ? 255 : G; B = B < 0 ? 0 : B > 255 ? 255 : B;
        if (lut) { R = lut[R | 0]; G = lut[G | 0]; B = lut[B | 0]; }
        if (two) {
          const r2 = R, g2 = G;
          R = b0 * r2 + b1 * g2 + b2 * B + b3; G = b4 * r2 + b5 * g2 + b6 * B + b7; B = b8 * r2 + b9 * g2 + b10 * B + b11;
        }
      }
      d[i] = R; d[i + 1] = G; d[i + 2] = B;
    }
  }

  /* 晕影：在 (0,0,w,h) 区域上叠一层径向渐变 */
  function vignette(ctx, w, h, amt) {
    if (!(amt > 0.001)) return;
    const r = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,' + (amt * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,' + amt.toFixed(3) + ')');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
  }

  /* 对整张画布调色（画布内容即输出区域） */
  function applyCanvas(cv, st, planned) {
    const p = planned || plan(st), ctx = cv.getContext('2d', { willReadFrequently: true });
    if (p.m1 || p.lut || p.m2) {
      const img = ctx.getImageData(0, 0, cv.width, cv.height);
      applyPixels(img, p); ctx.putImageData(img, 0, 0);
    }
    vignette(ctx, cv.width, cv.height, p.vig);
  }

  I.color = { FILTERS, ADJ, plan, applyPixels, applyCanvas, vignette, filterOf };
})();
