/* ===========================================================
   Win7 · 外壳主体：mount() 建立 sys 对象，组装桌面/任务栏/开始菜单/会话
   sys：{ ctx, root, fs, store, ui, wm, bin, launch, open, theme, ... }（全部在 mount 闭包里）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc, svgUrl } = OSSim.u;

  /* ---------- 标题栏按钮字形 / 玻璃条纹（数据 URL，挂到 CSS 变量） ---------- */
  const G = {
    min: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="10"><rect x="1.5" y="5.5" width="9" height="3" fill="#fff" stroke="#3a3f46" stroke-width="1"/></svg>',
    max: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="10"><rect x="1.5" y="1.5" width="9" height="7" fill="none" stroke="#3a3f46" stroke-width="1"/><rect x="2.5" y="2.5" width="7" height="5" fill="none" stroke="#fff" stroke-width="1"/><rect x="3" y="3" width="6" height="1.5" fill="#fff"/><rect x="3.5" y="4.5" width="5" height="2.5" fill="#3a3f46" opacity=".55"/></svg>',
    restore: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="11"><rect x="4.5" y=".5" width="8" height="6" fill="none" stroke="#3a3f46"/><rect x="5.5" y="1.5" width="6" height="4" fill="none" stroke="#fff"/><rect x=".5" y="3.5" width="8" height="6.5" fill="#3a3f46" opacity=".0"/><rect x=".5" y="3.5" width="8" height="6.5" fill="none" stroke="#3a3f46"/><rect x="1.5" y="4.5" width="6" height="4.5" fill="#6d757f" stroke="#fff"/></svg>',
    close: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="12"><path d="M3 2.5 L11 9.5 M11 2.5 L3 9.5" stroke="#3a1a12" stroke-width="4" stroke-linecap="round"/><path d="M3 2.5 L11 9.5 M11 2.5 L3 9.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    closes: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="9"><path d="M2 2 L8 7 M8 2 L2 7" stroke="#3a1a12" stroke-width="3" stroke-linecap="round"/><path d="M2 2 L8 7 M8 2 L2 7" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>',
    arrow: '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="9"><path d="M0.5 4.5 H7 M4.5 1 L8.5 4.5 L4.5 8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function streaks() {
    const bands = [[60, 10, .55], [95, 4, .7], [230, 70, .35], [330, 14, .5], [520, 120, .25], [700, 22, .5], [760, 8, .6], [930, 90, .3], [1090, 16, .5], [1230, 60, .3]];
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900"><defs><linearGradient id="a" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="1400" height="900" fill="url(#f)"/></mask></defs>' +
      '<g mask="url(#m)" transform="skewX(-38)">' + bands.map(b => '<rect x="' + (b[0] + 300) + '" y="0" width="' + b[1] + '" height="900" fill="url(#a)" opacity="' + b[2] + '"/>').join('') + '</g></svg>';
  }
  /* 开始按钮圆球 */
  function orbSvg(hot) {
    const flag = NS.flag.svg(24).replace(/^<svg[^>]*>/, '<svg viewBox="0 0 100 100" width="22" height="22">');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 46" width="46" height="46"><defs>' +
      '<radialGradient id="b" cx=".5" cy=".92" r=".78"><stop offset="0" stop-color="' + (hot ? '#c8f4ff' : '#6cc6ff') + '"/><stop offset=".22" stop-color="' + (hot ? '#43b4f6' : '#1f78cc') + '"/><stop offset=".55" stop-color="#0c3d74"/><stop offset=".85" stop-color="#061f40"/><stop offset="1" stop-color="#0a2a52"/></radialGradient>' +
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".82"/><stop offset=".7" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8f0ff"/><stop offset=".5" stop-color="#4f8fcc"/><stop offset="1" stop-color="' + (hot ? '#bff0ff' : '#7cc4f4') + '"/></linearGradient>' +
      '<radialGradient id="fg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="' + (hot ? '.55' : '.25') + '"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="h" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#8fdcff" stop-opacity=".95"/><stop offset=".75" stop-color="#5ab8ff" stop-opacity=".35"/><stop offset="1" stop-color="#5ab8ff" stop-opacity="0"/></radialGradient></defs>' +
      (hot ? '<circle cx="23" cy="23" r="23" fill="url(#h)"/>' : '') +
      '<circle cx="23" cy="23" r="17.8" fill="#02101f"/><circle cx="23" cy="23" r="17" fill="url(#b)"/>' +
      '<circle cx="23" cy="23" r="17" fill="none" stroke="url(#r)" stroke-width="1.1"/><circle cx="23" cy="23" r="15.6" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>' +
      '<circle cx="23" cy="23.5" r="10" fill="url(#fg)"/>' +
      '<g transform="translate(12 12.4)">' + flag + '</g>' +
      '<path d="M8.6 19.5Q9.4 7.6 23 7.1Q36.6 7.6 37.4 19.5Q30.4 15.6 23 15.6Q15.6 15.6 8.6 19.5Z" fill="url(#g)"/></svg>';
  }
  NS.orbSvg = orbSvg;

  /* 默认窗口颜色（Aero） */
  NS.COLORS = [
    { id: 'sky', name: '天空', rgb: [116, 184, 252], a: 0.42 }, { id: 'twilight', name: '黄昏', rgb: [0, 70, 173], a: 0.5 },
    { id: 'sea', name: '海洋', rgb: [50, 205, 205], a: 0.45 }, { id: 'leaf', name: '叶', rgb: [20, 166, 0], a: 0.45 },
    { id: 'lime', name: '青柠', rgb: [151, 217, 55], a: 0.45 }, { id: 'light', name: '光', rgb: [250, 220, 14], a: 0.45 },
    { id: 'pumpkin', name: '南瓜', rgb: [255, 156, 0], a: 0.45 }, { id: 'ruby', name: '红宝石', rgb: [206, 15, 15], a: 0.45 },
    { id: 'fuchsia', name: '紫红色', rgb: [255, 0, 153], a: 0.42 }, { id: 'blush', name: '腮红', rgb: [252, 199, 248], a: 0.5 },
    { id: 'violet', name: '紫罗兰', rgb: [110, 59, 161], a: 0.5 }, { id: 'lavender', name: '薰衣草', rgb: [141, 90, 148], a: 0.45 },
    { id: 'taupe', name: '淡褐色', rgb: [152, 132, 79], a: 0.45 }, { id: 'chocolate', name: '巧克力', rgb: [79, 28, 28], a: 0.55 },
    { id: 'slate', name: '石板', rgb: [85, 85, 85], a: 0.5 }, { id: 'frost', name: '霜', rgb: [252, 252, 252], a: 0.5 }
  ];
  NS.THEMES = [
    { id: 'win7', name: 'Windows 7', wall: 'win7', color: 'sky' },
    { id: 'aurora', name: '极光', wall: 'aurora', color: 'sea' },
    { id: 'lake', name: '风景', wall: 'lake', color: 'pumpkin' },
    { id: 'night', name: '星空', wall: 'night', color: 'twilight' },
    { id: 'ribbons', name: '流光', wall: 'ribbons', color: 'violet' },
    { id: 'dunes', name: '沙丘', wall: 'dunes', color: 'taupe' },
    { id: 'harmony', name: '和谐', wall: 'harmony', color: 'leaf' }
  ];
  const DEF_THEME = { id: 'win7', wall: 'win7', color: 'sky', rgb: null, a: null, glass: true, pos: 'fill' };

  NS.mount = async function (root, ctx) {
    const F = NS.files;
    const em = new OSSim.Emitter();
    root.innerHTML =
      '<div class="w7-desk"><div class="w7-wall"></div><div class="w7-icons"></div><div class="w7-gadgets"></div><div class="w7-winlayer"></div></div>' +
      '<div class="w7-taskbar"></div><div class="w7-overlay"></div>';
    const q = s => root.querySelector(s);
    const overlay = q('.w7-overlay');
    Object.assign(overlay.style, { position: 'absolute', inset: '0', zIndex: '70', pointerEvents: 'none' });
    new MutationObserver(() => { Array.from(overlay.children).forEach(c => { if (!c.style.pointerEvents) c.style.pointerEvents = 'auto'; }); }).observe(overlay, { childList: true });
    ['min', 'max', 'restore', 'close', 'closes', 'arrow'].forEach(k => root.style.setProperty('--win7-g-' + k, 'url("' + svgUrl(G[k]) + '")'));
    root.style.setProperty('--win7-streaks', 'url("' + svgUrl(streaks()) + '")');

    let freshFs = false;   // 这次开机才新建文件系统（新装 / 恢复出厂）
    const fs = await OSSim.VFS.open({ ns: 'win7', style: 'win', home: F.HOME, seed: () => { freshFs = true; return NS.buildSeed(); } });
    const store = ctx.store;
    const sys = {
      ctx, root, fs, store, overlay, F, em, freshFs,
      desk: q('.w7-desk'), wallEl: q('.w7-wall'), iconsEl: q('.w7-icons'), gadgetsEl: q('.w7-gadgets'), layer: q('.w7-winlayer'), taskbarEl: q('.w7-taskbar'),
      on: (t, f) => em.on(t, f), emit: (t, d) => em.emit(t, d),
      user: () => Object.assign({ name: F.USER, pic: 'flower' }, store.get('user', {})),
      bootTime: Date.now(),
      clip: null,
      volume: store.get('volume', 70), muted: store.get('muted', false),
      cpu: 3
    };
    sys.ui = NS.createUI(sys);
    sys.bin = F.createBin(sys);
    sys.bounds = () => (sys.wm ? sys.wm.bounds() : { x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight - 40 });

    /* ---------- 窗口管理器 ---------- */
    function frame(win) {
      const o = win.opts;
      let caps;
      if (o.dialog || (o.minimizable === false && o.maximizable === false)) caps = '<button class="w7-cb w7-close" data-wm-close data-tip="关闭"></button>';
      else caps = '<button class="w7-cb w7-min' + (o.minimizable === false ? ' off' : '') + '" data-wm-min data-tip="最小化"></button>' +
        '<button class="w7-cb w7-max' + (o.maximizable === false ? ' off' : '') + '" data-wm-max data-tip="最大化"></button>' +
        '<button class="w7-cb w7-close" data-wm-close data-tip="关闭"></button>';
      return '<div class="w7-tbar" data-wm-drag><span class="w7-ticon" data-wm-icon>' + (o.dialog ? '' : (win.icon || '')) + '</span>' +
        '<span class="w7-tglow"><span class="w7-ttext" data-wm-title>' + esc(win.title) + '</span></span>' +
        '<div class="w7-caps" data-wm-nodrag>' + caps + '</div></div><div class="w7-body" data-wm-body></div>';
    }
    const wm = sys.wm = OSSim.WM.create({
      layer: sys.layer, bounds: () => ({ x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight - (sys.taskbarH || 40) }), frame, snap: true, dblclick: 'max', zBase: 10,
      minimizeTarget: win => sys.taskbar ? sys.taskbar.rectFor(win) : null,
      anim: { open: true, close: true, min: true }
    });
    wm.on('state', win => { const b = win.el.querySelector('.w7-max'); if (b) b.setAttribute('data-tip', win.state === 'max' ? '向下还原' : '最大化'); });

    /* 额外拖动区域（玻璃扩展区） */
    sys.dragRegion = function (win, el) {
      let st = null;
      OSSim.u.drag(el, {
        threshold: 3, prevent: false,
        filter: e => (e.target === el || (e.target.hasAttribute && e.target.hasAttribute('data-drag'))) && win.state !== 'max',
        start() { st = { x: win.rect.x, y: win.rect.y }; win.el.classList.add('wm-moving'); },
        move(e, p) { const b = sys.bounds(); win.setRect({ x: st.x + p.dx, y: Math.max(b.y, Math.min(b.y + b.h - 30, st.y + p.dy)) }); },
        end() { win.el.classList.remove('wm-moving'); }
      });
      el.addEventListener('dblclick', e => { if ((e.target === el || e.target.hasAttribute('data-drag')) && win.opts.maximizable !== false) win.toggleMax(); });
    };

    /* ---------- 应用启动 ---------- */
    const recent = store.get('recent', ['getting-started', 'calc', 'sticky', 'snip', 'paint', 'mines', 'solitaire', 'notepad', 'wmp']);
    sys.recent = () => recent.filter(id => NS.apps[id] && !NS.apps[id].hidden).slice(0, 10);
    sys.clearRecent = () => { recent.length = 0; store.set('recent', []); };
    sys.pcName = () => store.get('pcname', 'BILIBILIOS-PC');
    sys.applyEase = () => { const e = Object.assign({ hc: false, cursor: false, anim: true }, store.get('ease', {})); root.classList.toggle('w7-hc', !!e.hc); root.classList.toggle('w7-bigcur', !!e.cursor); root.classList.toggle('w7-noanim', !e.anim); };
    sys.applyEase();
    function pushRecent(id) {
      const d = NS.apps[id]; if (!d || d.hidden || d.noRecent) return;
      const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1);
      recent.unshift(id); recent.length = Math.min(recent.length, 14); store.set('recent', recent);
    }
    const recentFiles = store.get('recentFiles', {});
    sys.addRecentFile = (app, path) => { const a = recentFiles[app] = (recentFiles[app] || []).filter(p => p !== path); a.unshift(path); a.length = Math.min(a.length, 8); store.set('recentFiles', recentFiles); };
    sys.recentFiles = app => (recentFiles[app] || []).filter(p => fs.exists(p));

    function makeApi(win, def, args) {
      const offs = [];
      win.on('close', () => offs.splice(0).forEach(f => { try { f(); } catch (e) {} }));
      const api = {
        win, sys, fs, ui: sys.ui, args: args || {}, def,
        setTitle: t => win.setTitle(t),
        close: () => win.close(),
        menubar: (spec, into) => sys.ui.menubar(into || win.body, spec),
        drag: el => sys.dragRegion(win, el),
        msg: o => sys.ui.msgbox(Object.assign({ owner: win, title: def.name }, typeof o === 'string' ? { text: o } : o)),
        on: (t, f) => { offs.push(em.on(t, f)); },
        fsOn: f => { offs.push(fs.on('change', f)); },
        listen: (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); },
        interval: (fn, ms) => { const t = setInterval(fn, ms); offs.push(() => clearInterval(t)); return t; },
        timeout: (fn, ms) => { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
        cleanup: fn => offs.push(fn),
        open: (id, a) => sys.launch(id, a),
        icon: (id, s) => NS.icon(id, s)
      };
      return api;
    }
    sys.launch = function (id, args) {
      args = args || {};
      const def = NS.apps[id];
      if (!def) { sys.ui.msgbox({ title: id, icon: 'error', text: 'Windows 找不到“' + id + '”。请确定文件名是否正确后，再试一次。' }); return null; }
      pushRecent(id);
      if (def.launch) return def.launch(sys, args);
      if (def.single) {
        const ex = wm.find(id);
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); if (def.reuse) def.reuse(ex, args); return ex; }
      }
      const title = typeof def.title === 'function' ? def.title(args) : (def.title || def.name);
      const win = wm.open({
        app: id, title, icon: NS.icon(def.icon, 16), w: def.w || 640, h: def.h || 440, minW: def.minW || 200, minH: def.minH || 120,
        x: args.x, y: args.y, resizable: def.resizable !== false, maximizable: def.maximizable !== false && def.resizable !== false,
        minimizable: def.minimizable !== false, center: !!def.center, state: args.max || def.max ? 'max' : undefined,
        cls: 'w7-app-' + id + (def.glass ? ' w7-glassapp' : '') + (def.cls ? ' ' + def.cls : ''), frame: def.frame, noTask: def.noTask,
        render(body, w) {
          if (def.ui) body.classList.add('w7ui');
          const api = makeApi(w, def, args);
          w.api = api;
          def.render(body, api);
        },
        onClose: def.onClose ? w => def.onClose(w) : undefined
      });
      return win;
    };
    /* 打开文件/文件夹/特殊位置 */
    sys.open = function (path, o) {
      o = o || {};
      if (!path) return;
      if (/^::/.test(path)) {
        if (path === '::control') return sys.launch('control');
        return sys.launch('explorer', { path });
      }
      if (/^(https?:|www\.)/i.test(path)) return sys.launch('ie', { url: path });
      const st = fs.stat(path);
      if (!st) { sys.ui.msgbox({ title: F.dispName(path), icon: 'error', text: 'Windows 找不到“' + path + '”。请确定文件名是否正确后，再试一次。' }); return; }
      if (st.isDir) return sys.launch('explorer', { path: st.path, newWin: o.newWin });
      if (st.ext === 'exe') {
        const raw = (() => { try { return fs.read(st.path); } catch (e) { return ''; } })();
        const sm = /^(store|setup):([\w-]+)/.exec(raw);
        if (sm && sm[1] === 'store') return NS.apps['sa-' + sm[2]] ? sys.launch('sa-' + sm[2], {}) : sys.ui.msgbox({ title: st.name, icon: 'error', text: '找不到程序文件。该程序可能已被卸载。' });
        if (sm && sm[1] === 'setup') return NS.runSetup ? NS.runSetup(sys, sm[2], st.path) : null;
        const a = F.exeApp(fs, st.path);
        if (a && NS.apps[a]) return sys.launch(a, {});
        if (a === 'regedit') return sys.ui.msgbox({ title: '注册表编辑器', icon: 'shield', inst: '用户帐户控制', text: '注册表编辑器在本复刻中不可用。' });
        return sys.ui.msgbox({ title: st.name, icon: 'error', text: st.path + '\n\n此文件不是有效的 Win32 应用程序。' });
      }
      if (st.ext === 'lnk') {
        const l = F.lnkTarget(fs, st.path);
        if (!l) return sys.ui.msgbox({ title: '快捷方式存在问题', icon: 'warn', text: '此快捷方式所指向的项目已被更改或移动。' });
        if (l.app) return sys.launch(l.app, l.args || {});
        return sys.open(l.target);
      }
      if (st.ext === 'url') {
        const m = /URL=(.*)/i.exec(fs.read(st.path) || '');
        return sys.launch('ie', { url: m ? m[1].trim() : 'about:blank' });
      }
      const t = F.typeOf(st);
      const app = o.app || store.get('assoc', {})[st.ext] || t.app;
      if (app) { sys.addRecentFile(app, st.path); return sys.launch(app, { path: st.path }); }
      return sys.ui.msgbox({
        title: 'Windows', icon: 'warn', inst: 'Windows 无法打开此文件：', text: '文件: ' + st.name + '\n\n若要打开此文件，Windows 需要知道哪个程序创建了它。', buttons: ['用记事本打开', '取消']
      }).then(r => { if (r === '用记事本打开') sys.launch('notepad', { path: st.path }); });
    };
    /* 删除（进回收站），带确认 */
    sys.deleteFiles = function (paths, owner, permanent) {
      paths = paths.filter(p => fs.exists(p));
      if (!paths.length) return Promise.resolve(false);
      const one = paths.length === 1 ? fs.stat(paths[0]) : null;
      const text = permanent
        ? (one ? '确实要永久性地删除此' + (one.isDir ? '文件夹' : '文件') + '吗？\n\n' + one.name : '确实要永久删除这 ' + paths.length + ' 项吗？')
        : (one ? '确实要把此' + (one.isDir ? '文件夹' : '文件') + '放入回收站吗？\n\n' + one.name : '确实要将这 ' + paths.length + ' 项移动到回收站吗？');
      return sys.ui.msgbox({ title: one ? '删除' + (one.isDir ? '文件夹' : '文件') : '删除多个项目', icon: permanent ? 'warn' : 'question', text, buttons: ['是(Y)', '否(N)'], owner }).then(r => {
        if (r !== '是(Y)') return false;
        try { if (permanent) paths.forEach(p => fs.rm(p, { recursive: true })); else sys.bin.recycle(paths); } catch (e) { sys.ui.msgbox({ title: '删除', icon: 'error', text: String(e.message || e) }); }
        return true;
      });
    };
    /* 剪贴板（文件） */
    sys.setClip = (op, paths) => { sys.clip = { op, paths: paths.slice() }; em.emit('clip', sys.clip); };
    sys.paste = function (dir) {
      const c = sys.clip; if (!c || !c.paths.length) return;
      c.paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        let name = st.name;
        if (fs.exists(fs.norm(name, dir))) {
          if (c.op === 'cut' && fs.norm(fs.dirname(p)).toLowerCase() === fs.norm(dir).toLowerCase()) return;
          const dot = st.isDir ? -1 : name.lastIndexOf('.');
          const base = dot > 0 ? name.slice(0, dot) : name, ex = dot > 0 ? name.slice(dot) : '';
          name = fs.uniqueName(dir, base + ' - 副本', ex);
        }
        try { if (c.op === 'cut') fs.mv(p, fs.norm(name, dir)); else fs.cp(p, fs.norm(name, dir), { recursive: true }); }
        catch (e) { sys.ui.msgbox({ title: '复制文件', icon: 'error', text: String(e.message || e) }); }
      });
      if (c.op === 'cut') { sys.clip = null; em.emit('clip', null); }
    };
    sys.newItem = function (dir, kind) {
      try {
        if (kind === 'folder') { const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.norm(n, dir)); return fs.norm(n, dir); }
        if (kind === 'txt') { const n = fs.uniqueName(dir, '新建文本文档', '.txt'); fs.write(fs.norm(n, dir), ''); return fs.norm(n, dir); }
        if (kind === 'bmp') { const n = fs.uniqueName(dir, '新建位图图像', '.bmp'); fs.write(fs.norm(n, dir), ''); return fs.norm(n, dir); }
        const OK = { docx: ['doc', 'Microsoft Word 文档', 'Microsoft Word'], xlsx: ['sheet', 'Microsoft Excel 工作表', 'Microsoft Excel'], pptx: ['slides', 'Microsoft PowerPoint 演示文稿', 'Microsoft PowerPoint'] }[kind];
        if (OK) { const n = fs.uniqueName(dir, '新建 ' + OK[1], '.' + kind); fs.write(fs.norm(n, dir), OSSim.office ? OSSim.office.newContent(OK[0], OK[2]) : ''); return fs.norm(n, dir); }
        if (kind === 'lnk') { const n = fs.uniqueName(dir, '新建快捷方式', '.lnk'); fs.write(fs.norm(n, dir), JSON.stringify({ app: 'explorer' })); return fs.norm(n, dir); }
      } catch (e) { sys.ui.msgbox({ title: '新建', icon: 'error', text: String(e.message || e) }); }
      return null;
    };
    sys.properties = function (path) { sys.launch('props', { path }); };

    /* ---------- 主题 ---------- */
    sys.theme = () => Object.assign({}, DEF_THEME, store.get('theme', {}));
    let wallTok = 0, wallKey = '';
    sys.applyTheme = function (patch, persist) {
      const t = Object.assign(sys.theme(), patch || {});
      if (persist !== false && patch) store.set('theme', t);
      const c = NS.COLORS.find(x => x.id === t.color) || NS.COLORS[0];
      const rgb = t.rgb || c.rgb, a = t.a != null ? t.a : c.a;
      root.style.setProperty('--win7-glass', rgb.join(', '));
      root.style.setProperty('--win7-glass-a', String(a));
      root.classList.toggle('w7-noglass', !t.glass);
      /* 只改颜色/透明度（个性化里拖滑块）时不重设壁纸：同一壁纸、同一尺寸就跳过 */
      const wkey = t.wall + '|' + ctx.screen.w + 'x' + ctx.screen.h + '|' + (t.pos || 'fill');
      if (wkey === wallKey && !(patch && 'wall' in patch)) { em.emit('theme', t); return t; }
      wallKey = wkey;
      const tok = ++wallTok;
      if (/^#/.test(t.wall)) { sys.wallEl.style.backgroundImage = 'none'; sys.wallEl.style.backgroundColor = t.wall; }
      else if (/^(data:|C:)/i.test(t.wall)) {
        let src = t.wall;
        if (/^C:/i.test(src)) { try { src = fs.read(src); } catch (e) { src = ''; } }
        sys.wallEl.style.backgroundImage = src ? 'url("' + src + '")' : 'none';
      } else {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = Math.min(2560, Math.round(ctx.screen.w * dpr)), H = Math.min(1600, Math.round(ctx.screen.h * dpr));
        NS.wallpapers.url(t.wall, W, H).then(u => { if (tok === wallTok && u) { sys.wallEl.style.backgroundImage = 'url("' + u + '")'; sys.wallEl.style.backgroundColor = ''; em.emit('wallpaper', u); } });
      }
      const pos = { fill: 'center / cover', fit: 'center / contain', stretch: 'center / 100% 100%', tile: 'left top / auto', center: 'center / auto' }[t.pos || 'fill'];
      sys.wallEl.style.backgroundPosition = pos.split(' / ')[0]; sys.wallEl.style.backgroundSize = pos.split(' / ')[1];
      sys.wallEl.style.backgroundRepeat = t.pos === 'tile' ? 'repeat' : 'no-repeat';
      em.emit('theme', t);
      return t;
    };

    /* ---------- 组装 ---------- */
    if (NS.vmMigrate) NS.vmMigrate(sys);
    if (NS.deskFill) await NS.deskFill(sys);
    sys.applyTheme();
    sys.taskbar = NS.mkTaskbar(sys);
    sys.start = NS.mkStart(sys);
    sys.desktop = NS.mkDesktop(sys);
    sys.switcher = NS.mkSwitcher(sys);
    sys.session = NS.mkSession(sys);
    if (NS.mkGadgets) sys.gadgets = NS.mkGadgets(sys);

    ctx.on('resize', OSSim.u.debounce(() => { wm.relayout(); sys.desktop.layout(); sys.applyTheme(); em.emit('resize'); }, 120));
    ctx.cleanup(() => { wm.closeAll(true); sys.ui.closeMenus(); fs.flush(); });

    /* 模拟 CPU 占用（任务管理器、小工具共用） */
    ctx.interval(() => { const n = wm.list().length; sys.cpu = Math.max(0, Math.min(100, Math.round(1 + n * 1.5 + Math.random() * 6 + (Math.random() < 0.08 ? Math.random() * 30 : 0)))); em.emit('tick', sys.cpu); }, 1000);

    if (ctx.fast) sys.session.enterDesktop(true);
    else sys.session.boot();
    sys.afterDesktop = () => { if (ctx.openApp) { const a = ctx.openApp; ctx.openApp = null; setTimeout(() => sys.launch(a, {}), 50); } };
    if (ctx.fast) sys.afterDesktop();
    NS.initIdle(sys);
    root.__w7sys = sys; // 调试用（挂在本系统根元素上，不是全局变量）
    return sys;
  };
})();
