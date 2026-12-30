// 数值表：场景、能切的东西、升级和能力。不依赖浏览器，sim.mjs 也用它来模拟节奏。

export const LY = 9.461e17; // 1 光年 = 多少厘米
const M = 100;
const KM = 1e5;

/** 长度等级 → 一刀的长度（厘米）。第 1 级 1 厘米，每升一级翻一倍。 */
export const lengthOf = (lv) => Math.pow(2, lv - 1);

/** 场景按长度等级解锁。 */
export const SCENES = [
  { id: 'desk', name: '桌面', unlock: 1, blurb: '从一块橡皮开始' },
  { id: 'street', name: '街区', unlock: 8, blurb: '一刀 1.28 米，桌子放不下了' },
  { id: 'land', name: '山河', unlock: 16, blurb: '一刀 328 米，街区放不下了' },
  { id: 'planet', name: '星球', unlock: 25, blurb: '一刀 168 公里，地面放不下了' },
  { id: 'star', name: '星际', unlock: 37, blurb: '一刀 69 万公里，比月亮还远' },
];

/**
 * 能切的东西，每个场景里按从小到大排。size 是尺寸（厘米）：要切的次数 = 尺寸 ÷ 一刀的长度（向上取整）。
 * 每个场景开局只有第一样；后面的要先切开 req 个「上一样」，而且长度够（要切的次数 ≤ UNLOCK_GATE）才上场。
 * inner 是切面的颜色；motion 是它在场上怎么动（一样一种，动法写在 motion.js）；loot 表示切开有机会开出横财。
 * 星际那几样的尺寸是取整的大概数，正式用之前要再查一遍。
 */
export const OBJECTS = [
  // 桌面
  { id: 'eraser', scene: 0, name: '橡皮', size: 2, inner: 0xfff6ec, motion: 'hop' },
  { id: 'tape', scene: 0, name: '胶带卷', size: 5, inner: 0xf3e3b8, motion: 'wheel', req: 5 },
  { id: 'lock', scene: 0, name: 'U 型锁', size: 12, inner: 0xe8f4ff, motion: 'flip', req: 6 },
  { id: 'parcel', scene: 0, name: '快递箱', size: 30, inner: 0xd9b98a, motion: 'boxroll', loot: true, req: 6 },
  { id: 'melon', scene: 0, name: '西瓜', size: 40, inner: 0xf2475a, motion: 'roll', req: 6 },
  { id: 'cake', scene: 0, name: '三层蛋糕', size: 100, inner: 0xfff0c9, motion: 'waltz', req: 6 },
  // 街区
  { id: 'safe', scene: 1, name: '保险柜', size: 1.5 * M, inner: 0xe8f4ff, motion: 'stomp', loot: true },
  { id: 'car', scene: 1, name: '小轿车', size: 4.5 * M, inner: 0xe8f4ff, motion: 'drive', req: 5 },
  { id: 'bus', scene: 1, name: '公交车', size: 12 * M, inner: 0xe8f4ff, motion: 'route', req: 6 },
  { id: 'plane', scene: 1, name: '报废飞机', size: 35 * M, inner: 0xe8f4ff, motion: 'glide', req: 6 },
  { id: 'ruin', scene: 1, name: '烂尾楼', size: 100 * M, inner: 0xb9bcc2, motion: 'lurch', req: 6 },
  { id: 'stadium', scene: 1, name: '体育场', size: 300 * M, inner: 0xcfd6dc, motion: 'saucer', req: 6 },
  { id: 'bridge', scene: 1, name: '跨江大桥', size: 1.2 * KM, inner: 0xe8f4ff, motion: 'shuttle', req: 6 },
  // 山河
  { id: 'berg', scene: 2, name: '冰山', size: 600 * M, inner: 0xd9f6ff, motion: 'bob' },
  { id: 'rock', scene: 2, name: '石山', size: 2 * KM, inner: 0xa98f78, motion: 'quake', req: 5 },
  { id: 'peak', scene: 2, name: '雪山', size: 8 * KM, inner: 0x8f7f76, motion: 'heave', req: 6 },
  { id: 'isle', scene: 2, name: '海岛', size: 30 * KM, inner: 0xc7a877, motion: 'swim', req: 6 },
  { id: 'shelf', scene: 2, name: '大冰原', size: 120 * KM, inner: 0xbfeeff, motion: 'skate', req: 6 },
  { id: 'range', scene: 2, name: '山脉', size: 600 * KM, inner: 0x9a8474, motion: 'slither', req: 6 },
  // 星球
  { id: 'asteroid', scene: 3, name: '小行星', size: 500 * KM, inner: 0x6b5b52, motion: 'orbit:tumble' },
  { id: 'icemoon', scene: 3, name: '冰卫星', size: 1500 * KM, inner: 0x9fd4ee, motion: 'orbit:loop', req: 5 },
  { id: 'moon', scene: 3, name: '月亮', size: 3474 * KM, inner: 0x77787f, motion: 'orbit:lock', req: 6 },
  { id: 'earth', scene: 3, name: '地球', size: 12742 * KM, inner: 0xffb347, motion: 'orbit:tilt', heals: true, req: 6 },
  { id: 'ringed', scene: 3, name: '带环行星', size: 120000 * KM, inner: 0xe9c98a, motion: 'orbit:precess', req: 3 },
  { id: 'earthmoon', scene: 3, name: '地月系', size: 768000 * KM, inner: 0xbfd8ff, motion: 'orbit:pair', req: 6 },
  // 星际
  { id: 'sun', scene: 4, name: '黄矮星', size: 1.39e6 * KM, inner: 0xfff3b0, motion: 'pulse' },
  { id: 'orangegiant', scene: 4, name: '橙巨星', size: 3.5e7 * KM, inner: 0xffe0b0, motion: 'throb', req: 5 },
  { id: 'bluegiant', scene: 4, name: '蓝巨星', size: 1e8 * KM, inner: 0xe6f2ff, motion: 'dart', req: 6 },
  { id: 'redgiant', scene: 4, name: '红超巨星', size: 1e9 * KM, inner: 0xffd0a0, motion: 'swell', req: 6 },
  { id: 'system', scene: 4, name: '行星系', size: 9e9 * KM, inner: 0xfff3b0, motion: 'disc', req: 6 },
  { id: 'disk', scene: 4, name: '原行星盘', size: 1.5e11 * KM, inner: 0xffd9a0, motion: 'coin', req: 6 },
  { id: 'comets', scene: 4, name: '彗星云', size: 0.3 * LY, inner: 0xdff6ff, motion: 'swoop', req: 6 },
  { id: 'nebula', scene: 4, name: '星云', size: 3 * LY, inner: 0xffc9f0, motion: 'billow', req: 6 },
  // 外星人的晚餐：尺寸填的是距离。长度不到 4.24 光年够不着，够到了一刀切开。
  { id: 'dinner', scene: 4, name: '外星人的晚餐', size: 4.24 * LY, inner: 0xc8e86a, motion: 'drift', reach: true },
];

