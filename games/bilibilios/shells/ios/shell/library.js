/* ===========================================================
   iOS · shell/library.js —— 今天视图（主屏幕最左页）与 App 资源库（最右页）
   NS.todayView(sys, pageEl)   NS.appLibrary(sys, pageEl)   —— homescreen.build() 时调用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  function sizes(sys) {
    const w = sys.metrics.w, m = Math.round(sys.metrics.marginX - 3);
    const full = w - m * 2, gap = Math.round(w * 0.05);
    const small = (full - gap) / 2;
    return { m, full, gap, small };
  }
  function wbox(kind, size, sys, z) {
    const box = U.h('<div class="hs-wbox tv-w"></div>');
    box.style.width = (size === 's' ? z.small : z.full) + 'px';
    box.style.height = z.small + 'px';
    try { NS.widgets[kind].render(box, sys, size); } catch (e) { console.error(e); }
    return box;
  }

  /* ===================== 今天视图 ===================== */
  NS.todayView = function (sys, page) {
    const z = sizes(sys);
    page.innerHTML = '<div class="tv-scroll ios-scroll"><div class="tv-in"></div></div>';
    const inner = U.q('.tv-in', page);
    inner.style.padding = (sys.metrics.sat + 8) + 'px ' + z.m + 'px ' + (sys.metrics.sab + 30) + 'px';
    const d = new Date();
    inner.appendChild(U.h('<button class="tv-search">' + NS.sf('magnifyingglass', { size: 17, weight: 2.2 }) + '<span>搜索</span>' + NS.sf('mic-fill', { size: 17 }) + '</button>'));
    inner.appendChild(U.h('<div class="tv-date"><b>' + U.WD_L[d.getDay()] + '</b><span>' + (d.getMonth() + 1) + '月' + d.getDate() + '日</span></div>'));
    const row = (...els) => { const r = U.h('<div class="tv-row"></div>'); r.style.gap = z.gap + 'px'; els.forEach(e => r.appendChild(e)); inner.appendChild(r); };
    // 小组件行可以在"编辑"里显示/隐藏（存在 sys.store 'todayHide'）
    const ROWS = [['weather', '天气', [['weather', 'm']]], ['calclock', '日历与时钟', [['calendar', 's'], ['clock', 's']]], ['battery', '电池', [['battery', 'm']]],
      ['siri', 'Siri 建议', [['siri', 'm']]], ['photos', '照片与屏幕使用时间', [['photos', 's'], ['screentime', 's']]]];
    const hide = sys.store.get('todayHide', []);
    ROWS.filter(r => hide.indexOf(r[0]) < 0).forEach(r => row(...r[2].map(w => wbox(w[0], w[1], sys, z))));
    if (hide.length >= ROWS.length) inner.appendChild(U.h('<div class="tv-none">没有小组件。轻点"编辑"添加。</div>'));
    inner.appendChild(U.h('<button class="tv-edit">编辑</button>'));
    U.q('.tv-search', inner).addEventListener('click', () => sys.spotlight && sys.spotlight.open());
    U.q('.tv-edit', inner).addEventListener('click', () => {
      sys.actionSheet({ menu: true, anchor: U.q('.tv-edit', inner), items: ROWS.map(r => ({ text: r[1], checked: sys.store.get('todayHide', []).indexOf(r[0]) < 0, onTap: () => {
        let h = sys.store.get('todayHide', []);
        h = h.indexOf(r[0]) < 0 ? h.concat([r[0]]) : h.filter(x => x !== r[0]);
        sys.store.set('todayHide', h);
        const sc = U.q('.tv-scroll', page), top = sc ? sc.scrollTop : 0;
        NS.todayView(sys, page);
        const sc2 = U.q('.tv-scroll', page); if (sc2) sc2.scrollTop = top;
      } })) });
    });
    return {};
  };

  /* ===================== App 资源库 ===================== */
  const CATS = [
    ['建议', null], ['最近添加', ['compass', 'wallet', 'files', 'maps', 'translate']],
    ['工具', ['calculator', 'clock', 'vm', 'files', 'settings', 'compass', 'voice-memos', 'translate', 'passwords', 'shortcuts', 'find-my']],
    ['效率与财务', ['notes', 'reminders', 'calendar', 'mail', 'pages', 'numbers', 'keynote', 'stocks', 'wallet', 'freeform']],
    ['社交', ['messages', 'phone', 'facetime', 'contacts']],
    ['创意', ['camera', 'photos', 'freeform', 'voice-memos']],
    ['信息与阅读', ['books', 'weather', 'stocks', 'tips', 'safari']],
    ['娱乐', ['music', 'tv', 'podcasts', 'appstore']],
    ['健康健美', ['health', 'fitness']],
    ['旅行', ['maps', 'weather', 'wallet', 'find-my']],
    ['生活', ['home', 'reminders', 'shortcuts']]
  ];
  NS.appLibrary = function (sys, page) {
    const z = sizes(sys);
    page.innerHTML = '<div class="al-scroll ios-scroll"><div class="al-in"></div></div><div class="al-overlay"></div>';
    const inner = U.q('.al-in', page), ov = U.q('.al-overlay', page);
    inner.style.padding = (sys.metrics.sat + 8) + 'px ' + z.m + 'px ' + (sys.metrics.sab + 30) + 'px';
    function cats() {
      const ex = id => NS.app(id);
      const recent = sys.apps ? sys.apps.order.filter(ex) : [];
      const sugg = recent.concat(['settings', 'camera', 'photos', 'messages', 'safari', 'music']).filter((x, i, a) => ex(x) && a.indexOf(x) === i).slice(0, 4);
      return CATS.map(([n, ids]) => [n, (ids || sugg).filter(ex)]).filter(c => c[1].length);
    }
    function paint() {
      const box = z.small, pad = Math.round(box * 0.09), big = (box - pad * 3) / 2, sm = (big - 8) / 2;
      inner.innerHTML = '<button class="al-search">' + NS.sf('magnifyingglass', { size: 17, weight: 2.2 }) + '<span>App 资源库</span></button><div class="al-grid"></div>';
      const grid = U.q('.al-grid', inner);
      grid.style.gap = (z.gap - 4) + 'px ' + z.gap + 'px';
      grid.style.gridTemplateColumns = 'repeat(2, ' + box + 'px)';
      cats().forEach(([name, ids], ci) => {
        const four = ids.length <= 4 || ci < 2;
        const bigIds = four ? ids.slice(0, 4) : ids.slice(0, 3);
        const rest = four ? [] : ids.slice(3, 7);
        const bdg = id => sys.settings.libBadges && sys.home.badge(id) ? '<span class="al-badge">' + sys.home.badge(id) + '</span>' : '';
        let cells = bigIds.map(id => '<button class="al-app" data-app="' + id + '">' + NS.iconHTML(NS.app(id).icon || id, big) + bdg(id) + '</button>').join('');
        if (rest.length) cells += '<button class="al-cluster" data-cat="' + ci + '" style="gap:' + 8 + 'px">' + rest.map(id => NS.iconHTML(NS.app(id).icon || id, sm)).join('') + '</button>';
        const f = U.h('<div class="al-folder"><div class="al-box" style="width:' + box + 'px;height:' + box + 'px;padding:' + pad + 'px;gap:' + pad + 'px">' + cells + '</div><div class="al-name">' + U.esc(name) + '</div></div>');
        grid.appendChild(f);
      });
    }
    paint();
    /* 长按 App 资源库里的图标：添加到主屏幕 / 共享 / 删除 */
    let lpT = null, lpXY = null, lpFired = false;
    page.addEventListener('pointerdown', e => {
      const b = e.target.closest('.al-app, .al-fapp, .al-sr-row');
      if (!b || e.button > 0) return;
      lpXY = [e.clientX, e.clientY]; lpFired = false;
      clearTimeout(lpT);
      lpT = setTimeout(() => { lpFired = true; libMenu(b); }, 500);
    });
    page.addEventListener('pointermove', e => { if (lpT && lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 9) { clearTimeout(lpT); lpT = null; } });
    ['pointerup', 'pointercancel'].forEach(t => page.addEventListener(t, () => { clearTimeout(lpT); lpT = null; }));
    page.addEventListener('click', e => { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);
    page.addEventListener('contextmenu', e => e.preventDefault());
    function libMenu(b) {
      const id = b.getAttribute('data-app'), def = NS.app(id);
      if (!def) return;
      NS.haptic(12);
      const d = sys.home.data;
      const onHome = d.dock.indexOf(id) >= 0 || d.pages.some(p => p.indexOf(id) >= 0);
      const items = [];
      if (!onHome) items.push({ text: '添加到主屏幕', icon: 'plus', onTap: () => { d.pages[Math.max(0, sys.home.page - 1)] ? d.pages[d.pages.length - 1].push(id) : d.pages[0].push(id); sys.home.save(); sys.home.build(); sys.toast('已添加到主屏幕'); } });
      items.push({ text: '共享 App', icon: 'share', onTap: () => NS.copyText('https://apps.ossim.local/app/' + id, '已拷贝"' + def.name + '"的链接', sys) });
      if (NS.isStoreApp(id)) items.push({ text: '删除 App', icon: 'trash', style: 'destructive', onTap: () => NS.removeAppDialog(sys, id, null) });
      sys.actionSheet({ menu: true, anchor: U.q('.ios-icon', b) || b, items });
    }
    U.on(inner, 'click', '.al-app', (e, b) => sys.openApp(b.getAttribute('data-app'), { fromEl: U.q('.ios-icon', b) }));
    U.on(inner, 'click', '.al-cluster', (e, b) => openFolder(cats()[+b.getAttribute('data-cat')]));
    U.on(inner, 'click', '.al-search', () => openSearch());

    function closeOv() { ov.classList.remove('on'); setTimeout(() => { if (!ov.classList.contains('on')) ov.innerHTML = ''; }, 300); }
    function openFolder(cat) {
      const [name, ids] = cat;
      ov.innerHTML = '<div class="al-ov-bg"></div><div class="al-fold"><div class="al-fold-t">' + U.esc(name) + '</div><div class="al-fold-panel">' +
        ids.map(id => '<button class="al-fapp" data-app="' + id + '">' + NS.iconHTML(NS.app(id).icon || id, sys.metrics.icon) + '<span>' + U.esc(NS.app(id).short || NS.app(id).name) + '</span></button>').join('') + '</div></div>';
      ov.classList.add('on');
      U.q('.al-ov-bg', ov).addEventListener('click', closeOv);
      U.q('.al-fold', ov).addEventListener('click', e => { if (e.target === e.currentTarget) closeOv(); });
      U.qa('.al-fapp', ov).forEach(b => b.addEventListener('click', () => { closeOv(); sys.openApp(b.getAttribute('data-app'), { fromEl: U.q('.ios-icon', b) }); }));
    }
    function openSearch() {
      const all = NS.apps.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      ov.innerHTML = '<div class="al-ov-bg strong"></div><div class="al-sr"><div class="al-sr-bar"><label>' + NS.sf('magnifyingglass', { size: 17, weight: 2.2 }) + '<input placeholder="App 资源库" enterkeyhint="go"></label><button class="ios-btn al-sr-cancel">取消</button></div>' +
        '<div class="al-sr-list ios-scroll"><div></div></div></div>';
      ov.classList.add('on');
      const input = U.q('input', ov), list = U.q('.al-sr-list > div', ov);
      const draw = q => {
        const items = all.filter(a => !q || a.name.toLowerCase().includes(q.toLowerCase()) || a.id.includes(q.toLowerCase()) || (a.keywords || '').toLowerCase().includes(q.toLowerCase()));
        list.innerHTML = items.map(a => '<button class="al-sr-row" data-app="' + a.id + '">' + NS.iconHTML(a.icon || a.id, 40) + '<span>' + U.esc(a.name) + '</span></button>').join('') || '<div class="al-sr-none">无结果</div>';
      };
      draw('');
      input.addEventListener('input', () => draw(input.value.trim()));
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = U.q('.al-sr-row', list); if (f) f.click(); } });
      U.q('.al-sr-cancel', ov).addEventListener('click', closeOv);
      U.on(list, 'click', '.al-sr-row', (e, b) => { closeOv(); sys.openApp(b.getAttribute('data-app')); });
      setTimeout(() => input.focus(), 200);
    }
    sys.on('settings', ch => { if ('libBadges' in ch) paint(); });
    sys.on('badge', () => { if (sys.settings.libBadges) paint(); });
    sys._lib = { paint() { if (!ov.classList.contains('on')) paint(); }, closeOv };
    if (!sys._libHooked) {
      sys._libHooked = true;
      sys.on('apps-changed', () => sys._lib && sys._lib.paint());
      const prev = sys.closeOverlays;
      sys.closeOverlays = function () { if (sys._lib) sys._lib.closeOv(); if (prev) prev(); };
    }
    return { paint };
  };
})();
