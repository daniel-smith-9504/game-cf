'use strict';
/* ============ 游戏数据：配色 / 道具 / 升级 / 剧情 / 关卡 ============ */

const COLORS = {
  player: '#3f8cff',
  neutral: '#9aa0a8',
  orange: '#ff9d2b',
  purple: '#a05cf0',
  green: '#2fbf71',
  red: '#ef4655',
  teal: '#2bc4c9',
  yellow: '#f5c542',
};

/* ============ 无障碍：花纹模式（不依赖颜色区分阵营） ============ */
// 每个阵营一种地盘填充花纹（Canvas 平铺贴片）+ 一种兵员形状
const FACTION_PATTERNS = {
  player: 'dots',      // ● 圆点
  orange: 'diagA',     // / 斜线
  purple: 'checker',   // 棋盘格
  green:  'hlines',    // 横线
  red:    'vlines',    // 竖线
  teal:   'cross',     // 交叉网格
  yellow: 'diagB',     // \ 反斜线
};

const FACTION_SHAPES = {
  player: 'circle',
  orange: 'triangle',
  purple: 'diamond',
  green: 'square',
  red: 'plus',
  teal: 'pentagon',
  yellow: 'star',
};

// 花纹模式下的无障碍叫法：地盘花纹 / 行军兵员形状
const FACTION_PAT_NAMES = {
  player: '圆点', orange: '斜条纹', purple: '棋盘格', green: '横条纹',
  red: '竖条纹', teal: '交叉网格', yellow: '反斜条纹',
};
const FACTION_SHAPE_NAMES = {
  player: '圆形兵', orange: '三角兵', purple: '菱形兵', green: '方形兵',
  red: '十字兵', teal: '五边兵', yellow: '星形兵',
};
const patName = (key) => FACTION_PAT_NAMES[key] || '圆点';

// 顶部进度条分段的花纹（CSS，叠加在原色之上）
const PROGRESS_PATTERN_CSS = {
  player: 'radial-gradient(circle at center, rgba(0,0,0,0.55) 2.2px, transparent 2.8px) 0 0 / 11px 11px, radial-gradient(circle at center, rgba(0,0,0,0.55) 2.2px, transparent 2.8px) 5.5px 5.5px / 11px 11px',
  orange: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.5) 0 3px, transparent 3px 9px)',
  purple: 'linear-gradient(45deg, rgba(0,0,0,0.4) 25%, transparent 25% 75%, rgba(0,0,0,0.4) 75%) 0 0 / 12px 12px',
  green: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 3px, transparent 3px 9px)',
  red: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.5) 0 3px, transparent 3px 9px)',
  teal: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.45) 0 2px, transparent 2px 8px), repeating-linear-gradient(135deg, rgba(0,0,0,0.45) 0 2px, transparent 2px 8px)',
  yellow: 'repeating-linear-gradient(135deg, rgba(0,0,0,0.5) 0 3px, transparent 3px 9px)',
};

const AI_PARAMS = [
  { interval: 2.2, safety: 1.4,  prod: 0.95,  group: 1, iq: 0.5,  grace: 18 }, // 0 简单
  { interval: 1.8, safety: 1.3,  prod: 1.05,  group: 2, iq: 0.75, grace: 14 }, // 1 中等
  { interval: 1.4, safety: 1.15, prod: 1.15,  group: 2, iq: 1.0,  grace: 10 }, // 2 困难
  { interval: 1.2, safety: 1.05, prod: 1.28,  group: 3, iq: 1.0,  grace: 7 },  // 3 BOSS
  { interval: 0.9, safety: 0.95, prod: 1.5,   group: 4, iq: 1.0,  grace: 0 },  // 4 地狱：决策最快、最激进、无宽限期
];

