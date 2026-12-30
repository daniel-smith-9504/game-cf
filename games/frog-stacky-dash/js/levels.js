// 关卡数据与「纯冰面滑行 100% 可全吃 + 难度阶梯递增 + 95% 最高倍率门槛」生成器
// 网格坐标：r=0 为最上方（-Z，出口侧），r=rows-1 为最下方（+Z，入口侧）

const SLIDE_DIRS = [
  { name: 'U', dr: -1, dc: 0 },
  { name: 'D', dr: 1, dc: 0 },
  { name: 'L', dr: 0, dc: -1 },
  { name: 'R', dr: 0, dc: 1 }
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 模拟纯正冰面滑行：沿 dir 一直滑，直到踩到出口 E 或撞墙才停
export function simulateIceSlide(grid, r, c, dr, dc, exit) {
  const rows = grid.length;
  const cols = grid[0].length;
  let cr = r;
  let cc = c;
  const passed = [`${cr},${cc}`];
  let hitExit = false;

  while (true) {
    const nr = cr + dr;
    const nc = cc + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] === 1) {
      break;
    }
    cr = nr;
    cc = nc;
    passed.push(`${cr},${cc}`);
    if (cr === exit.r && cc === exit.c) {
      hitExit = true;
      break;
    }
  }

  return { r: cr, c: cc, passed, hitExit, moved: cr !== r || cc !== c };
}

/**
 * 严格数学校验函数：验证一张冰面滑行迷宫是否同时满足两个必要条件：
 * 1. 从起点 S 出发，存在固定纯冰面滑行路线，100% 吃满岛上所有金币格（无任何够不到的死格）；
 * 2. 所有可达停靠点强连通（绝无死锁），且吃满后 100% 存在路线滑到出口 E 过关！
 */
export function verifyIceMazeSolvable(grid, start, exit) {
  const rows = grid.length;
  const cols = grid[0].length;
  const allWalkable = new Set();
  const exitKey = `${exit.r},${exit.c}`;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0 && `${r},${c}` !== exitKey) {
        allWalkable.add(`${r},${c}`);
      }
    }
  }

  const startKey = `${start.r},${start.c}`;
  const reachableStops = new Set([startKey]);
  const coveredCells = new Set([startKey]);
  const reverseAdj = new Map();
  let canReachExit = false;

  const queue = [{ r: start.r, c: start.c }];
  while (queue.length > 0) {
    const cur = queue.shift();
    const curKey = `${cur.r},${cur.c}`;

    for (const d of SLIDE_DIRS) {
      const res = simulateIceSlide(grid, cur.r, cur.c, d.dr, d.dc, exit);
      if (!res.moved) continue;
      if (res.hitExit) {
        canReachExit = true;
        continue;
      }

      for (const cellKey of res.passed) {
        if (cellKey !== exitKey) coveredCells.add(cellKey);
      }

      const nextKey = `${res.r},${res.c}`;
      if (!reverseAdj.has(nextKey)) reverseAdj.set(nextKey, []);
      reverseAdj.get(nextKey).push(curKey);

      if (!reachableStops.has(nextKey)) {
        reachableStops.add(nextKey);
        queue.push({ r: res.r, c: res.c });
      }
    }
  }

  if (!canReachExit) {
    return { solvable: false, reason: 'cannot_reach_exit', uncovered: allWalkable.size - coveredCells.size };
  }

  if (coveredCells.size < allWalkable.size) {
    return { solvable: false, reason: 'uncovered_cells', uncovered: allWalkable.size - coveredCells.size };
  }

  const canReturnToStart = new Set([startKey]);
  const revQueue = [startKey];
  while (revQueue.length > 0) {
    const k = revQueue.shift();
    const preds = reverseAdj.get(k) || [];
    for (const p of preds) {
      if (!canReturnToStart.has(p)) {
        canReturnToStart.add(p);
        revQueue.push(p);
      }
    }
  }

  if (canReturnToStart.size < reachableStops.size) {
    return {
      solvable: false,
      reason: 'deadlock_trap',
      trappedStops: reachableStops.size - canReturnToStart.size
    };
  }

  return {
    solvable: true,
    stopsCount: reachableStops.size,
    walkableCount: allWalkable.size + 1
  };
}

