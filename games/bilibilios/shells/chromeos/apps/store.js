/* ===========================================================
   ChromeOS · apps/store.js —— Play 商店：精选 / 应用 / 游戏 / 已安装、搜索、详情页、安装进度、打开、卸载
   所有“安装”都指向 OSSim.storeApps 目录里的真实应用，安装后出现在启动器，可固定到文件架。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const SA = () => OSSim.storeApps;
  const icon = (id, z) => '<img class="ps-ic" style="width:' + z + 'px;height:' + z + 'px" src="' + OSSim.u.svgUrl(SA().icon(id, { size: 128, style: 'chrome' })) + '">';
  const stars = r => '<span class="ps-st">' + r.toFixed(1) + ' ' + ic('star.f', 'sm') + '</span>';

  NS.defineApp({
    id: 'store', name: 'Play 商店', w: 980, h: 640, minW: 560, minH: 400, single: true, keywords: ['play', 'store', 'shangdian', '商店', '应用', '游戏', '下载', '安装'],
    reuse(win, o) { if (o.app && win.api.detail) win.api.detail(o.app); },
    render(body, api) {
      const S = api.S; let tab = 'home', cat = '全部', query = '', det = null; const prog = {};
      body.classList.add('cr-store');
      if (!SA()) { body.innerHTML = '<div class="cr-empty-page"><div class="t">商店目录不可用</div></div>'; return; }
      body.innerHTML = '<div class="ps-top"><div class="ps-tabs"></div><label class="ps-search">' + ic('search') + '<input placeholder="搜索应用和游戏" spellcheck="false"></label></div><div class="ps-main"></div>';
      const main = q('.ps-main', body), tabsEl = q('.ps-tabs', body), inp = q('.ps-search input', body);
      const inst = id => SA().isInstalled('chromeos', id);
      const cats = () => ['全部'].concat(SA().list().map(a => a.category).filter((c, i, arr) => arr.indexOf(c) === i));
      function btn(a, big) {
        const p = prog[a.id];
        if (p != null) return '<button class="cr-btn tonal ps-b' + (big ? '' : ' sm') + '" disabled>' + NS.ui.ring(p, 20) + ' ' + Math.round(p * 100) + '%</button>';
        return inst(a.id) ? '<button class="cr-btn tonal ps-b' + (big ? '' : ' sm') + '" data-open="' + a.id + '">打开</button>' + (big ? '<button class="cr-btn outline" data-un="' + a.id + '">卸载</button>' : '')
          : '<button class="cr-btn primary ps-b' + (big ? '' : ' sm') + '" data-get="' + a.id + '">安装</button>';
      }
      const card = a => '<div class="ps-card" data-id="' + a.id + '">' + icon(a.id, 56) + '<div class="ps-ci"><b>' + esc(a.name) + '</b><small>' + esc(a.category) + ' · ' + esc(a.developer) + '</small>' + stars(a.rating) + '</div>' + btn(a) + '</div>';
      function drawTabs() { tabsEl.innerHTML = [['home', '精选', 'storefront'], ['apps', '应用', 'apps'], ['games', '游戏', 'sports_esports'], ['mine', '已安装', 'download_done']].map(t => '<button class="' + (tab === t[0] && !det ? 'on' : '') + '" data-t="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></button>').join(''); }
      function draw() {
        drawTabs(); const all = SA().list();
        if (det) { drawDetail(SA().get(det)); return; }
        if (query) { const r = all.filter(a => (a.name + a.short + a.desc + a.category + a.developer).toLowerCase().indexOf(query.toLowerCase()) >= 0); main.innerHTML = '<div class="ps-h">搜索“' + esc(query) + '”</div>' + (r.length ? '<div class="ps-list">' + r.map(card).join('') + '</div>' : '<div class="cr-empty-page"><div class="t">没有找到相关应用</div></div>'); return; }
        if (tab === 'home') {
          const top = all.slice().sort((a, b) => b.rating - a.rating).slice(0, 3);
          main.innerHTML = '<div class="ps-hero">' + top.map(a => '<div class="ps-hr" data-id="' + a.id + '" style="background:linear-gradient(135deg,' + (a.color || '#3e5f90') + ',#222)">' + icon(a.id, 72) + '<div><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div></div>').join('') + '</div>' +
            '<div class="ps-chips">' + cats().map(c => '<button class="ps-chip' + (c === cat ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>').join('') + '</div>' +
            '<div class="ps-h">' + (cat === '全部' ? '为你推荐' : cat) + '</div><div class="ps-list">' + all.filter(a => cat === '全部' || a.category === cat).map(card).join('') + '</div>';
        } else if (tab === 'apps' || tab === 'games') {
          const r = all.filter(a => (a.category === '游戏') === (tab === 'games'));
          main.innerHTML = '<div class="ps-h">' + (tab === 'games' ? '热门游戏' : '常用应用') + '</div><div class="ps-list">' + r.map(card).join('') + '</div>';
        } else {
          const r = all.filter(a => inst(a.id));
          main.innerHTML = '<div class="ps-h">已安装的应用（' + r.length + '）</div>' + (r.length ? '<div class="ps-list">' + r.map(card).join('') + '</div>' : '<div class="cr-empty-page">' + ic('download_done') + '<div class="t">还没有安装任何应用</div><div class="d">去“精选”里挑几个吧。</div></div>');
        }
      }
      function drawDetail(a) {
        main.innerHTML = '<button class="cr-btn text ps-back" data-back="1">' + ic('arrow_back') + '返回</button><div class="ps-dt">' + icon(a.id, 96) + '<div class="ps-di"><h2>' + esc(a.name) + '</h2><div class="ps-dm">' + esc(a.developer) + ' · ' + esc(a.category) + '</div><div class="ps-dm">' + stars(a.rating) + ' · ' + a.ratings + ' 条评价 · ' + esc(a.size) + ' · 适合 ' + esc(a.age) + ' 岁以上</div><div class="ps-ac">' + btn(a, true) + '</div></div></div>' +
          '<div class="ps-h">关于此应用</div><p class="ps-p">' + esc(a.longDesc || a.desc) + '</p><div class="ps-h">应用信息</div><div class="ps-info"><span>版本</span><b>' + esc(a.version) + '</b><span>大小</span><b>' + esc(a.size) + '</b><span>提供方</span><b>' + esc(a.developer) + '</b><span>分类</span><b>' + esc(a.category) + '</b></div>';
      }
      function install(id) {
        if (prog[id] != null) return;
        if (!S.set.wifi || S.set.airplane) { NS.ui.alert('无法安装', '请先连接到网络。'); return; }
        prog[id] = 0; draw(); const a = SA().get(id);
        const t = setInterval(() => {
          prog[id] += 0.08 + Math.random() * 0.1;
          if (prog[id] >= 1) { clearInterval(t); delete prog[id]; SA().install('chromeos', id).then(() => { S.notify({ app: 'Play 商店', appId: 'store', iconUrl: S.iconUrl('store'), title: '已安装“' + a.name + '”', body: '可以在启动器中找到它。', actions: [{ label: '打开', fn: () => S.launch('sa:' + id) }] }); if (body.isConnected) draw(); }); }
          else if (body.isConnected) { qa('[data-get]').length; draw(); }
        }, 220);
        api.onClose(() => clearInterval(t));
      }
      body.addEventListener('click', e => {
        const t = e.target.closest('.ps-tabs button'); if (t) { tab = t.getAttribute('data-t'); det = null; query = ''; inp.value = ''; draw(); return; }
        if (e.target.closest('[data-back]')) { det = null; draw(); return; }
        const g = e.target.closest('[data-get]'); if (g) { install(g.getAttribute('data-get')); return; }
        const o = e.target.closest('[data-open]'); if (o) { S.launch('sa:' + o.getAttribute('data-open')); return; }
        const u = e.target.closest('[data-un]'); if (u) { const id = u.getAttribute('data-un'), a = SA().get(id); NS.ui.confirm('要卸载“' + a.name + '”吗？', '应用及其数据都将被移除。', '卸载', { danger: true }).then(ok => { if (ok) { SA().uninstall('chromeos', id); S.toast('已卸载“' + a.name + '”'); } }); return; }
        const c = e.target.closest('[data-cat]'); if (c) { cat = c.getAttribute('data-cat'); draw(); return; }
        const d = e.target.closest('[data-id]'); if (d) { det = d.getAttribute('data-id'); draw(); main.scrollTop = 0; }
      });
      inp.addEventListener('input', () => { query = inp.value.trim(); det = null; draw(); });
      api.detail = id => { det = id; draw(); };
      const off = SA().on('change', ev => { if (ev.os === 'chromeos' && body.isConnected) draw(); });
      api.onClose(() => off && off());
      draw(); if (api.opts.app) api.detail(api.opts.app);
    }
  });
})();
