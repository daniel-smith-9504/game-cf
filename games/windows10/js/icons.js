/* ===========================================================
   icons.js —— 图标库
   1) MDL2：官方 Segoe MDL2 Assets 字形（本地化，纯 SVG，任意尺寸清晰）
   2) APPICON：真实的 Windows 应用图标（PNG）
   =========================================================== */

/* 别名表：把系统中出现的非标准名称映射到本地图标集中真实存在的字形，
   保证任何调用都不会落到空白占位圆，图标始终为清晰矢量 */
const MDL2_ALIAS = {
  'global-nav-button': 'all-apps',
  'applications': 'all-apps',
  'multi-select': 'checkbox',
  'filters': 'filter',
  'bell': 'ringer',
  'phone': 'contact-card',
  'wifi': 'wifi-ethernet',
  'ethernet': 'network-tower',
  'security': 'mark-as-protected',
  'shield': 'mark-as-protected',
  'money': 'library',
  'briefcase': 'contact-card',
  'star': 'favorite-star',
  'album': 'photo-collection',
  'card': 'contact-card',
  'cards': 'contact-card',
  'controlpanel': 'settings',
  'defrag': 'hard-drive',
  'remote': 'devices-2',
  'new-folder': 'folder-fill',
  'sort-lines-descending': 'sort-lines',
  'charmap': 'text-document',
  'chart': 'grid-view-large',
  'clipboard': 'paste',
  'new-window': 'open-in-new-window',
  'rename': 'edit'
};
window.MDL2_ALIAS = MDL2_ALIAS;

/* ---------- 官方 MDL2 字形渲染 ---------- */
function mdl2(name, size, color, style) {
  const box = window.MDL2 || { w: 2048, h: 2048, icons: {} };
  name = MDL2_ALIAS[name] || name;
  const it = box.icons[name];
  size = size || 16;
  const st = 'width:' + size + 'px;height:' + size + 'px;display:block;flex:none;' +
             (color ? 'color:' + color + ';' : '') + (style || '');
  if (!it) {
    /* 兜底也使用图标库字形，避免出现手绘/空白占位 */
    const fb = box.icons['help'] || box.icons['info'];
    if (fb) return '<svg viewBox="0 0 2048 2048" style="' + st + '">' + fb.body + '</svg>';
    return '';
  }
  return '<svg viewBox="0 0 2048 2048" style="' + st + '">' + it.body + '</svg>';
}
window.mdl2 = mdl2;

