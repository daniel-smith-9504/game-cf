/* ===========================================================
   apps.js —— 应用程序注册表 + 核心应用实现
   =========================================================== */

/* ---------- DOM 帮助函数 ---------- */
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function hAll(html) { const t = document.createElement('template'); t.innerHTML = html; return Array.from(t.content.children); }
function q(s, r) { return (r || document).querySelector(s); }
function qa(s, r) { return Array.from((r || document).querySelectorAll(s)); }
function on(root, evt, sel, fn) {
  /* 兼容两种用法：on(root, evt, sel, fn) 事件委托；on(el, evt, fn) 直接绑定该元素 */
  if (fn === undefined) { const cb = sel; root.addEventListener(evt, e => cb(e, root)); return; }
  root.addEventListener(evt, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); });
}
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
window.h = h; window.q = q; window.qa = qa; window.on = on;

/* ===========================================================
   统一硬件配置 —— 任务管理器 / 设备管理器 / 关于 / 终端 共用同一套硬件信息
   （apps.js 先于 apps3.js 加载，因此 apps3.js 可直接读取 window.HW）
   =========================================================== */
const HW = {
  name: 'DESKTOP-REPLICA10',
  cpu: 'Intel(R) Core(TM) i5-10400 CPU @ 2.90GHz',
  cpuShort: 'Intel Core i5-10400',
  cpuSpeed: '2.90 GHz',
  gpu: 'Intel(R) UHD Graphics 630',
  ram: '16.0 GB DDR4',
  ramMB: 16384,
  disk: 'NVMe SSD 512 GB',
  diskDev: 'Samsung SSD 980 512GB',
  nic: '以太网 1 Gbps',
  nicDev: 'Realtek PCIe GbE Family Controller'
};
window.HW = HW;

/* 当前账户信息（来自 OOBE / 哔哩哔哩同步） */
function userName() { try { return localStorage.getItem('win10_user_name') || 'Student'; } catch (e) { return 'Student'; } }
function userAvatar() {
  let url = ''; try { url = localStorage.getItem('win10_user_avatar') || ''; } catch (e) {}
  return url ? '<img class="avatar-img" src="' + esc(url) + '" alt="">' : AVATAR;
}
function userMail() {
  const s = userName().toLowerCase().replace(/[^a-z0-9]/g, '');
  return (s || 'student') + '@outlook.com';
}
window.userName = userName; window.userAvatar = userAvatar; window.userMail = userMail;

const APPS = {};
window.APPS = APPS;

/* ===========================================================
   虚拟文件系统
   =========================================================== */
function F(name, kind, extra) { return Object.assign({ name, kind }, extra || {}); }
function FOLDER(name, children, icon) { return { name, type: 'folder', icon: icon || 'folder', children: children || [] }; }
function FILE(name, ext, size, date, content) {
  return { name, type: 'file', ext, size, date, content: content || '' };
}

const FS_DESKTOP = FOLDER('桌面', [
  FILE('Windows 10 复刻说明.txt', 'txt', '2 KB', '2026/10/17 09:12',
    '这是一个使用 HTML / CSS / JavaScript 复刻的 Windows 10 桌面环境。\r\n\r\n应用、文件与系统图标均采用真实的 Windows 图标资源，窗口、任务栏、开始菜单均可正常交互。'),
  FILE('工作计划.docx', 'doc', '18 KB', '2026/10/16 17:40'),
  FILE('随手记.txt', 'txt', '1 KB', '2026/10/15 20:05', '记得更新系统。\r\n周五之前提交周报。')
], 'desktop');

const FS_DOCS = FOLDER('文档', [
  FOLDER('演示文稿', [FILE('项目汇报.pptx', 'ppt', '420 KB', '2026/10/12 14:20')]),
  FOLDER('电子表格', [FILE('预算表.xlsx', 'xls', '24 KB', '2026/10/14 10:02'), FILE('销售明细.xlsx', 'xls', '38 KB', '2026/10/11 16:33')]),
  FILE('使用手册.pdf', 'pdf', '1.2 MB', '2026/09/28 09:00'),
  FILE('会议记录.txt', 'txt', '3 KB', '2026/10/13 18:15', '会议记录\r\n\r\n1. 确定本周任务分工\r\n2. 界面细节对齐原始系统\r\n3. 下周三评审')
], 'documents');

const FS_DOWN = FOLDER('下载', [
  FILE('TraeCode-Setup.exe', 'exe', '86 MB', '2026/10/16 22:10'),
  FILE('hero-wallpaper.png', 'png', '3.4 MB', '2026/10/10 11:26'),
  FILE('安装说明.pdf', 'pdf', '640 KB', '2026/10/09 15:47')
], 'downloads');

const FS_PICS = FOLDER('图片', [
  FOLDER('屏幕截图', [FILE('截图 2026-10-16.png', 'png', '820 KB', '2026/10/16 21:04'),
                      FILE('截图 2026-10-14.png', 'png', '744 KB', '2026/10/14 08:52')]),
  FILE('Hero 壁纸.png', 'png', '2.1 MB', '2026/10/01 12:00'),
  FILE('山景.png', 'png', '1.7 MB', '2026/09/21 07:30')
], 'pictures');

const FS_MUSIC = FOLDER('音乐', [
  FOLDER('下载的音乐', [FILE('Sunrise.mp3', 'mp3', '8.2 MB', '2026/09/30 20:11'),
                        FILE('Blue Sky.mp3', 'mp3', '6.8 MB', '2026/09/30 20:11')]),
  FILE('会议录音.m4a', 'm4a', '12 MB', '2026/10/13 18:20')
], 'music');

const FS_VIDEO = FOLDER('视频', [
  FOLDER('屏幕录制', [FILE('桌面演示.mp4', 'mp4', '128 MB', '2026/10/16 21:30')]),
  FILE('开场动画.mp4', 'mp4', '46 MB', '2026/10/08 13:05')
], 'videos');

const FS_C = FOLDER('本地磁盘 (C:)', [
  FOLDER('Windows', [
    FOLDER('System32', [FILE('cmd.exe', 'exe', '289 KB', '2026/08/14 05:12')]),
    FOLDER('Fonts', [FILE('segmdl2.ttf', 'ttf', '1.1 MB', '2026/08/14 05:12')]),
    FILE('win.ini', 'ini', '1 KB', '2026/08/14 05:12')
  ]),
  FOLDER('Program Files', [FOLDER('Microsoft Edge', []), FOLDER('Windows NT', [])]),
  FOLDER('用户', [FOLDER('Student', [FOLDER('桌面', []), FOLDER('文档', []), FOLDER('图片', [])])])
], 'drive');

const FS_ONEDRIVE = FOLDER('OneDrive', [
  FOLDER('文档', [FILE('云同步说明.txt', 'txt', '1 KB', '2026/11/16 09:40',
    '云存档 · Windows 10 专业版\r\n\r\n' +
    '1. 云存档属于 Windows 10 专业版功能，需要先在“设置 → 更新和安全 → 支持作者”中支持作者才能使用。\r\n\r\n' +
    '2. 支持作者后，桌面、文档与各应用的设置会自动备份到云端（默认每 10 分钟一次），在其他设备登录后可恢复。\r\n\r\n' +
    '3. 未支持作者时本作品仍可正常使用，但所有更改只暂存在本机，不会上传；完成支持的瞬间会自动把暂存内容补传到云端。\r\n\r\n' +
    '4. 云端总容量 128 KB，空间不足时请删除不需要的文件，或在 OneDrive 中清除云存储。\r\n\r\n' +
    '在 OneDrive 首页的“云存储”区域可以查看容量、手动备份以及自动备份间隔。')]),
  FOLDER('图片', [FILE('云端相册.png', 'png', '980 KB', '2026/10/03 19:12')])
], 'onedrive');

const FS_PC = FOLDER('此电脑', [FS_DESKTOP, FS_DOCS, FS_DOWN, FS_PICS, FS_MUSIC, FS_VIDEO, FS_ONEDRIVE, FS_C], 'thispc');

