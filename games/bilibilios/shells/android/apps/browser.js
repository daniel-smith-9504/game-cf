/* ===========================================================
   Android · 浏览器：标签页切换 / 无痕 / 历史返回 / 书签
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页/主页 = 哔哩哔哩；其它任何网址 → "无法访问此网站"
   中性自绘标识，不含任何真实浏览器商标
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const NT = '#newtab';   // 无痕标签页的起始页（内部标记，地址栏输入不会得到它）
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };

  NS.defineApp({
    id: 'browser', name: '浏览器', py: 'liulanqi', icon: 'browser', small: 'public',
    shortcuts: [{ label: '新标签页', icon: 'add', args: { newtab: 1 } }, { label: '无痕标签页', icon: 'visibility_off', args: { newtab: 1, incog: 1 } }],
    render(view, api, args) {
      const { sys, ui, ic } = api;
      let tabs = [], cur = null, nid = 1;
      let hist = api.store.get('history', []);
      view.innerHTML = '<div class="m-page br"><div class="br-top"><button class="m-icbtn rp" data-x="home">' + ic('home') + '</button><div class="br-url rp"><span class="bu-ic"></span><input spellcheck="false" placeholder="在哔哩哔哩中搜索，或输入网址"></div>' +
        '<button class="br-tabs rp" data-x="tabs"><span>1</span></button><button class="m-icbtn rp" data-x="menu">' + ic('more_vert') + '</button></div><div class="br-prog"><i></i></div><div class="br-page scroll"></div><div class="br-sw"></div></div>';
      const page = q('.br-page', view), urlIn = q('.br-url input', view), prog = q('.br-prog', view), root = q('.br', view);
      /* 旧存档清理（只做一次）：书签、历史里只留哔哩哔哩 */
      function migrate() {
        if (api.store.get('webv', 0) >= 2) return;
        const bm = (api.store.get('bookmarks', null) || []).filter(b => b && isBili(b.url));
        if (!bm.some(b => b.url === BH)) bm.unshift({ title: '哔哩哔哩', url: BH });
        api.store.set('bookmarks', bm);
        hist = hist.filter(x => x && isBili(x.url)); api.store.set('history', hist);
        api.store.set('webv', 2);
      }

      function newTab(url, incog) { const t = { id: nid++, stack: [], incog: !!incog }; tabs.push(t); cur = t; if (url) go(url); else if (incog) go(NT, { raw: true }); else go(BH); return t; }   // 无痕标签页先显示无痕说明
      function title(url) {
        if (url === NT) return '新标签页';
        if (isBili(url)) return bili().title(url);
        return '无法访问此网站';
      }
      /* 地址栏输入 → 地址：B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function go(input, opt) {
        opt = opt || {};
        let url = String(input).trim();
        if (!opt.raw) { const B = bili(); url = B ? B.fromInput(url) || B.address(url) : url; }
        if (!opt.replace) cur.stack.push(url); else cur.stack[cur.stack.length - 1] = url;
        if (!cur.incog && isBili(url)) { hist = hist.filter(x => x.url !== url); hist.unshift({ url, t: Date.now(), title: title(url) }); api.store.set('history', hist.slice(0, 50)); }
        prog.classList.remove('run'); void prog.offsetWidth; prog.classList.add('run');
        render(url);
        syncBack();
      }
      let unBack = null;
      function syncBack() {
        const need = cur && cur.stack.length > 1;
        if (need && !unBack) unBack = api.onBack({
          preview(p, edge) { page.style.transition = 'none'; page.style.transform = 'translateX(' + (edge === 'left' ? 1 : -1) * p * 36 + 'px) scale(' + (1 - p * .06) + ')'; page.style.opacity = 1 - p * .3; },
          cancel() { page.style.transition = 'transform .25s, opacity .25s'; page.style.transform = ''; page.style.opacity = ''; },
          commit() { page.style.transition = ''; page.style.transform = ''; page.style.opacity = ''; back(); }
        });
        if (!need && unBack) { unBack(); unBack = null; }
      }
      function back() { if (cur.stack.length > 1) { cur.stack.pop(); render(cur.stack[cur.stack.length - 1]); syncBack(); } }
      function render(url) {
        root.classList.toggle('incog', cur.incog);
        q('.br-tabs span', view).textContent = tabs.length;
        urlIn.value = url === NT ? '' : url;
        q('.bu-ic', view).innerHTML = ic(url === NT ? 'search' : isBili(url) ? 'lock' : 'info', 's18');
        page.scrollTop = 0;
        if (page.__bili) page.__bili.destroy();
        if (isBili(url)) bili().render(page, url, { spin: 'material', color: getComputedStyle(root).getPropertyValue('--android-primary').trim() || '#1a73e8' });
        else if (url === NT) page.innerHTML = ntp();
        else page.innerHTML = '<div class="br-off">' + ic('cloud_off', 's48') + '<h2>无法访问此网站</h2><p>' + esc(bili() ? bili().hostOf(url) : url) + ' 无法打开：这台设备没有连接到互联网，目前只能访问哔哩哔哩。</p><code>ERR_INTERNET_DISCONNECTED</code><button class="m-btn rp" data-go="' + BH + '">打开哔哩哔哩</button></div>';
        page.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 250 });
      }
      function ntp() {
        return '<div class="ntp"><div class="ntp-logo"><span class="nl-g"></span><b>浏览器</b></div>' + (cur.incog ? '<div class="ntp-incog">' + ic('visibility_off', 's36') + '<h3>您已进入无痕模式</h3><p>此标签页中的浏览记录不会保存在设备上。</p></div>' : '') +
          '<div class="ntp-sb rp" data-x="focus">' + ic('search') + '<span>在哔哩哔哩中搜索，或输入网址</span>' + ic('mic', 'ntp-mic') + '</div>' +
          '<div class="ntp-tiles"><div class="nt rp" data-go="' + BH + '"><span style="background:#fb7299">' + ic('tv') + '</span><small>哔哩哔哩</small></div></div></div>';
      }

      /* 地址栏 */
      urlIn.addEventListener('focus', () => { urlIn.select(); root.classList.add('typing'); });
      urlIn.addEventListener('blur', () => setTimeout(() => root.classList.remove('typing'), 150));
      urlIn.addEventListener('keydown', e => { if (e.key === 'Enter' && urlIn.value.trim()) { urlIn.blur(); go(urlIn.value); } });
      view.addEventListener('click', e => {
        const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        const k = x.dataset.x;
        if (k === 'focus') urlIn.focus();
        else if (k === 'home') go(BH);
        else if (k === 'tabs') showTabs();
        else if (k === 'menu') api.menu(x, [{ label: '新建标签页', icon: 'add' }, { label: '新建无痕标签页', icon: 'visibility_off' }, '-', { label: '历史记录', icon: 'history' }, { label: '书签', icon: 'bookmarks' }, { label: '下载内容', icon: 'download_done' }, '-', { label: '分享', icon: 'share' }, { label: '关于浏览器', icon: 'info' }]).then(it => {
          if (!it) return;
          if (it.label === '新建标签页') newTab();
          else if (it.label === '新建无痕标签页') newTab(null, true);
          else if (it.label === '历史记录') showHistory();
          else if (it.label === '关于浏览器') api.sheet(h('<div class="br-hist"><div class="ch-h">关于浏览器</div><div class="bp"><p>这是 BiliBiliOS 中 Android 系统的浏览器复刻，与任何真实浏览器品牌无关。</p><p>版本 131.0（模拟） · 内核：您正在使用的真实浏览器</p><p>这台设备没有连接到互联网，只能打开哔哩哔哩。</p></div></div>'));
          else if (it.label === '下载内容') sys.openApp('files', { from: null });
          else if (it.label === '书签') showBookmarks();
          else if (it.label === '分享') { const u = cur.stack[cur.stack.length - 1]; if (u === NT) return; try { navigator.clipboard.writeText(u); } catch (e) {} api.toast('已复制链接：' + u); }
        });
      });
      function showHistory() {
        const box = h('<div class="br-hist"><div class="ch-h">历史记录</div>' + (hist.length ? hist.slice(0, 20).map(x => '<div class="m-li rp" data-go="' + esc(x.url) + '"><div class="lead ic">' + ic('history') + '</div><div class="txt"><div class="hd">' + esc(x.title) + '</div><div class="sp">' + esc(x.url) + ' · ' + ui.ago(x.t) + '</div></div></div>').join('') : '<div class="ch-none">没有历史记录</div>') + '</div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { sh.close(); go(g.dataset.go); } });
      }
      /* 书签：第一个是哔哩哔哩；可以把当前网页加入/移出书签 */
      const DEF_BM = [{ title: '哔哩哔哩', url: BH }];
      function showBookmarks() {
        const bms = api.store.get('bookmarks', DEF_BM), u = cur.stack[cur.stack.length - 1], has = bms.some(b => b.url === u), can = isBili(u) && !cur.incog;
        const box = h('<div class="br-hist"><div class="ch-h">书签</div>' + (can ? '<div class="m-li rp" data-bm="toggle"><div class="lead ic">' + ic(has ? 'delete' : 'star') + '</div><div class="txt"><div class="hd">' + (has ? '移除当前网页的书签' : '为当前网页添加书签') + '</div><div class="sp">' + esc(title(u)) + '</div></div></div>' : '') +
          (bms.length ? bms.map(b => '<div class="m-li rp" data-go="' + esc(b.url) + '"><div class="lead ic">' + ic('bookmark') + '</div><div class="txt"><div class="hd">' + esc(b.title) + '</div><div class="sp">' + esc(b.url) + '</div></div></div>').join('') : '<div class="ch-none">没有书签</div>') + '</div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => {
          e.stopPropagation();   // 别让外层 [data-go] 处理再导航一次
          if (e.target.closest('[data-bm]')) { const l = api.store.get('bookmarks', DEF_BM).filter(b => b.url !== u); if (!has) l.push({ title: title(u), url: u }); api.store.set('bookmarks', l); sh.close(); api.toast(has ? '已移除书签' : '已添加书签'); return; }
          const g = e.target.closest('[data-go]'); if (g) { sh.close(); go(g.dataset.go); }
        });
      }
      function showTabs() {
        const sw = q('.br-sw', view);
        const draw = () => { sw.innerHTML = '<div class="bsw-top"><button class="m-icbtn rp" data-t="add">' + ic('add') + '</button><span>' + tabs.length + ' 个标签页</span><button class="m-btn text rp" data-t="done">完成</button></div><div class="bsw-grid">' +
          tabs.map(t => { const u = t.stack[t.stack.length - 1]; return '<div class="bsw-c' + (t === cur ? ' cur' : '') + (t.incog ? ' incog' : '') + '" data-id="' + t.id + '"><div class="bc-h"><span>' + esc(title(u)) + '</span><button data-close="' + t.id + '">' + ic('close', 's18') + '</button></div><div class="bc-b">' + (u === NT ? '<span class="nl-g"></span>' : isBili(u) ? bili().icon(40) : ic('public', 's36')) + '</div></div>'; }).join('') + '</div>'; };
        draw(); sw.classList.add('on');
        const un = api.onBack(close);
        function close() { un(); sw.classList.remove('on'); }
        sw.onclick = e => {
          const c = e.target.closest('[data-close]');
          if (c) { const t = tabs.find(x => x.id === +c.dataset.close); tabs.splice(tabs.indexOf(t), 1); if (!tabs.length) { close(); newTab(); return; } if (cur === t) { cur = tabs[tabs.length - 1]; render(cur.stack[cur.stack.length - 1]); syncBack(); } draw(); q('.br-tabs span', view).textContent = tabs.length; return; }
          const a = e.target.closest('[data-t]');
          if (a && a.dataset.t === 'add') { close(); newTab(); return; }
          if (a && a.dataset.t === 'done') { close(); return; }
          const card = e.target.closest('.bsw-c'); if (card) { cur = tabs.find(x => x.id === +card.dataset.id); close(); render(cur.stack[cur.stack.length - 1]); if (unBack) { unBack(); unBack = null; } syncBack(); }
        };
      }
      biliReady().then(() => { migrate(); newTab(); handle(args); });
      function handle(a) {
        if (!a) return;
        if (a.q) go(bili() ? bili().search(a.q) : a.q);
        else if (a.url) go(a.url);
        else if (a.newtab) newTab(null, a.incog);
      }
      api.on('args', handle);
    }
  });
})();
