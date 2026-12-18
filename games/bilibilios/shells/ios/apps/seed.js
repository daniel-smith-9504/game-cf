/* ===========================================================
   iOS · apps/seed.js —— 文件系统种子数据 + 程序化"照片"生成器（最先加载）
   NS.photoGen.make({ scene, seed, o:'p'|'l'|'w'|'s', v:{…} }) → SVG 字符串（像真照片：渐变、光晕、景深、颗粒、暗角）
   NS.photoGen.scenes   场景名列表；NS.photoGen.random(seed) 随机一张
   NS.fsSeed()          VFS 种子树（照片、备忘录、文件 App 的"我的 iPhone"和 iCloud 云盘）
   NS.photoLib          照片库读写（相机/照片共用）：list / add / remove / restore / purge / setFav / url
   NS.fixSeedDates(fs)  把种子文件的修改时间改成"最近几个月"里的真实感时间（只做一次）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* ---------- SVG 小工具 ---------- */
  const n1 = v => Math.round(v * 10) / 10;
  const n2 = v => Math.round(v * 100) / 100;
  const A = (k, v) => v == null || v === '' ? '' : ' ' + k + '="' + v + '"';
  const sty = (fill, op, flt, ex) => A('fill', fill) + A('opacity', op == null ? null : n2(op)) + A('filter', flt) + (ex || '');
  const rect = (x, y, w, h, fill, op, flt, ex) => '<rect' + A('x', n1(x)) + A('y', n1(y)) + A('width', n1(w)) + A('height', n1(h)) + sty(fill, op, flt, ex) + '/>';
  const circ = (cx, cy, r, fill, op, flt, ex) => '<circle' + A('cx', n1(cx)) + A('cy', n1(cy)) + A('r', n1(r)) + sty(fill, op, flt, ex) + '/>';
  const ell = (cx, cy, rx, ry, fill, op, flt, ex) => '<ellipse' + A('cx', n1(cx)) + A('cy', n1(cy)) + A('rx', n1(rx)) + A('ry', n1(ry)) + sty(fill, op, flt, ex) + '/>';
  const path = (d, fill, op, flt, ex) => '<path d="' + d + '"' + sty(fill, op, flt, ex) + '/>';
  const grp = (inner, ex) => '<g' + (ex || '') + '>' + inner + '</g>';
  const stops = st => st.map(t => '<stop offset="' + t[0] + '" stop-color="' + t[1] + '"' + (t[2] != null ? ' stop-opacity="' + t[2] + '"' : '') + '/>').join('');
  function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16)); }
  function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  const P = pts => 'M' + pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L');

  function Svg(W, H) {
    const defs = [], body = [], blurs = {};
    let k = 0;
    const id = p => p + (k++).toString(36);
    const s = {
      W, H, id,
      add(x) { body.push(x); return s; },
      def(x) { defs.push(x); },
      lg(st, x1, y1, x2, y2, user) {
        const i = id('l');
        defs.push('<linearGradient id="' + i + '"' + (user ? ' gradientUnits="userSpaceOnUse"' : '') + A('x1', x1 || 0) + A('y1', y1 || 0) + A('x2', x2 == null ? 0 : x2) + A('y2', y2 == null ? 1 : y2) + '>' + stops(st) + '</linearGradient>');
        return 'url(#' + i + ')';
      },
      rg(st, cx, cy, r, user) {
        const i = id('r');
        defs.push('<radialGradient id="' + i + '"' + (user ? ' gradientUnits="userSpaceOnUse"' : '') + A('cx', cx == null ? .5 : n1(cx)) + A('cy', cy == null ? .5 : n1(cy)) + A('r', r == null ? .5 : n1(r)) + '>' + stops(st) + '</radialGradient>');
        return 'url(#' + i + ')';
      },
      blur(sd) {
        if (!blurs[sd]) { const i = id('b'); defs.push('<filter id="' + i + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="' + sd + '"/></filter>'); blurs[sd] = 'url(#' + i + ')'; }
        return blurs[sd];
      },
      out(pw, ph) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + pw + '" height="' + ph + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' + defs.join('') + '</defs>' + body.join('') + '</svg>';
      }
    };
    return s;
  }
  const full = (s, fill, op, flt) => s.add(rect(-4, -4, s.W + 8, s.H + 8, fill, op, flt));

  /* 一维值噪声（山脊、树线、海岸线） */
  function vnoise(r) {
    const N = 512, v = [];
    for (let i = 0; i < N; i++) v.push(r() * 2 - 1);
    const at = i => v[((i % N) + N) % N];
    return (x, oct) => {
      let s = 0, a = 1, f = 1, t = 0;
      for (let o = 0; o < (oct || 4); o++) {
        const xx = x * f + o * 31.7, i = Math.floor(xx), u = xx - i, w = u * u * (3 - 2 * u);
        s += a * (at(i) * (1 - w) + at(i + 1) * w); t += a; a *= 0.5; f *= 2.03;
      }
      return s / t;
    };
  }
  /* 山脊：返回点列。sharp=true 时用"脊状噪声"，峰更尖 */
  function ridgePts(r, W, base, amp, scale, o) {
    o = o || {};
    const nz = vnoise(r), step = o.step || 5, pts = [];
    for (let x = -12; x <= W + 12; x += step) {
      const n = nz(x / scale, o.oct || 5);
      let v = o.sharp ? 0.7 * Math.pow(1 - Math.min(1, Math.abs(n) * 1.6), 2) + 0.3 * (n + 1) / 2 : (n + 1) / 2;
      if (o.bias) v = v * (1 - o.bias) + o.bias * Math.sin(Math.PI * U.clamp((x - (o.peakX || W / 2) + W * 0.6) / (W * 1.2), 0, 1));
      pts.push([x, base - amp * v]);
    }
    return pts;
  }
  const closeTo = (pts, y) => P(pts) + 'L' + n1(pts[pts.length - 1][0]) + ' ' + n1(y) + 'L' + n1(pts[0][0]) + ' ' + n1(y) + 'Z';
  /* 远处树线（尖刺状） */
  function treeline(r, W, base, h, o) {
    o = o || {};
    const nz = vnoise(r), pts = [[-12, base + 2]];
    let x = -12;
    while (x < W + 12) {
      const w = (o.w || 7) * (0.6 + r() * 0.8), roll = (nz(x / (o.scale || 120), 3) + 1) / 2;
      const th = h * (0.35 + roll * 0.65) * (0.7 + r() * 0.5);
      pts.push([x + w * 0.5, base - th], [x + w, base - th * 0.28 * r()]);
      x += w;
    }
    pts.push([W + 12, base + 2]);
    return P(pts) + 'Z';
  }
  /* 近处松树 */
  function pine(x, y, h, w, r) {
    const tiers = 4 + (r() * 3 | 0), R = [], L = [];
    for (let i = 1; i <= tiers; i++) {
      const ty = y - h + h * 0.9 * i / tiers, tw = w * 0.5 * (0.25 + 0.75 * i / tiers) * (0.85 + r() * 0.3);
      R.push([x + tw, ty], [x + tw * 0.32, ty - h * 0.035]);
      L.unshift([x - tw * 0.32, ty - h * 0.035], [x - tw, ty]);
    }
    return P([[x, y - h]].concat(R, [[x + w * 0.05, y], [x - w * 0.05, y]], L)) + 'Z';
  }
  /* 剪影：猫（背影坐姿，100×122）、狗（侧面坐姿，100×100）、人（站立，高 100，脚底为原点） */
  const CAT = 'M50 12C46 12 42 13 39 15L35 3L32 20C30 26 32 33 37 38C33 44 28 56 26 72C24 88 22 104 26 114C28 119 36 121 50 121C64 121 72 120 76 117C84 118 94 116 98 108C100 102 98 96 94 95C92 95 92 98 93 101C93 106 86 110 77 110C79 100 77 86 74 72C72 56 67 44 63 38C68 33 70 26 68 20L65 3L61 15C58 13 54 12 50 12Z';
  const DOG = 'M30 13C38 11 45 15 47 21C52 24 54 32 51 40C60 46 70 56 76 66C82 74 85 82 86 90C90 88 95 84 97 77C98 75 100 76 99 79C98 88 93 95 87 99L87 100L60 100C58 96 52 95 48 99L48 100L24 100C24 96 27 94 30 93C31 80 31 66 30 54C26 48 24 42 22 38C16 37 10 36 6 33C3 31 3 27 6 26C12 24 18 22 21 18C24 15 27 14 30 13Z';
  const PERSON = 'M-7-84C-11-82-12-75-12-66L-11-48L-8-46L-7-24L-6 0L-1.5 0L-.8-30L.8-30L1.5 0L6 0L7-24L8-46L11-48L12-66C12-75 11-82 7-84Z';
  const sil = (d, x, y, h, base, fill, ex, flip) => path(d, fill, null, null, ' transform="translate(' + n1(x) + ' ' + n1(y) + ') scale(' + n2(h / base) + (flip ? ' ' + n2(-h / base * flip) : '') + ')"' + (ex || ''));
  function stars(s, r, n, yMax, op) {
    let d = '', big = '';
    for (let i = 0; i < n; i++) {
      const x = r() * s.W, y = Math.pow(r(), 1.3) * yMax;
      if (r() < 0.08) big += circ(x, y, 0.8 + r() * 1.1, '#fff', (0.5 + r() * 0.5) * (op || 1));
      else d += 'M' + n1(x) + ' ' + n1(y) + 'h1v1h-1z';
    }
    s.add(path(d, '#fff', 0.75 * (op || 1)) + big);
  }

  /* ---------- 调色板 ---------- */
  const SKY = {
    gold: ['#1c2a58', '#5a4a8a', '#df767c', '#ffb26a', '#ffe3a6'],
    pink: ['#2b2552', '#6e519b', '#ef89a5', '#ffc29f', '#fff1d8'],
    dusk: ['#0a1433', '#26366c', '#7b5aa1', '#f2957b', '#ffd2a0'],
    dawn: ['#29386f', '#6f78b8', '#e7a3b5', '#ffd0a8', '#fff0d9'],
    day: ['#3a77c9', '#69a3e3', '#a9cdf2', '#d9ebfb', '#f4f9ff'],
    blue: ['#0c1a40', '#22407e', '#4f74b5', '#9bb5dc', '#d7e2f2']
  };

  /* ---------- 场景 ---------- */
  const SC = {};

  /* 海上日落：太阳、霞光云、海面碎金、可选沙滩/人物/帆船/礁石 */
  SC.sea = (s, r, v) => {
    const { W, H } = s, c = SKY[v.pal || 'gold'], hy = H * (v.hy || 0.6), sx = W * (v.sx || 0.5), sy = hy - W * (v.sun == null ? 0.025 : v.sun);
    s.add(rect(0, 0, W, hy + 1, s.lg([[0, c[0]], [0.42, c[1]], [0.74, c[2]], [0.9, c[3]], [1, c[4]]])));
    for (let i = 0; i < 7; i++) s.add(ell(r() * W, hy * (0.1 + r() * 0.45), W * (0.18 + r() * 0.3), 5 + r() * 12, c[1], 0.35 + r() * 0.3, s.blur(7)));
    s.add(circ(sx, sy, W * 1.1, s.rg([[0, '#fff6dc', 0.95], [0.06, c[4], 0.8], [0.22, c[3], 0.45], [0.55, c[2], 0.12], [1, c[2], 0]])));
    for (let i = 0; i < 10; i++) { const y = hy * (0.5 + r() * 0.45); s.add(ell(sx + (r() - 0.5) * W * 1.3, y, W * (0.08 + r() * 0.26), 2 + r() * 5, r() < 0.5 ? c[3] : c[2], 0.45 + r() * 0.4, s.blur(2.5))); }
    s.add(circ(sx, sy, W * 0.05, '#fffaf0', 1, s.blur(1.4)));
    s.add(rect(0, hy, W, H - hy, s.lg([[0, mix(c[3], c[2], 0.5)], [0.06, c[2]], [0.35, mix(c[1], c[0], 0.3)], [1, c[0]]])));
    let gl = '';
    for (let i = 0; i < 80; i++) {
      const t = Math.pow(r(), 1.5), y = hy + 2 + (H - hy) * t, w = (5 + W * 0.15 * t) * (0.3 + r());
      gl += ell(sx + (r() - 0.5) * W * (0.04 + 0.32 * t), y, w / 2, 0.6 + 2.2 * t, '#ffe6b8', (1 - t * 0.8) * (0.35 + r() * 0.6));
    }
    s.add(grp(gl, ' filter="' + s.blur(0.7) + '"'));
    let wv = '';
    for (let i = 0; i < 46; i++) { const t = r(), y = hy + (H - hy) * Math.pow(t, 1.3); wv += ell(r() * W, y, W * (0.05 + 0.22 * t), 0.5 + 2.4 * t, r() < 0.55 ? '#000' : c[3], 0.06 + r() * 0.1); }
    s.add(wv).add(rect(0, hy - 5, W, 10, c[4], 0.4, s.blur(4)));
    if (v.boat) {
      const bx = W * 0.74, by = hy + 1, k = W * 0.0011;
      s.add(path('M' + n1(bx - 30 * k) + ' ' + n1(by - 4 * k) + 'h' + n1(64 * k) + 'l-' + n1(8 * k) + ' ' + n1(8 * k) + 'h-' + n1(48 * k) + 'z M' + n1(bx) + ' ' + n1(by - 6 * k) + 'v-' + n1(70 * k) + 'l' + n1(28 * k) + ' ' + n1(64 * k) + 'z M' + n1(bx - 3 * k) + ' ' + n1(by - 8 * k) + 'l-' + n1(22 * k) + ' 0l' + n1(22 * k) + '-' + n1(50 * k) + 'z', '#2b1c33', 0.9));
    }
    if (v.rocks) {
      const pts = ridgePts(r, W, H * 0.98, H * 0.3, W * 0.28, { sharp: 1, bias: 0.7, peakX: W * 0.05 }).map(p => [p[0], p[1] + (p[0] / W) * H * 0.22]);
      s.add(path(closeTo(pts, H + 10), s.lg([[0, '#2a1b2c'], [1, '#0d0910']])));
      s.add(path(P(pts.slice(0, 40)), 'none', 0.5, s.blur(1.5), ' stroke="' + c[3] + '" stroke-width="2"'));
    }
    if (v.beach || v.person) {
      const by = H * 0.86, nz = vnoise(r);
      const sand = []; for (let x = -10; x <= W + 10; x += 10) sand.push([x, by + nz(x / 90, 3) * 10]);
      s.add(path(closeTo(sand, H + 10), s.lg([[0, mix(c[2], '#2b1d2a', 0.6)], [0.25, '#3a2533'], [1, '#160e16']])));
      s.add(path(P(sand), 'none', 0.55, s.blur(1.2), ' stroke="' + c[4] + '" stroke-width="2.4"'));
      s.add(ell(sx, by + (H - by) * 0.4, W * 0.08, (H - by) * 0.35, c[3], 0.35, s.blur(10)));
      if (v.person) {
        const px = W * (v.px || 0.32), ph = H * 0.17;
        s.add(sil(PERSON, px, by + 6, ph, 100, '#120a14'));
        s.add(sil(PERSON, px, by + 8, ph, 100, '#120a14', ' opacity=".25"', 0.5));
      }
    }
  };

  /* 山湖：分层山脊（空气透视）、雪顶、晨雾、湖面倒影、岸边松树 */
  const PEAK = {
    dawn: { sky: SKY.dawn, far: '#9d9fd0', near: '#262a4c', mist: '#ffe6dc', glow: [0.7, 0.86, '#ffd6ae'], snow: '#fff4ee', water: '#7b7fb6' },
    day: { sky: SKY.day, far: '#a7c1de', near: '#22423b', mist: '#ffffff', glow: [0.25, 0.2, '#ffffff'], snow: '#ffffff', water: '#5b8fbf' },
    blue: { sky: SKY.blue, far: '#6d84b7', near: '#0e1a33', mist: '#cfdcf2', glow: null, snow: '#e6eeff', water: '#304d82', stars: 1 }
  };
  SC.peaks = (s, r, v) => {
    const { W, H } = s, p = PEAK[v.pal || 'dawn'], hy = H * (v.hy || 0.64), sky = p.sky;
    s.add(rect(0, 0, W, hy + 2, s.lg([[0, sky[0]], [0.45, sky[1]], [0.78, sky[2]], [0.95, sky[3]], [1, sky[4]]])));
    if (p.stars) stars(s, r, 140, hy * 0.6, 0.8);
    if (p.glow) s.add(circ(W * p.glow[0], hy * p.glow[1], W * 0.8, s.rg([[0, p.glow[2], 0.9], [0.3, p.glow[2], 0.3], [1, p.glow[2], 0]])));
    for (let i = 0; i < 4; i++) s.add(ell(r() * W, hy * (0.15 + r() * 0.4), W * (0.2 + r() * 0.3), 6 + r() * 10, '#fff', 0.12 + r() * 0.12, s.blur(8)));
    const L = [
      { base: hy - H * 0.02, amp: H * 0.36, sc: W * 0.42, sharp: 1, t: 0 },
      { base: hy + 1, amp: H * 0.22, sc: W * 0.3, sharp: 1, t: 0.4 },
      { base: hy + 1, amp: H * 0.11, sc: W * 0.22, sharp: 0, t: 0.75 }
    ];
    let refl = '';
    L.forEach((l, i) => {
      const pts = ridgePts(r, W, l.base, l.amp, l.sc, { sharp: l.sharp, bias: i === 0 ? 0.55 : 0.2, peakX: W * (0.3 + r() * 0.4), step: i ? 6 : 4 });
      const id = s.id('m');
      s.def('<path id="' + id + '" d="' + closeTo(pts, hy + 1) + '"/>');
      const col = mix(p.far, p.near, l.t);
      s.add('<use href="#' + id + '" fill="' + s.lg([[0, mix(col, '#ffffff', 0.08)], [1, mix(col, p.mist, 0.25)]]) + '"/>');
      if (i === 0) {
        const top = Math.min.apply(null, pts.map(q => q[1]));
        const cid = s.id('c');
        s.def('<mask id="' + cid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect x="0" y="0" width="' + W + '" height="' + n1(top + l.amp * 0.5) + '" fill="' + s.lg([[0, '#fff'], [0.62, '#fff'], [1, '#000']]) + '"/></mask>');
        s.add('<use href="#' + id + '" mask="url(#' + cid + ')" fill="' + s.lg([[0, p.snow], [0.55, p.snow, 0.85], [1, mix(p.snow, p.far, 0.6), 0.6]], 0, 0, 1, 0) + '"/>');
        s.add('<use href="#' + id + '" mask="url(#' + cid + ')" fill="' + mix(p.near, p.far, 0.4) + '" opacity=".35" transform="translate(' + n1(W * 0.012) + ' 0)"/>');
      }
      if (i < 2) s.add(rect(0, hy - H * (0.06 - i * 0.02), W, H * 0.07, p.mist, 0.28, s.blur(10)));
      refl += '<use href="#' + id + '" fill="' + mix(col, p.water, 0.35) + '"/>';
    });
    let tr = '';
    for (let x = -10; x <= W + 10; x += 9) if ((x < W * 0.28 || x > W * 0.72) && r() < 0.75) tr += pine(x + r() * 6, hy + 2, H * (0.03 + r() * 0.05) * (1 + Math.abs(x - W / 2) / W), W * 0.022, r);
    s.add(path(tr, p.near));
    s.add(rect(0, hy, W, H - hy, s.lg([[0, mix(sky[3], p.water, 0.3)], [0.4, mix(sky[1], p.water, 0.5)], [1, mix(sky[0], p.near, 0.5)]])));
    s.add(grp(refl + path(tr, p.near), ' transform="matrix(1 0 0 -1 0 ' + n1(hy * 2 + 2) + ')" opacity=".55" filter="' + s.blur(1.6) + '"'));
    let rip = '';
    for (let i = 0; i < 40; i++) { const t = r(), y = hy + 3 + (H - hy) * Math.pow(t, 1.4); rip += rect(r() * W - 40, y, W * (0.08 + 0.3 * t), 0.6 + 1.6 * t, r() < 0.5 ? '#fff' : '#000', 0.05 + r() * 0.08); }
    s.add(rip).add(rect(0, hy - 2, W, 5, p.mist, 0.5, s.blur(2)));
    s.add(path(closeTo(ridgePts(r, W, H * 0.97, H * 0.08, W * 0.2, {}), H + 10), mix(p.near, '#000000', 0.4), 0.9));
  };

  /* 城市夜景：远近两层楼宇、灯窗、电视塔、江面倒影或车流光轨 */
  SC.city = (s, r, v) => {
    const { W, H } = s, hy = H * (v.hy || 0.66), blue = v.blue;
    s.add(rect(0, 0, W, hy + 2, s.lg(blue ? [[0, '#0b1838'], [0.55, '#21407c'], [0.85, '#5c79b6'], [1, '#a9b8de']] : [[0, '#05081a'], [0.5, '#161b44'], [0.82, '#463670'], [1, '#c26a78']])));
    stars(s, r, blue ? 30 : 70, hy * 0.5, 0.6);
    if (v.moon) { const mx = W * 0.78, my = H * 0.14; s.add(circ(mx, my, W * 0.22, s.rg([[0, '#fff8e6', 0.5], [0.3, '#fff3d6', 0.12], [1, '#fff', 0]]))).add(circ(mx, my, W * 0.028, '#fffbef')).add(circ(mx + W * 0.008, my - W * 0.004, W * 0.024, '#efe6cf', 0.5)); }
    s.add(rect(0, hy - H * 0.12, W, H * 0.16, blue ? '#9fb3e4' : '#ff9a7a', 0.18, s.blur(16)));
    const winA = [], winB = [];
    function towers(minW, maxW, minH, maxH, col, lit, layer) {
      let x = -6, d = '';
      while (x < W + 6) {
        const w = minW + r() * (maxW - minW), h = minH + r() * (maxH - minH), top = hy - h;
        d += 'M' + n1(x) + ' ' + n1(hy + 1) + 'V' + n1(top) + (r() < 0.25 ? 'l' + n1(w / 2) + ' -' + n1(w * 0.3) + 'l' + n1(w / 2) + ' ' + n1(w * 0.3) : 'h' + n1(w)) + 'V' + n1(hy + 1) + 'Z';
        if (r() < 0.12) d += 'M' + n1(x + w / 2 - 0.6) + ' ' + n1(top) + 'v-' + n1(h * 0.18) + 'h1.2v' + n1(h * 0.18) + 'z';
        const cw = layer ? 7 : 5, ch = layer ? 9 : 7;
        for (let yy = top + 6; yy < hy - 4; yy += ch) for (let xx = x + 3; xx < x + w - 4; xx += cw) if (r() < lit) (r() < 0.8 ? winA : winB).push('M' + n1(xx) + ' ' + n1(yy) + 'h' + (layer ? 3.4 : 2.4) + 'v' + (layer ? 4.6 : 3.4) + 'h-' + (layer ? 3.4 : 2.4) + 'z');
        x += w + r() * 3;
      }
      s.add(path(d, col));
    }
    towers(14, 34, H * 0.06, H * 0.2, blue ? '#3a4f80' : '#232650', 0.18, 0);
    if (v.tower != null) {
      const tx = W * v.tower, th = H * 0.44;
      s.add(path('M' + n1(tx - 7) + ' ' + n1(hy) + 'L' + n1(tx - 2) + ' ' + n1(hy - th) + 'h4L' + n1(tx + 7) + ' ' + n1(hy) + 'Z M' + n1(tx - 0.8) + ' ' + n1(hy - th) + 'v-' + n1(H * 0.09) + 'h1.6v' + n1(H * 0.09) + 'z', '#15183a'));
      s.add(circ(tx, hy - th * 0.62, W * 0.02, '#1b1f45')).add(circ(tx, hy - th * 0.3, W * 0.013, '#1b1f45'));
      s.add(circ(tx, hy - th * 0.62, W * 0.05, '#ff5fa2', 0.35, s.blur(5))).add(circ(tx, hy - th - H * 0.09, 2.2, '#ff3b3b')).add(circ(tx, hy - th - H * 0.09, 8, '#ff3b3b', 0.4, s.blur(4)));
    }
    towers(26, 62, H * 0.1, H * 0.42, blue ? '#18223f' : '#0c0d22', 0.34, 1);
    s.add(path(winB.join(''), '#cfe6ff', 0.75)).add(path(winA.join(''), '#ffd58a', 0.9));
    s.add(path(winA.join(''), '#ffb860', 0.5, s.blur(2.2)));
    if (v.trails) {
      s.add(rect(0, hy, W, H - hy, s.lg([[0, '#1b1d33'], [1, '#07070f']])));
      for (let i = 0; i < 14; i++) {
        const red = i % 2, y0 = hy + (H - hy) * (0.25 + r() * 0.6), cy = y0 + (r() - 0.5) * H * 0.05;
        const d = 'M-20 ' + n1(y0) + 'Q' + n1(W / 2) + ' ' + n1(cy - H * 0.06) + ' ' + n1(W + 20) + ' ' + n1(y0 + (r() - 0.5) * 20);
        const col = red ? '#ff4a3a' : '#fff1d0';
        s.add(path(d, 'none', 0.5, s.blur(3), ' stroke="' + col + '" stroke-width="' + n1(3 + r() * 4) + '"')).add(path(d, 'none', 0.9, null, ' stroke="' + mix(col, '#ffffff', 0.4) + '" stroke-width="' + n1(0.8 + r()) + '"'));
      }
    } else {
      s.add(rect(0, hy, W, H - hy, s.lg([[0, blue ? '#24345e' : '#1a1638'], [1, '#05050c']])));
      s.add(grp(path(winA.join(''), '#ffcf7a', 0.55) + path(winB.join(''), '#bcd8ff', 0.4), ' transform="matrix(1 0 0 -2.6 0 ' + n1(hy * 3.6) + ')" filter="' + s.blur(2.4) + '"'));
      let rip = '';
      for (let i = 0; i < 60; i++) { const t = r(); rip += rect(r() * W - 30, hy + 2 + (H - hy) * t, W * (0.04 + 0.2 * t), 0.7 + 1.5 * t, '#000', 0.25 + r() * 0.3); }
      s.add(rip);
    }
  };

  /* 微距花朵：散景背景、花瓣径向渐变、花蕊 */
  const FLOWER = {
    pink: { bg: ['#a9c99a', '#4b7a57'], petal: ['#b8326a', '#f07aa6', '#ffd9e6'], center: ['#ffd84a', '#e08a12'] },
    white: { bg: ['#86b7c8', '#2f5f6e'], petal: ['#cdb7cc', '#f6eff4', '#ffffff'], center: ['#ffe06a', '#f0a018'] },
    purple: { bg: ['#e8c9a0', '#7a5a3c'], petal: ['#5b2a8a', '#9a6ad0', '#e6d6ff'], center: ['#ffe27a', '#d98a1a'] }
  };
  SC.flower = (s, r, v) => {
    const { W, H } = s, f = FLOWER[v.pal || 'pink'];
    full(s, s.lg([[0, f.bg[0]], [1, f.bg[1]]], 0, 0, 1, 1));
    for (let i = 0; i < 16; i++) s.add(circ(r() * W, r() * H, W * (0.04 + r() * 0.12), r() < 0.5 ? '#ffffff' : mix(f.petal[1], '#ffffff', 0.5), 0.12 + r() * 0.3, s.blur(6 + (r() * 8 | 0))));
    for (let i = 0; i < 4; i++) s.add(circ(r() * W, r() * H, W * (0.08 + r() * 0.1), f.petal[1], 0.35, s.blur(18)));
    const cx = W * (v.cx || 0.54), cy = H * (v.cy || 0.42), R = Math.min(W, H) * 0.34;
    s.add(path('M' + n1(cx + 10) + ' ' + n1(cy + R * 0.3) + 'C' + n1(cx + 30) + ' ' + n1(cy + R * 1.4) + ' ' + n1(cx - 40) + ' ' + n1(H * 0.85) + ' ' + n1(cx - 20) + ' ' + n1(H + 10), 'none', 0.9, s.blur(2.5), ' stroke="#3f6a3a" stroke-width="10"'));
    s.add(path('M' + n1(cx - 5) + ' ' + n1(cy + R * 1.5) + 'c-60 -20 -110 10 -150 50c70 10 120 -10 150 -50z', '#4f8a45', 0.85, s.blur(3)));
    const n = v.petals || 9, pg = s.rg([[0, f.petal[0]], [0.35, f.petal[1]], [1, f.petal[2]]], cx, cy, R, 1);
    let pet = '', veins = '';
    for (let i = 0; i < n; i++) {
      const a = i * 360 / n + r() * 10, l = R * (0.88 + r() * 0.18), w = l * (v.thin ? 0.24 : 0.38);
      const tf = ' transform="translate(' + n1(cx) + ' ' + n1(cy) + ') rotate(' + n1(a) + ')"';
      pet += path('M0 0C' + n1(w) + ' ' + n1(-l * 0.25) + ' ' + n1(w * 0.95) + ' ' + n1(-l * 0.85) + ' ' + n1(w * 0.18) + ' ' + n1(-l) + 'L0 ' + n1(-l * 0.94) + 'L' + n1(-w * 0.18) + ' ' + n1(-l) + 'C' + n1(-w * 0.95) + ' ' + n1(-l * 0.85) + ' ' + n1(-w) + ' ' + n1(-l * 0.25) + ' 0 0Z', pg, 0.97, null, tf);
      veins += path('M0 ' + n1(-l * 0.15) + 'L0 ' + n1(-l * 0.85) + 'M0 ' + n1(-l * 0.3) + 'L' + n1(w * 0.3) + ' ' + n1(-l * 0.8) + 'M0 ' + n1(-l * 0.3) + 'L' + n1(-w * 0.3) + ' ' + n1(-l * 0.8), 'none', 0.18, null, tf + ' stroke="' + f.petal[0] + '" stroke-width="1.2"');
    }
    s.add(grp(pet, ' filter="' + s.blur(0.4) + '"')).add(veins);
    s.add(circ(cx, cy, R * 0.55, f.petal[0], 0.25, s.blur(10)));
    s.add(circ(cx, cy, R * 0.2, s.rg([[0, f.center[0]], [0.7, f.center[1]], [1, mix(f.center[1], '#5a3000', 0.4)]])));
    let st = '';
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = R * (0.08 + r() * 0.17); st += circ(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.6 + r() * 1.8, r() < 0.5 ? '#fff0a0' : f.center[1], 0.9); }
    s.add(st).add(circ(cx - R * 0.06, cy - R * 0.08, R * 0.06, '#fff', 0.35, s.blur(3)));
  };

  /* 樱花枝：蓝天、虚化枝条、五瓣小花 */
  SC.blossom = (s, r) => {
    const { W, H } = s;
    full(s, s.lg([[0, '#4f8fdc'], [0.6, '#9cc6f0'], [1, '#e6f1fb']]));
    s.add(circ(W * 0.85, H * 0.1, W * 0.6, s.rg([[0, '#fff', 0.8], [0.4, '#fff', 0.15], [1, '#fff', 0]])));
    for (let i = 0; i < 10; i++) s.add(circ(r() * W, r() * H, W * (0.05 + r() * 0.1), '#ffd1e0', 0.35, s.blur(12)));
    const br = [[-20, H * 0.75], [W * 0.25, H * 0.55], [W * 0.55, H * 0.42], [W * 0.85, H * 0.22], [W + 20, H * 0.12]];
    s.add(path(P(br), 'none', 1, s.blur(0.8), ' stroke="#3d2a26" stroke-width="12" stroke-linejoin="round"'));
    s.add(path('M' + n1(W * 0.4) + ' ' + n1(H * 0.48) + 'Q' + n1(W * 0.45) + ' ' + n1(H * 0.7) + ' ' + n1(W * 0.3) + ' ' + n1(H * 0.85) + 'M' + n1(W * 0.68) + ' ' + n1(H * 0.33) + 'Q' + n1(W * 0.6) + ' ' + n1(H * 0.15) + ' ' + n1(W * 0.45) + ' ' + n1(H * 0.08), 'none', 1, s.blur(0.6), ' stroke="#4a332d" stroke-width="5"'));
    const pg = s.rg([[0, '#e2557d'], [0.35, '#f9b7cb'], [1, '#fff3f7']]);
    let fl = '';
    for (let i = 0; i < 26; i++) {
      const t = r(), seg = Math.min(3, (t * 4) | 0), a = br[seg], b = br[seg + 1], u = t * 4 - seg;
      const x = a[0] + (b[0] - a[0]) * u + (r() - 0.5) * W * 0.12, y = a[1] + (b[1] - a[1]) * u + (r() - 0.5) * H * 0.1, rr = W * (0.03 + r() * 0.025), rot = r() * 72;
      let one = '';
      for (let k = 0; k < 5; k++) one += ell(0, -rr * 0.55, rr * 0.42, rr * 0.55, pg, 1, null, ' transform="rotate(' + n1(rot + k * 72) + ')"');
      one += circ(0, 0, rr * 0.18, '#d23a6a') + circ(0, 0, rr * 0.08, '#ffe27a');
      fl += grp(one, ' transform="translate(' + n1(x) + ' ' + n1(y) + ')"' + (r() < 0.25 ? ' filter="' + s.blur(2.5) + '" opacity=".8"' : ''));
    }
    s.add(fl);
  };

  /* 积云：天空、云团明暗、可选草地小山 */
  SC.clouds = (s, r, v) => {
    const { W, H } = s, sunset = v.pal === 'sunset';
    s.add(rect(0, 0, W, H, s.lg(sunset ? [[0, '#3b4f8c'], [0.5, '#c77a8a'], [0.85, '#f6b57a'], [1, '#ffd9a0']] : [[0, '#2464c6'], [0.55, '#5f9fe8'], [1, '#cfe4fa']])));
    s.add(circ(W * (sunset ? 0.5 : 0.85), H * (sunset ? 0.86 : 0.08), W * 0.7, s.rg([[0, sunset ? '#fff0c8' : '#ffffff', 0.85], [0.3, sunset ? '#ffc690' : '#ffffff', 0.25], [1, '#fff', 0]])));
    const hi = sunset ? '#ffe2c4' : '#ffffff', mid = sunset ? '#e7a0a4' : '#eef4fb', lo = sunset ? '#7a5c8a' : '#9db2cf';
    function cloud(cx, cy, w) {
      let sh = '', bd = '', lt = '';
      const n = 9 + (r() * 6 | 0);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = cx + (t - 0.5) * w, k = Math.sin(t * Math.PI), rr = w * (0.08 + 0.16 * k * (0.7 + r() * 0.6)), y = cy - rr * 0.5 * k - w * 0.02 * r();
        sh += circ(x, y + rr * 0.35, rr, lo); bd += circ(x, y, rr, mid); lt += circ(x - rr * 0.18, y - rr * 0.25, rr * 0.8, hi);
      }
      s.add(grp(sh, ' filter="' + s.blur(4) + '" opacity=".85"') + grp(bd, ' filter="' + s.blur(3) + '"') + grp(lt, ' filter="' + s.blur(5) + '" opacity=".9"'));
      s.add(rect(cx - w * 0.55, cy + w * 0.02, w * 1.1, w * 0.08, lo, 0.6, s.blur(6)));
    }
    cloud(W * 0.3, H * 0.33, W * 0.7); cloud(W * 0.82, H * 0.5, W * 0.45); cloud(W * 0.12, H * 0.6, W * 0.3); cloud(W * 0.6, H * 0.66, W * 0.25);
    for (let i = 0; i < 5; i++) s.add(ell(r() * W, H * (0.1 + r() * 0.15), W * 0.2, 4, '#fff', 0.25, s.blur(5)));
    if (v.ground) {
      const g1 = ridgePts(r, W, H * 0.84, H * 0.08, W * 0.4, {}), g2 = ridgePts(r, W, H * 0.92, H * 0.06, W * 0.3, {});
      s.add(path(closeTo(g1, H + 10), s.lg([[0, '#6fa356'], [1, '#3e6b33']]))).add(path(closeTo(g2, H + 10), s.lg([[0, '#4f8a3c'], [1, '#22441d']])));
      const tx = W * 0.7, ty = g1[Math.round((tx + 12) / 5)][1];
      s.add(rect(tx - 2, ty - H * 0.06, 4, H * 0.06, '#3b2a1c')).add(circ(tx, ty - H * 0.08, W * 0.05, '#2f5a26')).add(circ(tx - W * 0.03, ty - H * 0.065, W * 0.035, '#2a5222')).add(circ(tx + W * 0.03, ty - H * 0.07, W * 0.035, '#36652c'));
    }
  };

  NS._seedArt = { Svg, SC, SKY, n1, n2, A, rect, circ, ell, path, grp, mix, P, full, vnoise, ridgePts, closeTo, treeline, pine, sil, stars, CAT, DOG, PERSON };
})();