/** 新东西上场的门槛：按当前长度要切的次数不超过这个数。 */
export const UNLOCK_GATE = 32;
/** 场上只出最新解锁的这么多样，旧的退场。 */
export const POOL = 3;
/** 外星人的晚餐从长度等级 55 起出现在远处（够不着），等级 63 够到。 */
export const DINNER_SHOW = 55;
export const MAX_LEVEL = 63;

export function needCuts(def, L) {
  if (def.reach) return L >= def.size ? 1 : Infinity;
  return Math.max(1, Math.ceil(def.size / L));
}

/** 切开一个的基础奖励。指数大于 1：同样一刀，切大的更划算。 */
export function valueOf(def) {
  const v = 2 * Math.pow(def.size, 1.25);
  return v < 1000 ? Math.round(v) : v;
}

export const sceneDefs = (idx) => OBJECTS.filter((d) => d.scene === idx && !d.reach);

export function isUnlocked(st, def) {
  return sceneDefs(def.scene)[0] === def || !!st.got[def.id];
}

/** 检查当前场景有没有新东西该上场了，返回这次新解锁的。 */
export function tryUnlock(st, sceneIdx) {
  const defs = sceneDefs(sceneIdx);
  const L = lengthOf(levelOf(st));
  const out = [];
  for (let i = 1; i < defs.length; i++) {
    const d = defs[i];
    if (st.got[d.id]) continue;
    if ((st.seen[defs[i - 1].id] || 0) >= d.req && needCuts(d, L) <= UNLOCK_GATE) {
      st.got[d.id] = true;
      out.push(d);
    } else break;
  }
  return out;
}

/** 场上会出的东西（最新的在前）和各自的出现权重。 */
export function pool(st, sceneIdx) {
  const defs = sceneDefs(sceneIdx).filter((d) => isUnlocked(st, d));
  return defs
    .slice(-POOL)
    .reverse()
    .map((def, i) => ({ def, w: [1.3, 1, 0.7][i] }));
}

