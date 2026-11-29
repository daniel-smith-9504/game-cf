/* ===========================================================
   iOS · 地图（一）：程序化生成虚构城市「云川市」
   世界坐标单位 = 米，原点在市中心，x 向东、y 向南
   主干道 = 14×14 扰动网格；次干道 = 每格三等分（格点 40×40，同时是导航路网）；
   支路 = 格点小区再细分；建筑按需生成。NS.mapsParts.world() 只生成一次（纯数据）
   本文件由多个独立 IIFE 块组成，靠 NS.mapsParts 互相引用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts = NS.mapsParts || {};

  const NA = 14, SP = 1300, SUB = 3, NL = (NA - 1) * SUB + 1, CN = NL - 1, HALF = (NA - 1) * SP / 2, RW = 125;
  MP.K = { NA, SP, SUB, NL, CN, HALF, RW };

  /* ---------- 水系：云川江（自西向东入海）、东湖、云川湾 ---------- */
  const riverY = x => -300 + 520 * Math.sin(x / 2600 + 0.5) + 190 * Math.sin(x / 1100 + 1.3);
  const coastX = y => 6300 + 420 * Math.sin(y / 1900 + 0.8) + 180 * Math.sin(y / 640 + 2.1);
  const LAKE = { x: -2700, y: -2700 };
  const lakeR = a => 900 + 160 * Math.sin(3 * a + 1) + 90 * Math.sin(5 * a + 2);
  const POND = { x: 0, y: 0, r: 0 };
  const inSea = (x, y) => x > coastX(y);
  const inLake = (x, y) => { const dx = x - LAKE.x, dy = y - LAKE.y; return Math.hypot(dx, dy) < lakeR(Math.atan2(dy, dx)); };
  const inRiver = (x, y, pad) => x < coastX(y) + 300 && Math.abs(y - riverY(x)) < RW + (pad || 0);
  MP.water = { riverY, coastX, LAKE, lakeR, inSea, inLake, inRiver, inWater: (x, y) => inSea(x, y) || inLake(x, y) || inRiver(x, y) };

  /* ---------- 名字 ---------- */
  const ART_V = ['西环路', '青年路', '人民路', '解放路', '中山路', '建设路', '和平路', '文化路', '长江路', '胜利路', '新华路', '光明路', '学府路', '东环路'];
  const ART_H = ['北环路', '龙山大道', '凤凰大道', '迎宾大道', '朝阳大道', '振兴大道', '世纪大道', '金沙大道', '望江路', '南湖大道', '锦绣大道', '春华路', '秋实路', '南环路'];
  const SEC = ['桂花', '梧桐', '银杏', '樱花', '枫林', '竹园', '荷花', '松柏', '桃源', '柳岸', '杏林', '兰亭', '菊园', '海棠', '紫薇', '芙蓉', '丁香', '玉兰', '石榴', '香樟',
    '白杨', '槐荫', '青松', '翠柏', '明月', '清风', '南山', '北岭', '东篱', '西溪', '长春', '永安', '太平', '吉祥', '康宁', '福田', '丰收', '向阳', '红旗', '团结',
    '振华', '兴业', '创新', '科技', '书院', '文昌', '府前', '仓前', '盐市', '米市', '鼓楼', '钟楼', '学士', '状元', '五福', '双井', '花港', '云栖', '凤起', '庆春'];
  const PRE = ['老王', '好再来', '蜀香', '粤味', '湘里', '东北人家', '江南', '巷口', '小林', '阿强', '老街', '一品', '山城', '南门', '外滩', '回味', '鲜到', '满福', '小满', '知味'];
  const FOOD = ['面馆', '饺子馆', '烤鱼', '火锅', '小炒', '餐厅', '烧烤', '米粉', '小笼包', '私房菜', '牛肉面', '酸菜鱼'];
  const CAFE = ['拾光', '角落', '慢时光', '云朵', '白日梦', '山丘', '木子', '鹿野', '半糖', '一隅', '晨光', '漫步'];
  MP.names = { ART_V, ART_H };

  /* ---------- 类别（颜色与 Apple 地图相近；图形见第三块） ---------- */
  MP.CATS = {
    food: { name: '餐厅', color: '#ff9500', glyph: 'fork' }, cafe: { name: '咖啡店', color: '#ff9500', glyph: 'cup' },
    shop: { name: '商店', color: '#f5b400', glyph: 'bag' }, market: { name: '超市', color: '#f5b400', glyph: 'cart' },
    mall: { name: '购物中心', color: '#f5b400', glyph: 'bag' }, hospital: { name: '医院', color: '#ff3b30', glyph: 'cross' },
    school: { name: '学校', color: '#a2845e', glyph: 'cap' }, park: { name: '公园', color: '#34c759', glyph: 'tree' },
    museum: { name: '博物馆', color: '#ff2d55', glyph: 'museum' }, theater: { name: '剧院', color: '#ff2d55', glyph: 'mask' },
    hotel: { name: '酒店', color: '#af52de', glyph: 'bed' }, metro: { name: '地铁站', color: '#007aff', glyph: 'train' },
    rail: { name: '火车站', color: '#007aff', glyph: 'train' }, gas: { name: '加油站', color: '#007aff', glyph: 'fuel' },
    parking: { name: '停车场', color: '#007aff', glyph: 'P' }, cinema: { name: '电影院', color: '#af52de', glyph: 'film' },
    bank: { name: '银行', color: '#8e8e93', glyph: 'yen' }, gym: { name: '体育场馆', color: '#30b0c7', glyph: 'dumbbell' },
    library: { name: '图书馆', color: '#a2845e', glyph: 'book' }, landmark: { name: '地标', color: '#8e8e93', glyph: 'star' },
    home: { name: '住宅区', color: '#8e8e93', glyph: 'house' }, office: { name: '写字楼', color: '#8e8e93', glyph: 'building' }
  };

  let WORLD = null;
  MP.world = function () { return WORLD || (WORLD = generate()); };

  function generate() {
    const R = U.rng(20261119);
    const pick = a => a[Math.floor(R() * a.length)];
    /* 主干道节点 */
    const nx = new Float32Array(NA * NA), ny = new Float32Array(NA * NA);
    for (let j = 0; j < NA; j++) for (let i = 0; i < NA; i++) {
      const bx = -HALF + i * SP, by = -HALF + j * SP;
      const x = bx + 170 * Math.sin(by / 2100 + i * 0.9) + (R() - 0.5) * 300;
      let y = by + 170 * Math.sin(bx / 2300 + j * 0.7) + (R() - 0.5) * 300;
      const d = y - riverY(x);
      if (Math.abs(d) < RW + 90) y = riverY(x) + (d >= 0 ? 1 : -1) * (RW + 90);
      nx[j * NA + i] = x; ny[j * NA + i] = y;
    }
    /* 格点（双线性插值） */
    const fr = () => [0, 0.333 + (R() - 0.5) * 0.14, 0.667 + (R() - 0.5) * 0.14, 1];
    const fu = [], fv = [];
    for (let i = 0; i < NA - 1; i++) { fu.push(fr()); fv.push(fr()); }
    const N = NL * NL, PX = new Float32Array(N), PY = new Float32Array(N);
    const idx = (I, J) => J * NL + I;
    for (let J = 0; J < NL; J++) for (let I = 0; I < NL; I++) {
      const i = Math.min(NA - 2, Math.floor(I / SUB)), j = Math.min(NA - 2, Math.floor(J / SUB));
      const u = fu[i][I - i * SUB], v = fv[j][J - j * SUB];
      const a = j * NA + i, b = a + 1, c = a + NA, d = c + 1;
      PX[idx(I, J)] = (1 - u) * (1 - v) * nx[a] + u * (1 - v) * nx[b] + (1 - u) * v * nx[c] + u * v * nx[d];
      PY[idx(I, J)] = (1 - u) * (1 - v) * ny[a] + u * (1 - v) * ny[b] + (1 - u) * v * ny[c] + u * v * ny[d];
    }
    const alive = new Uint8Array(N), river = new Uint8Array(N), wet = new Uint8Array(N);
    for (let J = 0; J < NL; J++) for (let I = 0; I < NL; I++) {
      const k = idx(I, J), x = PX[k], y = PY[k];
      if (inSea(x, y) || inLake(x, y)) { wet[k] = 1; continue; }
      if (inRiver(x, y, 18)) { river[k] = 1; wet[k] = 1; alive[k] = I % SUB === 0 ? 1 : 0; continue; }
      alive[k] = 1;
    }
    /* 小区（格点之间的单元）用地 */
    const LT = MP.LT = { URBAN: 0, PARK: 1, FOREST: 2, CAMPUS: 3, HOSP: 4, COMM: 5, IND: 6, WATER: 7 };
    const land = new Uint8Array(CN * CN), noRoad = new Uint8Array(CN * CN), cb = new Float32Array(CN * CN * 4);
    const cidx = (I, J) => J * CN + I;
    const corners = (I, J) => [idx(I, J), idx(I + 1, J), idx(I + 1, J + 1), idx(I, J + 1)];
    const inR = (I, J, a, b, c, d) => I >= a && I <= b && J >= c && J <= d;
    for (let J = 0; J < CN; J++) for (let I = 0; I < CN; I++) {
      const c = cidx(I, J), cs = corners(I, J);
      let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, nw = 0;
      cs.forEach(k => { minx = Math.min(minx, PX[k]); maxx = Math.max(maxx, PX[k]); miny = Math.min(miny, PY[k]); maxy = Math.max(maxy, PY[k]); if (wet[k]) nw++; });
      cb[c * 4] = minx; cb[c * 4 + 1] = miny; cb[c * 4 + 2] = maxx; cb[c * 4 + 3] = maxy;
      const mx = (minx + maxx) / 2, my = (miny + maxy) / 2;
      let t = LT.URBAN;
      if (nw === 4) t = LT.WATER;
      else if (nw > 0 || MP.water.inWater(mx, my) || inRiver(mx, my, 60)) t = LT.PARK;
      else if (inR(I, J, 1, 6, 1, 7)) { t = LT.FOREST; noRoad[c] = 1; }
      else if (inR(I, J, 18, 20, 14, 16)) { t = LT.PARK; noRoad[c] = 1; }
      else if (inR(I, J, 27, 29, 9, 11)) { t = LT.CAMPUS; noRoad[c] = 1; }
      else if (inR(I, J, 15, 15, 23, 23) || inR(I, J, 25, 25, 17, 17)) t = LT.HOSP;
      else if (I >= 28 && J >= 29) t = LT.IND;
      else if (Math.hypot(mx - 600, my + 700) < 1500) t = LT.COMM;
      else if (R() < 0.04) t = LT.PARK;
      land[c] = t;
    }
    // 人民公园里的湖
    const pc = corners(19, 15).map(k => [PX[k], PY[k]]);
    POND.x = pc.reduce((s, p) => s + p[0], 0) / 4 + 60; POND.y = pc.reduce((s, p) => s + p[1], 0) / 4 + 40; POND.r = 170;
    /* 道路（格点之间的边） */
    const edges = [];
    const side = k => Math.sign(PY[k] - riverY(PX[k])) || 1;
    function addEdge(a, b, cls, vert, line, cellA, cellB) {
      if (!alive[a] || !alive[b]) return;
      const mx = (PX[a] + PX[b]) / 2, my = (PY[a] + PY[b]) / 2;
      if (inSea(mx, my) || inLake(mx, my)) return;
      const cross = PX[a] < coastX(PY[a]) && side(a) !== side(b);
      let br = 0;
      if (river[a] || river[b] || cross || inRiver(mx, my, 10)) { if (!(vert && cls === 2)) return; br = 1; }
      if (cls === 1) {
        const ca = cellA >= 0 ? noRoad[cellA] : 0, cbb = cellB >= 0 ? noRoad[cellB] : 0;
        if (ca && cbb) return;
        if (R() < 0.07) return;
      }
      edges.push({ a, b, cls, br, line, vert });
    }
    for (let J = 0; J < NL; J++) for (let I = 0; I < NL - 1; I++)
      addEdge(idx(I, J), idx(I + 1, J), J % SUB === 0 ? 2 : 1, false, 'h' + J, J > 0 ? cidx(I, J - 1) : -1, J < CN ? cidx(I, J) : -1);
    for (let I = 0; I < NL; I++) for (let J = 0; J < NL - 1; J++)
      addEdge(idx(I, J), idx(I, J + 1), I % SUB === 0 ? 2 : 1, true, 'v' + I, I > 0 ? cidx(I - 1, J) : -1, I < CN ? cidx(I, J) : -1);
    const adj = Array.from({ length: N }, () => []);
    edges.forEach((e, n) => {
      e.len = Math.hypot(PX[e.a] - PX[e.b], PY[e.a] - PY[e.b]);
      e.bx0 = Math.min(PX[e.a], PX[e.b]); e.bx1 = Math.max(PX[e.a], PX[e.b]); e.by0 = Math.min(PY[e.a], PY[e.b]); e.by1 = Math.max(PY[e.a], PY[e.b]);
      adj[e.a].push(n); adj[e.b].push(n);
    });
    // 主连通分量
    const comp = new Uint8Array(N);
    let seed = idx(20, 21); while (!adj[seed].length) seed++;
    const st = [seed]; comp[seed] = 1;
    while (st.length) { const k = st.pop(); adj[k].forEach(n => { const e = edges[n], o = e.a === k ? e.b : e.a; if (!comp[o]) { comp[o] = 1; st.push(o); } }); }

    /* 道路名 */
    const secOrder = SEC.slice(); for (let i = secOrder.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = secOrder[i]; secOrder[i] = secOrder[j]; secOrder[j] = t; }
    let secN = 0;
    const lineNames = {};
    for (let I = 0; I < NL; I++) lineNames['v' + I] = I % SUB === 0 ? ART_V[I / SUB] : secOrder[secN++ % secOrder.length] + (I % 2 ? '路' : '街');
    for (let J = 0; J < NL; J++) lineNames['h' + J] = J % SUB === 0 ? ART_H[J / SUB] : secOrder[secN++ % secOrder.length] + (J % 2 ? '巷' : '路');

    /* 支路：每个小区再细分 */
    const minor = new Array(CN * CN).fill(null);
    for (let J = 0; J < CN; J++) for (let I = 0; I < CN; I++) {
      const c = cidx(I, J), t = land[c];
      if (t === LT.WATER || t === LT.PARK || t === LT.FOREST || t === LT.CAMPUS) continue;
      const n = t === LT.IND ? 1 : 1 + Math.floor(R() * 3), m = t === LT.IND ? Math.floor(R() * 2) : 1 + Math.floor(R() * 3);
      const fr2 = k => { const a = []; for (let q = 1; q <= k; q++) a.push(q / (k + 1) + (R() - 0.5) * 0.12 / (k + 1)); return a; };
      minor[c] = { us: fr2(n), vs: fr2(m) };
    }
    const world = {
      NL, CN, N, PX, PY, alive, river, wet, land, noRoad, cb, edges, adj, comp, minor, lineNames, idx, cidx, corners,
      riverY, coastX, LAKE, lakeR, POND, buildingsCache: new Map(), rng: R
    };
    /* 水面多边形 */
    world.sea = []; for (let y = -16000; y <= 16000; y += 120) world.sea.push([coastX(y), y]);
    world.sea.push([60000, 16000], [60000, -16000]);
    world.lake = []; for (let a = 0; a < 96; a++) { const t = a / 96 * Math.PI * 2; world.lake.push([LAKE.x + Math.cos(t) * lakeR(t), LAKE.y + Math.sin(t) * lakeR(t)]); }
    world.pond = []; for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2, r = POND.r * (1 + 0.18 * Math.sin(3 * t + 0.6) + 0.1 * Math.sin(5 * t)); world.pond.push([POND.x + Math.cos(t) * r * 1.3, POND.y + Math.sin(t) * r]); }
    world.river = []; for (let x = -20000; x <= 9000; x += 70) { world.river.push([x, riverY(x)]); if (x > coastX(riverY(x)) + 600) break; }
    world.outline = [];
    for (let I = 0; I < NL; I++) world.outline.push([PX[idx(I, 0)], PY[idx(I, 0)]]);
    for (let J = 1; J < NL; J++) world.outline.push([PX[idx(NL - 1, J)], PY[idx(NL - 1, J)]]);
    for (let I = NL - 2; I >= 0; I--) world.outline.push([PX[idx(I, NL - 1)], PY[idx(I, NL - 1)]]);
    for (let J = NL - 2; J > 0; J--) world.outline.push([PX[idx(0, J)], PY[idx(0, J)]]);
    /* 高速：绕城高速 S1（环）+ 云川高速 S2（向西、向南出城） */
    const ring = [];
    for (let a = 0; a <= 200; a++) { const t = a / 200 * Math.PI * 2; const r = 5050 + 160 * Math.sin(3 * t + 0.4) + 90 * Math.sin(7 * t); ring.push([Math.cos(t) * r * 1.02 - 300, Math.sin(t) * r * 0.98 + 200]); }
    const s2w = []; for (let x = -4900; x >= -16000; x -= 200) s2w.push([x, 900 + 260 * Math.sin(x / 1700) + (x + 4900) * 0.05]);
    const s2s = []; for (let y = 5200; y <= 16000; y += 200) s2s.push([500 + 300 * Math.sin(y / 1500) + (y - 5200) * 0.12, y]);
    world.highways = [{ name: 'S1', title: '绕城高速', pts: ring }, { name: 'S2', title: '云川高速', pts: s2w }, { name: 'S2', title: '云川高速', pts: s2s }];
    /* 地铁 */
    world.metro = buildMetro(world);
    /* 兴趣点、区名、用户位置 */
    world.pois = buildPOIs(world, R, pick);
    world.districts = [
      ['老城区', 300, 1700], ['滨江新区', 3600, -1300], ['高新区', -5200, 3900], ['东湖区', -1100, -4300], ['大学城', 3300, -4700],
      ['港区', 4600, 5600], ['西山', -6200, -6000], ['北苑', 600, -7000], ['南湖新城', -1600, 6300], ['金融城', 900, -1000], ['西岭', -6400, 300], ['云栖', 6700, -6200]
    ].map(a => ({ name: a[0], x: a[1], y: a[2] }));
    const near = (x, y) => { let best = -1, bd = 1e18; for (let k = 0; k < N; k++) { if (!comp[k]) continue; const d = (PX[k] - x) ** 2 + (PY[k] - y) ** 2; if (d < bd) { bd = d; best = k; } } return best; };
    world.nearNode = near;
    const uk = near(-700, 1650);
    world.user = { x: PX[uk] + 18, y: PY[uk] - 6, heading: 38 };
    world.findPOI = id => world.pois.find(p => p.id === id);
    return world;
  }

  /* ---------- 地铁 ---------- */
  function buildMetro(w) {
    const { idx, PX, PY, alive, lineNames } = w;
    const L = [];
    const mk = (name, color, pts, every) => {
      const stations = [];
      pts.forEach((k, n) => { if (n % every === 0 && alive[k]) stations.push(k); });
      L.push({ name, color, pts, stations });
    };
    const l1 = []; for (let I = 3; I <= 32; I++) l1.push(idx(I, 22));
    const l2 = []; for (let J = 3; J <= 36; J++) l2.push(idx(20, J));
    const l3 = []; let I = 7, J = 9; l3.push(idx(I, J)); for (let s = 0; s < 46; s++) { if (s % 2) J++; else I++; if (I > 31 || J > 33) break; l3.push(idx(I, J)); }
    mk('1号线', '#e8364a', l1, 3); mk('2号线', '#1e7ee8', l2, 3); mk('3号线', '#2fa84f', l3, 4);
    const names = {}, used = {};
    L.forEach(l => l.stations.forEach(k => {
      if (names[k]) { names[k].lines.push(l); return; }
      const I = k % w.NL, J = Math.floor(k / w.NL);
      let nm = (l.name === '2号线' ? lineNames['h' + J] : lineNames['v' + I]) + '站';
      if (used[nm]) nm = (l.name === '2号线' ? lineNames['v' + I] : lineNames['h' + J]) + '站';
      used[nm] = 1;
      names[k] = { k, name: nm, lines: [l], x: PX[k], y: PY[k] };
    }));
    const st = Object.keys(names).map(k => names[k]);
    st.forEach(s => { if (s.lines.length > 1) s.name = s.lines.some(l => l.name === '3号线') ? '云川广场站' : '市民中心站'; });
    return { lines: L, stations: st };
  }

  /* ---------- 兴趣点 ---------- */
  function buildPOIs(w, R, pick) {
    const { cidx, PX, PY, land, lineNames, CN } = w;
    const LT = MP.LT;
    const out = [];
    const center = (I, J, du, dv) => {
      const [a, b, c, d] = w.corners(I, J), u = du == null ? 0.5 : du, v = dv == null ? 0.5 : dv;
      return [(1 - u) * (1 - v) * PX[a] + u * (1 - v) * PX[b] + u * v * PX[c] + (1 - u) * v * PX[d],
        (1 - u) * (1 - v) * PY[a] + u * (1 - v) * PY[b] + u * v * PY[c] + (1 - u) * v * PY[d]];
    };
    let num = 1;
    const addr = (I, J) => lineNames[(R() < 0.5 ? 'v' + I : 'h' + J)] + ' ' + (2 + Math.floor(R() * 160) * 2 + (R() < 0.5 ? 1 : 0)) + ' 号';
    const phone = () => '0' + (571 + Math.floor(R() * 3)) + '-8' + String(Math.floor(R() * 1e7)).padStart(7, '0');
    const add = (o) => { o.id = o.id || 'p' + (num++); out.push(o); return o; };
    const fixed = [
      ['people-park', '人民公园', 'park', 19, 15, 0, 0.5, 0.5, '城市中心的综合性公园，园内有湖，可划船、晨练。', '05:30–22:00'],
      ['museum', '云川博物馆', 'museum', 21, 15, 0, 0.5, 0.45, '收藏云川历代文物三万余件，免费开放（周一闭馆）。', '09:00–17:00'],
      ['univ', '云川大学', 'school', 28, 10, 0, 0.5, 0.5, '综合性大学，校园里的银杏大道秋天很出名。', '全天开放'],
      ['hospital1', '市第一人民医院', 'hospital', 15, 23, 0, 0.5, 0.5, '三级甲等综合医院，24 小时急诊。', '24 小时'],
      ['hospital2', '云川中医院', 'hospital', 25, 17, 1, 0.5, 0.5, '中医特色专科医院。', '08:00–17:30'],
      ['station', '云川站', 'rail', 9, 25, 0, 0.5, 0.5, '城市主要铁路客运站，可换乘地铁 1 号线。', '05:00–24:00'],
      ['eastlake', '东湖公园', 'park', 15, 9, 0, 0.5, 0.5, '环湖步道全长 6 公里，适合跑步和骑行。', '全天开放'],
      ['westhill', '西山森林公园', 'park', 3, 4, 0, 0.5, 0.5, '城市西郊的森林公园，有登山步道和观景台。', '06:00–18:00'],
      ['theater', '云川大剧院', 'theater', 23, 20, 0, 0.5, 0.7, '江边的地标建筑，常年上演话剧、音乐会。', '10:00–22:00'],
      ['stadium', '云川体育中心', 'gym', 12, 28, 0, 0.5, 0.5, '含体育场、游泳馆和综合训练馆。', '06:00–21:30'],
      ['library', '云川图书馆', 'library', 17, 12, 0, 0.5, 0.5, '市级公共图书馆，持身份证即可借阅。', '09:00–21:00'],
      ['mall', '云川中心', 'mall', 22, 17, 0, 0.5, 0.5, '大型购物中心，地下一层直通地铁。', '10:00–22:00'],
      ['hotel1', '云川大酒店', 'hotel', 20, 18, 1, 0.3, 0.5, '临江五星级酒店。', '24 小时'],
      ['expo', '云川国际会展中心', 'landmark', 31, 21, 0, 0.5, 0.5, '城市东部的大型会展场馆。', '09:00–17:00'],
      ['pier', '云川湾码头', 'landmark', 33, 27, 1, 0.3, 0.5, '可乘轮渡游览云川湾。', '07:30–18:30'],
      ['riverpark', '滨江公园', 'park', 26, 19, 0, 0.5, 0.5, '沿江的带状公园，傍晚很多人散步。', '全天开放'],
      ['home', '桂花苑小区', 'home', 12, 25, 1, 0.5, 0.5, '住宅小区。', ''],
      ['work', '云川软件园', 'office', 26, 26, 1, 0.5, 0.5, '软件和信息服务产业园区。', '']
    ];
    fixed.forEach(f => {
      const I = f[3]; let J = f[4];
      for (let r = 0; r < 6 && land[cidx(I, J)] === LT.WATER; r++) J++;
      const p = center(I, J, f[6], f[7]);
      add({ id: f[0], name: f[1], cat: f[2], x: p[0], y: p[1], rank: f[5], desc: f[8], hours: f[9], addr: addr(I, J), phone: phone(),
        rating: (4.2 + R() * 0.7).toFixed(1), reviews: 200 + Math.floor(R() * 4000), web: f[2] === 'home' ? '' : 'www.' + f[0] + '.yunchuan.cn' });
    });
    const W = [['food', 30], ['cafe', 13], ['shop', 10], ['market', 6], ['hotel', 6], ['bank', 5], ['gas', 4], ['parking', 6], ['cinema', 3], ['gym', 4], ['school', 6], ['hospital', 2], ['library', 2]];
    const tot = W.reduce((s, a) => s + a[1], 0);
    const used = new Map();
    for (let n = 0; n < 1100; n++) {
      const I = 1 + Math.floor(R() * (CN - 2)), J = 1 + Math.floor(R() * (CN - 2)), c = cidx(I, J);
      const t = land[c];
      if (t === LT.WATER || t === LT.FOREST || t === LT.CAMPUS || (used.get(c) || 0) >= 2) continue;
      used.set(c, (used.get(c) || 0) + 1);
      let r = R() * tot, cat = 'food';
      for (const a of W) { if ((r -= a[1]) <= 0) { cat = a[0]; break; } }
      if (t === LT.PARK) cat = R() < 0.5 ? 'cafe' : 'food';
      const road = lineNames[R() < 0.5 ? 'v' + I : 'h' + J].replace(/(路|街|巷|大道)$/, '');
      const name = {
        food: () => pick(PRE) + pick(FOOD), cafe: () => pick(CAFE) + '咖啡', shop: () => pick(['城市书店', '小满花店', '明亮眼镜', '数码港', '童趣玩具', '运动户外', '茶叶铺', '文具馆']) + '（' + road + '店）',
        market: () => pick(['邻里', '惠民', '鲜生', '24小时']) + (R() < 0.5 ? '超市' : '便利店'), hotel: () => pick(['云栖', '江畔', '悦来', '城市', '漫居', '如归']) + pick(['酒店', '宾馆', '公寓酒店']),
        bank: () => '云川银行（' + road + '支行）', gas: () => '加油站（' + road + '）', parking: () => road + '公共停车场', cinema: () => pick(['星光', '光影', '银河', '时代']) + '影城',
        gym: () => pick(['动力', '燃', '超能', '乐动']) + '健身', school: () => road + pick(['小学', '中学', '幼儿园', '实验学校']), hospital: () => road + '社区卫生服务中心', library: () => road + '街道图书馆'
      }[cat]();
      const p = center(I, J, 0.25 + R() * 0.5, 0.25 + R() * 0.5);
      const hours = { food: '10:00–22:00', cafe: '08:00–21:00', shop: '10:00–21:30', market: '07:00–23:00', hotel: '24 小时', bank: '09:00–17:00', gas: '24 小时', parking: '24 小时', cinema: '10:00–次日 01:00', gym: '06:30–22:30', school: '', hospital: '08:00–17:00', library: '09:00–20:00' }[cat];
      add({ name, cat, x: p[0], y: p[1], rank: R() < 0.22 ? 1 : 2, addr: addr(I, J), phone: phone(), hours, rating: (3.8 + R() * 1.1).toFixed(1), reviews: 10 + Math.floor(R() * 1500), web: '' });
    }
    w.metro && w.metro.stations.forEach(s => add({ name: s.name, cat: 'metro', x: s.x, y: s.y, rank: s.lines.length > 1 ? 1 : 2, addr: '地铁' + s.lines.map(l => l.name).join('、'), hours: '06:00–23:00', metro: s, phone: '', web: '' }));
    return out;
  }
})();

