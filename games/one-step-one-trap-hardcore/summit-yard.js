(function (root) {
  'use strict';

  // Each marker is a safe landing beyond one encounter, in route order.
  var checkpoints = [
    [372, 432], [696, 432], [1136, 432], [1408, 432],
    [1712, 432], [1950, 432], [2220, 432], [2460, 300],
    [2820, 300], [3070, 300], [3320, 300], [3682, 300]
  ];
  var level = {
    name: '山脚货场',
    subtitle: '第二关 · 山门之后',
    theme: 'grass',
    width: 3900,
    floors: [
      { x: 0, y: 432, w: 900, h: 144 },
      { x: 1126, y: 432, w: 664, h: 144 },
      { x: 1936, y: 432, w: 452, h: 144 },
      { x: 2380, y: 300, w: 196, h: 48, oneWay: true },
      { x: 2800, y: 300, w: 1100, h: 144 }
    ],
    conveyors: [{ x: 144, y: 432, w: 120, speed: 112 }],
    springs: [{ x: 2300, y: 432, power: 790 }],
    enemies: [
      { kind: 'mouse', x: 1456, range: 20, speed: 136 },
      { kind: 'mouse', x: 1552, range: 23, speed: 72, direction: -1 },
      { kind: 'mouse', x: 1648, range: 24, speed: 42 }
    ],
    traps: [
      { type: 'pop', x: 287, y: 432, w: 48, h: 19, trigger: 222, delay: 0.10 },
      { type: 'spikes', x: 567, y: 432, w: 48, h: 17 },
      { type: 'ceiling', x: 528, y: 304, w: 96, h: 22, trigger: 516, delay: 0.06 },
      { type: 'bridge', x: 900, y: 432, w: 72, h: 48, delay: 0.35 },
      { type: 'drop', x: 1264, y: 178, w: 44, h: 52, landY: 432, trigger: 1170, delay: 0.09 },
      { type: 'saw', x: 2100, y: 402, r: 21, range: 42, period: 2.5 },
      { type: 'vanish', x: 2576, y: 300, w: 224, h: 24, period: 2.6, solid: 1.55 },
      { type: 'spikes', x: 2965, y: 300, w: 48, h: 24 },
      { type: 'ceiling', x: 2926, y: 170, w: 96, h: 22, trigger: 2880, delay: 0.07 },
      { type: 'pulse', x: 3206, y: 300, w: 65, h: 23, active: 1.8, period: 3.65 },
      { type: 'swing', x: 3520, y: 138, r: 21, length: 137, angle: 0.96, period: 3.6 }
    ],
    signs: [
      { x: 118, text: '这条带子很慢。' },
      { x: 470, text: '跳得越高越安全！' },
      { x: 788, text: '桥头有块木板。' },
      { x: 1184, text: '天上只会掉金币。' },
      { x: 2228, text: '跳不上去就借弹簧。' },
      { x: 2438, y: 300, text: '发虚的板会消失。' },
      { x: 3385, y: 300, text: '等锤头扫过去。' }
    ],
    coins: [{ x: 950, y: 403 }, { x: 2058, y: 311 }, { x: 2435, y: 257 }],
    exit: { x: 3800, y: 300, needsSwitch: 'yard-cleared', switchLabel: '通过货场机关' },
    hint: '传送带上起跳会带着惯性。桥尾用大跳，窄顶用小跳。三只老鼠走得有快有慢，先看空隙再跳。'
  };

  function advance(state, passed) {
    var landing = checkpoints[passed], p = state.player;
    if (!landing || state.mode !== 'play') return passed;
    return p.grounded && p.x >= landing[0] && Math.abs(p.y + p.h - landing[1]) < 2 ? passed + 1 : passed;
  }

  root.RageSummitYard = { level: level, count: checkpoints.length, advance: advance };
}(window));