/** 眼下的小目标：下一样东西怎么解锁，或者下一个场景还差几级。 */
export function nextGoal(st, sceneIdx) {
  const lv = levelOf(st);
  const L = lengthOf(lv);
  const defs = sceneDefs(sceneIdx);
  const i = defs.findIndex((d, k) => k > 0 && !st.got[d.id]);
  if (i > 0) {
    const d = defs[i], prev = defs[i - 1];
    const have = Math.min(d.req, st.seen[prev.id] || 0);
    if (have < d.req) return { kind: 'count', def: d, prev, have, need: d.req };
    return { kind: 'len', def: d, levels: Math.ceil(Math.log2(d.size / UNLOCK_GATE / L)) };
  }
  const next = SCENES[sceneIdx + 1];
  if (next) return { kind: 'scene', scene: next, levels: next.unlock - lv, base: SCENES[sceneIdx].unlock };
  if (lv < MAX_LEVEL) return { kind: 'reach', levels: MAX_LEVEL - lv };
  return { kind: 'done' };
}

export function sceneForLevel(lv) {
  let s = 0;
  for (let i = 0; i < SCENES.length; i++) if (lv >= SCENES[i].unlock) s = i;
  return s;
}

// ───────── 长度和技能树 ─────────

const ENV = globalThis.process?.env ?? {}; // 只给 sim.mjs 调参用
const LEN_BASE = Number(ENV.LEN_BASE ?? 36);
const LEN_GROWTH = Number(ENV.LEN_GROWTH ?? 2.95);
/** 把长度从 lv 级升到 lv+1 级的价格（lv 可以是小数，给技能定价用）。 */
export const lengthCost = (lv) => LEN_BASE * Math.pow(LEN_GROWTH, lv - 1);

// 各项技能的效果（k 是等级）
export const stockCount = (k) => 3 + k;
export const dayLength = (k) => 30 + 2 * Math.min(k, 6); // 熬夜：一档 2 秒，点满 42 秒（原来一档 4 秒、点满 62 秒，一局太长）
export const agentMul = (k) => Math.pow(1.3, k);
export const comboPct = (k) => [0, 0.03, 0.05, 0.07][k];
export const COMBO_CAP = 30;
export const COMBO_WINDOW = 1.6; // 这么多秒内没再切开东西，连击就断
export const rushDur = (k) => [0, 5, 7, 9][k];
export const wideMul = (k) => 1 + 0.15 * k;
export const heavyEvery = (k) => [0, 6, 5, 4][k];
export const HEAVY_MUL = 3;
export const splashCuts = (k) => k;
export const executePct = (k) => [0, 0.15, 0.25, 0.35][k];
export const zeroPct = (k) => [0, 0.2, 0.26, 0.32, 0.38, 0.44][k];
export const zeroCd = (k) => [0, 16, 15, 14, 13, 12][k];
export const echoPow = (k) => [0, 0.5, 0.75, 1][k];
export const zgoldMul = (k) => [1, 1.5, 2, 2.5][k];
export const frenzyDur = (k) => [0, 4, 5, 6, 7, 8][k];
export const FRENZY_MUL = 3;
export const frenzyCd = (k) => [24, 20, 16][k];
export const fgoldMul = (k) => [1, 1.5, 2][k];
export const helperGap = (k) => [Infinity, 1.2, 0.9, 0.7, 0.55, 0.45, 0.36][k];
export const helperPow = (k) => 1 + k;
export const critChance = (k) => 0.05 * k;
export const critMul = (k) => [5, 7, 9, 12][k];
export const lootChance = (k) => [0, 0.02, 0.04, 0.06][k];
export const hotGap = (k) => 1 - 0.13 * k;
export const hotDur = (k) => 8 + 2 * k;
export const goldTime = (k) => [0, 2, 3, 4][k];
export const GOLD_TIME_CAP = 10; // 加时一天最多加这么多秒
// 后期才点得起的三样（价格都挂在星球那一档以后）
export const novaGap = (k) => [Infinity, 20, 15, 11][k]; // 每隔几秒飞来一颗超新星
export const novaMul = (k) => [1, 1, 1.5, 2][k]; // 被它炸开的东西，收益乘几
export const meteorGap = (k) => [Infinity, 24, 19, 15][k]; // 每隔几秒一阵流星雨
export const meteorCount = (k) => [0, 14, 19, 24][k]; // 一阵有几颗
export const comboBoomEvery = (k) => [0, 30, 25, 20][k]; // 连击每满这么多层炸一次
export const fameMul = (k) => Math.pow(2, k); // 火到外星：全部收益再翻倍，一档翻一倍
const pct = (x) => `${Math.round(x * 100)}%`;