/* ===========================================================
   iOS · 地图（二）：Canvas 矢量渲染（浅色/深色/驾车/公交/卫星）
   MP.renderer(canvas) → { draw(view) → 命中列表 }
   view = { w, h, k, cam:{x,y,s}, dark, mode, route, alt, hide:{id:1} }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts;
  const FF = '-apple-system, "PingFang SC", "OSSim Inter", "Microsoft YaHei", sans-serif';

  const PAL = {
    light: {
      rural: '#eef0e4', land: '#f6f3ec', park: '#c4e7b0', forest: '#b2dc9b', campus: '#efe5d3', hosp: '#f8e1e0', comm: '#f7efe3', ind: '#ece8f0',
      water: '#a9d3f2', waterLabel: '#4d8cc3', bld: '#e8e4de', bldLine: '#d8d3cb', bldSide: '#d6d1c8', bldRoof: '#f0ede8',
      minor: ['#ffffff', '#e1dcd4'], sec: ['#ffffff', '#d5cfc5'], art: ['#fff0b3', '#e2c470'], hwy: ['#fbc74c', '#dc9c28'], artLow: '#f2da8c',
      text: '#5c5c60', halo: 'rgba(255,255,255,.94)', district: '#8a8a8f', city: '#3a3a3c', route: '#1677ff', routeCase: '#0b56c9', alt: '#a3c8f8', altCase: '#7ea8e2'
    },
    dark: {
      rural: '#1f2022', land: '#252628', park: '#1f3624', forest: '#1c3220', campus: '#302c26', hosp: '#3a2a2c', comm: '#2c2a27', ind: '#2b2a30',
      water: '#1d3c5b', waterLabel: '#7fb0de', bld: '#313134', bldLine: '#3b3b3f', bldSide: '#2a2a2d', bldRoof: '#3a3a3e',
      minor: ['#3c3c40', '#2c2c2f'], sec: ['#4a4a4f', '#323235'], art: ['#5c5850', '#36342e'], hwy: ['#a5803d', '#5d4520'], artLow: '#4c4943',
      text: '#c4c4c9', halo: 'rgba(30,30,32,.92)', district: '#8e8e93', city: '#e5e5ea', route: '#2f8cff', routeCase: '#165fc8', alt: '#3d5f8c', altCase: '#2b4769'
    },
    sat: {
      rural: '#465436', land: '#5c5e55', park: '#3e5a31', forest: '#30492a', campus: '#62604f', hosp: '#66605b', comm: '#67655d', ind: '#626166',
      water: '#1c394a', waterLabel: '#bfe3ff', bld: '#8b8a85', bldLine: '#6b6a66', bldSide: '#55544f', bldRoof: '#9a9893',
      minor: ['#7d7b74', null], sec: ['#8d8a82', null], art: ['#a29e94', null], hwy: ['#c2b9a3', null], artLow: '#8f8b82',
      text: '#ffffff', halo: 'rgba(0,0,0,.6)', district: '#f2f2f2', city: '#ffffff', route: '#2f8cff', routeCase: '#0b4fb8', alt: '#7fb0f0', altCase: '#3b6aa8'
    }
  };
  MP.PAL = PAL;
  MP.FF = FF;

  /* ---------- 建筑（按小区懒生成） ---------- */
  function buildings(W, c) {
    let b = W.buildingsCache.get(c);
    if (b) return b;
    b = [];
    W.buildingsCache.set(c, b);
    const LT = MP.LT, t = W.land[c];
    if (t === LT.WATER || t === LT.PARK || t === LT.FOREST) return b;
    const I = c % W.CN, J = Math.floor(c / W.CN);
    const [a, bb, cc, d] = W.corners(I, J), PX = W.PX, PY = W.PY;
    const P = (u, v) => [(1 - u) * (1 - v) * PX[a] + u * (1 - v) * PX[bb] + u * v * PX[cc] + (1 - u) * v * PX[d],
      (1 - u) * (1 - v) * PY[a] + u * (1 - v) * PY[bb] + u * v * PY[cc] + (1 - u) * v * PY[d]];
    const cw = Math.hypot(PX[bb] - PX[a], PY[bb] - PY[a]) || 400, ch = Math.hypot(PX[d] - PX[a], PY[d] - PY[a]) || 400;
    const R = U.rng(c * 7919 + 13);
    const mn = W.minor[c] || { us: [], vs: [] };
    const us = [0].concat(mn.us, [1]), vs = [0].concat(mn.vs, [1]);
    const mu = 16 / cw, mv = 16 / ch;
    const hw = MP.highwayNear(W, W.cb[c * 4] - 60, W.cb[c * 4 + 1] - 60, W.cb[c * 4 + 2] + 60, W.cb[c * 4 + 3] + 60);
    const lot = t === LT.IND ? 90 : t === LT.CAMPUS ? 110 : t === LT.COMM ? 60 : 44;
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
      const u0 = us[i] + mu, u1 = us[i + 1] - mu, v0 = vs[j] + mv, v1 = vs[j + 1] - mv;
      if (u1 - u0 < 0.02 || v1 - v0 < 0.02) continue;
      const nu = Math.max(1, Math.round((u1 - u0) * cw / lot)), nv = Math.max(1, Math.round((v1 - v0) * ch / lot));
      for (let p = 0; p < nu; p++) for (let q = 0; q < nv; q++) {
        if (R() < (t === LT.CAMPUS ? 0.45 : 0.12)) continue;
        const lu0 = u0 + (u1 - u0) * p / nu, lu1 = u0 + (u1 - u0) * (p + 1) / nu, lv0 = v0 + (v1 - v0) * q / nv, lv1 = v0 + (v1 - v0) * (q + 1) / nv;
        const iu = (lu1 - lu0) * (0.08 + R() * 0.16), iv = (lv1 - lv0) * (0.08 + R() * 0.16);
        const slab = t !== LT.IND && t !== LT.COMM && R() < 0.5;
        const A = lu0 + iu, B = lu1 - iu;
        let C = lv0 + iv, D = lv1 - iv;
        if (slab) { const m = (C + D) / 2, hh = (D - C) * 0.26; C = m - hh; D = m + hh; }
        const p1 = P(A, C), p2 = P(B, C), p3 = P(B, D), p4 = P(A, D);
        const cx = (p1[0] + p3[0]) / 2, cy = (p1[1] + p3[1]) / 2;
        if (MP.water.inWater(cx, cy) || hw.some(sg => segDist(cx, cy, sg) < 40)) continue;
        const h = t === LT.COMM ? 40 + R() * 160 : t === LT.IND ? 10 + R() * 12 : t === LT.CAMPUS ? 14 + R() * 24 : t === LT.HOSP ? 20 + R() * 40 : 12 + R() * (R() < 0.3 ? 80 : 30);
        b.push({ p: [p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], p4[0], p4[1]], h, cy, tone: R() });
      }
    }
    b.sort((x, y) => x.cy - y.cy);
    return b;
  }
  function segDist(x, y, sg) {
    const dx = sg[2] - sg[0], dy = sg[3] - sg[1], l2 = dx * dx + dy * dy || 1;
    const t = U.clamp(((x - sg[0]) * dx + (y - sg[1]) * dy) / l2, 0, 1);
    return Math.hypot(x - sg[0] - t * dx, y - sg[1] - t * dy);
  }
  MP.segDist = segDist;
  MP.highwayNear = function (W, x0, y0, x1, y1) {
    const out = [];
    W.highways.forEach(hw => {
      for (let i = 0; i < hw.pts.length - 1; i++) {
        const a = hw.pts[i], b = hw.pts[i + 1];
        if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) continue;
        out.push([a[0], a[1], b[0], b[1]]);
      }
    });
    return out;
  };

  let noiseTex = null;
  function noise() {
    if (noiseTex) return noiseTex;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d', { willReadFrequently: true }), R = U.rng(99);   // 要读回像素：用 CPU 画布，免得等 GPU
    for (let i = 0; i < 520; i++) {
      const x = R() * 256, y = R() * 256, r = 4 + R() * 26, dark = R() < 0.55;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, dark ? 'rgba(0,0,0,.22)' : 'rgba(255,255,240,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    const im = g.getImageData(0, 0, 256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = R() * 40 - 20; im.data[i] += v; im.data[i + 1] += v; im.data[i + 2] += v; im.data[i + 3] = Math.min(255, im.data[i + 3] + R() * 40); }
    g.putImageData(im, 0, 0);
    return (noiseTex = c);
  }

  MP.renderer = function (canvas) {
    const g = canvas.getContext('2d');
    const W = MP.world(), LT = MP.LT;
    const wcache = new Map();
    const tw = (t, font) => { const k = font + '|' + t; let v = wcache.get(k); if (v == null) { g.font = font; v = g.measureText(t).width; wcache.set(k, v); } return v; };

    function draw(V) {
      const s = V.cam.s, cx = V.cam.x, cy = V.cam.y, w = V.w, h = V.h;
      const sat = V.mode === 'satellite';
      const P = sat ? PAL.sat : V.dark ? PAL.dark : PAL.light;
      const tx = x => (x - cx) * s + w / 2, ty = y => (y - cy) * s + h / 2;
      const mg = 80 / s, X0 = cx - w / 2 / s - mg, X1 = cx + w / 2 / s + mg, Y0 = cy - h / 2 / s - mg, Y1 = cy + h / 2 / s + mg;
      const inView = (a, b, c2, d) => !(c2 < X0 || a > X1 || d < Y0 || b > Y1);
      g.setTransform(V.k, 0, 0, V.k, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.fillStyle = P.rural; g.fillRect(0, 0, w, h);
      const poly = (pts, close) => { g.moveTo(tx(pts[0][0]), ty(pts[0][1])); for (let i = 1; i < pts.length; i++) g.lineTo(tx(pts[i][0]), ty(pts[i][1])); if (close !== false) g.closePath(); };
      g.beginPath(); poly(W.outline); g.fillStyle = P.land; g.fill();

      /* 用地 */
      const PX = W.PX, PY = W.PY;
      const cellPath = (c) => { const I = c % W.CN, J = (c - I) / W.CN; const [a, b, c2, d] = W.corners(I, J); g.moveTo(tx(PX[a]), ty(PY[a])); g.lineTo(tx(PX[b]), ty(PY[b])); g.lineTo(tx(PX[c2]), ty(PY[c2])); g.lineTo(tx(PX[d]), ty(PY[d])); g.closePath(); };
      const vis = [];
      for (let c = 0; c < W.CN * W.CN; c++) if (inView(W.cb[c * 4], W.cb[c * 4 + 1], W.cb[c * 4 + 2], W.cb[c * 4 + 3])) vis.push(c);
      const colOf = { [LT.PARK]: P.park, [LT.FOREST]: P.forest, [LT.CAMPUS]: P.campus, [LT.HOSP]: P.hosp, [LT.COMM]: P.comm, [LT.IND]: P.ind, [LT.WATER]: P.park };
      if (sat) {
        vis.forEach(c => {
          const t = W.land[c], base = t === LT.URBAN ? P.land : colOf[t], j = (NS.hash('c' + c) % 1000) / 1000;
          g.beginPath(); cellPath(c); g.fillStyle = base; g.globalAlpha = 1; g.fill();
          g.fillStyle = j < 0.5 ? '#000' : '#fff'; g.globalAlpha = Math.abs(j - 0.5) * 0.16; g.fill();
        });
        g.globalAlpha = 1;
      } else {
        [LT.PARK, LT.FOREST, LT.CAMPUS, LT.HOSP, LT.COMM, LT.IND, LT.WATER].forEach(t => {
          g.beginPath(); let any = false;
          vis.forEach(c => { if (W.land[c] === t) { cellPath(c); any = true; } });
          if (any) { g.fillStyle = colOf[t]; g.fill(); }
        });
      }
      /* 水面 */
      g.fillStyle = P.water; g.strokeStyle = P.water;
      g.beginPath(); poly(W.sea); poly(W.lake); g.fill();
      if (s > 0.08) { g.beginPath(); poly(W.pond); g.fill(); }
      g.beginPath(); poly(W.river, false); g.lineWidth = Math.max(2, MP.K.RW * 2 * s); g.lineJoin = 'round'; g.lineCap = 'butt'; g.stroke();
      if (sat) {
        const pat = g.createPattern(noise(), 'repeat');
        const m = Math.pow(2, Math.round(Math.log2(0.9 / s)));
        if (pat.setTransform) pat.setTransform(new DOMMatrix().translate(tx(0), ty(0)).scale(s * m));
        g.fillStyle = pat; g.globalAlpha = 0.9; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
      }

      if (sat && s > 0.12) {
        const tr = Math.max(1.2, 9 * s);
        vis.forEach(c => {
          const t = W.land[c]; if (t !== LT.PARK && t !== LT.FOREST && t !== LT.CAMPUS) return;
          const I = c % W.CN, J = (c - I) / W.CN, [a, b, c2, d] = W.corners(I, J), Rr = U.rng(c * 131 + 7), n = t === LT.CAMPUS ? 14 : 70;
          for (let q = 0; q < n; q++) {
            const u = Rr(), v = Rr(), x = (1 - u) * (1 - v) * PX[a] + u * (1 - v) * PX[b] + u * v * PX[c2] + (1 - u) * v * PX[d], y = (1 - u) * (1 - v) * PY[a] + u * (1 - v) * PY[b] + u * v * PY[c2] + (1 - u) * v * PY[d];
            if (MP.water.inWater(x, y)) continue;
            const r = tr * (0.6 + Rr() * 0.9);
            g.beginPath(); g.arc(tx(x) + r * 0.3, ty(y) + r * 0.3, r, 0, 6.29); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
            g.beginPath(); g.arc(tx(x), ty(y), r, 0, 6.29); g.fillStyle = Rr() < 0.5 ? '#2c4723' : '#3a5a2b'; g.fill();
          }
        });
      }
      /* 道路 */
      const rw = (m, mn) => Math.max(mn, m * s);
      const minorA = U.clamp((s - 0.19) / 0.08, 0, 1), secA = U.clamp((s - 0.04) / 0.035, 0, 1);
      const paths = { minor: new Path2D(), sec: new Path2D(), art: new Path2D() };
      const artEdges = [];
      if (minorA > 0) vis.forEach(c => {
        const mn = W.minor[c]; if (!mn) return;
        const I = c % W.CN, J = (c - I) / W.CN; const [a, b, c2, d] = W.corners(I, J);
        const Pt = (u, v) => [tx((1 - u) * (1 - v) * PX[a] + u * (1 - v) * PX[b] + u * v * PX[c2] + (1 - u) * v * PX[d]), ty((1 - u) * (1 - v) * PY[a] + u * (1 - v) * PY[b] + u * v * PY[c2] + (1 - u) * v * PY[d])];
        mn.us.forEach(u => { const p = Pt(u, 0), q = Pt(u, 1); paths.minor.moveTo(p[0], p[1]); paths.minor.lineTo(q[0], q[1]); });
        mn.vs.forEach(v => { const p = Pt(0, v), q = Pt(1, v); paths.minor.moveTo(p[0], p[1]); paths.minor.lineTo(q[0], q[1]); });
      });
      for (let n = 0; n < W.edges.length; n++) {
        const e = W.edges[n];
        if (!inView(e.bx0, e.by0, e.bx1, e.by1)) continue;
        if (e.cls === 1 && secA <= 0) continue;
        const p = e.cls === 2 ? paths.art : paths.sec;
        p.moveTo(tx(PX[e.a]), ty(PY[e.a])); p.lineTo(tx(PX[e.b]), ty(PY[e.b]));
        if (e.cls === 2) artEdges.push(e);
      }
      const transit = V.mode === 'transit', driving = V.mode === 'driving';
      const RC = transit && !V.dark ? { minor: ['#fff', '#e4e0da'], sec: ['#fff', '#dcd7cf'], art: ['#fff', '#cfc9be'], hwy: ['#f4e6be', '#dccb94'] } : P;
      const lowZ = s < 0.07;
      const wid = { minor: rw(7, 0.8), sec: rw(12, 1.3), art: lowZ ? Math.max(1.2, 30 * s) : rw(20, 2.2) };
      g.lineCap = 'round'; g.lineJoin = 'round';
      const layers = [['minor', minorA], ['sec', secA], ['art', 1]];
      if (!sat) layers.forEach(([k, a]) => { if (a <= 0 || !RC[k][1] || (lowZ && k === 'art')) return; g.globalAlpha = a; g.strokeStyle = RC[k][1]; g.lineWidth = wid[k] + (s > 0.12 ? 1.6 : 1); g.stroke(paths[k]); });
      layers.forEach(([k, a]) => { if (a <= 0) return; g.globalAlpha = a * (sat ? 0.85 : 1); g.strokeStyle = lowZ && k === 'art' ? (P.artLow || RC.art[0]) : RC[k][0]; g.lineWidth = sat ? Math.max(0.8, wid[k] * 0.6) : wid[k]; g.stroke(paths[k]); });
      g.globalAlpha = 1;
      if (driving) {
        g.lineWidth = Math.max(1.6, wid.art * 0.5);
        const cols = ['#31c25c', '#ff9f0a', '#ff453a'];
        [0, 1, 2].forEach(ci => {
          g.beginPath();
          artEdges.forEach(e => { const r = NS.hash(e.a * 31 + e.b) % 20; const c = r < 13 ? 0 : r < 18 ? 1 : 2; if (c === ci) { g.moveTo(tx(PX[e.a]), ty(PY[e.a])); g.lineTo(tx(PX[e.b]), ty(PY[e.b])); } });
          g.strokeStyle = cols[ci]; g.stroke();
        });
      }

      /* 建筑 */
      const bA = U.clamp((s - 0.34) / 0.12, 0, 1);
      if (bA > 0) {
        g.globalAlpha = bA;
        const ext = s >= 0.95 && !sat;
        if (sat) {
          const sh = Math.min(7, 4 * s);
          vis.forEach(c => buildings(W, c).forEach(b => {
            const p = b.p; const pathB = (dx, dy) => { g.beginPath(); g.moveTo(tx(p[0]) + dx, ty(p[1]) + dy); g.lineTo(tx(p[2]) + dx, ty(p[3]) + dy); g.lineTo(tx(p[4]) + dx, ty(p[5]) + dy); g.lineTo(tx(p[6]) + dx, ty(p[7]) + dy); g.closePath(); };
            pathB(sh, sh); g.fillStyle = 'rgba(0,0,0,.38)'; g.fill();
            pathB(0, 0); const v = Math.round(118 + b.tone * 90); g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 10 - Math.round(b.tone * 12)) + ')'; g.fill();
          }));
        } else if (!ext) {
          g.beginPath();
          vis.forEach(c => buildings(W, c).forEach(b => { const p = b.p; g.moveTo(tx(p[0]), ty(p[1])); g.lineTo(tx(p[2]), ty(p[3])); g.lineTo(tx(p[4]), ty(p[5])); g.lineTo(tx(p[6]), ty(p[7])); g.closePath(); }));
          if (sat) { g.fillStyle = 'rgba(0,0,0,.35)'; g.save(); g.translate(Math.min(6, 3 * s), Math.min(6, 3 * s)); g.fill(); g.restore(); }
          g.fillStyle = P.bld; g.fill(); g.lineWidth = 0.7; g.strokeStyle = P.bldLine; g.stroke();
        } else {
          const lift = U.clamp((s - 0.95) / 0.4, 0, 1) * 0.2;
          vis.slice().sort((a, b) => a - b).forEach(c => buildings(W, c).forEach(b => {
            const p = b.p, q = [tx(p[0]), ty(p[1]), tx(p[2]), ty(p[3]), tx(p[4]), ty(p[5]), tx(p[6]), ty(p[7])];
            if (q[0] < -200 || q[0] > w + 200 || q[1] < -300 || q[1] > h + 200) return;
            const d = Math.min(70, b.h * s * lift);
            g.fillStyle = P.bldSide; g.strokeStyle = P.bldLine; g.lineWidth = 0.6;
            for (let i = 0; i < 4; i++) {
              const ax = q[i * 2], ay = q[i * 2 + 1], bx = q[(i * 2 + 2) % 8], by = q[(i * 2 + 3) % 8];
              if (bx - ax <= 0) continue; // 只画朝南（屏幕下方）的立面
              g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by - d); g.lineTo(ax, ay - d); g.closePath(); g.fill(); g.stroke();
            }
            g.beginPath(); g.moveTo(q[0], q[1] - d); g.lineTo(q[2], q[3] - d); g.lineTo(q[4], q[5] - d); g.lineTo(q[6], q[7] - d); g.closePath();
            g.fillStyle = P.bldRoof; g.fill(); g.stroke();
          }));
        }
        g.globalAlpha = 1;
      }

      /* 高速 */
      const hwW = rw(26, 2.6);
      W.highways.forEach(hw => {
        g.beginPath(); poly(hw.pts, false);
        if (!sat) { g.strokeStyle = RC.hwy[1]; g.lineWidth = hwW + 2; g.stroke(); }
        g.strokeStyle = RC.hwy[0]; g.lineWidth = sat ? hwW * 0.6 : hwW; g.stroke();
      });
      /* 地铁（公交模式） */
      if (transit) {
        const lw = U.clamp(8 * s, 3, 7);
        W.metro.lines.forEach(l => {
          g.beginPath(); l.pts.forEach((k, i) => i ? g.lineTo(tx(PX[k]), ty(PY[k])) : g.moveTo(tx(PX[k]), ty(PY[k])));
          g.strokeStyle = V.dark ? '#1c1c1e' : '#fff'; g.lineWidth = lw + 3; g.stroke(); g.strokeStyle = l.color; g.lineWidth = lw; g.stroke();
        });
        W.metro.stations.forEach(st => {
          const x = tx(st.x), y = ty(st.y); if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;
          const big = st.lines.length > 1;
          g.beginPath(); g.arc(x, y, big ? 5.5 : 3.6, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = big ? 2.4 : 1.8; g.strokeStyle = big ? '#3a3a3c' : st.lines[0].color; g.stroke();
        });
      }
      /* 路线 */
      const routeLine = (r, main) => {
        if (!r || !r.pts || r.pts.length < 2) return;
        g.beginPath(); poly(r.pts, false);
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = main ? P.routeCase : P.altCase; g.lineWidth = 9.5; g.stroke();
        g.strokeStyle = main ? P.route : P.alt; g.lineWidth = 6.5; g.stroke();
        if (r.walk) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.2; g.setLineDash([0.1, 7]); g.stroke(); g.setLineDash([]); }
      };
      routeLine(V.alt, false); routeLine(V.route, true);
      return MP.labels(g, V, { P, tx, ty, tw, artEdges, vis, s, sat, transit, W });
    }
    return { draw };
  };
})();

