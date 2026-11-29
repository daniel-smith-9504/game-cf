/* ===========================================================
   macOS 应用 · 访达（Finder）
   侧边栏（个人收藏/iCloud/位置/标签）、工具栏（前进后退/显示方式/分组/共享/标签/操作/搜索）、
   四种显示方式（见 finder-views.js）、路径栏/状态栏、废纸篓（放回原处/清倒）、隔空投送、最近使用
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, debounce } = OSSim.u;
  const HOME = '/Users/user';

  const SIDEBAR = [
    { head: '个人收藏', items: [['airdrop', '隔空投送', 'airdrop'], ['recents', '最近使用', 'clock'], ['/Applications', '应用程序', 'apps'], [HOME + '/Desktop', '桌面', 'desktop'], [HOME + '/Documents', '文稿', 'doc'], [HOME + '/Downloads', '下载', 'download'], [HOME, 'user', 'house']] },
    { head: 'iCloud', items: [['icloud', 'iCloud 云盘', 'icloud'], ['shared', '共享', 'users']] },
    { head: '位置', items: [['/', 'Macintosh HD', 'hd'], ['network', '网络', 'globe']] },
    { head: '标签', tags: true }
  ];
  const TAGS = ['红色', '橙色', '黄色', '绿色', '蓝色', '紫色', '灰色'];
  const SPECIAL = { airdrop: '隔空投送', recents: '最近使用', icloud: 'iCloud 云盘', shared: '共享', network: '网络' };

  function finderMenus(api, S) {
    const F = api.F && api.win && api.win.el.classList.contains('wm-active') ? api.F : null;   // 当前访达窗口；桌面有焦点时作用于桌面
    const fs = S.fs;
    const sel = () => F ? F.selPaths() : (S.desktopSelection ? S.desktopSelection() : []);
    const dir = () => F && F.dir && F.dir[0] === '/' ? F.dir : HOME + '/Desktop';
    const one = () => sel().length === 1;
    const none = () => !sel().length;
    const inTrash = () => F && F.dir === S.trashDir;
    const go = p => F ? F.go(p) : S.openWindow('finder', { path: p });
    const newWin = () => { S.openWindow('finder', {}); S.setActiveApp('finder'); };
    const vb = (v, n, k) => ({ label: n, key: k, checked: () => F && F.view === v, disabled: !F, action: () => F && F.setView(v) });
    return [
      { title: '文件', items: [
        { label: '新建访达窗口', key: '⌘N', action: newWin },
        { label: '新建文件夹', key: '⇧⌘N', disabled: inTrash(), action: () => { const p = S.files.newFolder(dir()); F ? F.afterCreate(p) : (S.deskRename && setTimeout(() => S.deskRename(p), 60)); } },
        { label: '新建智能文件夹', key: '⌥⌘N', disabled: true },
        { label: '新建标签页', key: '⌘T', disabled: true },
        { label: '打开', key: '⌘O', disabled: none(), action: () => sel().forEach(p => F ? F.open(p) : S.openFile(p)) },
        { label: '打开方式', disabled: !one(), sub: () => ['textedit', 'preview', 'safari', 'music', 'terminal'].map(id => ({ label: NS.apps[id].name, icon: NS.iconSvg(NS.apps[id].icon, { size: 16 }), action: () => S.openFile(sel()[0], id) })) },
        { label: '关闭窗口', key: '⌘W', disabled: !F, action: () => F && api.close() }, '-',
        { label: '显示简介', key: '⌘I', action: () => (none() ? [dir()] : sel()).forEach(p => S.files.info(p)) },
        { label: '重新命名', disabled: !one() || inTrash(), action: () => F ? F.startRename(sel()[0]) : S.deskRename(sel()[0]) },
        { label: '压缩', disabled: none(), action: () => S.files.compress(sel()) },
        { label: '复制', key: '⌘D', disabled: none() || inTrash(), action: () => sel().forEach(p => S.files.duplicate(p)) },
        { label: '制作替身', key: '⌃⌘A', disabled: none(), action: () => sel().forEach(p => S.files.alias(p)) },
        { label: '快速查看', key: '⌘Y', disabled: !one(), action: () => S.quickLook(sel()[0]) },
        { label: '打印', key: '⌘P', disabled: true }, '-',
        { label: '共享…', disabled: none(), action: () => S.shareSheet && S.shareSheet(sel()) }, '-',
        { label: '添加到程序坞', disabled: !one() || !/\.app$/.test(sel()[0] || ''), action: () => { const id = NS.bundleApp(fs.basename(sel()[0])); if (id) S.dockPin(id); } }, '-',
        inTrash() ? { label: '放回原处', disabled: none(), action: () => sel().forEach(p => S.files.restore(p)) } : { label: '移到废纸篓', key: '⌘⌫', disabled: none(), action: () => S.files.trash(sel()) },
        { label: '推出', key: '⌘E', disabled: true }, '-',
        { tags: true, action: i => S.notify({ app: 'finder', title: '标签', body: '已为 ' + sel().length + ' 个项目添加"' + TAGS[i] + '"标签。' }) },
        { label: '标签…', disabled: true }, '-',
        { label: '查找', key: '⌘F', action: () => F ? F.focusSearch() : S.toggleSpotlight() }
      ] },
      { title: '编辑', items: [
        { label: '撤销', key: '⌘Z', disabled: true }, { label: '重做', key: '⇧⌘Z', disabled: true }, '-',
        { label: '剪切', key: '⌘X', disabled: none(), action: () => S.files.cut(sel()) },
        { label: none() ? '拷贝' : (one() ? '拷贝"' + fs.basename(sel()[0]) + '"' : '拷贝 ' + sel().length + ' 个项目'), key: '⌘C', disabled: none(), action: () => S.files.copy(sel()) },
        { label: S.files.hasClip() ? '粘贴项目' : '粘贴', key: '⌘V', disabled: !S.files.hasClip() || inTrash(), action: () => { const r = S.files.paste(dir()); if (F && r.length) F.selectPaths(r); } },
        { label: '全选', key: '⌘A', action: () => F ? F.selectAll() : null }, '-',
        { label: '显示剪贴板', action: () => S.alert({ icon: S.icon('finder', 64), title: '剪贴板', message: S.getTextClip() || (S.files.clipCount() ? S.files.clipCount() + ' 个项目' : '剪贴板内容：无') }) }, '-',
        { label: '开始听写…', disabled: true }, { label: '表情与符号', key: 'fn E', disabled: true }
      ] },
      { title: '显示', items: [
        vb('icons', '为图标', '⌘1'), vb('list', '为列表', '⌘2'), vb('columns', '为分栏', '⌘3'), vb('gallery', '为画廊', '⌘4'), '-',
        { label: '使用分组', key: '⌃⌘0', checked: () => F && F.group, disabled: !F, action: () => F.toggleGroup() },
        { label: '排序方式', disabled: !F, sub: () => [['name', '名称'], ['kind', '种类'], ['date', '修改日期'], ['size', '大小']].map(([v, n]) => ({ label: n, checked: F.sort === v, action: () => F.setSort(v) })) },
        { label: '整理', disabled: !F || F.view !== 'icons', action: () => F.refresh() }, '-',
        { label: F && F.sidebarHidden ? '显示边栏' : '隐藏边栏', key: '⌃⌘S', disabled: !F, action: () => F.toggleSidebar() },
        { label: F && F.preview ? '隐藏预览' : '显示预览', key: '⇧⌘P', disabled: !F, action: () => F.togglePreview() }, '-',
        { label: S.settings.finderPathbar ? '隐藏路径栏' : '显示路径栏', key: '⌥⌘P', action: () => S.set('finderPathbar', !S.settings.finderPathbar) },
        { label: S.settings.finderStatus === false ? '显示状态栏' : '隐藏状态栏', key: '⌘/', action: () => S.set('finderStatus', S.settings.finderStatus === false) }, '-',
        { label: S.settings.finderHidden ? '隐藏隐藏文件' : '显示隐藏文件', key: '⇧⌘.', action: () => S.set('finderHidden', !S.settings.finderHidden) },
        { label: '查看显示选项', key: '⌘J', disabled: true }, '-',
        { label: F && F.api.win.fullscreen ? '退出全屏幕' : '进入全屏幕', key: '⌃⌘F', disabled: !F, action: () => S.toggleFullscreen(F.api.win) }
      ] },
      { title: '前往', items: [
        { label: '返回', key: '⌘[', disabled: !F || F.hi <= 0, action: () => F.back() },
        { label: '前进', key: '⌘]', disabled: !F || F.hi >= F.hist.length - 1, action: () => F.fwd() },
        { label: '上层文件夹', key: '⌘↑', disabled: F && F.dir === '/', action: () => F ? F.up() : go(HOME) }, '-',
        { label: '最近使用', key: '⇧⌘F', icon: NS.symSvg('clock'), action: () => go('recents') },
        { label: '文稿', key: '⇧⌘O', icon: NS.symSvg('doc'), action: () => go(HOME + '/Documents') },
        { label: '桌面', key: '⇧⌘D', icon: NS.symSvg('desktop'), action: () => go(HOME + '/Desktop') },
        { label: '下载', key: '⌥⌘L', icon: NS.symSvg('download'), action: () => go(HOME + '/Downloads') },
        { label: '个人', key: '⇧⌘H', icon: NS.symSvg('house'), action: () => go(HOME) },
        { label: '电脑', key: '⇧⌘C', icon: NS.symSvg('display'), action: () => go('/') },
        { label: '隔空投送', key: '⇧⌘R', icon: NS.symSvg('airdrop'), action: () => go('airdrop') },
        { label: '网络', key: '⇧⌘K', icon: NS.symSvg('globe'), action: () => go('network') },
        { label: 'iCloud 云盘', key: '⇧⌘I', icon: NS.symSvg('icloud'), action: () => go('icloud') },
        { label: '共享', key: '⇧⌘S', icon: NS.symSvg('users'), action: () => go('shared') },
        { label: '应用程序', key: '⇧⌘A', icon: NS.symSvg('apps'), action: () => go('/Applications') },
        { label: '实用工具', key: '⇧⌘U', icon: NS.symSvg('gear'), action: () => go('/Applications/Utilities') }, '-',
        { label: '最近使用的文件夹', sub: () => (S.ctx.store.get('recentDirs', []) || []).filter(p => fs.isDir(p)).map(p => ({ label: NS.displayName(p, fs.basename(p)), icon: NS.iconSvg(NS.fileIcon(fs.stat(p), p), { size: 16 }), action: () => go(p) })).concat(['-', { label: '清除菜单', action: () => S.ctx.store.set('recentDirs', []) }]) }, '-',
        { label: '前往文件夹…', key: '⇧⌘G', action: () => goToFolder(S, F) },
        { label: '连接服务器…', key: '⌘K', action: () => S.alert({ icon: S.icon('finder', 64), title: '连接服务器', input: { placeholder: 'smb://' }, buttons: ['连接', { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) S.alert({ icon: S.icon('finder', 64), title: '连接服务器时出现问题。', message: '服务器"' + (r.value || '') + '"可能不存在或者当前不可用。' }); }) }
      ] }
    ];
  }
  async function goToFolder(S, F) {
    const r = await (F ? F.api.alert : S.alert)({ icon: S.icon('finder', 64), title: '前往文件夹', input: { placeholder: '~/Documents', value: F && F.dir[0] === '/' ? F.dir.replace(HOME, '~') : '' }, buttons: ['前往', { label: '取消', cancel: true }] });
    if (r.index !== 0 || !r.value) return;
    const p = S.fs.norm(r.value.trim(), HOME);
    if (!S.fs.exists(p)) { S.alert({ icon: S.icon('finder', 64), title: '找不到文件夹"' + r.value + '"。' }); return; }
    const target = S.fs.isDir(p) ? p : S.fs.dirname(p);
    F ? F.go(target) : S.openWindow('finder', { path: target });
  }

  NS.defineApp({
    id: 'finder', name: '访达', icon: 'finder', bundle: 'Finder.app', system: true, background: true, keywords: 'finder',
    titlebar: 'toolbar', sidebar: 180, w: 900, h: 540, minW: 520, minH: 280, noBounce: true,
    about: { version: '15.1', build: '1630.2.6', copyright: '界面复刻学习作品 · 与 Apple 无关' },
    appMenu: (api, S) => [{ label: '清倒废纸篓…', key: '⇧⌘⌫', action: () => S.files.emptyTrash() }],
    settings: (api, S) => S.alert({ icon: S.icon('finder', 64), title: '访达设置', html: true, message: '在"显示"菜单中可以切换路径栏、状态栏和隐藏文件；桌面图标选项在桌面右键菜单的"显示选项…"里。', buttons: ['好'] }),
    reopen: S => S.openWindow('finder', {}),
    menus: (api, S) => finderMenus(api, S),
    render(body, api) { NS.finderWindow(body, api); }
  });

  /* ================= 访达窗口 ================= */
  NS.finderWindow = function (body, api) {
    const S = api.shell, fs = api.fs, store = api.store;
    const F = api.F = {
      api, S, fs, dir: null, hist: [], hi: -1, sel: new Set(), items: [], anchor: null,
      view: store.get('view', 'icons'), sort: store.get('sort', 'name'), group: store.get('group', false), preview: false, sidebarHidden: false, query: ''
    };
    body.innerHTML = '<div class="mx-sidebar fd-sb"></div>' +
      '<div class="mx-main fd-main"><div class="fd-trashbar"><b>废纸篓</b><span class="mx-grow"></span><button class="mx-btn mx-small" data-act="empty">清倒</button></div>' +
      '<div class="fd-scope"><span>搜索：</span><button class="mx-on">此 Mac</button><button class="fd-scope-cur"></button></div>' +
      '<div class="fd-content" tabindex="0"></div><div class="fd-pathbar"></div><div class="fd-status"></div></div>';
    const sb = body.querySelector('.fd-sb'), main = body.querySelector('.fd-main');
    F.content = body.querySelector('.fd-content');
    F.main = main;
    api.toolbar.innerHTML =
      '<div class="mx-tgroup fd-nav"><button class="mx-tbtn" data-act="back" title="返回">' + NS.sym('nav-back') + '</button><button class="mx-tbtn" data-act="fwd" title="前进">' + NS.sym('nav-fwd') + '</button></div>' +
      '<div class="mx-tb-title fd-title"></div><span class="mx-spacer"></span>' +
      '<div class="mx-seg fd-views">' + [['icons', 'view-icons', '图标'], ['list', 'view-list', '列表'], ['columns', 'view-columns', '分栏'], ['gallery', 'view-gallery', '画廊']].map(([v, s, t]) => '<button data-v="' + v + '" title="' + t + '">' + NS.sym(s) + '</button>').join('') + '</div>' +
      '<button class="mx-tbtn" data-act="group" title="分组">' + NS.sym('group') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
      '<button class="mx-tbtn" data-act="share" title="共享">' + NS.sym('share') + '</button>' +
      '<button class="mx-tbtn" data-act="tag" title="编辑标签">' + NS.sym('tag') + '</button>' +
      '<button class="mx-tbtn" data-act="more" title="操作">' + NS.sym('ellipsis-circle') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
      '<div class="fd-search"><button class="mx-tbtn" data-act="search" title="搜索">' + NS.sym('search') + '</button><div class="mx-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div></div>';
    const searchBox = api.toolbar.querySelector('.fd-search'), searchIn = searchBox.querySelector('input');

    /* ---------- 侧边栏 ---------- */
    function renderSidebar() {
      sb.innerHTML = SIDEBAR.map(sec => '<div class="mx-sb-head">' + sec.head + '</div>' + (sec.tags
        ? TAGS.map((t, i) => '<div class="mx-sb-item fd-tag" data-tag="' + i + '"><i style="background:' + NS.ui.TAGCOLORS[i] + '"></i><span class="mx-sb-label">' + t + '</span></div>').join('') + '<div class="mx-sb-item fd-tag" data-tag="all"><span class="mx-sym">' + NS.symSvg('tag') + '</span><span class="mx-sb-label">所有标签…</span></div>'
        : sec.items.map(([k, n, ic]) => '<div class="mx-sb-item" data-go="' + esc(k) + '">' + NS.sym(ic) + '<span class="mx-sb-label">' + esc(k === HOME ? S.settings.account : n) + '</span>' + (k === '/' ? '' : '') + '</div>').join(''))).join('');
      paintSidebar();
    }
    function paintSidebar() { sb.querySelectorAll('[data-go]').forEach(el => el.classList.toggle('mx-sel', el.dataset.go === F.dir)); }
    sb.addEventListener('click', e => {
      const it = e.target.closest('[data-go]'); if (it) { F.go(it.dataset.go); return; }
      const t = e.target.closest('[data-tag]'); if (t) { F.query = ''; F.go('tag:' + t.dataset.tag); }
    });
    sb.addEventListener('contextmenu', e => {
      e.preventDefault();
      const it = e.target.closest('[data-go]'); if (!it || it.dataset.go[0] !== '/') return;
      const p = it.dataset.go;
      api.menu([{ label: '在新窗口中打开', action: () => S.openWindow('finder', { path: p }) }, '-', { label: '显示简介', action: () => S.files.info(p) }, '-', { label: '从边栏中移除', disabled: true }], S.evPos(e));
    });
    // 拖放到侧边栏文件夹
    F.sidebarDropTarget = (x, y) => { const el = document.elementFromPoint(x, y); const it = el && el.closest && el.closest('.fd-sb [data-go]'); return it && it.dataset.go[0] === '/' ? it : null; };

    /* ---------- 导航 ---------- */
    F.go = function (p, o) {
      o = o || {};
      if (p && p[0] === '/' && !fs.isDir(p)) { if (fs.exists(p)) { S.openFile(p); } return; }
      if (F.dir !== p) F.sel.clear();
      F.dir = p;
      if (!o.noHist) { F.hist = F.hist.slice(0, F.hi + 1); F.hist.push(p); F.hi = F.hist.length - 1; }
      if (p[0] === '/') { const l = (S.ctx.store.get('recentDirs', []) || []).filter(x => x !== p); l.unshift(p); S.ctx.store.set('recentDirs', l.slice(0, 8)); }
      if (o.select) F.sel = new Set([fs.norm(o.select, p)]);
      F.query = ''; searchIn.value = ''; searchBox.classList.remove('mx-open');
      F.refresh();
      paintSidebar();
      S.emit('menus');
    };
    F.back = () => { if (F.hi > 0) { F.hi--; F.go(F.hist[F.hi], { noHist: true }); } };
    F.fwd = () => { if (F.hi < F.hist.length - 1) { F.hi++; F.go(F.hist[F.hi], { noHist: true }); } };
    F.up = () => { if (F.dir && F.dir[0] === '/' && F.dir !== '/') F.go(fs.dirname(F.dir), { select: fs.basename(F.dir) }); };
    F.title = () => {
      if (F.query) return '搜索"' + F.query + '"';
      if (SPECIAL[F.dir]) return SPECIAL[F.dir];
      if (/^tag:/.test(F.dir)) return F.dir === 'tag:all' ? '所有标签' : TAGS[+F.dir.slice(4)];
      if (F.dir === S.trashDir) return '废纸篓';
      return NS.displayName(F.dir, fs.basename(F.dir));
    };

    /* ---------- 列表数据 ---------- */
    F.list = function () {
      let arr = [];
      const hidden = !!S.settings.finderHidden;
      if (F.query) {
        const q = F.query.toLowerCase(), base = F.dir[0] === '/' ? F.dir : HOME;
        fs.walk(base, st => { if (st.path === base) return; if (st.hidden && !hidden) return false; if (st.name.toLowerCase().indexOf(q) >= 0) arr.push(st); if (arr.length > 300) return false; });
      } else if (F.dir === 'recents') {
        fs.walk(HOME, st => { if (st.hidden || /\/Library/.test(st.path)) return false; if (!st.isDir) arr.push(st); });
        arr.sort((a, b) => b.mtime - a.mtime); arr = arr.slice(0, 40);
        return arr;
      } else if (F.dir[0] === '/') {
        try { arr = NS.hideAppEntries(fs.list(F.dir, null, { hidden })); } catch (e) { arr = []; }
        if (F.dir === '/' && !hidden) arr = arr.filter(s => ['Applications', 'Library', 'System', 'Users'].includes(s.name));
        if (F.dir === S.trashDir) arr = arr.filter(s => s.name !== '.DS_Store');
      } else if (F.dir === 'icloud') {
        arr = [HOME + '/Desktop', HOME + '/Documents'].map(p => fs.stat(p));
      }
      const cmp = {
        name: (a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }),
        kind: (a, b) => NS.kindOf(a).localeCompare(NS.kindOf(b), 'zh-CN') || a.name.localeCompare(b.name, 'zh-CN'),
        date: (a, b) => b.mtime - a.mtime, size: (a, b) => b.size - a.size
      }[F.sort] || ((a, b) => 0);
      arr.sort(cmp);
      if (F.sort === 'name' && !F.group) { /* 访达按名称排序时文件夹不置顶 */ }
      return arr;
    };
    F.display = st => {
      let n = NS.displayName(st.path, st.name);
      if (!S.settings.showExt && !st.isDir && /\.(txt|rtf|png|jpg|csv|md|heic|jpeg)$/i.test(n)) n = n.replace(/\.[^.]+$/, '');
      return n;
    };
    F.selPaths = () => F.items.filter(s => F.sel.has(s.path)).map(s => s.path);

    F.refresh = function () {
      const t = F.title();
      api.toolbar.querySelector('.fd-title').textContent = t;
      api.win.setTitle(t);
      F.items = F.list();
      main.dataset.finderDir = F.dir[0] === '/' ? F.dir : '';
      main.classList.toggle('fd-in-trash', F.dir === S.trashDir);
      main.classList.toggle('fd-searching', !!F.query);
      body.querySelector('.fd-scope-cur').textContent = '"' + (F.dir[0] === '/' ? NS.displayName(F.dir, fs.basename(F.dir)) : '个人') + '"';
      api.toolbar.querySelector('[data-act="back"]').disabled = F.hi <= 0;
      api.toolbar.querySelector('[data-act="fwd"]').disabled = F.hi >= F.hist.length - 1;
      api.toolbar.querySelectorAll('.fd-views button').forEach(b => b.classList.toggle('mx-on', b.dataset.v === F.view));
      F.content.className = 'fd-content fd-view-' + F.view;
      F.content.dataset.finderDir = main.dataset.finderDir;
      if (F.dir === 'airdrop') NS.finderViews.airdrop(F);
      else if (F.dir === 'network' || F.dir === 'shared' || /^tag:/.test(F.dir)) NS.finderViews.empty(F, F.dir === 'network' ? '网络上没有可用的电脑。' : '无项目');
      else (NS.finderViews[F.view] || NS.finderViews.icons)(F);
      renderPathbar(); renderStatus();
    };
    const refreshSoon = debounce(() => { if (api.win.el.isConnected) { const keep = new Set(F.sel); F.refresh(); F.sel = new Set([...keep].filter(p => fs.exists(p))); F.paintSel(); } }, 40);
    api.cleanup(fs.on('change', ev => {
      if (!F.dir) return;
      const d = F.dir[0] === '/' ? F.dir : HOME;
      if ((ev.path || '').indexOf(d) === 0 || (ev.path2 || '').indexOf(d) === 0 || F.dir === 'recents' || F.query) refreshSoon();
    }));
    api.sub('setting:finderHidden', () => F.refresh());
    api.sub('setting:showExt', () => F.refresh());
    api.sub('setting:finderPathbar', () => { main.classList.toggle('fd-has-path', !!S.settings.finderPathbar); });
    api.sub('setting:finderStatus', () => { main.classList.toggle('fd-no-status', S.settings.finderStatus === false); });
    main.classList.toggle('fd-has-path', !!S.settings.finderPathbar);
    main.classList.toggle('fd-no-status', S.settings.finderStatus === false);

    function renderPathbar() {
      const pb = body.querySelector('.fd-pathbar');
      if (F.dir[0] !== '/') { pb.innerHTML = ''; return; }
      const parts = fs.split(F.dir);
      const crumbs = [];
      for (let i = 0; i <= parts.length; i++) {
        const p = '/' + parts.slice(0, i).join('/');
        const st = i === 0 ? { isDir: true, name: '' } : fs.stat(p);
        crumbs.push('<span class="fd-crumb" data-p="' + esc(p) + '">' + NS.iconSvg(i === 0 ? 'hd' : NS.fileIcon(st, p), { size: 14 }) + esc(i === 0 ? 'Macintosh HD' : NS.displayName(p, parts[i - 1])) + '</span>');
      }
      pb.innerHTML = crumbs.join('<span class="fd-crumb-sep">' + NS.symSvg('chev-right-sm', 9) + '</span>');
    }
    body.querySelector('.fd-pathbar').addEventListener('dblclick', e => { const c = e.target.closest('[data-p]'); if (c) F.go(c.dataset.p); });
    function renderStatus() {
      const st = body.querySelector('.fd-status');
      const n = F.items.length, s = F.sel.size;
      st.textContent = (s ? '选择了 ' + s + ' 项（共 ' + n + ' 项）' : n + ' 项') + '，' + '368.42 GB 可用';
    }
    F.status = renderStatus;

    /* ---------- 选择 ---------- */
    F.paintSel = function () { F.content.querySelectorAll('[data-path]').forEach(el => el.classList.toggle('mx-sel', F.sel.has(el.dataset.path))); renderStatus(); S.emit('menus'); if (F.onSel) F.onSel(); };
    F.selectPaths = ps => { F.sel = new Set(ps); F.paintSel(); };
    F.selectAll = () => { F.sel = new Set(F.items.map(s => s.path)); F.paintSel(); };
    F.click = function (e, path) {
      const order = F.items.map(s => s.path);
      if (e.metaKey || e.ctrlKey) { F.sel.has(path) ? F.sel.delete(path) : F.sel.add(path); F.anchor = path; }
      else if (e.shiftKey && F.anchor) {
        const a = order.indexOf(F.anchor), b = order.indexOf(path);
        F.sel = new Set(order.slice(Math.min(a, b), Math.max(a, b) + 1));
      } else if (!F.sel.has(path) || e.button === 2) { F.sel = new Set([path]); F.anchor = path; }
      F.paintSel();
    };
    F.open = function (path) {
      const st = fs.stat(path); if (!st) return;
      if (st.isDir && !/\.app$/.test(st.name)) { F.go(path); return; }
      if (F.dir === S.trashDir) { api.alert({ title: '"' + st.name + '"在废纸篓中，无法打开。', message: '要使用此项目，请先将它拖出废纸篓。', buttons: ['好'] }); return; }
      S.openFile(path);
    };
    F.afterCreate = function (p) { F.refresh(); F.selectPaths([p]); setTimeout(() => F.startRename(p), 30); };
    F.startRename = p => NS.finderViews.rename(F, p);

    /* ---------- 右键 ---------- */
    F.ctxMenu = function (e, path) {
      e.preventDefault();
      const pos = S.evPos(e);
      const inTrash = F.dir === S.trashDir;
      if (path) {
        if (!F.sel.has(path)) { F.sel = new Set([path]); F.paintSel(); }
        const ps = F.selPaths();
        if (inTrash) { api.menu([{ label: '放回原处', action: () => ps.forEach(p => S.files.restore(p)) }, { label: '立即删除…', action: () => delNow(ps) }, '-', { label: '显示简介', action: () => ps.forEach(p => S.files.info(p)) }, '-', { label: '拷贝', action: () => S.files.copy(ps) }], pos); return; }
        const items = S.fileItemMenu(ps).map(it => it && it.label === '重新命名' ? Object.assign({}, it, { action: () => F.startRename(ps[0]) }) : it);
        if (F.query || F.dir === 'recents') items.splice(2, 0, { label: '打开所在的文件夹', action: () => F.go(fs.dirname(ps[0]), { select: fs.basename(ps[0]) }) });
        api.menu(items, pos);
        return;
      }
      if (F.dir[0] !== '/') return;
      if (inTrash) { api.menu([{ label: '清倒废纸篓', disabled: !F.items.length, action: () => S.files.emptyTrash() }], pos); return; }
      api.menu([
        { label: '新建文件夹', action: () => F.afterCreate(S.files.newFolder(F.dir)) }, '-',
        { label: '显示简介', action: () => S.files.info(F.dir) }, '-',
        { label: '粘贴项目', disabled: !S.files.hasClip(), action: () => F.selectPaths(S.files.paste(F.dir)) }, '-',
        { label: '使用分组', checked: F.group, action: () => F.toggleGroup() },
        { label: '排序方式', sub: [['name', '名称'], ['kind', '种类'], ['date', '修改日期'], ['size', '大小']].map(([v, n]) => ({ label: n, checked: F.sort === v, action: () => F.setSort(v) })) },
        { label: '查看显示选项', disabled: true }, '-',
        { label: '服务', sub: [{ label: '在"终端"中打开', action: () => S.openApp('terminal', { cwd: F.dir }) }, { label: '新建位于文件夹位置的终端标签页', action: () => S.openApp('terminal', { cwd: F.dir }) }] }
      ], pos);
    };
    async function delNow(ps) {
      const r = await api.alert({ title: '你确定要删除' + (ps.length > 1 ? '这 ' + ps.length + ' 个项目' : '"' + fs.basename(ps[0]) + '"') + '吗？', message: '此项目将被立即删除。你不能撤销此操作。', buttons: [{ label: '删除', primary: true }, { label: '取消', cancel: true }] });
      if (r.index === 0) ps.forEach(p => fs.rm(p, { recursive: true, force: true }));
    }

    /* ---------- 视图 / 工具栏 ---------- */
    F.setView = v => { F.view = v; store.set('view', v); F.refresh(); };
    F.setSort = v => { F.sort = v; store.set('sort', v); F.refresh(); };
    F.toggleGroup = () => { F.group = !F.group; store.set('group', F.group); F.refresh(); };
    F.toggleSidebar = () => { F.sidebarHidden = !F.sidebarHidden; api.win.el.classList.toggle('fd-nosb', F.sidebarHidden); api.win.el.style.setProperty('--mx-sb-w', F.sidebarHidden ? '0px' : '180px'); };
    F.togglePreview = () => { F.preview = !F.preview; F.refresh(); };
    F.focusSearch = () => { searchBox.classList.add('mx-open'); searchIn.focus(); };
    api.toolbar.addEventListener('click', e => {
      const b = e.target.closest('[data-act],[data-v]'); if (!b) return;
      if (b.dataset.v) { F.setView(b.dataset.v); return; }
      const a = b.dataset.act;
      if (a === 'back') F.back(); else if (a === 'fwd') F.fwd();
      else if (a === 'search') F.focusSearch();
      else if (a === 'group') api.menu([{ label: '无', checked: !F.group, action: () => { if (F.group) F.toggleGroup(); } }, '-'].concat([['kind', '种类'], ['name', '名称'], ['date', '修改日期'], ['size', '大小']].map(([v, n]) => ({ label: n, checked: F.group && F.sort === v, action: () => { F.sort = v; if (!F.group) F.toggleGroup(); else F.refresh(); } }))), { anchor: b, side: 'bottom', align: 'start', gap: 2 });
      else if (a === 'share') { const ps = F.selPaths(); if (S.shareSheet) S.shareSheet(ps.length ? ps : [F.dir], b); }
      else if (a === 'tag') api.menu([{ tags: true, action: i => S.notify({ app: 'finder', title: '标签', body: '已添加"' + TAGS[i] + '"标签。' }) }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
      else if (a === 'more') {
        const ps = F.selPaths();
        api.menu(ps.length ? S.fileItemMenu(ps) : [{ label: '新建文件夹', disabled: F.dir[0] !== '/', action: () => F.afterCreate(S.files.newFolder(F.dir)) }, '-', { label: '显示简介', action: () => S.files.info(F.dir[0] === '/' ? F.dir : HOME) }, '-', { label: '使用分组', checked: F.group, action: () => F.toggleGroup() }, { label: '查看显示选项', disabled: true }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
      }
    });
    searchIn.addEventListener('input', () => { F.query = searchIn.value.trim(); F.refresh(); });
    searchIn.addEventListener('keydown', e => { if (e.key === 'Escape') { searchIn.value = ''; F.query = ''; searchBox.classList.remove('mx-open'); F.refresh(); } e.stopPropagation(); });
    searchIn.addEventListener('blur', () => { if (!searchIn.value) searchBox.classList.remove('mx-open'); });
    body.querySelector('[data-act="empty"]').addEventListener('click', () => S.files.emptyTrash());

    /* ---------- 键盘 ---------- */
    F.content.addEventListener('keydown', e => {
      if (e.target !== F.content) return;
      const cmd = e.metaKey || e.ctrlKey, ps = F.selPaths();
      if (e.key === 'Enter' && ps.length === 1 && F.dir !== S.trashDir) { e.preventDefault(); F.startRename(ps[0]); }
      else if (cmd && e.key === 'ArrowDown' && ps.length) { e.preventDefault(); ps.forEach(F.open); }
      else if (cmd && e.key === 'ArrowUp') { e.preventDefault(); F.up(); }
      else if (cmd && e.key === 'Backspace' && ps.length) { e.preventDefault(); e.stopPropagation(); S.files.trash(ps); }
      else if (e.key === ' ' && ps.length) { e.preventDefault(); S.quickLook(ps[0]); }
      else if (/^Arrow/.test(e.key) && NS.finderViews.arrow) { e.preventDefault(); NS.finderViews.arrow(F, e); }
    });
    api.on('focus', () => { S.emit('menus'); });

    renderSidebar();
    const a = api.args || {};
    F.go(a.path || HOME + '/Desktop', { select: a.select });
    api.onArgs(x => { if (x.path) F.go(x.path, { select: x.select }); });
    setTimeout(() => F.content.focus({ preventScroll: true }), 50);
  };
})();
