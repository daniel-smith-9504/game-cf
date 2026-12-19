/* ===========================================================
   OSSim · Windows XP —— 程序化壁纸（Canvas，原创生成，不含任何原版图片）
   NS.WALLPAPERS：可选壁纸列表
   NS.genWallpaper(id, w, h) → Promise<canvas>   计算分块进行，不卡开机动画
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};

  /* ---------- 噪声 ---------- */
  function makeNoise(seed) {
    const rnd = OSSim.u.rng(seed);
    const p = new Uint8Array(512);
    const perm = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const gx = new Float32Array(16), gy = new Float32Array(16);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    function noise(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const X = xi & 255, Y = yi & 255;
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const aa = p[p[X] + Y] & 15, ab = p[p[X] + Y + 1] & 15, ba = p[p[X + 1] + Y] & 15, bb = p[p[X + 1] + Y + 1] & 15;
      const n00 = gx[aa] * xf + gy[aa] * yf, n10 = gx[ba] * (xf - 1) + gy[ba] * yf;
      const n01 = gx[ab] * xf + gy[ab] * (yf - 1), n11 = gx[bb] * (xf - 1) + gy[bb] * (yf - 1);
      const x1 = n00 + (n10 - n00) * u, x2 = n01 + (n11 - n01) * u;
      return (x1 + (x2 - x1) * v) * 0.7071 + 0.5; // ≈ 0..1
    }
    function fbm(x, y, oct) {
      let s = 0, a = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
      return s / n;
    }
    return { noise, fbm };
  }
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  function ramp(stops) { // [[t,'#rrggbb'],...] → f(t) → [r,g,b]
    const s = stops.map(([t, c]) => [t, hex(c)]);
    return function (t) {
      if (t <= s[0][0]) return s[0][1];
      for (let i = 1; i < s.length; i++) {
        if (t <= s[i][0]) {
          const k = (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), a = s[i - 1][1], b = s[i][1];
          return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
        }
      }
      return s[s.length - 1][1];
    };
  }
  const yieldFrame = () => new Promise(r => setTimeout(r, 0));

  /* ---------- 调色板 ---------- */
  const PAL = {
    day: {
      sky: ramp([[0, '#1a4fb8'], [0.18, '#2c66cc'], [0.36, '#4f8be0'], [0.5, '#86b4ec'], [0.6, '#b9d6f4']]),
      cloudLit: [255, 255, 255], cloudShade: [150, 172, 205], cloudDeep: [112, 136, 178],
      grass: ramp([[0, '#173f07'], [0.25, '#26600c'], [0.45, '#3a8414'], [0.62, '#55a21e'], [0.78, '#7dbd2c'], [0.9, '#a7d243'], [1, '#cfe56a']]),
      back: ramp([[0, '#2a5a1c'], [0.5, '#3f7a2a'], [1, '#6a9e48']]),
      haze: [196, 220, 245], hazeAmt: 0.22, grain: 1
    },
    dusk: {
      sky: ramp([[0, '#1d2458'], [0.2, '#3a3a7a'], [0.36, '#8a5a8a'], [0.48, '#e08a6a'], [0.6, '#ffc888']]),
      cloudLit: [255, 214, 170], cloudShade: [128, 98, 138], cloudDeep: [84, 70, 112],
      grass: ramp([[0, '#0d1f05'], [0.3, '#1d3a0a'], [0.55, '#36561a'], [0.75, '#6a7a26'], [0.9, '#b49a3a'], [1, '#e8c060']]),
      back: ramp([[0, '#2a2a3a'], [0.6, '#4a4a5a'], [1, '#7a6a7a']]),
      haze: [255, 190, 150], hazeAmt: 0.3, grain: 0.8
    }
  };

  /* ---------- 云 + 山坡（"蓝天草地"） ---------- */
  async function genHill(W, H, pal, seed, opt) {
    opt = opt || {};
    const N = makeNoise(seed || 7);
    const SC = 2; // 半分辨率计算
    const w = Math.ceil(W / SC), h = Math.ceil(H / SC);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    const img = g.createImageData(w, h); const d = img.data;
    const asp = W / H;
    // 山坡轮廓（归一化）
    const main = u => {
      let v = u < 0.34 ? 0.508 + 0.072 * Math.pow((0.34 - u) / 0.34, 2) : 0.508 + 0.19 * Math.pow((u - 0.34) / 0.66, 1.55);
      return v + 0.006 * (N.noise(u * 5 + 3, 1.7) - 0.5) + 0.003 * (N.noise(u * 17, 4.2) - 0.5);
    };
    const back = u => 0.622 - 0.028 * Math.exp(-Math.pow((u - 0.9) / 0.14, 2)) + 0.012 * (u - 0.6) + 0.004 * (N.noise(u * 7, 9.1) - 0.5);
    const noHill = !!opt.noHill;
    // 云：透视云层（越近地平线越扁越小）+ 覆盖度遮罩 + 多层噪声
    const hz = opt.horizon || 0.66;
    const cov = opt.coverage || [
      { u: 0.3, v: 0.16, r: 0.28, k: 1 }, { u: 0.8, v: 0.22, r: 0.2, k: 0.8 },
      { u: 0.55, v: 0.42, r: 0.3, k: 0.7 }, { u: 0.08, v: 0.45, r: 0.15, k: 0.55 }
    ];
    const cs = opt.cloudScale || 1;
    const dens = new Float32Array(w * h);
    let t0 = performance.now();
    const skyLimit = Math.min(h, Math.floor(h * (hz + 0.02)));
    for (let y = 0; y < skyLimit; y++) {
      const v = y / h;
      const Y = 1 / (hz - v + 0.05);
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const X = (u - 0.5) * asp * Y * 0.85;
        let m = 0;
        for (let i = 0; i < cov.length; i++) {
          const c = cov[i], dx = (u - c.u) * asp, dy = (v - c.v) * 1.6;
          m += c.k * Math.exp(-(dx * dx + dy * dy) / (c.r * c.r));
        }
        m += (N.fbm(u * 2 + 40, v * 2 + 40, 2) - 0.5) * 0.6;
        const wx = X * 3.4 * cs, wy = Y * 3.0 * cs;
        const q = N.fbm(wx * 0.6 + 7, wy * 0.6 + 3, 3);
        const n = N.fbm(wx + q * 1.3, wy * 1.0 + q * 0.9, 6);
        let dd = (n - 0.5) * 2.6 + m * 1.05 - 0.6;
        if (opt.cirrus !== 0) {
          const ci = N.fbm(X * 0.9 + 13, Y * 6, 4);
          dd = Math.max(dd, (ci - 0.62) * 1.2 * (1 - smooth(0.25, 0.5, v)) * (opt.cirrus == null ? 1 : opt.cirrus));
        }
        dd *= 1 - smooth(hz - 0.12, hz, v) * 0.6;
        dens[y * w + x] = dd > 0 ? Math.min(dd, 1.2) : 0;
      }
      if (performance.now() - t0 > 30) { await yieldFrame(); t0 = performance.now(); }
    }
    // 2) 天空 + 云着色 + 山坡
    const grassR = pal.grass, backR = pal.back;
    const L1 = Math.max(1, Math.round(w * 0.004)), L2 = Math.max(1, Math.round(h * 0.008));
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w, i = (y * w + x) * 4;
        // 天空
        let sk = pal.sky(v + 0.04 * (u - 0.5) * (1 - smooth(0.3, 0.6, v)));
        let r = sk[0], gg = sk[1], b = sk[2];
        const de = y < skyLimit ? dens[y * w + x] : 0;
        if (de > 0) {
          // 朝光源（左上）的光学厚度
          let od = 0;
          for (let k = 1; k <= 6; k++) {
            const sx = x - L1 * k, sy = y - L2 * k;
            if (sx >= 0 && sy >= 0) od += dens[sy * w + sx] * (1 - k * 0.1);
          }
          const lit = Math.exp(-od * 0.9) * 0.8 + 0.2 * (1 - smooth(0.2, 1.1, de));
          const a = smooth(0.0, 0.45, de);
          const deep = smooth(0.5, 1.2, de) * (1 - lit);
          let cr = pal.cloudShade[0] + (pal.cloudLit[0] - pal.cloudShade[0]) * lit;
          let cg = pal.cloudShade[1] + (pal.cloudLit[1] - pal.cloudShade[1]) * lit;
          let cb = pal.cloudShade[2] + (pal.cloudLit[2] - pal.cloudShade[2]) * lit;
          cr += (pal.cloudDeep[0] - cr) * deep * 0.6; cg += (pal.cloudDeep[1] - cg) * deep * 0.6; cb += (pal.cloudDeep[2] - cb) * deep * 0.6;
          // 薄云边缘透出天色
          const thin = 1 - smooth(0.0, 0.5, de);
          cr += (r - cr) * thin * 0.35; cg += (gg - cg) * thin * 0.35; cb += (b - cb) * thin * 0.35;
          r += (cr - r) * a; gg += (cg - gg) * a; b += (cb - b) * a;
        }
        if (!noHill) {
          const cm = main(u), cbk = back(u);
          if (v > cbk - 1 / h) {
            // 远山（背景）
            const covB = Math.min(1, (v - cbk) * h + 1);
            const t = Math.max(0, (v - cbk) / 0.08);
            const n = N.fbm(u * 18, v * 40, 3);
            const c = backR(clamp01(0.75 - t * 0.5 + (n - 0.5) * 0.4));
            const hzA = pal.hazeAmt * (1 - clamp01(t));
            const br = c[0] + (pal.haze[0] - c[0]) * hzA, bg = c[1] + (pal.haze[1] - c[1]) * hzA, bb = c[2] + (pal.haze[2] - c[2]) * hzA;
            r += (br - r) * covB; gg += (bg - gg) * covB; b += (bb - b) * covB;
          }
          if (v > cm - 1 / h) {
            const covA = Math.min(1, (v - cm) * h + 1);
            const dv = Math.max(0, (v - cm) / (1 - cm));
            let lum = 0.6;
            lum += 0.34 * Math.exp(-dv * 16) * (1 - 0.6 * smooth(0.55, 1, u));
            lum -= 0.22 * smooth(0.36, 0.95, u) * smooth(0.0, 0.5, dv);
            lum += (N.fbm(u * 3.2 + 5, v * 7, 4) - 0.5) * 0.42;
            lum -= 0.16 * Math.exp(-Math.pow((u - 0.66 + (dv - 0.6) * 0.55) / 0.2, 2)) * smooth(0.2, 0.8, dv);
            lum -= 0.12 * smooth(0.55, 1, dv);
            lum += 0.06 * Math.exp(-Math.pow((u - 0.18) / 0.2, 2)) * (1 - dv);
            const c = grassR(clamp01(lum));
            let hr0 = c[0], hg0 = c[1], hb0 = c[2];
            // 山脊天光边（背后是天空时）
            if (cm < cbk) {
              const edge = Math.exp(-((v - cm) * h) / 1.3) * (1 - smooth(cbk - 0.03, cbk, cm));
              hr0 += (pal.haze[0] - hr0) * edge * 0.35; hg0 += (pal.haze[1] - hg0) * edge * 0.35; hb0 += (pal.haze[2] - hb0) * edge * 0.35;
            }
            r += (hr0 - r) * covA; gg += (hg0 - gg) * covA; b += (hb0 - b) * covA;
          }
        }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
      if (performance.now() - t0 > 30) { await yieldFrame(); t0 = performance.now(); }
    }
    g.putImageData(img, 0, 0);
    // 3) 放大到全分辨率 + 草纹颗粒 + 天空抖动
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const o = out.getContext('2d');
    o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
    o.drawImage(cv, 0, 0, W, H);
    const big = o.getImageData(0, 0, W, H), bd = big.data;
    const hr = OSSim.u.rng((seed || 7) * 7 + 1);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W, i = (y * W + x) * 4;
        if (!noHill && v > Math.min(main(u), back(u)) + 0.001) {
          const mu = main(u), isMain = v > mu;
          const k = pal.grain * (0.4 + 0.6 * smooth(-2 / H, 2 / H, v - mu));
          const streak = (N.noise(x * 0.018, y * 0.55) - 0.5) * 26 + (N.noise(x * 0.09 + 50, y * 0.9) - 0.5) * 14;
          const gr = (hr() - 0.5) * 18;
          const dv = isMain ? (v - main(u)) / (1 - main(u)) : 0;
          const tuft = isMain ? (N.noise(x * 0.25, y * 0.08) - 0.5) * 16 * (0.3 + dv) : 0;
          const s = (streak + gr + tuft) * k;
          bd[i] = Math.max(0, Math.min(255, bd[i] + s * 0.75));
          bd[i + 1] = Math.max(0, Math.min(255, bd[i + 1] + s));
          bd[i + 2] = Math.max(0, Math.min(255, bd[i + 2] + s * 0.35));
        } else {
          const nn = (hr() - 0.5) * 2.2;
          bd[i] += nn; bd[i + 1] += nn; bd[i + 2] += nn;
        }
      }
      if (performance.now() - t0 > 30) { await yieldFrame(); t0 = performance.now(); }
    }
    o.putImageData(big, 0, 0);
    return out;
  }

  /* ---------- "碧波"：深蓝流光 ---------- */
  async function genWaves(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W * 0.3, H);
    bg.addColorStop(0, '#04174a'); bg.addColorStop(0.45, '#0a3a9a'); bg.addColorStop(1, '#0b5bd0');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * 0.72, H * 0.38, 10, W * 0.72, H * 0.38, W * 0.6);
    glow.addColorStop(0, 'rgba(120,200,255,.55)'); glow.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const R = OSSim.u.rng(91);
    for (let k = 0; k < 26; k++) {
      const y0 = H * (0.25 + R() * 0.6), amp = H * (0.08 + R() * 0.14), ph = R() * 6;
      g.beginPath();
      for (let x = -20; x <= W + 20; x += 8) {
        const y = y0 + Math.sin(x / W * Math.PI * (1.2 + R() * 0.02) + ph) * amp - x / W * H * 0.18;
        x < 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.strokeStyle = 'rgba(' + (150 + R() * 100 | 0) + ',' + (210 + R() * 45 | 0) + ',255,' + (0.05 + R() * 0.16).toFixed(2) + ')';
      g.lineWidth = 1 + R() * (k % 5 === 0 ? 30 : 4);
      g.filter = k % 5 === 0 ? 'blur(14px)' : 'blur(.6px)';
      g.stroke();
      if (k % 6 === 5) await yieldFrame();
    }
    g.filter = 'none';
    const vg = g.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,40,.45)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }

  NS.WALLPAPERS = [
    { id: 'bliss', name: '蓝天草地', file: '蓝天草地.jpg', gen: (w, h) => genHill(w, h, PAL.day, 7) },
    { id: 'dusk', name: '草原暮色', file: '草原暮色.jpg', gen: (w, h) => genHill(w, h, PAL.dusk, 19) },
    { id: 'sky', name: '晴空', file: '晴空.jpg', gen: (w, h) => genHill(w, h, Object.assign({}, PAL.day, { sky: ramp([[0, '#1a4fb8'], [0.4, '#3d7ad8'], [1, '#a8ccf2']]) }), 23, {
      noHill: true, cirrus: 0.6, horizon: 1.05, cloudScale: 0.8,
      coverage: [{ u: 0.25, v: 0.4, r: 0.3, k: 1 }, { u: 0.7, v: 0.65, r: 0.35, k: 1 }, { u: 0.85, v: 0.2, r: 0.2, k: 0.8 }]
    }) },
    { id: 'azul', name: '碧波', file: '碧波.jpg', gen: (w, h) => genWaves(w, h) }
  ];
  NS.genWallpaper = function (id, w, h) {
    const wp = NS.WALLPAPERS.find(x => x.id === id) || NS.WALLPAPERS[0];
    return wp.gen(w || 1600, h || 1000);
  };
})();
