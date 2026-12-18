(function initializeYaaah(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createYaaahPlugin({ registerBall, resolveArenaGeometry, getArenaWallContacts }) {
  const RADIUS = 10;
  const SPEED = 150;
  const COOLDOWN = 5;
  const RAMP = 0.3;
  const STAGGER = 0.18;
  const STAGGER_STEPS = 11;
  const CALL_DURATION = 3;
  const RECOVERY_AT = RAMP + STAGGER + CALL_DURATION;
  const RECOVERED_AT = RECOVERY_AT + RAMP;
  const CYCLE_LENGTH = RECOVERED_AT + COOLDOWN;
  const STOP_ID = "yaaah-chorus-stop";
  const WAVE_INTERVAL = 0.2;
  const WAVE_COUNT = 15;
  const WAVE_SPEED = 450;
  const WAVE_RANGE = 40;
  const WAVE_DURATION = WAVE_RANGE / WAVE_SPEED;
  const EPSILON = 1e-8;
  const COLOR = "#a75a39";

  const FEATHERS = {
    o: "#211b20", r: "#913033", R: "#ce4641", n: "#59404a", t: "#324648",
    T: "#526861", b: "#713b2c", B: "#a75a39", g: "#d48d45", c: "#e4bb74",
    w: "#f5dfad", e: "#fff1cd", k: "#1f191b", y: "#e4a451"
  };
  const ROOSTER = [
    "...........o.o.o....",
    "..........orRrRo....",
    "..........oRRRro....",
    "..oo......occggo....",
    ".otTo....ogwwgcoyo..",
    "otTTto..ogwekgcgyyo.",
    ".otTtto.ogcwwgcoyy..",
    "..ottttogccgcgro....",
    ".oTtTttogccggrro....",
    "..otTTtoBBggbboo....",
    "...ottobBBBgbo......",
    "....oobBBBBbbo......",
    ".....obBBgbbbo......",
    ".....oobbbboo.......",
    "......ooooo........."
  ];
  // Back and front legs: thigh, ankle, toe. Opposite feet alternate support.
  const WALK = [
    [[7, 15, 5, 17, 4, 18], [12, 15, 15, 17, 17, 18]],
    [[8, 15, 6, 17, 5, 18], [12, 15, 14, 17, 16, 18]],
    [[8, 14, 8, 16, 7, 16], [12, 15, 13, 17, 15, 18]],
    [[8, 14, 11, 15, 12, 16], [11, 15, 10, 17, 12, 18]],
    [[9, 15, 13, 17, 15, 18], [10, 15, 7, 17, 6, 18]],
    [[9, 15, 12, 17, 14, 18], [10, 15, 8, 17, 7, 18]],
    [[9, 15, 11, 17, 13, 18], [10, 14, 10, 16, 12, 16]],
    [[9, 15, 8, 17, 10, 18], [11, 14, 13, 15, 15, 16]]
  ];
  const BOB = [0, 0, -1, -1, 0, 0, -1, -1];

  function paintLeg(canvas, leg, color) {
    const [hipX, hipY, ankleX, ankleY, toeX, toeY] = leg;
    canvas.fillStyle = color;
    for (let step = 0; step <= 3; step++) {
      canvas.fillRect(Math.round(hipX + (ankleX - hipX) * step / 3),
        Math.round(hipY + (ankleY - hipY) * step / 3) - 1, 2, 2);
    }
    canvas.fillRect(Math.min(ankleX, toeX), toeY - 1, Math.abs(toeX - ankleX) + 1, 1);
  }

  function drawRooster(canvas, ball, frame, facing, callAge) {
    const calling = callAge >= 0 && callAge < CALL_DURATION;
    const shake = calling ? Math.round(Math.sin(callAge * 91) * 1.15) : 0;
    canvas.save();
    canvas.translate(Math.round(ball.x) + shake, Math.round(ball.y));
    canvas.scale(facing, 1);
    canvas.translate(-10, -10);
    const [back, front] = WALK[frame];
    paintLeg(canvas, back, "#875b39");
    paintLeg(canvas, front, "#c18b4d");
    const bob = calling ? -1 : BOB[frame];
    for (const [y, row] of ROOSTER.entries()) {
      for (let x = 0; x < row.length;) {
        const pixel = row[x];
        let end = x + 1;
        while (row[end] === pixel) end++;
        if (pixel !== ".") {
          canvas.fillStyle = FEATHERS[pixel];
          canvas.fillRect(x, y + bob, end - x, 1);
        }
        x = end;
      }
    }
    if (calling) {
      canvas.fillStyle = "#211b20"; canvas.fillRect(16, 5, 3, 4);
      canvas.fillStyle = "#ffd071"; canvas.fillRect(16, 4, 4, 1);
      canvas.fillStyle = "#c67a43"; canvas.fillRect(16, 8, 3, 1);
    }
    canvas.restore();
  }

  function crossesWave(target, x, y, from, to, fraction) {
    const x0 = target.prevX - x, y0 = target.prevY - y;
    const dx = (target.x - target.prevX) * fraction, dy = (target.y - target.prevY) * fraction;
    const startDistance = Math.hypot(x0, y0);
    const endDistance = Math.hypot(x0 + dx, y0 + dy);
    if (startDistance + target.radius < from && endDistance + target.radius < to) return false;
    const outer = from + target.radius;
    const growth = to - from;
    const a = dx * dx + dy * dy - growth * growth;
    const b = x0 * dx + y0 * dy - outer * growth;
    const c = x0 * x0 + y0 * y0 - outer * outer;
    if (c <= 0 || a + 2 * b + c <= 0) return true;
    // The closest approach to the expanding wave may occur between simulation frames.
    if (a <= EPSILON) return false;
    const t = -b / a;
    return t > 0 && t < 1 && (a * t + 2 * b) * t + c <= 0;
  }

  function createWave(x, y) {
    const hit = new Set();
    let radius = 0;
    return {
      kind: "yaaah-wave", life: WAVE_DURATION + EPSILON,
      x, y, radius: 0, targetable: false, indestructible: true, cameraFocus: false,
      update({ entity, services }, dt) {
        if (dt <= 0) return;
        const nextRadius = Math.min(WAVE_RANGE, radius + WAVE_SPEED * dt);
        const fraction = (nextRadius - radius) / (WAVE_SPEED * dt);
        services.forEachEnemy(target => {
          if (hit.has(target.instanceId) || !crossesWave(target, x, y, radius, nextRadius, fraction)) return;
          if (services.dealDamage(target, 1, { attackTags: ["sonic"] })) hit.add(target.instanceId);
        });
        radius = entity.radius = nextRadius;
        if (radius >= WAVE_RANGE) entity.entityActive = false;
      },
      draw({ entity }, canvas) {
        if (entity.radius <= 0) return;
        canvas.save();
        canvas.globalAlpha *= 0.9 - 0.55 * (entity.radius / WAVE_RANGE) ** 2;
        canvas.lineWidth = 0.8;
        canvas.strokeStyle = "#f43b3c";
        canvas.beginPath(); canvas.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2); canvas.stroke();
        canvas.restore();
      }
    };
  }

  function cycleAt(time) {
    if (time + EPSILON < COOLDOWN) return { start: 0, speed: 1 };
    const start = COOLDOWN + Math.floor((time - COOLDOWN + EPSILON) / CYCLE_LENGTH) * CYCLE_LENGTH;
    const elapsed = Math.max(0, time - start);
    let speed = 1;
    if (elapsed < RAMP - EPSILON) speed = 1 - elapsed / RAMP;
    else if (elapsed < RECOVERED_AT - EPSILON) speed = Math.max(0, (elapsed - RECOVERY_AT) / RAMP);
    return { start, speed };
  }

  function createBehavior(services) {
    const offset = Math.floor(Math.random() * (STAGGER_STEPS + 1)) * STAGGER / STAGGER_STEPS;
    let lastWave = -Infinity;
    let baseSpeed = null;
    let stoppedBall = null;
    let frame = 0;
    let facing = 1;
    let stride = 0;

    function releaseStop() {
      if (!stoppedBall) return;
      services.clearEffect(stoppedBall, STOP_ID);
      stoppedBall = null;
    }

    function restoreMovement() {
      releaseStop();
      if (baseSpeed === null) return;
      services.setSpeedMultiplier(baseSpeed);
      baseSpeed = null;
    }

    function syncMovement({ ball, game }) {
      const { start, speed } = cycleAt(game.time);
      if (speed === 1) { restoreMovement(); return; }
      if (baseSpeed == null) baseSpeed = ball.definition.id === "rion" ? 1 : ball.speedMultiplierBase;
      if (speed <= EPSILON) {
        if (!stoppedBall) {
          stoppedBall = ball;
          const duration = start + RECOVERED_AT - game.time;
          services.applyEffect(ball, { id: STOP_ID, duration, speedFactor: 0 });
          services.setSpeedMultiplier(baseSpeed);
        }
        return;
      }
      // Restore the stored heading at normal speed before applying the ramp.
      releaseStop();
      services.setSpeedMultiplier(baseSpeed * speed);
    }

    function updateWalk(ball) {
      const distance = Math.hypot(ball.x - ball.prevX, ball.y - ball.prevY);
      if (Math.abs(ball.vx) > EPSILON) facing = Math.sign(ball.vx);
      if (distance <= EPSILON) return;
      stride = (stride + distance / 7) % WALK.length;
      frame = Math.floor(stride);
    }

    return {
      onSpawn(context) {
        facing = context.ball.vx < 0 ? -1 : 1;
        syncMovement(context);
      },
      update: syncMovement,
      updateWhilePaused: syncMovement,
      getNextTransitionIn({ game }) {
        const { start } = cycleAt(game.time);
        if (start === 0) return (COOLDOWN - game.time) / services.getAttackPeriodScale();
        let next = start + CYCLE_LENGTH;
        for (const boundary of [start + RAMP, start + RECOVERY_AT, start + RECOVERED_AT]) {
          if (boundary > game.time + EPSILON) next = Math.min(next, boundary);
        }
        const voiceAt = start + RAMP + offset;
        const index = Math.max(0, Math.floor((game.time - voiceAt + EPSILON) / WAVE_INTERVAL) + 1);
        if (index < WAVE_COUNT) next = Math.min(next, voiceAt + index * WAVE_INTERVAL);
        return (next - game.time) / services.getAttackPeriodScale();
      },
      afterUpdateStep({ ball, game }) {
        updateWalk(ball);
        const { start } = cycleAt(game.time);
        if (start === 0) return;
        const voiceAt = start + RAMP + offset;
        const age = game.time - voiceAt;
        if (age < -EPSILON || age >= CALL_DURATION - EPSILON) return;
        const pulse = Math.floor((age + EPSILON) / WAVE_INTERVAL);
        if (pulse >= WAVE_COUNT) return;
        const waveAt = voiceAt + pulse * WAVE_INTERVAL;
        if (waveAt <= lastWave + EPSILON) return;
        lastWave = waveAt;
        const capabilities = services.getCapabilities(ball);
        if (!capabilities.canBodyAttack || !capabilities.canDealDamage) return;
        if (pulse === 0) services.playSound("ability", { cue: "yaaah-call" });
        services.spawnCombatEntity(createWave(ball.x, ball.y));
      },
      afterUpdateStepWhilePaused({ ball }) { updateWalk(ball); },
      onCollision({ services: contact }, target) { contact.dealDamage(target, 1); },
      onWallBounce(context) {
        const { ball, game } = context;
        const wall = getArenaWallContacts(context)[0];
        if (!wall) return;
        const angle = Math.atan2(wall.normalY, wall.normalX) + (Math.random() - 0.5) * Math.PI * 0.85;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const arena = resolveArenaGeometry(game);
        const spawn = arena.clampPoint(ball.x + dx * (ball.radius + RADIUS + 1),
          ball.y + dy * (ball.radius + RADIUS + 1), RADIUS);
        services.spawnSummon(yaaahSummon, { ...spawn, vx: dx * SPEED, vy: dy * SPEED });
      },
      drawBody({ ball, game }, canvas) {
        const { start, speed } = cycleAt(game.time);
        const callAge = start > 0 ? game.time - start - RAMP - offset : -1;
        drawRooster(canvas, ball, speed <= EPSILON ? 0 : frame, facing, callAge);
        return true;
      },
      onAbilitySealed: restoreMovement,
      onBorrowEnd: restoreMovement,
      onAttackTransfer(context) {
        restoreMovement();
        syncMovement(context);
      }
    };
  }

  const yaaahDefinition = {
    id: "yaaah", name: "YAAAH", englishName: "YAAAH", color: COLOR,
    rosterType: "elite",
    description: "本体20血，碰边召唤2血的队友，子代也能召唤。开局等5秒后，鸡群停步错峰鸣叫3秒，每0.2秒释放一道1伤害的红色声波。全速恢复后冷却5秒，碰撞1伤害。",
    stats: { radius: RADIUS, speed: SPEED, maxHp: 20 },
    collidesWithSummonFamily: true,
    rionCycleDuration: 9,
    createBehavior
  };
  const yaaahSummon = {
    ...yaaahDefinition, id: "yaaah-summon", stats: { radius: RADIUS, speed: SPEED, maxHp: 2 },
    summonsCountForTeamSurvival: true
  };
  registerBall(yaaahDefinition);
  return { yaaahDefinition };
});
