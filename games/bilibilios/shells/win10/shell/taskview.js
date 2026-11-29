/* ===========================================================
   Win10 · 任务视图 + 虚拟桌面（新建/切换/删除）+ Alt+Tab
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  NS.mkTaskview = function (sys) {
    const wm = sys.wm;
    const el = h('<div class="w10-tv"></div>'); sys.overlay.appendChild(el);
    let open = false, desks = 1;
    const apply = () => wm.list().forEach(w => w.el.classList.toggle('w10-offdesk', w.data.desk !== sys.curDesk));
    wm.on('open', apply);
    function switchTo(n) {
      if (n < 0 || n >= desks) return;
      sys.curDesk = n; apply(); sys.emit('desk', n);
      const top = wm.list().filter(w => w.data.desk === n && w.state !== 'min').sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0];
      if (top) top.focus(); else wm.blurAll && wm.blurAll();
      if (open) render();
    }
    function render() {
      const ws = wm.list().filter(w => w.app && w.app[0] !== '_' && !w.opts.noTask && w.data.desk === sys.curDesk);
      let s = '<div class="tv-desks">';
      for (let i = 0; i < desks; i++) s += '<div class="tv-d' + (i === sys.curDesk ? ' cur' : '') + '" data-d="' + i + '"><div class="tv-dp"></div><span>桌面 ' + (i + 1) + '</span>' + (desks > 1 ? '<i class="tv-dx" data-dx="' + i + '">' + NS.g('close', 10) + '</i>' : '') + '</div>';
      s += '<div class="tv-new" data-new><span>+</span><small>新建桌面</small></div></div><div class="tv-wins">' + (ws.length ? '' : '<div class="tv-none">此桌面上没有打开的窗口</div>') + '</div>';
      el.innerHTML = s;
      const box = el.querySelector('.tv-wins');
      ws.forEach(w => {
        const t = h('<div class="tv-w"><div class="tv-wh">' + NS.icon((sys.appDef(w.app) || {}).icon || 'file', 16) + '<span>' + esc(w.title) + '</span><i class="tv-x">' + NS.g('close', 12) + '</i></div><div class="tv-wp"></div></div>');
        t.querySelector('.tv-wp').appendChild(NS.thumbClone(w, 300, 190));
        t.addEventListener('click', e => { if (e.target.closest('.tv-x')) { w.close(); setTimeout(() => open && render(), 300); return; } close(); if (w.state === 'min') w.restore(); w.focus(); });
        box.appendChild(t);
      });
      const dp = el.querySelectorAll('.tv-dp'); dp.forEach(p => p.style.backgroundImage = sys.wallEl.style.backgroundImage);
    }
    function openTv() { open = true; sys.ui.closeMenus(); sys.start.close(); sys.action && sys.action.close(); sys.flyouts && sys.flyouts.close(); render(); el.classList.add('on'); }
    function close() { open = false; el.classList.remove('on'); el.innerHTML = ''; }
    el.addEventListener('click', e => {
      const d = e.target.closest('[data-d]'), dx = e.target.closest('[data-dx]');
      if (dx) { const k = +dx.dataset.dx; wm.list().forEach(w => { if (w.data.desk === k) w.data.desk = Math.max(0, k - 1); else if (w.data.desk > k) w.data.desk--; }); desks--; if (sys.curDesk >= desks || sys.curDesk >= k) sys.curDesk = Math.max(0, Math.min(desks - 1, sys.curDesk > k ? sys.curDesk - 1 : k - 1)); apply(); sys.emit('desk'); render(); }
      else if (e.target.closest('[data-new]')) { desks++; switchTo(desks - 1); }
      else if (d) switchTo(+d.dataset.d);
      else if (e.target === el || e.target.classList.contains('tv-wins')) close();
    });
    sys.ctx.listen(document, 'keydown', e => {
      if (sys.session && sys.session.state !== 'desktop') return;
      if (e.key === 'Escape' && open) { close(); return; }
      if (e.metaKey && e.key === 'Tab') { e.preventDefault(); open ? close() : openTv(); }
      else if (e.metaKey && e.ctrlKey && e.key === 'd') { e.preventDefault(); desks++; switchTo(desks - 1); }
      else if (e.metaKey && e.ctrlKey && e.key === 'ArrowLeft') { e.preventDefault(); switchTo(sys.curDesk - 1); }
      else if (e.metaKey && e.ctrlKey && e.key === 'ArrowRight') { e.preventDefault(); switchTo(sys.curDesk + 1); }
      else if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        const ws = wm.list().filter(w => w.app && w.app[0] !== '_' && !w.opts.noTask && w.data.desk === sys.curDesk); if (ws.length < 2) return;
        const i = ws.indexOf(wm.active()); const nx = ws[(i + 1) % ws.length]; if (nx.state === 'min') nx.restore(); nx.focus();
      }
    });
    return { toggle: () => open ? close() : openTv(), close, switchTo, count: () => desks };
  };
})();
