/* ===========================================================
   iOS · 日历（一）：数据模型、农历、节假日、重复规则、NS.calendarEvents(date) 导出
   存储：api.store 'events'（= OSSim.store.ns('ios') 的 'app.calendar.events'）、'hidden'（隐藏的日历 id）
   事件：{ id, title, location, start(ms), end(ms), allDay, cal, repeat:'none'|'day'|'week'|'biweek'|'month'|'year', alert, notes, url, ex:[dayKey] }
   本文件由多个独立 IIFE 块组成，靠 NS.calParts 互相引用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const CP = NS.calParts = NS.calParts || {};

  CP.CALS = [
    { id: 'work', name: '工作', color: '#1badf8', group: 'iCloud' },
    { id: 'home', name: '家庭', color: '#63da38', group: 'iCloud' },
    { id: 'personal', name: '个人', color: '#ff9500', group: 'iCloud' },
    { id: 'study', name: '学习', color: '#cc73e1', group: 'iCloud' },
    { id: 'birthday', name: '生日', color: '#a2845e', group: '其他' },
    { id: 'holiday', name: '中国节假日', color: '#ff2968', group: '其他', ro: true }
  ];
  CP.cal = id => CP.CALS.find(c => c.id === id) || CP.CALS[0];
  CP.REPEAT = [['none', '永不'], ['day', '每天'], ['week', '每周'], ['biweek', '每两周'], ['month', '每月'], ['year', '每年']];
  CP.ALERT = [[-1, '无'], [0, '日程发生时'], [5, '5 分钟前'], [15, '15 分钟前'], [30, '30 分钟前'], [60, '1 小时前'], [120, '2 小时前'], [1440, '1 天前']];
  CP.WD = ['日', '一', '二', '三', '四', '五', '六'];
  const DAY = 864e5;
  CP.DAY = DAY;

  /* ---------- 日期小工具 ---------- */
  const d0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const key = d => { d = new Date(d); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const same = (a, b) => key(a) === key(b);
  const hm = d => { d = new Date(d); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
  Object.assign(CP, { d0, addDays, key, same, hm });
  CP.fmtDate = d => { d = new Date(d); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
  CP.fmtDateW = d => CP.fmtDate(d) + ' ' + U.WD_L[new Date(d).getDay()];
  CP.fmtMD = d => { d = new Date(d); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; };

  /* ---------- 农历（Intl 中国历） ---------- */
  let LF = null;
  try { LF = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }); } catch (e) { LF = null; }
  const LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  const lcache = new Map();
  CP.lunar = function (d) {
    const k = key(d);
    let v = lcache.get(k);
    if (v) return v;
    v = { m: '', d: 0, text: '' };
    if (LF) {
      try {
        const parts = LF.formatToParts(new Date(d));
        let m = (parts.find(p => p.type === 'month') || {}).value || '';
        const dd = +((parts.find(p => p.type === 'day') || {}).value || 0);
        m = m.replace(/^十一月$/, '冬月').replace(/^闰十一月$/, '闰冬月');
        v = { m, d: dd, text: dd === 1 ? m : LD[dd] || '' };
      } catch (e) {}
    }
    lcache.set(k, v);
    return v;
  };
  /* ---------- 节日 ---------- */
  const SOLAR = { '1-1': '元旦', '2-14': '情人节', '3-8': '妇女节', '3-12': '植树节', '5-1': '劳动节', '5-4': '青年节', '6-1': '儿童节', '7-1': '建党节', '8-1': '建军节', '9-10': '教师节', '10-1': '国庆节', '12-24': '平安夜', '12-25': '圣诞节' };
  const LUNAR = { '正月-1': '春节', '正月-15': '元宵节', '二月-2': '龙抬头', '五月-5': '端午节', '七月-7': '七夕节', '七月-15': '中元节', '八月-15': '中秋节', '九月-9': '重阳节', '腊月-8': '腊八节', '腊月-23': '小年' };
  const QM = { 2024: 4, 2025: 4, 2026: 5, 2027: 5, 2028: 4, 2029: 4, 2030: 5, 2031: 5 };
  const fcache = new Map();
  CP.festival = function (d) {
    d = new Date(d);
    const k = key(d);
    if (fcache.has(k)) return fcache.get(k);
    let r = SOLAR[(d.getMonth() + 1) + '-' + d.getDate()] || '';
    if (!r && d.getMonth() === 3 && d.getDate() === (QM[d.getFullYear()] || (d.getFullYear() % 4 < 2 ? 4 : 5))) r = '清明节';
    if (!r) { const l = CP.lunar(d); r = LUNAR[l.m + '-' + l.d] || ''; }
    if (!r) { const t = CP.lunar(addDays(d, 1)); if (t.m === '正月' && t.d === 1) r = '除夕'; }
    fcache.set(k, r);
    return r;
  };
  /* 法定假日"休"（简化：元旦、清明、端午、中秋各一天；春节除夕起 8 天；劳动节 5 天；国庆 7 天） */
  CP.offDay = function (d) {
    d = new Date(d);
    const f = CP.festival(d);
    if (['元旦', '清明节', '端午节', '中秋节', '除夕'].indexOf(f) >= 0) return true;
    const m = d.getMonth() + 1, dd = d.getDate();
    if ((m === 5 && dd <= 5) || (m === 10 && dd <= 7)) return true;
    for (let i = 0; i < 7; i++) { const l = CP.lunar(addDays(d, -i)); if (l.m === '正月' && l.d === 1) return true; }
    return false;
  };

  /* ---------- 种子事件（相对今天，保证今天/明天有事） ---------- */
  CP.seed = function () {
    const t = d0(new Date());
    const D = (off, h, m) => { const x = addDays(t, off); x.setHours(h || 0, m || 0, 0, 0); return x.getTime(); };
    const wd = t.getDay(), yoga = -((wd + 5) % 7);
    return [
      { id: 's1', title: '晨跑', location: '滨江公园', start: D(0, 7, 0), end: D(0, 7, 45), cal: 'personal', repeat: 'none', alert: -1 },
      { id: 's2', title: '和小林吃午饭', location: '巷口面馆', start: D(0, 12, 0), end: D(0, 13, 0), cal: 'home', repeat: 'none', alert: 15 },
      { id: 's3', title: '产品评审会', location: '2 号会议室', start: D(0, 14, 0), end: D(0, 15, 30), cal: 'work', repeat: 'none', alert: 15, notes: '带上新版原型和测试报告。' },
      { id: 's4', title: '健身', location: '动力健身', start: D(0, 19, 0), end: D(0, 20, 0), cal: 'personal', repeat: 'none', alert: 30 },
      { id: 's5', title: '项目周会', location: '3 号会议室', start: D(1, 10, 0), end: D(1, 11, 0), cal: 'work', repeat: 'week', alert: 15 },
      { id: 's6', title: '看牙医', location: '云川口腔诊所', start: D(1, 16, 30), end: D(1, 17, 15), cal: 'personal', repeat: 'none', alert: 60 },
      { id: 's7', title: '季度复盘', location: '大会议室', start: D(3, 9, 30), end: D(3, 11, 30), cal: 'work', repeat: 'none', alert: 15 },
      { id: 's8', title: '妈妈生日', start: D(5), end: D(6), allDay: true, cal: 'birthday', repeat: 'year', alert: 1440 },
      { id: 's9', title: '瑜伽课', location: '一隅瑜伽馆', start: D(yoga, 18, 30), end: D(yoga, 19, 30), cal: 'personal', repeat: 'week', alert: 30 },
      { id: 's10', title: '英语课', start: D(2, 20, 0), end: D(2, 21, 0), cal: 'study', repeat: 'week', alert: 15 },
      { id: 's11', title: '飞往上海', location: '云川机场 T2', start: D(9, 8, 15), end: D(9, 10, 30), cal: 'work', repeat: 'none', alert: 120 },
      { id: 's12', title: '家庭聚餐', location: '外婆的老房子', start: D(-4, 18, 0), end: D(-4, 20, 30), cal: 'home', repeat: 'none', alert: -1 },
      { id: 's13', title: '读书会', location: '城市书房', start: D(-9, 15, 0), end: D(-9, 17, 0), cal: 'study', repeat: 'none', alert: -1 },
      { id: 's14', title: '交房租', start: D(12), end: D(13), allDay: true, cal: 'home', repeat: 'month', alert: 1440 },
      { id: 's15', title: '团队团建', location: '西山森林公园', start: D(15), end: D(17), allDay: true, cal: 'work', repeat: 'none', alert: -1 },
      { id: 's16', title: '设计周报', start: D(4, 16, 0), end: D(4, 17, 0), cal: 'work', repeat: 'week', alert: -1 },
      { id: 's17', title: '牙套复查', start: D(22, 9, 0), end: D(22, 9, 30), cal: 'personal', repeat: 'none', alert: 60 },
      { id: 's18', title: '同学聚会', location: '老街火锅', start: D(-16, 18, 30), end: D(-16, 21, 0), cal: 'personal', repeat: 'none', alert: -1 }
    ];
  };
  const STORE_KEY = 'app.calendar.events';
  CP.load = () => OSSim.store.ns('ios').get(STORE_KEY, null) || CP.seed();
  CP.hidden = () => OSSim.store.ns('ios').get('app.calendar.hidden', []) || [];

  /* ---------- 某天的发生（含重复、跨天、节假日） ---------- */
  CP.occOnDay = function (events, day, opt) {
    opt = opt || {};
    const ds = d0(day).getTime(), de = ds + DAY, hidden = opt.hidden || [];
    const out = [];
    events.forEach(ev => {
      if (hidden.indexOf(ev.cal) >= 0) return;
      const dur = Math.max(0, ev.end - ev.start);
      let st = ev.start;
      const rep = ev.repeat || 'none';
      if (rep !== 'none') {
        const s0 = new Date(ev.start), base = d0(s0).getTime();
        if (ds < base) return;
        const dd = new Date(ds);
        let ok = false;
        if (rep === 'day') ok = true;
        else if (rep === 'week') ok = dd.getDay() === s0.getDay();
        else if (rep === 'biweek') ok = dd.getDay() === s0.getDay() && Math.round((ds - base) / DAY) % 14 === 0;
        else if (rep === 'month') ok = dd.getDate() === s0.getDate();
        else if (rep === 'year') ok = dd.getDate() === s0.getDate() && dd.getMonth() === s0.getMonth();
        if (!ok) return;
        if (ev.ex && ev.ex.indexOf(key(dd)) >= 0) return;
        const x = new Date(ds); x.setHours(s0.getHours(), s0.getMinutes(), 0, 0); st = x.getTime();
      }
      const en = st + dur;
      if (st < de && (en > ds || st >= ds)) out.push({ ev, start: st, end: en, allDay: !!ev.allDay });
    });
    if (hidden.indexOf('holiday') < 0 && !opt.noHoliday) {
      const f = CP.festival(day);
      if (f) out.push({ ev: { id: 'hol-' + key(day), title: f, cal: 'holiday', allDay: true, ro: true }, start: ds, end: de, allDay: true });
    }
    out.sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start) || ((b.end - b.start) - (a.end - a.start)));
    return out;
  };

  /* ---------- 导出给主屏/今天视图的日历小组件 ---------- */
  NS.calendarEvents = function (date) {
    const day = date ? new Date(date) : new Date();
    let events;
    try { events = CP.load(); } catch (e) { events = CP.seed(); }
    return CP.occOnDay(events, day, { hidden: CP.hidden() }).map(o => ({
      title: o.ev.title, start: new Date(o.start), end: new Date(o.end), color: CP.cal(o.ev.cal).color, allDay: o.allDay, location: o.ev.location || '', id: o.ev.id
    }));
  };

  /* ---------- 图标 ---------- */
  NS.sfDefine('cal-list', 'r:3.5,3.5,17,9,2.2|s:M4 16h16M4 20h16');
  NS.sfDefine('cal-inbox', 's:M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5zM3.5 13.5h5a3.5 3.5 0 0 0 7 0h5');
  NS.sfDefine('cal-repeat', 's:M4 11V9.5A3 3 0 0 1 7 6.5h13M17 3.5l3 3-3 3|s:M20 13v1.5a3 3 0 0 1-3 3H4M7 20.5l-3-3 3-3');
})();

