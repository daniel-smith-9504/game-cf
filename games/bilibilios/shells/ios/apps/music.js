/* ===========================================================
   iOS · 音乐（Apple Music 风格，iOS 18）
   结构（同一文件里几个独立 IIFE，经 NS.musicParts 互相引用）：
     ① 数据：追加曲目、专辑/艺人/歌单、原创假歌词、封面画法
     ② 全屏播放器（从迷你播放条展开的卡片，封面形变动画、动态模糊背景、歌词、待播清单）
     ③ 各标签页：主页 / 新发现 / 广播 / 资料库 / 搜索，及专辑/歌单/艺人详情
     ④ 应用定义：标签栏 + 迷你播放条 + 播放器
   播放状态全部走系统服务 sys.music（灵动岛、控制中心共用）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.musicParts = NS.musicParts || {};

  /* ---------- 追加曲目 ----------
     services.js 比本文件晚加载，并会重新给 NS.TRACKS 赋值；用访问器保证无论先后都只追加一次，
     这样服务恢复上次播放的序号（可能 ≥ 8）时也一定能取到曲目 */
  const EXTRA = [
    { t: '海风信箱', a: '远山乐队', al: '海岸线', d: 232, c: ['#ff7a59', '#6a3093'] },
    { t: '退潮以后', a: '远山乐队', al: '海岸线', d: 198, c: ['#ff7a59', '#6a3093'] },
    { t: '灯塔守夜人', a: '远山乐队', al: '海岸线', d: 251, c: ['#ff7a59', '#6a3093'] },
    { t: 'Midnight Tram', a: 'Luma Drive', al: 'Night Shift', d: 203, c: ['#00c6ff', '#f04a9b'] },
    { t: 'Afterglow', a: 'Luma Drive', al: 'Night Shift', d: 221, c: ['#00c6ff', '#f04a9b'] },
    { t: '十一点的便利店', a: '陈一鸣', al: '十一', d: 219, c: ['#f7d046', '#e8743b'] },
    { t: '旧胶片', a: '陈一鸣', al: '十一', d: 236, c: ['#f7d046', '#e8743b'] },
    { t: '小城日记', a: '苏小禾', al: '慢慢', d: 207, c: ['#c471f5', '#fa71cd'] },
    { t: '云边信号', a: '白鹿', al: '冬日集', d: 244, c: ['#e0eafc', '#5b86e5'] },
    { t: 'Wildflower', a: 'Mira & the Tides', al: 'Low Tide', d: 190, c: ['#2af598', '#009efd'] },
    { t: 'Velvet Sky', a: 'Sunset Club', al: 'Coastline', d: 196, c: ['#fbc2eb', '#a18cd1'] },
    { t: '晴天预报', a: '橘子汽水', al: '晴天预报', d: 183, c: ['#f6d365', '#fda085'] },
    { t: 'Starlight Avenue', a: 'Nova Lane', al: 'Starlight', d: 212, c: ['#30cfd0', '#330867'] },
    { t: '山与海之间', a: '林间', al: '山与海之间', d: 258, c: ['#96fbc4', '#2b5876'] }
  ];
  function extend(arr) {
    if (arr && !arr._muExt) { EXTRA.forEach(t => arr.push(t)); Object.defineProperty(arr, '_muExt', { value: true }); }
    return arr;
  }
  let tracksArr = extend(NS.TRACKS);
  try {
    Object.defineProperty(NS, 'TRACKS', { configurable: true, enumerable: true, get: () => tracksArr, set: v => { tracksArr = extend(v); } });
  } catch (e) { /* 已是不可配置属性时放弃：渲染时再补 */ }
  M.ensureTracks = () => { if (NS.TRACKS && !NS.TRACKS._muExt) extend(NS.TRACKS); return NS.TRACKS; };

  /* ---------- 专辑 / 艺人 ---------- */
  const ALBUM_META = {
    '海岸线': ['流行', 2024], 'Night Shift': ['电子', 2023], '十一': ['华语流行', 2025], 'Low Tide': ['独立音乐', 2024], '慢慢': ['华语流行', 2022],
    'Coastline': ['另类音乐', 2025], '冬日集': ['民谣', 2021], 'Echoes': ['摇滚', 2023], '晴天预报': ['流行', 2025], 'Starlight': ['电子', 2025], '山与海之间': ['民谣', 2024]
  };
  M.albums = function () {
    const list = [], map = {};
    M.ensureTracks().forEach((tr, i) => {
      const k = tr.al + '\u0001' + tr.a;
      if (!map[k]) { const meta = ALBUM_META[tr.al] || ['流行', 2024]; map[k] = { id: k, al: tr.al, a: tr.a, lead: i, tracks: [], c: tr.c, genre: meta[0], year: meta[1] }; list.push(map[k]); }
      map[k].tracks.push(i);
    });
    return list;
  };
  M.albumOf = i => { const tr = NS.TRACKS[i]; return M.albums().find(a => a.al === tr.al && a.a === tr.a); };
  M.artists = function () {
    const seen = {}, out = [];
    M.albums().forEach(al => { if (!seen[al.a]) { seen[al.a] = { name: al.a, albums: [], c: al.c }; out.push(seen[al.a]); } seen[al.a].albums.push(al); });
    return out.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  };
  /* 同一专辑统一用首曲的封面 */
  M.art = function (i, size) {
    const tr = typeof i === 'number' ? NS.TRACKS[i] : i;
    if (!tr) return '';
    const lead = NS.TRACKS.find(x => x.al === tr.al && x.a === tr.a) || tr;
    return NS.albumArt(lead, size || 300);
  };
  M.artHTML = (i, cls) => '<img class="mu-art' + (cls ? ' ' + cls : '') + '" src="' + M.art(i, 300) + '" alt="" draggable="false">';
  M.mins = list => Math.round(list.reduce((s, i) => s + NS.TRACKS[i].d, 0) / 60);

  /* ---------- 歌单 / 合辑（HTML 封面，cqw 字号随宽度缩放） ---------- */
  M.MIXES = [
    { id: 'fav', label: '为你特别推荐', title: '最爱合辑', sub: '远山乐队、苏小禾、Luma Drive、陈一鸣和白鹿', c: ['#fa2d48', '#ff9a5a'], shape: 0, tracks: [0, 4, 1, 2, 6, 8, 15, 12] },
    { id: 'new', label: '每周五更新', title: '新歌合辑', sub: '橘子汽水、Nova Lane、林间、Sunset Club 等', c: ['#4b4cf5', '#c86dd7'], shape: 1, tracks: [19, 20, 21, 18, 11, 13, 5] },
    { id: 'chill', label: '根据你的收听推荐', title: '放松合辑', sub: '慢慢来，给自己留一点安静', c: ['#14b8a6', '#2563eb'], shape: 2, tracks: [6, 4, 16, 3, 21, 7, 15] },
    { id: 'replay', label: '你的年度回顾', title: '2026 重温', sub: '今年最常听的 100 首歌', c: ['#111827', '#f43f5e'], shape: 3, tracks: [2, 0, 1, 13, 14, 5, 9] },
    { id: 'drive', label: '精选歌单', title: '夜晚驾车', sub: '城市灯火与合成器', c: ['#0f172a', '#6366f1'], shape: 1, tracks: [1, 11, 12, 5, 20, 7] },
    { id: 'focus', label: '精选歌单', title: '专注时刻', sub: '无人声，适合工作学习', c: ['#065f46', '#a3e635'], shape: 2, tracks: [7, 3, 17, 21, 16] },
    { id: 'morning', label: '精选歌单', title: '早安咖啡', sub: '轻快的原声与民谣', c: ['#92400e', '#fbbf24'], shape: 0, tracks: [19, 15, 4, 16, 2] },
    { id: 'rain', label: '精选歌单', title: '下雨天', sub: '窗边、热茶和慢歌', c: ['#334155', '#94a3b8'], shape: 3, tracks: [6, 16, 4, 0, 10] }
  ];
  M.mix = id => M.MIXES.find(m => m.id === id);
  const SHAPES = [
    '<circle cx="78" cy="22" r="36" fill="#fff" opacity=".18"/><circle cx="18" cy="92" r="40" fill="#fff" opacity=".12"/><circle cx="64" cy="70" r="18" fill="#fff" opacity=".16"/>',
    '<path d="M0 70 Q25 40 50 62 T100 48 V100 H0Z" fill="#fff" opacity=".16"/><path d="M0 84 Q30 62 58 80 T100 70 V100 H0Z" fill="#fff" opacity=".14"/>',
    '<rect x="46" y="-10" width="70" height="70" rx="18" fill="#fff" opacity=".14" transform="rotate(24 80 25)"/><rect x="-20" y="60" width="60" height="60" rx="16" fill="#fff" opacity=".1" transform="rotate(-18 10 90)"/>',
    '<path d="M-5 105 L60 -5 L76 -5 L11 105Z" fill="#fff" opacity=".13"/><path d="M30 105 L95 -5 L104 -5 L39 105Z" fill="#fff" opacity=".1"/>'
  ];
  M.mixCover = function (m, cls) {
    return '<div class="mu-mix' + (cls ? ' ' + cls : '') + '" style="background:linear-gradient(150deg,' + m.c[0] + ',' + m.c[1] + ')">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none">' + SHAPES[m.shape % SHAPES.length] + '</svg>' +
      '<span class="mu-mix-t">' + U.esc(m.title) + '</span><span class="mu-mix-logo">' + NS.sf('music-note', { size: 10, color: '#fff' }) + '音乐</span></div>';
  };

  /* ---------- 原创假歌词（不对应任何真实歌曲） ---------- */
  const LY_ZH = ['晚风吹过安静的街角', '路灯把影子拉得很长', '我把想说的话写进信里', '寄给明天醒来的自己', '海浪一遍一遍地靠岸', '像在重复某个约定',
    '你说远方没有那么远', '只要灯还亮着就好', '城市在雨里慢慢褪色', '车窗外的风景一闪而过', '我们都曾那样年轻', '把梦想装进旧口袋', '时间是一条温柔的河',
    '带走喧嚣留下了歌', '如果某天你也迷了路', '就抬头看看那颗星', '慢一点 再慢一点', '让心跳跟上脚步', '雪落下的时候很安静', '整个世界都在等待',
    '把回忆折成纸飞机', '飞过屋顶飞过人海', '天亮以前不说再见', '这一刻就足够漫长', '你笑起来像四月的光', '照亮我走过的地方', '就这样慢慢走下去', '直到所有的灯都亮起'];
  const LY_EN = ['Streetlights hum a quiet tune', 'Every window holds a moon', 'We were running out of time', 'Chasing echoes down the line', 'Paper planes across the sky',
    'Never asking where or why', 'Neon rain on empty roads', 'Carry all the words we hold', 'Golden hour, take it slow', 'Let the summer radio glow',
    'Tidal hearts and open doors', 'Footprints washing off the shore', 'Hold on to the afterglow', 'There is somewhere we can go', 'Static on the midnight air',
    'Whispers that you left me there', 'If the morning comes too soon', 'We can dance inside the blue', 'All the city lights are mine', 'Just for one more borrowed time'];
  const lyCache = {};
  M.lyrics = function (i) {
    const tr = NS.TRACKS[i];
    if (!tr) return [];
    if (lyCache[tr.t]) return lyCache[tr.t];
    const zh = /[一-龥]/.test(tr.t + tr.a);
    const pool = zh ? LY_ZH : LY_EN;
    const r = U.rng(NS.hash(tr.t + '♪'));
    const n = 18 + Math.floor(r() * 6);
    let k = Math.floor(r() * pool.length / 2) * 2;
    const lines = [];
    const start = 9000 + r() * 6000, end = tr.d * 1000 - 14000;
    const step = (end - start) / n;
    for (let j = 0; j < n; j++) {
      if (j && j % 8 === 0) k = Math.floor(r() * pool.length / 2) * 2; // 换一段
      lines.push({ t: Math.round(start + j * step + (j % 2 ? step * 0.12 : 0)), text: pool[k % pool.length] });
      k++;
    }
    return (lyCache[tr.t] = lines);
  };

  /* ---------- 浏览类别、电台 ---------- */
  M.CATS = [['空间音频', '#1d4ed8', '#7c3aed'], ['华语流行', '#e11d48', '#fb7185'], ['欧美流行', '#ea580c', '#facc15'], ['摇滚', '#3f3f46', '#ef4444'],
    ['独立音乐', '#0f766e', '#5eead4'], ['电子', '#7c3aed', '#22d3ee'], ['说唱', '#171717', '#f59e0b'], ['民谣', '#a16207', '#d9f99d'], ['古典', '#78350f', '#fde68a'],
    ['爵士', '#1e3a8a', '#f472b6'], ['健身', '#dc2626', '#f97316'], ['专注', '#166534', '#86efac'], ['睡眠', '#312e81', '#818cf8'], ['心情', '#be185d', '#fbcfe8'],
    ['派对', '#9333ea', '#f0abfc'], ['影视原声', '#0c4a6e', '#38bdf8'], ['动漫', '#db2777', '#fde047'], ['儿童', '#16a34a', '#fde047']];
  M.STATIONS = [
    { id: 's1', name: '音浪 1 台', show: '音浪早餐秀', host: '主持人 阿哲', time: '07:00–09:00', c: ['#fa2d48', '#7f1d1d'] },
    { id: 's2', name: '热榜电台', show: '本周热歌倒数', host: '主持人 小鹿', time: '12:00–14:00', c: ['#2563eb', '#0f172a'] },
    { id: 's3', name: '旋律乡村', show: '公路与吉他', host: '主持人 老周', time: '20:00–22:00', c: ['#b45309', '#422006'] }
  ];
  M.stationArt = function (s, cls) {
    return '<div class="mu-station' + (cls ? ' ' + cls : '') + '" style="background:radial-gradient(120% 90% at 20% 10%,' + s.c[0] + ',' + s.c[1] + ')">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><circle cx="50" cy="50" r="22" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>' +
      '<circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1"/><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1"/></svg>' +
      '<span class="mu-st-logo">' + NS.sf('music-note', { size: 12, color: '#fff' }) + '音乐</span><span class="mu-st-name">' + U.esc(s.name) + '</span></div>';
  };

  /* ---------- 补充图标 ---------- */
  NS.sfDefine('mu-library', 's:M6.5 4.6h11|s:M4.7 7.1h14.6|e:M5.8 9.6h12.4a2.8 2.8 0 0 1 2.8 2.8v6.4a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 18.8v-6.4a2.8 2.8 0 0 1 2.8-2.8zM10.3 18a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0zM13.8 12.4h1.3V18h-1.3zM15.1 12.4l2 .7v1.3l-2-.7z');
  NS.sfDefine('mu-mic', 'c:15.5,8.5,4.6|s:M12.3 11.8 4.5 19.6l-.1 1.3 1.2-.1 7.8-7.8|s:M8.6 15.4l1 1');
  NS.sfDefine('mu-albums', 'r:3,7,15,14,2.4|s:M6 4.2h12a2.8 2.8 0 0 1 2.8 2.8v10.5|c:10.5,14,3.2|C:10.5,14,.9');
  NS.sfDefine('mu-download', 'c:12,12,9.5|s:M12 7v9.2M8.3 12.6 12 16.2l3.7-3.6');
  NS.sfDefine('mu-infinity', 's:M12 12c-1.8-2.4-3.3-3.6-5-3.6a3.6 3.6 0 0 0 0 7.2c1.7 0 3.2-1.2 5-3.6s3.3-3.6 5-3.6a3.6 3.6 0 0 1 0 7.2c-1.7 0-3.2-1.2-5-3.6z');
  NS.sfDefine('mu-dots', 'C:5.5,12,1.8|C:12,12,1.8|C:18.5,12,1.8');
  NS.sfDefine('mu-reorder', 's:M5 8.5h14M5 12h14M5 15.5h14');
  NS.sfDefine('mu-lossless', 's:M3 10.5v3M6.5 8v8M10 5.5v13M13.5 8.5v7M17 6.5v11M20.5 10v4');
  NS.sfDefine('mu-plus-circle', 'C:12,12,10|k:M12 7.4v9.2M7.4 12h9.2');
  NS.sfDefine('mu-star-circle', 'C:12,12,10|k:M12 6.8l1.5 3.2 3.5.4-2.6 2.4.7 3.4-3.1-1.8-3.1 1.8.7-3.4L7 10.4l3.5-.4z');

  /* ---------- 公用：相对视图的矩形（逻辑像素） ---------- */
  M.rel = function (el, ref) {
    const sc = (OSSim.screen && OSSim.screen.scale) || 1;
    const r = el.getBoundingClientRect(), v = ref.getBoundingClientRect();
    return { x: (r.left - v.left) / sc, y: (r.top - v.top) / sc, w: r.width / sc, h: r.height / sc };
  };
})();

