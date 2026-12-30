/* ============================================================================
 * 雷达暗影：1980→2026  |  js/scenarios.js
 * Chapter 0 (3-Step 25s Playable Onboarding) + 3 Cross-Era Campaigns
 * (1980 Pulse / 2008 AESA / 2026 Digital Meter-Wave Multi-Static SkyNet)
 * Authentic Era Satellite Constraints, Historical Archives & Concise Military Copy
 * ============================================================================ */
(function (root) {
  'use strict';

  var COLS = 16;
  var ROWS = 11;

  // Elevation legend:
  // 0 = Sea, 1 = Coast/Plain, 2 = Highland, 3 = Mountain Peak (Radar Shadow Caster)
  var ELEV_META = {
    0: { name: '海峡水域', altLabel: '0m', blocksLOS: false },
    1: { name: '海岸平地', altLabel: '+120m', blocksLOS: false },
    2: { name: '丘陵高地', altLabel: '+620m', blocksLOS: false },
    3: { name: '峻岭主峰', altLabel: '+1480m', blocksLOS: true }
  };

  // 4 Hardware-Deck Tactical Unit Cards (concise labels for >=14px mobile/PC buttons)
  var CARDS = {
    recon: {
      id: 'recon',
      key: '1',
      name: '侦察机',
      fullName: '高空侦察无人机',
      shortRole: '破雾标定',
      code: 'WZ-7',
      cost: 2,
      cooldown: 3.2,
      speed: 2.55,
      maxWaypoints: 5,
      maxRange: 20,
      visionRadius: 2.6,
      elintRadius: 4.8,
      rcs: 0.62,
      hp: 48,
      strikeDmg: 0,
      loiterTime: 4.2,
      color: '#5bc6ff',
      desc: '驱散战争迷雾，远距截获开机敌雷达。'
    },
    stealth: {
      id: 'stealth',
      key: '2',
      name: '隐身机',
      fullName: '2026 隐身突击机',
      shortRole: '绕影破阵',
      code: 'J-20S',
      cost: 4,
      cooldown: 4.8,
      speed: 2.88,
      maxWaypoints: 5,
      maxRange: 19,
      visionRadius: 1.5,
      elintRadius: 2.6,
      rcs: 0.08,
      strikeExposeRcs: 0.92,
      strikeExposeDuration: 2.8,
      hp: 68,
      strikeDmg: 50,
      radarKillDmg: 100,
      loiterTime: 0.8,
      color: '#f0a830',
      desc: '超低RCS隐身突防，摧毁敌雷达与 HQ。'
    },
    decoy: {
      id: 'decoy',
      key: '3',
      name: '诱饵群',
      fullName: '电子诱饵蜂群',
      shortRole: '占满通道',
      code: 'JT-3',
      cost: 2,
      cooldown: 4.2,
      speed: 2.65,
      maxWaypoints: 5,
      maxRange: 17,
      visionRadius: 1.2,
      elintRadius: 2.0,
      rcs: 1.4,
      hp: 22,
      swarmCount: 3,
      strikeDmg: 0,
      loiterTime: 2.0,
      color: '#a985ff',
      desc: '齐射3架高RCS诱饵，瘫痪敌雷达火控。'
    },
    satellite: {
      id: 'satellite',
      key: '4',
      name: '卫星',
      fullName: '过顶侦察卫星',
      shortRole: '透雾照影',
      code: 'SAR',
      cost: 3,
      cooldown: 16.0,
      swathWidth: 1,
      scanDuration: 2.5,
      color: '#35e0a1',
      desc: '动用有限卫星过顶窗口，无视迷雾与山影抓拍敌阵。'
    }
  };

  function parseTerrain(rowsStr) {
    var grid = [];
    for (var r = 0; r < ROWS; r++) {
      var line = rowsStr[r].replace(/\s+/g, '');
      var rowArr = [];
      for (var c = 0; c < COLS; c++) {
        rowArr.push(parseInt(line[c] || '0', 10));
      }
      grid.push(rowArr);
    }
    return grid;
  }

  // Chapter 0 (3-Step 25s Onboarding) + 3 Formal Cross-Era Campaigns
  var SCENARIOS = [
    {
      id: 'eraTutorial',
      isTutorial: true,
      chapter: '教学',
      year: '演习',
      title: '30秒上手教学',
      subtitle: '卫星破雾 → 山影突袭 → 静默反杀',
      badge: '3步极速上手',
      bandCode: 'DRILL // 教学演习',
      difficulty: '零战损引导',
      accent: '#35e0a1',
      briefing: '敌方攻势冻结，3步实操即可通关：卫星破雾 → 自动绕山影炸敌雷达 → 静默诱偏反杀 HQ。',
      debriefQuote: '【史图馆结业】已掌握天基破雾、山脉阴影绕飞、EMCON 电磁静默与斩首打击，欢迎进入正式跨时代战役！',
      historyNote: '现代信息战的核心是先敌发现、先敌决策与电磁隐身。\n善用山脉地形遮蔽与雷达静默，是横跨半个世纪的空战铁律。',
      eraArchive: null,
      terrain: parseTerrain([
        '1121000000001211',
        '1211000200001111',
        '1110002000200121',
        '1120000003301111',
        '1211003003201211',
        '1111003003001111',
        '1120002002001111',
        '1211000000001211',
        '1110002300300111',
        '1121000200001121',
        '1111000000001111'
      ]),
      tutorialConfig: {
        satTargetCol: 13,
        satTargetRow: 5,
        enemyRadarPos: { col: 12, row: 5 },
        enemyHqPos: { col: 14, row: 5 },
        playerHqPos: { col: 1, row: 5 },
        playerRadarPos: { col: 3, row: 5 }
      },
      playerConfig: {
        radarType: '教学警戒雷达',
        bandCode: 'S-BAND // 教学',
        radarRange: 5.8,
        trackChannels: 2,
        stealthDetectFactor: 0.45,
        multiStatic: false,
        meterWave: false,
        samReload: 4.5,
        samRange: 4.5,
        satCooldown: 5,
        satMaxCharges: 99,
        satHalfWidth: 1.5,
        apRegen: 1.6,
        startAp: 9,
        hqPresets: [{ col: 1, row: 5 }],
        radarPresets: [[{ col: 3, row: 5 }]]
      },
      enemyConfig: {
        radarType: '演习靶标雷达',
        bandCode: 'S-BAND // 靶标',
        radarRange: 5.8,
        trackChannels: 1,
        stealthDetectFactor: 0.24,
        multiStatic: false,
        meterWave: false,
        samReload: 6.5,
        samRange: 4.0,
        satMaxCharges: 0,
        apRegen: 0.0,
        startAp: 0,
        strikeUnitRcs: 0.9,
        strikeUnitName: '敌反辐射导弹机',
        emconSmartness: 0,
        hqPresets: [{ col: 14, row: 5 }],
        radarPresets: [[{ col: 12, row: 5 }]]
      }
    },
    {
      id: 'era1980',
      chapter: '第1章',
      year: '1980',
      title: '脉冲盲战',
      subtitle: '2026隐身战机降维撕碎1980单通道雷达网',
      badge: '1通道 · 无卫星',
      bandCode: 'S-PULSE // 1CH',
      difficulty: '入门 · 跨时代降维',
      battleTimeScale: 0.5,
      accent: '#5bc6ff',
      briefing: '1980 尚无实时战术侦察卫星：先派高空侦察机破雾摸排，再以 2026 隐身机降维碾压单通道机械脉冲雷达！',
      debriefQuote: '【史图馆档案 · 1980】面对跨代隐身气动与蜂群饱和，老式单通道厘米波脉冲雷达正面几乎致盲。',
      historyNote: '1980年代缺乏数字米波与实时卫星链，只能靠侦察机光电/电子摸排；\n单通道机械脉冲雷达面对五代隐身外形正面探测距离骤缩，沦为跨代降维靶标。',
      eraArchive: {
        tag: '1980 · 模拟脉冲时代',
        regime: '单基地机械旋转厘米波脉冲雷达（仅 1 条火控通道 · 无实时侦察卫星）',
        why: '彼时缺乏数字米波与实时侦察卫星链，只能派高空侦察机借山影摸排敌阵；而五代隐身气动外形可让老式厘米波脉冲雷达正面几乎致盲！',
        tactic: '① 直接点东岸迷雾派侦察机找敌基地；② 看到敌基地直接点它，系统自动用隐身机贴绿色山影炸毁取胜！（不确定怎么打可直接按右侧「AI 试 1 次」）'
      },
      terrain: parseTerrain([
        '1121000000011211',
        '1211000300001111',
        '1110003300000121',
        '1120000200001111',
        '2111000000301211',
        '1110000330000111',
        '1120000200001111',
        '1211000000301211',
        '1110003300000111',
        '1121000200001121',
        '1111000000011111'
      ]),
      playerConfig: {
        radarType: '脉冲警戒雷达',
        bandCode: 'S-PULSE // 1CH',
        radarRange: 5.2,
        trackChannels: 1,
        stealthDetectFactor: 0.26,
        multiStatic: false,
        meterWave: false,
        samReload: 4.2,
        samRange: 4.8,
        satCooldown: 20,
        satMaxCharges: 0,
        satHalfWidth: 1,
        apRegen: 1.18,
        startAp: 7.5,
        hqPresets: [
          { col: 1, row: 5 },
          { col: 1, row: 2 },
          { col: 1, row: 8 },
          { col: 2, row: 4 }
        ],
        radarPresets: [
          [{ col: 3, row: 2 }, { col: 3, row: 8 }],
          [{ col: 2, row: 3 }, { col: 3, row: 7 }],
          [{ col: 3, row: 1 }, { col: 2, row: 9 }]
        ]
      },
      enemyConfig: {
        radarType: '1980 脉冲雷达',
        bandCode: 'S-PULSE // 1CH',
        radarRange: 5.2,
        trackChannels: 1,
        stealthDetectFactor: 0.20,
        multiStatic: false,
        meterWave: false,
        samReload: 5.0,
        samRange: 4.5,
        satMaxCharges: 0,
        apRegen: 0.62,
        startAp: 3.5,
        hqStrikeEarliestTime: 22,
        strikeUnitRcs: 0.92,
        strikeUnitName: '1980 强击编队',
        emconSmartness: 0.16,
        hqPresets: [
          { col: 14, row: 5 },
          { col: 14, row: 2 },
          { col: 14, row: 8 },
          { col: 13, row: 6 }
        ],
        radarPresets: [
          [{ col: 12, row: 2 }, { col: 12, row: 8 }],
          [{ col: 13, row: 3 }, { col: 12, row: 7 }],
          [{ col: 12, row: 3 }, { col: 13, row: 9 }]
        ]
      }
    },
    {
      id: 'era2008',
      chapter: '第2章',
      year: '2008',
      title: '相控阵对弈',
      subtitle: '2通道AESA × 限1次卫星过顶 × 山影渗透',
      badge: '2通道 · 1次卫星',
      bandCode: 'X-AESA // 2CH',
      difficulty: '进阶 · 山影博弈',
      accent: '#f0a830',
      briefing: '2008 X波段相控阵具 2 通道，本局仅 1 次珍贵卫星过顶窗口！紧贴山影绕飞，搭配侦察机与静默诱偏破敌！',
      debriefQuote: '【史图馆档案 · 2008】相控阵雷达压缩了隐身空域，但电磁波不会拐弯——贴山影渗透与静默反制决定生死。',
      historyNote: '2008年代 X波段有源相控阵可同步锁2目标，但对正面隐身机仍有盲区且受山脊遮蔽；\n轨道卫星重访周期长、全战仅1次快拍窗口，持续侦察仍须高空无人机接力。',
      eraArchive: {
        tag: '2008 · X波段相控阵时代',
        regime: 'X波段有源相控阵 AESA（2 条火控通道 · 全战仅限 1 次卫星过顶）',
        why: '电子扫描相控阵加快了刷新率，但高轨侦察卫星重访慢、仅能抓拍 1 次快照；高频厘米波遇到正面隐身与山脊遮蔽仍会形成大块盲区！',
        tactic: '① 直接点东岸红框用卫星扫出敌阵；② 点敌雷达或敌基地，隐身机自动贴绿色山影突防；敌反辐射导弹袭来时点右侧「关闭雷达」即可诱偏！'
      },
      terrain: parseTerrain([
        '1112000000002111',
        '1211003000001121',
        '1120033200031111',
        '1110002000330111',
        '1211000030201211',
        '1110000330000111',
        '1121002030001111',
        '1110033000200121',
        '1211002003301111',
        '1121000000301211',
        '1111000000001111'
      ]),
      playerConfig: {
        radarType: '2008 AESA 相控阵',
        bandCode: 'X-AESA // 2CH',
        radarRange: 5.6,
        trackChannels: 2,
        stealthDetectFactor: 0.44,
        multiStatic: false,
        meterWave: false,
        samReload: 3.6,
        samRange: 5.1,
        satCooldown: 18,
        satMaxCharges: 1,
        satHalfWidth: 2,
        recommendedSatCol: 13,
        apRegen: 1.12,
        startAp: 7.0,
        hqPresets: [
          { col: 1, row: 3 },
          { col: 1, row: 7 },
          { col: 2, row: 5 },
          { col: 1, row: 1 }
        ],
        radarPresets: [
          [{ col: 3, row: 1 }, { col: 3, row: 5 }, { col: 3, row: 9 }],
          [{ col: 2, row: 2 }, { col: 3, row: 6 }, { col: 2, row: 9 }],
          [{ col: 3, row: 2 }, { col: 2, row: 5 }, { col: 3, row: 8 }]
        ]
      },
      enemyConfig: {
        radarType: '2008 AESA 相控阵',
        bandCode: 'X-AESA // 2CH',
        radarRange: 5.6,
        trackChannels: 2,
        stealthDetectFactor: 0.44,
        multiStatic: false,
        meterWave: false,
        samReload: 4.1,
        samRange: 4.9,
        satCooldown: 24,
        satMaxCharges: 1,
        apRegen: 0.76,
        startAp: 4.5,
        strikeUnitRcs: 0.25,
        strikeUnitName: '2008 隐身突击机',
        emconSmartness: 0.45,
        hqPresets: [
          { col: 14, row: 3 },
          { col: 14, row: 7 },
          { col: 13, row: 5 },
          { col: 14, row: 9 }
        ],
        radarPresets: [
          [{ col: 12, row: 1 }, { col: 12, row: 5 }, { col: 12, row: 9 }],
          [{ col: 13, row: 2 }, { col: 12, row: 6 }, { col: 13, row: 9 }],
          [{ col: 12, row: 2 }, { col: 13, row: 5 }, { col: 12, row: 8 }]
        ]
      }
    },
    {
      id: 'era2026',
      chapter: '第3章',
      year: '2026',
      title: '天网决战',
      subtitle: '数字米波反隐身 × 多基地联锁 × 限2次低轨卫星',
      badge: '3通道 · 2次卫星',
      bandCode: 'VHF-NET // 3CH',
      difficulty: '高能 · 体系对抗',
      accent: '#a985ff',
      briefing: '2026 数字米波 + 多基地联锁大幅压缩山影并看穿隐身机！善用 2 次低轨卫星与诱饵蜂群先拆雷达链，再斩 HQ！',
      debriefQuote: '【史图馆档案 · 2026】单机隐身神话终结，数字米波、多基地组网、蜂群诱饵与天基星座共同主宰现代空战。',
      historyNote: '2026 数字米波利用谐振散射破除隐身涂层，叠加多基地收发分置大幅压缩山脉盲区；\n唯有诱饵蜂群过载通道、精准拔站断网与天基快拍协同，方能击穿分布式防空天网。',
      eraArchive: {
        tag: '2026 · 分布式反隐身天网',
        regime: '数字米波反隐身 + 多基地分布式组网（3 火控通道 · 限 2 次低轨卫星）',
        why: '数字米波波长接近战机尺寸形成谐振反射，叠加多站交叉三角联锁直接压缩山脉阴影——单架隐身机硬闯极易被瞬间击落！',
        tactic: '① 先用卫星扫出敌雷达；② 点右侧「诱饵」占满敌防空，再点敌雷达派隐身机拆剩 1 座破掉天网联锁；③ 山影恢复后直点敌基地取胜！'
      },
      terrain: parseTerrain([
        '1121000000001211',
        '1211000300001111',
        '1110003200300121',
        '1121000003301111',
        '1210033000201211',
        '1110002000000111',
        '1121000033001111',
        '1110032000300121',
        '1211003000301111',
        '1121000000001211',
        '1111000000001111'
      ]),
      playerConfig: {
        radarType: '2026 数字米波反隐身',
        bandCode: 'VHF-NET // 3CH',
        radarRange: 5.8,
        trackChannels: 3,
        stealthDetectFactor: 0.96,
        multiStatic: true,
        meterWave: true,
        samReload: 3.1,
        samRange: 5.4,
        satCooldown: 14,
        satMaxCharges: 2,
        satHalfWidth: 1.5,
        apRegen: 1.2,
        startAp: 7.5,
        hqPresets: [
          { col: 1, row: 5 },
          { col: 1, row: 2 },
          { col: 1, row: 8 },
          { col: 2, row: 6 }
        ],
        radarPresets: [
          [{ col: 3, row: 1 }, { col: 3, row: 5 }, { col: 3, row: 9 }],
          [{ col: 2, row: 1 }, { col: 4, row: 5 }, { col: 2, row: 9 }],
          [{ col: 3, row: 2 }, { col: 2, row: 5 }, { col: 3, row: 8 }]
        ]
      },
      enemyConfig: {
        radarType: '2026 数字米波反隐身',
        bandCode: 'VHF-NET // 3CH',
        radarRange: 5.8,
        trackChannels: 3,
        stealthDetectFactor: 0.92,
        multiStatic: true,
        meterWave: true,
        samReload: 3.6,
        samRange: 5.2,
        satCooldown: 20,
        satMaxCharges: 2,
        apRegen: 0.86,
        startAp: 5.0,
        strikeUnitRcs: 0.08,
        strikeHqDamage: 40,
        strikeUnitName: '2026 隐身突击机',
        emconSmartness: 0.62,
        hqPresets: [
          { col: 14, row: 5 },
          { col: 14, row: 2 },
          { col: 14, row: 8 },
          { col: 13, row: 4 }
        ],
        radarPresets: [
          [{ col: 12, row: 1 }, { col: 12, row: 5 }, { col: 12, row: 9 }],
          [{ col: 13, row: 1 }, { col: 11, row: 5 }, { col: 13, row: 9 }],
          [{ col: 12, row: 2 }, { col: 13, row: 5 }, { col: 12, row: 8 }]
        ]
      }
    }
  ];

  function getScenarioById(id) {
    for (var i = 0; i < SCENARIOS.length; i++) {
      if (SCENARIOS[i].id === id) return SCENARIOS[i];
    }
    return SCENARIOS[1];
  }

  var ScenariosData = {
    COLS: COLS,
    ROWS: ROWS,
    ELEV_META: ELEV_META,
    CARDS: CARDS,
    SCENARIOS: SCENARIOS,
    getScenarioById: getScenarioById
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScenariosData;
  } else {
    root.ScenariosData = ScenariosData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
