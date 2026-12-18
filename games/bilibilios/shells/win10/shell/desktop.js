/* ===========================================================
   Win10 · 桌面：图标（系统图标 + 桌面文件夹内容）、选择框、拖动、重命名、右键菜单、快捷键
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  NS.mkDesktop = function (sys) {
    const el = sys.iconsEl, fs = sys.fs, F = sys.F, store = sys.store, ui = sys.ui;
    let items = [], sel = new Set(), pos = store.get('deskpos', {}), renaming = null;
    const CELL = () => { const s = sys.cfg().deskSize; return s === 'large' ? { w: 100, h: 110, i: 48 } : s === 'small' ? { w: 76, h: 78, i: 24 } : { w: 76, h: 90, i: 32 }; };

    function collect() {
      const c = sys.cfg(), D = c.deskIcons || {}, out = [];
      if (D.thispc) out.push({ key: '::thispc', name: '此电脑', icon: 'thispc', open: () => sys.launch('explorer', { path: '::thispc' }), sys: true });
      if (D.user) out.push({ key: '::user', name: F.USER, icon: 'folder-user', open: () => sys.open(F.HOME), sys: true });
      if (D.network) out.push({ key: '::network', name: '网络', icon: 'network', open: () => sys.launch('explorer', { path: '::network' }), sys: true });
      if (D.bin) out.push({ key: '::recycle', name: '回收站', icon: sys.bin.count() ? 'recycle-full' : 'recycle-empty', open: () => sys.launch('explorer', { path: '::recycle' }), sys: true });
      if (D.control) out.push({ key: '::control', name: '控制面板', icon: 'control', open: () => sys.launch('control', {}), sys: true });
      let list = []; try { list = fs.list(F.P.desktop, null, { hidden: sys.cfg().showHidden }); } catch (e) {}
      list.sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, 'zh'));
      if (OSSim.winDesk) list = OSSim.winDesk.sort(list, store.get('deskorder', null), st => st.name);   // 按放上桌面的先后
      list.forEach(st => out.push({ key: st.path, path: st.path, st, name: F.shownName(st, sys.showExt()), icon: F.iconOf(st, fs), lnk: st.ext === 'lnk', open: () => sys.open(st.path) }));
      return out;
    }
    function autoPos(list) {
      const C = CELL(), H = el.clientHeight || 600, per = Math.max(1, Math.floor((H - 8) / C.h)), used = new Set(), auto = sys.cfg().deskAuto;
      const cols = Math.max(1, Math.floor(((el.clientWidth || 1000) - 8) / C.w));
      const fixed = k => { const p = pos[k]; return p && !auto && p.r < per && p.c < cols ? p : null; };   // 屏幕变小后超出范围的固定位置不用，重新排
      list.forEach(it => { const p = fixed(it.key); if (p) used.add(p.c + ',' + p.r); });
      let n = 0;
      list.forEach(it => {
        if (fixed(it.key)) return;
        while (used.has(Math.floor(n / per) + ',' + (n % per))) n++;
        it.cell = { c: Math.floor(n / per), r: n % per }; n++;
      });
      list.forEach(it => { if (!it.cell) it.cell = fixed(it.key); });
    }
    function render() {
      items = collect(); autoPos(items);
      const C = CELL(), c = sys.cfg();
      el.style.display = c.deskShow === false ? 'none' : '';
      el.innerHTML = '';
      items.forEach(it => {
        el.appendChild(h('<div class="dk-i' + (sel.has(it.key) ? ' sel' : '') + (it.st && it.st.hidden ? ' hid' : '') + '" data-k="' + esc(it.key) + '" style="width:' + C.w + 'px;height:' + C.h + 'px;left:' + (it.cell.c * C.w + 4) + 'px;top:' + (it.cell.r * C.h + 4) + 'px"><div class="dk-ic">' + (it.lnk ? '<span class="dk-icw">' + NS.icon(it.icon, C.i) + '<span class="dk-lnk">' + NS.icon('file-lnk', C.i) + '</span></span>' : NS.icon(it.icon, C.i)) + '</div><div class="dk-n">' + esc(it.name) + '</div></div>'));
      });
    }
    const keyOf = t => { const d = t.closest('.dk-i'); return d && d.getAttribute('data-k'); };
    const item = k => items.find(i => i.key === k);
    function setSel(keys) { sel = new Set(keys); el.querySelectorAll('.dk-i').forEach(d => d.classList.toggle('sel', sel.has(d.getAttribute('data-k')))); }

    /* 选择框 + 拖动 */
    el.addEventListener('pointerdown', e => {
      if (renaming) { if (e.target.closest('.dk-ren')) return; commitRename(); }
      if (e.button !== 0) return;
      sys.ui.closeMenus(); if (sys.start.isOpen()) sys.start.close();
      const k = keyOf(e.target), r0 = el.getBoundingClientRect(), s = (OSSim.screen && OSSim.screen.scale) || 1;
      const X = e.clientX, Y = e.clientY;
      if (k) {
        if (e.ctrlKey) { sel.has(k) ? sel.delete(k) : sel.add(k); setSel(sel); return; }
        if (!sel.has(k)) setSel([k]);
        let moved = false; const start = new Map();
        sel.forEach(kk => { const d = el.querySelector('.dk-i[data-k="' + CSS.escape(kk) + '"]'); if (d) start.set(d, [d.offsetLeft, d.offsetTop]); });
        const mv = ev => {
          const dx = (ev.clientX - X) / s, dy = (ev.clientY - Y) / s;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return; moved = true;
          start.forEach((p, d) => { d.style.left = p[0] + dx + 'px'; d.style.top = p[1] + dy + 'px'; d.style.zIndex = 5; d.style.opacity = .8; });
        };
        const up = () => {
          document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
          if (!moved) return;
          const C = CELL(); pos = Object.assign({}, pos);
          const taken = new Set(items.filter(i => !sel.has(i.key)).map(i => i.cell.c + ',' + i.cell.r));
          items.forEach(i => { if (!sel.has(i.key)) pos[i.key] = i.cell; });
          start.forEach((p, d) => {
            const c = Math.max(0, Math.round((d.offsetLeft - 4) / C.w)); let r = Math.max(0, Math.min(Math.floor(el.clientHeight / C.h) - 1, Math.round((d.offsetTop - 4) / C.h)));
            while (taken.has(c + ',' + r)) r++;
            taken.add(c + ',' + r); pos[d.getAttribute('data-k')] = { c, r };
          });
          store.set('deskpos', pos); if (sys.cfg().deskAuto) sys.set({ deskAuto: false }); render();
        };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
        return;
      }
      if (!e.ctrlKey) setSel([]);
      const box = h('<div class="dk-box"></div>'); el.appendChild(box);
      const base = new Set(sel);
      const mv = ev => {
        const x1 = Math.min(X, ev.clientX), y1 = Math.min(Y, ev.clientY), x2 = Math.max(X, ev.clientX), y2 = Math.max(Y, ev.clientY);
        box.style.cssText = 'left:' + (x1 - r0.left) / s + 'px;top:' + (y1 - r0.top) / s + 'px;width:' + (x2 - x1) / s + 'px;height:' + (y2 - y1) / s + 'px';
        const n = new Set(base);
        el.querySelectorAll('.dk-i').forEach(d => { const r = d.getBoundingClientRect(); if (r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1) n.add(d.getAttribute('data-k')); });
        setSel(n);
      };
      const up = () => { box.remove(); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    });
    el.addEventListener('dblclick', e => { const k = keyOf(e.target); if (k && item(k)) item(k).open(); });

    function startRename(k) {
      const it = item(k); if (!it || it.sys) return;
      const d = el.querySelector('.dk-i[data-k="' + CSS.escape(k) + '"]'); if (!d) return;
      const inp = h('<textarea class="dk-ren"></textarea>'); inp.value = it.st.name;
      d.querySelector('.dk-n').replaceWith(inp); inp.focus();
      const dot = inp.value.lastIndexOf('.'); inp.setSelectionRange(0, dot > 0 && !it.st.isDir ? dot : inp.value.length);
      renaming = { k, inp };
      inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); commitRename(); } else if (ev.key === 'Escape') { renaming = null; render(); } ev.stopPropagation(); });
    }
    function commitRename() {
      if (!renaming) return; const r = renaming; renaming = null; const it = item(r.k);
      if (it && it.path) { const np = sys.renameFile(it.path, r.inp.value); if (np !== it.path) { pos[np] = it.cell; store.set('deskpos', pos); sel = new Set([np]); } }
      render();
    }

    const viewMenu = () => [
      { label: '大图标(R)', radio: true, checked: sys.cfg().deskSize === 'large', action: () => sys.set({ deskSize: 'large' }) },
      { label: '中等图标(M)', radio: true, checked: sys.cfg().deskSize === 'medium', action: () => sys.set({ deskSize: 'medium' }) },
      { label: '小图标(N)', radio: true, checked: sys.cfg().deskSize === 'small', action: () => sys.set({ deskSize: 'small' }) }, '-',
      { label: '自动排列图标(A)', checked: sys.cfg().deskAuto, action: () => sys.set({ deskAuto: !sys.cfg().deskAuto }) },
      { label: '显示桌面图标(D)', checked: sys.cfg().deskShow !== false, action: () => sys.set({ deskShow: sys.cfg().deskShow === false }) }];
    const NEWK = { folder: '文件夹(F)', lnk: '快捷方式(S)', bmp: 'BMP 图像', docx: 'Microsoft Word 文档', pptx: 'Microsoft PowerPoint 演示文稿', rtf: 'RTF 文档', txt: '文本文档', xlsx: 'Microsoft Excel 工作表', zip: '压缩(zipped)文件夹' };
    const newMenu = () => Object.keys(NEWK).map(k => ({ label: NEWK[k], action: () => { const p = sys.newItem(F.P.desktop, k); if (p) { sel = new Set([p]); render(); startRename(p); } } }));
    el.addEventListener('contextmenu', e => {
      e.preventDefault(); const k = keyOf(e.target), pt = ui.local(e.clientX, e.clientY), it = k && item(k);
      if (it) {
        if (!sel.has(k)) setSel([k]);
        const ps = items.filter(i => sel.has(i.key) && i.path).map(i => i.path);
        if (it.sys) ui.menu([{ label: '打开(O)', bold: true, action: it.open },
          it.key === '::recycle' ? { label: '清空回收站(B)', disabled: !sys.bin.count(), action: () => sys.ui.msgbox({ title: '删除多个项目', icon: 'warn', text: '确实要永久删除这些项目吗?', buttons: ['是(Y)', '否(N)'], def: 1 }).then(r => { if (r && r[0] === '是') sys.bin.empty(); }) } : null, '-',
          { label: '属性(R)', action: () => it.key === '::thispc' ? sys.launch('settings', { page: 'about' }) : it.open() }], pt);
        else ui.menu([{ label: '打开(O)', bold: true, action: it.open }, '-',
          { label: '剪切(T)', action: () => sys.setClip('cut', ps) }, { label: '复制(C)', action: () => sys.setClip('copy', ps) }, '-',
          { label: '创建快捷方式(S)', action: () => { ps.forEach(p => sys.createShortcut(p, F.P.desktop)); } },
          { label: '删除(D)', action: () => sys.deleteFiles(ps) }, { label: '重命名(M)', disabled: ps.length !== 1, action: () => startRename(k) }, '-',
          { label: '属性(R)', action: () => sys.properties(ps[0]) }], pt);
        return;
      }
      setSel([]);
      ui.menu([{ label: '查看(V)', sub: viewMenu },
        { label: '排序方式(O)', sub: ['名称', '项目类型', '大小', '修改日期'].map(s => ({ label: s, action: () => { pos = {}; store.set('deskpos', pos); store.del('deskorder'); sys.set({ deskAuto: true }); render(); } })) },
        { label: '刷新(E)', action: render }, '-',
        { label: '粘贴(P)', disabled: !sys.clip, action: () => sys.paste(F.P.desktop) }, { label: '粘贴快捷方式(S)', disabled: !sys.clip, action: () => sys.pasteShortcut(F.P.desktop) }, '-',
        { label: '新建(W)', sub: newMenu }, '-',
        { label: '显示设置(D)', icon: NS.g('display', 14), action: () => sys.launch('settings', { page: 'display' }) },
        { label: '个性化(R)', icon: NS.g('personalize', 14), action: () => sys.launch('settings', { page: 'background' }) }], pt);
    });
    sys.ctx.listen(document, 'keydown', e => {
      if (sys.session && sys.session.state !== 'desktop') return;
      const a = sys.wm.active();
      if ((a && a.state !== 'min') || /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return;
      if (e.key === 'F2' && sel.size === 1) startRename([...sel][0]);
      else if (e.key === 'Delete') { const ps = items.filter(i => sel.has(i.key) && i.path).map(i => i.path); if (ps.length) sys.deleteFiles(ps, null, e.shiftKey); }
      else if (e.key === 'Enter' && sel.size === 1) { const it = item([...sel][0]); it && it.open(); }
      else if (e.ctrlKey && (e.key === 'v' || e.key === 'V') && sys.clip) sys.paste(F.P.desktop);
      else if (e.ctrlKey && (e.key === 'a' || e.key === 'A')) setSel(items.map(i => i.key));
    });
    fs.on('change', OSSim.u.debounce(render, 50));
    sys.on('bin', render);
    sys.on('settings', p => { if (['deskIcons', 'deskSize', 'deskAuto', 'deskShow', 'showExt', 'showHidden'].some(k => k in p)) render(); });
    render();
    return { layout: render, render, select: setSel };
  };
})();
