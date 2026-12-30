/* Game static data: tiers, 24 products, Musk meme notifications, titles & hot-search copy */
(function () {
  window.DEFAULT_NETWORTH = {
    name: '埃隆·马斯克',
    source: '福布斯实时榜参考',
    date: '2026-12-22',
    netWorthUsd: 952500000000,
    passivePerSecUsd: 48200,
    usdToCny: 6.71,
    liveApiUrls: [],
    unlockVideoBvid: 'BV1T7UQzYE8n'
  };

  /* Bilibili Toy 官方 SDK 关注 / 三连解锁配置（发布视频后把 BV 号填到 videoBvid 或 data/networth.json 的 unlockVideoBvid 即可精准校验该视频） */
  window.TOY_UNLOCK_CONFIG = {
    authorMid: '508370718',
    authorName: 'AI神魔东西',
    videoBvid: 'BV1T7UQzYE8n'
  };

  window.TIERS = [
    { id: 1, key: 't1', name: '日常整活', short: '日常整活', badge: '黑卡 I 级', minSpent: 0, minUniquePrev: 0, raceMinQtyPrev: 0, raceMinUniquePrev: 0 },
    { id: 2, key: 't2', name: '豪车顶奢', short: '豪车顶奢', badge: '黑卡 II 级', minSpent: 5_000_000, minUniquePrev: 3, raceMinQtyPrev: 120, raceMinUniquePrev: 4 },
    { id: 3, key: 't3', name: '资本收购', short: '资本收购', badge: '黑卡 III 级', minSpent: 4_000_000_000, minUniquePrev: 3, raceMinQtyPrev: 100, raceMinUniquePrev: 4 },
    { id: 4, key: 't4', name: '宇宙离谱', short: '宇宙离谱', badge: '造神黑卡', minSpent: 150_000_000_000, minUniquePrev: 3, raceMinQtyPrev: 90, raceMinUniquePrev: 4 }
  ];

  /* Generated 3D showcase images for the 6 featured hot-search items */
  window.FEATURED_SEARCH = [
    { id: 'starship', label: '星舰', img: './img/starship.jpg' },
    { id: 'dyson', label: '戴森球', img: './img/dyson.jpg' },
    { id: 'moon', label: '月球', img: './img/moon.jpg' },
    { id: 'kfc', label: '疯狂星期四', img: './img/kfc.jpg' },
    { id: 'governor', label: '总督', img: './img/governor.jpg' },
    { id: 'weekend', label: '三休制', img: './img/weekend.jpg' }
  ];

  window.PRODUCT_IMAGES = {};
  window.FEATURED_SEARCH.forEach(item => { window.PRODUCT_IMAGES[item.id] = item.img; });

  /* stock: null means unlimited (ensures player can never soft-lock and can always hit exact $0) */
  window.PRODUCTS = [
    // Tier 1
    {
      id: 'lemonade', tier: 1, name: '柠檬水喝一口就倒', price: 1, stock: null,
      tag: '报复消费', tagBg: 'rgba(22,163,74,0.14)', tagColor: '#15803D',
      bg: 'linear-gradient(145deg,#F3FCEB,#DCF5C9)',
      hot: '首富豪购{n}杯柠檬水称只喝第一口',
      tweet: '别问为什么买这么多柠檬水，我想测测整条街的柠檬库存。🍋',
      commenter: '雪王巡逻员', comment: '哥，留两颗柠檬给明天上班的打工人吧！'
    },
    {
      id: 'kfc', tier: 1, name: '疯狂星期四V我50', price: 7, stock: null,
      tag: '日常整活', tagBg: 'rgba(255,107,0,0.14)', tagColor: '#C2410C',
      bg: 'linear-gradient(145deg,#FFF8EC,#FDECD0)',
      hot: '首富清空全网疯狂星期四，炸鸡股涨停',
      tweet: '本来只是想V自己50，不小心按成了给全区请客。🍗',
      commenter: '饥饿的程序员', comment: '谢谢老板，我现在立刻给你写一份登月PPT。'
    },
    {
      id: 'scratch', tier: 1, name: '买空全城刮刮乐', price: 500, stock: 2000,
      tag: '非酋测试', tagBg: 'rgba(239,68,68,0.14)', tagColor: '#B91C1C',
      bg: 'linear-gradient(145deg,#FEF2F2,#FECACA)',
      hot: '首富狂刮{n}箱刮刮乐，中了20块钱',
      tweet: '花钱买快乐，刮出来二十块比赚二十亿还激动。',
      commenter: '运气守恒定律', comment: '看吧，有钱人也中不了大奖（酸）。'
    },
    {
      id: 'gpu', tier: 1, name: 'RTX 6090 当砖砌墙', price: 3_500, stock: 1000,
      tag: '硬核装机', tagBg: 'rgba(15,23,42,0.12)', tagColor: '#0F172A',
      bg: 'linear-gradient(145deg,#ECFDF5,#D1FAE5)',
      hot: '全球显卡一夜断货，疑被首富拿去砌狗窝',
      tweet: '冬天有点冷，打算用机房顺便给火星基地供暖。',
      commenter: '等等党大胜利', comment: '等等党这辈子算彻底输麻了😭'
    },
    {
      id: 'governor', tier: 1, name: '全站UP主总督礼包', price: 28_000, stock: 400,
      tag: 'B站限定', tagBg: 'rgba(251,114,153,0.18)', tagColor: '#DB2777',
      bg: 'linear-gradient(145deg,#FFF0F6,#E0F2FE)',
      hot: '神秘账号一口气狂刷{n}个总督',
      tweet: '今天刷视频很开心，顺手把整个分区的UP主都催更了。',
      commenter: '鸽王UP主', comment: '老板别刷了！我现在就通宵剪片子！！'
    },
    {
      id: 'milktea_shop', tier: 1, name: '盘下整条街奶茶店', price: 180_000, stock: 80,
      tag: '财富自由', tagBg: 'rgba(234,88,12,0.14)', tagColor: '#C2410C',
      bg: 'linear-gradient(145deg,#FFF7ED,#FED7AA)',
      hot: '首富嫌排队太慢直接买下整条奶茶街',
      tweet: '以后去冰三分糖不用排队了，整条街只给我做。',
      commenter: '打工人小王', comment: '哥，你删掉的零头够我还三辈子房贷了。'
    },

    // Tier 2
    {
      id: 'cybertruck', tier: 2, name: 'Cybertruck 车队', price: 100_000, stock: null,
      tag: '自家特供', tagBg: 'rgba(20,21,26,0.12)', tagColor: '#1F2937',
      bg: 'linear-gradient(145deg,#EEF2F7,#DCE3EE)',
      hot: '首富顺手自购{n}辆Cybertruck送路人',
      tweet: '不小心多按了几个零，买了{n}辆不锈钢皮卡。温馨提示：别拿铁球砸玻璃。',
      commenter: '街边洗车师傅', comment: '这车真好洗，全是平面，三分钟搞定。'
    },
    {
      id: 'hypercar', tier: 2, name: '限量黄金超跑收藏', price: 4_500_000, stock: 120,
      tag: '顶奢玩具', tagBg: 'rgba(217,119,6,0.15)', tagColor: '#B45309',
      bg: 'linear-gradient(145deg,#FEFCE8,#FDE68A)',
      hot: '全球限量黄金超跑被同一人打包买走',
      tweet: '平时也不怎么开，主要放车库里当反光板照亮。',
      commenter: '共享单车VIP', comment: '我刚花1.5元解锁了一辆小蓝车，四舍五入一样。'
    },
    {
      id: 'jet', tier: 2, name: '湾流 G700 私人飞机', price: 78_000_000, stock: 30,
      tag: '打飞的', tagBg: 'rgba(2,132,199,0.14)', tagColor: '#0369A1',
      bg: 'linear-gradient(145deg,#F0F9FF,#BAE6FD)',
      hot: '首富花重金囤{n}架湾流：每天换一架涂装',
      tweet: '堵车五分钟实在受不了，飞过去吃碗面马上回来。',
      commenter: '早高峰地铁人', comment: '我在三号线被挤成了二维生物。'
    },
    {
      id: 'island', tier: 2, name: '太平洋私人海岛', price: 120_000_000, stock: 20,
      tag: '买岛躺平', tagBg: 'rgba(14,116,144,0.14)', tagColor: '#0E7490',
      bg: 'linear-gradient(145deg,#ECFEFF,#A5F3FC)',
      hot: '首富购入{n}座海岛：用来当信号满格鱼塘',
      tweet: '给海岛全覆盖了星链，现在连海鸥都能刷4K视频了。',
      commenter: '海岛保洁应聘者', comment: '老板还招在沙滩上数椰子的总监吗？'
    },
    {
      id: 'yacht', tier: 2, name: '百米级超级游艇', price: 500_000_000, stock: 10,
      tag: '海上行宫', tagBg: 'rgba(30,41,59,0.12)', tagColor: '#1E293B',
      bg: 'linear-gradient(145deg,#EFF6FF,#BFDBFE)',
      hot: '首富集齐{n}艘超级游艇准备在海上拼乐高',
      tweet: '大游艇停不下小游艇，所以我又买了艘更大的母艇。',
      commenter: '晕船人士', comment: '幸好我买不起，不然肯定吐在真皮沙发上。'
    },
    {
      id: 'club', tier: 2, name: '收购英超豪门俱乐部', price: 3_500_000_000, stock: 5,
      tag: '资本老板', tagBg: 'rgba(185,28,28,0.14)', tagColor: '#B91C1C',
      bg: 'linear-gradient(145deg,#FEF2F2,#FECACA)',
      hot: '首富豪掷千金买下足球豪门：球衣全印X',
      tweet: '这次不是开玩笑发推，我真把球队买下来了。⚽',
      commenter: '老球迷', comment: '老板先把锋线买好，求你别自己上场踢前锋！'
    },

    // Tier 3
    {
      id: 'anime', tier: 3, name: '收购烂尾番出续作', price: 60_000_000, stock: 25,
      tag: 'B站限定', tagBg: 'rgba(147,51,234,0.14)', tagColor: '#7E22CE',
      bg: 'linear-gradient(145deg,#F5F0FF,#E9D5FF)',
      hot: '首富怒买{n}部烂尾番剧版权：强制重做结局',
      tweet: '昨晚追番被结局气睡不着，天亮就把制作委员会买了。',
      commenter: '二次元圆梦人', comment: '这钱你花得太值了！请顺便把某游戏第二部也催了！'
    },
    {
      id: 'starship', tier: 3, name: 'SpaceX 星舰火箭', price: 150_000_000, stock: 80,
      tag: '烟花原料', tagBg: 'rgba(255,255,255,0.18)', tagColor: '#FDE047',
      bg: 'linear-gradient(145deg,#1E1B4B,#312E81)',
      hot: '发射场排队{n}枚星舰，网友：百亿级烟花秀',
      tweet: '只要炸得够壮观，就不算失败，叫“计划外快速拆解”。🚀',
      commenter: '熬夜看直播', comment: '好耶！等了一晚上就等那一声听个响！'
    },
    {
      id: 'gacha', tier: 3, name: '抽卡保底改1抽必出', price: 800_000_000, stock: 12,
      tag: '功德+999', tagBg: 'rgba(217,119,6,0.16)', tagColor: '#B45309',
      bg: 'linear-gradient(145deg,#FEFCE8,#FDE68A)',
      hot: '首富收购游戏厂商将卡池爆率调成100%',
      tweet: '保底歪了三次，现在谁也别想歪了，全服十连十金。✨',
      commenter: '全服玩家', comment: '电子赛博活菩萨！刚才那发我终于不歪了！'
    },
    {
      id: 'studio', tier: 3, name: '买下好莱坞顶级片厂', price: 9_000_000_000, stock: 6,
      tag: '带资进组', tagBg: 'rgba(15,23,42,0.14)', tagColor: '#0F172A',
      bg: 'linear-gradient(145deg,#F1F5F9,#CBD5E1)',
      hot: '首富买下大片厂：下部科幻片去真火星拍',
      tweet: '别用绿幕了，实景拍摄也就多发两艘火箭的事。🎬',
      commenter: '特效师', comment: '太好了，这次不用通宵渲染沙尘暴了！'
    },
    {
      id: 'aifarm', tier: 3, name: '建百万张算力卡机房', price: 32_000_000_000, stock: 4,
      tag: '显卡黑洞', tagBg: 'rgba(56,189,248,0.18)', tagColor: '#7DD3FC',
      bg: 'linear-gradient(145deg,#0F172A,#1E293B)',
      hot: '首富新建百万卡AI集群，附近城市灯光闪了一下',
      tweet: '新模型训练好了，它给我的第一条建议是：花钱再快点。',
      commenter: '供电局师傅', comment: '哥，拉闸之前能提前发个微信吗？'
    },
    {
      id: 'social', tier: 3, name: '收购社交平台改名X', price: 44_000_000_000, stock: 3,
      tag: '经典复刻', tagBg: 'rgba(242,208,139,0.2)', tagColor: '#F2D08B',
      bg: 'linear-gradient(145deg,#111827,#030712)',
      hot: '首富抱着洗手池走进大楼：以后都叫X',
      tweet: 'Let that sink in. 顺便把蓝鸟图标换成了极简大写X。',
      commenter: '品牌设计师', comment: '最省设计费的440亿美元。'
    },

    // Tier 4
    {
      id: 'roadster', tier: 4, name: '发跑车去火星兜风', price: 2_000_000_000, stock: 12,
      tag: '名场面', tagBg: 'rgba(234,88,12,0.16)', tagColor: '#C2410C',
      bg: 'linear-gradient(145deg,#FFF1EC,#FED7AA)',
      hot: '太空轨道新增{n}辆敞篷跑车，外星交警懵了',
      tweet: '在太空不用交停车费，也不会被贴条。',
      commenter: '火星驾校', comment: '请问星际科目二需要倒车入坑吗？'
    },
    {
      id: 'moon', tier: 4, name: '月球刻成自己头像', price: 35_000_000_000, stock: 4,
      tag: '天文整活', tagBg: 'rgba(250,204,21,0.2)', tagColor: '#FDE047',
      bg: 'linear-gradient(145deg,#0F172A,#1E293B)',
      hot: '天文台震动：满月表面出现巨型墨镜微笑',
      tweet: '以后每个中秋节，大家抬头都能看到我的表情包。🌕😎',
      commenter: '嫦娥仙子', comment: '能不能把我门口的激光灯关掉，刺眼！'
    },
    {
      id: 'weekend', tier: 4, name: '买断全球强制三休制', price: 50_000_000_000, stock: 4,
      tag: '人类之光', tagBg: 'rgba(22,163,74,0.16)', tagColor: '#15803D',
      bg: 'linear-gradient(145deg,#ECFDF5,#A7F3D0)',
      hot: '首富自掏腰包补贴全球：周五起全部放假！',
      tweet: '经认真计算，大家多休一天不影响我继续造火箭。',
      commenter: '全体打工人', comment: '从今天起你就是我唯一的互联网教父！'
    },
    {
      id: 'mars_city', tier: 4, name: '火星黄金纪念城', price: 75_000_000_000, stock: 4,
      tag: '星际地产', tagBg: 'rgba(251,146,60,0.2)', tagColor: '#FED7AA',
      bg: 'linear-gradient(145deg,#431407,#7C2D12)',
      hot: '火星首座黄金穹顶城封顶，免收物业费',
      tweet: '学区房有点远，坐星舰通勤大概需要六个月。',
      commenter: '房地产中介', comment: '南北通透、无PM2.5、零噪音，唯一缺点没氧气。'
    },
    {
      id: 'solar', tier: 4, name: '买下太阳系冠名权', price: 110_000_000_000, stock: 3,
      tag: '终极离谱', tagBg: 'rgba(167,139,250,0.22)', tagColor: '#DDD6FE',
      bg: 'linear-gradient(145deg,#1E1B4B,#090A1A)',
      hot: '太阳系正式更名为“X星系”，木星改叫大号球',
      tweet: '下一个目标：等财务审批完把银河系也谈下来。',
      commenter: '三体观察员', comment: '这届人类首富是不是有点过于松弛了？'
    },
    {
      id: 'dyson', tier: 4, name: '戴森球一期工程', price: 150_000_000_000, stock: 3,
      tag: '造神计划', tagBg: 'rgba(250,204,21,0.22)', tagColor: '#FEF08A',
      bg: 'linear-gradient(145deg,#1C1917,#292524)',
      hot: '首富全款开工戴森球，给手机充100%电',
      tweet: '算了下电费，还是直接把太阳包起来比较划算。☀️',
      commenter: '二级文明客服', comment: '您好，您的宇宙级订单已发货，请保持星系畅通。'
    }
  ];

  /* Standalone ambient hot-search headlines (cycled via shuffle-bag on Home, zero duplicates) */
  window.AMBIENT_HOT = [
    { text: '首富凌晨三点发了个狗头，币圈集体失眠', badge: '爆', color: '#DC2626' },
    { text: '星舰试飞变身烟花，官方：计划外快速拆解', badge: '爆', color: '#DC2626' },
    { text: '防弹皮卡发布会一铁球砸碎车窗名场面', badge: '热', color: '#F97316' },
    { text: '首富抱着洗手池走进新买的大楼', badge: '热', color: '#F97316' },
    { text: '如果给你九千亿美元，60秒不用倍率能花多少', badge: '沸', color: '#EC4899' },
    { text: '花钱速度赶不上每秒利息是什么体验', badge: '沸', color: '#EC4899' },
    { text: '为什么他要把买下的所有东西都改名叫X', badge: '热', color: '#F97316' },
    { text: '火星单程船票什么时候支持花呗分期', badge: '新', color: '#3B82F6' },
    { text: '筷子夹火箭成功，网友：下次能夹住我外卖吗', badge: '爆', color: '#DC2626' },
    { text: '世纪八角笼约架最新进展：我妈不让去', badge: '热', color: '#F97316' },
    { text: '百万张算力卡同时开机，周边路灯闪了一下', badge: '沸', color: '#EC4899' },
    { text: '太空那辆红色敞篷跑车至今没交停车费', badge: '热', color: '#F97316' },
    { text: '人形机器人学会叠衣服，速度像极了周一的我', badge: '新', color: '#3B82F6' },
    { text: '首富发投票问要不要买可乐公司把配方改回去', badge: '热', color: '#F97316' },
    { text: '给儿子起名像Wi-Fi密码是什么体验', badge: '沸', color: '#EC4899' },
    { text: '星链卫星排成一串夜空发光，外星人看懵了', badge: '新', color: '#3B82F6' },
    { text: '首富称每天睡六小时，其余时间在画大饼和发推', badge: '热', color: '#F97316' },
    { text: '太阳磁暴吹掉几十颗卫星：这波算大自然的', badge: '新', color: '#3B82F6' },
    { text: '有人算过他掉地上100美元弯腰捡其实亏钱', badge: '沸', color: '#EC4899' },
    { text: 'Cybertruck洗车只需三分钟因为全是平面', badge: '新', color: '#3B82F6' },
    { text: '粉丝催更明年载人登火星：已经在PPT里登完了', badge: '热', color: '#F97316' },
    { text: '全球打工人联名众筹求首富买断强制三休制', badge: '爆', color: '#DC2626' }
  ];

  /* Standalone ambient meme social posts (cycled via shuffle-bag, varied accounts & top comments) */
  window.AMBIENT_POSTS = [
    {
      id: 'ap_sink', name: '埃隆·今日首富', role: '本人', avatar: '😎',
      source: '来自 新大楼前台',
      text: '刚抱着一只陶瓷洗手池走进大门，前台问我是不是通下水道的。我说差不多，顺便把公司图标改成 X。',
      tag: '经典名场面 · 440亿收购',
      commenter: '品牌设计师', comment: '史上最省设计费的 Logo，Word 打一个字母收工。'
    },
    {
      id: 'ap_glass', name: '埃隆·今日首富', role: '本人', avatar: '😎',
      source: '来自 发布会后台',
      text: '好消息：铁球没有穿透防弹车窗。坏消息：玻璃裂成了蜘蛛网，而且我砸了两扇。😅',
      tag: 'Cybertruck 发布会',
      commenter: '贴膜小哥', comment: '老板别慌，明天我立刻上架同款碎屏贴纸。'
    },
    {
      id: 'ap_rud', name: 'SpaceX 现场速报', role: '官号', avatar: '🚀',
      source: '来自 星舰发射台',
      text: '本次试飞在升空 4 分钟后圆满发生“计划外快速拆解”，团队采集到了海量宝贵的烟花数据！',
      tag: '星舰发射实况',
      commenter: '熬夜看直播', comment: '翻译一下：炸了，但炸得非常科学且很贵。'
    },
    {
      id: 'ap_mom', name: '体育娱乐吃瓜社', role: '媒体', avatar: '🥊',
      source: '来自 罗马斗兽场',
      text: '【突发】万众期待的科技大佬约架宣布暂缓，双方均表示日程太满，顺便把热搜挂了一整周。',
      tag: '世纪约架',
      commenter: '卖瓜群众', comment: '建议改成在游戏里比谁 60 秒花钱更快，我买前排票。'
    },
    {
      id: 'ap_roadster', name: '火星交通广播', role: '媒体', avatar: '🚗',
      source: '来自 太阳系轨道',
      text: '提醒各位宇航员：前方轨道仍有一辆无牌红色敞篷跑车在播放摇滚乐，已连续超速漂移多年。',
      tag: '太空违停记录',
      commenter: '火星驾校', comment: '请问星际科目二需要倒车入陨石坑吗？'
    },
    {
      id: 'ap_drop100', name: '华尔街算账bot', role: '科普', avatar: '💸',
      source: '来自 电子计算器',
      text: '严谨测算：按首富当前每秒身价涨幅，如果地上掉了一张 100 美元钞票，他弯腰 2 秒捡起来反而亏了 9.6 万。',
      tag: '离谱经济学',
      commenter: '打工人小王', comment: '太惨了，以后你掉地上千万别捡，我负责帮你止损。'
    },
    {
      id: 'ap_wifi', name: '数码整活君', role: 'UP主', avatar: '🤖',
      source: '来自 键盘区',
      text: '每次给家里路由器重置密码没灵感的时候，我就去翻一下首富家孩子的名字，安全系数直接拉满。',
      tag: '起名鬼才',
      commenter: '网络安全员', comment: '包含大小写字母、数字、连字符和罗马字符，满分！'
    },
    {
      id: 'ap_chopstick', name: '航天发射观察', role: '科普', avatar: '🥢',
      source: '来自 发射塔顶',
      text: '20 层楼高的火箭助推器倒车精准落进机械臂“筷子”里，中华传统餐具文化在航天界再下一城。',
      tag: '筷子夹火箭',
      commenter: '外卖骑手', comment: '厉害了，不过我用筷子夹花生米还是会滑。'
    },
    {
      id: 'ap_doge', name: '埃隆·今日首富', role: '本人', avatar: '😎',
      source: '来自 凌晨三点',
      text: '今晚其实什么都没打算发，就是顺手点开表情包打了个哈欠。怎么全网 K 线突然又竖起来了？🐕',
      tag: '深夜发推',
      commenter: '熬夜散户', comment: '哥，求你买个好点的枕头早点睡觉吧！'
    },
    {
      id: 'ap_mars_house', name: '火星地产周刊', role: '媒体', avatar: '🪐',
      source: '来自 黄金穹顶城',
      text: '最新一期火星移民样板间开放：南北通透、360° 荒漠景观、免收物业费，唯一缺点是通勤单程六个月。',
      tag: '星际楼市',
      commenter: '早高峰地铁人', comment: '不堵车就行，我在三号线感觉已经坐了六个月了。'
    },
    {
      id: 'ap_gpu', name: '全球财经快讯', role: '快讯', avatar: '⚡',
      source: '来自 算力中心',
      text: '新落成的百万张显卡 AI 机房今日通电测试，周围小镇居民表示：手机放在窗台上好像自己开始充电了。',
      tag: '显卡黑洞',
      commenter: '供电局师傅', comment: '下次训练新模型前麻烦提前在群里说一声。'
    },
    {
      id: 'ap_bot', name: '科技测评小陈', role: 'UP主', avatar: '🦾',
      source: '来自 实验室',
      text: '实测最新人形机器人叠衬衫：动作优雅、神情从容，叠一件花了三分钟，完美复刻了我周五下班前的状态。',
      tag: '机器人摸鱼',
      commenter: '工位哲学家', comment: '别卷了，看来机器人也想等周末三休制。'
    },
    {
      id: 'ap_ppt', name: '互联网画饼协会', role: '整活', avatar: '🎨',
      source: '来自 明年一定',
      text: '记者问：“完全自动驾驶什么时候能实现？”首富微笑回答：“明年。”——这条新闻已连续复用十年。',
      tag: '经典明年',
      commenter: '鸽王UP主', comment: '学会了，下次粉丝催更我就说在和星舰一起排期。'
    },
    {
      id: 'ap_wash', name: 'Cybertruck 车主群', role: '车友', avatar: '🛻',
      source: '来自 街边洗车店',
      text: '今天去洗车，老板拿着刮玻璃器刷刷刷三分钟就搞定了，还感动地给我打了八折：第一次洗这么方的车。',
      tag: '不锈钢美学',
      commenter: '不锈钢盆厂长', comment: '其实这就是一台装了四个轮子的豪华大饭盒。'
    }
  ];

  /*
   * Elon Musk meme push notifications:
   * - type: 'choice'  -> player picks between 2 options (auto-resolves on timeout)
   * - type: 'instant' -> uncontrollable real-world shock; immediately earns or loses money
   */
  window.MEME_EVENTS = [
    // --- Uncontrollable direct-earn notifications ---
    {
      id: 'inst_earnings', type: 'instant',
      icon: '📈', iconBg: '#15803D', app: '突发财经 · 盘后',
      title: '财报大超预期，股价盘后暴涨！',
      body: '华尔街连夜改口上调评级，你发呆的功夫身价直接起飞。',
      delta: 52_000_000_000,
      hot: '财报远超预期，首富盘后躺赚520亿美元'
    },
    {
      id: 'inst_chopsticks', type: 'instant',
      icon: '🚀', iconBg: '#0369A1', app: 'SpaceX 直播快讯',
      title: '“筷子夹火箭”一次回收成功！',
      body: '全球五千万观众起立鼓掌，SpaceX 估值瞬间暴涨！',
      delta: 78_000_000_000,
      hot: '筷子夹住星舰助推器！首富身价单日暴涨780亿'
    },
    {
      id: 'inst_xai', type: 'instant',
      icon: '🤖', iconBg: '#4F46E5', app: '科技头条 · AI',
      title: 'xAI 新模型刷爆全球榜单',
      body: '投资人排队往黑卡里打钱，估值直接再翻一档。',
      delta: 64_000_000_000,
      hot: '新AI模型登顶，投资人疯狂追投抬高首富身价'
    },
    {
      id: 'inst_doge', type: 'instant',
      icon: '🐶', iconBg: '#B45309', app: '行情异动提醒',
      title: '狗狗币莫名其妙单日暴涨 40%',
      body: '你今天明明什么都没发，钱包还是自己鼓了起来。',
      delta: 29_000_000_000,
      hot: '首富啥也没发，概念币却自己拉升40%'
    },
    {
      id: 'inst_paypkg', type: 'instant',
      icon: '🏆', iconBg: '#047857', app: '法务部喜报',
      title: '天价薪酬期权方案获批到账！',
      body: '这笔钱想拒收都拒收不了，直接打进你的可用余额。',
      delta: 110_000_000_000,
      hot: '千亿级期权方案落定，首富：真的花不完了'
    },

    // --- Uncontrollable direct-loss notifications ---
    {
      id: 'inst_crash', type: 'instant',
      icon: '📉', iconBg: '#B91C1C', app: '突发财经 · 行情',
      title: '美股科技板块集体跳水！',
      body: '受宏观数据拖累，你喝口水的功夫账面直接蒸发。',
      delta: -32_000_000_000,
      hot: '科技股突发闪崩，首富一分钟缩水320亿'
    },
    {
      id: 'inst_splash', type: 'instant',
      icon: '💥', iconBg: '#991B1B', app: 'SpaceX 遥测中心',
      title: '助推器一头扎进大海！',
      body: '水花压得挺漂亮，但这枚火箭的研发费直接报废。',
      delta: -16_000_000_000,
      hot: '火箭回收变身百亿跳水，网友：水花打9.9分'
    },
    {
      id: 'inst_fine', type: 'instant',
      icon: '⚖️', iconBg: '#374151', app: '监管扣款通知',
      title: '收到一笔不可申诉的天价罚单',
      body: '监管部门已自动从你的黑卡完成划扣，请查收。',
      delta: -22_000_000_000,
      hot: '首富吃下220亿罚单，黑卡余额难得少了一块'
    },
    {
      id: 'inst_recall', type: 'instant',
      icon: '🚗', iconBg: '#C2410C', app: '汽车产业快讯',
      title: '全系车型触发大规模 OTA 召回',
      body: '市场情绪瞬间慌乱，股价应声下挫直接缩水。',
      delta: -28_000_000_000,
      hot: '大规模召回消息发酵，首富身价直接缩水280亿'
    },
    {
      id: 'inst_storm', type: 'instant',
      icon: '🛰️', iconBg: '#6D28D9', app: '太空天气预警',
      title: '太阳磁暴吹掉 80 颗星链卫星',
      body: '不可抗力！夜空多了一场流星雨，账面直接亏掉。',
      delta: -11_000_000_000,
      hot: '太阳磁暴上演百亿流星雨，首富：算大自然的'
    },

    // --- Interactive two-choice notifications ---
    {
      id: 'doge_meme', type: 'choice',
      icon: '𝕏', iconBg: '#0F1115', app: '热梗快讯 · X',
      title: '🚀 深夜连发3条抽象表情包！',
      body: '星舰与概念币瞬间暴涨，再不花钱身价又要回血！',
      autoDelta: 8_000_000_000,
      autoNote: '概念暴涨，意外回血',
      actions: [
        { label: '狂买火箭压惊 (-$200亿)', delta: -20_000_000_000, primary: true, log: '趁涨势火速下单火箭压惊' },
        { label: '再发一张 (+$150亿)', delta: 15_000_000_000, primary: false, log: '又发了一张表情包，越发越富' }
      ],
      hot: '首富凌晨发表情包，全球散户集体失眠'
    },
    {
      id: 'starship_boom', type: 'choice',
      icon: 'S', iconBg: '#1E3A8A', app: 'SpaceX 发射场',
      title: '💥 星舰又在发射台放了大烟花！',
      body: '工程师淡定表示“数据很宝贵”，怎么公关？',
      autoDelta: -10_000_000_000,
      autoNote: '发射台维修支出',
      actions: [
        { label: '直接再造20艘 (-$300亿)', delta: -30_000_000_000, primary: true, log: '炸一艘造二十艘，豪横！' },
        { label: '称“快速拆解” (+$90亿)', delta: 9_000_000_000, primary: false, log: '投资人觉得很有魄力，股价反涨' }
      ],
      hot: '星舰试飞化身烟花，首富当场加订二十艘'
    },
    {
      id: 'glass_smash', type: 'choice',
      icon: '🔨', iconBg: '#7C2D12', app: '发布会直播',
      title: '砸碎了“防弹”皮卡车窗！',
      body: '现场一万名观众沉默三秒后爆发掌声，如何处理？',
      autoDelta: 6_000_000_000,
      autoNote: '梗图出圈带动订单回血',
      actions: [
        { label: '全款换钛合金 (-$180亿)', delta: -18_000_000_000, primary: true, log: '豪掷重金给全系升级钛合金玻璃' },
        { label: '顺势卖碎窗贴纸 (+$120亿)', delta: 12_000_000_000, primary: false, log: '碎窗周边爆卖，身价不降反升' }
      ],
      hot: '防弹车窗被铁球砸裂，全网抢购同款裂纹贴纸'
    },
    {
      id: 'poll_buy', type: 'choice',
      icon: '𝕏', iconBg: '#0F1115', app: '全网投票提醒',
      title: '📊 网友投票 87% 催你买下某大厂',
      body: '你刚才随手发了句“超50%我就买”，现在骑虎难下！',
      autoDelta: -12_000_000_000,
      autoNote: '先交了一笔意向金',
      actions: [
        { label: '愿赌服输买！ (-$440亿)', delta: -44_000_000_000, primary: true, log: '抱起洗手池完成440亿收购' },
        { label: '装作信号不好 (+$80亿)', delta: 8_000_000_000, primary: false, log: '股东长舒一口气，股价大涨' }
      ],
      hot: '首富投票翻车：87%网友赞成他立刻花光440亿'
    },
    {
      id: 'cage_fight', type: 'choice',
      icon: '🥊', iconBg: '#991B1B', app: '体育娱乐快讯',
      title: '跟另一位科技大佬约架上热搜！',
      body: '全网押注罗马斗兽场直播，广告商排队塞钱！',
      autoDelta: 10_000_000_000,
      autoNote: '热度飙升收到版权预付',
      actions: [
        { label: '自费修个斗兽场 (-$260亿)', delta: -26_000_000_000, primary: true, log: '花钱新建一座黄金八角笼' },
        { label: '发推称我妈不让去 (+$50亿)', delta: 5_000_000_000, primary: false, log: '热度拉满还没挨打，稳赚' }
      ],
      hot: '世纪约架最新进展：首富称要自建黄金八角笼'
    },
    {
      id: 'sec_call', type: 'choice',
      icon: '🏛', iconBg: '#374151', app: '监管来电 · SEC',
      title: '收到一封加厚版“友好问询函”',
      body: '原因：你刚刚花钱的速度疑似触发了全球央行警报。',
      autoDelta: -15_000_000_000,
      autoNote: '缴纳天价和解与律师费',
      actions: [
        { label: '请千名律师团 (-$350亿)', delta: -35_000_000_000, primary: true, log: '直接把整条街的律所全包圆' },
        { label: '交罚款完事 (-$100亿)', delta: -10_000_000_000, primary: false, log: '痛快交完罚款继续扫货' }
      ],
      hot: '首富花钱太快惊动监管，现场包圆千名律师'
    },
    {
      id: 'mars_wifi', type: 'choice',
      icon: '🛰', iconBg: '#0369A1', app: '星链控制中心',
      title: '顺手多发射了 10,000 颗卫星',
      body: '地球夜空亮如白昼，但全球用户抢着续费订阅！',
      autoDelta: 9_000_000_000,
      autoNote: '星链续费暴涨回血',
      actions: [
        { label: '宣布全球永久免费 (-$320亿)', delta: -32_000_000_000, primary: true, log: '一挥手宣布全人类Wi-Fi免单' },
        { label: '顺便推VIP加速包 (+$140亿)', delta: 14_000_000_000, primary: false, log: '不小心又赚回140亿' }
      ],
      hot: '星链突发宣布免费，全球网友高呼老板大气'
    }
  ];

  window.getFinishTitle = function (elapsedMs, bouncebacks) {
    const sec = elapsedMs / 1000;
    if (sec <= 15) return { emoji: '⚡', title: '光速破产之神', desc: '印钞机冒烟都追不上你的手速' };
    if (sec <= 28) return { emoji: '🏆', title: '火星头号大冤大头', desc: '全宇宙最懂怎么花钱的狠人' };
    if (sec <= 45) return { emoji: '👑', title: '人间败家粉碎机', desc: '黑卡都快被你刷出火星子了' };
    if (sec <= 75) return { emoji: '🚀', title: '优雅千亿散财童子', desc: '边吃瓜边把首富家底清空' };
    if (bouncebacks >= 3) return { emoji: '😂', title: '越花越富受害者', desc: '本来早结束了，全怪表情包太能赚' };
    return { emoji: '🧘', title: '佛系首富体验官', desc: '千亿身价慢慢品，主打一个松弛' };
  };

  window.getRaceTitle = function (spentUsd, clearedEarly) {
    if (clearedEarly) return { emoji: '⚡', title: '一分钟清空之神', desc: '无倍率硬靠手速把首富刷破产' };
    if (spentUsd >= 500_000_000_000) return { emoji: '🔥', title: '60秒千亿焚钞机', desc: '屏幕都快被你点出火星子了' };
    if (spentUsd >= 180_000_000_000) return { emoji: '👑', title: '狂暴剁手战神', desc: '没有倍率照样疯狂扫货' };
    if (spentUsd >= 40_000_000_000) return { emoji: '🚀', title: '百亿冲刺达人', desc: '花钱如流水，可惜时间不够用' };
    return { emoji: '🛍️', title: '快乐败家新手', desc: '长按连发 + 早点升级黑卡能花更多' };
  };

  window.getAnchorParts = function (usd) {
    if (!usd || usd <= 0) {
      return { label: '相当于普通人打工', value: '0 年', sub: '黑卡还没刷呢，快去商城造！' };
    }
    // Compare against ~$30,000/yr ordinary salary
    const years = Math.max(1, Math.round(usd / 30_000));
    let value;
    if (years >= 1e8) value = (years / 1e8).toFixed(1).replace(/\.0$/, '') + ' 亿年';
    else if (years >= 1e4) value = Math.round(years / 1e4).toLocaleString('en-US') + ' 万年';
    else value = years.toLocaleString('en-US') + ' 年';

    let sub = '不吃不喝也要干上好一阵子';
    if (years >= 65_000_000) sub = '比恐龙灭绝那会儿还早开始上班';
    else if (years >= 1_000_000) sub = '从原始人钻木取火干到现在都不够';
    else if (years >= 100_000) sub = '从智人走出非洲打到今天';
    else if (years >= 5_000) sub = '从公元前上下五千年一直干到现在';
    else if (years >= 100) sub = '不吃不喝连干好几辈子';
    else if (years >= 10) sub = '普通人半辈子的工资';
    return { label: '相当于普通人打工', value, sub };
  };

  window.getAnchorComparison = function (usd) {
    const p = window.getAnchorParts(usd);
    return `${p.label} ${p.value}`;
  };
})();