const FILEICONS = FILEICON;
function fileIcon(f) {
  if (f.type === 'folder') return FILEICONS[f.icon === 'drive' ? 'folder' : f.icon] || FILEICONS.folder;
  const m = { txt: 'txt', doc: 'doc', docx: 'doc', xls: 'doc', xlsx: 'doc', ppt: 'doc', pptx: 'doc',
              png: 'img', jpg: 'img', jpeg: 'img', gif: 'img', bmp: 'img', svg: 'img', webp: 'img',
              mp3: 'audio', m4a: 'audio', wav: 'audio', mp4: 'video', avi: 'video', mkv: 'video',
              exe: 'exe', msi: 'exe', zip: 'zip', rar: 'zip', pdf: 'pdf' };
  return FILEICONS[m[f.ext]] || FILEICONS.txt;
}
function fileTypeName(f) {
  if (f.type === 'folder') return f.icon === 'drive' ? '本地磁盘' : '文件夹';
  const m = { txt: '文本文档', doc: 'Word 文档', docx: 'Word 文档', xls: 'Excel 工作表', xlsx: 'Excel 工作表',
              ppt: 'PowerPoint 演示文稿', pptx: 'PowerPoint 演示文稿', pdf: 'PDF 文档', png: 'PNG 图片',
              jpg: 'JPG 图片', mp3: 'MP3 音频', mp4: 'MP4 视频', exe: '应用程序', ttf: '字体文件', ini: '配置设置' };
  return m[f.ext] || (f.ext ? f.ext.toUpperCase() + ' 文件' : '文件');
}
function nowStr() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function sizeStr(bytes) { return Math.max(1, Math.round(bytes / 1024)) + ' KB'; }
function extOf(name) { const m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
function uniqueName(list, base, ext) {
  for (let i = 1; ; i++) {
    const nm = (i === 1 ? base : base + ' (' + i + ')') + (ext ? '.' + ext : '');
    if (!(list || []).some(x => x.name === nm)) return nm;
  }
}
window.nowStr = nowStr; window.sizeStr = sizeStr; window.uniqueName = uniqueName;

/* 依据内容长度估算文件大小字符串 */
function fileContentSize(content) { return Math.max(1, Math.round(String(content || '').length / 1024)) + ' KB'; }

/* 将编辑器内容写回文件节点并触发云端自动上传 */
function saveFileContent(f, content) {
  if (!f) return null;
  f.content = String(content == null ? '' : content);
  f.size = fileContentSize(f.content);
  f.date = nowStr();
  VFS.touch();
  return f;
}
window.saveFileContent = saveFileContent;

/* ---------- 应用数据存储：复用文件树，自动分片并随云端上传 ---------- */
function appDataFolder() {
  let f = (FS_C.children || []).find(c => c.type === 'folder' && c.name === 'AppData');
  if (!f) { f = FOLDER('AppData', []); FS_C.children.push(f); }
  f.children = f.children || [];
  return f;
}
function loadAppData(id, def) {
  const f = appDataFolder();
  const node = f.children.find(c => c.name === id + '.json');
  if (!node) return def;
  try { const v = JSON.parse(node.content); return v == null ? def : v; } catch (e) { return def; }
}
function saveAppData(id, obj) {
  const f = appDataFolder();
  let node = f.children.find(c => c.name === id + '.json');
  const s = JSON.stringify(obj);
  if (!node) { node = FILE(id + '.json', 'json', '0 KB', nowStr(), s); f.children.push(node); }
  saveFileContent(node, s);
}
window.loadAppData = loadAppData; window.saveAppData = saveAppData;

/* ---------- 全局 OS 设置：强调色 / 壁纸 / 音量 / 亮度 / 开关等 ---------- */
const OS = (function () {
  const DEF = {
    accent: '#0078d7', wallpaper: '', volume: 62, muted: false, brightness: 100, night: false,
    wifi: true, airplane: false, bluetooth: true, location: false, focus: false,
    theme: 'dark', notifications: true
  };
  let s = Object.assign({}, DEF);
  const subs = [];
  function shade(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    const r = Math.max(0, (n >> 16 & 255) - 20), g = Math.max(0, (n >> 8 & 255) - 20), b = Math.max(0, (n & 255) - 20);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function mask() {
    let m = document.getElementById('brightness-mask');
    if (!m && document.body) {
      m = document.createElement('div');
      m.id = 'brightness-mask';
      m.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;z-index:99990;opacity:0;transition:opacity .18s';
      document.body.appendChild(m);
    }
    return m;
  }
  function apply() {
    const r = document.documentElement;
    r.style.setProperty('--accent', s.accent);
    r.style.setProperty('--accent-d', shade(s.accent));
    const w = document.getElementById('wallpaper');
    if (w) w.style.backgroundImage = s.wallpaper ? 'url("' + s.wallpaper + '")' : '';
    const m = mask();
    if (m) m.style.opacity = String(((100 - s.brightness) / 100) * 0.72 + (s.night ? 0.06 : 0));
    if (m) m.style.background = s.night ? '#3a1a00' : '#000';
  }
  function all() { return Object.assign({}, s); }
  function get(k) { return s[k]; }
  /* 未支持作者时禁止更改个性化项（背景 / 强调色 / 主题） */
  const PERSONAL_KEYS = { wallpaper: '桌面背景', accent: '强调色', theme: '主题' };
  function locked(k) {
    return !!PERSONAL_KEYS[k] && window.Activation && !Activation.isActive();
  }
  function set(k, v) {
    if (locked(k)) { Activation.require(PERSONAL_KEYS[k]); return; }
    s[k] = v; if (k === 'accent') s.accentD = shade(v); apply(); saveAppData('os', s); subs.forEach(f => { try { f(all()); } catch (e) {} });
  }
  function patch(o) {
    const keys = Object.keys(o || {});
    const keep = keys.filter(k => !locked(k));
    if (keep.length !== keys.length && window.Activation) Activation.require(PERSONAL_KEYS[keys.find(locked)] || '个性化设置');
    if (!keep.length) return;
    const next = {}; keep.forEach(k => { next[k] = o[k]; });
    Object.assign(s, next); apply(); saveAppData('os', s); subs.forEach(f => { try { f(all()); } catch (e) {} });
  }
  function load() { const d = loadAppData('os', null); if (d) Object.assign(s, d); apply(); }
  function on(fn) { subs.push(fn); return () => subs.splice(subs.indexOf(fn), 1); }
  return { DEF, all, get, set, patch, load, on, apply, shade };
})();
window.OS = OS;

/* 壁纸套用：支持图片 URL 与 CSS 渐变，在 OS 每次变更后重新套用（OS.apply 只处理 url） */
function applyWallpaperCss(v) {
  const w = document.getElementById('wallpaper'); if (!w) return;
  v = v == null ? '' : String(v);
  /* 自定义导入壁纸：真实图片存 localStorage，OS 内仅保留 'custom' 短标记 */
  if (v === 'custom') { try { v = localStorage.getItem('win10_custom_wallpaper') || ''; } catch (e) { v = ''; } }
  if (!v) { w.style.background = ''; w.style.backgroundImage = ''; return; }
  if (/gradient|^#|^rgb|^hsl/i.test(v)) { w.style.backgroundImage = 'none'; w.style.background = v; }
  else { w.style.background = v.indexOf('url(') === 0 ? v : 'url("' + v + '")'; }
  w.style.backgroundSize = 'cover'; w.style.backgroundPosition = 'center'; w.style.backgroundRepeat = 'no-repeat';
}
/* 导入壁纸：压缩后存 localStorage，OS 只存 'custom' 标记；返回是否成功 */
function importWallpaper(file, cb) {
  if (!file || !/^image\//.test(file.type)) { cb && cb(false, '请选择图片文件。'); return; }
  const reader = new FileReader();
  reader.onerror = () => { cb && cb(false, '读取文件失败。'); };
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => { cb && cb(false, '图片解码失败，请换一张图片。'); };
    img.onload = () => {
      try {
        const max = 1600;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const cw = Math.max(1, Math.round(img.width * scale)), ch = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);   /* 透明区填黑，避免 PNG 透底 */
        ctx.drawImage(img, 0, 0, cw, ch);
        const data = cv.toDataURL('image/jpeg', 0.72);
        localStorage.setItem('win10_custom_wallpaper', data);
        localStorage.setItem('win10_wallpaper_is_custom', '1');
        OS.set('wallpaper', 'custom');
        applyWallpaperCss('custom');
        cb && cb(true, cw + ' × ' + ch);
      } catch (e) { cb && cb(false, '图片过大或浏览器不支持保存。'); }
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}
window.importWallpaper = importWallpaper;
/* 是否使用用户导入的壁纸：以 localStorage 同步标记为准，不依赖 OS.load 时机 */
function isCustomWallpaper() {
  try { return localStorage.getItem('win10_wallpaper_is_custom') === '1' && !!localStorage.getItem('win10_custom_wallpaper'); } catch (e) { return false; }
}
window.isCustomWallpaper = isCustomWallpaper;
OS.on(a => applyWallpaperCss(a.wallpaper));
/* 启动即恢复自定义壁纸（不依赖设置页触发 OS.load） */
if (isCustomWallpaper()) applyWallpaperCss('custom');
else applyWallpaperCss(OS.get('wallpaper'));
window.applyWallpaperCss = applyWallpaperCss;

/* 首屏从云存档恢复 OS 设置（OS.load 未被启动流程调用，这里补齐一次） */
function ensureOSLoaded() { if (!window.__osLoaded) { window.__osLoaded = true; try { OS.load(); } catch (e) {} } }

function openFile(f, api) {
  const ext = (f.ext || '').toLowerCase();
  if (['txt', 'ini', 'log'].includes(ext)) { WM.open('notepad', { args: { file: f } }); return true; }
  if (['png', 'jpg', 'jpeg', 'bmp', 'gif', 'svg', 'webp'].includes(ext)) { WM.open('photos', { args: { file: f, name: f.name } }); return true; }
  if (['doc', 'docx'].includes(ext)) { WM.open('word', { args: { file: f } }); return true; }
  if (['xls', 'xlsx'].includes(ext)) { WM.open('excel', { args: { file: f } }); return true; }
  if (['ppt', 'pptx'].includes(ext)) { WM.open('powerpoint', { args: { file: f } }); return true; }
  if (['mp3', 'm4a', 'wav'].includes(ext)) { WM.open('groove'); return true; }
  if (['mp4', 'avi', 'mkv'].includes(ext)) { WM.open('movies'); return true; }
  if (ext === 'pdf') { WM.open('edge', { args: { url: 'file:///' + f.name } }); return true; }
  if (['exe', 'msi'].includes(ext)) { Shell.dialog('程序兼容性', '“' + f.name + '”无法在此复刻环境中运行。'); return true; }
  return false;
}

/* ===========================================================
   虚拟文件系统 · 云端持久化（VFS）
   序列化整棵文件树 → 分片写入云存储；启动时原地还原，
   保证所有已持有的节点引用（快速访问 / 侧边栏 / 桌面）依然有效。
   =========================================================== */
const VFS = (function () {
  const DEFAULT_CAP = 6000;   // 单个文件内容持久化默认上限（字节），超大存档自动逐级收缩

  function ser(n, cap) {
    if (n.type === 'folder') return { t: 'f', n: n.name, i: n.icon, c: (n.children || []).map(c => ser(c, cap)) };
    const s = String(n.content || '');
    return { t: 'x', n: n.name, e: n.ext, s: n.size, d: n.date, c: cap >= 0 ? s.slice(0, cap) : s };
  }

  function hyd(n, d) {
    if (d.n) n.name = d.n;
    if (d.t === 'f') {
      n.type = 'folder'; n.icon = d.i || n.icon || 'folder';
      const map = {};
      (n.children || []).forEach(c => { map[(c.type === 'folder' ? 'f' : 'x') + '|' + c.name] = c; });
      n.children = (d.c || []).map(cd => {
        const ex = map[cd.t + '|' + cd.n];
        if (ex) return hyd(ex, cd);
        return hyd(cd.t === 'f' ? FOLDER(cd.n, [], cd.i) : FILE(cd.n, cd.e, cd.s, cd.d, cd.c), cd);
      });
    } else {
      n.type = 'file'; n.ext = d.e; n.size = d.s; n.date = d.d; n.content = d.c || '';
    }
    return n;
  }

  let booted = false;
  let base = null;            // 系统默认文件树快照（用于差异上传）

  function walk(node, prefix, files, dirs) {
    (node.children || []).forEach(c => {
      const p = prefix ? prefix + '/' + c.name : c.name;
      if (c.type === 'folder') { dirs[p] = 1; walk(c, p, files, dirs); }
      else files[p] = { e: c.ext, s: c.size, d: c.date, c: String(c.content || '') };
    });
  }
  function snap() { const files = {}, dirs = {}; walk(FS_PC, '', files, dirs); return { files: files, dirs: dirs }; }
  function ensureDir(p) {
    const parts = p.split('/'); let n = FS_PC;
    parts.forEach(name => {
      let c = (n.children || []).find(x => x.name === name && x.type === 'folder');
      if (!c) { c = FOLDER(name, [], 'folder'); n.children = n.children || []; n.children.push(c); }
      n = c;
    });
    return n;
  }
  function parentOf(p) { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); }
  function removePath(p) {
    const par = ensureDir(parentOf(p) || '');
    const name = p.slice(p.lastIndexOf('/') + 1);
    const i = (par.children || []).findIndex(x => x.name === name);
    if (i >= 0) par.children.splice(i, 1);
  }
  function writeFile(p, d) {
    const par = ensureDir(parentOf(p) || '');
    const name = p.slice(p.lastIndexOf('/') + 1);
    let f = (par.children || []).find(x => x.name === name && x.type !== 'folder');
    if (!f) { f = FILE(name, d.e, d.s, d.d, ''); par.children.push(f); }
    f.type = 'file'; f.ext = d.e; f.size = d.s; f.date = d.d; f.content = d.c || '';
  }
  /* 只序列化用户新建 / 修改 / 删除的内容，默认系统文件不上传 */
  function delta(cap) {
    if (!base) base = snap();
    cap = cap == null ? DEFAULT_CAP : cap;
    const cur = snap(), out = { v: 2, files: {}, dirs: [], del: [] };
    Object.keys(cur.files).forEach(p => {
      const c = cur.files[p], b = base.files[p];
      if (!b || b.c !== c.c || b.s !== c.s || b.d !== c.d || b.e !== c.e) {
        out.files[p] = { e: c.e, s: c.s, d: c.d, c: cap >= 0 ? c.c.slice(0, cap) : c.c };
      }
    });
    Object.keys(cur.dirs).forEach(p => { if (!base.dirs[p]) out.dirs.push(p); });
    Object.keys(base.files).forEach(p => { if (!cur.files[p]) out.del.push(p); });
    Object.keys(base.dirs).forEach(p => { if (!cur.dirs[p]) out.del.push(p); });
    return JSON.stringify(out);
  }
  function applyDelta(d) {
    (d.del || []).forEach(removePath);
    (d.dirs || []).forEach(ensureDir);
    Object.keys(d.files || {}).forEach(p => writeFile(p, d.files[p]));
  }

  function boot() {
    if (!window.Cloud) return;
    base = snap();                      // 还原云端数据之前记录默认状态
    Cloud.ready.then(() => Cloud.load()).then(data => {
      if (data) {
        if (data.v === 2 && data.files) applyDelta(data);
        else hyd(FS_PC, data);
      }
      booted = true;
      if (window.Shell && Shell.refreshDesktop) Shell.refreshDesktop();
    }).catch(() => {});
  }
  function touch() { if (window.Cloud) Cloud.touch(); }

  return {
    serialize: (root, cap) => JSON.stringify(ser(root || FS_PC, cap == null ? DEFAULT_CAP : cap)),
    delta, applyDelta, hydrate: hyd, touch, boot,
    isBooted: () => booted
  };
})();
window.VFS = VFS;

/* ===========================================================
   1. 文件资源管理器
   =========================================================== */
const EX_RIBBONS = {
  '文件': [{ items: [
    ['folder-fill', '新建文件夹'], ['text-document', '新建文本文档'],
    ['text-document', '新建 Word 文档'], ['text-document', '新建 Excel 工作表'],
    ['text-document', '新建 PowerPoint 演示文稿'],
    ['open-file', '打开'], ['save', '保存'], ['save', '另存为']
  ] }],
  '主页': [
    { title: '剪贴板', items: [['paste', '粘贴'], ['cut', '剪切'], ['copy', '复制'], ['movers', '复制路径']] },
    { title: '组织', items: [['folder-fill', '新建文件夹'], ['add', '新项目'], ['delete', '删除'], ['edit', '重命名'], ['undo', '撤销'], ['redo', '重做']] },
    { title: '打开', items: [['open-file', '打开'], ['open-in-new-window', '在新窗口中打开']] },
    { title: '选择', items: [['grid-view-large', '全选'], ['multi-select', '全部取消选择'], ['filters', '反选']] }
  ],
  '共享': [{ title: '共享对象', items: [['share', '特定用户'], ['mail', '电子邮件'], ['print', '打印']] },
           { title: '发送', items: [['save', '压缩'], ['chat', '即时消息']] }],
  '查看': [
    { title: '窗格', items: [['view', '导航窗格'], ['page', '预览窗格'], ['list', '详细信息窗格']] },
    { title: '布局', items: [['grid-view-small', '小图标'], ['grid-view-medium', '中等图标'], ['photo', '大图标'], ['list', '列表'], ['view', '详细信息'], ['album', '平铺']] },
    { title: '当前视图', items: [['sort', '排序'], ['filter', '筛选'], ['grid-view-large', '分组']] },
    { title: '显示/隐藏', items: [['charmap', '文件名扩展'], ['security', '隐藏的项目'], ['grid-view-large', '显示项']] }
  ]
};

const EX_QUICK = [
  { name: '桌面', node: FS_DESKTOP, icon: 'desktop' },
  { name: '下载', node: FS_DOWN, icon: 'downloads' },
  { name: '文档', node: FS_DOCS, icon: 'documents' },
  { name: '图片', node: FS_PICS, icon: 'pictures' }
];

APPS.explorer = {
  title: '文件资源管理器', ic: 'folder', w: 1060, h: 660, cls: 'app-explorer', single: true,
  render(body, api, args) {
    let cur = args && args.node ? args.node : FS_PC;
    let view = (cur === FS_PICS || cur === FS_DESKTOP) ? 'icon' : 'detail';
    let sel = null;
    const hist = [cur]; let hi = 0;
    const sideOpen = { 快速访问: true, 此电脑: true, 网络: false };

    body.innerHTML =
      '<div class="ex-ribbon">' +
        '<div class="ex-tabs">' + Object.keys(EX_RIBBONS).map(t => '<span class="ex-tab' + (t === '主页' ? ' on' : '') + '" data-tab="' + t + '">' + t + '</span>').join('') +
          '<span class="spacer"></span><span class="ex-tab" style="font-size:11px;color:#6a737b">按住 Ctrl 可多选</span></div>' +
        '<div class="ex-ribbon-body"></div>' +
      '</div>' +
      '<div class="ex-addr">' +
        '<button class="ex-navbtn dis" data-nav="back" title="后退">' + mdl2('back', 15) + '</button>' +
        '<button class="ex-navbtn dis" data-nav="fwd" title="前进">' + mdl2('forward', 15) + '</button>' +
        '<button class="ex-navbtn" data-nav="up" title="上一级">' + mdl2('up', 15) + '</button>' +
        '<div class="ex-crumb"></div>' +
        '<div class="ex-search">' + mdl2('search', 13, '#5f6368') + '<input placeholder="搜索"></div>' +
      '</div>' +
      '<div class="ex-main">' +
        '<div class="ex-side"></div>' +
        '<div class="ex-view"><div class="ex-cols"></div><div class="ex-content"></div></div>' +
      '</div>' +
      '<div class="ex-status"><span class="cnt">66 个项目</span><span class="seln"></span><span class="spacer"></span>' +
        '<span class="sy" title="云同步状态"></span>' +
        '<span class="vs" data-v="list" title="列表">' + mdl2('list', 11) + '</span>' +
        '<span class="vs" data-v="icon" title="图标">' + mdl2('grid-view-small', 11) + '</span>' +
        '<span class="vs" data-v="detail" title="详细信息">' + mdl2('sort', 11) + '</span>' +
      '</div>';

    /* 功能区 */
    function renderRibbon(tab) {
      const groups = EX_RIBBONS[tab] || [];
      const rb = q('.ex-ribbon-body', body);
      rb.innerHTML = groups.map(g =>
        '<div class="ex-grp"><div class="ex-grp-items">' +
        (g.items || []).map(it => '<button class="ex-gbtn' + (g.title ? '' : ' sm') + '">' + mdl2(it[0], g.title ? 22 : 15) + '<span>' + it[1] + '</span></button>').join('') +
        '</div>' + (g.title ? '<div class="ex-grp-title">' + g.title + '</div>' : '') + '</div>').join('');
      qa('.ex-tab', body).forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
    }
    on(body, 'click', '.ex-tab', (e, t) => { if (EX_RIBBONS[t.dataset.tab]) renderRibbon(t.dataset.tab); });

    /* 在当前位置新建文件 / 文件夹（写入文件树并自动上传云端） */
    function createNode(kind) {
      const stamp = nowStr();
      let f = null;
      if (kind === 'folder') f = FOLDER(uniqueName(cur.children, '新建文件夹', ''), [], 'folder');
      else if (kind === 'txt') f = FILE(uniqueName(cur.children, '新建文本文档', 'txt'), 'txt', '0 KB', stamp, '');
      else if (kind === 'doc') f = FILE(uniqueName(cur.children, '新建 Word 文档', 'docx'), 'docx', '0 KB', stamp, '');
      else if (kind === 'xls') f = FILE(uniqueName(cur.children, '新建 Excel 工作表', 'xlsx'), 'xlsx', '0 KB', stamp, '');
      else if (kind === 'ppt') f = FILE(uniqueName(cur.children, '新建 PowerPoint 演示文稿', 'pptx'), 'pptx', '0 KB', stamp, '');
      if (!f) return;
      cur.children = cur.children || [];
      cur.children.push(f);
      sel = f;
      VFS.touch();
      render();
    }
    function newMenu(x, y) {
      Shell.menu(x, y, [
        { label: '文件夹', icon: 'folder-fill', act: () => createNode('folder') },
        { label: '文本文档', icon: 'text-document', act: () => createNode('txt') },
        { sep: true },
        { label: 'Word 文档', icon: 'text-document', act: () => createNode('doc') },
        { label: 'Excel 工作表', icon: 'text-document', act: () => createNode('xls') },
        { label: 'PowerPoint 演示文稿', icon: 'text-document', act: () => createNode('ppt') }
      ]);
    }

    on(body, 'click', '.ex-gbtn', (e, el) => {
      const label = el.textContent.trim();
      if (label === '新建文件夹') createNode('folder');
      else if (label === '新建文本文档') createNode('txt');
      else if (label === '新建 Word 文档') createNode('doc');
      else if (label === '新建 Excel 工作表') createNode('xls');
      else if (label === '新建 PowerPoint 演示文稿') createNode('ppt');
      else if (label === '新项目') { const r = el.getBoundingClientRect(); newMenu(r.left, r.bottom + 2); }
      else if (label === '打开') { if (sel) { if (sel.type === 'folder') go(sel); else if (!openFile(sel, api)) Shell.dialog('打开方式', '暂不支持打开 “' + sel.name + '”'); } }
      else if (label === '保存') {
        if (window.Cloud) {
          if (Cloud.locked && Cloud.locked()) { if (window.Activation) Activation.requirePro('云存档'); return; }
          Cloud.saveNow();
          Shell.toast('资源管理器', '更改已保存到' + (Cloud.isCloud() ? '云端' : '本机') + '。', 'onedrive');
        }
      }
      else if (label === '另存为') {
        if (sel && sel.type === 'file') {
          const n = prompt('另存为', '副本 - ' + sel.name);
          if (n) {
            const cp = { name: n, type: 'file', ext: extOf(n) || sel.ext, size: sel.size, date: nowStr(), content: String(sel.content || '') };
            cur.children = cur.children || []; cur.children.push(cp); sel = cp; VFS.touch(); render(true);
          }
        } else Shell.toast('资源管理器', '请先选择一个文件。', 'explorer');
      }
      else if (label === '删除') { if (sel && sel.type !== 'drive') { cur.children.splice(cur.children.indexOf(sel), 1); sel = null; VFS.touch(); render(true); } }
      else if (label === '重命名') { if (sel) { const n = prompt('重命名', sel.name); if (n) { sel.name = n; VFS.touch(); render(true); } } }
      else if (label === '全选') { qa('.ex-card,.ex-lrow', body).forEach(x => x.classList.add('sel')); }
      else if (label === '全部取消选择') { qa('.ex-card,.ex-lrow', body).forEach(x => x.classList.remove('sel')); }
      else if (['大图标', '中等图标', '小图标', '列表', '详细信息', '平铺'].includes(label)) setView({ '大图标': 'icon', '中等图标': 'icon', '小图标': 'icon', '列表': 'list', '详细信息': 'detail', '平铺': 'icon' }[label]);
    });

    /* 空白区域右键：新建 / 刷新 / 查看 */
    q('.ex-view', body).addEventListener('contextmenu', e => {
      if (e.target.closest('.ex-card,.ex-lrow')) return;
      e.preventDefault(); e.stopPropagation();
      Shell.menu(e.clientX, e.clientY, [
        { label: '查看', icon: 'view', sub: [
          ['大图标', 'grid-view-large', () => setView('icon')],
          ['列表', 'grid-view-small', () => setView('list')],
          ['详细信息', 'sort', () => setView('detail')]
        ] },
        { label: '排序方式', icon: 'sort', dis: true },
        { label: '刷新', icon: 'refresh', act: () => render(true) },
        { sep: true },
        { label: '粘贴', icon: 'paste', dis: true },
        { sep: true },
        { label: '新建', icon: 'add', sub: [
          ['文件夹', 'folder-fill', () => createNode('folder')],
          ['文本文档', 'text-document', () => createNode('txt')],
          ['-'],
          ['Word 文档', 'text-document', () => createNode('doc')],
          ['Excel 工作表', 'text-document', () => createNode('xls')],
          ['PowerPoint 演示文稿', 'text-document', () => createNode('ppt')]
        ] }
      ]);
    });

    /* 云同步状态指示 */
    const syEl = q('.sy', body);
    if (window.Cloud) {
      const paint = st => {
        syEl.textContent = st === 'saving' ? '正在上传…' : (st === 'dirty' ? '待同步…' : Cloud.statusText());
        syEl.classList.toggle('off', !Cloud.isCloud());
      };
      Cloud.onStatus(paint); paint(null);
    }

    /* 左侧导航 */
    function renderSide() {
      const groups = [
        { label: '快速访问', items: EX_QUICK.map(x => ({ name: x.name, node: x.node, icon: x.icon })), open: sideOpen['快速访问'] },
        { label: '此电脑', open: sideOpen['此电脑'], items: [
          { name: '桌面', node: FS_DESKTOP, icon: 'desktop' },
          { name: '文档', node: FS_DOCS, icon: 'documents' },
          { name: '下载', node: FS_DOWN, icon: 'downloads' },
          { name: '图片', node: FS_PICS, icon: 'pictures' },
          { name: '音乐', node: FS_MUSIC, icon: 'music' },
          { name: '视频', node: FS_VIDEO, icon: 'videos' },
          { name: '本地磁盘 (C:)', node: FS_C, icon: 'folder' }
        ] },
        { label: '网络', open: sideOpen['网络'], items: [{ name: 'OneDrive', node: FS_ONEDRIVE, icon: 'onedrive' }] }
      ];
      q('.ex-side', body).innerHTML = groups.map(g =>
        '<div class="si" data-group="' + g.label + '" style="font-weight:600"><span class="ic">' + mdl2(g.open ? 'chevron-down' : 'chevron-right', 11) + '</span>' + g.label + '</div>' +
        (g.open ? g.items.map(it =>
          '<div class="si child' + (it.node === cur ? ' on' : '') + '" data-node="' + g.items.indexOf(it) + '" data-g="' + g.label + '">' +
          '<span class="ic">' + APPICON[it.icon] + '</span>' + it.name + '</div>').join('') : '')
      ).join('');
    }
    const SIDE_NODES = { '快速访问': EX_QUICK.map(x => x.node), '此电脑': [FS_DESKTOP, FS_DOCS, FS_DOWN, FS_PICS, FS_MUSIC, FS_VIDEO, FS_C], '网络': [FS_ONEDRIVE] };
    on(body, 'click', '.ex-side .si', (e, el) => {
      if (el.dataset.group) { sideOpen[el.dataset.group] = !sideOpen[el.dataset.group]; renderSide(); return; }
      const node = SIDE_NODES[el.dataset.g][+el.dataset.node];
      go(node);
    });

    /* 面包屑 */
    function renderCrumb() {
      const path = []; let n = cur;
      // 由根向下查找路径
      (function walk(node, chain) {
        if (node === cur) { path.push(...chain, node); return true; }
        for (const c of (node.children || [])) if (c.type === 'folder' && walk(c, chain.concat([node]))) return true;
        return false;
      })(FS_PC, []);
      q('.ex-crumb', body).innerHTML = path.map((p, i) =>
        '<span class="cb" data-i="' + i + '"><span class="ic">' + (p.icon === 'drive' ? APPICON.folder : (APPICON[p.icon] || APPICON.folder)) + '</span>' + p.name + '</span>' +
        (i < path.length - 1 ? '<span class="cp">›</span>' : '')).join('') || '<span class="cb">此电脑</span>';
      q('.ex-crumb', body)._path = path;
    }
    on(body, 'click', '.ex-crumb .cb', (e, el) => {
      const p = q('.ex-crumb', body)._path; if (!p) return;
      go(p[+el.dataset.i]);
    });

    /* 视图 */
    function setView(v) { view = v; render(true); }
    on(body, 'click', '.ex-status .vs', (e, el) => setView(el.dataset.v));
    on(body, 'click', '[data-nav]', (e, el) => {
      const d = el.dataset.nav;
      if (d === 'back' && hi > 0) { hi--; load(hist[hi]); }
      if (d === 'fwd' && hi < hist.length - 1) { hi++; load(hist[hi]); }
      if (d === 'up') { const p = q('.ex-crumb', body)._path; if (p && p.length > 1) go(p[p.length - 2]); }
      renderChrome();
    });

    function go(node) {
      hist.splice(hi + 1); hist.push(node); hi = hist.length - 1;
      load(node);
    }
    function load(node) { cur = node; sel = null; render(); }

    function renderChrome() {
      const q1 = q('[data-nav="back"]', body), q2 = q('[data-nav="fwd"]', body);
      q1.classList.toggle('dis', hi <= 0); q2.classList.toggle('dis', hi >= hist.length - 1);
      qa('.ex-status .vs', body).forEach(s => s.classList.toggle('on', s.dataset.v === view));
    }

    function render(keepScroll) {
      renderCrumb(); renderSide();
      const view_el = q('.ex-view', body);
      const cols = q('.ex-cols', body), content = q('.ex-content', body);
      const items = cur.children || [];
      cols.style.display = view === 'detail' ? 'flex' : 'none';
      if (view === 'detail') {
        cols.innerHTML = '<div style="width:38%">名称</div><div style="width:22%">修改日期</div><div style="width:18%">类型</div><div style="width:12%">大小</div>';
      }
      if (view === 'detail' || view === 'list') {
        content.className = 'ex-content ex-list';
        content.innerHTML = items.map((f, i) =>
          '<div class="ex-lrow" data-i="' + i + '"><div style="width:' + (view === 'detail' ? '38%' : '60%') + '"><span class="ci">' + fileIcon(f) + '</span>' + esc(f.name) + '</div>' +
          (view === 'detail' ? '<div style="width:22%">' + (f.date || '') + '</div><div style="width:18%">' + fileTypeName(f) + '</div><div style="width:12%">' + (f.size || '') + '</div>' : '') +
          '</div>').join('');
      } else {
        content.className = 'ex-content ex-grid';
        content.innerHTML = items.map((f, i) =>
          '<div class="ex-card" data-i="' + i + '"><div class="ci">' + fileIcon(f) + '</div><div class="cn">' + esc(f.name) + '</div></div>').join('');
      }
      q('.cnt', body).textContent = items.length + ' 个项目';
      q('.seln', body).textContent = '';
      renderChrome();
      const itemEls = qa('.ex-card,.ex-lrow', body);
      itemEls.forEach(el => {
        el.addEventListener('click', () => { itemEls.forEach(x => x.classList.remove('sel')); el.classList.add('sel'); sel = items[+el.dataset.i]; q('.seln', body).textContent = '选中 1 个项目'; });
        el.addEventListener('dblclick', () => {
          const f = items[+el.dataset.i];
          if (f.type === 'folder') go(f); else if (!openFile(f, api)) Shell.dialog('打开方式', '暂不支持打开 “' + f.name + '”');
        });
        el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); Shell.fileMenu(f, cur, e.clientX, e.clientY, () => render(true)); });
      });
      q('.ex-view', body).scrollTop = keepScroll ? 0 : 0;
    }
    renderRibbon('主页');
    render();
    api.setTitle(cur.name);
  }
};

/* ===========================================================
   2. Microsoft Edge
   =========================================================== */