export const LEN = { id: 'len', name: '长度 ×2', icon: '📏', max: MAX_LEVEL - 1, at: 1, step: 1, mul: 1 };

/**
 * 技能树。req 是上一级节点（root 是中间的起点）：上一级点过了，这一个才能点。
 * x、y 是在树上的位置（格）。key 是主动技能的按键。
 * 第 k 档的价格 = mul × 长度第 (at + step·k) 级的价格：大概在玩家长度到那一级时买得起。
 */
export const TREE = [
  // 经营（左上）
  { id: 'stock', req: 'root', x: -1.3, y: -0.4, name: '上货', icon: '📦', max: 9, at: 1, step: 2.3, mul: 0.5,
    desc: (k) => `场上同时多一样东西（${stockCount(k)} → ${stockCount(k + 1)} 样）` },
  { id: 'agent', req: 'stock', x: -2.5, y: -0.9, name: '经纪人大刘', icon: '🕶', max: 16, at: 2, step: 3.6, mul: 0.8,
    desc: (k) => `全部收益 ×${agentMul(k + 1).toFixed(2)}` },
  { id: 'late', req: 'agent', x: -3.7, y: -1.2, name: '熬夜', icon: '🌙', max: 6, at: 4, step: 6, mul: 0.6,
    desc: (k) => `每天多切 2 秒（${dayLength(k)} → ${dayLength(k + 1)} 秒）` },
  { id: 'combo', req: 'stock', x: -2.5, y: 0.15, name: '连击', icon: '🔥', max: 3, at: 7, step: 9, mul: 0.8,
    desc: (k) => `连着切开不停手：每层连击收益 +${pct(comboPct(k + 1))}，最多 ${COMBO_CAP} 层` },
  { id: 'rush', req: 'combo', x: -3.7, y: 0.3, name: '开门红', icon: '🧧', max: 3, at: 9, step: 9, mul: 0.7,
    desc: (k) => `每天开头 ${rushDur(k + 1)} 秒，收益 ×2` },
  { id: 'comboboom', req: 'rush', x: -4.45, y: -0.4, name: '连击爆发', icon: '🎆', max: 3, at: 28, step: 5, mul: 1.2,
    desc: (k) => `连击每满 ${comboBoomEvery(k + 1)} 层炸出一圈气浪：周围的东西直接切开，再喷一把金币` },
  // 星际阶段才点得起：别的技能到这时差不多都点满了，长度的价格又一级比一级贵得快，靠它把收益补上来
  { id: 'fame', req: 'late', x: -3.8, y: -2.45, name: '火到外星', icon: '👽', max: 5, at: 46, step: 3.5, mul: 1.2,
    desc: (k) => `全部收益 ×${fameMul(k + 1)}${k ? `（现在 ×${fameMul(k)}）` : ''}` },
  // 刀法（右上）
  { id: 'wide', req: 'root', x: 1.3, y: -0.4, name: '刀光', icon: '🗡', max: 5, at: 5, step: 8, mul: 0.5,
    desc: (k) => `刀光更宽，更容易划到（+${(k + 1) * 15}%）` },
  { id: 'heavy', req: 'wide', x: 2.5, y: -0.9, name: '重刀', icon: '🪓', max: 3, at: 8, step: 9, mul: 0.9,
    desc: (k) => `你每划中 ${heavyEvery(k + 1)} 刀，就有一刀是重刀，算 ${HEAVY_MUL} 刀` },
  { id: 'execute', req: 'heavy', x: 3.7, y: -1.2, name: '收刀', icon: '🎯', max: 3, at: 18, step: 8, mul: 1,
    desc: (k) => `东西只剩 ${pct(executePct(k + 1))} 没切时，直接切开` },
  { id: 'twin', req: 'wide', x: 2.5, y: 0.15, name: '双刀', icon: '⚔️', max: 3, at: 11, step: 12, mul: 1.5,
    desc: (k) => ['多一道镜像刀光，跟着你对称地切', '再多一道左右镜像的刀光（共 3 道）', '再多一道上下镜像的刀光（共 4 道）'][k] },
  { id: 'splash', req: 'twin', x: 3.7, y: 0.3, name: '余波', icon: '💥', max: 5, at: 14, step: 7, mul: 1,
    desc: (k) => `切开一样东西时，旁边的东西各挨 ${splashCuts(k + 1)} 刀` },
  // 主动技（上）
  { id: 'zero', req: 'root', x: 0, y: -1.25, name: '零点那一刀', icon: '🕛', key: '空格', max: 5, at: 3, step: 7, mul: 1.1,
    desc: (k) => `发动后一刀横扫全场：每样东西直接切掉 ${pct(zeroPct(k + 1))}，冷却 ${zeroCd(k + 1)} 秒` },
  { id: 'zgold', req: 'zero', x: 0, y: -2.45, name: '全网直播', icon: '📡', max: 3, at: 16, step: 10, mul: 1,
    desc: (k) => `被零点那一刀切开的东西，收益 ×${zgoldMul(k + 1)}` },
  { id: 'zecho', req: 'zero', x: -1.1, y: -2.2, name: '回声', icon: '〰️', max: 3, at: 12, step: 10, mul: 1.2,
    desc: (k) => `零点那一刀扫完，过一秒半原路再扫回来一次，威力 ${pct(echoPow(k + 1))}` },
  { id: 'zcross', req: 'zecho', x: -2.2, y: -2.75, name: '十字斩', icon: '✖️', max: 1, at: 22, step: 0, mul: 1.5,
    desc: () => '零点那一刀同时从上往下再劈一道' },
  { id: 'frenzy', req: 'zero', x: 1.1, y: -2.2, name: '乱刀', icon: '🌀', key: 'E', max: 5, at: 19, step: 6, mul: 1.2,
    desc: (k) => `发动后进入乱刀：${frenzyDur(k + 1)} 秒内每一刀算 ${FRENZY_MUL} 刀` },
  { id: 'fcd', req: 'frenzy', x: 2.2, y: -2.75, name: '手熟', icon: '⏱', max: 2, at: 26, step: 8, mul: 1,
    desc: (k) => `乱刀冷却 ${frenzyCd(k)} → ${frenzyCd(k + 1)} 秒` },
  { id: 'fgold', req: 'frenzy', x: 2.3, y: -1.9, name: '杀红了眼', icon: '👹', max: 2, at: 30, step: 9, mul: 1,
    desc: (k) => `乱刀期间收益 ×${fgoldMul(k + 1)}` },
  // 帮手（右下）
  { id: 'helper', req: 'root', x: 1.0, y: 1.2, name: '大刘的美工刀', icon: '🔪', max: 6, at: 8, step: 6, mul: 1,
    desc: (k) => `大刘帮你切：每 ${helperGap(k + 1)} 秒自动给一样东西来一刀` },
  { id: 'hpower', req: 'helper', x: 2.2, y: 1.6, name: '磨刀', icon: '🪨', max: 3, at: 15, step: 9, mul: 1,
    desc: (k) => `帮手每次出手算 ${helperPow(k + 1)} 刀` },
  { id: 'helper2', req: 'helper', x: 1.2, y: 2.4, name: '江禾也来帮忙', icon: '✂️', max: 1, at: 22, step: 0, mul: 1.4,
    desc: () => '多一个帮手，和大刘各切各的' },
  // 运气（左下）
  { id: 'mirror', req: 'root', x: -1.0, y: 1.2, name: '镜面切口', icon: '✨', max: 6, at: 6, step: 8, mul: 0.8,
    desc: (k) => `${pct(critChance(k + 1))} 概率切出镜面，奖励翻好几倍` },
  { id: 'mirrormul', req: 'mirror', x: -1.2, y: 2.4, name: '照得见人', icon: '🪞', max: 3, at: 14, step: 11, mul: 1,
    desc: (k) => `镜面切口的奖励 ×${critMul(k)} → ×${critMul(k + 1)}` },
  { id: 'loot', req: 'mirror', x: -2.2, y: 1.6, name: '横财', icon: '💰', max: 3, at: 10, step: 10, mul: 0.8,
    desc: (k) => `不管切开什么，都有 ${pct(lootChance(k + 1))} 概率开出横财（×10）` },
  { id: 'hot', req: 'loot', x: -3.4, y: 1.35, name: '热搜体质', icon: '📈', max: 4, at: 17, step: 8, mul: 0.8,
    desc: (k) => `金色目标来得更勤，热搜持续 ${hotDur(k + 1)} 秒` },
  { id: 'goldtime', req: 'hot', x: -4.3, y: 2.2, name: '加时', icon: '⏳', max: 3, at: 21, step: 9, mul: 0.8,
    desc: (k) => `每切开一个金色目标，今天多 ${goldTime(k + 1)} 秒（一天最多加 ${GOLD_TIME_CAP} 秒）` },
  // 天象（正下方）：很贵，到星球前后才点得起
  { id: 'nova', req: 'root', x: 0, y: 1.45, name: '超新星', icon: '🌟', max: 3, at: 25, step: 4, mul: 1.5,
    desc: (k) => `每 ${novaGap(k + 1)} 秒飞来一颗超新星：切开它，全场的东西一起炸开${novaMul(k + 1) > 1 ? `，炸开的收益 ×${novaMul(k + 1)}` : ''}` },
  { id: 'meteor', req: 'nova', x: 0, y: 2.45, name: '流星雨', icon: '☄️', max: 3, at: 31, step: 4, mul: 1.3,
    desc: (k) => `每 ${meteorGap(k + 1)} 秒来一阵流星雨：${meteorCount(k + 1)} 颗流星横穿全场，一刀一个` },
];

