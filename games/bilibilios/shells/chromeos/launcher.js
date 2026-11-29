/* ===========================================================
   ChromeOS · launcher.js —— 启动器气泡：搜索（应用/文件/设置/网页）、最近使用、所有应用、右键菜单、拖动排序
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.launcher = { init(S) {
    const el = h('<div class="cr-bubble cr-launcher"><div class="ln-search">' + ic('search') + '<input placeholder="搜索你的设备、应用、设置和网页…" spellcheck="false"></div><div class="ln-body"></div></div>');
    S.layer.appendChild(el);
    const inp = q('input', el), body = q('.ln-body', el);
    let sel = 0, results = [];
    S.registerBubble('launcher', {
      el, anchor: () => q('.sh-launch', S.shelfEl),
      open() { inp.value = ''; render(); el.classList.add('on'); setTimeout(() => inp.focus(), 40); },
      close() { el.classList.remove('on'); inp.blur(); }
    });

    function ordered() {
      const all = S.allApps(), saved = S.set.launcherOrder || [];
      const base = NS.LAUNCHER.concat(all.filter(x => NS.LAUNCHER.indexOf(x) < 0));
      const list = saved.filter(x => all.indexOf(x) >= 0).concat(base.filter(x => saved.indexOf(x) < 0 && all.indexOf(x) >= 0));
      return list.filter((x, i) => list.indexOf(x) === i);
    }
    const tile = id => '<button class="ln-app" data-app="' + esc(id) + '" draggable="false"><img src="' + S.iconUrl(id) + '" alt=""><span>' + esc(S.appName(id)) + '</span></button>';
    function home() {
      const rec = S.set.recentApps.filter(id => S.appDef(id)).slice(0, 5);
      const files = S.recentFiles().slice(0, 4);
      return (rec.length ? '<div class="ln-sec">最近使用的应用</div><div class="ln-grid">' + rec.map(tile).join('') + '</div>' : '') +
        (files.length ? '<div class="ln-sec">最近的文件</div>' + files.map(p => { const st = S.fs.stat(p); return '<div class="ln-row" data-file="' + esc(p) + '">' + ic(NS.ui.fileIcon(st), 'fc-' + NS.ui.fileColor(st)) + '<span>' + esc(st.name) + '</span><span class="sub">' + esc(NS.ui.fmtTime(st.mtime)) + '</span></div>'; }).join('') : '') +
        '<div class="ln-sec">所有应用</div><div class="ln-grid">' + ordered().map(tile).join('') + '</div>';
    }
    function search(t) {
      t = t.trim().toLowerCase(); results = [];
      S.allApps().forEach(id => {
        const d = S.appDef(id); const hay = [d.name].concat(d.keywords || []).join(' ').toLowerCase();
        if (hay.indexOf(t) >= 0) results.push({ k: 'app', id, icon: S.iconUrl(id), n: d.name, sub: '应用', go: () => S.launch(id) });
      });
      (NS.settingsPages || []).forEach(p => {
        if ((p.name + ' ' + (p.keywords || '')).toLowerCase().indexOf(t) >= 0) results.push({ k: 'set', i: p.icon || 'settings', n: p.name, sub: '设置', go: () => S.launch('settings', { page: p.id }) });
      });
      try {
        S.fs.walk(S.paths.user, (st) => { if (!st.isDir && results.length < 30 && st.name.toLowerCase().indexOf(t) >= 0 && !/\/\./.test(st.path)) results.push({ k: 'file', i: NS.ui.fileIcon(st), c: 'fc-' + NS.ui.fileColor(st), n: st.name, sub: '文件', go: () => S.openFile(st.path) }); });
      } catch (e) {}
      results.push({ k: 'web', i: 'search', n: '在网上搜索“' + inp.value.trim() + '”', sub: '网页', go: () => S.launch('browser', { url: 'search:' + inp.value.trim(), fresh: true }) });
      return results;
    }
    function render() {
      const t = inp.value;
      if (!t.trim()) { results = []; body.innerHTML = home(); return; }
      search(t); sel = Math.min(sel, results.length - 1);
      body.innerHTML = results.map((r, i) => '<div class="ln-row' + (i === sel ? ' sel' : '') + '" data-r="' + i + '">' + (r.icon ? '<img src="' + r.icon + '">' : ic(r.i, r.c)) + '<span>' + esc(r.n) + '</span><span class="sub">' + r.sub + '</span></div>').join('');
    }
    inp.addEventListener('input', () => { sel = 0; render(); });
    inp.addEventListener('keydown', e => {
      if (!results.length) return;
      if (e.key === 'ArrowDown') { sel = (sel + 1) % results.length; render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = (sel - 1 + results.length) % results.length; render(); e.preventDefault(); }
      else if (e.key === 'Enter') { const r = results[sel]; if (r) { S.closeBubbles(); r.go(); } }
    });
    el.addEventListener('click', e => {
      const a = e.target.closest(".ln-app"); if (a) { if (a._moved) return; const id = a.getAttribute('data-app'); S.closeBubbles(); S.launch(id); return; }
      const r = e.target.closest('[data-r]'); if (r) { const x = results[+r.getAttribute('data-r')]; S.closeBubbles(); x.go(); return; }
      const f = e.target.closest('[data-file]'); if (f) { S.closeBubbles(); S.openFile(f.getAttribute('data-file')); }
    });
    el.addEventListener('contextmenu', e => {
      const a = e.target.closest('.ln-app'); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      const id = a.getAttribute('data-app'), def = S.appDef(id);
      NS.ui.menu([
        { label: '打开', icon: 'open_in_new', action: () => { S.closeBubbles(); S.launch(id); } },
        { label: S.isPinned(id) ? '从文件架取消固定' : '固定到文件架', icon: 'keep', action: () => S.pin(id, !S.isPinned(id)) },
        def.store ? { label: '卸载', icon: 'delete', danger: true, action: () => { S.closeBubbles(); S.uninstallApp(id); } } : null,
        { label: '应用信息', icon: 'info', action: () => { S.closeBubbles(); S.launch('settings', { page: 'apps', app: id }); } }
      ], NS.ui.point(e));
    });
    /* 拖动排序 */
    OSSim.u.drag(body, {
      threshold: 8, filter: e => !!e.target.closest('.ln-app') && !inp.value.trim(),
      /* 跟手：拖动的图标随指针移动，落点图标高亮（原来图标原地变淡、看不出拖到了哪里） */
      start: e => { const a = e.target.closest('.ln-app'); body._d = { a, id: a.getAttribute('data-app') }; a.classList.add('dragging'); },
      move: (e, p) => {
        const d = body._d; if (!d) return;
        d.a.style.transform = 'translate(' + p.dx + 'px,' + p.dy + 'px) scale(1.08)';
        const t = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('ln-app') && x !== d.a);
        if (d.t !== t) { if (d.t) d.t.classList.remove('drop'); if (t) t.classList.add('drop'); d.t = t; }
        d.to = t ? t.getAttribute('data-app') : null;
      },
      end: () => {
        const d = body._d; body._d = null; if (!d) return; d.a.classList.remove('dragging'); d.a.style.transform = ''; if (d.t) d.t.classList.remove('drop');
        d.a._moved = true; setTimeout(() => { d.a._moved = false; }, 30);
        if (!d.to) return;
        const list = ordered().filter(x => x !== d.id); list.splice(list.indexOf(d.to), 0, d.id);
        S.setKey('launcherOrder', list); render();
      }
    });
    S.on('apps', () => { if (el.classList.contains('on') && !inp.value.trim()) render(); });
  } };
})();
