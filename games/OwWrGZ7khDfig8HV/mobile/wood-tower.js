(function (api) {
  "use strict";
  const SIZE = 200;
  const top = plank => plank.y + plank.height;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  class WoodTowerRun {
    constructor(random = Math.random) {
      this.random = random;
      this.pools = {};
      for (const tier of ["zako", "normal", "elite", "outOfSpec"]) {
        this.pools[tier] = api.ballRegistry.listByRosterType(tier);
      }
      this.planks = [{ x: 100, y: -10, width: 80, height: 10 }];
      this.radius = api.oldWoodMasterDefinition.stats.radius;
      this.x = 100;
      this.y = this.radius;
      this.floor = -32;
      this.lives = 3;
      this.kills = 0;
      this.score = 0;
      this.nailing = null;
      this.visuals = new api.VisualEffectSystem({
        invokeUpdate(effect, dt) { if (effect.update) effect.update({effect}, dt); }
      });
      const randomVisual = api.createVisualRandom();
      const spawnVisual = effect => this.visuals.spawn(effect, null, {towerFloor: this.floor});
      this.woodEffects = {
        spawnVisualEffect: spawnVisual,
        spawnParticleBurst: options => spawnVisual(api.createParticleBurst({...options, random: randomVisual}))
      };
      this.phase = "aim";
      this.message = "";
      this.objects = [];
      this.nextBand = 104;
      this.nextWall = 240 + this.random() * 55;
      this.populate();
      this.newPlank();
    }
    get latest() { return this.planks[this.planks.length - 1]; }
    between(min, max) { return min + (max - min) * this.random(); }
    newPlank() {
      const width = Math.round(this.between(api.OLD_WOOD_MASTER_PLANK_MIN_LENGTH, api.OLD_WOOD_MASTER_PLANK_MAX_LENGTH));
      const height = Math.round(this.between(api.OLD_WOOD_MASTER_PLANK_MIN_THICKNESS, api.OLD_WOOD_MASTER_PLANK_MAX_THICKNESS));
      const margin = Math.max(this.radius, width / 2);
      this.preview = { width, height, x: this.between(margin, SIZE - margin), y: top(this.latest) + 14 };
      const speed = 76 + 72 * this.score / (600 + this.score);
      this.velocity = (this.random() < 0.5 ? -1 : 1) * speed;
    }
    resident(x, y, difficulty) {
      const roll = this.random();
      let id;
      if (roll < 0.02 + 0.21 * difficulty) {
        id = api.riverFishing.pick(this.pools.outOfSpec, this.random).id;
      } else if (roll < 0.11 + 0.34 * difficulty) {
        id = api.riverFishing.pick(this.pools.elite, this.random).id;
      } else if (roll < 0.32 + 0.24 * difficulty) {
        id = api.riverFishing.rollMinionId(this.random() < 0.5 ? "zombie" : "demon", this.random);
      } else {
        const pool = this.random() < 0.43 ? this.pools.zako : this.pools.normal;
        id = api.riverFishing.pick(pool, this.random).id;
      }
      const d = api.ballRegistry.get(id);
      const radius = clamp(d.stats.radius, 9, 17);
      return {kind: "resident", id, name: d.name, color: d.color, radius, x: clamp(x, radius, SIZE - radius), y};
    }
    populate() {
      const horizon = top(this.latest) + 430;
      while (Math.min(this.nextBand, this.nextWall) <= horizon) {
        if (this.nextWall <= this.nextBand) {
          const y = this.nextWall;
          const difficulty = Math.min(1, y / 2200);
          // Even two small neighbours leave less than one carpenter's diameter free.
          for (let x = 20; x < SIZE; x += 40) this.objects.push(this.resident(x, y, difficulty));
          this.nextBand = Math.max(this.nextBand, y + 76);
          this.nextWall += this.between(370, 520) - 100 * difficulty;
          continue;
        }
        const y = this.nextBand;
        const d = Math.min(1, y / 2200);
        this.nextBand += this.between(100, 150) - 36 * d;
        if (this.nextWall - y < 66) continue;
        const roll = this.random();
        if (roll < 0.12) this.objects.push({kind: "heart", x: this.between(9, 191), y, radius: 7});
        else if (roll < 0.16 + 0.19 * d) this.objects.push({kind: "doom", x: this.between(25, 175), y, radius: 25});
        else this.objects.push(this.resident(this.between(13, 187), y, d));
      }
    }
    build() {
      if (this.phase !== "aim") return;
      this.elapsed = 0;
      this.phase = "drop";
      this.message = "";
    }
    finish(reason) {
      this.phase = "over";
      this.message = reason;
    }
    settleDuel(won) {
      if (this.phase !== "duel") return;
      if (won) this.kills++;
      else this.lives--;
      const name = this.opponent.name;
      this.opponent = null;
      if (!this.lives) { this.finish("最后一颗心用尽了"); return; }
      this.message = won ? "击败了" + name : "消耗一颗心复活，" + name + "离开了";
      this.phase = "resume";
    }
    climb(dt) {
      const jump = this.jump;
      const endTime = Math.min(jump.duration, this.elapsed + dt);
      const t = endTime / jump.duration;
      const nx = jump.x + (this.latest.x - jump.x) * t;
      const ny = jump.y + (top(this.latest) + this.radius - jump.y) * t + 4 * jump.arc * t * (1 - t);
      let contact = null, fraction = 1;
      for (const obj of this.objects) {
        const hit = api.firstSegmentCircleContact(this.x, this.y, nx, ny, obj.x, obj.y, obj.radius + this.radius);
        if (hit !== null && hit <= fraction) { fraction = hit; contact = obj; }
      }
      this.x += (nx - this.x) * fraction;
      this.y += (ny - this.y) * fraction;
      this.elapsed += (endTime - this.elapsed) * fraction;
      if (contact) {
        this.objects.splice(this.objects.indexOf(contact), 1);
        if (contact.kind === "resident") {
          this.opponent = contact;
          this.phase = "duel";
        } else if (contact.kind === "heart") {
          this.lives++;
          this.message = "拾到一颗心";
        } else if (--this.lives === 0) {
          this.finish("碰到了厄运球，最后一颗心用尽了");
        } else this.message = "碰到厄运球，失去一颗心";
        return;
      }
      if (endTime === jump.duration) {
        this.objects = this.objects.filter(obj => obj.y + obj.radius >= top(this.latest) - 45);
        this.planks = this.planks.filter(p => top(p) >= top(this.latest) - SIZE);
        this.populate();
        this.newPlank();
        this.phase = "aim";
      }
    }
    step(dt) {
      this.visuals.update(dt);
      const p = this.preview;
      if (this.phase === "aim") {
        p.x += this.velocity * dt;
        const margin = Math.max(this.radius, p.width / 2);
        const edge = clamp(p.x, margin, SIZE - margin);
        if (edge !== p.x) { p.x = 2 * edge - p.x; this.velocity *= -1; }
      } else if (this.phase === "drop") {
        this.elapsed += dt;
        p.y = top(this.latest) + 14 - 260 * this.elapsed * this.elapsed;
        if (p.y <= top(this.latest)) {
          this.elapsed = 0;
          if (Math.abs(p.x - this.latest.x) > (p.width + this.latest.width) / 2) {
            this.phase = "fall";
            this.fallStart = this.y;
            this.fallX = this.x;
            this.message = "木板搭空了";
          } else {
            p.y = top(this.latest);
            // During nailing the camera stays anchored to the supporting plank.
            // Native effects use downward-positive coordinates in that 200-unit view.
            const spec = { x: p.x, y: SIZE + this.floor - p.y - p.height / 2,
              angle: 0, length: p.width, width: p.height, normalX: 0, normalY: -1,
              wallSide: 1, grainSeed: p.y };
            const body = { x: this.x, y: SIZE + this.floor - this.y, radius: this.radius };
            const dx = spec.x - body.x, dy = spec.y - body.y;
            const distance = Math.hypot(dx, dy);
            const frame = {normalX: distance ? -dx / distance : 0,
              normalY: distance ? -dy / distance : 1, arena: api.createArenaGeometry(SIZE)};
            this.nailing = {spec, body, frame, elapsed: 0, strikes: 0,
              duration: api.OLD_WOOD_MASTER_NAIL_DURATION};
            this.nailing.preview = api.createOldWoodMasterPlankPreview(spec, this.nailing);
            this.phase = "nail";
          }
        }
      } else if (this.phase === "nail") {
        const work = this.nailing;
        work.elapsed = Math.min(work.duration, work.elapsed + dt);
        const beats = api.OLD_WOOD_MASTER_STRIKE_FRACTIONS;
        while (work.strikes < beats.length && work.elapsed + 1e-9 >= work.duration * beats[work.strikes]) {
          api.spawnOldWoodMasterNailStrike(this.woodEffects, work.body, work, work.strikes++);
        }
        if (work.elapsed + 1e-9 >= work.duration) {
          api.spawnOldWoodMasterSettle(this.woodEffects, work.spec);
          this.planks.push(p);
          this.preview = null;
          this.score = top(p);
          this.jump = { x: this.x, y: this.y, duration: 0.38 + p.height / 300, arc: 10 + p.height / 3 };
          this.nailing = null;
          this.phase = "climb";
        }
      } else if (this.phase === "climb") this.climb(dt);
      else if (this.phase === "fall") {
        this.elapsed += dt;
        this.x = this.fallX + (p.x - this.fallX) * Math.min(1, this.elapsed * 3);
        this.y = this.fallStart + 70 * this.elapsed - 270 * this.elapsed * this.elapsed;
        p.y -= 480 * this.elapsed * dt;
        if (this.y + this.radius < this.floor) this.finish("木板搭空，老木师跌下了塔");
      }
      if (this.phase !== "fall" && this.phase !== "over" && this.phase !== "nail") {
        const target = top(this.latest) - 32;
        this.floor += (target - this.floor) * Math.min(1, dt * 6);
      }
    }
  }
  api.WoodTowerRun = WoodTowerRun;
})(globalThis.BallBattle);
