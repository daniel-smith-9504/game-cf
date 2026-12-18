/* ===========================================================
   macOS · ⌘Tab 应用切换器（PC 上 Ctrl+Tab / Meta+Tab；浏览器可能拦截，可用 ⌘` 循环窗口）
   按住 ⌘ 连按 Tab 前进、⇧Tab 后退、Q 退出所选应用、H 隐藏，松开 ⌘ 切换
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;

  NS.mod.switcher = function (S) {
    const ctx = S.ctx;
    const mru = ['finder'];
    S.on('active', id => { const i = mru.indexOf(id); if (i >= 0) mru.splice(i, 1); mru.unshift(id); });
    S.on('running', (id, on) => { if (!on) { const i = mru.indexOf(id); if (i >= 0) mru.splice(i, 1); } });
    let sw = null;

    function apps() {
      const list = mru.filter(id => id === 'finder' || S.running.has(id));
      S.running.forEach((r, id) => { if (!list.includes(id) && NS.apps[id] && !NS.apps[id].noDock) list.push(id); });
      return list.filter(id => NS.apps[id]);
    }
    function open(back) {
      const list = apps();
      sw = { list, i: list.length > 1 ? (back ? list.length - 1 : 1) : 0 };
      sw.el = h('<div class="mx-sw"><div class="mx-sw-row"></div><div class="mx-sw-name"></div></div>');
      S.el.pop.appendChild(sw.el);
      paint();
    }
    function paint() {
      const row = sw.el.querySelector('.mx-sw-row');
      row.innerHTML = sw.list.map((id, i) => '<div class="mx-sw-app' + (i === sw.i ? ' mx-sel' : '') + '" data-i="' + i + '">' + S.icon(NS.apps[id].icon, 96) + '</div>').join('');
      sw.el.querySelector('.mx-sw-name').textContent = NS.apps[sw.list[sw.i]].name;
      const sel = row.querySelector('.mx-sel');
      const nm = sw.el.querySelector('.mx-sw-name');
      nm.style.left = (sel.offsetLeft + sel.offsetWidth / 2) + 'px';
    }
    function close(commit) {
      if (!sw) return;
      const id = sw.list[sw.i];
      sw.el.remove(); sw = null;
      if (commit && id) {
        if (id === 'finder' && !S.appWindows('finder').length) { S.setActiveApp('finder'); return; }
        S.openApp(id);
      }
    }
    S.keyHandlers = S.keyHandlers || [];
    S.keyHandlers.push(e => {
      const cmd = e.metaKey || e.ctrlKey;
      if (cmd && e.key === 'Tab') {
        if (!sw) open(e.shiftKey);
        else { sw.i = (sw.i + (e.shiftKey ? -1 : 1) + sw.list.length) % sw.list.length; paint(); }
        return true;
      }
      if (sw && cmd && e.code === 'KeyQ') { const id = sw.list[sw.i]; if (id !== 'finder') { S.quitApp(id); sw.list.splice(sw.i, 1); sw.i = Math.min(sw.i, sw.list.length - 1); paint(); } return true; }
      if (sw && cmd && e.code === 'KeyH') { S.hideApp(sw.list[sw.i]); return true; }
      if (sw && e.key === 'Escape') { close(false); return true; }
      if (sw && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { sw.i = (sw.i + (e.key === 'ArrowLeft' ? -1 : 1) + sw.list.length) % sw.list.length; paint(); return true; }
      if (cmd && e.code === 'Backquote') { S.cycleWindows(); return true; }
      return false;
    });
    ctx.listen(document, 'keyup', e => { if (sw && (e.key === 'Meta' || e.key === 'Control' || e.key === 'OS')) close(true); });
    ctx.listen(window, 'blur', () => close(false));
    ctx.listen(document, 'pointerdown', e => {
      if (!sw) return;
      const a = e.target.closest('.mx-sw-app');
      if (a) { sw.i = +a.dataset.i; close(true); } else close(false);
    }, true);
  };
})();
