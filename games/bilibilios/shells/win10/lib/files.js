/* ===========================================================
   Win10 · 文件类型、特殊位置、回收站
   NS.files：纯函数和常量；NS.files.createBin(sys) 依赖 sys.fs / sys.store
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { pad } = OSSim.u;

  const USER = '用户';
  const HOME = 'C:\\Users\\' + USER;
  const P = {
    home: HOME, desktop: HOME + '\\桌面', docs: HOME + '\\文档', pics: HOME + '\\图片', music: HOME + '\\音乐', videos: HOME + '\\视频',
    downloads: HOME + '\\下载', objects: HOME + '\\3D 对象', shots: HOME + '\\图片\\屏幕截图', camera: HOME + '\\图片\\本机照片', saved: HOME + '\\图片\\保存的图片',
    appdata: HOME + '\\AppData', pub: 'C:\\Users\\Public', bin: 'C:\\$Recycle.Bin', windows: 'C:\\Windows', sys32: 'C:\\Windows\\System32',
    wallpapers: 'C:\\Windows\\Web\\Wallpaper\\Windows', progs: 'C:\\Program Files', progs86: 'C:\\Program Files (x86)'
  };
  const SPECIAL = {
    '::thispc': { name: '此电脑', icon: 'thispc' },
    '::quick': { name: '快速访问', icon: 'quick' },
    '::recycle': { name: '回收站', icon: 'recycle-empty' },
    '::network': { name: '网络', icon: 'network' },
    '::network/OSSIM-PC': { name: 'BILIBILIOS-PC', icon: 'thispc' },
    '::desktop': { name: '桌面', icon: 'folder-desktop' },
    '::control': { name: '控制面板', icon: 'control' }
  };
  const FOLDER_ICON = {};
  [['desktop', 'folder-desktop'], ['docs', 'folder-docs'], ['pics', 'folder-pics'], ['music', 'folder-music'], ['videos', 'folder-videos'],
    ['downloads', 'folder-downloads'], ['objects', 'folder-3d'], ['home', 'folder-user'], ['shots', 'folder-shots'], ['camera', 'folder-camera']]
    .forEach(a => { FOLDER_ICON[P[a[0]].toLowerCase()] = a[1]; });

  /* [类型名, 图标, 默认应用] */
  const TYPES = {
    txt: ['文本文档', 'file-txt', 'notepad'], log: ['文本文档', 'file-txt', 'notepad'], md: ['Markdown 源文件', 'file-txt', 'notepad'],
    ini: ['配置设置', 'file-ini', 'notepad'], inf: ['安装信息', 'file-ini', 'notepad'], cfg: ['CFG 文件', 'file-ini', 'notepad'],
    bat: ['Windows 批处理文件', 'file-bat', 'notepad'], cmd: ['Windows 命令脚本', 'file-bat', 'notepad'], ps1: ['Windows PowerShell 脚本', 'file-ps1', 'notepad'],
    xml: ['XML 文档', 'file-html', 'notepad'], css: ['层叠样式表文档', 'file-txt', 'notepad'], js: ['JavaScript 文件', 'file-txt', 'notepad'], json: ['JSON 文件', 'file-txt', 'notepad'], csv: ['Microsoft Excel 逗号分隔值文件', 'file-xls', 'excel'],
    htm: ['Microsoft Edge HTML Document', 'file-html', 'edge'], html: ['Microsoft Edge HTML Document', 'file-html', 'edge'], url: ['Internet 快捷方式', 'file-html', 'edge'], pdf: ['Microsoft Edge PDF Document', 'file-pdf', 'edge'],
    png: ['PNG 文件', 'file-img', 'photos'], jpg: ['JPG 文件', 'file-img', 'photos'], jpeg: ['JPEG 文件', 'file-img', 'photos'], gif: ['GIF 文件', 'file-img', 'photos'],
    bmp: ['BMP 文件', 'file-img', 'photos'], svg: ['Microsoft Edge HTML Document', 'file-img', 'photos'], webp: ['WEBP 文件', 'file-img', 'photos'], ico: ['ICO 文件', 'file-img', 'photos'],
    mp3: ['MP3 文件', 'file-audio', null], wma: ['Windows Media 音频文件', 'file-audio', null], wav: ['WAV 文件', 'file-audio', null],
    mp4: ['MP4 文件', 'file-video', null], wmv: ['Windows Media 音频/视频文件', 'file-video', null], avi: ['AVI 文件', 'file-video', null],
    exe: ['应用程序', 'file-exe', null], lnk: ['快捷方式', 'file-exe', null], dll: ['应用程序扩展', 'file-ini', null], sys: ['系统文件', 'file-ini', null],
    zip: ['压缩(zipped)文件夹', 'file-zip', 'explorer'], rar: ['RAR 文件', 'file-zip', null],
    doc: ['Microsoft Word 97 - 2003 文档', 'file-doc', 'word'], docx: ['Microsoft Word 文档', 'file-doc', 'word'], rtf: ['RTF 文件', 'file-doc', 'notepad'],
    xls: ['Microsoft Excel 97-2003 工作表', 'file-xls', 'excel'], xlsx: ['Microsoft Excel 工作表', 'file-xls', 'excel'], ppt: ['Microsoft PowerPoint 97-2003 演示文稿', 'file-ppt', 'powerpoint'], pptx: ['Microsoft PowerPoint 演示文稿', 'file-ppt', 'powerpoint'],
    ics: ['iCalendar 文件', 'file-cal', 'calendar'], vhdx: ['硬盘映像文件', 'file-vm', null], dat: ['DAT 文件', 'file', null]
  };
  function ext(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(i + 1).toLowerCase() : ''; }
  function stripExt(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(0, i) : name; }
  function exeApp(fs, path) { try { const m = /^app:([\w:-]+)/.exec(fs.read(path)); return m ? m[1] : null; } catch (e) { return null; } }
  function lnkTarget(fs, path) { try { return JSON.parse(fs.read(path)); } catch (e) { return null; } }

  function typeOf(st) {
    if (!st) return { name: '', icon: 'file', app: null };
    if (st.isDir) return { name: '文件夹', icon: folderIcon(st.path), app: 'explorer' };
    const t = TYPES[st.ext];
    if (t) return { name: t[0], icon: t[1], app: t[2] };
    return { name: st.ext ? st.ext.toUpperCase() + ' 文件' : '文件', icon: 'file', app: null };
  }
  function folderIcon(path) {
    const k = String(path || '').toLowerCase();
    if (FOLDER_ICON[k]) return FOLDER_ICON[k];
    if (/^[a-z]:\\?$/i.test(k)) return k[0] === 'c' ? 'drive-c' : 'drive';
    return 'folder';
  }
  function iconOf(st, fs) {
    if (!st) return 'file';
    if (st.isDir) return folderIcon(st.path);
    if (st.ext === 'exe' && fs) { const a = exeApp(fs, st.path); if (a && NS.appIcon) return NS.appIcon(a) || 'file-exe'; }
    if (st.ext === 'lnk' && fs) { const l = lnkTarget(fs, st.path); if (l) { if (l.app && NS.appIcon) return NS.appIcon(l.app) || 'file-exe'; if (l.target) { const s2 = fs.stat(l.target); if (s2) return iconOf(s2, fs); } } }
    if (st.ext === 'url') return 'edge';
    return typeOf(st).icon;
  }
  function driveName(L) { return L === 'C' ? '本地磁盘 (C:)' : L === 'D' ? '新加卷 (D:)' : L === 'E' ? 'DVD 驱动器 (E:)' : '本地磁盘 (' + L + ':)'; }
  function dispName(path) {
    if (SPECIAL[path]) return SPECIAL[path].name;
    if (/^[a-z]:\\?$/i.test(path)) return driveName(path[0].toUpperCase());
    return String(path).split('\\').pop();
  }
  /* Win10 默认"隐藏已知文件类型的扩展名" */
  function shownName(st, showExt) {
    if (st.isDir || showExt) return st.name;
    if (st.ext && (TYPES[st.ext] || st.ext === 'lnk')) return stripExt(st.name);
    return st.name;
  }
  function fmtDate(ms) { const d = new Date(ms); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + pad(d.getMinutes()); }
  function fmtSizeKB(n) { if (n == null) return ''; const k = Math.max(n ? 1 : 0, Math.ceil(n / 1024)); return k.toLocaleString('en-US') + ' KB'; }
  function fmtSize(n) {
    if (n < 1024) return n + ' 字节';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < 3);
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' ' + u[i];
  }
  function measure(fs, path) {
    let size = 0, files = 0, dirs = -1;
    fs.walk(path, s => { if (s.isDir) dirs++; else { files++; size += s.size; } });
    return { size, files, dirs: Math.max(0, dirs) };
  }
  /* 磁盘容量（模拟）：C: 237 GB 中已用 = 基数 + 真实数据 */
  const DRIVES = { C: { total: 237.8 * 1024 ** 3, base: 61.4 * 1024 ** 3, fs: 'NTFS' }, D: { total: 465.6 * 1024 ** 3, base: 128.3 * 1024 ** 3, fs: 'NTFS' } };
  function driveInfo(fs, L) {
    const d = DRIVES[L] || DRIVES.D;
    const used = d.base + fs.usage(L + ':');
    return { total: d.total, used, free: Math.max(0, d.total - used), fs: d.fs, name: driveName(L) };
  }

  /* ---------- 回收站 ---------- */
  function createBin(sys) {
    const fs = sys.fs, store = sys.store;
    const meta = () => store.get('bin', {});
    const save = m => { store.set('bin', m); sys.emit('bin', m); };
    function ensure() { if (!fs.exists(P.bin)) { fs.mkdir(P.bin, { parents: true }); } }
    function recycle(paths) {
      ensure();
      const m = meta();
      paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        if (st.path.toLowerCase().indexOf(P.bin.toLowerCase()) === 0) return;
        const id = '$R' + Math.random().toString(36).slice(2, 8).toUpperCase() + (st.ext ? '.' + st.ext : '');
        fs.mv(st.path, P.bin + '\\' + id);
        m[id] = { name: st.name, orig: fs.dirname(st.path), time: Date.now(), isDir: st.isDir, size: st.isDir ? measure(fs, P.bin + '\\' + id).size : st.size };
      });
      save(m);
    }
    function list() {
      const m = meta(); ensure();
      return fs.list(P.bin, null, { hidden: true }).filter(s => m[s.name]).map(s => Object.assign({}, s, {
        id: s.name, name: m[s.name].name, orig: m[s.name].orig, deleted: m[s.name].time, binPath: s.path,
        size: s.isDir ? (m[s.name].size || 0) : s.size, ext: s.isDir ? '' : ext(m[s.name].name)
      }));
    }
    function restore(ids) {
      const m = meta();
      ids.forEach(id => {
        const it = m[id]; if (!it) return;
        try {
          if (!fs.exists(it.orig)) fs.mkdir(it.orig, { parents: true });
          const dot = it.isDir ? -1 : it.name.lastIndexOf('.');
          const name = fs.exists(it.orig + '\\' + it.name) ? fs.uniqueName(it.orig, dot > 0 ? it.name.slice(0, dot) : it.name, dot > 0 ? it.name.slice(dot) : '') : it.name;
          fs.mv(P.bin + '\\' + id, it.orig + '\\' + name);
        } catch (e) { console.warn(e); }
        delete m[id];
      });
      save(m);
    }
    function remove(ids) {
      const m = meta();
      ids.forEach(id => { try { fs.rm(P.bin + '\\' + id, { recursive: true, force: true }); } catch (e) {} delete m[id]; });
      save(m);
    }
    function empty() { remove(Object.keys(meta())); }
    function count() { return Object.keys(meta()).length; }
    function size() { return list().reduce((a, s) => a + (s.size || 0), 0); }
    return { recycle, list, restore, remove, empty, count, size };
  }

  NS.files = { USER, HOME, P, SPECIAL, TYPES, ext, stripExt, typeOf, iconOf, folderIcon, dispName, driveName, shownName, fmtDate, fmtSize, fmtSizeKB, measure, exeApp, lnkTarget, driveInfo, createBin };
})();
