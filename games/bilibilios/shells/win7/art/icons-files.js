/* ===========================================================
   Win7 · 图标：文件类型（白纸折角 + 类型标记；16 号专用小画稿）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7, K = NS.iconKit;
  const { lg, shadow, page, PDEF, lines, WFDEF, windowFrame } = K;

  const P48 = (inner, defs) => ({ defs: PDEF + (defs || ''), body: shadow(24, 44.6, 13.5, 1.8) + page(9.5, 3.5, 29, 41, { fold: 8 }) + (inner || '') });
  const P16DEF = lg('p6', 0, 0, 1, 1, [[0, '#ffffff'], [1, '#e3e8ed']], true);
  const P16 = (inner, defs) => ({ defs: P16DEF + (defs || ''), body: '<path d="M2.5 0.5H10L13.5 4V15.5H2.5Z" fill="url(#p6)" stroke="#8b939c"/><path d="M10 0.5V4H13.5" fill="#dfe4e9" stroke="#8b939c" stroke-linejoin="round"/>' + (inner || '') });
  const L16 = (n, col) => { let s = ''; for (let i = 0; i < n; i++) s += '<rect x="4.5" y="' + (5.5 + i * 2) + '" width="' + (i % 3 === 2 ? 4.5 : 7) + '" height="1" fill="' + (col || '#a3adb8') + '"/>'; return s; };

  K.def('file', '#c9ced4', () => P48(), () => P16());
  K.def('file-txt', '#c9ced4', () => P48(lines(13.5, 15, 21, 9, 3, '#aab4be')), () => P16(L16(5)));
  K.def('file-doc', '#2f6fc0', () => P48('<rect x="10" y="4" width="20.5" height="7.5" fill="#2f6fc0"/><path d="M10 11.5H30.5" stroke="#1d4f8a"/>' + lines(13.5, 16, 21, 8, 3, '#7d97b6')),
    () => P16('<rect x="3" y="1" width="7" height="2.5" fill="#2f6fc0"/>' + L16(4, '#7d97b6')));
  const gear = (cx, cy, r) => '<g transform="translate(' + cx + ' ' + cy + ')"><circle r="' + r + '" fill="#9aa3ad" stroke="#5d6670" stroke-width=".8"/>' + Array.from({ length: 8 }, (_, i) => '<rect x="' + (-r * 0.22) + '" y="' + (-r * 1.38) + '" width="' + (r * 0.44) + '" height="' + (r * 0.55) + '" fill="#9aa3ad" stroke="#5d6670" stroke-width=".5" transform="rotate(' + i * 45 + ')"/>').join('') + '<circle r="' + (r * 0.4) + '" fill="#fff" stroke="#5d6670" stroke-width=".6"/></g>';
  K.def('file-ini', '#c9ced4', () => P48(lines(13.5, 15, 21, 4, 3, '#aab4be') + gear(26, 34, 6)), () => P16(L16(2) + gear(9, 11, 2.6)));
  const SKY = lg('sk', 0, 0, 0, 1, [[0, '#3c98ea'], [1, '#bfe6ff']], true) + lg('hl', 0, 0, 0, 1, [[0, '#86d24a'], [1, '#2f8a1c']], true);
  K.def('file-img', '#5aa9e8', () => P48('<rect x="12.5" y="13.5" width="23" height="20" fill="#fff" stroke="#7d8b99" stroke-width=".7"/><rect x="14" y="15" width="20" height="17" fill="url(#sk)"/><path d="M14 32V26Q19.5 20 25 25Q29.5 21 34 25.5V32Z" fill="url(#hl)"/><circle cx="29.5" cy="19.5" r="2.2" fill="#fff6b0"/>', SKY),
    () => P16('<rect x="4" y="5" width="8" height="7" fill="url(#sk)" stroke="#7d8b99" stroke-width=".6"/><path d="M4 12V9.5L6.5 7.5L8.5 9L12 7V12Z" fill="url(#hl)"/>', SKY));
  const note = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#2463b8" stroke="#123c74" stroke-width=".6"><path d="M2 2V14a3.4 2.6 0 1 1 -1.8 -2.4V3.6Z"/><path d="M2 2L12 0V11.5a3.4 2.6 0 1 1 -1.8 -2.4V3L3.8 4.3Z"/></g>';
  K.def('file-audio', '#3a8be0', () => P48(note(18, 15, 1.15) + wmpBadge(30, 36, 6)), () => P16('<path d="M6 5V11a1.6 1.2 0 1 1-.9-1.1V5.6L11 4.5V10a1.6 1.2 0 1 1-.9-1.1V5.6Z" fill="#2463b8"/>'));
  function wmpBadge(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#f28a1e" stroke="#9b4a08" stroke-width=".5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.74) + '" fill="#1e7fd6"/><path d="M' + (cx - r * 0.25) + ' ' + (cy - r * 0.42) + 'L' + (cx + r * 0.45) + ' ' + cy + 'L' + (cx - r * 0.25) + ' ' + (cy + r * 0.42) + 'Z" fill="#fff"/>';
  }
  K.def('file-video', '#3a8be0', () => P48('<rect x="12.5" y="14" width="23" height="18" fill="#22262c"/>' + [0, 1, 2, 3, 4].map(i => '<rect x="' + (13.6 + i * 4.4) + '" y="15" width="2.3" height="1.7" fill="#dfe3e8"/><rect x="' + (13.6 + i * 4.4) + '" y="29.3" width="2.3" height="1.7" fill="#dfe3e8"/>').join('') + '<rect x="13.5" y="17.6" width="21" height="10.8" fill="#58a6e8"/><path d="M21 19L28.5 23L21 27Z" fill="#fff"/>'),
    () => P16('<rect x="4" y="5" width="8" height="7" fill="#22262c"/><rect x="4.5" y="6.5" width="7" height="4" fill="#58a6e8"/><path d="M7 7.2L9.6 8.5L7 9.8Z" fill="#fff"/>'));
  const IEDEF = lg('ie', 0, 0, 0, 1, [[0, '#8ee2ff'], [0.4, '#2ba3ee'], [1, '#0a50b0']], true) + lg('ring', 0, 0, 1, 1, [[0, '#ffe680'], [0.5, '#f5b51e'], [1, '#d4800a']], true);
  K.def('file-html', '#3a8be0', () => P48(lines(13.5, 13, 21, 3, 3, '#aab4be') + '<path d="M30.5 35.5A7.2 7.2 0 1 1 31.8 29.8H19.3" stroke="url(#ie)" stroke-width="3.8" fill="none"/><path d="M15 38Q22 33 34 25" stroke="url(#ring)" stroke-width="1.6" fill="none"/>', IEDEF),
    () => P16('<path d="M10.6 11.4A2.9 2.9 0 1 1 11 9.1H6.2" stroke="url(#ie)" stroke-width="1.6" fill="none"/>', IEDEF));
  K.def('file-exe', '#5f9ad8', () => ({ defs: WFDEF, body: shadow(24, 42, 18, 2) + windowFrame(5, 8, 38, 30, { fill: '#eef3f8' }) }),
    () => ({ defs: WFDEF, body: '<rect x=".5" y="2.5" width="15" height="11" rx="1" fill="url(#wf)" stroke="#2d5888"/><rect x="1.5" y="5.5" width="13" height="7" fill="#eef3f8" stroke="#5c7a9c" stroke-width=".6"/>' }));
  /* 压缩文件夹：合上的金黄文件夹 + 拉链 */
  K.def('file-zip', '#e8c060', () => {
    const f = K.get('folder').fn();
    const zip = '<rect x="21.4" y="19.5" width="5.2" height="21.5" fill="#5b636c"/>' + Array.from({ length: 7 }, (_, i) => '<rect x="' + (i % 2 ? 23.9 : 21.7) + '" y="' + (20.2 + i * 2.8) + '" width="2.4" height="1.5" fill="#dfe3e8"/>').join('') + '<rect x="21.2" y="36.5" width="5.6" height="4.5" rx="1.2" fill="#c8ced4" stroke="#4a5058" stroke-width=".6"/>';
    return { defs: f.defs, body: f.body + zip };
  }, () => { const f = K.get('folder-empty').fn16(); return { defs: f.defs, body: f.body + '<rect x="7" y="6.5" width="2" height="8" fill="#5b636c"/><path d="M7.5 7.5h1M7.5 9.5h1M7.5 11.5h1" stroke="#e0e4e8" stroke-width=".7"/>' }; });
  K.def('file-vm', '#4aa3ef', () => P48('<rect x="13" y="16" width="22" height="16" rx="1" fill="#22262c" stroke="#0b0d10" stroke-width=".6"/><rect x="14.5" y="17.5" width="19" height="11" fill="#2d9cf0"/>' + K.flagMini(20.5, 19, 7) + '<rect x="21.5" y="32" width="5" height="2.5" fill="#555"/><rect x="18" y="34.5" width="12" height="1.5" fill="#444"/>', K.MDEF),
    () => P16('<rect x="4" y="5" width="8" height="6" fill="#22262c"/><rect x="4.7" y="5.7" width="6.6" height="4" fill="#2d9cf0"/><rect x="7" y="11" width="2" height="1.5" fill="#555"/>'));
  NS.wmpBadge = wmpBadge;
})();
