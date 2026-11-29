/* OSSim · Ubuntu —— 日历（GNOME Calendar 46 风格）：月视图、新建/编辑/删除事件、搜索；事件同步到顶栏日历面板 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc, pad } = OSSim.u;
  const ui = NS.ui;
  const COLORS = { 个人: '#3584e4', 工作: '#e66100', 家庭: '#2ec27e', 生日: '#c061cb' };
  const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  /* 事件存取（日历面板也用） */
  NS.calEvents = function (S) {
    let l = S.ctx.store.get('calEvents', null);
    if (!l) {
      const n = new Date(), mk = (dd, title, start, end, cal) => { const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + dd); return { id: 'e' + Math.random().toString(36).slice(2, 9), title, date: ymd(d), start, end, allDay: !start, cal }; };
      l = [mk(0, '项目周会', '14:00', '15:00', '工作'), mk(2, '健身', '19:00', '20:00', '个人'), mk(5, '妈妈生日', null, null, '生日'), mk(-3, '牙医复诊', '10:30', '11:00', '个人'), mk(9, '家庭聚餐', '18:00', '20:30', '家庭')];
      S.ctx.store.set('calEvents', l);
    }
    return l;
  };
  NS.calSave = (S, l) => { S.ctx.store.set('calEvents', l); S.emit('calendar'); };
  NS.calColor = cal => COLORS[cal] || COLORS.个人;

  NS.defineApp({
    id: 'calendar', name: '日历', icon: 'calendar', desc: '管理日程', keywords: ['calendar', 'event', 'schedule', '日程', '事件', 'rili'],
    w: 980, h: 660, minW: 560, minH: 420, single: true, winCls: 'ub-cal-win',
    render(body, api, opts) {
      const S = api.S;
      const now = new Date();
      let month = new Date(now.getFullYear(), now.getMonth(), 1), query = '';
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="new" title="新建事件">' + ui.ic('list-add') + '</button><button class="ub-btn ub-hb-btn raised" data-a="today">今天</button><div class="ub-linked"><button class="ub-btn flat ub-hb-btn" data-a="prev">' + ui.ic('go-previous') + '</button><button class="ub-btn flat ub-hb-btn" data-a="next">' + ui.ic('go-next') + '</button></div>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="search" title="搜索">' + ui.ic('edit-find') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-calapp-search"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索事件"></div><div class="res"></div></div><div class="ub-calapp-head"></div><div class="ub-calapp-grid"></div>';
      const head = q('.ub-calapp-head', body), grid = q('.ub-calapp-grid', body), sBox = q('.ub-calapp-search', body), sIn = q('input', sBox);
      const events = () => NS.calEvents(S);
      function render() {
        const y = month.getFullYear(), m = month.getMonth();
        api.setTitle(MONTHS[m] + ' ' + y);
        head.innerHTML = '<div class="ttl"><b>' + MONTHS[m] + '</b> ' + y + '</div><div class="wds">' + ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(d => '<span>' + d + '</span>').join('') + '</div>';
        const first = new Date(y, m, 1), off = (first.getDay() + 6) % 7;
        const weeks = Math.ceil((off + new Date(y, m + 1, 0).getDate()) / 7);
        const ev = events();
        let html = '';
        for (let i = 0; i < weeks * 7; i++) {
          const d = new Date(y, m, 1 - off + i), key = ymd(d);
          const de = ev.filter(e => e.date === key).sort((a, b) => (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || String(a.start).localeCompare(String(b.start)));
          html += '<div class="cell' + (d.getMonth() !== m ? ' other' : '') + (key === ymd(now) ? ' today' : '') + (i % 7 >= 5 ? ' we' : '') + '" data-d="' + key + '"><span class="dn">' + d.getDate() + '</span>' +
            de.slice(0, 3).map(e => '<button class="ev' + (e.allDay ? ' all' : '') + '" data-e="' + e.id + '" style="--c:' + NS.calColor(e.cal) + '">' + (e.allDay ? '' : '<i></i><span class="tm">' + e.start + '</span>') + '<span class="t">' + esc(e.title) + '</span></button>').join('') +
            (de.length > 3 ? '<button class="more" data-more="' + key + '">还有 ' + (de.length - 3) + ' 项</button>' : '') + '</div>';
        }
        grid.style.gridTemplateRows = 'repeat(' + weeks + ', 1fr)';
        grid.innerHTML = html;
      }
      /* 事件编辑弹层（GNOME Calendar 的事件编辑器） */
      function editor(e, date) {
        const isNew = !e;
        e = e || { id: 'e' + Date.now().toString(36), title: '', date: date || ymd(now), start: '09:00', end: '10:00', allDay: false, cal: '个人', note: '' };
        const scrim = OSSim.u.h('<div class="ub-sheet-scrim"><div class="ub-sheet ub-cal-edit"><div class="ub-sheet-hb"><button class="ub-btn" data-x>取消</button><span>' + (isNew ? '新建事件' : '编辑事件') + '</span><button class="ub-btn suggested" data-ok>' + (isNew ? '添加' : '完成') + '</button></div><div class="ub-sheet-body">' +
          '<div class="ub-list"><div class="ub-row entry-row"><input class="ub-entry" data-f="title" placeholder="事件名称" style="font-weight:700"></div></div>' +
          '<div class="ub-list" style="margin-top:14px"><div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">日历</div></div><button class="ub-btn flat ub-dd" data-f="cal"></button></div>' +
          '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">日期</div></div><input class="ub-entry" type="date" data-f="date"></div>' +
          '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">全天</div></div>' + ui.switchHtml(e.allDay, 'data-f="allDay"') + '</div>' +
          '<div class="ub-row tmrow"><div class="ub-row-text"><div class="ub-row-title">时间</div></div><input class="ub-entry" type="time" data-f="start"><span class="dim">–</span><input class="ub-entry" type="time" data-f="end"></div></div>' +
          '<div class="ub-list" style="margin-top:14px"><div class="ub-row entry-row"><textarea class="ub-entry" data-f="note" rows="3" placeholder="备注"></textarea></div></div>' +
          (isNew ? '' : '<div class="ub-center" style="margin-top:16px"><button class="ub-btn destructive" data-del>删除事件</button></div>') + '</div></div></div>');
        q('.ub-frame', api.win.el).appendChild(scrim);
        requestAnimationFrame(() => scrim.classList.add('show'));
        const f = k => q('[data-f="' + k + '"]', scrim);
        f('title').value = e.title; f('date').value = e.date; f('start').value = e.start || '09:00'; f('end').value = e.end || '10:00'; f('note').value = e.note || '';
        let cal = e.cal;
        ui.dropdown(f('cal'), { options: Object.keys(COLORS).map(k => ({ value: k, label: k })), value: cal, onChange: v => { cal = v; } });
        const sw = f('allDay');
        const sync = () => scrim.classList.toggle('allday', sw.classList.contains('on'));
        ui.bindSwitch(sw, sync); sync();
        setTimeout(() => f('title').focus(), 60);
        const close = () => { scrim.classList.remove('show'); setTimeout(() => scrim.remove(), 180); };
        scrim.addEventListener('click', ev => {
          if (ev.target.closest('[data-x]')) return close();
          if (ev.target.closest('[data-del]')) { NS.calSave(S, events().filter(x => x.id !== e.id)); close(); render(); return; }
          if (ev.target.closest('[data-ok]')) {
            const t = f('title').value.trim();
            if (!t) { f('title').classList.add('error'); f('title').focus(); return; }
            const allDay = sw.classList.contains('on');
            const ne = Object.assign({}, e, { title: t, date: f('date').value || e.date, allDay, start: allDay ? null : f('start').value, end: allDay ? null : f('end').value, cal, note: f('note').value });
            const l = events().filter(x => x.id !== e.id); l.push(ne); NS.calSave(S, l);
            const d = new Date(ne.date + 'T00:00'); month = new Date(d.getFullYear(), d.getMonth(), 1);
            close(); render();
          }
        });
        f('title').addEventListener('keydown', ev => { if (ev.key === 'Enter') q('[data-ok]', scrim).click(); });
      }
      function dayList(key) {
        const de = events().filter(e => e.date === key);
        api.menu(de.map(e => ({ label: (e.allDay ? '全天　' : e.start + '　') + e.title, action: () => editor(e) })), { anchor: q('[data-more="' + key + '"]', grid), side: 'bottom', align: 'start', gap: 2 });
      }
      grid.addEventListener('click', ev => {
        const eb = ev.target.closest('[data-e]'); if (eb) { ev.stopPropagation(); editor(events().find(x => x.id === eb.getAttribute('data-e'))); return; }
        const mb = ev.target.closest('[data-more]'); if (mb) { ev.stopPropagation(); dayList(mb.getAttribute('data-more')); return; }
      });
      grid.addEventListener('dblclick', ev => { const c = ev.target.closest('.cell'); if (c && !ev.target.closest('[data-e]')) editor(null, c.getAttribute('data-d')); });
      grid.addEventListener('contextmenu', ev => { const c = ev.target.closest('.cell'); if (!c) return; ev.preventDefault(); api.menu([{ label: '新建事件…', action: () => editor(null, c.getAttribute('data-d')) }], api.point(ev)); });
      grid.addEventListener('wheel', ev => { ev.preventDefault(); if (Math.abs(ev.deltaY) < 8) return; const now2 = Date.now(); if (now2 - (grid._wt || 0) < 300) return; grid._wt = now2; month = new Date(month.getFullYear(), month.getMonth() + (ev.deltaY > 0 ? 1 : -1), 1); render(); }, { passive: false });
      function search() {
        const v = sIn.value.trim().toLowerCase();
        const res = v ? events().filter(e => (e.title + ' ' + (e.note || '')).toLowerCase().indexOf(v) >= 0).sort((a, b) => a.date.localeCompare(b.date)) : [];
        q('.res', sBox).innerHTML = v ? (res.length ? res.map(e => '<button class="r" data-e="' + e.id + '"><i style="background:' + NS.calColor(e.cal) + '"></i><span class="t">' + esc(e.title) + '</span><span class="d">' + e.date.replace(/-/g, '/') + (e.allDay ? '' : ' ' + e.start) + '</span></button>').join('') : '<div class="none">没有结果</div>') : '';
      }
      sIn.addEventListener('input', search);
      q('.res', sBox).addEventListener('click', ev => { const r = ev.target.closest('[data-e]'); if (!r) return; const e = events().find(x => x.id === r.getAttribute('data-e')); const d = new Date(e.date + 'T00:00'); month = new Date(d.getFullYear(), d.getMonth(), 1); render(); editor(e); });
      api.hb.el.addEventListener('click', ev => {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'new') editor(null, month.getMonth() === now.getMonth() ? ymd(now) : ymd(month));
        else if (a === 'today') { month = new Date(now.getFullYear(), now.getMonth(), 1); render(); }
        else if (a === 'prev' || a === 'next') { month = new Date(month.getFullYear(), month.getMonth() + (a === 'next' ? 1 : -1), 1); render(); }
        else if (a === 'search') { body.classList.toggle('searching'); b.classList.toggle('checked'); if (body.classList.contains('searching')) sIn.focus(); else { sIn.value = ''; search(); } }
        else if (a === 'menu') api.menu([{ label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Ctrl+N  新建事件\nCtrl+F  搜索\nCtrl+T  今天\nAlt+← / Alt+→  上个月 / 下个月\n双击某天  在该天新建事件' }) }, { label: '关于 日历', action: () => api.alert({ title: '日历', body: '46.0（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.tabIndex = 0;
      body.addEventListener('keydown', ev => {
        if (ev.target.closest('input,textarea')) return;
        const k = ev.key.toLowerCase();
        if (ev.ctrlKey && k === 'n') { ev.preventDefault(); editor(null, ymd(now)); }
        else if (ev.ctrlKey && k === 'f') { ev.preventDefault(); q('[data-a="search"]', api.hb.end).click(); }
        else if (ev.ctrlKey && k === 't') { ev.preventDefault(); month = new Date(now.getFullYear(), now.getMonth(), 1); render(); }
        else if (ev.altKey && (k === 'arrowleft' || k === 'arrowright')) { month = new Date(month.getFullYear(), month.getMonth() + (k === 'arrowright' ? 1 : -1), 1); render(); }
      });
      api.on('calendar', render);
      api.win.reopen = o => { if (o && o.date) { const d = new Date(o.date + 'T00:00'); month = new Date(d.getFullYear(), d.getMonth(), 1); render(); } };
      render();
    }
  });
})();
