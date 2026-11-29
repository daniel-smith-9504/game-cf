/* ===========================================================
   OSSim · Windows XP —— Internet Explorer 6（网页渲染在 Shadow DOM 里，样式互不影响）
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；本机文件照常打开；其它任何网址 → "该页无法显示"
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, esc } = OSSim.u;
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const isLocal = u => /^[a-z]:\\/i.test(u);

  function sanitize(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script,iframe,object,embed,link,meta,base').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
    return OSSim.web && OSSim.web.scrub ? OSSim.web.scrub(t.innerHTML) : t.innerHTML;   // 再去掉所有外部资源地址（图片、样式里的 url() 等）
  }

  NS.apps.iexplore = {
    id: 'iexplore', name: 'Internet Explorer', icon: 'ie', exe: 'iexplore.exe', mem: 14, w: 820, h: 600, minW: 360, minH: 240,
    title: () => 'Microsoft Internet Explorer',
    render(body, api) {
      const S = api.S, fs = api.fs;
      let cur = null, hist = [], fwd = [], loadT = null, side = null;
      body.innerHTML =
        '<div class="ex-bar ex-tools ie-tools">' +
          '<span class="xp-tbtn big ie-back">' + NS.ico('back', 24) + '<span>后退</span></span><span class="xp-tbtn ie-backdd"><span class="dd"></span></span>' +
          '<span class="xp-tbtn big ie-fwd">' + NS.ico('forward', 24) + '</span><span class="xp-tbtn ie-fwddd"><span class="dd"></span></span>' +
          '<span class="xp-tbtn big ie-stop" title="停止">' + NS.ico('stop', 24) + '</span><span class="xp-tbtn big ie-refresh" title="刷新">' + NS.ico('refresh', 24) + '</span><span class="xp-tbtn big ie-home" title="主页">' + NS.ico('home', 24) + '</span><span class="ex-sep"></span>' +
          '<span class="xp-tbtn big ie-search">' + NS.ico('searchbig', 24) + '<span>搜索</span></span><span class="xp-tbtn big ie-fav">' + NS.ico('star', 24) + '<span>收藏夹</span></span><span class="xp-tbtn big ie-hist" title="历史">' + NS.ico('history', 24) + '</span><span class="ex-sep"></span>' +
          '<span class="xp-tbtn big ie-mail" title="邮件">' + NS.ico('mail', 24) + '<span class="dd"></span></span><span class="xp-tbtn big ie-print" title="打印">' + NS.ico('printer', 24) + '</span>' +
        '</div>' +
        '<div class="ex-bar ex-addr"><span class="ex-al">地址(<u>D</u>)</span><div class="ex-abox"><span class="ex-aic"></span><input type="text" spellcheck="false"><span class="ex-add"></span></div>' +
          '<span class="xp-tbtn ex-go">' + NS.ico('go', 18) + '<span>转到</span></span><span class="ie-links">链接 <b>»</b></span></div>' +
        '<div class="ie-main"><div class="ie-side"></div><div class="ie-view"><div class="ie-host"></div></div></div>' +
        '<div class="xp-status ie-st"><div class="ie-s1"></div><div class="fx ie-prog" style="width:120px"><i></i></div><div class="fx" style="width:24px"></div><div class="fx ie-zone" style="width:150px">' + NS.ico('internet', 16) + ' Internet</div></div>';
      const $ = s => q(s, body);
      const host = $('.ie-host'), root = host.attachShadow({ mode: 'open' }), view = $('.ie-view'), addr = $('.ex-abox input');
      const bar = api.menubar([
        { label: '文件(&F)', items: () => [
          { label: '新建(&N)', sub: [{ label: '窗口(&W)', key: 'Ctrl+N', action: () => S.launch('iexplore', { url: cur && cur.url }) }, { label: '邮件(&M)', disabled: true }] },
          { label: '打开(&O)...', key: 'Ctrl+O', action: async () => { const p = await api.fileDialog({ title: '打开', filters: [{ label: 'HTML 文件', ext: ['htm', 'html'] }, { label: '所有文件', ext: ['*'] }] }); if (p) go(p); } },
          { label: '编辑(&D)', disabled: !cur, action: viewSource }, { label: '保存(&S)', key: 'Ctrl+S', action: savePage }, { label: '另存为(&A)...', action: savePage }, '-',
          { label: '页面设置(&U)...', disabled: true }, { label: '打印(&P)...', key: 'Ctrl+P', action: print }, { label: '打印预览(&V)...', disabled: true }, '-',
          { label: '发送(&E)', sub: [{ label: '电子邮件页面(&P)...', disabled: true }, { label: '桌面快捷方式(&S)', action: () => addFav(S.paths.desktop) }] }, { label: '导入和导出(&I)...', disabled: true }, '-',
          { label: '属性(&R)', action: () => api.msgbox({ title: '属性', icon: 'info', text: (cur ? cur.title : '') + '\n\n协议: ' + (cur && isLocal(cur.url) ? '文件协议' : '超文本传输协议') + '\n类型: HTML 文档\n地址(URL): ' + (cur ? cur.url : '') }) },
          { label: '脱机工作(&W)', checked: true }, { label: '关闭(&C)', action: () => api.close() }] },
        { label: '编辑(&E)', items: [{ label: '剪切(&T)', key: 'Ctrl+X', disabled: true }, { label: '复制(&C)', key: 'Ctrl+C', action: () => document.execCommand('copy') }, { label: '粘贴(&P)', key: 'Ctrl+V', disabled: true }, '-', { label: '全选(&A)', key: 'Ctrl+A', action: () => { const r = document.createRange(); r.selectNodeContents(root.lastElementChild || host); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } }, '-', { label: '在当前页上查找(&F)...', key: 'Ctrl+F', action: findOnPage }] },
        { label: '查看(&V)', items: () => [
          { label: '工具栏(&T)', sub: [{ label: '标准按钮(&S)', checked: true }, { label: '地址栏(&A)', checked: true }, { label: '链接(&L)', checked: true }, '-', { label: '锁定工具栏(&B)', checked: true }] },
          { label: '状态栏(&B)', checked: true }, { label: '浏览器栏(&E)', sub: [{ label: '搜索(&S)', key: 'Ctrl+E', checked: side === 'search', action: () => toggleSide('search') }, { label: '收藏夹(&F)', key: 'Ctrl+I', checked: side === 'fav', action: () => toggleSide('fav') }, { label: '历史记录(&H)', key: 'Ctrl+H', checked: side === 'hist', action: () => toggleSide('hist') }] }, '-',
          { label: '转到(&O)', sub: [{ label: '后退(&B)', disabled: !hist.length, action: back }, { label: '前进(&F)', disabled: !fwd.length, action: forward }, '-', { label: '主页(&H)', action: home }] },
          { label: '停止(&P)', key: 'Esc', action: stop }, { label: '刷新(&R)', key: 'F5', action: refresh }, '-',
          { label: '文字大小(&X)', sub: ['最大(&G)', '较大(&L)', '中(&M)', '较小(&S)', '最小(&A)'].map((l, i) => ({ label: l, radio: i === 2 })) }, { label: '编码(&D)', sub: [{ label: '简体中文(GB2312)', radio: true }, { label: 'Unicode (UTF-8)' }] }, '-',
          { label: '源文件(&C)', disabled: !cur, action: viewSource }, { label: '全屏显示(&F)', key: 'F11', action: () => api.win.toggleMax() }] },
        { label: '收藏(&A)', items: () => favMenu() },
        { label: '工具(&T)', items: [{ label: '邮件和新闻(&M)', disabled: true }, { label: '弹出窗口阻止程序(&P)', disabled: true }, { label: '管理加载项(&A)...', disabled: true }, { label: '同步(&S)...', disabled: true }, '-', { label: 'Internet 选项(&O)...', action: () => S.launch('inetopts') }] },
        { label: '帮助(&H)', items: [{ label: '目录和索引(&C)', action: () => S.launch('help', { topic: 'ie' }) }, { label: '每日提示(&T)', disabled: true }, '-', { label: '关于 Internet Explorer(&A)', action: () => api.about({ app: 'Internet Explorer', icon: 'ie' }) }] }
      ], { brand: true });
      const brand = q('.brand', bar);

      /* ---------- 导航 ---------- */
      /* 地址栏输入 → 地址：本机路径照常；B 站地址/BV 号 → 真实 B 站；不像网址的 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function normalize(u) {
        u = String(u || '').trim();
        if (!u || /^about:blank$/i.test(u)) return 'about:blank';
        if (isLocal(u)) return u;
        if (/^file:/i.test(u)) { let p = u.replace(/^file:\/*/i, ''); try { p = decodeURIComponent(p); } catch (e) {} return p.replace(/\//g, '\\'); }
        const B = bili();
        return B ? B.fromInput(u) || B.address(u, 'http://') : u;
      }
      function pageFor(url) {
        if (isLocal(url)) {
          const st = fs.stat(url);
          if (!st || st.isDir) return null;
          if (st.ext === 'url') { const m = /URL=(.*)/i.exec(fs.read(url)); return m ? { redirect: m[1].trim() } : null; }
          const raw = fs.read(url);
          const t = (/<title>([^<]*)<\/title>/i.exec(raw) || [])[1] || st.name;
          if (/^(htm|html)$/.test(st.ext)) return { url, title: t, css: 'body{margin:15px 10px;font:16px "Times New Roman","宋体",serif}', html: sanitize(raw.replace(/<\/?(html|head|body)[^>]*>/gi, '')) };
          return { url, title: st.name, css: 'body{margin:8px;font:13px "新宋体",NSimSun,monospace;white-space:pre-wrap}', html: esc(raw) };
        }
        if (isBili(url)) return { url, title: bili().title(url), css: '', html: '', bili: true };
        return NS.iePage(url);
      }
      /* 加载状态：IE 标志转动 + 状态栏进度条 */
      function setBusy(v, url) {
        brand.classList.toggle('loading', v); $('.ie-prog').classList.toggle('on', v);
        $('.ie-s1').innerHTML = v ? NS.ico('internet', 16) + ' 正在打开网页 ' + esc(url || '') + '...' : NS.ico('html', 16) + (cur && cur.err ? ' 完毕，但网页上有错误。' : ' 完毕');
      }
      function go(u, o) {
        o = o || {};
        const url = normalize(u);
        stop();
        if (!o.noHist && cur) { hist.push(cur.url); fwd = []; }
        addr.value = url;
        setBusy(true, url);
        const show = () => {
          loadT = null;
          const p = pageFor(url);
          if (p && p.redirect) { go(p.redirect, { noHist: true }); return; }
          render(p || NS.ieErrorPage(url), url);
        };
        if (isBili(url)) show();   // 真实网页：进度跟着 iframe 走
        else loadT = setTimeout(show, o.instant ? 0 : 280 + Math.random() * 380);
        paintNav();
      }
      function render(p, url) {
        cur = { url: p.url || url, title: p.title, css: p.css, html: p.html, bili: !!p.bili, err: !!p.err };
        api.win.data.url = cur.url;
        const css = String(p.css || '').replace(/(^|[}\s,])body(?=[\s{,.:#\[])/g, '$1.page');
        const old = root.querySelector('.page'); if (old && old.__bili) old.__bili.destroy();
        root.innerHTML = '<style>:host{display:flex;flex-direction:column}.page{flex:1 0 auto}' + css + '</style><div class="page">' + (p.bili ? '' : p.html || '') + '</div>';
        view.scrollTop = 0;
        api.setTitle((p.title || cur.url) + ' - Microsoft Internet Explorer');
        addr.value = cur.url;
        $('.ex-aic').innerHTML = NS.ico('html', 16);
        $('.ie-zone').innerHTML = NS.ico(isLocal(cur.url) ? 'mycomputer' : 'internet', 16) + (isLocal(cur.url) ? ' 我的电脑' : ' Internet');
        if (p.bili) { const me = cur; bili().render(root.querySelector('.page'), cur.url, { spin: 'none', onLoading: v => { if (cur === me) setBusy(v, me.url); } }); }
        else setBusy(false);
        if (!p.err) { const hs = (S.settings.ieHistory || []).filter(x => x.url !== cur.url); hs.unshift({ url: cur.url, title: p.title, t: Date.now() }); S.settings.ieHistory = hs.slice(0, 40); S.save(); }
        if (side === 'hist') paintSide();
        paintNav();
      }
      function stop() { if (loadT) { clearTimeout(loadT); loadT = null; } setBusy(false); }
      function back() { if (!hist.length) return; if (cur) fwd.push(cur.url); go(hist.pop(), { noHist: true }); }
      function forward() { if (!fwd.length) return; if (cur) hist.push(cur.url); go(fwd.pop(), { noHist: true }); }
      function refresh() { if (cur) go(cur.url, { noHist: true }); }
      function home() { go(S.settings.ieHome || BH); }
      /* 旧存档清理（只做一次）：主页、历史、收藏夹里只留哔哩哔哩和本机文件，其它网站的快捷方式删掉；收藏夹和"链接"栏里放"哔哩哔哩" */
      function migrate() {
        if (S.settings.ieWebV === 2) return;
        const keep = u => isBili(u) || /^([a-z]:\\|file:|about:blank$)/i.test(String(u || '').trim());
        if (!keep(S.settings.ieHome)) S.settings.ieHome = BH;
        S.settings.ieHistory = (S.settings.ieHistory || []).filter(x => x && keep(x.url));
        const clean = d => { try { fs.list(d).forEach(st => { if (st.isDir) clean(st.path); else if (st.ext === 'url') { const m = /URL=(.*)/i.exec(String(fs.read(st.path) || '')); if (!m || !keep(m[1].trim())) fs.rm(st.path); } }); } catch (e) {} };
        clean(S.paths.favorites);
        [S.paths.favorites, S.paths.favorites + '\\链接'].forEach(d => { try { if (fs.isDir(d) && !fs.exists(d + '\\哔哩哔哩.url')) fs.write(d + '\\哔哩哔哩.url', '[InternetShortcut]\r\nURL=' + BH + '\r\n'); } catch (e) {} });
        S.settings.ieWebV = 2; S.save();
      }
      function paintNav() {
        $('.ie-back').classList.toggle('dis', !hist.length); $('.ie-backdd').classList.toggle('dis', !hist.length);
        $('.ie-fwd').classList.toggle('dis', !fwd.length); $('.ie-fwddd').classList.toggle('dis', !fwd.length);
        $('.ie-back img').src = NS.iconUrl(hist.length ? 'back' : 'back-off'); $('.ie-fwd img').src = NS.iconUrl(fwd.length ? 'forward' : 'forward-off');
      }
      /* ---------- 页面内交互（本机网页、错误页） ---------- */
      root.addEventListener('click', e => {
        const a = e.target.closest('a[href]'); if (!a) return;
        e.preventDefault();
        const href = a.getAttribute('href');
        if (href === '#back') return back();
        if (href === '#refresh') return refresh();
        if (href[0] === '#') { const t = root.getElementById(href.slice(1)); if (t) t.scrollIntoView(); return; }
        go(href);
      });
      root.addEventListener('mouseover', e => { const a = e.target.closest('a[href]'); if (a && cur) $('.ie-s1').innerHTML = NS.ico('html', 16) + ' ' + esc(/^#/.test(a.getAttribute('href')) ? cur.url + a.getAttribute('href') : a.getAttribute('href')); });
      root.addEventListener('mouseout', e => { if (e.target.closest('a[href]') && !loadT) setBusy(brand.classList.contains('loading'), cur && cur.url); });
      root.addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target, act = f.getAttribute('action') || '';
        const params = [...f.querySelectorAll('input[name],textarea[name],select[name]')].map(i => encodeURIComponent(i.name) + '=' + encodeURIComponent(i.value));
        go(act + '?' + params.join('&'));
      });
      root.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation();
        const p = S.ui.toRoot(e.clientX, e.clientY);
        const a = e.target.closest('a[href]');
        api.menu(a ? [{ label: '打开(&O)', action: () => go(a.getAttribute('href')) }, { label: '在新窗口中打开(&N)', action: () => S.launch('iexplore', { url: a.getAttribute('href') }) }, '-', { label: '目标另存为(&A)...', disabled: true }, { label: '复制快捷方式(&T)', action: () => { try { navigator.clipboard.writeText(a.getAttribute('href')); } catch (er) {} } }, '-', { label: '添加到收藏夹(&F)...', action: () => addFav() }, '-', { label: '属性(&R)', disabled: true }]
          : [{ label: '后退(&B)', disabled: !hist.length, action: back }, { label: '前进(&O)', disabled: !fwd.length, action: forward }, '-', { label: '背景另存为(&S)...', disabled: true }, { label: '设置为背景(&G)', disabled: true }, '-', { label: '全选(&A)', action: () => {} }, '-', { label: '创建快捷方式(&T)', action: () => addFav(S.paths.desktop) }, { label: '添加到收藏夹(&F)...', action: () => addFav() }, { label: '查看源文件(&V)', action: viewSource }, '-', { label: '编码(&E)', sub: [{ label: '简体中文(GB2312)', radio: true }] }, '-', { label: '打印(&I)', action: print }, { label: '刷新(&R)', action: refresh }, '-', { label: '属性(&P)', disabled: true }], p);
      });
      /* ---------- 收藏夹 / 历史 ---------- */
      /* 收藏夹列表：哔哩哔哩排第一（其余保持原顺序） */
      const isBiliFav = st => !st.isDir && st.ext === 'url' && /bilibili\.com/.test(String(fs.read(st.path) || ''));
      function favList(dir) { try { return fs.list(dir || S.paths.favorites).sort((a, b) => isBiliFav(b) - isBiliFav(a)); } catch (e) { return []; } }
      function favMenu() {
        const mk = st => st.isDir ? { label: st.name, icon: 'folder', sub: () => favList(st.path).map(mk) } : { label: S.displayName(st.path, st).replace(/&/g, '&&'), icon: 'url', action: () => go(st.path) };
        return [{ label: '添加到收藏夹(&A)...', action: () => addFav() }, { label: '整理收藏夹(&O)...', action: () => S.openPath(S.paths.favorites) }, '-'].concat(favList().map(mk));
      }
      async function addFav(dir) {
        if (!cur) return;
        const name = dir ? cur.title : await api.prompt({ title: '添加到收藏夹', label: 'Internet Explorer 将把该页添加到您的收藏夹列表。\n名称(N):', value: cur.title });
        if (!name) return;
        const d = dir || S.paths.favorites, safe = name.replace(/[\\/:*?"<>|]/g, '').slice(0, 60) || '网页';
        fs.write(fs.join(fs.split(d).concat(fs.uniqueName(d, safe, '.url'))), '[InternetShortcut]\r\nURL=' + cur.url + '\r\n');
        if (side === 'fav') paintSide();
      }
      function toggleSide(k) { side = side === k ? null : k; paintSide(); }
      function paintSide() {
        const el = $('.ie-side');
        $('.ie-fav').classList.toggle('on', side === 'fav'); $('.ie-hist').classList.toggle('on', side === 'hist'); $('.ie-search').classList.toggle('on', side === 'search');
        if (!side) { el.style.display = 'none'; return; }
        el.style.display = '';
        let html = '<div class="tr-head"><span>' + ({ fav: '收藏夹', hist: '历史记录', search: '搜索' })[side] + '</span><span class="tr-x"></span></div><div class="ie-sb">';
        if (side === 'fav') html += '<div class="ie-sbt"><span class="xp-tbtn" data-add>' + NS.ico('star', 16) + '添加...</span><span class="xp-tbtn" data-org>' + NS.ico('folder', 16) + '整理...</span></div>' + favList().map(st => '<div class="ie-si" data-p="' + esc(st.path) + '">' + NS.ico(st.isDir ? 'folder' : 'url', 16) + '<span>' + esc(S.displayName(st.path, st)) + '</span></div>').join('');
        else if (side === 'hist') html += '<div class="ie-si">' + NS.ico('folder', 16) + '<span>今天</span></div>' + (S.settings.ieHistory || []).map(x => '<div class="ie-si" data-u="' + esc(x.url) + '" style="padding-left:22px">' + NS.ico('html', 16) + '<span>' + esc(x.title || x.url) + '</span></div>').join('');
        else html += '<div style="padding:8px">在哔哩哔哩中搜索:<br><input type="text" class="ie-sq" style="width:100%;margin:6px 0"><button class="xp-btn" data-sq>搜索</button></div>';
        el.innerHTML = html + '</div>';
        q('.tr-x', el).addEventListener('click', () => toggleSide(side));
        const sq = q('[data-sq]', el); if (sq) { const i = q('.ie-sq', el); sq.addEventListener('click', () => { if (i.value.trim() && bili()) go(bili().search(i.value)); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') sq.click(); }); }
        const ad = q('[data-add]', el); if (ad) ad.addEventListener('click', () => addFav());
        const og = q('[data-org]', el); if (og) og.addEventListener('click', () => S.openPath(S.paths.favorites));
        el.querySelectorAll('.ie-si[data-p],.ie-si[data-u]').forEach(s => s.addEventListener('click', () => { const p = s.getAttribute('data-p'); if (p && fs.isDir(p)) { S.openPath(p); return; } go(p || s.getAttribute('data-u')); }));
      }
      /* ---------- 其它 ---------- */
      function viewSource() {
        if (!cur) return;
        const dir = S.paths.home + '\\Local Settings\\Temporary Internet Files';
        if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
        const name = (cur.url.replace(/^\w+:\/*/, '').replace(/[\\/:*?"<>|?=&]+/g, '_').replace(/_+$/, '') || 'page').slice(0, 40) + '[1].htm';
        const p = dir + '\\' + name;
        fs.write(p, '<html>\r\n<head>\r\n<title>' + cur.title + '</title>\r\n<style>' + (cur.css || '') + '</style>\r\n</head>\r\n<body>\r\n' + (cur.html || '') + '\r\n</body>\r\n</html>\r\n');
        S.launch('notepad', { path: p });
      }
      async function savePage() {
        if (!cur) return;
        const p = await api.fileDialog({ mode: 'save', title: '保存网页', dir: S.paths.docs, name: (cur.title || '网页').replace(/[\\/:*?"<>|]/g, '').slice(0, 40), filters: [{ label: '网页，仅 HTML (*.htm;*.html)', ext: ['htm'] }, { label: '文本文件 (*.txt)', ext: ['txt'] }] });
        if (!p) return;
        fs.write(p, /\.txt$/i.test(p) ? (root.lastElementChild ? root.lastElementChild.innerText : '') : '<html><head><title>' + cur.title + '</title><style>' + (cur.css || '') + '</style></head><body>' + (cur.html || '') + '</body></html>');
      }
      function print() { api.msgbox({ title: '打印', icon: 'warning', text: '未安装打印机。要安装打印机，请在“控制面板”中打开“打印机和传真”。' }); }
      function findOnPage() {
        api.prompt({ title: '查找', label: '查找内容(N):' }).then(v => { if (!v) return; const ok = window.find ? window.find(v) : false; if (!ok) api.msgbox({ title: 'Microsoft Internet Explorer', icon: 'info', text: '已完成对文档的搜索。' }); });
      }
      $('.ie-back').addEventListener('click', back); $('.ie-fwd').addEventListener('click', forward);
      $('.ie-stop').addEventListener('click', stop); $('.ie-refresh').addEventListener('click', refresh); $('.ie-home').addEventListener('click', home);
      $('.ie-search').addEventListener('click', () => toggleSide('search')); $('.ie-fav').addEventListener('click', () => toggleSide('fav')); $('.ie-hist').addEventListener('click', () => toggleSide('hist'));
      $('.ie-print').addEventListener('click', print);
      $('.ie-mail').addEventListener('click', e => api.menu([{ label: '阅读邮件(&M)', disabled: true }, { label: '新邮件(&N)...', disabled: true }, { label: '发送链接(&L)...', disabled: true }, { label: '发送网页(&P)...', disabled: true }, '-', { label: '阅读新闻(&R)', disabled: true }], { anchor: e.currentTarget }));
      const histMenu = (arr, fn) => e => { if (!arr.length) return; api.menu(arr.slice().reverse().slice(0, 9).map((u, i) => ({ label: u.replace(/&/g, '&&'), icon: 'html', action: () => { for (let k = 0; k <= i; k++) fn(); } })).concat(['-', { label: '历史记录(&H)', key: 'Ctrl+H', action: () => toggleSide('hist') }]), { anchor: e.currentTarget.previousElementSibling }); };
      $('.ie-backdd').addEventListener('click', histMenu(hist, back)); $('.ie-fwddd').addEventListener('click', histMenu(fwd, forward));
      addr.addEventListener('keydown', e => { if (e.key === 'Enter') go(addr.value); });
      addr.addEventListener('focus', () => addr.select());
      $('.ex-go').addEventListener('click', () => go(addr.value));
      $('.ex-add').addEventListener('click', () => { const hs = (S.settings.ieHistory || []).slice(0, 12); api.menu(hs.length ? hs.map(x => ({ label: x.url.replace(/&/g, '&&'), icon: 'html', action: () => go(x.url) })) : [{ label: '(空)', disabled: true }], { anchor: $('.ex-abox') }); });
      $('.ie-links').addEventListener('click', e => { const ls = favList(S.paths.favorites + '\\链接'); api.menu(ls.length ? ls.map(st => ({ label: S.displayName(st.path, st), icon: 'url', action: () => go(st.path) })) : [{ label: '(空)', disabled: true }], { anchor: e.currentTarget }); });
      api.listen(body, 'keydown', e => {
        if (e.key === 'F5') { e.preventDefault(); refresh(); }
        else if (e.key === 'Escape') stop();
        else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); back(); }
        else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); forward(); }
        else if (e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); addr.focus(); }
        else if (e.ctrlKey && (e.key === 'i' || e.key === 'I')) { e.preventDefault(); toggleSide('fav'); }
        else if (e.ctrlKey && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); toggleSide('hist'); }
        else if (e.altKey && e.key.length === 1 && bar.openByKey(e.key.toLowerCase())) e.preventDefault();
      });
      api.win.data.reuse = a => { if (a.url || a.path) go(a.url || a.path); };
      paintSide();
      const a = api.args;
      biliReady().then(() => { migrate(); if (a.path) go(a.path); else if (a.url) go(a.url); else home(); });
    }
  };
})();
