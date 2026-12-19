/* ===========================================================
   ChromeOS · apps/browser.js —— Chrome 浏览器：标签页（标题栏里）、地址栏（建议）、前进/后退/刷新、书签栏、
   历史记录、查找、缩放、右键菜单。页面内容由 browser2.js 提供（哔哩哔哩、chrome:// 内部页面、本地文件、错误页）
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页 = 哔哩哔哩；其它任何网址 → 断网错误页
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  let tabSeq = 0;
  const BH = 'https://www.bilibili.com/';
  const biliReady = () => OSSim.web && OSSim.web.bilibili ? Promise.resolve() : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).catch(e => console.error(e));

  NS.defineApp({
    id: 'browser', name: 'Chrome 浏览器', w: 1040, h: 660, minW: 520, minH: 360, keywords: ['chrome', 'browser', 'liulanqi', '浏览器', '网页', '上网'],
    capHeight: 44, capClass: 'cr-cap-tabs',
    reuse(win, o) { win.api.openUrl && (o.url ? win.api.openUrl(o.url, true) : o.fresh && win.api.openUrl(BH, true)); win.focus(); },
    launch(S, opts) {
      /* 从"文件"/打开方式传来的本地文件（{ path }）→ file:// 地址（原来忽略 path，打开的是主页） */
      if (opts.path && !opts.url) opts = Object.assign({}, opts, { url: 'file://' + String(opts.path).replace(/%/g, '%25') });
      const ex = S.windowsOf('browser');
      if (ex.length && !opts.fresh && !opts.url) { const w = ex[0]; if (w.state === 'min') w.restore(); w.focus(); return w; }
      if (ex.length && opts.url && !opts.fresh) { const w = ex[0]; if (w.state === 'min') w.restore(); w.focus(); w.api.openUrl(opts.url, true); return w; }
      return S.openWindow(NS.apps.browser, opts);
    },
    render(body, api) {
      const S = api.S, P = NS.browserPages;
      let tabs = [], cur = null, zoom = 1;
      /* 旧存档清理（只做一次，等 bilibili.js 加载后）：书签、历史里只留哔哩哔哩和本机文件，书签栏第一个是哔哩哔哩 */
      function migrate() {
        if (S.store.get('browser:webv', 0) >= 2 || !OSSim.web || !OSSim.web.bilibili) return;
        const B = OSSim.web.bilibili, keep = u => B.match(u) || /^file:/.test(u || '');
        const ob = (S.store.get('browser:bm', null) || []).filter(b => b && keep(b.u));
        if (!ob.some(b => B.match(b.u))) ob.unshift({ t: '哔哩哔哩', u: BH });
        S.store.set('browser:bm', ob);
        S.store.set('browser:history', (S.store.get('browser:history', []) || []).filter(x => x && keep(x.u)));
        S.store.set('browser:webv', 2);
      }
      const bm = () => S.store.get('browser:bm', null) || (S.store.set('browser:bm', [{ t: '哔哩哔哩', u: BH }]), S.store.get('browser:bm'));
      const hist = () => S.store.get('browser:history', []) || [];
      body.classList.add('cr-browser');
      body.innerHTML = '<div class="br-tool"><button class="cr-ib" data-a="back" title="后退">' + ic('arrow_back') + '</button><button class="cr-ib" data-a="fwd" title="前进">' + ic('arrow_forward') + '</button><button class="cr-ib" data-a="reload" title="重新加载">' + ic('refresh') + '</button>' +
        '<div class="br-omni"><span class="oi">' + ic('search') + '</span><input spellcheck="false" placeholder="在哔哩哔哩中搜索，或输入网址"><button class="cr-ib sm" data-a="star" title="为此标签页添加书签">' + ic('star') + '</button></div><button class="cr-ib" data-a="menu" title="自定义及控制">' + ic('more_vert') + '</button></div>' +
        '<div class="br-bm"></div><div class="br-find" style="display:none"><input class="cr-input" placeholder="在页面中查找"><span class="fc"></span><button class="cr-ib sm" data-a="fprev">' + ic('keyboard_arrow_up') + '</button><button class="cr-ib sm" data-a="fnext">' + ic('keyboard_arrow_down') + '</button><button class="cr-ib sm" data-a="fclose">' + ic('close') + '</button></div><div class="br-views"></div><div class="br-sug" style="display:none"></div>';
      const slot = api.cap; slot.classList.add('br-tabs'); slot.innerHTML = '<div class="br-tl"></div><button class="br-new" data-a="newtab" title="新标签页">' + ic('add') + '</button>';
      const tl = q('.br-tl', slot), views = q('.br-views', body), omni = q('.br-omni input', body), sug = q('.br-sug', body), bmBar = q('.br-bm', body), find = q('.br-find', body);

      function drawTabs() {
        tl.innerHTML = tabs.map(t => '<div class="br-tab' + (t === cur ? ' on' : '') + '" data-id="' + t.id + '"><span class="ti">' + (t.loading ? NS.ui.spinner(14) : '<img src="' + (t.icon || NS.appIconUrl('browser')) + '">') + '</span><span class="tt">' + esc(t.title || '新标签页') + '</span><button class="tx" data-a="close" title="关闭标签页">' + ic('close', 'sm') + '</button></div>').join('');
        api.setTitle((cur && cur.title ? cur.title : '新标签页') + ' - Chrome');
      }
      function drawBm() { bmBar.innerHTML = bm().map((b, i) => '<button class="bm" data-u="' + esc(b.u) + '" data-i="' + i + '">' + ic('bookmark.f', 'sm') + '<span>' + esc(b.t) + '</span></button>').join('') || '<span class="dim">书签栏为空：点击地址栏里的星标添加</span>'; }
      function drawTool() {
        if (!cur) return;
        q('[data-a=back]', body).disabled = cur.idx <= 0; q('[data-a=fwd]', body).disabled = cur.idx >= cur.hist.length - 1;
        if (document.activeElement !== omni) omni.value = cur.url;
        const B = OSSim.web && OSSim.web.bilibili;
        q('.oi', body).innerHTML = ic(B && B.match(cur.url) ? 'lock' : /^file:/.test(cur.url) ? 'description' : /^chrome:/.test(cur.url) ? 'search' : 'info');
        q('[data-a=star]', body).classList.toggle('on', bm().some(b => b.u === cur.url));
        q('[data-a=star] .ic', body).outerHTML = ic(bm().some(b => b.u === cur.url) ? 'star.f' : 'star');
      }
      function newTab(url) {
        const t = { id: ++tabSeq, hist: [], idx: -1, url: '', title: '', el: h('<div class="br-view"></div>') };
        views.appendChild(t.el); tabs.push(t); activate(t); go(t, url || BH); return t;
      }
      function activate(t) { cur = t; tabs.forEach(x => x.el.style.display = x === t ? '' : 'none'); drawTabs(); drawTool(); closeFind(); }
      function closeTab(t) {
        const i = tabs.indexOf(t); tabs.splice(i, 1); if (t.el.__bili) t.el.__bili.destroy(); t.el.remove();
        if (!tabs.length) { api.close(); return; }
        if (cur === t) activate(tabs[Math.min(i, tabs.length - 1)]); else drawTabs();
      }
      /* 导航：push=false 用于前进/后退/刷新 */
      function go(t, input, push) {
        const url = P.normalize(input);
        if (push !== false) { t.hist = t.hist.slice(0, t.idx + 1); t.hist.push(url); t.idx = t.hist.length - 1; }
        load(t, url);
      }
      function load(t, url) {
        t.url = url; t.loading = true; t.gen = (t.gen || 0) + 1; drawTabs(); if (t === cur) drawTool();
        const page = P.resolve(url, S, { dark: S.dark }), gen = t.gen;
        t.title = page.title; t.icon = page.icon || null;
        setTimeout(() => {
          if (!t.el.isConnected || t.gen !== gen) return;
          t.loading = false; if (t.el.__bili) t.el.__bili.destroy(); t.el.innerHTML = ''; t.fr = null;
          /* 哔哩哔哩是真实网页：标签页转圈跟着 iframe 的加载走 */
          if (page.native) { page.native(t.el, { go: u => go(t, u), S, newTab, bmToggle: toggleBm, loading: v => { if (t.gen === gen && t.el.isConnected) { t.loading = v; drawTabs(); } }, setTitle: s => { t.title = s; drawTabs(); } }); }
          else {
            const fr = h('<iframe class="br-fr" sandbox="allow-same-origin allow-scripts allow-forms"></iframe>');
            fr.addEventListener('load', () => bindFrame(t, fr));
            fr.srcdoc = page.html; t.el.appendChild(fr); t.fr = fr;
          }
          if (!page.noHistory && !/^chrome:/.test(url)) { const hh = hist().filter(x => x.u !== url); hh.unshift({ u: url, t: page.title, time: Date.now() }); S.store.set('browser:history', hh.slice(0, 200)); }
          drawTabs(); if (t === cur) drawTool();
        }, 80);
      }
      function bindFrame(t, fr) {
        let d; try { d = fr.contentDocument; } catch (e) { return; } if (!d || !d.body) return;
        d.body.style.zoom = zoom;
        d.addEventListener('click', e => {
          const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
          const href = a.getAttribute('href'); if (/^#/.test(href)) return; e.preventDefault();
          if (/^(chrome:|https?:|file:)/.test(href)) { if (e.ctrlKey) newTab(href); else go(t, href); }
        });
        d.addEventListener('submit', e => e.preventDefault());
        d.addEventListener('contextmenu', e => {
          e.preventDefault(); const r = fr.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1, a = e.target.closest('a[href]');
          const pt = NS.ui.point({ clientX: r.left + e.clientX * sc, clientY: r.top + e.clientY * sc, target: body });
          NS.ui.menu([a ? { label: '在新标签页中打开链接', icon: 'open_in_new', action: () => newTab(a.getAttribute('href')) } : null, { label: '返回', icon: 'arrow_back', disabled: t.idx <= 0, action: () => nav(-1) }, { label: '重新加载', icon: 'refresh', action: () => nav(0) }, { sep: true }, { label: '为此页添加书签', icon: 'bookmark_add', action: toggleBm }, { label: '查找…', icon: 'search', action: openFind }], pt);
        });
        d.addEventListener('keydown', e => { if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); openFind(); } });
      }
      function nav(d) { const t = cur; if (!t) return; if (d === 0) { load(t, t.url); return; } const i = t.idx + d; if (i < 0 || i >= t.hist.length) return; t.idx = i; load(t, t.hist[i]); }
      function toggleBm() {
        const t = cur, b = bm(), i = b.findIndex(x => x.u === t.url);
        if (i >= 0) { b.splice(i, 1); S.toast('已移除书签'); } else { b.push({ t: (t.title || t.url).slice(0, 18), u: t.url }); S.toast('已添加书签', { icon: 'bookmark' }); }
        S.store.set('browser:bm', b); drawBm(); drawTool();
      }
      /* 查找 */
      function openFind() { find.style.display = ''; q('input', find).focus(); q('input', find).select(); }
      function closeFind() { find.style.display = 'none'; if (cur && cur.fr) { try { cur.fr.contentWindow.getSelection().removeAllRanges(); } catch (e) {} } }
      function doFind(back) { const t = q('input', find).value; if (!t || !cur || !cur.fr) return; try { const w = cur.fr.contentWindow; const ok = w.find(t, false, !!back, true); q('.fc', find).textContent = ok ? '' : '无结果'; } catch (e) {} }
      /* 地址栏建议 */
      function suggest() {
        const v = omni.value.trim().toLowerCase(); if (!v) { sug.style.display = 'none'; return; }
        const items = []; bm().concat(hist().map(x => ({ t: x.t, u: x.u }))).forEach(x => { if ((x.u + x.t).toLowerCase().indexOf(v) >= 0 && !items.some(y => y.u === x.u) && items.length < 5) items.push(x); });
        sug.innerHTML = '<div class="sg" data-u="' + esc(omni.value.trim()) + '">' + ic('search') + '<span>' + esc(omni.value.trim()) + '</span><small>哔哩哔哩搜索 / 打开网址</small></div>' + items.map(x => '<div class="sg" data-u="' + esc(x.u) + '">' + ic('history') + '<span>' + esc(x.t || x.u) + '</span><small>' + esc(x.u) + '</small></div>').join('');
        sug.style.display = '';
      }
      omni.addEventListener('input', suggest);
      omni.addEventListener('focus', () => omni.select());
      omni.addEventListener('blur', () => setTimeout(() => { sug.style.display = 'none'; drawTool(); }, 150));
      omni.addEventListener('keydown', e => { if (e.key === 'Enter') { sug.style.display = 'none'; go(cur, omni.value); omni.blur(); } else if (e.key === 'Escape') { omni.blur(); } });
      sug.addEventListener('pointerdown', e => { const s = e.target.closest('.sg'); if (s) { e.preventDefault(); sug.style.display = 'none'; go(cur, s.getAttribute('data-u')); omni.blur(); } });
      q('input', find).addEventListener('input', () => doFind()); q('input', find).addEventListener('keydown', e => { if (e.key === 'Enter') doFind(e.shiftKey); if (e.key === 'Escape') closeFind(); });
      function setZoom(z) { zoom = Math.max(0.5, Math.min(2.5, z)); tabs.forEach(t => { try { t.fr && (t.fr.contentDocument.body.style.zoom = zoom); } catch (e) {} }); S.toast('缩放 ' + Math.round(zoom * 100) + '%'); }
      function menu(anchor) {
        NS.ui.menu([{ label: '新标签页', icon: 'tab', accel: 'Ctrl+T', action: () => newTab() }, { label: '新窗口', icon: 'open_in_new', action: () => S.launch('browser', { fresh: true }) }, { sep: true },
          { label: '历史记录', icon: 'history', action: () => newTab('chrome://history') }, { label: '书签', icon: 'bookmarks', action: () => newTab('chrome://bookmarks') }, { label: '设置', icon: 'settings', action: () => S.launch('settings') }, { sep: true },
          { label: '放大', icon: 'zoom_in', accel: 'Ctrl++', action: () => setZoom(zoom + 0.1) }, { label: '缩小', icon: 'zoom_out', accel: 'Ctrl+-', action: () => setZoom(zoom - 0.1) }, { label: '查找…', icon: 'search', accel: 'Ctrl+F', action: openFind }, { sep: true },
          { label: '关于 Chrome', icon: 'info', action: () => newTab('chrome://settings/help') }], { anchor, side: 'bottom', align: 'end', gap: 4 });
      }
      body.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'), m = e.target.closest('.bm'); if (m) { go(cur, m.getAttribute('data-u')); return; }
        if (!b) return; const a = b.getAttribute('data-a');
        if (a === 'back') nav(-1); else if (a === 'fwd') nav(1); else if (a === 'reload') nav(0); else if (a === 'star') toggleBm(); else if (a === 'menu') menu(b);
        else if (a === 'fprev') doFind(true); else if (a === 'fnext') doFind(); else if (a === 'fclose') closeFind();
      });
      bmBar.addEventListener('contextmenu', e => { const m = e.target.closest('.bm'); if (!m) return; e.preventDefault(); const i = +m.getAttribute('data-i'); NS.ui.menu([{ label: '在新标签页中打开', icon: 'open_in_new', action: () => newTab(m.getAttribute('data-u')) }, { label: '删除', icon: 'delete', action: () => { const b = bm(); b.splice(i, 1); S.store.set('browser:bm', b); drawBm(); drawTool(); } }], NS.ui.point(e)); });
      slot.addEventListener('click', e => {
        const x = e.target.closest('[data-a=close]'), n = e.target.closest('[data-a=newtab]'), t = e.target.closest('.br-tab');
        if (n) { newTab(); return; } if (x) { closeTab(tabs.find(k => k.id === +x.closest('.br-tab').getAttribute('data-id'))); return; }
        if (t) activate(tabs.find(k => k.id === +t.getAttribute('data-id')));
      });
      slot.addEventListener('auxclick', e => { const t = e.target.closest('.br-tab'); if (t && e.button === 1) closeTab(tabs.find(k => k.id === +t.getAttribute('data-id'))); });
      slot.addEventListener('contextmenu', e => { const t = e.target.closest('.br-tab'); if (!t) return; e.preventDefault(); e.stopPropagation(); const tab = tabs.find(k => k.id === +t.getAttribute('data-id')); NS.ui.menu([{ label: '新标签页', icon: 'add', action: () => newTab() }, { label: '重新加载', icon: 'refresh', action: () => { activate(tab); nav(0); } }, { label: '复制', icon: 'content_copy', action: () => newTab(tab.url) }, { sep: true }, { label: '关闭', icon: 'close', action: () => closeTab(tab) }, { label: '关闭其他标签页', icon: 'close', disabled: tabs.length < 2, action: () => tabs.filter(k => k !== tab).forEach(closeTab) }], NS.ui.point(e)); });
      S.ctx.listen(window, 'keydown', e => {
        if (!api.win.isActive || !e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
        if (k === 't') { e.preventDefault(); newTab(); } else if (k === 'w') { e.preventDefault(); closeTab(cur); } else if (k === 'l') { e.preventDefault(); omni.focus(); } else if (k === 'r') { e.preventDefault(); nav(0); }
        else if (k === 'd') { e.preventDefault(); toggleBm(); } else if (k === 'f') { e.preventDefault(); openFind(); } else if (k === 'h') { e.preventDefault(); newTab('chrome://history'); }
        else if (k === 'tab') { e.preventDefault(); const i = tabs.indexOf(cur); activate(tabs[(i + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length]); }
        else if (k === '=' || k === '+') { e.preventDefault(); setZoom(zoom + 0.1); } else if (k === '-') { e.preventDefault(); setZoom(zoom - 0.1); } else if (k === '0') { e.preventDefault(); setZoom(1); }
      }, true);
      api.openUrl = (u, inNew) => { if (inNew || !cur) newTab(u); else go(cur, u); };
      drawBm();
      const first = api.opts.url || BH;
      biliReady().then(() => { migrate(); drawBm(); newTab(first); });
      if (api.opts.fresh && !api.opts.url) { /* 已是新标签页 */ }
    }
  });
})();