/* ===========================================================
   iOS · 日历（二）：应用外壳——导航栏、视图栈（年 → 月 → 日 → 详情）、底部工具栏、年视图、月视图
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const CP = NS.calParts;
  const sf = (n, o) => NS.sf(n, o);

  NS.defineApp({
    id: 'calendar', name: '日历', icon: 'calendar', category: 'productivity', statusBar: 'auto',
    shortcuts: [{ title: '添加日程', icon: 'plus', action: 'add' }, { title: '今天', icon: 'calendar-today', action: 'today' }],
    render(view, api) {
      const C = { api, CP, events: api.store.get('events', null) || CP.seed(), hidden: api.store.get('hidden', []), stack: [] };
      C.save = () => { api.store.set('events', C.events); C.refresh(); };
      C.saveHidden = () => { api.store.set('hidden', C.hidden); C.refresh(); };
      C.occ = (day, o) => CP.occOnDay(C.events, day, Object.assign({ hidden: C.hidden }, o || {}));
      const root = U.h('<div class="cal"><div class="cal-stage"></div>' +
        '<div class="cal-bar"><div class="cal-bar-row"><div class="cal-bar-l"></div><div class="cal-bar-t"></div><div class="cal-bar-r"></div></div></div>' +
        '<div class="cal-tb"><button class="ios-btn" data-t="today">今天</button><button class="ios-btn" data-t="cals">日历</button><button class="ios-btn" data-t="inbox">收件箱</button></div></div>');
      view.appendChild(root);
      C.root = root;
      const stage = U.q('.cal-stage', root), bar = U.q('.cal-bar', root), tb = U.q('.cal-tb', root);
      const barL = U.q('.cal-bar-l', root), barT = U.q('.cal-bar-t', root), barR = U.q('.cal-bar-r', root);

      /* ---------- 导航栏 ---------- */
      function paintBar(v) {
        const b = v.bar();
        barL.innerHTML = b.back ? '<button class="ios-btn cal-back">' + sf('chevron-left', { size: 23, weight: 2.7 }) + '<span>' + U.esc(b.back) + '</span></button>' : '';
        if (b.back) U.q('.cal-back', barL).addEventListener('click', () => C.pop());
        barT.textContent = b.title || '';
        barR.innerHTML = (b.right || []).map((r, i) => '<button class="ios-btn cal-bbtn' + (r.text ? ' is-text' : '') + (r.on ? ' on' : '') + '" data-i="' + i + '">' + (r.icon ? sf(r.icon, { size: r.size || 22, weight: 1.9 }) : U.esc(r.text)) + '</button>').join('');
        U.qa('.cal-bbtn', barR).forEach(el => el.addEventListener('click', e => { const r = b.right[+el.getAttribute('data-i')]; r.onTap && r.onTap(e, el); }));
        root.classList.toggle('cal-no-tb', !!b.noToolbar);
        bar.classList.toggle('cal-bar-plain', !!b.plain);
      }
      C.paintBar = () => { const v = C.top(); if (v) paintBar(v); };
      C.std = extra => (extra || []).concat([{ icon: 'magnifyingglass', onTap: () => C.openSearch() }, { icon: 'plus', size: 24, onTap: () => C.newEvent() }]);

      /* ---------- 视图栈（推入/返回带跟手滑动） ---------- */
      C.top = () => C.stack[C.stack.length - 1];
      let busy = false;
      const setX = (v, x, under) => {
        if (!v) return;
        v.el.style.transform = x ? 'translate3d(' + (under ? -x * 0.3 : x) + 'px,0,0)' : '';
        v.el.classList.toggle('cal-moving', !!x && !under);
      };
      C.push = function (v, o) {
        o = o || {};
        const prev = C.top();
        C.stack.push(v);
        stage.appendChild(v.el);
        v.render && v.render();
        paintBar(v);
        if (!prev || o.animated === false) { v.onShow && v.onShow(); return; }
        busy = true;
        const w = api.screen.w;
        prev.el.classList.remove('cal-hidden');
        NS.spring({ from: 1, to: 0, response: 0.44, damping: 1, onUpdate: p => { setX(v, p * w); setX(prev, (1 - p) * w, true); } }).promise.then(() => {
          busy = false; setX(v, 0); prev.el.classList.add('cal-hidden'); prev.el.style.transform = '';
        });
        v.onShow && v.onShow();
      };
      C.pop = function (o) {
        o = o || {};
        if (busy || C.stack.length < 2) return;
        const v = C.stack.pop(), prev = C.top();
        prev.el.classList.remove('cal-hidden');
        prev.render && prev.dirty && (prev.dirty = false, prev.render());
        paintBar(prev);
        prev.onShow && prev.onShow(true);
        busy = true;
        const w = api.screen.w, x0 = (o.fromX || 0) / w;
        NS.spring({ from: x0, to: 1, velocity: (o.v || 0) / w, response: 0.42, damping: 1, onUpdate: p => { setX(v, p * w); setX(prev, (1 - p) * w, true); } }).promise.then(() => {
          busy = false; v.el.remove(); v.onHide && v.onHide(); prev.el.style.transform = '';
        });
      };
      C.popTo = function (name) { while (C.stack.length > 1 && C.top().name !== name) { if (C.stack[C.stack.length - 2].name === name) return C.pop(); const v = C.stack.splice(C.stack.length - 2, 1)[0]; v.el.remove(); } };
      api.pan(stage, {
        axis: 'x', dir: 'right',
        filter: (e, p) => C.stack.length > 1 && !busy && p.sx < 26,
        start() { C.stack[C.stack.length - 2].el.classList.remove('cal-hidden'); },
        move(p) { const x = Math.max(0, p.dx); setX(C.top(), x); setX(C.stack[C.stack.length - 2], api.screen.w - x, true); },
        end(p) {
          const x = Math.max(0, p.dx), w = api.screen.w;
          if (x > w * 0.4 || p.vx > 500) C.pop({ fromX: x, v: p.vx });
          else { const v = C.top(), prev = C.stack[C.stack.length - 2]; NS.spring({ from: x / w, to: 0, response: 0.4, damping: 1, onUpdate: q => { setX(v, q * w); setX(prev, (1 - q) * w, true); } }).promise.then(() => prev.el.classList.add('cal-hidden')); }
        }
      });
      C.refresh = function () { C.stack.forEach(v => { if (v === C.top()) v.render && v.render(true); else v.dirty = true; }); };

      /* ---------- 底部工具栏 ---------- */
      U.on(tb, 'click', 'button', (e, b) => {
        const t = b.getAttribute('data-t');
        if (t === 'today') { const v = C.top(); v.today ? v.today() : null; }
        if (t === 'cals') C.openCals();
        if (t === 'inbox') C.openInbox();
      });

      /* ---------- 年视图 ---------- */
      const yearV = { name: 'year', el: U.h('<div class="cal-v cal-year ios-scroll"><div class="cy-in"></div></div>'), years: [] };
      yearV.bar = () => ({ right: C.std() });
      function miniMonth(y, m) {
        const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), now = new Date();
        const cur = now.getFullYear() === y && now.getMonth() === m;
        let h = '<div class="cy-m" data-ym="' + y + '-' + m + '"><b' + (cur ? ' class="cur"' : '') + '>' + (m + 1) + '月</b><div class="cy-days">';
        for (let i = 0; i < first.getDay(); i++) h += '<i></i>';
        for (let d = 1; d <= n; d++) h += '<i' + (cur && d === now.getDate() ? ' class="td"' : '') + '>' + d + '</i>';
        return h + '</div></div>';
      }
      yearV.render = function () {
        const Y = new Date().getFullYear(), inn = U.q('.cy-in', yearV.el);
        let h = '';
        for (let y = Y - 2; y <= Y + 2; y++) {
          h += '<section class="cy-y" data-y="' + y + '"><h1 class="' + (y === Y ? 'cur' : '') + '">' + y + '年</h1><div class="cy-grid">';
          for (let m = 0; m < 12; m++) h += miniMonth(y, m);
          h += '</div></section>';
        }
        inn.innerHTML = h;
      };
      yearV.scrollYear = (y, smooth) => { const s = U.q('[data-y="' + y + '"]', yearV.el); if (s) { const t = s.offsetTop - api.screen.sat - 44; if (smooth) yearV.el.scrollTo({ top: t, behavior: 'smooth' }); else yearV.el.scrollTop = t; } };
      yearV.today = () => yearV.scrollYear(new Date().getFullYear(), true);
      yearV.onShow = back => { if (!back) requestAnimationFrame(() => yearV.scrollYear(new Date().getFullYear())); };
      U.on(yearV.el, 'click', '.cy-m', (e, el) => {
        const [y, m] = el.getAttribute('data-ym').split('-').map(Number);
        C.push(monthV); monthV.goMonth(y, m);
      });

      /* ---------- 月视图（连续滚动） ---------- */
      const monthV = { name: 'month', el: U.h('<div class="cal-v cal-month"><div class="cm-wk">' + CP.WD.map((w, i) => '<span' + (i === 0 || i === 6 ? ' class="we"' : '') + '>' + w + '</span>').join('') + '</div><div class="cm-scroll ios-scroll"><div class="cm-in"></div></div></div>'), from: 0, to: 0, year: 0 };
      const msc = U.q('.cm-scroll', monthV.el), min = U.q('.cm-in', monthV.el);
      monthV.bar = () => ({ back: (monthV.year || new Date().getFullYear()) + '年', right: C.std([{ icon: 'cal-list', size: 22, onTap: () => C.push(C.listView()) }]) });
      function monthHTML(idx) {
        const base = new Date(), y0 = base.getFullYear(), m0 = base.getMonth();
        const d1 = new Date(y0, m0 + idx, 1), y = d1.getFullYear(), m = d1.getMonth();
        const n = new Date(y, m + 1, 0).getDate(), off = d1.getDay(), today = new Date();
        const cur = y === today.getFullYear() && m === today.getMonth();
        let h = '<section class="cm-mon" data-ym="' + y + '-' + m + '" data-i="' + idx + '"><div class="cm-mt"><span class="' + (cur ? 'cur' : '') + '" style="grid-column:' + (off + 1) + '">' + (m + 1) + '月</span></div><div class="cm-grid">';
        for (let i = 0; i < off; i++) h += '<div class="cm-e"></div>';
        for (let d = 1; d <= n; d++) {
          const day = new Date(y, m, d), wd = day.getDay();
          const occ = C.occ(day, { noHoliday: true }).length;
          const fest = CP.festival(day), lun = CP.lunar(day).text;
          const isT = CP.same(day, today);
          h += '<div class="cm-d' + (wd === 0 || wd === 6 ? ' we' : '') + (isT ? ' td' : '') + '" data-k="' + y + '-' + m + '-' + d + '"><span class="n">' + d + '</span>' +
            '<span class="l' + (fest ? ' f' : '') + '">' + U.esc(fest || lun) + '</span><span class="dots">' + (occ ? '<i></i>'.repeat(Math.min(3, occ)) : '') + '</span></div>';
        }
        return h + '</div></section>';
      }
      monthV.render = function () {
        if (!monthV.to) { monthV.from = -14; monthV.to = 14; }
        let h = ''; for (let i = monthV.from; i <= monthV.to; i++) h += monthHTML(i);
        const st = msc.scrollTop;
        min.innerHTML = h;
        msc.scrollTop = st;
      };
      const mpad = () => (parseFloat(getComputedStyle(msc).paddingTop) || 125) - 2;
      monthV.goMonth = function (y, m, smooth) {
        const now = new Date(), idx = (y - now.getFullYear()) * 12 + (m - now.getMonth());
        if (idx < monthV.from + 2) { monthV.from = idx - 6; monthV.render(); }
        if (idx > monthV.to - 2) { monthV.to = idx + 6; monthV.render(); }
        const s = U.q('[data-i="' + idx + '"]', min);
        if (s) { const t = s.offsetTop - mpad(); if (smooth) msc.scrollTo({ top: t, behavior: 'smooth' }); else msc.scrollTop = t; }
        monthV.year = y; C.top() === monthV && C.paintBar();
      };
      monthV.today = () => { const n = new Date(); monthV.goMonth(n.getFullYear(), n.getMonth(), true); };
      let extending = false;
      msc.addEventListener('scroll', () => {
        const st = msc.scrollTop;
        // 当前年份（导航栏返回按钮）
        const secs = min.children;
        let y = monthV.year;
        for (let i = 0; i < secs.length; i++) { if (secs[i].offsetTop + secs[i].offsetHeight * 0.5 > st) { y = +secs[i].getAttribute('data-ym').split('-')[0]; break; } }
        if (y !== monthV.year) { monthV.year = y; if (C.top() === monthV) C.paintBar(); }
        if (extending || !monthV.ready) return;
        if (st < 500) {
          extending = true;
          const h0 = min.scrollHeight; let h = '';
          for (let i = monthV.from - 12; i < monthV.from; i++) h += monthHTML(i);
          monthV.from -= 12; min.insertAdjacentHTML('afterbegin', h);
          msc.scrollTop = st + (min.scrollHeight - h0);
          extending = false;
        } else if (st + msc.clientHeight > min.scrollHeight - 500) {
          extending = true; let h = '';
          for (let i = monthV.to + 1; i <= monthV.to + 12; i++) h += monthHTML(i);
          monthV.to += 12; min.insertAdjacentHTML('beforeend', h); extending = false;
        }
      }, { passive: true });
      U.on(min, 'click', '.cm-d', (e, el) => {
        const [y, m, d] = el.getAttribute('data-k').split('-').map(Number);
        el.classList.add('tap'); setTimeout(() => el.classList.remove('tap'), 300);
        C.openDay(new Date(y, m, d));
      });
      C.yearV = yearV; C.monthV = monthV;

      /* ---------- 后续块：日视图、列表、详情、编辑、日历/收件箱/搜索 ---------- */
      CP.dayParts(C);
      CP.editParts(C);
      C.push(yearV, { animated: false });
      C.push(monthV, { animated: false });
      yearV.el.classList.add('cal-hidden');
      (function initPos(n) {
        const now = new Date(); monthV.goMonth(now.getFullYear(), now.getMonth());
        const s = U.q('[data-i="0"]', min);
        if ((s && s.offsetTop > 0 && Math.abs(msc.scrollTop - (s.offsetTop - mpad())) < 2) || n > 60) { setTimeout(() => { monthV.ready = true; }, 150); return; }
        setTimeout(() => initPos(n + 1), 50);
      })(0);
      api.on('minute', () => { const v = C.top(); v && v.tick && v.tick(); });
      return {
        onShow(params) { if (params && params.date) C.openDay(new Date(params.date)); },
        onAction(a) { if (a === 'add') C.newEvent(); if (a === 'today') { C.popTo('month'); setTimeout(() => C.openDay(new Date()), 50); } }
      };
    }
  });
})();

