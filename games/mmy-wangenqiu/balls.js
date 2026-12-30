// v28：标准与小地图分别校准。数值固定，不根据对手或胜负临时调整。
window.BALL_CATALOG = [
  {
    "id": "feidudu",
    "name": "肥嘟嘟",
    "color": "#ffd16b",
    "image": "游戏球图片/肥嘟嘟.png",
    "hp": 104,
    "attack": 6.275,
    "speed": 246,
    "radius": 29,
    "mass": 1.1,
    "ability": {
      "kind": "delivery",
      "name": "外卖骑手",
      "cooldown": 13,
      "firstCast": 2.5,
      "riderDamage": 4.034,
      "riderHitEvery": 1.1,
      "foodHeal": 1.5,
      "riderSpeed": 325,
      "foodSpeed": 231.25
    },
    "smallMap": {
      "attack": 8.052,
      "ability": {
        "riderDamage": 5.176
      }
    }
  },
  {
    "id": "naiwa",
    "name": "奶蛙",
    "color": "#8ee4c1",
    "image": "游戏球图片/奶龙.png",
    "hp": 102,
    "attack": 7.235,
    "speed": 270,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "milk",
      "name": "奶球分裂",
      "cooldown": 8.5,
      "firstCast": 2,
      "bigDamage": 5.168,
      "mediumDamage": 2.687,
      "tinyDamage": 1.55,
      "bigSpeed": 300,
      "mediumSpeed": 362.5,
      "tinySpeed": 431.25
    },
    "smallMap": {
      "attack": 6.98,
      "ability": {
        "bigDamage": 4.985,
        "mediumDamage": 2.592,
        "tinyDamage": 1.496
      }
    }
  },
  {
    "id": "laomushi",
    "name": "老木师傅",
    "color": "#b8a5f5",
    "image": "游戏球图片/老木师.png",
    "hp": 106,
    "attack": 8.64,
    "speed": 255.6,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "blocks",
      "name": "方块搭建",
      "cooldown": 3.8,
      "firstCast": 1.5,
      "blockDamage": 9.875,
      "maxBlocks": 4
    },
    "smallMap": {
      "attack": 5.997,
      "ability": {
        "blockDamage": 6.853
      }
    }
  },
  {
    "id": "hajimi",
    "name": "哈基米",
    "color": "#e9aa83",
    "image": "游戏球图片/哈基米.png",
    "hp": 104,
    "attack": 7.908,
    "speed": 318,
    "radius": 26,
    "mass": 0.92,
    "ability": {
      "kind": "vampire",
      "name": "近身吸血",
      "cooldown": 8,
      "firstCast": 1.5,
      "duration": 2,
      "tickDamage": 3.447,
      "tickEvery": 0.4
    },
    "smallMap": {
      "attack": 6.808,
      "ability": {
        "tickDamage": 2.968
      }
    }
  },
  {
    "id": "doubao",
    "name": "豆包",
    "color": "#f68ea7",
    "image": "游戏球图片/豆包.png",
    "hp": 104,
    "attack": 7.707,
    "speed": 258,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "voice",
      "name": "语音震慑",
      "voiceText": "不许动！",
      "cooldown": 7,
      "firstCast": 2,
      "pulseDamage": 2.753,
      "pulses": 5,
      "range": 350,
      "stun": 1.05
    },
    "smallMap": {
      "attack": 7.825,
      "ability": {
        "pulseDamage": 2.795
      }
    }
  },
  {
    "id": "dayun",
    "name": "大运蜀黍",
    "color": "#78b8ff",
    "image": "游戏球图片/大运蜀黍.png",
    "hp": 106,
    "attack": 8.234,
    "speed": 246,
    "radius": 29,
    "mass": 1.12,
    "ability": {
      "kind": "train",
      "name": "铺轨列车",
      "cooldown": 9,
      "firstCast": 2.5,
      "trackSeconds": 4.2,
      "trainDamage": 17.644,
      "passDamage": 8.234,
      "passInterval": 6.2,
      "trainSpeed": 700,
      "trainHitEvery": 1.1
    },
    "smallMap": {
      "attack": 7.458,
      "ability": {
        "trainDamage": 15.982,
        "passDamage": 7.458
      }
    }
  },
  {
    "id": "tetoli",
    "name": "teto梨",
    "color": "#d5e665",
    "image": "游戏球图片/teto梨.png",
    "hp": 104,
    "attack": 6.038,
    "speed": 261.6,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "fruit",
      "name": "水果奇袭",
      "cooldown": 4.6,
      "firstCast": 1.5,
      "fruitSpeed": 260,
      "shardSpeed": 330,
      "morphAfter": 3,
      "brickLife": 4,
      "brickSpeed": 400,
      "brickDamage": 5.606,
      "pearDamage": 2.933,
      "poisonDamage": 1.294,
      "poisonDuration": 4,
      "cherryDamage": 7.331,
      "blastRadius": 105,
      "grapeDamage": 2.415,
      "shardDamage": 1.898,
      "splitAfter": 0.85
    },
    "smallMap": {
      "attack": 7.293,
      "ability": {
        "brickDamage": 6.772,
        "pearDamage": 3.542,
        "poisonDamage": 1.563,
        "cherryDamage": 8.855,
        "grapeDamage": 2.917,
        "shardDamage": 2.292
      }
    }
  },
  {
    "id": "kunge",
    "name": "坤哥",
    "color": "#ffb05c",
    "image": "游戏球图片/坤哥.webp",
    "hp": 104,
    "attack": 5.971,
    "speed": 252,
    "radius": 28,
    "mass": 1.05,
    "ability": {
      "kind": "dribble",
      "name": "无敌运球",
      "cooldown": 9.5,
      "firstCast": 2.5,
      "centerSpeed": 768,
      "duration": 2.2,
      "dashSpeed": 560,
      "bumpDamage": 6.824,
      "hitEvery": 0.5
    },
    "smallMap": {
      "attack": 5.904,
      "ability": {
        "bumpDamage": 6.747
      }
    }
  },
  {
    "id": "bingbingbing",
    "name": "冰冰冰",
    "color": "#8feaff",
    "image": "游戏球图片/冰冰冰.webp",
    "hp": 104,
    "attack": 8.165,
    "speed": 258,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "frost",
      "name": "三重冰霜",
      "cooldown": 5.5,
      "firstCast": 2,
      "range": 300,
      "pulseDamage": 8.399,
      "slowFactor": 0.62,
      "slowDuration": 2.1,
      "hitsForBolt": 3,
      "boltDamage": 16.331,
      "boltSpeed": 537.5,
      "boltLife": 2.2,
      "shardDamage": 4.958,
      "shardSpeed": 375,
      "shardLife": 2.5,
      "shardStun": 0.8
    },
    "smallMap": {
      "attack": 7.101,
      "ability": {
        "pulseDamage": 7.304,
        "boltDamage": 14.203,
        "shardDamage": 4.312
      }
    }
  },
  {
    "id": "niulai",
    "name": "牛来",
    "color": "#ffbc74",
    "image": "游戏球图片/牛来.png",
    "hp": 108,
    "attack": 8.8,
    "speed": 258,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "family",
      "name": "妈妈来帮忙",
      "cooldown": 5.8,
      "firstCast": 2,
      "summonImage": "游戏球图片/牛来妈妈.webp",
      "summonHp": 16,
      "summonSpeed": 330,
      "summonRadius": 21,
      "summonDamage": 3.2,
      "hitEvery": 0.9,
      "maxSummons": 2,
      "areaReduction": 0.35,
      "summonHpVariance": 0.18
    },
    "smallMap": {
      "attack": 8.8,
      "ability": {
        "summonDamage": 3.6
      }
    }
  },
  {
    "id": "wodedaodun",
    "name": "我的刀盾",
    "color": "#d9bb76",
    "image": "游戏球图片/我的刀盾.png",
    "hp": 104,
    "attack": 7.797,
    "speed": 261.6,
    "radius": 27,
    "mass": 1.05,
    "ability": {
      "kind": "stances",
      "name": "刀盾轮转",
      "cooldown": 5,
      "firstCast": 5,
      "reduction": 0.4,
      "reflectFraction": 0.25,
      "bladeCount": 8,
      "startRadius": 54,
      "endRadius": 158,
      "spinSpeed": 3.2,
      "bladeRadius": 11,
      "bladeDamage": 4.789,
      "hitEvery": 0.65
    },
    "smallMap": {
      "attack": 5.44,
      "ability": {
        "bladeDamage": 3.342
      }
    }
  },
  {
    "id": "dafeiyu",
    "name": "大肥鱼",
    "color": "#82d9df",
    "image": "游戏球图片/大肥鱼.png",
    "hp": 108,
    "attack": 7.053,
    "speed": 246,
    "radius": 30,
    "mass": 1.15,
    "ability": {
      "kind": "fish",
      "name": "白饭牵主人",
      "cooldown": 9,
      "firstCast": 2.5,
      "riceFirst": 1.5,
      "riceEvery": 4.8,
      "riceHeal": 3,
      "riceLife": 14,
      "maxRice": 6,
      "keeperHp": 16,
      "keeperRadius": 20,
      "followSpeed": 294,
      "followDistance": 74,
      "leashLength": 112,
      "spitEvery": 1.8,
      "spitDamage": 3.426,
      "spitSpeed": 412.5,
      "spitLife": 2.5
    },
    "smallMap": {
      "attack": 8.554,
      "ability": {
        "spitDamage": 4.155
      }
    }
  },
  {
    "id": "jiangjieshi",
    "name": "讲解石",
    "color": "#aeb5c2",
    "image": "游戏球图片/讲解石.webp",
    "hp": 104,
    "attack": 6.356,
    "speed": 252,
    "radius": 28,
    "mass": 1.05,
    "ability": {
      "kind": "guards",
      "name": "四卫冲锋",
      "cooldown": 14,
      "firstCast": 2.5,
      "guardCount": 4,
      "guardHp": 10,
      "guardRadius": 14,
      "slowSpeed": 54,
      "prepareTime": 2.8,
      "chargeSpeed": 760,
      "chargeDuration": 1.65,
      "chargeDamage": 7.718,
      "chargeSpread": 0.16,
      "maxWallBounces": 1
    },
    "smallMap": {
      "attack": 7.474,
      "ability": {
        "chargeDamage": 9.075
      }
    }
  },
  {
    "id": "leidiandou",
    "name": "雷电豌豆",
    "color": "#51edb0",
    "image": "游戏球图片/雷电豌豆.webp",
    "hp": 104,
    "attack": 5.724,
    "speed": 258,
    "radius": 27,
    "mass": 1,
    "ability": {
      "kind": "electric",
      "name": "电能豌豆",
      "cooldown": 1.9,
      "firstCast": 1.4,
      "peaSpeed": 480,
      "peaLife": 2.2,
      "peaRadius": 5,
      "peaDamage": 2.453,
      "homingChance": 0.5,
      "turnRate": 1.8,
      "blastDamage": 1.145,
      "blastRadius": 34,
      "swarmChance": 0.25,
      "swarmCount": 100,
      "swarmDamage": 0.147,
      "swarmLife": 2.1,
      "swarmBlastDamage": 0.057,
      "swarmBlastRadius": 19
    },
    "smallMap": {
      "attack": 7.215,
      "ability": {
        "peaDamage": 3.092,
        "blastDamage": 1.443,
        "swarmDamage": 0.186,
        "swarmBlastDamage": 0.072
      }
    }
  }
];

window.ballForArena = function (base, size) {
  if (!base || size !== 360 || !base.smallMap) return base;
  return { ...base, ...base.smallMap, ability: { ...base.ability, ...base.smallMap.ability } };
};

window.GAME_RULES = {
  "skillCooldownScale": 0.75,
  "roundSeconds": 90,
  "hitCooldownSeconds": 0.65,
  "chaseStrength": 0.18
};