// 不在图鉴里的特殊目标：大小在上场时按当前场景定（见 main.js）
export const NOVA = { id: 'nova', name: '超新星', inner: 0xfff3b0, motion: 'drift', special: true };
export const METEOR = { id: 'meteor', name: '流星', inner: 0x6b5b52, motion: 'drift', special: true };

export const nodeOf = (id) => (id === 'len' ? LEN : TREE.find((n) => n.id === id));
export const costOf = (u, k) => u.mul * lengthCost(u.at + u.step * k);
/** 这个节点能不能点：上一级点过了（或者它直接连着起点）。 */
export const canBuy = (st, n) => n.req === 'root' || st.up[n.req] > 0;
/** 看不看得见：能点的看得见；再往外一层只露个问号。 */
export const isHinted = (st, n) => !canBuy(st, n) && canBuy(st, nodeOf(n.req));

export function newState() {
  const up = { len: 0 };
  for (const n of TREE) up[n.id] = 0;
  return {
    v: 3,
    money: 0,
    day: 1,
    up,
    seen: {}, // 图鉴：id → 切开过几个
    met: {}, // 上过场的东西
    got: {}, // 按条件解锁了的东西
    shop: {}, // 在技能树上见过的节点（用来标「新」）
    scene: 0, // 到过的最远场景
    social: 0, // 做完了解锁山河的任务（关注作者、给视频点赞收藏）
    earthBonus: false, // 第一次切地球后的永久加成
    ended: false, // 看过结局
    total: 0, // 一共挣过多少钱（只涨不跌）
    gen: 0, // 第几次重新开始：云存档和本地存档比新旧时先比这个，再比 total
  };
}

