/* ===========================================================
   Win7 · 文件类型、特殊文件夹、库、回收站
   NS.files：纯函数和常量；NS.files.createBin(sys) 依赖 sys.fs / sys.store
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { pad } = OSSim.u;

  const USER = '用户';
  const HOME = 'C:\\Users\\' + USER;
  const P = {
    home: HOME, desktop: HOME + '\\桌面', docs: HOME + '\\文档', pics: HOME + '\\图片', music: HOME + '\\音乐', videos: HOME + '\\视频',
    downloads: HOME + '\\下载', favorites: HOME + '\\收藏夹', vms: HOME + '\\虚拟机', links: HOME + '\\链接', contacts: HOME + '\\联系人', games: HOME + '\\保存的游戏', searches: HOME + '\\搜索',
    pub: 'C:\\Users\\Public', pubDocs: 'C:\\Users\\Public\\公用文档', pubPics: 'C:\\Users\\Public\\公用图片', pubMusic: 'C:\\Users\\Public\\公用音乐', pubVideos: 'C:\\Users\\Public\\公用视频',
    bin: 'C:\\$Recycle.Bin', windows: 'C:\\Windows', sys32: 'C:\\Windows\\System32', wallpapers: 'C:\\Windows\\Web\\Wallpaper'
  };
  const LIBS = {
    docs: { name: '文档', icon: 'lib-docs', paths: [P.docs, P.pubDocs], my: '我的文档', pub: '公用文档' },
    music: { name: '音乐', icon: 'lib-music', paths: [P.music, P.pubMusic], my: '我的音乐', pub: '公用音乐' },
    pics: { name: '图片', icon: 'lib-pics', paths: [P.pics, P.pubPics], my: '我的图片', pub: '公用图片' },
    videos: { name: '视频', icon: 'lib-videos', paths: [P.videos, P.pubVideos], my: '我的视频', pub: '公用视频' }
  };
  /* 特殊位置（资源管理器用 :: 开头的虚拟路径） */
  const SPECIAL = {
    '::computer': { name: '计算机', icon: 'computer' },
    '::libraries': { name: '库', icon: 'libraries' },
    '::lib/docs': { name: '文档', icon: 'lib-docs', lib: 'docs' },
    '::lib/music': { name: '音乐', icon: 'lib-music', lib: 'music' },
    '::lib/pics': { name: '图片', icon: 'lib-pics', lib: 'pics' },
    '::lib/videos': { name: '视频', icon: 'lib-videos', lib: 'videos' },
    '::network': { name: '网络', icon: 'network' },
    '::recycle': { name: '回收站', icon: 'recycle-empty' },
    '::homegroup': { name: '家庭组', icon: 'cp-users' },
    '::desktop': { name: '桌面', icon: 'desktop-folder' },
    '::recent': { name: '最近访问的位置', icon: 'folder' },
    '::control': { name: '控制面板', icon: 'control' },
    '::games': { name: '游戏', icon: 'games' }
  };
  const FOLDER_ICON = {};
  FOLDER_ICON[HOME.toLowerCase()] = 'user';
  [['desktop', 'desktop-folder'], ['docs', 'docs'], ['pics', 'pics'], ['music', 'music'], ['videos', 'videos'], ['downloads', 'downloads'], ['favorites', 'favorites'],
    ['links', 'links'], ['contacts', 'contacts'], ['games', 'saved-games'], ['searches', 'searches'], ['vms', 'vms'], ['pubDocs', 'docs'], ['pubPics', 'pics'], ['pubMusic', 'music'], ['pubVideos', 'videos']]
    .forEach(a => { FOLDER_ICON[P[a[0]].toLowerCase()] = a[1]; });

  const TYPES = {
    txt: ['文本文档', 'file-txt', 'notepad'], log: ['文本文档', 'file-txt', 'notepad'], md: ['MD 文件', 'file-txt', 'notepad'],
    ini: ['配置设置', 'file-ini', 'notepad'], inf: ['安装信息', 'file-ini', 'notepad'], cfg: ['CFG 文件', 'file-ini', 'notepad'], bat: ['Windows 批处理文件', 'file-ini', 'notepad'],
    xml: ['XML 文档', 'file-html', 'notepad'], css: ['层叠样式表文档', 'file-txt', 'notepad'], js: ['JScript 脚本文件', 'file-txt', 'notepad'], json: ['JSON 文件', 'file-txt', 'notepad'],
    htm: ['HTML 文档', 'file-html', 'ie'], html: ['HTML 文档', 'file-html', 'ie'], url: ['Internet 快捷方式', 'file-html', 'ie'],
    png: ['PNG 图像', 'file-img', 'photos'], jpg: ['JPEG 图像', 'file-img', 'photos'], jpeg: ['JPEG 图像', 'file-img', 'photos'], gif: ['GIF 图像', 'file-img', 'photos'],
    bmp: ['位图图像', 'file-img', 'photos'], svg: ['SVG 文档', 'file-img', 'photos'], webp: ['WEBP 图像', 'file-img', 'photos'], ico: ['图标', 'file-img', 'photos'],
    mp3: ['MP3 格式声音', 'file-audio', 'wmp'], wma: ['Windows Media 音频文件', 'file-audio', 'wmp'], wav: ['波形声音', 'file-audio', 'wmp'], mid: ['MIDI 序列', 'file-audio', 'wmp'],
    mp4: ['MP4 视频', 'file-video', 'wmp'], wmv: ['Windows Media 音频/视频文件', 'file-video', 'wmp'], avi: ['视频剪辑', 'file-video', 'wmp'],
    exe: ['应用程序', 'file-exe', null], lnk: ['快捷方式', 'file-exe', null], dll: ['应用程序扩展', 'file-ini', null], sys: ['系统文件', 'file-ini', null],
    zip: ['压缩(zipped)文件夹', 'file-zip', null], rar: ['RAR 压缩文件', 'file-zip', null],
    doc: ['Microsoft Word 97 - 2003 文档', 'off:doc', 'winword'], docx: ['Microsoft Word 文档', 'off:doc', 'winword'],
    xls: ['Microsoft Excel 97-2003 工作表', 'off:sheet', 'excel'], xlsx: ['Microsoft Excel 工作表', 'off:sheet', 'excel'],
    ppt: ['Microsoft PowerPoint 97-2003 演示文稿', 'off:slides', 'powerpnt'], pptx: ['Microsoft PowerPoint 演示文稿', 'off:slides', 'powerpnt'], rtf: ['RTF 格式', 'file-doc', 'notepad'],
    pdf: ['PDF 文件', 'file', null], dat: ['DAT 文件', 'file', null], vmcx: ['虚拟机快捷文件', 'file-vm', 'vpc']
  };
  function ext(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(i + 1).toLowerCase() : ''; }
  function stripExt(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(0, i) : name; }
  /* 可执行文件 → 应用（内容形如 "app:notepad"） */
  function exeApp(fs, path) { try { const d = fs.read(path); const m = /^app:([\w-]+)/.exec(d); return m ? m[1] : null; } catch (e) { return null; } }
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
    if (/^[a-z]:$/i.test(k) || /^[a-z]:\\$/i.test(k)) return k[0] === 'c' ? 'drive-c' : 'drive';
    return 'folder';
  }
  /* 带 exe/lnk 的具体图标 */
  function iconOf(st, fs) {
    if (!st) return 'file';
    if (st.isDir) return folderIcon(st.path);
    if (st.ext === 'exe' && fs) { const a = exeApp(fs, st.path); if (a && NS.apps && NS.apps[a]) return NS.apps[a].icon; }
    if (st.ext === 'lnk' && fs) { const l = lnkTarget(fs, st.path); if (l) { if (l.app && NS.apps && NS.apps[l.app]) return NS.apps[l.app].icon; if (l.icon) return l.icon; } }
    return typeOf(st).icon;
  }
  function dispName(path, fs) {
    if (SPECIAL[path]) return SPECIAL[path].name;
    if (/^[a-z]:\\?$/i.test(path)) return driveName(path[0].toUpperCase());
    const n = String(path).split('\\').pop();
    return n;
  }
  function driveName(L) { return L === 'C' ? '本地磁盘 (C:)' : L === 'D' ? 'DVD RW 驱动器 (D:)' : '本地磁盘 (' + L + ':)'; }
  /* 显示名：已知扩展名默认隐藏（Win7 默认"隐藏已知文件类型的扩展名"） */
  function shownName(st, showExt) {
    if (st.isDir || showExt) return st.name;
    if (st.ext && (TYPES[st.ext] || st.ext === 'lnk')) return stripExt(st.name);
    return st.name;
  }
  function fmtDate(ms) { const d = new Date(ms); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + pad(d.getMinutes()); }
  function fmtSizeKB(n) { if (n == null) return ''; const k = Math.max(1, Math.ceil(n / 1024)); return k.toLocaleString('en-US') + ' KB'; }
  function fmtSize(n) {
    if (n < 1024) return n + ' 字节';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < 3);
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' ' + u[i];
  }
  /* 递归计算目录大小与文件数 */
  function measure(fs, path) {
    let size = 0, files = 0, dirs = -1;
    fs.walk(path, s => { if (s.isDir) dirs++; else { files++; size += s.size; } });
    return { size, files, dirs: Math.max(0, dirs) };
  }

  /* ---------- 回收站 ---------- */
  function createBin(sys) {
    const fs = sys.fs, store = sys.store;
    const meta = () => store.get('bin', {});
    const save = m => { store.set('bin', m); sys.emit('bin', m); };
    function ensure() { if (!fs.exists(P.bin)) fs.mkdir(P.bin, { parents: true }); }
    function recycle(paths) {
      ensure();
      const m = meta();
      paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        const id = '$R' + Math.random().toString(36).slice(2, 8).toUpperCase() + (st.ext ? '.' + st.ext : '');
        fs.mv(st.path, P.bin + '\\' + id);
        m[id] = { name: st.name, orig: fs.dirname(st.path), time: Date.now(), isDir: st.isDir };
      });
      save(m);
    }
    function list() {
      const m = meta(); ensure();
      return fs.list(P.bin, null, { hidden: true }).filter(s => m[s.name]).map(s => Object.assign({}, s, { id: s.name, name: m[s.name].name, orig: m[s.name].orig, deleted: m[s.name].time, binPath: s.path, ext: s.isDir ? '' : (m[s.name].name.indexOf('.') > 0 ? m[s.name].name.split('.').pop().toLowerCase() : '') }));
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
    return { recycle, list, restore, remove, empty, count };
  }

  NS.files = { USER, HOME, P, LIBS, SPECIAL, TYPES, ext, stripExt, typeOf, iconOf, folderIcon, dispName, driveName, shownName, fmtDate, fmtSize, fmtSizeKB, measure, exeApp, lnkTarget, createBin };
})();
