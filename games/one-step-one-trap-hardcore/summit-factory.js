(function (root) {
  'use strict';

  var floor = 360, catwalk = 218, bay = 340, upper = 196;
  var markers = [
    [376, floor], [686, floor], [948, floor], [1160, floor],
    [1410, floor], [1810, floor], [1942, catwalk], [2195, catwalk],
    [2454, catwalk], [2640, catwalk], [2820, bay], [3045, bay],
    [3240, bay], [3585, bay], [3770, bay], [4060, upper],
    [4425, upper], [4605, upper], [4852, upper], [5100, upper],
    [5340, upper], [5600, upper]
  ];
  function hammer(x, y, delay, trigger) {
    return { type: 'drop', style: 'weight', chain: true, x: x, y: y - 160, w: 52, h: 46,
      anchorY: y - 246, landY: y, trigger: trigger, triggerEnd: x + 52,
      triggerMinY: y - 148, triggerMaxY: y + 3,
      lift: delay >= 0.8 ? 42 : 14, dropSpeed: 340, delay: delay };
  }
  var level = {
    name: '紫岩机械厂',
    subtitle: '第二关 · 第 47–68 处',
    theme: 'purple',
    width: 5850,
    spawn: { x: 72, feet: floor, facing: 1 },
    cameraHeadroom: 0.42,
    floors: [
      { x: 0, y: floor, w: 1900, h: 144 },
      { x: 1842, y: catwalk, w: 869, h: 48, oneWay: true },
      { x: 2740, y: bay, w: 547, h: 96 },
      { x: 3287, y: bay, w: 273, h: 48, oneWay: true, wooden: true, needsSignal: 'cargo-press' },
      { x: 3560, y: bay, w: 392, h: 96 },
      { x: 4014, y: upper, w: 199, h: 48, oneWay: true },
      { x: 4401, y: upper, w: 1449, h: 96 }
    ],
    ladders: [{ x: 1850, y: catwalk, w: 48, h: floor - catwalk }],
    springs: [{ x: 3890, y: bay, power: 850 }],
    enemies: [
      { kind: 'frog', x: 1050, groundY: floor, range: 104, windup: 0.31, noticeRange: 132, leapSpeed: 225 },
      { kind: 'frog', x: 1310, groundY: floor, range: 117, windup: 0.87, noticeRange: 160, leapSpeed: 198 },
      { kind: 'snail', x: 3670, groundY: bay, range: 17, speed: 58, shellDuration: 1.35 }
    ],
    blocks: [
      { kind: 'brick', x: 1742, y: 216, w: 48, h: 48 },
      { kind: 'brick', x: 1742, y: 264, w: 48, h: 48 },
      { kind: 'brick', x: 1742, y: 312, w: 48, h: 48 }
    ],
    switches: [{ mode: 'weight', color: 'green', x: 3162, y: bay, group: 'cargo-press' }],
    traps: [
      hammer(286, floor, 0.35, 198),
      hammer(590, floor, 0.85, 456),
      { type: 'spikes', x: 853, y: floor, w: 36, h: 16 },
      { type: 'ceiling', x: 806, y: 232, w: 96, h: 22, trigger: 770, triggerEnd: 900, delay: 0.06 },
      { type: 'bomb', x: 1620, y: floor - 24, r: 122, trigger: 1452, triggerEnd: 1630, delay: 0.53 },
      { type: 'bomb', x: 1730, y: floor - 38, r: 122, delay: 0.94 },
      hammer(2080, catwalk, 0.85, 1970),
      hammer(2332, catwalk, 0.35, 2247),
      { type: 'spikes', x: 2538, y: catwalk, w: 38, h: 17 },
      { type: 'ceiling', x: 2498, y: 87, w: 96, h: 22, trigger: 2480, triggerEnd: 2600, triggerMinY: 75, triggerMaxY: 222, delay: 0.1 },
      { type: 'saw', x: 2928, y: bay - 25, r: 22, range: 42, period: 2.5 },
      hammer(3162, bay, 0.85, 3055),
      { type: 'pulse', x: 3400, y: bay, w: 48, h: 23, active: 1.31, period: 2.65, needsSignal: 'cargo-press' },
      { type: 'vanish', x: 4213, y: upper, w: 188, h: 28, period: 2.55, solid: 1.3 },
      { type: 'pop', x: 4518, y: upper, w: 42, h: 18, trigger: 4460, triggerEnd: 4556, delay: 0.09 },
      { type: 'ceiling', x: 4726, y: 64, w: 108, h: 22, trigger: 4670, triggerEnd: 4830, delay: 0.08 },
      { type: 'spikes', x: 4770, y: upper, w: 40, h: 16 },
      { type: 'pulse', x: 5016, y: upper, w: 62, h: 65, active: 1.45, period: 2.78, element: 'fire' },
      hammer(5232, upper, 0.85, 5115),
      hammer(5502, upper, 0.35, 5414)
    ],
    signs: [
      { x: 110, y: floor, text: '锤头抬起了。看它什么时候落。' },
      { x: 453, y: floor, text: '第二把也很快。' },
      { x: 960, y: floor, text: '等青蛙扑过来，再跳。' },
      { x: 1410, y: floor, text: '两根引线，各等一声。' },
      { x: 1800, y: floor, text: '按住 ↑ 上机修台。' },
      { x: 2720, y: catwalk, text: '从这里落到下层。' },
      { x: 3044, y: bay, text: '让锤子压住绿板。' },
      { x: 3800, y: bay, text: '踩弹簧去上层。' },
      { x: 5120, y: upper, text: '先慢后快。' }
    ],
    coins: [{ x: 339, y: 282 }, { x: 1896, y: 173 }, { x: 2795, y: 300 }, { x: 4025, y: 160 }],
    exit: { x: 5700, y: upper, needsSwitch: 'factory-cleared', switchLabel: '通过机械厂机关' },
    hint: '进到预警范围就先停步。锤头落稳后可以跳过。留意青蛙蹲了多久、第二颗炸弹什么时候爆，以及下层绿板有没有被压住。'
  };

  function advance(state, passed) {
    var marker = markers[passed], p = state.player;
    if (!marker || state.mode !== 'play' || !p.grounded) return passed;
    return p.x >= marker[0] && Math.abs(p.y + p.h - marker[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitFactory = { level: level, count: markers.length, advance: advance };
}(window));
