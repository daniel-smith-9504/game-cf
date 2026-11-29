/* ===========================================================
   Win10 · 外壳主体：mount() 建立 sys 对象，组装桌面/任务栏/开始菜单/操作中心/会话
   sys 全部在 mount 闭包里；调试时可通过 root.__w10sys 访问
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  const CAP = {
    min: '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 5.5h10" stroke="currentColor"/></svg>',
    max: '<svg width="10" height="10" viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg>',
    restore: '<svg width="10" height="10" viewBox="0 0 10 10"><rect x=".5" y="2.5" width="7" height="7" fill="none" stroke="currentColor"/><path d="M2.5 2.5v-2h7v7h-2" fill="none" stroke="currentColor"/></svg>',
    close: '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" stroke-width="1.05"/></svg>'
  };
  NS.CAP = CAP;
  NS.capsHtml = function (o) {
    o = o || {};
    if (o.dialog) return '<button class="w10-cap close" data-wm-close data-tip="关闭">' + CAP.close + '</button>';
    return '<button class="w10-cap min' + (o.minimizable === false ? ' off' : '') + '" data-wm-min data-tip="最小化">' + CAP.min + '</button>' +
      '<button class="w10-cap max' + (o.maximizable === false ? ' off' : '') + '" data-wm-max data-tip="最大化">' + CAP.max + '</button>' +
      '<button class="w10-cap close" data-wm-close data-tip="关闭">' + CAP.close + '</button>';
  };

  NS.mount = async function (root, ctx) {
    const F = NS.files;
    const em = new OSSim.Emitter();
    root.innerHTML =
      '<div class="w10-screen"><div class="w10-desk"><div class="w10-wall"></div><div class="w10-icons"></div><div class="w10-winlayer"></div></div>' +
      '<div class="w10-taskbar"></div><div class="w10-overlay"></div><div class="w10-session"></div></div>' +
      '<div class="w10-night"></div><div class="w10-dim"></div>';
    const q = s => root.querySelector(s);
    const fs = await OSSim.VFS.open({ ns: 'win10', style: 'win', home: F.HOME, seed: () => NS.buildSeed() });
    const store = ctx.store;
    const sys = {
      ctx, root, fs, store, F, em, NS,
      screenEl: q('.w10-screen'), desk: q('.w10-desk'), wallEl: q('.w10-wall'), iconsEl: q('.w10-icons'), layer: q('.w10-winlayer'),
      taskbarEl: q('.w10-taskbar'), overlay: q('.w10-overlay'), sessionEl: q('.w10-session'), dimEl: q('.w10-dim'), nightEl: q('.w10-night'),
      on: (t, f) => em.on(t, f), emit: (t, d) => em.emit(t, d),
      bootTime: Date.now(), clip: null, cpu: 3, curDesk: 0
    };
    sys.user = () => Object.assign({ name: F.USER, pic: null, pin: '', password: '' }, store.get('user', {}));
    sys.setUser = patch => { store.set('user', Object.assign(sys.user(), patch)); em.emit('user', sys.user()); };
    sys.theme = NS.mkTheme(sys);
    sys.ui = NS.createUI(sys);
    sys.bin = F.createBin(sys);
    sys.tbH = () => (sys.cfg().tbSmall ? 30 : 40);
    sys.bounds = () => ({ x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight - (sys.cfg().tbAutohide ? 0 : sys.tbH()) });
    /* 时间：时区 + 手动偏移 */
    sys.now = () => { const c = sys.cfg(); return new Date(Date.now() + (c.autoTime ? 0 : c.timeOffset || 0) + ((c.tz == null ? 480 : c.tz) + new Date().getTimezoneOffset()) * 60000); };

    /* ---------- 窗口管理器 ---------- */
    function frame(win) {
      const o = win.opts;
      if (o.chrome === 'none') return '<div class="w10-wb full" data-wm-body></div>';
      const uwp = o.chrome === 'uwp';
      return '<div class="w10-tb' + (uwp ? ' uwp' : '') + '" data-wm-drag>' +
        (uwp ? (o.back ? '<button class="w10-tback" data-wm-nodrag>' + NS.g('back', 14) + '</button>' : '') : '<span class="w10-ti" data-wm-icon>' + (o.dialog ? '' : (win.icon || '')) + '</span>') +
        '<span class="w10-tx" data-wm-nodrag></span><span class="w10-tt" data-wm-title>' + esc(win.title) + '</span><span class="w10-tsp"></span>' +
        '<div class="w10-caps" data-wm-nodrag>' + NS.capsHtml(o) + '</div></div><div class="w10-wb" data-wm-body></div>';
    }
    const wm = sys.wm = OSSim.WM.create({
      layer: sys.layer, bounds: sys.bounds, frame, snap: true, dblclick: 'max', zBase: 10,
      minimizeTarget: win => sys.taskbar ? sys.taskbar.rectFor(win) : null,
      anim: { open: true, close: true, min: true }
    });
    wm.on('state', win => {
      const b = win.el.querySelector('.w10-cap.max');
      if (b) { b.innerHTML = win.state === 'max' ? CAP.restore : CAP.max; b.setAttribute('data-tip', win.state === 'max' ? '向下还原' : '最大化'); }
    });
    wm.on('open', win => {
      win.data.desk = win.data.desk == null ? sys.curDesk : win.data.desk;
      win.el.classList.toggle('w10-offdesk', win.data.desk !== sys.curDesk);
      win.data.opened = Date.now();
      const tb = win.el.querySelector('.w10-tb');
      if (tb) tb.addEventListener('contextmenu', e => { if (e.target.closest('[data-wm-nodrag]')) return; e.preventDefault(); sys.sysMenu(win, sys.ui.local(e.clientX, e.clientY)); });
      const ti = win.el.querySelector('.w10-ti');
      if (ti) ti.addEventListener('click', e => { e.stopPropagation(); const r = sys.ui.rectOf(ti); sys.sysMenu(win, { x: r.x, y: r.y + r.h + 4 }); });
    });
    /* 窗口系统菜单（右键标题栏 / Alt+空格） */
    sys.sysMenu = function (win, pos) {
      const o = win.opts, st = win.state;
      sys.ui.menu([
        { label: '还原(R)', icon: CAP.restore, disabled: st !== 'max', action: () => win.unmaximize() },
        { label: '移动(M)', disabled: st === 'max', action: () => win.center() },
        { label: '大小(S)', disabled: st === 'max' || !o.resizable, action: () => { const b = sys.bounds(); win.setRect({ w: Math.min(b.w, win.rect.w + 120), h: Math.min(b.h, win.rect.h + 80) }); } },
        { label: '最小化(N)', icon: CAP.min, disabled: o.minimizable === false, action: () => win.minimize() },
        { label: '最大化(X)', icon: CAP.max, disabled: st === 'max' || o.maximizable === false, action: () => win.maximize() },
        '-',
        { label: '关闭(C)', icon: CAP.close, key: 'Alt+F4', bold: true, action: () => win.close() }
      ], pos, { dark: false, keyboard: true });
    };

    /* ---------- 应用 ---------- */
    sys.appDef = id => NS.apps[id] || (/^sa:/.test(id) && NS.storeAppDef ? NS.storeAppDef(sys, id) : null);
    NS.appIcon = id => { const d = sys.appDef(id); return d ? d.icon : null; };
    sys.appName = id => { const d = sys.appDef(id); return d ? d.name : id; };
    const usage = store.get('usage', {});
    sys.usage = () => usage;
    function makeApi(win, def, args) {
      const offs = [];
      win.on('close', () => offs.splice(0).forEach(f => { try { f(); } catch (e) {} }));
      return {
        win, sys, fs, ui: sys.ui, args: args || {}, def,
        setTitle: t => win.setTitle(t), close: () => win.close(),
        menubar: (spec, into) => sys.ui.menubar(into || win.body, spec, { dark: () => false }),
        msg: o => sys.ui.msgbox(Object.assign({ owner: win, title: def.name }, typeof o === 'string' ? { text: o } : o)),
        on: (t, f) => { offs.push(em.on(t, f)); },
        fsOn: f => { offs.push(fs.on('change', f)); },
        listen: (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); },
        interval: (fn, ms) => { const t = setInterval(fn, ms); offs.push(() => clearInterval(t)); return t; },
        timeout: (fn, ms) => { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
        cleanup: fn => offs.push(fn),
        open: (id, a) => sys.launch(id, a),
        titleExtra: () => win.el.querySelector('.w10-tx')
      };
    }
    sys.launch = function (id, args) {
      args = args || {};
      const def = sys.appDef(id);
      if (!def) { sys.ui.msgbox({ title: id, icon: 'error', text: 'Windows 找不到“' + id + '”。请确定文件名是否正确后，再试一次。' }); return null; }
      if (sys.start && sys.start.isOpen()) sys.start.close();
      if (!def.hidden) { usage[id] = (usage[id] || 0) + 1; store.set('usage', usage); }
      if (def.launch) return def.launch(sys, args);
      if (def.single) {
        const ex = wm.list().find(w => w.app === id);
        if (ex) { if (ex.data.desk !== sys.curDesk && sys.taskview) sys.taskview.switchTo(ex.data.desk); if (ex.state === 'min') ex.restore(); ex.focus(); if (def.reuse) def.reuse(ex, args); return ex; }
      }
      const title = typeof def.title === 'function' ? def.title(args) : (def.title || def.name);
      const win = wm.open({
        app: id, title, icon: NS.icon(def.icon, 16), w: def.w || 760, h: def.h || 500, minW: def.minW || 220, minH: def.minH || 140,
        x: args.x, y: args.y, resizable: def.resizable !== false, maximizable: def.maximizable !== false && def.resizable !== false,
        minimizable: def.minimizable !== false, center: !!def.center, state: args.max || def.max ? 'max' : undefined,
        cls: 'w10-app-' + id.replace(/[^\w-]/g, '_') + (def.dark ? ' w10-dark' : '') + (def.cls ? ' ' + def.cls : ''), chrome: def.chrome, back: def.back, dialog: def.dialog, noTask: def.noTask,
        render(body, w) { const api = makeApi(w, def, args); w.api = api; def.render(body, api); },
        onClose: def.onClose ? w => def.onClose(w) : undefined
      });
      if (sys.timeline && !def.hidden && !def.noTimeline) sys.timeline.add(id, title, args);
      return win;
    };
    /* 打开文件 / 文件夹 / 特殊位置 / 网址 */
    sys.open = function (path, o) {
      o = o || {};
      if (!path) return;
      if (/^::control/.test(path)) return sys.launch('control', {});
      if (/^::/.test(path)) return sys.launch('explorer', { path });
      if (/^ms-settings:/i.test(path)) return sys.launch('settings', { page: path.slice(12) });
      if (/^(https?:|www\.|edge:)/i.test(path)) return sys.launch('edge', { url: path });
      const st = fs.stat(path);
      if (!st) { sys.ui.msgbox({ title: F.dispName(path), icon: 'error', text: 'Windows 找不到“' + path + '”。请确定文件名是否正确后，再试一次。' }); return; }
      if (st.isDir) return sys.launch('explorer', { path: st.path, newWin: o.newWin });
      if (st.ext === 'exe') {
        const a = F.exeApp(fs, st.path);
        if (a && sys.appDef(a)) return sys.launch(a, {});
        return sys.ui.msgbox({ title: st.name, icon: 'error', inst: '此应用无法在你的电脑上运行', text: '若要找到适用于你的电脑的版本，请咨询软件发布者。' });
      }
      if (st.ext === 'lnk') {
        const l = F.lnkTarget(fs, st.path);
        if (!l || (l.target && !fs.exists(l.target))) return sys.ui.msgbox({ title: '快捷方式存在问题', icon: 'warn', text: '此快捷方式所指向的项目“' + (l && l.target || st.name) + '”已被更改或移动，因此该快捷方式将无法正常工作。' });
        if (l.app) return sys.launch(l.app, l.args || {});
        return sys.open(l.target);
      }
      if (st.ext === 'url') { const m = /URL=(.*)/i.exec(fs.read(st.path) || ''); return sys.launch('edge', { url: m ? m[1].trim() : 'edge://newtab' }); }
      const t = F.typeOf(st), c = sys.cfg();
      let app = o.app || t.app;
      if (!o.app && t.icon === 'file-img') app = c.defImg || 'photos';
      if (!o.app && (st.ext === 'html' || st.ext === 'htm' || st.ext === 'pdf' || st.ext === 'svg') && t.app === 'edge') app = 'edge';
      if (app && sys.appDef(app)) return sys.launch(app, { path: st.path });
      return sys.openWith(st.path);
    };
    sys.openWith = function (path) {
      const st = fs.stat(path); if (!st) return;
      const apps = [['notepad', '记事本'], ['photos', '照片'], ['paint', '画图'], ['edge', 'Microsoft Edge']];
      sys.ui.dialog({
        title: '', w: 400,
        render(body, win, done) {
          body.innerHTML = '<div class="w10-openwith"><div class="ow-t">你要如何打开这个文件?</div>' + apps.map((a, i) => '<div class="ow-i' + (i ? '' : ' sel') + '" data-a="' + a[0] + '">' + NS.icon(NS.apps[a[0]] ? NS.apps[a[0]].icon : 'file', 32) + '<span>' + a[1] + '</span></div>').join('') +
            '<label class="ow-c"><input type="checkbox"> 始终使用此应用打开 .' + esc(st.ext || '') + ' 文件</label><div class="ow-b"><button class="w10-btn accent">确定</button></div></div>';
          let sel = 'notepad';
          body.addEventListener('click', e => { const i = e.target.closest('.ow-i'); if (i) { body.querySelectorAll('.ow-i').forEach(x => x.classList.toggle('sel', x === i)); sel = i.getAttribute('data-a'); } });
          body.addEventListener('dblclick', e => { if (e.target.closest('.ow-i')) { done(sel); sys.launch(sel, { path }); } });
          body.querySelector('.w10-btn').onclick = () => { done(sel); sys.launch(sel, { path }); };
        }
      });
    };
    NS.mkFileOps(sys);

    /* ---------- 组装 ---------- */
    if (NS.vmMigrate) NS.vmMigrate(sys);
    if (NS.deskFill) await NS.deskFill(sys);
    sys.theme.apply();
    sys.notify = (o) => sys.action ? sys.action.notify(o) : null;
    sys.taskbar = NS.mkTaskbar(sys);
    sys.desktop = NS.mkDesktop(sys);
    sys.start = NS.mkStart(sys);
    if (NS.mkFlyouts) sys.flyouts = NS.mkFlyouts(sys);
    if (NS.mkAction) sys.action = NS.mkAction(sys);
    if (NS.mkTaskview) sys.taskview = NS.mkTaskview(sys);
    sys.session = NS.mkSession(sys);
    if (NS.mkAlarms) NS.mkAlarms(sys);
    sys.keys = NS.mkKeys(sys);

    ctx.on('resize', OSSim.u.debounce(() => { wm.relayout(); sys.desktop.layout(); sys.theme.apply({ wall: sys.cfg().wall }); em.emit('resize'); }, 120));
    ctx.cleanup(() => { wm.closeAll(true); sys.ui.closeMenus(); fs.flush(); });
    ctx.interval(() => { const n = wm.list().length; sys.cpu = Math.max(1, Math.min(100, Math.round(2 + n * 1.6 + Math.random() * 6 + (Math.random() < 0.08 ? Math.random() * 25 : 0)))); em.emit('tick', sys.cpu); }, 1000);
    window.addEventListener('message', e => { if (e.data && e.data.ossimHost && sys.session) sys.session.hostCmd(e.data.ossimHost); });

    sys.afterDesktop = () => {
      const c = sys.cfg();
      Object.keys(c.startup || {}).forEach(k => { if (c.startup[k] && sys.appDef(k)) sys.launch(k, {}); });
      if (ctx.openApp) { const a = ctx.openApp; ctx.openApp = null; setTimeout(() => sys.launch(a, {}), 60); }
    };
    if (ctx.fast) { sys.session.enterDesktop(true); sys.afterDesktop(); }
    else sys.session.boot();
    root.__w10sys = sys;
    return sys;
  };
})();