/* ===================== ② 全屏播放器 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.musicParts;
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpR = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t) });
  function shade(hex, k) { // k < 0 变暗，k > 0 变亮
    const n = parseInt(String(hex).replace('#', ''), 16);
    const f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  M.shade = shade;
  const PAUSE_K = 0.78;

  /* host = { progress(p), miniArt(), hideMini(b), ctxName, autoplay, onState(open), trackMenu(i, anchor) } */
  M.nowPlaying = function (api, view, host) {
    const music = api.sys.music;
    const el = U.h('<div class="mu-np"><div class="np-bg"><div class="np-blobs"><i></i><i></i><i></i><i></i></div><div class="np-shade"></div></div>' +
      '<div class="np-body"><button class="np-grab" aria-label="关闭"></button>' +
      '<div class="np-mid">' +
        '<div class="np-head np-fade"><img class="np-sart" alt=""><div class="np-ht"><b></b><span></span></div><button class="np-ib np-star2"></button><button class="np-ib np-more2">' + NS.sf('mu-dots', { size: 16, color: '#fff' }) + '</button></div>' +
        '<div class="np-artwrap"><div class="np-artbox"><img class="np-art" alt="" draggable="false"></div>' +
          '<div class="np-info np-fade"><div class="np-tt"><div class="np-title"></div><div class="np-artist"></div></div><button class="np-ib np-star"></button><button class="np-ib np-more">' + NS.sf('mu-dots', { size: 16, color: '#fff' }) + '</button></div></div>' +
        '<div class="np-lyrics ios-scroll np-fade" data-norubber><div class="np-ly-in"></div></div>' +
        '<div class="np-queue ios-scroll np-fade"><div class="np-q-in"></div></div>' +
      '</div>' +
      '<div class="np-lower np-fade">' +
        '<div class="np-prog"><div class="np-track"><i></i></div><div class="np-times"><span class="t0">0:00</span><span class="np-badge">' + NS.sf('mu-lossless', { size: 11, weight: 2 }) + '无损</span><span class="t1">-0:00</span></div></div>' +
        '<div class="np-ctl"><button class="np-cb" data-c="prev">' + NS.sf('backward-fill', { size: 40, color: '#fff' }) + '</button><button class="np-cb np-play" data-c="play"></button><button class="np-cb" data-c="next">' + NS.sf('forward-fill', { size: 40, color: '#fff' }) + '</button></div>' +
        '<div class="np-vol">' + NS.sf('speaker-fill', { size: 15 }) + '<div class="np-vtrack"><i></i></div>' + NS.sf('speaker-wave-fill', { size: 19 }) + '</div>' +
        '<div class="np-foot"><button class="np-fb" data-f="lyrics">' + NS.sf('quote-bubble', { size: 24 }) + '</button><button class="np-fb" data-f="airplay">' + NS.sf('airplay', { size: 24 }) + '</button><button class="np-fb" data-f="queue">' + NS.sf('list-bullet', { size: 24 }) + '</button></div>' +
      '</div></div></div>');
    view.appendChild(el);
    const $ = s => U.q(s, el);
    const art = $('.np-art'), blobs = U.qa('.np-blobs i', el);
    const fill = $('.np-track i'), t0 = $('.t0'), t1 = $('.t1'), vfill = $('.np-vtrack i');
    const lyIn = $('.np-ly-in'), lyBox = $('.np-lyrics'), qIn = $('.np-q-in');
    let isOpen = false, anim = null, mode = 'art', cardY = 0, S = 300, curIdx = -1, lyLines = [], lyCur = -1, lyHold = 0, scrub = null;
    const H = () => api.screen.h;
    let favs = api.store.get('favs', {});

    function layout() {
      const m = api.screen, small = m.h < 760;
      const top = m.sat + (small ? 18 : 24);
      const lowerH = small ? 214 : 292, infoH = small ? 58 : 66;
      S = Math.round(Math.max(150, Math.min(m.w - 56, m.h - top - m.sab - lowerH - infoH - (small ? 22 : 34))));
      el.style.setProperty('--np-s', S + 'px');
      el.style.setProperty('--np-top', top + 'px');
      el.style.setProperty('--np-info', infoH + 'px');
      el.classList.toggle('np-small', small);
    }
    function frame(y, p) {
      cardY = y;
      el.style.transform = y ? 'translate3d(0,' + y + 'px,0)' : '';
      const op = p == null ? U.clamp(1 - y / H(), 0, 1) : p;
      el.style.setProperty('--ios-np-p', op.toFixed(3));
      host.progress && host.progress(op);
    }
    /* 封面形变：目标矩形 r 用视图坐标 */
    let L = null;
    function measureArt() { art.style.transform = 'none'; const r = M.rel(art, view); L = { x: r.x, y: r.y - cardY, w: S }; art.style.transform = ''; }
    function restRect(y) { const k = music.playing ? 1 : PAUSE_K; return { x: L.x + S * (1 - k) / 2, y: L.y + S * (1 - k) / 2 + (y || 0), w: S * k }; }
    function artTo(r) {
      art.style.transformOrigin = '0 0';
      art.style.transform = 'translate3d(' + (r.x - L.x) + 'px,' + (r.y - L.y - cardY) + 'px,0) scale(' + (r.w / S) + ')';
      art.style.borderRadius = (Math.max(5, Math.min(10, r.w / 12)) * S / r.w).toFixed(2) + 'px';
    }
    function artClear() { art.style.transform = ''; art.style.transformOrigin = ''; art.style.borderRadius = ''; }
    function miniRect() { const m = host.miniArt && host.miniArt(); if (!m || !m.offsetWidth) return null; const r = M.rel(m, view); return { x: r.x, y: r.y, w: r.w }; }

    function open() {
      if (isOpen) return;
      isOpen = true;
      if (anim) anim.stop();
      layout(); paint(true);
      el.classList.add('np-on', 'np-anim');
      frame(H());
      measureArt();
      const from = miniRect(), to = restRect(0);
      const morph = !!from && mode === 'art';
      if (morph) { host.hideMini && host.hideMini(true); artTo(from); }
      host.onState && host.onState(true);
      anim = NS.spring({
        from: 0, to: 1, response: 0.5, damping: 0.86,
        onUpdate: q => { frame(lerp(H(), 0, q)); if (morph) artTo(lerpR(from, to, q)); },
        onDone: () => { frame(0); artClear(); el.classList.remove('np-anim'); host.hideMini && host.hideMini(false); scrollLyrics(true); }
      });
    }
    function close(v0) {
      if (!isOpen) return;
      isOpen = false;
      if (anim) anim.stop();
      const y0 = cardY;
      measureArt();
      const from = restRect(y0), to = miniRect();
      const morph = !!to && mode === 'art';
      el.classList.add('np-anim');
      if (morph) { host.hideMini && host.hideMini(true); artTo(from); }
      host.onState && host.onState(false);
      anim = NS.spring({
        from: 0, to: 1, response: 0.46, damping: 1, velocity: v0 || 0,
        onUpdate: q => { frame(lerp(y0, H(), q)); if (morph) artTo(lerpR(from, to, q)); },
        onDone: () => { frame(H(), 0); artClear(); el.classList.remove('np-on', 'np-anim'); host.hideMini && host.hideMini(false); }
      });
    }
    /* 下拉关闭 */
    api.pan(el, {
      axis: 'y', dir: 'down',
      filter(e) {
        if (!isOpen || e.target.closest('.np-prog, .np-vol, .np-ctl')) return false;
        const sc = e.target.closest('.np-lyrics, .np-queue');
        return !sc || sc.scrollTop <= 0;
      },
      start() { if (anim) anim.stop(); el.classList.remove('np-anim'); artClear(); },
      move(p) { frame(Math.max(0, p.dy)); },
      end(p) {
        if (p.dy > 130 || p.vy > 650) close(p.vy / H());
        else { const y0 = cardY; anim = NS.spring({ from: y0, to: 0, response: 0.4, damping: 0.9, velocity: -p.vy, onUpdate: y => frame(Math.max(0, y)) }); }
      }
    });
    $('.np-grab').addEventListener('click', () => close());

    /* ---------- 绘制 ---------- */
    function paint(force) {
      const i = music.cur, tr = music.track;
      if (!tr) return;
      if (i !== curIdx || force) {
        curIdx = i;
        const src = M.art(i, 600);
        art.src = src; $('.np-sart').src = src;
        $('.np-title').textContent = tr.t; $('.np-artist').textContent = tr.a;
        $('.np-ht b').textContent = tr.t; $('.np-ht span').textContent = tr.a;
        const c = tr.c;
        const cols = [shade(c[0], -0.12), shade(c[1], -0.3), shade(c[0], -0.45), shade(c[1], 0.06)];
        blobs.forEach((b, k) => { b.style.background = 'radial-gradient(closest-side,' + cols[k] + ',transparent)'; });
        $('.np-bg').style.backgroundColor = shade(c[1], -0.55);
        buildLyrics(); buildQueue();
      }
      el.classList.toggle('np-paused', !music.playing);
      $('.np-play').innerHTML = NS.sf(music.playing ? 'pause-fill' : 'play-fill', { size: 46, color: '#fff' });
      const fav = !!favs[tr.t];
      [$('.np-star'), $('.np-star2')].forEach(b => { b.innerHTML = NS.sf(fav ? 'star-fill' : 'star', { size: 16, color: '#fff', weight: 2 }); b.classList.toggle('on', fav); });
      syncQ();
      tick();
    }
    function tick() {
      const tr = music.track; if (!tr) return;
      const d = tr.d * 1000, p = scrub ? scrub.ms : music.pos();
      fill.style.transform = 'scaleX(' + U.clamp(p / d, 0, 1) + ')';   // transform 不触发布局
      const a = NS.fmtDur(p), b = '-' + NS.fmtDur(d - p);
      if (t0.textContent !== a) t0.textContent = a;
      if (t1.textContent !== b) t1.textContent = b;
      vfill.style.transform = 'scaleX(' + api.sys.settings.volume + ')';
      if (mode === 'lyrics') lyricTick(p);
    }

    /* ---------- 进度、音量拖动 ---------- */
    // 拖动开始时量一次轨道位置（之后只算数，不再读布局）；音量拖动中只写内存（setLive），松手写一次存储
    let geo = null;
    function frac(x, trackEl) { const r = geo || M.rel(trackEl, view); return U.clamp((x - r.x) / r.w, 0, 1); }
    const ptrack = $('.np-track');
    const endScrub = () => { geo = null; if (!scrub) return; const ms = scrub.ms; scrub = null; el.classList.remove('np-scrub'); music.seek(ms); };
    api.pan($('.np-prog'), {
      axis: 'x', threshold: 2,
      // 相对拖动：按下不跳，手指移动多少进度就走多少（轻点才直接跳到该位置）
      start(p) { geo = M.rel(ptrack, view); scrub = { ms: music.pos(), ms0: music.pos(), x0: p.x - p.dx }; el.classList.add('np-scrub'); tick(); },
      move(p) { if (scrub) { const d = music.track.d * 1000; scrub.ms = U.clamp(scrub.ms0 + (p.x - scrub.x0) / geo.w * d, 0, d); tick(); } },
      end: endScrub, cancel: endScrub,
      tap(p) { music.seek(frac(p.x, ptrack) * music.track.d * 1000); }
    });
    const vtrack = $('.np-vtrack');
    const setVol = x => { api.sys.setLive('volume', Math.round(frac(x, vtrack) * 100) / 100); tick(); };
    const endVol = () => { geo = null; el.classList.remove('np-vscrub'); api.sys.commit(); };
    api.pan($('.np-vol'), { axis: 'x', threshold: 2, start(p) { geo = M.rel(vtrack, view); el.classList.add('np-vscrub'); setVol(p.x); }, move(p) { setVol(p.x); }, end: endVol, cancel: endVol, tap(p) { setVol(p.x); api.sys.commit(); } });

    /* ---------- 按钮 ---------- */
    U.on(el, 'click', '.np-cb', (e, b) => {
      const c = b.getAttribute('data-c');
      b.classList.remove('np-hit'); void b.offsetWidth; b.classList.add('np-hit');
      if (c === 'play') music.toggle(); else if (c === 'next') music.next(); else music.prev();
      NS.haptic(6);
    });
    U.on(el, 'click', '.np-fb', (e, b) => {
      const f = b.getAttribute('data-f');
      if (f === 'airplay') {
        api.sheet({ menu: true, anchor: b, items: [{ text: 'iPhone', icon: 'apps-iphone', checked: true }, { text: '客厅音箱', sub: '隔空播放', icon: 'airplay', onTap: () => api.toast('无法连接到"客厅音箱"') }, { text: '卧室电视', sub: '隔空播放', icon: 'screen-mirroring', onTap: () => api.toast('无法连接到"卧室电视"') }] });
        return;
      }
      setMode(mode === f ? 'art' : f);
    });
    const toggleFav = () => { const t = music.track.t; if (favs[t]) delete favs[t]; else favs[t] = Date.now(); api.store.set('favs', favs); paint(); if (favs[t]) api.toast('已添加到"喜爱"', { icon: 'star-fill' }); };
    U.on(el, 'click', '.np-star, .np-star2', toggleFav);
    U.on(el, 'click', '.np-more, .np-more2', (e, b) => host.trackMenu && host.trackMenu(music.cur, b, true));
    U.on(el, 'click', '.np-head .np-sart, .np-head .np-ht', () => setMode('art'));

    function setMode(m) {
      mode = m;
      el.classList.toggle('np-mode', m !== 'art');
      el.classList.toggle('np-m-lyrics', m === 'lyrics');
      el.classList.toggle('np-m-queue', m === 'queue');
      U.qa('.np-fb', el).forEach(b => b.classList.toggle('on', b.getAttribute('data-f') === m));
      if (m === 'lyrics') { lyCur = -1; lyHold = 0; tick(); setTimeout(() => scrollLyrics(true), 30); }
      if (m === 'queue') { buildQueue(); lyBox.scrollTop = 0; U.q('.np-queue', el).scrollTop = 0; }
    }

    /* ---------- 歌词 ---------- */
    function buildLyrics() {
      lyLines = M.lyrics(music.cur);
      lyIn.innerHTML = '<div class="np-ly-pad"></div>' + lyLines.map((l, k) => '<p class="np-ly" data-k="' + k + '">' + U.esc(l.text) + '</p>').join('') +
        '<div class="np-ly-credit">词：' + U.esc(music.track.a) + '<br>曲：' + U.esc(music.track.a) + '</div>';
      lyCur = -2;
    }
    function lyricTick(p) {
      let k = -1;
      for (let j = 0; j < lyLines.length; j++) { if (lyLines[j].t <= p) k = j; else break; }
      if (k === lyCur) return;
      lyCur = k;
      U.qa('.np-ly', lyIn).forEach((n, j) => { n.classList.toggle('on', j === k); n.classList.toggle('past', j < k); n.style.setProperty('--np-d', Math.min(4, Math.abs(j - k))); });
      scrollLyrics(false);
    }
    function scrollLyrics(instant) {
      if (mode !== 'lyrics' || Date.now() < lyHold) return;
      const n = lyCur >= 0 ? U.q('.np-ly[data-k="' + lyCur + '"]', lyIn) : U.q('.np-ly', lyIn);
      if (!n) return;
      const top = n.offsetTop - lyBox.clientHeight * 0.2;
      lyBox.scrollTo({ top: Math.max(0, top), behavior: instant ? 'auto' : 'smooth' });
    }
    lyBox.addEventListener('wheel', () => { lyHold = Date.now() + 3500; }, { passive: true });
    lyBox.addEventListener('pointerdown', () => { lyHold = Date.now() + 3500; });
    U.on(lyIn, 'click', '.np-ly', (e, n) => { const l = lyLines[+n.getAttribute('data-k')]; if (l) { lyHold = 0; music.seek(l.t); if (!music.playing) music.play(); } });

    /* ---------- 待播清单 ---------- */
    function syncQ() {
      U.qa('[data-q]', el).forEach(b => { const q = b.getAttribute('data-q'); b.classList.toggle('on', q === 'shuffle' ? !!music.shuffle : q === 'repeat' ? !!music.repeat : !!host.autoplay); });
    }
    function buildQueue() {
      const up = (music.upNext || []).slice(0, 14);
      const list = music.upcoming ? music.upcoming(14 + up.length).slice(up.length) : [];
      const row = i => { const tr = NS.TRACKS[i]; return '<div class="np-q-row" data-i="' + i + '">' + M.artHTML(i) + '<div class="np-q-t"><b>' + U.esc(tr.t) + '</b><span>' + U.esc(tr.a) + '</span></div><span class="np-q-h">' + NS.sf('mu-reorder', { size: 20, weight: 1.6 }) + '</span></div>'; };
      qIn.innerHTML = (up.length ? '<div class="np-q-head"><div class="np-q-ht"><b>接下来播放</b><span>' + up.length + ' 首插播的歌曲</span></div></div>' + up.map(row).join('') : '') +
        '<div class="np-q-head"><div class="np-q-ht"><b>继续播放</b><span>来自"' + U.esc(host.ctxName || '资料库') + '"</span></div>' +
        '<div class="np-q-btns"><button data-q="shuffle">' + NS.sf('shuffle', { size: 17, weight: 2 }) + '</button><button data-q="repeat">' + NS.sf('repeat', { size: 17, weight: 2 }) + '</button><button data-q="auto">' + NS.sf('mu-infinity', { size: 19, weight: 2 }) + '</button></div></div>' +
        list.map(row).join('');
      syncQ();
    }
    U.on(qIn, 'click', '[data-q]', (e, b) => {
      const q = b.getAttribute('data-q');
      if (q === 'shuffle') music.shuffle = !music.shuffle; else if (q === 'repeat') music.repeat = !music.repeat; else host.autoplay = !host.autoplay;
      syncQ(); NS.haptic(4);
    });
    U.on(qIn, 'click', '.np-q-row', (e, r) => { const i = +r.getAttribute('data-i'); if (music.upNext) music.upNext = music.upNext.filter(x => x !== i); music.play(i); });

    api.on('music', () => paint());
    api.on('music-tick', () => { if (isOpen) tick(); });
    api.on('settings', ch => { if ('volume' in ch && isOpen) tick(); });
    api.on('settings-live', ch => { if ('volume' in ch && isOpen) tick(); });
    api.on('resize', () => layout());
    layout();
    frame(H(), 0);
    return { el, open, close, paint, layout, setMode, get isOpen() { return isOpen; }, get mode() { return mode; }, refreshFav() { favs = api.store.get('favs', {}); paint(); } };
  };
})();

