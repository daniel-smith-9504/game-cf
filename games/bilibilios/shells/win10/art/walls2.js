/* ===========================================================
   Win10 · 风景壁纸生成器（锁屏"湖光山色"、海岸、极光、鲜花、沙丘）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const G = NS.wallGen;

  function ridge(R, W, base, amp, rough, n) {
    // 中点位移，返回 n+1 个高度
    const pts = new Array(n + 1).fill(0);
    pts[0] = (R() - 0.5) * amp; pts[n] = (R() - 0.5) * amp;
    let step = n, a = amp;
    while (step > 1) {
      const half = step / 2;
      for (let i = half; i < n; i += step) pts[i] = (pts[i - half] + pts[i + half]) / 2 + (R() - 0.5) * a;
      step = half; a *= rough;
    }
    return pts.map((v, i) => [i / n * W, base + v]);
  }
  function fillRidge(g, pts, H, fill) {
    g.fillStyle = fill; g.beginPath(); g.moveTo(0, H);
    pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(pts[pts.length - 1][0], H); g.closePath(); g.fill();
  }
  function vgrad(g, y0, y1, stops) { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(s => l.addColorStop(s[0], s[1])); return l; }
  function trees(g, R, x0, x1, yBase, hMax, color) {
    g.fillStyle = color;
    for (let x = x0; x < x1; x += 4 + R() * 9) {
      const h = hMax * (0.45 + R() * 0.55), w = h * 0.28;
      g.beginPath(); g.moveTo(x, yBase - h);
      for (let k = 1; k <= 5; k++) { const yy = yBase - h + h * k / 5; g.lineTo(x + w * k / 5 * (k % 2 ? 1 : 0.7), yy); }
      g.lineTo(x - w, yBase);
      for (let k = 4; k >= 1; k--) { const yy = yBase - h + h * k / 5; g.lineTo(x - w * k / 5 * (k % 2 ? 1 : 0.7), yy); }
      g.closePath(); g.fill();
    }
  }

  G.lake = (g, W, H) => {
    const R = OSSim.u.rng(2024), hz = H * 0.6;
    g.fillStyle = vgrad(g, 0, hz, [[0, '#12305e'], [0.45, '#5a5f8f'], [0.78, '#e48a5c'], [1, '#f8c98a']]); g.fillRect(0, 0, W, hz);
    const sx = W * 0.66, sy = hz - H * 0.07;
    let rg = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.5); rg.addColorStop(0, 'rgba(255,236,190,.95)'); rg.addColorStop(0.08, 'rgba(255,214,150,.75)'); rg.addColorStop(1, 'rgba(255,170,110,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, hz);
    g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(sx, sy, H * 0.028, 0, 7); g.fill();
    const layers = [[hz - H * 0.2, H * 0.22, '#8a6f93'], [hz - H * 0.12, H * 0.16, '#5e4c74'], [hz - H * 0.05, H * 0.1, '#3a2f50']];
    const rid = layers.map(l => ridge(R, W, l[0], l[1], 0.55, 256));
    rid.forEach((pts, i) => fillRidge(g, pts.map(p => [p[0], Math.min(p[1], hz)]), hz, layers[i][2]));
    // 薄雾
    g.fillStyle = vgrad(g, hz - H * 0.08, hz, [[0, 'rgba(255,210,170,0)'], [1, 'rgba(255,214,180,.45)']]); g.fillRect(0, hz - H * 0.08, W, H * 0.08);
    // 湖面倒影
    g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip();
    g.translate(0, hz * 2); g.scale(1, -1);
    g.globalAlpha = 0.9; g.fillStyle = vgrad(g, 0, hz, [[0, '#0d2244'], [0.5, '#3e4a78'], [0.85, '#c97a55'], [1, '#e8b07a']]); g.fillRect(0, 0, W, hz);
    g.globalAlpha = 0.55; rid.forEach((pts, i) => fillRidge(g, pts.map(p => [p[0], Math.min(p[1], hz)]), hz, layers[i][2]));
    g.restore();
    g.save(); g.globalAlpha = 0.5; g.fillStyle = 'rgba(255,230,190,.8)';
    for (let i = 0; i < 260; i++) { const y = hz + Math.pow(R(), 1.6) * (H - hz), w = (6 + R() * 50) * (1 + (y - hz) / H * 3); const x = sx + (R() - 0.5) * W * 0.25 * (1 + (y - hz) / (H - hz)); g.globalAlpha = 0.15 + R() * 0.4; g.fillRect(x - w / 2, y, w, 1 + R()); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.06)'; for (let y = hz + 3; y < H; y += 3 + (y - hz) / 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 前景岸与松树
    const shore = ridge(R, W, H * 0.9, H * 0.08, 0.5, 64).map(p => [p[0], p[1] + Math.pow(Math.abs(p[0] / W - 0.55) * 2, 2.2) * -H * 0.12]);
    fillRidge(g, shore, H, '#140f1d');
    trees(g, R, -10, W * 0.22, H * 0.86, H * 0.3, '#120d1a');
    trees(g, R, W * 0.86, W + 10, H * 0.88, H * 0.26, '#120d1a');
  };

  G.coast = (g, W, H) => {
    const R = OSSim.u.rng(77), hz = H * 0.58;
    g.fillStyle = vgrad(g, 0, hz, [[0, '#2b1d58'], [0.4, '#8c3f86'], [0.75, '#ec6f5a'], [1, '#ffc27a']]); g.fillRect(0, 0, W, hz);
    for (let i = 0; i < 9; i++) { const y = H * (0.12 + R() * 0.32), x = R() * W, w = W * (0.15 + R() * 0.3); g.fillStyle = 'rgba(255,170,150,' + (0.08 + R() * 0.12) + ')'; g.beginPath(); g.ellipse(x, y, w, H * 0.012 + R() * H * 0.02, 0, 0, 7); g.fill(); }
    const sx = W * 0.42, sy = hz;
    const rg = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.45); rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(0.07, 'rgba(255,200,130,.8)'); rg.addColorStop(1, 'rgba(255,140,90,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.fillStyle = vgrad(g, hz, H, [[0, '#6a3f6e'], [0.4, '#2c2452'], [1, '#121530']]); g.fillRect(0, hz, W, H - hz);
    g.fillStyle = 'rgba(255,210,150,.7)';
    for (let i = 0; i < 400; i++) { const y = hz + Math.pow(R(), 2) * (H - hz) * 0.8, k = (y - hz) / (H - hz); const w = 4 + R() * 40 * (1 + k * 4); const x = sx + (R() - 0.5) * W * (0.08 + k * 0.5); g.globalAlpha = 0.1 + R() * 0.5 * (1 - k); g.fillRect(x - w / 2, y, w, 1 + k * 2); }
    g.globalAlpha = 1;
    const rock = ridge(R, W * 0.45, H * 0.6, H * 0.18, 0.55, 64).map(p => [W - W * 0.45 + p[0], p[1] - Math.max(0, (p[0] / (W * 0.45))) * H * 0.18]);
    g.fillStyle = '#1a1026'; g.beginPath(); g.moveTo(W * 0.55, H); rock.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(W, H); g.closePath(); g.fill();
    const sand = ridge(R, W, H * 0.92, H * 0.05, 0.5, 32);
    fillRidge(g, sand, H, '#24152c');
  };

  G.aurora = (g, W, H) => {
    const R = OSSim.u.rng(5150);
    g.fillStyle = vgrad(g, 0, H, [[0, '#020615'], [0.55, '#06203a'], [1, '#0b3346']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 1800; i++) { g.fillStyle = 'rgba(255,255,255,' + (R() * 0.8).toFixed(2) + ')'; const s = R() < 0.05 ? 1.6 : 1; g.fillRect(R() * W, R() * H * 0.7, s, s); }
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      const base = H * (0.25 + band * 0.1), amp = H * 0.08, ph = R() * 6, col = band === 1 ? [120, 255, 200] : band === 2 ? [80, 200, 255] : [90, 255, 140];
      for (let x = 0; x < W; x += 2) {
        const y = base + Math.sin(x / W * 5 + ph) * amp + Math.sin(x / W * 13 + ph * 2) * amp * 0.3;
        const hgt = H * (0.12 + 0.12 * (0.5 + 0.5 * Math.sin(x / W * 9 + ph)));
        const lg = g.createLinearGradient(0, y - hgt, 0, y + 6);
        lg.addColorStop(0, 'rgba(' + col + ',0)'); lg.addColorStop(0.75, 'rgba(' + col + ',.10)'); lg.addColorStop(1, 'rgba(' + col + ',.32)');
        g.fillStyle = lg; g.fillRect(x, y - hgt, 2, hgt + 6);
      }
    }
    g.restore();
    const m1 = ridge(R, W, H * 0.72, H * 0.2, 0.55, 128), m2 = ridge(R, W, H * 0.82, H * 0.1, 0.5, 128);
    fillRidge(g, m1, H, '#0a1622');
    g.save(); g.beginPath(); g.moveTo(0, H); m1.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(W, H); g.closePath(); g.clip();
    g.fillStyle = 'rgba(190,230,240,.25)'; m1.forEach(p => { g.fillRect(p[0], p[1], W / 128 + 1, H * 0.02); }); g.restore();
    fillRidge(g, m2, H, '#050b12');
    trees(g, R, 0, W, H * 0.97, H * 0.12, '#03070c');
  };

  G.bloom = (g, W, H) => {
    g.fillStyle = vgrad(g, 0, H, [[0, '#14061c'], [1, '#2a0a2e']]); g.fillRect(0, 0, W, H);
    const cx = W * 0.62, cy = H * 0.52, s = H * 0.42, R = OSSim.u.rng(31);
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, s * 2); rg.addColorStop(0, 'rgba(255,80,170,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    for (let ring = 3; ring >= 0; ring--) {
      const n = 7 + ring * 2, len = s * (0.45 + ring * 0.2), wid = len * 0.42;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + ring * 0.3 + R() * 0.1;
        g.save(); g.translate(cx, cy); g.rotate(a);
        const lg = g.createLinearGradient(0, 0, len, 0);
        lg.addColorStop(0, ring > 1 ? '#5a0f4a' : '#ffd0e6'); lg.addColorStop(0.5, ring > 1 ? '#c2187a' : '#ff5fa8'); lg.addColorStop(1, ring > 1 ? '#ff7cc0' : '#e3008c');
        g.fillStyle = lg; g.globalAlpha = 0.78;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -wid, len * 0.85, -wid * 0.8, len, 0); g.bezierCurveTo(len * 0.85, wid * 0.8, len * 0.3, wid, 0, 0); g.fill();
        g.globalAlpha = 0.25; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(len * 0.1, 0); g.lineTo(len * 0.9, 0); g.stroke();
        g.restore();
      }
    }
    const c2 = g.createRadialGradient(cx, cy, 0, cx, cy, s * 0.16); c2.addColorStop(0, '#fff3b0'); c2.addColorStop(1, '#ffb900'); g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, s * 0.14, 0, 7); g.fill();
    for (let i = 0; i < 60; i++) { const a = R() * 7, d = s * 0.08 * R(); g.fillStyle = '#ffe38a'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 0, 7); g.fill(); }
  };

  G.dunes = (g, W, H) => {
    const R = OSSim.u.rng(909);
    g.fillStyle = vgrad(g, 0, H * 0.5, [[0, '#4f9ad6'], [1, '#f3d9b4']]); g.fillRect(0, 0, W, H);
    const cols = ['#e8a865', '#d98a4a', '#c06c36', '#a8562a', '#8c4420'];
    cols.forEach((c, i) => {
      const base = H * (0.45 + i * 0.12);
      const pts = ridge(R, W, base, H * 0.12, 0.42, 64);
      fillRidge(g, pts, H, c);
      g.save(); g.globalAlpha = 0.18; g.fillStyle = '#5a2a10';
      g.beginPath(); g.moveTo(0, H); pts.forEach((p, k) => g.lineTo(p[0] + H * 0.05, p[1] + H * 0.02 + (k % 2) * 2)); g.lineTo(W, H); g.closePath(); g.fill(); g.restore();
    });
  };
})();
