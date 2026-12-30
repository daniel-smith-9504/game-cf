'use strict';
/* ============ 无尽远征：确定性地图生成器 ============ */

/*
 * 「手工母题 + 程序拼装」：从母题库抽取 2~3 块手工设计的碎片（平原块、回字环、
 * 斜走廊、星角哨站……），随机摆放到大画布上，再用走廊连接，最后插入地形
 * （沼泽捷径 / 冰面桥 / 塔楼 / 机场）。每张图过三道闸门：
 *   1. 结构闸：不允许对角单点接触（破坏轮廓环）
 *   2. 连通闸：全部可通行格 BFS 连通
 *   3. 规模闸：地盘数 14~34
 * 不过闸就换种子重拼（确定性 rng，最多 60 次，兜底用十字安全图）。
 * 种子 = 777000 + 层数×97：所有玩家同一层的地图完全一致。
 */

const ENDLESS_MOTIFS = [
  ['####', '####'],
  ['##.##', '##.##', '#####'],
  ['.###.', '#####', '#####', '.###.'],
  ['###..', '###..', '.###.', '..###', '..###'],
  ['#####', '#####', '#...#', '#####', '#####'],   // 回字王座环（中央内湖）
  ['#.#.#', '#####', '#.#.#'],
  ['..##..', '..##..', '######', '######', '..##..'],
  ['####.', '####.', '..###', '..###'],
  ['.##.', '.##.', '####', '####', '.##.'],
  ['#####', '#...#', '#...#', '#####'],
];

const ENDLESS_ENEMIES = [
  { color: 'orange', name: '暴躁橙军团' },
  { color: 'purple', name: '诡异紫教团' },
  { color: 'green', name: '贪婪绿商会' },
  { color: 'red', name: '大王亲卫队' },
];

// 生成第 depth 层的关卡配置（结构与剧情关卡一致，可直接交给 createGame）
// 敌情设计：单一敌军（颜色随层轮换），开局占领多块地盘且散布全图（可能互不相连）。
// 难度设计：**没有 BOSS 层**，全部参数随层数连续递增（每层小步上调、无跳变），
// 曲线贴着玩家「每 2 层拿 1 件线性遗物」的成长速度走——压力常在，但能一直打下去
function endlessLevel(depth) {
  const seed = 777000 + depth * 97;
  const map = endlessMap(seed, depth);
  const e = ENDLESS_ENEMIES[(depth - 1) % ENDLESS_ENEMIES.length];
  const count = map.join('').split('').filter((c) => '#TA'.includes(c)).length;
  // 开局地盘数：1、1、2、2、3…缓慢起步（新玩家友好），第 15 层起封顶
  const regions = Math.max(1, Math.min(ENDLESS_TUNE.regionsMax, 1 + Math.floor((depth - 1) / 2), Math.floor(count * 0.3)));
  // 连续难度曲线：AI 全参数由层数直接决定（interval 已含无尽提频 ×0.6）。
  // 前段平缓（照顾中低练度）、后段抬高上限（给重装玩家保持压力），整体无跳变
  const params = {
    interval: Math.max(0.8, 2.2 - 0.05 * depth) * ENDLESS_TUNE.aiIntervalMul, // 出手越来越快，0.48s 封底
    prod: Math.min(ENDLESS_TUNE.prodCap, 0.95 + 0.035 * depth),               // 经济逐层上涨，深层封顶
    grace: Math.max(5, 18 - Math.floor(depth / 2)),                           // 宽限期缓慢收缩，永远留 5 秒喘息
    safety: Math.max(1.0, 1.4 - 0.01 * depth),                                // 进攻阈值越来越低（更敢打）
    group: Math.min(4, 1 + Math.floor(depth / 8)),                            // 合击路数缓慢增加
    iq: depth < 6 ? 0.5 : depth < 12 ? 0.75 : 1,                              // 前期憨、后期精
  };
  return {
    id: '无尽远征',
    chapter: 6,
    name: '第 ' + depth + ' 层',
    seed,
    endless: true,
    depth,
    boss: false,
    map,
    count,
    playerStart: 15 + Math.min(10, Math.floor(depth / 3)),
    neutralBase: 5 + Math.floor(depth / 2),
    neutralFar: 16 + Math.min(34, depth * 2),
    player: [0.5, 0.95],
    enemies: [{
      color: e.color,
      name: e.name,
      diff: 2, // 展示性标记（实际行为完全由 params 决定）
      anchor: [0.5, 0.05],
      regions,
      params,
      capitalStart: 20 + Math.floor(depth * 1.5), // 无抖动：保证逐层严格递增
      scatter: true, // 首都之外的起始地盘散布全图（引擎出生逻辑支持），可能互不相连
    }],
  };
}

