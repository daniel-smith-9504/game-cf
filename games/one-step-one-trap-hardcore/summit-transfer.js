(function (root) {
  'use strict';

  var deck = 296, upper = 154, low = 316;
  var markers = [
    [320, deck], [596, deck], [928, deck], [1175, deck],
    [1400, deck], [1650, deck], [1845, deck], [2080, deck],
    [2335, deck], [2620, deck], [2880, deck], [3240, upper],
    [3498, upper], [3820, upper], [4080, upper], [4350, upper],
    [4535, upper], [4995, upper], [5215, upper], [5495, upper],
    [5750, upper], [5948, low], [6380, upper], [6595, upper]
  ];
  var level = {
    name: '高空换乘场',
    subtitle: '第二关 · 第 69–92 处',
    theme: 'snow',
    width: 6810,
    spawn: { x: 82, feet: deck, facing: 1 },
    cameraHeadroom: 0.45,
    saveFlag: { x: 48, y: deck },
    floors: [
      { x: 0, y: deck, w: 692, h: 58, wooden: true },
      { x: 879, y: deck, w: 1530, h: 52, wooden: true },
      { x: 2555, y: deck, w: 482, h: 60, wooden: true },
      { x: 3190, y: upper, w: 475, h: 48, wooden: true },
      { x: 3750, y: upper, w: 650, h: 54, wooden: true },
      { x: 4400, y: upper, w: 271, h: 48, wooden: true },
      { x: 4671, y: upper, w: 303, h: 38, oneWay: true, wooden: true, needsSignal: 'shell-bridge' },
      { x: 4974, y: upper, w: 960, h: 54, wooden: true },
      { x: 5934, y: low, w: 265, h: 46, wooden: true },
      { x: 6150, y: upper, w: 660, h: 54, oneWay: true, wooden: true }
    ],
    ladders: [{ x: 6155, y: upper, w: 44, h: low - upper }],
    movers: [
      { x: 3037, y: 225, w: 151, h: 24, rangeY: 71, period: 4.1, offset: 1.025 },
      { x: 3788, y: upper, w: 84, h: 22, period: 3.2, needsSignal: 'rail-switch',
        routeSignal: 'rail-switch', routeX: 3665, routeSpeed: 150 }
    ],
    springs: [{ x: 6082, y: low, power: 820 }],
    switches: [
      { mode: 'lever', color: 'blue', x: 3450, y: upper, group: 'rail-switch', duration: 3.8 },
      { mode: 'shell', color: 'green', x: 4540, y: upper, group: 'shell-bridge', enemyIndex: 3 }
    ],
    enemies: [
      { kind: 'bee', x: 1770, groundY: 245, floorY: deck, range: 10, noticeRange: 104, reach: 91, windup: 0.27, diveTime: 0.36, rest: 2.7 },
      { kind: 'bee', x: 2006, groundY: 245, floorY: deck, range: 12, noticeRange: 241, reach: 96, lead: 309, windup: 0.76, diveTime: 0.64, rest: 2.7 },
      { kind: 'bee', x: 2260, groundY: 251, floorY: deck, range: 13, noticeRange: 313, reach: 101, lead: 385, windup: 1.04, diveTime: 0.75, rest: 2.7 },
      { kind: 'snail', x: 4552, groundY: upper, range: 7, speed: 25, shellDuration: 3.9 }
    ],
    traps: [
      { type: 'pop', x: 249, y: deck, w: 42, h: 17, trigger: 196, triggerEnd: 300, delay: 0.09 },
      { type: 'drop', style: 'weight', chain: true, x: 493, y: 146, w: 48, h: 43, anchorY: 74, landY: deck,
        trigger: 378, triggerEnd: 563, lift: 40, delay: 0.85, dropSpeed: 340 },
      { type: 'vanish', x: 692, y: deck, w: 187, h: 22, period: 2.65, solid: 1.37 },
      { type: 'saw', x: 1062, y: deck - 31, r: 22, range: 40, period: 2.45 },
      { type: 'spikes', x: 1300, y: deck, w: 36, h: 16 },
      { type: 'ceiling', x: 1255, y: 164, w: 96, h: 22, trigger: 1224, triggerEnd: 1390, delay: 0.07 },
      { type: 'swing', x: 1545, y: 143, r: 22, length: 128, angle: 0.89, period: 3.3 },
      { type: 'pulse', x: 2732, y: deck, w: 64, h: 57, active: 1.37, period: 2.75, element: 'fire' },
      { type: 'saw', x: 3920, y: upper - 30, r: 21, range: 38, period: 2.53 },
      { type: 'pulse', x: 4240, y: upper, w: 60, h: 24, active: 1.38, period: 2.6 },
      { type: 'spikes', x: 4490, y: upper, w: 30, h: 15 },
      { type: 'ceiling', x: 5100, y: 22, w: 96, h: 22, trigger: 5045, triggerEnd: 5200, delay: 0.06 },
      { type: 'spikes', x: 5140, y: upper, w: 42, h: 16 },
      { type: 'drop', style: 'weight', chain: true, x: 5360, y: -4, w: 49, h: 43, anchorY: -97, landY: upper,
        trigger: 5255, triggerEnd: 5406, lift: 14, delay: 0.35, dropSpeed: 340 },
      { type: 'swing', x: 5630, y: -6, r: 22, length: 135, angle: 1.05, period: 3.75 },
      { type: 'pop', x: 6310, y: upper, w: 37, h: 17, trigger: 6256, triggerEnd: 6360,
        triggerMinY: 34, triggerMaxY: 157, delay: 0.08 },
      { type: 'pulse', x: 6500, y: upper, w: 47, h: 24, active: 1.1, period: 2.43 }
    ],
    signs: [
      { x: 123, y: deck, text: '下一站，雪顶。' },
      { x: 630, y: deck, text: '等板出现，再上去。' },
      { x: 1664, y: deck, text: '蜜蜂飞下来时，地上有瞄准标记。' },
      { x: 2920, y: deck, text: '搭升降台，到顶再跳。' },
      { x: 3370, y: upper, text: '踩蓝色拉杆，叫出吊板。' },
      { x: 4420, y: upper, text: '让蜗牛缩在绿板上。' },
      { x: 5775, y: upper, text: '下层有副梁。落下去再弹回来。' }
    ],
    redFlags: [{ x: 5960, y: low }, { x: 6050, y: low }, { x: 6160, y: low }],
    coins: [{ x: 3415, y: 116 }, { x: 6005, y: 268 }, { x: 6104, y: 109 }],
    exit: { x: 6684, y: upper, needsSwitch: 'transfer-cleared', switchLabel: '通过换乘场机关' },
    hint: '三只蜜蜂分别锁定落点，等它俯冲再挪动。踩蓝杆呼叫吊板，蜗牛缩壳压住绿板后尽快过桥。'
  };

  function advance(state, passed) {
    var marker = markers[passed], player = state.player;
    if (!marker || state.mode !== 'play' || !player.grounded) return passed;
    if (passed === 12 && !state.signals['rail-switch']) return passed;
    return player.x >= marker[0] && Math.abs(player.y + player.h - marker[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitTransfer = { level: level, count: markers.length, advance: advance };
}(window));
