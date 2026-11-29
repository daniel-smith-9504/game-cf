// 角色技能的运行逻辑。数值统一从 balls.js 的 ability 字段读取。
window.createAbilitySystem = function (api) {
  const { W, H, WALL, scale = 1, random, clamp, log, burst, damage, heal, sound } = api;
  const special = window.createSpecialAbilities({ ...api, isObstacle: (x, y, r) => blocks.some(b =>
    Math.hypot(x - clamp(x, b.x, b.x + b.w), y - clamp(y, b.y, b.y + b.h)) < r) });
  let fighters = [], riders = [], foods = [], milks = [], blocks = [], voices = [], tracks = [], trains = [], drains = [];
  const opponent = owner => fighters.filter(f => f !== owner && f.hp > 0 && (f.side == null || owner.side == null || f.side !== owner.side)).sort((a,b) => Math.hypot(a.x-owner.x,a.y-owner.y)-Math.hypot(b.x-owner.x,b.y-owner.y))[0] || fighters.find(f => f !== owner && (f.side == null || owner.side == null || f.side !== owner.side));
  const combat = window.Combat, arena = { W, H, WALL };
  const cooldownFor = f => combat.skillDelay(f, f.type.ability.cooldown);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const direction = angle => ({ x: Math.cos(angle), y: Math.sin(angle) });
  const bounce = (p, r) => {
    let hit = false;
    if (p.x < WALL + r) { p.x = WALL + r; p.vx = Math.abs(p.vx); hit = true; }
    if (p.x > W - WALL - r) { p.x = W - WALL - r; p.vx = -Math.abs(p.vx); hit = true; }
    if (p.y < WALL + r) { p.y = WALL + r; p.vy = Math.abs(p.vy); hit = true; }
    if (p.y > H - WALL - r) { p.y = H - WALL - r; p.vy = -Math.abs(p.vy); hit = true; }
    return hit;
  };
  const circle = (ctx, x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
  const line = (ctx, points) => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };

  function reset(newFighters) {
    fighters = newFighters;
    special.reset(fighters);
    riders = []; foods = []; milks = []; blocks = []; voices = []; tracks = []; trains = []; drains = [];
    for (const f of fighters) {
      f.abilityReadyAt = combat.skillDelay(f, f.type.ability?.firstCast ?? 3);
      f.stunnedUntil = 0;
      f.track = null;
      f.trainHitTimes = new WeakMap();
    }
  }
  function buildBlock(owner, now, x, y) {
    const cfg = owner.type.ability;
    if (cfg?.kind !== "blocks" || now < owner.abilityReadyAt) return;
    if (blocks.filter(b => b.owner === owner).length >= (cfg.maxBlocks || 4)) return;
    // Leave a full ball-width lane between each block and the wall. This keeps
    // the block collision resolver from trapping a ball against the arena edge.
    const clearance = Math.max(30, ...fighters.map(f => f.type.radius)) + 5 * scale;
    const maxW = Math.max(12 * scale, Math.min(75 * scale, W - 2 * WALL - 2 * clearance));
    const maxH = Math.max(12 * scale, Math.min(70 * scale, H - 2 * WALL - 2 * clearance));
    const w = random(Math.min(34 * scale, maxW), maxW), h = random(Math.min(32 * scale, maxH), maxH);
    const minX = WALL + clearance, maxX = Math.max(minX, W - WALL - clearance - w);
    const minY = WALL + clearance, maxY = Math.max(minY, H - WALL - clearance - h);
    blocks.push({ owner, x: clamp(x - w / 2, minX, maxX), y: clamp(y - h / 2, minY, maxY), w, h, hitsLeft: 2,
      style: Math.floor(random(0, 3)) });
    owner.abilityReadyAt = now + cooldownFor(owner);
    api.castEffect?.(owner, cfg.name);
    burst(x, y, owner.type.color, 10); sound("build"); log(`${owner.type.name}搭建了方块`);
  }
  function startTrack(owner, now) {
    const cfg = owner.type.ability;
    const track = { owner, points: [{ x: owner.x, y: owner.y }], end: now + cfg.trackSeconds, nextPassAt: now + 1.4,
      closing: false, done: false, disappear: Infinity };
    tracks.push(track); owner.track = track;
    owner.abilityReadyAt = now + cooldownFor(owner);
    api.castEffect?.(owner, cfg.name);
    sound("rail"); log(`${owner.type.name}开始铺轨`);
  }
  function finishTrack(owner, now) {
    const track = owner.track;
    if (!track || track.done) return;
    track.points.push({ x: owner.x, y: owner.y });
    track.done = true; track.disappear = Infinity; owner.track = null;
    if (track.points.length < 3) return;
    trains.push(createTrain(owner, track.points.slice(), owner.type.ability.trainDamage));
    sound("train"); log(`${owner.type.name}的列车开出了！`);
  }
  function createTrain(owner, points, damageAmount) {
    const length = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
    return { owner, points, length, traveled: 0, cars: [], hitTargets: new Set(),
      speed: owner.type.ability.trainSpeed, damage: damageAmount };
  }
  function onWallHit(f, now) {
    special.onBounce(f);
    const cfg = f.type.ability;
    if (!cfg) return;
    if (cfg.kind === "blocks") buildBlock(f, now, f.x, f.y);
    if (cfg.kind === "train") {
      if (f.track?.closing) finishTrack(f, now);
      else if (!f.track && now >= f.abilityReadyAt) startTrack(f, now);
    }
  }
  function onCollision(a, b, now) {
    for (const f of [a, b]) {
      special.onBounce(f);
      const cfg = f.type.ability;
      if (!cfg) continue;
      const target = f === a ? b : a;
      if (cfg.kind === "blocks") buildBlock(f, now, (a.x + b.x) / 2, (a.y + b.y) / 2);
      if (cfg.kind === "vampire" && target.hp > 0 && !(target.invincibleUntil > now) && now >= f.abilityReadyAt && !drains.some(d => d.owner === f || d.target === f)) {
        drains.push({ owner: f, target, end: now + cfg.duration, nextTick: now + cfg.tickEvery });
        f.abilityReadyAt = now + cooldownFor(f);
        f.stunnedUntil = now + cfg.duration;
        target.stunnedUntil = now + cfg.duration;
        api.castEffect?.(f, cfg.name);
        sound("drain"); log(`${f.type.name}咬住${target.type.name}，开始吸血`);
      }
    }
  }
  function isDraining(a, b) { return drains.some(d => d.end > api.now() && ((d.owner === a && d.target === b) || (d.owner === b && d.target === a))); }
  function beforeMove(dt, now) {
    special.beforeMove(dt, now);
    drains = drains.filter(d => {
      if (!(d.owner.invincibleUntil > now || d.target.invincibleUntil > now)) return true;
      d.owner.stunnedUntil = d.target.stunnedUntil = now;
      return false;
    });
  }
  function cast(f, now) {
    const cfg = f.type.ability;
    f.abilityReadyAt = now + cooldownFor(f);
    special.cast(f, now);
    if (["delivery", "milk", "voice"].includes(cfg.kind)) api.castEffect?.(f, cfg.name);
    const enemy = opponent(f);
    if (cfg.kind === "delivery") {
      for (let i = 0; i < 3; i++) {
        const v = direction(random(0, Math.PI * 2));
        riders.push({ owner: f, x: f.x, y: f.y, vx: v.x * cfg.riderSpeed, vy: v.y * cfg.riderSpeed, r: 16, rebounds: 0, born: now,
          end: now + 10, nextThrow: now + random(.6, 1.2), thrown: 0, nextHit: 0 });
      }
      sound("spawn"); log(`${f.type.name}召唤了三名外卖骑手`);
    }
    if (cfg.kind === "milk") {
      for (let i = 0; i < 2; i++) {
        const toward = combat.aimAngle(f, enemy, cfg.bigSpeed, now, arena) + (i === 0 ? -.12 : .12) + random(-.04, .04);
        const v = direction(toward);
        milks.push({ owner: f, x: f.x, y: f.y, vx: v.x * cfg.bigSpeed, vy: v.y * cfg.bigSpeed, level: 0, born: now, hit: false });
      }
      sound("milk"); log(`${f.type.name}释放分裂奶球`);
    }
    if (cfg.kind === "voice") {
      voices.push({ owner: f, x: f.x, y: f.y, nextPulse: now, count: 0, rings: [], end: now + cfg.pulses * .3 + .6 });
      sound("voice", cfg.voiceText); log(`${f.type.name}发出语音震慑`);
    }
  }
  function updateBlocks(dt, now) {
    for (let i = blocks.length - 1; i >= 0; i--) {
      const b = blocks[i];
      for (const f of [...fighters, ...special.units()]) {
        if (f.hp <= 0) continue;
        if (f.dribble?.phase === "center") continue;
        const cx = clamp(f.x, b.x, b.x + b.w), cy = clamp(f.y, b.y, b.y + b.h);
        const dx = f.x - cx, dy = f.y - cy, dist = Math.hypot(dx, dy);
        if (dist >= f.type.radius) continue;
        const r = f.type.radius, gap = r + 1.2 * scale;
        const minX = WALL + r + .5 * scale, maxX = W - WALL - r - .5 * scale;
        const minY = WALL + r + .5 * scale, maxY = H - WALL - r - .5 * scale;
        const clearOfBlock = p => {
          const px = clamp(p.x, b.x, b.x + b.w), py = clamp(p.y, b.y, b.y + b.h);
          return Math.hypot(p.x - px, p.y - py) >= r + .25 * scale;
        };
        const candidates = [];
        if (dist > .001) {
          const nx = dx / dist, ny = dy / dist;
          const p = { x: clamp(f.x + nx * (gap - dist), minX, maxX), y: clamp(f.y + ny * (gap - dist), minY, maxY), nx, ny };
          if (clearOfBlock(p)) candidates.push(p);
        }
        const addExit = (x, y, nx, ny) => {
          const p = { x: clamp(x, minX, maxX), y: clamp(y, minY, maxY), nx, ny };
          if (clearOfBlock(p)) candidates.push(p);
        };
        addExit(b.x - gap, clamp(f.y, b.y - gap, b.y + b.h + gap), -1, 0);
        addExit(b.x + b.w + gap, clamp(f.y, b.y - gap, b.y + b.h + gap), 1, 0);
        addExit(clamp(f.x, b.x - gap, b.x + b.w + gap), b.y - gap, 0, -1);
        addExit(clamp(f.x, b.x - gap, b.x + b.w + gap), b.y + b.h + gap, 0, 1);
        const exit = candidates.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
        if (!exit) continue;
        const { nx, ny } = exit;
        f.x = exit.x; f.y = exit.y;
        const dot = f.vx * nx + f.vy * ny;
        if (dot < 0) { f.vx -= 1.8 * dot * nx; f.vy -= 1.8 * dot * ny; }
        special.onBounce(f);
        if (f === b.owner) buildBlock(f, now, f.x, f.y);
        if (f !== b.owner && f.owner !== b.owner && ((f.owner || f).side == null || b.owner.side == null || (f.owner || f).side !== b.owner.side)) {
          damage(f, b.owner.type.ability.blockDamage, b.owner);
          burst(f.x, f.y, b.owner.type.color, 7); sound("hit");
          b.hitsLeft--;
          if (b.hitsLeft <= 0) { blocks.splice(i, 1); break; }
        }
      }
    }
  }
  function updateRiders(dt, now) {
    for (let i = riders.length - 1; i >= 0; i--) {
      const p = riders[i], cfg = p.owner.type.ability;
      const from = { x: p.x, y: p.y };
      if (now - p.born > .5) combat.steer(p, opponent(p.owner), .5, dt, now, arena);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (bounce(p, p.r)) { p.rebounds++; sound("bounce"); }
      if (p.rebounds > 3 || now > p.end) { riders.splice(i, 1); continue; }
      const target = combat.firstHit(from, p, p.r, special.enemies(p.owner));
      if (target && now >= p.nextHit) {
        damage(target, cfg.riderDamage, p.owner); p.nextHit = now + (cfg.riderHitEvery || .8);
        burst(p.x, p.y, p.owner.type.color, 8); sound("hit");
      }
      if (p.thrown < 2 && now >= p.nextThrow) {
        const toward = combat.aimAngle(p, p.owner, cfg.foodSpeed, now, arena) + random(-.12, .12);
        const v = direction(toward);
        foods.push({ owner: p.owner, x: p.x, y: p.y, vx: v.x * cfg.foodSpeed, vy: v.y * cfg.foodSpeed, born: now, r: 9 });
        p.thrown++; p.nextThrow = now + random(.8, 1.5);
      }
    }
    for (let i = foods.length - 1; i >= 0; i--) {
      const p = foods[i], from = { x: p.x, y: p.y };
      combat.steer(p, p.owner, .65, dt, now, arena); p.x += p.vx * dt; p.y += p.vy * dt;
      if (combat.firstHit(from, p, p.r, [p.owner])) {
        heal(p.owner, p.owner.type.ability.foodHeal);
        burst(p.x, p.y, "#ffdb87", 6); sound("heal"); foods.splice(i, 1); continue;
      }
      if (p.x < WALL || p.x > W - WALL || p.y < WALL || p.y > H - WALL || now - p.born > 4.5) foods.splice(i, 1);
    }
  }
  function updateMilks(dt, now) {
    for (let i = milks.length - 1; i >= 0; i--) {
      const p = milks[i], cfg = p.owner.type.ability;
      const radius = [20, 12, 7][p.level];
      const from = { x: p.x, y: p.y };
      if (!p.hit) combat.steer(p, opponent(p.owner), .8, dt, now, arena);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (bounce(p, radius)) sound("ricochet");
      const target = combat.firstHit(from, p, radius, special.enemies(p.owner));
      if (!p.hit && target) {
        damage(target, [cfg.bigDamage, cfg.mediumDamage, cfg.tinyDamage][p.level], p.owner);
        p.hit = true; burst(target.x, target.y, "#d8fff2", 6); sound("milkHit");
      }
      const splitAfter = [1.25, .95, 1.35][p.level];
      if (now - p.born < splitAfter) continue;
      milks.splice(i, 1);
      if (p.level < 2) {
        const base = combat.aimAngle(p, opponent(p.owner), p.level === 0 ? cfg.mediumSpeed : cfg.tinySpeed, now, arena);
        for (const offset of [-.85, .85]) {
          const v = direction(base + offset), speed = p.level === 0 ? cfg.mediumSpeed : cfg.tinySpeed;
          milks.push({ owner: p.owner, x: p.x, y: p.y, vx: v.x * speed, vy: v.y * speed, level: p.level + 1, born: now, hit: false });
        }
        sound("split");
      }
    }
  }
  function updateVoices(dt, now) {
    for (let i = voices.length - 1; i >= 0; i--) {
      const v = voices[i], cfg = v.owner.type.ability;
      if (v.count < cfg.pulses && now >= v.nextPulse) {
        v.rings.push({ born: now }); v.count++; v.nextPulse = now + .3;
        for (const target of special.enemies(v.owner).filter(f => distance(v, f) <= cfgRange(v.owner))) {
          damage(target, cfg.pulseDamage, v.owner);
          if (v.count === 1 && !(target.invincibleUntil > now)) target.stunnedUntil = Math.max(target.stunnedUntil, now + cfg.stun);
          burst(target.x, target.y, "#ffb0d0", 6); sound("voiceTick");
        }
      }
      v.rings = v.rings.filter(r => now - r.born < .65);
      if (now > v.end) voices.splice(i, 1);
    }
  }
  function updateDrains(now) {
    for (let i = drains.length - 1; i >= 0; i--) {
      const d = drains[i], cfg = d.owner.type.ability;
      if (now >= d.end || d.owner.hp <= 0 || d.target.hp <= 0) {
        if (d.owner.hp <= 0 || d.target.hp <= 0) d.owner.stunnedUntil = d.target.stunnedUntil = now;
        drains.splice(i, 1); continue;
      }
      if (now >= d.nextTick) {
        const actual = damage(d.target, cfg.tickDamage, d.owner);
        heal(d.owner, actual);
        d.nextTick += cfg.tickEvery;
        burst(d.target.x, d.target.y, "#ed7c9a", 4); sound("drainTick");
      }
    }
  }
  function updateTrains(dt, now) {
    for (const f of fighters) {
      const track = f.track;
      if (!track) continue;
      const last = track.points[track.points.length - 1];
      if (distance(last, f) >= 13) track.points.push({ x: f.x, y: f.y });
      if (now >= track.end) track.closing = true;
    }
    tracks = tracks.filter(t => now < t.disappear);
    // Finished tracks stay active too: each surviving route dispatches trains
    // on its own cadence, even after the laying skill has ended.
    for (const track of tracks) {
      if (track.points.length < 3 || now < (track.nextPassAt || Infinity)) continue;
      const cfg = track.owner.type.ability;
      const passing = createTrain(track.owner, track.points.slice(), cfg.passDamage || Math.max(1, cfg.trainDamage * .4));
      if (passing.length >= 160) { trains.push(passing); sound("train"); }
      track.nextPassAt = now + (cfg.passInterval || 2);
    }
    for (let i = trains.length - 1; i >= 0; i--) {
      const t = trains[i];
      t.traveled += t.speed * dt;
      t.cars = [0, 42, 84].map(offset => pointOnTrack(t.points, t.traveled - offset)).filter(Boolean);
      for (const target of special.enemies(t.owner).filter(f => !t.hitTargets.has(f) && now >= (t.owner.trainHitTimes.get(f) || 0) && t.cars.some(car => distance(car, f) < 26 + f.type.radius))) {
        damage(target, t.damage, t.owner); t.hitTargets.add(target);
        t.owner.trainHitTimes.set(target, now + (t.owner.type.ability.trainHitEvery || 1.1));
        burst(target.x, target.y, "#b3dbff", 18); sound("trainHit"); log(`列车撞中了${target.type.name}`);
      }
      if (t.traveled > t.length + 84) trains.splice(i, 1);
    }
  }
  function pointOnTrack(points, traveled) {
    if (traveled < 0) return null;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = distance(a, b);
      if (traveled <= length) {
        const ratio = length ? traveled / length : 0;
        return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
      }
      traveled -= length;
    }
    return null;
  }
  function update(dt, now) {
    for (const f of fighters) {
      const cfg = f.type.ability;
      if (cfg && ["delivery", "milk", "voice", "fruit", "frost", "family", "fish", "guards", "electric"].includes(cfg.kind) && now >= f.abilityReadyAt && f.hp > 0) cast(f, now);
    }
    updateBlocks(dt, now);
    updateRiders(dt, now);
    updateMilks(dt, now);
    updateVoices(dt, now);
    updateDrains(now);
    updateTrains(dt, now);
    special.update(dt, now, onCollision);
  }
  function draw(ctx, now, layer) {
    ctx.save();
    if (layer === "behind") {
      for (const t of tracks) {
        if (t.points.length < 2) continue;
        line(ctx, t.points); ctx.strokeStyle = t.done ? "#7ca7ce" : "#a5c7e5"; ctx.lineWidth = 18; ctx.lineJoin = "round"; ctx.stroke();
        line(ctx, t.points); ctx.strokeStyle = "#273e5b"; ctx.lineWidth = 9; ctx.stroke();
        line(ctx, t.points); ctx.setLineDash([4, 18]); ctx.strokeStyle = "#c4d8ea"; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      }
      for (const b of blocks) {
        const fills = ["#453c64", "#514660", "#334c5e"], edges = ["#d0bdf6", "#e8cba5", "#9ed3ee"];
        ctx.fillStyle = fills[b.style]; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = edges[b.style]; ctx.lineWidth = 4; ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#ffffff22";
        if (b.style === 0) ctx.fillRect(b.x + 6, b.y + 6, b.w - 12, 7);
        else if (b.style === 1) { ctx.fillRect(b.x + 7, b.y + 7, 8, b.h - 14); ctx.fillRect(b.x + b.w - 15, b.y + 7, 8, b.h - 14); }
        else { ctx.fillRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14); }
        if (b.hitsLeft === 1) {
          ctx.strokeStyle = "#ffd8a8"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(b.x + b.w * .62, b.y + 3); ctx.lineTo(b.x + b.w * .46, b.y + b.h * .42);
          ctx.lineTo(b.x + b.w * .57, b.y + b.h * .6); ctx.lineTo(b.x + b.w * .36, b.y + b.h - 3); ctx.stroke();
        }
      }
    } else {
      window.drawSpecialEffects(ctx, special.snapshot(now), api.drawPortrait);
      for (const p of foods) { window.drawProjectileTrail(ctx, p, "#ffe3a5", 8); circle(ctx, p.x, p.y, p.r + 3, "#ffdf8066"); circle(ctx, p.x, p.y, p.r, "#ffd374"); ctx.fillStyle = "#6d4532"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("袋", p.x, p.y + 5); }
      for (const p of riders) {
        window.drawProjectileTrail(ctx, p, "#ffc16d", 18);
        circle(ctx, p.x, p.y, p.r + 4, "#ffe09044"); circle(ctx, p.x, p.y, p.r, "#ffad60");
        ctx.fillStyle = "#4a322e"; ctx.font = "bold 17px sans-serif"; ctx.textAlign = "center"; ctx.fillText("骑", p.x, p.y + 6);
      }
      for (const p of milks) { const r = [20, 12, 7][p.level]; window.drawProjectileTrail(ctx, p, "#a4ffe4", r); circle(ctx, p.x, p.y, r + 4, "#b1ffe755"); circle(ctx, p.x, p.y, r, "#e5fff7"); circle(ctx, p.x - r / 3, p.y - r / 3, Math.max(2, r / 5), "#ffffff"); }
      for (const v of voices) for (const ring of v.rings) {
        const age = now - ring.born;
        ctx.globalAlpha = Math.max(0, 1 - age / .65) * .7;
        ctx.strokeStyle = "#ff9bc5"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(v.x, v.y, 30 * scale + cfgRange(v.owner) * age / .65, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const d of drains) {
        ctx.strokeStyle = "#ec6f92"; ctx.lineWidth = 6; ctx.setLineDash([9, 8]);
        ctx.beginPath(); ctx.moveTo(d.owner.x, d.owner.y); ctx.lineTo(d.target.x, d.target.y); ctx.stroke(); ctx.setLineDash([]);
      }
      for (const t of trains) t.cars.forEach((car, index) => {
        circle(ctx, car.x, car.y, 27, "#abd4ff66"); circle(ctx, car.x, car.y, 21, index ? "#4b87c5" : "#6aa7e8");
        ctx.fillStyle = "#102438"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.fillText(index ? "厢" : "车", car.x, car.y + 7);
      });
    }
    ctx.restore();
  }
  const cfgRange = owner => Math.min((owner.type.ability.range || 380) * scale, Math.min(W, H) * .6);
  function snapshot() {
    return {
      ...special.snapshot(api.now()),
      blocks: blocks.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h, style: b.style, hitsLeft: b.hitsLeft })),
      tracks: tracks.map(t => ({ points: t.points.slice(-140).map(p => ({ x: p.x, y: p.y })) })),
      riders: riders.map(p => ({ x: p.x, y: p.y })), foods: foods.map(p => ({ x: p.x, y: p.y })),
      milks: milks.map(p => ({ x: p.x, y: p.y, level: p.level })),
      trains: trains.flatMap(t => t.cars.map(p => ({ x: p.x, y: p.y }))),
      voices: voices.flatMap(v => v.rings.map(r => ({ x: v.x, y: v.y, radius: 30 * scale + cfgRange(v.owner) * (api.now() - r.born) / .65 }))),
      drains: drains.map(d => ({ x: d.owner.x, y: d.owner.y, tx: d.target.x, ty: d.target.y }))
    };
  }
  return { reset, beforeMove, movementFor: special.movementFor, movementTarget: special.movementTarget, onWallHit, onCollision, isDraining, update, draw, snapshot };
};