/* ---------------- 盘面特殊地盘（抢占即得被动效果） ---------------- */
const PERKS = {
  barracks: { icon: '⚡', name: '兵营', brief: '产兵速度翻倍！', aiScore: 2.5 },
  mine:     { icon: '💰', name: '金矿', brief: '立刻获得 25 兵！', aiScore: 2.5 },
  fort:     { icon: '🛡️', name: '堡垒', brief: '受到的攻击减 30%！', aiScore: 1.5 },
  depot:    { icon: '🚀', name: '军火库', brief: '出兵携带 70% 兵力！', aiScore: 2 },
  // 塔楼/机场：剧情模式只来自地图字符（T/A），不参与随机分配；无尽模式大量出现
  tower:    { icon: '🗼', name: '塔楼', brief: '疯狂炮击周围 8 格的非我方地块！', aiScore: 3 },
  airport:  { icon: '✈️', name: '机场', brief: '出兵无视地形，直飞任何地盘！', aiScore: 2.5 },
};

/* ---------------- 地形机制数值（无尽远征） ---------------- */
const TERRAIN_CFG = {
  swampSpeed: 0.35,   // 行军经过沼泽的速度系数
  iceOpen: 10,        // 冰面可通行秒数，随后自动碎裂
  iceClosed: 10,      // 碎成水面的秒数，随后自动重新冻结（循环）
  towerInterval: 0.1, // 塔楼射击间隔（秒）
  towerDamage: 1,     // 塔楼每发击落的兵员数
  airportCap: 40,     // 机场驻军硬上限
  airportBatch: 64,   // 机场累计出发多少兵进入冷却
  airportCd: 20,      // 机场冷却秒数
};

// 随机分配的道具池（剧情模式与无尽模式通用；塔楼/机场只来自地图字符）
const RANDOM_PERKS = ['barracks', 'mine', 'fort', 'depot'];

/* ---------------- 盘外升级（升级点兑换，全局永久生效，仅玩家） ---------------- */
const UPGRADES = [
  { id: 'prod',  icon: '⚡', name: '征兵加速', max: 5,
    desc: '全部地盘产兵速度 +10% / 级' },
  { id: 'loot',  icon: '📦', name: '缴获补给', max: 5,
    desc: '每占领一块敌方地盘 +6 兵 / 级' },
  { id: 'start', icon: '🎒', name: '战备储备', max: 5,
    desc: '开局家园 +10 兵 / 级' },
  { id: 'cap',   icon: '🏗️', name: '扩容粮仓', max: 5,
    desc: '产兵上限 +5 / 级' },
  { id: 'march', icon: '💨', name: '行军加速', max: 5,
    desc: '出兵行军速度 +12% / 级' },
];
function upgCost(level) { return level * 3 + 3; } // 3/6/9/12/15
const FOLLOW_REWARD = 10; // 关注UP主奖励升级点

/* ---------------- 远征遗物（无尽远征层间三选一，仅本次远征生效） ---------------- */
// 数值加成类不设上限（想叠几个叠几个），全部线性叠加（绝不成倍乘方）；
// 解锁型效果（踏浪符/沼泽军靴）拿一次即满
const RELICS = [
  { id: 'prod',    icon: '⚡', name: '征兵军旗', max: Infinity, desc: '全部地盘产兵速度 +10%' },
  { id: 'march',   icon: '💨', name: '疾风军靴', max: Infinity, desc: '行军速度 +4%' },
  { id: 'start',   icon: '🎒', name: '战备辎重', max: Infinity, desc: '每层开局家园 +12 兵' },
  { id: 'cap',     icon: '🏗️', name: '扩容粮仓', max: Infinity, desc: '每块地盘产兵上限 +6' },
  { id: 'loot',    icon: '📦', name: '缴获清单', max: Infinity, desc: '每占领一块敌方地盘 +6 兵' },
  { id: 'tower',   icon: '🎯', name: '塔楼射表', max: Infinity, desc: '我方塔楼每发炮击伤害 +2' },
  { id: 'airport', icon: '🛫', name: '航空调度', max: Infinity, desc: '机场冷却 -15%（最低 3 秒），调度限额 +32 兵' },
  { id: 'neutral', icon: '🕊️', name: '怀柔诏书', max: Infinity, desc: '中立守军回复速度 -25%（最多压到 15%）' },
  { id: 'water',   icon: '🌊', name: '踏浪符',   max: 1, desc: '部队可以踩过碎裂的冰面，不再落水' },
  { id: 'swamp',   icon: '🥾', name: '沼泽军靴', max: 1, desc: '部队经过沼泽不再减速' },
];
const RELIC_BY_ID = {};
RELICS.forEach((r) => { RELIC_BY_ID[r.id] = r; });