/**
 * 计算单座冰面迷宫「吃满全部金币并抵达出口 E」所需的最短/近似最优滑动步数
 * 用于步数挑战模式，确保每座岛的步数上限严格基于该岛真实极限解且 100% 可达成！
 */
export function computeFullClearMinSteps(grid, start, exit) {
  const rows = grid.length;
  const cols = grid[0].length;
  const exitKey = `${exit.r},${exit.c}`;
  const startKey = `${start.r},${start.c}`;

  const allTargets = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0 && `${r},${c}` !== exitKey && `${r},${c}` !== startKey) {
        allTargets.add(`${r},${c}`);
      }
    }
  }

  // 构建不踩入出口 E 的冰面滑行有向图 + 记录可直达出口的节点
  const adj = new Map();
  const canDirectExit = new Set();
  const visitedStops = new Set([startKey]);
  const q = [{ r: start.r, c: start.c }];

  while (q.length > 0) {
    const cur = q.shift();
    const ck = `${cur.r},${cur.c}`;
    if (!adj.has(ck)) adj.set(ck, []);

    for (const d of SLIDE_DIRS) {
      const res = simulateIceSlide(grid, cur.r, cur.c, d.dr, d.dc, exit);
      if (!res.moved) continue;
      if (res.hitExit) {
        canDirectExit.add(ck);
        continue;
      }
      const nk = `${res.r},${res.c}`;
      adj.get(ck).push({ to: nk, passed: res.passed });
      if (!visitedStops.has(nk)) {
        visitedStops.add(nk);
        q.push({ r: res.r, c: res.c });
      }
    }
  }

  // BFS 辅助：从 src 找到达满足 predicate 的最短步数路径
  const bfsPath = (src, predicate) => {
    const seen = new Set([src]);
    const queue = [{ node: src, steps: 0, edges: [] }];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const edge of adj.get(cur.node) || []) {
        const nextEdges = [...cur.edges, edge];
        if (predicate(edge, cur.steps + 1)) {
          return { to: edge.to, steps: cur.steps + 1, edges: nextEdges };
        }
        if (!seen.has(edge.to)) {
          seen.add(edge.to);
          queue.push({ node: edge.to, steps: cur.steps + 1, edges: nextEdges });
        }
      }
    }
    return null;
  };

  let curNode = startKey;
  let totalSteps = 0;
  const remaining = new Set(allTargets);

  // 贪心按最短步数扫清所有未收集金币格
  let guard = 0;
  while (remaining.size > 0 && guard < 80) {
    guard++;
    const found = bfsPath(curNode, (edge) => edge.passed.some((k) => remaining.has(k)));
    if (!found) break;
    totalSteps += found.steps;
    for (const e of found.edges) {
      for (const k of e.passed) remaining.delete(k);
    }
    curNode = found.to;
  }

  // 再加上从当前停靠点滑入出口 E 的最短步数
  if (canDirectExit.has(curNode)) {
    totalSteps += 1;
  } else {
    const toExitPre = bfsPath(curNode, (edge) => canDirectExit.has(edge.to));
    totalSteps += toExitPre ? toExitPre.steps + 1 : 2;
  }

  return Math.max(4, totalSteps);
}

