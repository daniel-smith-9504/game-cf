'use strict';
/* ============ 游戏引擎：状态 / 模拟 / 输入 / 渲染 ============ */

const REGION_CAP = 50;      // 每块地盘自然产兵上限
const NEUTRAL_REGEN = 0.6;  // 中立地盘守军自回复速度（兵/秒）
const FLIGHT_SPEED = 330;   // 兵员行军速度（地图单位/秒）

function createGame(level, levelIdx, aspect, hooks, mods) {
  const g = {};
  mods = Object.assign({
    prodMul: 1, sendBonus: 0, startBonus: 0, capBonus: 0, speedBonus: 0, lootBonus: 0,
    // 远征遗物加成（默认关）：waterWalk 踩水不落水 / swampWalk 沼泽不减速 /
    // towerDmg 我方塔楼附加伤害 / airportCdMul·airportBatchBonus 机场调度 / neutralRegenMul 中立回补
    waterWalk: false, swampWalk: false, towerDmg: 0,
    airportCdMul: 1, airportBatchBonus: 0, neutralRegenMul: 1,
  }, mods);
  g.level = level;
  g.levelIdx = levelIdx;
  g.hooks = hooks || {};
  g.time = 0;
  g.speed = 1;
  g.paused = false;
  g.over = false;
  g.result = null;

  /* --- 章节主题 --- */
  g.theme = CHAPTER_THEMES[level.chapter] || CHAPTER_THEMES[1];

  /* --- 地图与地盘（手工网格地图，世界尺寸由地图决定，aspect 不再参与） --- */
  const map = generateMap({ map: level.map });
  g.w = map.w;
  g.h = map.h;
  g.islands = map.islands; // 陆地多边形（岛+湖），渲染裁剪与命中都用它
  g.adj = map.adj;
  g.regions = map.cells.map((c, i) => ({
    id: i, poly: c.poly, cx: c.cx, cy: c.cy, r: c.r, rmin: c.rmin,
    kind: c.kind || 'plain',
    perk: c.kind === 'tower' ? 'tower' : c.kind === 'airport' ? 'airport' : null,
    owner: -1, troops: 0, capital: false, home: false,
  }));

  /* --- 不可占领地形（沼泽 / 冰面） --- */
  g.terrains = map.terrains;
  g.terrainGrid = map.terrainGrid;
  g.chains = map.chains; // 地盘间地形链路标："a|b" -> 冰面/沼泽格中心序列
  const icesByTerrain = {};
  // 冰面按固定周期自动开/合（可通行 iceOpen 秒 -> 水面 iceClosed 秒循环），全地图同步
  g.ices = g.terrains.filter((t) => t.type === 'ice').map((t) => {
    const ice = { ...t, state: 'ice', timer: TERRAIN_CFG.iceOpen };
    icesByTerrain[t.idx] = ice;
    return ice;
  });
  // 按坐标查询所在地块：{ type:'swamp' } / { type:'ice', ice: 冰面状态对象 } / null
  g.terrainAt = function (x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    const idx = g.terrainGrid[r] && g.terrainGrid[r][c];
    if (idx == null) return null;
    const t = g.terrains[idx];
    return t.type === 'ice' ? { type: 'ice', ice: icesByTerrain[idx] } : { type: 'swamp' };
  };

  /* --- 阵营 --- */
  g.factions = [{
    fid: 0, kind: 'player', key: 'player', color: COLORS.player,
    name: '蓝色兵团', prod: 1.35 * mods.prodMul, boss: false, // 玩家经济加成 + 盘外升级
  }];
  level.enemies.forEach((e, i) => {
    const P = e.params || AI_PARAMS[e.diff]; // params：无尽远征的连续难度曲线直传
    g.factions.push({
      fid: i + 1, kind: 'ai', key: e.color, color: COLORS[e.color],
      name: e.name, prod: P.prod, boss: e.diff >= 3,
      diff: e.diff,
    });
  });
  g.factionByKey = {};
  g.factions.forEach((f) => { g.factionByKey[f.key] = f; });

  /* --- 出生点分配 --- */
  const rng = mulberry32(level.seed * 7 + 13);
  const taken = new Set();
  const nearestFree = (fx, fy, farMin) => {
    const ax = fx * g.w, ay = fy * g.h;
    const scored = g.regions
      .filter((r) => !taken.has(r.id))
      .map((r) => ({ r, d: dist2d(r.cx, r.cy, ax, ay) }))
      .sort((a, b) => a.d - b.d);
    for (const s of scored) {
      if (!farMin) return s.r;
      const ok = g.factions.every((f) => f.capitalId == null ||
        dist2d(g.regions[f.capitalId].cx, g.regions[f.capitalId].cy, s.r.cx, s.r.cy) >= farMin);
      if (ok) return s.r;
    }
    return scored[0].r;
  };
  // 出生点最小间距：地图对角线附近，anchors 已按设计分流
  const farMin = Math.min(g.w, g.h) * 0.45;
  const pCap = nearestFree(level.player[0], level.player[1], null);
  pCap.owner = 0; pCap.troops = level.playerStart + mods.startBonus;
  pCap.capital = true; pCap.home = true; taken.add(pCap.id);
  g.factions[0].capitalId = pCap.id;

  level.enemies.forEach((e, i) => {
    const f = g.factions[i + 1];
    const cap = nearestFree(e.anchor[0], e.anchor[1], farMin);
    cap.owner = f.fid; cap.capital = true; cap.home = true; taken.add(cap.id);
    cap.troops = (e.capitalStart || 12) + Math.floor(rng() * 4);
    f.capitalId = cap.id;
    const extra = (e.regions || 1) - 1;
    if (e.scatter) {
      // 散布开局：额外起始地盘全图随机铺开、可能互不相连（无尽远征的单一敌军）。
      // 避开玩家家园周边（与首都同距标准）和塔楼/机场，防止敌军白捡关键地盘
      const scatterFar = Math.min(g.w, g.h) * 0.45;
      const cands = g.regions.filter((r) => r.owner === -1 && !taken.has(r.id) && !r.perk &&
        dist2d(r.cx, r.cy, pCap.cx, pCap.cy) >= scatterFar);
      for (let k = 0; k < extra && cands.length; k++) {
        const pickR = cands.splice(Math.floor(rng() * cands.length), 1)[0];
        pickR.owner = f.fid; pickR.troops = 8 + Math.floor(rng() * 6) + Math.floor((level.depth || 0) / 2);
        taken.add(pickR.id);
      }
    } else {
      // 首都周边连片再占几块（剧情模式）
      let cur = cap.id;
      for (let k = 0; k < extra; k++) {
        const nbs = g.adj[cur].map((id) => g.regions[id]).filter((r) => r.owner === -1 && !taken.has(r.id));
        if (!nbs.length) break;
        const pickR = nbs.sort((a, b) => a.id - b.id)[Math.floor(rng() * nbs.length)];
        pickR.owner = f.fid; pickR.troops = 8 + Math.floor(rng() * 6); taken.add(pickR.id);
        cur = pickR.id;
      }
    }
  });

  /* --- 地块尺寸系数：越大的地盘容纳越多、守军越强 --- */
  const avgR = g.regions.reduce((acc, r) => acc + r.r, 0) / g.regions.length;
  for (const r of g.regions) {
    r.sizeFac = clamp(r.r / avgR, 0.7, 1.6);
    r.capBonusSize = Math.round((r.sizeFac - 1) * 35); // 上限加成（可为负）
  }

  // 中立地盘守军数：离玩家越远越多，大地盘守军更强
  let maxD = 1;
  for (const r of g.regions) maxD = Math.max(maxD, dist2d(r.cx, r.cy, pCap.cx, pCap.cy));
  for (const r of g.regions) {
    if (r.owner !== -1) continue;
    const d = dist2d(r.cx, r.cy, pCap.cx, pCap.cy) / maxD;
    r.troops = Math.max(2, Math.round(lerp(level.neutralBase, level.neutralFar, d) * (0.75 + rng() * 0.55) * r.sizeFac));
    r.neutralMax = r.troops;
  }
  // 关卡可指定某些地盘的固定守军（键为网格坐标 "列,行"），用于要道布防
  if (level.garrisons) {
    for (const r of g.regions) {
      if (r.owner !== -1) continue;
      const key = Math.round((r.cx - TILE / 2) / TILE) + ',' + Math.round((r.cy - TILE / 2) / TILE);
      if (level.garrisons[key] != null) {
        r.troops = level.garrisons[key];
        r.neutralMax = r.troops;
      }
    }
  }

  /* --- 特殊地盘（道具效果）：地图字符自带 T/A 之外随机布点（剧情 1-1 不布） --- */
  const perkRng = mulberry32(level.seed * 3 + 77);
  if (levelIdx >= 1 || level.endless) {
    const farMin2 = Math.min(g.w, g.h) * 0.2;
    const cands = g.regions.filter((r) => !r.perk && !r.capital && r.owner === -1 && !taken.has(r.id) &&
      g.factions.every((f) => f.capitalId == null ||
        dist2d(g.regions[f.capitalId].cx, g.regions[f.capitalId].cy, r.cx, r.cy) > farMin2));
    for (let i = cands.length - 1; i > 0; i--) {
      const j = Math.floor(perkRng() * (i + 1));
      [cands[i], cands[j]] = [cands[j], cands[i]];
    }
    const types = RANDOM_PERKS;
    const numPerks = clamp(Math.round(g.regions.length / 9), 2, 5);
    for (let i = 0; i < Math.min(numPerks, cands.length); i++) cands[i].perk = types[i % types.length];
  }

  /* --- 选择 / 行军 / 特效 --- */
  g.selected = new Set();
  g.flights = [];
  g.streams = [];
  g.pointer = null;
  g.sendRatio = 0.5; // 出兵比例（主程序按存档设置）
  g.fx = [];
  g.particles = [];
  g.shake = 0;

  // 敌军 AI 参数：无尽远征可由关卡配置直传（params 已含提频调参）；
  // 其余情况沿用难度档表，无尽关卡再统一缩短决策间隔（出手更快、压迫感更强）
  g.ais = level.enemies.map((e, i) => {
    const P = e.params || AI_PARAMS[e.diff];
    const params = level.endless && !e.params
      ? Object.assign({}, P, { interval: P.interval * ENDLESS_TUNE.aiIntervalMul })
      : P;
    return createAI(i + 1, params);
  });

  // 新手引导
  g.tutorial = levelIdx === 0 ? { stage: 0, t: 0 } : null;

  /* ================= 模拟 ================= */
  g.update = function (dt) {
    if (g.paused || g.over) return;
    dt *= g.speed;
    g.time += dt;
    g._frame = (g._frame || 0) + 1; // 帧号：塔楼射程缓存与碰撞降频共用
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 18);

    // 产兵
    for (const r of g.regions) {
      if (r.owner < 0) {
        // 灰色守军被打残后会缓慢恢复到初始驻军（怀柔诏书：回补减半）
        if (r.troops < r.neutralMax) r.troops = Math.min(r.neutralMax, r.troops + NEUTRAL_REGEN * mods.neutralRegenMul * dt);
        continue;
      }
      const f = g.factions[r.owner];
      const cap = r.perk === 'airport' ? TERRAIN_CFG.airportCap
        : Math.max(10, REGION_CAP + r.capBonusSize + (r.home ? 25 : 0)
          + (r.perk === 'barracks' ? 20 : 0) + (r.owner === 0 ? mods.capBonus : 0));
      const rate = f.prod * (r.perk === 'barracks' ? 2 : 1) + (r.home ? 1 : 0);
      // 上限只约束自增：超编的兵（外部增援堆进来的）不会被削减
      if (r.troops < cap) r.troops = Math.min(cap, r.troops + rate * dt);
    }

    // AI
    for (const ai of g.ais) ai.update(g, dt);

    // 冰面周期开/合：可通行倒计时归零碎成水面，水面倒计时归零重新冻结
    for (const ice of g.ices) {
      ice.timer -= dt;
      if (ice.timer > 0) continue;
      if (ice.state === 'ice') {
        ice.state = 'water';
        ice.timer = TERRAIN_CFG.iceClosed;
        addFx(g, { type: 'ring', x: ice.cx, y: ice.cy, t: 0, dur: 0.5, color: '#d9f2fb', r0: TILE * 0.2, r1: TILE * 0.75 });
      } else {
        ice.state = 'ice';
        ice.timer = TERRAIN_CFG.iceOpen;
        addFx(g, { type: 'ring', x: ice.cx, y: ice.cy, t: 0, dur: 0.4, color: '#bfe8f5', r0: TILE * 0.2, r1: TILE * 0.7 });
      }
    }

    // 塔楼射击：对周围 8 格（半径 1.5 格）内的非我方地块开火，直接削减驻军
    for (const tw of g.regions) {
      if (tw.perk !== 'tower') continue;
      tw.fireT = (tw.fireT || 0) - dt;
      if (tw.fireT > 0) continue;
      tw.fireT = TERRAIN_CFG.towerInterval;
      // 随机挑一块周围 8 格（半径 1.5 格，含斜角）内的非我方地块（射程列表每帧缓存一次，与 AI 夺塔响应共用）
      const cands = towerRange(g, tw).filter((t) => t.owner !== tw.owner);
      const tgt = cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
      if (tgt && tgt.troops > 0) {
        const dmg = TERRAIN_CFG.towerDamage + (tw.owner === 0 ? mods.towerDmg : 0); // 塔楼射表：我方塔楼附加伤害
        tgt.troops = Math.max(0, tgt.troops - dmg); // 驻军不为负
        addFx(g, { type: 'spark', x: tgt.cx, y: tgt.cy, t: 0, dur: 0.25, color: '#ffd76b' });
        if (tw.owner === 0 || tgt.owner === 0) Sfx.play('hit');
      }
    }

    // 出兵队列：按节奏逐颗发射
    for (let i = g.streams.length - 1; i >= 0; i--) {
      const st = g.streams[i];
      st.timer += dt;
      while (st.emitted < st.total() && st.timer >= st.interval) {
        st.timer -= st.interval;
        st.emitted++;
        const total = st.total();
        const c = st.emitted === total ? st.count - st.unit * (total - 1) : st.unit;
        g.flights.push({
          fid: st.fid, count: c, target: st.target, unit: st.unit,
          pts: st.pts, dist: st.dist, traveled: 0, speed: st.speed,
          air: st.air, front: st.front,
        });
      }
      if (st.emitted >= st.total()) g.streams.splice(i, 1);
    }

    // 行军：沼泽大幅减速（沼泽军靴：我方不减）；踩上碎裂成水面的冰面整队落水（踏浪符：我方踩水不沉）
    for (let i = g.flights.length - 1; i >= 0; i--) {
      const f = g.flights[i];
      const p = posOnPath(f);
      f.x = p.x; f.y = p.y; // 位置缓存：渲染与碰撞复用，避免一帧内反复走折线
      const terr = g.terrainAt(p.x, p.y);
      let mul = 1;
      if (terr && terr.type === 'swamp') mul = (f.fid === 0 && mods.swampWalk) ? 1 : TERRAIN_CFG.swampSpeed;
      f.traveled += f.speed * mul * dt;
      if (f.traveled >= f.dist) { resolveFlight(g, f); g.flights.splice(i, 1); continue; }
      if (terr && terr.type === 'ice' && terr.ice.state === 'water' && !(f.fid === 0 && mods.waterWalk)) {
        // 踩上碎裂的冰面：整队落水
        spawnParticles(g, p.x, p.y, '#9fd4e8', 10);
        g.flights.splice(i, 1);
      }
    }

    // 空中遭遇：不同阵营的兵迎面相遇直接对冲抵消。
    // 空间分桶（36px 格）+ 每 10 帧判定一次：深层无尽飞行点可达数百，
    // 全量两两检测是 O(n²) 每帧热点，分桶后只查相邻格的候选
    if (g.flights.length > 1 && g._frame % 10 === 0) {
      const CELL = 36, buckets = new Map();
      for (let i = 0; i < g.flights.length; i++) {
        const f = g.flights[i];
        if (f.count <= 0 || f.traveled >= f.dist || !f.front) continue; // 非前线兵不参与碰撞
        f._x = f.x; f._y = f.y; // 复用行军阶段缓存的位置
        f._ck = Math.floor(f._x / CELL) * 4096 + Math.floor(f._y / CELL);
        f._idx = i;
        const k = f._ck;
        const list = buckets.get(k);
        if (list) list.push(f); else buckets.set(k, [f]);
      }
      let collided = false;
      for (const list of buckets.values()) {
        for (let li = 0; li < list.length; li++) {
          const a = list[li];
          if (a.count <= 0 || a.traveled >= a.dist) continue;
          const cx0 = Math.floor(a._x / CELL), cy0 = Math.floor(a._y / CELL);
          for (let gx = cx0 - 1; gx <= cx0 + 1; gx++) {
            for (let gy = cy0 - 1; gy <= cy0 + 1; gy++) {
              const nbrs = buckets.get(gx * 4096 + gy);
              if (!nbrs) continue;
              for (const b of nbrs) {
                // 每对只处理一次：不同格按格号定序，同格按下标定序
                if (b === a || b._ck < a._ck || (b._ck === a._ck && b._idx <= a._idx)) continue;
                if (b.count <= 0 || b.traveled >= b.dist || b.fid === a.fid) continue;
                const dx = b._x - a._x, dy = b._y - a._y;
                if (dx * dx + dy * dy > 18 * 18) continue; // 碰撞半径
                const kill = Math.min(a.count, b.count);
                a.count -= kill;
                b.count -= kill;
                collided = true;
                addFx(g, { type: 'spark', x: (a._x + b._x) / 2, y: (a._y + b._y) / 2, t: 0, dur: 0.25, color: '#ffffff' });
                if (a.count <= 0) break;
              }
              if (a.count <= 0) break;
            }
            if (a.count <= 0) break;
          }
        }
      }
      if (collided) {
        Sfx.play('hit');
        for (let i = g.flights.length - 1; i >= 0; i--) {
          if (g.flights[i].count <= 0) g.flights.splice(i, 1);
        }
      }
    }

    // 特效
    for (let i = g.fx.length - 1; i >= 0; i--) {
      const e = g.fx[i];
      e.t += dt;
      if (e.t >= e.dur) g.fx.splice(i, 1);
    }
    for (let i = g.particles.length - 1; i >= 0; i--) {
      const p = g.particles[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt;
      if (p.t >= p.dur) g.particles.splice(i, 1);
    }

    // 引导进度
    if (g.tutorial) g.tutorial.t += dt;

    // 胜负判定每 0.25 秒一次即可，避免每帧 filter 分配数组
    g._endT = (g._endT || 0) + dt;
    if (g._endT >= 0.25) { g._endT = 0; checkEnd(g); }
  };

  function resolveFlight(g, f) {
    const t = g.regions[f.target];
    if (f.fid === t.owner) {
      t.troops += f.count; // 兵始终可以进入，上限只限制自然增长
      if (f.fid === 0) addFx(g, { type: 'text', x: t.cx, y: t.cy - t.r * 0.4, str: '+' + f.count, dur: 0.9, color: '#3f8cff' });
      return;
    }
    // 堡垒：来袭兵力打折
    const dmg = t.perk === 'fort' ? Math.ceil(f.count * 0.7) : f.count;
    t.troops -= dmg;
    if (t.troops < 0) {
      const prevKey = g.factions[t.owner] ? g.factions[t.owner].key : 'neutral';
      t.owner = f.fid;
      t.troops = -t.troops;
      if (t.perk === 'mine') t.troops += 25;
      if (f.fid === 0 && mods.lootBonus && prevKey !== 'neutral') {
        t.troops += mods.lootBonus; // 缴获补给
        addFx(g, { type: 'text', x: t.cx, y: t.cy - t.r * 0.4, str: '+' + mods.lootBonus, dur: 0.9, color: '#ffc94d' });
      }
      g.selected.delete(t.id);
      addFx(g, { type: 'ring', x: t.cx, y: t.cy, t: 0, dur: 0.5, color: g.factions[f.fid].color, r0: t.r * 0.3, r1: t.r * 1.25 });
      spawnParticles(g, t.cx, t.cy, g.factions[f.fid].color, 14);
      if (f.fid === 0) {
        Sfx.play('capture');
        if (t.perk && PERKS[t.perk]) g.hooks.onToast && g.hooks.onToast(`${PERKS[t.perk].icon} 夺得${PERKS[t.perk].name}！${PERKS[t.perk].brief}`);
        if (g.tutorial && g.tutorial.stage === 0) { g.tutorial.stage = 1; g.tutorial.t = 0; }
      } else if (t.capital || prevKey !== 'neutral') Sfx.play('hit');
    } else {
      addFx(g, { type: 'spark', x: t.cx, y: t.cy, t: 0, dur: 0.25, color: g.factions[f.fid].color });
      if (f.fid === 0 || t.owner === 0) Sfx.play('hit');
    }
  }

  function checkEnd(g) {    if (g.over) return;
    const playerCount = g.regions.filter((r) => r.owner === 0).length;
    const enemyAlive = g.regions.some((r) => r.owner > 0);
    if (!enemyAlive) {
      g.over = true;
      const par = parTimes(level);
      const stars = g.time <= par[0] ? 3 : g.time <= par[1] ? 2 : 1;
      g.result = { win: true, stars, time: g.time };
      Sfx.play('win');
      g.hooks.onEnd && g.hooks.onEnd(g.result);
    } else if (playerCount === 0 && !g.flights.some((f) => f.fid === 0) && !g.streams.some((st) => st.fid === 0)) {
      g.over = true;
      g.result = { win: false, stars: 0, time: g.time };
      Sfx.play('lose');
      g.hooks.onEnd && g.hooks.onEnd(g.result);
    }
  }

  /* ================= 指令 ================= */

  // 陆地寻路：从 from 到 to，中间必须经过己方地盘（to 可以是任意归属）
  // 返回地盘 id 序列 [from, ..., to]；不可达返回 null
  // 机场特例：从机场出发（冷却完毕）可直飞任意地盘
  g.findPath = function (from, to, fid) {
    if (from === to) return null;
    const src = g.regions[from];
    if (src.owner !== fid) return null;
    if (src.perk === 'airport' && g.time >= (src.airportReadyAt || 0)) return [from, to];
    const prev = { [from]: -1 };
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      for (const nid of g.adj[cur]) {
        if (nid in prev) continue;
        prev[nid] = cur;
        if (nid === to) {
          const path = [to];
          let k = to;
          while (prev[k] !== -1) { k = prev[k]; path.unshift(k); }
          return path;
        }
        // 只有己方地盘可以穿行
        if (g.regions[nid].owner === fid) queue.push(nid);
      }
    }
    return null;
  };

  // 是否可以从 from 出兵到 to（供 UI 判定显示）
  g.canSend = function (from, to, fid) {
    return !!g.findPath(from, to, fid);
  };

  g.sendTroops = function (srcIds, targetId, fid) {
    let any = false;
    let unreachable = false;
    for (const sid of srcIds) {
      if (sid === targetId) continue;
      const srcR = g.regions[sid];
      if (srcR.owner !== fid) continue;
      const path = g.findPath(sid, targetId, fid);
      if (!path) { unreachable = true; continue; }
      const byAir = path.length === 2 && srcR.perk === 'airport' && path[0] === sid && path[1] === targetId;
      // 途经地形链的桥段：把冰面/沼泽格中心插进航线，兵员逐格跨过而不是直线抄近道
      const pts = [{ x: g.regions[path[0]].cx, y: g.regions[path[0]].cy }];
      for (let i = 1; i < path.length; i++) {
        if (!byAir) {
          const chain = g.chains[path[i - 1] + '|' + path[i]];
          if (chain) for (const p of chain) pts.push(p);
        }
        pts.push({ x: g.regions[path[i]].cx, y: g.regions[path[i]].cy });
      }
      // 出兵比例：玩家可在 HUD 切换 50%/75%/100%，军火库 +20%，升级再加成
      let frac = srcR.perk === 'depot' ? g.sendRatio + 0.2 : g.sendRatio;
      if (fid === 0) frac += mods.sendBonus;
      frac = Math.min(1, frac);
      const count = Math.floor(srcR.troops * frac);
      if (count < 1) { unreachable = true; continue; }
      srcR.troops -= count;
      let total = 0;
      for (let i = 1; i < pts.length; i++) total += dist2d(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
      // 分片封顶：≤8 兵逐个成点；超过就两两聚合成大点（>16 四四合、>32 八八合…），
      // 每翻一倍，每个点代表的兵力翻倍（2/4/8…）。数值再大，单次调动的点数也稳定不超过 8——
      // 深层无尽同屏飞行点数随之减半以上，碰撞检测候选大幅缩水
      let unit = 1;
      while (count > 8 * unit) unit *= 2;
      const nShards = Math.ceil(count / unit);
      // 大点走得慢（每翻倍 -10% 速度，下限 0.7×）：大军压境的压迫感，
      // 同时抵消合并点位带来的到达速度优势，保持排行榜公平
      const slow = Math.max(0.7, 1 - 0.1 * Math.log2(unit));
      // 前线标记：出发地四邻存在非己方地盘（或机场直飞）才参与空中碰撞。
      // 后方内部走廊的兵不会与敌军流线相交，跳过它们可把碰撞候选削减一个数量级
      const front = byAir || g.adj[sid].some((nid) => g.regions[nid].owner !== fid);
      g.streams.push({
        fid, target: targetId, pts, dist: total,
        count, unit, nShards, air: byAir, front,
        emitted: 0, timer: 0, interval: 0.09, // 分片已封顶 8 个，固定节奏逐颗发射
        speed: FLIGHT_SPEED * slow * (fid === 0 ? 1 + mods.speedBonus : 1) * (byAir ? 1.15 : 1),
      });
      g.streams[g.streams.length - 1].total = function () { return this.nShards; };
      if (byAir) {
        // 机场配额：累计出发兵力达限额进入冷却（航空调度：限额更高、冷却更短）
        const batch = TERRAIN_CFG.airportBatch + (fid === 0 ? mods.airportBatchBonus : 0);
        srcR.launched = (srcR.launched || 0) + count;
        if (srcR.launched >= batch) {
          srcR.launched = 0;
          const cd = TERRAIN_CFG.airportCd * (fid === 0 ? mods.airportCdMul : 1);
          srcR.airportReadyAt = g.time + cd;
          srcR.airportCdSpan = cd; // 冷却读条按实际时长归一化
          if (fid === 0) g.hooks.onToast && g.hooks.onToast(`✈️ 机场兵力调度饱和，冷却 ${Math.round(cd)} 秒`);
        }
      }
      any = true;
    }
    if (fid === 0) {
      if (any) Sfx.play('send');
      else if (unreachable) g.hooks.onToast && g.hooks.onToast('无法到达：需要先打通相邻的地盘');
    }
    return any;
  };

  /* --- 地盘属性信息（长按查看） --- */
  g.regionInfo = function (r) {
    const own = r.owner >= 0 ? g.factions[r.owner] : null;
    let type = '普通地盘', icon = '';
    if (r.home) { type = '家园'; icon = '🏠'; }
    else if (r.perk) { type = PERKS[r.perk].name; icon = PERKS[r.perk].icon; }
    const cap = r.perk === 'airport' ? TERRAIN_CFG.airportCap
      : Math.max(10, REGION_CAP + r.capBonusSize + (r.home ? 25 : 0) + (r.perk === 'barracks' ? 20 : 0));
    let rate = 0;
    if (own) rate = (own.prod * (r.perk === 'barracks' ? 2 : 1) + (r.home ? 1 : 0));
    else if (r.troops < r.neutralMax) rate = NEUTRAL_REGEN;
    const extra = r.perk === 'tower' ? '每 0.1 秒炮击周围 8 格内随机一块非我方地块（削 1 驻军）'
      : r.perk === 'airport'
        ? (g.time < (r.airportReadyAt || 0)
          ? `冷却中（剩 ${Math.ceil(r.airportReadyAt - g.time)} 秒）`
          : `可直飞任意地盘 · 出兵 ${TERRAIN_CFG.airportBatch + mods.airportBatchBonus} 兵后冷却 ${Math.round(TERRAIN_CFG.airportCd * mods.airportCdMul)} 秒 · 只能单独选中出击`)
        : '';
    return {
      icon, type, extra,
      faction: own
        ? (Save.data.patterns ? `${own.name}（${patName(own.key)}花纹）` : own.name)
        : (Save.data.patterns ? '无主之地（无花纹）' : '无主之地'),
      troops: Math.floor(r.troops), cap, rate: Math.round(rate * 10) / 10,
      ownerColor: (own && !Save.data.patterns) ? own.color : '#9aa0a8',
      cx: r.cx, cy: r.cy,
    };
  };

  /* ================= 输入（地图坐标） ================= */
  g.drag = null;
  g.lastTap = null; // 双击检测：上次点按的地盘与时刻

  g.inLand = function (x, y) {
    return g.islands.some((poly) => pointInPoly(x, y, poly));
  };
  g.hitRegion = function (x, y) {
    if (!g.inLand(x, y)) return null;
    for (const r of g.regions) if (pointInPoly(x, y, r.poly)) return r;
    return null;
  };

  g.onDown = function (x, y) {
    if (g.paused || g.over) return;
    const r = g.hitRegion(x, y);
    g.drag = { x0: x, y0: y, moved: false };
    g.pointer = { x, y };
    g.pressOwn = !!(r && r.owner === 0);
    g.pressId = r ? r.id : null;
    g.inspectPending = r ? { id: r.id } : null;
    g.inspectSwallow = false;
    clearTimeout(g.inspectTimer);
    g.inspectTimer = setTimeout(() => {
      if (!g.inspectPending || (g.drag && g.drag.moved)) return;
      const rr = g.regions[g.inspectPending.id];
      g.inspectPending = null;
      g.inspectSwallow = true; // 手指原地抬起时吞掉；若之后继续拖动，onMove 里转回正常拖拽
      g.hooks.onInspect && g.hooks.onInspect(g.regionInfo(rr));
    }, 400);
  };

  g.onMove = function (x, y) {
    if (!g.drag || g.paused || g.over) return;
    g.pointer = { x, y };
    // 长按详情弹出后手指继续拖：关掉详情卡，本次手势无缝转为出兵拖拽
    if (g.inspectSwallow && dist2d(x, y, g.drag.x0, g.drag.y0) > 14) {
      g.inspectSwallow = false;
      g.hooks.onInspectDismiss && g.hooks.onInspectDismiss();
    }
    if (g.inspectPending && dist2d(x, y, g.drag.x0, g.drag.y0) > 14) {
      g.inspectPending = null;
      clearTimeout(g.inspectTimer);
    }
    if (!g.drag.moved && dist2d(x, y, g.drag.x0, g.drag.y0) > 14) g.drag.moved = true;
    if (g.drag.moved && g.pressOwn) {
      const r = g.hitRegion(x, y);
      // 机场不参与聚合：既不扫入其他地盘，从机场拖拽时也不带上别人
      if (r && r.owner === 0 && r.perk !== 'airport' &&
          !(g.pressId != null && g.regions[g.pressId].perk === 'airport')) {
        g.selected.add(r.id);
      }
    }
  };

  g.onUp = function (x, y) {
    g.inspectPending = null;
    clearTimeout(g.inspectTimer);
    if (g.inspectSwallow) { g.inspectSwallow = false; g.drag = null; return; } // 长按查看后吞掉本次手势
    if (!g.drag || g.paused || g.over) { g.drag = null; return; }
    const wasTap = !g.drag.moved;
    const startedOwn = g.pressOwn;
    g.drag = null;
    g.pointer = null;
    const r = g.hitRegion(x, y);

    if (wasTap) {
      if (!r) { g.selected.clear(); g.lastTap = null; return; }
      if (r.owner === 0) {
        g.lastTap = null;
        if (r.perk === 'airport') {
          // 机场只能单独选中：点它清空多选，再点一次取消
          const wasAlone = g.selected.has(r.id) && g.selected.size === 1;
          g.selected.clear();
          if (!wasAlone) g.selected.add(r.id);
        } else {
          // 已选中有机场时点其他地盘 = 放弃机场、重新开始选择
          if (Array.from(g.selected).some((id) => g.regions[id].perk === 'airport')) g.selected.clear();
          if (g.selected.has(r.id) && g.selected.size === 1) g.selected.delete(r.id);
          else g.selected.add(r.id);
        }
      } else {
        // 敌方/无主地盘：快速连点两下 = 全军聚合出击
        const t = Date.now();
        if (g.lastTap && g.lastTap.id === r.id && t - g.lastTap.t < 350) {
          g.lastTap = null;
          g.allOutAttack(r.id);
          return;
        }
        g.lastTap = { id: r.id, t };
        if (g.selected.size) g.sendSelected(r.id);
      }
      return;
    }
    g.lastTap = null;
    // 拖拽结束：从起点（及路径选中的己方地盘）向目标出兵
    if (r && r.owner !== 0) {
      const srcs = new Set(g.selected);
      if (startedOwn && g.pressId != null) srcs.add(g.pressId);
      if (g.sendTroops([...srcs].filter((id) => g.regions[id].owner === 0), r.id, 0)) g.selected.clear();
    } else if (r && r.owner === 0 && r.id !== g.pressId && g.selected.size) {
      g.sendSelected(r.id); // 拖到己方地盘 = 增援
    } else if (!startedOwn && !r) {
      g.selected.clear();
    }
  };

  g.sendSelected = function (targetId) {
    const srcs = Array.from(g.selected).filter((id) => g.regions[id].owner === 0);
    if (g.sendTroops(srcs, targetId, 0)) g.selected.clear();
  };

  // 双击敌方/无主地盘触发：所有己方地盘一齐向目标出兵（寻路不到的自动跳过；机场不参与聚合）
  g.allOutAttack = function (targetId) {
    const srcs = g.regions.filter((r) => r.owner === 0 && r.perk !== 'airport' && r.id !== targetId).map((r) => r.id);
    if (!srcs.length) return;
    if (g.sendTroops(srcs, targetId, 0)) {
      g.selected.clear();
      const t = g.regions[targetId];
      addFx(g, { type: 'ring', x: t.cx, y: t.cy, t: 0, dur: 0.5, color: '#ffffff', r0: t.r * 0.3, r1: t.r * 1.4 });
      g.hooks.onToast && g.hooks.onToast('⚔️ 全军出击！各地盘兵力正在聚拢');
    }
  };

  /* ================= 渲染 ================= */
  g.render = function (ctx, cw, ch, dpr) {
    const scale = Math.min(cw / g.w, ch / g.h);
    const ox = (cw - g.w * scale) / 2;
    const oy = (ch - g.h * scale) / 2;
    g.view = { scale, ox, oy };
    const shx = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
    const shy = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = g.theme.sea; // 章节海洋底色
    ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(ox + shx, oy + shy);
    ctx.scale(scale, scale);

    // 岛屿多边形点很多：整图路径缓存为 Path2D，投影/裁剪/海岸线复用同一份
    const islandPath = g._islandPath || (g._islandPath = buildPath2D(g.islands));

    // 岛屿投影（每岛一次）
    for (const dy of [10, 0]) {
      ctx.save();
      ctx.translate(6 - (dy ? 6 : 0), dy || 0);
      ctx.fillStyle = dy ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.35)';
      ctx.fill(islandPath);
      ctx.restore();
    }

    // 地盘（裁剪到陆地，边界格不入水）
    ctx.save();
    ctx.clip(islandPath);

    // 不可占领地形：沼泽（泥泞）与冰面（完好/开裂/碎裂成水面）
    for (const t of g.terrains) {
      drawPoly(ctx, t.poly);
      if (t.type === 'swamp') {
        ctx.fillStyle = '#5c6b3f';
        ctx.fill();
        ctx.fillStyle = 'rgba(40,52,26,0.55)';
        for (const [dx, dy, rr] of [[0.3, 0.35, 0.16], [0.68, 0.6, 0.2], [0.62, 0.25, 0.1], [0.3, 0.75, 0.11]]) {
          ctx.beginPath();
          ctx.arc(t.cx + (dx - 0.5) * TILE, t.cy + (dy - 0.5) * TILE, TILE * rr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const ice = g.ices.find((ic) => ic.idx === t.idx);
        if (ice && ice.state === 'water') {
          ctx.fillStyle = g.theme.sea;
          ctx.fill();
          ctx.strokeStyle = 'rgba(180,220,235,0.5)';
          ctx.lineWidth = 2;
          const wob = Math.sin(g.time * 3 + t.idx) * 3;
          ctx.beginPath();
          ctx.moveTo(t.cx - TILE * 0.25, t.cy + wob);
          ctx.quadraticCurveTo(t.cx, t.cy - 6 + wob, t.cx + TILE * 0.25, t.cy + wob);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#c9e6f2';
          ctx.fill();
          // 离自动碎裂越近裂纹越密（剩余不足一半开始显现）
          const stress = ice ? 1 - Math.max(0, ice.timer) / TERRAIN_CFG.iceOpen : 0;
          if (stress > 0.5) {
            ctx.strokeStyle = `rgba(60,110,140,${0.25 + stress * 0.45})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(t.cx - TILE * 0.32, t.cy - TILE * 0.1);
            ctx.lineTo(t.cx - TILE * 0.05, t.cy + TILE * 0.08);
            ctx.lineTo(t.cx + TILE * 0.2, t.cy - TILE * 0.15);
            ctx.moveTo(t.cx - TILE * 0.05, t.cy + TILE * 0.08);
            ctx.lineTo(t.cx + TILE * 0.12, t.cy + TILE * 0.32);
            ctx.stroke();
          }
        }
      }
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const r of g.regions) {
      drawPoly(ctx, r.poly);
      const pat = Save.data.patterns;
      let fill;
      if (r.owner < 0) fill = pat ? '#b9bec6' : g.theme.neutral; // 章节中立地配色
      else if (pat) fill = '#dde1e8'; // 花纹模式：统一浅底色，阵营靠花纹区分
      else fill = tint(g.factions[r.owner].color, 0.66);
      ctx.fillStyle = fill;
      ctx.fill();
      if (pat && r.owner >= 0) {
        if (!g._patCache) g._patCache = {};
        const key = g.factions[r.owner].key;
        if (!g._patCache[key]) g._patCache[key] = makeFactionPattern(ctx, key);
        ctx.fillStyle = g._patCache[key];
        ctx.fill(); // 同一路径再铺一次花纹
      }
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // 行军兵员也在陆地裁剪内；机场直飞的部队最后绘制，显示在最上层。
    // 合批：每阵营建一条 Path2D，整批一次 fill/stroke，深层无尽也只产生几次 draw call
    const drawFlightBatch = (flights) => {
      const pat = Save.data.patterns;
      const paths = new Map(); // fid -> Path2D
      for (const f of flights) {
        // 一个点代表多个兵时加大（每翻倍 +3px，封顶 +9）
        const grow = Math.min(9, 3 * Math.log2(f.unit || 1));
        const p = posOnPath(f);
        let m = paths.get(f.fid);
        if (!m) { m = new Path2D(); paths.set(f.fid, m); }
        // moveTo 先断开子路径：连续 arc 会从上一子路径终点拉连接线，fill 会糊成大色块
        if (pat) {
          m.moveTo(p.x + 8 + grow, p.y);
          factionShapePath(m, g.factions[f.fid].key, p.x, p.y, 8 + grow);
        } else {
          const rr = 7 + grow;
          m.moveTo(p.x + rr, p.y);
          m.arc(p.x, p.y, rr, 0, Math.PI * 2);
        }
      }
      for (const [fid, path] of paths) {
        ctx.fillStyle = pat ? '#2f333a' : g.factions[fid].color;
        ctx.fill(path);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = pat ? 2 : 2.5;
        ctx.stroke(path);
      }
    };
    drawFlightBatch(g.flights.filter((f) => !f.air));
    drawFlightBatch(g.flights.filter((f) => f.air));
    ctx.restore();

    // 海岸线描边：给每座岛一圈干净的轮廓线，伸向海边的地盘界线自然接上
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(15,22,30,0.45)'; // 深色打底（海面一侧形成光晕）
    ctx.lineWidth = 13;
    ctx.stroke(islandPath);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; // 白色海岸线
    ctx.lineWidth = 5;
    ctx.stroke(islandPath);

    // 选中光圈（裁剪到陆地：边缘地盘的 Voronoi 多边形伸出海岸，描边不能跟着出海）
    if (g.selected.size) {
      ctx.save();
      ctx.clip(islandPath);
      const pulse = 0.5 + 0.5 * Math.sin(g.time * 6);
      ctx.strokeStyle = `rgba(255,255,255,${0.65 + 0.3 * pulse})`;
      ctx.lineWidth = 7;
      for (const id of g.selected) { drawPoly(ctx, g.regions[id].poly); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(63,140,255,0.9)';
      ctx.lineWidth = 3.5;
      for (const id of g.selected) { drawPoly(ctx, g.regions[id].poly); ctx.stroke(); }
      ctx.restore();
    }

    // 中心圆点 + 数字 + 家园/道具图标
    for (const r of g.regions) {
      // 圆圈不得超出陆地（沿海格用离海最小距离约束）
      const nf = clamp(Math.min(r.r * 0.34, (r.rmin || 140) - 8), 20, 46);
      const rr = nf * 1.05;
      const own = r.owner >= 0 ? g.factions[r.owner] : null;
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, rr, 0, Math.PI * 2);
      ctx.fillStyle = (own && !Save.data.patterns) ? own.color : '#ffffff';
      ctx.fill();
      ctx.fillStyle = (own && !Save.data.patterns) ? '#ffffff' : '#3a3f45';
      ctx.font = `800 ${nf}px -apple-system,'PingFang SC',sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.floor(r.troops)), r.cx, r.cy + nf * 0.06);

      if (r.perk) {
        ctx.font = `${nf * 0.9}px -apple-system,'PingFang SC',sans-serif`;
        ctx.fillText(PERKS[r.perk].icon, r.cx, r.cy - rr - nf * 0.62);
      }
      // 机场冷却读条（绕数字圆一圈，按本次实际冷却时长归一化）
      if (r.perk === 'airport' && g.time < (r.airportReadyAt || 0)) {
        const frac = clamp((r.airportReadyAt - g.time) / (r.airportCdSpan || TERRAIN_CFG.airportCd), 0, 1);
        ctx.beginPath();
        ctx.arc(r.cx, r.cy, rr + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.strokeStyle = 'rgba(255,214,102,0.95)';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      if (r.capital && own) {
        ctx.font = `${nf * 0.95}px -apple-system,'PingFang SC',sans-serif`;
        ctx.fillText('🏠', r.cx, r.cy - rr - nf * 0.62);
        if (own.boss) {
          ctx.font = `700 ${nf * 0.5}px -apple-system,'PingFang SC',sans-serif`;
          ctx.fillStyle = 'rgba(40,20,10,0.75)';
          ctx.fillText(own.name, r.cx, r.cy + rr + nf * 0.75);
          ctx.fillStyle = (own && !Save.data.patterns) ? '#ffffff' : '#3a3f45';
        }
      }
    }

    // 特效
    for (const e of g.fx) {
      const k = e.t / e.dur;
      if (e.type === 'ring') {
        ctx.beginPath();
        ctx.arc(e.x, e.y, lerp(e.r0, e.r1, k), 0, Math.PI * 2);
        ctx.strokeStyle = e.color;
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = 6 * (1 - k) + 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (e.type === 'spark') {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.t < 0.12 ? 14 * (e.t / 0.12) : 14 * (1 - (e.t - 0.12) / (e.dur - 0.12)), 0, Math.PI * 2);
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.5 * (1 - k);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (e.type === 'text') {
        ctx.font = `800 30px -apple-system,'PingFang SC',sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 1 - k;
        ctx.fillText(e.str, e.x, e.y - k * 34);
        ctx.globalAlpha = 1;
      }
    }
    for (const p of g.particles) {
      const k = p.t / p.dur;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 拖拽指挥箭头：从每个出发地画到指针位置（实线，起点贴数字圆边缘）
    if (g.drag && g.pointer) {
      const srcs = new Set(g.selected);
      if (g.pressId != null && g.regions[g.pressId] && g.regions[g.pressId].owner === 0) srcs.add(g.pressId);
      if (srcs.size) {
        ctx.lineCap = 'round';
        for (const id of srcs) {
          const r = g.regions[id];
          const dx = g.pointer.x - r.cx, dy = g.pointer.y - r.cy;
          const d = Math.hypot(dx, dy);
          if (d < r.r * 0.8) continue;
          const ang = Math.atan2(dy, dx);
          // 起点落在中心圆形（数字圆）的边缘上
          const nr = clamp(r.r * 0.34, 22, 46) * 1.05;
          const sx = r.cx + Math.cos(ang) * nr;
          const sy = r.cy + Math.sin(ang) * nr;
          // 尖端统一汇聚到指针那一点：箭身缩短到汇聚点前，箭头尖端画在汇聚点上
          const ex = g.pointer.x - Math.cos(ang) * 44;
          const ey = g.pointer.y - Math.sin(ang) * 44;
          // 深色描边打底 + 白色主线，浅色地图上也清晰
          for (const pass of [['rgba(15,25,45,0.35)', 13], ['rgba(255,255,255,0.95)', 7]]) {
            ctx.strokeStyle = pass[0];
            ctx.lineWidth = pass[1];
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
          ctx.save();
          ctx.translate(g.pointer.x, g.pointer.y);
          ctx.rotate(ang);
          for (const pass of [['rgba(15,25,45,0.35)', 1.25], ['rgba(255,255,255,0.98)', 1]]) {
            ctx.fillStyle = pass[0];
            ctx.beginPath();
            ctx.moveTo(0, 0); // 尖端 = 汇聚点
            ctx.lineTo(-46 * pass[1], -18 * pass[1]);
            ctx.lineTo(-37 * pass[1], 0);
            ctx.lineTo(-46 * pass[1], 18 * pass[1]);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 新手引导
    if (g.tutorial) drawTutorial(ctx, g);

    ctx.restore();
  };

  function drawTutorial(ctx, g) {
    const tu = g.tutorial;
    let msg = null;
    if (tu.stage === 0) msg = Save.data.patterns
      ? '👉 按住你的圆点花纹地盘，拖到旁边无花纹的地盘试试！'
      : '👉 按住你的蓝色地盘，拖到旁边的灰色地盘试试！';
    else if (tu.stage === 1 && tu.t < 7) msg = '🎉 每块地盘都会自动产兵，赶走所有敌人就赢啦！';
    if (!msg) return;
    ctx.font = "700 32px -apple-system,'PingFang SC',sans-serif";
    // 手机窄屏：按地图宽度折行，避免气泡超出屏幕
    const maxW = Math.min(g.w * 0.8, 760);
    const lines = wrapTextByChar(ctx, msg, maxW);
    const lineH = 42;
    const tw = Math.max(...lines.map((ln) => ctx.measureText(ln).width));
    const bw = tw + 52;
    const bh = lines.length * lineH + 20;
    const bx = g.w / 2, by = g.h - 90;
    ctx.fillStyle = 'rgba(20,24,30,0.78)';
    roundRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, Math.min(31, bh / 2));
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => {
      ctx.fillText(ln, bx, by - bh / 2 + 10 + lineH / 2 + i * lineH);
    });
    if (tu.stage === 0) {
      const cap = g.regions[g.factions[0].capitalId];
      let tgt = null, bd = 1e18;
      for (const r of g.regions) {
        if (r.owner !== -1) continue;
        const d = dist2d(r.cx, r.cy, cap.cx, cap.cy);
        if (d < bd) { bd = d; tgt = r; }
      }
      if (tgt) {
        const t = (Math.sin(g.time * 5) + 1) / 2;
        const ax = lerp(cap.cx, tgt.cx, 0.3 + t * 0.35);
        const ay = lerp(cap.cy, tgt.cy, 0.3 + t * 0.35);
        const ang = Math.atan2(tgt.cy - cap.cy, tgt.cx - cap.cx);
        ctx.save();
        ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = `rgba(255,255,255,${0.85 - t * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(26, 0); ctx.lineTo(-10, -16); ctx.lineTo(-2, 0); ctx.lineTo(-10, 16);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  return g;
}

/* ---------------- 辅助 ---------------- */

// 塔楼射程内地块（半径 1.5 格，含斜角）：每帧只算一次，射击与 AI 夺塔响应共用
function towerRange(g, tw) {
  if (tw._rangeF === g._frame && tw._range) return tw._range;
  tw._rangeF = g._frame;
  tw._range = g.regions.filter((t) => t.id !== tw.id && dist2d(t.cx, t.cy, tw.cx, tw.cy) <= TILE * 1.5);
  return tw._range;
}

// 花纹模式：给阵营 key 生成可平铺的 CanvasPattern（深色笔画，铺在浅色底上）
function makeFactionPattern(ctx, key) {
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const p = c.getContext('2d');
  p.strokeStyle = '#2f333a';
  p.fillStyle = '#2f333a';
  p.lineCap = 'square';
  const kind = FACTION_PATTERNS[key] || 'dots';
  if (kind === 'dots') {
    p.beginPath();
    p.arc(6, 6, 3.2, 0, Math.PI * 2);
    p.arc(18, 18, 3.2, 0, Math.PI * 2);
    p.fill();
  } else if (kind === 'diagA') {
    p.lineWidth = 3.5;
    p.beginPath();
    p.moveTo(-6, 18); p.lineTo(18, -6);
    p.moveTo(6, 30); p.lineTo(30, 6);
    p.stroke();
  } else if (kind === 'diagB') {
    p.lineWidth = 3.5;
    p.beginPath();
    p.moveTo(-6, 6); p.lineTo(18, 30);
    p.moveTo(6, -6); p.lineTo(30, 18);
    p.stroke();
  } else if (kind === 'checker') {
    p.fillRect(0, 0, 12, 12);
    p.fillRect(12, 12, 12, 12);
  } else if (kind === 'hlines') {
    p.lineWidth = 3.5;
    p.beginPath();
    p.moveTo(0, 6); p.lineTo(24, 6);
    p.moveTo(0, 18); p.lineTo(24, 18);
    p.stroke();
  } else if (kind === 'vlines') {
    p.lineWidth = 3.5;
    p.beginPath();
    p.moveTo(6, 0); p.lineTo(6, 24);
    p.moveTo(18, 0); p.lineTo(18, 24);
    p.stroke();
  } else if (kind === 'cross') {
    p.lineWidth = 2;
    p.beginPath();
    p.moveTo(-6, 18); p.lineTo(18, -6);
    p.moveTo(6, 30); p.lineTo(30, 6);
    p.moveTo(-6, 6); p.lineTo(18, 30);
    p.moveTo(6, -6); p.lineTo(30, 18);
    p.stroke();
  }
  return ctx.createPattern(c, 'repeat');
}

// 花纹模式：按阵营 key 构建兵员形状路径（调用方负责 fill/stroke）
function factionShapePath(ctx, key, x, y, r) {
  const shape = FACTION_SHAPES[key] || 'circle';
  if (shape === 'circle') {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  } else if (shape === 'triangle') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.9, y + r * 0.7);
    ctx.lineTo(x - r * 0.9, y + r * 0.7);
    ctx.closePath();
  } else if (shape === 'diamond') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  } else if (shape === 'square') {
    const k = r * 0.82;
    ctx.rect(x - k, y - k, k * 2, k * 2);
  } else if (shape === 'plus') {
    const t = r * 0.36;
    ctx.moveTo(x - t, y - r);
    ctx.lineTo(x + t, y - r);
    ctx.lineTo(x + t, y - t);
    ctx.lineTo(x + r, y - t);
    ctx.lineTo(x + r, y + t);
    ctx.lineTo(x + t, y + t);
    ctx.lineTo(x + t, y + r);
    ctx.lineTo(x - t, y + r);
    ctx.lineTo(x - t, y + t);
    ctx.lineTo(x - r, y + t);
    ctx.lineTo(x - r, y - t);
    ctx.lineTo(x - t, y - t);
    ctx.closePath();
  } else if (shape === 'pentagon') {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

// 沿途经点折线取位置；d 可选（渲染拖影传 traveled-16/32），避免整对象拷贝
function posOnPath(f, d) {
  const pts = f.pts;
  if (d == null) d = f.traveled;
  for (let i = 1; i < pts.length; i++) {
    const seg = dist2d(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    if (d <= seg || i === pts.length - 1) {
      const t = seg > 0 ? clamp(d / seg, 0, 1) : 0;
      return { x: lerp(pts[i - 1].x, pts[i].x, t), y: lerp(pts[i - 1].y, pts[i].y, t) };
    }
    d -= seg;
  }
  return pts[pts.length - 1];
}

function addFx(g, e) { g.fx.push(e); }

function spawnParticles(g, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 180;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      t: 0, dur: 0.5 + Math.random() * 0.4, r: 3.5 + Math.random() * 4, color,
    });
  }
}

// 多边形集合构建 Path2D（渲染时每帧复用，避免重复逐点建路径）
function buildPath2D(polys) {
  const path = new Path2D();
  for (const poly of polys) {
    if (!poly || poly.length < 3) continue;
    path.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) path.lineTo(poly[i].x, poly[i].y);
    path.closePath();
  }
  return path;
}

function drawPoly(ctx, poly) {
  if (!poly || poly.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 中文文案按字符折行（中文无空格分词，逐字测量，emoji 按整码点处理）
function wrapTextByChar(ctx, text, maxW) {
  const lines = [];
  let cur = '';
  for (const ch of text) {
    if (cur && ctx.measureText(cur + ch).width > maxW) {
      lines.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}
