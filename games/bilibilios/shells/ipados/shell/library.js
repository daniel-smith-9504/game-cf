/* ===========================================================
   iPadOS · shell/library.js —— App 资源库：按类别分组的卡片（每卡最多 4 个，其余折叠），搜索时变成按字母排序的列表
   NS.appLibrary(sys, el) 由 home.js 每次 render 时调用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const CAT = {
    settings: '实用工具', files: '实用工具', calculator: '实用工具', clock: '实用工具', camera: '实用工具', maps: '实用工具', emulator: '实用工具',
    notes: '效率与财务', reminders: '效率与财务', calendar: '效率与财务', mail: '效率与财务', pages: '效率与财务', numbers: '效率与财务', keynote: '效率与财务', freeform: '创意',
    photos: '创意', music: '娱乐', safari: '信息与阅读', messages: '社交', weather: '信息与阅读', appstore: '实用工具'
  };
  const ORDER = ['社交', '效率与财务', '创意', '实用工具', '娱乐', '信息与阅读', '游戏', '工具', '教育', '生活', '其他'];
  const catOf = a => a.libCategory || CAT[a.id] || a.category || '其他';

  NS.appLibrary = function (sys, el) {
    el.innerHTML = '<div class="hm-lib-search">' + NS.sf('magnifyingglass', { size: 17, color: '#fff' }) + '<input placeholder="App 资源库" spellcheck="false"></div><div class="lib-scroll pd-scroll"></div>';
    const scroll = U.q('.lib-scroll', el), inp = U.q('input', el);
    function cards() {
      const groups = {};
      NS.apps.forEach(a => { (groups[catOf(a)] = groups[catOf(a)] || []).push(a); });
      const keys = Object.keys(groups).sort((a, b) => (ORDER.indexOf(a) < 0 ? 99 : ORDER.indexOf(a)) - (ORDER.indexOf(b) < 0 ? 99 : ORDER.indexOf(b)));
      const sz = 52;
      scroll.innerHTML = '<div class="lib-grid">' + keys.map(k => {
        const l = groups[k];
        const ic = a => '<div class="lib-ic" data-id="' + a.id + '" title="' + U.esc(a.name) + '">' + NS.iconHTML(a.icon || a.id, sz) + '</div>';
        const more = l.length > 4 ? '<div class="lib-ic lib-more" data-cat="' + U.esc(k) + '" title="更多"><div class="lib-mini">' + l.slice(3, 7).map(a => NS.iconHTML(a.icon || a.id, 24)).join('') + '</div></div>' : '';
        return '<div class="lib-card"><h4>' + U.esc(k) + '</h4><div class="lib-ics">' + (l.length > 4 ? l.slice(0, 3).map(ic).join('') + more : l.map(ic).join('')) + '</div></div>';
      }).join('') + '</div>';
    }
    function list(q) {
      const k = q.trim().toLowerCase();
      const l = NS.apps.filter(a => !k || a.name.toLowerCase().indexOf(k) >= 0 || (a.short || '').toLowerCase().indexOf(k) >= 0 || a.id.indexOf(k) >= 0 || (a.keywords || '').toLowerCase().indexOf(k) >= 0)
        .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
      scroll.innerHTML = '<div class="lib-list">' + (l.length ? l.map(a => '<div class="lib-row lib-ic" data-id="' + a.id + '">' + NS.iconHTML(a.icon || a.id, 40) + '<span>' + U.esc(a.name) + '</span></div>').join('') : '<div class="lib-row">无结果</div>') + '</div>';
    }
    cards();
    inp.addEventListener('input', () => { if (inp.value) list(inp.value); else cards(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = U.q('.lib-row', scroll); f && f.click(); } });
    U.on(scroll, 'click', '.lib-ic[data-id]', (e, a) => sys.openApp(a.getAttribute('data-id'), { fromEl: U.q('.pd-icon', a) }));
    U.on(scroll, 'click', '.lib-more', (e, a) => {
      const k = a.getAttribute('data-cat');
      list(''); // 显示该类别全部
      const l = NS.apps.filter(x => catOf(x) === k);
      scroll.innerHTML = '<div class="lib-list"><div class="lib-row lib-back" style="font-weight:600">' + NS.sf('chevron-left', { size: 18 }) + k + '</div>' + l.map(x => '<div class="lib-row lib-ic" data-id="' + x.id + '">' + NS.iconHTML(x.icon || x.id, 40) + '<span>' + U.esc(x.name) + '</span></div>').join('') + '</div>';
    });
    U.on(scroll, 'click', '.lib-back', cards);
    sys.on('apps-changed', () => { if (!inp.value) cards(); else list(inp.value); });
  };
})();
