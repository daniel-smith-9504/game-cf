/* ===========================================================
   Win7 · 开始菜单：左白栏（常用程序 / 所有程序 / 搜索结果）+ 右玻璃栏 + 关机按钮
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc } = OSSim.u;

  const SEARCH_SVG = '<svg class="sic" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#4a5562" stroke-width="1.6"/><path d="M10 10l4.5 4.5" stroke="#4a5562" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const CLEAR_SVG = '<svg class="sic x" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="#4a5562" stroke-width="1.8" stroke-linecap="round"/></svg>';

  NS.mkStart = function (sys) {
    const { root, ui, fs, F } = sys;
    let el = null, mode = 'home', allOpen = {};
    const RIGHT = [
      { k: 'user', label: () => sys.user().name, icon: 'user', act: () => sys.open(F.HOME) },
      { k: 'docs', label: '文档', icon: 'lib-docs', act: () => sys.open('::lib/docs') },
      { k: 'pics', label: '图片', icon: 'lib-pics', act: () => sys.open('::lib/pics') },
      { k: 'music', label: '音乐', icon: 'lib-music', act: () => sys.open('::lib/music') },
      '-',
      { k: 'games', label: '游戏', icon: 'games', act: () => sys.launch('explorer', { path: '::games' }) },
      { k: 'computer', label: '计算机', icon: 'computer', act: () => sys.open('::computer') },
      '-',
      { k: 'control', label: '控制面板', icon: 'control', act: () => sys.launch('control') },
      { k: 'devices', label: '设备和打印机', icon: 'devices', act: () => sys.launch('control', { page: 'devices' }) },
      { k: 'defaults', label: '默认程序', icon: 'defaults', act: () => sys.launch('control', { page: 'defaults' }) },
      { k: 'help', label: '帮助和支持', icon: 'help', act: () => sys.launch('help') },
      { k: 'run', label: '运行...', icon: 'run', act: () => sys.launch('run') }
    ];

    function appsList() { return Object.keys(NS.apps).map(id => NS.apps[id]).filter(a => !a.hidden); }
    function itemHtml(a, big, extra) {
      return '<div class="w7-sm-item" data-app="' + a.id + '"' + (extra || '') + '>' + NS.icon(a.icon, big ? 32 : 16) + '<span>' + esc(a.name) + '</span>' + (big && a.jump ? '<i class="arr"></i>' : '') + '</div>';
    }
    function homeHtml() {
      const pinned = sys.store.get('smPinned', []).filter(id => NS.apps[id]);
      const rec = sys.recent().filter(id => pinned.indexOf(id) < 0).slice(0, 9);
      return (pinned.length ? pinned.map(id => itemHtml(NS.apps[id], true)).join('') + '<div class="w7-sm-sep"></div>' : '') + rec.map(id => itemHtml(NS.apps[id], true)).join('');
    }
    /* 所有程序：按 menu 路径组成的树 */
    function treeHtml() {
      const tree = { items: [], dirs: {} };
      appsList().forEach(a => {
        const path = (a.menu == null ? '' : a.menu).split('/').filter(Boolean);
        let n = tree; path.forEach(p => { n = n.dirs[p] = n.dirs[p] || { items: [], dirs: {} }; });
        n.items.push(a);
      });
      ['附件', '游戏', '维护', '启动'].forEach(k => { if (!tree.dirs[k]) tree.dirs[k] = { items: [], dirs: {} }; });
      const sortN = arr => arr.sort((x, y) => x.name.localeCompare(y.name, 'zh-CN'));
      function rec(n, path) {
        let s = sortN(n.items.slice()).map(a => itemHtml(a, false)).join('');
        Object.keys(n.dirs).sort((x, y) => x.localeCompare(y, 'zh-CN')).forEach(d => {
          const p = path ? path + '/' + d : d;
          s += '<div class="w7-sm-item" data-dir="' + esc(p) + '">' + NS.icon(allOpen[p] ? 'folder-open' : 'folder', 16) + '<span>' + esc(d) + '</span></div>';
          if (allOpen[p]) s += '<div class="w7-sm-sub">' + rec(n.dirs[d], p) + '</div>';
        });
        return s;
      }
      return '<div class="w7-sm-tree">' + rec(tree, '') + '</div>';
    }
    /* 搜索 */
    function searchHtml(kw) {
      const k = kw.toLowerCase();
      const apps = appsList().filter(a => (a.name + ' ' + (a.keywords || '') + ' ' + a.id + ' ' + (a.exe || '')).toLowerCase().indexOf(k) >= 0).slice(0, 8);
      const cp = (NS.CP_ITEMS || []).filter(c => (c.name + ' ' + (c.kw || '')).toLowerCase().indexOf(k) >= 0).slice(0, 4);
      const files = [];
      [F.HOME, F.P.pub].forEach(base => fs.walk(base, s => {
        if (files.length >= 8) return false;
        if (s.path.toLowerCase() !== base.toLowerCase() && s.name.toLowerCase().indexOf(k) >= 0) files.push(s);
      }));
      let html = '<div class="w7-sm-res">';
      if (apps.length) html += '<div class="w7-sm-res-h">程序 (' + apps.length + ')</div>' + apps.map(a => itemHtml(a, false)).join('');
      if (cp.length) html += '<div class="w7-sm-res-h">控制面板 (' + cp.length + ')</div>' + cp.map(c => '<div class="w7-sm-item" data-cp="' + esc(c.page) + '">' + NS.icon(c.icon, 16) + '<span>' + esc(c.name) + '</span></div>').join('');
      if (files.length) html += '<div class="w7-sm-res-h">文件 (' + files.length + ')</div>' + files.map(s => '<div class="w7-sm-item" data-path="' + esc(s.path) + '" data-tip="' + esc(s.path) + '">' + NS.icon(F.iconOf(s, fs), 16) + '<span>' + esc(s.name) + '</span></div>').join('');
      if (!apps.length && !cp.length && !files.length) html += '<div style="padding:10px 14px;color:#6d6d6d">没有与搜索条件匹配的项。</div>';
      html += '<div class="w7-sm-sep"></div><div class="w7-sm-more">' + NS.icon('search', 16) + '<a class="w7-link" data-more>查看更多结果</a></div></div>';
      return html;
    }

    function build() {
      const u = sys.user();
      el = h('<div class="w7-start">' +
        '<div class="w7-sm-left"><div class="w7-sm-list"></div><div class="w7-sm-sep"></div><div class="w7-sm-all"><span class="tri"></span><span class="lbl">所有程序</span></div></div>' +
        '<div class="w7-sm-search"><input type="text" placeholder="搜索程序和文件" spellcheck="false">' + SEARCH_SVG + '</div>' +
        '<div class="w7-sm-right"><div class="w7-sm-pic"><img src="' + NS.avatar(u.pic) + '"></div>' +
        RIGHT.map(r => r === '-' ? '<div class="w7-sm-rsep"></div>' : '<div class="w7-sm-r" data-k="' + r.k + '">' + esc(typeof r.label === 'function' ? r.label() : r.label) + '</div>').join('') +
        '<div class="w7-sm-shut"><button class="sd" data-tip="关闭所有打开的程序，关闭 Windows，然后关闭计算机。">关机</button><button class="arr"></button></div></div></div>');
      return el;
    }
    function renderList() {
      const list = el.querySelector('.w7-sm-list');
      const inp = el.querySelector('input');
      const kw = inp.value.trim();
      const all = el.querySelector('.w7-sm-all');
      if (kw) { mode = 'search'; list.innerHTML = searchHtml(kw); all.style.display = 'none'; el.querySelector('.w7-sm-left > .w7-sm-sep').style.display = 'none'; }
      else {
        all.style.display = ''; el.querySelector('.w7-sm-left > .w7-sm-sep').style.display = '';
        if (mode === 'search') mode = 'home';
        list.innerHTML = mode === 'all' ? treeHtml() : homeHtml();
        all.classList.toggle('back', mode === 'all');
        all.querySelector('.lbl').textContent = mode === 'all' ? '返回' : '所有程序';
      }
      const icon = el.querySelector('.w7-sm-search .sic');
      icon.outerHTML = kw ? CLEAR_SVG : SEARCH_SVG;
    }
    function setPic(iconId) {
      const img = el && el.querySelector('.w7-sm-pic img'); if (!img) return;
      if (iconId) { img.src = NS.icon.url(iconId); img.classList.add('icon'); }
      else { img.src = NS.avatar(sys.user().pic); img.classList.remove('icon'); }
    }
    let jl = null;
    function hideJL() { if (jl) { jl.remove(); jl = null; } }
    function showJL(app, item) {
      hideJL();
      const def = NS.apps[app]; if (!def || !def.jump) return;
      const secs = def.jump(sys);
      const acts = [];
      jl = h('<div class="w7-sm-jl">' + secs.map(s => '<div class="jl-h">' + esc(s.header) + '</div>' + (s.items.length ? s.items.map(it => { acts.push(it); return '<div class="w7-sm-item" data-ja="' + (acts.length - 1) + '">' + (it.icon ? NS.icon(it.icon, 16) : '') + '<span>' + esc(it.label) + '</span></div>'; }).join('') : '<div style="padding:2px 6px;color:#888">' + esc(s.empty || '（无）') + '</div>')).join('') + '</div>');
      el.appendChild(jl);
      jl.addEventListener('click', e => { const it = e.target.closest('[data-ja]'); if (!it) return; close(); acts[+it.getAttribute('data-ja')].action(); });
      item.classList.add('hot');
    }

    function open() {
      if (el) return;
      sys.closeFly && sys.closeFly(); ui.closeMenus();
      mode = 'home';
      build();
      root.appendChild(el);
      sys.emit('start', true);
      renderList();
      const inp = el.querySelector('input');
      setTimeout(() => inp.focus(), 30);
      inp.addEventListener('input', renderList);
      inp.addEventListener('keydown', e => {
        if (e.key === 'Escape') { close(); e.stopPropagation(); }
        if (e.key === 'Enter') { const first = el.querySelector('.w7-sm-list .w7-sm-item'); if (first) first.click(); else if (inp.value.trim()) { close(); sys.launch('run', { cmd: inp.value.trim() }); } }
      });
      el.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('.sic.x')) { inp.value = ''; renderList(); inp.focus(); return; }
        if (t.closest('[data-more]')) { const kw = inp.value.trim(); close(); sys.launch('explorer', { path: F.HOME, search: kw }); return; }
        const it = t.closest('.w7-sm-item');
        if (it && it.closest('.w7-sm-jl')) return;
        if (it) {
          if (t.closest('.arr')) { showJL(it.getAttribute('data-app'), it); return; }
          const d = it.getAttribute('data-dir');
          if (d != null) { allOpen[d] = !allOpen[d]; renderList(); return; }
          const app = it.getAttribute('data-app'), p = it.getAttribute('data-path'), cp = it.getAttribute('data-cp');
          close();
          if (app) sys.launch(app, {}); else if (p) sys.open(p); else if (cp) sys.launch('control', { page: cp });
          return;
        }
        if (t.closest('.w7-sm-all')) { mode = mode === 'all' ? 'home' : 'all'; hideJL(); renderList(); return; }
        const r = t.closest('.w7-sm-r');
        if (r) { const def = RIGHT.find(x => x.k === r.getAttribute('data-k')); close(); def.act(); return; }
        if (t.closest('.sd')) { close(); sys.session.shutdown('off'); return; }
        if (t.closest('.w7-sm-shut .arr')) {
          ui.menu([
            { label: '切换用户(W)', action: () => sys.session.shutdown('switch') },
            { label: '注销(L)', action: () => sys.session.shutdown('logoff') },
            { label: '锁定(O)', action: () => sys.session.shutdown('lock') },
            '-',
            { label: '重新启动(R)', action: () => sys.session.shutdown('restart') },
            { label: '睡眠(S)', action: () => sys.session.shutdown('sleep') }
          ], { anchor: t.closest('.arr'), side: 'right' }, { keep: el });
        }
      });
      el.addEventListener('pointerover', e => {
        const r = e.target.closest('.w7-sm-r');
        if (r) { const def = RIGHT.find(x => x.k === r.getAttribute('data-k')); setPic(def && def.k !== 'user' ? def.icon : null); }
        const it = e.target.closest('.w7-sm-list .w7-sm-item[data-app]');
        if (it && mode === 'home') {
          clearTimeout(jlT);
          if (jl && !it.classList.contains('hot')) { el.querySelectorAll('.w7-sm-list .w7-sm-item.hot').forEach(x => x.classList.remove('hot')); hideJL(); }
          if (e.target.closest('.arr')) jlT = setTimeout(() => showJL(it.getAttribute('data-app'), it), 300);
        }
      });
      el.addEventListener('pointerout', e => { if (e.target.closest('.w7-sm-r') && !e.relatedTarget?.closest?.('.w7-sm-r')) setPic(null); });
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        const it = e.target.closest('.w7-sm-item[data-app]');
        if (!it) return;
        const app = it.getAttribute('data-app');
        const p = ui.local(e.clientX, e.clientY);
        const smPinned = sys.store.get('smPinned', []);
        const isP = smPinned.indexOf(app) >= 0;
        ui.menu([
          { label: '打开(O)', bold: true, action: () => { close(); sys.launch(app, {}); } },
          '-',
          { label: sys.isPinned(app) ? '从任务栏解锁(K)' : '锁定到任务栏(K)', action: () => { sys.togglePin(app); } },
          { label: isP ? '从「开始」菜单解锁(N)' : '附到「开始」菜单(U)', action: () => { const a = sys.store.get('smPinned', []); const i = a.indexOf(app); if (i >= 0) a.splice(i, 1); else a.push(app); sys.store.set('smPinned', a); renderList(); } },
          '-',
          { label: '属性(R)', action: () => { close(); sys.ui.msgbox({ title: NS.apps[app].name + ' 属性', icon: 'info', text: '目标: ' + (NS.apps[app].exe ? '%windir%\\system32\\' + NS.apps[app].exe + '.exe' : NS.apps[app].name) }); } }
        ], { x: p.x, y: p.y }, { keep: el });
      });
    }
    let jlT = 0;
    function close() {
      if (!el) return;
      hideJL(); el.remove(); el = null; sys.emit('start', false);
    }
    function toggle() { if (el) close(); else open(); }
    sys.ctx.listen(document, 'pointerdown', e => {
      if (!el) return;
      if (el.contains(e.target) || e.target.closest('.w7-orb') || e.target.closest('.w7-menu')) return;
      close();
    }, true);
    return { open, close, toggle, get isOpen() { return !!el; } };
  };
})();
