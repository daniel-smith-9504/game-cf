/* ===========================================================
   Android · 日历（月视图 + 当日日程 + 新建活动）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, pad } = OSSim.u;
  const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const COLORS = ['primary', 'tertiary', 'secondary', 'error'];

  NS.defineApp({
    id: 'calendar', name: '日历', py: 'rili', icon: 'calendar', small: 'event.f',
    render(view, api) {
      const { sys, ui, ic } = api;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const off = n => { const d = new Date(today); d.setDate(d.getDate() + n); return key(d); };
      let events = api.store.get('events', null) || [
        { id: 'e1', title: '项目周会', date: off(0), start: '10:00', end: '11:00', color: 0, place: '3 楼会议室' },
        { id: 'e2', title: '健身', date: off(0), start: '19:30', end: '20:30', color: 2, place: '社区健身房' },
        { id: 'e3', title: '牙医预约', date: off(1), start: '14:00', end: '15:00', color: 1, place: '口腔医院' },
        { id: 'e4', title: '妈妈生日 🎂', date: off(3), allDay: true, color: 3 },
        { id: 'e5', title: '读书会', date: off(-2), start: '15:00', end: '17:00', color: 1 },
        { id: 'e6', title: '提交季度报告', date: off(8), start: '09:00', end: '09:30', color: 0 },
        { id: 'e7', title: '和小林爬山', date: off(2), start: '08:00', end: '12:00', color: 2, place: '佘山' }
      ];
      const save = () => api.store.set('events', events);
      let month = new Date(today.getFullYear(), today.getMonth(), 1), sel = new Date(today);
      view.innerHTML = '<div class="m-page cal"><div class="m-topbar"><button class="m-icbtn rp" data-x="menu">' + ic('menu') + '</button><button class="cal-mt rp" data-x="mt"></button><span style="flex:1"></span>' +
        '<button class="m-icbtn rp" data-x="search">' + ic('search') + '</button><button class="cal-today rp" data-x="today">' + today.getDate() + '</button></div>' +
        '<div class="m-body scroll"><div class="cal-mon"><div class="cal-wk">' + ['一', '二', '三', '四', '五', '六', '日'].map(d => '<span>' + d + '</span>').join('') + '</div><div class="cal-days"></div></div><div class="cal-sch"></div><div style="height:100px"></div></div>' +
        '<button class="m-fab rp cal-fab" title="新建活动">' + ic('add', 's32') + '</button></div>';
      const days = q('.cal-days', view), sch = q('.cal-sch', view);
      function draw() {
        q('.cal-mt', view).innerHTML = (month.getFullYear() !== today.getFullYear() ? month.getFullYear() + '年' : '') + (month.getMonth() + 1) + '月' + ic('arrow_drop_down', 's20');
        const first = (month.getDay() + 6) % 7, n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        let html = '';
        for (let i = 0; i < 42; i++) {
          const d = new Date(month.getFullYear(), month.getMonth(), i - first + 1);
          if (i >= 35 && d.getMonth() !== month.getMonth()) break;
          const k = key(d), evs = events.filter(e => e.date === k);
          html += '<button class="cd' + (d.getMonth() !== month.getMonth() ? ' out' : '') + (k === key(today) ? ' today' : '') + (k === key(sel) ? ' sel' : '') + '" data-k="' + k + '"><span>' + d.getDate() + '</span><i>' + evs.slice(0, 3).map(e => '<b class="c' + e.color + '"></b>').join('') + '</i></button>';
        }
        days.innerHTML = html;
        const k = key(sel), evs = events.filter(e => e.date === k).sort((a, b) => (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || (a.start || '').localeCompare(b.start || ''));
        sch.innerHTML = '<div class="cs-day"><div class="cs-d"><small>' + OSSim.u.WD_S[sel.getDay()] + '</small><b>' + sel.getDate() + '</b></div><div class="cs-list">' +
          (evs.length ? evs.map(e => '<div class="ce rp c' + e.color + '" data-id="' + e.id + '"><b>' + esc(e.title) + '</b><span>' + (e.allDay ? '全天' : e.start + ' – ' + e.end) + (e.place ? ' · ' + esc(e.place) : '') + '</span></div>').join('') : '<div class="ce-none">没有活动。点按 + 新建一个吧</div>') + '</div></div>';
        const up = events.filter(e => e.date > k).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
        if (up.length) sch.innerHTML += '<div class="m-sub flat">即将到来</div>' + up.map(e => { const d = new Date(e.date + 'T00:00'); return '<div class="cs-day sm"><div class="cs-d"><small>' + OSSim.u.WD_S[d.getDay()] + '</small><b>' + d.getDate() + '</b></div><div class="cs-list"><div class="ce rp c' + e.color + '" data-id="' + e.id + '"><b>' + esc(e.title) + '</b><span>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + (e.allDay ? '全天' : e.start) + '</span></div></div></div>'; }).join('');
      }
      view.addEventListener('click', e => {
        const d = e.target.closest('.cd'); if (d) { sel = new Date(d.dataset.k + 'T00:00'); if (sel.getMonth() !== month.getMonth()) month = new Date(sel.getFullYear(), sel.getMonth(), 1); draw(); return; }
        const ev = e.target.closest('.ce[data-id]'); if (ev) { detail(events.find(x => x.id === ev.dataset.id)); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        const k = x.dataset.x;
        if (k === 'today') { sel = new Date(today); month = new Date(today.getFullYear(), today.getMonth(), 1); draw(); }
        else if (k === 'mt') q('.cal-mon', view).classList.toggle('collapsed');
        else if (k === 'menu') api.sheet(h('<div class="cal-menu"><div class="ch-h">日历</div>' + [['view_agenda', '日程'], ['today', '日'], ['view_agenda', '周'], ['calendar_month', '月']].map((m, i) => '<div class="m-li rp' + (i === 3 ? ' on' : '') + '"><div class="lead ic">' + ic(m[0]) + '</div><div class="txt"><div class="hd">' + m[1] + '</div></div></div>').join('') + '</div>'));
        else if (k === 'search') api.toast('搜索活动（模拟）');
      });
      q('.cal-fab', view).addEventListener('click', () => editor());
      // 左右滑动切换月份
      let x0 = null;
      days.addEventListener('pointerdown', e => { x0 = e.clientX; });
      days.addEventListener('pointerup', e => {
        if (x0 == null) return; const dx = (e.clientX - x0) / ((sys.root.getBoundingClientRect().width / sys.root.offsetWidth) || 1); x0 = null;
        if (Math.abs(dx) < 50) return;
        month = new Date(month.getFullYear(), month.getMonth() + (dx < 0 ? 1 : -1), 1);
        days.animate([{ transform: 'translateX(' + (dx < 0 ? 40 : -40) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,0,0,1)' });
        draw();
      });
      function detail(ev) {
        if (!ev) return;
        const d = new Date(ev.date + 'T00:00');
        const box = h('<div class="cal-det"><div class="cdt-t"><i class="c' + ev.color + '"></i><b>' + esc(ev.title) + '</b></div><div class="cdt-r">' + ic('schedule', 's20') + '<span>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_L[d.getDay()] + '<br>' + (ev.allDay ? '全天' : ev.start + ' – ' + ev.end) + '</span></div>' +
          (ev.place ? '<div class="cdt-r">' + ic('location', 's20') + '<span>' + esc(ev.place) + '</span></div>' : '') + '<div class="cdt-r">' + ic('notifications', 's20') + '<span>提前 10 分钟</span></div>' +
          '<div class="cdt-a"><button class="m-btn text rp" data-y="del">删除</button><button class="m-btn tonal rp" data-y="edit">修改</button></div></div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => {
          const y = e.target.closest('[data-y]'); if (!y) return;
          sh.close();
          if (y.dataset.y === 'del') { const keep = events.slice(); events = events.filter(x => x !== ev); save(); draw(); api.snack('已删除活动', { action: '撤消', onAction: () => { events = keep; save(); draw(); } }); }
          else setTimeout(() => editor(ev), 300);
        });
      }
      function editor(ev) {
        const isNew = !ev;
        ev = ev || { id: 'e' + Date.now(), title: '', date: key(sel), start: '09:00', end: '10:00', color: 0 };
        const times = []; for (let i = 0; i < 48; i++) times.push(pad(Math.floor(i / 2)) + ':' + (i % 2 ? '30' : '00'));
        const box = h('<div class="cal-ed"><input class="ced-t" placeholder="添加标题" value="' + esc(ev.title) + '">' +
          '<div class="ced-r">' + ic('schedule', 's20') + '<span>全天</span>' + ui.sw(!!ev.allDay) + '</div>' +
          '<div class="ced-r tm">' + '<input type="date" value="' + ev.date + '"><select data-f="start">' + times.map(t => '<option' + (t === ev.start ? ' selected' : '') + '>' + t + '</option>').join('') + '</select><span>–</span><select data-f="end">' + times.map(t => '<option' + (t === ev.end ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
          '<div class="ced-r">' + ic('location', 's20') + '<input class="ced-p" placeholder="添加地点" value="' + esc(ev.place || '') + '"></div>' +
          '<div class="ced-r">' + ic('palette', 's20') + COLORS.map((c, i) => '<button class="ced-c c' + i + (ev.color === i ? ' on' : '') + '" data-c="' + i + '"></button>').join('') + '</div>' +
          '<div class="cdt-a"><button class="m-btn text rp" data-y="cancel">取消</button><button class="m-btn rp" data-y="save">保存</button></div></div>');
        const sh = api.sheet(box);
        let color = ev.color, allDay = !!ev.allDay;
        q('.m-switch', box).addEventListener('click', e => { e.preventDefault(); allDay = !allDay; q('.m-switch input', box).checked = allDay; q('.ced-r.tm', box).classList.toggle('ad', allDay); });
        q('.ced-r.tm', box).classList.toggle('ad', allDay);
        box.addEventListener('click', e => {
          const c = e.target.closest('[data-c]'); if (c) { color = +c.dataset.c; qa('.ced-c', box).forEach(x => x.classList.toggle('on', x === c)); return; }
          const y = e.target.closest('[data-y]'); if (!y) return;
          if (y.dataset.y === 'save') {
            const t = q('.ced-t', box).value.trim(); if (!t) { api.toast('请输入标题'); return; }
            Object.assign(ev, { title: t, date: q('input[type=date]', box).value || ev.date, start: q('[data-f=start]', box).value, end: q('[data-f=end]', box).value, allDay, color, place: q('.ced-p', box).value.trim() });
            if (isNew) events.push(ev);
            save(); sel = new Date(ev.date + 'T00:00'); month = new Date(sel.getFullYear(), sel.getMonth(), 1); draw();
            api.toast('已保存活动');
          }
          sh.close();
        });
        if (isNew) setTimeout(() => q('.ced-t', box).focus(), 380);
      }
      draw();
      const offM = sys.on('minute', () => { if (key(new Date()) !== key(today)) { today.setTime(new Date().setHours(0, 0, 0, 0)); draw(); } });
      api.on('destroy', offM);
    }
  });
})();
