/* ===========================================================
   iOS · App Store（iOS 18）
   ① 数据：共享商店目录 OSSim.storeApps 里的应用（安装后真的能用）、Today 故事插画
   ② 获取按钮（等待圈 → 下载进度圆环 → 打开）、列表零件、各标签页、应用详情
   ③ Today 卡片展开成全屏文章 + 应用定义
   共享挂 NS.asParts；不使用任何真实第三方品牌
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const AS = NS.asParts = NS.asParts || {};

  /* ---------- 图标图形（100×100 画布） ---------- */
  const G = {
    journal: '<rect x="27" y="18" width="48" height="64" rx="7" fill="#fff"/><rect x="27" y="18" width="11" height="64" rx="4" fill="#000" opacity=".1"/><path d="M47 38h19M47 49h19M47 60h12" stroke="#e8a46a" stroke-width="4.5" stroke-linecap="round"/><path d="M70 64 82 30l5 2-12 34-6 4z" fill="#7c2d12" opacity=".85"/>',
    coin: '<circle cx="50" cy="52" r="27" fill="#fff"/><circle cx="50" cy="52" r="20.5" fill="none" stroke="#38bdf8" stroke-width="3"/><path d="M41 39l9 12 9-12M50 51v18M42 56h16M42 63h16" stroke="#0369a1" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    tomato: '<circle cx="50" cy="57" r="26" fill="#fff"/><path d="M50 31c-6-6-14-4-17 0 7 0 11 2 13 6M50 31c6-6 14-4 17 0-7 0-11 2-13 6M50 22v10" stroke="#16a34a" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M50 45v13l9 6" stroke="#e11d48" stroke-width="4.5" fill="none" stroke-linecap="round"/>',
    lens: '<circle cx="50" cy="50" r="29" fill="#0b0b14"/><circle cx="50" cy="50" r="21" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="50" cy="50" r="13" fill="url(#lg)"/><circle cx="44.5" cy="44.5" r="4.5" fill="#fff" opacity=".85"/><defs><radialGradient id="lg"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#312e81"/></radialGradient></defs>',
    words: '<path d="M20 30a9 9 0 0 1 9-9h29a9 9 0 0 1 9 9v17a9 9 0 0 1-9 9H40l-11 8v-8a9 9 0 0 1-9-9z" fill="#fff"/><text x="43.5" y="47" font-size="23" font-weight="800" text-anchor="middle" fill="#0284c7" font-family="Arial,sans-serif">A</text><path d="M47 52h24a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9v7l-9-7H56a9 9 0 0 1-9-9z" fill="#fde047"/><text x="63.5" y="76" font-size="17" font-weight="800" text-anchor="middle" fill="#a16207" font-family="Microsoft YaHei,PingFang SC,sans-serif">文</text>',
    rocket: '<path d="M50 14c13 10 17 28 12 47H38c-5-19-1-37 12-47z" fill="#fff"/><circle cx="50" cy="38" r="6.5" fill="#6366f1"/><path d="M38 52 26 68l14-3M62 52l12 16-14-3" fill="#c7d2fe"/><path d="M43 64h14l-7 17z" fill="#f97316"/>',
    blocks: '<rect x="21" y="43" width="18" height="18" rx="4" fill="#fde047"/><rect x="41" y="43" width="18" height="18" rx="4" fill="#f472b6"/><rect x="61" y="43" width="18" height="18" rx="4" fill="#60a5fa"/><rect x="41" y="23" width="18" height="18" rx="4" fill="#4ade80"/><rect x="41" y="63" width="18" height="18" rx="4" fill="#fff"/>',
    sprout: '<rect x="20" y="70" width="60" height="12" rx="2" fill="#7c2d12"/><rect x="46" y="44" width="8" height="28" fill="#fff"/><rect x="30" y="34" width="16" height="12" fill="#fff"/><rect x="54" y="26" width="18" height="14" fill="#fff"/><rect x="34" y="30" width="8" height="4" fill="#fff"/><rect x="58" y="22" width="10" height="4" fill="#fff"/><rect x="74" y="16" width="8" height="8" fill="#fde047"/>',
    cat: '<path d="M28 46 31 22l16 14h6l16-14 3 24c3 4 4 8 4 12 0 13-11 22-26 22S24 71 24 58c0-4 1-8 4-12z" fill="#fff"/><circle cx="41" cy="55" r="3.8" fill="#1f2937"/><circle cx="59" cy="55" r="3.8" fill="#1f2937"/><path d="M47 63l3 3 3-3" stroke="#f472b6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M23 61h11M24 67h10M66 61h11M66 67h10" stroke="#e5e7eb" stroke-width="2" stroke-linecap="round"/>',
    fish: '<path d="M18 50c11-15 32-19 48-8l14-11v38L66 58c-16 11-37 7-48-8z" fill="#fff"/><circle cx="33" cy="47" r="3.8" fill="#0f172a"/><path d="M46 40c4 6 4 14 0 20" stroke="#bae6fd" stroke-width="3" fill="none"/>',
    wave: [16, 30, 44, 26, 38, 20, 12].map((h, i) => '<rect x="' + (22 + i * 8.5) + '" y="' + (50 - h / 2) + '" width="5.5" height="' + h + '" rx="2.75" fill="#fff"/>').join(''),
    pulse: '<path d="M50 78S22 61 22 41a14 14 0 0 1 28-4 14 14 0 0 1 28 4c0 20-28 37-28 37z" fill="#fff"/><path d="M29 49h11l5-10 7 18 5-8h14" stroke="#ef4444" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<path d="M50 82S27 57 27 41a23 23 0 0 1 46 0c0 16-23 41-23 41z" fill="#fff"/><circle cx="50" cy="41" r="9" fill="#059669"/>',
    brush: '<path d="M70 18 44 52l8 8 33-25c5-4 3-11-2-13-4-3-9-5-13-4z" fill="#fff"/><path d="M41 54c-9 0-15 6-15 15 0 4-2 8-6 10 13 2 30-2 29-17z" fill="#fde68a"/>',
    code: '<path d="M37 33 20 50l17 17M63 33l17 17-17 17M56 26 44 74" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    car: '<path d="M14 62c0-6 4-10 10-11l11-10c3-2 6-3 9-3h13c4 0 8 2 11 5l7 8c7 1 11 5 11 11v5H14z" fill="#fff"/><circle cx="30" cy="68" r="8.5" fill="#1f2937"/><circle cx="70" cy="68" r="8.5" fill="#1f2937"/><circle cx="30" cy="68" r="3" fill="#d1d5db"/><circle cx="70" cy="68" r="3" fill="#d1d5db"/><path d="M42 43h17l7 8H37z" fill="#93c5fd"/>',
    pawn: '<circle cx="50" cy="30" r="11" fill="#fff"/><path d="M41 43h18l-3 19H44zM32 78c0-9 7-14 18-14s18 5 18 14z" fill="#fff"/>',
    sun: '<circle cx="39" cy="39" r="15" fill="#fde047"/><path d="M33 76a15 15 0 0 1 1-30 19 19 0 0 1 36 4 13 13 0 0 1 1 26z" fill="#fff"/>',
    bubble: '<path d="M22 46c0-14 12-25 28-25s28 11 28 25-12 25-28 25c-4 0-8-1-11-2l-13 6 3-12c-4-4-7-10-7-17z" fill="#fff"/><circle cx="37" cy="46" r="4.2" fill="#16a34a"/><circle cx="50" cy="46" r="4.2" fill="#16a34a"/><circle cx="63" cy="46" r="4.2" fill="#16a34a"/>',
    sparkle: '<path d="M46 16c3 19 14 30 33 33-19 3-30 14-33 33-3-19-14-30-33-33 19-3 30-14 33-33z" fill="#fff"/><path d="M76 66c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" fill="#fff" opacity=".8"/>',
    book: '<path d="M50 29c-8-6-19-8-29-7v48c10-1 21 1 29 7 8-6 19-8 29-7V22c-10-1-21 1-29 7z" fill="#fff"/><path d="M50 29v48" stroke="#c2410c" stroke-width="2.5"/>',
    dumbbell: '<rect x="17" y="36" width="11" height="28" rx="3.5" fill="#fff"/><rect x="72" y="36" width="11" height="28" rx="3.5" fill="#fff"/><rect x="28" y="42" width="8" height="16" rx="2.5" fill="#fff"/><rect x="64" y="42" width="8" height="16" rx="2.5" fill="#fff"/><rect x="36" y="47" width="28" height="6" rx="2" fill="#fff"/>'
  };

  /* ---------- 应用目录：全部来自共享商店 OSSim.storeApps（真的能装、能用） ---------- */
  const lighten = (hex, k) => {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0');
    return '#' + f(r) + f(g) + f(b);
  };
  AS.APPS = (OSSim.storeApps ? OSSim.storeApps.list() : []).map(m => ({
    id: m.id, n: m.name, sub: m.desc, long: m.longDesc || m.desc, cat: m.category, dev: m.developer, game: m.category === '游戏',
    c: [lighten(m.color || '#007aff', 0.45), m.color || '#007aff'], ver: m.version, size: m.size, rating: m.rating, ratings: m.ratings, age: m.age
  }));
  /* 系统自带应用（"出自苹果公司"；只列出本机真的有的） */
  const SYS_DEF = [['weather', '天气预报与降水地图'], ['notes', '记下想法与清单'], ['translate', '语音与文本翻译'], ['maps', '路线与地点'], ['calculator', '基本与科学计算'],
    ['compass', '方向与水平仪'], ['voice-memos', '录下声音'], ['stocks', '行情与新闻'], ['tips', '用好 iPhone']];
  Object.defineProperty(AS, 'SYS', { configurable: true, get: () => SYS_DEF.filter(s => NS.app(s[0])).map(s => ({ id: 'sys-' + s[0], sys: s[0], n: NS.app(s[0]).name, sub: s[1], cat: '工具', dev: '苹果公司', c: ['#e5e7eb', '#9ca3af'] })) });
  AS.all = () => AS.APPS.concat(AS.SYS);
  AS.app = id => AS.all().find(a => a.id === id);
  AS.meta = function (a) {
    const h = NS.hash(a.id + a.n);
    const r = a.rating || +(4.3 + (h % 7) / 10).toFixed(1), cnt = a.ratings || (h % 9000 + 1200);
    const list = AS.APPS.filter(x => x.game === !!a.game).slice().sort((x, y) => (y.ratings || 0) - (x.ratings || 0));
    return { rating: r.toFixed ? r.toFixed(1) : r, count: cnt >= 10000 ? (cnt / 10000).toFixed(1) + '万' : cnt.toLocaleString('en-US'), age: a.age || '4+',
      size: a.size || (40 + h % 900) + ' MB', rank: Math.max(1, list.indexOf(a) + 1), ver: a.ver || (1 + h % 5) + '.' + (h % 12) + '.' + (h % 4) };
  };

  /* ---------- 图标：商店应用用共享目录的图标（主屏幕同一份），系统应用用美术包 ---------- */
  AS.iconURL = a => a.sys ? NS.iconURL(a.sys) : NS.iconURL('sa-' + a.id);
  AS.icon = (a, size, cls) => '<div class="ios-icon as-ic' + (cls ? ' ' + cls : '') + '" style="width:' + size + 'px;height:' + size + 'px"><img src="' + AS.iconURL(a) + '" alt="" draggable="false"></div>';

  /* ---------- 截图（营销图：彩色底 + 标语 + 手机界面示意） ---------- */
  const shotCache = {};
  const CAPS = [['', '简单 · 好用 · 好看'], ['所有内容', '一目了然'], ['随时随地', '同步你的进度']];
  AS.shot = function (a, k) {
    const key = a.id + k;
    if (shotCache[key]) return shotCache[key];
    const [c1, c2] = a.c, cap = CAPS[k];
    let ui = '';
    if (k === 0) ui = '<rect x="58" y="210" width="184" height="96" rx="12" fill="' + c1 + '" opacity=".55"/>' + [0, 1, 2, 3].map(i => '<circle cx="78" cy="' + (338 + i * 44) + '" r="12" fill="' + c2 + '" opacity=".75"/><rect x="98" y="' + (330 + i * 44) + '" width="' + (100 - i * 12) + '" height="8" rx="4" fill="#cbd5e1"/><rect x="98" y="' + (343 + i * 44) + '" width="70" height="6" rx="3" fill="#e2e8f0"/>').join('');
    else if (k === 1) ui = [0, 1, 2, 3, 4, 5].map(i => '<rect x="' + (58 + (i % 2) * 94) + '" y="' + (212 + Math.floor(i / 2) * 104) + '" width="88" height="94" rx="12" fill="' + (i % 3 ? c1 : c2) + '" opacity="' + (0.35 + (i % 3) * 0.2) + '"/>').join('');
    else ui = '<circle cx="150" cy="290" r="62" fill="none" stroke="#e2e8f0" stroke-width="16"/><path d="M150 228a62 62 0 1 1-55 90" fill="none" stroke="' + c2 + '" stroke-width="16" stroke-linecap="round"/><text x="150" y="300" text-anchor="middle" font-size="30" font-weight="700" fill="#0f172a" font-family="Arial">78%</text>' + [0, 1, 2, 3, 4, 5, 6].map(i => '<rect x="' + (66 + i * 25) + '" y="' + (470 - (20 + (i * 37) % 60)) + '" width="14" height="' + (20 + (i * 37) % 60) + '" rx="4" fill="' + c1 + '"/>').join('');
    const s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 600"><defs><linearGradient id="b" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="300" height="600" fill="url(#b)"/>' +
      '<text x="150" y="62" text-anchor="middle" font-size="25" font-weight="800" fill="#fff" font-family="Microsoft YaHei,PingFang SC,sans-serif">' + U.esc(cap[0] || a.n) + '</text><text x="150" y="96" text-anchor="middle" font-size="18" fill="#fff" opacity=".85" font-family="Microsoft YaHei,PingFang SC,sans-serif">' + U.esc(cap[1]) + '</text>' +
      '<rect x="40" y="128" width="220" height="520" rx="34" fill="#111"/><rect x="46" y="134" width="208" height="508" rx="29" fill="#fff"/><rect x="118" y="142" width="64" height="17" rx="8.5" fill="#111"/>' +
      '<text x="58" y="190" font-size="17" font-weight="800" fill="#0f172a" font-family="Microsoft YaHei,PingFang SC,sans-serif">' + U.esc(a.n) + '</text>' + ui + '</svg>';
    return (shotCache[key] = U.svgUrl(s));
  };

  /* ---------- Today 故事插画 ---------- */
  function scene(kind) {
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" preserveAspectRatio="xMidYMid slice">';
    if (kind === 'journal') {
      s += '<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe4d1"/><stop offset="1" stop-color="#f9a87a"/></linearGradient></defs><rect width="360" height="440" fill="url(#b)"/>' +
        '<g transform="rotate(-9 180 270)"><rect x="70" y="170" width="200" height="250" rx="10" fill="#fffaf3"/><path d="M95 220h150M95 250h150M95 280h110M95 310h140M95 340h90" stroke="#f1d3bf" stroke-width="5" stroke-linecap="round"/><rect x="150" y="155" width="70" height="26" fill="#86efac" opacity=".75"/></g>' +
        '<g transform="rotate(7 220 300)"><rect x="170" y="230" width="150" height="190" rx="10" fill="#fff"/><circle cx="245" cy="300" r="34" fill="#fda4af"/><path d="M205 360h80M205 385h60" stroke="#fde2d2" stroke-width="5" stroke-linecap="round"/><rect x="260" y="218" width="54" height="22" fill="#93c5fd" opacity=".75" transform="rotate(20 287 229)"/></g>' +
        '<path d="M300 150 330 70l12 5-30 82-12 6z" fill="#7c2d12"/><circle cx="60" cy="150" r="10" fill="#fde047"/><circle cx="96" cy="128" r="6" fill="#fb7185"/>';
    } else if (kind === 'aurora') {
      s += '<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset="1" stop-color="#3b0764"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs><rect width="360" height="440" fill="url(#b)"/>' +
        '<path d="M-20 170 C80 90 180 230 380 120" stroke="url(#a)" stroke-width="46" fill="none" opacity=".55"/><path d="M-20 230 C100 160 220 280 380 190" stroke="url(#a)" stroke-width="30" fill="none" opacity=".4"/>' +
        Array.from({ length: 50 }, (_, i) => '<circle cx="' + ((i * 71) % 360) + '" cy="' + ((i * 37) % 260) + '" r="' + (i % 4 ? 0.9 : 1.6) + '" fill="#fff" opacity=".8"/>').join('') +
        '<path d="M0 380 L70 330 L130 360 L200 310 L270 350 L360 320 V440 H0Z" fill="#0b0618"/>';
    } else if (kind === 'space') {
      s += '<defs><radialGradient id="b" cx=".7" cy=".2" r="1"><stop offset="0" stop-color="#4338ca"/><stop offset=".6" stop-color="#0b1026"/><stop offset="1" stop-color="#05060f"/></radialGradient><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#be123c"/></linearGradient></defs><rect width="360" height="440" fill="url(#b)"/>' +
        Array.from({ length: 70 }, (_, i) => '<circle cx="' + ((i * 53) % 360) + '" cy="' + ((i * 97) % 440) + '" r="' + (i % 5 ? 0.8 : 1.8) + '" fill="#fff" opacity="' + (0.4 + (i % 3) * 0.2) + '"/>').join('') +
        '<circle cx="270" cy="120" r="64" fill="url(#p)"/><ellipse cx="270" cy="120" rx="104" ry="20" fill="none" stroke="#fed7aa" stroke-opacity=".7" stroke-width="5" transform="rotate(-18 270 120)"/><circle cx="70" cy="330" r="30" fill="#38bdf8" opacity=".85"/>' +
        '<g transform="translate(150 230) rotate(32)"><path d="M0-62c18 14 24 40 17 66H-17C-24-22-18-48 0-62z" fill="#e2e8f0"/><circle cx="0" cy="-26" r="9" fill="#6366f1"/><path d="M-17-4-34 18l18-3M17-4l17 22-18-3" fill="#94a3b8"/><path d="M-10 10h20L0 44z" fill="#f97316"/></g>';
    } else if (kind === 'farm') {
      s += '<rect width="360" height="440" fill="#7dd3fc"/><rect y="250" width="360" height="190" fill="#4ade80"/>' + Array.from({ length: 9 }, (_, i) => '<rect x="' + (i * 40) + '" y="250" width="40" height="8" fill="#22c55e"/>').join('') +
        '<rect x="40" y="40" width="44" height="44" fill="#fde047"/><rect x="200" y="60" width="80" height="22" fill="#fff"/><rect x="214" y="48" width="44" height="14" fill="#fff"/>' +
        '<rect x="210" y="170" width="110" height="90" fill="#b91c1c"/><path d="M200 172h130l-65-50z" fill="#7f1d1d"/><rect x="250" y="210" width="30" height="50" fill="#fde68a"/>' +
        Array.from({ length: 12 }, (_, i) => '<rect x="' + (30 + (i % 6) * 28) + '" y="' + (300 + Math.floor(i / 6) * 50) + '" width="10" height="22" fill="#15803d"/><rect x="' + (24 + (i % 6) * 28) + '" y="' + (294 + Math.floor(i / 6) * 50) + '" width="22" height="10" fill="#16a34a"/>').join('');
    }
    return U.svgUrl(s + '</svg>');
  }
  /* Today 故事 */
  AS.STORIES = [
    { id: 's1', type: 'story', k: '精彩应用', t: '把想法写下来', sub: '用 Markdown 笔记，边写边看排版效果', art: 'journal', dark: false, app: 'markdown', pos: 'top',
      body: ['好的想法常常来得突然：一句话、一份清单、一段读书摘录。Markdown 笔记让你用最简单的符号写出整齐的标题、列表和引用。', '左边写、右边立刻看到排好版的效果，文字会自动保存，不怕忘了按保存。', '如果你也喜欢纯文本的干净和自由，它会是你写东西的好地方。'] },
    { id: 's2', type: 'appday', k: '今日 App', t: '白板', sub: '无限画布手绘、形状、文字', art: 'aurora', dark: true, app: 'whiteboard',
      body: ['白板给你一块无限大的画布：随手画草图、拉出形状、写几行字，开会讨论或者整理思路都很顺手。', '画完可以一键导出 PNG 图片，保存到"文件"或者发给朋友。'] },
    { id: 's3', type: 'story', k: '今日游戏', t: '合成到 2048', sub: '简单的规则，停不下来的挑战', art: 'space', dark: true, app: 'game2048', pos: 'bottom',
      body: ['上下左右滑动，相同的数字相撞就会合成一个更大的数。目标只有一个：拼出 2048。', '规则一分钟就能学会，但想要更高分，就得学会提前规划每一步。每局都会保存最高分。'] },
    { id: 's4', type: 'list', k: '合集', t: '超实用的效率工具', apps: ['todo', 'pomodoro', 'ledger', 'converter', 'qrcode'],
      body: ['这些 App 帮你专注、记账、做计划、换算单位，让每天多出一点属于自己的时间。'] },
    { id: 's5', type: 'story', k: '幕后故事', t: '一架装进手机的钢琴', sub: '能真正弹响的钢琴，还能录下你的旋律', art: 'farm', dark: false, app: 'piano', pos: 'top',
      body: ['"钢琴"最初只是一个小实验：能不能在网页里做出一架按下去就会响的钢琴？', '后来它有了更自然的音色、电脑键盘弹奏，还能把你弹的曲子录下来再放给你听。', '"我们希望每个人打开它都能随手弹两句。"'] },
    { id: 's6', type: 'list', k: '游戏合集', t: '周末玩什么', apps: ['snake', 'gomoku', 'sudoku', 'memory', 'breakout'],
      body: ['经典又耐玩的小游戏，适合在沙发上度过一个慵懒的周末。'] }
  ].map(st => Object.assign(st, { apps: st.apps ? st.apps.filter(id => AS.app(id)) : st.apps })).filter(st => (!st.app || AS.app(st.app)) && (!st.apps || st.apps.length));
  AS.sceneURL = kind => scene(kind);
  AS.G = G;
})();