export const levelOf = (st) => st.up.len + 1;

/** 所有倍率乘起来（不含暴击、热搜、连击这些临时的）。 */
export function incomeMul(st) {
  return agentMul(st.up.agent) * fameMul(st.up.fame || 0) * (st.earthBonus ? 2 : 1);
}

// ───────── 显示 ─────────

function sig(n) {
  if (n >= 1000) return Math.round(n).toLocaleString('en-US');
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) return String(Math.round(n * 10) / 10);
  return String(Math.round(n * 100) / 100);
}

/** 长度：厘米 / 米 / 公里 / 万公里 / 亿公里 / 光年。 */
export function fmtLen(cm) {
  if (cm < 100) return `${sig(cm)} 厘米`;
  if (cm < 1e5) return `${sig(cm / 100)} 米`;
  if (cm < 1e9) return `${sig(cm / 1e5)} 公里`;
  if (cm < 1e13) return `${sig(cm / 1e9)} 万公里`;
  if (cm < 0.1 * LY) return `${sig(cm / 1e13)} 亿公里`;
  return `${sig(cm / LY)} 光年`;
}

const UNITS = ['', '万', '亿', '万亿', '亿亿', '万亿亿', '亿亿亿', '万亿亿亿'];

export function fmtMoney(n) {
  if (!isFinite(n)) return '∞';
  n = Math.floor(n);
  if (n < 10000) return String(n);
  let u = 0;
  while (n >= 10000 && u < UNITS.length - 1) {
    n /= 10000;
    u++;
  }
  return `${sig(n)}${UNITS[u]}`;
}
