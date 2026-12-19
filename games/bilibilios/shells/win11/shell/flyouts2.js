/* Win11 · 弹出面板（二）：小组件 / 任务视图 / 隐藏托盘 / 贴靠布局  注册到 NS.panels，NS.mkSnap(sys) */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc, pad } = OSSim.u;
  NS.panels = NS.panels || {};

  /* ---------- 小组件：天气 / 日历 / 待办 / 系统 ---------- */
  NS.panels.widgets = {
    pos: 'left', cls: 'fl-widgets',
    render(el, sys, ctl) {
      const todos = sys.store.get('todos', [{ t: '回复邮件', d: false }, { t: '整理桌面文件', d: false }, { t: '给设置换个壁纸', d: true }]);
      const now = new Date(), p = sys.prefs(), tmp = c => p.unitF ? Math.round(c * 9 / 5 + 32) + '°F' : c + '°C';
      const days = [['今天', 22, 'weather'], ['明天', 24, 'weather'], ['后天', 19, 'weather'], ['周四', 21, 'weather'], ['周五', 25, 'weather']];
      el.innerHTML = '<div class="wg-top"><b>' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + '</b><span>' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + '日一二三四五六'[now.getDay()] + '</span></div><div class="wg-grid">' +
        '<div class="wg-card"><div class="wg-t">' + NS.gl('cloud', 14) + '天气 · ' + esc(p.city) + '</div><div class="wg-w">' + NS.icon('weather', 44) + '<b>' + tmp(22) + '</b><span>多云<br>最高 ' + tmp(26) + ' 最低 ' + tmp(17) + '</span></div>' +
        '<div class="wg-f">' + days.map(d => '<div><span>' + d[0] + '</span>' + NS.icon('weather', 20) + '<b>' + tmp(d[1]) + '</b></div>').join('') + '</div></div>' +
        '<div class="wg-card"><div class="wg-t">' + NS.gl('check', 14) + '待办事项</div><div class="wg-todo">' + todos.map((t, i) => '<label class="td"><input type="checkbox" data-i="' + i + '"' + (t.d ? ' checked' : '') + '><span' + (t.d ? ' class="done"' : '') + '>' + esc(t.t) + '</span><button class="nx" data-x="' + i + '" data-tip="删除">' + NS.gl('close', 11) + '</button></label>').join('') +
        '</div><div class="td-add"><input class="w11-input" placeholder="添加任务" maxlength="40"></div></div>' +
        '<div class="wg-card"><div class="wg-t">' + NS.gl('cpu', 14) + '系统</div><div class="wg-sys"><div><span>CPU</span><div class="w11-prog"><b style="width:' + sys.cpu + '%"></b></div><b>' + sys.cpu + '%</b></div>' +
        '<div><span>内存</span><div class="w11-prog"><b style="width:' + (38 + sys.wm.list().length * 2) + '%"></b></div><b>' + (38 + sys.wm.list().length * 2) + '%</b></div><div><span>磁盘</span><div class="w11-prog"><b style="width:' + Math.min(90, 31 + Math.round(sys.fs.usage ? 0 : 0)) + '%"></b></div><b>31%</b></div></div></div>' +
        '<div class="wg-card"><div class="wg-t">' + NS.gl('star', 14) + '快捷操作</div><div class="wg-q"><button class="w11-btn small" data-q="settings">设置</button><button class="w11-btn small" data-q="explorer">文件资源管理器</button><button class="w11-btn small" data-q="store">Microsoft Store</button><button class="w11-btn small" data-q="clock">闹钟</button></div></div></div>';
      const save = () => sys.store.set('todos', todos);
      el.querySelector('.td-add input').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { todos.push({ t: e.target.value.trim(), d: false }); save(); ctl.rerender(); setTimeout(() => el.querySelector('.td-add input').focus(), 10); } };
      el.onclick = e => {
        const c = e.target.closest('input[type=checkbox]'), x = e.target.closest('[data-x]'), q = e.target.closest('[data-q]');
        if (c) { todos[+c.dataset.i].d = c.checked; save(); ctl.rerender(); }
        else if (x) { e.preventDefault(); todos.splice(+x.dataset.x, 1); save(); ctl.rerender(); }
        else if (q) { ctl.close(); sys.launch(q.dataset.q, {}); }
      };
    }
  };

  /* ---------- 隐藏的托盘图标 ---------- */
  NS.panels.overflow = {
    pos: 'anchor', cls: 'fl-overflow',
    render(el, sys, ctl) {
      el.innerHTML = [['taskmgr', 'task', '任务管理器'], ['hyperv', 'vm', '虚拟机'], ['terminal', 'terminal', '终端'], ['settings', 'settings', '设置']].map(a => '<button class="w11-ib" data-a="' + a[0] + '" data-tip="' + a[2] + '">' + NS.gl(a[1], 18) + '</button>').join('');
      el.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { ctl.close(); sys.launch(b.dataset.a, {}); } };
    }
  };

  /* ---------- 任务视图 ---------- */
  NS.panels.taskview = {
    pos: 'full', cls: 'fl-taskview',
    render(el, sys, ctl) {
      const ws = sys.wm.list().filter(w => !w.opts.noTask && !w.owner);
      el.innerHTML = ws.length ? '<div class="tv-grid">' + ws.map(w => '<div class="tv-card" data-w="' + w.id + '"><div class="tv-h"><span>' + (w.icon || '') + '</span><b>' + esc(w.title) + '</b><button class="nx" data-x="' + w.id + '" data-tip="关闭">' + NS.gl('close', 12) + '</button></div><div class="tv-b">' + NS.defIcon(NS.apps[w.app] || { icon: 'explorer' }, 56) + '</div></div>').join('') + '</div>' : '<div class="tv-none">没有打开的窗口</div>';
      el.querySelectorAll('.tv-card').forEach((c, i) => { const b = c.querySelector('.tv-b'); if (NS.thumb && ws[i]) { b.innerHTML = ''; b.appendChild(NS.thumb(ws[i], 264, 150)); } });   // 实时缩略图（keys.js）
      el.onclick = e => {
        const x = e.target.closest('[data-x]'), c = e.target.closest('.tv-card');
        if (x) { const w = sys.wm.list().find(v => String(v.id) === x.dataset.x); if (w) w.close(); setTimeout(() => ctl.rerender(), 260); return; }
        if (c) { const w = sys.wm.list().find(v => String(v.id) === c.dataset.w); ctl.close(); if (w) { if (w.state === 'min') w.restore(); w.focus(); } } else ctl.close();
      };
    }
  };

  /* ---------- 贴靠布局：悬停最大化按钮弹出 ---------- */
  NS.mkSnap = function (sys) {
    const { ctx, wm } = sys;
    const LAYOUTS = [
      [[0, 0, .5, 1], [.5, 0, .5, 1]], [[0, 0, .6, 1], [.6, 0, .4, 1]], [[0, 0, .33, 1], [.33, 0, .34, 1], [.67, 0, .33, 1]],
      [[0, 0, .5, 1], [.5, 0, .5, .5], [.5, .5, .5, .5]], [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]], [[0, 0, .25, 1], [.25, 0, .5, 1], [.75, 0, .25, 1]]
    ];
    let pop = null, t = null, curWin = null;
    const kill = () => { clearTimeout(t); if (pop) { pop.remove(); pop = null; } };
    function show(btn, win) {
      kill(); if (!sys.prefs().snapLayouts || win.opts.maximizable === false) return;
      curWin = win;
      pop = sys.sysScope(h('<div class="snap-pop w11-acrylic">' + LAYOUTS.map((L, li) => '<div class="snap-l">' + L.map((z, zi) => '<button class="snap-z" data-l="' + li + '" data-z="' + zi + '" style="left:' + z[0] * 100 + '%;top:' + z[1] * 100 + '%;width:' + z[2] * 100 + '%;height:' + z[3] * 100 + '%"></button>').join('') + '</div>').join('') + '</div>'));
      sys.overlay.appendChild(pop);
      const r = sys.ui.rectOf(btn);
      pop.style.left = Math.max(4, Math.min(sys.root.clientWidth - pop.offsetWidth - 4, r.x + r.w / 2 - pop.offsetWidth / 2)) + 'px'; pop.style.top = (r.y + r.h + 4) + 'px';
      pop.onpointerleave = kill;
      pop.onclick = e => {
        const z = e.target.closest('.snap-z'); if (!z) return;
        const zz = LAYOUTS[+z.dataset.l][+z.dataset.z], b = wm.bounds(), w = curWin;
        const rect = { x: b.x + Math.round(zz[0] * b.w), y: b.y + Math.round(zz[1] * b.h), w: Math.round(zz[2] * b.w), h: Math.round(zz[3] * b.h) };
        kill(); if (w.state === 'max') w.unmaximize(); if (w.state === 'min') w.restore();
        if (!w.snapped) w.snapped = { x: w.rect.x, y: w.rect.y, w: w.rect.w, h: w.rect.h };
        w.el.classList.add('wm-anim-rect'); w.setRect(rect); setTimeout(() => w.el.classList.remove('wm-anim-rect'), 260); w.focus();
      };
    }
    ctx.listen(sys.layer, 'pointerover', e => {
      const b = e.target.closest('.w11-cap.max'); if (!b) return;
      const win = wm.list().find(w => w.el.contains(b)); if (!win) return;
      clearTimeout(t); t = setTimeout(() => show(b, win), 550);
    });
    ctx.listen(sys.layer, 'pointerout', e => { if (e.target.closest('.w11-cap.max') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.snap-pop'))) { clearTimeout(t); setTimeout(() => { if (pop && !pop.matches(':hover')) kill(); }, 200); } });
    ctx.listen(sys.layer, 'pointerdown', kill, true);
  };
})();
