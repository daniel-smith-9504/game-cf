/* ===========================================================
   macOS 应用 · 天气（城市列表侧栏、按天气/昼夜变化的渐变背景、逐时预报、10 日预报、各类数据模块）
   数据为按城市 + 日期生成的确定性假数据（离线）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, pad } = OSSim.u;
  const CITIES = [['上海', 16, 8], ['北京', 6, 8], ['广州', 24, 8], ['成都', 13, 8], ['哈尔滨', -6, 8], ['东京', 14, 9], ['伦敦', 9, 0], ['纽约', 7, -5]];
  const CONDS = [['晴朗', 'sun-max'], ['大部晴朗', 'cloud-sun'], ['多云', 'cloud'], ['阴天', 'cloud'], ['小雨', 'cloud-rain'], ['中雨', 'cloud-rain'], ['小雪', 'snowflake']];
  function rnd(seed) { const r = OSSim.u.rng(seed); return (a, b) => a + (b - a) * r(); }
  function cityData(c) {
    const day = Math.floor(Date.now() / 864e5), R = rnd(day * 131 + c[0].charCodeAt(0) * 7);
    const local = new Date(Date.now() + (c[2] + new Date().getTimezoneOffset() / 60) * 36e5);
    let ci = Math.floor(R(0, c[1] < 0 ? 7 : 5.99)); if (c[1] < 0 && ci < 6 && R(0, 1) > .5) ci = 6;
    const base = c[1] + Math.round(R(-3, 3)), hi = base + Math.round(R(2, 5)), lo = base - Math.round(R(4, 7));
    const hrs = Array.from({ length: 24 }, (_, i) => { const hh = (local.getHours() + i) % 24, t = Math.round(lo + (hi - lo) * Math.max(0, Math.sin((hh - 6) / 24 * Math.PI * 2 * .9 + .2))); const k = Math.min(6, Math.max(0, ci + Math.round(R(-1, 1)))); return [hh, hh >= 18 || hh < 6 ? (CONDS[k][1] === 'sun-max' || CONDS[k][1] === 'cloud-sun' ? 'moon-stars' : CONDS[k][1]) : CONDS[k][1], t]; });
    const days = Array.from({ length: 10 }, (_, i) => { const k = Math.floor(R(0, c[1] < 0 ? 7 : 6)); const l = lo + Math.round(R(-3, 3)); return { k, lo: l, hi: l + Math.round(R(5, 10)), rain: k >= 4 ? Math.round(R(30, 90)) : 0 }; });
    days[0] = { k: ci, lo, hi, rain: ci >= 4 ? 60 : 0 };
    return { city: c[0], local, temp: hrs[0][2], cond: CONDS[ci][0], icon: hrs[0][1], ci, hi, lo, hrs, days, night: local.getHours() >= 18 || local.getHours() < 6,
      aqi: Math.round(R(25, 120)), uv: Math.round(R(0, 7)), wind: Math.round(R(4, 22)), hum: Math.round(R(35, 90)), feels: hrs[0][2] + Math.round(R(-3, 1)), vis: Math.round(R(8, 25)), pres: Math.round(R(1005, 1028)), rise: '06:' + pad(Math.round(R(20, 50))), set: '17:' + pad(Math.round(R(0, 30))) };
  }
  function bg(d) {
    if (d.night) return d.ci >= 4 ? 'linear-gradient(180deg,#1b2433,#2c3a4f)' : 'linear-gradient(180deg,#0d1b3e,#1e3a6e 60%,#2b4c80)';
    return ['linear-gradient(180deg,#2f80d8,#5aa6ec 55%,#8fc6f2)', 'linear-gradient(180deg,#3d86d4,#6aa9e3 55%,#9bc5ea)', 'linear-gradient(180deg,#6d87a6,#8ea6c2 60%,#aebfd2)', 'linear-gradient(180deg,#71808f,#8c99a6)',
      'linear-gradient(180deg,#4f6178,#6d7f95 60%,#8697ab)', 'linear-gradient(180deg,#3e4d61,#58697e)', 'linear-gradient(180deg,#8ea3b9,#b9c8d6 60%,#d9e3ec)'][d.ci];
  }
  const aqiTxt = v => v <= 50 ? '优' : v <= 100 ? '良' : '轻度污染';

  NS.defineApp({
    id: 'weather', name: '天气', icon: 'weather', bundle: '天气.app', procName: 'Weather', keywords: 'weather 天气 气温 预报',
    titlebar: 'toolbar', sidebar: 250, w: 1000, h: 660, minW: 720, minH: 440, single: true, cls: 'wx-win',
    about: { version: '5.0', build: '210.12' },
    init(S) {
      S.weatherNow = () => { const d = cityData(CITIES[0]); return { city: d.city, temp: d.temp, cond: d.cond, hi: d.hi, lo: d.lo, icon: d.icon, hours: d.hrs.slice(1, 6) }; };
    },
    menus: (api, S) => [{ title: '文件', items: [{ label: '关闭', key: '⌘W', disabled: !api.win, action: () => api.close() }] }, S.stdEditMenu(),
      { title: '显示', items: [{ label: '摄氏度', checked: true }, { label: '华氏度', disabled: true }, '-', { label: '刷新', key: '⌘R', disabled: !api.win, action: () => api.wx && api.wx.render() }] }],
    render(body, api) {
      const S = api.shell;
      const W = api.wx = { i: 0 };
      api.toolbar.innerHTML = '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="map" title="地图">' + NS.sym('location') + '</button><button class="mx-tbtn" data-a="list" title="列表">' + NS.sym('view-list') + '</button>';
      body.innerHTML = '<div class="mx-sidebar wx-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索城市或机场"></div><div class="wx-cities"></div></div><div class="mx-main wx-main"><div class="wx-bg"></div><div class="wx-scroll"></div></div>';
      const cities = body.querySelector('.wx-cities'), main = body.querySelector('.wx-scroll'), bgEl = body.querySelector('.wx-bg');
      function renderSb() {
        cities.innerHTML = CITIES.map((c, i) => { const d = cityData(c); return '<div class="wx-c' + (i === W.i ? ' mx-sel' : '') + '" data-i="' + i + '" style="background:' + bg(d) + '"><div class="wx-c-top"><div><b>' + (i === 0 ? '我的位置' : esc(c[0])) + '</b><span>' + (i === 0 ? esc(c[0]) : pad(d.local.getHours()) + ':' + pad(d.local.getMinutes())) + '</span></div><em>' + d.temp + '°</em></div><div class="wx-c-bot"><span>' + d.cond + '</span><span>最高 ' + d.hi + '° 最低 ' + d.lo + '°</span></div></div>'; }).join('');
      }
      function mod(title, ic, body2, cls) { return '<div class="wx-mod' + (cls ? ' ' + cls : '') + '"><div class="wx-mod-h">' + S.A.glyph(ic, { size: 12 }) + ' ' + title + '</div>' + body2 + '</div>'; }
      W.render = function () {
        const d = cityData(CITIES[W.i]);
        bgEl.style.background = bg(d);
        bgEl.className = 'wx-bg' + (d.ci >= 4 && d.ci < 6 ? ' wx-rain' : '') + (d.ci === 6 ? ' wx-snow' : '') + (d.ci === 2 || d.ci === 3 ? ' wx-cloudy' : '');
        const tMin = Math.min(...d.days.map(x => x.lo)), tMax = Math.max(...d.days.map(x => x.hi));
        main.innerHTML = '<div class="wx-hero"><span class="wx-loc">' + (W.i === 0 ? '我的位置' : '') + '</span><h1>' + esc(d.city) + '</h1><div class="wx-temp">' + d.temp + '°</div><div class="wx-cond">' + d.cond + '</div><div class="wx-hl">最高 ' + d.hi + '° 最低 ' + d.lo + '°</div></div>' +
          '<div class="wx-grid">' +
          mod('逐时预报', 'clock', '<p class="wx-sum">' + (d.ci >= 4 ? '预计今天有降水，出门请带伞。' : '今天' + d.cond + '，风速最高可达 ' + d.wind + ' 公里/小时。') + '</p><div class="wx-hours">' + d.hrs.slice(0, 12).map((x, i) => '<div><span>' + (i ? pad(x[0]) + '时' : '现在') + '</span>' + S.A.glyph(x[1], { size: 20 }) + '<b>' + x[2] + '°</b></div>').join('') + '</div>', 'wx-wide') +
          mod('10 日天气预报', 'calendar', '<div class="wx-days">' + d.days.map((x, i) => { const dd = new Date(Date.now() + i * 864e5); const l = (x.lo - tMin) / (tMax - tMin) * 100, r = (x.hi - tMin) / (tMax - tMin) * 100;
            return '<div class="wx-day"><b>' + (i ? '周' + '日一二三四五六'[dd.getDay()] : '今天') + '</b><span class="wx-day-ic">' + S.A.glyph(CONDS[x.k][1], { size: 18 }) + (x.rain ? '<em>' + x.rain + '%</em>' : '') + '</span><span class="wx-lo">' + x.lo + '°</span><span class="wx-bar"><i style="left:' + l + '%;right:' + (100 - r) + '%"></i>' + (i === 0 ? '<u style="left:' + ((d.temp - tMin) / (tMax - tMin) * 100) + '%"></u>' : '') + '</span><span>' + x.hi + '°</span></div>'; }).join('') + '</div>', 'wx-tall') +
          mod('空气质量', 'wind', '<b class="wx-big">' + d.aqi + ' - ' + aqiTxt(d.aqi) + '</b><div class="wx-aqi"><i style="left:' + Math.min(96, d.aqi / 2) + '%"></i></div><p>当前空气质量指数为 ' + d.aqi + '，与昨天类似。</p>') +
          mod('紫外线指数', 'sun-max', '<b class="wx-big">' + d.uv + '</b><span class="wx-sub">' + (d.uv < 3 ? '低' : d.uv < 6 ? '中等' : '高') + '</span><div class="wx-uv"><i style="left:' + (d.uv / 11 * 100) + '%"></i></div><p>' + (d.uv < 3 ? '今天剩余时间紫外线较弱。' : '中午前后请注意防晒。') + '</p>') +
          mod('日落', 'sun', '<b class="wx-big">' + d.set + '</b><svg class="wx-sun" viewBox="0 0 100 40"><path d="M0 34 C 25 34 30 6 50 6 S 75 34 100 34" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/><line x1="0" y1="26" x2="100" y2="26" stroke="rgba(255,255,255,.3)"/><circle cx="62" cy="9" r="3.5" fill="#fff"/></svg><p>日出：' + d.rise + '</p>') +
          mod('风', 'wind', '<div class="wx-wind"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="6" stroke-dasharray="1 4"/><text x="50" y="12" fill="#fff" font-size="9" text-anchor="middle">北</text><path d="M50 80 L50 68 M50 32 L50 16 M45 22 L50 15 L55 22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="rotate(' + (d.wind * 17 % 360) + ' 50 50)"/><text x="50" y="54" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">' + d.wind + '</text><text x="50" y="65" fill="#fff" font-size="7" text-anchor="middle">公里/小时</text></svg></div>') +
          mod('降水量', 'drop', '<b class="wx-big">' + (d.days[0].rain ? Math.round(d.days[0].rain / 10) : 0) + ' 毫米</b><span class="wx-sub">过去 24 小时</span><p>' + (d.days[0].rain ? '预计今天还会有降水。' : '未来 10 天内预计不会有大量降水。') + '</p>') +
          mod('体感温度', 'thermometer', '<b class="wx-big">' + d.feels + '°</b><p>' + (d.feels < d.temp ? '风使体感温度更低。' : '与实际温度相近。') + '</p>') +
          mod('湿度', 'drop', '<b class="wx-big">' + d.hum + '%</b><p>露点温度为 ' + (d.temp - Math.round((100 - d.hum) / 5)) + '°。</p>') +
          mod('能见度', 'sun', '<b class="wx-big">' + d.vis + ' 公里</b><p>' + (d.vis > 15 ? '能见度非常好。' : '能见度一般。') + '</p>') +
          mod('气压', 'thermometer', '<b class="wx-big">' + d.pres + '</b><span class="wx-sub">百帕</span>') +
          '</div><div class="wx-foot">天气数据为离线生成的示例 · BiliBiliOS</div>';
        renderSb();
      };
      cities.addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (c) { W.i = +c.dataset.i; W.render(); main.scrollTop = 0; } });
      body.querySelector('.wx-sb input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const q = e.target.value.trim(); const i = CITIES.findIndex(c => c[0].indexOf(q) >= 0); if (i >= 0) { W.i = i; W.render(); } else api.alert({ icon: S.icon('weather', 64), title: '找不到"' + q + '"', message: '离线模式下只能查看已添加的城市。' }); } });
      api.toolbar.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) api.notify({ title: '天气', body: b.dataset.a === 'map' ? '天气地图在离线复刻中不可用。' : '已是列表视图。' }); });
      api.interval(() => W.render(), 60000);
      W.render();
    }
  });
})();
