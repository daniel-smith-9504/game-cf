/* ===========================================================
   iOS · 天气（一）：彩色天气图标（自绘 SVG）、卡片小图标、城市气候表、天文（日出日落/月相）
   文件由几个独立 IIFE 块组成，通过 NS.weatherParts（下称 W）互相引用：
     W.icon(kind, size)           彩色图标 SVG（sun / moon / cloud-sun / cloud-rain …）
     W.CATALOG / W.forecast(city) 生成 { now, hours[], days[], sun, … }（同一城市同一天结果固定）
     W.bg(...) / W.page(...) / W.tiles(...) / 应用定义在后面几个块
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts = NS.weatherParts || {};

  /* ===================== 彩色图标（32×32） ===================== */
  const SUN = '#ffd60a', RAIN = '#5ac8fa', BOLT = '#ffd60a', CLOUD = '#ffffff';
  const CLOUD_D = 'M9.4 26h14.4a5.9 5.9 0 0 0 .9-11.7 7.7 7.7 0 0 0-14.7-1.6A6.7 6.7 0 0 0 9.4 26z';
  function crescent(cx, cy, r, bx, by, br) {
    const dx = bx - cx, dy = by - cy, d = Math.hypot(dx, dy);
    const a = (r * r - br * br + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
    const mx = cx + a * dx / d, my = cy + a * dy / d;
    const p1 = (mx + h * dy / d).toFixed(2) + ' ' + (my - h * dx / d).toFixed(2), p2 = (mx - h * dy / d).toFixed(2) + ' ' + (my + h * dx / d).toFixed(2);
    return 'M' + p1 + 'A' + r + ' ' + r + ' 0 1 0 ' + p2 + 'A' + br + ' ' + br + ' 0 0 1 ' + p1 + 'Z';
  }
  W.crescent = crescent;
  function sun(cx, cy, r, ray) {
    let s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + SUN + '"/>';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r1 = r + ray * 0.45, r2 = r + ray * 1.25;
      s += '<line x1="' + (cx + Math.cos(a) * r1).toFixed(2) + '" y1="' + (cy + Math.sin(a) * r1).toFixed(2) + '" x2="' + (cx + Math.cos(a) * r2).toFixed(2) + '" y2="' + (cy + Math.sin(a) * r2).toFixed(2) + '" stroke="' + SUN + '" stroke-width="' + (ray * 0.62).toFixed(2) + '" stroke-linecap="round"/>';
    }
    return s;
  }
  const moon = (cx, cy, r) => '<path d="' + crescent(cx, cy, r, cx + r * 0.62, cy - r * 0.5, r * 0.86) + '" fill="#fff"/>';
  const star = (x, y, r) => '<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="#fff"/>';
  const cloud = (tx, ty, k, fill) => '<path d="' + CLOUD_D + '" fill="' + (fill || CLOUD) + '" transform="translate(' + tx + ' ' + ty + ') scale(' + k + ')"/>';
  const drops = (xs, y0, len, c, w) => xs.map(x => '<line x1="' + x + '" y1="' + y0 + '" x2="' + (x - len * 0.38).toFixed(2) + '" y2="' + (y0 + len) + '" stroke="' + (c || RAIN) + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"/>').join('');
  const ICONS = {
    sun: () => sun(16, 16, 6.2, 3.2),
    moon: () => moon(15, 17, 9.5) + star(25, 7, 2.2) + star(27.5, 14, 1.4),
    'cloud-sun': () => sun(20.5, 10.5, 4.6, 2.5) + cloud(-1.2, 2.2, 0.92),
    'cloud-moon': () => '<path d="' + crescent(21, 10.5, 6.5, 25, 7.5, 5.4) + '" fill="#fff"/>' + cloud(-1.2, 2.2, 0.92),
    cloud: () => cloud(0, -1, 1),
    clouds: () => cloud(5, -4.5, 0.82, 'rgba(255,255,255,.55)') + cloud(-1.5, 0, 0.95),
    'cloud-drizzle': () => cloud(0, -4.4, 1) + '<g fill="' + RAIN + '"><circle cx="11" cy="26.5" r="1.25"/><circle cx="16.5" cy="26.5" r="1.25"/><circle cx="22" cy="26.5" r="1.25"/><circle cx="13.6" cy="30" r="1.25"/><circle cx="19.2" cy="30" r="1.25"/></g>',
    'cloud-rain': () => cloud(0, -4.4, 1) + drops([12, 17.5, 23], 24.6, 5.4),
    'cloud-heavyrain': () => cloud(0, -4.4, 1) + drops([9.8, 14.4, 19, 23.6], 24.4, 6.4, RAIN, 2.1),
    'cloud-bolt': () => cloud(0, -4.4, 1) + drops([10.5, 23.8], 24.6, 5, RAIN, 1.9) + '<path d="M17.9 21.3l-4.4 6.3h3.1l-1.4 4.6 5.3-6.8h-3.2l1.5-4.1z" fill="' + BOLT + '"/>',
    'cloud-snow': () => cloud(0, -4.4, 1) + '<g fill="#fff"><circle cx="11.5" cy="26.4" r="1.45"/><circle cx="17" cy="26.4" r="1.45"/><circle cx="22.5" cy="26.4" r="1.45"/><circle cx="14.2" cy="30.2" r="1.45"/><circle cx="19.8" cy="30.2" r="1.45"/></g>',
    'cloud-fog': () => cloud(0, -5.2, 1) + '<g stroke="#fff" stroke-width="2" stroke-linecap="round"><line x1="7" y1="25" x2="25" y2="25"/><line x1="10" y1="29" x2="22" y2="29"/></g>',
    'sun-haze': () => sun(16, 12.5, 5, 2.6) + '<g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".92"><line x1="6" y1="23.5" x2="26" y2="23.5"/><line x1="9" y1="27.5" x2="23" y2="27.5"/></g>',
    sunrise: () => '<path d="M6 25h20" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M10 22.5a6 6 0 0 1 12 0z" fill="' + SUN + '"/><g stroke="' + SUN + '" stroke-width="1.8" stroke-linecap="round"><line x1="16" y1="12" x2="16" y2="14"/><line x1="8.6" y1="15.4" x2="10" y2="16.8"/><line x1="23.4" y1="15.4" x2="22" y2="16.8"/></g><path d="M13 9.5l3-3 3 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    sunset: () => '<path d="M6 25h20" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M10 22.5a6 6 0 0 1 12 0z" fill="' + SUN + '"/><g stroke="' + SUN + '" stroke-width="1.8" stroke-linecap="round"><line x1="16" y1="12" x2="16" y2="14"/><line x1="8.6" y1="15.4" x2="10" y2="16.8"/><line x1="23.4" y1="15.4" x2="22" y2="16.8"/></g><path d="M13 6.5l3 3 3-3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  W.icon = function (kind, size) {
    size = size || 28;
    const f = ICONS[kind] || ICONS.cloud;
    return '<svg class="wx-ic" width="' + size + '" height="' + size + '" viewBox="0 0 32 32" aria-hidden="true">' + f() + '</svg>';
  };

  /* 卡片标题小图标（单色） */
  NS.sfDefine('wx-aqi', 's:M3 7.5c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.4-1.4 5 0|s:M3 12c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.4-1.4 5 0|s:M3 16.5c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.4-1.4 5 0');
  NS.sfDefine('wx-sunset', 'f:M6.8 17.5a5.2 5.2 0 0 1 10.4 0z|s:M2.8 20.5h18.4|s:M12 3v6M9.4 6.4 12 9l2.6-2.6|s:M4 12.6l1.5 1.2M20 12.6l-1.5 1.2');
  NS.sfDefine('wx-wind', 's:M3 9h11.5a3 3 0 1 0-3-3|s:M3 13h15.5a3 3 0 1 1-3 3|s:M3 17h7');
  NS.sfDefine('wx-drop', 'f:M12 2.8c-.3 0-6.6 7.3-6.6 11.6a6.6 6.6 0 0 0 13.2 0C18.6 10.1 12.3 2.8 12 2.8z');
  NS.sfDefine('wx-thermo', 's:M12 2.8a2.3 2.3 0 0 0-2.3 2.3v8.8a4.4 4.4 0 1 0 4.6 0V5.1A2.3 2.3 0 0 0 12 2.8z|C:12,17.4,2.1|s:M12 10.5v6');
  NS.sfDefine('wx-humid', 's:M9 3.5S4 9.6 4 13a5 5 0 0 0 10 0c0-3.4-5-9.5-5-9.5z|s:M16.5 9.5h4M15.8 13.5h4.7M16.5 17.5h4');
  NS.sfDefine('wx-gauge', 's:M4.2 17.8a8.6 8.6 0 1 1 15.6 0|s:M12 13.4 15.6 9|C:12,13.4,1.7|s:M6.3 9.5l1.2 1M12 5.6v1.5M17.7 9.5l-1.2 1');
  NS.sfDefine('wx-uv', 'C:12,12,4.4|s:M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M5.4 18.6l1.5-1.5M17.1 6.9l1.5-1.5');
  NS.sfDefine('wx-moon', 'f:' + crescent(11.5, 12.5, 8.6, 17, 7.5, 7.6));
  NS.sfDefine('wx-calendar', 'r:3,4.5,18,16.5,2.8|s:M3 9.5h18M8 2.5v4M16 2.5v4');
  NS.sfDefine('wx-clock', 'c:12,12,9.2|s:M12 6.8V12l3.6 2.2');
  NS.sfDefine('wx-loc', 'f:M20.4 3.6 3.8 10.7c-.8.3-.7 1.5.1 1.6l7.4 1 1 7.4c.1.8 1.3 1 1.6.2z');
  NS.sfDefine('wx-map', 's:M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2-6-2zM9 4.5v13M15 6.5v13');
  NS.sfDefine('wx-list', 'C:4.8,6.5,1.35|C:4.8,12,1.35|C:4.8,17.5,1.35|s:M9.3 6.5h10.7M9.3 12h10.7M9.3 17.5h10.7');
  NS.sfDefine('wx-chart', 's:M4 19.5h16|R:5.2,12,3,7,1|R:10.5,8,3,11.5,1|R:15.8,4.5,3,15,1');

  /* ===================== 城市气候表 =====================
     base：各月平均气温；amp：昼夜温差；wet：各月降水日概率；aqi：空气质量区间；hum：平均湿度 */
  W.CATALOG = [
    { id: 'sh', name: '上海市', tz: 'Asia/Shanghai', lat: 31.23, lon: 121.47, base: [5, 6, 10, 15, 20, 24, 28, 28, 25, 20, 14, 8], amp: 6, wet: [.35, .4, .42, .45, .45, .55, .5, .45, .4, .3, .3, .3], aqi: [35, 105], hum: 72 },
    { id: 'bj', name: '北京市', tz: 'Asia/Shanghai', lat: 39.9, lon: 116.41, base: [-3, 0, 7, 15, 21, 25, 27, 26, 21, 13, 5, -1], amp: 11, wet: [.05, .08, .1, .15, .2, .35, .5, .45, .25, .15, .1, .05], aqi: [35, 175], hum: 45 },
    { id: 'gz', name: '广州市', tz: 'Asia/Shanghai', lat: 23.13, lon: 113.26, base: [14, 15, 18, 22, 26, 28, 29, 29, 28, 25, 20, 16], amp: 7, wet: [.2, .3, .4, .5, .6, .65, .6, .6, .45, .2, .15, .15], aqi: [30, 85], hum: 70 },
    { id: 'cd', name: '成都市', tz: 'Asia/Shanghai', lat: 30.57, lon: 104.07, base: [6, 8, 12, 17, 21, 24, 26, 26, 22, 18, 13, 8], amp: 6, wet: [.25, .3, .35, .4, .45, .55, .6, .55, .55, .5, .35, .25], aqi: [45, 140], hum: 80 },
    { id: 'hz', name: '杭州市', tz: 'Asia/Shanghai', lat: 30.27, lon: 120.16, base: [5, 7, 11, 17, 22, 25, 29, 28, 24, 19, 13, 7], amp: 7, wet: [.35, .4, .45, .45, .45, .55, .45, .45, .4, .3, .3, .3], aqi: [35, 110], hum: 74 },
    { id: 'sz', name: '深圳市', tz: 'Asia/Shanghai', lat: 22.54, lon: 114.06, base: [15, 16, 19, 23, 26, 28, 29, 29, 28, 25, 21, 17], amp: 6, wet: [.15, .25, .35, .45, .55, .65, .6, .6, .45, .2, .12, .12], aqi: [25, 75], hum: 72 },
    { id: 'hk', name: '香港', tz: 'Asia/Hong_Kong', lat: 22.32, lon: 114.17, base: [16, 17, 19, 23, 26, 28, 29, 29, 28, 26, 22, 18], amp: 5, wet: [.15, .2, .3, .4, .5, .6, .6, .55, .45, .2, .15, .12], aqi: [25, 70], hum: 74 },
    { id: 'tokyo', name: '东京', tz: 'Asia/Tokyo', lat: 35.68, lon: 139.69, base: [6, 7, 10, 15, 19, 22, 26, 27, 24, 18, 13, 8], amp: 7, wet: [.15, .2, .3, .35, .4, .5, .4, .35, .45, .35, .25, .15], aqi: [15, 50], hum: 60 },
    { id: 'seoul', name: '首尔', tz: 'Asia/Seoul', lat: 37.57, lon: 126.98, base: [-2, 1, 6, 13, 18, 23, 25, 26, 21, 15, 7, 0], amp: 9, wet: [.12, .14, .2, .25, .28, .4, .55, .5, .3, .2, .2, .14], aqi: [30, 110], hum: 60 },
    { id: 'sg', name: '新加坡', tz: 'Asia/Singapore', lat: 1.35, lon: 103.82, base: [27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 27, 27], amp: 6, wet: [.5, .4, .45, .5, .5, .45, .45, .45, .45, .5, .6, .6], aqi: [20, 60], hum: 80 },
    { id: 'london', name: '伦敦', tz: 'Europe/London', lat: 51.51, lon: -0.13, base: [5, 5, 7, 10, 13, 16, 19, 18, 16, 12, 8, 6], amp: 5, wet: [.55, .45, .45, .4, .4, .35, .35, .4, .4, .5, .55, .55], aqi: [15, 45], hum: 80 },
    { id: 'paris', name: '巴黎', tz: 'Europe/Paris', lat: 48.86, lon: 2.35, base: [5, 6, 9, 12, 16, 19, 21, 21, 17, 13, 8, 5], amp: 6, wet: [.45, .4, .4, .4, .45, .35, .3, .3, .35, .45, .5, .5], aqi: [20, 55], hum: 76 },
    { id: 'ny', name: '纽约', tz: 'America/New_York', lat: 40.71, lon: -74.0, base: [0, 2, 6, 12, 17, 23, 26, 25, 21, 15, 9, 3], amp: 8, wet: [.3, .3, .35, .35, .35, .35, .35, .3, .3, .3, .3, .3], aqi: [20, 60], hum: 62 },
    { id: 'la', name: '洛杉矶', tz: 'America/Los_Angeles', lat: 34.05, lon: -118.24, base: [14, 15, 16, 17, 19, 21, 24, 24, 23, 21, 17, 14], amp: 10, wet: [.2, .2, .15, .08, .03, .01, .01, .01, .02, .05, .1, .15], aqi: [30, 90], hum: 55 },
    { id: 'sydney', name: '悉尼', tz: 'Australia/Sydney', lat: -33.87, lon: 151.21, base: [23, 23, 22, 19, 16, 13, 13, 14, 16, 18, 20, 22], amp: 7, wet: [.4, .4, .42, .4, .38, .38, .3, .25, .3, .35, .38, .38], aqi: [15, 45], hum: 66 },
    { id: 'reykjavik', name: '雷克雅未克', tz: 'Atlantic/Reykjavik', lat: 64.15, lon: -21.94, base: [0, 0, 1, 3, 7, 10, 12, 11, 8, 5, 2, 0], amp: 4, wet: [.6, .55, .55, .5, .45, .45, .45, .5, .55, .6, .6, .6], aqi: [10, 30], hum: 78 }
  ];
  W.byId = id => W.CATALOG.find(c => c.id === id);
  W.DEFAULT = ['sh', 'bj', 'gz', 'tokyo', 'london', 'ny'];

  /* ---------- 时区 ---------- */
  const fmtCache = {};
  W.tzNow = function (tz, d) {
    d = d || new Date();
    let f = fmtCache[tz];
    if (f === undefined) {
      try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch (e) { f = null; }
      fmtCache[tz] = f;
    }
    let p;
    if (f) { const o = {}; f.formatToParts(d).forEach(x => { o[x.type] = x.value; }); p = { y: +o.year, mo: +o.month, d: +o.day, h: (+o.hour) % 24, m: +o.minute }; }
    else p = { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), m: d.getMinutes() };
    p.off = Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.m) - Math.floor(d.getTime() / 60000) * 60000) / 36e5 * 4) / 4;
    p.dow = new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay();
    return p;
  };

  /* ---------- 天文：日出日落、月相 ---------- */
  const RAD = Math.PI / 180;
  function doy(y, mo, d) { return Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 0)) / 864e5); }
  W.sunTimes = function (lat, lon, y, mo, d, off) {
    const n = doy(y, mo, d);
    const decl = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365) * RAD;
    const B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const noon = 12 - (lon / 15 - off) - eot / 60;
    const cosH = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) / (Math.cos(lat * RAD) * Math.cos(decl));
    const H = Math.acos(U.clamp(cosH, -1, 1)) / RAD / 15;
    return { rise: noon - H, set: noon + H, noon, decl: decl / RAD, polar: cosH > 1 ? 'night' : cosH < -1 ? 'day' : '' };
  };
  W.moon = function (date) {
    const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    const age = (((date.getTime() - ref) / 864e5) % syn + syn) % syn;
    const frac = age / syn, illum = (1 - Math.cos(2 * Math.PI * frac)) / 2;
    const names = ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
    return { age, frac, illum, name: names[Math.round(frac * 8) % 8], toFull: Math.round(((0.5 - frac + 1) % 1) * syn) };
  };
  W.fmtH = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return mm === 60 ? U.pad((hh + 1) % 24) + ':00' : U.pad(hh) + ':' + U.pad(mm); };

  /* ===================== 天气状况 ===================== */
  W.COND = {
    clear: { t: '晴', tn: '晴朗', ic: 'sun', icn: 'moon', bg: 'clear' },
    mostly: { t: '大部晴朗', ic: 'cloud-sun', icn: 'cloud-moon', bg: 'clear' },
    partly: { t: '局部多云', ic: 'cloud-sun', icn: 'cloud-moon', bg: 'partly' },
    cloudy: { t: '多云', ic: 'clouds', bg: 'cloudy' },
    overcast: { t: '阴天', ic: 'cloud', bg: 'cloudy' },
    drizzle: { t: '毛毛雨', ic: 'cloud-drizzle', bg: 'rain' },
    rain: { t: '小雨', ic: 'cloud-rain', bg: 'rain' },
    heavy: { t: '大雨', ic: 'cloud-heavyrain', bg: 'rain' },
    storm: { t: '雷雨', ic: 'cloud-bolt', bg: 'storm' },
    snow: { t: '小雪', ic: 'cloud-snow', bg: 'snow' },
    fog: { t: '雾', ic: 'cloud-fog', bg: 'fog' },
    haze: { t: '霾', ic: 'sun-haze', icn: 'cloud-fog', bg: 'haze' }
  };
  W.condText = (k, night) => (night && W.COND[k].tn) || W.COND[k].t;
  W.condIcon = (k, night) => (night && W.COND[k].icn) || W.COND[k].ic;
  W.isWet = k => ['drizzle', 'rain', 'heavy', 'storm', 'snow'].indexOf(k) >= 0;
})();

