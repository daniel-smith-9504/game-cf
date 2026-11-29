/* ===========================================================
   Win7 · Windows 资源管理器
   玻璃区：前进后退圆球 + 面包屑地址栏 + 搜索框；命令栏；导航窗格；多种视图；细节窗格；预览窗格
   位置：真实路径（C:\...）或虚拟位置 ::computer ::libraries ::lib/docs ::recycle ::network ::games ::homegroup ::desktop
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { h, esc } = OSSim.u;

  const VIEWS = [['xl', '超大图标'], ['l', '大图标'], ['m', '中等图标'], ['s', '小图标'], ['list', '列表'], ['details', '详细信息'], ['tiles', '平铺'], ['content', '内容']];
  const REFRESH_SVG = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M11.5 5.5A5 5 0 1 0 12 8" stroke="#3b5a82" stroke-width="1.6" fill="none"/><path d="M12.6 1.8v4.4H8.2z" fill="#3b5a82"/></svg>';
  const VIEW_SVG = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="5" height="4" fill="#9bc3ea" stroke="#3b6aa0"/><rect x="9.5" y="2.5" width="5" height="4" fill="#9bc3ea" stroke="#3b6aa0"/><rect x="1.5" y="9.5" width="5" height="4" fill="#9bc3ea" stroke="#3b6aa0"/><rect x="9.5" y="9.5" width="5" height="4" fill="#9bc3ea" stroke="#3b6aa0"/></svg>';
  const PREV_SVG = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" fill="#fff" stroke="#3b6aa0"/><rect x="9" y="3" width="5" height="10" fill="#cfe2f7"/><path d="M9 3v10" stroke="#3b6aa0"/></svg>';
  const HELP_SVG = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#2a7fd6" stroke="#0b3f8c"/><path d="M5.8 6.2Q5.8 3.8 8 3.8 10.2 3.8 10.2 5.8 10.2 7.1 8.9 7.7 8.6 7.9 8.6 9V9.4H7.3V8.8Q7.3 7.4 8.3 6.9 8.9 6.6 8.9 5.9 8.9 5 8 5 7.1 5 7.1 6.2Z" fill="#fff"/><circle cx="7.95" cy="11.4" r=".9" fill="#fff"/></svg>';
  const SEARCH_SVG = '<svg width="14" height="14" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#4a5562" stroke-width="1.6"/><path d="M10 10l4.5 4.5" stroke="#4a5562" stroke-width="2.2" stroke-linecap="round"/></svg>';
  NS.SEARCH_SVG = SEARCH_SVG; NS.REFRESH_SVG = REFRESH_SVG; NS.HELP_SVG = HELP_SVG;

  function games() { return ['mines', 'solitaire'].filter(id => NS.apps[id]).map(id => NS.apps[id]); }

  function render(body, api) {
    const { sys, win } = api;
    const { fs, ui, F, store } = sys;
    win.el.classList.add('w7-notitle');
    const opts = () => Object.assign({ details: true, preview: false, nav: true, menubar: false, hidden: false, ext: false }, store.get('exopts', {}));
    const setOpts = p => { store.set('exopts', Object.assign(opts(), p)); sys.emit('exopts'); };
    const libPaths = k => F.LIBS[k].paths.concat(store.get('libExtra', {})[k] || []).filter(p => fs.isDir(p));
    let loc = api.args.path || '::libraries';
    if (!/^::/.test(loc)) loc = fs.exists(loc) ? fs.norm(loc) : '::computer';
    const back = [], fwd = [];
    let items = [], sel = new Set(), view = 'details', searchKw = api.args.search || '', sortBy = 'name', sortDir = 1, anchor = null;

    body.innerHTML =
      '<div class="ex">' +
      '<div class="ex-top" data-drag>' +
        '<div class="ex-nb"><button class="ex-orb ex-back" data-tip="后退"></button><button class="ex-orb ex-fwd" data-tip="前进"></button><button class="ex-recent" data-tip="最近的页面"></button></div>' +
        '<div class="ex-addr"><span class="ex-aico"></span><div class="ex-crumbs"></div><input class="ex-apath" spellcheck="false"><button class="ex-adrop" data-tip="上一个位置"></button><button class="ex-refresh" data-tip="刷新">' + REFRESH_SVG + '</button><div class="ex-prog"></div></div>' +
        '<div class="ex-search"><input spellcheck="false"><span class="ex-sic">' + SEARCH_SVG + '</span></div>' +
      '</div>' +
      '<div class="ex-main w7-cl">' +
        '<div class="ex-mbar"></div>' +
        '<div class="ex-cmd"><div class="ex-cmdl"></div><div class="ex-cmdr"><span class="ex-cb ex-vbtn" data-tip="更改您的视图。">' + VIEW_SVG + '<i class="dd"></i></span><span class="ex-cb ex-pbtn" data-tip="显示预览窗格。">' + PREV_SVG + '</span><span class="ex-cb ex-hbtn" data-tip="获取帮助">' + HELP_SVG + '</span></div></div>' +
        '<div class="ex-mid"><div class="ex-nav"></div><div class="ex-split"></div>' +
          '<div class="ex-content"><div class="ex-libhead"></div><div class="ex-colhead"></div><div class="ex-list" tabindex="0"></div></div>' +
          '<div class="ex-preview"></div></div>' +
        '<div class="ex-det"></div>' +
      '</div></div>';
    const q = s => body.querySelector(s);
    const listEl = q('.ex-list'), navEl = q('.ex-nav'), crumbs = q('.ex-crumbs'), apath = q('.ex-apath'), searchIn = q('.ex-search input'), det = q('.ex-det');
    api.drag(q('.ex-top'));

    /* ---------- 位置与条目 ---------- */
    const isSpecial = l => /^::/.test(l);
    function locName(l) {
      if (l === '::games') return '游戏';
      return F.dispName(l);
    }
    function locIcon(l) {
      if (l === '::games') return 'games';
      if (isSpecial(l)) return (F.SPECIAL[l] || {}).icon || 'folder';
      return F.folderIcon(l);
    }
    function dirFor(l) {
      if (!l) return null;
      if (!isSpecial(l)) return l;
      const sp = F.SPECIAL[l]; if (sp && sp.lib) return F.LIBS[sp.lib].paths[0];
      if (l === '::desktop') return F.P.desktop;
      return null;
    }
    const hiddenName = n => NS.HIDDEN_NAMES.indexOf(n.toLowerCase()) >= 0;
    function fsItem(s) {
      const t = F.typeOf(s);
      return { key: s.path.toLowerCase(), name: F.shownName(s, opts().ext), path: s.path, isDir: s.isDir, stat: s, icon: F.iconOf(s, fs), type: t.name, size: s.isDir ? null : s.size, mtime: s.mtime, ctime: s.ctime, lnk: s.ext === 'lnk' };
    }
    function listDir(p) {
      try { return fs.list(p, null, { hidden: opts().hidden }).filter(s => opts().hidden || !hiddenName(s.name)).map(fsItem); } catch (e) { return null; }
    }
    function gather() {
      const l = loc;
      if (l === '::computer') {
        const used = fs.usage('C:') + 23.8 * 1073741824, total = 100 * 1073741824;
        return [
          { key: 'c:', name: '本地磁盘 (C:)', path: 'C:', isDir: true, icon: 'drive-c', type: '本地磁盘', group: '硬盘', drive: { used, total } },
          { key: 'd:', name: 'DVD RW 驱动器 (D:)', path: '::dvd', isDir: true, icon: 'drive-dvd', type: 'CD 驱动器', group: '有可移动存储的设备' }
        ];
      }
      if (l === '::libraries') return Object.keys(F.LIBS).map(k => ({ key: '::lib/' + k, name: F.LIBS[k].name, path: '::lib/' + k, isDir: true, icon: F.LIBS[k].icon, type: '库' }));
      if (F.SPECIAL[l] && F.SPECIAL[l].lib) {
        const lib = F.LIBS[F.SPECIAL[l].lib]; let out = [];
        libPaths(F.SPECIAL[l].lib).forEach(p => { const a = listDir(p); if (a) out = out.concat(a); });
        void lib;
        return out;
      }
      if (l === '::recycle') return sys.bin.list().map(s => ({ key: s.id.toLowerCase(), name: opts().ext || s.isDir ? s.name : F.shownName({ name: s.name, ext: s.ext, isDir: s.isDir }), path: s.binPath, isDir: s.isDir, binId: s.id, icon: s.isDir ? 'folder' : F.typeOf({ ext: s.ext, isDir: false }).icon, type: s.isDir ? '文件夹' : F.typeOf({ ext: s.ext }).name, size: s.isDir ? null : s.size, mtime: s.mtime, orig: s.orig, deleted: s.deleted }));
      if (l === '::network') return [{ key: 'pc', name: sys.pcName(), path: '::netpc', icon: 'computer', type: '计算机', group: '计算机' }, { key: 'router', name: 'Wireless Router', path: '::router', icon: 'drive-net', type: '网络基础结构', group: '网络基础结构' }];
      if (l === '::games') return games().map(a => ({ key: a.id, name: a.name, path: '::app/' + a.id, icon: a.icon, type: '游戏', app: a.id }));
      if (l === '::homegroup') return [];
      if (l === '::desktop') {
        const base = [['::libraries', '库', 'libraries'], [F.HOME, sys.user().name, 'user'], ['::computer', '计算机', 'computer'], ['::network', '网络', 'network'], ['::control', '控制面板', 'control'], ['::recycle', '回收站', 'recycle-empty']]
          .map(x => ({ key: x[0].toLowerCase(), name: x[1], path: x[0], isDir: true, icon: x[2], type: '系统文件夹' }));
        return base.concat(listDir(F.P.desktop) || []);
      }
      if (l === '::recent') {
        const out = [];
        ['notepad', 'photos', 'wmp', 'paint'].forEach(a => sys.recentFiles(a).forEach(p => { const s = fs.stat(fs.dirname(p)); if (s && !out.some(o => o.key === s.path.toLowerCase())) out.push(fsItem(s)); }));
        return out;
      }
      return listDir(l) || [];
    }
    function searchItems(kw) {
      const k = kw.toLowerCase(), out = [];
      const roots = isSpecial(loc) ? (F.SPECIAL[loc] && F.SPECIAL[loc].lib ? libPaths(F.SPECIAL[loc].lib) : loc === '::computer' ? ['C:'] : [F.HOME]) : [loc];
      roots.forEach(r => fs.walk(r, s => {
        if (out.length > 400) return false;
        if (!opts().hidden && hiddenName(s.name)) return false;
        if (s.path.toLowerCase() !== r.toLowerCase() && s.name.toLowerCase().indexOf(k) >= 0) out.push(Object.assign(fsItem(s), { folder: fs.dirname(s.path) }));
      }));
      return out;
    }
    function defaultView(l) {
      if (l === '::computer' || l === '::libraries' || l === '::network' || l === '::games') return 'tiles';
      if (l === '::lib/pics' || l === '::lib/videos' || (!isSpecial(l) && /\\(图片|公用图片|示例图片|视频|示例视频)$/.test(l))) return 'l';
      if (l === '::desktop') return 'm';
      return 'details';
    }
    function viewFor(l) { return (store.get('views', {})[l.toLowerCase()]) || defaultView(l); }
    function setView(v) { view = v; const vs = store.get('views', {}); vs[loc.toLowerCase()] = v; store.set('views', vs); renderList(); }

    function sortItems(a) {
      const k = sortBy, d = sortDir;
      if (k === 'name' && d === 1 && ['::libraries', '::computer', '::network', '::desktop', '::games'].indexOf(loc) >= 0 && !searchKw) return a;
      return a.sort((x, y) => {
        if (k === 'name' && x.isDir !== y.isDir && loc !== '::recycle') return x.isDir ? -1 : 1;
        let r = 0;
        if (k === 'name') r = x.name.localeCompare(y.name, 'zh-CN', { numeric: true });
        else if (k === 'date') r = (x.mtime || 0) - (y.mtime || 0);
        else if (k === 'type') r = (x.type || '').localeCompare(y.type || '', 'zh-CN');
        else if (k === 'size') r = (x.size || 0) - (y.size || 0);
        else if (k === 'orig') r = (x.orig || '').localeCompare(y.orig || '', 'zh-CN');
        else if (k === 'deleted') r = (x.deleted || 0) - (y.deleted || 0);
        return r * d;
      });
    }

    const vmDir = () => !isSpecial(loc) && fs.norm(loc).toLowerCase() === F.P.vms.toLowerCase();
    function inclMenu(target, anchor) {
      ui.menu(Object.keys(F.LIBS).map(k2 => ({ label: F.LIBS[k2].name, icon: NS.icon(F.LIBS[k2].icon, 16), disabled: libPaths(k2).some(p => p.toLowerCase() === target.toLowerCase()),
        action: () => { const m = store.get('libExtra', {}); (m[k2] = m[k2] || []).push(target); store.set('libExtra', m); sys.emit('exopts'); go('::lib/' + k2); } })), { anchor });
    }
    function libLocations(k) {
      ui.dialog({ title: F.LIBS[k].name + '库位置', owner: win, w: 440, render(b, w, done) {
        const draw = () => {
          const extra = store.get('libExtra', {})[k] || [];
          b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:8px;padding:14px 18px"><b style="font-weight:400;color:#1e3287;font-size:14px">更改此库收集其内容的方式</b><div class="lib-locs">' +
            libPaths(k).map(p => '<div class="lib-loc">' + NS.icon(F.folderIcon(p), 32) + '<span>' + esc(fs.basename(p)) + '<br><small>' + esc(p) + '</small></span>' + (extra.indexOf(p) >= 0 ? '<button data-rm="' + esc(p) + '">删除(R)</button>' : '') + '</div>').join('') +
            '</div></div><div class="w7-dlg-btns"><button class="default ok">确定</button></div></div>';
          b.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const m = store.get('libExtra', {}); m[k] = (m[k] || []).filter(p => p !== x.getAttribute('data-rm')); store.set('libExtra', m); sys.emit('exopts'); draw(); });
          b.querySelector('.ok').onclick = () => done(true);
        };
        draw();
      } });
    }
    /* ---------- 导航 ---------- */
    function go(l, push) {
      if (!l) return;
      if (l === '::control') { sys.launch('control'); return; }
      if (/^::app\//.test(l)) { sys.launch(l.slice(6)); return; }
      if (l === '::dvd') { api.msg({ icon: 'warn', title: 'DVD RW 驱动器 (D:)', text: '请将光盘插入驱动器 D:。' }); return; }
      if (l === '::netpc') l = 'C:\\Users';
      if (l === '::router') { sys.launch('ie', { url: 'http://192.168.1.1/' }); return; }
      if (!isSpecial(l)) { if (!fs.isDir(l)) { api.msg({ icon: 'error', title: '资源管理器', text: 'Windows 找不到“' + l + '”。请检查拼写并重试。' }); return; } l = fs.norm(l); }
      if (push !== false && l !== loc) { back.push(loc); fwd.length = 0; }
      loc = l; searchKw = ''; searchIn.value = ''; q('.ex-sic').innerHTML = SEARCH_SVG; sel = new Set(); anchor = null;
      view = viewFor(loc);
      load();
    }
    function load() {
      items = searchKw ? searchItems(searchKw) : gather();
      sortItems(items);
      win.setTitle(searchKw ? '“' + searchKw + '”的搜索结果' : locName(loc));
      win.setIcon(NS.icon(locIcon(loc), 16));
      renderAddr(); renderCmd(); renderNav(); renderList(); renderDet(); renderPreview();
      q('.ex-back').disabled = !back.length; q('.ex-fwd').disabled = !fwd.length;
      searchIn.placeholder = '搜索 ' + locName(loc);
    }
    q('.ex-back').onclick = () => { if (!back.length) return; fwd.push(loc); go(back.pop(), false); };
    q('.ex-fwd').onclick = () => { if (!fwd.length) return; back.push(loc); go(fwd.pop(), false); };
    q('.ex-recent').onclick = e => {
      const hist = back.slice(-6).reverse();
      ui.menu([{ label: locName(loc), checked: true, radio: true }].concat(hist.map((l, i) => ({ label: locName(l), icon: NS.icon(locIcon(l), 16), action: () => { const n = back.length - 1 - i; const target = back[n]; fwd.push(loc); back.splice(n); go(target, false); } }))), { anchor: e.currentTarget });
    };
    q('.ex-refresh').onclick = () => { listEl.style.opacity = '.3'; setTimeout(() => { listEl.style.opacity = ''; load(); }, 120); };

    /* ---------- 地址栏 ---------- */
    function chain(l) {
      if (isSpecial(l)) {
        const sp = F.SPECIAL[l];
        if (sp && sp.lib) return [['::libraries', '库'], [l, sp.name]];
        return [[l, locName(l)]];
      }
      const parts = fs.split(l);
      const out = [['::computer', '计算机']];
      let p = '';
      parts.forEach((x, i) => { p = i ? p + '\\' + x : x; out.push([p, i ? x : F.driveName(x[0].toUpperCase())]); });
      return out;
    }
    function renderAddr() {
      q('.ex-aico').innerHTML = NS.icon(locIcon(loc), 16);
      const c = chain(loc);
      let html = '<span class="ex-cs" data-i="-1"></span>';
      c.forEach((x, i) => { html += '<span class="ex-cr" data-i="' + i + '">' + esc(x[1]) + '</span><span class="ex-cs" data-i="' + i + '"></span>'; });
      if (searchKw) html += '<span class="ex-cr ex-crs">“' + esc(searchKw) + '”的搜索结果</span>';
      crumbs.innerHTML = html;
      crumbs._chain = c;
      requestAnimationFrame(() => {
        const cr = crumbs.querySelectorAll('.ex-cr[data-i]'); let i = 0;
        while (crumbs.scrollWidth > crumbs.clientWidth + 1 && i < cr.length - 1) { cr[i].style.display = 'none'; const s = cr[i].nextElementSibling; if (s) s.style.display = 'none'; i++; }
        if (i) crumbs.firstElementChild.classList.add('more');
      });
      apath.value = isSpecial(loc) ? locName(loc) : fs.display(loc);
    }
    crumbs.addEventListener('click', e => {
      const c = crumbs._chain;
      const cr = e.target.closest('.ex-cr'), cs = e.target.closest('.ex-cs');
      if (cr && cr.hasAttribute('data-i')) { go(c[+cr.getAttribute('data-i')][0]); return; }
      if (cs) {
        const i = +cs.getAttribute('data-i');
        let kids;
        if (i < 0) kids = [['::desktop', '桌面'], ['::libraries', '库'], [F.HOME, sys.user().name], ['::computer', '计算机'], ['::network', '网络'], ['::control', '控制面板'], ['::recycle', '回收站']];
        else {
          const l = c[i][0];
          if (l === '::computer') kids = [['C:', '本地磁盘 (C:)']];
          else if (l === '::libraries') kids = Object.keys(F.LIBS).map(k => ['::lib/' + k, F.LIBS[k].name]);
          else if (!isSpecial(l)) { try { kids = fs.list(l).filter(s => s.isDir && !hiddenName(s.name)).map(s => [s.path, s.name]); } catch (er) { kids = []; } }
          else kids = [];
        }
        if (!kids.length) return;
        cs.classList.add('open');
        ui.menu(kids.map(k => ({ label: k[1], icon: NS.icon(locIcon(k[0]), 16), bold: !!(c[i + 1] && c[i + 1][0].toLowerCase() === k[0].toLowerCase()), action: () => go(k[0]) })), { anchor: cs }, { onClose: () => cs.classList.remove('open') });
        return;
      }
      editAddr();
    });
    function editAddr() { q('.ex-addr').classList.add('edit'); apath.focus(); apath.select(); }
    apath.addEventListener('blur', () => q('.ex-addr').classList.remove('edit'));
    apath.addEventListener('keydown', e => {
      if (e.key === 'Escape') { apath.blur(); renderAddr(); }
      if (e.key === 'Enter') {
        const v = apath.value.trim();
        apath.blur();
        const map = { '计算机': '::computer', '库': '::libraries', '网络': '::network', '回收站': '::recycle', '控制面板': '::control', '桌面': '::desktop', '文档': '::lib/docs', '图片': '::lib/pics', '音乐': '::lib/music', '视频': '::lib/videos', '游戏': '::games' };
        if (map[v]) return go(map[v]);
        if (/^(https?:|www\.)/i.test(v)) return sys.launch('ie', { url: v });
        if (fs.isDir(v)) return go(v);
        if (fs.isFile(v)) return sys.open(fs.norm(v));
        const app = Object.keys(NS.apps).map(k => NS.apps[k]).find(a => a.exe && a.exe.toLowerCase() === v.toLowerCase().replace(/\.exe$/, ''));
        if (app) return sys.launch(app.id);
        api.msg({ icon: 'error', title: '资源管理器', text: 'Windows 找不到“' + v + '”。请检查拼写并重试。' });
      }
    });
    q('.ex-adrop').onclick = () => {
      const hist = Array.from(new Set(back.slice().reverse())).slice(0, 8);
      ui.menu(hist.length ? hist.map(l => ({ label: isSpecial(l) ? locName(l) : fs.display(l), icon: NS.icon(locIcon(l), 16), action: () => go(l) })) : [{ label: '（无历史记录）', disabled: true }], { anchor: q('.ex-addr'), side: 'bottom' });
    };

    /* ---------- 搜索 ---------- */
    let sT = 0;
    searchIn.addEventListener('input', () => {
      clearTimeout(sT);
      sT = setTimeout(() => {
        searchKw = searchIn.value.trim();
        q('.ex-sic').innerHTML = searchKw ? '<span class="ex-sx">✕</span>' : SEARCH_SVG;
        const pg = q('.ex-prog'); pg.classList.remove('run'); void pg.offsetWidth; if (searchKw) pg.classList.add('run');
        sel = new Set(); load();
      }, 260);
    });
    q('.ex-sic').addEventListener('click', () => { if (!searchKw) return; searchIn.value = ''; searchIn.dispatchEvent(new Event('input')); });

    /* ---------- 命令栏 ---------- */
    function cmdItems() {
      const s = selItems(), one = s.length === 1 ? s[0] : null;
      const out = [{ k: 'org', label: '组织', dd: true }];
      if (loc === '::computer') return out.concat([{ k: 'sysprops', label: '系统属性' }, { k: 'uninstall', label: '卸载或更改程序' }, { k: 'cpl', label: '打开控制面板' }]);
      if (loc === '::recycle') return out.concat([{ k: 'empty', label: '清空回收站' }, s.length ? { k: 'restoresel', label: s.length > 1 ? '还原选定的项目' : '还原此项目' } : { k: 'restoreall', label: '还原所有项目' }]);
      if (loc === '::network') return out.concat([{ k: 'netcenter', label: '网络和共享中心' }, { k: 'addprinter', label: '添加打印机' }]);
      if (loc === '::games') return out;
      if (vmDir()) { out.push({ k: 'newvm', label: '创建虚拟机' }); if (one && one.stat && one.stat.ext === 'vmcx') out.push({ k: 'open', label: '启动', icon: NS.icon('vpc', 16) }); return out; }
      if (one && one.stat && !one.isDir) out.push({ k: 'open', label: '打开', icon: NS.icon(appIconFor(one), 16) });
      else out.push({ k: 'incl', label: '包含到库中', dd: true });
      if (one && one.stat && /^(png|jpg|jpeg|bmp|gif)$/.test(one.stat.ext)) out.push({ k: 'slideshow', label: '放映幻灯片' });
      if (one && one.stat && /^(mp3|wma|wav|wmv|mp4)$/.test(one.stat.ext)) out.push({ k: 'play', label: '播放' });
      out.push({ k: 'burn', label: '刻录' });
      if (dirFor(loc)) out.push({ k: 'newdir', label: '新建文件夹' });
      return out;
    }
    function appIconFor(it) { const t = F.typeOf(it.stat); return t.app && NS.apps[t.app] ? NS.apps[t.app].icon : 'file'; }
    function renderCmd() {
      q('.ex-cmdl').innerHTML = cmdItems().map(c => '<span class="ex-cb" data-k="' + c.k + '">' + (c.icon || '') + '<span>' + esc(c.label) + '</span>' + (c.dd ? '<i class="dd"></i>' : '') + '</span>').join('');
    }
    q('.ex-cmd').addEventListener('click', e => {
      const b = e.target.closest('.ex-cb'); if (!b) return;
      if (b.classList.contains('ex-vbtn')) { if (e.target.closest('.dd')) viewMenu(b); else { const order = ['l', 'list', 'details', 'tiles', 'content']; setView(order[(order.indexOf(view) + 1) % order.length]); } return; }
      if (b.classList.contains('ex-pbtn')) { setOpts({ preview: !opts().preview }); return; }
      if (b.classList.contains('ex-hbtn')) { sys.launch('help', { topic: 'explorer' }); return; }
      cmd(b.getAttribute('data-k'), b);
    });
    function cmd(k, b) {
      const s = selItems();
      switch (k) {
        case 'org': ui.menu(orgMenu(), { anchor: b }); break;
        case 'open': s.forEach(i => openItem(i)); break;
        case 'incl': { const target = s.length === 1 && s[0].stat && s[0].isDir ? s[0].path : dirFor(loc); if (target) inclMenu(target, b); break; }
        case 'newvm': NS.vpcWizard(sys, win); break;
        case 'burn': ui.msgbox({ title: '刻录到光盘', icon: 'info', text: '请将可写光盘插入驱动器 DVD RW 驱动器 (D:)。', owner: win }); break;
        case 'newdir': newAndRename('folder'); break;
        case 'slideshow': sys.launch('photos', { path: s[0].path, slideshow: true }); break;
        case 'play': sys.launch('wmp', { path: s[0].path }); break;
        case 'sysprops': sys.launch('control', { page: 'system' }); break;
        case 'uninstall': sys.launch('control', { page: 'programs' }); break;
        case 'cpl': sys.launch('control'); break;
        case 'empty': sys.emptyBin(); break;
        case 'restoreall': sys.bin.restore(items.map(i => i.binId)); break;
        case 'restoresel': sys.bin.restore(s.map(i => i.binId)); break;
        case 'netcenter': sys.launch('control', { page: 'network' }); break;
        case 'addprinter': sys.launch('control', { page: 'devices' }); break;
      }
    }
    function orgMenu() {
      const s = selItems(), dir = dirFor(loc), o = opts();
      const real = s.filter(i => i.stat);
      return [
        { label: '剪切', disabled: !real.length, key: 'Ctrl+X', action: () => sys.setClip('cut', real.map(i => i.path)) },
        { label: '复制', disabled: !real.length, key: 'Ctrl+C', action: () => sys.setClip('copy', real.map(i => i.path)) },
        { label: '粘贴', disabled: !sys.clip || !dir, key: 'Ctrl+V', action: () => sys.paste(dir) },
        { label: '撤消', disabled: true }, { label: '重做', disabled: true },
        '-',
        { label: '全选', key: 'Ctrl+A', action: () => setSel(items.map(i => i.key)) },
        '-',
        { label: '布局', sub: [
          { label: '菜单栏', checked: o.menubar, action: () => setOpts({ menubar: !o.menubar }) },
          { label: '细节窗格', checked: o.details, action: () => setOpts({ details: !o.details }) },
          { label: '预览窗格', checked: o.preview, action: () => setOpts({ preview: !o.preview }) },
          { label: '导航窗格', checked: o.nav, action: () => setOpts({ nav: !o.nav }) }
        ] },
        { label: '文件夹和搜索选项', action: folderOptions },
        '-',
        { label: '删除', disabled: !real.length, action: () => delSel() },
        { label: '重命名', disabled: real.length !== 1 || loc === '::recycle', action: () => rename(real[0]) },
        { label: '删除属性', disabled: true },
        { label: '属性', disabled: !real.length && !dir, action: () => sys.properties(real.length ? real[0].path : dir) },
        '-',
        { label: '关闭', action: () => win.close() }
      ];
    }
    function folderOptions() { NS.folderOptions(sys, win); }
    function viewMenu(b) { ui.menu(VIEWS.map(v => ({ label: v[1], radio: true, checked: view === v[0], action: () => setView(v[0]) })), { anchor: b }); }

    /* ---------- 导航窗格 ---------- */
    const navOpen = Object.assign({ fav: true, libs: true, comp: true }, store.get('navOpen', {}));
    function navRow(path, label, icon, depth, kids, key) {
      const k = key || path;
      const cur = !!path && sameLoc(path, loc);
      return '<div class="ex-ni' + (cur ? ' sel' : '') + '" data-p="' + esc(path || '') + '" data-k="' + esc(k) + '" style="padding-left:' + (2 + depth * 17) + 'px">' +
        '<i class="tw' + (kids ? (navOpen[k] ? ' open' : ' closed') : '') + '"></i>' + NS.icon(icon, 16) + '<span>' + esc(label) + '</span></div>';
    }
    function sameLoc(a, b) { if (isSpecial(a) || isSpecial(b)) return a === b; return fs.norm(a).toLowerCase() === fs.norm(b).toLowerCase(); }
    function subdirs(p) { try { return fs.list(p).filter(s => s.isDir && !hiddenName(s.name)); } catch (e) { return []; } }
    function navTree(p, depth) {
      let s = '';
      subdirs(p).forEach(d => {
        const has = subdirs(d.path).length > 0;
        s += navRow(d.path, d.name, F.folderIcon(d.path), depth, has, d.path.toLowerCase());
        if (has && navOpen[d.path.toLowerCase()]) s += navTree(d.path, depth + 1);
      });
      return s;
    }
    function renderNav() {
      let s = navRow('', '收藏夹', 'favorites', 0, true, 'fav');
      if (navOpen.fav) s += navRow(F.P.downloads, '下载', 'downloads', 1) + navRow('::desktop', '桌面', 'desktop-folder', 1) + navRow('::recent', '最近访问的位置', 'folder', 1);
      s += '<div class="ex-ngap"></div>' + navRow('::libraries', '库', 'libraries', 0, true, 'libs');
      if (navOpen.libs) Object.keys(F.LIBS).forEach(k => {
        const lk = '::lib/' + k;
        s += navRow(lk, F.LIBS[k].name, F.LIBS[k].icon, 1, true, lk);
        if (navOpen[lk]) libPaths(k).forEach((p, i) => {
          s += navRow(p, i === 0 ? F.LIBS[k].my : i === 1 ? F.LIBS[k].pub : fs.basename(p), F.folderIcon(p), 2, subdirs(p).length > 0, p.toLowerCase());
          if (navOpen[p.toLowerCase()]) s += navTree(p, 3);
        });
      });
      s += '<div class="ex-ngap"></div>' + navRow('::homegroup', '家庭组', 'cp-users', 0);
      s += '<div class="ex-ngap"></div>' + navRow('::computer', '计算机', 'computer', 0, true, 'comp');
      if (navOpen.comp) { s += navRow('C:', '本地磁盘 (C:)', 'drive-c', 1, true, 'c:'); if (navOpen['c:']) s += navTree('C:', 2); }
      s += '<div class="ex-ngap"></div>' + navRow('::network', '网络', 'network', 0);
      const st = navEl.scrollTop;
      navEl.innerHTML = s;
      navEl.scrollTop = st;
    }
    function toggleNav(k) { navOpen[k] = !navOpen[k]; store.set('navOpen', navOpen); renderNav(); }
    navEl.addEventListener('click', e => {
      const r = e.target.closest('.ex-ni'); if (!r) return;
      const k = r.getAttribute('data-k'), p = r.getAttribute('data-p');
      if (e.target.closest('.tw') && r.querySelector('.tw.open, .tw.closed')) { toggleNav(k); return; }
      if (p) go(p); else toggleNav(k);
    });
    navEl.addEventListener('dblclick', e => { const r = e.target.closest('.ex-ni'); if (!r || e.target.closest('.tw')) return; if (r.querySelector('.tw.open, .tw.closed')) toggleNav(r.getAttribute('data-k')); });
    navEl.addEventListener('contextmenu', e => {
      e.preventDefault();
      const r = e.target.closest('.ex-ni'); if (!r) return;
      const p = r.getAttribute('data-p'); if (!p) return;
      const pt = ui.local(e.clientX, e.clientY);
      ui.menu([{ label: '展开', action: () => { navOpen[r.getAttribute('data-k')] = true; renderNav(); } }, '-', { label: '在新窗口中打开(E)', action: () => sys.launch('explorer', { path: p }) },
        !isSpecial(p) ? { label: '粘贴(P)', disabled: !sys.clip, action: () => sys.paste(p) } : null, '-', { label: '属性(R)', disabled: isSpecial(p), action: () => sys.properties(p) }], { x: pt.x, y: pt.y });
    });

    /* ---------- 内容区 ---------- */
    const thumbable = it => it.stat && /^(png|jpg|jpeg|gif|bmp|svg|webp)$/.test(it.stat.ext);
    function thumb(it, size) {
      if (thumbable(it) && size >= 48) {
        let src = ''; try { src = fs.read(it.path); } catch (e) {}
        if (/^data:image/.test(src)) return '<span class="ex-thumb" style="width:' + size + 'px;height:' + size + 'px"><img src="' + src + '" alt=""></span>';
      }
      return NS.icon(it.icon, size, { lnk: it.lnk });
    }
    function cols() {
      if (loc === '::recycle') return [['name', '名称', 200], ['orig', '原位置', 210], ['deleted', '删除日期', 130], ['size', '大小', 70], ['type', '项目类型', 120]];
      if (searchKw) return [['name', '名称', 200], ['folder', '文件夹', 220], ['date', '修改日期', 130], ['type', '类型', 110], ['size', '大小', 70]];
      if (loc === '::computer') return [['name', '名称', 200], ['type', '类型', 120], ['total', '总大小', 90], ['free', '可用空间', 90]];
      return [['name', '名称', 220], ['date', '修改日期', 130], ['type', '类型', 130], ['size', '大小', 80]];
    }
    function cellVal(it, c) {
      switch (c) {
        case 'date': return it.mtime ? F.fmtDate(it.mtime) : '';
        case 'type': return it.type || '';
        case 'size': return it.size != null && !it.isDir ? F.fmtSizeKB(it.size) : '';
        case 'orig': return it.orig || '';
        case 'deleted': return it.deleted ? F.fmtDate(it.deleted) : '';
        case 'folder': return it.folder ? fs.display(it.folder) : '';
        case 'total': return it.drive ? '100 GB' : '';
        case 'free': return it.drive ? ((it.drive.total - it.drive.used) / 1073741824).toFixed(1) + ' GB' : '';
      }
      return '';
    }
    function renderList() {
      const st = listEl.scrollTop;
      listEl.className = 'ex-list v-' + view;
      const ch = q('.ex-colhead');
      const empty = loc === '::homegroup' ? '<div class="ex-hg">' + NS.icon('cp-users', 48) + '<div><b>与运行 Windows 7 的其他家庭计算机共享</b><p>网络上的其他计算机上没有检测到家庭组。</p><span class="w7-link" data-a="hg">了解有关家庭组的详细信息</span></div></div>'
        : searchKw ? '<div class="ex-empty">没有与搜索条件匹配的项。</div>' : '<div class="ex-empty">该文件夹为空。</div>';
      if (view === 'details') {
        const cs = cols();
        ch.style.display = '';
        ch.innerHTML = cs.map(c => '<span class="ex-ch' + (sortBy === c[0] ? ' sorted' + (sortDir < 0 ? ' desc' : '') : '') + '" data-c="' + c[0] + '" style="width:' + c[2] + 'px">' + esc(c[1]) + '</span>').join('');
        listEl.innerHTML = items.length ? items.map(it => '<div class="ex-it" data-k="' + esc(it.key) + '"><span class="c0" style="width:' + cs[0][2] + 'px">' + NS.icon(it.icon, 16, { lnk: it.lnk }) + '<span class="nm">' + esc(it.name) + '</span></span>' +
          cs.slice(1).map(c => '<span class="cx" style="width:' + c[2] + 'px">' + esc(cellVal(it, c[0])) + '</span>').join('') + '</div>').join('') : empty;
      } else {
        ch.style.display = 'none';
        if (!items.length) listEl.innerHTML = empty;
        else if (view === 'tiles' && (loc === '::computer' || loc === '::network')) {
          const groups = [];
          items.forEach(it => { let g = groups.find(x => x.name === it.group); if (!g) groups.push(g = { name: it.group, items: [] }); g.items.push(it); });
          listEl.innerHTML = groups.map(g => '<div class="ex-grp"><span>' + esc(g.name) + ' (' + g.items.length + ')</span></div><div class="ex-gwrap">' + g.items.map(tileHtml).join('') + '</div>').join('');
        } else listEl.innerHTML = items.map(view === 'tiles' ? tileHtml : view === 'content' ? contentHtml : iconHtml).join('');
      }
      paintSel();
      listEl.scrollTop = st;
      const lh = q('.ex-libhead');
      const sp = F.SPECIAL[loc];
      if (sp && sp.lib && !searchKw) {
        lh.style.display = '';
        lh.innerHTML = '<div><div class="lh-t">' + esc(sp.name) + '库</div><div class="lh-s">包括: <span class="w7-link lh-loc">' + libPaths(sp.lib).length + ' 个位置</span></div></div><div class="lh-r">排列方式: <span class="w7-link lh-sort">' + ({ name: '名称', date: '修改日期', type: '类型', size: '大小' }[sortBy] || '名称') + ' ▾</span></div>';
      } else lh.style.display = 'none';
    }
    function iconHtml(it) {
      const sz = { xl: 192, l: 96, m: 48, s: 16, list: 16 }[view];
      return '<div class="ex-it" data-k="' + esc(it.key) + '"><span class="ic">' + thumb(it, sz) + '</span><span class="nm">' + esc(it.name) + '</span></div>';
    }
    function tileHtml(it) {
      let sub = esc(it.type || '');
      if (it.drive) {
        const pct = Math.round(it.drive.used / it.drive.total * 100);
        sub = '<span class="ex-bar"><i style="width:' + pct + '%"></i></span>' + ((it.drive.total - it.drive.used) / 1073741824).toFixed(1) + ' GB 可用，共 100 GB';
      } else if (it.size != null && !it.isDir) sub += '<br>' + F.fmtSizeKB(it.size);
      return '<div class="ex-it" data-k="' + esc(it.key) + '"><span class="ic">' + thumb(it, 48) + '</span><span class="tx"><span class="nm">' + esc(it.name) + '</span><span class="sb">' + sub + '</span></span></div>';
    }
    function contentHtml(it) {
      return '<div class="ex-it" data-k="' + esc(it.key) + '"><span class="ic">' + thumb(it, 32) + '</span><span class="tx"><span class="nm">' + esc(it.name) + '</span><span class="sb">' + esc(it.type || '') + '</span></span>' +
        '<span class="rt"><span>修改日期: ' + (it.mtime ? F.fmtDate(it.mtime) : '') + '</span><span>' + (it.size != null && !it.isDir ? '大小: ' + F.fmtSizeKB(it.size) : '') + '</span></span></div>';
    }
    q('.ex-colhead').addEventListener('click', e => {
      const c = e.target.closest('.ex-ch'); if (!c) return;
      const k = c.getAttribute('data-c');
      if (sortBy === k) sortDir = -sortDir; else { sortBy = k; sortDir = 1; }
      sortItems(items); renderList();
    });
    q('.ex-libhead').addEventListener('click', e => {
      const k = F.SPECIAL[loc] && F.SPECIAL[loc].lib; if (!k) return;
      if (e.target.closest('.lh-sort')) { ui.menu([['name', '名称'], ['date', '修改日期'], ['type', '类型'], ['size', '大小']].map(x => ({ label: x[1], radio: true, checked: sortBy === x[0], action: () => { sortBy = x[0]; sortDir = 1; sortItems(items); renderList(); } })), { anchor: e.target.closest('.lh-sort') }); return; }
      if (e.target.closest('.lh-loc')) libLocations(k);
    });
    listEl.addEventListener('click', e => { if (e.target.closest('[data-a="hg"]')) sys.launch('help', { topic: 'homegroup' }); });

    /* ---------- 选择 ---------- */
    const itemByKey = k => items.find(i => i.key === k);
    function selItems() { return items.filter(i => sel.has(i.key)); }
    function setSel(keys) { sel = new Set(keys); paintSel(); renderDet(); renderCmd(); renderPreview(); }
    function paintSel() {
      const cut = sys.clip && sys.clip.op === 'cut' ? sys.clip.paths.map(p => p.toLowerCase()) : [];
      listEl.querySelectorAll('.ex-it').forEach(e => { const k = e.getAttribute('data-k'); e.classList.toggle('sel', sel.has(k)); e.classList.toggle('cut', cut.indexOf(k) >= 0); });
    }
    listEl.addEventListener('pointerdown', e => {
      listEl.focus({ preventScroll: true });
      const it = e.target.closest('.ex-it');
      if (!it) { if (e.button === 0) { if (!e.ctrlKey) setSel([]); marquee(e); } else if (e.button === 2) setSel([]); return; }
      const k = it.getAttribute('data-k');
      if (e.button === 2) { if (!sel.has(k)) setSel([k]); return; }
      if (e.ctrlKey) { const s = new Set(sel); s.has(k) ? s.delete(k) : s.add(k); anchor = k; setSel(s); return; }
      if (e.shiftKey && anchor) {
        const a = items.findIndex(i => i.key === anchor), b = items.findIndex(i => i.key === k);
        setSel(items.slice(Math.min(a, b), Math.max(a, b) + 1).map(i => i.key)); return;
      }
      anchor = k;
      if (!sel.has(k)) setSel([k]);
      if (e.button === 0) dragItems(e);
    });
    function marquee(e) {
      const lr = listEl.getBoundingClientRect(), s = OSSim.screen.scale || 1;
      const p0 = { x: (e.clientX - lr.left) / s + listEl.scrollLeft, y: (e.clientY - lr.top) / s + listEl.scrollTop };
      let mq = null; const base = new Set(e.ctrlKey ? sel : []);
      const rects = Array.from(listEl.querySelectorAll('.ex-it')).map(el => ({ k: el.getAttribute('data-k'), x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
      const mv = ev => {
        const p = { x: (ev.clientX - lr.left) / s + listEl.scrollLeft, y: (ev.clientY - lr.top) / s + listEl.scrollTop };
        if (!mq) { if (Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) < 4) return; mq = h('<div class="w7-marquee"></div>'); listEl.appendChild(mq); }
        const x = Math.min(p.x, p0.x), y = Math.min(p.y, p0.y), w = Math.abs(p.x - p0.x), hh = Math.abs(p.y - p0.y);
        Object.assign(mq.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
        const ks = new Set(base);
        rects.forEach(r => { if (r.x < x + w && r.x + r.w > x && r.y < y + hh && r.y + r.h > y) ks.add(r.k); });
        sel = ks; paintSel();
      };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (mq) { mq.remove(); setSel(sel); } };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    /* 拖到文件夹（列表或导航窗格）= 移动；按住 Ctrl = 复制；拖到回收站 = 删除 */
    function dragItems(e) {
      const src = selItems().filter(i => i.stat); if (!src.length) return;
      let ghost = null, target = null;
      const sx = e.clientX, sy = e.clientY;
      const mv = ev => {
        if (!ghost) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return; ghost = h('<div class="ex-ghost">' + NS.icon(src[0].icon, 32) + (src.length > 1 ? '<b>' + src.length + '</b>' : '') + '</div>'); sys.root.appendChild(ghost); }
        const p = ui.local(ev.clientX, ev.clientY); ghost.style.left = (p.x + 8) + 'px'; ghost.style.top = (p.y + 8) + 'px';
        const el = document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.classList && (x.classList.contains('ex-it') || x.classList.contains('ex-ni') || x.classList.contains('w7-dicon')));
        let tp = null;
        if (el && el.classList.contains('ex-it')) { const w = el.closest('.wm-win'); const it = w === win.el ? itemByKey(el.getAttribute('data-k')) : null; if (it && it.isDir && it.stat && !sel.has(it.key)) tp = it.path; }
        else if (el && el.classList.contains('ex-ni')) { const p2 = el.getAttribute('data-p'); tp = p2 === '::recycle' ? '::recycle' : dirFor(p2 || ''); }
        else if (el && el.classList.contains('w7-dicon')) { const k = el.getAttribute('data-k'); tp = k === 's:recycle' ? '::recycle' : null; }
        if (target && target.el !== el) target.el.classList.remove('drop');
        target = tp ? { el, path: tp } : null; if (target) el.classList.add('drop');
        ghost.classList.toggle('copy', ev.ctrlKey);
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (ghost) ghost.remove();
        if (!target) return;
        target.el.classList.remove('drop');
        if (target.path === '::recycle') { sys.bin.recycle(src.map(i => i.path)); return; }
        src.forEach(i => { try { if (ev.ctrlKey) fs.cp(i.path, target.path, { recursive: true }); else fs.mv(i.path, target.path); } catch (er) { api.msg({ icon: 'error', title: '移动文件', text: String(er.message || er) }); } });
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    listEl.addEventListener('dblclick', e => { const it = e.target.closest('.ex-it'); if (it) openItem(itemByKey(it.getAttribute('data-k'))); });
    function openItem(it, newWin) {
      if (!it) return;
      if (loc === '::recycle') { sys.properties(it.path); return; }
      if (it.app) { sys.launch(it.app); return; }
      if (it.isDir || /^::/.test(it.path)) { if (newWin) sys.launch('explorer', { path: it.path }); else go(it.path); return; }
      sys.open(it.path);
    }

    /* ---------- 右键 ---------- */
    listEl.addEventListener('contextmenu', e => {
      e.preventDefault();
      const p = ui.local(e.clientX, e.clientY);
      const it = e.target.closest('.ex-it');
      ui.menu(it ? itemMenu() : bgMenu(), { x: p.x, y: p.y });
    });
    function bgMenu() {
      const dir = dirFor(loc);
      if (loc === '::recycle') return [{ label: '查看(V)', sub: viewSub() }, { label: '排序方式(O)', sub: sortSub() }, { label: '刷新(E)', action: load }, '-', { label: '清空回收站(B)', disabled: !items.length, action: () => sys.emptyBin() }, { label: '还原所有项目', disabled: !items.length, action: () => cmd('restoreall') }];
      const m = [{ label: '查看(V)', sub: viewSub() }, { label: '排序方式(O)', sub: sortSub() }, { label: '刷新(E)', action: load }];
      if (dir) {
        m.push('-', { label: '粘贴(P)', disabled: !sys.clip, action: () => sys.paste(dir) }, { label: '粘贴快捷方式(S)', disabled: !sys.clip, action: () => sys.clip.paths.forEach(src => { const n = fs.uniqueName(dir, F.stripExt(fs.basename(src)) + ' - 快捷方式', '.lnk'); fs.write(fs.norm(n, dir), JSON.stringify({ target: src })); }) },
          '-',
          { label: '新建(W)', sub: [
            { label: '文件夹(F)', icon: NS.icon('folder', 16), action: () => newAndRename('folder') },
            { label: '快捷方式(S)', icon: NS.icon('file-exe', 16), action: () => newAndRename('lnk') }, '-',
            { label: '位图图像', icon: NS.icon('file-img', 16), action: () => newAndRename('bmp') },
            { label: 'Microsoft Word 文档', icon: NS.icon('off:doc', 16), action: () => newAndRename('docx') },
            { label: 'Microsoft PowerPoint 演示文稿', icon: NS.icon('off:slides', 16), action: () => newAndRename('pptx') },
            { label: '文本文档', icon: NS.icon('file-txt', 16), action: () => newAndRename('txt') },
            { label: 'Microsoft Excel 工作表', icon: NS.icon('off:sheet', 16), action: () => newAndRename('xlsx') }
          ] }, '-', { label: '属性(R)', action: () => sys.properties(dir) });
      } else if (loc === '::computer') m.push('-', { label: '添加一个网络位置(L)', disabled: true }, '-', { label: '属性(R)', action: () => sys.launch('control', { page: 'system' }) });
      return m;
    }
    function viewSub() { return VIEWS.map(v => ({ label: v[1], radio: true, checked: view === v[0], action: () => setView(v[0]) })); }
    function sortSub() {
      const cs = cols();
      return cs.filter(c => ['name', 'date', 'type', 'size', 'orig', 'deleted'].indexOf(c[0]) >= 0).map(c => ({ label: c[1], radio: true, checked: sortBy === c[0], action: () => { sortBy = c[0]; sortItems(items); renderList(); } }))
        .concat(['-', { label: '递增(A)', radio: true, checked: sortDir > 0, action: () => { sortDir = 1; sortItems(items); renderList(); } }, { label: '递减(D)', radio: true, checked: sortDir < 0, action: () => { sortDir = -1; sortItems(items); renderList(); } }]);
    }
    function itemMenu() {
      const s = selItems(), one = s.length === 1 ? s[0] : null;
      if (loc === '::recycle') return [{ label: '还原(E)', action: () => cmd('restoresel') }, '-', { label: '剪切(T)', disabled: true }, '-', { label: '删除(D)', action: () => delSel() }, '-', { label: '属性(R)', action: () => sys.properties(s[0].path) }];
      if (one && !one.stat) return [{ label: '打开(O)', bold: true, action: () => openItem(one) }, { label: '在新窗口中打开(E)', action: () => openItem(one, true) }, '-', { label: '属性(R)', action: () => one.drive ? sys.properties('C:') : sys.launch('control', { page: 'system' }) }];
      const real = s.filter(i => i.stat), paths = real.map(i => i.path);
      const st = one && one.stat;
      const img = st && /^(png|jpg|jpeg|bmp|gif)$/.test(st.ext);
      return [
        { label: '打开(O)', bold: true, action: () => s.forEach(i => openItem(i)) },
        st && st.isDir ? { label: '在新窗口中打开(E)', action: () => openItem(one, true) } : null,
        st && st.ext === 'txt' ? { label: '编辑(E)', action: () => sys.open(one.path, { app: 'notepad' }) } : null,
        img ? { label: '编辑(E)', action: () => sys.open(one.path, { app: 'paint' }) } : null,
        img ? { label: '设置为桌面背景(B)', action: () => sys.applyTheme({ wall: one.path, pos: 'fill' }) } : null,
        st && !st.isDir ? { label: '打开方式(H)', sub: [['notepad', '记事本'], ['paint', '画图'], ['photos', 'Windows 照片查看器'], ['ie', 'Internet Explorer'], ['wmp', 'Windows Media Player'], ['winword', 'Microsoft Word 2010'], ['excel', 'Microsoft Excel 2010'], ['powerpnt', 'Microsoft PowerPoint 2010']].map(a => ({ label: a[1], icon: NS.icon(NS.apps[a[0]].icon, 16), action: () => sys.open(one.path, { app: a[0] }) })) } : null,
        st && st.isDir ? { label: '包含到库中(I)', sub: Object.keys(F.LIBS).map(k => ({ label: F.LIBS[k].name, disabled: libPaths(k).some(p => p.toLowerCase() === st.path.toLowerCase()), action: () => { const m = store.get('libExtra', {}); (m[k] = m[k] || []).push(st.path); store.set('libExtra', m); sys.emit('exopts'); go('::lib/' + k); } })) } : null,
        '-',
        { label: '发送到(N)', sub: [
          { label: '桌面快捷方式', icon: NS.icon('desktop-folder', 16), action: () => paths.forEach(p => { const n = fs.uniqueName(F.P.desktop, F.stripExt(fs.basename(p)) + ' - 快捷方式', '.lnk'); fs.write(fs.norm(n, F.P.desktop), JSON.stringify({ target: p })); }) },
          { label: '文档', icon: NS.icon('lib-docs', 16), action: () => { sys.setClip('copy', paths); sys.paste(F.P.docs); } }
        ] },
        '-',
        { label: '剪切(T)', action: () => sys.setClip('cut', paths) },
        { label: '复制(C)', action: () => sys.setClip('copy', paths) },
        '-',
        { label: '创建快捷方式(S)', disabled: !dirFor(loc), action: () => paths.forEach(p => { const d = dirFor(loc); const n = fs.uniqueName(d, F.stripExt(fs.basename(p)) + ' - 快捷方式', '.lnk'); fs.write(fs.norm(n, d), JSON.stringify({ target: p })); }) },
        { label: '删除(D)', action: () => delSel() },
        { label: '重命名(M)', disabled: !one, action: () => rename(one) },
        '-',
        { label: '属性(R)', action: () => sys.properties(s[0].path) }
      ];
    }
    function delSel(permanent) {
      const s = selItems();
      if (loc === '::recycle') {
        if (!s.length) return;
        ui.msgbox({ title: '删除文件', icon: 'warn', text: s.length === 1 ? '确实要永久删除此文件吗？\n\n' + s[0].name : '确实要永久删除这 ' + s.length + ' 项吗？', buttons: ['是(Y)', '否(N)'], owner: win }).then(r => { if (r === '是(Y)') sys.bin.remove(s.map(i => i.binId)); });
        return;
      }
      sys.deleteFiles(s.filter(i => i.stat).map(i => i.path), win, permanent);
    }
    function newAndRename(kind) {
      const dir = dirFor(loc); if (!dir) return;
      const p = sys.newItem(dir, kind); if (!p) return;
      if (isSpecial(loc) && !F.SPECIAL[loc].lib && loc !== '::desktop') return;
      load();
      const it = itemByKey(p.toLowerCase());
      if (it) { setSel([it.key]); setTimeout(() => rename(it), 20); }
    }

    /* ---------- 重命名 ---------- */
    function rename(it) {
      if (!it || !it.stat) return;
      const el = listEl.querySelector('.ex-it[data-k="' + CSS.escape(it.key) + '"]'); if (!el) return;
      const nm = el.querySelector('.nm');
      const name = it.stat.name;
      const shown = F.shownName(it.stat, opts().ext);
      const hiddenExt = name.slice(shown.length);
      const inp = h('<input class="ex-ren" spellcheck="false">');
      inp.value = shown;
      nm.style.visibility = 'hidden';
      nm.parentNode.insertBefore(inp, nm);
      inp.focus();
      const dot = it.isDir || hiddenExt ? -1 : shown.lastIndexOf('.');
      inp.setSelectionRange(0, dot > 0 ? dot : shown.length);
      let done = false;
      const fin = ok => {
        if (done) return; done = true;
        const v = inp.value.trim(); inp.remove(); nm.style.visibility = '';
        if (!ok || !v) return;
        const full = v + hiddenExt;
        if (full === name) return;
        if (/[\\/:*?"<>|]/.test(v)) { api.msg({ icon: 'error', text: '文件名不能包含下列任何字符:\n\\ / : * ? " < > |' }); return; }
        const np = fs.norm(full, fs.dirname(it.path));
        if (fs.exists(np) && np.toLowerCase() !== it.path.toLowerCase()) { api.msg({ icon: 'warn', title: '重命名文件', text: '此位置已经存在名称为“' + full + '”的文件。' }); return; }
        try { fs.mv(it.path, np); } catch (e) { api.msg({ icon: 'error', text: String(e.message || e) }); return; }
        sel = new Set([np.toLowerCase()]);
      };
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); });
      inp.addEventListener('blur', () => fin(true));
      inp.addEventListener('pointerdown', e => e.stopPropagation());
      inp.addEventListener('dblclick', e => e.stopPropagation());
    }

    /* ---------- 细节窗格 / 预览窗格 ---------- */
    function renderDet() {
      if (!opts().details) return;
      const s = selItems();
      let ic, l1, l2 = '', props = [];
      if (s.length === 1) {
        const it = s[0];
        ic = thumb(it, 48); l1 = it.name; l2 = it.type || '';
        if (it.drive) props = [['已用空间', '<span class="ex-bar"><i style="width:' + Math.round(it.drive.used / it.drive.total * 100) + '%"></i></span>'], ['总大小', '100 GB'], ['可用空间', ((it.drive.total - it.drive.used) / 1073741824).toFixed(1) + ' GB'], ['文件系统', 'NTFS']];
        else if (it.stat) {
          props = [['修改日期', F.fmtDate(it.mtime)]];
          if (!it.isDir) props.push(['大小', F.fmtSize(it.size)]);
          props.push(['创建日期', F.fmtDate(it.ctime || it.mtime)]);
          if (it.deleted) props.push(['原位置', esc(it.orig)], ['删除日期', F.fmtDate(it.deleted)]);
        }
      } else if (s.length > 1) {
        ic = NS.icon('docs', 48); l1 = '已选择 ' + s.length + ' 项';
        props = [['大小', F.fmtSize(s.reduce((a, i) => a + (i.size || 0), 0))]];
      } else {
        ic = NS.icon(locIcon(loc), 48);
        l1 = items.length + ' 个对象';
        if (loc === '::computer') { l1 = sys.pcName(); props = [['工作组', 'WORKGROUP'], ['内存', '8.00 GB'], ['处理器', 'Virtual CPU @ 3.20GHz']]; }
        if (loc === '::recycle') l1 = items.length + ' 个项目';
      }
      det.innerHTML = '<span class="dic">' + ic + '</span><div class="dtx"><div class="d1">' + esc(l1) + '</div>' + (l2 ? '<div class="d2">' + esc(l2) + '</div>' : '') + '</div>' +
        '<div class="dpr">' + props.map(p => '<div><span class="dk">' + p[0] + ':</span> <span class="dv">' + p[1] + '</span></div>').join('') + '</div>';
    }
    function renderPreview() {
      const pv = q('.ex-preview');
      if (!opts().preview) return;
      const s = selItems();
      if (s.length !== 1 || !s[0].stat || s[0].isDir) { pv.innerHTML = '<div class="pv-none">选择要预览的文件。</div>'; return; }
      const it = s[0];
      let d = ''; try { d = fs.read(it.path); } catch (e) {}
      if (thumbable(it) && /^data:image/.test(d)) pv.innerHTML = '<div class="pv-img"><img src="' + d + '"></div>';
      else if (F.typeOf(it.stat).app === 'notepad') pv.innerHTML = '<pre class="pv-txt">' + esc(d.slice(0, 4000)) + '</pre>';
      else pv.innerHTML = '<div class="pv-none">无预览。</div>';
    }
    function applyLayout() {
      const o = opts();
      const ex = body.querySelector('.ex');
      ex.classList.toggle('no-det', !o.details); ex.classList.toggle('no-nav', !o.nav); ex.classList.toggle('pv', o.preview);
      q('.ex-pbtn').classList.toggle('on', o.preview);
      const mb = q('.ex-mbar');
      mb.innerHTML = '';
      if (o.menubar) api.menubar([
        { label: '文件(F)', items: () => [{ label: '新建窗口(N)', action: () => sys.launch('explorer', { path: loc }) }, '-', { label: '关闭(C)', action: () => win.close() }] },
        { label: '编辑(E)', items: () => orgMenu().slice(0, 7) },
        { label: '查看(V)', items: () => viewSub().concat(['-', { label: '刷新(R)', key: 'F5', action: load }]) },
        { label: '工具(T)', items: () => [{ label: '文件夹选项(O)...', action: folderOptions }] },
        { label: '帮助(H)', items: () => [{ label: '查看帮助(H)', action: () => sys.launch('help') }, '-', { label: '关于 Windows(A)', action: () => sys.launch('winver') }] }
      ], mb);
      mb.style.display = o.menubar ? '' : 'none';
    }
    const split = q('.ex-split'); let w0 = 0;
    OSSim.u.drag(split, { start: () => { w0 = navEl.offsetWidth; }, move: (e, p) => { navEl.style.width = Math.max(120, Math.min(400, w0 + p.dx)) + 'px'; } });

    /* ---------- 键盘 ---------- */
    listEl.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'Delete') { delSel(e.shiftKey); e.preventDefault(); }
      else if (k === 'F2') { const s = selItems(); if (s.length === 1) rename(s[0]); e.preventDefault(); }
      else if (k === 'Enter') selItems().forEach(i => openItem(i));
      else if (k === 'Backspace' || (e.altKey && k === 'ArrowLeft')) { q('.ex-back').click(); e.preventDefault(); }
      else if (e.altKey && k === 'ArrowRight') q('.ex-fwd').click();
      else if (e.altKey && k === 'ArrowUp') { if (!isSpecial(loc)) { const p = fs.dirname(loc); if (p && p.toLowerCase() !== loc.toLowerCase() && !/^[a-z]:\\$/i.test(loc + '\\')) go(p); else go('::computer'); } }
      else if (k === 'F5') { load(); e.preventDefault(); }
      else if (e.ctrlKey && /^[aA]$/.test(k)) { setSel(items.map(i => i.key)); e.preventDefault(); }
      else if (e.ctrlKey && /^[cC]$/.test(k)) sys.setClip('copy', selItems().filter(i => i.stat).map(i => i.path));
      else if (e.ctrlKey && /^[xX]$/.test(k)) sys.setClip('cut', selItems().filter(i => i.stat).map(i => i.path));
      else if (e.ctrlKey && /^[vV]$/.test(k)) { const d = dirFor(loc); if (d) sys.paste(d); }
      else if (e.ctrlKey && /^[nN]$/.test(k)) { e.preventDefault(); sys.launch('explorer', { path: loc }); }
      else if (e.ctrlKey && /^[wW]$/.test(k)) { e.preventDefault(); win.close(); }
      else if (k === 'F3' || (e.ctrlKey && /^[fF]$/.test(k))) { searchIn.focus(); e.preventDefault(); }
      else if (k === 'F4') { editAddr(); e.preventDefault(); }
      else if (/^Arrow(Up|Down|Left|Right)$/.test(k) && items.length) {
        const els = Array.from(listEl.querySelectorAll('.ex-it'));
        const cur = els.findIndex(x => x.getAttribute('data-k') === anchor);
        let n = cur < 0 ? 0 : cur;
        if (cur >= 0) {
          const x0 = els[cur].offsetLeft, y0 = els[cur].offsetTop;
          const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
          let best = -1, bd = 1e9;
          els.forEach((el, i) => {
            const dx = el.offsetLeft - x0, dy = el.offsetTop - y0;
            if (i === cur) return;
            if (dir[0] && (Math.sign(dx) !== dir[0] || Math.abs(dy) > 4)) return;
            if (dir[1] && (Math.sign(dy) !== dir[1] || Math.abs(dx) > 4)) return;
            const d = Math.abs(dx) + Math.abs(dy); if (d < bd) { bd = d; best = i; }
          });
          if (best >= 0) n = best;
        }
        anchor = els[n].getAttribute('data-k'); setSel([anchor]);
        els[n].scrollIntoView({ block: 'nearest' });
        e.preventDefault();
      }
    });
    win.on('focus', () => setTimeout(() => { if (!body.contains(document.activeElement)) listEl.focus({ preventScroll: true }); }, 0));

    /* ---------- 文件变化 ---------- */
    const reload = OSSim.u.debounce(() => {
      if (!isSpecial(loc) && !fs.isDir(loc)) { go(fs.dirname(loc) || '::computer', false); return; }
      const keep = sel; items = searchKw ? searchItems(searchKw) : gather(); sortItems(items);
      sel = new Set(Array.from(keep).filter(k => itemByKey(k)));
      renderList(); renderNav(); renderDet(); renderCmd();
    }, 80);
    api.fsOn(() => { if (isSpecial(loc) && !F.SPECIAL[loc]) return; reload(); });
    api.on('bin', () => { if (loc === '::recycle') reload(); });
    api.on('clip', paintSel);
    api.on('exopts', () => { applyLayout(); load(); });

    view = viewFor(loc);
    applyLayout();
    if (searchKw) searchIn.value = searchKw;
    load();
    setTimeout(() => listEl.focus({ preventScroll: true }), 50);
    win.go = go;
  }

  NS.defineApp({
    id: 'explorer', name: 'Windows 资源管理器', icon: 'explorer', exe: 'explorer', menu: '附件', keywords: 'explorer 文件 资源管理器 我的电脑',
    w: 840, h: 560, minW: 420, minH: 300, glass: true,
    title: a => (a.path ? NS.files.dispName(a.path) : '库'),
    render,
    jump(sys) {
      const F = NS.files;
      return [{ header: '常用', items: [['::lib/docs', '文档', 'lib-docs'], ['::lib/pics', '图片', 'lib-pics'], ['::lib/music', '音乐', 'lib-music'], ['::lib/videos', '视频', 'lib-videos'], [F.P.downloads, '下载', 'downloads'], ['::computer', '计算机', 'computer']].map(x => ({ label: x[1], icon: x[2], action: () => sys.open(x[0]) })) }];
    }
  });
  NS.defineApp({ id: 'computer', name: '计算机', icon: 'computer', hidden: true, launch: sys => sys.launch('explorer', { path: '::computer' }) });
  NS.defineApp({ id: 'recycle', name: '回收站', icon: 'recycle-empty', hidden: true, launch: sys => sys.launch('explorer', { path: '::recycle' }) });
})();