/* ---------- 场景（二）：抽象、猫狗、沙丘、森林、星空、咖啡、海滩、秋色、花田、灯塔、散景 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const { SC, n1, n2, rect, circ, ell, path, grp, mix, P, full, vnoise, ridgePts, closeTo, treeline, pine, stars, CAT, DOG } = NS._seedArt;
  const rot = (a, x, y) => ' transform="rotate(' + n1(a) + ' ' + n1(x) + ' ' + n1(y) + ')"';

  /* 抽象光带（像系统壁纸那种流动丝带） */
  const ABS = {
    warm: { bg: ['#1a0b2e', '#3a0f3a'], c: ['#ff6a3d', '#ffb347', '#ff3d7f', '#ffd36e', '#c03dff'] },
    cool: { bg: ['#03142e', '#0a2a4a'], c: ['#2de2e6', '#3d7bff', '#7a5cff', '#58ffc0', '#a0e7ff'] },
    pastel: { bg: ['#f6e7f3', '#dfe9fb'], c: ['#ff9ec7', '#9ec5ff', '#ffd59e', '#b59eff', '#9effd9'] }
  };
  SC.abstract = (s, r, v) => {
    const { W, H } = s, a = ABS[v.pal || 'warm'];
    full(s, s.lg([[0, a.bg[0]], [1, a.bg[1]]], 0, 0, 1, 1));
    for (let i = 0; i < 6; i++) s.add(circ(r() * W, r() * H, W * (0.2 + r() * 0.3), a.c[i % 5], 0.35, s.blur(40)));
    for (let i = 0; i < 6; i++) {
      const y0 = H * (0.15 + i * 0.14 + (r() - 0.5) * 0.1), amp = H * (0.12 + r() * 0.12);
      const d = 'M' + n1(-W * 0.2) + ' ' + n1(y0) + 'C' + n1(W * 0.25) + ' ' + n1(y0 - amp) + ' ' + n1(W * 0.6) + ' ' + n1(y0 + amp * 1.3) + ' ' + n1(W * 1.2) + ' ' + n1(y0 - amp * 0.4);
      const g = s.lg([[0, a.c[i % 5], 0], [0.3, a.c[i % 5]], [0.7, a.c[(i + 2) % 5]], [1, a.c[(i + 2) % 5], 0]], 0, 0, 1, 0);
      const wd = W * (0.06 + r() * 0.16);
      s.add(path(d, 'none', 0.55, s.blur(Math.round(wd * 0.35)), ' stroke="' + g + '" stroke-width="' + n1(wd) + '" stroke-linecap="round"'));
      s.add(path(d, 'none', 0.85, s.blur(1.5), ' stroke="' + g + '" stroke-width="' + n1(wd * 0.12) + '" stroke-linecap="round"'));
    }
    s.add(circ(W * 0.7, H * 0.3, W * 0.12, '#ffffff', v.pal === 'pastel' ? 0.5 : 0.18, s.blur(20)));
  };

  /* 窗边的猫：室内暗部、窗外城市、窗框、轮廓光 */
  SC.catWindow = (s, r, v) => {
    const { W, H } = s, mo = v.pal === 'morning';
    full(s, s.lg(mo ? [[0, '#4a3b33'], [1, '#2a211c']] : [[0, '#2c1d1b'], [1, '#160f0e']]));
    const wx = W * 0.1, wy = H * 0.08, ww = W * 0.8, wh = H * 0.62, sill = wy + wh;
    s.add(rect(wx, wy, ww, wh, s.lg(mo ? [[0, '#8fc0ef'], [0.6, '#cfe3f4'], [1, '#fbefd8']] : [[0, '#3d4b8f'], [0.45, '#c3708a'], [0.75, '#f7a26a'], [1, '#ffd79a']])));
    s.add(circ(wx + ww * (mo ? 0.75 : 0.35), wy + wh * (mo ? 0.25 : 0.82), ww * 0.7, s.rg([[0, '#fff3d0', 0.95], [0.15, '#ffe0a8', 0.6], [1, '#ffcf90', 0]])));
    let bl = '', x = wx;
    while (x < wx + ww) { const bw = 14 + r() * 30, bh = wh * (0.08 + r() * 0.3); bl += rect(x, sill - bh, bw, bh + 2, mo ? '#9bb0c4' : '#5a3a58', 0.75); x += bw + 2; }
    s.add(grp(bl, ' filter="' + s.blur(2.5) + '"'));
    s.add(path('M' + n1(wx + ww / 2 - 4) + ' ' + n1(wy) + 'h8v' + n1(wh) + 'h-8zM' + n1(wx) + ' ' + n1(wy + wh * 0.42) + 'h' + n1(ww) + 'v7h-' + n1(ww) + 'z', '#1d1412'));
    s.add(rect(wx - 14, wy - 14, ww + 28, 16, '#1d1412')).add(rect(wx - 14, wy, 16, wh, '#1d1412')).add(rect(wx + ww - 2, wy, 16, wh, '#1d1412'));
    s.add(rect(wx - 30, sill, ww + 60, H * 0.035, s.lg([[0, mo ? '#f0dcc0' : '#e9a777'], [1, '#6a4330']])));
    s.add(path('M' + n1(wx) + ' ' + n1(sill + H * 0.035) + 'L' + n1(wx + ww) + ' ' + n1(sill + H * 0.035) + 'L' + n1(W + 60) + ' ' + n1(H + 10) + 'L-60 ' + n1(H + 10) + 'Z', mo ? '#fff2d8' : '#ffb27a', 0.12, s.blur(14)));
    const ch = H * 0.3, cx = W * (v.cx || 0.42), sc = ch / 122;
    const tf = ' transform="translate(' + n1(cx - 50 * sc) + ' ' + n1(sill - 121 * sc) + ') scale(' + n2(sc) + ')"';
    s.add(path(CAT, '#140d0c', null, null, tf));
    s.add(path(CAT, 'none', 0.75, s.blur(1.4), tf + ' stroke="' + (mo ? '#fff4dc' : '#ffbe7a') + '" stroke-width="' + n2(2.2 / sc) + '"'));
    const px = W * 0.8;
    s.add(path('M' + n1(px - 22) + ' ' + n1(sill) + 'l6 -36h32l6 36z', '#2a1a14'));
    for (let i = 0; i < 7; i++) { const a = -150 + i * 20 + r() * 10, l = 40 + r() * 50, ex = px + Math.cos(a * Math.PI / 180) * l * 0.5, ey = sill - 36 + Math.sin(a * Math.PI / 180) * l * 0.5; s.add(ell(ex, ey, l * 0.5, 7, '#1e2a17', 0.95, null, rot(a, ex, ey))); }
  };

  /* 草地上的狗：逆光金色、远处树线、草叶、飞絮 */
  SC.dog = (s, r, v) => {
    const { W, H } = s, eve = v.pal === 'evening', gy = H * 0.62;
    s.add(rect(0, 0, W, gy + 2, s.lg(eve ? [[0, '#6a5a9a'], [0.5, '#e8908a'], [1, '#ffcf96']] : [[0, '#f3dcae'], [0.55, '#f5bd80'], [1, '#f09a5c']])));
    const sx = W * (v.sx || 0.68), sy = gy - H * 0.04;
    s.add(circ(sx, sy, W * 0.9, s.rg([[0, '#fffbe8', 1], [0.08, '#fff0c0', 0.85], [0.3, '#ffcf88', 0.35], [1, '#ffb070', 0]])));
    s.add(path(treeline(r, W, gy + 2, H * 0.07, { w: 9, scale: 160 }), eve ? '#5a3f55' : '#b8774f', 0.7, s.blur(1.5)));
    s.add(rect(0, gy, W, H - gy, s.lg([[0, eve ? '#9a6a5a' : '#d9a066'], [0.3, eve ? '#5a4a30' : '#9a7a3a'], [1, '#2a2412']])));
    s.add(ell(sx, gy + 6, W * 0.4, H * 0.03, '#fff0c8', 0.5, s.blur(10)));
    const dh = H * 0.28, dx = W * (v.dx || 0.38), base = H * 0.9, k = dh / 100;
    const tf = ' transform="translate(' + n1(dx - 50 * k) + ' ' + n1(base - 100 * k) + ') scale(' + n2(k) + ')"';
    s.add(ell(dx, base, dh * 0.5, dh * 0.06, '#000', 0.35, s.blur(6)));
    s.add(path(DOG, '#2a1a10', null, null, tf));
    s.add(path(DOG, 'none', 0.8, s.blur(1.2), tf + ' stroke="#ffd79a" stroke-width="' + n2(2.4 / k) + '"'));
    let gr = '';
    for (let i = 0; i < 150; i++) { const x = r() * W, y = H * (0.78 + r() * 0.24), h = H * (0.03 + r() * 0.09), bend = (r() - 0.5) * 20; gr += 'M' + n1(x) + ' ' + n1(y) + 'q' + n1(bend * 0.3) + ' ' + n1(-h * 0.6) + ' ' + n1(bend) + ' ' + n1(-h); }
    s.add(path(gr, 'none', 0.85, null, ' stroke="#2b2410" stroke-width="1.6"'));
    let gl = '';
    for (let i = 0; i < 40; i++) gl += circ(sx + (r() - 0.5) * W * 0.9, gy + (r() - 0.7) * H * 0.4, 1 + r() * 2.5, '#fff2c8', 0.4 + r() * 0.5);
    s.add(grp(gl, ' filter="' + s.blur(1) + '"'));
  };

  /* 沙丘：迎光面/背光面、锐利沙脊、风纹 */
  SC.dunes = (s, r, v) => {
    const { W, H } = s, ss = v.pal === 'sunset';
    s.add(rect(0, 0, W, H * 0.6, s.lg(ss ? [[0, '#3c3a78'], [0.5, '#c2708a'], [1, '#ffc48a']] : [[0, '#2f6fc4'], [0.7, '#97c4ee'], [1, '#f1e0c6']])));
    if (ss) s.add(circ(W * 0.25, H * 0.5, W * 0.6, s.rg([[0, '#fff1c8', 0.9], [0.2, '#ffc58a', 0.4], [1, '#ff9a6a', 0]])));
    const lit = ss ? ['#f2a36c', '#c86a48'] : ['#f6c487', '#e09a5a'], shd = ss ? ['#7a3a3e', '#4a2230'] : ['#b8693a', '#8a4422'];
    [[0.44, 0.1, 0.75], [0.56, 0.14, 0.45], [0.7, 0.18, 0.15], [0.86, 0.2, 0.6]].forEach((row, i) => {
      const by = H * row[0], hh = H * row[1], px = W * (row[2] + (r() - 0.5) * 0.2), py = by - hh, x0 = -W * 0.2, x1 = W * 1.2, fade = (3 - i) * 0.12;
      s.add(path('M' + n1(x0) + ' ' + n1(by + hh * 0.3) + 'Q' + n1(px - W * 0.25) + ' ' + n1(py + hh * 0.1) + ' ' + n1(px) + ' ' + n1(py) + 'Q' + n1(px + W * 0.3) + ' ' + n1(py + hh * 0.5) + ' ' + n1(x1) + ' ' + n1(by + hh * 0.4) + 'L' + n1(x1) + ' ' + n1(H + 10) + 'L' + n1(x0) + ' ' + n1(H + 10) + 'Z', s.lg([[0, mix(lit[0], '#fff0dc', fade)], [1, lit[1]]])));
      s.add(path('M' + n1(px) + ' ' + n1(py) + 'Q' + n1(px + W * 0.05) + ' ' + n1(py + hh * 0.7) + ' ' + n1(px + W * 0.02) + ' ' + n1(by + hh * 1.4) + 'L' + n1(x1) + ' ' + n1(by + hh * 1.4) + 'L' + n1(x1) + ' ' + n1(by + hh * 0.4) + 'Q' + n1(px + W * 0.3) + ' ' + n1(py + hh * 0.5) + ' ' + n1(px) + ' ' + n1(py) + 'Z', s.lg([[0, mix(shd[0], '#e8c8b0', fade)], [1, shd[1]]], 0, 0, 1, 1)));
      let rp = '';
      for (let k = 0; k < 6; k++) { const y = by + hh * (0.3 + k * 0.18); rp += 'M' + n1(x0) + ' ' + n1(y) + 'Q' + n1(px - W * 0.2) + ' ' + n1(y - hh * 0.15) + ' ' + n1(px - W * 0.02) + ' ' + n1(y + hh * 0.1); }
      s.add(path(rp, 'none', 0.18, null, ' stroke="' + shd[0] + '" stroke-width="1.2"'));
    });
    if (!ss) for (let i = 0; i < 3; i++) s.add(circ(W * (0.6 + i * 0.05), H * (0.47 - i * 0.004), 1.6, '#3a2010'));
  };

  /* 雾中森林：层层树线、丁达尔光束 */
  SC.forest = (s, r) => {
    const { W, H } = s;
    full(s, s.lg([[0, '#dfe7e2'], [0.5, '#c4d2cc'], [1, '#9fb3a8']]));
    for (let i = 0; i < 6; i++) { const x = W * (0.45 + i * 0.1); s.add(path('M' + n1(x) + ' -10L' + n1(x + W * 0.05) + ' -10L' + n1(x - W * 0.3 + i * 20) + ' ' + n1(H + 10) + 'L' + n1(x - W * 0.42 + i * 20) + ' ' + n1(H + 10) + 'Z', '#fffbe8', 0.16, s.blur(10))); }
    ['#a9bab2', '#8ea398', '#6d8579', '#4a6356', '#2a3f34'].forEach((c, i) => {
      const base = H * (0.42 + i * 0.13);
      s.add(path(treeline(r, W, base, H * (0.12 + i * 0.05), { w: 8 + i * 4 }) + 'M' + n1(-12) + ' ' + n1(base) + 'L' + n1(W + 12) + ' ' + n1(base) + 'L' + n1(W + 12) + ' ' + n1(H + 10) + 'L-12 ' + n1(H + 10) + 'Z', c));
      if (i < 4) s.add(rect(0, base - H * 0.03, W, H * 0.07, '#eef2ec', 0.45, s.blur(12)));
    });
    let tr = '';
    for (let i = 0; i < 6; i++) { const x = r() < 0.5 ? r() * W * 0.25 : W * (0.75 + r() * 0.25); tr += pine(x, H + 10, H * (0.45 + r() * 0.25), W * (0.16 + r() * 0.08), r); }
    s.add(path(tr, '#15241c'));
  };

  /* 星空：银河、暗尘带、山丘剪影、亮着灯的帐篷 */
  SC.starry = (s, r, v) => {
    const { W, H } = s, cx = W * 0.5, cy = H * 0.42, ang = -32;
    full(s, s.lg([[0, '#03050e'], [0.55, '#0b1532'], [1, '#2a3d66']]));
    s.add(ell(cx, cy, W * 0.9, H * 0.12, s.rg([[0, '#c9b8ff', 0.5], [0.5, '#6a6ab8', 0.25], [1, '#2a2a6a', 0]]), 1, s.blur(24), rot(ang, cx, cy)));
    s.add(ell(cx + W * 0.1, cy - H * 0.04, W * 0.4, H * 0.05, '#ffd9b8', 0.25, s.blur(20), rot(ang, cx, cy)));
    let d = '';
    const ca = Math.cos(ang * Math.PI / 180), sa = Math.sin(ang * Math.PI / 180);
    for (let i = 0; i < 420; i++) {
      const u = (r() - 0.5) * W * 2, g = (r() + r() + r() - 1.5) * H * 0.12, x = cx + u * ca - g * sa, y = cy + u * sa + g * ca;
      if (x > 0 && x < W && y > 0 && y < H) d += 'M' + n1(x) + ' ' + n1(y) + 'h1v1h-1z';
    }
    s.add(path(d, '#fff', 0.7));
    s.add(ell(cx, cy + H * 0.01, W * 0.7, H * 0.025, '#05060f', 0.5, s.blur(10), rot(ang, cx, cy)));
    stars(s, r, 160, H * 0.9, 1);
    s.add(rect(0, H * 0.7, W, H * 0.2, '#ff9a5a', 0.12, s.blur(30)));
    const hill = ridgePts(r, W, H * 0.86, H * 0.12, W * 0.5, {});
    s.add(path(closeTo(hill, H + 10), '#05070c'));
    if (v.tent) {
      const tx = W * 0.62, ty = hill[Math.round((tx + 12) / 5)][1] + 6, tw = W * 0.09;
      s.add(circ(tx, ty - tw * 0.3, tw * 1.6, '#ffb45a', 0.25, s.blur(16)));
      s.add(path('M' + n1(tx - tw) + ' ' + n1(ty) + 'L' + n1(tx) + ' ' + n1(ty - tw * 0.9) + 'L' + n1(tx + tw) + ' ' + n1(ty) + 'Z', s.lg([[0, '#ffd08a'], [1, '#ff8a3a']])));
      s.add(path('M' + n1(tx) + ' ' + n1(ty - tw * 0.9) + 'L' + n1(tx - tw * 0.18) + ' ' + n1(ty) + 'L' + n1(tx + tw * 0.18) + ' ' + n1(ty) + 'Z', '#6a3010', 0.6));
      s.add(path(pine(W * 0.2, ty + 14, H * 0.22, W * 0.1, r) + pine(W * 0.27, ty + 12, H * 0.15, W * 0.07, r), '#05070c'));
    }
  };

  /* 拿铁俯拍：木桌纹理、叶影、杯碟、拉花 */
  SC.coffee = (s, r, v) => {
    const { W, H } = s, light = v.pal === 'light', nz = vnoise(r);
    full(s, light ? '#e9e2d6' : '#7a4f33');
    let gr = '';
    for (let i = 0; i < (light ? 10 : 34); i++) { const y = r() * H; let d = 'M-10 ' + n1(y); for (let x = 0; x <= W + 40; x += 40) d += 'L' + x + ' ' + n1(y + nz(x / 200 + i, 3) * 14); gr += path(d, 'none', 0.12 + r() * 0.2, null, ' stroke="' + (r() < 0.5 ? (light ? '#cfc4b2' : '#4a2c1a') : (light ? '#fffaf0' : '#a3714a')) + '" stroke-width="' + n1(0.8 + r() * 3) + '"'); }
    s.add(gr);
    s.add(path('M' + n1(W * 0.2) + ' -20L' + n1(W + 20) + ' -20L' + n1(W + 20) + ' ' + n1(H * 0.6) + 'Z', '#fff6e0', 0.22, s.blur(18)));
    const cx = W * (v.cx || 0.5), cy = H * (v.cy || 0.52), R = Math.min(W, H) * 0.3;
    s.add(circ(cx + R * 0.12, cy + R * 0.14, R * 1.05, '#000', 0.35, s.blur(14)));
    s.add(circ(cx, cy, R, s.rg([[0, '#ffffff'], [0.75, '#f3f0ea'], [1, '#d8d2c8']])));
    s.add(circ(cx, cy, R * 0.82, 'none', 0.5, null, ' stroke="#e2ddd4" stroke-width="2"'));
    s.add(path('M' + n1(cx + R * 0.62) + ' ' + n1(cy - R * 0.12) + 'h' + n1(R * 0.32) + 'a' + n1(R * 0.12) + ' ' + n1(R * 0.12) + ' 0 0 1 0 ' + n1(R * 0.24) + 'h-' + n1(R * 0.32) + 'z', '#f7f5f0', 1, null, ' stroke="#d9d4cb" stroke-width="1.5"'));
    s.add(circ(cx + R * 0.05, cy + R * 0.07, R * 0.7, '#000', 0.25, s.blur(6)));
    s.add(circ(cx, cy, R * 0.68, s.rg([[0, '#ffffff'], [0.9, '#f4f1ec'], [1, '#cfc9be']])));
    s.add(circ(cx, cy, R * 0.56, s.rg([[0, '#d6a26a'], [0.55, '#b07038'], [0.85, '#7a4420'], [1, '#5a2e14']])));
    const hk = R * 0.32;
    s.add(path('M' + n1(cx) + ' ' + n1(cy + hk * 0.9) + 'C' + n1(cx - hk * 1.6) + ' ' + n1(cy - hk * 0.1) + ' ' + n1(cx - hk * 0.9) + ' ' + n1(cy - hk * 1.2) + ' ' + n1(cx) + ' ' + n1(cy - hk * 0.45) + 'C' + n1(cx + hk * 0.9) + ' ' + n1(cy - hk * 1.2) + ' ' + n1(cx + hk * 1.6) + ' ' + n1(cy - hk * 0.1) + ' ' + n1(cx) + ' ' + n1(cy + hk * 0.9) + 'Z', '#f7ead6', 0.96, s.blur(1.2)));
    s.add(path('M' + n1(cx) + ' ' + n1(cy + hk * 0.9) + 'L' + n1(cx) + ' ' + n1(cy + R * 0.5), 'none', 0.9, s.blur(0.8), ' stroke="#f7ead6" stroke-width="3"'));
    s.add(ell(cx - R * 0.2, cy - R * 0.28, R * 0.12, R * 0.05, '#fff', 0.3, s.blur(3)));
    s.add(path('M' + n1(cx - R * 0.95) + ' ' + n1(cy + R * 0.2) + 'l' + n1(-R * 0.1) + ' ' + n1(R * 0.75), 'none', 1, null, ' stroke="#c9c9c9" stroke-width="6" stroke-linecap="round"'));
    s.add(ell(cx - R * 0.93, cy + R * 0.12, R * 0.07, R * 0.13, '#e8e8e8', 1, null, ' stroke="#a8a8a8" stroke-width="1"'));
    let lv = '';
    for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H * 0.45; lv += ell(x, y, W * 0.06, W * 0.022, '#1a0e06', 1, null, rot(r() * 180, x, y)); }
    s.add(grp(lv, ' opacity=".22" filter="' + s.blur(7) + '"'));
  };

  /* 海滩航拍：深浅海水、浪花、沙滩、遮阳伞 */
  SC.beach = (s, r) => {
    const { W, H } = s, nz = vnoise(r);
    full(s, s.lg([[0, '#0b4c7c'], [0.45, '#138aa8'], [0.75, '#27c0c8'], [1, '#7fe3d6']], 0, 0, 1, 0.6));
    const shore = [];
    for (let y = -10; y <= H + 10; y += 12) shore.push([W * 0.58 + nz(y / 160, 4) * W * 0.12 + y * 0.12, y]);
    s.add(path(P(shore.map(p => [p[0] - W * 0.1, p[1]])) + 'L' + n1(W + 10) + ' ' + n1(H + 10) + 'L' + n1(W + 10) + ' -10Z', '#8ff0dc', 0.55, s.blur(10)));
    s.add(path(P(shore) + 'L' + n1(W + 10) + ' ' + n1(H + 10) + 'L' + n1(W + 10) + ' -10Z', s.lg([[0, '#f6e4bf'], [1, '#e8cf9e']], 0, 0, 1, 0)));
    for (let k = 0; k < 4; k++) s.add(path(P(shore.map(p => [p[0] - 6 - k * 16 - nz(p[1] / 50 + k, 2) * 8, p[1]])), 'none', 0.85 - k * 0.18, s.blur(n1(1.2 + k * 0.6)), ' stroke="#ffffff" stroke-width="' + n1(4 - k * 0.7) + '"'));
    s.add(path(P(shore.map(p => [p[0] + 6, p[1]])), 'none', 0.35, s.blur(2), ' stroke="#c8a870" stroke-width="6"'));
    const cols = [['#ff5a5a', '#fff'], ['#2a7fff', '#fff'], ['#ffc83a', '#ff7a2a'], ['#3ad17a', '#fff']];
    for (let i = 0; i < 6; i++) {
      const y = H * (0.1 + i * 0.15 + r() * 0.05), x = shore[Math.min(shore.length - 1, Math.round((y + 10) / 12))][0] + W * (0.1 + r() * 0.2), rr = W * 0.035, c = cols[i % 4];
      s.add(circ(x + rr * 0.6, y + rr * 0.5, rr, '#000', 0.18, s.blur(2)));
      let um = '';
      for (let k = 0; k < 8; k++) um += path('M0 0L' + n1(Math.cos(k * Math.PI / 4) * rr) + ' ' + n1(Math.sin(k * Math.PI / 4) * rr) + 'A' + n1(rr) + ' ' + n1(rr) + ' 0 0 1 ' + n1(Math.cos((k + 1) * Math.PI / 4) * rr) + ' ' + n1(Math.sin((k + 1) * Math.PI / 4) * rr) + 'Z', c[k % 2]);
      s.add(grp(um, ' transform="translate(' + n1(x) + ' ' + n1(y) + ')"'));
      s.add(rect(x + rr * 1.3, y - rr * 0.5, rr * 0.5, rr * 1.2, '#ffffff', 0.9, null, ' rx="2"'));
    }
  };

  /* 秋色林荫道：透视小路、两侧红黄树冠、落叶 */
  SC.autumn = (s, r, v) => {
    const { W, H } = s, gold = v.pal === 'gold', vx = W * 0.5, vy = H * 0.52;
    full(s, s.lg([[0, '#f6e9cf'], [0.5, '#f4d7a4'], [1, '#c9a26a']]));
    s.add(circ(vx, vy - H * 0.05, W * 0.6, s.rg([[0, '#fffbe8', 1], [0.3, '#fff0c8', 0.5], [1, '#ffe0a0', 0]])));
    const fc = gold ? ['#f6b22a', '#f7d046', '#e88a1c', '#ffd970'] : ['#e8501d', '#f39b26', '#c42f1c', '#f6c94a'];
    for (let i = 0; i < 18; i++) s.add(circ(vx + (r() - 0.5) * W * 0.6, vy - H * (0.02 + r() * 0.12), W * (0.04 + r() * 0.06), fc[i % 4], 0.6, s.blur(8)));
    s.add(path('M' + n1(vx - 6) + ' ' + n1(vy) + 'L' + n1(vx + 6) + ' ' + n1(vy) + 'L' + n1(W * 0.85) + ' ' + n1(H + 10) + 'L' + n1(W * 0.15) + ' ' + n1(H + 10) + 'Z', s.lg([[0, '#d9b98a'], [1, '#8a6a48']])));
    s.add(path('M-10 ' + n1(vy + 4) + 'L' + n1(vx - 6) + ' ' + n1(vy) + 'L' + n1(W * 0.15) + ' ' + n1(H + 10) + 'L-10 ' + n1(H + 10) + 'ZM' + n1(W + 10) + ' ' + n1(vy + 4) + 'L' + n1(vx + 6) + ' ' + n1(vy) + 'L' + n1(W * 0.85) + ' ' + n1(H + 10) + 'L' + n1(W + 10) + ' ' + n1(H + 10) + 'Z', s.lg([[0, '#b98a4a'], [1, '#6a4a22']])));
    for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 6; k++) {
      const t = (k + 1) / 6, x = vx + side * (W * 0.04 + W * 0.5 * Math.pow(t, 1.4)), yb = vy + (H - vy) * Math.pow(t, 1.2), th = H * 0.5 * t + 20, tw = 2 + 10 * t;
      s.add(path('M' + n1(x - tw / 2) + ' ' + n1(yb) + 'L' + n1(x - tw * 0.3) + ' ' + n1(yb - th) + 'L' + n1(x + tw * 0.3) + ' ' + n1(yb - th) + 'L' + n1(x + tw / 2) + ' ' + n1(yb) + 'Z', '#3a2414'));
      let cr = '';
      for (let j = 0; j < 9; j++) cr += circ(x + (r() - 0.5 - side * 0.3) * W * 0.25 * t, yb - th - (r() - 0.3) * H * 0.18 * t, W * (0.03 + 0.08 * t) * (0.6 + r() * 0.6), fc[j % 4], 0.92);
      s.add(grp(cr, t > 0.6 ? '' : ' filter="' + s.blur(n1(2.5 * (1 - t))) + '"'));
    }
    let lf = '';
    for (let i = 0; i < 60; i++) { const x = r() * W, y = vy + r() * (H - vy) + (r() - 0.5) * 40, sz = 2 + r() * 6 * (y / H); lf += ell(x, y, sz, sz * 0.5, fc[i % 4], 0.9, null, rot(r() * 180, x, y)); }
    for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H * 0.6; lf += ell(x, y, 5, 2.4, fc[i % 4], 0.85, null, rot(r() * 180, x, y)); }
    s.add(lf);
  };

  /* 薰衣草花田：向地平线汇聚的花垄、孤树、夕阳 */
  SC.lavender = (s, r) => {
    const { W, H } = s, hy = H * 0.5, vx = W * 0.5;
    s.add(rect(0, 0, W, hy + 2, s.lg([[0, '#4a4f9a'], [0.5, '#c87a9a'], [0.85, '#ffb27a'], [1, '#ffe0a8']])));
    s.add(circ(W * 0.32, hy - H * 0.03, W * 0.7, s.rg([[0, '#fff4d0', 1], [0.06, '#ffe0a0', 0.85], [0.3, '#ffb070', 0.3], [1, '#ff9a6a', 0]])));
    s.add(path(treeline(r, W, hy + 2, H * 0.025, { w: 6 }), '#4a2f50', 0.85));
    const tx = W * 0.74;
    s.add(rect(tx - 2, hy - H * 0.06, 4, H * 0.06, '#2a1a2a')).add(ell(tx, hy - H * 0.08, W * 0.07, H * 0.045, '#2a1a30')).add(ell(tx - W * 0.03, hy - H * 0.065, W * 0.04, H * 0.03, '#2a1a30'));
    s.add(rect(0, hy, W, H - hy, s.lg([[0, '#6a4a8a'], [1, '#2a1a40']])));
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n, b = (i + 0.85) / n;
      s.add(path('M' + n1(vx + (a - 0.5) * 30) + ' ' + n1(hy) + 'L' + n1(vx + (b - 0.5) * 30) + ' ' + n1(hy) + 'L' + n1(vx + (b - 0.5) * W * 7) + ' ' + n1(H * 1.6) + 'L' + n1(vx + (a - 0.5) * W * 7) + ' ' + n1(H * 1.6) + 'Z', s.lg([[0, '#9a6ad0'], [0.4, '#7a4ab8'], [1, '#5a2a98']])));
    }
    let fl = '';
    for (let i = 0; i < 260; i++) { const t = Math.pow(r(), 0.6), y = hy + (H - hy) * t; fl += 'M' + n1(r() * W) + ' ' + n1(y) + 'v-' + n1(2 + 18 * t); }
    s.add(path(fl, 'none', 0.8, null, ' stroke="#c9a2f0" stroke-width="2" stroke-linecap="round"'));
    s.add(rect(0, hy, W, H * 0.1, '#ffc08a', 0.25, s.blur(10)));
  };

  /* 灯塔：海崖、塔身红白条纹、灯光束 */
  SC.lighthouse = (s, r) => {
    const { W, H } = s, hy = H * 0.62;
    s.add(rect(0, 0, W, hy + 2, s.lg([[0, '#1a2350'], [0.5, '#5a4a8a'], [0.85, '#e0848a'], [1, '#ffbf8a']])));
    stars(s, r, 40, hy * 0.4, 0.6);
    s.add(circ(W * 0.2, hy, W * 0.6, s.rg([[0, '#ffd9a0', 0.8], [0.3, '#ff9a7a', 0.25], [1, '#ff9a7a', 0]])));
    s.add(rect(0, hy, W, H - hy, s.lg([[0, '#6a5a8a'], [0.3, '#2a2a5a'], [1, '#0a0c22']])));
    let wv = '';
    for (let i = 0; i < 40; i++) { const t = r(); wv += ell(r() * W, hy + (H - hy) * t, W * (0.04 + 0.15 * t), 0.8 + 1.5 * t, '#ffc8a0', 0.08 + r() * 0.12); }
    s.add(wv);
    const cliff = ridgePts(r, W, H * 0.7, H * 0.16, W * 0.3, { bias: 0.8, peakX: W * 0.85 }).map(p => [p[0], p[1] + Math.max(0, (W * 0.5 - p[0])) * 0.6]);
    s.add(path(closeTo(cliff, H + 10), s.lg([[0, '#2a1e30'], [1, '#0a0810']])));
    const lx = W * 0.72, ly = cliff[Math.round((lx + 12) / 5)][1] + 4, lh = H * 0.22, lw = W * 0.06, top = ly - lh;
    s.add(path('M' + n1(lx) + ' ' + n1(top + 2) + 'L-60 ' + n1(top - H * 0.12) + 'L-60 ' + n1(top + H * 0.14) + 'Z', s.lg([[0, '#fff8d8', 0.7], [1, '#fff3c0', 0]], 1, 0, 0, 0), 0.8, s.blur(5)));
    s.add(path('M' + n1(lx - lw / 2) + ' ' + n1(ly) + 'L' + n1(lx - lw * 0.32) + ' ' + n1(top + 14) + 'L' + n1(lx + lw * 0.32) + ' ' + n1(top + 14) + 'L' + n1(lx + lw / 2) + ' ' + n1(ly) + 'Z', s.lg([[0, '#f4ece4'], [1, '#b8aab0']], 0, 0, 1, 0)));
    for (let k = 0; k < 3; k++) { const y0 = top + 14 + (lh - 14) * (k * 0.33 + 0.1), y1 = y0 + (lh - 14) * 0.13, w0 = lw * (0.32 + 0.18 * (y0 - top) / lh), w1 = lw * (0.32 + 0.18 * (y1 - top) / lh); s.add(path('M' + n1(lx - w0) + ' ' + n1(y0) + 'L' + n1(lx + w0) + ' ' + n1(y0) + 'L' + n1(lx + w1) + ' ' + n1(y1) + 'L' + n1(lx - w1) + ' ' + n1(y1) + 'Z', '#c8302a')); }
    s.add(rect(lx - lw * 0.45, top + 10, lw * 0.9, 5, '#2a2028')).add(rect(lx - lw * 0.25, top - 4, lw * 0.5, 14, '#fff6c8')).add(path('M' + n1(lx - lw * 0.32) + ' ' + n1(top - 4) + 'L' + n1(lx) + ' ' + n1(top - 16) + 'L' + n1(lx + lw * 0.32) + ' ' + n1(top - 4) + 'Z', '#2a2028'));
    s.add(circ(lx, top + 3, W * 0.08, '#fff2b0', 0.55, s.blur(10)));
  };

  /* 雨夜散景：彩色光斑 + 玻璃上的水珠 */
  SC.bokeh = (s, r) => {
    const { W, H } = s, cs = ['#ff6a5a', '#ffc15a', '#5ad1ff', '#ff5ad1', '#fff3d6', '#ffa04a'];
    full(s, s.lg([[0, '#0c0a1e'], [0.6, '#1c1238'], [1, '#2a1630']]));
    for (let i = 0; i < 34; i++) { const c = cs[i % cs.length]; s.add(circ(r() * W, H * (0.15 + r() * 0.8), W * (0.03 + r() * 0.09), s.rg([[0, c, 0.35], [0.82, c, 0.5], [0.95, c, 0.85], [1, c, 0]]), 0.4 + r() * 0.5, s.blur(n1(0.5 + r() * 3)))); }
    let dr = '';
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, rr = 1.5 + r() * r() * 9;
      dr += ell(x, y, rr, rr * 1.15, '#000', 0.35) + circ(x - rr * 0.3, y - rr * 0.35, rr * 0.35, '#fff', 0.55);
      if (rr > 6 && r() < 0.5) dr += path('M' + n1(x) + ' ' + n1(y + rr) + 'q' + n1((r() - 0.5) * 6) + ' ' + n1(rr * 3) + ' 0 ' + n1(rr * 6), 'none', 0.25, null, ' stroke="#fff" stroke-width="1.2"');
    }
    s.add(dr);
  };

  /* ---------- 成片：暗角 + 颗粒 ---------- */
  const DIMS = { p: [600, 800], l: [800, 600], w: [800, 450], s: [700, 700] };
  function make(spec) {
    spec = spec || {};
    const o = DIMS[spec.o] ? spec.o : 'p', d = DIMS[o];
    const s = NS._seedArt.Svg(d[0], d[1]);
    const r = OSSim.u.rng((spec.seed || 1) * 7919 + 13);
    (SC[spec.scene] || SC.sea)(s, r, spec.v || {});
    const gid = s.id('g'), vg = s.rg([[0, '#000', 0], [0.62, '#000', 0], [1, '#000', spec.vig == null ? 0.38 : spec.vig]], d[0] / 2, d[1] / 2, Math.max(d[0], d[1]) * 0.72, 1);
    s.def('<filter id="' + gid + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="' + ((spec.seed || 1) % 97) + '" stitchTiles="stitch"/><feColorMatrix values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1"/></filter>');
    s.add(rect(0, 0, d[0], d[1], vg));
    s.add(rect(0, 0, d[0], d[1], null, spec.grain == null ? 0.09 : spec.grain, 'url(#' + gid + ')', ' style="mix-blend-mode:overlay"'));
    const k = spec.px || 2;
    return s.out(d[0] * k, d[1] * k);
  }
  const SCENES = Object.keys(SC);
  NS.photoGen = {
    make, scenes: SCENES, dims: DIMS,
    random(seed) { const r = OSSim.u.rng(seed || Date.now()); return make({ scene: SCENES[(r() * SCENES.length) | 0], seed: (r() * 1e6) | 0, o: r() < 0.6 ? 'p' : 'l' }); }
  };
})();

