/* ===========================================================
   macOS 应用 · App Store（应用全部来自 OSSim.storeApps 共享目录：获取 → 进度环 → 装进 /Applications，打开 / 删除）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;
  const SECT = [['discover', '探索', 'star', null], ['games', '游戏', 'game', ['游戏']], ['work', '工作', 'compose', ['效率', '财务']], ['create', '创作', 'paint', ['创意', '音乐']], ['tools', '实用工具', 'hammer', ['工具', '健康']], ['cats', '类别', 'view-icons', null], ['updates', '更新', 'arrow-up-circle', null]];

  NS.defineApp({
    id: 'appstore', name: 'App Store', icon: 'appstore', bundle: 'App Store.app', procName: 'App Store', keywords: 'app store 应用商店 商店 下载 安装',
    titlebar: 'toolbar', sidebar: 220, w: 1000, h: 660, minW: 720, minH: 420, single: true,
    about: { version: '3.0', build: '1081.1' },
    menus: (api, S) => [
      { title: '商店', items: [{ label: '返回', key: '⌘[', disabled: !api.as, action: () => api.as.back() }, { label: '搜索', key: '⌘F', disabled: !api.as, action: () => api.as.focusSearch() }, '-', { label: '检查更新', key: '⌘R', disabled: !api.as, action: () => api.as.go('updates') }] },
      S.stdEditMenu()
    ],
    render(body, api) {
      const S = api.shell, SA = OSSim.storeApps;
      const AS = api.as = { view: 'discover', detail: null };
      const loading = {};
      const inst = id => SA.isInstalled('macos', id);
      const ic = (id, s) => NS.ui.icon('sa:' + id, s);
      body.innerHTML = '<div class="mx-sidebar as-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>' +
        SECT.map(([k, n, s]) => '<div class="mx-sb-item" data-v="' + k + '">' + NS.sym(s) + '<span class="mx-sb-label">' + n + '</span></div>').join('') +
        '<div class="as-acct">' + S.A.avatar({ size: 26, name: S.settings.userName }) + '<span>' + esc(S.settings.userName) + '</span></div></div><div class="mx-main as-main"><div class="as-scroll"></div></div>';
      const main = body.querySelector('.as-scroll'), sb = body.querySelector('.as-sb'), search = sb.querySelector('input');

      const ring = p => '<svg class="as-ring" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="50.3" stroke-dashoffset="' + (50.3 * (1 - p)).toFixed(1) + '"/><rect x="7" y="7" width="6" height="6" rx="1" fill="currentColor"/></svg>';
      function btn(a) {
        if (loading[a.id] != null) return '<button class="as-get as-loading" data-get="' + a.id + '">' + ring(loading[a.id]) + '</button>';
        return '<button class="as-get" data-get="' + a.id + '">' + (inst(a.id) ? '打开' : '获取') + '</button>';
      }
      const row = a => '<div class="as-row" data-app="' + a.id + '">' + ic(a.id, 56) + '<div class="as-row-t"><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div>' + btn(a) + '</div>';
      function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.round(c * .62)); return 'rgb(' + f(n >> 16 & 255) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
      function render() {
        sb.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('mx-sel', x.dataset.v === AS.view && !AS.detail));
        if (AS.detail) { detail(SA.get(AS.detail)); return; }
        const v = AS.view, all = SA.list();
        let html;
        if (v === 'updates') {
          const mine = all.filter(a => inst(a.id));
          html = '<h1 class="as-h">更新</h1><div class="as-upd">' + NS.symSvg('check', 30) + '<b>所有 App 均为最新版本</b><span>已安装 ' + mine.length + ' 个 App</span></div>' + (mine.length ? '<h2 class="as-h2">已安装</h2><div class="as-rows">' + mine.map(row).join('') + '</div>' : '');
        } else if (v === 'cats') {
          const cats = [...new Set(all.map(a => a.category))];
          html = '<h1 class="as-h">类别</h1><div class="as-cats">' + cats.map(c => { const f = all.find(a => a.category === c); return '<div class="as-cat" data-cat="' + esc(c) + '">' + ic(f.id, 30) + esc(c) + '<em>' + all.filter(a => a.category === c).length + '</em></div>'; }).join('') + '</div>';
        } else if (v.indexOf('cat:') === 0) html = '<h1 class="as-h">' + esc(v.slice(4)) + '</h1><div class="as-rows">' + all.filter(a => a.category === v.slice(4)).map(row).join('') + '</div>';
        else if (v.indexOf('q:') === 0) {
          const q = v.slice(2).toLowerCase(), r = all.filter(a => (a.name + a.short + a.desc + a.category + a.developer).toLowerCase().indexOf(q) >= 0);
          html = '<h1 class="as-h">"' + esc(v.slice(2)) + '"的结果</h1>' + (r.length ? '<div class="as-rows">' + r.map(row).join('') + '</div>' : '<div class="as-none">没有找到相关 App</div>');
        } else {
          const sec = SECT.find(s => s[0] === v), list = sec[3] ? all.filter(a => sec[3].includes(a.category)) : all;
          html = '<h1 class="as-h">' + sec[1] + '</h1><div class="as-heroes">' + list.slice(0, 2).map((a, i) => '<div class="as-hero" data-app="' + a.id + '" style="background:linear-gradient(135deg,' + a.color + ',' + shade(a.color) + ')"><span class="as-hero-k">' + (i ? '编辑推荐' : 'App 精选') + '</span><b>' + esc(a.name + '：' + a.desc) + '</b><div class="as-hero-art">' + ic(a.id, 150) + '</div>' +
            '<div class="as-hero-app">' + ic(a.id, 34) + '<div><b>' + esc(a.name) + '</b><span>' + esc(a.category) + '</span></div>' + btn(a) + '</div></div>').join('') + '</div>' +
            '<h2 class="as-h2">' + (sec[3] ? '热门 App' : '最受欢迎的免费 App') + '</h2><div class="as-rows">' + list.map(row).join('') + '</div>';
        }
        main.innerHTML = html;
      }
      function detail(a) {
        if (!a) { AS.detail = null; render(); return; }
        main.innerHTML = '<div class="as-back" data-back="1">' + NS.symSvg('nav-back', 12) + ' 返回</div><div class="as-dt">' + ic(a.id, 128) + '<div class="as-dt-i"><h1>' + esc(a.name) + '</h1><span>' + esc(a.desc) + '</span><span class="as-dev">' + esc(a.developer) + '</span>' + btn(a) + (inst(a.id) ? '<button class="mx-btn mx-small as-del" data-del="' + a.id + '">删除</button>' : '') + '</div></div>' +
          '<div class="as-meta"><div><span>' + a.ratings.toLocaleString() + ' 个评分</span><b>' + a.rating + '</b><i>' + '★★★★★'.slice(0, Math.round(a.rating)) + '</i></div><div><span>年龄</span><b>' + esc(a.age) + '</b><i>岁</i></div><div><span>类别</span><b>' + NS.symSvg('view-icons', 18) + '</b><i>' + esc(a.category) + '</i></div><div><span>开发者</span><b>' + NS.symSvg('person', 18) + '</b><i>' + esc(a.developer) + '</i></div><div><span>语言</span><b>ZH</b><i>简体中文</i></div><div><span>大小</span><b>' + esc(a.size.split(' ')[0]) + '</b><i>MB</i></div></div>' +
          '<div class="as-shots">' + [0, 1, 2].map(i => '<div class="as-shot" style="background:linear-gradient(' + (135 + i * 40) + 'deg,' + a.color + ',' + shade(a.color) + ')">' + ic(a.id, 72) + '</div>').join('') + '</div>' +
          '<p class="as-desc">' + esc(a.longDesc) + '</p><div class="as-info"><div><span>版本</span><b>' + esc(a.version) + '</b></div><div><span>大小</span><b>' + esc(a.size) + '</b></div><div><span>兼容性</span><b>适用于 Mac</b></div><div><span>价格</span><b>免费</b></div></div>';
      }
      function get(id) {
        if (inst(id)) { S.openApp('sa-' + id); return; }
        if (loading[id] != null) return;
        loading[id] = 0; render();
        const iv = setInterval(() => {
          loading[id] = Math.min(1, loading[id] + .08 + Math.random() * .1);
          main.querySelectorAll('[data-get="' + id + '"]').forEach(b => { b.innerHTML = ring(loading[id]); });
          if (loading[id] >= 1) {
            clearInterval(iv);
            S.storeInstall(id).then(() => { delete loading[id]; render(); S.notify({ app: 'appstore', title: '已安装"' + SA.get(id).name + '"', body: '可以在启动台或"应用程序"文件夹中打开。' }); });
          }
        }, 140);
        api.cleanup(() => clearInterval(iv));
      }
      AS.go = v => { AS.view = v; AS.detail = null; render(); main.scrollTop = 0; };
      AS.back = () => { if (AS.detail) { AS.detail = null; render(); } };
      AS.focusSearch = () => search.focus();
      sb.addEventListener('click', e => { const it = e.target.closest('[data-v]'); if (it) AS.go(it.dataset.v); });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && search.value.trim()) AS.go('q:' + search.value.trim()); });
      main.addEventListener('click', e => {
        const g = e.target.closest('[data-get]'); if (g) { e.stopPropagation(); get(g.dataset.get); return; }
        const d = e.target.closest('[data-del]'); if (d) { S.storeUninstall(d.dataset.del, true).then(ok => { if (ok) render(); }); return; }
        if (e.target.closest('[data-back]')) { AS.back(); return; }
        const c = e.target.closest('[data-cat]'); if (c) { AS.go('cat:' + c.dataset.cat); return; }
        const a = e.target.closest('[data-app]'); if (a) { AS.detail = a.dataset.app; render(); main.scrollTop = 0; }
      });
      api.sub('storeapps', render);
      if (api.args && api.args.app) AS.detail = api.args.app;
      render();
    }
  });
})();
