/* ===========================================================
   Win7 · 图标：应用程序（资源管理器、记事本、画图、计算器、IE、Media Player 等）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7, K = NS.iconKit;
  const { lg, rg, shadow, gloss, lines, monitor, MDEF, flagMini, windowFrame, WFDEF, page, PDEF } = K;
  const B = true;

  /* 资源管理器：蓝灰托架里的两只文件夹 */
  K.def('explorer', '#e8c060', () => {
    const f = K.get('folder').fn();
    return { defs: f.defs + lg('xb', 0, 0, 0, 1, [[0, '#e6eef7'], [1, '#93acc7']], B) + lg('xf', 0, 0, 0, 1, [[0, '#fff', 0.9], [1, '#cfdeee', 0.85]], B),
      body: '<path d="M8 4.5H40Q41.5 4.5 41.5 6V22H6.5V6Q6.5 4.5 8 4.5Z" fill="url(#xb)" stroke="#5f7f9f" stroke-width=".85"/><g transform="translate(5 -4) scale(.82)">' + f.body.replace(/<ellipse[^>]*url\(#sh\)[^>]*\/>/, '') + '</g>' + f.body };
  }, () => ({ defs: lg('xb6', 0, 0, 0, 1, [[0, '#e6eef7'], [1, '#93acc7']], B) + K.get('folder').fn16().defs, body: '<rect x="2.5" y="0.5" width="12" height="7" rx=".8" fill="url(#xb6)" stroke="#5f7f9f"/>' + K.get('folder').fn16().body }));

  /* 记事本：蓝色封皮 + 线圈 + 蓝线白纸 */
  K.def('notepad', '#4f8fd4', () => ({ defs: lg('nc', 0, 0, 0, 1, [[0, '#9ccff7'], [1, '#2c6fc0']], B) + lg('np', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e6edf4']], B),
    body: shadow(24, 44.6, 15, 2) + '<g transform="rotate(-2 24 25)"><rect x="9.5" y="7.5" width="29" height="36" rx="1" fill="url(#np)" stroke="#7d8d9e" stroke-width=".85"/>' + lines(12.5, 18, 23, 8, 3, '#8fb8e6') +
      '<rect x="9.5" y="7.5" width="29" height="7.5" rx="1" fill="url(#nc)" stroke="#1d589c" stroke-width=".85"/><rect x="10.5" y="8.3" width="27" height="2" fill="#fff" opacity=".35"/>' +
      Array.from({ length: 7 }, (_, i) => '<rect x="' + (12 + i * 3.8) + '" y="4" width="2" height="7" rx="1" fill="#e2e6ea" stroke="#5b636c" stroke-width=".55"/>').join('') + '</g>' }),
    () => ({ defs: lg('nc6', 0, 0, 0, 1, [[0, '#9ccff7'], [1, '#2c6fc0']], B), body: '<rect x="2.5" y="2.5" width="11" height="13" fill="#fff" stroke="#7d8d9e"/><rect x="2.5" y="2.5" width="11" height="3" fill="url(#nc6)" stroke="#1d589c"/><path d="M4.5 8h7M4.5 10h7M4.5 12h5" stroke="#8fb8e6"/><path d="M4.5 1v3M7 1v3M9.5 1v3M12 1v3" stroke="#5b636c" stroke-width=".9"/>' }));

  /* 画图：奶油色调色板 + 颜料 + 画笔 */
  K.def('paint', '#e9a23b', () => ({ defs: lg('pl', 0, 0, 0, 1, [[0, '#fffaf0'], [1, '#e6d2a8']], B) + lg('brw', 0, 0, 1, 1, [[0, '#e0a25a'], [1, '#8a5520']], B),
    body: shadow(24, 44, 20, 2.5) + '<path d="M24 7C37.5 7 45.5 14.5 44.5 23.5C43.8 29.5 38.6 30 35.5 29C31.6 27.8 29.4 30.8 31.2 34.8C33.4 40 28.2 43.2 22 42.2C9.5 41 2.5 33.8 3.5 23.5C4.5 13.5 12.5 7 24 7Z" fill="url(#pl)" stroke="#a3845a" stroke-width=".85"/>' +
      '<ellipse cx="34.5" cy="20.5" rx="3" ry="2.3" fill="#fff" stroke="#b99d70" stroke-width=".6"/>' +
      [[13.5, 17.5, '#e2352a'], [22, 13, '#f6c21c'], [11, 26.5, '#2a7fe0'], [17.5, 34, '#3fa83a'], [25, 22.5, '#9b3fc6']].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="3.5" fill="' + c[2] + '"/><circle cx="' + (c[0] - 1) + '" cy="' + (c[1] - 1.1) + '" r="1.1" fill="#fff" opacity=".6"/>').join('') +
      '<path d="M29.5 46L42.7 18.6Q43.6 16.8 45.2 17.6Q46.7 18.5 45.8 20.2L32.6 46.6Z" fill="url(#brw)" stroke="#5a3510" stroke-width=".6"/><path d="M42.4 18.3L44.8 12.6Q45.8 10.6 47 12.1L46.4 18.6Z" fill="#c9ced4" stroke="#555" stroke-width=".5"/><path d="M45 11.5L46.6 7Q47.4 6 47.6 7.6L47 12.6Z" fill="#2a7fe0"/>' }),
    () => ({ body: '<path d="M8 2C13 2 15.5 4.5 15 7.6C14.6 9.8 12.6 9.6 11.6 9.4C10.2 9.1 9.6 10.4 10.2 11.6C11 13.6 9.2 14.6 7.2 14.4C2.8 14 0.8 11.6 1 8C1.3 4.5 4 2 8 2Z" fill="#f6e7c4" stroke="#a3845a"/><circle cx="4.5" cy="6" r="1.4" fill="#e2352a"/><circle cx="7.8" cy="4.5" r="1.3" fill="#f6c21c"/><circle cx="4" cy="9.5" r="1.3" fill="#2a7fe0"/><circle cx="6.5" cy="12" r="1.2" fill="#3fa83a"/>' }));

  /* 计算器 */
  K.def('calc', '#7d8a99', () => ({ defs: lg('cb', 0, 0, 0, 1, [[0, '#eef1f4'], [0.5, '#bec6ce'], [1, '#8a95a1']], B) + lg('cl', 0, 0, 0, 1, [[0, '#e3eedc'], [1, '#b6caa9']], B) + lg('ck', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#c8cfd6']], B) + lg('ce', 0, 0, 0, 1, [[0, '#9fd0ff'], [1, '#2a6fc8']], B),
    body: shadow(24, 45, 16, 2) + '<rect x="8.5" y="3.5" width="31" height="41" rx="3" fill="url(#cb)" stroke="#525c66" stroke-width=".85"/><rect x="9.5" y="4.5" width="29" height="2" rx="1" fill="#fff" opacity=".6"/>' +
      '<rect x="11.5" y="7.5" width="25" height="9" rx="1" fill="url(#cl)" stroke="#6b7a62" stroke-width=".6"/><text x="34.6" y="14.8" text-anchor="end" font-family="Segoe UI,Arial" font-size="6.5" fill="#25301f">123</text>' +
      [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => '<rect x="' + (11.5 + c * 6.4) + '" y="' + (19.5 + r * 6.1) + '" width="5.2" height="4.8" rx=".9" fill="' + (c === 3 ? (r === 3 ? 'url(#ce)' : '#f0a656') : 'url(#ck)') + '" stroke="#68717c" stroke-width=".45"/>').join('')).join('') }),
    () => ({ body: '<rect x="2.5" y="0.5" width="11" height="15" rx="1.2" fill="#c3cad2" stroke="#525c66"/><rect x="4" y="2" width="8" height="3" fill="#dfe9d6" stroke="#6b7a62" stroke-width=".5"/>' + [0, 1, 2].map(r => [0, 1, 2].map(c => '<rect x="' + (4 + c * 2.8) + '" y="' + (6.5 + r * 2.9) + '" width="2" height="2" fill="' + (c === 2 && r === 2 ? '#2a6fc8' : '#fff') + '"/>').join('')).join('') }));

  /* 扫雷 */
  K.def('mines', '#3a7fd0', () => ({ defs: lg('tl', 0, 0, 0, 1, [[0, '#a8d6ff'], [0.5, '#4a8be0'], [1, '#2a5fae']], B) + rg('mn', 0.35, 0.3, 0.7, [[0, '#7c848e'], [0.4, '#20242a'], [1, '#000']], B),
    body: shadow(24, 45, 18, 2) + [0, 1].map(r => [0, 1].map(c => '<rect x="' + (5 + c * 19.5) + '" y="' + (5 + r * 19.5) + '" width="18.5" height="18.5" rx="2" fill="url(#tl)" stroke="#1d4f8a" stroke-width=".7"/><rect x="' + (6 + c * 19.5) + '" y="' + (6 + r * 19.5) + '" width="16.5" height="6" rx="1.5" fill="#fff" opacity=".28"/>').join('')).join('') +
      Array.from({ length: 8 }, (_, i) => '<rect x="22.6" y="8.5" width="2.8" height="31" rx="1.2" fill="#15181c" transform="rotate(' + i * 22.5 + ' 24 24)"/>').join('') + '<circle cx="24" cy="24" r="10" fill="url(#mn)"/><circle cx="20.5" cy="20.5" r="2.6" fill="#fff" opacity=".85"/>' }));

  /* 命令提示符 / PowerShell */
  K.def('cmd', '#4a5058', () => ({ defs: lg('ct', 0, 0, 0, 1, [[0, '#dce3ea'], [1, '#98a6b5']], B),
    body: shadow(24, 43, 20, 2) + '<rect x="3.5" y="6.5" width="41" height="34" rx="1.5" fill="url(#ct)" stroke="#47505a" stroke-width=".85"/><rect x="5.5" y="12.5" width="37" height="26" fill="#0c0c0c"/><text x="8" y="22" font-family="Consolas,monospace" font-size="7.5" font-weight="700" fill="#c0c0c0">C:\\_</text><rect x="38" y="8.2" width="4.4" height="3" rx=".6" fill="#c84f3a"/>' + gloss('M6 13h36v6q-18-3-36 2z', 0.12) }),
    () => ({ body: '<rect x=".5" y="1.5" width="15" height="13" rx=".8" fill="#b8c4d0" stroke="#47505a"/><rect x="1.5" y="4" width="13" height="9.5" fill="#0c0c0c"/><path d="M3 6.5L5 8.5L3 10.5" stroke="#c0c0c0" stroke-width="1.1" fill="none"/><path d="M6 10.5H9" stroke="#c0c0c0" stroke-width="1.1"/>' }));
  K.def('powershell', '#2f6fc0', () => ({ defs: lg('pt', 0, 0, 0, 1, [[0, '#a6cff5'], [1, '#2c62a8']], B) + lg('pbg', 0, 0, 0, 1, [[0, '#123f80'], [1, '#012456']], B),
    body: shadow(24, 43, 20, 2) + '<rect x="3.5" y="6.5" width="41" height="34" rx="1.5" fill="url(#pt)" stroke="#1b3f70" stroke-width=".85"/><rect x="5.5" y="12.5" width="37" height="26" fill="url(#pbg)"/><path d="M10 18L17 23L10 28" stroke="#fff" stroke-width="2.6" fill="none" stroke-linejoin="round"/><rect x="18" y="27" width="9" height="2.6" fill="#fff"/>' }),
    () => ({ body: '<rect x=".5" y="1.5" width="15" height="13" rx=".8" fill="#3a72b8" stroke="#1b3f70"/><rect x="1.5" y="4" width="13" height="9.5" fill="#012456"/><path d="M3 6L5.5 8.2L3 10.4" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M6.5 10.5H10" stroke="#fff" stroke-width="1.2"/>' }));

  /* Internet Explorer：蓝色 e + 金色光环（后半在 e 后、前半在 e 前） */
  const IEDEF = lg('ie', 0, 8, 0, 42, [[0, '#9ae6ff'], [0.35, '#30a8ef'], [0.75, '#0f6cd0'], [1, '#0a4aa8']]) + lg('ring', 0, 0, 48, 48, [[0, '#ffe680'], [0.45, '#f6b822'], [1, '#d4800a']]);
  K.def('ie', '#3a9ae8', () => ({ defs: IEDEF, body: shadow(24, 44.3, 17, 2.4) +
    '<path d="M38.5 9.5C43.5 6.5 46.5 7 44.5 11.5C42.8 15 37 19.6 31 23.6" stroke="url(#ring)" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M35.4 31.2A12.6 12.6 0 1 1 37.2 22.6H13.6" stroke="#06397f" stroke-width="8.6" fill="none"/><path d="M35.4 31.2A12.6 12.6 0 1 1 37.2 22.6H13.6" stroke="url(#ie)" stroke-width="7.2" fill="none"/>' +
    '<path d="M16.5 17.5Q23 11.5 31.5 16.5" stroke="#fff" stroke-width="1.5" fill="none" opacity=".75" stroke-linecap="round"/>' +
    '<path d="M31 23.6C21 30.5 9 37.5 4.8 37.3C1.5 37.1 3.5 31.5 12 24.5" stroke="url(#ring)" stroke-width="3.4" fill="none" stroke-linecap="round"/>' }),
    () => ({ defs: lg('ie6', 0, 0, 0, 1, [[0, '#7fd8ff'], [1, '#0a50b0']], B), body: '<path d="M12.2 10.6A5 5 0 1 1 12.9 7.3H3.8" stroke="url(#ie6)" stroke-width="2.8" fill="none"/><path d="M1.5 13.5Q4 13.5 15 4" stroke="#f2b01c" stroke-width="1.1" fill="none"/>' }));

  /* Windows Media Player：橙色外环 + 蓝色球 + 白色播放三角 */
  K.def('wmp', '#f08a24', () => ({ defs: rg('wb', 0.42, 0.3, 0.75, [[0, '#8fdcff'], [0.5, '#1e86dc'], [1, '#08337a']], B) + lg('wo', 0, 0, 1, 1, [[0, '#ffdc78'], [0.45, '#f6921e'], [1, '#d4520a']], B) + lg('wp', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#d3e6f7']], B),
    body: shadow(24, 45.2, 16, 2) + '<circle cx="24" cy="24" r="19.5" fill="url(#wo)" stroke="#8c4206" stroke-width=".7"/><circle cx="24" cy="24" r="15" fill="url(#wb)" stroke="#0a3772" stroke-width=".7"/>' +
      '<path d="M19.5 15.2L34 24L19.5 32.8Z" fill="#06306b" opacity=".35" transform="translate(.8 1)"/><path d="M19.5 15.2L34 24L19.5 32.8Z" fill="url(#wp)" stroke="#5c7fa6" stroke-width=".5" stroke-linejoin="round"/>' + gloss('M7.5 21Q9.5 6.5 24 5.5Q38.5 6.5 40.5 21Q24 13.5 7.5 21Z', 0.82) }),
    () => ({ defs: rg('wb6', 0.4, 0.3, 0.75, [[0, '#8fdcff'], [1, '#0a3f8c']], B), body: '<circle cx="8" cy="8" r="7.3" fill="#f28a1e" stroke="#8c4206" stroke-width=".7"/><circle cx="8" cy="8" r="5.4" fill="url(#wb6)"/><path d="M6.3 4.8L11.4 8L6.3 11.2Z" fill="#fff"/>' }));

  /* 控制面板、个性化、任务管理器 */
  const cpScreen = '<rect x="10" y="19" width="4" height="10" fill="#7ce05a"/><rect x="16" y="14" width="4" height="15" fill="#ffd34a"/><rect x="22" y="22" width="4" height="7" fill="#ff7a4a"/><circle cx="33" cy="18" r="5.5" fill="#cfeaff"/><path d="M33 18V12.5A5.5 5.5 0 0 1 38.2 19.8Z" fill="#2a6fd0"/>';
  K.def('control', '#4aa3ef', () => ({ defs: MDEF, body: shadow(24, 44, 20, 2.5) + monitor(5, 6, 38, 28, { content: cpScreen }) }),
    () => ({ body: '<rect x=".5" y="1.5" width="15" height="11" rx=".8" fill="#1d2126" stroke="#06080a"/><rect x="1.5" y="2.5" width="13" height="8" fill="#2d9cf0"/><rect x="3" y="6" width="2" height="4" fill="#7ce05a"/><rect x="6" y="4" width="2" height="6" fill="#ffd34a"/><circle cx="11.2" cy="6" r="2" fill="#fff"/><path d="M6 13.5h4l.5 1.8h-5z" fill="#3a3f45"/>' }));
  K.def('personalize', '#4aa3ef', () => ({ defs: MDEF + lg('br', 0, 0, 1, 1, [[0, '#e0a25a'], [1, '#8a5520']], B),
    body: shadow(24, 44, 20, 2.5) + monitor(3, 6, 36, 27, { content: flagMini(14, 12, 12) }) +
      '<path d="M28 44L42 22Q43 20.5 44.4 21.4Q45.6 22.3 44.8 23.8L31 45Z" fill="url(#br)" stroke="#5a3510" stroke-width=".6"/><path d="M41.6 22.6L45 17Q46 15.6 47 16.8L46 22Z" fill="#e2352a" stroke="#7a1a12" stroke-width=".5"/>' }));
  K.def('taskmgr', '#3fae3a', () => ({ defs: MDEF, body: shadow(24, 44, 20, 2.5) + monitor(5, 6, 38, 28, { screen: '#06140a', content: '<path d="M7 24h30M7 18h30M7 12h30" stroke="#0f4d1c" stroke-width=".6"/><path d="M7 28L12 22L16 25L21 14L26 20L30 16L35 23L41 19" stroke="#5cf05a" stroke-width="1.6" fill="none"/>' }) }));
  K.def('system', '#4aa3ef', () => K.get('computer').fn(), () => K.get('computer').fn16());

  /* 截图工具、便笺、照片查看器、小工具、运行、帮助、纸牌 */
  K.def('snip', '#e2352a', () => ({ defs: lg('bl', 0, 0, 0, 1, [[0, '#eaf4fd'], [1, '#a9cbea']], B), body: shadow(24, 45, 18, 2) + '<rect x="4.5" y="4.5" width="31" height="27" fill="url(#bl)" stroke="#3a6ea5" stroke-width="1" stroke-dasharray="3 2"/>' +
    '<path d="M24 22L36 40" stroke="#9aa3ad" stroke-width="2.6"/><path d="M36 22L24 40" stroke="#c4cbd2" stroke-width="2.6"/><circle cx="22" cy="41" r="4.2" fill="none" stroke="#d8261c" stroke-width="2.6"/><circle cx="38" cy="41" r="4.2" fill="none" stroke="#d8261c" stroke-width="2.6"/><circle cx="30" cy="31" r="1.2" fill="#555"/>' }));
  K.def('sticky', '#f5d900', () => ({ defs: lg('y1', 0, 0, 0, 1, [[0, '#fffbc0'], [1, '#f6e45c']], B) + lg('y2', 0, 0, 0, 1, [[0, '#fbf4a8'], [1, '#e6d04a']], B), body: shadow(24, 45, 18, 2) + '<rect x="12" y="4" width="30" height="30" fill="url(#y2)" stroke="#b8a33a" stroke-width=".6" transform="rotate(8 27 19)"/>' +
    '<path d="M6 12H38V38L32 44H6Z" fill="url(#y1)" stroke="#b8a33a" stroke-width=".7"/><path d="M38 38L32 38L32 44" fill="#e3cf4c" stroke="#b8a33a" stroke-width=".6"/>' + lines(10, 19, 22, 5, 4, '#cbb84e') }));
  K.def('photos', '#5aa9e8', () => ({ defs: lg('sk', 0, 0, 0, 1, [[0, '#2f8fe8'], [1, '#bfe6ff']], B) + lg('hl', 0, 0, 0, 1, [[0, '#86d24a'], [1, '#2f8a1c']], B) + lg('fr', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#d4dae0']], B),
    body: shadow(24, 44, 20, 2.5) + '<rect x="8" y="6" width="34" height="27" fill="#e6eaee" stroke="#8a96a2" stroke-width=".6" transform="rotate(8 25 20)"/><rect x="4" y="10" width="36" height="30" fill="url(#fr)" stroke="#7e8b98" stroke-width=".7"/><rect x="7" y="13" width="30" height="22" fill="url(#sk)"/>' +
      '<path d="M7 35V28Q15 20 22 26Q29 20 37 27V35Z" fill="url(#hl)"/><circle cx="31" cy="18" r="2.8" fill="#fff6b0"/><path d="M7 13h30l-18 22h-12z" fill="#fff" opacity=".12"/>' }));
  K.def('gadgets', '#4aa3ef', () => ({ defs: lg('gp', 0, 0, 0, 1, [[0, '#4d8fd8'], [1, '#123d78']], B) + rg('cf', 0.4, 0.35, 0.7, [[0, '#fff'], [1, '#c9d3dd']], B),
    body: shadow(24, 45, 18, 2) + '<rect x="6" y="4" width="36" height="40" rx="4" fill="url(#gp)" stroke="#0b2a55" stroke-width=".8"/><circle cx="24" cy="15" r="8" fill="url(#cf)" stroke="#3c4650" stroke-width=".8"/><path d="M24 15V9.5M24 15L28 17" stroke="#222" stroke-width="1.2" stroke-linecap="round"/>' +
      '<rect x="10" y="27" width="12" height="13" rx="1.5" fill="#f6c21c" stroke="#9a7608" stroke-width=".5"/><rect x="26" y="27" width="12" height="13" rx="1.5" fill="#7ccd3c" stroke="#3a7a1c" stroke-width=".5"/>' + gloss('M7 6h34v14q-17-5-34 3z', 0.4) }));
  K.def('run', '#5f9ad8', () => ({ defs: WFDEF + lg('ga', 0, 0, 0, 1, [[0, '#8fe36a'], [1, '#2a8f1c']], B), body: shadow(24, 42, 18, 2) + windowFrame(4, 6, 34, 28, { fill: '#eef3f8' }) + '<path d="M22 28h10v-5l11 9l-11 9v-5h-10z" fill="url(#ga)" stroke="#1d6b12" stroke-width=".8" stroke-linejoin="round"/>' }),
    () => ({ body: '<rect x=".5" y="1.5" width="12" height="10" rx=".8" fill="#7db6ea" stroke="#2d5888"/><rect x="1.5" y="4" width="10" height="6.5" fill="#eef3f8"/><path d="M7 10h4V8l4.5 3.5L11 15v-2H7z" fill="#3cb32a" stroke="#1d6b12" stroke-width=".6"/>' }));
  K.def('help', '#3a8be0', () => ({ defs: rg('hb', 0.38, 0.3, 0.75, [[0, '#a6e0ff'], [0.5, '#2a86de'], [1, '#0b3f8c']], B),
    body: shadow(24, 45, 15, 2) + '<circle cx="24" cy="24" r="19" fill="url(#hb)" stroke="#0a3772" stroke-width=".7"/><path d="M18 18.5Q18 12.5 24.4 12.5Q30.5 12.5 30.5 18Q30.5 21.5 26.8 23.3Q25.3 24.1 25.3 26.5V27.5H21.9V26Q21.9 22.5 24.6 21Q26.8 19.8 26.8 18.2Q26.8 16 24.2 16Q21.6 16 21.6 18.8Z" fill="#fff"/><circle cx="23.6" cy="32.5" r="2.4" fill="#fff"/>' + gloss('M8 22Q9 7 24 6Q39 7 40 22Q24 14 8 22Z', 0.75) }),
    () => ({ defs: rg('hb6', 0.38, 0.3, 0.75, [[0, '#a6e0ff'], [1, '#0b3f8c']], B), body: '<circle cx="8" cy="8" r="7" fill="url(#hb6)" stroke="#0a3772" stroke-width=".7"/><path d="M5.8 6.2Q5.8 3.8 8 3.8Q10.3 3.8 10.3 5.9Q10.3 7.2 9 7.8Q8.6 8 8.6 9.2V9.6H7.3V9Q7.3 7.5 8.4 6.9Q9 6.6 9 5.9Q9 5 8 5Q7.1 5 7.1 6.2Z" fill="#fff"/><circle cx="7.95" cy="11.5" r=".9" fill="#fff"/>' }));
  const card = (x, y, rot, sym, red) => '<g transform="rotate(' + rot + ' ' + (x + 11) + ' ' + (y + 15) + ')"><rect x="' + x + '" y="' + y + '" width="22" height="30" rx="2" fill="#fff" stroke="#6b7480" stroke-width=".7"/><text x="' + (x + 2.5) + '" y="' + (y + 7.5) + '" font-family="Georgia,serif" font-size="7" font-weight="700" fill="' + (red ? '#d0201a' : '#111') + '">A</text><text x="' + (x + 11) + '" y="' + (y + 21) + '" text-anchor="middle" font-family="Segoe UI Symbol,Arial" font-size="13" fill="' + (red ? '#d0201a' : '#111') + '">' + sym + '</text></g>';
  K.def('solitaire', '#d0201a', () => ({ body: shadow(24, 45, 18, 2) + card(6, 8, -12, '♠', false) + card(20, 9, 10, '♥', true) }));

  /* Windows Virtual PC：显示器里套着一个蓝色"虚拟"窗口 */
  K.def('vpc', '#4aa3ef', () => ({ defs: MDEF + WFDEF, body: shadow(24, 44, 20, 2.5) + monitor(3, 6, 40, 29, { content: '<rect x="11" y="11" width="22" height="16" rx="1" fill="url(#wf)" stroke="#123c74" stroke-width=".6"/><rect x="12.4" y="14" width="19.2" height="11.6" fill="#0a50b0"/>' + flagMini(18.5, 15.2, 8) }) }),
    () => ({ body: '<rect x=".5" y="1.5" width="15" height="11" rx=".8" fill="#1d2126" stroke="#06080a"/><rect x="1.5" y="2.5" width="13" height="8" fill="#2d9cf0"/><rect x="4" y="4" width="8" height="5.2" fill="#7db6ea" stroke="#123c74" stroke-width=".6"/><path d="M6 13.5h4l.5 1.8h-5z" fill="#3a3f45"/>' }));
  /* 安装程序：软件包装盒 + 光盘 */
  K.def('setup', '#4aa3ef', () => ({ defs: lg('bx', 0, 0, 0, 1, [[0, '#7ec2f2'], [1, '#2a6cc0']], B) + lg('bs', 0, 0, 1, 0, [[0, '#1f5aa4'], [1, '#0f3a74']], B) + rg('dv', 0.5, 0.5, 0.5, [[0, '#fff'], [0.3, '#cfe6f8'], [0.55, '#f4d2f2'], [0.75, '#d3f2cd'], [1, '#aeb8c1']], B),
    body: shadow(24, 44, 19, 2.4) + '<path d="M7 12L28 8V42L7 40Z" fill="url(#bx)" stroke="#123c74" stroke-width=".8"/><path d="M28 8L41 11V39L28 42Z" fill="url(#bs)" stroke="#0a2a55" stroke-width=".8"/><path d="M7 12L28 8L41 11L20 15Z" fill="#cfe8ff" stroke="#123c74" stroke-width=".7"/>' +
      flagMini(11, 18, 12) + '<circle cx="33" cy="33" r="10" fill="url(#dv)" stroke="#7d8790" stroke-width=".6"/><circle cx="33" cy="33" r="2.6" fill="#fff" stroke="#7d8790" stroke-width=".6"/>' }));
  NS.IE_DEFS = IEDEF;
  void page; void PDEF;
})();
