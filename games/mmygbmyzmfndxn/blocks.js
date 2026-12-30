(() => {
  'use strict';

  const materials = {
    wood: { health: 24, index: 0, color: '#c89261', bounce: .29, mass: .9 },
    ice: { health: 18, index: 1, color: '#84cce9', bounce: .2, mass: .7 },
    stone: { health: 45, index: 2, color: '#aba5a2', bounce: .46, mass: 1.6 },
    tnt: { health: 11, index: 0, color: '#ffb56f', bounce: .1, mass: .72 }
  };

  class BlockField {
    constructor(gates, props = []) {
      this.items = [];
      for (const gate of gates) {
        const gap = gate.w / 2 + 8;
        const h = gate.h + 26;
        const rows = gate.tile === 'wood' ? 1 : gate.tile === 'ice' ? 2 : 4;
        const cols = Math.max(2, Math.round(gate.wall / (gate.tile === 'wood' ? 16 : 36)));
        const cellW = gate.wall / cols;
        const cellH = h / rows;
        for (const startX of [gate.x - gap - gate.wall, gate.x + gap]) {
          for (let row = rows - 1; row >= 0; row--) {
            for (let col = 0; col < cols; col++) {
              this.add(startX + cellW * (col + .5), gate.y - h / 2 + cellH * (row + .5), cellW, cellH, gate.tile, row === rows - 1);
            }
          }
        }
      }
      for (const [x, y, type] of props) {
        const supported = props.some(([otherX, otherY]) => Math.abs(x - otherX) < 18 && otherY - y > 27 && otherY - y < 47);
        this.add(x, y, type === 'stone' ? 36 : 31, type === 'stone' ? 36 : 34, type, !supported);
      }
    }

    add(x, y, w, h, type, anchor) {
      const material = materials[type];
      const maximum = material.health * Math.max(.72, Math.min(1.45, w * h / 860));
      const block = { x, y, w, h, type, maximum, hp: maximum, anchor, falling: false, vx: 0, vy: 0, angle: 0, tilt: 0, flash: 0 };
      this.items.push(block);
      return block;
    }

    hitAt(x, y, ignore) {
      if (x < 270 || x > 1100 || y < 48 || y > 650) return undefined;
      return this.items.find((block) => {
        if (block === ignore || block.hp <= 0 || Math.abs(block.x - x) >= block.w / 2 || Math.abs(block.y - y) >= block.h / 2) return false;
        if (!block.roof || block.falling) return true;
        return (y - block.y) / block.h >= (x - block.x) / block.w * block.roof;
      });
    }

    damage(block, amount) {
      if (block.hp <= 0) return false;
      block.hp = Math.max(0, block.hp - amount);
      block.flash = .14;
      return block.hp === 0;
    }

    push(block, vx, vy) {
      if (block.hp <= 0 || block.anchor && block.type === 'stone') return;
      block.anchor = false;
      block.falling = true;
      block.vx = Math.max(-340, Math.min(340, block.vx + vx / materials[block.type].mass));
      block.vy = Math.max(-220, block.vy + vy / materials[block.type].mass);
      block.tilt = Math.sign(vx) * 2.9;
    }

    support(block, drop, floorAt) {
      const base = block.y + block.h / 2;
      const other = this.items.find((candidate) => {
        const top = candidate.y - candidate.h / 2;
        const overlap = Math.min(block.x + block.w / 2, candidate.x + candidate.w / 2) - Math.max(block.x - block.w / 2, candidate.x - candidate.w / 2);
        return candidate !== block && candidate.hp > 0 && !candidate.falling && top >= base - 6 && top <= base + drop && overlap > 3 &&
          !(block.tipped && block.braces.includes(candidate));
      });
      if (other) return { top: other.y - other.h / 2, block: other };
      for (let y = base; y <= base + drop; y += 2) {
        if (floorAt(block.x - block.w / 4, y) || floorAt(block.x + block.w / 4, y)) return { top: y };
      }
      return null;
    }

    step(dt, floorAt, onLand, onTip) {
      for (const block of this.items) {
        if (block.hp <= 0) continue;
        block.flash = Math.max(0, block.flash - dt);
        if (block.anchor) continue;
        if (block.braces && !block.tipped) {
          const [left, right] = block.braces;
          const stable = (post) => post.hp > 0 && !post.falling && Math.abs(post.y - post.homeY) < 8;
          const leftSafe = stable(left);
          const rightSafe = stable(right);
          if (!leftSafe || !rightSafe) {
            block.tipped = true;
            this.push(block, leftSafe ? 98 : rightSafe ? -98 : 15, -12);
            onTip?.(block);
          }
        }
        if (!block.falling && this.support(block, 10, floorAt)) continue;
        block.falling = true;
        block.vy += 510 * dt;
        block.x += block.vx * dt;
        block.angle += block.tilt * dt;
        const drop = block.vy * dt;
        const support = drop >= 0 ? this.support(block, drop + 2, floorAt) : null;
        if (support) {
          block.y = support.top - block.h / 2;
          const speed = block.vy;
          block.vy = block.vx = block.angle = block.tilt = 0;
          block.falling = false;
          if (speed > 145) onLand(block, speed, support.block);
        } else {
          block.y += drop;
          if (block.y > 690 || block.x < -60 || block.x > 1180) block.hp = 0;
        }
      }
    }

    get active() {
      return this.items.some((block) => block.hp > 0 && block.falling);
    }
  }

  // A frame defines [center, span, base material, floors]. Each floor lists post and deck materials.
  const garrisons = [
    [[974,91,'wood',[['wood','wood'],['wood','ice']]]],
    [[963,84,'wood',[['wood','wood'],['wood','wood']]], [1058,61,'wood',[['wood','ice']]]],
    [[971,84,'wood',[['ice','wood'],['ice','ice']]], [1053,61,'ice',[['ice','wood']]]],
    [[966,86,'stone',[['wood','stone'],['stone','ice']]], [1057,68,'wood',[['wood','stone']]]],
    [[965,79,'wood',[['wood','ice']]], [1050,83,'stone',[['wood','wood'],['ice','stone']]]],
    [[959,87,'wood',[['ice','wood'],['wood','ice']]], [1054,75,'wood',[['wood','wood']]]],
    [[951,77,'stone',[['wood','stone'],['ice','wood']]], [1041,81,'stone',[['ice','wood'],['wood','stone']]]],
    [[951,80,'wood',[['wood','stone'],['stone','wood']]], [1047,89,'stone',[['wood','stone'],['wood','stone']]]],
    [[950,79,'ice',[['ice','wood'],['stone','ice'],['ice','ice']]], [1046,85,'wood',[['wood','ice'],['ice','wood']]]],
    [[943,74,'stone',[['wood','stone'],['wood','stone']]], [1044,99,'stone',[['ice','stone'],['stone','ice'],['wood','stone']]]],
    [[950,83,'wood',[['wood','ice'],['ice','stone'],['stone','wood']]], [1049,83,'ice',[['stone','wood'],['ice','stone']]]],
    [[948,87,'stone',[['wood','stone'],['ice','stone'],['stone','wood']]], [1047,87,'stone',[['stone','ice'],['wood','stone'],['ice','stone']]]]
  ];

  function buildGarrison(field, floorAt, stage, health) {
    const pens = [];
    for (const [x, span, base, floors] of garrisons[stage]) {
      let top = 540;
      while (top < 585 && !floorAt(x - span / 4, top) && !floorAt(x + span / 4, top)) top++;
      while (top > 450 && (floorAt(x - span / 4, top - 1) || floorAt(x + span / 4, top - 1))) top--;
      field.add(x, top - 7, span, 14, base, false);
      top -= 14;

      for (let row = 0; row < floors.length; row++) {
        const [posts, deck] = floors[row];
        const clearance = row % 2 ? 42 : 46;
        const strutX = span / 2 - 10;
        const braces = [-1, 1].map((side) => field.add(x + strutX * side, top - clearance / 2, 15, clearance, posts, false));
        for (const post of braces) post.homeY = post.y;
        pens.push({ x, top });
        top -= clearance;
        const beam = field.add(x, top - 6, span + 4, 12, deck, false);
        beam.braces = braces;
        top -= 12;
      }

      const roof = stage < 4 ? 'wood' : floors.at(-1)[1];
      for (const side of [-1, 1]) {
        const tile = field.add(x + side * span / 4, top - 13, span / 2, 26, roof, false);
        tile.roof = side;
      }
    }
    const amount = stage < 3 ? 2 : stage < 7 ? 3 : 4;
    return Array.from({ length: amount }, (_, i) => {
      const pen = pens[Math.round(i * (pens.length - 1) / (amount - 1))];
      const king = i === amount - 1;
      const r = king ? 17 : 14;
      return { x: pen.x, y: pen.top - r, r, king, armor: !king && i % 2 === 1, hp: health / amount, vx: 0, vy: 0, flash: 0 };
    });
  }

  window.blockPhysics = { BlockField, materials, buildGarrison };
})();