/* ===========================================================
   iOS · 日历（三）：日视图（周条左右滑切周、0–24 时时间轴、当前时间红线、事件色块）、列表视图、事件详情
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const CP = NS.calParts;
  const sf = (n, o) => NS.sf(n, o);
  const HH = 50; // 每小时像素

  CP.dayParts = function (C) {
    const { api } = C;
    const dayV = { name: 'day', date: CP.d0(new Date()) };
    dayV.el = U.h('<div class="cal-v cal-day"><div class="cd-head"><div class="cd-wk">' + CP.WD.map((w, i) => '<span' + (i === 0 || i === 6 ? ' class="we"' : '') + '>' + w + '</span>').join('') + '</div>' +
      '<div class="cd-strip"><div class="cd-track"></div></div><div class="cd-label"></div></div>' +
      '<div class="cd-allday"></div><div class="cd-body"><div class="cd-tl ios-scroll"><div class="cd-tl-in"><div class="cd-hours"></div><div class="cd-evs"></div><div class="cd-now"><b></b><i></i></div></div></div></div></div>');
    const track = U.q('.cd-track', dayV.el), strip = U.q('.cd-strip', dayV.el), label = U.q('.cd-label', dayV.el), allday = U.q('.cd-allday', dayV.el);
    const tl = U.q('.cd-tl', dayV.el), tlIn = U.q('.cd-tl-in', dayV.el), evs = U.q('.cd-evs', dayV.el), nowEl = U.q('.cd-now', dayV.el), hoursEl = U.q('.cd-hours', dayV.el);
    let h = '';
    for (let i = 0; i <= 24; i++) h += '<div class="cd-h" style="top:' + (i * HH) + 'px"><span>' + U.pad(i % 24 === 0 && i ? 0 : i) + ':00</span><i></i></div>';
    hoursEl.innerHTML = h;
    tlIn.style.height = (24 * HH + 24) + 'px';
    dayV.bar = () => ({ back: (dayV.date.getMonth() + 1) + '月', right: C.std([{ icon: 'cal-list', size: 22, onTap: () => C.push(C.listView()) }]) });

    function weekHTML(start) {
      let s = '<div class="cd-week">';
      const today = new Date();
      for (let i = 0; i < 7; i++) {
        const d = CP.addDays(start, i), sel = CP.same(d, dayV.date), td = CP.same(d, today);
        s += '<button class="cd-dn' + (sel ? ' sel' : '') + (td ? ' td' : '') + (i === 0 || i === 6 ? ' we' : '') + '" data-k="' + CP.key(d) + '"><span>' + d.getDate() + '</span></button>';
      }
      return s + '</div>';
    }
    function paintStrip() {
      const ws = CP.addDays(dayV.date, -dayV.date.getDay());
      track.innerHTML = weekHTML(CP.addDays(ws, -7)) + weekHTML(ws) + weekHTML(CP.addDays(ws, 7));
      track.style.transform = 'translate3d(-33.3333%,0,0)';
      const l = CP.lunar(dayV.date), f = CP.festival(dayV.date);
      label.textContent = CP.fmtDateW(dayV.date) + '  农历' + (l.m || '') + (l.d === 1 ? '初一' : l.text) + (f ? ' · ' + f : '');
    }
    function layout(items) {
      const groups = []; let cur = [], end = -1;
      items.forEach(it => { if (cur.length && it.start >= end) { groups.push(cur); cur = []; end = -1; } cur.push(it); end = Math.max(end, it.end); });
      if (cur.length) groups.push(cur);
      groups.forEach(g => {
        const cols = [];
        g.forEach(it => { let c = cols.findIndex(e => e <= it.start); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = it.end; it.col = c; });
        g.forEach(it => { it.n = cols.length; });
      });
      return items;
    }
    function paintDay() {
      const ds = CP.d0(dayV.date).getTime();
      const occ = C.occ(dayV.date);
      const ad = occ.filter(o => o.allDay), timed = occ.filter(o => !o.allDay);
      allday.innerHTML = ad.length ? '<span class="cd-adl">全天</span><div class="cd-adlist">' + ad.map((o, i) => {
        const c = CP.cal(o.ev.cal).color;
        return '<button class="cd-adev" data-i="' + i + '" style="--ec:' + c + '">' + U.esc(o.ev.title) + '</button>';
      }).join('') + '</div>' : '';
      allday.classList.toggle('on', !!ad.length);
      allday._occ = ad;
      layout(timed.map(o => Object.assign(o, { s2: Math.max(o.start, ds), e2: Math.min(o.end, ds + CP.DAY) })).map(o => Object.assign(o, { start: o.s2, end: Math.max(o.e2, o.s2 + 20 * 60000) })));
      evs.innerHTML = timed.map((o, i) => {
        const c = CP.cal(o.ev.cal).color, top = (o.start - ds) / 36e5 * HH, ht = Math.max(22, (o.end - o.start) / 36e5 * HH) - 2;
        const short = ht < 38;
        return '<div class="cd-ev' + (short ? ' short' : '') + '" data-i="' + i + '" style="--ec:' + c + ';top:' + top + 'px;height:' + ht + 'px;left:calc(' + (o.col / o.n * 100) + '% + 1px);width:calc(' + (100 / o.n) + '% - 3px)">' +
          '<b>' + U.esc(o.ev.title) + '</b>' + (short ? '' : '<span>' + (o.ev.location ? U.esc(o.ev.location) : CP.hm(o.ev.start) + ' – ' + CP.hm(o.ev.end)) + '</span>') + '</div>';
      }).join('');
      evs._occ = timed;
      paintNow();
    }
    function paintNow() {
      const now = new Date(), isT = CP.same(now, dayV.date);
      nowEl.style.display = isT ? '' : 'none';
      const y = (now.getHours() + now.getMinutes() / 60) * HH;
      nowEl.style.top = y + 'px';
      U.q('b', nowEl).textContent = CP.hm(now);
      U.qa('.cd-h', hoursEl).forEach((el, i) => el.classList.toggle('hid', isT && Math.abs(i * HH - y) < 13));
    }
    dayV.render = () => { paintStrip(); paintDay(); };
    dayV.tick = paintNow;
    dayV.setDate = function (d, dir) {
      const prevWeek = CP.addDays(dayV.date, -dayV.date.getDay()).getTime();
      dayV.date = CP.d0(d);
      paintStrip(); paintDay();
      C.paintBar();
      if (dir) {
        tlIn.animate([{ transform: 'translateX(' + (dir * 40) + 'px)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      } else if (CP.addDays(dayV.date, -dayV.date.getDay()).getTime() !== prevWeek) { /* 换周时周条已重绘 */ }
    };
    dayV.today = () => { const t = CP.d0(new Date()); const dir = t > dayV.date ? 1 : t < dayV.date ? -1 : 0; dayV.setDate(t, dir); scrollToNow(true); };
    function scrollToNow(smooth) {
      const now = new Date(), isT = CP.same(now, dayV.date);
      const first = (evs._occ || [])[0];
      const hour = isT ? Math.max(0, now.getHours() - 2) : first ? Math.max(0, new Date(first.start).getHours() - 1) : 7.5;
      if (smooth) tl.scrollTo({ top: hour * HH, behavior: 'smooth' }); else tl.scrollTop = hour * HH;
    }
    dayV.onShow = back => { if (!back) requestAnimationFrame(() => scrollToNow()); };

    /* 周条：点按选日、左右滑切周 */
    U.on(track, 'click', '.cd-dn', (e, b) => { const [y, m, d] = b.getAttribute('data-k').split('-').map(Number); const nd = new Date(y, m - 1, d); dayV.setDate(nd, nd > dayV.date ? 1 : nd < dayV.date ? -1 : 0); });
    api.pan(strip, {
      axis: 'x',
      move(p) { track.style.transform = 'translate3d(calc(-33.3333% + ' + p.dx + 'px),0,0)'; },
      end(p) {
        const w = strip.clientWidth, go = Math.abs(p.dx) > w * 0.22 || Math.abs(p.vx) > 400 ? (p.dx < 0 ? 1 : -1) : 0;
        const from = p.dx, to = -go * w;
        NS.spring({ from, to, velocity: p.vx, response: 0.36, damping: 1, onUpdate: x => { track.style.transform = 'translate3d(calc(-33.3333% + ' + x + 'px),0,0)'; } }).promise.then(() => {
          if (go) dayV.setDate(CP.addDays(dayV.date, go * 7), go); else track.style.transform = 'translate3d(-33.3333%,0,0)';
        });
      }
    });
    /* 时间轴：左右滑切天 */
    api.pan(U.q('.cd-body', dayV.el), {
      axis: 'x', filter: (e, p) => p.sx > 26,
      move(p) { tlIn.style.transform = 'translateX(' + p.dx * 0.6 + 'px)'; tlIn.style.opacity = String(1 - Math.min(0.5, Math.abs(p.dx) / 600)); },
      end(p) {
        tlIn.style.transform = ''; tlIn.style.opacity = '';
        if (Math.abs(p.dx) > 70 || Math.abs(p.vx) > 500) { const dir = p.dx < 0 ? 1 : -1; dayV.setDate(CP.addDays(dayV.date, dir), dir); }
      }
    });
    U.on(evs, 'click', '.cd-ev', (e, el) => C.openEvent(evs._occ[+el.getAttribute('data-i')]));
    U.on(allday, 'click', '.cd-adev', (e, el) => C.openEvent(allday._occ[+el.getAttribute('data-i')]));
    C.dayV = dayV;
    C.openDay = function (d) {
      if (C.top() === dayV) { dayV.setDate(d, d > dayV.date ? 1 : -1); return; }
      C.popTo('month');
      dayV.date = CP.d0(d);
      C.push(dayV);
    };
    const origPop = C.pop;
    C.pop = function (o) { const v = C.top(); origPop(o); if (v === dayV && C.top() === C.monthV) C.monthV.goMonth(dayV.date.getFullYear(), dayV.date.getMonth()); };

    /* ---------- 列表视图（即将发生的日程） ---------- */
    C.listView = function () {
      const v = { name: 'list', el: U.h('<div class="cal-v cal-list ios-scroll"><div class="cl-in"></div></div>') };
      v.bar = () => ({ back: '返回', title: '列表', right: C.std() });
      v.render = function () {
        const t0 = CP.d0(new Date());
        let h = ''; v.items = [];
        for (let i = -3; i < 75; i++) {
          const d = CP.addDays(t0, i), occ = C.occ(d);
          if (!occ.length) continue;
          const td = i === 0;
          h += '<div class="cl-sec' + (td ? ' td' : '') + '" data-k="' + CP.key(d) + '">' + (td ? '今天 · ' : i === 1 ? '明天 · ' : '') + CP.fmtMD(d) + ' ' + U.WD_L[d.getDay()] + '</div><div class="cl-card">';
          occ.forEach(o => {
            v.items.push(o);
            h += '<div class="cl-row ios-pressable" data-i="' + (v.items.length - 1) + '"><div class="cl-t">' + (o.allDay ? '全天' : CP.hm(o.start) + '<small>' + CP.hm(o.end) + '</small>') + '</div><i style="background:' + CP.cal(o.ev.cal).color + '"></i>' +
              '<div class="cl-m"><b>' + U.esc(o.ev.title) + '</b>' + (o.ev.location ? '<span>' + U.esc(o.ev.location) + '</span>' : '') + '</div></div>';
          });
          h += '</div>';
        }
        U.q('.cl-in', v.el).innerHTML = h || '<div class="cl-empty">没有即将发生的日程</div>';
      };
      v.today = () => { const s = U.q('.cl-sec.td', v.el); if (s) v.el.scrollTo({ top: s.offsetTop - api.screen.sat - 50, behavior: 'smooth' }); };
      v.onShow = back => { if (!back) requestAnimationFrame(() => { const s = U.q('.cl-sec.td', v.el) || U.q('.cl-sec', v.el); if (s) v.el.scrollTop = s.offsetTop - api.screen.sat - 50; }); };
      U.on(v.el, 'click', '.cl-row', (e, el) => C.openEvent(v.items[+el.getAttribute('data-i')]));
      return v;
    };

    /* ---------- 事件详情 ---------- */
    C.openEvent = function (o) {
      if (!o) return;
      const ev = o.ev, cal = CP.cal(ev.cal), ro = !!ev.ro;
      const v = { name: 'detail', el: U.h('<div class="cal-v cal-det ios-scroll"><div class="ce-in"></div></div>') };
      v.bar = () => ({ back: CP.fmtMD(o.start), right: ro ? [] : [{ text: '编辑', onTap: () => C.editEvent(ev, o) }], noToolbar: true });
      v.render = function () {
        const cur = ro ? ev : C.events.find(x => x.id === ev.id);
        if (!cur) { C.pop(); return; }
        const rep = CP.REPEAT.find(r => r[0] === (cur.repeat || 'none')), al = CP.ALERT.find(a => a[0] === (cur.alert == null ? -1 : cur.alert));
        const st = new Date(o.start), en = new Date(o.end);
        const when = o.allDay ? (CP.same(st, new Date(o.end - 1)) ? CP.fmtDateW(st) + '<br>全天' : '从 ' + CP.fmtDate(st) + '<br>至 ' + CP.fmtDate(new Date(o.end - 1))) :
          CP.same(st, en) ? CP.fmtDateW(st) + '<br>从 ' + CP.hm(st) + ' 至 ' + CP.hm(en) : '从 ' + CP.fmtDate(st) + ' ' + CP.hm(st) + '<br>至 ' + CP.fmtDate(en) + ' ' + CP.hm(en);
        U.q('.ce-in', v.el).innerHTML = '<h1>' + U.esc(cur.title) + '</h1>' + (cur.location ? '<p class="ce-loc">' + U.esc(cur.location) + '</p>' : '') +
          '<p class="ce-when">' + when + (cur.repeat && cur.repeat !== 'none' ? '<br><span>' + rep[1] + '重复</span>' : '') + '</p>' +
          '<div class="ce-rows"><div class="ce-row"><span>日历</span><em><i style="background:' + cal.color + '"></i>' + U.esc(cal.name) + '</em></div>' +
          (ro ? '' : '<div class="ce-row"><span>提醒</span><em>' + (al ? al[1] : '无') + '</em></div>') + '</div>' +
          (cur.notes ? '<div class="ce-notes"><span>备注</span><p>' + U.esc(cur.notes) + '</p></div>' : '') +
          (cur.url ? '<div class="ce-notes"><span>URL</span><p class="ce-url">' + U.esc(cur.url) + '</p></div>' : '') +
          (ro ? '<p class="ce-ro">此日程来自订阅的日历“中国节假日”，无法编辑。</p>' : '<button class="ce-del">删除日程</button>');
      };
      U.on(v.el, 'click', '.ce-del', () => {
        const cur = C.events.find(x => x.id === ev.id); if (!cur) return;
        const kill = all => {
          if (all) C.events = C.events.filter(x => x.id !== ev.id);
          else cur.ex = (cur.ex || []).concat([CP.key(o.start)]);
          C.save(); C.pop();
        };
        if (cur.repeat && cur.repeat !== 'none') api.sheet({ message: '这是一个重复日程。', items: [{ text: '仅删除此日程', style: 'destructive', onTap: () => kill(false) }, { text: '删除所有将来日程', style: 'destructive', onTap: () => kill(true) }] });
        else api.sheet({ items: [{ text: '删除日程', style: 'destructive', onTap: () => kill(true) }] });
      });
      C.push(v);
    };
  };
})();

