/* iPadOS · App Store：今天 / 游戏 / App / 搜索 + 账户（已购项目）；数据来自 OSSim.storeApps（shared/apps/catalog.js），获取=真安装，主屏幕出现图标 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const OS = 'ipados';
  NS.defineApp({
    id: 'appstore', name: 'App Store', category: '实用工具', statusBar: 'auto',
    render(view, api) {
      const S = OSSim.storeApps, sys = api.sys, ui = api.ui;
      const sf = (n, s, c) => NS.sf(n, { size: s || 20, color: c });
      const all = () => S.list();
      const isIn = id => S.isInstalled(OS, id);
      const icon = (id, sz) => '<div class="as-icon" style="width:' + sz + 'px;height:' + sz + 'px">' + S.icon(id, { size: sz * 2, style: 'apple' }) + '</div>';
      const stars = r => '<span class="as-stars">' + sf('star', 11, '#ff9500') + ' ' + r.toFixed(1) + '</span>';
      const fmtN = n => n >= 10000 ? (n / 10000).toFixed(1) + ' 万' : String(n);
      const progress = {};
      function btn(a, big) {
        const id = a.id, inst = isIn(id);
        if (progress[id] != null) return '<button class="as-get busy' + (big ? ' big' : '') + '" data-id="' + id + '"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="none" stroke="rgba(0,122,255,.25)" stroke-width="2.4"/><circle cx="12" cy="12" r="9" fill="none" stroke="#007aff" stroke-width="2.4" stroke-dasharray="' + (progress[id] * 56.5).toFixed(1) + ' 60" transform="rotate(-90 12 12)" stroke-linecap="round"/><rect x="9" y="9" width="6" height="6" rx="1.2" fill="#007aff"/></svg></button>';
        return '<button class="as-get' + (inst ? ' open' : '') + (big ? ' big' : '') + '" data-id="' + id + '">' + (inst ? '打开' : '获取') + '</button>';
      }
      function refreshBtns() { U.qa('.as-get', view).forEach(b => { const a = S.get(b.getAttribute('data-id')); if (a) b.outerHTML = btn(a, b.classList.contains('big')); }); }
      function install(id) {
        if (progress[id] != null || isIn(id)) return;
        progress[id] = 0; refreshBtns();
        let p = 0;
        const t = setInterval(() => {
          p += 0.06 + Math.random() * 0.1;
          if (p >= 1) { clearInterval(t); delete progress[id]; S.install(OS, id).then(() => { refreshBtns(); sys.toast('“' + S.get(id).name + '”已安装', { icon: 'checkmark-circle-fill' }); }); }
          else { progress[id] = p; refreshBtns(); }
        }, 120);
        api.cleanup(() => clearInterval(t));
      }
      function openApp(id) { sys.openApp('sa-' + id); }
      U.on(view, 'click', '.as-get', (e, b) => {
        e.stopPropagation();
        const id = b.getAttribute('data-id');
        if (progress[id] != null) { return; }
        if (isIn(id)) openApp(id); else install(id);
      });
      const off = S.on('change', e => { if (e.os === OS) refreshBtns(); });
      api.cleanup(() => { try { typeof off === 'function' && off(); } catch (x) {} });

      const row = (a, n) => '<div class="as-row" data-id="' + a.id + '">' + (n ? '<b class="as-n">' + n + '</b>' : '') + icon(a.id, 62) + '<div class="as-rt"><b>' + U.esc(a.name) + '</b><small>' + U.esc(a.desc) + '</small></div>' + btn(a) + '</div>';
      const card = (a, i) => '<div class="as-card" data-id="' + a.id + '" style="background:linear-gradient(150deg,' + (a.color || '#4a90d9') + ',#1c1c1e 160%)"><small>' + U.esc(['今日 App', '每日精选', '值得一试', '编辑精选'][i % 4]) + '</small><h3>' + U.esc(a.name) + '</h3><p>' + U.esc(a.desc) + '</p><div class="as-cbar">' + icon(a.id, 44) + '<div class="as-rt"><b>' + U.esc(a.name) + '</b><small>' + U.esc(a.category) + '</small></div>' + btn(a) + '</div></div>';
      const sec = (t, h) => '<div class="as-sec"><h2>' + t + '</h2>' + h + '</div>';
      const hdr = (t, sub) => '<div class="as-hdr">' + (sub ? '<small>' + sub + '</small>' : '') + '<h1>' + t + '</h1><button class="as-acc" title="账户">' + NS.avatarHTML(sys.get('userName'), 36) + '</button></div>';

      function pageToday(el) {
        const d = new Date(), l = all();
        el.innerHTML = '<div class="as-page">' + hdr('今天', (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()]) + '<div class="as-cards">' + l.slice(0, 4).map(card).join('') + '</div>' +
          sec('我们喜爱的应用', '<div class="as-list">' + l.slice(4, 10).map(a => row(a)).join('') + '</div>') + '</div>';
      }
      function pageCat(el, title, filter) {
        const l = all().filter(filter), cats = [...new Set(l.map(a => a.category))];
        el.innerHTML = '<div class="as-page">' + hdr(title) + (title === 'App' ? '<div class="as-cards one">' + l.slice(0, 2).map(card).join('') + '</div>' : '') +
          cats.map(c => sec(c, '<div class="as-grid">' + l.filter(a => a.category === c).map(a => row(a)).join('') + '</div>')).join('') +
          (title === 'App' ? '' : sec('热门排行', '<div class="as-grid">' + l.slice().sort((a, b) => b.ratings - a.ratings).map((a, i) => row(a, i + 1)).join('') + '</div>')) + '</div>';
      }
      function pageSearch(el) {
        el.innerHTML = '<div class="as-page">' + hdr('搜索') + '<div class="as-sbox"></div><div class="as-sres"></div></div>';
        const box = U.q('.as-sbox', el), res = U.q('.as-sres', el);
        const hot = ['游戏', '效率', '工具', '创意', '音乐', '财务'];
        function show(q) {
          q = q.trim().toLowerCase();
          if (!q) { res.innerHTML = sec('热门搜索', '<div class="as-hot">' + hot.map(h => '<button class="as-chip" data-q="' + h + '">' + sf('magnifyingglass', 14, '#8e8e93') + h + '</button>').join('') + '</div>') + sec('为你推荐', '<div class="as-grid">' + all().slice(0, 6).map(a => row(a)).join('') + '</div>'); return; }
          const l = all().filter(a => [a.name, a.short, a.desc, a.category, a.developer].join(' ').toLowerCase().indexOf(q) >= 0);
          res.innerHTML = l.length ? '<div class="as-grid">' + l.map(a => row(a)).join('') + '</div>' : '<div class="as-none">' + sf('magnifyingglass', 48, '#c7c7cc') + '<p>未找到“' + U.esc(q) + '”的结果</p></div>';
        }
        const sb = ui.searchBar({ placeholder: '游戏、App 等', onInput: v => show(v) });
        box.appendChild(sb.el);
        U.on(res, 'click', '.as-chip', (e, c) => { sb.set(c.getAttribute('data-q')); show(c.getAttribute('data-q')); });
        show('');
      }
      /* ---------- 详情页 ---------- */
      function detail(id) {
        const a = S.get(id); if (!a) return;
        ui.sheet({
          title: a.name, width: 640, height: 720,
          right: [{ text: '完成', bold: true }],
          render(el, sh) {
            el.innerHTML = '<div class="as-det"><div class="as-dh">' + icon(a.id, 110) + '<div class="as-dt"><h2>' + U.esc(a.name) + '</h2><small>' + U.esc(a.developer) + '</small><div class="as-dbtn">' + btn(a, true) + '<button class="as-share" title="分享">' + sf('share', 20, '#007aff') + '</button></div></div></div>' +
              '<div class="as-stats"><div><small>' + fmtN(a.ratings) + ' 个评分</small><b>' + a.rating.toFixed(1) + '</b>' + stars(a.rating) + '</div><div><small>年龄</small><b>' + (a.age || '4+') + '</b><span>岁</span></div><div><small>类别</small><b>' + sf('square-grid-2x2', 22) + '</b><span>' + U.esc(a.category) + '</span></div><div><small>版本</small><b>' + U.esc(a.version || '1.0') + '</b><span>' + U.esc(a.size || '') + '</span></div></div>' +
              '<h3>简介</h3><p class="as-long">' + U.esc(a.longDesc) + '</p>' + (isIn(id) ? '<button class="as-del">删除 App</button>' : '') + '</div>';
            U.on(el, 'click', '.as-del', () => api.alert({ title: '删除“' + a.name + '”？', message: '删除此 App 也会删除它的数据。', buttons: [{ text: '删除 App', style: 'destructive', onTap() { S.uninstall(OS, id); sys.toast('已删除“' + a.name + '”'); sh.close(); } }, { text: '取消', style: 'cancel' }] }));
            U.on(el, 'click', '.as-share', e => api.menu(e.currentTarget, [{ title: '拷贝链接', icon: 'link', onTap() { try { navigator.clipboard.writeText('https://apps.ossim.example/' + id); } catch (x) {} api.toast('链接已拷贝'); } }]));
          }
        });
      }
      function account() {
        ui.sheet({
          title: '账户', width: 560, height: 640, grouped: true,
          right: [{ text: '完成', bold: true }],
          render(el) {
            const draw = () => {
              const ins = S.installed(OS).map(S.get).filter(Boolean);
              el.innerHTML = '<div class="as-acct">' + NS.avatarHTML(sys.get('userName'), 72) + '<h3>' + U.esc(sys.get('userName')) + '</h3><small>' + U.esc(sys.get('appleId')) + '</small></div>' +
                '<div class="as-sec"><h2>已购项目（' + ins.length + '）</h2>' + (ins.length ? '<div class="as-list">' + ins.map(a => row(a)).join('') + '</div>' : '<div class="as-none"><p>尚未获取任何 App</p></div>') + '</div>';
            };
            draw(); const o = S.on('change', draw); api.cleanup(() => { try { typeof o === 'function' && o(); } catch (x) {} });
          }
        });
      }
      U.on(view, 'click', '.as-row, .as-card', (e, r) => { if (e.target.closest('.as-get')) return; detail(r.getAttribute('data-id')); });
      U.on(view, 'click', '.as-acc', account);

      const tabs = ui.tabs(view, [
        { id: 'today', title: '今天', icon: 'doc-richtext', render: pageToday },
        { id: 'games', title: '游戏', icon: 'gamecontroller', render: (el) => pageCat(el, '游戏', a => a.category === '游戏') },
        { id: 'apps', title: 'App', icon: 'square-stack-3d', render: (el) => pageCat(el, 'App', a => a.category !== '游戏') },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: pageSearch }
      ], { selected: 'today' });
      return { onShow() { refreshBtns(); } };
    }
  });
})();
