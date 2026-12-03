export const CONFIG = {
  VERSION: '1.6.0',
  STORAGE_KEY: 'stacky_dash_bili_toy_v1',

  // =========================================================================
  // B站 Toy 绑定配置（已正式绑定视频并关闭本地模拟解锁）
  // =========================================================================
  VIDEO_BVID: 'BV13D1kzMEBj',
  VIDEO_AID: 0,
  AUTHOR_MID: 0,
  ALLOW_LOCAL_DEV_SIMULATE: false,

  // 统一完整版激励与双轨保底
  UNLOCK_BONUS_COINS: 2500,
  UNLOCK_TOKEN_COST: 5,
  SHIELD_RESCUE_TILES: 15,

  // 图鉴盲盒抽奖与万能碎片兑换配置
  GACHA_SINGLE_COST: 100,
  GACHA_TEN_COST: 800,
  SHARD_UNLOCK_COST: 10,

  // 排行榜 SDK 硬规范：board 仅 1~5，score 整数且 <= 16777215 (2^24 - 1)
  LEADERBOARD_LEVEL: 1,
  LEADERBOARD_STACK: 2,
  LEADERBOARD_ENDLESS: 3,
  LEADERBOARD_SPEED: 4,
  LEADERBOARD_STEPS: 5,
  MAX_SDK_SCORE: 16777215,
  SPEED_MODE_SECONDS: 60,

  // 叠叠工坊升级配置
  UPGRADES: {
    startTiles: {
      id: 'startTiles',
      name: '开局自带砖块',
      desc: '每局开场脚下额外自带金片',
      maxLv: 10,
      baseCost: 220,
      costStep: 180,
      valuePerLv: 4
    },
    doubleRate: {
      id: 'doubleRate',
      name: '暴击双倍收集',
      desc: '滑行收集金片时概率触发双倍叠高',
      maxLv: 10,
      baseCost: 280,
      costStep: 220,
      valuePerLv: 0.06
    },
    coinBonus: {
      id: 'coinBonus',
      name: '宝箱倍率增幅',
      desc: '通关终点金币奖励与倍率额外提升',
      maxLv: 10,
      baseCost: 260,
      costStep: 200,
      valuePerLv: 0.15
    }
  },

  // 28 款小跳蛙全图鉴皮肤（0 号原味免费，1~27 号完整版一次性全开！）
  SKINS: [
    { stage: 0, name: '奶油小跳蛙', tileName: '经典金圆片', minStack: 0, quote: '呱！准备起飞，叠爆全场！', imageUrl: './assets/frog_hero.png', tileColor: 0xf7b91c, tileRimColor: 0xd98a00, tileShape: 'coin', free: true },
    { stage: 1, name: '东北大花袄蛙', tileName: '喜庆红花砖', minStack: 18, quote: '整点大花袄，全村最靓的蛙！', imageUrl: './assets/frogs/frog_01.png', tileColor: 0xef4444, tileRimColor: 0x991b1b, tileShape: 'coin', free: false },
    { stage: 2, name: '外卖骑手蛙', tileName: '极速黄砖', minStack: 32, quote: '您的 200 层金砖已送达！', imageUrl: './assets/frogs/frog_02.png', tileColor: 0xfacc15, tileRimColor: 0xca8a04, tileShape: 'coin', free: false },
    { stage: 3, name: '财神爷蛙', tileName: '招财金元宝', minStack: 46, quote: '恭喜发财，金币翻倍！', imageUrl: './assets/frogs/frog_03.png', tileColor: 0xf59e0b, tileRimColor: 0xb91c1c, tileShape: 'ingot', free: false },
    { stage: 4, name: '厨神大厨蛙', tileName: '奶白煎饼', minStack: 60, quote: '颠勺叠砖，火候刚刚好！', imageUrl: './assets/frogs/frog_04.png', tileColor: 0xfef3c7, tileRimColor: 0xd97706, tileShape: 'coin', free: false },
    { stage: 5, name: '程序员格子蛙', tileName: '蓝屏能量块', minStack: 74, quote: '今天绝不写 Bug，只叠高！', imageUrl: './assets/frogs/frog_05.png', tileColor: 0x3b82f6, tileRimColor: 0x1e3a8a, tileShape: 'bcoin', free: false },
    { stage: 6, name: '清宫格格蛙', tileName: '翡翠玉佩砖', minStack: 88, quote: '本宫要一路叠进大宝箱！', imageUrl: './assets/frogs/frog_06.png', tileColor: 0x67e8f9, tileRimColor: 0x0e7490, tileShape: 'coin', free: false },
    { stage: 7, name: '武林大侠蛙', tileName: '江湖功德砖', minStack: 102, quote: '轻功水上漂，踏砖过断桥！', imageUrl: './assets/frogs/frog_07.png', tileColor: 0xd97706, tileRimColor: 0x78350f, tileShape: 'wood', free: false },
    { stage: 8, name: '熊猫睡衣蛙', tileName: '竹青麻将牌', minStack: 116, quote: '滚滚出击，萌翻全场！', imageUrl: './assets/frogs/frog_08.png', tileColor: 0xf4f9f4, tileRimColor: 0x16a34a, tileShape: 'mahjong', free: false },
    { stage: 9, name: '蜜蜂宝宝蛙', tileName: '蜂蜜金饼', minStack: 130, quote: '嗡嗡嗡~ 勤劳叠满全图！', imageUrl: './assets/frogs/frog_09.png', tileColor: 0xfbbf24, tileRimColor: 0x18181b, tileShape: 'coin', free: false },
    { stage: 10, name: '女仆蕾丝蛙', tileName: '奶油蕾丝饼', minStack: 144, quote: '主人，宝箱已经备好啦~', imageUrl: './assets/frogs/frog_10.png', tileColor: 0xf1f5f9, tileRimColor: 0x334155, tileShape: 'coin', free: false },
    { stage: 11, name: '水手服JK蛙', tileName: '海风蓝币', minStack: 158, quote: '青春就该一路向前冲！', imageUrl: './assets/frogs/frog_11.png', tileColor: 0x38bdf8, tileRimColor: 0x1d4ed8, tileShape: 'bcoin', free: false },
    { stage: 12, name: '粉毛双丸子蛙', tileName: '樱花粉金饼', minStack: 172, quote: '可可爱爱，叠出奇观！', imageUrl: './assets/frogs/frog_12.png', tileColor: 0xf9a8d4, tileRimColor: 0xdb2777, tileShape: 'coin', free: false },
    { stage: 13, name: '星空巫师蛙', tileName: '星辰魔力砖', minStack: 186, quote: '魔法加持，砖块暴涨！', imageUrl: './assets/frogs/frog_13.png', tileColor: 0x6366f1, tileRimColor: 0x312e81, tileShape: 'cyber', free: false },
    { stage: 14, name: '机甲高达蛙', tileName: '合金能源块', minStack: 200, quote: '高达出击，突破天际！', imageUrl: './assets/frogs/frog_14.png', tileColor: 0xe2e8f0, tileRimColor: 0x2563eb, tileShape: 'cyber', free: false },
    { stage: 15, name: '赛博朋克蛙', tileName: '霓虹超频块', minStack: 214, quote: '2077 霓虹叠砖狂飙！', imageUrl: './assets/frogs/frog_15.png', tileColor: 0x7c3aed, tileRimColor: 0x00f5d4, tileShape: 'cyber', free: false },
    { stage: 16, name: '宇航员登月蛙', tileName: '月球陨石饼', minStack: 228, quote: '这一步，直接叠上月球！', imageUrl: './assets/frogs/frog_16.png', tileColor: 0xcbd5e1, tileRimColor: 0x475569, tileShape: 'coin', free: false },
    { stage: 17, name: '海盗船长蛙', tileName: '藏宝金币柱', minStack: 242, quote: '前方大宝箱全是我的！', imageUrl: './assets/frogs/frog_17.png', tileColor: 0xeab308, tileRimColor: 0x713f12, tileShape: 'ingot', free: false },
    { stage: 18, name: '吸血鬼伯爵蛙', tileName: '绯红夜影砖', minStack: 256, quote: '优雅滑行，满载而归！', imageUrl: './assets/frogs/frog_18.png', tileColor: 0xbe123c, tileRimColor: 0x4c0519, tileShape: 'coin', free: false },
    { stage: 19, name: '烤土豆小黄蛙', tileName: '黄金薯饼', minStack: 270, quote: '外酥里嫩，Q弹起飞！', imageUrl: './assets/frogs/frog_19.png', tileColor: 0xedb852, tileRimColor: 0xa16207, tileShape: 'coin', free: false },
    { stage: 20, name: '草莓蛋糕蛙', tileName: '草莓奶油饼', minStack: 284, quote: '甜度超标，一路丝滑！', imageUrl: './assets/frogs/frog_20.png', tileColor: 0xfda4af, tileRimColor: 0xe11d48, tileShape: 'coin', free: false },
    { stage: 21, name: '芝士汉堡蛙', tileName: '双层芝士块', minStack: 298, quote: '热量拉满，力气翻倍！', imageUrl: './assets/frogs/frog_21.png', tileColor: 0xf59e0b, tileRimColor: 0x15803d, tileShape: 'coin', free: false },
    { stage: 22, name: '三花小猫蛙', tileName: '猫爪小鱼饼', minStack: 312, quote: '喵呱~ 走路带风！', imageUrl: './assets/frogs/frog_22.png', tileColor: 0xfdba74, tileRimColor: 0x9a3412, tileShape: 'coin', free: false },
    { stage: 23, name: '元气柴犬蛙', tileName: '柴柴旺财砖', minStack: 326, quote: '柴气满满，好运连连！', imageUrl: './assets/frogs/frog_23.png', tileColor: 0xfb923c, tileRimColor: 0x166534, tileShape: 'mahjong', free: false },
    { stage: 24, name: '粉红小猪蛙', tileName: '粉嘟嘟金饼', minStack: 340, quote: '哼哼呱~ 胖墩也能飞！', imageUrl: './assets/frogs/frog_24.png', tileColor: 0xf472b6, tileRimColor: 0xbe185d, tileShape: 'coin', free: false },
    { stage: 25, name: '圣光天使蛙', tileName: '圣光功德砖', minStack: 355, quote: '圣光护体，稳过断桥！', imageUrl: './assets/frogs/frog_25.png', tileColor: 0xfef08a, tileRimColor: 0xca8a04, tileShape: 'wood', free: false },
    { stage: 26, name: '红温恶魔蛙', tileName: '熔岩红温砖', minStack: 370, quote: '红温加速，直接起飞！', imageUrl: './assets/frogs/frog_26.png', tileColor: 0xdc2626, tileRimColor: 0x450a0a, tileShape: 'cyber', free: false },
    { stage: 27, name: '纯金帝王蛙', tileName: '璀璨金元宝', minStack: 390, quote: '脚踏黄金塔，横扫大宝箱！', imageUrl: './assets/frogs/frog_27.png', tileColor: 0xffd700, tileRimColor: 0xb45309, tileShape: 'ingot', free: false }
  ],

  // 11 款独立硬币 / 砖块外观（0 号原版经典免费，1~10 号完整版解锁，支持自由混搭或随自动进化同步切换）
  COIN_SKINS: [
    { id: 0, name: '经典凹纹金片', minStack: 0, imageUrl: null, sideColor: 0xd98a00, tileColor: 0xf7b91c, tileRimColor: 0xd98a00, tileShape: 'coin', free: true },
    { id: 1, name: '粉红元气币', minStack: 18, imageUrl: './assets/coins/coin_bili_pink.png', sideColor: 0xf43f7e, tileColor: 0xfb7299, tileRimColor: 0xf43f7e, free: false },
    { id: 2, name: '星纹复古金币', minStack: 38, imageUrl: './assets/coins/coin_01.png', sideColor: 0xca8a04, tileColor: 0xfacc15, tileRimColor: 0xca8a04, free: false },
    { id: 3, name: '蓝白小电视币', minStack: 60, imageUrl: './assets/coins/coin_02.png', sideColor: 0x0284c7, tileColor: 0x38bdf8, tileRimColor: 0x0284c7, free: false },
    { id: 4, name: '东北大花牡丹', minStack: 85, imageUrl: './assets/coins/coin_03.png', sideColor: 0x991b1b, tileColor: 0xef4444, tileRimColor: 0x991b1b, free: false },
    { id: 5, name: '招财方孔铜钱', minStack: 110, imageUrl: './assets/coins/coin_04.png', sideColor: 0xa16207, tileColor: 0xeab308, tileRimColor: 0xa16207, free: false },
    { id: 6, name: '翡翠發财圆牌', minStack: 140, imageUrl: './assets/coins/coin_05.png', sideColor: 0x16a34a, tileColor: 0xf4f9f4, tileRimColor: 0x16a34a, free: false },
    { id: 7, name: '奥利奥巧克饼', minStack: 170, imageUrl: './assets/coins/coin_06.png', sideColor: 0x291e1a, tileColor: 0x3b2c27, tileRimColor: 0x1f1614, free: false },
    { id: 8, name: '抹茶荷叶露珠', minStack: 205, imageUrl: './assets/coins/coin_07.png', sideColor: 0x15803d, tileColor: 0x4ade80, tileRimColor: 0x15803d, free: false },
    { id: 9, name: '草莓奶油松饼', minStack: 240, imageUrl: './assets/coins/coin_08.png', sideColor: 0xc27818, tileColor: 0xf5b84e, tileRimColor: 0xc27818, free: false },
    { id: 10, name: '赛博霓虹芯片', minStack: 280, imageUrl: './assets/coins/coin_09.png', sideColor: 0x00f5d4, tileColor: 0x2e1a5c, tileRimColor: 0x00f5d4, free: false }
  ]
};
