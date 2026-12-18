/* ===========================================================
   iOS · lib/art.js —— 美术包适配：应用图标（圆角遮罩）、状态栏小图标、壁纸（含自绘景深壁纸）
   美术包 OSSim.art.apple 由另一任务同时制作；这里只按 APPLE_ART.md 的 id 调用，缺的自己兜底
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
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
    if (id === 'calendar') key += ':' + date.toDateString();
    else if (id === 'clock') key += ':' + date.getHours() + ':' + date.getMinutes() + ':' + date.getSeconds();
    if (iconCache[key]) return iconCache[key];
    let svg = '';
    if (NS.customIcons && NS.customIcons[id]) svg = NS.customIcons[id]();
    else if (id.indexOf('sa-') === 0 && OSSim.storeApps) { try { svg = OSSim.storeApps.icon(id.slice(3), { size: 180, style: 'apple', rounded: false }); } catch (e) { svg = ''; } }
    else try { svg = art && art.icon ? art.icon(id, { size: 180, mode: 'ios', date }) : ''; } catch (e) { svg = ''; }
    if (!svg) svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#8e8e93"/></svg>';
    if (id === 'clock') { // 时钟图标每秒都变，只缓存最近几个
      Object.keys(iconCache).forEach(k => { if (k.indexOf('clock:') === 0) delete iconCache[k]; });
    }
    return (iconCache[key] = U.svgUrl(svg));
  };
  /* 返回带遮罩的图标 HTML；size 为逻辑像素 */
  NS.iconHTML = function (id, size, extra) {
    return '<div class="ios-icon' + (extra ? ' ' + extra : '') + '" data-icon="' + U.esc(id) + '" style="width:' + size + 'px;height:' + size + 'px">' +
      '<img src="' + NS.iconURL(id) + '" alt="" draggable="false"></div>';
  };
  NS.refreshDynamicIcons = function (root) {
    root.querySelectorAll('.ios-icon[data-icon="clock"] img, .ios-icon[data-icon="calendar"] img').forEach(img => {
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
      if (pct) s += '<clipPath id="ios-bclip"><rect x=".5" y=".5" width="24" height="12" rx="3.8"/></clipPath><rect x=".5" y=".5" width="' + (w + 1.5) + '" height="12" fill="' + fillC + '" clip-path="url(#ios-bclip)"/>';
      else s += '<rect x="2" y="2" width="' + Math.max(1.5, w - 1) + '" height="9" rx="2.4" fill="' + fillC + '"/>';
      if (pct) s += '<text x="12.5" y="10.1" text-anchor="middle" font-size="9.6" font-weight="700" fill="' + (low || o.charging || o.lowPower ? '#000' : knock) + '" font-family="-apple-system,\'OSSim Inter\',sans-serif" letter-spacing="-.2">' + Math.round(lv) + '</text>';
      if (o.charging && !pct) s += '<path d="M13.6 2.2 9.4 7.2h3l-1 3.8 4.2-5h-3z" fill="' + knock + '"/>';
      return '<svg width="27.5" height="13" viewBox="0 0 27.5 13" aria-hidden="true">' + s + '</svg>';
    }
    return '';
  };

  /* ---------- 壁纸 ---------- */
  /* 自绘景深壁纸：黎明群山。bg = 天空+远山；fg = 前景主峰（盖在锁屏时间上面，形成景深） */
  function peaks(layer) {
    const W = 393, H = 852;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">';
    s += '<defs>' +
      '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1640"/><stop offset=".2" stop-color="#1f2f78"/><stop offset=".36" stop-color="#5a4b9e"/><stop offset=".47" stop-color="#c47a9b"/><stop offset=".55" stop-color="#f6a98a"/><stop offset=".62" stop-color="#ffd3a1"/><stop offset="1" stop-color="#ffe2b8"/></linearGradient>' +
      '<radialGradient id="sun" cx=".58" cy=".57" r=".36"><stop offset="0" stop-color="#fff4d6" stop-opacity="1"/><stop offset=".18" stop-color="#ffd8a0" stop-opacity=".75"/><stop offset=".5" stop-color="#ff9f86" stop-opacity=".25"/><stop offset="1" stop-color="#ff8f7a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59ac6"/><stop offset="1" stop-color="#eab3b2"/></linearGradient>' +
      '<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a64a8"/><stop offset="1" stop-color="#b58aa8"/></linearGradient>' +
      '<linearGradient id="m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#43386f"/><stop offset="1" stop-color="#5e4a7f"/></linearGradient>' +
      '<linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3170"/><stop offset=".35" stop-color="#28215a"/><stop offset=".7" stop-color="#171338"/><stop offset="1" stop-color="#0d0b22"/></linearGradient>' +
      '<linearGradient id="lit" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#ffc9b2" stop-opacity=".95"/><stop offset=".45" stop-color="#c98aa8" stop-opacity=".55"/><stop offset="1" stop-color="#4a3a7a" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9bd" stop-opacity="0"/><stop offset=".5" stop-color="#ffd9bd" stop-opacity=".5"/><stop offset="1" stop-color="#ffd9bd" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7a7a0" stop-opacity=".55"/><stop offset="1" stop-color="#1a1638" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    if (layer === 'bg') {
      s += '<rect width="' + W + '" height="' + H + '" fill="url(#sk)"/><rect width="' + W + '" height="' + H + '" fill="url(#sun)"/>';
      const r = U.rng(7);
      for (let i = 0; i < 60; i++) s += '<circle cx="' + (r() * W).toFixed(1) + '" cy="' + (r() * 230).toFixed(1) + '" r="' + (0.35 + r() * 0.85).toFixed(2) + '" fill="#fff" opacity="' + (0.2 + r() * 0.6).toFixed(2) + '"/>';
      s += '<path d="M0 452 L34 432 L70 446 L108 412 L146 436 L186 404 L226 430 L268 410 L306 436 L350 418 L393 434 L393 600 L0 600Z" fill="url(#m1)" opacity=".8"/>';
      s += '<rect y="418" width="' + W + '" height="90" fill="url(#fog)"/>';
      s += '<path d="M0 492 L46 466 L92 488 L140 452 L188 484 L246 458 L298 490 L350 468 L393 482 L393 640 L0 640Z" fill="url(#m2)"/>';
      s += '<path d="M0 548 C40 530 80 540 120 556 C170 576 230 560 280 548 C330 536 370 546 393 556 L393 852 L0 852Z" fill="url(#m3)"/>';
    }
    // 前景主峰：峰顶压住时间下半部分（景深）；两侧山坡较低，露出背景的霞光与远山
    s += '<path d="M-10 560 C40 520 78 470 112 416 C140 372 166 318 190 262 C202 234 214 206 226 188 C230 182 236 182 240 188 C254 210 268 236 286 270 C306 306 330 350 356 388 C370 408 384 420 404 432 L404 852 L-10 852Z" fill="url(#fg)"/>' +
      '<path d="M226 188 C214 206 202 234 190 262 C166 318 140 372 112 416 C148 392 170 366 186 334 C192 360 190 392 198 420 C206 360 214 290 232 196 C230 190 228 189 226 188Z" fill="url(#lit)"/>' +
      '<path d="M226 188 C230 182 236 182 240 188 C246 197 250 206 254 216 C247 212 241 218 237 228 C233 220 228 217 220 216 C222 206 224 196 226 188Z" fill="#fff0e8" opacity=".92"/>' +
      '<path d="M190 262 C196 252 202 246 208 244 C206 256 200 268 194 278z M262 232 C270 244 276 256 280 268 C272 262 266 252 262 232z" fill="#fde3d8" opacity=".5"/>' +
      '<rect y="600" width="' + W + '" height="70" fill="url(#fog)" opacity=".55"/>' +
      '<path d="M-10 690 C80 676 160 684 220 690 C290 696 340 684 404 676 L404 852 L-10 852Z" fill="#0c0a20" opacity=".7"/>' +
      '<rect y="700" width="' + W + '" height="152" fill="url(#lake)" opacity=".5"/>';
    return s + '</svg>';
  }
  const OWN_WALLS = [
    { id: 'ios-depth-peaks', name: '晨曦山峦（景深）', for: 'ios', depth: true }
  ];
  const wallCache = Object.create(null);
  NS.wallpaperList = function () {
    const art = A();
    const list = (art && art.wallpapers ? art.wallpapers : []).filter(w => !w.for || w.for === 'ios' || w.for === 'both');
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
    if (wid === 'ios-depth-peaks') res = { bg: U.svgUrl(peaks('bg')), fg: U.svgUrl(peaks('fg')) };
    else {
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