/* ---------- 种子树：30 张照片、备忘录、我的 iPhone、iCloud 云盘 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const DAY = 864e5;
  const M = '/var/mobile';

  /* [场景, 参数, 方向, 几天前, 时刻, 地点, 关键词, 附加] —— 按时间先后，IMG_0001 最早 */
  const PHOTOS = [
    ['peaks', { pal: 'dawn' }, 'p', 121, '06:42', '新疆 · 喀纳斯湖', ['风景', '山', '湖', '旅行', '日出', '雪山'], { fav: 1, live: 1, mem: 'xj' }],
    ['forest', {}, 'p', 120, '08:15', '新疆 · 喀纳斯', ['风景', '森林', '雾', '旅行'], { mem: 'xj' }],
    ['starry', { tent: 1 }, 'l', 119, '23:48', '新疆 · 禾木村', ['星空', '夜景', '旅行', '银河'], { fav: 1, mem: 'xj' }],
    ['dunes', {}, 'l', 96, '17:20', '甘肃 · 敦煌鸣沙山', ['沙漠', '旅行'], { mem: 'dh' }],
    ['dunes', { pal: 'sunset' }, 'p', 96, '18:51', '甘肃 · 敦煌', ['沙漠', '日落', '旅行'], { live: 1, mem: 'dh' }],
    ['sea', { pal: 'gold', boat: 1 }, 'l', 78, '18:32', '海南 · 三亚湾', ['日落', '海', '旅行', '帆船'], { fav: 1, mem: 'sy' }],
    ['beach', {}, 'p', 77, '11:05', '海南 · 蜈支洲岛', ['海', '海滩', '旅行'], { mem: 'sy' }],
    ['sea', { pal: 'pink', person: 1 }, 'p', 77, '18:44', '海南 · 三亚', ['日落', '海', '人物'], { person: '阿杰', live: 1, mem: 'sy', focus: [0.32, 0.8] }],
    ['coffee', {}, 'p', 64, '15:20', '上海 · 武康路', ['美食', '咖啡', '拿铁'], { mem: 'sh' }],
    ['city', { moon: 1, tower: 0.62 }, 'l', 63, '21:10', '上海 · 外滩', ['城市', '夜景', '江'], { fav: 1, mem: 'sh' }],
    ['bokeh', {}, 'p', 63, '22:02', '上海 · 南京东路', ['夜景', '城市', '雨'], { mem: 'sh' }],
    ['catWindow', {}, 'p', 55, '17:46', '家', ['猫', '宠物', '窗'], { pet: '布丁', fav: 1, portrait: 1, focus: [0.42, 0.58] }],
    ['flower', { pal: 'pink' }, 'p', 48, '10:12', '杭州 · 太子湾公园', ['花', '粉色'], { portrait: 1 }],
    ['lavender', {}, 'l', 47, '18:20', '杭州 · 富阳', ['花', '日落', '薰衣草'], { live: 1 }],
    ['autumn', {}, 'p', 34, '14:40', '南京 · 中山陵', ['秋天', '树', '红叶'], { fav: 1, mem: 'nj' }],
    ['autumn', { pal: 'gold' }, 'l', 33, '10:03', '南京 · 栖霞山', ['秋天', '树', '银杏'], { mem: 'nj' }],
    ['dog', {}, 'p', 27, '17:15', '杭州 · 西溪湿地', ['狗', '宠物', '草地'], { pet: '可乐', focus: [0.38, 0.75] }],
    ['clouds', { ground: 1 }, 'l', 21, '13:30', '云南 · 大理', ['云', '天空', '旅行'], { mem: 'dl' }],
    ['peaks', { pal: 'day' }, 'w', 20, '09:45', '云南 · 洱海', ['风景', '湖', '旅行', '雪山'], { pano: 1, mem: 'dl' }],
    ['abstract', { pal: 'warm' }, 'p', 15, '20:00', '杭州 · 西湖区', ['抽象', '灯光'], {}],
    ['lighthouse', {}, 'p', 12, '18:05', '福建 · 厦门', ['海', '日落', '灯塔'], { live: 1 }],
    ['city', { blue: 1, trails: 1 }, 'p', 9, '19:22', '杭州 · 钱江新城', ['城市', '夜景', '车流'], {}],
    ['catWindow', { pal: 'morning', cx: 0.55 }, 'l', 6, '09:30', '家', ['猫', '宠物', '窗'], { pet: '布丁', live: 1, focus: [0.55, 0.55] }],
    ['blossom', {}, 'p', 5, '11:20', '杭州 · 植物园', ['花', '樱花'], {}],
    ['clouds', { pal: 'sunset' }, 'l', 3, '17:58', '杭州 · 宝石山', ['云', '日落', '天空'], { fav: 1 }],
    ['coffee', { pal: 'light', cx: 0.45 }, 'l', 2, '09:12', '杭州 · 南山路', ['美食', '咖啡', '早餐'], {}],
    ['dog', { pal: 'evening', dx: 0.6, sx: 0.3 }, 'l', 1, '18:02', '杭州 · 西湖', ['狗', '宠物'], { pet: '可乐', live: 1, focus: [0.6, 0.75] }],
    ['peaks', { pal: 'blue' }, 'p', 1, '18:40', '杭州 · 西湖', ['风景', '湖', '夜景'], {}],
    ['sea', { pal: 'dusk', rocks: 1, sx: 0.62, hy: 0.56 }, 'p', 0, '06:21', '浙江 · 舟山朱家尖', ['日出', '海'], { live: 1 }],
    ['flower', { pal: 'white', petals: 13, thin: 1, cx: 0.48 }, 'p', 0, '08:40', '杭州 · 西湖区', ['花'], { portrait: 1 }]
  ];
  const DIMS = { p: [3024, 4032], l: [4032, 3024], w: [4032, 2268], s: [3024, 3024] };
  const MEMORIES = [
    { id: 'xj', title: '新疆之旅', style: 'warm' }, { id: 'dh', title: '敦煌 · 大漠落日', style: 'gold' },
    { id: 'sy', title: '三亚的海', style: 'blue' }, { id: 'sh', title: '上海周末', style: 'night' },
    { id: 'nj', title: '秋日南京', style: 'gold' }, { id: 'dl', title: '在大理', style: 'blue' },
    { id: 'pets', title: '布丁和可乐', style: 'warm', pets: 1 }
  ];
  const ALBUMS = [{ name: '旅行', tag: '旅行' }, { name: '毛孩子', tag: '宠物' }, { name: '夜景', tag: '夜景' }, { name: '美食', tag: '美食' }, { name: '花花草草', tag: '花' }];
  NS.PHOTO_SEED = PHOTOS;

  /* ---------- 备忘录 ---------- */
  const NOTES = [
    ['购物清单.txt', 0, '09:12', 1, '购物清单\n- [x] 牛奶 2 盒\n- [x] 鸡蛋一板\n- [ ] 全麦面包\n- [ ] 西红柿、黄瓜、小葱\n- [ ] 猫砂（布丁的，豆腐砂）\n- [ ] 洗衣凝珠\n- [ ] 周末火锅：肥牛卷、虾滑、娃娃菜、金针菇、宽粉\n'],
    ['工作/周会纪要 11.18.txt', 1, '11:34', 0, '周会纪要 11.18\n参会：王磊、陈思、林小满、赵一鸣\n\n1. 新版本进度：首页改版设计稿已定，开发排期两周，12 月 5 日提测。\n2. 数据：上周日活环比 +6.2%，七日留存基本持平；搜索入口点击率偏低，需要分析原因。\n3. 风险：支付 SDK 升级可能影响老版本，陈思周三前给出兼容方案。\n\n行动项\n- [ ] 小满：整理用户反馈 Top 10，周五前发群里\n- [ ] 一鸣：补全搜索埋点\n- [x] 王磊：和设计确认深色模式配色\n\n下次周会：11 月 25 日（周二）10:00，3 楼会议室\n'],
    ['大理旅行计划.txt', 3, '22:16', 1, '大理旅行计划 🏔️\n时间：12 月 20 日 – 12 月 24 日（4 晚）\n同行：我、阿杰、小雨\n\nDay 1  杭州 → 大理，下午到古城，住人民路附近的民宿\nDay 2  环洱海骑行：才村 → 喜洲古镇（吃喜洲粑粑）→ 双廊看日落\nDay 3  苍山索道、感通寺，晚上去古城听歌\nDay 4  沙溪古镇一日游\nDay 5  睡到自然醒，返程\n\n- [x] 订机票（已出票）\n- [ ] 订民宿，看好两家，周五前定\n- [ ] 租电动车 / 查骑行路线\n- [ ] 带冲锋衣，早晚温差大\n\n预算：人均 3500 左右\n'],
    ['读书笔记｜置身事内.txt', 6, '23:05', 0, '读书笔记｜《置身事内》\n兰小欢 著，读到第五章。\n\n· 地方政府不只是"裁判"，很多时候也是"运动员"，土地财政是理解过去二十年城市化的一把钥匙。\n· 分税制改革之后，财权上收、事权留在地方，缺口靠土地出让和城投平台来补。\n· 书里讲"招商引资"的案例很生动，京东方那一段值得再看一遍。\n\n想法：\n经济学的书最怕空讲理论，这本把数据和故事结合得很好。下周读完写一篇长一点的总结，发到读书会群里。\n'],
    ['健身计划.txt', 12, '07:40', 0, '健身计划（11 月）\n周一：胸 + 三头\n周三：背 + 二头\n周五：腿 + 肩\n周末：有氧 40 分钟（慢跑或游泳）\n\n目标：体脂降到 18%，深蹲 80 kg × 5\n今天：卧推 60 kg 5×5 ✓，引体向上 4×8 ✓\n'],
    ['想看的电影.txt', 20, '21:48', 0, '想看的电影\n- [x] 《海上钢琴师》重映，去 IMAX 看\n- [ ] 《宇宙探索编辑部》\n- [ ] 《花样年华》\n- [x] 《完美的日子》——很治愈\n- [ ] 《沙丘 2》补一下\n- [ ] 《奥本海默》\n'],
    ['工作/2026 Q4 OKR.txt', 41, '16:20', 0, '2026 Q4 OKR\nO1：新版首页上线，体验明显变好\n  KR1 首页首屏加载 < 1.2 秒\n  KR2 搜索点击率提升 20%\n  KR3 用户满意度调研 ≥ 4.5 分\nO2：团队成长\n  KR1 每人完成一次技术分享\n  KR2 整理一份新人上手文档\n'],
    ['小想法.txt', 35, '08:03', 0, '小想法\n周末早起去西湖边跑步，拍一组晨光里的照片。\n给布丁买个新猫爬架，客厅窗边那个位置正好。\n学一下手冲咖啡，先从 V60 开始，豆子试试埃塞俄比亚的。\n阳台种点薄荷和罗勒。\n'],
    ['妈妈的生日礼物.txt', 46, '20:31', 0, '妈妈的生日礼物\n12 月 3 日，提前一周准备。\n候选：\n1. 肩颈按摩仪（她肩颈一直不好）\n2. 羊绒围巾，燕麦色或酒红色\n3. 带爸妈去吃那家杭帮菜\n\n最后决定：围巾 + 吃饭。记得提前订包间！\n']
  ];

  /* ---------- 文稿 ---------- */
  const fakePdf = (title, paras) => '%PDF-1.7\n%BiliBiliOS 文稿占位（仅文本）\n' + title + '\n\n' + paras.join('\n\n') + '\n';
  const key = (theme, slides) => JSON.stringify({ type: 'keynote', theme, slides });
  const pages = (title, body) => JSON.stringify({ type: 'pages', title, body });
  const numbers = (title, sheet) => JSON.stringify({ type: 'numbers', title, sheet });
  const MIME = { key: 'application/x-iwork-keynote-sffkey', pages: 'application/x-iwork-pages-sffpages', numbers: 'application/x-iwork-numbers-sffnumbers', pdf: 'application/pdf', zip: 'application/zip', svg: 'image/svg+xml' };
  const pic = (scene, v, o, seed) => ({ $file: true, data: NS.photoGen.make({ scene, v, o, seed, px: 1 }), mime: MIME.svg });
  const DOCS = [
    ['Documents/待办事项.txt', 0, '08:55', '待办事项\n1. 交水电费（本周五前）\n2. 给布丁约体检，周六上午\n3. 回复王磊关于首页改版的邮件\n4. 整理 11 月的报销单\n5. 买妈妈的生日礼物\n'],
    ['Documents/下载/发票_202611.pdf', 2, '14:21', { $file: true, mime: MIME.pdf, data: fakePdf('电子发票（普通发票）', ['购买方：林小满', '项目名称：*信息技术服务*软件服务费', '金额：¥ 298.00　税额：¥ 17.88', '价税合计（大写）：叁佰壹拾伍圆捌角捌分', '开票日期：2026 年 11 月 17 日']) }],
    ['Documents/下载/大理旅行攻略.pdf', 8, '22:40', { $file: true, mime: MIME.pdf, data: fakePdf('大理旅行攻略（2026 冬季版）', ['一、交通：大理机场距古城约 30 公里，打车 40 分钟左右；高铁可到大理站。', '二、住宿：古城人民路、才村、双廊各有特色，冬天推荐向阳的房间。', '三、必去：洱海生态廊道骑行、喜洲古镇、苍山、沙溪古镇。', '四、美食：喜洲粑粑、乳扇、酸辣鱼、烤饵块、玫瑰鲜花饼。', '五、注意：高原紫外线强，记得防晒；早晚温差大，带外套。']) }],
    ['Documents/下载/壁纸-晨曦山峦.svg', 30, '12:02', pic('peaks', { pal: 'dawn' }, 'p', 901)],
    ['Documents/下载/设计素材.zip', 40, '10:16', { $file: true, mime: MIME.zip, data: 'PK\u0003\u0004 BiliBiliOS 压缩包占位\n图标/\n图标/首页.svg\n图标/搜索.svg\n配色.txt\n' }],
    ['Documents/文稿/年终总结草稿.md', 1, '23:12', '# 2026 年终总结（草稿）\n\n## 一、主要工作\n- 负责首页改版的需求梳理和数据分析\n- 搭建用户反馈周报流程，每周整理 Top 10 问题\n- 参与搜索体验优化，点击率提升 12%\n\n## 二、做得好的\n- 和设计、开发的沟通更顺了，需求返工明显减少\n\n## 三、需要改进\n- 排期估计偏乐观，下半年两次延期\n- 写文档的习惯还要坚持\n\n## 四、明年计划\n1. 系统学习用户研究方法\n2. 每季度做一次技术分享\n'],
    ['Documents/文稿/读书清单.txt', 15, '21:30', '2026 读书清单\n✓ 《置身事内》\n✓ 《人类简史》\n✓ 《原则》\n· 《长安的荔枝》\n· 《被讨厌的勇气》\n· 《设计心理学》\n· 《三体》（重读）\n'],
    ['Documents/文稿/简历_林小满.pdf', 60, '19:05', { $file: true, mime: MIME.pdf, data: fakePdf('林小满 · 产品经理', ['联系方式：xiaoman.lin@icloud.example', '工作经历：2022 – 至今　某互联网公司　产品经理，负责内容社区与搜索。', '教育背景：2018 – 2022　浙江大学　信息管理与信息系统　本科', '技能：需求分析、数据分析（SQL）、原型设计、用户研究']) }],
    ['Documents/文稿/租房合同.pdf', 200, '15:40', { $file: true, mime: MIME.pdf, data: fakePdf('房屋租赁合同', ['出租方（甲方）：张先生　承租方（乙方）：林小满', '房屋地址：杭州市西湖区某小区 3 幢 1 单元', '租期：2026 年 5 月 1 日至 2027 年 4 月 30 日', '租金：每月人民币 4,200 元，按季度支付。']) }],
    ['Documents/Keynote/产品发布会.key', 5, '17:48', { $file: true, mime: MIME.key, data: key('gradient', [{ title: '全新首页', sub: '更快 · 更好找 · 更懂你' }, { title: '首屏加载 1.1 秒', sub: '比上一版快 38%' }, { title: '搜索，一步到位', sub: '智能联想 + 历史记录' }, { title: '谢谢', sub: '2026 年 12 月' }]) }],
    ['Documents/Pages/西北旅行游记.pages', 100, '22:10', { $file: true, mime: MIME.pages, data: pages('西北旅行游记', ['七月的喀纳斯，清晨六点的湖面像一面镜子，雪山倒映在水里，连呼吸都放轻了。', '在禾木村的那个晚上，我们躺在山坡上看银河，帐篷里的灯是整个山谷唯一的光。', '后来去了敦煌，鸣沙山的日落把沙丘染成金色，风一吹，脚印很快就不见了。']) }],
    ['Documents/Numbers/家庭预算 2026.numbers', 10, '20:05', { $file: true, mime: MIME.numbers, data: numbers('家庭预算 2026', [['项目', '9 月', '10 月', '11 月'], ['房租', '4200', '4200', '4200'], ['餐饮', '2310', '2650', '1980'], ['交通', '420', '380', '350'], ['宠物', '560', '300', '820'], ['娱乐', '900', '1500', '600'], ['合计', '8390', '9030', '7950']]) }],
    ['Documents/照片导出/三亚日落.svg', 70, '21:00', pic('sea', { pal: 'gold', boat: 1 }, 'l', 905)],
    ['Documents/照片导出/外滩夜景.svg', 62, '09:30', pic('city', { moon: 1, tower: 0.62 }, 'l', 909)],
    ['iCloud/欢迎使用 iCloud 云盘.pdf', 300, '10:00', { $file: true, mime: MIME.pdf, data: fakePdf('欢迎使用 iCloud 云盘', ['iCloud 云盘让你在所有设备上安全地存储和访问文件。', '在"文件" App 中，你可以浏览、搜索和整理所有文件，包括 iCloud 云盘里的文件。', '你在一台设备上做的更改，会同步到所有设备。']) }],
    ['iCloud/桌面/周报模板.md', 25, '09:40', '# 周报 · 第 __ 周\n\n## 本周完成\n- \n\n## 下周计划\n- \n\n## 需要协调\n- \n'],
    ['iCloud/文稿/项目周报 第 46 周.md', 4, '18:30', '# 项目周报 · 第 46 周\n\n**进度**：首页改版开发中（60%），搜索联想已提测。\n\n**数据**：日活 +6.2%，搜索点击率 8.4%。\n\n**风险**：支付 SDK 兼容问题，预计周三给出方案。\n'],
    ['iCloud/文稿/论文参考文献.txt', 90, '14:12', '[1] Norman D. The Design of Everyday Things. Basic Books, 2013.\n[2] Krug S. Don\'t Make Me Think. New Riders, 2014.\n[3] 兰小欢. 置身事内. 上海人民出版社, 2021.\n'],
    ['iCloud/Keynote/产品路线图 2027.key', 14, '11:02', { $file: true, mime: MIME.key, data: key('dark', [{ title: '2027 产品路线图', sub: '内容社区 · 搜索 · 会员' }, { title: 'Q1 社区改版', sub: '话题广场、创作者中心' }, { title: 'Q2 智能搜索', sub: '语义搜索与个性推荐' }]) }],
    ['iCloud/Numbers/2026 记账.numbers', 7, '22:45', { $file: true, mime: MIME.numbers, data: numbers('2026 记账', [['日期', '类别', '金额', '备注'], ['11/12', '餐饮', '86', '和阿杰吃饭'], ['11/14', '交通', '42', '打车'], ['11/15', '购物', '329', '猫爬架'], ['11/17', '餐饮', '38', '咖啡+面包']]) }],
    ['iCloud/Pages/', 120, '10:00', null],
    ['iCloud/共享/团队合照.svg', 18, '16:40', pic('abstract', { pal: 'pastel' }, 'l', 913)],
    ['iCloud/共享/年会活动策划.pdf', 11, '15:05', { $file: true, mime: MIME.pdf, data: fakePdf('2026 年会活动策划方案', ['时间：2027 年 1 月 16 日（周六）下午', '地点：西湖边某酒店宴会厅', '流程：签到 → 年度回顾 → 颁奖 → 节目表演 → 抽奖', '负责人：陈思（统筹）、林小满（节目）']) }]
  ];

  function at(now, days, hm) {
    const d = new Date(now - days * DAY), p = hm.split(':');
    d.setHours(+p[0], +p[1], (days * 7 + +p[1]) % 60, 0);
    let t = d.getTime();
    if (t > now - 60000) t = now - (5 + (+p[1] % 20)) * 60000 - days * 1000;
    return t;
  }
  function put(tree, abs, val) {
    const parts = abs.split('/').filter(Boolean);
    let n = tree;
    for (let i = 0; i < parts.length - 1; i++) n = n[parts[i]] = n[parts[i]] || {};
    const last = parts[parts.length - 1];
    if (val === null) n[last] = n[last] || {}; else n[last] = val;
  }

  NS.fsSeed = function () {
    const now = Date.now(), tree = {}, dates = {};
    ['Documents/下载', 'Documents/文稿', 'Documents/Keynote', 'Documents/Pages', 'Documents/Numbers', 'iCloud/桌面', 'iCloud/文稿', 'iCloud/Keynote', 'iCloud/Numbers', 'iCloud/Pages', 'iCloud/共享', 'Media/DCIM/100APPLE', 'Media/PhotoData', 'Library/Notes/工作', 'Library/Preferences']
      .forEach(p => put(tree, M + '/' + p, null));
    /* 照片 */
    const items = {};
    PHOTOS.forEach((p, i) => {
      const name = 'IMG_' + String(i + 1).padStart(4, '0') + '.svg', t = at(now, p[3], p[4]), dm = DIMS[p[2]];
      put(tree, M + '/Media/DCIM/100APPLE/' + name, { $file: true, mime: 'image/svg+xml', data: NS.photoGen.make({ scene: p[0], v: p[1], o: p[2], seed: i * 37 + 11 }) });
      dates[M + '/Media/DCIM/100APPLE/' + name] = t;
      items[name] = Object.assign({ t, w: dm[0], h: dm[1], loc: p[5], tags: p[6], cam: p[2] === 'w' ? '广角镜头 — 13 mm ƒ2.2' : '主摄 — 24 mm ƒ1.78' }, p[7]);
    });
    put(tree, M + '/Media/PhotoData/meta.json', JSON.stringify({ v: 1, items, deleted: {}, memories: MEMORIES, albums: ALBUMS }));
    /* 备忘录 */
    const nmeta = {};
    NOTES.forEach(n => {
      const t = at(now, n[1], n[2]);
      put(tree, M + '/Library/Notes/' + n[0], n[4]);
      dates[M + '/Library/Notes/' + n[0]] = t;
      nmeta[n[0]] = { c: t - (n[1] + 1) * 3600e3 * 7, pin: n[3] ? 1 : 0 };
    });
    put(tree, M + '/Library/Notes/.meta.json', JSON.stringify({ v: 1, notes: nmeta }));
    /* 文稿 */
    DOCS.forEach(d => {
      const p = M + '/' + d[0].replace(/\/$/, '');
      put(tree, p, d[3]);
      dates[p] = at(now, d[1], d[2]);
    });
    /* 目录时间 = 里面最新文件的时间 */
    Object.keys(dates).forEach(p => {
      const parts = p.split('/');
      for (let i = parts.length - 1; i > 3; i--) { const a = parts.slice(0, i).join('/'); dates[a] = Math.max(dates[a] || 0, dates[p]); }
    });
    put(tree, M + '/Library/Caches/seed-dates.json', JSON.stringify(dates));
    setTimeout(() => { const s = NS.current; if (s && s.fsReady) s.fsReady.then(fs => fs && NS.fixSeedDates(fs)); }, 0);
    return tree;
  };

  /* 把 seed-dates.json 里记录的时间写进文件节点（VFS 种子不支持指定 mtime，这里一次性修正） */
  NS.fixSeedDates = function (fs) {
    const F = M + '/Library/Caches/seed-dates.json';
    if (!fs || !fs.exists(F)) return false;
    let map = {};
    try { map = JSON.parse(fs.read(F)); } catch (e) {}
    const root = fs.root;
    if (root && root.c) Object.keys(map).forEach(p => {
      let n = root;
      p.split('/').filter(Boolean).forEach(k => { n = n && n.c ? n.c[k] : null; });
      if (n) { n.m = map[p]; n.ct = map[p]; }
    });
    try { fs.rm(F); } catch (e) {}
    return true;
  };
})();