/* ===========================================================
   天气（二）：预报数据——只由"城市 + 日期"决定的种子随机（同一天反复打开结果一致，明天会变）
   W.forecast(city, now) → { t(当地时间), days[10], yesterday, hours[25], events[日出日落], now{…}, summary, moon }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts;
  const RAD = Math.PI / 180;

  W.unit = 'C';
  W.T = c => Math.round(W.unit === 'F' ? c * 9 / 5 + 32 : c) + '°';
  W.WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  W.dirName = deg => ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  W.aqiLevel = v => v <= 50 ? ['优', 0] : v <= 100 ? ['良', 1] : v <= 150 ? ['轻度污染', 2] : v <= 200 ? ['中度污染', 3] : v <= 300 ? ['重度污染', 4] : ['严重污染', 5];
  W.uvLevel = v => v <= 2 ? '低' : v <= 5 ? '中等' : v <= 7 ? '高' : v <= 10 ? '很高' : '极高';

  function monthTemp(c, mo, d) {
    const f = (d - 15) / 30, a = mo - 1;
    const b = f >= 0 ? (a + 1) % 12 : (a + 11) % 12;
    return c.base[a] + (c.base[b] - c.base[a]) * Math.abs(f);
  }
  function dateAdd(p, k) { const t = new Date(Date.UTC(p.y, p.mo - 1, p.d + k)); return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() }; }
  W.dateAdd = dateAdd;
  const key = (c, q) => c.id + ':' + q.y + '-' + q.mo + '-' + q.d;
  const noise = (c, q, salt) => U.rng(NS.hash(key(c, q) + salt))() - 0.5;

  /* 某城市某一天（只由城市 + 日期决定） */
  function dayData(c, q) {
    const r = U.rng(NS.hash(key(c, q)));
    const n = k => noise(c, dateAdd(q, k), 'anom');
    const mean = monthTemp(c, q.mo, q.d) + (n(-1) + 2 * n(0) + n(1)) * 2.4;
    const wetP = c.wet[q.mo - 1];
    const r1 = r(), r2 = r(), r3 = r();
    let cond;
    if (r1 < wetP) {
      const s = r1 / wetP;
      cond = s < 0.14 ? (mean > 20 ? 'storm' : 'heavy') : s < 0.62 ? 'rain' : 'drizzle';
      if (mean < 1.5) cond = 'snow';
    } else {
      cond = r2 < 0.28 ? 'clear' : r2 < 0.48 ? 'mostly' : r2 < 0.7 ? 'partly' : r2 < 0.88 ? 'cloudy' : 'overcast';
      if (c.aqi[1] > 100 && (q.mo >= 10 || q.mo <= 3) && r3 < 0.18) cond = 'haze';
      else if (r3 > 0.96) cond = 'fog';
    }
    const wet = W.isWet(cond);
    const ampK = cond === 'clear' || cond === 'mostly' ? 1.15 : wet ? 0.55 : cond === 'overcast' ? 0.6 : 0.85;
    const amp = c.amp * ampK * (0.85 + r() * 0.3);
    const D = {
      q, cond, mean,
      hi: Math.round(mean + amp / 2), lo: Math.round(mean - amp / 2),
      pop: wet ? (cond === 'drizzle' ? 40 + Math.round(r() * 2) * 10 : 60 + Math.round(r() * 3) * 10) : (cond === 'cloudy' || cond === 'overcast') ? Math.round(r() * 2) * 10 : 0,
      rainStart: 2 + Math.floor(r() * 18), rainLen: cond === 'drizzle' ? 3 + Math.floor(r() * 5) : 4 + Math.floor(r() * 9),
      wind: Math.round(5 + r() * 13 + (wet ? 7 : 0) + (cond === 'storm' ? 9 : 0)), windDir: Math.round(r() * 359),
      press: Math.round(1018 - (wet ? 10 : 0) + (r() - 0.5) * 12 + (c.lat > 0 && (q.mo >= 11 || q.mo <= 2) ? 6 : 0)),
      hum: Math.round(U.clamp(c.hum + (wet ? 17 : cond === 'clear' ? -12 : cond === 'fog' ? 20 : 0) + (r() - 0.5) * 10, 18, 98)),
      aqi: Math.round(c.aqi[0] + (c.aqi[1] - c.aqi[0]) * (wet ? r() * 0.3 : cond === 'haze' ? 0.82 + r() * 0.18 : r() * 0.75)),
      mm: wet ? (cond === 'heavy' || cond === 'storm' ? 12 + r() * 25 : cond === 'rain' ? 2 + r() * 8 : cond === 'snow' ? 1 + r() * 4 : 0.4 + r() * 1.4) : 0,
      vis: cond === 'fog' ? 0.5 + r() : cond === 'haze' ? 3 + r() * 4 : wet ? 6 + r() * 8 : 14 + r() * 22,
      seed: r()
    };
    D.gust = D.wind + 6 + Math.round(r() * 12);
    return D;
  }
  /* 温度日变化：05:30 最低、14:30 最高（夜间向次日最低温过渡） */
  function tempAt(days, i, h) {
    const D = days[i], P = days[i - 1] || D, N = days[i + 1] || D, ease = t => 0.5 - 0.5 * Math.cos(Math.PI * U.clamp(t, 0, 1));
    if (h < 5.5) return P.hi + (D.lo - P.hi) * ease((h + 24 - 14.5) / 15);
    if (h <= 14.5) return D.lo + (D.hi - D.lo) * ease((h - 5.5) / 9);
    return D.hi + (N.lo - D.hi) * ease((h - 14.5) / 15);
  }
  function hourCond(D, h) {
    if (W.isWet(D.cond)) return ((h - D.rainStart + 24) % 24) < D.rainLen ? D.cond : (D.cond === 'snow' ? 'overcast' : 'cloudy');
    if (D.cond === 'partly' || D.cond === 'mostly') {
      const v = U.rng(NS.hash(key({ id: 'h' }, D.q) + Math.floor(h / 3)))();
      return v < 0.22 ? 'clear' : v > 0.82 ? 'cloudy' : D.cond;
    }
    if (D.cond === 'fog') return h < 10 || h > 21 ? 'fog' : 'cloudy';
    return D.cond;
  }
  const cloudK = { clear: 1, mostly: 0.9, partly: 0.75, cloudy: 0.5, overcast: 0.35, drizzle: 0.35, rain: 0.3, heavy: 0.22, storm: 0.25, snow: 0.35, fog: 0.4, haze: 0.6 };
  function uvAt(c, D, h, cond) {
    const sinEl = Math.sin(c.lat * RAD) * Math.sin(D.sun.decl * RAD) + Math.cos(c.lat * RAD) * Math.cos(D.sun.decl * RAD) * Math.cos(15 * (h - D.sun.noon) * RAD);
    return Math.max(0, Math.round(12.5 * Math.pow(Math.max(0, sinEl), 2.4) * (cloudK[cond] || 0.6)));
  }
  function feels(T, hum, wind) {
    if (T <= 10 && wind > 4.8) { const v = Math.pow(wind, 0.16); return 13.12 + 0.6215 * T - 11.37 * v + 0.3965 * T * v; }
    if (T >= 26) { const e = hum / 100 * 6.105 * Math.exp(17.27 * T / (237.7 + T)); return T + 0.33 * e - 0.7 * wind / 3.6 - 4; }
    return T - wind / 3.6 * 0.25 + (hum - 60) / 100;
  }
  const dew = (T, rh) => { const g = Math.log(Math.max(1, rh) / 100) + 17.27 * T / (237.7 + T); return 237.7 * g / (17.27 - g); };

  W.forecast = function (c, nowDate) {
    nowDate = nowDate || new Date();
    const t = W.tzNow(c.tz, nowDate);
    const today = { y: t.y, mo: t.mo, d: t.d, dow: t.dow };
    const days = [];
    for (let k = -1; k <= 11; k++) {
      const q = dateAdd(today, k), D = dayData(c, q);
      D.sun = W.sunTimes(c.lat, c.lon, q.y, q.mo, q.d, t.off);
      D.uv = uvAt(c, D, D.sun.noon, D.cond);
      days.push(D);
    }
    const hnow = t.h + t.m / 60;
    const isNight = (D, h) => D.sun.polar === 'night' || (D.sun.polar !== 'day' && (h < D.sun.rise || h >= D.sun.set));
    const hourAt = k => {
      const abs = t.h + k, di = 1 + Math.floor(abs / 24), h = ((abs % 24) + 24) % 24, D = days[di];
      const cond = hourCond(D, h), wet = W.isWet(cond);
      return { k, h, di, cond, night: isNight(D, h + (k ? 0 : t.m / 60)), temp: Math.round(tempAt(days, di, k === 0 ? hnow : h)),
        pop: wet ? D.pop : Math.max(0, D.pop - 40), mm: wet ? D.mm / D.rainLen : 0 };
    };
    const hours = [];
    for (let k = 0; k <= 24; k++) hours.push(hourAt(k));
    // 日出日落插在逐小时里
    const events = [];
    [1, 2].forEach(di => {
      const D = days[di], base = (di - 1) * 24;
      if (D.sun.polar) return;
      [['sunrise', D.sun.rise], ['sunset', D.sun.set]].forEach(([kind, at]) => {
        const rel = base + at - hnow;
        if (rel > 0 && rel < 24) events.push({ kind, rel, label: W.fmtH(at) });
      });
    });
    // 当前
    const D = days[1], cur = hours[0];
    let past = 0, next = 0;
    for (let k = -24; k < 0; k++) past += hourAt(k).mm;
    for (let k = 0; k < 24; k++) next += hours[k].mm;
    const temp = tempAt(days, 1, hnow);
    const hum = Math.round(U.clamp(D.hum + (W.isWet(cur.cond) ? 8 : 0) - (temp - D.mean) * 2.2, 15, 99));
    const now = {
      temp, cond: cur.cond, night: cur.night, hum, dew: Math.round(dew(temp, hum)),
      feels: Math.round(feels(temp, hum, D.wind)), wind: D.wind, gust: D.gust, windDir: D.windDir,
      press: D.press, pressTrend: D.press - days[0].press, vis: D.vis, aqi: D.aqi, aqiY: days[0].aqi,
      uv: uvAt(c, D, hnow, cur.cond), uvMax: D.uv, uvLater: Math.max.apply(null, hours.slice(1, 25 - t.h).map(x => uvAt(c, days[x.di], x.h, x.cond)).concat([0])),
      mmPast: Math.round(past * 10) / 10, mmNext: Math.round(next * 10) / 10
    };
    // 逐小时摘要（卡片标题那段话）
    let summary = '';
    const ctext = x => x.cond === 'clear' ? '晴朗' : W.condText(x.cond, x.night);
    for (let k = 1; k <= 12; k++) {
      const x = hours[k];
      if (W.isWet(x.cond) !== W.isWet(cur.cond) || (W.condIcon(x.cond) !== W.condIcon(cur.cond) && k > 1)) {
        const hh = U.pad(x.h) + ':00';
        summary = W.isWet(cur.cond) && !W.isWet(x.cond) ? '预计 ' + hh + ' 左右雨停。' : W.isWet(x.cond) ? '预计 ' + hh + ' 左右有' + ctext(x) + '。' : '预计 ' + hh + ' 左右转为' + ctext(x) + '。';
        break;
      }
    }
    if (!summary) summary = '今天剩余时间将保持' + ctext(cur) + '天气。';
    summary += D.gust >= 20 ? '阵风最高可达 ' + D.gust + ' km/h。' : '风速最高可达 ' + D.wind + ' km/h。';
    return { city: c, t, hnow, days: days.slice(1, 11), yesterday: days[0], hours, events, now, summary, moon: W.moon(nowDate), sun: D.sun };
  };
})();