/* ---------------- 拼装 ---------------- */

function endlessMap(seed, depth) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const assembled = assembleOnce(rng, depth);
    if (assembled && validateMap(assembled)) return assembled;
  }
  // 兜底：确定性十字安全图（结构简单，永不过不了闸）
  return [
    '..####..',
    '..####..',
    '########',
    '########',
    '..####..',
    '..####..',
  ];
}

function assembleOnce(rng, depth) {
  const W = 6 + Math.floor(rng() * 3);   // 6~8：手机竖屏横向不宜太宽
  const H = 12 + Math.floor(rng() * 5);  // 12~16：纵向拉长保证地盘数
  const grid = Array.from({ length: H }, () => new Array(W).fill('.'));
  const corridor = new Set(); // 走廊格（可改造成沼泽/冰面）
  const key = (r, c) => r * W + c;

  // 1. 摆放母题：2~3 块，彼此间隔 ≥1 格（避免对角接触）；按剩余面积预算挑选，
  //    防止两块大母题就突破地盘数上限（走廊还会额外加格子）
  const nMotifs = depth < 4 ? 2 : 3;
  const placed = []; // {r0,c0,rows}
  const motifCount = (rows) => rows.join('').split('#').length - 1;
  let budget = 30; // 母题总格子预算（超出部分由后面保连通修剪瘦身）
  const motifIdx = ENDLESS_MOTIFS.map((rows, i) => ({ i, n: motifCount(rows) }));
  for (let m = 0; m < nMotifs; m++) {
    const rest = nMotifs - m - 1;
    const pool = motifIdx.filter((mi) => mi.n <= budget - rest * 8); // 预留后续母题的最小面积
    if (!pool.length) return null;
    const pick = pool[Math.floor(rng() * pool.length)];
    const rows = ENDLESS_MOTIFS[pick.i];
    const mh = rows.length, mw = Math.max(...rows.map((s) => s.length));
    let ok = false;
    for (let tries = 0; tries < 30 && !ok; tries++) {
      const r0 = Math.floor(rng() * (H - mh));
      const c0 = Math.floor(rng() * (W - mw));
      // 与已放母题的切比雪夫距离 ≥2
      let clash = false;
      for (const p of placed) {
        if (r0 < p.r0 + p.rows.length + 1 && p.r0 < r0 + mh + 1 &&
            c0 < p.c0 + p.mw + 1 && p.c0 < c0 + mw + 1) { clash = true; break; }
      }
      if (clash) continue;
      for (let r = 0; r < mh; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] === '#') grid[r0 + r][c0 + c] = '#';
        }
      }
      placed.push({ r0, c0, rows, mw });
      budget -= pick.n;
      ok = true;
    }
    if (!ok) return null;
  }
  if (placed.length < 2) return null;

  // 2. 走廊连接：相邻母题各取一 cell，L 形 1 宽走廊
  const carve = (r, c) => {
    if (r >= 0 && r < H && c >= 0 && c < W && grid[r][c] === '.') { grid[r][c] = '#'; corridor.add(key(r, c)); }
  };
  const cellsOf = (p) => {
    const out = [];
    for (let r = 0; r < p.rows.length; r++) {
      for (let c = 0; c < p.rows[r].length; c++) {
        if (p.rows[r][c] === '#') out.push([p.r0 + r, p.c0 + c]);
      }
    }
    return out;
  };
  const connect = (a, b) => {
    let [r, c] = a;
    const horizFirst = rng() < 0.5;
    const walkH = () => { while (c !== b[1]) { c += c < b[1] ? 1 : -1; carve(r, c); } };
    const walkV = () => { while (r !== b[0]) { r += r < b[0] ? 1 : -1; carve(r, c); } };
    horizFirst ? (walkH(), walkV()) : (walkV(), walkH());
  };
  for (let i = 1; i < placed.length; i++) {
    const a = cellsOf(placed[i - 1]);
    const b = cellsOf(placed[i]);
    connect(a[Math.floor(rng() * a.length)], b[Math.floor(rng() * b.length)]);
  }

  // 3. 出生区保证：各出生锚点附近必须有地盘，太远就补一块 2×2
  const anchors = [[0.5, 0.95], [0.5, 0.05], [0.12, 0.08], [0.88, 0.08], [0.5, 0.28]];
  for (const [fx, fy] of anchors) {
    const ar = Math.min(H - 2, Math.max(1, Math.round(fy * H)));
    const ac = Math.min(W - 2, Math.max(1, Math.round(fx * W)));
    let near = null, bd = 1e9;
    for (let r = 1; r < H - 1; r++) {
      for (let c = 1; c < W - 1; c++) {
        if (grid[r][c] !== '#') continue;
        const d = (r - ar) * (r - ar) + (c - ac) * (c - ac);
        if (d < bd) { bd = d; near = [r, c]; }
      }
    }
    if (!near || bd > (H * 0.22) ** 2) {
      for (let r = ar - 1; r <= ar; r++) for (let c = ac - 1; c <= ac; c++) carve(r, c);
    }
  }

  // 4. 修复对角单点接触：2×2 内对角陆地 + 正交全海 → 补一格正交陆地
  for (let r = 0; r < H - 1; r++) {
    for (let c = 0; c < W - 1; c++) {
      const a = grid[r][c] !== '.', b = grid[r][c + 1] !== '.',
        cc = grid[r + 1][c] !== '.', d = grid[r + 1][c + 1] !== '.';
      if ((a && d && !b && !cc) || (b && cc && !a && !d)) {
        carve(r + (rng() < 0.5 ? 0 : 1), c + (rng() < 0.5 ? 0 : 1));
      }
    }
  }

  // 5. 连通闸：多块陆地就用走廊接起来（先 BFS 分块，再逐对连接）
  if (!ensureConnected(grid, W, H, rng, carve)) return null;

  // 6. 插入地形：走廊成片改沼泽/冰面（连片才有地形带的感觉）；交汇口放塔楼；地图中心放机场
  const corrCells = [...corridor].map((k) => [Math.floor(k / W), k % W])
    .filter(([r, c]) => grid[r][c] !== '.');
  const deg = (r, c) => [[0, 1], [0, -1], [1, 0], [-1, 0]]
    .filter(([dr, dc]) => grid[r + dr] && grid[r + dr][c + dc] && grid[r + dr][c + dc] !== '.').length;
  const convert = (r, c, ch) => { grid[r][c] = ch; corridor.delete(key(r, c)); };
  // 从一块 deg==2 的走廊格出发，沿走廊向两侧生长出一片连通地形；
  // 只吸收 deg==2 的格子，长到路口（deg>=3）自然停住，不会堵死交汇点
  const growTerrain = (ch, len) => {
    const starts = corrCells.filter(([r, c]) => grid[r][c] === '#' && deg(r, c) === 2);
    if (!starts.length) return;
    for (let tries = 0; tries < 4; tries++) { // 一个起点长不开就换一个，减少整层无地形的情况
      const [r0, c0] = starts[Math.floor(rng() * starts.length)];
      const run = [[r0, c0]];
      const inRun = new Set([r0 * W + c0]);
      while (run.length < len) {
        const frontier = [];
        for (const [cr, cc] of run) {
          for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nr = cr + dr, nc = cc + dc;
            if (grid[nr] && grid[nr][nc] === '#' && deg(nr, nc) === 2 && !inRun.has(nr * W + nc)) frontier.push([nr, nc]);
          }
        }
        if (!frontier.length) break;
        const pick = frontier[Math.floor(rng() * frontier.length)];
        run.push(pick);
        inRun.add(pick[0] * W + pick[1]);
      }
      if (run.length >= 2) { for (const [rr, cc] of run) convert(rr, cc, ch); return; }
    }
  };
  if (depth >= 2 && corrCells.length >= 4) {
    growTerrain(',', 3 + Math.floor(rng() * 3)); // 沼泽捷径：3~5 格连片
  }
  if (depth >= 2 && corrCells.length >= 3) {
    growTerrain('~', 2 + Math.floor(rng() * 3)); // 冰面桥：2~4 格连片，深层可有两片
    if (depth >= 5 && rng() < 0.5) growTerrain('~', 2 + Math.floor(rng() * 3));
  }
  // 塔楼：摆在路口（度 ≥3 的地盘格），且远离玩家家园（曼哈顿距离 ≥8 格）
  const homeR = Math.min(H - 2, Math.max(1, Math.round(0.95 * H)));
  const homeC = Math.min(W - 2, Math.max(1, Math.round(0.5 * W)));
  const nTowers = Math.min(2, 1 + (depth >= 6 ? 1 : 0));
  const junctions = [];
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (grid[r][c] !== '#' || deg(r, c) < 3) continue;
      if (Math.abs(r - homeR) + Math.abs(c - homeC) < 8) continue; // 家园 8 格内不出塔
      junctions.push([r, c]);
    }
  }
  for (let n = 0; n < nTowers && junctions.length; n++) {
    const j = Math.floor(rng() * junctions.length);
    const [r, c] = junctions.splice(j, 1)[0];
    convert(r, c, 'T');
  }
  // 机场：离地图中心最近的度 ≥2 地盘
  if (depth >= 2) {
    let best = null, bd = 1e9;
    for (let r = 1; r < H - 1; r++) {
      for (let c = 1; c < W - 1; c++) {
        if (grid[r][c] !== '#' || deg(r, c) < 2) continue;
        const d = (r - H / 2) ** 2 + (c - W / 2) ** 2;
        if (d < bd) { bd = d; best = [r, c]; }
      }
    }
    if (best) convert(best[0], best[1], 'A');
  }

  // 7. 规模闸：地盘太多时删格瘦身——只删「删掉后全图仍连通」的格子（避开 T/A/地形）
  const regionCount = () => grid.flat().filter((c) => '#TA'.includes(c)).length;
  const landConnectedWithout = (rr, cc) => {
    let start = null, total = 0;
    grid[rr][cc] = '.';
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (grid[r][c] === '.') continue;
        total++;
        if (start === null) start = [r, c];
      }
    }
    if (!start) { grid[rr][cc] = '#'; return false; }
    const seen = new Set([start[0] * W + start[1]]);
    const q = [start];
    while (q.length) {
      const [cr, cc2] = q.shift();
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = cr + dr, nc = cc2 + dc;
        if (nr >= 0 && nr < H && nc >= 0 && nc < W && grid[nr][nc] !== '.' && !seen.has(nr * W + nc)) {
          seen.add(nr * W + nc);
          q.push([nr, nc]);
        }
      }
    }
    grid[rr][cc] = '#';
    return seen.size === total;
  };
  let guard = 60;
  while (regionCount() > 34 && guard-- > 0) {
    const cands = [];
    for (let r = 1; r < H - 1; r++) {
      for (let c = 1; c < W - 1; c++) {
        if (grid[r][c] === '#' && deg(r, c) <= 2) cands.push([r, c]); // 优先边缘格，BFS 校验兜底
      }
    }
    if (!cands.length) break;
    // 随机试删：删一格后仍连通才真删
    for (let t = 0; t < cands.length && regionCount() > 34; t++) {
      const j = Math.floor(rng() * cands.length);
      const [r, c] = cands.splice(j, 1)[0];
      if (landConnectedWithout(r, c)) grid[r][c] = '.';
    }
  }
  if (regionCount() < 14 || regionCount() > 34) return null;
  if (!ensureConnected(grid, W, H, rng, carve)) return null;

  return grid.map((row) => row.join(''));
}

