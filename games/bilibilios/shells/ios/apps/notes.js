/* ===========================================================
   iOS · 备忘录（iOS 18）：文件夹 → 备忘录列表（置顶/按日期分组、左滑删除、长按菜单、画廊视图）→ 编辑器
   数据：/var/mobile/Library/Notes/*.txt（子目录 = 文件夹），第一行为标题；清单行 "- [ ] / - [x] "，照片行 "[[照片:IMG_0001.svg]]"，绘图行 "[[绘图:xxx.png]]"
   元数据 .meta.json = { v:1, notes: { 相对路径: { c 创建时间, pin, del, from } } }；最近删除 = .Trash/
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const ROOT = '/var/mobile/Library/Notes', TRASH = ROOT + '/.Trash', META = ROOT + '/.meta.json', ATT = ROOT + '/.Attachments';
  const DAY = 864e5;

  NS.sfDefine('folder-badge-plus', 's:M12.4 20.2H5A2.2 2.2 0 0 1 2.8 18V7A2.2 2.2 0 0 1 5 4.8h4.2l2 2.1h7.8A2.2 2.2 0 0 1 21.2 9v3|s:M18.4 14.3v6.4M15.2 17.5h6.4');
  NS.sfDefine('pin-fill', 'f:M8.2 2.8h7.6c.5 0 .8.6.5 1l-1.3 1.6v4.8l2.9 2.9c.3.3.4.6.4 1v.6c0 .4-.3.7-.7.7h-4.8v5.6l-.8 1.6-.8-1.6v-5.6H6.4c-.4 0-.7-.3-.7-.7v-.6c0-.4.1-.7.4-1L9 10.2V5.4L7.7 3.8c-.3-.4 0-1 .5-1z');
  NS.sfDefine('pin', 's:M8.2 3.2h7.6l-1.4 1.9v5.3l3.2 3.2v1.2H6.4v-1.2l3.2-3.2V5.1zM12 14.8v6.4');
  NS.sfDefine('pin-slash', 's:M8.2 3.2h7.6l-1.4 1.9v5.3l3.2 3.2v1.2H6.4v-1.2l3.2-3.2V5.1zM12 14.8v6.4|s:M4 3.5l16 17');
  NS.sfDefine('arrow-uturn-left', 's:M9 14 4.5 9.5 9 5|s:M4.8 9.5h9.7a5 5 0 0 1 0 10H11');
  NS.sfDefine('lock', 'r:5.5,10.5,13,10,2.4|s:M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7');
  NS.sfDefine('nt-markup', 'c:12,12,9.6|s:M12 5.8 9.2 13.4l1.2 3.3h3.2l1.2-3.3z|s:M10.4 16.7v1.4h3.2v-1.4|C:12,11.6,.85');
  NS.sfDefine('square-grid-2x2-outline', 'r:3.5,3.5,7,7,1.8|r:13.5,3.5,7,7,1.8|r:3.5,13.5,7,7,1.8|r:13.5,13.5,7,7,1.8');

  /* ---------- 数据 ---------- */
  const relOf = p => p.slice(ROOT.length + 1);
  function readMeta(fs) { try { const m = JSON.parse(fs.read(META)); m.notes = m.notes || {}; return m; } catch (e) { return { v: 1, notes: {} }; } }
  function writeMeta(fs, m) { try { fs.write(META, JSON.stringify(m), { parents: true }); } catch (e) {} }
  const stripLine = l => l.replace(/^- \[[ xX]\] ?/, '').replace(/^\[\[照片:[^\]]*\]\]$/, '').replace(/^\[\[绘图:[^\]]*\]\]$/, '').trim();
  function parse(text) {
    text = String(text || '');
    const lines = text.split('\n');
    let i = 0;
    while (i < lines.length && !stripLine(lines[i])) i++;
    const title = i < lines.length ? stripLine(lines[i]) : '';
    const rest = lines.slice(i + 1).map(stripLine).filter(Boolean).join(' ');
    const ph = /\[\[照片:([^\]]+)\]\]/.exec(text), dr = /\[\[绘图:([^\]]+)\]\]/.exec(text);
    return { title: title || '新备忘录', preview: rest.slice(0, 140), empty: !text.trim(), photo: ph ? ph[1] : null, drawing: dr ? dr[1] : null };
  }
  function folders(fs) {
    const out = [{ id: '', name: '备忘录', dir: ROOT }];
    try { fs.list(ROOT).forEach(s => { if (s.isDir) out.push({ id: s.name, name: s.name, dir: s.path }); }); } catch (e) {}
    return out;
  }
  function notesInDir(fs, dir, meta, folderName) {
    let arr = [];
    try { arr = fs.list(dir).filter(s => !s.isDir && /\.txt$/i.test(s.name)); } catch (e) { return []; }
    return arr.map(s => {
      let text = '';
      try { text = fs.read(s.path); } catch (e) {}
      const r = relOf(s.path), mm = meta.notes[r] || {}, p = parse(text);
      return Object.assign(p, { path: s.path, rel: r, dir, folder: folderName, m: s.mtime, c: mm.c || s.ctime, pin: !!mm.pin, del: mm.del, from: mm.from, text });
    });
  }
  /* which: '' 根文件夹 | 文件夹名 | '*' 所有 iCloud | 'trash' */
  function listNotes(fs, which) {
    if (!fs) return [];
    const meta = readMeta(fs);
    if (which === 'trash') return notesInDir(fs, TRASH, meta, '最近删除').map(n => Object.assign(n, { trash: true }));
    if (which === '*') return [].concat.apply([], folders(fs).map(f => notesInDir(fs, f.dir, meta, f.name)));
    const f = folders(fs).find(x => x.id === which) || { dir: ROOT, name: '备忘录' };
    return notesInDir(fs, f.dir, meta, f.name);
  }
  const safeName = t => (String(t || '').replace(/[\/\\:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)) || '新备忘录';
  function moveMetaKey(fs, from, to, patch) {
    const m = readMeta(fs);
    const e = Object.assign({}, m.notes[from] || {}, patch || {});
    delete m.notes[from];
    Object.keys(e).forEach(k => { if (e[k] == null) delete e[k]; });
    if (to) m.notes[to] = e;
    writeMeta(fs, m);
  }
  function trashNote(fs, n) {
    fs.mkdir(TRASH, { parents: true });
    const base = n.path.split('/').pop().replace(/\.txt$/i, '');
    const name = fs.uniqueName(TRASH, base, '.txt');
    fs.mv(n.path, TRASH + '/' + name);
    moveMetaKey(fs, n.rel, '.Trash/' + name, { del: Date.now(), from: n.rel, pin: 0 });
  }
  function restoreNote(fs, n) {
    const fromDir = n.from && n.from.indexOf('/') > 0 ? ROOT + '/' + n.from.split('/')[0] : ROOT;
    const dir = fs.isDir(fromDir) ? fromDir : ROOT;
    const name = fs.uniqueName(dir, n.path.split('/').pop().replace(/\.txt$/i, ''), '.txt');
    fs.mv(n.path, dir + '/' + name);
    moveMetaKey(fs, n.rel, relOf(dir + '/' + name), { del: null, from: null });
  }
  function purgeNote(fs, n) { try { fs.rm(n.path, { force: true }); } catch (e) {} moveMetaKey(fs, n.rel, null); }
  function moveNote(fs, n, dir) {
    if (n.dir === dir) return;
    const name = fs.uniqueName(dir, n.path.split('/').pop().replace(/\.txt$/i, ''), '.txt');
    fs.mv(n.path, dir + '/' + name);
    moveMetaKey(fs, n.rel, relOf(dir + '/' + name));
  }
  function setPin(fs, n, on) { const m = readMeta(fs); m.notes[n.rel] = Object.assign(m.notes[n.rel] || {}, { pin: on ? 1 : 0 }); writeMeta(fs, m); }

  /* ---------- 日期 ---------- */
  function groupOf(t, now) {
    const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
    const s = d0.getTime();
    if (t >= s) return '今天';
    if (t >= s - DAY) return '昨天';
    if (t >= s - 7 * DAY) return '前 7 天';
    if (t >= s - 30 * DAY) return '前 30 天';
    const d = new Date(t);
    return d.getFullYear() === new Date(now).getFullYear() ? (d.getMonth() + 1) + '月' : d.getFullYear() + '年';
  }
  const fullDate = t => { const d = new Date(t); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + d.getHours() + ':' + U.pad(d.getMinutes()); };

  /* ---------- 底部工具栏 ---------- */
  function toolbar(page, items) {
    const tb = U.h('<div class="nt-tb"><div class="nt-tb-bg"></div><div class="nt-tb-in"></div></div>');
    const inn = tb.lastChild;
    items.forEach(it => {
      if (it.label != null) { it.el = U.h('<div class="nt-tb-label"></div>'); it.el.textContent = it.label; tb.appendChild(it.el); return; }
      if (it.spacer) { inn.appendChild(U.h('<span class="nt-tb-sp"></span>')); return; }
      const b = U.h('<button class="ios-btn nt-tb-btn' + (it.danger ? ' nt-danger' : '') + '">' + (it.icon ? NS.sf(it.icon, { size: it.size || 25, weight: 1.7 }) : U.esc(it.text)) + '</button>');
      b.addEventListener('click', e => { e.stopPropagation(); it.onTap && it.onTap(e, b); });
      inn.appendChild(b); it.el = b;
    });
    page.el.appendChild(tb);
    return tb;
  }

  /* ---------- 列表行 ---------- */
  function rowHTML(n, o) {
    const date = NS.relTime(n.trash ? n.m : n.m);
    const thumb = n.photo || n.drawing ? '<div class="nt-row-th" data-th="' + U.esc(n.photo || '') + '" data-dr="' + U.esc(n.drawing || '') + '"></div>' : '';
    return '<div class="nt-row" data-path="' + U.esc(n.path) + '">' +
      '<div class="nt-sw nt-sw-l"><button class="nt-act nt-act-pin">' + NS.sf(n.pin ? 'pin-slash' : 'pin-fill', { size: 22, color: '#fff' }) + '</button></div>' +
      '<div class="nt-sw nt-sw-r">' + (n.trash ? '' : '<button class="nt-act nt-act-move">' + NS.sf('folder-fill', { size: 22, color: '#fff' }) + '</button>') + '<button class="nt-act nt-act-del">' + NS.sf('trash-fill', { size: 22, color: '#fff' }) + '</button></div>' +
      '<div class="nt-row-in"><div class="nt-row-txt"><div class="nt-row-t">' + U.esc(n.title) + '</div>' +
      '<div class="nt-row-s"><span class="nt-row-d">' + U.esc(date) + '</span><span class="nt-row-p">' + U.esc(n.preview || '无其他文本') + '</span></div>' +
      (o && o.showFolder ? '<div class="nt-row-f">' + NS.sf('folder', { size: 14, weight: 2 }) + '<span>' + U.esc(n.folder) + '</span></div>' : '') +
      '</div>' + thumb + '</div></div>';
  }
  function sectionHTML(title, notes, o, icon) {
    return '<div class="nt-sec"><div class="nt-sec-h">' + (icon ? NS.sf(icon, { size: 17 }) : '') + U.esc(title) + '</div><div class="nt-card">' + notes.map(n => rowHTML(n, o)).join('') + '</div></div>';
  }
  function galleryHTML(title, notes) {
    return '<div class="nt-sec"><div class="nt-sec-h">' + U.esc(title) + '</div><div class="nt-gal">' + notes.map(n =>
      '<div class="nt-gcell" data-path="' + U.esc(n.path) + '"><div class="nt-gprev">' + (n.photo ? '<div class="nt-row-th nt-gth" data-th="' + U.esc(n.photo) + '"></div>' : '') +
      '<b>' + U.esc(n.title) + '</b><p>' + U.esc((n.text || '').split('\n').slice(1).map(stripLine).filter(Boolean).join('\n').slice(0, 220)) + '</p></div>' +
      '<div class="nt-gt">' + (n.pin ? NS.sf('pin-fill', { size: 11 }) : '') + U.esc(n.title) + '</div><div class="nt-gd">' + U.esc(NS.relTime(n.m)) + '</div></div>').join('') + '</div></div>';
  }
  /* 分组渲染：置顶 + 日期分组（或按排序方式不分组） */
  function paintNotes(c, el, notes, o) {
    o = o || {};
    const now = Date.now(), sort = c.api.store.get('sort', 'm');
    const cmp = sort === 'title' ? (a, b) => a.title.localeCompare(b.title, 'zh-CN') : sort === 'c' ? (a, b) => b.c - a.c : (a, b) => b.m - a.m;
    notes = notes.slice().sort(cmp);
    const gal = c.api.store.get('gallery', false) && !o.trash;
    let html = '';
    const pinned = o.trash ? [] : notes.filter(n => n.pin), rest = o.trash ? notes : notes.filter(n => !n.pin);
    if (pinned.length) html += gal ? galleryHTML('置顶', pinned) : sectionHTML('置顶', pinned, o, 'pin-fill');
    if (sort === 'title' || c.api.store.get('group', true) === false) { if (rest.length) html += gal ? galleryHTML(pinned.length ? '备忘录' : '', rest) : sectionHTML(pinned.length ? '备忘录' : '', rest, o); }
    else {
      const groups = [];
      rest.forEach(n => { const g = groupOf(sort === 'c' ? n.c : n.m, now); let gg = groups.find(x => x.t === g); if (!gg) groups.push(gg = { t: g, a: [] }); gg.a.push(n); });
      groups.forEach(g => { html += gal ? galleryHTML(g.t, g.a) : sectionHTML(g.t, g.a, o); });
    }
    if (!notes.length) html = o.emptyHTML || '<div class="nt-empty">' + (o.search ? '无结果' : '没有备忘录') + '</div>';
    el.innerHTML = (o.head || '') + html + (o.foot || '');
    const fs = c.fs;
    U.qa('.nt-row-th', el).forEach(t => {
      const nm = t.getAttribute('data-th'), dr = t.getAttribute('data-dr');
      try {
        if (nm && NS.photoLib) { const it = NS.photoLib.list(fs).find(x => x.name === nm); if (it) t.style.backgroundImage = 'url("' + NS.photoLib.url(fs, it) + '")'; }
        else if (dr) t.style.backgroundImage = 'url("' + fs.read(ATT + '/' + dr) + '")';
      } catch (e) {}
    });
    U.qa('.nt-row', el).forEach(r => bindRow(c, r, notes.find(n => n.path === r.getAttribute('data-path')), o));
    U.qa('.nt-gcell', el).forEach(g => {
      const n = notes.find(x => x.path === g.getAttribute('data-path'));
      g.addEventListener('click', () => c.openNote(n));
      g.addEventListener('contextmenu', e => { e.preventDefault(); rowMenu(c, g, n); });
      U.longPress(g, 480, () => { c.suppress = Date.now(); rowMenu(c, g, n); });
    });
  }

  /* 行：左滑（移动/删除）、右滑（置顶）、长按菜单、点按打开 */
  const ACT = 74;
  function setRowX(row, x) {
    row._x = x;
    const inn = row.querySelector('.nt-row-in');
    inn.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : '';
    row.classList.toggle('nt-open-r', x < -1); row.classList.toggle('nt-open-l', x > 1);
    const r = row.querySelector('.nt-sw-r'), n = r.children.length;
    if (x < 0) { const w = -x; r.style.width = w + 'px'; Array.from(r.children).forEach((b, i) => { b.style.width = (w > ACT * n * 1.5 && i === n - 1 ? w : w / n) + 'px'; }); }
    const l = row.querySelector('.nt-sw-l'); if (x > 0) l.style.width = x + 'px';
  }
  function animRow(row, to, v, done) {
    if (row._anim) row._anim.stop();
    row._anim = NS.spring({ from: row._x || 0, to, velocity: v || 0, response: 0.36, damping: 1, onUpdate: x => setRowX(row, x), onDone: done });
  }
  function closeRow(c) { if (c.openRow) { animRow(c.openRow, 0); c.openRow = null; } }
  function collapseRow(row, fn) {
    row.style.height = row.offsetHeight + 'px';
    requestAnimationFrame(() => { row.classList.add('nt-collapse'); row.style.height = '0px'; });
    setTimeout(fn, 260);
  }
  function bindRow(c, row, n, o) {
    if (!n) return;
    const inn = row.querySelector('.nt-row-in');
    const nAct = row.querySelector('.nt-sw-r').children.length;
    let x0 = 0;
    c.api.pan(inn, {
      axis: 'x',
      start() { if (c.openRow && c.openRow !== row) closeRow(c); if (row._anim) row._anim.stop(); x0 = row._x || 0; },
      move(p) { let x = x0 + p.dx; if (x > 0 && n.trash) x = 0; setRowX(row, x > 0 ? Math.min(x, row.offsetWidth * 0.6) : Math.max(x, -row.offsetWidth)); },
      end(p) {
        const x = x0 + p.dx, W = row.offsetWidth;
        if (x < -W * 0.62) { animRow(row, -W, p.vx, () => collapseRow(row, () => c.deleteNote(n, true))); c.openRow = null; return; }
        if (x < -30 && p.vx < 300) { animRow(row, -ACT * nAct, p.vx); c.openRow = row; return; }
        if (x > ACT * 0.9 && !n.trash) { animRow(row, 0, 0, () => { setPin(c.fs, n, !n.pin); }); c.openRow = null; return; }
        animRow(row, 0, p.vx); if (c.openRow === row) c.openRow = null;
      }
    });
    U.on(row, 'click', '.nt-act', (e, b) => {
      e.stopPropagation();
      if (b.classList.contains('nt-act-del')) { animRow(row, -row.offsetWidth, 0, () => collapseRow(row, () => c.deleteNote(n, true))); c.openRow = null; }
      else if (b.classList.contains('nt-act-move')) { closeRow(c); c.moveNote(n); }
      else if (b.classList.contains('nt-act-pin')) { closeRow(c); setPin(c.fs, n, !n.pin); }
    });
    inn.addEventListener('click', () => {
      if (Date.now() - (c.suppress || 0) < 700) return;
      if (c.openRow) { closeRow(c); return; }
      if (n.trash) { trashActions(c, n); return; }
      c.openNote(n);
    });
    inn.addEventListener('contextmenu', e => { e.preventDefault(); rowMenu(c, inn, n); });
    U.longPress(inn, 480, () => { if (row._x) return; c.suppress = Date.now(); rowMenu(c, inn, n); });
  }
  function rowMenu(c, anchor, n) {
    if (n.trash) { trashActions(c, n); return; }
    NS.haptic(10);
    anchor.classList.add('nt-lift');
    setTimeout(() => anchor.classList.remove('nt-lift'), 350);
    c.api.sheet({
      menu: true, anchor, items: [
        { text: n.pin ? '取消置顶' : '置顶备忘录', icon: n.pin ? 'pin-slash' : 'pin', onTap: () => setPin(c.fs, n, !n.pin) },
        { text: '发送拷贝', icon: 'share', onTap: () => c.copyText(n.text) },
        { text: '移动', icon: 'folder', onTap: () => c.moveNote(n) },
        { text: '删除', icon: 'trash', style: 'destructive', sep: true, onTap: () => c.deleteNote(n) }
      ]
    });
  }
  function trashActions(c, n) {
    c.api.sheet({
      title: n.title, message: '最近删除的备忘录无法编辑。要编辑，请先将它恢复。',
      items: [
        { text: '恢复', onTap: () => { restoreNote(c.fs, n); c.api.toast('已恢复到"' + (n.from && n.from.indexOf('/') > 0 ? n.from.split('/')[0] : '备忘录') + '"'); } },
        { text: '永久删除', style: 'destructive', onTap: () => purgeNote(c.fs, n) }
      ]
    });
  }

  /* ---------- 文件夹页 ---------- */
  function foldersSpec(c) {
    let q = '', editing = false;
    const spec = {
      title: '文件夹', large: true, bg: 'grouped', cls: 'nt-has-tb nt-folders',
      search: { placeholder: '搜索', onInput: v => { q = v; paint(); }, onCancel: () => { q = ''; paint(); } },
      right: [{ text: '编辑', onTap: () => { editing = !editing; spec.page.setRight([{ text: editing ? '完成' : '编辑', bold: editing, onTap: spec.right[0].onTap }]); paint(); } }],
      render(el, page) {
        spec.page = page;
        toolbar(page, [{ icon: 'folder-badge-plus', onTap: () => c.newFolder() }, { spacer: 1 }, { icon: 'compose', onTap: () => c.newNote(ROOT) }]);
        paint();
      },
      repaint: () => paint(),
      onShow: () => paint()
    };
    function paint() {
      const el = spec.page && spec.page.content;
      if (!el) return;
      const fs = c.fs;
      if (q) {
        const all = listNotes(fs, '*').filter(n => (n.title + '\n' + n.text).toLowerCase().includes(q.toLowerCase()));
        paintNotes(c, el, all, { showFolder: 1, search: 1, head: '<div class="nt-res-h">' + all.length + ' 个结果</div>' });
        return;
      }
      el.innerHTML = '';
      const fl = fs ? folders(fs) : [{ id: '', name: '备忘录', dir: ROOT }];
      const cnt = id => listNotes(fs, id).length;
      const icon = (sf) => ({ sf, color: 'var(--ios-tint)' });
      const rows = [];
      if (fl.length > 1) rows.push({ title: '所有 iCloud', icon: icon('folder'), value: String(cnt('*')), chevron: true, onTap: () => c.openFolder('*', '所有 iCloud') });
      fl.forEach(f => {
        const user = f.id !== '';
        rows.push({
          title: f.name, value: editing && user ? '' : String(cnt(f.id)), chevron: !(editing && user),
          icon: editing && user ? { html: '<span class="nt-minus">' + NS.sf('minus-circle-fill', { size: 22, color: '#ff3b30', knock: '#fff' }) + '</span>' } : icon('folder'),
          onTap: () => editing && user ? c.folderActions(f) : c.openFolder(f.id, f.name),
          mount: user ? (rowEl => { rowEl.addEventListener('contextmenu', e => { e.preventDefault(); c.folderActions(f); }); U.longPress(rowEl, 500, () => { c.suppress = Date.now(); c.folderActions(f); }); }) : null
        });
      });
      rows.push({ title: '最近删除', icon: icon('trash'), value: String(cnt('trash')), chevron: true, onTap: () => c.openFolder('trash', '最近删除') });
      el.appendChild(U.h('<div class="nt-acct-h"><span>iCloud</span>' + NS.sf('chevron-down', { size: 16, weight: 2.6 }) + '</div>'));
      el.appendChild(c.ui.group({ rows, cls: 'nt-fgroup' }));
    }
    return spec;
  }

  /* ---------- 备忘录列表页 ---------- */
  function listSpec(c, fid, title) {
    let q = '', countItem = null;
    const trash = fid === 'trash';
    const spec = {
      title, large: true, bg: 'grouped', cls: 'nt-has-tb nt-list', backLabel: title,
      search: { placeholder: '搜索', onInput: v => { q = v; paint(); }, onCancel: () => { q = ''; paint(); } },
      right: [{ icon: 'ellipsis-circle', onTap: (e, el) => menu(el) }],
      render(el, page) {
        spec.page = page;
        const items = trash ? [{ text: '全部删除', danger: 1, onTap: purgeAll }, { label: '' }, { spacer: 1 }] : [{ spacer: 1 }, { label: '' }, { icon: 'compose', onTap: () => c.newNote(fid === '*' || !fid ? ROOT : ROOT + '/' + fid) }];
        toolbar(page, items);
        countItem = items.find(i => i.label != null);
        paint();
      },
      repaint: () => paint(),
      onShow: () => paint()
    };
    function paint() {
      const el = spec.page && spec.page.content;
      if (!el) return;
      let notes = listNotes(c.fs, fid);
      const total = notes.length;
      if (q) notes = notes.filter(n => (n.title + '\n' + n.text).toLowerCase().includes(q.toLowerCase()));
      paintNotes(c, el, notes, {
        showFolder: fid === '*', trash, search: !!q,
        head: trash && total ? '<div class="nt-trash-tip">备忘录会在这里保留 30 天，之后将被永久删除。</div>' : '',
        emptyHTML: trash ? '<div class="nt-empty">' + NS.sf('trash', { size: 50, weight: 1.3 }) + '<b>没有最近删除的备忘录</b></div>' : null
      });
      if (countItem) countItem.el.textContent = total ? total + ' 个备忘录' : '无备忘录';
    }
    function purgeAll() {
      const ns = listNotes(c.fs, 'trash');
      if (!ns.length) return;
      c.api.sheet({ title: '这些备忘录将被永久删除。此操作无法撤销。', items: [{ text: '删除 ' + ns.length + ' 个备忘录', style: 'destructive', onTap: () => ns.forEach(n => purgeNote(c.fs, n)) }] });
    }
    function menu(anchor) {
      const st = c.api.store, sort = st.get('sort', 'm'), gal = st.get('gallery', false), grp = st.get('group', true);
      const re = () => paint();
      c.api.sheet({
        menu: true, anchor, items: trash ? [{ text: '全部恢复', icon: 'arrow-uturn-left', onTap: () => listNotes(c.fs, 'trash').forEach(n => restoreNote(c.fs, n)) }, { text: '全部删除', icon: 'trash', style: 'destructive', onTap: purgeAll }] : [
          { text: gal ? '以列表浏览' : '以画廊浏览', icon: gal ? 'list-bullet' : 'square-grid-2x2-outline', onTap: () => { st.set('gallery', !gal); re(); } },
          { text: '按编辑日期排序', checked: sort === 'm', sep: true, onTap: () => { st.set('sort', 'm'); re(); } },
          { text: '按创建日期排序', checked: sort === 'c', onTap: () => { st.set('sort', 'c'); re(); } },
          { text: '按标题排序', checked: sort === 'title', onTap: () => { st.set('sort', 'title'); re(); } },
          { text: grp ? '不按日期分组' : '按日期分组', icon: 'calendar', sep: true, onTap: () => { st.set('group', !grp); re(); } }
        ]
      });
    }
    return spec;
  }

  /* ---------- 编辑器 ---------- */
  const boxEl = () => { const s = document.createElement('span'); s.className = 'nt-box'; s.contentEditable = 'false'; return s; };
  function lineHTML(l) {
    let m;
    if ((m = /^- \[([ xX])\] ?(.*)$/.exec(l))) return '<div class="nt-ck" data-on="' + (m[1] === ' ' ? 0 : 1) + '"><span class="nt-box" contenteditable="false"></span>' + (m[2] ? U.esc(m[2]) : '<br>') + '</div>';
    if ((m = /^\[\[(照片|绘图):([^\]]+)\]\]$/.exec(l))) return '<div class="nt-img" contenteditable="false" data-kind="' + m[1] + '" data-name="' + U.esc(m[2]) + '"><img alt="" draggable="false"></div>';
    return '<div>' + (l ? U.esc(l) : '<br>') + '</div>';
  }
  function editorSpec(c, n, dir, o) {
    o = o || {};
    const cur = { path: n ? n.path : null, dir: n ? n.dir : dir, saved: n ? n.text : '', m: n ? n.m : Date.now(), dead: false };
    let ed = null, dateEl = null, page = null, focused = false, lastRange = null;
    const api = c.api;
    const btnsView = [{ icon: 'share', onTap: () => share() }, { icon: 'ellipsis-circle', onTap: (e, el) => more(el) }];
    const btnsEdit = btnsView.concat([{ text: '完成', bold: true, onTap: () => { ed.blur(); window.getSelection().removeAllRanges(); } }]);
    const save = U.debounce(() => doSave(), 450);
    const spec = {
      title: '', bg: 'plain', cls: 'nt-has-tb nt-editor', right: btnsView,
      render(el, pg) {
        page = pg;
        el.innerHTML = '<div class="nt-ed-date"></div><div class="nt-ed" contenteditable="true" spellcheck="false"></div><div class="nt-ed-pad"></div>';
        ed = U.q('.nt-ed', el); dateEl = U.q('.nt-ed-date', el);
        dateEl.textContent = fullDate(cur.m);
        setText(o.text != null ? o.text : cur.saved);
        const tb = toolbar(pg, [{ icon: 'checklist', onTap: toggleCk }, { icon: 'camera', onTap: (e, b) => cameraMenu(b) }, { icon: 'nt-markup', onTap: () => draw() }, { icon: 'compose', onTap: () => { finalize(); c.newNote(cur.dir); } }]);
        tb.addEventListener('mousedown', e => e.preventDefault());
        ed.addEventListener('input', () => { normalize(); save(); });
        ed.addEventListener('keydown', onKey);
        ed.addEventListener('paste', e => { e.preventDefault(); insertText((e.clipboardData || window.clipboardData).getData('text/plain') || ''); });
        ed.addEventListener('drop', e => { const dt = e.dataTransfer; if (dt && Array.from(dt.types || []).some(t => /^text\//.test(t))) { e.preventDefault(); insertText(dt.getData('text/plain') || ''); } });   // 拖入网页内容也只插文字
        ed.addEventListener('focus', () => { focused = true; pg.setRight(btnsEdit); });
        ed.addEventListener('blur', () => { focused = false; save.flush(); setTimeout(() => { if (!focused && page) page.setRight(btnsView); }, 220); });
        ed.addEventListener('click', e => {
          const b = e.target.closest('.nt-box');
          if (b) { const line = b.parentNode; line.setAttribute('data-on', line.getAttribute('data-on') === '1' ? '0' : '1'); NS.haptic(6); save(); }
        });
        el.addEventListener('click', e => { if (!e.target.closest('.nt-ed')) focusEnd(); });
        api.listen(document, 'selectionchange', () => {
          const s = window.getSelection();
          if (focused && s.rangeCount && ed.contains(s.anchorNode)) lastRange = s.getRangeAt(0).cloneRange();
        });
        if (o.focus) setTimeout(() => { if (o.checklist) toggleCk(); else focusEnd(); if (o.draw) draw(); }, 420);
      },
      onHide() { finalize(); },
      flush() { save.flush(); doSave(); }
    };
    function setText(text) {
      const lines = String(text || '').replace(/\n$/, '').split('\n');
      ed.innerHTML = lines.map(lineHTML).join('') || '<div><br></div>';
      normalize(); paintImgs();
    }
    function paintImgs() {
      U.qa('.nt-img', ed).forEach(d => {
        const img = d.querySelector('img'); if (img.getAttribute('src')) return;
        const nm = d.getAttribute('data-name');
        try {
          if (d.getAttribute('data-kind') === '绘图') img.src = c.fs.read(ATT + '/' + nm);
          else { const it = NS.photoLib.list(c.fs).find(x => x.name === nm); if (it) img.src = NS.photoLib.url(c.fs, it); else d.classList.add('nt-img-miss'); }
        } catch (e) { d.classList.add('nt-img-miss'); }
      });
    }
    function serialize() {
      if (!ed) return cur.saved;
      return Array.from(ed.childNodes).map(nd => {
        if (nd.nodeType === 3) return nd.textContent;
        if (nd.nodeType !== 1) return '';
        if (nd.classList.contains('nt-img')) return '[[' + nd.getAttribute('data-kind') + ':' + nd.getAttribute('data-name') + ']]';
        const t = nd.textContent.replace(/​/g, '').replace(/\n/g, ' ');
        if (nd.classList.contains('nt-ck')) return '- [' + (nd.getAttribute('data-on') === '1' ? 'x' : ' ') + '] ' + t;
        return t;
      }).join('\n').replace(/\s+$/, '') + '\n';
    }
    function normalize() {
      const s = window.getSelection();
      Array.from(ed.childNodes).forEach(nd => {
        if (nd.nodeType === 1 && nd.tagName === 'DIV') {
          Array.from(nd.children).filter(k => k.tagName === 'DIV').reverse().forEach(k => nd.after(k));
          return;
        }
        if (nd.nodeType === 3 && !nd.textContent) { nd.remove(); return; }
        const hadCaret = s.rangeCount && s.anchorNode === nd, off = s.anchorOffset;
        const d = document.createElement('div');
        ed.insertBefore(d, nd); d.appendChild(nd);
        if (hadCaret) caret(nd, off);
      });
      if (!ed.firstChild) ed.innerHTML = '<div><br></div>';
      Array.from(ed.children).forEach((d, i) => {
        d.classList.toggle('nt-h', i === 0 && !d.classList.contains('nt-ck') && !d.classList.contains('nt-img'));
        if (d.classList.contains('nt-ck') && !d.querySelector('.nt-box')) d.insertBefore(boxEl(), d.firstChild);
        if (!d.classList.contains('nt-ck')) U.qa('.nt-box', d).forEach(b => b.remove());
      });
    }
    function caret(node, off) { const r = document.createRange(); r.setStart(node, off); r.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    const lineStart = line => caret(line, line.classList.contains('nt-ck') ? 1 : 0);
    function focusEnd() {
      ed.focus({ preventScroll: true });
      const last = ed.lastElementChild;
      if (!last || last.classList.contains('nt-img')) { const d = U.h('<div><br></div>'); ed.appendChild(d); caret(d, 0); return; }
      const r = document.createRange(); r.selectNodeContents(last); r.collapse(false);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    function curLine() {
      const s = window.getSelection();
      let nd = s.rangeCount && ed.contains(s.anchorNode) ? s.anchorNode : (lastRange ? lastRange.startContainer : null);
      while (nd && nd.parentNode !== ed) nd = nd.parentNode;
      return nd && nd.nodeType === 1 ? nd : null;
    }
    function restoreSel() {
      if (focused) return;
      ed.focus({ preventScroll: true });
      if (lastRange && ed.contains(lastRange.startContainer)) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(lastRange); }
    }
    const hasBody = el => !!(el.textContent.length || el.querySelector('br,img'));
    function splitLine() {
      const s = window.getSelection(); if (!s.rangeCount) return;
      const r = s.getRangeAt(0); if (!r.collapsed) r.deleteContents();
      const line = curLine();
      if (!line || line.classList.contains('nt-img')) { const d = U.h('<div><br></div>'); (line || ed.lastChild).after(d); caret(d, 0); return; }
      const ck = line.classList.contains('nt-ck');
      if (ck && !line.textContent.trim()) { line.classList.remove('nt-ck'); line.removeAttribute('data-on'); U.qa('.nt-box', line).forEach(b => b.remove()); if (!hasBody(line)) line.appendChild(document.createElement('br')); caret(line, 0); return; }
      const tail = document.createRange(); tail.setStart(r.startContainer, r.startOffset); tail.setEnd(line, line.childNodes.length);
      const frag = tail.extractContents();
      const nl = document.createElement('div');
      if (ck) { nl.className = 'nt-ck'; nl.setAttribute('data-on', '0'); nl.appendChild(boxEl()); }
      nl.appendChild(frag);
      U.qa('.nt-box', nl).forEach((b, i) => { if (!ck || i > 0) b.remove(); });
      U.qa('br', nl).forEach(b => { if (nl.textContent.length) b.remove(); });
      if (!nl.textContent.length && !nl.querySelector('br')) nl.appendChild(document.createElement('br'));
      if (!line.textContent.length && !line.querySelector('br')) line.appendChild(document.createElement('br'));
      line.after(nl);
      lineStart(nl);
      const sc = page.scroll, rr = nl.getBoundingClientRect(), pr = sc.getBoundingClientRect();
      if (rr.bottom > pr.bottom - 90) sc.scrollTop += rr.bottom - pr.bottom + 90;
    }
    function onKey(e) {
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); splitLine(); normalize(); save(); return; }
      if (e.key === 'Backspace') {
        const s = window.getSelection(); if (!s.rangeCount || !s.isCollapsed) return;
        const line = curLine(); if (!line) return;
        const pre = document.createRange(); pre.setStart(line, 0); pre.setEnd(s.anchorNode, s.anchorOffset);
        if (pre.toString().length) return;
        if (line.classList.contains('nt-ck')) { e.preventDefault(); line.classList.remove('nt-ck'); line.removeAttribute('data-on'); U.qa('.nt-box', line).forEach(b => b.remove()); if (!hasBody(line)) line.appendChild(document.createElement('br')); caret(line, 0); normalize(); save(); return; }
        const prev = line.previousElementSibling;
        if (prev && prev.classList.contains('nt-img')) { e.preventDefault(); prev.remove(); normalize(); save(); }
      }
    }
    function insertText(t) {
      const lines = String(t).replace(/\r/g, '').split('\n');
      lines.forEach((l, i) => { if (i) splitLine(); if (l) document.execCommand('insertText', false, l); });
      normalize(); save();
    }
    function toggleCk() {
      restoreSel();
      let line = curLine();
      if (!line || line.classList.contains('nt-img')) { line = U.h('<div><br></div>'); ed.appendChild(line); }
      if (line.classList.contains('nt-ck')) { line.classList.remove('nt-ck'); line.removeAttribute('data-on'); U.qa('.nt-box', line).forEach(b => b.remove()); if (!hasBody(line)) line.appendChild(document.createElement('br')); }
      else {
        if (line.classList.contains('nt-h') && line.textContent.trim()) { const d = U.h('<div><br></div>'); line.after(d); line = d; }
        line.classList.add('nt-ck'); line.setAttribute('data-on', '0'); line.insertBefore(boxEl(), line.firstChild);
      }
      normalize();
      if (!line.textContent.length) lineStart(line); else { const r = document.createRange(); r.selectNodeContents(line); r.collapse(false); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
      save();
    }
    function insertBlock(kind, name) {
      let line = curLine() || ed.lastElementChild;
      const blk = U.h(lineHTML('[[' + kind + ':' + name + ']]')), after = U.h('<div><br></div>');
      if (line) line.after(blk); else ed.appendChild(blk);
      blk.after(after);
      normalize(); paintImgs(); doSave();
      ed.focus({ preventScroll: true }); caret(after, 0);
    }
    function cameraMenu(anchor) {
      api.sheet({ menu: true, anchor, items: [
        { text: '选取照片或视频', icon: 'photo', onTap: pickPhoto },
        { text: '拍照或录像', icon: 'camera', onTap: () => api.open('camera') }
      ] });
    }
    function pickPhoto() {
      const items = NS.photoLib ? NS.photoLib.list(c.fs).filter(x => !x.video).reverse() : [];
      c.ui.sheet({
        title: '照片', cls: 'nt-pick-sheet', left: [{ text: '取消' }],
        render(el, ctl) {
          el.innerHTML = '<div class="nt-pick">' + items.map(it => '<button class="nt-pick-c" data-n="' + U.esc(it.name) + '" style="background-image:url(\'' + NS.photoLib.url(c.fs, it) + '\')"></button>').join('') + '</div>';
          U.on(el, 'click', '.nt-pick-c', (e, b) => { ctl.close(); insertBlock('照片', b.getAttribute('data-n')); });
        }
      });
    }
    function draw() {
      let cv, ctx2, drawing = false, dirty = false, color = 'ink', last = null, bb = [1e9, 1e9, -1e9, -1e9];
      const COLORS = { ink: '#1c1c1e', blue: '#0a84ff', red: '#ff3b30', yellow: '#ffcc00', eraser: null };
      c.ui.sheet({
        title: '绘图', cls: 'nt-draw-sheet', left: [{ text: '取消' }],
        right: [{ text: '完成', bold: true, onTap: (e, el, ctl) => {
          if (dirty) {
            const nm = '绘图-' + Date.now().toString(36) + '.png';
            /* 裁到笔迹范围（留白 16） */
            const pad = 16, x0 = Math.max(0, bb[0] - pad), y0 = Math.max(0, bb[1] - pad), x1 = Math.min(cv.clientWidth, bb[2] + pad), y1 = Math.min(cv.clientHeight, bb[3] + pad);
            const out = document.createElement('canvas'); out.width = Math.max(2, (x1 - x0) * 2); out.height = Math.max(2, (y1 - y0) * 2);
            out.getContext('2d').drawImage(cv, x0 * 2, y0 * 2, out.width, out.height, 0, 0, out.width, out.height);
            try { c.fs.write(ATT + '/' + nm, out.toDataURL('image/png'), { mime: 'image/png', parents: true }); insertBlock('绘图', nm); } catch (err) { api.toast('无法存储绘图'); }
          }
          ctl.close();
        } }],
        render(el) {
          el.innerHTML = '<div class="nt-draw"><canvas class="nt-cv ios-noscrolldrag"></canvas><div class="nt-palette">' +
            Object.keys(COLORS).map(k => '<button class="nt-tool' + (k === color ? ' on' : '') + '" data-c="' + k + '"><i style="' + (COLORS[k] ? 'background:' + COLORS[k] : '') + '"></i></button>').join('') +
            '<button class="nt-tool nt-clear">' + NS.sf('trash', { size: 20 }) + '</button></div></div>';
          cv = U.q('canvas', el);
          requestAnimationFrame(() => {
            const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * 2; cv.height = h * 2;
            ctx2 = cv.getContext('2d'); ctx2.scale(2, 2); ctx2.lineCap = 'round'; ctx2.lineJoin = 'round';
          });
          const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.clientWidth / r.width, (e.clientY - r.top) * cv.clientHeight / r.height]; };
          cv.addEventListener('pointerdown', e => { if (!ctx2) return; drawing = true; last = pt(e); bb = [Math.min(bb[0], last[0]), Math.min(bb[1], last[1]), Math.max(bb[2], last[0]), Math.max(bb[3], last[1])]; try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
          cv.addEventListener('pointermove', e => {
            if (!drawing) return;
            const p = pt(e);
            ctx2.globalCompositeOperation = color === 'eraser' ? 'destination-out' : 'source-over';
            ctx2.strokeStyle = COLORS[color] || '#000'; ctx2.globalAlpha = color === 'yellow' ? 0.5 : 1;
            ctx2.lineWidth = color === 'eraser' ? 22 : color === 'yellow' ? 14 : 3.2;
            ctx2.beginPath(); ctx2.moveTo(last[0], last[1]); ctx2.lineTo(p[0], p[1]); ctx2.stroke();
            last = p; dirty = true;
            if (color !== 'eraser') bb = [Math.min(bb[0], p[0]), Math.min(bb[1], p[1]), Math.max(bb[2], p[0]), Math.max(bb[3], p[1])];
          });
          ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drawing = false; }));
          U.on(el, 'click', '.nt-tool', (e, b) => {
            if (b.classList.contains('nt-clear')) { ctx2 && ctx2.clearRect(0, 0, cv.width, cv.height); dirty = false; bb = [1e9, 1e9, -1e9, -1e9]; return; }
            color = b.getAttribute('data-c'); U.qa('.nt-tool', el).forEach(x => x.classList.toggle('on', x === b));
          });
        }
      });
    }
    function doSave() {
      if (cur.dead || !ed || !c.fs) return;
      const text = serialize();
      if (text === cur.saved) return;
      const fs = c.fs;
      if (!cur.path) {
        if (!text.trim()) { cur.saved = text; return; }
        fs.mkdir(cur.dir, { parents: true });
        cur.path = cur.dir + '/' + fs.uniqueName(cur.dir, safeName(parse(text).title), '.txt');
        const m = readMeta(fs); m.notes[relOf(cur.path)] = { c: Date.now(), pin: 0 }; writeMeta(fs, m);
      }
      fs.write(cur.path, text);
      cur.saved = text; cur.m = Date.now();
      if (dateEl) dateEl.textContent = fullDate(cur.m);
    }
    function finalize() {
      if (cur.dead) return;
      save.flush(); doSave();
      const fs = c.fs;
      if (!fs || !cur.path || !fs.exists(cur.path)) return;
      if (!String(cur.saved).trim()) { try { fs.rm(cur.path, { force: true }); } catch (e) {} moveMetaKey(fs, relOf(cur.path), null); cur.path = null; return; }
      const want = safeName(parse(cur.saved).title), now = cur.path.split('/').pop().replace(/\.txt$/i, '');
      if (want !== now && now.indexOf(want + ' (') !== 0) {
        const np = cur.dir + '/' + fs.uniqueName(cur.dir, want, '.txt');
        try { fs.mv(cur.path, np); moveMetaKey(fs, relOf(cur.path), relOf(np)); cur.path = np; } catch (e) {}
      }
    }
    const noteObj = () => { const r = relOf(cur.path), mm = readMeta(c.fs).notes[r] || {}; return Object.assign(parse(cur.saved), { path: cur.path, rel: r, dir: cur.dir, pin: !!mm.pin, text: cur.saved }); };
    function share() {
      doSave();
      const text = serialize();
      api.sheet({ title: parse(text).title, items: [
        { text: '拷贝', onTap: () => c.copyText(text) },
        { text: '存储到"文件"', onTap: () => { try { const d = '/var/mobile/Documents'; const nm = c.fs.uniqueName(d, safeName(parse(text).title), '.txt'); c.fs.write(d + '/' + nm, text, { parents: true }); api.toast('已存储到"我的 iPhone"'); } catch (e) { api.toast('存储失败'); } } }
      ] });
    }
    function more(anchor) {
      doSave();
      const has = !!cur.path;
      const n0 = has ? noteObj() : null;
      api.sheet({ menu: true, anchor, items: [
        { text: n0 && n0.pin ? '取消置顶' : '置顶', icon: 'pin', disabled: !has, onTap: () => setPin(c.fs, n0, !n0.pin) },
        { text: '移动备忘录', icon: 'folder', disabled: !has, onTap: () => { finalize(); c.moveNote(noteObj(), np => { cur.path = np; cur.dir = np.slice(0, np.lastIndexOf('/')); }); } },
        { text: '添加清单', icon: 'checklist', onTap: toggleCk },
        { text: '删除', icon: 'trash', style: 'destructive', sep: true, onTap: () => { if (cur.path) { finalize(); if (cur.path) trashNote(c.fs, noteObj()); } cur.dead = true; c.nav.pop(); } }
      ] });
    }
    return spec;
  }

  /* ---------- 应用 ---------- */
  NS.defineApp({
    id: 'notes', name: '备忘录', icon: 'notes', category: 'productivity', bg: 'var(--ios-gbg)',
    shortcuts: [{ title: '新建备忘录', icon: 'compose', action: 'new' }, { title: '新建清单', icon: 'checklist', action: 'checklist' }, { title: '新建绘图', icon: 'nt-markup', action: 'draw' }],
    render(view, api) {
      view.classList.add('nt-app');
      const c = { api, ui: api.ui, fs: null, openRow: null, suppress: 0 };
      c.openFolder = (fid, title) => c.nav.push(listSpec(c, fid, title));
      c.openNote = n => { if (n) c.nav.push(editorSpec(c, n)); };
      c.newNote = (dir, o) => c.nav.push(editorSpec(c, null, dir || ROOT, Object.assign({ focus: true }, o)));
      c.deleteNote = n => { if (!c.fs) return; if (n.trash) purgeNote(c.fs, n); else trashNote(c.fs, n); };
      c.moveNote = (n, cb) => {
        const opts = folders(c.fs).filter(f => f.dir !== n.dir);
        if (!opts.length) { api.toast('没有其他文件夹'); return; }
        api.sheet({ title: '移到文件夹', message: '"' + n.title + '"', items: opts.map(f => ({ text: f.name, onTap: () => {
          const name = c.fs.uniqueName(f.dir, n.path.split('/').pop().replace(/\.txt$/i, ''), '.txt');
          moveNote(c.fs, n, f.dir);
          api.toast('已移到"' + f.name + '"');
          cb && cb(f.dir + '/' + name);
        } })) });
      };
      c.newFolder = () => api.alert({
        title: '新建文件夹', message: '为此文件夹输入名称。', input: { placeholder: '名称' },
        buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', bold: true, onTap: v => {
          const name = safeName(v || '');
          if (!v || !v.trim()) return;
          if (name === '备忘录' || c.fs.exists(ROOT + '/' + name)) { api.alert({ title: '名称已被使用', message: '请选取一个不同的名称。' }); return; }
          c.fs.mkdir(ROOT + '/' + name, { parents: true });
        } }]
      });
      c.folderActions = f => api.sheet({ title: f.name, items: [
        { text: '重新命名', onTap: () => api.alert({ title: '重新命名文件夹', input: { value: f.name, placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', bold: true, onTap: v => {
          const name = safeName(v || ''); if (!v || name === f.name) return;
          if (c.fs.exists(ROOT + '/' + name)) { api.toast('名称已被使用'); return; }
          const m = readMeta(c.fs), pre = f.name + '/';
          Object.keys(m.notes).forEach(k => { if (k.indexOf(pre) === 0) { m.notes[name + '/' + k.slice(pre.length)] = m.notes[k]; delete m.notes[k]; } });
          writeMeta(c.fs, m); c.fs.mv(f.dir, ROOT + '/' + name);
        } }] }) },
        { text: '删除文件夹', style: 'destructive', onTap: () => api.alert({ title: '删除文件夹？', message: '此文件夹将被删除，其中的备忘录会移到"最近删除"。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
          listNotes(c.fs, f.id).forEach(n => trashNote(c.fs, n));
          try { c.fs.rm(f.dir, { recursive: true }); } catch (e) {}
        } }] }) }
      ] });
      c.copyText = t => {
        const done = () => api.toast('已拷贝到剪贴板');
        try { navigator.clipboard.writeText(String(t || '')).then(done, done); } catch (e) { done(); }
      };
      c.nav = api.ui.nav(view, foldersSpec(c));
      c.nav.push(listSpec(c, '', '备忘录'), { animated: false });
      const refresh = U.debounce(() => { c.nav.stack.forEach(p => { try { p.spec.repaint && p.spec.repaint(); } catch (e) { console.error(e); } }); }, 60);
      let off = null;
      const ready = fs => {
        if (!fs) return;
        c.fs = fs;
        try { NS.fixSeedDates && NS.fixSeedDates(fs); } catch (e) {}
        off = fs.on('change', ev => { const p = (ev && ev.path) || '', p2 = (ev && ev.path2) || ''; if (p.indexOf(ROOT) === 0 || p2.indexOf(ROOT) === 0 || ev.op === 'reset') refresh(); });
        refresh();
      };
      if (api.fs) ready(api.fs); else api.sys.fsReady.then(ready);
      const flushTop = () => { const t = c.nav.top; if (t && t.spec.flush) t.spec.flush(); };
      return {
        onShow(params) {
          if (params && params.path && c.fs) { const n = listNotes(c.fs, '*').find(x => x.path === params.path); if (n) c.openNote(n); }
          if (params && params.action === 'new') this.onAction('new');
        },
        onHide: flushTop,
        onAction(a) {
          const go = () => c.newNote(ROOT, { checklist: a === 'checklist', draw: a === 'draw' });
          if (c.nav.stack.length > 2) c.nav.popToRoot().then(() => setTimeout(go, 50)); else go();
        },
        onTerminate() { flushTop(); off && off(); }
      };
    }
  });
})();