/* ===========================================================
   天气（三）：动态背景（渐变 + 云团 + 星空 + 太阳光晕 + 雨/雪粒子画布 + 闪电）、
   城市页骨架：顶部大温度、逐小时预报卡片、10 日预报卡片（温度条渐变、当前温度点）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts;

  /* ---------- 背景配色：上 / 中 / 下 + 卡片底色 ---------- */
  const GRAD = {
    clear: ['#1f62bd', '#3f86d6', '#7cb6ec', 'rgba(22,72,150,.34)'],
    partly: ['#36689e', '#5a8bbd', '#93b4d4', 'rgba(36,74,118,.34)'],
    cloudy: ['#4f6276', '#728599', '#9eabb9', 'rgba(48,62,78,.34)'],
    rain: ['#38434f', '#515d69', '#717c87', 'rgba(32,40,50,.36)'],
    storm: ['#222932', '#363f4a', '#525c67', 'rgba(16,20,26,.4)'],
    snow: ['#73869b', '#9aabbd', '#c6d0db', 'rgba(60,78,100,.3)'],
    fog: ['#767c80', '#959a9d', '#b6b9ba', 'rgba(70,74,78,.32)'],
    haze: ['#857f72', '#a19a89', '#c0b8a4', 'rgba(92,84,68,.32)'],
    'clear-n': ['#050b20', '#0d1a40', '#22386b', 'rgba(12,20,48,.42)'],
    'partly-n': ['#0b1330', '#1a284d', '#31436c', 'rgba(14,22,46,.42)'],
    'cloudy-n': ['#131924', '#242d3b', '#3a4453', 'rgba(14,18,26,.42)'],
    'rain-n': ['#0f141b', '#1c232c', '#303944', 'rgba(8,12,18,.44)'],
    'storm-n': ['#090c11', '#161b22', '#282f38', 'rgba(6,8,12,.46)'],
    'snow-n': ['#1d2531', '#343e4c', '#545f6d', 'rgba(14,20,30,.4)'],
    'fog-n': ['#202429', '#34393e', '#4a4f55', 'rgba(14,16,20,.42)'],
    'haze-n': ['#1f1d19', '#35322c', '#4d4840', 'rgba(16,14,10,.42)'],
    dusk: ['#1f3b73', '#5c5f93', '#e0977a', 'rgba(36,44,90,.34)']
  };
  W.bgKind = function (f, cond, night) {
    cond = cond || f.now.cond; night = night == null ? f.now.night : night;
    const k = W.COND[cond].bg;
    const h = f.hnow, s = f.sun;
    if ((k === 'clear' || k === 'partly') && !s.polar && (Math.abs(h - s.set) < 0.7 || Math.abs(h - s.rise) < 0.6)) return 'dusk';
    return night ? k + '-n' : k;
  };
  W.grad = kind => { const g = GRAD[kind] || GRAD.cloudy; return 'linear-gradient(180deg,' + g[0] + ' 0%,' + g[1] + ' 48%,' + g[2] + ' 100%)'; };
  W.cardTint = kind => (GRAD[kind] || GRAD.cloudy)[3];

  /* 云团：多个径向渐变叠成一朵蓬松的云 */
  function cloudPuff(r, col, a) {
    const n = 5 + Math.floor(r() * 4), g = [];
    for (let i = 0; i < n; i++) {
      const x = 12 + r() * 76, y = 38 + r() * 34 - Math.abs(x - 50) * 0.25, k = (0.5 + r() * 0.5) * a;
      g.push('radial-gradient(closest-side at ' + x.toFixed(1) + '% ' + y.toFixed(1) + '%, rgba(' + col + ',' + k.toFixed(2) + ') 0%, rgba(' + col + ',' + (k * 0.55).toFixed(2) + ') 48%, rgba(' + col + ',0) 100%)');
    }
    return g.join(',');
  }
  W.bgHTML = function (kind, seed) {
    const r = U.rng(seed || 7);
    const base = kind.replace('-n', ''), night = /-n$/.test(kind);
    let h = '<div class="wx-bg" style="background:' + W.grad(kind) + '">';
    if (kind === 'clear' || kind === 'dusk') h += '<div class="wx-sunglow' + (kind === 'dusk' ? ' dusk' : '') + '"></div><div class="wx-rays"></div>';
    if (night && (base === 'clear' || base === 'partly')) {
      const star = n => { let s = []; for (let i = 0; i < n; i++) s.push((r() * 420).toFixed(0) + 'px ' + (r() * 520).toFixed(0) + 'px 0 ' + (r() < 0.15 ? '.6px' : '0') + ' rgba(255,255,255,' + (0.35 + r() * 0.6).toFixed(2) + ')'); return s.join(','); };
      h += '<div class="wx-stars s1" style="box-shadow:' + star(70) + '"></div><div class="wx-stars s2" style="box-shadow:' + star(45) + '"></div>';
    }
    const nC = { clear: 0, dusk: 1, partly: 3, cloudy: 5, rain: 5, storm: 5, snow: 4, fog: 3, haze: 2 }[base] || 0;
    if (nC) {
      const col = night ? (base === 'partly' ? '150,165,195' : '110,122,140') : base === 'rain' || base === 'storm' ? '196,203,212' : base === 'dusk' ? '255,214,200' : '255,255,255';
      const alpha = night ? 0.42 : base === 'partly' ? 0.75 : base === 'haze' ? 0.3 : 0.62;
      for (let i = 0; i < nC; i++) {
        const w = 300 + r() * 260, top = (base === 'partly' ? 4 : -6) + r() * (base === 'cloudy' || base === 'rain' || base === 'storm' ? 46 : 26);
        const dur = 70 + r() * 80, delay = -r() * dur;
        h += '<div class="wx-cloud" style="width:' + w.toFixed(0) + 'px;height:' + (w * (0.42 + r() * 0.16)).toFixed(0) + 'px;top:' + top.toFixed(1) + '%;animation-duration:' + dur.toFixed(0) + 's;animation-delay:' + delay.toFixed(1) + 's;background:' + cloudPuff(r, col, alpha) + '"></div>';
      }
    }
    if (base === 'fog' || base === 'haze') h += '<div class="wx-fogband b1"></div><div class="wx-fogband b2"></div>';
    if (base === 'rain' || base === 'storm' || base === 'snow') h += '<canvas class="wx-fx" data-fx="' + (base === 'snow' ? 'snow' : base) + '"></canvas>';
    if (base === 'storm') h += '<div class="wx-flash"></div>';
    return h + '</div>';
  };

  /* ---------- 雨 / 雪 粒子（只在当前页、应用在前台时跑） ---------- */
  W.fx = function (canvas, kind, heavy) {
    const ctx = canvas.getContext('2d');
    let raf = 0, parts = [], w = 0, h = 0, last = 0, on = false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return false;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = kind === 'snow' ? 90 : kind === 'storm' ? 170 : heavy ? 150 : 95;
      parts = [];
      for (let i = 0; i < n; i++) parts.push(spawn(true));
      return true;
    }
    function spawn(any) {
      const z = 0.35 + Math.random() * 0.65;
      return kind === 'snow'
        ? { x: Math.random() * w, y: any ? Math.random() * h : -6, z, vy: 28 + z * 42, ph: Math.random() * 6.28, r: 0.8 + z * 2.2 }
        : { x: Math.random() * (w + 80), y: any ? Math.random() * h : -30, z, vy: 620 + z * 680, len: 10 + z * 18 };
    }
    function frame(now) {
      if (!on) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      if (kind === 'snow') {
        ctx.fillStyle = '#fff';
        parts.forEach((p, i) => {
          p.y += p.vy * dt; p.ph += dt * 1.3; p.x += Math.sin(p.ph) * 12 * dt * p.z;
          if (p.y > h + 6) parts[i] = spawn(false);
          ctx.globalAlpha = 0.35 + p.z * 0.55; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        });
      } else {
        ctx.lineCap = 'round';
        parts.forEach((p, i) => {
          p.y += p.vy * dt; p.x -= p.vy * dt * 0.12;
          if (p.y > h + 30) parts[i] = spawn(false);
          ctx.globalAlpha = 0.16 + p.z * 0.32; ctx.strokeStyle = '#dfe9f5'; ctx.lineWidth = 0.6 + p.z * 0.9;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len * 0.12, p.y - p.len); ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    return {
      start() { if (on) return; if (!parts.length || canvas.clientWidth !== w) { if (!resize()) return; } on = true; last = 0; raf = requestAnimationFrame(frame); },
      stop() { on = false; cancelAnimationFrame(raf); }
    };
  };

  /* ---------- 温度色：冷（蓝）→ 适中（青绿）→ 暖（黄橙）→ 热（红） ---------- */
  const TSTOP = [[-15, [70, 110, 255]], [-3, [80, 160, 250]], [6, [94, 204, 220]], [13, [146, 214, 112]], [19, [247, 214, 78]], [25, [248, 160, 60]], [31, [242, 96, 46]], [40, [214, 40, 40]]];
  W.tempColor = function (t) {
    if (t <= TSTOP[0][0]) return 'rgb(' + TSTOP[0][1] + ')';
    for (let i = 1; i < TSTOP.length; i++) {
      if (t <= TSTOP[i][0]) {
        const a = TSTOP[i - 1], b = TSTOP[i], k = (t - a[0]) / (b[0] - a[0]);
        return 'rgb(' + a[1].map((v, j) => Math.round(v + (b[1][j] - v) * k)).join(',') + ')';
      }
    }
    return 'rgb(' + TSTOP[TSTOP.length - 1][1] + ')';
  };

  /* ---------- 卡片外壳 ---------- */
  W.card = (cls, icon, title, body, headHTML) => '<section class="wx-card ' + cls + '"><div class="wx-card-bg"></div><div class="wx-card-h">' +
    (headHTML || (NS.sf(icon, { size: 13, weight: 2.2 }) + '<span>' + title + '</span>')) + '</div><div class="wx-card-b">' + body + '</div></section>';

  /* 顶部 */
  W.heroHTML = function (f, here) {
    const n = f.now, d0 = f.days[0];
    return '<div class="wx-head"><div class="wx-h-place">' + U.esc(here ? '我的位置' : f.city.name) + '</div>' +
      '<div class="wx-h-sub">' + (here ? U.esc(f.city.name) : '') + '</div>' +
      '<div class="wx-h-big"><div class="wx-h-temp">' + W.T(n.temp).replace('°', '') + '<i>°</i></div>' +
      '<div class="wx-h-cond">' + W.condText(n.cond, n.night) + '</div><div class="wx-h-hl">最高' + W.T(d0.hi) + ' 最低' + W.T(d0.lo) + '</div></div>' +
      '<div class="wx-h-mini">' + W.T(n.temp) + ' | ' + W.condText(n.cond, n.night) + '</div></div>';
  };

  /* 逐小时 */
  W.hourlyHTML = function (f) {
    const cols = [];
    f.hours.forEach((x, i) => {
      if (i > 0 || true) {
        const label = i === 0 ? '现在' : U.pad(x.h) + '时';
        cols.push('<div class="wx-hr"><span class="t">' + label + '</span><span class="i">' + W.icon(W.condIcon(x.cond, x.night), 28) +
          (x.pop >= 30 ? '<b>' + x.pop + '%</b>' : '') + '</span><span class="v">' + W.T(x.temp) + '</span></div>');
      }
      f.events.forEach(e => {
        if (e.rel > i && e.rel <= i + 1 && i < 24) cols.push('<div class="wx-hr ev"><span class="t">' + e.label + '</span><span class="i">' + W.icon(e.kind, 28) + '</span><span class="v">' + (e.kind === 'sunset' ? '日落' : '日出') + '</span></div>');
      });
    });
    return W.card('wx-c-hourly', '', '', '<div class="wx-hours ios-hscroll"><div class="wx-hours-in">' + cols.join('') + '</div></div>',
      '<div class="wx-sum">' + U.esc(f.summary) + '</div>');
  };

  /* 10 日 */
  W.dailyHTML = function (f) {
    const ds = f.days;
    const mn = Math.min.apply(null, ds.map(d => d.lo).concat([f.now.temp])), mx = Math.max.apply(null, ds.map(d => d.hi).concat([f.now.temp]));
    const span = Math.max(1, mx - mn), pos = v => ((v - mn) / span * 100).toFixed(2);
    const rows = ds.map((d, i) => {
      const L = (d.lo - mn) / span, R = (d.hi - mn) / span;
      const bar = '<span class="wx-bar"><i style="left:' + (L * 100).toFixed(2) + '%;width:' + Math.max(2, (R - L) * 100).toFixed(2) + '%;background:linear-gradient(90deg,' + W.tempColor(d.lo) + ',' + W.tempColor((d.lo + d.hi) / 2) + ',' + W.tempColor(d.hi) + ')"></i>' +
        (i === 0 ? '<em style="left:' + pos(f.now.temp) + '%"></em>' : '') + '</span>';
      return '<div class="wx-day"><span class="dn">' + (i === 0 ? '今天' : W.WD[d.q.dow]) + '</span><span class="di">' + W.icon(W.condIcon(d.cond, false), 28) +
        (d.pop >= 30 ? '<b>' + d.pop + '%</b>' : '') + '</span><span class="lo">' + W.T(d.lo) + '</span>' + bar + '<span class="hi">' + W.T(d.hi) + '</span></div>';
    }).join('');
    return W.card('wx-c-daily', 'wx-calendar', '10 日天气预报', rows);
  };
})();

