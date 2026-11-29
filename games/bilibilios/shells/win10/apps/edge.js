/* Win10 · Microsoft Edge（简易）：多标签、地址栏、前进后退刷新、收藏夹栏、历史记录、本地 HTML/图片/文本文件
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；本机文件照常；其它任何网址 → "无法访问此页面" */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const lock = h => OSSim.web && OSSim.web.lockdown ? OSSim.web.lockdown(h) : h;
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const INTERNAL = /^edge:\/\/(history|about)$/;   // 浏览器自己的页面（菜单打开）
  const STYLE = '<style>body{font:14px "Segoe UI","Microsoft YaHei",sans-serif;margin:0;padding:30px 60px;color:#222;max-width:800px}a{color:#0067c0}.btn{display:inline-block;padding:7px 22px;background:#0078d4;color:#fff;text-decoration:none}.btn:hover{background:#106ebe}</style>';
  const SPIN = '<i style="display:inline-block;width:10px;height:10px;margin-right:6px;box-sizing:border-box;border-radius:50%;border:2px solid #cfe3f6;border-top-color:#0078d4;animation:obs-r .8s linear infinite"></i>';

  NS.defineApp({
    id: 'edge', name: 'Microsoft Edge', icon: 'edge', keywords: 'edge 浏览器 网页 internet', w: 1100, h: 700, minW: 520, minH: 320, title: 'Microsoft Edge',
    reuse: (win, a) => win.api && win.api.nav && win.api.nav(a.url || a.path),
    render(body, api) {
      const { sys, fs } = api, store = sys.store;
      let tabs = [], cur = null, favs = store.get('edgefavs', [['哔哩哔哩', BH]]), hist = store.get('edgehist', []), tid = 0;
      body.innerHTML = '<div class="eg"><div class="eg-tabs"></div><div class="eg-bar"><button data-a="back">' + NS.g('back', 14) + '</button><button data-a="fwd">' + NS.g('arrowr', 14) + '</button><button data-a="ref">' + NS.g('refresh', 14) + '</button><button data-a="home">' + NS.g('home', 14) + '</button><div class="eg-url"><input></div><button data-a="fav" data-tip="添加到收藏夹">' + NS.g('star', 14) + '</button><button data-a="more">' + NS.g('more', 14) + '</button></div><div class="eg-fav"></div><div class="eg-pg"></div></div>';
      const q = s => body.querySelector(s), url = q('.eg-url input'), pg = q('.eg-pg');
      const tab = () => tabs.find(t => t.id === cur);
      /* 旧存档清理（只做一次）：收藏夹栏、历史里只留哔哩哔哩和本机文件 */
      function migrate() {
        if (store.get('edgeweb', 0) >= 2) return;
        const keep = u => isBili(u) || /^[a-z]:\\/i.test(u);
        favs = favs.filter(z => keep(z[1])); if (!favs.some(z => isBili(z[1]))) favs.unshift(['哔哩哔哩', BH]);
        hist = hist.filter(h => keep(h[1]));
        store.set('edgefavs', favs); store.set('edgehist', hist); store.set('edgeweb', 2);
      }
      function html(u) {
        if (isBili(u)) return [bili().title(u), ''];
        if (u === 'edge://history') return ['历史记录', STYLE + '<h1>历史记录</h1>' + (hist.length ? hist.slice().reverse().map(h => '<div><a href="' + esc(h[1]) + '">' + esc(h[0]) + '</a> <small style="color:#888">' + esc(h[1]) + '</small></div>').join('') : '<p>没有历史记录。</p>')];
        if (u === 'edge://about') return ['关于 Microsoft Edge', STYLE + '<h1>Microsoft Edge</h1><p>界面复刻学习作品，与 Microsoft 无关。</p><p>这台设备没有连接到 Internet：Microsoft Edge 只能浏览<a href="' + BH + '">哔哩哔哩</a>和本机上的文件。</p>'];
        if (/^[a-z]:\\/i.test(u) && fs.exists(u)) { const st = fs.stat(u); if (st.ext === 'svg' || st.ext === 'png' || st.ext === 'jpg' || st.ext === 'gif') { const d = fs.read(u); return [st.name, '<body style="margin:0;background:#222;display:flex;align-items:center;justify-content:center;height:100vh"><img src="' + (/^data:/.test(d) ? d : 'data:image/svg+xml;utf8,' + encodeURIComponent(d)) + '" style="max-width:100%;max-height:100%"></body>']; } return [st.name, st.ext === 'html' || st.ext === 'htm' ? lock(String(fs.read(u))) : STYLE + '<pre style="white-space:pre-wrap">' + esc(String(fs.read(u))) + '</pre>']; }
        return ['无法访问此页面', STYLE + '<div style="margin-top:50px"><h1 style="font-weight:300;font-size:32px">嗯… 无法访问此页面</h1><p>请确保 Web 地址 <b>' + esc(u) + '</b> 正确。</p><p>你的设备没有连接到 Internet，目前只能访问哔哩哔哩。</p><p style="margin:26px 0"><a href="' + BH + '" class="btn">打开哔哩哔哩</a></p><small style="color:#767676">错误代码: INET_E_RESOURCE_NOT_FOUND</small></div>'];
      }
      /* 地址栏输入 → 地址：本机路径照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function norm(v) {
        v = String(v || '').trim(); if (!v) return BH;
        if (/^[a-z]:\\/i.test(v) || INTERNAL.test(v)) return v;
        const B = bili();
        if (!B) return v;
        /* 任务栏搜索"搜索网页"传来的必应搜索地址 → 哔哩哔哩搜索（默认搜索引擎只有哔哩哔哩） */
        const bs = /^(?:https?:\/\/)?(?:www\.|cn\.)?bing\.com\/search\?(?:[^#]*&)?q=([^&#]*)/i.exec(v) || /^edge:\/\/search\?q=([^&#]*)/i.exec(v);
        if (bs) { let k = bs[1].replace(/\+/g, ' '); try { k = decodeURIComponent(k); } catch (e) {} return B.search(k); }
        return B.fromInput(v) || B.address(v);
      }
      function load(t, u, push) {
        u = norm(u); const [title, h] = html(u);
        if (push !== false) { t.stack = t.stack.slice(0, t.i + 1); t.stack.push(u); t.i = t.stack.length - 1; }
        t.url = u; t.title = title; t.html = h; t.bili = isBili(u); t.gen = (t.gen || 0) + 1; t.busy = false;
        if (t.bili || /^[a-z]:\\/i.test(u)) { hist = hist.filter(x => x[1] !== u); hist.push([title, u]); hist = hist.slice(-80); store.set('edgehist', hist); }
        show();
      }
      const doc = t => t.html.indexOf('<body') >= 0 ? t.html : '<body>' + t.html + '</body>';
      /* 哔哩哔哩：真实网页 iframe（铺满 .eg-bili）；其它页面走 sandbox srcdoc。两者切换时直接移除另一个（隐藏过的 sandbox iframe 再显示时 Chrome 可能不重绘，所以页面 iframe 每次重建） */
      function showBili(t) {
        let bd = pg.querySelector(':scope > .eg-bili');
        if (!t || !t.bili) { if (bd) { if (bd.__bili) bd.__bili.destroy(); bd.remove(); } return false; }
        const f = pg.querySelector(':scope > iframe.eg-f'); if (f) f.remove();
        if (!bd) { bd = document.createElement('div'); bd.className = 'eg-bili'; bd.style.cssText = 'position:absolute;inset:0;background:#fff'; pg.appendChild(bd); }
        const key = t.id + '|' + t.gen;
        if (bd.__key !== key) { bd.__key = key; bili().render(bd, t.url, { spin: 'dots', onLoading: v => { if (bd.__key === key) { t.busy = v; drawTabs(); } } }); }
        return true;
      }
      function show() {
        const t = tab(); if (!t) return;
        if (!showBili(t)) {
          const old = pg.querySelector(':scope > iframe.eg-f'); if (old) old.remove();
          const f = document.createElement('iframe'); f.className = 'eg-f'; f.sandbox = 'allow-scripts'; pg.appendChild(f);
          f.srcdoc = doc(t).replace('</head>', '').replace(/<a href="((?:edge|https?):\/\/[^"]*)"/g, '<a href="$1" onclick="parent.postMessage({egu:this.getAttribute(\'href\')},\'*\');return false"');
        }
        url.value = t.url; api.setTitle(t.title + ' - Microsoft Edge');
        drawTabs(); q('[data-a=back]').disabled = t.i <= 0; q('[data-a=fwd]').disabled = t.i >= t.stack.length - 1;
        q('[data-a=fav]').classList.toggle('on', favs.some(x => x[1] === t.url));
      }
      function drawTabs() { q('.eg-tabs').innerHTML = tabs.map(t => '<div class="eg-t' + (t.id === cur ? ' on' : '') + '" data-id="' + t.id + '"><span>' + (t.busy ? SPIN : '') + esc(t.title) + '</span><i data-x="' + t.id + '">' + NS.g('close', 9) + '</i></div>').join('') + '<div class="eg-n" data-new>+</div>'; }
      function newTab(u) { const t = { id: ++tid, stack: [], i: -1, url: '', title: '新标签页', html: '' }; tabs.push(t); cur = t.id; load(t, u || BH); }
      function nav(u) { const t = tab(); t ? load(t, u) : newTab(u); }
      function drawFavs() { q('.eg-fav').innerHTML = favs.map((f, i) => '<span data-f="' + i + '">' + NS.g('star', 11) + esc(f[0]) + '</span>').join(''); }
      api.nav = nav;
      api.listen(window, 'message', e => { const d = e.data || {}, f = pg.querySelector(':scope > iframe.eg-f'); if (d.egu && f && e.source === f.contentWindow) nav(d.egu); });
      body.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'), t = e.target.closest('.eg-t'), x = e.target.closest('[data-x]'), n = e.target.closest('[data-new]'), f = e.target.closest('[data-f]'), tb = tab();
        if (x) { const id = +x.dataset.x; tabs = tabs.filter(z => z.id !== id); if (!tabs.length) { api.close(); return; } if (cur === id) cur = tabs[tabs.length - 1].id; show(); return; }
        if (n) return newTab(); if (t) { cur = +t.dataset.id; show(); return; } if (f) return nav(favs[+f.dataset.f][1]);
        if (!a || !tb) return; const k = a.dataset.a;
        if (k === 'back' && tb.i > 0) { tb.i--; load(tb, tb.stack[tb.i], false); } else if (k === 'fwd' && tb.i < tb.stack.length - 1) { tb.i++; load(tb, tb.stack[tb.i], false); } else if (k === 'ref') load(tb, tb.url, false); else if (k === 'home') nav(BH);
        else if (k === 'fav') { const i = favs.findIndex(z => z[1] === tb.url); if (i >= 0) favs.splice(i, 1); else favs.push([tb.title, tb.url]); store.set('edgefavs', favs); drawFavs(); show(); }
        else if (k === 'more') sys.ui.menu([{ label: '新建标签页', key: 'Ctrl+T', action: () => newTab() }, { label: '历史记录', action: () => newTab('edge://history') }, { label: '清除浏览数据', action: () => { hist = []; store.set('edgehist', hist); } }, '-', { label: '关于 Microsoft Edge', action: () => newTab('edge://about') }], { anchor: a, side: 'bottom', align: 'end' });
      });
      url.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nav(url.value); });
      url.addEventListener('focus', () => url.select());
      api.listen(api.win.el, 'keydown', e => { if (e.ctrlKey && e.key === 't') { e.preventDefault(); newTab(); } else if (e.ctrlKey && e.key === 'w') { e.preventDefault(); const x = q('.eg-t.on [data-x]'); x && x.click(); } else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); url.focus(); } });
      biliReady().then(() => { migrate(); drawFavs(); newTab(api.args.url || api.args.path || BH); });
    }
  });
})();
