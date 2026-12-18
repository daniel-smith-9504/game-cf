/* OSSim · Ubuntu —— 自绘美术：圆环标志、壁纸（矢量生成）、Firefox 风格图标、头像、示例图片
   全部为原创 SVG，不含 Canonical / Mozilla 原版素材 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const art = NS.art = {};
  const svgUrl = OSSim.u.svgUrl;

  /* ---------- 圆环标志（三个"朋友"围成一圈） ----------
     color 前景色；bg 可选底色（圆角方块 tag） */
  art.cof = function (o) {
    o = o || {};
    const c = o.color || '#fff';
    const id = 'cof' + Math.random().toString(36).slice(2, 7);
    const R = 25.2, sw = 7.6, d = 35.2, rh = 8.4, gap = 3.6;
    const heads = [180, 60, -60].map(a => [50 + d * Math.cos(a * Math.PI / 180), 50 - d * Math.sin(a * Math.PI / 180)]);
    const cut = heads.map(h => '<circle cx="' + h[0].toFixed(2) + '" cy="' + h[1].toFixed(2) + '" r="' + (rh + gap) + '" fill="#000"/>').join('');
    const bg = o.bg ? '<rect x="0" y="0" width="100" height="100" rx="' + (o.radius || 22) + '" fill="' + o.bg + '"/>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"' + (o.size ? ' width="' + o.size + '" height="' + o.size + '"' : '') + '>' + bg +
      '<defs><mask id="' + id + '"><rect width="100" height="100" fill="#fff"/>' + cut + '</mask></defs>' +
      '<g transform="' + (o.bg ? 'translate(50 50) scale(.74) translate(-50 -50)' : '') + '">' +
      '<circle cx="50" cy="50" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '" mask="url(#' + id + ')"/>' +
      heads.map(h => '<circle cx="' + h[0].toFixed(2) + '" cy="' + h[1].toFixed(2) + '" r="' + rh + '" fill="' + c + '"/>').join('') +
      '</g></svg>';
  };

  /* ---------- Firefox 风格化图标（原创：橙色火焰狐尾环绕紫色球体） ---------- */
  art.firefox = function () {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' +
      '<defs>' +
      '<radialGradient id="ffg" cx="58%" cy="40%" r="62%"><stop offset="0" stop-color="#9b5cf6"/><stop offset=".55" stop-color="#5b2bbf"/><stop offset="1" stop-color="#2d1673"/></radialGradient>' +
      '<linearGradient id="fft" x1=".85" y1=".05" x2=".15" y2=".95"><stop offset="0" stop-color="#ffe14d"/><stop offset=".28" stop-color="#ffa531"/><stop offset=".62" stop-color="#ff5636"/><stop offset="1" stop-color="#e3176a"/></linearGradient>' +
      '<linearGradient id="ffh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a6" stop-opacity=".95"/><stop offset="1" stop-color="#ffb93a" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<circle cx="66" cy="62" r="40" fill="url(#ffg)"/>' +
      '<path d="M66 30c-9 2-15 9-16 17 6-5 15-6 21-2 6 4 8 12 5 18" fill="none" stroke="#c9b6ff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M104 30c7 10 11 23 9 37-3 27-26 49-54 49-27 0-49-21-51-47-1-15 4-28 11-37-1 7 1 14 4 18 1-12 8-23 17-29-3 9-1 17 5 22 6-11 19-17 31-15-12 3-20 13-20 24 0 13 11 24 25 24 14 0 26-11 26-25 0-6-2-11-5-15 6 3 10 8 12 14 2-10 0-21-6-30-1-2-3-4-4-6 5 2 10 6 13 10-1-5-3-9-6-12z" fill="url(#fft)"/>' +
      '<path d="M20 52c-3 6-4 12-4 18 1 4 2 8 4 11-1-11 2-21 8-29-3 0-6 0-8 0z" fill="url(#ffh)"/>' +
      '<path d="M86 22c8 2 15 6 20 12-6-2-12-2-17 0 1-4 0-8-3-12z" fill="#ffd23f"/>' +
      '</svg>';
  };

  /* ---------- 默认头像（灰色圆 + 人像） ---------- */
  art.avatar = function (o) {
    o = o || {};
    const bg = o.bg || '#9a9996', fg = o.fg || '#f6f5f4';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><clipPath id="avc"><circle cx="48" cy="48" r="48"/></clipPath></defs>' +
      '<g clip-path="url(#avc)"><rect width="96" height="96" fill="' + bg + '"/>' +
      '<circle cx="48" cy="38" r="17" fill="' + fg + '"/><path d="M14 96c2-20 16-32 34-32s32 12 34 32z" fill="' + fg + '"/></g></svg>';
  };

  /* ---------- 壁纸 ---------- */
  function rnd(seed) { return OSSim.u.rng(seed); }
  function wave(y0, amp, ph, freq, W, H, r, bottom) {
    // 平滑波浪带：从左到右的三次贝塞尔曲线
    const n = 6, step = W / (n - 1);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = -60 + i * (step + 24);
      pts.push([x, y0 + Math.sin(ph + i * freq) * amp + (r() - .5) * amp * .4 - i * (bottom || 0)]);
    }
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 1; i < n; i++) {
      const p0 = pts[i - 1], p1 = pts[i], cx = (p1[0] - p0[0]) * .5;
      d += ' C' + (p0[0] + cx).toFixed(1) + ' ' + p0[1].toFixed(1) + ' ' + (p1[0] - cx).toFixed(1) + ' ' + p1[1].toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
    }
    return d;
  }

  const WP = {};
  /* Noble（默认）：茄紫 → 品红 → 橙 的流动丝带 */
  WP.noble = function (dark) {
    const r = rnd(2404);
    const W = 1920, H = 1080;
    const bg = dark
      ? ['#12020d', '#2a0722', '#4a0f3a', '#7a1f45', '#a8371f']
      : ['#2c001e', '#5e1a52', '#9a2f6b', '#d9483a', '#f58a3c'];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' + bg.map((c, i) => '<stop offset="' + (i / (bg.length - 1)).toFixed(2) + '" stop-color="' + c + '"/>').join('') + '</linearGradient>' +
      '<radialGradient id="g1" cx=".78" cy=".82" r=".55"><stop offset="0" stop-color="' + (dark ? '#8a3420' : '#ffb35c') + '" stop-opacity="' + (dark ? .35 : .7) + '"/><stop offset="1" stop-color="#ff7a3c" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="g2" cx=".18" cy=".2" r=".5"><stop offset="0" stop-color="' + (dark ? '#3d0d3a' : '#7b2a8f') + '" stop-opacity=".8"/><stop offset="1" stop-color="#3a0b33" stop-opacity="0"/></radialGradient>' +
      (dark ? '<linearGradient id="r1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a0a28"/><stop offset=".5" stop-color="#5e1a42"/><stop offset="1" stop-color="#9a3a22"/></linearGradient>' : '<linearGradient id="r1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b1d62"/><stop offset=".5" stop-color="#c2346b"/><stop offset="1" stop-color="#ff8f45"/></linearGradient>') +
      (dark ? '<linearGradient id="r2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a0418"/><stop offset=".55" stop-color="#45112f"/><stop offset="1" stop-color="#7a2a1a"/></linearGradient>' : '<linearGradient id="r2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3d0a36"/><stop offset=".55" stop-color="#8e2763"/><stop offset="1" stop-color="#f0633a"/></linearGradient>') +
      '<linearGradient id="r3" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#ffb06a" stop-opacity=".0"/><stop offset=".6" stop-color="#ffc58a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe0b8" stop-opacity=".9"/></linearGradient>' +
      '<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>' +
      '<filter id="soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#bg)"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#g2)"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#g1)"/>';
    // 远处柔光丝带
    const ribbons = [
      { y: 760, a: 70, ph: .3, f: .9, fill: 'url(#r2)', op: dark ? .5 : .55, rise: 70, blur: 'soft' },
      { y: 700, a: 60, ph: 1.4, f: .8, fill: 'url(#r1)', op: dark ? .45 : .6, rise: 85 },
      { y: 820, a: 55, ph: 2.2, f: 1.0, fill: 'url(#r2)', op: dark ? .55 : .7, rise: 60 },
      { y: 900, a: 45, ph: .8, f: 1.1, fill: 'url(#r1)', op: dark ? .45 : .55, rise: 40 }
    ];
    ribbons.forEach(rb => {
      const top = wave(rb.y, rb.a, rb.ph, rb.f, W, H, r, rb.rise);
      s += '<path d="' + top + ' L' + (W + 80) + ' ' + (H + 40) + ' L-60 ' + (H + 40) + ' Z" fill="' + rb.fill + '" opacity="' + rb.op + '"' + (rb.blur ? ' filter="url(#' + rb.blur + ')"' : '') + '/>';
    });
    // 丝带高光边线（等高线风格）
    for (let i = 0; i < 26; i++) {
      const y = 640 + i * 15, a = 50 + i * 1.6, ph = .9 + i * .07;
      const d = wave(y, a, ph, .85, W, H, rnd(77 + i), 80 - i);
      const op = (dark ? .05 : .08) + .1 * Math.sin(i / 25 * Math.PI);
      s += '<path d="' + d + '" fill="none" stroke="' + (i % 3 ? '#ffd2b0' : '#ffffff') + '" stroke-opacity="' + op.toFixed(3) + '" stroke-width="' + (i % 5 === 0 ? 1.6 : 1) + '"/>';
    }
    // 右下高光弧
    s += '<path d="' + wave(870, 40, 1.9, 1.0, W, H, rnd(5), 50) + ' L' + (W + 80) + ' ' + (H + 40) + ' L-60 ' + (H + 40) + ' Z" fill="url(#r3)" opacity="' + (dark ? .12 : .55) + '"/>';
    // 漂浮光点
    const rr = rnd(9);
    for (let i = 0; i < 46; i++) {
      const x = rr() * W, y = 120 + rr() * 820, rad = .8 + rr() * 2.4;
      s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + rad.toFixed(1) + '" fill="#fff" opacity="' + ((dark ? .12 : .18) + rr() * .3).toFixed(2) + '"/>';
    }
    // 中央柔和光晕
    s += '<ellipse cx="1180" cy="420" rx="520" ry="260" fill="' + (dark ? '#5a1a4a' : '#e0567a') + '" opacity="' + (dark ? .18 : .16) + '" filter="url(#soft)"/>';
    s += '</svg>';
    return s;
  };
  /* 群山暮色 */
  WP.dusk = function (dark) {
    const W = 1920, H = 1080;
    const sky = dark ? ['#0d0b1f', '#2b1846', '#6d2a5a', '#b9504a'] : ['#2a1b54', '#6a2c7a', '#d2557a', '#ffb07a'];
    const layers = dark
      ? ['#3a1d4a', '#2a1538', '#1d0f29', '#12091b', '#09050e']
      : ['#8a3b78', '#6b2b66', '#4e1f52', '#33153c', '#1d0c24'];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">' + sky.map((c, i) => '<stop offset="' + (i / (sky.length - 1) * .78).toFixed(2) + '" stop-color="' + c + '"/>').join('') + '</linearGradient>' +
      '<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2d6"/><stop offset=".35" stop-color="#ffc98a"/><stop offset="1" stop-color="#ff9a6a" stop-opacity="0"/></radialGradient>' +
      '</defs><rect width="' + W + '" height="' + H + '" fill="url(#sk)"/>' +
      '<circle cx="1260" cy="610" r="300" fill="url(#sun)" opacity="' + (dark ? .45 : .85) + '"/>' +
      '<circle cx="1260" cy="610" r="78" fill="#fff4e0" opacity="' + (dark ? .5 : .95) + '"/>';
    const r = rnd(31);
    layers.forEach((c, li) => {
      const base = 560 + li * 95;
      let d = 'M-20 ' + H + ' L-20 ' + base;
      let x = -20;
      while (x < W + 40) {
        const w = 120 + r() * 220, peak = base - (60 + r() * (180 - li * 20));
        d += ' L' + (x + w * .5).toFixed(0) + ' ' + peak.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + (base - r() * 40).toFixed(0);
        x += w;
      }
      d += ' L' + (W + 40) + ' ' + H + ' Z';
      s += '<path d="' + d + '" fill="' + c + '" stroke="' + c + '" stroke-linejoin="round" stroke-width="14"/>';
    });
    const rr = rnd(3);
    for (let i = 0; i < 70; i++) s += '<circle cx="' + (rr() * W).toFixed(0) + '" cy="' + (rr() * 420).toFixed(0) + '" r="' + (.6 + rr() * 1.4).toFixed(1) + '" fill="#fff" opacity="' + ((dark ? .5 : .25) * rr()).toFixed(2) + '"/>';
    return s + '</svg>';
  };
  /* 几何晶格（低多边形） */
  WP.lattice = function (dark) {
    const W = 1920, H = 1080, cols = 16, rows = 10;
    const r = rnd(1717);
    const pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const jx = (i > 0 && i < cols) ? (r() - .5) * 90 : 0, jy = (j > 0 && j < rows) ? (r() - .5) * 80 : 0;
      pts.push([i * W / cols + jx, j * H / rows + jy]);
    }
    const P = (i, j) => pts[j * (cols + 1) + i];
    const c0 = dark ? [26, 8, 30] : [70, 12, 60], c1 = dark ? [120, 40, 30] : [233, 84, 32], c2 = dark ? [60, 14, 60] : [160, 40, 110];
    const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      const tris = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      tris.forEach(t => {
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3 / W, cy = (t[0][1] + t[1][1] + t[2][1]) / 3 / H;
        const g = Math.min(1, Math.max(0, cx * .7 + cy * .55 - .15 + (r() - .5) * .12));
        let col = g < .5 ? mix(c0, c2, g * 2) : mix(c2, c1, (g - .5) * 2);
        const l = 1 + (r() - .5) * .12;
        col = col.map(v => Math.max(0, Math.min(255, Math.round(v * l))));
        s += '<path d="M' + t.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join('L') + 'Z" fill="rgb(' + col.join(',') + ')" stroke="rgb(' + col.join(',') + ')" stroke-width="1"/>';
      });
    }
    return s + '</svg>';
  };
  /* 青色海浪 */
  WP.tide = function (dark) {
    const W = 1920, H = 1080;
    const bg = dark ? ['#041a24', '#08303f', '#0d4a55'] : ['#0b3954', '#087e8b', '#7fd1c8'];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<linearGradient id="t" x1="0" y1="0" x2=".4" y2="1">' + bg.map((c, i) => '<stop offset="' + (i / 2) + '" stop-color="' + c + '"/>').join('') + '</linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#t)"/>';
    for (let i = 0; i < 9; i++) {
      const y = 380 + i * 80;
      const d = wave(y, 60 - i * 3, i * .6, .9, W, H, rnd(40 + i), 30);
      const light = dark ? 20 + i * 4 : 40 + i * 6;
      s += '<path d="' + d + ' L' + (W + 80) + ' ' + (H + 40) + ' L-60 ' + (H + 40) + ' Z" fill="hsl(' + (190 - i * 4) + ',60%,' + light + '%)" opacity="' + (.35 + i * .05).toFixed(2) + '"/>';
      s += '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity="' + (dark ? .08 : .18) + '" stroke-width="1.4"/>';
    }
    return s + '</svg>';
  };
  /* 暖阳同心弧 */
  WP.sunrise = function (dark) {
    const W = 1920, H = 1080;
    const cols = dark
      ? ['#1a0a06', '#3a1408', '#5c1d0b', '#7d2a10', '#9d3a16', '#b54c1f', '#c9622c']
      : ['#ffefd6', '#ffd29a', '#ffb36b', '#ff8f45', '#f26a2e', '#e95420', '#c4401b'];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><rect width="' + W + '" height="' + H + '" fill="' + (dark ? '#2a1008' : '#fff6ea') + '"/>';
    for (let i = cols.length - 1; i >= 0; i--) {
      const rr = 260 + i * 210;
      s += '<circle cx="1500" cy="1180" r="' + rr + '" fill="' + cols[cols.length - 1 - i] + '"/>';
    }
    return s + '</svg>';
  };
  /* 茄紫经典 */
  WP.aubergine = function (dark) {
    const W = 1920, H = 1080;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<radialGradient id="a" cx=".3" cy=".3" r="1"><stop offset="0" stop-color="' + (dark ? '#3b0f33' : '#77216f') + '"/><stop offset=".6" stop-color="' + (dark ? '#1e061a' : '#4a0d3e') + '"/><stop offset="1" stop-color="' + (dark ? '#0d020b' : '#2c001e') + '"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#a)"/>';
    const r = rnd(808);
    for (let i = 0; i < 18; i++) {
      const cx = r() * W, cy = r() * H, rad = 40 + r() * 260;
      s += '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + rad.toFixed(0) + '" fill="none" stroke="#fff" stroke-opacity="' + (.03 + r() * .06).toFixed(3) + '" stroke-width="' + (1 + r() * 10).toFixed(1) + '"/>';
    }
    return s + '</svg>';
  };

  art.wallpapers = [
    { id: 'noble', name: '暮光丝带（默认）', fn: WP.noble },
    { id: 'dusk', name: '群山暮色', fn: WP.dusk },
    { id: 'lattice', name: '晶格', fn: WP.lattice },
    { id: 'tide', name: '潮汐', fn: WP.tide },
    { id: 'sunrise', name: '暖阳', fn: WP.sunrise },
    { id: 'aubergine', name: '茄紫', fn: WP.aubergine }
  ];
  const wpCache = {};
  art.wallpaperSvg = function (id, dark) {
    const k = id + (dark ? ':d' : ':l');
    if (wpCache[k]) return wpCache[k];
    const w = art.wallpapers.find(x => x.id === id) || art.wallpapers[0];
    return (wpCache[k] = w.fn(!!dark));
  };
  art.wallpaperUrl = function (id, dark) { return svgUrl(art.wallpaperSvg(id, dark)); };

  /* ---------- 示例图片（给 ~/图片 用） ---------- */
  art.samplePictures = function () {
    const out = {};
    out['湖畔清晨.svg'] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5fc"/><stop offset=".6" stop-color="#e0c3fc"/><stop offset="1" stop-color="#ffe5c4"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c9f0"/><stop offset="1" stop-color="#5d7fb8"/></linearGradient></defs>' +
      '<rect width="1600" height="620" fill="url(#s)"/><circle cx="1150" cy="430" r="70" fill="#fff6dc"/>' +
      '<path d="M0 560 L180 380 L320 500 L520 300 L760 540 L900 430 L1080 560 L1260 400 L1420 520 L1600 420 L1600 620 L0 620Z" fill="#7d8fc4"/>' +
      '<path d="M0 600 L240 470 L420 580 L640 450 L860 600 L1120 500 L1340 610 L1600 520 L1600 640 L0 640Z" fill="#56689e"/>' +
      '<rect y="620" width="1600" height="380" fill="url(#w)"/><g fill="#fff" opacity=".35"><rect x="1080" y="660" width="140" height="4" rx="2"/><rect x="1110" y="690" width="90" height="3" rx="1.5"/><rect x="1130" y="716" width="60" height="3" rx="1.5"/><rect x="300" y="780" width="220" height="3" rx="1.5"/><rect x="900" y="880" width="300" height="3" rx="1.5"/></g>' +
      '<path d="M0 1000 L0 900 Q 120 860 260 900 T 520 920 L 560 1000Z" fill="#2f3f2a"/><path d="M60 905 l10 -90 l10 90z M120 895 l12 -120 l12 120z M190 900 l9 -80 l9 80z" fill="#1f2b1c"/></svg>';
    out['抽象几何.svg'] = (function () {
      const r = rnd(4242); let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><rect width="1200" height="1200" fill="#1d1b2f"/>';
      const pal = ['#e95420', '#f99b11', '#77216f', '#0e8420', '#19b6ee', '#c7162b', '#f4f0e8'];
      for (let i = 0; i < 26; i++) {
        const x = r() * 1200, y = r() * 1200, sz = 60 + r() * 260, c = pal[Math.floor(r() * pal.length)], k = r();
        if (k < .4) s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (sz / 2).toFixed(0) + '" fill="' + c + '" opacity=".85"/>';
        else if (k < .75) s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + sz.toFixed(0) + '" height="' + sz.toFixed(0) + '" rx="' + (sz * .18).toFixed(0) + '" fill="' + c + '" opacity=".8" transform="rotate(' + (r() * 90).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
        else s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l' + sz.toFixed(0) + ' 0 l' + (-sz / 2).toFixed(0) + ' ' + (-sz * .86).toFixed(0) + 'z" fill="' + c + '" opacity=".8"/>';
      }
      return s + '</svg>';
    })();
    out['向日葵.svg'] = (function () {
      let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab0e6"/><stop offset="1" stop-color="#c8ecff"/></linearGradient></defs><rect width="1200" height="900" fill="url(#b)"/>' +
        '<path d="M0 700 Q 300 640 600 690 T 1200 670 L1200 900 L0 900Z" fill="#5c9a3a"/><path d="M0 760 Q 400 720 700 770 T 1200 750 L1200 900 L0 900Z" fill="#46802c"/>';
      [[380, 420, 1], [760, 480, .8], [990, 380, .6]].forEach(([cx, cy, k]) => {
        s += '<path d="M' + cx + ' ' + cy + ' Q ' + (cx + 20) + ' ' + (cy + 200) + ' ' + (cx - 10) + ' 900" stroke="#3c7a24" stroke-width="' + 14 * k + '" fill="none"/>';
        s += '<ellipse cx="' + (cx + 40 * k) + '" cy="' + (cy + 190 * k) + '" rx="' + 50 * k + '" ry="' + 20 * k + '" fill="#4f9a30" transform="rotate(-30 ' + (cx + 40 * k) + ' ' + (cy + 190 * k) + ')"/>';
        for (let i = 0; i < 18; i++) s += '<ellipse cx="' + cx + '" cy="' + (cy - 85 * k) + '" rx="' + 22 * k + '" ry="' + 62 * k + '" fill="' + (i % 2 ? '#ffc61a' : '#ffb000') + '" transform="rotate(' + (i * 20) + ' ' + cx + ' ' + cy + ')"/>';
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + 62 * k + '" fill="#5a3412"/><circle cx="' + cx + '" cy="' + cy + '" r="' + 44 * k + '" fill="#6e4317" opacity=".7"/>';
      });
      return s + '</svg>';
    })();
    out['夜空.svg'] = (function () {
      const r = rnd(99); let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05061a"/><stop offset=".7" stop-color="#1c1f4a"/><stop offset="1" stop-color="#3c2c5e"/></linearGradient><radialGradient id="m"><stop offset="0" stop-color="#9fb6ff" stop-opacity=".35"/><stop offset="1" stop-color="#9fb6ff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#n)"/>';
      s += '<path d="M-50 640 C 300 420 700 380 1650 120" stroke="url(#m)" stroke-width="240" fill="none"/>';
      for (let i = 0; i < 260; i++) s += '<circle cx="' + (r() * 1600).toFixed(0) + '" cy="' + (r() * 820).toFixed(0) + '" r="' + (.5 + r() * 1.8).toFixed(1) + '" fill="#fff" opacity="' + (.3 + r() * .7).toFixed(2) + '"/>';
      s += '<circle cx="1280" cy="180" r="56" fill="#f4f1e0"/><circle cx="1302" cy="168" r="50" fill="#0b0d26"/>';
      s += '<path d="M0 1000 L0 820 L140 760 L260 800 L420 720 L560 790 L760 700 L900 780 L1100 730 L1300 800 L1460 750 L1600 790 L1600 1000Z" fill="#0b0a18"/>';
      return s + '</svg>';
    })();
    return out;
  };

  art.svgUrl = svgUrl;
})();
