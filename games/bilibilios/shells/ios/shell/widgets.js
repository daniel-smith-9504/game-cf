/* ===========================================================
   iOS · shell/widgets.js —— 自绘小组件（主屏幕与今天视图共用）
   NS.widgets[kind] = { label, render(box, sys, size 's'|'m'|'l') }
   数据优先取各应用导出的函数（NS.weatherSummary / NS.calendarEvents），没有就用内置的
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.widgets = NS.widgets || {};

  /* ---------- 天气 ---------- */
  function wx() {
    if (NS.weatherSummary) { try { const s = NS.weatherSummary(); if (s) return s; } catch (e) {} }
    // 优先用天气 App 自己的预报引擎，保证小组件和 App 数据一致
    const WP = NS.weatherParts;
    if (WP && WP.forecast && WP.byId) {
      try {
        const f = WP.forecast(WP.byId('sh')), d0 = f.days[0], n = f.now;
        return { city: '上海', temp: Math.round(n.temp), hi: d0.hi, lo: d0.lo, cond: WP.condText(n.cond, n.night), night: n.night, bg: (() => { try { return WP.grad(WP.bgKind(f, n.cond, n.night)); } catch (e) { return null; } })(),
          icon: s => WP.icon(WP.condIcon(n.cond, n.night), s),
          hours: f.hours.slice(0, 6).map((x, i) => ({ h: i ? x.h + '时' : '现在', t: x.temp, icon: s => WP.icon(WP.condIcon(x.cond, x.night), s) })) };
      } catch (e) { console.warn(e); }
    }
    const d = new Date(), r = U.rng(d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate());
    const hi = 14 + Math.round(r() * 6), lo = hi - 6 - Math.round(r() * 3);
    const hr = d.getHours(), t = Math.round(lo + (hi - lo) * Math.max(0, Math.sin((hr - 6) / 24 * Math.PI * 2 * 0.9)));
    return { city: '上海', temp: t, hi, lo, cond: ['晴', '多云', '局部多云', '阴'][Math.floor(r() * 4)], night: hr < 6 || hr >= 18,
      hours: Array.from({ length: 6 }, (_, i) => ({ h: i ? (hr + i) % 24 + '时' : '现在', t: t + Math.round(Math.sin(i) * 2) })) };
  }
  function wxIcon(cond, night, size) {
    const s = size || 20;
    const sun = night ? '<path d="M15.5 4.5a6.5 6.5 0 1 0 4 11.6A7 7 0 0 1 15.5 4.5z" fill="#fff"/>' : '<circle cx="12" cy="10" r="5" fill="#ffd60a"/>';
    const cloud = '<path d="M7.5 20h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7.5 20z" fill="#fff"/>';
    let inner = cond === '晴' ? (night ? sun : '<circle cx="12" cy="12" r="5.5" fill="#ffd60a"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<rect x="11.2" y="1.5" width="1.6" height="3" rx=".8" fill="#ffd60a" transform="rotate(' + a + ' 12 12)"/>').join(''))
      : cond === '阴' ? cloud : cond.includes('雨') ? cloud + '<path d="M9 21.5l-1 2M13 21.5l-1 2M17 21.5l-1 2" stroke="#5ac8fa" stroke-width="1.6" stroke-linecap="round"/>'
        : '<g transform="translate(-2 -3)">' + sun + '</g>' + cloud;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24">' + inner + '</svg>';
  }
  NS.wxIcon = NS.wxIcon || wxIcon;
  W.weather = {
    label: '天气',
    render(box, sys, size) {
      const w = wx();
      box.className += ' wg-weather' + (w.night ? ' night' : '');
      if (w.bg) box.style.background = w.bg;
      const head = '<div class="wg-wx-city">' + U.esc(w.city) + ' ' + NS.sf('location-fill', { size: 10, color: '#fff' }) + '</div><div class="wg-wx-temp">' + w.temp + '°</div>';
      const ic = (s, h) => (h && h.icon) ? h.icon(s) : w.icon ? w.icon(s) : wxIcon(w.cond, w.night, s);
      const foot = '<div class="wg-wx-foot">' + ic(18) + '<div>' + U.esc(w.cond) + '</div><div>最高 ' + w.hi + '° 最低 ' + w.lo + '°</div></div>';
      if (size === 'm') {
        box.innerHTML = '<div class="wg-wx-m"><div class="wg-wx-l">' + head + '</div><div class="wg-wx-r">' + wxIcon(w.cond, w.night, 20) + '<div>' + U.esc(w.cond) + '</div><div>最高 ' + w.hi + '° 最低 ' + w.lo + '°</div></div></div>' +
          '<div class="wg-wx-hours">' + w.hours.map(h => '<div><span>' + h.h + '</span>' + ic(22, h) + '<b>' + h.t + '°</b></div>').join('') + '</div>';
      } else box.innerHTML = head + foot;
      box.onclick = () => sys.openApp('weather', { fromEl: box });
    }
  };

  /* ---------- 日历 ---------- */
  function events(date) {
    if (NS.calendarEvents) { try { return NS.calendarEvents(date) || []; } catch (e) {} }
    const d0 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const at = (h, m) => new Date(d0.getTime() + (h * 60 + m) * 60e3);
    return [{ title: '产品评审', start: at(14, 0), end: at(15, 0), color: '#ff9500' }, { title: '健身 · 游泳', start: at(19, 30), end: at(20, 30), color: '#34c759' }];
  }
  W.calendar = {
    label: '日历',
    render(box, sys, size) {
      const d = new Date();
      const now = Date.now();
      let ev = events(d).filter(e => +e.end > now).slice(0, size === 'm' ? 3 : 2);
      box.className += ' wg-cal';
      const list = ev.length ? ev.map(e => '<div class="wg-cal-ev" style="--ios-wg-c:' + (e.color || '#ff3b30') + '"><b>' + U.esc(e.title) + '</b><span>' + (e.allDay ? '全天' : U.pad(e.start.getHours()) + ':' + U.pad(e.start.getMinutes()) + '–' + U.pad(e.end.getHours()) + ':' + U.pad(e.end.getMinutes())) + '</span></div>').join('')
        : '<div class="wg-cal-none">今天没有更多日程</div>';
      box.innerHTML = '<div class="wg-cal-wd">' + U.WD_L[d.getDay()] + '</div><div class="wg-cal-day">' + d.getDate() + '</div><div class="wg-cal-list">' + list + '</div>';
      box.onclick = () => sys.openApp('calendar', { fromEl: box });
    }
  };

  /* ---------- 时钟（模拟表盘，秒针用 CSS 动画转动） ---------- */
  W.clock = {
    label: '时钟',
    render(box, sys) {
      const d = new Date();
      const hA = (d.getHours() % 12 + d.getMinutes() / 60) * 30, mA = (d.getMinutes() + d.getSeconds() / 60) * 6, sA = d.getSeconds() * 6;
      let nums = '';
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; nums += '<text x="' + (50 + Math.sin(a) * 36).toFixed(1) + '" y="' + (50 - Math.cos(a) * 36 + 4.2).toFixed(1) + '" text-anchor="middle">' + i + '</text>'; }
      let ticks = '';
      for (let i = 0; i < 60; i++) if (i % 5) ticks += '<line x1="50" y1="5" x2="50" y2="7.2" transform="rotate(' + i * 6 + ' 50 50)"/>';
      box.className += ' wg-clock';
      box.innerHTML = '<svg viewBox="0 0 100 100" class="wg-clock-face"><g class="wg-ck-ticks">' + ticks + '</g><g class="wg-ck-nums">' + nums + '</g>' +
        '<text x="50" y="68" text-anchor="middle" class="wg-ck-city">上海</text>' +
        '<g transform="rotate(' + hA + ' 50 50)"><line x1="50" y1="50" x2="50" y2="44" class="wg-ck-hb"/><line x1="50" y1="44" x2="50" y2="27" class="wg-ck-h"/></g>' +
        '<g transform="rotate(' + mA + ' 50 50)"><line x1="50" y1="50" x2="50" y2="44" class="wg-ck-hb"/><line x1="50" y1="44" x2="50" y2="12" class="wg-ck-m"/></g>' +
        '</svg>' +
        // 秒针单独一个 <svg> 盖在表盘上、转整个元素：合成线程就能转，不用每帧重画表盘（SVG 内部元素的动画在 WebKit 里每帧都要主线程重绘）
        '<svg viewBox="0 0 100 100" class="wg-clock-face wg-ck-sec" style="animation-delay:-' + (d.getSeconds() + d.getMilliseconds() / 1000).toFixed(2) + 's"><line x1="50" y1="60" x2="50" y2="9" class="wg-ck-s"/>' +
        '<circle cx="50" cy="50" r="2.4" class="wg-ck-dot"/><circle cx="50" cy="50" r="1" fill="#fff"/></svg>';
      box.onclick = () => sys.openApp('clock', { fromEl: box });
    }
  };

  /* ---------- 照片（精选照片） ---------- */
  W.photos = {
    label: '照片',
    render(box, sys) {
      box.className += ' wg-photo';
      const fill = () => {
        let list = [];
        try { list = sys.fs.list('/var/mobile/Media/DCIM/100APPLE').filter(s => !s.isDir); } catch (e) {}
        if (!list.length) { box.innerHTML = '<div class="wg-photo-empty">' + NS.sf('photo', { size: 34, color: '#fff' }) + '</div>'; return; }
        const day = Math.floor(Date.now() / 864e5);
        const f = list[(day * 7 + 3) % list.length];
        let src = sys.fs.read(f.path);
        if (!/^data:/.test(src)) src = U.svgUrl(src);
        const dt = new Date(f.mtime);
        box.innerHTML = '<div class="wg-photo-img" style="background-image:url(\'' + src.replace(/'/g, '%27') + '\')"></div><div class="wg-photo-cap"><b>精选照片</b><span>' + dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日</span></div>';
      };
      if (sys.fs) fill(); else sys.fsReady.then(fill);
      box.onclick = () => sys.openApp('photos', { fromEl: box });
    }
  };

  /* ---------- 电池（今天视图） ---------- */
  W.battery = {
    label: '电池',
    render(box, sys, size) {
      const lv = sys.battery.level;
      const ring = (p, ic, col) => '<div class="wg-bat-i"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="none" stroke="var(--ios-wg-track)" stroke-width="5"/>' +
        (p != null ? '<circle cx="30" cy="30" r="26" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (163.4 * p / 100).toFixed(1) + ' 200" transform="rotate(-90 30 30)"/>' : '') + '</svg>' +
        '<span>' + ic + '</span><b>' + (p != null ? p + '%' : '') + '</b></div>';
      box.className += ' wg-bat';
      box.innerHTML = '<div class="wg-bat-row">' + ring(lv, NS.sf('apps-iphone', { size: 20 }), lv <= 20 ? '#ff3b30' : '#34c759') + ring(64, NS.sf('airplay', { size: 18 }), '#34c759') + ring(null, '', '') + ring(null, '', '') + '</div>';
    }
  };

  /* ---------- Siri 建议（今天视图） ---------- */
  W.siri = {
    label: 'Siri 建议',
    render(box, sys) {
      const ids = ['messages', 'camera', 'music', 'maps', 'notes', 'weather', 'photos', 'clock'].filter(id => NS.app(id)).slice(0, 8);
      box.className += ' wg-siri';
      box.innerHTML = '<div class="wg-siri-t">Siri 建议</div><div class="wg-siri-grid">' + ids.map(id => '<button data-app="' + id + '">' + NS.iconHTML(NS.app(id).icon || id, 54) + '<span>' + U.esc(NS.app(id).short || NS.app(id).name) + '</span></button>').join('') + '</div>';
      U.on(box, 'click', '[data-app]', (e, b) => { e.stopPropagation(); sys.openApp(b.getAttribute('data-app'), { fromEl: U.q('.ios-icon', b) }); });
    }
  };

  /* ---------- 屏幕使用时间（今天视图，小） ---------- */
  W.screentime = {
    label: '屏幕使用时间',
    render(box, sys) {
      const bars = [3, 5, 2, 6, 8, 4, 7, 9, 5, 3, 6, 4];
      box.className += ' wg-st';
      box.innerHTML = '<div class="wg-st-t">' + NS.sf('hourglass', { size: 13, color: '#5e5ce6', weight: 2.4 }) + '屏幕使用时间</div><b>2小时14分钟</b><div class="wg-st-bars">' + bars.map(b => '<i style="height:' + b * 10 + '%"></i>').join('') + '</div>';
      box.onclick = () => sys.openApp('settings', { params: { page: 'screentime' } });
    }
  };
})();
