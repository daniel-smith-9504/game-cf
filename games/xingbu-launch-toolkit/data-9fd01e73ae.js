'use strict';

window.launchToolkit = {
  launchAt: '2026-12-04T09:00:00+08:00',
  sources: {
    cn: ['《星布谷地》国服官网', 'https://planet.mihoyo.com/'],
    launch: ['官方公测常见问题', 'https://planet.hoyoverse.com/zh-cn/news?detail=167464'],
    download: ['官方发布 · 预下载开启'],
    fish: ['Petit Planet DB · 鱼类图鉴'],
    bugs: ['Petit Planet DB · 昆虫图鉴'],
    shore: ['Petit Planet DB · 海岸生物图鉴'],
    crops: ['Petit Planet DB · 作物图鉴'],
    recipes: ['Petit Planet DB · 食谱图鉴'],
    wiki: ['The Petit Planet Wiki · 上游资料', 'https://petitplanet.wiki/'],
    guide: ['星布谷地攻略 · 首次游玩', 'https://petitplanet101.com/zh-cn/guides/getting-started/'],
    gamyr: ['Gamyr 星布谷地 Wiki · 开荒与玩法攻略', 'https://gamyr.wiki/petit/zh-cn/guides'],
    neighborProfiles: ['Gamyr 星布谷地 Wiki · 友邻资料', 'https://gamyr.wiki/petit/zh-cn/neighbors'],
    neighborFacts: ['Petit Planet DB · 友邻生日与星系'],
    neighborGifts: ['星布谷地攻略 · 连接测试友邻赠礼资料', 'https://petitplanet101.com/zh-cn/guides/neighbor-gifts/'],
    faq: ['星布谷地攻略 · 玩法常见问题', 'https://petitplanet101.com/zh-cn/faq/'],
    officialTeam: ['官方发布 · 好星友就这么搭'],
    galaxies: ['Petit Planet DB · 初始星系'],
    building: ['星布谷地攻略 · 建造与地形解锁', 'https://petitplanet101.com/zh-cn/guides/planetmaker-unlocks/'],
    neighbors: ['星布谷地攻略 · 如何遇见新友邻', 'https://petitplanet101.com/zh-cn/guides/meeting-neighbors/'],
    materials: ['星布谷地攻略 · 制作材料', 'https://petitplanet101.com/zh-cn/guides/crafting-materials/'],
    dough: ['星布谷地攻略 · 连接测试赚钱经验', 'https://petitplanet101.com/zh-cn/guides/earning-dough/'],
    codes: ['Petit Planet DB · 国服公测奖励'],
    redemption: ['星布谷地攻略 · 兑换码对照', 'https://petitplanet101.com/zh-cn/guides/launch-redemption-code/'],
    cc: ['官方发布 · 公测小礼'],
    tapLaunchGifts: ['官方公测启程礼遇'],
    tapChannelCodes: ['玩家整理 · 渠道福利合集'],
    tapMushroom: ['官方杏鲍菇转转乐公告'],
    team: ['星布谷地攻略 · 国服三人组队', 'https://petitplanet101.com/zh-cn/guides/team-up-reward/']
  },
  codes: [
    { code: 'XBGD1204', region: 'cn', label: '国服前瞻码', reward: '奇物海哨 ×10', end: '2027-01-03T10:00:00+08:00', deadline: '2027 年 1 月 3 日 10:00 前', source: 'tapLaunchGifts' },
    { code: 'XBGD1204CC', region: 'cn', label: '国服公测小礼', reward: '奖励以游戏内显示为准', end: '', deadline: '官方帖未列截止时间', source: 'cc' },
    { code: 'PTPL1204', region: 'global', label: '国际服前瞻码', reward: '奇物海哨 ×10', end: '2027-01-03T10:00:00+08:00', deadline: '2027 年 1 月 3 日 10:00 前', source: 'redemption' },
    { code: 'XBGDtapHP', region: 'cn', label: 'TapTap 头像码', reward: 'TapTap 专属头像', deadline: '期限待核实', channel: true, source: 'tapChannelCodes' },
    { code: 'XBGDbzYY', region: 'cn', label: 'B 站头像码', reward: 'B 站专属头像', deadline: '期限待核实', channel: true, source: 'tapChannelCodes' },
    { code: 'XBGDhykbFX', region: 'cn', label: '好游快爆头像码', reward: '好游快爆定制头像', deadline: '期限待核实', channel: true, source: 'tapChannelCodes' },
    { code: 'XBGD4399ICON', region: 'cn', label: '4399 头像码', reward: '4399 专属头像', deadline: '期限待核实', channel: true, source: 'tapChannelCodes' }
  ],
  guideTopics: {
    start: ['开局必看', '预下载、选星系、领福利'],
    money: ['赚钱与货币', '碎钱、星订单、足迹'],
    neighbors: ['友邻玩法', '相遇、送礼和入住'],
    daily: ['每日必做', '收田、补货、看进度'],
    life: ['生活玩法', '种植、烹饪和生物图鉴'],
    sea: ['星海与活动', '星锚、星屿和组队礼']
  },
  guide: [
    {
      topic: 'start', title: '开服前准备客户端', tag: '官方资讯', source: 'launch',
      points: ['PC、安卓和 iOS 都可提前下载安装。玩过测试的玩家，先卸载旧客户端，再装公测版。', '预下载只准备文件。12 月 4 日 09:00（北京时间）后再进游戏。']
    },
    {
      topic: 'start', title: '首登先登记星球', tag: '连接测试路线', source: 'gamyr',
      points: ['面貌设定后，沿剧情到星球登记处找莫白，为自己的星球取名。接着做眼下的任务，逐步拿齐采集工具。', '禾夏偏湿润绿野，塔法偏干燥草原。初始友邻和特产也有差异，缺的特产可等航行或拜访功能开放后再补。选自己喜欢的起点即可。'],
      extraSource: ['galaxies', '星系资料']
    },
    {
      topic: 'life', title: '种好第一块田，留出建造空间', tag: '连接测试经验', source: 'gamyr',
      points: ['种植解锁后先种一小片，浇水、收获一轮，再决定要不要扩大。查看露卡树的奖励预览，确认后续农田与区域何时开放。', '先考虑房屋、田地和通道的位置。布局工具与地形改造分阶段开放，想动地形时再看对应任务提示。'],
      extraSource: ['building', '建造解锁参考']
    },
    {
      topic: 'life', title: '采集先按配方找材料', tag: '连接测试经验', source: 'materials',
      points: ['木材按配方找对应树种，石英和铁矿按矿点找，碎贝壳和珊瑚枝可以去海滩留意。', '出发前看看任务缺哪些材料，优先补缺。留下任务、制作和食谱要用的部分，再卖余量。']
    },
    {
      id: 'meet-neighbors', topic: 'neighbors', title: '出海采集，顺路认识友邻', tag: '连接测试经验', source: 'neighbors',
      points: ['航行开放后，想结识普通友邻可选常规探索。找季节友邻时，先看对应的季节星屿是否开放。', '遇见后先对话，再通过日常互动、送礼推进关系。满足游戏内的邀请条件后，再办理入住。', '送礼时一起看物品的颜色、材质和食材标签。遇到同时符合喜欢和反感标签的礼物，可以换一个。'],
      action: ['friends', '去友邻图鉴']
    },
    {
      topic: 'start', title: '福利分活动中心和飞件箱领取', tag: '开服福利', source: 'redemption',
      points: ['解锁活动中心后，记得检查预约奖励、签到和成长活动。组队礼先确认活动页已成团。', '兑换码在「设置 → 账号 → 兑换码」输入，兑换后去飞件箱查看奖励。按国服或国际服选对应的码。'],
      action: ['events', '去福利页']
    },
    {
      topic: 'money', title: '前期先做能交的星订单', tag: '玩家经验', source: 'dough',
      points: ['星订单解锁后，先看提交清单和报酬。材料已经齐全的单可以先交，需要反复跑图的单等顺路补齐。', '菜市会给部分作物更高的售价。留好用来做任务和烹饪的量，再按当天报价出售余量。']
    },
    {
      topic: 'money', title: '碎钱、足迹分开规划', tag: '玩家经验',
      points: ['碎钱主要用于日常购买。足迹有自己的获取和消费入口，领任务奖励时认清货币图标。', '买种子、家具或星锚前先看对应商店收哪种货币，再决定优先攒哪一种。']
    },
    {
      topic: 'money', title: '料理和家具出手前先算一笔', tag: '玩家经验', source: 'dough',
      points: ['想靠加工赚钱时，先对比成品的报价和全部原料各自出售的总价。先试做一件，再决定是否批量处理。', '兼顾体力和备货。常用的恢复料理可以留几份，稀有材料按计划使用。']
    },
    {
      id: 'give-gifts', topic: 'neighbors', title: '送礼先看标签与当天状态', tag: '连接测试经验', source: 'neighborGifts',
      points: ['打开地图找友邻，查看当天的对话和赠礼状态。进入送礼界面后核对当前显示的偏好。', '同一种材料对不同友邻的效果可能相反。测试中绵朵莉可收杂草，缇卡则反感杂草。'],
      action: ['friends', '查礼物偏好']
    },
    {
      topic: 'daily', title: '上线先走一圈自己的星球', tag: '玩家清单',
      points: ['先收成熟作物、给还没成熟的地块浇水，再查订单有没有可以就地交付的材料。', '需要补资源时顺路走沙滩和河边，留意流星与当季采集物。具体刷新条件以游戏内为准。']
    },
    {
      topic: 'daily', title: '收工前看商店、任务和友邻', tag: '玩家清单',
      points: ['在商店确认当期商品和作物卖价，按眼下的配方和预算补货。', '检查活动签到和足迹任务。顺路跟正在培养的友邻聊一聊，有合适的礼物再送。']
    },
    {
      id: 'cooking-ingredients', topic: 'life', title: '做菜时区分鱼类和海岸食材', tag: '连接测试经验', source: 'faq',
      points: ['食谱写鱼类时查钓鱼产物，写海鲜时先查赶海生物。名称一样的食材也要留意品质要求。', '遇到陌生食谱先少量试做。若料理要求先学配方，就按游戏提示找食谱。'],
      action: ['recipes', '查食谱']
    },
    {
      id: 'cooking-friends', topic: 'life', title: '给友邻做料理前先查偏好', tag: '历史测试参考', source: 'recipes',
      points: ['到食谱图鉴选友邻，查看资料里有记录的喜爱或避开菜品。点开菜品，可以核对厨具、配料和所需品质。', '已经做过的菜可在图鉴标记，结识或入住的友邻可在角色档案记录。送出前以游戏里的最新反馈为准。'],
      action: ['recipes', '查友邻喜欢的菜']
    },
    {
      topic: 'life', title: '补鱼虫和赶海图鉴先筛条件',
      points: ['先选钓鱼、捕虫或赶海，再用区域、生境、时段筛出目标。有天气记录的条目可再核对天气。', '抓到后去工具箱标记已收集，下次用未收集筛选继续补。'],
      action: ['dex', '去图鉴']
    },
    {
      topic: 'sea', title: '星海出发前先查星锚和目的地', tag: '玩家经验',
      points: ['航行解锁后先看剩余星锚和登岛确认提示。想找特定材料时，提前定好目标再登岛。', '鱼虫等具体生物可能随地点和当时条件变化。出发前可在本地图鉴筛选。'],
      action: ['dex', '查出没条件']
    },
    {
      topic: 'sea', title: '三人组队礼在哪里领', tag: '官方活动', source: 'officialTeam',
      points: ['队伍三人都需要完成预约，并在官方活动页确认成团。已成团后去游戏内活动中心查看阿奇宝上衣自选包。', '国服组队活动截止到 12 月 25 日上午 10:00（北京时间）。'],
      action: ['events', '去福利页']
    }
  ],
  neighborRoles: {
    云果: '种植家', 伊佐奇: '斗虫训练师', 多杰朗: '制帽师', 蛮蛮: '武打演员', 萨飞里: '探险向导', 哈佩诺: '星海巡查员',
    缇卡: '农学生', 热贝尔: '宝石小匠', 绵朵莉: '玩偶设计师', 鹤玉: '温泉馆老板', 幻雪: '神秘学研习生', 纳蕾娜: '潮汐谱曲师',
    奥陌陌: '星空精灵', 艾莎莎尼: '星海飞车手', 莫白: '生活协理员', 格连: '商店店长', 墨尔斯: '万象馆馆长'
  },
  neighborDetails: {
    云果: { id: 'yunguo', english: 'Yunguo', birthday: '9 月 19 日', galaxy: '禾夏', description: '见到陌生人会有点害羞，照顾作物却十分细心。她会留意土壤干湿、肥料和虫害，希望大家种下的东西都能顺利收成。', voice: '矢野妃菜喜' },
    伊佐奇: { id: 'isaki', english: 'Isaki', birthday: '7 月 22 日', galaxy: '禾夏', description: '热衷训练甲虫。追虫时哪怕摔了一跤，他也会爬起来接着追。' },
    多杰朗: { id: 'dorjelang', english: 'Dorjelang', birthday: '5 月 2 日', galaxy: '禾夏', description: '喜欢静下心编织帽子，希望客人戴上自己做的帽子时能迎来好运。' },
    蛮蛮: { id: 'manna', english: 'Manna', birthday: '2 月 22 日', galaxy: '禾夏', description: '把热爱融进武打表演，喜欢用动作说出自己的心情。' },
    萨飞里: { id: 'msafiri', english: 'Msafiri', birthday: '8 月 8 日', galaxy: '塔法', description: '带队探索时习惯先做准备。路上遇到变故，也总能从容地想出办法。' },
    哈佩诺: { id: 'harpeno', english: 'Harpeno', birthday: '12 月 7 日', galaxy: '塔法', description: '平时负责巡查航道，遇到陷入危险的旅人，也会帮他们找到安全路线。' },
    缇卡: { id: 'tika', english: 'Tika', birthday: '8 月 16 日', galaxy: '塔法', description: '热衷农业研究，喜欢观察作物的变化，探索新的种植办法。' },
    热贝尔: { id: 'rebella', english: 'Rebella', birthday: '2 月 9 日', galaxy: 'Norvan', description: '擅长找矿石，对闪闪发亮的宝石很有兴趣，喜欢按自己的节奏做事。' },
    绵朵莉: { id: 'medowlyn', english: 'Medowlyn', birthday: '7 月 5 日', galaxy: 'Norvan', description: '擅长设计玩偶，会把值得珍藏的回忆变成作品。' },
    鹤玉: { id: 'heyu', english: 'Heyu', birthday: '2 月 15 日', galaxy: '禾夏', description: '经营温泉馆，接待在旅途中想泡汤歇脚的客人。' },
    幻雪: { id: 'huanxue', english: 'Frostia', birthday: '9 月 9 日', galaxy: 'Norvan' },
    纳蕾娜: { id: 'naleina', english: 'Nerina', birthday: '6 月 8 日', galaxy: 'Pashah' },
    奥陌陌: { id: 'aomomo' },
    艾莎莎尼: { id: 'ashani', english: 'Elsasani', birthday: '2 月 14 日', description: '星海飞车手，也在新手旅途中担任引导员。' },
    莫白: { id: 'mobai', english: 'Mobai', birthday: '2 月 19 日', description: '初到星球登记处时会遇见的生活协理员。' },
    格连: { id: 'gelian', english: 'Glenn', birthday: '5 月 1 日' },
    墨尔斯: { id: 'moersi', english: 'Mors', birthday: '12 月 8 日' }
  },
  neighborGifts: [
    { name: '云果', likes: '竹制品、农牧装饰、肥料、绿色或红色的物品', avoids: '塑料、黑色物品', example: '苹果或竹子' },
    { name: '伊佐奇', likes: '甲虫、户外摆设', avoids: '鱼、古典风物品', example: '独角仙' },
    { name: '多杰朗', likes: '帽饰、烧烤', avoids: '金属、甲虫' },
    { name: '蛮蛮', likes: '水果类料理、黑白物品', avoids: '辣椒' },
    { name: '萨飞里', likes: '烧烤、藤草制品', avoids: '饮品、浴缸' },
    { name: '哈佩诺', likes: '炖菜、木制品', avoids: '玻璃、笔记本电脑' },
    { name: '缇卡', likes: '含水果的料理、木制品', avoids: '杂草、学习用品', example: '牛油果' },
    { name: '热贝尔', likes: '荤菜、石制品', avoids: '素菜、塑料' },
    { name: '绵朵莉', likes: '玩偶、鲜花', avoids: '金属、赶海生物', example: '杂草' },
    { name: '鹤玉', likes: '甜点、黑白物品', avoids: '带鱼或海鲜的料理' }
  ],
  events: [
    { title: '预约与里程碑奖励', text: '完成预约可核对星空贴贴手灯。千万预约档已达成，开服后记得在游戏内查看小星苗套装的领取条件。', tag: '公测后', source: 'tapLaunchGifts' },
    { title: '树下七日七盏茶', text: '按签到活动累计登录七天，可合计领取 10 个奇物海哨。', tag: '登录礼', source: 'cn' },
    { title: '种星成长礼', text: '把露卡树升到 30 级，按成长进度累计领取 10 个小海哨。', tag: '成长礼', source: 'cn' },
    { title: '三人组队上衣', text: '三位成员完成预约并成功成团后，到游戏内活动中心核对阿奇宝上衣自选包。12 月 25 日上午 10:00 截止组队。', tag: '国服组队', source: 'officialTeam' },
    { title: '杏鲍菇转转乐', text: '国服官网首页有活动入口，参与有机会获得实物杏鲍菇礼包。活动截至 2026 年 12 月 25 日 10:00（北京时间）。', tag: '官方实物活动', source: 'tapMushroom' }
  ],
  categories: {
    fish: { title: '钓鱼' },
    bugs: { title: '捕虫' },
    shore: { title: '赶海' },
    crops: { title: '作物' }
  }
};