/* ===========================================================
   iOS · 地图（三）：图标字形、标签排布（避让）、路径规划、搜索
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts;

  /* ---------- 类别字形（24×24，白色填充） ---------- */
  function starPath() { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.1 : 9.4; d += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(2) + ' ' + (12.6 + Math.sin(a) * r).toFixed(2); } return d + 'Z'; }
  const GL = {
    fork: 'M7.2 2.8v6.6c0 1 .6 1.8 1.5 2.1V21h1.8v-9.5c.9-.3 1.5-1.1 1.5-2.1V2.8h-1.3v5.6h-.9V2.8H8.5v5.6h-.9V2.8zM16.6 2.8c-1.8 0-2.7 2.4-2.7 5.4v4.6h1.9V21h1.8V2.8z',
    cup: 'M4.5 7.5h12v5.6a5.4 5.4 0 0 1-5.4 5.4H9.9a5.4 5.4 0 0 1-5.4-5.4zM16.5 8.9h1.3a2.8 2.8 0 0 1 0 5.6h-1.7c.2-.5.3-1 .4-1.6h1.3a1.2 1.2 0 0 0 0-2.4h-1.3zM4 19.6h13.4V21H4z',
    bag: 'M5.5 8h13l1 13h-15zM9 8V6.6a3 3 0 0 1 6 0V8h-1.6V6.6a1.4 1.4 0 0 0-2.8 0V8z',
    cart: 'M2.5 4h2.6l2.3 10.4c.1.6.7 1.1 1.3 1.1h8.9c.6 0 1.1-.4 1.3-1L21 7.5H6.5L6 5.2A1.6 1.6 0 0 0 4.4 4zM9 17.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm8 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
    cross: 'M9.8 3.5h4.4v6.3h6.3v4.4h-6.3v6.3H9.8v-6.3H3.5V9.8h6.3z',
    cap: 'M12 4 1.5 9 12 14l8.3-3.9V16H22V9.1zM6 12.6v3.6c1.6 1.5 3.7 2.3 6 2.3s4.4-.8 6-2.3v-3.6l-6 2.9z',
    tree: 'M12 2.2c-2.9 0-5 2.2-5 4.9 0 .4 0 .7.1 1.1A4.6 4.6 0 0 0 8.6 17H11v4.6h2V17h2.4a4.6 4.6 0 0 0 1.5-8.8c.1-.4.1-.7.1-1.1 0-2.7-2.1-4.9-5-4.9z',
    museum: 'M12 2.8 2.8 7.3V9h18.4V7.3zM4.8 10.4h2.4v6.8H4.8zM10.8 10.4h2.4v6.8h-2.4zM16.8 10.4h2.4v6.8h-2.4zM2.8 18.6h18.4V21H2.8z',
    mask: 'M4 4.5c5.3 2 10.7 2 16 0V11c0 4.6-3.6 8.5-8 8.5S4 15.6 4 11zM7.6 9.4a1.6 1.2 0 1 0 3.2 0 1.6 1.2 0 1 0-3.2 0zM13.2 9.4a1.6 1.2 0 1 0 3.2 0 1.6 1.2 0 1 0-3.2 0zM8.5 13.3c2.3 1.8 4.7 1.8 7 0-.6 2.2-2 3.4-3.5 3.4s-2.9-1.2-3.5-3.4z',
    bed: 'M2.5 5.5h2v8h17v6h-2v-2.2h-15v2.2h-2zM8.2 8.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM11.5 8.5h6.8a3.2 3.2 0 0 1 3.2 3.2v.6h-10z',
    train: 'M7.2 2.8h9.6A3.2 3.2 0 0 1 20 6v9a3 3 0 0 1-2.1 2.9l1.7 3.3h-2.3l-1.5-3H8.2l-1.5 3H4.4l1.7-3.3A3 3 0 0 1 4 15V6a3.2 3.2 0 0 1 3.2-3.2zM6.3 6.3v4.4h11.4V6.3zM8.2 12.9a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm7.6 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z',
    fuel: 'M4.5 3.5h8.6a1 1 0 0 1 1 1V20h.9v-7.4h1.3a1.6 1.6 0 0 1 1.6 1.6v3.9a.8.8 0 0 0 1.6 0V8.9l-2.6-2.6 1.1-1.1 3 3V18a2.4 2.4 0 0 1-4.8 0v-3.8h-.2v7.3H3.5V4.5a1 1 0 0 1 1-1zM5.6 5.6v5h6.4v-5z',
    film: 'M3.5 4.5h17v15h-17zM5.3 6.3v2h2v-2zm0 4.7v2h2v-2zm0 4.7v2h2v-2zm11.4-9.4v2h2v-2zm0 4.7v2h2v-2zm0 4.7v2h2v-2zM9 6.3v11.4h6V6.3z',
    dumbbell: 'M1.5 10h2V7.5h2.6v9H3.5V14h-2zM22.5 10h-2V7.5h-2.6v9h2.6V14h2zM7.5 5.5h2.6v13H7.5zM13.9 5.5h2.6v13h-2.6zM10.1 11h3.8v2h-3.8z',
    book: 'M3.5 4.8c2.9-.9 5.8-.6 8.5 1.1 2.7-1.7 5.6-2 8.5-1.1v14.4c-2.9-.9-5.8-.6-8.5 1.1-2.7-1.7-5.6-2-8.5-1.1zM11.2 7.3v11h1.6v-11z',
    star: starPath(),
    house: 'M12 3.2 2.5 11.4l1.2 1.4 1.3-1.1v8.8h5.3v-5.6h3.4v5.6H19v-8.8l1.3 1.1 1.2-1.4z',
    building: 'M5 2.8h10v18.4H5zM15 8h4.5v13.2H15zM7.2 5.2v2h2v-2zm3.6 0v2h2v-2zM7.2 9v2h2V9zm3.6 0v2h2V9zm-3.6 3.8v2h2v-2zm3.6 0v2h2v-2zm-2 4.6v3.8h2.4v-3.8z',
    pin: 'M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.6 6.5 12.5 6.5 12.5S18.5 13.6 18.5 9A6.5 6.5 0 0 0 12 2.5zm0 4.1a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z'
  };
  const TXT = { P: 'P', yen: '¥' };
  MP.GL = GL;
  const p2d = {};
  function drawGlyph(g, name, x, y, size, color) {
    g.fillStyle = color;
    if (TXT[name]) { g.font = '700 ' + Math.round(size * 0.78) + 'px ' + MP.FF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TXT[name], x, y + size * 0.04); return; }
    const p = p2d[name] || (p2d[name] = new Path2D(GL[name] || GL.star));
    const k = size / 24;
    g.save(); g.translate(x - 12 * k, y - 12 * k); g.scale(k, k); g.fill(p, 'evenodd'); g.restore();
  }
  MP.drawGlyph = drawGlyph;
  MP.glyphSVG = function (name, size, color) {
    color = color || '#fff';
    if (TXT[name]) return '<svg class="ios-sf" width="' + size + '" height="' + size + '" viewBox="0 0 24 24"><text x="12" y="17.6" text-anchor="middle" font-size="17" font-weight="700" fill="' + color + '" font-family="-apple-system,\'OSSim Inter\',sans-serif">' + TXT[name] + '</text></svg>';
    return '<svg class="ios-sf" width="' + size + '" height="' + size + '" viewBox="0 0 24 24"><path d="' + (GL[name] || GL.star) + '" fill="' + color + '" fill-rule="evenodd"/></svg>';
  };
  MP.catIcon = function (cat, size) {
    const C = MP.CATS[cat] || MP.CATS.landmark;
    return '<span class="mp-cat-ic" style="width:' + size + 'px;height:' + size + 'px;background:' + C.color + '">' + MP.glyphSVG(C.glyph, Math.round(size * 0.6)) + '</span>';
  };
  function mix(hex, to, t) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
    const c = [16, 8, 0].map(sh => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t));
    return 'rgb(' + c.join(',') + ')';
  }
  MP.mix = mix;

  /* ---------- 标签（含避让），返回可点击的兴趣点 ---------- */
  MP.labels = function (g, V, c) {
    const { P, tx, ty, tw, s, sat, transit, W } = c;
    const w = V.w, h = V.h, FF = MP.FF, PX = W.PX, PY = W.PY;
    const boxes = (V.reserve || []).slice(), hits = [];
    const free = (x0, y0, x1, y1) => {
      if (x1 < 2 || x0 > w - 2 || y1 < 2 || y0 > h - 2) return false;
      for (let i = 0; i < boxes.length; i++) { const b = boxes[i]; if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return false; }
      return true;
    };
    const take = b => boxes.push(b);
    g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalAlpha = 1;
    const txt = (t, x, y, font, color, halo, align, hw) => {
      g.font = font; g.textAlign = align || 'center';
      if (halo) { g.strokeStyle = halo; g.lineWidth = hw || 3; g.strokeText(t, x, y); }
      g.fillStyle = color; g.fillText(t, x, y);
    };
    const setLS = v => { if ('letterSpacing' in g) g.letterSpacing = v; };

    /* 城市名 */
    if (s < 0.06) {
      g.globalAlpha = U.clamp((0.06 - s) / 0.015, 0, 1);
      setLS('3px'); const f = '700 21px ' + FF, x = tx(-200), y = ty(-500);
      txt('云川市', x, y, f, P.city, P.halo, 'center', 4); setLS('0px');
      take([x - 40, y - 14, x + 40, y + 14]); g.globalAlpha = 1;
    }
    /* 兴趣点 */
    const done = {};
    const poi = (p, force) => {
      if (V.hide && V.hide[p.id]) return;
      if (done[p.id]) return;
      if (transit && p.cat !== 'metro' && p.rank === 2 && !force) return;
      if (!transit && p.cat === 'metro' && s < 0.3) return;
      const C = MP.CATS[p.cat]; if (!C) return;
      const x = tx(p.x), y = ty(p.y);
      if (x < -30 || x > w + 30 || y < -30 || y > h + 30) return;
      const r = p.rank === 0 ? 11.5 : 10;
      const ib = [x - r - 1, y - r - 1, x + r + 1, y + r + 1];
      if (!free(ib[0], ib[1], ib[2], ib[3])) return;
      const font = '600 ' + (p.rank === 0 ? 12.5 : 11.5) + 'px ' + FF, wd = tw(p.name, font);
      let lb = [x + r + 3, y - 8, x + r + 5 + wd, y + 8], lx = x + r + 4, ly = y, al = 'left';
      if (!free(lb[0], lb[1], lb[2], lb[3])) {
        lb = [x - wd / 2 - 1, y + r + 2, x + wd / 2 + 1, y + r + 18]; lx = x; ly = y + r + 10; al = 'center';
        if (!free(lb[0], lb[1], lb[2], lb[3])) lb = null;
      }
      if (!lb && p.rank > 0 && !force) return;
      take(ib); if (lb) take(lb); done[p.id] = 1;
      g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 3; g.shadowOffsetY = 1;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = C.color; g.fill(); g.restore();
      if (V.dark || sat) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); }
      drawGlyph(g, C.glyph, x, y, r * 1.22, '#fff');
      if (lb) txt(p.name, lx, ly, font, sat ? '#fff' : V.dark ? mix(C.color, '#ffffff', 0.25) : mix(C.color, '#000000', C.color === '#f5b400' ? 0.4 : 0.22), P.halo, al);
      hits.push({ id: p.id, x, y, r: r + 7 });
    };
    if (V.boost) V.boost.forEach(p => poi(p, true));
    if (s > 0.045) W.pois.forEach(p => { if (p.rank === 0) poi(p); });
    /* 水面名称 */
    if (s > 0.03) {
      const f = '600 13px ' + FF;
      const lakeX = tx(W.LAKE.x), lakeY = ty(W.LAKE.y);
      if (free(lakeX - 20, lakeY - 9, lakeX + 20, lakeY + 9)) { setLS('2px'); txt('东湖', lakeX, lakeY, f, P.waterLabel, null); setLS('0px'); take([lakeX - 20, lakeY - 9, lakeX + 20, lakeY + 9]); }
      const sx = tx(8600), sy = ty(700);
      if (free(sx - 28, sy - 9, sx + 28, sy + 9)) { setLS('3px'); txt('云川湾', sx, sy, '600 14px ' + FF, P.waterLabel, null); setLS('0px'); }
      if (s > 0.5) { const px = tx(W.POND.x), py = ty(W.POND.y); if (free(px - 16, py - 8, px + 16, py + 8)) { txt('镜湖', px, py, '600 11px ' + FF, P.waterLabel, null); take([px - 16, py - 8, px + 16, py + 8]); } }
      // 江名沿着河道逐字排
      const chars = ['云', '川', '江'], gap = 19 / s;
      let lastX = -1e9;
      for (let x0 = -12000; x0 < 7000; x0 += 2600) {
        const sxp = tx(x0); if (sxp < 30 || sxp > w - 90 || Math.abs(sxp - lastX) < 260) continue;
        const pts = []; let x = x0;
        for (let i = 0; i < chars.length; i++) {
          const y = W.riverY(x), d = (W.riverY(x + 5) - W.riverY(x - 5)) / 10;
          pts.push([tx(x), ty(y), Math.atan(d)]);
          x += gap / Math.sqrt(1 + d * d);
        }
        if (pts.some(p => !free(p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8))) continue;
        pts.forEach((p, i) => { g.save(); g.translate(p[0], p[1]); g.rotate(p[2]); txt(chars[i], 0, 0, '600 13px ' + FF, P.waterLabel, null); g.restore(); take([p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8]); });
        lastX = sxp;
      }
    }
    /* 区名 */
    const dA = Math.min(U.clamp((s - 0.017) / 0.008, 0, 1), U.clamp((0.42 - s) / 0.1, 0, 1));
    if (dA > 0) {
      g.globalAlpha = dA; setLS('1.5px');
      const f = '600 ' + (s < 0.06 ? 12 : 13.5) + 'px ' + FF;
      W.districts.forEach(d => {
        const x = tx(d.x), y = ty(d.y), wd = tw(d.name, f) + d.name.length * 1.5;
        const b = [x - wd / 2, y - 9, x + wd / 2, y + 9];
        if (!free(b[0], b[1], b[2], b[3])) return;
        take(b); txt(d.name, x, y, f, P.district, P.halo, 'center', 3);
      });
      setLS('0px'); g.globalAlpha = 1;
    }
    /* 高速编号牌 */
    if (s > 0.028) {
      W.highways.forEach(hw => {
        let lx = -1e9, ly = -1e9;
        hw.pts.forEach((p, i) => {
          if (i % 3) return;
          const x = tx(p[0]), y = ty(p[1]);
          if (Math.hypot(x - lx, y - ly) < 300) return;
          const b = [x - 13, y - 8.5, x + 13, y + 8.5];
          if (!free(b[0], b[1], b[2], b[3])) return;
          take(b); lx = x; ly = y;
          g.beginPath(); g.roundRect ? g.roundRect(b[0], b[1], 26, 17, 4) : g.rect(b[0], b[1], 26, 17);
          g.fillStyle = V.dark ? '#2d7a4d' : '#2f8a52'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#fff'; g.stroke();
          txt(hw.name, x, y + 0.5, '700 10.5px ' + FF, '#fff', null);
        });
      });
    }
    /* 道路名 */
    const roadLabel = (e, font, color) => {
      const ax = tx(PX[e.a]), ay = ty(PY[e.a]), bx = tx(PX[e.b]), by = ty(PY[e.b]);
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (mx < 0 || mx > w || my < 0 || my > h) return;
      const name = W.lineNames[e.line], wd = tw(name, font), L = Math.hypot(bx - ax, by - ay);
      if (wd + 14 > L) return;
      let ang = Math.atan2(by - ay, bx - ax);
      if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const cs = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang)), ex = wd / 2 * cs + 7 * sn, ey = wd / 2 * sn + 7 * cs;
      const b = [mx - ex, my - ey, mx + ex, my + ey];
      if (!free(b[0], b[1], b[2], b[3])) return;
      take(b);
      g.save(); g.translate(mx, my); g.rotate(ang); txt(name, 0, 0.5, font, color, P.halo, 'center', 3); g.restore();
    };
    const posOf = e => e.vert ? Math.floor(e.a / W.NL) : e.a % W.NL;
    if (s > 0.1) {
      const f = '500 11.5px ' + FF;
      c.artEdges.forEach(e => { const p = posOf(e); if (s > 0.2 || p % 3 === 1) roadLabel(e, f, P.text); });
    }
    if (s > 0.12) W.pois.forEach(p => { if (p.rank === 1) poi(p); });
    if (s > 0.33) {
      const f = '500 10.5px ' + FF;
      const X0 = c.tx, mg = 40;
      W.edges.forEach(e => {
        if (e.cls !== 1) return; const p = posOf(e);
        if (s < 0.8 && p % 2 !== 1) return;
        const ax = X0(PX[e.a]); if (ax < -400 || ax > w + 400) return;
        const ay = ty(PY[e.a]); if (ay < -400 - mg || ay > h + 400) return;
        roadLabel(e, f, P.text);
      });
    }
    if (s > 0.27) W.pois.forEach(p => { if (p.rank === 2) poi(p); });
    if (transit && s > 0.09) {
      W.metro.stations.forEach(st => {
        const x = tx(st.x) + 8, y = ty(st.y), f = '600 11px ' + FF, wd = tw(st.name, f);
        const b = [x, y - 7, x + wd, y + 7]; if (!free(b[0], b[1], b[2], b[3])) return;
        take(b); txt(st.name, x, y, f, V.dark ? '#e5e5ea' : '#3a3a3c', P.halo, 'left');
      });
    }
    return hits;
  };

  /* ---------- 路径规划（格点路网上的 Dijkstra） ---------- */
  const SPEED = { drive: [6, 9.5], walk: [1.35, 1.35], bike: [4.3, 4.6], transit: [6.5, 9.5] };
  MP.route = function (W, from, to, mode, avoid) {
    mode = mode || 'drive';
    const sp = SPEED[mode];
    const s0 = W.nearNode(from.x, from.y), t0 = W.nearNode(to.x, to.y);
    const N = W.N, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), pe = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const heap = [];
    const push = (k, d) => { heap.push([d, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    dist[s0] = 0; push(s0, 0);
    while (heap.length) {
      const [d, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === t0) break;
      W.adj[k].forEach(n => {
        const e = W.edges[n], o = e.a === k ? e.b : e.a;
        let wgt = e.len / sp[e.cls === 2 ? 1 : 0] + (mode === 'drive' ? 11 : mode === 'bike' ? 3 : 0);
        if (avoid && avoid.has(n)) wgt *= 1.8;
        if (d + wgt < dist[o]) { dist[o] = d + wgt; prev[o] = k; pe[o] = n; push(o, d + wgt); }
      });
    }
    if (!isFinite(dist[t0])) return null;
    const nodes = [], used = [];
    for (let k = t0; k >= 0; k = prev[k]) { nodes.unshift(k); if (pe[k] >= 0) used.unshift(pe[k]); }
    const pts = [[from.x, from.y]].concat(nodes.map(k => [W.PX[k], W.PY[k]]), [[to.x, to.y]]);
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const ends = Math.hypot(from.x - W.PX[s0], from.y - W.PY[s0]) + Math.hypot(to.x - W.PX[t0], to.y - W.PY[t0]);
    let time = dist[t0] + ends / sp[0];
    if (mode === 'transit') time = time + 360;
    // 分段（换路即一段），给导航和"途经"用
    const steps = [];
    used.forEach(n => {
      const e = W.edges[n], last = steps[steps.length - 1];
      if (last && last.line === e.line) { last.len += e.len; last.edges.push(n); }
      else steps.push({ line: e.line, road: W.lineNames[e.line], len: e.len, edges: [n] });
    });
    const via = steps.slice().sort((a, b) => b.len - a.len)[0];
    return { pts, len, time, used: new Set(used), steps, via: via ? via.road : '', mode, walk: mode === 'walk' };
  };
  MP.fmtDist = m => m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' 米' : (m / 1000).toFixed(m < 100000 ? 1 : 0) + ' 公里';
  MP.fmtTime = sec => { const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? m + ' 分钟' : Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分钟' : ''); };

  /* ---------- 搜索 ---------- */
  MP.search = function (W, q) {
    q = (q || '').trim();
    if (!q) return [];
    const u = W.user, out = [];
    const dist = (x, y) => Math.hypot(x - u.x, y - u.y);
    W.pois.forEach(p => {
      const C = MP.CATS[p.cat];
      let sc = -1;
      if (p.name === q) sc = 100; else if (p.name.indexOf(q) === 0) sc = 80; else if (p.name.indexOf(q) >= 0) sc = 60;
      else if (C && (C.name.indexOf(q) >= 0 || q.indexOf(C.name.replace(/店$/, '')) >= 0)) sc = 40;
      if (sc < 0) return;
      out.push({ type: 'poi', poi: p, sc: sc - p.rank * 4 - dist(p.x, p.y) / 1500 });
    });
    Object.keys(W.lineNames).forEach(k => {
      const n = W.lineNames[k]; if (n.indexOf(q) < 0) return;
      const ks = []; const isV = k[0] === 'v', L = +k.slice(1);
      for (let i = 0; i < W.NL; i++) { const id = isV ? W.idx(L, i) : W.idx(i, L); if (W.alive[id]) ks.push(id); }
      if (!ks.length) return;
      let best = ks[0], bd = 1e18; ks.forEach(id => { const d = dist(W.PX[id], W.PY[id]); if (d < bd) { bd = d; best = id; } });
      if (!out.some(r => r.type === 'road' && r.name === n)) out.push({ type: 'road', name: n, x: W.PX[best], y: W.PY[best], sc: (n === q ? 90 : 50) });
    });
    W.districts.concat([{ name: '云川江', x: 0, y: W.riverY(0) }, { name: '东湖', x: W.LAKE.x, y: W.LAKE.y }, { name: '云川湾', x: 8000, y: 600 }]).forEach(d => {
      if (d.name.indexOf(q) >= 0) out.push({ type: 'area', name: d.name, x: d.x, y: d.y, sc: d.name === q ? 95 : 55 });
    });
    out.sort((a, b) => b.sc - a.sc);
    return out.slice(0, 40);
  };
  MP.nearbyCat = function (W, cats) {
    const u = W.user;
    return W.pois.filter(p => cats.indexOf(p.cat) >= 0).map(p => ({ type: 'poi', poi: p, d: Math.hypot(p.x - u.x, p.y - u.y) })).sort((a, b) => a.d - b.d).slice(0, 25);
  };
})();

/* ===========================================================
   iOS · 地图（四）：应用主体——画布、相机、手势（拖动惯性/滚轮/捏合/双击/长按）、
   当前位置圆点、选中地点大头针、右上按钮组、比例尺、天气、地图模式卡片
   底部面板与各页面在第五、六块（MP.sheetUI / MP.pages）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts;

  NS.sfDefine('mp-tram', 'r:5.5,3,13,14,3|s:M5.5 9.5h13|C:9,13.3,1.1|C:15,13.3,1.1|s:M8.5 17l-2 3.5M15.5 17l2 3.5');
  NS.sfDefine('mp-bike', 'c:5.8,16,3.6|c:18.2,16,3.6|s:M5.8 16l3.8-7h6.4l2.2 7M9.6 9l2.6 7h2.2l1.8-7M8.2 6.5h3');
  NS.sfDefine('mp-turn-right', 's:M7 21v-9a4 4 0 0 1 4-4h8M15 4l4 4-4 4');
  NS.sfDefine('mp-turn-left', 's:M17 21v-9a4 4 0 0 0-4-4H5M9 4 5 8l4 4');
  NS.sfDefine('mp-straight', 's:M12 21V4M6.5 9.5 12 4l5.5 5.5');
  NS.sfDefine('mp-swap', 's:M8 4v15M4.5 7.5 8 4l3.5 3.5M16 20V5M12.5 16.5 16 20l3.5-3.5');
  NS.sfDefine('mp-briefcase-fill', 'R:3,7,18,13,2.5|s:M9 7V5.2C9 4.5 9.5 4 10.2 4h3.6c.7 0 1.2.5 1.2 1.2V7');
  NS.sfDefine('mp-loc-north', 'f:M12 2.5 19.5 21 12 16.8 4.5 21z');
  MP.CATS.pin = { name: '已标记的位置', color: '#ff3b30', glyph: 'pin' };
  MP.CATS.me = { name: '我的位置', color: '#007aff', glyph: 'pin' };
  const MODES = [['explore', '探索'], ['driving', '驾车'], ['transit', '公交'], ['satellite', '卫星']];
  MP.MODES = MODES;
  const SMIN = 0.016, SMAX = 4.2;

  NS.defineApp({
    id: 'maps', name: '地图', icon: 'maps', category: 'travel', statusBar: 'auto', bg: '#f6f3ec',
    shortcuts: [{ title: '标记我的位置', icon: 'location-fill', action: 'mark' }, { title: '分享我的位置', icon: 'share', action: 'share' }, { title: '搜索附近', icon: 'magnifyingglass', action: 'search' }],
    render(view, api) {
      const W = MP.world();
      const sf = (n, o) => NS.sf(n, o);
      const root = U.h('<div class="mp">' +
        '<canvas class="mp-cv"></canvas>' +
        '<div class="mp-ov"><div class="mp-user"><i class="mp-u-cone"></i><i class="mp-u-halo"></i><i class="mp-u-dot"></i></div><div class="mp-pin"></div></div>' +
        '<div class="mp-sbar"></div>' +
        '<div class="mp-ctrls"><div class="mp-cgrp"><button class="mp-cbtn" data-a="mode">' + sf('map', { size: 22, weight: 1.8 }) + '</button><i></i>' +
        '<button class="mp-cbtn" data-a="loc"></button></div></div>' +
        '<div class="mp-scale"><div class="mp-scale-t"><span>0</span><span class="m"></span><span class="e"></span></div><div class="mp-scale-bar"><i></i><i></i></div></div>' +
        '<div class="mp-wx"><span class="t">' + sf('sun-max-fill', { size: 15, color: '#ffcc00' }) + '<b>18°</b></span><span class="a">AQI 42 <i></i></span></div>' +
        '</div>');
      view.appendChild(root);
      const cv = U.q('.mp-cv', root), userEl = U.q('.mp-user', root), pinEl = U.q('.mp-pin', root);
      const ctrls = U.q('.mp-ctrls', root), scaleEl = U.q('.mp-scale', root), wxEl = U.q('.mp-wx', root), locBtn = U.q('[data-a=loc]', root);
      const R = MP.renderer(cv);
      const cam = { x: W.user.x, y: W.user.y, s: 0.4 };
      const me = { x: W.user.x, y: W.user.y, heading: W.user.heading };
      let Wd = api.screen.w, Hd = api.screen.h, K = 1, dirty = true, raf = 0, hits = [], anim = null, follow = true;
      const M = { api, W, root, cam, me, U, NS, sel: null, route: null, boost: null, mode: api.store.get('mode', 'explore') };

      /* ---------- 尺寸 ---------- */
      function resize() {
        Wd = api.screen.w; Hd = api.screen.h;
        K = Math.min(3, ((OSSim.screen && OSSim.screen.scale) || 1) * (window.devicePixelRatio || 1));
        cv.width = Math.round(Wd * K); cv.height = Math.round(Hd * K);
        cv.style.width = Wd + 'px'; cv.style.height = Hd + 'px';
        if (M.sheet) M.sheet.relayout();
        invalidate();
      }
      const clampS = s => U.clamp(s, SMIN, SMAX);
      const clampCam = () => { cam.x = U.clamp(cam.x, -12000, 12000); cam.y = U.clamp(cam.y, -12000, 12000); };
      const w2s = (x, y) => [(x - cam.x) * cam.s + Wd / 2, (y - cam.y) * cam.s + Hd / 2];
      const s2w = (x, y) => [cam.x + (x - Wd / 2) / cam.s, cam.y + (y - Hd / 2) / cam.s];
      M.w2s = w2s; M.s2w = s2w;
      function zoomAtRaw(sx, sy, ns) {
        const [wx, wy] = s2w(sx, sy);
        cam.s = clampS(ns); cam.x = wx - (sx - Wd / 2) / cam.s; cam.y = wy - (sy - Hd / 2) / cam.s; clampCam();
      }

      /* ---------- 帧循环 ---------- */
      const wheel = { active: false, target: 0.3, ax: 0, ay: 0 };
      function loop(now) {
        raf = 0;
        if (anim) { if (anim(now)) anim = null; dirty = true; }
        if (wheel.active) {
          const l = Math.log(cam.s), lt = Math.log(wheel.target), nl = l + (lt - l) * 0.28;
          if (Math.abs(lt - nl) < 0.003) { zoomAtRaw(wheel.ax, wheel.ay, wheel.target); wheel.active = false; } else zoomAtRaw(wheel.ax, wheel.ay, Math.exp(nl));
          dirty = true;
        }
        if (M.tick && M.tick(now)) dirty = true;
        if (dirty) { dirty = false; paint(); }
        if (anim || wheel.active || M.ticking) raf = requestAnimationFrame(loop);
      }
      function kick() { if (!raf) raf = requestAnimationFrame(loop); }
      function invalidate() { dirty = true; kick(); }
      M.invalidate = invalidate; M.kick = kick;

      let lastS = 0, scaleT = 0;
      function paint() {
        const [ux, uy] = w2s(me.x, me.y);
        const reserve = [[ux - 16, uy - 16, ux + 16, uy + 16]];
        if (M.sel) { const [px, py] = w2s(M.sel.x, M.sel.y); reserve.push([px - 26, py - 58, px + 26, py + 24]); }
        hits = R.draw({ w: Wd, h: Hd, k: K, cam, dark: api.isDark(), mode: M.mode, route: M.route && M.route.main, alt: M.route && M.route.alt,
          hide: M.sel ? { [M.sel.id]: 1 } : null, boost: M.boost, reserve });
        userEl.style.transform = 'translate3d(' + ux + 'px,' + uy + 'px,0)';
        U.q('.mp-u-cone', userEl).style.transform = 'rotate(' + me.heading + 'deg)';
        if (M.sel) { const [px, py] = w2s(M.sel.x, M.sel.y); pinEl.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)'; }
        if (Math.abs(cam.s - lastS) > 1e-6) { lastS = cam.s; paintScale(); }
      }
      function paintScale() {
        const target = 90 / cam.s;
        const nice = [10, 20, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000].reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a);
        const px = nice * cam.s, f = n => n >= 1000 ? (n / 1000) + '' : n + '';
        U.q('.mp-scale-bar', scaleEl).style.width = px + 'px';
        U.q('.mp-scale-t', scaleEl).style.width = px + 'px';
        U.q('.mp-scale-t .m', scaleEl).textContent = f(nice / 2);
        U.q('.mp-scale-t .e', scaleEl).textContent = f(nice) + (nice >= 1000 ? ' 公里' : ' 米');
        scaleEl.classList.add('on');
        clearTimeout(scaleT); scaleT = setTimeout(() => scaleEl.classList.remove('on'), 2200);
      }

      /* ---------- 相机动画 ---------- */
      const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      function animate(dur, fn, ease) {
        const t0 = performance.now(), E = ease || easeIO;
        wheel.active = false;
        anim = now => { const t = Math.min(1, (now - t0) / dur); fn(E(t)); clampCam(); return t >= 1; };
        kick();
      }
      // 把世界点 (x,y) 移到"可见区域"（状态栏以下、面板以上）的中心
      function visCenterY(sheetTop) { const top = api.screen.sat + 10, bot = sheetTop == null ? (M.sheet ? M.sheet.top() : Hd) : sheetTop; return (top + Math.max(top + 120, bot)) / 2; }
      M.flyTo = function (x, y, s, o) {
        o = o || {};
        s = clampS(s || cam.s);
        const tyc = y + (Hd / 2 - visCenterY(o.sheetTop)) / s;
        const fx = cam.x, fy = cam.y, l0 = Math.log(cam.s), l1 = Math.log(s);
        const far = Math.hypot(x - fx, tyc - fy) * Math.min(cam.s, s);
        const bump = far > Wd * 1.4 ? Math.min(2.2, Math.log(far / (Wd * 0.9))) : 0;
        const dur = o.dur || U.clamp(450 + far * 0.25, 500, 1300);
        animate(dur, e => { cam.s = Math.exp(l0 + (l1 - l0) * e - bump * Math.sin(Math.PI * e)); cam.x = fx + (x - fx) * e; cam.y = fy + (tyc - fy) * e; });
      };
      M.fitPts = function (pts, o) {
        o = o || {};
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
        const top = api.screen.sat + 60, bot = o.sheetTop != null ? o.sheetTop : M.sheet.top();
        const s = Math.min((Wd - 80) / Math.max(60, x1 - x0), (Math.max(120, bot - top) - 70) / Math.max(60, y1 - y0));
        M.flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.min(s, 1.2), o);
      };
      function fling(vx, vy) {
        let last = performance.now();
        anim = now => {
          const dt = Math.min(0.05, (now - last) / 1000); last = now;
          const f = Math.exp(-dt * 4.2); vx *= f; vy *= f;
          cam.x -= vx * dt / cam.s; cam.y -= vy * dt / cam.s; clampCam();
          return Math.hypot(vx, vy) < 14;
        };
        kick();
      }
      function zoomTo(sx, sy, ns, dur) {
        const [wx, wy] = s2w(sx, sy), l0 = Math.log(cam.s), l1 = Math.log(clampS(ns));
        animate(dur || 360, e => { cam.s = Math.exp(l0 + (l1 - l0) * e); cam.x = wx - (sx - Wd / 2) / cam.s; cam.y = wy - (sy - Hd / 2) / cam.s; }, t => 1 - Math.pow(1 - t, 3));
      }
      function setFollow(v) {
        follow = v;
        locBtn.innerHTML = sf(v ? 'location-fill' : 'location', { size: 20, weight: 1.8 });
        locBtn.classList.toggle('on', v);
      }
      M.setFollow = setFollow;
      M.goMe = function (s) { setFollow(true); M.flyTo(me.x, me.y, s || Math.max(cam.s, 0.32)); };

      /* ---------- 手势 ---------- */
      const local = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * Wd, y: (e.clientY - r.top) / r.height * Hd }; };
      const pts = new Map();
      let G = null, lpT = 0, lastTap = null;
      cv.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        anim = null; wheel.active = false;
        const p = local(e); p.t = performance.now();
        pts.set(e.pointerId, p);
        if (M.closeModes && M.modesOpen) M.closeModes();
        if (pts.size === 1) {
          G = { type: 'pan', sx: p.x, sy: p.y, cx: cam.x, cy: cam.y, moved: false, smp: [p], t0: p.t, id: e.pointerId };
          clearTimeout(lpT);
          lpT = setTimeout(() => { if (G && G.type === 'pan' && !G.moved) { G.long = true; dropPin(G.sx, G.sy); } }, 560);
        } else if (pts.size === 2) {
          clearTimeout(lpT);
          const [a, b] = Array.from(pts.values());
          const m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
          G = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, wm: s2w(m[0], m[1]), s0: cam.s, m0: m, moved: false, t0: performance.now() };
        }
      });
      cv.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId) || !G) return;
        const p = local(e); p.t = performance.now(); pts.set(e.pointerId, p);
        if (G.type === 'pan') {
          const dx = p.x - G.sx, dy = p.y - G.sy;
          if (!G.moved && Math.hypot(dx, dy) < 6) return;
          if (!G.moved) { G.moved = true; clearTimeout(lpT); if (follow) setFollow(false); }
          cam.x = G.cx - dx / cam.s; cam.y = G.cy - dy / cam.s; clampCam();
          G.smp.push(p); while (G.smp.length > 2 && p.t - G.smp[0].t > 100) G.smp.shift();
          invalidate();
        } else {
          const [a, b] = Array.from(pts.values());
          const d = Math.hypot(a.x - b.x, a.y - b.y), m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
          if (!G.moved && Math.abs(d - G.d0) < 5 && Math.hypot(m[0] - G.m0[0], m[1] - G.m0[1]) < 5) return;
          G.moved = true; if (follow) setFollow(false);
          cam.s = clampS(G.s0 * d / G.d0);
          cam.x = G.wm[0] - (m[0] - Wd / 2) / cam.s; cam.y = G.wm[1] - (m[1] - Hd / 2) / cam.s; clampCam();
          invalidate();
        }
      });
      const up = e => {
        if (!pts.has(e.pointerId)) return;
        const p = local(e);
        pts.delete(e.pointerId);
        clearTimeout(lpT);
        if (!G) return;
        if (G.type === 'pinch') {
          if (!G.moved && performance.now() - G.t0 < 300 && pts.size === 1) { G.tapTwo = true; }
          if (pts.size === 1) {
            const q = Array.from(pts.values())[0];
            const two = G.tapTwo;
            G = { type: 'pan', sx: q.x, sy: q.y, cx: cam.x, cy: cam.y, moved: true, smp: [q], t0: q.t, afterPinch: true, tapTwo: two };
          } else G = null;
          return;
        }
        if (pts.size) return;
        const g = G; G = null;
        if (g.tapTwo) { zoomTo(Wd / 2, Hd / 2, cam.s / 2); return; }
        if (g.long || e.type === 'pointercancel') return;
        if (!g.moved) { tap(p); return; }
        const a = g.smp[0], now = performance.now();
        if (now - (g.smp[g.smp.length - 1].t) > 80 || g.afterPinch) return;
        const dt = Math.max(16, now - a.t);
        const vx = (p.x - a.x) / dt * 1000, vy = (p.y - a.y) / dt * 1000;
        if (Math.hypot(vx, vy) > 80) fling(U.clamp(vx, -4000, 4000), U.clamp(vy, -4000, 4000));
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', e => e.preventDefault());
      function tap(p) {
        const now = performance.now();
        if (lastTap && now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30) { lastTap = null; zoomTo(p.x, p.y, cam.s * 2); return; }
        lastTap = { x: p.x, y: p.y, t: now };
        const [ux, uy] = w2s(me.x, me.y);
        if (Math.hypot(p.x - ux, p.y - uy) < 16) { M.select(meSpot()); return; }
        let best = null, bd = 1e9;
        hits.forEach(hh => { const d = Math.hypot(p.x - hh.x, p.y - hh.y); if (d < hh.r && d < bd) { bd = d; best = hh; } });
        if (best) { const poi = W.findPOI(best.id); if (poi) { M.select(poi, { fromMap: true }); return; } }
        if (M.sel && !M.route) M.deselect();
      }
      api.listen(cv, 'wheel', e => {
        e.preventDefault(); anim = null;
        const p = local(e), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        if (!wheel.active) wheel.target = cam.s;
        wheel.target = clampS(wheel.target * Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0024)));
        wheel.ax = p.x; wheel.ay = p.y; wheel.active = true;
        if (follow) setFollow(false);
        kick();
      }, { passive: false });
      api.listen(cv, 'dblclick', e => e.preventDefault());

      function nearestRoad(x, y) {
        const k = W.nearNode(x, y), I = k % W.NL, J = Math.floor(k / W.NL);
        return W.lineNames[(I % 3 === 0 || J % 3 !== 0) ? 'v' + I : 'h' + J];
      }
      M.nearestRoad = nearestRoad;
      function districtOf(x, y) { let b = W.districts[0], bd = 1e18; W.districts.forEach(d => { const dd = (d.x - x) ** 2 + (d.y - y) ** 2; if (dd < bd) { bd = dd; b = d; } }); return b.name; }
      M.districtOf = districtOf;
      function meSpot() { return { id: 'me', name: '我的位置', cat: 'me', x: me.x, y: me.y, addr: nearestRoad(me.x, me.y) + '附近 · ' + districtOf(me.x, me.y) }; }
      function dropPin(sx, sy) {
        NS.haptic(10);
        const [x, y] = s2w(sx, sy);
        M.select({ id: 'drop', name: '已标记的位置', cat: 'pin', x, y, addr: nearestRoad(x, y) + '附近 · ' + districtOf(x, y) }, { fromMap: true });
      }
      M.dropPin = () => { const [x, y] = [me.x, me.y]; M.select({ id: 'drop', name: '已标记的位置', cat: 'pin', x: x + 1, y: y + 1, addr: nearestRoad(x, y) + '附近 · ' + districtOf(x, y) }); };

      /* ---------- 选中地点的大头针 ---------- */
      M.showPin = function (p) {
        if (!p) { pinEl.className = 'mp-pin'; pinEl.innerHTML = ''; invalidate(); return; }
        const C = MP.CATS[p.cat] || MP.CATS.landmark;
        pinEl.className = 'mp-pin on' + (p.cat === 'pin' ? ' is-drop' : '') + (p.id === 'me' ? ' is-me' : '');
        pinEl.style.setProperty('--pc', C.color);
        pinEl.innerHTML = p.id === 'me' ? '' : '<div class="mp-pin-in"><div class="mp-pin-head">' + (p.cat === 'pin' ? '<i class="mp-pin-dot"></i>' : MP.glyphSVG(C.glyph, 24)) + '</div><i class="mp-pin-tail"></i></div>' +
          '<b class="mp-pin-name">' + U.esc(p.name) + '</b>';
        invalidate();
      };

      /* ---------- 右上按钮 ---------- */
      setFollow(true);
      U.on(ctrls, 'click', '.mp-cbtn', (e, b) => {
        const a = b.getAttribute('data-a');
        if (a === 'loc') {
          // 设置 › 隐私与安全性 › 定位服务 关闭时无法定位
          if (api.sys.settings['o.locOn'] === false) { api.alert({ title: '定位服务已关闭', message: '要让"地图"确定你的位置，请在"设置 › 隐私与安全性 › 定位服务"中打开定位服务。', buttons: [{ text: '设置', onTap: () => api.open('settings', { page: 'privacy' }) }, { text: '好', style: 'cancel' }] }); return; }
          if (follow) { M.flyTo(me.x, me.y, 0.9); } else M.goMe();
        }
        if (a === 'mode') M.openModes();
      });

      /* ---------- 地图模式卡片 ---------- */
      const modes = U.h('<div class="mp-modes"><div class="mp-md-dim"></div><div class="mp-md-card"><div class="mp-md-head"><b>选取地图</b><button class="mp-round" data-a="x">' + sf('xmark', { size: 13, weight: 2.8 }) + '</button></div>' +
        '<div class="mp-md-grid">' + MODES.map(m => '<button class="mp-md-tile" data-m="' + m[0] + '"><span class="mp-md-th"><canvas></canvas></span><span class="mp-md-l">' + m[1] + '</span></button>').join('') + '</div></div></div>');
      root.appendChild(modes);
      const thumbs = U.qa('.mp-md-tile', modes).map(t => ({ el: t, m: t.getAttribute('data-m'), cv: U.q('canvas', t), r: null }));
      function paintThumbs() {
        const k = Math.min(3, ((OSSim.screen && OSSim.screen.scale) || 1) * (window.devicePixelRatio || 1));
        thumbs.forEach(t => {
          const bw = t.cv.parentNode.clientWidth || 160, bh = t.cv.parentNode.clientHeight || 96;
          t.cv.width = Math.round(bw * k); t.cv.height = Math.round(bh * k);
          t.cv.style.width = bw + 'px'; t.cv.style.height = bh + 'px';
          if (!t.r) t.r = MP.renderer(t.cv);
          const ts = cam.s * bw / Wd * 1.1, [, cyy] = s2w(Wd / 2, visCenterY());
          t.r.draw({ w: bw, h: bh, k, cam: { x: cam.x, y: cyy, s: ts }, dark: api.isDark(), mode: t.m, reserve: [] });
          t.el.classList.toggle('on', t.m === M.mode);
        });
      }
      M.openModes = function () { modes.classList.add('on'); M.modesOpen = true; requestAnimationFrame(paintThumbs); };
      M.closeModes = function () { modes.classList.remove('on'); M.modesOpen = false; };
      U.on(modes, 'click', '[data-a=x], .mp-md-dim', () => M.closeModes());
      U.on(modes, 'click', '.mp-md-tile', (e, t) => { setMode(t.getAttribute('data-m')); thumbs.forEach(x => x.el.classList.toggle('on', x.m === M.mode)); });
      function setMode(m) {
        M.mode = m; api.store.set('mode', m);
        root.setAttribute('data-mode', m);
        api.setStatusBar(m === 'satellite' ? 'light' : 'auto');
        invalidate();
      }
      M.setMode = setMode;

      /* ---------- 面板联动：按钮组、比例尺、天气跟着面板顶边走 ---------- */
      M.onSheet = function (top) {
        const hide = top < Hd * 0.42;
        ctrls.classList.toggle('hid', hide);
        scaleEl.classList.toggle('hid', hide);
        wxEl.style.transform = 'translate3d(0,' + (top - 46) + 'px,0)';
        scaleEl.style.transform = 'translate3d(0,' + (top - 40) + 'px,0)';
        wxEl.classList.toggle('hid', top < Hd * 0.5 || !!M.route);
        root.classList.toggle('sheet-high', top < Hd * 0.3);
      };

      /* ---------- 面板与页面（第五、六块） ---------- */
      MP.sheetUI(M);
      MP.pages(M);
      resize();
      setMode(M.mode);
      // 初始：当前位置位于面板上方的可见区域中央
      cam.y = me.y + (Hd / 2 - visCenterY()) / cam.s;
      paintScale();

      api.on('resize', resize);
      api.on('theme', () => { invalidate(); if (M.modesOpen) paintThumbs(); });
      return {
        onShow(params) {
          resize();
          if (params && params.q) M.searchFor && M.searchFor(params.q);
        },
        onHide() { M.closeModes(); },
        onAction(a) {
          if (a === 'mark') { M.dropPin(); }
          else if (a === 'share') { M.goMe(); M.copy('https://maps.yunchuan.cn/?ll=' + M.coordText(me.x, me.y).replace(/[° NE]/g, ''), '已拷贝我的位置链接'); }
          else if (a === 'search') { M.focusSearch && M.focusSearch(); }
        },
        onTerminate() { if (raf) cancelAnimationFrame(raf); clearTimeout(scaleT); clearTimeout(lpT); }
      };
    }
  });
})();