function parseAsciiIsland(asciiRows, opts = {}) {
  const rows = asciiRows.length;
  const cols = asciiRows[0].length;
  const grid = [];
  let start = { r: rows - 1, c: Math.floor(cols / 2) };
  let exit = { r: 0, c: Math.floor(cols / 2) };
  const keys = [];
  let walkableCount = 0;

  for (let r = 0; r < rows; r++) {
    const rowArr = [];
    for (let c = 0; c < cols; c++) {
      const ch = asciiRows[r][c];
      if (ch === '#') {
        rowArr.push(1);
      } else {
        rowArr.push(0);
        walkableCount++;
        if (ch === 'S') start = { r, c };
        if (ch === 'E') exit = { r, c };
        if (ch === 'K') keys.push({ r, c });
      }
    }
    grid.push(rowArr);
  }

  const collectibleTiles = Math.max(1, walkableCount - 2) * (opts.tilesPerCell || 3);
  const bridgeCost = opts.bridgeCost || 0;
  // 根据过桥消耗动态计算两座岛之间的物理桥长，消耗越多桥越长！
  const bridgeGap = opts.bridgeGap || (bridgeCost > 0 ? Math.max(7.2, Math.min(20, 4.8 + bridgeCost * 0.24)) : 7.6);

  return {
    rows,
    cols,
    grid,
    start,
    exit,
    keys,
    walkableCount,
    tilesPerCell: opts.tilesPerCell || 3,
    bridgeCost,
    bridgeGap,
    bridgeCurveOffset: opts.bridgeCurveOffset || 0
  };
}

// 经严格纯冰面数学验证的 7x7 / 9x9 / 11x11 三档精品模板库
const VERIFIED_TEMPLATES_7 = [
  [
    '#####E#',
    '#.....#',
    '#.###.#',
    '#.....#',
    '#.#.#.#',
    '#.#...#',
    '###S###'
  ],
  [
    '#####E#',
    '#.....#',
    '#.###.#',
    '#.....#',
    '#.#.#.#',
    '#.#...#',
    '#S#####'
  ]
];

const VERIFIED_TEMPLATES_9 = [
  [
    '###E#####',
    '#...#...#',
    '#.#.#.#.#',
    '#.#K....#',
    '#.###.#.#',
    '#.#.....#',
    '#.#.###.#',
    '#.......#',
    '#S#######'
  ],
  [
    '#######E#',
    '#.......#',
    '###.###.#',
    '#..K#...#',
    '#.#.#.###',
    '#.......#',
    '#.#.###.#',
    '#.......#',
    '#S#######'
  ]
];

const VERIFIED_TEMPLATES_11 = [
  [
    '#E#########',
    '#.........#',
    '#.###.###.#',
    '#.......#.#',
    '#.#.#.#.#.#',
    '#...#...#.#',
    '#####.###.#',
    '#.....#...#',
    '#.###.#.###',
    '#.........#',
    '#S#########'
  ],
  [
    '#########E#',
    '#.........#',
    '#.#.#.#.#.#',
    '#...#.....#',
    '###.#.#.###',
    '#.....#...#',
    '#.###.###.#',
    '#...#.#...#',
    '###.#.#.#.#',
    '#...#...#.#',
    '#######S###'
  ]
];

// 精确计算整场关卡经济与 95% 最高倍率（大宝箱）砖块门槛
function finalizeLevelEconomy(levelObj) {
  let totalCollectibleTiles = 0;
  let totalBridgeCost = 0;
  let totalKeys = 0;

  for (const isl of levelObj.islands) {
    // 起点 S 格初始脚下不重复计入，出口 E 格离岛不收集；中间所有通道格均可收集
    const collectibleCells = Math.max(1, isl.walkableCount - 2);
    totalCollectibleTiles += collectibleCells * (isl.tilesPerCell || 2);
    totalBridgeCost += isl.bridgeCost || 0;
    totalKeys += (isl.keys || []).length;
  }

  const maxArriveStack = Math.max(16, (levelObj.startStack || 5) + totalCollectibleTiles - totalBridgeCost);
  // 最高倍率大宝箱严格按照「本场全部理论可到达砖块数 - 5%（即 95%）」计算！
  const chestRequiredStack = Math.max(16, Math.floor(maxArriveStack * 0.95));

  levelObj.totalCollectibleTiles = totalCollectibleTiles;
  levelObj.totalBridgeCost = totalBridgeCost;
  levelObj.totalKeys = totalKeys;
  levelObj.maxArriveStack = maxArriveStack;
  levelObj.chestRequiredStack = chestRequiredStack;
  if (levelObj.finishSteps > 0) {
    levelObj.tilesPerFinishStep = chestRequiredStack / levelObj.finishSteps;
  }
  return levelObj;
}

