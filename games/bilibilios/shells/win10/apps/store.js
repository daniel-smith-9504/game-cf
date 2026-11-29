/* ===========================================================
   Win10 · Microsoft Store：主页/分类/搜索/详情/安装进度/卸载/库；并提供 NS.storeAppDef（已安装商店应用在 Win10 窗口里运行）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;
  const S = () => OSSim.storeApps;

  NS.storeAppDef = function (sys, id) {
    const aid = id.slice(3), a = S() && S().get(aid); if (!a) return null;
    NS.__sad = NS.__sad || {};
    return NS.__sad[id] || (NS.__sad[id] = {
      id, name: a.name, icon: id, w: a.w || 640, h: a.h || 480, minW: a.minW, minH: a.minH, resizable: a.resizable !== false, keywords: a.short + ' ' + a.category, chrome: 'win32',
      render(body, api) {
        let inst = null; const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;overflow:hidden'; body.style.position = 'relative'; body.appendChild(box);
        const theme = () => ({ dark: sys.appDark(), accent: sys.accent(), font: 'Segoe UI, Microsoft YaHei, sans-serif', radius: 2, platform: 'win' });
        S().mount(aid, box, { os: 'win10', theme: theme(), fs: sys.fs, setTitle: t => api.setTitle(t), close: () => api.close(), notify: (t, b) => sys.notify({ title: t, body: b, app: id }) }).then(i => { inst = i; }).catch(e => { box.innerHTML = '<div style="padding:20px">无法启动应用: ' + esc(String(e && e.message || e)) + '</div>'; });
        api.on('theme', () => inst && inst.setTheme && inst.setTheme(theme()));
        api.cleanup(() => { try { inst && inst.destroy(); } catch (e) {} });
      }
    });
  };

  NS.defineApp({
    id: 'store', name: 'Microsoft Store', icon: 'store', chrome: 'uwp', keywords: 'store 商店 应用 下载 microsoft', w: 1100, h: 700, minW: 700, minH: 460, single: true, title: 'Microsoft Store',
    render(body, api) {
      const { sys } = api, os = 'win10';
      let page = 'home', cat = null, aid = null, q = '', prog = {};
      body.innerHTML = '<div class="mst"><div class="ms-top"><div class="ms-nav"></div><div class="ms-s"><input placeholder="搜索"><span>' + NS.g('search', 14) + '</span></div></div><div class="ms-c"></div></div>';
      const nav = body.querySelector('.ms-nav'), cont = body.querySelector('.ms-c'), inp = body.querySelector('.ms-s input');
      const cats = () => { const o = []; S().list().forEach(a => { if (o.indexOf(a.category) < 0) o.push(a.category); }); return o; };
      const inst = id => S().isInstalled(os, id);
      function btn(a) {
        if (prog[a.id] != null) return '<button class="w10-btn accent" disabled>' + (prog[a.id] < 100 ? '正在安装 ' + prog[a.id] + '%' : '正在完成...') + '</button>';
        return inst(a.id) ? '<button class="w10-btn accent" data-open="' + a.id + '">打开</button>' : '<button class="w10-btn accent" data-get="' + a.id + '">获取</button>';
      }
      const card = a => '<div class="mc" data-a="' + a.id + '"><div class="mc-i">' + S().icon(a.id, { size: 64, style: 'win' }) + '</div><div class="mc-n">' + esc(a.name) + '</div><small>' + esc(a.category) + '</small><div class="mc-r">★ ' + a.rating + '</div><div class="mc-b">' + btn(a) + (page === 'lib' && !q && inst(a.id) ? ' <button class="w10-btn" data-un="' + a.id + '">卸载</button>' : '') + '</div></div>';
      function draw() {
        const L = S().list(), tabs = [['home', '主页'], ['apps', '应用'], ['games', '游戏'], ['lib', '库']];
        nav.innerHTML = tabs.map(t => '<span class="' + (page === t[0] ? 'on' : '') + '" data-pg="' + t[0] + '">' + t[1] + '</span>').join('');
        if (page === 'detail') { const a = S().get(aid); cont.innerHTML = '<div class="md"><a class="md-bk" data-pg="' + (cat || 'home') + '">' + NS.g('back', 14) + ' 返回</a><div class="md-h">' + S().icon(a.id, { size: 120, style: 'win' }) + '<div><h1>' + esc(a.name) + '</h1><div>' + esc(a.developer) + '</div><div>★ ' + a.rating + ' (' + a.ratings + ' 个评分) · ' + esc(a.category) + ' · ' + a.age + '</div><div class="md-b">' + btn(a) + (inst(a.id) ? ' <button class="w10-btn" data-un="' + a.id + '">卸载</button>' : '') + '</div></div></div><h2>说明</h2><p>' + esc(a.longDesc) + '</p><h2>其他信息</h2><div class="md-i"><span>版本</span><b>' + a.version + '</b><span>大小</span><b>' + a.size + '</b><span>发布者</span><b>' + esc(a.developer) + '</b></div></div>'; return; }
        let list, title;
        if (q) { list = L.filter(a => (a.name + a.short + a.desc + a.category).toLowerCase().indexOf(q.toLowerCase()) >= 0); title = '“' + q + '”的搜索结果'; }
        else if (page === 'lib') { list = L.filter(a => inst(a.id)); title = '库'; }
        else if (page === 'games') { list = L.filter(a => a.category === '游戏'); title = '游戏'; }
        else if (page === 'apps') { list = L.filter(a => a.category !== '游戏'); title = '应用'; }
        else { list = L; title = ''; }
        let h = '';
        if (page === 'home' && !q) { const f = L[0]; h += '<div class="mh-hero" style="background:linear-gradient(120deg,' + (f.color || '#0063b1') + ',#222)"><div>' + S().icon(f.id, { size: 90, style: 'win' }) + '</div><div><h1>' + esc(f.name) + '</h1><p>' + esc(f.desc) + '</p><button class="w10-btn accent" data-a="' + f.id + '">查看详情</button></div></div>'; cats().forEach(c => { h += '<h2>' + esc(c) + '</h2><div class="mg">' + L.filter(a => a.category === c).map(card).join('') + '</div>'; }); }
        else h += '<h2 style="font-size:22px">' + title + '</h2><div class="mg">' + (list.map(card).join('') || '<div class="md-n">' + (page === 'lib' ? '你尚未安装任何商店应用。' : '没有找到结果') + '</div>') + '</div>';
        cont.innerHTML = '<div class="mp">' + h + '</div>';
      }
      function install(id) {
        const a = S().get(id); prog[id] = 0; draw();
        const t = setInterval(() => { prog[id] = Math.min(100, prog[id] + 6 + Math.floor(Math.random() * 14)); if (prog[id] >= 100) { clearInterval(t); S().install(os, id).then(() => { delete prog[id]; sys.notify({ title: a.name + ' 已安装', body: '你可以从“开始”菜单启动它。', app: 'sa:' + id }); draw(); }); } else draw(); }, 220);
        api.cleanup(() => clearInterval(t));
      }
      body.addEventListener('click', e => {
        const g = e.target.closest('[data-get]'), o = e.target.closest('[data-open]'), u = e.target.closest('[data-un]'), p = e.target.closest('[data-pg]'), c = e.target.closest('[data-a]');
        if (g) { install(g.dataset.get); return; }
        if (o) { sys.launch('sa:' + o.dataset.open); return; }
        if (u) { const a = S().get(u.dataset.un); sys.ui.msgbox({ owner: api.win, title: '卸载', icon: 'question', text: '此应用及其相关信息将被卸载。\n确定要卸载“' + a.name + '”吗？', buttons: ['卸载', '取消'] }).then(r => { if (r === '卸载') { S().uninstall(os, a.id); draw(); } }); return; }
        if (p) { const v = p.dataset.pg; if (page !== 'detail') cat = null; page = v; q = ''; inp.value = ''; draw(); return; }
        if (c) { cat = page; aid = c.dataset.a; page = 'detail'; draw(); }
      });
      inp.addEventListener('input', () => { q = inp.value.trim(); if (page === 'detail') page = 'home'; draw(); });
      api.cleanup(S().on('change', () => draw()) || (() => {}));
      draw();
    }
  });
})();
