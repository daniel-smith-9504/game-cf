/* ===========================================================
   Win7 · 四色旗帜徽标（自绘：参数化波浪曲面）
   NS.flag.panes()              → [{ key, pts:[[x,y]...] }]  单位坐标 0..1
   NS.flag.svg(size, {glow})    → '<svg…>' 字符串
   NS.flag.draw(g, x, y, s, o)  → 在 canvas 上画（x,y 左上角，s 边长）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};

  /* 每块的渐变：[亮, 主, 暗] */
  const COL = {
    r: ['#ff9a5a', '#f2541f', '#c8320f'],
    g: ['#b6e35a', '#7cbd2a', '#4f9118'],
    b: ['#5cc8ff', '#1b9be4', '#0a63b8'],
    y: ['#ffe46a', '#fdbb13', '#e88f00']
  };
  /* 波浪映射：u 横向，v 纵向；旗面左高右低再上扬，略带透视 */
  function warp(u, v) {
    const wave = -0.065 * Math.sin(Math.PI * 2 * (u * 0.92 + 0.02)) + 0.015 * u;
    const sc = 0.88 + 0.14 * u;           // 右侧略高（透视）
    const x = 0.04 + u * 0.92 + (v - 0.5) * 0.05;
    const y = 0.5 + (v - 0.5) * sc + wave;
    return [x, y];
  }
  function quad(u0, u1, v0, v1, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(warp(u0 + (u1 - u0) * i / n, v0));
    for (let i = 0; i <= n; i++) pts.push(warp(u1, v0 + (v1 - v0) * i / n));
    for (let i = 0; i <= n; i++) pts.push(warp(u1 - (u1 - u0) * i / n, v1));
    for (let i = 0; i <= n; i++) pts.push(warp(u0, v1 - (v1 - v0) * i / n));
    return pts;
  }
  const G = 0.028; // 缝隙
  let cache = null, norm = q => q;
  function panes() {
    if (cache) return cache;
    cache = [
      { key: 'r', pts: quad(0, 0.5 - G, 0.0, 0.5 - G, 14), box: [0, 0.5 - G, 0, 0.5 - G] },
      { key: 'g', pts: quad(0.5 + G, 1, 0.0, 0.5 - G, 14), box: [0.5 + G, 1, 0, 0.5 - G] },
      { key: 'b', pts: quad(0, 0.5 - G, 0.5 + G, 1, 14), box: [0, 0.5 - G, 0.5 + G, 1] },
      { key: 'y', pts: quad(0.5 + G, 1, 0.5 + G, 1, 14), box: [0.5 + G, 1, 0.5 + G, 1] }
    ];
    // 归一化到 0.02..0.98（保持比例、居中）
    const all = bbox([].concat.apply([], cache.map(p => p.pts)));
    const k = 0.96 / Math.max(all[2] - all[0], all[3] - all[1]);
    const ox = 0.5 - (all[0] + all[2]) / 2 * k, oy = 0.5 - (all[1] + all[3]) / 2 * k;
    norm = q => [q[0] * k + ox, q[1] * k + oy];
    cache.forEach(p => { p.pts = p.pts.map(norm); });
    return cache;
  }
  function bbox(pts) {
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return [x0, y0, x1, y1];
  }
  const f2 = n => Math.round(n * 1000) / 10; // → 0..100

  function svg(size, o) {
    o = o || {};
    const ps = panes();
    let defs = '', body = '';
    ps.forEach((p, i) => {
      const c = COL[p.key], b = bbox(p.pts);
      defs += '<linearGradient id="f' + i + '" gradientUnits="userSpaceOnUse" x1="' + f2(b[0]) + '" y1="' + f2(b[1]) + '" x2="' + f2(b[2]) + '" y2="' + f2(b[3]) + '">' +
        '<stop offset="0" stop-color="' + c[0] + '"/><stop offset=".45" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient>';
      const d = 'M' + p.pts.map(q => f2(q[0]) + ',' + f2(q[1])).join('L') + 'Z';
      body += '<path d="' + d + '" fill="url(#f' + i + ')"/>';
      // 高光：每块上半部的白色光泽
      body += '<path d="' + d + '" fill="url(#gl)" opacity=".55"/>';
    });
    defs += '<linearGradient id="gl" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity=".12"/><stop offset=".43" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    let glow = '';
    if (o.glow) {
      defs += '<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + (o.glow === true ? 6 : o.glow) + '"/></filter>';
      glow = '<g filter="url(#bl)" opacity=".8">' + ps.map((p, i) => '<path d="M' + p.pts.map(q => f2(q[0]) + ',' + f2(q[1])).join('L') + 'Z" fill="' + COL[p.key][1] + '"/>').join('') + '</g>';
    }
    const vb = o.glow ? '-15 -15 130 130' : '0 0 100 100';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" width="' + size + '" height="' + size + '"><defs>' + defs + '</defs>' + glow + body + '</svg>';
  }

  /* canvas 绘制；o.alpha 整体透明度，o.glow 光晕半径（像素），o.only 只画某几块 */
  function draw(g, x, y, s, o) {
    o = o || {};
    const ps = panes();
    g.save();
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ps.forEach(p => {
      if (o.only && o.only.indexOf(p.key) < 0) return;
      const c = COL[p.key], b = bbox(p.pts);
      const path = new Path2D();
      p.pts.forEach((q, i) => { const X = x + q[0] * s, Y = y + q[1] * s; i ? path.lineTo(X, Y) : path.moveTo(X, Y); });
      path.closePath();
      if (o.glow) {
        g.save(); g.shadowColor = c[1]; g.shadowBlur = o.glow; g.fillStyle = c[1]; g.fill(path); g.restore();
      }
      const lg = g.createLinearGradient(x + b[0] * s, y + b[1] * s, x + b[2] * s, y + b[3] * s);
      lg.addColorStop(0, c[0]); lg.addColorStop(0.45, c[1]); lg.addColorStop(1, c[2]);
      g.fillStyle = lg; g.fill(path);
      const hl = g.createLinearGradient(x + b[0] * s, y + b[1] * s, x + (b[0] + (b[2] - b[0]) * 0.35) * s, y + b[3] * s);
      hl.addColorStop(0, 'rgba(255,255,255,.42)'); hl.addColorStop(0.42, 'rgba(255,255,255,.07)'); hl.addColorStop(0.43, 'rgba(255,255,255,0)');
      g.fillStyle = hl; g.fill(path);
    });
    g.restore();
  }

  /* 每块的中心（单位坐标），开机动画光点的终点 */
  function centers() {
    return panes().map(p => {
      const b = p.box; const c = norm(warp((b[0] + b[1]) / 2, (b[2] + b[3]) / 2));
      return { key: p.key, x: c[0], y: c[1], color: COL[p.key][1], light: COL[p.key][0] };
    });
  }

  NS.flag = { panes, svg, draw, centers, COL };
})();