// 遗物持有量 {id: 次数} → 引擎加成（与盘外升级叠加，createGame 的 mods 一并生效）。
// 百分比类全部按级数线性加减（第 n 级 = n × 每级数值），不做连乘
function relicMods(rel) {
  const n = (id) => (rel && rel[id]) || 0;
  return {
    prodMul: 1 + 0.10 * n('prod'),
    startBonus: 12 * n('start'),
    capBonus: 6 * n('cap'),
    speedBonus: 0.04 * n('march'),
    lootBonus: 6 * n('loot'),
    waterWalk: n('water') > 0,   // 踩水不落水（水面照样走）
    swampWalk: n('swamp') > 0,   // 沼泽不减速
    towerDmg: 2 * n('tower'),    // 我方塔楼每发炮击附加伤害
    airportCdMul: Math.max(0.15, 1 - 0.15 * n('airport')), // 线性减冷却，封底 3 秒
    airportBatchBonus: 32 * n('airport'),
    neutralRegenMul: Math.max(0.15, 1 - 0.25 * n('neutral')), // 线性压制，封底 15%
  };
}

// 遗物发放节点：第 1 层结算后选一次，之后每 2 层一次（1, 3, 5, 7, 9…奇数层）
function relicDue(depth) { return depth % 2 === 1; }

/* ---------------- 无尽远征难度调参（单一敌军 · 连续递增曲线） ---------------- */
const ENDLESS_TUNE = {
  aiIntervalMul: 0.6, // AI 决策间隔倍率：无尽远征里敌军出手明显更快
  regionsMax: 8,      // 敌军开局地盘数上限（1 + floor(层数/2)，再受地图规模约束）
  prodCap: 2.8,       // 敌军经济封顶（0.95 + 0.035×层，约 53 层到顶）
};

/* ---------------- 章节主题：地形风格 + 配色，让每章一眼可辨 ---------------- */
const CHAPTER_THEMES = {
  1: { name: '平原', sea: '#1c222b', neutral: '#a9aeb6' },
  2: { name: '迷雾林地', sea: '#1a1626', neutral: '#9d97b0' },
  3: { name: '碧水群岛', sea: '#14303a', neutral: '#b3a98a' },
  4: { name: '山岳要塞', sea: '#171d24', neutral: '#8f99a4' },
  5: { name: '灰烬终土', sea: '#251318', neutral: '#a8969a' },
  6: { name: '无尽远征', sea: '#101a1e', neutral: '#9aa5ad' },
};

