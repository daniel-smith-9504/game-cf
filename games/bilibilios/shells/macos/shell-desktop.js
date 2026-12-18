/* ===========================================================
   macOS · 桌面：~/Desktop 文件图标（右上角起按列排列）、选择/框选、拖动/放进文件夹或废纸篓、
   重命名、右键菜单（新建文件夹、显示简介、更改墙纸…、使用叠放、排序方式…）、叠放
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp } = OSSim.u;
  const DESK = '/Users/user/Desktop';

  NS.mod.desktop = function (S) {
    const ctx = S.ctx, fs = S.fs, F = S.files;
    const root = S.el.desktop;
    let sel = new Set(), items = [], expanded = null, renaming = null, renameTimer = null;
    S.deskFocused = false;

    const GW = () => Math.max(84, S.settings.desktopIconSize + 36), GH = () => S.settings.desktopIconSize + 46;
    const posStore = () => ctx.store.get('deskPos', {}) || {};

    function kindGroup(st) {
      if (st.isDir) return null;
      if (/^截屏/.test(st.name)) return '截屏';
      if (/^image\//.test(st.mime)) return '图像';
      if (st.ext === 'pdf') return 'PDF 文稿';
      if (['csv', 'numbers', 'xlsx'].includes(st.ext)) return '电子表格';
      if (/^audio|^video/.test(st.mime)) return '影片';
      if (['txt', 'md', 'rtf', 'doc', 'docx', 'pages'].includes(st.ext)) return '文稿';
      return '其他';
    }
    function entries() {
      let list = [];
      try { list = fs.list(DESK); } catch (e) {}
      const sort = S.settings.desktopSort;
      const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }), kind: (a, b) => NS.kindOf(a).localeCompare(NS.kindOf(b), 'zh-CN') || a.name.localeCompare(b.name, 'zh-CN'),
        date: (a, b) => b.mtime - a.mtime, size: (a, b) => b.size - a.size }[sort];
      if (cmp) list.sort(cmp);
      else {   // 排序方式"无"：按桌面摆放顺序（settings.deskOrder 里的在前，其余保持原顺序排在后面）
        const ord = Array.isArray(S.settings.deskOrder) ? S.settings.deskOrder : [];
        const rank = st => { const i = ord.indexOf(st.name); return i < 0 ? ord.length : i; };
        list = list.map((st, i) => ({ st, i })).sort((a, b) => (rank(a.st) - rank(b.st)) || (a.i - b.i)).map(x => x.st);
      }
      const out = [];
      if (S.settings.showHD) out.push({ key: '/', path: '/', name: 'Macintosh HD', icon: 'hd', st: { isDir: true, name: 'Macintosh HD', path: '/' } });
      if (S.settings.desktopStacks) {
        const groups = {};
        list.forEach(st => { const g = kindGroup(st); if (!g) out.push(ent(st)); else (groups[g] = groups[g] || []).push(st); });
        Object.keys(groups).forEach(g => {
          out.push({ key: 'stack:' + g, stack: g, name: g, files: groups[g] });
          if (expanded === g) groups[g].forEach(st => out.push(ent(st)));
        });
      } else list.forEach(st => out.push(ent(st)));
      return out;
    }
    function ent(st) { return { key: st.path, path: st.path, name: st.name, st }; }
    function iconHtml(e) {
      const sz = S.settings.desktopIconSize;
      if (e.stack) {
        const f = e.files.slice(0, 3);
        return '<div class="mx-dt-icon" style="width:' + (sz + 4) + 'px;height:' + (sz + 4) + 'px;position:relative">' + f.map((st, i) => '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:translate(' + (i * 3 - 3) + 'px,' + (-i * 3 + 3) + 'px) rotate(' + ((i - 1) * 5) + 'deg)">' + thumb(st, sz) + '</span>').join('') + '</div>';
      }
      return '<div class="mx-dt-icon" style="width:' + (sz + 4) + 'px;height:' + (sz + 4) + 'px">' + (e.icon ? S.icon(e.icon, sz) : thumb(e.st, sz)) + '</div>';
    }
    function thumb(st, sz) {
      if (/^image\//.test(st.mime || '') && st.size < 3e6) {
        const d = fs.read(st.path);
        return '<img src="' + (/^data:/.test(d) ? d : OSSim.u.svgUrl(d)) + '" style="max-width:' + (sz - 6) + 'px;max-height:' + (sz - 6) + 'px">';
      }
      return S.iconHtml ? S.iconHtml(st, sz) : S.icon(NS.fileIcon(st, st.path), sz);
    }
    function label(e) {
      if (e.stack) return e.name;
      if (e.path === '/') return 'Macintosh HD';
      let n = e.name;
      if (!S.settings.showExt && /\.(txt|rtf|png|jpg|jpeg|heic|gif|csv|md|py|pdf|pages|numbers|key|docx|xlsx|pptx)$/i.test(n) && !e.st.isDir) n = n.replace(/\.[^.]+$/, '');
      return n.replace(/\.app$/, '');
    }

    /* ---------- 布局 ---------- */
    function render() {
      items = entries();
      const W = S.screenW(), H = S.screenH(), gw = GW(), gh = GH();
      const top = 34, right = 14, bottomRes = (S.dockReserve ? S.dockReserve().bottom : 0) + 10;
      const rows = Math.max(1, Math.floor((H - top - bottomRes) / gh));
      const saved = posStore();
      const free = S.settings.desktopSort === 'none' && !S.settings.desktopStacks;
      const taken = new Set();
      const slot = i => ({ x: W - right - gw * (Math.floor(i / rows) + 1), y: top + gh * (i % rows) });
      root.innerHTML = '';
      let n = 0;
      items.forEach(e => {
        let p = free && saved[e.name] ? saved[e.name] : null;
        if (p) { p = { x: clamp(p.x, 0, W - gw), y: clamp(p.y, 26, H - gh) }; }
        else { while (taken.has(n)) n++; p = slot(n); taken.add(n); n++; }
        e.x = p.x; e.y = p.y;
        const el = h('<div class="mx-dt-item' + (sel.has(e.key) ? ' mx-sel' : '') + '" data-key="' + esc(e.key) + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + gw + 'px">' +
          iconHtml(e) + '<div class="mx-dt-name">' + esc(label(e)) + '</div>' + (e.stack ? '<span class="mx-dt-stack-badge">' + e.files.length + '</span>' : '') + '</div>');
        e.el = el;
        root.appendChild(el);
      });
      if (renaming) startRename(renaming, true);
    }
    S.renderDesktop = render;
    const rerender = OSSim.u.debounce(render, 30);
    fs.on('change', ev => { if ((ev.path || '').indexOf(DESK) === 0 || (ev.path2 || '').indexOf(DESK) === 0 || ev.op === 'reset') rerender(); });
    ['desktopSort', 'desktopStacks', 'desktopIconSize', 'showHD', 'showExt', 'dockPos', 'dockSize', 'dockAutohide'].forEach(k => S.on('setting:' + k, rerender));
    S.on('resize', rerender);

    /* ---------- 选择 ---------- */
    function paintSel() { items.forEach(e => e.el && e.el.classList.toggle('mx-sel', sel.has(e.key))); }
    function focusDesk() {
      S.deskFocused = true; root.classList.add('mx-focused');
      S.blurWindows && S.blurWindows();
      S.setActiveApp('finder');
    }
    S.on('focus', w => { if (w) { S.deskFocused = false; root.classList.remove('mx-focused'); } });
    const selPaths = () => items.filter(e => sel.has(e.key) && e.path && e.path !== '/').map(e => e.path);
    S.desktopSelection = selPaths;

    root.addEventListener('pointerdown', e => {
      if (e.button === 2) return;
      if (renaming && !e.target.closest('.mx-dt-rename')) commitRename();
      const it = e.target.closest('.mx-dt-item');
      focusDesk();
      if (!it) { if (!e.shiftKey && !e.metaKey) { sel.clear(); paintSel(); } lasso(e); return; }
      const k = it.dataset.key;
      const wasOnly = sel.size === 1 && sel.has(k);
      if (e.metaKey || e.ctrlKey) { sel.has(k) ? sel.delete(k) : sel.add(k); }
      else if (e.shiftKey) sel.add(k);
      else if (!sel.has(k)) { sel.clear(); sel.add(k); }
      if (wasOnly && e.target.closest('.mx-dt-name') && !e.metaKey && !e.shiftKey) { clearTimeout(renameTimer); renameTimer = setTimeout(() => startRename(k), 700); }
      paintSel();
      dragItems(e, it);
    });
    root.addEventListener('dblclick', e => {
      clearTimeout(renameTimer);
      const it = e.target.closest('.mx-dt-item'); if (!it) return;
      const ent = items.find(x => x.key === it.dataset.key); if (!ent || ent.stack) return;
      if (ent.path === '/') { S.openWindow('finder', { path: '/' }); return; }
      S.openFile(ent.path);
    });
    root.addEventListener('click', e => {
      const it = e.target.closest('.mx-dt-item'); if (!it) return;
      const ent = items.find(x => x.key === it.dataset.key);
      if (ent && ent.stack && e.detail === 1) { expanded = expanded === ent.stack ? null : ent.stack; render(); }
    });

    function lasso(e) {
      const sr = S.el.stage.getBoundingClientRect(), s = ctx.screen.scale || 1;
      const x0 = (e.clientX - sr.left) / s, y0 = (e.clientY - sr.top) / s;
      let box = null;
      const base = new Set(sel);
      const mv = ev => {
        const x = (ev.clientX - sr.left) / s, y = (ev.clientY - sr.top) / s;
        if (!box) { if (Math.abs(x - x0) + Math.abs(y - y0) < 4) return; box = h('<div class="mx-dt-lasso"></div>'); root.appendChild(box); }
        const L = Math.min(x, x0), T = Math.min(y, y0), R = Math.max(x, x0), B = Math.max(y, y0);
        Object.assign(box.style, { left: L + 'px', top: T + 'px', width: (R - L) + 'px', height: (B - T) + 'px' });
        sel = new Set(base);
        const gw = GW();
        items.forEach(it => { if (it.x + gw * .2 < R && it.x + gw * .8 > L && it.y + 4 < B && it.y + S.settings.desktopIconSize > T) sel.add(it.key); });
        paintSel();
      };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (box) box.remove(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }

    function dragItems(e, it) {
      const sr = S.el.stage.getBoundingClientRect(), s = ctx.screen.scale || 1;
      const x0 = (e.clientX - sr.left) / s, y0 = (e.clientY - sr.top) / s;
      let moving = false, target = null;
      const sels = items.filter(x => sel.has(x.key));
      const mv = ev => {
        const x = (ev.clientX - sr.left) / s, y = (ev.clientY - sr.top) / s;
        if (!moving) { if (Math.abs(x - x0) + Math.abs(y - y0) < 5) return; moving = true; clearTimeout(renameTimer); }
        sels.forEach(x1 => { x1.el.style.transform = 'translate(' + (x - x0) + 'px,' + (y - y0) + 'px)'; x1.el.style.zIndex = 5; x1.el.style.opacity = .75; x1.el.style.pointerEvents = 'none'; });
        const under = document.elementsFromPoint(ev.clientX, ev.clientY);
        const folder = under.map(n => n.closest && n.closest('.mx-dt-item')).find(n => n && !sel.has(n.dataset.key) && items.find(q => q.key === n.dataset.key && q.st && q.st.isDir));
        const trash = under.find(n => n.closest && n.closest('.mx-dk-item[data-k="trash"]'));
        if (target && target.el) target.el.classList.remove('mx-drop');
        target = folder ? { el: folder, path: folder.dataset.key } : trash ? { trash: true } : null;
        if (target && target.el) target.el.classList.add('mx-drop');
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (!moving) return;
        const x = (ev.clientX - sr.left) / s, y = (ev.clientY - sr.top) / s;
        sels.forEach(x1 => { x1.el.style.transform = ''; x1.el.style.zIndex = ''; x1.el.style.opacity = ''; x1.el.style.pointerEvents = ''; });
        const paths = sels.filter(q => q.path && q.path !== '/').map(q => q.path);
        if (target && target.trash) { F.trash(paths); return; }
        if (target && target.path) { target.el.classList.remove('mx-drop'); F.moveInto(paths, target.path); return; }
        const fb = document.elementsFromPoint(ev.clientX, ev.clientY).map(n => n.closest && n.closest('[data-finder-dir]')).find(Boolean);
        if (fb && fb.dataset.finderDir !== DESK) { F.moveInto(paths, fb.dataset.finderDir); return; }
        if (S.settings.desktopSort !== 'none' || S.settings.desktopStacks) S.set({ desktopSort: 'none', desktopStacks: false });
        const ps = posStore(), gw = GW(), gh = GH(), W = S.screenW();
        sels.forEach(q => {
          let nx = q.x + x - x0, ny = q.y + y - y0;
          if (S.settings.deskSnap !== false) { nx = W - 14 - gw * Math.max(1, Math.round((W - 14 - nx) / gw)); ny = 34 + gh * Math.max(0, Math.round((ny - 34) / gh)); }
          ps[q.name] = { x: nx, y: ny };
        });
        ctx.store.set('deskPos', ps);
        render();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }

    /* ---------- 重命名 ---------- */
    function startRename(key) {
      const e = items.find(x => x.key === key);
      if (!e || !e.path || e.path === '/' || e.stack) return;
      renaming = key;
      const nameEl = e.el.querySelector('.mx-dt-name');
      const ta = h('<textarea class="mx-dt-rename" rows="1" spellcheck="false"></textarea>');
      ta.value = e.name;
      nameEl.replaceWith(ta);
      ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px';
      ta.focus();
      const dot = e.name.lastIndexOf('.');
      ta.setSelectionRange(0, dot > 0 && !e.st.isDir ? dot : e.name.length);
      ta.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { ev.preventDefault(); commitRename(); }
        else if (ev.key === 'Escape') { renaming = null; render(); }
      });
      ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
      ta.addEventListener('blur', () => setTimeout(() => { if (renaming === key) commitRename(); }, 0));
    }
    S.deskRename = startRename;
    function commitRename() {
      const key = renaming; renaming = null;
      const e = items.find(x => x.key === key);
      const ta = root.querySelector('.mx-dt-rename');
      if (e && ta) {
        const ps = posStore();
        const np = F.rename(e.path, ta.value);
        if (np !== e.path) { const nm = fs.basename(np); if (ps[e.name]) { ps[nm] = ps[e.name]; delete ps[e.name]; ctx.store.set('deskPos', ps); } sel = new Set([np]); }
      }
      render();
    }

    /* ---------- 右键菜单 ---------- */
    root.addEventListener('contextmenu', e => {
      e.preventDefault();
      focusDesk();
      const sc = ctx.screen.scale || 1, sr = S.el.stage.getBoundingClientRect();
      const pos = { x: (e.clientX - sr.left) / sc, y: (e.clientY - sr.top) / sc };
      const it = e.target.closest('.mx-dt-item');
      if (it) {
        if (!sel.has(it.dataset.key)) { sel = new Set([it.dataset.key]); paintSel(); }
        const ent = items.find(x => x.key === it.dataset.key);
        if (ent && ent.stack) { S.menu([{ label: expanded === ent.stack ? '合上叠放' : '展开叠放', action: () => { expanded = expanded === ent.stack ? null : ent.stack; render(); } }, '-', { label: '使用叠放', checked: true, action: () => S.set('desktopStacks', false) }], pos); return; }
        if (ent && ent.path === '/') { S.menu([{ label: '打开', action: () => S.openWindow('finder', { path: '/' }) }, '-', { label: '显示简介', action: () => F.info('/') }], pos); return; }
        S.menu(itemMenu(selPaths()), pos);
        return;
      }
      S.menu(deskMenu(), pos);
    });
    function deskMenu() {
      const by = [['name', '名称'], ['kind', '种类'], ['date', '修改日期'], ['size', '大小']];
      return [
        { label: '新建文件夹', action: () => { const p = F.newFolder(DESK); sel = new Set([p]); render(); startRename(p); } }, '-',
        { label: '显示简介', action: () => F.info(DESK) }, '-',
        { label: '粘贴' + (F.hasClip() ? (F.clipCount() > 1 ? ' ' + F.clipCount() + ' 个项目' : '项目') : ''), disabled: !F.hasClip(), action: () => F.paste(DESK) }, '-',
        { label: '更改墙纸…', action: () => S.openApp('settings', { pane: 'wallpaper' }) },
        { label: '编辑小组件…', action: () => S.toggleNC && S.toggleNC(true) }, '-',
        { label: '使用叠放', checked: S.settings.desktopStacks, action: () => S.set('desktopStacks', !S.settings.desktopStacks) },
        { label: '排序方式', disabled: S.settings.desktopStacks, sub: () => [
          { label: '无', checked: S.settings.desktopSort === 'none', action: () => S.set('desktopSort', 'none') },
          { label: '对齐到网格', checked: S.settings.deskSnap !== false, action: () => S.set('deskSnap', S.settings.deskSnap === false) }, '-'
        ].concat(by.map(([v, n]) => ({ label: n, checked: S.settings.desktopSort === v, action: () => S.set('desktopSort', v) }))) },
        { label: '整理', disabled: S.settings.desktopStacks, action: () => { ctx.store.set('deskPos', {}); render(); } },
        { label: '整理方式', disabled: S.settings.desktopStacks, sub: by.map(([v, n]) => ({ label: n, action: () => { S.settings.desktopSort = v; items = entries(); ctx.store.set('deskPos', {}); S.set('desktopSort', 'none'); const order = entries(); order.sort(() => 0); render(); } })) },
        { label: '显示选项…', action: () => showOptions() }
      ];
    }
    function itemMenu(paths) {
      const one = paths.length === 1, st = one ? fs.stat(paths[0]) : null;
      const nm = one ? '"' + st.name + '"' : paths.length + ' 个项目';
      const isImg = one && /^image/.test(st.mime);
      const apps = ['textedit', 'preview', 'safari', 'music', 'terminal'].filter(id => NS.apps[id]);
      return [
        { label: '打开', action: () => paths.forEach(p => S.openFile(p)) },
        ...(one && !st.isDir ? [{ label: '打开方式', sub: apps.map(id => ({ label: NS.apps[id].name + (NS.openWith(st) === id ? '（默认）' : ''), icon: NS.iconSvg(NS.apps[id].icon, { size: 16 }), action: () => S.openFile(paths[0], id) })) }] : []), '-',
        { label: '移到废纸篓', key: '⌘⌫', action: () => F.trash(paths) }, '-',
        { label: '显示简介', key: '⌘I', action: () => paths.forEach(p => F.info(p)) },
        ...(one ? [{ label: '重新命名', action: () => startRename(paths[0]) }] : []),
        { label: '压缩' + nm, action: () => F.compress(paths) },
        { label: '复制', key: '⌘D', action: () => paths.forEach(p => F.duplicate(p)) },
        { label: '制作替身', action: () => paths.forEach(p => F.alias(p)) },
        { label: '快速查看' + (one ? nm : ''), action: () => S.quickLook && S.quickLook(paths[0]) }, '-',
        { label: '拷贝' + nm, key: '⌘C', action: () => F.copy(paths) },
        { label: '共享…', action: () => S.shareSheet && S.shareSheet(paths) }, '-',
        { tags: true, action: i => S.notify && S.notify({ app: 'finder', title: '已添加标签', body: nm + ' → ' + ['红色', '橙色', '黄色', '绿色', '蓝色', '紫色', '灰色'][i] }) },
        { label: '标签…', disabled: true }, '-',
        { label: '快速操作', sub: [{ label: '向左旋转', disabled: !isImg }, { label: '标记', disabled: !isImg, action: () => S.openFile(paths[0], 'preview') }, { label: '创建 PDF', disabled: true }, '-', { label: '自定…', disabled: true }] },
        { label: '服务', sub: [{ label: '在"终端"中打开', disabled: !one || !st.isDir, action: () => S.openApp('terminal', { cwd: paths[0] }) }, { label: '设定桌面图片', disabled: !isImg, action: () => S.openApp('settings', { pane: 'wallpaper' }) }] }
      ];
    }
    S.fileItemMenu = itemMenu;
    function showOptions() {
      const ex = S.wm.list().find(w => w.data && w.data.deskOptions);
      if (ex) { ex.focus(); return; }
      S.wm.open({
        app: 'finder', title: '桌面', w: 260, h: 290, resizable: false, maximizable: false, center: true, cls: 'mx-win mx-tb-plain', mxDef: { titlebar: 'plain', noFullscreen: true }, mxPanel: true, data: { deskOptions: true },
        render(body, win) {
          win.el.style.setProperty('--mx-tb-h', '28px');
          const st = S.settings;
          body.style.background = 'var(--mx-win)';
          body.innerHTML = '<div style="padding:14px 16px;display:flex;flex-direction:column;gap:12px;font-size:12px">' +
            '<div>图标大小：<b>' + st.desktopIconSize + ' × ' + st.desktopIconSize + '</b><div class="mx-sl-icon" style="margin-top:6px"></div></div>' +
            '<div>网格间距：<div class="mx-sl-grid" style="margin-top:6px"></div></div>' +
            '<div style="display:flex;align-items:center;gap:8px">文字大小：' + NS.ui.popupHtml([10, 11, 12, 13, 14, 15, 16].map(v => ({ v, label: String(v) })), 12) + '</div>' +
            '<div class="mx-check' + (st.showExt ? ' mx-on' : '') + '" data-k="showExt"><span class="mx-box"></span>显示所有文件扩展名</div>' +
            '<div class="mx-check' + (st.showHD ? ' mx-on' : '') + '" data-k="showHD"><span class="mx-box"></span>在桌面上显示硬盘</div></div>';
          const lab = body.querySelector('b');
          NS.ui.slider(body.querySelector('.mx-sl-icon'), { value: (st.desktopIconSize - 16) / 112, onInput: v => { const sz = Math.round((16 + v * 112) / 4) * 4; lab.textContent = sz + ' × ' + sz; if (sz !== S.settings.desktopIconSize) S.set('desktopIconSize', sz); } });
          NS.ui.slider(body.querySelector('.mx-sl-grid'), { value: .3 });
          NS.ui.bindControls(body, (k, v) => { if (k === 'showExt' || k === 'showHD') S.set(k, v); });
        }
      });
    }

    /* ---------- 键盘（桌面有焦点时） ---------- */
    S.keyHandlers = S.keyHandlers || [];
    S.keyHandlers.push(e => {
      if (!S.deskFocused || renaming || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || NS.ui.menuOpen()) return false;
      const cmd = e.metaKey || e.ctrlKey, paths = selPaths();
      if (e.key === 'Enter' && paths.length === 1) { startRename(paths[0]); return true; }
      if (cmd && e.key === 'Backspace' && paths.length) { F.trash(paths); return true; }
      if (cmd && e.code === 'KeyO' && paths.length) { paths.forEach(p => S.openFile(p)); return true; }
      if (cmd && e.code === 'KeyA') { sel = new Set(items.map(x => x.key)); paintSel(); return true; }
      if (cmd && e.code === 'KeyC' && paths.length) { F.copy(paths); return true; }
      if (cmd && e.code === 'KeyV') { F.paste(DESK); return true; }
      if (cmd && e.code === 'KeyI' && paths.length) { paths.forEach(p => F.info(p)); return true; }
      if (cmd && e.code === 'KeyD' && paths.length) { paths.forEach(p => F.duplicate(p)); return true; }
      if (e.key === ' ' && paths.length) { S.quickLook && S.quickLook(paths[0]); return true; }
      return false;
    });

    render();
  };
})();
