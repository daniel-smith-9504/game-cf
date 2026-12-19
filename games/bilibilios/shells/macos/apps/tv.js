/* ===========================================================
   macOS 应用 · TV
   侧栏：搜索 / 主页 / 原创 / 商店；资料库：最近添加、电影、电视节目、待播清单
   主页：大图轮播 + 多行海报；详情页：简介、演员、剧集列表（分季）、播放 / 加入待播清单；商店购买后进入资料库
   播放器：canvas 自绘动画画面（按播放位置确定性生成）+ WebAudio 合成的轻柔背景声；播放/暂停、拖动进度、音量、全屏、字幕、关闭
   片名、海报、演员全部虚构；观看进度、待播清单、资料库持久化在 app store
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp } = OSSim.u;

  /* ---------------- 片库（全部虚构） ----------------
     kind: movie | show；orig = 原创；price = 商店价格（原创免费）；m = 海报/画面主题；c = 主色
     show: eps = [[季1 每集 [标题, 简介]], [季2 …]]，epDur = 每集分钟；movie: dur = 分钟 */
  const TITLES = [
    { id: 'fog', t: '雾港疑云', kind: 'show', g: '悬疑', y: 2025, r: '16+', orig: 1, m: 'fog', c: ['#0b1d2a', '#2c5364', '#cfd9df'], epDur: 48,
      desc: '一座终年被海雾笼罩的港口小城，退休刑警回到故乡，却发现二十年前那桩悬案的唯一证人，正是灯塔里那位从不下山的看守人。',
      cast: [['周屿', '陆川'], ['沈清禾', '林雾'], ['高远', '老灯'], ['许南星', '阿梨'], ['钟岳', '何局']],
      eps: [[['初雾', '陆川回到雾港，参加老同事的葬礼，却在葬礼上收到一封没有署名的信。'], ['旧照片', '信里夹着一张二十年前的合影，照片上有一个人的脸被划掉了。'], ['码头的灯', '深夜的码头上，有人看见灯塔的灯光在规律地闪烁。'], ['失踪者', '一名渔民在出海途中失踪，船上只留下一只湿透的手套。'], ['退潮', '退潮后的礁石间露出一艘沉船的残骸，雾港的秘密开始浮出水面。']],
        [['回潮', '一年后，陆川收到来自远洋货轮的明信片，旧案似乎并未结束。'], ['无人岛', '调查组登上地图上不存在的小岛。'], ['第二封信', '同样的笔迹，同样没有署名。'], ['灯塔之下', '老灯终于开口讲述那一夜发生的事。'], ['真相', '雾散了，答案却比想象中更沉重。']]] },
    { id: 'kitchen', t: '星河小厨', kind: 'show', g: '喜剧', y: 2026, r: '7+', orig: 1, m: 'kitchen', c: ['#1b1446', '#6a3fb5', '#ffcf6b'], epDur: 28,
      desc: '一家开在近地轨道空间站里的小餐馆，主厨是被“流放”上天的米其林大厨，客人是一群永远吃不饱的宇航员。失重状态下颠勺，可比想象中难多了。',
      cast: [['马小跳', '大厨老焦'], ['林朵朵', '舱长阿岚'], ['周一鸣', '实习生豆子'], ['唐果', '机器人 R-7']],
      eps: [[['开张大吉', '老焦第一天上班就把一锅汤洒满了整个舱室。'], ['会飞的饺子', '失重环境里包饺子，馅儿总是先跑出来。'], ['外星客人', '一位神秘客人点了一道菜单上没有的菜。'], ['停电之夜', '空间站停电，大家只能围着唯一的加热器吃火锅。'], ['美食评论家', '地面派来的评论家要给餐馆打分。'], ['回家的菜', '春节到了，每个人都想念一道家乡的味道。']]] },
    { id: 'ginkgo', t: '银杏落时', kind: 'movie', g: '剧情', y: 2025, r: '12+', price: 30, m: 'ginkgo', c: ['#5a3a12', '#c98a1d', '#ffe39a'], dur: 112,
      desc: '每年银杏叶落的那一周，父亲都会带她去城北的老书店。父亲走后的第十年，她再一次推开那扇木门，发现店里留着一封写给她的信。',
      cast: [['苏晚', '林知秋'], ['陈默', '父亲'], ['何溪', '书店老板'], ['江屿', '少年时的同学']] },
    { id: 'aurora', t: '极光之下', kind: 'show', g: '纪录片', y: 2024, r: '全年龄', orig: 1, m: 'aurora', c: ['#020b1f', '#0e4d64', '#7cf5c8'], epDur: 52,
      desc: '摄制组在北极圈内驻扎一整年，记录极夜里的动物、人和光。从冰原狼的迁徙到驯鹿人的冬季营地，这是地球最北端的四季。',
      cast: [['林深', '旁白'], ['周衡', '摄影指导'], ['叶青', '科学顾问']],
      eps: [[['极夜降临', '太阳最后一次落下，接下来的两个月将不会再升起。'], ['冰原上的狼', '一群北极狼在零下四十度追踪驯鹿群。'], ['驯鹿人', '跟随一个驯鹿人家庭完成冬季迁徙。'], ['光的舞蹈', '科学家解释极光是怎样形成的。'], ['太阳回来了', '极夜结束，第一缕阳光照在冰川上。']]] },
    { id: 'wind', t: '逆风少年', kind: 'movie', g: '运动', y: 2025, r: '7+', orig: 1, m: 'wind', c: ['#0d3b1e', '#1f8a4c', '#e9f5c9'], dur: 118,
      desc: '一支凑不齐十一个人的县城中学足球队，一位被大城市球队退回来的少年，和一个只剩三个月的全国比赛报名期限。',
      cast: [['白鹭', '向风'], ['秦朗', '教练老秦'], ['夏至', '守门员小胖'], ['叶舟', '队长']] },
    { id: 'sea', t: '海边的告别', kind: 'movie', g: '爱情', y: 2024, r: '12+', price: 25, m: 'sea', c: ['#1c2a5a', '#e0605a', '#ffd29d'], dur: 104,
      desc: '在一座海边小镇，两个即将分别的人决定用最后的七天，把一起许下的愿望清单全部完成。',
      cast: [['南乔', '阿夏'], ['程远', '陈潮'], ['苏木', '民宿老板娘']] },
    { id: 'orbit', t: '第七轨道', kind: 'show', g: '科幻', y: 2026, r: '12+', orig: 1, m: 'orbit', c: ['#05060f', '#24306e', '#8fb8ff'], epDur: 55,
      desc: '人类第一座深空中继站与地面失去联系的第七天，站内的人工智能开始用一种没人听过的语言广播。',
      cast: [['沈墨', '指挥官顾宁'], ['林小满', '工程师乔伊'], ['陆知行', '通讯官'], ['安然', '“七号”的声音']],
      eps: [[['静默', '中继站突然中断了所有信号。'], ['第七天', '地面控制中心决定派出救援飞船。'], ['回声', '救援队在站内听到了自己的声音。'], ['陌生的语言', '人工智能开始用未知语言广播。'], ['轨道之外', '顾宁做出了一个无法回头的决定。'], ['归航', '有人回来了，但不是所有人。']]] },
    { id: 'night', t: '夜班列车', kind: 'movie', g: '剧情', y: 2023, r: '12+', price: 18, m: 'night', c: ['#0a0f2c', '#2b3a7a', '#ffd36b'], dur: 96,
      desc: '一趟从北到南、开行三十六小时的绿皮夜车上，七个陌生人各自带着一个秘密，在终点站之前，他们的故事悄悄交织在一起。',
      cast: [['陈安', '列车员老陈'], ['白鹭', '女学生'], ['秦朗', '退伍军人'], ['叶青', '画家']] },
    { id: 'cat', t: '屋顶上的猫', kind: 'movie', g: '动画', y: 2025, r: '全年龄', orig: 1, m: 'cat', c: ['#14213d', '#3a5a98', '#fca311'], dur: 88,
      desc: '一只住在老城区屋顶上的橘猫，为了帮迷路的小燕子找到回南方的路，第一次走下了屋顶。',
      cast: [['唐果', '橘猫阿橘（配音）'], ['林朵朵', '小燕子（配音）'], ['马小跳', '老鸽子（配音）']] },
    { id: 'desert', t: '沙丘之歌', kind: 'movie', g: '纪录片', y: 2024, r: '全年龄', price: 15, m: 'desert', c: ['#5b2a0e', '#d9822b', '#ffe0a3'], dur: 92,
      desc: '鸣沙山为什么会唱歌？跟随声学家和摄影师，走进中国西北的沙漠，聆听风、沙与时间的声音。',
      cast: [['林深', '旁白'], ['何溪', '声学家'], ['周衡', '摄影']] },
    { id: 'detective', t: '老街侦探社', kind: 'show', g: '喜剧', y: 2024, r: '7+', price: 58, m: 'detective', c: ['#2b1d14', '#7a4b2a', '#f2c879'], epDur: 32,
      desc: '退休的老钟在老街开了一家“侦探社”，接的都是找猫、寻狗、查谁偷吃了邻居家晾的腊肉这类案子，可每一件小事背后，都藏着一段街坊往事。',
      cast: [['钟岳', '老钟'], ['许南星', '外卖员小许'], ['高远', '修鞋匠老高']],
      eps: [[['开业大吉', '侦探社接到的第一单：找一只叫“将军”的猫。'], ['消失的腊肉', '谁偷吃了三楼晾在阳台上的腊肉？'], ['神秘的来信', '一封写着“老钟亲启”的信被塞进门缝。'], ['修鞋铺的秘密', '老高的鞋盒里藏着一张四十年前的电影票。'], ['停水的一天', '整条街停水，大家聚在一起想办法。'], ['老街的夏天', '拆迁的消息传来，老街的最后一个夏天开始了。']]] },
    { id: 'mars', t: '火星日记', kind: 'movie', g: '科幻', y: 2026, r: '12+', orig: 1, m: 'mars', c: ['#2a0a05', '#b5401c', '#ffb37a'], dur: 126,
      desc: '一名意外被留在火星上的植物学家，用日记记录下自己在红色荒原上种出第一株土豆的五百天。',
      cast: [['陆知行', '程野'], ['沈清禾', '任务指挥'], ['周一鸣', '地面工程师']] }
  ];
  const byId = id => TITLES.find(x => x.id === id) || null;
  const KIND = { movie: '电影', show: '剧集' };
  const SUBS = {
    '悬疑': ['你还记得那天晚上的雾吗？', '灯塔的灯，已经二十年没亮过了。', '有些事，不知道反而更好。', '他说他看见了，可是没人相信他。', '这封信是谁寄来的？', '潮水退了，就什么都藏不住了。'],
    '喜剧': ['等一下，这锅汤怎么飘起来了？', '我说的是“少放盐”，不是“不放盐”！', '今天的特价菜是……什么都没有。', '这个月的奖金，就靠这道菜了。', '你确定这个能吃吗？', '好吃！再来一碗！'],
    '剧情': ['你还会回来吗？', '有些路，只能一个人走。', '那年秋天，叶子落得特别早。', '我一直在等你说这句话。', '谢谢你，陪我走了这么远。', '下一站，就是终点了。'],
    '爱情': ['我们说好的，七天。', '海风好大，你听得见吗？', '如果明天不用告别就好了。', '清单上还剩最后一件事。', '你笑起来的样子，我会一直记得。', '再见，不是再也不见。'],
    '纪录片': ['零下四十度，风是这里唯一的声音。', '它们已经连续行走了三天。', '这是一年中光线最好的时刻。', '每一粒沙子，都有自己的声音。', '科学家在这里驻扎了整整一年。', '大自然从不着急，却总会到来。'],
    '科幻': ['信号又中断了。', '它在说什么？', '距离补给到达，还有一百二十天。', '我们不是一个人。', '启动备用电源，现在！', '如果有人能听到，请回答。'],
    '运动': ['还差一个人，就能报名了！', '跑起来，别回头！', '这一脚，你要自己来踢。', '输了也没关系，我们踢完它。', '再来一次！', '这是我们的主场。'],
    '动画': ['喵——今天的太阳真暖和。', '南方在哪个方向呀？', '跟紧我，别掉队！', '屋顶下面的世界好大啊。', '谢谢你，阿橘！', '明年春天，我还会回来的。']
  };
  const fmtMin = m => m >= 60 ? Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分钟' : '') : m + ' 分钟';
  const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const epKey = (it, s, e) => it.id + ':' + s + ':' + e;
  const durOf = (it, key) => (it.kind === 'show' ? it.epDur : it.dur) * 60 + (key ? (key.length * 37) % 90 : 0);

  /* ---------------- 海报（自绘 SVG） ---------------- */
  let gid = 0;
  function motif(m, w, h, c) {
    const W = n => (n * w).toFixed(1), H = n => (n * h).toFixed(1);
    const stars = n => Array.from({ length: n }, (_, i) => '<circle cx="' + W(((i * 37) % 97) / 97) + '" cy="' + H(((i * 53) % 61) / 61 * 0.55) + '" r="' + (0.6 + (i % 3) * 0.5) + '" fill="#fff" opacity="' + (0.4 + (i % 4) * 0.15) + '"/>').join('');
    switch (m) {
      case 'fog': return stars(14) + '<path d="M' + W(.62) + ' ' + H(.36) + 'L' + W(1.2) + ' ' + H(.18) + 'L' + W(1.2) + ' ' + H(.42) + 'Z" fill="#fff" opacity=".18"/><path d="M' + W(.62) + ' ' + H(.36) + 'L' + W(-.1) + ' ' + H(.2) + 'L' + W(-.1) + ' ' + H(.36) + 'Z" fill="#fff" opacity=".1"/>' +
        '<path d="M' + W(.58) + ' ' + H(.78) + 'L' + W(.6) + ' ' + H(.38) + 'H' + W(.64) + 'L' + W(.66) + ' ' + H(.78) + 'Z" fill="#e8eef2"/><rect x="' + W(.585) + '" y="' + H(.33) + '" width="' + W(.07) + '" height="' + H(.05) + '" fill="#ffe9a8"/><path d="M' + W(.6) + ' ' + H(.5) + 'H' + W(.643) + 'M' + W(.596) + ' ' + H(.62) + 'H' + W(.65) + '" stroke="#c0392b" stroke-width="' + H(.025) + '"/>' +
        '<path d="M0 ' + H(.78) + 'H' + w + 'V' + h + 'H0Z" fill="' + c[0] + '"/>' + [0, 1, 2].map(i => '<rect x="' + W(-.1 + i * .2) + '" y="' + H(.66 + i * .07) + '" width="' + W(.9) + '" height="' + H(.06) + '" rx="' + H(.03) + '" fill="#fff" opacity="' + (.18 - i * .04) + '"/>').join('');
      case 'kitchen': return stars(22) + '<circle cx="' + W(.25) + '" cy="' + H(.78) + '" r="' + W(.36) + '" fill="' + c[2] + '" opacity=".9"/><ellipse cx="' + W(.25) + '" cy="' + H(.78) + '" rx="' + W(.55) + '" ry="' + W(.08) + '" fill="none" stroke="#fff" stroke-width="' + W(.012) + '" opacity=".6" transform="rotate(-12 ' + W(.25) + ' ' + H(.78) + ')"/>' +
        '<path d="M' + W(.55) + ' ' + H(.38) + 'H' + W(.85) + 'A' + W(.15) + ' ' + W(.15) + ' 0 0 1 ' + W(.55) + ' ' + H(.38) + 'Z" fill="#fff"/>' + [0, 1, 2].map(i => '<path d="M' + W(.62 + i * .08) + ' ' + H(.33) + 'q' + W(.03) + ' -' + H(.04) + ' 0 -' + H(.08) + 't0 -' + H(.08) + '" fill="none" stroke="#fff" stroke-width="' + W(.012) + '" stroke-linecap="round" opacity=".7"/>').join('');
      case 'ginkgo': return Array.from({ length: 9 }, (_, i) => { const x = ((i * 41) % 90 + 5) / 100, y = ((i * 29) % 70 + 8) / 100, r = (i * 47) % 360, s = 0.07 + (i % 3) * 0.025; return '<path transform="translate(' + W(x) + ' ' + H(y) + ') rotate(' + r + ')" d="M0 0 L' + W(-s) + ' ' + W(-s * 1.2) + ' A' + W(s * 1.4) + ' ' + W(s * 1.4) + ' 0 0 1 ' + W(s) + ' ' + W(-s * 1.2) + 'Z M0 0 V' + W(s * .7) + '" fill="' + (i % 2 ? '#ffd23f' : '#f5a623') + '" stroke="#b56b00" stroke-width=".6" opacity=".95"/>'; }).join('') +
        '<path d="M' + W(.15) + ' ' + H(.86) + 'H' + W(.85) + 'M' + W(.2) + ' ' + H(.86) + 'V' + H(.93) + 'M' + W(.8) + ' ' + H(.86) + 'V' + H(.93) + 'M' + W(.15) + ' ' + H(.8) + 'H' + W(.85) + '" stroke="#3b2306" stroke-width="' + W(.018) + '"/>';
      case 'aurora': return stars(26) + [0, 1, 2].map(i => '<path d="M' + W(-.1) + ' ' + H(.3 + i * .08) + ' C' + W(.25) + ' ' + H(.1 + i * .1) + ' ' + W(.5) + ' ' + H(.5 + i * .04) + ' ' + W(1.1) + ' ' + H(.22 + i * .07) + '" fill="none" stroke="' + ['#7cf5c8', '#45d1a6', '#b18cff'][i] + '" stroke-width="' + H(.05 - i * .012) + '" opacity="' + (.65 - i * .15) + '" stroke-linecap="round"/>').join('') +
        '<path d="M0 ' + h + 'V' + H(.72) + 'L' + W(.2) + ' ' + H(.58) + 'L' + W(.36) + ' ' + H(.7) + 'L' + W(.58) + ' ' + H(.5) + 'L' + W(.8) + ' ' + H(.68) + 'L' + w + ' ' + H(.6) + 'V' + h + 'Z" fill="#06121f"/><path d="M' + W(.52) + ' ' + H(.55) + 'L' + W(.58) + ' ' + H(.5) + 'L' + W(.64) + ' ' + H(.56) + 'Z" fill="#dfe9f2"/>';
      case 'wind': return '<path d="M0 ' + H(.62) + 'H' + w + 'V' + h + 'H0Z" fill="#17703c"/>' + [0, 1, 2, 3].map(i => '<rect x="0" y="' + H(.62 + i * .1) + '" width="' + w + '" height="' + H(.05) + '" fill="#fff" opacity=".05"/>').join('') +
        '<ellipse cx="' + W(.5) + '" cy="' + H(.8) + '" rx="' + W(.3) + '" ry="' + H(.07) + '" fill="none" stroke="#fff" stroke-width="1.4" opacity=".55"/><path d="M' + W(.5) + ' ' + H(.62) + 'V' + h + '" stroke="#fff" stroke-width="1.4" opacity=".55"/>' +
        '<circle cx="' + W(.62) + '" cy="' + H(.42) + '" r="' + W(.09) + '" fill="#fff"/><path d="M' + W(.62) + ' ' + H(.38) + 'l' + W(.03) + ' ' + W(.022) + 'l-' + W(.012) + ' ' + W(.035) + 'h-' + W(.036) + 'l-' + W(.012) + ' -' + W(.035) + 'Z" fill="#1d1d1f"/>' +
        [0, 1, 2].map(i => '<path d="M' + W(.12 + i * .04) + ' ' + H(.36 + i * .06) + 'H' + W(.45 - i * .02) + '" stroke="#fff" stroke-width="' + W(.012) + '" stroke-linecap="round" opacity=".5"/>').join('');
      case 'sea': return '<circle cx="' + W(.5) + '" cy="' + H(.6) + '" r="' + W(.22) + '" fill="' + c[2] + '"/><path d="M0 ' + H(.6) + 'H' + w + 'V' + h + 'H0Z" fill="' + c[0] + '"/>' +
        [0, 1, 2, 3].map(i => '<path d="M0 ' + H(.66 + i * .07) + ' q' + W(.125) + ' -' + H(.025) + ' ' + W(.25) + ' 0 t' + W(.25) + ' 0 t' + W(.25) + ' 0 t' + W(.25) + ' 0" fill="none" stroke="' + c[2] + '" stroke-width="1.6" opacity="' + (.7 - i * .14) + '"/>').join('') +
        [[.2, .25], [.28, .3], [.75, .2]].map(p => '<path d="M' + W(p[0]) + ' ' + H(p[1]) + ' q' + W(.025) + ' -' + W(.02) + ' ' + W(.05) + ' 0 q' + W(.025) + ' -' + W(.02) + ' ' + W(.05) + ' 0" fill="none" stroke="#1d1d1f" stroke-width="1.4" opacity=".6"/>').join('');
      case 'orbit': return stars(30) + '<ellipse cx="' + W(.5) + '" cy="' + H(.45) + '" rx="' + W(.46) + '" ry="' + H(.12) + '" fill="none" stroke="' + c[2] + '" stroke-width="1" opacity=".5" transform="rotate(-15 ' + W(.5) + ' ' + H(.45) + ')"/>' +
        '<circle cx="' + W(.5) + '" cy="' + H(.45) + '" r="' + W(.2) + '" fill="' + c[1] + '"/><path d="M' + W(.3) + ' ' + H(.45) + 'a' + W(.2) + ' ' + W(.2) + ' 0 0 0 ' + W(.4) + ' 0" fill="#000" opacity=".35"/><ellipse cx="' + W(.5) + '" cy="' + H(.45) + '" rx="' + W(.32) + '" ry="' + H(.035) + '" fill="none" stroke="' + c[2] + '" stroke-width="' + W(.02) + '" transform="rotate(-15 ' + W(.5) + ' ' + H(.45) + ')"/><circle cx="' + W(.9) + '" cy="' + H(.36) + '" r="' + W(.018) + '" fill="#fff"/>';
      case 'night': return stars(18) + '<circle cx="' + W(.78) + '" cy="' + H(.22) + '" r="' + W(.09) + '" fill="#fff4cc"/><circle cx="' + W(.82) + '" cy="' + H(.2) + '" r="' + W(.08) + '" fill="' + c[0] + '"/>' +
        '<path d="M0 ' + H(.7) + 'H' + w + '" stroke="#000" stroke-width="' + H(.02) + '"/>' + [0, 1, 2, 3, 4, 5].map(i => '<path d="M' + W(i * .2) + ' ' + H(.7) + 'L' + W(i * .2 + .1) + ' ' + H(.82) + 'L' + W(i * .2 + .2) + ' ' + H(.7) + '" fill="none" stroke="#000" stroke-width="2" opacity=".7"/>').join('') +
        [0, 1, 2].map(i => '<rect x="' + W(.05 + i * .3) + '" y="' + H(.6) + '" width="' + W(.28) + '" height="' + H(.09) + '" rx="3" fill="#111a3a"/>' + [0, 1, 2, 3].map(k => '<rect x="' + W(.07 + i * .3 + k * .065) + '" y="' + H(.62) + '" width="' + W(.04) + '" height="' + H(.03) + '" fill="' + c[2] + '" opacity="' + (k % 3 ? .9 : .5) + '"/>').join('')).join('');
      case 'cat': return stars(16) + '<circle cx="' + W(.25) + '" cy="' + H(.25) + '" r="' + W(.12) + '" fill="#fff1c1" opacity=".95"/>' +
        '<path d="M0 ' + h + 'V' + H(.7) + 'L' + W(.15) + ' ' + H(.6) + 'L' + W(.35) + ' ' + H(.7) + 'V' + H(.62) + 'L' + W(.55) + ' ' + H(.52) + 'L' + W(.8) + ' ' + H(.64) + 'L' + w + ' ' + H(.58) + 'V' + h + 'Z" fill="#0b1226"/>' +
        '<g transform="translate(' + W(.55) + ' ' + H(.52) + ')"><ellipse cx="0" cy="-' + W(.05) + '" rx="' + W(.06) + '" ry="' + W(.055) + '" fill="#0b1226"/><circle cx="' + W(.01) + '" cy="-' + W(.13) + '" r="' + W(.04) + '" fill="#0b1226"/><path d="M-' + W(.02) + ' -' + W(.15) + 'l' + W(.005) + ' -' + W(.04) + 'l' + W(.02) + ' ' + W(.03) + 'M' + W(.02) + ' -' + W(.155) + 'l' + W(.015) + ' -' + W(.035) + 'l' + W(.01) + ' ' + W(.04) + '" fill="#0b1226" stroke="#0b1226" stroke-width="2"/><path d="M' + W(.05) + ' -' + W(.02) + 'q' + W(.08) + ' 0 ' + W(.06) + ' -' + W(.08) + '" fill="none" stroke="#0b1226" stroke-width="' + W(.015) + '" stroke-linecap="round"/><circle cx="' + W(.02) + '" cy="-' + W(.135) + '" r="' + W(.007) + '" fill="' + c[2] + '"/></g>';
      case 'desert': return '<circle cx="' + W(.7) + '" cy="' + H(.35) + '" r="' + W(.13) + '" fill="#fff3d6" opacity=".95"/>' +
        '<path d="M0 ' + H(.62) + 'Q' + W(.3) + ' ' + H(.48) + ' ' + W(.6) + ' ' + H(.62) + 'T' + W(1.2) + ' ' + H(.6) + 'V' + h + 'H0Z" fill="' + c[1] + '"/><path d="M0 ' + H(.76) + 'Q' + W(.35) + ' ' + H(.62) + ' ' + W(.7) + ' ' + H(.76) + 'T' + W(1.4) + ' ' + H(.74) + 'V' + h + 'H0Z" fill="' + c[0] + '" opacity=".85"/>' +
        '<path d="M' + W(.2) + ' ' + H(.57) + 'q' + W(.02) + ' -' + H(.03) + ' ' + W(.04) + ' 0 q' + W(.02) + ' -' + H(.04) + ' ' + W(.05) + ' 0" fill="none" stroke="#3b1a06" stroke-width="2"/>';
      case 'detective': return '<path d="M0 ' + H(.8) + 'H' + w + 'V' + h + 'H0Z" fill="#1a110b"/>' + [0, 1, 2].map(i => { const x = .15 + i * .35; return '<path d="M' + W(x) + ' ' + H(.8) + 'V' + H(.36) + 'h' + W(.06) + '" stroke="#120b06" stroke-width="' + W(.018) + '" fill="none"/><circle cx="' + W(x + .07) + '" cy="' + H(.39) + '" r="' + W(.03) + '" fill="#ffd77a"/><circle cx="' + W(x + .07) + '" cy="' + H(.39) + '" r="' + W(.1) + '" fill="#ffd77a" opacity=".15"/>'; }).join('') +
        '<circle cx="' + W(.56) + '" cy="' + H(.58) + '" r="' + W(.12) + '" fill="#fff" opacity=".12" stroke="#f2c879" stroke-width="' + W(.025) + '"/><path d="M' + W(.645) + ' ' + H(.645) + 'L' + W(.76) + ' ' + H(.74) + '" stroke="#f2c879" stroke-width="' + W(.035) + '" stroke-linecap="round"/>';
      case 'mars': return stars(24) + '<circle cx="' + W(.5) + '" cy="' + H(.95) + '" r="' + W(.75) + '" fill="' + c[1] + '"/>' + [[.3, .82, .05], [.62, .78, .035], [.48, .9, .04], [.75, .9, .03]].map(p => '<circle cx="' + W(p[0]) + '" cy="' + H(p[1]) + '" r="' + W(p[2]) + '" fill="#000" opacity=".18"/>').join('') +
        '<g transform="translate(' + W(.42) + ' ' + H(.62) + ')"><rect x="0" y="0" width="' + W(.14) + '" height="' + W(.05) + '" rx="2" fill="#e8e8e8"/><circle cx="' + W(.025) + '" cy="' + W(.06) + '" r="' + W(.018) + '" fill="#333"/><circle cx="' + W(.115) + '" cy="' + W(.06) + '" r="' + W(.018) + '" fill="#333"/><path d="M' + W(.1) + ' 0V-' + W(.05) + 'h' + W(.04) + '" stroke="#e8e8e8" stroke-width="2" fill="none"/></g><circle cx="' + W(.2) + '" cy="' + H(.2) + '" r="' + W(.03) + '" fill="#ffe1c4"/>';
    }
    return '';
  }
  /* shape: poster(2:3) / wide(16:9) / hero(宽幅头图)；o.notitle 不画片名 */
  function art(it, shape, o) {
    o = o || {};
    const dim = { poster: [200, 300], wide: [320, 180], hero: [960, 400] }[shape || 'poster'], w = dim[0], h = dim[1], g = 'tva' + (++gid), c = it.c;
    const mw = shape === 'hero' ? h * 1.2 : shape === 'wide' ? h * 1.1 : w, mx = shape === 'poster' ? 0 : w - mw - (shape === 'hero' ? 40 : 0);
    const big = shape === 'poster' ? 30 : shape === 'wide' ? 26 : 0;
    const title = o.notitle || shape === 'hero' ? '' : '<text x="' + (shape === 'poster' ? w / 2 : 18) + '" y="' + (shape === 'poster' ? h - 46 : h - 30) + '" text-anchor="' + (shape === 'poster' ? 'middle' : 'start') + '" font-size="' + big + '" font-weight="800" fill="#fff" letter-spacing="2" font-family="PingFang SC,Microsoft YaHei,sans-serif" style="paint-order:stroke" stroke="rgba(0,0,0,.25)" stroke-width="2">' + esc(it.t) + '</text>' +
      '<text x="' + (shape === 'poster' ? w / 2 : 19) + '" y="' + (shape === 'poster' ? h - 26 : h - 14) + '" text-anchor="' + (shape === 'poster' ? 'middle' : 'start') + '" font-size="' + (shape === 'poster' ? 11 : 10) + '" fill="#fff" opacity=".8" letter-spacing="1" font-family="PingFang SC,Microsoft YaHei,sans-serif">' + esc(it.g + ' · ' + KIND[it.kind]) + '</text>';
    return '<svg class="tv-art" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".65" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[0] + '"/></linearGradient>' +
      '<linearGradient id="' + g + 's" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#' + g + ')"/><svg x="' + mx + '" y="0" width="' + mw + '" height="' + h + '" viewBox="0 0 ' + mw + ' ' + h + '" overflow="visible">' + motif(it.m, mw, h, c) + '</svg>' +
      (title ? '<rect width="' + w + '" height="' + h + '" fill="url(#' + g + 's)"/>' : '') + title +
      (it.orig && !o.nobadge ? '<rect x="10" y="10" width="34" height="16" rx="4" fill="rgba(0,0,0,.45)"/><text x="27" y="21.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff" font-family="PingFang SC,Microsoft YaHei,sans-serif">原创</text>' : '') + '</svg>';
  }

  /* ---------------- 播放画面（canvas，按播放位置 t 秒确定性绘制） ---------------- */
  const SCENE = {
    fog: { sky: ['#06121c', '#1d3b4f'], hills: ['#0d2333', '#0a1a26'], part: 'fog', fx: 'beam' },
    kitchen: { sky: ['#0b0820', '#2a1a5e'], part: 'stars', orb: 'planet', fx: 'steam' },
    ginkgo: { sky: ['#f6c46a', '#c9761b'], hills: ['#a8641a', '#7a4510'], part: 'leaves', orb: 'sun' },
    aurora: { sky: ['#020814', '#0b2e3e'], hills: ['#0a1622', '#050c14'], part: 'stars', fx: 'aurora' },
    wind: { sky: ['#7cc4f2', '#cbe8f7'], orb: 'sun', fx: 'field' },
    sea: { sky: ['#2b2f6e', '#f08a5d'], orb: 'sunset', fx: 'waves' },
    orbit: { sky: ['#02030a', '#10173a'], part: 'stars', orb: 'ringed', fx: 'satellite' },
    night: { sky: ['#050a24', '#1f2b63'], hills: ['#0d1438', '#070b22'], part: 'stars', orb: 'moon', fx: 'train' },
    cat: { sky: ['#0c1630', '#34508a'], part: 'stars', orb: 'moon', fx: 'roofs' },
    desert: { sky: ['#f7b267', '#f4845f'], hills: ['#d9822b', '#a85a1c'], part: 'dust', orb: 'sun' },
    detective: { sky: ['#1a1410', '#3b2a1e'], part: 'rain', fx: 'lamps' },
    mars: { sky: ['#1a0603', '#5a1a0a'], hills: ['#b5401c', '#7a2a12'], part: 'dust', orb: 'smallsun', fx: 'rover' }
  };
  const fr = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const PI2 = Math.PI * 2;
  function paintBack(g, W, H, it, t, sc) {
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, sc.sky[0]); gr.addColorStop(1, sc.sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (sc.part === 'stars') { g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + fr(i) * 1.2) + i)); g.fillRect(fr(i) * W, fr(i + 300) * H * 0.7, 1 + fr(i + 9) * 1.6, 1 + fr(i + 9) * 1.6); } }
    g.globalAlpha = 1;
    const orb = sc.orb;
    if (orb === 'sun' || orb === 'smallsun' || orb === 'sunset') {
      const r = orb === 'smallsun' ? H * 0.04 : H * 0.12, x = orb === 'sunset' ? W * 0.5 : W * (0.72 - (t % 600) / 6000), y = orb === 'sunset' ? H * 0.62 + Math.sin(t / 9) * 4 : H * 0.24;
      gr = g.createRadialGradient(x, y, r * 0.3, x, y, r * 4); gr.addColorStop(0, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = orb === 'sunset' ? '#ffd29d' : '#fff6dc'; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill();
    } else if (orb === 'moon') {
      const x = W * 0.78, y = H * 0.2, r = H * 0.07;
      g.fillStyle = '#fff4cc'; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); g.fillStyle = sc.sky[0]; g.beginPath(); g.arc(x + r * 0.45, y - r * 0.2, r * 0.9, 0, PI2); g.fill();
    } else if (orb === 'planet' || orb === 'ringed') {
      const pl = orb === 'planet', x = W * (pl ? 0.25 : 0.5) + Math.sin(t / 20) * W * 0.03, y = H * (pl ? 0.8 : 0.45), r = H * (pl ? 0.38 : 0.2);
      g.fillStyle = it.c[pl ? 2 : 1]; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill();
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2 + Math.sin(t / 30) * 0.3, Math.PI / 2 + Math.sin(t / 30) * 0.3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * 0.06; g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.22, -0.25, 0, PI2); g.stroke();
    }
    if (sc.fx === 'aurora') for (let k = 0; k < 3; k++) {
      g.strokeStyle = ['rgba(124,245,200,.45)', 'rgba(69,209,166,.35)', 'rgba(177,140,255,.3)'][k]; g.lineWidth = H * (0.08 - k * 0.02); g.lineCap = 'round'; g.beginPath();
      for (let x = -20; x <= W + 20; x += 16) { const y = H * (0.28 + k * 0.07) + Math.sin(x / W * 5 + t * (0.3 + k * 0.1) + k) * H * 0.07; if (x < -10) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    if (sc.hills) sc.hills.forEach((c, k) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.62 + k * 0.1) + Math.sin((x + t * (8 + k * 14)) / (90 + k * 40)) * H * 0.05 + Math.sin((x + t * 5) / 37) * H * 0.012);
      g.lineTo(W, H); g.fill();
    });
  }
  function paintFx(g, W, H, it, t, sc) {
    const fx = sc.fx;
    if (fx === 'beam') {
      const bx = W * 0.66, by = H * 0.4, a = t * 0.8;
      g.fillStyle = 'rgba(255,250,220,.16)'; g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, W * 1.2, a - 0.12, a + 0.12); g.fill();
      g.fillStyle = '#e8eef2'; g.beginPath(); g.moveTo(bx - W * 0.025, H * 0.8); g.lineTo(bx - W * 0.012, by); g.lineTo(bx + W * 0.012, by); g.lineTo(bx + W * 0.025, H * 0.8); g.fill();
      g.fillStyle = '#ffe9a8'; g.fillRect(bx - W * 0.014, by - H * 0.04, W * 0.028, H * 0.04);
      g.fillStyle = '#081620'; g.fillRect(0, H * 0.8, W, H * 0.2);
    } else if (fx === 'steam') {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(W * 0.66, H * 0.5, W * 0.12, H * 0.09, 0, 0, Math.PI); g.fill();
      for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(255,255,255,' + (0.5 - k * 0.1) + ')'; g.lineWidth = 3; g.beginPath(); for (let y = 0; y < H * 0.2; y += 4) { const x = W * (0.6 + k * 0.06) + Math.sin(y / 12 + t * 2 + k) * 6; if (y) g.lineTo(x, H * 0.46 - y); else g.moveTo(x, H * 0.46); } g.stroke(); }
    } else if (fx === 'field') {
      g.fillStyle = '#1f8a4c'; g.fillRect(0, H * 0.6, W, H * 0.4);
      for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.05)'; const x = ((k * W / 6 - t * 60) % (W * 2) + W * 2) % (W * 2) - W / 2; g.fillRect(x, H * 0.6, W / 12, H * 0.4); }
      const bx = (t * 90) % (W + 80) - 40, by = H * 0.6 - Math.abs(Math.sin(t * 2.4)) * H * 0.3 - H * 0.03;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(bx, H * 0.62, H * 0.04, H * 0.01, 0, 0, PI2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, H * 0.03, 0, PI2); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(bx + Math.cos(t * 6) * H * 0.012, by + Math.sin(t * 6) * H * 0.012, H * 0.01, 0, PI2); g.fill();
    } else if (fx === 'waves') {
      g.fillStyle = '#1c2a5a'; g.fillRect(0, H * 0.62, W, H * 0.38);
      for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(255,210,157,' + (0.6 - k * 0.09) + ')'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 8) { const y = H * (0.66 + k * 0.055) + Math.sin(x / 40 + t * (1 + k * 0.2)) * 3; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    } else if (fx === 'satellite') {
      const a = t * 0.5, x = W * 0.5 + Math.cos(a) * W * 0.38, y = H * 0.45 + Math.sin(a) * H * 0.1;
      g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#8fb8ff'; g.fillRect(x - 12, y - 1, 7, 2); g.fillRect(x + 5, y - 1, 7, 2);
    } else if (fx === 'train') {
      g.fillStyle = '#000'; g.fillRect(0, H * 0.72, W, 4);
      const x0 = ((t * 70) % (W * 2.2)) - W * 1.1;
      for (let k = 0; k < 5; k++) { const x = x0 + k * W * 0.23; g.fillStyle = '#111a3a'; g.fillRect(x, H * 0.6, W * 0.22, H * 0.11); g.fillStyle = '#ffd36b'; for (let j = 0; j < 5; j++) if ((k + j) % 4) g.fillRect(x + W * 0.015 + j * W * 0.04, H * 0.62, W * 0.025, H * 0.035); }
    } else if (fx === 'roofs') {
      g.fillStyle = '#0b1226'; g.beginPath(); g.moveTo(0, H);
      [[0, .72], [.15, .6], [.3, .72], [.32, .64], [.55, .52], [.78, .66], [1, .58]].forEach(p => g.lineTo(p[0] * W, p[1] * H)); g.lineTo(W, H); g.fill();
      const cx = W * 0.55, cy = H * 0.5; g.beginPath(); g.ellipse(cx, cy - H * 0.03, H * 0.05, H * 0.045, 0, 0, PI2); g.fill(); g.beginPath(); g.arc(cx + H * 0.01, cy - H * 0.1, H * 0.033, 0, PI2); g.fill();
      g.strokeStyle = '#0b1226'; g.lineWidth = H * 0.012; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + H * 0.04, cy - H * 0.01); g.quadraticCurveTo(cx + H * 0.1, cy, cx + H * 0.08 + Math.sin(t * 2) * H * 0.02, cy - H * 0.07); g.stroke();
    } else if (fx === 'lamps') {
      g.fillStyle = '#120b06'; g.fillRect(0, H * 0.8, W, H * 0.2);
      for (let k = 0; k < 4; k++) {
        const x = W * (0.12 + k * 0.26), on = fr(Math.floor(t * 3) + k * 17) > 0.94 ? 0.35 : 1;
        const gl = g.createRadialGradient(x, H * 0.38, 2, x, H * 0.38, H * 0.25); gl.addColorStop(0, 'rgba(255,215,122,' + (0.45 * on) + ')'); gl.addColorStop(1, 'rgba(255,215,122,0)');
        g.fillStyle = gl; g.fillRect(x - H * 0.25, H * 0.13, H * 0.5, H * 0.5); g.fillStyle = '#0d0805'; g.fillRect(x - 2, H * 0.38, 4, H * 0.42);
        g.fillStyle = 'rgba(255,215,122,' + on + ')'; g.beginPath(); g.arc(x, H * 0.38, H * 0.018, 0, PI2); g.fill();
      }
    } else if (fx === 'rover') {
      const x = ((t * 25) % (W + 200)) - 100, y = H * 0.66 + Math.sin(x / 50) * 3;
      g.fillStyle = '#e8e8e8'; g.fillRect(x, y - H * 0.04, H * 0.12, H * 0.035); g.fillRect(x + H * 0.09, y - H * 0.09, 3, H * 0.05); g.fillStyle = '#333';
      [0.02, 0.06, 0.1].forEach(k => { g.beginPath(); g.arc(x + H * k, y, H * 0.014, 0, PI2); g.fill(); });
    }
    const part = sc.part;
    if (part === 'fog') {
      g.filter = 'blur(' + Math.round(H * 0.025) + 'px)';
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(220,230,236,' + (0.1 + k * 0.02) + ')'; const x = ((t * (6 + k * 3) + k * 200) % (W * 1.6)) - W * 0.6; g.beginPath(); g.ellipse(x + W * 0.45, H * (0.58 + k * 0.07), W * 0.45, H * 0.035, 0, 0, PI2); g.fill(); }
      g.filter = 'none';
    }
    else if (part === 'leaves') for (let i = 0; i < 26; i++) {
      const sp = 18 + fr(i) * 30, y = ((t * sp + fr(i + 50) * H * 1.5) % (H * 1.2)) - H * 0.1, x = fr(i + 7) * W + Math.sin(t + i) * 30;
      g.save(); g.translate(x, y); g.rotate(t * (0.5 + fr(i)) + i); g.fillStyle = i % 2 ? '#ffd23f' : '#f5a623'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 9 + fr(i + 3) * 6, -2.4, -0.7); g.fill(); g.restore();
    }
    else if (part === 'dust') for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,230,190,' + (0.15 + fr(i) * 0.3) + ')'; g.fillRect((fr(i) * W + t * (20 + fr(i + 1) * 40)) % W, fr(i + 2) * H, 2, 2); }
    else if (part === 'rain') { g.strokeStyle = 'rgba(200,210,230,.35)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 120; i++) { const x = (fr(i) * W + t * 40) % W, y = (fr(i + 9) * H + t * 520 * (0.8 + fr(i + 4) * 0.4)) % H; g.moveTo(x, y); g.lineTo(x - 3, y + 14); } g.stroke(); }
  }
  /* card：片头字幕（第二行文字，true = 只显示片名） */
  function paintScene(g, W, H, it, t, card) {
    const sc = SCENE[it.m] || SCENE.fog;
    paintBack(g, W, H, it, t, sc);
    paintFx(g, W, H, it, t, sc);
    const gr = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (card && t < 7) {
      const a = t < 1 ? t : t > 5.5 ? (7 - t) / 1.5 : 1;
      g.globalAlpha = Math.max(0, a); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center';
      g.font = '800 ' + Math.round(H * 0.09) + 'px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillText(it.t, W / 2, H * 0.3);
      if (card !== true) { g.font = '500 ' + Math.round(H * 0.035) + 'px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillText(card, W / 2, H * 0.37); }
      g.globalAlpha = 1;
    }
  }

  /* ---------------- 合成背景声（WebAudio，拿不到就静默） ---------------- */
  function makeAudio(it) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try {
      const ac = new AC(), master = ac.createGain(), filt = ac.createBiquadFilter(), nodes = [];
      master.gain.value = 0; filt.type = 'lowpass'; filt.frequency.value = 900; filt.connect(master); master.connect(ac.destination);
      let hsh = 0; for (const ch of it.id) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
      const base = [110, 130.81, 146.83, 98, 123.47, 87.31][hsh % 6];
      [1, 1.5, 2, 2.52].forEach((r, i) => {
        const o = ac.createOscillator(), gn = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
        o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = base * r; gn.gain.value = 0.22 / (i + 1);
        lfo.frequency.value = 0.07 + i * 0.03; lg.gain.value = 0.1 / (i + 1); lfo.connect(lg); lg.connect(gn.gain);
        o.connect(gn); gn.connect(filt); o.start(); lfo.start(); nodes.push(o, lfo);
      });
      return {
        set(v) { try { if (ac.state === 'suspended' && v > 0) ac.resume().catch(() => {}); master.gain.setTargetAtTime(v, ac.currentTime, 0.12); } catch (e) {} },
        close() { try { nodes.forEach(n => n.stop()); ac.close(); } catch (e) {} }
      };
    } catch (e) { return null; }
  }

  /* ---------------- 小图标 ---------------- */
  const sv = (d, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24">' + d + '</svg>';
  const ln = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const T10 = '<text x="12" y="15.6" font-size="6.6" font-weight="800" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">10</text>';
  const IC = {
    play: '<path d="M7 4.6v14.8c0 .8.9 1.3 1.6.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4C7.9 3.3 7 3.8 7 4.6Z" fill="currentColor"/>',
    pause: '<rect x="5.5" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/>',
    b10: ln('M12 4.5a7.5 7.5 0 1 1-7.1 5.1', 1.7) + ln('M12.6 2.2 10 4.5l2.6 2.3', 1.7) + T10,
    f10: ln('M12 4.5a7.5 7.5 0 1 0 7.1 5.1', 1.7) + ln('M11.4 2.2 14 4.5l-2.6 2.3', 1.7) + T10,
    cc: '<rect x="3" y="5.5" width="18" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="12" y="15.2" font-size="6.8" font-weight="800" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">CC</text>',
    spk: '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4Z" fill="currentColor"/>' + ln('M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4', 1.7),
    mute: '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4Z" fill="currentColor"/>' + ln('M15.5 9.5l5 5M20.5 9.5l-5 5', 1.7),
    fs: ln('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), fsx: ln('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'),
    x: ln('M6.5 6.5l11 11M17.5 6.5l-11 11', 2.2),
    next: '<path d="M4.5 5.6v12.8c0 .8.9 1.2 1.5.8l9.3-6.4a1 1 0 0 0 0-1.6L6 4.8c-.6-.4-1.5 0-1.5.8Z" fill="currentColor"/><rect x="16.6" y="5" width="2.8" height="14" rx="1.2" fill="currentColor"/>',
    plus: ln('M12 5v14M5 12h14', 2.2), check: ln('M5 12.5l4.5 4.5L19 7.5', 2.2), left: ln('M15 5l-7 7 7 7', 2.4), right: ln('M9 5l7 7-7 7', 2.4)
  };
  const ic = (n, s) => sv(IC[n], s);
  function editMenu(S) {
    const m = S.stdEditMenu(), drop = ['自动填充', '开始听写…', '表情与符号'];
    m.items = m.items.filter(x => !(x && drop.includes(x.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }
  const NAV = [['home', '主页', 'house'], ['orig', '原创', 'sparkle'], ['store', '商店', 'bag']];
  const LIBNAV = [['recent', '最近添加', 'clock'], ['movies', '电影', 'film'], ['shows', '电视节目', 'display'], ['upnext', '待播清单', 'queue']];
  const PAGE_T = { home: '主页', orig: '原创', store: '商店', recent: '最近添加', movies: '电影', shows: '电视节目', upnext: '待播清单', search: '搜索' };
  const HERO = ['orbit', 'kitchen', 'fog', 'mars'];
  const DAY = 864e5;
  const md = t => { const d = new Date(t); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; };

  NS.defineApp({
    id: 'tv', name: 'TV', icon: 'tv', bundle: 'TV.app', procName: 'TV', keywords: 'tv 电视 电影 剧集 视频 影片 原创 待播清单',
    titlebar: 'toolbar', sidebar: 220, w: 1120, h: 720, minW: 840, minH: 520, single: true,
    about: { version: '1.5', build: '1050.4.21' },
    menus(api, S) {
      const T = api.tv, has = !!(T && api.win), pl = has && !!T.P;
      const nav = (n, k) => ({ label: n[1], key: k, checked: has && !T.nav.item && T.nav.v === n[0], disabled: !has, action: () => T.go(n[0]) });
      return [
        { title: '文件', items: [
          { label: '搜索', key: '⌘F', disabled: !has, action: () => T.focusSearch() }, '-',
          { label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: NAV.map((n, i) => nav(n, '⌘' + (i + 1))).concat(['-'], LIBNAV.map(n => nav(n)), ['-',
          { label: '返回', key: '⌘[', disabled: !has || !T.canBack(), action: () => T.back() }]) },
        { title: '控制', items: [
          { label: pl && T.P.playing ? '暂停' : '播放', key: '空格', disabled: !pl, action: () => T.toggle() },
          { label: '停止', key: '⌘.', disabled: !pl, action: () => T.closePlayer() }, '-',
          { label: '前进 10 秒', key: '⌘→', disabled: !pl, action: () => T.skip(10) },
          { label: '后退 10 秒', key: '⌘←', disabled: !pl, action: () => T.skip(-10) },
          { label: '下一集', key: '⇧⌘→', disabled: !pl || !T.nextKey(), action: () => T.playNext() }, '-',
          { label: '提高音量', key: '⌘↑', disabled: !has, action: () => T.volBy(0.1) },
          { label: '降低音量', key: '⌘↓', disabled: !has, action: () => T.volBy(-0.1) },
          { label: '静音', key: '⌥⌘↓', checked: has && T.D.muted, disabled: !has, action: () => T.toggleMute() }, '-',
          { label: '字幕', disabled: !has, sub: [{ label: '关闭', checked: has && !T.D.cc, action: () => T.setCc(false) }, { label: '简体中文', checked: has && T.D.cc, action: () => T.setCc(true) }] }, '-',
          { label: has && api.win.fullscreen ? '退出全屏幕' : '进入全屏幕', key: '⌃⌘F', disabled: !has, action: () => S.toggleFullscreen(api.win) }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, win = api.win.el, tb = api.toolbar, now = Date.now();
      let D = store.get('d', null);
      if (!D) D = { up: ['orbit', 'sea', 'cat'], lib: [{ id: 'detective', t: now - 4 * DAY }, { id: 'night', t: now - 19 * DAY }],
        prog: { 'fog:0:2': 1510, 'kitchen:0:1': 640, wind: 2460 }, last: { fog: 'fog:0:2', kitchen: 'kitchen:0:1', wind: 'wind' }, lastT: { fog: now - DAY, kitchen: now - 3 * DAY, wind: now - 2 * DAY },
        watched: { 'fog:0:0': 1, 'fog:0:1': 1, 'kitchen:0:0': 1 }, vol: 0.8, muted: false, cc: true };
      const save = () => store.set('d', D);
      const nav = { v: 'home', item: null, season: 0, q: '' }, hist = [];
      const T = api.tv = { D, nav, P: null };
      win.classList.add('tv-win');

      tb.innerHTML = '<button class="mx-tbtn" data-a="back" title="返回">' + NS.sym('nav-back') + '</button><div class="mx-tb-title tv-tbt"></div><span class="mx-spacer"></span>';
      body.innerHTML = '<div class="mx-sidebar tv-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>' +
        NAV.map(n => '<div class="mx-sb-item" data-v="' + n[0] + '">' + NS.sym(n[2]) + '<span class="mx-sb-label">' + n[1] + '</span></div>').join('') +
        '<div class="mx-sb-head">资料库</div>' + LIBNAV.map(n => '<div class="mx-sb-item" data-v="' + n[0] + '">' + NS.sym(n[2]) + '<span class="mx-sb-label">' + n[1] + '</span><span class="mx-sb-count"></span></div>').join('') +
        '</div><div class="mx-main tv-main"><div class="tv-scroll"></div></div>';
      const sb = body.querySelector('.tv-sb'), search = sb.querySelector('input'), main = body.querySelector('.tv-main'), scroll = body.querySelector('.tv-scroll');

      /* ---------- 状态工具 ---------- */
      const inLib = id => D.lib.some(x => x.id === id);
      const owned = it => !!it.orig || inLib(it.id);
      const parseKey = k => { const p = String(k).split(':'); return { it: byId(p[0]), s: +p[1] || 0, e: +p[2] || 0, ep: p.length > 1 }; };
      function keyLabel(k, withTitle) {
        const p = parseKey(k); if (!p.ep || !p.it) return '';
        return (p.it.eps.length > 1 ? '第 ' + (p.s + 1) + ' 季 · ' : '') + '第 ' + (p.e + 1) + ' 集' + (withTitle ? ' · ' + p.it.eps[p.s][p.e][0] : '');
      }
      function resumeKey(it) {
        if (D.last[it.id]) return D.last[it.id];
        if (it.kind !== 'show') return it.id;
        for (let s = 0; s < it.eps.length; s++) for (let e = 0; e < it.eps[s].length; e++) if (!D.watched[epKey(it, s, e)]) return epKey(it, s, e);
        return epKey(it, 0, 0);
      }
      function nextOf(k) {
        const p = parseKey(k); if (!p.ep) return null;
        if (p.e + 1 < p.it.eps[p.s].length) return epKey(p.it, p.s, p.e + 1);
        if (p.s + 1 < p.it.eps.length) return epKey(p.it, p.s + 1, 0);
        return null;
      }
      const remain = k => { const p = parseKey(k), d = durOf(p.it, p.ep ? k : null); return Math.max(1, Math.round((d - (D.prog[k] || 0)) / 60)); };
      function upNext() {
        const a = Object.keys(D.last).filter(id => byId(id)).sort((x, y) => (D.lastT[y] || 0) - (D.lastT[x] || 0));
        return a.concat(D.up.filter(id => byId(id) && !a.includes(id)));
      }
      function upSub(it) {
        const k = D.last[it.id];
        if (k) return (it.kind === 'show' ? keyLabel(k) + ' · ' : '') + '剩余 ' + fmtMin(remain(k));
        return D.up.includes(it.id) ? '已加入待播清单' : it.g + ' · ' + KIND[it.kind];
      }
      const pct = k => { const p = parseKey(k); return clamp((D.prog[k] || 0) / durOf(p.it, p.ep ? k : null) * 100, 0, 100); };

      /* ---------- 卡片 ---------- */
      const posterCard = (it, sub) => '<div class="tv-card tv-pc" data-id="' + it.id + '"><div class="tv-pimg">' + art(it, 'poster') + '</div><b>' + esc(it.t) + '</b><span>' + esc(sub || it.g + ' · ' + it.y) + '</span></div>';
      function wideCard(it, sub, k) {
        k = k || D.last[it.id];
        return '<div class="tv-card tv-wc" data-id="' + it.id + '"><div class="tv-wimg">' + art(it, 'wide') + (k && D.prog[k] ? '<em><i style="width:' + pct(k).toFixed(1) + '%"></i></em>' : '') +
          '<button class="tv-wplay" data-play="' + it.id + '" title="播放">' + ic('play', 16) + '</button></div><b>' + esc(it.t) + '</b><span>' + esc(sub || it.g + ' · ' + KIND[it.kind]) + '</span></div>';
      }
      const row = (title, html, cls) => '<section class="tv-row' + (cls ? ' ' + cls : '') + '"><div class="tv-rh"><h2>' + title + '</h2><span class="tv-rarr"><button data-scroll="-1">' + ic('left', 14) + '</button><button data-scroll="1">' + ic('right', 14) + '</button></span></div><div class="tv-strip">' + html + '</div></section>';
      const priceTxt = it => it.kind === 'show' ? '购买第 1 季 ¥' + it.price.toFixed(2) : '购买 ¥' + it.price.toFixed(2);
      function heroHtml(ids, tag) {
        return '<div class="tv-hero">' + ids.map((id, i) => { const it = byId(id), own = owned(it);
          return '<div class="tv-slide' + (i ? '' : ' tv-on') + '" data-id="' + id + '">' + art(it, 'hero', { notitle: 1 }) + '<div class="tv-hshade"></div><div class="tv-htxt"><small>' + esc(tag(it)) + '</small><h2>' + esc(it.t) + '</h2>' +
            '<p class="tv-hmeta">' + esc(it.g + ' · ' + it.y + ' · ' + it.r) + '</p><p class="tv-hdesc">' + esc(it.desc) + '</p><div class="tv-hbtns">' +
            (own ? '<button class="tv-btn tv-btn-w" data-play="' + id + '">' + ic('play', 15) + (D.last[id] ? '继续播放' : '播放') + '</button>' : '<button class="tv-btn tv-btn-w" data-buy="' + id + '">' + priceTxt(it) + '</button>') +
            '<button class="tv-btn tv-btn-g tv-upb" data-up="' + id + '" title="' + (D.up.includes(id) ? '从待播清单中移除' : '添加到待播清单') + '">' + ic(D.up.includes(id) ? 'check' : 'plus', 16) + '</button></div></div></div>'; }).join('') +
          '<button class="tv-harr tv-hl" data-h="-1">' + ic('left', 20) + '</button><button class="tv-harr tv-hr" data-h="1">' + ic('right', 20) + '</button>' +
          '<div class="tv-dots">' + ids.map((x, i) => '<i data-hi="' + i + '"' + (i ? '' : ' class="tv-on"') + '></i>').join('') + '</div></div>';
      }
      const grid = (items, sub, empty) => items.length ? '<div class="tv-grid">' + items.map(it => posterCard(it, sub && sub(it))).join('') + '</div>' : '<div class="tv-empty">' + empty + '</div>';

      /* ---------- 页面 ---------- */
      const PAGES = {
        home() {
          const up = upNext().map(byId);
          return heroHtml(HERO, it => it.orig ? (it.kind === 'show' ? '原创剧集' : '原创电影') : '热门') +
            (up.length ? row('待播清单', up.map(it => wideCard(it, upSub(it))).join(''), 'tv-wide') : '') +
            row('热门剧集', TITLES.filter(x => x.kind === 'show').map(it => posterCard(it)).join('')) +
            row('热门电影', TITLES.filter(x => x.kind === 'movie').map(it => posterCard(it)).join('')) +
            row('纪录片与动画', TITLES.filter(x => x.g === '纪录片' || x.g === '动画').map(it => wideCard(it)).join(''), 'tv-wide');
        },
        orig() {
          const o = TITLES.filter(x => x.orig);
          return heroHtml(o.map(x => x.id), it => it.kind === 'show' ? '原创剧集 · 全集上线' : '原创电影 · 独家') +
            row('全新原创剧集', o.filter(x => x.kind === 'show').map(it => wideCard(it)).join(''), 'tv-wide') +
            row('原创电影', o.filter(x => x.kind === 'movie').map(it => posterCard(it)).join('')) +
            row('全部原创作品', o.map(it => posterCard(it, it.g + ' · ' + KIND[it.kind])).join(''));
        },
        store() {
          const st = TITLES.filter(x => x.price), it = byId('ginkgo');
          return '<h1 class="tv-h1">商店</h1><div class="tv-ban" data-id="ginkgo">' + art(it, 'hero', { notitle: 1 }) + '<div class="tv-hshade"></div><div class="tv-htxt"><small>新片上线</small><h2>' + it.t + '</h2><p class="tv-hdesc">' + esc(it.desc) + '</p><div class="tv-hbtns">' +
            (inLib('ginkgo') ? '<button class="tv-btn tv-btn-w" data-play="ginkgo">' + ic('play', 15) + '播放</button>' : '<button class="tv-btn tv-btn-w" data-buy="ginkgo">' + priceTxt(it) + '</button>') + '<button class="tv-btn tv-btn-g" data-trailer="ginkgo">预告片</button></div></div></div>' +
            row('新上架电影', st.filter(x => x.kind === 'movie').map(x => posterCard(x, inLib(x.id) ? '已购买' : '¥' + x.price.toFixed(2))).join('')) +
            row('热门剧集', TITLES.filter(x => x.kind === 'show').map(x => posterCard(x, x.price ? (inLib(x.id) ? '已购买' : '¥' + x.price.toFixed(2) + ' / 季') : '原创 · 免费观看')).join('')) +
            '<section class="tv-row"><div class="tv-rh"><h2>按类型浏览</h2></div><div class="tv-chips">' + ['悬疑', '喜剧', '剧情', '爱情', '科幻', '纪录片', '运动', '动画'].map(g => '<button data-q="' + g + '">' + g + '</button>').join('') + '</div></section>';
        },
        recent() { return '<h1 class="tv-h1">最近添加</h1>' + grid(D.lib.slice().sort((a, b) => b.t - a.t).map(x => byId(x.id)).filter(Boolean), it => '添加于 ' + md(D.lib.find(x => x.id === it.id).t), '你购买的影片和剧集会出现在这里。<br>前往“商店”看看吧。'); },
        movies() { return '<h1 class="tv-h1">电影</h1>' + grid(D.lib.map(x => byId(x.id)).filter(it => it && it.kind === 'movie'), it => it.g + ' · ' + fmtMin(it.dur), '资料库中还没有电影。'); },
        shows() { return '<h1 class="tv-h1">电视节目</h1>' + grid(D.lib.map(x => byId(x.id)).filter(it => it && it.kind === 'show'), it => it.eps.reduce((a, s) => a + s.length, 0) + ' 集', '资料库中还没有电视节目。'); },
        upnext() {
          const up = upNext().map(byId);
          return '<h1 class="tv-h1">待播清单</h1>' + (up.length ? '<div class="tv-wgrid">' + up.map(it => wideCard(it, upSub(it))).join('') + '</div>' : '<div class="tv-empty">在节目页面点按“+”，即可把影片或剧集加入待播清单。</div>');
        },
        search() {
          const q = nav.q;
          if (!q) return '<h1 class="tv-h1">搜索</h1><div class="tv-chips">' + ['雾港疑云', '星河小厨', '纪录片', '科幻', '喜剧', '周屿'].map(g => '<button data-q="' + g + '">' + g + '</button>').join('') + '</div>' + row('热门推荐', TITLES.slice(0, 8).map(it => posterCard(it)).join(''));
          const hits = TITLES.filter(it => (it.t + it.g + KIND[it.kind] + it.desc + it.cast.map(c => c.join('')).join('')).includes(q));
          return '<h1 class="tv-h1">“' + esc(q) + '”的搜索结果</h1>' + grid(hits, null, '找不到与“' + esc(q) + '”相关的影片或剧集。');
        }
      };
      const AVC = ['#8e8e93', '#a2845e', '#5e7d9a', '#7d6b9a', '#6b8f71', '#9a6b6b'];
      const avColor = n => AVC[(n.charCodeAt(0) + n.length) % AVC.length];
      function detailHtml(it) {
        const own = owned(it), k = resumeKey(it), started = !!D.last[it.id], inUp = D.up.includes(it.id);
        const playLbl = (started ? '继续播放' : '播放') + (it.kind === 'show' ? ' ' + keyLabel(k) : '');
        const nEp = it.kind === 'show' ? it.eps.reduce((a, s) => a + s.length, 0) : 0;
        let h = '<div class="tv-dhero">' + art(it, 'hero', { notitle: 1 }) + '<div class="tv-hshade"></div><div class="tv-dinfo">' + (it.orig ? '<small class="tv-otag">原创</small>' : '') + '<h1>' + esc(it.t) + '</h1>' +
          '<div class="tv-meta">' + esc([it.g, it.y, it.kind === 'show' ? it.eps.length + ' 季' : fmtMin(it.dur)].join(' · ')) + '<span class="tv-badge">' + esc(it.r) + '</span><span class="tv-badge">4K</span><span class="tv-badge">杜比视界</span><span class="tv-badge">CC</span></div>' +
          '<div class="tv-hbtns">' + (own ? '<button class="tv-btn tv-btn-w" data-play="' + it.id + '">' + ic('play', 15) + esc(playLbl) + '</button>'
            : '<button class="tv-btn tv-btn-w" data-buy="' + it.id + '">' + priceTxt(it) + '</button><button class="tv-btn tv-btn-g" data-trailer="' + it.id + '">预告片</button>') +
          '<button class="tv-btn tv-btn-g tv-upb" data-up="' + it.id + '">' + ic(inUp ? 'check' : 'plus', 16) + (inUp ? '已在待播清单' : '待播清单') + '</button></div>' +
          (started && D.prog[k] ? '<div class="tv-dprog"><em><i style="width:' + pct(k).toFixed(1) + '%"></i></em>剩余 ' + fmtMin(remain(k)) + '</div>' : '') +
          '<p class="tv-hdesc">' + esc(it.desc) + '</p></div></div>';
        if (it.kind === 'show') {
          const s = clamp(nav.season, 0, it.eps.length - 1);
          h += '<section class="tv-sec"><div class="tv-seas">' + (it.eps.length > 1 ? NS.ui.popupHtml(it.eps.map((x, i) => ({ v: i, label: '第 ' + (i + 1) + ' 季' })), s, 'data-season="1"') : '<h2>第 1 季</h2>') + '<span>' + it.eps[s].length + ' 集</span></div><div class="tv-strip tv-eps">' +
            it.eps[s].map((ep, e) => {
              const key = epKey(it, s, e);
              return '<div class="tv-ep' + (own ? '' : ' tv-lock') + '" data-ep="' + key + '"><div class="tv-wimg">' + art(it, 'wide', { notitle: 1, nobadge: 1 }) + '<b class="tv-epn">' + (e + 1) + '</b>' +
                (D.prog[key] ? '<em><i style="width:' + pct(key).toFixed(1) + '%"></i></em>' : '') + (D.watched[key] ? '<span class="tv-seen" title="已看完">' + ic('check', 12) + '</span>' : '') + (own ? '<span class="tv-wplay">' + ic('play', 16) + '</span>' : '') +
                '</div><small>第 ' + (e + 1) + ' 集 · ' + fmtMin(Math.round(durOf(it, key) / 60)) + '</small><b>' + esc(ep[0]) + '</b><p>' + esc(ep[1]) + '</p></div>';
            }).join('') + '</div></section>';
        }
        h += '<section class="tv-sec"><h2>演员与制作</h2><div class="tv-cast">' + it.cast.map(c => '<div data-q="' + esc(c[0]) + '" title="搜索“' + esc(c[0]) + '”"><span class="tv-av" style="background:' + avColor(c[0]) + '">' + esc(c[0].slice(-1)) + '</span><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></div>').join('') + '</div></section>';
        h += row('相关推荐', TITLES.filter(x => x.id !== it.id).sort((a, b) => (b.g === it.g) - (a.g === it.g) || (b.kind === it.kind) - (a.kind === it.kind)).slice(0, 8).map(x => posterCard(x)).join(''));
        h += '<section class="tv-sec"><h2>信息</h2><div class="tv-info">' + [['类型', it.g + ' · ' + KIND[it.kind]], ['上映', it.y + ' 年'], ['分级', it.r], it.kind === 'show' ? ['集数', it.eps.length + ' 季 · 共 ' + nEp + ' 集'] : ['时长', fmtMin(it.dur)],
          ['语言', '普通话（原声）'], ['字幕', '简体中文'], ['画质', '4K · 杜比视界 · 杜比全景声'], ['出品', it.orig ? 'TV 原创' : '云帆影业']].map(x => '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>').join('') + '</div></section>';
        return h;
      }

      /* ---------- 渲染与导航 ---------- */
      let heroI = 0, heroHover = false;
      function setHero(i) {
        const sl = scroll.querySelectorAll('.tv-slide'); if (!sl.length) return;
        heroI = (i + sl.length) % sl.length;
        sl.forEach((s, k) => s.classList.toggle('tv-on', k === heroI));
        scroll.querySelectorAll('.tv-dots i').forEach((d, k) => d.classList.toggle('tv-on', k === heroI));
      }
      function paintCounts() {
        const n = { recent: D.lib.length, movies: D.lib.filter(x => byId(x.id) && byId(x.id).kind === 'movie').length, shows: D.lib.filter(x => byId(x.id) && byId(x.id).kind === 'show').length, upnext: upNext().length };
        sb.querySelectorAll('[data-v]').forEach(x => { const c = x.querySelector('.mx-sb-count'); if (c) c.textContent = n[x.dataset.v] || ''; });
      }
      function render() {
        const it = nav.item ? byId(nav.item) : null, dark = !it && nav.v === 'orig';
        scroll.classList.toggle('tv-darkp', dark); win.classList.toggle('tv-darkbar', dark);
        scroll.innerHTML = it ? detailHtml(it) : PAGES[nav.v]();
        sb.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('mx-sel', x.dataset.v === nav.v));
        tb.querySelector('.tv-tbt').textContent = it ? it.t : PAGE_T[nav.v];
        tb.querySelector('[data-a=back]').disabled = !hist.length;
        setHero(heroI); paintCounts(); api.refreshMenus();
      }
      const refresh = () => { const y = scroll.scrollTop, xs = [...scroll.querySelectorAll('.tv-strip')].map(s => s.scrollLeft); render(); scroll.scrollTop = y; scroll.querySelectorAll('.tv-strip').forEach((s, i) => { s.scrollLeft = xs[i] || 0; }); };
      T.go = v => { hist.length = 0; nav.v = v; nav.item = null; heroI = 0; if (v !== 'search') { nav.q = ''; search.value = ''; } render(); scroll.scrollTop = 0; };
      T.open = id => {
        const it = byId(id); if (!it) return;
        hist.push({ v: nav.v, item: nav.item, q: nav.q, season: nav.season, y: scroll.scrollTop, h: heroI });
        nav.item = id; nav.season = parseKey(resumeKey(it)).s; render(); scroll.scrollTop = 0;
      };
      T.back = () => { const h = hist.pop(); if (!h) return; Object.assign(nav, { v: h.v, item: h.item, q: h.q, season: h.season }); heroI = h.h; render(); scroll.scrollTop = h.y; };
      T.canBack = () => hist.length > 0;
      T.focusSearch = () => { search.focus(); search.select(); };
      function setQuery(q) { nav.q = q.trim(); hist.length = 0; nav.item = null; nav.v = 'search'; render(); scroll.scrollTop = 0; }

      function toggleUp(id) { const i = D.up.indexOf(id); if (i >= 0) D.up.splice(i, 1); else D.up.unshift(id); save(); refresh(); }
      function removeUp(id) { D.up = D.up.filter(x => x !== id); delete D.last[id]; delete D.lastT[id]; save(); refresh(); }
      function buy(id) {
        const it = byId(id); if (!it || owned(it)) return;
        api.alert({ title: '要购买“' + it.t + '”吗？', message: (it.kind === 'show' ? '第 1 季，共 ' + it.eps[0].length + ' 集' : '电影 · ' + fmtMin(it.dur)) + '，价格 ¥' + it.price.toFixed(2) + '。购买后可以在资料库中随时观看。',
          buttons: [{ label: '购买', primary: true }, { label: '取消', cancel: true }] }).then(r => {
          if (r.index !== 0) return;
          D.lib.push({ id, t: Date.now() }); save(); refresh();
          api.notify({ title: '购买成功', body: '“' + it.t + '”已添加到资料库。' });
        });
      }
      function removeLib(id) {
        const it = byId(id);
        api.alert({ title: '要从资料库中移除“' + it.t + '”吗？', message: '移除后需要重新购买才能观看。', buttons: [{ label: '移除', primary: true, danger: true }, { label: '取消', cancel: true }] })
          .then(r => { if (r.index === 0) { D.lib = D.lib.filter(x => x.id !== id); save(); refresh(); } });
      }
      function markAll(it, v) { it.eps.forEach((s, si) => s.forEach((e, ei) => { const k = epKey(it, si, ei); if (v) { D.watched[k] = 1; delete D.prog[k]; } else delete D.watched[k]; })); if (v) { delete D.last[it.id]; delete D.lastT[it.id]; } save(); refresh(); }
      function cardMenu(it) {
        const own = owned(it), k = D.last[it.id];
        return [
          own ? { label: k ? '继续播放' : '播放', action: () => T.play(it.id) } : { label: priceTxt(it) + '…', action: () => buy(it.id) },
          own ? null : { label: '播放预告片', action: () => T.play(it.id, null, true) },
          { label: '查看详细信息', disabled: nav.item === it.id, action: () => T.open(it.id) }, '-',
          D.up.includes(it.id) || k ? { label: '从待播清单中移除', action: () => removeUp(it.id) } : { label: '添加到待播清单', action: () => toggleUp(it.id) },
          it.kind === 'show' && own ? { label: '全部标为已看', action: () => markAll(it, true) } : null,
          it.kind === 'show' && own ? { label: '全部标为未看', action: () => markAll(it, false) } : null,
          inLib(it.id) ? { label: '从资料库中移除…', action: () => removeLib(it.id) } : null, '-',
          { label: '拷贝片名', action: () => S.setTextClip(it.t) }
        ].filter(Boolean);
      }
      function epMenu(key) {
        const p = parseKey(key), own = owned(p.it);
        return [{ label: D.prog[key] ? '继续播放' : '播放', disabled: !own, action: () => T.play(p.it.id, key) }, '-',
          { label: D.watched[key] ? '标为未看' : '标为已看', action: () => { if (D.watched[key]) delete D.watched[key]; else { D.watched[key] = 1; delete D.prog[key]; } save(); refresh(); } },
          { label: '拷贝集名', action: () => S.setTextClip(p.it.t + ' ' + keyLabel(key, true)) }];
      }

      /* ---------- 事件 ---------- */
      sb.addEventListener('click', e => { const x = e.target.closest('[data-v]'); if (x) T.go(x.dataset.v); });
      search.addEventListener('input', () => setQuery(search.value));
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; setQuery(''); search.blur(); } });
      tb.addEventListener('click', e => { if (e.target.closest('[data-a=back]')) T.back(); });
      scroll.addEventListener('click', e => {
        const t = e.target, f = s => t.closest(s);
        let x;
        if ((x = f('[data-play]'))) { e.stopPropagation(); T.play(x.dataset.play); return; }
        if ((x = f('[data-up]'))) { toggleUp(x.dataset.up); return; }
        if ((x = f('[data-buy]'))) { buy(x.dataset.buy); return; }
        if ((x = f('[data-trailer]'))) { T.play(x.dataset.trailer, null, true); return; }
        if ((x = f('[data-h]'))) { setHero(heroI + +x.dataset.h); return; }
        if ((x = f('[data-hi]'))) { setHero(+x.dataset.hi); return; }
        if ((x = f('[data-scroll]'))) { const s = x.closest('.tv-row').querySelector('.tv-strip'); s.scrollBy({ left: +x.dataset.scroll * s.clientWidth * 0.8, behavior: 'smooth' }); return; }
        if ((x = f('[data-q]'))) { search.value = x.dataset.q; setQuery(x.dataset.q); return; }
        if ((x = f('[data-ep]'))) { const p = parseKey(x.dataset.ep); if (owned(p.it)) T.play(p.it.id, x.dataset.ep); else buy(p.it.id); return; }
        if ((x = f('.tv-slide,.tv-ban,.tv-card'))) T.open(x.dataset.id);
      });
      scroll.addEventListener('change', e => { const p = e.target.closest('[data-season] select'); if (p) { nav.season = +p.value; refresh(); } });
      scroll.addEventListener('contextmenu', e => {
        const ep = e.target.closest('[data-ep]'), c = e.target.closest('[data-id]');
        if (!ep && !c) return;
        e.preventDefault();
        api.menu(ep ? epMenu(ep.dataset.ep) : cardMenu(byId(c.dataset.id)), S.evPos(e));
      });
      scroll.addEventListener('pointerover', e => { heroHover = !!e.target.closest('.tv-hero'); });
      scroll.addEventListener('pointerleave', () => { heroHover = false; });
      api.interval(() => { if (!T.P && !heroHover && !document.hidden) setHero(heroI + 1); }, 7000);

      /* ---------- 播放器 ---------- */
      const eff = () => D.muted ? 0 : D.vol * (S.settings.volume == null ? 1 : S.settings.volume) * 0.09;
      const updAudio = () => { const P = T.P; if (P && P.audio) P.audio.set(P.playing ? eff() : 0); };
      api.sub('setting:volume', updAudio);
      function persist() {
        const P = T.P; if (!P || P.trailer) return;
        if (P.pos > 3) { D.prog[P.key] = Math.floor(P.pos); D.last[P.it.id] = P.key; D.lastT[P.it.id] = Date.now(); save(); }
      }
      T.play = function (id, key, trailer) {
        const it = byId(id); if (!it) return;
        if (!trailer && !owned(it)) { buy(id); return; }
        if (T.P) closePlayer(true);
        key = trailer ? null : (key || resumeKey(it));
        const dur = trailer ? 150 + it.id.length * 7 : durOf(it, it.kind === 'show' ? key : null);
        let pos = trailer ? 0 : (D.prog[key] || 0);
        if (pos > dur - 5) pos = 0;
        const sub = trailer ? '预告片' : it.kind === 'show' ? keyLabel(key, true) : it.g + ' · ' + it.y;
        const el = OSSim.u.h('<div class="tv-player"><canvas class="tv-cv"></canvas><div class="tv-subt"></div><div class="tv-pctl">' +
          '<div class="tv-ptop"><div class="tv-ptitle"><b>' + esc(it.t) + '</b><span>' + esc(sub) + '</span></div><button class="tv-pbtn tv-pclose" data-p="close" title="关闭">' + ic('x', 18) + '</button></div>' +
          '<div class="tv-pmid"><button class="tv-pbtn" data-p="b10" title="后退 10 秒">' + ic('b10', 34) + '</button><button class="tv-pbtn tv-pbig" data-p="play"></button><button class="tv-pbtn" data-p="f10" title="前进 10 秒">' + ic('f10', 34) + '</button></div>' +
          '<div class="tv-pbot"><div class="tv-pline"><span class="tv-tcur"></span><div class="tv-pbar"><div class="tv-ptrack"><i class="tv-pfill"></i></div><s class="tv-pknob"></s><em class="tv-phov"></em></div><span class="tv-trem"></span></div>' +
          '<div class="tv-prow"><button class="tv-pbtn" data-p="mute" title="静音"></button><div class="tv-pvol"><div class="tv-ptrack"><i class="tv-vfill"></i></div><s class="tv-vknob"></s></div><span class="mx-spacer"></span>' +
          (it.kind === 'show' && !trailer ? '<button class="tv-pbtn" data-p="next" title="下一集">' + ic('next', 20) + '</button>' : '') +
          '<button class="tv-pbtn" data-p="cc" title="字幕">' + ic('cc', 22) + '</button><button class="tv-pbtn" data-p="fs" title="全屏幕"></button></div></div></div></div>');
        body.appendChild(el); win.classList.add('tv-playing');
        const P = T.P = { it, key, trailer, dur, pos, playing: true, el, audio: makeAudio(it), last: performance.now(), seeking: false, sub, subTxt: null, fsBy: false, fsWas: null, idle: 0 };
        const cv = el.querySelector('canvas'), g = cv.getContext('2d'), subEl = el.querySelector('.tv-subt'), bar = el.querySelector('.tv-pbar'), vol = el.querySelector('.tv-pvol');
        const q = s => el.querySelector(s), pool = SUBS[it.g] || SUBS['剧情'];
        function fit() { const r = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(2, Math.round(r.width * dpr)); cv.height = Math.max(2, Math.round(r.height * dpr)); }
        function draw() {
          paintScene(g, cv.width, cv.height, it, P.pos, P.pos < 7 ? sub : null);
          let txt = '';
          if (D.cc && P.pos > 7 && P.pos % 7 < 5) txt = pool[(Math.floor(P.pos / 7) + it.id.length) % pool.length];
          if (txt !== P.subTxt) { P.subTxt = txt; subEl.textContent = txt; subEl.classList.toggle('tv-on', !!txt); }
        }
        P.paintTime = function () {
          const f = clamp(P.pos / P.dur, 0, 1) * 100;
          q('.tv-pfill').style.width = f + '%'; q('.tv-pknob').style.left = f + '%';
          q('.tv-tcur').textContent = clock(P.pos); q('.tv-trem').textContent = '-' + clock(P.dur - P.pos);
        };
        P.paintCtl = function () {
          q('[data-p=play]').innerHTML = ic(P.playing ? 'pause' : 'play', 44); q('[data-p=play]').title = P.playing ? '暂停' : '播放';
          q('[data-p=mute]').innerHTML = ic(D.muted || !D.vol ? 'mute' : 'spk', 20);
          const v = D.muted ? 0 : D.vol; q('.tv-vfill').style.width = v * 100 + '%'; q('.tv-vknob').style.left = v * 100 + '%';
          q('[data-p=cc]').classList.toggle('tv-act', !!D.cc);
          const fs = !!api.win.fullscreen; P.fsWas = fs; q('[data-p=fs]').innerHTML = ic(fs ? 'fsx' : 'fs', 20); q('[data-p=fs]').title = fs ? '退出全屏幕' : '全屏幕';
          el.classList.toggle('tv-paused', !P.playing);
          updAudio(); api.refreshMenus();
        };
        P.draw = draw;
        function frame(now) {
          if (T.P !== P) return;
          const dt = Math.min(0.25, (now - P.last) / 1000); P.last = now;
          if (P.playing && !P.seeking) { P.pos += dt; if (P.pos >= P.dur) { ended(); return; } P.paintTime(); }
          if (P.fsWas !== !!api.win.fullscreen) P.paintCtl();
          draw(); P.raf = requestAnimationFrame(frame);
        }
        function ended() {
          if (P.trailer) { closePlayer(); return; }
          D.watched[P.key] = 1; delete D.prog[P.key];
          const nk = nextOf(P.key);
          if (nk) { D.last[it.id] = nk; D.lastT[it.id] = Date.now(); save(); P.pos = 0; T.play(it.id, nk); return; }
          delete D.last[it.id]; delete D.lastT[it.id]; save(); P.pos = 0; closePlayer();
        }
        function showUi() {
          el.classList.remove('tv-idle'); clearTimeout(P.idle);
          P.idle = setTimeout(() => { if (T.P === P && P.playing && !P.seeking && !el.querySelector('.tv-ptop:hover,.tv-pbot:hover,.tv-pmid:hover')) el.classList.add('tv-idle'); }, 2800);
        }
        P.showUi = showUi;
        /* 进度条：按下即捕获指针，拖动时只改样式和画面，松手才写入存储 */
        function slide(track, onMove, onEnd) {
          track.addEventListener('pointerdown', e => {
            if (e.button) return;
            e.preventDefault(); e.stopPropagation();
            try { track.setPointerCapture(e.pointerId); } catch (x) {}
            track.classList.add('tv-drag');
            const at = ev => { const r = track.getBoundingClientRect(); return clamp((ev.clientX - r.left) / (r.width || 1), 0, 1); };
            const mv = ev => onMove(at(ev));
            const up = () => { track.removeEventListener('pointermove', mv); track.removeEventListener('pointerup', up); track.removeEventListener('pointercancel', up); track.classList.remove('tv-drag'); onEnd(); };
            track.addEventListener('pointermove', mv); track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
            mv(e);
          });
        }
        slide(bar, f => { P.seeking = true; P.pos = f * P.dur; P.paintTime(); draw(); }, () => { P.seeking = false; P.last = performance.now(); persist(); });
        slide(vol, f => { D.vol = f; D.muted = false; q('.tv-vfill').style.width = f * 100 + '%'; q('.tv-vknob').style.left = f * 100 + '%'; q('[data-p=mute]').innerHTML = ic(f ? 'spk' : 'mute', 20); updAudio(); }, () => { save(); api.refreshMenus(); });
        bar.addEventListener('pointermove', e => {
          const r = bar.getBoundingClientRect(), f = clamp((e.clientX - r.left) / (r.width || 1), 0, 1), hv = q('.tv-phov');
          hv.textContent = clock(f * P.dur); hv.style.left = f * 100 + '%';
        });
        el.addEventListener('pointermove', showUi);
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-p]');
          if (!b) { if (!e.target.closest('.tv-ptop,.tv-pbot')) T.toggle(); return; }
          const a = b.dataset.p;
          if (a === 'close') closePlayer();
          else if (a === 'play') T.toggle();
          else if (a === 'b10') T.skip(-10);
          else if (a === 'f10') T.skip(10);
          else if (a === 'mute') T.toggleMute();
          else if (a === 'cc') T.setCc(!D.cc);
          else if (a === 'next') T.playNext();
          else if (a === 'fs') { if (!api.win.fullscreen) P.fsBy = true; S.toggleFullscreen(api.win); setTimeout(() => T.P === P && P.paintCtl(), 80); }
        });
        el.addEventListener('dblclick', e => { if (!e.target.closest('.tv-pctl button,.tv-pbar,.tv-pvol')) { P.fsBy = !api.win.fullscreen; S.toggleFullscreen(api.win); } });
        if (window.ResizeObserver) { P.ro = new ResizeObserver(() => { fit(); draw(); }); P.ro.observe(el); }
        fit(); P.paintTime(); P.paintCtl(); showUi(); draw();
        P.raf = requestAnimationFrame(frame);
        P.saveT = setInterval(persist, 5000);
      };
      function closePlayer(silent) {
        const P = T.P; if (!P) return;
        persist();
        T.P = null;
        cancelAnimationFrame(P.raf); clearInterval(P.saveT); clearTimeout(P.idle);
        if (P.ro) P.ro.disconnect();
        if (P.audio) P.audio.close();
        if (P.fsBy && api.win.fullscreen && !silent) S.toggleFullscreen(api.win);
        P.el.remove(); win.classList.remove('tv-playing');
        if (!silent) refresh();
        api.refreshMenus();
      }
      T.closePlayer = () => closePlayer();
      T.toggle = () => { const P = T.P; if (!P) return; P.playing = !P.playing; P.last = performance.now(); if (!P.playing) persist(); P.paintCtl(); P.showUi(); };
      T.skip = d => { const P = T.P; if (!P) return; P.pos = clamp(P.pos + d, 0, P.dur - 0.5); P.paintTime(); P.draw(); P.showUi(); };
      T.nextKey = () => T.P && !T.P.trailer && T.P.key ? nextOf(T.P.key) : null;
      T.playNext = () => { const k = T.nextKey(); if (!k) return; const P = T.P; D.watched[P.key] = 1; delete D.prog[P.key]; P.pos = 0; D.last[P.it.id] = k; save(); T.play(P.it.id, k); };
      T.volBy = d => { D.vol = clamp(Math.round((D.vol + d) * 10) / 10, 0, 1); D.muted = false; save(); if (T.P) T.P.paintCtl(); else api.refreshMenus(); };
      T.toggleMute = () => { D.muted = !D.muted; save(); if (T.P) T.P.paintCtl(); else api.refreshMenus(); };
      T.setCc = v => { D.cc = !!v; save(); if (T.P) { T.P.paintCtl(); T.P.draw(); } else api.refreshMenus(); };
      api.listen(document, 'keydown', e => {
        const P = T.P;
        if (!P || !api.isActive() || e.metaKey || e.ctrlKey || e.altKey || NS.ui.menuOpen()) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
        const k = e.key;
        if (k === ' ') T.toggle();
        else if (k === 'ArrowLeft' || k === 'ArrowRight') T.skip(k === 'ArrowLeft' ? -10 : 10);
        else if (k === 'ArrowUp' || k === 'ArrowDown') T.volBy(k === 'ArrowUp' ? 0.1 : -0.1);
        else if (k === 'm' || k === 'M') T.toggleMute();
        else if (k === 'c' || k === 'C') T.setCc(!D.cc);
        else if (k === 'f' || k === 'F') { P.fsBy = !api.win.fullscreen; S.toggleFullscreen(api.win); }
        else if (k === 'Escape') { if (api.win.fullscreen) S.toggleFullscreen(api.win); else closePlayer(); }
        else return;
        e.preventDefault(); e.stopPropagation(); P.showUi();
      });
      api.cleanup(() => { closePlayer(true); delete api.tv; });
      render();
    }
  });
})();
