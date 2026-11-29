/* ===========================================================
   Win7 · 自绘图标 —— 核心（工具函数、注册表、输出、通知区图标、头像）
   各类图标在 icons-folders.js / icons-system.js / icons-files.js / icons-apps.js 里注册：
     NS.iconKit.def(id, hot, fn48, fn16?)   fn → { defs, body }（48×48 / 16×16 画布）
   NS.icon(id, size, { lnk })  → '<img …>'（≤20px 用 16 号专用画稿，保证小尺寸清楚）
   NS.icon.url(id, size)       → data URL
   NS.icon.hot(id)             → 任务栏悬停光晕主色
   NS.avatar(id)               → 用户头像
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};

  /* ---------- SVG 工具 ---------- */
  const st = s => s.map(x => '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"' + (x[2] != null ? ' stop-opacity="' + x[2] + '"' : '') + '/>').join('');
  const lg = (id, x1, y1, x2, y2, s, bbox) => '<linearGradient id="' + id + '"' + (bbox ? '' : ' gradientUnits="userSpaceOnUse"') + ' x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + st(s) + '</linearGradient>';
  const rg = (id, cx, cy, r, s, bbox, fx, fy) => '<radialGradient id="' + id + '"' + (bbox ? '' : ' gradientUnits="userSpaceOnUse"') + ' cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (fx != null ? ' fx="' + fx + '" fy="' + fy + '"' : '') + '>' + st(s) + '</radialGradient>';
  const SH = '<radialGradient id="sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".6" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';
  const shadow = (cx, cy, rx, ry, a) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#sh)"' + (a != null ? ' opacity="' + a + '"' : '') + '/>';
  const GLS = lg('gls', 0, 0, 0, 1, [[0, '#fff', 0.75], [1, '#fff', 0]], true);
  const gloss = (d, a) => '<path d="' + d + '" fill="url(#gls)" opacity="' + (a || 1) + '"/>';
  const lines = (x, y, w, n, gap, col, wd) => { let s = ''; for (let i = 0; i < n; i++) s += '<rect x="' + x + '" y="' + (y + i * gap) + '" width="' + (i % 4 === 3 ? w * 0.6 : w) + '" height="' + (wd || 1) + '" fill="' + (col || '#a8b2bd') + '"/>'; return s; };
  function star(cx, cy, r, fill, stroke) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2); }
    return '<path d="' + d + 'Z" fill="' + fill + '" stroke="' + (stroke || '#a8740a') + '" stroke-width=".7" stroke-linejoin="round"/>';
  }
  /* 小号四色旗帜（波浪近似） */
  function flagMini(x, y, s) {
    const c = [['#ff8a4a', '#e8461c'], ['#a6dc4a', '#5ea322'], ['#5cc2ff', '#1586de'], ['#ffd84a', '#f2a800']];
    const w = s * 0.47, g = s * 0.06;
    const pane = (px, py, i) => '<path d="M' + px + ' ' + (py + w * 0.06) + 'q' + (w * 0.5) + ' ' + (-w * 0.12) + ' ' + w + ' 0v' + w * 0.9 + 'q' + (-w * 0.5) + ' ' + (-w * 0.12) + ' ' + (-w) + ' 0z" fill="url(#fm' + i + ')"/>';
    let defs = '';
    c.forEach((cc, i) => { defs += lg('fm' + i, 0, 0, 1, 1, [[0, cc[0]], [1, cc[1]]], true); });
    return '<defs>' + defs + '</defs><g transform="translate(' + x + ' ' + y + ')">' + pane(0, 0, 0) + pane(w + g, -w * 0.04, 1) + pane(0, w + g, 2) + pane(w + g, w + g - w * 0.04, 3) + '</g>';
  }
  /* 白纸（右上折角） */
  const PDEF = lg('pg', 0, 0, 1, 1, [[0, '#ffffff'], [0.55, '#f7f9fb'], [1, '#e2e7ec']], true) + lg('pf', 0, 0, 1, 1, [[0, '#ffffff'], [0.5, '#eef1f4'], [1, '#c3cad2']], true);
  function page(x, y, w, h, o) {
    o = o || {};
    const f = o.fold == null ? Math.round(w * 0.26) : o.fold;
    return '<path d="M' + (x + 0.5) + ' ' + (y + 0.5) + 'H' + (x + w - f) + 'L' + (x + w - 0.5) + ' ' + (y + f) + 'V' + (y + h - 0.5) + 'H' + (x + 0.5) + 'Z" fill="url(#pg)" stroke="' + (o.stroke || '#8b939c') + '" stroke-width="1"/>' +
      (f ? '<path d="M' + (x + w - f) + ' ' + (y + 0.5) + 'V' + (y + f) + 'H' + (x + w - 0.5) + 'Z" fill="url(#pf)" stroke="' + (o.stroke || '#8b939c') + '" stroke-width="1" stroke-linejoin="round"/>' : '');
  }
  /* 液晶显示器（3/4 视角） */
  const MDEF = lg('mb', 0, 0, 0, 1, [[0, '#4d535b'], [0.06, '#23272c'], [1, '#0d0f12']], true) +
    lg('ms', 0, 0, 0.6, 1, [[0, '#9fe3ff'], [0.35, '#2d9cf0'], [0.75, '#0c62c8'], [1, '#063c8a']], true) +
    lg('mn', 0, 0, 0, 1, [[0, '#9aa1aa'], [1, '#33373d']], true);
  function monitor(x, y, w, h, o) {
    o = o || {};
    const sk = o.skew == null ? 1.5 : o.skew;
    const scr = '<path d="M' + (x + 2) + ' ' + (y + 2) + 'L' + (x + w - 2) + ' ' + (y + 2 + sk) + 'V' + (y + h - 4 - sk) + 'L' + (x + 2) + ' ' + (y + h - 4) + 'Z" fill="' + (o.screen || 'url(#ms)') + '"/>';
    return (o.stand === false ? '' : '<path d="M' + (x + w / 2 - 2.5) + ' ' + (y + h - 1) + 'h5l1.2 3.8h-7.4z" fill="url(#mn)"/><ellipse cx="' + (x + w / 2) + '" cy="' + (y + h + 3.6) + '" rx="' + (w * 0.24) + '" ry="1.5" fill="#2a2e33" stroke="#0d0f12" stroke-width=".5"/>') +
      '<path d="M' + x + ' ' + (y + 0.5) + 'Q' + x + ' ' + y + ' ' + (x + 1) + ' ' + y + 'L' + (x + w - 1) + ' ' + (y + sk) + 'Q' + (x + w) + ' ' + (y + sk) + ' ' + (x + w) + ' ' + (y + 1 + sk) + 'V' + (y + h - 1 - sk) + 'Q' + (x + w) + ' ' + (y + h - sk) + ' ' + (x + w - 1) + ' ' + (y + h - sk) + 'L' + (x + 1) + ' ' + (y + h) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - 1) + 'Z" fill="url(#mb)" stroke="#06080a" stroke-width=".8"/>' +
      scr + (o.content || '') +
      '<path d="M' + (x + 2) + ' ' + (y + 2) + 'L' + (x + w - 2) + ' ' + (y + 2 + sk) + 'V' + (y + h * 0.42) + 'Q' + (x + w * 0.5) + ' ' + (y + h * 0.3) + ' ' + (x + 2) + ' ' + (y + h * 0.58) + 'Z" fill="#fff" opacity=".16"/>';
  }
  /* 地球 */
  const GDEF = rg('gb', 0.36, 0.3, 0.78, [[0, '#b8ecff'], [0.4, '#3aa2ea'], [0.8, '#0c58a8'], [1, '#08386e']], true) + lg('gl', 0, 0, 0, 1, [[0, '#a6e06a'], [1, '#3a8a1e']], true) + rg('gg', 0.5, 0.25, 0.65, [[0, '#fff', 0.85], [1, '#fff', 0]], true);
  function globe(cx, cy, r) {
    const p = (a, b) => (cx + r * a).toFixed(2) + ' ' + (cy + r * b).toFixed(2);
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#gb)" stroke="#0a3f78" stroke-width=".7"/>' +
      '<path d="M' + p(-0.78, -0.35) + 'C' + p(-0.5, -0.8) + ' ' + p(-0.05, -0.75) + ' ' + p(0.05, -0.5) + 'C' + p(0.1, -0.25) + ' ' + p(-0.25, -0.2) + ' ' + p(-0.2, 0.1) + 'C' + p(-0.15, 0.4) + ' ' + p(-0.4, 0.75) + ' ' + p(-0.55, 0.6) + 'C' + p(-0.85, 0.35) + ' ' + p(-0.95, 0) + ' ' + p(-0.78, -0.35) + 'Z" fill="url(#gl)" stroke="#2f6a16" stroke-width=".35"/>' +
      '<path d="M' + p(0.3, -0.88) + 'C' + p(0.7, -0.7) + ' ' + p(0.95, -0.3) + ' ' + p(0.9, 0.1) + 'C' + p(0.7, 0) + ' ' + p(0.55, 0.2) + ' ' + p(0.6, 0.45) + 'C' + p(0.45, 0.75) + ' ' + p(0.2, 0.8) + ' ' + p(0.25, 0.5) + 'C' + p(0.3, 0.2) + ' ' + p(0.1, 0) + ' ' + p(0.25, -0.25) + 'C' + p(0.35, -0.45) + ' ' + p(0.15, -0.6) + ' ' + p(0.3, -0.88) + 'Z" fill="url(#gl)" stroke="#2f6a16" stroke-width=".35"/>' +
      '<ellipse cx="' + (cx - r * 0.2) + '" cy="' + (cy - r * 0.48) + '" rx="' + (r * 0.66) + '" ry="' + (r * 0.4) + '" fill="url(#gg)"/>';
  }
  /* 人像 */
  const PHDEF = rg('ph', 0.4, 0.35, 0.7, [[0, '#ffe9cf'], [1, '#d9995c']], true) + lg('pb', 0, 0, 0, 1, [[0, '#8fd0ff'], [1, '#1d62b0']], true) + lg('pgn', 0, 0, 0, 1, [[0, '#a6e47c'], [1, '#2f8a1c']], true);
  function person(cx, cy, s, body) {
    return '<path d="M' + (cx - 8.5 * s) + ' ' + (cy + 8 * s) + 'Q' + (cx - 8.5 * s) + ' ' + (cy - 1 * s) + ' ' + cx + ' ' + (cy - 1 * s) + 'Q' + (cx + 8.5 * s) + ' ' + (cy - 1 * s) + ' ' + (cx + 8.5 * s) + ' ' + (cy + 8 * s) + 'Z" fill="' + (body || 'url(#pb)') + '" stroke="#163f73" stroke-width=".6"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - 5.5 * s) + '" r="' + (4.4 * s) + '" fill="url(#ph)" stroke="#8a5a2b" stroke-width=".6"/>';
  }
  /* 带标题栏的小窗口 */
  const WFDEF = lg('wf', 0, 0, 0, 1, [[0, '#cfe8ff'], [0.25, '#7db6ea'], [1, '#3e7cc0']], true);
  function windowFrame(x, y, w, h, o) {
    o = o || {};
    return '<rect x="' + (x + 0.5) + '" y="' + (y + 0.5) + '" width="' + (w - 1) + '" height="' + (h - 1) + '" rx="1.6" fill="url(#wf)" stroke="#2d5888"/>' +
      '<rect x="' + (x + 2.5) + '" y="' + (y + 6.5) + '" width="' + (w - 5) + '" height="' + (h - 9) + '" fill="' + (o.fill || '#fff') + '" stroke="#5c7a9c" stroke-width=".6"/>' +
      '<rect x="' + (x + w - 7.5) + '" y="' + (y + 2) + '" width="5" height="3" rx=".8" fill="#d8573a"/>' + (o.content || '');
  }

  /* ---------- 注册表 ---------- */
  const D = Object.create(null);
  NS.iconKit = { st, lg, rg, SH, shadow, gloss, lines, star, flagMini, PDEF, page, MDEF, monitor, GDEF, globe, PHDEF, person, WFDEF, windowFrame,
    def(id, hot, fn, fn16) { D[id] = { hot, fn, fn16 }; },
    get: id => D[id] };

  /* 通知区（白色单色 16px） */
  const TRAY = {
    'tray-flag': '<path d="M3.5 2V14.5" stroke="#fff" stroke-width="1.4"/><path d="M4.2 2.6Q7 1.2 9.2 2.6Q11.4 4 13.6 2.8V9.2Q11.4 10.4 9.2 9Q7 7.6 4.2 9Z" fill="#fff"/>',
    'tray-flag-alert': '<path d="M3.5 2V14.5" stroke="#fff" stroke-width="1.4"/><path d="M4.2 2.6Q7 1.2 9.2 2.6Q11.4 4 13.6 2.8V9.2Q11.4 10.4 9.2 9Q7 7.6 4.2 9Z" fill="#fff"/><circle cx="12" cy="11.5" r="3.6" fill="#d8261c" stroke="#fff" stroke-width=".8"/><rect x="11.4" y="9.3" width="1.2" height="2.8" fill="#fff"/><rect x="11.4" y="12.6" width="1.2" height="1.1" fill="#fff"/>',
    'tray-net': '<rect x="2" y="2.5" width="10" height="7.5" rx=".6" fill="none" stroke="#fff" stroke-width="1.2"/><rect x="3.6" y="4.1" width="6.8" height="4.3" fill="#fff" opacity=".45"/><path d="M5 10v2h4v-2" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M3.5 13.5H10.5" stroke="#fff" stroke-width="1.2"/><path d="M12 8H14.5V13.5H10.5" stroke="#fff" stroke-width="1" fill="none"/>',
    'tray-vol': '<path d="M1.8 6H4.6L8.4 2.6V13.4L4.6 10H1.8Z" fill="#fff"/><path d="M10.4 5.4Q11.8 8 10.4 10.6M12.2 3.8Q14.8 8 12.2 12.2" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
    'tray-vol-mute': '<path d="M1.8 6H4.6L8.4 2.6V13.4L4.6 10H1.8Z" fill="#fff"/><circle cx="12.4" cy="11" r="3.4" fill="#d8261c" stroke="#fff" stroke-width=".8"/><path d="M10.9 9.5L13.9 12.5M13.9 9.5L10.9 12.5" stroke="#fff" stroke-width="1"/>',
    'tray-up': '<path d="M4 10L8 6L12 10" stroke="#fff" stroke-width="1.6" fill="none"/>'
  };

  /* ---------- 输出 ---------- */
  const cache = Object.create(null);
  function url(id, size) {
    const small = (size || 48) <= 20;
    const key = id + (small ? '@16' : '');
    if (cache[key]) return cache[key];
    /* Microsoft Office 2010：of:<kind> 应用图标，off:<kind> 文件图标（共享办公引擎自绘 SVG） */
    const om = /^(of|off):(doc|sheet|slides)$/.exec(String(id));
    if (om) {
      const O = OSSim.office; if (!O || !O.iconUrl) return url('file', size);
      return (cache[key] = O[om[1] === 'of' ? 'iconUrl' : 'fileIconUrl'](om[2], 'office2010', small ? 16 : 48));
    }
    let svg;
    if (TRAY[id]) svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><g filter="drop-shadow(0 0 1px rgba(0,0,0,.6))">' + TRAY[id] + '</g></svg>';
    else {
      const d = D[id] || D.file;
      if (!d) return '';
      if (small && d.fn16) { const r = d.fn16(); svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><defs>' + GLS + (r.defs || '') + '</defs>' + r.body + '</svg>'; }
      else { const r = d.fn(); svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48"><defs>' + SH + GLS + (r.defs || '') + '</defs>' + r.body + '</svg>'; }
    }
    return (cache[key] = OSSim.u.svgUrl(svg));
  }
  const LNK = OSSim.u.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x=".5" y=".5" width="15" height="15" rx="1" fill="#fff" stroke="#8a9199"/><path d="M4 13Q4 6 10 6V3.5L14 7.5L10 11.5V9Q6.5 9 4 13Z" fill="#2f6fc0" stroke="#163f73" stroke-width=".6" stroke-linejoin="round"/></svg>');
  function icon(id, size, o) {
    size = size || 32; o = o || {};
    const img = '<img class="w7-ico" src="' + url(id, size) + '" width="' + size + '" height="' + size + '" draggable="false" alt="">';
    if (!o.lnk) return img;
    const a = Math.max(9, Math.round(size * 0.38));
    return '<span class="w7-icow" style="width:' + size + 'px;height:' + size + 'px">' + img + '<img class="w7-lnk" src="' + LNK + '" width="' + a + '" height="' + a + '" draggable="false" alt=""></span>';
  }
  icon.url = url;
  icon.hot = id => (D[id] && D[id].hot) || '#5aa9e8';
  Object.defineProperty(icon, 'ids', { get: () => Object.keys(D).concat(Object.keys(TRAY)) });
  icon.has = id => !!(D[id] || TRAY[id] || /^off?:(doc|sheet|slides)$/.test(id));
  NS.icon = icon;
})();