/* ===================== ③-1 页面零件 + 主页 / 新发现 / 广播 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.musicParts;
  const esc = U.esc;
  const chev = () => NS.sf('chevron-right', { size: 15, weight: 2.8 });

  /* ---------- 零件 ---------- */
  M.secHead = (t, more, act) => '<div class="mu-sec-h' + (more ? ' is-more' : '') + '"' + (act ? ' data-act="' + act + '"' : '') + '><b>' + esc(t) + '</b>' + (more ? '<span class="mu-sec-chev">' + chev() + '</span>' : '') + '</div>';
  M.hs = (items, cls) => '<div class="mu-hs ios-hscroll' + (cls ? ' ' + cls : '') + '" data-snap><div class="mu-hs-in">' + items.join('') + '</div></div>';
  M.eq = () => '<span class="mu-eq"><i></i><i></i><i></i><i></i></span>';
  /* 方形卡片：专辑 / 歌单 / 电台 */
  M.albumTile = (al, sub) => '<div class="mu-tile" data-album="' + esc(al.id) + '"><div class="mu-tile-art">' + M.artHTML(al.lead) + '</div><div class="mu-tile-t">' + esc(al.al) + '</div><div class="mu-tile-s">' + esc(sub || al.a) + '</div></div>';
  M.mixTile = (m, sub) => '<div class="mu-tile" data-mix="' + m.id + '"><div class="mu-tile-art">' + M.mixCover(m) + '</div><div class="mu-tile-t">' + esc(m.title) + '</div><div class="mu-tile-s">' + esc(sub || '音乐') + '</div></div>';
  M.stationTile = s => '<div class="mu-tile" data-station="' + s.id + '"><div class="mu-tile-art">' + M.stationArt(s) + '</div><div class="mu-tile-t">' + esc(s.name) + '</div><div class="mu-tile-s">' + esc(s.show) + '</div></div>';
  /* 歌曲行（带封面） */
  M.songRow = (i, o) => {
    o = o || {};
    const tr = NS.TRACKS[i];
    return '<div class="mu-song" data-i="' + i + '"' + (o.ctx ? ' data-ctx="' + esc(o.ctx) + '"' : '') + '><div class="mu-song-art">' + M.artHTML(i) + M.eq() + '</div>' +
      '<div class="mu-song-main"><div class="mu-song-t"><b>' + esc(tr.t) + '</b><span>' + esc(o.sub || tr.a) + '</span></div><button class="mu-more" data-more="' + i + '">' + NS.sf('mu-dots', { size: 18 }) + '</button></div></div>';
  };
  /* 横向翻页的歌曲网格（每列 4 首） */
  M.songGrid = (list, ctx) => {
    const cols = [];
    for (let k = 0; k < list.length; k += 4) cols.push('<div class="mu-sg-col">' + list.slice(k, k + 4).map(i => M.songRow(i, { ctx, sub: NS.TRACKS[i].a + ' · ' + NS.TRACKS[i].al })).join('') + '</div>');
    return M.hs(cols, 'mu-sg');
  };
  M.avatarBtn = name => '<button class="mu-av" aria-label="账户">' + NS.avatarHTML(name, 32, { color: '#a1a1aa' }) + '</button>';

  /* ---------- 主页 ---------- */
  M.homeSpec = c => ({
    title: '主页', large: true, cls: 'mu-pg',
    render(el, page) {
      c.addAvatar(page);
      const albums = M.albums();
      const picks = ['fav', 'new', 'chill', 'replay'].map(M.mix);
      const recent = [M.mix('fav'), albums[0], albums[2], M.mix('drive'), albums[1], albums[4], M.mix('chill'), albums[6]];
      el.innerHTML =
        M.secHead('最佳推荐') + M.hs(picks.map(m => '<div class="mu-tp" data-mix="' + m.id + '"><div class="mu-tp-l">' + esc(m.label) + '</div>' +
          '<div class="mu-tp-card" style="background:' + M.shade(m.c[1], -0.25) + '">' + M.mixCover(m, 'mu-tp-cover') + '<div class="mu-tp-txt">' + esc(m.sub) + '</div></div></div>'), 'mu-tp-row') +
        M.secHead('最近播放', true, 'recent') + M.hs(recent.map(x => x.title ? M.mixTile(x) : M.albumTile(x))) +
        M.secHead('为你推荐的电台', true) + M.hs(M.STATIONS.map(M.stationTile).concat(albums.slice(3, 6).map(al => '<div class="mu-tile" data-station="a:' + esc(al.a) + '"><div class="mu-tile-art mu-tile-radio">' + M.artHTML(al.lead) + '<span class="mu-radio-badge">电台</span></div><div class="mu-tile-t">' + esc(al.a) + ' 电台</div><div class="mu-tile-s">音乐</div></div>'))) +
        M.secHead('再听一遍', true) + M.songGrid([2, 0, 13, 6, 1, 15, 8, 11, 19, 4, 16, 3], '再听一遍') +
        M.secHead('精选歌单', true) + M.hs(['drive', 'focus', 'morning', 'rain'].map(id => M.mixTile(M.mix(id), '音乐编辑推荐'))) +
        M.secHead('更多远山乐队的作品', true) + M.hs(albums.filter(a => a.a !== '远山乐队').slice(0, 6).map(al => M.albumTile(al, al.year + ''))) +
        '<div class="mu-foot-note">根据你的收听记录推荐</div>';
    }
  });

  /* ---------- 新发现 ---------- */
  M.browseSpec = c => ({
    title: '新发现', large: true, cls: 'mu-pg',
    render(el, page) {
      c.addAvatar(page);
      const albums = M.albums();
      const hero = [
        { k: '全新专辑', t: '十一', s: '陈一鸣写给城市的十一首夏日情歌', al: albums.find(a => a.al === '十一') },
        { k: '更新的歌单', t: '新歌合辑', s: '橘子汽水、Nova Lane、林间', mix: M.mix('new') },
        { k: '独家首发', t: 'Night Shift', s: 'Luma Drive 的霓虹夜行', al: albums.find(a => a.al === 'Night Shift') },
        { k: '精选专辑', t: '海岸线', s: '远山乐队 · 空间音频', al: albums.find(a => a.al === '海岸线') }
      ];
      el.innerHTML =
        M.hs(hero.map(h => '<div class="mu-hero"' + (h.al ? ' data-album="' + esc(h.al.id) + '"' : ' data-mix="' + h.mix.id + '"') + '><div class="mu-hero-k">' + esc(h.k) + '</div><div class="mu-hero-t">' + esc(h.t) + '</div><div class="mu-hero-s">' + esc(h.s) + '</div>' +
          '<div class="mu-hero-art" style="background:linear-gradient(135deg,' + (h.al || h.mix).c[0] + ',' + (h.al || h.mix).c[1] + ')">' +
          (h.al ? '<div class="mu-hero-blur" style="background-image:url(\'' + M.art(h.al.lead, 300) + '\')"></div><div class="mu-hero-cover">' + M.artHTML(h.al.lead) + '</div>' : '<div class="mu-hero-cover">' + M.mixCover(h.mix) + '</div>') +
          '<div class="mu-hero-ov"><b>' + esc(h.t) + '</b><span>' + esc(h.al ? h.al.a : '音乐') + '</span></div></div></div>'), 'mu-hero-row') +
        M.secHead('新歌', true) + M.songGrid([19, 20, 21, 18, 13, 14, 11, 12, 8, 9, 15, 16], '新歌') +
        M.secHead('最新专辑', true) + M.hs(albums.slice().sort((a, b) => b.year - a.year).map(al => M.albumTile(al))) +
        M.secHead('每日热门 100', true) + M.hs([['全球', '#fa2d48', '#1f1f1f'], ['中国大陆', '#f97316', '#3b0764'], ['中国香港', '#0ea5e9', '#082f49'], ['日本', '#ec4899', '#1e1b4b']].map(x =>
          '<div class="mu-tile" data-mix="replay"><div class="mu-tile-art"><div class="mu-chart" style="background:linear-gradient(160deg,' + x[1] + ',' + x[2] + ')"><b>热门 100</b><span>' + x[0] + '</span><i>每日更新</i></div></div><div class="mu-tile-t">每日热门 100：' + x[0] + '</div><div class="mu-tile-s">音乐</div></div>')) +
        M.secHead('精选歌单', true) + M.hs(['morning', 'focus', 'rain', 'drive', 'chill'].map(id => M.mixTile(M.mix(id), '音乐编辑推荐'))) +
        M.secHead('按心情与活动浏览') + '<div class="mu-moods">' + M.CATS.slice(10, 16).map(cat => '<div class="mu-mood" style="background:linear-gradient(135deg,' + cat[1] + ',' + cat[2] + ')">' + esc(cat[0]) + '</div>').join('') + '</div>';
    }
  });

  /* ---------- 广播 ---------- */
  M.radioSpec = c => ({
    title: '广播', large: true, cls: 'mu-pg',
    render(el, page) {
      c.addAvatar(page);
      const albums = M.albums();
      el.innerHTML =
        M.hs(M.STATIONS.map(s => '<div class="mu-hero" data-station="' + s.id + '"><div class="mu-hero-k"><span class="mu-live">直播</span>' + esc(s.time) + '</div><div class="mu-hero-t">' + esc(s.show) + '</div><div class="mu-hero-s">' + esc(s.name + ' · ' + s.host) + '</div>' +
          '<div class="mu-hero-art mu-hero-st">' + M.stationArt(s) + '<button class="mu-hero-play" data-station-play="' + s.id + '">' + NS.sf('play-fill', { size: 18, color: '#fff' }) + '</button></div></div>'), 'mu-hero-row') +
        M.secHead('电台节目', true) + M.hs(M.STATIONS.map(M.stationTile).concat(M.STATIONS.map(s => Object.assign({}, s, { id: s.id + 'b', name: s.name + ' 回放', show: '往期节目' })).map(M.stationTile))) +
        M.secHead('艺人电台', true) + M.hs(albums.slice(0, 8).map(al => '<div class="mu-tile" data-station="a:' + esc(al.a) + '"><div class="mu-tile-art mu-tile-radio">' + M.artHTML(al.lead) + '<span class="mu-radio-badge">电台</span></div><div class="mu-tile-t">' + esc(al.a) + ' 电台</div><div class="mu-tile-s">音乐</div></div>')) +
        M.secHead('按类型浏览') + '<div class="mu-list">' + M.CATS.slice(1, 9).map(cat => '<div class="mu-lrow ios-pressable" data-station="g:' + esc(cat[0]) + '"><span class="mu-lrow-t">' + esc(cat[0]) + '</span><span class="mu-lrow-c">' + chev() + '</span></div>').join('') + '</div>';
    }
  });

  /* 电台播放：随机挑一首相关曲目 */
  M.playStation = function (c, key) {
    let pool = NS.TRACKS.map((t, i) => i);
    let name = '电台';
    if (key && key.indexOf('a:') === 0) { const a = key.slice(2); pool = pool.filter(i => NS.TRACKS[i].a === a); name = a + ' 电台'; }
    else { const s = M.STATIONS.find(x => x.id === key || x.id + 'b' === key); if (s) name = s.name; if (key && key.indexOf('g:') === 0) name = key.slice(2) + '电台'; }
    const i = pool[Math.floor(Math.random() * pool.length)];
    c.play(i, name);
    c.api.toast('正在播放"' + name + '"', { icon: 'radio-waves' });
  };
})();

