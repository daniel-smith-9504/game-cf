/* ===========================================================
   Win7 · 图标：文件夹、特殊文件夹、库
   Win7 文件夹：金黄后片带左侧标签 → 白纸 → 前倾的浅黄前片（顶部亮边、下部偏深）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7, K = NS.iconKit;
  const { lg, rg, shadow, page, PDEF, person, PHDEF, star, MDEF } = K;

  /* ---------- 48 号文件夹 ---------- */
  const FDEF = lg('fb', 0, 8, 0, 39, [[0, '#ecc65e'], [0.5, '#dcae42'], [1, '#c79430']]) +
    lg('ff', 0, 19, 0, 42, [[0, '#fff4cc'], [0.1, '#fde79d'], [0.5, '#f6d473'], [1, '#e9b844']]) +
    lg('fp', 0, 11, 0, 35, [[0, '#ffffff'], [1, '#e9eef3']]) + lg('fhl', 0, 19, 0, 27, [[0, '#fff', 0.55], [1, '#fff', 0]]);
  const BACK = '<path d="M4.5 9.6Q4.5 8 6.1 8H16.3Q17.3 8 18 8.8L19.8 10.9H41.9Q43.5 10.9 43.5 12.5V38.6H4.5Z" fill="url(#fb)" stroke="#a87b22" stroke-width=".85"/>' +
    '<path d="M5.4 10H16.1L18.1 12H42.5" stroke="#f6dc8e" stroke-width=".7" fill="none" opacity=".9"/>';
  const PAPERS = '<rect x="8.6" y="12.2" width="30.8" height="22" fill="url(#fp)" stroke="#b5bcc4" stroke-width=".6" transform="rotate(-2.4 24 23)"/>' +
    '<rect x="9.4" y="13.6" width="30" height="21" fill="#fff" stroke="#c0c6cd" stroke-width=".6" transform="rotate(1.6 24 24)"/>';
  const FRONT = '<path d="M3.3 19.1H44.7Q45.4 19.1 45.3 19.8L42.9 39.9Q42.7 41.4 41.2 41.4H6.8Q5.3 41.4 5.1 39.9L2.7 19.8Q2.6 19.1 3.3 19.1Z" fill="url(#ff)" stroke="#b58a2a" stroke-width=".85"/>' +
    '<path d="M3.5 19.9H44.5L43.6 27Q24 24.5 4.4 27Z" fill="url(#fhl)"/><path d="M3.7 19.8H44.3" stroke="#fff" stroke-width=".9" opacity=".95"/>';
  function folder48(o) {
    o = o || {};
    return { defs: FDEF + (o.defs || ''), body: shadow(24, 43.4, 20.5, 2.6) + BACK + (o.empty ? '' : PAPERS) + (o.mid || '') + FRONT + (o.body || '') };
  }
  /* ---------- 16 号文件夹（像素对齐） ---------- */
  const F16DEF = lg('fb6', 0, 2, 0, 13, [[0, '#e9c25a'], [1, '#c9972f']]) + lg('ff6', 0, 6, 0, 14, [[0, '#fff0b8'], [0.3, '#fbe08a'], [1, '#ebbd4c']]);
  function folder16(o) {
    o = o || {};
    return { defs: F16DEF + (o.defs || ''), body: '<path d="M1.5 3.5Q1.5 2.5 2.5 2.5H6L7 3.5H13.5Q14.5 3.5 14.5 4.5V13.5H1.5Z" fill="url(#fb6)" stroke="#a97c24"/>' +
      (o.empty ? '' : '<rect x="3" y="4.5" width="10" height="5" fill="#fff" stroke="#c3c8cf" stroke-width=".6"/>') + (o.mid || '') +
      '<path d="M0.8 6.5H15.2L14.4 13.6Q14.3 14.5 13.4 14.5H2.6Q1.7 14.5 1.6 13.6Z" fill="url(#ff6)" stroke="#b38a2b" stroke-width=".9"/><path d="M1.3 7.2H14.7" stroke="#fff" stroke-width=".7" opacity=".9"/>' + (o.body || '') };
  }
  const def = (id, hot, o48, o16) => K.def(id, hot, () => folder48(typeof o48 === 'function' ? o48() : o48), () => folder16(typeof o16 === 'function' ? o16() : o16));

  /* ---------- 前片徽记 ---------- */
  const DOC = () => ({ defs: PDEF, body: page(17, 22.5, 14, 17, { fold: 4 }) + K.lines(19.5, 29, 9, 3, 2.6, '#7f9ec2') });
  const PIC = () => ({ defs: lg('sk', 0, 0, 0, 1, [[0, '#3c98ea'], [1, '#bfe6ff']], true) + lg('hl', 0, 0, 0, 1, [[0, '#86d24a'], [1, '#2f8a1c']], true),
    body: '<g transform="rotate(-6 24 31)"><rect x="14.5" y="23.5" width="19" height="15" fill="#fff" stroke="#7d8b99" stroke-width=".7"/><rect x="16" y="25" width="16" height="11" fill="url(#sk)"/><path d="M16 36V32Q20.5 27.5 25 31Q28.5 28 32 31.5V36Z" fill="url(#hl)"/><circle cx="28.5" cy="27.5" r="1.6" fill="#fff6b0"/></g>' });
  const NOTE = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#2463b8" stroke="#123c74" stroke-width=".6"><path d="M2 2V14a3.4 2.6 0 1 1 -1.8 -2.4V3.6Z"/><path d="M2 2L12 0V11.5a3.4 2.6 0 1 1 -1.8 -2.4V3L3.8 4.3Z"/></g>';
  const MUS = () => ({ body: NOTE(19.5, 23, 0.95) });
  const FILM = () => ({ body: '<rect x="14.5" y="24" width="19" height="14" rx="1" fill="#22262c" stroke="#0b0d10" stroke-width=".6"/>' + [0, 1, 2, 3, 4].map(i => '<rect x="' + (15.6 + i * 3.7) + '" y="25" width="2" height="1.6" fill="#dfe3e8"/><rect x="' + (15.6 + i * 3.7) + '" y="35.4" width="2" height="1.6" fill="#dfe3e8"/>').join('') + '<rect x="15.5" y="27.4" width="17" height="7.2" fill="#58a6e8"/><path d="M22 28.5L27 31L22 33.5Z" fill="#fff"/>' });
  const ARROW = () => ({ defs: lg('ga', 0, 0, 0, 1, [[0, '#8fe36a'], [1, '#2a8f1c']], true), body: '<path d="M20.5 21.5H27.5V29H32L24 38.5L16 29H20.5Z" fill="url(#ga)" stroke="#1d6b12" stroke-width=".8" stroke-linejoin="round"/><path d="M21.3 22.3H26.7V24" stroke="#fff" stroke-width=".8" opacity=".6"/>' });
  const DESK = () => ({ defs: MDEF, mid: '<rect x="11" y="9" width="26" height="16" rx="1" fill="url(#ms)" stroke="#1c2026" stroke-width=".8"/>' });
  const STAR = () => ({ body: star(24, 31, 8.5, '#ffd42a') + '<path d="M21 27.5L24 25L27 27.5" stroke="#fff" stroke-width=".8" fill="none" opacity=".7"/>' });
  const LINK = () => ({ body: '<path d="M16 37Q16 27.5 26 27.5V24L32.5 30.5L26 37V33.5Q20 33.5 16 37Z" fill="#3a8be0" stroke="#1d5aa5" stroke-width=".8" stroke-linejoin="round"/>' });
  const PERS = () => ({ defs: PHDEF, body: person(24, 32.5, 0.9) });
  const PAD = () => ({ body: '<path d="M15 29.5Q15 25.5 19 25.5H29Q33 25.5 33 29.5L34.2 35.5Q34.8 38.5 32 38.5Q30.4 38.5 29 36H19Q17.6 38.5 16 38.5Q13.2 38.5 13.8 35.5Z" fill="#3a3f47" stroke="#111" stroke-width=".6"/><circle cx="28.5" cy="30" r="1.1" fill="#e33"/><circle cx="30.5" cy="32" r="1.1" fill="#3c3"/><rect x="17.5" y="30.4" width="5" height="1.4" fill="#ccc"/><rect x="19.3" y="28.6" width="1.4" height="5" fill="#ccc"/>' });
  const LENS = () => ({ body: '<circle cx="22" cy="30" r="5" fill="#d8eeff" fill-opacity=".8" stroke="#2f6fb5" stroke-width="2"/><path d="M25.8 33.8L30.5 38.5" stroke="#3a4048" stroke-width="3" stroke-linecap="round"/>' });
  /* 16 号徽记 */
  const s16 = {
    docs: { body: '<rect x="6" y="8" width="5" height="6" fill="#fff" stroke="#6f8aa8" stroke-width=".7"/><path d="M7 10h3M7 12h3" stroke="#6f8aa8" stroke-width=".6"/>' },
    pics: { body: '<rect x="5.5" y="8.5" width="6" height="5" fill="#4aa3ef" stroke="#556" stroke-width=".7"/><path d="M5.8 13.2L8 11L9.5 12.2L11.2 10.8V13.2Z" fill="#3c9a22"/>' },
    music: { body: '<path d="M7 8.5V12.4a1.3 1 0 1 1-.8-.9V8.9L10.5 8V11.6a1.3 1 0 1 1-.8-.9V9Z" fill="#2463b8"/>' },
    videos: { body: '<rect x="5" y="8.5" width="7" height="5" fill="#22262c"/><path d="M7.5 9.6L10 11L7.5 12.4Z" fill="#fff"/>' },
    downloads: { body: '<path d="M7 7.5H9V10H10.8L8 13L5.2 10H7Z" fill="#3cb32a" stroke="#1d6b12" stroke-width=".6"/>' },
    favorites: { body: star(8, 10.6, 3.4, '#ffd42a') },
    user: { defs: PHDEF, body: person(8, 11.5, 0.33) },
    desktop: { mid: '<rect x="3" y="3.5" width="10" height="5" fill="#2d8ee8" stroke="#123" stroke-width=".5"/>' },
    links: { body: '<path d="M5 13Q5 9.5 8.5 9.5V8L11 10.5L8.5 13V11.5Q6.5 11.5 5 13Z" fill="#3a8be0"/>' },
    games: { body: '<rect x="5" y="9" width="6" height="3.5" rx="1.5" fill="#3a3f47"/>' },
    search: { body: '<circle cx="7.5" cy="10.5" r="1.8" fill="none" stroke="#2f6fb5" stroke-width="1"/><path d="M8.8 11.8L10.6 13.6" stroke="#333" stroke-width="1.2"/>' }
  };

  def('folder', '#e8c060', {}, {});
  def('folder-open', '#e8c060', {}, {});
  def('folder-empty', '#e8c060', { empty: true }, { empty: true });
  def('docs', '#e8c060', DOC, s16.docs);
  def('pics', '#e8c060', PIC, s16.pics);
  def('music', '#e8c060', MUS, s16.music);
  def('videos', '#e8c060', FILM, s16.videos);
  def('downloads', '#e8c060', ARROW, s16.downloads);
  def('desktop-folder', '#5aa9e8', DESK, s16.desktop);
  def('favorites', '#f5c400', STAR, s16.favorites);
  def('links', '#e8c060', LINK, s16.links);
  def('contacts', '#e8c060', PERS, s16.user);
  def('saved-games', '#e8c060', PAD, s16.games);
  def('searches', '#e8c060', LENS, s16.search);
  def('user', '#e8c060', PERS, s16.user);
  def('vms', '#e8c060', () => ({ defs: MDEF, body: '<rect x="14" y="23" width="20" height="14" rx="1" fill="#22262c" stroke="#0b0d10" stroke-width=".6"/><rect x="15.6" y="24.6" width="16.8" height="9.6" fill="url(#ms)"/>' + K.flagMini(20.5, 25.6, 7) + '<rect x="21" y="37" width="6" height="2" fill="#555"/>' }),
    { body: '<rect x="5" y="8.5" width="7" height="5" fill="#2d8ee8" stroke="#223" stroke-width=".6"/>' });

  /* ---------- 库：浅蓝灰"书架"底座 + 鲜明的内容 ---------- */
  const LDEF = lg('lb', 0, 7, 0, 41, [[0, '#e9f1f9'], [0.6, '#c3d5e8'], [1, '#9fb7d0']]) + lg('lf', 0, 27, 0, 43, [[0, '#ffffff', 0.92], [0.5, '#e5eef7', 0.82], [1, '#c7d8ea', 0.9]]);
  function lib48(inner) {
    return { defs: LDEF + (inner.defs || ''),
      body: shadow(24, 43.4, 20, 2.4) + '<path d="M6.5 9H41.5Q43 9 43 10.5V40.5H5V10.5Q5 9 6.5 9Z" fill="url(#lb)" stroke="#6a87a6" stroke-width=".85"/><path d="M6 10.2H42" stroke="#fff" stroke-width=".8" opacity=".8"/>' + inner.body +
        '<path d="M3.6 27H44.4L42.9 40.5Q42.7 42 41.2 42H6.8Q5.3 42 5.1 40.5Z" fill="url(#lf)" stroke="#7593b4" stroke-width=".85"/><path d="M4.2 27.8H43.8" stroke="#fff" stroke-width="1"/>' };
  }
  function lib16(inner) {
    return { defs: lg('lb6', 0, 2, 0, 14, [[0, '#e6eff8'], [1, '#a9bfd6']]) + (inner.defs || ''), body: '<rect x="1.5" y="2.5" width="13" height="11.5" rx=".8" fill="url(#lb6)" stroke="#6a87a6"/>' + inner.body + '<path d="M1 9.5H15L14.4 14.5H1.6Z" fill="#fff" fill-opacity=".75" stroke="#7593b4" stroke-width=".8"/>' };
  }
  const book = (x, y, w, h, c1, c2, rot) => '<g transform="rotate(' + (rot || 0) + ' ' + (x + w / 2) + ' ' + (y + h) + ')"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx=".6" fill="' + c1 + '" stroke="' + c2 + '" stroke-width=".7"/><rect x="' + (x + 1.2) + '" y="' + (y + 3) + '" width="' + (w - 2.4) + '" height="1.4" fill="#fff" opacity=".7"/><rect x="' + (x + 1.2) + '" y="' + (y + h - 5) + '" width="' + (w - 2.4) + '" height="1" fill="#fff" opacity=".5"/></g>';
  K.def('libraries', '#8fb0cf', () => lib48({ body: book(10, 12, 6.5, 22, '#3b7ccc', '#1f4f8a') + book(17, 10, 7, 24, '#e6a83a', '#9a6a1a') + book(24.5, 13, 6, 21, '#5aac3c', '#2f6b1c') + book(31, 12, 6.5, 22, '#d24a3a', '#86251c', 9) }),
    () => lib16({ body: '<rect x="3.5" y="4" width="2.5" height="6" fill="#3b7ccc"/><rect x="6.5" y="3.5" width="2.5" height="6.5" fill="#e6a83a"/><rect x="9.5" y="4.5" width="2.5" height="5.5" fill="#5aac3c"/>' }));
  K.def('lib-docs', '#8fb0cf', () => lib48({ defs: PDEF, body: page(12, 10, 19, 24) + K.lines(14.5, 17, 12, 4, 2.6, '#7f9ec2') + page(17.5, 13, 19, 22) + '<rect x="18" y="13.5" width="13" height="3.5" fill="#3a78c8"/>' + K.lines(20, 20, 13, 4, 2.6, '#7f9ec2') }),
    () => lib16({ defs: PDEF, body: page(4, 3, 7, 8, { fold: 2 }) + '<path d="M5.5 6h4M5.5 8h3" stroke="#7f9ec2" stroke-width=".8"/>' }));
  K.def('lib-pics', '#8fb0cf', () => lib48({ defs: lg('sk', 0, 0, 0, 1, [[0, '#3c98ea'], [1, '#bfe6ff']], true) + lg('hl', 0, 0, 0, 1, [[0, '#86d24a'], [1, '#2f8a1c']], true) + lg('rs', 0, 0, 0, 1, [[0, '#ffb3c6'], [1, '#e2507a']], true),
    body: '<g transform="rotate(8 30 22)"><rect x="20" y="9" width="20" height="17" fill="#fff" stroke="#8a9aa8" stroke-width=".6"/><rect x="21.8" y="10.8" width="16.4" height="13.4" fill="#f4e0b0"/><circle cx="30" cy="17.5" r="4.6" fill="url(#rs)"/><circle cx="30" cy="17.5" r="1.6" fill="#ffd84a"/></g>' +
      '<g transform="rotate(-6 20 24)"><rect x="8.5" y="12" width="23" height="19" fill="#fff" stroke="#7d8b99" stroke-width=".6"/><rect x="10.5" y="14" width="19" height="14.5" fill="url(#sk)"/><path d="M10.5 28.5V23.5Q16 17.5 21 22.5Q25 18.5 29.5 23V28.5Z" fill="url(#hl)"/><circle cx="25.5" cy="17.6" r="2" fill="#fff6b0"/></g>' }),
    () => lib16({ body: '<rect x="3.5" y="3.5" width="8" height="6.5" fill="#fff" stroke="#7d8b99" stroke-width=".7"/><rect x="4.5" y="4.5" width="6" height="4.5" fill="#4aa3ef"/><path d="M4.5 9L6.5 6.8L8 8L10.5 6.5V9Z" fill="#3c9a22"/>' }));
  K.def('lib-music', '#8fb0cf', () => lib48({ defs: rg('cd', 0.5, 0.5, 0.5, [[0, '#fff'], [0.25, '#e8eef4'], [0.45, '#c9e4f7'], [0.6, '#f2d5f4'], [0.78, '#d7f2d0'], [1, '#aeb7c0']], true),
    body: '<circle cx="21" cy="21" r="12" fill="url(#cd)" stroke="#86909a" stroke-width=".6"/><circle cx="21" cy="21" r="3.2" fill="#fff" stroke="#86909a" stroke-width=".6"/><circle cx="21" cy="21" r="1.4" fill="#c8cfd6"/>' + NOTE(26, 9, 1.05) }),
    () => lib16({ body: '<circle cx="7" cy="7" r="4" fill="#dfe8f1" stroke="#86909a" stroke-width=".6"/><circle cx="7" cy="7" r="1" fill="#fff"/><path d="M10 3.5V8.2a1.2 1 0 1 1-.8-.9V3.5Z" fill="#2463b8"/>' }));
  K.def('lib-videos', '#8fb0cf', () => lib48({ body: '<rect x="9.5" y="10" width="29" height="20" rx="1" fill="#22262c" stroke="#0b0d10" stroke-width=".6"/>' +
    [0, 1, 2, 3, 4, 5].map(i => '<rect x="' + (11 + i * 4.5) + '" y="11.2" width="2.4" height="1.8" fill="#dfe3e8"/><rect x="' + (11 + i * 4.5) + '" y="27" width="2.4" height="1.8" fill="#dfe3e8"/>').join('') +
    '<rect x="11.5" y="14" width="25" height="12" fill="#58a6e8"/><path d="M11.5 26L18 19.5L23.5 24L28.5 20.5L36.5 26Z" fill="#3d8a2a"/><path d="M21.5 15.5L28 19L21.5 22.5Z" fill="#fff" opacity=".85"/>' }),
    () => lib16({ body: '<rect x="3" y="3.5" width="10" height="6.5" fill="#22262c"/><rect x="3.8" y="5" width="8.4" height="3.5" fill="#58a6e8"/>' }));
})();
