(function (root) {
  'use strict';

  // Distances are authored from the right bank along the direction of travel.
  var width = 4640, deck = 240, beam = 388;
  var markers = [
    [300, deck], [615, deck], [782, deck], [1015, deck],
    [1192, deck], [1446, deck], [1660, deck], [1880, beam],
    [2078, beam], [2250, beam], [2498, deck], [2855, deck],
    [3090, deck], [3310, deck], [3502, deck], [3690, deck],
    [4045, deck], [4308, deck]
  ];
  var level = {
    name: '红旗断桥',
    subtitle: '第二关 · 第 29–46 处',
    theme: 'sand',
    width: width,
    direction: -1,
    cameraHeadroom: 0.42,
    spawn: { x: width - 168 - 26, feet: deck, facing: -1 },
    saveFlag: { x: width - 116, y: deck },
    floors: [
      { x: 0, y: deck, w: 410, h: 48, wooden: true },
      { x: 591, y: deck, w: 674, h: 48, wooden: true },
      { x: 1424, y: deck, w: 317, h: 48, wooden: true },
      { x: 1768, y: beam, w: 640, h: 48, wooden: true },
      { x: 2452, y: deck, w: 194, h: 48, oneWay: true, wooden: true },
      { x: 2830, y: deck, w: 352, h: 48, wooden: true },
      { x: 3300, y: deck, w: 465, h: 48, wooden: true },
      { x: 4018, y: deck, w: 622, h: 48, wooden: true }
    ],
    traps: [
      { type: 'pop', x: 236, y: deck, w: 38, h: 15, trigger: 194, triggerEnd: 295, delay: 0.08 },
      { type: 'bridge', x: 410, y: deck, w: 62, h: 48, delay: 0.31 },
      { type: 'swing', x: 920, y: 78, r: 22, length: 137, angle: 0.96, period: 3.55 },
      { type: 'spikes', x: 1132, y: deck, w: 34, h: 16 },
      { type: 'ceiling', x: 1092, y: 109, w: 96, h: 22, trigger: 1060, triggerEnd: 1178, delay: 0.07 },
      { type: 'crumble', x: 1265, y: deck, w: 42, h: 48, delay: 0.23 },
      { type: 'bridge', x: 1307, y: deck, w: 32, h: 20, delay: 0.22 },
      { type: 'pulse', x: 1568, y: deck, w: 48, h: 24, active: 1.45, period: 2.7 },
      { type: 'pop', x: 1970, y: beam, w: 38, h: 18, trigger: 1915, triggerEnd: 2060, triggerMinY: 335, triggerMaxY: 392, delay: 0.13 },
      { type: 'vanish', x: 2646, y: deck, w: 184, h: 28, period: 2.55, solid: 1.23 },
      { type: 'saw', x: 2986, y: 209, r: 23, range: 36, period: 2.45 },
      { type: 'spikes', x: 3438, y: deck, w: 48, h: 24 },
      { type: 'pulse', x: 3585, y: deck, w: 62, h: 62, active: 1.5, period: 2.76, element: 'fire' },
      { type: 'swing', x: 4190, y: 78, r: 23, length: 137, angle: 1.03, period: 3.8 }
    ],
    enemies: [
      { kind: 'snail', x: 694, groundY: deck, range: 22, speed: 47, shellDuration: 1.25 },
      { kind: 'mouse', x: 2150, groundY: beam, range: 21, speed: 79 }
    ],
    springs: [{ x: 2330, y: beam, power: 850 }],
    movers: [{ x: 3830, y: deck, w: 106, h: 22, range: 34, period: 2.9 }],
    coins: [{ x: 454, y: 212 }, { x: 1320, y: 210 }, { x: 1848, y: 354 }, { x: 2362, y: 350 }, { x: 3900, y: 199 }],
    signs: [
      { x: 349, y: deck, text: '踩到桥尾再大跳。' },
      { x: 654, y: deck, text: '硬壳可以踩。' },
      { x: 1690, y: deck, text: '这里往下！副梁还在。' },
      { x: 2288, y: beam, text: '踩弹簧回桥面。' },
      { x: 3705, y: deck, text: '先跳上移动板，再跳到岸。' }
    ],
    redFlags: [{ x: 305, y: deck }, { x: 1053, y: deck }, { x: 1630, y: deck }, { x: 2509, y: deck }, { x: 4330, y: deck }],
    exit: { x: 4490, y: deck, needsSwitch: 'bridge-cleared', switchLabel: '通过断桥机关' },
    hint: '向左过桥。蜗牛缩壳后直接跨过，摆锤荡开再走。桥面断开时往下落到副梁，沿下层找到弹簧回桥面。'
  };

  function mirrorSpan(item) { item.x = width - item.x - item.w; }
  function mirrorPoint(item) { item.x = width - item.x; }
  level.floors.forEach(mirrorSpan);
  level.traps.forEach(function (trap) {
    if (trap.w) mirrorSpan(trap); else mirrorPoint(trap);
    if (trap.trigger !== undefined) {
      var from = trap.trigger;
      trap.trigger = width - trap.triggerEnd;
      trap.triggerEnd = width - from;
    }
  });
  level.enemies.forEach(function (enemy) {
    enemy.x = width - enemy.x - (enemy.kind === 'snail' ? 40 : 34);
    enemy.direction = -1;
  });
  level.springs.forEach(function (spring) { spring.x = width - spring.x - 48; });
  level.movers.forEach(mirrorSpan);
  level.coins.forEach(mirrorPoint);
  level.signs.forEach(mirrorPoint);
  level.redFlags.forEach(mirrorPoint);
  level.exit.x = width - level.exit.x - 48;

  function advance(state, passed) {
    var marker = markers[passed], p = state.player;
    if (!marker || state.mode !== 'play' || !p.grounded) return passed;
    return width - p.x - p.w >= marker[0] && Math.abs(p.y + p.h - marker[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitBridge = { level: level, count: markers.length, advance: advance };
}(window));