/* ===========================================================
   iOS · 日历（四）：新建/编辑日程（卡片式模态页，内嵌日期/时间选择器）、日历列表、收件箱、搜索
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const CP = NS.calParts;
  const sf = (n, o) => NS.sf(n, o);
  const IH = 34; // 滚轮行高

  CP.editParts = function (C) {
    const { api } = C;

    function editor(ev, occ) {
      const isNew = !ev;
      const base = (() => { const d = C.top() === C.dayV ? new Date(C.dayV.date) : new Date(); const n = new Date(); d.setHours(n.getHours() + 1, 0, 0, 0); return d; })();
      const D = ev ? { title: ev.title, location: ev.location || '', allDay: !!ev.allDay, start: ev.start, end: ev.end, repeat: ev.repeat || 'none', cal: ev.cal, alert: ev.alert == null ? -1 : ev.alert, url: ev.url || '', notes: ev.notes || '' }
        : { title: '', location: '', allDay: false, start: base.getTime(), end: base.getTime() + 36e5, repeat: 'none', cal: 'work', alert: -1, url: '', notes: '' };
      if (D.allDay) D.end = Math.max(D.start, D.end - CP.DAY);
      let open = null; // 'sd' | 'st' | 'ed' | 'et'
      let el = null, sh = null;
      sh = api.ui.sheet({
        title: isNew ? '新建日程' : '编辑日程', cls: 'grouped cal-edit',
        left: [{ text: '取消' }],
        right: [{ text: isNew ? '添加' : '完成', bold: true, onTap: (e, el, s) => { if (!D.title.trim()) return; save(); s.close(); } }],
        render(el0) {
          el = el0;
          el.innerHTML = '<div class="cf">' +
            '<div class="cf-g"><input class="cf-in" data-f="title" placeholder="标题" autocomplete="off"><input class="cf-in" data-f="location" placeholder="位置或视频通话" autocomplete="off"></div>' +
            '<div class="cf-g"><div class="cf-r"><span>全天</span><span class="cf-tg"></span></div>' +
            '<div class="cf-r"><span>开始</span><div class="cf-chips"><button class="cf-chip" data-p="sd"></button><button class="cf-chip" data-p="st"></button></div></div><div class="cf-pick" data-for="s"></div>' +
            '<div class="cf-r"><span>结束</span><div class="cf-chips"><button class="cf-chip" data-p="ed"></button><button class="cf-chip" data-p="et"></button></div></div><div class="cf-pick" data-for="e"></div></div>' +
            '<div class="cf-g"><div class="cf-r cf-tap" data-m="repeat"><span>重复</span><em></em>' + sf('chevron-up-down', { size: 14, weight: 2.2 }) + '</div></div>' +
            '<div class="cf-g"><div class="cf-r cf-tap" data-m="cal"><span>日历</span><em></em>' + sf('chevron-up-down', { size: 14, weight: 2.2 }) + '</div></div>' +
            '<div class="cf-g"><div class="cf-r cf-tap" data-m="alert"><span>提醒</span><em></em>' + sf('chevron-up-down', { size: 14, weight: 2.2 }) + '</div></div>' +
            '<div class="cf-g"><input class="cf-in" data-f="url" placeholder="URL" autocomplete="off"><textarea class="cf-in cf-notes" data-f="notes" placeholder="备注"></textarea></div>' +
            (isNew ? '' : '<div class="cf-g"><button class="cf-del">删除日程</button></div>') + '</div>';
          U.qa('[data-f]', el).forEach(i => { i.value = D[i.getAttribute('data-f')]; i.addEventListener('input', () => { D[i.getAttribute('data-f')] = i.value; syncSave(); }); });
          const tg = api.ui.toggle(D.allDay, v => { D.allDay = v; if (open && open[1] === 't') open = null; paint(); });
          U.q('.cf-tg', el).appendChild(tg.el);
          U.on(el, 'click', '.cf-chip', (e, b) => { const p = b.getAttribute('data-p'); open = open === p ? null : p; paint(); });
          U.on(el, 'click', '.cf-tap', (e, r) => menu(r.getAttribute('data-m'), r));
          U.on(el, 'click', '.cf-del', () => api.sheet({ items: [{ text: '删除日程', style: 'destructive', onTap: () => { C.events = C.events.filter(x => x.id !== ev.id); C.save(); sh.close(); if (C.top().name === 'detail') C.pop(); } }] }));
          paint();
          if (isNew) setTimeout(() => { const t = U.q('[data-f=title]', el); t && t.focus(); }, 520);
        }
      });
      function syncSave() { if (!sh) return; const b = U.q('.nb-right .ios-btn', sh.wrap); if (b) b.disabled = !D.title.trim(); }
      syncSave();
      function paint() {
        const s = new Date(D.start), e = new Date(D.end);
        const chip = (p, t) => { const b = U.q('[data-p=' + p + ']', el); b.textContent = t; b.classList.toggle('on', open === p); b.style.display = D.allDay && p[1] === 't' ? 'none' : ''; };
        chip('sd', CP.fmtDate(s)); chip('st', CP.hm(s)); chip('ed', CP.fmtDate(e)); chip('et', CP.hm(e));
        U.q('[data-p=ed]', el).classList.toggle('bad', D.end < D.start);
        U.q('[data-m=repeat] em', el).textContent = CP.REPEAT.find(r => r[0] === D.repeat)[1];
        const cal = CP.cal(D.cal);
        U.q('[data-m=cal] em', el).innerHTML = '<i style="background:' + cal.color + '"></i>' + U.esc(cal.name);
        U.q('[data-m=alert] em', el).textContent = (CP.ALERT.find(a => a[0] === D.alert) || CP.ALERT[0])[1];
        U.qa('.cf-pick', el).forEach(pk => {
          const which = pk.getAttribute('data-for'), want = open && open[0] === which ? open[1] : null;
          if (pk._mode === want) return;
          pk._mode = want; pk.innerHTML = '';
          pk.classList.toggle('on', !!want);
          if (want === 'd') datePicker(pk, which);
          if (want === 't') timePicker(pk, which);
        });
        syncSave();
      }
      function setStart(t) { const dur = D.end - D.start; D.start = t; D.end = t + Math.max(0, dur); }
      function datePicker(pk, which) {
        const cur = new Date(which === 's' ? D.start : D.end);
        let vm = new Date(cur.getFullYear(), cur.getMonth(), 1);
        const draw = () => {
          const y = vm.getFullYear(), m = vm.getMonth(), off = vm.getDay(), n = new Date(y, m + 1, 0).getDate(), sel = new Date(which === 's' ? D.start : D.end), today = new Date();
          let h = '<div class="dp-h"><b>' + y + '年' + (m + 1) + '月 ' + sf('chevron-right', { size: 12, weight: 3 }) + '</b><span><button class="ios-btn" data-mv="-1">' + sf('chevron-left', { size: 18, weight: 2.6 }) + '</button><button class="ios-btn" data-mv="1">' + sf('chevron-right', { size: 18, weight: 2.6 }) + '</button></span></div>' +
            '<div class="dp-wk">' + CP.WD.map(w => '<i>' + w + '</i>').join('') + '</div><div class="dp-g">';
          for (let i = 0; i < off; i++) h += '<i></i>';
          for (let d = 1; d <= n; d++) { const dd = new Date(y, m, d); h += '<button class="dp-d' + (CP.same(dd, sel) ? ' sel' : '') + (CP.same(dd, today) ? ' td' : '') + '" data-d="' + d + '">' + d + '</button>'; }
          pk.innerHTML = h + '</div>';
        };
        draw();
        U.on(pk, 'click', '[data-mv]', (e, b) => { vm = new Date(vm.getFullYear(), vm.getMonth() + +b.getAttribute('data-mv'), 1); draw(); });
        U.on(pk, 'click', '.dp-d', (e, b) => {
          const t = new Date(which === 's' ? D.start : D.end); t.setFullYear(vm.getFullYear(), vm.getMonth(), +b.getAttribute('data-d'));
          if (which === 's') setStart(t.getTime()); else D.end = t.getTime();
          pk._mode = null; paint();
        });
      }
      function timePicker(pk, which) {
        const t = new Date(which === 's' ? D.start : D.end);
        const col = (c, n, step) => { let h = '<div class="tp-col ios-scroll" data-c="' + c + '" data-snap="y"><div class="tp-list">'; for (let i = 0; i < n; i += step) h += '<div class="tp-it" data-v="' + i + '">' + U.pad(i) + '</div>'; return h + '</div></div>'; };
        pk.innerHTML = '<div class="tp"><div class="tp-band"></div>' + col('h', 24, 1) + '<div class="tp-sep">:</div>' + col('m', 60, 5) + '</div>';
        const cols = U.qa('.tp-col', pk);
        const setTop = (c, v, smooth) => { if (smooth) c.scrollTo({ top: v * IH, behavior: 'smooth' }); else c.scrollTop = v * IH; };
        requestAnimationFrame(() => { setTop(cols[0], t.getHours()); setTop(cols[1], Math.round(t.getMinutes() / 5) % 12); });
        cols.forEach(c => {
          let tm = 0;
          c.addEventListener('scroll', () => {
            clearTimeout(tm);
            tm = setTimeout(() => {
              const idx = Math.round(c.scrollTop / IH), x = new Date(which === 's' ? D.start : D.end);
              if (c.getAttribute('data-c') === 'h') x.setHours(U.clamp(idx, 0, 23)); else x.setMinutes(U.clamp(idx, 0, 11) * 5);
              if (which === 's') setStart(x.getTime()); else D.end = x.getTime();
              const keep = pk._mode; paint(); pk._mode = keep;
              U.qa('.tp-it', c).forEach((it, i) => it.classList.toggle('on', i === idx));
            }, 140);
          }, { passive: true });
          U.on(c, 'click', '.tp-it', (e, it) => setTop(c, Array.from(it.parentNode.children).indexOf(it), true));
        });
      }
      function menu(m, row) {
        const items = m === 'repeat' ? CP.REPEAT.map(r => ({ text: r[1], checked: D.repeat === r[0], onTap: () => { D.repeat = r[0]; paint(); } }))
          : m === 'alert' ? CP.ALERT.map(a => ({ text: a[1], checked: D.alert === a[0], onTap: () => { D.alert = a[0]; paint(); } }))
            : CP.CALS.filter(c => !c.ro).map(c => ({ text: c.name, checked: D.cal === c.id, onTap: () => { D.cal = c.id; paint(); } }));
        api.sheet({ menu: true, anchor: U.q('em', row), items });
      }
      function save() {
        const o = { title: D.title.trim(), location: D.location.trim(), allDay: D.allDay, repeat: D.repeat, cal: D.cal, alert: D.alert, url: D.url.trim(), notes: D.notes.trim() };
        if (D.allDay) { o.start = CP.d0(D.start).getTime(); o.end = CP.addDays(CP.d0(Math.max(D.end, D.start)), 1).getTime(); }
        else { o.start = D.start; o.end = Math.max(D.end, D.start + 15 * 60000); }
        if (isNew) { o.id = 'e' + Date.now().toString(36); C.events.push(o); }
        else Object.assign(ev, o);
        C.save();
        if (isNew) api.toast('已添加“' + o.title + '”', { icon: 'calendar' });
      }
    }
    C.newEvent = () => editor(null);
    C.editEvent = (ev, occ) => { const real = C.events.find(x => x.id === ev.id); if (real) editor(real, occ); };

    /* ---------- 日历列表 ---------- */
    C.openCals = function () {
      api.ui.sheet({
        title: '日历', cls: 'grouped cal-cals', right: [{ text: '完成', bold: true }],
        render(el) {
          const draw = () => {
            const groups = ['iCloud', '其他'];
            el.innerHTML = groups.map(g => '<div class="cc-h">' + (g === 'iCloud' ? 'ICLOUD' : g) + '</div><div class="cc-g">' + CP.CALS.filter(c => c.group === g).map(c => {
              const on = C.hidden.indexOf(c.id) < 0;
              return '<div class="cc-r ios-pressable" data-c="' + c.id + '"><span class="cc-ck' + (on ? ' on' : '') + '" style="--cc:' + c.color + '">' + (on ? sf('checkmark', { size: 13, weight: 3.2, color: '#fff' }) : '') + '</span><b>' + U.esc(c.name) + '</b>' +
                (c.ro ? '<small>订阅</small>' : '') + '</div>';
            }).join('') + '</div>').join('') +
              '<div class="cc-foot"><button class="ios-btn" data-a="all">' + (C.hidden.length ? '显示全部' : '隐藏全部') + '</button></div>';
          };
          draw();
          U.on(el, 'click', '.cc-r', (e, r) => {
            const id = r.getAttribute('data-c'), i = C.hidden.indexOf(id);
            if (i >= 0) C.hidden.splice(i, 1); else C.hidden.push(id);
            C.saveHidden(); draw();
          });
          U.on(el, 'click', '[data-a=all]', () => { C.hidden = C.hidden.length ? [] : CP.CALS.map(c => c.id); C.saveHidden(); draw(); });
        }
      });
    };
    /* ---------- 收件箱 ---------- */
    C.openInbox = function () {
      api.ui.sheet({
        title: '收件箱', cls: 'grouped', right: [{ text: '完成', bold: true }],
        render(el) {
          const seg = api.ui.segmented(['新邀请', '已回复'], 0, i => { U.q('.ci-e', el).innerHTML = '<b>' + (i ? '无已回复的邀请' : '无邀请') + '</b>'; });
          el.appendChild(U.h('<div class="ci-seg"></div>')).appendChild(seg.el);
          el.appendChild(U.h('<div class="ci-e"><b>无邀请</b></div>'));
        }
      });
    };
    /* ---------- 搜索 ---------- */
    C.openSearch = function () {
      const v = { name: 'search', el: U.h('<div class="cal-v cal-search"><div class="cs-bar"></div><div class="cs-list ios-scroll"><div class="cs-in"></div></div></div>') };
      v.bar = () => ({ back: '返回', title: '搜索', right: [], noToolbar: true });
      const sb = api.ui.searchBar({ placeholder: '搜索', mic: false, onInput: q => paint(q), onCancel: () => C.pop() });
      U.q('.cs-bar', v.el).appendChild(sb.el);
      function paint(q) {
        const inn = U.q('.cs-in', v.el);
        if (!q) { inn.innerHTML = '<div class="cl-empty">搜索日程的标题、位置或备注</div>'; return; }
        const t0 = CP.d0(new Date()); v.items = [];
        let h = '';
        for (let i = -120; i < 400; i++) {
          const d = CP.addDays(t0, i);
          const occ = C.occ(d).filter(o => [o.ev.title, o.ev.location, o.ev.notes].some(s => s && s.indexOf(q) >= 0));
          if (!occ.length) continue;
          h += '<div class="cl-sec' + (i === 0 ? ' td' : '') + '">' + CP.fmtDateW(d) + '</div><div class="cl-card">' + occ.map(o => {
            v.items.push(o);
            return '<div class="cl-row ios-pressable" data-i="' + (v.items.length - 1) + '"><div class="cl-t">' + (o.allDay ? '全天' : CP.hm(o.start)) + '</div><i style="background:' + CP.cal(o.ev.cal).color + '"></i><div class="cl-m"><b>' + U.esc(o.ev.title) + '</b>' + (o.ev.location ? '<span>' + U.esc(o.ev.location) + '</span>' : '') + '</div></div>';
          }).join('') + '</div>';
          if (v.items.length > 60) break;
        }
        inn.innerHTML = h || '<div class="cl-empty">无结果</div>';
      }
      paint('');
      U.on(v.el, 'click', '.cl-row', (e, el) => C.openEvent(v.items[+el.getAttribute('data-i')]));
      v.onShow = back => { if (!back) setTimeout(() => sb.input.focus(), 450); };
      C.push(v);
    };
  };
})();