/* ===========================================================
   iOS · 地图（五）：可拖动毛玻璃面板（小/中/大三档吸附）+ 首页 / 搜索 / 结果列表
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts;
  const sf = (n, o) => NS.sf(n, o);
  MP.P = MP.P || {};

  MP.sheetUI = function (M) {
    const { api, root } = M;
    const el = U.h('<div class="mp-sheet"><div class="mp-sh-grab"></div><div class="mp-sh-head"></div><div class="mp-sh-body ios-scroll"><div class="mp-sh-inner"></div></div></div>');
    root.appendChild(el);
    let head = U.q('.mp-sh-head', el), inner = U.q('.mp-sh-inner', el);
    const body = U.q('.mp-sh-body', el);
    let y = 0, y0 = 0, det = 'medium', sp = null;
    const H = () => api.screen.h;
    const D = () => {
      const h = H(), sat = api.screen.sat, sab = api.screen.sab;
      return { small: h - sab - (M.smallH || 62), medium: Math.round(h * (api.screen.small ? 0.42 : 0.5)), large: sat + 8 };
    };
    const rub = x => 70 * (1 - 1 / (x / 140 + 1));
    function setY(v) {
      y = v;
      const d = D();
      el.style.transform = 'translate3d(0,' + (y - d.large) + 'px,0)';
      const large = y <= d.large + 1;
      if (large !== el.classList.contains('is-large')) { el.classList.toggle('is-large', large); if (!large) body.scrollTop = 0; }
      M.onSheet && M.onSheet(y);
    }
    function go(name, v0) {
      det = name;
      if (sp) sp.stop();
      const to = D()[name];
      sp = NS.spring({ from: y, to, velocity: v0 || 0, response: 0.42, damping: 0.86, onUpdate: setY });
      return sp.promise;
    }
    api.pan(el, {
      axis: 'y',
      filter: e => !e.target.closest('input, textarea'),
      start(p, e) {
        const inBody = e.target.closest('.mp-sh-body');
        if (inBody && el.classList.contains('is-large') && (body.scrollTop > 0 || p.dy < 0)) return false;
        if (sp) sp.stop();
        y0 = y;
      },
      move(p) {
        const d = D(); let ny = y0 + p.dy;
        if (ny < d.large) ny = d.large - rub(d.large - ny);
        if (ny > d.small) ny = d.small + rub(ny - d.small);
        setY(ny);
      },
      end(p) {
        const d = D(), proj = y + p.vy * 0.2;
        const allowed = M.detents || ['small', 'medium', 'large'];
        let best = allowed[0], bd = 1e9;
        allowed.forEach(k => { const dd = Math.abs(d[k] - proj); if (dd < bd) { bd = dd; best = k; } });
        go(best, p.vy);
        if (document.activeElement && document.activeElement.blur && best !== 'large') document.activeElement.blur();
      }
    });
    U.q('.mp-sh-grab', el).addEventListener('click', () => go(det === 'large' ? 'medium' : det === 'medium' ? 'large' : 'medium'));
    const ctl = {
      el, body,
      get head() { return head; }, get inner() { return inner; },
      top: () => y, D, go,
      get detent() { return det; },
      relayout() { const d = D(); el.style.top = d.large + 'px'; el.style.height = (H() - d.large) + 'px'; setY(d[det]); },
      setContent(h, b) {
        const ni = U.h('<div class="mp-sh-inner"></div>');
        inner.replaceWith(ni); inner = ni;
        if (h && h.nodeType && h.parentNode === head) Array.from(head.childNodes).forEach(n => { if (n !== h) n.remove(); });
        else {
          const nh = U.h('<div class="mp-sh-head"></div>'); head.replaceWith(nh); head = nh;
          if (h) typeof h === 'string' ? head.innerHTML = h : head.appendChild(h);
        }
        if (b) typeof b === 'string' ? inner.innerHTML = b : inner.appendChild(b);
        body.scrollTop = 0;
        inner.classList.remove('mp-fadein'); void inner.offsetWidth; inner.classList.add('mp-fadein');
      }
    };
    M.sheet = ctl;
    det = 'medium';
    return ctl;
  };

  /* ---------- 页面调度 ---------- */
  MP.pages = function (M) {
    const { api, W, me } = M;
    const S = M.sheet;
    const dist = p => Math.hypot(p.x - me.x, p.y - me.y);
    M.dist = dist;
    M.favs = () => api.store.get('favs', []);
    M.isFav = id => M.favs().indexOf(id) >= 0;
    M.toggleFav = id => { const f = M.favs(), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.push(id); api.store.set('favs', f); api.toast(i >= 0 ? '已从收藏中移除' : '已添加到收藏', { icon: 'star-fill' }); };
    M.coordText = (x, y) => (30.2741 - y / 111000).toFixed(5) + '° N, ' + (120.1551 + x / 96000).toFixed(5) + '° E';
    M.copy = (text, msg) => { try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} api.toast(msg, { icon: 'square-on-square' }); };
    let recents = api.store.get('recents', [{ t: 'poi', id: 'museum' }, { t: 'q', q: '咖啡' }, { t: 'poi', id: 'univ' }, { t: 'poi', id: 'mall' }, { t: 'poi', id: 'theater' }]);
    M.addRecent = r => {
      recents = recents.filter(x => !(x.t === r.t && (x.id && x.id === r.id || x.q && x.q === r.q)));
      recents.unshift(r); recents = recents.slice(0, 12); api.store.set('recents', recents);
    };
    M.showPage = function (name, data, detent) {
      M.page = name; M.pageData = data;
      M.detents = null; M.smallH = 62;
      const pg = MP.P[name](M, data);
      S.el.setAttribute('data-page', name);
      S.setContent(pg.head, pg.body);
      pg.bind && pg.bind(S.head, S.inner);
      if (detent !== false) S.go(detent || pg.detent || 'medium');
    };
    M.catRow = (cat, title, sub, attrs, right) => '<div class="mp-row ios-pressable" ' + (attrs || '') + '>' + MP.catIcon(cat, 36) +
      '<div class="mp-row-m"><div class="mp-row-t">' + title + '</div>' + (sub ? '<div class="mp-row-s">' + sub + '</div>' : '') + '</div>' + (right || '') + '</div>';

    /* ---------- 搜索栏（首页与搜索页共用，常驻） ---------- */
    const userName = (api.sys.settings && api.sys.settings.userName) || '我';
    const srow = U.h('<div class="mp-srow"><label class="mp-sfield">' + sf('magnifyingglass', { size: 17, weight: 2.2 }) +
      '<input type="search" enterkeyhint="search" placeholder="搜索地图" autocomplete="off"><button class="mp-sclear">' + sf('xmark-circle-fill', { size: 17 }) + '</button>' +
      '<span class="mp-smic">' + sf('mic-fill', { size: 17 }) + '</span></label><button class="mp-av">' + NS.avatarHTML(userName, 36, { color: '#8e9aaf' }) + '</button>' +
      '<button class="mp-scancel ios-btn">取消</button></div>');
    const input = U.q('input', srow);
    const syncClear = () => srow.classList.toggle('has-text', !!input.value);
    input.addEventListener('focus', () => { srow.classList.add('focused'); if (M.page !== 'search') M.showPage('search', null, 'large'); });
    input.addEventListener('input', () => { syncClear(); if (M.page === 'search') paintSearch(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(input.value.trim()); } });
    U.q('.mp-sclear', srow).addEventListener('click', e => { e.preventDefault(); input.value = ''; syncClear(); input.focus(); if (M.page === 'search') paintSearch(); });
    U.q('.mp-scancel', srow).addEventListener('click', () => { input.value = ''; syncClear(); srow.classList.remove('focused'); input.blur(); M.boost = null; M.invalidate(); M.showPage('home', null, 'medium'); });
    U.q('.mp-av', srow).addEventListener('click', () => api.sheet({ title: userName, items: [
      { text: '查看收藏', onTap: () => M.showPage('list', { title: '收藏', items: ['home', 'work', 'people-park'].concat(M.favs()).map(W.findPOI).filter(Boolean) }) },
      { text: '清除最近项目', style: 'destructive', onTap: () => { recents = []; api.store.set('recents', recents); if (M.page === 'home') M.showPage('home', null, false); } }] }));
    M.focusSearch = () => { M.deselect && M.sel && M.deselect(true); M.showPage('search', null, 'large'); setTimeout(() => input.focus(), 380); };
    M.searchFor = q => { input.value = q; syncClear(); submit(q); };

    function submit(q) {
      if (!q) return;
      input.blur(); srow.classList.remove('focused');
      M.addRecent({ t: 'q', q });
      const res = MP.search(W, q);
      const pois = res.filter(r => r.type === 'poi');
      if (res.length && (res[0].sc >= 90 || res.length === 1)) return openResult(res[0]);
      if (!res.length) { M.showPage('list', { title: q, items: [] }); return; }
      M.showPage('list', { title: q, items: pois.length ? pois.map(r => r.poi) : [], extra: res.filter(r => r.type !== 'poi') });
    }
    function openResult(r) {
      if (r.type === 'poi') M.select(r.poi);
      else M.select({ id: 'area-' + r.name, name: r.name, cat: r.type === 'road' ? 'landmark' : 'landmark', x: r.x, y: r.y, area: r.type, addr: r.type === 'road' ? '道路 · 云川市' : '云川市' }, { zoom: r.type === 'area' ? 0.12 : 0.5 });
    }
    M.openResult = openResult;

    /* ---------- 首页 ---------- */
    MP.P.home = function () {
      const fav = (id, icon, color, label) => { const p = W.findPOI(id); return '<button class="mp-fav" data-poi="' + id + '"><span class="mp-fav-ic">' + sf(icon, { size: 26, color }) + '</span><b>' + label + '</b><small>' + MP.fmtDist(dist(p)) + '</small></button>'; };
      const recRows = recents.slice(0, 5).map((r, i) => {
        if (r.t === 'q') return '<div class="mp-row ios-pressable" data-rq="' + U.esc(r.q) + '"><span class="mp-cat-ic mp-gray-ic" style="width:36px;height:36px">' + sf('magnifyingglass', { size: 18, weight: 2.4, color: '#fff' }) + '</span><div class="mp-row-m"><div class="mp-row-t">' + U.esc(r.q) + '</div><div class="mp-row-s">搜索附近</div></div></div>';
        const p = W.findPOI(r.id); if (!p) return '';
        return M.catRow(p.cat, U.esc(p.name), MP.fmtDist(dist(p)) + ' · ' + U.esc(p.addr), 'data-poi="' + p.id + '"');
      }).join('');
      const guides = [['云川城市漫步', '12 个地点', 'linear-gradient(150deg,#ff9a62,#ff5e7e)', 'walk'], ['江边咖啡馆', '8 个地点', 'linear-gradient(150deg,#5ac8fa,#3a7bd5)', 'cafe'], ['周末遛娃好去处', '9 个地点', 'linear-gradient(150deg,#7ed957,#2fa86b)', 'kids']];
      const userFavs = M.favs().map(id => W.findPOI(id)).filter(Boolean).map(p => { const C = MP.CATS[p.cat] || MP.CATS.landmark; return '<button class="mp-fav" data-poi="' + p.id + '"><span class="mp-fav-ic">' + MP.glyphSVG(C.glyph, 26, C.color) + '</span><b>' + U.esc(p.name) + '</b><small>' + MP.fmtDist(dist(p)) + '</small></button>'; }).join('');
      const b = '<div class="mp-sec"><div class="mp-sec-h"><b>收藏</b><button class="ios-btn" data-a="fav-more">更多</button></div>' +
        '<div class="mp-card"><div class="mp-favs ios-hscroll"><div class="mp-favs-in">' + fav('home', 'house-fill', '#007aff', '家') + fav('work', 'mp-briefcase-fill', '#a2845e', '公司') + fav('people-park', 'location-fill', '#34c759', '人民公园') + userFavs +
        '<button class="mp-fav" data-fav="add"><span class="mp-fav-ic">' + sf('plus', { size: 24, weight: 2.4, color: 'var(--ios-blue)' }) + '</span><b>添加</b><small>&nbsp;</small></button></div></div></div></div>' +
        '<div class="mp-sec"><div class="mp-sec-h"><b>最近</b><button class="ios-btn" data-a="clear-rec">清除</button></div><div class="mp-card mp-list">' + (recRows || '<div class="mp-empty-row">没有最近项目</div>') + '</div></div>' +
        '<div class="mp-sec"><div class="mp-sec-h"><b>精选指南</b></div><div class="mp-guides ios-hscroll"><div class="mp-guides-in">' +
        guides.map(g => '<button class="mp-guide" data-g="' + g[3] + '" style="background:' + g[2] + '"><span class="mp-guide-art"></span><b>' + g[0] + '</b><small>' + g[1] + '</small></button>').join('') + '</div></div></div>';
      return {
        head: srow, body: b, detent: 'medium',
        bind(h, el) {
          srow.classList.remove('focused');
          U.on(el, 'click', '[data-poi]', (e, n) => { const p = W.findPOI(n.getAttribute('data-poi')); if (p) M.select(p); });
          U.on(el, 'click', '[data-rq]', (e, n) => M.searchFor(n.getAttribute('data-rq')));
          U.on(el, 'click', '[data-fav=add]', () => M.focusSearch());
          U.on(el, 'click', '[data-a=fav-more]', () => M.showPage('list', { title: '收藏', guide: false, items: ['home', 'work', 'people-park'].concat(M.favs()).map(W.findPOI).filter(Boolean) }));
          U.on(el, 'click', '[data-a=clear-rec]', () => { recents = []; api.store.set('recents', recents); M.showPage('home', null, false); });
          U.on(el, 'click', '[data-g]', (e, n) => {
            const g = n.getAttribute('data-g');
            const items = g === 'cafe' ? MP.nearbyCat(W, ['cafe']).map(r => r.poi).slice(0, 8)
              : g === 'kids' ? ['people-park', 'museum', 'library', 'eastlake', 'stadium', 'riverpark', 'westhill', 'mall', 'pier'].map(W.findPOI).filter(Boolean)
              : ['museum', 'people-park', 'theater', 'riverpark', 'library', 'univ', 'pier', 'expo', 'eastlake', 'mall', 'station', 'hotel1'].map(W.findPOI).filter(Boolean);
            M.showPage('list', { title: n.querySelector('b').textContent, items, guide: true });
          });
        }
      };
    };

    /* ---------- 搜索页 ---------- */
    const NEAR = [['餐厅', ['food'], 'food'], ['咖啡店', ['cafe'], 'cafe'], ['加油站', ['gas'], 'gas'], ['停车场', ['parking'], 'parking'], ['超市', ['market'], 'market'],
      ['酒店', ['hotel'], 'hotel'], ['购物', ['shop', 'mall'], 'shop'], ['医院', ['hospital'], 'hospital'], ['地铁站', ['metro'], 'metro'], ['银行', ['bank'], 'bank']];
    function paintSearch() {
      const el = S.inner, q = input.value.trim();
      if (!q) {
        const rq = recents.filter(r => r.t === 'q').slice(0, 3);
        el.innerHTML = (rq.length ? '<div class="mp-sec"><div class="mp-sec-h"><b>最近搜索</b></div><div class="mp-card mp-list">' + rq.map(r => '<div class="mp-row ios-pressable" data-rq="' + U.esc(r.q) + '"><span class="mp-row-sic">' + sf('magnifyingglass', { size: 18, weight: 2 }) + '</span><div class="mp-row-m"><div class="mp-row-t">' + U.esc(r.q) + '</div></div></div>').join('') + '</div></div>' : '') +
          '<div class="mp-sec"><div class="mp-sec-h"><b>附近搜索</b></div><div class="mp-card mp-list">' + NEAR.map((n, i) => M.catRow(n[2], n[0], '', 'data-near="' + i + '"')).join('') + '</div></div>';
        return;
      }
      const res = MP.search(W, q).slice(0, 14);
      const hl = s => U.esc(s).replace(U.esc(q), '<b>' + U.esc(q) + '</b>');
      el.innerHTML = '<div class="mp-sec"><div class="mp-card mp-list mp-sugg">' + (res.length ? res.map((r, i) => {
        if (r.type === 'poi') { const C = MP.CATS[r.poi.cat]; return M.catRow(r.poi.cat, hl(r.poi.name), C.name + ' · ' + MP.fmtDist(dist(r.poi)) + ' · ' + U.esc(r.poi.addr), 'data-ri="' + i + '"'); }
        return '<div class="mp-row ios-pressable" data-ri="' + i + '"><span class="mp-cat-ic mp-gray-ic" style="width:36px;height:36px">' + sf(r.type === 'road' ? 'arrow-up' : 'map-fill', { size: 18, color: '#fff' }) + '</span><div class="mp-row-m"><div class="mp-row-t">' + hl(r.name) + '</div><div class="mp-row-s">' + (r.type === 'road' ? '道路' : '区域') + ' · 云川市</div></div></div>';
      }).join('') : '<div class="mp-empty-row">没有找到“' + U.esc(q) + '”</div>') + '</div></div>';
      el._res = res;
    }
    MP.P.search = function () {
      return {
        head: srow, body: '', detent: 'large',
        bind(h, el) {
          srow.classList.add('focused'); syncClear(); paintSearch();
          U.on(el, 'click', '[data-near]', (e, n) => { const c = NEAR[+n.getAttribute('data-near')]; input.blur(); M.addRecent({ t: 'q', q: c[0] }); M.showPage('list', { title: c[0], items: MP.nearbyCat(W, c[1]).map(r => r.poi) }); });
          U.on(el, 'click', '[data-rq]', (e, n) => M.searchFor(n.getAttribute('data-rq')));
          U.on(el, 'click', '[data-ri]', (e, n) => { const r = el._res[+n.getAttribute('data-ri')]; input.blur(); srow.classList.remove('focused'); if (r.type === 'poi') M.addRecent({ t: 'poi', id: r.poi.id }); openResult(r); });
        }
      };
    };

    /* ---------- 结果列表 ---------- */
    MP.P.list = function (M2, d) {
      let sort = 0;
      const items = d.items.slice();
      M.listState = d;
      const head = '<div class="mp-lhead"><div class="mp-lhead-t"><h2>' + U.esc(d.title) + '</h2><p>' + (d.guide ? '精选指南 · ' : '') + items.length + ' 个地点</p></div><button class="mp-round" data-a="close">' + sf('xmark', { size: 13, weight: 2.8 }) + '</button></div>' +
        (d.guide ? '' : '<div class="mp-chips ios-hscroll"><div class="mp-chips-in"><button class="mp-chip on" data-s="0">相关度</button><button class="mp-chip" data-s="1">距离最近</button><button class="mp-chip" data-s="2">评分最高</button><button class="mp-chip" data-s="3">营业中</button></div></div>');
      const paint = el => {
        let arr = items.slice();
        if (sort === 1) arr.sort((a, b) => dist(a) - dist(b));
        if (sort === 2) arr.sort((a, b) => (+b.rating || 0) - (+a.rating || 0));
        if (sort === 3) arr = arr.filter(p => MP.openNow(p.hours).open);
        el.innerHTML = '<div class="mp-sec"><div class="mp-card mp-list mp-results">' + (arr.length ? arr.map(p => {
          const C = MP.CATS[p.cat], o = MP.openNow(p.hours);
          return M.catRow(p.cat, U.esc(p.name), C.name + ' · ' + MP.fmtDist(dist(p)) + (p.rating ? ' · <span class="mp-star">★</span> ' + p.rating : '') +
            (p.hours ? ' · <span class="' + (o.open ? 'mp-open' : 'mp-closed') + '">' + (o.open ? '营业中' : '已打烊') + '</span>' : ''), 'data-poi="' + p.id + '"');
        }).join('') : '<div class="mp-empty-row">没有找到结果<br><small>试试其他关键词，或缩小地图搜索范围。</small></div>') + '</div></div>';
      };
      return {
        head, body: '', detent: 'medium',
        bind(h, el) {
          paint(el);
          M.boost = items.slice(0, 30); M.invalidate(); setTimeout(() => { d.shown = true; }, 0);
          if (items.length && !d.shown) M.fitPts(items.slice(0, 10).map(p => [p.x, p.y]).concat([[me.x, me.y]]), { sheetTop: S.D().medium });
          U.on(h, 'click', '[data-a=close]', () => { M.listState = null; M.boost = null; M.invalidate(); input.value = ''; syncClear(); M.showPage('home'); });
          U.on(h, 'click', '.mp-chip', (e, c) => { sort = +c.getAttribute('data-s'); U.qa('.mp-chip', h).forEach(x => x.classList.toggle('on', x === c)); paint(el); });
          U.on(el, 'click', '[data-poi]', (e, n) => { const p = W.findPOI(n.getAttribute('data-poi')); if (p) M.select(p, { fromList: true }); });
        }
      };
    };

    MP.pages2(M);
    M.showPage('home', null, false);
    S.relayout();
  };

  /* 营业状态 */
  MP.openNow = function (hours) {
    if (!hours) return { open: false, text: '' };
    if (/24 小时|全天/.test(hours)) return { open: true, text: '24 小时营业' };
    const m = hours.match(/(\d+):(\d+)–(次日 )?(\d+):(\d+)/);
    if (!m) return { open: true, text: hours };
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    const a = +m[1] * 60 + +m[2], b = (+m[4] * 60 + +m[5]) + (m[3] ? 1440 : 0);
    const open = (now >= a && now < b) || (m[3] && now + 1440 < b);
    return { open, text: open ? '营业中 · ' + m[4] + ':' + m[5] + ' 打烊' : '已打烊 · ' + m[1] + ':' + m[2] + ' 开门' };
  };
})();