// 第 1 关：1:1 复刻原视频 3 连沙漠浮岛 + 68%~74% 长桥消耗 + 95% 冲刺大宝箱
export function buildLevel1Replica() {
  const island1 = parseAsciiIsland(VERIFIED_TEMPLATES_7[0], {
    tilesPerCell: 3,
    bridgeCost: 39, // 岛1可收57砖，消耗约68%
    bridgeCurveOffset: -3.2
  });

  const island2 = parseAsciiIsland(VERIFIED_TEMPLATES_9[0], {
    tilesPerCell: 2,
    bridgeCost: 52, // 岛2可收70砖，消耗约74%
    bridgeCurveOffset: 3.8
  });

  const island3 = parseAsciiIsland(VERIFIED_TEMPLATES_9[1], {
    tilesPerCell: 2,
    bridgeCost: 0,
    bridgeCurveOffset: 0
  });

  return finalizeLevelEconomy({
    levelNum: 1,
    mode: 'normal',
    title: 'LEVEL 1',
    startStack: 5,
    finishSteps: 16,
    islands: [island1, island2, island3]
  });
}

function mirrorAsciiHoriz(rows) {
  return rows.map((line) => line.split('').reverse().join(''));
}

function tryGenerateCandidateGrid(rng, size, braidRate) {
  const rows = size % 2 === 1 ? size : size + 1;
  const cols = rows;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));

  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [{ r: rows - 2, c: 1 }];
  visited[rows - 2][1] = true;
  grid[rows - 2][1] = 0;

  const stepDirs = [
    { dr: -2, dc: 0 },
    { dr: 2, dc: 0 },
    { dr: 0, dc: -2 },
    { dr: 0, dc: 2 }
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const neighbors = [];
    for (const d of stepDirs) {
      const nr = cur.r + d.dr;
      const nc = cur.c + d.dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && !visited[nr][nc]) {
        neighbors.push({ nr, nc, mr: cur.r + d.dr / 2, mc: cur.c + d.dc / 2 });
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      visited[pick.nr][pick.nc] = true;
      grid[pick.mr][pick.mc] = 0;
      grid[pick.nr][pick.nc] = 0;
      stack.push({ r: pick.nr, c: pick.nc });
    }
  }

  const wouldMake2x2 = (r, c) => {
    const checks = [
      [[r - 1, c - 1], [r - 1, c], [r, c - 1]],
      [[r - 1, c + 1], [r - 1, c], [r, c + 1]],
      [[r + 1, c - 1], [r + 1, c], [r, c - 1]],
      [[r + 1, c + 1], [r + 1, c], [r, c + 1]]
    ];
    return checks.some((pts) => pts.every(([pr, pc]) => grid[pr]?.[pc] === 0));
  };

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (grid[r][c] === 1) {
        const horiz = grid[r][c - 1] === 0 && grid[r][c + 1] === 0;
        const vert = grid[r - 1][c] === 0 && grid[r + 1][c] === 0;
        if ((horiz || vert) && !wouldMake2x2(r, c) && rng() < braidRate) {
          grid[r][c] = 0;
        }
      }
    }
  }

  const startCols = [];
  const exitCols = [];
  for (let c = 1; c < cols - 1; c++) {
    if (grid[rows - 2][c] === 0) startCols.push(c);
    if (grid[1][c] === 0) exitCols.push(c);
  }
  const startCol = startCols[Math.floor(rng() * startCols.length)] || 1;
  const exitCol = exitCols[Math.floor(rng() * exitCols.length)] || cols - 2;

  grid[rows - 1][startCol] = 0;
  grid[0][exitCol] = 0;

  return {
    rows,
    cols,
    grid,
    start: { r: rows - 1, c: startCol },
    exit: { r: 0, c: exitCol }
  };
}

