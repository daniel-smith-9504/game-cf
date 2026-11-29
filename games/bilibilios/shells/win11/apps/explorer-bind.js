/* Win11 · 文件资源管理器：列表交互 选择 / 打开 / 右键 / 排序 / 拖放 / 键盘   NS.expl.bind */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const X = NS.expl = NS.expl || {};
  X.bind = function (ex, body, drawStatus) {
    const box = ex.listEl, sys = ex.sys, fs = ex.fs;
    const itOf = e => { const r = e.target.closest('.ex-it'); return r ? ex.list.find(i => i.key === r.dataset.k) : null; };
    const paint = () => { box.querySelectorAll('.ex-it').forEach(r => r.classList.toggle('sel', ex.tab.sel.has(r.dataset.k))); drawStatus(); };
    let anchor = null;
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('input')) return;
      const it = itOf(e), t = ex.tab; box.focus();
      if (!it) { if (e.target.closest('.ex-hd')) return; if (!e.ctrlKey) { t.sel.clear(); paint(); } return band(e); }
      if (e.button === 2 && t.sel.has(it.key)) return;
      if (e.ctrlKey) { t.sel.has(it.key) ? t.sel.delete(it.key) : t.sel.add(it.key); anchor = it.key; }
      else if (e.shiftKey && anchor) { const a = ex.list.findIndex(i => i.key === anchor), b = ex.list.indexOf(it); t.sel = new Set(ex.list.slice(Math.min(a, b), Math.max(a, b) + 1).map(i => i.key)); }
      else { if (!t.sel.has(it.key) || e.button !== 0) t.sel = new Set([it.key]); anchor = it.key; }
      paint();
    });
    function band(e) {
      if (e.button !== 0) return;
      const r0 = box.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1, base = new Set(ex.tab.sel);
      const b = document.createElement('div'); b.className = 'dk-band'; box.appendChild(b);
      const x0 = (e.clientX - r0.left + box.scrollLeft) / sc, y0 = (e.clientY - r0.top + box.scrollTop) / sc;
      const mv = ev => {
        const x = (ev.clientX - r0.left + box.scrollLeft) / sc, y = (ev.clientY - r0.top + box.scrollTop) / sc, L = Math.min(x, x0), T = Math.min(y, y0), W = Math.abs(x - x0), H = Math.abs(y - y0);
        Object.assign(b.style, { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' });
        ex.tab.sel = new Set(base);
        box.querySelectorAll('.ex-it').forEach(r => { if (r.offsetLeft < L + W && r.offsetLeft + r.offsetWidth > L && r.offsetTop < T + H && r.offsetTop + r.offsetHeight > T) ex.tab.sel.add(r.dataset.k); });
        paint();
      };
      const up = () => { b.remove(); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    }
    box.addEventListener('click', e => {
      const hd = e.target.closest('[data-s]'); if (!hd) return; const t = ex.tab;
      if (t.sort === hd.dataset.s) t.dir = t.dir === 'desc' ? 'asc' : 'desc'; else { t.sort = hd.dataset.s === 'orig' || hd.dataset.s === 'total' ? 'name' : hd.dataset.s; t.dir = 'asc'; }
      ex.refresh(false);
    });
    box.addEventListener('dblclick', e => { const it = itOf(e); if (it) X.openItem(ex, it); });
    box.addEventListener('contextmenu', e => {
      e.preventDefault(); const it = itOf(e);
      if (it) { if (!ex.tab.sel.has(it.key)) { ex.tab.sel = new Set([it.key]); paint(); } X.itemMenu(ex, e, it); } else X.bgMenu(ex, e);
    });
    /* 拖放：移动到文件夹（Ctrl 复制） */
    box.addEventListener('dragstart', e => {
      const it = itOf(e); if (!it || !it.st) return e.preventDefault();
      if (!ex.tab.sel.has(it.key)) { ex.tab.sel = new Set([it.key]); paint(); }
      sys.dragPaths = X.selPaths(ex); e.dataTransfer.setData('text/plain', sys.dragPaths.join('\n')); e.dataTransfer.effectAllowed = 'copyMove';
    });
    const dropTo = (dir, e) => {
      const ps = sys.dragPaths || []; if (!ps.length || !fs.isDir(dir)) return;
      ps.forEach(p => {
        if (fs.dirname(p).toLowerCase() === dir.toLowerCase() && !e.ctrlKey) return;
        if (fs.isDir(p) && (dir.toLowerCase() + '\\').indexOf(p.toLowerCase() + '\\') === 0) return;
        const bn = fs.basename(p), dot = fs.isDir(p) ? -1 : bn.lastIndexOf('.');
        const dst = fs.norm(fs.exists(fs.norm(bn, dir)) ? fs.uniqueName(dir, dot > 0 ? bn.slice(0, dot) : bn, dot > 0 ? bn.slice(dot) : '') : bn, dir);
        try { e.ctrlKey ? fs.cp(p, dst, { recursive: true }) : fs.mv(p, dst); } catch (er) { /* 忽略 */ }
      });
      sys.dragPaths = null; ex.refresh(true);
    };
    box.addEventListener('dragover', e => { const it = itOf(e); if (it && it.isDir && it.st && !ex.tab.sel.has(it.key)) e.preventDefault(); else if (!it && !/^::/.test(ex.tab.path)) e.preventDefault(); });
    box.addEventListener('drop', e => { e.preventDefault(); const it = itOf(e); dropTo(it && it.isDir && it.st ? it.path : ex.tab.path, e); });
    const nav = body.querySelector('.ex-nav');
    nav.addEventListener('dragover', e => { const n = e.target.closest('.nv'); if (n && !/^::/.test(n.dataset.p)) e.preventDefault(); });
    nav.addEventListener('drop', e => { const n = e.target.closest('.nv'); if (n && !/^::/.test(n.dataset.p)) { e.preventDefault(); dropTo(n.dataset.p, e); } });
    box.addEventListener('keydown', e => {
      if (e.target.closest('input')) return;
      const k = e.key.toLowerCase(), t = ex.tab, real = X.selPaths(ex);
      if (e.ctrlKey && k === 'a') { t.sel = new Set(ex.list.map(i => i.key)); paint(); e.preventDefault(); }
      else if (e.ctrlKey && k === 'c') sys.fops.copy(real);
      else if (e.ctrlKey && k === 'x') { sys.fops.cut(real); ex.refresh(false); }
      else if (e.ctrlKey && k === 'v') ex.paste();
      else if (e.ctrlKey && k === 't') ex.newTab('::home');
      else if (e.ctrlKey && k === 'w') ex.closeTab(t);
      else if ((e.ctrlKey && k === 'l') || (e.altKey && k === 'd')) { e.preventDefault(); ex.listenAddr(); }
      else if (e.key === 'Delete') X.del(ex, e.shiftKey);
      else if (e.key === 'F2' && t.sel.size === 1) X.rename(ex, [...t.sel][0]);
      else if (e.key === 'F5') ex.refresh(true);
      else if (e.key === 'Enter' && e.altKey && real[0]) sys.fops.props(real[0], ex.api.win);
      else if (e.key === 'Enter') X.selItems(ex).forEach(i => X.openItem(ex, i));
      else if (e.key === 'Backspace' || (e.altKey && e.key === 'ArrowUp')) ex.up();
      else if (e.altKey && e.key === 'ArrowLeft' && t.hi > 0) { t.hi--; ex.go(t.hist[t.hi], { noHist: true }); }
      else if (e.altKey && e.key === 'ArrowRight' && t.hi < t.hist.length - 1) { t.hi++; ex.go(t.hist[t.hi], { noHist: true }); }
      else if (/^Arrow(Up|Down)$/.test(e.key) && ex.list.length) {
        const i = ex.list.findIndex(x => t.sel.has(x.key)), n = Math.max(0, Math.min(ex.list.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)));
        t.sel = new Set([ex.list[n].key]); anchor = ex.list[n].key; paint();
        const r = Array.from(box.querySelectorAll('.ex-it')).find(x => x.dataset.k === anchor); if (r) r.scrollIntoView({ block: 'nearest' }); e.preventDefault();
      } else return;
      e.stopPropagation();
    });
  };
})();
