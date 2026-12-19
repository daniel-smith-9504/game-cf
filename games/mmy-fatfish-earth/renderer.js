// 256×144 低分辨率像素画布，最近邻放大；中文文字单独绘制。
(function (root) {
  const C = root.FishConfig, P = root.FishSprites, GRID = 5;
  const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  class FishRenderer {
    constructor(canvas, createCanvas = (w, h) => { const el = document.createElement('canvas'); el.width = w; el.height = h; return el; }) {
      this.canvas = canvas; this.output = canvas.getContext('2d'); this.makeCanvas = createCanvas;
      this.buffer = createCanvas(256, 144); this.ctx = this.buffer.getContext('2d');
      this.camera = 0; this.cam = 0; this.labels = []; this.spriteCache = new Map(); this.deathClock = 0;
      this.characterFrames = null;
      this.bossImages = {};
      if (typeof Image !== 'undefined') for (const stage of C.boss.stages) for (const member of stage.members) {
        const image = new Image(); image.onload = () => { this.bossImages[member.id] = image; };
        image.src = root.FishEmbeddedImages?.[member.image] || 'assets/bosses/' + member.image;
      }
      if (typeof Image !== 'undefined' && root.FatFishAsset) {
        const image = new Image();
        image.onload = () => this.setCharacterImage(image);
        image.src = root.FatFishAsset.source;
      }
    }
    setCharacterImage(image) {
      const asset = root.FatFishAsset;
      if (!asset) return;
      const colors = asset.palette.map(hex => [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
      const frames = {};
      for (const [direction, clips] of Object.entries(asset.frames)) {
        frames[direction] = clips.map(([sx,sy,sw,sh,footX]) => {
          const frame = this.makeCanvas(asset.frameWidth, asset.frameHeight), c = frame.getContext('2d');
          const height = asset.pixelHeight, ratio = height / sh, width = Math.round(sw * ratio);
          c.imageSmoothingEnabled = false;
          c.drawImage(image, sx, sy, sw, sh, Math.round(asset.frameWidth / 2 - footX * ratio), asset.frameHeight - height, width, height);
          const pixels = c.getImageData(0, 0, frame.width, frame.height);
          for (let i = 0; i < pixels.data.length; i += 4) {
            const d = pixels.data;
            if (d[i+3] < 112) { d[i+3] = 0; continue; }
            let best = colors[0], score = Infinity;
            for (const color of colors) {
              const delta = (d[i]-color[0]) ** 2 + (d[i+1]-color[1]) ** 2 + (d[i+2]-color[2]) ** 2;
              if (delta < score) { score = delta; best = color; }
            }
            d[i] = best[0]; d[i+1] = best[1]; d[i+2] = best[2]; d[i+3] = 255;
          }
          c.putImageData(pixels, 0, 0);
          return { image: frame };
        });
      }
      this.characterFrames = frames;
    }
    rect(x, y, w, h, color, outline = null) {
      const c = this.ctx; x = Math.round(x / GRID) * GRID; y = Math.round(y / GRID) * GRID;
      w = Math.max(GRID, Math.round(w / GRID) * GRID); h = Math.max(GRID, Math.round(h / GRID) * GRID);
      c.fillStyle = outline || color; c.fillRect(x, y, w, h);
      if (outline && w > GRID * 2 && h > GRID * 2) { c.fillStyle = color; c.fillRect(x + GRID, y + GRID, w - GRID * 2, h - GRID * 2); }
    }
    oval(x, y, rx, ry, color) {
      const c = this.ctx; c.fillStyle = color;
      const r = Math.max(1, Math.round(ry / GRID)), cx = Math.round(x / GRID), cy = Math.round(y / GRID);
      for (let dy = -r; dy <= r; dy++) {
        const width = Math.floor(rx / GRID * Math.sqrt(Math.max(0, 1 - (dy / (r + .3)) ** 2)));
        c.fillRect((cx - width) * GRID, (cy + dy) * GRID, (width * 2 + 1) * GRID, GRID);
      }
    }
    line(points, color, width = GRID) {
      for (let i = 1; i < points.length; i++) {
        let x = Math.round(points[i - 1][0] / GRID), y = Math.round(points[i - 1][1] / GRID);
        const tx = Math.round(points[i][0] / GRID), ty = Math.round(points[i][1] / GRID);
        const dx = Math.abs(tx - x), dy = -Math.abs(ty - y), sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
        let error = dx + dy;
        while (true) {
          this.rect(x * GRID, y * GRID, width, width, color);
          if (x === tx && y === ty) break;
          const twice = error * 2; if (twice >= dy) { error += dy; x += sx; } if (twice <= dx) { error += dx; y += sy; }
        }
      }
    }
    star(x, y, color, size = GRID) { this.rect(x - size, y, size * 3, size, color); this.rect(x, y - size, size, size * 3, color); }
    label(text, x, y, size = 18, color = '#263d53', align = 'center', outline = false, world = true) {
      this.labels.push({ text, x: Math.round(x - (world ? this.cam : 0)), y: Math.round(y), size, color, align, outline });
    }
    sprite(data, x, y, flip = false, rotation = 0) {
      let image = data.image || this.spriteCache.get(data);
      if (!image) {
        image = this.makeCanvas(data.rows[0].length, data.rows.length); const c = image.getContext('2d');
        data.rows.forEach((row, y) => [...row].forEach((cell, x) => { if (data.palette[cell]) { c.fillStyle = data.palette[cell]; c.fillRect(x, y, 1, 1); } }));
        this.spriteCache.set(data, image);
      }
      const c = this.ctx; c.save(); c.translate(Math.round(x / GRID) * GRID, Math.round(y / GRID) * GRID);
      if (rotation) c.rotate(rotation); if (flip) c.scale(-1, 1);
      c.drawImage(image, -image.width * GRID / 2, -image.height * GRID, image.width * GRID, image.height * GRID); c.restore();
    }
    draw(s, dt = 1 / 60) {
      const c = this.ctx, f = s.fish;
      this.deathClock = s.ended ? Math.min(4, this.deathClock + Math.max(0, dt)) : 0;
      const target = Math.max(0, f.x - 430);
      this.camera += (target - this.camera) * Math.min(1, dt * 6); this.cam = Math.round(this.camera / GRID) * GRID; this.labels = [];
      c.save(); c.setTransform(1 / GRID, 0, 0, 1 / GRID, 0, 0); c.imageSmoothingEnabled = false;
      this.rect(0, 0, 1280, 720, '#91d5e4'); this.rect(0, 256, 1280, 174, '#b8e1d9');
      const sunX = ((1080 - this.cam * .05 + 300) % 1700 + 1700) % 1700 - 300;
      this.oval(sunX, 128, 56, 56, '#f9d985'); this.oval(sunX - 8, 120, 44, 44, '#ffebae');
      for (let i = 0; i < 8; i++) {
        const x = ((i * 290 - this.cam * .14 + s.elapsed * 2) % 1620 + 1620) % 1620 - 170, y = 132 + i % 3 * 44;
        this.rect(x - 56, y, 116, 16, '#f1f0d6'); this.rect(x - 40, y - 12, 80, 28, '#faf5db'); this.rect(x - 20, y - 24, 36, 36, '#faf5db');
      }
      for (let i = -2; i < 20; i++) {
        const x = i * 132 - (this.cam * .28) % 132, h = 92 + ((i * 79 + 300) % 140);
        this.rect(x, 430 - h, 108, h, ['#82b0be', '#91bfbe', '#9dc7c9'][Math.abs(i) % 3]);
        this.rect(x + 12, 418 - h, 80, 12, '#82b0be');
        for (let y = 448 - h; y < 414; y += 32) for (let k = 0; k < 3; k++) this.rect(x + 16 + k * 28, y, 12, 16, '#bce0d2');
      }
      this.rect(0, 430, 1280, 44, '#7eb599'); this.rect(0, 472, 1280, 28, '#d5c998'); this.rect(0, 500, 1280, 220, '#546b82'); this.rect(0, 500, 1280, 8, '#364a62');
      for (let x = -this.cam % 140; x < 1280; x += 140) this.rect(x, 616, 72, 8, '#e8d89b');
      for (let x = -this.cam % 96; x < 1280; x += 96) this.rect(x, 476, 4, 20, '#a5aa8e');
      for (let i = 0; i < 38; i++) this.rect((i * 173 - this.cam) % 1280, 524 + i * 37 % 182, 8, 4, '#647a8e');
      const shake = s.shake > 0 ? Math.round(Math.sin(s.elapsed * 100) * s.shake * 4) * GRID : 0;
      c.translate(-this.cam + shake, 0);
      for (const b of s.buildings) if (b.x + b.w > this.cam - 100 && b.x < this.cam + 1380) this.building(b);
      for (let x = Math.floor((this.cam - 260) / 740) * 740 + 260; x < this.cam + 1400; x += 740) {
        this.rect(x, 360, 8, 132, '#304a60'); this.rect(x, 356, 48, 8, '#304a60'); this.rect(x + 24, 364, 32, 12, '#fae0a0', '#304a60');
        this.rect(x + 190, 444, 40, 28, '#345b57', '#293e4e'); this.rect(x + 182, 436, 56, 12, '#497e63'); this.rect(x + 194, 428, 12, 12, '#7fa66b'); this.rect(x + 218, 432, 12, 8, '#a5bf7a');
      }
      if (s.ended) { this.labels = []; c.globalAlpha = .38; this.rect(this.cam, 0, 1280, 720, '#142a43'); c.globalAlpha = 1; }
      if (!s.ended) for (const bomber of s.bombers) if (Math.abs(bomber.x - this.cam - 640) < 850) this.bomber(bomber, s);
      if (!s.ended) for (const bomb of s.projectiles) if (bomb.kind === 'bomb') this.bombTarget(bomb, s);
      if (!s.ended) for (const p of s.projectiles) if (p.kind.startsWith('boss') && p.kind !== 'bossOrb') this.bossWarning(p);
      if (!s.ended) for (const food of s.oceanFish) if (Math.abs(food.x - this.cam - 640) < 760) this.oceanFish(food, s);
      if (!s.ended) for (const car of s.cars) if (car.warning > 0 && Math.abs(car.x - this.cam - 640) < 1000) this.carWarning(car, f);
      const entities = s.ended ? [{ y: f.y, fish: true }] : [...s.humans.map(h => ({ y: h.y, human: h })), ...s.cars.map(car => ({ y: car.y, car })), ...s.bosses.filter(b => b.hp > 0).map(boss => ({ y: boss.y, boss })), { y: f.y, fish: true }].sort((a, b) => a.y - b.y);
      for (const e of entities) {
        if (e.fish) { if (s.ended) this.sushiDeath(f); else this.fish(f, s); }
        else if (e.car && Math.abs(e.car.x - this.cam - 640) < 850) this.car(e.car, s);
        else if (e.human && Math.abs(e.human.x - this.cam - 640) < 800) this.human(e.human, s);
        else if (e.boss && Math.abs(e.boss.x - this.cam - 640) < 900) this.boss(e.boss, s);
      }
      for (const p of s.ended ? [] : s.projectiles) {
        if (p.kind === 'bossStrike' || p.kind === 'bossBeam') continue;
        if (p.kind === 'bossCharge') {
          if (p.warning <= 0) { this.oval(p.x, p.y - 55, 48, 42, '#f5a461'); this.star(p.x - Math.sign(p.vx) * 48, p.y - 55, '#ffe39c', 8); }
        } else if (p.kind === 'bossOrb') {
          this.oval(p.x, p.y, 16, 16, p.color); this.star(p.x, p.y, '#fff3c9', 5);
        } else if (p.kind === 'basketball') {
          this.oval(p.x, p.y, 16, 16, '#f1a251');
          this.line([[p.x - 12, p.y], [p.x + 12, p.y]], '#663c3f');
          this.line([[p.x, p.y - 12], [p.x, p.y + 12]], '#663c3f');
        } else if (p.kind === 'bomb') {
          this.rect(p.x - 14, p.y - 19, 28, 34, '#41465b', '#202d42');
          this.rect(p.x - 9, p.y - 25, 18, 10, '#e9a368');
          this.rect(p.x - 5, p.y + 8, 10, 12, '#edc077');
          this.rect(p.x - 18, p.y - 6, 8, 12, '#303b50'); this.rect(p.x + 10, p.y - 6, 8, 12, '#303b50');
        } else if (p.kind === 'rocket') {
          c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx));
          this.rect(-28, -6, 14, 12, '#ffca66'); this.rect(-20, -4, 9, 8, '#fff0aa');
          this.rect(-16, -6, 30, 12, '#51677d', '#25374e');
          this.rect(-10, -12, 9, 7, '#25374e'); this.rect(-10, 6, 9, 7, '#25374e');
          this.rect(14, -6, 9, 12, '#ef725c', '#923e50'); c.restore();
        } else { this.rect(p.x - 8, p.y - 8, 16, 12, '#ffebae', '#5f5164'); this.rect(p.x - 4, p.y - 4, 8, 4, '#c4936d'); }
      }
      if (!s.ended) for (const laser of s.lasers) {
        c.globalAlpha = Math.min(1, laser.life * 5);
        this.line([[laser.x1, laser.y1], [laser.x2, laser.y2]], laser.color || '#55bbdb', 19);
        this.line([[laser.x1, laser.y1], [laser.x2, laser.y2]], '#fff9e5', 7);
        this.star(laser.x2, laser.y2, '#fff7c2', 8);
      }
      c.globalAlpha = 1;
      for (const ring of s.ended ? [] : s.rings) {
        const progress = 1 - ring.life / ring.maxLife, rx = 16 + ring.radius * progress, ry = rx * .6;
        c.globalAlpha = 1 - progress;
        this.line([[ring.x - rx, ring.y - ry / 2], [ring.x - rx / 2, ring.y - ry], [ring.x + rx / 2, ring.y - ry], [ring.x + rx, ring.y - ry / 2], [ring.x + rx, ring.y + ry / 2], [ring.x + rx / 2, ring.y + ry], [ring.x - rx / 2, ring.y + ry], [ring.x - rx, ring.y + ry / 2], [ring.x - rx, ring.y - ry / 2]], ring.color, 8);
      }
      c.globalAlpha = 1;
      for (const p of s.ended ? [] : s.particles) { c.globalAlpha = Math.min(1, p.life * 2); this.rect(p.x, p.y, p.size, p.size, p.color); }
      c.globalAlpha = 1;
      if (!s.ended) for (const t of s.texts) this.label(t.text, t.x, t.y, 20, t.color, 'center', true);
      c.restore();
      this.output.imageSmoothingEnabled = false; this.output.clearRect(0, 0, 1280, 720); this.output.drawImage(this.buffer, 0, 0, 1280, 720);
      if (s.flash > 0) { this.output.fillStyle = '#c4b0ec66'; this.output.fillRect(0, 0, 1280, 720); }
      if (!s.ended) this.drawMinimap(s);
      if (!s.ended && s.combo >= 2) { this.label(s.combo + ' 连击!', 1210, 210, 32, '#ffdf88', 'right', true, false); this.label('城市：听我说谢谢你', 1210, 246, 14, '#fff0d4', 'right', true, false); }
      if (s.paused) { this.output.fillStyle = '#142c49bb'; this.output.fillRect(0, 0, 1280, 720); this.label('鱼先歇会儿 · 已暂停', 640, 340, 36, '#fff0c2', 'center', false, false); }
      this.drawLabels();
    }
    building(b) {
      const x = Math.round(b.x / GRID) * GRID, y = b.y, w = b.w, h = b.height;
      if (b.hp <= 0) {
        for (let i = 0; i < 12; i++) { this.rect(x + i * 16, y - 16 - i * 17 % 32, 28, 32 + i * 17 % 20, b.color, '#34475e'); this.rect(x + i * 16 + 4, y - 12 - i * 17 % 32, 12, 8, '#d3c9aa'); }
        this.label('已拆迁', x + w / 2, y - 24, 16, '#ffe6a0', 'center', true);
        if (b.collapsed >= 1) return;
      }
      const collapse = b.hp <= 0 ? b.collapsed : 0;
      const top = y - h * (1 - collapse * .9), height = y - top;
      this.rect(x + 8, top + 8, w, height, '#3a5564');
      this.rect(x, top, w, height, b.hitFlash > 0 ? '#fff0cb' : b.color, '#263e58');
      this.rect(x + w - 20, top + 4, 16, height - 4, '#42516a44');
      this.rect(x - 8, top - 8, w + 16, 16, '#dfcf9e', '#263e58');
      if (collapse > 0) return;
      this.rect(x + 28, top - 28, 48, 20, '#8e9f9e', '#34475e'); this.rect(x + 36, top - 24, 32, 4, '#c4cbbb');
      this.line([[x + w - 36, top - 8], [x + w - 36, top - 40]], '#34475e', 4);
      this.rect(x + w - 44, top - 36, 20, 4, '#34475e');
      for (let wy = top + 24; wy < y - 88; wy += 40) for (let wx = x + 20; wx < x + w - 28; wx += 40) {
        this.rect(wx, wy, 24, 28, '#9ecacb', '#365471'); this.rect(wx + 4, wy + 4, 16, 12, '#c3e9d3'); this.rect(wx + 8, wy + 8, 4, 8, '#e9f4cc');
        this.rect(wx, wy + 28, 28, 4, '#56778a');
      }
      this.rect(x + w / 2 - 24, y - 52, 48, 52, '#28445a', '#21364f'); this.rect(x + w / 2 - 16, y - 44, 12, 32, '#75b8c7'); this.rect(x + w / 2 + 8, y - 24, 4, 4, '#edcb82');
      this.rect(x + 8, y - 88, w - 16, 36, '#f7d993', '#263e58'); this.label(b.name, x + w / 2, y - 70, 17, '#29465b');
      if (b.hp < b.maxHp && b.hp > 0) {
        this.line([[x + 56, top], [x + 68, top + 32], [x + 52, top + 48], [x + 80, top + 76]], '#34475e');
        this.rect(x + w / 2 - 68, top - 64, 136, 12, '#263e58'); this.rect(x + w / 2 - 64, top - 60, 128 * b.hp / b.maxHp, 4, '#f5b76d');
      }
    }
    bossWarning(p) {
      const c = this.ctx;
      if (p.kind === 'bossStrike') {
        c.save(); c.globalAlpha = .28 + Math.sin(p.warning * 26) * .1;
        this.oval(p.x, p.y - 15, p.blast, 34, p.color); c.restore();
        this.star(p.x, p.y - 25, '#fff0b5', 10);
      } else if (p.kind === 'bossCharge') {
        if (p.warning > 0) { c.save(); c.globalAlpha = .32; this.rect(this.cam, p.y - 88, 1280, 110, p.color); c.restore(); }
      } else if (p.kind === 'bossBeam') {
        c.save(); c.globalAlpha = p.warning > 0 ? .25 : .8;
        this.rect(this.cam, p.y - 95, 1280, 95, p.warning > 0 ? '#ffe58e' : '#fff4b4');
        c.restore();
      }
    }
    boss(b, s) {
      const c = this.ctx, x = Math.round(b.x / GRID) * GRID, y = Math.round(b.y / GRID) * GRID;
      this.oval(x, y + 3, 67, 9, '#26374d88');
      this.oval(x, y - 84, 86, 86, b.flash > 0 ? '#fff5c9' : '#243c55');
      this.oval(x, y - 84, 80, 80, '#f1d3a7');
      const image = this.bossImages[b.key];
      if (image) {
        c.save(); c.beginPath(); c.arc(x, y - 84, 77, 0, Math.PI * 2); c.clip();
        c.imageSmoothingEnabled = false;
        if (b.crop) c.drawImage(image, ...b.crop, x - 77, y - 161, 154, 154);
        else c.drawImage(image, x - 77, y - 161, 154, 154);
        c.restore();
      } else {
        this.rect(x - 18, y - 110, 36, 50, '#e9a66b', '#263d54');
        this.rect(x - 12, y - 100, 8, 8, '#263d54'); this.rect(x + 4, y - 100, 8, 8, '#263d54');
      }
      if (b.burn > 0) for (let i = 0; i < 3; i++) this.star(x + Math.sin(b.phase * 7 + i * 2) * 58, y - 95 + Math.cos(b.phase * 8 + i) * 30, '#ffa260', 7);
      if (b.stun > 0) this.label('泡泡定身', x, y - 212, 16, '#9ef7ed', 'center', true);
      else if (b.windup > 0) { this.star(x, y - 194, '#ffdc7c', 9); this.label('蓄力！', x, y - 215, 16, '#ffe59c', 'center', true); }
      this.rect(x - 59, y - 189, 118, 11, '#243b53');
      this.rect(x - 55, y - 185, 110 * Math.max(0, b.hp) / b.maxHp, 5, '#f19468');
      this.label(b.name, x, y - 239, 17, '#fff0b5', 'center', true);
    }
    human(h, s) {
      this.oval(h.x, Math.max(520, h.y) + 4, 16, 4, '#263e5c66');
      const hit = h.knock > 0, frame = Math.floor(h.step * 1.4) % 2;
      const rotation = hit ? Math.floor((1.2 - h.knock) * 5) * Math.PI / 2 * Math.sign(h.vx) : 0;
      this.sprite(P.humans[h.type][hit ? 2 : frame], h.x + (h.type === 'rocket' ? 10 : 0), h.y + 4, h.direction < 0, rotation);
      if (!hit && h.maxHp > 1) {
        this.rect(h.x - 26, h.y - 106, 52, 9, '#263c52');
        this.rect(h.x - 21, h.y - 104, 42 * Math.max(0, h.hp) / h.maxHp, 5, h.type === 'rocket' ? '#e6ab69' : '#b5d68a');
      }
      if (!hit && h.type === 'rocket' && h.shot < .65 && distance2(h, s.fish) < 700 * 700) {
        this.star(h.x, h.y - 123, '#ffcc79');
        this.label('火箭蓄力！', h.x, h.y - 144, 13, '#ffdd99', 'center', true);
      }
      if (!hit && h.type === 'kobe') {
        this.label('科比 · 24', h.x, h.y - 137, 17, '#ffe096', 'center', true);
        if (h.shot < .45) this.star(h.x + h.direction * 54, h.y - 81, '#ffcb7d', 7);
      }
      if (h.flee && !hit) { this.rect(h.x - 4, h.y - 92, 8, 16, '#ffe096', '#34405a'); this.rect(h.x - 4, h.y - 68, 8, 8, '#ffe096'); }
      if (hit) for (let i = 0; i < 3; i++) this.star(h.x + Math.cos(s.elapsed * 8 + i * 2) * 24, h.y - 76 + Math.sin(s.elapsed * 8 + i * 2) * 8, '#ffe193');
    }
    oceanFish(food, s) {
      const bob = Math.round(Math.sin(s.elapsed * 5 + food.phase)) * GRID;
      this.oval(food.x, food.y + 2, 54, 10, '#4cbabc');
      this.oval(food.x, food.y - 5, 42, 6, '#a3efdb');
      this.sprite(P.oceanFish[Math.floor(s.elapsed * 6 + food.phase) % 2], food.x, food.y - 12 + bob);
      this.rect(food.x - 29, food.y - 73 + bob, 9, 9, '#b8f5e3');
      this.rect(food.x + 29, food.y - 92 + bob, 9, 9, '#b8f5e3');
      this.label(s.fish.hp < C.fish.maxHp ? '海洋鱼 +24HP' : '海洋鱼', food.x, food.y - 105 + bob, 16, '#baffd9', 'center', true);
    }
    carWarning(car, fish) {
      const c = this.ctx;
      c.save(); c.globalAlpha = .23 + Math.sin(this.deathClock * 20 + car.warning * 18) * .1;
      this.rect(this.cam, car.y - 52, 1280, 100, '#ffc47b'); c.restore();
      for (let x = this.cam + 40; x < this.cam + 1280; x += 110) this.rect(x, car.y + 36, 55, 8, '#ffd386');
      this.label('汽车来袭！上下走位躲开', fish.x + 140, car.y - 96, 18, '#ffe6a1', 'center', true);
    }
    car(car, s) {
      const x = car.x, y = car.y, shake = car.warning > 0 ? 0 : Math.round(Math.sin(s.elapsed * 30)) * GRID;
      this.oval(x, y + 4, 78, 10, '#23374f88');
      this.rect(x - 78, y - 57 + shake, 156, 43, car.color, '#263c55');
      this.rect(x - 43, y - 84 + shake, 92, 30, car.color, '#263c55');
      this.rect(x - 35, y - 78 + shake, 36, 20, '#a4d5d2', '#335a6c');
      this.rect(x + 8, y - 78 + shake, 32, 20, '#a4d5d2', '#335a6c');
      this.rect(x - 25, y - 73 + shake, 10, 10, '#f4c996');
      this.rect(x - 31, y - 78 + shake, 14, 6, '#304559');
      this.rect(x - 82, y - 47 + shake, 13, 18, '#fff2ad', '#263c55');
      this.rect(x + 66, y - 42 + shake, 15, 13, '#e77968', '#263c55');
      this.rect(x - 53, y - 21 + shake, 28, 27, '#263849'); this.rect(x + 31, y - 21 + shake, 28, 27, '#263849');
      this.rect(x - 46, y - 16 + shake, 14, 15, '#a0aeb1'); this.rect(x + 38, y - 16 + shake, 14, 15, '#a0aeb1');
      if (car.warning > 0) this.label('滴！滴！', x, y - 109, 17, '#ffedab', 'center', true);
      else { this.rect(x + 81, y - 25, 18, 8, '#c9d1bb'); this.rect(x + 109, y - 30, 13, 7, '#b8c7b5'); }
    }
    bomber(bomber, s) {
      const x = bomber.x, y = bomber.y + Math.sin(s.elapsed * 5) * 3;
      this.rect(x - 75, y - 16, 155, 32, '#788fa1', '#253b52');
      this.rect(x - 96, y - 10, 24, 20, '#d6a47d', '#253b52');
      this.rect(x - 58, y - 23, 38, 16, '#b4d7db', '#253b52');
      this.rect(x + 55, y - 44, 22, 29, '#839cab', '#253b52');
      this.rect(x - 22, y - 31, 85, 17, '#a5b5b0', '#253b52');
      this.rect(x - 16, y + 13, 68, 21, '#5f758a', '#253b52');
      this.rect(x - 90, y - 39, 7, 78, '#e6d7b4');
      this.rect(x - 4, y - 3, 11, 8, '#ffe7a0'); this.rect(x + 25, y - 3, 11, 8, '#ffe7a0');
      this.label('人类轰炸机', x, y - 70, 17, '#fff0bc', 'center', true);
    }
    bombTarget(bomb, s) {
      const x = bomb.tx, y = bomb.ty + 45, pulse = Math.sin(s.elapsed * 12) > 0;
      const c = this.ctx; c.save(); c.globalAlpha = pulse ? .24 : .14;
      this.oval(x, y, bomb.blast, bomb.blast, '#f3a266'); c.restore();
      this.line([[x - 85, y], [x - 45, y]], '#ffdc94', 7);
      this.line([[x + 45, y], [x + 85, y]], '#ffdc94', 7);
      this.line([[x, y - 32], [x, y - 13]], '#ffdc94', 7);
      this.line([[x, y + 13], [x, y + 32]], '#ffdc94', 7);
    }
    sushiDeath(f) {
      const t = this.deathClock, x = f.x, y = f.y, c = this.ctx;
      this.oval(x, y + 4, 86, 12, '#243d5a88');
      if (t < 1.15) {
        const frames = this.characterFrames?.down;
        if (frames) {
          c.save(); c.translate(x, y); c.rotate(Math.sin(t * 17) * Math.min(.42, t * .5));
          const scale = t < .6 ? 1 : Math.max(.14, 1 - (t - .6) * 1.55);
          c.scale(scale, scale); this.sprite(frames[1], 0, 0); c.restore();
        }
        for (let i = 0; i < 4; i++) this.star(x + Math.cos(t * 8 + i * 1.57) * 105, y - 105 + Math.sin(t * 8 + i * 1.57) * 48, '#ffdc88', 8);
        this.label('我怎么变成寿司了？！', x, y - 253, 19, '#fff0bc', 'center', true);
        return;
      }
      if (t < 1.65) {
        for (let i = 0; i < 7; i++) this.oval(x + Math.cos(i * 2.4) * (30 + t * 42), y - 85 + Math.sin(i * 2.4) * 35, 20, 20, i % 2 ? '#fff3d9' : '#b2e5db');
      }
      const drop = Math.max(0, 1.9 - t) * 110;
      this.oval(x, y - 4, 105, 17, '#d5dfd1'); this.rect(x - 94, y - 17, 188, 22, '#e6e5d2', '#385069');
      this.rect(x - 73, y - 69 - drop, 146, 56, '#fff4df', '#31495c');
      this.rect(x - 65, y - 64 - drop, 130, 10, '#e7dec6');
      for (let i = 0; i < 11; i++) this.rect(x - 58 + i * 11, y - 37 - drop + i % 2 * 7, 6, 5, '#d6d4bd');
      this.rect(x - 78, y - 103 - drop, 156, 40, '#f29a90', '#713f5b');
      this.rect(x - 70, y - 95 - drop, 140, 12, '#ffb7a4');
      this.rect(x - 17, y - 102 - drop, 34, 90, '#263f54');
      this.rect(x - 11, y - 98 - drop, 22, 82, '#3b665e');
      this.rect(x - 48, y - 85 - drop, 9, 9, '#263e55'); this.rect(x + 39, y - 85 - drop, 9, 9, '#263e55');
      this.rect(x - 7, y - 73 - drop, 14, 5, '#263e55');
      if (t > 1.65) {
        this.line([[x + 112, y - 210 + drop], [x + 21, y - 111 - drop]], '#6a4b53', 9);
        this.line([[x + 140, y - 203 + drop], [x + 36, y - 107 - drop]], '#9d755f', 9);
      }
      this.label('今日限定 · 大肥鱼寿司', x, y - 215 - drop, 22, '#fff0bc', 'center', true);
    }
    fish(f, s) {
      const hover = f.flight > 0 ? 92 + Math.sin(s.elapsed * 9) * 9 : 0;
      const bob = f.moving && f.flight <= 0 ? Math.floor(Math.sin(s.elapsed * 13)) * GRID : 0;
      this.oval(f.x, f.y + 4, 84, 12, '#243d5a88');
      const c = this.ctx; c.save();
      if (f.invincible > 0 && Math.floor(s.elapsed * 22) % 2) c.globalAlpha = .55;
      const direction = f.direction || 'down';
      const frames = this.characterFrames?.[direction];
      if (frames) {
        const sequence = frames.length === 2 ? [0,1,0,1] : [0,1,2,1];
        const step = f.moving || f.attack > 0 ? Math.floor(s.elapsed * (f.attack > 0 ? 13 : 8)) : 1;
        this.sprite(frames[sequence[step % sequence.length]], f.x + (f.attack > 0 ? f.facing * 10 : 0), f.y + bob - hover);
      } else this.label('大肥鱼入场…', f.x, f.y - 90, 18, '#fff0cc', 'center', true);
      c.restore();
      if (f.flight > 0) {
        this.star(f.x - 78, f.y - hover - 90, '#b8faff', 8);
        this.star(f.x + 82, f.y - hover - 130, '#e7fbff', 6);
        this.rect(f.x - 25, f.y - 9, 12, 17, '#a5f3ec');
        this.rect(f.x + 15, f.y - 16, 12, 25, '#b8f5ea');
        this.label('激光飞行 ' + Math.ceil(f.flight) + 's', f.x, f.y - hover - 213, 16, '#c9fff1', 'center', true);
      }
      if (f.attack > 0) { this.star(f.x + f.facing * 100, f.y - 88, '#fff0b0', 10); this.star(f.x + f.facing * 120, f.y - 110, '#f4b78d', GRID); }
      if (f.frenzy > 0) { this.star(f.x - 76, f.y - 160, '#fff0b0', 8); this.label('加饭加速 ↑', f.x, f.y - 216 + bob, 16, '#ffe095', 'center', true); }
      if (f.speechTime > 0) {
        const width = f.speech.length * 16 + 28;
        this.rect(f.x - width / 2, f.y - 264 - hover, width, 36, '#fff0cc', '#263e58');
        this.rect(f.x + 16, f.y - 232 - hover, 12, 12, '#263e58'); this.rect(f.x + 16, f.y - 232 - hover, 8, 8, '#fff0cc');
        this.label(f.speech, f.x, f.y - 246 - hover, 16, '#29465b');
      }
    }
    drawMinimap(s) {
      const c = this.output, x = 455, y = 680, w = 370, left = Math.max(90, s.fish.x - 780), span = 1560;
      c.fillStyle = '#182d49'; c.fillRect(x - 16, y - 16, w + 32, 32); c.fillStyle = '#7893a0'; c.fillRect(x, y, w, 4);
      for (const b of s.buildings) if (b.x >= left && b.x < left + span) {
        c.fillStyle = b.hp > 0 ? '#b8d3bc' : '#d97b6b'; c.fillRect(Math.round((x + (b.x - left) / span * w) / 4) * 4, y - 4, 8, 12);
      }
      for (const food of s.oceanFish) if (food.x >= left && food.x < left + span) {
        c.fillStyle = '#86edd5'; c.fillRect(Math.round((x + (food.x - left) / span * w) / 4) * 4, y - 3, 8, 8);
      }
      for (const h of s.humans) if (h.type === 'rocket' && h.x >= left && h.x < left + span) {
        c.fillStyle = '#f78f74'; c.fillRect(Math.round((x + (h.x - left) / span * w) / 4) * 4, y - 3, 8, 8);
      }
      for (const car of s.cars) if (car.x >= left && car.x < left + span) {
        c.fillStyle = '#ffca73'; c.fillRect(Math.round((x + (car.x - left) / span * w) / 4) * 4, y - 4, 12, 9);
      }
      for (const boss of s.bosses) if (boss.hp > 0 && boss.x >= left && boss.x < left + span) {
        c.fillStyle = '#f38469'; c.fillRect(Math.round((x + (boss.x - left) / span * w) / 4) * 4, y - 8, 16, 16);
      }
      const fishX = Math.round((x + (s.fish.x - left) / span * w) / 4) * 4;
      c.fillStyle = '#fff0bd'; c.fillRect(fishX - 4, y - 8, 16, 16);
      c.fillStyle = '#e7ad66'; c.fillRect(fishX, y - 4, 8, 8);
    }
    drawLabels() {
      const c = this.output;
      for (const t of this.labels) {
        if (t.x < -240 || t.x > 1520) continue;
        c.font = `900 ${t.size}px Consolas,"Microsoft YaHei",monospace`; c.textAlign = t.align; c.textBaseline = 'middle';
        if (t.outline) { c.fillStyle = '#192d49'; c.fillText(t.text, t.x + 2, t.y + 2); c.fillText(t.text, t.x - 2, t.y - 2); }
        c.fillStyle = t.color; c.fillText(t.text, t.x, t.y);
      }
    }
  }
  root.FishRenderer = FishRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
