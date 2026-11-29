/* ===========================================================
   macOS 应用 · 地图（Canvas 自绘的风格化虚构城市：水系、绿地、街区建筑、道路分级、地名；
   拖动平移、滚轮/按钮缩放；侧边栏搜索、地点卡片、路线面板（假路线 + 时间）；浅色/深色/卫星三种样式）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp } = OSSim.u;
  const G = 300;                              // 街区网格
  const XR = [-3600, 3600], YR = [-2700, 2700];
  const MAJOR_X = { '-2700': '西环路', '-900': '解放路', 900: '中山路', 2700: '东环路' }, MAJOR_Y = { '-1800': '北京路', 0: '人民大道', 1800: '南京路' };
  const POIS = [
    ['plaza', '中央广场', '地标', 0, 0, '#ff9500', 'star', '人民大道 1 号', '全天开放', 4.8],
    ['tower', '星河大厦', '写字楼', 620, -380, '#5856d6', 'building-columns', '中山路 188 号', '08:00–22:00', 4.5],
    ['lib', '市图书馆', '图书馆', -760, -620, '#a2845e', 'doc', '解放路 66 号', '09:00–21:00', 4.9],
    ['station', '火车站', '火车站', 1500, -1650, '#007aff', 'map', '北京路 500 号', '05:30–24:00', 4.2],
    ['tech', '科技园', '园区', 2350, 950, '#30b0c7', 'cpu', '东环路 88 号', '全天开放', 4.4],
    ['river', '滨江公园', '公园', -1500, 650, '#34c759', 'sun-max', '滨江路 9 号', '06:00–22:00', 4.7],
    ['art', '美术馆', '博物馆', -320, 920, '#ff2d55', 'photo', '南京路 20 号', '10:00–18:00（周一闭馆）', 4.8],
    ['gym', '体育中心', '体育场馆', 1900, 1900, '#ff3b30', 'star', '南京路 900 号', '08:00–21:00', 4.3],
    ['island', '湖心岛', '景点', 2150, -1050, '#34c759', 'sun-max', '湖滨路', '全天开放', 4.6],
    ['oldst', '老街', '购物', -1350, -1150, '#ff9500', 'star', '解放路北段', '10:00–22:00', 4.5],
    ['hosp', '人民医院', '医院', 300, 1500, '#ff3b30', 'plus', '中山路南 12 号', '全天开放', 4.1],
    ['cafe', '转角咖啡', '咖啡店', 180, -260, '#a2845e', 'drop', '人民大道 18 号', '07:30–20:00', 4.7],
    ['uni', '滨江大学', '大学', -2400, -1600, '#5856d6', 'book', '西环路 1 号', '全天开放', 4.8]
  ];
  const DISTRICTS = [['老城区', -1300, -1000], ['新区', 1700, 600], ['江北', -2200, 1700], ['大学城', -2500, -1900], ['湖滨', 2300, -1400]];
  const HOME = { x: -560, y: 280 };
  const STY = {
    light: { land: '#f4f2ed', water: '#9fd0f3', park: '#c6e6b0', bld: '#e6e1d8', bldLine: '#d9d3c8', road: '#ffffff', roadC: '#dcd8cf', major: '#fde08f', majorC: '#e2bf63', text: '#4a4a4a', halo: '#ffffffd0', district: '#8a8a8a' },
    dark: { land: '#26282c', water: '#1d3550', park: '#22382a', bld: '#33363b', bldLine: '#3c3f45', road: '#43474e', roadC: '#2c2f34', major: '#6f6043', majorC: '#4a4131', text: '#d7d7d7', halo: '#000000b0', district: '#9a9a9a' },
    sat: { land: '#4c5a3c', water: '#183449', park: '#2f4a27', bld: '#8e877b', bldLine: '#6e685f', road: '#ffffff55', roadC: '#00000000', major: '#ffffff88', majorC: '#00000000', text: '#ffffff', halo: '#000000a0', district: '#ffffffcc' }
  };
  function rng(seed) { const r = OSSim.u.rng(seed); return r; }
  /* 河流：一条从西北到东南的曲线（中心线 + 宽度） */
  const RIVER = []; for (let i = 0; i <= 40; i++) { const t = i / 40; RIVER.push([-3800 + t * 7600, -300 + Math.sin(t * Math.PI * 1.6) * 700 + t * 900]); }
  const LAKE = { x: 2300, y: -1150, rx: 650, ry: 420 };
  const PARKS = [[-1950, 380, 900, 520], [-500, 700, 420, 300], [1600, 1550, 650, 650], [-2900, -2100, 700, 500], [600, -2400, 500, 380]];
  function inWater(x, y) {
    if (((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2 < 1) return true;
    for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i], b = RIVER[i + 1]; if (x >= a[0] && x <= b[0]) { const yy = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); return Math.abs(y - yy) < 110; } }
    return false;
  }
  const inPark = (x, y) => PARKS.some(p => x > p[0] && x < p[0] + p[2] && y > p[1] && y < p[1] + p[3]);

  NS.defineApp({
    id: 'maps', name: '地图', icon: 'maps', bundle: '地图.app', procName: 'Maps', keywords: 'maps 地图 导航 路线',
    titlebar: 'toolbar', sidebar: 280, w: 1080, h: 680, minW: 680, minH: 420, single: true, cls: 'mp-win',
    about: { version: '3.0', build: '3110.15.3.5.30' },
    menus(api, S) {
      const Mp = api.mp, has = !!(Mp && api.win);
      return [{ title: '文件', items: [{ label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }, { label: '共享', disabled: true }, { label: '打印…', key: '⌘P', disabled: true }] }, S.stdEditMenu(),
        { title: '显示', items: [['auto', '探索'], ['light', '浅色地图'], ['dark', '深色地图'], ['sat', '卫星']].map(([v, n]) => ({ label: n, checked: has && Mp.style === v, disabled: !has, action: () => Mp.setStyle(v) })).concat(['-', { label: '放大', key: '⌘+', disabled: !has, action: () => Mp.zoomBy(1.4) }, { label: '缩小', key: '⌘-', disabled: !has, action: () => Mp.zoomBy(1 / 1.4) }, { label: '前往当前位置', key: '⌘L', disabled: !has, action: () => Mp.locate() }]) }];
    },
    render(body, api) {
      const S = api.shell;
      const Mp = api.mp = { cx: -150, cy: 120, z: .5, style: api.store.get('style', 'auto'), place: null, route: null, mode: 'car' };
      api.toolbar.innerHTML = '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="loc" title="当前位置">' + NS.sym('location') + '</button><button class="mx-tbtn" data-a="3d" title="3D">3D</button>' +
        '<button class="mx-tbtn" data-a="style" title="地图模式">' + NS.sym('map') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button><button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button>';
      body.innerHTML = '<div class="mx-sidebar mp-sb"><div class="mx-search mx-small mp-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索地图"></div><div class="mp-panel"></div></div>' +
        '<div class="mx-main mp-main"><canvas class="mp-cv"></canvas><div class="mp-marks"></div><div class="mp-ctl"><div class="mp-compass" title="北">' + '<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="18" fill="var(--mp-ctl)"/><path d="M20 7 24 20h-8Z" fill="#ff3b30"/><path d="M20 33 16 20h8Z" fill="currentColor" opacity=".5"/><text x="20" y="6" font-size="0">N</text></svg></div>' +
        '<div class="mp-zoom"><button data-z="1">' + NS.symSvg('plus', 14) + '</button><button data-z="-1">' + NS.symSvg('minus', 14) + '</button></div></div><div class="mp-scale"><i></i><span></span></div></div>';
      const cv = body.querySelector('.mp-cv'), marks = body.querySelector('.mp-marks'), main = body.querySelector('.mp-main'), panel = body.querySelector('.mp-panel'), search = body.querySelector('.mp-search input');
      const ctx2 = cv.getContext('2d');
      const styleName = () => Mp.style === 'auto' ? (S.isDark() ? 'dark' : 'light') : Mp.style;
      let W = 0, H = 0, dpr = 1, raf = 0;
      const toS = (x, y) => [(x - Mp.cx) * Mp.z + W / 2, (y - Mp.cy) * Mp.z + H / 2];
      const toW = (sx, sy) => [(sx - W / 2) / Mp.z + Mp.cx, (sy - H / 2) / Mp.z + Mp.cy];
      function resize() {
        const r = main.getBoundingClientRect(), sc = S.ctx.screen.scale || 1;
        W = Math.max(10, main.clientWidth); H = Math.max(10, main.clientHeight); dpr = (window.devicePixelRatio || 1) * sc;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        draw();
      }
      const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
      function paint() {
        const st = STY[styleName()], c = ctx2;
        main.dataset.style = styleName();
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.fillStyle = st.land; c.fillRect(0, 0, W, H);
        const [x0, y0] = toW(0, 0), [x1, y1] = toW(W, H);
        if (styleName() === 'sat') { // 卫星：地块噪点
          const R = rng(7), step = 120;
          for (let gx = Math.floor(x0 / step) * step; gx < x1; gx += step) for (let gy = Math.floor(y0 / step) * step; gy < y1; gy += step) {
            const v = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
            c.fillStyle = ['#56653f', '#465536', '#5d6a48', '#4f5d3a', '#6a6b4c'][Math.floor(v * 5)];
            const [sx, sy] = toS(gx, gy); c.fillRect(sx, sy, step * Mp.z + 1, step * Mp.z + 1);
          }
        }
        // 绿地
        c.fillStyle = st.park;
        PARKS.forEach(p => { const [sx, sy] = toS(p[0], p[1]); rr(c, sx, sy, p[2] * Mp.z, p[3] * Mp.z, 18 * Mp.z); c.fill(); });
        // 建筑（放大后才画）
        if (Mp.z > .38) {
          c.fillStyle = st.bld; c.strokeStyle = st.bldLine; c.lineWidth = .6;
          for (let bx = Math.floor(x0 / G) * G; bx < x1; bx += G) for (let by = Math.floor(y0 / G) * G; by < y1; by += G) {
            if (bx < XR[0] || bx >= XR[1] || by < YR[0] || by >= YR[1]) continue;
            const R = rng((bx + 5000) * 7919 + (by + 5000) * 131);
            const n = 2 + Math.floor(R() * 4);
            for (let k = 0; k < n; k++) {
              const w = 50 + R() * 110, hh = 40 + R() * 100, px = bx + 28 + R() * (G - 56 - w), py = by + 28 + R() * (G - 56 - hh);
              if (inWater(px + w / 2, py + hh / 2) || inPark(px + w / 2, py + hh / 2)) continue;
              const [sx, sy] = toS(px, py); c.beginPath(); c.rect(sx, sy, w * Mp.z, hh * Mp.z); c.fill(); if (Mp.z > .8) c.stroke();
            }
          }
        }
        // 水系
        c.fillStyle = st.water; c.strokeStyle = st.water; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); RIVER.forEach((p, i) => { const [sx, sy] = toS(p[0], p[1]); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); c.lineWidth = 230 * Mp.z; c.stroke();
        const [lx, ly] = toS(LAKE.x, LAKE.y); c.beginPath(); c.ellipse(lx, ly, LAKE.rx * Mp.z, LAKE.ry * Mp.z, -.2, 0, Math.PI * 2); c.fill();
        // 湖心岛
        c.fillStyle = st.park; c.beginPath(); c.ellipse(lx - 40 * Mp.z, ly + 20 * Mp.z, 150 * Mp.z, 90 * Mp.z, .3, 0, Math.PI * 2); c.fill();
        // 道路：次干道 → 主干道 → 环路
        const lines = (major) => {
          const out = [];
          for (let x = XR[0]; x <= XR[1]; x += G) if (!!MAJOR_X[x] === major) out.push([[x, YR[0]], [x, YR[1]]]);
          for (let y = YR[0]; y <= YR[1]; y += G) if ((MAJOR_Y[y] != null) === major) out.push([[XR[0], y], [XR[1], y]]);
          return out;
        };
        const stroke = (segs, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); segs.forEach(s => { s.forEach((p, i) => { const [sx, sy] = toS(p[0], p[1]); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); }); c.stroke(); };
        const minor = lines(false), maj = lines(true), diag = [[[-3300, -2500], [3300, 2500]]];
        const ring = [[]]; for (let a = 0; a <= 64; a++) ring[0].push([Math.cos(a / 64 * Math.PI * 2) * 2050, Math.sin(a / 64 * Math.PI * 2) * 1650]);
        if (Mp.z > .12) { stroke(minor, Math.max(1.2, 22 * Mp.z) + 1.5, st.roadC); stroke(minor, Math.max(1, 22 * Mp.z), st.road); }
        stroke(maj.concat(diag, ring), Math.max(2.2, 40 * Mp.z) + 2, st.majorC); stroke(maj.concat(diag, ring), Math.max(2, 40 * Mp.z), st.major);
        // 路线
        if (Mp.route) {
          stroke([Mp.route], Math.max(5, 34 * Mp.z) + 4, '#ffffff'); stroke([Mp.route], Math.max(5, 34 * Mp.z), Mp.mode === 'walk' ? '#34c759' : '#0a84ff');
        }
        // 地名
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const label = (txt, x, y, size, col, weight) => { const [sx, sy] = toS(x, y); if (sx < -80 || sx > W + 80 || sy < -20 || sy > H + 20) return; c.font = (weight || 500) + ' ' + size + 'px -apple-system, "OSSim Inter", "PingFang SC", "Microsoft YaHei", sans-serif'; c.lineWidth = 3; c.strokeStyle = st.halo; c.strokeText(txt, sx, sy); c.fillStyle = col; c.fillText(txt, sx, sy); };
        if (Mp.z < .5) DISTRICTS.forEach(d => label(d[0], d[1], d[2], 15, st.district, 600));
        if (Mp.z > .2) {
          Object.keys(MAJOR_X).forEach(k => { for (let y = -2250; y <= 2250; y += 1500) label(MAJOR_X[k], +k, y, 11, st.text); });
          Object.keys(MAJOR_Y).forEach(k => { for (let x = -3150; x <= 3150; x += 1500) label(MAJOR_Y[k], x, +k, 11, st.text); });
          label('滨 江', -2600, RIVER[6][1] + 30, 13, styleName() === 'light' ? '#3a7bbf' : '#8cc4ff', 600);
          label('星 湖', LAKE.x + 260, LAKE.y - 150, 13, styleName() === 'light' ? '#3a7bbf' : '#8cc4ff', 600);
        }
        if (Mp.z > .55) { const R = rng(3); for (let x = XR[0] + G; x < XR[1]; x += G * 2) for (let y = YR[0] + G / 2; y < YR[1]; y += G * 3) if (!MAJOR_X[x] && R() > .4) label(['青年路', '文化街', '和平路', '光明巷', '新华路', '长乐路', '永安街'][Math.floor(R() * 7)], x, y + 150, 10, st.text, 400); }
        placeMarks();
        const sc = body.querySelector('.mp-scale');
        const m100 = 100 / Mp.z; const nice = [50, 100, 200, 500, 1000, 2000, 5000].find(v => v >= m100) || 5000;
        sc.querySelector('i').style.width = (nice * Mp.z) + 'px'; sc.querySelector('span').textContent = nice >= 1000 ? (nice / 1000) + ' 公里' : nice + ' 米';
      }
      function rr(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
      function placeMarks() {
        let html = '';
        POIS.forEach(p => {
          const [sx, sy] = toS(p[3], p[4]); if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) return;
          const big = Mp.place === p[0];
          html += '<div class="mp-poi' + (big ? ' mx-sel' : '') + (Mp.z < .22 && !big ? ' mp-small' : '') + '" data-p="' + p[0] + '" style="left:' + sx + 'px;top:' + sy + 'px;--c:' + p[5] + '"><i>' + S.A.glyph(p[6], { size: big ? 16 : 11 }) + '</i><span>' + esc(p[1]) + '</span></div>';
        });
        const [hx, hy] = toS(HOME.x, HOME.y);
        html += '<div class="mp-me" style="left:' + hx + 'px;top:' + hy + 'px"><i></i></div>';
        if (Mp.route) { const d = Mp.route[Mp.route.length - 1]; const [dx, dy] = toS(d[0], d[1]); html += '<div class="mp-pin" style="left:' + dx + 'px;top:' + dy + 'px"></div>'; }
        marks.innerHTML = html;
      }
      Mp.setStyle = v => { Mp.style = v; api.store.set('style', v); draw(); api.refreshMenus(); };
      Mp.zoomAt = (f, sx, sy) => { const [wx, wy] = toW(sx, sy); Mp.z = clamp(Mp.z * f, .06, 2.4); Mp.cx = wx - (sx - W / 2) / Mp.z; Mp.cy = wy - (sy - H / 2) / Mp.z; draw(); };
      Mp.zoomBy = f => Mp.zoomAt(f, W / 2, H / 2);
      function flyTo(x, y, z) {
        const a = { x: Mp.cx, y: Mp.cy, z: Mp.z }, t0 = performance.now();
        const step = now => { const t = clamp((now - t0) / 450, 0, 1), e = 1 - Math.pow(1 - t, 3); Mp.cx = a.x + (x - a.x) * e; Mp.cy = a.y + (y - a.y) * e; Mp.z = a.z + ((z || a.z) - a.z) * e; paint(); if (t < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }
      Mp.locate = () => flyTo(HOME.x, HOME.y, .9);

      /* 侧边栏 */
      const poi = id => POIS.find(p => p[0] === id);
      const dist = p => (Math.abs(p[3] - HOME.x) + Math.abs(p[4] - HOME.y)) / 1000;
      function home() {
        Mp.place = null; Mp.route = null;
        panel.innerHTML = '<div class="mp-sec">个人收藏</div><div class="mp-favs"><div data-home="1"><i style="background:#007aff">' + S.A.glyph('house', { size: 18 }) + '</i><b>家</b><span>' + dist(['', '', '', 0, 0]).toFixed(1) + ' 公里</span></div><div data-p="tower"><i style="background:#5856d6">' + S.A.glyph('building-columns', { size: 18 }) + '</i><b>公司</b><span>' + dist(poi('tower')).toFixed(1) + ' 公里</span></div><div data-p="cafe"><i style="background:#a2845e">' + S.A.glyph('drop', { size: 18 }) + '</i><b>咖啡</b><span>' + dist(poi('cafe')).toFixed(1) + ' 公里</span></div></div>' +
          '<div class="mp-sec">最近</div>' + ['art', 'station', 'river', 'lib'].map(id => row(poi(id))).join('') +
          '<div class="mp-sec">指南</div><div class="mp-guide"><b>周末好去处</b><span>滨江公园、美术馆、老街等 6 个地点</span></div>';
        draw();
      }
      const row = p => '<div class="mp-row" data-p="' + p[0] + '"><i style="background:' + p[5] + '">' + S.A.glyph(p[6], { size: 14 }) + '</i><div><b>' + esc(p[1]) + '</b><span>' + esc(p[2]) + ' · ' + dist(p).toFixed(1) + ' 公里</span></div></div>';
      function card(id) {
        const p = poi(id); if (!p) return;
        Mp.place = id; Mp.route = null;
        panel.innerHTML = '<div class="mp-back" data-back="1">' + NS.symSvg('nav-back', 11) + ' 返回</div><div class="mp-card"><h2>' + esc(p[1]) + '</h2><div class="mp-sub">' + esc(p[2]) + ' · ' + dist(p).toFixed(1) + ' 公里</div>' +
          '<div class="mp-btns"><button class="mp-go" data-route="' + id + '">' + S.A.glyph('location', { size: 14 }) + '<span>路线</span><em>' + Math.max(3, Math.round(dist(p) / 30 * 60 + 2)) + ' 分钟</em></button><button data-x="call">' + S.A.glyph('phone', { size: 14 }) + '<span>呼叫</span></button><button data-x="web">' + S.A.glyph('globe', { size: 14 }) + '<span>网站</span></button><button data-x="more">' + S.A.glyph('ellipsis', { size: 14 }) + '<span>更多</span></button></div>' +
          '<div class="mp-photo" style="background:linear-gradient(135deg,' + p[5] + ',#0002)">' + S.A.glyph(p[6], { size: 40 }) + '</div>' +
          '<div class="mp-info"><div><span>评分</span><b>★ ' + p[9] + '</b></div><div><span>营业时间</span><b>' + esc(p[8]) + '</b></div><div><span>地址</span><b>' + esc(p[7]) + '</b></div><div><span>电话</span><b>0512-6' + String(1000000 + p[3] * 7 + p[4] * 3).slice(-7).replace('-', '1') + '</b></div></div></div>';
        flyTo(p[3], p[4], Math.max(Mp.z, .75));
      }
      function route(id, mode) {
        const p = poi(id); if (!p) return;
        Mp.mode = mode || Mp.mode;
        const sx = Math.round(HOME.x / G) * G, dy = Math.round(p[4] / G) * G;
        Mp.route = [[HOME.x, HOME.y], [sx, HOME.y], [sx, dy], [p[3], dy], [p[3], p[4]]];
        const km = dist(p) + .3, spd = { car: 28, walk: 4.8, bus: 18, bike: 14 }[Mp.mode], extra = Mp.mode === 'bus' ? 6 : 0;
        const mins = k => Math.max(2, Math.round(k / spd * 60 + extra));
        panel.innerHTML = '<div class="mp-back" data-card="' + id + '">' + NS.symSvg('nav-back', 11) + ' ' + esc(p[1]) + '</div><div class="mp-rt"><div class="mp-rt-ft"><div><i class="mp-dot-b"></i>我的位置</div><div><i class="mp-dot-r"></i>' + esc(p[1]) + '</div></div>' +
          NS.ui.segHtml([['car', '驾车'], ['walk', '步行'], ['bus', '公交'], ['bike', '骑行']].map(([v, label]) => ({ v, label })), Mp.mode, 'class="mp-modes"') +
          [[km, '最快路线', '经由' + (Object.values(MAJOR_X)[1]) + '和人民大道'], [km * 1.18, '备选路线', '经由环城路']].map((r, i) => '<div class="mp-opt' + (i ? '' : ' mx-sel') + '"><div><b>' + mins(r[0]) + ' 分钟</b><span>' + r[0].toFixed(1) + ' 公里 · ' + r[2] + '</span>' + (i ? '' : '<em>' + r[1] + '</em>') + '</div><button class="mp-start">开始</button></div>').join('') +
          '<div class="mp-steps">' + ['从我的位置出发，向东行驶', '右转进入' + (Object.values(MAJOR_X)[1] || '解放路'), '左转进入人民大道', '到达' + p[1]].map((t, i) => '<div><i>' + (i + 1) + '</i>' + esc(t) + '</div>').join('') + '</div></div>';
        const b = Mp.route.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
        flyTo((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, clamp(Math.min((W - 80) / (b[2] - b[0] + 400), (H - 80) / (b[3] - b[1] + 400)), .1, 1.2));
      }
      function results(q) {
        const r = POIS.filter(p => (p[1] + p[2] + p[7]).indexOf(q) >= 0);
        panel.innerHTML = '<div class="mp-sec">' + (r.length ? '结果' : '没有结果') + '</div>' + r.map(row).join('');
      }
      panel.addEventListener('click', e => {
        const t = e.target;
        const m = t.closest('.mp-modes > button'); if (m) { route(Mp.place, m.dataset.v); return; }
        if (t.closest('[data-back]')) { home(); return; }
        const c2 = t.closest('[data-card]'); if (c2) { card(c2.dataset.card); return; }
        const r = t.closest('[data-route]'); if (r) { route(r.dataset.route); return; }
        if (t.closest('.mp-start')) { S.notify({ app: 'maps', title: '地图', body: '导航已开始（模拟）。' }); return; }
        const x = t.closest('[data-x]'); if (x) { S.notify({ app: 'maps', title: '地图', body: x.dataset.x === 'call' ? '复刻中无法拨打电话。' : '离线模式下无法打开网站。' }); return; }
        if (t.closest('[data-home]')) { Mp.locate(); return; }
        const p = t.closest('[data-p]'); if (p) card(p.dataset.p);
      });
      search.addEventListener('input', () => { const q = search.value.trim(); if (q) results(q); else home(); });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const f = panel.querySelector('[data-p]'); if (f) card(f.dataset.p); } if (e.key === 'Escape') { search.value = ''; home(); } });
      marks.addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) card(p.dataset.p); });

      /* 交互：拖动、滚轮、双击 */
      let drag = null;
      main.addEventListener('pointerdown', e => {
        if (e.target.closest('.mp-ctl, .mp-poi') || e.button !== 0) return;
        const sc = S.ctx.screen.scale || 1;
        drag = { x: e.clientX, y: e.clientY, cx: Mp.cx, cy: Mp.cy, sc };
        main.classList.add('mp-grab'); e.preventDefault();
        const mv = ev => { Mp.cx = drag.cx - (ev.clientX - drag.x) / drag.sc / Mp.z; Mp.cy = drag.cy - (ev.clientY - drag.y) / drag.sc / Mp.z; draw(); };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); main.classList.remove('mp-grab'); drag = null; };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      main.addEventListener('wheel', e => {
        e.preventDefault();
        const r = main.getBoundingClientRect(), sc = S.ctx.screen.scale || 1;
        if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) Mp.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025)), (e.clientX - r.left) / sc, (e.clientY - r.top) / sc);
        else { Mp.cx += e.deltaX / Mp.z; draw(); }
      }, { passive: false });
      main.addEventListener('dblclick', e => { if (e.target.closest('.mp-ctl')) return; const r = main.getBoundingClientRect(), sc = S.ctx.screen.scale || 1; Mp.zoomAt(e.altKey ? .5 : 2, (e.clientX - r.left) / sc, (e.clientY - r.top) / sc); });
      body.querySelector('.mp-zoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) Mp.zoomBy(+b.dataset.z > 0 ? 1.5 : 1 / 1.5); });
      body.querySelector('.mp-compass').addEventListener('click', () => flyTo(Mp.cx, Mp.cy, Mp.z));
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'loc') Mp.locate();
        else if (b.dataset.a === 'style') api.menu([['auto', '探索（跟随外观）'], ['light', '浅色地图'], ['dark', '深色地图'], ['sat', '卫星']].map(([v, n]) => ({ label: n, checked: Mp.style === v, action: () => Mp.setStyle(v) })), { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        else if (b.dataset.a === '3d') { b.classList.toggle('mx-on'); main.classList.toggle('mp-3d'); }
        else S.shareSheet && S.shareSheet(['/Users/user/Documents'], b);
      });
      api.on('resize', () => setTimeout(resize, 20));
      api.sub('theme', draw);
      home();
      setTimeout(resize, 30);
    }
  });
})();
