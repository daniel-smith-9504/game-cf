(function (root) {
  'use strict';

  // Markers sit on the safe floor after each numbered obstacle.
  var markers = [
    [464, 432], [663, 432], [847, 280], [1044, 280],
    [1260, 280], [1650, 148], [1848, 148], [2038, 148],
    [2288, 256], [2500, 256], [2710, 176], [2880, 176],
    [3120, 176], [3330, 32], [3700, 32], [3980, 32]
  ];
  var level = {
    name: '水车矿井',
    subtitle: '第二关 · 第 13–28 处',
    theme: 'sand',
    width: 4240,
    floors: [
      { x: 0, y: 432, w: 322, h: 144 },
      { x: 448, y: 432, w: 374, h: 144 },
      { x: 756, y: 280, w: 322, h: 48, oneWay: true, wooden: true },
      { x: 1240, y: 280, w: 218, h: 96 },
      { x: 1580, y: 148, w: 519, h: 104 },
      { x: 2128, y: 256, w: 220, h: 84 },
      { x: 2480, y: 256, w: 210, h: 90 },
      { x: 2630, y: 176, w: 659, h: 52, oneWay: true },
      { x: 3226, y: 32, w: 240, h: 48, oneWay: true, wooden: true },
      { x: 3680, y: 32, w: 560, h: 128 }
    ],
    waters: [
      { x: 322, y: 461, w: 126 },
      { x: 2348, y: 285, w: 132 }
    ],
    waterwheels: [{ x: 388, y: 414, radius: 57, speed: 0.9 }, { x: 2410, y: 245, radius: 47, speed: -1.15 }],
    ladders: [
      { x: 760, y: 280, w: 48, h: 152 },
      { x: 3235, y: 32, w: 46, h: 144 }
    ],
    movers: [{ x: 1458, y: 214, w: 120, h: 24, period: 3.8, rangeY: 66, offset: 0.95 }],
    enemies: [
      { kind: 'fish_yellow', x: 332, surface: 470, direction: 1, travel: 91, height: 84, duration: 0.78, noticeRange: 123, warning: 0.27, rest: 1.2 },
      { kind: 'fish_blue', x: 2402, surface: 292, height: 104, duration: 0.66, noticeRange: 120, warning: 0.36, rest: 1.1 }
    ],
    traps: [
      { type: 'pulse', x: 575, y: 432, w: 48, h: 22, period: 2.25, active: 1.18 },
      { type: 'drop', x: 943, y: 76, w: 44, h: 48, trigger: 878, triggerEnd: 990, triggerMinY: 145, triggerMaxY: 283, landY: 280, delay: 0.12 },
      { type: 'bridge', x: 1078, y: 280, w: 63, h: 48, delay: 0.35 },
      { type: 'spikes', x: 1764, y: 148, w: 48, h: 22 },
      { type: 'pulse', x: 1948, y: 148, w: 67, h: 60, period: 2.65, active: 1.2, element: 'fire' },
      { type: 'pop', x: 2192, y: 256, w: 48, h: 18, trigger: 2113, triggerEnd: 2260, delay: 0.12 },
      { type: 'ceiling', x: 2736, y: 41, w: 96, h: 22, trigger: 2690, triggerEnd: 2840, triggerMinY: 64, triggerMaxY: 196, delay: 0.08 },
      { type: 'spikes', x: 2774, y: 176, w: 34, h: 16 },
      { type: 'saw', x: 3007, y: 148, r: 21, range: 40, period: 2.6 },
      { type: 'vanish', x: 3466, y: 32, w: 214, h: 24, period: 2.4, solid: 1.24 },
      { type: 'swing', x: 3854, y: -124, r: 22, length: 132, angle: 0.97, period: 3.65 }
    ],
    signs: [
      { x: 139, text: '鱼只会在水里游。' },
      { x: 720, text: '按住 ↑ 爬到上层。' },
      { x: 862, y: 280, text: '上面什么也没有。' },
      { x: 1320, y: 280, text: '搭升降台上去。' },
      { x: 2060, y: 148, text: '下一层有落脚点。' },
      { x: 3360, y: 32, text: '等矿板重新出现。' },
      { x: 4020, y: 32, text: '出井后点亮存档旗。' }
    ],
    coins: [{ x: 1130, y: 247 }, { x: 2655, y: 145 }, { x: 3724, y: -5 }],
    exit: { x: 4120, y: 32, needsSwitch: 'mine-cleared', switchLabel: '通过矿井机关' },
    hint: '等鱼溅出水面再跳。沿梯子和升降台往上，近处看清落石、火口和摆锤。'
  };

  function advance(state, passed) {
    var marker = markers[passed], p = state.player;
    if (!marker || state.mode !== 'play' || !p.grounded) return passed;
    return p.x >= marker[0] && Math.abs(p.y + p.h - marker[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitMine = { level: level, count: markers.length, advance: advance };
}(window));