/* ===================== ③-2 资料库 / 搜索 / 详情页 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.musicParts;
  const esc = U.esc;
  const chev = () => NS.sf('chevron-right', { size: 15, weight: 2.8 });
  const playBtns = '<div class="mu-pbtns"><button class="mu-pbtn" data-play="0">' + NS.sf('play-fill', { size: 17 }) + '播放</button><button class="mu-pbtn" data-play="1">' + NS.sf('shuffle', { size: 18, weight: 2.2 }) + '随机播放</button></div>';

  /* ---------- 资料库 ---------- */
  M.librarySpec = c => ({
    title: '资料库', large: true, cls: 'mu-pg',
    right: [{ text: '编辑', onTap: (e, b) => { c.libEdit = !c.libEdit; b.textContent = c.libEdit ? '完成' : '编辑'; const top = c.nav().top; if (top && top.refresh) top.refresh(); } }],
    render(el) {
      const albums = M.albums();
      const rows = [['playlists', '播放列表', 'music-note-list'], ['artists', '艺人', 'mu-mic'], ['albums', '专辑', 'mu-albums'], ['songs', '歌曲', 'music-note'], ['favs', '喜爱的歌曲', 'star'], ['downloaded', '已下载', 'mu-download']];
      const hide = c.api.store.get('libHide', []);
      // 最近添加：用户"添加到资料库"的排最前
      const added = c.api.store.get('libAdded', []).map(k => k.indexOf('mix:') === 0 ? M.mix(k.slice(4)) : albums.find(a => a.id === k.slice(3))).filter(Boolean);
      const base = [albums[0], M.mix('fav'), albums[2], albums[5], M.mix('chill'), albums[1], albums[8], albums[3], albums[10], M.mix('drive')].filter(Boolean);
      const recent = added.concat(base.filter(x => added.indexOf(x) < 0)).slice(0, 12);
      el.innerHTML = '<div class="mu-lib' + (c.libEdit ? ' mu-lib-editing' : '') + '">' + rows.filter(r => c.libEdit || hide.indexOf(r[0]) < 0).map(r => c.libEdit
        ? '<div class="mu-lib-row ios-pressable" data-libtoggle="' + r[0] + '"><span class="mu-lib-chk' + (hide.indexOf(r[0]) < 0 ? ' on' : '') + '">' + NS.sf(hide.indexOf(r[0]) < 0 ? 'checkmark-circle-fill' : 'circle', { size: 22, weight: 1.8 }) + '</span><span class="mu-lib-ic">' + NS.sf(r[2], { size: 24, weight: 1.9 }) + '</span><span class="mu-lib-t">' + r[1] + '</span></div>'
        : '<div class="mu-lib-row ios-pressable" data-lib="' + r[0] + '"><span class="mu-lib-ic">' + NS.sf(r[2], { size: 24, weight: 1.9 }) + '</span><span class="mu-lib-t">' + r[1] + '</span><span class="mu-lib-c">' + chev() + '</span></div>').join('') + '</div>' +
        (c.libEdit ? '' : M.secHead('最近添加') + '<div class="mu-grid">' + recent.map(x => x.title ? M.mixTile(x, '林小满') : M.albumTile(x)).join('') + '</div>');
      if (!el.__libBound) {
        el.__libBound = true;
        U.on(el, 'click', '[data-libtoggle]', (e, b) => {
          e.stopPropagation();
          const k = b.getAttribute('data-libtoggle'); let h = c.api.store.get('libHide', []);
          h = h.indexOf(k) < 0 ? h.concat([k]) : h.filter(x => x !== k);
          c.api.store.set('libHide', h); const top = c.nav().top; if (top && top.refresh) top.refresh();
        });
      }
    }
  });
  M.libSub = function (c, kind) {
    const albums = M.albums();
    const all = NS.TRACKS.map((t, i) => i);
    const favs = c.api.store.get('favs', {});
    const titles = { playlists: '播放列表', artists: '艺人', albums: '专辑', songs: '歌曲', favs: '喜爱的歌曲', downloaded: '已下载' };
    return {
      title: titles[kind], large: true, cls: 'mu-pg', backTitle: '资料库',
      right: kind === 'playlists' ? [{ icon: 'plus', onTap: () => c.newPlaylist() }] : [{ icon: 'line-3-decrease', onTap: (e, b) => c.api.sheet({ menu: true, anchor: b, items: [{ text: '标题', checked: true }, { text: '最近添加' }, { text: '艺人' }] }) }],
      render(el) {
        if (kind === 'playlists') {
          const mine = c.api.store.get('playlists', []);
          el.innerHTML = '<div class="mu-plist"><div class="mu-pl-row mu-pl-new" data-newpl><span class="mu-pl-art mu-pl-plus">' + NS.sf('plus', { size: 30, weight: 2 }) + '</span><span class="mu-pl-t"><b>新建播放列表…</b></span></div>' +
            mine.map(p => '<div class="mu-pl-row" data-upl="' + esc(p) + '"><span class="mu-pl-art">' + M.mixCover({ title: p, c: ['#64748b', '#0f172a'], shape: 2 }) + '</span><span class="mu-pl-t"><b>' + esc(p) + '</b><span>林小满</span></span><span class="mu-lib-c">' + chev() + '</span></div>').join('') +
            M.MIXES.map(m => '<div class="mu-pl-row" data-mix="' + m.id + '"><span class="mu-pl-art">' + M.mixCover(m) + '</span><span class="mu-pl-t"><b>' + esc(m.title) + '</b><span>音乐</span></span><span class="mu-lib-c">' + chev() + '</span></div>').join('') + '</div>';
        } else if (kind === 'artists') {
          el.innerHTML = '<div class="mu-plist">' + M.artists().map(a => '<div class="mu-pl-row mu-ar-row" data-artist="' + esc(a.name) + '"><span class="mu-ar-av">' + M.artHTML(a.albums[0].lead) + '</span><span class="mu-pl-t"><b>' + esc(a.name) + '</b></span><span class="mu-lib-c">' + chev() + '</span></div>').join('') + '</div>';
        } else if (kind === 'albums') {
          el.innerHTML = '<div class="mu-grid">' + albums.map(al => M.albumTile(al)).join('') + '</div>';
        } else {
          let list = all;
          if (kind === 'favs') list = all.filter(i => favs[NS.TRACKS[i].t]);
          if (kind === 'downloaded') list = c.downloads();
          list = list.slice().sort((a, b) => NS.TRACKS[a].t.localeCompare(NS.TRACKS[b].t, 'zh-CN'));
          el.innerHTML = (list.length ? playBtns.replace(/data-play/g, 'data-ctx="' + titles[kind] + '" data-list="' + list.join(',') + '" data-play') + '<div class="mu-songs">' + list.map(i => M.songRow(i, { ctx: titles[kind] })).join('') + '</div>' +
            '<div class="mu-count">' + list.length + ' 首歌曲，' + M.mins(list) + ' 分钟</div>' : '<div class="mu-empty">' + NS.sf('star', { size: 48, weight: 1.4 }) + '<b>还没有喜爱的歌曲</b><p>在播放器里轻点星形按钮即可添加。</p></div>');
        }
      }
    };
  };

  /* ---------- 专辑详情 ---------- */
  M.albumSpec = function (c, al) {
    return {
      title: al.al, large: false, cls: 'mu-pg mu-detail',
      right: [{ icon: 'mu-plus-circle', onTap: () => c.addToLib('al:' + al.id) }, { icon: 'ellipsis-circle-fill', onTap: (e, b) => c.collMenu(b, al.al, al.tracks, 'al:' + al.id) }],
      onScroll(y, page) { page.el.classList.toggle('mu-tshow', y > 290); },
      render(el) {
        const others = M.albums().filter(x => x.a === al.a && x.id !== al.id);
        el.innerHTML = '<div class="mu-dh"><div class="mu-dh-art">' + M.artHTML(al.lead) + '</div><div class="mu-dh-t">' + esc(al.al) + '</div><div class="mu-dh-a" data-artist="' + esc(al.a) + '">' + esc(al.a) + '</div>' +
          '<div class="mu-dh-m">' + esc(al.genre) + ' · ' + al.year + ' · ' + NS.sf('mu-lossless', { size: 11, weight: 2 }) + '无损</div>' + playBtns.replace(/data-play/g, 'data-ctx="' + esc(al.al) + '" data-list="' + al.tracks.join(',') + '" data-play') + '</div>' +
          '<div class="mu-trks">' + al.tracks.map((i, k) => '<div class="mu-trk" data-i="' + i + '" data-ctx="' + esc(al.al) + '"><span class="mu-trk-n"><em>' + (k + 1) + '</em>' + M.eq() + '</span><div class="mu-trk-main"><span class="mu-trk-t">' + esc(NS.TRACKS[i].t) + '</span><button class="mu-more" data-more="' + i + '">' + NS.sf('mu-dots', { size: 18 }) + '</button></div></div>').join('') + '</div>' +
          '<div class="mu-count">' + al.year + '年11月1日<br>' + al.tracks.length + ' 首歌曲，' + M.mins(al.tracks) + ' 分钟<br>℗ ' + al.year + ' ' + esc(al.a) + ' 工作室</div>' +
          (others.length ? M.secHead('更多' + al.a + '的作品', true) + M.hs(others.map(x => M.albumTile(x, x.year + ''))) : '');
      }
    };
  };
  /* ---------- 歌单详情 ---------- */
  M.mixSpec = function (c, m) {
    return {
      title: m.title, large: false, cls: 'mu-pg mu-detail',
      right: [{ icon: 'mu-plus-circle', onTap: () => c.addToLib('mix:' + m.id) }, { icon: 'ellipsis-circle-fill', onTap: (e, b) => c.collMenu(b, m.title, m.tracks, 'mix:' + m.id) }],
      onScroll(y, page) { page.el.classList.toggle('mu-tshow', y > 290); },
      render(el) {
        el.innerHTML = '<div class="mu-dh"><div class="mu-dh-art">' + M.mixCover(m) + '</div><div class="mu-dh-t">' + esc(m.title) + '</div><div class="mu-dh-a">音乐</div>' +
          '<div class="mu-dh-m">更新于 今天</div><div class="mu-dh-d">' + esc(m.sub) + '。根据你的收听记录每周更新。</div>' +
          playBtns.replace(/data-play/g, 'data-ctx="' + esc(m.title) + '" data-list="' + m.tracks.join(',') + '" data-play') + '</div>' +
          '<div class="mu-songs">' + m.tracks.map(i => M.songRow(i, { ctx: m.title })).join('') + '</div>' +
          '<div class="mu-count">' + m.tracks.length + ' 首歌曲，' + M.mins(m.tracks) + ' 分钟</div>';
      }
    };
  };
  /* ---------- 艺人 ---------- */
  M.artistSpec = function (c, name) {
    const ar = M.artists().find(a => a.name === name);
    const songs = NS.TRACKS.map((t, i) => i).filter(i => NS.TRACKS[i].a === name);
    return {
      title: name, large: false, cls: 'mu-pg mu-detail mu-artist-pg',
      right: [{ icon: 'ellipsis-circle-fill', onTap: (e, b) => c.collMenu(b, name, songs) }],
      onScroll(y, page) { page.el.classList.toggle('mu-ar-solid', y > 220); },
      render(el) {
        el.innerHTML = '<div class="mu-ar-hero" style="background:linear-gradient(160deg,' + ar.c[0] + ',' + ar.c[1] + ')"><div class="mu-ar-hero-img" style="background-image:url(\'' + M.art(ar.albums[0].lead, 600) + '\')"></div>' +
          '<div class="mu-ar-hero-b"><b>' + esc(name) + '</b><button class="mu-ar-play" data-ctx="' + esc(name) + '" data-list="' + songs.join(',') + '" data-play="0">' + NS.sf('play-fill', { size: 20, color: '#fff' }) + '</button></div></div>' +
          M.secHead('热门歌曲', true) + '<div class="mu-songs">' + songs.slice(0, 6).map(i => M.songRow(i, { ctx: name, sub: NS.TRACKS[i].al + ' · ' + ar.albums[0].year })).join('') + '</div>' +
          M.secHead('专辑', true) + M.hs(ar.albums.map(al => M.albumTile(al, al.year + ''))) +
          M.secHead('关于' + name) + '<div class="mu-about">来自城市角落的声音。' + esc(name) + ' 以温暖的旋律和细腻的叙事著称，作品常写夜晚、海边与日常里的小情绪。<br><br><span>籍贯</span> 中国<br><span>出道</span> ' + (ar.albums[0].year - 3) + ' 年</div>';
      }
    };
  };

  /* ---------- 搜索 ---------- */
  M.searchSpec = c => ({
    title: '搜索', large: true, cls: 'mu-pg',
    search: { placeholder: '艺人、歌曲、歌词及更多', onInput: q => c.search(q), onCancel: () => c.search(''), onSubmit: q => c.search(q) },
    render(el) {
      el.innerHTML = '<div class="mu-sres"></div><div class="mu-sbrowse">' + M.secHead('浏览类别') + '<div class="mu-cats">' + M.CATS.map((cat, k) => {
        const lead = M.albums()[k % M.albums().length].lead;
        return '<div class="mu-cat" style="background:linear-gradient(140deg,' + cat[1] + ',' + cat[2] + ')"><div class="mu-cat-art">' + M.artHTML(lead) + '</div><span>' + esc(cat[0]) + '</span></div>';
      }).join('') + '</div></div>';
    }
  });
  M.searchResults = function (q) {
    q = q.toLowerCase();
    const songs = NS.TRACKS.map((t, i) => i).filter(i => (NS.TRACKS[i].t + ' ' + NS.TRACKS[i].a + ' ' + NS.TRACKS[i].al).toLowerCase().includes(q) || M.lyrics(i).some(l => l.text.toLowerCase().includes(q)));
    const albums = M.albums().filter(al => (al.al + al.a).toLowerCase().includes(q));
    const artists = M.artists().filter(a => a.name.toLowerCase().includes(q));
    const mixes = M.MIXES.filter(m => (m.title + m.sub).toLowerCase().includes(q));
    if (!songs.length && !albums.length && !artists.length && !mixes.length) return '<div class="mu-empty"><b>无结果</b><p>请尝试新的搜索。</p></div>';
    let h = '<div class="mu-sr-seg"><span class="on">全部</span><span>资料库</span></div>';
    h += '<div class="mu-sr-list">';
    artists.forEach(a => { h += '<div class="mu-sr-row" data-artist="' + esc(a.name) + '"><span class="mu-ar-av">' + M.artHTML(a.albums[0].lead) + '</span><span class="mu-pl-t"><b>' + esc(a.name) + '</b><span>艺人</span></span><span class="mu-lib-c">' + chev() + '</span></div>'; });
    albums.forEach(al => { h += '<div class="mu-sr-row" data-album="' + esc(al.id) + '"><span class="mu-sr-art">' + M.artHTML(al.lead) + '</span><span class="mu-pl-t"><b>' + esc(al.al) + '</b><span>专辑 · ' + esc(al.a) + '</span></span><span class="mu-lib-c">' + chev() + '</span></div>'; });
    mixes.forEach(m => { h += '<div class="mu-sr-row" data-mix="' + m.id + '"><span class="mu-sr-art">' + M.mixCover(m) + '</span><span class="mu-pl-t"><b>' + esc(m.title) + '</b><span>歌单 · 音乐</span></span><span class="mu-lib-c">' + chev() + '</span></div>'; });
    h += '</div><div class="mu-songs">' + songs.map(i => M.songRow(i, { ctx: '搜索结果', sub: '歌曲 · ' + NS.TRACKS[i].a })).join('') + '</div>';
    return h;
  };
})();

