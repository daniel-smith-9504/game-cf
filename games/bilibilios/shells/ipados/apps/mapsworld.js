/* iPadOS · 地图的虚构城市“澄湾市”：程序化生成路网/河流/公园/建筑/兴趣点 + Dijkstra 路线与转向说明（纯虚构，与真实地理无关）
   NS.mapWorld = { size, nodes, edges, parks, blocks, river, pois, home, nearest(x,y), route(a,b,mode) → {pts,dist,time,steps}, search(q) } */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const N = 13, SP = 460, OFF = 300;
  const rnd = U.rng(20241118);
  const nodes = [], edges = [], adj = [];
  const id = (i, j) => j * N + i;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) nodes.push({ x: OFF + i * SP + (rnd() - .5) * 150, y: OFF + j * SP + (rnd() - .5) * 150, i, j });
  nodes.forEach((n, k) => adj[k] = []);
  const STS = ['人民', '中山', '解放', '建设', '和平', '长安', '胜利', '青年', '文化', '新华', '朝阳', '光明', '湖滨'];
  const AVS = ['东', '南', '西', '北', '中心', '学府', '滨江', '科技', '兴业', '锦绣', '梧桐', '星河', '望湖'];
  function addEdge(a, b, cls, name) {
    if (a === b) return;
    const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, len = Math.hypot(dx, dy);
    const e = { a, b, cls, name, len, jam: rnd() };
    edges.push(e); adj[a].push({ to: b, e }); adj[b].push({ to: a, e });
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (i < N - 1 && (j % 4 === 0 || rnd() > 0.12)) addEdge(id(i, j), id(i + 1, j), j % 4 === 0 ? 2 : 1, STS[j] + (j % 4 === 0 ? '大道' : '路'));
    if (j < N - 1 && (i % 4 === 0 || rnd() > 0.12)) addEdge(id(i, j), id(i, j + 1), i % 4 === 0 ? 2 : 1, AVS[i] + (i % 4 === 0 ? '大街' : '路'));
  }
  /* 河流：对角方向的正弦带，路过的道路自动成为桥 */
  const river = []; for (let t = -200; t <= 6400; t += 120) river.push([t, 2400 + Math.sin(t / 900) * 520 + t * 0.12]);
  const riverW = 150;
  const inRiver = (x, y) => river.some(p => Math.abs(p[0] - x) < 70 && Math.abs(p[1] - y) < riverW / 2 + 10);
  const blocks = [], parks = [];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const c = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)].map(k => nodes[k]);
    const cx = (c[0].x + c[2].x) / 2, cy = (c[0].y + c[2].y) / 2;
    if (inRiver(cx, cy)) continue;
    const b = { pts: c, cx, cy, h: 1 + Math.floor(rnd() * 8), park: rnd() < 0.12 };
    (b.park ? parks : blocks).push(b);
  }
  const P = (name, cat, i, j, extra) => ({ name, cat, node: id(i, j), addr: extra, ...{} });
  const poiDefs = [
    ['澄湾中央公园', '公园', 3, 3, '人民大道 1 号'], ['滨河绿道', '公园', 7, 5, '滨江路 88 号'], ['梧桐小筑咖啡', '咖啡', 5, 4, '中山路 23 号'], ['拾光咖啡馆', '咖啡', 2, 7, '南路 12 号'],
    ['老街面馆', '餐厅', 4, 2, '建设路 5 号'], ['湖畔小厨', '餐厅', 9, 6, '望湖路 66 号'], ['海棠火锅', '餐厅', 6, 8, '和平路 101 号'], ['一碗粥铺', '餐厅', 1, 4, '西路 7 号'],
    ['澄湾第一医院', '医院', 8, 3, '解放路 200 号'], ['社区卫生服务中心', '医院', 3, 9, '星河路 31 号'], ['澄湾大学', '学校', 10, 9, '学府路 1 号'], ['实验小学', '学校', 2, 2, '青年路 18 号'],
    ['中央站', '地铁站', 6, 6, '人民大道 / 中心路'], ['大学城站', '地铁站', 10, 8, '学府路 / 文化路'], ['滨江站', '地铁站', 8, 1, '滨江路 / 朝阳路'],
    ['万象城购物中心', '商场', 6, 4, '长安大道 99 号'], ['新华书店', '商场', 4, 5, '新华路 3 号'], ['便民超市', '商场', 9, 9, '光明路 40 号'],
    ['云栖酒店', '酒店', 7, 7, '湖滨大道 8 号'], ['青年旅舍', '酒店', 1, 10, '锦绣路 15 号'], ['加油站', '加油站', 11, 5, '胜利路 120 号'], ['澄湾图书馆', '图书馆', 5, 10, '文化路 6 号'],
    ['体育中心', '运动', 9, 2, '朝阳路 300 号'], ['影城', '影院', 3, 6, '长安大道 56 号']
  ];
  const pois = poiDefs.map((d, k) => ({ id: 'p' + k, name: d[0], cat: d[1], node: id(d[2], d[3]), addr: d[4], x: nodes[id(d[2], d[3])].x + 40, y: nodes[id(d[2], d[3])].y - 40, phone: '0510-8' + (1000 + k * 37), hours: '09:00 - 21:30' }));
  const home = nodes[id(6, 5)];
  function nearest(x, y) { let b = 0, bd = 1e12; nodes.forEach((n, k) => { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; b = k; } }); return b; }
  function route(a, b, mode) {
    const dist = new Array(nodes.length).fill(Infinity), prev = new Array(nodes.length).fill(null), done = new Array(nodes.length).fill(false);
    dist[a] = 0;
    for (let it = 0; it < nodes.length; it++) {
      let u = -1; for (let k = 0; k < nodes.length; k++) if (!done[k] && (u < 0 || dist[k] < dist[u])) u = k;
      if (u < 0 || dist[u] === Infinity || u === b) break; done[u] = true;
      adj[u].forEach(({ to, e }) => { const w = e.len * (mode === 'drive' ? (e.cls === 2 ? 0.6 : 1) * (1 + e.jam * 0.4) : 1); if (dist[u] + w < dist[to]) { dist[to] = dist[u] + w; prev[to] = { from: u, e }; } });
    }
    if (dist[b] === Infinity) return null;
    const seq = []; for (let k = b; k !== a; k = prev[k].from) seq.unshift({ n: k, e: prev[k].e }); seq.unshift({ n: a, e: null });
    const pts = seq.map(s => [nodes[s.n].x, nodes[s.n].y]);
    let len = 0; const steps = [];
    seq.forEach((s, k) => { if (!k) return; len += s.e.len; });
    let run = 0, nm = null;
    for (let k = 1; k < seq.length; k++) {
      const e = seq[k].e; const p0 = nodes[seq[k - 1].n], p1 = nodes[seq[k].n];
      if (nm && e.name !== nm.name) {
        const q = nodes[seq[k - 2] ? seq[k - 2].n : seq[0].n], a1 = Math.atan2(p0.y - q.y, p0.x - q.x), a2 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        let d = (a2 - a1) * 180 / Math.PI; while (d > 180) d -= 360; while (d < -180) d += 360;
        steps.push({ text: nm.first ? '沿' + nm.name + '前行' : '', dist: run, nm: nm.name }); run = 0;
        steps.push({ turn: Math.abs(d) < 25 ? '直行' : d > 0 ? '右转' : '左转', into: e.name, dist: 0 });
      }
      if (!nm || e.name !== nm.name) nm = { name: e.name, first: !steps.length };
      run += e.len;
    }
    steps.push({ text: '沿' + (nm ? nm.name : '道路') + '前行', dist: run, nm: nm && nm.name }); steps.push({ arrive: true, dist: 0 });
    const out = []; steps.forEach(s => { if (s.turn) out.push({ text: s.turn + '进入' + s.into, icon: 'arrow-up', rot: s.turn === '右转' ? 90 : s.turn === '左转' ? -90 : 0 }); else if (s.arrive) out.push({ text: '到达目的地', icon: 'location-fill' }); else if (s.text) out.push({ text: s.text, dist: Math.round(s.dist), icon: 'arrow-up' }); });
    const speed = mode === 'drive' ? 11.1 : mode === 'walk' ? 1.39 : 4.2; /* m/s */
    return { pts, dist: len, time: len / speed, steps: out, mode };
  }
  function search(q) {
    q = (q || '').trim().toLowerCase(); if (!q) return [];
    return pois.filter(p => (p.name + p.cat + p.addr).toLowerCase().indexOf(q) >= 0);
  }
  NS.mapWorld = { size: OFF * 2 + (N - 1) * SP, nodes, edges, adj, blocks, parks, river, riverW, pois, home, homeNode: id(6, 5), nearest, route, search, cats: ['餐厅', '咖啡', '公园', '医院', '学校', '地铁站', '商场', '酒店'] };
})();
