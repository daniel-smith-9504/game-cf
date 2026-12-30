/* ============================================================================
 * 雷达暗影：1980→2026  |  hex.js
 * Odd-Q Flat-Top Hex Grid Math, Real Elevation LOS Radar Shadows & A* Pathing
 * Compatible with both Browser (window.HexGrid) and Node.js (module.exports)
 * ============================================================================ */
(function (root) {
  'use strict';

  const SQRT3 = Math.sqrt(3);

  // Neighbor deltas for odd-q flat-top hex coordinates (col, row)
  const EVEN_COL_DIRS = [
    [+1, 0], [+1, -1], [0, -1],
    [-1, -1], [-1, 0], [0, +1]
  ];
  const ODD_COL_DIRS = [
    [+1, +1], [+1, 0], [0, -1],
    [-1, 0], [-1, +1], [0, +1]
  ];

  function keyOf(col, row) {
    return col + ',' + row;
  }

  function parseKey(key) {
    const parts = key.split(',');
    return { col: parseInt(parts[0], 10), row: parseInt(parts[1], 10) };
  }

  // Odd-Q offset -> Cube coordinates (x, y, z)
  function offsetToCube(col, row) {
    const x = col;
    const z = row - ((col - (col & 1)) >> 1);
    const y = -x - z;
    return { x, y, z };
  }

  // Cube -> Odd-Q offset
  function cubeToOffset(x, y, z) {
    const col = x;
    const row = z + ((x - (x & 1)) >> 1);
    return { col, row };
  }

  function hexDistance(a, b) {
    const ca = offsetToCube(a.col, a.row);
    const cb = offsetToCube(b.col, b.row);
    return Math.max(
      Math.abs(ca.x - cb.x),
      Math.abs(ca.y - cb.y),
      Math.abs(ca.z - cb.z)
    );
  }

  function cubeRound(fx, fy, fz) {
    let rx = Math.round(fx);
    let ry = Math.round(fy);
    let rz = Math.round(fz);
    const dx = Math.abs(rx - fx);
    const dy = Math.abs(ry - fy);
    const dz = Math.abs(rz - fz);
    if (dx > dy && dx > dz) {
      rx = -ry - rz;
    } else if (dy > dz) {
      ry = -rx - rz;
    } else {
      rz = -rx - ry;
    }
    return { x: rx, y: ry, z: rz };
  }

  // Returns array of offset coords from a to b inclusive using supercover-nudged cube lerp
  function hexLine(a, b, nudgeSign) {
    const N = hexDistance(a, b);
    if (N === 0) return [{ col: a.col, row: a.row }];
    const ca = offsetToCube(a.col, a.row);
    const cb = offsetToCube(b.col, b.row);
    const eps = (nudgeSign || 1) * 1e-6;
    const ax = ca.x + eps;
    const ay = ca.y + eps;
    const az = ca.z - 2 * eps;
    const bx = cb.x + eps;
    const by = cb.y + eps;
    const bz = cb.z - 2 * eps;
    const results = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const c = cubeRound(
        ax + (bx - ax) * t,
        ay + (by - ay) * t,
        az + (bz - az) * t
      );
      results.push(cubeToOffset(c.x, c.y, c.z));
    }
    return results;
  }

  function getNeighbors(col, row, cols, rows) {
    const dirs = (col & 1) ? ODD_COL_DIRS : EVEN_COL_DIRS;
    const res = [];
    for (let i = 0; i < dirs.length; i++) {
      const nc = col + dirs[i][0];
      const nr = row + dirs[i][1];
      if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
        res.push({ col: nc, row: nr });
      }
    }
    return res;
  }

  function getHexesInRange(center, radius, cols, rows) {
    const out = [];
    const r = Math.ceil(radius);
    for (let c = Math.max(0, center.col - r); c <= Math.min(cols - 1, center.col + r); c++) {
      for (let rr = Math.max(0, center.row - r); rr <= Math.min(rows - 1, center.row + r); rr++) {
        const d = hexDistance(center, { col: c, row: rr });
        if (d <= radius) {
          out.push({ col: c, row: rr, dist: d });
        }
      }
    }
    return out;
  }

  // Flat-top odd-q hex center to pixel
  function hexToPixel(col, row, size, originX, originY) {
    const x = originX + size * 1.5 * col;
    const y = originY + size * SQRT3 * (row + 0.5 * (col & 1));
    return { x, y };
  }

  // Pixel to flat-top odd-q hex
  function pixelToHex(px, py, size, originX, originY) {
    const x = px - originX;
    const y = py - originY;
    const q = (2 / 3 * x) / size;
    const r = (-1 / 3 * x + (SQRT3 / 3) * y) / size;
    const cube = cubeRound(q, -q - r, r);
    return cubeToOffset(cube.x, cube.y, cube.z);
  }

  function hexCorners(cx, cy, size) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i);
      pts.push({
        x: cx + size * Math.cos(angle),
        y: cy + size * Math.sin(angle)
      });
    }
    return pts;
  }

  /**
   * Real Hex Line-of-Sight (LOS) Radar Shadow Calculation
   * Elevation scale:
   *   0 = Sea (0m)
   *   1 = Coast/Plain (120m)
   *   2 = Highland/Hill (580m)
   *   3 = Mountain Ridge (1450m) - Primary Radar Shadow Caster!
   *
   * Aircraft fly at nominal tactical penetration altitude (targetAlt ~ 2.25)
   * A radar sits at (radarHex.elev + 0.35).
   * Any intermediate hex strictly between radar and target with elevation
   * exceeding the LOS ray height blocks radar illumination -> RADAR SHADOW!
   * Mountains (elev 3) ALWAYS cast deep crisp radar shadows behind them!
   */
  function hasRadarLOS(grid, radarPos, targetPos, targetAlt) {
    const dist = hexDistance(radarPos, targetPos);
    if (dist <= 1) return true; // Adjacent hexes are always visible to radar

    const cols = grid.cols;
    const rows = grid.rows;
    const rElev = (grid.getElev(radarPos.col, radarPos.row) || 1) + 0.45;
    const tAlt = typeof targetAlt === 'number' ? targetAlt : 2.15;

    // Check dual-nudge hex lines so boundary rays don't flicker asymmetrically;
    // blocked if BOTH nudged rays are blocked, or if a mountain sits squarely on either path.
    const linePos = hexLine(radarPos, targetPos, +1);
    const lineNeg = hexLine(radarPos, targetPos, -1);

    function checkLineBlocked(line) {
      const n = line.length - 1;
      for (let i = 1; i < n; i++) {
        const p = line[i];
        if (p.col < 0 || p.col >= cols || p.row < 0 || p.row >= rows) continue;
        const midElev = grid.getElev(p.col, p.row);
        if (midElev < 2) continue;
        const t = i / n;
        const rayHeight = rElev + (tAlt - rElev) * t;
        // Mountain (elev 3) strongly blocks tactical air corridors behind it;
        // Highland (elev 2) blocks only if radar is low (elev <= 1) and target is hugging low terrain.
        if (midElev >= 3 && midElev > rayHeight + 0.05) {
          return true;
        }
        if (midElev === 2 && rElev < 1.8 && tAlt < 2.0 && midElev > rayHeight) {
          return true;
        }
      }
      return false;
    }

    const b1 = checkLineBlocked(linePos);
    const b2 = checkLineBlocked(lineNeg);
    return !(b1 && b2);
  }

  /**
   * Computes visibility & radar shadow maps for a single radar station.
   * Returns { inRange: Set<key>, visible: Set<key>, shadowed: Set<key> }
   */
  function computeRadarField(grid, radarPos, range, targetAlt) {
    const inRange = new Set();
    const visible = new Set();
    const shadowed = new Set();
    const hexes = getHexesInRange(radarPos, range, grid.cols, grid.rows);

    for (let i = 0; i < hexes.length; i++) {
      const h = hexes[i];
      const k = keyOf(h.col, h.row);
      inRange.add(k);
      if (hasRadarLOS(grid, radarPos, h, targetAlt)) {
        visible.add(k);
      } else {
        shadowed.add(k);
      }
    }
    return { inRange, visible, shadowed };
  }

  /**
   * Computes combined network field for multiple active radars of one faction.
   * When multiStatic is true (2026 era with >=2 active radars), cross-station
   * triangulation covers any hex visible to ANY station AND even shrinks grazing
   * shadows via diffraction / bistatic scattering (shadow shrinks by ~1 hex depth!).
   */
  function computeFactionRadarNetwork(grid, activeRadars, multiStaticEnabled) {
    const inRange = new Set();
    const visible = new Set();
    const shadowed = new Set();
    const coverCount = new Map(); // key -> number of radars illuminating this hex
    const perRadar = [];

    const multiStaticActive = !!(multiStaticEnabled && activeRadars.length >= 2);
    // In 2026 Multi-Static mode, bistatic bounce elevates effective LOS angle slightly,
    // visibly shrinking mountain shadow cones!
    const effectiveAlt = multiStaticActive ? 2.62 : 2.15;

    for (let i = 0; i < activeRadars.length; i++) {
      const r = activeRadars[i];
      const field = computeRadarField(grid, r, r.range, effectiveAlt);
      perRadar.push({ radar: r, field });

      field.inRange.forEach(function (k) { inRange.add(k); });
      field.visible.forEach(function (k) {
        visible.add(k);
        coverCount.set(k, (coverCount.get(k) || 0) + 1);
      });
    }

    // Multi-static bistatic diffraction: hexes in range that are adjacent to >=2
    // multi-illuminated hexes lose partial shadow protection in 2026 Net!
    if (multiStaticActive) {
      const newlyPierced = [];
      inRange.forEach(function (k) {
        if (visible.has(k)) return;
        const pos = parseKey(k);
        if (grid.getElev(pos.col, pos.row) >= 3) return; // peak itself stays ridge
        const nbs = getNeighbors(pos.col, pos.row, grid.cols, grid.rows);
        let multiLitNeighbors = 0;
        for (let j = 0; j < nbs.length; j++) {
          const nk = keyOf(nbs[j].col, nbs[j].row);
          if ((coverCount.get(nk) || 0) >= 2) multiLitNeighbors++;
        }
        if (multiLitNeighbors >= 2) {
          newlyPierced.push(k);
        }
      });
      for (let i = 0; i < newlyPierced.length; i++) {
        visible.add(newlyPierced[i]);
        coverCount.set(newlyPierced[i], 1);
      }
    }

    inRange.forEach(function (k) {
      if (!visible.has(k)) {
        shadowed.add(k);
      }
    });

    return {
      inRange,
      visible,
      shadowed,
      coverCount,
      perRadar,
      multiStaticActive
    };
  }

  /**
   * A* pathfinding on hex grid with optional cost function (e.g. penalize radar exposure,
   * reward mountain shadow hexes!)
   */
  function findPath(start, goal, cols, rows, costFn, minStepCost) {
    const startKey = keyOf(start.col, start.row);
    const goalKey = keyOf(goal.col, goal.row);
    if (startKey === goalKey) return [{ col: start.col, row: start.row }];

    const hScale = typeof minStepCost === 'number' && minStepCost > 0 ? minStepCost : 1;
    const open = [{ col: start.col, row: start.row, key: startKey, f: hexDistance(start, goal) * hScale }];
    const cameFrom = new Map();
    const gScore = new Map();
    gScore.set(startKey, 0);
    const closed = new Set();

    while (open.length > 0) {
      // Pop lowest f
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const cur = open.splice(bestIdx, 1)[0];
      if (cur.key === goalKey) {
        const path = [];
        let k = goalKey;
        while (k) {
          path.push(parseKey(k));
          k = cameFrom.get(k);
        }
        path.reverse();
        return path;
      }
      if (closed.has(cur.key)) continue;
      closed.add(cur.key);

      const neighbors = getNeighbors(cur.col, cur.row, cols, rows);
      const curG = gScore.get(cur.key);

      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        const nk = keyOf(nb.col, nb.row);
        if (closed.has(nk)) continue;
        const stepCost = costFn ? costFn(nb.col, nb.row, cur.col, cur.row) : 1;
        const tentG = curG + stepCost;
        if (!gScore.has(nk) || tentG < gScore.get(nk)) {
          cameFrom.set(nk, cur.key);
          gScore.set(nk, tentG);
          const h = hexDistance(nb, goal) * hScale;
          open.push({ col: nb.col, row: nb.row, key: nk, f: tentG + h });
        }
      }
    }
    return [{ col: start.col, row: start.row }];
  }

  function hexLabel(col, row) {
    const letters = 'ABCDEFGHIJKLMNOPQRST';
    return (letters[col] || '?') + (row + 1);
  }

  const HexGrid = {
    SQRT3,
    keyOf,
    parseKey,
    offsetToCube,
    cubeToOffset,
    hexDistance,
    hexLine,
    getNeighbors,
    getHexesInRange,
    hexToPixel,
    pixelToHex,
    hexCorners,
    hasRadarLOS,
    computeRadarField,
    computeFactionRadarNetwork,
    findPath,
    hexLabel
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HexGrid;
  } else {
    root.HexGrid = HexGrid;
  }
})(typeof window !== 'undefined' ? window : globalThis);
