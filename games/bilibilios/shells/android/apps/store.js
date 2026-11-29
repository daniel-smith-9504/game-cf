/* ===========================================================
   Android · 应用商店
   所有可安装的应用都来自共享目录 OSSim.storeApps（真的能装、能打开、能卸载）
   安装后出现在应用抽屉和主屏幕，打开时在 Android 里全屏运行
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc } = OSSim.u;
  const OS = 'android';

  NS.defineApp({
    id: 'store', name: '应用商店', py: 'yingyongshangdian', icon: 'store', small: 'shopping_bag.f',
    shortcuts: [{ label: '我的应用', icon: 'apps', args: { tab: 'mine' } }, { label: '搜索', icon: 'search', args: { tab: 'search' } }],
    render(view, api, args) {
      const { sys, ui, ic } = api;
      const SA = OSSim.storeApps;
      const icon = (id, size) => '<div class="sa-ic2" style="width:' + size + 'px;height:' + size + 'px">' + SA.icon(id, { size, style: 'android' }) + '</div>';
      const stars = r => '<span class="sa-r">' + r + ' ' + ic('star.f', 's16') + '</span>';
      const busy = Object.create(null); // 正在安装的进度
      let tab = (args && args.tab) || 'apps', cat = '全部';
      const st = api.stack(view);

      const home = ui.page({ title: '', back: false, bar: false, cls: 'sa-home with-navbar' });
      home.content.innerHTML = '<div class="nt-top sa-top"><div class="m-search rp sa-sb">' + ic('search') + '<span class="ph">搜索应用和游戏</span><div class="st-me">' + ic('account_circle.f', 's32') + '</div></div><div class="m-chips sa-cats"></div></div><div class="sa-body"></div><div style="height:24px"></div>';
      home.appendChild(h(ui.navbar([{ id: 'games', label: '游戏', icon: 'games', iconF: 'games.f' }, { id: 'apps', label: '应用', icon: 'apps' }, { id: 'search', label: '搜索', icon: 'search' }, { id: 'mine', label: '我的', icon: 'account_circle', iconF: 'account_circle.f' }], tab === 'search' ? 'apps' : tab)));
      const body = q('.sa-body', home), cats = q('.sa-cats', home);
      ui.bindNav(home, id => { if (id === 'search') { searchPage(); qa('.m-nav-it', home).forEach(x => x.classList.toggle('on', x.dataset.nav === tab)); return; } tab = id; cat = '全部'; draw(); home.body.scrollTop = 0; });

      function btn(a, lg) {
        const p = busy[a.id];
        if (p != null) return '<button class="m-btn tonal rp sa-inst' + (lg ? ' lg' : '') + '" data-inst="' + a.id + '"><span class="sa-pg"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="fg" style="stroke-dashoffset:' + (94.2 * (1 - p)) + '"/></svg></span>' + (p < .08 ? '等待中' : Math.round(p * 100) + '%') + '</button>';
        if (SA.isInstalled(OS, a.id)) return '<button class="m-btn tonal rp sa-inst' + (lg ? ' lg' : '') + '" data-open="' + a.id + '">打开</button>';
        return '<button class="m-btn rp sa-inst' + (lg ? ' lg' : '') + '" data-inst="' + a.id + '">安装</button>';
      }
      function pool() {
        const all = SA.list();
        if (tab === 'games') return all.filter(a => a.category === '游戏');
        if (tab === 'apps') return all.filter(a => a.category !== '游戏');
        return all;
      }
      function draw() {
        if (tab === 'mine') { drawMine(); return; }
        const list = pool();
        const cs = ['全部'].concat([...new Set(list.map(a => a.category))]);
        cats.innerHTML = cs.map(c => '<button class="m-chip rp' + (c === cat ? ' sel' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('');
        cats.style.display = '';
        const shown = cat === '全部' ? list : list.filter(a => a.category === cat);
        const feat = shown.slice().sort((a, b) => b.rating - a.rating)[0];
        body.innerHTML = (feat ? '<div class="sa-feat rp" data-app="' + feat.id + '" style="background:linear-gradient(135deg,' + feat.color + ',color-mix(in srgb,' + feat.color + ' 45%, #000))"><div class="sf-t"><small>编辑推荐</small><b>' + esc(feat.name) + '</b><span>' + esc(feat.desc) + '</span></div><div class="sf-ic">' + icon(feat.id, 76) + '</div></div>' : '') +
          '<div class="sa-sec"><b>推荐给您</b></div><div class="sa-row">' + shown.map(a => '<div class="sa-tile rp" data-app="' + a.id + '">' + icon(a.id, 64) + '<b>' + esc(a.name) + '</b>' + stars(a.rating) + '</div>').join('') + '</div>' +
          '<div class="sa-sec"><b>' + (tab === 'games' ? '热门游戏' : '热门应用') + '</b></div>' +
          shown.slice().sort((a, b) => b.ratings - a.ratings).map((a, i) => '<div class="sa-li rp" data-app="' + a.id + '"><span class="sa-n">' + (i + 1) + '</span>' + icon(a.id, 52) + '<div class="sl-t"><b>' + esc(a.name) + '</b><span>' + esc(a.category) + ' · ' + esc(a.developer) + '</span><span>' + stars(a.rating) + ' · ' + a.size + '</span></div>' + btn(a) + '</div>').join('');
      }
      function drawMine() {
        cats.style.display = 'none';
        const ins = SA.installed(OS).map(id => SA.get(id)).filter(Boolean);
        body.innerHTML = '<div class="sa-mine"><div class="sm-h"><b>已安装的应用</b><span>' + ins.length + ' 个应用 · 全部是最新版本</span></div>' +
          (ins.length ? ins.map(a => '<div class="sa-li rp" data-app="' + a.id + '">' + icon(a.id, 48) + '<div class="sl-t"><b>' + esc(a.name) + '</b><span>' + a.size + ' · 版本 ' + a.version + '</span></div><button class="m-btn text rp" data-uninst="' + a.id + '">卸载</button><button class="m-btn tonal rp sa-inst" data-open="' + a.id + '">打开</button></div>').join('')
            : '<div class="st-empty">' + ic('shopping_bag', 's48') + '<div>还没有安装应用。去“应用”或“游戏”看看吧</div></div>') + '</div>';
      }
      function refreshButtons() {
        qa('[data-inst],[data-open]', view).forEach(b => {
          const id = b.dataset.inst || b.dataset.open, a = SA.get(id); if (!a) return;
          const n = h(btn(a, b.classList.contains('lg'))); b.replaceWith(n);
        });
      }
      function install(a) {
        if (busy[a.id] != null || SA.isInstalled(OS, a.id)) return;
        busy[a.id] = 0; refreshButtons();
        const it = api.interval(() => {
          busy[a.id] = Math.min(1, busy[a.id] + .05 + Math.random() * .07);
          if (busy[a.id] >= 1) {
            clearInterval(it); delete busy[a.id];
            SA.install(OS, a.id);
            api.notify({ title: '已安装“' + a.name + '”', text: '点按即可打开', onClick: () => sys.openApp('sa:' + a.id, { from: null }) });
          }
          refreshButtons();
        }, 140);
      }
      function open(id) { sys.openApp('sa:' + id, { from: null }); }
      view.addEventListener('click', e => {
        const ins = e.target.closest('[data-inst]'); if (ins) { e.stopPropagation(); install(SA.get(ins.dataset.inst)); return; }
        const op = e.target.closest('[data-open]'); if (op) { e.stopPropagation(); open(op.dataset.open); return; }
        const un = e.target.closest('[data-uninst]'); if (un) { e.stopPropagation(); sys.uninstall('sa:' + un.dataset.uninst); return; }
        const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; draw(); return; }
        const a = e.target.closest('[data-app]'); if (a && view.contains(a) && SA.get(a.dataset.app) && !e.target.closest('.sa-det')) { st.push(detail(SA.get(a.dataset.app))); return; }
        if (e.target.closest('.sa-sb')) searchPage();
      });
      const off = SA.on('change', ev => { if (ev.os === OS) { if (tab === 'mine') draw(); refreshButtons(); qa('.sd-un', view).forEach(x => x.classList.toggle('hidden', !SA.isInstalled(OS, x.dataset.uninst))); } });
      api.on('destroy', off);
      st.push(home);

      function detail(a) {
        const p = ui.page({ title: '', cls: 'sa-det' });
        const shots = a.shots && a.shots.length ? a.shots : null;
        p.content.innerHTML = '<div class="sd-hero">' + icon(a.id, 76) + '<div><b>' + esc(a.name) + '</b><span class="c-pri">' + esc(a.developer) + '</span><small>' + esc(a.category) + ' · 无广告 · 无应用内购买</small></div></div>' +
          '<div class="sd-stats"><div><b>' + a.rating + ' ' + ic('star.f', 's16') + '</b><span>' + a.ratings.toLocaleString() + ' 条评价</span></div><div><b>' + a.size + '</b><span>大小</span></div><div><b>' + esc(a.age) + '</b><span>适合所有人</span></div><div><b>' + esc(a.version) + '</b><span>版本</span></div></div>' +
          '<div class="sd-btn"><button class="m-btn outlined rp sd-un' + (SA.isInstalled(OS, a.id) ? '' : ' hidden') + '" data-uninst="' + a.id + '">卸载</button>' + btn(a, true) + '</div>' +
          '<div class="sd-shots">' + (shots ? shots.map(s => '<img src="' + esc(s) + '">').join('') : [0, 1, 2].map(i => '<div style="background:linear-gradient(' + (150 + i * 40) + 'deg,' + a.color + ',color-mix(in srgb,' + a.color + ' 40%, #fff))">' + SA.icon(a.id, { size: 64, style: 'android' }) + '<span>' + esc(a.short) + '</span></div>').join('')) + '</div>' +
          '<div class="sd-sec"><b>关于此' + (a.category === '游戏' ? '游戏' : '应用') + '</b><p>' + esc(a.longDesc || a.desc) + '</p><div class="m-chips" style="padding:8px 0"><span class="m-chip">' + esc(a.category) + '</span><span class="m-chip">离线可用</span></div></div>' +
          '<div class="sd-sec"><b>评分和评价</b><div class="sd-rate"><div class="sr-big">' + a.rating + '</div><div class="sr-bars">' + [5, 4, 3, 2, 1].map((n, i) => '<div><span>' + n + '</span><i><b style="width:' + [70, 18, 7, 3, 2][i] + '%"></b></i></div>').join('') + '</div></div></div>';
        return p;
      }
      function searchPage() {
        const p = ui.page({ title: '', bar: false });
        p.content.innerHTML = '<div class="st-sbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><input placeholder="搜索应用和游戏" spellcheck="false"></div><div class="sa-res"></div>';
        const inp = q('input', p), res = q('.sa-res', p);
        const draw2 = () => {
          const v = inp.value.trim().toLowerCase();
          const l = SA.list().filter(a => !v || (a.name + a.short + a.category + a.developer + a.desc).toLowerCase().includes(v));
          res.innerHTML = l.map(a => '<div class="sa-li rp" data-app="' + a.id + '">' + icon(a.id, 48) + '<div class="sl-t"><b>' + esc(a.name) + '</b><span>' + esc(a.category) + ' · ' + a.rating + '★</span></div>' + btn(a) + '</div>').join('') || '<div class="st-hint">没有找到“' + esc(inp.value) + '”相关的应用</div>';
        };
        draw2(); inp.addEventListener('input', draw2); setTimeout(() => inp.focus(), 380);
        q('[data-x="back"]', p).addEventListener('click', () => st.pop());
        st.push(p);
      }
      draw();
      function handle(a) { if (!a) return; if (a.tab === 'search') searchPage(); else if (a.tab) { tab = a.tab; qa('.m-nav-it', home).forEach(x => x.classList.toggle('on', x.dataset.nav === tab)); draw(); } if (a.app && SA.get(a.app)) st.push(detail(SA.get(a.app))); }
      if (args && (args.tab === 'search' || args.app)) handle(args);
      api.on('args', handle);
    }
  });
})();