/* ===========================================================
   天气（四）：方格卡片——空气质量、紫外线、日落/日出曲线、风（罗盘）、降水、体感温度、湿度、能见度、气压（表盘）、月相；页脚
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts;
  const RAD = Math.PI / 180;
  const fx = (v, d) => v.toFixed(d == null ? 1 : d);

  /* 日出日落曲线：一整天的太阳高度，地平线以上亮、以下暗，当前时刻一个发光太阳点 */
  function sunCurve(f) {
    const s = f.sun, Wd = 140, H = 52, mid = 30, A = 22, id = 'wxsc-' + f.city.id;
    if (s.polar) return '';
    const c0 = Math.cos(2 * Math.PI * (s.set - s.noon) / 24);
    const e = t => (Math.cos(2 * Math.PI * (t - s.noon) / 24) - c0) / (1 - c0);
    const yOf = t => mid - e(t) * A * (e(t) > 0 ? 1 : 0.55);
    let d = '';
    for (let i = 0; i <= 48; i++) { const t = i / 2; d += (i ? 'L' : 'M') + fx(t / 24 * Wd) + ' ' + fx(yOf(t)); }
    const nx = f.hnow / 24 * Wd, ny = yOf(f.hnow);
    return '<svg class="wx-suncurve" viewBox="0 0 ' + Wd + ' ' + H + '" preserveAspectRatio="none"><defs><clipPath id="' + id + '-up"><rect x="0" y="0" width="' + Wd + '" height="' + mid + '"/></clipPath><clipPath id="' + id + '-past"><rect x="0" y="0" width="' + fx(nx) + '" height="' + H + '"/></clipPath></defs>' +
      '<path d="' + d + '" class="dim"/><g clip-path="url(#' + id + '-up)"><path d="' + d + '" class="up"/><path d="' + d + '" class="past" clip-path="url(#' + id + '-past)"/></g>' +
      '<line x1="0" y1="' + mid + '" x2="' + Wd + '" y2="' + mid + '" class="hz"/>' +
      '<circle cx="' + fx(nx) + '" cy="' + fx(ny) + '" r="6" class="glow"/><circle cx="' + fx(nx) + '" cy="' + fx(ny) + '" r="3.2" class="dot"/></svg>';
  }
  /* 风向罗盘 */
  function windDial(n) {
    let t = '';
    for (let i = 0; i < 72; i++) {
      const a = i * 5 * RAD, big = i % 18 === 0, r1 = 46, r2 = big ? 41 : 43.5;
      t += '<line x1="' + fx(50 + Math.sin(a) * r1) + '" y1="' + fx(50 - Math.cos(a) * r1) + '" x2="' + fx(50 + Math.sin(a) * r2) + '" y2="' + fx(50 - Math.cos(a) * r2) + '" class="' + (big ? 'b' : '') + '"/>';
    }
    const lab = [['北', 50, 15], ['东', 86, 53.5], ['南', 50, 91], ['西', 14, 53.5]].map(x => '<text x="' + x[1] + '" y="' + x[2] + '">' + x[0] + '</text>').join('');
    const rot = (n.windDir + 180) % 360;
    return '<svg class="wx-wdial" viewBox="0 0 100 100"><g class="tk">' + t + '</g><g class="lb">' + lab + '</g>' +
      '<g transform="rotate(' + rot + ' 50 50)"><line x1="50" y1="90" x2="50" y2="64" class="ar"/><line x1="50" y1="36" x2="50" y2="14" class="ar"/><path d="M50 7l5 9h-10z" class="ah"/><circle cx="50" cy="91" r="2.6" class="at"/></g>' +
      '<circle cx="50" cy="50" r="15" class="hub"/><text x="50" y="50" class="sp">' + n.wind + '</text><text x="50" y="59" class="un">km/h</text></svg>';
  }
  /* 气压表盘：270° 刻度弧，当前值一根白刻度 + 中间箭头 */
  function pressDial(n) {
    const lo = 960, hi = 1060, v = U.clamp(n.press, lo, hi), a0 = -135, a1 = 135;
    let t = '';
    for (let i = 0; i <= 50; i++) {
      const a = (a0 + (a1 - a0) * i / 50) * RAD;
      t += '<line x1="' + fx(50 + Math.sin(a) * 44) + '" y1="' + fx(50 - Math.cos(a) * 44) + '" x2="' + fx(50 + Math.sin(a) * 37) + '" y2="' + fx(50 - Math.cos(a) * 37) + '"/>';
    }
    const av = (a0 + (a1 - a0) * (v - lo) / (hi - lo)) * RAD;
    const cur = '<line x1="' + fx(50 + Math.sin(av) * 46) + '" y1="' + fx(50 - Math.cos(av) * 46) + '" x2="' + fx(50 + Math.sin(av) * 34) + '" y2="' + fx(50 - Math.cos(av) * 34) + '" class="cur"/>';
    const tr = n.pressTrend > 1 ? 'M50 18l-5 7h10z' : n.pressTrend < -1 ? 'M50 26l-5-7h10z' : 'M44 22h12';
    return '<svg class="wx-pdial" viewBox="0 0 100 100"><g class="tk">' + t + '</g>' + cur + '<path d="' + tr + '" class="tr"/>' +
      '<text x="50" y="55" class="pv">' + n.press.toLocaleString('en-US') + '</text><text x="50" y="68" class="un">hPa</text><text x="24" y="92" class="lh">低</text><text x="76" y="92" class="lh">高</text></svg>';
  }
  /* 月相 */
  function moonSVG(m) {
    const R = 30, cx = 50, cy = 50, k = Math.cos(2 * Math.PI * m.frac), rx = fx(Math.abs(k) * R, 2);
    const wax = m.frac < 0.5;
    let d;
    if (wax) d = 'M' + cx + ' ' + (cy - R) + 'A' + R + ' ' + R + ' 0 0 1 ' + cx + ' ' + (cy + R) + 'A' + rx + ' ' + R + ' 0 0 ' + (k > 0 ? 0 : 1) + ' ' + cx + ' ' + (cy - R) + 'Z';
    else d = 'M' + cx + ' ' + (cy - R) + 'A' + R + ' ' + R + ' 0 0 0 ' + cx + ' ' + (cy + R) + 'A' + rx + ' ' + R + ' 0 0 ' + (k > 0 ? 1 : 0) + ' ' + cx + ' ' + (cy - R) + 'Z';
    return '<svg class="wx-moonimg" viewBox="0 0 100 100"><defs><radialGradient id="wxmoon-g" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fbfbf6"/><stop offset="1" stop-color="#cfcfc8"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="' + R + '" fill="rgba(255,255,255,.1)"/><path d="' + d + '" fill="url(#wxmoon-g)"/>' +
      '<g fill="rgba(120,120,110,.22)"><circle cx="42" cy="40" r="5"/><circle cx="58" cy="58" r="7"/><circle cx="60" cy="38" r="3"/><circle cx="40" cy="62" r="3.5"/></g></svg>';
  }
  const tile = (cls, icon, title, body) => W.card('wx-tile ' + cls, icon, title, body);

  W.tilesHTML = function (f) {
    const n = f.now, s = f.sun, out = [];
    // 空气质量（通栏）
    const [lv, li] = W.aqiLevel(n.aqi);
    const bands = [50, 100, 150, 200, 300, 500], lo = li ? bands[li - 1] : 0;
    const aPos = (li + U.clamp((n.aqi - lo) / (bands[li] - lo), 0, 1)) / 6 * 100;
    const dy = n.aqi - n.aqiY;
    out.push(W.card('wx-c-aqi wide', 'wx-aqi', '空气质量', '<div class="wx-v1">' + n.aqi + '</div><div class="wx-v2">' + lv + '</div>' +
      '<div class="wx-scale aqi"><em style="left:' + fx(aPos) + '%"></em></div><p class="wx-tx">目前的空气质量指数为 ' + n.aqi + '，' + (Math.abs(dy) <= 12 ? '与昨天此时的情况相似。' : dy > 0 ? '比昨天此时差。' : '比昨天此时好。') + '</p>'));
    // 紫外线
    const uvTxt = f.now.night || (n.uv === 0 && f.hnow > s.set - 1) ? '日落前紫外线指数将一直较低。' : n.uvLater >= 3 ? '今天剩余时间里最高为 ' + n.uvLater + '。' : '今天剩余时间里紫外线指数较低。';
    out.push(tile('wx-t-uv', 'wx-uv', '紫外线指数', '<div class="wx-v1">' + n.uv + '</div><div class="wx-v2">' + W.uvLevel(n.uv) + '</div><div class="wx-scale uv"><em style="left:' + fx(U.clamp(n.uv / 11, 0, 1) * 100) + '%"></em></div><p class="wx-tx">' + uvTxt + '</p>'));
    // 日落 / 日出
    const day = !f.now.night && f.hnow < s.set;
    const nextRise = f.hnow > s.rise ? f.days[1].sun.rise : s.rise;
    out.push(tile('wx-t-sun', 'wx-sunset', day ? '日落' : '日出', '<div class="wx-v1">' + W.fmtH(day ? s.set : nextRise) + '</div>' + sunCurve(f) +
      '<p class="wx-tx wx-bot">' + (day ? '日出：' + W.fmtH(s.rise) : '日落：' + W.fmtH(s.set)) + '</p>'));
    // 风（通栏）
    out.push(W.card('wx-c-wind wide', 'wx-wind', '风', '<div class="wx-wind"><div class="wx-wrows">' +
      '<div><span>风速</span><b>' + n.wind + ' km/h</b></div><div><span>阵风</span><b>' + n.gust + ' km/h</b></div><div><span>风向</span><b>' + n.windDir + '° ' + W.dirName(n.windDir) + '</b></div></div>' + windDial(n) + '</div>'));
    // 降水
    out.push(tile('wx-t-rain', 'wx-drop', '降水', '<div class="wx-v1">' + (n.mmPast >= 10 ? Math.round(n.mmPast) : n.mmPast) + ' 毫米</div><div class="wx-v3">过去 24 小时</div>' +
      '<p class="wx-tx wx-bot">' + (n.mmNext > 0.2 ? '预计未来 24 小时降水 ' + (n.mmNext >= 10 ? Math.round(n.mmNext) : n.mmNext) + ' 毫米。' : '未来 24 小时预计无降水。') + '</p>'));
    // 体感温度
    const fd = n.feels - n.temp;
    out.push(tile('wx-t-feels', 'wx-thermo', '体感温度', '<div class="wx-v1">' + W.T(n.feels) + '</div><div class="wx-v3">实际：' + W.T(n.temp) + '</div>' +
      '<p class="wx-tx wx-bot">' + (fd < -1.5 ? '风使体感温度更低。' : fd > 1.5 ? '湿度使体感温度更高。' : '与实际温度相近。') + '</p>'));
    // 湿度
    out.push(tile('wx-t-hum', 'wx-humid', '湿度', '<div class="wx-v1">' + n.hum + '%</div><p class="wx-tx wx-bot">目前露点温度为 ' + W.T(n.dew) + '。</p>'));
    // 能见度
    const vis = n.vis >= 10 ? Math.round(n.vis) : fx(n.vis);
    out.push(tile('wx-t-vis', 'eye', '能见度', '<div class="wx-v1">' + vis + ' 公里</div><p class="wx-tx wx-bot">' + (n.vis >= 10 ? '目前能见度很好。' : n.vis >= 4 ? '目前能见度一般。' : f.now.cond === 'haze' ? '霾使能见度降低。' : '雾使能见度降低。') + '</p>'));
    // 气压
    out.push(tile('wx-t-press', 'wx-gauge', '气压', pressDial(n)));
    // 月相
    out.push(tile('wx-t-moon', 'wx-moon', '月相', '<div class="wx-moonrow">' + moonSVG(f.moon) + '</div><div class="wx-v3 c">' + f.moon.name + '</div>' +
      '<p class="wx-tx wx-bot c">照明度 ' + Math.round(f.moon.illum * 100) + '%</p>'));
    return out.join('');
  };
  W.footHTML = f => '<div class="wx-foot"><div><b>' + U.esc(f.city.name) + '天气</b> · <span class="wx-link" data-act="maps">在"地图"中打开</span></div>' +
    '<p>了解有关<span class="wx-link">天气数据</span>和<span class="wx-link">地图数据</span>的更多信息</p></div>';
})();

