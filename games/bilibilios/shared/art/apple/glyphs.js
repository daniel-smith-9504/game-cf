/* ===========================================================
   OSSim 苹果风格美术包 · 系统小图标（glyph，SF Symbols 风格，全部自绘）
   A.glyph(name, { size:16, color:'currentColor', weight:'regular'|'medium'|'bold', level, charging })
     → '<svg …>'（16×16 视框；线条圆头圆角，线宽随 weight）
   level：wifi 0–3（默认 3）、cellular 0–4（默认 4）、speaker 0–3（默认 3）、battery 0–100（默认 100，≤10 变红，charging 加闪电）
   A.glyphs → 名称列表；A._glyphInner(name, opts) → 内部 markup（文件夹图标压印符号用）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim, A = OSSim.art.apple;
  if (!A || A._glyphInner) return;
  const D2R = Math.PI / 180;
  const r2 = v => Math.round(v * 100) / 100;
  const P = (x, y) => r2(x) + ' ' + r2(y);
  const pol = (cx, cy, r, deg) => [cx + r * Math.cos(deg * D2R), cy + r * Math.sin(deg * D2R)];
  const PP = p => P(p[0], p[1]);
  const WT = { light: 1.05, regular: 1.3, medium: 1.55, semibold: 1.7, bold: 1.85 };
  const RED = '#ff3b30';

  /* ---- 绘制助手（c = 上下文：w 线宽、lv 等级、o 选项、id() 唯一 id） ---- */
  const S = (c, d, x) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + r2(c.w * (x && x.k || 1)) + '" stroke-linecap="round" stroke-linejoin="round"' + (x && x.a || '') + '/>';
  const Fp = (d, x) => '<path d="' + d + '" fill="currentColor"' + (x || '') + '/>';
  const Fe = d => '<path d="' + d + '" fill="currentColor" fill-rule="evenodd"/>';
  const Ci = (cx, cy, r, x) => '<circle cx="' + r2(cx) + '" cy="' + r2(cy) + '" r="' + r2(r) + '" fill="currentColor"' + (x || '') + '/>';
  const Co = (c, cx, cy, r, k) => '<circle cx="' + r2(cx) + '" cy="' + r2(cy) + '" r="' + r2(r) + '" fill="none" stroke="currentColor" stroke-width="' + r2(c.w * (k || 1)) + '"/>';
  const Ro = (c, x, y, w, h, rx, k) => '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="' + r2(rx) + '" fill="none" stroke="currentColor" stroke-width="' + r2(c.w * (k || 1)) + '"/>';
  const Rf = (x, y, w, h, rx, ex) => '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="' + r2(rx) + '" fill="currentColor"' + (ex || '') + '/>';
  const dim = (on, m) => on ? m : '<g opacity=".3">' + m + '</g>';
  const circlePath = (cx, cy, r) => 'M' + P(cx - r, cy) + 'A' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + P(cx + r, cy) + 'A' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + P(cx - r, cy) + 'Z';
  /* 圆弧（角度为屏幕坐标，顺时针为正） */
  function arc(cx, cy, r, a0, a1) {
    const p0 = pol(cx, cy, r, a0), p1 = pol(cx, cy, r, a1), sw = a1 - a0;
    return 'M' + PP(p0) + 'A' + r2(r) + ' ' + r2(r) + ' 0 ' + (Math.abs(sw) > 180 ? 1 : 0) + ' ' + (sw > 0 ? 1 : 0) + ' ' + PP(p1);
  }
  /* 带箭头的圆弧：从 a0 走 sw 度，箭头在终点 */
  function arcArrow(cx, cy, r, a0, sw, hl) {
    const a1 = a0 + sw, p1 = pol(cx, cy, r, a1);
    const t = (a1 + (sw > 0 ? 90 : -90)) * D2R, back = Math.atan2(-Math.sin(t), -Math.cos(t));
    hl = hl || 3;
    const h1 = [p1[0] + hl * Math.cos(back + .75), p1[1] + hl * Math.sin(back + .75)], h2 = [p1[0] + hl * Math.cos(back - .75), p1[1] + hl * Math.sin(back - .75)];
    return arc(cx, cy, r, a0, a1) + 'M' + PP(h1) + 'L' + PP(p1) + 'L' + PP(h2);
  }
  /* 月牙：大圆 (cx,cy,R) 减去偏移 (ox,oy) 半径 r 的圆 */
  function crescent(cx, cy, R, ox, oy, r) {
    const d = Math.hypot(ox, oy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R * R - a * a));
    const ux = ox / d, uy = oy / d, px = cx + a * ux, py = cy + a * uy;
    const i1 = [px - h * uy, py + h * ux], i2 = [px + h * uy, py - h * ux];
    return 'M' + PP(i1) + 'A' + r2(R) + ' ' + r2(R) + ' 0 1 1 ' + PP(i2) + 'A' + r2(r) + ' ' + r2(r) + ' 0 0 0 ' + PP(i1) + 'Z';
  }
  function star(cx, cy, ro, ri) {
    const pts = [];
    for (let i = 0; i < 10; i++) pts.push(pol(cx, cy, i % 2 ? ri : ro, -90 + i * 36));
    return 'M' + pts.map(PP).join('L') + 'Z';
  }
  function sparkle(cx, cy, r) {
    const k = r * .28;
    return 'M' + P(cx, cy - r) + 'Q' + P(cx + k * .3, cy - k * .3) + ' ' + P(cx + r, cy) + 'Q' + P(cx + k * .3, cy + k * .3) + ' ' + P(cx, cy + r) + 'Q' + P(cx - k * .3, cy + k * .3) + ' ' + P(cx - r, cy) + 'Q' + P(cx - k * .3, cy - k * .3) + ' ' + P(cx, cy - r) + 'Z';
  }
  function rays(c, cx, cy, r0, r1, n, a0, k) {
    let d = '';
    for (let i = 0; i < n; i++) { const a = (a0 || 0) + i * 360 / n; d += 'M' + PP(pol(cx, cy, r0, a)) + 'L' + PP(pol(cx, cy, r1, a)); }
    return S(c, d, { k: k || 1 });
  }
  /* 斜杠（带镂空间隙） */
  function slashed(c, m, x0, y0, x1, y1) {
    const id = c.id();
    x0 = x0 == null ? 2.2 : x0; y0 = y0 == null ? 2.2 : y0; x1 = x1 == null ? 13.8 : x1; y1 = y1 == null ? 13.8 : y1;
    return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-4" y="-4" width="24" height="24"><rect x="-4" y="-4" width="24" height="24" fill="#fff"/><path d="M' + P(x0, y0) + 'L' + P(x1, y1) + '" stroke="#000" stroke-width="' + r2(c.w * 3.2) + '" stroke-linecap="round"/></mask>' +
      '<g mask="url(#' + id + ')">' + m + '</g>' + S(c, 'M' + P(x0, y0) + 'L' + P(x1, y1));
  }
  /* 在 m 上用 knock 形状镂空 */
  function knock(c, m, knockMarkup) {
    const id = c.id();
    return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-4" y="-4" width="24" height="24"><rect x="-4" y="-4" width="24" height="24" fill="#fff"/>' + knockMarkup + '</mask><g mask="url(#' + id + ')">' + m + '</g>';
  }

  const APPLE = (A._k && A._k.APPLE) || '';
  const HANDSET = (A._k && A._k.HANDSET) || '';
  const HEART = (A._k && A._k.HEART) || '';
  const CLOUD = 'M4.6 12.5C2.9 12.5 1.5 11.2 1.5 9.6C1.5 8.1 2.7 6.8 4.2 6.7C4.7 4.6 6.4 3.2 8.5 3.2C10.8 3.2 12.6 4.9 12.8 7.1C14 7.4 14.8 8.4 14.8 9.7C14.8 11.3 13.6 12.5 12 12.5Z';
  const cloudAt = (k, dx, dy) => '<path transform="translate(' + P(dx, dy) + ') scale(' + k + ')" d="' + CLOUD + '"';
  const BELL = 'M3.4 11.6H12.6L11.8 10.4C11.4 9.8 11.2 9.1 11.2 8.4V6.8C11.2 4.8 9.8 3.1 8 3.1C6.2 3.1 4.8 4.8 4.8 6.8V8.4C4.8 9.1 4.6 9.8 4.2 10.4Z';
  const SPK = 'M1.6 6.6Q1.6 5.8 2.4 5.8H4.4L7.4 3.2Q8.2 2.6 8.2 3.6V12.4Q8.2 13.4 7.4 12.8L4.4 10.2H2.4Q1.6 10.2 1.6 9.4Z';
  const WIFI_C = [8, 13.4];
  function wifi(c, lv) {
    const [cx, cy] = WIFI_C, bw = c.w * 1.45;
    let s = dim(lv >= 0, '<path d="M' + P(cx, cy) + 'L' + PP(pol(cx, cy, 2.4, -135)) + 'A2.4 2.4 0 0 1 ' + PP(pol(cx, cy, 2.4, -45)) + 'Z" fill="currentColor" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/>');
    [5.1, 8.1, 11.1].forEach((r, i) => {
      s += dim(lv >= i + 1, '<path d="' + arc(cx, cy, r, -135, -45) + '" fill="none" stroke="currentColor" stroke-width="' + r2(bw) + '" stroke-linecap="round"/>');
    });
    return s;
  }
  function phoneMark() { return '<path transform="translate(1.6 1.6) scale(.128)" d="' + HANDSET + '" fill="currentColor"/>'; }

  /* ---------------- 字形表 ---------------- */
  const G = {
    'apple-logo': () => '<path transform="translate(2.3 1.1) scale(.1145)" d="' + APPLE + '" fill="currentColor"/>',
    wifi: c => wifi(c, c.lv == null ? 3 : c.lv),
    'wifi-off': c => slashed(c, wifi(c, 3)),
    bluetooth: c => S(c, 'M4.6 5.2L11 10.7L8 13.3V2.7L11 5.3L4.6 10.8'),
    battery(c) {
      const lv = Math.max(0, Math.min(100, c.lv == null ? 100 : +c.lv)), ch = !!c.o.charging;
      const low = lv <= 10 && !ch;
      let body = '<rect x="1.2" y="4.4" width="12.2" height="7.2" rx="2.4" fill="none" stroke="currentColor" stroke-width="' + r2(Math.max(.8, c.w * .78)) + '" opacity=".42"/>' +
        Rf(14.1, 6.5, 1.25, 3, .62, ' opacity=".42"');
      if (lv > 0) body += '<rect x="2.65" y="5.85" width="' + r2(Math.max(1, 9.3 * lv / 100)) + '" height="4.3" rx="1.1" fill="' + (low ? RED : 'currentColor') + '"/>';
      if (!ch) return body;
      const bolt = 'M8.9 3.4L5.3 8.7H7.7L7 12.6L10.6 7.3H8.2Z';
      return knock(c, body, '<path d="' + bolt + '" fill="#000" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>') + '<path d="' + bolt + '" fill="currentColor" stroke="currentColor" stroke-width=".4" stroke-linejoin="round"/>';
    },
    'control-center': c => Ro(c, 1.6, 2.6, 12.8, 4.8, 2.4) + Ci(11.9, 5, 1.55) + Ro(c, 1.6, 8.6, 12.8, 4.8, 2.4) + Ci(4.1, 11, 1.55),
    search: c => Co(c, 6.8, 6.8, 4.7) + S(c, 'M10.3 10.3L14.2 14.2', { k: 1.25 }),
    magnifyingglass: c => G.search(c),
    siri: c => Co(c, 8, 8, 6.5) + S(c, 'M3.8 8C4.8 8 5 6 6 6S7.2 10.6 8 10.6 9.2 5 10 5 11.2 8 12.2 8'),
    airdrop: c => S(c, arc(8, 8.6, 2.6, 125, 415) + arc(8, 8.6, 4.7, 122, 418) + arc(8, 8.6, 6.8, 120, 420)) + Ci(8, 8.6, 1.05),
    focus: () => Fp(crescent(8.2, 8, 6.3, 3.6, -2.9, 5.2)),
    moon: c => S(c, crescent(8.2, 8, 6, 3.4, -2.7, 4.9)),
    sun: c => Co(c, 8, 8, 2.7) + rays(c, 8, 8, 4.6, 5.9, 8),
    'sun-max': c => Co(c, 8, 8, 3.1) + rays(c, 8, 8, 5.2, 7.2, 8),
    'stage-manager': c => Ro(c, 5.2, 3, 9.3, 10, 1.8) + Rf(1.3, 3.6, 2.4, 2.2, .7) + Rf(1.3, 6.9, 2.4, 2.2, .7) + Rf(1.3, 10.2, 2.4, 2.2, .7),
    'screen-mirroring': c => S(c, 'M4.4 10.4H3.2Q1.6 10.4 1.6 8.8V4Q1.6 2.4 3.2 2.4H10Q11.6 2.4 11.6 4V5.6') + Ro(c, 4.4, 5.6, 10, 7.8, 1.6),
    display: c => Ro(c, 1.5, 2.4, 13, 9, 1.6) + S(c, 'M8 11.4V14M5.4 14.2H10.6'),
    speaker(c) {
      const lv = c.lv == null ? 3 : c.lv;
      let s = Fp(SPK, ' stroke="currentColor" stroke-width=".3" stroke-linejoin="round"');
      [2.6, 4.8, 7].forEach((r, i) => { s += dim(lv >= i + 1, S(c, arc(8.6, 8, r, -48, 48))); });
      return s;
    },
    'speaker-mute': c => Fp(SPK, ' stroke="currentColor" stroke-width=".3" stroke-linejoin="round"') + S(c, 'M10.6 5.8L14.6 9.8M14.6 5.8L10.6 9.8'),
    airplane: () => '<path transform="rotate(90 8 8)" d="M8 1.1C8.9 1.1 9.2 2.1 9.2 3.1V6.1L14.9 9.4V10.9L9.2 9.2V12.3L10.9 13.6V14.9L8 14.1L5.1 14.9V13.6L6.8 12.3V9.2L1.1 10.9V9.4L6.8 6.1V3.1C6.8 2.1 7.1 1.1 8 1.1Z" fill="currentColor" stroke="currentColor" stroke-width=".3" stroke-linejoin="round"/>',
    cellular(c) {
      const lv = c.lv == null ? 4 : c.lv;
      let s = '';
      [4, 6.6, 9.2, 11.8].forEach((h, i) => { s += dim(lv >= i + 1, Rf(1.4 + i * 3.6, 13.6 - h, 2.6, h, .8)); });
      return s;
    },
    'personal-hotspot': c => S(c, 'M7.2 5.4L8.6 4Q10.6 2 12.6 4Q14.6 6 12.6 8L10.6 10Q8.6 12 6.6 10M8.8 10.6L7.4 12Q5.4 14 3.4 12Q1.4 10 3.4 8L5.4 6Q7.4 4 9.4 6'),
    lock: c => Rf(3.2, 7, 9.6, 7.6, 1.8) + S(c, 'M5.4 7V5.1A2.6 2.6 0 0 1 10.6 5.1V7', { k: 1.1 }),
    'lock-open': c => Rf(1.6, 7, 9.6, 7.6, 1.8) + S(c, 'M9 7V5.1A2.6 2.6 0 0 1 14.2 5.1V5.8', { k: 1.1 }),
    flashlight: () => Fe('M4.8 1.4H11.2V3.8L9.9 6.4V13.9Q9.9 14.6 9.2 14.6H6.8Q6.1 14.6 6.1 13.9V6.4L4.8 3.8Z' + circlePath(8, 9.4, .95)),
    camera: () => Fe('M5.6 3.4Q5.9 2.6 6.7 2.6H9.3Q10.1 2.6 10.4 3.4L10.8 4.4H13Q14.6 4.4 14.6 6V12Q14.6 13.6 13 13.6H3Q1.4 13.6 1.4 12V6Q1.4 4.4 3 4.4H5.2Z' + circlePath(8, 8.9, 3)) + Ci(8, 8.9, 1.7),
    calculator: c => Ro(c, 2.8, 1.4, 10.4, 13.2, 2.2) + Rf(4.8, 3.4, 6.4, 2.4, .6) + [7.8, 10.2, 12.4].map(y => Ci(5.6, y, .78) + Ci(8, y, .78) + Ci(10.4, y, .78)).join(''),
    timer: c => S(c, arc(8, 8.8, 5.8, -60, 240)) + S(c, 'M8 1.6V4.4M8 8.8L10.4 6.4'),
    stopwatch: c => Co(c, 8, 9.2, 5.5) + S(c, 'M6.4 1.4H9.6M8 1.4V3.7M12.2 4.6L13.2 3.6M8 9.2V6.2'),
    alarm: c => Co(c, 8, 8.8, 5) + S(c, 'M8 6.4V8.8L9.8 10M1.9 4.4A2.8 2.8 0 0 1 4.9 1.8M14.1 4.4A2.8 2.8 0 0 0 11.1 1.8M4.6 13.1L3.4 14.5M11.4 13.1L12.6 14.5'),
    globe: c => Co(c, 8, 8, 6.5) + S(c, 'M8 1.5C5 4.4 5 11.6 8 14.5M8 1.5C11 4.4 11 11.6 8 14.5M1.5 8H14.5M2.5 4.7H13.5M2.5 11.3H13.5', { k: .85 }),
    bell: c => S(c, BELL + 'M6.5 13.3A1.5 1.5 0 0 0 9.5 13.3M8 1.8V3.1'),
    'bell-slash': c => slashed(c, S(c, BELL + 'M6.5 13.3A1.5 1.5 0 0 0 9.5 13.3M8 1.8V3.1')),
    person: c => Co(c, 8, 5, 2.9) + S(c, 'M2.6 14.4C2.9 11.4 5 9.8 8 9.8S13.1 11.4 13.4 14.4Z'),
    'person-circle': c => Co(c, 8, 8, 6.6) + Ci(8, 6.3, 2.4) + Fp('M3.94 13.2C4.9 11.2 6.3 10.2 8 10.2S11.1 11.2 12.06 13.2A6.6 6.6 0 0 1 3.94 13.2Z'),
    gear: () => Fe((A._k ? A._k.gear(8, 8, 7.2, 5.6, 8, .34, .52) : '') + circlePath(8, 8, 2.4)),
    house: c => S(c, 'M1.8 7.8L8 2.4L14.2 7.8M3.6 6.4V13.2Q3.6 14 4.4 14H11.6Q12.4 14 12.4 13.2V6.4M6.6 14V10.6H9.4V14'),
    star: c => S(c, star(8, 8.5, 6.9, 2.9)),
    heart: c => '<path transform="translate(1.25 2.1) scale(.135)" d="' + HEART + '" fill="none" stroke="currentColor" stroke-width="' + r2(c.w / .135) + '" stroke-linejoin="round"/>',
    play: () => Fp('M4.6 2.9Q4.6 1.9 5.5 2.4L13.1 7.2Q14 7.8 13.1 8.4L5.5 13.6Q4.6 14.1 4.6 13.1Z'),
    pause: () => Rf(3.6, 2.4, 3, 11.2, 1) + Rf(9.4, 2.4, 3, 11.2, 1),
    forward: () => Fp('M1.6 4.6Q1.6 3.7 2.4 4.2L7.6 7.4Q8.3 8 7.6 8.6L2.4 11.8Q1.6 12.3 1.6 11.4ZM8.1 4.6Q8.1 3.7 8.9 4.2L14.1 7.4Q14.8 8 14.1 8.6L8.9 11.8Q8.1 12.3 8.1 11.4Z'),
    backward: () => Fp('M14.4 4.6Q14.4 3.7 13.6 4.2L8.4 7.4Q7.7 8 8.4 8.6L13.6 11.8Q14.4 12.3 14.4 11.4ZM7.9 4.6Q7.9 3.7 7.1 4.2L1.9 7.4Q1.2 8 1.9 8.6L7.1 11.8Q7.9 12.3 7.9 11.4Z'),
    shuffle: c => S(c, 'M1.5 4.6H3.9C6.6 4.6 7.4 11.4 10.6 11.4H14.2M1.5 11.4H3.9C5 11.4 5.7 10.2 6.3 9M8.1 6.6C8.6 5.5 9.4 4.6 10.6 4.6H14.2M12.2 2.6L14.2 4.6L12.2 6.6M12.2 9.4L14.2 11.4L12.2 13.4'),
    repeat: c => S(c, 'M2.4 7.6V6.6Q2.4 4.4 4.6 4.4H13.2M11.2 2.4L13.2 4.4L11.2 6.4M13.6 8.4V9.4Q13.6 11.6 11.4 11.6H2.8M4.8 9.6L2.8 11.6L4.8 13.6'),
    plus: c => S(c, 'M8 2.4V13.6M2.4 8H13.6'),
    minus: c => S(c, 'M2.4 8H13.6'),
    xmark: c => S(c, 'M3.4 3.4L12.6 12.6M12.6 3.4L3.4 12.6'),
    checkmark: c => S(c, 'M2.6 8.6L6.3 12.3L13.4 3.7'),
    'chevron-left': c => S(c, 'M10.6 2.4L5 8L10.6 13.6'),
    'chevron-right': c => S(c, 'M5.4 2.4L11 8L5.4 13.6'),
    'chevron-up': c => S(c, 'M2.4 10.8L8 5.2L13.6 10.8'),
    'chevron-down': c => S(c, 'M2.4 5.2L8 10.8L13.6 5.2'),
    ellipsis: () => Ci(2.9, 8, 1.35) + Ci(8, 8, 1.35) + Ci(13.1, 8, 1.35),
    share: c => S(c, 'M5.6 6.4H4.6Q3.4 6.4 3.4 7.6V13.4Q3.4 14.6 4.6 14.6H11.4Q12.6 14.6 12.6 13.4V7.6Q12.6 6.4 11.4 6.4H10.4M8 1.4V9.8M5.4 4L8 1.4L10.6 4'),
    trash: c => S(c, 'M2.4 4H13.6M6 4V2.8Q6 2 6.8 2H9.2Q10 2 10 2.8V4M3.7 4L4.5 13.3Q4.6 14.5 5.8 14.5H10.2Q11.4 14.5 11.5 13.3L12.3 4M6.5 6.6V11.8M9.5 6.6V11.8'),
    folder: c => S(c, 'M1.5 4.2Q1.5 3 2.7 3H6.1L7.6 4.6H13.3Q14.5 4.6 14.5 5.8V12.3Q14.5 13.5 13.3 13.5H2.7Q1.5 13.5 1.5 12.3ZM1.5 6.6H14.5'),
    doc: c => S(c, 'M3.4 2.8Q3.4 1.4 4.8 1.4H9.4L12.6 4.6V13.2Q12.6 14.6 11.2 14.6H4.8Q3.4 14.6 3.4 13.2ZM9.4 1.4V4.6H12.6M5.8 8H10.2M5.8 10.6H10.2'),
    photo: c => Ro(c, 1.5, 2.4, 13, 11.2, 2) + S(c, 'M1.8 11.4L5.4 7.8L8.9 11.2L10.9 9.2L14.2 12.4') + Ci(10.8, 5.8, 1.3),
    'music-note': () => '<ellipse cx="6" cy="12" rx="2.7" ry="2.05" transform="rotate(-20 6 12)" fill="currentColor"/>' + Rf(7.6, 1.6, 1.3, 10.6, .4) + Fp('M8.9 1.6C10.2 2.4 13.2 3.2 13.2 6.4C12.4 5.4 10.8 4.9 8.9 4.9Z'),
    mic: c => Ro(c, 5.5, 1.4, 5, 8.2, 2.5) + S(c, 'M3.2 7.6Q3.2 12.2 8 12.2T12.8 7.6M8 12.2V14.6'),
    video: () => Rf(1.2, 4, 9.8, 8, 2) + Fp('M11.8 7L14.8 5.1Q15.2 4.9 15.2 5.4V10.6Q15.2 11.1 14.8 10.9L11.8 9Z'),
    phone: () => phoneMark(),
    message: c => S(c, 'M8 2C11.9 2 14.5 4.4 14.5 7.3C14.5 10.2 11.9 12.6 8 12.6C7.1 12.6 6.3 12.5 5.6 12.2C4.6 13.1 3.3 13.8 1.9 14C2.6 13.2 3 12.2 3.1 11.1C2 10.1 1.5 8.8 1.5 7.3C1.5 4.4 4.1 2 8 2Z'),
    envelope: c => Ro(c, 1.5, 3.4, 13, 9.2, 1.8) + S(c, 'M2.1 4.2L8 8.9L13.9 4.2'),
    map: c => S(c, 'M1.5 4L5.5 2.5L10.5 4L14.5 2.5V12L10.5 13.5L5.5 12L1.5 13.5ZM5.5 2.5V12M10.5 4V13.5', { k: .95 }),
    location: () => Fp('M14.2 1.8L2.4 7.2L7.4 8.6L8.8 13.6Z', ' stroke="currentColor" stroke-width="1" stroke-linejoin="round"'),
    calendar: c => Ro(c, 1.6, 2.6, 12.8, 11.8, 2.2) + Fp('M1.6 4.8Q1.6 2.6 3.8 2.6H12.2Q14.4 2.6 14.4 4.8V5.8H1.6Z') + S(c, 'M5 1.2V3.4M11 1.2V3.4') + [4.6, 7, 9.4, 11.8].map(x => Rf(x - .55, 7.6, 1.1, 1.1, .3) + Rf(x - .55, 10.4, 1.1, 1.1, .3)).join(''),
    clock: c => Co(c, 8, 8, 6.5) + S(c, 'M8 4.2V8L10.6 9.6'),
    list: c => Ci(2.6, 4, 1.05) + Ci(2.6, 8, 1.05) + Ci(2.6, 12, 1.05) + S(c, 'M5.6 4H14.2M5.6 8H14.2M5.6 12H14.2'),
    grid: c => Ro(c, 1.8, 1.8, 5.2, 5.2, 1.3) + Ro(c, 9, 1.8, 5.2, 5.2, 1.3) + Ro(c, 1.8, 9, 5.2, 5.2, 1.3) + Ro(c, 9, 9, 5.2, 5.2, 1.3),
    sidebar: c => Ro(c, 1.5, 2.4, 13, 11.2, 2) + S(c, 'M6 2.4V13.6M3.3 5H4.3M3.3 7H4.3M3.3 9H4.3'),
    'square-on-square': c => S(c, 'M3.4 11H3.2Q1.6 11 1.6 9.4V3.2Q1.6 1.6 3.2 1.6H9.4Q11 1.6 11 3.2V3.4') + Ro(c, 5, 5, 9.4, 9.4, 1.8),
    'arrow-clockwise': c => S(c, arcArrow(8, 8.6, 5.6, -50, 300, 2.8)),
    'arrow-up-circle': c => Co(c, 8, 8, 6.5) + S(c, 'M8 11.4V4.8M5.3 7.5L8 4.8L10.7 7.5'),
    'arrow-down-circle': c => Co(c, 8, 8, 6.5) + S(c, 'M8 4.6V11.2M5.3 8.5L8 11.2L10.7 8.5'),
    'info-circle': c => Co(c, 8, 8, 6.5) + Ci(8, 4.9, .95) + S(c, 'M8 7.4V11.6'),
    'exclamation-triangle': c => S(c, 'M7.1 2.5Q8 1 8.9 2.5L14.4 12.2Q15.2 13.6 13.6 13.6H2.4Q.8 13.6 1.6 12.2Z') + S(c, 'M8 6V9.2') + Ci(8, 11.4, .9),
    power: c => S(c, 'M8 1.6V7.6M4.9 3.4A5.8 5.8 0 1 0 11.1 3.4'),
    restart: c => S(c, arcArrow(8, 8.6, 5.6, 230, -300, 2.8)),
    sleep: c => S(c, crescent(7.4, 9, 5.6, 3.2, -2.4, 4.6)) + S(c, 'M10.4 1.6H13.4L10.4 5H13.4', { k: .85 }),
    eject: () => Fp('M7.1 3.1Q8 2 8.9 3.1L13.3 8.4Q14 9.4 12.8 9.4H3.2Q2 9.4 2.7 8.4Z') + Rf(2.4, 11, 11.2, 2.4, .9),
    cloud: c => S(c, CLOUD),
    'cloud-sun': c => {
      const cl = cloudAt(.78, 4, 4.6);
      return knock(c, Co(c, 5.6, 5.4, 2.5) + rays(c, 5.6, 5.4, 3.9, 5, 8, 0, .9), cl + ' fill="#000" stroke="#000" stroke-width="' + r2(c.w * 2.6 / .78) + '"/>') +
        cl + ' fill="none" stroke="currentColor" stroke-width="' + r2(c.w / .78) + '" stroke-linejoin="round"/>';
    },
    'cloud-rain': c => cloudAt(1, 0, -1.6) + ' fill="none" stroke="currentColor" stroke-width="' + r2(c.w) + '" stroke-linejoin="round"/>' + S(c, 'M5 12.9L4.1 14.7M8.2 12.9L7.3 14.7M11.4 12.9L10.5 14.7'),
    'moon-stars': c => Fp(crescent(7, 9, 5.8, 3.3, -2.6, 4.8)) + Fp(sparkle(12.4, 3.6, 2.2)) + Fp(sparkle(14.2, 8.4, 1.3)),
    snowflake: c => {
      let d = '';
      for (let i = 0; i < 6; i++) {
        const a = -90 + i * 60, e = pol(8, 8, 6.6, a), m = pol(8, 8, 4.4, a);
        d += 'M8 8L' + PP(e) + 'M' + PP(pol(m[0], m[1], 1.9, a - 135)) + 'L' + PP(m) + 'L' + PP(pol(m[0], m[1], 1.9, a + 135));
      }
      return S(c, d, { k: .9 });
    },
    wind: c => S(c, 'M1.5 6.2H10.2A2.2 2.2 0 1 0 8 4M1.5 9.4H12.3A2.2 2.2 0 1 1 10.1 11.6M1.5 12.6H6.6'),
    drop: c => S(c, 'M8 1.6C8 1.6 3.2 6.9 3.2 10C3.2 12.7 5.4 14.6 8 14.6S12.8 12.7 12.8 10C12.8 6.9 8 1.6 8 1.6Z'),
    thermometer: c => S(c, 'M6.4 9.3V3.3A1.6 1.6 0 0 1 9.6 3.3V9.3A3.1 3.1 0 1 1 6.4 9.3Z') + Ci(8, 11.7, 1.6) + S(c, 'M8 11.7V6'),
    'rotation-lock': c => S(c, arcArrow(8, 8, 6.4, -60, 310, 2.6)) + Rf(5.6, 7.6, 4.8, 3.6, .9) + S(c, 'M6.6 7.6V6.6A1.4 1.4 0 0 1 9.4 6.6V7.6', { k: .85 }),
    qrcode: c => Ro(c, 1.6, 1.6, 4.8, 4.8, 1, .9) + Ro(c, 9.6, 1.6, 4.8, 4.8, 1, .9) + Ro(c, 1.6, 9.6, 4.8, 4.8, 1, .9) + Rf(3.2, 3.2, 1.6, 1.6, .3) + Rf(11.2, 3.2, 1.6, 1.6, .3) + Rf(3.2, 11.2, 1.6, 1.6, .3) +
      Rf(9.2, 9.2, 2, 2, .4) + Rf(12.6, 9.2, 2, 2, .4) + Rf(10.9, 10.9, 2, 2, .4) + Rf(9.2, 12.6, 2, 2, .4) + Rf(12.6, 12.6, 2, 2, .4),
    accessibility: c => Co(c, 8, 8, 6.7) + Ci(8, 4.6, 1.15) + S(c, 'M4.4 6.5L8 7.2L11.6 6.5M8 7.2V9.6L6.4 12.4M8 9.6L9.6 12.4', { k: .95 }),
    film: c => Ro(c, 2, 1.5, 12, 13, 1.8) + S(c, 'M5.2 1.5V14.5M10.8 1.5V14.5M2 5H5.2M2 8H5.2M2 11H5.2M10.8 5H14M10.8 8H14M10.8 11H14', { k: .9 }),
    'building-columns': c => S(c, 'M1.8 5.6L8 2L14.2 5.6ZM3.6 7.6V12M6.5 7.6V12M9.5 7.6V12M12.4 7.6V12M1.8 14H14.2'),
    hammer: c => '<g transform="rotate(40 8 8)">' + S(c, 'M8 6.4V14.8', { k: 1.25 }) + Fp('M4.6 2.2H10.6Q12.4 2.2 13.4 3.6L13.8 4.2Q11.8 3.8 11.2 4.6V6.4Q11.2 6.8 10.8 6.8H4.6Q4.2 6.8 4.2 6.4V2.6Q4.2 2.2 4.6 2.2Z') + '</g>',
    'wrench-screwdriver': c => S(c, 'M2.6 13.4L9.2 6.8M10.2 1.6A3.2 3.2 0 0 0 9.2 6.8A3.2 3.2 0 0 0 14.4 5.8L12.2 6.4L10.6 4.8L11.2 2.6ZM13.4 13.4L8.6 8.6M5.2 3.6L3.4 1.8L1.8 3.4L3.6 5.2L5.6 5.6L7.4 7.4', { k: .95 }),
    sparkles: () => Fp(sparkle(6.4, 9, 5)) + Fp(sparkle(12.6, 3.6, 2.4)) + Fp(sparkle(12.4, 12.4, 1.8)),
    'battery-charging': c => G.battery(Object.assign({}, c, { o: Object.assign({}, c.o, { charging: true }) }))
  };
  /* 键盘背光：半个太阳 + 底线 + 上方五道光 */
  G['keyboard-brightness'] = c => {
    let d = '';
    for (const a of [-180, -135, -90, -45, 0]) d += 'M' + PP(pol(8, 12, 5.2, a)) + 'L' + PP(pol(8, 12, 6.9, a));
    return Fp('M4.6 12A3.4 3.4 0 0 1 11.4 12Z') + S(c, 'M1.6 14H14.4') + S(c, d);
  };

  /* ---------------- 输出 ---------------- */
  let uid = 0;
  const cache = new Map();
  function inner(name, o) {
    const fn = G[name];
    if (!fn) return '';
    const w = WT[o.weight] || (typeof o.weight === 'number' ? o.weight : WT.regular);
    const key = name + '|' + w + '|' + (o.level == null ? '' : o.level) + '|' + (o.charging ? 1 : 0);
    let tpl = cache.get(key);
    if (tpl == null) {
      let n = 0;
      tpl = fn({ w, lv: o.level, o, id: () => '$_g' + (n++) });
      if (cache.size > 600) cache.clear();
      cache.set(key, tpl);
    }
    /* raw：保留 $_ 占位，由嵌入方（图标）统一换成该次渲染的前缀 */
    return o.raw || tpl.indexOf('$_') < 0 ? tpl : tpl.replace(/\$_/g, 'og' + (++uid).toString(36) + '_');
  }
  function glyph(name, o) {
    o = o || {};
    const s = o.size || 16, col = o.color && o.color !== 'currentColor' ? ' style="color:' + o.color + '"' : '';
    let m = inner(name, o);
    if (!m) m = '<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 2"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 16 16" fill="none"' + col + '>' + m + '</svg>';
  }
  A.glyph = glyph;
  A.glyphs = Object.keys(G);
  A._glyphInner = (name, o) => inner(name, o || {});
})();
