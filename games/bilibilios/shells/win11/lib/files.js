/* ===========================================================
   Win11 · 文件类型、特殊位置、回收站
   NS.files：常量与纯函数；NS.files.createBin(sys) 依赖 sys.fs / sys.store
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { pad } = OSSim.u;

  const USER = '用户';
  const HOME = 'C:\\Users\\' + USER;
  const P = {
    home: HOME, desktop: HOME + '\\桌面', docs: HOME + '\\文档', pics: HOME + '\\图片', music: HOME + '\\音乐', videos: HOME + '\\视频',
    downloads: HOME + '\\下载', shots: HOME + '\\图片\\屏幕截图', camera: HOME + '\\图片\\本机照片',
    pub: 'C:\\Users\\Public', bin: 'C:\\$Recycle.Bin', windows: 'C:\\Windows', sys32: 'C:\\Windows\\System32', web: 'C:\\Windows\\Web\\Wallpaper',
    pf: 'C:\\Program Files', vms: 'C:\\ProgramData\\Microsoft\\Windows\\Hyper-V', vhd: 'C:\\Users\\Public\\Documents\\Hyper-V\\Virtual Hard Disks'
  };
  /* 特殊位置（资源管理器的 :: 虚拟路径） */
  const SPECIAL = {
    '::home': { name: '主页', icon: 'home' },
    '::gallery': { name: '图库', icon: 'gallery' },
    '::pc': { name: '此电脑', icon: 'pc' },
    '::network': { name: '网络', icon: 'network' },
    '::recycle': { name: '回收站', icon: 'recycle-empty' },
    '::tools': { name: 'Windows 工具', icon: 'tools' },
    '::control': { name: '控制面板', icon: 'control' }
  };
  const FOLDER_ICON = {};
  FOLDER_ICON[HOME.toLowerCase()] = 'user';
  [['desktop', 'desktop-folder'], ['docs', 'docs'], ['pics', 'pics'], ['music', 'music'], ['videos', 'videos'], ['downloads', 'downloads']]
    .forEach(a => { FOLDER_ICON[P[a[0]].toLowerCase()] = a[1]; });

  /* 扩展名 → [类型名, 图标, 默认应用] */
  const TYPES = {
    txt: ['文本文档', 'file-txt', 'notepad'], log: ['文本文档', 'file-txt', 'notepad'], md: ['Markdown 源文件', 'file-txt', 'notepad'],
    ini: ['配置设置', 'file-ini', 'notepad'], inf: ['安装信息', 'file-ini', 'notepad'], cfg: ['CFG 文件', 'file-ini', 'notepad'], bat: ['Windows 批处理文件', 'file-ini', 'notepad'],
    ps1: ['Windows PowerShell 脚本', 'file-code', 'notepad'], xml: ['XML 文档', 'file-code', 'notepad'], css: ['层叠样式表文档', 'file-code', 'notepad'],
    js: ['JavaScript 文件', 'file-code', 'notepad'], json: ['JSON 源文件', 'file-code', 'notepad'], py: ['Python 文件', 'file-code', 'notepad'], csv: ['Microsoft Excel 逗号分隔值文件', 'file-xls', 'excel'],
    htm: ['Microsoft Edge HTML Document', 'file-html', 'edge'], html: ['Microsoft Edge HTML Document', 'file-html', 'edge'], url: ['Internet 快捷方式', 'file-html', 'edge'],
    png: ['PNG 文件', 'file-img', 'photos'], jpg: ['JPG 文件', 'file-img', 'photos'], jpeg: ['JPEG 文件', 'file-img', 'photos'], gif: ['GIF 文件', 'file-img', 'photos'],
    bmp: ['BMP 文件', 'file-img', 'photos'], svg: ['SVG 文档', 'file-img', 'photos'], webp: ['WEBP 文件', 'file-img', 'photos'], ico: ['ICO 文件', 'file-img', 'photos'],
    mp3: ['MP3 文件', 'file-audio', 'media'], wma: ['WMA 文件', 'file-audio', 'media'], wav: ['WAV 文件', 'file-audio', 'media'], flac: ['FLAC 文件', 'file-audio', 'media'],
    mp4: ['MP4 文件', 'file-video', 'media'], wmv: ['WMV 文件', 'file-video', 'media'], mkv: ['MKV 文件', 'file-video', 'media'], avi: ['AVI 文件', 'file-video', 'media'],
    exe: ['应用程序', 'file-exe', null], lnk: ['快捷方式', 'file-exe', null], dll: ['应用程序扩展', 'file-ini', null], sys: ['系统文件', 'file-ini', null],
    zip: ['压缩(zipped)文件夹', 'file-zip', null], rar: ['RAR 压缩文件', 'file-zip', null], '7z': ['7Z 文件', 'file-zip', null],
    doc: ['Microsoft Word 97-2003 文档', 'file-doc', 'word'], docx: ['Microsoft Word 文档', 'file-doc', 'word'], rtf: ['RTF 格式', 'file-doc', 'notepad'],
    xls: ['Microsoft Excel 97-2003 工作表', 'file-xls', 'excel'], xlsx: ['Microsoft Excel 工作表', 'file-xls', 'excel'],
    ppt: ['Microsoft PowerPoint 97-2003 演示文稿', 'file-ppt', 'powerpoint'], pptx: ['Microsoft PowerPoint 演示文稿', 'file-ppt', 'powerpoint'], pdf: ['Microsoft Edge PDF Document', 'file-pdf', 'edge'],
    vhdx: ['硬盘映像文件', 'file-vhd', null], iso: ['光盘映像文件', 'dvd', null], dat: ['DAT 文件', 'file', null]
  };
  function ext(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(i + 1).toLowerCase() : ''; }
  function stripExt(name) { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(0, i) : name; }
  /* 可执行文件内容形如 "app:notepad"；快捷方式内容是 JSON { app, args, target } */
  function exeApp(fs, path) { try { const m = /^app:([\w:-]+)/.exec(fs.read(path)); return m ? m[1] : null; } catch (e) { return null; } }
  function lnkTarget(fs, path) { try { return JSON.parse(fs.read(path)); } catch (e) { return null; } }

  function folderIcon(path) {
    const k = String(path || '').toLowerCase();
    if (FOLDER_ICON[k]) return FOLDER_ICON[k];
    if (/^[a-z]:\\?$/i.test(k)) return k[0] === 'c' ? 'drive-c' : 'drive';
    return 'folder';
  }
  function typeOf(st) {
    if (!st) return { name: '', icon: 'file', app: null };
    if (st.isDir) return { name: '文件夹', icon: folderIcon(st.path), app: 'explorer' };
    const t = TYPES[st.ext];
    if (t) return { name: t[0], icon: t[1], app: t[2] };
    return { name: st.ext ? st.ext.toUpperCase() + ' 文件' : '文件', icon: 'file', app: null };
  }
  function iconOf(st, fs) {
    if (!st) return 'file';
    if (st.isDir) return folderIcon(st.path);
    // 应用自带 iconHtml（Office、商店应用）时返回 'app:<id>'，NS.icon 按尺寸画它自己的图标
    const appIc = a => (NS.apps[a].iconHtml ? 'app:' + a : NS.apps[a].icon);
    if (st.ext === 'exe' && fs) { const a = exeApp(fs, st.path); if (a && NS.apps && NS.apps[a]) return appIc(a); }
    if (st.ext === 'lnk' && fs) { const l = lnkTarget(fs, st.path); if (l) { if (l.app && NS.apps && NS.apps[l.app]) return appIc(l.app); if (l.icon) return l.icon; if (l.target && fs.isDir(l.target)) return folderIcon(l.target); } }
    return typeOf(st).icon;
  }
  function driveName(L) { return L === 'C' ? '本地磁盘 (C:)' : L === 'D' ? '数据 (D:)' : '本地磁盘 (' + L + ':)'; }
  function dispName(path) {
    if (SPECIAL[path]) return SPECIAL[path].name;
    if (/^[a-z]:\\?$/i.test(path)) return driveName(path[0].toUpperCase());
    return String(path).split('\\').pop();
  }
  /* 显示名：hideExt=true 时隐藏已知扩展名（Win11 默认隐藏） */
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
  function measure(fs, path) {
    let size = 0, files = 0, dirs = -1;
    fs.walk(path, s => { if (s.isDir) dirs++; else { files++; size += s.size; } });
    return { size, files, dirs: Math.max(0, dirs) };
  }
  /* 中文拼音首字母（排序分组用；借助 zh-CN 排序规则） */
  const PY_B = '阿八嚓哒妸发旮哈讥咔垃痳拏噢妑七呥扨它穵夕丫帀';
  const PY_L = 'ABCDEFGHJKLMNOPQRSTWXYZ';
  const coll = new Intl.Collator('zh-CN');
  function initial(s) {
    const ch = String(s || '').trim()[0] || '#';
    if (/[a-z]/i.test(ch)) return ch.toUpperCase();
    if (/[0-9]/.test(ch)) return '#';
    if (!/[\u4e00-\u9fa5]/.test(ch)) return '#';
    let r = 'A';
    for (let i = 0; i < PY_B.length; i++) { if (coll.compare(ch, PY_B[i]) >= 0) r = PY_L[i]; else break; }
    return r;
  }

  /* ---------- 回收站 ---------- */
  function createBin(sys) {
    const fs = sys.fs, store = sys.store;
    const meta = () => store.get('bin', {});
    const save = m => { store.set('bin', m); sys.emit('bin', m); };
    function ensure() { if (!fs.exists(P.bin)) fs.write(P.bin + '\\desktop.ini', '[.ShellClassInfo]', { parents: true }); }
    function recycle(paths) {
      ensure();
      const m = meta();
      paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        const id = '$R' + Math.random().toString(36).slice(2, 8).toUpperCase() + (st.ext ? '.' + st.ext : '');
        fs.mv(st.path, P.bin + '\\' + id);
        m[id] = { name: st.name, orig: fs.dirname(st.path), time: Date.now(), isDir: st.isDir, size: st.isDir ? measure(fs, P.bin + '\\' + id).size : st.size };
      });
      save(m);
    }
    function list() {
      const m = meta(); ensure();
      return fs.list(P.bin, null, { hidden: true }).filter(s => m[s.name]).map(s => Object.assign({}, s, {
        id: s.name, name: m[s.name].name, orig: m[s.name].orig, deleted: m[s.name].time, binPath: s.path, size: m[s.name].size || s.size,
        ext: s.isDir ? '' : ext(m[s.name].name)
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
    function size() { const m = meta(); return Object.keys(m).reduce((a, k) => a + (m[k].size || 0), 0); }
    return { recycle, list, restore, remove, empty, count, size };
  }

  NS.files = { typeName: st => typeOf(st).name, driveLabel: p => driveName(String(p)[0].toUpperCase()), USER, HOME, P, SPECIAL, TYPES, ext, stripExt, typeOf, iconOf, folderIcon, dispName, driveName, shownName, fmtDate, fmtSize, fmtSizeKB, measure, exeApp, lnkTarget, initial, createBin };
})();
