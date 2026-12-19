/* ===========================================================
   Win7 · Internet Explorer 8
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；本机文件（file:///）照常打开；
   其它任何网址 → "Internet Explorer 无法显示该网页"
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const BILI_ICO = '<svg width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" rx="4" fill="#fb7299"/><rect x="3" y="5" width="10" height="7.5" rx="2" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M5.5 2.8l1.6 1.8M10.5 2.8L8.9 4.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><path d="M7 7.2v3l2.6-1.5z" fill="#fff"/></svg>';

  const PAGE_IE = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 1.5h7l3 3v10H3z" fill="#fff" stroke="#7a8796"/><path d="M11.3 11.4A3.3 3.3 0 1 1 11.8 8.8H6" stroke="#2a8be0" stroke-width="1.6" fill="none"/></svg>';
  const STAR = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1.2l2 4.3 4.6.5-3.4 3.2.9 4.6L8 11.5l-4.1 2.3.9-4.6L1.4 6l4.6-.5z" fill="#ffd42a" stroke="#b07d00" stroke-width=".8" stroke-linejoin="round"/></svg>';
  const HOUSE = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8L8 2.5 14 8" stroke="#3b5a82" stroke-width="1.5" fill="none"/><path d="M4 7.5V14h3v-3.5h2V14h3V7.5" fill="#f0c25a" stroke="#8a6a20"/></svg>';
  /* 标签页上的加载转圈（IE8 的蓝色小圆圈） */
  const SPIN = '<span style="display:inline-block;width:12px;height:12px;margin:2px;box-sizing:border-box;border-radius:50%;border:2px solid #c5d7ee;border-top-color:#2a8be0;animation:obs-r .8s linear infinite;vertical-align:top"></span>';

  /* ---------- 页面 ---------- */
  function errorPage() {
    return '<div class="iep-err"><div class="iep-eh">' + NS.DLG_ICONS.info.replace('width="32" height="32"', 'width="40" height="40"') + '<h1>Internet Explorer 无法显示该网页</h1></div>' +
      '<div class="iep-eb"><p><b>最可能的原因是:</b></p><ul><li>未连接到 Internet。</li><li>该网站遇到了问题。</li><li>在地址中可能存在键入错误。</li></ul>' +
      '<p><b>您可以尝试以下操作:</b></p><ul class="tries"><li><a data-act="diag">诊断连接问题</a></li><li><a data-act="more">更多信息</a></li></ul>' +
      '<p><button data-u="' + BH + '" style="min-width:110px;padding:3px 14px">打开哔哩哔哩</button></p></div></div>';
  }
  function filePage(sys, path) {
    const fs = sys.fs;
    if (!fs.exists(path)) return null;
    if (fs.isDir(path)) {
      const items = fs.list(path);
      return '<div class="iep-art"><h1>' + esc(fs.display(path)) + ' 的索引</h1><ul class="iep-dir">' + (fs.dirname(path) !== path ? '<li><a href="file:///' + fs.dirname(path).replace(/\\/g, '/') + '">[上级目录]</a></li>' : '') +
        items.map(s => '<li>' + NS.icon(NS.files.iconOf(s, fs), 16) + '<a href="file:///' + s.path.replace(/\\/g, '/') + '">' + esc(s.name) + '</a></li>').join('') + '</ul></div>';
    }
    const d = fs.read(path), st = fs.stat(path);
    if (/^data:image/.test(d)) return '<div class="iep-img"><img src="' + d + '"></div>';
    if (/^html?$/.test(st.ext)) return '<div class="iep-raw">' + (OSSim.web && OSSim.web.scrub ? OSSim.web.scrub(d) : d.replace(/<script[\s\S]*?<\/script>/gi, '')) + '</div>';
    return '<pre class="iep-pre">' + esc(d) + '</pre>';
  }

  function render(body, api) {
    const { sys, win } = api;
    const store = sys.store;
    let tabs = [], cur = null;
    body.innerHTML = '<div class="ie"><div class="ie-top" data-drag>' +
      '<div class="ex-nb"><button class="ex-orb ex-back" data-tip="后退"></button><button class="ex-orb ex-fwd" data-tip="前进"></button></div>' +
      '<div class="ie-addr"><span class="ie-pi">' + PAGE_IE + '</span><input class="ie-url" spellcheck="false"><button class="ie-ab ie-go" data-tip="转到">→</button><button class="ie-ab ie-ref" data-tip="刷新 (F5)">' + NS.REFRESH_SVG + '</button><button class="ie-ab ie-stop" data-tip="停止 (Esc)">✕</button></div>' +
      '<div class="ie-search"><input placeholder="哔哩哔哩" spellcheck="false"><span>' + NS.SEARCH_SVG + '</span></div></div>' +
      '<div class="ie-mid" data-drag><div class="ie-fav"><span class="ie-fb ie-favbtn">' + STAR + '收藏夹</span><span class="ie-fb ie-addfav" data-tip="添加到收藏夹栏">' + STAR.replace('#ffd42a', '#7fd36a').replace('#b07d00', '#2a7a1c') + '</span><span class="ie-fb" data-u="' + BH + '">' + BILI_ICO + '哔哩哔哩</span></div>' +
      '<div class="ie-tabrow"><div class="ie-tabs"></div><div class="ie-cmds"><span class="ie-c ie-home" data-tip="主页 (Alt+M)">' + HOUSE + '<i class="dd"></i></span><span class="ie-c" data-c="print">打印 <i class="dd"></i></span><span class="ie-c" data-c="page">页面(P) <i class="dd"></i></span><span class="ie-c" data-c="safety">安全(S) <i class="dd"></i></span><span class="ie-c" data-c="tools">工具(O) <i class="dd"></i></span><span class="ie-c" data-c="help">' + NS.HELP_SVG + '<i class="dd"></i></span></div></div></div>' +
      '<div class="ie-view w7-cl"><div class="ie-pages"></div><div class="ie-sb"><span class="ie-st">完成</span><span class="ie-zone">' + NS.icon('network', 16) + 'Internet | 保护模式: 启用</span><span class="ie-zoom">🔍 100% ▾</span></div></div></div>';
    const q = s => body.querySelector(s);
    api.drag(q('.ie-top')); api.drag(q('.ie-mid'));
    const urlIn = q('.ie-url'), pages = q('.ie-pages');
    /* 主页 = 控制面板"Internet 选项"里的 ie.home */
    const home = () => store.get('ie.home', BH) || BH;
    /* 旧存档清理（只做一次）：主页、历史、收藏夹里只留哔哩哔哩和本机文件，其它网站的快捷方式删掉；收藏夹和收藏夹栏里放"哔哩哔哩" */
    function migrate() {
      if (store.get('ie.webv', 0) >= 2) return;
      const fs = sys.fs, keep = u => isBili(u) || /^(file:|[a-z]:\\|about:blank$)/i.test(String(u || '').trim());
      if (!keep(store.get('ie.home', BH))) store.set('ie.home', BH);
      store.set('ie.history', (store.get('ie.history', []) || []).filter(keep));
      const clean = d => { try { fs.list(d).forEach(s => { if (s.isDir) clean(s.path); else if (s.ext === 'url') { const m = /URL=(.*)/i.exec(String(fs.read(s.path) || '')); if (!m || !keep(m[1].trim())) fs.rm(s.path); } }); } catch (e) {} };
      clean(sys.F.P.favorites); if (sys.F.P.links) clean(sys.F.P.links);
      const fav = sys.F.P.favorites, put = d => { try { if (fs.isDir(d) && !fs.exists(d + '\\哔哩哔哩.url')) fs.write(d + '\\哔哩哔哩.url', '[InternetShortcut]\r\nURL=' + BH + '\r\n'); } catch (e) {} };
      put(fav); put(fav + '\\收藏夹栏');
      store.set('ie.webv', 2);
    }

    /* 地址栏输入 → 地址：本机路径/文件照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
    function norm(u) {
      u = String(u || '').trim();
      if (!u) return home();
      if (/^about:/i.test(u)) return u.toLowerCase() === 'about:home' ? home() : u.toLowerCase();
      if (/^[a-z]:\\/i.test(u) || /^[a-z]:$/i.test(u)) return 'file:///' + u.replace(/\\/g, '/');
      if (/^file:/i.test(u)) return u;
      const B = bili();
      return B ? B.fromInput(u) || B.address(u, 'http://') : u;
    }
    function content(u) {
      if (isBili(u)) return { title: bili().title(u), bili: true };
      if (u === 'about:blank') return { title: '空白页', html: '' };
      if (/^file:\/\/\//i.test(u)) {
        let path = u.replace(/^file:\/\/\//i, ''); try { path = decodeURIComponent(path); } catch (e) {}
        path = path.replace(/\//g, '\\');
        const html = filePage(sys, path);
        if (html) return { title: path.split('\\').pop() || path, html };
      }
      return { title: '无法显示该网页', html: errorPage(), err: true };
    }
    function newTab(u) {
      const t = { id: 't' + Math.random().toString(36).slice(2, 7), hist: [], hi: -1, title: '', el: document.createElement('div') };
      t.el.className = 'ie-page';
      pages.appendChild(t.el);
      tabs.push(t); select(t); nav(u || home());
      return t;
    }
    function select(t) {
      cur = t; tabs.forEach(x => { x.el.style.display = x === t ? '' : 'none'; });
      drawTabs(); syncUI();
    }
    function closeTab(t) {
      if (tabs.length === 1) { win.close(); return; }
      const i = tabs.indexOf(t); tabs.splice(i, 1); clearTimeout(t.timer); if (t.el.__bili) t.el.__bili.destroy(); t.el.remove();
      if (cur === t) select(tabs[Math.max(0, i - 1)]); else drawTabs();
    }
    function drawTabs() {
      q('.ie-tabs').innerHTML = tabs.map(t => '<div class="ie-tab' + (t === cur ? ' on' : '') + '" data-t="' + t.id + '"><span class="ie-ti">' + (t.busy ? SPIN : t.bili ? BILI_ICO : PAGE_IE) + '</span><span class="ie-tt">' + esc(t.title || '正在连接...') + '</span><i class="ie-tx" data-tip="关闭选项卡 (Ctrl+W)">✕</i></div>').join('') + '<div class="ie-tab ie-newtab" data-tip="新选项卡 (Ctrl+T)"></div>';
    }
    function syncUI() {
      if (!cur) return;
      urlIn.value = cur.hist[cur.hi] || '';
      q('.ex-back').disabled = cur.hi <= 0; q('.ex-fwd').disabled = cur.hi >= cur.hist.length - 1;
      q('.ie-pi').innerHTML = cur.bili ? BILI_ICO : PAGE_IE;
      q('.ie-st').textContent = cur.busy ? '正在等待 ' + (urlIn.value.replace(/^\w+:\/\//, '').split('/')[0] || '') + '...' : '完成';
      win.setTitle((cur.title || '空白页') + ' - Windows Internet Explorer');
    }
    function setBusy(t, v) { t.busy = v; drawTabs(); if (t === cur) syncUI(); }
    function load(t, u) {
      const c = content(u);
      clearTimeout(t.timer);
      if (t.el.__bili) t.el.__bili.destroy();
      t.bili = !!c.bili; t.title = c.title; t.el.scrollTop = 0;
      if (c.bili) {   // 真实网页：进度跟着 iframe 走
        t.el.innerHTML = '';
        bili().render(t.el, u, { spin: 'ring', color: '#2a8be0', onLoading: v => { if (tabs.indexOf(t) >= 0) setBusy(t, v); } });
        drawTabs(); if (t === cur) syncUI();
        return;
      }
      t.el.innerHTML = '<div class="iep-loading"></div>';
      setBusy(t, true);
      t.timer = api.timeout(() => { t.el.innerHTML = c.html; setBusy(t, false); }, c.err ? 500 + Math.random() * 300 : 160 + Math.random() * 220);
    }
    function nav(u, t) {
      t = t || cur; u = norm(u);
      t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(u); t.hi = t.hist.length - 1;
      if (isBili(u) || /^file:/i.test(u)) { const h = store.get('ie.history', []); h.unshift(u); store.set('ie.history', Array.from(new Set(h)).slice(0, 30)); }
      load(t, u); if (t === cur) syncUI();
    }
    q('.ex-back').onclick = () => { if (cur.hi > 0) { cur.hi--; load(cur, cur.hist[cur.hi]); syncUI(); } };
    q('.ex-fwd').onclick = () => { if (cur.hi < cur.hist.length - 1) { cur.hi++; load(cur, cur.hist[cur.hi]); syncUI(); } };
    q('.ie-ref').onclick = () => load(cur, cur.hist[cur.hi]);
    q('.ie-go').onclick = () => nav(urlIn.value);
    q('.ie-stop').onclick = () => { if (cur) { clearTimeout(cur.timer); if (!cur.bili && cur.busy) cur.el.innerHTML = ''; setBusy(cur, false); } };
    urlIn.addEventListener('keydown', e => { if (e.key === 'Enter') { nav(urlIn.value); urlIn.blur(); } if (e.key === 'Escape') syncUI(); });
    urlIn.addEventListener('focus', () => setTimeout(() => urlIn.select(), 0));
    /* 搜索框：搜索提供程序只有"哔哩哔哩" */
    const sIn = q('.ie-search input');
    const doSearch = () => { const v = sIn.value.trim(); if (v && bili()) nav(bili().search(v)); };
    sIn.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
    q('.ie-search span').onclick = doSearch;
    q('.ie-tabs').addEventListener('click', e => {
      const tb = e.target.closest('.ie-tab'); if (!tb) return;
      if (tb.classList.contains('ie-newtab')) { newTab(BH); return; }
      const t = tabs.find(x => x.id === tb.getAttribute('data-t'));
      if (e.target.closest('.ie-tx')) closeTab(t); else select(t);
    });
    q('.ie-tabs').addEventListener('auxclick', e => { if (e.button === 1) { const tb = e.target.closest('.ie-tab[data-t]'); if (tb) closeTab(tabs.find(x => x.id === tb.getAttribute('data-t'))); } });
    pages.addEventListener('click', e => {
      const b = e.target.closest('button[data-u]'); if (b) { nav(b.getAttribute('data-u')); return; }
      const a = e.target.closest('a');
      if (a) {
        e.preventDefault();
        if (a.getAttribute('data-dl')) { NS.ieDownload(api, a.getAttribute('data-dl')); return; }
        const act = a.getAttribute('data-act');
        if (act === 'diag') { api.msg({ title: 'Windows 网络诊断', icon: 'warn', inst: '检测到问题', text: '此计算机没有连接到 Internet。\n\n目前只能访问哔哩哔哩 (www.bilibili.com)。' }); return; }
        if (act === 'more') { api.msg({ title: 'Internet Explorer', icon: 'info', inst: '无法显示该网页', text: '此计算机没有连接到 Internet，Internet Explorer 只能打开哔哩哔哩和本机上的文件。' }); return; }
        const href = a.getAttribute('href'); if (!href) return;
        if (e.ctrlKey) newTab(href); else nav(href);
      }
    });
    /* 收藏夹 */
    function favs() {
      const list = []; const dir = sys.F.P.favorites;
      try { sys.fs.walk(dir, s => { if (!s.isDir && s.ext === 'url') { const m = /URL=(.*)/i.exec(sys.fs.read(s.path) || ''); list.push({ name: NS.files.stripExt(s.name), url: m ? m[1].trim() : '' }); } }); } catch (e) {}
      /* 同名同地址只列一次；哔哩哔哩排第一 */
      return list.filter((f, i) => list.findIndex(g => g.name === f.name && g.url === f.url) === i).sort((a, b) => (/bilibili\.com/.test(b.url) ? 1 : 0) - (/bilibili\.com/.test(a.url) ? 1 : 0));
    }
    q('.ie-favbtn').onclick = e => sys.ui.menu([{ label: '添加到收藏夹...', action: addFav }, '-'].concat(favs().map(f => ({ label: f.name, icon: /bilibili\.com/.test(f.url) ? BILI_ICO : PAGE_IE, action: () => nav(f.url) }))).concat(['-', { header: '历史记录' }]).concat(store.get('ie.history', []).slice(0, 8).map(u => ({ label: u, action: () => nav(u) }))), { anchor: e.currentTarget });
    function addFav() {
      const u = cur.hist[cur.hi]; if (!u) return;
      const name = (cur.title || '网页').replace(/[\\/:*?"<>|]/g, '');
      sys.fs.write(sys.F.P.favorites + '\\' + name + '.url', '[InternetShortcut]\r\nURL=' + u + '\r\n');
      api.msg({ title: '添加收藏', icon: 'info', text: '已将“' + name + '”添加到收藏夹。' });
    }
    q('.ie-addfav').onclick = addFav;
    q('.ie-fav').addEventListener('click', e => { const f = e.target.closest('[data-u]'); if (f) nav(f.getAttribute('data-u')); });
    q('.ie-home').onclick = e => { if (e.target.closest('.dd')) sys.ui.menu([{ label: '哔哩哔哩', action: () => nav(BH) }, '-', { label: '添加或更改主页...', action: () => sys.launch('control', { page: 'inetopt' }) }], { anchor: e.currentTarget }); else nav(home()); };
    q('.ie-cmds').addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); if (!c) return;
      const k = c.getAttribute('data-c');
      const menus = {
        print: [{ label: '打印(P)...', action: () => api.msg({ title: '打印', icon: 'warn', text: '未安装打印机。' }) }, { label: '打印预览(V)...' }, { label: '页面设置(U)...' }],
        page: [{ label: '新建窗口(N)', key: 'Ctrl+N', action: () => sys.launch('ie') }, '-', { label: '另存为(A)...', action: savePage }, '-', { label: '缩放(Z)', sub: [{ label: '放大(I)', action: () => zoom(1.1) }, { label: '缩小(O)', action: () => zoom(1 / 1.1) }, '-', { label: '100%', action: () => zoom(0) }] }, { label: '文字大小(X)', sub: [{ label: '最大' }, { label: '较大' }, { label: '中', radio: true, checked: true }, { label: '较小' }, { label: '最小' }] }, '-', { label: '查看源文件(C)', action: () => { const blob = cur.bili ? '<!-- ' + cur.hist[cur.hi] + ' -->' : cur.el.innerHTML; const p = 'C:\\Windows\\Temp\\源文件.htm'; sys.fs.write(p, blob); sys.launch('notepad', { path: p }); } }],
        safety: [{ label: '删除浏览的历史记录(D)...', action: () => { store.set('ie.history', []); api.msg({ icon: 'info', text: '已删除浏览的历史记录。' }); } }, { label: 'InPrivate 浏览(I)', key: 'Ctrl+Shift+P' }, '-', { label: 'SmartScreen 筛选器(T)', sub: [{ label: '检查此网站(C)' }] }],
        tools: [{ label: '弹出窗口阻止程序(P)', sub: [{ label: '关闭弹出窗口阻止程序' }] }, { label: '管理加载项(M)' }, '-', { label: 'Internet 选项(O)', action: () => sys.launch('control', { page: 'inetopt' }) }],
        help: [{ label: 'Internet Explorer 帮助(I)', key: 'F1', action: () => sys.launch('help') }, '-', { label: '关于 Internet Explorer(A)', action: () => api.msg({ title: '关于 Internet Explorer', icon: 'info', inst: 'Windows Internet Explorer 8', text: '版本: 8.0.7601.17514\n\n界面复刻学习作品，与 Microsoft 无关。' }) }]
      };
      sys.ui.menu(menus[k], { anchor: c });
    });
    let zf = 1;
    function zoom(f) { zf = f ? Math.max(0.5, Math.min(3, zf * f)) : 1; pages.style.zoom = zf; q('.ie-zoom').textContent = '🔍 ' + Math.round(zf * 100) + '% ▾'; }
    q('.ie-zoom').onclick = () => zoom(zf >= 1.5 ? 0 : 1.25);
    function savePage() {
      sys.ui.fileDialog({ mode: 'save', title: '保存网页', owner: win, dir: sys.F.P.docs, name: (cur.title || '网页') + '.htm', filters: [{ name: '网页，仅 HTML (*.htm;*.html)', ext: ['htm', 'html'] }] })
        .then(p => { if (p) sys.fs.write(p, '<!DOCTYPE html><meta charset="utf-8"><title>' + esc(cur.title) + '</title>' + (cur.bili ? '' : cur.el.innerHTML)); });
    }
    body.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (e.ctrlKey && k === 't') { e.preventDefault(); newTab(BH); }
      else if (e.ctrlKey && k === 'w') { e.preventDefault(); closeTab(cur); }
      else if (e.ctrlKey && k === 'd') { e.preventDefault(); addFav(); }
      else if (e.key === 'F5') { e.preventDefault(); load(cur, cur.hist[cur.hi]); }
      else if (e.altKey && e.key === 'ArrowLeft') q('.ex-back').click();
      else if (e.altKey && e.key === 'ArrowRight') q('.ex-fwd').click();
      else if (e.altKey && k === 'd') { e.preventDefault(); urlIn.focus(); }
    });
    biliReady().then(() => { migrate(); newTab(api.args.url || (api.args.path ? 'file:///' + api.args.path.replace(/\\/g, '/') : home())); });
    win.ieOpen = u => newTab(u);
  }

  NS.defineApp({
    id: 'ie', name: 'Internet Explorer', icon: 'ie', exe: 'iexplore', keywords: 'ie internet explorer 浏览器 上网', w: 920, h: 620, minW: 420, minH: 300, glass: true,
    title: '空白页 - Windows Internet Explorer', render,
    jump(sys) {
      const h = sys.store.get('ie.history', []).slice(0, 6);
      return [{ header: '历史记录', empty: '（无）', items: h.map(u => ({ label: u, icon: 'file-html', action: () => sys.launch('ie', { url: u }) })) },
        { header: '任务', items: [{ label: '打开新选项卡', icon: 'ie', action: () => sys.launch('ie', { url: BH }) }, { label: '启动 InPrivate 浏览', icon: 'ie', action: () => sys.launch('ie', {}) }] }];
    }
  });
})();
