// 扩展角色技能；同一套绘制函数供本机和联机客机使用。
window.createSpecialAbilities = function (api) {
  const { W, H, WALL, scale = 1, random, clamp, damage, heal, burst, sound, log } = api;
  const combat = window.Combat, arena = { W, H, WALL };
  let fighters = [], fruits = [], poisons = [], explosions = [], frosts = [], iceBolts = [], moms = [], guards = [], electricPeas = [];
  let nextMomId = 1;
  let nextGuardId = 1;
  let electricHitSoundAt = -Infinity;
  let keepers = [], rice = [], spits = [], nextKeeperId = 1;
  const hostile = (a, b) => a !== b && (a.side == null || b.side == null || a.side !== b.side);
  const enemyOf = owner => fighters.filter(f => hostile(owner, f) && f.hp > 0).sort((a,b) => Math.hypot(a.x-owner.x,a.y-owner.y)-Math.hypot(b.x-owner.x,b.y-owner.y))[0] || fighters.find(f => hostile(owner,f));
  const units = () => [...moms, ...keepers, ...guards].filter(m => m.hp > 0);
  const enemies = owner => [...fighters, ...units()].filter(f => f.hp > 0 && hostile(owner, f.owner || f));
  const nearest = (owner, p) => enemies(owner).sort((a, b) => distance(p, a) - distance(p, b))[0];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const immune = (f, now) => f.invincibleUntil > now;
  function reset(next) {
    fighters = next; fruits = []; poisons = []; explosions = []; frosts = []; iceBolts = []; moms = []; nextMomId = 1; guards = []; nextGuardId = 1;
    electricPeas = []; electricHitSoundAt = -Infinity;
    keepers = []; rice = []; spits = []; nextKeeperId = 1;
    for (const f of fighters) {
      f.dribble = null; f.invincibleUntil = 0; f.poisonUntil = 0; f.slowUntil = 0; f.slowFactor = 1; f.frostHits = 0;
      f.weaponForm = 0; f.formStartedAt = 0; f.bladeHits = new Map();
      f.nextRiceAt = f.type.ability?.kind === "fish" ? f.type.ability.riceFirst : Infinity;
    }
  }
  function cast(owner, now) {
    const cfg = owner.type.ability, enemy = enemyOf(owner);
    if (cfg.kind === "guards") {
      api.castEffect?.(owner, cfg.name);
      const startAngle = random(0, Math.PI * 2), gap = owner.type.radius + cfg.guardRadius + 7;
      for (let i = 0; i < cfg.guardCount; i++) {
        const angle = startAngle + i * Math.PI * 2 / cfg.guardCount;
        const type = { name: "卫兵", color: "#aeb5c2", hp: cfg.guardHp, radius: cfg.guardRadius, speed: cfg.slowSpeed, attack: 0 };
        guards.push({ id: nextGuardId++, owner, index: i,
          x: clamp(owner.x + Math.cos(angle) * gap, WALL + cfg.guardRadius, W - WALL - cfg.guardRadius),
          y: clamp(owner.y + Math.sin(angle) * gap, WALL + cfg.guardRadius, H - WALL - cfg.guardRadius),
          vx: 0, vy: 0, angle: 0, phase: "slow", chargeAt: now + cfg.prepareTime, chargeEnd: 0, bounces: 0,
          type, hp: cfg.guardHp, stunnedUntil: 0, slowUntil: 0, slowFactor: 1, poisonUntil: 0,
          invincibleUntil: 0, nextDefense: now + .35, deathHandled: false });
      }
      burst(owner.x, owner.y, "#c5ccd8", 22); sound("spawn");
      log("讲解石派出四名卫兵，集结后将高速冲锋！");
      return;
    }
    if (cfg.kind === "electric") {
      api.castEffect?.(owner, cfg.name);
      const swarm = random(0, 1) < cfg.swarmChance, count = swarm ? cfg.swarmCount : 1;
      const base = combat.aimAngle(owner, enemy, cfg.peaSpeed, now, arena);
      for (let i = 0; i < count; i++) {
        const angle = base + (swarm ? random(-.82, .82) : random(-.07, .07));
        const speed = cfg.peaSpeed * (swarm ? random(.86, 1.12) : 1);
        const homing = random(0, 1) < cfg.homingChance;
        electricPeas.push({ owner, x: owner.x, y: owner.y, angle, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          r: swarm ? 3 : cfg.peaRadius, mode: homing ? "homing" : "blast", damage: swarm ? cfg.swarmDamage : cfg.peaDamage,
          blastDamage: swarm ? cfg.swarmBlastDamage : cfg.blastDamage, blastRadius: (swarm ? cfg.swarmBlastRadius : cfg.blastRadius) * scale,
          end: now + (swarm ? cfg.swarmLife : cfg.peaLife), swarm });
      }
      burst(owner.x, owner.y, "#7cffbd", swarm ? 28 : 11); sound(swarm ? "electricStorm" : "electric");
      log(swarm ? "雷电豌豆触发百颗电能弹幕！" : `雷电豌豆发射了${electricPeas[electricPeas.length - 1].mode === "homing" ? "追踪" : "爆裂"}电豌豆`);
      return;
    }
    if (cfg.kind === "fish") {
      // 每条大肥鱼只牵一位主人；存活时不替换，也不刷新血量。
      if (keepers.some(k => k.owner === owner && k.hp > 0)) return;
      api.castEffect?.(owner, cfg.name);
      const angle = Math.atan2(owner.vy || 0, owner.vx || 1) + Math.PI;
      keepers.push({ id: nextKeeperId++, owner, x: clamp(owner.x + Math.cos(angle) * cfg.followDistance, WALL + cfg.keeperRadius, W - WALL - cfg.keeperRadius),
        y: clamp(owner.y + Math.sin(angle) * cfg.followDistance, WALL + cfg.keeperRadius, H - WALL - cfg.keeperRadius), vx: 0, vy: 0,
        type: { name: "主人", color: "#edbf97", hp: cfg.keeperHp, radius: cfg.keeperRadius, speed: cfg.followSpeed, attack: 0 },
        hp: cfg.keeperHp, stunnedUntil: 0, slowUntil: 0, slowFactor: 1, poisonUntil: 0, invincibleUntil: 0, nextShot: now + .6, nextDefense: now + .35 });
      burst(owner.x, owner.y, owner.type.color, 12); sound("spawn"); log("大肥鱼召唤了主人，牵着一起走！");
      return;
    }
    if (cfg.kind === "family") {
      if (moms.filter(m => m.owner === owner && m.hp > 0).length >= cfg.maxSummons) return;
      api.castEffect?.(owner, cfg.name);
      const angle = random(0, Math.PI * 2), gap = owner.type.radius + cfg.summonRadius + 4;
      const summonHp = cfg.summonHp * random(1 - (cfg.summonHpVariance || 0), 1 + (cfg.summonHpVariance || 0));
      moms.push({ id: nextMomId++, owner, x: clamp(owner.x + Math.cos(angle) * gap, WALL + cfg.summonRadius, W - WALL - cfg.summonRadius),
        y: clamp(owner.y + Math.sin(angle) * gap, WALL + cfg.summonRadius, H - WALL - cfg.summonRadius), vx: 0, vy: 0,
        type: { name: "妈妈", image: cfg.summonImage, color: owner.type.color, hp: summonHp, radius: cfg.summonRadius, speed: cfg.summonSpeed, attack: cfg.summonDamage, areaReduction: cfg.areaReduction },
        hp: summonHp, stunnedUntil: 0, slowUntil: 0, slowFactor: 1, poisonUntil: 0, invincibleUntil: 0, nextMelee: now + .35, nextDefense: now + .35 });
      burst(owner.x, owner.y, owner.type.color, 16); sound("spawn"); log("牛来喊来一位妈妈帮忙！");
      return;
    }
    if (cfg.kind === "frost") {
      api.castEffect?.(owner, cfg.name);
      frosts.push({ x: owner.x, y: owner.y, r: cfg.range * scale, born: now });
      sound("frost"); burst(owner.x, owner.y, "#b6f2ff", 18);
      const hitTargets = enemies(owner).filter(f => !immune(f, now) && distance(owner, f) <= cfg.range * scale + f.type.radius);
      for (const target of hitTargets) {
        damage(target, cfg.pulseDamage, owner);
        target.slowUntil = Math.max(target.slowUntil, now + cfg.slowDuration); target.slowFactor = cfg.slowFactor;
      }
      if (hitTargets.length) {
        owner.frostHits++;
        log(`${owner.type.name}冰霜命中！减速 ${Math.round((1 - cfg.slowFactor) * 100)}%（${owner.frostHits}/${cfg.hitsForBolt}）`);
        if (owner.frostHits >= cfg.hitsForBolt) {
          owner.frostHits = 0;
          const aim = hitTargets.includes(enemy) ? enemy : hitTargets[0];
          const angle = combat.aimAngle(owner, aim, cfg.boltSpeed, now, arena);
          iceBolts.push({ owner, kind: "bolt", x: owner.x, y: owner.y, angle, vx: Math.cos(angle) * cfg.boltSpeed, vy: Math.sin(angle) * cfg.boltSpeed, end: now + cfg.boltLife });
          sound("iceBolt"); log(`${owner.type.name}集齐三次命中，发射冰弹！`);
        }
      } else log(`${owner.type.name}释放了范围冰霜`);
      return;
    }
    if (cfg.kind !== "fruit") return;
    api.castEffect?.(owner, cfg.name);
    const kind = ["pear", "cherry", "grape"][Math.floor(random(0, 3))];
    const angle = combat.aimAngle(owner, enemy, cfg.fruitSpeed, now, arena) + random(-.12, .12);
    fruits.push({ owner, kind, x: owner.x, y: owner.y, vx: Math.cos(angle) * cfg.fruitSpeed,
      vy: Math.sin(angle) * cfg.fruitSpeed, r: 14, born: now, shard: false });
    sound("fruit"); log(`${owner.type.name}放出了${{ pear: "毒梨", cherry: "爆炸樱桃", grape: "分裂葡萄" }[kind]}`);
  }
  function beforeMove(dt, now) {
    for (const f of fighters) {
      const cfg = f.type.ability;
      if (cfg?.kind === "stances" && f.hp > 0) {
        while (now >= f.abilityReadyAt) {
          f.weaponForm = f.weaponForm === 0 ? 1 : 0;
          f.formStartedAt = f.abilityReadyAt;
          f.abilityReadyAt += combat.skillDelay(f, cfg.cooldown);
          f.bladeHits.clear();
          api.castEffect?.(f, f.weaponForm ? "刀阵展开" : "盾形态");
          burst(f.x, f.y, f.weaponForm ? "#ffd29a" : "#9ddaff", 12); sound(f.weaponForm ? "blade" : "guard");
          log(`${f.type.name}切换为${f.weaponForm ? "刀形态，范围内持续造成伤害" : "盾形态，减伤 40% 并反弹 25% 伤害"}`);
        }
      }
      if (cfg?.kind !== "dribble") continue;
      if (f.dribble && (now >= f.dribble.end || f.hp <= 0)) {
        f.dribble = null; f.invincibleUntil = 0;
        const angle = Math.atan2(f.vy, f.vx);
        f.vx = Math.cos(angle) * f.type.speed; f.vy = Math.sin(angle) * f.type.speed;
      }
      if (!f.dribble && f.hp > 0 && now >= f.abilityReadyAt) {
        f.dribble = { phase: "center", end: now + 1 + cfg.duration, angle: random(0, Math.PI * 2),
          nextTurn: now, turnRate: 0, pattern: Math.floor(random(0, 3)), nextHit: now };
        f.invincibleUntil = f.dribble.end; f.stunnedUntil = now; f.slowUntil = 0;
        f.abilityReadyAt = now + combat.skillDelay(f, cfg.cooldown);
        api.castEffect?.(f, cfg.name);
        sound("start"); log(`${f.type.name}冲向中场，开始无敌运球！`);
      }
    }
  }
  function movementFor(f, dt, now) {
    const d = f.dribble, cfg = f.type.ability;
    if (!d || now >= d.end) return null;
    if (d.phase === "center") {
      const dx = W / 2 - f.x, dy = H / 2 - f.y, length = Math.hypot(dx, dy);
      if (length > cfg.centerSpeed * dt) return { x: dx / length * cfg.centerSpeed, y: dy / length * cfg.centerSpeed };
      f.x = W / 2; f.y = H / 2; d.phase = "active"; d.end = now + cfg.duration; f.invincibleUntil = d.end;
      burst(f.x, f.y, "#ffd685", 18);
      return { x: 0, y: 0 };
    }
    if (now >= d.nextTurn) {
      const enemy = enemyOf(f), toward = Math.atan2(enemy.y - f.y, enemy.x - f.x);
      d.angle = toward + random(-1.05, 1.05);
      d.turnRate = d.pattern === 0 ? 0 : (d.pattern === 1 ? 2.4 : -2.4);
      d.nextTurn = now + random(.28, .55);
    }
    d.angle += d.turnRate * dt;
    return { x: Math.cos(d.angle) * cfg.dashSpeed, y: Math.sin(d.angle) * cfg.dashSpeed };
  }
  function movementTarget(f, fallback) {
    if (f.type.ability?.kind !== "fish" || f.hp >= f.type.hp) return fallback;
    return rice.filter(p => p.end > api.now()).sort((a, b) => distance(f, a) - distance(f, b))[0] || fallback;
  }
  function updateRice(now) {
    rice = rice.filter(p => now < p.end);
    const fish = fighters.filter(f => f.hp > 0 && f.type.ability?.kind === "fish");
    for (const f of fish) {
      const cfg = f.type.ability;
      if (now < f.nextRiceAt) continue;
      f.nextRiceAt = now + cfg.riceEvery;
      if (rice.length >= cfg.maxRice) continue;
      for (let attempt = 0; attempt < 20; attempt++) {
        const x = random(WALL + 24 * scale, W - WALL - 24 * scale), y = random(WALL + 24 * scale, H - WALL - 24 * scale);
        if (api.isObstacle?.(x, y, 14 * scale) || rice.some(p => Math.hypot(p.x - x, p.y - y) < 38 * scale) ||
          fighters.some(p => Math.hypot(p.x - x, p.y - y) < p.type.radius + 22 * scale)) continue;
        rice.push({ x, y, end: now + cfg.riceLife }); break;
      }
    }
    for (let i = rice.length - 1; i >= 0; i--) {
      const p = rice[i];
      const eater = fish.find(f => f.hp < f.type.hp && distance(p, f) <= f.type.radius + 12);
      if (!eater) continue;
      const actual = heal(eater, eater.type.ability.riceHeal);
      rice.splice(i, 1); burst(eater.x, eater.y, "#fff6ce", 10); sound("heal");
      log(`大肥鱼吃到白饭，回复 ${Math.ceil(actual)} 点生命`);
    }
  }
  function updateKeepers(dt, now, onContact) {
    for (const k of keepers) {
      if (k.hp <= 0 || k.owner.hp <= 0) continue;
      const cfg = k.owner.type.ability, dx = k.owner.x - k.x, dy = k.owner.y - k.y, dist = Math.hypot(dx, dy);
      const nx = dist > .001 ? dx / dist : 1, ny = dist > .001 ? dy / dist : 0;
      const followDistance = cfg.followDistance * scale, leashLength = cfg.leashLength * scale;
      const step = k.stunnedUntil > now ? 0 : Math.min(Math.max(0, dist - followDistance), cfg.followSpeed * (k.slowUntil > now ? k.slowFactor : 1) * dt);
      k.vx = dt ? nx * step / dt : 0; k.vy = dt ? ny * step / dt : 0;
      k.x += nx * step; k.y += ny * step;
      if (distance(k, k.owner) > leashLength) { k.x = k.owner.x - nx * leashLength; k.y = k.owner.y - ny * leashLength; }
      k.x = clamp(k.x, WALL + k.type.radius, W - WALL - k.type.radius); k.y = clamp(k.y, WALL + k.type.radius, H - WALL - k.type.radius);
      const target = enemyOf(k.owner);
      if (target?.hp > 0 && distance(k, target) <= k.type.radius + target.type.radius + 1) {
        onContact?.(k, target, now);
        if (target.stunnedUntil <= now && now >= k.nextDefense && !target.dribble) {
          damage(k, target.type.attack * (target.attackUntil > now ? target.attackMultiplier : 1), target, true, false);
          k.nextDefense = now + (window.GAME_RULES?.hitCooldownSeconds || .65);
        }
      }
      if (k.hp > 0 && target?.hp > 0 && k.stunnedUntil <= now && now >= k.nextShot) {
        const angle = combat.aimAngle(k, target, cfg.spitSpeed, now, arena);
        spits.push({ owner: k.owner, x: k.x, y: k.y, vx: Math.cos(angle) * cfg.spitSpeed, vy: Math.sin(angle) * cfg.spitSpeed, r: 6, end: now + cfg.spitLife });
        k.nextShot = now + cfg.spitEvery; sound("spit");
      }
    }
    for (let i = spits.length - 1; i >= 0; i--) {
      const p = spits[i], from = { x: p.x, y: p.y };
      combat.steer(p, enemyOf(p.owner), 1.1, dt, now, arena); p.x += p.vx * dt; p.y += p.vy * dt;
      if (now >= p.end || p.x < WALL || p.x > W - WALL || p.y < WALL || p.y > H - WALL) { spits.splice(i, 1); continue; }
      const target = combat.firstHit(from, p, p.r, enemies(p.owner));
      if (!target) continue;
      damage(target, p.owner.type.ability.spitDamage, p.owner); burst(target.x, target.y, "#a9eadc", 6); sound("milkHit"); spits.splice(i, 1);
    }
    for (const k of keepers) if (k.hp <= 0) { burst(k.x, k.y, k.type.color, 10); log("大肥鱼的主人被击败了"); }
    keepers = keepers.filter(k => k.hp > 0 && k.owner.hp > 0);
  }
  function onBounce(f) { if (f.dribble?.phase === "active") f.dribble.angle = Math.atan2(f.vy, f.vx); }
  function ballPosition(f, now) {
    const angle = now * 13, radius = f.type.radius + 17;
    return { x: f.x + Math.cos(angle) * radius, y: f.y + Math.sin(angle) * radius, r: 12 };
  }
  function bladeRing(f, now) {
    const cfg = f.type.ability;
    const duration = Math.max(.001, f.abilityReadyAt - f.formStartedAt);
    const progress = clamp((now - f.formStartedAt) / duration, 0, 1);
    const radius = (cfg.startRadius + (cfg.endRadius - cfg.startRadius) * progress) * scale;
    return { x: f.x, y: f.y, radius, blades: Array.from({ length: cfg.bladeCount }, (_, i) => {
      const angle = (now - f.formStartedAt) * cfg.spinSpeed + i * Math.PI * 2 / cfg.bladeCount;
      return { x: f.x + Math.cos(angle) * radius, y: f.y + Math.sin(angle) * radius, angle };
    }) };
  }
  function updateBlades(now) {
    for (const f of fighters) {
      if (f.hp <= 0 || f.type.ability?.kind !== "stances" || f.weaponForm !== 1) continue;
      const ring = bladeRing(f, now), cfg = f.type.ability;
      for (const target of enemies(f)) {
        if (now < (f.bladeHits.get(target) || 0)) continue;
        if (distance(f, target) > ring.radius + target.type.radius) continue;
        damage(target, cfg.bladeDamage, f); f.bladeHits.set(target, now + cfg.hitEvery);
        burst(target.x, target.y, "#ffd29a", 5); sound("bladeHit");
      }
    }
  }
  function split(p, now) {
    const base = Math.atan2(p.vy, p.vx), speed = p.owner.type.ability.shardSpeed;
    for (const offset of [-.9, 0, .9]) {
      fruits.push({ ...p, kind: "grape", shard: true, r: 8,
        vx: Math.cos(base + offset) * speed, vy: Math.sin(base + offset) * speed });
    }
    burst(p.x, p.y, "#bb8dff", 7); sound("split");
  }
  function poison(p, target, now) {
    if (immune(target, now)) return;
    const existing = poisons.find(v => v.owner === p.owner && v.target === target);
    if (existing) existing.end = now + p.owner.type.ability.poisonDuration;
    else poisons.push({ owner: p.owner, target, end: now + p.owner.type.ability.poisonDuration, nextTick: now + 1 });
  }
  function updateMoms(dt, now, onContact) {
    for (const m of moms) {
      if (m.hp <= 0 || m.owner.hp <= 0) continue;
      const target = nearest(m.owner, m);
      if (!target) continue;
      const dx = target.x - m.x, dy = target.y - m.y, dist = distance(m, target), contact = m.type.radius + target.type.radius;
      const nx = dist > .001 ? dx / dist : 1, ny = dist > .001 ? dy / dist : 0;
      const step = m.stunnedUntil > now ? 0 : Math.min(Math.max(0, dist - contact + 1), m.type.speed * (m.slowUntil > now ? m.slowFactor : 1) * dt);
      m.vx = dt ? nx * step / dt : 0; m.vy = dt ? ny * step / dt : 0;
      m.x = clamp(m.x + nx * step, WALL + m.type.radius, W - WALL - m.type.radius);
      m.y = clamp(m.y + ny * step, WALL + m.type.radius, H - WALL - m.type.radius);
      if (distance(m, target) > contact + 1) continue;
      if (!target.owner) onContact?.(m, target, now);
      if (m.stunnedUntil <= now && now >= m.nextMelee) {
        damage(target, m.type.attack, m); m.nextMelee = now + m.owner.type.ability.hitEvery;
        sound("hit"); burst(target.x, target.y, m.owner.type.color, 4);
      }
      // 对方妈妈由自己的更新攻击；角色的近战反击独立计算，防止每帧扣血。
      if (!target.owner && target.hp > 0 && target.stunnedUntil <= now && now >= m.nextDefense && !target.dribble) {
        damage(m, target.type.attack * (target.attackUntil > now ? target.attackMultiplier : 1), target, true, false);
        m.nextDefense = now + (window.GAME_RULES?.hitCooldownSeconds || .65);
      }
    }
    for (const m of moms) if (m.hp <= 0) { burst(m.x, m.y, m.type.color, 12); sound("split"); log("妈妈被击败了"); }
    moms = moms.filter(m => m.hp > 0 && m.owner.hp > 0);
  }
  function updateGuards(dt, now, onContact) {
    for (const g of guards) {
      if (g.hp <= 0 || g.owner.hp <= 0) continue;
      const target = enemyOf(g.owner), cfg = g.owner.type.ability;
      if (!target || target.hp <= 0) continue;
      const contact = g.type.radius + target.type.radius;
      if (g.phase === "slow" && now >= g.chargeAt) {
        g.phase = "charge"; g.chargeEnd = now + cfg.chargeDuration;
        const base = combat.aimAngle(g, target, cfg.chargeSpeed, now, arena);
        g.angle = base + (g.index - (cfg.guardCount - 1) / 2) * cfg.chargeSpread;
        g.vx = Math.cos(g.angle) * cfg.chargeSpeed; g.vy = Math.sin(g.angle) * cfg.chargeSpeed;
        if (g.index === 0) { burst(g.x, g.y, "#e5edf8", 18); sound("charge"); log("讲解石卫兵发起高速冲锋！"); }
      }

      const from = { x: g.x, y: g.y };
      if (g.phase === "slow") {
        const dx = target.x - g.x, dy = target.y - g.y, dist = Math.hypot(dx, dy);
        const nx = dist > .001 ? dx / dist : 1, ny = dist > .001 ? dy / dist : 0;
        const factor = g.slowUntil > now ? g.slowFactor : 1;
        const step = g.stunnedUntil > now ? 0 : Math.min(Math.max(0, dist - contact - 10), cfg.slowSpeed * factor * dt);
        g.vx = dt ? nx * step / dt : 0; g.vy = dt ? ny * step / dt : 0;
        g.x = clamp(g.x + nx * step, WALL + g.type.radius, W - WALL - g.type.radius);
        g.y = clamp(g.y + ny * step, WALL + g.type.radius, H - WALL - g.type.radius);
        if (distance(g, target) <= contact + 1) {
          onContact?.(g, target, now);
          if (target.stunnedUntil <= now && now >= g.nextDefense && !target.dribble) {
            damage(g, target.type.attack * (target.attackUntil > now ? target.attackMultiplier : 1), target, true, false);
            g.nextDefense = now + (window.GAME_RULES?.hitCooldownSeconds || .65);
          }
        }
        continue;
      }

      if (now >= g.chargeEnd) { g.hp = 0; g.expired = true; continue; }
      if (g.stunnedUntil <= now) {
        const factor = g.slowUntil > now ? g.slowFactor : 1, speed = cfg.chargeSpeed * factor;
        g.x += Math.cos(g.angle) * speed * dt; g.y += Math.sin(g.angle) * speed * dt;
        const hitX = g.x < WALL + g.type.radius || g.x > W - WALL - g.type.radius;
        const hitY = g.y < WALL + g.type.radius || g.y > H - WALL - g.type.radius;
        if (hitX || hitY) {
          if (g.bounces >= cfg.maxWallBounces) { g.hp = 0; g.expired = true; continue; }
          g.bounces++;
          if (hitX) g.angle = Math.PI - g.angle;
          if (hitY) g.angle = -g.angle;
          g.x = clamp(g.x, WALL + g.type.radius, W - WALL - g.type.radius);
          g.y = clamp(g.y, WALL + g.type.radius, H - WALL - g.type.radius);
          g.vx = Math.cos(g.angle) * speed; g.vy = Math.sin(g.angle) * speed;
        }
      }
      const hit = combat.firstHit(from, g, g.type.radius, enemies(g.owner));
      if (hit) {
        onContact?.(g, hit, now);
        damage(hit, cfg.chargeDamage, g);
        burst(hit.x, hit.y, "#e5edf8", 17); sound("hit");
        log(`卫兵冲锋命中${hit.type.name}，造成 ${cfg.chargeDamage} 点伤害`);
        g.hp = 0; g.deathHandled = true;
      }
    }
    for (const g of guards) if (g.hp <= 0 && !g.deathHandled && !g.expired) {
      burst(g.x, g.y, "#b6bdca", 8); sound("split"); log("一名卫兵被击败"); g.deathHandled = true;
    }
    guards = guards.filter(g => g.hp > 0 && g.owner.hp > 0);
  }
  function electricImpactSound(now) {
    if (now - electricHitSoundAt < .09) return;
    electricHitSoundAt = now; sound("electricHit");
  }
  function detonateElectric(p, directTarget, now) {
    const x = directTarget ? directTarget.x : clamp(p.x, WALL + p.r, W - WALL - p.r);
    const y = directTarget ? directTarget.y : clamp(p.y, WALL + p.r, H - WALL - p.r);
    if (directTarget) damage(directTarget, p.damage, p.owner);
    if (p.mode === "blast") {
      for (const target of enemies(p.owner)) {
        if (target === directTarget || distance({ x, y }, target) > p.blastRadius + target.type.radius) continue;
        damage(target, p.blastDamage, p.owner);
      }
      explosions.push({ x, y, r: p.blastRadius, born: now, color: "#78ffc4" });
    }
    burst(x, y, p.swarm ? "#84ffbd" : "#c4ffe1", p.swarm ? 2 : 9);
    electricImpactSound(now);
  }
  function updateElectricPeas(dt, now) {
    for (let i = electricPeas.length - 1; i >= 0; i--) {
      const p = electricPeas[i], from = { x: p.x, y: p.y }, target = enemyOf(p.owner);
      if (p.mode === "homing") combat.steer(p, target, p.swarm ? 1.1 : p.owner.type.ability.turnRate, dt, now, arena);
      p.x += p.vx * dt; p.y += p.vy * dt;
      const hit = combat.firstHit(from, p, p.r, enemies(p.owner));
      if (hit) {
        detonateElectric(p, hit, now); electricPeas.splice(i, 1); continue;
      }
      const wallHit = p.x <= WALL + p.r || p.x >= W - WALL - p.r || p.y <= WALL + p.r || p.y >= H - WALL - p.r;
      if (wallHit) {
        if (p.mode === "blast") detonateElectric(p, null, now);
        electricPeas.splice(i, 1); continue;
      }
      if (now >= p.end) electricPeas.splice(i, 1);
    }
  }
  function update(dt, now, onContact) {
    frosts = frosts.filter(p => now - p.born < 1.1);
    for (let i = iceBolts.length - 1; i >= 0; i--) {
      const p = iceBolts[i], cfg = p.owner.type.ability;
      const from = { x: p.x, y: p.y };
      combat.steer(p, enemyOf(p.owner), p.kind === "bolt" ? .65 : .2, dt, now, arena);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (now >= p.end) { iceBolts.splice(i, 1); continue; }
      const wallX = p.x <= WALL + 10 || p.x >= W - WALL - 10, wallY = p.y <= WALL + 10 || p.y >= H - WALL - 10;
      if (wallX || wallY) {
        iceBolts.splice(i, 1);
        if (p.kind === "bolt") {
          const base = Math.atan2(wallY ? -p.vy : p.vy, wallX ? -p.vx : p.vx);
          const x = clamp(p.x, WALL + 11, W - WALL - 11), y = clamp(p.y, WALL + 11, H - WALL - 11);
          for (const offset of [-.55, 0, .55]) {
            const angle = base + offset;
            iceBolts.push({ owner: p.owner, kind: "shard", x, y, angle, vx: Math.cos(angle) * cfg.shardSpeed, vy: Math.sin(angle) * cfg.shardSpeed, end: now + cfg.shardLife });
          }
          burst(x, y, "#b6f2ff", 12); sound("split"); log("冰弹撞墙，分裂成三个眩晕冰块！");
        }
        continue;
      }
      const target = combat.firstHit(from, p, p.kind === "shard" ? 8 : 12, enemies(p.owner));
      if (target) {
        damage(target, p.kind === "shard" ? cfg.shardDamage : cfg.boltDamage, p.owner);
        if (p.kind === "shard" && !immune(target, now)) target.stunnedUntil = Math.max(target.stunnedUntil, now + cfg.shardStun);
        burst(target.x, target.y, "#c8f8ff", 14); sound("iceHit"); iceBolts.splice(i, 1);
      }
    }
    for (let i = fruits.length - 1; i >= 0; i--) {
      const p = fruits[i], cfg = p.owner.type.ability;
      const from = { x: p.x, y: p.y };
      const chase = nearest(p.owner, p) || enemyOf(p.owner);
      if (p.kind !== "brick" && now - p.born >= cfg.morphAfter) {
        p.kind = "brick"; p.r = p.shard ? 10 : 14; p.end = now + cfg.brickLife;
        burst(p.x, p.y, "#e8a17d", 6); sound("build");
      }
      if (p.kind === "brick") {
        if (now >= p.end) { fruits.splice(i, 1); continue; }
        const angle = Math.atan2(chase.y - p.y, chase.x - p.x);
        p.vx = Math.cos(angle) * cfg.brickSpeed; p.vy = Math.sin(angle) * cfg.brickSpeed;
      } else combat.steer(p, chase, .85, dt, now, arena);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < WALL + p.r || p.x > W - WALL - p.r) p.vx *= -1;
      if (p.y < WALL + p.r || p.y > H - WALL - p.r) p.vy *= -1;
      p.x = clamp(p.x, WALL + p.r, W - WALL - p.r); p.y = clamp(p.y, WALL + p.r, H - WALL - p.r);
      const target = combat.firstHit(from, p, p.r, enemies(p.owner));
      const hit = Boolean(target);
      if (p.kind === "cherry" && (hit || enemies(p.owner).some(f => distance(p, f) <= 65 * scale + f.type.radius))) {
        if (hit) { p.x = target.x; p.y = target.y; }
        explosions.push({ x: p.x, y: p.y, r: cfg.blastRadius * scale, born: now });
        for (const f of enemies(p.owner)) if (distance(p, f) <= cfg.blastRadius * scale + f.type.radius) damage(f, cfg.cherryDamage, p.owner);
        sound("trainHit"); fruits.splice(i, 1); continue;
      }
      if (p.kind === "grape" && !p.shard && (hit || now - p.born >= cfg.splitAfter)) {
        if (hit) damage(target, cfg.grapeDamage, p.owner);
        fruits.splice(i, 1); split(p, now); continue;
      }
      if (hit) {
        if (p.kind === "pear") { damage(target, cfg.pearDamage, p.owner); poison(p, target, now); }
        else damage(target, p.kind === "brick" ? cfg.brickDamage * (p.shard ? .5 : 1) : cfg.shardDamage, p.owner);
        burst(target.x, target.y, p.owner.type.color, 8); sound("hit"); fruits.splice(i, 1);
      }
    }
    for (const f of [...fighters, ...units()]) f.poisonUntil = 0;
    for (let i = poisons.length - 1; i >= 0; i--) {
      const p = poisons[i];
      while (p.nextTick <= now && p.nextTick <= p.end && p.target.hp > 0) {
        damage(p.target, p.owner.type.ability.poisonDamage, p.owner); p.nextTick += 1;
        burst(p.target.x, p.target.y, "#b4e76a", 4);
      }
      if (now >= p.end || p.target.hp <= 0) poisons.splice(i, 1);
      else p.target.poisonUntil = Math.max(p.target.poisonUntil, p.end);
    }
    for (const f of fighters) if (f.dribble?.phase === "active" && now < f.dribble.end) {
      const ball = ballPosition(f, now), cfg = f.type.ability;
      const hitTargets = enemies(f).filter(target => distance(f, target) <= f.type.radius + target.type.radius + 2 || distance(ball, target) <= ball.r + target.type.radius);
      if (now >= f.dribble.nextHit && hitTargets.length) {
        for (const target of hitTargets) {
        const actual = damage(target, cfg.bumpDamage, f); f.dribble.nextHit = now + cfg.hitEvery;
        if (actual > 0) log(`${f.type.name}运球撞中${target.type.name}，造成 ${Math.ceil(actual)} 点伤害`);
        burst(target.x, target.y, "#ffbd72", 9); sound("bounce");
        }
      }
    }
    updateBlades(now);
    updateMoms(dt, now, onContact);
    updateKeepers(dt, now, onContact);
    updateGuards(dt, now, onContact);
    updateElectricPeas(dt, now);
    updateRice(now);
    explosions = explosions.filter(p => now - p.born < .45);
  }
  function snapshot(now) {
    return {
      fruits: fruits.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, kind: p.kind, r: p.r })),
      bladeRings: fighters.filter(f => f.hp > 0 && f.type.ability?.kind === "stances" && f.weaponForm === 1).map(f => bladeRing(f, now)),
      rice: rice.map(p => ({ x: p.x, y: p.y })),
      spits: spits.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, r: p.r })),
      keepers: keepers.filter(k => k.hp > 0).map(k => ({ id: k.id, x: k.x, y: k.y, ox: k.owner.x, oy: k.owner.y, ownerSide: k.owner.side,
        r: k.type.radius, hp: k.hp, maxHp: k.type.hp, stunned: k.stunnedUntil > now, slowed: k.slowUntil > now, poisoned: k.poisonUntil > now })),
      guards: guards.filter(g => g.hp > 0).map(g => ({ id: g.id, ownerSide: g.owner.side, x: g.x, y: g.y, r: g.type.radius,
        hp: g.hp, maxHp: g.type.hp, charging: g.phase === "charge", angle: g.angle })),
      electricPeas: electricPeas.map(p => ({ x: p.x, y: p.y, r: p.r, angle: p.angle, mode: p.mode, swarm: p.swarm })),
      moms: moms.filter(m => m.hp > 0).map(m => ({ id: m.id, ownerSide: m.owner.side, x: m.x, y: m.y, r: m.type.radius, hp: m.hp, maxHp: m.type.hp,
        image: m.type.image, color: m.type.color, stunned: m.stunnedUntil > now, slowed: m.slowUntil > now, poisoned: m.poisonUntil > now })),
      frosts: frosts.map(p => ({ x: p.x, y: p.y, r: p.r, progress: (now - p.born) / 1.1 })),
      iceBolts: iceBolts.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, angle: p.angle, kind: p.kind })),
      explosions: explosions.map(p => ({ x: p.x, y: p.y, r: p.r, color: p.color, progress: (now - p.born) / .45 })),
      basketballs: fighters.filter(f => f.dribble && now < f.dribble.end).map(f => ballPosition(f, now))
    };
  }
  return { reset, cast, beforeMove, movementFor, movementTarget, onBounce, update, snapshot, enemies, units };
};

