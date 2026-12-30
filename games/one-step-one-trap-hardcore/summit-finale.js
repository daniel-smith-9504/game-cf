(function (root) {
  'use strict';

  var lower = 296, ledge = 218, roof = 96, plaza = 230;
  var markers = [
    [325, lower], [575, lower], [815, lower], [1055, lower],
    [1325, lower], [1608, lower], [1880, ledge], [2120, ledge],
    [2365, ledge], [2610, ledge], [2870, ledge], [3100, ledge],
    [3360, ledge], [3615, ledge], [3870, ledge], [4160, roof],
    [4395, roof], [4640, roof], [4915, roof], [5158, roof],
    [5410, roof], [5680, roof], [5925, roof], [6148, roof],
    [6370, roof], [6590, roof], [6790, plaza], [6930, plaza]
  ];
  function pitSpike(x, y, w) { return { type: 'spikes', x: x, y: y, w: w, h: 16 }; }
  function timedSpike(x, y, offset) {
    return { type: 'pulse', x: x, y: y, w: 48, h: 24, period: 2.5, active: 1.22, offset: offset };
  }
  function lowCeiling(x, y) {
    return { type: 'ceiling', x: x - 42, y: y - 129, w: 96, h: 22,
      trigger: x - 96, triggerEnd: x + 54, triggerMinY: y - 134, triggerMaxY: y + 3, delay: 0.08 };
  }
  function arm(x, y, period) {
    return { type: 'swing', x: x, y: y - 156, r: 22, length: 130, angle: 0.96, period: period };
  }
  var level = {
    name: '雪顶门楼',
    subtitle: '第二关 · 第 93–120 处',
    theme: 'snow',
    width: 7570,
    spawn: { x: 80, feet: lower, facing: 1 },
    cameraHeadroom: 0.45,
    floors: [
      { x: 0, y: lower, w: 1140, h: 83 },
      { x: 1290, y: lower, w: 407, h: 74 },
      { x: 1828, y: ledge, w: 839, h: 55 },
      { x: 2830, y: ledge, w: 1212, h: 57 },
      { x: 4098, y: roof, w: 1380, h: 52 },
      { x: 5640, y: roof, w: 992, h: 62 },
      { x: 6670, y: plaza, w: 900, h: 115 }
    ],
    springs: [{ x: 1644, y: lower, power: 735 }, { x: 3982, y: ledge, power: 855 }],
    traps: [
      { type: 'pop', x: 248, y: lower, w: 40, h: 16, trigger: 206, triggerEnd: 294, delay: 0.08 },
      pitSpike(493, lower, 35), lowCeiling(493, lower),
      timedSpike(709, lower, 0.2),
      arm(931, lower, 3.6),
      { type: 'bridge', x: 1140, y: lower, w: 49, h: 48, delay: 0.38 },
      { type: 'saw', x: 1480, y: lower - 27, r: 20, range: 34, period: 2.63 },
      pitSpike(1998, ledge, 42), lowCeiling(1998, ledge),
      { type: 'pulse', x: 2230, y: ledge, w: 61, h: 60, period: 2.81, active: 1.4, element: 'fire' },
      { type: 'drop', style: 'weight', chain: true, x: 2478, y: ledge - 154, w: 48, h: 42,
        landY: ledge, anchorY: ledge - 238, trigger: 2368, triggerEnd: 2540, lift: 42, delay: 0.82, dropSpeed: 320 },
      { type: 'vanish', x: 2667, y: ledge, w: 163, h: 25, period: 2.54, solid: 1.51 },
      pitSpike(2983, ledge, 48),
      { type: 'saw', x: 3244, y: ledge - 32, r: 22, range: 37, period: 2.56 },
      arm(3499, ledge, 3.42),
      timedSpike(3753, ledge, 0.4),
      pitSpike(4269, roof, 34), lowCeiling(4269, roof),
      timedSpike(4526, roof, 0.85),
      { type: 'drop', style: 'weight', chain: true, x: 4784, y: roof - 161, w: 49, h: 44,
        landY: roof, anchorY: roof - 241, trigger: 4684, triggerEnd: 4850, lift: 14, delay: 0.35, dropSpeed: 320 },
      { type: 'pulse', x: 5040, y: roof, w: 58, h: 63, period: 2.69, active: 1.32, element: 'fire' },
      pitSpike(5288, roof, 40),
      { type: 'vanish', x: 5478, y: roof, w: 162, h: 22, period: 2.75, solid: 1.43 },
      arm(5837, roof, 3.55),
      { type: 'pop', x: 6039, y: roof, w: 40, h: 17, trigger: 5986, triggerEnd: 6088, delay: 0.08 },
      pitSpike(6265, roof, 35), lowCeiling(6265, roof),
      { type: 'saw', x: 6490, y: roof - 30, r: 20, range: 35, period: 2.43 }
    ],
    signs: [
      { x: 113, y: lower, text: '前面就是最后一扇门。' },
      { x: 1558, y: lower, text: '踩弹簧上门楼外墙。' },
      { x: 3920, y: ledge, text: '踩弹簧上屋顶。' },
      { x: 6550, y: roof, text: '门跑到下层了，跟过去。' },
      { x: 6780, y: plaza, text: '等门向后缩，再长按跳。' }
    ],
    coins: [{ x: 1174, y: 262 }, { x: 4178, y: 60 }, { x: 6790, y: 196 }],
    exit: {
      x: 6550, y: roof, fake: true, trigger: 6512, triggerEnd: 6651, triggerFloor: roof,
      target: 7110, targetY: plaza, needsSwitch: 'summit-cleared', switchLabel: '通过雪顶机关',
      ram: { noticeRange: 208, windup: 0.48, distance: 250, speed: 630, returnSpeed: 320, finalTarget: 7440, height: 74 }
    },
    hint: '屋顶用小跳避开顶刺。假门逃到下层时沿侧台走。门身向后缩后会冲撞，长按起跳越过门身。'
  };

  function advance(state, passed) {
    var marker = markers[passed], player = state.player;
    if (!marker || state.mode !== 'play' || !player.grounded) return passed;
    if (passed === 27 && state.exit.ramPhase !== 'done') return passed;
    return player.x >= marker[0] && Math.abs(player.y + player.h - marker[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitFinale = { level: level, count: markers.length, advance: advance };
}(window));
