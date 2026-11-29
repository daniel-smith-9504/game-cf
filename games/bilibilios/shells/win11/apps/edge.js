/* Win11 · Microsoft Edge（简易）：多标签、地址栏、前进后退、收藏、本地 HTML/图片/文本文件
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；本机文件照常；其它任何网址 → "无法访问此页面" */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const lock = h => OSSim.web && OSSim.web.lockdown ? OSSim.web.lockdown(h) : h;
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const DEF_FAV = [['哔哩哔哩', BH]];
  const SPIN = '<i style="display:inline-block;flex:none;width:14px;height:14px;box-sizing:border-box;border-radius:50%;border:2px solid rgba(0,103,192,.2);border-top-color:#0067c0;animation:obs-r .8s linear infinite"></i>';

  NS.defineApp({
    id: 'edge', name: 'Microsoft Edge', icon: 'edge', w: 1100, h: 700, minW: 520, minH: 360, ctb: true, py: 'E', keywords: 'edge browser 浏览器 上网',
    render(body, api) {
      const sys = api.sys, st = api.store, fs = sys.fs; let tabs = [], cur = null, n = 0;
      body.innerHTML = '<div class="eg"><div class="eg-tabs" data-wm-drag><div class="eg-tl"></div><button class="w11-ib eg-add" data-tip="新建标签页">' + NS.gl('add', 14) + '</button></div><div class="eg-bar"><button class="w11-ib" data-a="back">' + NS.gl('back', 16) + '</button><button class="w11-ib" data-a="fwd">' + NS.gl('fwd', 16) + '</button><button class="w11-ib" data-a="reload">' + NS.gl('refresh', 16) + '</button><button class="w11-ib" data-a="home">' + NS.gl('home', 16) + '</button>' +
        '<div class="eg-addr"><input spellcheck="false" placeholder="搜索或输入 Web 地址"></div><button class="w11-ib" data-a="fav" data-tip="收藏此页面">' + NS.gl('star', 16) + '</button><button class="w11-ib" data-a="menu">' + NS.gl('more', 16) + '</button></div><div class="eg-fav"></div><div class="eg-body"></div></div>';
      const q = s => body.querySelector(s), addr = q('.eg-addr input');
      const favs = () => st.get('favs', DEF_FAV);
      /* 旧存档清理（只做一次）：收藏夹栏里只留哔哩哔哩和本机文件 */
      function migrate() {
        if (st.get('web.v', 0) >= 2) return;
        const f = st.get('favs', null);
        if (f) { const k = f.filter(z => isBili(z[1]) || /^file:/.test(z[1])); if (!k.some(z => isBili(z[1]))) k.unshift(['哔哩哔哩', BH]); st.set('favs', k); }
        st.set('web.v', 2);
      }
      /* 地址栏输入 → 地址：本机文件照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      const normalize = v => {
        v = String(v || '').trim(); if (!v) return BH;
        if (v === 'edge://settings' || /^about:blank$/i.test(v) || /^file:/.test(v)) return v;
        if (/^[a-z]:\\/i.test(v) && fs.exists(v)) return 'file:' + v;
        const B = bili();
        if (!B) return v;
        /* 开始菜单"搜索网页"传来的必应搜索地址 → 哔哩哔哩搜索（默认搜索引擎只有哔哩哔哩） */
        const bs = /^(?:https?:\/\/)?(?:www\.|cn\.)?bing\.com\/search\?(?:[^#]*&)?q=([^&#]*)/i.exec(v);
        if (bs) { let k = bs[1].replace(/\+/g, ' '); try { k = decodeURIComponent(k); } catch (e) {} return B.search(k); }
        return B.fromInput(v) || B.address(v);
      };
      function drawTabs() { q('.eg-tl').innerHTML = tabs.map(t => '<div class="ex-tab' + (t === cur ? ' on' : '') + '" data-id="' + t.id + '">' + (t.busy ? SPIN : isBili(t.url) ? bili().icon(16) : NS.icon('edge', 16)) + '<span>' + esc(t.title) + '</span><button class="ex-x" data-x="' + t.id + '">' + NS.gl('close', 10) + '</button></div>').join(''); }
      function drawFav() { q('.eg-fav').innerHTML = favs().map((f, i) => '<button data-f="' + i + '" data-tip="' + esc(f[1]) + '">' + NS.gl('star-f', 12) + esc(f[0]) + '</button>').join(''); }
      function errPage(u) {
        const h = bili() ? bili().hostOf(u) : u;
        return '<div class="eg-doc eg-err"><svg width="72" height="72" viewBox="0 0 72 72" style="display:block;margin-bottom:18px"><path d="M14 6h30l14 14v46H14z" fill="none" stroke="#8a8886" stroke-width="3" stroke-linejoin="round"/><path d="M44 6v14h14" fill="none" stroke="#8a8886" stroke-width="3" stroke-linejoin="round"/><circle cx="28" cy="36" r="2.6" fill="#8a8886"/><circle cx="44" cy="36" r="2.6" fill="#8a8886"/><path d="M27 52c5-6 13-6 18 0" fill="none" stroke="#8a8886" stroke-width="3" stroke-linecap="round"/></svg>' +
          '<h1 style="line-height:1.3">嗯… 无法访问此页面</h1><p>你的设备未连接到 Internet，无法连接到 <b>' + esc(h) + '</b>。目前只能访问哔哩哔哩。</p><p style="color:#605e5c">ERR_INTERNET_DISCONNECTED</p>' +
          '<p><button class="w11-btn" data-bili style="background:#0067c0;border-color:#0067c0;color:#fff">打开哔哩哔哩</button> <button class="w11-btn" data-a="reload">刷新</button></p></div>';
      }
      function load(t, url, noHist) {
        t.url = url; if (!noHist) { t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(url); t.hi = t.hist.length - 1; }
        const pane = t.el; if (pane.__bili) pane.__bili.destroy(); pane.innerHTML = ''; t.title = '新标签页'; t.busy = false;
        if (url === 'edge://settings') { sys.launch('settings', {}); load(t, BH, true); return; }
        if (isBili(url)) { t.title = bili().title(url); bili().render(pane, url, { spin: 'ring', color: '#0067c0', onLoading: v => { if (t.url === url && tabs.indexOf(t) >= 0) { t.busy = v; drawTabs(); } } }); }
        else if (/^file:/.test(url)) {
          const p = url.slice(5); let d = ''; try { d = fs.read(p); } catch (e) {} t.title = fs.basename(p);
          if (/^data:image/.test(d)) pane.innerHTML = '<div class="eg-img"><img src="' + d + '"></div>';
          else { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts allow-forms'); f.srcdoc = /\.html?$/i.test(p) ? lock(d) : '<pre style="font:14px Consolas,monospace;white-space:pre-wrap">' + esc(d) + '</pre>'; pane.appendChild(f); }
        } else if (/^about:blank$/i.test(url)) t.title = '空白页';
        else { pane.innerHTML = errPage(url); t.title = '无法访问此页面'; }
        if (t === cur) { addr.value = url; drawFav(); }
        drawTabs(); if (t === cur) api.setTitle(t.title + ' - Microsoft Edge');
      }
      function add(url) {
        const t = { id: ++n, url: '', title: '新标签页', hist: [], hi: -1, el: document.createElement('div') }; t.el.className = 'eg-pane'; q('.eg-body').appendChild(t.el); tabs.push(t); select(t); load(t, url || BH);
      }
      function select(t) { cur = t; tabs.forEach(x => x.el.style.display = x === t ? '' : 'none'); addr.value = t.url; drawTabs(); drawFav(); api.setTitle(t.title + ' - Microsoft Edge'); }
      function closeTab(t) { const i = tabs.indexOf(t); tabs.splice(i, 1); if (t.el.__bili) t.el.__bili.destroy(); t.el.remove(); if (!tabs.length) return api.close(); if (cur === t) select(tabs[Math.max(0, i - 1)]); else drawTabs(); }
      const go = (v) => load(cur, normalize(v));
      addr.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { go(addr.value); addr.blur(); } };
      addr.onfocus = () => addr.select();
      body.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'), tb = e.target.closest('.ex-tab'), a = e.target.closest('[data-a]'), f = e.target.closest('[data-f]'), lk = e.target.closest('.eg-doc a');
        if (e.target.closest('[data-bili]')) go(BH);
        else if (lk) { e.preventDefault(); go(lk.getAttribute('href')); }
        else if (x) closeTab(tabs.find(t => t.id === +x.dataset.x)); else if (tb) select(tabs.find(t => t.id === +tb.dataset.id));
        else if (e.target.closest('.eg-add')) add();
        else if (f) go(favs()[+f.dataset.f][1]);
        else if (a) {
          const k = a.dataset.a;
          if (k === 'back' && cur.hi > 0) { cur.hi--; load(cur, cur.hist[cur.hi], true); } else if (k === 'fwd' && cur.hi < cur.hist.length - 1) { cur.hi++; load(cur, cur.hist[cur.hi], true); }
          else if (k === 'reload') load(cur, cur.url, true); else if (k === 'home') go(BH);
          else if (k === 'fav') { const all = favs(), i = all.findIndex(z => z[1] === cur.url); if (i >= 0) all.splice(i, 1); else all.push([cur.title.slice(0, 12), cur.url]); st.set('favs', all); drawFav(); }
          else if (k === 'menu') api.ui.menu([{ label: '新建标签页', key: 'Ctrl+T', action: () => add() }, { label: '关闭标签页', key: 'Ctrl+W', action: () => closeTab(cur) }, '-', { label: '设置', icon: 'settings', action: () => sys.launch('settings', {}) }, { label: '打开文件资源管理器', action: () => sys.launch('explorer', {}) }], { anchor: a, align: 'end' });
        }
      });
      api.win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 't') { e.preventDefault(); add(); } else if (e.ctrlKey && e.key.toLowerCase() === 'w') { e.preventDefault(); closeTab(cur); } else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); addr.focus(); } });
      biliReady().then(() => { migrate(); add(api.args.url ? normalize(api.args.url) : api.args.path ? 'file:' + api.args.path : BH); });
    }
  });
})();