/* ---------- 照片库：相机写入、照片读取/删除/收藏，共用一份元数据 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const DIR = '/var/mobile/Media/DCIM/100APPLE', META = '/var/mobile/Media/PhotoData/meta.json', TRASH = '/var/mobile/Media/PhotoData/Deleted';
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/svg+xml': 'svg', 'video/webm': 'webm', 'video/mp4': 'mp4' };
  const blank = () => ({ v: 1, items: {}, deleted: {}, memories: [], albums: [] });

  function readMeta(fs) {
    try { const m = JSON.parse(fs.read(META)); m.items = m.items || {}; m.deleted = m.deleted || {}; m.memories = m.memories || []; m.albums = m.albums || []; return m; }
    catch (e) { return blank(); }
  }
  function writeMeta(fs, m) { fs.write(META, JSON.stringify(m), { parents: true }); }
  function itemOf(st, e) {
    const it = Object.assign({ t: st.mtime, w: 3024, h: 4032, tags: [] }, e || {});
    it.name = st.name; it.path = st.path; it.size = st.size; it.mime = st.mime; it.m = st.mtime;
    it.video = /^video\//.test(st.mime);
    return it;
  }
  const isMedia = s => !s.isDir && /^(image|video)\//.test(s.mime);
  function maxNum(fs) {
    let max = 0;
    [DIR, TRASH].forEach(d => { if (fs.isDir(d)) fs.list(d).forEach(s => { const m = /^IMG_(\d+)/.exec(s.name); if (m) max = Math.max(max, +m[1]); }); });
    return max;
  }
  /* data: URL → Blob（同步） */
  function dataToBlob(d) {
    const i = d.indexOf(','), head = d.slice(5, i), b64 = /;base64/.test(head), mime = head.split(';')[0] || 'application/octet-stream';
    if (!b64) return new Blob([decodeURIComponent(d.slice(i + 1))], { type: mime });
    const bin = atob(d.slice(i + 1)), arr = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return new Blob([arr], { type: mime });
  }
  const urls = new Map();

  const lib = NS.photoLib = {
    DIR, META, TRASH,
    meta: readMeta, saveMeta: writeMeta,
    /* 图库全部项目（按拍摄时间从旧到新） */
    list(fs) {
      if (!fs || !fs.isDir(DIR)) return [];
      const m = readMeta(fs);
      return fs.list(DIR).filter(isMedia).map(s => itemOf(s, m.items[s.name])).sort((a, b) => a.t - b.t || (a.name < b.name ? -1 : 1));
    },
    deleted(fs) {
      if (!fs || !fs.isDir(TRASH)) return [];
      const m = readMeta(fs);
      return fs.list(TRASH).filter(isMedia).map(s => itemOf(s, m.deleted[s.name])).sort((a, b) => (b.del || 0) - (a.del || 0));
    },
    /* 新增（相机）：data = data URL 或 SVG 文本；o = { mime, w, h, kind:'photo'|'video'|'selfie'|'portrait'|'pano', dur, live, loc } → 文件名 */
    add(fs, data, o) {
      o = o || {};
      const mime = o.mime || (/^data:([^;,]+)/.exec(data) || [0, 'image/jpeg'])[1];
      const name = 'IMG_' + String(maxNum(fs) + 1).padStart(4, '0') + '.' + (EXT[mime] || 'jpg');
      const m = readMeta(fs);
      const e = { t: Date.now(), w: o.w || 3024, h: o.h || 4032, loc: o.loc == null ? '杭州 · 西湖区' : o.loc, tags: o.tags || [], cam: o.cam || '主摄 — 24 mm ƒ1.78', taken: 1 };
      ['live', 'portrait', 'pano', 'selfie', 'dur', 'slomo', 'timelapse', 'poster', 'filter'].forEach(k => { if (o[k]) e[k] = o[k]; });
      m.items[name] = e;
      writeMeta(fs, m);
      fs.write(DIR + '/' + name, data, { mime, parents: true });
      return name;
    },
    /* 删除 = 移到"最近删除"（保留 30 天） */
    remove(fs, name) {
      const m = readMeta(fs);
      fs.mkdir(TRASH, { parents: true });
      if (fs.exists(TRASH + '/' + name)) fs.rm(TRASH + '/' + name);
      m.deleted[name] = Object.assign({}, m.items[name] || {}, { del: Date.now() });
      delete m.items[name];
      writeMeta(fs, m);
      fs.mv(DIR + '/' + name, TRASH + '/' + name);
    },
    restore(fs, name) {
      const m = readMeta(fs);
      const e = Object.assign({}, m.deleted[name] || {}); delete e.del;
      m.items[name] = e; delete m.deleted[name];
      writeMeta(fs, m);
      fs.mv(TRASH + '/' + name, DIR + '/' + name);
    },
    purge(fs, name) {
      const m = readMeta(fs);
      delete m.deleted[name];
      writeMeta(fs, m);
      fs.rm(TRASH + '/' + name, { force: true });
    },
    update(fs, name, patch) {
      const m = readMeta(fs);
      m.items[name] = Object.assign(m.items[name] || {}, patch);
      writeMeta(fs, m);
      return m.items[name];
    },
    setFav(fs, name, on) { return lib.update(fs, name, { fav: on ? 1 : 0 }); },
    /* 显示用 URL：SVG 文本 / data URL 都转成 blob: URL，按路径+修改时间缓存 */
    url(fs, it, full) {
      if (!full && it.video && it.poster) return it.poster;
      const k = (fs.ns || '') + ':' + it.path, sig = it.m + ':' + it.size;
      const c = urls.get(k);
      if (c && c.sig === sig) return c.url;
      let data = '';
      try { data = fs.read(it.path); } catch (e) { return ''; }
      let blob;
      try { blob = /^data:/.test(data) ? dataToBlob(data) : new Blob([data], { type: it.mime || 'image/svg+xml' }); } catch (e) { return ''; }
      if (c) URL.revokeObjectURL(c.url);
      const url = URL.createObjectURL(blob);
      urls.set(k, { sig, url });
      return url;
    },
    isPhotoPath: p => !!p && (p.indexOf(DIR) === 0 || p.indexOf('/var/mobile/Media/PhotoData') === 0),
    /* 显示用日期："今天"、"昨天"、"11月14日 星期五"、"2025年12月3日" */
    dayLabel(t, now) {
      now = now || Date.now();
      const d = new Date(t), n = new Date(now);
      const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const diff = Math.round((day(n) - day(d)) / 864e5);
      if (diff === 0) return '今天';
      if (diff === 1) return '昨天';
      if (d.getFullYear() !== n.getFullYear()) return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
      return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_L[d.getDay()];
    }
  };
})();
