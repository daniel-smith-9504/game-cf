/* ===========================================================
   Win11 · "绽放"（Bloom）壁纸：Canvas 程序化绘制（不使用任何原版图片）
   一朵由多层半透明、带卷边的蓝色丝带状花瓣组成的花；浅色 / 深色两套配色，另有锁屏用的侧向构图
   NS.drawBloom(W, H, { dark, lock }) → canvas
   性能：用 CPU 画布（willReadFrequently，避免首次 GPU 预热的几百毫秒），不用逐瓣 shadowBlur；
         整朵花的投影先在 1/8 分辨率的小画布上画剪影再模糊放大。2560×1600 约 100ms（含 JPEG 编码）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};

  const PAL = {
    l: {
      bg: ['#e6eef8', '#d2e0f1', '#b6cde9'], halo: 'rgba(250,252,255,.95)', shadow: 'rgba(30,72,170,.40)',
      body: ['#0424a6', '#0b4ee2', '#2884fa', '#5cb0ff'], shade: 'rgba(0,10,90,.55)', hi: 'rgba(205,236,255,.3)',
      sheen: 'rgba(190,228,255,.3)', curl: ['rgba(230,246,255,.72)', 'rgba(150,210,255,0)'],
      rim: 'rgba(255,255,255,.95)', rim2: 'rgba(220,240,255,.5)', core: 'rgba(1,16,120,.85)', crease: 'rgba(255,255,255,.3)', alpha: 0.86
    },
    d: {
      bg: ['#080d20', '#04081a', '#010208'], halo: 'rgba(20,60,190,.26)', shadow: 'rgba(0,0,6,.8)',
      body: ['#020950', '#0933c2', '#1d6cff', '#55aeff'], shade: 'rgba(0,2,30,.66)', hi: 'rgba(120,200,255,.3)',
      sheen: 'rgba(100,180,255,.28)', curl: ['rgba(160,220,255,.72)', 'rgba(60,150,255,0)'],
      rim: 'rgba(170,225,255,1)', rim2: 'rgba(100,170,255,.5)', core: 'rgba(0,4,56,.9)', crease: 'rgba(150,210,255,.3)', alpha: 0.88
    }
  };
  const D = Math.PI / 180;

  /* 花瓣外形（局部坐标：根部在原点，花瓣朝 -y；L 长，w 半宽，b 头部顺时针偏移）：
     根部收窄、上部变宽、圆头——像一段弯曲的丝带；头部略向迎光侧（右）抬高，带一点扭转感 */
  function outline(g, L, w, b) {
    g.moveTo(0, 0);
    g.bezierCurveTo(w * 0.55, -L * 0.08, w * 1.04 + b * 0.25, -L * 0.36, w * 0.98 + b * 0.62, -L * 0.74);
    g.bezierCurveTo(w * 0.96 + b * 0.8, -L * 0.94, w * 0.62 + b, -L * 1.03, w * 0.12 + b, -L * 1.02);
    g.bezierCurveTo(-w * 0.45 + b, -L * 1.01, -w * 0.96 + b * 0.75, -L * 0.88, -w * 0.97 + b * 0.6, -L * 0.66);
    g.bezierCurveTo(-w * 1.0 + b * 0.25, -L * 0.36, -w * 0.55, -L * 0.08, 0, 0);
  }
  /* 卷边内侧那条线（外侧边界画到花瓣外面，靠裁剪得到精确边缘） */
  function curlInner(g, L, w, b, cw) {
    g.moveTo(w * 0.82, -L * 0.26);
    g.bezierCurveTo(w * 1.0 - cw * 0.7 + b * 0.25, -L * 0.42, w - cw + b * 0.62, -L * 0.66, w * 0.7 - cw * 0.9 + b * 0.8, -L * 0.86);
    g.bezierCurveTo(w * 0.45 - cw * 0.6 + b * 0.9, -L * 0.96, w * 0.1 + b, -L * 1.0, -w * 0.2 + b, -L * 1.04);
  }

  function petal(g, p, S, pal) {
    const L = p.L * S, w = p.w * L, b = p.b * w, s = 1;   // 迎光侧固定在右（顺时针旋向的外缘）
    g.save();
    g.rotate(p.a * D);
    g.beginPath(); outline(g, L, w, b);
    // 1) 主体：根部深蓝 → 头部浅蓝，半透明（重叠处更深，能看出后面花瓣的轮廓）
    const lg = g.createLinearGradient(0, 0, b * 0.8, -L);
    lg.addColorStop(0, pal.body[0]); lg.addColorStop(0.36, pal.body[1]); lg.addColorStop(0.76, pal.body[2]); lg.addColorStop(1, pal.body[3]);
    g.globalAlpha = pal.alpha * (p.o || 1); g.fillStyle = lg; g.fill(); g.globalAlpha = 1;
    g.save(); g.clip();
    // 2) 横向明暗：垂直于花瓣轴线，背光侧暗、偏亮侧有一道柔和高光（丝带的弧面）
    const len = Math.hypot(b, L), px = L / len, py = b / len, mx = b * 0.5, my = -L * 0.55;
    const xg = g.createLinearGradient(mx - px * w * s * 1.1, my - py * w * s * 1.1, mx + px * w * s * 1.1, my + py * w * s * 1.1);
    xg.addColorStop(0, pal.shade); xg.addColorStop(0.42, 'rgba(0,0,0,0)'); xg.addColorStop(0.64, pal.hi); xg.addColorStop(0.9, 'rgba(255,255,255,.04)'); xg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = xg; g.fillRect(-w * 1.5 - Math.abs(b), -L * 1.1, w * 3 + Math.abs(b) * 2, L * 1.15);
    // 3) 丝绸光泽：沿亮侧的一条长椭圆柔光
    g.save(); g.translate(w * 0.3 * s + b * 0.55, -L * 0.64); g.rotate(Math.atan2(b, L) * 0.8); g.scale(0.36, 1);
    const sg = g.createRadialGradient(0, 0, 0, 0, 0, L * 0.4);
    sg.addColorStop(0, pal.sheen); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, L * 0.4, 0, 7); g.fill(); g.restore();
    // 4) 卷边：迎光一侧的边缘连同圆头翻过来，露出更亮的背面；内侧一条折痕阴影
    if (p.curl) {
      const cw = w * p.curl;
      g.beginPath(); curlInner(g, L, w, b, cw);
      g.lineTo(-w * 0.2 + b, -L * 1.3); g.lineTo(w * 1.8 + b, -L * 1.1); g.lineTo(w * 1.6, -L * 0.2); g.closePath();
      const cg = g.createLinearGradient(w * 1.0 + b * 0.62, -L * 0.8, w - cw * 1.3 + b * 0.5, -L * 0.62);
      cg.addColorStop(0, pal.curl[0]); cg.addColorStop(1, pal.curl[1]);
      g.fillStyle = cg; g.fill();
      g.beginPath(); curlInner(g, L, w, b, cw);
      g.strokeStyle = pal.crease; g.lineWidth = Math.max(1, S * 0.004); g.stroke();
    }
    // 5) 花心加深
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, Math.min(L * 0.42, S * 0.3));
    rg.addColorStop(0, pal.core); rg.addColorStop(0.45, pal.core.replace(/[\d.]+\)$/, '.35)')); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(-w * 1.3, -L * 0.52, w * 2.6, L * 0.56);
    g.restore();
    // 6) 边缘亮线：根部透明，越往外越亮
    const eg = g.createLinearGradient(0, 0, b, -L);
    eg.addColorStop(0, 'rgba(255,255,255,0)'); eg.addColorStop(0.4, 'rgba(255,255,255,0)'); eg.addColorStop(0.8, pal.rim2); eg.addColorStop(1, pal.rim);
    g.lineWidth = Math.max(1, S * 0.0026); g.strokeStyle = eg;
    g.beginPath(); outline(g, L, w, b); g.stroke();
    g.restore();
  }

  /* 花瓣表（从后往前画，同一层按角度顺序画，后画的压住前一片 → 螺旋交叠）：
     a 角度（0 = 向上，顺时针），L 长度，w 半宽/长度，b 头部顺时针偏移（× 半宽），curl 卷边宽，o 不透明度系数；
     各片的角度间隔、长短、宽窄都略有出入，整朵花不完全对称 */
  const PETALS = [
    // 后排：大而舒展
    { a: -158, L: .86, w: .46, b: .46, curl: .22 }, { a: -110, L: .98, w: .47, b: .42, curl: .24 }, { a: -61, L: 1.06, w: .45, b: .4, curl: .22 },
    { a: -13, L: 1.1, w: .44, b: .38, curl: .22 }, { a: 36, L: 1.04, w: .46, b: .42, curl: .24 }, { a: 85, L: .97, w: .47, b: .44, curl: .22 },
    { a: 132, L: .86, w: .48, b: .46, curl: .22 },
    // 中排
    { a: -132, L: .74, w: .52, b: .4, curl: .22 }, { a: -82, L: .82, w: .5, b: .38, curl: .22 }, { a: -34, L: .86, w: .5, b: .36, curl: .22 },
    { a: 15, L: .84, w: .5, b: .38, curl: .22 }, { a: 64, L: .78, w: .52, b: .4, curl: .22 }, { a: 110, L: .7, w: .53, b: .42, curl: .2 },
    // 前排：短、宽，裹住花心
    { a: -104, L: .52, w: .58, b: .36, curl: .22, o: .96 }, { a: -46, L: .58, w: .56, b: .34, curl: .22 }, { a: 10, L: .58, w: .56, b: .34, curl: .22 },
    { a: 66, L: .52, w: .58, b: .36, curl: .22 }, { a: 160, L: .42, w: .62, b: .38, curl: .2, o: .95 }
  ];

  function layout(W, H, lock) {
    const S = Math.min(W / 1.6, H) * (lock ? 0.55 : 0.45);
    return { S, cx: W * (lock ? 0.54 : 0.5), cy: H * (lock ? 0.64 : 0.56), rot: lock ? -0.22 : -0.04, sy: 0.86 };
  }
  function place(g, f) { g.translate(f.cx, f.cy); if (f.rot) g.rotate(f.rot); g.scale(1, f.sy); }
  function canvas(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  }

  NS.drawBloom = function (W, H, o) {
    o = o || {};
    const pal = PAL[o.dark ? 'd' : 'l'], f = layout(W, H, o.lock);
    const [c, g] = canvas(W, H);
    // 背景 + 花后面的光晕
    const bg = g.createLinearGradient(0, 0, W * 0.35, H);
    bg.addColorStop(0, pal.bg[0]); bg.addColorStop(0.55, pal.bg[1]); bg.addColorStop(1, pal.bg[2]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const halo = g.createRadialGradient(f.cx, f.cy - f.S * 0.2, 0, f.cx, f.cy - f.S * 0.2, f.S * 1.7);
    halo.addColorStop(0, pal.halo); halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    // 整朵花的柔和投影：1/8 分辨率剪影 → 模糊 → 放大贴到下方
    const k = 8, sw = Math.ceil(W / k), sh = Math.ceil(H / k);
    const [sc, sg] = canvas(sw, sh);
    sg.scale(1 / k, 1 / k); place(sg, f); sg.fillStyle = '#000';
    PETALS.forEach(p => { const L = p.L * f.S, w = p.w * L; sg.save(); sg.rotate(p.a * D); sg.beginPath(); outline(sg, L, w, p.b * w); sg.fill(); sg.restore(); });
    const [bc, bg2] = canvas(sw, sh);
    bg2.filter = 'blur(' + Math.max(2, f.S * 0.05 / k) + 'px)'; bg2.drawImage(sc, 0, 0);
    bg2.filter = 'none'; bg2.globalCompositeOperation = 'source-in'; bg2.fillStyle = pal.shadow; bg2.fillRect(0, 0, sw, sh);
    g.imageSmoothingQuality = 'high';
    g.drawImage(bc, 0, f.S * 0.05, W, H);
    // 花瓣
    g.save(); place(g, f);
    PETALS.forEach(p => petal(g, p, f.S, pal));
    g.restore();
    return c;
  };
})();
