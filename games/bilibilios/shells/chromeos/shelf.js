/* ===========================================================
   ChromeOS · shelf.js —— 文件架（任务栏）：启动器按钮、桌面按钮、固定/运行中的应用（运行指示点、右键菜单、拖动排序）、
   状态区（通知计数、投放/摄像头指示、日期胶囊、Wi-Fi/电池/时间），可放底部/左侧/右侧，可自动隐藏
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.shelf = { init(S) {
    const ctx = S.ctx;
    const el = q('.cr-shelf', S.root);
    el.innerHTML = '<div class="sh-left"><button class="sh-launch" title="启动器"><span class="ring"></span></button><button class="sh-desk" title="桌面与概览"></button></div>' +
      '<div class="sh-apps"></div>' +
      '<div class="sh-tray"><button class="sh-pill sh-cam" title="摄像头正在使用中">' + ic('videocam.f') + '</button><button class="sh-pill sh-cast" title="正在投放">' + ic('cast_connected') + '</button>' +
      '<button class="sh-pill sh-notif" title="通知"></button><button class="sh-pill sh-date" title="日历和通知"></button>' +
      '<button class="sh-pill sh-status" title="快速设置"><span class="st-ic"></span><span class="st-time"></span></button></div>';
    const apps = q('.sh-apps', el), launchBtn = q('.sh-launch', el);
    S.shelfEl = el;

    /* ---------- 电池（有 Battery API 就用真实电量） ---------- */
    S.battery = { level: 0.86, charging: false, real: false };
    if (navigator.getBattery) navigator.getBattery().then(b => {
      const upd = () => { S.battery = { level: b.level, charging: b.charging, real: true, time: b.dischargingTime }; paintTray(); S.emit('battery'); };
      upd(); b.addEventListener('levelchange', upd); b.addEventListener('chargingchange', upd);
      ctx.cleanup(() => { b.removeEventListener('levelchange', upd); b.removeEventListener('chargingchange', upd); });
    }).catch(() => {});
    S.batteryText = () => {
      const b = S.battery, pct = Math.round(b.level * 100);
      if (b.charging) return pct >= 100 ? '电池已充满' : pct + '% · 正在充电';
      const mins = b.real && isFinite(b.time) && b.time > 0 ? Math.round(b.time / 60) : Math.round(b.level * 9.5 * 60);
      return pct + '% · 剩余 ' + Math.floor(mins / 60) + ' 小时 ' + (mins % 60) + ' 分钟';
    };
    S.batteryIcon = () => {
      const b = S.battery; if (b.charging) return 'battery_android_frame_bolt';
      const l = b.level; return l > .9 ? 'battery_android_frame_full' : l > .6 ? 'battery_android_frame_5' : l > .3 ? 'battery_android_frame_3' : 'battery_android_frame_1';
    };
    S.wifiIcon = () => !S.set.wifi || S.set.airplane ? 'wifi_off' : S.set.wifiNet ? 'wifi' : 'signal_wifi_4_bar';
    S.timeText = (d, full) => { d = d || new Date(); return S.set.clock24 ? OSSim.u.fmtDate(d, full ? 'HH:mm:ss' : 'H:mm') : OSSim.u.fmtDate(d, 'Ah:mm'); };

    /* ---------- 应用图标 ---------- */
    let order = [];
    function computeOrder() {
      const pins = S.set.pins.filter(id => S.appDef(id));
      const running = [];
      S.wm.list().forEach(w => { if (pins.indexOf(w.app) < 0 && running.indexOf(w.app) < 0) running.push(w.app); });
      order = pins.concat(running);
      return pins.length;
    }
    function paintApps() {
      const nPins = computeOrder();
      const act = S.wm.active();
      apps.innerHTML = order.map((id, i) => {
        const wins = S.windowsOf(id), run = wins.length > 0, on = act && act.app === id;
        return '<button class="sh-app' + (run ? ' run' : '') + (on ? ' act' : '') + (i >= nPins ? ' unpinned' : '') + '" data-app="' + esc(id) + '" data-tip="' + esc(S.appName(id)) + '">' +
          '<img src="' + S.iconUrl(id) + '" alt="" draggable="false"><span class="dot"></span></button>';
      }).join('');
    }
    S.shelfIconEl = id => q('.sh-app[data-app="' + CSS.escape(id) + '"]', apps) || launchBtn;
    S.pin = (id, on) => { const p = S.set.pins.filter(x => x !== id); if (on) p.push(id); S.setKey('pins', p); paintApps(); };
    S.isPinned = id => S.set.pins.indexOf(id) >= 0;

    function activate(id) {
      const wins = S.windowsOf(id);
      if (!wins.length) { S.launch(id); return; }
      if (wins.length === 1) {
        const w = wins[0];
        if (w.data.desk !== S.curDesk) { S.switchDesk(S.desks.findIndex(d => d.id === w.data.desk)); if (w.state === 'min') w.restore(); w.focus(); return; }
        if (w.state === 'min') { w.restore(); return; }
        if (S.wm.active() === w) { w.minimize(); return; }
        w.focus(); return;
      }
      NS.ui.menu(wins.map(w => ({ label: w.title + (w.data.desk !== S.curDesk ? '（' + (S.desks.find(d => d.id === w.data.desk) || {}).name + '）' : ''), icon: 'web_asset', action: () => { if (w.data.desk !== S.curDesk) S.switchDesk(S.desks.findIndex(d => d.id === w.data.desk)); if (w.state === 'min') w.restore(); w.focus(); } })),
        { anchor: S.shelfIconEl(id), side: menuSide(), align: 'center', gap: 8 });
    }
    const menuSide = () => ({ bottom: 'top', left: 'right', right: 'left' })[S.set.shelfPos];
    function appMenu(id, anchor) {
      const def = S.appDef(id), wins = S.windowsOf(id);
      const items = [];
      if (!def.single || !wins.length) items.push({ label: wins.length && !def.single ? '新建窗口' : '打开', icon: 'open_in_new', action: () => S.launch(id, { fresh: true }) });
      items.push({ label: S.isPinned(id) ? '取消固定' : '固定', icon: 'keep', action: () => S.pin(id, !S.isPinned(id)) });
      if (wins.length) items.push({ label: wins.length > 1 ? '全部关闭' : '关闭', icon: 'close', action: () => wins.forEach(w => w.close()) });
      items.push({ sep: true });
      items.push({ label: '应用信息', icon: 'info', action: () => S.launch('settings', { page: 'apps', app: id }) });
      if (def.store) items.push({ label: '卸载', icon: 'delete', danger: true, action: () => S.uninstallApp(id) });
      NS.ui.menu(items, { anchor, side: menuSide(), align: 'center', gap: 8 });
    }
    function shelfMenu(pos) {
      NS.ui.menu([
        { label: '自动隐藏文件架', checked: !!S.set.shelfAuto, action: () => { S.setKey('shelfAuto', !S.set.shelfAuto); layoutShelf(); } },
        { label: '文件架位置', icon: 'dock_to_bottom', sub: [
          { label: '左侧', checked: S.set.shelfPos === 'left', action: () => setPos('left') },
          { label: '底部', checked: S.set.shelfPos === 'bottom', action: () => setPos('bottom') },
          { label: '右侧', checked: S.set.shelfPos === 'right', action: () => setPos('right') }] },
        { label: '显示桌面按钮', checked: !!S.set.deskBtn, action: () => { S.setKey('deskBtn', !S.set.deskBtn); paintDesk(); } },
        { sep: true },
        { label: '设置壁纸和样式', icon: 'palette', action: () => S.launch('personalization') }
      ], pos);
    }
    function setPos(p) { S.setKey('shelfPos', p); layoutShelf(); }
    S.uninstallApp = id => {
      const def = S.appDef(id); if (!def || !def.store) return;
      NS.ui.confirm('要卸载“' + def.name + '”吗？', '该应用及其数据都将从这台 Chromebook 中移除。', '卸载', { danger: true }).then(ok => {
        if (!ok) return; OSSim.storeApps.uninstall('chromeos', def.sid); S.toast('已卸载“' + def.name + '”');
      });
    };

    apps.addEventListener('click', e => { const b = e.target.closest('.sh-app'); if (b && !b._dragged) activate(b.getAttribute('data-app')); });
    apps.addEventListener('contextmenu', e => { const b = e.target.closest('.sh-app'); if (!b) return; e.preventDefault(); e.stopPropagation(); appMenu(b.getAttribute('data-app'), b); });
    el.addEventListener('contextmenu', e => { if (e.target.closest('.sh-app,.sh-tray')) return; e.preventDefault(); shelfMenu(NS.ui.point(e)); });
    S.desktop.addEventListener('contextmenu', e => { if (e.target === S.wallEl || e.target === q('.cr-wm', S.root)) { e.preventDefault(); shelfMenu(NS.ui.point(e)); } });
    launchBtn.addEventListener('click', () => S.toggleBubble('launcher'));
    q('.sh-desk', el).addEventListener('click', () => S.overviewToggle());
    q('.sh-status', el).addEventListener('click', () => S.toggleBubble('quick'));
    q('.sh-date', el).addEventListener('click', () => S.toggleBubble('calendar'));
    q('.sh-notif', el).addEventListener('click', () => S.toggleBubble('calendar'));
    q('.sh-cast', el).addEventListener('click', () => S.stopCast && S.stopCast());
    q('.sh-cam', el).addEventListener('click', () => { const w = S.windowsOf('camera')[0]; if (w) { if (w.state === 'min') w.restore(); w.focus(); } });

    /* 拖动排序固定的应用（拖出文件架 = 取消固定） */
    OSSim.u.drag(apps, {
      threshold: 6, filter: e => !!e.target.closest('.sh-app'),
      /* 跟手：图标随指针两个方向移动；其它图标按落点即时让位（用开始时记下的位置算，不受让位动画影响） */
      start: (e) => {
        const b = e.target.closest('.sh-app'), all = qa('.sh-app', apps), vert = S.set.shelfPos !== 'bottom', sc = (OSSim.screen && OSSim.screen.scale) || 1;
        const others = all.filter(x => x !== b), cs = others.map(x => { const r = x.getBoundingClientRect(); return vert ? r.top + r.height / 2 : r.left + r.width / 2; });
        const rb = b.getBoundingClientRect(), step = (all.length > 1 ? Math.abs((vert ? all[1].getBoundingClientRect().top - all[0].getBoundingClientRect().top : all[1].getBoundingClientRect().left - all[0].getBoundingClientRect().left)) : (vert ? rb.height : rb.width)) / sc;
        apps._drag = { b, id: b.getAttribute('data-app'), others, cs, oi: all.indexOf(b), step, vert, to: all.indexOf(b) };
        b.classList.add('dragging');
      },
      move: (e, p) => {
        const d = apps._drag; if (!d) return;
        const vert = d.vert;
        d.b.style.transform = 'translate(' + p.dx + 'px,' + p.dy + 'px) scale(1.1)';
        const out = vert ? Math.abs(p.dx) > 70 : p.dy < -70;
        d.b.classList.toggle('unpin', out && S.isPinned(d.id)); d.out = out;
        const c = vert ? e.clientY : e.clientX;
        d.to = out ? d.oi : d.cs.filter(x => x < c).length;
        d.others.forEach((x, j) => { const sh = d.oi <= j && j < d.to ? -d.step : d.to <= j && j < d.oi ? d.step : 0; const v = sh ? (vert ? 'translateY(' : 'translateX(') + sh + 'px)' : ''; if (x.style.transform !== v) x.style.transform = v; });
      },
      end: () => {
        const d = apps._drag; apps._drag = null; if (!d) return;
        d.others.forEach(x => { x.style.transform = ''; }); d.b.style.transform = '';
        d.b._dragged = true; setTimeout(() => { d.b._dragged = false; }, 50);
        if (d.out && S.isPinned(d.id)) { S.pin(d.id, false); return; }
        const list = order.filter(x => x !== d.id); list.splice(d.to, 0, d.id);
        const pins = list.filter(x => S.isPinned(x) || x === d.id);
        S.setKey('pins', pins); paintApps();
      }
    });

    /* ---------- 提示气泡 ---------- */
    const tip = h('<div class="cr-tip"></div>'); S.desktop.appendChild(tip);
    let tipT = null;
    el.addEventListener('pointerover', e => {
      const b = e.target.closest('[data-tip],[title]'); if (!b || !el.contains(b)) return;
      if (b.title) { b.setAttribute('data-tip', b.title); b.removeAttribute('title'); }
      clearTimeout(tipT);
      tipT = setTimeout(() => {
        tip.textContent = b.getAttribute('data-tip');
        const r = NS.ui.rel(b, S.desktop); tip.classList.add('on');
        const tw = tip.offsetWidth, th = tip.offsetHeight, p = S.set.shelfPos;
        if (p === 'bottom') { tip.style.left = Math.max(4, Math.min(S.ctx.screen.w - tw - 4, r.x + r.w / 2 - tw / 2)) + 'px'; tip.style.top = (r.y - th - 10) + 'px'; }
        else { tip.style.top = (r.y + r.h / 2 - th / 2) + 'px'; tip.style.left = (p === 'left' ? r.x + r.w + 10 : r.x - tw - 10) + 'px'; }
      }, 450);
    });
    el.addEventListener('pointerout', () => { clearTimeout(tipT); tip.classList.remove('on'); });
    el.addEventListener('pointerdown', () => { clearTimeout(tipT); tip.classList.remove('on'); });

    /* ---------- 状态区 ---------- */
    /* 只在内容真的变了才写 DOM：拖音量滑块时每次移动都会触发这里，原来每次都重建图标（文件架带毛玻璃，重绘贵） */
    const put = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'disp') e.style.display = v; else e.setAttribute(k, v); } };
    function paintTray() {
      const now = new Date();
      put(q('.st-time', el), 'text', S.set.shelfPos === 'bottom' ? S.timeText(now) : OSSim.u.fmtDate(now, S.set.clock24 ? 'HH\nmm' : 'h\nmm'));
      put(q('.st-ic', el), 'html', ic(S.wifiIcon()) + (S.set.muted || !S.set.volume ? ic('volume_off') : '') + ic(S.batteryIcon(), 'bat'));
      put(q('.sh-date', el), 'text', S.set.shelfPos === 'bottom' ? OSSim.u.fmtDate(now, 'M月D日') : OSSim.u.fmtDate(now, 'M/D'));
      const n = S.notifs.length, nb = q('.sh-notif', el);
      put(nb, 'html', S.set.dnd ? ic('notifications_off') : n ? '<span class="cnt">' + (n > 9 ? '9+' : n) + '</span>' : '');
      put(nb, 'disp', S.set.dnd || n ? '' : 'none');
      put(q('.sh-cast', el), 'disp', S.casting ? '' : 'none');
      put(q('.sh-cam', el), 'disp', S.camActive ? '' : 'none');
      put(q('.sh-status', el), 'data-tip', '快速设置 · ' + S.batteryText());
    }
    function paintDesk() {
      const b = q('.sh-desk', el), d = S.desks.find(x => x.id === S.curDesk);
      b.style.display = S.set.deskBtn ? '' : 'none';
      b.innerHTML = S.set.shelfPos === 'bottom' ? esc(d ? d.name : '') : ic('view_carousel');
    }
    S.paintTray = paintTray;
    ctx.interval(paintTray, 5000);

    /* ---------- 位置与自动隐藏 ---------- */
    let peek = false;
    function layoutShelf() {
      const p = S.set.shelfPos;
      S.desktop.classList.remove('sh-bottom', 'sh-left', 'sh-right');
      S.desktop.classList.add('sh-' + p);
      el.classList.toggle('auto', !!S.set.shelfAuto);
      updateHide();
      paintTray(); paintDesk();
      S.wm.relayout(); S.relayoutGroups && S.relayoutGroups();
    }
    function updateHide() {
      if (!S.set.shelfAuto) { el.classList.remove('hidden'); return; }
      const covered = S.deskWins().some(w => w.state !== 'min');
      el.classList.toggle('hidden', covered && !peek && !(S.bubbleOpen && S.bubbleOpen()) && !S.inOverview());
    }
    S.updateShelfHide = updateHide;
    ctx.listen(S.desktop, 'pointermove', e => {
      if (!S.set.shelfAuto) return;
      const p = NS.ui.point(e, S.desktop), W = S.ctx.screen.w, H = S.ctx.screen.h, pos = S.set.shelfPos;
      const near = pos === 'bottom' ? p.y > H - 4 : pos === 'left' ? p.x < 4 : p.x > W - 4;
      const inShelf = el.contains(e.target);
      const np = near || (peek && inShelf);
      if (np !== peek) { peek = np; updateHide(); }
    });
    S.on('windows', () => { paintApps(); updateHide(); });
    S.on('apps', paintApps);
    S.on('set:pins', paintApps);
    S.on('notifs', paintTray);
    S.on('set', k => { if (/^(wifi|wifiNet|airplane|clock24|volume|muted|dnd|bt)$/.test(k)) paintTray(); });
    S.on('desks', paintDesk);
    S.on('bubble', updateHide);
    S.on('overview', updateHide);
    S.on('session', on => { if (on) layoutShelf(); });
    layoutShelf(); paintApps();
  } };
})();
