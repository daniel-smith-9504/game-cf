/* ===========================================================
   macOS 应用 · Safari 浏览器：起始页、标签页、地址栏、本机文件、未接入互联网页
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页 = 哔哩哔哩；其它任何网址 → "你未接入互联网"
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, uid } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const lock = h => OSSim.web && OSSim.web.lockdown ? OSSim.web.lockdown(h) : h;

  const FAVS = [['哔哩哔哩', BH, '#fb7299', 'b']];
  const tile = f => '<div class="sf-fav" data-url="' + esc(f[1]) + '"><i style="background:' + f[2] + ';color:#fff">' + esc(f[3]) + '</i><span>' + esc(f[0]) + '</span></div>';

  NS.defineApp({
    id: 'safari', name: 'Safari浏览器', icon: 'safari', bundle: 'Safari浏览器.app', procName: 'Safari', keywords: 'safari 浏览器 browser 网页',
    titlebar: 'toolbar', w: 1000, h: 640, minW: 520, minH: 300,
    about: { version: '18.1', build: '20619.2.8.11.10' },
    menus(api, S) {
      const B = api.sf, has = !!(B && api.win);
      return [
        { title: '文件', items: [
          { label: '新建窗口', key: '⌘N', action: () => S.openWindow('safari', {}) }, { label: '新建无痕浏览窗口', key: '⇧⌘N', action: () => S.openWindow('safari', { private: true }) },
          { label: '新建标签页', key: '⌘T', disabled: !has, action: () => B.newTab() }, { label: '打开位置…', key: '⌘L', disabled: !has, action: () => B.focusAddr() }, '-',
          { label: '关闭窗口', key: '⇧⌘W', disabled: !has, action: () => api.close() }, { label: '关闭标签页', key: '⌘W', disabled: !has, action: () => B.closeTab() }, '-',
          { label: '共享', disabled: !has }, { label: '导出为 PDF…', disabled: true }, { label: '打印…', key: '⌘P', disabled: true }
        ] },
        S.stdEditMenu(['-', { label: '查找', sub: [{ label: '查找…', key: '⌘F', disabled: true }] }]),
        { title: '显示', items: [
          { label: '显示标签页概览', key: '⇧⌘\\', disabled: true }, { label: has && B.sidebar ? '隐藏边栏' : '显示边栏', key: '⇧⌘L', disabled: !has, action: () => B.toggleSidebar() }, '-',
          { label: '停止', key: '⌘.', disabled: !has }, { label: '重新载入页面', key: '⌘R', disabled: !has, action: () => B.reload() }, '-',
          { label: '实际大小', key: '⌘0', disabled: !has, action: () => B.zoom(0) }, { label: '放大', key: '⌘+', disabled: !has, action: () => B.zoom(1) }, { label: '缩小', key: '⌘-', disabled: !has, action: () => B.zoom(-1) }
        ] },
        { title: '历史记录', items: [
          { label: '显示所有历史记录', key: '⌘Y', disabled: true }, '-',
          { label: '后退', key: '⌘[', disabled: !has, action: () => B.back() }, { label: '前进', key: '⌘]', disabled: !has, action: () => B.fwd() }, { label: '主页', key: '⇧⌘H', disabled: !has, action: () => B.go(BH) }, { label: '起始页', disabled: !has, action: () => B.go('') }, '-',
          ...((S.ctx.store.get('sfHistory', []) || []).slice(0, 8).map(x => ({ label: x.t || x.u, action: () => has ? B.go(x.u) : S.openApp('safari', { url: x.u }) }))), '-', { label: '清除历史记录…', action: () => S.ctx.store.set('sfHistory', []) }
        ] },
        { title: '书签', items: [{ label: '显示书签', key: '⌥⌘B', disabled: true }, { label: '添加书签…', key: '⌘D', disabled: !has, action: () => api.notify({ title: '已添加书签', body: B.tab().title || '起始页' }) }, '-', { header: '个人收藏' }, ...FAVS.map(f => ({ label: f[0], action: () => has ? B.go(f[1]) : S.openApp('safari', { url: f[1] }) }))] }
      ];
    },
    render(body, api) {
      const S = api.shell, a = api.args || {};
      const B = api.sf = { tabs: [], cur: null, sidebar: false, z: 1, priv: !!a.private };
      if (B.priv) api.el.classList.add('sf-private');
      api.toolbar.innerHTML = '<button class="mx-tbtn" data-a="sb" title="显示边栏">' + NS.sym('sidebar-left') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
        '<div class="mx-tgroup"><button class="mx-tbtn" data-a="back">' + NS.sym('nav-back') + '</button><button class="mx-tbtn" data-a="fwd">' + NS.sym('nav-fwd') + '</button></div>' +
        '<span class="mx-spacer"></span><div class="sf-addr"><span class="sf-addr-ic">' + NS.symSvg('shield', 13) + '</span><input placeholder="搜索或输入网站名称" spellcheck="false"><span class="sf-addr-txt"></span><button class="sf-reload" data-a="reload">' + NS.symSvg('reload', 13) + '</button><i class="sf-prog"></i></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button><button class="mx-tbtn" data-a="new">' + NS.sym('plus') + '</button><button class="mx-tbtn" data-a="tabs">' + NS.sym('tabs') + '</button>';
      body.innerHTML = '<div class="sf"><div class="sf-sb"><div class="mx-sb-head">书签</div>' + FAVS.map(f => '<div class="mx-sb-item" data-url="' + esc(f[1]) + '">' + NS.sym('star') + '<span class="mx-sb-label">' + esc(f[0]) + '</span></div>').join('') + '</div>' +
        '<div class="sf-main"><div class="sf-tabbar"></div><div class="sf-page"></div></div></div>';
      const tabbar = body.querySelector('.sf-tabbar'), pageEl = body.querySelector('.sf-page');
      const addr = api.toolbar.querySelector('.sf-addr input'), addrTxt = api.toolbar.querySelector('.sf-addr-txt'), addrBox = api.toolbar.querySelector('.sf-addr'), prog = api.toolbar.querySelector('.sf-prog');
      B.tab = () => B.tabs.find(t => t.id === B.cur);
      /* 旧存档清理（只做一次）：历史记录里只留哔哩哔哩 */
      function migrate() {
        const st = S.ctx.store;
        if (st.get('sfWebV', 0) >= 2) return;
        st.set('sfHistory', (st.get('sfHistory', []) || []).filter(x => x && isBili(x.u))); st.set('sfWebV', 2);
      }

      B.newTab = function (url) {
        const t = { id: uid('t'), url: '', title: '起始页', hist: [''], hi: 0 };
        B.tabs.push(t); B.cur = t.id;
        B.go(url || BH);   // 新标签页默认打开哔哩哔哩（起始页仍可从"历史记录 › 起始页"或清空地址栏回车打开）
      };
      B.closeTab = function () {
        const i = B.tabs.findIndex(t => t.id === B.cur);
        B.tabs.splice(i, 1);
        if (!B.tabs.length) { if (pageEl.__bili) pageEl.__bili.destroy(); api.close(); return; }
        B.cur = B.tabs[Math.max(0, i - 1)].id; render();
      };
      /* 地址栏输入 → 地址：空 = 起始页；本机文件照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function normalize(s) {
        s = String(s || '').trim(); if (!s) return '';
        if (/^file:/.test(s)) return s;
        const Bl = bili();
        return Bl ? Bl.fromInput(s) || Bl.address(s) : s;
      }
      /* 地址栏里的蓝色进度条：真实网页跟着 iframe 走，其它页面走一遍动画 */
      function progress(on) {
        if (on) { prog.style.transition = 'none'; prog.style.width = '0'; prog.style.opacity = '1'; requestAnimationFrame(() => { prog.style.transition = 'width 3s cubic-bezier(.1,.7,.3,1)'; prog.style.width = '80%'; }); }
        else { prog.style.transition = 'width .25s, opacity .3s .3s'; prog.style.width = '100%'; prog.style.opacity = '0'; }
      }
      B.go = function (input, noHist) {
        const t = B.tab(); if (!t) return;
        const url = normalize(input);
        t.url = url;
        if (!noHist) { t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(url); t.hi = t.hist.length - 1; }
        if (!isBili(url)) { progress(true); setTimeout(() => progress(false), 450); }
        render();
        if (isBili(url) && !B.priv) {
          const hist = (S.ctx.store.get('sfHistory', []) || []).filter(x => x.u !== url); hist.unshift({ u: url, t: t.title }); S.ctx.store.set('sfHistory', hist.slice(0, 30));
        }
      };
      B.back = () => { const t = B.tab(); if (t && t.hi > 0) { t.hi--; B.go(t.hist[t.hi], true); } };
      B.fwd = () => { const t = B.tab(); if (t && t.hi < t.hist.length - 1) { t.hi++; B.go(t.hist[t.hi], true); } };
      B.reload = () => { const t = B.tab(); if (t) B.go(t.url, true); };
      B.zoom = d => { B.z = d === 0 ? 1 : Math.max(.5, Math.min(3, B.z + d * .1)); pageEl.style.zoom = B.z; };
      B.toggleSidebar = () => { B.sidebar = !B.sidebar; body.querySelector('.sf').classList.toggle('sf-sb-on', B.sidebar); };
      B.focusAddr = () => { addr.focus(); addr.select(); };

      function startPage() {
        const freq = (S.ctx.store.get('sfHistory', []) || []).filter(x => isBili(x.u)).slice(0, 4);
        return '<div class="sf-start"><div class="sf-start-in">' +
          '<h2>个人收藏</h2><div class="sf-favs">' + FAVS.map(tile).join('') + '</div>' +
          (freq.length ? '<h2>常访问的网站</h2><div class="sf-freq">' + freq.map(x => '<div class="sf-fq" data-url="' + esc(x.u) + '"><i>b</i><span>' + esc(x.t || x.u) + '</span></div>').join('') + '</div>' : '') +
          '<h2>隐私报告</h2><div class="sf-priv"><span class="sf-priv-ic">' + NS.symSvg('shield', 22) + '</span><b>23</b><p>在过去七天内，Safari 浏览器已阻止 23 个跟踪器为你建立档案，并对已知跟踪器隐藏了你的 IP 地址。</p></div>' +
          '</div></div>';
      }
      function offline(url) {
        const host = bili() ? bili().hostOf(url) : url;
        return '<div class="sf-err"><div class="sf-err-ic">' + NS.symSvg('compass', 60) + '</div><h1>你未接入互联网</h1><p>Safari 浏览器无法打开页面"' + esc(host) + '"，因为你的电脑未接入互联网。</p><p class="sf-err-s">这台 Mac 目前只能访问哔哩哔哩。</p>' +
          '<p><button data-url="' + BH + '" style="margin-top:6px;padding:5px 16px;border:0;border-radius:6px;background:#0a84ff;color:#fff;font:inherit;font-size:13px;cursor:default">打开哔哩哔哩</button></p></div>';
      }
      /* 本机文件（file://）：图片、网页（不准联网）、文本 */
      function filePage(url, el) {
        const p = decodeURI(url.replace(/^file:\/\//, '')); let d = '';
        try { d = S.fs.exists(p) ? String(S.fs.read(p)) : null; } catch (e) { d = null; }
        if (d == null) return false;
        if (/^data:image/.test(d)) el.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;background:#1e1e1e"><img src="' + d + '" style="max-width:100%;max-height:100%"></div>';
        else { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.style.cssText = 'display:block;width:100%;height:100%;border:0;background:#fff'; f.srcdoc = /\.html?$/i.test(p) ? lock(d) : '<pre style="margin:0;padding:16px;font:13px/1.5 Menlo,monospace;white-space:pre-wrap">' + esc(d) + '</pre>'; el.appendChild(f); }
        return S.fs.basename(p);
      }
      function render() {
        const t = B.tab(); if (!t) return;
        tabbar.innerHTML = B.tabs.map(x => '<div class="sf-tab' + (x.id === B.cur ? ' mx-sel' : '') + '" data-t="' + x.id + '"><button class="sf-tab-x" data-x="' + x.id + '">' + NS.symSvg('xmark', 9) + '</button><span>' + esc(x.title) + '</span></div>').join('');
        body.querySelector('.sf').classList.toggle('sf-multi', B.tabs.length > 1);
        const url = t.url;
        if (pageEl.__bili) pageEl.__bili.destroy();
        pageEl.innerHTML = ''; pageEl.scrollTop = 0;
        let title;
        if (isBili(url)) { title = bili().title(url); bili().render(pageEl, url, { spin: 'spokes', onLoading: v => { if (B.tab() === t && t.url === url) progress(v); } }); }
        else if (!url) { pageEl.innerHTML = startPage(); title = '起始页'; }
        else if (/^file:/.test(url) && (title = filePage(url, pageEl))) { /* 已显示 */ }
        else { pageEl.innerHTML = offline(url); title = '无法打开页面'; }
        t.title = title;
        const shown = !url ? '' : isBili(url) ? bili().host(url).replace(/^www\./, '') : /^file:/.test(url) ? url : bili() ? bili().hostOf(url).replace(/^www\./, '') : url;
        if (document.activeElement !== addr) addr.value = '';
        addrTxt.innerHTML = shown ? (isBili(url) ? NS.symSvg('lock', 10) : '') + esc(shown) : '<span class="sf-ph">搜索或输入网站名称</span>';
        addrBox.classList.toggle('sf-empty', !shown);
        api.toolbar.querySelector('[data-a="back"]').disabled = t.hi <= 0;
        api.toolbar.querySelector('[data-a="fwd"]').disabled = t.hi >= t.hist.length - 1;
        api.setTitle(title);
        tabbar.querySelectorAll('.sf-tab').forEach(el => el.querySelector('span').textContent = (B.tabs.find(x => x.id === el.dataset.t) || {}).title || '');
      }
      addr.addEventListener('focus', () => { const t = B.tab(); addrBox.classList.add('sf-focus'); addr.value = t && t.url ? t.url : ''; addr.select(); });
      addr.addEventListener('blur', () => { addrBox.classList.remove('sf-focus'); addr.value = ''; });
      addr.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const v = addr.value; addr.blur(); B.go(v); } if (e.key === 'Escape') addr.blur(); });
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const k = b.dataset.a;
        if (k === 'back') B.back(); else if (k === 'fwd') B.fwd(); else if (k === 'new') B.newTab(); else if (k === 'reload') B.reload(); else if (k === 'sb') B.toggleSidebar();
        else if (k === 'share') api.menu([{ label: '拷贝链接', action: () => S.setTextClip((B.tab() || {}).url || '') }, { label: '添加到阅读列表', action: () => api.notify({ title: '已添加到阅读列表', body: (B.tab() || {}).title }) }, '-', { label: '邮件', disabled: true }, { label: '信息', disabled: true }, { label: '隔空投送', disabled: true }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
        else if (k === 'tabs') api.menu(B.tabs.map(t => ({ label: t.title, checked: t.id === B.cur, action: () => { B.cur = t.id; render(); } })), { anchor: b, side: 'bottom', align: 'end', gap: 2 });
      });
      tabbar.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'); if (x) { B.cur = x.dataset.x; B.closeTab(); return; }
        const t = e.target.closest('[data-t]'); if (t) { B.cur = t.dataset.t; render(); }
      });
      body.addEventListener('click', e => {
        const l = e.target.closest('[data-url]'); if (l) { e.preventDefault(); B.go(l.dataset.url); }
      });
      api.onArgs(x => { if (x.url) B.newTab(x.url); else if (x.search && bili()) B.newTab(bili().search(x.search)); });
      biliReady().then(B2 => { migrate(); B.newTab(a.url || (a.search && B2 ? B2.search(a.search) : '') || (a.path ? 'file://' + a.path : '')); });
    }
  });
})();
