(function (root) {
  'use strict';
  var FLOOR = 432, STEP = 1 / 120;
  var PHYSICS = { speed: 280, acceleration: 2500, friction: 3100, gravity: 1700, jump: 610, step: STEP };
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function ownsKey(s, color) { return !!((s.keyring && s.keyring[color]) || (s.hasKey && s.key && (s.key.color || 'yellow') === color)); }
  function hasExitKey(s, exit) {
    if (exit.requiredKeys && exit.requiredKeys.length) return exit.requiredKeys.every(function (color) { return ownsKey(s, color); });
    return s.hasKey && (!exit.color || (s.key && (s.key.color || 'yellow') === exit.color));
  }
  function surfaceActive(s, block) { return (!block.needsSignal || !!s.signals[block.needsSignal]) && (!block.offSignal || !s.signals[block.offSignal]); }
  function enemyGateOpen(s, trap) {
    if (!trap.enemyGate) return true;
    var gate = trap.enemyGate, enemy = s.enemies[gate.index];
    return !!enemy && ((!enemy.alive && gate.allowDefeated) || (enemy.alive && enemy.phase === gate.phase));
  }
  function create(index, suppliedLevel) {
    var level = suppliedLevel || root.RageLevels[index];
    if (!level) throw new Error('Unknown level');
    var spawn = level.spawn || { x: 72, feet: FLOOR, facing: 1 };
    var traps = clone(level.traps);
    traps.forEach(function (t, i) { t.id = i; t.phase = t.always ? 'active' : 'idle'; t.timer = 0; t.startY = t.y; t.startX = t.x; t.vy = 0; if (t.type === 'bridge') t.oneWay = true; if (t.type === 'swing') { var angle = Math.sin((t.offset || 0) * Math.PI * 2 / t.period) * t.angle; t.x = t.startX + Math.sin(angle) * t.length; t.y = t.startY + Math.cos(angle) * t.length; t.phase = 'active'; } });
    var enemies = clone(level.enemies || []);
    enemies.forEach(function (e) {
      e.w = e.kind === 'snail' ? 40 : 34; e.h = e.kind === 'mouse' ? 21 : e.kind === 'slime' || e.kind === 'fly' || e.kind === 'ladybug' ? 24 : 28;
      e.y = e.groundY !== undefined ? e.groundY - e.h : e.kind === 'bee' ? FLOOR - 166 : e.kind === 'fly' ? FLOOR - 78 : FLOOR - e.h;
      e.oldY = e.y; e.home = e.x; e.homeY = e.y; e.direction = e.direction || 1;
      e.phase = e.kind === 'frog' || e.kind === 'bee' || e.kind === 'fly' ? 'idle' : 'walk'; e.timer = 0; e.cooldown = 0; e.vx = 0; e.vy = 0; e.alive = true; e.defeatTimer = 0;
      if (isWaterCreature(e)) {
        e.w = e.kind === 'worm' ? 38 : e.kind === 'worm_ring' ? 46 : 32; e.h = e.kind === 'barnacle' ? 24 : 28;
        e.homeY = e.surface !== undefined ? e.surface : FLOOR;
        e.y = e.homeY; e.oldY = e.y; e.phase = 'hidden'; e.cooldown = 0; e.extension = 0;
        if (e.kind === 'barnacle') { e.y = e.homeY - e.h; e.phase = 'idle'; }
      }
    });
    var springs = clone(level.springs || []);
    springs.forEach(function (spring) { spring.timer = 0; });
    var switches = clone(level.switches || []), steps = clone(level.steps || []);
    switches.forEach(function (button) { button.pressed = false; button.contact = false; });
    steps.forEach(function (step) { step.targetY = step.y; step.y += step.rise || 144; step.enabled = false; step.oneWay = true; });
    var exit = clone(level.exit), exitPlatform = exit.platform ? { x: exit.x + (exit.platform.offset || 0), y: exit.y !== undefined ? exit.y : FLOOR, w: exit.platform.w, h: 32, oneWay: true } : null;
    if (exit.targetY !== undefined && exit.y === undefined) exit.y = FLOOR;
    if (exit.requiredKeys && exit.requiredKeys.length) exit.needsKey = true;
    var blocks = clone(level.blocks || []);
    blocks.forEach(function (block) { block.broken = false; block.used = false; block.bump = 0; });
    var movers = clone(level.movers || []);
    movers.forEach(function (mover) { mover.homeX = mover.x; mover.homeY = mover.y; mover.h = mover.h || 24; mover.oneWay = true; var phase = (mover.offset || 0) * Math.PI * 2 / mover.period; mover.x += Math.sin(phase) * (mover.range || 0); mover.y += Math.sin(phase) * (mover.rangeY || 0); });
    movers.forEach(function (mover) { if (mover.routeSignal) { mover.railX = mover.homeX; mover.routeTarget = mover.homeX; } });
    enemies.forEach(function (enemy) {
      if (enemy.supportMover === undefined || !movers[enemy.supportMover]) return;
      var board = movers[enemy.supportMover];
      enemy.x = board.x + (enemy.boardOffset !== undefined ? enemy.boardOffset : (board.w - enemy.w) / 2);
      enemy.y = board.y - enemy.h; enemy.oldY = enemy.y; enemy.homeY = enemy.y; enemy.ridingMover = enemy.supportMover;
    });
    return {
      index: index, level: level, traps: traps, enemies: enemies, springs: springs, switches: switches, steps: steps, signals: {}, signalTimers: {}, sequenceIndex: 0, blocks: blocks, movers: movers, exitPlatform: exitPlatform, coins: clone(level.coins),
      player: { x: spawn.x, y: spawn.feet - 38, w: 26, h: 38, vx: 0, vy: 0, grounded: true, coyote: 0.09, buffer: 0, facing: spawn.facing, climbing: false, ladder: -1, ladderCooldown: 0, carry: 0 },
      exit: exit, key: level.key ? clone(level.key) : null, keys: clone(level.keys || []), keyring: {}, hasKey: false,
      mode: 'play', time: 0, deadTime: 0, events: [], progress: 0, coinsTaken: 0,
      jumpThisStep: false, landedLastStep: false, springJumpLastStep: false
    };
  }
  function isWaterCreature(e) { return e.kind === 'fish_blue' || e.kind === 'fish_yellow' || e.kind === 'fish_purple' || e.kind === 'barnacle' || e.kind === 'worm' || e.kind === 'worm_ring'; }
  function creatureDangerous(e) { return !isWaterCreature(e) || e.kind === 'barnacle' || (e.phase !== 'hidden' && e.phase !== 'warning'); }
  function die(s, cause) {
    if (s.mode !== 'play') return;
    s.mode = 'dead'; s.deadTime = 0;
    s.events.push({ type: 'death', cause: cause, x: s.player.x, y: s.player.y });
  }
  function solids(s) {
    var list = s.level.floors.filter(function (block) { return surfaceActive(s, block); });
    s.traps.forEach(function (t) {
      if ((t.type === 'crumble' || t.type === 'vanish' || t.type === 'bridge') && t.phase !== 'gone') list.push(t);
      if (t.type === 'drop' && t.phase === 'landed') list.push(t);
    });
    s.steps.forEach(function (step) { if (step.enabled) list.push(step); });
    s.blocks.forEach(function (block) { if (!block.broken) list.push(block); });
    s.movers.forEach(function (mover) { if (surfaceActive(s, mover)) list.push(mover); });
    if (s.exitPlatform) list.push(s.exitPlatform);
    return list;
  }
  function updateMovers(s, dt) {
    var p = s.player, ride = { dx: 0, dy: 0 }, carried = false;
    var fixedSupport = p.grounded && solids(s).some(function (surface) { return s.movers.indexOf(surface) === -1 && Math.abs(p.y + p.h - surface.y) < 2 && p.x + p.w > surface.x && p.x < surface.x + surface.w; });
    s.movers.forEach(function (mover) {
      var x = mover.x, y = mover.y, phase = (s.time + (mover.offset || 0)) * Math.PI * 2 / mover.period;
      var baseX = mover.homeX;
      if (mover.routeSignal) {
        mover.routeTarget = s.signals[mover.routeSignal] ? mover.routeX : mover.homeX;
        mover.railX += clamp(mover.routeTarget - mover.railX, -(mover.routeSpeed || 120) * dt, (mover.routeSpeed || 120) * dt);
        baseX = mover.railX;
      }
      mover.x = baseX + Math.sin(phase) * (mover.range || 0); mover.y = mover.homeY + Math.sin(phase) * (mover.rangeY || 0);
      mover.dx = mover.x - x;
      if (!carried && !fixedSupport && surfaceActive(s, mover) && p.grounded && !p.climbing && Math.abs(p.y + p.h - y) < 2 && p.x + p.w > x && p.x < x + mover.w) {
        ride.dx = mover.x - x; ride.dy = mover.y - y; carried = true;
      }
    });
    return ride;
  }
  function updateSignals(s, dt) {
    Object.keys(s.signalTimers).forEach(function (group) {
      s.signalTimers[group] = Math.max(0, s.signalTimers[group] - dt);
      if (s.signalTimers[group] === 0) { s.signals[group] = false; delete s.signalTimers[group]; s.events.push({ type: 'signal-expired', group: group }); }
    });
    s.blocks.forEach(function (block) { block.bump = Math.max(0, block.bump - dt); });
  }
  function hitBlock(s, block) {
    block.bump = 0.15;
    if (block.kind === 'brick') {
      block.broken = true; s.events.push({ type: 'brick', x: block.x + block.w / 2, y: block.y + block.h / 2 });
    } else if (block.kind === 'question' && !block.used) {
      block.used = true; s.coinsTaken++;
      s.events.push({ type: 'coin', x: block.x + block.w / 2, y: block.y - 16 });
      s.events.push({ type: 'box', x: block.x + block.w / 2, y: block.y });
      var trap = block.revealTrap !== undefined && s.traps[block.revealTrap];
      if (trap && trap.phase === 'idle') { trap.phase = 'warning'; trap.timer = 0; }
    } else s.events.push({ type: 'block-hit', x: block.x + block.w / 2, y: block.y + block.h });
  }
  function updateSteps(s, dt) {
    var p = s.player;
    s.steps.forEach(function (step) {
      if (!s.signals[step.group]) return;
      step.enabled = true;
      var before = step.y;
      step.y = Math.max(step.targetY, step.y - (step.speed || 180) * dt);
      if (p.grounded && Math.abs(p.y + p.h - before) < 2 && p.x + p.w > step.x && p.x < step.x + step.w) p.y += step.y - before;
    });
  }
  function springVisible(s, spring) { return spring.supportTrap === undefined || (s.traps[spring.supportTrap] && s.traps[spring.supportTrap].phase !== 'gone'); }
  function beltSpeed(s, p) {
    var belts = s.level.conveyors || [];
    for (var i = 0; i < belts.length; i++) {
      var b = belts[i];
      if (Math.abs(p.y + p.h - b.y) < 2 && p.x + p.w > b.x + 2 && p.x < b.x + b.w - 2) return b.speed;
    }
    return 0;
  }
  function nearLadder(s, p) {
    var ladders = s.level.ladders || [];
    for (var i = 0; i < ladders.length; i++) {
      var l = ladders[i];
      if (p.x + p.w > l.x + 6 && p.x < l.x + l.w - 6 && p.y + p.h >= l.y - 2 && p.y < l.y + l.h) return i;
    }
    return -1;
  }
  function circleHit(p, x, y, r) {
    var dx = clamp(x, p.x + 2, p.x + p.w - 2) - x;
    var dy = clamp(y, p.y + 2, p.y + p.h - 2) - y;
    return dx * dx + dy * dy < r * r;
  }
  function updateTraps(s, dt) {
    var p = s.player;
    s.traps.forEach(function (t) {
      if (t.requiresKey && !s.hasKey) return;
      if (t.needsSignal && !s.signals[t.needsSignal]) { if (t.type === 'pop' || t.type === 'ceiling') { t.phase = 'idle'; t.timer = 0; } return; }
      if (t.requiresCoin !== undefined && !s.coins[t.requiresCoin].taken) return;
      var inZone = t.trigger !== undefined && p.x + p.w >= t.trigger && (t.triggerEnd === undefined || p.x <= t.triggerEnd);
      var feet = p.y + p.h;
      inZone = inZone && (t.triggerMinY === undefined || feet >= t.triggerMinY) &&
        (t.triggerMaxY === undefined || feet <= t.triggerMaxY);
      var actionTriggered = !t.triggerMode || (t.triggerMode === 'jump' && s.jumpThisStep) || (t.triggerMode === 'land' && s.landedLastStep);
      if (inZone && actionTriggered && t.phase === 'idle' && enemyGateOpen(s, t)) {
        t.phase = 'warning'; t.timer = 0;
        s.events.push({ type: 'trap', trap: t.type, id: t.id });
      }
      if (t.type === 'crumble' || t.type === 'bridge') {
        if (t.phase === 'idle' && p.grounded && Math.abs(p.y + p.h - t.y) < 2 && p.x + p.w > t.x + 1 && p.x < t.x + t.w - 1) {
          t.phase = 'warning'; t.timer = 0;
        }
        if (t.phase === 'warning') {
          t.timer += dt;
          if (t.timer >= t.delay) { t.phase = 'gone'; s.events.push({ type: 'crumble', x: t.x, y: t.y }); }
        }
      } else if (t.type === 'vanish') {
        t.timer = (s.time + (t.offset || 0) + ((t.keyColor ? ownsKey(s, t.keyColor) : s.hasKey) ? (t.keyOffset || 0) : 0)) % t.period;
        t.phase = t.timer >= t.solid ? 'gone' : t.timer >= t.solid - 0.22 ? 'warning' : 'solid';
      } else if (t.type === 'pulse') {
        t.timer = (s.time + (t.offset || 0)) % t.period;
        t.phase = t.timer < t.active ? 'active' : t.timer > t.period - 0.22 ? 'warning' : 'idle';
      } else if (t.type === 'fireball') {
        var previousPhase = t.phase;
        t.timer = (s.time + (t.offset || 0)) % t.period;
        t.phase = t.timer < t.active ? 'active' : t.timer > t.period - 0.28 ? 'warning' : 'idle';
        t.x = t.phase === 'active' ? t.startX + (t.direction || 1) * t.travel * t.timer / t.active : t.startX;
        if (t.phase === 'active' && previousPhase !== 'active') s.events.push({ type: 'fireball', x: t.startX, y: t.startY });
      } else if (t.type === 'bomb') {
        if (t.phase === 'warning') {
          t.timer += dt;
          if (t.timer >= t.delay) {
            t.phase = 'blast'; t.timer = 0;
            s.blocks.forEach(function (block) {
              if (!block.broken && block.kind === 'brick' && circleHit(block, t.x, t.y, t.r)) { block.broken = true; s.events.push({ type: 'brick', x: block.x + block.w / 2, y: block.y + block.h / 2 }); }
            });
            s.enemies.forEach(function (enemy) { if (enemy.alive && circleHit(enemy, t.x, t.y, t.r)) { enemy.alive = false; enemy.defeatTimer = .30; s.events.push({ type: 'enemy-blast', kind: enemy.kind, x: enemy.x + enemy.w / 2, y: enemy.y + enemy.h / 2 }); } });
            s.traps.forEach(function (other) { if (other !== t && other.type === 'bomb' && other.phase === 'idle' && Math.hypot(other.x - t.x, other.y - t.y) < t.r) { other.phase = 'warning'; other.timer = 0; } });
            s.events.push({ type: 'explosion', x: t.x, y: t.y });
          }
        } else if (t.phase === 'blast') { t.timer += dt; if (t.timer >= .20) t.phase = 'spent'; }
      } else if (t.type === 'pop' || t.type === 'ceiling') {
        if (t.phase === 'warning') { t.timer += dt; if (t.timer >= t.delay) t.phase = 'active'; }
      } else if (t.type === 'drop') {
        if (t.phase === 'warning') {
          t.timer += dt;
          if (t.lift) t.y = t.startY - t.lift * Math.min(1, t.timer / Math.min(.18, t.delay));
          if (t.timer >= t.delay) { t.phase = 'falling'; t.vy = t.dropSpeed || 0; }
        }
        if (t.phase === 'falling') {
          var priorBottom = t.y + t.h;
          t.vy += 1900 * dt; t.y += t.vy * dt;
          var landingY = t.landY !== undefined ? t.landY : FLOOR;
          if (t.crushBlocks) s.blocks.filter(function (block) { return !block.broken && t.x + t.w > block.x && t.x < block.x + block.w && priorBottom <= block.y + 2 && t.y + t.h >= block.y; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (block) {
            if (block.y > landingY) return;
            if (block.kind === 'brick') { block.broken = true; s.events.push({ type: 'brick', x: block.x + block.w / 2, y: block.y + block.h / 2 }); }
            else landingY = Math.min(landingY, block.y);
          });
          if (t.crushBlocks && t.y + t.h >= landingY) t.y = landingY - t.h;
          if (overlap(p, { x: t.x + 6, y: t.y + 4, w: t.w - 12, h: t.h - 4 })) die(s, t.style === 'weight' ? '重锤还没落稳，不能接着它' : '被天降落块砸中了');
          if (t.crushFragile) s.traps.forEach(function (bridge) {
            if ((bridge.type === 'bridge' || bridge.type === 'crumble') && bridge.phase !== 'gone' && bridge.y <= landingY && priorBottom <= bridge.y + 2 && t.y + t.h >= bridge.y && t.x + t.w > bridge.x && t.x < bridge.x + bridge.w) {
              bridge.phase = 'gone'; s.events.push({ type: 'crumble', x: bridge.x, y: bridge.y });
            }
          });
          if (t.y + t.h >= landingY) { t.y = landingY - t.h; t.phase = 'landed'; s.events.push({ type: 'impact', x: t.x, y: landingY }); if (t.failHint) s.events.push({ type: 'route-blocked', message: t.failHint }); }
        }
      } else if (t.type === 'swing') {
        t.timer = (s.time + (t.offset || 0)) % t.period;
        var swingAngle = Math.sin(t.timer * Math.PI * 2 / t.period) * t.angle;
        t.x = t.startX + Math.sin(swingAngle) * t.length; t.y = t.startY + Math.cos(swingAngle) * t.length; t.phase = 'active';
      } else if (t.type === 'saw') {
        t.x = t.startX + Math.sin(s.time * Math.PI * 2 / t.period) * t.range;
      } else if (t.type === 'chase' && t.phase !== 'idle') {
        t.timer += dt;
        if (t.timer >= (t.delay || 0)) { t.phase = 'active'; t.x += t.speed * (t.direction || 1) * dt; }
      }
    });
    var e = s.exit;
    var onTriggerFloor = e.triggerFloor === undefined || (p.y + p.h <= e.triggerFloor + 8 && p.y + p.h >= e.triggerFloor - 150);
    if (e.fake && !e.awake && p.x + p.w >= e.trigger && (e.triggerEnd === undefined || p.x <= e.triggerEnd) && onTriggerFloor && (!e.needsKey || hasExitKey(s, e)) && (e.ram || !e.needsSwitch || s.signals[e.needsSwitch]) && (!e.forbiddenSignal || !s.signals[e.forbiddenSignal])) {
      e.awake = true; s.events.push({ type: 'fake', x: e.x, y: e.y !== undefined ? e.y : FLOOR });
    }
    if (e.ram) updateRamExit(s, dt);
    else if (e.awake) { e.x += clamp(e.target - e.x, -660 * dt, 660 * dt); if (e.targetY !== undefined) e.y += clamp(e.targetY - e.y, -300 * dt, 300 * dt); }
    if (e.second && e.awake && !e.secondAwake && Math.abs(e.x - e.target) < .01 && (e.targetY === undefined || Math.abs(e.y - e.targetY) < .01) && p.x + p.w >= e.second.trigger && (e.second.triggerEnd === undefined || p.x <= e.second.triggerEnd) && (e.second.triggerFloor === undefined || (p.y + p.h <= e.second.triggerFloor + 8 && p.y + p.h >= e.second.triggerFloor - 150))) {
      e.secondAwake = true; e.target = e.second.target;
      if (e.second.targetY !== undefined) e.targetY = e.second.targetY;
      s.events.push({ type: 'fake', x: e.x, y: e.y !== undefined ? e.y : FLOOR, stage: 2 });
    }
    if (s.exitPlatform) {
      var previous = s.exitPlatform.x;
      s.exitPlatform.x = e.x + (e.platform.offset || 0);
      if (p.grounded && Math.abs(p.y + p.h - s.exitPlatform.y) < 2 && p.x + p.w > previous && p.x < previous + s.exitPlatform.w) p.x += s.exitPlatform.x - previous;
    }
  }
  function updateRamExit(s, dt) {
    var e = s.exit, ram = e.ram, p = s.player;
    e.ramSweepFromX = e.x;
    e.ramWasCharging = false;
    if (!e.awake || e.ramPhase === 'done') return;
    if (!e.ramPhase) e.ramPhase = 'flee';
    if (e.ramPhase === 'flee' || e.ramPhase === 'retreat') {
      var speed = e.ramPhase === 'flee' ? 660 : ram.returnSpeed;
      e.x += clamp(e.target - e.x, -speed * dt, speed * dt);
      e.y += clamp(e.targetY - e.y, -300 * dt, 300 * dt);
      if (e.x !== e.target || e.y !== e.targetY) return;
      if (e.ramPhase === 'retreat') {
        e.ramPhase = 'done';
      } else if (Math.abs(p.x + p.w / 2 - e.x - 24) <= ram.noticeRange && Math.abs(p.y + p.h - e.y) < 36) {
        e.ramPhase = 'windup';
        e.ramTimer = ram.windup;
        e.ramHome = e.x;
        var direction = p.x + p.w / 2 < e.x + 24 ? -1 : 1;
        e.ramChargeTarget = clamp(e.x + direction * ram.distance, 12, s.level.width - 60);
        e.ramLean = -direction * 16;
        s.events.push({ type: 'door-windup' });
      }
    } else if (e.ramPhase === 'windup') {
      e.ramTimer = Math.max(0, e.ramTimer - dt);
      e.x = e.ramHome + e.ramLean * (1 - e.ramTimer / ram.windup);
      if (e.ramTimer === 0) {
        e.ramPhase = 'charge';
        s.events.push({ type: 'door-charge' });
      }
    } else if (e.ramPhase === 'charge') {
      e.ramWasCharging = true;
      e.x += clamp(e.ramChargeTarget - e.x, -ram.speed * dt, ram.speed * dt);
      if (e.x === e.ramChargeTarget) {
        e.ramPhase = 'retreat';
        e.target = ram.finalTarget;
      }
    }
  }
  function updateCreatures(s, dt) {
    var p = s.player;
    s.enemies.forEach(function (e) {
      if (!e.alive) { e.defeatTimer = Math.max(0, e.defeatTimer - dt); return; }
      e.oldY = e.y;
      if (isWaterCreature(e)) {
        e.cooldown = Math.max(0, e.cooldown - dt);
        var nearby = Math.abs(p.x + p.w / 2 - e.home - e.w / 2) < (e.noticeRange || 190);
        if ((e.phase === 'hidden' || e.phase === 'idle') && e.cooldown === 0 && nearby) {
          e.phase = 'warning'; e.timer = e.warning || 0.34;
          s.events.push({ type: 'enemy-warning', x: e.home + e.w / 2, y: e.homeY - 12, kind: e.kind });
        } else if (e.phase === 'warning') {
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'attack'; e.timer = 0; }
        } else if (e.phase === 'attack') {
          e.timer += dt;
          var duration = e.duration || (e.kind === 'barnacle' ? 0.85 : e.kind === 'worm' ? 1.0 : e.kind === 'worm_ring' ? 1.45 : 1.15);
          var fraction = clamp(e.timer / duration, 0, 1);
          if (e.kind === 'barnacle') {
            e.extension = Math.min(1, fraction * 5, (1 - fraction) * 5) * (e.reach || 70);
            e.h = 24 + e.extension; e.y = e.homeY - e.h;
          } else if (e.kind === 'fish_yellow') {
            e.x = e.home + (e.direction || 1) * (e.travel || 240) * fraction;
            e.y = e.homeY - Math.sin(Math.PI * fraction) * (e.height || 70);
          } else {
            e.y = e.homeY - Math.sin(Math.PI * fraction) * (e.height || (e.kind === 'worm' || e.kind === 'worm_ring' ? 64 : 160));
          }
          if (fraction >= 1) {
            e.x = e.home; e.y = e.homeY; e.extension = 0; e.phase = 'hidden'; e.cooldown = e.rest || 1.2;
            if (e.kind === 'barnacle') { e.h = 24; e.y = e.homeY - e.h; e.phase = 'idle'; }
          }
        }
      } else if (e.kind === 'bee') {
        e.cooldown = Math.max(0, e.cooldown - dt);
        if (e.phase === 'idle') {
          e.x = e.home + Math.sin(s.time * 2.2) * (e.range || 36); e.y = e.homeY + Math.sin(s.time * 3.1) * 8;
          var beeFloor = e.floorY === undefined ? FLOOR : e.floorY;
          if (e.cooldown === 0 && Math.abs(p.x + p.w / 2 - e.x - e.w / 2) < (e.noticeRange || 230) &&
              (e.floorY === undefined || Math.abs(p.y + p.h - beeFloor) < 115)) {
            var reach = e.reach || 260;
            e.phase = 'warning'; e.timer = e.windup || 0.30;
            var projectedX = p.x + p.w / 2 - e.w / 2 + (e.lead || 0) * p.facing;
            e.targetX = clamp(projectedX, e.home - reach, e.home + reach);
            e.targetX = clamp(e.targetX, 0, s.level.width - e.w); e.targetY = beeFloor - e.h - 9;
            e.direction = e.targetX < e.x ? -1 : 1;
            s.events.push({ type: 'enemy-warning', x: e.x + e.w / 2, y: e.y, kind: e.kind });
          }
        } else if (e.phase === 'warning') {
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'dive'; e.timer = 0; e.fromX = e.x; e.fromY = e.y; }
        } else if (e.phase === 'dive') {
          e.timer += dt; var dive = clamp(e.timer / (e.diveTime || 0.44), 0, 1);
          e.x = e.fromX + (e.targetX - e.fromX) * dive; e.y = e.fromY + (e.targetY - e.fromY) * dive;
          if (dive >= 1) { e.phase = 'recover'; e.timer = 0; e.fromX = e.x; e.fromY = e.y; }
        } else if (e.phase === 'recover') {
          e.timer += dt; var recover = clamp(e.timer / 0.85, 0, 1);
          var hoverX = e.home + Math.sin(s.time * 2.2) * (e.range || 36), hoverY = e.homeY + Math.sin(s.time * 3.1) * 8;
          e.x = e.fromX + (hoverX - e.fromX) * recover; e.y = e.fromY + (hoverY - e.fromY) * recover;
          if (recover >= 1) { e.phase = 'idle'; e.cooldown = e.rest || 1.2; }
        }
      } else if (e.kind === 'fly') {
        e.x = e.home + Math.sin(s.time * 1.8) * (e.range || 44);
        e.cooldown = Math.max(0, e.cooldown - dt);
        if (e.phase === 'idle') {
          e.y = e.homeY + Math.sin(s.time * 4) * 4;
          if (e.cooldown === 0 && s.jumpThisStep && Math.abs(p.x - e.x) < 220) {
            e.phase = 'warning'; e.timer = 0.14;
            s.events.push({ type: 'enemy-warning', x: e.x + e.w / 2, y: e.y, kind: e.kind });
          }
        } else if (e.phase === 'warning') {
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'mirror'; e.timer = 0; }
        } else if (e.phase === 'mirror') {
          e.timer += dt; var mirror = clamp(e.timer / 0.95, 0, 1);
          e.y = e.homeY - Math.sin(mirror * Math.PI) * 110;
          if (mirror >= 1) { e.phase = 'idle'; e.cooldown = 0.45; }
        }
      } else if (e.kind === 'ladybug') {
        if (e.phase === 'walk') {
          e.x += (e.speed || 80) * e.direction * dt;
          if (e.x >= e.home + e.range || e.x <= e.home - e.range) {
            e.x = clamp(e.x, e.home - e.range, e.home + e.range); e.phase = 'wings'; e.timer = 0.26;
            e.targetX = e.x >= e.home + e.range ? e.home - e.range : e.home + e.range;
            e.direction = e.targetX < e.x ? -1 : 1;
            s.events.push({ type: 'enemy-warning', x: e.x + e.w / 2, y: e.y, kind: e.kind });
          }
        } else if (e.phase === 'wings') {
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'fly'; e.timer = 0; e.fromX = e.x; }
        } else if (e.phase === 'fly') {
          e.timer += dt; var flight = clamp(e.timer / 0.95, 0, 1);
          e.x = e.fromX + (e.targetX - e.fromX) * flight; e.y = e.homeY - Math.sin(flight * Math.PI) * 90;
          if (flight >= 1) { e.phase = 'walk'; e.y = e.homeY; e.direction = e.x <= e.home ? 1 : -1; }
        }
      } else if (e.kind === 'frog') {
        var boardFrog = e.supportMover !== undefined;
        if (boardFrog && e.phase !== 'jump' && e.ridingMover >= 0) {
          var carrier = s.movers[e.ridingMover];
          if (carrier && surfaceActive(s, carrier)) { e.x += carrier.dx || 0; e.y = carrier.y - e.h; }
          else { e.phase = 'jump'; e.vx = 0; e.vy = 0; e.ridingMover = -1; }
        }
        e.cooldown = Math.max(0, e.cooldown - dt);
        if (e.phase === 'idle' && e.cooldown === 0 && Math.abs(p.x + p.w / 2 - e.x - e.w / 2) < (e.noticeRange || 190) &&
            (e.windup === undefined || Math.abs(p.y + p.h - e.homeY - e.h) < 110)) {
          e.phase = 'crouch'; e.timer = e.windup || 0.26; e.direction = p.x < e.x ? -1 : 1;
          if (!boardFrog && e.x - e.home < -e.range + 45) e.direction = 1;
          if (!boardFrog && e.x - e.home > e.range - 45) e.direction = -1;
          s.events.push({ type: 'enemy-warning', x: e.x + e.w / 2, y: e.y, kind: e.kind });
        } else if (e.phase === 'crouch') {
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'jump'; e.vx = (e.leapSpeed || 180) * e.direction; e.vy = -460; if (boardFrog) e.ridingMover = -1; }
        } else if (e.phase === 'jump') {
          e.vy += PHYSICS.gravity * dt; e.x += e.vx * dt; e.y += e.vy * dt;
          if (boardFrog) {
            var landing = null;
            if (e.vy >= 0) solids(s).forEach(function (surface) {
              if (e.oldY + e.h <= surface.y + 2 && e.y + e.h >= surface.y && e.x + e.w > surface.x && e.x < surface.x + surface.w && (!landing || surface.y < landing.y)) landing = surface;
            });
            if (landing) { e.y = landing.y - e.h; e.vy = 0; e.vx = 0; e.phase = 'idle'; e.cooldown = .95; e.ridingMover = s.movers.indexOf(landing); }
            if (e.y > FLOOR + 220 || (s.level.waters || []).some(function (water) { return e.x + e.w > water.x && e.x < water.x + water.w && e.y + e.h > water.y + 24; })) { e.alive = false; e.defeatTimer = 0; }
          } else {
            e.x = clamp(e.x, e.home - e.range, e.home + e.range);
            if (e.y >= e.homeY) { e.y = e.homeY; e.vy = 0; e.phase = 'idle'; e.cooldown = 0.95; }
          }
        }
      } else {
        if (e.kind === 'snail' && e.phase !== 'shell' && s.jumpThisStep && Math.abs(p.x - e.x) < 190) {
          e.phase = 'shell'; e.timer = e.shellDuration || 0.95; s.events.push({ type: 'enemy-warning', x: e.x + 20, y: e.y, kind: e.kind });
        }
        if (e.phase === 'shell') { e.timer -= dt; if (e.timer <= 0) e.phase = 'walk'; }
        else {
          e.x += (e.speed || 75) * e.direction * dt;
          if (e.x >= e.home + e.range) { e.x = e.home + e.range; e.direction = -1; }
          if (e.x <= e.home - e.range) { e.x = e.home - e.range; e.direction = 1; }
        }
      }
    });
    s.springs.forEach(function (spring) { spring.timer = Math.max(0, spring.timer - dt); });
  }
  function update(s, input, dt) {
    if (s.mode === 'dead') { s.deadTime += dt; return; }
    if (s.mode !== 'play') return;
    s.time += dt;
    var p = s.player, wasGrounded = p.grounded, belt = wasGrounded ? beltSpeed(s, p) : 0;
    if (wasGrounded) p.carry = 0;
    p.ladderCooldown = Math.max(0, p.ladderCooldown - dt);
    var candidate = nearLadder(s, p), ladders = s.level.ladders || [];
    if ((input.up || input.down) && candidate !== -1 && p.ladderCooldown === 0) {
      var possible = ladders[candidate];
      if (input.down || p.y + p.h > possible.y + 1) { p.climbing = true; p.ladder = candidate; p.carry = 0; }
    }
    s.jumpThisStep = s.springJumpLastStep; s.springJumpLastStep = false;
    if (input.jumpPressed) p.buffer = 0.12;
    else p.buffer = Math.max(0, p.buffer - dt);
    if (p.grounded) p.coyote = 0.085;
    else p.coyote = Math.max(0, p.coyote - dt);
    if (p.buffer > 0 && (p.coyote > 0 || p.climbing)) {
      var fromLadder = p.climbing;
      p.vy = -PHYSICS.jump; p.grounded = false; p.coyote = 0; p.buffer = 0;
      p.climbing = false; p.ladderCooldown = fromLadder ? 0.20 : 0; p.carry = fromLadder ? 0 : wasGrounded ? belt : p.carry;
      s.jumpThisStep = true;
      s.events.push({ type: 'jump' });
    }
    if (input.jumpReleased && p.vy < -230) p.vy = -230;
    var direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var target = direction * PHYSICS.speed;
    var amount = (direction ? PHYSICS.acceleration : PHYSICS.friction) * dt;
    p.vx += clamp(target - p.vx, -amount, amount);
    if (direction) p.facing = direction;
    if (p.climbing) {
      if (!ladders[p.ladder] || (direction && !input.up && !input.down)) { p.climbing = false; p.ladderCooldown = 0.12; }
      else { p.x = ladders[p.ladder].x + (ladders[p.ladder].w - p.w) / 2; p.vx = 0; p.vy = ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * 160; p.carry = 0; }
    }
    updateSignals(s, dt);
    updateTraps(s, dt);
    var ride = updateMovers(s, dt);
    updateSteps(s, dt);
    updateCreatures(s, dt);
    s.landedLastStep = false;
    if (s.mode !== 'play') return;
    var platforms = solids(s), oldX = p.x, oldY = p.y;
    var motionX = p.vx + (p.climbing ? 0 : wasGrounded ? belt : p.carry) + (dt > 0 ? ride.dx / dt : 0);
    p.x = clamp(p.x + motionX * dt, 0, s.level.width - p.w);
    for (var i = 0; i < platforms.length; i++) {
      var b = platforms[i];
      if (b.oneWay) continue;
      if (!overlap(p, b)) continue;
      if (motionX > 0 && oldX + p.w <= b.x + 1) p.x = b.x - p.w;
      else if (motionX < 0 && oldX >= b.x + b.w - 1) p.x = b.x + b.w;
      else continue;
      p.vx = 0;
    }
    if (!p.climbing) p.vy = Math.min(1000, p.vy + PHYSICS.gravity * dt);
    p.y += p.vy * dt + ride.dy; p.grounded = false;
    if (p.climbing) {
      var ladder = ladders[p.ladder];
      if (p.y + p.h <= ladder.y) { p.y = ladder.y - p.h; p.climbing = false; p.vy = 0; }
      else if (p.y + p.h >= ladder.y + ladder.h) { p.y = ladder.y + ladder.h - p.h; p.climbing = false; p.vy = 0; }
    }
    for (var j = 0; j < platforms.length; j++) {
      var block = platforms[j];
      if (p.climbing && block.oneWay) continue;
      if (!overlap(p, block)) continue;
      if (p.vy >= 0 && oldY + p.h <= block.y + 2) { p.y = block.y - p.h; p.vy = 0; p.grounded = true; }
      else if (!block.oneWay && p.vy < 0 && oldY >= block.y + block.h - 2) {
        p.y = block.y + block.h; p.vy = 0;
        if (block.kind && !p.climbing) hitBlock(s, block);
      }
    }
    if (p.grounded) p.carry = 0;
    else if (wasGrounded && !p.climbing) p.carry = belt;
    if (!wasGrounded && p.grounded) {
      s.landedLastStep = true; s.events.push({ type: 'land', x: p.x + p.w / 2, y: p.y + p.h });
    }
    s.enemies.forEach(function (e) {
      if (!e.alive || !creatureDangerous(e) || s.mode !== 'play') return;
      var hitbox = e.kind === 'mouse' ? e : { x: e.x + 2, y: e.y + 2, w: e.w - 4, h: e.h - 2 };
      if (!overlap(p, hitbox)) return;
      var canStomp = !isWaterCreature(e) && !(e.kind === 'snail' && e.phase === 'shell') && e.kind !== 'spike' && e.kind !== 'fire' && e.kind !== 'bee' && e.kind !== 'fly' && !(e.kind === 'ladybug' && e.phase !== 'walk');
      if (canStomp && p.vy > 0 && oldY + p.h <= Math.max(e.oldY, e.y) + 10) {
        p.y = e.y - p.h; p.vy = -430; p.grounded = false; p.coyote = 0; s.landedLastStep = false;
        if (e.kind === 'snail') { e.phase = 'shell'; e.timer = e.shellDuration || 1.1; }
        else { e.alive = false; e.defeatTimer = 0.18; }
        s.events.push({ type: 'stomp', kind: e.kind, x: e.x + e.w / 2, y: e.y });
      } else {
        if (isWaterCreature(e)) { die(s, e.kind === 'worm' ? '土包里钻出了地虫' : e.kind === 'worm_ring' ? '环虫伸出的身体也不能踩' : e.kind === 'barnacle' ? '藤壶的嘴比你想的长' : '鱼不是能踩的跳板'); return; }
        die(s, e.kind === 'snail' && e.phase === 'shell' ? '硬壳不是软垫，不能踩' : e.kind === 'frog' ? '被青蛙预判了落点' : e.kind === 'slime' ? '软乎乎也不能横着抱' : e.kind === 'spike' ? '带刺的那只不能踩' : e.kind === 'fire' ? '火史莱姆可不能踩' : e.kind === 'bee' ? '被蜜蜂俯冲逮到了' : e.kind === 'fly' ? '苍蝇跟着起跳，堵住了跳线' : e.kind === 'ladybug' ? '瓢虫展翅后不能踩' : '撞上了巡逻小动物');
      }
    });
    s.springs.forEach(function (spring) {
      if (s.mode !== 'play' || spring.timer > 0 || p.vy < 0 || !springVisible(s, spring)) return;
      var over = p.x + p.w > spring.x + 8 && p.x < spring.x + 40;
      var feet = p.y + p.h, springY = spring.y !== undefined ? spring.y : FLOOR;
      if (over && feet >= springY - 17 && feet <= springY + 2 && (p.grounded || oldY + p.h <= springY - 10)) {
        p.y = springY - 16 - p.h; p.vy = -spring.power; p.grounded = false; p.coyote = 0; p.buffer = 0;
        spring.timer = 0.18; s.springJumpLastStep = true;
        s.events.push({ type: 'spring', x: spring.x + 24, y: springY - 16 });
      }
    });
    s.switches.forEach(function (button) {
      if (s.mode !== 'play') return;
      if (button.mode === 'shell') {
        var shell = s.enemies[button.enemyIndex];
        var shellPress = !!shell && shell.alive && shell.kind === 'snail' && shell.phase === 'shell' && shell.timer > 0 && Math.abs(shell.y + shell.h - button.y) < 2 && shell.x + shell.w > button.x + 5 && shell.x < button.x + 43;
        if (button.pressed !== shellPress) s.events.push({ type: 'switch', x: button.x + 24, y: button.y, group: button.group, mode: 'shell', on: shellPress });
        button.pressed = shellPress; button.contact = shellPress; s.signals[button.group] = shellPress; return;
      }
      if (button.mode === 'weight') {
        var supported = button.supportTrap === undefined || (s.traps[button.supportTrap] && s.traps[button.supportTrap].phase !== 'gone');
        var weighted = !!supported && s.traps.some(function (weight) { return weight.type === 'drop' && weight.phase === 'landed' && Math.abs(weight.y + weight.h - button.y) < 2 && weight.x + weight.w > button.x + 5 && weight.x < button.x + 43; });
        if (button.pressed !== weighted) s.events.push({ type: 'switch', x: button.x + 24, y: button.y, group: button.group, mode: 'weight', on: weighted });
        button.pressed = weighted; button.contact = weighted; s.signals[button.group] = weighted; return;
      }
      var contact = p.grounded && Math.abs(p.y + p.h - button.y) <= 2 && p.x + p.w > button.x + 5 && p.x < button.x + 43;
      var before = button.contact; button.contact = contact;
      if (button.mode === 'lever' && !contact) button.pressed = false;
      if (s.mode !== 'play' || !contact || button.pressed || ((button.sequence || button.mode === 'lever') && before)) return;
      if (button.sequence && s.level.sequence) {
        var sequence = s.level.sequence;
        if (sequence.order[s.sequenceIndex] !== button.sequence) {
          s.sequenceIndex = 0; s.signals[sequence.group] = false;
          s.switches.forEach(function (other) { if (other.sequence) { other.pressed = false; s.signals[other.group] = false; } });
          s.events.push({ type: 'sequence-error', x: button.x + 24, y: button.y }); return;
        }
        s.sequenceIndex++;
        if (s.sequenceIndex === sequence.order.length) s.signals[sequence.group] = true;
      }
      button.pressed = true;
      s.signals[button.group] = button.mode === 'lever' ? !s.signals[button.group] : true;
      if (button.duration && s.signals[button.group]) s.signalTimers[button.group] = button.duration;
      else if (button.mode === 'lever') delete s.signalTimers[button.group];
      s.events.push({ type: 'switch', x: button.x + 24, y: button.y, group: button.group, mode: button.mode, on: s.signals[button.group] });
    });
    s.traps.forEach(function (t) {
      if (s.mode !== 'play') return;
      if (t.needsSignal && !s.signals[t.needsSignal]) return;
      if (t.type === 'spikes' || ((t.type === 'pop' || t.type === 'pulse') && t.phase === 'active')) {
        if (overlap(p, { x: t.x + 6, y: t.y - t.h + 3, w: t.w - 12, h: t.h - 3 })) die(s, t.element === 'fire' ? '喷火口又开工了' : t.type === 'pop' ? '地上突然长出了尖刺' : t.type === 'pulse' ? '尖刺又上班了' : '落在了尖刺上');
      } else if (t.type === 'ceiling' && t.phase === 'active') {
        if (overlap(p, { x: t.x + 5, y: t.y + 2, w: t.w - 10, h: t.h - 2 })) die(s, t.always ? '跳太高，撞上了头顶尖刺' : '金币把你骗进了头顶机关');
      } else if (t.type === 'bomb' && t.phase === 'blast') {
        if (circleHit(p, t.x, t.y, t.r)) die(s, '炸弹没有免伤推力，爆炸要退远');
      } else if (t.type === 'fireball' && t.phase === 'active') {
        if (circleHit(p, t.x, t.y, t.r - 3)) die(s, '喷口的火球不是装饰路灯');
      } else if (t.type === 'saw' || t.type === 'swing' || (t.type === 'chase' && t.phase === 'active')) {
        if (circleHit(p, t.x, t.y, t.r - 4)) die(s, t.type === 'chase' ? '追击锯赶上来了' : t.type === 'swing' ? '摆锤全程危险，不能当落稳台阶踩' : '没有躲过移动锯');
      }
    });
    s.coins.forEach(function (c) {
      if (s.mode === 'play' && !c.taken && overlap(p, { x: c.x - 12, y: c.y - 12, w: 24, h: 24 })) {
        c.taken = true; s.coinsTaken++; s.events.push({ type: 'coin', x: c.x, y: c.y });
      }
    });
    (s.level.waters || []).forEach(function (water) {
      if (overlap(p, { x: water.x, y: water.y + 5, w: water.w, h: 600 })) die(s, water.element === 'lava' ? '岩浆也不是能站的地面' : '水面不是地板，踩木桩过河');
    });
    if (s.key && !s.hasKey && s.key.carrier !== undefined && s.key.carrier >= 0) {
      var carrier = s.enemies[s.key.carrier];
      if (carrier) {
        s.key.x = carrier.x + carrier.w / 2; s.key.y = carrier.alive ? carrier.y - 24 : carrier.y + carrier.h - 24;
        if (!carrier.alive) s.key.carrier = -1;
      }
    }
    if (s.mode === 'play' && s.key && !s.hasKey && overlap(p, { x: s.key.x - 15, y: s.key.y - 17, w: 30, h: 34 })) {
      s.hasKey = true; s.keyring[s.key.color || 'yellow'] = true; s.events.push({ type: 'key', x: s.key.x, y: s.key.y, color: s.key.color });
    }
    s.keys.forEach(function (key) {
      if (s.mode !== 'play' || key.taken || !overlap(p, { x: key.x - 15, y: key.y - 17, w: 30, h: 34 })) return;
      key.taken = true; s.keyring[key.color] = true;
      s.hasKey = hasExitKey(s, s.exit);
      s.events.push({ type: 'key', x: key.x, y: key.y, color: key.color, remaining: s.keys.filter(function (item) { return !item.taken; }).length });
    });
    if (p.y > FLOOR + 230) die(s, '脚下的路不见了');
    var progress = s.key && !s.exit.forward ? (s.hasKey ? 0.5 + clamp((s.key.x - p.x) / (s.key.x - s.exit.x), 0, 1) * 0.5 : clamp(p.x / s.key.x, 0, 1) * 0.5) : clamp(p.x / (s.level.width - 140), 0, 1);
    if (s.keys.length && !s.exit.forward) {
      var farKey = Math.max.apply(null, s.keys.map(function (key) { return key.x; }));
      progress = s.hasKey ? 0.5 + clamp((farKey - p.x) / (farKey - s.exit.x), 0, 1) * 0.5 : clamp(p.x / farKey, 0, 1) * 0.5;
    }
    s.progress = Math.max(s.progress, progress);
    var exit = s.exit;
    var exitY = exit.y !== undefined ? exit.y : FLOOR;
    if (s.mode === 'play' && exit.ramWasCharging) {
      var sweepX = Math.min(exit.x, exit.ramSweepFromX);
      if (overlap(p, { x: sweepX + 5, y: exitY - exit.ram.height, w: Math.abs(exit.x - exit.ramSweepFromX) + 38, h: exit.ram.height })) {
        die(s, '门回头撞过来了');
      }
    }
    var atExit = overlap(p, { x: exit.x + 7, y: exitY - 80, w: 34, h: 80 });
    if (s.mode === 'play' && (!exit.ram || exit.ramPhase === 'done') && (!exit.fake || (exit.awake && (!exit.second || exit.secondAwake) && Math.abs(exit.x - exit.target) < .01 && (exit.targetY === undefined || Math.abs(exit.y - exit.targetY) < .01))) && atExit) {
      if ((exit.needsSwitch && !s.signals[exit.needsSwitch]) || (exit.forbiddenSignal && s.signals[exit.forbiddenSignal])) {
        if (!exit.prompted) { exit.prompted = true; s.events.push({ type: 'switch-locked' }); }
      } else if (exit.needsKey && !hasExitKey(s, exit)) {
        if (!exit.prompted) { exit.prompted = true; s.events.push({ type: 'locked' }); }
      } else { s.mode = 'won'; s.progress = 1; s.events.push({ type: 'win', time: s.time }); }
    }
    if (!atExit) exit.prompted = false;
  }
  root.RageCore = { create: create, update: update, die: die, overlap: overlap, springVisible: springVisible, creatureDangerous: creatureDangerous, hasExitKey: hasExitKey, ownsKey: ownsKey, surfaceActive: surfaceActive, enemyGateOpen: enemyGateOpen, physics: PHYSICS, floorY: FLOOR };
}(typeof window !== 'undefined' ? window : globalThis));
