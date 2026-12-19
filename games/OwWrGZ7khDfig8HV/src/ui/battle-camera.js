(function initializeBattleCamera(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createBattleCameraApi() {
  "use strict";

  // 相对视野下限；任何尺寸/形状都能推近，不把 200 当作场地基准。
  const MIN_VIEW_FRACTION = 0.48;
  const OPENING_HOLD_SECONDS = 2.5;
  const OPENING_RAMP_SECONDS = 1.2;
  const FOLLOW_TAU_SECONDS = 0.14;
  const HEAT_TAU_SECONDS = 1.2;
  const HEAT_WEIGHT = 12;
  const ENGAGE_WEIGHT = 2.5;
  const ENGAGE_DISTANCE = 55;
  // 统计取景约 ±1.5σ；主体与威胁的硬边界另行保护。
  const SPREAD_COVERAGE = 3;
  const MAX_STEP_SECONDS = 0.25;
  // 视野收回到全场时的判定阈值：约 0.01%，亚像素级，避免死区让全屏永远差一点。
  const FULL_VIEW_EPSILON = 1e-4;

  function clamp(value, min, max) {
    return value < min ? min : (value > max ? max : value);
  }

  function smoothstep(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * 运镜控制器：纯表现层，只读战斗快照，不消费随机数、不改战斗状态。
   * update 返回相对场地矩形的视野 { left, top, width, height }；
   * 返回 null 表示视野即场地本身（渲染器跳过相机变换，保持逐像素现状）。
   */
  class BattleCamera {
    constructor() {
      this.intensity = 0;
      this.game = null;
      this.elapsed = 0;
      this.centerX = 0;
      this.centerY = 0;
      this.viewFraction = 1;
      this.unitState = new Map();
      this.impact = 0;
      this.follow = null;
    }

    setIntensity(value) {
      if (!Number.isFinite(value) || value < 0 || value > 2) {
        throw new RangeError("Camera intensity must be a finite number in 0..2");
      }
      this.intensity = value;
    }

    reset(game, arena) {
      this.game = game;
      this.elapsed = 0;
      this.centerX = arena.centerX;
      this.centerY = arena.centerY;
      this.viewFraction = 1;
      this.unitState.clear();
      this.impact = 0;
      this.follow = { x: arena.centerX, y: arena.centerY, fraction: 1 };
    }

    collectCandidates(game, dt) {
      const decay = Math.exp(-dt / HEAT_TAU_SECONDS);
      const nextState = new Map();
      const candidates = [];
      let damagePulse = 0;
      const visit = (unit, primary) => {
        if (!unit || !(unit.fade > 0) || (unit.active === false && unit.hp > 0)) return;
        if (!Number.isFinite(unit.x) || !Number.isFinite(unit.y) ||
            !Number.isFinite(unit.hp)) return;
        const key = unit.instanceId;
        const previous = key === undefined ? null : this.unitState.get(key) || null;
        const maxHp = Number.isFinite(unit.maxHp) && unit.maxHp > 0
          ? unit.maxHp : (previous ? previous.maxHp : Math.max(1, unit.hp));
        const loss = previous ? clamp((previous.hp - unit.hp) / maxHp, 0, 1) : 0;
        const heat = Math.min(1, (previous ? previous.heat * decay : 0) + loss);
        if (primary) damagePulse = Math.max(damagePulse, loss);
        if (key !== undefined) nextState.set(key, { heat, hp: unit.hp, maxHp });
        let weight;
        if (unit.hp > 0) {
          weight = 1 + heat * HEAT_WEIGHT;
        } else {
          // 刚倒下的单位靠余温短暂留住镜头，余温散尽就不再参与。
          weight = heat > 0.01 ? heat : 0;
        }
        if (weight <= 0.01) return;
        candidates.push({ unit, x: unit.x, y: unit.y, weight, heat, primary });
      };
      if (Array.isArray(game.balls)) {
        for (const ball of game.balls) if (ball) visit(ball, !ball.isSummon &&
          !(ball.definition && ball.definition.healthless));
      }
      if (Array.isArray(game.modeEntities)) {
        for (const entity of game.modeEntities) {
          if (entity && (entity.modeEntityType === "zombie" ||
              entity.modeEntityType === "hell-demon")) visit(entity, false);
        }
      }
      this.unitState = nextState;
      this.impact = Math.max(this.impact * Math.exp(-dt / 0.18), Math.min(1, damagePulse * 6));
      return candidates;
    }

    markEngaged(candidates) {
      // 均匀网格找 55 单位内是否有敌人；大人口下避免 O(n²)。
      const cell = ENGAGE_DISTANCE;
      const grid = new Map();
      const keyOf = (x, y) => Math.floor(x / cell) + ":" + Math.floor(y / cell);
      for (const candidate of candidates) {
        const key = keyOf(candidate.x, candidate.y);
        let bucket = grid.get(key);
        if (!bucket) grid.set(key, bucket = []);
        bucket.push(candidate);
      }
      const reach = ENGAGE_DISTANCE * ENGAGE_DISTANCE;
      for (const candidate of candidates) {
        if (candidate.unit.hp <= 0) continue;
        const teamId = candidate.unit.teamId;
        if (teamId === undefined) continue;
        const cellX = Math.floor(candidate.x / cell);
        const cellY = Math.floor(candidate.y / cell);
        let engaged = false;
        for (let dx = -1; dx <= 1 && !engaged; dx += 1) {
          for (let dy = -1; dy <= 1 && !engaged; dy += 1) {
            const bucket = grid.get((cellX + dx) + ":" + (cellY + dy));
            if (!bucket) continue;
            for (const other of bucket) {
              if (other === candidate || other.unit.hp <= 0 ||
                  other.unit.teamId === teamId || other.unit.teamId === undefined) continue;
              const ox = other.x - candidate.x;
              const oy = other.y - candidate.y;
              if (ox * ox + oy * oy <= reach) {
                engaged = true;
                break;
              }
            }
          }
        }
        if (engaged) candidate.weight += ENGAGE_WEIGHT;
      }
    }

    // 主体包围盒是构图约束，不只是统计权重；人数不能把幸存者挤出镜头。
    subjectBounds(candidates, arena) {
      let subjects = candidates.filter(candidate => candidate.primary);
      if (!subjects.length) subjects = candidates;
      if (!subjects.length) return null;
      const padding = Math.min(arena.width, arena.height) * 0.035;
      const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      for (const { unit, x, y } of subjects) {
        const radius = Number.isFinite(unit.radius) ? Math.max(0, unit.radius) : 0;
        const margin = radius + padding;
        // Small bounded look-ahead opens the shot BEFORE ordinary motion hits
        // its edge. Teleports remain smooth catch-up, not a forced camera cut.
        const leadLimit = Math.min(arena.width, arena.height) * 0.18;
        const leadX = Number.isFinite(unit.vx) ? clamp(unit.vx * 0.24, -leadLimit, leadLimit) : 0;
        const leadY = Number.isFinite(unit.vy) ? clamp(unit.vy * 0.24, -leadLimit, leadLimit) : 0;
        bounds.left = Math.min(bounds.left, Math.min(x, x + leadX) - margin);
        bounds.right = Math.max(bounds.right, Math.max(x, x + leadX) + margin);
        bounds.top = Math.min(bounds.top, Math.min(y, y + leadY) - margin);
        bounds.bottom = Math.max(bounds.bottom, Math.max(y, y + leadY) + margin);
      }
      return this.clipBounds(bounds, arena);
    }

    clipBounds(bounds, arena) {
      for (const edge of ["left", "right"]) bounds[edge] = clamp(bounds[edge], arena.left, arena.right);
      for (const edge of ["top", "bottom"]) bounds[edge] = clamp(bounds[edge], arena.top, arena.bottom);
      return bounds;
    }

    includeThreats(game, bounds, arena) {
      if (!bounds || !Array.isArray(game.combatEntities)) return bounds;
      const result = { ...bounds };
      const reach = Math.min(arena.width, arena.height) * 0.2;
      for (const entity of game.combatEntities) {
        if (!entity || entity.entityActive === false || entity.life <= 0 ||
            !Number.isFinite(entity.x) || !Number.isFinite(entity.y)) continue;
        // Explicit presentation bounds support noncircular/long weapons without
        // interpreting visual height (lob altitude) as world-space geometry.
        const focus = entity.cameraFocus;
        if (focus === false) continue;
        const radius = focus && Number.isFinite(focus.radius) && focus.radius >= 0
          ? focus.radius : (Number.isFinite(entity.radius) ? Math.max(0, entity.radius) : 0);
        if (!focus && !entity.isProjectile && radius <= 0) continue;
        const leadX = entity.isProjectile && Number.isFinite(entity.vx) ? entity.vx * 0.12 : 0;
        const leadY = entity.isProjectile && Number.isFinite(entity.vy) ? entity.vy * 0.12 : 0;
        const left = Math.min(entity.x, entity.x + leadX) - radius;
        const right = Math.max(entity.x, entity.x + leadX) + radius;
        const top = Math.min(entity.y, entity.y + leadY) - radius;
        const bottom = Math.max(entity.y, entity.y + leadY) + radius;
        if (right < bounds.left - reach || left > bounds.right + reach ||
            bottom < bounds.top - reach || top > bounds.bottom + reach) continue;
        result.left = Math.min(result.left, left);
        result.right = Math.max(result.right, right);
        result.top = Math.min(result.top, top);
        result.bottom = Math.max(result.bottom, bottom);
      }
      return this.clipBounds(result, arena);
    }

    frameTarget(bounds, arena, x, y, fraction) {
      if (bounds) fraction = Math.min(1, Math.max(fraction,
        (bounds.right - bounds.left) / arena.width,
        (bounds.bottom - bounds.top) / arena.height));
      const halfWidth = arena.width * fraction / 2;
      const halfHeight = arena.height * fraction / 2;
      return {
        x: clamp(x,
          Math.max(arena.left + halfWidth, bounds ? bounds.right - halfWidth : -Infinity),
          Math.min(arena.right - halfWidth, bounds ? bounds.left + halfWidth : Infinity)),
        y: clamp(y,
          Math.max(arena.top + halfHeight, bounds ? bounds.bottom - halfHeight : -Infinity),
          Math.min(arena.bottom - halfHeight, bounds ? bounds.top + halfHeight : Infinity)),
        fraction
      };
    }

    smoothShot(target, dt, excess = 0) {
      // Exact two-stage exponential response: continuous position AND velocity
      // when targets change. All constraints act on target, never on output.
      // Shared coefficients keep the convex arena constraints valid throughout
      // zoom/pan, without a second hard clamp after smoothing.
      const rate = dt / (FOLLOW_TAU_SECONDS / (1 + excess * 1.8));
      const decay = Math.exp(-rate);
      for (const [key, field] of [["x", "centerX"], ["y", "centerY"], ["fraction", "viewFraction"]]) {
        const first = this.follow[key];
        this[field] = target[key] + ((this[field] - target[key]) + (first - target[key]) * rate) * decay;
        this.follow[key] = target[key] + (first - target[key]) * decay;
      }
    }

    update(game, arena, dt) {
      if (!game || !arena) return null;
      if (game !== this.game) this.reset(game, arena);
      const step = Number.isFinite(dt) ? clamp(dt, 0, MAX_STEP_SECONDS) : 0;
      this.elapsed += step;
      const arenaWidth = arena.width;
      const arenaHeight = arena.height;
      if (!(arenaWidth > 0) || !(arenaHeight > 0)) return null;
      if (step === 0) return this.currentView(arena);

      // 关闭时不采样，只把可能仍在跟踪中的视野平滑归位。
      if (this.intensity <= 0) {
        this.unitState.clear();
        this.impact = 0;
        if (this.viewFraction >= 1 - FULL_VIEW_EPSILON) return null;
        this.smoothShot({ x: arena.centerX, y: arena.centerY, fraction: 1 }, step);
        return this.currentView(arena);
      }

      const candidates = this.collectCandidates(game, step);
      this.markEngaged(candidates);
      // Each primary team has equal aggregate baseline importance. Secondary
      // populations share one small budget, regardless of summon/horde count.
      const counts = new Map();
      let secondaryCount = 0;
      for (const candidate of candidates) {
        if (candidate.primary) counts.set(candidate.unit.teamId, (counts.get(candidate.unit.teamId) || 0) + 1);
        else secondaryCount += 1;
      }
      for (const candidate of candidates) candidate.weight *= candidate.primary
        ? 1 / counts.get(candidate.unit.teamId) : 0.3 / Math.max(1, secondaryCount);
      const bounds = this.includeThreats(game, this.subjectBounds(candidates, arena), arena);
      const ramp = smoothstep((this.elapsed - OPENING_HOLD_SECONDS) / OPENING_RAMP_SECONDS);
      const effective = Math.min(1, this.intensity) * ramp;
      const excess = Math.max(0, this.intensity - 1) * ramp;

      let targetX = arena.centerX;
      let targetY = arena.centerY;
      let targetFraction = 1;
      if (effective > 0 && candidates.length > 0) {
        let total = 0;
        let sumX = 0;
        let sumY = 0;
        for (const candidate of candidates) {
          total += candidate.weight;
          sumX += candidate.weight * candidate.x;
          sumY += candidate.weight * candidate.y;
        }
        const centroidX = sumX / total;
        const centroidY = sumY / total;
        let varX = 0;
        let varY = 0;
        for (const candidate of candidates) {
          const dx = candidate.x - centroidX;
          const dy = candidate.y - centroidY;
          varX += candidate.weight * dx * dx;
          varY += candidate.weight * dy * dy;
        }
        const spreadX = Math.sqrt(varX / total);
        const spreadY = Math.sqrt(varY / total);
        const minFraction = MIN_VIEW_FRACTION - excess * 0.22;
        const padding = Math.min(arenaWidth, arenaHeight) * 0.1;
        const spreadFraction = Math.min(1, Math.max(
          (SPREAD_COVERAGE * spreadX + padding) / arenaWidth,
          (SPREAD_COVERAGE * spreadY + padding) / arenaHeight,
          MIN_VIEW_FRACTION - excess * 0.08
        ));
        targetX = arena.centerX + effective * (centroidX - arena.centerX);
        targetY = arena.centerY + effective * (centroidY - arena.centerY);
        targetFraction = 1 - effective * (1 - spreadFraction);
        // 100–200%: deterministic rhythmic punches + damage kick, no combat RNG,
        // flashing or simulation speed changes. Safety framing always wins.
        const phase = (this.elapsed - OPENING_HOLD_SECONDS) * Math.PI * 2 * 2.5;
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(phase), 4);
        targetFraction = Math.max(minFraction,
          targetFraction * (1 - excess * (0.22 * pulse + 0.2 * this.impact)));
        const travel = Math.min(arenaWidth, arenaHeight) * excess * (0.025 + 0.025 * this.impact);
        targetX += travel * Math.sin(phase * 0.5);
        targetY += travel * Math.sin(phase * 0.75);
      }

      const target = this.frameTarget(bounds, arena, targetX, targetY, targetFraction);
      this.smoothShot(target, step, excess);
      return this.currentView(arena);
    }

    currentView(arena) {
      const width = arena.width * this.viewFraction;
      const height = arena.height * this.viewFraction;
      if (this.viewFraction >= 1 - FULL_VIEW_EPSILON) {
        return null;
      }
      return {
        left: this.centerX - width / 2,
        top: this.centerY - height / 2,
        width,
        height
      };
    }
  }

  return {
    BattleCamera,
    BATTLE_CAMERA_MIN_VIEW_FRACTION: MIN_VIEW_FRACTION,
    BATTLE_CAMERA_OPENING_HOLD_SECONDS: OPENING_HOLD_SECONDS
  };
});
