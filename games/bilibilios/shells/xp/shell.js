/* ===========================================================
   OSSim · Windows XP —— 外壳：开机 / 欢迎屏幕 / 桌面 / 任务栏 / 「开始」菜单 / 电源
   所有运行状态都在 mount() 闭包里（S）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, sleep, fmtDate, pad } = OSSim.u;

  const DEFAULTS = {
    wallpaper: 'bliss', wpPos: 'stretch', bgColor: '#004e98', scheme: 'blue', avatar: 'duck', userName: NS.USER,
    saver: 'logo', saverWait: 10, iconPos: {}, autoArrange: false, snapGrid: true, showIcons: true, mfu: {}, recent: [],
    volume: 70, muted: false, showExt: false, showHidden: false, quickLaunch: true, lockTaskbar: true, firstRun: true,
    explorerView: {}, password: ''
  };
  /* 扩展名 → 应用 */
  const ASSOC = {
    txt: 'notepad', log: 'notepad', ini: 'notepad', inf: 'notepad', cfg: 'notepad', md: 'notepad', csv: 'notepad', xml: 'notepad', css: 'notepad', js: 'notepad', json: 'notepad', bat: 'notepad', '': null,
    png: 'imgview', jpg: 'imgview', jpeg: 'imgview', gif: 'imgview', bmp: 'imgview', svg: 'imgview', webp: 'imgview', ico: 'imgview',
    htm: 'iexplore', html: 'iexplore', url: 'iexplore',
    wma: 'wmplayer', mp3: 'wmplayer', wav: 'wmplayer', mid: 'wmplayer', ogg: 'wmplayer', wmv: 'wmplayer', avi: 'wmplayer', mp4: 'wmplayer',
    rtf: 'wordpad', doc: 'winword', docx: 'winword', xls: 'excel', xlsx: 'excel', ppt: 'powerpnt', pptx: 'powerpnt'
  };
  const EXE = {
    'notepad.exe': 'notepad', 'calc.exe': 'calc', 'mspaint.exe': 'paint', 'winmine.exe': 'winmine', 'cmd.exe': 'cmd', 'iexplore.exe': 'iexplore',
    'wmplayer.exe': 'wmplayer', 'taskmgr.exe': 'taskmgr', 'sol.exe': 'sol', 'explorer.exe': 'explorer', 'wordpad.exe': 'wordpad', 'control.exe': 'control',
    'winver.exe': 'winver', 'msimn.exe': null, 'regedit.exe': null, 'virtual pc.exe': 'vpc',
    'winword.exe': 'winword', 'excel.exe': 'excel', 'powerpnt.exe': 'powerpnt'
  };
  const KNOWN_EXT = ['txt', 'url', 'lnk', 'exe', 'bmp', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'wma', 'mp3', 'wav', 'htm', 'html', 'ini', 'bat', 'log', 'rtf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'dll', 'sys', 'inf', 'ico', 'mid', 'wmv', 'avi'];
  const HIDDEN = ['RECYCLER', 'System Volume Information', 'pagefile.sys', 'hiberfil.sys', 'NTUSER.DAT', 'Cookies', 'Local Settings', 'Recent', 'boot.ini', 'INFO2', 'Default User', 'Prefetch'];

  NS.mount = async function (root, ctx) {
    const S = { root, ctx, NS, paths: NS.PATHS, em: new OSSim.Emitter(), bootTime: Date.now(), pidSeq: 1720 + Math.floor(Math.random() * 40) * 4 };
    NS.S = S; // 仅供调试/截图脚本访问当前实例；应用代码只通过 api.S 取外壳状态
    S.settings = Object.assign({}, DEFAULTS, ctx.store.get('settings', {}));
    /* 设置写入合并：拖音量等滑块时每次 input 都同步写整份设置会卡；停手 250ms 后写一次，卸载/关页/关机时立即写 */
    let saveT = 0, dirty = false;
    S.saveNow = () => { clearTimeout(saveT); if (!dirty) return; dirty = false; ctx.store.set('settings', S.settings); };
    S.save = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(S.saveNow, 250); };
    ctx.cleanup(S.saveNow);
    ctx.listen(window, 'pagehide', S.saveNow);
    S.now = () => new Date(Date.now() + (S.settings.timeOffset || 0));
    S.set = (k, v) => { S.settings[k] = v; S.save(); S.em.emit('settings', k); };
    S.ui = NS.makeUI(S);
    applyScheme();

    /* ================= 基础 ================= */
    function applyScheme() {
      root.classList.remove('xp-scheme-blue', 'xp-scheme-olive', 'xp-scheme-silver');
      root.classList.add('xp-scheme-' + (S.settings.scheme || 'blue'));
      root.classList.toggle('xp-hc', !!S.settings.highContrast);
      root.classList.toggle('xp-bigcursor', !!S.settings.bigCursor);
      if (NS.mouseFx) NS.mouseFx(root, S);
      root.classList.toggle('xp-noanim', S.settings.menuAnim === false);
      root.classList.toggle('xp-noshadow', S.settings.menuShadow === false);
    }
    S.applyScheme = applyScheme;
    function ensureDirs() {
      const fs = S.fs;
      [S.paths.desktop, S.paths.docs, S.paths.recent, S.paths.wallpapers, S.paths.recycler].forEach(p => { if (!fs.exists(p)) fs.mkdir(p, { parents: true }); });
      if (!fs.exists(S.paths.recycler + '\\INFO2')) fs.write(S.paths.recycler + '\\INFO2', '[]');
    }
    S.isHiddenPath = function (p, st) {
      if (!S.settings.showHidden && st && st.hidden) return true;
      if (S.settings.showHidden) return /\\(RECYCLER|INFO2)$/i.test(p) && false;
      const n = S.fs.basename(p);
      return HIDDEN.some(x => x.toLowerCase() === n.toLowerCase()) || n.toLowerCase() === 'desktop.ini';
    };
    S.driveLabel = d => (d.toUpperCase() === 'C:' ? '本地磁盘 (C:)' : d.toUpperCase() === 'D:' ? '本地磁盘 (D:)' : d);
    S.displayName = function (p, st) {
      if (p === '::mycomputer') return '我的电脑';
      if (p === '::network') return '网上邻居';
      if (p === '::recycle') return '回收站';
      if (p === '::control') return '控制面板';
      if (p === '::desktop') return '桌面';
      const fs = S.fs;
      const parts = fs.split(p);
      if (parts.length === 1) return S.driveLabel(parts[0]);
      if (p.toLowerCase() === S.paths.home.toLowerCase()) return S.settings.userName;
      st = st || fs.stat(p);
      const n = parts[parts.length - 1];
      if (st && !st.isDir && !S.settings.showExt) {
        const e = st.ext;
        if (e && (KNOWN_EXT.includes(e) || e === 'url' || e === 'lnk')) return n.slice(0, -(e.length + 1));
      }
      return n;
    };
    const SPECIAL_DIR_ICON = () => ({
      [S.paths.docs.toLowerCase()]: 'mydocs', [S.paths.pics.toLowerCase()]: 'mypics', [S.paths.music.toLowerCase()]: 'mymusic',
      [(S.paths.docs + '\\我的视频').toLowerCase()]: 'myvideos', [S.paths.shared.toLowerCase()]: 'shareddocs', [S.paths.favorites.toLowerCase()]: 'favorites',
      [S.paths.recent.toLowerCase()]: 'recent', ['c:\\windows\\fonts']: 'fonts', [S.paths.desktop.toLowerCase()]: 'desktop',
      [(S.paths.shared + '\\共享图片').toLowerCase()]: 'mypics', [(S.paths.shared + '\\共享音乐').toLowerCase()]: 'mymusic'
    });
    S.iconFor = function (st) {
      if (!st) return 'unknown';
      if (st.icon) return st.icon;
      const p = st.path || '';
      if (st.isDir) {
        if (/^[a-z]:\\?$/i.test(p) || S.fs.split(p).length === 1) return 'harddrive';
        return SPECIAL_DIR_ICON()[p.toLowerCase()] || 'folder';
      }
      const si = NS.xpStore && NS.xpStore.iconForFile(S, st); if (si) return si;
      if (st.ext === 'exe') { const a = EXE[st.name.toLowerCase()]; if (a && NS.apps[a]) return NS.apps[a].icon; return 'exe'; }
      return NS.fileIcon(st);
    };
    S.typeName = function (st) {
      if (!st) return '';
      if (st.isDir) return S.fs.split(st.path).length === 1 ? '本地磁盘' : '文件夹';
      const e = st.ext;
      return ({ txt: '文本文档', log: '文本文档', ini: '配置设置', inf: '安装信息', bat: 'MS-DOS 批处理文件', exe: '应用程序', dll: '应用程序扩展', sys: '系统文件',
        png: 'PNG 图像', jpg: 'JPEG 图像', jpeg: 'JPEG 图像', gif: 'GIF 图像', bmp: 'BMP 图像', svg: 'SVG 文档', wma: 'Windows Media 音频文件', mp3: 'MP3 格式声音',
        wav: '波形声音', htm: 'HTML 文档', html: 'HTML 文档', url: 'Internet 快捷方式', lnk: '快捷方式', rtf: 'RTF 格式', doc: 'Microsoft Word 文档', docx: 'Microsoft Office Word 文档', xls: 'Microsoft Excel 工作表', xlsx: 'Microsoft Office Excel 工作表', ppt: 'Microsoft PowerPoint 演示文稿', pptx: 'Microsoft Office PowerPoint 演示文稿', zip: '压缩(zipped)文件夹' })[e] ||
        (e ? e.toUpperCase() + ' 文件' : '文件');
    };
    S.assocFor = function (st) {
      if (!st) return null;
      if (st.isDir) return 'explorer';
      if (st.ext === 'exe') return EXE[st.name.toLowerCase()] !== undefined ? EXE[st.name.toLowerCase()] : 'badexe';
      return ASSOC[st.ext] || null;
    };

    /* ================= 窗口管理 ================= */
    function frame(win) {
      const o = win.opts, help = win.data && win.data.help;
      const showMinMax = o.minimizable || o.maximizable;
      return '<div class="xp-tb" data-wm-drag><span class="xp-tb-ico" data-wm-icon>' + (win.icon || '') + '</span>' +
        '<span class="xp-tb-text" data-wm-title>' + esc(win.title) + '</span><div class="xp-tb-btns">' +
        (help ? '<button class="xp-tbb help" data-wm-nodrag title="帮助"></button>' : '') +
        (showMinMax ? '<button class="xp-tbb min" data-wm-min title="最小化"' + (o.minimizable ? '' : ' disabled') + '></button><button class="xp-tbb max" data-wm-max title="最大化"' + (o.maximizable ? '' : ' disabled') + '></button>' : '') +
        '<button class="xp-tbb close" data-wm-close title="关闭"></button></div></div><div class="xp-wbody" data-wm-body></div>';
    }

    /* ================= 应用启动 ================= */
    S.apiFor = function (win, def, args) {
      const cleanups = [];
      win.on('close', () => cleanups.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }));
      const pre = 'app:' + (def ? def.id : 'x') + ':';
      return {
        S, NS, fs: S.fs, win, def, args: args || {}, ui: S.ui, paths: S.paths,
        setTitle: t => win.setTitle(t), setIcon: n => win.setIcon(NS.ico(n, 16)), close: f => win.close(f),
        onClose(fn) { win.data.onClose = fn; },
        interval(fn, ms) { const t = setInterval(fn, ms); cleanups.push(() => clearInterval(t)); return t; },
        timeout(fn, ms) { const t = setTimeout(fn, ms); cleanups.push(() => clearTimeout(t)); return t; },
        listen(target, type, fn, o) { target.addEventListener(type, fn, o); cleanups.push(() => target.removeEventListener(type, fn, o)); },
        cleanup(fn) { cleanups.push(fn); },
        menubar(spec, o) { return S.ui.menubar(win.body, spec, o); },
        msgbox: o => S.ui.msgbox(Object.assign({ owner: win, title: def ? def.name : 'Windows' }, o)),
        prompt: o => S.ui.prompt(Object.assign({ owner: win }, o)),
        fileDialog: o => S.ui.fileDialog(Object.assign({ owner: win }, o)),
        dialog: o => S.ui.dialog(Object.assign({ owner: win }, o)),
        menu: (items, pos, o) => S.ui.menu(items, pos, o),
        open: (id, a) => S.launch(id, a), openPath: p => S.openPath(p),
        icon: (n, s) => NS.ico(n, s || 16),
        store: { get: (k, d) => ctx.store.get(pre + k, d), set: (k, v) => ctx.store.set(pre + k, v) },
        about: o => S.launch('winver', Object.assign({ owner: win }, o)),
        tip: (el, t) => S.ui.tip(el, t)
      };
    };
    S.launch = function (id, args) {
      args = args || {};
      const def = NS.apps[id];
      if (!def) { S.ui.msgbox({ title: 'Windows', icon: 'error', text: 'Windows 找不到“' + id + '”。请确定文件名是否正确后，再试一次。' }); return null; }
      if (def.run) return def.run(S.apiFor({ on() {}, data: {}, close() {}, setTitle() {}, setIcon() {} }, def, args), args);
      const reuse = def.single ? S.wm.find(id) : def.reuseBy ? S.wm.findAll(id).find(w => def.reuseBy(w, args)) : null;
      if (reuse) { const ex = reuse; if (ex.state === 'min') ex.restore(); ex.focus(); if (ex.data.reuse) ex.data.reuse(args); return ex; }
      if (false) {
        const ex = S.wm.find(id);
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); if (ex.data.reuse) ex.data.reuse(args); return ex; }
      }
      if (!def.noMfu) { const m = S.settings.mfu; m[id] = (m[id] || 0) + 1; S.save(); }
      const sz = def.size ? def.size(args, S) : def;
      const win = S.wm.open({
        app: id, title: def.title ? def.title(args, S) : def.name, icon: NS.ico(args.icon || def.icon, 16),
        w: sz.w || 600, h: sz.h || 420, minW: sz.minW || def.minW || 200, minH: sz.minH || def.minH || 120, x: args.x, y: args.y,
        resizable: sz.resizable != null ? sz.resizable : def.resizable !== false, maximizable: sz.maximizable != null ? sz.maximizable : def.maximizable !== false, minimizable: def.minimizable !== false,
        cls: 'xp-w-' + id, center: !!def.center, state: (def.max || args.max) ? 'max' : undefined,
        owner: args.owner || null, modal: !!args.owner && !!def.modal,
        data: { appDef: def, help: def.help, noTask: !!args.owner, pid: (S.pidSeq += 4) },
        render(body, w) {
          body.classList.add('xpui', 'xp-app', 'xp-app-' + id);
          const api = S.apiFor(w, def, args);
          w.data.api = api;
          def.render(body, api);
        },
        onClose: w => (w.data.onClose ? w.data.onClose() : undefined)
      });
      S.em.emit('launch', id);
      return win;
    };
    S.openPath = function (p, o) {
      o = o || {};
      if (!p) return;
      if (p.indexOf('::') === 0) {
        if (p === '::control') return S.launch('control');
        return S.launch('explorer', { path: p });
      }
      const st = S.fs.stat(p);
      if (!st) { S.ui.msgbox({ title: S.fs.basename(p) || 'Windows', icon: 'error', text: 'Windows 找不到“' + p + '”。请确定文件名是否正确后，再试一次。要搜索文件，请单击“开始”按钮，然后单击“搜索”。' }); return; }
      if (st.isDir) return S.launch('explorer', Object.assign({ path: st.path }, o));
      if ((st.ext === 'exe' || st.ext === 'lnk') && NS.xpStore && NS.xpStore.open(S, st)) return;
      const a = S.assocFor(st);
      if (st.ext !== 'exe') addRecent(st.path);
      if (a === 'badexe') { S.ui.msgbox({ title: st.name, icon: 'error', text: st.path + ' 不是有效的 Win32 应用程序。' }); return; }
      if (a === null && st.ext === 'exe') { S.ui.msgbox({ title: st.name, icon: 'warning', text: '此复刻版本中没有包含“' + st.name + '”。' }); return; }
      if (a) return S.launch(a, st.ext === 'exe' ? {} : { path: st.path });   // 双击程序文件 = 启动程序，不把 .exe 当文档打开
      return openWith(st);
    };
    function openWith(st) {
      const apps = ['notepad', 'wordpad', 'winword', 'excel', 'powerpnt', 'paint', 'imgview', 'iexplore', 'wmplayer'].filter(a => NS.apps[a]);
      let sel = 0;
      const win = S.ui.dialog({
        title: '打开方式', w: 410, h: 330, icon: '',
        html: '<div class="xp-dlg"><div style="display:flex;gap:10px;align-items:center">' + NS.ico('unknown', 32) + '<div>请选择您想用来打开此文件的程序:<br><br>文件: ' + esc(st.name) + '</div></div>' +
          '<div class="xp-list" style="flex:1">' + apps.map((a, i) => '<div class="row' + (i === 0 ? ' sel' : '') + '" data-i="' + i + '">' + NS.ico(NS.apps[a].icon, 32) + ' ' + esc(NS.apps[a].name) + '</div>').join('') + '</div>' +
          '<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>'
      });
      const l = win.body.querySelector('.xp-list');
      l.addEventListener('click', e => { const r = e.target.closest('.row'); if (!r) return; sel = +r.getAttribute('data-i'); qa('.row', l).forEach(x => x.classList.toggle('sel', x === r)); });
      l.addEventListener('dblclick', () => win.body.querySelector('[data-ok]').click());
      win.body.querySelector('[data-ok]').addEventListener('click', () => { win.close(true); S.launch(apps[sel], { path: st.path }); });
      win.body.querySelector('[data-cancel]').addEventListener('click', () => win.close(true));
    }
    function addRecent(p) {
      const r = S.settings.recent.filter(x => x.toLowerCase() !== p.toLowerCase());
      r.unshift(p); S.settings.recent = r.slice(0, 15); S.save();
    }
    S.addRecent = addRecent;

    /* ================= 回收站 ================= */
    function recInfo() { try { return JSON.parse(S.fs.read(S.paths.recycler + '\\INFO2')) || []; } catch (e) { return []; } }
    function recSave(a) { S.fs.write(S.paths.recycler + '\\INFO2', JSON.stringify(a)); S.em.emit('recycle'); }
    S.recycleList = recInfo;
    S.recycle = function (paths) {
      const info = recInfo(); let n = info.reduce((m, x) => Math.max(m, +(/\d+/.exec(x.id) || [0])[0]), 0);
      paths.forEach(p => {
        const st = S.fs.stat(p); if (!st) return;
        const id = 'D' + p[0].toLowerCase() + (++n) + (st.ext && !st.isDir ? '.' + st.ext : '');
        let size = 0; if (st.isDir) S.fs.walk(p, s => { size += s.size; }); else size = st.size;
        S.fs.mv(p, S.paths.recycler + '\\' + id);
        info.push({ id, orig: st.path, name: st.name, time: Date.now(), size, isDir: st.isDir });
      });
      recSave(info);
    };
    S.restore = function (ids) {
      const info = recInfo();
      ids.forEach(id => {
        const i = info.findIndex(x => x.id === id); if (i < 0) return;
        const it = info[i];
        const dir = S.fs.dirname(it.orig);
        if (!S.fs.exists(dir)) S.fs.mkdir(dir, { parents: true });
        let dst = it.orig;
        if (S.fs.exists(dst)) { const ext = it.isDir || it.name.indexOf('.') < 0 ? '' : it.name.slice(it.name.lastIndexOf('.')); dst = S.fs.join(S.fs.split(dir).concat(S.fs.uniqueName(dir, ext ? it.name.slice(0, -ext.length) : it.name, ext))); }
        try { S.fs.mv(S.paths.recycler + '\\' + it.id, dst); } catch (e) { console.error(e); }
        info.splice(i, 1);
      });
      recSave(info);
    };
    S.purge = function (ids) {
      const info = recInfo();
      (ids || info.map(x => x.id)).forEach(id => {
        const i = info.findIndex(x => x.id === id); if (i < 0) return;
        S.fs.rm(S.paths.recycler + '\\' + id, { recursive: true, force: true });
        info.splice(i, 1);
      });
      recSave(info);
    };
    S.emptyRecycle = async function (owner) {
      const n = recInfo().length; if (!n) return;
      const r = await S.ui.msgbox({ owner, title: '确认删除多个文件', icon: 'warning', text: '确实要删除这 ' + n + ' 项吗?', buttons: ['是(&Y)', '否(&N)'] });
      if (r === 0) { S.purge(); S.sound('recycle'); }
    };
    /* 删除（带确认），shift = 永久删除 */
    S.deleteFiles = async function (paths, o) {
      o = o || {};
      paths = paths.filter(p => S.fs.exists(p)); if (!paths.length) return false;
      const perm = o.shift || paths.some(p => p[0].toUpperCase() !== 'C' && p[0].toUpperCase() !== 'D');
      const one = paths.length === 1 ? S.fs.stat(paths[0]) : null;
      const text = perm
        ? (one ? '确实要删除“' + S.displayName(one.path, one) + '”吗?' : '确实要删除这 ' + paths.length + ' 项吗?')
        : (one ? '确实要把“' + S.displayName(one.path, one) + '”' + (one.isDir ? '和其所有内容' : '') + '删除并将所有内容移入回收站吗?' : '确实要将这 ' + paths.length + ' 项发送到回收站吗?');
      const r = await S.ui.msgbox({ owner: o.owner, title: one ? (one.isDir ? '确认文件夹删除' : '确认文件删除') : '确认删除多个文件', icon: perm ? 'warning' : 'recycle-full', text, buttons: ['是(&Y)', '否(&N)'] });
      if (r !== 0) return false;
      try {
        if (perm) paths.forEach(p => S.fs.rm(p, { recursive: true, force: true }));
        else S.recycle(paths);
        S.sound('recycle');
      } catch (e) { S.ui.msgbox({ owner: o.owner, title: '删除文件出错', icon: 'error', text: '无法删除: ' + e.message }); }
      return true;
    };

    /* ================= 文件剪贴板 / 复制粘贴 ================= */
    S.clip = null;
    S.setClip = (op, paths) => { S.clip = { op, paths: paths.slice() }; S.em.emit('clip'); };
    S.paste = function (dir, owner) {
      if (!S.clip || dir.indexOf('::') === 0) return;
      const fs = S.fs;
      S.clip.paths.forEach(src => {
        if (!fs.exists(src)) return;
        const st = fs.stat(src);
        let name = st.name;
        const same = fs.dirname(src).toLowerCase() === dir.toLowerCase();
        if (fs.exists(fs.join(fs.split(dir).concat(name)))) {
          if (S.clip.op === 'cut' && same) return;
          const ext = st.isDir || name.indexOf('.') <= 0 ? '' : name.slice(name.lastIndexOf('.'));
          const base = ext ? name.slice(0, -ext.length) : name;
          name = fs.uniqueName(dir, '复件 ' + base, ext);
        }
        const dst = fs.join(fs.split(dir).concat(name));
        try {
          if (S.clip.op === 'cut') fs.mv(src, dst); else fs.cp(src, dst, { recursive: true });
        } catch (e) { S.ui.msgbox({ owner, title: '复制文件出错', icon: 'error', text: '无法复制 ' + st.name + ': ' + (e.code === 'EINVAL' ? '目标文件夹是源文件夹的子文件夹。' : e.message) }); }
      });
      if (S.clip.op === 'cut') S.clip = null;
      S.em.emit('clip');
    };
    S.newItem = function (dir, kind) {
      const fs = S.fs;
      if (kind === 'folder') { const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.join(fs.split(dir).concat(n))); return fs.join(fs.split(dir).concat(n)); }
      const map = { txt: ['新建 文本文档', '.txt', ''], bmp: ['新建 位图图像', '.bmp', ''], rtf: ['新建 写字板文档', '.rtf', ''] };
      const OF = OSSim.office, ofk = { docx: ['doc', 'Microsoft Office Word 文档', 'Microsoft Word'], xlsx: ['sheet', 'Microsoft Office Excel 工作表', 'Microsoft Excel'], pptx: ['slides', 'Microsoft Office PowerPoint 演示文稿', 'Microsoft PowerPoint'] }[kind];
      if (ofk) map[kind] = ['新建 ' + ofk[1], '.' + kind, OF ? OF.newContent(ofk[0], ofk[2]) : ''];
      const m = map[kind]; const n = fs.uniqueName(dir, m[0], m[1]);
      const p = fs.join(fs.split(dir).concat(n)); fs.write(p, m[2]); return p;
    };
    S.rename = function (path, newName, owner) {
      const fs = S.fs; const st = fs.stat(path); if (!st) return false;
      newName = newName.trim();
      if (!newName) return false;
      if (/[\\/:*?"<>|]/.test(newName)) { S.ui.msgbox({ owner, title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符之一:\n\\ / : * ? " < > |' }); return false; }
      if (!st.isDir && !S.settings.showExt && st.ext && KNOWN_EXT.includes(st.ext) && newName.indexOf('.') < 0) newName += '.' + st.ext;
      if (!st.isDir && !S.settings.showExt && st.ext && KNOWN_EXT.includes(st.ext) && !newName.toLowerCase().endsWith('.' + st.ext)) newName += '.' + st.ext;
      if (newName === st.name) return true;
      const dst = fs.join(fs.split(fs.dirname(path)).concat(newName));
      if (fs.exists(dst) && dst.toLowerCase() !== path.toLowerCase()) { S.ui.msgbox({ owner, title: '重命名文件或文件夹出错', icon: 'error', text: '无法重命名 ' + st.name + ': 指定的文件名与一个已存在的文件重名。请指定另一个文件名。' }); return false; }
      try { fs.mv(path, dst); } catch (e) { S.ui.msgbox({ owner, title: '重命名', icon: 'error', text: e.message }); return false; }
      // 桌面图标位置跟着走
      const ip = S.settings.iconPos; if (ip['f:' + st.name]) { ip['f:' + newName] = ip['f:' + st.name]; delete ip['f:' + st.name]; S.save(); }
      if (OSSim.winDesk && fs.dirname(path).toLowerCase() === S.paths.desktop.toLowerCase()) { S.settings.deskOrder = OSSim.winDesk.rename(S.settings.deskOrder, st.name, newName); S.save(); }
      return true;
    };

    /* ================= 属性对话框 ================= */
    S.props = function (path, owner) {
      const fs = S.fs; const st = fs.stat(path); if (!st) return;
      const isDrive = fs.split(path).length === 1;
      if (isDrive) return driveProps(path);
      let size = 0, files = 0, dirs = 0;
      if (st.isDir) fs.walk(path, (s, d) => { if (d === 0) return; if (s.isDir) dirs++; else { files++; size += s.size; } }); else size = st.size;
      const sz = n => OSSim.u.fmtBytes(n) + ' (' + n.toLocaleString('en-US') + ' 字节)';
      const dt = t => fmtDate(new Date(t), 'YYYY年M月D日，H:mm:ss');
      const app = S.assocFor(st);
      const win = S.ui.dialog({
        title: S.displayName(path, st) + ' 属性', w: 362, h: 440, help: true, owner,
        render(body) {
          body.innerHTML = '<div class="xp-dlg" style="padding:6px 6px 8px"></div>';
          const box = body.firstChild;
          const t = S.ui.tabs(box, st.isDir ? ['常规', '共享', '自定义'] : ['常规', '摘要'], (i, p) => {
            if (i > 0) { p.innerHTML = '<div style="color:#555;padding:20px 4px">' + (st.isDir ? '此复刻版本中，网络共享不可用。' : '没有可用的摘要信息。') + '</div>'; return; }
            p.innerHTML = '<div class="xp-props">' +
              '<div class="pr-h">' + NS.ico(S.iconFor(st), 32) + '<input type="text" class="pn" value="' + esc(st.name) + '"></div><div class="xp-hr"></div>' +
              '<div class="pr-r"><span>类型:</span><span>' + esc(S.typeName(st)) + '</span></div>' +
              (!st.isDir ? '<div class="pr-r"><span>打开方式:</span><span>' + (app && NS.apps[app] ? NS.ico(NS.apps[app].icon, 16) + ' ' + esc(NS.apps[app].name) : '（无）') + '</span></div>' : '') +
              '<div class="xp-hr"></div><div class="pr-r"><span>位置:</span><span>' + esc(fs.dirname(path)) + '</span></div>' +
              '<div class="pr-r"><span>大小:</span><span>' + sz(size) + '</span></div>' +
              '<div class="pr-r"><span>占用空间:</span><span>' + sz(Math.ceil(size / 4096) * 4096) + '</span></div>' +
              (st.isDir ? '<div class="pr-r"><span>包含:</span><span>' + files + ' 个文件，' + dirs + ' 个文件夹</span></div>' : '') +
              '<div class="xp-hr"></div><div class="pr-r"><span>创建时间:</span><span>' + dt(st.ctime) + '</span></div>' +
              (!st.isDir ? '<div class="pr-r"><span>修改时间:</span><span>' + dt(st.mtime) + '</span></div><div class="pr-r"><span>访问时间:</span><span>' + dt(Date.now()) + '</span></div>' : '') +
              '<div class="xp-hr"></div><div class="pr-r"><span>属性:</span><span><label><input type="checkbox">只读(<u>R</u>)</label>&nbsp;&nbsp;<label><input type="checkbox">隐藏(<u>H</u>)</label></span></div></div>';
          });
          box.appendChild(h('<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button><button class="xp-btn" data-apply disabled>应用(<u>A</u>)</button></div>'));
          box.querySelector('.xp-tabs').style.flex = '1';
          const nameIn = () => body.querySelector('.pn');
          box.querySelector('[data-ok]').addEventListener('click', () => {
            const n = nameIn() && nameIn().value;
            if (n && n !== st.name) S.rename(path, n, win);
            win.close(true);
          });
          box.querySelector('[data-cancel]').addEventListener('click', () => win.close(true));
          body.addEventListener('input', () => { box.querySelector('[data-apply]').disabled = false; });
        }
      });
    };
    function driveProps(d) {
      const fs = S.fs;
      const TOT = d[0].toUpperCase() === 'C' ? 40 * 1024 ** 3 : 80 * 1024 ** 3;
      const used = (d[0].toUpperCase() === 'C' ? 3.62 * 1024 ** 3 : 12.4 * 1024 ** 3) + fs.usage(d);
      const free = TOT - used;
      const deg = used / TOT * 360;
      const b = n => n.toLocaleString('en-US') + ' 字节';
      const g = n => (n / 1024 ** 3).toFixed(1) + ' GB';
      S.ui.dialog({
        title: S.driveLabel(d) + ' 属性', w: 362, h: 440, help: true,
        render(body, win) {
          body.innerHTML = '<div class="xp-dlg" style="padding:6px 6px 8px"></div>';
          const box = body.firstChild;
          S.ui.tabs(box, ['常规', '工具', '硬件', '共享', '配额'], (i, p) => {
            if (i === 1) { p.innerHTML = '<fieldset><legend>查错</legend><div style="display:flex;gap:10px;align-items:center">' + NS.ico('harddrive', 32) + '<div>该选项将检查卷中的错误。<br><br><button class="xp-btn">开始检查(<u>C</u>)...</button></div></div></fieldset><br><fieldset><legend>碎片整理</legend><div style="display:flex;gap:10px;align-items:center">' + NS.ico('perf', 32) + '<div>该选项将对卷中的文件进行碎片整理。<br><br><button class="xp-btn">开始整理(<u>D</u>)...</button></div></div></fieldset>'; return; }
            if (i > 1) { p.innerHTML = '<div style="color:#555;padding:20px 4px">此复刻版本中不可用。</div>'; return; }
            p.innerHTML = '<div class="xp-props">' +
              '<div class="pr-h">' + NS.ico('harddrive', 32) + '<input type="text" value=""></div><div class="xp-hr"></div>' +
              '<div class="pr-r"><span>类型:</span><span>本地磁盘</span></div><div class="pr-r"><span>文件系统:</span><span>NTFS</span></div><div class="xp-hr"></div>' +
              '<div class="pr-r"><span><i class="sw" style="background:#0000ff"></i>已用空间:</span><span>' + b(Math.round(used)) + '</span><span>' + g(used) + '</span></div>' +
              '<div class="pr-r"><span><i class="sw" style="background:#ff00ff"></i>可用空间:</span><span>' + b(Math.round(free)) + '</span><span>' + g(free) + '</span></div><div class="xp-hr"></div>' +
              '<div class="pr-r"><span>容量:</span><span>' + b(TOT) + '</span><span>' + g(TOT) + '</span></div>' +
              '<div class="pie-wrap"><div class="pie" style="--xp-deg:' + deg + 'deg"></div><div class="pie-l">驱动器 ' + d[0].toUpperCase() + '</div><button class="xp-btn">磁盘清理(<u>D</u>)</button></div>' +
              '<div class="xp-hr"></div><label><input type="checkbox">压缩驱动器以节约磁盘空间(<u>C</u>)</label><br><label><input type="checkbox" checked>允许索引服务编制该磁盘的索引以便快速搜索文件(<u>I</u>)</label></div>';
          });
          box.querySelector('.xp-tabs').style.flex = '1';
          box.appendChild(h('<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button><button class="xp-btn" disabled>应用(<u>A</u>)</button></div>'));
          box.querySelector('[data-ok]').addEventListener('click', () => win.close(true));
          box.querySelector('[data-cancel]').addEventListener('click', () => win.close(true));
        }
      });
    }

    /* ================= 壁纸 ================= */
    async function ensureWallpaper(id) {
      if (!id || id === 'none' || id.indexOf(':') > 0) return;
      const wp = NS.WALLPAPERS.find(w => w.id === id); if (!wp) return;
      const p = S.paths.wallpapers + '\\' + wp.file;
      if (S.fs.exists(p)) return;
      const cv = await NS.genWallpaper(id, 1600, 1000);
      S.fs.write(p, cv.toDataURL('image/jpeg', 0.9), { mime: 'image/jpeg' });
    }
    S.ensureWallpaper = ensureWallpaper;
    S.wallpaperPath = function (id) {
      if (!id || id === 'none') return null;
      if (id.indexOf(':') > 0) return id;
      const wp = NS.WALLPAPERS.find(w => w.id === id); return wp ? S.paths.wallpapers + '\\' + wp.file : null;
    };
    S.imageUrl = function (path) {
      try {
        const st = S.fs.stat(path); if (!st) return null;
        const d = S.fs.read(path);
        if (/^data:/.test(d)) return d;
        if (st.ext === 'svg' || /^\s*<svg/.test(d)) return OSSim.u.svgUrl(d);
        return null;
      } catch (e) { return null; }
    };
    async function applyWallpaper() {
      const wall = S.wallEl; if (!wall) return;
      const st = S.settings;
      await ensureWallpaper(st.wallpaper);
      const p = S.wallpaperPath(st.wallpaper);
      const url = p ? S.imageUrl(p) : null;
      wall.style.backgroundColor = st.bgColor || '#004e98';
      wall.style.backgroundImage = url ? 'url("' + url + '")' : 'none';
      wall.className = 'xp-wall ' + (st.wpPos || 'stretch');
    }
    S.applyWallpaper = applyWallpaper;

    /* ================= 桌面 ================= */
    function buildDesktop() {
      const desk = S.deskEl = h('<div class="xp-desktop" style="visibility:hidden"><div class="xp-wall"></div><div class="xp-icons" tabindex="-1"></div><div class="xp-wins"></div></div>');
      root.appendChild(desk);
      S.wallEl = q('.xp-wall', desk);
      S.iconsEl = q('.xp-icons', desk);
      const layer = q('.xp-wins', desk);
      S.wm = OSSim.WM.create({
        layer, frame, snap: false, dblclick: 'max', anim: { open: false, close: false, min: true }, cascade: 24,
        bounds: () => ({ x: 0, y: 0, w: layer.clientWidth, h: layer.clientHeight }),
        minimizeTarget: win => { const b = S.taskBtnFor && S.taskBtnFor(win); return b ? b.getBoundingClientRect() : null; }
      });
      applyWallpaper();
      buildTaskbar();
      initIcons();
      ctx.on('resize', () => { S.wm.relayout(); renderIcons(); });
      // 系统菜单（单击标题栏图标 / 右键标题栏）
      layer.addEventListener('contextmenu', e => {
        const tb = e.target.closest('.xp-tb'); if (!tb) return;
        e.preventDefault();
        const w = S.wm.byId(tb.closest('.wm-win').getAttribute('data-wid'));
        const p = S.ui.toRoot(e.clientX, e.clientY);
        sysMenu(w, { x: p.x, y: p.y });
      });
      layer.addEventListener('click', e => {
        const ic = e.target.closest('.xp-tb-ico'); if (!ic) return;
        const w = S.wm.byId(ic.closest('.wm-win').getAttribute('data-wid'));
        sysMenu(w, { anchor: ic });
      });
      layer.addEventListener('dblclick', e => { const ic = e.target.closest('.xp-tb-ico'); if (!ic) return; const w = S.wm.byId(ic.closest('.wm-win').getAttribute('data-wid')); if (w) w.close(); });
      layer.addEventListener('click', e => {
        const hb = e.target.closest('.xp-tbb.help'); if (!hb) return;
        S.launch('help', { topic: 'dialogs' });
      });
      S.wm.on('open', () => renderTasks());
      S.wm.on('close', () => renderTasks());
      S.wm.on('focus', () => renderTasks());
      S.wm.on('state', () => renderTasks());
      S.wm.on('title', () => renderTasks());
      S.wm.on('icon', () => renderTasks());
    }
    /* 单击桌面：所有窗口失去激活（内核 wm.blurAll） */
    function deactivateWindows() { S.wm.blurAll(); renderTasks(); }
    const deskActive = () => !S.wm.active();
    function sysMenu(w, pos) {
      if (!w) return;
      S.ui.menu([
        { label: '还原(&R)', icon: null, disabled: w.state === 'normal', action: () => w.state === 'min' ? w.restore() : w.unmaximize() },
        { label: '移动(&M)', disabled: w.state !== 'normal' },
        { label: '大小(&S)', disabled: w.state !== 'normal' || !w.opts.resizable },
        { label: '最小化(&N)', disabled: !w.opts.minimizable || w.state === 'min', action: () => w.minimize() },
        { label: '最大化(&X)', disabled: !w.opts.maximizable || w.state === 'max', action: () => w.maximize() },
        '-',
        { label: '关闭(&C)', key: 'Alt+F4', bold: true, action: () => w.close() }
      ], pos);
    }
    S.sysMenu = sysMenu;

    /* ---------- 桌面图标 ---------- */
    const CELL_W = 76, CELL_H = 75, PAD_X = 2, PAD_Y = 4;
    let sel = new Set(), focusKey = null, items = [];
    function sysItems() {
      const full = recInfo().length > 0;
      return [
        { key: 'sys:mydocs', name: '我的文档', icon: 'mydocs', sys: true, open: () => S.openPath(S.paths.docs), path: S.paths.docs, isFolder: true },
        { key: 'sys:mycomputer', name: '我的电脑', icon: 'mycomputer', sys: true, open: () => S.openPath('::mycomputer') },
        { key: 'sys:network', name: '网上邻居', icon: 'network', sys: true, open: () => S.openPath('::network') },
        { key: 'sys:ie', name: 'Internet Explorer', icon: 'ie', sys: true, open: () => S.launch('iexplore') },
        { key: 'sys:recycle', name: '回收站', icon: full ? 'recycle-full' : 'recycle', sys: true, open: () => S.openPath('::recycle'), corner: true }
      ];
    }
    function gridDims() {
      const W = S.iconsEl.clientWidth || (root.clientWidth), H = S.iconsEl.clientHeight || (root.clientHeight - 30);
      return { cols: Math.max(1, Math.floor((W - PAD_X) / CELL_W)), rows: Math.max(1, Math.floor((H - PAD_Y) / CELL_H)) };
    }
    function collectItems() {
      let files = [];
      try { files = S.fs.list(S.paths.desktop, null, { hidden: S.settings.showHidden }).filter(st => !S.isHiddenPath(st.path, st)); } catch (e) {}
      if (OSSim.winDesk) files = OSSim.winDesk.sort(files, S.settings.deskOrder, st => st.name);   // 按放上桌面的先后
      return sysItems().concat(files.map(st => ({
        key: 'f:' + st.name, name: S.displayName(st.path, st), icon: S.iconFor(st), path: st.path, st, isFolder: st.isDir,
        shortcut: st.ext === 'url' || st.ext === 'lnk', open: () => S.openPath(st.path)
      })));
    }
    function layoutItems() {
      const { cols, rows } = gridDims();
      const pos = S.settings.iconPos;
      const used = new Set();
      const cellKey = (c, r) => c + ',' + r;
      const out = new Map();
      if (!S.settings.autoArrange) {
        items.forEach(it => {
          const p = pos[it.key];
          if (p && p.c < cols && p.r < rows && !used.has(cellKey(p.c, p.r))) { out.set(it.key, p); used.add(cellKey(p.c, p.r)); }
        });
      }
      // 回收站默认放在右下角
      items.forEach(it => {
        if (out.has(it.key) || !it.corner || S.settings.autoArrange) return;
        let c = cols - 1, r = rows - 1;
        while (used.has(cellKey(c, r)) && r > 0) r--;
        out.set(it.key, { c, r }); used.add(cellKey(c, r));
      });
      let c = 0, r = 0;
      items.forEach(it => {
        if (out.has(it.key)) return;
        while (used.has(cellKey(c, r))) { r++; if (r >= rows) { r = 0; c++; } }
        out.set(it.key, { c, r }); used.add(cellKey(c, r));
      });
      return out;
    }
    function renderIcons() {
      if (!S.iconsEl) return;
      items = collectItems();
      const lay = layoutItems();
      S.iconsEl.innerHTML = '';
      if (!S.settings.showIcons) return;
      items.forEach(it => {
        const p = lay.get(it.key);
        const url = NS.iconUrl(it.icon);
        const el = h('<div class="xp-dicon' + (sel.has(it.key) ? ' sel' : '') + (focusKey === it.key ? ' focus' : '') + (S.clip && S.clip.op === 'cut' && it.path && S.clip.paths.includes(it.path) ? ' cut' : '') + '" data-k="' + esc(it.key) + '">' +
          '<div class="ic" style="--xp-m:url(&quot;' + url + '&quot;)"><img src="' + url + '" alt="" draggable="false">' + (it.shortcut ? '<img class="ov" src="' + NS.iconUrl('shortcut') + '" alt="">' : '') + '</div>' +
          '<div class="lb">' + esc(it.name) + '</div></div>');
        el.style.left = (PAD_X + p.c * CELL_W) + 'px'; el.style.top = (PAD_Y + p.r * CELL_H) + 'px';
        el._it = it; el._cell = p;
        S.iconsEl.appendChild(el);
      });
    }
    S.refreshDesktop = renderIcons;
    function setSel(keys, focus) {
      sel = new Set(keys); focusKey = focus === undefined ? (keys[keys.length - 1] || null) : focus;
      qa('.xp-dicon', S.iconsEl).forEach(el => { const k = el.getAttribute('data-k'); el.classList.toggle('sel', sel.has(k)); el.classList.toggle('focus', k === focusKey); });
    }
    function itemByKey(k) { return items.find(i => i.key === k); }
    function selPaths() { return [...sel].map(itemByKey).filter(i => i && i.path && !i.sys).map(i => i.path); }
    function initIcons() {
      const el = S.iconsEl;
      renderIcons();
      S.fs.on('change', ev => {
        const d = S.paths.desktop.toLowerCase();
        const hit = [ev.path, ev.path2].some(p => p && (p.toLowerCase().indexOf(d) === 0 || p.toLowerCase().indexOf('c:\\recycler') === 0));
        if (hit) renderIcons();
      });
      S.em.on('recycle', renderIcons);
      S.em.on('clip', renderIcons);
      el.addEventListener('pointerdown', e => {
        if (e.button === 2) return;
        S.ui.closeMenus();
        closeStart();
        deactivateWindows();
        const ic = e.target.closest('.xp-dicon');
        if (ic && e.target.closest('.ren')) return;
        commitRename();
        if (!ic) { if (!e.ctrlKey) setSel([]); rubber(e); return; }
        const k = ic.getAttribute('data-k');
        if (e.ctrlKey) { const s = new Set(sel); s.has(k) ? s.delete(k) : s.add(k); setSel([...s], k); }
        else if (!sel.has(k)) setSel([k]);
        else { focusKey = k; setSel([...sel], k); }
        dragIcons(e, ic);
      });
      el.addEventListener('dblclick', e => {
        const ic = e.target.closest('.xp-dicon'); if (!ic || e.target.closest('.ren')) return;
        const it = itemByKey(ic.getAttribute('data-k')); if (it) it.open();
      });
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        commitRename();
        deactivateWindows();
        const p = S.ui.toRoot(e.clientX, e.clientY);
        const ic = e.target.closest('.xp-dicon');
        if (ic) { const k = ic.getAttribute('data-k'); if (!sel.has(k)) setSel([k]); iconMenu(itemByKey(k), p); }
        else { setSel([]); desktopMenu(p); }
      });
    }
    function rubber(e) {
      const start = S.ui.toRoot(e.clientX, e.clientY);
      const base = new Set(e.ctrlKey ? sel : []);
      let box = null;
      const mv = ev => {
        const p = S.ui.toRoot(ev.clientX, ev.clientY);
        const x = Math.min(p.x, start.x), y = Math.min(p.y, start.y), w = Math.abs(p.x - start.x), hh = Math.abs(p.y - start.y);
        if (!box && w + hh < 4) return;
        if (!box) { box = h('<div class="xp-rubber"></div>'); S.iconsEl.appendChild(box); }
        Object.assign(box.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
        const keys = new Set(base);
        qa('.xp-dicon', S.iconsEl).forEach(ic => {
          const r = { x: ic.offsetLeft + 20, y: ic.offsetTop, w: 36, h: ic.offsetHeight };
          if (r.x < x + w && r.x + r.w > x && r.y < y + hh && r.y + r.h > y) keys.add(ic.getAttribute('data-k'));
        });
        setSel([...keys], null);
      };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (box) box.remove(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    function dragIcons(e, ic) {
      const start = S.ui.toRoot(e.clientX, e.clientY);
      let ghosts = null, target = null;
      const els = qa('.xp-dicon.sel', S.iconsEl);
      const mv = ev => {
        const p = S.ui.toRoot(ev.clientX, ev.clientY);
        const dx = p.x - start.x, dy = p.y - start.y;
        if (!ghosts) {
          if (Math.abs(dx) + Math.abs(dy) < 5) return;
          ghosts = els.map(el => { const g = el.cloneNode(true); g.classList.add('xp-ghost'); g.style.left = el.offsetLeft + 'px'; g.style.top = el.offsetTop + 'px'; g._x = el.offsetLeft; g._y = el.offsetTop; S.iconsEl.appendChild(g); return g; });
        }
        ghosts.forEach(g => { g.style.left = (g._x + dx) + 'px'; g.style.top = (g._y + dy) + 'px'; });
        // 放置目标：回收站 / 文件夹 / 我的文档
        const under = qa('.xp-dicon:not(.xp-ghost)', S.iconsEl).find(x => !x.classList.contains('sel') && p.x >= x.offsetLeft + 14 && p.x <= x.offsetLeft + 62 && p.y >= x.offsetTop && p.y <= x.offsetTop + 40);
        const it = under && itemByKey(under.getAttribute('data-k'));
        const ok = it && (it.key === 'sys:recycle' || it.isFolder);
        if (target && target !== under) target.classList.remove('sel');
        target = ok ? under : null;
        if (target) target.classList.add('sel');
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (!ghosts) return;
        ghosts.forEach(g => g.remove());
        const p = S.ui.toRoot(ev.clientX, ev.clientY);
        if (target) {
          const it = itemByKey(target.getAttribute('data-k'));
          target.classList.remove('sel');
          const paths = selPaths();
          if (it.key === 'sys:recycle') { if (paths.length) { S.recycle(paths); S.sound('recycle'); } return; }
          if (it.isFolder && it.path) { paths.forEach(src => { try { if (src.toLowerCase() !== it.path.toLowerCase()) S.fs.mv(src, it.path); } catch (er) { S.ui.msgbox({ title: '移动文件出错', icon: 'error', text: er.message }); } }); return; }
        }
        if (S.settings.autoArrange) return;
        // 移动到新格子
        const { cols, rows } = gridDims();
        const lay = layoutItems();
        const occupied = new Map(); lay.forEach((v, k) => { if (!sel.has(k)) occupied.set(v.c + ',' + v.r, k); });
        const dx = p.x - start.x, dy = p.y - start.y;
        const pos = S.settings.iconPos;
        els.forEach(el => {
          const k = el.getAttribute('data-k');
          let c = Math.round((el.offsetLeft + dx - PAD_X) / CELL_W), r = Math.round((el.offsetTop + dy - PAD_Y) / CELL_H);
          c = Math.max(0, Math.min(cols - 1, c)); r = Math.max(0, Math.min(rows - 1, r));
          // 找最近的空格
          let best = null, bd = 1e9;
          for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) {
            if (occupied.has(cc + ',' + rr)) continue;
            const d = (cc - c) ** 2 + (rr - r) ** 2; if (d < bd) { bd = d; best = { c: cc, r: rr }; }
          }
          if (best) { pos[k] = best; occupied.set(best.c + ',' + best.r, k); }
        });
        // 其余图标固定在当前位置
        lay.forEach((v, k) => { if (!sel.has(k) && !pos[k]) pos[k] = v; });
        S.save(); renderIcons();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    let renaming = null;
    function startRename(key) {
      const el = q('.xp-dicon[data-k="' + CSS.escape(key) + '"]', S.iconsEl); const it = itemByKey(key);
      if (!el || !it || (it.sys && key !== 'sys:recycle' && key !== 'sys:mydocs' && false)) return;
      if (it.sys) return;
      const lb = q('.lb', el); lb.style.display = 'none';
      const ta = h('<textarea class="ren" spellcheck="false"></textarea>');
      ta.value = it.st.isDir || S.settings.showExt ? it.st.name : S.displayName(it.path, it.st);
      el.appendChild(ta); ta.focus(); ta.select();
      renaming = { key, ta, it };
      ta.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
        else if (e.key === 'Escape') { renaming = null; renderIcons(); }
      });
      ta.addEventListener('blur', () => setTimeout(commitRename, 0));
    }
    function commitRename() {
      if (!renaming) return;
      const r = renaming; renaming = null;
      const v = r.ta.value.replace(/\n/g, '');
      if (v && v !== S.displayName(r.it.path, r.it.st)) S.rename(r.it.path, v);
      renderIcons();
    }
    function iconMenu(it, p) {
      if (!it) return;
      const multi = sel.size > 1;
      const paths = selPaths();
      const sysMenus = {
        'sys:mycomputer': [{ label: '打开(&O)', bold: true, action: it.open }, { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: '::mycomputer', folders: true }) }, { label: '搜索(&E)...', action: () => S.launch('explorer', { path: '::mycomputer', search: true }) }, { label: '管理(&G)', disabled: true }, '-',
          { label: '映射网络驱动器(&N)...', disabled: true }, { label: '断开网络驱动器(&I)...', disabled: true }, '-', { label: '创建快捷方式(&S)', disabled: true }, { label: '删除(&D)', action: hideSysIcon }, { label: '重命名(&M)', disabled: true }, '-', { label: '属性(&R)', action: () => S.launch('sysprops') }],
        'sys:recycle': [{ label: '打开(&O)', bold: true, action: it.open }, { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: '::recycle', folders: true }) }, { label: '清空回收站(&B)', disabled: !recInfo().length, action: () => S.emptyRecycle() }, '-', { label: '创建快捷方式(&S)', disabled: true }, '-', { label: '属性(&R)', action: () => S.ui.msgbox({ title: '回收站 属性', icon: 'recycle', text: '全局设置: 所有驱动器使用同一设置\n回收站最大空间: 驱动器的 10%\n\n☑ 显示删除确认对话框' }) }],
        'sys:network': [{ label: '打开(&O)', bold: true, action: it.open }, { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: '::network', folders: true }) }, { label: '搜索计算机(&C)...', disabled: true }, '-', { label: '映射网络驱动器(&N)...', disabled: true }, { label: '断开网络驱动器(&I)...', disabled: true }, '-', { label: '创建快捷方式(&S)', disabled: true }, { label: '删除(&D)', action: hideSysIcon }, { label: '重命名(&M)', disabled: true }, '-', { label: '属性(&R)', action: () => S.launch('netconn') }],
        'sys:mydocs': [{ label: '打开(&O)', bold: true, action: it.open }, { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: S.paths.docs, folders: true }) }, { label: '搜索(&E)...', action: () => S.launch('explorer', { path: S.paths.docs, search: true }) }, '-', { label: '发送到(&N)', sub: [{ label: '桌面快捷方式', disabled: true }] }, '-', { label: '复制(&C)', action: () => S.setClip('copy', [S.paths.docs]) }, '-', { label: '创建快捷方式(&S)', disabled: true }, { label: '删除(&D)', action: hideSysIcon }, { label: '重命名(&M)', disabled: true }, '-', { label: '属性(&R)', action: () => S.props(S.paths.docs) }],
        'sys:ie': [{ label: '打开主页(&H)', bold: true, action: it.open }, { label: '以“无加载项”模式启动', action: it.open }, '-', { label: '创建快捷方式(&S)', disabled: true }, { label: '删除(&D)', action: hideSysIcon }, { label: '重命名(&M)', disabled: true }, '-', { label: 'Internet 属性(&R)', action: () => S.launch('control', { page: 'internet' }) }]
      };
      function hideSysIcon() { S.ui.msgbox({ title: '确认删除', icon: 'question', text: '要从桌面上删除“' + it.name + '”图标吗?\n以后可以在“显示属性”中恢复。', buttons: ['是(&Y)', '否(&N)'] }).then(r => { if (r === 0) S.ui.msgbox({ title: '提示', icon: 'info', text: '为方便体验，此复刻版本保留了系统图标。' }); }); }
      if (it.sys && !multi) { S.ui.menu(sysMenus[it.key], p); return; }
      const st = it.st;
      const app = st && S.assocFor(st);
      S.ui.menu([
        { label: st && st.isDir ? '打开(&O)' : '打开(&O)', bold: true, action: () => [...sel].map(itemByKey).forEach(i => i && i.open()) },
        st && st.isDir ? { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: st.path, folders: true }) } : null,
        st && !st.isDir && (st.ext === 'txt' || st.ext === 'bat' || st.ext === 'ini') && !multi ? { label: '编辑(&E)', action: () => S.launch('notepad', { path: st.path }) } : null,
        st && !st.isDir && /^(png|bmp|jpg|jpeg|gif|svg)$/.test(st.ext) && !multi ? { label: '编辑(&E)', action: () => S.launch('paint', { path: st.path }) } : null,
        st && !st.isDir ? { label: '打印(&P)', disabled: true } : null,
        st && !st.isDir && !multi ? { label: '打开方式(&H)', sub: () => ['notepad', 'wordpad', 'winword', 'excel', 'powerpnt', 'paint', 'imgview', 'iexplore', 'wmplayer'].filter(a => NS.apps[a]).map(a => ({ label: NS.apps[a].name, icon: NS.apps[a].icon, action: () => S.launch(a, { path: st.path }) })) } : null,
        '-',
        { label: '发送到(&N)', sub: [{ label: '我的文档', icon: 'mydocs', action: () => { paths.forEach(src => { try { S.fs.cp(src, S.paths.docs, { recursive: true }); } catch (e) {} }); } }, { label: '压缩(zipped)文件夹', icon: 'zip', disabled: true }, { label: '邮件接收者', icon: 'mail', disabled: true }, { label: '3.5 英寸软盘 (A:)', icon: 'floppy', disabled: true }] },
        '-',
        { label: '剪切(&T)', disabled: !paths.length, action: () => S.setClip('cut', paths) },
        { label: '复制(&C)', disabled: !paths.length, action: () => S.setClip('copy', paths) },
        '-',
        { label: '创建快捷方式(&S)', disabled: true },
        { label: '删除(&D)', disabled: !paths.length, action: () => S.deleteFiles(paths) },
        { label: '重命名(&M)', disabled: multi || it.sys, action: () => startRename(it.key) },
        '-',
        { label: '属性(&R)', action: () => S.props(it.path) }
      ].filter(Boolean), p);
    }
    function desktopMenu(p) {
      const sortBy = k => {
        const files = items.filter(i => !i.sys);
        const key = { name: i => i.name, size: i => -(i.st ? i.st.size : 0), type: i => (i.st && i.st.isDir ? '0' : '1') + (i.st ? i.st.ext : ''), time: i => -(i.st ? i.st.mtime : 0) }[k];
        files.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : a.name.localeCompare(b.name, 'zh-CN'); });
        const pos = {}; const { rows } = gridDims();
        sysItems().filter(i => !i.corner).concat(files).forEach((it, n) => { pos[it.key] = { c: Math.floor(n / rows), r: n % rows }; });
        S.settings.iconPos = pos; S.settings.deskOrder = []; S.save(); renderIcons();
      };
      S.ui.menu([
        { label: '排列图标(&I)', sub: [
          { label: '名称(&N)', action: () => sortBy('name') }, { label: '大小(&S)', action: () => sortBy('size') }, { label: '类型(&T)', action: () => sortBy('type') }, { label: '修改时间(&M)', action: () => sortBy('time') }, '-',
          { label: '按组排列(&G)', disabled: true },
          { label: '自动排列(&A)', checked: S.settings.autoArrange, action: () => { S.set('autoArrange', !S.settings.autoArrange); renderIcons(); } },
          { label: '对齐到网格(&L)', checked: S.settings.snapGrid, action: () => S.set('snapGrid', !S.settings.snapGrid) }, '-',
          { label: '显示桌面图标(&D)', checked: S.settings.showIcons, action: () => { S.set('showIcons', !S.settings.showIcons); renderIcons(); } },
          { label: '在桌面上锁定 Web 项目(&I)', disabled: true }, { label: '运行桌面清理向导(&R)', disabled: true }] },
        { label: '刷新(&E)', action: () => { S.iconsEl.style.visibility = 'hidden'; setTimeout(() => { renderIcons(); S.iconsEl.style.visibility = ''; }, 120); } },
        '-',
        { label: '粘贴(&P)', disabled: !S.clip, action: () => S.paste(S.paths.desktop) },
        { label: '粘贴快捷方式(&S)', disabled: true },
        '-',
        { label: '新建(&W)', sub: [
          { label: '文件夹(&F)', icon: 'folder', action: () => newOnDesktop('folder', p) },
          { label: '快捷方式(&S)', icon: 'shortcut', disabled: true }, '-',
          { label: '公文包', icon: 'folder', disabled: true },
          { label: '位图图像', icon: 'bmp', action: () => newOnDesktop('bmp', p) },
          { label: 'Microsoft Office Word 文档', icon: 'off:doc', action: () => newOnDesktop('docx', p) },
          { label: 'Microsoft Office PowerPoint 演示文稿', icon: 'off:slides', action: () => newOnDesktop('pptx', p) },
          { label: '写字板文档', icon: 'wordpad', action: () => newOnDesktop('rtf', p) },
          { label: '文本文档', icon: 'txt', action: () => newOnDesktop('txt', p) },
          { label: 'Microsoft Office Excel 工作表', icon: 'off:sheet', action: () => newOnDesktop('xlsx', p) },
          { label: '压缩(zipped)文件夹', icon: 'zip', disabled: true }] },
        '-',
        { label: '属性(&R)', action: () => S.launch('display') }
      ], p);
    }
    function newOnDesktop(kind, p) {
      const path = S.newItem(S.paths.desktop, kind);
      const name = S.fs.basename(path);
      const { cols, rows } = gridDims();
      const c = Math.max(0, Math.min(cols - 1, Math.round((p.x - PAD_X - 38) / CELL_W))), r = Math.max(0, Math.min(rows - 1, Math.round((p.y - PAD_Y - 20) / CELL_H)));
      const lay = layoutItems(); const occ = new Set([...lay.values()].map(v => v.c + ',' + v.r));
      if (!occ.has(c + ',' + r)) { S.settings.iconPos['f:' + name] = { c, r }; lay.forEach((v, k) => { if (!S.settings.iconPos[k]) S.settings.iconPos[k] = v; }); S.save(); }
      renderIcons(); setSel(['f:' + name]); startRename('f:' + name);
    }

    /* ================= 任务栏 ================= */
    function buildTaskbar() {
      const tb = S.taskbarEl = h('<div class="xp-taskbar" style="visibility:hidden">' +
        '<button class="xp-start" title="单击这里开始">' + NS.flagSvg().replace('<svg ', '<svg class="fl" ') + '<span class="tx">开始</span></button>' +
        '<div class="xp-ql"></div><div class="xp-tasks"></div>' +
        '<div class="xp-langbar"><span class="ch">CH</span></div>' +
        '<div class="xp-tray"><span class="ti" data-t="vol"></span><span class="ti" data-t="net">' + NS.ico('network16', 16) + '</span><span class="ti" data-t="sec">' + NS.ico('security', 16) + '</span><span class="clock"></span></div></div>');
      root.appendChild(tb);
      S.tasksEl = q('.xp-tasks', tb);
      const ql = q('.xp-ql', tb);
      [['desktop', '显示桌面', () => toggleDesktop()], ['ie', '启动 Internet Explorer 浏览器', () => S.launch('iexplore')], ['wmp', 'Windows Media Player', () => S.launch('wmplayer')]].forEach(([ic, t, fn]) => {
        const b = h('<span class="xp-ql-btn">' + NS.ico(ic, 16) + '</span>'); b.addEventListener('click', fn); S.ui.tip(b, t); ql.appendChild(b);
      });
      ql.style.display = S.settings.quickLaunch ? '' : 'none';
      const start = q('.xp-start', tb);
      start.addEventListener('pointerdown', e => { e.stopPropagation(); if (S.startEl) closeStart(); else openStart(); });
      tb.addEventListener('contextmenu', e => {
        e.preventDefault();
        const p = S.ui.toRoot(e.clientX, e.clientY);
        const t = e.target.closest('.xp-task');
        if (t) { const g = t._wins; if (g && g.length === 1) sysMenu(g[0], p); else if (g) S.ui.menu([{ label: '层叠(&S)', action: () => cascade(g) }, { label: '横向平铺(&H)', action: () => tile(g, 'h') }, { label: '纵向平铺(&E)', action: () => tile(g, 'v') }, '-', { label: '最小化组(&M)', action: () => g.forEach(w => w.minimize()) }, '-', { label: '关闭组(&C)', action: () => g.forEach(w => w.close()) }], p); return; }
        if (e.target.closest('.xp-start')) { S.ui.menu([{ label: '打开(&P)', action: () => S.openPath(S.paths.startmenu) }, { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: S.paths.startmenu, folders: true }) }, { label: '搜索(&E)...', action: () => S.launch('explorer', { path: 'C:', search: true }) }, '-', { label: '属性(&R)', action: () => S.launch('taskbarprops', { tab: 1 }) }, '-', { label: '打开所有用户(&U)', action: () => S.openPath('C:\\Documents and Settings\\All Users\\「开始」菜单') }], p); return; }
        if (e.target.closest('.clock')) { taskbarMenu(p, true); return; }
        taskbarMenu(p);
      });
      // 托盘
      const vol = q('[data-t=vol]', tb);
      let volIc = '';
      const paintVol = () => { const ic = S.settings.muted ? 'volume-mute' : 'volume'; if (ic !== volIc) { vol.innerHTML = NS.ico(ic, 16); volIc = ic; } };   // 只在静音状态变化时换图标
      paintVol(); S.em.on('settings', k => { if (k === 'muted' || k === 'volume') paintVol(); });
      vol.addEventListener('click', e => volumePopup(vol));
      vol.addEventListener('dblclick', () => S.launch('control', { page: 'sound' }));
      S.ui.tip(vol, () => '音量');
      const net = q('[data-t=net]', tb);
      S.ui.tip(net, '本地连接\n速度: 100.0 Mbps\n状态: 已连接上');
      net.addEventListener('dblclick', () => S.launch('netconn'));
      net.addEventListener('click', () => balloon(net, '本地连接 现在已连接', '速度: 100.0 Mbps', 'network16'));
      const sec = q('[data-t=sec]', tb);
      S.ui.tip(sec, 'Windows 安全中心');
      sec.addEventListener('click', () => S.launch('control', { page: 'security' }));
      const clock = q('.clock', tb);
      const tick = () => { clock.textContent = fmtDate(S.now(), S.settings.timeFmt || 'H:mm'); clock.style.display = S.settings.showClock === false ? 'none' : ''; };
      tick(); ctx.interval(tick, 1000); S.em.on('settings', k => { if (k !== 'volume' && k !== 'muted') tick(); });
      S.ui.tip(clock, () => fmtDate(S.now(), 'YYYY年M月D日 dddd'));
      clock.addEventListener('dblclick', () => S.launch('datetime'));
      q('.xp-langbar', tb).addEventListener('click', e => S.ui.menu([{ label: '中文(中国)', radio: true }, '-', { label: '显示语言栏(&S)', action: () => {} }], { anchor: e.currentTarget, side: 'top' }));
      S.ui.tip(q('.xp-langbar', tb), '中文(中国)');
      S.tasksEl.addEventListener('click', e => {
        const t = e.target.closest('.xp-task'); if (!t) return;
        const g = t._wins;
        if (g.length > 1) {
          S.ui.menu(g.map(w => ({ label: w.title, icon: null, action: () => { w.state === 'min' ? w.restore() : w.focus(); } })).concat(['-', { label: '关闭组(&C)', action: () => g.forEach(w => w.close()) }]), { anchor: t, side: 'top' });
          return;
        }
        const w = g[0];
        if (w.state === 'min') w.restore();
        else if (w === S.wm.active()) w.minimize();
        else { w.focus(); renderTasks(); }
      });
    }
    function taskbarMenu(p, clock) {
      S.ui.menu([
        { label: '工具栏(&T)', sub: [{ label: '地址', disabled: true }, { label: '链接', disabled: true }, { label: '语言栏', checked: true }, { label: '桌面', disabled: true }, { label: '快速启动', checked: S.settings.quickLaunch, action: () => { S.set('quickLaunch', !S.settings.quickLaunch); q('.xp-ql', S.taskbarEl).style.display = S.settings.quickLaunch ? '' : 'none'; } }, '-', { label: '新建工具栏(&N)...', disabled: true }] },
        clock ? { label: '调整日期/时间(&A)', action: () => S.launch('datetime') } : null,
        clock ? { label: '自定义通知(&C)...', disabled: true } : null,
        '-',
        { label: '层叠窗口(&S)', action: () => cascade(S.wm.list()) },
        { label: '横向平铺窗口(&H)', action: () => tile(S.wm.list(), 'h') },
        { label: '纵向平铺窗口(&E)', action: () => tile(S.wm.list(), 'v') },
        { label: '显示桌面(&S)', action: () => toggleDesktop() },
        '-',
        { label: '任务管理器(&K)', action: () => S.launch('taskmgr') },
        '-',
        { label: '锁定任务栏(&L)', checked: S.settings.lockTaskbar, action: () => S.set('lockTaskbar', !S.settings.lockTaskbar) },
        { label: '属性(&R)', action: () => S.launch('taskbarprops') }
      ].filter(Boolean), p);
    }
    function toggleDesktop() { S.wm.toggleDesktop(); }
    S.toggleDesktop = toggleDesktop;
    function visibleWins(list) { return list.filter(w => w.state !== 'min' && !w.data.dialog); }
    function cascade(list) {
      visibleWins(list).forEach((w, i) => { if (w.state === 'max') w.unmaximize(); w.setRect({ x: 20 + i * 26, y: 20 + i * 26 }); w.focus(); });
    }
    function tile(list, dir) {
      const ws = visibleWins(list); if (!ws.length) return;
      const W = S.wm.layer.clientWidth, H = S.wm.layer.clientHeight;
      ws.forEach((w, i) => {
        if (w.state === 'max') w.unmaximize();
        if (dir === 'h') w.setRect({ x: 0, y: Math.round(i * H / ws.length), w: W, h: Math.round(H / ws.length) });
        else w.setRect({ x: Math.round(i * W / ws.length), y: 0, w: Math.round(W / ws.length), h: H });
      });
    }
    let taskBtns = new Map();
    function renderTasks() {
      if (!S.tasksEl) return;
      const wins = S.wm.list().filter(w => !w.data.noTask);
      const active = S.wm.active();
      const avail = S.tasksEl.clientWidth || 600;
      // 按程序分组（空间不够时）
      let groups = wins.map(w => [w]);
      if (wins.length * 110 > avail) {
        const by = new Map();
        wins.forEach(w => { const k = w.app || w.id; if (!by.has(k)) by.set(k, []); by.get(k).push(w); });
        groups = [...by.values()];
      }
      S.tasksEl.innerHTML = '';
      taskBtns = new Map();
      groups.forEach(g => {
        const w = g[0];
        const isAct = g.includes(active) && active && active.state !== 'min';
        const def = w.data.appDef;
        const title = g.length > 1 ? (def ? def.name : w.title) : w.title;
        const b = h('<div class="xp-task' + (isAct ? ' active' : '') + '">' + (w.icon || '') + (g.length > 1 ? '<span class="cnt">' + g.length + '</span>' : '') + '<span class="t">' + esc(title) + '</span>' + (g.length > 1 ? '<span class="arr"></span>' : '') + '</div>');
        b._wins = g;
        S.ui.tip(b, () => (b.querySelector('.t').scrollWidth > b.querySelector('.t').clientWidth ? title : ''));
        S.tasksEl.appendChild(b);
        g.forEach(x => taskBtns.set(x, b));
      });
    }
    S.renderTasks = renderTasks;
    S.taskBtnFor = w => taskBtns.get(w) || null;
    function volumePopup(anchor) {
      if (S._volEl) { S._volEl.remove(); S._volEl = null; return; }
      const el = h('<div class="xp-volpop xpui"><div>音量</div><input type="range" min="0" max="100" orient="vertical"><label><input type="checkbox">静音(<u>M</u>)</label></div>');
      root.appendChild(el); S._volEl = el;
      const r = S.ui.rectIn(anchor);
      el.style.left = Math.min(root.clientWidth - el.offsetWidth - 2, r.x - 28) + 'px'; el.style.top = (r.y - el.offsetHeight - 6) + 'px';
      const rg = q('input[type=range]', el), cb = q('input[type=checkbox]', el);
      rg.value = S.settings.volume; cb.checked = S.settings.muted;
      rg.addEventListener('input', () => S.set('volume', +rg.value));
      rg.addEventListener('change', () => S.sound('ding'));
      cb.addEventListener('change', () => S.set('muted', cb.checked));
      const off = e => { if (!el.contains(e.target) && !anchor.contains(e.target)) { el.remove(); S._volEl = null; document.removeEventListener('pointerdown', off, true); } };
      setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
    }
    function balloon(anchor, title, text, icon, ms) {
      if (S._balloon) S._balloon.remove();
      const b = S._balloon = h('<div class="xp-balloon"><div class="bh">' + (icon ? NS.ico(icon, 16) : '') + esc(title) + '</div><div class="bt">' + esc(text) + '</div><div class="bx"></div></div>');
      root.appendChild(b);
      const r = S.ui.rectIn(anchor);
      const left = Math.min(root.clientWidth - b.offsetWidth - 6, r.x + r.w / 2 - b.offsetWidth + 34);
      b.style.left = left + 'px'; b.style.top = (r.y - b.offsetHeight - 14) + 'px';
      b.style.setProperty('--xp-tail', Math.max(10, left + b.offsetWidth - (r.x + r.w / 2) - 2) + 'px');
      const close = () => { if (S._balloon === b) S._balloon = null; b.remove(); };
      q('.bx', b).addEventListener('click', e => { e.stopPropagation(); close(); });
      b.addEventListener('click', () => { close(); b._act && b._act(); });
      setTimeout(close, ms || 9000);
      return b;
    }
    S.balloon = (t, x, ic, act) => { const b = balloon(q('.xp-tray .clock', S.taskbarEl), t, x, ic); b._act = act; return b; };

    /* ================= 「开始」菜单 ================= */
    const MFU_DEFAULT = ['notepad', 'paint', 'calc', 'winmine', 'cmd', 'sol'];
    function smItem(o) {
      return '<div class="xp-sm-item' + (o.cls ? ' ' + o.cls : '') + '" data-a="' + esc(o.a) + '">' + NS.ico(o.icon, o.size || 32) + '<span class="t">' + o.html + '</span>' + (o.sub ? '<span class="sub-arr"></span>' : '') + '</div>';
    }
    function openStart() {
      S.ui.closeMenus();
      const st = S.settings;
      const mfuIds = Object.keys(st.mfu).filter(k => NS.apps[k] && !NS.apps[k].noMfu && !['iexplore', 'wmplayer', 'vpc'].includes(k)).sort((a, b) => st.mfu[b] - st.mfu[a]);
      MFU_DEFAULT.forEach(k => { if (!mfuIds.includes(k) && NS.apps[k]) mfuIds.push(k); });
      const mfu = mfuIds.slice(0, 6);
      const el = S.startEl = h('<div class="xp-sm">' +
        '<div class="xp-sm-head"><div class="pic">' + NS.ico('avatar-' + st.avatar, 48) + '</div><span class="xp-sm-name">' + esc(st.userName) + '</span></div><div class="xp-sm-line"></div>' +
        '<div class="xp-sm-body"><div class="xp-sm-left">' +
        smItem({ a: 'app:iexplore', icon: 'ie', html: '<b>Internet</b><small>Internet Explorer</small>', cls: 'pin' }) +
        smItem({ a: 'app:wmplayer', icon: 'wmp', html: '<b>Windows Media Player</b>', cls: 'pin' }) +
        (NS.apps.vpc ? smItem({ a: 'app:vpc', icon: 'vpc', html: '<b>虚拟机</b><small>在窗口里运行其他系统</small>', cls: 'pin' }) : '') +
        '<div class="xp-sm-sep"></div>' +
        mfu.map(id => smItem({ a: 'app:' + id, icon: NS.apps[id].icon, html: esc(NS.apps[id].name), cls: 'mfu' })).join('') +
        '<div class="xp-sm-all"><div class="xp-sm-sep"></div>' + '<div class="xp-sm-item" data-a="allprogs"><span class="t">所有程序(<u>P</u>)</span>' + NS.ico('allprogs', 22) + '</div></div>' +
        '</div><div class="xp-sm-right">' +
        smItem({ a: 'path:docs', icon: 'mydocs', html: '我的文档', size: 24, cls: 'b' }) +
        smItem({ a: 'recent', icon: 'recent', html: '我最近的文档(<u>D</u>)', size: 24, cls: 'b', sub: true }) +
        smItem({ a: 'path:pics', icon: 'mypics', html: '图片收藏', size: 24, cls: 'b' }) +
        smItem({ a: 'path:music', icon: 'mymusic', html: '我的音乐', size: 24, cls: 'b' }) +
        smItem({ a: 'pc', icon: 'mycomputer', html: '我的电脑', size: 24, cls: 'b' }) +
        smItem({ a: 'net', icon: 'network', html: '网上邻居', size: 24 }) +
        '<div class="xp-sm-sep"></div>' +
        smItem({ a: 'app:control', icon: 'control', html: '控制面板(<u>C</u>)', size: 24 }) +
        smItem({ a: 'access', icon: 'internet', html: '设定程序访问和默认值', size: 24 }) +
        smItem({ a: 'printers', icon: 'printer', html: '打印机和传真', size: 24 }) +
        '<div class="xp-sm-sep"></div>' +
        smItem({ a: 'app:help', icon: 'help', html: '帮助和支持(<u>H</u>)', size: 24 }) +
        smItem({ a: 'search', icon: 'searchbig', html: '搜索(<u>S</u>)', size: 24 }) +
        smItem({ a: 'app:run', icon: 'run', html: '运行(<u>R</u>)...', size: 24 }) +
        '</div></div>' +
        '<div class="xp-sm-foot"><button data-a="logoff">' + NS.ico('logoff', 22) + '<span>注销(<u class="mn">L</u>)</span></button><button data-a="shutdown">' + NS.ico('shutdown', 22) + '<span>关闭计算机(<u class="mn">U</u>)</span></button></div></div>');
      root.appendChild(el);
      q('.xp-start', S.taskbarEl).classList.add('on');
      let hoverT = null;
      el.addEventListener('pointerdown', e => e.stopPropagation());
      el.addEventListener('pointerover', e => {
        const it = e.target.closest('.xp-sm-item'); if (!it) return;
        clearTimeout(hoverT);
        const a = it.getAttribute('data-a');
        if (a === 'allprogs' || a === 'recent') hoverT = setTimeout(() => subMenu(it, a), 380);
        else if (S.ui.menuOpen()) hoverT = setTimeout(() => { S.ui.closeMenus(); qa('.xp-sm-item.hot', el).forEach(x => x.classList.remove('hot')); }, 380);
      });
      el.addEventListener('click', e => {
        const it = e.target.closest('[data-a]'); if (!it) return;
        const a = it.getAttribute('data-a');
        if (a === 'allprogs' || a === 'recent') { clearTimeout(hoverT); subMenu(it, a); return; }
        closeStart();
        if (a.indexOf('app:') === 0) S.launch(a.slice(4));
        else if (a.indexOf('path:') === 0) S.openPath(S.paths[a.slice(5)]);
        else if (a === 'pc') S.openPath('::mycomputer');
        else if (a === 'net') S.openPath('::network');
        else if (a === 'printers') S.launch('explorer', { path: '::printers' });
        else if (a === 'search') S.launch('explorer', { path: '::mycomputer', search: true });
        else if (a === 'access') S.launch('control', { page: 'addremove' });
        else if (a === 'logoff') logoffDialog();
        else if (a === 'shutdown') shutdownDialog();
      });
      el.addEventListener('contextmenu', e => e.preventDefault());
    }
    function subMenu(it, a) {
      qa('.xp-sm-item.hot', S.startEl).forEach(x => x.classList.remove('hot'));
      it.classList.add('hot');
      const items = a === 'allprogs' ? allPrograms() : recentDocs();
      S.ui.menu(items, { anchor: it, side: 'right', alignBottom: a === 'allprogs', bottomGap: 30 }, { cls: a === 'allprogs' ? 'allprogs big' : 'sm-sub big', subCls: 'allprogs big', subDelay: 200, onClose: () => it.classList.remove('hot') });
    }
    S.menuKeep = e => !!(S.startEl && S.startEl.contains(e.target));
    function appItem(id, label) { const d = NS.apps[id]; return d ? { label: label || d.name, icon: d.icon, action: () => { closeStart(); S.launch(id); } } : null; }
    /* 「开始」菜单\程序 里的真实快捷方式（安装程序写入） */
    function progFolder(dir, skip) {
      let list = [];
      try { list = S.fs.list(dir); } catch (e) { return []; }
      return list.filter(st => !(skip || []).includes(st.name)).map(st => st.isDir
        ? { label: st.name.replace(/&/g, '&&'), icon: 'folder', sub: () => progFolder(st.path) }
        : { label: S.displayName(st.path, st).replace(/&/g, '&&'), icon: S.iconFor(st), action: () => { closeStart(); S.openPath(st.path); } });
    }
    function allPrograms() {
      return [
        { label: '设定程序访问和默认值', icon: 'internet', action: () => { closeStart(); S.launch('control', { page: 'addremove' }); } },
        { label: 'Windows Catalog', icon: 'internet', action: () => { closeStart(); S.launch('iexplore', { url: 'ossim://xp' }); } },
        { label: 'Windows Update', icon: 'internet', action: () => { closeStart(); S.launch('iexplore', { url: 'http://windowsupdate.example/' }); } },
        '-',
        { label: '附件', icon: 'folder', sub: [
          { label: '辅助工具', icon: 'folder', sub: [appItem('osk', '屏幕键盘'), { label: '放大镜', icon: 'searchbig', disabled: true }, { label: '讲述人', icon: 'sound', disabled: true }].filter(Boolean) },
          { label: '通讯', icon: 'folder', sub: [appItem('netconn', '网络连接'), { label: '新建连接向导', icon: 'netconn', disabled: true }].filter(Boolean) },
          { label: '系统工具', icon: 'folder', sub: [appItem('taskmgr'), appItem('sysprops', '系统信息'), { label: '磁盘清理', icon: 'harddrive', disabled: true }, { label: '磁盘碎片整理程序', icon: 'perf', disabled: true }, { label: '系统还原', icon: 'history', disabled: true }].filter(Boolean) },
          { label: '娱乐', icon: 'folder', sub: [appItem('wmplayer'), { label: '录音机', icon: 'sound', disabled: true }, { label: '音量控制', icon: 'volume', action: () => { closeStart(); S.launch('control', { page: 'sound' }); } }].filter(Boolean) },
          '-',
          appItem('calc'), appItem('cmd'), appItem('notepad'), appItem('paint'), appItem('wordpad'), appItem('imgview'),
          { label: 'Windows 资源管理器', icon: 'folder-tree', action: () => { closeStart(); S.launch('explorer', { path: S.paths.docs, folders: true }); } },
          appItem('tour', '漫游 Windows XP'), appItem('winver', '关于 Windows')
        ].filter(Boolean) },
        { label: '游戏', icon: 'folder', sub: [appItem('sol'), appItem('winmine'), { label: '空当接龙', icon: 'solitaire', disabled: true }, { label: '蜘蛛纸牌', icon: 'solitaire', disabled: true }, { label: '红心大战', icon: 'solitaire', disabled: true }, { label: 'Internet 游戏', icon: 'internet', disabled: true }].filter(Boolean) },
        { label: '启动', icon: 'folder', sub: () => progFolder(S.paths.startmenu + '\\程序\\启动') },
        ...progFolder(S.paths.startmenu + '\\程序', ['附件', '游戏', '启动']),
        appItem('iexplore', 'Internet Explorer'),
        { label: 'Microsoft Office', icon: 'folder', sub: [appItem('excel'), appItem('powerpnt'), appItem('winword')].filter(Boolean) },
        appItem('vpc', '虚拟机'),
        { label: 'Outlook Express', icon: 'mail', action: () => { closeStart(); S.ui.msgbox({ title: 'Outlook Express', icon: 'info', text: '此复刻版本没有包含 Outlook Express。' }); } },
        { label: '远程协助', icon: 'help', action: () => { closeStart(); S.launch('help', { topic: 'remote' }); } },
        appItem('wmplayer'),
        { label: 'Windows Messenger', icon: 'users', disabled: true },
        appItem('cmd')
      ].filter(Boolean);
    }
    function recentDocs() {
      const r = S.settings.recent.filter(p => S.fs.exists(p));
      if (!r.length) return [{ label: '(空)', disabled: true }];
      return r.map(p => { const st = S.fs.stat(p); return { label: S.displayName(p, st).replace(/&/g, '&&'), icon: S.iconFor(st), action: () => { closeStart(); S.openPath(p); } }; })
        .concat(['-', { label: '我的文档', icon: 'mydocs', action: () => { closeStart(); S.openPath(S.paths.docs); } }]);
    }
    function closeStart() {
      if (!S.startEl) return;
      S.startEl.remove(); S.startEl = null;
      S.ui.closeMenus();
      const b = S.taskbarEl && q('.xp-start', S.taskbarEl); if (b) b.classList.remove('on');
    }
    S.closeStart = closeStart;
    S.openStart = openStart;
    ctx.listen(document, 'pointerdown', e => {
      if (S.startEl && !S.startEl.contains(e.target) && !e.target.closest('.xp-menu')) closeStart();
    });

    /* ================= 欢迎屏幕 / 注销 / 关机 ================= */
    function loginScreen() {
      const st = S.settings;
      return h('<div class="xp-login">' +
        '<div class="top"></div>' +
        '<div class="mid"><div class="left">' + NS.logoHtml('login') +
        '<div class="hint">要开始，请单击您的用户名</div></div>' +
        '<div class="right"><div class="xp-user"><div class="pic">' + NS.ico('avatar-' + st.avatar, 58) + '</div><div><div class="nm">' + esc(st.userName) + '</div>' +
        '<div class="pw"><input type="password" placeholder="" aria-label="密码"><span class="go"></span></div></div></div></div>' +
        '<div class="welcome">欢迎使用</div></div>' +
        '<div class="bot"><div class="power"><span class="pb">' + powerSvg() + '</span>关闭计算机</div>' +
        '<div class="tip">在您登录之后，您可以添加或更改帐户。<br>只要进入控制面板，单击“用户帐户”。</div></div></div>');
    }
    function powerSvg() { return '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M6 5.2A6.5 6.5 0 1 0 14 5.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M10 2.5V9.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'; }
    function showLogin() {
      return new Promise(res => {
        S.deskEl.style.visibility = 'hidden'; S.taskbarEl.style.visibility = 'hidden';
        const L = S.loginEl = loginScreen();
        root.appendChild(L);
        const user = q('.xp-user', L);
        const go = async () => {
          if (S.settings.password) {
            const v = q('.pw input', L).value;
            if (v !== S.settings.password) { q('.pw input', L).value = ''; const old = q('.xp-balloon', L); if (old) old.remove(); const b = h('<div class="xp-balloon lg-bal"><div class="bh">' + NS.ico('error', 16) + '您是否忘记了密码?</div><div class="bt">请再键入一次您的密码。请确认 Caps Lock 键没有被按下。</div></div>'); q('.xp-user', L).appendChild(b); setTimeout(() => b.remove(), 6000); S.sound('error'); return; }
          }
          L.classList.add('wel');
          S.sound('logon');
          await sleep(1400);
          revealDesktop();
          L.classList.add('xp-fadeout');
          await sleep(600);
          L.remove(); S.loginEl = null;
          res();
        };
        user.addEventListener('click', e => {
          if (e.target.closest('.pw input')) return;
          if (S.settings.password) { user.classList.add('sel'); q('.pw input', L).focus(); if (e.target.closest('.go')) go(); return; }
          go();
        });
        q('.pw input', L).addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        q('.power', L).addEventListener('click', () => shutdownDialog(true));
      });
    }
    function revealDesktop(fast) {
      S.deskEl.style.visibility = '';
      if (fast) { S.taskbarEl.style.visibility = ''; S.iconsEl.style.visibility = ''; renderTasks(); return; }
      S.iconsEl.style.visibility = 'hidden';
      setTimeout(() => { S.taskbarEl.style.visibility = ''; renderTasks(); }, 500);
      setTimeout(() => { S.iconsEl.style.visibility = ''; renderIcons(); }, 900);
    }
    function afterLogin(first) {
      renderIcons(); renderTasks();
      if (ctx.openApp && first) {
        const a = ctx.openApp;
        if (NS.apps[a]) S.launch(a); else if (a.indexOf('::') === 0 || /^[a-z]:/i.test(a)) S.openPath(a);
      }
      if (!ctx.fast) {
        setTimeout(() => { if (S.taskbarEl) balloon(q('[data-t=net]', S.taskbarEl), '本地连接 现在已连接', '速度: 100.0 Mbps', 'network16', 7000); }, 2500);
        if (S.settings.firstRun) setTimeout(() => {
          const b = S.balloon('漫游 Windows XP', '单击此处了解 Windows XP 中令人兴奋的新功能。\n若要稍后游览，请单击“开始”，指向“所有程序”，再指向“附件”，然后单击“漫游 Windows XP”。', 'tour', () => S.launch('tour'));
          S.set('firstRun', false);
          return b;
        }, 10500);
      }
      resetIdle();
    }
    function dimOverlay() { const d = h('<div class="xp-dim gray"></div>'); root.appendChild(d); return d; }
    function powerDialog(title, buttons, onCancel) {
      S.ui.closeMenus(); closeStart(); atClose();
      const dim = dimOverlay();
      const box = h('<div class="xp-off"><div class="h"><span>' + esc(title) + '</span>' + NS.flagSvg() + '</div><div class="m">' +
        buttons.map((b, i) => '<div class="ob ' + b.c + (b.dis ? ' dis' : '') + '" data-i="' + i + '"><span class="bb">' + b.svg + '</span><span>' + b.label + '</span></div>').join('') +
        '</div><div class="f"><button class="xp-btn" data-cancel>取消</button></div></div>');
      root.appendChild(box);
      const close = () => { box.remove(); dim.remove(); ctx_off(); };
      box.querySelector('[data-cancel]').addEventListener('click', () => { close(); onCancel && onCancel(); });
      qa('.ob', box).forEach(o => o.addEventListener('click', () => { const b = buttons[+o.getAttribute('data-i')]; if (b.dis) return; close(); b.act(); }));
      const key = e => { if (e.key === 'Escape') { close(); onCancel && onCancel(); } };
      document.addEventListener('keydown', key); const ctx_off = () => document.removeEventListener('keydown', key);
      box.classList.add('xpui');
      setTimeout(() => box.querySelector('[data-cancel]').focus(), 30);
    }
    const ICON_STANDBY = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 6.5A7.5 7.5 0 1 0 17 6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M12 3V11" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
    const ICON_RESTART = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M18.5 9A7.5 7.5 0 1 0 19 15" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M20 3.5V10H13.5Z" fill="#fff"/></svg>';
    const ICON_USERS = '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="9" cy="8" r="3.4" fill="#fff"/><path d="M2.5 20Q3 13 9 13Q15 13 15.5 20Z" fill="#fff"/><circle cx="16.5" cy="9" r="2.8" fill="#fff" opacity=".85"/><path d="M14 13.5Q19.5 12 21.5 19H16.5" fill="#fff" opacity=".85"/></svg>';
    const ICON_KEY = '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="8" cy="12" r="4.2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M12 12H21M18 12V16M21 12V15" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
    function shutdownDialog(fromLogin) {
      powerDialog('关闭计算机', [
        { c: 'y', svg: ICON_STANDBY, label: '待机(<u>S</u>)', act: standby },
        { c: 'r', svg: ICON_STANDBY, label: '关闭(<u>U</u>)', act: () => powerOff('off') },
        { c: 'g', svg: ICON_RESTART, label: '重新启动(<u>R</u>)', act: () => powerOff('restart') }
      ]);
    }
    function logoffDialog() {
      powerDialog('注销 Windows', [
        { c: 'u', svg: ICON_USERS, label: '切换用户(<u>S</u>)', act: switchUser },
        { c: 'o', svg: ICON_KEY, label: '注销(<u>L</u>)', act: logoff }
      ]);
    }
    S.shutdownDialog = shutdownDialog;
    S.logoffDialog = logoffDialog;
    function standby() { blackout(); }
    function monitorOff() { blackout(true); }
    /* 待机 / 关闭监视器：黑屏，任意输入唤醒 */
    function blackout(soft) {
      if (S.offEl) return;
      const b = S.offEl = h('<div class="xp-standby"></div>'); root.appendChild(b);
      setTimeout(() => {
        const wake = () => { b.remove(); S.offEl = null; lastInput = Date.now(); document.removeEventListener('keydown', wake, true); document.removeEventListener('pointermove', wake, true); document.removeEventListener('pointerdown', wake, true); };
        document.addEventListener('keydown', wake, true); document.addEventListener('pointerdown', wake, true);
        if (soft) document.addEventListener('pointermove', wake, true);
      }, 600);
    }
    function byeScreen(text) {
      const L = loginScreen(); L.classList.add('wel');
      q('.welcome', L).textContent = '';
      L.appendChild(h('<div class="status">' + esc(text) + '</div>'));
      root.appendChild(L); return L;
    }
    async function powerOff(action) {
      S.wm.closeAll(true);
      const L = byeScreen('正在注销...');
      await sleep(900);
      q('.status', L).textContent = '正在保存您的设置...';
      S.fs.flush();
      await sleep(900);
      q('.status', L).textContent = 'Windows 正在关机...';
      S.sound('logoff');
      await sleep(1600);
      ctx.power(action);
    }
    async function logoff() {
      S.wm.closeAll(true);
      const L = byeScreen('正在注销...');
      S.sound('logoff');
      await sleep(900);
      q('.status', L).textContent = '正在保存您的设置...';
      S.fs.flush();
      await sleep(800);
      L.remove();
      await showLogin();
      afterLogin(false);
    }
    async function switchUser() { await showLogin(); afterLogin(false); }
    S.logoff = logoff; S.powerOff = powerOff;

    /* ================= 声音（原创合成） ================= */
    let actx = null;
    S.audio = function () {
      if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } ctx.cleanup(() => { try { actx.close(); } catch (e) {} }); }
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      return actx;
    };
    S.vol = () => (S.settings.muted ? 0 : S.settings.volume / 100);
    S.sound = function (name, force) {
      if (S.settings.sounds === false && !force) return;
      const v = S.vol(); if (!v) return;
      const a = S.audio(); if (!a) return;
      const t0 = a.currentTime + 0.02;
      const note = (f, t, d, g, type) => {
        const o = a.createOscillator(), gn = a.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        gn.gain.setValueAtTime(0, t0 + t); gn.gain.linearRampToValueAtTime(g * v * 0.25, t0 + t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + t + d);
        o.connect(gn); gn.connect(a.destination); o.start(t0 + t); o.stop(t0 + t + d + 0.05);
      };
      const N = { C4: 261.6, D4: 293.7, Eb4: 311.1, E4: 329.6, F4: 349.2, G4: 392, Ab4: 415.3, A4: 440, Bb4: 466.2, B4: 493.9, C5: 523.3, D5: 587.3, Eb5: 622.3, E5: 659.3, F5: 698.5, G5: 784, Bb5: 932.3 };
      if (name === 'logon') { [['Eb4', 0], ['Bb4', .18], ['Eb5', .36], ['G5', .54], ['Bb5', .72]].forEach(([n, t]) => note(N[n], t, 1.6 - t, .6)); note(N.Eb4 / 2, 0, 2.2, .5, 'triangle'); }
      else if (name === 'logoff') { [['Bb4', 0], ['G4', .2], ['Eb4', .4], ['Bb4', .6]].forEach(([n, t]) => note(N[n] / (t > .5 ? 2 : 1), t, 1.2, .55)); }
      else if (name === 'error') { note(N.C5, 0, .25, .7, 'triangle'); note(N.G4, .12, .4, .7, 'triangle'); }
      else if (name === 'warning') { note(N.E5, 0, .5, .6, 'triangle'); note(N.C5, 0, .5, .4); }
      else if (name === 'recycle') { const n = a.createBufferSource(), buf = a.createBuffer(1, a.sampleRate * .25, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * .5; n.buffer = buf; const g = a.createGain(); g.gain.value = v * .35; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; n.connect(f); f.connect(g); g.connect(a.destination); n.start(t0); }
      else if (name === 'menu') { note(1400, 0, .05, .2); }
      else { note(N.E5, 0, .6, .55); note(N.C5, 0.01, .6, .35); }
    };
    S.beep = icon => S.sound(icon === 'error' ? 'error' : icon === 'warning' ? 'warning' : 'ding');

    /* ================= 屏幕保护程序 ================= */
    let lastInput = Date.now(), saverEl = null;
    function resetIdle() { lastInput = Date.now(); if (saverEl) stopSaver(); }
    ['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach(t => ctx.listen(document, t, resetIdle, true));
    ctx.interval(() => {
      const st = S.settings;
      if (S.loginEl || S.offEl) return;
      const idle = Date.now() - lastInput;
      if (st.standbyAfter && idle > st.standbyAfter * 60000) { if (saverEl) { saverEl._stop && saverEl._stop(); saverEl.remove(); saverEl = null; } standby(); return; }
      if (st.monitorOff && idle > st.monitorOff * 60000) { if (saverEl) { saverEl._stop && saverEl._stop(); saverEl.remove(); saverEl = null; } monitorOff(); return; }
      if (saverEl || !st.saver || st.saver === 'none') return;
      if (idle > st.saverWait * 60000) startSaver(st.saver);
    }, 5000);
    function startSaver(kind, preview) {
      if (saverEl) return;
      saverEl = h('<div class="xp-saver"><canvas></canvas></div>');
      root.appendChild(saverEl);
      const stop = NS.runSaver(q('canvas', saverEl), kind, S);
      saverEl._stop = stop;
      if (preview) { lastInput = Date.now() + 600; setTimeout(() => { lastInput = Date.now(); }, 600); }
    }
    function stopSaver() { if (!saverEl) return; if (Date.now() < lastInput) return; saverEl._stop && saverEl._stop(); saverEl.remove(); saverEl = null; }
    S.previewSaver = k => { startSaver(k, true); };

    /* ================= Alt+Tab 切换窗口（XP 经典样式：图标网格 + 标题框，松开 Alt 切换） ================= */
    let atEl = null, atWins = [], atIdx = 0;
    function atOrder() {
      const act = S.wm.active();
      return S.wm.list().filter(w => !w.data.noTask)
        .sort((a, b) => (b === act) - (a === act) || (a.state === 'min') - (b.state === 'min') || (+b.el.style.zIndex) - (+a.el.style.zIndex));
    }
    function atIcon(w) {
      const d = w.data.appDef;
      return d && d.icon ? NS.ico(d.icon, 32) : (w.icon || NS.ico('app', 32));
    }
    function atPaint() {
      qa('.ic', atEl).forEach((c, i) => c.classList.toggle('sel', i === atIdx));
      q('.tt', atEl).textContent = atWins[atIdx] ? atWins[atIdx].title : '';
    }
    function altTab(dir) {
      if (!atEl) {
        atWins = atOrder();
        if (!atWins.length) return;
        closeStart(); S.ui.closeMenus();
        atIdx = atWins.length > 1 ? (dir > 0 ? 1 : atWins.length - 1) : 0;
        const cols = Math.min(7, atWins.length);
        atEl = h('<div class="xp-alttab"><div class="g" style="grid-template-columns:repeat(' + cols + ',43px)">' + atWins.map((w, i) => '<div class="ic" data-i="' + i + '">' + atIcon(w) + '</div>').join('') + '</div><div class="tt"></div></div>');
        root.appendChild(atEl);
        atEl.addEventListener('mousedown', e => { const c = e.target.closest('.ic'); if (c) { atIdx = +c.getAttribute('data-i'); atCommit(); } e.preventDefault(); });
        const outside = e => { if (!atEl) { document.removeEventListener('pointerdown', outside, true); return; } if (!atEl.contains(e.target)) { document.removeEventListener('pointerdown', outside, true); atCommit(); } };
        document.addEventListener('pointerdown', outside, true);
      } else atIdx = (atIdx + dir + atWins.length) % atWins.length;
      atPaint();
    }
    function atClose() { if (atEl) { atEl.remove(); atEl = null; } }
    function atCommit() {
      const w = atWins[atIdx]; atClose();
      if (!w || !S.wm.list().includes(w)) return;
      if (w.state === 'min') w.restore();
      w.focus();
    }
    let metaAlone = false;

    /* ================= 全局键盘 ================= */
    ctx.listen(document, 'keyup', e => {
      if (e.key === 'Alt' && atEl) { atCommit(); return; }
      // 单按 Win 键（按下后没有和别的键组合）→ 开始菜单
      if ((e.key === 'Meta' || e.key === 'OS') && metaAlone) {
        metaAlone = false;
        if (S.loginEl || S.offEl || root.querySelector('.xp-off')) return;
        S.startEl ? closeStart() : openStart();
      }
    });
    ctx.listen(window, 'blur', () => { metaAlone = false; atClose(); });
    ctx.listen(document, 'keydown', e => {
      if (S.loginEl) return;
      if (e.key === 'Meta' || e.key === 'OS') { metaAlone = true; return; }
      if (e.metaKey) metaAlone = false;
      if (e.altKey && e.key === 'Tab') { e.preventDefault(); altTab(e.shiftKey ? -1 : 1); return; }
      if (atEl && !e.altKey && e.key !== 'Alt') atCommit();   // Alt 已松开但没收到 keyup：按松开处理，再照常处理这个键
      if (atEl) {
        e.preventDefault();
        if (e.key === 'Escape') atClose();
        else if (e.key === 'Enter') atCommit();
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') altTab(1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') altTab(-1);
        return;
      }
      if (e.key === 'Escape' && e.ctrlKey && !e.shiftKey) { e.preventDefault(); S.startEl ? closeStart() : openStart(); return; }
      if (e.key === 'Escape' && e.ctrlKey && e.shiftKey) { e.preventDefault(); S.launch('taskmgr'); return; }
      if (e.key === 'Delete' && e.ctrlKey && e.altKey) { e.preventDefault(); S.launch('taskmgr'); return; }
      if (e.key === 'Escape' && S.startEl && !S.ui.menuOpen()) { closeStart(); return; }
      if (e.metaKey && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); S.launch('run'); return; }
      if (e.metaKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); S.openPath('::mycomputer'); return; }
      if (e.metaKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); toggleDesktop(); return; }
      if (e.altKey && e.key === 'F4') { const w = S.wm.active(); if (w) { e.preventDefault(); w.close(); } else { e.preventDefault(); shutdownDialog(); } return; }
      // 桌面键盘
      if (deskActive() && !renaming && !S.startEl && !e.target.closest('input,textarea,[contenteditable]')) {
        if (e.key === 'Delete' && sel.size) { e.preventDefault(); const ps = selPaths(); if (ps.length) S.deleteFiles(ps, { shift: e.shiftKey }); }
        else if (e.key === 'F2' && focusKey) { e.preventDefault(); startRename(focusKey); }
        else if (e.key === 'Enter' && sel.size) { e.preventDefault(); [...sel].map(itemByKey).forEach(i => i && i.open()); }
        else if (e.key === 'F5') { e.preventDefault(); renderIcons(); }
        else if (e.ctrlKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); setSel(items.map(i => i.key)); }
        else if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) { const ps = selPaths(); if (ps.length) S.setClip('copy', ps); }
        else if (e.ctrlKey && (e.key === 'x' || e.key === 'X')) { const ps = selPaths(); if (ps.length) S.setClip('cut', ps); }
        else if (e.ctrlKey && (e.key === 'v' || e.key === 'V')) { S.paste(S.paths.desktop); }
      }
    });
    root.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,[contenteditable="true"]')) e.preventDefault(); });

    /* ================= 开机 ================= */
    let bootEl = null;
    const bootStart = performance.now();
    if (!ctx.fast) {
      bootEl = h('<div class="xp-boot">' + NS.logoHtml('boot', 'Professional') +
        '<div class="xp-boot-bar"><i></i><i></i><i></i></div>' +
        '<div class="xp-boot-foot">界面复刻学习作品 · 与 Microsoft 无关</div></div>');
      root.appendChild(bootEl);
    }
    S.fs = await OSSim.VFS.open({ ns: 'xp', style: 'win', home: NS.HOME, seed: NS.seed });
    ensureDirs();
    if (NS.vmMigrate) NS.vmMigrate(S);
    if (NS.deskFill) await NS.deskFill(S);
    await ensureWallpaper(S.settings.wallpaper);
    buildDesktop();
    if (!ctx.fast) {
      const left = 3800 - (performance.now() - bootStart);
      if (left > 0) await sleep(left);
      bootEl.style.transition = 'opacity .3s'; bootEl.style.opacity = '0';
      await sleep(500);
      bootEl.remove();
      await showLogin(true);
    } else {
      revealDesktop(true);
    }
    afterLogin(true);

    ctx.cleanup(() => { if (NS.S === S) NS.S = null; });
    return S;
  };
})();