/* ===========================================================
   iOS · 地图（六）：地点卡片、路线卡片（驾车/步行/公交/骑行 + 备选路线）、模拟导航
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const MP = NS.mapsParts;
  const sf = (n, o) => NS.sf(n, o);

  /* 程序化"照片"：天空渐变 + 剪影，按类别换题材 */
  function photo(seed, cat) {
    const R = U.rng(NS.hash(seed) || 1);
    const skies = [['#8ec5fc', '#e0c3fc'], ['#fbc2a4', '#f7e1c4'], ['#a1c4fd', '#c2e9fb'], ['#ffd1a6', '#ff9a8b'], ['#cfe8ff', '#7fb6ef']];
    const sk = skies[Math.floor(R() * skies.length)];
    let shapes = '';
    if (cat === 'park' || cat === 'school') {
      shapes += '<rect y="78" width="160" height="42" fill="#7cbf5a"/>';
      for (let i = 0; i < 7; i++) { const x = R() * 160, r = 10 + R() * 16; shapes += '<circle cx="' + x + '" cy="' + (76 - r * 0.4) + '" r="' + r + '" fill="' + ['#3f8f3a', '#4fa84a', '#2e7a33'][i % 3] + '"/><rect x="' + (x - 1.5) + '" y="' + (76 - r * 0.2) + '" width="3" height="' + (r * 0.6 + 6) + '" fill="#6b4b2a"/>'; }
    } else if (cat === 'food' || cat === 'cafe') {
      shapes += '<rect width="160" height="120" fill="#3b2a22" opacity=".55"/><rect y="70" width="160" height="50" fill="#8a5a3c"/>';
      for (let i = 0; i < 4; i++) shapes += '<circle cx="' + (20 + i * 40 + R() * 10) + '" cy="' + (22 + R() * 10) + '" r="5" fill="#ffd27a" opacity=".9"/><circle cx="' + (30 + i * 38) + '" cy="88" r="' + (10 + R() * 6) + '" fill="#f3efe9"/>';
    } else {
      let x = 0;
      while (x < 160) { const w = 14 + R() * 26, h = 30 + R() * 70, c = ['#5b6b82', '#6f7f96', '#4a5a72', '#8492a8'][Math.floor(R() * 4)]; shapes += '<rect x="' + x + '" y="' + (120 - h) + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; for (let wy = 120 - h + 6; wy < 112; wy += 9) shapes += '<rect x="' + (x + 3) + '" y="' + wy + '" width="' + (w - 6) + '" height="3" fill="#cfe0f5" opacity=".45"/>'; x += w + 2; }
      if (cat === 'museum' || cat === 'theater' || cat === 'landmark') shapes += '<path d="M40 120V70l40-24 40 24v50z" fill="#e9e3d6"/><path d="M34 72h92L80 44z" fill="#d6cdbb"/>';
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sk[0] + '"/><stop offset="1" stop-color="' + sk[1] + '"/></linearGradient></defs><rect width="160" height="120" fill="url(#g)"/>' + shapes + '</svg>';
    return "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "')";
  }

  MP.pages2 = function (M) {
    const { api, W, me } = M;
    const S = M.sheet;
    const home0 = { x: me.x, y: me.y, heading: me.heading };

    M.select = function (p, o) {
      o = o || {};
      if (M.navOn) return;
      M.sel = p; M.route = null; M.showPin(p);
      if (W.findPOI(p.id)) M.addRecent({ t: 'poi', id: p.id });
      M.showPage('place', p, 'medium');
      const D = S.D();
      if (o.fromMap) { const sy = M.w2s(p.x, p.y)[1]; if (sy > D.medium - 80 || sy < api.screen.sat + 70) M.flyTo(p.x, p.y, M.cam.s, { sheetTop: D.medium }); }
      else M.flyTo(p.x, p.y, o.zoom || Math.max(M.cam.s, 0.5), { sheetTop: D.medium });
    };
    M.deselect = function (silent) {
      M.sel = null; M.route = null; M.showPin(null); M.invalidate();
      if (silent) return;
      if (M.listState) M.showPage('list', M.listState); else M.showPage('home');
    };

    /* ---------- 地点卡片 ---------- */
    MP.P.place = function (M2, p) {
      const C = MP.CATS[p.cat] || MP.CATS.landmark;
      const isMe = p.id === 'me', isDrop = p.cat === 'pin', isArea = !!p.area;
      const d = M.dist(p), o = MP.openNow(p.hours);
      const r = isMe ? null : MP.route(W, me, p, 'drive');
      const sub = isMe ? U.esc(p.addr) : isDrop ? '已标记的位置 · ' + MP.fmtDist(d) : isArea ? (p.area === 'road' ? '道路' : '区域') + ' · ' + MP.fmtDist(d) : U.esc(C.name) + ' · ' + MP.fmtDist(d);
      const act = (a, icon, label, primary) => '<button class="mp-act' + (primary ? ' primary' : '') + '" data-a="' + a + '">' + sf(icon, { size: 22 }) + '<span>' + label + '</span></button>';
      const acts = isMe ? act('share', 'share', '共享位置', true) + act('mark', 'location-fill', '标记位置') + act('more', 'ellipsis', '更多')
        : act('route', 'car-fill', r ? MP.fmtTime(r.time) : '路线', true) + (p.phone ? act('call', 'phone-fill', '呼叫') : '') + (p.web ? act('web', 'globe', '网站') : '') + act('more', 'ellipsis', '更多');
      const head = '<div class="mp-phead"><div class="mp-phead-t"><h2>' + U.esc(p.name) + '</h2><p>' + sub + '</p></div>' +
        '<button class="mp-round" data-a="share">' + sf('share', { size: 15, weight: 2.2 }) + '</button><button class="mp-round" data-a="close">' + sf('xmark', { size: 13, weight: 2.8 }) + '</button></div>' +
        '<div class="mp-acts">' + acts + '</div>';
      let b = '';
      if (!isMe && !isDrop && !isArea) {
        b += '<div class="mp-stats">' +
          (p.hours ? '<div><small>营业时间</small><b class="' + (o.open ? 'mp-open' : 'mp-closed') + '">' + (o.open ? '营业中' : '已打烊') + '</b></div>' : '') +
          (p.rating ? '<div><small>' + (p.reviews ? p.reviews.toLocaleString() + ' 个评分' : '评分') + '</small><b><span class="mp-star">★</span> ' + p.rating + '</b></div>' : '') +
          '<div><small>距离</small><b>' + MP.fmtDist(d) + '</b></div>' + (r ? '<div><small>驾车</small><b>' + MP.fmtTime(r.time) + '</b></div>' : '') + '</div>';
        if (p.cat !== 'metro' && p.cat !== 'parking' && p.cat !== 'gas') b += '<div class="mp-photos ios-hscroll"><div class="mp-photos-in">' + [0, 1, 2, 3].map(i => '<span class="mp-photo" style="background-image:' + photo(p.id + i, i === 3 ? 'park' : p.cat) + '"></span>').join('') + '</div></div>';
        if (p.desc) b += '<div class="mp-sec"><div class="mp-sec-h"><b>简介</b></div><div class="mp-card mp-about">' + U.esc(p.desc) + '</div></div>';
      }
      const rows = [];
      if (p.hours) rows.push(['营业时间', '<span class="' + (o.open ? 'mp-open' : 'mp-closed') + '">' + U.esc(o.text || p.hours) + '</span><br><span class="mp-sub">每天 ' + U.esc(p.hours) + '</span>']);
      if (p.phone) rows.push(['电话', '<a class="mp-link" data-a="call">' + U.esc(p.phone) + '</a>']);
      if (p.web) rows.push(['网站', '<a class="mp-link" data-a="web">' + U.esc(p.web) + '</a>']);
      rows.push(['地址', U.esc(p.addr || '') + '<br>' + U.esc(M.districtOf(p.x, p.y)) + '<br>云川市']);
      if (isDrop || isMe) rows.push(['坐标', M.coordText(p.x, p.y)]);
      b += '<div class="mp-sec"><div class="mp-sec-h"><b>详细信息</b></div><div class="mp-card mp-info">' + rows.map(rw => '<div class="mp-info-r"><small>' + rw[0] + '</small><div>' + rw[1] + '</div></div>').join('') + '</div></div>';
      b += '<div class="mp-sec"><div class="mp-card mp-list mp-btnrows">' +
        (isMe || isDrop || isArea ? '' : '<div class="mp-brow ios-pressable" data-a="fav">' + sf(M.isFav(p.id) ? 'star-fill' : 'star', { size: 20 }) + '<span>' + (M.isFav(p.id) ? '从收藏中移除' : '添加到收藏') + '</span></div>') +
        '<div class="mp-brow ios-pressable" data-a="coord">' + sf('square-on-square', { size: 20 }) + '<span>拷贝坐标</span></div></div></div>';
      return {
        head, body: b, detent: 'medium',
        bind(h, el) {
          M.smallH = 120;
          const on = (a, fn) => { U.on(h, 'click', '[data-a=' + a + ']', fn); U.on(el, 'click', '[data-a=' + a + ']', fn); };
          on('close', () => M.deselect());
          on('route', () => M.showPage('route', { dest: p, mode: api.store.get('rmode', 'drive') }, 'medium'));
          on('call', () => api.alert({ title: p.phone, message: '要呼叫“' + p.name + '”吗？', buttons: [{ text: '取消', style: 'cancel' }, { text: '呼叫', onTap: () => api.open('phone') }] }));
          on('web', () => api.open('safari', { url: 'https://' + p.web }));
          const coord = () => M.coordText(p.x, p.y);
          const share = () => M.copy('https://maps.yunchuan.cn/?q=' + encodeURIComponent(p.name) + '&ll=' + coord().replace(/[° NE]/g, ''), '已拷贝“' + p.name + '”的链接');
          const favT = () => { M.toggleFav(p.id); M.showPage('place', p, false); };
          on('share', share);
          on('mark', () => M.dropPin());
          on('fav', favT);
          on('coord', () => M.copy(coord(), '已拷贝坐标'));
          on('more', (e) => api.sheet({ menu: true, anchor: e.target.closest('button'), items: [{ text: '共享', icon: 'share', onTap: share }]
            .concat(isMe || isDrop || isArea ? [] : [{ text: M.isFav(p.id) ? '从收藏中移除' : '添加到收藏', icon: 'star', onTap: favT }])
            .concat([{ text: '拷贝坐标', icon: 'square-on-square', onTap: () => M.copy(coord(), '已拷贝坐标') }, { text: '在这里放置大头针', icon: 'location-fill', onTap: () => M.select({ id: 'drop', name: '已标记的位置', cat: 'pin', x: p.x + 0.5, y: p.y + 0.5, addr: M.nearestRoad(p.x, p.y) + '附近 · ' + M.districtOf(p.x, p.y) }) }]) }));
        }
      };
    };

    /* ---------- 路线卡片 ---------- */
    const RMODES = [['drive', 'car-fill', '驾车'], ['walk', 'figure-walk', '步行'], ['transit', 'mp-tram', '公交'], ['bike', 'mp-bike', '骑行']];
    function turnOf(r, i) {
      const e1 = W.edges[r.steps[i].edges[r.steps[i].edges.length - 1]], e2 = W.edges[r.steps[i + 1].edges[0]];
      const shared = (e1.a === e2.a || e1.a === e2.b) ? e1.a : e1.b;
      const o1 = shared === e1.a ? e1.b : e1.a, o2 = shared === e2.a ? e2.b : e2.a;
      const ax = W.PX[shared] - W.PX[o1], ay = W.PY[shared] - W.PY[o1], bx = W.PX[o2] - W.PX[shared], by = W.PY[o2] - W.PY[shared];
      const cr = ax * by - ay * bx, dt = ax * bx + ay * by;
      const ang = Math.atan2(cr, dt) * 180 / Math.PI;
      return Math.abs(ang) < 25 ? 'straight' : ang > 0 ? 'right' : 'left';
    }
    M.turnOf = turnOf;
    const TURN = { right: ['mp-turn-right', '右转'], left: ['mp-turn-left', '左转'], straight: ['mp-straight', '直行'] };
    MP.P.route = function (M2, d) {
      const dest = d.dest, mode = d.mode || 'drive';
      const from = d.swap ? dest : me, to = d.swap ? me : dest;
      const r1 = MP.route(W, from, to, mode);
      let r2 = r1 && (mode === 'drive' || mode === 'bike') ? MP.route(W, from, to, mode, r1.used) : null;
      if (r2 && Math.abs(r2.len - r1.len) < 30) r2 = null;
      M.route = { main: r1, alt: r2, dest, mode };
      M.invalidate();
      const times = RMODES.map(m => { const r = m[0] === mode ? r1 : MP.route(W, from, to, m[0]); return r ? MP.fmtTime(r.time).replace(' 分钟', ' 分') : '—'; });
      const head = '<div class="mp-rhead"><h2>路线</h2><button class="mp-round" data-a="close">' + sf('xmark', { size: 13, weight: 2.8 }) + '</button></div>' +
        '<div class="mp-rmodes">' + RMODES.map((m, i) => '<button class="mp-rmode' + (m[0] === mode ? ' on' : '') + '" data-m="' + m[0] + '">' + sf(m[1], { size: 20 }) + '<span>' + times[i] + '</span></button>').join('') + '</div>';
      const C = MP.CATS[dest.cat] || MP.CATS.landmark;
      const meRow = '<div class="mp-ft-r"><span class="mp-cat-ic" style="width:30px;height:30px;background:#007aff">' + sf('location-fill', { size: 16, color: '#fff' }) + '</span><b>我的位置</b></div>';
      const dRow = '<div class="mp-ft-r">' + MP.catIcon(dest.cat, 30) + '<b>' + U.esc(dest.name) + '</b></div>';
      let b = '<div class="mp-card mp-fromto"><div class="mp-ft-rows">' + (d.swap ? dRow + meRow : meRow + dRow) + '</div><button class="mp-swap" data-a="swap">' + sf('mp-swap', { size: 20 }) + '</button></div>' +
        '<div class="mp-rgap"></div>';
      if (!r1) b += '<div class="mp-card"><div class="mp-empty-row">找不到路线</div></div>';
      else {
        const opt = (r, i) => {
          const note = mode === 'transit' ? '<div class="mp-lines">' + sf('figure-walk', { size: 13 }) + '<i>›</i><span style="background:#1e7ee8">2</span><i>›</i><span style="background:#e8364a">1</span><i>›</i>' + sf('figure-walk', { size: 13 }) + '</div>' : '';
          const tag = i === 0 ? (mode === 'drive' ? '最快路线' : mode === 'walk' ? '步行 · 较平坦' : mode === 'bike' ? '骑行 · 有自行车道' : '换乘 1 次') : '备选路线 · 慢 ' + MP.fmtTime(r.time - r1.time);
          return '<div class="mp-ropt' + (i === 0 ? ' on' : '') + '" data-ri="' + i + '"><div class="mp-ropt-m"><b>' + MP.fmtTime(r.time) + '</b><p>' + MP.fmtDist(r.len) + (r.via ? ' · 途经' + U.esc(r.via) : '') + '</p>' + note + '<small>' + tag + '</small></div>' +
            '<button class="mp-go" data-go="' + i + '">出发</button></div>';
        };
        b += '<div class="mp-card mp-list">' + opt(r1, 0) + (r2 ? opt(r2, 1) : '') + '</div>';
        const steps = r1.steps.map((s, i) => {
          if (i === 0) return [mode === 'walk' ? 'figure-walk' : 'mp-straight', '沿' + s.road + '前行', MP.fmtDist(s.len)];
          const t = TURN[turnOf(r1, i - 1)];
          return [t[0], t[1] + '进入' + s.road, MP.fmtDist(s.len)];
        });
        steps.push(['flag-fill', '到达 ' + (d.swap ? '我的位置' : dest.name), '']);
        b += '<div class="mp-sec"><div class="mp-sec-h"><b>路线详情</b></div><div class="mp-card mp-list mp-steps">' + steps.map(s => '<div class="mp-step"><span class="mp-step-ic">' + sf(s[0], { size: 22, weight: 2.2 }) + '</span><div class="mp-row-m"><div class="mp-row-t">' + U.esc(s[1]) + '</div>' + (s[2] ? '<div class="mp-row-s">' + s[2] + '</div>' : '') + '</div></div>').join('') + '</div></div>';
      }
      return {
        head, body: b, detent: 'medium',
        bind(h, el) {
          M.smallH = 150;
          U.on(h, 'click', '[data-a=close]', () => { M.route = null; M.invalidate(); M.showPage('place', dest, 'medium'); });
          U.on(h, 'click', '.mp-rmode', (e, n) => { api.store.set('rmode', n.getAttribute('data-m')); M.showPage('route', { dest, mode: n.getAttribute('data-m'), swap: d.swap }, false); });
          U.on(el, 'click', '[data-a=swap]', () => M.showPage('route', { dest, mode, swap: !d.swap }, false));
          U.on(el, 'click', '.mp-ropt', (e, n) => {
            if (e.target.closest('.mp-go')) return;
            const i = +n.getAttribute('data-ri');
            if (i === 1 && M.route.alt) { const t = M.route.main; M.route.main = M.route.alt; M.route.alt = t; U.qa('.mp-ropt', el).forEach(x => x.classList.toggle('on', x === n)); M.invalidate(); }
          });
          U.on(el, 'click', '.mp-go', (e, n) => startNav(M.route.main, d.swap ? { name: '我的位置' } : dest));
          if (r1) M.fitPts(r1.pts, { sheetTop: S.D().medium });
        }
      };
    };

    /* ---------- 模拟导航 ---------- */
    const navEl = U.h('<div class="mp-nav"><div class="mp-nav-top"><span class="mp-nav-ic"></span><div class="mp-nav-t"><b></b><span></span></div></div>' +
      '<div class="mp-nav-bot"><div class="mp-nav-st"><div><b class="eta"></b><small>到达</small></div><div><b class="min"></b><small>分钟</small></div><div><b class="km"></b><small class="kmu">公里</small></div></div><button class="mp-nav-end">结束</button></div></div>');
    M.root.appendChild(navEl);
    let nav = null;
    U.q('.mp-nav-end', navEl).addEventListener('click', () => endNav(false));
    function startNav(r, dest) {
      if (!r) return;
      const segs = []; let tot = 0;
      for (let i = 1; i < r.pts.length; i++) { const l = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); segs.push(l); tot += l; }
      // 每一段道路结束的累计距离（转弯点）
      const turns = []; let acc = Math.hypot(r.pts[1][0] - r.pts[0][0], r.pts[1][1] - r.pts[0][1]);
      r.steps.forEach((s, i) => { acc += s.len; if (i < r.steps.length - 1) turns.push({ at: acc, dir: turnOf(r, i), road: r.steps[i + 1].road }); });
      const speed = (r.len / r.time) * 9; // 九倍速演示
      nav = { r, dest, segs, tot, turns, d: 0, speed, last: 0, t0: Date.now() };
      M.navOn = true; M.ticking = true;
      M.route = { main: r, alt: null };
      M.root.classList.add('navigating');
      S.el.classList.add('mp-hidden');
      navEl.classList.add('on');
      M.setFollow(true);
      M.kick();
    }
    function endNav(arrived) {
      if (!nav) return;
      const dest = nav.dest; nav = null;
      M.navOn = false; M.ticking = false;
      M.root.classList.remove('navigating');
      S.el.classList.remove('mp-hidden');
      navEl.classList.remove('on');
      me.x = home0.x; me.y = home0.y; me.heading = home0.heading;
      M.route = null;
      if (arrived === true) api.alert({ title: '已到达', message: '你已到达“' + dest.name + '”。', buttons: [{ text: '好' }] });
      if (M.sel) M.showPage('place', M.sel, 'medium'); else M.showPage('home');
      M.goMe(0.3);
    }
    M.tick = function (now) {
      if (!nav) return false;
      const dt = nav.last ? Math.min(0.05, (now - nav.last) / 1000) : 0; nav.last = now;
      nav.d = Math.min(nav.tot, nav.d + nav.speed * dt);
      let d = nav.d, i = 0;
      while (i < nav.segs.length - 1 && d > nav.segs[i]) { d -= nav.segs[i]; i++; }
      const a = nav.r.pts[i], b = nav.r.pts[i + 1], f = nav.segs[i] ? d / nav.segs[i] : 1;
      me.x = a[0] + (b[0] - a[0]) * f; me.y = a[1] + (b[1] - a[1]) * f;
      M.route = { main: { pts: [[me.x, me.y]].concat(nav.r.pts.slice(i + 1)) }, alt: null };
      const hd = Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI;
      let diff = ((hd - me.heading + 540) % 360) - 180; me.heading += diff * Math.min(1, dt * 6);
      const s = 0.95, vy = api.screen.h * 0.62;
      M.cam.s += (s - M.cam.s) * Math.min(1, dt * 3);
      M.cam.x = me.x; M.cam.y = me.y + (api.screen.h / 2 - vy) / M.cam.s;
      // 横幅与底栏
      const nt = nav.turns.find(t => t.at > nav.d);
      const ic = U.q('.mp-nav-ic', navEl), tb = U.q('.mp-nav-t b', navEl), ts = U.q('.mp-nav-t span', navEl);
      const key = nt ? nt.dir + nt.road : 'end';
      if (ic._k !== key) { ic._k = key; ic.innerHTML = sf(nt ? TURN[nt.dir][0] : 'flag-fill', { size: 40, weight: 2.6, color: '#fff' }); ts.textContent = nt ? TURN[nt.dir][1] + '进入' + nt.road : '目的地在前方'; }
      tb.textContent = MP.fmtDist(Math.max(0, (nt ? nt.at : nav.tot) - nav.d));
      const left = nav.tot - nav.d, secs = left / (nav.speed / 9);
      const eta = new Date(Date.now() + secs * 1000);
      U.q('.eta', navEl).textContent = eta.getHours() + ':' + U.pad(eta.getMinutes());
      U.q('.min', navEl).textContent = Math.max(1, Math.round(secs / 60));
      U.q('.km', navEl).textContent = left >= 1000 ? (left / 1000).toFixed(1) : Math.round(left / 10) * 10;
      U.q('.kmu', navEl).textContent = left >= 1000 ? '公里' : '米';
      if (nav.d >= nav.tot) { setTimeout(() => endNav(true), 300); M.ticking = false; }
      return true;
    };
  };
})();
