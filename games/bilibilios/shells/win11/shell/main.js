/* ===========================================================
   Win11 · 外壳主体：mount() 建立 sys 对象，组装桌面/任务栏/开始菜单/会话
   sys：{ ctx, root, fs, store, ui, dlg, wm, bin, launch, open, prefs(), setPref(), notify(), ... }（全部在 mount 闭包里）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  NS.defIcon = (d, s) => (d && d.iconHtml ? d.iconHtml(s) : NS.icon(d && d.icon, s));

  NS.mount = async function (root, ctx) {
    const F = NS.files;
    const em = new OSSim.Emitter();
    root.innerHTML = '<div class="w11-screen"><div class="w11-wall"></div><div class="w11-desk"></div><div class="w11-winlayer"></div>' +
      '<div class="w11-taskbar"></div><div class="w11-overlay"></div></div><div class="w11-fx"></div><div class="w11-session"></div>';
    const q = s => root.querySelector(s);
    const fs = await OSSim.VFS.open({ ns: 'win11', style: 'win', home: F.HOME, seed: () => NS.buildSeed() });
    const sys = {
      ctx, root, fs, store: ctx.store, em, F,
      screenEl: q('.w11-screen'), wallEl: q('.w11-wall'), deskEl: q('.w11-desk'), layer: q('.w11-winlayer'), taskbarEl: q('.w11-taskbar'),
      overlay: q('.w11-overlay'), fxEl: q('.w11-fx'), sessionEl: q('.w11-session'),
      on: (t, f) => em.on(t, f), emit: (t, d) => em.emit(t, d),
      barH: () => (sys.taskbarEl.offsetHeight || 48), bootTime: Date.now(), clip: null, cpu: 4, loggedIn: false,
      pcName: () => ctx.store.get('pcname', 'BILIBILIOS-PC'), userName: () => F.USER
    };
    sys.taskbarEl.classList.add('w11-sys');
    NS.mkTheme(sys);
    sys.ui = NS.createUI(sys);
    sys.dlg = NS.createDialogs(sys);
    sys.msgbox = o => sys.dlg.msgbox(o);
    sys.bin = F.createBin(sys);

    /* ---------- 窗口管理器 ---------- */
    function frame(win) {
      const o = win.opts, g = n => NS.gl(n, 10);
      let caps;
      if (o.dialog || (o.minimizable === false && o.maximizable === false)) caps = '<button class="w11-cap close" data-wm-close data-tip="关闭">' + g('close') + '</button>';
      else caps = (o.minimizable === false ? '' : '<button class="w11-cap min" data-wm-min data-tip="最小化">' + g('min') + '</button>') +
        (o.maximizable === false ? '<button class="w11-cap off" disabled>' + g('max') + '</button>' : '<button class="w11-cap max" data-wm-max>' + '<span class="g-max">' + g('max') + '</span><span class="g-res">' + g('restore') + '</span></button>') +
        '<button class="w11-cap close" data-wm-close data-tip="关闭">' + g('close') + '</button>';
      return '<div class="w11-tb" data-wm-drag><span class="w11-ti" data-wm-icon>' + (o.dialog ? '' : (win.icon || '')) + '</span><span class="w11-tt" data-wm-title>' + esc(win.title) + '</span></div>' +
        '<div class="w11-caps" data-wm-nodrag>' + caps + '</div><div class="w11-wbody" data-wm-body></div>';
    }
    const wm = sys.wm = OSSim.WM.create({
      layer: sys.layer, bounds: () => ({ x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight - sys.barH() }), frame, snap: true, zBase: 10,
      minimizeTarget: win => sys.taskbar ? sys.taskbar.rectFor(win) : null, anim: { open: true, close: true, min: true }
    });
    wm.on('state', win => { const b = win.el.querySelector('.w11-cap.max'); if (b) b.setAttribute('data-tip', win.state === 'max' ? '还原' : '最大化'); });

    /* ---------- 应用启动 ---------- */
    const recent = sys.store.get('recent', []);
    sys.recentApps = () => recent.filter(id => NS.apps[id] && NS.apps[id].start !== false).slice(0, 8);
    function pushRecent(id) { const d = NS.apps[id]; if (!d || d.start === false) return; const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); recent.length = Math.min(recent.length, 12); sys.store.set('recent', recent); }
    sys.recentFiles = () => sys.store.get('recentFiles', []).filter(p => fs.exists(p));
    sys.addRecentFile = p => { const a = sys.store.get('recentFiles', []).filter(x => x !== p); a.unshift(p); sys.store.set('recentFiles', a.slice(0, 12)); };

    function makeApi(win, def, args) {
      const offs = [];
      win.on('close', () => offs.forEach(f => { try { f(); } catch (e) {} }));
      const own = o => Object.assign({ owner: win }, typeof o === 'string' ? { text: o } : o);
      return {
        sys, win, args, fs, ui: sys.ui, dlg: sys.dlg, def, id: def.id,
        store: OSSim.store.ns('win11:app:' + def.id),
        msgbox: o => sys.dlg.msgbox(own(o)), prompt: o => sys.dlg.prompt(own(o)), fileDialog: o => sys.dlg.fileDialog(own(o)),
        setTitle: t => win.setTitle(t), setIcon: i => win.setIcon(i), close: () => win.close(true), open: sys.open, launch: sys.launch,
        onClose: f => offs.push(f), sub: (t, f) => { const off = em.on(t, f); offs.push(off); return off; },
        icon: (id, s) => NS.icon(id, s), gl: (n, s) => NS.gl(n, s)
      };
    }
    sys.launch = function (id, args) {
      args = args || {};
      let def = NS.apps[id];
      if (!def && /^sa-/.test(id)) def = NS.storeDef(sys, id.slice(3));
      if (!def) { sys.msgbox({ title: id, icon: 'error', text: 'Windows 找不到“' + id + '”。请确定文件名是否正确后，再试一次。' }); return null; }
      if (!sys.loggedIn && !args.force) return null;
      pushRecent(id);
      if (def.launch) return def.launch(sys, args);
      if (def.single) {
        const ex = wm.find(id);
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); if (def.reuse) def.reuse(ex, args); return ex; }
      }
      const title = typeof def.title === 'function' ? def.title(args) : (def.title || def.name);
      const win = wm.open({
        app: id, title, icon: NS.defIcon(def, 16), w: def.w || 760, h: def.h || 500, minW: def.minW || 320, minH: def.minH || 200,
        x: args.x, y: args.y, resizable: def.resizable !== false, maximizable: def.maximizable !== false && def.resizable !== false,
        minimizable: def.minimizable !== false, center: !!def.center, state: args.max || def.max ? 'max' : undefined,
        cls: 'w11-win w11-app-' + id + (def.ctb ? ' w11-ctb' : '') + (def.cls ? ' ' + def.cls : ''), noTask: def.noTask,
        render(body, w) {
          w.api = makeApi(w, def, args);
          def.render(body, w.api);
        }
      });
      return win;
    };
    sys.apps = () => Object.keys(NS.apps).map(id => NS.apps[id]);

    /* ---------- 打开文件 / 路径 / 网址 ---------- */
    sys.open = function (path, o) {
      o = o || {};
      if (!path) return null;
      if (/^(https?:|www\.)/i.test(path)) return sys.launch('edge', { url: path });
      if (/^::/.test(path)) return sys.launch(path === '::control' ? 'settings' : 'explorer', { path });
      const st = fs.stat(path);
      if (!st) { sys.msgbox({ title: '文件资源管理器', icon: 'error', text: '“' + path + '”不存在。' }); return null; }
      if (st.isDir) return sys.launch('explorer', { path: st.path, newWin: o.newWin });
      if (st.ext === 'exe') { const a = F.exeApp(fs, st.path); if (a && NS.apps[a]) return sys.launch(a, {}); return sys.msgbox({ title: st.name, icon: 'error', text: '此应用无法在你的电脑上运行。' }); }
      if (st.ext === 'lnk') {
        const l = F.lnkTarget(fs, st.path); if (!l) return null;
        if (l.app) return sys.launch(l.app, l.args || {});
        if (l.target) return sys.open(l.target, o);
        return null;
      }
      if (st.ext === 'url') { const m = /URL=(.+)/i.exec(fs.read(st.path)); return sys.launch('edge', { url: m ? m[1].trim() : 'about:blank' }); }
      const ty = F.TYPES[st.ext], app = o.app || (ty && ty[2]);
      if (app && NS.apps[app]) { sys.addRecentFile(st.path); return sys.launch(app, { path: st.path }); }
      return sys.msgbox({ title: st.name, icon: 'question', text: 'Windows 无法打开此文件。\n要用记事本打开吗？', buttons: ['用记事本打开', '取消'] })
        .then(r => { if (r === '用记事本打开') sys.launch('notepad', { path: st.path }); });
    };

    /* ---------- 电源 ---------- */
    sys.power = function (kind) { sys.session.power(kind); };

    NS.mkFileOps(sys);
    if (NS.vmMigrate) NS.vmMigrate(sys);
    if (NS.deskFill) await NS.deskFill(sys);
    sys.taskbar = NS.mkTaskbar(sys);
    sys.flyouts = NS.mkFlyouts(sys);
    sys.start = NS.mkStart(sys);
    sys.desktop = NS.mkDesktop(sys);
    sys.session = NS.mkSession(sys);
    NS.mkSnap && NS.mkSnap(sys);
    NS.mkAlarms && NS.mkAlarms(sys);
    sys.keys = NS.mkKeys(sys);
    NS.mkRangeFill(sys);

    ctx.on('resize', OSSim.u.debounce(() => { wm.relayout(); sys.desktop.layout(); em.emit('resize'); }, 120));
    ctx.cleanup(() => { wm.closeAll(true); sys.ui.closeMenus(); fs.flush(); });
    ctx.interval(() => { const n = wm.list().length; sys.cpu = Math.max(1, Math.min(100, Math.round(2 + n * 1.5 + Math.random() * 6 + (Math.random() < 0.08 ? Math.random() * 30 : 0)))); em.emit('tick', sys.cpu); }, 1000);

    sys.afterDesktop = () => { if (ctx.openApp) { const a = ctx.openApp; ctx.openApp = null; setTimeout(() => sys.launch(a, {}), 80); } };
    if (ctx.fast) { sys.session.enterDesktop(true); sys.afterDesktop(); } else sys.session.boot();
    root.__w11sys = sys;
    return sys;
  };
})();
