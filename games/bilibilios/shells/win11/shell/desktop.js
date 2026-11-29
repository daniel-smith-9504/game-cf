/* Win11 · 桌面：图标网格、框选、拖动、重命名、右键菜单、快捷键  sys.desktop */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  const SIZES = { small: [32, 70, 64], medium: [48, 80, 88], large: [64, 100, 110] };
  const SPECIAL = {
    pc: { name: '此电脑', icon: 'pc', path: '::pc' }, recycle: { name: '回收站', icon: 'recycle-empty', path: '::recycle' }, user: { name: '用户', icon: 'user', path: null },
    network: { name: '网络', icon: 'network', path: '::network' }, control: { name: '控制面板', icon: 'control', path: '::control' }
  };

  NS.mkDesktop = function (sys) {
    const { ctx, fs, ui, F, store } = sys;
    const el = sys.deskEl;
    let items = [], sel = new Set(), focused = false, anchor = null;
    const P = () => sys.prefs();
    const dpath = () => F.P.desktop;
    const poses = () => store.get('deskpos', {});

    function collect() {
      const out = [];
      const di = P().deskIcons;
      Object.keys(SPECIAL).forEach(k => { if (di[k]) { const s = SPECIAL[k]; out.push({ key: ':' + k, name: k === 'user' ? sys.userName() : s.name, icon: k === 'recycle' ? (sys.bin.count() ? 'recycle-full' : 'recycle-empty') : s.icon, special: k, path: s.path || F.HOME }); } });
      let list = [];
      try { list = fs.list(dpath(), null, { hidden: P().showHidden }); } catch (e) {}
      list = sys.fops.sortList(list, store.get('desksort', 'name'));
      if (OSSim.winDesk) list = OSSim.winDesk.sort(list, store.get('deskorder', null), st => st.name);   // 按放上桌面的先后
      list.forEach(st => out.push({ key: st.path, name: F.shownName(st, P().showExt), icon: F.iconOf(st, fs), path: st.path, st, lnk: st.ext === 'lnk' }));
      return out;
    }
    function layout() {
      items = collect();
      const [isz, cw, ch] = SIZES[P().deskSize] || SIZES.medium;
      const H = el.clientHeight || 600, rows = Math.max(1, Math.floor((H - 8) / ch)), pos = poses(), auto = P().deskAuto;
      const taken = new Set(), spots = {};
      const W = el.clientWidth || 1000;
      // 屏幕变小后超出桌面范围的固定位置不用，重新排
      items.forEach(it => { const p = !auto && pos[it.key]; if (p && p.y + ch <= H && p.x + cw <= W) { spots[it.key] = p; taken.add(Math.round(p.x / cw) + ',' + Math.round(p.y / ch)); } });
      let n = 0;
      items.forEach(it => {
        if (spots[it.key]) return;
        let c, r;
        do { c = Math.floor(n / rows); r = n % rows; n++; } while (taken.has(c + ',' + r));
        spots[it.key] = { x: 4 + c * cw, y: 4 + r * ch };
      });
      el.querySelectorAll('.dk-item').forEach(n => n.remove());
      el.style.display = P().deskShow ? '' : 'none';
      const cut = sys.clip && sys.clip.op === 'cut' ? sys.clip.paths : [];
      items.forEach(it => {
        const d = h('<div class="dk-item" data-k="' + esc(it.key) + '"><div class="ic">' + NS.icon(it.icon, isz) + (it.lnk ? NS.LNK_BADGE : '') + '</div><div class="nm">' + esc(it.name) + '</div></div>');
        d.style.cssText = 'left:' + spots[it.key].x + 'px;top:' + spots[it.key].y + 'px;width:' + cw + 'px';
        if (sel.has(it.key)) d.classList.add('sel');
        if (cut.indexOf(it.path) >= 0) d.classList.add('cut');
        if (it.lnk) d.querySelector('.ic').style.position = 'relative';
        el.appendChild(d); it.el = d;
      });
    }
    const byEl = e => { const d = e.target.closest('.dk-item'); return d ? items.find(i => i.el === d) : null; };
    const paintSel = () => items.forEach(i => i.el && i.el.classList.toggle('sel', sel.has(i.key)));
    const selItems = () => items.filter(i => sel.has(i.key));
    const realPaths = () => selItems().filter(i => i.st).map(i => i.path);

    function openItem(it) {
      if (it.special === 'control') return sys.launch('settings', {});
      sys.open(it.path);
    }
    function rename(it) {
      const nm = it.el.querySelector('.nm'); const old = it.st.name;
      nm.innerHTML = '<input value="' + esc(old) + '">'; const inp = nm.firstChild; inp.focus();
      const dot = it.st.isDir ? -1 : old.lastIndexOf('.'); inp.setSelectionRange(0, dot > 0 && !P().showExt ? dot : old.length); inp.select();
      if (dot > 0) inp.setSelectionRange(0, dot);
      let done = false;
      const fin = ok => {
        if (done) return; done = true;
        if (ok && inp.value !== old) {
          const np = sys.fops.rename(it.path, inp.value);
          if (np) { sel = new Set([np]); if (OSSim.winDesk && store.get('deskorder', null)) store.set('deskorder', OSSim.winDesk.rename(store.get('deskorder', null), old, fs.basename(np))); }
        }
        layout();
      };
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); };
      inp.onblur = () => fin(true); inp.onpointerdown = e => e.stopPropagation(); inp.ondblclick = e => e.stopPropagation();
    }
    function viewMenu() {
      const s = P().deskSize;
      return [
        { label: '大图标', radio: true, checked: s === 'large', action: () => sys.setPref({ deskSize: 'large' }) },
        { label: '中等图标', radio: true, checked: s === 'medium', action: () => sys.setPref({ deskSize: 'medium' }) },
        { label: '小图标', radio: true, checked: s === 'small', action: () => sys.setPref({ deskSize: 'small' }) }, '-',
        { label: '自动排列图标', checked: P().deskAuto, action: () => sys.setPref({ deskAuto: !P().deskAuto }) },
        { label: '将图标与网格对齐', checked: P().deskAlign, action: () => sys.setPref({ deskAlign: !P().deskAlign }) },
        { label: '显示桌面图标', checked: P().deskShow, action: () => sys.setPref({ deskShow: !P().deskShow }) }];
    }
    function bgMenu(e) {
      const sort = store.get('desksort', 'name');
      const sorts = [['name', '名称'], ['size', '大小'], ['type', '项目类型'], ['date', '修改日期']].map(s => ({ label: s[1], radio: true, checked: sort === s[0], action: () => { store.set('deskpos', {}); store.del('deskorder'); store.set('desksort', s[0]); layout(); } }));
      ui.menu([
        { label: '查看', icon: 'view', sub: viewMenu() }, { label: '排序方式', icon: 'sort', sub: sorts },
        { label: '刷新', icon: 'refresh', action: layout }, '-',
        { label: '粘贴', icon: 'paste', key: 'Ctrl+V', disabled: !sys.fops.canPaste(), action: pasteHere },
        { label: '新建', icon: 'new', sub: NS.NEW_TYPES.map(t => ({ label: t.label, icon: NS.icon(t.icon, 16), action: () => newItem(t) })) }, '-',
        { label: '显示设置', icon: 'desktop', action: () => sys.launch('settings', { page: 'display' }) },
        { label: '个性化', icon: 'brush', action: () => sys.launch('settings', { page: 'personalize' }) },
        { label: '在终端中打开', icon: 'terminal', action: () => sys.launch('terminal', { cwd: dpath() }) }], ui.local(e.clientX, e.clientY));
    }
    function itemMenu(e, it) {
      if (!sel.has(it.key)) { sel = new Set([it.key]); paintSel(); }
      const many = sel.size > 1, real = realPaths(), one = !many && it;
      const top = it.st ? [{ icon: 'cut', label: '剪切', action: () => sys.fops.cut(real) }, { icon: 'copy', label: '复制', action: () => sys.fops.copy(real) },
        { icon: 'rename', label: '重命名', disabled: many, action: () => rename(it) }, { icon: 'delete', label: '删除', action: () => delSel() }] : null;
      const more = [{ label: '打开', action: () => selItems().forEach(openItem) }, '-'];
      if (it.special === 'recycle') more.push({ label: '清空回收站', action: () => emptyBin() });
      if (it.st) more.push({ label: '创建快捷方式', action: async () => { await sys.fops.newShortcut(dpath()); layout(); } }, { label: '属性', action: () => sys.fops.props(it.path) });
      const list = [{ label: '打开', icon: 'open', key: 'Enter', action: () => selItems().forEach(openItem) }];
      if (it.special === 'recycle') list.push({ label: '清空回收站', icon: 'delete', disabled: !sys.bin.count(), action: emptyBin });
      if (it.st && it.st.isDir) list.push({ label: '在终端中打开', icon: 'terminal', action: () => sys.launch('terminal', { cwd: it.path }) });
      if (it.st) list.push({ label: '属性', icon: 'info', key: 'Alt+Enter', action: () => sys.fops.props(it.path) });
      else if (it.special === 'user') list.push({ label: '属性', icon: 'info', action: () => sys.launch('settings', { page: 'about' }) });
      if (it.st) list.push({ label: '显示更多选项', more });
      ui.menu(list, ui.local(e.clientX, e.clientY), top ? { top } : {});
    }
    async function emptyBin() { const r = await sys.msgbox({ title: '删除多个项目', icon: 'warn', inst: '确定要永久删除这些项目吗？', buttons: ['是', '否'] }); if (r === '是') sys.bin.empty(); }
    async function delSel(perm) { const p = realPaths(); if (!p.length) return; await sys.fops.del(p, { perm }); sel.clear(); layout(); }
    function pasteHere() { const made = sys.fops.paste(dpath()); sel = new Set(made); layout(); }
    function newItem(t) {
      const p = sys.fops.newItem(dpath(), t);
      Promise.resolve(p).then(np => { if (!np) return; sel = new Set([np]); layout(); const it = items.find(i => i.path === np); if (it && it.st && !t.lnk) rename(it); });
    }

    /* 选择 / 框选 / 拖动 */
    ctx.listen(el, 'pointerdown', e => {
      focused = true; sys.start && sys.start.close(); sys.flyouts.closeAll(); sys.wm.blurAll();
      if (e.button === 2) return;
      const it = byEl(e);
      if (it) {
        if (e.ctrlKey) { sel.has(it.key) ? sel.delete(it.key) : sel.add(it.key); } else if (e.shiftKey && anchor) {
          const a = items.findIndex(i => i.key === anchor), b = items.indexOf(it); sel = new Set(items.slice(Math.min(a, b), Math.max(a, b) + 1).map(i => i.key));
        } else if (!sel.has(it.key)) sel = new Set([it.key]);
        if (!e.shiftKey) anchor = it.key;
        paintSel(); startDrag(e, it); return;
      }
      if (!e.ctrlKey) { sel.clear(); paintSel(); }
      const r0 = el.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1, base = new Set(sel);
      const band = h('<div class="dk-band"></div>'); el.appendChild(band);
      const x0 = (e.clientX - r0.left) / sc, y0 = (e.clientY - r0.top) / sc;
      const mv = ev => {
        const x = (ev.clientX - r0.left) / sc, y = (ev.clientY - r0.top) / sc, L = Math.min(x, x0), T = Math.min(y, y0), W = Math.abs(x - x0), H = Math.abs(y - y0);
        Object.assign(band.style, { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' });
        sel = new Set(base);
        items.forEach(i => { const d = i.el; if (d.offsetLeft < L + W && d.offsetLeft + d.offsetWidth > L && d.offsetTop < T + H && d.offsetTop + d.offsetHeight > T) sel.add(i.key); });
        paintSel();
      };
      const up = () => { band.remove(); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    });
    function startDrag(e, it) {
      const sx = e.clientX, sy = e.clientY, sc = (OSSim.screen && OSSim.screen.scale) || 1; let moving = false, tgt = null;
      const group = selItems(), start = group.map(i => [i.el.offsetLeft, i.el.offsetTop]);
      const mv = ev => {
        const dx = (ev.clientX - sx) / sc, dy = (ev.clientY - sy) / sc;
        if (!moving && Math.hypot(dx, dy) < 5) return; moving = true;
        group.forEach((i, k) => { i.el.style.left = start[k][0] + dx + 'px'; i.el.style.top = start[k][1] + dy + 'px'; i.el.style.zIndex = 4; i.el.style.pointerEvents = 'none'; });
        const under = document.elementFromPoint(ev.clientX, ev.clientY), d = under && under.closest('.dk-item');
        items.forEach(i => i.el.classList.toggle('drop', false));
        tgt = d && items.find(i => i.el === d && !sel.has(i.key) && (i.special === 'recycle' || (i.st && i.st.isDir))) || null;
        if (tgt) tgt.el.classList.add('sel');
      };
      const up = () => {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
        if (!moving) return;
        if (tgt) {
          const paths = realPaths();
          if (tgt.special === 'recycle') sys.bin.recycle(paths);
          else paths.forEach(p => { try { fs.mv(p, fs.norm(fs.basename(p), tgt.path)); } catch (er) {} });
          sel.clear(); layout(); return;
        }
        if (!P().deskAuto) {
          const [, cw, ch] = SIZES[P().deskSize] || SIZES.medium, pos = poses();
          group.forEach(i => { let x = i.el.offsetLeft, y = i.el.offsetTop; if (P().deskAlign) { x = 4 + Math.max(0, Math.round((x - 4) / cw)) * cw; y = 4 + Math.max(0, Math.round((y - 4) / ch)) * ch; } pos[i.key] = { x, y }; });
          store.set('deskpos', pos);
        } else sys.setPref({ deskAuto: false }), group.forEach(i => { const p = poses(); p[i.key] = { x: i.el.offsetLeft, y: i.el.offsetTop }; store.set('deskpos', p); });
        layout();
      };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    }
    ctx.listen(el, 'dblclick', e => { const it = byEl(e); if (it) openItem(it); });
    ctx.listen(el, 'contextmenu', e => { e.preventDefault(); const it = byEl(e); if (it) itemMenu(e, it); else { sel.clear(); paintSel(); bgMenu(e); } });
    sys.wm.on('focus', w => { if (w) focused = false; });
    ctx.listen(document, 'keydown', e => {
      if (!focused || !sys.loggedIn || e.target.closest && e.target.closest('input,textarea,[contenteditable]')) return;
      const k = e.key.toLowerCase(), real = realPaths();
      if (e.key === 'Enter' && !e.altKey) selItems().forEach(openItem);
      else if (e.key === 'Enter' && e.altKey && real[0]) sys.fops.props(real[0]);
      else if (e.key === 'F2') { const it = selItems()[0]; if (it && it.st) rename(it); }
      else if (e.key === 'F5') layout();
      else if (e.key === 'Delete') delSel(e.shiftKey);
      else if (e.ctrlKey && k === 'a') { sel = new Set(items.map(i => i.key)); paintSel(); e.preventDefault(); }
      else if (e.ctrlKey && k === 'c') { sys.fops.copy(real); }
      else if (e.ctrlKey && k === 'x') { sys.fops.cut(real); layout(); }
      else if (e.ctrlKey && k === 'v') pasteHere();
    });
    ['change'].forEach(() => fs.on('change', p => { if (sys.loggedIn && (!p || String(p.path || p).toLowerCase().indexOf(dpath().toLowerCase()) === 0)) debounced(); }));
    const debounced = OSSim.u.debounce(() => { if (el.querySelector('.nm input')) return; layout(); }, 60);
    sys.on('bin', debounced); sys.on('clip', debounced);
    sys.on('prefs', ch => { if (ch.some(k => /^desk|showExt|showHidden/.test(k))) layout(); });
    return { layout, rename: p => { const it = items.find(i => i.path === p); if (it) rename(it); }, refresh: layout };
  };
})();
