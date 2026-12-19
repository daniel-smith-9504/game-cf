/* Win11 · 文件资源管理器：标签页 / 导航窗格 / 地址栏 / 命令栏 / 状态栏（列表见 explorer-view.js） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  const X = () => NS.expl;
  const NAMES = { '::home': '主页', '::gallery': '图库', '::pc': '此电脑', '::network': '网络', '::recycle': '回收站' };

  NS.defineApp({
    id: 'explorer', name: '文件资源管理器', icon: 'explorer', w: 1000, h: 640, minW: 560, minH: 360, ctb: true, py: 'W', keywords: 'explorer files 文件 资源管理器',
    render(body, api) {
      const sys = api.sys, fs = sys.fs, F = sys.F, ui = sys.ui;
      const ex = { api, sys, fs, tabs: [], tab: null, expanded: new Set(['::pc', 'C:\\']), list: [], raw: [] };
      const mk = path => ({ path, hist: [path], hi: 0, view: 'details', sort: 'name', dir: 'asc', sel: new Set(), q: '' });
      body.innerHTML = '<div class="ex"><div class="ex-tabs" data-wm-drag><span class="ex-logo">' + NS.icon('explorer', 16) + '</span><div class="ex-tl"></div><button class="w11-ib ex-addtab" data-tip="新建标签页">' + NS.gl('add', 14) + '</button></div>' +
        '<div class="ex-bar"><button class="w11-ib" data-a="back" data-tip="返回">' + NS.gl('back', 16) + '</button><button class="w11-ib" data-a="fwd" data-tip="前进">' + NS.gl('fwd', 16) + '</button><button class="w11-ib" data-a="up" data-tip="上移一级">' + NS.gl('up', 16) + '</button><button class="w11-ib" data-a="refresh" data-tip="刷新">' + NS.gl('refresh', 16) + '</button>' +
        '<div class="ex-addr"><span class="ex-ai"></span><div class="ex-crumbs"></div><input class="ex-path" style="display:none"></div><div class="ex-search">' + NS.gl('search', 14) + '<input placeholder="搜索"></div></div>' +
        '<div class="ex-cmd"></div><div class="ex-main"><div class="ex-nav"></div><div class="ex-list" tabindex="0"></div></div><div class="ex-status"></div></div>';
      const q = s => body.querySelector(s);
      ex.listEl = q('.ex-list');
      const nm = p => NAMES[p] || (/^[a-z]:\\?$/i.test(p) ? F.driveLabel(p) : fs.basename(p) || p);
      ex.title = p => nm(p);
      /* ---- 导航 ---- */
      ex.go = function (path, o) {
        o = o || {}; const t = ex.tab;
        if (!/^::/.test(path)) { path = fs.norm(path); if (!fs.isDir(path)) return sys.msgbox({ title: '文件资源管理器', icon: 'error', text: 'Windows 找不到“' + path + '”。请检查拼写并重试。', owner: api.win }); }
        if (!o.noHist) { t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(path); t.hi = t.hist.length - 1; }
        t.path = path; t.sel = new Set(); t.q = ''; q('.ex-search input').value = '';
        ex.refresh(true);
      };
      ex.newTab = p => { const t = mk(p || '::home'); ex.tabs.push(t); ex.switchTab(t); };
      ex.switchTab = t => { ex.tab = t; q('.ex-search input').value = t.q || ''; ex.refresh(true); };
      ex.closeTab = t => { const i = ex.tabs.indexOf(t); if (ex.tabs.length === 1) return api.close(); ex.tabs.splice(i, 1); if (ex.tab === t) ex.switchTab(ex.tabs[Math.max(0, i - 1)]); else ex.refresh(true); };
      ex.paste = () => { const made = sys.fops.paste(ex.tab.path); ex.tab.sel = new Set(made); ex.refresh(); };
      ex.newItem = t => { const p = sys.fops.newItem(ex.tab.path, t); Promise.resolve(p).then(np => { if (!np) return; ex.tab.sel = new Set([np]); ex.tab.pendingRename = t.lnk ? null : np; ex.refresh(); }); };
      ex.emptyBin = async () => { const r = await api.msgbox({ title: '删除多个项目', icon: 'warn', inst: '确定要永久删除这些项目吗？', buttons: ['是', '否'] }); if (r === '是') sys.bin.empty(); };
      ex.refresh = function (full) {
        const t = ex.tab, items = X().items(ex);
        if (items === null) { ex.raw = []; t.path = F.HOME; return ex.refresh(true); }
        ex.raw = items;
        X().renderList(ex);
        if (full !== false) { drawTabs(); drawAddr(); drawCmd(); drawNav(); }
        drawStatus(); api.setTitle(nm(t.path)); api.setIcon(NS.icon(/^::/.test(t.path) ? { '::pc': 'pc', '::home': 'home', '::gallery': 'gallery', '::network': 'network', '::recycle': sys.bin.count() ? 'recycle-full' : 'recycle-empty' }[t.path] : F.folderIcon(t.path), 16));
        const bk = q('[data-a=back]'), fw = q('[data-a=fwd]'), up = q('[data-a=up]'); bk.disabled = t.hi <= 0; fw.disabled = t.hi >= t.hist.length - 1; up.disabled = /^::/.test(t.path) || /^[a-z]:\\?$/i.test(t.path) && false;
      };
      ex.up = () => { const p = ex.tab.path; if (p === '::pc' || p === '::home' || p === '::gallery' || p === '::network' || p === '::recycle') return; const d = fs.dirname(p); ex.go(/^[a-z]:\\?$/i.test(p) ? '::pc' : d); };
      /* ---- 标签页 ---- */
      function drawTabs() {
        q('.ex-tl').innerHTML = ex.tabs.map((t, i) => '<div class="ex-tab' + (t === ex.tab ? ' on' : '') + '" data-i="' + i + '">' + NS.icon(/^::/.test(t.path) ? ({ '::pc': 'pc', '::home': 'home', '::gallery': 'gallery', '::network': 'network', '::recycle': 'recycle-empty' }[t.path]) : F.folderIcon(t.path), 16) + '<span>' + esc(nm(t.path)) + '</span><button class="ex-x" data-x="' + i + '">' + NS.gl('close', 10) + '</button></div>').join('');
      }
      /* ---- 地址栏 ---- */
      function drawAddr() {
        const p = ex.tab.path; let segs = [];
        if (/^::/.test(p)) segs = [[nm(p), p]]; else {
          segs.push(['此电脑', '::pc']); const parts = p.split('\\').filter(Boolean); let acc = '';
          parts.forEach((s, i) => { acc += s + '\\'; segs.push([i === 0 ? F.driveLabel(acc) : s, i === 0 ? acc : acc.slice(0, -1)]); });
        }
        q('.ex-ai').innerHTML = NS.icon(/^::/.test(p) ? ({ '::pc': 'pc', '::home': 'home', '::gallery': 'gallery', '::network': 'network', '::recycle': 'recycle-empty' }[p]) : F.folderIcon(p), 16);
        q('.ex-crumbs').innerHTML = segs.map((s, i) => (i ? '<span class="sep">' + NS.gl('chev-r', 10) + '</span>' : '') + '<button data-p="' + esc(s[1]) + '">' + esc(s[0]) + '</button>').join('');
      }
      /* ---- 命令栏 ---- */
      function drawCmd() {
        const t = ex.tab, many = t.sel.size, bin = t.path === '::recycle', sp = /^::/.test(t.path) && !bin;
        const b = (a, ic, label, dis) => '<button class="w11-cb" data-a="' + a + '"' + (dis ? ' disabled' : '') + '>' + NS.gl(ic, 16) + (label ? '<span>' + label + '</span>' : '') + '</button>';
        q('.ex-cmd').innerHTML = bin ? b('emptybin', 'delete', '清空回收站', !sys.bin.count()) + b('restore', 'undo', '还原所选项目', !many) + b('restoreall', 'undo', '还原所有项目', !sys.bin.count()) :
          b('new', 'new', '新建 ' + NS.gl('chev-d', 10), sp) + '<i></i>' + b('cut', 'cut', '', !many || sp) + b('copy', 'copy', '', !many || sp) + b('paste', 'paste', '', sp || !sys.fops.canPaste()) + b('rename', 'rename', '', many !== 1 || sp) + b('del', 'delete', '', !many || sp) + '<i></i>' +
          b('sort', 'sort', '排序 ' + NS.gl('chev-d', 10)) + b('view', 'view', '查看 ' + NS.gl('chev-d', 10)) + '<i></i>' + b('more', 'more', '');
      }
      function drawStatus() {
        const t = ex.tab, n = ex.list.length, sl = X().selItems(ex), sz = sl.filter(i => !i.isDir).reduce((a, i) => a + i.size, 0);
        q('.ex-status').innerHTML = '<span>' + n + ' 个项目</span>' + (sl.length ? '<span>选中 ' + sl.length + ' 个项目' + (sz ? '  ' + F.fmtSize(sz) : '') + '</span>' : '') +
          '<span class="vs"><button class="w11-ib' + (t.view === 'details' ? ' on' : '') + '" data-v="details" data-tip="详细信息">' + NS.gl('details', 14) + '</button><button class="w11-ib' + (t.view === 'large' ? ' on' : '') + '" data-v="large" data-tip="大图标">' + NS.gl('tiles', 14) + '</button></span>';
        drawCmdState();
      }
      function drawCmdState() { const t = ex.tab, c = q('.ex-cmd'), sp = /^::/.test(t.path), set = (a, d) => { const e = c.querySelector('[data-a=' + a + ']'); if (e) e.disabled = d; }; set('cut', !t.sel.size || sp); set('copy', !t.sel.size || sp); set('rename', t.sel.size !== 1 || sp); set('del', !t.sel.size || sp && t.path !== '::recycle'); set('restore', !t.sel.size); set('paste', sp || !sys.fops.canPaste()); }
      /* ---- 导航窗格 ---- */
      function drawNav() {
        const cur = ex.tab.path.toLowerCase(), row = (key, icon, label, depth, hasKids, open, extra) => '<div class="nv' + (cur === key.toLowerCase() ? ' on' : '') + '" data-p="' + esc(key) + '" style="padding-left:' + (8 + depth * 14) + 'px"><span class="tg' + (hasKids ? '" data-t="' + esc(key) : ' none') + '">' + (hasKids ? NS.gl(open ? 'chev-d' : 'chev-r', 10) : '') + '</span>' + NS.icon(icon, 16) + '<span class="nl">' + esc(label) + '</span></div>';
        let s = row('::home', 'home', '主页', 0) + row('::gallery', 'gallery', '图库', 0) + '<div class="nv-sep"></div>';
        [['desktop', '桌面'], ['downloads', '下载'], ['docs', '文档'], ['pics', '图片'], ['music', '音乐'], ['videos', '视频']].forEach(a => { s += row(F.P[a[0]], F.folderIcon(F.P[a[0]]), a[1], 0); });
        s += '<div class="nv-sep"></div>';
        const dirsOf = p => { try { return fs.list(p, null, { hidden: sys.prefs().showHidden }).filter(x => x.isDir); } catch (e) { return []; } };
        const walk = (p, depth) => dirsOf(p).forEach(d => { const open = ex.expanded.has(d.path), kids = dirsOf(d.path).length > 0; s += row(d.path, F.folderIcon(d.path), d.name, depth, kids, open); if (open) walk(d.path, depth + 1); });
        const pcOpen = ex.expanded.has('::pc'); s += row('::pc', 'pc', '此电脑', 0, true, pcOpen);
        if (pcOpen) ['C:\\', 'D:\\'].forEach(d => { if (!fs.exists(d)) return; const o = ex.expanded.has(d); s += row(d, d[0] === 'C' ? 'drive-c' : 'drive', F.driveLabel(d), 1, true, o); if (o) walk(d, 2); });
        s += row('::network', 'network', '网络', 0) + row('::recycle', sys.bin.count() ? 'recycle-full' : 'recycle-empty', '回收站', 0);
        q('.ex-nav').innerHTML = s;
      }
      /* ---- 事件 ---- */
      const click = (sel, fn) => api.sys.ctx.listen(body, 'click', e => { const t = e.target.closest(sel); if (t && body.contains(t)) fn(t, e); });
      click('.ex-tab', (t, e) => { if (e.target.closest('.ex-x')) return ex.closeTab(ex.tabs[+e.target.closest('.ex-x').dataset.x]); ex.switchTab(ex.tabs[+t.dataset.i]); });
      click('.ex-addtab', () => ex.newTab('::home'));
      click('.ex-bar [data-a]', t => { const a = t.dataset.a, tb = ex.tab; if (a === 'back' && tb.hi > 0) { tb.hi--; ex.go(tb.hist[tb.hi], { noHist: true }); } else if (a === 'fwd' && tb.hi < tb.hist.length - 1) { tb.hi++; ex.go(tb.hist[tb.hi], { noHist: true }); } else if (a === 'up') ex.up(); else if (a === 'refresh') ex.refresh(true); });
      click('.ex-crumbs button', t => ex.go(t.dataset.p));
      click('.ex-nav .nv', (t, e) => { const tg = e.target.closest('[data-t]'); if (tg) { const k = tg.dataset.t; ex.expanded.has(k) ? ex.expanded.delete(k) : ex.expanded.add(k); return drawNav(); } ex.go(t.dataset.p); });
      click('.ex-status [data-v]', t => { ex.tab.view = t.dataset.v; ex.refresh(); });
      const pathIn = q('.ex-path'), crumbs = q('.ex-crumbs');
      ex.listenAddr = () => { crumbs.style.display = 'none'; pathIn.style.display = ''; pathIn.value = /^::/.test(ex.tab.path) ? nm(ex.tab.path) : ex.tab.path; pathIn.focus(); pathIn.select(); };
      click('.ex-addr', (t, e) => { if (e.target === q('.ex-addr') || e.target === crumbs) ex.listenAddr(); });
      const endAddr = () => { pathIn.style.display = 'none'; crumbs.style.display = ''; };
      pathIn.onblur = endAddr;
      pathIn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') endAddr(); if (e.key === 'Enter') { const v = pathIn.value.trim(), sp = Object.keys(NAMES).find(k => NAMES[k] === v); endAddr(); if (sp) ex.go(sp); else if (/^(https?:|www\.)/i.test(v)) sys.open(v); else ex.go(v.replace(/\//g, '\\')); } };
      let st = null; q('.ex-search input').oninput = e => { const t = ex.tab; t.q = e.target.value; clearTimeout(st); st = setTimeout(() => ex.refresh(false), 200); };
      q('.ex-search input').onkeydown = e => e.stopPropagation();
      click('.ex-cmd [data-a]', (t, e) => {
        const a = t.dataset.a, tb = ex.tab, sl = X().selPaths(ex);
        if (a === 'new') return ui.menu(NS.NEW_TYPES.map(n => ({ label: n.label, icon: NS.icon(n.icon, 16), action: () => ex.newItem(n) })), { anchor: t });
        if (a === 'cut') { sys.fops.cut(sl); ex.refresh(false); } else if (a === 'copy') sys.fops.copy(sl); else if (a === 'paste') ex.paste();
        else if (a === 'rename') X().rename(ex, [...tb.sel][0]); else if (a === 'del') X().del(ex, e.shiftKey);
        else if (a === 'emptybin') ex.emptyBin(); else if (a === 'restore') { sys.bin.restore([...tb.sel]); tb.sel.clear(); } else if (a === 'restoreall') sys.bin.restore(sys.bin.list().map(b => b.id));
        else if (a === 'sort') ui.menu([['name', '名称'], ['mtime', '修改日期'], ['type', '类型'], ['size', '大小']].map(s => ({ label: s[1], radio: true, checked: tb.sort === s[0], action: () => { tb.sort = s[0]; ex.refresh(); } })).concat(['-', { label: '递增', radio: true, checked: tb.dir !== 'desc', action: () => { tb.dir = 'asc'; ex.refresh(); } }, { label: '递减', radio: true, checked: tb.dir === 'desc', action: () => { tb.dir = 'desc'; ex.refresh(); } }]), { anchor: t });
        else if (a === 'view') ui.menu([['details', '详细信息'], ['list', '列表'], ['tiles', '平铺'], ['small', '小图标'], ['medium', '中等图标'], ['large', '大图标']].map(v => ({ label: v[1], radio: true, checked: tb.view === v[0], action: () => { tb.view = v[0]; ex.refresh(); } })), { anchor: t });
        else if (a === 'more') ui.menu([{ label: '全选', icon: 'select', key: 'Ctrl+A', action: () => { tb.sel = new Set(ex.list.map(i => i.key)); ex.refresh(false); } }, { label: '全部不选', action: () => { tb.sel.clear(); ex.refresh(false); } }, '-',
          { label: '显示隐藏的项目', checked: sys.prefs().showHidden, action: () => sys.setPref({ showHidden: !sys.prefs().showHidden }) }, { label: '文件扩展名', checked: sys.prefs().showExt, action: () => sys.setPref({ showExt: !sys.prefs().showExt }) }, '-',
          { label: '属性', icon: 'info', action: () => sys.fops.props(/^::/.test(tb.path) ? F.HOME : tb.path, api.win) }], { anchor: t, align: 'end' });
      });
      require_list(ex, body);
      function require_list(ex, body) { NS.expl.bind(ex, body, drawStatus); }
      api.sub('prefs', c => { if (c.some(k => /showExt|showHidden/.test(k))) ex.refresh(true); });
      api.sub('bin', () => ex.refresh(true)); api.sub('clip', () => ex.refresh(false));
      const off = fs.on('change', OSSim.u.debounce(e => { if (ex.listEl.querySelector('.nm input')) return; if (e && e.path && !/^::/.test(ex.tab.path) && e.path.toLowerCase().indexOf(ex.tab.path.toLowerCase()) === 0 || ex.tab.path === '::pc' || ex.tab.path === '::gallery' || ex.tab.q) ex.refresh(true); }, 80)); api.onClose(() => off && off());
      const start = api.args.path || '::home', t0 = mk(start); ex.tabs.push(t0); ex.tab = t0;
      ex.go(start, { noHist: true });
      ex.listEl.focus();
    }
  });
})();