window.drawSpecialEffects = function (ctx, visuals, drawPortrait) {
  const dot = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  ctx.save();
  for (const p of visuals.rice || []) {
    dot(p.x, p.y - 2, 12, "#fff7e2");
    ctx.fillStyle = "#c7e5f0"; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#f5fbff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - 14, p.y); ctx.lineTo(p.x + 14, p.y); ctx.stroke();
    for (const [dx, dy] of [[-6, -4], [0, -7], [5, -3]]) { ctx.fillStyle = "#fff"; ctx.fillRect(p.x + dx, p.y + dy, 3, 2); }
  }
  for (const k of visuals.keepers || []) {
    ctx.strokeStyle = "#d9ba86"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(k.ox, k.oy); ctx.quadraticCurveTo((k.ox + k.x) / 2, (k.oy + k.y) / 2 + 12, k.x, k.y); ctx.stroke();
    dot(k.x, k.y, k.r + 3, k.ownerSide === 1 ? "#78aaff" : "#ffa77b"); dot(k.x, k.y, k.r, "#eabf96");
    ctx.fillStyle = "#503e35"; ctx.beginPath(); ctx.arc(k.x, k.y - 4, k.r - 2, Math.PI, Math.PI * 2); ctx.fill();
    dot(k.x - 6, k.y - 1, 2, "#253643"); dot(k.x + 6, k.y - 1, 2, "#253643"); dot(k.x + 4, k.y + 7, 3, "#8e6755");
    ctx.fillStyle = "#101b2c"; ctx.fillRect(k.x - 20, k.y - k.r - 11, 40, 5); ctx.fillStyle = "#a9e5a0";
    ctx.fillRect(k.x - 20, k.y - k.r - 11, 40 * Math.max(0, Math.min(1, k.hp / k.maxHp)), 5);
    ctx.fillStyle = "#fff3dd"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(k.stunned ? "主人 · 眩晕" : k.slowed ? "主人 · 减速" : k.poisoned ? "主人 · 中毒" : "主人", k.x, k.y + k.r + 14);
  }
  for (const g of visuals.guards || []) {
    if (g.charging) {
      ctx.strokeStyle = "#dce7f588"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(g.x - Math.cos(g.angle) * g.r * 2.5, g.y - Math.sin(g.angle) * g.r * 2.5); ctx.lineTo(g.x, g.y); ctx.stroke();
    }
    dot(g.x, g.y, g.r + 4, g.ownerSide === 1 ? "#78aaff99" : "#ffa77b99");
    dot(g.x, g.y, g.r, "#89919f");
    ctx.fillStyle = "#c7cbd2"; ctx.beginPath(); ctx.moveTo(g.x - g.r * .8, g.y - 2); ctx.lineTo(g.x - g.r * .55, g.y - g.r * .65);
    ctx.lineTo(g.x + g.r * .55, g.y - g.r * .65); ctx.lineTo(g.x + g.r * .8, g.y - 2); ctx.closePath(); ctx.fill();
    dot(g.x - 4, g.y + 1, 2, "#222733"); dot(g.x + 4, g.y + 1, 2, "#222733");
    ctx.fillStyle = "#101827"; ctx.fillRect(g.x - 19, g.y - g.r - 12, 38, 5);
    ctx.fillStyle = "#a8e89a"; ctx.fillRect(g.x - 19, g.y - g.r - 12, 38 * Math.max(0, Math.min(1, g.hp / g.maxHp)), 5);
    ctx.fillStyle = "#f0f3fa"; ctx.font = "10px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(g.charging ? "冲锋卫兵" : "集结卫兵", g.x, g.y + g.r + 13);
  }
  for (const p of visuals.electricPeas || []) {
    const length = p.swarm ? 7 : 13;
    ctx.globalAlpha = p.swarm ? .78 : 1;
    ctx.strokeStyle = p.mode === "homing" ? "#c9ff81" : "#5dffba"; ctx.lineWidth = p.swarm ? 2 : 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x - Math.cos(p.angle) * length, p.y - Math.sin(p.angle) * length); ctx.lineTo(p.x, p.y); ctx.stroke();
    dot(p.x, p.y, p.r + (p.swarm ? 0 : 2), p.mode === "homing" ? "#d8ff88" : "#73ffd0");
    if (!p.swarm) dot(p.x - 1, p.y - 1, 2, "#f3fff8");
    if (!p.swarm) {
      ctx.strokeStyle = "#ccffe8"; ctx.lineWidth = 1.3;
      const s = Math.sin(p.x * .25 + p.y * .3) * 3;
      ctx.beginPath(); ctx.moveTo(p.x-9,p.y-5); ctx.lineTo(p.x-4,p.y+s); ctx.lineTo(p.x+2,p.y-6); ctx.lineTo(p.x+8,p.y+2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const p of visuals.spits || []) { window.drawProjectileTrail(ctx, p, "#bdf4df", p.r); dot(p.x, p.y, p.r + 3, "#a1e9d755"); dot(p.x, p.y, p.r, "#bdf4df"); dot(p.x - 2, p.y - 2, 2, "#fff"); }
  for (const ring of visuals.bladeRings || []) {
    dot(ring.x, ring.y, ring.radius, "#f4c8860b");
    ctx.strokeStyle = "#f4c88644"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); ctx.stroke();
    for (const b of ring.blades) {
      ctx.strokeStyle = "#ffd99066"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(ring.x,ring.y,ring.radius,b.angle-.4,b.angle); ctx.stroke();
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle + Math.PI / 2);
      ctx.fillStyle = "#e9eef1"; ctx.strokeStyle = "#ffc887"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(3, -7); ctx.lineTo(-8, -5); ctx.lineTo(-8, 5); ctx.lineTo(3, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#98744b"; ctx.fillRect(-17, -3, 10, 6); ctx.fillStyle = "#ffe0a6"; ctx.fillRect(-9, -8, 3, 16);
      ctx.restore();
    }
  }
  for (const m of visuals.moms || []) {
    dot(m.x, m.y, m.r + 3, m.ownerSide === 1 ? "#78aaff" : "#ffa77b");
    dot(m.x, m.y, m.r, "#ffe3a6");
    if (!drawPortrait?.(m.image, m.x, m.y, m.r - 1)) {
      ctx.fillStyle = "#694228"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.fillText("妈", m.x, m.y + 5);
    }
    ctx.fillStyle = "#111a2b"; ctx.fillRect(m.x - 20, m.y - m.r - 11, 40, 5);
    ctx.fillStyle = "#a8e89a"; ctx.fillRect(m.x - 20, m.y - m.r - 11, 40 * Math.max(0, Math.min(1, m.hp / m.maxHp)), 5);
    ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff4df";
    ctx.fillText(m.stunned ? "妈妈 · 眩晕" : m.slowed ? "妈妈 · 减速" : m.poisoned ? "妈妈 · 中毒" : "妈妈", m.x, m.y + m.r + 14);
  }
  for (const p of visuals.frosts || []) {
    ctx.globalAlpha = Math.max(0, 1 - p.progress);
    dot(p.x, p.y, p.r, "#79dcff18");
    ctx.strokeStyle = "#a7edff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.min(1, .12 + p.progress * 3), 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = p.x + Math.cos(a) * p.r * .68, y = p.y + Math.sin(a) * p.r * .68;
      ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const p of visuals.iceBolts || []) {
    window.drawProjectileTrail(ctx, p, "#9ceaff", p.kind === "bolt" ? 14 : 8);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = "#9ceaff"; ctx.shadowColor = "#67d6ff"; ctx.shadowBlur = 16;
    if (p.kind === "shard") {
      ctx.fillRect(-7, -7, 14, 14); ctx.strokeStyle = "#edfcff"; ctx.lineWidth = 2; ctx.strokeRect(-7, -7, 14, 14);
    } else {
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-7, -10); ctx.lineTo(-13, 0); ctx.lineTo(-7, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#edfcff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(16, 0); ctx.stroke();
    }
    ctx.restore();
  }
  for (const p of visuals.fruits || []) {
    window.drawProjectileTrail(ctx, p, { pear: "#daef6e", cherry: "#ff8497", grape: "#c39bff", brick: "#e6a57a" }[p.kind], p.r);
    const { x, y, r } = p;
    if (p.kind === "pear") {
      dot(x, y + r * .25, r, "#d1e854"); dot(x, y - r * .45, r * .6, "#e1f184");
      ctx.fillStyle = "#598b43"; ctx.fillRect(x, y - r * 1.2, r * .65, 4);
    } else if (p.kind === "cherry") {
      dot(x - r * .4, y, r * .65, "#ff526d"); dot(x + r * .5, y + 2, r * .65, "#df375a");
      ctx.strokeStyle = "#a6df79"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * .4, y - 4); ctx.lineTo(x, y - r); ctx.lineTo(x + r * .5, y - 4); ctx.stroke();
    } else if (p.kind === "grape") {
      for (const [dx, dy] of [[-.4, -.3], [.4, -.3], [0, .45]]) dot(x + dx * r, y + dy * r, r * .55, "#b388f5");
    } else {
      ctx.fillStyle = "#cb7959"; ctx.fillRect(x - r, y - r * .65, 2 * r, r * 1.3);
      ctx.strokeStyle = "#ffd0a3"; ctx.lineWidth = 2; ctx.strokeRect(x - r, y - r * .65, 2 * r, r * 1.3);
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y); ctx.lineTo(x, y + r * .65); ctx.stroke();
    }
  }
  for (const p of visuals.explosions || []) {
    ctx.globalAlpha = Math.max(0, 1 - p.progress);
    dot(p.x, p.y, p.r * (.65 + .35 * p.progress), p.color ? p.color + "33" : "#ff986744");
    ctx.strokeStyle = p.color || "#ffc179"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.65 + .35 * p.progress), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of visuals.basketballs || []) {
    dot(p.x, p.y, p.r + 4, "#ffd38466"); dot(p.x, p.y, p.r, "#f09a47");
    ctx.strokeStyle = "#593822"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.moveTo(p.x - p.r, p.y); ctx.lineTo(p.x + p.r, p.y); ctx.moveTo(p.x, p.y - p.r); ctx.lineTo(p.x, p.y + p.r); ctx.stroke();
  }
  ctx.restore();
};