/* ===========================================================
   天气（五）：应用——多城市左右翻页（跟手 + 弹簧）、滚动时顶部收起与卡片标题吸顶、底部工具栏（地图 / 页码点 / 列表）、
   城市列表（搜索添加、编辑删除、°C/°F）、卡片放大进入城市页
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.defineApp({
    id: 'weather', name: '天气', icon: 'weather', category: 'info', statusBar: 'light', bg: '#1f62bd',
    render(view, api) {
      W.unit = api.store.get('unit', 'C');
      let ids = api.store.get('cities', null) || W.DEFAULT.slice();
      ids = ids.filter(id => W.byId(id));
      let idx = U.clamp(api.store.get('page', 0), 0, ids.length - 1);
      let pages = [], anim = null, listOn = false, editing = false, lastHour = -1;
      const root = U.h('<div class="wx"><div class="wx-pager"><div class="wx-strip"></div></div>' +
        '<div class="wx-toolbar"><button class="wx-tb-btn" data-act="map">' + NS.sf('wx-map', { size: 24, weight: 1.7 }) + '</button><div class="wx-dots"></div>' +
        '<button class="wx-tb-btn" data-act="list">' + NS.sf('wx-list', { size: 24, weight: 1.8 }) + '</button></div>' +
        '<div class="wx-list"><div class="wx-l-bar"><button class="wx-l-more">' + NS.sf('ellipsis-circle', { size: 24, weight: 1.6 }) + '</button></div>' +
        '<div class="wx-l-scroll ios-scroll"><div class="wx-l-in"><div class="wx-l-title">天气</div><div class="wx-l-search"></div><div class="wx-l-cards"></div><div class="wx-l-res"></div>' +
        '<p class="wx-l-foot">了解有关<span class="wx-link">天气数据</span>和<span class="wx-link">地图数据</span>的更多信息</p></div></div></div></div>');
      view.appendChild(root);
      const pager = U.q('.wx-pager', root), strip = U.q('.wx-strip', root), dotsEl = U.q('.wx-dots', root), toolbar = U.q('.wx-toolbar', root);
      const listEl = U.q('.wx-list', root), cardsEl = U.q('.wx-l-cards', root), resEl = U.q('.wx-l-res', root);
      const Wd = () => api.screen.w;

      /* ---------- 城市页 ---------- */
      function build() {
        pages.forEach(p => p.fx && p.fx.stop());
        strip.innerHTML = '';
        root.classList.toggle('wx-small', api.screen.h < 760);
        pages = ids.map((id, i) => {
          const city = W.byId(id), f = W.forecast(city), kind = W.bgKind(f);
          const el = U.h('<div class="wx-page" style="left:' + (i * 100) + '%;--wx-card:' + W.cardTint(kind) + '">' + W.bgHTML(kind, NS.hash(id)) + W.heroHTML(f, i === 0) +
            '<div class="wx-scroll ios-scroll"><div class="wx-inner"><div class="wx-spacer"></div><div class="wx-grid">' + W.hourlyHTML(f) + W.dailyHTML(f) + W.tilesHTML(f) + '</div>' + W.footHTML(f) + '</div></div></div>');
          strip.appendChild(el);
          const pg = { el, f, kind, city, scroll: U.q('.wx-scroll', el), head: U.q('.wx-head', el), cards: U.qa('.wx-card', el) };
          const cv = U.q('.wx-fx', el);
          if (cv) pg.fx = W.fx(cv, cv.getAttribute('data-fx'), f.now.cond === 'heavy');
          pg.scroll.addEventListener('scroll', () => sticky(pg), { passive: true });
          U.on(el, 'click', '[data-act=maps]', () => api.open('maps'));
          return pg;
        });
        dotsEl.innerHTML = ids.map((id, i) => i === 0 ? '<i class="loc">' + NS.sf('wx-loc', { size: 9 }) + '</i>' : '<i></i>').join('');
        lastHour = new Date().getHours();
        setX(-idx * Wd()); paintDots(); pages.forEach(sticky); syncFx();
        paintList();
      }
      /* 顶部收起 + 卡片标题吸顶（卡片从吸顶线开始被裁掉，标题停在线下） */
      function sticky(pg) {
        if (!pg.el.offsetParent) return;
        const y = pg.scroll.scrollTop, m = api.screen, small = m.h < 760;
        const heroH = m.sat + (small ? 214 : 244), S = m.sat + (small ? 74 : 80);
        const p = U.clamp(y / (heroH - S), 0, 1);
        const h = pg.head;
        if (!h._q) h._q = { place: U.q('.wx-h-place', h), sub: U.q('.wx-h-sub', h), big: U.q('.wx-h-big', h), mini: U.q('.wx-h-mini', h) };
        const q = h._q;
        q.place.style.transform = 'translateY(' + (-p * (small ? 22 : 26)).toFixed(1) + 'px)';
        q.sub.style.opacity = String(U.clamp(1 - p * 2.2, 0, 1));
        q.big.style.transform = 'translateY(' + (-Math.max(0, y) * 0.62).toFixed(1) + 'px)';
        q.big.style.opacity = String(U.clamp(1 - p * 1.5, 0, 1));
        q.mini.style.opacity = String(U.clamp((p - 0.55) / 0.4, 0, 1));
        q.mini.style.transform = 'translateY(' + ((1 - p) * 10).toFixed(1) + 'px)';
        pg.cards.forEach(c => {
          const top = c.offsetTop + (c.offsetParent ? c.offsetParent.offsetTop : 0) - y;
          const over = S - top;
          if (!c._q) c._q = { h: U.q('.wx-card-h', c), b: U.q('.wx-card-b', c) };
          if (over > 0) {
            const ch = c.offsetHeight, hh = c._q.h.offsetHeight;
            const o2 = Math.min(over, ch - hh);
            c.style.clipPath = 'inset(' + over.toFixed(1) + 'px 0 0 0 round 15px)';
            c._q.h.style.transform = 'translateY(' + o2.toFixed(1) + 'px)';
            c._q.b.style.clipPath = 'inset(' + Math.max(0, over + hh - c._q.b.offsetTop).toFixed(1) + 'px 0 0 0)';
            c.classList.add('stuck');
          } else if (c.classList.contains('stuck')) {
            c.style.clipPath = ''; c._q.h.style.transform = ''; c._q.b.style.clipPath = ''; c.classList.remove('stuck');
          }
        });
      }

      /* ---------- 翻页 ---------- */
      function setX(x) { strip.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; strip._x = x; }
      function paintDots() {
        U.qa('i', dotsEl).forEach((d, i) => d.classList.toggle('on', i === idx));
        pages.forEach((p, i) => p.el.classList.toggle('cur', i === idx));
        farOut(idx, idx);
      }
      /* 离当前页较远的页面隐藏（省掉大量毛玻璃合成），翻页动画途经的页面保持可见 */
      function farOut(a, b) { const lo = Math.min(a, b) - 1, hi = Math.max(a, b) + 1; pages.forEach((p, i) => p.el.classList.toggle('far', i < lo || i > hi)); }
      function syncFx() {
        const live = api.isActive() && !listOn;
        pages.forEach((p, i) => { if (p.fx) { if (live && i === idx) p.fx.start(); else p.fx.stop(); } });
        root.style.background = pages[idx] ? W.grad(pages[idx].kind) : '';
      }
      function go(i, v) {
        i = U.clamp(i, 0, pages.length - 1);
        const changed = i !== idx, from = Math.round(-(strip._x || 0) / Wd());
        idx = i; api.store.set('page', i);
        if (anim) anim.stop();
        paintDots(); farOut(from, i);
        anim = NS.spring({ from: strip._x || 0, to: -i * Wd(), velocity: v || 0, response: 0.42, damping: 1, onUpdate: setX, onDone: () => farOut(idx, idx) });
        if (changed) { NS.haptic(4); syncFx(); }
      }
      api.pan(pager, {
        axis: 'x', threshold: 8,
        filter: e => !listOn && !e.target.closest('.ios-hscroll'),
        start() { if (anim) anim.stop(); this.x0 = strip._x || 0; },
        move(p) {
          const min = -(pages.length - 1) * Wd();
          setX(NS.rubberBand(this.x0 + p.dx, min, 0, Wd() * 0.6));
        },
        end(p) {
          const cur = -(strip._x || 0) / Wd();
          let t = Math.round(cur);
          if (p.vx < -350) t = Math.ceil(cur - 0.02); else if (p.vx > 350) t = Math.floor(cur + 0.02);
          go(t, p.vx);
        }
      });
      U.on(dotsEl, 'click', 'i', (e, d) => go(U.qa('i', dotsEl).indexOf(d)));

      /* ---------- 工具栏 ---------- */
      U.on(toolbar, 'click', '.wx-tb-btn', (e, b) => {
        const a = b.getAttribute('data-act');
        if (a === 'list') openList(true);
        else if (a === 'map') W.openMap && W.openMap(api, root, pages[idx]);
      });

      /* ---------- 城市列表 ---------- */
      const sb = api.ui.searchBar({ placeholder: '搜索城市或机场', onInput: search, onCancel: () => search('') });
      U.q('.wx-l-search', listEl).appendChild(sb.el);
      function paintList() {
        const now = new Date();
        cardsEl.innerHTML = pages.map((p, i) => {
          const f = p.f, n = f.now, t = W.tzNow(p.city.tz, now);
          return '<div class="wx-lc" data-i="' + i + '" style="background:' + W.grad(p.kind) + '">' + (p.kind.indexOf('clear') < 0 && p.kind !== 'dusk' ? '<div class="wx-lc-cl"></div>' : '') +
            (i > 0 ? '<button class="wx-lc-del">' + NS.sf('minus-circle-fill', { size: 24, color: '#ff453a', knock: '#fff' }) + '</button>' : '') +
            '<div class="wx-lc-l"><b>' + U.esc(i === 0 ? '我的位置' : p.city.name) + '</b><span>' + (i === 0 ? U.esc(p.city.name) : U.pad(t.h) + ':' + U.pad(t.m)) + '</span></div>' +
            '<div class="wx-lc-c">' + W.condText(n.cond, n.night) + '</div><div class="wx-lc-t">' + W.T(n.temp) + '</div><div class="wx-lc-hl">最高' + W.T(f.days[0].hi) + ' 最低' + W.T(f.days[0].lo) + '</div></div>';
        }).join('');
        cardsEl.classList.toggle('editing', editing);
      }
      U.on(cardsEl, 'click', '.wx-lc', (e, c) => {
        const i = +c.getAttribute('data-i');
        if (e.target.closest('.wx-lc-del')) {
          ids.splice(i, 1); api.store.set('cities', ids);
          if (idx >= ids.length) idx = ids.length - 1;
          build(); return;
        }
        if (editing) return;
        idx = i; api.store.set('page', i); setX(-i * Wd()); paintDots();
        openList(false, c);
      });
      function search(q) {
        cardsEl.style.display = q ? 'none' : '';
        if (!q) { resEl.innerHTML = ''; return; }
        const hits = W.CATALOG.filter(c => c.name.indexOf(q) >= 0 || c.id.indexOf(q.toLowerCase()) >= 0);
        resEl.innerHTML = hits.length ? hits.map(c => '<div class="wx-l-hit" data-id="' + c.id + '">' + U.esc(c.name) + (ids.indexOf(c.id) >= 0 ? '<span>已添加</span>' : '') + '</div>').join('') : '<div class="wx-l-none">无结果</div>';
      }
      U.on(resEl, 'click', '.wx-l-hit', (e, el) => {
        const id = el.getAttribute('data-id');
        if (ids.indexOf(id) < 0) { ids.push(id); api.store.set('cities', ids); }
        idx = ids.indexOf(id); sb.clear(); search(''); sb.el.classList.remove('focused'); sb.input.blur();
        build(); openList(false);
      });
      U.q('.wx-l-more', listEl).addEventListener('click', e => {
        api.sheet({ menu: true, dark: true, anchor: e.currentTarget, items: [
          { text: editing ? '完成' : '编辑列表', icon: 'pencil', onTap: () => { editing = !editing; paintList(); } },
          { text: '天气提醒通知', icon: 'bell', checked: !!api.store.get('alerts', false), onTap: () => {
            const on = !api.store.get('alerts', false); api.store.set('alerts', on);
            if (on) { try { const f = W.forecast(W.byId('sh')), d1 = f.days[1]; api.notify({ title: '上海市 · 明天', body: W.condText(d1.cond) + '，最高 ' + W.T(d1.hi) + '，最低 ' + W.T(d1.lo) + '。' }); } catch (err) {} }
          } },
          { sep: true, text: '摄氏度', checked: W.unit === 'C', onTap: () => setUnit('C') },
          { text: '华氏度', checked: W.unit === 'F', onTap: () => setUnit('F') }
        ] });
      });
      function setUnit(u) { W.unit = u; api.store.set('unit', u); const ys = pages.map(p => p.scroll.scrollTop); build(); pages.forEach((p, i) => { p.scroll.scrollTop = ys[i] || 0; }); }

      /* 列表 ↔ 城市页：城市页从卡片放大 / 缩回卡片 */
      function frame(p, r) {
        const w = Wd(), h = api.screen.h, k0 = r.w / w;
        const k = lerp(k0, 1, p), tx = lerp(r.x, 0, p), ty = lerp(r.y, 0, p);
        const visH = lerp(r.h / k0, h, p), rad = lerp(18 / k0, 0, p);
        pager.style.transformOrigin = '0 0';
        pager.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
        pager.style.clipPath = 'inset(0 0 ' + Math.max(0, h - visH).toFixed(1) + 'px 0 round ' + rad.toFixed(1) + 'px)';
        pager.style.opacity = String(U.clamp(p * 2.4, 0, 1));
        toolbar.style.opacity = String(U.clamp(p * 1.6 - 0.6, 0, 1));
        listEl.style.opacity = String(U.clamp(1 - p * 1.4, 0, 1));
      }
      function cardRect(i) {
        const c = U.q('.wx-lc[data-i="' + i + '"]', cardsEl);
        if (!c) return { x: 16, y: 200, w: Wd() - 32, h: 117 };
        const vr = view.getBoundingClientRect(), r = c.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        return { x: (r.left - vr.left) / sc, y: (r.top - vr.top) / sc, w: r.width / sc, h: r.height / sc };
      }
      let lanim = null;
      function openList(show) {
        if (lanim) lanim.stop();
        if (show) { paintList(); editing = false; cardsEl.classList.remove('editing'); }
        listOn = true; syncFx();
        root.classList.add('wx-listing');
        listEl.classList.add('on');
        const r = cardRect(idx);
        const from = show ? 1 : 0, to = show ? 0 : 1;
        lanim = NS.spring({
          from, to, response: 0.5, damping: show ? 1 : 0.92, onUpdate: p => frame(p, r),
          onDone: () => {
            lanim = null;
            if (!show) { listOn = false; root.classList.remove('wx-listing'); listEl.classList.remove('on'); pager.style.transform = ''; pager.style.clipPath = ''; pager.style.opacity = ''; toolbar.style.opacity = ''; listEl.style.opacity = ''; syncFx(); }
          }
        });
      }

      build();
      api.on('minute', () => {
        if (new Date().getHours() !== lastHour) { const ys = pages.map(p => p.scroll.scrollTop); build(); pages.forEach((p, i) => { p.scroll.scrollTop = ys[i] || 0; }); }
        else if (listOn) paintList();
      });
      api.on('resize', () => { setX(-idx * Wd()); pages.forEach(sticky); });
      return {
        onShow(params) {
          if (params && params.city) { const i = ids.indexOf(params.city); if (i >= 0) go(i); }
          setX(-idx * Wd()); syncFx(); pages.forEach(sticky);
        },
        onHide() { pages.forEach(p => p.fx && p.fx.stop()); }
      };
    }
  });
})();

