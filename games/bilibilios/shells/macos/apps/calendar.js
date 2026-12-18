/* ===========================================================
   macOS 应用 · 日历（日/周/月/年视图、日历列表、小月历、新建/编辑/删除日程、节假日）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, pad, uid, fmtDate } = OSSim.u;
  const DAY = 864e5;
  const CALS = [{ id: 'home', name: '家庭', c: '#007aff' }, { id: 'work', name: '工作', c: '#ff9500' }, { id: 'me', name: '个人', c: '#34c759' }, { id: 'bday', name: '生日', c: '#8e8e93' }, { id: 'hol', name: '中国节假日', c: '#ff3b30' }];
  const HOL = { '1-1': '元旦', '2-14': '情人节', '3-8': '妇女节', '5-1': '劳动节', '5-4': '青年节', '6-1': '儿童节', '9-10': '教师节', '10-1': '国庆节', '12-24': '平安夜', '12-25': '圣诞节',
    '2026-2-17': '春节', '2026-2-16': '除夕', '2026-3-3': '元宵节', '2026-4-5': '清明', '2026-6-19': '端午节', '2026-9-25': '中秋节', '2026-10-18': '重阳节', '2027-2-6': '春节', '2027-2-5': '除夕' };
  const WD = ['一', '二', '三', '四', '五', '六', '日'];
  const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const holiday = d => HOL[d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()] || HOL[(d.getMonth() + 1) + '-' + d.getDate()] || '';
  function seed() {
    const t = sod(new Date()).getTime(), at = (dd, hh, mm) => t + dd * DAY + (hh * 60 + (mm || 0)) * 60e3;
    const sat = (6 - new Date().getDay() + 7) % 7 || 7;
    const e = (title, cal, s, dur, o) => Object.assign({ id: uid('e'), title, cal, s, e: s + dur * 60e3 }, o || {});
    return [e('产品周会', 'work', at(0, 10), 60, { loc: '3 楼会议室' }), e('设计评审', 'work', at(0, 14, 30), 90), e('健身', 'me', at(1, 19), 60, { loc: '健身房' }), e('读书会', 'me', at(-2, 20), 90),
      e('牙医预约', 'me', at(3, 9, 30), 45, { loc: '口腔医院' }), e('妈妈生日', 'bday', at(8, 0), 1440, { allDay: true }), e('周末徒步', 'home', at(sat, 8), 300, { loc: '西山' }), e('季度总结', 'work', at(12, 15), 120),
      e('家庭聚餐', 'home', at(-5, 18, 30), 120), e('项目上线', 'work', at(5, 11), 60), e('瑜伽课', 'me', at(-1, 7, 30), 60), e('看电影', 'home', at(2, 20, 15), 150)];
  }

  NS.defineApp({
    id: 'calendar', name: '日历', icon: 'calendar', bundle: '日历.app', procName: 'Calendar', keywords: 'calendar 日历 日程 calendar',
    titlebar: 'toolbar', sidebar: 0, w: 1000, h: 660, minW: 640, minH: 400, single: true,
    about: { version: '15.0', build: '2715' },
    init(S) {
      const st = S.appStore('calendar');
      S.calendarToday = () => {
        const evs = st.get('events', null) || seed(), t0 = sod(new Date()).getTime();
        return evs.filter(e => e.s >= t0 && e.s < t0 + DAY).sort((a, b) => a.s - b.s).map(e => ({ t: e.allDay ? '全天' : fmtDate(new Date(e.s), 'HH:mm'), title: e.title, c: (CALS.find(c => c.id === e.cal) || CALS[0]).c }));
      };
    },
    menus(api, S) {
      const C = api.cal, has = !!(C && api.win);
      return [
        { title: '文件', items: [{ label: '新建日程', key: '⌘N', disabled: !has, action: () => C.newEvent() }, { label: '新建日历', disabled: true }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }, '-', { label: '打印…', key: '⌘P', disabled: true }] },
        S.stdEditMenu(['-', { label: '删除', disabled: !has || !C.sel, action: () => C.del() }]),
        { title: '显示', items: [
          ...[['day', '按日', '⌘1'], ['week', '按周', '⌘2'], ['month', '按月', '⌘3'], ['year', '按年', '⌘4']].map(([v, n, k]) => ({ label: n, key: k, checked: has && C.view === v, disabled: !has, action: () => C.setView(v) })), '-',
          { label: has && C.sb ? '隐藏日历列表' : '显示日历列表', disabled: !has, action: () => C.toggleSb() }, '-',
          { label: '前往今天', key: '⌘T', disabled: !has, action: () => C.today() }, { label: '前往日期…', key: '⇧⌘T', disabled: true }, '-',
          { label: '下一个', key: '⌘→', disabled: !has, action: () => C.step(1) }, { label: '上一个', key: '⌘←', disabled: !has, action: () => C.step(-1) }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let events = store.get('events', null); if (!events) { events = seed(); store.set('events', events); }
      const hidden = new Set(store.get('hidden', []));
      const C = api.cal = { view: store.get('view', 'month'), date: sod(new Date()), sel: null, sb: store.get('sb', true) };
      const save = () => store.set('events', events);
      api.toolbar.innerHTML = '<button class="mx-tbtn" data-a="sb" title="日历">' + NS.sym('calendar') + '</button><button class="mx-tbtn" data-a="inbox">' + NS.sym('inbox') + '</button><button class="mx-tbtn" data-a="add" title="新建日程">' + NS.sym('plus') + '</button>' +
        '<span class="mx-spacer"></span>' + NS.ui.segHtml([{ v: 'day', label: '日' }, { v: 'week', label: '周' }, { v: 'month', label: '月' }, { v: 'year', label: '年' }], C.view, 'class="cal-seg"') + '<span class="mx-spacer"></span>' +
        '<div class="mx-search cal-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>';
      body.innerHTML = '<div class="cal"><div class="cal-sb"><div class="cal-lists"></div><div class="cal-mini"></div></div><div class="cal-main"><div class="cal-head"><h1></h1><div class="cal-nav"><button class="mx-btn mx-small" data-n="-1">' + NS.symSvg('nav-back', 10) + '</button><button class="mx-btn mx-small" data-n="0">今天</button><button class="mx-btn mx-small" data-n="1">' + NS.symSvg('nav-fwd', 10) + '</button></div></div><div class="cal-view"></div></div></div>';
      const root = body.querySelector('.cal'), view = body.querySelector('.cal-view'), head = body.querySelector('.cal-head h1');
      const calOf = e => CALS.find(c => c.id === e.cal) || CALS[0];
      const vis = () => events.filter(e => !hidden.has(e.cal) && (!C.q || e.title.indexOf(C.q) >= 0));
      const dayEvents = d => { const a = sod(d).getTime(); return vis().filter(e => e.s < a + DAY && e.e > a).sort((x, y) => (y.allDay ? 1 : 0) - (x.allDay ? 1 : 0) || x.s - y.s); };
      const isToday = d => sod(d).getTime() === sod(new Date()).getTime();
      const monday = d => { const x = sod(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };

      function renderSb() {
        root.classList.toggle('cal-sb-on', C.sb);
        body.querySelector('.cal-lists').innerHTML = '<div class="mx-sb-head">iCloud</div>' + CALS.slice(0, 3).map(row).join('') + '<div class="mx-sb-head">其他</div>' + CALS.slice(3).map(row).join('');
        function row(c) { return '<div class="cal-cl" data-cal="' + c.id + '"><span class="cal-cb' + (hidden.has(c.id) ? '' : ' mx-on') + '" style="--c:' + c.c + '"></span>' + c.name + '</div>'; }
        // 小月历
        const m = new Date(C.date.getFullYear(), C.date.getMonth(), 1), start = monday(m);
        let g = '<div class="cal-mini-h"><b>' + m.getFullYear() + '年' + (m.getMonth() + 1) + '月</b><span><i data-mm="-1">‹</i><i data-mm="1">›</i></span></div><div class="cal-mini-g">' + WD.map(w => '<span class="cal-mini-w">' + w + '</span>').join('');
        for (let i = 0; i < 42; i++) { const d = new Date(start.getTime() + i * DAY + 3600e3); g += '<span class="cal-mini-d' + (d.getMonth() !== m.getMonth() ? ' cal-out' : '') + (isToday(d) ? ' cal-today' : '') + (sod(d).getTime() === C.date.getTime() ? ' mx-sel' : '') + '" data-d="' + sod(d).getTime() + '">' + d.getDate() + '</span>'; }
        body.querySelector('.cal-mini').innerHTML = g + '</div>';
      }
      function evChip(e) {
        const c = calOf(e);
        return '<div class="cal-ev' + (e.allDay ? ' cal-allday' : '') + (C.sel === e.id ? ' mx-sel' : '') + '" data-e="' + e.id + '" style="--c:' + c.c + '"><i></i><span>' + esc(e.title) + '</span>' + (e.allDay ? '' : '<em>' + fmtDate(new Date(e.s), 'H:mm') + '</em>') + '</div>';
      }
      function renderMonth() {
        const m = new Date(C.date.getFullYear(), C.date.getMonth(), 1), start = monday(m);
        head.innerHTML = '<b>' + (m.getMonth() + 1) + '月</b> ' + m.getFullYear() + '年';
        let html = '<div class="cal-month"><div class="cal-wdays">' + WD.map(w => '<span>周' + w + '</span>').join('') + '</div><div class="cal-grid">';
        for (let i = 0; i < 42; i++) {
          const d = new Date(start.getTime() + i * DAY + 3600e3), evs = dayEvents(d), hol = holiday(d);
          html += '<div class="cal-cell' + (d.getMonth() !== m.getMonth() ? ' cal-out' : '') + (d.getDay() % 6 === 0 ? ' cal-we' : '') + '" data-d="' + sod(d).getTime() + '"><div class="cal-num">' + (hol ? '<span class="cal-hol">' + hol + '</span>' : '') + '<b class="' + (isToday(d) ? 'cal-today' : '') + '">' + (d.getDate() === 1 ? (d.getMonth() + 1) + '月' : '') + d.getDate() + '日</b></div>' +
            evs.slice(0, 3).map(evChip).join('') + (evs.length > 3 ? '<div class="cal-more">还有 ' + (evs.length - 3) + ' 项…</div>' : '') + '</div>';
        }
        view.innerHTML = html + '</div></div>';
      }
      function renderTimeGrid(days) {
        const hours = Array.from({ length: 24 }, (_, i) => i);
        let html = '<div class="cal-tg"><div class="cal-tg-head"><span class="cal-tg-gut"></span>' + days.map(d => '<span class="' + (isToday(d) ? 'cal-today-h' : '') + '">周' + WD[(d.getDay() + 6) % 7] + ' <b>' + d.getDate() + '</b>' + (holiday(d) ? '<em>' + holiday(d) + '</em>' : '') + '</span>').join('') + '</div>' +
          '<div class="cal-tg-all"><span class="cal-tg-gut">全天</span>' + days.map(d => '<span data-d="' + sod(d).getTime() + '">' + dayEvents(d).filter(e => e.allDay).map(evChip).join('') + '</span>').join('') + '</div>' +
          '<div class="cal-tg-body"><div class="cal-tg-hours">' + hours.map(hh => '<div><span>' + (hh ? (hh < 12 ? '上午' : '下午') + (hh % 12 || 12) + '时' : '') + '</span></div>').join('') + '</div>' +
          days.map(d => '<div class="cal-tg-col' + (isToday(d) ? ' cal-tg-today' : '') + '" data-d="' + sod(d).getTime() + '">' + hours.map(() => '<i></i>').join('') +
            dayEvents(d).filter(e => !e.allDay).map(e => { const a = sod(d).getTime(), s = Math.max(e.s, a), en = Math.min(e.e, a + DAY), c = calOf(e); return '<div class="cal-blk' + (C.sel === e.id ? ' mx-sel' : '') + '" data-e="' + e.id + '" style="--c:' + c.c + ';top:' + ((s - a) / 36e5 * 48) + 'px;height:' + Math.max(22, (en - s) / 36e5 * 48 - 2) + 'px"><b>' + esc(e.title) + '</b><span>' + fmtDate(new Date(e.s), 'H:mm') + (e.loc ? ' · ' + esc(e.loc) : '') + '</span></div>'; }).join('') +
            (isToday(d) ? '<div class="cal-now" style="top:' + ((Date.now() - sod(d).getTime()) / 36e5 * 48) + 'px"><span>' + fmtDate(new Date(), 'H:mm') + '</span></div>' : '') + '</div>').join('') + '</div></div>';
        view.innerHTML = html;
        const b = view.querySelector('.cal-tg-body'); b.scrollTop = 48 * 7.5;
      }
      function renderYear() {
        const y = C.date.getFullYear();
        head.innerHTML = '<b>' + y + '年</b>';
        let html = '<div class="cal-year">';
        for (let mo = 0; mo < 12; mo++) {
          const m = new Date(y, mo, 1), start = monday(m);
          html += '<div class="cal-ym"><b data-month="' + mo + '">' + (mo + 1) + '月</b><div class="cal-mini-g">' + WD.map(w => '<span class="cal-mini-w">' + w + '</span>').join('');
          for (let i = 0; i < 42; i++) { const d = new Date(start.getTime() + i * DAY + 3600e3); html += '<span class="cal-mini-d' + (d.getMonth() !== mo ? ' cal-out' : '') + (isToday(d) && d.getMonth() === mo ? ' cal-today' : '') + (d.getMonth() === mo && dayEvents(d).length ? ' cal-has' : '') + '" data-d="' + sod(d).getTime() + '">' + (d.getMonth() === mo ? d.getDate() : '') + '</span>'; }
          html += '</div></div>';
        }
        view.innerHTML = html + '</div>';
      }
      function render() {
        api.toolbar.querySelectorAll('.cal-seg button').forEach(b => b.classList.toggle('mx-on', b.dataset.v === C.view));
        root.dataset.view = C.view;
        if (C.view === 'month') renderMonth();
        else if (C.view === 'year') renderYear();
        else if (C.view === 'week') { const m = monday(C.date); head.innerHTML = '<b>' + (m.getMonth() + 1) + '月</b> ' + m.getFullYear() + '年'; renderTimeGrid(Array.from({ length: 7 }, (_, i) => new Date(m.getTime() + i * DAY + 3600e3))); }
        else { head.innerHTML = '<b>' + C.date.getFullYear() + '年' + (C.date.getMonth() + 1) + '月' + C.date.getDate() + '日</b> ' + OSSim.u.WD_L[C.date.getDay()]; renderTimeGrid([C.date]); }
        renderSb();
        api.refreshMenus();
      }
      C.setView = v => { C.view = v; store.set('view', v); render(); };
      C.today = () => { C.date = sod(new Date()); render(); };
      C.step = n => {
        const d = new Date(C.date);
        if (C.view === 'month') d.setMonth(d.getMonth() + n, 1); else if (C.view === 'year') d.setFullYear(d.getFullYear() + n); else d.setDate(d.getDate() + n * (C.view === 'week' ? 7 : 1));
        C.date = sod(d); render();
      };
      C.toggleSb = () => { C.sb = !C.sb; store.set('sb', C.sb); render(); };
      C.newEvent = (dayTs, hour) => {
        const base = dayTs != null ? dayTs : (C.view === 'month' || C.view === 'year' ? C.date.getTime() : sod(C.date).getTime());
        const hh = hour != null ? hour : 9;
        const e = { id: uid('e'), title: '新建日程', cal: 'home', s: base + hh * 36e5, e: base + (hh + 1) * 36e5 };
        events.push(e); save(); C.sel = e.id; render(); edit(e);
      };
      C.del = () => { events = events.filter(e => e.id !== C.sel); C.sel = null; save(); render(); };
      function edit(e) {
        const el = view.querySelector('[data-e="' + e.id + '"]');
        const pop = h('<div class="cal-pop"><input class="cal-pop-t" value="' + esc(e.title) + '"><div class="cal-pop-r">' + NS.symSvg('location', 11) + '<input class="cal-pop-loc" placeholder="添加位置" value="' + esc(e.loc || '') + '"></div>' +
          '<div class="cal-pop-r"><span>' + fmtDate(new Date(e.s), 'YYYY年M月D日') + '</span>' + (e.allDay ? '<span>全天</span>' : '<input class="cal-pop-time" value="' + fmtDate(new Date(e.s), 'HH:mm') + '"><span>至</span><input class="cal-pop-time2" value="' + fmtDate(new Date(e.e), 'HH:mm') + '">') + '</div>' +
          '<div class="cal-pop-r"><span>日历</span>' + NS.ui.popupHtml(CALS.slice(0, 3).map(c => ({ v: c.id, label: c.name })), e.cal, 'data-cal') + '</div><div class="cal-pop-r"><span>提醒</span><span class="mx-dim">无</span></div>' +
          '<div class="cal-pop-b"><button class="mx-btn mx-small" data-x="del">删除</button><button class="mx-btn mx-small mx-primary" data-x="ok">完成</button></div></div>');
        S.el.pop.appendChild(pop);
        const r = el ? NS.ui.localRect(el, S.el.pop) : { x: S.screenW() / 2, y: 200, w: 0, h: 0 };
        let x = r.x + r.w + 8; if (x + 270 > S.screenW()) x = r.x - 278;
        pop.style.left = Math.max(6, x) + 'px'; pop.style.top = Math.max(30, Math.min(r.y - 20, S.screenH() - 260)) + 'px';
        NS.ui.bindControls(pop, () => {});
        const t = pop.querySelector('.cal-pop-t'); setTimeout(() => { t.focus(); t.select(); }, 30);
        pop.querySelectorAll('input').forEach(i => i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') close(true); if (ev.key === 'Escape') close(true); }));
        const out = ev => { if (!pop.contains(ev.target)) close(true); };
        setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
        pop.addEventListener('click', ev => { const b = ev.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'del') { close(false); C.del(); } else close(true); });
        function close(ok) {
          document.removeEventListener('pointerdown', out, true);
          if (ok) {
            e.title = t.value.trim() || '新建日程'; e.loc = pop.querySelector('.cal-pop-loc').value.trim(); e.cal = pop.querySelector('[data-cal] select').value;
            const tm = pop.querySelector('.cal-pop-time'), tm2 = pop.querySelector('.cal-pop-time2');
            if (tm && /^\d{1,2}:\d{2}$/.test(tm.value)) { const [a, b] = tm.value.split(':'); const dur = e.e - e.s; e.s = sod(new Date(e.s)).getTime() + (+a * 60 + +b) * 60e3; e.e = e.s + dur; }
            if (tm2 && /^\d{1,2}:\d{2}$/.test(tm2.value)) { const [a, b] = tm2.value.split(':'); const en = sod(new Date(e.s)).getTime() + (+a * 60 + +b) * 60e3; if (en > e.s) e.e = en; }
            save();
          }
          pop.remove(); render();
        }
      }
      C.edit = edit;

      api.toolbar.addEventListener('click', e => {
        const s = e.target.closest('.cal-seg > button'); if (s) { C.setView(s.dataset.v); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'sb') C.toggleSb(); else if (b.dataset.a === 'add') C.newEvent(); else api.notify({ title: '日历', body: '没有新的邀请。' });
      });
      const search = api.toolbar.querySelector('input');
      search.addEventListener('input', () => { C.q = search.value.trim(); render(); });
      search.addEventListener('keydown', e => e.stopPropagation());
      body.querySelector('.cal-nav').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; +b.dataset.n ? C.step(+b.dataset.n) : C.today(); });
      root.addEventListener('click', e => {
        const cl = e.target.closest('[data-cal]'); if (cl && cl.classList.contains('cal-cl')) { hidden.has(cl.dataset.cal) ? hidden.delete(cl.dataset.cal) : hidden.add(cl.dataset.cal); store.set('hidden', [...hidden]); render(); return; }
        const mm = e.target.closest('[data-mm]'); if (mm) { const d = new Date(C.date); d.setMonth(d.getMonth() + +mm.dataset.mm, 1); C.date = sod(d); render(); return; }
        const mo = e.target.closest('[data-month]'); if (mo) { C.date = new Date(C.date.getFullYear(), +mo.dataset.month, 1); C.setView('month'); return; }
        const ev = e.target.closest('[data-e]'); if (ev) { C.sel = ev.dataset.e; view.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('mx-sel', x.dataset.e === C.sel)); api.refreshMenus(); return; }
        const d = e.target.closest('[data-d]'); if (d) { C.date = new Date(+d.dataset.d); if (e.target.closest('.cal-mini, .cal-year')) { if (C.view === 'year') C.setView('day'); else render(); } else { C.sel = null; renderSb(); } }
      });
      root.addEventListener('dblclick', e => {
        const ev = e.target.closest('[data-e]'); if (ev) { edit(events.find(x => x.id === ev.dataset.e)); return; }
        const col = e.target.closest('.cal-tg-col'); if (col) { const r = col.getBoundingClientRect(), s = S.ctx.screen.scale || 1; C.newEvent(+col.dataset.d, Math.floor((e.clientY - r.top) / s / 48)); return; }
        const d = e.target.closest('.cal-cell'); if (d) C.newEvent(+d.dataset.d, 9);
      });
      api.listen(document, 'keydown', e => { if (api.isActive() && (e.key === 'Backspace' || e.key === 'Delete') && C.sel && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) C.del(); });
      api.interval(() => { if (C.view === 'week' || C.view === 'day') { const n = view.querySelector('.cal-now'); if (n) n.style.top = ((Date.now() - sod(new Date()).getTime()) / 36e5 * 48) + 'px'; } }, 60000);
      render();
    }
  });
})();
