/**
 * 《千问大小姐今天又被逼改 1 亿页 PPT！》核心数值与成长规则（纯函数模块，支持浏览器与 Node 单测）
 */

export const GOAL_PAGES = 100_000_000; // 1 亿页终极目标
export const MAX_OFFLINE_SEC = 8 * 3600; // 最高 8 小时离线算力收益
export const SAVE_KEY = 'qwen-miss-ppt:toy:v1';

/** 五阶手持法宝进化 */
export const WEAPONS = [
  {
    id: 0,
    name: '素白折扇',
    desc: '轻摇玉骨扇，清雅改稿 1 页起步',
    cost: 0,
    power: 1,
    radius: 68,
    trailA: '#a8d8ff',
    trailB: '#ffffff',
    autoBolts: 0,
    vortex: 0,
    redInstant: false,
  },
  {
    id: 1,
    name: '鎏金双扇',
    desc: '蓝紫双轨扇气，单刀 25 页 · 范围 +38%',
    cost: 800,
    power: 25,
    radius: 94,
    trailA: '#8b6bff',
    trailB: '#ffd86b',
    autoBolts: 0,
    vortex: 0,
    redInstant: false,
  },
  {
    id: 2,
    name: '十里芭蕉风',
    desc: '划屏卷起国风旋风吸聚周围文件 · 800 页/刀',
    cost: 35_000,
    power: 800,
    radius: 122,
    trailA: '#64e5ff',
    trailB: '#b97aff',
    autoBolts: 0,
    vortex: 175,
    redInstant: false,
  },
  {
    id: 3,
    name: '星环算力扇',
    desc: '每刀附带 3 道自动锁敌星环激光 · 2.5 万页/刀',
    cost: 1_200_000,
    power: 25_000,
    radius: 138,
    trailA: '#7a5cff',
    trailB: '#ffe27a',
    autoBolts: 3,
    vortex: 195,
    redInstant: false,
  },
  {
    id: 4,
    name: '豪门无限黑卡',
    desc: '拿钱把甲方红单秒变「一稿过」· 65 万页/刀',
    cost: 28_000_000,
    power: 650_000,
    radius: 158,
    trailA: '#ffd24c',
    trailB: '#ff6495',
    autoBolts: 5,
    vortex: 225,
    redInstant: true,
  },
];

/** 六类全自动打工 / 算力军团 */
export const HELPERS = [
  {
    id: 'tea_team',
    icon: '🧋',
    name: '奶茶配送队',
    desc: '定时投喂奶茶回优雅值并充能暴走',
    unlockPages: 0,
    baseCost: 50,
    growth: 1.18,
    basePps: 5,
    passive: '定期自动回优雅值 + 充能',
  },
  {
    id: 'fan_clones',
    icon: '🪭',
    name: '折扇小分身',
    desc: '场上巡逻自动追着 PPT 啪啪盖章',
    unlockPages: 400,
    baseCost: 600,
    growth: 1.18,
    basePps: 65,
    passive: '自动飞扇切碎场上文件',
  },
  {
    id: 'debug_arms',
    icon: '💻',
    name: '深夜 Debug 机械臂',
    desc: '专克红色高血量「祖传屎山代码」',
    unlockPages: 8_000,
    baseCost: 8_500,
    growth: 1.18,
    basePps: 950,
    passive: '代码卡伤害 ×2',
  },
  {
    id: 'template_mill',
    icon: '📑',
    name: '全自动套模板机',
    desc: '高速打印机每秒轰出成叠金色终稿',
    unlockPages: 180_000,
    baseCost: 140_000,
    growth: 1.18,
    basePps: 16_000,
    passive: '全军团产出稳定暴涨',
  },
  {
    id: 'gpu_palace',
    icon: '☁️',
    name: '云端万卡算力机房',
    desc: '场景升级赛博算力殿堂 · 数据流清场',
    unlockPages: 2_800_000,
    baseCost: 2_400_000,
    growth: 1.18,
    basePps: 290_000,
    passive: '全屏算力光束连击',
  },
  {
    id: 'pr_squad',
    icon: '👑',
    name: '豪门公关团',
    desc: '把「甲方再改一版」直接谈判成一稿过',
    unlockPages: 22_000_000,
    baseCost: 32_000_000,
    growth: 1.18,
    basePps: 4_200_000,
    passive: '自动感化甲方红卡',
  },
];

