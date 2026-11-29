/* ===========================================================
   OSSim 共享办公引擎 · 外框布局：ribbon（2010/2016/365）、menubar（2003/LibreOffice/Google 风格）、
   iwork（Pages/Numbers/Keynote：顶部工具栏 + 右侧格式检查器）、mobile（手机：顶栏 + 底部格式条）
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc, C = O.chrome;
  const FILE_CMDS = ['new', 'open', 'save', 'saveAs'];

  function fileMenu(app, ui) {
    return FILE_CMDS.concat(['-']).concat(ui.file || []).concat(['-', 'print', '-', 'about', 'close']);
  }

  /* ---------- 功能区 ---------- */
  C.layouts.ribbon = function (app, ui, top, main) {
    const skin = app.opts.skin;
    const tabs = ui.tabs || [];
    const qat = '<div class="ofx-qat">' + ['save', 'undo', 'redo'].map(i => C.w(app, i, 'tb')).join('') + '</div>';
    top.innerHTML = (skin === 'office2010' ? qat : '') +
      '<div class="ofx-rtabs">' + (skin !== 'office2010' ? qat : '') +
      '<button class="ofx-rtab ofx-ftab" data-tab="file">文件</button>' +
      tabs.map((t, i) => '<button class="ofx-rtab' + (i === 0 ? ' ofx-cur' : '') + '" data-tab="' + i + '">' + esc(t.name) + '</button>').join('') +
      '<span class="ofx-rsp"></span><button class="ofx-rcol" title="折叠功能区">' + O.glyph('chevron', 12) + '</button></div>' +
      '<div class="ofx-ribbon"></div>';
    const rib = top.querySelector('.ofx-ribbon');
    let cur = 0;
    function show(i) {
      cur = i;
      top.querySelectorAll('.ofx-rtab').forEach(b => b.classList.toggle('ofx-cur', b.dataset.tab === String(i)));
      rib.innerHTML = (tabs[i] ? tabs[i].groups : []).map(g =>
        '<div class="ofx-grp"><div class="ofx-grp-b' + (g.icons ? ' ofx-rows' : '') + '">' + g.items.map(it => Array.isArray(it) ? '<div class="ofx-stack' + (g.icons ? ' ofx-row' : '') + '">' + it.map(i => C.w(app, i, g.icons ? 'tb' : 'small')).join('') + '</div>' : C.w(app, it, g.small ? 'small' : null)).join('') + '</div><div class="ofx-grp-n">' + esc(g.name) + '</div></div>').join('');
      app.refresh && app.refresh();
    }
    show(0);
    app.listen(top, 'click', e => {
      const t = e.target.closest('.ofx-rtab');
      if (t) { if (t.dataset.tab === 'file') backstage(app, ui); else { top.classList.remove('ofx-collapsed-open'); show(+t.dataset.tab); } return; }
      if (e.target.closest('.ofx-rcol')) top.classList.toggle('ofx-collapsed');
    });
    app.listen(top, 'dblclick', e => { if (e.target.closest('.ofx-rtab:not(.ofx-ftab)')) top.classList.toggle('ofx-collapsed'); });
    app.showTab = name => { const i = tabs.findIndex(t => t.name === name); if (i >= 0) show(i); };
  };

  /* 文件选项卡（Backstage） */
  function backstage(app, ui) {
    if (app.el.querySelector('.ofx-bs')) return;
    const items = FILE_CMDS.concat(ui.file || []).concat(['print', 'close']);
    const st = app.path && app.fs ? app.fs.stat(app.path) : null;
    const info = '<h2>信息</h2><div class="ofx-bs-name">' + esc(app.fileName()) + '</div>' +
      '<div class="ofx-bs-path">' + esc(app.path || '尚未保存') + '</div><table class="ofx-bs-props">' +
      '<tr><td>大小</td><td>' + (st ? U.fmtBytes(st.size) : '—') + '</td></tr>' +
      '<tr><td>修改时间</td><td>' + (st ? U.fmtDate(new Date(st.mtime), 'YYYY/M/D H:mm') : '—') + '</td></tr>' +
      '<tr><td>状态</td><td>' + (app.dirty ? '有未保存的更改' : '已保存') + '</td></tr>' +
      (app.editor.stats ? app.editor.stats().map(s => '<tr><td>' + esc(s[0]) + '</td><td>' + esc(s[1]) + '</td></tr>').join('') : '') + '</table>' +
      '<p class="ofx-bs-note">' + esc(app.opts.appName || '') + ' · 界面复刻学习作品，与原厂无关。</p>';
    const bs = U.h('<div class="ofx-bs"><div class="ofx-bs-nav"><button class="ofx-bs-back" title="返回">' + O.glyph('backarrow', 22) + '</button>' +
      '<button class="ofx-bs-i ofx-cur" data-info>信息</button>' +
      items.map(id => app.cmds[id] ? '<button class="ofx-bs-i" data-c="' + id + '">' + esc(app.cmds[id].label.replace(/…$/, '')) + '</button>' : '').join('') +
      '</div><div class="ofx-bs-main">' + info + '</div></div>');
    app.el.appendChild(bs);
    const close = () => bs.remove();
    bs.addEventListener('click', e => {
      if (e.target.closest('.ofx-bs-back')) { close(); return; }
      const b = e.target.closest('[data-c]');
      if (b) { e.stopPropagation(); close(); const c = app.cmds[b.dataset.c]; Promise.resolve(c.run()).then(() => app.refresh()); }
    });
    bs.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    bs.tabIndex = -1; bs.focus();
  }

  /* ---------- 菜单栏 + 工具栏 ---------- */
  C.layouts.menubar = function (app, ui, top) {
    const skin = app.opts.skin;
    const menus = [{ name: '文件', items: fileMenu(app, ui) }].concat(ui.menus || []);
    if (skin !== 'gdocs') menus.push({ name: '帮助', items: ['about'] });
    const rows = skin === 'gdocs' ? [ui.gdocsBar || [].concat(...(ui.toolbars || []).map((r, i) => i ? ['|'].concat(r) : r))] : (ui.toolbars || []);
    top.innerHTML = (skin === 'gdocs' ? '<div class="ofx-gtitle"><span class="ofx-gicon">' + (O.icon ? O.icon(app.kind, 'gdocs', 28) : '') + '</span><div><div class="ofx-gname"></div>' : '') +
      '<div class="ofx-menubar">' + menus.map((m, i) => '<button class="ofx-mb" data-m="' + i + '">' + esc(m.name) + '</button>').join('') + '</div>' +
      (skin === 'gdocs' ? '</div></div>' : '') +
      rows.map(r => '<div class="ofx-toolbar">' + r.map(id => C.w(app, id, 'tb')).join('') + '</div>').join('');
    if (skin === 'gdocs') { const nm = top.querySelector('.ofx-gname'); const upd = () => { nm.textContent = app.fileName().replace(/\.[^.]+$/, ''); }; app.on('title', upd); upd(); }
    let open = null, openIdx = -1;
    function openMenu(i, btn) {
      if (open) open.close();
      openIdx = i; btn.classList.add('ofx-cur');
      const items = menus[i].items;
      open = app.dlg.popover(btn, C.menuHtml(app, items), { onClose: () => { btn.classList.remove('ofx-cur'); if (openIdx === i) { open = null; openIdx = -1; } } });
      open.classList.add('ofx-mbpop');
      open.addEventListener('click', e => C.menuClick(app, e, open, items));
    }
    app.closeMenus = () => { if (open) open.close(); };
    app.listen(top, 'click', e => {
      const b = e.target.closest('.ofx-mb'); if (!b) return;
      const i = +b.dataset.m;
      if (openIdx === i) { open.close(); return; }
      openMenu(i, b);
    });
    app.listen(top, 'pointerover', e => {
      const b = e.target.closest('.ofx-mb'); if (!b || openIdx < 0 || +b.dataset.m === openIdx) return;
      openMenu(+b.dataset.m, b);
    });
  };

  /* ---------- iWork：顶部工具栏 + 右侧检查器 ---------- */
  C.layouts.iwork = function (app, ui, top, main) {
    const fileItems = fileMenu(app, ui);
    app.cmds._docmenu = { label: '文稿', icon: 'notes', type: 'menu', items: () => fileItems };
    app.cmds._fmt = { label: '格式', icon: 'format', run: () => { main.classList.toggle('ofx-insp-off'); }, state: () => ({ on: !main.classList.contains('ofx-insp-off') }) };
    top.innerHTML = '<div class="ofx-itb"><div class="ofx-itb-l">' + (ui.iworkLeft || ['zoom']).map(id => C.w(app, id, 'insert')).join('') +
      C.w(app, 'undo', 'tb') + C.w(app, 'redo', 'tb') + '</div>' +
      '<div class="ofx-itb-c">' + (ui.insert || []).map(id => C.w(app, id, 'insert')).join('') + '</div>' +
      '<div class="ofx-itb-r">' + C.w(app, '_fmt', 'insert') + C.w(app, '_docmenu', 'insert') + '</div></div>';
    const tabs = ui.inspector || ui.tabs || [];
    const insp = U.h('<div class="ofx-insp"><div class="ofx-insp-seg">' + tabs.map((t, i) => '<button data-it="' + i + '"' + (i === 0 ? ' class="ofx-cur"' : '') + '>' + esc(t.name) + '</button>').join('') + '</div><div class="ofx-insp-b"></div></div>');
    main.appendChild(insp);
    const ib = insp.querySelector('.ofx-insp-b');
    function show(i) {
      insp.querySelectorAll('[data-it]').forEach(b => b.classList.toggle('ofx-cur', +b.dataset.it === i));
      ib.innerHTML = (tabs[i] ? tabs[i].groups : []).map(g => '<section class="ofx-isec"><h4>' + esc(g.name) + '</h4><div class="ofx-isec-b">' +
        [].concat(...g.items.map(x => Array.isArray(x) ? x : [x])).map(id => C.w(app, id, app.cmds[id] && app.cmds[id].type === 'select' ? null : (g.icons ? 'tb' : 'label'))).join('') + '</div></section>').join('');
      app.refresh && app.refresh();
    }
    show(0);
    insp.addEventListener('click', e => { const b = e.target.closest('[data-it]'); if (b) show(+b.dataset.it); });
    app.showTab = name => { const i = tabs.findIndex(t => t.name === name); if (i >= 0) show(i); };
  };

  /* ---------- 手机：顶栏 + 底部格式条 ---------- */
  C.layouts.mobile = function (app, ui, top) {
    const menus = [{ name: '文件', items: fileMenu(app, ui).filter(x => x !== 'close') }].concat(ui.menus || []);
    app.cmds._more = { label: '更多', icon: 'more', run: () => sheet() };
    app.cmds._done = { label: '完成', icon: 'backarrow', run: () => app.close() };
    top.innerHTML = '<div class="ofx-mtop">' + C.w(app, '_done', 'tb') + '<div class="ofx-mtitle"></div>' +
      C.w(app, 'undo', 'tb') + C.w(app, 'redo', 'tb') + C.w(app, 'save', 'tb') + C.w(app, '_more', 'tb') + '</div>';
    const tt = top.querySelector('.ofx-mtitle');
    const upd = () => { tt.textContent = app.fileName() + (app.dirty ? ' •' : ''); };
    app.on('title', upd); upd();
    const bar = U.h('<div class="ofx-mbar">' + (ui.mobile || []).map(id => C.w(app, id, 'tb')).join('') + '</div>');
    app.el.appendChild(bar);
    function sheet() {
      const sh = U.h('<div class="ofx-dim ofx-sheet-dim"><div class="ofx-sheet"><div class="ofx-sheet-grab"></div>' +
        menus.map((m, mi) => '<h4>' + esc(m.name) + '</h4><div class="ofx-sheet-sec" data-mi="' + mi + '">' + C.menuHtml(app, m.items) + '</div>').join('') +
        '<button class="ofx-btn ofx-sheet-x">关闭</button></div></div>');
      app.el.appendChild(sh);
      sh.addEventListener('click', e => {
        if (e.target === sh || e.target.closest('.ofx-sheet-x')) { sh.remove(); return; }
        const sec = e.target.closest('.ofx-sheet-sec'); if (!sec) return;
        const fake = { close: () => sh.remove() };
        C.menuClick(app, e, fake, menus[+sec.dataset.mi].items);
      });
    }
  };
})();
