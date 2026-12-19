/* ===========================================================
   macOS 访达 · 显示方式：图标 / 列表 / 分栏 / 画廊，隔空投送页、空页；重命名、方向键、拖放、框选
   NS.finderViews.<view>(F)   F = finder.js 里的窗口状态
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp } = OSSim.u;
  const V = NS.finderViews = {};

  /* 图像缩略图（data URL 缓存） */
  const urlCache = new Map();
  function imgUrl(fs, st) {
    const k = st.path + '@' + st.mtime;
    if (urlCache.has(k)) return urlCache.get(k);
    const d = fs.read(st.path);
    const u = /^data:/.test(d) ? d : /^\s*<svg/.test(d) ? OSSim.u.svgUrl(d) : '';
    urlCache.set(k, u);
    if (urlCache.size > 200) urlCache.delete(urlCache.keys().next().value);
    return u;
  }
  V.imgUrl = imgUrl;
  function thumb(F, st, size) {
    if (/^image\//.test(st.mime || '') && st.size < 4e6) {
      const u = imgUrl(F.fs, st);
      if (u) return '<span class="fd-thumb" style="width:' + size + 'px;height:' + size + 'px"><img src="' + u + '"></span>';
    }
    return F.S.iconHtml ? F.S.iconHtml(st, size) : F.S.icon(NS.fileIcon(st, st.path), size);
  }
  V.thumb = thumb;

  function groups(F) {
    if (!F.group) return [{ name: null, items: F.items }];
    const map = new Map();
    const key = st => F.sort === 'date' ? dateBucket(st.mtime) : F.sort === 'size' ? (st.isDir ? '文件夹' : st.size > 1e6 ? '大于 1 MB' : st.size > 1e4 ? '10 KB 到 1 MB' : '小于 10 KB') :
      F.sort === 'name' ? (st.name[0] || '#').toUpperCase() : NS.kindOf(st);
    F.items.forEach(st => { const k = key(st); if (!map.has(k)) map.set(k, []); map.get(k).push(st); });
    return [...map].map(([name, items]) => ({ name, items }));
  }
  function dateBucket(t) {
    const d = (Date.now() - t) / 864e5;
    return d < 1 ? '今天' : d < 2 ? '昨天' : d < 7 ? '过去 7 天' : d < 30 ? '过去 30 天' : '更早';
  }

  /* ================= 图标 ================= */
  V.icons = function (F) {
    const c = F.content;
    if (!F.items.length) { V.empty(F, F.query ? '没有结果' : ''); return; }
    c.innerHTML = groups(F).map(g => (g.name != null ? '<div class="fd-ghead">' + esc(g.name) + '<span>' + g.items.length + ' 项</span></div>' : '') +
      '<div class="fd-grid">' + g.items.map(st => '<div class="fd-icon' + (F.sel.has(st.path) ? ' mx-sel' : '') + '" data-path="' + esc(st.path) + '"' + (st.isDir ? ' data-dir="1"' : '') + '>' +
        '<div class="fd-ic">' + thumb(F, st, 64) + '</div><div class="fd-nm">' + esc(F.display(st)) + '</div></div>').join('') + '</div>').join('');
    bindItems(F, '.fd-icon');
  };

  /* ================= 列表 ================= */
  V.list = function (F) {
    const c = F.content;
    F.expanded = F.expanded || new Set();
    const cols = [['name', '名称'], ['date', '修改日期'], ['size', '大小'], ['kind', '种类']];
    const row = (st, depth) => {
      const exp = F.expanded.has(st.path);
      let html = '<tr class="fd-row' + (F.sel.has(st.path) ? ' mx-sel' : '') + '" data-path="' + esc(st.path) + '"' + (st.isDir ? ' data-dir="1"' : '') + '>' +
        '<td class="fd-c-name"><span class="fd-indent" style="width:' + (depth * 16) + 'px"></span>' +
        (st.isDir && !/\.app$/.test(st.name) ? '<span class="fd-disc' + (exp ? ' mx-open' : '') + '" data-disc="1">' + NS.symSvg('chev-right-sm', 9) + '</span>' : '<span class="fd-disc"></span>') +
        (F.S.iconHtml ? F.S.iconHtml(st, 16) : F.S.icon(NS.fileIcon(st, st.path), 16)) + '<span class="fd-rn">' + esc(F.display(st)) + '</span></td>' +
        '<td>' + esc(NS.dateText(st.mtime)) + '</td><td class="fd-c-size">' + (st.isDir && !/\.app$/.test(st.name) ? '--' : esc(NS.sizeText(st, F.fs))) + '</td><td>' + esc(NS.kindOf(st)) + '</td></tr>';
      if (exp) { try { NS.hideAppEntries(F.fs.list(st.path, null, { hidden: !!F.S.settings.finderHidden })).forEach(s => { html += row(s, depth + 1); }); } catch (e) {} }
      return html;
    };
    const gs = groups(F);
    c.innerHTML = '<table class="mx-table fd-table"><colgroup><col style="width:46%"><col style="width:24%"><col style="width:10%"><col style="width:20%"></colgroup><thead><tr>' +
      cols.map(([k, n]) => '<th data-sort="' + k + '" class="' + (F.sort === k ? 'fd-sorted' : '') + '">' + n + (F.sort === k ? '<span class="fd-sortarr">' + NS.symSvg('chev-down', 9) + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
      gs.map(g => (g.name != null ? '<tr class="fd-grow"><td colspan="4">' + esc(g.name) + '</td></tr>' : '') + g.items.map(st => row(st, 0)).join('')).join('') +
      '</tbody></table>' + (F.items.length ? '' : '<div class="fd-empty-msg">' + (F.query ? '没有结果' : '') + '</div>');
    c.querySelectorAll('th[data-sort]').forEach(th => th.addEventListener('click', () => F.setSort(th.dataset.sort)));
    c.querySelectorAll('[data-disc]').forEach(d => d.addEventListener('pointerdown', e => {
      e.stopPropagation();
      const p = d.closest('[data-path]').dataset.path;
      F.expanded.has(p) ? F.expanded.delete(p) : F.expanded.add(p);
      V.list(F);
    }));
    F.items = F.items.concat([]); // 展开的子项也可选
    const all = [...c.querySelectorAll('[data-path]')].map(el => el.dataset.path);
    F.rowOrder = all;
    bindItems(F, '.fd-row');
  };

  /* ================= 分栏 ================= */
  V.columns = function (F) {
    const c = F.content, fs = F.fs;
    if (!F.colPath || F.colPath.indexOf(F.dir) !== 0) F.colPath = F.dir;
    const chain = [F.dir];
    if (F.colPath !== F.dir) { const rest = F.colPath.slice(F.dir.length).split('/').filter(Boolean); let p = F.dir; rest.forEach(x => { p = (p === '/' ? '' : p) + '/' + x; chain.push(p); }); }
    const hidden = !!F.S.settings.finderHidden;
    let html = '';
    chain.forEach((dirp, i) => {
      if (!fs.isDir(dirp)) return;
      let list = i === 0 ? F.items : NS.hideAppEntries(fs.list(dirp, null, { hidden }));
      const next = chain[i + 1];
      html += '<div class="fd-col">' + list.map(st => '<div class="fd-cell' + (st.path === next || F.sel.has(st.path) ? ' mx-sel' : '') + (st.path === next && !F.sel.has(st.path) ? ' fd-trail' : '') + '" data-path="' + esc(st.path) + '"' + (st.isDir ? ' data-dir="1"' : '') + '>' +
        (F.S.iconHtml ? F.S.iconHtml(st, 16) : F.S.icon(NS.fileIcon(st, st.path), 16)) + '<span class="fd-rn">' + esc(F.display(st)) + '</span>' + (st.isDir && !/\.app$/.test(st.name) ? '<span class="fd-cell-chev">' + NS.symSvg('chev-right-sm', 9) + '</span>' : '') + '</div>').join('') + '</div>';
    });
    const last = F.colPath !== F.dir ? fs.stat(F.colPath) : null;
    if (last && !last.isDir) html += '<div class="fd-col fd-col-prev">' + previewHtml(F, last) + '</div>';
    c.innerHTML = '<div class="fd-cols">' + html + '</div>';
    const cols = c.querySelector('.fd-cols'); cols.scrollLeft = cols.scrollWidth;
    F.onSel = null;
    c.querySelectorAll('.fd-cell').forEach(el => {
      el.addEventListener('pointerdown', e => {
        if (e.button === 2) return;
        const p = el.dataset.path;
        F.sel = new Set([p]); F.colPath = p; F.anchor = p;
        V.columns(F); F.status(); F.S.emit('menus');
        dragStart(F, e, el);
      });
      el.addEventListener('dblclick', () => F.open(el.dataset.path));
      el.addEventListener('contextmenu', e => F.ctxMenu(e, el.dataset.path));
    });
    c.oncontextmenu = e => { if (!e.target.closest('[data-path]')) F.ctxMenu(e, null); };
  };
  function previewHtml(F, st) {
    const big = /^image\//.test(st.mime) ? '<img src="' + imgUrl(F.fs, st) + '">' : F.S.icon(NS.fileIcon(st, st.path), 128);
    return '<div class="fd-prev"><div class="fd-prev-img">' + big + '</div><b>' + esc(st.name) + '</b><span>' + esc(NS.kindOf(st)) + ' - ' + esc(NS.sizeText(st, F.fs)) + '</span>' +
      '<div class="fd-prev-h">信息</div><div class="fd-prev-kv"><span>创建时间</span><b>' + esc(NS.dateText(st.ctime)) + '</b><span>修改时间</span><b>' + esc(NS.dateText(st.mtime)) + '</b></div></div>';
  }

  /* ================= 画廊 ================= */
  V.gallery = function (F) {
    const c = F.content;
    if (!F.items.length) { V.empty(F, ''); return; }
    let cur = F.items.find(s => F.sel.has(s.path)) || F.items[0];
    if (!F.sel.size) F.sel = new Set([cur.path]);
    const bigOf = st => /^image\//.test(st.mime) ? '<img src="' + imgUrl(F.fs, st) + '">' : F.S.icon(NS.fileIcon(st, st.path), 220);
    c.innerHTML = '<div class="fd-gal"><div class="fd-gal-main"><div class="fd-gal-big">' + bigOf(cur) + '</div><div class="fd-gal-info"><b>' + esc(F.display(cur)) + '</b><span>' + esc(NS.kindOf(cur)) + ' - ' + esc(NS.sizeText(cur, F.fs)) + '</span></div></div>' +
      '<div class="fd-gal-strip">' + F.items.map(st => '<div class="fd-gal-th' + (st.path === cur.path ? ' mx-sel' : '') + '" data-path="' + esc(st.path) + '"' + (st.isDir ? ' data-dir="1"' : '') + '>' + thumb(F, st, 44) + '</div>').join('') + '</div></div>';
    c.querySelectorAll('.fd-gal-th').forEach(el => {
      el.addEventListener('pointerdown', () => { F.sel = new Set([el.dataset.path]); F.anchor = el.dataset.path; V.gallery(F); F.status(); });
      el.addEventListener('dblclick', () => F.open(el.dataset.path));
      el.addEventListener('contextmenu', e => F.ctxMenu(e, el.dataset.path));
    });
    const s = c.querySelector('.fd-gal-th.mx-sel'); if (s) s.scrollIntoView({ inline: 'center', block: 'nearest' });
  };

  /* ================= 隔空投送 / 空 ================= */
  V.airdrop = function (F) {
    const st = F.S.settings.airdrop;
    F.content.className = 'fd-content fd-airdrop';
    F.content.innerHTML = '<div class="fd-ad"><div class="fd-ad-radar"><i></i><i></i><i></i><span>' + F.NS.iconSvg('airdrop', { size: 96 }) + '</span></div>' +
      '<p>隔空投送让你可以立即与附近的人共享。</p><div class="fd-ad-who">让我被发现：<span class="fd-ad-sel">' + ({ off: '没有人', contacts: '仅限联系人', everyone: '所有人（10 分钟）' }[st] || '仅限联系人') + ' ' + NS.symSvg('chev-down', 9) + '</span></div></div>';
    F.content.querySelector('.fd-ad-sel').addEventListener('click', e => F.api.menu([['off', '没有人'], ['contacts', '仅限联系人'], ['everyone', '所有人（10 分钟）']].map(([v, n]) => ({ label: n, checked: st === v, action: () => { F.S.set('airdrop', v); V.airdrop(F); } })), { anchor: e.currentTarget, side: 'bottom', align: 'start' }));
  };
  V.empty = function (F, msg) {
    F.content.innerHTML = '<div class="fd-empty-msg">' + esc(msg || '') + '</div>';
    bindItems(F, '.__none');
  };

  /* ================= 交互：选择 / 双击 / 右键 / 框选 / 拖放 ================= */
  function bindItems(F, sel) {
    const c = F.content;
    F.onSel = null;
    c.onpointerdown = e => {
      if (e.button === 2) return;
      if (e.target.closest('.fd-rename,[data-disc],th')) return;
      const it = e.target.closest('[data-path]');
      c.focus({ preventScroll: true });
      if (!it) { if (!e.metaKey && !e.shiftKey) { F.sel.clear(); F.paintSel(); } lasso(F, e, sel); return; }
      const p = it.dataset.path, wasOnly = F.sel.size === 1 && F.sel.has(p);
      F.click(e, p);
      if (wasOnly && e.target.closest('.fd-nm,.fd-rn') && !e.metaKey && !e.shiftKey) { clearTimeout(F._rt); F._rt = setTimeout(() => V.rename(F, p), 750); }
      dragStart(F, e, it);
    };
    c.ondblclick = e => { clearTimeout(F._rt); const it = e.target.closest('[data-path]'); if (it && !e.target.closest('[data-disc]')) F.open(it.dataset.path); };
    c.oncontextmenu = e => { const it = e.target.closest('[data-path]'); F.ctxMenu(e, it ? it.dataset.path : null); };
  }
  function lasso(F, e, sel) {
    const c = F.content, r0 = c.getBoundingClientRect(), s = F.S.ctx.screen.scale || 1;
    const pt = ev => ({ x: (ev.clientX - r0.left) / s + c.scrollLeft, y: (ev.clientY - r0.top) / s + c.scrollTop });
    const a = pt(e); let box = null; const base = new Set(F.sel);
    const els = [...c.querySelectorAll(sel)].map(el => ({ el, p: el.dataset.path, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    // 表格行的 offsetLeft/Top 相对于 table，修正
    els.forEach(o => { const r = o.el.getBoundingClientRect(); o.x = (r.left - r0.left) / s + c.scrollLeft; o.y = (r.top - r0.top) / s + c.scrollTop; o.w = r.width / s; o.h = r.height / s; });
    const mv = ev => {
      const b = pt(ev);
      if (!box) { if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) < 4) return; box = h('<div class="fd-lasso"></div>'); c.appendChild(box); }
      const L = Math.min(a.x, b.x), T = Math.min(a.y, b.y), R = Math.max(a.x, b.x), B = Math.max(a.y, b.y);
      Object.assign(box.style, { left: L + 'px', top: T + 'px', width: (R - L) + 'px', height: (B - T) + 'px' });
      F.sel = new Set(base);
      els.forEach(o => { if (o.x < R && o.x + o.w > L && o.y < B && o.y + o.h > T) F.sel.add(o.p); });
      F.paintSel();
    };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (box) box.remove(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }
  function dragStart(F, e, it) {
    const S = F.S, x0 = e.clientX, y0 = e.clientY;
    let ghost = null, target = null;
    const paths = () => F.selPaths().length ? F.selPaths() : [it.dataset.path];
    const mark = t => { if (target && target.el) target.el.classList.remove('mx-drop'); target = t; if (target && target.el) target.el.classList.add('mx-drop'); };
    const mv = ev => {
      if (!ghost) {
        if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
        clearTimeout(F._rt);
        const ps = paths(), st = F.fs.stat(ps[0]);
        ghost = h('<div class="fd-ghost">' + S.icon(NS.fileIcon(st, st.path), 48) + (ps.length > 1 ? '<span class="fd-ghost-n">' + ps.length + '</span>' : '') + '</div>');
        S.el.pop.appendChild(ghost);
      }
      const sr = S.el.stage.getBoundingClientRect(), s = S.ctx.screen.scale || 1;
      ghost.style.left = ((ev.clientX - sr.left) / s - 24) + 'px'; ghost.style.top = ((ev.clientY - sr.top) / s - 24) + 'px';
      ghost.style.display = 'none';
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      ghost.style.display = '';
      if (!under) return mark(null);
      const ps = paths();
      const folder = under.closest('[data-path][data-dir]');
      if (folder && !ps.includes(folder.dataset.path) && !/\.app$/.test(folder.dataset.path)) return mark({ el: folder, dir: folder.dataset.path });
      const sbi = under.closest('.fd-sb [data-go]');
      if (sbi && sbi.dataset.go[0] === '/') return mark({ el: sbi, dir: sbi.dataset.go });
      if (under.closest('.mx-dk-item[data-k="trash"]')) return mark({ el: under.closest('.mx-dk-item'), trash: true });
      const other = under.closest('[data-finder-dir]');
      if (other && other.dataset.finderDir && other !== F.content && other !== F.main) return mark({ dir: other.dataset.finderDir });
      if (under.closest('.mx-desktop') || under.classList.contains('mx-wallpaper')) return mark({ dir: '/Users/user/Desktop' });
      mark(null);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      if (!ghost) return;
      ghost.remove();
      const t = target; mark(null);
      if (!t) return;
      const ps = paths();
      if (t.trash) S.files.trash(ps);
      else if (t.dir && t.dir !== F.dir) S.files.moveInto(ps, t.dir);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }

  /* ================= 重命名 ================= */
  V.rename = function (F, path) {
    const el = F.content.querySelector('[data-path="' + CSS.escape(path) + '"]');
    if (!el || F.dir === F.S.trashDir) return;
    const nm = el.querySelector('.fd-nm,.fd-rn'); if (!nm) return;
    const st = F.fs.stat(path); if (!st) return;
    const inp = h('<textarea class="fd-rename" rows="1" spellcheck="false"></textarea>');
    inp.value = st.name;
    nm.replaceWith(inp);
    inp.style.height = inp.scrollHeight + 'px';
    inp.focus();
    const dot = st.name.lastIndexOf('.');
    inp.setSelectionRange(0, dot > 0 && !st.isDir ? dot : st.name.length);
    let done = false;
    const fin = ok => {
      if (done) return; done = true;
      if (ok) { const np = F.S.files.rename(path, inp.value); F.refresh(); F.selectPaths([np]); } else F.refresh();
      F.content.focus({ preventScroll: true });
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fin(true); } else if (e.key === 'Escape') fin(false); });
    inp.addEventListener('pointerdown', e => e.stopPropagation());
    inp.addEventListener('blur', () => fin(true));
  };

  /* ================= 方向键 ================= */
  V.arrow = function (F, e) {
    const els = [...F.content.querySelectorAll('[data-path]')];
    if (!els.length) return;
    const cur = els.findIndex(el => el.dataset.path === F.anchor && F.sel.has(F.anchor));
    let i = cur;
    if (F.view === 'icons') {
      const rowLen = Math.max(1, els.filter(el => el.offsetTop === els[0].offsetTop).length);
      if (e.key === 'ArrowRight') i++; else if (e.key === 'ArrowLeft') i--; else if (e.key === 'ArrowDown') i += rowLen; else i -= rowLen;
    } else if (F.view === 'columns') {
      if (e.key === 'ArrowRight') { const p = F.anchor; if (p && F.fs.isDir(p)) { const l = F.fs.list(p); if (l[0]) { F.sel = new Set([l[0].path]); F.anchor = F.colPath = l[0].path; V.columns(F); } } return; }
      if (e.key === 'ArrowLeft') { const p = F.anchor; if (p && F.fs.dirname(p) !== F.dir && p !== F.dir) { const up = F.fs.dirname(p); F.sel = new Set([up]); F.anchor = F.colPath = up; V.columns(F); } return; }
      const col = F.content.querySelector('.fd-cell.mx-sel') ? F.content.querySelector('.fd-cell.mx-sel').parentNode : F.content.querySelector('.fd-col');
      const cells = [...col.querySelectorAll('.fd-cell')], j = cells.findIndex(el => el.dataset.path === F.anchor);
      const n = cells[clamp(j + (e.key === 'ArrowDown' ? 1 : -1), 0, cells.length - 1)];
      if (n) { F.sel = new Set([n.dataset.path]); F.anchor = F.colPath = n.dataset.path; V.columns(F); }
      return;
    } else { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') i++; else i--; }
    if (cur < 0) i = 0;
    i = clamp(i, 0, els.length - 1);
    const p = els[i].dataset.path;
    if (e.shiftKey) F.sel.add(p); else F.sel = new Set([p]);
    F.anchor = p;
    if (F.view === 'gallery') { V.gallery(F); F.status(); return; }
    F.paintSel();
    els[i].scrollIntoView({ block: 'nearest' });
  };
})();