/** 六大职场噩梦 Boss 单 */
export const BOSSES = [
  {
    id: 0,
    threshold: 10_000,
    name: '「五彩斑斓的黑」需求单',
    sub: '甲方：感觉再大气一点，要有呼吸感！',
    maxHp: 35,
    timeLimit: 22,
    rewardPages: 6_000,
    voiceIntro: 'v_help_4',
    taunts: ['再大气一点！', '感觉不对', '要高级感', '五彩斑斓的黑！'],
    perkDesc: '击破赏 6,000 页 + 解锁深夜 Debug 机械臂',
  },
  {
    id: 1,
    threshold: 500_000,
    name: '「凌晨 4 点急要 200 页总结」',
    sub: '老板：不急，天亮前发我邮箱就行～',
    maxHp: 50,
    timeLimit: 22,
    rewardPages: 280_000,
    voiceIntro: 'v_help_2',
    taunts: ['天亮前要！', '加点数据图', '字再大点', '再润色一下'],
    perkDesc: '击破赏 28 万页 + 场景进化「深夜战场」',
  },
  {
    id: 2,
    threshold: 5_000_000,
    name: '「祖传屎山代码 999+ 报错」',
    sub: '程序员：别删那行注释，删了全站就崩！',
    maxHp: 68,
    timeLimit: 24,
    rewardPages: 2_200_000,
    voiceIntro: 'v_help_3',
    taunts: ['Error 404', 'NullPointer', '谁改的生产库?!', '本地明明能跑!'],
    perkDesc: '击破赏 220 万页 + 永久暴击率 +20%',
  },
  {
    id: 3,
    threshold: 20_000_000,
    name: '「导师批注：写得很好，建议重写」',
    sub: '甲方/导师：还是用回我们第一版吧！',
    maxHp: 82,
    timeLimit: 24,
    rewardPages: 9_000_000,
    voiceIntro: 'v_help_5',
    taunts: ['用回第一版！', '查重98%', '重写一遍', '格式全错了'],
    fakeRevive: true,
    perkDesc: '击破赏 900 万页 + 场景进化「万卡算力殿堂」',
  },
  {
    id: 4,
    threshold: 50_000_000,
    name: '「全网同时喊：千问帮我！」过载潮',
    sub: '全网打工人：大小姐救命！！',
    maxHp: 105,
    timeLimit: 25,
    rewardPages: 22_000_000,
    voiceIntro: 'v_help_1',
    taunts: ['千问帮我！', '帮我改PPT！', '帮我请假！', '请喝奶茶！'],
    perkDesc: '击破赏 2,200 万页 + 暴走无双延长至 15 秒',
  },
  {
    id: 5,
    threshold: 100_000_000,
    name: '「终极甲方大总管：再改最后一版！」',
    sub: '黑心甲方：再加 1 亿页，明天早上给我！',
    maxHp: 120,
    timeLimit: 28,
    rewardPages: 50_000_000,
    voiceIntro: 'v_help_5',
    taunts: ['再改最后一版！', '明天早上交！', '免费加班！', '字号调大0.5px'],
    isFinal: true,
    perkDesc: '触发【1 亿页掀桌彩漫终局】+ 解锁无限黑卡女皇皮肤与二周目转生！',
  },
];

/** 计算某类军团当前购买单价 */
export function helperCost(helperIndex, ownedCount) {
  const h = HELPERS[helperIndex];
  return Math.floor(h.baseCost * Math.pow(h.growth, ownedCount));
}