// BFS 连通；不连通时把最近的两个分块用 L 走廊接上，直到全连通（失败返回 false）
function ensureConnected(grid, W, H, rng, carve) {
  for (let guard = 0; guard < 8; guard++) {
    const comp = Array.from({ length: H }, () => new Array(W).fill(-1));
    let nComp = 0;
    const cells = {};
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (grid[r][c] === '.' || comp[r][c] >= 0) continue;
        const id = nComp++;
        cells[id] = [];
        const q = [[r, c]];
        comp[r][c] = id;
        while (q.length) {
          const [cr, cc] = q.shift();
          cells[id].push([cr, cc]);
          for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nr = cr + dr, nc = cc + dc;
            if (nr >= 0 && nr < H && nc >= 0 && nc < W && grid[nr][nc] !== '.' && comp[nr][nc] < 0) {
              comp[nr][nc] = id;
              q.push([nr, nc]);
            }
          }
        }
      }
    }
    if (nComp <= 1) return true;
    // 最近分块对
    let best = null, bd = 1e9;
    for (let i = 0; i < nComp; i++) {
      for (let j = i + 1; j < nComp; j++) {
        for (const [r1, c1] of cells[i]) {
          for (const [r2, c2] of cells[j]) {
            const d = (r1 - r2) ** 2 + (c1 - c2) ** 2;
            if (d < bd) { bd = d; best = [[r1, c1], [r2, c2]]; }
          }
        }
      }
    }
    if (!best) return false;
    let [r, c] = best[0];
    const [tr, tc] = best[1];
    if (rng() < 0.5) { while (c !== tc) { c += c < tc ? 1 : -1; carve(r, c); } while (r !== tr) { r += r < tr ? 1 : -1; carve(r, c); } }
    else { while (r !== tr) { r += r < tr ? 1 : -1; carve(r, c); } while (c !== tc) { c += c < tc ? 1 : -1; carve(r, c); } }
  }
  return false;
}

// 结构闸：不允许对角单点接触（与 test/mapcheck.js 同规则）
function validateMap(rows) {
  const R = rows.length, C = Math.max(...rows.map((s) => s.length));
  const isLand = (r, c) => r >= 0 && r < R && c >= 0 && c < C && rows[r][c] !== '.';
  for (let r = 0; r < R - 1; r++) {
    for (let c = 0; c < C - 1; c++) {
      const a = isLand(r, c), b = isLand(r, c + 1), cc = isLand(r + 1, c), d = isLand(r + 1, c + 1);
      if ((a && d && !b && !cc) || (b && cc && !a && !d)) return false;
    }
  }
  return true;
}
