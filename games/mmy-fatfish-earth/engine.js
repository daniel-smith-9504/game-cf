(function (root) {
  const C = root.FishConfig || (typeof require !== 'undefined' ? require('./config') : null);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  class FishGame {
    constructor(random = Math.random) { this.random = random; this.reset(); }
    reset() {
      this.id = 0; this.spawnClock = 1.5; this.eventClock = 15; this.foodClock = C.oceanFish.spawnEvery; this.carClock = 8; this.bomberClock = 0; this.kobeClock = 0; this.bossClock = C.boss.firstDelay;
      this.state = {
        elapsed: 0, running: true, paused: false, ended: false,
        level: 1, wave: 1, fishEaten: 0, worldMin: 90, worldEnd: 3200, furthestX: 190, nextBuildingIndex: 0,
        destroyed: 0, hits: 0, score: 0, rice: 4, tokens: 0, combo: 0, comboTime: 0,
        equippedCards: [], starterCards: [], skillLevels: {}, rareLevels: {}, draftCount: 0, draft: null, cardsVersion: 0, soundEvents: [],
        shake: 0, flash: 0, nextEvent: 15, outcome: null, revivePending: false, reviveUsed: false, bossRank: 0, bossCountdown: C.boss.firstDelay,
        fish: { x: 190, y: 555, hp: C.fish.maxHp, facing: 1, direction: 'down', moving: false, attack: 0, cooldown: 0, dash: 0, dashCooldown: 0, shockCooldown: 0, flight: 0, flightCooldown: 0, laserClock: 0, shellBuff: 0, hunterBuff: 0, cannonCooldown: 0, bubbleCooldown: 0, emberCooldown: 0, invincible: 0, frenzy: 0, speech: '饭后运动，拆一栋楼。', speechTime: 4 },
        buildings: [], oceanFish: [], humans: [], cars: [], bombers: [], bosses: [], lasers: [], particles: [], texts: [], projectiles: [], rings: [], logs: []
      };
      this.ensureWorld();
      for (let i = 0; i < 4; i++) this.spawnHuman(i === 3 ? 'guard' : 'civilian');
      this.spawnOceanFish(); this.spawnOceanFish();
      this.log('玩家出战 · 五阶段 BOSS 轮回', '拖动左侧摇杆或用 WASD 移动；攒 Token 三选一成长。');
      return this.state;
    }
    difficulty() {
      const level = this.state.level;
      return { hpBonus: Math.floor((level - 1) / 2), speed: Math.min(2.3, 1 + (level - 1) * .06),
        fireRate: Math.max(.3, .92 ** (level - 1)), damageBonus: (level - 1) * 1.5,
        spawnEvery: Math.max(.55, C.humanSpawnEvery * .94 ** (level - 1)), rocketChance: Math.min(.45, .04 + (level - 1) * .03) };
    }
    ensureWorld() {
      const s = this.state;
      s.furthestX = Math.max(s.furthestX, s.fish.x); s.worldMin = Math.max(90, s.furthestX - 2300);
      while (390 + s.nextBuildingIndex * 370 < s.furthestX + 2800) {
        const index = s.nextBuildingIndex++, data = C.buildings[index % C.buildings.length];
        s.buildings.push({ id: 'b' + index, name: data[0], color: data[1], height: data[2], x: 390 + index * 370, y: 475, w: 205,
          hp: 150, maxHp: 150, hitFlash: 0, collapsed: 0 });
      }
      s.worldEnd = 390 + s.nextBuildingIndex * 370 + 400;
      s.buildings = s.buildings.filter(b => b.x + b.w > s.worldMin - 300);
    }
    upgradeWave() {
      const s = this.state, nextLevel = 1 + Math.floor(s.elapsed / C.difficultyEvery);
      if (nextLevel <= s.level) return;
      s.level = s.wave = nextLevel;
      for (const h of s.humans) {
        const maxHp = C.humans[h.type].hp + this.difficulty().hpBonus;
        if (h.hp > 0) h.hp += maxHp - h.maxHp;
        h.maxHp = maxHp;
      }
      this.spawnHuman('rocket'); this.spawnHuman('guard');
      this.log('第 ' + s.wave + ' 波 · 人类升级！', '人类耐久、移速、武器伤害和出兵速度提升。');
      this.say('他们怎么还会版本更新？！');
    }
    spawnOceanFish() {
      const s = this.state;
      if (s.oceanFish.length >= C.oceanFish.maxCount) return null;
      const x = s.fish.x + 180 + this.random() * 460;
      const food = { id: ++this.id, x, y: 525 + this.random() * 95, originX: x, phase: this.random() * 6.28, life: 38 };
      s.oceanFish.push(food); return food;
    }
    spawnCar() {
      const s = this.state;
      if (s.cars.length >= C.cars.maxCount) return null;
      const lane = [525, 580, 635].reduce((best, y) => Math.abs(y - s.fish.y) < Math.abs(best - s.fish.y) ? y : best, 580);
      const car = { id: ++this.id, x: s.fish.x + 760 + this.random() * 100, y: lane,
        direction: -1, warning: C.cars.warning, speed: Math.min(620, C.cars.speed + (s.level - 1) * 11),
        damage: C.cars.damage + Math.floor((s.level - 1) * 1.5), life: 6, hit: false,
        color: this.random() < .5 ? '#f2ba61' : '#80a8d0' };
      s.cars.push(car);
      this.log('滴滴！人类汽车冲锋', '车道已标记，向上或向下走位躲开！');
      return car;
    }
    spawnBomber() {
      const s = this.state;
      if (s.wave < C.bombers.unlockWave || s.bombers.length >= C.bombers.maxCount) return null;
      const bomber = { id: ++this.id, x: s.fish.x + 950, y: 225 + this.random() * 55,
        speed: C.bombers.speed + Math.min(90, (s.level - C.bombers.unlockWave) * 6),
        dropClock: .7, life: 11 };
      s.bombers.push(bomber);
      this.log('人类轰炸机飞来！', '注意地面的落弹准星，及时走位！');
      return bomber;
    }
    dropBomb(bomber) {
      const s = this.state, f = s.fish;
      if (s.projectiles.length >= 120) return null;
      const bomb = { kind: 'bomb', x: bomber.x, y: bomber.y + 28, tx: f.x, ty: f.y - 45,
        warning: C.bombers.warning, life: 5,
        damage: C.bombers.damage + Math.floor((s.level - C.bombers.unlockWave) * 1.6),
        blast: Math.min(155, C.bombers.blast + (s.level - C.bombers.unlockWave) * 2) };
      s.projectiles.push(bomb); return bomb;
    }
    explodeBomb(p) {
      const s = this.state;
      this.burst(p.x, p.y, '#ffbd74', 32); this.burst(p.x, p.y, '#595172', 18);
      this.sound('explode');
      s.rings.push({ x: p.x, y: p.y, radius: p.blast, color: '#ff9a65', life: .55, maxLife: .55 });
      s.shake = Math.max(s.shake, .45);
      if (distance(p, { x: s.fish.x, y: s.fish.y - 45 }) < p.blast && this.hurt(p.damage, 'projectile'))
        this.log('轰炸命中！', '生命 −' + p.damage + ' · 看地面准星走位可躲');
    }
    collectOceanFish() {
      const s = this.state, f = s.fish;
      for (const food of s.oceanFish) {
        if (food.life <= 0 || f.hp >= C.fish.maxHp || distance(f, food) > 72) continue;
        const heal = Math.min(C.oceanFish.heal + this.skillPower('glutton') * 5 + this.rareLevel('feast') * 5, C.fish.maxHp - f.hp);
        food.life = 0; f.hp += heal; f.shellBuff = this.skillLevel('shell') ? 5 : 0; s.fishEaten++; s.score += 40;
        this.burst(food.x, food.y - 25, '#91e6d7', 18); this.floating(f.x, f.y - 145, '吃鱼 +' + Math.round(heal) + ' HP', '#b9ffb4');
        this.log('海洋鱼补给 · 生命 +' + Math.round(heal), '已吃 ' + s.fishEaten + ' 条海洋鱼'); this.say('海洋的味道，满血的快乐！'); this.sound('heal');
      }
      s.oceanFish = s.oceanFish.filter(food => food.life > 0);
    }
    log(title, text = '') {
      this.state.logs.unshift({ id: ++this.id, title, text, time: Math.floor(this.state.elapsed) });
      this.state.logs.length = Math.min(this.state.logs.length, 14);
    }
    say(text) { this.state.fish.speech = text; this.state.fish.speechTime = 2.8; }
    sound(kind) { const events = this.state.soundEvents; if (events.length < 24) events.push(kind); }
    burst(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = this.random() * Math.PI * 2, speed = 50 + this.random() * 220;
        this.state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 80, life: .5 + this.random() * .7, color, size: 3 + this.random() * 7 });
      }
    }
    floating(x, y, text, color = '#fff7bc') { this.state.texts.push({ x, y, text, color, life: 1.25 }); }
    spawnHuman(type) {
      const s = this.state;
      if (s.humans.length >= C.maxHumans) return null;
      const difficulty = this.difficulty();
      if (!type) { const roll = this.random(); type = roll < difficulty.rocketChance ? 'rocket' : roll < difficulty.rocketChance + .3 ? 'guard' : 'civilian'; }
      const nearby = s.buildings.filter(b => Math.abs(b.x - s.fish.x) < 850 && b.hp > 0);
      const b = nearby[Math.floor(this.random() * nearby.length)];
      const x = b ? b.x + b.w / 2 : Math.max(s.worldMin, s.fish.x + (this.random() < .5 ? -1 : 1) * (470 + this.random() * 170));
      const maxHp = C.humans[type].hp + difficulty.hpBonus;
      const h = { id: ++this.id, type, x, y: 515 + this.random() * 105, hp: maxHp, maxHp, vx: 0, vy: 0, knock: 0, step: this.random() * 10, direction: this.random() < .5 ? -1 : 1, shot: 1 + this.random() * 2, spawn: .4, flee: false };
      s.humans.push(h); return h;
    }
    spawnKobe() {
      const s = this.state;
      if (s.wave < C.humans.kobe.unlockWave || s.humans.filter(h => h.type === 'kobe').length >= 2) return null;
      if (s.humans.length >= C.maxHumans) {
        const i = s.humans.findIndex(h => h.type === 'civilian');
        if (i < 0) return null;
        s.humans.splice(i, 1);
      }
      const h = this.spawnHuman('kobe');
      h.x = s.fish.x + 550; h.y = clamp(s.fish.y, 530, 620); h.shot = 1.2;
      this.log('科比登场！24 号篮球强敌', '注意飞来的篮球，后期人类又升级了！');
      return h;
    }
    bossStage(rank = this.state.bossRank + 1) { return C.boss.stages[(rank - 1) % C.boss.stages.length]; }
    spawnBoss() {
      const s = this.state;
      if (!s.running || s.bosses.length) return null;
      const rank = s.bossRank + 1, stage = this.bossStage(rank);
      const totalHp = C.boss.baseHp + rank * C.boss.hpPerRank;
      s.bosses = stage.members.map((member, index) => {
        const maxHp = stage.members.length === 1 ? totalHp : index === 0 ? Math.round(totalHp * .55) : totalHp - Math.round(totalHp * .55);
        return { id: ++this.id, rank, key: member.id, name: member.image.replace('.png', ''), image: member.image, crop: member.crop,
          pattern: member.pattern, move: member.move, x: s.fish.x + 260 + index * 220,
          y: clamp(s.fish.y + (index ? -30 : 0), 520, 630), hp: maxHp, maxHp,
          damage: Math.round((C.boss.baseDamage + rank * C.boss.damagePerRank) * (stage.members.length === 1 ? 1 : .5)),
          attackClock: 1.4 + index * 1.1, windup: 0, targetX: 0, targetY: 0,
          stun: 0, burn: 0, burnDps: 0, flash: 0, phase: 0 };
      });
      s.bossCountdown = 0;
      const cycle = Math.floor((rank - 1) / C.boss.stages.length) + 1;
      this.log(`第 ${cycle} 轮 · 阶段 ${(rank - 1) % C.boss.stages.length + 1} BOSS：${stage.name}`, `${stage.skill} · 总耐久 ${totalHp}`);
      this.say('人类阵营派 BOSS 来了？！'); this.sound('bossAlert');
      return s.bosses;
    }
    damageBoss(boss, damage, quiet = false) {
      if (boss.hp <= 0) return false;
      boss.hp = Math.max(0, boss.hp - damage); boss.flash = .18;
      if (!quiet) { this.burst(boss.x, boss.y - 55, '#ffe2a3', 5); this.floating(boss.x, boss.y - 135, '−' + Math.round(damage), '#fff0aa'); }
      if (boss.hp <= 0) { this.burst(boss.x, boss.y - 60, '#ffcd7e', 32); this.state.score += 300; this.sound('bossHit'); }
      return true;
    }
    bossAttack(b) {
      const s = this.state, f = s.fish, damage = b.damage;
      if (s.projectiles.length >= 120) return;
      if (b.pattern === 'orbs' || b.pattern === 'staff') {
        const count = b.pattern === 'staff' ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const dx = b.targetX - b.x, dy = b.targetY - 50 - (b.y - 60), angle = Math.atan2(dy, dx) + (i - (count - 1) / 2) * .17;
          const speed = b.pattern === 'staff' ? 285 : 250;
          s.projectiles.push({ kind: 'bossOrb', x: b.x, y: b.y - 60, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            damage, life: 3.5, color: b.pattern === 'staff' ? '#ec9a66' : '#a7baff' });
        }
      } else if (b.pattern === 'charge') {
        s.projectiles.push({ kind: 'bossCharge', x: b.x, y: b.targetY, vx: b.x > f.x ? -440 : 440,
          warning: .75, damage, life: 2.4, hit: false, color: '#ffb668' });
      } else if (b.pattern === 'beam') {
        s.projectiles.push({ kind: 'bossBeam', x: b.x, y: b.targetY, warning: .85, active: .7,
          damage, life: 2, hit: false, color: '#f7df84' });
      } else {
        s.projectiles.push({ kind: 'bossStrike', x: b.targetX, y: b.targetY, warning: .7,
          blast: 88, damage, life: 1.2, color: '#f4b77a' });
      }
      this.burst(b.x, b.y - 60, '#fff0aa', 12);
      this.sound('bossShot');
    }
    updateBosses(dt) {
      const s = this.state, f = s.fish;
      if (!s.bosses.length) {
        this.bossClock -= dt; s.bossCountdown = Math.max(0, this.bossClock);
        if (this.bossClock <= 0) this.spawnBoss();
        return;
      }
      for (const b of s.bosses) {
        if (b.hp <= 0) continue;
        b.phase += dt; b.flash = Math.max(0, b.flash - dt);
        if (b.burn > 0) { b.burn = Math.max(0, b.burn - dt); this.damageBoss(b, b.burnDps * dt, true); }
        if (b.hp <= 0) continue;
        if (b.stun > 0) { b.stun = Math.max(0, b.stun - dt); continue; }
        if (b.windup > 0) {
          b.windup -= dt;
          if (b.windup <= 0) { b.windup = 0; this.bossAttack(b); b.attackClock = Math.max(1.15, 2.6 - (s.bossRank + 1) * .055); }
          continue;
        }
        const desired = b.pattern === 'claw' ? 165 : b.pattern === 'charge' ? 260 : 310;
        const dx = f.x - b.x, dist = Math.abs(dx);
        if (dist > desired + 22) b.x += Math.sign(dx) * b.move * dt;
        else if (dist < desired - 85) b.x -= Math.sign(dx || 1) * b.move * .6 * dt;
        b.y = clamp(b.y + (f.y - b.y) * Math.min(1, dt * .8), 510, 640);
        b.attackClock -= dt;
        if (b.attackClock <= 0) { b.windup = .65; b.targetX = f.x; b.targetY = f.y; }
      }
      if (s.bosses.every(b => b.hp <= 0)) {
        const rank = ++s.bossRank, completed = rank % C.boss.stages.length === 0;
        s.bosses = []; s.projectiles = s.projectiles.filter(p => !p.kind.startsWith('boss'));
        s.tokens += C.boss.rewardToken + (completed ? 4 : 0); s.rice += completed ? 2 : 1;
        f.hp = Math.min(C.fish.maxHp, f.hp + C.boss.rewardHeal); s.score += 1000 + rank * 100;
        this.bossClock = C.boss.nextDelay; s.bossCountdown = this.bossClock;
        this.log(completed ? '五阶段通关！BOSS 开始更强轮回' : `BOSS 击败！第 ${rank} 阶完成`,
          `生命 +${C.boss.rewardHeal} · Token +${C.boss.rewardToken + (completed ? 4 : 0)} · 下一阶 ${this.bossClock} 秒后`);
        this.sound('bossWin'); this.makeBossDraft();
      }
    }
    skillLevel(id) { return this.state.skillLevels[id] || 0; }
    exportRun(paused = this.state.paused) {
      const s = this.state;
      if (s.ended || (!s.running && !s.revivePending)) return null;
      return {
        id: this.id,
        clocks: Object.fromEntries(['spawnClock', 'eventClock', 'foodClock', 'carClock', 'bomberClock', 'kobeClock', 'bossClock'].map(key => [key, this[key]])),
        state: { ...s, paused, soundEvents: [], particles: [], texts: [], lasers: [], rings: [], shake: 0, flash: 0 }
      };
    }
    restoreRun(saved) {
      const s = saved?.state, clocks = saved?.clocks;
      const finite = value => Number.isFinite(value);
      if (!s || !clocks || !Number.isSafeInteger(saved.id) || saved.id < 0 || !finite(s.elapsed) || s.elapsed < 0 || s.ended
        || typeof s.paused !== 'boolean' || typeof s.running !== 'boolean' || typeof s.revivePending !== 'boolean'
        || (!s.running && !s.revivePending) || !s.fish || !finite(s.fish.x) || !finite(s.fish.y) || !finite(s.fish.hp)
        || (s.fish.hp <= 0 && !s.revivePending)
        || !Number.isSafeInteger(s.bossRank) || s.bossRank < 0 || !Number.isSafeInteger(s.nextBuildingIndex)
        || !Array.isArray(s.equippedCards) || s.equippedCards.length > C.maxEquippedCards
        || !s.equippedCards.every(id => C.cards[id]?.kind === 'active')
        || !s.skillLevels || !s.rareLevels || !Array.isArray(s.buildings) || !Array.isArray(s.humans)
        || !Array.isArray(s.bosses) || !Array.isArray(s.projectiles) || !Array.isArray(s.oceanFish)
        || !Array.isArray(s.cars) || !Array.isArray(s.bombers) || !Array.isArray(s.logs)
        || !['spawnClock', 'eventClock', 'foodClock', 'carClock', 'bomberClock', 'kobeClock', 'bossClock'].every(key => finite(clocks[key]))) return false;
      this.state = s; this.id = saved.id;
      for (const key of ['spawnClock', 'eventClock', 'foodClock', 'carClock', 'bomberClock', 'kobeClock', 'bossClock']) this[key] = clocks[key];
      s.starterCards = Array.isArray(s.starterCards) ? s.starterCards.filter(id => C.cards[id]?.kind === 'active').slice(0, 2) : [];
      s.soundEvents = []; s.particles = []; s.texts = []; s.lasers = []; s.rings = [];
      s.cardsVersion = (s.cardsVersion || 0) + 1;
      return true;
    }
    revokeStarterSkills() {
      const s = this.state;
      for (const id of s.starterCards) {
        if (!this.skillLevel(id)) continue;
        if (this.skillLevel(id) === 1) { delete s.skillLevels[id]; s.equippedCards = s.equippedCards.filter(cardId => cardId !== id); }
        else s.skillLevels[id]--;
      }
      if (s.starterCards.length) { s.starterCards = []; s.cardsVersion++; this.log('三连奖励需重新核验', '未核验成功，已撤回存档中的开局奖励。'); }
    }
    // 等级无限增长，高等级的增益放缓，避免无尽局里冷却与移速过早失控。
    growth(level) { return level <= 3 ? level : 3 + Math.sqrt(level - 3); }
    skillPower(id) { return this.growth(this.skillLevel(id)); }
    rarePower(id) { return this.growth(this.rareLevel(id)); }
    grantStarterSkills(count = 2) {
      const s = this.state;
      if (s.elapsed > 0 || s.equippedCards.length || s.draft) return [];
      const pool = Object.keys(C.cards).filter(id => C.cards[id].kind === 'active');
      const chosen = [];
      while (chosen.length < count && pool.length && s.equippedCards.length < C.maxEquippedCards) {
        const id = pool.splice(Math.floor(this.random() * pool.length), 1)[0];
        s.skillLevels[id] = 1; s.equippedCards.push(id); chosen.push(id);
      }
      if (chosen.length) { s.starterCards = chosen; s.cardsVersion++; this.log('三连开局奖励', chosen.map(id => C.cards[id].name).join(' + ')); this.sound('upgrade'); }
      return chosen;
    }
    rareLevel(id) { return this.state.rareLevels[id] || 0; }
    attackMultiplier() { return 1 + this.rareLevel('might') * .08; }
    bossMultiplier() { return this.attackMultiplier() * (1 + this.rareLevel('predator') * .08); }
    cooldownMultiplier() { return 1 / (1 + this.rarePower('haste') * .06); }
    projectileTracks() { return 1 + this.rareLevel('fork'); }
    visibleTracks() { return Math.min(12, this.projectileTracks()); }
    trackMultiplier() { return 1 + this.rareLevel('fork') * .65; }
    cardPower(id) { return C.rarity[C.cards[id].rarity].power * (1 + .22 * Math.max(0, this.skillPower(id) - 1)); }
    draftCost() { return Math.min(C.maxDraftCost, C.firstDraftCost + this.state.draftCount * C.draftCostStep); }
    makeDraft() {
      const s = this.state;
      if (s.draft || !s.running || s.tokens < this.draftCost()) return false;
      const pool = Object.keys(C.cards).filter(id => this.skillLevel(id) < C.cards[id].maxLevel);
      // 无限升级；满四个主动槽时，抽到新主动技能仍可选择替换。
      if (pool.length < 3) return false;
      const options = [];
      while (options.length < 3) {
        const index = Math.floor(this.random() * pool.length);
        options.push(pool.splice(index, 1)[0]);
      }
      s.draft = { kind: 'token', cost: this.draftCost(), options };
      this.log('Token 达标 · 技能三选一！', `消耗 ${s.draft.cost} Token，选择新技能或强化现有技能。`);
      this.sound('draft');
      return true;
    }
    makeBossDraft() {
      const s = this.state;
      if (!s.running || s.draft) return false;
      const pool = Object.keys(C.rareUpgrades).filter(id => this.rareLevel(id) < C.rareUpgrades[id].maxLevel);
      const options = [];
      while (options.length < 3 && pool.length) options.push(pool.splice(Math.floor(this.random() * pool.length), 1)[0]);
      s.draft = { kind: 'boss', cost: 0, options };
      this.log('BOSS 奖励 · 稀有加强三选一！', '免费选择一项永久加强；无尽轮回中持续生效。');
      return true;
    }
    chooseDraft(id, replaceId) {
      const s = this.state, draft = s.draft, level = this.skillLevel(id);
      if (!draft || !draft.options.includes(id)) return false;
      if (draft.kind === 'boss') {
        const rare = C.rareUpgrades[id];
        if (!rare || this.rareLevel(id) >= rare.maxLevel) return false;
        s.rareLevels[id] = this.rareLevel(id) + 1; s.draft = null; s.cardsVersion++;
        this.log('稀有加强 · ' + rare.name, `${rare.description} · Lv.${s.rareLevels[id]}`);
        this.burst(s.fish.x, s.fish.y - 100, '#ffd584', 38); this.sound('upgrade');
        return true;
      }
      if (s.tokens < draft.cost || !C.cards[id]) return false;
      // 槽位只存主动技能；即使旧状态或后续扩展误塞入被动，也保留其等级并释放槽位。
      const activeCards = s.equippedCards.filter(cardId => C.cards[cardId]?.kind === 'active').slice(0, C.maxEquippedCards);
      const activeNew = !level && C.cards[id].kind === 'active';
      if (activeNew && activeCards.length >= C.maxEquippedCards && !activeCards.includes(replaceId)) return false;
      s.equippedCards = activeCards;
      s.tokens -= draft.cost;
      if (!level) {
        if (activeNew && replaceId) {
          s.equippedCards.splice(s.equippedCards.indexOf(replaceId), 1); delete s.skillLevels[replaceId];
          s.starterCards = s.starterCards.filter(id => id !== replaceId);
          if (replaceId === 'flight') s.fish.flight = 0;
          if (replaceId === 'dash') s.fish.dash = 0;
        }
        if (activeNew) s.equippedCards.push(id);
      }
      s.skillLevels[id] = level + 1;
      s.draftCount++; s.draft = null; s.cardsVersion++;
      this.log((level ? '技能强化 · ' : '获得新技能 · ') + C.cards[id].name,
        `Lv.${level + 1} · ${C.cards[id].element}属性 · ${C.cards[id].kind === 'passive' ? '被动不占槽' : `${s.equippedCards.length}/${C.maxEquippedCards} 槽`}`);
      this.sound('upgrade');
      return true;
    }
    damageBuilding(b, damage) {
      const s = this.state;
      if (b.hp <= 0) return;
      b.hp = Math.max(0, b.hp - damage); b.hitFlash = .18;
      this.burst(b.x + b.w / 2, b.y - b.height * .4, b.color, 10);
      this.floating(b.x + b.w / 2, b.y - b.height - 12, '−' + Math.round(damage), '#fff0b0');
      if (b.hp === 0) {
        s.destroyed++; s.score += 500; s.rice++; s.tokens += 2; s.shake = .45;
        this.burst(b.x + b.w / 2, b.y - 70, b.color, 36);
        this.log('轰！' + b.name + ' 倒塌', '建筑 −1 · 白米饭 +1 · Token +2');
        this.say(['装修完毕，通风三百年。', '这栋楼有点脆。', '拆完收工，谁请客？'][s.destroyed % 3]);
        this.sound('explode');
      }
    }
    fireLaser() {
      const s = this.state, f = s.fish, power = this.cardPower('flight') * (1 + this.skillPower('capacitor') * .13);
      const origin = { x: f.x + f.facing * 60, y: f.y - 175 };
      const ahead = x => (x - f.x) * f.facing;
      const boss = s.bosses.filter(b => b.hp > 0 && ahead(b.x) > 0 && ahead(b.x) < 580)
        .sort((a, b) => ahead(a.x) - ahead(b.x))[0];
      const targetBuilding = s.buildings.filter(b => b.hp > 0 && ahead(b.x + b.w / 2) > -40 && ahead(b.x + b.w / 2) < 580)
        .sort((a, b) => ahead(a.x + a.w / 2) - ahead(b.x + b.w / 2))[0];
      let end = { x: f.x + f.facing * 560, y: f.y - 120 };
      if (boss) {
        end = { x: boss.x, y: boss.y - 80 };
        this.damageBoss(boss, C.cards.flight.laserDamage * power * .75 * (1 + this.skillPower('hunter') * .15) * this.bossMultiplier() * this.trackMultiplier());
      } else if (targetBuilding) {
        end = { x: targetBuilding.x + targetBuilding.w / 2, y: targetBuilding.y - targetBuilding.height * .5 };
        this.damageBuilding(targetBuilding, C.cards.flight.laserDamage * power * this.attackMultiplier() * this.trackMultiplier());
      } else {
        const human = s.humans.filter(h => h.hp > 0 && h.knock <= 0 && ahead(h.x) > 0 && ahead(h.x) < 580)
          .sort((a, b) => ahead(a.x) - ahead(b.x))[0];
        if (human) {
          end = { x: human.x, y: human.y - 45 }; human.hp -= power * 1.5 * this.attackMultiplier() * this.trackMultiplier();
          human.knock = 1.2; human.vx = f.facing * 350; human.vy = -260;
          s.hits++; s.score += 60; this.burst(human.x, human.y - 45, '#a7f5ff', 12);
        }
      }
      s.lasers.push({ x1: origin.x, y1: origin.y, x2: end.x, y2: end.y, life: .2 });
      for (let i = 1; i < this.visibleTracks(); i++)
        s.lasers.push({ x1: origin.x, y1: origin.y + i * 13, x2: end.x, y2: end.y + i * 13, life: .2, color: '#ffd27e' });
      s.shake = Math.max(s.shake, .07);
      this.sound('laser');
    }
    attack(power = 1) {
      const s = this.state, f = s.fish;
      if (!s.running || s.paused || s.draft || (f.cooldown > 0 && power === 1)) return false;
      f.cooldown = C.fish.attackCooldown; f.attack = .3;
      const point = { x: f.x + f.facing * 65, y: f.y - 8 };
      s.rings.push({ x: point.x, y: point.y - 38, life: .32, maxLife: .32, radius: power > 1 ? 260 : 130, color: power > 1 ? '#d5a2ff' : '#ffe7a3' });
      let count = 0;
      for (const b of s.buildings) {
        if (b.hp <= 0 || distance(point, { x: b.x + b.w / 2, y: b.y + 35 }) > C.fish.attackRange * power + b.w * .25) continue;
        this.damageBuilding(b, C.fish.attackDamage * power * (1 + this.skillPower('scales') * .16) * this.attackMultiplier()); count++;
      }
      for (const h of s.humans) {
        if (h.knock > 0 || distance(point, h) > C.fish.attackRange * power) continue;
        h.hp -= power * this.attackMultiplier(); count++; h.vx = f.facing * (260 + power * 50); h.vy = -280; h.knock = 1.2;
        s.hits++; s.score += 60; s.combo++; s.comboTime = 3; s.tokens += h.type !== 'civilian' ? 1 : 0;
        this.burst(h.x, h.y - 35, '#fff3ac', 8); this.floating(h.x, h.y - 65, '哎哟！', '#fff');
      }
      for (const boss of s.bosses) {
        if (boss.hp <= 0 || distance(point, boss) > C.fish.attackRange * power + 40) continue;
        const damage = C.fish.attackDamage * .65 * power * (1 + this.skillPower('hunter') * .15 + (f.hunterBuff > 0 ? .15 : 0)) * this.bossMultiplier();
        this.damageBoss(boss, damage); count++;
      }
      if (count) s.shake = Math.max(s.shake, .13);
      this.sound(count ? 'hit' : 'swing');
      return true;
    }
    act(action) {
      const s = this.state, f = s.fish;
      if (!s.running || s.paused || s.draft) return false;
      if (action === 'attack') return this.attack();
      if (C.cards[action]?.kind !== 'active' || !s.equippedCards.includes(action)) return false;
      if (action === 'dash' && f.dashCooldown <= 0) { f.dash = .32 + this.skillPower('dash') * .07; f.dashCooldown = 3.6 / (1 + this.skillPower('dash') * .08) * this.cooldownMultiplier(); f.invincible = f.dash + .12; f.hunterBuff = this.skillLevel('hunter') ? 3 : 0; this.say('借过！鱼有急事！'); this.sound('dash'); return true; }
      if (action === 'rice') {
        if (!s.rice) { this.say('没饭了！去拆食堂！'); return false; }
        const heal = 22 + this.skillPower('rice') * 6 + this.skillPower('glutton') * 5;
        s.rice--; f.hp = Math.min(C.fish.maxHp, f.hp + heal); f.frenzy = 4 + this.skillPower('rice');
        this.burst(f.x, f.y - 60, '#fff5bc', 24); this.floating(f.x, f.y - 130, '白米饭 +' + heal + ' HP', '#c5ffba'); this.say('吃饱才有力气拆！');
        this.log('大肥鱼一口闷饭', '恢复生命值并加速 6 秒。'); this.sound('heal'); return true;
      }
      if (action === 'shock' && f.shockCooldown <= 0) {
        this.attack(1.3 + .16 * this.skillPower('shock')); f.shockCooldown = 10 / (1 + this.skillPower('shock') * .11 + this.skillPower('capacitor') * .08) * this.cooldownMultiplier();
        s.flash = .22; this.say('电鱼启动！');
        this.log('超级鱼震', '电属性范围冲击 · 电容回路可缩短冷却。'); this.sound('shock'); return true;
      }
      if (action === 'flight' && f.flightCooldown <= 0) {
        f.flight = C.cards.flight.baseDuration + this.skillPower('flight') * .55; f.flightCooldown = C.cards.flight.cooldown / (1 + this.skillPower('flight') * .07) * this.cooldownMultiplier(); f.laserClock = 0;
        this.say('起飞！激光鱼来也！'); this.log('史诗技能 · 飞天激光鱼', '飞行中自动发射激光，汽车撞不到！');
        this.burst(f.x, f.y - 100, '#a3f5f5', 30); this.sound('flight'); return true;
      }
      if (action === 'bubble' && f.bubbleCooldown <= 0) {
        const duration = 1.2 + this.skillPower('bubble') * .45;
        for (const b of s.bosses) if (b.hp > 0 && distance(b, f) < 440) b.stun = Math.max(b.stun, duration);
        for (const h of s.humans) if (distance(h, f) < 270) h.shot += duration;
        if (this.skillLevel('shell')) f.shellBuff = Math.max(f.shellBuff, 2.5);
        f.bubbleCooldown = 11 / (1 + this.skillPower('bubble') * .09) * this.cooldownMultiplier();
        s.rings.push({ x: f.x, y: f.y - 50, radius: 220, color: '#8be9e8', life: .7, maxLife: .7 });
        this.log('泡泡陷阱', '附近 BOSS 暂停出招；附近人类延迟攻击。'); this.sound('bubble'); return true;
      }
      if (action === 'cannon' && f.cannonCooldown <= 0 && s.rice > 0) {
        s.rice--; f.cannonCooldown = 8 / (1 + this.skillPower('cannon') * .14) * this.cooldownMultiplier();
        const target = s.bosses.filter(b => b.hp > 0 && distance(b, f) < 650).sort((a, b) => distance(a, f) - distance(b, f))[0];
        const building = !target && s.buildings.filter(b => b.hp > 0 && (b.x - f.x) * f.facing > 0 && Math.abs(b.x - f.x) < 600)[0];
        const end = target ? { x: target.x, y: target.y - 65 } : building ? { x: building.x + building.w / 2, y: building.y - 90 } : { x: f.x + f.facing * 500, y: f.y - 80 };
        const damage = (34 + this.skillPower('cannon') * 13 + this.skillPower('glutton') * 6) * this.attackMultiplier();
        if (target) this.damageBoss(target, damage * (1 + this.rareLevel('predator') * .08) * this.trackMultiplier());
        else if (building) this.damageBuilding(building, damage * this.trackMultiplier());
        s.lasers.push({ x1: f.x, y1: f.y - 70, x2: end.x, y2: end.y, life: .35, color: '#ffe2a1' });
        for (let i = 1; i < this.visibleTracks(); i++)
          s.lasers.push({ x1: f.x, y1: f.y - 70 + i * 18, x2: end.x, y2: end.y + i * 18, life: .35, color: '#ffae72' });
        this.burst(end.x, end.y, '#fff1ba', 15);
        this.log('米饭炮发射！', `白米饭 −1 · ${Math.round(damage * this.trackMultiplier())} 伤害 · ${this.projectileTracks()} 轨`); this.sound('cannon'); return true;
      }
      if (action === 'ember' && f.emberCooldown <= 0) {
        f.emberCooldown = 10 / (1 + this.skillPower('ember') * .11) * this.cooldownMultiplier();
        const target = s.bosses.filter(b => b.hp > 0 && distance(b, f) < 520).sort((a, b) => distance(a, f) - distance(b, f))[0];
        if (target) {
          target.burn = 3 + this.skillPower('ember') + this.skillPower('scales') * .5;
          target.burnDps = (4 + this.skillPower('ember') * 4) * this.bossMultiplier();
          const damage = (10 + this.skillPower('ember') * 6) * this.bossMultiplier();
          this.damageBoss(target, damage * this.trackMultiplier());
          s.lasers.push({ x1: f.x, y1: f.y - 65, x2: target.x, y2: target.y - 70, life: .28, color: '#ff9c67' });
          for (let i = 1; i < this.visibleTracks(); i++)
            s.lasers.push({ x1: f.x, y1: f.y - 65 + i * 18, x2: target.x, y2: target.y - 70 + i * 18, life: .28, color: '#ffd070' });
          this.burst(target.x, target.y - 70, '#ff9c67', 24);
        } else {
          const building = s.buildings.find(b => b.hp > 0 && (b.x - f.x) * f.facing > 0 && Math.abs(b.x - f.x) < 420);
          if (building) this.damageBuilding(building, (18 + this.skillPower('ember') * 8) * this.attackMultiplier() * this.trackMultiplier());
          this.burst(f.x + f.facing * 130, f.y - 65, '#ff9c67', 24);
        }
        this.log('焦糖火球！', '火属性持续灼烧；爆裂鳞片延长燃烧。'); this.sound('ember'); return true;
      }
      return false;
    }
    hurt(damage, source = '') {
      const s = this.state, f = s.fish;
      if (f.invincible > 0) return false;
      // 护盾、镜面和重甲使用递减收益；等级可无限叠加，单次命中仍至少造成 1 点伤害。
      const protection = (f.shellBuff > 0 ? .9 : 1) / (1 + this.skillPower('shell') * .1)
        / (1 + (source === 'projectile' ? this.skillPower('mirror') * .08 : 0)) / (1 + this.rarePower('armor') * .05);
      damage = Math.max(1, Math.round(damage * protection));
      f.hp = Math.max(0, f.hp - damage); f.invincible = .4; s.shake = .2;
      if (source === 'projectile' && this.skillLevel('mirror')) {
        const boss = s.bosses.filter(b => b.hp > 0 && distance(b, f) < 600).sort((a, b) => distance(a, f) - distance(b, f))[0];
        if (boss) this.damageBoss(boss, 5 * this.skillPower('mirror'));
      }
      this.floating(f.x, f.y - 120, '−' + damage, '#ff9a93'); this.sound('hurt'); return true;
    }
    fireProjectile(h) {
      const s = this.state, f = s.fish, difficulty = this.difficulty();
      if (s.projectiles.length >= 120) return;
      const kind = h.type === 'rocket' ? 'rocket' : h.type === 'kobe' ? 'basketball' : 'paper', x = h.x, y = h.y - 40;
      const tx = f.x, ty = f.y - 45, dx = tx - x, dy = ty - y, norm = Math.hypot(dx, dy) || 1;
      const speed = Math.min(540, (kind === 'rocket' ? 210 : kind === 'basketball' ? 320 : 235) + (s.level - 1) * 10);
      s.projectiles.push({ kind, x, y, vx: dx / norm * speed, vy: dy / norm * speed, tx, ty,
        damage: C.humans[h.type].damage + difficulty.damageBonus, blast: Math.min(150, 90 + (s.level - 1) * 3), life: 4 });
      if (kind === 'rocket') this.burst(x, y, '#ffc173', 4);
    }
    explodeRocket(p) {
      const s = this.state;
      this.burst(p.x, p.y, '#ffad66', 25); this.burst(p.x, p.y, '#ffe6a3', 12);
      this.sound('explode');
      s.rings.push({ x: p.x, y: p.y, radius: p.blast, color: '#ffb770', life: .5, maxLife: .5 });
      s.shake = Math.max(s.shake, .25);
      if (distance(p, { x: s.fish.x, y: s.fish.y - 45 }) < p.blast) this.hurt(p.damage, 'projectile');
    }
    update(dt, input = {}) {
      const s = this.state, f = s.fish;
      if (!s.running || s.paused || s.draft) return;
      dt = clamp(dt, 0, .05); s.elapsed += dt;
      this.ensureWorld(); this.upgradeWave();
      for (const key of ['attack', 'cooldown', 'dashCooldown', 'shockCooldown', 'flight', 'flightCooldown', 'shellBuff', 'hunterBuff', 'cannonCooldown', 'bubbleCooldown', 'emberCooldown', 'invincible', 'frenzy', 'speechTime']) f[key] = Math.max(0, f[key] - dt);
      f.laserClock -= dt;
      s.shake = Math.max(0, s.shake - dt); s.flash = Math.max(0, s.flash - dt); s.comboTime -= dt;
      if (s.comboTime <= 0) s.combo = 0;
      const move = { x: input.x || 0, y: input.y || 0 };
      if (input.attack) this.attack();
      let mx = move.x, my = move.y;
      const length = Math.hypot(mx, my); if (length > 1) { mx /= length; my /= length; }
      if (Math.abs(mx) > .05) f.facing = Math.sign(mx);
      const speed = C.fish.speed * (f.frenzy > 0 ? 1.3 : 1) * (1 + this.rarePower('tempo') * .05);
      if (f.dash > 0) {
        f.dash = Math.max(0, f.dash - dt); mx = f.facing * 3.1;
        if (f.cooldown <= 0) this.attack();
        if (this.random() < .6) this.burst(f.x - f.facing * 55, f.y - 20, '#a6eeff', 2);
      }
      f.moving = Math.hypot(mx, my) > .1;
      if (Math.abs(mx) > .1 && Math.abs(mx) >= Math.abs(my) * .8) f.direction = mx < 0 ? 'left' : 'right';
      else if (Math.abs(my) > .1) f.direction = my < 0 ? 'up' : 'down';
      f.x = clamp(f.x + mx * speed * dt, s.worldMin, s.worldEnd - 200);
      f.y = clamp(f.y + my * speed * .65 * dt, 495, 650);
      if (f.flight > 0 && f.laserClock <= 0) { this.fireLaser(); f.laserClock = Math.max(.12, C.cards.flight.laserEvery / (1 + this.skillPower('flight') * .08)); }
      this.updateBosses(dt);
      if (s.draft) return;
      for (const b of s.buildings) { b.hitFlash = Math.max(0, b.hitFlash - dt); if (b.hp <= 0) b.collapsed = Math.min(1, b.collapsed + dt * 2); }
      this.spawnClock -= dt;
      if (this.spawnClock <= 0) { this.spawnHuman(); this.spawnClock = this.difficulty().spawnEvery; }
      this.foodClock -= dt;
      if (this.foodClock <= 0) { this.spawnOceanFish(); this.foodClock = C.oceanFish.spawnEvery; }
      for (const food of s.oceanFish) { food.life -= dt; food.x = food.originX + Math.sin(s.elapsed * 1.8 + food.phase) * 22; }
      s.oceanFish = s.oceanFish.filter(food => food.life > 0 && Math.abs(food.x - f.x) < 1100);
      this.collectOceanFish();
      this.carClock -= dt;
      if (this.carClock <= 0) { this.spawnCar(); this.carClock = C.cars.spawnEvery; }
      for (const car of s.cars) {
        if (car.warning > 0) { car.warning = Math.max(0, car.warning - dt); continue; }
        car.x += car.direction * car.speed * dt; car.life -= dt;
        if (!car.hit && f.flight <= 0 && Math.abs(car.x - f.x) < 82 && Math.abs(car.y - f.y) < 46) {
          car.hit = true; const damaged = this.hurt(car.damage); s.shake = Math.max(s.shake, .5);
          this.burst(f.x, f.y - 45, '#ffd58e', 28);
          this.floating(f.x, f.y - 170, damaged ? '撞鱼啦！' : '闪过去了！', '#ffba83');
          this.log(damaged ? '汽车撞到大肥鱼！' : '大肥鱼冲刺闪过汽车！', damaged ? '生命 −' + car.damage + ' · 走位可躲' : '漂亮的鱼式闪避');
        }
      }
      s.cars = s.cars.filter(car => car.life > 0 && car.x > f.x - 1050);
      this.eventClock -= dt; s.nextEvent = Math.ceil(this.eventClock);
      if (this.eventClock <= 0) {
        const event = C.events[Math.floor(this.random() * C.events.length)]; event.apply(this); this.log(event.title); this.eventClock = 15;
      }
      if (s.wave >= C.bombers.unlockWave) {
        this.bomberClock -= dt;
        if (this.bomberClock <= 0) { this.spawnBomber(); this.bomberClock = C.bombers.spawnEvery; }
      }
      for (const bomber of s.bombers) {
        bomber.x -= bomber.speed * dt; bomber.life -= dt; bomber.dropClock -= dt;
        if (bomber.dropClock <= 0 && Math.abs(bomber.x - f.x) < 700) {
          this.dropBomb(bomber); bomber.dropClock = C.bombers.dropEvery * this.difficulty().fireRate;
        }
      }
      s.bombers = s.bombers.filter(bomber => bomber.life > 0 && bomber.x > f.x - 1100);
      if (s.wave >= C.humans.kobe.unlockWave) {
        this.kobeClock -= dt;
        if (this.kobeClock <= 0) { this.spawnKobe(); this.kobeClock = C.humans.kobe.spawnEvery; }
      }
      for (const h of s.humans) this.updateHuman(h, dt);
      s.humans = s.humans.filter(h => Math.abs(h.x - f.x) < 1350 && !(h.hp <= 0 && h.knock <= 0));
      for (const p of s.projectiles) {
        p.life -= dt;
        if (p.kind === 'bossStrike') {
          p.warning = Math.max(0, p.warning - dt);
          if (p.warning <= 0) {
            p.life = 0; this.burst(p.x, p.y - 40, p.color, 25);
            s.rings.push({ x: p.x, y: p.y - 30, radius: p.blast, color: p.color, life: .45, maxLife: .45 });
            if (distance(p, f) < p.blast) this.hurt(p.damage, 'projectile');
          }
          continue;
        }
        if (p.kind === 'bossCharge') {
          if (p.warning > 0) p.warning = Math.max(0, p.warning - dt);
          else {
            p.x += p.vx * dt;
            if (!p.hit && Math.abs(p.x - f.x) < 72 && Math.abs(p.y - f.y) < 48) {
              p.hit = true; this.hurt(p.damage, 'projectile'); this.burst(p.x, p.y - 50, '#ffbc74', 20);
            }
          }
          continue;
        }
        if (p.kind === 'bossBeam') {
          if (p.warning > 0) p.warning = Math.max(0, p.warning - dt);
          else {
            p.active -= dt;
            if (!p.hit && Math.abs(p.y - f.y) < 42) { p.hit = true; this.hurt(p.damage, 'projectile'); }
            if (p.active <= 0) p.life = 0;
          }
          continue;
        }
        if (p.kind === 'bomb') {
          if (p.warning > 0) p.warning = Math.max(0, p.warning - dt);
          else { p.x += (p.tx - p.x) * Math.min(1, dt * 3); p.y += C.bombers.fallSpeed * dt; }
          if (p.y >= p.ty || p.life <= 0) { p.x = p.tx; p.y = p.ty; p.life = 0; this.explodeBomb(p); }
          continue;
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const hit = distance(p, { x: f.x, y: f.y - 45 }) < 54;
        if (p.kind === 'rocket') {
          if (this.random() < .55) this.burst(p.x, p.y, '#e0b48c', 1);
          if (hit || p.life <= 0 || Math.hypot(p.x - p.tx, p.y - p.ty) < Math.hypot(p.vx, p.vy) * dt + 5) {
            p.life = 0; this.explodeRocket(p);
          }
        } else if (hit) {
          if (this.hurt(p.damage || 3, 'projectile') && p.kind === 'basketball') this.log('科比投篮命中！', '大肥鱼被篮球砸中 · 生命 −' + Math.round(p.damage));
          if (p.kind === 'basketball') this.burst(p.x, p.y, '#ee9e56', 12);
          p.life = 0;
        }
      }
      s.projectiles = s.projectiles.filter(p => p.life > 0);
      for (const laser of s.lasers) laser.life -= dt;
      s.lasers = s.lasers.filter(laser => laser.life > 0).slice(-32);
      for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 430 * dt; p.life -= dt; }
      s.particles = s.particles.filter(p => p.life > 0).slice(-400);
      for (const t of s.texts) { t.y -= 35 * dt; t.life -= dt; }
      s.texts = s.texts.filter(t => t.life > 0).slice(-64);
      for (const r of s.rings) r.life -= dt;
      s.rings = s.rings.filter(r => r.life > 0).slice(-48);
      if (f.hp <= 0) this.finish();
      else this.makeDraft();
    }
    updateHuman(h, dt) {
      const s = this.state, f = s.fish;
      h.step += dt * 11; h.spawn = Math.max(0, h.spawn - dt);
      if (h.knock > 0) {
        h.knock = Math.max(0, h.knock - dt); h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 540 * dt;
        if (h.y > 640) { h.y = 640; h.vy = -Math.abs(h.vy) * .3; h.vx *= .9; }
        return;
      }
      const d = distance(h, f), difficulty = this.difficulty(); h.flee = h.type === 'civilian' && d < 280;
      if (h.flee) {
        h.direction = h.x < f.x ? -1 : 1; h.x += h.direction * C.humans[h.type].speed * difficulty.speed * 1.5 * dt;
      } else if (h.type !== 'civilian' && d < (h.type === 'rocket' ? 680 : h.type === 'kobe' ? 600 : 480)) {
        h.direction = Math.sign(f.x - h.x) || 1;
        const desired = h.type === 'rocket' ? 360 : h.type === 'kobe' ? 320 : 270;
        if (d > desired) h.x += h.direction * C.humans[h.type].speed * difficulty.speed * dt;
        if (d < desired - 130) h.x -= h.direction * C.humans[h.type].speed * difficulty.speed * dt;
        h.shot -= dt;
        if (h.shot <= 0) {
          this.fireProjectile(h); h.shot = C.humans[h.type].fireEvery * difficulty.fireRate;
        }
      } else h.x += h.direction * 38 * difficulty.speed * dt;
      h.x = Math.max(s.worldMin - 300, h.x);
    }
    finish() {
      const s = this.state;
      s.running = false; s.draft = null;
      if (!s.reviveUsed) { s.revivePending = true; s.outcome = 'revive'; this.log('大肥鱼倒下了！', '关注主播可核验并使用本局唯一复活机会。'); return; }
      s.ended = true; s.outcome = 'lose';
      this.log('BOSS 挑战结束 · 大肥鱼变寿司！', '存活 ' + Math.floor(s.elapsed) + ' 秒 · 击败 ' + s.bossRank + ' 阶 BOSS · 拆楼 ' + s.destroyed + ' 栋');
    }
    revive() {
      const s = this.state;
      if (!s.revivePending || s.reviveUsed) return false;
      s.reviveUsed = true; s.revivePending = false; s.running = true; s.ended = false; s.outcome = null;
      s.fish.hp = Math.round(C.fish.maxHp * .65); s.fish.invincible = 3; s.fish.flight = 0;
      s.projectiles = []; s.cars = []; s.bombers = []; s.shake = .7;
      this.burst(s.fish.x, s.fish.y - 60, '#b7ffcb', 55);
      this.log('关注复活成功！', '恢复 65% 生命 · 3 秒无敌，本局复活机会已用完。'); this.sound('upgrade');
      return true;
    }
    declineRevive() {
      if (!this.state.revivePending) return false;
      this.state.revivePending = false; this.state.reviveUsed = true; this.finish(); return true;
    }
  }
  root.FishGame = FishGame;
  if (typeof module !== 'undefined') module.exports = FishGame;
})(typeof window !== 'undefined' ? window : globalThis);

