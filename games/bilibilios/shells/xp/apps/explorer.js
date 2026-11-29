/* ===========================================================
   OSSim · Windows XP —— Windows 资源管理器（我的电脑 / 文件夹 / 回收站 / 网上邻居）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, fmtDate, fmtBytes } = OSSim.u;

  const VIEWS = [['thumbs', '缩略图(&H)'], ['tiles', '平铺(&S)'], ['icons', '图标(&N)'], ['list', '列表(&L)'], ['details', '详细信息(&D)']];
  const kb = n => (n === 0 ? '0 KB' : Math.max(1, Math.ceil(n / 1024)).toLocaleString('en-US') + ' KB');
  const dt = t => fmtDate(new Date(t), 'YYYY-M-D H:mm');

  NS.apps.explorer = {
    id: 'explorer', name: 'Windows 资源管理器', icon: 'folder-tree', w: 780, h: 540, minW: 360, minH: 240,
    title: (a, S) => S.displayName(a.path || '::mycomputer'),
    reuseBy: (w, a) => !a.folders && !a.search && w.data.path && a.path && w.data.path.toLowerCase() === String(a.path).toLowerCase(),
    render(body, api) {
      const S = api.S, fs = api.fs, ui = api.ui;
      let path = api.args.path || '::mycomputer';
      let hist = [], fwd = [];
      let side = api.args.search ? 'search' : api.args.folders ? 'folders' : 'tasks';
      let sel = new Set(), focusI = -1, entries = [], sortKey = 'name', sortDir = 1;
      let searchResults = null;
      const viewOf = p => S.settings.explorerView[p.toLowerCase()] || (p === '::mycomputer' || p === '::network' || p === '::printers' ? 'tiles' : p === '::recycle' ? 'details' : p.toLowerCase() === S.paths.pics.toLowerCase() ? 'thumbs' : 'tiles');

      body.innerHTML =
        '<div class="ex-bar ex-tools">' +
          '<span class="xp-tbtn big ex-back">' + NS.ico('back', 24) + '<span>后退</span></span><span class="xp-tbtn ex-backdd"><span class="dd"></span></span>' +
          '<span class="xp-tbtn big ex-fwd">' + NS.ico('forward', 24) + '</span><span class="xp-tbtn ex-fwddd"><span class="dd"></span></span>' +
          '<span class="xp-tbtn big ex-up">' + NS.ico('folder-up', 24) + '</span><span class="ex-sep"></span>' +
          '<span class="xp-tbtn big ex-search">' + NS.ico('searchbig', 24) + '<span>搜索</span></span>' +
          '<span class="xp-tbtn big ex-folders">' + NS.ico('folder-tree', 24) + '<span>文件夹</span></span><span class="ex-sep"></span>' +
          '<span class="xp-tbtn big ex-views">' + NS.ico('views', 24) + '<span class="dd"></span></span>' +
        '</div>' +
        '<div class="ex-bar ex-addr"><span class="ex-al">地址(<u>D</u>)</span><div class="ex-abox"><span class="ex-aic"></span><input type="text" spellcheck="false"><span class="ex-add"></span></div>' +
          '<span class="xp-tbtn ex-go">' + NS.ico('go', 18) + '<span>转到</span></span></div>' +
        '<div class="ex-main"><div class="ex-side"></div><div class="ex-view" tabindex="0"></div></div>' +
        '<div class="xp-status"><div class="ex-st1"></div><div class="fx ex-st2" style="width:90px"></div><div class="fx ex-st3" style="width:150px"></div></div>';
      const $ = s => q(s, body);
      const viewEl = $('.ex-view'), sideEl = $('.ex-side'), addrIn = $('.ex-abox input');

      const bar = api.menubar([
        { label: '文件(&F)', items: () => fileMenu() },
        { label: '编辑(&E)', items: () => [
          { label: '撤消(&U)', key: 'Ctrl+Z', disabled: true }, '-',
          { label: '剪切(&T)', key: 'Ctrl+X', disabled: !selPaths().length, action: () => S.setClip('cut', selPaths()) },
          { label: '复制(&C)', key: 'Ctrl+C', disabled: !selPaths().length, action: () => S.setClip('copy', selPaths()) },
          { label: '粘贴(&P)', key: 'Ctrl+V', disabled: !S.clip || !isFolder(), action: () => S.paste(path, api.win) },
          { label: '粘贴快捷方式(&S)', disabled: true }, '-',
          { label: '复制到文件夹(&F)...', disabled: !selPaths().length, action: () => copyMoveTo('copy') },
          { label: '移动到文件夹(&V)...', disabled: !selPaths().length, action: () => copyMoveTo('move') }, '-',
          { label: '全选(&A)', key: 'Ctrl+A', action: () => selectAll() },
          { label: '反向选择(&I)', action: () => { const all = entries.map((_, i) => i).filter(i => !sel.has(i)); setSel(all); } }] },
        { label: '查看(&V)', items: () => [
          { label: '工具栏(&T)', sub: [{ label: '标准按钮(&S)', checked: true }, { label: '地址栏(&A)', checked: true }, { label: '链接(&L)' }, '-', { label: '锁定工具栏(&B)', checked: true }] },
          { label: '状态栏(&B)', checked: true },
          { label: '浏览器栏(&E)', sub: [{ label: '搜索(&S)', key: 'Ctrl+E', checked: side === 'search', action: () => setSide(side === 'search' ? 'tasks' : 'search') }, { label: '收藏夹(&F)', key: 'Ctrl+I', disabled: true }, { label: '历史记录(&H)', key: 'Ctrl+H', disabled: true }, { label: '文件夹(&O)', checked: side === 'folders', action: () => setSide(side === 'folders' ? 'tasks' : 'folders') }] }, '-',
          ...VIEWS.map(([k, l]) => ({ label: l, radio: viewOf(path) === k, action: () => setView(k) })), '-',
          { label: '排列图标(&I)', sub: [{ label: '名称(&N)', radio: sortKey === 'name', action: () => sortBy('name') }, { label: '大小(&S)', radio: sortKey === 'size', action: () => sortBy('size') }, { label: '类型(&T)', radio: sortKey === 'type', action: () => sortBy('type') }, { label: '修改时间(&M)', radio: sortKey === 'mtime', action: () => sortBy('mtime') }, '-', { label: '按组排列(&G)', disabled: true }, { label: '自动排列(&A)', checked: true }, { label: '对齐到网格(&L)', checked: true }] },
          { label: '选择详细信息(&C)...', disabled: true }, '-',
          { label: '转到(&O)', sub: [{ label: '后退(&B)', key: 'Alt+左箭头', disabled: !hist.length, action: back }, { label: '前进(&F)', key: 'Alt+右箭头', disabled: !fwd.length, action: forward }, { label: '向上一级(&U)', disabled: !canUp(), action: up }, '-', { label: '主页(&H)', key: 'Alt+Home', action: () => S.launch('iexplore') }, { label: '我的电脑(&M)', action: () => nav('::mycomputer') }] },
          { label: '刷新(&R)', key: 'F5', action: () => refresh() }] },
        { label: '收藏(&A)', items: () => favMenu() },
        { label: '工具(&T)', items: () => [
          { label: '映射网络驱动器(&N)...', disabled: true }, { label: '断开网络驱动器(&D)...', disabled: true }, { label: '同步(&S)...', disabled: true }, '-',
          { label: '文件夹选项(&O)...', action: () => S.launch('folderopts') }] },
        { label: '帮助(&H)', items: () => [
          { label: '帮助和支持中心(&H)', action: () => S.launch('help') }, '-',
          { label: '这个 Windows 拷贝是合法的吗?(&L)', disabled: true }, { label: '关于 Windows(&A)', action: () => api.about() }] }
      ], { brand: true });

      /* ---------- 导航 ---------- */
      function isFolder() { return path.indexOf('::') !== 0; }
      function canUp() { return path !== '::mycomputer' && path !== '::desktop'; }
      function nav(p, noHist) {
        if (p == null) return;
        if (/^[a-z]:\\?$/i.test(p)) p = p.slice(0, 2).toUpperCase();
        if (p.indexOf('::') !== 0) {
          if (p.toLowerCase() === 'e:' ) { api.msgbox({ title: 'E:\\', icon: 'error', text: 'E:\\ 无法访问。\n\n设备未就绪。' }); return; }
          if (!fs.isDir(p)) {
            if (fs.isFile(p)) { S.openPath(p); return; }
            api.msgbox({ title: S.displayName(path), icon: 'error', text: 'Windows 找不到“' + p + '”。请检查拼写，然后再试一次。' }); syncAddr(); return;
          }
          p = fs.norm(p);
        }
        if (p === '::control') { S.launch('control'); return; }
        if (!noHist && p !== path) { hist.push(path); fwd = []; }
        path = p; api.win.data.path = p; sel = new Set(); focusI = -1; searchResults = null;
        if (side === 'search') { /* 保持 */ }
        api.setTitle(S.displayName(path)); api.setIcon(locIcon(path));
        render();
      }
      function back() { if (!hist.length) return; fwd.push(path); nav(hist.pop(), true); }
      function forward() { if (!fwd.length) return; hist.push(path); nav(fwd.pop(), true); }
      function up() {
        if (!canUp()) return;
        if (path.indexOf('::') === 0) { nav('::mycomputer'); return; }
        const parts = fs.split(path);
        if (path.toLowerCase() === S.paths.docs.toLowerCase()) { nav('::desktop'); return; }
        nav(parts.length <= 1 ? '::mycomputer' : fs.join(parts.slice(0, -1)));
      }
      function locIcon(p) {
        if (p === '::mycomputer') return 'mycomputer';
        if (p === '::network') return 'network';
        if (p === '::recycle') return S.recycleList().length ? 'recycle-full' : 'recycle';
        if (p === '::printers') return 'printer';
        if (p === '::desktop') return 'desktop';
        return S.iconFor(fs.stat(p) || { isDir: true, path: p });
      }
      function syncAddr() {
        $('.ex-aic').innerHTML = NS.ico(locIcon(path), 16);
        addrIn.value = path.indexOf('::') === 0 ? S.displayName(path) : fs.display(path);
      }

      /* ---------- 条目 ---------- */
      function drives() {
        return [
          { name: '本地磁盘 (C:)', path: 'C:', icon: 'harddrive', isDir: true, drive: 'C', type: '本地磁盘', grp: '硬盘' },
          { name: '本地磁盘 (D:)', path: 'D:', icon: 'harddrive', isDir: true, drive: 'D', type: '本地磁盘', grp: '硬盘' },
          { name: 'DVD 驱动器 (E:)', path: 'E:', icon: 'cddrive', isDir: true, drive: 'E', type: 'CD 驱动器', grp: '有可移动存储的设备' }
        ];
      }
      function driveSpace(d) {
        const TOT = d === 'C' ? 40 * 1024 ** 3 : 80 * 1024 ** 3;
        const used = (d === 'C' ? 3.62 * 1024 ** 3 : 12.4 * 1024 ** 3) + fs.usage(d + ':');
        return { total: TOT, free: TOT - used };
      }
      function gather() {
        if (searchResults) return searchResults;
        if (path === '::mycomputer') {
          return [
            { name: '共享文档', path: S.paths.shared, icon: 'shareddocs', isDir: true, type: '文件夹', grp: '在这台计算机上存储的文件' },
            { name: S.settings.userName + ' 的文档', path: S.paths.docs, icon: 'mydocs', isDir: true, type: '文件夹', grp: '在这台计算机上存储的文件' }
          ].concat(drives());
        }
        if (path === '::desktop') {
          return [{ name: '我的文档', path: S.paths.docs, icon: 'mydocs', isDir: true, type: '系统文件夹' }, { name: '我的电脑', path: '::mycomputer', icon: 'mycomputer', isDir: true, type: '系统文件夹' },
            { name: '网上邻居', path: '::network', icon: 'network', isDir: true, type: '系统文件夹' }, { name: '回收站', path: '::recycle', icon: 'recycle', isDir: true, type: '系统文件夹' }]
            .concat(listDir(S.paths.desktop));
        }
        if (path === '::network') return [{ name: '整个网络', path: '::network-all', icon: 'network', isDir: true, type: '系统文件夹', grp: '本地网络' }, { name: '共享文档 (BILIBILIOS-XP)', path: S.paths.shared, icon: 'shareddocs', isDir: true, type: '网络共享', grp: '本地网络' }];
        if (path === '::network-all') return [];
        if (path === '::printers') return [{ name: 'BiliBiliOS 虚拟打印机', path: '::printer1', icon: 'printer', type: '默认打印机', sub: '0 个文档 · 就绪' }, { name: '传真', path: '::fax', icon: 'printer', type: '传真', sub: '0 个文档 · 就绪' }];
        if (path === '::recycle') {
          return S.recycleList().map(it => {
            const ext = !it.isDir && it.name.indexOf('.') > 0 ? it.name.split('.').pop().toLowerCase() : '';
            const fake = { name: it.name, ext, isDir: it.isDir, path: S.paths.recycler + '\\' + it.id };
            return { name: S.displayName(fake.path, Object.assign({}, fake, { name: it.name })).replace(it.id.replace(/\.[^.]+$/, ''), it.name.replace(/\.[^.]+$/, '')), realName: it.name, path: fake.path, rid: it.id, icon: S.iconFor(fake), isDir: it.isDir, size: it.size, mtime: it.time, orig: fs.dirname(it.orig), type: S.typeName(fake), deleted: it.time };
          });
        }
        return listDir(path);
      }
      function listDir(p) {
        let arr = [];
        try { arr = fs.list(p, null, { hidden: S.settings.showHidden }); } catch (e) { return []; }
        return arr.filter(st => !S.isHiddenPath(st.path, st)).map(st => ({ name: S.displayName(st.path, st), path: st.path, icon: S.iconFor(st), isDir: st.isDir, size: st.size, mtime: st.mtime, type: S.typeName(st), st, ext: st.ext }));
      }
      function sortEntries(arr) {
        const k = sortKey, d = sortDir;
        if (path.indexOf('::') === 0 && path !== '::recycle' && !searchResults && k === 'name' && d === 1) return arr;
        return arr.sort((a, b) => {
          if (a.isDir !== b.isDir && path.indexOf('::') !== 0) return a.isDir ? -1 : 1;
          let x, y;
          if (k === 'size') { x = a.size || 0; y = b.size || 0; }
          else if (k === 'type') { x = a.type || ''; y = b.type || ''; }
          else if (k === 'mtime') { x = a.mtime || 0; y = b.mtime || 0; }
          else if (k === 'orig') { x = a.orig || ''; y = b.orig || ''; }
          else { x = a.name; y = b.name; }
          const c = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'zh-CN', { numeric: true });
          return (c || a.name.localeCompare(b.name, 'zh-CN')) * d;
        });
      }
      function sortBy(k) { if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = 1; } renderView(); }

      /* ---------- 渲染 ---------- */
      function render() {
        syncAddr();
        $('.ex-back').classList.toggle('dis', !hist.length); $('.ex-backdd').classList.toggle('dis', !hist.length);
        $('.ex-fwd').classList.toggle('dis', !fwd.length); $('.ex-fwddd').classList.toggle('dis', !fwd.length);
        $('.ex-back img').src = NS.iconUrl(hist.length ? 'back' : 'back-off');
        $('.ex-fwd img').src = NS.iconUrl(fwd.length ? 'forward' : 'forward-off');
        $('.ex-up').classList.toggle('dis', !canUp());
        $('.ex-search').classList.toggle('on', side === 'search'); $('.ex-folders').classList.toggle('on', side === 'folders');
        renderView(); renderSide();
      }
      function renderView() {
        entries = sortEntries(gather());
        const v = searchResults ? 'details' : viewOf(path);
        viewEl.className = 'ex-view v-' + v;
        let html = '';
        if (v === 'details') {
          const cols = path === '::recycle' ? [['name', '名称', 200], ['orig', '原位置', 200], ['mtime', '删除日期', 120], ['size', '大小', 70], ['type', '类型', 110]]
            : searchResults ? [['name', '名称', 200], ['orig', '所在文件夹', 220], ['size', '大小', 70], ['type', '类型', 110], ['mtime', '修改日期', 120]]
            : path === '::mycomputer' ? [['name', '名称', 200], ['type', '类型', 110], ['size', '总大小', 90], ['free', '可用空间', 90]]
            : [['name', '名称', 220], ['size', '大小', 80], ['type', '类型', 130], ['mtime', '修改日期', 130]];
          html += '<div class="ex-dh">' + cols.map(c => '<div class="ex-dc' + (sortKey === c[0] ? ' srt' + (sortDir > 0 ? ' up' : ' dn') : '') + '" data-k="' + c[0] + '" style="width:' + c[2] + 'px">' + c[1] + '</div>').join('') + '<div class="ex-dc fill"></div></div>';
          html += entries.map((e, i) => {
            const cells = cols.map(c => {
              let v2 = '';
              if (c[0] === 'name') v2 = NS.ico(e.icon, 16) + '<span class="nm">' + esc(e.name) + '</span>';
              else if (c[0] === 'size') v2 = e.drive && e.drive !== 'E' ? (driveSpace(e.drive).total / 1024 ** 3).toFixed(1) + ' GB' : (e.isDir || e.size == null ? '' : kb(e.size));
              else if (c[0] === 'free') v2 = e.drive && e.drive !== 'E' ? (driveSpace(e.drive).free / 1024 ** 3).toFixed(1) + ' GB' : '';
              else if (c[0] === 'type') v2 = esc(e.type || '');
              else if (c[0] === 'mtime') v2 = e.mtime ? dt(e.mtime) : '';
              else if (c[0] === 'orig') v2 = esc(e.orig || '');
              return '<div class="ex-dc' + (c[0] === 'size' || c[0] === 'free' ? ' r' : '') + (c[0] === sortKey ? ' sc' : '') + '" style="width:' + c[2] + 'px">' + v2 + '</div>';
            }).join('');
            return '<div class="ex-it" data-i="' + i + '">' + cells + '</div>';
          }).join('');
        } else {
          let lastGrp = null;
          entries.forEach((e, i) => {
            if (e.grp && e.grp !== lastGrp && (v === 'tiles' || v === 'icons' || v === 'thumbs')) { html += '<div class="ex-grp">' + esc(e.grp) + '</div>'; lastGrp = e.grp; }
            if (v === 'tiles') {
              let sub1 = e.type || '', sub2 = '';
              if (e.drive && e.drive !== 'E') { const sp = driveSpace(e.drive); sub2 = ''; html += '<div class="ex-it" data-i="' + i + '">' + NS.ico(e.icon, 48) + '<div class="tx"><div class="nm">' + esc(e.name) + '</div><div class="bar"><i style="width:' + Math.round((1 - sp.free / sp.total) * 100) + '%"></i></div><div class="sub">' + (sp.free / 1024 ** 3).toFixed(1) + ' GB 可用，共 ' + (sp.total / 1024 ** 3).toFixed(1) + ' GB</div></div></div>'; return; }
              if (!e.isDir && e.size != null) sub2 = kb(e.size);
              if (e.sub) sub2 = e.sub;
              if (path === '::recycle') sub2 = '原位置: ' + e.orig;
              html += '<div class="ex-it" data-i="' + i + '">' + NS.ico(e.icon, 48) + '<div class="tx"><div class="nm">' + esc(e.name) + '</div><div class="sub">' + esc(sub1) + '</div><div class="sub">' + esc(sub2) + '</div></div></div>';
            } else if (v === 'thumbs') {
              const url = !e.isDir && /^(png|jpe?g|gif|bmp|svg|webp)$/.test(e.ext || '') ? S.imageUrl(e.path) : null;
              html += '<div class="ex-it" data-i="' + i + '"><div class="th">' + (url ? '<img src="' + url + '" alt="" draggable="false">' : NS.ico(e.icon, 48)) + '</div><div class="nm">' + esc(e.name) + '</div></div>';
            } else if (v === 'icons') {
              html += '<div class="ex-it" data-i="' + i + '">' + NS.ico(e.icon, 32) + '<div class="nm">' + esc(e.name) + '</div></div>';
            } else {
              html += '<div class="ex-it" data-i="' + i + '">' + NS.ico(e.icon, 16) + '<span class="nm">' + esc(e.name) + '</span></div>';
            }
          });
          if (!entries.length && path === '::network-all') html = '<div class="ex-empty">找不到网络上的其它计算机。</div>';
          if (!entries.length && searchResults) html = '<div class="ex-empty">搜索已完成，没有可显示的结果。</div>';
        }
        viewEl.innerHTML = html;
        if (v === 'details') {
          const W = cols => 0;
          viewEl.querySelector('.ex-dh').addEventListener('click', e => { const c = e.target.closest('.ex-dc[data-k]'); if (c) sortBy(c.getAttribute('data-k')); });
        }
        paintSel(); status();
      }
      function paintSel() {
        qa('.ex-it', viewEl).forEach(el => { const i = +el.getAttribute('data-i'); el.classList.toggle('sel', sel.has(i)); el.classList.toggle('focus', i === focusI); el.classList.toggle('cut', !!(S.clip && S.clip.op === 'cut' && entries[i] && S.clip.paths.includes(entries[i].path))); });
      }
      function setSel(arr, f) { sel = new Set(arr); focusI = f != null ? f : (arr.length ? arr[arr.length - 1] : -1); paintSel(); status(); if (side === 'tasks') renderSide(); }
      function selectAll() { setSel(entries.map((_, i) => i)); }
      function selEntries() { return [...sel].map(i => entries[i]).filter(Boolean); }
      function selPaths() { return selEntries().filter(e => e.path && e.path.indexOf('::') !== 0 && !e.drive && path !== '::recycle').map(e => e.path); }
      function status() {
        const se = selEntries();
        let t1 = '', t2 = '', t3 = '';
        if (se.length) {
          t1 = '选定 ' + se.length + ' 个对象';
          const sz = se.reduce((s, e) => s + (e.isDir ? 0 : (e.size || 0)), 0);
          if (se.length === 1 && se[0].drive) { const sp = se[0].drive !== 'E' ? driveSpace(se[0].drive) : null; t1 = sp ? '可用空间: ' + fmtBytes(sp.free) + '  总大小: ' + fmtBytes(sp.total) : ''; }
          else if (se.some(e => !e.isDir)) t2 = fmtBytes(sz).replace(' ', ' ');
          if (se.length === 1 && !se[0].drive && !se[0].isDir && se[0].type) t1 = '类型: ' + se[0].type + (se[0].mtime ? '  修改日期: ' + dt(se[0].mtime) : '') + '  大小: ' + fmtBytes(se[0].size || 0);
        } else {
          t1 = entries.length + ' 个对象';
          if (isFolder()) { const d = path[0].toUpperCase(); if (d === 'C' || d === 'D') t1 += '(磁盘可用空间: ' + (driveSpace(d).free / 1024 ** 3).toFixed(1) + ' GB)'; t2 = fmtBytes(entries.reduce((s, e) => s + (e.isDir ? 0 : (e.size || 0)), 0)); }
        }
        t3 = NS.ico(path === '::network' ? 'network16' : 'mycomputer', 16) + (path === '::network' ? '本地 Intranet' : '我的电脑');
        $('.ex-st1').textContent = t1; $('.ex-st2').textContent = t2; $('.ex-st3').innerHTML = t3;
      }

      /* ---------- 左侧任务窗格 ---------- */
      function pane(title, links, o) {
        o = o || {};
        return '<div class="tp' + (o.strong ? ' strong' : '') + (o.collapsed ? ' col' : '') + '"><div class="tph"><span>' + esc(title) + '</span><span class="tpb"></span></div><div class="tpbody">' +
          (o.html || links.map(l => l === '-' ? '' : '<div class="tpl' + (l.dis ? ' dis' : '') + '" data-a="' + l.a + '">' + (l.icon ? NS.ico(l.icon, 16) : '') + '<span>' + esc(l.t) + '</span></div>').join('')) + '</div></div>';
      }
      function otherPlaces() {
        const L = [];
        if (path === '::mycomputer') return [{ t: '网上邻居', icon: 'network', a: 'go:::network' }, { t: '我的文档', icon: 'mydocs', a: 'go:' + S.paths.docs }, { t: '共享文档', icon: 'shareddocs', a: 'go:' + S.paths.shared }, { t: '控制面板', icon: 'control', a: 'control' }];
        if (path.indexOf('::') === 0) return [{ t: '桌面', icon: 'desktop', a: 'go:::desktop' }, { t: '我的电脑', icon: 'mycomputer', a: 'go:::mycomputer' }, { t: '我的文档', icon: 'mydocs', a: 'go:' + S.paths.docs }, { t: '网上邻居', icon: 'network', a: 'go:::network' }];
        const parts = fs.split(path);
        if (parts.length > 1) { const par = fs.join(parts.slice(0, -1)); L.push({ t: S.displayName(par), icon: S.iconFor(fs.stat(par)), a: 'go:' + par }); }
        else L.push({ t: '我的电脑', icon: 'mycomputer', a: 'go:::mycomputer' });
        if (path.toLowerCase() !== S.paths.docs.toLowerCase()) L.push({ t: '我的文档', icon: 'mydocs', a: 'go:' + S.paths.docs });
        L.push({ t: '共享文档', icon: 'shareddocs', a: 'go:' + S.paths.shared }, { t: '我的电脑', icon: 'mycomputer', a: 'go:::mycomputer' }, { t: '网上邻居', icon: 'network', a: 'go:::network' });
        return L.filter((x, i, arr) => arr.findIndex(y => y.a === x.a) === i);
      }
      function detailsHtml() {
        const se = selEntries();
        if (se.length > 1) return '<b>已选定 ' + se.length + ' 项。</b>';
        const e = se[0];
        if (!e) {
          if (path === '::mycomputer') return '<b>我的电脑</b><br>系统文件夹';
          if (path === '::recycle') return '<b>回收站</b><br>系统文件夹';
          if (path === '::network') return '<b>网上邻居</b><br>系统文件夹';
          const st = fs.stat(path); if (!st) return '';
          return '<b>' + esc(S.displayName(path)) + '</b><br>' + (fs.split(path).length === 1 ? '本地磁盘' : '文件夹') + '<br><br>修改日期: ' + fmtDate(new Date(st.mtime), 'YYYY年M月D日，H:mm');
        }
        let s = '';
        const url = !e.isDir && /^(png|jpe?g|gif|bmp|svg)$/.test(e.ext || '') ? S.imageUrl(e.path) : null;
        if (url) s += '<div class="tpimg"><img src="' + url + '"></div>';
        s += '<b>' + esc(e.name) + '</b><br>' + esc(e.type || '');
        if (e.drive && e.drive !== 'E') { const sp = driveSpace(e.drive); s += '<br>文件系统: NTFS<br>可用空间: ' + (sp.free / 1024 ** 3).toFixed(1) + ' GB<br>总大小: ' + (sp.total / 1024 ** 3).toFixed(1) + ' GB'; }
        else if (e.mtime) s += '<br><br>修改日期: ' + fmtDate(new Date(e.mtime), 'YYYY年M月D日，H:mm') + (!e.isDir ? '<br>大小: ' + fmtBytes(e.size || 0) : '');
        return s;
      }
      function renderSide() {
        sideEl.className = 'ex-side side-' + side;
        if (side === 'folders') return renderTree();
        if (side === 'search') return renderSearch();
        let html = '';
        const se = selEntries();
        if (path === '::mycomputer') {
          html += pane('系统任务', [{ t: '查看系统信息', icon: 'system', a: 'sysprops' }, { t: '添加/删除程序', icon: 'addremove', a: 'addremove' }, { t: '更改一个设置', icon: 'control', a: 'control' }], { strong: true });
        } else if (path === '::recycle') {
          const n = entries.length;
          html += pane('回收站任务', se.length ? [{ t: se.length > 1 ? '还原选定项目' : '还原此项目', icon: 'undo', a: 'restore' }] : [{ t: '清空回收站', icon: 'recycle', a: 'empty', dis: !n }, { t: '还原所有项目', icon: 'undo', a: 'restoreall', dis: !n }], { strong: true });
        } else if (path === '::network' || path === '::network-all') {
          html += pane('网络任务', [{ t: '添加一个网上邻居', icon: 'network', a: 'none' }, { t: '查看网络连接', icon: 'netconn', a: 'netconn' }, { t: '设置家庭或小型办公网络', icon: 'netconn', a: 'none' }, { t: '查看工作组计算机', icon: 'users', a: 'go:::network-all' }], { strong: true });
        } else if (path === '::printers') {
          html += pane('打印机任务', [{ t: '添加打印机', icon: 'printer', a: 'none' }, { t: '设置传真', icon: 'printer', a: 'none' }], { strong: true });
        } else if (path === '::desktop') {
          html += pane('文件和文件夹任务', [{ t: '创建一个新文件夹', icon: 'newfolder', a: 'newfolder' }], { strong: true });
        } else {
          if (path.toLowerCase() === S.paths.pics.toLowerCase() || path.toLowerCase().indexOf(S.paths.pics.toLowerCase()) === 0) html += pane('图片任务', [{ t: '作为幻灯片查看', icon: 'imgviewer', a: 'slideshow' }, { t: '联机订购照片', icon: 'internet', a: 'none' }, { t: '打印图片', icon: 'printer', a: 'none' }], { strong: true });
          if (path.toLowerCase().indexOf(S.paths.music.toLowerCase()) === 0) html += pane('音乐任务', [{ t: '全部播放', icon: 'wmp', a: 'playall' }, { t: '联机购买音乐', icon: 'internet', a: 'none' }], { strong: true });
          const one = se.length === 1 ? se[0] : null;
          const what = one ? (one.isDir ? '文件夹' : '文件') : '项目';
          html += pane('文件和文件夹任务', se.length ? [
            one ? { t: '重命名这个' + what, icon: 'props', a: 'rename' } : null,
            { t: '移动这个' + what, icon: 'cut', a: 'move' }, { t: '复制这个' + what, icon: 'copy', a: 'copy' },
            { t: '将这个' + what + '发布到 Web', icon: 'internet', a: 'none' },
            one && !one.isDir ? { t: '以电子邮件形式发送此文件', icon: 'mail', a: 'none' } : null,
            one && !one.isDir ? { t: '打印这个文件', icon: 'printer', a: 'none' } : null,
            { t: '删除这个' + what, icon: 'delete', a: 'delete' }].filter(Boolean)
            : [{ t: '创建一个新文件夹', icon: 'newfolder', a: 'newfolder' }, { t: '将这个文件夹发布到 Web', icon: 'internet', a: 'none' }, { t: '共享此文件夹', icon: 'shareddocs', a: 'none' }], { strong: !html });
        }
        html += pane('其它位置', otherPlaces());
        html += pane('详细信息', [], { html: '<div class="tpd">' + detailsHtml() + '</div>' });
        sideEl.innerHTML = html;
      }
      sideEl.addEventListener('click', e => {
        const hd = e.target.closest('.tph'); if (hd) { hd.parentElement.classList.toggle('col'); return; }
        const l = e.target.closest('.tpl'); if (!l || l.classList.contains('dis')) return;
        doTask(l.getAttribute('data-a'));
      });
      function doTask(a) {
        if (a.indexOf('go:') === 0) return nav(a.slice(3));
        const se = selEntries();
        switch (a) {
          case 'sysprops': S.launch('sysprops'); break;
          case 'addremove': S.launch('control', { page: 'addremove' }); break;
          case 'control': S.launch('control'); break;
          case 'netconn': S.launch('netconn'); break;
          case 'newfolder': newItem('folder'); break;
          case 'rename': startRename(focusI >= 0 && sel.has(focusI) ? focusI : [...sel][0]); break;
          case 'move': copyMoveTo('move'); break;
          case 'copy': copyMoveTo('copy'); break;
          case 'delete': del(); break;
          case 'empty': S.emptyRecycle(api.win); break;
          case 'restore': S.restore(se.map(x => x.rid)); break;
          case 'restoreall': S.restore(entries.map(x => x.rid)); break;
          case 'slideshow': { const imgs = entries.filter(x => /^(png|jpe?g|gif|bmp|svg)$/.test(x.ext || '')); if (imgs.length) S.launch('imgview', { path: imgs[0].path, slideshow: true }); break; }
          case 'playall': { const songs = []; fs.walk(path, s => { if (!s.isDir && /^(wma|mp3|wav)$/.test(s.ext)) songs.push(s.path); }); S.launch('wmplayer', { playlist: songs }); break; }
          default: api.msgbox({ icon: 'info', text: '此复刻版本中，该功能不可用。' });
        }
      }

      /* ---------- 文件夹树 ---------- */
      const expanded = new Set(['::desktop', '::mycomputer']);
      function treeNode(p, name, icon, depth, hasKids) {
        const open = expanded.has(p.toLowerCase());
        let s = '<div class="tr-n' + (p.toLowerCase() === path.toLowerCase() ? ' cur' : '') + '" data-p="' + esc(p) + '" style="padding-left:' + (depth * 19 + 2) + 'px"><span class="tr-t' + (hasKids ? (open ? ' open' : ' closed') : '') + '"></span>' + NS.ico(open && icon === 'folder' ? 'folder-open' : icon, 16) + '<span class="tr-l">' + esc(name) + '</span></div>';
        if (open && hasKids) s += treeKids(p, depth + 1);
        return s;
      }
      function treeKids(p, depth) {
        if (p === '::desktop') return treeNode(S.paths.docs, '我的文档', 'mydocs', depth, true) + treeNode('::mycomputer', '我的电脑', 'mycomputer', depth, true) + treeNode('::network', '网上邻居', 'network', depth, false) + treeNode('::recycle', '回收站', 'recycle', depth, false);
        if (p === '::mycomputer') return ['C:', 'D:'].map(d => treeNode(d, S.driveLabel(d), 'harddrive', depth, true)).join('') + treeNode('E:', 'DVD 驱动器 (E:)', 'cddrive', depth, false) + treeNode('::control', '控制面板', 'control', depth, false) + treeNode(S.paths.shared, '共享文档', 'shareddocs', depth, true) + treeNode(S.paths.docs, S.settings.userName + ' 的文档', 'mydocs', depth, true);
        let kids = [];
        try { kids = fs.list(p).filter(s => s.isDir && !S.isHiddenPath(s.path)); } catch (e) {}
        return kids.map(s => treeNode(s.path, s.name, S.iconFor(s), depth, (() => { try { return fs.list(s.path).some(x => x.isDir); } catch (e) { return false; } })())).join('');
      }
      function renderTree() {
        sideEl.innerHTML = '<div class="tr-head"><span>文件夹</span><span class="tr-x" title="关闭"></span></div><div class="tr-body">' + treeNode('::desktop', '桌面', 'desktop', 0, true) + '</div>';
        const cur = q('.tr-n.cur', sideEl); if (cur) cur.scrollIntoView({ block: 'nearest' });
      }
      sideEl.addEventListener('click', e => {
        if (side !== 'folders') return;
        if (e.target.closest('.tr-x')) { setSide('tasks'); return; }
        const n = e.target.closest('.tr-n'); if (!n) return;
        const p = n.getAttribute('data-p');
        if (e.target.closest('.tr-t')) { const k = p.toLowerCase(); expanded.has(k) ? expanded.delete(k) : expanded.add(k); renderTree(); return; }
        expanded.add(p.toLowerCase());
        nav(p);
      });
      function setSide(s) { side = s; render(); }
      // 展开当前路径的祖先
      function expandTo(p) { if (p.indexOf('::') === 0) return; const parts = fs.split(p); for (let i = 1; i <= parts.length; i++) expanded.add(fs.join(parts.slice(0, i)).toLowerCase()); }

      /* ---------- 搜索 ---------- */
      function renderSearch() {
        sideEl.innerHTML = '<div class="sr"><div class="sr-h"><span>搜索助理</span><span class="tr-x"></span></div><div class="sr-b">' +
          '<div class="sr-pet">' + NS.ico('searchbig', 48) + '</div><div class="sr-q">按下面任何或所有标准进行搜索。</div>' +
          '<label class="sr-l">全部或部分文件名(<u>O</u>):</label><input type="text" class="sr-name">' +
          '<label class="sr-l">文件中的一个字或词组(<u>W</u>):</label><input type="text" class="sr-word">' +
          '<label class="sr-l">在这里寻找(<u>L</u>):</label><select class="sr-in"><option value="' + esc(S.paths.docs) + '">我的文档</option><option value="C:">本地磁盘 (C:)</option><option value="D:">本地磁盘 (D:)</option><option value="*">本地硬盘驱动器(C:;D:)</option>' + (isFolder() ? '<option value="' + esc(path) + '" selected>' + esc(S.displayName(path)) + '</option>' : '') + '</select>' +
          '<div class="sr-btns"><button class="xp-btn" data-go>搜索(<u>R</u>)</button><button class="xp-btn" data-back>后退(<u>B</u>)</button></div><div class="sr-msg"></div></div></div>';
        q('.tr-x', sideEl).addEventListener('click', () => { searchResults = null; setSide('tasks'); });
        q('[data-back]', sideEl).addEventListener('click', () => { searchResults = null; renderView(); });
        const run = () => {
          const name = q('.sr-name', sideEl).value.trim().toLowerCase(), word = q('.sr-word', sideEl).value.trim();
          const where = q('.sr-in', sideEl).value;
          const roots = where === '*' ? ['C:', 'D:'] : [where];
          const out = [];
          const pat = name ? new RegExp('^' + name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + (name.includes('*') || name.includes('?') ? '$' : ''), 'i') : null;
          roots.forEach(r => fs.walk(r, (s, d) => {
            if (d === 0) return;
            if (S.isHiddenPath(s.path)) return false;
            if (pat && !(pat.test(s.name) || s.name.toLowerCase().includes(name))) return;
            if (word) { if (s.isDir) return; try { const t = fs.read(s.path); if (/^data:/.test(t) || t.indexOf(word) < 0) return; } catch (e) { return; } }
            if (!pat && !word) return;
            out.push({ name: S.displayName(s.path, s), path: s.path, icon: S.iconFor(s), isDir: s.isDir, size: s.size, mtime: s.mtime, type: S.typeName(s), orig: fs.dirname(s.path), ext: s.ext, st: s });
          }));
          searchResults = out;
          q('.sr-msg', sideEl).textContent = '搜索完毕。找到 ' + out.length + ' 个文件。';
          api.setTitle('搜索结果');
          renderView();
        };
        q('[data-go]', sideEl).addEventListener('click', run);
        qa('input', sideEl).forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') run(); }));
        setTimeout(() => { const i = q('.sr-name', sideEl); if (i) i.focus(); }, 30);
      }

      /* ---------- 操作 ---------- */
      function open(i) {
        const e = entries[i]; if (!e) return;
        if (path === '::recycle') { S.props && api.msgbox({ title: e.name + ' 属性', icon: 'info', text: '名称: ' + e.name + '\n原位置: ' + e.orig + '\n删除日期: ' + dt(e.deleted) + '\n\n若要查看此文件，请先将其从回收站中还原。' }); return; }
        if (e.path && (e.path.indexOf('::') === 0 || e.isDir)) { if (e.path === '::printer1' || e.path === '::fax') { api.msgbox({ icon: 'info', text: e.name + '\n\n0 个文档在队列中。' }); return; } expandTo(e.path); nav(e.path); return; }
        S.openPath(e.path);
      }
      function newItem(kind) {
        if (!isFolder()) return;
        const p = S.newItem(path, kind);
        renderView();
        const i = entries.findIndex(x => x.path.toLowerCase() === p.toLowerCase());
        if (i >= 0) { setSel([i]); startRename(i); }
      }
      async function del(shift) {
        if (path === '::recycle') {
          const se = selEntries(); if (!se.length) return;
          const r = await api.msgbox({ title: '确认文件删除', icon: 'warning', text: se.length === 1 ? '确实要删除“' + se[0].name + '”吗?' : '确实要删除这 ' + se.length + ' 项吗?', buttons: ['是(&Y)', '否(&N)'] });
          if (r === 0) S.purge(se.map(x => x.rid));
          return;
        }
        const ps = selPaths(); if (!ps.length) return;
        await S.deleteFiles(ps, { owner: api.win, shift });
      }
      function startRename(i) {
        const e = entries[i]; const el = q('.ex-it[data-i="' + i + '"]', viewEl);
        if (!e || !el || !e.path || e.path.indexOf('::') === 0 || e.drive || path === '::recycle') return;
        const nm = q('.nm', el); if (!nm) return;
        const inp = h('<input type="text" class="ex-ren" spellcheck="false">');
        inp.value = e.isDir || S.settings.showExt ? e.st.name : e.name;
        nm.replaceWith(inp); inp.focus(); inp.select();
        let done = false;
        const fin = ok => { if (done) return; done = true; if (ok && inp.value && inp.value !== e.name) S.rename(e.path, inp.value, api.win); renderView(); };
        inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); });
        inp.addEventListener('blur', () => fin(true));
        inp.addEventListener('pointerdown', ev => ev.stopPropagation());
        inp.addEventListener('dblclick', ev => ev.stopPropagation());
      }
      function copyMoveTo(op) {
        const ps = selPaths(); if (!ps.length) return;
        // 浏览文件夹对话框
        let target = S.paths.docs;
        const w = api.dialog({
          title: op === 'copy' ? '复制项目' : '移动项目', w: 320, h: 380, html: '<div class="xp-dlg"><div>选择您想将“' + esc(S.displayName(ps[0])) + '”' + (ps.length > 1 ? '等 ' + ps.length + ' 项' : '') + (op === 'copy' ? '复制' : '移动') + '到的地方，然后单击' + (op === 'copy' ? '“复制”' : '“移动”') + '按钮。</div><div class="xp-list bf" style="flex:1"></div>' +
            '<div class="xp-dlg-btns"><button class="xp-btn" data-new style="margin-right:auto">新建文件夹(<u>M</u>)</button><button class="xp-btn def" data-ok>' + (op === 'copy' ? '复制' : '移动') + '</button><button class="xp-btn" data-cancel>取消</button></div></div>'
        });
        const list = q('.bf', w.body);
        const exp = new Set(['c:', 'd:', S.paths.home.toLowerCase(), 'c:\\documents and settings']);
        function paintBF() {
          const node = (p, name, icon, d) => {
            let s = '<div class="row' + (p.toLowerCase() === target.toLowerCase() ? ' sel' : '') + '" data-p="' + esc(p) + '" style="padding-left:' + (4 + d * 16) + 'px">' + NS.ico(icon, 16) + ' ' + esc(name) + '</div>';
            if (exp.has(p.toLowerCase())) { try { fs.list(p).filter(x => x.isDir && !S.isHiddenPath(x.path)).forEach(x => { s += node(x.path, x.name, S.iconFor(x), d + 1); }); } catch (e) {} }
            return s;
          };
          list.innerHTML = node(S.paths.desktop, '桌面', 'desktop', 0) + node(S.paths.docs, '我的文档', 'mydocs', 1) + node('C:', S.driveLabel('C:'), 'harddrive', 1) + node('D:', S.driveLabel('D:'), 'harddrive', 1);
        }
        paintBF();
        list.addEventListener('click', e => { const r = e.target.closest('.row'); if (!r) return; target = r.getAttribute('data-p'); const k = target.toLowerCase(); exp.has(k) ? exp.delete(k) : exp.add(k); paintBF(); });
        q('[data-new]', w.body).addEventListener('click', () => { const n = fs.uniqueName(target, '新建文件夹'); fs.mkdir(fs.join(fs.split(target).concat(n))); exp.add(target.toLowerCase()); paintBF(); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
        q('[data-ok]', w.body).addEventListener('click', () => {
          w.close(true);
          S.setClip(op === 'copy' ? 'copy' : 'cut', ps); S.paste(target, api.win);
        });
      }
      function fileMenu() {
        const se = selEntries();
        const one = se.length === 1 ? se[0] : null;
        if (path === '::recycle') return [
          { label: '清空回收站(&B)', disabled: !entries.length, action: () => S.emptyRecycle(api.win) },
          { label: '还原(&E)', disabled: !se.length, action: () => S.restore(se.map(x => x.rid)) }, '-',
          { label: '删除(&D)', disabled: !se.length, action: () => del() }, '-', { label: '关闭(&C)', action: () => api.close() }];
        return [
          one ? { label: '打开(&O)', bold: true, action: () => open([...sel][0]) } : null,
          one && !one.isDir && one.path && one.path.indexOf('::') !== 0 ? { label: '打开方式(&H)', sub: () => ['notepad', 'wordpad', 'winword', 'excel', 'powerpnt', 'paint', 'imgview', 'iexplore', 'wmplayer'].map(a => ({ label: NS.apps[a].name, icon: NS.apps[a].icon, action: () => S.launch(a, { path: one.path }) })) } : null,
          one ? '-' : null,
          { label: '新建(&W)', disabled: !isFolder(), sub: newMenu() }, '-',
          { label: '创建快捷方式(&S)', disabled: true },
          { label: '删除(&D)', disabled: !selPaths().length, action: () => del() },
          { label: '重命名(&M)', disabled: !one || !selPaths().length, action: () => startRename([...sel][0]) },
          { label: '属性(&R)', action: () => props() }, '-',
          { label: '关闭(&C)', action: () => api.close() }
        ].filter(Boolean);
      }
      function newMenu() {
        return [{ label: '文件夹(&F)', icon: 'folder', action: () => newItem('folder') }, { label: '快捷方式(&S)', icon: 'shortcut', disabled: true }, '-',
          { label: '位图图像', icon: 'bmp', action: () => newItem('bmp') }, { label: 'Microsoft Office Word 文档', icon: 'off:doc', action: () => newItem('docx') }, { label: 'Microsoft Office PowerPoint 演示文稿', icon: 'off:slides', action: () => newItem('pptx') },
          { label: '写字板文档', icon: 'wordpad', action: () => newItem('rtf') }, { label: '文本文档', icon: 'txt', action: () => newItem('txt') }, { label: 'Microsoft Office Excel 工作表', icon: 'off:sheet', action: () => newItem('xlsx') }, { label: '压缩(zipped)文件夹', icon: 'zip', disabled: true }];
      }
      function favMenu() {
        let favs = [];
        try { favs = fs.list(S.paths.favorites); } catch (e) {}
        const mk = st => st.isDir ? { label: st.name, icon: 'folder', sub: () => { try { return fs.list(st.path).map(mk); } catch (e) { return []; } } } : { label: S.displayName(st.path, st), icon: 'url', action: () => S.openPath(st.path) };
        return [{ label: '添加到收藏夹(&A)...', disabled: true }, { label: '整理收藏夹(&O)...', action: () => nav(S.paths.favorites) }, '-'].concat(favs.map(mk));
      }
      function props() {
        const se = selEntries();
        if (!se.length) {
          if (path === '::mycomputer') return S.launch('sysprops');
          if (isFolder()) return S.props(path, api.win);
          return;
        }
        const e = se[0];
        if (e.drive === 'E') return api.msgbox({ title: 'DVD 驱动器 (E:)', icon: 'cddrive', text: '设备未就绪。' });
        if (e.path === '::mycomputer') return S.launch('sysprops');
        if (e.path && e.path.indexOf('::') !== 0) S.props(e.path, api.win);
      }
      function setView(v) { S.settings.explorerView[path.toLowerCase()] = v; S.save(); renderView(); }

      /* ---------- 事件 ---------- */
      $('.ex-back').addEventListener('click', back);
      $('.ex-fwd').addEventListener('click', forward);
      $('.ex-up').addEventListener('click', up);
      $('.ex-search').addEventListener('click', () => { searchResults = null; setSide(side === 'search' ? 'tasks' : 'search'); });
      $('.ex-folders').addEventListener('click', () => { expandTo(path); setSide(side === 'folders' ? 'tasks' : 'folders'); });
      $('.ex-views').addEventListener('click', e => ui.menu(VIEWS.map(([k, l]) => ({ label: l, radio: viewOf(path) === k, action: () => setView(k) })), { anchor: e.currentTarget }));
      const histMenu = (arr, dir) => e => { if (!arr.length) return; ui.menu(arr.slice().reverse().slice(0, 9).map((p, i) => ({ label: S.displayName(p), icon: locIcon(p), action: () => { for (let k = 0; k <= i; k++) dir(); } })).concat(['-', { label: '历史记录(&H)', disabled: true }]), { anchor: e.currentTarget.previousElementSibling }); };
      $('.ex-backdd').addEventListener('click', histMenu(hist, back));
      $('.ex-fwddd').addEventListener('click', histMenu(fwd, forward));
      const goAddr = () => {
        const v = addrIn.value.trim();
        if (!v) return;
        const map = { '我的电脑': '::mycomputer', '网上邻居': '::network', '回收站': '::recycle', '桌面': '::desktop', '控制面板': '::control', '我的文档': S.paths.docs };
        if (map[v]) return nav(map[v]);
        if (/^(https?:|www\.|ossim:)/i.test(v)) { S.launch('iexplore', { url: v }); syncAddr(); return; }
        nav(fs.norm(v.replace(/\\$/, '') || v, path.indexOf('::') === 0 ? S.paths.home : path));
      };
      addrIn.addEventListener('keydown', e => { if (e.key === 'Enter') goAddr(); });
      addrIn.addEventListener('focus', () => addrIn.select());
      $('.ex-go').addEventListener('click', goAddr);
      $('.ex-add').addEventListener('click', e => {
        const opts = [['::desktop', '桌面', 'desktop', 0], [S.paths.docs, '我的文档', 'mydocs', 1], ['::mycomputer', '我的电脑', 'mycomputer', 1], ['C:', S.driveLabel('C:'), 'harddrive', 2], ['D:', S.driveLabel('D:'), 'harddrive', 2], ['E:', 'DVD 驱动器 (E:)', 'cddrive', 2], ['::control', '控制面板', 'control', 2], [S.paths.shared, '共享文档', 'shareddocs', 2], ['::network', '网上邻居', 'network', 1], ['::recycle', '回收站', 'recycle', 1]];
        ui.menu(opts.map(o => ({ label: '\u3000'.repeat(o[3]) + o[1].replace(/&/g, '&&'), icon: o[2], action: () => nav(o[0]) })), { anchor: $('.ex-abox') }, { cls: 'ex-addrmenu' });
      });

      // 选择 / 拖拽 / 框选
      viewEl.addEventListener('pointerdown', e => {
        if (e.button === 2 || e.target.closest('.ex-ren') || e.target.closest('.ex-dh')) return;
        const it = e.target.closest('.ex-it');
        if (!it) { if (!e.ctrlKey && !e.shiftKey) setSel([]); rubber(e); return; }
        const i = +it.getAttribute('data-i');
        if (e.ctrlKey) { const s = new Set(sel); s.has(i) ? s.delete(i) : s.add(i); setSel([...s], i); }
        else if (e.shiftKey && focusI >= 0) { const a = Math.min(focusI, i), b = Math.max(focusI, i); const arr = []; for (let k = a; k <= b; k++) arr.push(k); setSel(arr, focusI); }
        else if (!sel.has(i)) setSel([i]);
        else { focusI = i; paintSel(); }
        dragItems(e, it);
      });
      function rubber(e) {
        const vr = () => viewEl.getBoundingClientRect();
        const s = S.ui.toRoot(e.clientX, e.clientY);
        const base = new Set(e.ctrlKey ? sel : []);
        let box = null;
        const sc = () => (OSSim.screen && OSSim.screen.scale) || 1;
        const mv = ev => {
          const p = S.ui.toRoot(ev.clientX, ev.clientY);
          const x = Math.min(p.x, s.x), y = Math.min(p.y, s.y), w = Math.abs(p.x - s.x), hh = Math.abs(p.y - s.y);
          if (!box && w + hh < 4) return;
          const r = vr(), rr = S.ui.rectIn(viewEl);
          if (!box) { box = h('<div class="xp-rubber"></div>'); viewEl.appendChild(box); }
          Object.assign(box.style, { left: (x - rr.x + viewEl.scrollLeft) + 'px', top: (y - rr.y + viewEl.scrollTop) + 'px', width: w + 'px', height: hh + 'px' });
          const keys = new Set(base);
          qa('.ex-it', viewEl).forEach(it => { const ir = S.ui.rectIn(it); if (ir.x < x + w && ir.x + ir.w > x && ir.y < y + hh && ir.y + ir.h > y) keys.add(+it.getAttribute('data-i')); });
          setSel([...keys], focusI);
        };
        const upF = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upF); if (box) box.remove(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upF);
      }
      function dragItems(e, it) {
        const ps = selPaths(); if (!ps.length) return;
        const s = S.ui.toRoot(e.clientX, e.clientY);
        let ghost = null, target = null;
        const mv = ev => {
          const p = S.ui.toRoot(ev.clientX, ev.clientY);
          if (!ghost) { if (Math.abs(p.x - s.x) + Math.abs(p.y - s.y) < 6) return; ghost = h('<div class="ex-ghost">' + NS.ico(entries[[...sel][0]].icon, 32) + (ps.length > 1 ? '<b>' + ps.length + '</b>' : '') + '</div>'); S.root.appendChild(ghost); }
          ghost.style.left = (p.x - 16) + 'px'; ghost.style.top = (p.y - 16) + 'px';
          ghost.style.display = 'none';
          const el = document.elementFromPoint(ev.clientX, ev.clientY);
          ghost.style.display = '';
          const over = el && el.closest('.ex-it');
          if (target && target !== over) target.classList.remove('drop');
          target = null;
          if (over && viewEl.contains(over)) { const en = entries[+over.getAttribute('data-i')]; if (en && en.isDir && !sel.has(+over.getAttribute('data-i')) && en.path.indexOf('::') !== 0) { target = over; over.classList.add('drop'); } else if (en && en.path === '::recycle') { target = over; over.classList.add('drop'); } }
          else { const ic = el && el.closest('.xp-dicon[data-k="sys:recycle"]'); if (ic) target = ic; }
        };
        const upF = ev => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upF);
          if (!ghost) return;
          ghost.remove();
          if (!target) return;
          target.classList.remove('drop');
          if (target.classList.contains('xp-dicon')) { S.recycle(ps); S.sound('recycle'); return; }
          const en = entries[+target.getAttribute('data-i')];
          if (en.path === '::recycle') { S.recycle(ps); S.sound('recycle'); return; }
          S.setClip(ev.ctrlKey ? 'copy' : 'cut', ps); S.paste(en.path, api.win);
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upF);
      }
      viewEl.addEventListener('dblclick', e => { const it = e.target.closest('.ex-it'); if (!it || e.target.closest('.ex-ren')) return; open(+it.getAttribute('data-i')); });
      viewEl.addEventListener('contextmenu', e => {
        e.preventDefault();
        const p = S.ui.toRoot(e.clientX, e.clientY);
        const it = e.target.closest('.ex-it');
        if (it) {
          const i = +it.getAttribute('data-i'); if (!sel.has(i)) setSel([i]);
          const en = entries[i];
          if (path === '::recycle') { ui.menu([{ label: '还原(&E)', action: () => S.restore(selEntries().map(x => x.rid)) }, '-', { label: '剪切(&T)', disabled: true }, '-', { label: '删除(&D)', action: () => del() }, '-', { label: '属性(&R)', action: () => open(i) }], p); return; }
          if (en.drive) { ui.menu([{ label: '打开(&O)', bold: true, action: () => open(i) }, { label: '资源管理器(&X)', action: () => { expandTo(en.path); side = 'folders'; open(i); } }, { label: '搜索(&E)...', action: () => setSide('search') }, '-', { label: '共享和安全(&H)...', disabled: true }, '-', { label: '格式化(&A)...', disabled: true }, '-', { label: '复制(&C)', disabled: true }, '-', { label: '创建快捷方式(&S)', disabled: true }, { label: '重命名(&M)', disabled: true }, '-', { label: '属性(&R)', action: () => en.drive === 'E' ? props() : S.props(en.path + '\\', api.win) }], p); return; }
          const ps = selPaths();
          ui.menu([
            { label: '打开(&O)', bold: true, action: () => selEntries().forEach((x, k) => open(entries.indexOf(x))) },
            en.isDir && en.path.indexOf('::') !== 0 ? { label: '资源管理器(&X)', action: () => S.launch('explorer', { path: en.path, folders: true }) } : null,
            en.isDir && en.path.indexOf('::') !== 0 ? { label: '搜索(&E)...', action: () => { nav(en.path); setSide('search'); } } : null,
            !en.isDir && /^(txt|ini|bat|log)$/.test(en.ext || '') ? { label: '编辑(&E)', action: () => S.launch('notepad', { path: en.path }) } : null,
            !en.isDir && /^(png|bmp|jpe?g|gif|svg)$/.test(en.ext || '') ? { label: '编辑(&E)', action: () => S.launch('paint', { path: en.path }) } : null,
            !en.isDir && /^(wma|mp3|wav)$/.test(en.ext || '') ? { label: '播放(&P)', action: () => S.launch('wmplayer', { path: en.path }) } : null,
            !en.isDir ? { label: '打开方式(&H)', sub: () => ['notepad', 'wordpad', 'winword', 'excel', 'powerpnt', 'paint', 'imgview', 'iexplore', 'wmplayer'].map(a => ({ label: NS.apps[a].name, icon: NS.apps[a].icon, action: () => S.launch(a, { path: en.path }) })) } : null,
            '-',
            { label: '发送到(&N)', sub: [{ label: '我的文档', icon: 'mydocs', action: () => { S.setClip('copy', ps); S.paste(S.paths.docs, api.win); } }, { label: '桌面', icon: 'desktop', action: () => { S.setClip('copy', ps); S.paste(S.paths.desktop, api.win); } }, { label: '压缩(zipped)文件夹', icon: 'zip', disabled: true }, { label: '邮件接收者', icon: 'mail', disabled: true }] },
            '-',
            { label: '剪切(&T)', disabled: !ps.length, action: () => { S.setClip('cut', ps); paintSel(); } },
            { label: '复制(&C)', disabled: !ps.length, action: () => S.setClip('copy', ps) },
            en.isDir && S.clip ? { label: '粘贴(&P)', action: () => S.paste(en.path, api.win) } : null,
            '-',
            { label: '创建快捷方式(&S)', disabled: true },
            { label: '删除(&D)', disabled: !ps.length, action: () => del() },
            { label: '重命名(&M)', disabled: !ps.length || sel.size > 1, action: () => startRename(i) },
            '-',
            { label: '属性(&R)', action: () => props() }
          ].filter(Boolean), p);
          return;
        }
        setSel([]);
        if (path === '::recycle') { ui.menu([{ label: '查看(&V)', sub: VIEWS.map(([k, l]) => ({ label: l, radio: viewOf(path) === k, action: () => setView(k) })) }, '-', { label: '刷新(&E)', action: () => refresh() }, '-', { label: '清空回收站(&B)', disabled: !entries.length, action: () => S.emptyRecycle(api.win) }, '-', { label: '属性(&R)', disabled: true }], p); return; }
        ui.menu([
          { label: '查看(&V)', sub: VIEWS.map(([k, l]) => ({ label: l, radio: viewOf(path) === k, action: () => setView(k) })) },
          { label: '排列图标(&I)', sub: [{ label: '名称(&N)', action: () => sortBy('name') }, { label: '大小(&S)', action: () => sortBy('size') }, { label: '类型(&T)', action: () => sortBy('type') }, { label: '修改时间(&M)', action: () => sortBy('mtime') }] },
          '-',
          { label: '刷新(&E)', action: () => refresh() },
          '-',
          { label: '自定义文件夹(&F)...', disabled: true },
          '-',
          { label: '粘贴(&P)', disabled: !S.clip || !isFolder(), action: () => S.paste(path, api.win) },
          { label: '粘贴快捷方式(&S)', disabled: true },
          '-',
          { label: '新建(&W)', disabled: !isFolder(), sub: newMenu() },
          '-',
          { label: '属性(&R)', action: () => props() }
        ], p);
      });
      viewEl.addEventListener('keydown', e => {
        if (e.target.closest('input')) return;
        const v = viewOf(path);
        if (e.key === 'Enter') { e.preventDefault(); selEntries().forEach(x => open(entries.indexOf(x))); }
        else if (e.key === 'Delete') { e.preventDefault(); del(e.shiftKey); }
        else if (e.key === 'F2') { e.preventDefault(); if (focusI >= 0) startRename(focusI); }
        else if (e.key === 'F5') { e.preventDefault(); refresh(); }
        else if (e.key === 'Backspace') { e.preventDefault(); up(); }
        else if (e.ctrlKey && /^[aA]$/.test(e.key)) { e.preventDefault(); selectAll(); }
        else if (e.ctrlKey && /^[cC]$/.test(e.key)) { const ps = selPaths(); if (ps.length) S.setClip('copy', ps); }
        else if (e.ctrlKey && /^[xX]$/.test(e.key)) { const ps = selPaths(); if (ps.length) { S.setClip('cut', ps); paintSel(); } }
        else if (e.ctrlKey && /^[vV]$/.test(e.key)) { if (isFolder()) S.paste(path, api.win); }
        else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); back(); }
        else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); forward(); }
        else if (/^Arrow/.test(e.key) && entries.length) {
          e.preventDefault();
          const els = qa('.ex-it', viewEl);
          let i = focusI < 0 ? 0 : focusI;
          if (v === 'details' || v === 'list') i += (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
          else {
            const cur = els[i]; const per = Math.max(1, Math.round(viewEl.clientWidth / (cur ? cur.offsetWidth + 4 : 100)));
            i += e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? per : -per;
          }
          i = Math.max(0, Math.min(entries.length - 1, i)); setSel([i]);
          const el = q('.ex-it[data-i="' + i + '"]', viewEl); if (el) el.scrollIntoView({ block: 'nearest' });
        }
      });
      api.listen(body, 'keydown', e => {
        if (e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); addrIn.focus(); }
        else if (e.altKey && e.key.length === 1 && bar.openByKey(e.key.toLowerCase())) e.preventDefault();
        else if (e.ctrlKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); setSide(side === 'search' ? 'tasks' : 'search'); }
      });
      function refresh() { renderView(); renderSide(); }
      let rt = null;
      const offFs = fs.on('change', ev => {
        clearTimeout(rt); rt = setTimeout(() => {
          if (!body.isConnected) return;
          if (path.indexOf('::') === 0 || [ev.path, ev.path2].some(p => p && (p.toLowerCase().indexOf(path.toLowerCase()) === 0 || path.toLowerCase().indexOf(p.toLowerCase()) === 0 || fs.dirname(p).toLowerCase() === path.toLowerCase()))) {
            if (isFolder() && !fs.exists(path)) { nav(fs.split(path).length > 1 ? fs.dirname(path) : '::mycomputer'); return; }
            const keep = selEntries().map(x => x.path); renderView();
            setSel(entries.map((x, i) => keep.includes(x.path) ? i : -1).filter(i => i >= 0));
            if (side === 'folders') renderTree(); else if (side === 'tasks') renderSide();
          }
        }, 30);
      });
      api.cleanup(offFs);
      const offR = S.em.on('recycle', () => { if (path === '::recycle') { renderView(); renderSide(); api.setIcon(locIcon(path)); } });
      api.cleanup(offR);
      const offC = S.em.on('clip', paintSel); api.cleanup(offC);
      const offV = S.em.on('fsview', () => refresh()); api.cleanup(offV);
      api.win.data.reuse = a => { if (a.path) nav(a.path); };
      api.win.data.path = path;
      if (side === 'folders') expandTo(path);
      api.setIcon(locIcon(path));
      render();
      setTimeout(() => viewEl.focus({ preventScroll: true }), 0);
    }
  };
})();
