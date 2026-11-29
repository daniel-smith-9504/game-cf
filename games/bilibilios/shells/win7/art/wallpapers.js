/* ===========================================================
   Win7 · 程序化壁纸（canvas 自绘，不含任何原版图片）
   NS.wallpapers.list                → [{ id, name, group }]
   NS.wallpapers.render(id, w, h)    → <canvas>
   NS.wallpapers.url(id, w, h)       → Promise<dataURL>（内存缓存）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};

  const list = [
    { id: 'win7', name: 'Windows 7', group: 'Windows 桌面背景' },
    { id: 'aurora', name: '极光', group: '自然' },
    { id: 'lake', name: '黄昏湖畔', group: '风景' },
    { id: 'night', name: '星空', group: '风景' },
    { id: 'ribbons', name: '流光', group: '场景' },
    { id: 'dunes', name: '沙丘', group: '风景' },
    { id: 'harmony', name: '和谐', group: 'Windows 桌面背景' }
  ];

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function radial(g, x, y, r, stops) { const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }
  function vignette(g, w, h, a) {
    g.fillStyle = radial(g, w / 2, h / 2, Math.hypot(w, h) / 1.6, [[0.45, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,' + a + ')']]);
    g.fillRect(0, 0, w, h);
  }
  const blurOK = (() => { try { const c = canvas(2, 2).getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
  function blurred(g, px, fn) { g.save(); if (blurOK) g.filter = 'blur(' + px + 'px)'; fn(); g.restore(); }

  /* ---------- Windows 7 默认：蓝色光束 + 徽标 ---------- */
  function win7(g, w, h, o) {
    const S = Math.min(w, h), rnd = OSSim.u.rng(7);
    const cx = w * 0.5, cy = h * 0.46;
    let bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a3a80'); bg.addColorStop(0.45, '#0d5bb0'); bg.addColorStop(1, '#05306e');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = radial(g, cx, cy, S * 0.95, [[0, 'rgba(110,200,255,.75)'], [0.35, 'rgba(40,140,230,.35)'], [1, 'rgba(0,40,120,0)']]);
    g.fillRect(0, 0, w, h);
    // 放射光束
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, wd = 0.01 + rnd() * 0.05, R = S * (0.6 + rnd() * 0.9);
      g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a - wd) * R, cy + Math.sin(a - wd) * R);
      g.lineTo(cx + Math.cos(a + wd) * R, cy + Math.sin(a + wd) * R); g.closePath();
      g.fillStyle = radial(g, cx, cy, R, [[0, 'rgba(170,225,255,' + (0.035 + rnd() * 0.065) + ')'], [1, 'rgba(120,200,255,0)']]);
      g.fill();
    }
    g.restore();
    // 弧形光带（从左下扫过徽标到右上）
    g.save(); g.globalCompositeOperation = 'lighter';
    const bands = [
      ['#bff4ff', 0.55, 0.012, 0], ['#7fe0ff', 0.35, 0.03, 0.02], ['#9be86a', 0.42, 0.024, -0.035], ['#ffe27a', 0.34, 0.016, -0.06],
      ['#ff9a4a', 0.28, 0.014, -0.082], ['#ffffff', 0.5, 0.004, 0.006], ['#6fd0ff', 0.25, 0.05, 0.05]
    ];
    bands.forEach(b => {
      blurred(g, S * b[2] * 0.6 + 2, () => {
        g.strokeStyle = rgba(b[0], b[1]); g.lineWidth = S * b[2]; g.lineCap = 'round';
        g.beginPath();
        g.moveTo(w * -0.05, h * (1.02 + b[3]));
        g.bezierCurveTo(w * 0.22, h * (0.98 + b[3]), w * 0.34, h * (0.62 + b[3]), cx - S * 0.05, cy + S * (0.06 + b[3] * 0.6));
        g.bezierCurveTo(w * 0.62, h * (0.32 + b[3]), w * 0.82, h * (0.2 + b[3]), w * 1.05, h * (0.08 + b[3]));
        g.stroke();
      });
    });
    g.restore();
    // 徽标后的光晕
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = radial(g, cx, cy, S * 0.33, [[0, 'rgba(255,255,255,.55)'], [0.3, 'rgba(160,220,255,.28)'], [1, 'rgba(60,150,255,0)']]);
    g.fillRect(0, 0, w, h);
    g.restore();
    // 光点
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, r = S * (0.004 + rnd() * 0.02);
      g.fillStyle = radial(g, x, y, r, [[0, 'rgba(200,240,255,' + (0.15 + rnd() * 0.3) + ')'], [1, 'rgba(200,240,255,0)']]);
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
    // 徽标
    const fs = S * 0.3;
    if (NS.flag && !(o && o.noFlag)) {
      NS.flag.draw(g, cx - fs / 2, cy - fs / 2, fs, { glow: S * 0.05 });
      NS.flag.draw(g, cx - fs / 2, cy - fs / 2, fs);
    }
    vignette(g, w, h, 0.45);
  }

  /* ---------- 登录界面背景 ---------- */
  function logon(g, w, h) {
    const S = Math.min(w, h), rnd = OSSim.u.rng(11);
    g.fillStyle = radial(g, w * 0.5, h * 0.38, Math.hypot(w, h) * 0.62, [[0, '#2479cc'], [0.5, '#0f4a98'], [1, '#04214f']]);
    g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const x = w * (0.05 + rnd() * 0.9), wd = S * (0.04 + rnd() * 0.18), a = 0.025 + rnd() * 0.06;
      blurred(g, wd * 0.35, () => {
        g.save(); g.translate(x, h * 0.5); g.rotate(-0.42 + rnd() * 0.12);
        const lgx = g.createLinearGradient(0, -h, 0, h);
        lgx.addColorStop(0, 'rgba(160,220,255,0)'); lgx.addColorStop(0.35, 'rgba(170,225,255,' + a + ')'); lgx.addColorStop(0.75, 'rgba(170,225,255,' + a * 0.6 + ')'); lgx.addColorStop(1, 'rgba(160,220,255,0)');
        g.fillStyle = lgx; g.fillRect(-wd / 2, -h * 1.2, wd, h * 2.4);
        g.restore();
      });
    }
    // 顶部亮光
    g.fillStyle = radial(g, w * 0.5, -h * 0.1, w * 0.7, [[0, 'rgba(180,230,255,.35)'], [1, 'rgba(180,230,255,0)']]);
    g.fillRect(0, 0, w, h);
    g.restore();
    // 细光丝
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      g.strokeStyle = 'rgba(200,240,255,' + (0.025 + rnd() * 0.045) + ')'; g.lineWidth = 1 + rnd() * 2;
      const x0 = rnd() * w * 1.4 - w * 0.2;
      g.beginPath(); g.moveTo(x0, -10); g.quadraticCurveTo(x0 + w * 0.15, h * 0.5, x0 + w * (0.25 + rnd() * 0.2), h + 10); g.stroke();
    }
    g.restore();
    vignette(g, w, h, 0.5);
  }

  /* ---------- 极光 ---------- */
  function aurora(g, w, h) {
    const rnd = OSSim.u.rng(5), S = Math.min(w, h);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020b1c'); bg.addColorStop(0.6, '#06263a'); bg.addColorStop(1, '#0b3a3a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.2 + rnd() * 0.7) + ')'; const r = rnd() * 1.3 + 0.2; g.fillRect(rnd() * w, rnd() * h * 0.7, r, r); }
    g.save(); g.globalCompositeOperation = 'lighter';
    [['#3dffb0', 0.32, 0.0], ['#2fe08a', 0.26, 0.08], ['#7f6bff', 0.16, -0.06], ['#45d9ff', 0.18, 0.14]].forEach((c, k) => {
      blurred(g, S * 0.02, () => {
        for (let x = -20; x < w + 20; x += 3) {
          const y = h * (0.35 + c[2]) + Math.sin(x / w * 6 + k) * h * 0.08 + Math.sin(x / w * 17 + k * 2) * h * 0.02;
          const len = h * (0.18 + 0.12 * Math.sin(x / w * 9 + k));
          const lg = g.createLinearGradient(0, y - len, 0, y + 6);
          lg.addColorStop(0, rgba(c[0], 0)); lg.addColorStop(0.8, rgba(c[0], c[1] * (0.5 + 0.5 * Math.sin(x / 37 + k)))); lg.addColorStop(1, rgba(c[0], 0));
          g.fillStyle = lg; g.fillRect(x, y - len, 3, len + 6);
        }
      });
    });
    g.restore();
    // 山影
    g.fillStyle = '#020a10';
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 40) g.lineTo(x, h * 0.82 - Math.abs(Math.sin(x / w * 7.3)) * h * 0.08 - rnd() * h * 0.02);
    g.lineTo(w, h); g.fill();
    vignette(g, w, h, 0.4);
  }

  /* ---------- 黄昏湖畔 ---------- */
  function lake(g, w, h) {
    const rnd = OSSim.u.rng(3), hz = h * 0.62;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#1d2b5a'); sky.addColorStop(0.45, '#7a4a7a'); sky.addColorStop(0.8, '#f08a4a'); sky.addColorStop(1, '#ffd27a');
    g.fillStyle = sky; g.fillRect(0, 0, w, hz);
    g.fillStyle = radial(g, w * 0.62, hz * 0.93, h * 0.5, [[0, 'rgba(255,240,190,1)'], [0.08, 'rgba(255,220,140,.9)'], [0.3, 'rgba(255,160,90,.35)'], [1, 'rgba(255,120,60,0)']]);
    g.fillRect(0, 0, w, hz);
    // 云
    g.save(); g.globalAlpha = 0.5;
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w, y = hz * (0.2 + rnd() * 0.5), cw = w * (0.08 + rnd() * 0.2);
      blurred(g, 6, () => { g.fillStyle = 'rgba(255,' + (150 + rnd() * 60 | 0) + ',140,.5)'; g.beginPath(); g.ellipse(x, y, cw, h * 0.012 + rnd() * h * 0.01, 0, 0, Math.PI * 2); g.fill(); });
    }
    g.restore();
    // 山
    const ridge = (base, amp, col, seed) => {
      const r2 = OSSim.u.rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, hz);
      let y = base; for (let x = 0; x <= w + 20; x += 20) { y += (r2() - 0.5) * amp; y = Math.max(base - amp * 3, Math.min(hz, y)); g.lineTo(x, y); }
      g.lineTo(w, hz); g.closePath(); g.fill();
    };
    ridge(hz * 0.8, h * 0.03, '#4a3058', 9); ridge(hz * 0.9, h * 0.025, '#2a1d3a', 13);
    // 湖面
    const wat = g.createLinearGradient(0, hz, 0, h);
    wat.addColorStop(0, '#d9884a'); wat.addColorStop(0.3, '#6a4064'); wat.addColorStop(1, '#141a36');
    g.fillStyle = wat; g.fillRect(0, hz, w, h - hz);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let y = hz + 2; y < h; y += 3) {
      const t = (y - hz) / (h - hz), ww = w * (0.02 + t * 0.22) * (0.5 + rnd());
      g.fillStyle = 'rgba(255,200,130,' + (0.25 * (1 - t)) + ')'; g.fillRect(w * 0.62 - ww / 2 + (rnd() - 0.5) * 20, y, ww, 1.2);
    }
    g.restore();
    // 前景剪影
    g.fillStyle = '#0b0a18'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.86);
    g.quadraticCurveTo(w * 0.12, h * 0.8, w * 0.28, h * 0.9); g.quadraticCurveTo(w * 0.36, h * 0.95, w * 0.42, h); g.fill();
    for (let i = 0; i < 6; i++) { const x = w * (0.02 + i * 0.045), th = h * (0.12 + rnd() * 0.12); g.beginPath(); g.moveTo(x, h * 0.88); g.lineTo(x + w * 0.012, h * 0.88 - th); g.lineTo(x + w * 0.024, h * 0.88); g.fill(); }
    vignette(g, w, h, 0.35);
  }

  /* ---------- 星空 ---------- */
  function night(g, w, h) {
    const rnd = OSSim.u.rng(21);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#02030c'); bg.addColorStop(0.6, '#0b1640'); bg.addColorStop(1, '#203a6a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.5, h * 0.45); g.rotate(-0.5);
    g.globalCompositeOperation = 'lighter';
    blurred(g, Math.min(w, h) * 0.04, () => {
      const lg = g.createLinearGradient(0, -h * 0.12, 0, h * 0.12);
      lg.addColorStop(0, 'rgba(120,140,255,0)'); lg.addColorStop(0.5, 'rgba(200,190,255,.22)'); lg.addColorStop(1, 'rgba(120,140,255,0)');
      g.fillStyle = lg; g.fillRect(-w, -h * 0.12, w * 2, h * 0.24);
    });
    for (let i = 0; i < 900; i++) { const x = (rnd() - 0.5) * w * 2, y = (rnd() + rnd() + rnd() - 1.5) * h * 0.12; g.fillStyle = 'rgba(255,255,255,' + rnd() * 0.6 + ')'; g.fillRect(x, y, 1, 1); }
    g.restore();
    for (let i = 0; i < 500; i++) { const r = rnd() < 0.05 ? 1.8 : rnd() * 1.1 + 0.3; g.fillStyle = 'rgba(' + (200 + rnd() * 55 | 0) + ',' + (210 + rnd() * 45 | 0) + ',255,' + (0.3 + rnd() * 0.7) + ')'; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.85, r, 0, 7); g.fill(); }
    g.fillStyle = '#050812'; g.beginPath(); g.moveTo(0, h);
    let y = h * 0.85; for (let x = 0; x <= w + 30; x += 30) { y += (rnd() - 0.5) * h * 0.05; y = Math.max(h * 0.72, Math.min(h * 0.93, y)); g.lineTo(x, y); }
    g.lineTo(w, h); g.fill();
    vignette(g, w, h, 0.3);
  }

  /* ---------- 流光（抽象彩带） ---------- */
  function ribbons(g, w, h) {
    const S = Math.min(w, h);
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1a0a2e'); bg.addColorStop(0.5, '#2a1458'); bg.addColorStop(1, '#0a1a3e');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = 'lighter';
    const cols = ['#ff4fa0', '#ff9a3a', '#ffd84a', '#5ae0ff', '#7f6bff', '#4af0a0'];
    cols.forEach((c, k) => {
      for (let j = 0; j < 14; j++) {
        g.strokeStyle = rgba(c, 0.05 + j * 0.008); g.lineWidth = S * 0.004;
        g.beginPath();
        const off = (k * 14 + j) * S * 0.006;
        g.moveTo(-50, h * 0.75 + off);
        g.bezierCurveTo(w * 0.3, h * 0.2 + off, w * 0.55, h * 1.0 - off, w + 50, h * 0.3 + off * 0.5);
        g.stroke();
      }
    });
    g.restore();
    vignette(g, w, h, 0.5);
  }

  /* ---------- 沙丘 ---------- */
  function dunes(g, w, h) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, '#3a7fc8'); sky.addColorStop(1, '#bfe2f5');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const layers = [['#e9b46a', '#c27a34', 0.5], ['#f0c27a', '#b86a2a', 0.62], ['#f6cf8a', '#c0782f', 0.76], ['#fbdc9c', '#cf8a3e', 0.9]];
    layers.forEach((l, i) => {
      const y0 = h * l[2];
      const lg = g.createLinearGradient(0, y0 - h * 0.1, 0, h);
      lg.addColorStop(0, l[0]); lg.addColorStop(1, l[1]);
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) g.lineTo(x, y0 - Math.sin(x / w * (3 + i) + i * 1.7) * h * 0.06 - Math.sin(x / w * 11 + i) * h * 0.01);
      g.lineTo(w, h); g.fill();
      // 阴影脊线
      g.strokeStyle = 'rgba(120,60,20,.25)'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x <= w; x += 10) { const y = y0 - Math.sin(x / w * (3 + i) + i * 1.7) * h * 0.06 - Math.sin(x / w * 11 + i) * h * 0.01; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    });
    vignette(g, w, h, 0.25);
  }

  /* ---------- 和谐（蓝绿柔光） ---------- */
  function harmony(g, w, h) {
    const S = Math.min(w, h);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#05506a'); bg.addColorStop(1, '#0a2a4a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = 'lighter';
    [['#4ae0c8', 0.25, 0.3, 0.4], ['#7fe05a', 0.18, 0.7, 0.6], ['#3a9cff', 0.25, 0.5, 0.8]].forEach(c => {
      g.fillStyle = radial(g, w * c[2], h * c[3], S * 0.8, [[0, rgba(c[0], c[1])], [1, rgba(c[0], 0)]]);
      g.fillRect(0, 0, w, h);
    });
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = 'rgba(200,255,240,' + (0.03 + (k % 5) * 0.012) + ')'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(-20, h * 0.6 + k * 3);
      g.bezierCurveTo(w * 0.3, h * 0.3 + k * 6, w * 0.7, h * 0.9 - k * 4, w + 20, h * 0.4 + k * 2); g.stroke();
    }
    g.restore();
    vignette(g, w, h, 0.45);
  }

  const R = { win7, logon, aurora, lake, night, ribbons, dunes, harmony };
  function render(id, w, h, o) {
    const c = canvas(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)));
    (R[id] || win7)(c.getContext('2d'), c.width, c.height, o);
    return c;
  }
  const memo = Object.create(null);
  function url(id, w, h) {
    const k = id + ':' + w + 'x' + h;
    if (memo[k]) return memo[k];
    return (memo[k] = new Promise(res => {
      // 让出主线程，开机动画不卡
      setTimeout(() => { try { res(render(id, w, h).toDataURL('image/jpeg', 0.9)); } catch (e) { res(''); } }, 0);
    }));
  }
  NS.wallpapers = { list, render, url, has: id => !!R[id] };
})();