/* ===================== ② 获取按钮、零件、各标签页、详情 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const AS = NS.asParts;
  const esc = U.esc;
  const C = 2 * Math.PI * 13;

  /* ---------- 获取按钮：获取 → 等待圈 → 下载进度圆环（点按取消）→ 打开
     下载/安装本身在外壳的 sys.storeApps 里进行（离开 App Store 也会继续，图标同时出现在主屏幕） ---------- */
  AS.getter = function (api, scope) {
    const SA = () => api.sys.storeApps;
    const state = id => {
      const a = AS.app(id); if (!a) return 'get';
      if (a.sys) return 'open';
      const st = SA() ? SA().state(id) : 'none';
      return st === 'installed' ? 'open' : st === 'wait' ? 'wait' : (st === 'load' || st === 'paused') ? 'load' : 'get';
    };
    const html = (id, cls) => '<button class="as-get' + (cls ? ' ' + cls : '') + '" data-get="' + id + '"><span class="as-get-t"></span><svg class="as-ring" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" class="bg"/><circle cx="15" cy="15" r="13" class="fg"/></svg><i class="as-stop"></i></button>';
    function paintBtn(b) {
      const id = b.getAttribute('data-get'), st = state(id);
      b.classList.toggle('is-wait', st === 'wait'); b.classList.toggle('is-load', st === 'load'); b.classList.toggle('is-open', st === 'open');
      const t = st === 'open' ? '打开' : '获取';
      const tt = U.q('.as-get-t', b); if (tt.textContent !== t) tt.textContent = t;
      const p = SA() ? SA().progress(id) : 0;
      const fg = U.q('.fg', b); fg.style.strokeDasharray = C.toFixed(1); fg.style.strokeDashoffset = (C * (1 - (st === 'load' ? p : 0))).toFixed(1);
    }
    const paint = id => U.qa(id ? '[data-get="' + id + '"]' : '[data-get]', scope()).forEach(paintBtn);
    api.on('store-progress', e => paint(e.id));
    function tap(id) {
      const a = AS.app(id), st = state(id);
      if (!a) return;
      if (st === 'open') { api.open(a.sys || ('sa-' + a.id)); return; }
      if (st === 'wait' || st === 'load') { SA().cancel(id); paint(id); return; }
      NS.haptic(8);
      SA().download(id);
      paint(id);
    }
    return { html, paint, tap, state };
  };

  /* ---------- 零件 ---------- */
  AS.row = (c, a, o) => {
    o = o || {};
    return '<div class="as-row" data-app="' + a.id + '">' + (o.rank ? '<span class="as-rank">' + o.rank + '</span>' : '') + AS.icon(a, o.size || 62) +
      '<div class="as-row-m"><div class="as-row-t"><b>' + esc(a.n) + '</b><span>' + esc(o.sub || a.sub) + '</span>' + (o.stars ? '<em>' + AS.stars(AS.meta(a).rating, 11) + ' ' + AS.meta(a).count + '</em>' : '') + '</div>' + c.get.html(a.id) + '</div></div>';
  };
  AS.stars = (r, s) => { let h = '<span class="as-stars">'; for (let i = 1; i <= 5; i++) h += NS.sf(r >= i - 0.25 ? 'star-fill' : 'star', { size: s || 11, weight: 1.6 }); return h + '</span>'; };
  AS.hs = (items, cls) => '<div class="as-hs ios-hscroll' + (cls ? ' ' + cls : '') + '" data-snap><div class="as-hs-in">' + items.join('') + '</div></div>';
  AS.head = (t, more, sub) => '<div class="as-sh"><div><b>' + esc(t) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + (more ? '<button class="ios-btn as-more" data-all="' + esc(t) + '">查看全部</button>' : '') + '</div>';
  AS.cols3 = (c, list, ranked) => {
    const cols = [];
    for (let i = 0; i < list.length; i += 3) cols.push('<div class="as-col">' + list.slice(i, i + 3).map((a, k) => AS.row(c, a, ranked ? { rank: i + k + 1 } : null)).join('') + '</div>');
    return AS.hs(cols, 'as-cols');
  };
  AS.banner = function (a) {
    const g = (x, y, s, r, op) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ') translate(-50 -50)" opacity="' + op + '">' + (AS.G[a.g] || '<image href="' + AS.iconURL(a) + '" x="0" y="0" width="100" height="100"/>') + '</g>';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a.c[0] + '"/><stop offset="1" stop-color="' + a.c[1] + '"/></linearGradient></defs><rect width="320" height="200" fill="url(#b)"/>' +
      '<circle cx="250" cy="40" r="90" fill="#fff" opacity=".12"/><circle cx="40" cy="190" r="70" fill="#000" opacity=".08"/>' + g(70, 60, 0.7, -14, 0.22) + g(170, 150, 0.9, 12, 0.18) + g(250, 95, 1.7, 8, 0.95) + '</svg>';
    return U.svgUrl(svg);
  };
  AS.feat = (c, a, k, t, s) => '<div class="as-feat" data-app="' + a.id + '"><div class="as-feat-k">' + esc(k) + '</div><div class="as-feat-t">' + esc(t) + '</div><div class="as-feat-s">' + esc(s) + '</div>' +
    '<div class="as-feat-img" style="background-image:url(\'' + AS.banner(a) + '\')"><div class="as-feat-bar">' + AS.icon(a, 40) + '<div class="as-row-t"><b>' + esc(a.n) + '</b><span>' + esc(a.sub) + '</span></div>' + c.get.html(a.id, 'as-get-glass') + '</div></div></div>';

  /* ---------- Today ---------- */
  AS.card = function (c, st) {
    if (st.type === 'list') {
      return '<div class="as-card as-lcard" data-story="' + st.id + '"><div class="as-lc-h"><span>' + esc(st.k) + '</span><b>' + esc(st.t) + '</b></div><div class="as-lc-rows">' +
        st.apps.slice(0, 4).map(id => AS.row(c, AS.app(id), { size: 48 })).join('') + '</div></div>';
    }
    if (st.type === 'appday') {
      const a = AS.app(st.app);
      return '<div class="as-card as-story dk as-appday" data-story="' + st.id + '"><div class="as-cv" style="background-image:url(\'' + AS.sceneURL(st.art) + '\')"></div>' +
        '<div class="as-ad-k">今日<br>App</div><div class="as-ad-icon">' + AS.icon(a, 108) + '</div><div class="as-ad-bar">' + AS.icon(a, 46) + '<div class="as-row-t"><b>' + esc(a.n) + '</b><span>' + esc(a.sub) + '</span></div>' + c.get.html(a.id, 'as-get-glass') + '</div></div>';
    }
    return '<div class="as-card as-story' + (st.dark ? ' dk' : '') + '" data-story="' + st.id + '"><div class="as-cv" style="background-image:url(\'' + AS.sceneURL(st.art) + '\')"></div>' +
      '<div class="as-ct as-ct-' + (st.pos || 'top') + '"><span>' + esc(st.k) + '</span><b>' + esc(st.t) + '</b></div><div class="as-cs as-cs-' + (st.pos || 'top') + '">' + esc(st.sub) + '</div></div>';
  };
  AS.todaySpec = c => ({
    title: 'Today', large: false, cls: 'as-pg as-today-pg',
    render(el) {
      const d = new Date();
      el.innerHTML = '<div class="as-th"><div><span>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + '</span><b>Today</b></div>' + c.avatar() + '</div>' +
        '<div class="as-cards">' + AS.STORIES.map(st => AS.card(c, st)).join('') + '</div><div class="as-th-foot">更多精彩内容，明天见</div>';
    }
  });

  /* ---------- 游戏 / App ---------- */
  AS.storeSpec = (c, games) => ({
    title: games ? '游戏' : 'App', large: true, cls: 'as-pg',
    render(el, page) {
      c.addAvatar(page);
      const list = AS.APPS.filter(a => !!a.game === games);
      const ranked = list.slice().sort((x, y) => AS.meta(x).rank - AS.meta(y).rank);
      const KF = games ? [['编辑推荐', '经典永不过时', '一局只要几分钟'], ['现已推出', '新的挑战', '每天都有新的高分'], ['大家都在玩', '简单又上头', '规则一分钟就能学会']]
        : [['编辑推荐', '让每天更有条理', '好用、安静、不打扰'], ['现已推出', '随时都能用', '打开就能开始'], ['重大更新', '体验全面升级', '支持深色模式']];
      const feats = list.slice(0, 3).map((a, i) => AS.feat(c, a, KF[i][0], KF[i][1], a.sub || KF[i][2]));
      const cats = Array.from(new Set(AS.APPS.filter(a => !a.game).map(a => a.cat)));
      const CAT_IC = { 效率: 'checklist', 工具: 'slider-horizontal', 财务: 'creditcard', 创意: 'pencil', 音乐: 'music-note', 健康: 'heart-fill' };
      const COLORS = ['#5856d6', '#ff9500', '#34c759', '#ff2d55', '#007aff', '#30b0c7'];
      el.innerHTML = AS.hs(feats, 'as-feats') +
        AS.head(games ? '你可能会喜欢的游戏' : '你可能会喜欢的 App', true) + AS.cols3(c, list.slice(0, 9)) +
        AS.head(games ? '热门免费游戏' : '热门免费 App', true, '排行榜') + AS.cols3(c, ranked.slice(0, 9), true) +
        (!games && AS.SYS.length ? AS.head('出自苹果公司', true) + AS.cols3(c, AS.SYS.slice(0, 6)) : '') +
        (games ? '' : AS.head('热门类别', false) + '<div class="as-cats">' + cats.map((t, i) =>
          '<div class="as-cat" data-cat="' + esc(t) + '"><span class="as-cat-ic" style="background:' + COLORS[i % COLORS.length] + '">' + NS.sf(CAT_IC[t] || 'square-stack-3d', { size: 18, color: '#fff' }) + '</span><b>' + esc(t) + '</b>' + NS.sf('chevron-right', { size: 13, weight: 2.8 }) + '</div>').join('') + '</div>');
    }
  });

  /* ---------- 搜索 ---------- */
  AS.searchSpec = c => ({
    title: '搜索', large: true, cls: 'as-pg',
    search: { placeholder: '游戏、App、故事等', onInput: q => c.search(q), onCancel: () => c.search(''), onSubmit: q => c.search(q) },
    render(el, page) {
      c.addAvatar(page);
      el.innerHTML = '<div class="as-sres"></div><div class="as-sdef">' + AS.head('发现') + '<div class="as-disc">' + AS.APPS.slice(0, 7).map(a => a.n).map(t => '<a class="as-disc-i" data-q="' + t + '">' + NS.sf('magnifyingglass', { size: 16, weight: 2.2 }) + t + '</a>').join('') + '</div>' +
        AS.head('为你推荐') + '<div class="as-plain">' + AS.APPS.slice().sort((x, y) => (y.ratings || 0) - (x.ratings || 0)).slice(0, 5).map(a => AS.row(c, a)).join('') + '</div></div>';
    }
  });
  AS.searchHTML = function (c, q) {
    const ql = q.toLowerCase();
    const hits = AS.all().filter(a => (a.n + a.sub + a.cat + (a.dev || '') + (a.g || '')).toLowerCase().includes(ql) || (ql.includes('游戏') && a.game) || false);
    if (!hits.length) return '<div class="as-none"><b>无结果</b><p>没有找到与"' + esc(q) + '"相关的内容。</p></div>';
    return hits.map((a, i) => '<div class="as-sr">' + AS.row(c, a, { stars: true }) + (i < 4 && !a.sys ? '<div class="as-sr-shots" data-app="' + a.id + '">' + [0, 1, 2].map(k => '<img src="' + AS.shot(a, k) + '" alt="">').join('') + '</div>' : '') + '</div>').join('');
  };

  /* ---------- 应用详情 ---------- */
  AS.detailSpec = function (c, a) {
    const m = AS.meta(a);
    return {
      title: a.n, large: false, cls: 'as-pg as-detail',
      onScroll(y, page) { page.el.classList.toggle('as-dt-nav', y > 150); },
      render(el, page) {
        U.q('.nb-title', page.el).innerHTML = AS.icon(a, 30);
        U.q('.nb-right', page.el).innerHTML = c.get.html(a.id, 'as-get-blue as-get-nav');
        const bars = [72, 14, 6, 3, 5];
        el.innerHTML = '<div class="as-dh">' + AS.icon(a, 118) + '<div class="as-dh-t"><b>' + esc(a.n) + '</b><span>' + esc(a.sub) + '</span><div class="as-dh-act">' + c.get.html(a.id, 'as-get-blue') +
          '' + '<button class="ios-btn as-share" data-share="' + a.id + '">' + NS.sf('share', { size: 22 }) + '</button></div></div></div>' +
          '<div class="as-info ios-hscroll"><div>' + [[m.count + ' 个评分', m.rating, AS.stars(m.rating, 10)], ['年龄', m.age, '岁'], ['排行', '#' + m.rank, a.cat], ['开发者', NS.sf('person-crop-circle-fill', { size: 24 }), a.dev || '苹果公司'], ['语言', 'ZH', '+ 2 种语言'], ['大小', m.size.split(' ')[0], 'MB']]
            .map(x => '<div class="as-inf"><span>' + esc(x[0]) + '</span><b>' + x[1] + '</b><em>' + x[2] + '</em></div>').join('') + '</div></div>' +
          '<div class="as-sec"><div class="as-sh"><div><b>新功能</b></div><button class="ios-btn as-more" data-hist="' + a.id + '">版本历史记录</button></div><div class="as-new"><span>版本 ' + m.ver + '</span><span>3 天前</span></div><p>· 修复了一些已知问题，提升了稳定性<br>· 优化了深色模式下的显示效果<br>· 新增小组件，在主屏幕上即可查看' + (a.game ? '每日任务' : '今日进度') + '</p></div>' +
          (a.sys ? '' : '<div class="as-sec"><div class="as-sh"><div><b>预览</b></div></div></div><div class="as-shots ios-hscroll" data-snap><div>' + [0, 1, 2].map(k => '<img src="' + AS.shot(a, k) + '" alt="">').join('') + '</div></div>') +
          '<div class="as-sec as-desc"><p>' + esc(a.n) + '是一款' + esc(a.cat) + '类' + (a.game ? '游戏' : 'App') + '：' + esc(a.sub) + '。</p><p>我们相信好用的工具应该简单、安静、尊重你的时间。没有多余的广告和打扰，打开就能用。</p><p>' + (a.game ? '支持手柄与离线游玩，进度会自动同步到你的所有设备。' : '支持深色模式、小组件与快捷指令，数据可同步到你的所有设备。') + '</p></div>' +
          '<div class="as-dev-row" data-dev="' + esc(a.dev || '苹果公司') + '"><span>' + esc(a.dev || '苹果公司') + '</span><em>开发者</em>' + NS.sf('chevron-right', { size: 13, weight: 2.8 }) + '</div>' +
          '<div class="as-sec"><div class="as-sh"><div><b>评分及评论</b></div><button class="ios-btn as-more" data-reviews="' + a.id + '">查看全部</button></div><div class="as-rate"><div class="as-rate-n"><b>' + m.rating + '</b><span>满分 5 分</span></div><div class="as-rate-b">' +
            bars.map((p, i) => '<div><i>' + '★'.repeat(5 - i) + '</i><s><u style="width:' + p + '%"></u></s></div>').join('') + '<em>' + m.count + ' 个评分</em></div></div>' +
          '<div class="as-review"><div><b>' + (a.game ? '停不下来！' : '真的很好用') + '</b><span>11月12日</span></div><div>' + AS.stars(5, 11) + '<span>小满的猫</span></div><p>' + (a.game ? '画风可爱，难度循序渐进，每天通勤都要玩两局。希望多出一些关卡！' : '界面干净，没有乱七八糟的广告，用了三个月一直很稳定。希望以后能加入更多主题颜色。') + '</p></div></div>' +
          '<div class="as-sec"><div class="as-sh"><div><b>信息</b></div></div><div class="as-ilist">' + [['提供者', a.dev || '苹果公司'], ['大小', m.size], ['类别', a.cat], ['兼容性', '适用于此 iPhone'], ['语言', '简体中文和另外 2 种'], ['年龄分级', m.age], ['版权', '© 2026 ' + (a.dev || '苹果公司')]].map(r => '<div><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>').join('') + '</div></div>';
      }
    };
  };
})();

