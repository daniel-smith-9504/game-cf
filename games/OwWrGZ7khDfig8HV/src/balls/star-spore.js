(function initializeStarSpore(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? Object.assign({}, require("../core/ball-registry.js"), require("../core/arena-geometry.js"), require("../core/contact-model.js"))
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createStarSporePlugin({ registerBall, resolveArenaGeometry, firstSegmentCircleContact }) {
  // 星孢：本体在 3 秒本体阶段 + 1 秒五孢子阶段之间循环。四个游荡孢子是
  // 战斗实体（trap 源，进入一次 2 伤）；本体保有 HP，化为孢子时同样是半径
  // 5 的同类孢子（进入一次 2 伤），成长阶段以本体接触结算每个敌人一次 7 伤。
  const SPORE_COUNT = 4;
  // 需求给定的有效直径 10：伤害判定、物理半径与视觉共用这个值。
  const SPORE_RADIUS = 5;
  const SPORE_SPEED = 55;
  const SPORE_DAMAGE = 2;
  const GROWTH_DAMAGE = 7;
  const BODY_PHASE_DURATION = 3;
  const SPORE_PHASE_DURATION = 1;
  // 缩小动画占用本体阶段末端，t=3 时已是五孢子；成长动画占用下一个本体
  // 阶段的起点（t=4 开始），成长窗口内每个敌人最多一次 7 伤。
  const SHRINK_DURATION = 0.4;
  const GROW_DURATION = 0.5;
  const SPORE_TURN_MIN = 0.9;
  const SPORE_TURN_MAX = 2.1;
  const SPORE_TURN_SPREAD = 2.4;
  const PERMANENT_LIFE = Number.MAX_SAFE_INTEGER;
  const EPSILON = 1e-9;
  const TAU = Math.PI * 2;
  const BODY_COLOR = "#8b5cf6";
  // 半透明紫色像素块：中心亮、边缘深，不在任何尺寸下铺实心底圆。
  const BODY_PALETTE = Object.freeze({ core: "#e9d5ff", mid: "#ba8bff", edge: "#9255eb" });
  // 小孢子沿用同一像素算法，色层更偏紫罗兰，便于与本体区分。
  const SPORE_PALETTE = Object.freeze({ core: "#e2d7ff", mid: "#b6a0ff", edge: "#9470f8" });
  const BODY_PIXEL_SEED = 0.417;
  // 固定实际像素尺寸与格距：本体和孢子同尺寸，直径变化只增删像素、不拉伸。
  const PIXEL_SIZE = 0.9;
  // 方形像素在格子里的占比：其余是空隙，整体保持半透明点阵感。
  const PIXEL_FILL = 0.66;
  const PIXEL_SPACING = PIXEL_SIZE / PIXEL_FILL;
  const PIXEL_ALPHA_CAP = 0.92;
  // 成长/收缩的水面亮色波纹：只改格子的亮度与颜色，不画额外外圈。
  const RIPPLE_COLOR = "#d6fbff";
  const RIPPLE_WIDTH_RATIO = 0.16;
  const RIPPLE_MIN_WIDTH = 1.1;
  const RIPPLE_ALPHA_GAIN = 0.5;
  const RIPPLE_COLOR_THRESHOLD = 0.4;
  // 遗光星点：纯 VisualEffectSystem 的短时世界坐标对象；按移动距离稀疏采样。
  const TRAIL_STAR_KIND = "star-spore-star";
  const TRAIL_STAR_LIFE = 0.55;
  const TRAIL_STAR_COLOR = "#ede9fe";
  const TRAIL_STAR_CORE_COLOR = "#ffffff";
  const TRAIL_SPACING = 10;
  // 单子步位移超过这个值视为传送/环绕接缝：跳过一次采样，绝不沿跨场直线铺星。
  const TRAIL_MAX_STEP = 36;
  const TRAIL_BODY_STAR_SIZE = 2.4;
  const TRAIL_SPORE_STAR_SIZE = 1.5;
  // 每颗遗光随机偏离采样点 2~4 逻辑单位（圆环内面积均匀、方向无偏置）。
  const TRAIL_OFFSET_MIN = 2;
  const TRAIL_OFFSET_MAX = 4;
  const TRAIL_OFFSET_EDGE = 0.5;
  const SPEED_EPSILON = 1e-6;
  // 本体缩到这个比例以下时，血量数字会整块盖住像素身体；队伍光晕仍要保留。
  const HP_TEXT_MIN_SCALE = 0.7;

  function clamp01(value) {
    if (!Number.isFinite(value)) return 0;
    return value < 0 ? 0 : (value > 1 ? 1 : value);
  }

  // 纯视觉哈希：星空闪烁不消耗战斗随机数。
  function hash01(value) {
    const x = Math.sin(value * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  // 固定格距的格子距离与闪烁种子在模块加载时预计算一次；每帧只做读取与
  // 三角波，不再重复哈希。最大半径覆盖借用/召唤时可能更大的身体。
  const PIXEL_MAX_RADIUS = 40;
  const PIXEL_GRID_HALF = Math.ceil(PIXEL_MAX_RADIUS / PIXEL_SPACING) + 1;
  const PIXEL_GRID_WIDTH = PIXEL_GRID_HALF * 2 + 1;
  const PIXEL_CELL_DISTANCES = new Float64Array(PIXEL_GRID_WIDTH * PIXEL_GRID_WIDTH);
  const PIXEL_CELL_SEEDS = new Float64Array(PIXEL_GRID_WIDTH * PIXEL_GRID_WIDTH);
  for (let gridRow = -PIXEL_GRID_HALF; gridRow <= PIXEL_GRID_HALF; gridRow += 1) {
    for (let gridColumn = -PIXEL_GRID_HALF; gridColumn <= PIXEL_GRID_HALF; gridColumn += 1) {
      const gridIndex = (gridRow + PIXEL_GRID_HALF) * PIXEL_GRID_WIDTH +
        (gridColumn + PIXEL_GRID_HALF);
      PIXEL_CELL_DISTANCES[gridIndex] = Math.hypot(
        gridColumn * PIXEL_SPACING,
        gridRow * PIXEL_SPACING
      );
      PIXEL_CELL_SEEDS[gridIndex] = hash01(gridColumn * 7.13 + gridRow * 3.71);
    }
  }

  // 双方本子步位移的相对扫掠：快速穿过的目标不会因为单帧位置已离开而漏判。
  // 必须在本子步移动之后调用（afterUpdateStep），此时 prevX/prevY 才是本
  // 子步的起点。
  function sweptContact(previousX, previousY, x, y, radius, target) {
    const targetPreviousX = Number.isFinite(target.prevX) ? target.prevX : target.x;
    const targetPreviousY = Number.isFinite(target.prevY) ? target.prevY : target.y;
    return firstSegmentCircleContact(
      previousX - targetPreviousX,
      previousY - targetPreviousY,
      x - target.x,
      y - target.y,
      0,
      0,
      radius + target.radius
    ) !== null;
  }

  // 圆形像素屏幕：固定 0.9 逻辑单位的方格，直径变化只增删格子，不拉伸。
  // 只用 fillRect（无实心底圆、无外圈）；形体的慢速亮度呼吸与逐格闪烁都是
  // 确定性纯绘制，ripple 只叠加格子亮度/颜色。
  function drawPixelBody(canvas, x, y, radius, seed, time, palette, ripple) {
    if (!Number.isFinite(radius) || radius <= 0.2) return;
    const limit = radius - PIXEL_SIZE * 0.45;
    if (limit <= -PIXEL_SIZE) return;
    const reach = Math.min(PIXEL_GRID_HALF, Math.ceil(limit / PIXEL_SPACING));
    const baseAlpha = Number.isFinite(canvas.globalAlpha) ? canvas.globalAlpha : 1;
    // 每个形体自己的慢速亮度呼吸：同屏本体与四颗孢子相位独立，但完全确定。
    const formBrightness = 0.78 + 0.22 *
      (0.5 + 0.5 * Math.sin(time * (1.1 + seed * 1.3) + seed * TAU));
    canvas.save();
    for (let row = -reach; row <= reach; row += 1) {
      const rowOffset = (row + PIXEL_GRID_HALF) * PIXEL_GRID_WIDTH + PIXEL_GRID_HALF;
      for (let column = -reach; column <= reach; column += 1) {
        const index = rowOffset + column;
        const distance = PIXEL_CELL_DISTANCES[index];
        if (distance > limit) continue;
        const cellSeed = PIXEL_CELL_SEEDS[index];
        const depth = 1 - distance / radius;
        const blink = 0.5 + 0.5 * Math.sin(time * (2.2 + cellSeed * 3.2) + cellSeed * TAU);
        let alpha = (0.32 + 0.27 * depth + 0.23 * blink * blink) * formBrightness;
        let color = blink > 0.94 || depth > 0.62
          ? palette.core
          : (depth > 0.25 ? palette.mid : palette.edge);
        if (ripple) {
          const delta = (distance - ripple.radius) / ripple.width;
          if (delta > -1 && delta < 1) {
            const strength = 1 - Math.abs(delta);
            // 叠加在个体闪烁之后，波纹不会被闪烁盖住。
            alpha += strength * strength * RIPPLE_ALPHA_GAIN;
            if (strength > RIPPLE_COLOR_THRESHOLD) color = RIPPLE_COLOR;
          }
        }
        if (alpha <= 0.02) continue;
        canvas.globalAlpha = baseAlpha * Math.min(PIXEL_ALPHA_CAP, alpha);
        canvas.fillStyle = color;
        canvas.fillRect(
          x + column * PIXEL_SPACING - PIXEL_SIZE * 0.5,
          y + row * PIXEL_SPACING - PIXEL_SIZE * 0.5,
          PIXEL_SIZE,
          PIXEL_SIZE
        );
      }
    }
    canvas.restore();
  }

  // 波纹半径只跟随已有成长/收缩时钟：长大时由中心向外，收缩时反向回中心。
  function bodyRipple(state, ball) {
    const radius = Number.isFinite(ball.radius) ? ball.radius : 0;
    if (!(radius > 0)) return null;
    if (state.growing) {
      const progress = clamp01(state.growElapsed / GROW_DURATION);
      return {
        radius: progress * radius,
        width: Math.max(RIPPLE_MIN_WIDTH, radius * RIPPLE_WIDTH_RATIO)
      };
    }
    if (state.phase !== "body") return null;
    const remaining = BODY_PHASE_DURATION - state.phaseElapsed;
    if (remaining >= SHRINK_DURATION) return null;
    const progress = clamp01((SHRINK_DURATION - remaining) / SHRINK_DURATION);
    return {
      radius: (1 - progress) * radius,
      width: Math.max(RIPPLE_MIN_WIDTH, radius * RIPPLE_WIDTH_RATIO)
    };
  }

  // 留在世界坐标上的像素星点：短寿命、原地发亮、渐隐并轻微闪烁。
  function createTrailStar({ x, y, size, seed }) {
    return {
      kind: TRAIL_STAR_KIND,
      life: TRAIL_STAR_LIFE,
      x,
      y,
      size,
      seed,
      draw({ effect }, canvas) {
        const progress = clamp01(effect.age / effect.life);
        const fade = Math.pow(1 - progress, 1.35);
        const twinkle = 0.55 + 0.45 * Math.sin(effect.age * 16 + effect.seed * TAU);
        const alpha = fade * twinkle;
        if (alpha <= 0.02) return;
        const size = effect.size * (0.55 + 0.45 * (1 - progress));
        const baseAlpha = Number.isFinite(canvas.globalAlpha) ? canvas.globalAlpha : 1;
        canvas.save();
        canvas.globalAlpha = baseAlpha * alpha;
        canvas.fillStyle = TRAIL_STAR_COLOR;
        canvas.fillRect(effect.x - size * 0.5, effect.y - size * 0.5, size, size);
        const tip = size * 0.55;
        canvas.fillStyle = TRAIL_STAR_CORE_COLOR;
        canvas.fillRect(effect.x - tip * 0.5, effect.y - size * 1.5, tip, tip);
        canvas.fillRect(effect.x - tip * 0.5, effect.y + size * 1.5 - tip, tip, tip);
        canvas.fillRect(effect.x - size * 1.5, effect.y - tip * 0.5, tip, tip);
        canvas.fillRect(effect.x + size * 1.5 - tip, effect.y - tip * 0.5, tip, tip);
        canvas.restore();
      }
    };
  }

  // 构造走隔离的视觉随机流（引擎 visualRandom），不触碰战斗随机。
  // 每颗星从采样点随机偏离 2~4 逻辑单位：角度均匀、半径按圆环面积均匀，
  // 不产生方向偏置；落到新世界坐标后固定不动，按 arena 裁掉越界位置。
  function emitTrailStar(services, arena, x, y, size) {
    services.createVisualEffect(({ random }) => {
      const angle = random() * TAU;
      const innerSquared = TRAIL_OFFSET_MIN * TRAIL_OFFSET_MIN;
      const outerSquared = TRAIL_OFFSET_MAX * TRAIL_OFFSET_MAX;
      const offsetLength = Math.sqrt(innerSquared + random() * (outerSquared - innerSquared));
      const offsetX = x + Math.cos(angle) * offsetLength;
      const offsetY = y + Math.sin(angle) * offsetLength;
      const point = arena && typeof arena.clampPoint === "function"
        ? arena.clampPoint(offsetX, offsetY, TRAIL_OFFSET_EDGE)
        : { x: offsetX, y: offsetY };
      return createTrailStar({
        x: point.x,
        y: point.y,
        size: size * (0.82 + random() * 0.36),
        seed: random()
      });
    }, {});
  }

  // 按实际位移距离稀疏采样：每 TRAIL_SPACING 个单位一颗；传送/环绕接缝
  // 直接重置里程，避免沿跨场直线铺星。
  function emitPathStars(services, arena, emitter, startX, startY, endX, endY, size) {
    if (![startX, startY, endX, endY].every(Number.isFinite)) return;
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    const distance = Math.hypot(deltaX, deltaY);
    if (!Number.isFinite(distance)) return;
    if (distance > TRAIL_MAX_STEP) {
      emitter.starCarry = 0;
      return;
    }
    if (distance <= EPSILON) return;
    const carry = Number.isFinite(emitter.starCarry) && emitter.starCarry > 0
      ? emitter.starCarry
      : 0;
    let travelled = 0;
    let emitted = 0;
    let need = Math.max(EPSILON, TRAIL_SPACING - carry);
    while (need <= distance - travelled) {
      travelled += need;
      const progress = travelled / distance;
      emitTrailStar(
        services,
        arena,
        startX + deltaX * progress,
        startY + deltaY * progress,
        size
      );
      emitted += 1;
      need = TRAIL_SPACING;
    }
    // 里程必须跨子步累积：没有产星的子步要保留旧 carry，否则 60 Hz 常速
    // 下永远到不了阈值。
    emitter.starCarry = Math.max(0, carry + distance - emitted * TRAIL_SPACING);
  }

  function createSpore(x, y, heading, seed) {
    return {
      kind: "star-spore-spore",
      combatKind: "trap",
      lifecycle: "owner-bound",
      indestructible: true,
      life: PERMANENT_LIFE,
      radius: SPORE_RADIUS,
      x,
      y,
      vx: Math.cos(heading) * SPORE_SPEED,
      vy: Math.sin(heading) * SPORE_SPEED,
      visualSeed: seed,
      // 相对 age 的转向节拍（方向由战斗随机决定，属于玩法随机）。
      nextTurnAt: SPORE_TURN_MIN,
      contacts: new Set(),
      // 距离遗光采样里程（世界单位）；传送时归零，避免跨场铺星。
      starCarry: 0,
      update({ entity, game, services }, dt) {
        const startX = entity.x;
        const startY = entity.y;
        if (entity.age + EPSILON >= entity.nextTurnAt) {
          const angle = Math.atan2(entity.vy, entity.vx) +
            (Math.random() - 0.5) * SPORE_TURN_SPREAD;
          entity.vx = Math.cos(angle) * SPORE_SPEED;
          entity.vy = Math.sin(angle) * SPORE_SPEED;
          entity.nextTurnAt = entity.age + SPORE_TURN_MIN +
            Math.random() * (SPORE_TURN_MAX - SPORE_TURN_MIN);
        }
        const arena = resolveArenaGeometry(game);
        const motion = arena.advanceMotion(entity, dt);
        entity.x = motion.x;
        entity.y = motion.y;
        entity.vx = motion.vx;
        entity.vy = motion.vy;
        // 沿真实移动分段留下世界坐标星点（贴墙折线也不会切角连线）。
        for (const segment of motion.segments) {
          emitPathStars(
            services, arena, entity, segment.x1, segment.y1, segment.x2, segment.y2,
            TRAIL_SPORE_STAR_SIZE
          );
        }
        // 无碰撞体积：只按"进入范围"结算，离开后重新进入可以再次触发。
        const touching = new Set();
        services.forEachContactEnemy((target) => {
          if (!sweptContact(startX, startY, entity.x, entity.y, entity.radius, target)) return;
          const key = target.instanceId;
          touching.add(key);
          if (entity.contacts.has(key)) return;
          services.dealDamage(target, SPORE_DAMAGE);
        });
        entity.contacts = touching;
      },
      draw({ entity, game }, canvas) {
        drawPixelBody(
          canvas, entity.x, entity.y, entity.radius,
          entity.visualSeed, game.time, SPORE_PALETTE, null
        );
      }
    };
  }

  // 本体的基础半径单独记录：化为孢子时 radius 会缩到 5，恢复、视觉插值和
  // Swap 换手都始终以基础半径为准。写入只发生在 update/生成/换手，draw、
  // 查询钩子只读取。
  function ensureBaseRadius(state, ball) {
    let base = state.baseRadii.get(ball);
    if (!Number.isFinite(base) || base <= 0) {
      base = Number.isFinite(ball.radius) && ball.radius > 0 ? ball.radius : 15;
      state.baseRadii.set(ball, base);
    }
    return base;
  }

  function peekBaseRadius(state, ball) {
    const base = state.baseRadii.get(ball);
    if (Number.isFinite(base) && base > 0) return base;
    return Number.isFinite(ball.radius) && ball.radius > 0 ? ball.radius : 15;
  }

  // 尺寸与速度都用同一条线性进度：缩小/成长过程中视觉与速率同步，不做
  // 额外缓动，避免"大小先到位、速度才变"的不一致。
  function bodyScale(state, baseRadius) {
    const ratio = Math.min(1, SPORE_RADIUS / baseRadius);
    if (state.phase === "spore") return ratio;
    if (state.growing) {
      return ratio + (1 - ratio) * clamp01(state.growElapsed / GROW_DURATION);
    }
    const remaining = BODY_PHASE_DURATION - state.phaseElapsed;
    if (remaining < SHRINK_DURATION) {
      return 1 - (1 - ratio) * clamp01((SHRINK_DURATION - remaining) / SHRINK_DURATION);
    }
    return 1;
  }

  function syncBodyRadius(state, ball) {
    const base = ensureBaseRadius(state, ball);
    ball.radius = Math.max(0.5, base * bodyScale(state, base));
  }

  // 0 = 完全孢子尺寸，1 = 完整本体；遗光尺寸和配色用它连续过渡。
  function bodyPresence(state, baseRadius) {
    const ratio = Math.min(1, SPORE_RADIUS / baseRadius);
    if (ratio >= 1) return 0;
    return clamp01((bodyScale(state, baseRadius) - ratio) / (1 - ratio));
  }

  // 孢子阶段与四个实体同一个绝对速率 55；换算成公开移速服务的基础倍率，
  // 外部减速/加速仍按引擎的合成规则叠加，不写计算后的 speedMultiplier。
  function sporeSpeedMultiplier(ball) {
    const speed = Number.isFinite(ball.speed) && ball.speed > EPSILON ? ball.speed : 150;
    return Math.max(EPSILON, SPORE_SPEED / speed);
  }

  // 本体基准 = 自身正常倍率 1；收缩末段线性降到孢子倍率，成长期间线性回升，
  // 完全孢子阶段恒定。成长结束由 afterUpdateStep 强制归一并重算存速。
  function desiredSpeedMultiplier(state, ball) {
    const sporeMultiplier = sporeSpeedMultiplier(ball);
    if (state.phase === "spore") return sporeMultiplier;
    if (state.growing) {
      return sporeMultiplier + (1 - sporeMultiplier) * clamp01(state.growElapsed / GROW_DURATION);
    }
    const remaining = BODY_PHASE_DURATION - state.phaseElapsed;
    if (remaining < SHRINK_DURATION) {
      return 1 + (sporeMultiplier - 1) * clamp01((SHRINK_DURATION - remaining) / SHRINK_DURATION);
    }
    return 1;
  }

  // 记录每具身体自己的基础移速，Swap 归还时把旧身体还回原值。
  function recordSpeedBase(state, ball) {
    let base = state.baseSpeeds.get(ball);
    if (!Number.isFinite(base) || base <= 0) {
      base = Number.isFinite(ball.speedMultiplierBase) && ball.speedMultiplierBase > 0
        ? ball.speedMultiplierBase
        : 1;
      state.baseSpeeds.set(ball, base);
    }
    return base;
  }

  // 必须走 createBehavior 收到的那份稳定服务：Swap 的借用绑定会把它重绑到
  // 承接者，Rion 则只在这份服务上包了 borrowed setter（自倍率合成 + 归还）。
  // 运行体 context.services 通常绕过了 Rion 的适配，不能用于速度。
  function syncBodySpeed(behaviorServices, state, ball, force) {
    if (!behaviorServices || typeof behaviorServices.setSpeedMultiplier !== "function") return;
    const desired = desiredSpeedMultiplier(state, ball);
    if (!force && Number.isFinite(state.appliedSpeed) &&
        Math.abs(desired - state.appliedSpeed) <= SPEED_EPSILON) return;
    behaviorServices.setSpeedMultiplier(desired);
    state.appliedSpeed = desired;
  }

  function canContactDamage(context) {
    // 这两个接触伤害属于本体接触攻击：和引擎派发 onCollision 时一样，
    // 需要行动与本体出伤许可。出伤封锁由 DamageResolver 另外处理。
    const capabilities = context.services.getCapabilities(context.ball);
    return Boolean(capabilities) &&
      capabilities.canAct !== false &&
      capabilities.canBodyAttack !== false;
  }

  const starSporeDefinition = {
    id: "starSpore",
    name: "\u661f\u5b62",
    englishName: "Star Spore",
    color: BODY_COLOR,
    description: "\u672c\u4f53 3 \u79d2\u540e\u7f29\u6210\u5b62\u5b50 / 1 \u79d2\u540e\u5728\u968f\u673a\u5b62\u5b50\u5904\u957f\u56de\u672c\u4f53 / \u5b62\u5b50\u7ecf\u8fc7 2 \u4f24 / \u6210\u957f\u7ecf\u8fc7 7 \u4f24",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    // 完整节奏（3 秒本体 + 1 秒孢子 + 成长）在默认 5 秒借用期内可见。
    rionCycleDuration: 5,
    createBehavior(services) {
      const behaviorServices = services;
      const state = {
        phase: "body",
        phaseElapsed: 0,
        growing: false,
        growElapsed: 0,
        baseRadii: new WeakMap(),
        baseSpeeds: new WeakMap(),
        appliedSpeed: 1,
        growth: null,
        bodyContacts: new Set(),
        // 本体遗光采样里程（世界单位）。
        starCarry: 0
      };
      const spores = [];
      const growthHits = new Set();
      let initialized = false;

      function activeSpores() {
        return spores.filter((spore) => spore && spore.entityActive !== false);
      }

      function clearContacts() {
        state.bodyContacts.clear();
        growthHits.clear();
        for (const spore of spores) {
          if (spore) spore.contacts = new Set();
        }
      }

      function spawnSpores(context) {
        if (initialized) return;
        initialized = true;
        const ball = context.ball;
        // 先记录承接者自己的基础半径/移速，之后的所有缩放都以它为准。
        ensureBaseRadius(state, ball);
        recordSpeedBase(state, ball);
        const arena = resolveArenaGeometry(context.game);
        for (let index = 0; index < SPORE_COUNT; index += 1) {
          const angle = (index / SPORE_COUNT) * TAU;
          const distance = ball.radius + SPORE_RADIUS + 6;
          const point = arena.clampPoint(
            ball.x + Math.cos(angle) * distance,
            ball.y + Math.sin(angle) * distance,
            SPORE_RADIUS
          );
          const heading = Math.random() * TAU;
          const spore = context.services.spawnCombatEntity(
            createSpore(point.x, point.y, heading, hash01(index * 13.37 + 0.71))
          );
          spores.push(spore);
        }
      }

      function clearSpores() {
        for (const spore of spores) {
          if (spore && spore.entityActive !== false) spore.entityActive = false;
        }
      }

      function beginSporePhase(context) {
        state.phase = "spore";
        state.phaseElapsed = 0;
        state.growing = false;
        state.growElapsed = 0;
        state.growth = null;
        clearContacts();
        syncBodyRadius(state, context.ball);
      }

      function chooseGrowthPoint(context) {
        const ball = context.ball;
        const candidates = activeSpores().map((spore) => ({ spore, x: spore.x, y: spore.y }));
        candidates.push({ spore: null, x: ball.x, y: ball.y });
        const index = Math.min(candidates.length - 1, Math.floor(Math.random() * candidates.length));
        return candidates[index];
      }

      function beginBodyPhase(context) {
        const ball = context.ball;
        const chosen = chooseGrowthPoint(context);
        const arena = resolveArenaGeometry(context.game);
        const previousX = ball.x;
        const previousY = ball.y;
        const point = arena.clampPoint(chosen.x, chosen.y, SPORE_RADIUS);
        ball.x = point.x;
        ball.y = point.y;
        if (chosen.spore) {
          // 被选中的游荡孢子成为本体；原本体化成的孢子留在原位，五个世界
          // 位置与总数都保持不变。传送发生在实体更新之前，不会形成扫掠接触。
          const parked = arena.clampPoint(previousX, previousY, SPORE_RADIUS);
          chosen.spore.x = parked.x;
          chosen.spore.y = parked.y;
          chosen.spore.contacts = new Set();
          chosen.spore.starCarry = 0;
        }
        // 本体换位也是传送：里程归零，不会沿旧路径铺星。
        state.starCarry = 0;
        state.phase = "body";
        state.phaseElapsed = 0;
        state.growing = true;
        state.growElapsed = 0;
        state.growth = {
          x: ball.x,
          y: ball.y,
          vx: Number.isFinite(ball.storedVx) ? ball.storedVx : ball.vx,
          vy: Number.isFinite(ball.storedVy) ? ball.storedVy : ball.vy
        };
        clearContacts();
        syncBodyRadius(state, ball);
      }

      function applyGrowthDamage(context, ball) {
        if (!canContactDamage(context)) return;
        context.services.forEachContactEnemy((target) => {
          if (growthHits.has(target.instanceId)) return;
          if (!sweptContact(
            Number.isFinite(ball.prevX) ? ball.prevX : ball.x,
            Number.isFinite(ball.prevY) ? ball.prevY : ball.y,
            ball.x, ball.y, ball.radius, target
          )) return;
          growthHits.add(target.instanceId);
          // 成长阶段本体不实体化，接触伤害只由这一次 7 伤结算，不与普通
          // 本体碰撞叠加。
          context.services.dealDamage(target, GROWTH_DAMAGE);
        });
      }

      function applySporeContactDamage(context, ball) {
        const touching = new Set();
        if (canContactDamage(context)) {
          context.services.forEachContactEnemy((target) => {
            if (!sweptContact(
              Number.isFinite(ball.prevX) ? ball.prevX : ball.x,
              Number.isFinite(ball.prevY) ? ball.prevY : ball.y,
              ball.x, ball.y, ball.radius, target
            )) return;
            const key = target.instanceId;
            touching.add(key);
            if (state.bodyContacts.has(key)) return;
            context.services.dealDamage(target, SPORE_DAMAGE);
          });
        }
        state.bodyContacts = touching;
      }

      return {
        update(context, dt) {
          const ball = context.ball;
          spawnSpores(context);
          const elapsed = Math.max(0, dt);
          state.phaseElapsed += elapsed;
          if (state.phase === "body" && state.growing) {
            state.growElapsed = Math.min(GROW_DURATION, state.growElapsed + elapsed);
          }
          syncBodyRadius(state, ball);
          if (state.phase === "body") {
            if (state.phaseElapsed + EPSILON >= BODY_PHASE_DURATION) beginSporePhase(context);
          } else if (state.phaseElapsed + EPSILON >= SPORE_PHASE_DURATION) {
            beginBodyPhase(context);
          }
          // 收缩末段线性降速、成长期间线性回升、完全孢子阶段恒为 55。
          syncBodySpeed(behaviorServices, state, ball, false);
        },
        // 接触判定放在本子步移动之后：prevX/prevY 是本子步起点，成长最后
        // 一个子步也会结算；成长清理放在这次判定之后，避免最后一帧提前恢复
        // 普通移动。
        afterUpdateStep(context) {
          const ball = context.ball;
          // 星点沿本子步真实经过的世界路径留在原地；成长被钉住时不产生移动，
          // 自然没有原地累积。尺寸随本体存在度线性过渡：孢子阶段与实体同尺寸。
          const baseRadius = peekBaseRadius(state, ball);
          const presence = bodyPresence(state, baseRadius);
          const starSize = TRAIL_SPORE_STAR_SIZE +
            (TRAIL_BODY_STAR_SIZE - TRAIL_SPORE_STAR_SIZE) * presence;
          emitPathStars(
            context.services,
            resolveArenaGeometry(context.game),
            state,
            Number.isFinite(ball.prevX) ? ball.prevX : ball.x,
            Number.isFinite(ball.prevY) ? ball.prevY : ball.y,
            ball.x,
            ball.y,
            starSize
          );
          if (state.phase === "spore") {
            applySporeContactDamage(context, ball);
            return;
          }
          if (!state.growing) return;
          applyGrowthDamage(context, ball);
          if (state.growElapsed + EPSILON >= GROW_DURATION) {
            state.growing = false;
            state.growth = null;
            growthHits.clear();
            // 指定运动期间存速被保留在孢子量级；结束后强制归一化回本体基准。
            syncBodySpeed(behaviorServices, state, ball, true);
          }
        },
        getNextTransitionIn() {
          let remaining = state.phase === "body"
            ? BODY_PHASE_DURATION - state.phaseElapsed
            : SPORE_PHASE_DURATION - state.phaseElapsed;
          if (state.phase === "body" && state.growing) {
            remaining = Math.min(remaining, GROW_DURATION - state.growElapsed);
          }
          return Math.max(EPSILON, remaining);
        },
        // 成长期间原地长大：位置由引擎的指定运动钩子固定，避免 0.5 秒里
        // 以本体速度滑出很远；速度保留到成长结束后继续普通移动。
        getPrescribedMotion() {
          if (!state.growing || !state.growth) return undefined;
          return {
            x: state.growth.x,
            y: state.growth.y,
            vx: state.growth.vx,
            vy: state.growth.vy
          };
        },
        getContactProfile() {
          // 孢子阶段与成长阶段本体不实体化，但始终可被索敌：战斗不会因为
          // 变身而无法结算。
          return state.phase === "body" && !state.growing
            ? undefined
            : { physical: false, targetable: true };
        },
        onBorrowEnd(context) {
          // Rion 借用一个周期后丢弃这份行为：清掉游荡孢子，并把借来的身体
          // 半径与自身移速恢复成它自己的基础值（Rion 的适配层随后还会再写一次
          // 同样的基准，二者一致）。
          clearSpores();
          clearContacts();
          state.growing = false;
          state.growth = null;
          const ball = context && context.ball;
          if (!ball) return;
          ball.radius = peekBaseRadius(state, ball);
          recordSpeedBase(state, ball);
          // 归还时写“常态 1”：普通服务上就是自身基础倍率，Rion 的 borrowed
          // setter 会换算成它自己的自倍率，不会把 Rion 的自身倍率覆盖成 1。
          if (behaviorServices && typeof behaviorServices.setSpeedMultiplier === "function") {
            behaviorServices.setSpeedMultiplier(1);
          }
          state.appliedSpeed = 1;
        },
        onAttackTransfer(context) {
          const { ball, previousBall } = context;
          // Swap 在两具身体之间转移这份行为：旧身体恢复基础半径/移速，新身体
          // 按当前状态重新同步；成长锚点重绑到新身体，旧接触与命中记录清空。
          if (previousBall && previousBall !== ball) {
            previousBall.radius = peekBaseRadius(state, previousBall);
            // 旧身体的稳定服务可能已被借用绑定到新身体，不能用它写旧身体的
            // 移速；和 Swap 处理敌方倍率一样直接还原字段，交给引擎每帧的
            // refreshSpeedMultiplier 重新合成并归一化存速。
            const previousBaseSpeed = recordSpeedBase(state, previousBall);
            if (Number.isFinite(previousBaseSpeed) && previousBaseSpeed > 0) {
              previousBall.speedMultiplierBase = previousBaseSpeed;
            }
          }
          if (!ball) return;
          ensureBaseRadius(state, ball);
          recordSpeedBase(state, ball);
          if (state.growing && state.growth) {
            state.growth.x = ball.x;
            state.growth.y = ball.y;
            state.growth.vx = Number.isFinite(ball.storedVx) ? ball.storedVx : ball.vx;
            state.growth.vy = Number.isFinite(ball.storedVy) ? ball.storedVy : ball.vy;
          }
          clearContacts();
          syncBodyRadius(state, ball);
          // 承接者的基础倍率与这份行为上一次作用的身体不同，必须强制写一次。
          syncBodySpeed(behaviorServices, state, ball, true);
        },
        getHpDisplay({ ball }) {
          const base = peekBaseRadius(state, ball);
          const radius = Number.isFinite(ball.radius) ? ball.radius : base;
          // 孢子状态与成长初段隐去本体内数字；hidden 会连队伍光晕一起隐藏，
          // 所以用空文本让队伍血条保持可见，完整本体仍由渲染器显示 HP。
          if (state.phase === "spore" || radius < base * HP_TEXT_MIN_SCALE) {
            return { text: "" };
          }
          return null;
        },
        getStarSporeState() {
          return {
            phase: state.phase,
            phaseElapsed: state.phaseElapsed,
            growing: state.growing,
            growElapsed: state.growElapsed,
            spores: activeSpores().length
          };
        },
        drawBody({ ball, game }, canvas) {
          // 直接使用已同步的逻辑半径：缩小/成长大小连续，像素身体随之缩放。
          // 完全孢子阶段换成与小孢子一致的紫罗兰配色。
          drawPixelBody(
            canvas, ball.x, ball.y, ball.radius,
            BODY_PIXEL_SEED, game.time,
            state.phase === "spore" ? SPORE_PALETTE : BODY_PALETTE,
            bodyRipple(state, ball)
          );
          return true;
        }
      };
    }
  };

  registerBall(starSporeDefinition);
  return { starSporeDefinition, createSpore };
});