/** 里程碑倍率：每满 10 / 25 / 50 级分别 ×2 */
export function milestoneMult(ownedCount) {
  let m = 1;
  if (ownedCount >= 10) m *= 2;
  if (ownedCount >= 25) m *= 2;
  if (ownedCount >= 50) m *= 2;
  return m;
}

/** 二周目奶茶帝国永久倍率 */
export function rebirthMult(rebirths) {
  return Math.pow(3, Math.max(0, rebirths || 0));
}

/** 单个军团当前贡献（页/秒） */
export function helperPps(helperIndex, ownedCount, state) {
  if (ownedCount <= 0) return 0;
  const h = HELPERS[helperIndex];
  let mult = milestoneMult(ownedCount) * rebirthMult(state.rebirths);
  if (state.buffs && state.buffs.doubleUntil > state.now) mult *= 2;
  if (state.buffs && state.buffs.gpuBoostUntil > state.now && helperIndex >= 4) mult *= 2;
  if (state.burstLeft > 0) mult *= 2.5;
  return h.basePps * ownedCount * mult;
}

/** 全部军团合计秒产（页/秒） */
export function totalPps(state) {
  let sum = 0;
  for (let i = 0; i < HELPERS.length; i++) {
    sum += helperPps(i, state.helpers[i] || 0, state);
  }
  return sum;
}

/** 当前单次手动划屏基础页数（含连击、暴击、暴走、转生加成） */
export function slicePower(state, fileMult = 1, isCrit = false) {
  const w = WEAPONS[state.weapon] || WEAPONS[0];
  const comboBonus = 1 + Math.min(4, Math.floor((state.combo || 0) / 10) * 0.5);
  let mult = comboBonus * fileMult * rebirthMult(state.rebirths);
  if (state.burstLeft > 0) mult *= 2.5;
  if (state.buffs && state.buffs.doubleUntil > state.now) mult *= 2;
  if (isCrit) mult *= 2.2;
  // 让手操在中后期也永远有爽感：额外叠加 6% 的当前每秒产出
  const base = w.power + totalPps(state) * 0.06;
  return Math.max(1, Math.round(base * mult));
}

/** 暴击概率 */
export function critChance(state) {
  let c = 0.12 + state.weapon * 0.04;
  if ((state.defeatedBosses || []).includes(2)) c += 0.20;
  if (state.buffs && state.buffs.critUntil > state.now) c += 0.55;
  return Math.min(0.95, c);
}

/** 当前背景阶段索引：0=豪门闺房, 1=深夜战场, 2=万卡算力殿堂 */
export function stageTier(state) {
  const p = state.totalPages || 0;
  if (p >= 20_000_000 || (state.helpers[4] || 0) >= 1 || (state.defeatedBosses || []).includes(3)) return 2;
  if (p >= 500_000 || (state.defeatedBosses || []).includes(1)) return 1;
  return 0;
}

/** 优雅格式化大数字 */
export function formatPages(n) {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n >= 100_000_000) return (n / 100_000_000).toFixed(2) + '亿';
  if (n >= 10_000) {
    const w = n / 10_000;
    return (w >= 100 ? w.toFixed(0) : w >= 10 ? w.toFixed(1) : w.toFixed(2)) + '万';
  }
  return Math.floor(n).toLocaleString('zh-CN');
}

/** 计算离线挂机收益（上限 8 小时，50% 离线效率） */
export function calcOfflineReward(state, elapsedSec) {
  const sec = Math.max(0, Math.min(MAX_OFFLINE_SEC, elapsedSec || 0));
  if (sec < 30) return 0;
  const pps = totalPps({ ...state, burstLeft: 0, buffs: {} });
  if (pps <= 0) return 0;
  return Math.floor(pps * sec * 0.5);
}
