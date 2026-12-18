/* OSSim · Ubuntu —— Firefox：标题栏标签页、导航栏、file:// 浏览本地文件、设置页、离线错误页
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页 = 哔哩哔哩；其它任何网址 → "无法找到此网站"
   图标为原创风格化绘制，非 Mozilla 原版 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const FF_ICON = 'svg:' + NS.art.firefox();
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const lock = h => OSSim.web && OSSim.web.lockdown ? OSSim.web.lockdown(h) : h;

  NS.defineApp({
    id: 'firefox', name: 'Firefox', title: 'Mozilla Firefox', icon: FF_ICON, desc: '浏览万维网', keywords: ['browser', 'web', 'internet', 'firefox', '浏览器', 'liulanqi'],
    w: 1100, h: 700, minW: 480, minH: 320, winCls: 'ub-ff-win',
    actions: [{ label: '新建窗口', opts: { fresh: true } }, { label: '新建隐私窗口', opts: { fresh: true, private: true } }],
    render(body, api, opts) {
      const S = api.S, fs = api.fs;
      opts = opts || {};
      const tabs = [];
      let cur = null;
      api.win.el.classList.toggle('ub-ff-private', !!opts.private);
      api.hb.start.innerHTML = '<div class="ub-ff-tabs"></div><button class="ub-ff-newtab" title="打开新标签页">' + ui.ic('list-add') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-ff-alltabs" title="列出所有标签页">' + ui.ic('pan-down') + '</button>';
      body.innerHTML = '<div class="ub-ff-nav">' +
        '<button class="ub-ff-b" data-a="back" title="后退">' + ui.ic('go-previous') + '</button><button class="ub-ff-b" data-a="fwd" title="前进">' + ui.ic('go-next') + '</button><button class="ub-ff-b" data-a="reload" title="重新载入">' + ui.ic('view-refresh') + '</button>' +
        '<div class="ub-ff-url"><span class="ub-ff-site">' + ui.ic('globe') + '</span><input spellcheck="false" placeholder="在哔哩哔哩中搜索，或者输入网址"><button class="ub-ff-star" data-a="star" title="为此页加书签">' + ui.ic('non-starred') + '</button></div>' +
        '<button class="ub-ff-b" data-a="pocket" title="Pocket">' + ui.ic('bookmark-new') + '</button><button class="ub-ff-b" data-a="dl" title="下载">' + ui.ic('folder-download') + '</button><button class="ub-ff-b" data-a="acct" title="账户">' + ui.ic('avatar-default') + '</button><button class="ub-ff-b" data-a="menu" title="打开应用程序菜单">' + ui.ic('open-menu') + '</button></div>' +
        '<div class="ub-ff-progress"></div><div class="ub-ff-pages"></div>';
      /* 旧存档清理（只做一次）：书签里只留哔哩哔哩和本机文件，第一个是哔哩哔哩 */
      function migrate() {
        if ((S.set.ffWebV || 0) >= 2) return;
        const bm = (S.set.ffBookmarks || []).filter(u => u !== BH && (isBili(u) || /^file:/.test(u)));
        S.setOpt({ ffBookmarks: [BH].concat(bm), ffWebV: 2 });
      }
      const tabsEl = q('.ub-ff-tabs', api.hb.start), urlIn = q('.ub-ff-url input', body), pages = q('.ub-ff-pages', body), prog = q('.ub-ff-progress', body);

      function titleFor(url) {
        if (url === 'about:blank') return '新标签页';
        if (url === 'about:preferences') return '设置';
        if (isBili(url)) return bili().title(url);
        if (/^file:\/\//.test(url)) return decodeURI(url.slice(7)) || '/';
        return url.replace(/^\w+:\/*/, '').replace(/[/?#].*$/, '');
      }
      function addTab(url, bg) {
        const t = { url: url || BH, hist: [], fwd: [], el: h('<div class="ub-ff-page"></div>') };
        pages.appendChild(t.el);
        tabs.push(t);
        load(t, t.url, true);
        if (!bg) select(t);
        paintTabs();
        return t;
      }
      function select(t) { cur = t; tabs.forEach(x => x.el.classList.toggle('on', x === t)); paintTabs(); paintNav(); prog.className = 'ub-ff-progress' + (t.loading ? ' go' : ''); }
      function closeTab(t) {
        const i = tabs.indexOf(t); if (i < 0) return;
        tabs.splice(i, 1); clearTimeout(t.timer); if (t.el.__bili) t.el.__bili.destroy(); t.el.remove();
        if (!tabs.length) { api.close(); return; }
        if (cur === t) select(tabs[Math.min(i, tabs.length - 1)]); else paintTabs();
      }
      function paintTabs() {
        tabsEl.innerHTML = tabs.map((t, i) => '<div class="ub-ff-tab' + (t === cur ? ' on' : '') + '" data-i="' + i + '" title="' + esc(t.title) + '"><span class="fav">' + (t.loading ? ui.spinner(14) : isBili(t.url) ? bili().icon(16) : t.url.indexOf('about:') === 0 ? '<img src="' + ui.appIconUrl(FF_ICON) + '">' : /^file:/.test(t.url) ? ui.ic('text-x-generic') : ui.ic('globe')) + '</span><span class="tt">' + esc(t.title) + '</span><button class="x" title="关闭标签页">' + ui.ic('window-close') + '</button></div>').join('');
        api.win.setTitle((cur ? cur.title : '') + ' — Mozilla Firefox' + (opts.private ? '（隐私浏览）' : ''));
      }
      function paintNav() {
        if (!cur) return;
        urlIn.value = cur.url === 'about:blank' ? '' : cur.url;
        q('[data-a="back"]', body).disabled = !cur.hist.length;
        q('[data-a="fwd"]', body).disabled = !cur.fwd.length;
        q('.ub-ff-site', body).innerHTML = isBili(cur.url) ? bili().icon(16) : /^about:/.test(cur.url) ? '<img src="' + ui.appIconUrl(FF_ICON) + '">' : /^file:/.test(cur.url) ? ui.ic('text-x-generic') : ui.ic('dialog-information');
        const bm = (S.set.ffBookmarks || []).includes(cur.url);
        q('.ub-ff-star', body).innerHTML = ui.ic(bm ? 'starred' : 'non-starred');
        q('.ub-ff-star', body).classList.toggle('on', bm);
      }
      /* 地址栏输入 → 地址：本机文件照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function normalize(v) {
        v = String(v || '').trim();
        if (!v || /^about:(home|newtab)$/i.test(v)) return BH;
        if (/^about:(blank|preferences)$/i.test(v)) return v.toLowerCase();
        if (/^file:/.test(v)) return v;
        if (/^\//.test(v)) return 'file://' + v;
        const B = bili();
        return B ? B.fromInput(v) || B.address(v) : v;
      }
      function setLoading(t, v) {
        t.loading = v; paintTabs();
        if (t === cur) { prog.className = 'ub-ff-progress ' + (v ? 'go' : 'done'); paintNav(); }
      }
      function load(t, url, initial) {
        if (!initial && t.url !== url) { t.hist.push(t.url); t.fwd = []; }
        t.url = url; t.title = titleFor(url);
        clearTimeout(t.timer);
        if (t.el.__bili) t.el.__bili.destroy();
        if (/^about:|^file:/.test(url)) { t.loading = false; render(t); paintTabs(); if (t === cur) { paintNav(); prog.className = 'ub-ff-progress'; } return; }
        if (isBili(url)) {   // 真实网页：进度跟着 iframe 走
          t.el.innerHTML = '';
          bili().render(t.el, url, { spin: 'ring', color: '#e95420', onLoading: v => { if (t.url === url && tabs.indexOf(t) >= 0) setLoading(t, v); } });
          paintTabs(); if (t === cur) paintNav();
          return;
        }
        t.el.innerHTML = '<div class="ub-ff-blank"></div>';
        setLoading(t, true);
        t.timer = setTimeout(() => { render(t); setLoading(t, false); }, 900 + Math.random() * 600);
      }
      function render(t) {
        const u = t.url;
        if (u === 'about:blank') { t.el.innerHTML = ''; return; }
        if (u === 'about:preferences') return renderPrefs(t);
        if (/^file:\/\//.test(u)) return renderFile(t, decodeURI(u.slice(7)) || '/');
        const host = u.replace(/^\w+:\/*/, '').replace(/[/?#].*$/, '');
        t.title = '找不到服务器';
        t.el.innerHTML = '<div class="ub-ff-err"><div class="ill"><svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="4" opacity=".25"/><path d="M38 82c6-10 14-15 22-15s16 5 22 15" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".55"/><circle cx="46" cy="50" r="5" fill="currentColor" opacity=".55"/><circle cx="74" cy="50" r="5" fill="currentColor" opacity=".55"/></svg></div>' +
          '<div class="txt"><h1>嗯…无法找到此网站。</h1><p>我们无法连接至 <b>' + esc(host) + '</b> 的服务器。</p><p class="small">如果该地址正确，可以尝试：</p><ul><li>稍后再试。</li><li>检查您的网络连接。</li><li>如果您连接至防火墙之后，请检查 Firefox 有访问网络的权限。</li></ul>' +
          '<p class="small dim">这台计算机没有连接到互联网，目前只能访问哔哩哔哩。</p><div style="display:flex;justify-content:flex-end;gap:10px"><button class="ub-ff-btn" data-go-bili style="float:none;margin:0">打开哔哩哔哩</button><button class="ub-ff-btn" data-retry style="float:none;margin:0">重试</button></div></div></div>';
        q('[data-retry]', t.el).addEventListener('click', () => load(t, t.url, true));
        q('[data-go-bili]', t.el).addEventListener('click', () => load(t, BH));
      }
      function renderFile(t, p) {
        const st = fs.stat(p);
        if (!st) { t.el.innerHTML = '<div class="ub-ff-err"><div class="txt"><h1>未找到文件</h1><p>Firefox 无法找到 ' + esc(p) + ' 文件。</p><ul><li>请检查文件名的大小写或其他输入错误。</li><li>请检查文件是否已被移动、更名或删除。</li></ul></div></div>'; return; }
        if (st.isDir) {
          const list = fs.list(p, null, { hidden: false });
          t.el.innerHTML = '<div class="ub-ff-dir"><h1>' + esc(p) + ' 的索引</h1>' + (p !== '/' ? '<p><a data-p="' + esc(fs.dirname(p)) + '">⤴ 上一级目录</a></p>' : '') +
            '<table><tr><th>名称</th><th>大小</th><th>最后修改</th></tr>' + list.map(s => '<tr><td><a data-p="' + esc(s.path) + '">' + (s.isDir ? '📁 ' : '📄 ') + esc(s.name) + (s.isDir ? '/' : '') + '</a></td><td>' + (s.isDir ? '' : ui.fmtSize(s.size)) + '</td><td>' + OSSim.u.fmtDate(new Date(s.mtime), 'YYYY/M/D HH:mm:ss') + '</td></tr>').join('') + '</table></div>';
          qa('a[data-p]', t.el).forEach(a => a.addEventListener('click', () => load(t, 'file://' + a.getAttribute('data-p'))));
          return;
        }
        const data = fs.read(p);
        const img = /^image\//.test(st.mime) ? NS.imageSrc(data) : null;
        if (img) { t.el.innerHTML = '<div class="ub-ff-img"><img src="' + img + '"></div>'; return; }
        if (/html/.test(st.mime)) { t.el.innerHTML = '<iframe class="ub-ff-frame" sandbox></iframe>'; q('iframe', t.el).srcdoc = lock(data); return; }
        t.el.innerHTML = '<pre class="ub-ff-text"></pre>';
        q('pre', t.el).textContent = data;
      }
      function renderPrefs(t) {
        t.el.innerHTML = '<div class="ub-ff-prefs"><div class="side"><div class="it on">' + ui.ic('emblem-system') + '常规</div><div class="it">' + ui.ic('user-home') + '主页</div><div class="it">' + ui.ic('system-search') + '搜索</div><div class="it">' + ui.ic('dialog-password') + '隐私与安全</div><div class="it">' + ui.ic('globe') + '同步</div></div>' +
          '<div class="main"><h1>常规</h1><h2>启动</h2><label><span class="ub-check on"></span>打开先前的窗口和标签页</label><label><span class="ub-check"></span>启动时检查 Firefox 是否为您的默认浏览器</label>' +
          '<h2>语言与外观</h2><p>网站外观：<span class="ub-pill-tag">自动</span>　<span class="ub-pill-tag">浅色</span>　<span class="ub-pill-tag">深色</span></p><p>默认字体：Ubuntu Sans　大小：16</p>' +
          '<h2>默认搜索引擎</h2><p>哔哩哔哩</p>' +
          '<h2>Firefox 更新</h2><p>Firefox 由 Snap 软件包管理，会自动更新。版本 132.0.2（BiliBiliOS 模拟）</p></div></div>';
        qa('label', t.el).forEach(l => l.addEventListener('click', () => q('.ub-check', l).classList.toggle('on')));
      }

      /* ---------- 交互 ---------- */
      tabsEl.addEventListener('click', e => {
        const tb = e.target.closest('.ub-ff-tab'); if (!tb) return;
        const t = tabs[+tb.getAttribute('data-i')];
        if (e.target.closest('.x')) closeTab(t); else select(t);
      });
      tabsEl.addEventListener('auxclick', e => { const tb = e.target.closest('.ub-ff-tab'); if (tb && e.button === 1) closeTab(tabs[+tb.getAttribute('data-i')]); });
      tabsEl.addEventListener('dblclick', e => e.stopPropagation());
      q('.ub-ff-newtab', api.hb.start).addEventListener('click', () => addTab());
      q('.ub-ff-alltabs', api.hb.end).addEventListener('click', e => api.menu(tabs.map(t => ({ label: t.title, checked: t === cur, action: () => select(t) })), { anchor: e.currentTarget, side: 'bottom', align: 'end', gap: 4 }));
      urlIn.addEventListener('focus', () => setTimeout(() => urlIn.select(), 0));
      urlIn.addEventListener('keydown', e => { if (e.key === 'Enter') { load(cur, normalize(urlIn.value)); urlIn.blur(); } if (e.key === 'Escape') { paintNav(); urlIn.blur(); } });
      body.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'back' && cur.hist.length) { cur.fwd.push(cur.url); const u = cur.hist.pop(); load(cur, u, true); }
        else if (a === 'fwd' && cur.fwd.length) { cur.hist.push(cur.url); load(cur, cur.fwd.pop(), true); }
        else if (a === 'reload') load(cur, cur.url, true);
        else if (a === 'star') { let bm = (S.set.ffBookmarks || []).slice(); bm = bm.includes(cur.url) ? bm.filter(x => x !== cur.url) : bm.concat(cur.url); S.setOpt('ffBookmarks', bm); paintNav(); api.toast(bm.includes(cur.url) ? '已添加书签' : '已移除书签'); }
        else if (a === 'dl') api.menu([{ label: '没有下载项', disabled: true }, { sep: true }, { label: '显示所有下载', action: () => api.openFolder(NS.HOME + '/下载') }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
        else if (a === 'acct') api.menu([{ label: '登录以同步', disabled: true }, { label: '（未连接到互联网）', disabled: true }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
        else if (a === 'pocket') api.toast('Pocket 需要网络连接');
        else if (a === 'menu') api.menu([
          { label: '新建标签页', accel: 'Ctrl+T', action: () => addTab() },
          { label: '新建窗口', accel: 'Ctrl+N', action: () => api.launch('firefox', { fresh: true }) },
          { label: '新建隐私窗口', accel: 'Shift+Ctrl+P', action: () => api.launch('firefox', { fresh: true, private: true }) },
          { sep: true },
          { label: '书签', submenu: (S.set.ffBookmarks || []).length ? S.set.ffBookmarks.map(u => ({ label: titleFor(u), action: () => load(cur, u) })) : [{ label: '（空）', disabled: true }] },
          { label: '历史', submenu: cur.hist.slice(-8).reverse().map(u => ({ label: titleFor(u), action: () => load(cur, u) })).concat([{ label: '清除最近的历史记录…', action: () => { tabs.forEach(t => { t.hist = []; t.fwd = []; }); paintNav(); } }]) },
          { label: '下载', accel: 'Shift+Ctrl+Y', action: () => api.openFolder(NS.HOME + '/下载') },
          { sep: true },
          { label: '打开文件…', accel: 'Ctrl+O', action: () => NS.fileChooser(api, { mode: 'open', dir: NS.HOME }).then(p => { if (p) load(cur, 'file://' + p); }) },
          { label: '缩放', disabled: true, accel: '100%' },
          { label: '设置', action: () => load(cur, 'about:preferences') },
          { sep: true },
          { label: '帮助', submenu: [{ label: '关于 Firefox', action: () => api.alert({ title: '关于 Mozilla Firefox', body: '132.0.2（64 位）snap 版\n\n本窗口为 BiliBiliOS 界面复刻；图标为风格化重绘。\nFirefox 和 Firefox 标志是 Mozilla 基金会的商标。' }) }] },
          { label: '退出', accel: 'Ctrl+Q', action: () => api.close() }
        ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (e.ctrlKey && k === 't') { e.preventDefault(); addTab(); }
        else if (e.ctrlKey && k === 'w') { e.preventDefault(); closeTab(cur); }
        else if (e.ctrlKey && k === 'l') { e.preventDefault(); urlIn.focus(); }
        else if (k === 'f5' || (e.ctrlKey && k === 'r')) { e.preventDefault(); load(cur, cur.url, true); }
        else if (e.altKey && k === 'arrowleft') q('[data-a="back"]', body).click();
      });
      api.win.reopen = o => { if (o && o.url) addTab(normalize(o.url)); };
      biliReady().then(() => { migrate(); addTab(opts.url ? normalize(opts.url) : BH); });
    }
  });
})();