APPS.edge = {
  title: 'Microsoft Edge', ic: 'edge', w: 1100, h: 700, cls: 'app-edge', barBg: '#f7f7f7',
  render(body, api, args) {
    const store = loadAppData('edge', { bookmarks: [] });
    let bookmarks = Array.isArray(store.bookmarks) ? store.bookmarks.slice() : [];
    const saveBM = () => saveAppData('edge', { bookmarks: bookmarks });

    body.innerHTML =
      '<div class="eg-tabs"></div>' +
      '<div class="eg-bar">' +
        '<button class="eg-nav dis" data-n="back">' + mdl2('back', 16) + '</button>' +
        '<button class="eg-nav dis" data-n="fwd">' + mdl2('forward', 16) + '</button>' +
        '<button class="eg-nav" data-n="reload">' + mdl2('refresh', 16) + '</button>' +
        '<div class="eg-url">' + mdl2('lock', 13) + '<input value="" spellcheck="false"></div>' +
        '<button class="eg-nav" data-n="star">' + mdl2('favorite-star', 16) + '</button>' +
        '<button class="eg-nav" data-n="menu">' + mdl2('more', 16) + '</button>' +
      '</div>' +
      '<div class="eg-notice">' +
        '<span class="eg-notice-ic">' + mdl2('info', 15) + '</span>' +
        '<span class="eg-notice-tx">浏览器由于合规原因已被平台方下架，目前仅可模拟使用。当前页面为本地模拟界面，无法进行真实网页浏览。</span>' +
        '<button class="eg-notice-x" data-n="notice-close" title="关闭提示">' + mdl2('cancel', 14) + '</button>' +
      '</div>' +
      '<div class="eg-page"></div>';

    const tabsEl = q('.eg-tabs', body), page = q('.eg-page', body), urlInput = q('.eg-url input', body);
    let tabs = [], atab = 0;
    const active = () => tabs[atab];
    const HOME = 'about:blank';

    /* ---------- 地址解析：URL / 搜索词 ---------- */
    function normalize(v) {
      v = String(v || '').trim();
      if (!v) return HOME;
      if (/^about:/i.test(v)) return v;
      if (/^(https?:)?\/\//i.test(v)) return v.replace(/^\/\//, 'https://');
      if (/^file:\/\//i.test(v)) return v;
      if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(v) && !/\s/.test(v)) return 'https://' + v;
      /* 搜索词走本地模拟搜索页 */
      return 'search:' + encodeURIComponent(v);
    }
    const hostOf = url => url.replace(/^[a-z]+:\/\//i, '').split('/')[0] || url;

    /* ---------- 页面内容 ---------- */
    function newTabHtml() {
      return '<div style="height:100%;background:#2b3b4a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px">' +
        '<img src="assets/brand/bing.svg" style="height:44px">' +
        '<div style="display:flex;width:520px;height:44px;background:rgba(255,255,255,.94);border-radius:22px;overflow:hidden">' +
          '<input data-search style="flex:1;border:0;outline:0;padding:0 18px;font-size:14px;background:none" placeholder="搜索或输入网址">' +
          '<button data-go style="width:52px;color:#0078d7;display:flex;align-items:center;justify-content:center">' + mdl2('search', 18) + '</button></div>' +
        '<div style="display:flex;gap:18px">' +
          ['Windows 10', 'Microsoft 365', 'Bing 壁纸', 'Edge 扩展'].map(t => '<div data-term="' + esc(t) + '" style="cursor:pointer;color:#fff;font-size:12.5px;background:rgba(255,255,255,.16);padding:8px 16px;border-radius:16px">' + t + '</div>').join('') +
        '</div></div>';
    }
    function bingHtml() {
      const card = (t, c, g) => '<div data-term="' + esc(t) + '" style="cursor:pointer"><div style="height:104px;background:' + c + ';display:flex;align-items:center;justify-content:center">' + mdl2(g, 40, '#fff') + '</div>' +
        '<div style="font-size:12.5px;line-height:1.4;padding:8px 2px 0">' + t + '</div></div>';
      return '<div style="height:62px;display:flex;align-items:center;gap:18px;padding:0 26px;border-bottom:1px solid #ececec">' +
          '<span style="display:flex;align-items:center;gap:10px"><img src="assets/brand/bing.svg" style="height:22px">' +
          '<span style="font-size:16px;color:#1a1a1a">Bing</span></span>' +
          '<span data-term="图片" style="cursor:pointer;font-size:12.5px;color:#444">图片</span><span data-term="视频" style="cursor:pointer;font-size:12.5px;color:#444">视频</span>' +
          '<span data-term="地图" style="cursor:pointer;font-size:12.5px;color:#444">地图</span><span data-term="学术" style="cursor:pointer;font-size:12.5px;color:#444">学术</span>' +
          '<span class="spacer"></span>' +
          '<span style="font-size:12.5px;color:#444">登录</span>' +
          '<span style="width:30px;height:30px;border-radius:50%;background:#0078d7;color:#fff;display:flex;align-items:center;justify-content:center">' + mdl2('contact', 16, '#fff') + '</span>' +
        '</div>' +
        '<div style="background:linear-gradient(180deg,#e8f2fb,#fff);padding:56px 26px 26px">' +
          '<div style="max-width:640px;margin:0 auto">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px"><img src="assets/brand/bing.svg" style="height:34px"><span style="font-size:30px;color:#0a4f8a">Bing</span></div>' +
            '<div style="display:flex;height:44px;box-shadow:0 2px 10px rgba(0,0,0,.16);background:#fff;border-radius:2px;overflow:hidden">' +
              '<input data-search style="flex:1;border:0;outline:0;padding:0 16px;font-size:14px" placeholder="在此输入搜索内容">' +
              '<button data-go style="width:52px;background:#0078d7;color:#fff;display:flex;align-items:center;justify-content:center">' + mdl2('search', 18, '#fff') + '</button>' +
            '</div>' +
            '<div style="display:flex;gap:10px;font-size:12px;color:#106ebe;margin-top:12px">' +
              '<span>热门搜索</span><span data-term="Windows 10" style="cursor:pointer">Windows 10</span><span data-term="Edge 浏览器" style="cursor:pointer">Edge 浏览器</span><span data-term="Surface" style="cursor:pointer">Surface</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="padding:10px 26px 30px">' +
          '<div style="font-size:13px;color:#444;margin-bottom:12px">今日头条</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px">' +
            card('Windows 10 21H2 版本更新内容一览', '#0a72c8', 'page') +
            card('如何使用文件资源管理器提升效率', '#107c10', 'folder') +
            card('Edge 浏览器的新特性与使用技巧', '#1a9adc', 'globe') +
            card('Bing 每日壁纸：今日精选', '#c34113', 'photo-2') +
          '</div>' +
        '</div>';
    }
    function searchHtml(qq) {
      const items = [
        ['Windows 10 - Microsoft 官方网站', 'https://www.microsoft.com', '了解 Windows 10 的功能、更新与支持信息。'],
        ['Bing 搜索：' + qq, 'https://www.bing.com', '使用 Bing 查找与“' + qq + '”相关的网页、图片与视频。'],
        ['Microsoft Edge 浏览器', 'https://www.microsoft.com', '更快、更安全的浏览体验，支持集锦、垂直标签页等。'],
        ['' + qq + ' - 百科条目', 'https://www.microsoft.com', '关于“' + qq + '”的词条介绍与相关链接。']
      ];
      return '<div style="height:60px;display:flex;align-items:center;gap:18px;padding:0 26px;border-bottom:1px solid #ececec">' +
          '<img src="assets/brand/bing.svg" style="height:22px">' +
          '<div style="display:flex;flex:1;max-width:560px;height:36px;background:#f1f3f4;border-radius:2px;overflow:hidden">' +
            '<input data-search value="' + esc(qq) + '" style="flex:1;border:0;outline:0;padding:0 14px;font-size:13px;background:none">' +
            '<button data-go style="width:46px;color:#0078d7;display:flex;align-items:center;justify-content:center">' + mdl2('search', 16) + '</button></div>' +
        '</div>' +
        '<div style="padding:16px 26px 30px;max-width:760px">' +
          '<div style="font-size:12.5px;color:#6a737b;margin-bottom:16px">约 8,240,000 条结果 · 关于“' + esc(qq) + '”</div>' +
          items.map(it => '<div data-url="' + it[1] + '" style="cursor:pointer;margin-bottom:20px">' +
            '<div style="font-size:12px;color:#0a7d42">' + esc(it[1].replace(/^https?:\/\//, '')) + '</div>' +
            '<div style="font-size:16px;color:#1a0dab;line-height:1.4">' + esc(it[0]) + '</div>' +
            '<div style="font-size:13px;color:#444;line-height:1.6;margin-top:2px">' + esc(it[2]) + '</div></div>').join('') +
          '<div style="font-size:13px;color:#444;margin:16px 0 8px">相关搜索</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            [qq + ' 教程', qq + ' 下载', qq + ' 官网', qq + ' 是什么'].map(t => '<div data-term="' + esc(t) + '" style="cursor:pointer;font-size:12px;color:#106ebe;background:#eef4fb;padding:6px 12px;border-radius:14px">' + esc(t) + '</div>').join('') +
          '</div></div>';
    }
    function msHtml() {
      return '<div style="background:#f2f2f2;height:48px;display:flex;align-items:center;gap:22px;padding:0 26px;font-size:12.5px">' +
          APPICON.word + APPICON.excel + APPICON.powerpoint + APPICON.onenote + APPICON.onedrive +
          '<span class="spacer"></span><span data-term="立即购买" style="cursor:pointer">立即购买</span><span data-term="Microsoft 产品" style="cursor:pointer">所有 Microsoft</span></div>' +
        '<div style="background:linear-gradient(90deg,#05507e,#0d7ec4);color:#fff;padding:60px 40px">' +
          '<div style="font-size:34px;font-weight:300">欢迎使用 Windows 10</div>' +
          '<div style="font-size:15px;opacity:.9;margin:14px 0 22px">熟悉又可靠的系统，助你高效完成每一件事。</div>' +
          '<button class="btn acc big" data-term="Windows 10 功能">了解详情</button></div>' +
        '<div style="padding:30px 40px;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px">' +
          ['提升工作效率', '安全与隐私', '游戏体验', '云服务同步'].map((t, i) =>
            '<div data-term="' + t + '" style="cursor:pointer;border:1px solid #ececec;padding:20px"><div style="margin-bottom:10px">' +
            mdl2(['task-manager', 'security', 'xbox-controller', 'onedrive'][i], 26, '#0078d7') + '</div>' +
            '<div style="font-size:14px;font-weight:600">' + t + '</div>' +
            '<div style="font-size:12px;color:#6a737b;margin-top:6px;line-height:1.6">Windows 10 为你提供完整的解决方案与持续更新支持。</div></div>').join('') +
        '</div>';
    }
    function siteHtml(host, url) {
      const path = url.replace(/^[a-z]+:\/\//i, '').split('/').slice(1).join('/');
      return '<div style="background:#1b2a38;color:#fff;height:52px;display:flex;align-items:center;gap:14px;padding:0 24px;font-size:13px">' +
          mdl2('globe', 20, '#4cc2ff') + '<b>' + esc(host) + '</b><span style="opacity:.7">' + esc(path || '首页') + '</span>' +
          '<span class="spacer"></span>' +
          '<span data-url="https://www.microsoft.com" style="cursor:pointer;opacity:.85">Microsoft</span>' +
          '<span data-url="https://www.bing.com" style="cursor:pointer;opacity:.85">Bing</span></div>' +
        '<div style="padding:38px 44px;max-width:860px;margin:0 auto">' +
          '<div style="font-size:26px;font-weight:600;color:#1a1a1a">' + esc(host) + '</div>' +
          '<div style="font-size:13px;color:#6a737b;margin:6px 0 22px">由 Edge 模拟渲染 · ' + esc(url) + '</div>' +
          '<p style="font-size:14px;line-height:1.8;color:#333">你正在访问 ' + esc(host) + '。此复刻环境不连接真实网络，页面内容由本地样本生成，用于演示地址解析、历史记录、标签页与收藏夹等浏览器行为。</p>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:22px">' +
            [['返回 Bing 搜索', 'https://www.bing.com', 'search'], ['Microsoft 官网', 'https://www.microsoft.com', 'globe'], ['关于 ' + host, 'search:关于 ' + host, 'page'], ['搜索 ' + host, 'search:' + host, 'search']]
              .map(x => '<div data-url="' + esc(x[1]) + '" style="cursor:pointer;border:1px solid #ececec;padding:14px;display:flex;gap:10px;align-items:center">' + mdl2(x[2], 22, '#0078d7') + '<span style="font-size:13px">' + esc(x[0]) + '</span></div>').join('') +
          '</div></div>';
    }
    function pdfHtml(name) {
      return '<div style="height:44px;background:#323639;color:#eee;display:flex;align-items:center;gap:14px;padding:0 16px;font-size:12.5px">' +
          mdl2('page', 16, '#fff') + '<span>' + esc(name) + '</span><span class="spacer"></span>' +
          mdl2('zoom-out', 16, '#fff') + '<span>100%</span>' + mdl2('zoom-in', 16, '#fff') + '</div>' +
        '<div style="background:#525659;min-height:calc(100% - 44px);padding:24px 0;display:flex;justify-content:center">' +
          '<div style="width:620px;min-height:780px;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.4);padding:56px 60px">' +
            '<div style="font-size:22px;font-weight:600;margin-bottom:8px">' + esc(name.replace(/\.pdf$/i, '')) + '</div>' +
            '<div style="font-size:12px;color:#6a737b;border-bottom:1px solid #e0e0e0;padding-bottom:10px;margin-bottom:22px">PDF 文档 · 由 Edge 内置阅读器打开</div>' +
            '<p style="font-size:14px;line-height:1.9">本文档由 Windows 10 复刻环境内置的 PDF 阅读器渲染。此处显示示例正文，用于演示从文件资源管理器双击 PDF 文件后由 Edge 打开的行为。</p>' +
            '<p style="font-size:14px;line-height:1.9;margin-top:14px">第 1 页 / 共 1 页</p></div></div>';
    }
    function pageFor(url) {
      if (url === HOME) return { title: '新建标签页', html: newTabHtml() };
      if (url.indexOf('file:///') === 0) { const f = decodeURIComponent(url.slice(8)); return { title: f + ' - PDF', html: pdfHtml(f) }; }
      /* 本地模拟搜索页：search: 关键词 或 bing 搜索 URL */
      if (url.indexOf('search:') === 0) return { title: decodeURIComponent(url.slice(7)) + ' - 搜索', html: searchHtml(decodeURIComponent(url.slice(7))) };
      const host = hostOf(url);
      if (/bing\.com/i.test(host) && /[?&]q=/.test(url)) {
        const m = url.match(/[?&]q=([^&]+)/); const q = m ? decodeURIComponent(m[1]) : '';
        return { title: q + ' - 搜索', html: searchHtml(q) };
      }
      if (/bing\.com/i.test(host)) return { title: 'Bing', html: bingHtml() };
      if (/microsoft\.com/i.test(host)) return { title: 'Microsoft', html: msHtml() };
      if (/^https?:\/\//i.test(url)) return { title: host, html: siteHtml(host, url) };
      return { title: host, html: siteHtml(host, url) };
    }

    /* ---------- 标签页 ---------- */
    function makeTab(url) { const u = url || HOME; return { url: u, title: '新建标签页', hist: [u], hi: 0 }; }
    function renderTabs() {
      tabsEl.innerHTML = tabs.map((t, i) =>
        '<div class="eg-tab' + (i === atab ? ' on' : '') + '" data-i="' + i + '">' +
          '<span class="ti">' + mdl2('globe', 14) + '</span>' +
          '<span class="tx">' + esc(t.title || '新建标签页') + '</span>' +
          '<span class="tc">' + mdl2('chrome-close', 9) + '</span></div>').join('') +
        '<button class="eg-newtab" title="新建标签页">' + mdl2('add', 14) + '</button>';
    }
    function updateNav() {
      const t = active();
      q('[data-n="back"]', body).classList.toggle('dis', t.hi <= 0);
      q('[data-n="fwd"]', body).classList.toggle('dis', t.hi >= t.hist.length - 1);
    }
    function updateStar() {
      const t = active();
      const has = bookmarks.indexOf(t.url) >= 0;
      q('[data-n="star"]', body).innerHTML = mdl2(has ? 'favorite-star-fill' : 'favorite-star', 16, has ? '#0078d7' : '');
    }
    function bindPage() {
      const si = q('input[data-search]', page);
      if (si) {
        si.addEventListener('keydown', e => {
          e.stopPropagation();
          if (e.key === 'Enter') { const v = si.value.trim(); if (v) navigate(normalize(v)); }
        });
        if (/search:/.test(active().url)) setTimeout(() => { si.focus(); si.select(); }, 30);
      }
      qa('[data-go]', page).forEach(b => b.addEventListener('click', () => {
        const i = q('input[data-search]', page);
        if (i && i.value.trim()) navigate(normalize(i.value));
      }));
    }
    function showPage() {
      const t = active();
      const p = pageFor(t.url);
      /* search: 旧书签被转换成真实网址后，同步回标签与地址栏 */
      if (p.url && p.url !== t.url) { t.url = p.url; urlInput.value = p.url; }
      t.title = p.title;
      page.innerHTML = p.html;
      page.scrollTop = 0;
      bindPage();
      renderTabs(); updateNav(); updateStar();
      api.setTitle(t.title + ' - Microsoft Edge');
    }
    function navigate(url, push) {
      const t = active();
      if (push !== false) { t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(url); t.hi = t.hist.length - 1; }
      t.url = url;
      urlInput.value = url === HOME ? '' : url;
      showPage();
    }
    function addTab(url) { tabs.push(makeTab(url)); atab = tabs.length - 1; navigate(active().url, false); }
    function closeTab(i) {
      if (tabs.length <= 1) { tabs = [makeTab(HOME)]; atab = 0; }
      else { tabs.splice(i, 1); atab = Math.max(0, Math.min(atab > i ? atab - 1 : atab, tabs.length - 1)); }
      navigate(active().url, false);
    }
    function activateTab(i) { atab = i; navigate(active().url, false); }
    function toggleStar() {
      const t = active();
      const i = bookmarks.indexOf(t.url);
      if (i >= 0) { bookmarks.splice(i, 1); Shell.toast('收藏夹', '已从收藏夹移除。', 'favorite-star'); }
      else { bookmarks.push(t.url); Shell.toast('收藏夹', '已添加到收藏夹：' + (t.title || t.url), 'favorite-star'); }
      saveBM(); updateStar();
    }
    function openMenu(x, y) {
      const t = active();
      const items = [
        { label: '新建标签页', icon: 'add', act: () => addTab() },
        { label: '新建窗口', icon: 'open-in-new-window', act: () => WM.open('edge', { forceNew: true }) },
        { sep: true },
        { label: bookmarks.indexOf(t.url) >= 0 ? '从收藏夹移除' : '添加到收藏夹', icon: 'favorite-star', act: toggleStar },
        { sep: true },
        { label: '收藏夹 (' + bookmarks.length + ')', icon: 'favorite-star', dis: true }
      ];
      bookmarks.slice(0, 10).forEach(u => items.push({ label: (u === HOME ? '新建标签页' : u.replace(/^https?:\/\//, '').slice(0, 44)), icon: 'globe', act: () => navigate(u) }));
      items.push({ sep: true });
      items.push({ label: '清除浏览数据', icon: 'delete', act: () => { tabs.forEach(tb => { tb.hist = [tb.url]; tb.hi = 0; }); Shell.toast('Edge', '已清除浏览历史。', 'edge'); } });
      Shell.menu(x, y, items);
    }

    on(body, 'click', '.eg-tab', (e, el) => {
      const i = +el.dataset.i;
      if (e.target.closest('.tc')) { closeTab(i); return; }
      activateTab(i);
    });
    on(body, 'click', '.eg-newtab', () => addTab());
    on(body, 'click', '[data-n]', (e, el) => {
      const d = el.dataset.n, t = active();
      if (d === 'back' && t.hi > 0) { t.hi--; navigate(t.hist[t.hi], false); }
      else if (d === 'fwd' && t.hi < t.hist.length - 1) { t.hi++; navigate(t.hist[t.hi], false); }
      else if (d === 'reload') navigate(t.url, false);
      else if (d === 'star') toggleStar();
      else if (d === 'menu') { const r = el.getBoundingClientRect(); openMenu(r.left, r.bottom + 2); }
      else if (d === 'notice-close') { const n = q('.eg-notice', body); if (n) n.classList.add('hide'); }
    });
    on(body, 'click', '[data-url]', (e, el) => { e.preventDefault(); navigate(el.dataset.url); });
    on(body, 'click', '[data-term]', (e, el) => navigate(normalize(el.dataset.term)));
    urlInput.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') navigate(normalize(urlInput.value));
    });
    urlInput.addEventListener('focus', () => urlInput.select());

    tabs = [makeTab(args && args.url ? args.url : HOME)];
    atab = 0;
    navigate(tabs[0].url, false);

  }
};

/* ===========================================================
   3. 设置
   =========================================================== */
const SET_NAV = [
  { group: null, items: [['search', '查找设置']] },
  { group: '系统', items: [['desktop-screenshot', '显示'], ['bell', '通知和操作'], ['power-button', '电源和睡眠'], ['hard-drive', '存储'], ['multi-select', '多任务'], ['tablet', '投影到此电脑'], ['info', '关于']] },
  { group: '设备', items: [['keyboard-classic', '键盘'], ['camera', '相机'], ['print', '打印机和扫描仪'], ['phone', '手机'], ['volume-2', '声音']] },
  { group: '网络和 Internet', items: [['globe', '状态'], ['wifi', 'WLAN'], ['ethernet', '以太网'], ['airplane', '飞行模式'], ['share', '移动热点']] },
  { group: '个性化', items: [['photo-2', '背景'], ['color', '颜色'], ['lock', '锁屏界面'], ['calendar', '主题'], ['text-box', '任务栏']] },
  { group: '应用', items: [['all-apps', '应用和功能'], ['clock', '默认应用'], ['alarm-clock', '启动']] },
  { group: '账户', items: [['contact', '你的信息'], ['mail', '你的电子邮件和账户'], ['people', '登录选项'], ['folder', '家庭和其他用户']] },
  { group: '时间和语言', items: [['date-time', '日期和时间'], ['world', '区域'], ['chat', '语言'], ['microphone', '语音']] },
  { group: '游戏', items: [['xbox-controller', 'Xbox Game Bar'], ['play', '游戏模式'], ['task-solid', '游戏栏']] },
  { group: '隐私', items: [['location', '位置'], ['camera', '相机'], ['microphone', '麦克风'], ['info', '常规']] },
  { group: '更新和安全', items: [['unlock', '支持作者'], ['sync', 'Windows 更新'], ['security', 'Windows 安全中心'], ['undo', '恢复'], ['bug', '开发者选项']] }
];

APPS.settings = {
  title: '设置', ic: 'settings', w: 1020, h: 680, cls: 'app-settings', single: true,
  render(body, api, args) {
    ensureOSLoaded();
    let sstore = Object.assign({}, loadAppData('settings', null) || {});
    const saveS = () => saveAppData('settings', sstore);
    const OSK = k => Object.prototype.hasOwnProperty.call(OS.DEF, k);
    const slug = s => String(s || '').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '').slice(0, 18) || 'opt';
    function tOn(key, def) {
      if (OSK(key)) return !!OS.get(key);
      if (Object.prototype.hasOwnProperty.call(sstore, key)) return !!sstore[key];
      return !!def;
    }
    body.innerHTML = '<div class="uwp">' +
      '<div class="uwp-head"><button class="uwp-ham">' + mdl2('global-nav-button', 16) + '</button>' +
      '<span class="uwp-title">设置</span></div>' +
      '<div class="uwp-body"><div class="uwp-nav wide"></div><div class="uwp-content"></div></div></div>';

    const pages = {
      '首页': renderHome,
      '显示': renderDisplay, '显示分辨率': renderResolution, '通知和操作': renderNotify, '电源和睡眠': renderPower, '存储': renderStorage,
      '关于': renderAbout, '多任务': renderMulti, '投影到此电脑': renderProject,
      '键盘': renderKeyboard, '相机': renderCameraSet, '手机': renderPhone,
      '打印机和扫描仪': renderPrinters, '声音': renderSound,
      '状态': renderNetStatus, 'WLAN': renderWlan, '以太网': renderEth, '飞行模式': renderAirplane, '移动热点': renderHotspot,
      '背景': renderBg, '颜色': renderColor, '锁屏界面': renderLockscreen, '主题': renderThemes, '任务栏': renderTaskbarSet,
      '应用和功能': renderApps, '默认应用': renderDefaultApps, '启动': renderStartup,
      '你的信息': renderMyInfo, '你的电子邮件和账户': renderAccounts, '登录选项': renderSignin, '家庭和其他用户': renderFamily,
      '日期和时间': renderDateTime, '区域': renderRegion, '语言': renderLang, '语音': renderVoice,
      'Xbox Game Bar': renderGamebar, '游戏模式': renderGameMode, '游戏栏': renderGamebar,
      '位置': renderPrivacy, '麦克风': renderMic, '常规': renderGeneral,
      'Windows 更新': renderUpdate, 'Windows 安全中心': renderSecurity, '恢复': renderRecovery, '开发者选项': renderDev,
      '支持作者': renderActivation
    };
    let cur = (args && args.page && (args.page === '查找设置' || pages[args.page] || SET_NAV.some(g => g.items.some(it => it[1] === args.page)))) ? args.page : '首页';

    function renderNav() {
      q('.uwp-nav', body).innerHTML = SET_NAV.map(g =>
        (g.group ? '<div class="nav-group">' + g.group + '</div>' : '') +
        g.items.map(it => '<div class="nav-item' + (it[1] === cur ? ' on' : '') + '" data-p="' + it[1] + '"><span class="ni">' + mdl2(it[0], 18) + '</span>' + it[1] + '</div>').join('')
      ).join('');
    }
    /* 设置搜索：按页面名称 + 关键词索引匹配，点击结果跳转到对应页面 */
    const SET_ALIAS = {
      'wifi': 'WLAN', '无线': 'WLAN', '网络': '状态', '蓝牙': '打印机和扫描仪', '亮度': '显示', '音量': '声音',
      '壁纸': '背景', '主题色': '颜色', '深色': '颜色', '锁屏': '锁屏界面', '任务栏': '任务栏',
      '时间': '日期和时间', '语言': '语言', '更新': 'Windows 更新', '安全': 'Windows 安全中心',
      '电池': '电源和睡眠', '睡眠': '电源和睡眠', '磁盘': '存储', '硬盘': '存储', '账户': '你的信息',
      '麦克风': '麦克风', '摄像头': '相机', '隐私': '位置', '游戏': '游戏模式', '鼠标': '打印机和扫描仪',
      '激活': '支持作者', '密钥': '支持作者', '产品密钥': '支持作者', '未激活': '支持作者', '正版': '支持作者', '激活windows': '支持作者', '支持作者': '支持作者', '支持': '支持作者',
      '分辨率': '显示分辨率'
    };
    function renderSearch(v) {
      const keys = Object.keys(pages);
      const kw = String(v || '').trim().toLowerCase();
      let hits = keys;
      if (kw) hits = keys.filter(k => k.toLowerCase().indexOf(kw) >= 0);
      const aliasHit = kw && SET_ALIAS[kw];
      const list = aliasHit && hits.indexOf(aliasHit) < 0 ? [aliasHit].concat(hits) : hits;
      return '<div class="uwp-h1">查找设置</div>' +
        '<div class="set-searchbar" style="margin:10px 0 16px">' + mdl2('search', 14, '#6a737b') + '<input id="set-search-input" placeholder="查找设置" value="' + esc(v || '') + '"></div>' +
        (list.length
          ? list.map(k => '<div class="card" data-goto="' + esc(k) + '"><span style="width:24px;height:24px">' + mdl2('settings', 22, '#0078d7') + '</span><div style="flex:1"><div style="font-size:13px">' + esc(k) + '</div></div>' + mdl2('chevron-right', 12, '#8a8a8a') + '</div>').join('')
          : '<div class="uwp-sub">找不到与“' + esc(v) + '”匹配的设置。</div>');
    }
    /* 个性化页面：未支持作者时整页锁定，只保留“支持作者”入口 */
    const PERSONAL_PAGES = { '背景': 1, '颜色': 1, '锁屏界面': 1, '主题': 1, '任务栏': 1 };
    function actLockBanner(what) {
      return '<div class="act-lock">' +
        '<span class="al-ic">' + mdl2('lock', 22, '#8a6d00') + '</span>' +
        '<div class="al-tx"><div class="al-t">需要支持作者</div>' +
        '<div class="al-s">' + esc(what) + '在支持作者后可用。</div></div>' +
        '<button class="btn acc" data-act="goto-act">支持作者</button></div>';
    }
    function renderContent() {
      let html = (cur === '查找设置') ? renderSearch('') : (pages[cur] || renderGeneric)();
      if (PERSONAL_PAGES[cur] && window.Activation && !Activation.isActive()) {
        html = actLockBanner('更改“' + cur + '”设置') + '<div class="act-dim">' + html + '</div>';
      }
      q('.uwp-content', body).innerHTML = html;
      syncToggles();
      afterRender();
    }
    function afterRender() {
      const si = q('#set-search-input', body);
      if (si) {
        si.addEventListener('input', () => {
          const v = si.value;
          q('.uwp-content', body).innerHTML = renderSearch(v);
          syncToggles(); afterRender2(v);
        });
        si.addEventListener('keydown', e => e.stopPropagation());
      }
      const hs = q('#home-search', body);
      if (hs) hs.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') open('查找设置'); });
      renderClock();
      refreshBgPreview();
    }
    function afterRender2(v) {
      const n = q('#set-search-input', body);
      if (n) { n.focus(); n.setSelectionRange(v.length, v.length); n.addEventListener('keydown', e => e.stopPropagation()); }
    }
    /* 为所有开关补齐持久化：有 data-key 用其，否则依据所在行文本生成 */
    function syncToggles() {
      let added = false;
      qa('[data-toggle]', body).forEach(el => {
        if (!el.dataset.key) el.dataset.key = slug(((el.closest('.card') || el).textContent || 'opt'));
        const k = el.dataset.key;
        if (OSK(k)) { el.classList.toggle('on', !!OS.get(k)); return; }
        if (Object.prototype.hasOwnProperty.call(sstore, k)) el.classList.toggle('on', !!sstore[k]);
        else { sstore[k] = el.classList.contains('on'); added = true; }
      });
      if (added) saveS();
    }
    function renderClock() { const el = q('#set-clock', body); if (el) el.textContent = new Date().toLocaleString('zh-CN'); }
    function refreshBgPreview() {
      const p = q('#bg-preview', body); if (!p) return;
      let v = OS.get('wallpaper');
      if (isCustomWallpaper() || v === 'custom') { try { v = 'url("' + localStorage.getItem('win10_custom_wallpaper') + '") center/cover'; } catch (e) { v = ''; } }
      p.style.background = v || 'url(assets/win10-hero.jpg) center/cover';
      p.style.backgroundSize = 'cover'; p.style.backgroundPosition = 'center'; p.style.backgroundRepeat = 'no-repeat';
    }
    function open(p) {
      /* 离开分辨率页时取消未确认的更改与倒计时 */
      if (cur === '显示分辨率' && p !== '显示分辨率') { stopResTimer(); pendingRes = null; }
      cur = p; renderNav(); renderContent(); q('.uwp-content', body).scrollTop = 0;
    }
    on(body, 'click', '.nav-item', (e, el) => open(el.dataset.p));
    on(body, 'click', '[data-goto]', (e, el) => open(el.dataset.goto));

    /* --- 各页面 --- */
    function card(icon, title, desc, goto, infoKey) {
      const attr = goto ? (' data-goto="' + esc(goto) + '"') : (' data-info="' + esc(title) + '" data-infokey="' + esc(infoKey || '') + '"');
      return '<div class="card"' + attr + '><span style="width:26px;height:26px">' + mdl2(icon, 26, '#0078d7') + '</span>' +
        '<div><div style="font-size:13px">' + title + '</div>' + (desc ? '<div style="font-size:11.5px;color:#6a737b;margin-top:2px">' + desc + '</div>' : '') + '</div>' +
        '<span class="spacer"></span>' + mdl2('chevron-right', 12, '#8a8a8a') + '</div>';
    }
    function toggleRow(icon, title, desc, on, key) {
      key = key || slug(title);
      const cur = tOn(key, on);
      return '<div class="card" data-row-toggle><span style="width:26px;height:26px">' + mdl2(icon, 26, '#0078d7') + '</span>' +
        '<div style="flex:1"><div style="font-size:13px">' + title + '</div>' + (desc ? '<div style="font-size:11.5px;color:#6a737b;margin-top:2px">' + desc + '</div>' : '') + '</div>' +
        '<span class="toggle' + (cur ? ' on' : '') + '" data-toggle data-key="' + esc(key) + '"></span></div>';
    }
    function renderHome() {
      return '<div class="set-banner"><div class="av">' + userAvatar() + '</div>' +
        '<div><div class="nm">' + esc(userName()) + '</div><div style="font-size:12px;opacity:.85">' + esc(userMail()) + '</div></div></div>' +
        ((window.Activation && !Activation.isActive())
          ? '<div class="act-lock" style="margin:0 0 16px"><span class="al-ic">' + mdl2('warning', 22, '#8a6d00') + '</span>' +
            '<div class="al-tx"><div class="al-t">Windows 10 专业版功能未解锁</div>' +
            '<div class="al-s">云存档、模拟器与个性化设置已锁定，关注作者后自动解锁或点此支持。</div></div>' +
            '<button class="btn acc" data-act="goto-act">支持作者</button></div>'
          : '') +
        '<div class="set-searchbar">' + mdl2('search', 14, '#6a737b') + '<input id="home-search" placeholder="查找设置"></div>' +
        '<div class="set-cat">' +
        card('desktop-screenshot', '系统', '显示、声音、通知、电源', '显示') +
        card('globe', '设备', '蓝牙、打印机、鼠标', '打印机和扫描仪') +
        card('keyboard-classic', '电话', 'Android、iPhone', '移动热点') +
        card('world', '网络和 Internet', 'WLAN、飞行模式、VPN', 'WLAN') +
        card('color', '个性化', '背景、锁屏界面、颜色', '背景') +
        card('all-apps', '应用', '卸载、默认应用、可选功能', '应用和功能') +
        card('contact', '账户', '你的账户、电子邮件、同步', '你的信息') +
        card('chat', '时间和语言', '语音、区域、日期', '日期和时间') +
        card('xbox-controller', '游戏', '游戏栏、录制、游戏模式', 'Xbox Game Bar') +
        card('location', '隐私', '位置、相机、麦克风', '位置') +
        card('sync', '更新和安全', 'Windows 更新、恢复、备份', 'Windows 更新') +
        '</div>';
    }
    /* ---- 显示分辨率：可选档位 + Windows 风格“保留/还原”确认流程 ---- */
    const RES_LIST = [
      { k: '2560x1440', w: 2560, h: 1440, label: '2560 × 1440', note: '高分辨率' },
      { k: '1920x1080', w: 1920, h: 1080, label: '1920 × 1080', note: '推荐' },
      { k: '1366x768',  w: 1366, h: 768,  label: '1366 × 768',  note: '' },
      { k: '1280x720',  w: 1280, h: 720,  label: '1280 × 720',  note: '' },
      { k: '1024x768',  w: 1024, h: 768,  label: '1024 × 768',  note: '' },
      { k: '800x600',   w: 800,  h: 600,  label: '800 × 600',   note: '' }
    ];
    let pendingRes = null, resTimer = null, resCount = 15;
    function fmtRes(k) { const r = RES_LIST.find(x => x.k === k); return r ? r.label : String(k || ''); }
    function stopResTimer() { if (resTimer) { clearInterval(resTimer); resTimer = null; } }
    function startResTimer() {
      stopResTimer(); resCount = 15;
      resTimer = setInterval(() => {
        resCount--;
        const el = q('#res-count', body);
        if (el) el.textContent = String(resCount);
        if (resCount <= 0) {
          stopResTimer(); pendingRes = null;
          renderContent();
          if (window.Shell) Shell.toast('显示', '未保留更改，显示设置已还原。', 'undo');
        }
      }, 1000);
    }
    function renderResolution() {
      const curK = OS.get('resolution') || '1920x1080';
      const showK = pendingRes || curK;
      const show = RES_LIST.find(r => r.k === showK) || RES_LIST[1];
      const pw = Math.min(320, Math.round(170 * show.w / show.h));
      const ph = Math.round(pw * show.h / show.w);
      const confirming = !!pendingRes && pendingRes !== curK;
      return '<div class="uwp-h1">显示分辨率</div>' +
        '<div class="uwp-sub">更改分辨率会调整屏幕上文本、应用和图标的显示密度。</div>' +
        '<div style="height:196px;background:linear-gradient(180deg,#1c1c1c,#2b2b2b);display:flex;align-items:center;justify-content:center;margin:10px 0 18px;border-radius:2px">' +
          '<div style="width:' + pw + 'px;height:' + ph + 'px;border:8px solid #444;background:linear-gradient(135deg,#0078d7,#00a4ef);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 14px rgba(0,0,0,.5);transition:width .25s,height .25s">' +
            '<span style="color:#fff;font-size:13px;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.5)">' + show.label + '<br><span style="font-size:10.5px;opacity:.85">' + (show.w / show.h).toFixed(2) + ' · ' + (show.k === curK ? '当前显示' : '待应用') + '</span></span>' +
          '</div></div>' +
        '<div class="uwp-h2">分辨率</div>' +
        '<div class="uwp-sub">选择分辨率，然后保留更改。1920 × 1080 为本设备推荐值。</div>' +
        '<div style="display:grid;gap:6px;margin-bottom:16px">' +
          RES_LIST.map(r => '<div class="card res-opt' + (r.k === showK ? ' on' : '') + '" data-res="' + r.k + '">' +
            '<span style="width:22px;height:22px;display:flex;align-items:center;justify-content:center">' + (r.k === showK ? mdl2('favorite-star', 18, '#0078d7') : '') + '</span>' +
            '<div style="flex:1"><div style="font-size:13px">' + r.label + (r.note ? ' <span style="font-size:11px;color:#6a737b">（' + r.note + '）</span>' : '') + '</div>' +
            '<div style="font-size:11px;color:#6a737b;margin-top:2px">' + (r.w / r.h).toFixed(2) + ' 宽高比</div></div>' +
            (r.k === curK ? '<span style="font-size:11px;color:#107c10">当前</span>' : '') + '</div>').join('') +
        '</div>' +
        (confirming
          ? '<div style="position:sticky;bottom:0;background:#fff;color:#1a1a1a;border:1px solid #c8c8c8;box-shadow:0 -2px 12px rgba(0,0,0,.15);padding:12px 14px;border-radius:2px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
              '<span style="width:22px;height:22px;display:flex">' + mdl2('warning', 22, '#8a6d00') + '</span>' +
              '<div style="flex:1;min-width:150px;font-size:12.5px"><b>是否保留这些显示设置？</b><div style="font-size:11.5px;color:#6a737b"><span id="res-count">' + resCount + '</span> 秒后自动还原</div></div>' +
              '<button class="btn acc" data-res="keep">保留更改</button>' +
              '<button class="btn" data-res="revert">还原</button></div>'
          : '<div class="uwp-sub">应用后可选择保留更改，或等待 15 秒自动还原。</div>');
    }
    function renderDisplay() {
      const b = Math.round(OS.get('brightness'));
      return '<div class="uwp-h1">显示</div>' +
        '<div style="height:180px;background:linear-gradient(180deg,#1c1c1c,#2b2b2b);display:flex;align-items:center;justify-content:center;margin-bottom:16px">' +
        '<div style="width:120px;height:78px;border:8px solid #444;background:#0a72c8;display:flex;align-items:center;justify-content:center">' +
        '<span style="color:#fff;font-size:12px">1</span></div></div>' +
        '<div class="card"><div style="flex:1"><div style="font-size:13px">更改亮度和颜色</div>' +
        '<div style="display:flex;align-items:center;gap:12px;margin-top:10px">' + mdl2('brightness', 18) +
        '<div class="slider" data-slider data-key="brightness" style="flex:1;background:#d0d0d0"><div class="fill" style="width:' + b + '%"></div><span class="knob" style="left:' + b + '%;background:#0078d7"></span></div>' +
        '<span class="bval" style="font-size:12px;width:36px;text-align:right">' + b + '%</span></div></div></div>' +
        toggleRow('night', '夜间模式', '减少蓝光，改善睡眠', false, 'night') +
        card('sort', '缩放与布局', '更改文本、应用等项目的大小', null, 'scale') +
        card('desktop-screenshot', '显示分辨率', (OS.get('resolution') ? fmtRes(OS.get('resolution')) : '1920 × 1080') + '（推荐）', '显示分辨率', 'resolution') +
        card('view', '显示方向', '横向', null, 'orientation') +
        toggleRow('bell', '在多台显示器上显示通知', '', true);
    }
    function renderNotify() {
      const quick = [['wifi', 'WLAN', 'WLAN'], ['bluetooth', '蓝牙', ''], ['airplane', '飞行模式', '飞行模式'], ['brightness', '夜间模式', ''], ['world', '投影', '投影到此电脑'], ['volume-2', '音量', '声音'], ['globe', 'VPN', ''], ['switch', '所有设置', '首页']];
      return '<div class="uwp-h1">通知和操作</div>' +
        toggleRow('bell', '获取来自应用和其他发送者的通知', '', true, 'notifications') +
        toggleRow('blocked', '在锁屏界面上显示通知', '', true) +
        toggleRow('emoji', '在锁屏界面上显示提醒和 VoIP 来电', '', false) +
        toggleRow('info', '在 Windows 欢迎使用体验中显示建议', '', true) +
        toggleRow('volume-3', '允许应用访问你的声音播放设备', '', true, 'allow-audio') +
        '<div class="uwp-h2">快速操作</div><div class="uwp-sub">选择在操作中心显示的图标</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' +
        quick.map(a => {
          const inner = mdl2(a[0], 20, '#0078d7') + '<div style="font-size:11.5px;margin-top:6px;text-align:center">' + a[1] + '</div>';
          const st = 'flex-direction:column;text-align:center;padding:14px 6px';
          if (a[1] === '夜间模式') return '<div class="card" data-act="night" style="' + st + '">' + inner + '</div>';
          if (['蓝牙', 'VPN'].indexOf(a[1]) >= 0) return '<div class="card" data-info="' + a[1] + '" data-infokey="' + a[0] + '" style="' + st + '">' + inner + '</div>';
          return '<div class="card" data-goto="' + a[2] + '" style="' + st + '">' + inner + '</div>';
        }).join('') +
        '</div>';
    }
    function renderPower() {
      return '<div class="uwp-h1">电源和睡眠</div>' +
        '<div class="card"><div><div style="font-size:13px">屏幕</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">在接通电源的情况下，经过以下时间后关闭</div></div>' +
        '<span class="spacer"></span><select style="padding:4px 8px"><option>10 分钟</option><option>15 分钟</option><option>30 分钟</option></select></div>' +
        '<div class="card"><div><div style="font-size:13px">睡眠</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">在接通电源的情况下，经过以下时间后进入睡眠状态</div></div>' +
        '<span class="spacer"></span><select style="padding:4px 8px"><option>30 分钟</option><option>1 小时</option><option>从不</option></select></div>' +
        '<div class="uwp-h2">相关设置</div>' + card('lightbulb', '其他电源设置', '更改电池节能模式、电源计划', null);
    }
    function renderStorage() {
      return '<div class="uwp-h1">存储</div>' +
        '<div style="display:flex;align-items:center;gap:20px;padding:8px 0 18px">' +
        '<div style="width:180px;height:180px;border-radius:50%;background:conic-gradient(#0078d7 0 62%, #0a72c8 62% 78%, #38b44a 78% 88%, #e0e0e0 88% 100%);position:relative">' +
        '<div style="position:absolute;inset:26px;background:#fff;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
        '<span style="font-size:22px">62%</span><span style="font-size:11.5px;color:#6a737b">已用 148 GB / 238 GB</span></div></div>' +
        '<div>' + ['应用和游戏 62 GB', '图片 21 GB', '文档 8 GB', '视频 14 GB', '系统 43 GB', '其他 8 GB']
          .map(t => '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:8px"><span style="width:10px;height:10px;background:#0078d7;border-radius:2px"></span>' + t + '</div>').join('') + '</div></div>' +
        toggleRow('clock', '存储感知', '自动释放空间', true) +
        card('folder', '在 OneDrive 上管理云存储', '释放本地空间', null, 'cloud') +
        card('hard-drive', '管理驱动器', null, null, 'drives');
    }
    function renderAbout() {
      const t = OS.all();
      const line = (k, v) => '<div style="font-size:12.5px;line-height:2;display:flex"><b style="width:150px;flex:none">' + k + '</b><span>' + esc(v) + '</span></div>';
      return '<div class="uwp-h1">关于</div>' +
        '<div class="uwp-h2">设备规格</div>' +
        line('设备名称', sstore.deviceName || HW.name) +
        line('处理器', HW.cpu + ' ' + HW.cpuSpeed) +
        line('已安装的 RAM', HW.ram + ' (15.9 GB 可用)') +
        line('设备 ID', '8F2C1A9E-4B7D-4C21-9A66-15AF32D08E10') +
        line('系统类型', '64 位操作系统，基于 x64 的处理器') +
        '<div class="uwp-h2">本机运行时信息</div>' +
        line('显示分辨率（设置）', OS.get('resolution') ? fmtRes(OS.get('resolution')) : '1920 × 1080（推荐）') +
        line('窗口分辨率', window.innerWidth + ' × ' + window.innerHeight + ' px') +
        line('屏幕分辨率', screen.width + ' × ' + screen.height + ' px（缩放 ' + Math.round(window.devicePixelRatio * 100) + '%）') +
        line('浏览器内核', (navigator.userAgent.indexOf('Mac') >= 0 ? 'macOS' : 'Windows') + ' · ' + (navigator.vendor || 'Chromium')) +
        line('当前主题', t.theme === 'dark' ? '深色' : '浅色') +
        line('强调色', t.accent) +
        line('音量 / 亮度', t.volume + '% / ' + t.brightness + '%') +
        line('已安装应用', Object.keys(APPS).length + ' 个') +
        '<div class="uwp-h2">Windows 规格</div>' +
        line('版本', 'Windows 10 专业版') +
        line('支持状态', (window.Activation && Activation.isActive()) ? '已支持作者（作者关系验证）' : '未支持') +
        line('云存档', (window.Activation && Activation.isActive()) ? '可用' : '需支持作者') +
        line('模拟器', (window.Activation && Activation.isActive()) ? '可用' : '需支持作者') +
        line('版本号', '21H2') +
        line('操作系统内部版本', '19044.1706') +
        '<div style="margin-top:22px;display:flex;gap:10px"><button class="btn" data-act="rename-pc">重命名这台电脑</button><button class="btn" data-act="sysinfo">高级系统设置</button></div>';
    }
    function renderMulti() {
      return '<div class="uwp-h1">多任务</div>' +
        toggleRow('view', '贴靠窗口', '将窗口拖到屏幕边缘即可自动贴靠', true) +
        toggleRow('desktop-screenshot', '在我贴靠窗口时显示可贴靠的内容', '', true) +
        toggleRow('tablet', '在被贴靠的窗口之间切换时调整大小', '', false) +
        '<div class="uwp-h2">虚拟桌面</div>' +
        '<div style="font-size:12.5px;line-height:2">在任务栏上的“任务视图”按钮上显示虚拟桌面：<b>所有窗口</b></div>' +
        '<div class="uwp-h2">Alt + Tab</div><div style="font-size:12.5px">按 Alt + Tab 显示：<b>所有窗口</b></div>';
    }
    function renderKeyboard() { return '<div class="uwp-h1">键盘</div>' + toggleRow('keyboard-classic', '使用屏幕键盘', '', false) + card('lightbulb', '键盘背光', '已开启', null) + '<div class="uwp-h2">相关设置</div>' + card('settings', '输入法设置', '中文（简体）- 微软拼音', null); }
    function renderCameraSet() { return '<div class="uwp-h1">相机</div>' + toggleRow('camera', '允许应用访问相机', '', true) + '<div class="uwp-sub">无法在复刻环境中访问真实摄像头。</div>' + '<div class="uwp-h2">已连接的相机</div>' + card('camera', 'HD WebCam', 'USB 视频设备', null); }
    function renderPrinters() { return '<div class="uwp-h1">打印机和扫描仪</div>' + toggleRow('print', '允许 Windows 管理默认打印机', '', true) + '<div class="uwp-h2">打印机</div>' + card('print', 'Microsoft Print to PDF', '默认打印机', null) + card('print', 'Fax', '虚拟打印机', null) + '<div style="margin-top:14px"><button class="btn">添加打印机或扫描仪</button></div>'; }
    function renderSound() { return '<div class="uwp-h1">声音</div>' + '<div class="uwp-h2">输出</div>' + card('volume-3', '扬声器 (Realtek High Definition Audio)', '默认设备', null) + '<div style="display:flex;align-items:center;gap:12px;margin-top:16px">' + mdl2('volume-1', 18) + '<div class="slider" data-slider style="flex:1;background:#d0d0d0"><div class="fill" style="width:55%"></div><span class="knob" style="left:55%;background:#0078d7"></span></div>' + mdl2('volume-3', 18) + '</div>' + '<div class="uwp-h2">输入</div>' + card('microphone', '麦克风阵列 (Realtek Audio)', '默认设备', null); }
    function renderNetStatus() { return '<div class="uwp-h1">状态</div>' + '<div class="card"><span style="width:26px;height:26px">' + mdl2('globe', 26, '#0078d7') + '</span><div><div style="font-size:13px">你已连接到 Internet</div><div style="font-size:11.5px;color:#6a737b;margin-top:2px">网络名：HomeWiFi-5G</div></div></div>' + card('wifi', '显示可用网络', null, 'WLAN') + card('info', '更改适配器选项', '以太网、WLAN', null) + card('share', '网络和共享中心', null, null); }
    function renderWlan() { return '<div class="uwp-h1">WLAN</div>' + toggleRow('wifi', 'WLAN', '已连接', true) + '<div class="uwp-sub">显示可用网络</div>' + '<div style="display:grid;gap:6px">' + [['HomeWiFi-5G', 4, '已连接, 安全'], ['Office-Guest', 3, '安全'], ['TP-LINK_2.4G', 2, '安全'], ['CMCC-FREE', 3, '开放']].map(w => '<div class="card"><span style="width:24px;height:24px">' + mdl2('wifi', 22, w[1] >= 3 ? '#0078d7' : '#9aa4ad') + '</span><div style="flex:1"><div style="font-size:13px">' + w[0] + '</div><div style="font-size:11.5px;color:#6a737b">' + w[2] + '</div></div><span>' + '▮'.repeat(w[1]) + '</span></div>').join('') + '</div>' + card('switch', '管理已知网络', null, null); }
    function renderEth() { return '<div class="uwp-h1">以太网</div>' + card('ethernet', '网络 2', 'Realtek PCIe GbE Family Controller', null) + '<div class="uwp-sub">未连接</div>' + card('info', 'IP 分配：手动', null, null); }
    function renderAirplane() { return '<div class="uwp-h1">飞行模式</div>' + toggleRow('airplane', '飞行模式', '关闭时，可使用 WLAN、蓝牙等无线通信', false); }
    function renderHotspot() { return '<div class="uwp-h1">移动热点</div>' + toggleRow('share', '与其他设备共享我的 Internet 连接', '', false) + '<div class="uwp-sub">需要先开启 WLAN 或以太网连接。</div>' + '<div class="card"><div><div style="font-size:13px">网络名称</div><div style="font-size:11.5px;color:#6a737b">DESKTOP-REPLICA10</div></div></div>' + '<div class="card"><div><div style="font-size:13px">网络密码</div><div style="font-size:11.5px;color:#6a737b">••••••••</div></div><span class="spacer"></span><button class="btn">编辑</button></div>'; }
    function renderBg() {
      /* 预览背景不在此处内联 base64（会破坏 style 属性）；由 afterRender→refreshBgPreview 用 JS 赋值 */
      return '<div class="uwp-h1">背景</div>' +
        '<div id="bg-preview" style="height:190px;background:url(assets/win10-hero.jpg) center/cover;background-size:cover;background-position:center;background-repeat:no-repeat;margin-bottom:14px;box-shadow:0 2px 10px rgba(0,0,0,.3)"></div>' +
        '<div class="card"><div style="flex:1"><div style="font-size:13px">背景</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">选择内置图片，或导入你自己的图片作为桌面背景</div></div>' +
          '<button class="btn" data-bg-import>' + mdl2('photo', 14) + ' 导入图片</button><input type="file" accept="image/*" data-bg-file style="display:none"></div>' +
        '<div class="uwp-h2">选择你的背景</div><div style="display:flex;gap:8px;flex-wrap:wrap">' +
        ['url(assets/win10-hero.jpg) center/cover', 'linear-gradient(135deg,#0078d7,#00b4d8)', 'linear-gradient(135deg,#e94b35,#f2a100)', 'linear-gradient(135deg,#107c10,#8bc34a)', 'linear-gradient(135deg,#5b2d8e,#b3391f)', 'linear-gradient(135deg,#202b36,#4b5b6b)']
          .map(b => '<div style="width:104px;height:58px;background:' + b + ';border:2px solid transparent;cursor:pointer" data-bg="' + b + '" title="应用此背景"></div>').join('') + '</div>' +
        (isCustomWallpaper() ? '<div class="uwp-sub" style="color:#107c10;margin-top:8px">' + mdl2('favorite-star', 13) + ' 当前使用你导入的图片' + '</div>' : '') +
        '<div class="uwp-h2">背景样式</div><select style="padding:5px 10px"><option>填充</option><option>适应</option><option>拉伸</option><option>平铺</option><option>居中</option></select>';
    }
    function renderColor() { return '<div class="uwp-h1">颜色</div>' + '<div class="uwp-sub">选择一种强调色</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px">' +
      ['#0078d7', '#0a72c8', '#107c10', '#8764b8', '#c239b3', '#e3008c', '#e81123', '#f7630c', '#ffb900', '#7a7574']
        .map(c => '<div style="width:40px;height:40px;background:' + c + ';cursor:pointer" data-accent="' + c + '"></div>').join('') + '</div>' +
      toggleRow('lightbulb', '透明效果', 'Windows 界面更通透', true) + toggleRow('color', '开始菜单、任务栏和操作中心使用强调色', '', true) +
      '<div class="uwp-h2">深色模式</div><select style="padding:5px 10px"><option>浅色</option><option>深色</option></select>';
    }
    function renderLockscreen() { return '<div class="uwp-h1">锁屏界面</div>' + '<div style="height:150px;background:url(assets/win10-hero.jpg) center/cover;margin-bottom:14px"></div>' + '<div class="card"><div><div style="font-size:13px">背景</div><div style="font-size:11.5px;color:#6a737b">Windows 聚焦</div></div></div>' + toggleRow('info', '在锁屏界面上显示有趣的事实、提示等内容', '', true) + toggleRow('bell', '选择在锁屏界面上显示快速状态的应用', '', true); }
    function renderThemes() { return '<div class="uwp-h1">主题</div>' + '<div class="uwp-sub">选择主题，可同时改变背景、颜色、声音等</div>' + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px">' + ['Windows 默认主题', '深色主题', '高对比度主题', '明亮主题'].map(t => '<div class="card" style="flex-direction:column;align-items:stretch;padding:0;overflow:hidden"><div style="height:88px;background:url(assets/win10-hero.jpg) center/cover"></div><div style="padding:10px 12px;font-size:12.5px">' + t + '</div></div>').join('') + '</div>'; }
    function renderTaskbarSet() { return '<div class="uwp-h1">任务栏</div>' + toggleRow('lock', '锁定任务栏', '', true) + toggleRow('desktop-screenshot', '自动隐藏任务栏', '', false) + toggleRow('user', '在桌面模式下使用小任务栏按钮', '', false) + toggleRow('tablet', '在平板模式下隐藏任务栏', '', false) + '<div class="uwp-h2">通知区域</div>' + card('globe', '选择在任务栏上显示哪些图标', null, null) + toggleRow('switch', '打开或关闭系统图标', '', true); }
    function renderApps() {
      const apps = Object.keys(APPS);
      return '<div class="uwp-h1">应用和功能</div><div class="uwp-sub">共 ' + apps.length + ' 个已安装的应用</div>' +
        apps.map(k => {
          const a = APPS[k] || {};
          const ic = APPICON[a.ic] || mdl2(a.ic || 'all-apps', 28);
          return '<div class="card"><span style="width:32px;height:32px">' + ic + '</span>' +
          '<div style="flex:1"><div style="font-size:13px">' + esc(a.title || k) + '</div><div style="font-size:11.5px;color:#6a737b">Microsoft Corporation · ' + Math.round(2 + k.length % 40) + '.4 MB</div></div>' +
          '<button class="btn" data-openapp="' + k + '">打开</button></div>';
        }).join('');
    }
    function renderDefaultApps() { return '<div class="uwp-h1">默认应用</div>' + [['浏览器', 'Microsoft Edge', 'edge'], ['电子邮件', '邮件', 'mail'], ['音乐播放器', 'Groove 音乐', 'music'], ['视频播放器', '电影和电视', 'movies'], ['照片查看器', '照片', 'photos']].map(d => '<div class="card"><span style="width:28px;height:28px">' + APPICON[d[2]] + '</span><div style="flex:1"><div style="font-size:13px">' + d[0] + '</div><div style="font-size:11.5px;color:#6a737b">' + d[1] + '</div></div>' + mdl2('chevron-right', 12, '#8a8a8a') + '</div>').join(''); }
    function renderStartup() { return '<div class="uwp-h1">启动</div><div class="uwp-sub">登录后自动启动的应用</div>' + [['Teams', true, '中'], ['OneDrive', true, '低'], ['Windows 安全中心', false, '低']].map(s => '<div class="card"><div style="flex:1"><div style="font-size:13px">' + s[0] + '</div><div style="font-size:11.5px;color:#6a737b">影响：' + s[2] + '</div></div><span class="toggle' + (s[1] ? ' on' : '') + '" data-toggle></span></div>').join(''); }
    function renderMyInfo() { return '<div class="uwp-h1">你的信息</div><div style="display:flex;gap:18px;align-items:center;padding:10px 0 20px"><div style="width:88px;height:88px;border-radius:50%;overflow:hidden">' + userAvatar() + '</div><div><div style="font-size:15px">' + esc(userName()) + '</div><div style="font-size:12px;color:#6a737b">' + esc(userMail()) + '</div><button class="btn" style="margin-top:10px">管理我的 Microsoft 账户</button></div></div>' + toggleRow('contact', '使用我的 Microsoft 账户登录到所有设备', '', true) + toggleRow('photo-2', '在照片、Skype 等应用中显示账户信息', '', true); }
    function renderSignin() { return '<div class="uwp-h1">登录选项</div>' + toggleRow('lock', '需要使用 Windows Hello 登录 Microsoft 账户', '', false) + toggleRow('keyboard-classic', 'PIN', '已设置', false) + toggleRow('lock', '密码', '已设置', false) + toggleRow('photo-2', '图片密码', '', false) + toggleRow('fingerprint', '指纹', '不可用', false); }
    function renderFamily() { return '<div class="uwp-h1">家庭和其他用户</div>' + '<div class="card"><span style="width:36px;height:36px;border-radius:50%;overflow:hidden">' + userAvatar() + '</span><div style="flex:1"><div style="font-size:13px">' + esc(userName()) + '</div><div style="font-size:11.5px;color:#6a737b">本地账户 · 管理员</div></div></div>' + '<div style="margin-top:14px"><button class="btn">+ 将其他人添加到这台电脑</button></div>'; }
    function renderDateTime() { return '<div class="uwp-h1">日期和时间</div>' + toggleRow('date-time', '自动设置时间', '时区：中国标准时间', true) + toggleRow('date-time', '自动设置时区', '', true) + '<div class="card"><div style="flex:1"><div style="font-size:13px">2026年10月17日 星期六</div><div style="font-size:11.5px;color:#6a737b">' + new Date().toLocaleTimeString('zh-CN') + '</div></div><button class="btn">更改</button></div>' + card('world', '其他日期、时间和区域设置', null, null); }
    function renderRegion() { return '<div class="uwp-h1">区域</div>' + '<div class="card"><div><div style="font-size:13px">国家或地区</div><div style="font-size:11.5px;color:#6a737b">中国</div></div></div>' + '<div class="uwp-h2">区域格式</div>' + '<div class="card"><div><div style="font-size:13px">按语言设置格式</div><div style="font-size:11.5px;color:#6a737b">中文（简体，中国）</div></div></div>' + card('calendar', '其他日期、时间和区域设置', null, null); }
    function renderLang() { return '<div class="uwp-h1">语言</div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">中文（简体，中国）</div><div style="font-size:11.5px;color:#6a737b">首选的 Windows 显示语言</div></div><button class="btn">选项</button></div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">English (United States)</div><div style="font-size:11.5px;color:#6a737b">已安装的语言包</div></div></div>' + '<div style="margin-top:14px"><button class="btn">+ 添加首选语言</button></div>'; }
    function renderGamebar() { return '<div class="uwp-h1">Xbox Game Bar</div>' + toggleRow('xbox-controller', '使用 Xbox Game Bar 录制游戏剪辑、与朋友聊天', '', true) + toggleRow('play', '打开 Xbox Game Bar 以使用控制器上的 Xbox 按钮', '', true) + '<div class="uwp-h2">键盘快捷方式</div>' + [['打开游戏栏', 'Win + G'], ['录制', 'Win + Alt + R'], ['屏幕截图', 'Win + Alt + PrtScn']].map(s => '<div class="card"><div style="flex:1;font-size:13px">' + s[0] + '</div><span style="font-size:12px;color:#6a737b">' + s[1] + '</span></div>').join(''); }
    function renderGameMode() { return '<div class="uwp-h1">游戏模式</div>' + toggleRow('play', '游戏模式', '为你的游戏提供更稳定的帧率', true) + '<div class="uwp-sub">打开游戏模式后，Windows 会将系统资源优先分配给当前运行的游戏。</div>'; }
    function renderPrivacy() { return '<div class="uwp-h1">位置</div>' + toggleRow('location', '允许应用访问你的位置信息', '', true) + toggleRow('location', '允许在此设备上使用定位服务', '', true) + '<div class="uwp-h2">选择哪些应用可以访问你的位置</div>' + [['地图', true], ['天气', true], ['照片', false], ['相机', false]].map(a => '<div class="card"><div style="flex:1;font-size:13px">' + a[0] + '</div><span class="toggle' + (a[1] ? ' on' : '') + '" data-toggle></span></div>').join(''); }
    function renderUpdate() { return '<div class="uwp-h1">Windows 更新</div>' +
      '<div class="card"><span style="width:34px;height:34px">' + mdl2('sync', 30, '#107c10') + '</span><div style="flex:1"><div style="font-size:14px">你的设备已是最新状态</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">上次检查：今天 ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + '</div></div><button class="btn acc" id="upd-check">检查更新</button></div>' +
      '<div class="uwp-h2">更新历史记录</div>' +
      [['2026-10 累积更新 (KB5043132)', '2026/10/09'], ['2026-09 累积更新 (KB5041585)', '2026/09/11'], ['适用于 Windows 10 的服务堆栈更新', '2026/08/20']]
        .map(u => '<div class="card"><span style="width:24px;height:24px">' + mdl2('shield', 22, '#0078d7') + '</span><div style="flex:1;font-size:12.5px">' + u[0] + '</div><span style="font-size:11.5px;color:#6a737b">' + u[1] + '</span></div>').join('') +
      toggleRow('clock', '在更新后向你显示何时重启', '', true) + card('info', '高级选项', '传递优化、活动时间', null);
    }
    function renderSecurity() { return '<div class="uwp-h1">Windows 安全中心</div>' + [['病毒和威胁防护', '无可用操作', 'shield'], ['防火墙和网络保护', '已启用', 'globe'], ['应用和浏览器控制', '已启用', 'code'], ['设备安全性', '已启用', 'lock'], ['账户保护', '已启用', 'contact']].map(s => '<div class="card"><span style="width:28px;height:28px">' + mdl2(s[2], 26, '#107c10') + '</span><div style="flex:1"><div style="font-size:13px">' + s[0] + '</div><div style="font-size:11.5px;color:#107c10">' + s[1] + '</div></div>' + mdl2('chevron-right', 12, '#8a8a8a') + '</div>').join(''); }
    function renderRecovery() {
      return '<div class="uwp-h1">恢复</div>' +
        '<div class="uwp-sub">重置此电脑，或使用高级启动选项。</div>' +
        '<div class="uwp-h2">重置此电脑</div>' +
        '<div class="card"><span style="width:26px;height:26px;flex:none">' + mdl2('undo', 24, '#0078d7') + '</span>' +
        '<div style="flex:1"><div style="font-size:13px">重置此电脑</div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:3px">删除所有内容并重新安装 Windows；重置后可重新完成支持</div></div>' +
        '<button class="btn" data-act="reset-pc">开始</button></div>' +
        '<div class="uwp-h2">高级启动</div>' +
        '<div class="card"><span style="width:26px;height:26px;flex:none">' + mdl2('power-button', 24, '#0078d7') + '</span>' +
        '<div style="flex:1"><div style="font-size:13px">立即重新启动</div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:3px">重启并进入高级启动选项</div></div>' +
        '<button class="btn">重新启动</button></div>' +
        '<div class="uwp-h2">返回到较早的版本</div>' +
        '<div class="card"><span style="width:26px;height:26px;flex:none">' + mdl2('back-to-window', 24, '#0078d7') + '</span>' +
        '<div style="flex:1;font-size:13px">返回到较早的版本</div><button class="btn">开始</button></div>';
    }
    function renderPhone() { return '<div class="uwp-h1">手机</div><div class="uwp-sub">将你的 Android 或 iPhone 与这台电脑连接，即可在电脑上查看照片、收发消息和接打电话。</div>' + '<div class="card"><span class="spacer"></span><button class="btn acc">+ 添加手机</button></div>' + '<div class="uwp-h2">已连接的手机</div>' + '<div class="uwp-sub">尚未添加任何手机。</div>'; }
    function renderSound() { return '<div class="uwp-h1">声音</div>' + '<div class="uwp-h2">输出</div>' + '<div class="card" data-openapp="音量" style="cursor:default"><span style="width:26px;height:26px">' + mdl2('volume-2', 24, '#0078d7') + '</span><div style="flex:1"><div style="font-size:13px">扬声器（Realtek High Definition Audio）</div><div style="font-size:11.5px;color:#6a737b;margin-top:2px">默认设备</div></div></div>' + '<div class="uwp-h2">输入</div>' + '<div class="card"><span style="width:26px;height:26px">' + mdl2('microphone', 24, '#0078d7') + '</span><div style="flex:1"><div style="font-size:13px">麦克风阵列（高清音频）</div><div style="font-size:11.5px;color:#6a737b;margin-top:2px">默认设备</div></div></div>' + '<div class="uwp-h2">相关设置</div>' + card('settings', '声音控制面板', '选择播放与录音设备', null) + card('bell', '声音设置疑难解答', null, null); }
    function renderAccounts() { return '<div class="uwp-h1">你的电子邮件和账户</div>' + '<div class="card"><span style="width:34px;height:34px;border-radius:50%;overflow:hidden">' + AVATAR + '</span><div style="flex:1"><div style="font-size:13px">student@outlook.com</div><div style="font-size:11.5px;color:#6a737b">Microsoft 账户</div></div><button class="btn">管理</button></div>' + '<div class="uwp-h2">电子邮件、日历和联系人账户</div>' + '<div class="card"><span style="width:26px;height:26px">' + mdl2('mail', 24, '#0078d7') + '</span><div style="flex:1"><div style="font-size:13px">添加 Outlook.com 账户</div></div></div>' + '<div style="margin-top:14px"><button class="btn">+ 添加工作或学校账户</button></div>' + toggleRow('sync', '允许应用访问你的账户信息', '', true); }
    function renderProject() { return '<div class="uwp-h1">投影到此电脑</div><div class="uwp-sub">当你在其他设备上打开投影时，这台电脑会接收并显示画面。</div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">某些 Windows 和 Android 设备可以投影到这台电脑</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">在需要时向你请求投影</div></div></div>' + '<div class="card"><div style="flex:1;font-size:13px">要求 PIN 才能配对</div><span class="toggle" data-toggle></span></div>' + '<div class="uwp-h2">相关设置</div>' + card('settings', '投影设置', '更改投影到此电脑的可用性', null) + card('info', '关于投影到此电脑', null, null); }
    function renderVoice() { return '<div class="uwp-h1">语音</div><div class="uwp-sub">选择 Windows 用于识别你的语音的语言。</div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">语音语言</div><div style="font-size:11.5px;color:#6a737b;margin-top:2px">中文（简体，中国）</div></div><button class="btn">更改</button></div>' + toggleRow('microphone', '在线语音识别', '使用云端服务提高识别准确率', true) + '<div class="uwp-h2">语音包</div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">中文（简体）语音包</div><div style="font-size:11.5px;color:#6a737b">已安装</div></div></div>'; }
    function renderMic() { return '<div class="uwp-h1">麦克风</div>' + toggleRow('microphone', '允许应用访问你的麦克风', '', true) + '<div class="uwp-h2">选择哪些应用可以访问你的麦克风</div>' + [['相机', true], ['录音机', true], ['语音助手', true], ['团队', false]].map(a => '<div class="card"><div style="flex:1;font-size:13px">' + a[0] + '</div><span class="toggle' + (a[1] ? ' on' : '') + '" data-toggle></span></div>').join(''); }
    function renderGeneral() { return '<div class="uwp-h1">常规</div>' + toggleRow('sync', '在设置应用中显示建议的内容', '', true) + toggleRow('globe', '在设置应用中显示网站内容', '', true) + toggleRow('info', '自动下载更新', '', false) + '<div class="uwp-h2">隐私</div>' + card('lock', '隐私设置', '位置、相机、麦克风等权限', null); }
    function renderDev() { return '<div class="uwp-h1">开发者选项</div><div class="uwp-sub">面向开发人员的高级设置，普通用户建议保持默认。</div>' + '<div class="card"><div style="flex:1"><div style="font-size:13px">开发人员模式</div><div style="font-size:11.5px;color:#6a737b;margin-top:3px">允许安装未签名的应用并启用调试功能</div></div><span class="toggle" data-toggle></span></div>' + toggleRow('code', '更改设备以安装来自任意来源的应用', '推荐仅从 Microsoft Store 安装应用', false) + toggleRow('bug', '使用开发人员功能', '', false) + '<div class="uwp-h2">设备发现与远程调试</div>' + toggleRow('devices-2', '启用设备发现', '', false) + toggleRow('network-tower', '启用远程调试', '', false); }
    /* --- 支持作者（作者关系验证后解锁个性化与云存档） --- */
    function renderActivation() {
      const a = (window.Activation ? Activation.info() : { status: 'inactive', edition: 'Windows 10 专业版', at: 0, up: 'LING不道' });
      const on = a.status === 'active';
      const self = !!(on && a.via === 'author-self');
      const when = a.at ? new Date(a.at).toLocaleString('zh-CN', { hour12: false }) : '';
      const up = a.up || 'LING不道';
      const feat = (name, desc, ok) => '<div class="act-feat"><span class="af-ic">' + mdl2(ok ? 'check-mark' : 'lock', 15, ok ? '#107c10' : '#8a6d00') + '</span>' +
        '<div class="af-tx"><b>' + name + '</b><span>' + desc + '</span></div>' +
        '<em class="' + (ok ? 'ok' : 'off') + '">' + (ok ? '已启用' : '需支持') + '</em></div>';
      return '<div class="uwp-h1">支持作者</div>' +
        '<div class="act-hero ' + (on ? 'ok' : 'warn') + '">' +
        '<span class="ah-ic">' + mdl2(on ? 'check-mark' : 'warning', 26, on ? '#107c10' : '#a4262c') + '</span>' +
        '<div><div class="ah-t">Windows 10 专业版 ' + (on ? '已支持作者' : '未支持作者') + '</div>' +
        '<div class="ah-s">' + (self
          ? '已识别作者本人 · 无需关注，专业版功能已直接解锁'
          : on ? '支持时间：' + esc(when) + ' · 专业版功能已解锁'
          : '关注本作品作者即可支持作者，解锁云存档、模拟器与个性化设置') + '</div></div></div>' +
        '<div class="uwp-h2">支持方式</div>' +
        '<div class="card">' +
        '<span style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:#f4f4f4" id="act-up-av"><img src="assets/brand/ling-up.jpg?v=20261117l" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:13px" id="act-up-name">' + esc(up) + '</div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:2px" id="act-up-desc">作品作者 · 用于验证作者关系</div></div>' +
        (on
          ? '<span class="act-badge-ok">' + mdl2('check-mark', 13, '#107c10') + '已支持</span>'
          : '<button class="btn acc" data-act="act-run">验证支持</button>') +
        '</div>' +
        '<div class="act-status' + (on ? ' ok' : '') + '" id="act-page-status">' + (self
          ? '当前用户为作品作者本人，所有功能已自动放行，无需关注或验证。'
          : on ? '当前已支持作者，无需再次操作。'
          : '关注本作品作者即可支持：可点“验证支持”立即校验，系统也会自动检测关注状态并在关注后自动解锁。') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
        '<button class="btn" data-act="act-open">打开作者主页</button>' +
        '<button class="btn" data-act="act-recheck">重新验证</button>' +
        '</div>' +
        '<div class="uwp-h2">专业版功能</div>' +
        feat('云存档', 'OneDrive 自动备份、云端恢复与跨设备同步', on) +
        feat('Wine 模拟器', 'Wine-Assembly：浏览器内运行 Windows 98 程序', on) +
        feat('个性化设置', '桌面背景、强调色、锁屏界面与主题', on) +
        '<div class="uwp-h2">支持状态</div>' +
        '<div class="act-kv"><b>版本</b><span>Windows 10 专业版</span></div>' +
        '<div class="act-kv"><b>支持状态</b><span>' + (on ? '已支持作者' : '未支持作者') + '</span></div>' +
        '<div class="act-kv"><b>支持渠道</b><span>' + (self ? '作者本人（免关注直达）' : on ? '作者关系验证' : '尚未支持') + '</span></div>' +
        '<div class="act-kv"><b>云存档</b><span>' + (on ? '可用 · 已连接云存储' : '不可用 · 需支持作者') + '</span></div>' +
        '<div class="act-kv"><b>模拟器</b><span>' + (on ? '可用 · Wine-Assembly' : '不可用 · 需支持作者') + '</span></div>' +
        '<div class="act-kv"><b>最近校验</b><span>' + (on && when ? esc(when) : '——') + '</span></div>' +
        '<div class="uwp-h2">说明</div>' +
        '<div class="uwp-sub" style="margin:0">关注本作品作者即可支持作者，系统会定时自动检测关注状态，检测到后无需手动操作即刻生效。校验仅读取关注关系，不会获取你的 UID、登录令牌或其他账号信息。云存档保存在哔哩哔哩 Toy 云存储中，未支持作者时更改只暂存在本机，支持后自动补传。模拟器基于开源项目 Wine-Assembly（MIT），以 iframe 内嵌其官方在线版、未修改或分发其源码，应用窗口内可查看完整开源声明。本页为作品内的模拟界面，不涉及真实系统授权。</div>';
    }
    function renderGeneric() { return '<div class="uwp-h1">' + cur + '</div><div class="uwp-sub">此页面的设置项均为可交互的界面演示。</div>' + toggleRow('info', '启用 ' + cur, '', true) + card('settings', '更多设置', null, null); }

    function bindContent() {
      on(q('.uwp-content', body), 'click', '[data-toggle]', (e, el) => el.classList.toggle('on'));
      on(q('.uwp-content', body), 'click', '[data-slider]', (e, el) => {
        const r = el.getBoundingClientRect(); const p = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
        q('.fill', el).style.width = p + '%'; q('.knob', el).style.left = p + '%';
      });
      on(q('.uwp-content', body), 'click', '[data-openapp]', (e, el) => WM.open(el.dataset.openapp));
      on(q('.uwp-content', body), 'click', '[data-bg]', (e, el) => {
        if (window.Activation && !Activation.isActive()) { Activation.require('桌面背景'); return; }
        const v = el.dataset.bg;
        try { localStorage.removeItem('win10_custom_wallpaper'); localStorage.removeItem('win10_wallpaper_is_custom'); } catch (e) {}
        OS.set('wallpaper', v);
        applyWallpaperCss(v);
        renderContent(); refreshBgPreview();
      });
      /* 导入自己的图片作为壁纸 */
      on(q('.uwp-content', body), 'click', '[data-bg-import]', () => {
        if (window.Activation && !Activation.isActive()) { Activation.require('桌面背景'); return; }
        const fi = q('[data-bg-file]', body); if (fi) fi.click();
      });
      on(q('.uwp-content', body), 'change', '[data-bg-file]', (e, el) => {
        if (window.Activation && !Activation.isActive()) { Activation.require('桌面背景'); el.value = ''; return; }
        const f = el.files && el.files[0]; if (!f) return;
        importWallpaper(f, (ok, msg) => {
          if (window.Shell) Shell.toast('背景', ok ? ('已导入并应用壁纸（' + msg + '）') : msg, ok ? 'photo-2' : 'warning');
          renderContent(); refreshBgPreview();
        });
        el.value = '';
      });
      on(q('.uwp-content', body), 'click', '[data-accent]', (e, el) => {
        if (window.Activation && !Activation.isActive()) { Activation.require('强调色'); return; }
        OS.set('accent', el.dataset.accent);
      });
      /* 支持作者 */
      on(q('.uwp-content', body), 'click', '[data-act="goto-act"]', () => open('支持作者'));
      on(q('.uwp-content', body), 'click', '[data-act="reset-pc"]', () => { if (window.Shell) Shell.resetSystem(); });
      on(q('.uwp-content', body), 'click', '[data-act="act-open"]', () => { if (window.Activation) Activation.openUp(); });
      on(q('.uwp-content', body), 'click', '[data-act="act-run"]', (e, el) => activateFromPage(el, false));
      on(q('.uwp-content', body), 'click', '[data-act="act-recheck"]', (e, el) => activateFromPage(el, true));
      /* 显示分辨率：选择候选 → 保留 / 还原 */
      on(q('.uwp-content', body), 'click', '.res-opt', (e, el) => {
        const k = el.dataset.res;
        pendingRes = k; startResTimer(); renderContent();
      });
      on(q('.uwp-content', body), 'click', '[data-res="keep"]', () => {
        if (pendingRes) { OS.set('resolution', pendingRes); if (window.Shell) Shell.toast('显示', '显示分辨率已设置为 ' + fmtRes(pendingRes) + '。', 'desktop-screenshot'); }
        stopResTimer(); pendingRes = null; renderContent();
      });
      on(q('.uwp-content', body), 'click', '[data-res="revert"]', () => {
        stopResTimer(); pendingRes = null; renderContent();
        if (window.Shell) Shell.toast('显示', '已还原显示设置。', 'undo');
      });
      on(q('.uwp-content', body), 'click', '#upd-check', () => {
        const upd = q('#upd-check', body);
        if (!upd) return;
        upd.textContent = '正在检查…';
        setTimeout(() => { upd.textContent = '检查更新'; Shell.toast('Windows 更新', '你的设备已是最新状态。', 'sync'); }, 1600);
      });
    }
    /* 验证支持：SDK 校验作者关系 → 通过则写入已支持 */
    let actBusy = false;
    async function activateFromPage(btn, recheckOnly) {
      if (!window.Activation || actBusy) return;
      const st = q('#act-page-status', body);
      if (Activation.isActive() && !recheckOnly) { open('支持作者'); return; }
      actBusy = true;
      if (btn) { btn.disabled = true; btn.textContent = '正在校验…'; }
      if (st) { st.className = 'act-status'; st.textContent = '正在验证…'; }
      const r = await Activation.activate();
      actBusy = false;
      if (btn) btn.disabled = false;
      if (r.ok) {
        Shell.toast('已支持作者', '关注验证通过，云存档、模拟器与个性化设置已全部解锁。', 'unlock');
      } else {
        if (btn) btn.textContent = recheckOnly ? '重新验证' : '验证支持';
        if (st) { st.className = 'act-status bad'; st.textContent = r.text; }
        if (recheckOnly) Shell.toast('支持作者', r.text, 'warning');
      }
    }
    renderNav(); renderContent();
    bindContent();
    /* 供外部（通知 / 其他应用）跳转到指定设置页 */
    window.openSettingsPage = function (p) { if (p && (p === '查找设置' || pages[p])) open(p); };
    if (window.Activation) {
      Activation.onChange(() => { if (cur === '支持作者' || PERSONAL_PAGES[cur]) renderContent(); });
    }
  }
};

/* ===========================================================
   4. 计算器
   =========================================================== */
APPS.calculator = {
  title: '计算器', ic: 'calculator', w: 340, h: 520, cls: 'app-calc', barBg: '#e6e6e6', barFg: '#1a1a1a', single: true,
  render(body, api) {
    const store = loadAppData('calculator', { history: [] });
    let history = Array.isArray(store.history) ? store.history.slice(0, 20) : [];
    const saveHist = () => saveAppData('calculator', { history: history.slice(0, 20) });

    body.innerHTML =
      '<div class="calc-wrap">' +
        '<div class="calc-head"><button class="uwp-ham">' + mdl2('global-nav-button', 16) + '</button><span class="t">标准</span>' +
        '<span class="spacer" style="flex:1"></span><span class="calc-mode" style="font-size:11px;color:#6a737b">记忆：空</span></div>' +
        '<div class="calc-mem">' +
          '<span data-m="MC">MC</span><span data-m="MR" class="dis">MR</span>' +
          '<span data-m="M+">M+</span><span data-m="M-">M-</span><span data-m="MS">MS</span><span data-m="M▾">M▾</span>' +
        '</div>' +
        '<div class="calc-disp"><div class="calc-expr"></div><div class="calc-num">0</div></div>' +
        '<div class="calc-keys"></div>' +
      '</div>';
    const keys = [['%', 'fn'], ['CE', 'fn'], ['C', 'fn'], ['⌫', 'fn'],
                  ['⅟x', 'fn'], ['x²', 'fn'], ['²√x', 'fn'], ['÷', 'fn'],
                  ['7', 'num'], ['8', 'num'], ['9', 'num'], ['×', 'fn'],
                  ['4', 'num'], ['5', 'num'], ['6', 'num'], ['−', 'fn'],
                  ['1', 'num'], ['2', 'num'], ['3', 'num'], ['+', 'fn'],
                  ['±', 'num'], ['0', 'num'], ['.', 'num'], ['=', 'eq']];
    q('.calc-keys', body).innerHTML = keys.map(k => '<div class="ck ' + k[1] + '" data-k="' + k[0] + '">' + k[0] + '</div>').join('');
    let disp = '0', expr = '', acc = null, op = null, fresh = true, mem = null;
    function upd() {
      q('.calc-num', body).textContent = disp;
      q('.calc-expr', body).textContent = expr;
      const mr = q('[data-m="MR"]', body);
      mr.classList.toggle('dis', mem == null);
      q('.calc-mode', body).textContent = '记忆：' + (mem == null ? '空' : mem);
    }
    function calc(a, b, o) { a = +a; b = +b; return o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? (b === 0 ? NaN : a / b) : b; }
    function fmt(n) { if (!isFinite(n)) return '结果未定义'; const s = Math.round(n * 1e12) / 1e12; return String(s); }
    function record(ex, r) {
      if (r === '结果未定义') return;
      history.unshift(ex + ' = ' + r);
      history = history.slice(0, 20);
      saveHist();
    }
    function press(k) {
      if (/^[0-9]$/.test(k)) { disp = (fresh || disp === '0') ? k : (disp.length < 16 ? disp + k : disp); fresh = false; }
      else if (k === '.') { if (fresh) { disp = '0.'; fresh = false; } else if (!disp.includes('.')) disp += '.'; }
      else if (k === 'C') { disp = '0'; expr = ''; acc = null; op = null; fresh = true; }
      else if (k === 'CE') { disp = '0'; fresh = true; }
      else if (k === '⌫') { disp = disp.length > 1 ? disp.slice(0, -1) : '0'; }
      else if (k === '±') { disp = disp.startsWith('-') ? disp.slice(1) : '-' + disp; }
      else if (['+', '−', '×', '÷'].includes(k)) {
        if (op && !fresh) { acc = fmt(calc(acc, disp, op)); disp = acc; } else acc = acc == null ? disp : acc;
        expr = fmt(acc) + ' ' + k; op = k; fresh = true; disp = fmt(acc);
      } else if (k === '=') {
        if (op != null) { const r = fmt(calc(acc, disp, op)); const ex = fmt(acc) + ' ' + op + ' ' + disp; expr = ex + ' ='; disp = r; record(ex, r); acc = null; op = null; fresh = true; }
      } else if (k === '⅟x') { const ex = '1/(' + disp + ')'; disp = fmt(1 / +disp); expr = ex; fresh = true; }
      else if (k === 'x²') { const ex = 'sqr(' + disp + ')'; disp = fmt((+disp) * (+disp)); expr = ex; record(ex, disp); fresh = true; }
      else if (k === '²√x') { const ex = '√(' + disp + ')'; disp = fmt(Math.sqrt(+disp)); expr = ex; record(ex, disp); fresh = true; }
      else if (k === '%') { const ex = disp + '%'; disp = fmt((+disp) / 100); expr = ex; fresh = true; }
      else if (k === 'MC') { mem = null; Shell.toast('计算器', '已清除记忆。', 'calculator'); }
      else if (k === 'MR') { if (mem != null) { disp = mem; fresh = true; } }
      else if (k === 'MS') { mem = disp; Shell.toast('计算器', '已保存到记忆：' + mem, 'calculator'); }
      else if (k === 'M+') { mem = fmt((mem == null ? 0 : +mem) + +disp); fresh = true; Shell.toast('计算器', '记忆：' + mem, 'calculator'); }
      else if (k === 'M-') { mem = fmt((mem == null ? 0 : +mem) - +disp); fresh = true; Shell.toast('计算器', '记忆：' + mem, 'calculator'); }
      else if (k === 'M▾') { const r = q('[data-m="M▾"]', body).getBoundingClientRect(); Shell.menu(r.left, r.bottom + 2, history.length ? history.map(h => ({ label: h, icon: 'calculator', dis: true })) : [{ label: '记忆列表为空', icon: 'calculator', dis: true }]); return; }
      upd();
    }
    on(body, 'click', '.ck', (e, el) => press(el.dataset.k));
    on(body, 'click', '[data-m]', (e, el) => press(el.dataset.m));
    q('.uwp-ham', body).addEventListener('click', () => Shell.dialog('关于计算器', '标准计算器\n\n支持鼠标点击与键盘输入：\n数字 0-9、+ - * /、Enter 或 = 求值\nEsc 清除(C)、Backspace 退格、% 百分比\nR 倒数、Q 平方、S 平方根\nM 记忆键支持 MC/MR/MS/M+/M-。'));
    /* 键盘输入：仅当本窗口为活动窗口时响应 */
    function onKey(e) {
      if (!api.el.classList.contains('active') || !document.body.contains(body)) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const k = e.key;
      const map = { Enter: '=', '=': '=', Escape: 'C', Backspace: '⌫', Delete: 'CE',
                    '+': '+', '-': '−', '*': '×', '/': '÷', '%': '%', '.': '.', ',': '.',
                    r: '⅟x', R: '⅟x', q: 'x²', Q: 'x²', s: '²√x', S: '²√x' };
      if (/^[0-9]$/.test(k)) { e.preventDefault(); press(k); return; }
      if (map[k]) { e.preventDefault(); press(map[k]); }
    }
    document.addEventListener('keydown', onKey);
    upd();
  }
};

/* ===========================================================
   5. 记事本
   =========================================================== */
APPS.notepad = {
  title: '无标题 - 记事本', ic: 'notepad', w: 760, h: 560, cls: 'app-notepad', barBg: '#f0f0f0',
  render(body, api, args) {
    let file = (args && args.file) || null;
    body.innerHTML =
      '<div class="np-menu">' +
        ['文件', '编辑', '格式', '查看', '帮助'].map(m => '<span data-m="' + m + '">' + m + '</span>').join('') +
      '</div>' +
      '<textarea class="np-area" spellcheck="false"></textarea>' +
      '<div class="np-status"><span class="pos">第 1 行，第 1 列</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>';
    const ta = q('.np-area', body);
    let saved = String((file && file.content) || '');
    ta.value = saved;

    function title() { api.setTitle((file ? file.name : '无标题') + (ta.value !== saved ? '*' : '') + ' - 记事本'); }
    title();

    function updPos() {
      const s = ta.value.slice(0, ta.selectionStart);
      const ln = s.split('\n').length, col = s.length - s.lastIndexOf('\n');
      q('.pos', body).textContent = '第 ' + ln + ' 行，第 ' + col + ' 列';
    }
    ta.addEventListener('input', updPos);
    ta.addEventListener('keyup', updPos);
    ta.addEventListener('click', updPos);

    let autoT = null;
    function commit() { saved = ta.value; if (file) saveFileContent(file, ta.value); title(); }
    ta.addEventListener('input', () => { title(); clearTimeout(autoT); autoT = setTimeout(commit, 600); });

    function saveAs() {
      const input = prompt('另存为', file ? file.name : '新建文本文档.txt');
      if (!input) return;
      const name = input.indexOf('.') >= 0 ? input : input + '.txt';
      const ext = extOf(name) || 'txt';
      const nm = uniqueName(FS_DOCS.children, name.replace(/\.[^.]+$/, ''), ext);
      FS_DOCS.children = FS_DOCS.children || [];
      FS_DOCS.children.push(FILE(nm, ext, '0 KB', nowStr(), ta.value));
      file = FS_DOCS.children[FS_DOCS.children.length - 1];
      saveFileContent(file, ta.value);
      title();
      Shell.toast('记事本', '已保存“' + file.name + '”到“文档”文件夹。', 'notepad');
    }
    function save() {
      if (!file) { saveAs(); return; }
      commit();
      if (window.Cloud && Cloud.saveNow) Cloud.saveNow();
      Shell.toast('记事本', '已保存“' + file.name + '”。', 'notepad');
    }

    const menus = {
      '文件': [['新建', 'Ctrl+N'], ['打开…', 'Ctrl+O'], ['保存', 'Ctrl+S'], ['另存为…', 'Ctrl+Shift+S'], ['-'], ['页面设置…', ''], ['打印…', 'Ctrl+P'], ['-'], ['退出', '']],
      '编辑': [['撤销', 'Ctrl+Z'], ['剪切', 'Ctrl+X'], ['复制', 'Ctrl+C'], ['粘贴', 'Ctrl+V'], ['删除', 'Del'], ['-'], ['查找…', 'Ctrl+F'], ['替换…', 'Ctrl+H'], ['-'], ['全选', 'Ctrl+A'], ['时间/日期', 'F5']],
      '格式': [['自动换行', ''], ['字体…', '']],
      '查看': [['缩放', '›'], ['状态栏', '']],
      '帮助': [['查看帮助', ''], ['关于记事本', '']]
    };
    on(body, 'click', '.np-menu > span', (e, el) => {
      qa('.menu-pop', body).forEach(x => x.remove());
      const items = menus[el.dataset.m] || [];
      const r = el.getBoundingClientRect();
      const pop = h('<div class="menu-pop" style="left:' + (r.left - body.getBoundingClientRect().left - 4) + 'px;top:' + (r.bottom - body.getBoundingClientRect().top) + 'px">' +
        items.map(i => i[0] === '-' ? '<div class="s"></div>' : '<div class="m" data-a="' + i[0] + '"><span>' + i[0] + '</span><span class="k">' + i[1] + '</span></div>').join('') + '</div>');
      body.appendChild(pop);
      on(pop, 'click', '.m', (ev, it) => {
        const a = it.dataset.a;
        if (a === '退出') api.close();
        else if (a === '全选') ta.select();
        else if (a === '时间/日期') { ta.value += new Date().toLocaleString('zh-CN') + ' '; commit(); }
        else if (a === '新建') { file = null; ta.value = ''; saved = ''; title(); }
        else if (a === '保存') save();
        else if (a === '另存为…') saveAs();
        else if (a === '自动换行') { ta.style.whiteSpace = ta.style.whiteSpace === 'pre' ? 'pre-wrap' : 'pre'; }
        else Shell.toast('记事本', '“' + a + '”仅为界面演示。', 'notepad');
        pop.remove();
      });
      setTimeout(() => document.addEventListener('mousedown', function once() { pop.remove(); document.removeEventListener('mousedown', once); }), 10);
    });
    ta.addEventListener('keydown', e => {
      e.stopPropagation();
      const k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); if (e.shiftKey) saveAs(); else save(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'n') { e.preventDefault(); file = null; ta.value = ''; saved = ''; title(); }
    });
    setTimeout(() => ta.focus(), 60);
  }
};

/* ===========================================================
   6. 画图
   =========================================================== */
/* ===========================================================
   6. 画图 —— 可用的画图（画笔/形状/区域填充/撤销重做/导出PNG）
   =========================================================== */
APPS.paint = {
  title: '无标题 - 画图', ic: 'paint', w: 1120, h: 730, cls: 'app-paint', barBg: '#f5f6f7',
  render(body, api) {
    const PALETTE = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
                     '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7'];
    const W = 1000, H = 600;
    /* 无对应 MDL2 字形的工具用手绘矢量，保持清晰 */
    function ti(n) {
      const P = {
        pencil: '<path d="M4 20l4.5-1 11-11-3.5-3.5L5 15.5z"/><path d="M14.5 5.5l3.5 3.5"/>',
        eraser: '<path d="M8 19l-4-4 9-9 7 7-9 9z"/><path d="M4 21h16"/>',
        fill: '<path d="M6 12l6-6 6 6-6 6z"/><path d="M19 15.5c1.2 1.7 1.8 2.7 1.8 3.6a1.8 1.8 0 01-3.6 0c0-.9.6-1.9 1.8-3.6z"/>',
        dropper: '<path d="M13 4l7 7-2.5 2.5-2-2-6.5 6.5-3-3 6.5-6.5-2-2z"/><path d="M5 19l-2 2"/>',
        line: '<path d="M4 20L20 4"/><circle cx="4" cy="20" r="2"/><circle cx="20" cy="4" r="2"/>',
        rect: '<rect x="4" y="6" width="16" height="12"/>',
        ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6"/>'
      };
      return '<svg viewBox="0 0 24 24" style="width:19px;height:19px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round">' + (P[n] || '') + '</svg>';
    }
    const TOOLS = [
      { id: 'brush', name: '画笔', ic: () => mdl2('brush', 19) },
      { id: 'pencil', name: '铅笔', ic: () => ti('pencil') },
      { id: 'eraser', name: '橡皮擦', ic: () => ti('eraser') },
      { id: 'fill', name: '油漆桶', ic: () => ti('fill') },
      { id: 'dropper', name: '取色器', ic: () => ti('dropper') },
      { id: 'line', name: '直线', ic: () => ti('line') },
      { id: 'rect', name: '矩形', ic: () => ti('rect') },
      { id: 'ellipse', name: '椭圆', ic: () => ti('ellipse') },
      { id: 'text', name: '文字', ic: () => mdl2('text-box', 19) }
    ];
    const toolBtn = t => '<button class="pt2-tool" data-tool="' + t.id + '" title="' + t.name + '"><span class="ic">' + t.ic() + '</span><span class="lb">' + t.name + '</span></button>';
    const cmdBtn = (act, ic, label) => '<button class="pt2-cmd" data-act="' + act + '" title="' + label + '">' + mdl2(ic, 18) + '<span>' + label + '</span></button>';

    body.innerHTML =
      '<div class="pt2-app">' +
        '<div class="pt-ribbon pt2-ribbon">' +
          '<div class="ex-tabs"><span class="ex-tab" data-tab="文件">文件</span><span class="ex-tab on" data-tab="主页">主页</span><span class="ex-tab" data-tab="查看">查看</span></div>' +
          '<div class="pt2-tools">' +
            '<div class="pt2-group">' +
              cmdBtn('paste', 'paste', '粘贴') + cmdBtn('cut', 'cut', '剪切') + cmdBtn('copy', 'copy', '复制') +
            '</div><div class="pt2-sep"></div>' +
            '<div class="pt2-group pt2-toolgroup">' + TOOLS.map(toolBtn).join('') + '</div>' +
            '<div class="pt2-sep"></div>' +
            '<div class="pt2-group">' +
              '<div class="pt2-brush"><div class="pt2-brushprev"><span id="pt2-line"></span></div>' +
                '<input type="range" class="pt2-size" min="1" max="40" value="3" title="笔刷粗细"><b class="pt2-sizev">3</b></div>' +
              '<label class="pt2-chk"><input type="checkbox" id="pt2-fillshape"> 填充形状</label>' +
            '</div><div class="pt2-sep"></div>' +
            '<div class="pt2-group">' +
              '<div class="pt2-colors">' +
                '<div class="pt2-csw"><span class="pt2-c1" title="颜色 1（左键）"></span><span class="pt2-c2" title="颜色 2（右键/橡皮）"></span></div>' +
                '<div class="pt2-palette">' + PALETTE.map(c => '<i class="pt2-sw" data-c="' + c + '" style="background:' + c + '" title="' + c + '"></i>').join('') + '</div>' +
                '<div class="pt2-custom"><label title="自定义颜色 1"><input type="color" class="pt2-color1" value="#000000">自定1</label>' +
                  '<label title="自定义颜色 2"><input type="color" class="pt2-color2" value="#ffffff">自定2</label></div>' +
              '</div>' +
            '</div><div class="pt2-sep"></div>' +
            '<div class="pt2-group">' +
              cmdBtn('undo', 'undo', '撤销') + cmdBtn('redo', 'redo', '重做') + cmdBtn('clear', 'delete', '清除') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="pt-body"><div class="pt-canvas-wrap"><canvas class="pt-canvas" width="' + W + '" height="' + H + '"></canvas></div></div>' +
        '<div class="pt2-status"><span class="pt2-st-tool">铅笔</span><span class="pt2-sep2"></span>' +
          '<span class="pt2-st-pos">就绪</span><span class="pt2-spacer"></span>' +
          '<span>' + W + ' × ' + H + ' 像素</span><span class="pt2-sep2"></span><span class="pt2-st-zoom">100%</span></div>' +
      '</div>';

    const cv = q('.pt-canvas', body), ctx = cv.getContext('2d', { willReadFrequently: true });
    let tool = 'pencil', color = '#000000', color2 = '#ffffff', size = 3, zoom = 1;
    let drawing = false, lastPt = null, startPt = null, base = null;
    let history = [], hIdx = -1, currentName = '无标题';
    let clipboard = null;

    function snapshot() { return ctx.getImageData(0, 0, W, H); }
    function restore(img) { ctx.putImageData(img, 0, 0); }
    function white() { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
    function commit() {
      history = history.slice(0, hIdx + 1);
      history.push(snapshot());
      if (history.length > 24) history.shift();
      hIdx = history.length - 1;
      updHist();
    }
    function updHist() {
      const u = q('[data-act="undo"]', body), r = q('[data-act="redo"]', body);
      if (u) u.disabled = hIdx <= 0;
      if (r) r.disabled = hIdx >= history.length - 1;
    }
    function undo() { if (hIdx > 0) { hIdx--; restore(history[hIdx]); updHist(); } }
    function redo() { if (hIdx < history.length - 1) { hIdx++; restore(history[hIdx]); updHist(); } }
    function clearCanvas() { white(); commit(); }

    function hexRgb(hex) {
      const h = String(hex).replace('#', '');
      return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
    }
    /* 真·区域填充：扫描连通的同色像素 */
    function floodFill(px, py, hex) {
      const x0 = px | 0, y0 = py | 0;
      if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      const si = (y0 * W + x0) * 4;
      const tr = d[si], tg = d[si + 1], tb = d[si + 2], ta = d[si + 3];
      const [fr, fg, fb] = hexRgb(hex);
      if (tr === fr && tg === fg && tb === fb) return;
      const seen = new Uint8Array(W * H), stack = [y0 * W + x0];
      while (stack.length) {
        const p = stack.pop();
        if (p < 0 || p >= W * H || seen[p]) continue;
        seen[p] = 1;
        const i = p * 4;
        if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
        d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
        const cx = p % W, cy = (p / W) | 0;
        if (cx > 0) stack.push(p - 1);
        if (cx < W - 1) stack.push(p + 1);
        if (cy > 0) stack.push(p - W);
        if (cy < H - 1) stack.push(p + W);
      }
      ctx.putImageData(img, 0, 0);
    }

    function pos(e) {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    function setTool(id) {
      tool = id;
      qa('.pt2-tool', body).forEach(x => x.classList.toggle('on', x.dataset.tool === id));
      const t = TOOLS.find(x => x.id === id);
      q('.pt2-st-tool', body).textContent = t ? t.name : id;
      cv.style.cursor = id === 'dropper' ? 'copy' : (id === 'text' ? 'text' : 'crosshair');
    }
    function setColor(c, which) {
      if (which === 2) { color2 = c; q('.pt2-c2', body).style.background = c; q('.pt2-color2', body).value = c; }
      else { color = c; q('.pt2-c1', body).style.background = c; q('.pt2-color1', body).value = /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000'; }
    }
    function brushStyle() {
      ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    }
    function drawShape(from, to) {
      restore(base);
      brushStyle();
      ctx.strokeStyle = color; ctx.fillStyle = color;
      ctx.beginPath();
      if (tool === 'line') { ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); }
      else if (tool === 'rect') {
        const x = Math.min(from.x, to.x), y = Math.min(from.y, to.y), w = Math.abs(to.x - from.x), h = Math.abs(to.y - from.y);
        if (q('#pt2-fillshape', body).checked) ctx.rect(x, y, w, h);
        else ctx.rect(x, y, w, h);
      } else if (tool === 'ellipse') {
        const cx = (from.x + to.x) / 2, cy = (from.y + to.y) / 2;
        ctx.ellipse(cx, cy, Math.abs(to.x - from.x) / 2, Math.abs(to.y - from.y) / 2, 0, 0, Math.PI * 2);
      }
      if (q('#pt2-fillshape', body).checked && tool !== 'line') ctx.fill(); else ctx.stroke();
    }
    function insertText(p) {
      const t = prompt('输入文字：', '');
      if (t == null || t === '') return;
      ctx.fillStyle = color;
      ctx.font = 'bold ' + Math.max(14, size * 6) + 'px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(t, p.x, p.y);
      commit();
    }

    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (cv.setPointerCapture && e.pointerId != null) { try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
      const p = pos(e), useAlt = e.button === 2;
      q('.pt2-st-pos', body).textContent = Math.round(p.x) + ', ' + Math.round(p.y);
      if (tool === 'dropper') {
        const d = ctx.getImageData(p.x | 0, p.y | 0, 1, 1).data;
        const hex = '#' + [d[0], d[1], d[2]].map(n => n.toString(16).padStart(2, '0')).join('');
        setColor(hex, useAlt ? 2 : 1);
        setTool('brush');
        Shell.toast('画图', '已吸取颜色 ' + hex.toUpperCase(), 'color');
        return;
      }
      if (tool === 'fill') { floodFill(p.x, p.y, useAlt ? color2 : color); commit(); return; }
      if (tool === 'text') { if (!useAlt) insertText(p); return; }
      base = snapshot();
      drawing = true; lastPt = p; startPt = p;
      if (tool === 'line' || tool === 'rect' || tool === 'ellipse') { drawShape(startPt, p); }
      else {
        brushStyle();
        ctx.strokeStyle = useAlt ? color2 : color;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, ctx.lineWidth / 2), 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      }
    });
    cv.addEventListener('pointermove', e => {
      const p = pos(e);
      q('.pt2-st-pos', body).textContent = Math.round(p.x) + ', ' + Math.round(p.y);
      if (!drawing) return;
      e.preventDefault();
      if (tool === 'line' || tool === 'rect' || tool === 'ellipse') { drawShape(startPt, p); return; }
      brushStyle();
      ctx.strokeStyle = e.buttons === 2 ? color2 : color;
      ctx.beginPath(); ctx.moveTo(lastPt.x, lastPt.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      lastPt = p;
    });
    const endDraw = () => { if (drawing) { drawing = false; base = null; commit(); } };
    cv.addEventListener('pointerup', endDraw);
    cv.addEventListener('pointercancel', endDraw);
    cv.addEventListener('pointerleave', endDraw);

    function setZoom(z) { zoom = z; cv.style.width = (W * z) + 'px'; cv.style.height = (H * z) + 'px'; q('.pt2-st-zoom', body).textContent = Math.round(z * 100) + '%'; }

    function pngData() { try { return cv.toDataURL('image/png'); } catch (e) { return ''; } }
    function save(as) {
      const baseName = as ? (prompt('另存为（文件名）', currentName) || '').trim() : currentName;
      if (as && !baseName) return;
      const name = uniqueName(FS_PICS.children, (baseName || '画图作品').replace(/\.[^.]+$/, ''), 'png');
      const data = pngData();
      const f = FILE(name, 'png', Math.round(data.length * 0.75) + ' B', nowStr(), data);
      FS_PICS.children = FS_PICS.children || [];
      FS_PICS.children.push(f);
      saveFileContent(f, data);
      VFS.touch();
      currentName = name.replace(/\.[^.]+$/, '');
      api.setTitle(currentName + ' - 画图');
      if (window.Cloud && Cloud.saveNow) Cloud.saveNow();
      Shell.toast('画图', '已保存“' + name + '”到“图片”文件夹。', 'save');
    }
    function exportPng() {
      const data = pngData();
      if (!data) return;
      downloadUrl(data, (currentName || '画图作品') + '.png');
      Shell.toast('画图', '已导出 PNG 图片。', 'download');
    }
    function importImage() {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const fr = new FileReader();
        fr.onload = () => {
          const img = new Image();
          img.onload = () => {
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
            const s = Math.min(W / img.width, H / img.height, 1);
            const w = img.width * s, h = img.height * s;
            ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
            commit();
            currentName = (file.name || '图片').replace(/\.[^.]+$/, '');
            api.setTitle(currentName + ' - 画图');
          };
          img.src = fr.result;
        };
        fr.readAsDataURL(file);
      };
      inp.click();
    }
    function newDoc() {
      currentName = '无标题'; api.setTitle(currentName + ' - 画图');
      white(); history = []; hIdx = -1; commit();
    }

    qa('.pt2-tool', body).forEach(x => x.addEventListener('click', () => setTool(x.dataset.tool)));
    on(body, 'click', '.pt2-cmd', (e, el) => {
      const a = el.dataset.act;
      if (a === 'undo') undo();
      else if (a === 'redo') redo();
      else if (a === 'clear') clearCanvas();
      else if (a === 'copy') { clipboard = snapshot(); Shell.toast('画图', '已复制画布内容。', 'copy'); }
      else if (a === 'cut') { clipboard = snapshot(); clearCanvas(); Shell.toast('画图', '已剪切画布内容。', 'cut'); }
      else if (a === 'paste') { if (clipboard) { restore(clipboard); commit(); Shell.toast('画图', '已粘贴画布内容。', 'paste'); } else Shell.toast('画图', '剪贴板为空。', 'paste'); }
    });
    on(body, 'click', '.pt2-sw', (e, el) => setColor(el.dataset.c, 1));
    q('.pt2-color1', body).addEventListener('input', e => setColor(e.target.value, 1));
    q('.pt2-color2', body).addEventListener('input', e => setColor(e.target.value, 2));
    q('.pt2-size', body).addEventListener('input', e => {
      size = +e.target.value; q('.pt2-sizev', body).textContent = size;
      const ln = q('#pt2-line', body); ln.style.width = size + 'px'; ln.style.height = Math.max(1, Math.min(12, size)) + 'px';
    });
    on(body, 'click', '.ex-tab', (e, el) => {
      const t = el.dataset.tab, r = el.getBoundingClientRect();
      qa('.ex-tab', body).forEach(x => x.classList.toggle('on', x === el));
      if (t === '主页') { el.classList.remove('on'); q('[data-tab="主页"]', body).classList.add('on'); return; }
      if (t === '文件') Shell.menu(r.left, r.bottom + 2, [
        { label: '新建', icon: 'text-document', act: newDoc },
        { label: '从文件导入图片…', icon: 'open-file', act: importImage },
        { label: '打开（图片文件夹）', icon: 'folder', act: () => WM.open('explorer', { args: { node: FS_PICS } }) },
        { sep: true },
        { label: '保存', icon: 'save', act: () => save(false) },
        { label: '另存为…', icon: 'save-as', act: () => save(true) },
        { label: '导出为 PNG', icon: 'download', act: exportPng },
        { sep: true },
        { label: '撤销', icon: 'undo', act: undo },
        { label: '重做', icon: 'redo', act: redo },
        { label: '清除图像', icon: 'delete', act: clearCanvas },
        { sep: true },
        { label: '退出', icon: 'chrome-close', act: () => api.close() }
      ]);
      else if (t === '查看') Shell.menu(r.left, r.bottom + 2, [
        { label: '放大 (150%)', icon: 'zoom-in', act: () => setZoom(1.5) },
        { label: '缩小 (75%)', icon: 'zoom-out', act: () => setZoom(0.75) },
        { label: '实际大小 (100%)', icon: 'grid-view-large', act: () => setZoom(1) },
        { sep: true },
        { label: '全屏查看', icon: 'full-screen', act: () => { const w = api.el; if (w) w.classList.toggle('maximized'); } }
      ]);
    });
    /* 键盘快捷键：Ctrl+Z/Y/S，B/E/G/I/L/R/O/T 切换工具 */
    body.addEventListener('keydown', e => {
      const c = e.ctrlKey || e.metaKey;
      if (c && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (c && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (c && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); return; }
      if (!c && e.target.tagName !== 'INPUT') {
        const k = e.key.toLowerCase();
        const map = { b: 'brush', p: 'pencil', e: 'eraser', g: 'fill', i: 'dropper', l: 'line', r: 'rect', o: 'ellipse', t: 'text' };
        if (map[k]) setTool(map[k]);
      }
    });
    body.tabIndex = 0;

    setTool('pencil'); setColor('#000000', 1); setColor('#ffffff', 2);
    const ln = q('#pt2-line', body); ln.style.width = size + 'px'; ln.style.height = Math.max(1, Math.min(12, size)) + 'px';
    white(); history = []; hIdx = -1; commit();
    api.setTitle('无标题 - 画图');
  }
};

/* ===========================================================
   7. 照片
   =========================================================== */
APPS.photos = {
  title: '照片', ic: 'photos', w: 980, h: 680, cls: 'app-photos', barBg: '#202020', barFg: '#fff', single: true,
  render(body, api, args) {
    const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    const samples = [
      { n: 'Windows 10', s: 'assets/win10-hero.jpg' },
      { n: '山脉', s: 'assets/photos/mountain.jpg' },
      { n: '落日', s: 'assets/photos/sunset.jpg' },
      { n: '森林', s: 'assets/photos/forest.jpg' },
      { n: '城市', s: 'assets/photos/city.jpg' }
    ];
    /* 由画图保存 / 资源管理器双击打开的文件作为当前图片注入 */
    let fileRef = args && args.file && args.file.content ? args.file : null;
    const images = samples.slice();
    if (fileRef) {
      const c = String(fileRef.content);
      const src = c.indexOf('data:') === 0 ? c : (c.indexOf('<svg') >= 0 ? svgUrl(c) : c);
      images.unshift({ n: fileRef.name, s: src, file: fileRef });
    }

    const store = loadAppData('photos', { favorites: [] });
    let favorites = Array.isArray(store.favorites) ? store.favorites.slice() : [];
    const saveFav = () => saveAppData('photos', { favorites: favorites });
    const FILTERS = ['none', 'grayscale(1)', 'sepia(.8)', 'invert(1)', 'brightness(1.25) contrast(1.15)'];
    const FNAMES = ['原图', '黑白', '怀旧', '反色', '增强'];
    let idx = 0, zoom = 1, rot = 0, filt = 0, playing = false, timer = null;

    const cbtn = (act, ico, title) => '<div class="c" data-c="' + act + '" title="' + title + '">' + mdl2(ico, 16, '#fff') + '</div>';
    body.innerHTML =
      '<div class="uwp dark" style="background:#202020">' +
        '<div class="ph-head"><div class="h" data-nav="menu">' + mdl2('global-nav-button', 16) + '</div><span style="font-size:15px">照片</span><span class="spacer"></span>' +
        '<div class="h" data-nav="fav">' + mdl2('favorite-star', 16) + '</div><div class="h" data-nav="edit">' + mdl2('edit', 16) + '</div>' +
        '<div class="h" data-nav="share">' + mdl2('share', 16) + '</div><div class="h" data-nav="more">' + mdl2('more', 16) + '</div></div>' +
        '<div class="ph-stage"><img class="ph-img">' +
          '<div class="ph-ctrl">' + cbtn('prev', 'back', '上一张') + cbtn('play', 'play', '幻灯片') + cbtn('next', 'forward', '下一张') +
          '<span style="width:1px;background:rgba(255,255,255,.3);margin:4px"></span>' +
          cbtn('zoom-out', 'zoom-out', '缩小') + cbtn('zoom-in', 'zoom-in', '放大') +
          cbtn('rot-l', 'undo', '向左旋转') + cbtn('rot-r', 'redo', '向右旋转') + '</div>' +
        '</div>' +
        '<div class="ph-strip"></div>' +
      '</div>';
    const strip = q('.ph-strip', body);
    images.forEach((s, i) => {
      const d = document.createElement('div');
      d.className = 'ph-thumb'; d.dataset.i = i;
      const im = document.createElement('img'); im.src = s.s;
      d.appendChild(im); strip.appendChild(d);
    });
    const cap = document.createElement('div');
    cap.style.cssText = 'width:150px;color:#9aa4ad;font-size:12px;padding-left:6px';
    strip.appendChild(cap);

    function applyTx() {
      const img = q('.ph-img', body);
      img.style.transform = 'scale(' + zoom + ') rotate(' + rot + 'deg)';
      img.style.filter = FILTERS[filt];
    }
    function updateFav() {
      const on = favorites.includes(images[idx].n);
      q('[data-nav="fav"]', body).innerHTML = mdl2(on ? 'favorite-star-fill' : 'favorite-star', 16, on ? '#ffb900' : '');
    }
    function show(i) {
      idx = ((i % images.length) + images.length) % images.length;
      zoom = 1; rot = 0;
      q('.ph-img', body).src = images[idx].s;
      applyTx();
      qa('.ph-thumb', body).forEach((t, k) => t.classList.toggle('on', +t.dataset.i === idx));
      cap.textContent = images[idx].n + '（' + (idx + 1) + ' / ' + images.length + '）' + (FILTERS[filt] !== 'none' ? ' · ' + FNAMES[filt] : '');
      updateFav();
    }
    function setPlay(on) {
      playing = on;
      q('[data-c="play"]', body).innerHTML = mdl2(on ? 'pause' : 'play', 16, '#fff');
      clearInterval(timer);
      if (on) timer = setInterval(() => { if (!document.body.contains(body)) { clearInterval(timer); return; } show(idx + 1); }, 2600);
    }

    on(body, 'click', '.ph-thumb', (e, el) => show(+el.dataset.i));
    on(body, 'click', '[data-c]', (e, el) => {
      const c = el.dataset.c;
      if (c === 'prev') show(idx - 1);
      else if (c === 'next') show(idx + 1);
      else if (c === 'play') setPlay(!playing);
      else if (c === 'zoom-in') { zoom = Math.min(4, +(zoom + 0.25).toFixed(2)); applyTx(); }
      else if (c === 'zoom-out') { zoom = Math.max(0.25, +(zoom - 0.25).toFixed(2)); applyTx(); }
      else if (c === 'rot-l') { rot -= 90; applyTx(); }
      else if (c === 'rot-r') { rot += 90; applyTx(); }
    });
    on(body, 'click', '[data-nav]', (e, el) => {
      const a = el.dataset.nav;
      if (a === 'fav') {
        const n = images[idx].n, i = favorites.indexOf(n);
        if (i >= 0) { favorites.splice(i, 1); Shell.toast('照片', '已取消收藏。', 'favorite-star'); }
        else { favorites.push(n); Shell.toast('照片', '已收藏“' + n + '”。', 'favorite-star-fill'); }
        saveFav(); updateFav();
      } else if (a === 'edit') {
        filt = (filt + 1) % FILTERS.length; applyTx();
        cap.textContent = images[idx].n + '（' + (idx + 1) + ' / ' + images.length + '） · ' + FNAMES[filt];
        Shell.toast('照片', '滤镜：' + FNAMES[filt], 'edit');
      } else if (a === 'share') {
        Shell.dialog('共享', '将“' + images[idx].n + '”共享给联系人。\n\n在此复刻环境中，共享操作会在操作中心生成一条通知。',
          { buttons: [{ label: '共享到邮件', act: () => Shell.toast('照片', '已通过“邮件”应用共享。', 'mail') }, { label: '取消' }] });
      } else if (a === 'more') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left - 60, r.bottom + 2, [
          { label: '设为背景', icon: 'desktop-screenshot', act: () => {
              if (window.Activation && !Activation.isActive()) { Activation.require('桌面背景'); return; }
              OS.set('wallpaper', images[idx].s); applyWallpaperCss(images[idx].s); Shell.toast('照片', '已将“' + images[idx].n + '”设为桌面背景。', 'photo-2');
            } },
          { label: '播放幻灯片', icon: 'play', act: () => setPlay(true) },
          { label: '旋转', icon: 'redo', act: () => { rot += 90; applyTx(); } },
          { sep: true },
          { label: '复制', icon: 'copy', act: () => Shell.toast('照片', '已复制图片。', 'copy') },
          { label: '属性', icon: 'info', act: () => Shell.dialog('属性 - ' + images[idx].n, '名称：' + images[idx].n + '\n类型：图像\n尺寸：' + (images[idx].file ? (images[idx].file.size || '—') : '自动') + '\n来源：' + (images[idx].file ? '本地文件' : '示例图库')) }
        ]);
      } else if (a === 'menu') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.bottom + 2, images.map((im, i) => ({ label: (i === idx ? '● ' : '') + im.n, icon: 'photo', act: () => show(i) }))
          .concat([{ sep: true }, { label: '全部播放', icon: 'play', act: () => setPlay(true) }]));
      }
    });
    function onKey(e) {
      if (!api.el.classList.contains('active') || !document.body.contains(body)) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
      else if (e.key === '+' || e.key === '=') { zoom = Math.min(4, +(zoom + 0.25).toFixed(2)); applyTx(); }
      else if (e.key === '-') { zoom = Math.max(0.25, +(zoom - 0.25).toFixed(2)); applyTx(); }
      else if (e.key === ' ') { e.preventDefault(); setPlay(!playing); }
    }
    document.addEventListener('keydown', onKey);
    api.setTitle('照片');
    if (fileRef) show(0);
    else if (args && args.name) { const k = images.findIndex(s => s.n === args.name || args.name.indexOf(s.n) === 0); show(k >= 0 ? k : 0); }
    else show(0);
  }
};

/* ===========================================================
   8. Microsoft Store
   =========================================================== */
APPS.store = {
  title: 'Microsoft Store', ic: 'store', w: 1020, h: 680, single: true,
  render(body, api) {
    const CATALOG = [
      { name: 'Spotify', ic: 'spotify', cat: '音乐', price: '免费', rating: '★★★★★', tag: '流媒体音乐' },
      { name: 'Xbox', ic: 'xbox', cat: '游戏', price: '免费', rating: '★★★★☆', tag: '游戏与社交' },
      { name: 'Netflix', ic: 'movies', cat: '娱乐', price: '免费', rating: '★★★★★', tag: '影视订阅' },
      { name: 'OneNote', ic: 'onenote', cat: '生产力', price: '免费', rating: '★★★★☆', tag: '数字笔记' },
      { name: 'Teams', ic: 'teams', cat: '生产力', price: '免费', rating: '★★★★☆', tag: '团队协作' },
      { name: 'Word', ic: 'word', cat: '生产力', price: '付费', rating: '★★★★☆', tag: '文档处理' },
      { name: 'Excel', ic: 'excel', cat: '生产力', price: '付费', rating: '★★★★☆', tag: '电子表格' },
      { name: 'PowerPoint', ic: 'powerpoint', cat: '生产力', price: '付费', rating: '★★★★☆', tag: '演示文稿' },
      { name: 'Outlook', ic: 'outlook', cat: '生产力', price: '免费', rating: '★★★★☆', tag: '邮件与日历' },
      { name: 'Skype', ic: 'skype', cat: '社交', price: '免费', rating: '★★★☆☆', tag: '即时通讯' },
      { name: 'Maps', ic: 'maps', cat: '导航', price: '免费', rating: '★★★★☆', tag: '地图导航' },
      { name: 'Weather', ic: 'weather', cat: '生活', price: '免费', rating: '★★★★☆', tag: '天气预报' },
      { name: 'Groove 音乐', ic: 'groove', cat: '音乐', price: '免费', rating: '★★★★☆', tag: '音乐播放' },
      { name: 'Solitaire', ic: 'solitaire', cat: '游戏', price: '免费', rating: '★★★★★', tag: '纸牌游戏' }
    ];
    let installed = (loadAppData('store', null) || {}).installed || [];
    if (!Array.isArray(installed)) installed = [];
    const saveStore = () => saveAppData('store', { installed: installed.slice() });

    let nav = '首页', term = '';
    const installing = {};

    body.innerHTML =
      '<div class="uwp">' +
        '<div class="st-head"><div class="uwp-ham" data-head="menu">' + mdl2('global-nav-button', 16) + '</div>' +
        '<span style="font-size:15px;font-weight:600">Microsoft Store</span>' +
        '<div class="st-search">' + mdl2('search', 14, '#5f6368') + '<input id="store-search" placeholder="搜索应用、游戏、电影等"></div>' +
        '<span class="spacer"></span><div class="uwp-ham" data-head="account">' + mdl2('contact', 16) + '</div><div class="uwp-ham" data-head="more">' + mdl2('more', 16) + '</div></div>' +
        '<div class="uwp-body"><div class="uwp-nav">' +
          [['home', '首页'], ['xbox-controller', '游戏'], ['video', '电影和电视'], ['music-note', '音乐'], ['all-apps', '应用'], ['library', '我的软件库'], ['download', '下载和更新']]
            .map((n, i) => '<div class="nav-item' + (i === 0 ? ' on' : '') + '" data-nav="' + n[1] + '"><span class="ni">' + mdl2(n[0], 18) + '</span>' + n[1] + '</div>').join('') +
        '</div><div class="uwp-content" style="padding-top:14px"></div></div></div>';
    const content = q('.uwp-content', body);

    function card(it) {
      const inst = installed.includes(it.name);
      return '<div class="st-card"><span class="si">' + (APPICON[it.ic] || APPICON.folder) + '</span>' +
        '<div style="flex:1"><div class="sn">' + esc(it.name) + '</div><div class="sp">' + it.cat + ' · ' + it.price + '</div>' +
        '<div class="sr">' + it.rating + ' · ' + it.tag + '</div>' +
        '<div class="st-pill" data-get="' + esc(it.name) + '" style="cursor:pointer">' + (inst ? '已安装' : '获取') + '</div></div></div>';
    }
    function libRow(n, mode) {
      const it = CATALOG.find(x => x.name === n) || { ic: 'store', cat: '应用' };
      return '<div class="card"><span style="width:36px;height:36px">' + (APPICON[it.ic] || APPICON.folder) + '</span>' +
        '<div style="flex:1"><div style="font-size:13px">' + esc(n) + '</div><div style="font-size:11.5px;color:#6a737b">' + it.cat + ' · Microsoft Corporation</div></div>' +
        (mode === 'update' ? '<button class="btn" data-update="' + esc(n) + '">更新</button>'
                           : '<button class="btn acc" data-open="' + esc(n) + '">打开</button><button class="btn" data-remove="' + esc(n) + '">卸载</button>') + '</div>';
    }
    function listFor() {
      if (nav === '游戏') return CATALOG.filter(i => i.cat === '游戏');
      if (nav === '电影和电视') return CATALOG.filter(i => i.cat === '娱乐');
      if (nav === '音乐') return CATALOG.filter(i => i.cat === '音乐');
      if (nav === '应用') return CATALOG.filter(i => ['生产力', '社交', '导航', '生活'].includes(i.cat));
      return CATALOG;
    }
    function renderContent() {
      if (nav === '我的软件库') {
        content.innerHTML = '<div class="uwp-h1">我的软件库</div><div class="uwp-sub">已安装 ' + installed.length + ' 个应用</div>' +
          (installed.length ? installed.map(n => libRow(n, 'open')).join('') : '<div class="uwp-sub">还没有安装任何应用，前往首页点击“获取”即可安装。</div>');
        return;
      }
      if (nav === '下载和更新') {
        content.innerHTML = '<div class="uwp-h1">下载和更新</div><div class="uwp-sub">管理已安装应用的更新</div>' +
          (installed.length ? installed.map(n => libRow(n, 'update')).join('') : '<div class="uwp-sub">没有需要更新的应用。</div>');
        return;
      }
      let list = listFor();
      if (term) list = CATALOG.filter(i => i.name.toLowerCase().indexOf(term.toLowerCase()) >= 0 || i.cat.indexOf(term) >= 0);
      content.innerHTML =
        (nav === '首页' ? '<div class="st-hero"><div><div class="t">本季精选推荐</div><div class="s">发现出色的应用、游戏与影视内容</div>' +
          '<button class="btn acc" data-hero="应用" style="margin-top:14px">立即查看</button></div></div>' : '') +
        '<div class="uwp-h2">' + (nav === '首页' ? '本周热门' : nav) + '</div>' +
        (list.length ? '<div class="st-grid">' + list.map(card).join('') + '</div>' : '<div class="uwp-sub">未找到与“' + esc(term) + '”相关的应用或游戏。</div>');
    }
    function install(name) {
      if (installed.includes(name)) { Shell.toast('Microsoft Store', '“' + name + '”已经安装。', 'store'); return; }
      if (installing[name]) return;
      installing[name] = true;
      let pct = 0;
      const iv = setInterval(() => {
        if (!document.body.contains(body)) { clearInterval(iv); return; }
        pct = Math.min(100, pct + 7 + Math.round(Math.random() * 16));
        const p = q('[data-get="' + name + '"]', body);
        if (p) p.textContent = pct >= 100 ? '已安装' : ('安装中 ' + pct + '%');
        if (pct >= 100) {
          clearInterval(iv); installing[name] = false;
          if (!installed.includes(name)) { installed.push(name); saveStore(); }
          Shell.toast('Microsoft Store', '“' + name + '”已安装完成。', 'store');
          if (nav === '我的软件库' || nav === '下载和更新') renderContent();
        }
      }, 200);
    }
    function openApp(name) {
      const it = CATALOG.find(x => x.name === name); const id = it && it.ic;
      if (id && window.APPS && APPS[id]) WM.open(id);
      else Shell.dialog('打开应用', '正在启动“' + name + '”…\n\n该应用在复刻环境中以独立窗口运行。');
    }

    on(body, 'click', '.nav-item', (e, el) => {
      nav = el.dataset.nav;
      qa('.nav-item', body).forEach(x => x.classList.toggle('on', x === el));
      renderContent();
    });
    on(body, 'click', '[data-get]', (e, el) => install(el.dataset.get));
    on(body, 'click', '[data-open]', (e, el) => openApp(el.dataset.open));
    on(body, 'click', '[data-remove]', (e, el) => {
      const n = el.dataset.remove;
      Shell.dialog('卸载 ' + n, '确定要卸载“' + n + '”吗？', { buttons: [
        { label: '卸载', act: () => { installed = installed.filter(x => x !== n); saveStore(); renderContent(); Shell.toast('Microsoft Store', '已卸载“' + n + '”。', 'store'); } },
        { label: '取消' }] });
    });
    on(body, 'click', '[data-update]', (e, el) => {
      el.textContent = '更新中…';
      setTimeout(() => { el.textContent = '已是最新'; Shell.toast('Microsoft Store', '“' + el.dataset.update + '”已是最新版本。', 'store'); }, 1200);
    });
    on(body, 'click', '[data-hero]', (e, el) => { nav = el.dataset.hero; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === nav)); renderContent(); });
    on(body, 'click', '[data-head]', (e, el) => {
      const a = el.dataset.head, r = el.getBoundingClientRect();
      if (a === 'menu') Shell.menu(r.left, r.bottom + 2, [
        { label: '首页', icon: 'home', act: () => { nav = '首页'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '首页')); renderContent(); } },
        { label: '全部应用', icon: 'all-apps', act: () => { nav = '应用'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '应用')); renderContent(); } },
        { label: '我的软件库', icon: 'library', act: () => { nav = '我的软件库'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '我的软件库')); renderContent(); } },
        { sep: true },
        { label: '设置', icon: 'settings', act: () => WM.open('settings') }
      ]);
      else if (a === 'account') Shell.dialog('账户', userName() + '\n' + userMail() + '\n\n已安装 ' + installed.length + ' 个应用。');
      else Shell.menu(r.left - 60, r.bottom + 2, [
        { label: '我的软件库', icon: 'library', act: () => { nav = '我的软件库'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '我的软件库')); renderContent(); } },
        { label: '下载和更新', icon: 'download', act: () => { nav = '下载和更新'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '下载和更新')); renderContent(); } },
        { label: '购买历史记录', icon: 'list', act: () => Shell.dialog('购买历史记录', '目前没有购买记录。') }
      ]);
    });
    const si = q('#store-search', body);
    if (si) {
      si.addEventListener('input', () => {
        term = si.value.trim();
        if (term && nav !== '首页' && nav !== '应用' && nav !== '音乐' && nav !== '游戏' && nav !== '电影和电视') {
          nav = '首页'; qa('.nav-item', body).forEach(x => x.classList.toggle('on', x.dataset.nav === '首页'));
        }
        renderContent();
      });
      si.addEventListener('keydown', e => e.stopPropagation());
    }
    renderContent();
  }
};