/* ===========================================================
   天气（六）：天气地图——简化海岸线 + 气温/降水/空气质量色层（城市数据反距离插值）+ 城市温度气泡，可拖动；"完成"关闭
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const W = NS.weatherParts;
  const RAD = Math.PI / 180;
  NS.sfDefine('wx-layers', 's:M12 3.5 2.8 8.2 12 13l9.2-4.8z|s:M2.8 12.2 12 17l9.2-4.8|s:M2.8 16.2 12 21l9.2-4.8');

  /* 粗略海岸线（经度, 纬度）：中国东部、朝鲜半岛、日本、台湾、海南 */
  const LAND = [
    [[96, 50], [135, 50], [135, 43.2], [131.5, 42.8], [130.6, 42.4], [129.7, 41], [128.4, 38.6], [129.4, 37], [129.4, 35.4], [128.6, 35], [126.5, 34.4], [126.3, 35.6], [126.7, 36.8], [126.1, 37.6], [125.2, 38], [124.6, 39.6], [123.5, 39.8], [121.6, 39], [121.4, 39.9], [122.2, 40.6], [121.2, 40.9], [119.6, 39.9], [118.2, 39.1], [117.7, 38.4], [118.9, 37.3], [120.6, 37.8], [122.6, 37.4], [122.3, 36.8], [120.3, 36], [119.3, 35], [120.3, 34.3], [120.9, 32.6], [121.9, 31.7], [121.9, 30.9], [121.3, 30.6], [122.1, 29.9], [121.6, 28.6], [121, 27.9], [120.3, 27], [119.6, 26.3], [119.4, 25.3], [118.6, 24.6], [117.8, 24], [116.6, 23], [115.4, 22.7], [114.3, 22.3], [113.6, 22.2], [112.9, 21.8], [111.6, 21.5], [110.4, 21.2], [110.3, 20.4], [109.8, 21.4], [108.6, 21.7], [107.8, 21.5], [106.6, 20.6], [105.8, 19.4], [106.6, 17.6], [107.6, 16.4], [108.8, 15.3], [109.3, 13.2], [109.2, 11.6], [96, 11.6]],
    [[108.6, 19.2], [109.6, 18.2], [110.6, 18.7], [111, 19.7], [110.6, 20.1], [109.6, 20], [108.7, 19.8]],
    [[120.1, 23.1], [120.7, 22], [121, 22.6], [121.6, 23.9], [121.9, 24.9], [121.5, 25.3], [120.9, 24.8], [120.3, 24]],
    [[129.8, 33.2], [130.6, 33.9], [131.9, 33.6], [132, 32.6], [131.4, 31.4], [130.6, 31.1], [130.2, 31.6], [129.7, 32.6]],
    [[130.9, 34], [132.4, 35.4], [134.5, 35.6], [135.8, 35.6], [136.7, 36.9], [137.4, 37.3], [138.8, 37.8], [139.6, 38.6], [139.9, 40], [140, 41.3], [141.4, 41.4], [141.9, 39.6], [141.6, 38.4], [141, 37.4], [140.8, 35.8], [140.3, 35.1], [139.8, 35], [139.2, 35.2], [138.8, 34.6], [137.6, 34.6], [136.8, 34.4], [135.8, 33.5], [135.1, 33.9], [133.4, 34.3], [132.2, 33.8]],
    [[132.6, 34.2], [134.2, 34.2], [134.6, 33.7], [133.6, 33.3], [132.9, 32.8], [132.4, 33.4]],
    [[140, 41.6], [140.6, 42.6], [141.3, 43.4], [141.7, 45.3], [142.6, 44.6], [144.2, 44.1], [145.6, 43.3], [143.4, 42], [141.2, 41.8]]
  ];
  const LAYERS = [['temp', '气温'], ['rain', '降水'], ['aqi', '空气质量']];

  W.openMap = function (api, host, pg) {
    const c0 = pg.city, lon0 = c0.lon, lat0 = c0.lat;
    const Wd = api.screen.w, Hd = api.screen.h;
    const kx = Wd / 22, ky = kx / Math.cos(lat0 * RAD);
    const SPAN = [34, 26];   // 世界范围：经度 ±34、纬度 ±26
    const WW = Math.round(SPAN[0] * 2 * kx), WH = Math.round(SPAN[1] * 2 * ky);
    const P = (lon, lat) => [(lon - (lon0 - SPAN[0])) * kx, ((lat0 + SPAN[1]) - lat) * ky];
    let layer = 'temp', ox = -(WW / 2 - Wd / 2), oy = -(WH / 2 - Hd * 0.46);
    const el = U.h('<div class="wx-map"><div class="wx-map-world" style="width:' + WW + 'px;height:' + WH + 'px"><canvas class="wx-map-heat"></canvas>' +
      '<svg class="wx-map-land" viewBox="0 0 ' + WW + ' ' + WH + '" width="' + WW + '" height="' + WH + '"></svg><div class="wx-map-pins"></div></div>' +
      '<div class="wx-map-top"><button class="wx-map-done">完成</button><button class="wx-map-btn" data-act="layer">' + NS.sf('wx-layers', { size: 22, weight: 1.8 }) + '</button></div>' +
      '<button class="wx-map-me">' + NS.sf('wx-loc', { size: 18 }) + '</button>' +
      '<div class="wx-map-legend"><b></b><i></i><div><span></span><span></span></div></div></div>');
    host.appendChild(el);
    const world = U.q('.wx-map-world', el), cv = U.q('.wx-map-heat', el), svg = U.q('.wx-map-land', el), pins = U.q('.wx-map-pins', el);
    function grid() {
      let g = '';
      for (let lo = Math.ceil((lon0 - SPAN[0]) / 5) * 5; lo < lon0 + SPAN[0]; lo += 5) { const x = P(lo, lat0)[0].toFixed(1); g += '<line class="gr" x1="' + x + '" y1="0" x2="' + x + '" y2="' + WH + '"/>'; }
      for (let la = Math.ceil((lat0 - SPAN[1]) / 5) * 5; la < lat0 + SPAN[1]; la += 5) { const y = P(lon0, la)[1].toFixed(1); g += '<line class="gr" x1="0" y1="' + y + '" x2="' + WW + '" y2="' + y + '"/>'; }
      return g;
    }
    svg.innerHTML = LAND.map(poly => '<path d="M' + poly.map(p => P(p[0], p[1]).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z"/>').join('') +
      grid();
    const fs = W.CATALOG.map(c => ({ c, f: W.forecast(c) })).filter(o => Math.abs(o.c.lon - lon0) < SPAN[0] + 6 && Math.abs(o.c.lat - lat0) < SPAN[1] + 6);
    // 平滑噪声（让色层有天气系统那种团块感）
    const nz = (x, y, s) => Math.sin(x * 0.31 + s) * Math.cos(y * 0.27 - s * 0.7) + 0.6 * Math.sin((x + y) * 0.13 + s * 1.7) + 0.4 * Math.cos(x * 0.57 - y * 0.41 + s);
    const seed = (new Date().getDate() + new Date().getHours() / 24) * 1.3;
    function value(lon, lat) {
      let sw = 0, sv = 0;
      const base = layer === 'temp' ? 27 - 0.62 * (lat - 10) + nz(lon, lat, seed) * 1.6 : layer === 'aqi' ? 45 + nz(lon, lat, seed) * 15 + (lon < 122 && lat > 25 ? 25 : 0) : Math.max(0, nz(lon * 1.4, lat * 1.4, seed * 2) - 0.6) * 1.6;
      fs.forEach(o => {
        const d2 = Math.pow((o.c.lon - lon) * Math.cos(lat * RAD), 2) + Math.pow(o.c.lat - lat, 2) + 0.4;
        const w = 1 / (d2 * d2);
        const v = layer === 'temp' ? o.f.now.temp : layer === 'aqi' ? o.f.now.aqi : (W.isWet(o.f.now.cond) ? (o.f.now.cond === 'heavy' || o.f.now.cond === 'storm' ? 2.2 : 1.2) : 0);
        sw += w; sv += w * v;
      });
      const wb = 0.004;
      return (sv + base * wb) / (sw + wb);
    }
    const color = v => {
      if (layer === 'temp') return W.tempColor(v);
      if (layer === 'aqi') { const s = [[0, [62, 209, 107]], [60, [255, 214, 10]], [110, [255, 159, 10]], [160, [255, 69, 58]], [230, [191, 90, 242]]]; let a = s[0], b = s[s.length - 1]; for (let i = 1; i < s.length; i++) if (v <= s[i][0]) { a = s[i - 1]; b = s[i]; break; } const k = U.clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return 'rgb(' + a[1].map((x, j) => Math.round(x + (b[1][j] - x) * k)) + ')'; }
      return v < 0.25 ? 'rgba(0,0,0,0)' : v < 0.9 ? 'rgba(48,209,88,.85)' : v < 1.6 ? 'rgba(255,214,10,.9)' : 'rgba(255,69,58,.9)';
    };
    function paint() {
      const cell = 8, gw = Math.ceil(WW / cell), gh = Math.ceil(WH / cell);
      const small = document.createElement('canvas'); small.width = gw; small.height = gh;
      const sc = small.getContext('2d');
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const lon = lon0 - SPAN[0] + (i * cell) / kx, lat = lat0 + SPAN[1] - (j * cell) / ky;
        sc.fillStyle = color(value(lon, lat)); sc.fillRect(i, j, 1, 1);
      }
      cv.width = gw * 2; cv.height = gh * 2;
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(small, 0, 0, cv.width, cv.height);
      const placed = [];
      pins.innerHTML = fs.slice().sort((a, b) => (b.c.id === c0.id) - (a.c.id === c0.id)).map(o => {
        const p = P(o.c.lon, o.c.lat), n = o.f.now, me = o.c.id === c0.id;
        if (placed.some(q => Math.abs(q[0] - p[0]) < 50 && Math.abs(q[1] - p[1]) < 40)) return '';
        placed.push(p);
        const txt = layer === 'temp' ? W.T(n.temp) : layer === 'aqi' ? String(n.aqi) : W.icon(W.condIcon(n.cond, n.night), 20);
        const bg = layer === 'temp' ? W.tempColor(n.temp) : layer === 'aqi' ? color(n.aqi) : 'rgba(40,44,52,.85)';
        return '<div class="wx-pin' + (me ? ' me' : '') + '" style="left:' + p[0].toFixed(1) + 'px;top:' + p[1].toFixed(1) + 'px"><b style="background:' + bg + '">' + txt + '</b><span>' + U.esc(o.c.name) + '</span></div>';
      }).join('');
      const lg = U.q('.wx-map-legend', el);
      U.q('b', lg).textContent = LAYERS.find(l => l[0] === layer)[1];
      U.q('i', lg).style.background = layer === 'temp' ? 'linear-gradient(90deg,' + [-10, 0, 10, 20, 30, 40].map(W.tempColor).join(',') + ')' : layer === 'aqi' ? 'linear-gradient(90deg,#3ed16b,#ffd60a,#ff9f0a,#ff453a,#bf5af2)' : 'linear-gradient(90deg,#30d158,#ffd60a,#ff453a)';
      const lab = layer === 'temp' ? [W.T(-10), W.T(40)] : layer === 'aqi' ? ['优', '严重'] : ['小', '大'];
      U.qa('span', lg).forEach((s, i) => { s.textContent = lab[i]; });
    }
    const place = () => { world.style.transform = 'translate3d(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px,0)'; };
    paint(); place();
    api.pan(el, {
      axis: 'any', threshold: 4, filter: e => !e.target.closest('button'),
      start() { this.o = [ox, oy]; },
      move(p) { ox = U.clamp(this.o[0] + p.dx, Wd - WW, 0); oy = U.clamp(this.o[1] + p.dy, Hd - WH, 0); place(); }
    });
    U.q('.wx-map-me', el).addEventListener('click', () => {
      const t = [-(WW / 2 - Wd / 2), -(WH / 2 - Hd * 0.46)], s = [ox, oy];
      NS.tween({ from: 0, to: 1, duration: 420, ease: 'inout', onUpdate: k => { ox = s[0] + (t[0] - s[0]) * k; oy = s[1] + (t[1] - s[1]) * k; place(); } });
    });
    U.q('[data-act=layer]', el).addEventListener('click', e => {
      api.sheet({ menu: true, anchor: e.currentTarget, items: LAYERS.map(l => ({ text: l[1], checked: layer === l[0], onTap: () => { layer = l[0]; paint(); } })) });
    });
    const setY = y => { el.style.transform = y ? 'translate3d(0,' + y.toFixed(1) + 'px,0)' : ''; };
    setY(Hd);
    NS.spring({ from: Hd, to: 0, response: 0.5, damping: 1, onUpdate: setY });
    U.q('.wx-map-done', el).addEventListener('click', () => {
      NS.spring({ from: 0, to: Hd, response: 0.42, damping: 1, onUpdate: setY, onDone: () => el.remove() });
    });
  };
})();