/* ===================== ③ Today 文章展开 + 应用定义 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const AS = NS.asParts;
  const esc = U.esc;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.sfDefine('as-today', 'e:M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM7 6.2h10v6H7zM7 14h10v1.7H7zM7 17h6.2v1.7H7z');
  NS.sfDefine('as-rocket', 'e:M12 2.4c3.1 2.1 4.7 5.7 4.3 10.4l2.3 2.6c.3.3.3.8 0 1.1l-1.9 2.4-2.7-1.9H10l-2.7 1.9-1.9-2.4a.8.8 0 0 1 0-1.1l2.3-2.6C7.3 8.1 8.9 4.5 12 2.4zM13.7 9.2a1.7 1.7 0 1 0-3.4 0 1.7 1.7 0 0 0 3.4 0z|f:M10.3 18.7h3.4L12 22.2z');

  /* ---------- 卡片 → 全屏文章 ---------- */
  AS.article = function (c, st, card) {
    const api = c.api, root = c.root;
    const W = api.screen.w, H = api.screen.h, R = api.sys.metrics.radius || 0;
    const rel = n => { const s = (OSSim.screen && OSSim.screen.scale) || 1, r = n.getBoundingClientRect(), v = root.getBoundingClientRect(); return { x: (r.left - v.left) / s, y: (r.top - v.top) / s, w: r.width / s, h: r.height / s }; };
    const r0 = rel(card);
    const isList = st.type === 'list';
    const heroH = Math.round(Math.min(H * 0.64, W * 1.32));
    const a = st.app ? AS.app(st.app) : null;
    let hero = '', body = '';
    if (isList) {
      hero = '<div class="as-art-lh"><span>' + esc(st.k) + '</span><b>' + esc(st.t) + '</b><p>' + esc(st.body[0]) + '</p></div>';
      body = '<div class="as-art-list">' + st.apps.map(id => { const x = AS.app(id); return AS.row(c, x) + '<p class="as-art-ld">' + esc(x.n) + '：' + esc(x.sub) + '。界面清爽、上手简单，' + (x.game ? '每局几分钟，随时都能玩。' : '每天都能派上用场。') + '</p>'; }).join('') + '</div>';
    } else {
      hero = card.innerHTML.replace(/<button class="as-get[\s\S]*?<\/button>/g, m => m);
      body = st.body.map(t => '<p>' + esc(t) + '</p>').join('') +
        (a && !a.sys ? '<div class="as-art-shots ios-hscroll"><div>' + [0, 1, 2].map(k => '<img src="' + AS.shot(a, k) + '" alt="">').join('') + '</div></div>' : '') +
        (a ? '<div class="as-art-app">' + AS.row(c, a) + '</div>' : '');
    }
    body += '<button class="as-art-share">' + NS.sf('share', { size: 18 }) + '分享故事</button>';
    const el = U.h('<div class="as-art' + (st.dark ? ' dk' : '') + (isList ? ' is-list' : '') + '"><div class="as-art-sc ios-scroll"><div class="as-art-in">' +
      '<div class="as-art-hero ' + (isList ? '' : card.className.replace('as-card', '')) + '">' + hero + '</div><div class="as-art-body">' + body + '</div></div></div>' +
      '<div class="as-art-sb"></div><button class="as-art-x">' + NS.sf('xmark', { size: 13, weight: 3 }) + '</button></div>');
    root.appendChild(el);
    const sc = U.q('.as-art-sc', el), heroEl = U.q('.as-art-hero', el), bodyEl = U.q('.as-art-body', el), xb = U.q('.as-art-x', el);
    c.get.paint();
    sc.addEventListener('scroll', () => el.classList.toggle('as-art-scrolled', sc.scrollTop > (isList ? 40 : heroH - api.screen.sat - 10)), { passive: true });
    let anim = null, closing = false;
    function geo(r, rad, p) {
      el.style.left = r.x + 'px'; el.style.top = r.y + 'px'; el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
      el.style.borderRadius = rad + 'px';
      el.style.setProperty('--ios-as-p', U.clamp(p, 0, 1).toFixed(3));
      if (!isList) heroEl.style.height = lerp(r0.h, heroH, U.clamp(p, 0, 1.05)) + 'px';
      bodyEl.style.opacity = String(U.clamp((p - 0.35) / 0.65, 0, 1));
      xb.style.opacity = String(U.clamp((p - 0.6) / 0.4, 0, 1));
    }
    const full = { x: 0, y: 0, w: W, h: H };
    const lerpR = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
    card.style.visibility = 'hidden';
    c.tabs.setHidden(true);
    if (st.dark) api.setStatusBar('light');
    geo(r0, 16, 0);
    anim = NS.spring({ from: 0, to: 1, response: 0.5, damping: 0.8, onUpdate: p => geo(lerpR(r0, full, p), lerp(16, R, U.clamp(p, 0, 1)), p), onDone: () => el.classList.add('as-art-open') });

    function close(from) {
      if (closing) return; closing = true;
      if (anim) anim.stop();
      el.classList.remove('as-art-open');
      el.style.transform = '';
      const target = rel(card);
      const start = from || { x: 0, y: 0, w: W, h: H };
      const p0 = sc.scrollTop;
      c.tabs.setHidden(false);
      api.setStatusBar(null);
      anim = NS.spring({
        from: 1, to: 0, response: 0.44, damping: 0.92,
        onUpdate: p => { sc.scrollTop = p0 * p; geo(lerpR(target, start, p), lerp(16, from ? 24 : R, p), p); },
        onDone: () => { card.style.visibility = ''; el.remove(); c.onArticle && c.onArticle(null); }
      });
    }
    xb.addEventListener('click', () => close());
    /* 下拉缩小，松手收回卡片 */
    let dragS = 1, dragY = 0;
    api.pan(el, {
      axis: 'y', dir: 'down',
      filter: e => !closing && sc.scrollTop <= 0 && !e.target.closest('.ios-hscroll'),
      start() { if (anim) anim.stop(); },
      move(p) { const d = Math.max(0, p.dy); dragS = 1 - Math.min(0.2, d / 900); dragY = Math.min(80, d * 0.25); el.style.transformOrigin = '50% 0'; el.style.transform = 'translateY(' + dragY + 'px) scale(' + dragS + ')'; el.style.borderRadius = lerp(R, 26, Math.min(1, d / 120)) + 'px'; },
      end(p) {
        if (p.dy > 110 || p.vy > 700) close({ x: W * (1 - dragS) / 2, y: dragY, w: W * dragS, h: H * dragS });
        else { NS.spring({ from: 0, to: 1, response: 0.35, damping: 0.9, onUpdate: q => { el.style.transform = 'translateY(' + lerp(dragY, 0, q) + 'px) scale(' + lerp(dragS, 1, q) + ')'; el.style.borderRadius = lerp(26, R, q) + 'px'; }, onDone: () => { el.style.transform = ''; } }); }
      }
    });
    return { el, close };
  };

  /* ---------- 应用定义 ---------- */
  NS.defineApp({
    id: 'appstore', name: 'App Store', icon: 'appstore', category: 'util', bg: 'var(--ios-bg)',
    shortcuts: [{ title: '搜索', icon: 'magnifyingglass', action: 'search' }, { title: '已购项目', icon: 'square-and-arrow-down', action: 'account' }],
    render(view, api) {
      const root = U.h('<div class="as"></div>');
      view.appendChild(root);
      const c = { api, root };
      let article = null;
      c.get = AS.getter(api, () => root);
      if (NS.safariParts && NS.safariParts.wrapSheets) NS.safariParts.wrapSheets(api, () => api.setStatusBar(null));
      c.avatar = () => '<button class="as-av" aria-label="账户">' + NS.avatarHTML(api.sys.settings.userName, 36, { color: '#a1a1aa' }) + '</button>';
      c.addAvatar = page => { const inner = U.q('.ios-page-inner', page.el); inner.insertBefore(U.h(c.avatar()), inner.firstChild); };
      c.onArticle = a => { article = a; };
      const navTab = spec => el => api.ui.nav(el, spec(c));
      const tabs = c.tabs = api.ui.tabs(root, [
        { id: 'today', title: 'Today', icon: 'as-today', render: navTab(AS.todaySpec) },
        { id: 'games', title: '游戏', icon: 'as-rocket', render: navTab(x => AS.storeSpec(x, true)) },
        { id: 'apps', title: 'App', icon: 'square-stack-3d', render: navTab(x => AS.storeSpec(x, false)) },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: navTab(AS.searchSpec) }
      ], { selected: 'today', persist: true });
      c.nav = () => tabs.nav(tabs.selected);
      c.search = q => {
        const v = tabs.view('search'); if (!v) return;
        U.q('.as-sres', v).innerHTML = q ? AS.searchHTML(c, q) : '';
        U.q('.as-sdef', v).style.display = q ? 'none' : '';
      };
      const listPage = (title, apps, ranked) => ({ title, large: true, cls: 'as-pg', render(el) { el.innerHTML = '<div class="as-plain">' + apps.map((a, i) => AS.row(c, a, ranked ? { rank: i + 1 } : null)).join('') + '</div>'; } });
      const installedApps = () => AS.APPS.filter(a => api.sys.storeApps && api.sys.storeApps.state(a.id) === 'installed');
      /* 账户：已安装的 App（可删除）、已购项目 */
      function account() {
        const s = api.sys.settings;
        api.ui.sheet({
          title: '账户', cls: 'grouped', right: [{ text: '完成', bold: true }],
          render(el) {
            const draw = () => {
              el.innerHTML = '';
              const inst = installedApps();
              api.ui.list(el, [
                { rows: [{ titleHTML: '<b style="font-weight:600">' + esc(s.userName) + '</b>', subtitle: s.appleId, icon: { html: NS.avatarHTML(s.userName, 56, { color: '#a1a1aa' }) }, iconSize: 56 }] },
                { header: inst.length ? '已安装的 App（' + inst.length + '）' : '还没有从 App Store 安装 App', rows: inst.map(a => ({ title: a.n, subtitle: '版本 ' + AS.meta(a).ver + ' · ' + AS.meta(a).size, icon: { html: AS.icon(a, 40) }, iconSize: 40,
                  html: '<button class="as-get is-open as-del" data-del="' + a.id + '"><span class="as-get-t">删除</span></button>', onTap: () => api.open('sa-' + a.id) })) },
                { footer: '界面复刻学习作品，与原厂无关。这里的 App 都来自 BiliBiliOS 共享应用库，安装后可以真正使用。' }
              ]);
            };
            draw();
            U.on(el, 'click', '[data-del]', (e, b) => {
              e.stopPropagation();
              const id = b.getAttribute('data-del'), a = AS.app(id);
              api.alert({ title: '删除"' + a.n + '"？', message: '删除此 App 也将删除其数据。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => { api.sys.storeApps.remove(id); draw(); c.get.paint(); } }] });
            });
          }
        });
      }
      /* 详情页里的子页面：版本历史、开发者的其他 App、全部评论 */
      function histPage(a) {
        const m = AS.meta(a), parts = String(m.ver).split('.').map(Number);
        const vers = [0, 1, 2, 3].map(i => [parts[0], Math.max(0, parts[1] - i), i ? 0 : parts[2]].join('.'));
        const notes = ['修复了一些已知问题，提升了稳定性。', '优化深色模式下的显示效果。', '新增数据导出功能。', '首个版本上线。'];
        return { title: '版本历史记录', bg: 'grouped', render(el) { api.ui.list(el, [{ rows: vers.map((v, i) => ({ title: '版本 ' + v, subtitle: notes[i], value: ['3 天前', '1 个月前', '3 个月前', '半年前'][i] })) }]); } };
      }
      function reviewsPage(a) {
        const R = a.game ? [['停不下来！', '画风简洁，难度循序渐进，每天通勤都要玩两局。'], ['适合碎片时间', '一局几分钟，暂停回来进度还在。'], ['经典玩法', '小时候的回忆，做得很用心。']]
          : [['真的很好用', '界面干净，没有乱七八糟的广告，用了三个月一直很稳定。'], ['小而美', '打开就能用，功能刚刚好。'], ['支持深色模式', '晚上用也不刺眼，赞。']];
        return { title: '评分及评论', bg: 'grouped', render(el) {
          el.innerHTML = R.map((r, i) => '<div class="as-review as-review-full"><div><b>' + esc(r[0]) + '</b><span>11月' + (12 - i * 3) + '日</span></div><div>' + AS.stars(5 - (i === 2 ? 1 : 0), 11) + '<span>' + ['小满的猫', '早起的鸟', '路过的风'][i] + '</span></div><p>' + esc(r[1]) + '</p></div>').join('');
        } };
      }

      U.on(root, 'click', '[data-get], [data-del], .as-av, [data-story], [data-app], [data-q], [data-all], [data-cat], [data-share], .as-art-share, [data-hist], [data-dev], [data-reviews]', (e, n) => {
        if (n.hasAttribute('data-del')) return;
        e.stopPropagation();
        if (n.hasAttribute('data-get')) return c.get.tap(n.getAttribute('data-get'));
        if (n.classList.contains('as-av')) return account();
        if (n.hasAttribute('data-share') || n.classList.contains('as-art-share')) {
          const id = n.getAttribute('data-share') || (article && article.appId) || '';
          return NS.copyText('https://apps.ossim.local/app/' + id, '已拷贝链接', api.sys);
        }
        if (n.hasAttribute('data-hist')) return c.nav().push(histPage(AS.app(n.getAttribute('data-hist'))));
        if (n.hasAttribute('data-reviews')) return c.nav().push(reviewsPage(AS.app(n.getAttribute('data-reviews'))));
        if (n.hasAttribute('data-dev')) { const d = n.getAttribute('data-dev'); return c.nav().push(listPage(d, AS.all().filter(a => (a.dev || '苹果公司') === d))); }
        if (n.hasAttribute('data-story') && !n.closest('.as-art')) {
          const st = AS.STORIES.find(s => s.id === n.getAttribute('data-story'));
          if (st && !article) article = AS.article(c, st, n);
          return;
        }
        if (n.hasAttribute('data-app')) {
          const a = AS.app(n.getAttribute('data-app')); if (!a) return;
          const push = () => c.nav().push(AS.detailSpec(c, a));
          if (article) { const ar = article; article = null; ar.close(); setTimeout(push, 380); } else push();
          return;
        }
        if (n.hasAttribute('data-q')) { const p = tabs.nav('search').top; if (p.searchBar) p.searchBar.set(n.getAttribute('data-q')); return c.search(n.getAttribute('data-q')); }
        if (n.hasAttribute('data-all')) {
          const t = n.getAttribute('data-all'), games = tabs.selected === 'games';
          if (t.indexOf('苹果') >= 0) return c.nav().push(listPage(t, AS.SYS));
          const pool = AS.APPS.filter(a => !!a.game === games);
          return c.nav().push(listPage(t, t.indexOf('热门') >= 0 ? pool.slice().sort((x, y) => AS.meta(x).rank - AS.meta(y).rank) : pool, t.indexOf('热门') >= 0));
        }
        if (n.hasAttribute('data-cat')) { const t = n.getAttribute('data-cat'); return c.nav().push(listPage(t, AS.APPS.filter(a => a.cat === t))); }
      });
      /* 新内容出现时刷新获取按钮 */
      let q = false;
      const mo = new MutationObserver(() => { if (!q) { q = true; requestAnimationFrame(() => { q = false; c.get.paint(); }); } });
      mo.observe(root, { childList: true, subtree: true });
      c.get.paint();
      return {
        onShow(p) {
          c.get.paint();
          if (!p) return;
          if (p.tab) tabs.select(p.tab);
          if (p.app) { const a = AS.app(p.app); if (a) setTimeout(() => c.nav().push(AS.detailSpec(c, a)), 50); }
          if (p.story) setTimeout(() => { const n = U.q('[data-story="' + p.story + '"]', tabs.view('today')); if (n && !article) article = AS.article(c, AS.STORIES.find(s => s.id === p.story), n); }, 120);
          if (p.q) { tabs.select('search'); const sp = tabs.nav('search').top; if (sp.searchBar) sp.searchBar.set(p.q); c.search(p.q); }
        },
        onAction(a) {
          if (a === 'search') { tabs.select('search'); const p = tabs.nav('search').top; if (p.searchBar) setTimeout(() => p.searchBar.input.focus(), 300); }
          else if (a === 'account') account();
        },
        onTerminate() { mo.disconnect(); }
      };
    }
  });
})();
