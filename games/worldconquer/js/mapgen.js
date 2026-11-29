'use strict';
/* ============ 地图生成：网格地图（字符画 → 地盘/地形/邻接/轮廓） ============ */

/*
 * 每关地图是字符画，本文件把它剖成方正地块：
 * - '#' / 'T' / 'A' = 可占领地盘（T=塔楼、A=机场，均为普通地盘 + 特产道具）
 * - ',' = 沼泽（不可占领，双方可通行，行军大幅减速）
 * - '~' = 冰面（不可占领，双方可通行，按周期自动碎裂成水面再冻结，踩上水面即落水）
 * - '.' = 海洋（不可通行）
 * - 邻接 = 上下左右相邻的可通行地块；两块地盘之间隔着连续沼泽/冰面也算邻接
 * - islands = 全部可通行格子并集的轮廓（外海岸 + 内湖各自成环，绕行方向相反）
 * 约束：地盘必须连通（否则有地盘永远打不到），且不允许只有对角接触的格子。
 */

const TILE = 115; // 网格边长（世界单位）

const LAND_CHARS = '#TA,~';

function generateMap(opts) {
  const rows = opts.map;
  const R = rows.length;
  const C = Math.max(...rows.map((s) => s.length));
  const ch = (r, c) => (r >= 0 && r < R && c >= 0 && c < C ? rows[r][c] : '.');
  const isLand = (r, c) => LAND_CHARS.includes(ch(r, c));
  const isRegion = (r, c) => '#TA'.includes(ch(r, c));

  /* --- 可占领地盘 + 不可占领地形（沼泽/冰面） --- */
  const cells = [];
  const terrains = [];
  const regionGrid = Array.from({ length: R }, () => new Array(C).fill(-1));
  const terrainGrid = Array.from({ length: R }, () => new Array(C).fill(null));
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const k = ch(r, c);
      if (!isLand(r, c)) continue;
      const x = c * TILE, y = r * TILE;
      const poly = [{ x, y }, { x: x + TILE, y }, { x: x + TILE, y: y + TILE }, { x, y: y + TILE }];
      if (isRegion(r, c)) {
        regionGrid[r][c] = cells.length;
        cells.push({
          kind: k === 'T' ? 'tower' : k === 'A' ? 'airport' : 'plain',
          poly,
          cx: x + TILE / 2, cy: y + TILE / 2,
          r: TILE, rmin: TILE / 2, // 数字圆圈以此约束，沿海格也不会画进海里
        });
      } else {
        terrainGrid[r][c] = terrains.length;
        terrains.push({
          type: k === ',' ? 'swamp' : 'ice',
          idx: terrains.length, r, c, poly,
          cx: x + TILE / 2, cy: y + TILE / 2,
        });
      }
    }
  }

  /* --- 地盘间邻接：直接相邻，或经连续沼泽/冰面链相连 --- */
  // 先建全地块邻接（可通行格 = 地盘 + 地形）
  const landId = (r, c) => (regionGrid[r] && regionGrid[r][c] >= 0 ? ['R', regionGrid[r][c]]
    : (terrainGrid[r] && terrainGrid[r][c] != null ? ['T', terrainGrid[r][c]] : null));
  const landNeighbors = (r, c) => {
    const out = [];
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const lid = landId(r + dr, c + dc);
      if (lid) out.push(lid);
    }
    return out;
  };
  const regionAdj = cells.map(() => new Set());
  const chains = {}; // "a|b" -> 两块地盘间地形链的格子中心序列（供行军航线路标）
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (regionGrid[r][c] < 0) continue;
      const from = regionGrid[r][c];
      // 直接相邻的地盘
      for (const [kind, id] of landNeighbors(r, c)) {
        if (kind === 'R') regionAdj[from].add(id);
      }
      // 沿地形链 BFS，找到链另一端的地盘（链中不允许再穿地盘）；
      // 记录父指针以还原链的有序路标
      const q = landNeighbors(r, c).filter((lid) => lid[0] === 'T');
      const parent = new Map(); // 地形 id -> 来向地形 id（null = 从本区域直接进入）
      for (const lid of q) parent.set(lid[1], null);
      const route = (tid) => {
        const out = [];
        let cur = tid;
        while (cur != null) { out.unshift(terrains[cur]); cur = parent.get(cur); }
        return out;
      };
      const reach = (rid, viaTid) => {
        regionAdj[from].add(rid);
        const key = from + '|' + rid, rkey = rid + '|' + from;
        if (chains[key] === undefined) {
          const pts = viaTid == null ? [] : route(viaTid).map((t) => ({ x: t.cx, y: t.cy }));
          chains[key] = pts;
          chains[rkey] = pts.slice().reverse();
        }
      };
      const seenT = new Set(q.map((lid) => lid[1]));
      while (q.length) {
        const [kind, id] = q.shift();
        const t = terrains[id];
        for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const lid = landId(t.r + dr, t.c + dc);
          if (!lid) continue;
          if (lid[0] === 'R') { reach(lid[1], id); continue; }
          if (seenT.has(lid[1])) continue;
          seenT.add(lid[1]);
          parent.set(lid[1], id);
          q.push(lid);
        }
      }
    }
  }

  /* --- 岛屿轮廓：两个格子共享的边成对抵消，剩下的边界边串成闭合环 --- */
  const edgeKey = (a, b) => {
    const ka = a.x + ',' + a.y, kb = b.x + ',' + b.y;
    return ka < kb ? ka + '|' + kb : kb + '|' + ka;
  };
  const dirEdges = new Map();
  const addEdge = (a, b) => {
    const k = edgeKey(a, b);
    if (dirEdges.has(k)) dirEdges.delete(k); // 公共边：相邻两格各贡献一次
    else dirEdges.set(k, { a, b });
  };
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (!isLand(r, c)) continue;
      const x = c * TILE, y = r * TILE;
      addEdge({ x, y }, { x: x + TILE, y });
      addEdge({ x: x + TILE, y }, { x: x + TILE, y: y + TILE });
      addEdge({ x: x + TILE, y: y + TILE }, { x, y: y + TILE });
      addEdge({ x, y: y + TILE }, { x, y });
    }
  }
  const nextOf = new Map();
  for (const e of dirEdges.values()) nextOf.set(e.a.x + ',' + e.a.y, e.b);
  const islands = [];
  const seen = new Set();
  for (const e of dirEdges.values()) {
    const sk = e.a.x + ',' + e.a.y;
    if (seen.has(sk)) continue;
    const loop = [e.a];
    seen.add(sk);
    let cur = nextOf.get(sk);
    while (cur && (cur.x !== e.a.x || cur.y !== e.a.y)) {
      loop.push(cur);
      seen.add(cur.x + ',' + cur.y);
      cur = nextOf.get(cur.x + ',' + cur.y);
    }
    if (loop.length >= 4) islands.push(loop);
  }

  return {
    cells,
    terrains,
    terrainGrid,
    adj: regionAdj.map((s) => Array.from(s)),
    chains,
    islands,
    w: C * TILE, h: R * TILE,
  };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
