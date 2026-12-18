/* ===========================================================
   Win10 · 操作中心：通知列表 + 快速操作 + 亮度；通知弹出（toast）
   sys.action.notify({ title, body, app, onClick }) / list / unread / toggle / close
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc, fmtDate } = OSSim.u;

  NS.mkAction = function (sys) {
    const el = h('<div class="w10-ac"></div>'), toasts = h('<div class="w10-toasts"></div>');
    sys.overlay.appendChild(el); sys.overlay.appendChild(toasts);
    let notes = sys.store.get('notes', []).map(n => Object.assign({}, n, { onClick: null })), open = false, expanded = true, unread = notes.filter(n => !n.read).length;
    const save = () => sys.store.set('notes', notes.map(n => ({ id: n.id, title: n.title, body: n.body, app: n.app, time: n.time, read: n.read })));
    const QA = [
      { id: 'wifi', ic: 'wifi', name: () => sys.cfg().wifiNet, on: c => c.wifi && !c.airplane, tg: c => ({ wifi: !c.wifi, airplane: false }) },
      { id: 'bt', ic: 'bluetooth', name: () => '蓝牙', on: c => c.bt && !c.airplane, tg: c => ({ bt: !c.bt }) },
      { id: 'air', ic: 'airplane', name: () => '飞行模式', on: c => c.airplane, tg: c => ({ airplane: !c.airplane }) },
      { id: 'night', ic: 'nightlight', name: () => '夜间模式', on: c => c.night, tg: c => ({ night: !c.night }) },
      { id: 'focus', ic: 'moon', name: () => '专注助手', on: c => c.focus !== 'off', tg: c => ({ focus: c.focus === 'off' ? 'priority' : c.focus === 'priority' ? 'alarms' : 'off' }), sub: c => ({ off: '', priority: '仅限优先通知', alarms: '仅限闹钟' })[c.focus] },
      { id: 'loc', ic: 'location', name: () => '位置', on: c => c.location, tg: c => ({ location: !c.location }) },
      { id: 'dark', ic: 'sun', name: () => '深色模式', on: c => sys.shellDark(), tg: () => (sys.shellDark() ? { mode: 'custom', winDark: false, appDark: false } : { mode: 'dark' }) },
      { id: 'hot', ic: 'connect', name: () => '移动热点', on: c => c.hotspot && !c.airplane, tg: c => ({ hotspot: !c.hotspot }) },
      { id: 'all', ic: 'gear', name: () => '所有设置', on: () => false, run: () => { close(); sys.launch('settings', {}); } },
      { id: 'proj', ic: 'project', name: () => '投影', on: () => false, run: () => { close(); sys.launch('settings', { page: 'display' }); } },
      { id: 'conn', ic: 'connect', name: () => '连接', on: () => false, run: () => { close(); sys.launch('settings', { page: 'devices' }); } }
    ];
    function render() {
      const c = sys.cfg(), qs = expanded ? QA : QA.slice(0, 4);
      el.innerHTML = '<div class="ac-head"><span>通知</span>' + (notes.length ? '<a class="ac-clr">全部清除</a>' : '') + '</div><div class="ac-notes">' +
        (notes.length ? notes.slice().reverse().map(n => '<div class="ac-n" data-id="' + n.id + '"><div class="ac-nh">' + NS.icon((sys.appDef(n.app) || {}).icon || 'settings', 16) + '<span>' + esc(sys.appName(n.app) || '系统') + '</span><i class="ac-x" data-x="' + n.id + '">' + NS.g('close', 10) + '</i></div><div class="ac-nt">' + esc(n.title) + '</div><div class="ac-nb">' + esc(n.body || '') + '</div><div class="ac-ntime">' + fmtDate(new Date(n.time), 'H:mm') + '</div></div>').join('') : '<div class="ac-none">没有新通知</div>') + '</div>' +
        '<div class="ac-fold" data-f>' + (expanded ? '折叠' : '展开') + '</div><div class="ac-qs">' + qs.map(q => '<div class="qa' + (q.on(c) ? ' on' : '') + '" data-q="' + q.id + '">' + NS.g(q.ic, 22) + '<span>' + esc(q.name()) + '</span>' + (q.sub && q.sub(c) ? '<small>' + q.sub(c) + '</small>' : '') + '</div>').join('') + '</div>' +
        '<div class="ac-br">' + NS.g('brightness', 18) + '<input type="range" min="10" max="100" value="' + c.brightness + '"></div>';
      el.querySelector('.ac-br input').oninput = e => sys.set({ brightness: +e.target.value }, { live: true });   // 拖动中只改遮罩，松手再保存/重绘
    }
    function openAc() { open = true; sys.flyouts && sys.flyouts.close(); if (sys.start.isOpen()) sys.start.close(); notes.forEach(n => n.read = true); unread = 0; save(); sys.emit('notes'); render(); el.style.bottom = sys.tbH() + 'px'; el.classList.add('on'); toasts.innerHTML = ''; }
    function close() { open = false; el.classList.remove('on'); }
    el.addEventListener('click', e => {
      const q = e.target.closest('[data-q]'), x = e.target.closest('[data-x]'), n = e.target.closest('.ac-n');
      if (e.target.closest('.ac-clr')) { notes = []; save(); render(); sys.emit('notes'); }
      else if (e.target.closest('[data-f]')) { expanded = !expanded; render(); }
      else if (q) { const d = QA.find(a => a.id === q.dataset.q); if (d.run) d.run(); else { sys.set(d.tg(sys.cfg())); render(); } }
      else if (x) { notes = notes.filter(a => String(a.id) !== x.dataset.x); save(); render(); sys.emit('notes'); }
      else if (n) { const nt = notes.find(a => String(a.id) === n.dataset.id); if (nt && nt.app && sys.appDef(nt.app)) { close(); sys.launch(nt.app, nt.args || {}); } }
    });
    sys.on('settings', () => { if (open) render(); });
    sys.ctx.listen(document, 'pointerdown', e => { if (open && !e.target.closest('.w10-ac') && !e.target.closest('.tr-ac')) close(); }, true);
    sys.ctx.listen(document, 'keydown', e => { if (e.key === 'Escape' && open) close(); else if (e.metaKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); toggle(); } });
    function notify(o) {
      const c = sys.cfg(); if (!c.notifyOn || c.focus === 'alarms') return;
      const n = { id: Date.now() + Math.random(), title: o.title, body: o.body, app: o.app, args: o.args, time: Date.now(), read: false };
      if (c.notifySound && !c.muted && sys.beep) sys.beep();
      if (open) { n.read = true; notes.push(n); save(); render(); return n; }
      notes.push(n); unread++; save(); sys.emit('notes');
      if (c.focus === 'off' || o.priority) {
        const t = h('<div class="toast"><div class="ac-nh">' + NS.icon((sys.appDef(o.app) || {}).icon || 'settings', 16) + '<span>' + esc(sys.appName(o.app) || '系统') + '</span><i data-x>' + NS.g('close', 10) + '</i></div><div class="ac-nt">' + esc(o.title) + '</div><div class="ac-nb">' + esc(o.body || '') + '</div></div>');
        t.style.bottom = '0px'; toasts.appendChild(t); toasts.style.bottom = sys.tbH() + 8 + 'px';
        const rm = () => t.remove(); setTimeout(rm, Math.max(2, c.toastSecs) * 1000);
        t.addEventListener('click', e => { rm(); if (!e.target.closest('[data-x]') && o.app && sys.appDef(o.app)) sys.launch(o.app, o.args || {}); });
      }
      return n;
    }
    const toggle = () => open ? close() : openAc();
    return { notify, toggle, close, open: openAc, list: () => notes.slice(), unread: () => unread };
  };
})();