// 生成单座「严格通过纯冰面 100% 全清 + 复杂度达标」的迷宫岛
export function generateProceduralIsland(seed, size = 9, opts = {}) {
  const rng = mulberry32(seed);
  const braidRate = opts.braidRate ?? 0.30;
  const minStops = opts.minStops || (size >= 11 ? 16 : size >= 9 ? 11 : 7);

  let chosen = null;
  let fallbackValid = null;

  for (let attempt = 0; attempt < 220; attempt++) {
    const cand = tryGenerateCandidateGrid(rng, size, braidRate);
    const check = verifyIceMazeSolvable(cand.grid, cand.start, cand.exit);
    if (check.solvable) {
      if (!fallbackValid || check.stopsCount > fallbackValid.stops) {
        fallbackValid = { cand, stops: check.stopsCount };
      }
      if (check.stopsCount >= minStops) {
        chosen = cand;
        break;
      }
    }
  }

  if (!chosen && fallbackValid) {
    chosen = fallbackValid.cand;
  }

  if (!chosen) {
    const pool = size >= 11 ? VERIFIED_TEMPLATES_11 : size >= 9 ? VERIFIED_TEMPLATES_9 : VERIFIED_TEMPLATES_7;
    const tpl = pool[Math.floor(rng() * pool.length)];
    const finalTpl = rng() > 0.5 ? mirrorAsciiHoriz(tpl) : tpl;
    const parsed = parseAsciiIsland(finalTpl, opts);
    chosen = {
      rows: parsed.rows,
      cols: parsed.cols,
      grid: parsed.grid,
      start: parsed.start,
      exit: parsed.exit
    };
  }

  const { rows, cols, grid, start, exit } = chosen;
  const interiorCells = [];
  let walkableCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0) {
        walkableCount++;
        if (r > 1 && r < rows - 2 && c > 1 && c < cols - 2) {
          interiorCells.push({ r, c });
        }
      }
    }
  }

  const keys = [];
  if (opts.hasKey && interiorCells.length > 0) {
    // 优先把钥匙放在离入口较远的深处，提升解谜探索感
    interiorCells.sort((a, b) => {
      const da = Math.abs(a.r - start.r) + Math.abs(a.c - start.c);
      const db = Math.abs(b.r - start.r) + Math.abs(b.c - start.c);
      return db - da;
    });
    const topSlice = Math.max(1, Math.min(5, interiorCells.length));
    keys.push(interiorCells[Math.floor(rng() * topSlice)]);
  }

  const tilesPerCell = opts.tilesPerCell || 2;
  const collectibleTiles = Math.max(1, walkableCount - 2) * tilesPerCell;
  // 每座桥默认消耗本岛 65%~80% 金币，防止硬币无限越叠越高挡住小跳蛙！
  const bridgeRatio = opts.bridgeRatio ?? 0.72;
  const bridgeCost = opts.isLast
    ? 0
    : Math.max(12, Math.min(Math.round(collectibleTiles * bridgeRatio), collectibleTiles - 4));

  // 根据桥费动态拉伸物理桥长，桥越长视觉越壮观
  const bridgeGap = opts.isLast
    ? 7.6
    : Math.max(8.0, Math.min(22, 4.8 + bridgeCost * 0.24));

  const curveSign = rng() > 0.5 ? 1 : -1;
  const bridgeCurveOffset = opts.isLast ? 0 : curveSign * (2.2 + Math.min(3.2, bridgeGap * 0.18));
  const optimalSteps = computeFullClearMinSteps(grid, start, exit);
  const stepBuffer = opts.stepBuffer ?? 2;
  const stepLimit = optimalSteps + stepBuffer;

  return {
    rows,
    cols,
    grid,
    start,
    exit,
    keys,
    walkableCount,
    tilesPerCell,
    bridgeCost,
    bridgeGap,
    bridgeCurveOffset,
    optimalSteps,
    stepLimit
  };
}

