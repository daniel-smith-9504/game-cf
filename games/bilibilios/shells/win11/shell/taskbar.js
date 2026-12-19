/* Win11 · 任务栏：居中图标、固定/运行中应用、托盘、时钟  sys.taskbar */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc, pad } = OSSim.u;

  NS.mkTaskbar = function (sys) {
    const { ctx, wm, ui, store } = sys;
    const el = sys.taskbarEl;
    const P = () => sys.prefs();
    let pinned = store.get('pinned', ['explorer', 'edge', 'store']);
    let hoverT = null, preview = null, previewFor = null;
    const defOf = id => NS.apps[id] || (/^sa-/.test(id) ? NS.storeDef(sys, id.slice(3)) : null);

    function wins(id) { return wm.list().filter(w => w.app === id && !w.opts.noTask && !w.owner); }
    function order() {
      const run = [];
      wm.list().forEach(w => { if (!w.opts.noTask && !w.owner && w.app && pinned.indexOf(w.app) < 0 && run.indexOf(w.app) < 0 && defOf(w.app)) run.push(w.app); });
      return pinned.filter(id => defOf(id)).concat(run);
    }
    function timeStr(d) {
      const p = P();
      if (p.clock24) return pad(d.getHours()) + ':' + pad(d.getMinutes()) + (p.tbSecs ? ':' + pad(d.getSeconds()) : '');
      const hh = d.getHours();
      return (hh < 12 ? '上午 ' : '下午 ') + (hh % 12 || 12) + ':' + pad(d.getMinutes()) + (p.tbSecs ? ':' + pad(d.getSeconds()) : '');
    }
    const dateStr = d => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    function volIcon() { const p = P(); if (p.muted || p.volume === 0) return 'mute'; return p.volume < 34 ? 'vol-1' : p.volume < 67 ? 'vol-2' : 'vol-3'; }

    function render() {
      const p = P(), left = p.taskAlign === 'left';
      el.classList.toggle('left', left);
      const btn = (id, ic, tip, extra) => '<button class="tb-btn' + (extra || '') + '" data-k="' + id + '" data-tip="' + tip + '" data-tip-side="top">' + ic + '</button>';
      let c = btn('start', NS.icon('winlogo', 24), '开始');
      if (p.tbSearch === 'box') c += '<button class="tb-search" data-k="search">' + NS.gl('search', 16) + '搜索</button>';
      else if (p.tbSearch === 'icon') c += btn('search', NS.gl('search', 20), '搜索');
      if (p.tbTaskview) c += btn('taskview', NS.gl('taskview', 20), '任务视图');
      order().forEach(id => {
        const d = defOf(id), ws = wins(id), act = ws.some(w => w === wm.active() && w.state !== 'min');
        c += '<button class="tb-btn app' + (ws.length ? ' open' : '') + (act ? ' act' : '') + '" data-k="app:' + id + '" data-tip="' + esc(d.name) + '" data-tip-side="top">' + NS.defIcon(d, 24) + '</button>';
      });
      const l = p.tbWidgets ? '<button class="tb-wg" data-k="widgets">' + NS.icon('weather', 26) + '<div><b>' + (p.unitF ? '72°F' : '22°C') + '</b><span>多云</span></div></button>' : '';
      const d = new Date(), nc = sys.notifCount ? sys.notifCount() : 0;
      const r = '<div class="tb-tray"><button class="tb-btn" data-k="overflow" data-tip="显示隐藏的图标" data-tip-side="top">' + NS.gl('chev-u', 14) + '</button>' +
        '<button class="tb-btn" data-k="ime" data-tip="输入法" style="width:30px;font-size:13px">' + (p.ime === 'zh' ? '中' : '英') + '</button></div>' +
        '<button class="tb-sys' + '" data-k="quick"><span class="ic">' + NS.gl(p.airplane ? 'airplane' : (p.wifi ? 'wifi' : 'wifi-x'), 16) + NS.gl(volIcon(), 16) + NS.gl(p.saver ? 'battery-saver' : 'battery', 16) + '</span></button>' +
        '<button class="tb-sys clock" data-k="calendar"><span class="t">' + timeStr(d) + '</span><span class="d">' + dateStr(d) + '</span></button>' +
        '<button class="tb-btn" data-k="notif" data-tip="通知中心" data-tip-side="top" style="width:32px">' + NS.gl(p.dnd ? 'bell-off' : 'bell', 18) + (nc && p.tbBadges ? '<span class="tb-badge">' + nc + '</span>' : '') + '</button>' +
        '<div class="tb-corner" data-k="desktop" data-tip="显示桌面" data-tip-side="top"></div>';
      el.innerHTML = '<div class="tb-l">' + l + '</div><div class="tb-c">' + c + '</div><div class="tb-r">' + r + '</div>';
      markOn();
    }
    function markOn() {
      const cur = sys.flyouts && sys.flyouts.current && sys.flyouts.current();
      el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === cur || (b.dataset.k === 'start' && sys.start && sys.start.isOpen())));
    }
    function tickClock() {
      const d = new Date(), t = el.querySelector('.tb-sys.clock .t'); if (!t) return;
      t.textContent = timeStr(d); el.querySelector('.tb-sys.clock .d').textContent = dateStr(d);
    }
    const rerender = OSSim.u.debounce(render, 10);

    function clickApp(id) {
      hidePreview(); ui.hideTip();
      const ws = wins(id);
      if (!ws.length) return sys.launch(id, {});
      if (ws.length === 1) { const w = ws[0]; if (w.state === 'min') w.restore(); else if (wm.active() === w) w.minimize(); else w.focus(); return; }
      showPreview(id, el.querySelector('[data-k="app:' + id + '"]'), true);
    }
    function showPreview(id, btn, sticky) {
      hidePreview();
      const ws = wins(id); if (!ws.length || !btn) return;
      previewFor = id;
      preview = sys.sysScope(h('<div class="tb-prev w11-acrylic">' + ws.map(w => '<div class="pv" data-w="' + w.id + '"><div class="pvh"><span class="pi">' + (w.icon || '') + '</span><span class="pt">' + esc(w.title) + '</span><button class="pvx" data-tip="关闭">' + NS.gl('close', 12) + '</button></div><div class="pvb">' + NS.defIcon(defOf(id), 40) + '</div></div>').join('') + '</div>'));
      sys.overlay.appendChild(preview);
      const r = ui.rectOf(btn), W = sys.root.clientWidth;
      preview.style.left = Math.max(6, Math.min(W - preview.offsetWidth - 6, r.x + r.w / 2 - preview.offsetWidth / 2)) + 'px';
      preview.style.bottom = (sys.barH() + 6) + 'px';
      preview.onpointerleave = () => { if (!sticky) hidePreview(); };
      preview.onclick = e => {
        const pv = e.target.closest('.pv'); if (!pv) return;
        const w = wm.byId(+pv.dataset.w) || wm.list().find(x => String(x.id) === pv.dataset.w); if (!w) return;
        if (e.target.closest('.pvx')) { w.close(); setTimeout(() => wins(id).length ? showPreview(id, btn, sticky) : hidePreview(), 250); } else { hidePreview(); if (w.state === 'min') w.restore(); w.focus(); }
      };
      if (sticky) { const off = e => { if (preview && !preview.contains(e.target)) { hidePreview(); document.removeEventListener('pointerdown', off, true); } }; setTimeout(() => document.addEventListener('pointerdown', off, true), 0); }
    }
    function hidePreview() { clearTimeout(hoverT); if (preview) { preview.remove(); preview = null; previewFor = null; } }

    function appMenu(e, id) {
      const d = defOf(id), ws = wins(id), pin = pinned.indexOf(id) >= 0;
      ui.menu([
        { label: d.name, icon: NS.defIcon(d, 16), action: () => sys.launch(id, { newWin: true }) }, '-',
        { label: pin ? '从任务栏取消固定' : '固定到任务栏', icon: pin ? 'unpin' : 'pin', action: () => (pin ? api.unpin(id) : api.pin(id)) },
        ws.length ? { label: ws.length > 1 ? '关闭所有窗口' : '关闭窗口', icon: 'close', action: () => ws.forEach(w => w.close()) } : null].filter(Boolean),
        { anchor: e.currentTarget, side: 'top', align: 'start' });
    }
    ctx.listen(el, 'click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'start') { sys.flyouts.closeAll(); return sys.start.toggle(); }
      if (k === 'desktop') { sys.start.close(); sys.flyouts.closeAll(); wm.toggleDesktop(); return; }
      if (k.slice(0, 4) === 'app:') { sys.start.close(); sys.flyouts.closeAll(); return clickApp(k.slice(4)); }
      if (k === 'ime') return sys.setPref({ ime: P().ime === 'zh' ? 'en' : 'zh' });
      sys.start.close(); sys.flyouts.toggle(k, b);
    });
    ctx.listen(el, 'contextmenu', e => {
      e.preventDefault(); const b = e.target.closest('[data-k]'), k = b && b.dataset.k;
      if (k && k.slice(0, 4) === 'app:') return appMenu({ currentTarget: b }, k.slice(4));
      ui.menu([{ label: '任务管理器', icon: 'task', action: () => sys.launch('taskmgr', {}) },
        { label: '任务栏设置', icon: 'settings', action: () => sys.launch('settings', { page: 'taskbar' }) },
        { label: '显示桌面', icon: 'desktop', action: () => wm.toggleDesktop() }], ui.local(e.clientX, e.clientY), { avoidBar: false });
    });
    ctx.listen(el, 'pointerover', e => {
      const b = e.target.closest('.tb-btn.app.open'); if (!b) { if (!e.target.closest('.tb-prev')) { clearTimeout(hoverT); } return; }
      const id = b.dataset.k.slice(4); if (id === previewFor) return;
      clearTimeout(hoverT); hoverT = setTimeout(() => { ui.hideTip(); showPreview(id, b, false); }, 450);
    });
    ctx.listen(el, 'pointerleave', () => { clearTimeout(hoverT); setTimeout(() => { if (preview && !preview.matches(':hover') && !preview.dataset.keep) hidePreview(); }, 160); });
    ['open', 'close', 'focus', 'state', 'title', 'icon'].forEach(t => wm.on(t, rerender));
    sys.on('prefs', rerender); sys.on('notif', rerender);
    sys.on('prefs-live', ch => { if (ch.indexOf('volume') >= 0 || ch.indexOf('muted') >= 0) { const s = el.querySelector('.tb-sys:not(.clock) .ic'); if (s) s.innerHTML = NS.gl(P().airplane ? 'airplane' : (P().wifi ? 'wifi' : 'wifi-x'), 16) + NS.gl(volIcon(), 16) + NS.gl(P().saver ? 'battery-saver' : 'battery', 16); } });   // 拖音量时只换托盘图标 sys.on('login', render); sys.on('pinned', rerender);
    ctx.interval(tickClock, 1000);

    const api = {
      el, render, rectFor: win => { const b = el.querySelector('[data-k="app:' + win.app + '"]'); return b ? b.getBoundingClientRect() : null; },
      pin(id) { if (pinned.indexOf(id) < 0) { pinned.push(id); store.set('pinned', pinned); render(); } },
      unpin(id) { pinned = pinned.filter(x => x !== id); store.set('pinned', pinned); render(); },
      isPinned: id => pinned.indexOf(id) >= 0, markOn, hidePreview, btn: k => el.querySelector('[data-k="' + k + '"]')
    };
    render();
    return api;
  };
})();
