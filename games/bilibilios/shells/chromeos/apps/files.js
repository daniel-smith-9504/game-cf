/* ===========================================================
   ChromeOS · apps/files.js —— 文件：侧栏、前进/后退/上一级、路径栏、列表/网格、搜索、多选、剪切/复制/粘贴、
   重命名、新建、回收站（可还原/清空）、拖放移动、右键菜单、打开方式、属性
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.defineApp({
    id: 'files', name: '文件', w: 900, h: 600, minW: 560, minH: 360, keywords: ['files', 'wenjian', '文件管理', '下载'],
    reuse(win, opts) { if (opts.path && win.api.go) win.api.go(opts.path); },
    render(body, api) {
      const S = api.S, P = S.paths, fs = () => S.fs;
      let cur = api.opts.path && fs().isDir(api.opts.path) ? api.opts.path : P.dl;
      let hist = [cur], hi = 0, sel = new Set(), last = null, grid = S.store.get('files:grid', false), sortBy = 'name', asc = true, query = '', clip = null;
      body.classList.add('cr-files');
      body.innerHTML = '<div class="fl-side"></div><div class="fl-main"><div class="fl-tool"><button class="cr-ib" data-a="back" title="后退">' + ic('arrow_back') + '</button><button class="cr-ib" data-a="fwd" title="前进">' + ic('arrow_forward') + '</button><button class="cr-ib" data-a="up" title="上一级">' + ic('arrow_upward') + '</button>' +
        '<div class="fl-path"></div><label class="fl-search">' + ic('search') + '<input placeholder="搜索" spellcheck="false"></label><button class="cr-ib" data-a="view" title="切换视图"></button><button class="cr-ib" data-a="sort" title="排序">' + ic('sort') + '</button><button class="cr-ib" data-a="more" title="更多">' + ic('more_vert') + '</button></div>' +
        '<div class="fl-bar" style="display:none"></div><div class="fl-list" tabindex="0"></div><div class="fl-st"></div></div>';
      const side = q('.fl-side', body), pathEl = q('.fl-path', body), list = q('.fl-list', body), st = q('.fl-st', body), bar = q('.fl-bar', body), sInp = q('.fl-search input', body);
      const inTrash = () => cur === P.trash || cur.indexOf(P.trash + '/') === 0;
      const roots = () => [['我的文件', P.my, 'computer'], ['下载', P.dl, 'download'], ['相机', P.cam, 'photo_camera'], ['图片', P.pics, 'image'], ['文档', P.docs, 'description']]
        .concat(S.linuxOn() ? [['Linux 文件', P.linux, 'terminal']] : []).concat([['Google 云端硬盘', P.drive, 'cloud'], ['回收站', P.trash, 'delete']]);
      /* 侧栏的根（我的文件、Linux 文件、云端硬盘、回收站……）不能再往上走，否则会进到系统内部目录 */
      const atRoot = () => { const rs = roots().map(r => r[1]), tops = rs.filter(p => !rs.some(o => o !== p && p.indexOf(o + '/') === 0)); return tops.indexOf(cur) >= 0 || !tops.some(p => cur.indexOf(p + '/') === 0); };
      function ensure() { [P.drive, P.trash].forEach(p => { try { if (!fs().exists(p)) fs().mkdir(p, { parents: true }); } catch (e) {} }); }
      function items() {
        let a = [];
        try { a = fs().list(cur, null, { hidden: inTrash() || false }); } catch (e) { a = []; }
        if (query) { a = []; fs().walk(cur, s => { if (s.path !== cur && !s.hidden && s.name.toLowerCase().indexOf(query.toLowerCase()) >= 0) a.push(s); }); }
        const k = { name: (x, y) => x.name.localeCompare(y.name, 'zh'), size: (x, y) => x.size - y.size, mtime: (x, y) => x.mtime - y.mtime, type: (x, y) => (x.ext || '').localeCompare(y.ext || '') }[sortBy];
        a.sort((x, y) => (x.isDir === y.isDir ? (asc ? k(x, y) : k(y, x)) : x.isDir ? -1 : 1));
        return a;
      }
      function paint() {
        ensure();
        const actR = roots().sort((a, b) => b[1].length - a[1].length).find(r => cur === r[1] || cur.indexOf(r[1] + '/') === 0);
        side.innerHTML = roots().map(r => '<div class="fl-sd' + (actR && actR[1] === r[1] ? ' on' : '') + '" data-p="' + esc(r[1]) + '">' + ic(r[2]) + '<span>' + r[0] + '</span></div>').join('');
        const rs = roots().sort((a, b) => b[1].length - a[1].length).find(r => cur === r[1] || cur.indexOf(r[1] + '/') === 0);
        const rest = rs ? cur.slice(rs[1].length).split('/').filter(Boolean) : cur.split('/').filter(Boolean);
        const parts = [[rs ? rs[0] : '/', rs ? rs[1] : '/']]; let acc = rs ? rs[1] : '';
        rest.forEach(n => { acc += '/' + n; parts.push([n, acc]); });
        pathEl.innerHTML = parts.map(p => '<span class="crumb" data-p="' + esc(p[1]) + '">' + esc(p[0]) + '</span>').join(ic('chevron_right', 'sm'));
        q('[data-a="view"]', body).innerHTML = ic(grid ? 'view_list' : 'grid_view');
        q('[data-a="back"]', body).disabled = hi <= 0; q('[data-a="fwd"]', body).disabled = hi >= hist.length - 1; q('[data-a="up"]', body).disabled = atRoot();
        const a = items();
        bar.style.display = inTrash() ? '' : 'none';
        bar.innerHTML = inTrash() ? '<span>回收站中的项目会保留在这里，直到你清空。</span><button class="cr-btn text sm" data-a="empty">清空回收站</button>' : '';
        list.className = 'fl-list ' + (grid ? 'grid' : 'rows');
        list.innerHTML = (grid ? '' : '<div class="fl-hd"><span class="n">名称</span><span class="s">大小</span><span class="t">类型</span><span class="d">修改日期</span></div>') +
          (a.length ? a.map(s => grid
            ? '<div class="fl-it' + (sel.has(s.path) ? ' sel' : '') + '" data-p="' + esc(s.path) + '" draggable="true">' + thumb(s, 48) + '<span class="n">' + esc(s.name) + '</span></div>'
            : '<div class="fl-it' + (sel.has(s.path) ? ' sel' : '') + '" data-p="' + esc(s.path) + '" draggable="true"><span class="n">' + thumb(s, 22) + '<b>' + esc(s.name) + '</b></span><span class="s">' + (s.isDir ? '--' : OSSim.u.fmtBytes(s.size)) + '</span><span class="t">' + typeName(s) + '</span><span class="d">' + esc(NS.ui.fmtTime(s.mtime)) + '</span></div>').join('')
            : '<div class="cr-empty-page">' + ic(inTrash() ? 'delete' : 'folder_open') + '<div class="t">' + (query ? '没有找到匹配的项目' : inTrash() ? '回收站是空的' : '此文件夹为空') + '</div></div>');
        status();
        api.setTitle((rs && cur === rs[1] ? rs[0] : fs().basename(cur) || '文件') + ' - 文件');
      }
      function thumb(s, z) {
        if (!s.isDir && /^image\//.test(s.mime || '') && s.size < 4e6) { try { const d = fs().read(s.path); if (/^data:image/.test(d)) return '<img class="th" style="width:' + z + 'px;height:' + z + 'px" src="' + d + '">'; } catch (e) {} }
        const ok = !s.isDir && OSSim.office && OSSim.office.kindOfPath(s.name || '');
        if (ok) return '<img class="th" style="width:' + z + 'px;height:' + z + 'px" src="' + NS.officeIconUrl(ok) + '">';
        return ic(NS.ui.fileIcon(s), 'fc-' + NS.ui.fileColor(s) + (z > 30 ? ' big' : ''));
      }
      const typeName = s => s.isDir ? '文件夹' : OSSim.office && OSSim.office.kindOfPath(s.name || '') ? { doc: '文档', sheet: '表格', slides: '幻灯片' }[OSSim.office.kindOfPath(s.name)] + '文件（' + s.ext.toUpperCase() + '）' : /^image\//.test(s.mime || '') ? '图片' : /^video/.test(s.mime || '') ? '视频' : /^audio/.test(s.mime || '') ? '音频' : /pdf/.test(s.mime || '') ? 'PDF 文档' : /^text\//.test(s.mime || '') ? '文本文档' : (s.ext ? s.ext.toUpperCase() + ' 文件' : '文件');
      function status() {
        const n = list.querySelectorAll('.fl-it').length;
        if (sel.size) { let sz = 0; sel.forEach(p => { const s = fs().stat(p); if (s && !s.isDir) sz += s.size; }); st.textContent = '已选择 ' + sel.size + ' 项' + (sz ? '，' + OSSim.u.fmtBytes(sz) : ''); }
        else st.textContent = n + ' 个项目' + (clip ? ' · 剪贴板中有 ' + clip.paths.length + ' 项' : '');
      }
      function go(p, push) { if (!fs().isDir(p)) return; cur = p; query = ''; sInp.value = ''; sel.clear(); if (push !== false) { hist = hist.slice(0, hi + 1); hist.push(p); hi = hist.length - 1; } paint(); }
      api.go = p => go(p);
      const sels = () => Array.from(sel);
      function open(p) { const s = fs().stat(p); if (!s) return; if (s.isDir) go(p); else if (inTrash()) NS.ui.alert('无法打开', '请先把文件从回收站还原。'); else S.openFile(p); }
      function trash(ps) {
        if (inTrash()) { NS.ui.confirm('要永久删除吗？', '所选 ' + ps.length + ' 项将被永久删除，无法恢复。', '永久删除', { danger: true }).then(ok => { if (ok) { ps.forEach(p => fs().rm(p, { recursive: true, force: true })); sel.clear(); paint(); } }); return; }
        ps.forEach(p => { try { if (!fs().exists(P.trash)) fs().mkdir(P.trash, { parents: true }); const s = fs().stat(p), n = fs().uniqueName(P.trash, s.name.replace(/\.[^.]+$/, '') === s.name || s.isDir ? s.name : s.name.replace(/\.[^.]+$/, ''), s.isDir ? '' : (s.ext ? '.' + s.ext : '')); const meta = S.store.get('trashMeta', {}); const to = fs().join(fs().split(P.trash).concat(n)); fs().mv(p, to); meta[to] = p; S.store.set('trashMeta', meta); } catch (e) { NS.ui.alert('无法删除', e.message || '操作失败'); } });
        sel.clear(); paint(); S.toast('已移到回收站 (' + ps.length + ')', { icon: 'delete' });
      }
      function restore(ps) { const meta = S.store.get('trashMeta', {}); ps.forEach(p => { const to = meta[p] || fs().join(fs().split(P.dl).concat(fs().basename(p))); try { fs().mkdir(fs().dirname(to), { parents: true }); const f = fs().exists(to) ? fs().join(fs().split(fs().dirname(to)).concat(fs().uniqueName(fs().dirname(to), fs().basename(to)))) : to; fs().mv(p, f); delete meta[p]; } catch (e) {} }); S.store.set('trashMeta', meta); sel.clear(); paint(); }
      function paste() {
        if (!clip) return; const names = [];
        clip.paths.forEach(p => { try { const s = fs().stat(p); if (!s) return; const ext = s.isDir ? '' : (s.ext ? '.' + s.ext : ''), base = ext ? s.name.slice(0, -ext.length) : s.name; const dst = fs().join(fs().split(cur).concat(fs().exists(fs().join(fs().split(cur).concat(s.name))) && clip.mode === 'copy' ? fs().uniqueName(cur, base + ' 的副本', ext) : s.name)); if (clip.mode === 'cut') { if (dst !== p) fs().mv(p, dst); } else fs().cp(p, dst, { recursive: true }); names.push(dst); } catch (e) { NS.ui.alert('无法粘贴', e.message || '操作失败'); } });
        if (clip.mode === 'cut') clip = null; sel = new Set(names); paint();
      }
      async function create(dir) {
        const n = await NS.ui.prompt(dir ? '新建文件夹' : '新建文本文件', '名称', dir ? fs().uniqueName(cur, '新建文件夹') : fs().uniqueName(cur, '新建文本', '.txt'), { validate: v => !v.trim() ? '名称不能为空' : /\//.test(v) ? '名称不能包含 /' : fs().exists(fs().join(fs().split(cur).concat(v.trim()))) ? '已存在同名项目' : '' });
        if (!n) return; const p = fs().join(fs().split(cur).concat(n.trim())); if (dir) fs().mkdir(p); else fs().write(p, '', { mime: 'text/plain' }); sel = new Set([p]); paint();
      }
      async function rename(p) {
        const n = await NS.ui.prompt('重命名', '新名称', fs().basename(p), { validate: v => !v.trim() ? '名称不能为空' : /\//.test(v) ? '名称不能包含 /' : (v.trim() !== fs().basename(p) && fs().exists(fs().join(fs().split(fs().dirname(p)).concat(v.trim())))) ? '已存在同名项目' : '' });
        if (!n || n.trim() === fs().basename(p)) return; const to = fs().join(fs().split(fs().dirname(p)).concat(n.trim())); fs().mv(p, to); sel = new Set([to]); paint();
      }
      function props(p) { const s = fs().stat(p); let size = s.size, cnt = 0; if (s.isDir) { size = 0; fs().walk(p, x => { if (!x.isDir) { size += x.size; cnt++; } }); } NS.ui.dialog({ title: s.name, icon: s.isDir ? 'folder' : 'info', body: '<div class="fl-prop"><b>类型</b><span>' + typeName(s) + '</span><b>位置</b><span>' + esc(fs().dirname(p)) + '</span><b>大小</b><span>' + OSSim.u.fmtBytes(size) + (s.isDir ? '（' + cnt + ' 个文件）' : '') + '</span><b>修改时间</b><span>' + esc(OSSim.u.fmtDate(new Date(s.mtime), 'YYYY年M月D日 HH:mm')) + '</span></div>' }); }
      function menuFor(p, e) {
        const s = p && fs().stat(p), ps = p ? (sel.has(p) ? sels() : [p]) : [], items = [];
        if (p) {
          if (inTrash()) { items.push({ label: '还原', icon: 'restore_from_trash', action: () => restore(ps) }, { label: '永久删除', icon: 'delete_forever', danger: true, action: () => trash(ps) }); }
          else {
            items.push({ label: '打开', icon: 'open_in_new', action: () => open(p) });
            if (!s.isDir) { const ow = NS.openWithList(s); if (ow.length) items.push({ label: '打开方式', icon: 'open_with', sub: ow.map(a => ({ label: S.appName(a), action: () => S.openFile(p, { app: a }) })) }); }
            items.push({ sep: true }, { label: '剪切', icon: 'content_cut', accel: 'Ctrl+X', action: () => { clip = { mode: 'cut', paths: ps }; status(); } }, { label: '复制', icon: 'content_copy', accel: 'Ctrl+C', action: () => { clip = { mode: 'copy', paths: ps }; status(); } });
            items.push({ label: '重命名', icon: 'drive_file_rename', accel: 'F2', disabled: ps.length > 1, action: () => rename(p) }, { label: '移到回收站', icon: 'delete', accel: 'Delete', action: () => trash(ps) }, { sep: true }, { label: '属性', icon: 'info', disabled: ps.length > 1, action: () => props(p) });
          }
        } else if (!inTrash()) items.push({ label: '粘贴', icon: 'content_paste', accel: 'Ctrl+V', disabled: !clip, action: paste }, { sep: true }, { label: '新建文件夹', icon: 'create_new_folder', action: () => create(true) }, { label: '新建文本文件', icon: 'note_add', action: () => create(false) });
        else return;
        NS.ui.menu(items, NS.ui.point(e));
      }
      list.addEventListener('click', e => {
        const it = e.target.closest('.fl-it');
        if (!it) { if (!e.target.closest('.fl-hd')) { sel.clear(); paint(); } else { const k = { n: 'name', s: 'size', t: 'type', d: 'mtime' }[e.target.closest('span').className]; if (k) { asc = sortBy === k ? !asc : true; sortBy = k; paint(); } } return; }
        const p = it.getAttribute('data-p');
        if (e.ctrlKey || e.metaKey) { sel.has(p) ? sel.delete(p) : sel.add(p); }
        else if (e.shiftKey && last) { const ps = qa('.fl-it', list).map(x => x.getAttribute('data-p')), a = ps.indexOf(last), b = ps.indexOf(p); sel = new Set(ps.slice(Math.min(a, b), Math.max(a, b) + 1)); }
        else sel = new Set([p]);
        last = p; qa('.fl-it', list).forEach(x => x.classList.toggle('sel', sel.has(x.getAttribute('data-p')))); status();
      });
      list.addEventListener('dblclick', e => { const it = e.target.closest('.fl-it'); if (it) open(it.getAttribute('data-p')); });
      list.addEventListener('contextmenu', e => { e.preventDefault(); const it = e.target.closest('.fl-it'); if (it) { const p = it.getAttribute('data-p'); if (!sel.has(p)) { sel = new Set([p]); qa('.fl-it', list).forEach(x => x.classList.toggle('sel', sel.has(x.getAttribute('data-p')))); } menuFor(p, e); } else menuFor(null, e); });
      list.addEventListener('dragstart', e => { const it = e.target.closest('.fl-it'); if (!it) return; const p = it.getAttribute('data-p'); if (!sel.has(p)) { sel = new Set([p]); } e.dataTransfer.setData('text/x-cr-files', JSON.stringify(sels())); e.dataTransfer.effectAllowed = 'move'; });
      function dropTo(dir, e) { e.preventDefault(); let ps = []; try { ps = JSON.parse(e.dataTransfer.getData('text/x-cr-files') || '[]'); } catch (er) {} if (!ps.length || inTrash()) return; ps.forEach(p => { try { if (fs().dirname(p) !== dir) fs().mv(p, fs().join(fs().split(dir).concat(fs().basename(p)))); } catch (er) { S.toast('无法移动：' + (er.message || '')); } }); sel.clear(); paint(); }
      [list, side].forEach(el => el.addEventListener('dragover', e => { if (e.target.closest('.fl-it[data-p],.fl-sd')) e.preventDefault(); }));
      list.addEventListener('drop', e => { const it = e.target.closest('.fl-it'); if (it && fs().isDir(it.getAttribute('data-p'))) dropTo(it.getAttribute('data-p'), e); });
      side.addEventListener('drop', e => { const it = e.target.closest('.fl-sd'); if (it) dropTo(it.getAttribute('data-p'), e); });
      side.addEventListener('click', e => { const it = e.target.closest('.fl-sd'); if (it) go(it.getAttribute('data-p')); });
      pathEl.addEventListener('click', e => { const c = e.target.closest('.crumb'); if (c) go(c.getAttribute('data-p')); });
      sInp.addEventListener('input', () => { query = sInp.value.trim(); paint(); });
      q('.fl-tool', body).addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a');
        if (a === 'back' && hi > 0) { hi--; go(hist[hi], false); } else if (a === 'fwd' && hi < hist.length - 1) { hi++; go(hist[hi], false); }
        else if (a === 'up') { if (!atRoot()) go(fs().dirname(cur)); }
        else if (a === 'view') { grid = !grid; S.store.set('files:grid', grid); paint(); }
        else if (a === 'sort') NS.ui.menu([['name', '名称'], ['size', '大小'], ['type', '类型'], ['mtime', '修改日期']].map(k => ({ label: k[1], checked: sortBy === k[0], action: () => { sortBy = k[0]; paint(); } })).concat([{ sep: true }, { label: '升序', checked: asc, action: () => { asc = true; paint(); } }, { label: '降序', checked: !asc, action: () => { asc = false; paint(); } }]), { anchor: b, side: 'bottom', align: 'end' });
        else if (a === 'more') NS.ui.menu([{ label: '新建文件夹', icon: 'create_new_folder', disabled: inTrash(), action: () => create(true) }, { label: '新建文本文件', icon: 'note_add', disabled: inTrash(), action: () => create(false) }, { label: '全选', icon: 'select_all', accel: 'Ctrl+A', action: () => { sel = new Set(items().map(s => s.path)); paint(); } }, { sep: true }, { label: '打开回收站', icon: 'delete', action: () => go(P.trash) }], { anchor: b, side: 'bottom', align: 'end' });
      });
      bar.addEventListener('click', e => { if (e.target.closest('[data-a="empty"]')) NS.ui.confirm('要清空回收站吗？', '所有项目将被永久删除。', '清空', { danger: true }).then(ok => { if (ok) { fs().list(P.trash, null, { hidden: true }).forEach(s => fs().rm(s.path, { recursive: true, force: true })); S.store.set('trashMeta', {}); paint(); } }); });
      list.addEventListener('keydown', e => {
        const k = e.key, c = e.ctrlKey || e.metaKey;
        if (c && (k === 'a' || k === 'A')) { sel = new Set(items().map(s => s.path)); paint(); } else if (c && (k === 'c' || k === 'C') && sel.size) { clip = { mode: 'copy', paths: sels() }; status(); }
        else if (c && (k === 'x' || k === 'X') && sel.size) { clip = { mode: 'cut', paths: sels() }; status(); } else if (c && (k === 'v' || k === 'V')) paste();
        else if (k === 'Delete' && sel.size) trash(sels()); else if (k === 'F2' && sel.size === 1) rename(sels()[0]); else if (k === 'Enter' && sel.size === 1) open(sels()[0]);
        else if (k === 'Backspace' && !atRoot()) go(fs().dirname(cur)); else return; e.preventDefault();
      });
      const off = S.fs.on('change', () => { if (body.isConnected) { const was = list.scrollTop; paint(); list.scrollTop = was; } });
      api.onClose(() => { off && off(); });
      paint();
    }
  });
})();
