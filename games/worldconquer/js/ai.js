'use strict';
/* ============ AI 军团指挥官 ============ */

function createAI(fid, params) {
  let timer = 0.6 + Math.random() * 0.8;
  let respondT = 0; // 夺塔响应的独立短冷却（不跟决策间隔走）
  return {
    fid,
    update(g, dt) {
      // 塔楼威胁响应：周围塔楼在打自己的地盘时即刻调兵夺塔，不等决策冷却
      respondT -= dt;
      if (respondT <= 0) {
        respondT = 0.8;
        respondTowers(g, fid);
      }
      timer -= dt;
      if (timer > 0) return;
      timer = params.interval * (0.75 + Math.random() * 0.5);
      if (g.paused || g.over) return;
      act(g, fid, params);
    },
  };
}

// 塔楼压制响应：扫描所有非己方塔楼，若有己方地盘在其射程内挨打，
// 立即从塔楼周围己方地盘全军压上夺塔（无视宽限期、不走常规决策节奏）。
// 射程列表复用引擎的每帧缓存（towerRange），多个 AI 共享同一份扫描结果
function respondTowers(g, fid) {
  for (const tw of g.regions) {
    if (tw.perk !== 'tower' || tw.owner === fid) continue;
    const underFire = towerRange(g, tw).some((r) => r.owner === fid);
    if (!underFire) continue;
    const srcs = g.adj[tw.id].map((id) => g.regions[id])
      .filter((r) => r.owner === fid && r.troops >= 8); // 留 8 兵以下的地盘别掏空
    if (srcs.length) aiSend(g, srcs.map((r) => r.id), tw.id, fid);
  }
}

// AI 专用出兵：出发地航线正压在碎裂水面上时跳过该地盘（兵踩水即全队落水）
function aiSend(g, srcIds, targetId, fid) {
  const ok = srcIds.filter((id) => !routeHasWater(g, id, targetId, fid));
  return ok.length ? g.sendTroops(ok, targetId, fid) : false;
}

// 沿出兵航线检查是否经过碎裂冰面：水面只可能出现在地形链（冰面/沼泽格）上，
// 只需查路径各桥段的链路折点，不必沿线密集采样
function routeHasWater(g, srcId, targetId, fid) {
  const path = g.findPath(srcId, targetId, fid);
  if (!path) return false;
  const byAir = path.length === 2 && g.regions[srcId].perk === 'airport' &&
    path[0] === srcId && path[1] === targetId;
  if (byAir) return false; // 机场直飞不经过地形链
  for (let i = 1; i < path.length; i++) {
    const chain = g.chains[path[i - 1] + '|' + path[i]];
    if (!chain) continue;
    for (const p of chain) {
      const terr = g.terrainAt(p.x, p.y);
      if (terr && terr.type === 'ice' && terr.ice.state === 'water') return true;
    }
  }
  return false;
}

const PLAYER_GRACE = 18; // 开局宽限默认值：AI 前期不打玩家，先抢中立发育（按难度在 AI_PARAMS.grace 覆盖）

function act(g, fid, P) {
  const mine = g.regions.filter((r) => r.owner === fid);
  if (!mine.length) return;

  // 每块地盘正在抵达的敌援军（防御预估）
  const inbound = {};
  for (const f of g.flights) {
    if (f.target != null) inbound[f.target] = (inbound[f.target] || 0) + (f.fid === fid ? -f.count : f.count);
  }

  const frontMine = [];
  const rearMine = [];
  for (const r of mine) {
    const hasEnemyNeighbor = g.adj[r.id].some((id) => g.regions[id].owner !== fid);
    (hasEnemyNeighbor ? frontMine : rearMine).push(r);
  }

  /* --- 1. 进攻：为每块前线地盘找最划算的目标 --- */
  const attacks = []; // {src, target, score}
  for (const src of frontMine) {
    for (const nid of g.adj[src.id]) {
      const tgt = g.regions[nid];
      if (tgt.owner === fid) continue;
      if (tgt.owner === 0 && g.time < (P.grace ?? PLAYER_GRACE)) continue; // 宽限期不打玩家
      const def = Math.max(0, tgt.troops + (inbound[tgt.id] || 0));
      const avail = Math.floor(src.troops * 0.5);
      if (avail < 2) continue;
      let need = def * P.safety + 1;
      if (tgt.perk) need *= 0.8; // 特殊地盘值得抢
      if (tgt.owner === 0 && P.iq > 0.6) need *= 0.92; // 聪明AI爱打野
      const score = avail - need + (tgt.owner === -1 ? 2 : 0) + (tgt.perk ? PERKS[tgt.perk].aiScore : 0);
      if (score > 0) attacks.push({ src, target: tgt, score });
    }
  }
  attacks.sort((a, b) => b.score - a.score);

  const used = new Set();
  let launched = 0;
  for (const atk of attacks) {
    if (launched >= (P.group || 1)) break;
    if (used.has(atk.src.id)) continue;
    const src = g.regions[atk.src.id];
    if (src.owner !== fid) continue;
    aiSend(g, [atk.src.id], atk.target.id, fid);
    used.add(atk.src.id);
    launched++;
  }

  /* --- 2. 协同群殴（BOSS/困难）：多块地盘合击一个目标 --- */
  if (launched === 0 && P.group > 1) {
    const cand = new Map();
    for (const src of frontMine) {
      if (src.troops < 6) continue;
      for (const nid of g.adj[src.id]) {
        const tgt = g.regions[nid];
        if (tgt.owner === fid) continue;
        if (tgt.owner === 0 && g.time < (P.grace ?? PLAYER_GRACE)) continue;
        const def = Math.max(0, tgt.troops + (inbound[tgt.id] || 0));
        if (!cand.has(nid)) cand.set(nid, { tgt, srcs: [], total: 0 });
        const c = cand.get(nid);
        c.srcs.push(src.id);
        c.total += Math.floor(src.troops * 0.5);
      }
    }
    let best = null;
    for (const c of cand.values()) {
      if (c.srcs.length < 2) continue;
      if (c.total > Math.max(0, c.tgt.troops + (inbound[c.tgt.id] || 0)) * P.safety + 2) {
        if (!best || c.total - c.tgt.troops > best.total - best.tgt.troops) best = c;
      }
    }
    if (best) aiSend(g, best.srcs, best.tgt.id, fid);
  }

  /* --- 3. 后方增援前线 --- */
  if (rearMine.length && Math.random() < 0.5) {
    const donor = rearMine.filter((r) => r.troops >= 16)
      .sort((a, b) => b.troops - a.troops)[0];
    if (donor && frontMine.length) {
      const near = frontMine.reduce((bestR, r) =>
        dist2d(donor.cx, donor.cy, r.cx, r.cy) < dist2d(donor.cx, donor.cy, bestR.cx, bestR.cy) ? r : bestR);
      aiSend(g, [donor.id], near.id, fid);
    }
  }

  /* --- 4. 大后方爆兵外溢：随机撒向邻近中立区 --- */
  for (const src of mine) {
    if (src.troops >= 48 && Math.random() < 0.6) {
      const outs = g.adj[src.id].map((id) => g.regions[id]).filter((r) => r.owner !== fid);
      if (outs.length) {
        const tgt = outs.sort((a, b) => a.troops - b.troops)[0];
        aiSend(g, [src.id], tgt.id, fid);
      }
    }
  }
}
