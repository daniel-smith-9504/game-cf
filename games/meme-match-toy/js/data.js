/* ==========================================================================
   data.js · 核心配置：四大网红表情包主角（1.奶娃 2.Doro 3.咕嘎 4.大肥鱼）、
             方案2单主将四色表情包棋盘、25关与Boss、原创防抄袭敌人、
             网梗技能卡、局内肉鸽强化、永久强化、PvP段位与B站弹幕库
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  // 棋盘尺寸：7列×7行，手机竖屏点击舒适且与上方7个出兵口一一对齐
  G.GRID_COLS = 7;
  G.GRID_ROWS = 7;

  // 方案2核心：4种固定高对比度底色（快节奏不眼花），对应4大兵种职阶，
  // 图案会根据当前选定的【出战主将】全部切换为该角色的4种专属表情包/梗形态！
  G.TILE_COLORS = [
    { idx: 0, name: '罗兰紫·主攻', color: '#8B5CF6', dark: '#5B21B6', roleTag: '主攻/爆发', atkMult: 1.18, hpMult: 0.94, spdMult: 1.0,  rangeAdd: 34, slow: 0,    knockAdd: 0,  extraSplit: 0 },
    { idx: 1, name: '柠檬黄·重装', color: '#FFD43B', dark: '#CC9900', roleTag: '重装/击退', atkMult: 1.05, hpMult: 1.38, spdMult: 0.95, rangeAdd: -18, slow: 0,   knockAdd: 14, extraSplit: 0 },
    { idx: 2, name: '番茄红·控场', color: '#FF4D4F', dark: '#C81E1E', roleTag: '减速/控场', atkMult: 0.95, hpMult: 1.05, spdMult: 1.0,  rangeAdd: 20, slow: 0.42, knockAdd: 4,  extraSplit: 0 },
    { idx: 3, name: '苹果绿·疾速', color: '#34C759', dark: '#198736', roleTag: '疾速/分裂', atkMult: 0.98, hpMult: 0.98, spdMult: 1.24, rangeAdd: 10, slow: 0,    knockAdd: 4,  extraSplit: 1 }
  ];

  // 四大核心主角严格排序：1.奶娃(初始) -> 2.Doro(第5关) -> 3.咕嘎(第10关) -> 4.大肥鱼(第15关)
  G.HEROES = [
    {
      id: 'naiwa',
      index: 0,
      name: '奶娃',
      title: '一体成型·大笑奶娃神',
      role: '洗脑分裂',
      emoji: '💛',
      color: '#F6C33E',
      colorDark: '#C98A12',
      colorLight: '#FFF2BD',
      unlockStage: 0,
      tachie: './assets/tachie/naiwa_tachie.png',
      memeOrigin: 'AI魔改奶龙畸变产物（正名“奶蛙”），与牛来、美团袋鼠并称“黄色三幻神”',
      memeTags: ['一体成型', '大笑奶娃', '黄色三幻神', '奶家人'],
      passiveDesc: '主将光环：4消与5消必额外分裂迷你奶娃，全队攻速 +15%',
      ultName: '全网呼叫·大笑奶娃党',
      ultShortName: '大笑奶娃党',
      ultIcon: '🤣',
      ultDesc: '召唤魔性狂笑洗脑波重创敌军，将前排 6 怪笑成“一体成型”呆萌玩具 4.2 秒，立刻集结 3 只奶娃党分身冲锋并回复 25% 城墙！',
      ultQuote: '全网呼叫奶家人！一体成型，哈哈哈哈哈！',
      sideCallouts: ['全网呼叫奶家人！', '一体成型·极简主义！', '哈哈哈哈笑到头掉！'],
      comboCallouts: ['黄色三幻神集结！', '拍肚洗脑波来咯！', '极简抽象这一块~'],
      boardTiles: [
        { name: '捧腹大笑', sprite: 1, prop: 'laugh', badge: '😂', desc: '主攻高伤' },
        { name: '呆滞摸头', sprite: 2, prop: 'pat',   badge: '🛡️', desc: '重装肉盾' },
        { name: '骑小黄车', sprite: 5, prop: 'split', badge: '❄️', desc: '减速控场' },
        { name: '融化摆烂', sprite: 6, prop: 'belly', badge: '⚡', desc: '疾速分裂' }
      ],
      combatSprites: { 1: 0, 2: 1, '2alt': 5, 3: 1, apex: 1, boss: 1 },
      apexTitle: '黄色三幻神 · 一体成型奶娃王',
      apexQuote: '全网呼叫奶家人！哈哈哈哈笑到对面走不动路！',
      apexColor: '#FFD43B',
      tiers: {
        1: { name: '极简小奶娃', hp: 46, atk: 13, speed: 64, range: 86, fireCd: 0.90, aoe: 0, knock: 6, desc: '淡定拍肚皮发射黄豆音浪' },
        2: { name: '捧腹大笑奶娃', hp: 98, atk: 26, speed: 72, range: 104, fireCd: 0.72, aoe: 30, splits: 1, knock: 12, desc: '张嘴大笑冲击并分裂 1 只小奶娃' },
        3: { name: '巨无霸奶娃神', hp: 205, atk: 52, speed: 78, range: 122, fireCd: 0.56, aoe: 64, splits: 2, knock: 20, desc: '金冠显眼包全屏狂笑+分裂 2 只帮手' }
      }
    },
    {
      id: 'doro',
      index: 1,
      name: 'Doro',
      title: '逆进化粉狗 · 欧润吉之主',
      role: '远程连射',
      emoji: '🍊',
      color: '#FF7EB6',
      colorDark: '#D63E73',
      colorLight: '#FFD6E8',
      unlockStage: 5,
      tachie: './assets/tachie/doro_tachie.png',
      memeOrigin: '《胜利女神：妮姬》桃乐丝抽象“逆进化”粉狗，经典梗“欧润吉(Orange)买橘子”、官方收编与《剑星》联动',
      memeTags: ['欧润吉', '逆进化粉狗', 'Doro化', '律师函'],
      passiveDesc: '主将光环：全员远程暴击率 +15%，欧润吉命中附带范围溅射',
      ultName: '人！买欧润吉去吧！',
      ultShortName: '买欧润吉!',
      ultIcon: '🍊',
      ultDesc: '天降 8 颗万斤发光“欧润吉”全屏暴击轰炸并大幅击退，附加 3 秒「Doro化」50% 减速，同时空降 1 架 UFO 飞船 Doro 扫射！',
      ultQuote: 'Doro~ Doro! 哦润吉呢？全都给我 Doro 化吧！',
      sideCallouts: ['人！买欧润吉去吧！', 'Doro~ Doro~ 🍊', '已发律师函警告！'],
      comboCallouts: ['搞点哦润吉吃吃！', '万物皆可Doro化！', 'UFO飞船起飞！'],
      boardTiles: [
        { name: '举枪Doro', sprite: 5, prop: 'smug',   badge: '🎯', desc: '远程连射' },
        { name: '抱欧润吉', sprite: 1, prop: 'orange', badge: '🍊', desc: '重装爆破' },
        { name: '开UFO船',  sprite: 2, prop: 'ufo',    badge: '🛸', desc: '减速控场' },
        { name: '躺平发癫', sprite: 6, prop: 'box',    badge: '⚡', desc: '疾速助战' }
      ],
      combatSprites: { 1: 0, 2: 5, '2alt': 2, 3: 3, apex: 3, boss: 5 },
      apexTitle: '逆进化 · 忘恩负义的欧润吉神',
      apexQuote: 'Doro~ Doro! 谁敢动我的欧润吉？！',
      apexColor: '#FF7EB6',
      tiers: {
        1: { name: '四脚粉狗Doro', hp: 40, atk: 15, speed: 56, range: 122, fireCd: 0.96, aoe: 0, knock: 5, desc: '四肢着地丢小橘子点射' },
        2: { name: 'UFO飞船Doro', hp: 88, atk: 28, speed: 64, range: 152, fireCd: 0.70, aoe: 24, knock: 12, desc: '坐飞船高频连射橘子炮' },
        3: { name: '逆进化女神Doro', hp: 185, atk: 56, speed: 70, range: 172, fireCd: 0.50, aoe: 60, knock: 20, desc: '光环悬浮全屏橘子雨轰炸' }
      }
    },
    {
      id: 'guga',
      index: 2,
      name: '咕嘎',
      title: '终末地企鹅管理员 · 顶流拳王',
      role: '重装拳击',
      emoji: '🐧',
      color: '#3B4252',
      colorDark: '#1E2430',
      colorLight: '#FFE999',
      unlockStage: 10,
      tachie: './assets/tachie/guga_tachie.png',
      memeOrigin: '《明日方舟：终末地》女管理员企鹅塑 × 高松灯AI音“咕咕嘎嘎”，月播超15亿，护食吃薯条与红拳套暴走名梗',
      memeTags: ['咕咕嘎嘎', '企鹅管理员', '护食吃薯条', '大红拳套'],
      passiveDesc: '主将光环：全员咕嘎血量 +22%，攻击附带“咕咕嘎嘎”强力击退',
      ultName: '咕咕嘎嘎·薯条乱拳',
      ultShortName: '咕嘎乱拳',
      ultIcon: '🥊',
      ultDesc: '爆发 15 亿顶流“咕咕嘎嘎”魔音震晕全场 3.6 秒并附加 1.5 倍易伤，连轰 10 记炽热大红拳套，天降薯条雨回血 40% 并全队狂暴！',
      ultQuote: '咕咕嘎嘎！！敢抢管理员的薯条？吃我百裂红拳！',
      sideCallouts: ['咕咕嘎嘎！！！🐧', '别抢我的薯条！！🍟', '管理员大红拳套！🥊'],
      comboCallouts: ['咕咕嘎嘎魔音！', '吃我一记大红拳！', '炫口薯条继续打！'],
      boardTiles: [
        { name: '大红拳套', sprite: 1, prop: 'boxing', badge: '🥊', desc: '暴走高伤' },
        { name: '坐炫薯条', sprite: 2, prop: 'fries',  badge: '🍟', desc: '重装肉盾' },
        { name: '抱曲奇',   sprite: 4, prop: 'cookie', badge: '🍪', desc: '减速控场' },
        { name: '墨镜点赞', sprite: 7, prop: 'dance',  badge: '🐧', desc: '疾速突进' }
      ],
      combatSprites: { 1: 0, 2: 1, '2alt': 7, 3: 3, apex: 3, boss: 1 },
      apexTitle: '月播15亿顶流 · 烈焰拳皇咕嘎',
      apexQuote: '咕咕嘎嘎！谁抢我薯条就吃我十倍大红拳套！',
      apexColor: '#FF5C6C',
      tiers: {
        1: { name: '呆萌企鹅咕嘎', hp: 70, atk: 15, speed: 64, range: 28, fireCd: 0.84, aoe: 0, knock: 14, desc: '穿企鹅服摇摆头槌抗伤' },
        2: { name: '红拳套暴走咕嘎', hp: 146, atk: 30, speed: 74, range: 36, fireCd: 0.64, aoe: 36, knock: 28, desc: '戴大红拳套疯狂击退' },
        3: { name: '顶流鹅王咕嘎', hp: 290, atk: 60, speed: 84, range: 46, fireCd: 0.48, aoe: 66, knock: 42, desc: '金冠企鹅泥头车碾压全线' }
      }
    },
    {
      id: 'fatfish',
      index: 3,
      name: '大肥鱼',
      title: 'DeepSeek鲸鱼娘 · 白饭战神',
      role: '冻结清障',
      emoji: '🍚',
      color: '#3B82F6',
      colorDark: '#1D4ED8',
      colorLight: '#DBEAFE',
      unlockStage: 15,
      tachie: './assets/tachie/fatfish_tachie.png',
      memeOrigin: 'DeepSeek蓝色鲸鱼Logo自认“蓝色大肥鱼”娘化，热梗“理直气壮吃白饭”“烧Token摸鱼”“服务器繁忙请稍后再试”',
      memeTags: ['服务器繁忙', '理直气壮吃白饭', '烧Token', '赛博摸鱼'],
      passiveDesc: '主将光环：全员攻击自带 25% 冰霜减速，消除障碍额外充能大招',
      ultName: '服务器繁忙·狂炫白饭',
      ultShortName: '服务器繁忙',
      ultIcon: '⏳',
      ultDesc: '全屏弹出「服务器繁忙，请稍后再试」冻结敌军与Boss 4.6 秒并打断施法！一口吃光最多 5 个障碍化作 Token 洪流轰炸并返还充能+回墙 15%！',
      ultQuote: '服务器繁忙，请稍后再试！先喂本鱼白饭和 Token 喵！',
      sideCallouts: ['服务器繁忙，请稍后再试', '理直气壮吃白饭！🍚', '不要再压力大肥鱼啦！'],
      comboCallouts: ['正在深度思考 R1...', 'Token 不够吃啦喵！', '这单外包给对面！'],
      boardTiles: [
        { name: '吃白饭',   sprite: 0, prop: 'rice',   badge: '🍚', desc: '高攻主攻' },
        { name: '闪电Token', sprite: 2, prop: 'token', badge: '⚡', desc: '重装冲击' },
        { name: '趴地吐泡', sprite: 1, prop: 'bubble', badge: '💧', desc: '冰霜控场' },
        { name: '端银汤锅', sprite: 5, prop: 'pot',    badge: '🍲', desc: '疾速助战' }
      ],
      combatSprites: { 1: 5, 2: 0, '2alt': 1, 3: 3, apex: 3, boss: 0 },
      apexTitle: '深度思考 R1 · 蓝色大肥鱼女王',
      apexQuote: '理直气壮吃白饭！服务器繁忙直接卡死全场！',
      apexColor: '#3B82F6',
      tiers: {
        1: { name: '女仆小肥鱼', hp: 52, atk: 13, speed: 56, range: 98, fireCd: 0.94, aoe: 22, slow: 0.35, knock: 6, desc: '蓝毛女仆吐减速泡泡' },
        2: { name: '白饭大肥鱼', hp: 112, atk: 27, speed: 62, range: 120, fireCd: 0.76, aoe: 46, slow: 0.55, knock: 14, desc: '端巨碗白饭群体巨浪减速' },
        3: { name: '深海鲸娘大肥鱼', hp: 230, atk: 54, speed: 68, range: 142, fireCd: 0.60, aoe: 74, slow: 0.65, healWall: 9, knock: 22, desc: '数据洪流席卷敌群并回复防线' }
      }
    },
    {
      id: 'doroguga',
      index: 4,
      name: '咕嘎×Doro',
      shortName: '双子',
      title: '天下第一好·双子星',
      role: '合体全能/双系爆发',
      color: '#FF5C8D',
      colorDark: '#C81E68',
      colorLight: '#FFE4F0',
      unlockStage: 25,
      tachie: './assets/tachie/doroguga_tachie.png',
      memeOrigin: 'B站超甜联动《咕嘎doro天下第一好~》！粉狗欧润吉远程暴击 + 小企鹅大红拳套贴脸乱拳，棋盘与技能双厨狂喜合体！',
      memeTags: ['天下第一好', '欧润吉乱拳', '双萌合体棋盘', '25关隐藏主将'],
      passiveDesc: '双子羁绊光环：全员暴击 +15%、血量 +18%，棋盘同时出现 Doro 与 咕嘎，4/5消触发橘子+重拳双系连击！',
      ultName: '天下第一好·欧润吉乱拳',
      ultShortName: '欧润吉乱拳',
      ultIcon: '💞',
      ultDesc: '双子合体技！天降 6 颗巨型欧润吉击退减速 + 8 记烈焰红拳薯条乱拳震晕易伤！空降 Doro+咕嘎 双子精锐并全队回血 35%、攻速暴增 4.5 秒、回墙 15%！',
      ultQuote: 'Doro~! 咕嘎~! 咱俩天下第一好，吃我欧润吉乱拳！',
      sideCallouts: ['咕嘎Doro天下第一好~💞', '人！吃橘子还是吃拳头！🍊🥊', '双子合体谁挡得住！'],
      comboCallouts: ['Doro~ 丢欧润吉！🍊', '咕嘎~ 烈焰重拳！🥊', '天下第一好双连击！！'],
      boardTiles: [
        { name: 'Doro·欧润吉', spriteHero: 'doro', sprite: 0, prop: 'orange', badge: '🍊', desc: '橘子高攻' },
        { name: '咕嘎·红拳套', spriteHero: 'guga', sprite: 0, prop: 'boxing', badge: '🥊', desc: '重拳冲击' },
        { name: 'Doro·坐UFO', spriteHero: 'doro', sprite: 3, prop: 'ufo',    badge: '🛸', desc: '圣光减速' },
        { name: '咕嘎·吃薯条', spriteHero: 'guga', sprite: 1, prop: 'fries',  badge: '🍟', desc: '疾速护食' }
      ],
      combatSprites: { 1: 0, 2: 0, '2alt': 1, 3: 1, apex: 1, boss: 0 },
      apexTitle: '天下第一好 · 咕嘎×Doro 究极合体',
      apexQuote: 'Doro~ 咕嘎~！欧润吉和大红拳套一个都别想跑！',
      apexColor: '#FF5C8D',
      tiers: {
        1: { name: '双子先锋', hp: 58, atk: 16, speed: 62, range: 112, fireCd: 0.86, aoe: 20, slow: 0.22, knock: 10, desc: '棋盘消谁派谁：Doro丢橘子 / 咕嘎打重拳' },
        2: { name: '合体双子骑乘', hp: 128, atk: 34, speed: 68, range: 128, fireCd: 0.70, aoe: 44, slow: 0.36, knock: 18, desc: 'Doro骑企鹅头顶同步甩橘子+烈焰红拳' },
        3: { name: '天下第一好双子神', hp: 268, atk: 68, speed: 74, range: 146, fireCd: 0.56, aoe: 76, slow: 0.48, healWall: 8, knock: 28, desc: '圣光欧润吉+百裂重拳双系爆发并回墙' }
      }
    }
  ];

  // 宾果式障碍物类型
  G.OBSTACLES = {
    mystery: { name: '问号盲盒', hp: 1, desc: '相邻消除1次翻开，无法直接移动', color: '#9B6BFF', icon: '❓' },
    lock:    { name: '服务器繁忙锁', hp: 1, desc: '被锁链困住，消除或相邻特效炸开', color: '#495057', icon: '🔒' },
    bubble:  { name: '捣乱泡泡', hp: 1, desc: '泡泡裹住方块，相邻消除戳破', color: '#4DABF7', icon: '💧' },
    sticker: { name: '404贴纸', hp: 1, desc: '键盘侠/对手丢的贴纸，相邻消除撕掉', color: '#FF8787', icon: '404' }
  };

  // 官方宣传视频 BV 号（关联「一键三连」技能卡点赞/三连解锁与真·三连进化）
  G.SANLIAN_VIDEO_BVID = 'BV1FEUazcEHm';

  // 六大网梗技能卡（一键三连关联宣传视频 BV1FEUazcEHm 点赞/三连解锁，其余 5 张闯关陆续解锁）
  G.SKILL_CARDS = [
    {
      id: 'sanlian',
      name: '一键三连',
      rarity: 'SR',
      icon: '👍',
      cd: 16,
      maxCd: 13,
      unlockStage: 0,
      bvid: 'BV1FEUazcEHm',
      requireVideoAction: true,
      desc: '前往关联视频 BV1FEUazcEHm 点赞或一键三连即可解锁！随机生成「直线特效格」+「炸弹格」并 +25% 充能；完成赞+币+藏真三连更进化为金光 MAX（额外加🌈彩虹星、+40% 充能、CD 13s）！'
    },
    {
      id: 'yidu',
      name: '已读不回',
      rarity: 'SR',
      icon: '💬',
      cd: 18,
      unlockStage: 16,
      desc: '让战场上所有敌人原地陷入“冷暴力发呆”眩晕 3.2 秒，并打断 Boss 施法！'
    },
    {
      id: 'jingshen',
      name: '精神状态良好',
      rarity: 'SSR',
      icon: '🤪',
      cd: 22,
      unlockStage: 18,
      desc: '持续 9 秒疯狂状态：期间每一次普通 3 连消都直接升级为 2 阶强化形态出击！'
    },
    {
      id: 'tunbing',
      name: '大肥鱼吃白饭',
      rarity: 'SSR',
      icon: '🍚',
      cd: 18,
      unlockStage: 20,
      desc: '理直气壮吃光棋盘上全部障碍格，每吃掉 1 个障碍额外轰炸 1 道高伤蓝鲸水柱！'
    },
    {
      id: 'juzi',
      name: 'Doro批发橘子',
      rarity: 'SSR',
      icon: '🍊',
      cd: 20,
      unlockStage: 22,
      desc: '把棋盘上数量最少的一种颜色全部染成场上最多的颜色，瞬间轻松凑出直线 5 连消！'
    },
    {
      id: 'jiafang',
      name: '甲方连环催',
      rarity: 'SSR',
      icon: '⚡',
      cd: 21,
      unlockStage: 25,
      desc: '天降“今晚八点要终稿”全屏雷击重创敌军，并让我方全员攻速暴增 50% 持续 8 秒！'
    }
  ];

  // 三档挑战难度配置（前25关轻松丝滑收编五主角，25关后再循序渐进慢慢增长难度！）
  G.DIFFICULTIES = {
    normal: {
      id: 'normal', label: '🌱 休闲', short: '休闲',
      hpMult: 0.52, atkMult: 0.52, spdMult: 0.82, countMult: 0.72,
      initObsMult: 0.30, coinMult: 1.0, raidInterval: 0, raidMinStage: 999, bossSkillCdMult: 1.35,
      desc: '超轻松解压爽消，前25关丝滑推图、25关后平缓升温，新手首选'
    },
    hard: {
      id: 'hard', label: '🔥 挑战', short: '挑战',
      hpMult: 0.78, atkMult: 0.76, spdMult: 0.94, countMult: 0.88,
      initObsMult: 0.60, coinMult: 1.35, raidInterval: 44, raidMinStage: 26, bossSkillCdMult: 1.12,
      desc: '前25关畅快爽消，25关后慢慢增强并开启突袭对抗！金币 +35%'
    },
    hell: {
      id: 'hell', label: '💀 地狱', short: '地狱',
      hpMult: 1.12, atkMult: 1.05, spdMult: 1.06, countMult: 1.02,
      initObsMult: 0.92, coinMult: 1.85, raidInterval: 28, raidMinStage: 26, bossSkillCdMult: 0.95,
      desc: '高燃进阶：25关后突袭空降 + 强力Boss霸体！金币 +85%'
    }
  };

  // 原创魔改防抄袭敌人库（加入远程狙击、减伤铁盾、高速自爆与Boss狂暴霸体，真正逼出策略！）
  G.ENEMY_TYPES = {
    worker:     { name: '熬夜打工怪',   hp: 108, atk: 18, speed: 30, radius: 14, color: '#94A3B8', role: 'basic',    reward: 3 },
    cone404:    { name: '404路障卷王',  hp: 235, atk: 24, speed: 27, radius: 16, color: '#FB923C', role: 'armor',    reward: 5, knockResist: 0.25 },
    bucket:     { name: '泡面桶硬汉',   hp: 460, atk: 30, speed: 22, radius: 18, color: '#CBD5E1', role: 'tank',     reward: 8, knockResist: 0.55 },
    scooter:    { name: '平衡车飞毛腿', hp: 155, atk: 25, speed: 58, radius: 15, color: '#FACC15', role: 'rusher',   reward: 6 },
    keyboard:   { name: 'Bug键盘侠',    hp: 215, atk: 22, speed: 23, radius: 15, color: '#C084FC', role: 'disrupt',  reward: 8, obstacleType: 'sticker', skillCd: 4.8 },
    sniper:     { name: '差评弹幕喷子', hp: 185, atk: 24, speed: 24, radius: 15, color: '#EF4444', role: 'ranged',   reward: 8, isRanged: true, range: 128, fireCd: 1.38 },
    shielder:   { name: '防弹咖啡盾',   hp: 420, atk: 26, speed: 22, radius: 18, color: '#92400E', role: 'shield',   reward: 9, armor: 0.45, knockResist: 0.88 },
    bomber:     { name: 'DDL自爆闹钟',  hp: 158, atk: 36, speed: 54, radius: 15, color: '#DC2626', role: 'bomber',   reward: 8, isBomber: true, blastRadius: 66, blastDmg: 78, wallBlastDmg: 34 },
    dark_doro:  { name: '黑化小粉狗',   hp: 220, atk: 24, speed: 34, radius: 15, color: '#9D174D', role: 'meme',     reward: 7, isRanged: true, range: 96, fireCd: 1.48 },
    dark_guga:  { name: '黑化小企鹅',   hp: 295, atk: 28, speed: 33, radius: 16, color: '#475569', role: 'meme',     reward: 7, knockResist: 0.45 },
    dark_fish:  { name: '馋嘴黑肥鱼',   hp: 350, atk: 28, speed: 25, radius: 17, color: '#1E3A8A', role: 'disrupt',  reward: 8, obstacleType: 'lock', skillCd: 5.0 },

    // ✨ B站 Toy 联动高人气热梗新怪（独立手绘透明立绘 + 专属机制＆主将克制彩蛋！）
    hajimi_cat:     { name: '哈基米圆头猫',   hp: 165, atk: 20, speed: 62, radius: 17, color: '#F59F00', role: 'rusher',  spriteKey: 'hajimi_cat',     reward: 8,  onDeathBuff: 'hajimi_haste' },
    capybara_chill: { name: '松弛卡皮巴拉',   hp: 485, atk: 22, speed: 20, radius: 20, color: '#D9822B', role: 'tank',    spriteKey: 'capybara_chill', reward: 12, knockResist: 0.92, armor: 0.25, weakTo: ['doro', 'doroguga'], weakTag: '🍊橘子联动暴击!', onDeathDrop: 'special_tile' },
    fries_seagull:  { name: '抢薯条海鸥',     hp: 175, atk: 24, speed: 66, radius: 18, color: '#38BDF8', role: 'rusher',  spriteKey: 'fries_seagull',  reward: 9,  isFlying: true, weakTo: ['guga', 'doroguga'], weakTag: '🍟护食暴击!', onDeathDrop: 'fries_heal' },
    router_502:     { name: '502断网路由器',  hp: 310, atk: 23, speed: 23, radius: 19, color: '#EF4444', role: 'disrupt', spriteKey: 'router_502',     reward: 12, obstacleType: 'lock', skillCd: 5.8, knockResist: 0.42, weakTo: ['fatfish'], weakTag: '⚡算力修复暴击!', onDeathDrop: 'ult_charge' },

    // 每 5 关守关大 Boss（各自拥有独门专属棋盘/召怪技能、1.35s 可打断蓄力预警、免控霸体与专属半血狂暴！）
    boss_doro:  { name: '暴走粉狗Doro',   isBoss: true, heroKey: 'doro',    hp: 2850,  atk: 46, speed: 15, radius: 30, color: '#EC4899', reward: 95,  obstacleType: 'mystery', skillCd: 5.8, summon: 'dark_doro', knockResist: 0.88, bossShotCd: 3.2, bossShotDmg: 36, bossSkillName: '🍊 强制买欧润吉', bossEnrageName: '📜 律师函·横排封锁' },
    boss_guga:  { name: '拳王企鹅咕嘎',   isBoss: true, heroKey: 'guga',    hp: 4950,  atk: 56, speed: 15, radius: 32, color: '#F59E0B', reward: 140, obstacleType: 'bubble',  skillCd: 5.5, summon: 'dark_guga', knockResist: 0.90, bossShotCd: 3.0, bossShotDmg: 46, bossSkillName: '🥊 咕咕嘎嘎震地拳', bossEnrageName: '🍟 护食暴走·泡泡围城' },
    boss_fish:  { name: '白饭鲸娘大肥鱼', isBoss: true, heroKey: 'fatfish', hp: 7400,  atk: 66, speed: 14, radius: 33, color: '#2563EB', reward: 185, obstacleType: 'lock',    skillCd: 5.2, summon: 'dark_fish', knockResist: 0.90, bossShotCd: 2.9, bossShotDmg: 54, bossSkillName: '⏳ 服务器繁忙·锁棋盘', bossEnrageName: '🍚 深度思考·偷吃特效' },
    boss_ddl:   { name: 'DDL催命巨兽',    isBoss: true, heroKey: 'ddl',     hp: 10800, atk: 76, speed: 15, radius: 34, color: '#DC2626', reward: 250, obstacleType: 'sticker', skillCd: 4.9, summon: 'bomber',    knockResist: 0.92, bossShotCd: 2.7, bossShotDmg: 64, bossSkillName: '⚡ 需求变更·404轰炸', bossEnrageName: '💥 今晚八点要终稿!' },
    boss_omega: { name: '全明星黑化合体', isBoss: true, heroKey: 'omega',   hp: 15500, atk: 88, speed: 15, radius: 36, color: '#7C3AED', reward: 360, obstacleType: 'random',  skillCd: 4.5, summon: 'shielder',  knockResist: 0.94, bossShotCd: 2.5, bossShotDmg: 74, bossSkillName: '👑 四梗轮回大乱斗', bossEnrageName: '🌀 404异次元崩坏' }
  };

  // 动态构建 100 关完整闯关配置（20 大主题章节 · 分段平滑数值曲线 · 第25关解锁咕嘎×Doro合体主将！）
  const CHAPTER_TITLES = [
    '奶娃显眼包镇', 'Doro橘子果园', '咕嘎企鹅雪原', '大肥鱼白饭屋', '404异次元',
    '咕嘎Doro双子街', '欧润吉批发港', '薯条拳击擂台', '深度思考算力谷', '弹幕护体长城',
    '哈基米绿豆林', '曼波松弛海滩', '烤面筋夜市街', '验牌赌圣邮轮', '红温电竞峡谷',
    '下次一定白嫖岛', '接化发太极峰', '尊嘟假嘟冰川', '致敬名场面殿堂', '萌梗百关终极殿'
  ];

  const BOSS_CYCLE = ['boss_doro', 'boss_guga', 'boss_fish', 'boss_ddl', 'boss_omega'];

  // 🌟 6 大特殊关卡＆主题关卡配置（自带专属怪物潮、棋盘增益规则与高额金币加成！）
  G.SPECIAL_THEMES = {
    theme_hajimi: {
      id: 'theme_hajimi',
      icon: '🫛',
      badge: '🫛 哈基米主题',
      title: '哈基米绿豆狂飙',
      color: '#20C997',
      bgTint: '#E6FCF5',
      pool: ['hajimi_cat', 'hajimi_cat', 'hajimi_cat', 'scooter', 'worker'],
      extraSpecials: 2,
      ultChargeMult: 1.15,
      coinMult: 1.40,
      countMult: 1.15,
      banner: '🫛 主题关·哈基米绿豆狂飙！击杀圆头猫掉落全军攻速珠，金币 +40%！',
      ruleShort: '圆头猫狂飙 · 击杀全军加速 · +40%💰'
    },
    theme_seagull: {
      id: 'theme_seagull',
      icon: '🍟',
      badge: '🍟 薯条保卫战',
      title: '海鸥抢薯条保卫战',
      color: '#FF922B',
      bgTint: '#FFF4E6',
      pool: ['fries_seagull', 'fries_seagull', 'fries_seagull', 'hajimi_cat', 'sniper'],
      extraSpecials: 1,
      ultChargeMult: 1.10,
      coinMult: 1.40,
      countMult: 1.10,
      banner: '🍟 主题关·海鸥抢薯条保卫战！击落海鸥回城墙血，咕嘎/双子暴击 +45%！',
      ruleShort: '海鸥俯冲 · 击落回血 · 咕嘎暴击+45%'
    },
    theme_capybara: {
      id: 'theme_capybara',
      icon: '🍊',
      badge: '🍊 松弛温泉关',
      title: '卡皮巴拉松弛温泉',
      color: '#F08C00',
      bgTint: '#FFF9DB',
      pool: ['capybara_chill', 'capybara_chill', 'capybara_chill', 'hajimi_cat', 'fries_seagull'],
      extraSpecials: 1,
      ultChargeMult: 1.35,
      coinMult: 1.45,
      countMult: 0.90,
      banner: '🍊 主题关·卡皮巴拉松弛温泉！击杀爆棋盘特效格，Doro/双子暴击 +45%！',
      ruleShort: '松弛大盾 · 击杀爆特效 · Doro暴击+45%'
    },
    theme_router502: {
      id: 'theme_router502',
      icon: '📡',
      badge: '📡 502危机战',
      title: '502断网危机突围',
      color: '#339AF0',
      bgTint: '#E7F5FF',
      pool: ['router_502', 'router_502', 'router_502', 'keyboard', 'cone404'],
      extraSpecials: 2,
      waveBonusBomb: true,
      ultChargeMult: 1.20,
      coinMult: 1.45,
      countMult: 1.0,
      banner: '📡 主题关·502断网危机！每波空投炸弹破锁，大肥鱼算力修复暴击 +45%！',
      ruleShort: '502锁盘 · 每波送炸弹 · 大肥鱼暴击+45%'
    },
    theme_fever: {
      id: 'theme_fever',
      icon: '⚡',
      badge: '⚡ 特效狂欢',
      title: '极速爽消·特效狂欢',
      color: '#E64980',
      bgTint: '#FFF0F6',
      pool: ['hajimi_cat', 'fries_seagull', 'worker', 'scooter', 'bomber'],
      extraSpecials: 4,
      ultChargeMult: 1.50,
      coinMult: 1.80,
      countMult: 1.35,
      banner: '⚡ 特殊福利关·特效狂欢！开局送4特效格 + 充能+50% + 金币×1.8倍！',
      ruleShort: '开局4特效 · 充能+50% · 金币×1.8倍'
    },
    theme_crossover: {
      id: 'theme_crossover',
      icon: '🌈',
      badge: '🌈 联动大乱斗',
      title: 'Toy全明星联动乱斗',
      color: '#7950F2',
      bgTint: '#F3F0FF',
      pool: ['hajimi_cat', 'capybara_chill', 'fries_seagull', 'router_502'],
      extraSpecials: 2,
      ultChargeMult: 1.25,
      coinMult: 1.60,
      countMult: 1.15,
      banner: '🌈 特殊主题关·Toy全明星联动！四大联动新怪同台集结，金币 ×1.6倍！',
      ruleShort: '四大新怪齐登场 · 彩蛋全开 · 金币×1.6'
    }
  };

  // 全100关精选 30 座特殊/主题关卡分布（第4关起即可第一时间体验！）
  const SPECIAL_STAGE_MAP = {
    4: 'theme_hajimi',    24: 'theme_hajimi',    51: 'theme_hajimi',    53: 'theme_hajimi',    74: 'theme_hajimi',
    7: 'theme_seagull',   36: 'theme_seagull',   38: 'theme_seagull',   67: 'theme_seagull',   87: 'theme_seagull',
    9: 'theme_capybara',  32: 'theme_capybara',  56: 'theme_capybara',  58: 'theme_capybara',  79: 'theme_capybara',
    12: 'theme_router502',22: 'theme_router502', 42: 'theme_router502', 44: 'theme_router502', 82: 'theme_router502',
    14: 'theme_fever',    28: 'theme_fever',     48: 'theme_fever',     68: 'theme_fever',     88: 'theme_fever',
    18: 'theme_crossover',34: 'theme_crossover', 54: 'theme_crossover', 72: 'theme_crossover', 94: 'theme_crossover'
  };

  function buildStages() {
    const stages = [];
    for (let i = 1; i <= 100; i++) {
      const chapIdx = Math.floor((i - 1) / 5);
      const inChap = ((i - 1) % 5) + 1;
      const isBoss = inChap === 5;
      const themeId = !isBoss ? (SPECIAL_STAGE_MAP[i] || null) : null;
      const theme = themeId ? G.SPECIAL_THEMES[themeId] : null;
      // 平滑难度曲线：1~25 关轻松爽消收编 5 大主将；第 26 关起无断层平滑起步，循序渐进慢慢增长至第 100 关！
      const hpScale = i <= 25
        ? 1 + (i - 1) * 0.068 + Math.pow((i - 1) / 25, 1.7) * 0.35
        : 2.98 + (i - 25) * 0.16 + Math.pow((i - 25) / 75, 1.85) * 14.5;

      let pool = ['worker', 'cone404'];
      if (i >= 2) pool.push('scooter');
      if (i >= 3) pool.push('hajimi_cat');
      if (i >= 4) pool.push('keyboard');
      if (i >= 6) pool.push('sniper', 'dark_doro', 'fries_seagull');
      if (i >= 8) pool.push('capybara_chill');
      if (i >= 9) pool.push('bucket', 'shielder');
      if (i >= 11) pool.push('router_502');
      if (i >= 13) pool.push('bomber', 'dark_guga');
      if (i >= 17) pool.push('dark_fish');
      if (theme && theme.pool) {
        pool = theme.pool.slice();
      }

      // 开局宾果障碍物数量：25关前清爽易消（0~3格），25关后慢慢增加至 13 格！
      let initObstacles = i <= 1
        ? 0
        : (i <= 4
          ? 1
          : (i <= 25
            ? Math.min(3, 1 + Math.floor(i * 0.08) + (isBoss ? 1 : 0))
            : Math.min(13, 3 + Math.floor((i - 25) * 0.12) + (isBoss ? 2 : 0))));
      if (themeId === 'theme_fever') initObstacles = 0;
      if (themeId === 'theme_router502') initObstacles = Math.min(12, initObstacles + 2);

      let bossType = isBoss ? BOSS_CYCLE[chapIdx % BOSS_CYCLE.length] : null;
      let unlockReward = null;
      if (i === 5)  { bossType = 'boss_doro';  unlockReward = { type: 'hero', id: 'doro', label: '2号新角色【Doro】' }; }
      if (i === 10) { bossType = 'boss_guga';  unlockReward = { type: 'hero', id: 'guga', label: '3号新角色【咕嘎】' }; }
      if (i === 15) { bossType = 'boss_fish';  unlockReward = { type: 'hero', id: 'fatfish', label: '4号新角色【大肥鱼】' }; }
      if (i === 16) { unlockReward = { type: 'skill', id: 'yidu', label: '技能卡《已读不回》' }; }
      if (i === 18) { unlockReward = { type: 'skill', id: 'jingshen', label: '技能卡《精神状态良好》' }; }
      if (i === 20) { bossType = 'boss_ddl';   unlockReward = { type: 'skill', id: 'tunbing', label: '技能卡《大肥鱼吃白饭》' }; }
      if (i === 22) { unlockReward = { type: 'skill', id: 'juzi', label: '技能卡《Doro批发橘子》' }; }
      if (i === 25) {
        bossType = 'boss_omega';
        unlockReward = {
          type: 'hero',
          id: 'doroguga',
          label: '5号隐藏合体主将【咕嘎×Doro】',
          extraSkill: { id: 'jiafang', label: '技能卡《甲方连环催》' }
        };
      }

      const waveCount = i > 50 && isBoss ? 4 : (isBoss ? 3 : (i <= 25 ? 2 : 3));
      const waves = [];
      for (let w = 0; w < waveCount; w++) {
        const baseCnt = i <= 25 ? (6 + i * 0.20) : (11 + (i - 25) * 0.34);
        const count = Math.min(52, Math.round(baseCnt * (0.88 + w * 0.22) * ((theme && theme.countMult) || 1)));
        const interval = i <= 25
          ? Math.max(0.95, (1.68 - i * 0.018 - w * 0.07) * (themeId === 'theme_fever' ? 0.80 : 1))
          : Math.max(0.42, (1.22 - (i - 25) * 0.0085 - w * 0.065) * (themeId === 'theme_fever' ? 0.82 : 1));
        const burst = i <= 25 ? (themeId === 'theme_fever' ? 2 : 1) : (i <= 60 ? (w >= 2 ? 2 : 1) : (w >= 2 ? 3 : 2));
        waves.push({
          count,
          interval,
          burst,
          pool,
          boss: (isBoss && w === waveCount - 1) ? bossType : null
        });
      }

      const bossLabel = isBoss
        ? (i === 100 ? '百关终极神王 · 全明星合体' : (i === 50 ? '半程霸主 · ' + G.ENEMY_TYPES[bossType].name : G.ENEMY_TYPES[bossType].name))
        : '';

      const targetClears = isBoss ? 5 : 3;
      const baseCoin = 48 + Math.min(50, i) * 16 + Math.max(0, i - 50) * 18 + (isBoss ? 120 : 0) + (i === 100 ? 888 : 0);
      const coinReward = Math.round(baseCoin * ((theme && theme.coinMult) || 1));

      stages.push({
        id: i,
        name: isBoss
          ? `第 ${i} 关 · ${bossLabel}`
          : (theme ? `第 ${i} 关 · ${theme.icon} ${theme.title}` : `第 ${i} 关 · ${CHAPTER_TITLES[chapIdx]} ${inChap}`),
        shortName: isBoss
          ? (i === 100 ? '🏆百关王' : '👑BOSS')
          : (theme ? theme.badge : CHAPTER_TITLES[chapIdx]),
        chapter: chapIdx + 1,
        isBoss,
        bossType,
        themeId,
        theme,
        hpScale,
        initObstacles,
        waves,
        targetClears,
        coinReward,
        masteryBonusCoins: Math.round(coinReward * (isBoss ? 1.8 : 1.4)),
        unlockReward
      });
    }
    return stages;
  }
  G.STAGES = buildStages();

  // 局内肉鸽三选一强化池（全员 B站 经典 + 2024~2026 年度爆火热梗！）
  G.ROGUE_UPGRADES = [
    // 普通（Common · 5张）
    {
      id: 'atk_up', icon: '🔥', rarity: 'common', memeTag: '电竞破防梗',
      name: '红温警告',
      desc: '全体表情包兵种原地红温暴走，本局攻击力 +26%！',
      danmaku: '🔥 全体红温！对面这波直接抬走！',
      apply: s => { s.atkMult += 0.26; }
    },
    {
      id: 'hp_up', icon: '🛡️', rarity: 'common', memeTag: 'B站元老弹幕',
      name: '弹幕护体',
      desc: '前方高能护盾全开！全体兵种血量 +30% 并回复城墙 22 血！',
      danmaku: '🛡️ 前方高能！弹幕护体已就位！',
      apply: s => { s.hpMult += 0.30; s.healNow = (s.healNow || 0) + 22; }
    },
    {
      id: 'spd_up', icon: '🐱', rarity: 'common', memeTag: '鬼畜洗脑神曲',
      name: '哈基米南北绿豆',
      desc: '魔性加速洗脑！我方全员攻速与移速飙升 +24%，跑得比哈基米还快！',
      danmaku: '🐱 哈基米哈基米～全军狂飙加速！',
      apply: s => { s.spdMult += 0.24; }
    },
    {
      id: 'mambo_heal', icon: '🧘', rarity: 'common', memeTag: '松弛感热梗',
      name: '曼波·如何呢又能怎',
      desc: '主打一个情绪稳定！每 8 秒全员松弛回血 12% 并回复城墙 8 血！',
      danmaku: '🧘 曼波～如何呢又能怎，边摸鱼边回血！',
      apply: s => { s.mamboHeal += 1; }
    },
    {
      id: 'love_self', icon: '❤️', rarity: 'common', memeTag: '2026开年爆梗',
      name: '爱你老己',
      desc: '对自己好一点！城墙上限 +40 并立刻回血 45，全员攻击 +10%！',
      danmaku: '❤️ 爱你老己！城墙血量暴涨！',
      apply: s => { s.maxWallAdd = (s.maxWallAdd || 0) + 40; s.healNow = (s.healNow || 0) + 45; s.atkMult += 0.10; }
    },

    // 稀有（Rare · 6张）
    {
      id: 'ult_fast', icon: '🔋', rarity: 'rare', memeTag: 'B站投币充电',
      name: '前方高能·疯狂充电',
      desc: '观众疯狂投币充电！每次消除获得的五消大招充能 +45%！',
      danmaku: '🔋 感谢老板充电！大招充能拉满！',
      apply: s => { s.ultGainMult += 0.45; }
    },
    {
      id: 'double_4', icon: '👯', rarity: 'rare', memeTag: 'B站白嫖名梗',
      name: '下次一定（买一送一）',
      desc: '白嫖永不迟到！每次触发 4 连消额外白嫖多派 1 只 2 阶强化兵！',
      danmaku: '👯 下次一定！4消直接白嫖一只强化兵！',
      apply: s => { s.bonus4 += 1; }
    },
    {
      id: 'crit_up', icon: '💥', rarity: 'rare', memeTag: '2021年度弹幕',
      name: '破防了！',
      desc: '直击敌军玻璃心！全体暴击率 +22%（1.8倍暴击且无视铁盾减伤）！',
      danmaku: '💥 对面彻底破防了！！暴击拉满！',
      apply: s => { s.critRate += 0.22; }
    },
    {
      id: 'frost_ammo', icon: '🧊', rarity: 'rare', memeTag: '抽象冷场王',
      name: '尊嘟假嘟·冷到结冰',
      desc: '一句话把全场聊冷！所有攻击附带 32% 冰霜减速，持续 2.2 秒！',
      danmaku: '🧊 尊嘟假嘟？冷笑话直接冻住敌军！',
      apply: s => { s.globalSlow = Math.max(s.globalSlow, 0.32); }
    },
    {
      id: 'cd_fast', icon: '🪙', rarity: 'rare', memeTag: 'B站催更名梗',
      name: '一键三连·白嫖CD',
      desc: '长按点赞自动三连！全部技能卡冷却缩短 28% 并立刻减半当前冷却！',
      danmaku: '🪙 一键三连完成！技能卡疯狂连发！',
      apply: s => { s.cdMult *= 0.72; s.cdCutNow = true; }
    },
    {
      id: 'jiehuafa', icon: '☯️', rarity: 'rare', memeTag: '鬼畜太极名言',
      name: '接化发·不讲武德',
      desc: '耗子尾汁！我方与城墙受击时弹反 25% 伤害，全员附带 +12 击退！',
      danmaku: '☯️ 接！化！发！年轻人不讲武德，反手弹飞！',
      apply: s => { s.reflectRate += 0.25; s.bonusKnock += 12; }
    },

    // 史诗（Epic · 5张）
    {
      id: 'yanpai', icon: '🎰', rarity: 'epic', memeTag: '2026播放50亿神梗',
      name: '我要验牌！',
      desc: '给我擦皮鞋！立刻清掉最多 4 个棋盘障碍、变出 3 个特效格，暴击 +12%！',
      danmaku: '🎰 我要验牌！！障碍全拆特效管够！',
      apply: s => { s.yanpaiNow = true; s.critRate += 0.12; }
    },
    {
      id: 'zhijing', icon: '🫡', rarity: 'epic', memeTag: '2025年度弹幕',
      name: '致敬！全员起立',
      desc: '2282万条弹幕齐刷致敬！全体在场兵种满血，本局攻 +20%、血 +25%、充能 +20%！',
      danmaku: '🫡 全体起立！向最燃的萌梗防线致敬！',
      apply: s => { s.fullHealAllies = true; s.atkMult += 0.20; s.hpMult += 0.25; s.ultGainMult += 0.20; }
    },
    {
      id: 'jie_luck', icon: '🧧', rarity: 'epic', memeTag: '2024年度弹幕',
      name: '接！赛博迎财神',
      desc: '弹幕狂刷接好运！每次 Combo ≥ 2 额外空降 1 只主将强化兵，本关金币 +35%！',
      danmaku: '🧧 接接接！欧气爆棚连消狂掉强化兵！',
      apply: s => { s.comboSpawn += 1; s.coinBonus += 0.35; }
    },
    {
      id: 'meteor', icon: '🍡', rarity: 'epic', memeTag: '鬼畜镇站之宝',
      name: '烤面筋·鬼畜轰炸',
      desc: '可带劲啦！每 6.5 秒天降 3 串炙热烤面筋轰炸敌群，必定触发暴击！',
      danmaku: '🍡 烤面筋～我的信条！天降鬼畜轰炸！',
      apply: s => { s.autoMeteor += 1; }
    },
    {
      id: 'cao_burst', icon: '🌿', rarity: 'epic', memeTag: 'B站顶流弹幕',
      name: '草(中日双语)·名场面',
      desc: '每 9 秒触发全屏「名场面弹幕冲击」，震晕全场敌军 1.5 秒并造成真实伤害！',
      danmaku: '🌿 草(中日双语)！！名场面全屏震晕！',
      apply: s => { s.caoBurst += 1; }
    }
  ];

  // 营地永久强化（适配 100 关长线养成成长上限！）
  G.PERM_UPGRADES = [
    { id: 'atk',    icon: '⚔️', name: '全军攻击强化', maxLv: 20, baseCost: 50,  stepCost: 55, desc: lv => `全体兵种基础攻击 +${lv * 12}%` },
    { id: 'wall',   icon: '🏰', name: '防线城墙加固', maxLv: 20, baseCost: 45,  stepCost: 50, desc: lv => `防线最大血量 +${lv * 30}` },
    { id: 'charge', icon: '⚡', name: '五消大招蓄能', maxLv: 12, baseCost: 60,  stepCost: 65, desc: lv => `消除大招充能速度 +${lv * 12}%` },
    { id: 'luck',   icon: '🍀', name: '宾果特效加护', maxLv: 10, baseCost: 80,  stepCost: 80, desc: lv => `开局自带 ${Math.min(4, Math.floor((lv + 1) / 2))} 个特效格 & 金币 +${lv * 10}%` }
  ];

  // 联机段位（含进度色与段位说明，用于联机段位排名）
  G.PVP_RANKS = [
    { min: 0,    name: '萌新奶娃',   icon: '💛', color: '#F59F00', desc: '初入萌梗竞技场，快乐拍肚试水！' },
    { min: 1100, name: '摸鱼大肥鱼', icon: '🍚', color: '#228BE6', desc: '稳步上分，偶尔用服务器繁忙卡死对面。' },
    { min: 1250, name: '拳王咕嘎',   icon: '🐧', color: '#FA5252', desc: '手速起飞！连消与红拳压制力拉满。' },
    { min: 1450, name: '究极Doro',   icon: '🍊', color: '#F06595', desc: '高段位欧润吉轰炸机，弹幕全员起立！' },
    { min: 1700, name: '赛博梗王',   icon: '👑', color: '#9C36B5', desc: '全服传说顶流！B站萌梗消消终极牌面！' }
  ];

  // 联机匹配预设高拟真玩家镜像库
  G.PVP_BOTS = [
    { id: 'p1', name: '拍肚大笑显眼包',   heroId: 'naiwa',   elo: 1020, pace: 2.35, garbageRate: 0.25, title: '💛 萌新奶娃' },
    { id: 'p2', name: '半夜炫橘子的Doro', heroId: 'doro',    elo: 1120, pace: 2.05, garbageRate: 0.34, title: '🍚 摸鱼大肥鱼' },
    { id: 'p3', name: '咕咕嘎嘎企鹅王',   heroId: 'guga',    elo: 1280, pace: 1.80, garbageRate: 0.42, title: '🐧 拳王咕嘎' },
    { id: 'p4', name: '理直气壮吃白饭',   heroId: 'fatfish', elo: 1460, pace: 1.55, garbageRate: 0.50, title: '🍊 究极Doro' },
    { id: 'p5', name: '甲方终结者996',     heroId: 'doro',    elo: 1680, pace: 1.38, garbageRate: 0.58, title: '🍊 究极Doro' }
  ];

  // 联机段位排行榜（全服段位榜 + 可直接点名镜像切磋上分）
  G.PVP_LEADERBOARD = [
    { id: 'lb1',  name: '咕嘎Doro双冠王',   heroId: 'doroguga', elo: 2180, wins: 142, losses: 19, pace: 1.24, garbageRate: 0.66 },
    { id: 'lb2',  name: '欧润吉全自动炮台', heroId: 'doro',     elo: 2010, wins: 118, losses: 24, pace: 1.28, garbageRate: 0.62 },
    { id: 'lb3',  name: 'R1永不繁忙大肥鱼', heroId: 'fatfish',  elo: 1890, wins: 96,  losses: 21, pace: 1.32, garbageRate: 0.60 },
    { id: 'lb4',  name: '月播15亿红拳王',   heroId: 'guga',     elo: 1760, wins: 84,  losses: 23, pace: 1.35, garbageRate: 0.58 },
    { id: 'lb5',  name: '甲方终结者996',    heroId: 'doro',     elo: 1680, wins: 73,  losses: 25, pace: 1.38, garbageRate: 0.56 },
    { id: 'lb6',  name: '全网呼叫奶家人',   heroId: 'naiwa',    elo: 1590, wins: 65,  losses: 26, pace: 1.44, garbageRate: 0.52 },
    { id: 'lb7',  name: '粉狗骑企鹅冲榜',   heroId: 'doroguga', elo: 1510, wins: 58,  losses: 27, pace: 1.50, garbageRate: 0.50 },
    { id: 'lb8',  name: '理直气壮吃白饭',   heroId: 'fatfish',  elo: 1460, wins: 52,  losses: 24, pace: 1.55, garbageRate: 0.48 },
    { id: 'lb9',  name: '哈基米南北绿豆',   heroId: 'naiwa',    elo: 1380, wins: 46,  losses: 26, pace: 1.66, garbageRate: 0.45 },
    { id: 'lb10', name: '咕咕嘎嘎企鹅王',   heroId: 'guga',     elo: 1280, wins: 38,  losses: 23, pace: 1.80, garbageRate: 0.42 },
    { id: 'lb11', name: '曼波如何呢又能怎', heroId: 'doro',     elo: 1210, wins: 31,  losses: 22, pace: 1.92, garbageRate: 0.38 },
    { id: 'lb12', name: '半夜炫橘子的Doro', heroId: 'doro',     elo: 1120, wins: 24,  losses: 19, pace: 2.05, garbageRate: 0.34 },
    { id: 'lb13', name: '下次一定白嫖怪',   heroId: 'fatfish',  elo: 1060, wins: 16,  losses: 15, pace: 2.20, garbageRate: 0.30 },
    { id: 'lb14', name: '拍肚大笑显眼包',   heroId: 'naiwa',    elo: 1020, wins: 11,  losses: 12, pace: 2.35, garbageRate: 0.25 },
    { id: 'lb15', name: '极简主义小奶娃',   heroId: 'naiwa',    elo: 940,  wins: 5,   losses: 9,  pace: 2.50, garbageRate: 0.20 }
  ];

  // B站 特色弹幕飘字池（含三消/四消/五消与五主角大招专属热梗弹幕！）
  G.DANMAKU_POOL = {
    match3: ['三消出击！', '轻轻松松～', '小手一划直接拿下', '萌梗小队冲鸭！', '草，这手挺丝滑', '再来亿把！'],
    match4: ['4消强化形态出击！', '优雅，太优雅了', '下次一定（指白嫖）', '接接接好运！', '一体成型！', '这波操作很细！'],
    match5: ['卧槽！！直线五消！！', '前方高能预警！！', '🫡 全体起立致敬！', '我要验牌！！666666'],
    combo:  ['草(中日双语)', '哈基米南北绿豆～', '曼波～如何呢又能怎', '对面直接红温了哈哈'],
    ult:    ['大招来了全体起立！', '名场面打卡！', '侧边立绘帅炸了！！', '高能预警！'],
    ult_naiwa:   ['全网呼叫奶家人！！', '一体成型·极简主义笑死', '黄色三幻神降临！', '哈哈哈哈被奶娃洗脑了'],
    ult_doro:    ['人！买欧润吉去吧！', 'Doro~ Doro~ 🍊', '已发律师函警告！', '万物皆可Doro化！'],
    ult_guga:    ['咕咕嘎嘎！！管理员驾到！', '月播15亿AI顶流出手了！', '谁敢抢企鹅的薯条？！', '大红拳套百裂欧拉！！'],
    ult_fatfish: ['服务器繁忙，请稍后再试...', '理直气壮吃白饭.jpg', '又在烧本鱼的Token！', '不要再压力蓝色大肥鱼啦！'],
    ult_doroguga: ['咕嘎Doro天下第一好！！💞', '欧润吉+大红拳套双厨狂喜！', '粉狗骑企鹅谁顶得住啊哈哈', '25关隐藏合体双子降临！！'],
    boss:   ['Boss来了快留五消！', '这Boss好抽象哈哈哈', '顶住啊兄弟们！'],
    pvp:    ['给对面塞了个404！', '对面棋盘要堵死了哈哈', '互相伤害开始！', '这就是高手过招吗']
  };

  // 角色形象收藏图鉴目录（5大主将共 39 款高清立绘＆无边框萌梗造型）
  G.HERO_GALLERY = {
    naiwa: [
      { id: 'naiwa_tachie', kind: 'tachie', src: './assets/tachie/naiwa_tachie.png', name: '一体成型·奶娃王立绘', rarity: 'SSR', tag: 'SSR 典藏立绘', quote: '全网呼叫奶家人！一体成型哈哈哈哈！' },
      { id: 'naiwa_0', src: './assets/sprites/naiwa_full_0.png', name: '极简小奶娃', rarity: 'R',   quote: '3消初始弱形态，淡定拍肚皮出击！' },
      { id: 'naiwa_1', src: './assets/sprites/naiwa_full_1.png', name: '捧腹大笑神', rarity: 'SSR', quote: '5消终极觉醒！笑声波直接洗脑全场！' },
      { id: 'naiwa_2', src: './assets/sprites/naiwa_full_2.png', name: '呆滞摸头杀', rarity: 'SR',  quote: '摸摸圆滚滚小光头，重装肉盾抗伤害。' },
      { id: 'naiwa_3', src: './assets/sprites/naiwa_full_3.png', name: '拍肚显眼包', rarity: 'SR',  quote: '黄色三幻神招牌动作，魔性节拍拉满！' },
      { id: 'naiwa_4', src: './assets/sprites/naiwa_full_4.png', name: '开心蹦跶',   rarity: 'R',   quote: '蹦蹦跳跳越过城墙，人海分裂先锋。' },
      { id: 'naiwa_5', src: './assets/sprites/naiwa_full_5.png', name: '骑小黄车',   rarity: 'SR',  quote: '4消强形态登场！骑车飙速控场减速。' },
      { id: 'naiwa_6', src: './assets/sprites/naiwa_full_6.png', name: '融化摆烂',   rarity: 'SR',  quote: '瘫成一滩奶黄布丁，疾速分裂小帮手。' },
      { id: 'naiwa_7', src: './assets/sprites/naiwa_full_7.png', name: '金冠显眼包', rarity: 'SSR', quote: '头顶金冠气场全开，奶娃党最高统帅！' }
    ],
    doro: [
      { id: 'doro_tachie', kind: 'tachie', src: './assets/tachie/doro_tachie.png', name: '逆进化·欧润吉天使立绘', rarity: 'SSR', tag: 'SSR 典藏立绘', quote: '人！买欧润吉去吧！全都给我 Doro 化！' },
      { id: 'doro_0', src: './assets/sprites/doro_full_0.png', name: '四脚小粉狗', rarity: 'R',   quote: '经典逆进化四脚造型，远程点射小橘子。' },
      { id: 'doro_1', src: './assets/sprites/doro_full_1.png', name: '怀抱欧润吉', rarity: 'SR',  quote: '抱着发光大橘子，高爆溅射伤害！' },
      { id: 'doro_2', src: './assets/sprites/doro_full_2.png', name: '开UFO飞船',  rarity: 'SR',  quote: '驾着小飞碟空降战场，减速控场一把好手！' },
      { id: 'doro_3', src: './assets/sprites/doro_full_3.png', name: '天使光环神', rarity: 'SSR', quote: '5消终极觉醒！万斤欧润吉流星雨降临！' },
      { id: 'doro_4', src: './assets/sprites/doro_full_4.png', name: '呆萌盯盯',   rarity: 'R',   quote: '人，你在看什么？还不快买橘子？' },
      { id: 'doro_5', src: './assets/sprites/doro_full_5.png', name: '举枪Doro',   rarity: 'SR',  quote: '4消强化主力！全自动橘子连发扫射！' },
      { id: 'doro_6', src: './assets/sprites/doro_full_6.png', name: '躺平发癫',   rarity: 'SR',  quote: '逆进化日常摆烂，自带疾速助战光环。' },
      { id: 'doro_7', src: './assets/sprites/doro_full_7.png', name: '律师函警告', rarity: 'SSR', quote: '不给买欧润吉？已发律师函警告！' }
    ],
    guga: [
      { id: 'guga_tachie', kind: 'tachie', src: './assets/tachie/guga_tachie.png', name: '烈焰拳王·咕嘎立绘', rarity: 'SSR', tag: 'SSR 典藏立绘', quote: '咕咕嘎嘎！谁敢抢企鹅的脆薯条？！' },
      { id: 'guga_0', src: './assets/sprites/guga_full_0.png', name: '红拳套咕嘎', rarity: 'R',   quote: '戴上大红拳套贴脸挥拳，血厚耐打！' },
      { id: 'guga_1', src: './assets/sprites/guga_full_1.png', name: '护食炫薯条', rarity: 'SR',  quote: '一边炫脆薯条一边回血，护食暴击！' },
      { id: 'guga_2', src: './assets/sprites/guga_full_2.png', name: '企鹅重拳',   rarity: 'SR',  quote: '猛力震地直拳，打得对面原地眩晕！' },
      { id: 'guga_3', src: './assets/sprites/guga_full_3.png', name: '烈焰拳王神', rarity: 'SSR', quote: '5消终极觉醒！烈焰百裂欧拉连打！' },
      { id: 'guga_4', src: './assets/sprites/guga_full_4.png', name: '鼓腮奶凶',   rarity: 'R',   quote: '奶凶奶凶的小企鹅，眼神充满斗志。' },
      { id: 'guga_5', src: './assets/sprites/guga_full_5.png', name: '红温预警',   rarity: 'SR',  quote: '彻底红温！拳套冒火攻速飙升！' },
      { id: 'guga_6', src: './assets/sprites/guga_full_6.png', name: '热身出击',   rarity: 'SR',  quote: '月播 15 亿 AI 顶流，随时准备开锤！' },
      { id: 'guga_7', src: './assets/sprites/guga_full_7.png', name: '冠军拳王',   rarity: 'SSR', quote: '管理员驾到！全员起立迎接拳王！' }
    ],
    fatfish: [
      { id: 'fatfish_tachie', kind: 'tachie', src: './assets/tachie/fatfish_tachie.png', name: '深度思考R1·大肥鱼立绘', rarity: 'SSR', tag: 'SSR 典藏立绘', quote: '我才没有吃白饭！服务器繁忙，请稍后再试~' },
      { id: 'fatfish_0', src: './assets/sprites/fatfish_full_0.png', name: '端碗吃白饭', rarity: 'SR',  quote: '理直气壮狂炫一大碗热腾腾白米饭！' },
      { id: 'fatfish_1', src: './assets/sprites/fatfish_full_1.png', name: '吐蓝泡泡',   rarity: 'R',   quote: '深海减速泡泡，让敌军原地卡成 PPT。' },
      { id: 'fatfish_2', src: './assets/sprites/fatfish_full_2.png', name: '鲸娘女仆',   rarity: 'R',   quote: '标志性钴蓝鲸耳与蕾丝围裙，呆毛微卷！' },
      { id: 'fatfish_3', src: './assets/sprites/fatfish_full_3.png', name: 'R1算力女王', rarity: 'SSR', quote: '5消终极觉醒！停机海啸全屏冻结清障！' },
      { id: 'fatfish_4', src: './assets/sprites/fatfish_full_4.png', name: '服务器繁忙', rarity: 'SR',  quote: '算力过载转圈圈，顺便吃光棋盘障碍物！' },
      { id: 'fatfish_5', src: './assets/sprites/fatfish_full_5.png', name: '摸鱼躺平',   rarity: 'SR',  quote: '不要再压力蓝色大肥鱼啦，摸会儿鱼~' },
      { id: 'fatfish_6', src: './assets/sprites/fatfish_full_6.png', name: '再添一碗',   rarity: 'SR',  quote: '又在烧本鱼的 Token，必须加餐白饭！' },
      { id: 'fatfish_7', src: './assets/sprites/fatfish_full_7.png', name: '深海蓝鲸神', rarity: 'SSR', quote: '深海蓝鲸星辉环绕，全队城墙回复护航！' }
    ],
    doroguga: [
      { id: 'doroguga_tachie', kind: 'tachie', src: './assets/tachie/doroguga_tachie.png', name: '天下第一好·双子立绘', rarity: 'SSR', tag: '第25关隐藏典藏', quote: 'Doro~! 咕嘎~! 咱俩天下第一好，双系暴击！' },
      { id: 'doroguga_0', src: './assets/sprites/doroguga_full_0.png', name: '双子齐出击',   rarity: 'SR',  quote: '4消合体出阵！欧润吉远程＋红拳近战齐发！' },
      { id: 'doroguga_1', src: './assets/sprites/doroguga_full_1.png', name: '粉狗骑企鹅神', rarity: 'SSR', quote: '5消终极形态！双子超新星横扫全场！' }
    ]
  };

  // 👾 B站 Toy 联动怪物收藏图鉴（独立高清立绘 + 专属机制＆主将彩蛋 + 一键前往主题关）
  G.MONSTER_GALLERY = [
    {
      id: 'hajimi_cat',
      name: '哈基米圆头猫',
      rarity: 'SR',
      tag: 'B站萌宠联动',
      roleLabel: '疾速突袭',
      accent: '#20C997',
      src: './assets/enemies/hajimi_cat.png',
      debutStage: 3,
      themeStageId: 4,
      themeLabel: '第4关 · 🫛哈基米狂飙',
      quote: '哈基米南北绿豆~ 跑得比你滑棋盘还快喵！',
      mechanic: '高速突袭城墙，但被击杀时会掉落「绿豆加速珠」，让我方全军攻速狂飙 2.6 秒！',
      synergyTip: '💡 联动彩蛋：优先点杀圆头猫，用绿豆加速连环清场！'
    },
    {
      id: 'fries_seagull',
      name: '抢薯条海鸥',
      rarity: 'SR',
      tag: '咕嘎宿敌联动',
      roleLabel: '空中劫掠',
      accent: '#38BDF8',
      src: './assets/enemies/fries_seagull.png',
      debutStage: 6,
      themeStageId: 7,
      themeLabel: '第7关 · 🍟薯条保卫战',
      quote: '桀桀桀！码头整点薯条，企鹅的也归我啦！',
      mechanic: '低空高速俯冲偷袭，击落后夺回热乎脆薯条，立刻为我方城墙回复 +18 血量！',
      synergyTip: '🥊 克制彩蛋：上阵【咕嘎 / 双子】对其触发 +45% 护食暴击！'
    },
    {
      id: 'capybara_chill',
      name: '松弛卡皮巴拉',
      rarity: 'SSR',
      tag: 'Doro橘子彩蛋',
      roleLabel: '免控重坦',
      accent: '#F08C00',
      src: './assets/enemies/capybara_chill.png',
      debutStage: 8,
      themeStageId: 9,
      themeLabel: '第9关 · 🍊松弛温泉关',
      quote: '稳住，头顶的橘子绝对不能掉……（佛系推进）',
      mechanic: '超厚血量 + 92% 霸体抗击退，击杀后头顶橘子必在棋盘爆出 1 枚免费特效格！',
      synergyTip: '🍊 克制彩蛋：上阵【Doro / 双子】对其触发 +45% 橘子联动暴击！'
    },
    {
      id: 'router_502',
      name: '502断网路由器',
      rarity: 'SSR',
      tag: '大肥鱼宿敌联动',
      roleLabel: '锁盘干扰',
      accent: '#EF4444',
      src: './assets/enemies/router_502.png',
      debutStage: 11,
      themeStageId: 12,
      themeLabel: '第12关 · 📡502危机战',
      quote: '502 Bad Gateway！谁敢再多发一条请求本机直接断网！',
      mechanic: '周期性向棋盘发射「服务器繁忙锁」，击破它立刻修复算力并返还 +14% 五消大招充能！',
      synergyTip: '🐋 克制彩蛋：上阵【大肥鱼】对其触发 +45% 算力修复暴击！'
    }
  ];

  G.getRankInfo = function (elo) {
    let cur = G.PVP_RANKS[0];
    for (const r of G.PVP_RANKS) {
      if (elo >= r.min) cur = r;
    }
    return cur;
  };
})(window);
