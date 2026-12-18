/* ===========================================================
   Win7 · 桌面：图标网格、框选、拖动/放到回收站和文件夹、重命名、右键菜单、键盘
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc } = OSSim.u;

  NS.mkDesktop = function (sys) {
    const { ctx, root, fs, ui, store, F, wm } = sys;
    const box = sys.iconsEl;
    let sel = new Set(), items = [], focused = false;
    // 默认桌面系统图标：计算机、用户文件夹、回收站（老存档的"网络"由 apps/desk.js 迁移时保留）
    const opt = () => Object.assign({ size: 'm', auto: false, grid: true, icons: true, gadgets: true, sort: 'name', special: ['computer', 'user', 'recycle'] }, store.get('desk', {}));
    const setOpt = p => { store.set('desk', Object.assign(opt(), p)); apply(); };
    const cell = () => ({ m: [76, 86], l: [104, 132], s: [76, 64] })[opt().size];

    const SPECIAL = {
      computer: { name: '计算机', icon: () => 'computer', path: '::computer' },
      user: { name: () => sys.user().name, icon: () => 'user', path: F.HOME },
      network: { name: '网络', icon: () => 'network', path: '::network' },
      recycle: { name: '回收站', icon: () => sys.bin.count() ? 'recycle-full' : 'recycle-empty', path: '::recycle' },
      control: { name: '控制面板', icon: () => 'control', path: '::control' }
    };
    function collect() {
      const o = opt();
      const list = o.special.filter(k => SPECIAL[k]).map(k => ({ key: 's:' + k, special: k, name: typeof SPECIAL[k].name === 'function' ? SPECIAL[k].name() : SPECIAL[k].name, icon: SPECIAL[k].icon(), path: SPECIAL[k].path }));
      let files = [];
      try { files = fs.list(F.P.desktop).filter(s => s.name.toLowerCase() !== 'desktop.ini'); } catch (e) { fs.mkdir(F.P.desktop, { parents: true }); }
      const by = o.sort;
      files.sort((a, b) => by === 'size' ? (a.size - b.size) : by === 'type' ? (F.typeOf(a).name.localeCompare(F.typeOf(b).name, 'zh-CN')) : by === 'date' ? (b.mtime - a.mtime) : ((b.isDir - a.isDir) || a.name.localeCompare(b.name, 'zh-CN', { numeric: true })));
      if (OSSim.winDesk) files = OSSim.winDesk.sort(files, store.get('deskorder', null), s => s.name);   // 按放上桌面的先后
      files.forEach(s => list.push({ key: 'f:' + s.name.toLowerCase(), name: F.shownName(s), icon: F.iconOf(s, fs), path: s.path, stat: s, lnk: s.ext === 'lnk' }));
      return list;
    }
    function rows() { return Math.max(1, Math.floor((box.clientHeight - 6) / cell()[1])); }
    function cols() { return Math.max(1, Math.floor((box.clientWidth - 4) / cell()[0])); }
    function render() {
      items = collect();
      const pos = store.get('deskpos', {});
      const R = rows(), C = cols(), used = {};
      const o = opt();
      const fixed = [];
      items.forEach(it => {
        const p = !o.auto && pos[it.key];
        if (p && p[0] < C && p[1] < R && !used[p[0] + ',' + p[1]]) { it.c = p[0]; it.r = p[1]; used[p[0] + ',' + p[1]] = 1; fixed.push(it); }
      });
      let n = 0;
      items.forEach(it => {
        if (fixed.indexOf(it) >= 0) return;
        while (used[Math.floor(n / R) + ',' + (n % R)]) n++;
        it.c = Math.floor(n / R); it.r = n % R; used[it.c + ',' + it.r] = 1; n++;
      });
      const [cw, ch] = cell();
      box.className = 'w7-icons sz-' + o.size;
      box.innerHTML = items.map(it => '<div class="w7-dicon' + (sel.has(it.key) ? ' sel' : '') + (sys.clip && sys.clip.op === 'cut' && sys.clip.paths.some(p => p.toLowerCase() === String(it.path).toLowerCase()) ? ' cut' : '') +
        '" data-k="' + esc(it.key) + '" style="left:' + (2 + it.c * cw) + 'px;top:' + (2 + it.r * ch) + 'px"><div class="w7-dic">' +
        NS.icon(it.icon, o.size === 'l' ? 96 : o.size === 's' ? 32 : 48, { lnk: it.lnk }) + '</div><div class="w7-dn">' + esc(it.name) + '</div></div>').join('');
      sel.forEach(k => { if (!items.some(i => i.key === k)) sel.delete(k); });
    }
    function apply() {
      const o = opt();
      root.classList.toggle('w7-hide-icons', !o.icons);
      root.classList.toggle('w7-hide-gadgets', !o.gadgets);
      render();
    }
    const renderSoon = OSSim.u.debounce(render, 60);
    sys.fs.on('change', ev => { const d = F.P.desktop.toLowerCase(); if ([ev.path, ev.path2].some(p => p && (p.toLowerCase().indexOf(d) === 0 || d.indexOf(p.toLowerCase()) === 0))) renderSoon(); });
    sys.on('bin', renderSoon); sys.on('clip', renderSoon); sys.on('user', renderSoon);
    apply();

    const itemOf = el => items.find(i => i.key === el.getAttribute('data-k'));
    const elOf = k => box.querySelector('.w7-dicon[data-k="' + CSS.escape(k) + '"]');
    function setSel(keys) { sel = new Set(keys); box.querySelectorAll('.w7-dicon').forEach(e => e.classList.toggle('sel', sel.has(e.getAttribute('data-k')))); }
    function selItems() { return items.filter(i => sel.has(i.key)); }
    function selPaths() { return selItems().filter(i => !i.special).map(i => i.path); }
    function deactivateWindows() {
      wm.blurAll();
      focused = true; sys.deskFocused = true;
    }
    sys.wm.on('focus', w => { if (w) { focused = false; sys.deskFocused = false; } });

    /* ---------- 指针 ---------- */
    let drag = null;
    box.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.button !== 2) return;
      ui.closeMenus(); sys.start.close();
      deactivateWindows();
      const ic = e.target.closest('.w7-dicon');
      if (!ic) {
        if (e.button === 0) { if (!e.ctrlKey) setSel([]); startMarquee(e); }
        return;
      }
      const k = ic.getAttribute('data-k');
      if (e.ctrlKey && e.button === 0) { const s = new Set(sel); s.has(k) ? s.delete(k) : s.add(k); setSel(s); return; }
      if (!sel.has(k)) setSel([k]);
      if (e.button === 0) startDrag(e, k);
    });
    function startMarquee(e) {
      const p0 = ui.local(e.clientX, e.clientY);
      const base = new Set(sel);
      let mq = null;
      const mv = ev => {
        const p = ui.local(ev.clientX, ev.clientY);
        if (!mq) { if (Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) < 4) return; mq = h('<div class="w7-marquee"></div>'); box.appendChild(mq); }
        const x = Math.min(p.x, p0.x), y = Math.min(p.y, p0.y), w = Math.abs(p.x - p0.x), hh = Math.abs(p.y - p0.y);
        Object.assign(mq.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
        const ks = new Set(e.ctrlKey ? base : []);
        box.querySelectorAll('.w7-dicon').forEach(d => {
          const r = { x: d.offsetLeft, y: d.offsetTop, w: d.offsetWidth, h: d.offsetHeight };
          if (r.x < x + w && r.x + r.w > x && r.y < y + hh && r.y + r.h > y) ks.add(d.getAttribute('data-k'));
        });
        setSel(ks);
      };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (mq) mq.remove(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    function startDrag(e, k) {
      const p0 = ui.local(e.clientX, e.clientY);
      let moving = false, over = null;
      const els = Array.from(sel).map(elOf).filter(Boolean);
      const orig = els.map(d => ({ d, x: d.offsetLeft, y: d.offsetTop }));
      const mv = ev => {
        const p = ui.local(ev.clientX, ev.clientY);
        const dx = p.x - p0.x, dy = p.y - p0.y;
        if (!moving) { if (Math.abs(dx) + Math.abs(dy) < 5) return; moving = true; els.forEach(d => d.classList.add('ghost')); }
        orig.forEach(o => { o.d.style.left = (o.x + dx) + 'px'; o.d.style.top = (o.y + dy) + 'px'; });
        // 放置目标：鼠标下的其他图标（文件夹/回收站）
        const t = document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.classList && x.classList.contains('w7-dicon') && !sel.has(x.getAttribute('data-k')));
        const it = t && itemOf(t);
        const ok = it && (it.special === 'recycle' || (it.stat && it.stat.isDir));
        if (over && over !== t) over.classList.remove('drop');
        over = ok ? t : null; if (over) over.classList.add('drop');
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (!moving) return;
        els.forEach(d => d.classList.remove('ghost'));
        if (over) {
          over.classList.remove('drop');
          const it = itemOf(over), paths = selPaths();
          if (it.special === 'recycle') { if (paths.length) sys.bin.recycle(paths); }
          else paths.forEach(p => { try { fs.mv(p, it.path); } catch (er) { ui.msgbox({ title: '移动文件', icon: 'error', text: String(er.message || er) }); } });
          render(); return;
        }
        // 网格吸附
        const [cw, ch] = cell(), R = rows(), C = cols();
        const pos = store.get('deskpos', {});
        items.forEach(i => { if (pos[i.key] == null || sel.has(i.key)) pos[i.key] = [i.c, i.r]; });
        const taken = {};
        items.forEach(i => { if (!sel.has(i.key)) taken[pos[i.key][0] + ',' + pos[i.key][1]] = 1; });
        orig.forEach(o => {
          const key = o.d.getAttribute('data-k');
          let c = Math.max(0, Math.min(C - 1, Math.round((o.d.offsetLeft - 2) / cw))), r = Math.max(0, Math.min(R - 1, Math.round((o.d.offsetTop - 2) / ch)));
          // 冲突时找最近的空格
          if (taken[c + ',' + r]) {
            let best = null, bd = 1e9;
            for (let cc = 0; cc < C; cc++) for (let rr = 0; rr < R; rr++) { if (taken[cc + ',' + rr]) continue; const d = (cc - c) ** 2 + (rr - r) ** 2; if (d < bd) { bd = d; best = [cc, rr]; } }
            if (best) { c = best[0]; r = best[1]; }
          }
          taken[c + ',' + r] = 1; pos[key] = [c, r];
        });
        store.set('deskpos', pos);
        if (opt().auto) setOpt({ auto: false }); else render();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    box.addEventListener('dblclick', e => {
      const ic = e.target.closest('.w7-dicon'); if (!ic) return;
      const it = itemOf(ic); if (it) sys.open(it.path);
    });
    box.addEventListener('contextmenu', e => {
      e.preventDefault();
      const p = ui.local(e.clientX, e.clientY);
      const ic = e.target.closest('.w7-dicon');
      if (ic) { const k = ic.getAttribute('data-k'); if (!sel.has(k)) setSel([k]); ui.menu(itemMenu(), { x: p.x, y: p.y }); }
      else { setSel([]); ui.menu(deskMenu(), { x: p.x, y: p.y }); }
    });

    /* ---------- 菜单 ---------- */
    function deskMenu() {
      const o = opt();
      const ic = id => NS.icon(id, 16);
      return [
        { label: '查看(V)', sub: [
          { label: '大图标(R)', radio: true, checked: o.size === 'l', action: () => setOpt({ size: 'l' }) },
          { label: '中等图标(M)', radio: true, checked: o.size === 'm', action: () => setOpt({ size: 'm' }) },
          { label: '小图标(N)', radio: true, checked: o.size === 's', action: () => setOpt({ size: 's' }) },
          '-',
          { label: '自动排列图标(A)', checked: o.auto, action: () => { store.set('deskpos', {}); setOpt({ auto: !o.auto }); } },
          { label: '将图标与网格对齐(I)', checked: o.grid, action: () => setOpt({ grid: !o.grid }) },
          '-',
          { label: '显示桌面图标(D)', checked: o.icons, action: () => setOpt({ icons: !o.icons }) },
          { label: '显示桌面小工具(G)', checked: o.gadgets, action: () => setOpt({ gadgets: !o.gadgets }) }
        ] },
        { label: '排序方式(O)', sub: [['name', '名称'], ['size', '大小'], ['type', '项目类型'], ['date', '修改日期']].map(s => ({ label: s[1], radio: true, checked: o.sort === s[0], action: () => { store.set('deskpos', {}); store.del('deskorder'); setOpt({ sort: s[0] }); } })) },
        { label: '刷新(E)', action: () => { box.style.opacity = '0'; setTimeout(() => { render(); box.style.opacity = ''; }, 120); } },
        '-',
        { label: '粘贴(P)', disabled: !sys.clip, action: () => sys.paste(F.P.desktop) },
        { label: '粘贴快捷方式(S)', disabled: !sys.clip || sys.clip.op !== 'copy', action: () => sys.clip.paths.forEach(p => makeLnk(p)) },
        '-',
        { label: '新建(W)', sub: [
          { label: '文件夹(F)', icon: ic('folder'), action: () => newAndRename('folder') },
          { label: '快捷方式(S)', icon: ic('file-exe'), action: () => newAndRename('lnk') },
          '-',
          { label: '位图图像', icon: ic('file-img'), action: () => newAndRename('bmp') },
          { label: 'Microsoft Word 文档', icon: ic('off:doc'), action: () => newAndRename('docx') },
          { label: 'Microsoft PowerPoint 演示文稿', icon: ic('off:slides'), action: () => newAndRename('pptx') },
          { label: '文本文档', icon: ic('file-txt'), action: () => newAndRename('txt') },
          { label: 'Microsoft Excel 工作表', icon: ic('off:sheet'), action: () => newAndRename('xlsx') },
          { label: '压缩(zipped)文件夹', icon: ic('file-zip'), action: () => { const n = fs.uniqueName(F.P.desktop, '新建压缩(zipped)文件夹', '.zip'); fs.write(fs.norm(n, F.P.desktop), 'PK'); render(); } }
        ] },
        '-',
        { label: '屏幕分辨率(C)', icon: ic('control'), action: () => sys.launch('control', { page: 'display' }) },
        { label: '小工具(G)', icon: ic('gadgets'), action: () => sys.launch('gadgets') },
        { label: '个性化(R)', icon: ic('personalize'), action: () => sys.launch('personalize') }
      ];
    }
    function makeLnk(p) {
      const st = fs.stat(p); if (!st) return;
      const name = fs.uniqueName(F.P.desktop, F.stripExt(st.name) + ' - 快捷方式', '.lnk');
      fs.write(fs.norm(name, F.P.desktop), JSON.stringify({ target: st.path }));
    }
    function itemMenu() {
      const its = selItems();
      const one = its.length === 1 ? its[0] : null;
      const paths = selPaths();
      if (one && one.special) {
        const k = one.special;
        const base = [{ label: '打开(O)', bold: true, action: () => sys.open(one.path) }];
        if (k === 'computer') return base.concat([{ label: '管理(G)', icon: NS.icon('shield', 16), action: () => sys.launch('control', { page: 'system' }) }, '-', { label: '映射网络驱动器(N)...', action: () => ui.msgbox({ title: '映射网络驱动器', icon: 'info', text: '没有找到可用的网络位置。' }) }, { label: '断开网络驱动器(C)...', disabled: true }, '-', { label: '创建快捷方式(S)', action: () => fs.write(fs.norm(fs.uniqueName(F.P.desktop, '计算机 - 快捷方式', '.lnk'), F.P.desktop), JSON.stringify({ target: '::computer', icon: 'computer' })) }, { label: '删除(D)', action: () => hideSpecial(k) }, { label: '重命名(M)', disabled: true }, '-', { label: '属性(R)', action: () => sys.launch('control', { page: 'system' }) }]);
        if (k === 'recycle') return base.concat([{ label: '清空回收站(B)', disabled: !sys.bin.count(), action: () => emptyBin() }, '-', { label: '创建快捷方式(S)', disabled: true }, { label: '重命名(M)', disabled: true }, '-', { label: '属性(R)', action: () => ui.msgbox({ title: '回收站 属性', icon: 'info', text: '回收站位置: 本地磁盘 (C:)\n项目: ' + sys.bin.count() + ' 个\n自定义大小: 最大值 4,096 MB' }) }]);
        if (k === 'network') return base.concat([{ label: '映射网络驱动器(N)...', action: () => ui.msgbox({ title: '映射网络驱动器', icon: 'info', text: '没有找到可用的网络位置。' }) }, '-', { label: '删除(D)', action: () => hideSpecial(k) }, '-', { label: '属性(R)', action: () => sys.launch('control', { page: 'network' }) }]);
        return base.concat(['-', { label: '删除(D)', action: () => hideSpecial(k) }, '-', { label: '属性(R)', action: () => sys.properties(one.path) }]);
      }
      const st = one && one.stat;
      const openWith = st && !st.isDir ? [{ label: '打开方式(H)', sub: [
        { label: '记事本', icon: NS.icon('notepad', 16), action: () => sys.open(one.path, { app: 'notepad' }) },
        { label: '画图', icon: NS.icon('paint', 16), action: () => sys.open(one.path, { app: 'paint' }) },
        { label: 'Windows 照片查看器', icon: NS.icon('photos', 16), action: () => sys.open(one.path, { app: 'photos' }) },
        { label: 'Internet Explorer', icon: NS.icon('ie', 16), action: () => sys.open(one.path, { app: 'ie' }) },
        { label: 'Microsoft Word 2010', icon: NS.icon('of:doc', 16), action: () => sys.open(one.path, { app: 'winword' }) },
        { label: 'Microsoft Excel 2010', icon: NS.icon('of:sheet', 16), action: () => sys.open(one.path, { app: 'excel' }) },
        { label: 'Microsoft PowerPoint 2010', icon: NS.icon('of:slides', 16), action: () => sys.open(one.path, { app: 'powerpnt' }) }
      ] }] : [];
      return [
        { label: '打开(O)', bold: true, action: () => its.forEach(i => sys.open(i.path)) },
        st && st.ext === 'txt' ? { label: '编辑(E)', action: () => sys.open(one.path, { app: 'notepad' }) } : null,
        st && /^(png|jpg|jpeg|bmp|gif)$/.test(st.ext) ? { label: '编辑(E)', action: () => sys.open(one.path, { app: 'paint' }) } : null,
        st && st.isDir ? { label: '在新窗口中打开(E)', action: () => sys.open(one.path, { newWin: true }) } : null,
      ].concat(openWith, [
        '-',
        { label: '发送到(N)', sub: [
          { label: '压缩(zipped)文件夹', icon: NS.icon('file-zip', 16), action: () => { const n = fs.uniqueName(F.P.desktop, one ? F.stripExt(one.stat.name) : '新建压缩(zipped)文件夹', '.zip'); fs.write(fs.norm(n, F.P.desktop), 'PK'); } },
          { label: '桌面快捷方式', icon: NS.icon('desktop-folder', 16), action: () => paths.forEach(makeLnk) },
          { label: '文档', icon: NS.icon('lib-docs', 16), action: () => { sys.setClip('copy', paths); sys.paste(F.P.docs); } },
          { label: 'DVD RW 驱动器 (D:)', icon: NS.icon('drive-dvd', 16), action: () => ui.msgbox({ title: 'DVD RW 驱动器 (D:)', icon: 'info', text: '请将可写光盘插入驱动器 D:。' }) }
        ] },
        '-',
        { label: '剪切(T)', action: () => sys.setClip('cut', paths) },
        { label: '复制(C)', action: () => sys.setClip('copy', paths) },
        '-',
        { label: '创建快捷方式(S)', action: () => paths.forEach(makeLnk) },
        { label: '删除(D)', action: () => sys.deleteFiles(paths) },
        { label: '重命名(M)', disabled: !one, action: () => rename(one.key) },
        '-',
        { label: '属性(R)', action: () => sys.properties(one ? one.path : paths[0]) }
      ]);
    }
    function hideSpecial(k) {
      const o = opt();
      ui.msgbox({ title: '删除', icon: 'question', text: '确实要从桌面上删除「' + (typeof SPECIAL[k].name === 'function' ? SPECIAL[k].name() : SPECIAL[k].name) + '」图标吗？\n\n可以在「个性化 → 更改桌面图标」中恢复。', buttons: ['是(Y)', '否(N)'] })
        .then(r => { if (r === '是(Y)') setOpt({ special: o.special.filter(x => x !== k) }); });
    }
    function emptyBin() {
      const n = sys.bin.count(); if (!n) return;
      ui.msgbox({ title: '删除多个项目', icon: 'warn', text: '确实要永久删除这 ' + n + ' 项吗？', buttons: ['是(Y)', '否(N)'] }).then(r => { if (r === '是(Y)') sys.bin.empty(); });
    }
    sys.emptyBin = emptyBin;
    function newAndRename(kind) {
      const p = sys.newItem(F.P.desktop, kind);
      if (!p) return;
      render();
      const k = 'f:' + fs.basename(p).toLowerCase();
      setSel([k]);
      setTimeout(() => rename(k), 30);
    }

    /* ---------- 重命名 ---------- */
    let renaming = null;
    function rename(k) {
      const it = items.find(i => i.key === k); const d = elOf(k);
      if (!it || !d || it.special) return;
      const name = it.stat.name;
      const ta = h('<textarea class="w7-rename" spellcheck="false"></textarea>');
      ta.value = name;
      const dn = d.querySelector('.w7-dn');
      Object.assign(ta.style, { left: (d.offsetLeft + 1) + 'px', top: (d.offsetTop + dn.offsetTop) + 'px', width: (d.offsetWidth - 2) + 'px', height: Math.max(17, dn.offsetHeight + 2) + 'px' });
      box.appendChild(ta);
      dn.style.visibility = 'hidden';
      renaming = ta;
      const dot = it.stat.isDir ? -1 : name.lastIndexOf('.');
      ta.focus(); ta.setSelectionRange(0, dot > 0 ? dot : name.length);
      const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(17, ta.scrollHeight + 2) + 'px'; };
      fit(); ta.addEventListener('input', fit);
      let done = false;
      const finish = ok => {
        if (done) return; done = true; renaming = null;
        const v = ta.value.trim().replace(/[\r\n]/g, ''); ta.remove(); dn.style.visibility = '';
        if (!ok || !v || v === name) return;
        if (/[\\/:*?"<>|]/.test(v)) { ui.msgbox({ title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符:\n\\ / : * ? " < > |' }); return; }
        const np = fs.norm(v, F.P.desktop);
        if (fs.exists(np) && np.toLowerCase() !== it.path.toLowerCase()) { ui.msgbox({ title: '重命名文件', icon: 'warn', text: '此位置已经存在同名文件。' }); return; }
        const pos = store.get('deskpos', {});
        if (pos[k]) { pos['f:' + v.toLowerCase()] = pos[k]; delete pos[k]; store.set('deskpos', pos); }
        if (OSSim.winDesk && store.get('deskorder', null)) store.set('deskorder', OSSim.winDesk.rename(store.get('deskorder', null), name, v));
        try { fs.mv(it.path, np); } catch (e) { ui.msgbox({ title: '重命名', icon: 'error', text: String(e.message || e) }); }
        setSel(['f:' + v.toLowerCase()]);
      };
      ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') finish(false); });
      ta.addEventListener('blur', () => finish(true));
      ta.addEventListener('pointerdown', e => e.stopPropagation());
    }

    /* ---------- 键盘 ---------- */
    ctx.listen(document, 'pointerdown', e => { if (!box.contains(e.target)) { focused = false; } }, true);
    ctx.listen(document, 'keydown', e => {
      if (!focused || renaming || sys.session.locked || sys.start.isOpen || ui.menuOpen()) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 'Delete') { const p = selPaths(); if (p.length) sys.deleteFiles(p, null, e.shiftKey); e.preventDefault(); }
      else if (k === 'F2') { const its = selItems(); if (its.length === 1) rename(its[0].key); e.preventDefault(); }
      else if (k === 'Enter') { selItems().forEach(i => sys.open(i.path)); }
      else if (k === 'F5') { render(); e.preventDefault(); }
      else if (e.ctrlKey && (k === 'a' || k === 'A')) { setSel(items.map(i => i.key)); e.preventDefault(); }
      else if (e.ctrlKey && (k === 'c' || k === 'C')) sys.setClip('copy', selPaths());
      else if (e.ctrlKey && (k === 'x' || k === 'X')) sys.setClip('cut', selPaths());
      else if (e.ctrlKey && (k === 'v' || k === 'V')) sys.paste(F.P.desktop);
      else if (/^Arrow/.test(k) && items.length) {
        const cur = selItems()[0] || items[0];
        const dc = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, dr = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
        const nx = items.filter(i => i !== cur && (dc ? i.r === cur.r && Math.sign(i.c - cur.c) === dc : i.c === cur.c && Math.sign(i.r - cur.r) === dr))
          .sort((a, b) => Math.abs(a.c - cur.c) + Math.abs(a.r - cur.r) - Math.abs(b.c - cur.c) - Math.abs(b.r - cur.r))[0];
        setSel([(nx || cur).key]); e.preventDefault();
      }
    });

    return { render, layout: render, select: setSel, rename, focus: deactivateWindows };
  };
})();
