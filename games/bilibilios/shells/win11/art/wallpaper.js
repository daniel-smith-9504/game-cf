/* ===========================================================
   Win11 · 程序化壁纸（Canvas 自绘，结果按尺寸缓存到内存 + OSSim.kv；默认的"绽放"见 bloom.js）
   NS.walls.list                    可选壁纸 [{ id, name }]
   NS.walls.url(id, W, H) → Promise<dataURL>
   NS.walls.mica(url)     → Promise<{ l, d }>  由壁纸生成的 Mica 底图（浅/深）
   NS.walls.themed(id, dark) → id         Bloom 系列按深浅色换成对应的一张
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const VER = 5;
  const mem = Object.create(null);

  function cv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; }

  /* ---------- 风景（锁屏 / 日出）：山、湖、晨光 ---------- */
  function ridge(rng, W, base, amp, rough) {
    const n = 129, pts = new Array(n).fill(0);
    pts[0] = rng() - 0.5; pts[n - 1] = rng() - 0.5;
    (function sub(a, b, s) { if (b - a < 2) return; const m = (a + b) >> 1; pts[m] = (pts[a] + pts[b]) / 2 + (rng() - 0.5) * s; sub(a, m, s * rough); sub(m, b, s * rough); })(0, n - 1, 1);
    return pts.map((v, i) => [i / (n - 1) * W, base - v * amp]);
  }
  function landscape(W, H, night) {
    const [c, g] = cv(W, H);
    const rng = OSSim.u.rng(20241119);
    const hz = H * 0.6;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    if (night) { sky.addColorStop(0, '#0b1633'); sky.addColorStop(0.6, '#2a3f73'); sky.addColorStop(1, '#6b6fa0'); }
    else { sky.addColorStop(0, '#2c4f86'); sky.addColorStop(0.45, '#7f8fbf'); sky.addColorStop(0.8, '#f2a679'); sky.addColorStop(1, '#ffd9a6'); }
    g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2);
    const sx = W * 0.64, sy = hz - H * 0.04;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.5);
    sun.addColorStop(0, 'rgba(255,244,214,.95)'); sun.addColorStop(0.08, 'rgba(255,214,150,.75)'); sun.addColorStop(0.4, 'rgba(255,170,110,.18)'); sun.addColorStop(1, 'rgba(255,160,100,0)');
    g.fillStyle = sun; g.fillRect(0, 0, W, hz + 2);
    // 云带
    for (let i = 0; i < 14; i++) {
      const y = H * (0.08 + rng() * 0.36), x = rng() * W, w = W * (0.15 + rng() * 0.3);
      const cg = g.createRadialGradient(x, y, 0, x, y, w);
      cg.addColorStop(0, 'rgba(255,225,200,' + (0.1 + rng() * 0.16) + ')'); cg.addColorStop(1, 'rgba(255,225,200,0)');
      g.save(); g.scale(1, 0.18); g.fillStyle = cg; g.beginPath(); g.arc(x, y / 0.18, w, 0, 7); g.fill(); g.restore();
    }
    const layers = [
      [hz - H * 0.2, H * 0.22, 0.56, '#9a8fb8', '#c7a6b2'], [hz - H * 0.1, H * 0.16, 0.55, '#6c6a94', '#8f7f9f'],
      [hz - H * 0.03, H * 0.12, 0.6, '#3e4568', '#545476'], [hz + H * 0.005, H * 0.06, 0.62, '#1f2a44', '#283553']
    ];
    const ridges = layers.map(l => ridge(rng, W, l[0], l[1], l[2]));
    layers.forEach((l, i) => {
      const pts = ridges[i];
      const lg = g.createLinearGradient(0, l[0] - l[1], 0, hz);
      lg.addColorStop(0, l[4]); lg.addColorStop(1, l[3]);
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, hz + 2); pts.forEach(p => g.lineTo(p[0], Math.min(p[1], hz))); g.lineTo(W, hz + 2); g.closePath(); g.fill();
      // 山间雾
      const mg = g.createLinearGradient(0, hz - H * 0.06, 0, hz);
      mg.addColorStop(0, 'rgba(255,220,200,0)'); mg.addColorStop(1, 'rgba(255,214,190,' + (0.22 - i * 0.04) + ')');
      g.fillStyle = mg; g.fillRect(0, hz - H * 0.06, W, H * 0.06);
    });
    // 湖面（倒影）
    g.save(); g.translate(0, hz * 2); g.scale(1, -1); g.globalAlpha = 0.55; g.drawImage(c, 0, 0, W, hz, 0, 0, W, hz); g.restore();
    const lake = g.createLinearGradient(0, hz, 0, H);
    lake.addColorStop(0, 'rgba(60,80,130,.25)'); lake.addColorStop(1, 'rgba(12,20,40,.85)');
    g.fillStyle = lake; g.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 120; i++) {
      const y = hz + Math.pow(rng(), 1.6) * (H - hz), x = rng() * W, w = W * (0.02 + rng() * 0.12) * (1 + (y - hz) / H);
      g.fillStyle = 'rgba(255,225,190,' + (0.04 + rng() * 0.1) * (1 - (y - hz) / (H - hz)) + ')'; g.fillRect(x, y, w, 1 + (y - hz) / H * 2);
    }
    // 近岸
    const shore = ridge(rng, W, H * 0.93, H * 0.08, 0.6);
    g.fillStyle = '#0b1220'; g.beginPath(); g.moveTo(0, H); shore.forEach(p => g.lineTo(p[0], p[1] + (p[0] / W - 0.5) * H * 0.1)); g.lineTo(W, H); g.closePath(); g.fill();
    return c;
  }

  /* ---------- 辉光 / 流动：抽象 ---------- */
  function glow(W, H) {
    const [c, g] = cv(W, H);
    g.fillStyle = '#0c0a1f'; g.fillRect(0, 0, W, H);
    [[0.25, 0.3, '#7a3cff'], [0.75, 0.35, '#ff3c8e'], [0.55, 0.75, '#2d8cff'], [0.15, 0.85, '#00c2b8']].forEach(b => {
      const r = Math.max(W, H) * 0.55, gr = g.createRadialGradient(b[0] * W, b[1] * H, 0, b[0] * W, b[1] * H, r);
      gr.addColorStop(0, b[2] + 'cc'); gr.addColorStop(1, b[2] + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = 'rgba(255,255,255,' + (0.05 + i * 0.012) + ')'; g.lineWidth = H * 0.01;
      g.beginPath(); g.ellipse(W * 0.5, H * 0.55, W * (0.18 + i * 0.04), H * (0.12 + i * 0.03), -0.35, 0, 7); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  function flow(W, H, dark) {
    const [c, g] = cv(W, H);
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, dark ? '#101820' : '#f4efe8'); bg.addColorStop(1, dark ? '#1d2a33' : '#e6dccd');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cols = dark ? ['#1f8a8a', '#2fb3a0', '#f0a35c', '#e0683c', '#7a5ce0'] : ['#2a9d8f', '#8ecae6', '#f4a261', '#e76f51', '#9b8ae6'];
    for (let k = 0; k < 26; k++) {
      const col = cols[k % cols.length];
      const y0 = H * (0.25 + k * 0.022);
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, col + '00'); gr.addColorStop(0.3, col + 'dd'); gr.addColorStop(1, col + '22');
      g.strokeStyle = gr; g.lineWidth = H * 0.012;
      g.beginPath(); g.moveTo(-20, y0);
      g.bezierCurveTo(W * 0.3, y0 - H * 0.35 + k * 6, W * 0.6, y0 + H * 0.3 - k * 4, W + 20, y0 - H * 0.1 + k * 3); g.stroke();
    }
    return c;
  }

  const LIST = [
    { id: 'bloom-light', name: '绽放（浅色）', draw: (W, H) => NS.drawBloom(W, H, {}) },
    { id: 'bloom-dark', name: '绽放（深色）', draw: (W, H) => NS.drawBloom(W, H, { dark: true }) },
    { id: 'bloom-lock', name: '绽放 · 侧影（浅色）', draw: (W, H) => NS.drawBloom(W, H, { lock: true }) },
    { id: 'bloom-lock-dark', name: '绽放 · 侧影（深色）', draw: (W, H) => NS.drawBloom(W, H, { lock: true, dark: true }) },
    { id: 'lake', name: '湖畔晨光', draw: (W, H) => landscape(W, H, false) },
    { id: 'lake-night', name: '湖畔夜色', draw: (W, H) => landscape(W, H, true) },
    { id: 'glow', name: '辉光', draw: glow },
    { id: 'flow-light', name: '流动（浅色）', draw: (W, H) => flow(W, H, false) },
    { id: 'flow-dark', name: '流动（深色）', draw: (W, H) => flow(W, H, true) }
  ];

  /* 绘制分辨率：桌面/锁屏（≥640 宽）至少按 2560×1440 画，高分屏再按设备像素比放大（上限 4096）；缩略图按 2 倍画 */
  function renderSize(W, H) {
    const dpr = window.devicePixelRatio || 1;
    let k = W >= 640 ? Math.max(dpr, 2560 / W, 1440 / H) : 2;
    k = Math.min(k, 4096 / Math.max(W, H));
    return [Math.round(W * k), Math.round(H * k)];
  }
  async function url(id, W, H) {
    const def = LIST.find(x => x.id === id) || LIST[0];
    W = Math.max(320, Math.round(W)); H = Math.max(200, Math.round(H));
    const [RW, RH] = renderSize(W, H);
    const key = 'w11wall:' + VER + ':' + def.id + ':' + RW + 'x' + RH;
    if (mem[key]) return mem[key];
    try { const v = await OSSim.kv.get(key); if (v) return (mem[key] = v); } catch (e) {}
    const d = def.draw(RW, RH).toDataURL('image/jpeg', 0.9);
    mem[key] = d;
    OSSim.kv.set(key, d).catch(() => {});
    return d;
  }
  /* 跟随深浅色：Bloom 系列壁纸在浅色/深色模式下自动换成对应的一张 */
  const PAIRS = [['bloom-light', 'bloom-dark'], ['bloom-lock', 'bloom-lock-dark']];
  function themed(id, dark) {
    const p = PAIRS.find(x => x.indexOf(id) >= 0);
    return p ? p[dark ? 1 : 0] : id;
  }

  /* Mica：壁纸极度模糊 + 浅/深色调 */
  const micaMem = Object.create(null);
  function mica(src) {
    if (micaMem[src]) return micaMem[src];
    return (micaMem[src] = new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const [s, sg] = cv(48, 30); sg.drawImage(img, 0, 0, 48, 30);
        const out = {};
        [['l', 'rgba(243,243,243,.80)'], ['d', 'rgba(32,32,32,.84)']].forEach(([k, tint]) => {
          const [c, g] = cv(320, 200);
          g.filter = 'blur(14px)'; g.drawImage(s, -20, -20, 360, 240); g.filter = 'none';
          g.fillStyle = tint; g.fillRect(0, 0, 320, 200);
          out[k] = c.toDataURL('image/jpeg', 0.85);
        });
        res(out);
      };
      img.onerror = () => res(null);
      img.src = src;
    }));
  }
  /* 平均色（壁纸取强调色） */
  function avgColor(src) {
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const [c, g] = cv(24, 16); g.drawImage(img, 0, 0, 24, 16);
        const d = g.getImageData(0, 0, 24, 16).data; let best = null, bs = -1;
        for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); const sat = mx ? (mx - mn) / mx : 0; const sc = sat * (1 - Math.abs(mx / 255 - 0.55)); if (sc > bs) { bs = sc; best = [r, gg, b]; } }
        res(best ? '#' + best.map(v => v.toString(16).padStart(2, '0')).join('') : '#0078d4');
      };
      img.onerror = () => res('#0078d4');
      img.src = src;
    });
  }

  NS.walls = { list: LIST.map(x => ({ id: x.id, name: x.name })), url, mica, avgColor, themed, draw: (id, W, H) => (LIST.find(x => x.id === id) || LIST[0]).draw(W, H) };
})();
