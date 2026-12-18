/* ===========================================================
   iPadOS · shell/widgets.js —— 小组件定义（NS.widgets）、今天视图（NS.todayView）、锁屏小组件、天气数据（NS.wx）
   NS.widgets[k] = { name, app, live, render(sys, size) → html }；点击带 [data-open='{"..."}'] 的元素可带参数打开应用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  /* ---------- 天气数据（按日期+城市确定性生成，不联网） ---------- */
  const CITIES = [
    { id: 'bj', name: '北京', base: 14, amp: 11, seed: 3 }, { id: 'sh', name: '上海', base: 18, amp: 8, seed: 7 },
    { id: 'gz', name: '广州', base: 25, amp: 6, seed: 11 }, { id: 'cd', name: '成都', base: 17, amp: 7, seed: 5 },
    { id: 'hz', name: '杭州', base: 18, amp: 9, seed: 13 }, { id: 'xa', name: '西安', base: 15, amp: 11, seed: 17 }
  ];
  const CONDS = [
    { k: 'sun', t: '晴', sf: 'sun-max-fill', c: '#ffb300' }, { k: 'pc', t: '多云', sf: 'cloud-fill', c: '#b0bec5' },
    { k: 'cl', t: '阴', sf: 'cloud-fill', c: '#90a4ae' }, { k: 'rain', t: '小雨', sf: 'cloud-fill', c: '#64b5f6' }
  ];
  function rnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  NS.wx = {
    cities: CITIES, conds: CONDS,
    day(city, off) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (off || 0));
      const key = Math.floor(d / 864e5) * 31 + city.seed;
      const season = -Math.cos((d.getMonth() + 0.5) / 12 * Math.PI * 2);
      const mean = city.base + season * city.amp * 0.8 + (rnd(key) - 0.5) * 5;
      const cond = CONDS[Math.floor(rnd(key + 9) * 4)];
      return { date: d, cond, hi: Math.round(mean + 5), lo: Math.round(mean - 4), pop: cond.k === 'rain' ? 40 + Math.floor(rnd(key + 2) * 50) : Math.floor(rnd(key + 4) * 20), wind: 1 + Math.floor(rnd(key + 6) * 4), hum: 35 + Math.floor(rnd(key + 8) * 50), uv: cond.k === 'sun' ? 6 : 3, aqi: 30 + Math.floor(rnd(key + 10) * 90) };
    },
    hour(city, h) {
      const d = NS.wx.day(city, 0), t = d.lo + (d.hi - d.lo) * Math.max(0, Math.sin((h - 8) / 12 * Math.PI));
      const night = h >= 19 || h < 6;
      return { temp: Math.round(t + rnd(h + city.seed) * 1.2), cond: night && d.cond.k === 'sun' ? { k: 'sun', t: '晴', sf: 'moon-fill', c: '#cfd8dc' } : d.cond };
    },
    now(city) { const x = NS.wx.hour(city, new Date().getHours()); return { temp: x.temp, cond: x.cond, day: NS.wx.day(city, 0) }; }
  };
  const city0 = sys => CITIES.find(c => c.id === sys.store.get('wxCity', 'bj')) || CITIES[0];
  const sfi = (n, s, c) => NS.sf(n, { size: s, color: c });
  const head = (ic, t, c) => '<div class="wg-head" style="color:' + (c || 'inherit') + '">' + sfi(ic, 13) + '<span>' + t + '</span></div>';

  function events(sys) {
    const arr = sys.store.get('app.calendar.events', null) || (NS.calSeed ? NS.calSeed() : []);
    const now = Date.now(), end = new Date(); end.setHours(23, 59, 59);
    return arr.filter(e => e.end >= now && e.start <= end.getTime() + 864e5 * 2).sort((a, b) => a.start - b.start);
  }
  function reminders(sys) { return (sys.store.get('app.reminders.items', null) || []).filter(r => !r.done).slice(0, 6); }

  const W = NS.widgets = {
    weather: {
      name: '天气', app: 'weather', live: true,
      render(sys, s) {
        const c = city0(sys), n = NS.wx.now(c), d = n.day;
        if (s === 's') return '<div class="wg-fill wg-sky"><b class="wg-city">' + c.name + sfi('location-fill', 9) + '</b><div class="wg-big">' + n.temp + '°</div><div class="wg-sub">' + sfi(n.cond.sf, 16, n.cond.c) + n.cond.t + '</div><div class="wg-sub">最高 ' + d.hi + '° 最低 ' + d.lo + '°</div></div>';
        const hrs = [0, 1, 2, 3, 4, 5].map(i => { const h = (new Date().getHours() + i) % 24, x = NS.wx.hour(c, h); return '<div class="wg-hr"><span>' + (i ? h + '时' : '现在') + '</span>' + sfi(x.cond.sf, 18, x.cond.c) + '<b>' + x.temp + '°</b></div>'; }).join('');
        return '<div class="wg-fill wg-sky"><div class="wg-row"><div><b class="wg-city">' + c.name + sfi('location-fill', 9) + '</b><div class="wg-big">' + n.temp + '°</div></div><div class="wg-right">' + sfi(n.cond.sf, 22, n.cond.c) + '<div>' + n.cond.t + '</div><div>' + d.hi + '° / ' + d.lo + '°</div></div></div><div class="wg-hrs">' + hrs + '</div></div>';
      }
    },
    calendar: {
      name: '日历', app: 'calendar', live: true,
      render(sys, s) {
        const d = new Date(), ev = events(sys).slice(0, s === 'l' ? 6 : 2);
        const list = ev.length ? ev.map(e => '<div class="wg-ev"><i style="background:' + (e.color || '#ff3b30') + '"></i><div><b>' + U.esc(e.title) + '</b><span>' + (e.allDay ? '全天' : NS.fmtTime(new Date(e.start)) + ' - ' + NS.fmtTime(new Date(e.end))) + '</span></div></div>').join('') : '<div class="wg-sub">今天没有更多日程</div>';
        if (s === 's') return '<div class="wg-fill"><div class="wg-cal-wd">' + U.WD_L[d.getDay()] + '</div><div class="wg-cal-d">' + d.getDate() + '</div>' + list + '</div>';
        return '<div class="wg-fill wg-split"><div class="wg-l"><div class="wg-cal-wd">' + U.WD_L[d.getDay()] + '</div><div class="wg-cal-d">' + d.getDate() + '</div></div><div class="wg-r">' + list + '</div></div>';
      }
    },
    reminders: {
      name: '提醒事项', app: 'reminders', live: true,
      render(sys, s) {
        const r = reminders(sys).slice(0, s === 'l' ? 6 : 3);
        return '<div class="wg-fill">' + head('list-bullet-circle-fill', '提醒事项', '#ff9500') + (r.length ? r.map(x => '<div class="wg-rem"><i></i>' + U.esc(x.title) + '</div>').join('') : '<div class="wg-sub">没有待办事项</div>') + '</div>';
      }
    },
    batteries: {
      name: '电池', app: 'settings', live: true,
      render(sys, s) {
        const b = sys.battery, p = (lv, ic, nm) => '<div class="wg-bat"><div class="wg-ring" style="--p:' + lv + '"><span>' + sfi(ic, 18) + '</span></div><small>' + nm + '</small></div>';
        return '<div class="wg-fill wg-center">' + p(b.level, b.charging ? 'battery-charging' : 'battery-100', '本机') + (s !== 's' ? p(78, 'pencil', '铅笔') + p(92, 'keyboard', '键盘') : '') + '</div>';
      }
    },
    clock: {
      name: '时钟', app: 'clock', live: true,
      render(sys, s) {
        const zones = [['上海', 8], ['东京', 9], ['伦敦', 0], ['纽约', -5]], now = Date.now();
        const face = z => { const t = new Date(now + z[1] * 36e5 + new Date().getTimezoneOffset() * 6e4), a = t.getHours() % 12 * 30 + t.getMinutes() / 2, b = t.getMinutes() * 6;
          return '<div class="wg-clk"><svg viewBox="-50 -50 100 100"><circle r="48" fill="#fff" stroke="#e5e5ea"/><line y2="-26" stroke="#111" stroke-width="4" stroke-linecap="round" transform="rotate(' + a + ')"/><line y2="-38" stroke="#111" stroke-width="2.6" stroke-linecap="round" transform="rotate(' + b + ')"/><circle r="3" fill="#ff9500"/></svg><small>' + z[0] + '</small></div>'; };
        return '<div class="wg-fill wg-center">' + zones.slice(0, s === 's' ? 1 : 4).map(face).join('') + '</div>';
      }
    },
    notes: {
      name: '备忘录', app: 'notes', live: true,
      render(sys, s) {
        const n = (sys.store.get('app.notes.items', null) || [])[0];
        return '<div class="wg-fill wg-note">' + (n ? '<b>' + U.esc(n.title || '新建备忘录') + '</b><div class="wg-sub">' + U.esc((n.body || '').replace(/<[^>]+>/g, ' ').slice(0, s === 's' ? 40 : 160)) + '</div>' : '<b>备忘录</b><div class="wg-sub">点按新建</div>') + '</div>';
      }
    },
    photos: {
      name: '照片', app: 'photos', live: false,
      render(sys) {
        let src = '';
        try { const l = sys.fs && NS.photoLib.list(sys.fs); if (l && l.length) src = NS.photoLib.url(sys.fs, l[l.length - 1 - (new Date().getDate() % Math.min(5, l.length))]); } catch (e) {}
        return '<div class="wg-fill wg-photo" style="' + (src ? 'background-image:url(\'' + src + '\')' : 'background:linear-gradient(135deg,#6dd5fa,#ffb199)') + '"><span>精选照片</span></div>';
      }
    }
  };
  /* 锁屏小组件（lockscreen.js 用 NS.lockWidgets(sys) 取 html 数组） */
  NS.lockWidgets = function (sys) {
    const c = city0(sys), n = NS.wx.now(c), ev = events(sys)[0];
    return [{ app: "weather", html: "<div class=\"lw\"><b>" + c.name + "</b><span>" + n.temp + "° " + n.cond.t + "</span></div>" }, { app: "calendar", html: "<div class=\"lw\"><b>日程</b><span>" + (ev ? U.esc(ev.title) : "无日程") + "</span></div>" }, { app: "settings", html: "<div class=\"lw\"><b>电池</b><span>" + sys.battery.level + "%</span></div>" }];
  };

  /* ---------- 今天视图 ---------- */
  NS.todayView = function (sys, el) {
    const data = sys.home.data, d = new Date();
    el.innerHTML = '<div class="td-head"><div class="td-time">' + sys.fmtClock(d) + '</div><div class="td-date">' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + '</div></div><div class="td-cols pd-scroll"></div>';
    const cols = U.q('.td-cols', el), n = sys.metrics.portrait ? 1 : 2;
    const colEls = Array.from({ length: n }, () => cols.appendChild(U.h('<div class="td-col"></div>')));
    (data.today || []).forEach((t, i) => {
      if (!W[t.k]) return;
      colEls[i % n].appendChild(U.h('<div class="td-item" data-k="' + t.k + '"><div class="pd-widget wg-' + t.k + ' wg-' + t.s + ' td-w">' + W[t.k].render(sys, t.s) + '</div></div>'));
    });
    U.on(el, 'click', '.td-item', (e, w) => {
      const x = W[w.getAttribute('data-k')]; if (x) sys.openApp(x.app);
    });
  };
})();
