(function (root) {
  'use strict';
  var core = root.RageCore, G = 432, SPAN = 1152;
  var names = ['明刺直道', '冒刺落点', '低头短跳', '脆桥快递', '落锤路障', '传送带急件', '火口观察', '小鼠巡逻', '青蛙先走', '蜂来别慌'];
  function floor(x, w) { return { x: x, y: G, w: w, h: 240 }; }
  function seedNumber(value) { var n = Number(value); return isFinite(n) && n > 0 ? (Math.floor(n) >>> 0) || 1 : 1; }
  function random(e) { e.rng = (Math.imul(e.rng, 1664525) + 1013904223) >>> 0; return e.rng / 4294967296; }
  function chunk(kind, x) {
    var c = { name: '无尽追逃', subtitle: '旧机关，新顺序，后面还有追兵。', theme: 'grass', width: x + SPAN, floors: [floor(x, SPAN)], traps: [], enemies: [], coins: [], signs: [{ x: x + 192, text: names[kind] }], exit: { x: 1000000000000 } };
    if (kind === 0) c.traps.push({ type: 'spikes', x: x + 560, y: G, w: 96, h: 22 });
    if (kind === 1) c.traps.push({ type: 'pop', x: x + 560, y: G, w: 96, h: 22, trigger: x + 460, delay: .18 });
    if (kind === 2) c.traps.push({ type: 'ceiling', x: x + 432, y: 285, w: 384, h: 22, always: true }, { type: 'spikes', x: x + 576, y: G, w: 48, h: 22 });
    if (kind === 3) {
      c.floors = [floor(x, 480), floor(x + 768, SPAN - 768)]; c.waters = [{ x: x + 480, y: G + 30, w: 288 }];
      for (var i = 0; i < 6; i++) c.traps.push({ type: 'bridge', x: x + 480 + i * 48, y: G, w: 48, h: 24, delay: .30 });
    }
    if (kind === 4) c.traps.push({ type: 'drop', style: 'weight', chain: true, x: x + 600, y: 24, w: 72, h: 72, trigger: x + 200, delay: .30, landY: G });
    if (kind === 5) { c.conveyors = [{ x: x + 336, y: G, w: 384, speed: 120 }]; c.traps.push({ type: 'spikes', x: x + 624, y: G, w: 72, h: 22 }); }
    if (kind === 6) c.traps.push({ type: 'ceiling', x: x + 432, y: 285, w: 384, h: 22, always: true }, { type: 'pulse', element: 'fire', x: x + 576, y: G, w: 72, h: 64, period: 2.8, active: 1.25, offset: .4 });
    if (kind === 7) c.enemies.push({ kind: 'mouse', x: x + 600, range: 48, speed: 72 });
    if (kind === 8) c.enemies.push({ kind: 'frog', x: x + 600, range: 48 });
    if (kind === 9) c.enemies.push({ kind: 'bee', x: x + 600, range: 24 });
    c.coins.push({ x: x + 912, y: 338 });
    return c;
  }
  function append(s) {
    var e = s.endless, kind;
    if (e.order && e.number < e.order.length) kind = e.order[e.number];
    else { kind = Math.floor(random(e) * names.length); if (kind === 6 && e.lastKind === 6) kind = (kind + 1 + Math.floor(random(e) * 3)) % names.length; }
    var start = e.nextStart, c = chunk(kind, start), fresh = core.create(-1, c);
    ['floors', 'waters', 'conveyors', 'signs'].forEach(function (key) { s.level[key] = (s.level[key] || []).concat(c[key] || []); });
    ['traps', 'enemies', 'coins'].forEach(function (key) { fresh[key].forEach(function (entity) { if (key === 'traps') entity.id = ++e.serial; s[key].push(entity); }); });
    e.segments.push({ number: e.number, kind: kind, start: start, end: start + SPAN });
    e.lastKind = kind; e.number++; e.nextStart += SPAN; s.level.width = e.nextStart;
  }
  function create(seed, order) {
    seed = seedNumber(seed);
    var level = { name: '无尽追逃', subtitle: '种子 ' + seed + ' · 同局重试不换路线', theme: 'grass', width: 720, floors: [floor(0, 720)], traps: [{ type: 'chase', x: -648, y: 405, r: 44, trigger: 0, delay: 0, speed: 200, always: true }], enemies: [], coins: [], signs: [{ x: 288, text: '向右跑，后面真的会追上来。' }], exit: { x: 1000000000000 }, hint: '每段先看机关再处理，火口熄灭再走；站着不动会被追上。死亡自动重试同一种子，想换路线到暂停选“换种子新一局”。分享只在暂停。' };
    var s = core.create(-1, level);
    s.endless = { seed: seed, rng: seed, number: 0, nextStart: 720, serial: 0, lastKind: -1, farthest: 72, distance: 0, segments: [], order: order ? order.slice() : null, pruneAt: 720 };
    for (var i = 0; i < 5; i++) append(s);
    return s;
  }
  function update(s, input, dt) {
    if (!s.endless) return core.update(s, input, dt);
    if (s.mode !== 'play') { core.update(s, input, dt); return; }
    var e = s.endless, chaser = s.traps[0], gap = s.player.x - chaser.x;
    var base = 200 + Math.min(20, e.farthest / 2400), desired = Math.min(320, base + Math.max(0, gap - 760));
    chaser.speed += Math.max(-80 * dt, Math.min(80 * dt, desired - chaser.speed));
    core.update(s, input, dt);
    e.farthest = Math.max(e.farthest, s.player.x); e.distance = Math.floor(Math.max(0, e.farthest - 72) / 48);
    if (s.mode === 'play' && s.player.x < chaser.x + chaser.r - 4) core.die(s, '被后方追兵追上了');
    while (e.nextStart < s.player.x + SPAN * 4) append(s);
    if (s.player.x > e.pruneAt) {
      e.pruneAt = s.player.x + 384;
      var cut = chaser.x - 320;
      ['floors', 'waters', 'conveyors', 'signs'].forEach(function (key) { s.level[key] = (s.level[key] || []).filter(function (b) { return b.x + (b.w || 240) > cut; }); });
      s.traps = s.traps.filter(function (t, i) { return i === 0 || t.x + (t.w || 64) > cut; });
      s.enemies = s.enemies.filter(function (enemy) { return enemy.home + (enemy.range || 0) + 64 > cut; });
      s.coins = s.coins.filter(function (coin) { return coin.x + 32 > cut; });
      e.segments = e.segments.filter(function (segment) { return segment.end > cut; });
    }
  }
  root.RageEndless = { create: create, update: update, seed: seedNumber, names: names.slice(), span: SPAN };
}(typeof window !== 'undefined' ? window : globalThis));
