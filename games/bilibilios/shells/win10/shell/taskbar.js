/* ===========================================================
   Win10 · 任务栏：开始 / 搜索框 / 任务视图 / 固定与运行中的应用 / 悬停缩略图 / 跳转列表 / 托盘 / 显示桌面
   托盘弹出框在 flyouts.js（sys.flyouts.open(name, anchor)）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  /* 窗口缩略图：克隆 DOM（iframe 换成占位，canvas 转图片）后缩放 */
  NS.thumbClone = function (win, maxW, maxH) {
    const r = win.rect, s = Math.min(maxW / r.w, maxH / r.h, 1);
    const box = h('<div class="w10-thumb" style="width:' + Math.round(r.w * s) + 'px;height:' + Math.round(r.h * s) + 'px"></div>');
    const c = win.el.cloneNode(true);
    c.classList.remove('wm-min', 'wm-minimizing', 'wm-anim', 'w10-offdesk', 'wm-opening', 'wm-closing', 'w10-peeked');
    c.querySelectorAll('.wm-rs').forEach(x => x.remove());
    c.querySelectorAll('iframe').forEach(f => f.replaceWith(h('<div class="w10-thumb-vm"></div>')));
    const oc = win.el.querySelectorAll('canvas'), cc = c.querySelectorAll('canvas');
    oc.forEach((cv, i) => { try { const im = document.createElement('img'); im.src = cv.toDataURL(); im.style.cssText = cv.style.cssText; im.className = cv.className; cc[i].replaceWith(im); } catch (e) {} });
    Object.assign(c.style, { left: '0px', top: '0px', width: r.w + 'px', height: r.h + 'px', transform: 'scale(' + s + ')', transformOrigin: '0 0', position: 'absolute', zIndex: 0, opacity: 1, pointerEvents: 'none' });
    box.appendChild(c);
    return box;
  };

  NS.mkTaskbar = function (sys) {
    const bar = sys.taskbarEl, wm = sys.wm, store = sys.store, ui = sys.ui;
    let pins = store.get('pins', ['explorer', 'edge', 'store']);
    bar.innerHTML = '<button class="tb-start" data-tip="开始">' + NS.logo(16) + '</button>' +
      '<div class="tb-search"><span class="tbs-i">' + NS.g('search', 15) + '</span><span class="tbs-t">在这里输入你要搜索的内容</span></div>' +
      '<button class="tb-sicon" data-tip="搜索">' + NS.g('search', 16) + '</button>' +
      '<button class="tb-tv" data-tip="任务视图">' + NS.g('taskview', 18) + '</button>' +
      '<div class="tb-apps"></div><div class="tb-tray"></div><div class="tb-peek" data-tip="显示桌面"></div>';
    const appsEl = bar.querySelector('.tb-apps'), tray = bar.querySelector('.tb-tray');

    /* ---------- 应用按钮 ---------- */
    const visWins = () => wm.list().filter(w => w.app && w.app[0] !== '_' && !w.opts.noTask && (sys.cfg().tbAllDesks || w.data.desk === sys.curDesk));
    function groups() {
      const ws = visWins(), out = [], combine = sys.cfg().tbCombine !== 'never';
      pins.forEach(id => { if (sys.appDef(id)) out.push({ id, wins: [], pinned: true }); });
      ws.forEach(w => {
        let g = combine ? out.find(x => x.id === w.app) : out.find(x => x.id === w.app && !x.wins.length && x.pinned);
        if (!g) { g = { id: w.app, wins: [], pinned: false }; out.push(g); }
        g.wins.push(w);
      });
      return out;
    }
    function render() {
      const act = wm.active(), c = sys.cfg(), label = c.tbCombine !== 'always';
      appsEl.innerHTML = groups().map((g, i) => {
        const def = sys.appDef(g.id) || {}, on = g.wins.indexOf(act) >= 0;
        const title = g.wins.length ? g.wins[0].title : def.name;
        return '<button class="tb-app' + (g.wins.length ? ' run' : '') + (g.wins.length > 1 ? ' multi' : '') + (on ? ' act' : '') + (label && g.wins.length ? ' lbl' : '') + '" data-i="' + i + '" data-app="' + esc(g.id) + '"' + (g.wins.length ? '' : ' data-tip="' + esc(def.name || g.id) + '"') + '>' +
          '<span class="ic">' + NS.icon(def.icon || 'file', c.tbSmall ? 16 : 24) + '</span>' + (label && g.wins.length ? '<span class="lb">' + esc(title) + '</span>' : '') + '</button>';
      }).join('');
      appsEl._groups = groups();
    }
    const rerender = OSSim.u.debounce(render, 16);
    ['open', 'close', 'focus', 'state', 'title'].forEach(t => wm.on(t, rerender));
    sys.on('settings', p => { if ('tbCombine' in p || 'tbAllDesks' in p || 'tbSmall' in p) render(); layoutBar(); });
    sys.on('desk', render);

    function groupOf(btn) { return appsEl._groups[+btn.getAttribute('data-i')]; }
    appsEl.addEventListener('click', e => {
      const b = e.target.closest('.tb-app'); if (!b) return;
      hideThumbs();
      const g = groupOf(b);
      if (!g.wins.length) { sys.launch(g.id, {}); return; }
      if (g.wins.length === 1) {
        const w = g.wins[0];
        if (w.data.desk !== sys.curDesk && sys.taskview) sys.taskview.switchTo(w.data.desk);
        if (w.state === 'min') w.restore(); else if (wm.active() === w) w.minimize(); else w.focus();
        return;
      }
      showThumbs(b, g, true);
    });
    appsEl.addEventListener('auxclick', e => { if (e.button === 1) { const b = e.target.closest('.tb-app'); if (b) sys.launch(groupOf(b).id, {}); } });
    appsEl.addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('.tb-app'); if (b) jump(b, groupOf(b)); });

    /* ---------- 悬停缩略图 ---------- */
    let thumbEl = null, hoverT = null, thumbFor = null;
    function hideThumbs() { clearTimeout(hoverT); if (thumbEl) { thumbEl.remove(); thumbEl = null; } thumbFor = null; peek(null); }
    function peek(win) {
      sys.layer.classList.toggle('w10-peeking', !!win);
      wm.list().forEach(w => w.el.classList.toggle('w10-peeked', w === win));
    }
    function showThumbs(btn, g, sticky) {
      hideThumbs();
      if (!g.wins.length) return;
      thumbFor = btn;
      const list = g.wins;
      const el = h('<div class="w10-thumbs' + (sys.shellDark() ? ' dark' : '') + '"></div>');
      list.forEach(w => {
        const t = h('<div class="th"><div class="th-h">' + NS.icon((sys.appDef(w.app) || {}).icon || 'file', 16) + '<span>' + esc(w.title) + '</span><i class="th-x" data-tip="关闭">' + NS.g('close', 10) + '</i></div><div class="th-p"></div></div>');
        t.querySelector('.th-p').appendChild(w.state === 'min' && false ? h('<div></div>') : NS.thumbClone(w, 200, 112));
        t.addEventListener('click', e => {
          if (e.target.closest('.th-x')) { w.close(); hideThumbs(); return; }
          hideThumbs(); if (w.data.desk !== sys.curDesk && sys.taskview) sys.taskview.switchTo(w.data.desk); if (w.state === 'min') w.restore(); else w.focus();
        });
        t.addEventListener('pointerenter', () => { if (sys.cfg().tbPeek) peek(w); });
        t.addEventListener('pointerleave', () => peek(null));
        el.appendChild(t);
      });
      sys.overlay.appendChild(el);
      const r = ui.rectOf(btn), W = sys.root.clientWidth;
      el.style.left = Math.max(0, Math.min(W - el.offsetWidth, r.x + r.w / 2 - el.offsetWidth / 2)) + 'px';
      el.style.top = (r.y - el.offsetHeight) + 'px';
      thumbEl = el;
      el.addEventListener('pointerleave', () => { if (!sticky) hoverT = setTimeout(hideThumbs, 300); });
      el.addEventListener('pointerenter', () => clearTimeout(hoverT));
      if (sticky) setTimeout(() => { const off = e => { if (!el.contains(e.target) && !btn.contains(e.target)) { hideThumbs(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
    }
    appsEl.addEventListener('pointerover', e => {
      const b = e.target.closest('.tb-app');
      if (!b || b === thumbFor) { if (b) clearTimeout(hoverT); return; }
      clearTimeout(hoverT);
      const g = groupOf(b);
      if (!g || !g.wins.length || ui.menuOpen()) { if (thumbEl) hoverT = setTimeout(hideThumbs, 200); return; }
      hoverT = setTimeout(() => showThumbs(b, g), thumbEl ? 60 : 450);
    });
    appsEl.addEventListener('pointerleave', () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (thumbEl && !thumbEl.matches(':hover')) hideThumbs(); }, 300); });

    /* ---------- 跳转列表 ---------- */
    function jump(btn, g) {
      hideThumbs();
      const def = sys.appDef(g.id) || {};
      const pinned = pins.indexOf(g.id) >= 0;
      const items = [];
      const recent = def.jump ? def.jump(sys) : [];
      if (recent.length) { items.push({ header: def.jumpTitle || '最近' }); recent.forEach(r => items.push(r)); items.push('-'); }
      items.push({ label: def.name, icon: NS.icon(def.icon, 16), action: () => sys.launch(g.id, {}) });
      items.push({ label: pinned ? '从任务栏取消固定' : '固定到任务栏', icon: pinned ? 'unpin' : 'pin', action: () => togglePin(g.id) });
      if (g.wins.length) items.push({ label: g.wins.length > 1 ? '关闭所有窗口' : '关闭窗口', icon: 'close', action: () => g.wins.slice().forEach(w => w.close()) });
      ui.menu(items, { anchor: btn, side: 'top' }, { cls: 'w10-jump', dark: sys.shellDark() });
    }
    function togglePin(id) {
      const i = pins.indexOf(id);
      if (i >= 0) pins.splice(i, 1); else pins.push(id);
      store.set('pins', pins); render(); sys.emit('pins', pins);
    }

    /* ---------- 开始 / 搜索 / 任务视图 ---------- */
    bar.querySelector('.tb-start').addEventListener('click', () => sys.start.toggle());
    bar.querySelector('.tb-start').addEventListener('contextmenu', e => { e.preventDefault(); sys.start.winx(bar.querySelector('.tb-start')); });
    const openSearch = () => { if (sys.search) sys.search.toggle(); else sys.start.toggle(); };
    bar.querySelector('.tb-search').addEventListener('click', openSearch);
    bar.querySelector('.tb-sicon').addEventListener('click', openSearch);
    bar.querySelector('.tb-tv').addEventListener('click', () => sys.taskview && sys.taskview.toggle());
    const peekEl = bar.querySelector('.tb-peek');
    let peekT = null;
    peekEl.addEventListener('click', () => { clearTimeout(peekT); sys.layer.classList.remove('w10-deskpeek'); wm.toggleDesktop(); });
    peekEl.addEventListener('pointerenter', () => { if (sys.cfg().tbPeek) peekT = setTimeout(() => sys.layer.classList.add('w10-deskpeek'), 500); });
    peekEl.addEventListener('pointerleave', () => { clearTimeout(peekT); sys.layer.classList.remove('w10-deskpeek'); });
    peekEl.addEventListener('contextmenu', e => { e.preventDefault(); ui.menu([{ label: '显示桌面', action: () => wm.toggleDesktop() }, { label: '在桌面上速览', checked: sys.cfg().tbPeek, action: () => sys.set({ tbPeek: !sys.cfg().tbPeek }) }], { anchor: peekEl, side: 'top' }); });

    /* ---------- 任务栏右键 ---------- */
    function arrange(kind) {
      const ws = visWins().filter(w => w.state !== 'min'), b = sys.bounds();
      ws.forEach((w, i) => {
        if (w.state === 'max') w.unmaximize();
        if (kind === 'cascade') w.setRect({ x: b.x + 10 + i * 28, y: b.y + 10 + i * 28, w: Math.min(b.w * 0.6, w.rect.w), h: Math.min(b.h * 0.65, w.rect.h) });
        else if (kind === 'stack') { const hh = b.h / ws.length; w.setRect({ x: b.x, y: b.y + i * hh, w: b.w, h: hh }); }
        else { const ww = b.w / ws.length; w.setRect({ x: b.x + i * ww, y: b.y, w: ww, h: b.h }); }
        w.focus();
      });
    }
    bar.addEventListener('contextmenu', e => {
      if (e.target.closest('.tb-app,.tb-start,.tb-peek,.tb-tray')) return;
      e.preventDefault();
      const c = sys.cfg();
      ui.menu([
        { label: '搜索', sub: [{ label: '隐藏', radio: true, checked: c.tbSearch === 'hidden', action: () => sys.set({ tbSearch: 'hidden' }) }, { label: '显示搜索图标', radio: true, checked: c.tbSearch === 'icon', action: () => sys.set({ tbSearch: 'icon' }) }, { label: '显示搜索框', radio: true, checked: c.tbSearch === 'box', action: () => sys.set({ tbSearch: 'box' }) }] },
        { label: '显示"任务视图"按钮', checked: c.tbTaskview, action: () => sys.set({ tbTaskview: !c.tbTaskview }) },
        '-',
        { label: '层叠窗口(D)', action: () => arrange('cascade') }, { label: '堆叠显示窗口(E)', action: () => arrange('stack') }, { label: '并排显示窗口(I)', action: () => arrange('side') },
        { label: '显示桌面(S)', action: () => wm.toggleDesktop() },
        '-', { label: '任务管理器(K)', action: () => sys.launch('taskmgr', {}) },
        '-', { label: '任务栏设置', icon: 'gear', action: () => sys.launch('settings', { page: 'taskbar' }) }
      ], ui.local(e.clientX, e.clientY));
    });

    /* ---------- 托盘 ---------- */
    function renderTray() {
      const c = sys.cfg(), T = c.tray || {}, d = sys.now();
      const net = c.airplane ? 'airplane' : !c.wifi ? 'wifioff' : 'wifi';
      const vol = c.muted ? 'mute' : c.volume === 0 ? 'vol0' : c.volume < 34 ? 'vol1' : c.volume < 67 ? 'vol2' : 'vol3';
      const unread = sys.action ? sys.action.unread() : 0;
      tray.innerHTML = '<button class="tr-b tr-up" data-f="hidden" data-tip="显示隐藏的图标">' + NS.g('chevup', 14) + '</button>' +
        (T.power !== false ? '<button class="tr-b" data-f="battery" data-tip="剩余 87%">' + NS.g('batterycharge', 18) + '</button>' : '') +
        (T.network !== false ? '<button class="tr-b" data-f="network" data-tip="' + esc(c.airplane ? '飞行模式' : c.wifi ? c.wifiNet + '\nInternet 访问' : '未连接 - 连接可用') + '">' + NS.g(net, 16) + '</button>' : '') +
        (T.volume !== false ? '<button class="tr-b" data-f="volume" data-tip="扬声器: ' + (c.muted ? '已静音' : c.volume + '%') + '">' + NS.g(vol, 16) + '</button>' : '') +
        (T.ime !== false ? '<button class="tr-b tr-ime" data-f="ime" data-tip="' + (c.ime === 'zh' ? '中文模式' : '英语模式') + '\n单击或按 Shift 切换">' + (c.ime === 'zh' ? '中' : '英') + '</button>' : '') +
        (T.clock !== false ? '<button class="tr-b tr-clock" data-f="calendar" data-tip="' + OSSim.u.fmtDate(d, 'YYYY年M月D日 dddd') + '"><span>' + OSSim.u.fmtDate(d, c.shortTime) + '</span><span>' + OSSim.u.fmtDate(d, c.shortDate) + '</span></button>' : '') +
        (T.action !== false ? '<button class="tr-b tr-ac' + (unread ? ' new' : '') + '" data-f="action" data-tip="' + (unread ? unread + ' 条新通知' : '没有新通知') + '">' + NS.g(unread ? 'notelines' : 'note', 18) + (unread ? '<b>' + unread + '</b>' : '') + '</button>' : '');
    }
    tray.addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      const f = b.getAttribute('data-f');
      if (f === 'ime') { sys.set({ ime: sys.cfg().ime === 'zh' ? 'en' : 'zh' }); return; }
      if (f === 'action') { sys.action && sys.action.toggle(); return; }
      sys.flyouts && sys.flyouts.toggle(f, b);
    });
    tray.addEventListener('contextmenu', e => {
      e.preventDefault();
      const b = e.target.closest('[data-f]'), f = b && b.getAttribute('data-f');
      if (f === 'volume') ui.menu([{ label: '打开音量合成器(M)', action: () => sys.flyouts.toggle('volume', b) }, { label: '打开声音设置(E)', action: () => sys.launch('settings', { page: 'sound' }) }, { label: '声音(S)', action: () => sys.launch('control', { page: 'sound' }) }], { anchor: b, side: 'top' });
      else if (f === 'network') ui.menu([{ label: '打开"网络和 Internet"设置', action: () => sys.launch('settings', { page: 'netstatus' }) }], { anchor: b, side: 'top' });
      else if (f === 'calendar') ui.menu([{ label: '调整日期/时间(A)', action: () => sys.launch('settings', { page: 'datetime' }) }, { label: '自定义通知图标(C)', action: () => sys.launch('settings', { page: 'taskbar' }) }], { anchor: b, side: 'top' });
      else if (f === 'battery') ui.menu([{ label: '电源选项(O)', action: () => sys.launch('control', { page: 'power' }) }, { label: 'Windows 移动中心(B)', action: () => sys.flyouts.toggle('battery', b) }], { anchor: b, side: 'top' });
      else if (f === 'action') ui.menu([{ label: '打开操作中心', action: () => sys.action.toggle() }, { label: '专注助手', sub: [['off', '关'], ['priority', '仅优先通知'], ['alarms', '仅闹钟']].map(m => ({ label: m[1], radio: true, checked: sys.cfg().focus === m[0], action: () => sys.set({ focus: m[0] }) })) }], { anchor: b, side: 'top', align: 'end' });
      else if (f === 'ime') ui.menu([{ label: '中文', radio: true, checked: sys.cfg().ime === 'zh', action: () => sys.set({ ime: 'zh' }) }, { label: '英语', radio: true, checked: sys.cfg().ime === 'en', action: () => sys.set({ ime: 'en' }) }, '-', { label: '设置(S)', action: () => sys.launch('settings', { page: 'language' }) }], { anchor: b, side: 'top' });
    });
    sys.ctx.listen(document, 'keyup', e => { if (e.key === 'Shift' && !e.ctrlKey && !e.altKey && sys._shiftAlone && sys.session && sys.session.state === 'desktop') sys.set({ ime: sys.cfg().ime === 'zh' ? 'en' : 'zh' }); sys._shiftAlone = false; });
    sys.ctx.listen(document, 'keydown', e => { sys._shiftAlone = e.key === 'Shift' && !e.repeat ? true : false; });

    function layoutBar() {
      const c = sys.cfg();
      bar.classList.toggle('srch-box', c.tbSearch === 'box'); bar.classList.toggle('srch-icon', c.tbSearch === 'icon');
      bar.classList.toggle('no-tv', !c.tbTaskview); bar.classList.toggle('autohide', !!c.tbAutohide);
      bar.style.height = sys.tbH() + 'px';
      renderTray();
      sys.wm.relayout();
    }
    sys.on('theme', () => { render(); layoutBar(); });
    sys.on('notes', renderTray);
    let trayRaf = 0;
    sys.on('settings-live', p => { if (('volume' in p || 'muted' in p) && !trayRaf) trayRaf = requestAnimationFrame(() => { trayRaf = 0; renderTray(); }); });   // 拖音量时只重画托盘
    sys.ctx.interval(renderTray, 1000 * 15);
    sys.ctx.interval(() => { const d = sys.now(); if (d.getSeconds() < 2) renderTray(); }, 1000);
    layoutBar(); render();

    return {
      render, renderTray, pins: () => pins.slice(), togglePin, isPinned: id => pins.indexOf(id) >= 0, arrange,
      rectFor(win) {
        const b = Array.from(appsEl.querySelectorAll('.tb-app')).find(x => { const g = groupOf(x); return g && g.wins.indexOf(win) >= 0; }) || appsEl.querySelector('.tb-app[data-app="' + win.app + '"]');
        return b ? b.getBoundingClientRect() : null;
      }
    };
  };
})();
