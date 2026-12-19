/* Win11 · Microsoft Store：主页 / 应用 / 游戏 / 库 / 搜索 / 详情；获取 = 真安装到 OSSim.storeApps('win11') */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const SA = () => OSSim.storeApps;
  const stars = r => { const n = Math.round(r || 4); return '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>'; };

  NS.defineApp({
    id: 'store', name: 'Microsoft Store', icon: 'store', w: 1100, h: 700, minW: 640, minH: 420, single: true, ctb: true, py: 'M', keywords: 'store 商店 应用 下载 安装',
    reuse(win, a) { win.api && a.app && win.api.openApp(a.app); },
    render(body, api) {
      const sys = api.sys, all = SA().list(); let view = 'home', q = '', detail = null; const busy = {};
      const cats = Array.from(new Set(all.map(a => a.category)));
      const isGame = a => a.category === '游戏';
      body.innerHTML = '<div class="sx"><div class="sx-nav"><div class="sx-top" data-wm-drag></div><div class="sx-nl"></div></div><div class="sx-main"><div class="sx-bar" data-wm-drag><div class="sx-search">' + NS.gl('search', 14) + '<input placeholder="搜索应用、游戏、电影及更多内容"></div></div><div class="sx-c"></div></div></div>';
      const c = body.querySelector('.sx-c'), nl = body.querySelector('.sx-nl');
      const inst = id => SA().isInstalled('win11', id);
      const NAV = [['home', 'home', '主页'], ['apps', 'apps', '应用'], ['games', 'game', '游戏'], ['lib', 'library', '库']];
      function btn(a, big) {
        const i = inst(a.id), b = busy[a.id];
        if (b != null) return '<button class="w11-btn accent sx-b" disabled><span class="sx-p" style="width:' + b + '%"></span><em>安装中 ' + b + '%</em></button>';
        return i ? '<button class="w11-btn sx-b" data-open="' + a.id + '">打开</button>' : '<button class="w11-btn accent sx-b" data-get="' + a.id + '">获取</button>';
      }
      const card = a => '<div class="sx-card" data-id="' + a.id + '">' + SA().icon(a.id, { size: 56, style: 'win' }) + '<div class="ct"><b>' + esc(a.name) + '</b><span>' + esc(a.category) + ' · ' + esc(a.developer || '') + '</span>' + stars(a.rating) + '</div>' + btn(a) + '</div>';
      function drawNav() { nl.innerHTML = NAV.map(n => '<button data-v="' + n[0] + '" class="' + ((view === n[0] && !detail && !q) ? 'on' : '') + '">' + NS.gl(n[1], 20) + '<span>' + n[2] + '</span></button>').join(''); }
      function sect(t, list) { return '<h3>' + t + '</h3><div class="sx-grid">' + list.map(card).join('') + '</div>'; }
      function draw() {
        drawNav();
        if (detail) { const a = SA().get(detail); return c.innerHTML = '<button class="w11-ib sx-back" data-v="' + view + '">' + NS.gl('back', 16) + '</button><div class="sx-det"><div class="dh">' + SA().icon(a.id, { size: 96, style: 'win' }) + '<div class="dt"><h1>' + esc(a.name) + '</h1><div>' + esc(a.developer || '') + '</div>' + stars(a.rating) + ' <span class="sx-s">' + (a.ratings || '') + ' 个评分</span><div class="dbt">' + btn(a, true) + (inst(a.id) ? '<button class="w11-btn" data-del="' + a.id + '">卸载</button>' : '') + '</div></div></div><p>' + esc(a.longDesc || a.desc || '') + '</p><div class="sx-meta"><div><b>类别</b>' + esc(a.category) + '</div><div><b>版本</b>' + esc(a.version || '1.0') + '</div><div><b>大小</b>' + esc(a.size || '') + '</div><div><b>适合年龄</b>' + esc(a.age || '3+') + '</div></div></div>'; }
        if (q) { const t = q.toLowerCase(), r = all.filter(a => (a.name + a.short + a.desc + a.category).toLowerCase().indexOf(t) >= 0); return c.innerHTML = '<h2>“' + esc(q) + '”的搜索结果</h2>' + (r.length ? '<div class="sx-grid">' + r.map(card).join('') + '</div>' : '<div class="sx-none">没有找到相关应用。</div>'); }
        if (view === 'home') { const hero = all[0]; c.innerHTML = '<div class="sx-hero"><div><h1>精选：' + esc(hero.name) + '</h1><p>' + esc(hero.desc) + '</p><button class="w11-btn accent" data-id="' + hero.id + '">查看详情</button></div>' + SA().icon(hero.id, { size: 140, style: 'win' }) + '</div>' + cats.map(k => sect(k, all.filter(a => a.category === k).slice(0, 6))).join(''); }
        else if (view === 'apps') c.innerHTML = '<h2>应用</h2>' + cats.filter(k => k !== '游戏').map(k => sect(k, all.filter(a => a.category === k))).join('');
        else if (view === 'games') c.innerHTML = '<h2>游戏</h2><div class="sx-grid">' + all.filter(isGame).map(card).join('') + '</div>';
        else { const mine = all.filter(a => inst(a.id)); c.innerHTML = '<h2>库</h2>' + (mine.length ? '<div class="sx-grid">' + mine.map(a => '<div class="sx-card" data-id="' + a.id + '">' + SA().icon(a.id, { size: 56, style: 'win' }) + '<div class="ct"><b>' + esc(a.name) + '</b><span>已安装 · ' + esc(a.version || '1.0') + '</span></div><button class="w11-btn sx-b" data-open="' + a.id + '">打开</button><button class="w11-ib" data-del="' + a.id + '" data-tip="卸载">' + NS.gl('delete', 16) + '</button></div>').join('') + '</div>' : '<div class="sx-none">还没有安装任何应用。去“应用”或“游戏”看看吧。</div>'); }
      }
      async function install(id) {
        if (busy[id] != null) return; busy[id] = 0; draw();
        const a = SA().get(id), steps = 20; for (let i = 1; i <= steps; i++) { await new Promise(r => setTimeout(r, sys.ctx.fast ? 15 : 70)); busy[id] = Math.round(i / steps * 100); if (!document.body.contains(c)) break; paint(id); }
        await SA().install('win11', id); delete busy[id]; sys.notify({ title: '“' + a.name + '”已安装', body: '现在可以从“开始”菜单打开它。', app: 'sa-' + id, appName: 'Microsoft Store' }); draw();
      }
      function paint(id) { c.querySelectorAll('[data-id="' + id + '"] .sx-b, .sx-det .sx-b').forEach(b => { const p = b.querySelector('.sx-p'), em = b.querySelector('em'); if (p) p.style.width = busy[id] + '%'; if (em) em.textContent = '安装中 ' + busy[id] + '%'; }); }
      body.addEventListener('click', async e => {
        const g = e.target.closest('[data-get]'), o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'), v = e.target.closest('[data-v]'), cd = e.target.closest('[data-id]');
        if (g) return install(g.dataset.get);
        if (o) return sys.launch('sa-' + o.dataset.open, {});
        if (d) { const a = SA().get(d.dataset.del), r = await api.msgbox({ title: '卸载', icon: 'question', inst: '确定要卸载“' + a.name + '”吗？', buttons: ['卸载', '取消'] }); if (r === '卸载') { SA().uninstall('win11', a.id); draw(); } return; }
        if (v) { view = v.dataset.v; detail = null; q = ''; body.querySelector('.sx-search input').value = ''; return draw(); }
        if (cd && !e.target.closest('button')) { detail = cd.dataset.id; draw(); }
      });
      body.querySelector('.sx-search input').oninput = e => { q = e.target.value.trim(); detail = null; draw(); };
      api.openApp = id => { detail = id; draw(); };
      api.onClose(SA().on('change', () => draw()));
      detail = api.args.app || null; draw();
    }
  });
})();