/* MDL2 图标转 data URI（供 CSS background 使用） */
function mdl2uri(name, color) {
  name = MDL2_ALIAS[name] || name;
  const it = (window.MDL2 || {}).icons[name];
  if (!it) return '';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048">' +
    it.body.replace(/currentColor/g, color || '#000') + '</svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

/* ---------- Win10「开始」Windows 标志 ---------- */
function winFlag(color, size, style) {
  size = size || 20;
  return '<svg viewBox="0 0 24 24" style="width:' + size + 'px;height:' + size + 'px;display:block;' + (style || '') + '">' +
    '<path fill="' + (color || '#fff') + '" d="M3.1 5.35 10.5 4.32v7.1H3.1zM11.6 4.16 20.9 2.9v8.52h-9.3zM3.1 12.58h7.4v7.1L3.1 18.65zM11.6 12.58h9.3V21.1l-9.3-1.26z"/></svg>';
}

/* ---------- 圆角方形磁贴底 ---------- */
function tile(bg, inner, opt) {
  opt = opt || {};
  const r = opt.r == null ? 6 : opt.r;
  const id = 'tg' + Math.random().toString(36).slice(2, 8);
  const fill = bg.indexOf('grad') === 0 ? 'url(#' + id + ')' : bg;
  let defs = '';
  if (bg.indexOf('grad') === 0) {
    const parts = bg.split(':')[1].split(',');
    defs = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + parts[0] + '"/><stop offset="1" stop-color="' + parts[1] + '"/></linearGradient></defs>';
  }
  return '<svg viewBox="0 0 32 32">' + defs +
    '<rect x="1.5" y="1.5" width="29" height="29" rx="' + r + '" fill="' + fill + '"/>' +
    inner + '</svg>';
}

/* 在磁贴上放一个白色 MDL2 字形 */
function tileGlyph(bg, glyph, scale, opt) {
  scale = scale || 0.62;
  const s = 32 * scale, o = (32 - s) / 2;
  glyph = MDL2_ALIAS[glyph] || glyph;
  const body = (window.MDL2.icons[glyph] || { body: '' }).body;
  return tile(bg, '<g transform="translate(' + o + ',' + o + ') scale(' + (s / 2048) + ')" fill="#fff">' + body + '</g>', opt);
}

/* ===========================================================
   彩色应用图标（手绘 · Win10 风格 · viewBox 32）
   =========================================================== */
/* ===========================================================
   真实 Windows 图标资源
   彩色应用图标、文件夹、回收站、此电脑等外壳图标全部使用
   Windows 图标库中的真实 PNG 资源；系统工具使用官方
   Segoe MDL2 Assets 字形，不再手绘彩色图标。
   =========================================================== */
const APPICON = {};
window.APPICON = APPICON;

function appImg(file, cls) {
  return '<img class="' + (cls || 'app-img') + '" src="assets/icons/' + file + '" alt="" draggable="false">';
}
window.appImg = appImg;

const APPICON_FILES = {
  edge: 'edge.png', store: 'store.png', word: 'word.png', excel: 'excel.png',
  powerpoint: 'powerpoint.png', onenote: 'onenote.png', outlook: 'outlook.png',
  teams: 'teams.png', onedrive: 'onedrive.png', skype: 'skype.png',
  mail: 'mail.png', calendar: 'calendar.png', weather: 'weather.png', maps: 'maps.png',
  groove: 'groove.png', movies: 'movies.png', xbox: 'xbox.png', photos: 'photos.png',
  calculator: 'calculator.png', notepad: 'notepad.png', paint: 'paint.png',
  people: 'people.png', camera: 'camera.png', voicerecorder: 'voice.png',
  alarms: 'alarms.png', stickynotes: 'notes.png', news: 'news.png',
  solitaire: 'solitaire.png', yourphone: 'yphone.png', defender: 'defender.png',
  explorer: 'explorer.png', settings: 'settings.png', cmd: 'terminal.png',
  powershell: 'terminal.png', snipping: 'sniping.png', cortana: 'cortana.png',
  getstarted: 'getstarted.png', gethelp: 'help.png', feedback: 'feedback.png',
  magnifier: 'search.png', controlpanel: 'settings.png',
  thispc: 'thispc.png', folder: 'folder.png', recycle: 'bin.png',
  recycleEmpty: 'bin-em.png', documents: 'docs.png', pictures: 'pics.png',
  music: 'music.png', videos: 'vid.png', downloads: 'down.png',
  desktop: 'desk.png', folderUser: 'folder.png', onedriveFolder: 'onedrive.png',
  location: 'search.png', net: 'net.png',
win10nest: 'win10nest.png',
  stock: 'stock.png', minesweeper: 'minesweeper.png', bilibili: 'bilibili.png',
  kards: 'kards.png', shareholder: 'shareholder.png', tongzhou: 'tongzhou.png'
};
Object.keys(APPICON_FILES).forEach(function (k) { APPICON[k] = appImg(APPICON_FILES[k]); });

/* 别名：保持与系统内使用的键名一致 */
APPICON.security = APPICON.defender;
APPICON.folderOpen = APPICON.folder;
APPICON.office = APPICON.word;
APPICON.email = APPICON.mail;
APPICON.wmp = APPICON.movies;
APPICON.wmplayer = APPICON.movies;
APPICON.paint3d = APPICON.paint;
APPICON.shell32 = APPICON.settings;
APPICON.tips = APPICON.getstarted;

/* 系统工具：官方 MDL2 字形（Windows 自带的图标字体，非手绘） */
(function () {
  var G = {
    taskmgr: 'task-view', money: 'money', bing: 'globe', ie: 'world',
    wordpad: 'text-document', charmap: 'text-document', devmgr: 'devices-2',
    regedit: 'edit', eventviewer: 'text-document', defrag: 'hard-drive',
    remote: 'devices-2', spotify: 'music-note', mixedreality: 'mixed-reality'
  };
  Object.keys(G).forEach(function (k) {
    APPICON[k] = mdl2(G[k], 30, '#0078d7');
  });
})();
APPICON.updates = appImg('update.png');
APPICON.connect = appImg('connect.png');

/* ---------- 文件类型图标（资源管理器用） ---------- */
const FILEICON = {
  folder: APPICON.folder, folderOpen: APPICON.folder,
  txt: appImg('txt.png'), doc: appImg('word.png'), img: appImg('photos.png'),
  audio: appImg('music.png'), video: appImg('movies.png'),
  exe: appImg('file.png'), zip: appImg('file.png'), pdf: appImg('file.png')
};

/* ---------- 用户头像（真实图片） ---------- */
const AVATAR = '<img class="avatar-img" src="assets/icons/user.png" alt="" draggable="false">';
window.AVATAR = AVATAR;
