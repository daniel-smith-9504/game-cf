/* ===========================================================
   iPadOS · lib/art.js —— 美术包适配：应用图标（圆角遮罩）、状态栏小图标、壁纸（含自绘景深壁纸）
   美术包 OSSim.art.apple 由另一任务同时制作；这里只按 APPLE_ART.md 的 id 调用，缺的自己兜底
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const A = () => (OSSim.art && OSSim.art.apple) || null;

  /* ---------- 图标遮罩：超椭圆（连续曲率圆角，≈22.4% 圆角） ---------- */
  function squirclePath(n) {
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const t = i / 96 * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      pts.push((50 + 50 * x).toFixed(2) + ' ' + (50 + 50 * y).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  NS.SQUIRCLE = squirclePath(5);
  NS.squircleMask = U.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="' + NS.SQUIRCLE + '"/></svg>');

  /* ---------- 应用图标 ---------- */
  const iconCache = Object.create(null);
  NS.iconURL = function (id, date) {
    const art = A();
    date = date || new Date();
    let key = id;
    if (NS.customIcons && NS.customIcons[id]) return U.svgUrl(NS.customIcons[id]);
    if (id === 'calendar') key += ':' + date.toDateString();
    else if (id === 'clock') key += ':' + date.getHours() + ':' + date.getMinutes() + ':' + date.getSeconds();
    if (iconCache[key]) return iconCache[key];
    let svg = '';
    try { svg = art && art.icon ? art.icon(id, { size: 180, mode: 'ios', date }) : ''; } catch (e) { svg = ''; }
    if (!svg) svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#8e8e93"/></svg>';
    if (id === 'clock') { // 时钟图标每秒都变，只缓存最近几个
      Object.keys(iconCache).forEach(k => { if (k.indexOf('clock:') === 0) delete iconCache[k]; });
    }
    return (iconCache[key] = U.svgUrl(svg));
  };
  /* 返回带遮罩的图标 HTML；size 为逻辑像素 */
  NS.iconHTML = function (id, size, extra) {
    return '<div class="pd-icon' + (extra ? ' ' + extra : '') + '" data-icon="' + U.esc(id) + '" style="width:' + size + 'px;height:' + size + 'px">' +
      '<img src="' + NS.iconURL(id) + '" alt="" draggable="false"></div>';
  };
  NS.refreshDynamicIcons = function (root) {
    root.querySelectorAll('.pd-icon[data-icon="clock"] img, .pd-icon[data-icon="calendar"] img').forEach(img => {
      const id = img.parentNode.getAttribute('data-icon');
      const u = NS.iconURL(id);
      if (img.getAttribute('src') !== u) img.setAttribute('src', u);
    });
  };

  /* ---------- 状态栏 / 控制中心小图标 ----------
     优先用美术包（已实现的 glyph），否则用这里的 iOS 状态栏专用画法 */
  NS.glyph = function (name, o) {
    o = o || {};
    const art = A();
    if (art && !art.stub && art.glyphs && art.glyphs.indexOf(name) >= 0) {
      try { return art.glyph(name, o); } catch (e) {}
    }
    if (name === 'cellular' || name === 'wifi' || name === 'battery') return NS.sbGlyph(name, o);
    return NS.sf(name, { size: o.size || 16, color: o.color || 'currentColor' });
  };
  /* 状态栏三件套按 iPhone 状态栏实际比例绘制（17×12 信号、16×12 无线、27×13 电池，电池内显示百分比）
     美术包的 glyph 是 16×16 方形画布，放进状态栏比例不对，所以这三个用这里的 */
  NS.sbGlyph = function (name, o) {
    o = o || {};
    const c = o.color || 'currentColor';
    if (name === 'cellular') {
      const lv = o.level == null ? 4 : o.level;
      let s = '';
      [4, 6.3, 8.6, 11].forEach((hh, i) => {
        s += '<rect x="' + (i * 4.6) + '" y="' + (11.5 - hh) + '" width="3.2" height="' + hh + '" rx="1" fill="' + c + '"' + (i >= lv ? ' opacity=".3"' : '') + '/>';
      });
      return '<svg width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">' + s + '</svg>';
    }
    if (name === 'wifi') {
      const lv = o.level == null ? 3 : o.level;
      const arc = (r, i) => {
        const a0 = -Math.PI / 2 - 0.82, a1 = -Math.PI / 2 + 0.82, cx = 8, cy = 11.6;
        const ri = r - 2.55;
        const p = (rr, a) => (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2);
        const d = i === 0 ? 'M' + cx + ' ' + cy + 'L' + p(r, a0) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(r, a1) + 'Z'
          : 'M' + p(ri, a0) + 'L' + p(r, a0) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(r, a1) + 'L' + p(ri, a1) + 'A' + ri + ' ' + ri + ' 0 0 0 ' + p(ri, a0) + 'Z';
        return '<path d="' + d + '" fill="' + c + '"' + (i >= lv ? ' opacity=".3"' : '') + ' stroke="' + c + '" stroke-width=".6" stroke-linejoin="round"' + (i >= lv ? ' stroke-opacity="0"' : '') + '/>';
      };
      return '<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">' + arc(4.1, 0) + arc(7.5, 1) + arc(10.9, 2) + '</svg>';
    }
    if (name === 'battery') {
      const lv = o.level == null ? 100 : o.level;
      const pct = o.percent, knock = o.knock || '#000';
      const low = lv <= 20 && !o.charging;
      const fillC = o.charging ? '#34c759' : low ? '#ff3b30' : (o.lowPower ? '#ffcc00' : c);
      const w = 22.5 * lv / 100;
      let s = '<rect x=".5" y=".5" width="24" height="12" rx="3.8" fill="' + c + '" opacity="' + (pct ? '.4' : '0') + '" stroke="' + c + '" stroke-opacity=".38"/>' +
        '<path d="M26 4.4v4.2a2.1 2.1 0 0 0 0-4.2z" fill="' + c + '" opacity=".4"/>';
      if (pct) s += '<clipPath id="pd-bclip"><rect x=".5" y=".5" width="24" height="12" rx="3.8"/></clipPath><rect x=".5" y=".5" width="' + (w + 1.5) + '" height="12" fill="' + fillC + '" clip-path="url(#pd-bclip)"/>';
      else s += '<rect x="2" y="2" width="' + Math.max(1.5, w - 1) + '" height="9" rx="2.4" fill="' + fillC + '"/>';
      if (pct) s += '<text x="12.5" y="10.1" text-anchor="middle" font-size="9.6" font-weight="700" fill="' + (low || o.charging || o.lowPower ? '#000' : knock) + '" font-family="-apple-system,\'OSSim Inter\',sans-serif" letter-spacing="-.2">' + Math.round(lv) + '</text>';
      if (o.charging && !pct) s += '<path d="M13.6 2.2 9.4 7.2h3l-1 3.8 4.2-5h-3z" fill="' + knock + '"/>';
      return '<svg width="27.5" height="13" viewBox="0 0 27.5 13" aria-hidden="true">' + s + '</svg>';
    }
    return '';
  };

  /* ---------- 壁纸（全部来自美术包） ---------- */
  const OWN_WALLS = [];
  const wallCache = Object.create(null);
  NS.wallpaperList = function () {
    const art = A();
    const list = (art && art.wallpapers ? art.wallpapers : []).slice();
    const darks = list.map(w => w.dark).filter(Boolean);
    const rest = list.filter(w => !OWN_WALLS.some(o => o.id === w.id) && darks.indexOf(w.id) < 0);
    rest.sort((x, y) => (x.for === 'ios' ? 0 : 1) - (y.for === 'ios' ? 0 : 1));
    return OWN_WALLS.concat(rest);
  };
  /* 返回 { bg: url, fg: url|null }；dark=true 时取美术包标注的深色版本 */
  NS.wallpaper = function (id, o) {
    o = o || {};
    const art = A();
    let wid = id;
    if (o.dark && art && art.wallpapers) { const m = art.wallpapers.find(w => w.id === id); if (m && m.dark) wid = m.dark; }
    const key = wid + ':' + (o.w || 0) + 'x' + (o.h || 0);
    if (wallCache[key]) return wallCache[key];
    let res;
    {
      let url = '';
      try { url = art && art.wallpaper ? art.wallpaper(wid, { w: o.w || 1179, h: o.h || 2556 }) : ''; } catch (e) { url = ''; }
      if (!url) url = U.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5bd9"/><stop offset="1" stop-color="#d06a9a"/></linearGradient></defs><rect width="10" height="20" fill="url(#g)"/></svg>');
      res = { bg: url, fg: null };
    }
    return (wallCache[key] = res);
  };
  NS.avatar = function (size, name) {
    const art = A();
    try { if (art && art.avatar) return art.avatar({ size, name }); } catch (e) {}
    return NS.avatarHTML(name || '我', size);
  };
})();