/* ---------------- 剧情 ---------------- */
const STORY = {
  intro: {
    title: '序章 · 灰色世界',
    paras: [
      '很久以前，世界是一幅彩色拼图。每块地盘上都驻扎着圆滚滚的兵团，安居乐业。',
      '直到某天，「无聊大王」从灰雾中降临。他挥挥手，把世界的颜色一口吸走——大地变成灰色，士兵们连打哈欠都提不起劲。',
      '「不能再无聊下去了！」蓝色小兵第一个跳上高地，吹响了反击的号角。',
      '指挥官，蓝色兵团交给你了。夺回所有地盘，让世界重新上色！',
    ],
  },
  chapters: {
    1: {
      title: '第一章 · 灰色觉醒',
      paras: [
        '灰色大地边缘，蓝色兵团的大本营还剩最后一抹蓝。',
        '情报显示：驻守北境的是被灰雾腐化的「暴躁橙军团」——他们以前是种橙子的，现在只会跺脚吼叫。',
        '夺下他们的地盘，收编橙色的兵员，反击从这里开始！',
      ],
    },
    2: {
      title: '第二章 · 腐化军团',
      paras: [
        '橙色兵团加入了！但灰雾比想象中更深。',
        '西边，「诡异紫教团」整夜围着火堆念咒，把兵员念得晕头转向；东边，「贪婪绿商会」囤积了小山一样的兵员，一兵一卒也不肯分享。',
        '指挥官，两线作战开始了。稳住，我们能赢！',
      ],
    },
    3: {
      title: '第三章 · 碧水黄沙',
      paras: [
        '紫、绿、橙的兵团都归队了。联军推进到南方，遇到两支陌生势力。',
        '「青碧水军」扼守水道，来去如风；「沙金镖局」盘踞大漠，见钱眼开——但他们的颜色还没被灰雾吸干！',
        '外交官带回一句话：想让他们入伙，先在战场上赢他们一回。那就……恭敬不如从命！',
      ],
    },
    4: {
      title: '第四章 · 王都防线',
      paras: [
        '六色联军集结完毕，无聊大王的王都已在望。',
        '灰雾最深处，「大王亲卫队」筑起层层防线：边境烽火、铁壁走廊、群山隘口……每一条都是硬骨头。',
        '最难啃的骨头，往往最值得啃。突破防线，王都就是囊中之物！',
      ],
    },
    5: {
      title: '第五章 · 调色板决战',
      paras: [
        '防线崩塌，无聊大王终于从王座上站了起来。他打了个哈欠——已经无聊到懒得指挥了。',
        '灰烬荒原、断桥天险、迷宫回廊……他在王都周围布下最后的迷阵，还把吸走的颜色调成了对抗你的「调色板大军」。',
        '最后一战。把颜色还给世界！',
      ],
    },
  },
  ending: {
    title: '尾声 · 色彩复兴',
    paras: [
      '无聊大王被打喷的瞬间，灰雾「啵」地一声碎了。颜色像开闸的洪水一样涌回大地——红的、橙的、紫的、绿的、青的、金的，还有你最爱的那一抹蓝。',
      '士兵们开了三天三夜的庆功宴。至于无聊大王？他被聘为「派对气氛组组长」，正在学习怎么把气氛嗨起来。',
      '世界恢复了色彩。指挥官，这片大地会记住你的名字。',
      '—— 全剧终 ——（可以去关卡选择里挑战三星评价！）',
    ],
  },
  // 无尽远征开场（首次点「无尽远征」时播放）
  endless: {
    title: '序幕 · 无色深渊',
    paras: [
      '无聊大王倒台后，大家清点战场时才发现一件事：灰雾并不是他的本体——那只是他「喝」的东西。',
      '侦察兵一路追到世界尽头，找到了灰雾真正的源头：「无色深渊」。它就在那里，无穷无尽地往外冒着灰雾，谁也不知道喷了多少年，更不知道还会喷多少年。',
      '只要深渊还在冒，颜色就随时可能再被吸走一次。六色军团对视一眼，做出了共同的决定：远征。',
      '指挥官，前方是没有尽头的战场。你能走多深，世界就有多安全。出发吧！',
    ],
  },
};

/* ---------------- 关卡（5 章 × 5 关，每关手工设计的网格地图） ---------------- */
// map: 字符画地图，'#' = 地盘（正方形格子），'.' = 海洋
// anchor 均为地图比例坐标，须落在对应阵营应出现的区域附近
// diff: 0简单 1中等 2困难 3BOSS
function mkLevel(o) {
  const lv = Object.assign({
    playerStart: 15,
    neutralBase: 5,
    neutralFar: 16,
  }, o);
  lv.count = lv.map.join('').split('#').length - 1; // 地盘数（星级评价用）
  return lv;
}

