/* ===========================================================
   OSSim · Windows XP 外壳 —— 自绘图标库（全部 SVG，原创绘制）
   NS.iconSvg(name) → 完整 SVG 字符串（48×48 视框）
   NS.iconUrl(name) → data URL（缓存）
   NS.ico(name, size, cls) → <img> HTML
   各图标都用 <img> 引用 data URL，渐变 id 互不冲突
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};

  /* ---------- 小工具 ---------- */
  const st = s => s.map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '"' + (a != null ? ' stop-opacity="' + a + '"' : '') + '/>').join('');
  const L = (id, x1, y1, x2, y2, s) => '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" gradientUnits="userSpaceOnUse">' + st(s) + '</linearGradient>';
  const R = (id, cx, cy, r, s, fx, fy) => '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (fx != null ? ' fx="' + fx + '" fy="' + fy + '"' : '') + ' gradientUnits="userSpaceOnUse">' + st(s) + '</radialGradient>';
  const shadow = (cx, cy, rx, ry, id) => { id = id || 'sh' + Math.round(cx) + Math.round(cy); return '<defs>' + R(id, cx, cy, rx, [[0, '#000', .32], [.6, '#000', .14], [1, '#000', 0]]) + '</defs><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + id + ')"/>'; };
  const wrap = (inner, vb) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (vb || '0 0 48 48') + '" width="48" height="48">' + inner + '</svg>';
  /* 平移缩放一段 SVG（把 48 视框里的图形缩成角标） */
  const place = (inner, x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + inner + '</g>';

  /* ---------- Windows 旗标（原创波浪四色旗） ---------- */
  function flagPanes(x0, y0, w, hgt, amp, pref) {
    pref = pref || 'f';
    const P = (u, v) => {
      const x = x0 + w * u + amp * 0.35 * Math.sin(v * Math.PI);
      const y = y0 + hgt * v + amp * Math.sin(u * Math.PI * 1.7 - 0.5) * (1 - 0.25 * v) - amp * 0.4 * u;
      return [x, y];
    };
    const g = 0.06;
    const quads = [[0, 0.5 - g / 2, 0, 0.5 - g / 2], [0.5 + g / 2, 1, 0, 0.5 - g / 2], [0, 0.5 - g / 2, 0.5 + g / 2, 1], [0.5 + g / 2, 1, 0.5 + g / 2, 1]];
    const cols = [['#ff8a5c', '#f2501d', '#c8350c'], ['#b6e65a', '#6db82a', '#3f8a12'], ['#7cc4ff', '#2f8de4', '#1460b8'], ['#ffe27a', '#fbbd18', '#d98f00']];
    let defs = '', body = '';
    quads.forEach((q, i) => {
      const [u0, u1, v0, v1] = q, N = 8, pts = [];
      for (let k = 0; k <= N; k++) pts.push(P(u0 + (u1 - u0) * k / N, v0));
      for (let k = 0; k <= N; k++) pts.push(P(u1, v0 + (v1 - v0) * k / N));
      for (let k = N; k >= 0; k--) pts.push(P(u0 + (u1 - u0) * k / N, v1));
      for (let k = N; k >= 0; k--) pts.push(P(u0, v0 + (v1 - v0) * k / N));
      const a = P(u0, v0), b = P(u1, v1);
      defs += L(pref + i, a[0], a[1], b[0], b[1], [[0, cols[i][0]], [.55, cols[i][1]], [1, cols[i][2]]]);
      body += '<path d="M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z" fill="url(#' + pref + i + ')"/>';
    });
    return '<defs>' + defs + '</defs>' + body;
  }
  NS.flagSvg = function (o) {
    o = o || {};
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 44"' + (o.w ? ' width="' + o.w + '"' : '') + (o.h ? ' height="' + o.h + '"' : '') + '>' +
      (o.shadow ? '<g opacity=".35" transform="translate(1.6 1.8)">' + flagPanes(4, 6, 40, 32, 3.2, 'fs').replace(/url\(#fs\d\)/g, '#001040') + '</g>' : '') +
      flagPanes(4, 6, 40, 32, 3.2, 'fl') + '</svg>';
  };

  /* 字标：旗标 + Microsoft® Windows xp [版本]（自绘排版，非原版图片） */
  NS.logoHtml = function (cls, edition) {
    return '<div class="xp-logo ' + (cls || '') + '">' + NS.flagSvg().replace('<svg ', '<svg class="lg-flag" ') +
      '<div class="lg-wm"><div class="lg-ms">Microsoft<sup>®</sup></div><div class="lg-win">Windows<b class="lg-xp">xp</b>' +
      (edition ? '<i class="lg-ed">' + edition + '</i>' : '') + '</div></div></div>';
  };

  /* ---------- 通用部件 ---------- */
  // 黄色文件夹（XP 牛皮纸色）；emb = 角标/内容（画在纸张与前片之间或之上）
  function folder(inside, emb, open) {
    return shadow(25, 42.5, 21, 3) + '<defs>' +
      L('fb', 0, 9, 0, 41, [[0, '#f7dd8b'], [1, '#d9a93f']]) +
      L('ff', 0, 17, 0, 41, [[0, '#fff6c9'], [.18, '#fbe08a'], [.7, '#f1c452'], [1, '#e2a935']]) +
      L('fp', 0, 12, 0, 30, [[0, '#ffffff'], [1, '#eef1f6']]) + '</defs>' +
      '<path d="M3.5 11Q3.5 9 5.5 9H16.5Q17.6 9 18.3 9.8L20.6 12.4H41.8Q44 12.4 44 14.6V38.6Q44 40.6 42 40.6H5.5Q3.5 40.6 3.5 38.6Z" fill="url(#fb)" stroke="#a97d22" stroke-width=".9"/>' +
      '<path d="M5.2 13.4H18.5" stroke="#fff0bf" stroke-width="1" opacity=".8"/>' +
      (inside != null ? inside : '<path d="M8.5 14.5H39.5V31H8.5Z" fill="url(#fp)" stroke="#b9bfc9" stroke-width=".7"/>') +
      (open
        ? '<path d="M8 21Q8.4 19.6 9.8 19.6H46Q47.4 19.6 47 21L43.6 39Q43.3 40.6 41.6 40.6H5.2Q3.4 40.6 3.8 39Z" fill="url(#ff)" stroke="#b88a24" stroke-width=".9"/>'
        : '<path d="M2.6 19.6Q2.7 18 4.3 18H45.2Q46.9 18 46.6 19.7L44.2 38.9Q44 40.6 42.2 40.6H5.3Q3.6 40.6 3.5 38.9Z" fill="url(#ff)" stroke="#b88a24" stroke-width=".9"/>') +
      '<path d="M4.4 19.4H45" stroke="#fffbe6" stroke-width="1" opacity=".9"/>' +
      (emb || '');
  }
  // 白纸（右上角折角）
  function page(content, o) {
    o = o || {};
    const x = o.x || 9, w = o.w || 30, y = 3.5, hh = 38;
    return shadow(25, 43.5, 17, 2.6) + '<defs>' + L('pg', x, y, x + w, y + hh, [[0, '#ffffff'], [1, '#e8ecf1']]) + L('pf', x + w - 9, y, x + w, y + 9, [[0, '#ffffff'], [1, '#c9cfd8']]) + '</defs>' +
      '<path d="M' + x + ' ' + y + 'H' + (x + w - 9) + 'L' + (x + w) + ' ' + (y + 9) + 'V' + (y + hh) + 'H' + x + 'Z" fill="url(#pg)" stroke="#7d8591" stroke-width=".9"/>' +
      '<path d="M' + (x + w - 9) + ' ' + y + 'V' + (y + 9) + 'H' + (x + w) + 'Z" fill="url(#pf)" stroke="#7d8591" stroke-width=".8" stroke-linejoin="round"/>' +
      (content || '');
  }
  const lines = (x1, x2, y0, n, gap, col) => { let s = ''; for (let i = 0; i < n; i++) s += '<path d="M' + x1 + ' ' + (y0 + i * gap) + 'H' + (x2 - (i % 3 === 2 ? 6 : 0)) + '" stroke="' + (col || '#9aa6b8') + '" stroke-width="1.3"/>'; return s; };
  // CRT 显示器；screen = 屏幕内容
  function monitor(screen, o) {
    o = o || {};
    return '<defs>' + L('mb', 0, 8, 0, 36, [[0, '#fbfaf5'], [1, '#cdc6b0']]) + L('ms', 0, 0, 0, 1, [[0, '#2b6fd9'], [1, '#9ccaf3']]).replace('gradientUnits="userSpaceOnUse"', '') + L('mst', 0, 35, 0, 42, [[0, '#ece7d8'], [1, '#b6ae96']]) + '</defs>' +
      '<path d="M12 34.5H26L28.5 41H9.5Z" fill="url(#mst)" stroke="#7a735f" stroke-width=".8"/>' +
      '<rect x="3" y="7.5" width="32" height="27.5" rx="2.2" fill="url(#mb)" stroke="#6f6956" stroke-width=".9"/>' +
      '<rect x="6" y="10.5" width="26" height="20" fill="#24324a"/>' +
      '<svg x="6.6" y="11.1" width="24.8" height="18.8" viewBox="0 0 24.8 18.8" preserveAspectRatio="none">' + (screen || '<rect width="24.8" height="18.8" fill="url(#ms)"/>') + '</svg>' +
      '<path d="M6.6 11.1H31.4L6.6 25Z" fill="#fff" opacity=".16"/>' +
      '<circle cx="30.5" cy="32.8" r=".9" fill="#48c048"/>';
  }
  const blissScreen = '<defs><linearGradient id="bs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a69d6"/><stop offset="1" stop-color="#a6cdf3"/></linearGradient><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bcf3a"/><stop offset="1" stop-color="#2f8a12"/></linearGradient></defs>' +
    '<rect width="24.8" height="18.8" fill="url(#bs)"/><ellipse cx="7" cy="5" rx="5" ry="1.8" fill="#fff" opacity=".85"/><ellipse cx="17" cy="7" rx="4" ry="1.3" fill="#fff" opacity=".7"/>' +
    '<path d="M0 13Q8 8.5 15 11.5T24.8 12V18.8H0Z" fill="url(#bg)"/>';
  // 光泽圆（帮助/信息等）
  function orb(c1, c2, c3, glyph, o) {
    o = o || {};
    const r = o.r || 18, cx = o.cx || 24, cy = o.cy || 23;
    return shadow(cx + 1, cy + r + 1.5, r * 0.9, 2.6) + '<defs>' + R('ob', cx - r * .35, cy - r * .45, r * 1.5, [[0, c1], [.5, c2], [1, c3]]) +
      L('og', 0, cy - r, 0, cy, [[0, '#fff', .85], [1, '#fff', .05]]) + '</defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#ob)" stroke="' + (o.stroke || c3) + '" stroke-width="1"/>' +
      '<ellipse cx="' + cx + '" cy="' + (cy - r * .48) + '" rx="' + r * .72 + '" ry="' + r * .45 + '" fill="url(#og)"/>' + glyph;
  }
  // 圆角方块按钮（注销/关机）
  function square(c1, c2, c3, glyph) {
    return '<defs>' + L('sq', 0, 4, 0, 44, [[0, c1], [.5, c2], [1, c3]]) + '</defs>' +
      '<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#sq)" stroke="#fff" stroke-width="2.4"/>' +
      '<rect x="6" y="6" width="36" height="17" rx="4" fill="#fff" opacity=".18"/>' + glyph;
  }
  const powerGlyph = (cx, cy, r, col, sw) => '<path d="M' + (cx - r * .62) + ' ' + (cy - r * .7) + 'A' + r + ' ' + r + ' 0 1 0 ' + (cx + r * .62) + ' ' + (cy - r * .7) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round"/><path d="M' + cx + ' ' + (cy - r * 1.15) + 'V' + (cy - r * .1) + '" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
  // 快捷方式小箭头
  const shortcut = '<rect x="2" y="30" width="16" height="16" fill="#fff" stroke="#6b6b6b" stroke-width=".8"/><path d="M6 42Q6 35 13 35V32.5L17 36.5L13 40.5V38Q9 38 6 42Z" fill="#1d5fd0" stroke="#0b3d99" stroke-width=".5"/>';
  // 硬盘体
  function drive(extra, o) {
    o = o || {};
    return shadow(24, 39, 21, 3) + '<defs>' + L('dt', 0, 17, 0, 24, [[0, '#ffffff'], [1, '#d7dbe0']]) + L('df', 0, 24, 0, 37, [[0, '#d9dde2'], [.5, '#b6bcc5'], [1, '#8e959f']]) + '</defs>' +
      (extra || '') +
      '<path d="M7 23L11 17H41L45 23Z" fill="url(#dt)" stroke="#6c737d" stroke-width=".9" stroke-linejoin="round"/>' +
      '<rect x="3" y="23" width="42" height="13.5" rx="1.5" fill="url(#df)" stroke="#5f6670" stroke-width=".9"/>' +
      '<path d="M4 24.4H44" stroke="#fff" opacity=".7"/>' +
      (o.cd ? '<rect x="9" y="28" width="22" height="2.4" rx="1" fill="#555c66"/><rect x="36" y="30.5" width="5" height="2" rx=".6" fill="#3c434c"/>'
        : '<rect x="7" y="29" width="18" height="3" rx=".8" fill="#7d8590"/><path d="M8 29.6H24" stroke="#d1d5da" stroke-width=".6"/>') +
      '<circle cx="39.5" cy="' + (o.cd ? 27 : 30.5) + '" r="1.5" fill="#3ee03e" stroke="#167a16" stroke-width=".5"/>';
  }
  const cdDisc = (cx, cy, r) => '<defs>' + R('cdg', cx, cy, r, [[0, '#ffffff'], [.25, '#e6f3ff'], [.45, '#f6d9ff'], [.62, '#d7ffe0'], [.8, '#fff4c8'], [1, '#c7d4e4']]) + '</defs>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#cdg)" stroke="#8a95a5" stroke-width=".8"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r * .28 + '" fill="#e9edf2" stroke="#8a95a5" stroke-width=".7"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r * .1 + '" fill="#fff" stroke="#8a95a5" stroke-width=".5"/>' +
    '<path d="M' + (cx - r * .8) + ' ' + (cy - r * .25) + 'A' + r * .85 + ' ' + r * .85 + ' 0 0 1 ' + (cx - r * .1) + ' ' + (cy - r * .82) + '" stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>';
  // 小窗口（程序/运行/cmd）
  function appWin(bodyFill, content, o) {
    o = o || {};
    return shadow(25, 42, 20, 2.6) + '<defs>' + L('aw', 0, 7, 0, 14, [[0, '#3b8cf5'], [.5, '#0f5fe0'], [1, '#0646b8']]) + '</defs>' +
      '<rect x="4" y="7" width="40" height="32" rx="2" fill="' + bodyFill + '" stroke="#0a3a8f" stroke-width="1"/>' +
      '<path d="M4 9Q4 7 6 7H42Q44 7 44 9V14H4Z" fill="url(#aw)"/>' +
      '<rect x="37.5" y="8.6" width="4.6" height="4" rx=".8" fill="#e8582a" stroke="#fff" stroke-width=".5"/>' + (content || '');
  }
  // 人像（用户帐户）
  const person = (x, y, s, shirt) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><defs>' + R('hd' + x, 0, -6, 7, [[0, '#ffe2c4'], [1, '#e2a875']]) + L('bd' + x, 0, 2, 0, 16, [[0, shirt[0]], [1, shirt[1]]]) + '</defs>' +
    '<path d="M-10 16Q-10 3 0 3Q10 3 10 16Z" fill="url(#bd' + x + ')" stroke="' + shirt[2] + '" stroke-width=".8"/><circle cx="0" cy="-4" r="6.5" fill="url(#hd' + x + ')" stroke="#a8703f" stroke-width=".7"/>' +
    '<path d="M-6.6 -5Q-6 -11.5 0 -11.2Q6 -11.5 6.6 -5Q4 -8.5 0 -8.6Q-4 -8.5 -6.6 -5Z" fill="#5a3a1c"/></g>';
  const note = (x, y, s, col) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M6 2L18 -1V13.5" fill="none" stroke="' + col + '" stroke-width="2.2"/><path d="M6 2V16" stroke="' + col + '" stroke-width="2.2"/><ellipse cx="3.4" cy="16.4" rx="3.6" ry="2.7" fill="' + col + '" transform="rotate(-20 3.4 16.4)"/><ellipse cx="15.4" cy="13.8" rx="3.6" ry="2.7" fill="' + col + '" transform="rotate(-20 15.4 13.8)"/></g>';
  const globe = (cx, cy, r, id) => { id = id || 'gl'; return '<defs>' + R(id, cx - r * .35, cy - r * .4, r * 1.45, [[0, '#d4f0ff'], [.35, '#6cc1f2'], [.8, '#1f6fcf'], [1, '#0d3f96']]) + '</defs>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + id + ')" stroke="#0c3b8c" stroke-width=".9"/>' +
    '<path d="M' + (cx - r * .7) + ' ' + (cy - r * .45) + 'Q' + (cx - r * .3) + ' ' + (cy - r * .75) + ' ' + (cx + r * .05) + ' ' + (cy - r * .55) + 'Q' + (cx + r * .2) + ' ' + (cy - r * .2) + ' ' + (cx - r * .15) + ' ' + (cy + r * .05) + 'Q' + (cx - r * .35) + ' ' + (cy + r * .45) + ' ' + (cx - r * .6) + ' ' + (cy + r * .3) + 'Q' + (cx - r * .95) + ' ' + cy + ' ' + (cx - r * .7) + ' ' + (cy - r * .45) + 'Z" fill="#53b63a" opacity=".92"/>' +
    '<path d="M' + (cx + r * .3) + ' ' + (cy + r * .1) + 'Q' + (cx + r * .75) + ' ' + (cy - r * .05) + ' ' + (cx + r * .82) + ' ' + (cy + r * .35) + 'Q' + (cx + r * .6) + ' ' + (cy + r * .8) + ' ' + (cx + r * .25) + ' ' + (cy + r * .65) + 'Q' + (cx + r * .1) + ' ' + (cy + r * .35) + ' ' + (cx + r * .3) + ' ' + (cy + r * .1) + 'Z" fill="#53b63a" opacity=".92"/>' +
    '<ellipse cx="' + (cx - r * .3) + '" cy="' + (cy - r * .5) + '" rx="' + r * .45 + '" ry="' + r * .25 + '" fill="#fff" opacity=".45"/>'; };
  const magnifier = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><defs>' + R('lens', -3, -3, 12, [[0, '#ffffff', .95], [.5, '#cfe8ff', .7], [1, '#6aa6e0', .7]]) + L('hdl', 0, 0, 10, 10, [[0, '#6b6b6b'], [.5, '#2b2b2b'], [1, '#111']]) + '</defs>' +
    '<path d="M6.5 6.5L16 16" stroke="url(#hdl)" stroke-width="5.5" stroke-linecap="round"/><circle cx="0" cy="0" r="9.5" fill="url(#lens)" stroke="#3b4a5e" stroke-width="2.6"/><circle cx="0" cy="0" r="9.5" fill="none" stroke="#c9d3df" stroke-width="1" /><path d="M-6 -2.5A6.5 6.5 0 0 1 -2.5 -6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>';
  const arrowCircle = (dir, c) => {
    c = c || ['#bdf59a', '#3fb81f', '#1d7a0c'];
    const g = dir === 'left' ? 'M28 13.5L17 24L28 34.5V28.5H35V19.5H28Z' : dir === 'right' ? 'M20 13.5L31 24L20 34.5V28.5H13V19.5H20Z' : dir === 'up' ? 'M24 12.5L34.5 23.5H28.5V34H19.5V23.5H13.5Z' : 'M24 35.5L34.5 24.5H28.5V14H19.5V24.5H13.5Z';
    return orb(c[0], c[1], c[2], '<path d="' + g + '" fill="#fff" stroke="' + c[2] + '" stroke-width=".7" stroke-linejoin="round"/>', { r: 19, cy: 24 });
  };
  const keyGlyph = '<g transform="translate(24 24) rotate(-30)"><circle cx="-7" cy="0" r="6" fill="none" stroke="#fff" stroke-width="3.2"/><path d="M-1 0H12M8 0V5M12 0V4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></g>';
  const star = (cx, cy, r, id) => { id = id || 'st'; let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); }
    return '<defs>' + R(id, cx - r * .2, cy - r * .3, r * 1.2, [[0, '#fff9c8'], [.5, '#ffd02a'], [1, '#e08a00']]) + '</defs><path d="' + p + 'Z" fill="url(#' + id + ')" stroke="#b56a00" stroke-width=".9" stroke-linejoin="round"/>'; };
  const clock = (cx, cy, r, id) => { id = id || 'ck'; return '<defs>' + R(id, cx - r * .3, cy - r * .3, r * 1.4, [[0, '#ffffff'], [.8, '#e7eef7'], [1, '#b9c7d8']]) + L(id + 'r', 0, cy - r, 0, cy + r, [[0, '#7fb2f0'], [1, '#1d55b5']]) + '</defs>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + id + 'r)" stroke="#123f8c" stroke-width=".8"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r * .8 + '" fill="url(#' + id + ')"/>' +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i * Math.PI / 6; return '<circle cx="' + (cx + Math.cos(a) * r * .66).toFixed(2) + '" cy="' + (cy + Math.sin(a) * r * .66).toFixed(2) + '" r="' + (i % 3 ? r * .03 : r * .06) + '" fill="#334"/>'; }).join('') +
    '<path d="M' + cx + ' ' + cy + 'L' + (cx + r * .05) + ' ' + (cy - r * .5) + 'M' + cx + ' ' + cy + 'L' + (cx + r * .38) + ' ' + (cy + r * .12) + '" stroke="#223" stroke-width="' + r * .1 + '" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r * .07 + '" fill="#c00"/>'; };
  const printer = (y0) => { y0 = y0 || 0; return '<g transform="translate(0 ' + y0 + ')"><defs>' + L('prb', 0, 18, 0, 36, [[0, '#f6f4ec'], [1, '#bfb8a3']]) + L('prt', 0, 14, 0, 20, [[0, '#fffefa'], [1, '#ddd6c2']]) + '</defs>' +
    '<path d="M14 6H31L34 9V19H14Z" fill="#fff" stroke="#8a8a8a" stroke-width=".8"/>' + lines(17, 31, 10, 3, 2.6, '#9aa6b8') +
    '<path d="M6 19Q6 17 8 17H40Q42 17 42 19V34H6Z" fill="url(#prb)" stroke="#6f6956" stroke-width=".9"/>' +
    '<path d="M8 17.6L11 14H37L40 17.6Z" fill="url(#prt)" stroke="#6f6956" stroke-width=".8"/>' +
    '<rect x="10" y="27" width="28" height="3" rx="1" fill="#57524a"/><path d="M11 30H37L39 38H9Z" fill="#fff" stroke="#8a8a8a" stroke-width=".8"/>' +
    '<circle cx="36" cy="22" r="1.2" fill="#3ec43e"/></g>'; };
  const speaker = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><defs>' + L('spk', 0, 10, 0, 38, [[0, '#ffffff'], [1, '#9aa3ae']]) + '</defs>' +
    '<path d="M6 18H14L26 8V40L14 30H6Z" fill="url(#spk)" stroke="#4b5560" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M31 17Q35 24 31 31M35.5 13Q42 24 35.5 35" fill="none" stroke="#4b5560" stroke-width="2.2" stroke-linecap="round"/></g>';
  const shield = (o) => { o = o || {}; return shadow(24, 44, 15, 2.5) + '<defs>' + L('sh1', 0, 4, 0, 44, [[0, '#ff7b4a'], [1, '#c63410']]) + L('sh2', 0, 4, 0, 44, [[0, '#9be05a'], [1, '#3d8a12']]) + L('sh3', 0, 4, 0, 44, [[0, '#7cc4ff'], [1, '#1b5fc0']]) + L('sh4', 0, 4, 0, 44, [[0, '#ffe37a'], [1, '#d99a00']]) + '<clipPath id="shc"><path d="M24 4Q33 9 42 8Q43 32 24 44Q5 32 6 8Q15 9 24 4Z"/></clipPath></defs>' +
    '<g clip-path="url(#shc)"><rect x="0" y="0" width="24" height="24" fill="url(#sh1)"/><rect x="24" y="0" width="24" height="24" fill="url(#sh2)"/><rect x="0" y="24" width="24" height="24" fill="url(#sh3)"/><rect x="24" y="24" width="24" height="24" fill="url(#sh4)"/>' +
    '<path d="M0 0H48V20Q24 14 0 22Z" fill="#fff" opacity=".22"/></g><path d="M24 4Q33 9 42 8Q43 32 24 44Q5 32 6 8Q15 9 24 4Z" fill="none" stroke="#3a3a3a" stroke-width="1"/>' +
    '<path d="M24 4V44M5.5 24H42.5" stroke="#fff" stroke-width="1.2" opacity=".85"/>'; };

  /* ---------- 图标定义 ---------- */
  const I = {};
  I.folder = () => folder();
  I['folder-open'] = () => folder(null, null, true);
  I.mydocs = () => folder('<g transform="rotate(-6 24 22)"><path d="M11 9H33L37 13V32H11Z" fill="#fff" stroke="#8b95a3" stroke-width=".8"/>' + lines(14, 33, 15, 5, 3, '#7aa0d8') + '</g>');
  I.mypics = () => folder(null, '<g transform="translate(24 21) rotate(-8)"><rect x="-12" y="-2" width="24" height="18" fill="#fff" stroke="#8b95a3" stroke-width=".8"/><svg x="-10" y="0" width="20" height="14" viewBox="0 0 24.8 18.8" preserveAspectRatio="none">' + blissScreen + '</svg></g>');
  I.mymusic = () => folder(null, note(17, 22, .85, '#1a56c8'));
  I.myvideos = () => folder(null, '<g transform="translate(15 22)"><rect x="0" y="0" width="18" height="14" rx="1" fill="#333"/><rect x="2" y="2" width="14" height="10" fill="#8ec5f7"/><path d="M7 4L12 7L7 10Z" fill="#fff"/></g>');
  I.shareddocs = () => folder(null, '<g transform="translate(0 2)"><path d="M10 38Q16 31 25 32L33 31Q36 31 35 34L28 35L40 34Q43 34 42 37L30 41H10Z" fill="#ffd9b8" stroke="#a8703f" stroke-width=".8"/><path d="M4 33H12V44H4Z" fill="#1d5fd0" stroke="#0b3d99" stroke-width=".7"/></g>');
  I.favorites = () => folder(null, star(24, 29, 9.5, 'fvs'));
  I.recent = () => folder(null, clock(24, 29, 9, 'rck'));
  I['folder-up'] = () => folder(null, '<path d="M24 20L33 29H28V37H20V29H15Z" fill="#43c22a" stroke="#1d7a0c" stroke-width="1" stroke-linejoin="round"/>');
  I['folder-tree'] = () => folder(null, '<path d="M14 24V35H22M14 30H22" stroke="#555" stroke-width="1.2" fill="none" stroke-dasharray="1.5 1.2"/><rect x="22" y="27" width="10" height="6" fill="#f5cf62" stroke="#9a7420" stroke-width=".7"/><rect x="22" y="32" width="10" height="6" fill="#f5cf62" stroke="#9a7420" stroke-width=".7"/>');
  I['folder-zip'] = () => folder(null, '<path d="M23 18V41" stroke="#555" stroke-width="4" stroke-dasharray="1.6 1.6"/><rect x="20.5" y="31" width="5" height="6" rx="1" fill="#ddd" stroke="#555" stroke-width=".8"/>');
  I.fonts = () => folder(null, '<text x="24" y="38" font-family="Times New Roman,serif" font-size="20" font-weight="bold" text-anchor="middle" fill="#1d4fb0" stroke="#fff" stroke-width=".6">A</text>');

  I.mycomputer = () => shadow(25, 42.5, 21, 3) + '<defs>' + L('tw', 27, 0, 46, 0, [[0, '#fbf9f2'], [1, '#c9c1aa']]) + L('twt', 0, 4, 0, 9, [[0, '#ffffff'], [1, '#e2dccb']]) + '</defs>' +
    '<path d="M27 8L30 4.5H44L46 8Z" fill="url(#twt)" stroke="#7a735f" stroke-width=".8"/>' +
    '<rect x="27" y="8" width="19" height="32" rx="1" fill="url(#tw)" stroke="#6f6956" stroke-width=".9"/>' +
    '<rect x="30" y="11" width="13" height="3.2" rx=".6" fill="#e9e4d6" stroke="#8c8572" stroke-width=".6"/><rect x="30" y="16" width="13" height="3.2" rx=".6" fill="#e9e4d6" stroke="#8c8572" stroke-width=".6"/>' +
    '<rect x="36" y="23" width="6" height="1.6" fill="#7d776a"/><circle cx="41.5" cy="35" r=".9" fill="#38c838"/>' +
    '<g transform="translate(0 2)">' + monitor(blissScreen) + '</g>';
  I.network = () => shadow(25, 43, 20, 3) + globe(27, 18, 14) +
    '<g transform="translate(1 17) scale(.62)">' + monitor() + '</g><g transform="translate(22 19) scale(.62)">' + monitor() + '</g>' +
    '<path d="M13 41H35" stroke="#555" stroke-width="1.2"/>';
  I.recycle = (full) => shadow(24, 44.5, 15, 2.6) + '<defs>' + L('rb', 10, 0, 38, 0, [[0, '#9fb3cf', .9], [.35, '#e9f0f9', .85], [.7, '#c4d3e8', .85], [1, '#8399bb', .9]]) + L('rr', 0, 9, 0, 14, [[0, '#f4f7fb'], [1, '#8fa3c0']]) + '</defs>' +
    (full ? '<path d="M15 12Q13 4 20 6Q22 1 27 5Q33 2 34 9Q37 10 35 13Z" fill="#fff" stroke="#8a95a5" stroke-width=".8"/><path d="M18 9L24 7M27 6L31 9" stroke="#b8c2cf" stroke-width=".8"/><path d="M28 3L35 6L33 12L27 10Z" fill="#fdf6c8" stroke="#a69a5a" stroke-width=".7"/>' : '') +
    '<path d="M10 12.5L13.5 42Q14 43.5 16 43.5H32Q34 43.5 34.5 42L38 12.5Z" fill="url(#rb)" stroke="#4e6283" stroke-width="1"/>' +
    '<path d="M16 15L18 41M20.5 15L21.5 41.5M24 15V41.5M27.5 15L26.5 41.5M32 15L30 41" stroke="#6c81a3" stroke-width=".6" opacity=".55"/>' +
    '<ellipse cx="24" cy="12.5" rx="14" ry="3" fill="url(#rr)" stroke="#4e6283" stroke-width="1"/><ellipse cx="24" cy="12.8" rx="11.5" ry="1.8" fill="#536a8f" opacity=".45"/>' +
    '<g transform="translate(24 29) scale(.36)" fill="#2fa62f" stroke="#145f14" stroke-width="1.6" stroke-linejoin="round">' +
    '<path d="M-6 -18L6 -18L12 -8L17 -11L13 2L0 -1L5 -4L1 -11L-5 -1L-12 -5Z"/><path d="M18 -2L24 9L18 18H8V24L-2 14L8 5V11H15L19 4Z" /><path d="M-15 0L-21 10L-15 19H-4V13L-15 13L-11 6L-6 9L-9 -4L-22 -3L-17 0Z"/></g>';
  I['recycle-full'] = () => I.recycle(true);
  I.ie = () => shadow(24, 44, 16, 2.6) + '<defs>' + L('ieb', 10, 8, 36, 40, [[0, '#8fd6ff'], [.45, '#2b8be8'], [1, '#0a3f9e']]) + L('ieo', 4, 0, 46, 0, [[0, '#fff1a0'], [.5, '#ffbf1f'], [1, '#e07800']]) + '</defs>' +
    '<path d="M9 33Q2 41 9 42.5Q18 44 34 31" fill="none" stroke="url(#ieo)" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M36.6 23.6H17.6Q18.6 31 25.4 31Q29.6 31 32.2 28.4H37.6Q34.6 37.6 25.2 37.6Q12.6 37.6 11.4 25.2Q11 12.4 24.2 11.6Q37.6 11.6 36.6 23.6ZM17.8 19.8H30.8Q30.4 15.2 24.4 15.2Q18.6 15.4 17.8 19.8Z" fill="url(#ieb)" stroke="#0b3a8c" stroke-width=".9"/>' +
    '<path d="M15 16Q19 12.6 24 12.8" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8"/>' +
    '<path d="M30 14Q39 6 42 8Q45 10.5 38 17" fill="none" stroke="url(#ieo)" stroke-width="3.6" stroke-linecap="round"/>';
  I.wmp = () => orb('#fff2b8', '#ffa21a', '#c45f00', '<path d="M19 13.5Q19 11.8 20.6 12.7L34.5 21.6Q36 22.7 34.5 23.8L20.6 32.8Q19 33.7 19 32Z" fill="#fff" stroke="#9a4a00" stroke-width=".8"/><path d="M19 13.5Q19 11.8 20.6 12.7L34.5 21.6Q36 22.7 34.5 23.8" fill="none" stroke="#6ab4ff" stroke-width="1.2"/>', { r: 18 });
  I.notepad = () => shadow(25, 44, 16, 2.6) + '<defs>' + L('np', 0, 8, 0, 42, [[0, '#ffffff'], [1, '#e3edf8']]) + L('npt', 0, 6, 0, 13, [[0, '#7fb1f2'], [1, '#2a64c4']]) + '</defs>' +
    '<g transform="rotate(4 24 24)"><rect x="9" y="7" width="29" height="35" fill="url(#np)" stroke="#55708f" stroke-width=".9"/>' + lines(12, 35, 17, 7, 3.4, '#86a9d6') +
    '<rect x="9" y="7" width="29" height="5.5" fill="url(#npt)" stroke="#2a4f8f" stroke-width=".8"/>' +
    [12, 17, 22, 27, 32].map(x => '<path d="M' + x + ' 10V4.2Q' + (x + 2) + ' 2.8 ' + (x + 2.6) + ' 5" fill="none" stroke="#6c7480" stroke-width="1.4" stroke-linecap="round"/>').join('') + '</g>';
  I.wordpad = () => page('<text x="20" y="31" font-family="Times New Roman,serif" font-size="19" font-weight="bold" fill="#1d4fb0">A</text>' + lines(13, 34, 34, 2, 3, '#9aa6b8') + '<path d="M30 8L40 30L37 31L28 10Z" fill="#ffcf3a" stroke="#8a6a00" stroke-width=".7"/>');
  I.paint = () => shadow(25, 43, 19, 3) + '<defs>' + R('plt', 18, 18, 26, [[0, '#fff3d6'], [1, '#d9a25a']]) + L('brh', 0, 0, 1, 1, [[0, '#9a5c22'], [1, '#5a3410']]) + '</defs>' +
    '<path d="M24 8Q42 8 43 21Q44 30 35 30Q30 30 31 35Q32 41 23 41Q6 40 5 25Q5 9 24 8ZM15 28A3.4 3.4 0 1 0 15.1 28Z" fill="url(#plt)" stroke="#8a5a1a" stroke-width="1" fill-rule="evenodd"/>' +
    '<circle cx="15" cy="18" r="3.4" fill="#e8251c" stroke="#7a1010" stroke-width=".5"/><circle cx="23" cy="14" r="3.4" fill="#ffd21a" stroke="#8a6a00" stroke-width=".5"/><circle cx="31.5" cy="15.5" r="3.4" fill="#2aa92a" stroke="#145f14" stroke-width=".5"/><circle cx="37" cy="22" r="3" fill="#1d5fd0" stroke="#0b3d99" stroke-width=".5"/><circle cx="23.5" cy="33.5" r="3" fill="#8a2ad0" stroke="#4a107a" stroke-width=".5"/>' +
    '<path d="M44 4L27 26" stroke="#7a4a1a" stroke-width="3" stroke-linecap="round"/><path d="M28.5 23.5L25.5 27.5" stroke="#c0c4ca" stroke-width="3.6"/><path d="M26 27Q22 30 21 34Q25 33 27.6 29Z" fill="#1d5fd0" stroke="#0b3d99" stroke-width=".6"/>';
  I.calc = () => shadow(25, 44.5, 15, 2.5) + '<defs>' + L('cb', 9, 0, 39, 0, [[0, '#eeece4'], [1, '#b9b4a2']]) + L('cl', 0, 8, 0, 15, [[0, '#d9ead0'], [1, '#aac79a']]) + '</defs>' +
    '<rect x="9" y="3.5" width="30" height="40" rx="3" fill="url(#cb)" stroke="#5d584b" stroke-width="1"/>' +
    '<rect x="12.5" y="7" width="23" height="8.5" rx="1" fill="url(#cl)" stroke="#5d584b" stroke-width=".7"/><path d="M28 13H33M24 13H26.4" stroke="#344" stroke-width="1.4"/>' +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => '<rect x="' + (12.5 + c * 6) + '" y="' + (19 + r * 6) + '" width="4.8" height="4.4" rx=".8" fill="' + (c === 3 ? (r === 3 ? '#e66a3a' : '#7da4dd') : '#fdfdfb') + '" stroke="#6d685a" stroke-width=".5"/>').join('')).join('');
  I.mine = () => shadow(24, 43, 14, 2.5) + '<defs>' + R('mn', 20, 20, 14, [[0, '#8a8a8a'], [.3, '#333'], [1, '#000']]) + '</defs>' +
    '<g stroke="#111" stroke-width="3" stroke-linecap="round"><path d="M24 7V41M7 24H41M12 12L36 36M36 12L12 36"/></g><circle cx="24" cy="24" r="12" fill="url(#mn)"/><circle cx="19.5" cy="19.5" r="3.4" fill="#fff" opacity=".95"/>';
  I.cmd = () => appWin('#000', '<path d="M8 20H12M8 20V27H12" stroke="#c0c0c0" stroke-width="1.8" fill="none"/><rect x="14" y="21" width="1.8" height="1.8" fill="#c0c0c0"/><rect x="14" y="25" width="1.8" height="1.8" fill="#c0c0c0"/><path d="M18 19L22 28" stroke="#c0c0c0" stroke-width="1.8"/><rect x="24" y="26" width="5" height="1.8" fill="#c0c0c0"/>');
  I.app = () => appWin('#ece9d8', '<rect x="7" y="17" width="34" height="19" fill="#fff" stroke="#7f9db9" stroke-width=".7"/>');
  I.run = () => appWin('#ece9d8', '<rect x="7" y="17" width="34" height="19" fill="#fff" stroke="#7f9db9" stroke-width=".7"/><path d="M14 33L28 21M28 21H20M28 21V29" stroke="#2a9a1c" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  I.control = () => shadow(25, 43, 19, 3) + '<defs>' + L('cp', 0, 6, 0, 40, [[0, '#ffffff'], [1, '#c9d6ea']]) + '</defs>' +
    '<rect x="5" y="6" width="38" height="34" rx="2" fill="url(#cp)" stroke="#3a5b93" stroke-width="1"/><rect x="5" y="6" width="38" height="6" rx="2" fill="#2a64c4"/>' +
    '<rect x="9" y="16" width="14" height="11" fill="#5fa1ef" stroke="#2a4f8f" stroke-width=".7"/><path d="M9 27L14 21L18 24L23 18V27Z" fill="#3fae2a"/>' +
    '<path d="M27 18H39M27 24H39M27 30H39" stroke="#7d8590" stroke-width="1.6"/><rect x="30" y="16" width="3" height="4" rx=".6" fill="#e8582a"/><rect x="35" y="22" width="3" height="4" rx=".6" fill="#2aa92a"/><rect x="28" y="28" width="3" height="4" rx=".6" fill="#ffc21a"/>' +
    '<rect x="9" y="31" width="14" height="5" rx="1" fill="#e9e5d8" stroke="#8a8572" stroke-width=".6"/>';
  I.help = () => orb('#d6ecff', '#3a8ee8', '#0b4aa8', '<text x="24" y="32.5" font-family="Arial,Helvetica,sans-serif" font-size="25" font-weight="bold" text-anchor="middle" fill="#fff" stroke="#0b3d8c" stroke-width=".8">?</text>');
  I.info = () => orb('#e3f1ff', '#3a8ee8', '#0b4aa8', '<text x="24" y="33" font-family="Georgia,Times New Roman,serif" font-size="24" font-weight="bold" font-style="italic" text-anchor="middle" fill="#fff">i</text>');
  I.question = () => orb('#e3f1ff', '#3a8ee8', '#0b4aa8', '<text x="24" y="32.5" font-family="Arial,sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#fff">?</text>');
  I.error = () => orb('#ffc2b0', '#e8401c', '#9a1500', '<path d="M16.5 15.5L31.5 30.5M31.5 15.5L16.5 30.5" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>');
  I.warning = () => shadow(24, 43, 18, 2.5) + '<defs>' + L('wg', 0, 4, 0, 42, [[0, '#fff6b0'], [.5, '#ffd21a'], [1, '#e8a000']]) + '</defs>' +
    '<path d="M24 5Q25.6 5 26.6 6.8L44 38Q45 40.5 42.4 40.5H5.6Q3 40.5 4 38L21.4 6.8Q22.4 5 24 5Z" fill="url(#wg)" stroke="#8a6000" stroke-width="1"/>' +
    '<path d="M24 15V29" stroke="#111" stroke-width="4.4" stroke-linecap="round"/><circle cx="24" cy="34.6" r="2.5" fill="#111"/>';
  I.search = () => page(lines(13, 33, 12, 4, 3.2), { x: 6, w: 28 }) + magnifier(28, 26, 1);
  I.searchbig = () => shadow(26, 43, 16, 2.6) + magnifier(20, 20, 1.45);
  I.printer = () => shadow(24, 42, 19, 2.6) + printer(3);
  I.logoff = () => square('#ffc65a', '#f39a13', '#d06a00', keyGlyph);
  I.shutdown = () => square('#ff9a76', '#e6421a', '#b32800', powerGlyph(24, 25, 10, '#fff', 3.6));
  I.switchuser = () => square('#a6e27a', '#4bb62a', '#2a8410', person(19, 28, .8, ['#3b7de0', '#1d4fb0', '#0b3d99']) + person(31, 30, .8, ['#f39a13', '#d06a00', '#8a4a00']));
  I.harddrive = () => drive();
  I.cddrive = () => drive('<g transform="translate(0 -2)">' + cdDisc(24, 12, 11) + '</g>', { cd: true });
  I.floppy = () => shadow(24, 43, 17, 2.5) + '<rect x="7" y="6" width="34" height="35" rx="2" fill="#2d3540" stroke="#111" stroke-width=".8"/><rect x="13" y="6" width="20" height="12" fill="#c9ced6" stroke="#555" stroke-width=".7"/><rect x="26" y="8" width="4" height="8" fill="#2d3540"/><rect x="11" y="23" width="26" height="18" fill="#fff" stroke="#999" stroke-width=".7"/>' + lines(14, 34, 28, 3, 3.5, '#9aa6b8');
  I.txt = () => page(lines(13, 34, 13, 8, 3.4));
  I.doc = () => page(lines(13, 34, 20, 6, 3.2) + '<rect x="12" y="8" width="11" height="9" fill="#2a64c4"/><text x="17.5" y="15.6" font-family="Arial" font-size="8" font-weight="bold" fill="#fff" text-anchor="middle">W</text>');
  I.image = () => page('<rect x="12" y="15" width="24" height="20" fill="#fff" stroke="#7d8591" stroke-width=".7"/><svg x="13" y="16" width="22" height="18" viewBox="0 0 24.8 18.8" preserveAspectRatio="none">' + blissScreen + '</svg>');
  I.bmp = () => page('<rect x="12" y="15" width="24" height="20" fill="#fff" stroke="#7d8591" stroke-width=".7"/><circle cx="19" cy="21" r="3" fill="#ffd21a"/><path d="M13 34L21 25L26 30L30 27L35 34Z" fill="#3fae2a"/>' + place(I.paint(), 22, 26, .38));
  I.audio = () => page(note(15, 18, 1, '#1a56c8'));
  I.video = () => page('<rect x="12" y="14" width="24" height="20" fill="#333"/><g fill="#eee">' + [0, 1, 2, 3, 4].map(i => '<rect x="' + (13.5 + i * 4.6) + '" y="15" width="2.2" height="2"/><rect x="' + (13.5 + i * 4.6) + '" y="31" width="2.2" height="2"/>').join('') + '</g><rect x="14" y="18.5" width="20" height="11" fill="#7cb8f0"/><path d="M21.5 20.5L28 24L21.5 27.5Z" fill="#fff"/>');
  I.html = () => page(place(I.ie(), 11, 13, .55));
  I.url = () => page(place(I.ie(), 11, 13, .55)) + shortcut;
  I.exe = () => I.app();
  I.bat = () => page('<g transform="translate(24 25)"><circle r="7" fill="none" stroke="#6c7480" stroke-width="4" stroke-dasharray="3.2 2.3"/><circle r="5" fill="#d0d5dc" stroke="#6c7480" stroke-width="1"/><circle r="2" fill="#fff" stroke="#6c7480" stroke-width=".8"/></g>');
  I.ini = () => page(lines(13, 34, 13, 3, 3.4) + '<g transform="translate(24 30)"><circle r="6" fill="none" stroke="#6c7480" stroke-width="3.4" stroke-dasharray="2.8 2"/><circle r="4.2" fill="#d0d5dc" stroke="#6c7480" stroke-width=".9"/></g>');
  I.unknown = () => page('<g transform="translate(14 17) scale(.42)">' + flagPanes(4, 6, 40, 32, 3.2, 'uk') + '</g>');
  I.dll = () => page('<g transform="translate(24 25)"><circle r="7" fill="none" stroke="#6c7480" stroke-width="4" stroke-dasharray="3.2 2.3"/><circle r="5" fill="#d0d5dc" stroke="#6c7480" stroke-width="1"/></g>');
  I.zip = () => I['folder-zip']();
  I.shortcut = () => shortcut;
  I.desktop = () => shadow(24, 43, 19, 2.5) + monitor(blissScreen);
  I.display = () => shadow(22, 43, 18, 2.6) + '<g transform="translate(2 2)">' + monitor(blissScreen) + '</g>';
  I.system = () => I.mycomputer() + '<g transform="translate(26 26) scale(.42)">' + orb('#c8f5a8', '#3fb81f', '#1d7a0c', '<path d="M14 24L21 31L34 16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>') + '</g>';
  I.users = () => shadow(25, 43, 19, 2.6) + person(18, 26, 1.15, ['#4f8de8', '#1d4fb0', '#0b3d99']) + person(31, 29, 1.1, ['#7ad04a', '#3a9a1a', '#1d6a0c']);
  I.user = () => shadow(24, 43, 14, 2.6) + person(24, 26, 1.4, ['#4f8de8', '#1d4fb0', '#0b3d99']);
  I.datetime = () => shadow(24, 44, 16, 2.6) + '<rect x="6" y="9" width="26" height="28" rx="1.5" fill="#fff" stroke="#6d7684" stroke-width=".9"/><rect x="6" y="9" width="26" height="7" fill="#d84a2a"/>' +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => '<rect x="' + (8.5 + c * 4.6) + '" y="' + (19 + r * 4.3) + '" width="3" height="2.6" fill="#9aa6b8"/>').join('')).join('') + clock(31, 30, 11, 'dck');
  I.sound = () => shadow(24, 43, 18, 2.6) + speaker(2, 0, .95) + note(28, 22, .8, '#1a56c8');
  I.netconn = () => shadow(25, 43, 20, 3) + '<g transform="translate(-1 6) scale(.6)">' + monitor() + '</g><g transform="translate(23 6) scale(.6)">' + monitor() + '</g><path d="M11 32V38H35V32" fill="none" stroke="#3a3a3a" stroke-width="1.6"/><path d="M23 38V42" stroke="#3a3a3a" stroke-width="1.6"/>';
  I.internet = () => shadow(24, 44, 16, 2.6) + globe(24, 24, 17, 'ig') + place(I.ie(), 18, 20, .52);
  I.addremove = () => shadow(24, 43, 19, 2.6) + '<defs>' + L('bx', 0, 18, 0, 41, [[0, '#d9b98a'], [1, '#a37a40']]) + L('bxt', 0, 12, 0, 18, [[0, '#f2dcb4'], [1, '#d4b07a']]) + '</defs>' +
    '<path d="M6 18L10 12H38L42 18Z" fill="url(#bxt)" stroke="#6e4f22" stroke-width=".9"/><rect x="6" y="18" width="36" height="23" fill="url(#bx)" stroke="#6e4f22" stroke-width=".9"/><path d="M20 18V27H28V18" fill="#c4a06a" stroke="#6e4f22" stroke-width=".6"/>' +
    cdDisc(31, 15, 10);
  I.perf = () => shadow(24, 43, 19, 2.6) + monitor('<rect width="24.8" height="18.8" fill="#0a1f3a"/><path d="M0 14L4 12L7 13L10 8L13 10L16 5L19 9L22 6L24.8 7" stroke="#3ee03e" stroke-width="1.2" fill="none"/><path d="M0 4.7H24.8M0 9.4H24.8M0 14.1H24.8M6.2 0V18.8M12.4 0V18.8M18.6 0V18.8" stroke="#1f5a2a" stroke-width=".4"/>');
  I.hardware = () => shadow(24, 43, 20, 2.6) + '<g transform="translate(-4 -2) scale(.85)">' + printer(4) + '</g>' +
    '<defs>' + L('ms1', 30, 0, 44, 0, [[0, '#ffffff'], [1, '#b8bec8']]) + '</defs><path d="M37 22Q44 22 44 31V35Q44 42 37 42Q30 42 30 35V31Q30 22 37 22Z" fill="url(#ms1)" stroke="#4b5560" stroke-width=".9"/><path d="M30 30H44M37 22V30" stroke="#4b5560" stroke-width=".8"/><path d="M37 22Q37 16 32 14" stroke="#4b5560" fill="none"/>';
  I.regional = () => shadow(24, 44, 17, 2.6) + globe(22, 22, 16, 'rg') + clock(34, 33, 10, 'rgc');
  I.access = () => orb('#d6ecff', '#3a8ee8', '#0b4aa8', '<circle cx="24" cy="13.5" r="2.8" fill="#fff"/><path d="M14 18.5L24 20L34 18.5M24 20V28L19 37M24 28L29 37" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  I.appearance = () => shadow(24, 43, 19, 2.6) + monitor('<rect width="24.8" height="18.8" fill="#3a6ec8"/><rect x="2" y="2" width="14" height="10" fill="#ece9d8" stroke="#0831d9" stroke-width=".6"/><rect x="2" y="2" width="14" height="2.4" fill="#0a5be0"/><rect y="16.2" width="24.8" height="2.6" fill="#245edb"/><rect y="16.2" width="5" height="2.6" fill="#3c9a3c"/>') +
    '<path d="M44 6L33 25" stroke="#7a4a1a" stroke-width="2.6" stroke-linecap="round"/><path d="M34 22.5L31.8 26.5" stroke="#c0c4ca" stroke-width="3.2"/><path d="M32 26Q28 29 28 33Q31.5 32 33.6 28.6Z" fill="#e8251c" stroke="#7a1010" stroke-width=".6"/>';
  I.security = () => shield();
  I.taskbar = () => shadow(24, 42, 19, 2.6) + '<rect x="4" y="10" width="40" height="26" fill="#3a6ec8" stroke="#1d3f8a" stroke-width=".9"/><rect x="4" y="30" width="40" height="6" fill="#245edb"/><path d="M4 30H17Q19 30 19 33Q19 36 17 36H4Z" fill="#3c9a3c"/><rect x="38" y="30" width="6" height="6" fill="#0f8fe8"/><rect x="21" y="31.5" width="12" height="3.2" rx="1" fill="#3c81f3"/><rect x="9" y="13" width="18" height="13" fill="#ece9d8" stroke="#0831d9" stroke-width=".7"/><rect x="9" y="13" width="18" height="3" fill="#0a5be0"/>';
  I.mouse = () => shadow(24, 44, 11, 2.2) + '<defs>' + L('mo', 14, 0, 34, 0, [[0, '#ffffff'], [1, '#aeb6c2']]) + '</defs><path d="M24 12Q34 12 34 25V31Q34 43 24 43Q14 43 14 31V25Q14 12 24 12Z" fill="url(#mo)" stroke="#3e4a58" stroke-width="1"/><path d="M14 24H34M24 12V24" stroke="#3e4a58" stroke-width=".9"/><path d="M24 12Q24 6 18 4" fill="none" stroke="#3e4a58" stroke-width="1.2"/>';
  I.keyboard = () => shadow(24, 40, 21, 2.6) + '<defs>' + L('kb', 0, 14, 0, 36, [[0, '#ffffff'], [1, '#bdb6a2']]) + '</defs><path d="M6 16H42L46 35H2Z" fill="url(#kb)" stroke="#5d584b" stroke-width=".9" stroke-linejoin="round"/>' +
    [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(c => '<rect x="' + (7.4 + c * 3.8 - r * 0.9) + '" y="' + (19 + r * 4.6) + '" width="2.8" height="3" rx=".5" fill="#fff" stroke="#8a8572" stroke-width=".5"/>').join('')).join('') + '<rect x="14" y="32" width="20" height="2.4" rx=".5" fill="#fff" stroke="#8a8572" stroke-width=".5"/>';
  I.folderopts = () => folder(null, '<g transform="translate(29 28)"><circle r="7" fill="none" stroke="#6c7480" stroke-width="4" stroke-dasharray="3 2.4"/><circle r="5" fill="#d0d5dc" stroke="#6c7480" stroke-width="1"/><circle r="2" fill="#fff" stroke="#6c7480" stroke-width=".8"/></g>');
  I.power = () => shadow(24, 43, 18, 2.6) + '<rect x="12" y="6" width="24" height="34" rx="2" fill="#fbfaf5" stroke="#6f6956" stroke-width=".9"/><path d="M18 14H30V22H18Z" fill="#4aa83a" stroke="#1d6a0c" stroke-width=".7"/><path d="M24 28V36" stroke="#333" stroke-width="2"/><path d="M20 11V6M28 11V6" stroke="#888" stroke-width="2"/>';
  I.scanner = () => shadow(24, 42, 20, 2.6) + '<rect x="4" y="18" width="40" height="16" rx="2" fill="#e9e5d8" stroke="#6f6956" stroke-width=".9"/><path d="M4 20L8 12H40L44 20Z" fill="#a8c8ea" stroke="#3a5b93" stroke-width=".9"/>';
  I.taskmgr = () => appWin('#000', '<path d="M7 33L12 30L16 32L20 24L24 27L28 19L32 23L36 17L41 21" stroke="#3ee03e" stroke-width="1.6" fill="none"/><path d="M5 20H43M5 27H43M14 14V38M24 14V38M34 14V38" stroke="#0d4d1a" stroke-width=".6"/>');
  I.solitaire = () => shadow(25, 44, 17, 2.6) + '<g transform="rotate(-12 18 26)"><rect x="6" y="9" width="20" height="28" rx="2" fill="#1d4fb0" stroke="#0b2d6a" stroke-width=".8"/><rect x="8" y="11" width="16" height="24" rx="1" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="1.6 1"/></g>' +
    '<g transform="rotate(8 30 24)"><rect x="19" y="8" width="20" height="29" rx="2" fill="#fff" stroke="#555" stroke-width=".8"/><text x="22" y="17" font-family="Arial" font-size="7.5" font-weight="bold" fill="#d01818">A</text><path d="M29 27Q24 22 26.5 19.5Q29 17.6 29 20.5Q29 17.6 31.5 19.5Q34 22 29 27Z" fill="#d01818"/></g>';
  I.imgviewer = () => shadow(25, 43, 19, 2.6) + '<rect x="5" y="7" width="38" height="31" fill="#fff" stroke="#6d7684" stroke-width="1"/><svg x="8" y="10" width="32" height="25" viewBox="0 0 24.8 18.8" preserveAspectRatio="none">' + blissScreen + '</svg>' + magnifier(36, 33, .55);
  I.setup = () => shadow(24, 43, 19, 2.6) + '<defs>' + L('stb', 0, 18, 0, 41, [[0, '#d9b98a'], [1, '#a37a40']]) + L('stt', 0, 12, 0, 18, [[0, '#f2dcb4'], [1, '#d4b07a']]) + '</defs>' +
    '<path d="M6 20L10 14H38L42 20Z" fill="url(#stt)" stroke="#6e4f22" stroke-width=".9"/><rect x="6" y="20" width="36" height="21" fill="url(#stb)" stroke="#6e4f22" stroke-width=".9"/>' + cdDisc(17, 14, 9) +
    '<path d="M33 3V15H28L36 24L44 15H39V3Z" fill="#3fb81f" stroke="#1d7a0c" stroke-width=".9" stroke-linejoin="round"/>';
  I.vpc = () => shadow(25, 43, 20, 3) + '<g transform="translate(-1 0)">' + monitor('<rect width="24.8" height="18.8" fill="#123a8a"/><rect x="3" y="3" width="18.8" height="12.8" fill="#000" stroke="#9cc4ff" stroke-width=".8"/><rect x="5" y="5" width="14.8" height="8.8" fill="#3a78d8"/><rect x="5" y="11.8" width="14.8" height="2" fill="#5ab030"/>') + '</g>' +
    '<g transform="translate(26 22) scale(.42)">' + monitor(blissScreen) + '</g>';
  I.tour = () => orb('#d6ecff', '#3a8ee8', '#0b4aa8', '<g transform="translate(10 11) scale(.58)">' + flagPanes(4, 6, 40, 32, 3.2, 'tf') + '</g>');
  I.media = () => I.wmp();
  I.mail = () => shadow(24, 41, 19, 2.5) + '<defs>' + L('ml', 0, 12, 0, 38, [[0, '#ffffff'], [1, '#d6dce6']]) + '</defs><rect x="5" y="12" width="38" height="26" rx="1.5" fill="url(#ml)" stroke="#5d6a7c" stroke-width=".9"/><path d="M5.5 13L24 27L42.5 13" fill="none" stroke="#5d6a7c" stroke-width="1"/><path d="M5.5 37.5L19 23.5M42.5 37.5L29 23.5" stroke="#9aa6b8" stroke-width=".8"/>';
  I.history = () => shadow(24, 44, 16, 2.6) + clock(24, 24, 17, 'hck') + '<path d="M6 12L9 20L15 15Z" fill="#2aa92a" stroke="#145f14" stroke-width=".6"/>';
  I.home = () => shadow(24, 43, 18, 2.5) + '<defs>' + L('hm', 0, 20, 0, 40, [[0, '#fff8e8'], [1, '#d9c9a5']]) + L('hr', 0, 6, 0, 24, [[0, '#ff7b4a'], [1, '#b8320c']]) + '</defs><rect x="11" y="21" width="26" height="19" fill="url(#hm)" stroke="#6e5a30" stroke-width=".9"/><path d="M5 24L24 7L43 24" fill="url(#hr)" stroke="#7a1d05" stroke-width="1" stroke-linejoin="round"/><rect x="21" y="29" width="7" height="11" fill="#8a5a22" stroke="#4a2a08" stroke-width=".6"/><rect x="31" y="9" width="4" height="9" fill="#a33" stroke="#511" stroke-width=".6"/><rect x="13.5" y="25" width="5" height="5" fill="#9ed0ff" stroke="#4a6a8a" stroke-width=".6"/>';
  I.refresh = () => page('<g transform="translate(24 25)"><path d="M-8 -2A8 8 0 0 1 6 -5.5" fill="none" stroke="#2aa92a" stroke-width="3"/><path d="M3 -10L10 -5L3 -2Z" fill="#2aa92a"/><path d="M8 2A8 8 0 0 1 -6 5.5" fill="none" stroke="#2aa92a" stroke-width="3"/><path d="M-3 10L-10 5L-3 2Z" fill="#2aa92a"/></g>');
  I.stop = () => page('<g transform="translate(24 26)">' + '<circle r="9" fill="#e8401c" stroke="#9a1500"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>');
  I.star = () => shadow(24, 43, 15, 2.4) + star(24, 23, 18, 'bst');
  I.views = () => '<rect x="6" y="8" width="16" height="14" fill="#fff" stroke="#5d6a7c"/><rect x="26" y="8" width="16" height="14" fill="#fff" stroke="#5d6a7c"/><rect x="6" y="26" width="16" height="14" fill="#fff" stroke="#5d6a7c"/><rect x="26" y="26" width="16" height="14" fill="#fff" stroke="#5d6a7c"/>' +
    '<rect x="9" y="11" width="10" height="8" fill="#5fa1ef"/><rect x="29" y="11" width="10" height="8" fill="#f5cf62"/><rect x="9" y="29" width="10" height="8" fill="#3fae2a"/><rect x="29" y="29" width="10" height="8" fill="#e8582a"/>';
  I.back = () => arrowCircle('left');
  I.forward = () => arrowCircle('right');
  I.go = () => arrowCircle('right');
  I['back-off'] = () => arrowCircle('left', ['#f4f4f4', '#c8c8c8', '#8a8a8a']);
  I['forward-off'] = () => arrowCircle('right', ['#f4f4f4', '#c8c8c8', '#8a8a8a']);
  I.allprogs = () => arrowCircle('right');
  I.cut = () => '<g stroke="#333" stroke-width="2" fill="none"><circle cx="15" cy="35" r="6"/><circle cx="33" cy="35" r="6"/><path d="M19 30L32 6M29 30L16 6"/></g>';
  I.copy = () => '<rect x="6" y="5" width="22" height="28" fill="#fff" stroke="#5d6a7c"/>' + lines(9, 25, 10, 5, 4) + '<rect x="18" y="15" width="22" height="28" fill="#fff" stroke="#5d6a7c"/>' + lines(21, 37, 20, 5, 4);
  I.paste = () => '<rect x="8" y="9" width="26" height="33" rx="2" fill="#c49a5a" stroke="#6e4f22"/><rect x="15" y="6" width="12" height="6" rx="1" fill="#bbb" stroke="#555"/><rect x="20" y="18" width="22" height="26" fill="#fff" stroke="#5d6a7c"/>' + lines(23, 39, 23, 5, 4);
  I.delete = () => '<path d="M10 10L38 38M38 10L10 38" stroke="#d81e05" stroke-width="7" stroke-linecap="round"/><path d="M10 10L38 38M38 10L10 38" stroke="#ff6a4a" stroke-width="2.4" stroke-linecap="round"/>';
  I.undo = () => '<path d="M14 18H30Q40 18 40 28Q40 38 30 38H18" fill="none" stroke="#1d5fd0" stroke-width="5" stroke-linecap="round"/><path d="M5 18L16 8V28Z" fill="#1d5fd0"/>';
  I.props = () => page(lines(13, 34, 13, 4, 3.4)) + '<g transform="translate(30 32)"><rect x="-9" y="-8" width="18" height="16" fill="#ece9d8" stroke="#555"/><path d="M-6 -3H6M-6 1H6M-6 5H2" stroke="#1d5fd0" stroke-width="1.6"/></g>';
  I.newfolder = () => folder(null, '<g transform="translate(36 13)">' + star(0, 0, 8, 'nfs') + '</g>');
  I.sendmail = () => I.mail();
  I.lock = () => '<rect x="11" y="21" width="26" height="20" rx="3" fill="#ffc21a" stroke="#8a6000"/><path d="M16 21V15Q16 7 24 7Q32 7 32 15V21" fill="none" stroke="#777" stroke-width="3.6"/><circle cx="24" cy="30" r="3" fill="#6a4a00"/>';
  I.windows = () => '<g transform="translate(0 2)">' + flagPanes(4, 6, 40, 32, 3.2, 'wf') + '</g>';
  I.network16 = () => '<g transform="translate(-1 4) scale(.62)">' + monitor() + '</g><g transform="translate(22 14) scale(.62)">' + monitor() + '</g>';
  I.volume = () => speaker(0, 0, 1);
  I['volume-mute'] = () => speaker(0, 0, 1) + '<circle cx="36" cy="34" r="9" fill="#e8401c" stroke="#fff" stroke-width="1.5"/><path d="M31 29L41 39" stroke="#fff" stroke-width="2.6"/>';
  I.guide = () => globe(24, 24, 18, 'gg');
  I.radio = () => shadow(24, 42, 19, 2.6) + '<rect x="4" y="16" width="40" height="24" rx="4" fill="#5d6a7c" stroke="#222"/><circle cx="16" cy="28" r="7" fill="#333" stroke="#999"/><rect x="27" y="21" width="13" height="6" fill="#c8e8a8"/><path d="M10 16L36 6" stroke="#555" stroke-width="1.6"/>';
  I.burn = () => cdDisc(24, 24, 18);
  I.library = () => shadow(24, 43, 19, 2.6) + '<rect x="8" y="10" width="7" height="30" fill="#2a64c4" stroke="#0b2d6a"/><rect x="16" y="8" width="7" height="32" fill="#d84a2a" stroke="#6a1a0a"/><rect x="24" y="12" width="7" height="28" fill="#2aa92a" stroke="#145f14"/><rect x="32" y="10" width="7" height="30" fill="#ffc21a" stroke="#8a6000" transform="rotate(8 35 25)"/>';

  /* ---------- 头像（原创插画） ---------- */
  const AV = {};
  AV.duck = () => '<defs>' + L('aw1', 0, 0, 0, 48, [[0, '#7cc8ff'], [1, '#1d6ad0']]) + R('ad', 20, 20, 18, [[0, '#fff6a0'], [.6, '#ffd21a'], [1, '#e8a000']]) + '</defs><rect width="48" height="48" fill="url(#aw1)"/><path d="M0 36Q12 32 24 36T48 36V48H0Z" fill="#3a86e0"/><path d="M0 39Q12 35 24 39T48 39" stroke="#bfe4ff" fill="none"/>' +
    '<path d="M8 30Q8 22 18 23Q16 12 25 11Q33 11 33 19Q33 23 30 25Q40 23 41 29Q41 38 26 38Q8 38 8 30Z" fill="url(#ad)" stroke="#a87000" stroke-width=".8"/><path d="M32 17Q39 16 40 19Q36 21 32 20Z" fill="#ff7a1a" stroke="#a84000" stroke-width=".7"/><circle cx="27" cy="16" r="1.8" fill="#222"/><circle cx="27.6" cy="15.4" r=".6" fill="#fff"/><path d="M14 28Q20 33 27 29" stroke="#e8a000" fill="none" stroke-width="1.2"/>';
  AV.chess = () => '<defs>' + L('ac', 0, 0, 0, 48, [[0, '#e8e0cc'], [1, '#a89a78']]) + L('ak', 14, 0, 34, 0, [[0, '#5a5a66'], [.4, '#2a2a33'], [1, '#0a0a10']]) + '</defs><rect width="48" height="48" fill="url(#ac)"/>' +
    [0, 1, 2, 3, 4, 5].map(r => [0, 1, 2, 3, 4, 5].map(c => (r + c) % 2 ? '<rect x="' + c * 8 + '" y="' + (32 + r * 8) + '" width="8" height="8" fill="#6a5a3a" opacity=".7"/>' : '').join('')).join('') +
    '<path d="M16 40H32L30 35H18ZM19 35Q19 28 22 24Q16 22 16 18Q16 12 21 9L24 6L25 10Q33 12 33 21Q33 28 29 35Z" fill="url(#ak)" stroke="#000" stroke-width=".6"/><circle cx="21" cy="15" r="1.2" fill="#ddd"/><path d="M24 11Q30 13 30 20" stroke="#8a8a99" fill="none" stroke-width="1"/>';
  AV.flower = () => '<defs>' + L('af', 0, 0, 0, 48, [[0, '#bfe8a0'], [1, '#3a8a1a']]) + R('ap', 24, 22, 12, [[0, '#fff0f6'], [1, '#e8508a']]) + '</defs><rect width="48" height="48" fill="url(#af)"/><path d="M24 30Q22 40 26 48" stroke="#2a6a10" stroke-width="2.4" fill="none"/><path d="M25 40Q32 34 38 37Q32 42 25 40Z" fill="#4aa82a"/>' +
    [0, 1, 2, 3, 4, 5].map(i => '<ellipse cx="24" cy="12" rx="5.6" ry="9" fill="url(#ap)" stroke="#b02a5a" stroke-width=".6" transform="rotate(' + i * 60 + ' 24 22)"/>').join('') + '<circle cx="24" cy="22" r="4.6" fill="#ffd21a" stroke="#a87000" stroke-width=".7"/>';
  AV.ball = () => '<defs>' + L('ab', 0, 0, 0, 48, [[0, '#9ad0ff'], [.55, '#d8f0ff'], [.56, '#5ab030'], [1, '#2a7a10']]) + R('abl', 20, 18, 16, [[0, '#ffffff'], [1, '#c4ccd6']]) + '</defs><rect width="48" height="48" fill="url(#ab)"/>' +
    '<circle cx="24" cy="25" r="14" fill="url(#abl)" stroke="#333" stroke-width=".8"/><path d="M24 19L29.7 23.2L27.5 30H20.5L18.3 23.2Z" fill="#222"/><path d="M24 19V11.5M29.7 23.2L37 20.5M27.5 30L32 36.5M20.5 30L16 36.5M18.3 23.2L11 20.5" stroke="#333" stroke-width="1"/><path d="M15 14L19 12M32 12L35 15M36 30L38 26" stroke="#222" stroke-width="2.6"/>';
  AV.plane = () => '<defs>' + L('ap1', 0, 0, 0, 48, [[0, '#1d5fd0'], [1, '#a6d2fa']]) + '</defs><rect width="48" height="48" fill="url(#ap1)"/><ellipse cx="12" cy="36" rx="9" ry="3" fill="#fff" opacity=".8"/><ellipse cx="36" cy="40" rx="11" ry="3" fill="#fff" opacity=".7"/>' +
    '<g transform="rotate(-25 24 24)"><path d="M6 24Q6 21 10 21H36Q42 21 44 24Q42 27 36 27H10Q6 27 6 24Z" fill="#f4f4f4" stroke="#555" stroke-width=".7"/><path d="M20 21L28 8H32L28 21ZM20 27L28 40H32L28 27Z" fill="#e8401c" stroke="#7a1a0a" stroke-width=".6"/><path d="M8 21L6 14H10L13 21Z" fill="#e8401c"/><path d="M38 22.5H42" stroke="#3a6ec8" stroke-width="1.4"/></g>';
  AV.cat = () => '<defs>' + L('act', 0, 0, 0, 48, [[0, '#ffd9a0'], [1, '#e8902a']]) + R('acf', 22, 24, 16, [[0, '#fff6ea'], [1, '#d8b088']]) + '</defs><rect width="48" height="48" fill="url(#act)"/>' +
    '<path d="M10 20L12 6L20 14Q24 13 28 14L36 6L38 20Q41 26 38 33Q32 42 24 42Q16 42 10 33Q7 26 10 20Z" fill="url(#acf)" stroke="#8a5a2a" stroke-width=".8"/><path d="M13 10L15 15M35 10L33 15" stroke="#e88a9a" stroke-width="2"/>' +
    '<ellipse cx="18" cy="25" rx="2.6" ry="3.4" fill="#3a8a2a"/><ellipse cx="30" cy="25" rx="2.6" ry="3.4" fill="#3a8a2a"/><ellipse cx="18" cy="25" rx="1" ry="2.8" fill="#111"/><ellipse cx="30" cy="25" rx="1" ry="2.8" fill="#111"/><path d="M22.5 30H25.5L24 32Z" fill="#e86a7a"/><path d="M24 32Q22 35 19 34M24 32Q26 35 29 34M8 30H17M8 34L17 32M40 30H31M40 34L31 32" stroke="#8a5a2a" stroke-width=".7" fill="none"/>';
  AV.guitar = () => '<defs>' + L('ag', 0, 0, 48, 48, [[0, '#2a2a50'], [1, '#6a4ab0']]) + R('agb', 20, 30, 12, [[0, '#ffd08a'], [1, '#b8601a']]) + '</defs><rect width="48" height="48" fill="url(#ag)"/>' +
    '<g transform="rotate(35 24 24)"><path d="M24 22Q31 22 31 28Q31 31 29 33Q33 36 32 41Q30 47 24 47Q18 47 16 41Q15 36 19 33Q17 31 17 28Q17 22 24 22Z" fill="url(#agb)" stroke="#5a2a08" stroke-width=".8"/><circle cx="24" cy="36" r="3" fill="#2a1a08"/><rect x="22.6" y="2" width="2.8" height="30" fill="#4a2a10"/><rect x="21.5" y="0" width="5" height="5" rx="1" fill="#2a1a08"/><path d="M23.4 4V42M24.6 4V42" stroke="#eee" stroke-width=".3"/></g>';
  NS.avatars = Object.keys(AV);
  NS.avatarNames = { duck: '小鸭', chess: '国际象棋', flower: '花朵', ball: '足球', plane: '飞机', cat: '猫咪', guitar: '吉他' };
  Object.keys(AV).forEach(k => { I['avatar-' + k] = AV[k]; });

  /* ---------- 输出 ---------- */
  const cache = Object.create(null);
  NS.iconNames = Object.keys(I);
  NS.iconSvg = function (name) {
    const f = I[name] || I.unknown;
    return wrap(f());
  };
  NS.iconUrl = function (name, size) {
    /* Microsoft Office 2003 图标：of:<kind> 应用图标，off:<kind> 文件图标（共享办公引擎自绘 SVG，16px 用简化版） */
    const om = /^(of|off):(doc|sheet|slides)$/.exec(String(name));
    if (om) {
      const sm = size && size <= 20, key = name + (sm ? '@s' : '');
      if (cache[key]) return cache[key];
      if (!OSSim.office || !OSSim.office.iconUrl) return NS.iconUrl(om[2] === 'doc' ? 'doc' : 'unknown');
      return (cache[key] = OSSim.office[om[1] === 'of' ? 'iconUrl' : 'fileIconUrl'](om[2], 'office2003', sm ? 16 : 48));
    }
    if (cache[name]) return cache[name];
    if (String(name).indexOf('sa:') === 0) {
      const svg = OSSim.storeApps && OSSim.storeApps.icon(name.slice(3), { size: 48, style: 'xp' });
      return (cache[name] = svg ? OSSim.u.svgUrl(svg) : NS.iconUrl('app'));
    }
    return (cache[name] = OSSim.u.svgUrl(NS.iconSvg(name)));
  };
  NS.hasIcon = name => !!I[name];
  NS.ico = function (name, size, cls) {
    size = size || 32;
    return '<img class="xp-ico' + (cls ? ' ' + cls : '') + '" src="' + NS.iconUrl(name, size) + '" width="' + size + '" height="' + size + '" alt="" draggable="false">';
  };
  /* 按文件扩展名取图标 */
  NS.fileIcon = function (stat) {
    if (!stat) return 'unknown';
    if (stat.isDir) return 'folder';
    const e = (stat.ext || '').toLowerCase();
    return ({
      txt: 'txt', log: 'txt', md: 'txt', ini: 'ini', inf: 'ini', cfg: 'ini', sys: 'dll', dll: 'dll', bat: 'bat', cmd: 'bat', com: 'bat',
      png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', svg: 'image', webp: 'image', bmp: 'bmp', ico: 'image',
      mp3: 'audio', wav: 'audio', wma: 'audio', mid: 'audio', ogg: 'audio', mp4: 'video', wmv: 'video', avi: 'video',
      htm: 'html', html: 'html', url: 'url', lnk: 'shortcut', exe: 'exe', zip: 'zip', rar: 'zip', rtf: 'wordpad', doc: 'off:doc',
      docx: 'off:doc', xlsx: 'off:sheet', xls: 'off:sheet', pptx: 'off:slides', ppt: 'off:slides'
    })[e] || 'unknown';
  };
})();