/* ===========================================================
   9. 任务管理器
   =========================================================== */
APPS.taskmgr = {
  title: '任务管理器', ic: 'taskmgr', w: 900, h: 620, cls: 'app-tm', barBg: '#f0f0f0',
  render(body, api) {
    /* 常驻的系统进程（复刻环境中的固定基线） */
    const SYS = [
      { name: 'Windows 资源管理器', ic: 'folder', cpu: 2.6, mem: 88 },
      { name: '服务主机: 本地系统', ic: 'settings', cpu: 0.4, mem: 32 },
      { name: '桌面窗口管理器', ic: 'settings', cpu: 1.8, mem: 64 },
      { name: 'Antimalware Service Executable', ic: 'defender', cpu: 2.1, mem: 148 },
      { name: '音频设备图形隔离', ic: 'settings', cpu: 0.2, mem: 22 },
      { name: '运行时 broker', ic: 'settings', cpu: 0.1, mem: 14 }
    ];
    let curTab = 0, selected = null, flat = [];
    let cpuHist = Array.from({ length: 80 }, (_, i) => 10 + Math.abs(Math.sin(i / 6)) * 18);
    const SERVICES = [['AppXSvc', '正在运行'], ['AudioSrv', '正在运行'], ['BITS', '已停止'], ['Dhcp', '正在运行'], ['Dnscache', '正在运行'], ['Spooler', '正在运行'], ['WSearch', '正在运行']];
    const STARTUP = [['Microsoft Teams', '中', true], ['OneDrive', '低', true], ['Windows 安全中心', '低', false]];

    const NAV = [['进程', 'task-list'], ['性能', 'line'], ['应用历史记录', 'clock'], ['启动', 'play'],
      ['用户', 'people'], ['详细信息', 'list'], ['服务', 'server']];
    body.innerHTML =
      '<div class="tm-topbar">' +
        '<div class="tm-menu">' + ['文件', '选项', '查看', '帮助'].map(m => '<span data-m="' + m + '">' + m + '</span>').join('') + '</div>' +
        '<div class="tm-search">' + mdl2('search', 13, '#666') + '<input placeholder="输入搜索词进行筛选" spellcheck="false"></div>' +
      '</div>' +
      '<div class="tm-shell">' +
        '<div class="tm-side">' +
          NAV.map((t, i) => '<div class="tm-nav' + (i === 0 ? ' on' : '') + '" data-tab="' + i + '">' + mdl2(t[1], 16) + '<span>' + t[0] + '</span></div>').join('') +
          '<div class="tm-side-foot"><div class="tm-nav" data-runnew>' + mdl2('add', 16) + '<span>运行新任务</span></div></div>' +
        '</div>' +
        '<div class="tm-work">' +
          '<div class="tm-content"></div>' +
          '<div class="tm-statusbar">' +
            '<span>进程: <b class="sb-proc">0</b></span>' +
            '<span>CPU: <b class="sb-cpu">0%</b></span>' +
            '<span>内存: <b class="sb-mem">0%</b></span>' +
            '<span>磁盘: <b class="sb-disk">0%</b></span>' +
            '<span>网络: <b class="sb-net">0%</b></span>' +
          '</div>' +
          '<div class="tm-actionbar"><button class="btn" data-end>结束任务</button></div>' +
        '</div>' +
      '</div>';

    /* 真实进程 = 当前打开的窗口 + 系统基线进程 */
    function winProcs() {
      return WM.all().filter(w => !w.closing).map(w => ({
        name: w.title || w.appId, icon: (APPS[w.appId] && APPS[w.appId].ic) || 'settings',
        win: w.el, cpu: 0.6 + Math.random() * 2, mem: 40 + Math.random() * 90
      }));
    }
    function buildFlat() {
      flat = winProcs().concat(SYS.map(s => ({ name: s.name, icon: s.ic, cpu: s.cpu, mem: s.mem, win: null })));
      return flat;
    }
    const sum = (arr, k) => arr.reduce((a, p) => a + p[k], 0);
    function iconFor(p) { return APPICON[p.icon] || mdl2(p.icon || 'settings', 16); }
    const COL = 'width:36%|width:14%|width:14%|width:16%|width:12%|flex:1';
    function cols(s) { return s.split('|').map(x => '<div class="c" style="' + x + '">'); }
    function cells(vals) { return vals.map((v, i) => '<div class="c c' + i + '" style="' + COL.split('|')[i] + '">' + v + '</div>').join(''); }
    function row(p, i) {
      return '<div class="tm-row" data-i="' + i + '">' + cells([
        '<span class="ci">' + iconFor(p) + '</span>' + esc(p.name),
        p.win ? '正在运行' : '',
        '<span class="c-cpu">' + p.cpu.toFixed(1) + '%</span>',
        '<span class="c-mem">' + Math.round(p.mem) + ' MB</span>',
        '0 MB/秒', '0 Mbps'
      ]) + '</div>';
    }
    function headRow(label, arr) {
      return '<div class="tm-row hdr">' + cells([
        '<span class="ci">' + mdl2(label === '应用' ? 'applications' : 'server', 14) + '</span>' + label +
          '<span class="grp-n">(' + arr.length + ')</span>',
        '', (arr.length ? (sum(arr, 'cpu') / arr.length).toFixed(1) : '0') + '%',
        (arr.length ? (sum(arr, 'mem') / 1024).toFixed(1) : '0') + ' GB', '0 MB/秒', '0 Mbps'
      ]) + '</div>';
    }
    function clearDetail() { /* 详情已整合进右侧列表底部状态栏，不再单独显示 */ }

    function showDetail(p) {
      selected = p;
      qa('.tm-row', body).forEach(x => x.classList.remove('sel'));
      const el = q('.tm-row[data-i="' + flat.indexOf(p) + '"]', body);
      if (el) el.classList.add('sel');
      const ab = q('.tm-actionbar', body);
      if (ab) ab.classList.toggle('has-sel', !!p);
    }

    function renderTab(i) {
      curTab = i;
      qa('.tm-nav[data-tab]', body).forEach(t => t.classList.toggle('on', +t.dataset.tab === i));
      selected = null;
      const ab = q('.tm-actionbar', body); if (ab) ab.classList.remove('has-sel');
      const b = q('.tm-content', body);
      if (i === 1) {
        const list = buildFlat();
        const procN = list.length, thrN = 1200 + list.length * 42;
        b.innerHTML = '<div class="tm-perf-wrap"><div class="tm-perf-side">' +
          [['CPU', 'line', 1], ['内存', 'memory', 0], ['磁盘 0 (C:)', 'hard-drive', 0], ['Wi-Fi', 'wifi', 0], ['GPU 0', 'devices-3', 0]]
            .map((p, k) => '<div class="tm-perf-item' + (k === 0 ? ' on' : '') + '" data-perf="' + k + '">' + mdl2(p[1], 15) + '<span>' + p[0] + '</span></div>').join('') +
          '</div><div class="tm-perf-main">' +
          '<div class="uwp-h2" style="margin:0 0 2px">CPU</div>' +
          '<div style="font-size:11.5px;color:#666;margin-bottom:8px">' + HW.cpu + '</div>' +
          '<div class="perf-line" style="font-size:12px;margin-bottom:6px"></div>' +
          '<canvas class="tm-perf-canvas" width="820" height="190" style="width:100%;height:190px;background:#0a0a0a;border:1px solid #333"></canvas>' +
          '<div class="tm-perf-grid">' +
            '<div><span>利用率</span><b class="pg-util">0%</b></div><div><span>速度</span><b>' + HW.cpuSpeed + '</b></div>' +
            '<div><span>进程</span><b class="pg-proc">' + procN + '</b></div><div><span>线程</span><b>' + thrN + '</b></div>' +
            '<div><span>句柄</span><b>' + (9000 + procN * 120) + '</b></div><div><span>逻辑处理器</span><b>12</b></div>' +
          '</div></div></div>';
        const pl = q('.perf-line', b);
        if (pl) pl.textContent = '利用率 ' + Math.round(cpuHist[cpuHist.length - 1]) + '%   速度 ' + HW.cpuSpeed + '   进程 ' + procN + '   线程 ' + thrN;
        on(q('.tm-perf-side', b), 'click', '[data-perf]', (e, el) => {
          qa('.tm-perf-item', b).forEach(x => x.classList.remove('on')); el.classList.add('on');
        });
        updatePerf();
        return;
      }
      if (i === 2) {
        const list = buildFlat().slice(0, 6);
        b.innerHTML = '<div class="tm-pad"><div class="uwp-h2" style="margin-top:0">应用历史记录</div>' +
          list.map(p => '<div class="tm-hist-row"><span>' + iconFor(p) + ' ' + esc(p.name) + '</span><span class="muted">CPU 时间 ' + (p.cpu * 3).toFixed(1) + ' 秒 · 网络 0 MB</span></div>').join('') + '</div>';
        return;
      }
      if (i === 3) {
        b.innerHTML = '<div class="tm-pad"><div class="uwp-h2" style="margin-top:0">启动应用</div>' +
          STARTUP.map(s => '<div class="tm-start-card"><div style="flex:1"><div style="font-size:13px">' + s[0] + '</div>' +
            '<div class="muted" style="font-size:11.5px">启动影响：' + s[1] + '</div></div>' +
            '<span class="toggle' + (s[2] ? ' on' : '') + '" data-startup="' + esc(s[0]) + '"></span></div>').join('') + '</div>';
        return;
      }
      if (i === 4) {
        const list = buildFlat();
        b.innerHTML = '<div class="tm-pad"><div class="uwp-h2" style="margin-top:0">用户</div>' +
          '<div class="tm-user-hd"><span class="ci">' + mdl2('people', 20, '#0078d7') + '</span><div><div style="font-size:13px">' + esc(userName()) + '</div>' +
          '<div class="muted" style="font-size:11.5px">已登录</div></div></div>' +
          '<div class="tm-hist-row"><span>CPU</span><span class="muted">' + Math.round(cpuHist[cpuHist.length - 1]) + '%</span></div>' +
          '<div class="tm-hist-row"><span>内存</span><span class="muted">' + (sum(list, 'mem') / 1024 + 1).toFixed(1) + ' GB</span></div>' +
          '<div class="tm-hist-row"><span>进程</span><span class="muted">' + list.length + '</span></div></div>';
        return;
      }
      if (i === 6) {
        b.innerHTML = '<div class="tm-pad"><div class="uwp-h2" style="margin-top:0">服务</div>' +
          SERVICES.map(s => '<div class="tm-hist-row"><span>' + s[0] + '</span>' +
            '<span style="color:' + (s[1] === '正在运行' ? '#107c10' : '#a00') + '">' + s[1] + '</span></div>').join('') + '</div>';
        return;
      }
      if (i === 5) {
        const list = buildFlat();
        b.innerHTML = '<div class="tm-head">' + cells(['名称', 'PID', '状态', 'CPU', '内存', '用户']) + '</div>' +
          '<div class="tm-scroll">' + list.map((p, i2) => '<div class="tm-row" data-i="' + i2 + '">' + cells([
            '<span class="ci">' + iconFor(p) + '</span>' + esc(p.name),
            String(1000 + i2 * 4), '正在运行',
            '<span class="c-cpu">' + p.cpu.toFixed(1) + '%</span>',
            '<span class="c-mem">' + Math.round(p.mem) + ' MB</span>', esc(userName())
          ]) + '</div>').join('') + '</div>';
        return;
      }
      /* 进程标签页 */
      const list = buildFlat();
      const apps = list.filter(p => p.win), back = list.filter(p => !p.win);
      b.innerHTML = '<div class="tm-head">' + cells(['名称', '状态', 'CPU', '内存', '磁盘', '网络']) + '</div>' +
        '<div class="tm-scroll">' + headRow('应用', apps) + apps.map(p => row(p, list.indexOf(p))).join('') +
        headRow('后台进程', back) + back.map(p => row(p, list.indexOf(p))).join('') + '</div>';
    }

    function updatePerf() {
      const cv = q('.tm-perf-canvas', body); if (!cv) return;
      const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
      ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#202020'; ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, h * i / 5); ctx.lineTo(w, h * i / 5); ctx.stroke(); }
      ctx.strokeStyle = '#4cd964'; ctx.lineWidth = 1.6; ctx.beginPath();
      cpuHist.forEach((v, i) => { const x = w * i / 79, y = h - (Math.min(100, v) / 100) * (h - 12) - 6; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      const util = Math.round(cpuHist[cpuHist.length - 1]);
      const gu = q('.pg-util', body); if (gu) gu.textContent = util + '%';
      const gp = q('.pg-proc', body); if (gp) gp.textContent = buildFlat().length;
    }

    function endTask(p) {
      if (p.win) { WM.close(p.win); Shell.toast('任务管理器', '已结束任务“' + p.name + '”。', 'taskmgr'); renderTab(curTab); }
      else Shell.dialog('无法结束任务', '无法结束系统进程“' + p.name + '”。\n该进程由系统保护。', { icon: 'warning', iconColor: '#e81123' });
    }

    on(body, 'click', '.tm-nav[data-tab]', (e, el) => renderTab(+el.dataset.tab));
    on(body, 'click', '[data-runnew]', () => { const c = prompt('新建任务', 'notepad'); if (c) { if (window.APPS && APPS[c]) WM.open(c); else Shell.toast('任务管理器', '未找到“' + c + '”。', 'taskmgr'); } });
    on(body, 'click', '.tm-row', (e, el) => {
      if (el.classList.contains('hdr')) return;
      const p = flat[+el.dataset.i]; if (p) showDetail(p);
    });
    on(body, 'click', '[data-end]', () => { if (selected) endTask(selected); else Shell.toast('任务管理器', '请先选择一个进程。', 'taskmgr'); });
    on(body, 'click', '[data-startup]', (e, el) => el.classList.toggle('on'));
    on(body, 'click', '.tm-menu span', (e, el) => {
      const m = el.dataset.m, r = el.getBoundingClientRect();
      if (m === '文件') Shell.menu(r.left, r.bottom + 2, [
        { label: '运行新任务', icon: 'add', act: () => { const c = prompt('新建任务', 'notepad'); if (c) { if (window.APPS && APPS[c]) WM.open(c); else Shell.toast('任务管理器', '未找到“' + c + '”。', 'taskmgr'); } } },
        { label: '新建任务(可选)', icon: 'open-file', act: () => WM.open('cmd') },
        { sep: true },
        { label: '退出任务管理器', icon: 'chrome-close', act: () => api.close() }
      ]);
      else if (m === '选项') Shell.menu(r.left, r.bottom + 2, [
        { label: '置于顶层', icon: 'pin', act: () => Shell.toast('任务管理器', '已切换“置于顶层”。', 'taskmgr') },
        { label: '最小化时隐藏', icon: 'chrome-minimize', act: () => api.minimize() }
      ]);
      else if (m === '查看') Shell.menu(r.left, r.bottom + 2, [
        { label: '刷新', icon: 'refresh', act: () => renderTab(curTab) },
        { label: '更新速度：高', icon: 'line', act: () => Shell.toast('任务管理器', '刷新速度：高（1.5 秒）。', 'taskmgr') },
        { label: '全部展开', icon: 'all-apps', act: () => Shell.toast('任务管理器', '已展开全部进程组。', 'taskmgr') }
      ]);
      else Shell.dialog('任务管理器帮助', '任务管理器可查看正在运行的进程及其资源占用，\n并能结束由本复刻环境启动的应用窗口。\n\n进程列表会随窗口的开／关实时更新。');
    });
    /* 实时刷新：指标、进度、图表与进程占用 */
    function tick() { if (!document.body.contains(body)) return false; /* 窗口仍存在则继续 */
      const list = buildFlat();
      const cpu = Math.min(99, 5 + sum(list, 'cpu') + (Math.random() * 6 - 3));
      const mem = sum(list, 'mem') / 1024 + 1.0;
      cpuHist.push(cpu); if (cpuHist.length > 80) cpuHist.shift();
      const set = (s, v) => { const el = q(s, body); if (el) el.textContent = v; };
      set('.sb-proc', list.length);
      set('.sb-cpu', Math.round(cpu) + '%');
      set('.sb-mem', Math.round(Math.min(99, mem / 16 * 100)) + '%');
      set('.sb-disk', Math.round(Math.max(0, 3 + Math.random() * 4 - 2)) + '%');
      set('.sb-net', Math.round(Math.max(0, 1 + Math.random() * 3 - 1)) + '%');
      if (curTab === 1) updatePerf();
      else if (curTab === 0 || curTab === 5) {
        flat.forEach((p, i) => {
          p.cpu = Math.max(0.1, p.cpu + (Math.random() * 0.6 - 0.3));
          p.mem = Math.max(4, p.mem + (Math.random() * 8 - 4));
          const r = q('.tm-row[data-i="' + i + '"]', body); if (!r) return;
          const c = q('.c-cpu', r); if (c) c.textContent = p.cpu.toFixed(1) + '%';
          const m = q('.c-mem', r); if (m) m.textContent = Math.round(p.mem) + ' MB';
        });
      }
      return true;
    }
    const iv = setInterval(() => { if (!tick()) clearInterval(iv); }, 1500);
    WM.on('change', () => { if (document.body.contains(body) && (curTab === 0 || curTab === 1)) renderTab(curTab); });

    renderTab(0);
  }
};

/* ===========================================================
   10. 终端（命令提示符 / PowerShell）
   =========================================================== */
function makeTerm(body, api, opts) {
  const wrap = h('<div class="term-wrap"></div>');
  body.appendChild(wrap);
  const cwd = opts.cwd || 'C:\\Windows\\system32';
  const banner = opts.banner.split('\n');
  let lines = banner.concat(['']);
  function prompt() { return opts.ps ? 'PS ' + cwd + '> ' : cwd + '>';
  }
  function render() { wrap.innerHTML = lines.map(l => '<div>' + (l === '' ? '&nbsp;' : esc(l)) + '</div>').join('') + '<div class="term-in"><span>' + esc(prompt()) + '</span><input spellcheck="false" autocomplete="off"></div>'; wrap.scrollTop = wrap.scrollHeight; }
  function run(cmd) {
    const t = cmd.trim(), low = t.toLowerCase();
    if (!t) return;
    if (low === 'cls') { lines = []; return; }
    if (low === 'exit') { api.close(); return; }
    if (low === 'help') return '可用命令：help, dir, cd, echo, cls, ver, whoami, ipconfig, systeminfo, date, time, tasklist, ping, exit';
    if (low === 'ver') return 'Microsoft Windows [版本 10.0.19044.1706]';
    if (low === 'whoami') return 'desktop-replica10\\student';
    if (low === 'date') return '当前日期: ' + new Date().toLocaleDateString('zh-CN');
    if (low === 'time') return '当前时间: ' + new Date().toLocaleTimeString('zh-CN');
    if (low === 'dir') return ' 驱动器 C 中的卷是 OS\n 卷的序列号是 8C4A-19E2\n\n C:\\Windows\\system32 的目录\n\n' +
      '2026/08/14  05:12    <DIR>          .\n2026/08/14  05:12    <DIR>          ..\n' +
      '2026/08/14  05:12           289,792 cmd.exe\n2026/08/14  05:12           128,512 ipconfig.exe\n' +
      '2026/08/14  05:12           576,512 taskmgr.exe\n2026/08/14  05:12            94,208 notepad.exe\n' +
      '              4 个文件        1,089,024 字节\n               2 个目录  71,388,708,864 可用字节';
    if (low === 'ipconfig') return 'Windows IP 配置\n\n以太网适配器 以太网:\n\n   连接特定的 DNS 后缀 . . . . . . . : lan\n   IPv4 地址 . . . . . . . . . . . . : 192.168.1.108\n   子网掩码 . . . . . . . . . . . . : 255.255.255.0\n   默认网关. . . . . . . . . . . . . : 192.168.1.1';
    if (low === 'systeminfo') return '主机名:           DESKTOP-REPLICA10\n操作系统名称:     Microsoft Windows 10 专业版\n操作系统版本:     10.0.19044 暂缺 Build 19044\n系统制造商:       HTML Replica\n处理器:           Intel(R) Core(TM) i5-10400 CPU @ 2.90GHz\n物理内存总量:     16,384 MB';
    if (low === 'tasklist') return '映像名称                       PID 会话名              内存使用\n========================= ======== ================ ============\nSystem Idle Process              0 Services            8 K\nSystem                           4 Services          144 K\nexplorer.exe                  1204 Console        88,512 K\nnotepad.exe                   4068 Console        12,408 K';
    if (low.startsWith('ping')) return '正在 Ping ' + (t.split(' ')[1] || 'localhost') + ' [192.168.1.1] 具有 32 字节的数据:\n来自 192.168.1.1 的回复: 字节=32 时间<1ms TTL=64\n来自 192.168.1.1 的回复: 字节=32 时间<1ms TTL=64\n\n192.168.1.1 的 Ping 统计信息: 数据包: 已发送 = 2，已接收 = 2，丢失 = 0 (0% 丢失)';
    if (low.startsWith('cd')) return '';
    if (low.startsWith('echo')) return t.slice(4).trim();
    return '\'' + t.split(' ')[0] + '\' 不是内部或外部命令，也不是可运行的程序或批处理文件。';
  }
  function submit(v) { lines.push(prompt() + v); const r = run(v); if (r) lines = lines.concat(r.split('\n')); lines.push(''); render(); }
  render();
  wrap.addEventListener('mousedown', () => { const i = q('input', wrap); i && i.focus(); });
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const i = e.target; submit(i.value); }
    e.stopPropagation();
  });
  wrap.addEventListener('click', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  setTimeout(() => { const i = q('input', wrap); i && i.focus(); }, 80);
}
APPS.cmd = {
  title: '命令提示符', ic: 'cmd', w: 800, h: 480, cls: 'app-term', barBg: '#0c0c0c', barFg: '#eee', dark: true,
  render(body, api) { makeTerm(body, api, { banner: 'Microsoft Windows [版本 10.0.19044.1706]\n(c) Microsoft Corporation。保留所有权利。', ps: false }); }
};
APPS.powershell = {
  title: 'Windows PowerShell', ic: 'powershell', w: 820, h: 500, cls: 'app-term', barBg: '#012456', barFg: '#eee', dark: true,
  render(body, api) { makeTerm(body, api, { banner: 'Windows PowerShell\n版权所有 (C) Microsoft Corporation。保留所有权利。\n\n安装最新的 PowerShell，了解新功能和改进！https://aka.ms/PSWindows', ps: true }); }
};
