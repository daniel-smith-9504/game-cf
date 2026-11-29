/* iPadOS · 日历：日/周/月/年视图、迷你月历、事件增删改（含重复/提醒）、搜索；数据 'app.calendar.events'；NS.calSeed() 供小组件/聚焦搜索调用 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const DAY = 864e5, PX = 52; // 每小时像素
  const CALS = [{ n: '家庭', c: '#ff9500' }, { n: '工作', c: '#007aff' }, { n: '个人', c: '#34c759' }];
  const calColor = n => (CALS.find(x => x.n === n) || CALS[2]).c;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const addD = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const at = (day, h, m) => { const d = new Date(day); d.setHours(h, m || 0, 0, 0); return d.getTime(); };
  const hhmm = t => { const d = new Date(t); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
  const same = (a, b) => sod(a) === sod(b);
  const REP = [['none', '永不'], ['day', '每天'], ['week', '每周'], ['month', '每月']];
  const ALERTS = [[-1, '无'], [0, '事件发生时'], [5, '5 分钟前'], [15, '15 分钟前'], [30, '30 分钟前'], [60, '1 小时前'], [1440, '1 天前']];

  NS.calSeed = function () {
    const t = sod(Date.now()), E = [];
    let n = 0;
    const add = (off, h1, m1, h2, m2, title, cal, loc, extra) => E.push(Object.assign({ id: 'seed' + (++n), title, start: at(addD(t, off), h1, m1), end: at(addD(t, off), h2, m2), allDay: false, calendar: cal, color: calColor(cal), loc: loc || '', repeat: 'none', alert: 15, notes: '' }, extra || {}));
    add(0, 9, 30, 10, 0, '产品晨会', '工作', '3 号会议室', { repeat: 'week' });
    add(0, 12, 0, 13, 0, '和小林吃午饭', '个人', '西二旗 · 老北京炸酱面');
    add(0, 15, 0, 16, 30, '季度项目评审', '工作', '线上会议', { notes: '准备好第三季度的里程碑进展与风险清单。' });
    add(0, 19, 0, 21, 0, '家庭聚餐', '家庭', '外婆家', { alert: 60 });
    add(1, 10, 0, 11, 0, '牙医复诊', '个人', '口腔医院', { alert: 60 });
    add(1, 14, 0, 15, 0, '设计走查', '工作', '', {});
    add(2, 7, 30, 8, 30, '晨跑', '个人', '奥林匹克公园', { repeat: 'day', alert: -1 });
    add(2, 18, 30, 20, 0, '瑜伽课', '个人', '悦动健身', { repeat: 'week' });
    add(3, 16, 0, 17, 0, '周报同步', '工作', '', { repeat: 'week' });
    add(4, 20, 0, 22, 30, '看电影', '家庭', '万达影城', {});
    add(5, 0, 0, 0, 0, '周末郊游', '家庭', '香山公园', { allDay: true, start: at(addD(t, 5), 0), end: at(addD(t, 6), 0), alert: 1440 });
    add(7, 9, 0, 11, 0, '妈妈生日采购', '家庭', '', {});
    add(-1, 11, 0, 12, 0, '客户电话', '工作', '', {});
    add(-2, 19, 0, 20, 30, '读书会', '个人', '图书馆', {});
    add(10, 0, 0, 0, 0, '年假', '个人', '', { allDay: true, start: at(addD(t, 10), 0), end: at(addD(t, 13), 0), alert: -1 });
    return E;
  };

  /* 重复事件展开：返回 [{ e, s, t }]（s=开始，t=结束，毫秒） */
  function expand(e, a, b) {
    const dur = Math.max(e.end - e.start, 0), out = [];
    if (!e.repeat || e.repeat === 'none') { if (e.end > a && e.start < b || (e.start >= a && e.start < b)) out.push({ e, s: e.start, t: e.end }); return out; }
    const s0 = new Date(e.start);
    let k = 0;
    if (e.repeat === 'day') k = Math.max(0, Math.floor((a - e.start - dur) / DAY));
    else if (e.repeat === 'week') k = Math.max(0, Math.floor((a - e.start - dur) / (7 * DAY)));
    else k = Math.max(0, Math.floor((a - e.start - dur) / (31 * DAY)));
    for (let n = 0; n < 800; n++, k++) {
      const d = new Date(s0);
      if (e.repeat === 'day') d.setDate(s0.getDate() + k); else if (e.repeat === 'week') d.setDate(s0.getDate() + 7 * k);
      else { d.setDate(1); d.setMonth(s0.getMonth() + k); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(s0.getDate(), last)); }
      const s = d.getTime();
      if (s >= b) break;
      if (s + dur > a || s >= a) out.push({ e, s, t: s + dur });
    }
    return out;
  }

  NS.defineApp({
    id: 'calendar', name: '日历', category: '效率', statusBar: 'auto', bg: '#fff',
    render(view, api) {
      const sys = api.sys, ui = api.ui;
      let events = sys.store.get('app.calendar.events', null);
      if (!events) { events = NS.calSeed(); sys.store.set('app.calendar.events', events); }
      let mode = api.store.get('mode', 'week'), cur = sod(Date.now());
      let hidden = api.store.get('hidden', []);
      let sideOpen = true, searching = false, miniMonth = cur;
      const persist = () => { sys.store.set('app.calendar.events', events); sys.emit('widgets-changed'); };
      view.innerHTML = '<div class="cal-root"><div class="cal-side"></div><div class="cal-main"><div class="cal-bar"></div><div class="cal-sbar"></div><div class="cal-body"></div></div></div>';
      const root = U.q('.cal-root', view), side = U.q('.cal-side', view), bar = U.q('.cal-bar', view), sbar = U.q('.cal-sbar', view), body = U.q('.cal-body', view);
      const occ = (a, b) => { let o = []; events.forEach(e => { if (hidden.indexOf(e.calendar) < 0) o = o.concat(expand(e, a, b)); }); return o.sort((x, y) => x.s - y.s); };
      const dayOcc = d => occ(d, d + DAY).filter(o => o.s < d + DAY && (o.t > d || o.s === d));
      const weekStart = t => addD(sod(t), -new Date(t).getDay());
      const titleText = () => { const d = new Date(cur); return mode === 'year' ? d.getFullYear() + '年' : mode === 'day' ? d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + WD[d.getDay()] : d.getFullYear() + '年' + (d.getMonth() + 1) + '月'; };
      function step(dir) {
        const d = new Date(cur);
        if (mode === 'day') d.setDate(d.getDate() + dir); else if (mode === 'week') d.setDate(d.getDate() + 7 * dir); else if (mode === 'month') d.setMonth(d.getMonth() + dir, 1); else d.setFullYear(d.getFullYear() + dir);
        cur = sod(d); miniMonth = cur; paint();
      }
      function goto(t, m) { cur = sod(t); miniMonth = cur; if (m) { mode = m; api.store.set('mode', mode); } paint(); }

      /* ---------- 顶栏 ---------- */
      function paintBar() {
        bar.innerHTML = '<button class="cb-btn cb-side" title="边栏">' + NS.sf('line-3-horizontal', { size: 22 }) + '</button><b class="cb-title">' + titleText() + '</b><span class="cb-sp"></span><span class="cb-seg"></span>' +
          '<button class="cb-btn cb-today">今天</button><button class="cb-btn cb-prev">' + NS.sf('chevron-left', { size: 22, weight: 2.4 }) + '</button><button class="cb-btn cb-next">' + NS.sf('chevron-right', { size: 22, weight: 2.4 }) + '</button>' +
          '<button class="cb-btn cb-find" title="搜索">' + NS.sf('magnifyingglass', { size: 21 }) + '</button><button class="cb-btn cb-new" title="新建事件">' + NS.sf('plus', { size: 24, weight: 2 }) + '</button>';
        const seg = ui.segmented(['日', '周', '月', '年'], ['day', 'week', 'month', 'year'].indexOf(mode), i => { mode = ['day', 'week', 'month', 'year'][i]; api.store.set('mode', mode); paint(); });
        U.q('.cb-seg', bar).appendChild(seg.el);
      }
      U.on(bar, 'click', '.cb-today', () => goto(Date.now()));
      U.on(bar, 'click', '.cb-prev', () => step(-1));
      U.on(bar, 'click', '.cb-next', () => step(1));
      U.on(bar, 'click', '.cb-new', () => editEvent(null, { start: at(cur, mode === 'month' || mode === 'year' ? 9 : new Date().getHours() + 1, 0) }));
      U.on(bar, 'click', '.cb-side', () => { sideOpen = !sideOpen; layout(); });
      U.on(bar, 'click', '.cb-find', () => { searching = !searching; paintSearch(); });

      /* ---------- 侧栏：迷你月历 + 日历列表 ---------- */
      function miniHTML(y, m, o) {
        o = o || {};
        const first = new Date(y, m, 1), start = addD(first.getTime(), -first.getDay()), today = sod(Date.now());
        let h = '<div class="mn' + (o.big ? '' : ' mn-sm') + '"><div class="mn-h">' + (o.title ? '<b class="mn-t" data-m="' + m + '">' + (m + 1) + '月</b>' : '<b>' + y + '年' + (m + 1) + '月</b><span><button data-mm="-1">' + NS.sf('chevron-left', { size: 17, weight: 2.4 }) + '</button><button data-mm="1">' + NS.sf('chevron-right', { size: 17, weight: 2.4 }) + '</button></span>') + '</div><div class="mn-w">' + WD.map(w => '<i>' + w + '</i>').join('') + '</div><div class="mn-g">';
        const has = {}; if (!o.nodots) occ(start, start + 42 * DAY).forEach(x => { has[sod(x.s)] = 1; });
        for (let i = 0; i < 42; i++) {
          const d = addD(start, i), dd = new Date(d), out = dd.getMonth() !== m;
          if (o.title && i >= 35 && out) { h += '<i></i>'; continue; }
          h += '<button class="mn-d' + (out ? ' out' : '') + (d === today ? ' today' : '') + (o.sel && d === cur ? ' sel' : '') + (has[d] ? ' dot' : '') + '" data-d="' + d + '">' + dd.getDate() + '</button>';
        }
        return h + '</div></div>';
      }
      function paintSide() {
        const mm = new Date(miniMonth);
        side.innerHTML = '<div class="cs-in">' + miniHTML(mm.getFullYear(), mm.getMonth(), { big: true, sel: true }) + '<div class="cs-h">日历</div>' +
          CALS.map(c => '<button class="cs-c" data-c="' + c.n + '"><i style="' + (hidden.indexOf(c.n) < 0 ? 'background:' + c.c + ';' : '') + 'border-color:' + c.c + '">' + (hidden.indexOf(c.n) < 0 ? NS.sf('checkmark', { size: 12, weight: 3.2, color: '#fff' }) : '') + '</i>' + c.n + '</button>').join('') + '</div>';
      }
      U.on(side, 'click', '[data-mm]', (e, b) => { const d = new Date(miniMonth); d.setMonth(d.getMonth() + +b.getAttribute('data-mm'), 1); miniMonth = d.getTime(); paintSide(); });
      U.on(side, 'click', '.mn-d', (e, b) => { const t = +b.getAttribute('data-d'); cur = t; miniMonth = t; if (mode === 'year') mode = 'month'; paint(); });
      U.on(side, 'click', '.cs-c', (e, b) => { const n = b.getAttribute('data-c'), i = hidden.indexOf(n); if (i >= 0) hidden.splice(i, 1); else hidden.push(n); api.store.set('hidden', hidden); paint(); });
      function layout() {
        const w = view.clientWidth || 1000;
        root.classList.toggle('cal-compact', w < 700);
        root.classList.toggle('side-on', sideOpen && w >= 700);
      }
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(layout); ro.observe(view); api.cleanup(() => ro.disconnect()); }

      /* ---------- 视图 ---------- */
      let gridTop = null;
      const evStyle = e => '--c:' + (e.color || calColor(e.calendar));
      function layoutCols(items) {
        items.sort((a, b) => a.a - b.a || b.b - a.b);
        let cluster = [], end = 0;
        const flush = () => { const n = Math.max(1, ...cluster.map(x => x.col + 1)); cluster.forEach(x => { x.n = n; }); cluster = []; };
        items.forEach(it => {
          if (cluster.length && it.a >= end) { flush(); end = 0; }
          const used = cluster.filter(x => x.b > it.a).map(x => x.col);
          let c = 0; while (used.indexOf(c) >= 0) c++;
          it.col = c; cluster.push(it); end = Math.max(end, it.b);
        });
        flush(); return items;
      }
      function gridView(days) {
        const today = sod(Date.now()), now = Date.now();
        const allBy = days.map(d => dayOcc(d).filter(o => o.e.allDay));
        const maxAll = Math.max.apply(null, allBy.map(a => a.length).concat([0]));
        let h = '<div class="tg"><div class="tg-head"><div class="tg-gut"></div>' + days.map(d => { const dd = new Date(d); return '<div class="tg-dh' + (d === today ? ' today' : '') + (d === cur ? ' cur' : '') + '" data-d="' + d + '"><span>周' + WD[dd.getDay()] + '</span><b>' + dd.getDate() + '</b></div>'; }).join('') + '</div>';
        h += '<div class="tg-all"' + (maxAll ? '' : ' style="display:none"') + '><div class="tg-gut">全天</div>' + allBy.map(a => '<div class="tg-ac">' + a.map(o => '<button class="ev-chip" style="' + evStyle(o.e) + '" data-id="' + o.e.id + '">' + U.esc(o.e.title) + '</button>').join('') + '</div>').join('') + '</div>';
        h += '<div class="tg-sc"><div class="tg-bd" style="height:' + 24 * PX + 'px"><div class="tg-gut">';
        for (let i = 1; i < 24; i++) h += '<span style="top:' + i * PX + 'px">' + U.pad(i) + ':00</span>';
        h += '</div>';
        days.forEach(d => {
          const items = layoutCols(dayOcc(d).filter(o => !o.e.allDay).map(o => ({ o, a: Math.max(o.s, d), b: Math.min(Math.max(o.t, o.s + 15 * 60000), d + DAY) })));
          h += '<div class="tg-col' + (d === today ? ' today' : '') + '" data-d="' + d + '">';
          items.forEach(it => {
            const top = (it.a - d) / 36e5 * PX, ht = Math.max((it.b - it.a) / 36e5 * PX, 22), e = it.o.e;
            h += '<button class="tg-ev" data-id="' + e.id + '" style="' + evStyle(e) + ';top:' + top.toFixed(1) + 'px;height:' + (ht - 2).toFixed(1) + 'px;left:calc(' + (it.col / it.n * 100).toFixed(2) + '% + 1px);width:calc(' + (100 / it.n).toFixed(2) + '% - 3px)"><b>' + U.esc(e.title) + '</b>' + (ht > 38 ? '<span>' + hhmm(it.o.s) + ' – ' + hhmm(it.o.t) + (e.loc ? ' · ' + U.esc(e.loc) : '') + '</span>' : '') + '</button>';
          });
          if (d === today) h += '<div class="tg-now" style="top:' + ((now - d) / 36e5 * PX).toFixed(1) + 'px"><i></i></div>';
          h += '</div>';
        });
        return h + '</div></div></div>';
      }
      function monthView() {
        const d0 = new Date(cur), first = new Date(d0.getFullYear(), d0.getMonth(), 1), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
        const weeks = Math.ceil((first.getDay() + dim) / 7), start = addD(first.getTime(), -first.getDay()), today = sod(Date.now());
        const cellH = (body.clientHeight - 34) / weeks, maxC = Math.max(1, Math.floor((cellH - 30) / 20));
        const all = occ(start, start + weeks * 7 * DAY);
        let h = '<div class="mv"><div class="mv-w">' + WD.map(w => '<i>周' + w + '</i>').join('') + '</div><div class="mv-g" style="grid-template-rows:repeat(' + weeks + ',1fr)">';
        for (let i = 0; i < weeks * 7; i++) {
          const d = addD(start, i), dd = new Date(d), list = all.filter(o => o.s < d + DAY && (o.t > d || o.s === d));
          h += '<div class="mv-c' + (dd.getMonth() !== d0.getMonth() ? ' out' : '') + (d === today ? ' today' : '') + (d === cur ? ' cur' : '') + '" data-d="' + d + '"><span class="mv-n">' + (dd.getDate() === 1 ? (dd.getMonth() + 1) + '月' : '') + '<b>' + dd.getDate() + '</b></span>';
          list.slice(0, list.length > maxC ? maxC - 1 : maxC).forEach(o => { h += '<button class="mv-e' + (o.e.allDay ? ' all' : '') + '" style="' + evStyle(o.e) + '" data-id="' + o.e.id + '">' + (o.e.allDay ? '' : '<i></i>') + '<span>' + U.esc(o.e.title) + '</span></button>'; });
          if (list.length > maxC) h += '<button class="mv-more" data-d="' + d + '">还有 ' + (list.length - maxC + 1) + ' 项</button>';
          h += '</div>';
        }
        return h + '</div></div>';
      }
      function yearView() {
        const y = new Date(cur).getFullYear();
        let h = '<div class="yv">';
        for (let m = 0; m < 12; m++) h += miniHTML(y, m, { title: true });
        return h + '</div>';
      }
      function paint() {
        layout(); paintBar(); paintSide();
        const keep = body.querySelector('.tg-sc'); if (keep && keep.scrollTop > 0) gridTop = keep.scrollTop;
        if (mode === 'day') body.innerHTML = gridView([cur]);
        else if (mode === 'week') { const w = weekStart(cur); body.innerHTML = gridView([0, 1, 2, 3, 4, 5, 6].map(i => addD(w, i))); }
        else if (mode === 'month') body.innerHTML = monthView();
        else body.innerHTML = yearView();
        const sc = body.querySelector('.tg-sc');
        if (sc) sc.scrollTop = gridTop != null ? gridTop : Math.max(0, (Math.min(new Date().getHours(), 18) - 1.5) * PX);
        if (sc && gridTop == null) { const f = () => { sc.scrollTop = Math.max(0, (Math.min(new Date().getHours(), 18) - 1.5) * PX); }; setTimeout(f, 120); setTimeout(f, 600); }
      }
      let lastW = 0;
      if (typeof ResizeObserver !== 'undefined') { const ro2 = new ResizeObserver(() => { if (mode === 'month' && body.clientHeight && Math.abs(body.clientHeight - lastW) > 30) { lastW = body.clientHeight; paint(); } }); ro2.observe(body); api.cleanup(() => ro2.disconnect()); }
      const byId = id => events.find(e => e.id === id);
      U.on(body, 'click', '.tg-ev, .ev-chip, .mv-e', (e, b) => { e.stopPropagation(); const ev = byId(b.getAttribute('data-id')); if (ev) editEvent(ev); });
      U.on(body, 'click', '.tg-dh', (e, b) => goto(+b.getAttribute('data-d'), 'day'));
      U.on(body, 'click', '.mv-more', (e, b) => { e.stopPropagation(); goto(+b.getAttribute('data-d'), 'day'); });
      U.on(body, 'click', '.mv-c', (e, c) => { if (e.target.closest('.mv-e,.mv-more')) return; goto(+c.getAttribute('data-d'), 'day'); });
      U.on(body, 'click', '.tg-col', (e, c) => {
        if (e.target.closest('.tg-ev')) return;
        const r = c.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        const mins = Math.floor(((e.clientY - r.top) / sc) / PX * 2) * 30, d = +c.getAttribute('data-d');
        editEvent(null, { start: d + mins * 60000 });
      });
      U.on(body, 'click', '.mn-d', (e, b) => goto(+b.getAttribute('data-d'), 'day'));
      U.on(body, 'click', '.mn-t', (e, b) => goto(new Date(new Date(cur).getFullYear(), +b.getAttribute('data-m'), 1).getTime(), 'month'));

      /* ---------- 事件表单 ---------- */
      const toLocal = (t, allDay) => { const d = new Date(t); const ds = d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); return allDay ? ds : ds + 'T' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
      const fromLocal = (s, allDay) => { const m = /(\d+)-(\d+)-(\d+)(?:T(\d+):(\d+))?/.exec(s || ''); if (!m) return NaN; return new Date(+m[1], +m[2] - 1, +m[3], allDay ? 0 : +m[4] || 0, allDay ? 0 : +m[5] || 0).getTime(); };
      function editEvent(ev, init) {
        const isNew = !ev;
        const d = ev ? JSON.parse(JSON.stringify(ev)) : Object.assign({ id: 'ev' + Date.now(), title: '', start: at(cur, 9), end: 0, allDay: false, calendar: '个人', loc: '', repeat: 'none', alert: 15, notes: '' }, init || {});
        if (isNew) d.end = d.end || d.start + 36e5;
        let openRep = false;
        ui.sheet({
          title: isNew ? '新建事件' : '事件详情', width: 520, height: 700, grouped: true, left: [{ text: '取消' }],
          right: [{ text: isNew ? '添加' : '完成', bold: true, onTap(e, el, sh) {
            d.title = (d.title || '').trim() || '新建事件'; d.color = calColor(d.calendar);
            if (d.allDay) { d.start = sod(d.start); d.end = Math.max(sod(d.end - 1) + DAY, d.start + DAY); }
            else if (d.end <= d.start) { d.end = d.start + 36e5; api.toast('结束时间已调整为开始后 1 小时', { icon: 'clock' }); }
            const i = events.findIndex(x => x.id === d.id); if (i >= 0) events[i] = d; else events.push(d);
            persist(); sh.close(); paint();
          } }],
          render(host, sh) {
            const draw = () => {
              const keep = host.scrollTop;
              const st = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('ef-notes');
              host.innerHTML = '<div class="ef"><div class="ef-g"><input class="ef-title" placeholder="标题" value="' + U.esc(d.title) + '"><input class="ef-loc" placeholder="地点" value="' + U.esc(d.loc || '') + '"></div>' +
                '<div class="ef-g"><div class="ef-r"><span>全天</span><span class="ef-tg"></span></div><div class="ef-r"><span>开始</span><input class="ef-s" type="' + (d.allDay ? 'date' : 'datetime-local') + '" value="' + toLocal(d.start, d.allDay) + '"></div>' +
                '<div class="ef-r"><span>结束</span><input class="ef-e" type="' + (d.allDay ? 'date' : 'datetime-local') + '" value="' + toLocal(d.allDay ? d.end - 1 : d.end, d.allDay) + '"></div></div>' +
                '<div class="ef-g"><button class="ef-r ef-rep"><span>重复</span><span class="ef-v">' + (REP.find(x => x[0] === (d.repeat || 'none'))[1]) + NS.sf(openRep ? 'chevron-up' : 'chevron-down', { size: 15, color: 'var(--ipados-label3)', weight: 2.4 }) + '</span></button>' +
                (openRep ? '<div class="ef-chips">' + REP.map(x => '<button data-rep="' + x[0] + '" class="' + (d.repeat === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' : '') +
                '<div class="ef-r"><span>日历</span><span class="ef-cals">' + CALS.map(c => '<button data-cal="' + c.n + '" class="' + (d.calendar === c.n ? 'on' : '') + '" style="--c:' + c.c + '"><i></i>' + c.n + '</button>').join('') + '</span></div>' +
                '<div class="ef-r"><span>提醒</span><select class="ef-al">' + ALERTS.map(a => '<option value="' + a[0] + '"' + (+d.alert === a[0] ? ' selected' : '') + '>' + a[1] + '</option>').join('') + '</select></div></div>' +
                '<div class="ef-g"><textarea class="ef-notes" placeholder="备注" rows="4">' + U.esc(d.notes || '') + '</textarea></div>' +
                (isNew ? '' : '<div class="ef-g"><button class="ef-r ef-del">删除事件</button></div>') + '</div>';
              host.scrollTop = keep;
              U.q('.ef-tg', host).appendChild(ui.toggle(d.allDay, v => { d.allDay = v; if (v) { d.start = sod(d.start); d.end = d.start + DAY; } else { d.start = at(d.start, 9); d.end = d.start + 36e5; } draw(); }).el);
              const bind = (sel, ev2, fn) => { const el = U.q(sel, host); if (el) el.addEventListener(ev2, fn); };
              bind('.ef-title', 'input', e => { d.title = e.target.value; }); bind('.ef-loc', 'input', e => { d.loc = e.target.value; }); bind('.ef-notes', 'input', e => { d.notes = e.target.value; });
              bind('.ef-s', 'change', e => { const v = fromLocal(e.target.value, d.allDay); if (isNaN(v)) return; const dur = d.end - d.start; d.start = v; if (d.end <= d.start) d.end = d.start + Math.max(dur, d.allDay ? DAY : 36e5); draw(); });
              bind('.ef-e', 'change', e => { const v = fromLocal(e.target.value, d.allDay); if (isNaN(v)) return; d.end = d.allDay ? v + DAY : v; draw(); });
              bind('.ef-al', 'change', e => { d.alert = +e.target.value; });
              bind('.ef-rep', 'click', () => { openRep = !openRep; draw(); });
              bind('.ef-del', 'click', () => {
                const doDel = () => { events = events.filter(x => x.id !== d.id); persist(); sh.close(); paint(); };
                if (d.repeat && d.repeat !== 'none') api.alert({ title: '删除重复事件', message: '这是一个重复事件，将删除其所有重复。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除所有', style: 'destructive', onTap: doDel }] }); else doDel();
              });
              U.qa('[data-rep]', host).forEach(b => b.addEventListener('click', () => { d.repeat = b.getAttribute('data-rep'); openRep = false; draw(); }));
              U.qa('[data-cal]', host).forEach(b => b.addEventListener('click', () => { d.calendar = b.getAttribute('data-cal'); draw(); }));
            };
            draw();
          }
        });
      }

      /* ---------- 搜索 ---------- */
      function paintSearch() {
        sbar.classList.toggle('on', searching);
        if (!searching) { sbar.innerHTML = ''; return; }
        sbar.innerHTML = '<div class="sb-in"><input placeholder="搜索事件标题、地点、备注" autofocus><button class="sb-x">取消</button></div><div class="sb-res"></div>';
        const inp = U.q('input', sbar), res = U.q('.sb-res', sbar);
        const draw = () => {
          const q = inp.value.trim().toLowerCase();
          if (!q) { res.innerHTML = ''; return; }
          const list = events.filter(e => (e.title + ' ' + (e.loc || '') + ' ' + (e.notes || '')).toLowerCase().indexOf(q) >= 0).sort((a, b) => Math.abs(a.start - Date.now()) - Math.abs(b.start - Date.now())).slice(0, 40);
          res.innerHTML = list.length ? list.map(e => { const dd = new Date(e.start); return '<button class="sb-r" data-id="' + e.id + '"><i style="background:' + (e.color || calColor(e.calendar)) + '"></i><span><b>' + U.esc(e.title) + '</b><small>' + dd.getFullYear() + '年' + (dd.getMonth() + 1) + '月' + dd.getDate() + '日 ' + (e.allDay ? '全天' : hhmm(e.start) + ' – ' + hhmm(e.end)) + (e.loc ? ' · ' + U.esc(e.loc) : '') + '</small></span></button>'; }).join('') : '<div class="sb-none">没有找到匹配的事件</div>';
        };
        inp.addEventListener('input', draw); setTimeout(() => inp.focus(), 50);
        U.q('.sb-x', sbar).addEventListener('click', () => { searching = false; paintSearch(); });
        U.on(res, 'click', '.sb-r', (e, b) => { const ev = byId(b.getAttribute('data-id')); searching = false; paintSearch(); if (ev) { goto(ev.start, 'day'); editEvent(ev); } });
      }

      /* ---------- 到点提醒 ---------- */
      let lastCheck = Date.now();
      api.interval(() => {
        const now = Date.now(), from = lastCheck; lastCheck = now;
        events.forEach(e => {
          if (e.alert == null || +e.alert < 0) return;
          expand(e, from, now + 7 * 864e5).forEach(o => {
            const trig = o.s - e.alert * 60000;
            if (trig > from && trig <= now) api.notify({ title: e.title, body: (e.allDay ? '今天全天' : hhmm(o.s) + ' 开始') + (e.loc ? ' · ' + e.loc : ''), params: { date: o.s } });
          });
        });
      }, 15000);
      api.interval(() => { if (api.isActive() && (mode === 'day' || mode === 'week')) { const n = body.querySelector('.tg-now'); if (n) n.style.top = ((Date.now() - sod(Date.now())) / 36e5 * PX).toFixed(1) + 'px'; } }, 30000);
      api.on('widgets-changed', () => { const ev = sys.store.get('app.calendar.events', null); if (ev && JSON.stringify(ev) !== JSON.stringify(events)) { events = ev; paint(); } });

      paint();
      return {
        onShow(p) {
          const ev = sys.store.get('app.calendar.events', null); if (ev) events = ev;
          if (p && p.date != null) { const t = typeof p.date === 'number' ? p.date : isNaN(+p.date) ? Date.parse(p.date) : +p.date; if (!isNaN(t)) { cur = sod(t); miniMonth = cur; mode = 'day'; } }
          paint();
        },
        onTheme() {}
      };
    }
  });
})();