const LEVELS = [
  // ============ 第一章 · 灰色觉醒（形状简单，教学节奏） ============
  mkLevel({ id: '1-1', chapter: 1, name: '团结平原', seed: 2101,
    map: [
      '####',
      '####',
      '####',
      '####',
    ],
    player: [0.5, 0.92],
    enemies: [{ color: 'orange', name: '暴躁橙军团', diff: 0, anchor: [0.5, 0.08], regions: 1 }] }),
  mkLevel({ id: '1-2', chapter: 1, name: '星角前哨', seed: 2102,
    map: [
      '..#..',
      '.###.',
      '#####',
      '#####',
      '.###.',
      '..#..',
    ],
    player: [0.5, 0.95],
    enemies: [{ color: 'orange', name: '暴躁橙军团', diff: 0, anchor: [0.5, 0.05], regions: 2 }] }),
  mkLevel({ id: '1-3', chapter: 1, name: '双子村落', seed: 2103, neutralFar: 10,
    map: [
      '##.##',
      '##.##',
      '#####',
      '##.##',
      '##.##',
    ],
    player: [0.12, 0.9],
    enemies: [
      { color: 'orange', name: '暴躁橙军团', diff: 0, anchor: [0.88, 0.1], regions: 1 },
      { color: 'purple', name: '诡异紫教团', diff: 0, anchor: [0.12, 0.1], regions: 1 },
    ] }),
  mkLevel({ id: '1-4', chapter: 1, name: '狭路争锋', seed: 2104,
    map: [
      '###..',
      '###..',
      '.###.',
      '.###.',
      '..###',
      '..###',
    ],
    player: [0.85, 0.92],
    enemies: [
      { color: 'orange', name: '暴躁橙军团', diff: 0, anchor: [0.1, 0.06], regions: 2 },
      { color: 'green', name: '贪婪绿商会', diff: 0, anchor: [0.9, 0.5], regions: 1 },
    ] }),
  mkLevel({ id: '1-5', chapter: 1, name: 'BOSS·暴躁橙将军', seed: 2105, boss: true,
    map: [
      '...#...',
      '..###..',
      '.#####.',
      '#######',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'orange', name: '暴躁橙将军', diff: 3, anchor: [0.5, 0.05], regions: 2, capitalStart: 20 },
      { color: 'purple', name: '诡异紫教团', diff: 0, anchor: [0.1, 0.5], regions: 1 },
    ] }),

  // ============ 第二章 · 腐化军团（走廊与交错地形） ============
  mkLevel({ id: '2-1', chapter: 2, name: '迷雾森林', seed: 2201,
    map: [
      '..##..',
      '..##..',
      '######',
      '######',
      '..##..',
      '..##..',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'purple', name: '诡异紫教团', diff: 1, anchor: [0.5, 0.05], regions: 2 },
      { color: 'orange', name: '橙军残部', diff: 0, anchor: [0.95, 0.5], regions: 1 },
    ] }),
  mkLevel({ id: '2-2', chapter: 2, name: '冰封峡道', seed: 2202, neutralFar: 12,
    map: [
      '######.',
      '######.',
      '...####',
      '...####',
    ],
    player: [0.85, 0.92],
    enemies: [
      { color: 'purple', name: '诡异紫教团', diff: 0, anchor: [0.88, 0.1], regions: 2 },
      { color: 'green', name: '贪婪绿商会', diff: 0, anchor: [0.1, 0.08], regions: 1 },
    ] }),
  mkLevel({ id: '2-3', chapter: 2, name: '三足鼎立', seed: 2203,
    map: [
      '#.#.#',
      '#.#.#',
      '#.#.#',
      '#####',
      '#####',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'purple', name: '诡异紫教团', diff: 1, anchor: [0.06, 0.06], regions: 2 },
      { color: 'orange', name: '橙军残部', diff: 1, anchor: [0.94, 0.06], regions: 2 },
    ] }),
  mkLevel({ id: '2-4', chapter: 2, name: '绿金商道', seed: 2204,
    map: [
      '#....#',
      '#....#',
      '######',
      '######',
      '#....#',
      '#....#',
    ],
    player: [0.92, 0.85],
    enemies: [
      { color: 'green', name: '贪婪绿商会', diff: 1, anchor: [0.08, 0.1], regions: 2 },
      { color: 'purple', name: '诡异紫教团', diff: 1, anchor: [0.08, 0.9], regions: 2 },
    ] }),
  mkLevel({ id: '2-5', chapter: 2, name: 'BOSS·贪婪绿商会', seed: 2205, boss: true,
    map: [
      '..##..',
      '..##..',
      '..##..',
      '..##..',
      '######',
      '######',
      '..##..',
      '..##..',
      '..##..',
      '..##..',
    ],
    player: [0.5, 0.97],
    enemies: [
      { color: 'green', name: '贪婪绿商会', diff: 3, anchor: [0.5, 0.03], regions: 2, capitalStart: 28 },
      { color: 'purple', name: '诡异紫教团', diff: 1, anchor: [0.15, 0.25], regions: 2 },
    ] }),

  // ============ 第三章 · 碧水群岛（岛屿 + 岛桥/湖湾） ============
  mkLevel({ id: '3-1', chapter: 3, name: '三岛水道', seed: 2301,
    map: [
      '.####.',
      '.####.',
      '..##..',
      '######',
      '..##..',
      '.####.',
      '.####.',
    ],
    player: [0.5, 0.5],
    enemies: [
      { color: 'teal', name: '青碧水军', diff: 1, anchor: [0.5, 0.05], regions: 2 },
      { color: 'yellow', name: '沙金镖局', diff: 0, anchor: [0.5, 0.95], regions: 1 },
    ] }),
  mkLevel({ id: '3-2', chapter: 3, name: '三屿水道', seed: 2302,
    map: [
      '.####.',
      '.####.',
      '..##..',
      '.####.',
      '.####.',
      '..##..',
      '.####.',
      '.####.',
    ],
    player: [0.5, 0.96],
    enemies: [
      { color: 'yellow', name: '沙金镖局', diff: 1, anchor: [0.5, 0.04], regions: 2 },
      { color: 'teal', name: '青碧水军', diff: 1, anchor: [0.3, 0.5], regions: 2 },
    ] }),
  mkLevel({ id: '3-3', chapter: 3, name: '星湾对峙', seed: 2303,
    map: [
      '#####',
      '##.##',
      '##.##',
      '##.##',
      '#####',
    ],
    player: [0.12, 0.5],
    enemies: [
      { color: 'teal', name: '青碧水军', diff: 1, anchor: [0.88, 0.14], regions: 2 },
      { color: 'yellow', name: '沙金镖局', diff: 1, anchor: [0.88, 0.86], regions: 2 },
    ] }),
  mkLevel({ id: '3-4', chapter: 3, name: '菱礁会盟', seed: 2304,
    map: [
      '...#...',
      '..###..',
      '.#####.',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'teal', name: '青碧水军', diff: 2, anchor: [0.5, 0.05], regions: 2 },
      { color: 'yellow', name: '沙金镖局', diff: 1, anchor: [0.93, 0.5], regions: 2 },
    ] }),
  mkLevel({ id: '3-5', chapter: 3, name: 'BOSS·青碧水帅', seed: 2305, boss: true, neutralFar: 10,
    map: [
      '###.....',
      '###.....',
      '###.....',
      '..#####.',
      '..#####.',
      '.....###',
      '.....###',
      '.....###',
    ],
    player: [0.85, 0.9],
    enemies: [
      { color: 'teal', name: '青碧水帅', diff: 3, anchor: [0.15, 0.1], regions: 2, capitalStart: 24 },
      { color: 'yellow', name: '沙金镖局', diff: 0, anchor: [0.82, 0.5], regions: 1 },
    ] }),

  // ============ 第四章 · 王都防线（壁垒、隘口、要塞环） ============
  mkLevel({ id: '4-1', chapter: 4, name: '边境烽火', seed: 2401, neutralFar: 18,
    map: [
      '##..##',
      '##..##',
      '##..##',
      '######',
      '######',
    ],
    player: [0.5, 0.94],
    enemies: [
      { color: 'red', name: '大王亲卫队', diff: 2, anchor: [0.1, 0.08], regions: 2 },
      { color: 'purple', name: '紫教团余党', diff: 0, anchor: [0.9, 0.08], regions: 1 },
      { color: 'green', name: '绿商会余党', diff: 1, anchor: [0.9, 0.6], regions: 1 },
    ] }),
  mkLevel({ id: '4-2', chapter: 4, name: '铁壁走廊', seed: 2402, neutralFar: 14,
    map: [
      '#######',
      '#.....#',
      '#.....#',
      '#######',
      '#.....#',
      '#.....#',
      '#######',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'red', name: '大王亲卫队', diff: 2, anchor: [0.06, 0.5], regions: 1 },
      { color: 'yellow', name: '沙金叛队', diff: 1, anchor: [0.5, 0.05], regions: 2 },
      { color: 'teal', name: '青碧叛流', diff: 1, anchor: [0.94, 0.5], regions: 2 },
    ] }),
  mkLevel({ id: '4-3', chapter: 4, name: '群山隘口', seed: 2403, neutralFar: 14,
    map: [
      '####..',
      '####..',
      '..####',
      '..####',
      '####..',
      '####..',
    ],
    player: [0.1, 0.94],
    enemies: [
      { color: 'red', name: '大王亲卫队', diff: 2, anchor: [0.1, 0.06], regions: 2 },
      { color: 'orange', name: '橙军叛徒', diff: 1, anchor: [0.9, 0.42], regions: 1 },
      { color: 'purple', name: '紫教团余党', diff: 1, anchor: [0.62, 0.94], regions: 1 },
    ] }),
  mkLevel({ id: '4-4', chapter: 4, name: '星环要塞', seed: 2404, neutralFar: 12,
    map: [
      '#######',
      '#.....#',
      '#.....#',
      '#.....#',
      '#.....#',
      '#######',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'red', name: '大王亲卫队', diff: 2, anchor: [0.5, 0.05], regions: 2 },
      { color: 'green', name: '绿商会余党', diff: 2, anchor: [0.05, 0.2], regions: 2 },
      { color: 'teal', name: '青碧叛流', diff: 2, anchor: [0.95, 0.2], regions: 2 },
    ] }),
  mkLevel({ id: '4-5', chapter: 4, name: 'BOSS·亲卫统帅', seed: 2405, boss: true, neutralFar: 14,
    map: [
      '#######',
      '#######',
      '..###..',
      '..###..',
      '..###..',
      '..###..',
      '..###..',
      '..###..',
    ],
    player: [0.5, 0.96],
    enemies: [
      { color: 'red', name: '亲卫统帅', diff: 3, anchor: [0.5, 0.03], regions: 2, capitalStart: 26 },
      { color: 'purple', name: '紫教团余党', diff: 1, anchor: [0.07, 0.13], regions: 1 },
      { color: 'yellow', name: '沙金叛队', diff: 1, anchor: [0.93, 0.13], regions: 1 },
    ] }),

  // ============ 第五章 · 调色板决战（迷宫、断桥、王座环） ============
  mkLevel({ id: '5-1', chapter: 5, name: '灰烬荒原', seed: 2501, neutralFar: 24,
    map: [
      '.###.',
      '#####',
      '#####',
      '#####',
      '#####',
      '.###.',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'red', name: '灰烬军团', diff: 2, anchor: [0.5, 0.05], regions: 3 },
      { color: 'orange', name: '调色橙军', diff: 2, anchor: [0.07, 0.3], regions: 2 },
      { color: 'teal', name: '调色青军', diff: 2, anchor: [0.93, 0.3], regions: 2 },
    ] }),
  mkLevel({ id: '5-2', chapter: 5, name: '断桥天险', seed: 2502, neutralFar: 16,
    map: [
      '##.##',
      '#####',
      '##.##',
      '#####',
      '##.##',
    ],
    player: [0.88, 0.5],
    enemies: [
      { color: 'red', name: '断桥守军', diff: 2, anchor: [0.12, 0.5], regions: 2 },
      { color: 'purple', name: '调色紫军', diff: 0, anchor: [0.12, 0.9], regions: 1 },
      { color: 'green', name: '调色绿军', diff: 0, anchor: [0.12, 0.1], regions: 1 },
    ] }),
  mkLevel({ id: '5-3', chapter: 5, name: '迷宫回廊', seed: 2503, neutralFar: 24,
    map: [
      '#####',
      '#.#.#',
      '#.#.#',
      '#####',
      '#.#.#',
      '#.#.#',
      '#####',
    ],
    player: [0.5, 0.95],
    enemies: [
      { color: 'red', name: '回廊卫队', diff: 2, anchor: [0.5, 0.05], regions: 2 },
      { color: 'yellow', name: '调色金军', diff: 2, anchor: [0.08, 0.13], regions: 2 },
      { color: 'teal', name: '调色青军', diff: 2, anchor: [0.92, 0.13], regions: 2 },
    ] }),
  mkLevel({ id: '5-4', chapter: 5, name: '调色板会战', seed: 2504, neutralFar: 16,
    map: [
      '#..#..#',
      '#..#..#',
      '#..#..#',
      '#######',
      '#######',
      '#..#..#',
      '#..#..#',
      '#..#..#',
    ],
    player: [0.08, 0.92],
    enemies: [
      { color: 'red', name: '亲卫禁军', diff: 1, anchor: [0.5, 0.04], regions: 2 },
      { color: 'orange', name: '调色橙军', diff: 1, anchor: [0.06, 0.08], regions: 1 },
      { color: 'purple', name: '调色紫军', diff: 1, anchor: [0.94, 0.08], regions: 1 },
      { color: 'green', name: '调色绿军', diff: 1, anchor: [0.92, 0.92], regions: 1 },
    ] }),
  // 终局·王者对决（1v1）：上下各一片 7×3 攒兵场，中间 4 行水面只架两座 1×4 的桥，
  // 全图仅两条通路——桥就是胜负手。桥面守军 100/200/200/100（玩家侧→大王侧），强攻前先攒兵
  mkLevel({ id: '5-5', chapter: 5, name: '终局·无聊大王', seed: 2505, boss: true, neutralFar: 18,
    map: [
      '#######',
      '#######',
      '#######',
      '..#.#..',
      '..#.#..',
      '..#.#..',
      '..#.#..',
      '#######',
      '#######',
      '#######',
    ],
    garrisons: {
      '2,6': 100, '2,5': 200, '2,4': 200, '2,3': 100,
      '4,6': 100, '4,5': 200, '4,4': 200, '4,3': 100,
    },
    player: [0.5, 0.97],
    enemies: [
      { color: 'red', name: '无聊大王', diff: 4, anchor: [0.5, 0.03], regions: 6, capitalStart: 35 },
    ] }),
];

// 星级评价的时间线（秒）：[三星线, 两星线]
function parTimes(level) {
  const base = 55 + level.count * 3.1 + (level.boss ? 25 : 0);
  return [base, base * 1.8];
}

function chapterOfIdx(idx) { return LEVELS[idx].chapter; }