export function buildLevel(levelNum, mode = 'normal') {
  if (mode === 'normal' && levelNum === 1) {
    return buildLevel1Replica();
  }

  const baseSeed = levelNum * 7919 + (mode === 'speed' ? 233 : mode === 'steps' ? 997 : mode === 'endless' ? 503 : 17);

  if (mode === 'speed') {
    // ⚡ 60秒竞速模式：使用无尽跳岛模板，1分钟内比谁闯过最多岛！
    const islands = [0, 1, 2].map((idx) =>
      generateProceduralIsland(baseSeed + idx * 193, idx === 0 ? 7 : 9, {
        braidRate: 0.36,
        tilesPerCell: 2,
        bridgeRatio: 0.66,
        hasKey: false, // 竞速模式主打极速爽滑，不设钥匙锁门
        isLast: false
      })
    );
    return finalizeLevelEconomy({
      levelNum: 1,
      mode,
      title: '60秒竞速',
      startStack: 8,
      finishSteps: 0,
      islands,
      nextEndlessSeed: baseSeed + 3 * 193
    });
  }

  if (mode === 'steps') {
    // 👣 步数挑战模式：无尽流式跳岛 + 每座岛按「吃满全部金币的最少滑动步数」动态设极限步数！
    const islands = [0, 1, 2].map((idx) =>
      generateProceduralIsland(baseSeed + idx * 173, idx === 0 ? 7 : 9, {
        braidRate: 0.30,
        tilesPerCell: 2,
        bridgeRatio: 0.72,
        stepBuffer: idx === 0 ? 2 : 1,
        hasKey: idx >= 1,
        isLast: false
      })
    );
    return finalizeLevelEconomy({
      levelNum: 1,
      mode,
      title: '步数挑战',
      startStack: 6,
      finishSteps: 0,
      islands,
      nextEndlessSeed: baseSeed + 3 * 173
    });
  }

  if (mode === 'endless') {
    const islands = [0, 1, 2].map((idx) =>
      generateProceduralIsland(baseSeed + idx * 211, idx === 0 ? 7 : 9, {
        braidRate: 0.32,
        tilesPerCell: 2,
        bridgeRatio: 0.70,
        hasKey: idx >= 1,
        isLast: false
      })
    );
    return finalizeLevelEconomy({
      levelNum: 1,
      mode,
      title: '无尽跳岛',
      startStack: 8,
      finishSteps: 0,
      islands,
      nextEndlessSeed: baseSeed + 3 * 211
    });
  }

  // 普通闯关 Level 2 ~ ∞：每座桥消耗 66%~78% 金币并动态拉长桥身，既控制柱高又增加解谜策略感！
  const islandCount = Math.min(8, 3 + Math.ceil(levelNum * 0.6));
  const bridgeRatio = Math.min(0.78, 0.65 + levelNum * 0.015);
  const braidRate = Math.max(0.22, 0.34 - levelNum * 0.012);
  const islands = [];

  for (let i = 0; i < islandCount; i++) {
    let size = 9;
    if (i === 0 && levelNum <= 3) size = 7;
    else if (levelNum >= 3 && (i === islandCount - 1 || (levelNum >= 5 && i >= islandCount - 2) || (levelNum >= 8 && i >= 2 && i % 2 === 0))) {
      size = 11;
    }

    const minStops = size >= 11
      ? Math.min(22, 16 + Math.floor(levelNum / 2))
      : size >= 9
        ? Math.min(16, 11 + Math.floor(levelNum / 2))
        : 7;

    const hasKey = i >= 1 && (i >= islandCount - 2 || i % 2 === 1);

    islands.push(
      generateProceduralIsland(baseSeed + i * 163, size, {
        braidRate,
        minStops,
        tilesPerCell: size === 7 ? 3 : 2,
        bridgeRatio,
        hasKey,
        isLast: i === islandCount - 1
      })
    );
  }

  return finalizeLevelEconomy({
    levelNum,
    mode: 'normal',
    title: `LEVEL ${levelNum}`,
    startStack: 5,
    finishSteps: Math.min(22, 16 + Math.floor(levelNum / 2)),
    islands
  });
}
