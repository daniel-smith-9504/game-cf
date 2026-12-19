/* ===========================================================
   Android · art.js —— 自绘美术：壁纸（SVG）、应用图标（自适应 + 主题图标）、照片生成（Canvas）
   全部原创绘制，不含 Google 原版素材。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  const u = OSSim.u;

  /* ---------- 小工具 ---------- */
  function polar(cx, cy, fn, n, rot) {
    n = n || 240; rot = rot || 0;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n * Math.PI * 2;
      const r = fn(t);
      const x = cx + r * Math.cos(t + rot), y = cy + r * Math.sin(t + rot);
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d + 'Z';
  }
  const svgWrap = (inner, w, h) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (w || 412) + ' ' + (h || 915) + '" preserveAspectRatio="xMidYMid slice">' + inner + '</svg>';
  function stars(seed, n, x0, y0, w, h, col) {
    const r = u.rng(seed); let s = '';
    for (let i = 0; i < n; i++) s += '<circle cx="' + (x0 + r() * w).toFixed(1) + '" cy="' + (y0 + r() * h).toFixed(1) + '" r="' + (0.4 + r() * 1.1).toFixed(2) + '" fill="' + (col || '#fff') + '" opacity="' + (0.3 + r() * 0.7).toFixed(2) + '"/>';
    return s;
  }

  /* ---------- 壁纸 ---------- */
  const WALLPAPERS = [
    { id: 'bay', name: '海湾', svg() {
      return svgWrap(
        '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcebf2"/><stop offset=".55" stop-color="#a9cde3"/><stop offset="1" stop-color="#7fb2d6"/></linearGradient>' +
        '<linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb0d8"/><stop offset="1" stop-color="#4f93c6"/></linearGradient>' +
        '<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f86c0"/><stop offset="1" stop-color="#2d6eaa"/></linearGradient>' +
        '<linearGradient id="c" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5f99"/><stop offset="1" stop-color="#1f4c83"/></linearGradient>' +
        '<linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c446f"/><stop offset="1" stop-color="#132f53"/></linearGradient></defs>' +
        '<rect width="412" height="915" fill="url(#s)"/>' +
        '<circle cx="300" cy="210" r="62" fill="#f6fbff" opacity=".75"/>' +
        '<path d="M0 340C70 300 130 318 200 350S330 392 412 330V915H0Z" fill="url(#a)"/>' +
        '<path d="M0 470C90 420 160 446 230 480S350 520 412 470V915H0Z" fill="url(#b)"/>' +
        '<path d="M0 610C60 575 140 580 210 615S340 660 412 600V915H0Z" fill="url(#c)"/>' +
        '<path d="M0 750C90 712 170 730 240 760S360 790 412 740V915H0Z" fill="url(#d)"/>' +
        '<path d="M0 850C100 822 190 840 260 860S370 880 412 856V915H0Z" fill="#0f2643"/>');
    } },
    { id: 'shapes', name: '形状', svg() {
      return svgWrap(
        '<rect width="412" height="915" fill="#efe5d6"/>' +
        '<path d="' + polar(318, 205, t => 118 * (1 + 0.075 * Math.cos(9 * t)), 270) + '" fill="#9fb79b"/>' +
        '<path d="M-20 70a120 120 0 0 0 240 0z" fill="#e8b45a"/>' +
        '<g transform="rotate(-32 250 480)"><rect x="110" y="425" width="300" height="112" rx="56" fill="#2f4a6b"/></g>' +
        '<circle cx="40" cy="790" r="235" fill="#d97f57"/>' +
        '<path d="' + polar(330, 760, t => 70 * (0.78 + 0.22 * Math.cos(4 * t)), 200, 0.4) + '" fill="#f3d9bd"/>' +
        '<circle cx="96" cy="372" r="34" fill="#2f4a6b" opacity=".18"/>' +
        '<circle cx="356" cy="610" r="14" fill="#e8b45a"/>');
    } },
    { id: 'nebula', name: '星云', svg() {
      return svgWrap(
        '<defs>' +
        '<radialGradient id="p"><stop offset="0" stop-color="#8b6cff" stop-opacity=".95"/><stop offset=".55" stop-color="#6a4be0" stop-opacity=".45"/><stop offset="1" stop-color="#6a4be0" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="k"><stop offset="0" stop-color="#ff7ab3" stop-opacity=".9"/><stop offset=".6" stop-color="#e0508f" stop-opacity=".35"/><stop offset="1" stop-color="#e0508f" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="c"><stop offset="0" stop-color="#46c8ff" stop-opacity=".9"/><stop offset=".6" stop-color="#2a8fe0" stop-opacity=".35"/><stop offset="1" stop-color="#2a8fe0" stop-opacity="0"/></radialGradient>' +
        '</defs><rect width="412" height="915" fill="#0c0d1f"/>' +
        '<circle cx="70" cy="250" r="300" fill="url(#p)"/><circle cx="380" cy="540" r="270" fill="url(#k)"/><circle cx="120" cy="860" r="300" fill="url(#c)"/>' +
        stars(7, 120, 0, 0, 412, 915));
    } },
    { id: 'peaks', name: '山峦', svg() {
      return svgWrap(
        '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8cfa8"/><stop offset=".45" stop-color="#eaa7b4"/><stop offset="1" stop-color="#9c8ac8"/></linearGradient></defs>' +
        '<rect width="412" height="915" fill="url(#s)"/><circle cx="292" cy="318" r="58" fill="#fff0d6"/>' +
        '<path d="M0 470L70 420 120 450 190 380 250 430 310 395 360 420 412 390V915H0Z" fill="#a993c9"/>' +
        '<path d="M0 560L60 500 110 530 170 470 240 540 300 490 412 545V915H0Z" fill="#8371b5"/>' +
        '<path d="M0 650L80 590 150 630 230 560 290 610 350 585 412 620V915H0Z" fill="#62549a"/>' +
        '<path d="M0 760L60 720 140 750 210 690 290 745 360 710 412 735V915H0Z" fill="#443b77"/>' +
        '<path d="M0 860L90 820 170 845 250 805 330 840 412 815V915H0Z" fill="#2a2550"/>');
    } },
    { id: 'clover', name: '叶影', svg() {
      return svgWrap(
        '<rect width="412" height="915" fill="#e2ecda"/>' +
        '<path d="' + polar(196, 410, t => 190 * (0.72 + 0.28 * Math.pow(Math.cos(2 * t), 2)), 280, Math.PI / 4) + '" fill="#79a374"/>' +
        '<path d="' + polar(350, 790, t => 120 * (0.84 + 0.16 * Math.cos(8 * t)), 280) + '" fill="#3f6b49"/>' +
        '<circle cx="60" cy="120" r="70" fill="#c3d9b0"/><circle cx="330" cy="140" r="24" fill="#3f6b49" opacity=".85"/>' +
        '<path d="M-40 880a150 150 0 0 1 300 0z" fill="#a9c79a"/>');
    } },
    { id: 'dunes', name: '沙丘', svg() {
      return svgWrap(
        '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2c6"/><stop offset="1" stop-color="#f6a98e"/></linearGradient></defs>' +
        '<rect width="412" height="915" fill="url(#s)"/><circle cx="110" cy="270" r="48" fill="#fff4e4"/>' +
        '<path d="M0 470C120 420 220 520 412 440V915H0Z" fill="#ef9a7a"/>' +
        '<path d="M0 600C140 520 240 650 412 560V915H0Z" fill="#dc7866"/>' +
        '<path d="M0 720C120 680 280 760 412 690V915H0Z" fill="#bd5a5d"/>' +
        '<path d="M0 830C150 780 260 860 412 800V915H0Z" fill="#7f3b57"/>');
    } }
  ];
  const wallUrlCache = Object.create(null);
  function wallpaperUrl(id) {
    if (typeof id === 'string' && /^data:/.test(id)) return id; // 用户照片作壁纸
    const w = WALLPAPERS.find(x => x.id === id) || WALLPAPERS[0];
    return wallUrlCache[w.id] || (wallUrlCache[w.id] = u.svgUrl(w.svg()));
  }

  /* ---------- 应用图标（48×48，圆形自适应图标） ---------- */
  const SYM = () => NS.SYM;
  function sym(name, fill, size, dx, dy) {
    size = size || 26; const s = size / 960;
    const tx = 24 - size / 2 + (dx || 0), ty = 24 + size / 2 + (dy || 0);
    return '<path transform="translate(' + tx + ' ' + ty + ') scale(' + s.toFixed(5) + ')" d="' + SYM()[name] + '" fill="' + fill + '"/>';
  }
  // c(颜色, 角色)：主题图标模式下 fg → --ti-fg，bg → --ti-bg
  const ICONS = {
    settings: { bg: ['#6f7e8b', '#4b5864'], g: c => sym('settings.f', c('#fff'), 27) },
    phone: { bg: ['#ffffff', '#e9edf3'], g: c => sym('call.f', c('#1a73e8'), 25) },
    messages: { bg: ['#ffffff', '#e9edf3'], g: c =>
      '<path d="M13 16a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H21.5l-5.6 4.6c-1.1.8-2.9.2-2.9-1.3z" fill="' + c('#1f6fe5') + '"/>' +
      '<rect x="18" y="17" width="12" height="2.4" rx="1.2" fill="' + c('#fff', 'bg') + '"/><rect x="18" y="22" width="8" height="2.4" rx="1.2" fill="' + c('#fff', 'bg') + '"/>' },
    contacts: { bg: ['#5d97fb', '#2f6fe0'], g: c => sym('person.f', c('#fff'), 28) },
    camera: { bg: ['#f3f5f7', '#d9dee5'], g: c =>
      '<path d="M18.3 15.5l1.6-2.6c.3-.5.8-.8 1.4-.8h5.4c.6 0 1.1.3 1.4.8l1.6 2.6H33a3.5 3.5 0 0 1 3.5 3.5v11.5A3.5 3.5 0 0 1 33 34H15a3.5 3.5 0 0 1-3.5-3.5V19a3.5 3.5 0 0 1 3.5-3.5z" fill="' + c('#3c4043') + '"/>' +
      '<circle cx="24" cy="24.6" r="6.6" fill="' + c('#fff', 'bg') + '"/><circle cx="24" cy="24.6" r="4.4" fill="' + c('#4285f4') + '"/>' +
      '<circle cx="32.3" cy="19.6" r="1.3" fill="' + c('#fbbc04', 'bg') + '"/>' },
    photos: { bg: ['#ffa36c', '#f05f8b'], g: c =>
      '<rect x="11.5" y="13.5" width="25" height="21" rx="4.5" fill="' + c('#fff') + '"/>' +
      '<path d="M14.5 31.5l6.2-7.8 4.2 4.8 3.1-3.3 5.5 6.3z" fill="' + c('#f05f8b', 'bg') + '"/><circle cx="29.5" cy="19.8" r="2.6" fill="' + c('#ffa36c', 'bg') + '"/>' },
    clock: { bg: ['#5468e0', '#3443b5'], g: c =>
      '<circle cx="24" cy="24" r="12.5" fill="' + c('#fff') + '"/>' +
      '<path d="M24 16.5V24l4.8 3.2" stroke="' + c('#3443b5', 'bg') + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' },
    calculator: { bg: ['#35b39b', '#167d6b'], g: c => {
      const f = c('#fff');
      return '<rect x="13.6" y="17.1" width="9" height="2.3" rx="1.15" fill="' + f + '"/><rect x="16.95" y="13.75" width="2.3" height="9" rx="1.15" fill="' + f + '"/>' +
        '<rect x="25.5" y="17.1" width="9" height="2.3" rx="1.15" fill="' + f + '"/>' +
        '<g transform="rotate(45 18.1 29.6)"><rect x="13.6" y="28.45" width="9" height="2.3" rx="1.15" fill="' + f + '"/><rect x="16.95" y="25.1" width="2.3" height="9" rx="1.15" fill="' + f + '"/></g>' +
        '<rect x="25.5" y="26.6" width="9" height="2.3" rx="1.15" fill="' + f + '"/><rect x="25.5" y="30.6" width="9" height="2.3" rx="1.15" fill="' + f + '"/>';
    } },
    calendar: { bg: ['#ffffff', '#e9edf3'], g: (c, o) =>
      '<rect x="12" y="12" width="24" height="24" rx="5.5" fill="' + c('#1a73e8') + '"/><rect x="14.6" y="18.4" width="18.8" height="15" rx="2.6" fill="' + c('#fff', 'bg') + '"/>' +
      '<text x="24" y="30.6" font-family="\'OSSim Roboto\',sans-serif" font-size="10.5" font-weight="700" text-anchor="middle" fill="' + c('#1a73e8') + '">' + ((o && o.day) || new Date().getDate()) + '</text>' },
    files: { bg: ['#ffce55', '#f5a623'], g: c => sym('folder.f', c('#fff'), 27, 0, 0.5) },
    browser: { bg: ['#ffffff', '#e9edf3'], g: c =>
      '<circle cx="24" cy="24" r="12.4" fill="' + c('#2a76e8') + '"/><path d="M24 11.6a12.4 12.4 0 0 1 0 24.8z" fill="' + c('#1aa6c9') + '"/>' +
      '<ellipse cx="24" cy="24" rx="5.2" ry="12.4" fill="none" stroke="' + c('#fff', 'bg') + '" stroke-width="1.7"/>' +
      '<path d="M12 20h24M12 28h24M24 11.6v24.8" stroke="' + c('#fff', 'bg') + '" stroke-width="1.7"/>' },
    weather: { bg: ['#6cc1f7', '#2f86e0'], g: c =>
      '<circle cx="20" cy="19.5" r="6.4" fill="' + c('#ffd54f') + '"/>' +
      '<path d="M17.2 34h14.6a5.4 5.4 0 0 0 .7-10.75 7.3 7.3 0 0 0-13.9.9A4.95 4.95 0 0 0 17.2 34z" fill="' + c('#fff') + '" stroke="' + c('#2f86e0', 'bg') + '" stroke-width="1.6"/>' },
    notes: { bg: ['#ffd84f', '#f6b414'], g: c =>
      '<path d="M15.5 12.5h17a3 3 0 0 1 3 3v11.8l-8.2 8.2H15.5a3 3 0 0 1-3-3v-17a3 3 0 0 1 3-3z" fill="' + c('#fff') + '"/>' +
      '<path d="M35.5 27.3h-5.7a2.5 2.5 0 0 0-2.5 2.5v5.7z" fill="' + c('#e9a300', 'bg') + '"/>' +
      '<rect x="17" y="18" width="13" height="2.3" rx="1.15" fill="' + c('#f6b414', 'bg') + '"/><rect x="17" y="22.6" width="9" height="2.3" rx="1.15" fill="' + c('#f6b414', 'bg') + '"/>' },
    recorder: { bg: ['#ffffff', '#e9edf3'], g: c => {
      const hs = [5, 9, 14, 20, 14, 9, 5]; let s = '';
      hs.forEach((hh, i) => { s += '<rect x="' + (13.2 + i * 3.4).toFixed(1) + '" y="' + (24 - hh / 2) + '" width="2.6" height="' + hh + '" rx="1.3" fill="' + c(i === 3 ? '#d93025' : '#ea4335') + '"/>'; });
      return s;
    } },
    store: { bg: ['#ffffff', '#e9edf3'], g: c =>
      '<path d="M19.6 19.5v-2.2a4.4 4.4 0 0 1 8.8 0v2.2" stroke="' + c('#0d7c45') + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M14.2 19.2h19.6l-1.5 14.1a3 3 0 0 1-3 2.7H18.7a3 3 0 0 1-3-2.7z" fill="' + c('#16a05d') + '"/>' +
      '<path d="M24 23.3v7.2M20.8 27.4l3.2 3.2 3.2-3.2" stroke="' + c('#fff', 'bg') + '" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    vm: { bg: ['#6a83f2', '#3346b8'], g: c =>
      '<rect x="11" y="13" width="26" height="18" rx="3.5" fill="' + c('#fff') + '"/><rect x="14" y="16" width="20" height="12" rx="1.5" fill="' + c('#3346b8', 'bg') + '"/>' +
      '<rect x="18.5" y="18.5" width="11" height="7" rx="1" fill="' + c('#9fb2ff') + '"/><path d="M19 35h10M24 31v4" stroke="' + c('#fff') + '" stroke-width="2.4" stroke-linecap="round"/>' },
    android: { bg: ['#9ad08f', '#4e9a52'], g: c => sym('android', c('#fff'), 28) }
  };

  /* 生成图标 HTML（div 背景 + 内联 SVG 前景） */
  function appIcon(id, themed, opt) {
    // 应用商店安装的应用：用共享目录的图标（圆形自适应风格）；没有单色层，主题图标模式下保持彩色（与真机一致）
    if (typeof id === 'string' && id.indexOf('sa:') === 0 && OSSim.storeApps) {
      return '<div class="a-ic-wrap sa-ic-wrap">' + OSSim.storeApps.icon(id.slice(3), { size: 108, style: 'android' }) + '</div>';
    }
    const ic = ICONS[id] || ICONS.android;
    const c = themed ? (col, role) => role === 'bg' ? 'var(--android-ti-bg)' : 'var(--android-ti-fg)' : col => col;
    const bg = themed ? 'var(--android-ti-bg)' : 'linear-gradient(160deg,' + ic.bg[0] + ',' + ic.bg[1] + ')';
    return '<div class="a-ic-wrap' + (themed ? ' themed' : '') + '" style="background:' + bg + '"><svg viewBox="0 0 48 48">' + ic.g(c, opt) + '</svg></div>';
  }
  /* 生成独立 SVG 字符串（给 <img>/通知等用） */
  function appIconSvg(id) {
    const ic = ICONS[id] || ICONS.android;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="g" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="' + ic.bg[0] + '"/><stop offset="1" stop-color="' + ic.bg[1] + '"/></linearGradient></defs><circle cx="24" cy="24" r="24" fill="url(#g)"/>' + ic.g(x => x) + '</svg>';
  }

  /* ---------- UI 图标 ---------- */
  function ic(name, cls) {
    const d = NS.SYM[name];
    if (!d) { console.warn('[android] 缺少图标 ' + name); return '<svg class="ai ' + (cls || '') + '" viewBox="0 -960 960 960"></svg>'; }
    return '<svg class="ai' + (cls ? ' ' + cls : '') + '" viewBox="0 -960 960 960" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  /* ---------- 照片生成（Canvas → JPEG data URL） ---------- */
  function grad(g, x0, y0, x1, y1, stops) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => { if (typeof s === 'string') gr.addColorStop(i / (stops.length - 1), s); else gr.addColorStop(s[0], s[1]); });
    return gr;
  }
  function ridge(g, W, y, amp, seed, color, step) {
    const r = u.rng(seed); g.fillStyle = color; g.beginPath(); g.moveTo(0, W * 2);
    let yy = y; step = step || 18;
    for (let x = 0; x <= W + step; x += step) { yy += (r() - 0.5) * amp; yy = Math.max(y - amp * 2, Math.min(y + amp * 2, yy)); g.lineTo(x, yy); }
    g.lineTo(W, W * 2); g.closePath(); g.fill();
  }
  const SCENES = [
    { name: '海边日落', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H * .62, ['#2b2d6e', '#a24a86', '#f38a6b', '#ffcf8a']); g.fillRect(0, 0, W, H);
      const sg = g.createRadialGradient(W * .5, H * .55, 4, W * .5, H * .55, W * .5); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(.18, 'rgba(255,214,150,.9)'); sg.addColorStop(1, 'rgba(255,180,120,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.fillStyle = grad(g, 0, H * .6, 0, H, ['#e7876f', '#5a3a72', '#1d1c45']); g.fillRect(0, H * .6, W, H * .4);
      const r = u.rng(3); g.fillStyle = 'rgba(255,220,170,.55)';
      for (let i = 0; i < 60; i++) { const y = H * .61 + Math.pow(r(), 1.6) * H * .35, w = (20 + r() * 80) * (1 - (y - H * .6) / H), x = W * .5 - w / 2 + (r() - .5) * 60; g.fillRect(x, y, w, 2); }
    } },
    { name: '雪山湖泊', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H * .5, ['#5d9be0', '#a6cdf2', '#e3f0fb']); g.fillRect(0, 0, W, H);
      g.fillStyle = '#7e8fa8'; g.beginPath(); g.moveTo(-20, H * .52); g.lineTo(W * .28, H * .2); g.lineTo(W * .5, H * .38); g.lineTo(W * .7, H * .16); g.lineTo(W + 20, H * .5); g.closePath(); g.fill();
      g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(W * .28, H * .2); g.lineTo(W * .2, H * .29); g.lineTo(W * .27, H * .27); g.lineTo(W * .32, H * .3); g.lineTo(W * .36, H * .26); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(W * .7, H * .16); g.lineTo(W * .6, H * .27); g.lineTo(W * .68, H * .25); g.lineTo(W * .73, H * .28); g.lineTo(W * .8, H * .24); g.closePath(); g.fill();
      ridge(g, W, H * .47, 10, 5, '#2f5a3f', 10);
      g.fillStyle = grad(g, 0, H * .52, 0, H, ['#3c6f8e', '#28506e', '#1b3a52']); g.fillRect(0, H * .52, W, H * .48);
      g.globalAlpha = .25; g.save(); g.translate(0, H * 1.04); g.scale(1, -1);
      g.fillStyle = '#7e8fa8'; g.beginPath(); g.moveTo(-20, H * .52); g.lineTo(W * .28, H * .2); g.lineTo(W * .5, H * .38); g.lineTo(W * .7, H * .16); g.lineTo(W + 20, H * .5); g.closePath(); g.fill();
      g.restore(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.18)'; const r = u.rng(9); for (let i = 0; i < 40; i++) g.fillRect(r() * W, H * .55 + r() * H * .45, 10 + r() * 40, 1.5);
    } },
    { name: '城市夜景', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H, ['#0b1030', '#1d2660', '#3a3f7c']); g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(W * .78, H * .16, 26, 0, 7); g.fill();
      const r = u.rng(11);
      for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (r() * .7) + ')'; g.fillRect(r() * W, r() * H * .4, 1.5, 1.5); }
      let x = -10;
      while (x < W) {
        const bw = 30 + r() * 60, bh = H * (.25 + r() * .4), y = H - bh;
        g.fillStyle = ['#151a3d', '#1b2148', '#10142f'][Math.floor(r() * 3)]; g.fillRect(x, y, bw, bh);
        for (let wy = y + 8; wy < H - 6; wy += 11) for (let wx = x + 5; wx < x + bw - 6; wx += 9) if (r() < .42) { g.fillStyle = r() < .8 ? 'rgba(255,214,140,.9)' : 'rgba(170,210,255,.9)'; g.fillRect(wx, wy, 4, 5); }
        x += bw + 3;
      }
    } },
    { name: '花田', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H * .45, ['#7cb8ee', '#cbe5fb']); g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff'; [[.25, .15, 40], [.33, .14, 30], [.7, .22, 34], [.78, .2, 26]].forEach(c => { g.globalAlpha = .9; g.beginPath(); g.arc(W * c[0], H * c[1], c[2], 0, 7); g.fill(); });
      g.globalAlpha = 1;
      g.fillStyle = '#6aa858'; g.beginPath(); g.moveTo(0, H * .45); g.quadraticCurveTo(W * .5, H * .38, W, H * .47); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      const r = u.rng(21); const cols = ['#f25c8a', '#ffd166', '#ff8c42', '#c77dff', '#ffffff', '#ef476f'];
      for (let i = 0; i < 1600; i++) {
        const t = Math.pow(r(), 1.7), y = H * .46 + t * H * .56, s = 1 + t * 7;
        g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * W, y, s, 0, 7); g.fill();
      }
    } },
    { name: '晨雾森林', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H, ['#dfe9df', '#b7cdb9', '#6f8f74']); g.fillRect(0, 0, W, H);
      const layers = [['#a6bfa8', .3], ['#86a689', .45], ['#5f8466', .6], ['#3c5e45', .78], ['#223a2a', .95]];
      layers.forEach((L, li) => {
        const r = u.rng(30 + li); g.fillStyle = L[0];
        for (let x = -20; x < W + 20; x += 14 + r() * 18) {
          const th = 60 + r() * 120 + li * 30, base = H * L[1] + 40;
          g.beginPath(); g.moveTo(x, base - th); g.lineTo(x - 16 - li * 3, base); g.lineTo(x + 16 + li * 3, base); g.fill();
        }
        g.fillRect(0, H * L[1] + 38, W, H);
        g.fillStyle = 'rgba(240,245,240,.18)'; g.fillRect(0, 0, W, H);
      });
    } },
    { name: '热带海滩', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H * .4, ['#4aa8e8', '#bfe6fb']); g.fillRect(0, 0, W, H);
      g.fillStyle = grad(g, 0, H * .4, 0, H * .66, ['#1593b8', '#2cc4c4', '#7fe0d0']); g.fillRect(0, H * .4, W, H * .3);
      g.fillStyle = '#f2dcb0'; g.beginPath(); g.moveTo(0, H * .62); g.quadraticCurveTo(W * .6, H * .58, W, H * .7); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H * .615); g.quadraticCurveTo(W * .6, H * .575, W, H * .69); g.stroke();
      g.strokeStyle = '#5b3a24'; g.lineWidth = 9; g.beginPath(); g.moveTo(W * .2, H * .82); g.quadraticCurveTo(W * .26, H * .5, W * .4, H * .3); g.stroke();
      g.fillStyle = '#2e7d4f';
      for (let i = 0; i < 6; i++) { g.save(); g.translate(W * .4, H * .3); g.rotate(-2.6 + i * .95); g.beginPath(); g.ellipse(48, 0, 52, 11, .25, 0, 7); g.fill(); g.restore(); }
    } },
    { name: '极光', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H, ['#020615', '#0b1d38', '#123b4f']); g.fillRect(0, 0, W, H);
      const r = u.rng(41); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + r() + ')'; g.fillRect(r() * W, r() * H * .7, 1.3, 1.3); }
      for (let k = 0; k < 3; k++) {
        for (let x = 0; x < W; x += 2) {
          const y = H * (.28 + k * .08) + Math.sin(x / 60 + k * 2) * 40 + Math.sin(x / 23 + k) * 12;
          const gg = g.createLinearGradient(0, y - 120, 0, y + 10);
          gg.addColorStop(0, 'rgba(80,255,180,0)'); gg.addColorStop(.7, k === 1 ? 'rgba(150,120,255,.22)' : 'rgba(80,255,170,.25)'); gg.addColorStop(1, 'rgba(200,255,220,0)');
          g.fillStyle = gg; g.fillRect(x, y - 120, 2, 130);
        }
      }
      g.fillStyle = '#050a14'; ridge(g, W, H * .82, 16, 44, '#050a14', 12);
    } },
    { name: '薰衣草', draw(g, W, H) {
      g.fillStyle = grad(g, 0, 0, 0, H * .42, ['#f6b98b', '#f7dcc0']); g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(W * .3, H * .3, 30, 0, 7); g.fill();
      g.fillStyle = '#8a7fae'; g.fillRect(0, H * .4, W, H);
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = i % 2 ? '#6b5a9e' : '#9a83c9'; g.lineWidth = 2 + i * 1.6;
        g.beginPath(); g.moveTo(W * .5, H * .4); g.lineTo(W * (-.6 + i * .15), H * 1.05); g.stroke();
      }
      g.fillStyle = '#3e5b37'; g.beginPath(); g.ellipse(W * .82, H * .395, 34, 22, 0, Math.PI, 0); g.fill();
    } }
  ];
  function photo(i, w, hgt, q) {
    const c = document.createElement('canvas'); c.width = w || 540; c.height = hgt || 720;
    const g = c.getContext('2d');
    SCENES[i % SCENES.length].draw(g, c.width, c.height);
    return c.toDataURL('image/jpeg', q || .82);
  }

  NS.art = { WALLPAPERS, wallpaperUrl, ICONS, appIcon, appIconSvg, ic, SCENES, photo, polar };
  NS.ic = ic;
})();
