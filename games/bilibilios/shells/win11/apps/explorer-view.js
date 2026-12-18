/* Win11 · 文件资源管理器：列表视图 / 项目 / 右键菜单   NS.expl */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  const X = NS.expl = {};

  /* 当前位置的项目 */
  X.items = function (ex) {
    const { sys, fs } = ex, F = sys.F, t = ex.tab, p = t.path, hid = sys.prefs().showHidden;
    const fromSt = st => ({ key: st.path, name: st.name, path: st.path, isDir: st.isDir, st, size: st.size, mtime: st.mtime, type: st.isDir ? '文件夹' : F.typeName(st), icon: F.iconOf(st, fs) });
    let out = [];
    if (t.q) { const q = t.q.toLowerCase(), base = /^::/.test(p) ? F.HOME : p; fs.walk(base, st => { if (out.length < 300 && st.path !== base && st.name.toLowerCase().indexOf(q) >= 0 && st.path.toLowerCase().indexOf('$recycle') < 0) out.push(fromSt(st)); }); return out; }
    if (p === '::pc') {
      return ['C:\\', 'D:\\'].filter(d => fs.exists(d)).map(d => fs.stat(d)).map(st => { const m = F.measure(fs, st.path); const tot = 256 * 1073741824; return { key: st.path, name: F.driveLabel(st.path), path: st.path, isDir: true, drive: true, type: '本地磁盘', icon: st.path[0] === 'C' ? 'drive-c' : 'drive', size: m.size, total: tot, mtime: 0 }; });
    }
    if (p === '::home') return [['desktop', '桌面'], ['downloads', '下载'], ['docs', '文档'], ['pics', '图片'], ['music', '音乐'], ['videos', '视频']].map(a => ({ key: F.P[a[0]], name: a[1], path: F.P[a[0]], isDir: true, type: '文件夹', icon: F.folderIcon(F.P[a[0]]), mtime: 0, size: 0 }));
    if (p === '::gallery') { fs.walk(F.P.pics, st => { if (!st.isDir && F.TYPES[st.ext] && F.TYPES[st.ext][1] === 'file-img') out.push(fromSt(st)); }); return out; }
    if (p === '::recycle') return sys.bin.list().map(b => ({ key: b.id, name: b.name, path: b.binPath, isDir: b.isDir, bin: b, type: b.isDir ? '文件夹' : F.typeName({ ext: b.ext, isDir: false, name: b.name }), icon: b.isDir ? 'folder' : F.iconOf({ ext: b.ext, name: b.name, isDir: false, path: b.binPath }, fs), size: b.size, mtime: b.deleted, orig: b.orig }));
    if (p === '::network') return [];
    if (/^::/.test(p)) return [];
    try { out = fs.list(p, null, { hidden: hid }).map(fromSt); } catch (e) { return null; }
    return out;
  };
  X.sort = function (ex, list) {
    const t = ex.tab, k = t.sort || 'name', d = t.dir === 'desc' ? -1 : 1;
    const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'zh'), mtime: (a, b) => a.mtime - b.mtime, type: (a, b) => a.type.localeCompare(b.type, 'zh') || a.name.localeCompare(b.name, 'zh'), size: (a, b) => a.size - b.size }[k];
    return list.slice().sort((a, b) => (b.isDir - a.isDir) || cmp(a, b) * d);
  };
  const SZ = { details: 16, list: 16, tiles: 48, small: 16, medium: 48, large: 96 };
  X.renderList = function (ex) {
    const t = ex.tab, F = ex.sys.F, view = t.view || 'details', list = ex.list = X.sort(ex, ex.raw || []), cut = ex.sys.clip && ex.sys.clip.op === 'cut' ? ex.sys.clip.paths : [];
    const box = ex.listEl; box.className = 'ex-list v-' + view;
    const nm = it => F.shownName(it.st || { name: it.name, isDir: it.isDir, ext: F.ext(it.name) }, ex.sys.prefs().showExt || it.drive || it.bin);
    const sel = it => t.sel.has(it.key) ? ' sel' : '';
    if (!list.length) { box.innerHTML = '<div class="ex-empty">' + (t.q ? '没有与搜索条件匹配的项。' : t.path === '::network' ? '网络中没有发现其他计算机。' : '此文件夹为空。') + '</div>'; return; }
    if (view === 'details') {
      const cols = t.path === '::recycle' ? [['name', '名称'], ['orig', '原位置'], ['mtime', '删除日期'], ['size', '大小']] : t.path === '::pc' ? [['name', '名称'], ['type', '类型'], ['size', '已用'], ['total', '总大小']] : [['name', '名称'], ['mtime', '修改日期'], ['type', '类型'], ['size', '大小']];
      const arrow = k => (t.sort || 'name') === k ? '<i>' + (t.dir === 'desc' ? '⌄' : '⌃') + '</i>' : '';
      box.innerHTML = '<div class="ex-hd">' + cols.map((c, i) => '<div class="c' + i + '" data-s="' + c[0] + '">' + c[1] + arrow(c[0]) + '</div>').join('') + '</div>' + list.map(it => {
        const c = t.path === '::recycle' ? [esc(it.orig), F.fmtDate(it.mtime), F.fmtSize(it.size)] : it.drive ? [it.type, F.fmtSize(it.size), F.fmtSize(it.total)] : [it.mtime ? F.fmtDate(it.mtime) : '', esc(it.type), it.isDir ? '' : F.fmtSizeKB(it.size)];
        return '<div class="ex-it' + sel(it) + (cut.indexOf(it.path) >= 0 ? ' cut' : '') + '" draggable="true" data-k="' + esc(it.key) + '"><div class="c0">' + NS.icon(it.icon, 16) + '<span class="nm">' + esc(nm(it)) + '</span></div><div class="c1">' + c[0] + '</div><div class="c2">' + c[1] + '</div><div class="c3">' + c[2] + '</div></div>';
      }).join('');
    } else {
      const sz = SZ[view] || 48;
      box.innerHTML = list.map(it => '<div class="ex-it' + sel(it) + (cut.indexOf(it.path) >= 0 ? ' cut' : '') + '" draggable="true" data-k="' + esc(it.key) + '">' + thumb(ex, it, sz) + '<div class="nm">' + esc(nm(it)) + (view === 'tiles' ? '<span>' + esc(it.type) + (it.isDir ? '' : '<br>' + F.fmtSizeKB(it.size)) + '</span>' : '') + '</div></div>').join('');
    }
    if (t.pendingRename) { const k = t.pendingRename; t.pendingRename = null; X.rename(ex, k); }
  };
  function thumb(ex, it, sz) {
    if (sz >= 48 && it.st && it.st.ext && /^(png|jpe?g|gif|svg|webp|bmp)$/.test(it.st.ext)) {
      let d = ''; try { d = ex.fs.read(it.path); } catch (e) {}
      if (/^data:image/.test(d)) return '<div class="th" style="width:' + sz + 'px;height:' + sz + 'px;background-image:url(\'' + d + '\')"></div>';
    }
    return '<div class="th">' + NS.icon(it.icon, sz) + '</div>';
  }
  X.rename = function (ex, key) {
    const row = Array.from(ex.listEl.querySelectorAll('.ex-it')).find(r => r.dataset.k === key); const it = ex.list.find(i => i.key === key);
    if (!row || !it || !it.st) return;
    const nm = row.querySelector('.nm'), old = it.name; nm.innerHTML = '<input value="' + esc(old) + '">';
    const inp = nm.firstChild; inp.focus(); const dot = it.isDir ? -1 : old.lastIndexOf('.'); inp.setSelectionRange(0, dot > 0 ? dot : old.length);
    let done = false;
    const fin = ok => { if (done) return; done = true; if (ok && inp.value !== old) { const np = ex.sys.fops.rename(it.path, inp.value); if (np) { ex.tab.sel = new Set([np]); } } ex.refresh(); };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); };
    inp.onblur = () => fin(true); inp.onclick = inp.ondblclick = inp.onpointerdown = e => e.stopPropagation();
  };
  X.selPaths = ex => ex.list.filter(i => ex.tab.sel.has(i.key) && i.st).map(i => i.path);
  X.selItems = ex => ex.list.filter(i => ex.tab.sel.has(i.key));
  X.openItem = function (ex, it, newTab) {
    if (it.bin) return ex.sys.fops.props(it.path);
    if (it.isDir) return newTab ? ex.newTab(it.path) : ex.go(it.path);
    ex.sys.open(it.path);
  };
  X.del = async function (ex, perm) {
    if (ex.tab.path === '::recycle') { const ids = X.selItems(ex).map(i => i.key); if (!ids.length) return; const r = await ex.api.msgbox({ title: '删除文件', icon: 'warn', inst: '确定要永久删除所选项目吗？', buttons: ['是', '否'] }); if (r === '是') { ex.sys.bin.remove(ids); ex.tab.sel.clear(); } return; }
    const p = X.selPaths(ex); if (!p.length) return; await ex.sys.fops.del(p, { perm, owner: ex.api.win }); ex.tab.sel.clear(); ex.refresh();
  };

  /* 右键菜单 */
  X.itemMenu = function (ex, e, it) {
    const sys = ex.sys, t = ex.tab, many = t.sel.size > 1, real = X.selPaths(ex);
    if (t.path === '::recycle') return sys.ui.menu([{ label: '还原', icon: 'undo', action: () => { sys.bin.restore(X.selItems(ex).map(i => i.key)); t.sel.clear(); } }, { label: '删除', icon: 'delete', action: () => X.del(ex) }], sys.ui.local(e.clientX, e.clientY));
    const top = it.st ? [{ icon: 'cut', label: '剪切', action: () => { sys.fops.cut(real); ex.refresh(); } }, { icon: 'copy', label: '复制', action: () => sys.fops.copy(real) }, { icon: 'rename', label: '重命名', disabled: many, action: () => X.rename(ex, it.key) },
      { icon: 'share', label: '共享', action: () => ex.api.msgbox({ title: '共享', icon: 'info', text: '已通过“附近共享”准备共享“' + it.name + '”（模拟环境中没有其他设备）。' }) }, { icon: 'delete', label: '删除', action: () => X.del(ex) }] : null;
    const list = [{ label: '打开', icon: 'open', key: 'Enter', action: () => X.selItems(ex).forEach(i => X.openItem(ex, i)) }];
    if (it.isDir) list.push({ label: '在新标签页中打开', icon: 'tab', action: () => ex.newTab(it.path) }, { label: '在新窗口中打开', icon: 'window', action: () => sys.launch('explorer', { path: it.path, newWin: true }) });
    if (!it.isDir && it.st && /^(txt|md|log|ini|json|js|css|html|csv|xml|py|bat|ps1)$/.test(it.st.ext)) list.push({ label: '用记事本编辑', icon: 'edit', action: () => sys.launch('notepad', { path: it.path }) });
    if (it.isDir && it.st) list.push({ label: '在终端中打开', icon: 'terminal', action: () => sys.launch('terminal', { cwd: it.path }) });
    if (it.st && it.st.ext && /^(png|jpe?g|gif|svg|webp|bmp)$/.test(it.st.ext)) list.push({ label: '设置为桌面背景', icon: 'picture', action: () => sys.setPref({ wall: it.path }) });
    if (it.st) list.push({ label: '属性', icon: 'info', key: 'Alt+Enter', action: () => sys.fops.props(it.path, ex.api.win) });
    ex.api.ui.menu(list.filter(x => !x.disabled), sys.ui.local(e.clientX, e.clientY), top ? { top } : {});
  };
  X.bgMenu = function (ex, e) {
    const sys = ex.sys, t = ex.tab, p = t.path;
    if (p === '::recycle') return sys.ui.menu([{ label: '清空回收站', icon: 'delete', disabled: !sys.bin.count(), action: () => ex.emptyBin() }, { label: '刷新', icon: 'refresh', action: () => ex.refresh() }], sys.ui.local(e.clientX, e.clientY));
    if (/^::/.test(p)) return sys.ui.menu([{ label: '刷新', icon: 'refresh', action: () => ex.refresh() }], sys.ui.local(e.clientX, e.clientY));
    const views = [['details', '详细信息'], ['list', '列表'], ['tiles', '平铺'], ['small', '小图标'], ['medium', '中等图标'], ['large', '大图标']];
    const sorts = [['name', '名称'], ['mtime', '修改日期'], ['type', '类型'], ['size', '大小']];
    sys.ui.menu([
      { label: '查看', icon: 'view', sub: views.map(v => ({ label: v[1], radio: true, checked: (t.view || 'details') === v[0], action: () => { t.view = v[0]; ex.refresh(); } })) },
      { label: '排序方式', icon: 'sort', sub: sorts.map(s => ({ label: s[1], radio: true, checked: (t.sort || 'name') === s[0], action: () => { t.sort = s[0]; ex.refresh(); } })).concat(['-', { label: '递增', radio: true, checked: t.dir !== 'desc', action: () => { t.dir = 'asc'; ex.refresh(); } }, { label: '递减', radio: true, checked: t.dir === 'desc', action: () => { t.dir = 'desc'; ex.refresh(); } }]) },
      { label: '刷新', icon: 'refresh', action: () => ex.refresh() }, '-',
      { label: '粘贴', icon: 'paste', key: 'Ctrl+V', disabled: !sys.fops.canPaste(), action: () => ex.paste() },
      { label: '新建', icon: 'new', sub: NS.NEW_TYPES.map(n => ({ label: n.label, icon: NS.icon(n.icon, 16), action: () => ex.newItem(n) })) }, '-',
      { label: '在终端中打开', icon: 'terminal', action: () => sys.launch('terminal', { cwd: p }) },
      { label: '属性', icon: 'info', action: () => sys.fops.props(p, ex.api.win) }], sys.ui.local(e.clientX, e.clientY));
  };
})();
