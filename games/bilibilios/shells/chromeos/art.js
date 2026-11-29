/* ===========================================================
   ChromeOS · art.js —— 自绘美术：壁纸、应用图标、开机标志、头像、示例图片
   全部原创 SVG（Material You 风格的圆形图标与抽象壁纸），不含任何 Google 原版素材
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const svgUrl = s => OSSim.u.svgUrl(s);

  /* ---------- 界面小图标（Material Symbols） ---------- */
  NS.ic = function (name, cls) {
    const d = (NS.SYM && (NS.SYM[name] || NS.SYM[name.replace(/\.f$/, '')])) || '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 -960 960 960" aria-hidden="true"><path d="' + d + '"/></svg>';
  };

  /* ---------- 壁纸（1920×1080） ---------- */
  const W = (body, defs) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"><defs>' + (defs || '') + '</defs>' + body + '</svg>';
  const WALL = [
    { id: 'dawn', name: '晨曦', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/>' +
      '<path d="M0 640 C 320 520 640 760 980 640 S 1600 480 1920 600 V1080 H0Z" fill="#8fa8f0" opacity=".55"/>' +
      '<path d="M0 760 C 360 660 700 880 1060 760 S 1660 640 1920 720 V1080 H0Z" fill="#6f86d8" opacity=".6"/>' +
      '<path d="M0 880 C 420 800 760 980 1140 880 S 1700 800 1920 860 V1080 H0Z" fill="#4e63b8" opacity=".75"/>' +
      '<circle cx="1420" cy="330" r="150" fill="#ffd9b8" opacity=".85"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d6ff"/><stop offset=".55" stop-color="#f3d7e8"/><stop offset="1" stop-color="#ffe4cc"/></linearGradient>') },
    { id: 'hills', name: '山丘', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/><circle cx="560" cy="380" r="130" fill="#fff3c4"/>' +
      '<path d="M0 620 Q 380 420 760 600 T 1500 560 T 1920 520 V1080 H0Z" fill="#9cc7a4"/>' +
      '<path d="M0 760 Q 460 560 980 740 T 1920 680 V1080 H0Z" fill="#5f9e74"/>' +
      '<path d="M0 900 Q 520 760 1100 900 T 1920 860 V1080 H0Z" fill="#33704f"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8e0e8"/><stop offset="1" stop-color="#eaf4d8"/></linearGradient>') },
    { id: 'shapes', name: '几何', svg: W(
      '<rect width="1920" height="1080" fill="#f2e8dc"/>' +
      '<circle cx="380" cy="300" r="300" fill="#e8a87c"/><rect x="760" y="540" width="520" height="520" rx="260" fill="#c38d9e"/>' +
      '<path d="M1300 80 h520 v520 a520 520 0 0 1 -520 -520z" fill="#41b3a3"/><circle cx="1500" cy="860" r="170" fill="#e27d60"/>' +
      '<path d="M120 1080 a360 360 0 0 1 720 0z" fill="#85cdca"/><circle cx="980" cy="300" r="90" fill="#f6c667"/>') },
    { id: 'waves', name: '海浪', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/>' +
      '<path d="M0 500 C 300 420 600 620 960 520 S 1620 420 1920 500 V1080 H0Z" fill="#5fc4c0" opacity=".7"/>' +
      '<path d="M0 640 C 340 560 700 760 1040 650 S 1640 560 1920 640 V1080 H0Z" fill="#2f9aa8" opacity=".8"/>' +
      '<path d="M0 800 C 380 720 760 900 1120 800 S 1680 720 1920 790 V1080 H0Z" fill="#1d6f8c"/>' +
      '<path d="M0 940 C 420 880 820 1020 1200 940 S 1720 880 1920 930 V1080 H0Z" fill="#14506e"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d5f2ee"/><stop offset="1" stop-color="#9fd8e6"/></linearGradient>') },
    { id: 'petals', name: '花瓣', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/>' +
      '<g opacity=".9"><ellipse cx="520" cy="560" rx="420" ry="220" transform="rotate(-30 520 560)" fill="#ff9a8b"/>' +
      '<ellipse cx="900" cy="420" rx="420" ry="200" transform="rotate(20 900 420)" fill="#ffb88c" opacity=".85"/>' +
      '<ellipse cx="1340" cy="640" rx="460" ry="230" transform="rotate(-15 1340 640)" fill="#ff6a88" opacity=".75"/>' +
      '<ellipse cx="1500" cy="260" rx="320" ry="160" transform="rotate(35 1500 260)" fill="#ffd3a5" opacity=".9"/></g>' +
      '<circle cx="980" cy="560" r="70" fill="#fff5e6"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1eb"/><stop offset="1" stop-color="#ffd1dc"/></linearGradient>') },
    { id: 'night', name: '夜空', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/>' +
      '<path d="M0 300 C 500 160 900 520 1400 300 S 1800 200 1920 240 V520 C 1500 640 1000 420 500 560 S 100 600 0 560Z" fill="url(#a)" opacity=".55"/>' +
      Array.from({ length: 70 }, (_, i) => { const x = (i * 811) % 1920, y = (i * 433) % 760, r = 1 + (i % 3) * .8; return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" opacity="' + (.35 + (i % 5) / 8) + '"/>'; }).join('') +
      '<path d="M0 860 Q 480 720 960 860 T 1920 820 V1080 H0Z" fill="#0b1430"/><circle cx="1560" cy="200" r="70" fill="#f4f1de"/><circle cx="1590" cy="180" r="64" fill="#1b2a5a"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a40"/><stop offset="1" stop-color="#2c3f86"/></linearGradient>' +
      '<linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#55e0b5"/><stop offset=".5" stop-color="#6b8cff"/><stop offset="1" stop-color="#c77dff"/></linearGradient>') },
    { id: 'dunes', name: '沙丘', svg: W(
      '<rect width="1920" height="1080" fill="url(#g)"/><circle cx="1300" cy="300" r="120" fill="#fff0d0" opacity=".9"/>' +
      '<path d="M0 620 C 400 520 800 700 1200 600 S 1800 520 1920 560 V1080 H0Z" fill="#e9b872"/>' +
      '<path d="M0 760 C 500 640 900 860 1400 740 S 1820 700 1920 720 V1080 H0Z" fill="#d68c45"/>' +
      '<path d="M0 900 C 600 820 1000 980 1500 900 S 1840 860 1920 880 V1080 H0Z" fill="#a85f2a"/>',
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8d9b4"/><stop offset="1" stop-color="#fbe9d0"/></linearGradient>') },
    { id: 'leaves', name: '叶影', svg: W(
      '<rect width="1920" height="1080" fill="#20362c"/>' +
      [[300, 300, -30, '#3e7b5a'], [700, 760, 20, '#4f9469'], [1200, 260, 50, '#2f6a4c'], [1600, 760, -40, '#6aa978'], [960, 520, 0, '#86c08c'], [200, 900, 60, '#5b9d70'], [1700, 200, -10, '#4a8763']].map(l =>
        '<path d="M0 -260 C 170 -120 170 120 0 260 C -170 120 -170 -120 0 -260Z" transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[2] + ')" fill="' + l[3] + '" opacity=".9"/>' +
        '<path d="M0 -240 V240" transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[2] + ')" stroke="#20362c" stroke-width="6" opacity=".35"/>').join('')) }
  ];
  const wallCache = {};
  NS.WALLPAPERS = WALL.map(w => ({ id: w.id, name: w.name }));
  NS.wallUrl = id => { const w = WALL.find(x => x.id === id) || WALL[0]; return wallCache[w.id] || (wallCache[w.id] = svgUrl(w.svg)); };

  /* ---------- 开机标志：四枚交叠的彩色圆（抽象，非任何商标） ---------- */
  NS.logo = function (size) {
    size = size || 96;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100"><g style="mix-blend-mode:multiply">' +
      '<circle cx="38" cy="38" r="24" fill="#7aa7ff" opacity=".9"/><circle cx="62" cy="38" r="24" fill="#ff8fa3" opacity=".85"/>' +
      '<circle cx="38" cy="62" r="24" fill="#6fd6b0" opacity=".85"/><circle cx="62" cy="62" r="24" fill="#ffc861" opacity=".85"/></g>' +
      '<circle cx="50" cy="50" r="7" fill="#fff" opacity=".9"/></svg>';
  };

  /* ---------- 应用图标（100×100，圆形 Material 风格） ---------- */
  const SH = '<circle cx="50" cy="52" r="44" fill="#000" opacity=".12"/>';
  const disc = (c1, c2) => SH + '<circle cx="50" cy="50" r="44" fill="url(#bg)"/><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>';
  const ICONS = {
    browser: disc('#5b8def', '#3a67c9') + '<circle cx="50" cy="50" r="26" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="50" cy="50" rx="11" ry="26" fill="none" stroke="#fff" stroke-width="4"/><path d="M25 50h50M29 37h42M29 63h42" stroke="#fff" stroke-width="4"/>',
    files: disc('#4c8df6', '#2f6fd8') + '<path d="M26 34a5 5 0 0 1 5-5h13l6 6h19a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H31a5 5 0 0 1-5-5z" fill="#fff"/><path d="M26 42h48v24a5 5 0 0 1-5 5H31a5 5 0 0 1-5-5z" fill="#d7e5ff"/>',
    settings: disc('#7a8496', '#5b6475') + '<path fill="#fff" d="M50 24l5 6 8-2 2 8 8 3-3 7 5 6-6 5 1 8-8 1-3 8-7-3-6 5-5-6-8 2-2-8-8-3 3-7-5-6 6-5-1-8 8-1 3-8 7 3z" transform="rotate(8 50 50)"/><circle cx="50" cy="50" r="10" fill="#6a7385"/>',
    camera: disc('#4a4f5a', '#2e323a') + '<circle cx="50" cy="50" r="24" fill="#1b1e24" stroke="#8d96a8" stroke-width="3"/><circle cx="50" cy="50" r="14" fill="url(#lens)"/><circle cx="44" cy="44" r="4" fill="#fff" opacity=".8"/><defs><radialGradient id="lens"><stop offset="0" stop-color="#7fd3ff"/><stop offset=".6" stop-color="#5a5fd8"/><stop offset="1" stop-color="#2b1f5a"/></radialGradient></defs>',
    gallery: disc('#f2f4f8', '#dde3ee') + '<rect x="24" y="28" width="52" height="44" rx="8" fill="#ffd9a0"/><circle cx="62" cy="40" r="6" fill="#ff9b52"/><path d="M24 64l14-16 12 12 8-8 18 18v2a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill="#3fa36a"/><path d="M24 66l14-12 12 10 8-6 18 14" fill="none"/>',
    terminal: disc('#3b4048', '#202328') + '<path d="M31 38l12 12-12 12" fill="none" stroke="#7fe0a0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 64h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    calculator: disc('#6ec6a3', '#3e9e7e') + '<rect x="28" y="24" width="44" height="52" rx="8" fill="#fff"/><rect x="33" y="29" width="34" height="12" rx="3" fill="#cdeee0"/>' + [[38, 52], [50, 52], [62, 52], [38, 66], [50, 66]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="#3e9e7e"/>').join('') + '<rect x="58" y="61" width="9" height="10" rx="3" fill="#ff8a65"/>',
    editor: disc('#4fb0c6', '#2d8aa3') + '<rect x="28" y="24" width="38" height="52" rx="6" fill="#fff"/><path d="M35 36h24M35 45h24M35 54h16" stroke="#9ccfdc" stroke-width="4" stroke-linecap="round"/><path d="M58 70l18-18 6 6-18 18h-6z" fill="#ffb74d"/>',
    capture: disc('#7b6ef0', '#5848c8') + '<rect x="26" y="30" width="48" height="40" rx="6" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="7 5"/><circle cx="50" cy="50" r="9" fill="#fff"/>',
    explore: disc('#ffb44d', '#f08a24') + '<path d="M50 24l7 19 19 7-19 7-7 19-7-19-19-7 19-7z" fill="#fff"/><circle cx="70" cy="30" r="4" fill="#fff" opacity=".85"/>',
    store: disc('#4ac2a0', '#2a9a7c') + '<path d="M32 40h36l-3 32a5 5 0 0 1-5 4H40a5 5 0 0 1-5-4z" fill="#fff"/><path d="M41 42v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M44 56l5 5 9-10" fill="none" stroke="#2a9a7c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    vm: disc('#5a6fd6', '#3c4fb0') + '<rect x="24" y="28" width="52" height="36" rx="5" fill="#fff"/><rect x="34" y="36" width="32" height="20" rx="3" fill="#c7d0ff"/><rect x="42" y="42" width="16" height="9" rx="2" fill="#5a6fd6"/><path d="M40 72h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    personalization: disc('#f07aa0', '#d1557d') + '<path d="M50 24a26 26 0 1 0 0 52c4 0 6-3 6-6 0-4-3-5-3-9 0-3 2-5 6-5h6c6 0 11-5 11-11 0-12-12-21-26-21z" fill="#fff"/><circle cx="38" cy="44" r="4" fill="#5b8def"/><circle cx="48" cy="34" r="4" fill="#ffb44d"/><circle cx="61" cy="37" r="4" fill="#4ac2a0"/><circle cx="36" cy="57" r="4" fill="#f07aa0"/>',
    crosh: disc('#222', '#111') + '<text x="50" y="60" font-size="26" text-anchor="middle" fill="#9fe3b0" font-family="monospace" font-weight="700">&gt;_</text>',
    penguin: disc('#3b4048', '#202328') + '<ellipse cx="50" cy="54" rx="16" ry="20" fill="#fff"/><ellipse cx="50" cy="40" rx="12" ry="13" fill="#1c1c1c"/><circle cx="45" cy="38" r="2.5" fill="#fff"/><circle cx="55" cy="38" r="2.5" fill="#fff"/><path d="M45 45h10l-5 5z" fill="#ffb300"/>',
    clock: disc('#ef7b6a', '#d4513f') + '<circle cx="50" cy="50" r="27" fill="#fff"/><path d="M50 33v18l12 7" fill="none" stroke="#d4513f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="26" r="8" fill="#fff" opacity=".9"/><circle cx="74" cy="26" r="8" fill="#fff" opacity=".9"/>',
  };
  let icSeq = 0;
  NS.appIconSvg = function (id) {
    const body = ICONS[id] || disc('#9aa0a6', '#757b84');
    const u = 'ci' + (++icSeq);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + body.replace(/id="(bg|lens)"/g, 'id="$1' + u + '"').replace(/url\(#(bg|lens)\)/g, 'url(#$1' + u + ')') + '</svg>';
  };
  const iconUrlCache = {};
  NS.appIconUrl = id => iconUrlCache[id] || (iconUrlCache[id] = svgUrl(NS.appIconSvg(id)));

  /* ---------- 头像 ---------- */
  const AV = [
    ['#ffd3a5', '<circle cx="50" cy="56" r="26" fill="#ff9a3c"/><path d="M26 44l6-22 14 14zM74 44l-6-22-14 14z" fill="#ff9a3c"/><circle cx="41" cy="54" r="3.5" fill="#333"/><circle cx="59" cy="54" r="3.5" fill="#333"/><path d="M46 64q4 4 8 0" stroke="#333" stroke-width="2.5" fill="none"/><path d="M36 66q14 12 28 0" fill="#fff" opacity=".8"/>'],
    ['#c9e4ff', '<circle cx="50" cy="52" r="24" fill="#fff"/><circle cx="50" cy="52" r="24" fill="none" stroke="#5b8def" stroke-width="4"/><circle cx="42" cy="48" r="3.5" fill="#333"/><circle cx="58" cy="48" r="3.5" fill="#333"/><rect x="40" y="58" width="20" height="5" rx="2.5" fill="#5b8def"/><path d="M50 28v-8" stroke="#5b8def" stroke-width="3"/><circle cx="50" cy="18" r="4" fill="#f07aa0"/>'],
    ['#d7f5e3', '<path d="M50 20c14 10 18 30 0 60-18-30-14-50 0-60z" fill="#3fa36a"/><path d="M50 30v46" stroke="#d7f5e3" stroke-width="3"/>'],
    ['#ffe0ec', '<g fill="#f07aa0">' + [0, 72, 144, 216, 288].map(a => '<ellipse cx="50" cy="32" rx="11" ry="17" transform="rotate(' + a + ' 50 50)"/>').join('') + '</g><circle cx="50" cy="50" r="9" fill="#ffc861"/>'],
    ['#e6e0ff', '<circle cx="50" cy="50" r="20" fill="#7b6ef0"/><ellipse cx="50" cy="50" rx="34" ry="9" fill="none" stroke="#ffb44d" stroke-width="4" transform="rotate(-20 50 50)"/><circle cx="76" cy="26" r="3" fill="#7b6ef0"/>'],
    ['#fff3c4', '<path d="M20 74l20-30 12 16 8-10 20 24z" fill="#5f9e74"/><circle cx="66" cy="34" r="9" fill="#ff9a3c"/>']
  ];
  NS.AVATARS = AV.length;
  NS.avatarUrl = i => { const a = AV[(i | 0) % AV.length]; return svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="' + a[0] + '"/>' + a[1] + '</svg>'); };

  /* ---------- 示例图片（种子文件用；SVG 场景） ---------- */
  const P = (w, h, body, defs) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs>' + (defs || '') + '</defs>' + body + '</svg>';
  const PHOTOS = {
    sunset: P(1600, 1000, '<rect width="1600" height="1000" fill="url(#s)"/><circle cx="800" cy="560" r="150" fill="#ffd166"/><rect y="600" width="1600" height="400" fill="#2b2d5c"/>' + Array.from({ length: 14 }, (_, i) => '<rect x="' + (640 + (i % 2) * 30 - i * 3) + '" y="' + (620 + i * 22) + '" width="' + (320 - i * 18) + '" height="6" rx="3" fill="#ffd166" opacity="' + (0.8 - i * .05) + '"/>').join(''),
      '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c6b"/><stop offset=".55" stop-color="#f06c64"/><stop offset=".62" stop-color="#ffb36b"/></linearGradient>'),
    mountain: P(1600, 1000, '<rect width="1600" height="1000" fill="url(#s)"/><path d="M0 760 L420 300 L640 520 L900 200 L1240 600 L1600 380 V1000 H0Z" fill="#5a6c8a"/><path d="M420 300 L500 390 L460 400 L420 360 L380 410 L360 380Z M900 200 L990 300 L940 310 L900 280 L860 320 L830 300Z" fill="#fff"/><path d="M0 860 Q 400 760 800 860 T 1600 820 V1000 H0Z" fill="#2f4a3a"/>',
      '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5fc"/><stop offset="1" stop-color="#e0c3fc"/></linearGradient>'),
    city: P(1600, 1000, '<rect width="1600" height="1000" fill="#141b3a"/>' + Array.from({ length: 22 }, (_, i) => { const x = i * 74, hh = 260 + ((i * 137) % 420); return '<rect x="' + x + '" y="' + (1000 - hh) + '" width="66" height="' + hh + '" fill="' + ['#24305e', '#2d3a70', '#1f2850'][i % 3] + '"/>' + Array.from({ length: Math.floor(hh / 46) }, (_, j) => '<rect x="' + (x + 10 + (j % 2) * 26) + '" y="' + (1000 - hh + 18 + j * 42) + '" width="16" height="20" fill="#ffd56b" opacity="' + ((i + j) % 3 ? .85 : .2) + '"/>').join(''); }).join('') + '<circle cx="1300" cy="160" r="60" fill="#f6f1d5"/>'),
    flowers: P(1600, 1000, '<rect width="1600" height="1000" fill="url(#s)"/>' + Array.from({ length: 60 }, (_, i) => { const x = (i * 263) % 1600, y = 520 + (i * 97) % 480, c = ['#ff6b8b', '#ffd166', '#c77dff', '#ff9e6d'][i % 4]; return '<path d="M' + x + ' 1000 V' + (y + 20) + '" stroke="#3e8e41" stroke-width="5"/><circle cx="' + x + '" cy="' + y + '" r="' + (14 + i % 9) + '" fill="' + c + '"/><circle cx="' + x + '" cy="' + y + '" r="5" fill="#fff6"/>'; }).join(''),
      '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset=".5" stop-color="#eaf7d8"/><stop offset=".52" stop-color="#7cc16a"/><stop offset="1" stop-color="#4f9a4a"/></linearGradient>'),
    beach: P(1600, 1000, '<rect width="1600" height="560" fill="#9ed8f2"/><rect y="460" width="1600" height="240" fill="#2fa4c6"/><path d="M0 640 Q 400 600 800 660 T 1600 640 V1000 H0Z" fill="#f4dca6"/><path d="M0 650 Q 400 610 800 670 T 1600 650" stroke="#fff" stroke-width="10" fill="none" opacity=".8"/><circle cx="1280" cy="150" r="70" fill="#fff3b0"/>'),
    aurora: P(1600, 1000, '<rect width="1600" height="1000" fill="#071330"/><path d="M0 420 C 300 200 600 520 900 300 S 1400 180 1600 260 V520 C 1300 600 900 380 600 560 S 200 560 0 600Z" fill="url(#a)" opacity=".7"/><path d="M0 820 L300 660 L520 780 L820 600 L1100 760 L1380 640 L1600 720 V1000 H0Z" fill="#0d1b2a"/>',
      '<linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2af598"/><stop offset="1" stop-color="#009efd"/></linearGradient>')
  };
  NS.PHOTO_NAMES = { sunset: '海边日落', mountain: '雪山', city: '城市夜景', flowers: '花田', beach: '海滩', aurora: '极光' };
  NS.photoUrl = id => svgUrl(PHOTOS[id] || PHOTOS.sunset);
  NS.photoSvg = id => PHOTOS[id] || PHOTOS.sunset;
})();
