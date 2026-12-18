/* ===========================================================
   Win10 · 默认壁纸「Windows 光束」（Hero）与浅色版 —— Canvas 程序化绘制（不含任何原版图片）
   构图：深蓝暗室，画面右侧偏中一扇带透视的四格窗（左边矮、右边高；横缝水平、竖缝竖直、左列窄右列宽，
   与 Win10 徽标同一透视）。窗后右侧有一个点光源，光穿过四个窗格向左前方射出四束体积光（窗棂留下暗缝），
   上两束射向左上角，下两束斜落到地面；窗格本身发亮、边缘有亮边和泛光。
   NS.wallGen.hero / heroLight = (g, W, H) => {}；NS.heroPanes(cx, cy, s) 供别处复用（四个窗格的四边形）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  NS.wallGen = NS.wallGen || {};

  // 窗框（单位 = 画面高；原点 = 窗中心）
  const FR = { x0: -0.18, x1: 0.208, tl: -0.222, bl: 0.24, tr: -0.336, br: 0.33 };
  const GX = [0.416, 0.452];                 // 竖缝在窗宽上的位置
  const GYK = 0.0215;                        // 横缝半宽 = 本处窗高 × GYK（近大远小）

  function panes(cx, cy, s) {
    const X = t => cx + (FR.x0 + (FR.x1 - FR.x0) * t) * s;
    const top = t => cy + (FR.tl + (FR.tr - FR.tl) * t) * s, bot = t => cy + (FR.bl + (FR.br - FR.bl) * t) * s;
    const gy = t => (bot(t) - top(t)) * GYK;
    const out = [];
    [[0, GX[0]], [GX[1], 1]].forEach(([a, b]) => {
      out.push([[X(a), top(a)], [X(b), top(b)], [X(b), cy - gy(b)], [X(a), cy - gy(a)]]);
      out.push([[X(a), cy + gy(a)], [X(b), cy + gy(b)], [X(b), bot(b)], [X(a), bot(a)]]);
    });
    return out;   // 左上、左下、右上、右下；每个 = [左上角, 右上角, 右下角, 左下角]
  }
  NS.heroPanes = panes;

  function hull(pts) {   // 单调链凸包
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    p.forEach(q => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function poly(g, pts) { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  /* 光束：每个窗格 + 它从光源 L 放大 K 倍后的影子 → 凸包；径向渐变以 L 为圆心，越远越淡 */
  function beams(g, P, L, s, pal, k, alphaMul) {
    P.forEach((q, i) => {
      const far = q.map(pt => [L[0] + (pt[0] - L[0]) * 7, L[1] + (pt[1] - L[1]) * 7]);
      const hp = hull(q.concat(far));
      const r0 = dist(L, lerp(q[0], q[3], 0.5)) * k, lower = i % 2 === 1;
      const rg = g.createRadialGradient(L[0] * k, L[1] * k, 0, L[0] * k, L[1] * k, r0 * 4.2);
      const col = lower ? pal.beamLo : pal.beamUp, a = alphaMul * (i < 2 ? 1 : pal.rightMul);
      rg.addColorStop(0, 'rgba(' + col + ',0)');
      rg.addColorStop(r0 * 0.55 / (r0 * 4.2), 'rgba(' + col + ',' + (pal.b0 * a).toFixed(3) + ')');
      rg.addColorStop(1 / 4.2, 'rgba(' + col + ',' + (pal.b0 * a).toFixed(3) + ')');
      rg.addColorStop(1.9 / 4.2, 'rgba(' + col + ',' + (pal.b1 * a).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(' + col + ',' + (pal.b2 * a).toFixed(3) + ')');
      g.fillStyle = rg; poly(g, hp.map(pt => [pt[0] * k, pt[1] * k])); g.fill();
    });
  }

  function hero(g, W, H, pal) {
    const s = H, cx = W / 2 + 0.165 * H, cy = H * 0.465;
    const P = panes(cx, cy, s);
    const L = [cx + 1.37 * s, cy - 0.19 * s];          // 窗后右上方的点光源（光束的消失点）：上缘平缓、下缘陡
    const wc = [cx + 0.01 * s, cy];
    // ---- 背景：以窗为中心的深蓝径向渐变，右上与四角更暗 ----
    g.fillStyle = pal.base; g.fillRect(0, 0, W, H);
    let rg = g.createRadialGradient(cx - 0.12 * s, cy + 0.05 * s, 0, cx - 0.12 * s, cy + 0.05 * s, Math.max(W, H) * 0.95);
    pal.bg.forEach(st => rg.addColorStop(st[0], st[1]));
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // ---- 低分辨率泛光层（阴影模糊在小画布上做，所有浏览器都支持；再放大叠加）----
    const k = 1 / 8, gw = Math.max(8, Math.ceil(W * k)), gh = Math.max(8, Math.ceil(H * k));
    const gc = document.createElement('canvas'); gc.width = gw; gc.height = gh;
    const gg0 = gc.getContext('2d');
    gg0.globalCompositeOperation = 'lighter';
    beams(gg0, P, L, s, pal, k, 1);
    const bc = document.createElement('canvas'); bc.width = gw; bc.height = gh;
    const gg = bc.getContext('2d');
    gg.globalCompositeOperation = 'lighter';
    gg.save(); gg.shadowColor = pal.bloom; gg.shadowBlur = s * k * 0.09; gg.shadowOffsetX = gw * 4; gg.fillStyle = pal.bloom;
    P.forEach(q => { poly(gg, q.map(pt => [pt[0] * k - gw * 4, pt[1] * k])); gg.fill(); });
    gg.shadowBlur = s * k * 0.035; P.forEach(q => { poly(gg, q.map(pt => [pt[0] * k - gw * 4, pt[1] * k])); gg.fill(); });
    gg.restore();
    // 窗后墙面的大光晕
    rg = gg.createRadialGradient(wc[0] * k, wc[1] * k, 0, wc[0] * k, wc[1] * k, s * k * 0.62);
    rg.addColorStop(0, pal.halo); rg.addColorStop(1, 'rgba(0,0,0,0)');
    gg.fillStyle = rg; gg.fillRect(0, 0, gw, gh);
    // ---- 清晰的光束 ----
    g.save(); g.globalCompositeOperation = pal.light ? 'source-over' : 'lighter';
    beams(g, P, L, s, pal, 1, 1);
    // 体积感：从光源放射的细微明暗条纹（只在光束里）
    g.save();
    g.beginPath();
    P.forEach(q => { const far = q.map(pt => [L[0] + (pt[0] - L[0]) * 7, L[1] + (pt[1] - L[1]) * 7]); const hp = hull(q.concat(far)); hp.forEach((pt, i) => (i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]))); g.closePath(); });
    g.clip();
    const R = OSSim.u.rng(1903);
    for (let i = 0; i < 70; i++) {
      const a = Math.PI * (0.78 + R() * 0.5), w = 0.002 + R() * 0.012, len = s * 4;
      g.fillStyle = 'rgba(' + pal.streak + ',' + (0.012 + R() * 0.035).toFixed(3) + ')';
      g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(L[0] + Math.cos(a - w) * len, L[1] + Math.sin(a - w) * len); g.lineTo(L[0] + Math.cos(a + w) * len, L[1] + Math.sin(a + w) * len); g.closePath(); g.fill();
    }
    // 地面：下两束光落地处更亮
    const fy = cy + 0.36 * s, fl = g.createLinearGradient(0, fy, 0, H);
    fl.addColorStop(0, 'rgba(' + pal.beamLo + ',0)'); fl.addColorStop(1, 'rgba(' + pal.beamLo + ',' + pal.floor + ')');
    g.fillStyle = fl; g.fillRect(0, fy, W, H - fy);
    g.restore();
    g.restore();
    // ---- 叠加泛光层 ----
    g.save(); g.globalCompositeOperation = pal.light ? 'source-over' : 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.globalAlpha = pal.glowA; g.drawImage(gc, 0, 0, gw / k, gh / k);
    g.globalAlpha = pal.bloomA; g.drawImage(bc, 0, 0, gw / k, gh / k); g.restore();
    // ---- 横窗棂投下的暗楔：上、下两组光束在左侧分开（比几何影子略宽，像原图那样分得清）----
    if (pal.shadow) {
      const x0 = cx + FR.x0 * s, h0 = (FR.bl - FR.tl) * s * GYK;
      const ray = (y, d) => { const a = Math.atan2(y - L[1], x0 - L[0]) + d; return [x0 + Math.cos(a) * s * 4, y + Math.sin(a) * s * 4]; };
      const A1 = [x0, cy - h0 * 0.6], A2 = [x0, cy + h0 * 0.6], F1 = ray(A1[1], -0.01), F2 = ray(A2[1], 0.05);
      const sg = g.createLinearGradient(x0, cy, x0 - s * 0.5, cy + s * 0.08);
      sg.addColorStop(0, 'rgba(' + pal.shadow + ',0)'); sg.addColorStop(0.3, 'rgba(' + pal.shadow + ',.26)'); sg.addColorStop(1, 'rgba(' + pal.shadow + ',.36)');
      g.fillStyle = sg; poly(g, [A1, F1, F2, A2]); g.fill();
    }
    // ---- 窗格 ----
    P.forEach((q, i) => {
      const lft = lerp(q[0], q[3], 0.5), rgt = lerp(q[1], q[2], 0.5);
      const lg = g.createLinearGradient(lft[0], lft[1], rgt[0], rgt[1]);
      pal.pane.forEach(st => lg.addColorStop(st[0], st[1]));
      g.fillStyle = lg; poly(g, q); g.fill();
      // 竖向明暗：上浅下深（上窗格）/ 上深下浅（下窗格，靠近横缝处亮）
      const top = lerp(q[0], q[1], 0.5), bot = lerp(q[3], q[2], 0.5);
      const vg = g.createLinearGradient(top[0], top[1], bot[0], bot[1]);
      const up = i % 2 === 0;
      vg.addColorStop(0, up ? pal.paneHi : 'rgba(255,255,255,0)'); vg.addColorStop(0.5, 'rgba(255,255,255,0)'); vg.addColorStop(1, up ? 'rgba(255,255,255,0)' : pal.paneLo);
      g.fillStyle = vg; g.fill();
      // 内侧亮边（裁在窗格里，向内发光）+ 细亮边
      g.save(); poly(g, q); g.clip();
      g.strokeStyle = pal.rimSoft; g.lineWidth = s * 0.016; poly(g, q); g.stroke();
      g.strokeStyle = pal.rimSoft; g.lineWidth = s * 0.007; poly(g, q); g.stroke();
      g.restore();
      g.strokeStyle = pal.rim; g.lineWidth = Math.max(1, s * 0.0022); poly(g, q); g.stroke();
    });
    // 窗格表面再叠一层很淡的泛光，让亮边柔和
    g.save(); g.globalCompositeOperation = pal.light ? 'source-over' : 'lighter'; g.globalAlpha = pal.bloomTop;
    g.drawImage(bc, 0, 0, gw / k, gh / k); g.restore();
    // ---- 暗角 ----
    rg = g.createRadialGradient(cx - 0.2 * s, cy, s * 0.55, cx - 0.2 * s, cy, Math.max(W, H) * 0.9);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, pal.vignette);
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // ---- 细颗粒（防色带）：小噪点图案平铺 ----
    const nc = document.createElement('canvas'); nc.width = nc.height = 96;
    const nx = nc.getContext('2d'), id = nx.createImageData(96, 96), R2 = OSSim.u.rng(1015);
    for (let i = 0; i < id.data.length; i += 4) { const v = R2() < 0.5 ? 0 : 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = Math.round(R2() * pal.grain); }
    nx.putImageData(id, 0, 0);
    g.fillStyle = g.createPattern(nc, 'repeat'); g.fillRect(0, 0, W, H);
  }

  NS.wallGen.hero = (g, W, H) => hero(g, W, H, {
    base: '#010714',
    bg: [[0, '#0c4bb4'], [0.18, '#0a3b93'], [0.4, '#06245e'], [0.7, '#03122f'], [1, '#01060f']],
    beamUp: '28,104,240', beamLo: '34,116,250', rightMul: 0.8, b0: 0.2, b1: 0.1, b2: 0.025,
    streak: '110,180,255', floor: 0.1, glowA: 0.45, bloomA: 0.75, bloomTop: 0.22,
    bloom: 'rgba(60,160,255,.9)', halo: 'rgba(25,95,235,.3)',
    pane: [[0, '#88d4ff'], [0.2, '#47aaf9'], [0.65, '#1f7eec'], [1, '#1b74e2']],
    paneHi: 'rgba(200,236,255,.22)', paneLo: 'rgba(200,236,255,.12)',
    rim: 'rgba(215,243,255,.95)', rimSoft: 'rgba(170,225,255,.3)',
    vignette: 'rgba(0,3,12,.6)', grain: 12, shadow: '3,16,52'
  });
  NS.wallGen.heroLight = (g, W, H) => hero(g, W, H, {
    light: true, base: '#dce8f6',
    bg: [[0, '#ffffff'], [0.25, '#eef4fb'], [0.6, '#d3e2f3'], [1, '#aac3e0']],
    beamUp: '255,255,255', beamLo: '255,255,255', rightMul: 0.9, b0: 0.62, b1: 0.34, b2: 0.06,
    streak: '255,255,255', floor: 0.3, glowA: 0.5, bloomA: 0.6, bloomTop: 0.2,
    bloom: 'rgba(120,190,255,.55)', halo: 'rgba(255,255,255,.6)',
    pane: [[0, '#8fd0ff'], [0.25, '#4aa6f2'], [0.7, '#1d79d6'], [1, '#1a6fcd']],
    paneHi: 'rgba(255,255,255,.3)', paneLo: 'rgba(255,255,255,.2)',
    rim: 'rgba(255,255,255,.95)', rimSoft: 'rgba(255,255,255,.4)',
    vignette: 'rgba(60,90,130,.18)', grain: 10
  });
})();
