/* ===========================================================
   macOS · 窗口与应用生命周期
   S.openApp(id, args)  S.openWindow(id, args)  S.quitApp(id)  S.hideApp(id)  S.activateApp(id)
   S.openFile(path)  S.reveal(path)  S.running(Map)  S.activeApp()  S.wm
   每个窗口的 api（应用 render 收到的第二个参数）见 makeApi
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;

  const LIGHT_SVG = {
    close: '<svg viewBox="0 0 12 12"><path d="M3.6 3.6l4.8 4.8M8.4 3.6 3.6 8.4" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>',
    min: '<svg viewBox="0 0 12 12"><path d="M2.8 6h6.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 12 12"><path d="M3.3 4.6v4.1h4.1ZM8.7 7.4V3.3H4.6Z" fill="currentColor"/></svg>',
    zoom: '<svg viewBox="0 0 12 12"><path d="M6 2.8v6.4M2.8 6h6.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>'
  };
  NS.LIGHT_SVG = LIGHT_SVG;
  const TB_H = { toolbar: 52, plain: 28, none: 28, tall: 52 };

  NS.mod.windows = function (S) {
    const ctx = S.ctx;
    const running = S.running = new Map();      // id → { id, def, wins:[], hidden }
    let activeId = 'finder';
    S.menubarH = 24;

    S.workArea = function () {
      const W = S.screenW(), H = S.screenH();
      const top = S.fullscreenWin ? 0 : S.menubarH;
      const d = S.dockReserve ? S.dockReserve() : { left: 0, right: 0, bottom: 0 };
      return { x: d.left, y: top, w: W - d.left - d.right, h: H - top - d.bottom };
    };

    function frame(win) {
      const def = win.opts.mxDef || {};
      const tb = def.titlebar || 'plain';
      return '<div class="mx-win-inner">' +
        '<div class="mx-body" data-wm-body></div>' +
        '<div class="mx-titlebar" data-wm-drag>' +
          '<div class="mx-lights">' +
            '<button class="mx-l mx-l-close" data-wm-close tabindex="-1">' + LIGHT_SVG.close + '</button>' +
            '<button class="mx-l mx-l-min" data-wm-min tabindex="-1"' + (win.opts.minimizable ? '' : ' disabled') + '>' + LIGHT_SVG.min + '</button>' +
            '<button class="mx-l mx-l-max" data-mx-zoom tabindex="-1"' + (win.opts.maximizable ? '' : ' disabled') + '>' + (def.noFullscreen ? LIGHT_SVG.zoom : LIGHT_SVG.full) + '</button>' +
          '</div>' +
          (tb === 'none' ? '' : '<div class="mx-title"><span class="mx-title-icon" data-wm-icon></span><span class="mx-title-text" data-wm-title>' + esc(win.title) + '</span></div>') +
          '<div class="mx-toolbar"></div>' +
        '</div>' +
      '</div>';
    }

    const wm = S.wm = OSSim.WM.create({
      layer: S.el.winlayer, bounds: () => S.workArea(), frame, snap: true, dblclick: 'max', zBase: 100, cascade: 22,
      anim: { open: true, close: true, min: false },
      minimizeTarget: () => null
    });

    /* ---------- 运行中的应用 ---------- */
    function rec(id) {
      let r = running.get(id);
      if (!r) {
        r = { id, def: NS.apps[id], wins: [], hidden: false, t: Date.now() };
        running.set(id, r);
        S.emit('running', id, true);
      }
      return r;
    }
    S.isRunning = id => running.has(id);
    S.activeApp = () => activeId;
    S.activeDef = () => NS.apps[activeId] || NS.apps.finder;
    S.setActiveApp = function (id) {
      if (!id) id = 'finder';
      if (id !== 'finder' && !running.has(id)) return;
      if (activeId === id) return;
      activeId = id;
      S.el.stage.dataset.activeApp = id;
      S.emit('active', id);
    };
    S.appWindows = id => wm.findAll(id).filter(w => !w.opts.mxPanel);
    S.allAppWindows = id => wm.findAll(id);

    wm.on('focus', win => {
      if (win) {
        if (running.get(win.app) && running.get(win.app).hidden) unhide(win.app);
        S.setActiveApp(win.app);
      }
      S.emit('focus', win);
    });
    wm.on('open', win => { const r = rec(win.app); r.wins.push(win); S.emit('windows'); });
    wm.on('close', win => {
      const r = running.get(win.app);
      if (r) {
        r.wins = r.wins.filter(w => w !== win);
        const def = NS.apps[win.app];
        if (!r.wins.length && def && def.quitOnClose && !r.quitting) finishQuit(win.app);
      }
      if (win.api) win.api._dispose();
      S.emit('windows');
    });
    wm.on('state', win => S.emit('windows', win));
    wm.on('title', () => S.emit('windows'));

    /* ---------- 打开 ---------- */
    S.openApp = function (id, args) {
      if (id === 'launchpad') { S.toggleLaunchpad && S.toggleLaunchpad(); return; }
      if (id === 'trash') { S.openWindow('finder', { path: S.trashDir }); return; }
      const def = NS.apps[id];
      if (!def || def.hiddenApp) { S.unknownApp && S.unknownApp(id); return; }
      if (def.launch) { const lr = def.launch(args || {}, S); if (lr === 'none') return; if (lr === true) { rec(id); S.setActiveApp(id); return; } }
      const r = running.get(id);
      const wins = r ? S.appWindows(id) : [];
      if (wins.length && (!args || def.single)) {
        if (r.hidden) unhide(id);
        const vis = wins.filter(w => w.state !== 'min');
        if (vis.length) { vis.sort((a, b) => +a.el.style.zIndex - +b.el.style.zIndex).forEach(w => w.focus()); S.refocus(vis[vis.length - 1]); }
        else wins[wins.length - 1].restore();
        if (args && def.single && wins[0].api && wins[0].api._onArgs) wins[0].api._onArgs(args);
        S.setActiveApp(id);
        return wins[0];
      }
      if (r && !wins.length && def.background && !args) { S.setActiveApp(id); if (def.reopen) return def.reopen(S); }
      const first = !r;
      rec(id);
      S.setActiveApp(id);
      if (first && !ctx.fast && S.bounceDock && !def.noBounce) {
        S.bounceDock(id);
        ctx.timeout(() => S.openWindow(id, args), 420);
        return null;
      }
      return S.openWindow(id, args);
    };

    S.openWindow = function (id, args, extra) {
      const def = extra && extra.def ? Object.assign({}, NS.apps[id], extra.def) : NS.apps[id];
      if (!def) return null;
      rec(id);
      extra = extra || {};
      const tb = def.titlebar || 'plain';
      const cls = 'mx-win mx-tb-' + tb + (def.sidebar ? ' mx-has-sb' : '') + (def.cls ? ' ' + def.cls : '') + (def.vibrant ? ' mx-vibrant' : '');
      const W = S.workArea();
      let w = extra.w || def.w || 760, hh = extra.h || def.h || 480;
      if (typeof w === 'function') w = w(W); if (typeof hh === 'function') hh = hh(W);
      w = Math.min(w, W.w - 20); hh = Math.min(hh, W.h - 16);
      const win = wm.open({
        app: id, title: extra.title || def.title || def.name, w, h: hh, minW: def.minW || 300, minH: def.minH || 160,
        x: extra.x, y: extra.y, center: def.center || extra.center,
        resizable: def.resizable !== false, maximizable: def.maximizable !== false, minimizable: def.minimizable !== false,
        cls, single: !!def.single, owner: extra.owner || null, modal: !!extra.modal, mxDef: def, mxPanel: !!extra.panel,
        data: { args: args || {} },
        render(body, win) {
          win.el.style.setProperty('--mx-tb-h', (def.tbH || TB_H[tb] || 28) + 'px');
          if (def.sidebar) win.el.style.setProperty('--mx-sb-w', def.sidebar + 'px');
          const api = win.api = makeApi(win, def, args || {});
          (extra.render || def.render)(body, api);
        },
        onClose(win) { return win.api && win.api._closeGuard ? win.api._closeGuard() : undefined; }
      });
      bindFrame(win);
      return win;
    };

    function bindFrame(win) {
      const zoom = win.el.querySelector('[data-mx-zoom]');
      if (zoom) zoom.addEventListener('click', e => {
        e.stopPropagation();
        const def = win.opts.mxDef || {};
        if (e.altKey || def.noFullscreen) win.toggleMax();
        else S.toggleFullscreen(win);
      });
      // 全屏时不允许拖动
      win.el.addEventListener('pointerdown', e => { if (win.fullscreen && e.target.closest('[data-wm-drag]') && !e.target.closest('button')) e.stopPropagation(); }, true);
      // 标题栏右键：文稿路径菜单（有文稿时）
      const title = win.el.querySelector('.mx-title');
      if (title) title.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (!win.docPath) return;
        const parts = S.fs.split(win.docPath);
        const items = [];
        for (let i = parts.length; i >= 0; i--) {
          const p = '/' + parts.slice(0, i).join('/');
          const st = S.fs.stat(p) || { isDir: true, name: '' };
          items.push({ label: NS.displayName(p, st.name), icon: NS.iconSvg(NS.fileIcon(st, p), { size: 16 }), action: () => i === parts.length ? null : S.openWindow('finder', { path: p }) });
        }
        S.menu(items, { anchor: title, side: 'bottom', align: 'center' });
      });
    }

    /* ---------- 窗口 api ---------- */
    function makeApi(win, def, args) {
      const cleanups = [];
      const api = {
        win, def, id: def.id, args, body: win.body, el: win.el,
        toolbar: win.el.querySelector('.mx-toolbar'), titlebar: win.el.querySelector('.mx-titlebar'),
        fs: S.fs, store: S.appStore(def.id), shell: S, A: S.A, ui: NS.ui, NS,
        setTitle: t => win.setTitle(t),
        setDocument(path) {
          win.docPath = path || null;
          if (path) {
            const st = S.fs.stat(path);
            win.setTitle(S.fs.basename(path));
            const ic = win.el.querySelector('.mx-title-icon');
            if (ic) ic.innerHTML = NS.iconSvg(NS.fileIcon(st, path), { size: 16 });
          }
          S.emit('windows');
        },
        setEdited(b) { win.edited = !!b; win.el.classList.toggle('mx-edited', !!b); },
        close: () => win.close(),
        closeNow: () => win.close(true),
        focus: () => win.focus(),
        isActive: () => win.isActive,
        on: (t, f) => win.on(t, f),
        onClose(fn) { api._closeGuard = fn; },
        onArgs(fn) { api._onArgs = fn; },
        cleanup(fn) { cleanups.push(fn); },
        listen(target, type, fn, o) { target.addEventListener(type, fn, o); cleanups.push(() => target.removeEventListener(type, fn, o)); },
        interval(fn, ms) { const t = setInterval(fn, ms); cleanups.push(() => clearInterval(t)); return t; },
        timeout(fn, ms) { const t = setTimeout(fn, ms); cleanups.push(() => clearTimeout(t)); return t; },
        sub(type, fn) { const off = S.on(type, fn); cleanups.push(off); return off; },
        alert: o => NS.ui.alert(Object.assign({ attachTo: win.el.querySelector('.mx-win-inner'), icon: S.icon(def.icon, 64) }, o)),
        sheet: (content, o) => NS.ui.sheet(win.el, content, o),
        menu: (items, pos, o) => S.menu(items, pos, o),
        notify: o => S.notify && S.notify(Object.assign({ app: def.id }, o)),
        openApp: (id, a) => S.openApp(id, a),
        openFile: p => S.openFile(p),
        reveal: p => S.reveal(p),
        newWindow: a => S.openWindow(def.id, a),
        icon: (id, size) => NS.ui.icon(id, size),
        sym: (n, o) => NS.sym(n, o),
        refreshMenus: () => S.emit('menus'),
        quit: () => S.quitApp(def.id),
        _dispose() { cleanups.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
      };
      return api;
    }

    /* ---------- 隐藏 / 退出 ---------- */
    function unhide(id) {
      const r = running.get(id); if (!r) return;
      r.hidden = false;
      S.allAppWindows(id).forEach(w => w.el.classList.remove('mx-app-hidden'));
      S.emit('windows');
    }
    S.unhideApp = unhide;
    S.hideApp = function (id) {
      id = id || activeId;
      const r = running.get(id); if (!r || id === 'finder' && !S.appWindows('finder').length) return;
      r.hidden = true;
      S.allAppWindows(id).forEach(w => { w.el.classList.add('mx-app-hidden'); if (w.isActive) w.el.classList.remove('wm-active'); });
      focusNextApp(id);
      S.emit('windows');
    };
    S.hideOthers = function () {
      running.forEach((r, id) => { if (id !== activeId) { r.hidden = true; S.allAppWindows(id).forEach(w => w.el.classList.add('mx-app-hidden')); } });
      S.emit('windows');
    };
    S.showAll = function () { running.forEach((r, id) => unhide(id)); };
    function focusNextApp(except) {
      const top = wm.list().filter(w => w.app !== except && w.state !== 'min' && !w.el.classList.contains('mx-app-hidden'))
        .sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0];
      if (top) top.focus();
      else { const a = wm.active(); if (a) a.el.classList.remove('wm-active'); S.setActiveApp('finder'); }
    }
    S.focusNextApp = focusNextApp;

    S.quitApp = function (id, force) {
      id = id || activeId;
      const def = NS.apps[id];
      if (!def || id === 'finder') return false;
      const r = running.get(id); if (!r) return true;
      r.quitting = true;
      if (def.onQuit && !force && def.onQuit(S) === false) { r.quitting = false; return false; }
      const wins = S.allAppWindows(id);
      for (const w of wins) { w.close(!!force); if (wm.list().includes(w)) { r.quitting = false; return false; } }
      finishQuit(id);
      return true;
    };
    function finishQuit(id) {
      running.delete(id);
      S.emit('running', id, false);
      if (activeId === id) focusNextApp(id);
      S.emit('windows');
    }

    /* ---------- 文件 ---------- */
    S.openFile = function (path, withApp) {
      const st = S.fs.stat(path);
      if (!st) return false;
      const alias = !withApp && S.aliasOf ? S.aliasOf(st) : null;
      if (alias != null) {   // 替身：打开原身；原身不在了就提示
        if (S.fs.exists(alias)) return S.openFile(alias);
        S.alert({ icon: S.icon(NS.fileIcon(st, path), 64), title: '无法打开替身“' + st.name + '”，因为找不到原身。', buttons: ['好'] });
        return true;
      }
      if (st.isDir && /\.app$/.test(st.name)) {
        const id = NS.bundleApp(st.name);
        if (id) S.openApp(id); else S.unknownApp && S.unknownApp(st.name.replace(/\.app$/, ''));
        return true;
      }
      const app = withApp || NS.openWith(st);
      if (app === 'finder') { S.openWindow('finder', { path }); S.setActiveApp('finder'); return true; }
      if (!NS.apps[app]) return false;
      const def = NS.apps[app];
      if (def.openFile) { rec(app); S.setActiveApp(app); def.openFile(path, S); return true; }
      S.openWindow(app, { path });
      S.setActiveApp(app);
      S.addRecent && S.addRecent(path);
      return true;
    };
    S.reveal = function (path) {
      const dir = S.fs.dirname(path);
      S.openWindow('finder', { path: dir, select: S.fs.basename(path) });
      S.setActiveApp('finder');
    };

    /* ---------- 桌面获得焦点时让窗口失焦（WM 里 active 不变，只去掉样式） ---------- */
    S.blurWindows = function () {
      if (wm.blurAll) { wm.blurAll(); return; }
      const w = wm.active();
      if (w) { w.el.classList.remove('wm-active'); S.blurred = w; w.emit('blur'); }
    };
    S.refocus = function (w) {
      if (!w) return;
      if (S.blurred === w || (wm.active() === w && !w.el.classList.contains('wm-active'))) {
        w.el.classList.add('wm-active'); S.blurred = null; S.setActiveApp(w.app); w.emit('focus'); S.emit('focus', w);
      }
    };
    S.el.winlayer.addEventListener('pointerdown', e => {
      const el = e.target.closest('.wm-win'); if (!el) return;
      const w = wm.byId(el.dataset.wid);
      setTimeout(() => S.refocus(w), 0);
    }, true);

    /* ---------- 菜单栏动作：关闭/最小化/缩放 ---------- */
    S.activeWindow = () => { const w = wm.active(); return w && w.app === activeId && w.el.classList.contains('wm-active') ? w : null; };
    S.closeActive = () => { const w = S.activeWindow(); if (w) w.close(); };
    S.minimizeActive = () => { const w = S.activeWindow(); if (w && w.opts.minimizable) w.minimize(); };
    S.zoomActive = () => { const w = S.activeWindow(); if (w && w.opts.maximizable) w.toggleMax(); };
    S.cycleWindows = function () {
      const ws = S.appWindows(activeId).filter(w => w.state !== 'min');
      if (ws.length < 2) return;
      ws.sort((a, b) => +a.el.style.zIndex - +b.el.style.zIndex)[0].focus();
    };
    S.bringAllToFront = () => S.appWindows(activeId).filter(w => w.state !== 'min').forEach(w => w.focus());

    S.on('resize', () => {
      wm.relayout();
      if (S.fullscreenWin) S.fullscreenWin.setRect({ x: 0, y: 0, w: S.screenW(), h: S.screenH() });
    });
  };
})();
