/* Win11 · 弹出面板核心：快速设置 / 通知中心+日历 / 通知气泡  sys.flyouts（其他面板见 flyouts2.js，注册到 NS.panels） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc, pad } = OSSim.u;
  NS.panels = NS.panels || {};

  /* ---------- 快速设置 ---------- */
  NS.panels.quick = {
    pos: 'right', cls: 'fl-quick',
    render(el, sys, ctl) {
      const p = sys.prefs();
      const tile = (k, ic, name, on, sub) => '<div class="qs-tile' + (on ? ' on' : '') + '" data-k="' + k + '"><button class="qs-main">' + NS.gl(ic, 20) + '<div><b>' + name + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div></button></div>';
      el.innerHTML = '<div class="qs-grid">' +
        tile('wifi', p.wifi && !p.airplane ? 'wifi' : 'wifi-x', 'WLAN', p.wifi && !p.airplane, p.wifi && !p.airplane ? esc(p.wifiNet) : '已关闭') +
        tile('bt', 'bluetooth', '蓝牙', p.bt && !p.airplane, p.bt && !p.airplane ? '未连接' : '已关闭') +
        tile('airplane', 'airplane', '飞行模式', p.airplane, p.airplane ? '已开启' : '') +
        tile('saver', 'battery-saver', '节能模式', p.saver, p.saver ? '已开启' : '') +
        tile('night', 'nightlight', '夜间模式', p.night, p.night ? '已开启' : '') +
        tile('dark', 'moon', '深色模式', p.sysMode === 'dark', p.sysMode === 'dark' ? '已开启' : '') +
        tile('dnd', 'bell-off', '勿扰', p.dnd, p.dnd ? '已开启' : '') +
        tile('access', 'access', '辅助功能', false, '') + tile('hotspot', 'hotspot', '移动热点', p.hotspot, p.hotspot ? '已开启' : '') + '</div>' +
        '<div class="qs-sl"><span class="qs-i">' + NS.gl('sun', 18) + '</span><input type="range" class="w11-range" data-s="brightness" min="10" max="100" value="' + p.brightness + '"></div>' +
        '<div class="qs-sl"><button class="qs-i" data-k="mute" data-tip="' + (p.muted ? '取消静音' : '静音') + '">' + NS.gl(p.muted ? 'mute' : 'vol-3', 18) + '</button><input type="range" class="w11-range" data-s="volume" min="0" max="100" value="' + p.volume + '"><span class="qs-v">' + p.volume + '</span></div>' +
        '<div class="qs-foot"><span>' + NS.gl(p.saver ? 'battery-saver' : 'battery', 16) + ' 100%' + (p.saver ? ' · 节能模式' : '') + '</span><button class="w11-ib" data-k="settings" data-tip="所有设置">' + NS.gl('settings', 16) + '</button></div>';
      el.querySelectorAll('input[data-s]').forEach(i => i.oninput = () => {
        const v = +i.value, k = i.dataset.s;
        sys.setPref(k === 'volume' ? { volume: v, muted: false } : { brightness: v }, { live: true });   // 拖动中只改效果，松手再存储/重绘
        if (k === 'volume') { const s = el.querySelector('.qs-v'); if (s) s.textContent = v; }
      });
      el.querySelectorAll('input[data-s=volume]').forEach(i => i.onchange = () => sys.beep('notify'));
      el.onclick = e => {
        const t = e.target.closest('[data-k]'); if (!t) return;
        const k = t.dataset.k, set = o => { sys.setPref(o); ctl.rerender(); };
        if (k === 'wifi') set({ wifi: !p.wifi || p.airplane, airplane: false });
        else if (k === 'bt') set({ bt: !p.bt || p.airplane, airplane: false });
        else if (k === 'airplane') set(p.airplane ? { airplane: false } : { airplane: true, wifi: false, bt: false });
        else if (k === 'saver') set({ saver: !p.saver });
        else if (k === 'night') set({ night: !p.night });
        else if (k === 'dark') set({ mode: p.sysMode === 'dark' ? 'light' : 'dark' });
        else if (k === 'dnd') set({ dnd: !p.dnd });
        else if (k === 'hotspot') set({ hotspot: !p.hotspot });
        else if (k === 'mute') set({ muted: !p.muted });
        else if (k === 'access') { ctl.close(); sys.launch('settings', { page: 'access' }); }
        else if (k === 'settings') { ctl.close(); sys.launch('settings', {}); }
      };
    }
  };

  /* ---------- 通知中心 + 日历 ---------- */
  NS.panels.notif = NS.panels.calendar = {
    pos: 'right', cls: 'fl-notif',
    render(el, sys, ctl) {
      const list = sys.notifList(), now = new Date();
      let vy = ctl.vy != null ? ctl.vy : now.getFullYear(), vm = ctl.vm != null ? ctl.vm : now.getMonth(), selDay = ctl.sd || null;
      ctl.vy = vy; ctl.vm = vm;
      const first = new Date(vy, vm, 1), start = new Date(vy, vm, 1 - ((first.getDay() + 6) % 7));
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), cur = d.getMonth() === vm, today = d.toDateString() === now.toDateString();
        cells += '<button class="cal-d' + (cur ? '' : ' oth') + (today ? ' today' : '') + (selDay === d.toDateString() ? ' sel' : '') + '" data-d="' + d.toDateString() + '">' + d.getDate() + '</button>';
      }
      el.innerHTML = '<div class="nt-head"><b>通知</b>' + (list.length ? '<button class="w11-link" data-a="clear">全部清除</button>' : '') + '</div><div class="nt-list">' +
        (list.length ? list.map((n, i) => '<div class="nt" data-i="' + i + '">' + (n.app && NS.apps[n.app] ? NS.icon(NS.apps[n.app].icon, 20) : NS.gl('bell', 18)) + '<div class="nb"><span class="na">' + esc(n.appName || 'Windows') + ' · ' + pad(n.t.getHours()) + ':' + pad(n.t.getMinutes()) + '</span><b>' + esc(n.title) + '</b><span>' + esc(n.body || '') + '</span></div><button class="nx" data-x="' + i + '" data-tip="清除">' + NS.gl('close', 12) + '</button></div>').join('') : '<div class="nt-none">' + (sys.prefs().dnd ? '勿扰模式已开启' : '没有新通知') + '</div>') + '</div>' +
        '<div class="cal"><div class="cal-h"><b>' + now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + '日一二三四五六'[now.getDay()] + '</b></div>' +
        '<div class="cal-n"><b>' + vy + '年' + (vm + 1) + '月</b><button class="w11-ib" data-a="prev">' + NS.gl('chev-u', 14) + '</button><button class="w11-ib" data-a="next">' + NS.gl('chev-d', 14) + '</button></div>' +
        '<div class="cal-g">' + ['一', '二', '三', '四', '五', '六', '日'].map(d => '<span class="wd">' + d + '</span>').join('') + cells + '</div>' +
        '<div class="cal-f"><button class="w11-btn small" data-a="today">回到今天</button><button class="w11-btn small" data-a="dt">日期和时间设置</button></div></div>';
      el.onclick = e => {
        const t = e.target.closest('[data-a],[data-x],[data-d],.nt'); if (!t) return;
        if (t.dataset.x != null) { sys.notifRemove(+t.dataset.x); return ctl.rerender(); }
        if (t.dataset.d) { ctl.sd = t.dataset.d; return ctl.rerender(); }
        const a = t.dataset.a;
        if (a === 'clear') { sys.notifClear(); ctl.rerender(); }
        else if (a === 'prev') { ctl.vm--; if (ctl.vm < 0) { ctl.vm = 11; ctl.vy--; } ctl.rerender(); }
        else if (a === 'next') { ctl.vm++; if (ctl.vm > 11) { ctl.vm = 0; ctl.vy++; } ctl.rerender(); }
        else if (a === 'today') { ctl.vy = ctl.vm = ctl.sd = null; ctl.rerender(); }
        else if (a === 'dt') { ctl.close(); sys.launch('settings', { page: 'time' }); }
        else if (t.classList.contains('nt')) { const n = list[+t.dataset.i]; ctl.close(); if (n && n.app) sys.launch(n.app, n.args || {}); }
      };
    }
  };

  NS.mkFlyouts = function (sys) {
    const { ctx } = sys;
    let cur = null, curEl = null, ctl = null, notifs = [], unread = 0;
    function closeAll() {
      if (curEl) { const e = curEl; e.classList.remove('open'); setTimeout(() => e.remove(), 180); }
      const had = cur; cur = null; curEl = null; ctl = null;
      if (had) { sys.ui.closeMenus(); sys.taskbar && sys.taskbar.markOn(); sys.emit('flyout', null); }
    }
    function toggle(name, anchor) {
      if (cur === name || (cur && NS.panels[cur] === NS.panels[name])) return closeAll();
      if (name === 'search') return sys.start.open();
      closeAll(); sys.start && sys.start.close();
      const P = NS.panels[name]; if (!P) return;
      const el = sys.sysScope(h('<div class="fl w11-acrylic ' + (P.cls || '') + '"></div>'));
      sys.overlay.appendChild(el);
      curEl = el; cur = name;
      ctl = { close: closeAll, rerender() { P.render(el, sys, ctl); place(P, el, anchor); }, anchor };
      P.render(el, sys, ctl);
      place(P, el, anchor);
      requestAnimationFrame(() => el.classList.add('open'));
      if (name === 'notif' || name === 'calendar') { unread = 0; sys.emit('notif'); }
      sys.taskbar.markOn(); sys.emit('flyout', name);
    }
    function place(P, el, anchor) {
      const bh = sys.barH();
      if (P.pos === 'full') { el.style.inset = '0 0 ' + bh + 'px 0'; return; }
      el.style.bottom = (bh + 12) + 'px';
      if (P.pos === 'left') el.style.left = '12px';
      else if (P.pos === 'anchor' && anchor) { const r = sys.ui.rectOf(anchor); el.style.left = Math.max(6, Math.min(sys.root.clientWidth - el.offsetWidth - 6, r.x + r.w / 2 - el.offsetWidth / 2)) + 'px'; }
      else el.style.right = '12px';
    }
    ctx.listen(document, 'pointerdown', e => {
      if (!cur) return;
      if (curEl.contains(e.target) || sys.taskbarEl.contains(e.target) || e.target.closest('.w11-menu')) return;
      closeAll();
    }, true);
    ctx.listen(document, 'keydown', e => { if (cur && e.key === 'Escape') closeAll(); });
    sys.on('prefs', () => { if (cur && ctl) ctl.rerender(); });

    /* ---------- 通知 ---------- */
    sys.notifList = () => notifs;
    sys.notifCount = () => unread;
    sys.notifRemove = i => { notifs.splice(i, 1); sys.emit('notif'); };
    sys.notifClear = () => { notifs = []; unread = 0; sys.emit('notif'); };
    sys.notify = function (n) {
      n = Object.assign({ t: new Date() }, n);
      n.appName = n.appName || (n.app && NS.apps[n.app] ? NS.apps[n.app].name : 'Windows');
      notifs.unshift(n); notifs = notifs.slice(0, 30);
      const p = sys.prefs(); if (!p.notify) return;
      if (!p.dnd) { unread++; if (p.notifySound) sys.beep(n.sound || 'notify'); toast(n); } else unread++;
      sys.emit('notif'); if (cur === 'notif' || cur === 'calendar') ctl.rerender();
    };
    function toast(n) {
      const t = sys.sysScope(h('<div class="w11-toast w11-acrylic"><div class="ts-h">' + (n.app && NS.apps[n.app] ? NS.icon(NS.apps[n.app].icon, 16) : NS.gl('bell', 14)) + '<span>' + esc(n.appName) + '</span><button class="nx" data-tip="关闭">' + NS.gl('close', 12) + '</button></div><b>' + esc(n.title) + '</b><span>' + esc(n.body || '') + '</span>' +
        (n.actions ? '<div class="ts-act">' + n.actions.map((a, i) => '<button class="w11-btn' + (i === n.actions.length - 1 ? ' accent' : '') + '" data-ai="' + i + '">' + esc(a.label) + '</button>').join('') + '</div>' : '') + '</div>'));
      sys.overlay.appendChild(t);
      t.style.bottom = (sys.barH() + 12) + 'px'; requestAnimationFrame(() => t.classList.add('open'));
      let gone = false;
      const kill = () => { if (gone) return; gone = true; t.classList.remove('open'); setTimeout(() => t.remove(), 250); if (n.onDismiss) n.onDismiss(); };
      t.onclick = e => {
        const ab = e.target.closest('[data-ai]');
        if (ab) { const a = n.actions[+ab.dataset.ai]; kill(); if (a && a.action) a.action(); return; }
        if (!e.target.closest('.nx') && n.app) sys.launch(n.app, n.args || {}); kill();
      };
      // 带按钮的提醒（闹钟/计时器）一直留着直到点按钮，最多 2 分钟；普通通知 5 秒
      setTimeout(kill, n.actions ? 120000 : n.sticky ? 12000 : 5000);
    }
    return { toggle, closeAll, current: () => cur, rerender: () => ctl && ctl.rerender() };
  };
})();
