(function (root) {
  'use strict';

  var lessons = [
    { name: '小跳', instruction: '小跳：轻点跳跃马上松手，从顶刺下面过', landing: 302, respawn: 72 },
    { name: '大跳', instruction: '大跳：跑到桥尾金币处，按住方向和跳跃', landing: 792, respawn: 368 },
    { name: '摆锤', instruction: '在路牌边观察，等锤头摆开再跑', landing: 1168, respawn: 896 },
    { name: '弹簧', instruction: '踏上弹簧，向右调整落点', landing: 1384, respawn: 1213 }
  ];
  var level = {
    name: '山脚试走',
    subtitle: '学会四个动作，再走进山门',
    theme: 'grass',
    width: 1704,
    floors: [
      { x: 0, y: 432, w: 480, h: 144 },
      { x: 790, y: 432, w: 914, h: 144 },
      { x: 1384, y: 262, w: 320, h: 48, oneWay: true }
    ],
    traps: [
      { type: 'pop', x: 238, y: 432, w: 40, h: 14, trigger: 150, delay: 0.07 },
      { type: 'ceiling', x: 192, y: 287, w: 96, h: 22, trigger: 150, delay: 0.07 },
      { type: 'bridge', x: 480, y: 432, w: 144, h: 48, delay: 0.64 },
      { type: 'swing', x: 1040, y: 270, r: 22, length: 137, angle: 0.98, period: 3.6 }
    ],
    springs: [{ x: 1304, y: 432, power: 860 }],
    coins: [{ x: 308, y: 395 }, { x: 334, y: 395 }, { x: 612, y: 404 }, { x: 825, y: 393 }, { x: 1435, y: 226 }, { x: 1467, y: 226 }],
    signs: [
      { x: 112, text: '前面没刺，放心走！' },
      { x: 389, text: '桥很结实，直接跑！' },
      { x: 904, text: '等锤摆开再走' },
      { x: 1249, text: '弹起后往右' }
    ],
    exit: { x: 1560, y: 262 },
    hint: '路牌有真有假。刺露出来后，轻点跳跃马上松手。跑到桥尾金币处，再按住前进和跳跃。'
  };

  function create(core, lesson) {
    var state = core.create(0, level);
    state.player.x = lessons[Math.min(lesson, lessons.length - 1)].respawn;
    return state;
  }

  function advance(state, lesson) {
    var player = state.player;
    if (!player.grounded) return lesson;
    if (lesson === 3) return player.y + player.h === 262 && player.x >= lessons[3].landing ? 4 : 3;
    return player.y + player.h === 432 && player.x >= lessons[lesson].landing ? lesson + 1 : lesson;
  }

  root.RageSummitTraining = { create: create, advance: advance, lessons: lessons };
}(window));
