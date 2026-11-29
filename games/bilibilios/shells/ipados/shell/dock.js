/* ===========================================================
   iPadOS · shell/dock.js —— 程序坞：固定 App | 分隔线 | 最近使用的 3 个 App + App 资源库
   主屏幕上常驻；在 App 里隐藏，从底部边缘短距离上滑呼出（再继续上滑回主屏幕）
   sys.dock = { el, pinned, has(id), iconEl(id), render(), show(), hide(), reveal(p), visible, add(id, i), remove(id) }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const DEF = ['messages', 'safari', 'music', 'mail', 'calendar', 'photos', 'notes'];

  NS.dock = function (sys) {
    const { settings, store } = sys;
    const el = sys.layer('dock', 'pd-dock', '<div class="dk-bar"><div class="dk-bg"></div><div class="dk-items"></div></div>');
    const bar = U.q('.dk-bar', el), items = U.q('.dk-items', el);
    let pinned = (store.get('dock', null) || DEF.slice()).filter(id => NS.app(id));
    let visible = true, inApp = false, revealP = 1;
    const save = () => store.set('dock', pinned);

    /* 一次性迁移（主屏幕已经建好，这里一起处理程序坞）：老存档里"虚拟机"（emulator）不在第一页也不在程序坞 →
       放到第一页最后；第一页满了就放进程序坞。标记 'vmHome' 只补一次，用户之后移走/移除就不再补。 */
    if (!store.get('vmHome', 0)) {
      store.set('vmHome', 1);
      const H = sys.home, VM = 'emulator';
      if (H && NS.app(VM) && pinned.indexOf(VM) < 0 && H.pageOfApp(VM) !== 1) {
        const d = H.data;
        d.pages.forEach(p => { const i = p.findIndex(it => it.t === 'a' && it.id === VM); if (i >= 0) p.splice(i, 1); });
        H.trimPages();
        if (H.pack(d.pages[0].concat([{ t: 'a', id: VM }])).ok) d.pages[0].push({ t: 'a', id: VM });
        else { pinned.push(VM); save(); }
        H.save(); H.render();
      }
    }
    /* 一次性迁移：第一页补齐常用 App（Safari、照片、相机、文件、Pages、Numbers、Keynote、App Store、设置、虚拟机）。
       不在第一页也不在程序坞的 → 挪到第一页；放不下时把第一页靠后的其它 App 顺延到第二页开头（不丢图标）。
       标记 'homeFill' 只补一次：用户之后移走/移除就不再补。 */
    if (!store.get('homeFill', 0)) {
      store.set('homeFill', 1);
      const H = sys.home, REQ = ['safari', 'photos', 'camera', 'files', 'pages', 'numbers', 'keynote', 'appstore', 'settings', 'emulator'];
      if (H) {
        const d = H.data, isApp = (it, id) => it.t === 'a' && (id == null || it.id === id);
        if (!d.pages.length) d.pages.push([]);
        const p0 = d.pages[0];
        const miss = REQ.filter(id => NS.app(id) && pinned.indexOf(id) < 0 && !p0.some(it => isApp(it, id)));
        if (miss.length) {
          d.pages.forEach((p, i) => { if (i) miss.forEach(id => { const k = p.findIndex(it => isApp(it, id)); if (k >= 0) p.splice(k, 1); }); });
          miss.forEach(id => p0.push({ t: 'a', id }));
          const moved = [];
          for (let guard = 0; guard < 60; guard++) {
            const r = H.pack(p0);
            if (r.ok) break;
            const over = p0.filter((it, i) => !r.pos[i]);
            let vi = -1;
            if (over.some(it => isApp(it) && REQ.indexOf(it.id) >= 0)) for (let i = p0.length - 1; i >= 0; i--) if (r.pos[i] && isApp(p0[i]) && REQ.indexOf(p0[i].id) < 0) { vi = i; break; }
            if (vi < 0) { over.forEach(it => { p0.splice(p0.indexOf(it), 1); moved.push(it); }); break; }
            moved.unshift(p0.splice(vi, 1)[0]);
          }
          if (moved.length) { if (!d.pages[1]) d.pages.push([]); d.pages[1] = moved.concat(d.pages[1]); }
          H.trimPages(); H.save(); H.render();
        }
      }
    }

    function recents() {
      if (!settings.dockRecents) return [];
      const order = sys.scenes ? sys.scenes.recentApps() : [];
      return order.filter(id => pinned.indexOf(id) < 0 && NS.app(id)).slice(0, 3);
    }
    function size(n) {
      const m = sys.metrics;
      const avail = m.w - 48;
      return Math.max(40, Math.min(m.dockIcon, Math.floor((avail - 24) / n - 16)));
    }
    function itemHTML(id, s, cls) {
      const def = NS.app(id);
      const badge = sys.badges && sys.badges[id];
      return '<div class="dk-app hm-app' + (cls ? ' ' + cls : '') + '" data-id="' + id + '" style="width:' + s + 'px;height:' + s + 'px">' + NS.iconHTML(def.icon || def.id, s) +
        '<i class="hm-del">' + NS.sf('minus', { size: 13, weight: 3 }) + '</i>' + (badge ? '<i class="hm-badge">' + badge + '</i>' : '') + '</div>';
    }
    /* App 资源库：和其它图标一样大的 2×2 小图标格子，没有底板（尺寸全部按像素算，百分比 padding 会按父元素宽度放大） */
    function libIcon(s) {
      const ids = ['settings', 'photos', 'notes', 'safari'];
      const gap = Math.max(3, Math.round(s * 0.08)), mini = Math.floor((s - gap) / 2);
      return '<div class="dk-lib" style="width:' + s + 'px;height:' + s + 'px" title="App 资源库"><div class="dk-lib-in" style="gap:' + gap + 'px">' + ids.map(id => NS.iconHTML(id, mini)).join('') + '</div></div>';
    }
    function render() {
      const rec = recents();
      const n = pinned.length + rec.length + 1;
      const s = size(n);
      el.style.setProperty('--dk', s + 'px');
      items.innerHTML = pinned.map(id => itemHTML(id, s)).join('') + '<i class="dk-sep"></i>' +
        rec.map(id => itemHTML(id, s, 'dk-recent')).join('') + libIcon(s);
    }
    render();
    sys.on('apps-changed', () => { if (!(sys.homeEditing && sys.homeEditing())) render(); });
    sys.on('settings', ch => { if ('dockRecents' in ch) render(); });
    sys.on('resize', render);
    sys.on('badges', render);

    U.on(items, 'click', '.dk-app', (e, a) => {
      if (sys.homeEditing && sys.homeEditing()) return;
      sys.openApp(a.getAttribute('data-id'), { fromEl: U.q('.pd-icon', a) });
    });
    U.on(items, 'click', '.dk-lib', () => {
      if (sys.homeEditing && sys.homeEditing()) return;
      const go = () => sys.home.goPage(sys.home.pages + 1);
      if (sys.state.mode === 'app') sys.goHome().then(go); else go();
    });

    function place() {
      const off = inApp ? (1 - revealP) : 0;
      bar.style.transform = 'translate3d(-50%,' + (off * (sys.metrics.dockH + 30)) + 'px,0)';
      el.classList.toggle('dk-gone', inApp && revealP < 0.01);
    }
    sys.dock = {
      el, bar,
      get pinned() { return pinned; },
      get visible() { return !inApp || revealP > 0.5; },
      has: id => pinned.indexOf(id) >= 0,
      iconEl(id) { const a = U.q('.dk-app[data-id="' + id + '"] .pd-icon', items); return a; },
      render,
      /* 在 App 里：p 0 隐藏 → 1 完全显示 */
      setInApp(b) { inApp = !!b; revealP = b ? 0 : 1; el.classList.toggle('dk-inapp', inApp); place(); },
      peek(p) { revealP = U.clamp(p, 0, 1.15); place(); },
      show() { const f = revealP; NS.spring({ from: f, to: 1, response: 0.35, damping: 0.9, onUpdate: v => { revealP = v; place(); } }); },
      hide() { if (!inApp) return; const f = revealP; NS.spring({ from: f, to: 0, response: 0.32, damping: 1, onUpdate: v => { revealP = v; place(); } }); },
      get shown() { return inApp && revealP > 0.5; },
      reveal(p) { el.style.opacity = String(U.clamp(p * 1.3, 0, 1)); },
      add(id, i) { if (pinned.indexOf(id) >= 0) return; if (i == null || i > pinned.length) i = pinned.length; pinned.splice(i, 0, id); save(); render(); },
      remove(id) { pinned = pinned.filter(x => x !== id); save(); render(); },
      setPinned(list) { pinned = list.slice(); save(); render(); },
      max() { return sys.metrics.portrait ? 9 : 13; }
    };
    place();
  };
})();
