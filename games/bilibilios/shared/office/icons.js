/* ===========================================================
   OSSim 共享办公 · 应用图标与文件图标（全部内联 SVG 自绘，不含任何厂商原版美术）
   OSSim.office.icon(app, style, size)      → SVG 字符串
   OSSim.office.fileIcon(app, style, size)  → 文件图标 SVG（.docx/.xlsx/.pptx）
   OSSim.office.iconUrl / fileIconUrl(app, style, size) → data:image/svg+xml URL
   app:   'doc' | 'sheet' | 'slides'（也认 word/excel/ppt/pages/numbers/keynote/writer/calc/impress）
   style: 'office2003' | 'office2010' | 'office2016' | 'office365' | 'iwork' | 'libre' | 'gdocs'
   size <= 20 时走简化版（16 格 viewBox），其余用 48 格 viewBox。
   每次调用生成独立的渐变/裁剪 id，同一页面里多次内联也不会互相串色。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  const O = OSSim.office = OSSim.office || {};

  /* ---------- 小工具 ---------- */
  let seq = 0;
  const uid = () => 'ofi' + (++seq).toString(36) + Math.random().toString(36).slice(2, 6);
  const ALIAS = { doc: 'doc', word: 'doc', pages: 'doc', writer: 'doc', docx: 'doc', document: 'doc',
    sheet: 'sheet', excel: 'sheet', numbers: 'sheet', calc: 'sheet', xlsx: 'sheet', spreadsheet: 'sheet',
    slides: 'slides', ppt: 'slides', powerpoint: 'slides', keynote: 'slides', impress: 'slides', pptx: 'slides', presentation: 'slides' };
  const normApp = a => ALIAS[String(a || '').toLowerCase()] || 'doc';
  const STYLES = ['office2003', 'office2010', 'office2016', 'office365', 'iwork', 'libre', 'gdocs'];
  const normStyle = s => STYLES.indexOf(s) >= 0 ? s : 'office2016';

  /* 线性渐变：stops = [[offset, color, opacity?], ...]，坐标为 0~1 比例 */
  function lg(id, x1, y1, x2, y2, stops) {
    return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' +
      stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('') +
      '</linearGradient>';
  }
  function rg(id, cx, cy, r, stops) {
    return '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' +
      stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('') +
      '</radialGradient>';
  }
  /* 字母路径（10×10 方格，粗无衬线），用路径画而不是文字，保证各平台字形一致 */
  const LP = {
    W: 'M0 0h2.1l1 6.3L4.2 0h1.6l1.1 6.3L7.9 0H10L8.1 10H6.2L5 3.9 3.8 10H1.9z',
    X: 'M0 0h2.5L5 3.6 7.5 0H10L6.3 5 10 10H7.5L5 6.4 2.5 10H0l3.7-5z',
    P: 'M1.2 0h4.6a3.25 3.25 0 0 1 0 6.5H3.7V10H1.2zM3.7 2.1v2.3h2a1.15 1.15 0 0 0 0-2.3z'
  };
  const LETTER = { doc: 'W', sheet: 'X', slides: 'P' };
  /* 在 (x,y) 画高 h 的字母；skew 为斜体角度 */
  function letter(app, x, y, h, fill, skew, extra) {
    const s = h / 10;
    return '<path fill-rule="evenodd" d="' + LP[LETTER[app]] + '" fill="' + fill + '" transform="translate(' + x + ' ' + y + ')' +
      (skew ? ' skewX(' + skew + ')' : '') + ' scale(' + s + ')"' + (extra || '') + '/>';
  }
  const wrap = (r, size) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="' + r.vb + '">' + r.body + '</svg>';
  /* 嵌套到别的 SVG 里用 */
  const nest = (r, x, y, w) => '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" viewBox="' + r.vb + '" overflow="visible">' + r.body + '</svg>';
  const svgUrl = svg => (OSSim.u && OSSim.u.svgUrl) ? OSSim.u.svgUrl(svg)
    : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/"/g, '%22');

  const D = O._iconDraw = O._iconDraw || {};   // style → (app, sm, id) → { vb, body }
  const F = O._fileDraw = O._fileDraw || {};   // style → (app, sm, id) → { vb, body }
  O._iconKit = { uid, lg, rg, letter, nest, wrap, LP, LETTER };

  /* ---------- Office 2003：立体斜方块 + 斜体字母，高光渐变 ---------- */
  const C03 = {
    doc:    { hi: '#9cc2ff', mid: '#3b6fd6', lo: '#14318f', edge: '#0b1f63' },
    sheet:  { hi: '#a8e59a', mid: '#3f9e3b', lo: '#1b5e1a', edge: '#0f3d10' },
    slides: { hi: '#ffc48a', mid: '#e8661f', lo: '#a3330a', edge: '#6e1f04' }
  };
  D.office2003 = function (app, sm, id) {
    const c = C03[app];
    const defs = '<defs>' + lg(id + 'f', 0, 0, 0.35, 1, [[0, c.hi], [0.45, c.mid], [1, c.lo]]) +
      lg(id + 'g', 0, 0, 0, 1, [[0, '#fff', 0.85], [1, '#fff', 0.05]]) +
      lg(id + 's', 0, 0, 1, 0, [[0, c.lo], [1, c.edge]]) + '</defs>';
    if (sm) {
      return { vb: '0 0 16 16', body: defs +
        '<path d="M2 3.2 13.6 2.2 14.6 13.4 2.6 14.6z" fill="' + c.edge + '"/>' +
        '<path d="M1.2 2.4 13 1.4 13.6 12.8 1.8 13.8z" fill="url(#' + id + 'f)" stroke="' + c.edge + '" stroke-width=".7" stroke-linejoin="round"/>' +
        '<path d="M1.6 2.8 12.6 1.9 12.8 6.2Q7 5.4 1.8 7.6z" fill="url(#' + id + 'g)" opacity=".7"/>' +
        letter(app, 3.2, 3.6, 8, c.edge, -8, ' opacity=".55" ') + letter(app, 2.8, 3.1, 8, '#fff', -8) };
    }
    return { vb: '0 0 48 48', body: defs +
      /* 底部投影 */
      '<ellipse cx="25" cy="44" rx="19" ry="2.6" fill="#000" opacity=".22"/>' +
      /* 厚度（右、下两个侧面） */
      '<path d="M41 5.5 44 8.5 45 41.5 41.6 39.2z" fill="url(#' + id + 's)"/>' +
      '<path d="M7 42 41.6 39.2 45 41.5 10 44.6z" fill="' + c.edge + '"/>' +
      /* 正面 */
      '<path d="M5 8.4 41 5.5 41.6 39.2 7 42z" fill="url(#' + id + 'f)" stroke="' + c.edge + '" stroke-width="1" stroke-linejoin="round"/>' +
      /* 内描边亮线 */
      '<path d="M6.3 9.5 39.8 6.8 40.4 38 8.2 40.7z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>' +
      /* 弧形高光 */
      '<path d="M6.3 9.5 39.8 6.8 40.1 20Q22 15.5 6.8 24z" fill="url(#' + id + 'g)" opacity=".75"/>' +
      /* 字母：阴影 + 本体 + 细描边 */
      letter(app, 13.4, 13.6, 21, c.edge, -9, ' opacity=".6"') +
      letter(app, 12.2, 12.2, 21, '#fff', -9, ' stroke="' + c.edge + '" stroke-width=".06"') +
      '<path d="M5 8.4 41 5.5" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>' };
  };

  /* ---------- Office 2010：纸张 + 光泽圆角字母块 ---------- */
  const C10 = {
    doc:    { base: '#2b5797', hi: '#6e9be0', lo: '#173a73', line: '#4a76bd' },
    sheet:  { base: '#1e7145', hi: '#5fbf85', lo: '#0f4a2a', line: '#3f9a63' },
    slides: { base: '#d24726', hi: '#f59a72', lo: '#962a10', line: '#e06a45' }
  };
  function page10(app, c, x, y, w, h, sm) {
    let s = '';
    if (app === 'doc') {
      const n = sm ? 4 : 7, step = (h - (sm ? 4 : 10)) / n;
      for (let i = 0; i < n; i++) {
        const lw = (i % 3 === 2) ? w * 0.45 : w - (sm ? 3 : 8);
        s += '<rect x="' + (x + (sm ? 1.5 : 4)) + '" y="' + (y + (sm ? 2 : 5.5) + i * step) + '" width="' + lw + '" height="' + (sm ? 0.9 : 1.6) + '" fill="' + c.line + '"/>';
      }
    } else if (app === 'sheet') {
      const cols = sm ? 2 : 3, rows = sm ? 4 : 6, gx = x + (sm ? 1.5 : 3.5), gy = y + (sm ? 2 : 4.5);
      const gw = w - (sm ? 3 : 7), gh = h - (sm ? 4 : 9), cw = gw / cols, ch = gh / rows;
      s += '<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + ch + '" fill="' + c.line + '" opacity=".35"/>';
      for (let i = 0; i <= cols; i++) s += '<rect x="' + (gx + i * cw - 0.3) + '" y="' + gy + '" width="' + (sm ? 0.6 : 0.8) + '" height="' + gh + '" fill="' + c.line + '"/>';
      for (let j = 0; j <= rows; j++) s += '<rect x="' + gx + '" y="' + (gy + j * ch - 0.3) + '" width="' + gw + '" height="' + (sm ? 0.6 : 0.8) + '" fill="' + c.line + '"/>';
    } else {
      const px = x + (sm ? 1.5 : 3.5), pw = w - (sm ? 3 : 7);
      s += '<rect x="' + px + '" y="' + (y + (sm ? 2 : 5)) + '" width="' + pw + '" height="' + (sm ? 1.2 : 2.4) + '" fill="' + c.line + '"/>';
      if (!sm) {
        const cx = x + w * 0.62, cy = y + h * 0.55, r = w * 0.27;
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + c.line + '" opacity=".45"/>' +
          '<path d="M' + cx + ' ' + cy + 'V' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + 'z" fill="' + c.base + '"/>';
      } else {
        s += '<rect x="' + (px + pw * 0.4) + '" y="' + (y + h * 0.45) + '" width="' + pw * 0.6 + '" height="' + h * 0.35 + '" fill="' + c.line + '"/>';
      }
    }
    return s;
  }
  D.office2010 = function (app, sm, id) {
    const c = C10[app];
    const defs = '<defs>' + lg(id + 'p', 0, 0, 1, 1, [[0, '#ffffff'], [1, '#dfe6ee']]) +
      lg(id + 't', 0, 0, 0, 1, [[0, c.hi], [0.5, c.base], [1, c.lo]]) +
      lg(id + 'g', 0, 0, 0, 1, [[0, '#fff', 0.75], [1, '#fff', 0.08]]) + '</defs>';
    if (sm) {
      return { vb: '0 0 16 16', body: defs +
        '<rect x="5.5" y="1" width="9.5" height="13.5" rx=".8" fill="url(#' + id + 'p)" stroke="' + c.lo + '" stroke-width=".6"/>' +
        page10(app, c, 9, 1, 6, 13.5, true) +
        '<rect x="1" y="4" width="10" height="10.5" rx="1.6" fill="url(#' + id + 't)" stroke="' + c.lo + '" stroke-width=".6"/>' +
        '<path d="M1.6 5.6a1.2 1.2 0 0 1 1.2-1.1h6.4a1.2 1.2 0 0 1 1.2 1.1v2.2Q6 7 1.6 8.6z" fill="url(#' + id + 'g)"/>' +
        letter(app, 2.6, 5.8, 6.8, '#fff') };
    }
    return { vb: '0 0 48 48', body: defs +
      '<rect x="16" y="3" width="29" height="40" rx="2" fill="#000" opacity=".18" transform="translate(1 1.5)"/>' +
      '<rect x="16" y="3" width="29" height="40" rx="2" fill="url(#' + id + 'p)" stroke="' + c.lo + '" stroke-opacity=".55" stroke-width="1"/>' +
      '<rect x="16.8" y="3.8" width="27.4" height="3" fill="' + c.base + '" opacity=".9"/>' +
      page10(app, c, 26, 6, 18, 35, false) +
      /* 字母块 */
      '<rect x="3" y="13" width="28" height="28" rx="3.6" fill="#000" opacity=".22" transform="translate(1 1.5)"/>' +
      '<rect x="3" y="13" width="28" height="28" rx="3.6" fill="url(#' + id + 't)" stroke="' + c.lo + '" stroke-width="1"/>' +
      '<rect x="4" y="14" width="26" height="26" rx="2.8" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>' +
      '<path d="M4 17a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v6Q17 20 4 27.5z" fill="url(#' + id + 'g)"/>' +
      letter(app, 9.3, 20.4, 16.5, c.lo, 0, ' opacity=".55"') +
      letter(app, 8.6, 19.4, 16.5, '#fff') };
  };

  /* ---------- Office 2013-2019 扁平：深色字母方块 + 右侧描边文档 ---------- */
  const C16 = {
    doc:    { base: '#2b579a', light: '#7fa2d6', pale: '#eef3fb' },
    sheet:  { base: '#217346', light: '#6fb08b', pale: '#edf6f0' },
    slides: { base: '#b7472a', light: '#e0907a', pale: '#fbefeb' }
  };
  function page16(app, c, x, y, w, h, sm) {
    const k = sm ? 0.36 : 1;
    let s = '';
    if (app === 'doc') {
      const n = sm ? 4 : 6, step = (h - 8 * k) / (n - 1);
      for (let i = 0; i < n; i++) s += '<rect x="' + x + '" y="' + (y + 4 * k + i * step - k) + '" width="' + (i === n - 1 ? w * 0.6 : w) + '" height="' + 2 * k + '" fill="' + c.base + '"/>';
    } else if (app === 'sheet') {
      const rows = sm ? 3 : 5, rh = h / rows, cw = w / 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++)
        s += '<rect x="' + (x + i * cw + 0.6 * k) + '" y="' + (y + j * rh + 0.6 * k) + '" width="' + (cw - 1.2 * k) + '" height="' + (rh - 1.2 * k) + '" fill="' + (j === 0 ? c.base : c.light) + '"/>';
    } else {
      const cx = x + w * 0.52, cy = y + h * 0.42, r = Math.min(w, h) * 0.42;
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c.base + '" stroke-width="' + 2.2 * k + '"/>' +
        '<path d="M' + cx + ' ' + cy + 'V' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + 'z" fill="' + c.base + '"/>' +
        '<rect x="' + x + '" y="' + (y + h - 2 * k) + '" width="' + w + '" height="' + 2 * k + '" fill="' + c.base + '"/>';
    }
    return s;
  }
  D.office2016 = function (app, sm, id) {
    const c = C16[app];
    if (sm) {
      return { vb: '0 0 16 16', body:
        '<rect x="5.6" y="1.6" width="9.6" height="12.8" fill="' + c.pale + '" stroke="' + c.base + '" stroke-width="1.2"/>' +
        page16(app, c, 10, 3.4, 3.8, 9.2, true) +
        '<rect x=".8" y="3.6" width="9.4" height="9.4" fill="' + c.base + '"/>' +
        letter(app, 2.1, 4.9, 6.8, '#fff') };
    }
    return { vb: '0 0 48 48', body:
      '<rect x="15" y="4" width="30" height="40" fill="' + c.pale + '" stroke="' + c.base + '" stroke-width="2.4"/>' +
      page16(app, c, 30, 10, 11, 28, false) +
      '<rect x="3" y="10" width="26" height="28" fill="' + c.base + '"/>' +
      letter(app, 7.5, 15.8, 16.5, '#fff') };
  };

  /* ---------- Microsoft 365（Fluent）：斜叠彩片 + 深色字母块 ---------- */
  const C365 = {
    doc:    { tile: ['#2368c4', '#1a5dbe', '#1146ac'], bands: ['#41a5ee', '#2b7cd3', '#185abd', '#103f91'] },
    sheet:  { tile: ['#18884f', '#117e43', '#0b6631'], grid: ['#21a366', '#33c481', '#107c41', '#21a366', '#185c37', '#107c41'] },
    slides: { tile: ['#ca4c28', '#c5401e', '#b62f14'], pie: ['#ff8f6b', '#ed6c47', '#d35230'] }
  };
  function back365(app, c, id, sm) {
    /* 背景片：48 格坐标 x 13..44, y 5..43 */
    const clip = '<clipPath id="' + id + 'c"><rect x="13" y="5" width="31" height="38" rx="' + (sm ? 4.5 : 3.5) + '"/></clipPath>';
    if (app === 'doc') {
      const h = 38 / 4;
      return clip + '<g clip-path="url(#' + id + 'c)">' +
        c.bands.map((b, i) => '<rect x="13" y="' + (5 + i * h) + '" width="31" height="' + (h + 0.2) + '" fill="' + b + '"/>').join('') + '</g>';
    }
    if (app === 'sheet') {
      const h = 38 / 3;
      return clip + '<g clip-path="url(#' + id + 'c)">' +
        c.grid.map((g, i) => '<rect x="' + (i % 2 ? 28.5 : 13) + '" y="' + (5 + Math.floor(i / 2) * h) + '" width="15.7" height="' + (h + 0.2) + '" fill="' + g + '"/>').join('') + '</g>';
    }
    const cx = 27, cy = 24, r = 19;
    return '<path d="M' + cx + ' ' + cy + 'V' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + 'z" fill="' + c.pie[0] + '"/>' +
      '<path d="M' + cx + ' ' + cy + 'H' + (cx + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy + r) + 'z" fill="' + c.pie[1] + '"/>' +
      '<path d="M' + cx + ' ' + cy + 'V' + (cy + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy - r) + 'z" fill="' + c.pie[2] + '"/>';
  }
  D.office365 = function (app, sm, id) {
    const c = C365[app];
    const defs = '<defs>' + lg(id + 't', 0.17, 0.1, 0.83, 0.9, [[0, c.tile[0]], [0.5, c.tile[1]], [1, c.tile[2]]]) +
      (sm ? '' : '<filter id="' + id + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>') + '</defs>';
    /* 简化版也用 48 格坐标，只是字母块更大、去掉阴影 */
    const tile = sm
      ? '<rect x="2" y="11" width="27" height="27" rx="3.5" fill="url(#' + id + 't)"/>' + letter(app, 6.3, 15.6, 18, '#fff')
      : '<rect x="3.5" y="15.5" width="24" height="24" rx="2.6" fill="#000" opacity=".2" filter="url(#' + id + 'b)"/>' +
        '<rect x="3" y="13" width="24" height="24" rx="2.6" fill="url(#' + id + 't)"/>' + letter(app, 7.3, 17.8, 14.4, '#fff');
    return { vb: '0 0 48 48', body: defs + back365(app, c, id, sm) + tile };
  };

  /* ---------- iWork：macOS / iOS 圆角方块（squircle） ---------- */
  /* 连续曲率圆角矩形（近似超椭圆） */
  function squircle(x, y, w) {
    const k = w * 0.06, r = w * 0.28, e = x + w, b = y + w;
    return 'M' + (x + r) + ' ' + y + 'H' + (e - r) + 'C' + (e - k) + ' ' + y + ' ' + e + ' ' + (y + k) + ' ' + e + ' ' + (y + r) +
      'V' + (b - r) + 'C' + e + ' ' + (b - k) + ' ' + (e - k) + ' ' + b + ' ' + (e - r) + ' ' + b +
      'H' + (x + r) + 'C' + (x + k) + ' ' + b + ' ' + x + ' ' + (b - k) + ' ' + x + ' ' + (b - r) +
      'V' + (y + r) + 'C' + x + ' ' + (y + k) + ' ' + (x + k) + ' ' + y + ' ' + (x + r) + ' ' + y + 'z';
  }
  O._iconKit.squircle = squircle;
  const CIW = {
    doc:    ['#ffc04d', '#ff9500', '#e8740c'],
    sheet:  ['#6fdc6f', '#30b94b', '#1a8f35'],
    slides: ['#5ac8ff', '#1a8cff', '#0a5fd0']
  };
  function iworkGlyph(app, id, sm) {
    if (app === 'doc') {   /* Pages：倾斜白纸 + 钢笔尖 */
      return '<g transform="rotate(-8 24 24)"><rect x="11" y="9" width="21" height="27" rx="1.2" fill="#fff"/>' +
        (sm ? '' : [14, 18, 22, 26].map((yy, i) => '<rect x="14" y="' + yy + '" width="' + (i === 3 ? 8 : 15) + '" height="1.4" rx=".7" fill="#f2b45c"/>').join('')) + '</g>' +
        '<g transform="translate(31 28) rotate(40)">' +
        '<path d="M0-14C5-14 7.2-7 6.2-1L0 13-6.2-1C-7.2-7-5-14 0-14z" fill="url(#' + id + 'n)" stroke="#b85a00" stroke-width=".6"/>' +
        '<path d="M0 13V0" stroke="#b85a00" stroke-width="' + (sm ? 1.4 : 1) + '"/><circle cy="-1" r="' + (sm ? 2 : 1.7) + '" fill="#b85a00"/>' +
        '<rect x="-6.6" y="-19" width="13.2" height="5.4" rx="1.6" fill="#4a4a4a"/></g>';
    }
    if (app === 'sheet') { /* Numbers：白色柱状图 */
      const bars = [[11, 26], [19.5, 18], [28, 12], [36, 21]];
      return bars.map((b, i) => '<rect x="' + b[0] + '" y="' + b[1] + '" width="6.6" height="' + (37 - b[1]) + '" rx="1.4" fill="' + (i === 2 ? '#fff' : 'rgba(255,255,255,.88)') + '"/>').join('') +
        '<rect x="9" y="37" width="30" height="1.8" rx=".9" fill="#fff"/>';
    }
    /* Keynote：讲台（斜面台板 + 立柱 + 底座 + 话筒） */
    return '<path d="M10.5 16.5H37.5L34.5 22H13.5z" fill="url(#' + id + 'n)"/>' +
      '<rect x="13.5" y="22" width="21" height="1.8" fill="#9cc6ff"/>' +
      '<path d="M19 23.8H29L28 35H20z" fill="#fff"/>' +
      '<path d="M19 23.8H29L28.9 25.3H19.1z" fill="#bcd9ff"/>' +
      '<path d="M13.5 35H34.5V38.6A1 1 0 0 1 33.5 39.6H14.5A1 1 0 0 1 13.5 38.6z" fill="#eaf4ff"/>' +
      (sm ? '' : '<path d="M21 16.5 25.5 10" stroke="#eaf4ff" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="26" cy="9.2" rx="1.8" ry="1.5" fill="#eaf4ff"/>');
  }
  D.iwork = function (app, sm, id) {
    const c = CIW[app];
    const defs = '<defs>' + lg(id + 'f', 0, 0, 0, 1, [[0, c[0]], [0.55, c[1]], [1, c[2]]]) +
      lg(id + 'n', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e4e4e4']]) +
      lg(id + 'h', 0, 0, 0, 1, [[0, '#fff', 0.35], [0.5, '#fff', 0]]) + '</defs>';
    const x = sm ? 2 : 4, w = sm ? 44 : 40;
    return { vb: '0 0 48 48', body: defs +
      (sm ? '' : '<path d="' + squircle(x, x + 1.4, w) + '" fill="#000" opacity=".22"/>') +
      '<path d="' + squircle(x, x, w) + '" fill="url(#' + id + 'f)"/>' +
      '<path d="' + squircle(x, x, w) + '" fill="url(#' + id + 'h)"/>' +
      (sm ? '' : '<path d="' + squircle(x + 0.4, x + 0.4, w - 0.8) + '" fill="none" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>') +
      iworkGlyph(app, id, sm) };
  };

  /* ---------- LibreOffice：折角白纸，下半截彩色 + 白色符号 ---------- */
  const CLO = {
    doc:    { a: '#3d8be8', b: '#1a5fc4', d: '#0e3f8c' },
    sheet:  { a: '#3fc35c', b: '#1f9a3c', d: '#106b25' },
    slides: { a: '#f2753f', b: '#d5491b', d: '#9a2e0a' }
  };
  const LO_PAGE = 'M9 3H31L40 12V45H9z';
  function libreGlyph(app, sm) {
    const sw = sm ? 2.6 : 1.8;
    if (app === 'doc') {
      return [27, 31.5, 36, 40.5].map((yy, i) => (sm && i % 2) ? '' :
        '<rect x="14" y="' + (sm ? yy + 0.5 : yy) + '" width="' + (i === 3 ? 12 : 21) + '" height="' + sw + '" rx="' + sw / 2 + '" fill="#fff"/>').join('');
    }
    if (app === 'sheet') {
      return '<rect x="13.5" y="26" width="22" height="16" fill="none" stroke="#fff" stroke-width="' + sw + '"/>' +
        '<path d="M21 26V42M28.5 26V42' + (sm ? 'M13.5 34H35.5' : 'M13.5 31.3H35.5M13.5 36.6H35.5') + '" stroke="#fff" stroke-width="' + sw * 0.8 + '"/>' +
        '<rect x="13.5" y="26" width="22" height="5.3" fill="#fff" opacity=".45"/>';
    }
    return '<rect x="13.5" y="26" width="22" height="15" rx="1" fill="none" stroke="#fff" stroke-width="' + sw + '"/>' +
      '<rect x="17" y="33" width="3.4" height="5.5" fill="#fff"/><rect x="22.6" y="30" width="3.4" height="8.5" fill="#fff"/><rect x="28.2" y="31.5" width="3.4" height="7" fill="#fff"/>';
  }
  function libreBody(app, sm, id, lines) {
    const c = CLO[app];
    return '<defs>' + lg(id + 'f', 0, 0, 0, 1, [[0, c.a], [1, c.b]]) + lg(id + 'w', 0, 0, 1, 1, [[0, '#ffffff'], [1, '#e9eaec']]) +
      '<clipPath id="' + id + 'k"><path d="' + LO_PAGE + '"/></clipPath></defs>' +
      (sm ? '' : '<path d="' + LO_PAGE + '" fill="#000" opacity=".18" transform="translate(1 1.2)"/>') +
      '<path d="' + LO_PAGE + '" fill="url(#' + id + 'w)"/>' +
      '<g clip-path="url(#' + id + 'k)"><rect x="9" y="22" width="31" height="23" fill="url(#' + id + 'f)"/>' +
      '<rect x="9" y="' + (sm ? 43 : 43.8) + '" width="31" height="2" fill="' + c.d + '" opacity=".6"/></g>' +
      (lines && !sm ? [8, 12, 16].map((yy, i) => '<rect x="13" y="' + yy + '" width="' + (i === 0 ? 13 : i === 1 ? 20 : 16) + '" height="1.4" fill="#b7bcc4"/>').join('') : '') +
      '<path d="' + LO_PAGE + '" fill="none" stroke="' + (sm ? c.d : '#8b9099') + '" stroke-width="' + (sm ? 1.6 : 1) + '" stroke-linejoin="round"/>' +
      '<path d="M31 3V12H40z" fill="' + c.a + '" stroke="' + c.d + '" stroke-width="' + (sm ? 1.4 : 0.8) + '" stroke-linejoin="round"/>' +
      libreGlyph(app, sm);
  }
  D.libre = (app, sm, id) => ({ vb: '0 0 48 48', body: libreBody(app, sm, id, false) });

  /* ---------- Google 文档 / 表格 / 幻灯片：彩色折角纸 + 白色符号 ---------- */
  const CGD = {
    doc:    { f: '#4285f4', fold: '#a1c2fa', sh: '#1a4fa8' },
    sheet:  { f: '#0f9d58', fold: '#87ceac', sh: '#0a5f35' },
    slides: { f: '#f4b400', fold: '#fadc7f', sh: '#a87900' }
  };
  const GD_PAGE = 'M12.5 3H29.5L38 11.5V42.5A2.5 2.5 0 0 1 35.5 45H12.5A2.5 2.5 0 0 1 10 42.5V5.5A2.5 2.5 0 0 1 12.5 3z';
  /* 符号坐标按像素对齐：简化版对齐 16px（每像素 3 格），标准版对齐 24/48px（每像素 2/1 格） */
  function gdocsGlyph(app, sm) {
    const t = sm ? 3 : 2;
    if (app === 'doc') {
      return (sm ? [[15, 24, 18], [15, 30, 18], [15, 36, 9]] : [[16, 22, 16], [16, 26, 16], [16, 30, 16], [16, 34, 10]]).map(r =>
        '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + t + '" fill="#fff"/>').join('');
    }
    if (app === 'sheet') {   /* 2×2 表格：外框 + 十字 */
      const x = sm ? 15 : 16, y = sm ? 21 : 22, c = 6, w = 3 * t + 2 * c;
      const cell = (i, j) => 'M' + (x + t + i * (c + t)) + ' ' + (y + t + j * (c + t)) + 'h' + c + 'v' + c + 'h-' + c + 'z';
      return '<path fill="#fff" fill-rule="evenodd" d="M' + x + ' ' + y + 'h' + w + 'v' + w + 'h-' + w + 'z' + cell(0, 0) + cell(1, 0) + cell(0, 1) + cell(1, 1) + '"/>';
    }
    const x = sm ? 15 : 14, y = sm ? 24 : 22, w = sm ? 18 : 20, h = sm ? 12 : 14;
    return '<path fill="#fff" fill-rule="evenodd" d="M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'zM' + (x + t) + ' ' + (y + t) + 'v' + (h - 2 * t) + 'h' + (w - 2 * t) + 'v-' + (h - 2 * t) + 'z"/>';
  }
  function gdocsBody(app, sm, id) {
    const c = CGD[app];
    return '<defs><clipPath id="' + id + 'k"><path d="' + GD_PAGE + '"/></clipPath></defs>' +
      '<path d="' + GD_PAGE + '" fill="' + c.f + '"/>' +
      '<path d="M29.5 11.5 38 20V11.5z" fill="' + c.sh + '" opacity=".35" clip-path="url(#' + id + 'k)"/>' +
      '<path d="M29.5 3V9A2.5 2.5 0 0 0 32 11.5H38z" fill="' + c.fold + '"/>' +
      gdocsGlyph(app, sm);
  }
  D.gdocs = (app, sm, id) => ({ vb: '0 0 48 48', body: gdocsBody(app, sm, id) });

  /* ---------- 文件图标 ---------- */
  /* Windows 系列：白纸 + 折角 + 左下角应用小标 */
  const WIN_PAGE = 'M13 2H32L41 11V46H13z';
  function winFile(style) {
    return function (app, sm, id, size) {
      const badge = D[style](app, true, id + 'i');
      const big = D[style](app, false, id + 'i');
      const flat = style === 'office2016' || style === 'office365';
      const defs = '<defs>' + lg(id + 'p', 0, 0, 1, 1, flat ? [[0, '#ffffff'], [1, '#ffffff']] : [[0, '#ffffff'], [1, '#e4e7ec']]) + '</defs>';
      const lines = sm ? '' : [17, 21, 25, 29, 33, 37].map((yy, i) => '<rect x="' + (i < 3 ? 18 : 27) + '" y="' + yy + '" width="' + (i < 3 ? 18 : 9) + '" height="1.3" fill="#c9ccd1"/>').join('');
      return { vb: '0 0 48 48', body: defs +
        (flat || sm ? '' : '<path d="' + WIN_PAGE + '" fill="#000" opacity=".15" transform="translate(1 1)"/>') +
        '<path d="' + WIN_PAGE + '" fill="url(#' + id + 'p)" stroke="' + (flat ? '#a6a6a6' : '#7d8590') + '" stroke-width="' + (sm ? 2 : 1) + '" stroke-linejoin="round"/>' +
        '<path d="M32 2V11H41" fill="' + (flat ? '#fff' : '#eef0f3') + '" stroke="' + (flat ? '#a6a6a6' : '#7d8590') + '" stroke-width="' + (sm ? 2 : 1) + '" stroke-linejoin="round"/>' +
        lines + (sm ? nest(badge, 0, 17, 31) : size <= 40 ? nest(badge, 1, 20, 27) : nest(big, 1, 22, 25)) };
    };
  }
  ['office2003', 'office2010', 'office2016', 'office365'].forEach(s => { F[s] = winFile(s); });

  /* Mac：白纸（右上折角）+ 中间应用图标 */
  F.iwork = function (app, sm, id) {
    const ic = D.iwork(app, sm, id + 'i');
    const pg = 'M9 2H31L40 11V46H9z';
    return { vb: '0 0 48 48', body:
      (sm ? '' : '<path d="' + pg + '" fill="#000" opacity=".2" transform="translate(0 .8)"/>') +
      '<path d="' + pg + '" fill="#fff" stroke="#c4c4c4" stroke-width="' + (sm ? 1.6 : 0.8) + '" stroke-linejoin="round"/>' +
      '<path d="M31 2V9.5A1.5 1.5 0 0 0 32.5 11H40" fill="#ececec" stroke="#c4c4c4" stroke-width="' + (sm ? 1.6 : 0.8) + '" stroke-linejoin="round"/>' +
      (sm ? nest(ic, 8, 15, 32) : nest(ic, 11.5, 17, 26)) };
  };
  F.libre = (app, sm, id) => ({ vb: '0 0 48 48', body: libreBody(app, sm, id, true) });
  F.gdocs = (app, sm, id) => ({ vb: '0 0 48 48', body: gdocsBody(app, sm, id) });

  /* ---------- 对外 API ---------- */
  O.icon = function (app, style, size) {
    size = +size || 32;
    return wrap(D[normStyle(style)](normApp(app), size <= 20, uid(), size), size);
  };
  O.fileIcon = function (app, style, size) {
    size = +size || 32;
    return wrap(F[normStyle(style)](normApp(app), size <= 20, uid(), size), size);
  };
  O.iconUrl = (app, style, size) => svgUrl(O.icon(app, style, size));
  O.fileIconUrl = (app, style, size) => svgUrl(O.fileIcon(app, style, size));
  O.iconStyles = STYLES.slice();
})();