/* ===================== ④ 应用定义 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.musicParts;
  const esc = U.esc;

  NS.defineApp({
    id: 'music', name: '音乐', icon: 'music', category: 'media', bg: 'var(--ios-bg)',
    shortcuts: [{ title: '搜索', icon: 'magnifyingglass', action: 'search' }, { title: '播放"最爱合辑"', icon: 'play-fill', action: 'playfav' }, { title: '随机播放全部', icon: 'shuffle', action: 'shuffle' }],
    render(view, api) {
      M.ensureTracks();
      const music = api.sys.music;
      const root = U.h('<div class="mu"><div class="mu-main"></div><div class="mu-dim"></div></div>');
      view.appendChild(root);
      const main = U.q('.mu-main', root), dim = U.q('.mu-dim', root);
      const host = { ctxName: api.store.get('ctx', '资料库'), autoplay: true };
      const c = { api, ui: api.ui, music, host };
      c.nav = () => tabs.nav(tabs.selected);
      c.addAvatar = page => {
        const inner = U.q('.ios-page-inner', page.el);
        const b = U.h(M.avatarBtn(api.sys.settings.userName));
        inner.insertBefore(b, inner.firstChild);
      };
      c.play = (i, ctx, list) => {
        if (ctx) { host.ctxName = ctx; api.store.set('ctx', ctx); }
        if (list && list.length && music.playList) { if (music.cur === i && music.playing) { music.queue = list.slice(); return; } music.playList(list, i); return; }
        if (music.cur === i) { if (!music.playing) music.play(); return; }
        music.play(i);
      };
      c.playList = (list, ctx, shuffle) => {
        if (!list.length) return;
        music.shuffle = !!shuffle;
        const start = shuffle ? list[Math.floor(Math.random() * list.length)] : list[0];
        if (ctx) { host.ctxName = ctx; api.store.set('ctx', ctx); }
        if (music.playList) music.playList(list, start); else c.play(start, ctx);
      };
      /* 资料库 / 下载 / 我的播放列表（都存在应用自己的存储里） */
      c.addToLib = key => {
        const l = api.store.get('libAdded', []);
        if (l.indexOf(key) >= 0) { api.toast('已在资料库中', { icon: 'checkmark' }); return; }
        api.store.set('libAdded', [key].concat(l).slice(0, 30));
        api.toast('已添加到资料库', { icon: 'checkmark' });
        const top = c.nav().top; if (top && top.spec && top.spec.title === '资料库' && top.refresh) top.refresh();
      };
      c.downloads = () => api.store.get('dl', [0, 2, 4, 6, 8, 13, 19]);
      c.download = (list, title) => {
        const d = c.downloads(), add = list.filter(i => d.indexOf(i) < 0);
        if (!add.length) { api.toast('"' + title + '"已下载', { icon: 'checkmark' }); return; }
        api.store.set('dl', d.concat(add));
        api.toast('已下载 ' + add.length + ' 首歌曲', { icon: 'mu-download' });
      };
      c.share = (kind, title) => {
        const link = 'https://music.ossim.local/' + kind + '/' + encodeURIComponent(title);
        const ok = () => api.toast('已拷贝链接', { icon: 'checkmark' });
        try { navigator.clipboard.writeText(link).then(ok, () => api.toast('无法访问剪贴板')); } catch (e) { api.toast('无法访问剪贴板'); }
      };
      c.plTracks = name => (api.store.get('plTracks', {})[name] || []);
      c.addToPlaylist = (name, list) => {
        const all = api.store.get('plTracks', {});
        const cur = all[name] || [];
        all[name] = cur.concat(list.filter(i => cur.indexOf(i) < 0));
        api.store.set('plTracks', all);
        api.toast('已添加到"' + name + '"', { icon: 'checkmark' });
      };
      c.pickPlaylist = list => {
        const mine = api.store.get('playlists', []);
        api.sheet({ title: '添加到播放列表', items: mine.map(n => ({ text: n, onTap: () => c.addToPlaylist(n, list) })).concat([{ text: '新建播放列表…', onTap: () => c.newPlaylist(list) }]) });
      };
      c.userPlaylistSpec = name => ({
        title: name, large: false, cls: 'mu-pg mu-detail',
        right: [{ icon: 'ellipsis-circle-fill', onTap: (e, b) => api.sheet({ menu: true, anchor: b, items: [
          { text: '重命名', icon: 'pencil', onTap: () => api.alert({ title: '重命名播放列表', input: { value: name }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => {
            v = (v || '').trim(); if (!v || v === name) return;
            const pl = api.store.get('playlists', []).map(x => x === name ? v : x); api.store.set('playlists', pl);
            const all = api.store.get('plTracks', {}); all[v] = all[name] || []; delete all[name]; api.store.set('plTracks', all);
            c.nav().pop(); } }] }) },
          { text: '共享播放列表…', icon: 'share', onTap: () => c.share('playlist', name) },
          { text: '删除播放列表', icon: 'trash', style: 'destructive', sep: true, onTap: () => api.alert({ title: '删除"' + name + '"？', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
            api.store.set('playlists', api.store.get('playlists', []).filter(x => x !== name));
            const all = api.store.get('plTracks', {}); delete all[name]; api.store.set('plTracks', all);
            c.nav().pop(); } }] }) }] }) }],
        render(el) {
          const tr = c.plTracks(name);
          el.innerHTML = '<div class="mu-dh"><div class="mu-dh-art">' + M.mixCover({ title: name, c: ['#64748b', '#0f172a'], shape: 2 }) + '</div><div class="mu-dh-t">' + esc(name) + '</div><div class="mu-dh-a">' + esc(api.sys.settings.userName) + '</div>' +
            (tr.length ? playBtns(name, tr) + '</div><div class="mu-songs">' + tr.map(i => M.songRow(i, { ctx: name })).join('') + '</div><div class="mu-count">' + tr.length + ' 首歌曲，' + M.mins(tr) + ' 分钟</div>'
              : '</div><div class="mu-empty">' + NS.sf('music-note-list', { size: 48, weight: 1.4 }) + '<b>播放列表是空的</b><p>在歌曲的"…"菜单里选"添加到播放列表…"。</p></div>');
        }
      });
      const playBtns = (ctx, list) => '<div class="mu-pbtns"><button class="mu-pbtn" data-ctx="' + esc(ctx) + '" data-list="' + list.join(',') + '" data-play="0">' + NS.sf('play-fill', { size: 17 }) + '播放</button><button class="mu-pbtn" data-ctx="' + esc(ctx) + '" data-list="' + list.join(',') + '" data-play="1">' + NS.sf('shuffle', { size: 18, weight: 2.2 }) + '随机播放</button></div>';
      c.search = q => {
        const v = tabs.view('search'); if (!v) return;
        const res = U.q('.mu-sres', v), br = U.q('.mu-sbrowse', v);
        if (!res) return;
        res.innerHTML = q ? M.searchResults(q) : '';
        br.style.display = q ? 'none' : '';
      };
      c.newPlaylist = tracks => api.alert({
        title: '新建播放列表', input: { placeholder: '播放列表标题' },
        buttons: [{ text: '取消', style: 'cancel' }, { text: '创建', onTap: v => {
          v = (v || '').trim() || '新建播放列表';
          const list = api.store.get('playlists', []);
          if (list.indexOf(v) < 0) { list.unshift(v); api.store.set('playlists', list); }
          if (Array.isArray(tracks) && tracks.length) { c.addToPlaylist(v, tracks); const top0 = c.nav().top; if (top0 && top0.refresh) top0.refresh(); return; }
          const top = c.nav().top; if (top && top.refresh) top.refresh();
          api.toast('已创建"' + v + '"', { icon: 'checkmark' });
        } }]
      });
      c.collMenu = (anchor, title, list, key) => { list = list || []; api.sheet({ menu: true, anchor, items: [
        key ? { text: '添加到资料库', icon: 'plus', onTap: () => c.addToLib(key) } : null,
        { text: '添加到播放列表…', icon: 'music-note-list', onTap: () => c.pickPlaylist(list) },
        { text: '下载', icon: 'mu-download', onTap: () => c.download(list, title) },
        { text: '接下来播放', icon: 'list-bullet', sep: true, onTap: () => { list.slice().reverse().forEach(i => music.playNext(i)); api.toast('"' + title + '"将接下来播放'); } },
        { text: '最后播放', icon: 'line-3-horizontal', onTap: () => { list.forEach(i => music.playLast(i)); api.toast('"' + title + '"将最后播放'); } },
        { text: '共享…', icon: 'share', sep: true, onTap: () => c.share(key && key.indexOf('mix:') === 0 ? 'playlist' : 'album', title) }].filter(Boolean) }); };
      host.trackMenu = (i, anchor, fromNP) => {
        const tr = NS.TRACKS[i];
        const favs = api.store.get('favs', {});
        const go = fn => { if (fromNP && np.isOpen) { np.close(); setTimeout(fn, 380); } else fn(); };
        api.sheet({ menu: true, anchor, items: [
          { text: c.downloads().indexOf(i) >= 0 ? '已下载' : '下载', icon: 'mu-download', disabled: c.downloads().indexOf(i) >= 0, onTap: () => c.download([i], tr.t) },
          { text: '添加到播放列表…', icon: 'music-note-list', onTap: () => c.pickPlaylist([i]) },
          { text: '接下来播放', icon: 'list-bullet', sep: true, onTap: () => { music.playNext(i); api.toast('"' + tr.t + '"将接下来播放'); } },
          { text: '最后播放', icon: 'line-3-horizontal', onTap: () => { music.playLast(i); api.toast('"' + tr.t + '"将最后播放'); } },
          { text: '共享歌曲…', icon: 'share', sep: true, onTap: () => c.share('song', tr.t) },
          { text: '前往专辑', icon: 'mu-albums', onTap: () => go(() => c.nav().push(M.albumSpec(c, M.albumOf(i)))) },
          { text: '前往艺人', icon: 'mu-mic', onTap: () => go(() => c.nav().push(M.artistSpec(c, tr.a))) },
          { text: favs[tr.t] ? '取消喜爱' : '喜爱', icon: 'star', sep: true, onTap: () => { if (favs[tr.t]) delete favs[tr.t]; else favs[tr.t] = Date.now(); api.store.set('favs', favs); np.refreshFav(); } },
          { text: '建议减少类似内容', icon: 'hand-raised-fill', onTap: () => { const l = api.store.get('less', []); if (l.indexOf(i) < 0) api.store.set('less', l.concat([i])); api.toast('好的，今后会减少推荐类似内容'); } }] });
      };

      /* ---------- 标签栏 ---------- */
      const navTab = spec => el => api.ui.nav(el, spec(c));
      const tabs = api.ui.tabs(main, [
        { id: 'home', title: '主页', icon: 'house-fill', render: navTab(M.homeSpec) },
        { id: 'new', title: '新发现', icon: 'square-grid-2x2-fill', render: navTab(M.browseSpec) },
        { id: 'radio', title: '广播', icon: 'radio-waves', render: navTab(M.radioSpec) },
        { id: 'library', title: '资料库', icon: 'mu-library', render: navTab(M.librarySpec) },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: navTab(M.searchSpec) }
      ], { selected: 'home', persist: true, onChange: () => requestAnimationFrame(markPlaying) });

      /* ---------- 迷你播放条 ---------- */
      const mini = U.h('<div class="mu-mini"><div class="mu-mini-bg"></div><div class="mu-mini-in"><img class="mu-mini-art" alt="" draggable="false"><div class="mu-mini-t"></div>' +
        '<button class="mu-mini-b" data-m="play"></button><button class="mu-mini-b" data-m="next">' + NS.sf('forward-fill', { size: 26 }) + '</button></div></div>');
      tabs.el.appendChild(mini);
      const miniArt = U.q('.mu-mini-art', mini);
      host.miniArt = () => miniArt;
      host.hideMini = b => { miniArt.style.visibility = b ? 'hidden' : ''; };
      function paintMini() {
        const tr = music.track; if (!tr) return;
        miniArt.src = M.art(music.cur, 120);
        U.q('.mu-mini-t', mini).textContent = tr.t;
        U.q('[data-m=play]', mini).innerHTML = NS.sf(music.playing ? 'pause-fill' : 'play-fill', { size: 26 });
        mini.classList.toggle('is-paused', !music.playing);
      }
      U.on(mini, 'click', '.mu-mini-b', (e, b) => { e.stopPropagation(); if (b.getAttribute('data-m') === 'play') music.toggle(); else music.next(); NS.haptic(5); });
      mini.addEventListener('click', () => np.open());
      api.pan(mini, { axis: 'x', end(p) { if (p.dx < -40) music.next(); else if (p.dx > 40) music.prev(); } });
      api.pan(mini, { axis: 'y', dir: 'up', end(p) { if (p.dy < -20) np.open(); } });

      /* ---------- 全屏播放器 ---------- */
      host.progress = p => {
        main.style.transform = p > 0.002 ? 'translateY(' + (p * 8) + 'px) scale(' + (1 - 0.07 * p) + ')' : '';
        main.style.borderRadius = p > 0.002 ? (14 * p) + 'px' : '';
        dim.style.opacity = String(p * 0.45);
        dim.style.display = p > 0.002 ? 'block' : 'none';
        const want = p > 0.45 ? 'light' : null;
        if (want !== host._sb) { host._sb = want; api.setStatusBar(want); }
      };
      const np = M.nowPlaying(api, root, host);
      if (NS.safariParts && NS.safariParts.wrapSheets) NS.safariParts.wrapSheets(api, () => api.setStatusBar(host._sb || null));

      /* ---------- 点击分发 ---------- */
      const albumById = id => M.albums().find(a => a.id === id);
      U.on(root, 'click', '[data-more], .mu-av, [data-station-play], [data-play], .mu-song, .mu-trk, [data-upl], [data-album], [data-mix], [data-artist], [data-station], [data-lib], [data-newpl], .mu-sec-h.is-more, .mu-cat, .mu-mood', (e, n) => {
        if (n.closest('.mu-np')) return;
        const nav = c.nav();
        if (n.hasAttribute('data-more')) { e.stopPropagation(); host.trackMenu(+n.getAttribute('data-more'), n); return; }
        if (n.classList.contains('mu-av')) return accountSheet();
        if (n.hasAttribute('data-station-play')) { e.stopPropagation(); return M.playStation(c, n.getAttribute('data-station-play')); }
        if (n.hasAttribute('data-play')) { const list = (n.getAttribute('data-list') || '').split(',').filter(Boolean).map(Number); return c.playList(list, n.getAttribute('data-ctx'), n.getAttribute('data-play') === '1'); }
        if (n.classList.contains('mu-song') || n.classList.contains('mu-trk')) return c.play(+n.getAttribute('data-i'), n.getAttribute('data-ctx'), U.qa('.mu-song, .mu-trk', n.parentElement).map(x => +x.getAttribute('data-i')));
        if (n.hasAttribute('data-upl')) return nav.push(c.userPlaylistSpec(n.getAttribute('data-upl')));
        if (n.hasAttribute('data-album')) { const al = albumById(n.getAttribute('data-album')); if (al) nav.push(M.albumSpec(c, al)); return; }
        if (n.hasAttribute('data-mix')) { const m = M.mix(n.getAttribute('data-mix')); if (m) nav.push(M.mixSpec(c, m)); return; }
        if (n.hasAttribute('data-artist')) return nav.push(M.artistSpec(c, n.getAttribute('data-artist')));
        if (n.hasAttribute('data-station')) return M.playStation(c, n.getAttribute('data-station'));
        if (n.hasAttribute('data-lib')) return nav.push(M.libSub(c, n.getAttribute('data-lib')));
        if (n.hasAttribute('data-newpl')) return c.newPlaylist();
        if (n.classList.contains('mu-cat') || n.classList.contains('mu-mood')) { const t = n.textContent.trim(); return nav.push(seeAll(t, M.hs(M.MIXES.slice(0, 6).map(m => M.mixTile(m))) + M.songGrid([3, 7, 11, 15, 19, 1, 5, 9], t))); }
        if (n.classList.contains('mu-sec-h')) {
          const row = n.nextElementSibling;
          const t = U.q('b', n).textContent;
          if (row && row.classList.contains('mu-sg')) nav.push(seeAll(t, '<div class="mu-songs">' + U.qa('.mu-song', row).map(s => s.outerHTML).join('') + '</div>'));
          else if (row) nav.push(seeAll(t, '<div class="mu-grid">' + U.qa('.mu-tile', row).map(s => s.outerHTML).join('') + '</div>'));
        }
      });
      function seeAll(title, html) { return { title, large: true, cls: 'mu-pg', render(el) { el.innerHTML = html; } }; }
      function accountSheet() {
        const s = api.sys.settings;
        api.ui.sheet({
          title: '账户', cls: 'grouped', right: [{ text: '完成', bold: true }],
          render(el) {
            el.innerHTML = '<div class="mu-acct">' + NS.avatarHTML(s.userName, 72, { color: '#a1a1aa' }) + '<b>' + esc(s.userName) + '</b><span>' + esc(s.appleId) + '</span></div>';
            api.ui.list(el, [
              { rows: [{ title: '查看个人资料', chevron: true, onTap: profileSheet }, { title: '通知', chevron: true, onTap: notifSheet }, { title: '共享歌单', chevron: true, onTap: sharedSheet }] },
              { rows: [{ title: '音乐设置', chevron: true, onTap: () => api.open('settings') }, { title: '管理订阅', chevron: true, onTap: subSheet }, { title: '兑换礼品卡或代码', tint: true, onTap: redeem }] },
              { footer: '界面复刻学习作品，与原厂无关。' }
            ]);
          }
        });
      }

      /* 账户里的各页：个人资料、通知、共享歌单、订阅、兑换 */
      function profileSheet() {
        const st = api.sys.settings, mine = api.store.get('playlists', []), shared = api.store.get('plShared', {});
        api.ui.sheet({ title: '个人资料', right: [{ text: '完成', bold: true }], render(el, sh) {
          const pub = mine.filter(n => shared[n] !== false);
          el.innerHTML = '<div class="mu-acct">' + NS.avatarHTML(st.userName, 96, { color: '#a1a1aa' }) + '<b>' + esc(st.userName) + '</b><span>@xiaoman · 关注 12 · 粉丝 8</span></div>' +
            M.secHead('播放列表') + (pub.length ? '<div class="mu-plist">' + pub.map(n => '<div class="mu-pl-row mu-prof-pl" data-n="' + esc(n) + '"><span class="mu-pl-art">' + M.mixCover({ title: n, c: ['#64748b', '#0f172a'], shape: 2 }) + '</span><span class="mu-pl-t"><b>' + esc(n) + '</b><span>' + c.plTracks(n).length + ' 首歌曲</span></span></div>').join('') + '</div>'
              : '<div class="mu-empty"><b>还没有共享的播放列表</b><p>在"资料库 › 播放列表"里新建，并在"共享歌单"里打开。</p></div>');
          U.on(el, 'click', '.mu-prof-pl', (e, r) => { sh.close(); tabs.select('library'); setTimeout(() => c.nav().push(c.userPlaylistSpec(r.getAttribute('data-n'))), 380); });
        } });
      }
      function notifSheet() {
        const n = api.store.get('notif', { newMusic: true, artist: true, friends: false });
        api.ui.sheet({ title: '通知', right: [{ text: '完成', bold: true }], cls: 'grouped', render(el) {
          const t = (k, title) => ({ title, toggle: { on: !!n[k], onChange: v => { n[k] = v; api.store.set('notif', n); } } });
          api.ui.list(el, [{ rows: [t('newMusic', '新音乐'), t('artist', '艺人动态'), t('friends', '好友动态')], footer: '关注的艺人发布新音乐、好友共享歌单时通知你。' }]);
        } });
      }
      function sharedSheet() {
        const mine = api.store.get('playlists', []), shared = api.store.get('plShared', {});
        api.ui.sheet({ title: '共享歌单', right: [{ text: '完成', bold: true }], cls: 'grouped', render(el) {
          if (!mine.length) { el.innerHTML = api.ui.empty ? api.ui.empty('music-note-list', '没有播放列表', '在"资料库 › 播放列表"里新建播放列表后，可以在这里选择是否显示在个人资料中。') : ''; return; }
          api.ui.list(el, [{ header: '在个人资料中显示', rows: mine.map(nm => ({ title: nm, toggle: { on: shared[nm] !== false, onChange: v => { shared[nm] = v; api.store.set('plShared', shared); } } })) }]);
        } });
      }
      function subSheet() {
        api.ui.sheet({ title: '订阅', right: [{ text: '完成', bold: true }], cls: 'grouped', render(el, sh) {
          const paint = () => {
            const sub = api.store.get('sub', 'on');
            el.innerHTML = '';
            api.ui.list(el, [
              { header: '当前订阅', rows: [{ title: '音乐 · 个人方案', subtitle: sub === 'on' ? '¥11/月 · 将于 2026年12月20日续订' : '将于 2026年12月20日到期，不再续订' }] },
              { rows: [sub === 'on' ? { title: '取消订阅', danger: true, onTap: () => api.alert({ title: '确认取消', message: '取消后，你仍可使用到 2026年12月20日。', buttons: [{ text: '不取消', style: 'cancel' }, { text: '确认', style: 'destructive', onTap: () => { api.store.set('sub', 'off'); paint(); } }] }) }
                : { title: '恢复订阅', tint: true, onTap: () => { api.store.set('sub', 'on'); paint(); api.toast('已恢复订阅', { icon: 'checkmark' }); } }] }
            ]);
          };
          paint();
        } });
      }
      function redeem() {
        api.alert({ title: '兑换礼品卡或代码', message: '输入 16 位代码', input: { placeholder: '代码' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '兑换', onTap: v => {
          const code = (v || '').replace(/[\s-]/g, '').toUpperCase();
          if (!/^[A-Z0-9]{16}$/.test(code)) api.alert({ title: '无法兑换', message: '代码格式不正确，请输入 16 位字母或数字。' });
          else api.alert({ title: '无法兑换', message: '此代码无效或已被兑换。' });
        } }] });
      }

      /* ---------- 正在播放标记 ---------- */
      let markQueued = false;
      function markPlaying() {
        markQueued = false;
        root.classList.toggle('mu-playing', !!music.playing);
        U.qa('.mu-song, .mu-trk', main).forEach(n => n.classList.toggle('is-cur', +n.getAttribute('data-i') === music.cur));
      }
      const mo = new MutationObserver(() => { if (!markQueued) { markQueued = true; requestAnimationFrame(markPlaying); } });
      mo.observe(main, { childList: true, subtree: true });
      api.on('music', () => { paintMini(); markPlaying(); });
      api.listen(window, 'keydown', e => {
        if (!api.isActive() || (e.target.closest && e.target.closest('input,textarea'))) return;
        if (e.key === ' ') { music.toggle(); e.preventDefault(); }
        else if (e.key === 'Escape' && np.isOpen) np.close();
      });
      paintMini();
      markPlaying();
      return {
        onShow(params) {
          if (!params) return;
          if (params.tab) tabs.select(params.tab);
          if (params.np) setTimeout(() => np.open(), 60);
          if (params.mode) setTimeout(() => np.setMode(params.mode), 80);
          if (params.q) { tabs.select('search'); const p = tabs.nav('search').top; if (p.searchBar) { p.searchBar.input.value = params.q; c.search(params.q); } }
        },
        onAction(a) {
          if (a === 'search') { tabs.select('search'); const p = tabs.nav('search').top; if (p.searchBar) setTimeout(() => p.searchBar.input.focus(), 300); }
          else if (a === 'playfav') c.playList(M.mix('fav').tracks, '最爱合辑');
          else if (a === 'shuffle') c.playList(NS.TRACKS.map((t, i) => i), '资料库', true);
        },
        onTerminate() { mo.disconnect(); }
      };
    }
  });
})();
