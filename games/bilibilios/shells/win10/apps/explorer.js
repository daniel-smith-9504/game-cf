/* Win10 · 文件资源管理器：导航窗格、地址栏、前进/后退/上移、命令栏、图标/详细信息视图、搜索、右键菜单、拖放、回收站 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;

  NS.defineApp({
    id: 'explorer', name: '文件资源管理器', icon: 'explorer', keywords: 'explorer 资源管理器 文件 此电脑', w: 900, h: 560, minW: 520, minH: 320,
    title: a => a && a.path ? NS.files.dispName(a.path) : '快速访问',
    render(body, api) {
      const { sys, fs, ui, win } = api, F = sys.F;
      let loc = api.args.path || (sys.cfg().openThisPC ? '::thispc' : '::quick'), hist = [], fwd = [], view = 'details', sel = new Set(), query = '', sortK = 'name', sortD = 1, items = [];
      win.data.loc = loc;
      body.innerHTML = '<div class="ex"><div class="ex-top"><button class="ex-b" data-a="back">' + NS.g('back', 14) + '</button><button class="ex-b" data-a="fwd">' + NS.g('arrowr', 14) + '</button><button class="ex-b" data-a="up">' + NS.g('chevup', 14) + '</button>' +
        '<div class="ex-addr"><span class="ex-ai"></span><input class="ex-path"><button class="ex-b" data-a="refresh">' + NS.g('refresh', 12) + '</button></div><div class="ex-srch">' + NS.g('search', 13) + '<input placeholder="搜索"></div></div>' +
        '<div class="ex-cmd"></div><div class="ex-main"><div class="ex-nav"></div><div class="ex-view"></div></div><div class="ex-st"><span class="ex-cnt"></span><span class="ex-sel"></span><span class="ex-vb"><i data-v="details">' + NS.g('details', 14) + '</i><i data-v="icons">' + NS.g('tiles', 14) + '</i></span></div></div>';
      const q = s => body.querySelector(s), vw = q('.ex-view'), pathIn = q('.ex-path');
      const isSpecial = p => /^::/.test(p), isRecycle = () => loc === '::recycle';

      function entries() {
        const out = [];
        if (loc === '::thispc') {
          [['桌面', F.P.desktop, 'folder-desktop'], ['文档', F.P.docs, 'folder-docs'], ['下载', F.P.downloads, 'folder-downloads'], ['音乐', F.P.music, 'folder-music'], ['图片', F.P.pics, 'folder-pics'], ['视频', F.P.videos, 'folder-videos'], ['3D 对象', F.P.objects, 'folder-3d']].forEach(a => out.push({ key: a[1], name: a[0], icon: a[2], path: a[1], type: '系统文件夹', group: '文件夹 (7)' }));
          ['C', 'D'].forEach(L => { const d = F.driveInfo(fs, L); out.push({ key: L + ':\\', name: d.name, icon: L === 'C' ? 'drive-c' : 'drive', path: L + ':\\', type: '本地磁盘', size: d.total, drive: d, group: '设备和驱动器 (2)' }); });
        } else if (loc === '::quick') {
          [['桌面', F.P.desktop], ['下载', F.P.downloads], ['文档', F.P.docs], ['图片', F.P.pics], ['音乐', F.P.music], ['视频', F.P.videos]].forEach(a => out.push({ key: a[1], name: a[0], icon: F.folderIcon(a[1]), path: a[1], type: '文件夹', group: '常用文件夹 (6)' }));
        } else if (loc === '::network') out.push({ key: 'pc', name: 'BILIBILIOS-PC', icon: 'thispc', path: '::thispc', type: '计算机' });
        else if (isRecycle()) sys.bin.list().forEach(s => out.push({ key: s.id, name: s.name, icon: s.isDir ? 'folder' : F.iconOf({ ext: s.ext, path: s.name }, null), bin: s, type: s.isDir ? '文件夹' : F.typeOf({ ext: s.ext }).name, size: s.isDir ? null : s.size, date: s.deleted, extra: s.orig }));
        else {
          let l = []; try { l = fs.list(loc, null, { hidden: sys.cfg().showHidden }); } catch (e) {}
          l.filter(s => s.name !== '$Recycle.Bin' || sys.cfg().showHidden).forEach(s => out.push({ key: s.path, name: F.shownName(s, sys.showExt()), icon: F.iconOf(s, fs), path: s.path, st: s, type: F.typeOf(s).name, size: s.isDir ? null : s.size, date: s.mtime }));
        }
        const kw = query.toLowerCase();
        let r = kw ? out.filter(i => i.name.toLowerCase().indexOf(kw) >= 0) : out;
        if (!r.some(i => i.group)) r = r.sort((a, b) => ((b.st ? b.st.isDir : 0) - (a.st ? a.st.isDir : 0)) || (sortK === 'name' ? a.name.localeCompare(b.name, 'zh') : sortK === 'date' ? (a.date || 0) - (b.date || 0) : sortK === 'size' ? (a.size || 0) - (b.size || 0) : String(a.type).localeCompare(b.type)) * sortD);
        return r;
      }
      function crumb() { return isSpecial(loc) ? NS.files.dispName(loc) : fs.display(loc); }
      function render() {
        items = entries();
        const iconSz = view === 'icons' ? 48 : 16;
        let html = '', lastG = '';
        if (view === 'details') html += '<div class="ex-hd"><span data-s="name">名称</span><span data-s="date">' + (isRecycle() ? '删除日期' : '修改日期') + '</span><span data-s="type">类型</span><span data-s="size">大小</span></div>';
        html += '<div class="ex-items ' + view + '">';
        items.forEach(i => {
          if (i.group && i.group !== lastG) { lastG = i.group; html += '<div class="ex-g">' + esc(i.group) + '</div>'; }
          const sz = i.drive ? '' : i.size == null ? '' : F.fmtSizeKB(i.size);
          html += '<div class="ex-i' + (sel.has(i.key) ? ' sel' : '') + (i.st && i.st.hidden ? ' hid' : '') + '" data-k="' + esc(i.key) + '"><div class="ei-ic">' + NS.icon(i.icon, iconSz) + '</div><div class="ei-n">' + esc(i.name) + '</div>' +
            (view === 'details' ? '<div>' + (i.date ? F.fmtDate(i.date) : '') + '</div><div>' + esc(i.type || '') + '</div><div class="r">' + sz + '</div>' : '') +
            (i.drive ? '<div class="ei-d"><div class="bar"><i style="width:' + Math.round(i.drive.used / i.drive.total * 100) + '%"></i></div><small>' + F.fmtSize(i.drive.free) + ' 可用，共 ' + F.fmtSize(i.drive.total) + '</small></div>' : '') + '</div>';
        });
        if (!items.length) html += '<div class="ex-empty">' + (query ? '没有与搜索条件匹配的项。' : isRecycle() ? '回收站为空' : '此文件夹为空。') + '</div>';
        vw.innerHTML = html + '</div>';
        pathIn.value = crumb(); q('.ex-ai').innerHTML = NS.icon(isSpecial(loc) ? (F.SPECIAL[loc] || {}).icon || 'folder' : F.folderIcon(loc), 16);
        q('.ex-cnt').textContent = items.length + ' 个项目'; status();
        win.setTitle(NS.files.dispName(loc)); win.setIcon && win.setIcon(NS.icon(isSpecial(loc) ? (F.SPECIAL[loc] || {}).icon || 'folder' : F.folderIcon(loc), 16));
        q('[data-a=back]').disabled = !hist.length; q('[data-a=fwd]').disabled = !fwd.length;
        q('.ex-vb').querySelectorAll('i').forEach(i => i.classList.toggle('on', i.dataset.v === view));
        nav(); cmd();
      }
      function status() { const n = sel.size; q('.ex-sel').textContent = n ? '选中 ' + n + ' 个项目' : ''; }
      function nav() {
        const N = [['快速访问', '::quick', 'quick'], ['桌面', F.P.desktop, 'folder-desktop'], ['下载', F.P.downloads, 'folder-downloads'], ['文档', F.P.docs, 'folder-docs'], ['图片', F.P.pics, 'folder-pics'], null, ['此电脑', '::thispc', 'thispc'], ['视频', F.P.videos, 'folder-videos'], ['音乐', F.P.music, 'folder-music'], ['本地磁盘 (C:)', 'C:\\', 'drive-c'], ['新加卷 (D:)', 'D:\\', 'drive'], null, ['网络', '::network', 'network'], ['回收站', '::recycle', sys.bin.count() ? 'recycle-full' : 'recycle-empty']];
        if (!sys.cfg().navPane) { q('.ex-nav').style.display = 'none'; return; }
        q('.ex-nav').innerHTML = N.map(n => n ? '<div class="ex-ni' + (n[1].toLowerCase() === loc.toLowerCase() ? ' on' : '') + '" data-p="' + esc(n[1]) + '">' + NS.icon(n[2], 16) + '<span>' + esc(n[0]) + '</span></div>' : '<div class="ex-nsp"></div>').join('');
      }
      function go(p, noHist) {
        if (!isSpecial(p)) { if (!fs.exists(p)) { api.msg({ icon: 'error', text: 'Windows 找不到“' + p + '”。请检查拼写并重试。' }); return; } if (!fs.isDir(p)) { sys.open(p); return; } p = fs.norm(p); }
        if (!noHist && p !== loc) { hist.push(loc); fwd = []; }
        loc = p; win.data.loc = p; sel = new Set(); query = ''; q('.ex-srch input').value = ''; render();
      }
      const selItems = () => items.filter(i => sel.has(i.key));
      const selPaths = () => selItems().filter(i => i.path && !isSpecial(i.path)).map(i => i.path);
      const canEdit = () => !isSpecial(loc);
      function cmd() {
        const n = sel.size, B = (a, ic, t, dis) => '<button class="ex-cb' + (dis ? ' dis' : '') + '" data-c="' + a + '">' + NS.g(ic, 16) + '<span>' + t + '</span></button>';
        q('.ex-cmd').innerHTML = isRecycle() ? B('empty', 'trash', '清空回收站', !sys.bin.count()) + B('restore', 'undo', '还原选定的项目', !n) + B('restoreall', 'history', '还原所有项目', !sys.bin.count())
          : B('new', 'newfolder', '新建文件夹', !canEdit()) + '<i class="sp"></i>' + B('cut', 'cut', '剪切', !n || !canEdit()) + B('copy', 'copy', '复制', !n || !canEdit()) + B('paste', 'paste', '粘贴', !sys.clip || !canEdit()) + '<i class="sp"></i>' + B('del', 'trash', '删除', !n || !canEdit()) + B('ren', 'rename', '重命名', n !== 1 || !canEdit()) + B('props', 'props', '属性', !n && !canEdit()) + '<i class="sp"></i>' + B('view', 'list', '视图', false);
      }
      async function act(a) {
        const ps = selPaths();
        if (a === 'new') { const p = sys.newItem(loc, 'folder'); render(); if (p) { sel = new Set([p]); render(); rename(p); } }
        else if (a === 'cut') sys.setClip('cut', ps); else if (a === 'copy') sys.setClip('copy', ps);
        else if (a === 'paste') { sys.paste(loc); }
        else if (a === 'del') { await sys.deleteFiles(ps, win); sel = new Set(); render(); }
        else if (a === 'ren') { const i = selItems()[0]; i && i.path && rename(i.path); }
        else if (a === 'props') sys.properties(ps[0] || loc);
        else if (a === 'view') { view = view === 'details' ? 'icons' : 'details'; render(); }
        else if (a === 'empty') { const r = await ui.msgbox({ owner: win, title: '删除多个项目', icon: 'warn', text: '确实要永久删除这些项目吗?', buttons: ['是(Y)', '否(N)'], def: 1 }); if (r === '是(Y)') { sys.bin.empty(); sel = new Set(); render(); } }
        else if (a === 'restore') { sys.bin.restore(selItems().map(i => i.key)); sel = new Set(); render(); }
        else if (a === 'restoreall') { sys.bin.restore(sys.bin.list().map(s => s.id)); sel = new Set(); render(); }
      }
      function rename(p) {
        const row = vw.querySelector('.ex-i[data-k="' + CSS.escape(p) + '"] .ei-n'); if (!row) return;
        const st = fs.stat(p), inp = document.createElement('input'); inp.className = 'ex-ren'; inp.value = st.name; row.replaceWith(inp); inp.focus();
        const d = st.name.lastIndexOf('.'); inp.setSelectionRange(0, d > 0 && !st.isDir ? d : st.name.length);
        let done = false; const fin = ok => { if (done) return; done = true; if (ok && inp.value !== st.name) { const np = sys.renameFile(p, inp.value); sel = new Set([np]); } render(); };
        inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); }; inp.onblur = () => fin(true); inp.onclick = e => e.stopPropagation();
      }
      body.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'), c = e.target.closest('.ex-cb:not(.dis)'), ni = e.target.closest('.ex-ni'), it = e.target.closest('.ex-i'), s = e.target.closest('[data-s]'), v = e.target.closest('[data-v]');
        if (a) { const k = a.dataset.a; if (k === 'back' && hist.length) { fwd.push(loc); go(hist.pop(), true); } else if (k === 'fwd' && fwd.length) { hist.push(loc); go(fwd.pop(), true); } else if (k === 'up') { const p = isSpecial(loc) ? null : (/^[a-z]:\\?$/i.test(loc) ? '::thispc' : fs.dirname(loc)); p && go(p); } else if (k === 'refresh') render(); }
        else if (c) act(c.dataset.c); else if (ni) go(ni.dataset.p); else if (v) { view = v.dataset.v; render(); }
        else if (s) { if (sortK === s.dataset.s) sortD = -sortD; else { sortK = s.dataset.s; sortD = 1; } render(); }
        else if (it) { const k = it.dataset.k; if (e.ctrlKey) sel.has(k) ? sel.delete(k) : sel.add(k); else sel = new Set([k]); vw.querySelectorAll('.ex-i').forEach(x => x.classList.toggle('sel', sel.has(x.dataset.k))); status(); cmd(); }
        else if (e.target.closest('.ex-view')) { sel = new Set(); vw.querySelectorAll('.ex-i.sel').forEach(x => x.classList.remove('sel')); status(); cmd(); }
      });
      body.addEventListener('dblclick', e => { const it = e.target.closest('.ex-i'); if (!it) return; const i = items.find(x => x.key === it.dataset.k); if (!i) return; if (i.bin) sys.properties && 0; else if (i.path) { isSpecial(i.path) || fs.isDir(i.path) ? go(i.path) : sys.open(i.path); } });
      pathIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const v = pathIn.value.trim(); const sp = Object.keys(F.SPECIAL).find(k => F.SPECIAL[k].name === v); go(sp || v); } });
      q('.ex-srch input').addEventListener('input', e => { query = e.target.value; render(); });
      body.addEventListener('contextmenu', e => {
        e.preventDefault(); const it = e.target.closest('.ex-i'), pt = ui.local(e.clientX, e.clientY);
        if (it) { if (!sel.has(it.dataset.k)) { sel = new Set([it.dataset.k]); render(); } const i = items.find(x => x.key === it.dataset.k);
          if (isRecycle()) return ui.menu([{ label: '还原(E)', action: () => act('restore') }, '-', { label: '删除(D)', action: async () => { sys.bin.remove(selItems().map(x => x.key)); sel = new Set(); render(); } }], pt);
          ui.menu([{ label: '打开(O)', bold: true, action: () => i.path && (isSpecial(i.path) || fs.isDir(i.path) ? go(i.path) : sys.open(i.path)) }, i.st && i.st.isDir ? { label: '在新窗口中打开(E)', action: () => sys.launch('explorer', { path: i.path, newWin: true }) } : null, '-',
            { label: '剪切(T)', disabled: !canEdit(), action: () => act('cut') }, { label: '复制(C)', disabled: !canEdit(), action: () => act('copy') }, { label: '创建快捷方式(S)', disabled: !canEdit(), action: () => selPaths().forEach(p => sys.createShortcut(p)) },
            { label: '删除(D)', disabled: !canEdit(), action: () => act('del') }, { label: '重命名(M)', disabled: !canEdit(), action: () => act('ren') }, '-', { label: '属性(R)', action: () => act('props') }], pt); return; }
        ui.menu([{ label: '查看(V)', sub: [{ label: '详细信息(D)', radio: true, checked: view === 'details', action: () => { view = 'details'; render(); } }, { label: '大图标(R)', radio: true, checked: view === 'icons', action: () => { view = 'icons'; render(); } }] }, { label: '刷新(E)', action: render }, '-',
          { label: '粘贴(P)', disabled: !sys.clip || !canEdit(), action: () => act('paste') }, '-',
          { label: '新建(W)', disabled: !canEdit(), sub: [['folder', '文件夹(F)'], ['lnk', '快捷方式(S)'], ['bmp', 'BMP 图像'], ['docx', 'Microsoft Word 文档'], ['pptx', 'Microsoft PowerPoint 演示文稿'], ['txt', '文本文档'], ['xlsx', 'Microsoft Excel 工作表'], ['zip', '压缩(zipped)文件夹']].map(k => ({ label: k[1], action: () => { const p = sys.newItem(loc, k[0]); sel = new Set([p]); render(); p && rename(p); } })) }, '-',
          { label: '属性(R)', disabled: !canEdit(), action: () => sys.properties(loc) }], pt);
      });
      /* 拖放：拖到文件夹 / 导航项上 = 移动 */
      body.addEventListener('pointerdown', e => {
        const it = e.target.closest('.ex-i'); if (!it || e.button !== 0 || !canEdit() || isRecycle()) return;
        const X = e.clientX, Y = e.clientY; let ghost = null;
        const mv = ev => { if (!ghost && Math.abs(ev.clientX - X) + Math.abs(ev.clientY - Y) > 6) { ghost = document.createElement('div'); ghost.className = 'ex-ghost'; ghost.textContent = (selPaths().length || 1) + ' 个项目'; body.appendChild(ghost); } if (ghost) { const r = body.getBoundingClientRect(), s = (OSSim.screen && OSSim.screen.scale) || 1; ghost.style.left = (ev.clientX - r.left) / s + 8 + 'px'; ghost.style.top = (ev.clientY - r.top) / s + 8 + 'px'; } };
        const up = ev => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); if (!ghost) return; ghost.remove(); const t = document.elementFromPoint(ev.clientX, ev.clientY), ti = t && t.closest('.ex-i'), tn = t && t.closest('.ex-ni');
          const dst = ti ? (items.find(x => x.key === ti.dataset.k) || {}).path : tn && !isSpecial(tn.dataset.p) ? tn.dataset.p : null;
          if (dst && fs.isDir(dst)) { selPaths().filter(p => p.toLowerCase() !== dst.toLowerCase()).forEach(p => { try { fs.mv(p, fs.norm(fs.basename(p), dst)); } catch (er) { api.msg({ icon: 'error', text: String(er.message || er) }); } }); sel = new Set(); render(); } };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      });
      api.fsOn(OSSim.u.debounce(() => { if (!isSpecial(loc) && !fs.exists(loc)) go(F.P.home, true); else render(); }, 40));
      api.on('bin', render); api.on('clip', cmd); api.on('settings', p => { if ('showExt' in p || 'showHidden' in p || 'navPane' in p) render(); });
      body.parentElement.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
        if (e.key === 'F2') act('ren'); else if (e.key === 'Delete') act('del'); else if (e.key === 'F5') render(); else if (e.key === 'Enter' && sel.size === 1) { const i = selItems()[0]; i.path && (isSpecial(i.path) || fs.isDir(i.path) ? go(i.path) : sys.open(i.path)); }
        else if (e.ctrlKey && k === 'c') act('copy'); else if (e.ctrlKey && k === 'x') act('cut'); else if (e.ctrlKey && k === 'v') act('paste'); else if (e.ctrlKey && k === 'a') { sel = new Set(items.map(i => i.key)); render(); } else if (e.altKey && e.key === 'ArrowLeft') act2('back'); else if (e.key === 'Backspace') act2('back');
      });
      const act2 = k => q('[data-a=' + k + ']').click();
      body.parentElement.tabIndex = 0;
      render();
    }
  });
})();
