
(function () {
  'use strict';
  const TS = window.TS;
  const VIDEO_BV = 'BV119yCzcEBd'; // 作者介绍 ToyToy 的视频（点赞 / 投币 / 收藏）
  TS.VIDEO_BV = VIDEO_BV;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => TS.state;
  const A = () => (TS.state.ac = TS.state.ac || {});
  const X = () => TS.achCtx || {};
  const favN = (s) => Object.keys(s.fav).filter((id) => s.fav[id] && s.fav[id].on).length;
  const played = (s) => Object.keys(s.recent).map((id) => (X().byId || {})[id]).filter(Boolean);
  const vid = () => (TS.local.vid = TS.local.vid || {});

  // ---------- 成就表 ----------
  // t：稀有度 1 铜 2 银 3 金 4 白金。c：按存档判断的条件（没有 c 的由事件直接解锁）
  const tagPlayed = (g) => (s) => played(s).some((t) => t.tags.indexOf(g) >= 0);
  // ToyDB 的 10 个栏目（逛遍数据库）
  const DB_PAGES = ['charts', 'trending', 'new', 'updates', 'weekly', 'calendar', 'tags', 'devs', 'stats', 'fav'];
  const DEFS = [
    // 起步
    { id: 'arrive', n: '降临', d: '第一次来到 ToyToy', i: '🌠', t: 1 },
    { id: 'login', n: '实名上网', d: '用哔哩哔哩账号登录 ToyToy', i: '🔑', t: 1, c: () => !!TS.local.loggedIn },
    { id: 'guest', n: '路过而已', d: '在登录页选了「不登录，直接进入」', i: '🕶️', t: 1 },
    { id: 'achpage', n: '自我审视', d: '第一次打开成就页', i: '🏅', t: 1 },
    // 支持作者
    { id: 'follow', n: '关注作者', d: '关注了 ToyToy 的作者', i: '➕', t: 2, c: () => TS.follow && TS.follow.ok() },
    { id: 'like', n: '点赞之交', d: '给 ToyToy 的视频点了赞', i: '👍', t: 1, c: () => !!vid().liked },
    { id: 'coin', n: '一枚硬币', d: '给 ToyToy 的视频投了币', i: '🪙', t: 2, c: () => !!vid().coin },
    { id: 'vfav', n: '珍藏', d: '收藏了 ToyToy 的视频', i: '⭐', t: 1, c: () => !!vid().fav },
    { id: 'triple', n: '一键三连', d: '给 ToyToy 的视频点赞、投币、收藏一个不落', i: '🎉', t: 3, c: () => !!(vid().liked && vid().coin && vid().fav) },
    // 随机
    { id: 'r10', n: '选择困难', d: '连续点了 10 次「随机」', i: '🎲', t: 1 },
    { id: 'r20', n: '再来亿次', d: '连续点了 20 次「随机」', i: '🎲', t: 1 },
    { id: 'r50', n: '赌徒之心', d: '连续点了 50 次「随机」', i: '🎰', t: 2 },
    { id: 'r100', n: '命运的齿轮', d: '连续点了 100 次「随机」', i: '⚙️', t: 3 },
    { id: 'r1000', n: '千次轮回', d: '连续点了 1000 次「随机」', i: '♾️', t: 4 },
    { id: 'rtotal', n: '骰子收藏家', d: '一共点了 500 次「随机」', i: '🧮', t: 3, c: (s) => (s.ac.rnd || 0) >= 500 },
    { id: 'rplay', n: '命运之选', d: '随机到一个 Toy，然后真的玩了它', i: '🔮', t: 1 },
    { id: 'rplay1', n: '一见钟情', d: '只随机了一次，就决定玩它', i: '💘', t: 2 },
    { id: 'rfav', n: '缘分天注定', d: '随机到了你收藏过的 Toy', i: '🧧', t: 2 },
    { id: 'rsame', n: '似曾相识', d: '连续三次随机到同一位作者的 Toy', i: '👀', t: 3 },
    { id: 'rmine', n: '冥冥之中', d: '随机到了 ToyToy 作者的 Toy', i: '🪄', t: 2 },
    { id: 'rtop', n: '天选之人', d: '随机到了全站游玩最多的 Toy', i: '👑', t: 4 },
    // 库
    { id: 'p1', n: '第一次', d: '在 ToyToy 打开了第一个 Toy', i: '🎮', t: 1, c: (s) => (s.st.pc || 0) >= 1 },
    { id: 'p10', n: '小有收藏', d: '库里有 10 个玩过的 Toy', i: '📚', t: 1, c: (s) => (s.st.pc || 0) >= 10 },
    { id: 'p30', n: '玩具箱', d: '库里有 30 个玩过的 Toy', i: '🧸', t: 2, c: (s) => (s.st.pc || 0) >= 30 },
    { id: 'p100', n: '百宝箱', d: '库里有 100 个玩过的 Toy', i: '🗃️', t: 3, c: (s) => (s.st.pc || 0) >= 100 },
    { id: 'p300', n: '收藏馆', d: '库里有 300 个玩过的 Toy', i: '🏛️', t: 3, c: (s) => (s.st.pc || 0) >= 300 },
    { id: 'p1000', n: 'Toy 博物馆', d: '库里有 1000 个玩过的 Toy', i: '🏰', t: 4, c: (s) => (s.st.pc || 0) >= 1000 },
    // 收藏
    { id: 'f1', n: '心动', d: '收藏了第一个 Toy', i: '💗', t: 1, c: (s) => favN(s) >= 1 },
    { id: 'f10', n: '愿望清单', d: '收藏夹里有 10 个 Toy', i: '📝', t: 1, c: (s) => favN(s) >= 10 },
    { id: 'f50', n: '囤囤鼠', d: '收藏夹里有 50 个 Toy', i: '🐹', t: 2, c: (s) => favN(s) >= 50 },
    { id: 'f100', n: '收藏癖', d: '收藏夹里有 100 个 Toy', i: '💎', t: 3, c: (s) => favN(s) >= 100 },
    { id: 'unfav', n: '犹豫不决', d: '取消收藏了 10 次', i: '🤔', t: 2, c: (s) => (s.ac.uf || 0) >= 10 },
    // 到访
    { id: 'd3', n: '常客', d: '在 3 个不同的日子来过 ToyToy', i: '🚪', t: 1, c: (s) => (s.st.days || 0) >= 3 },
    { id: 'd7', n: '一周之约', d: '在 7 个不同的日子来过 ToyToy', i: '📅', t: 2, c: (s) => (s.st.days || 0) >= 7 },
    { id: 'd30', n: '月票', d: '在 30 个不同的日子来过 ToyToy', i: '🗓️', t: 3, c: (s) => (s.st.days || 0) >= 30 },
    { id: 'd100', n: '百日纪念', d: '在 100 个不同的日子来过 ToyToy', i: '💯', t: 4, c: (s) => (s.st.days || 0) >= 100 },
    { id: 'night', n: '夜猫子', d: '凌晨 0～4 点还在逛 ToyToy', i: '🦉', t: 2, c: () => BJ().h < 5 },
    { id: 'early', n: '早起的鸟儿', d: '早上 5～7 点就来逛 ToyToy', i: '🐦', t: 2, c: () => { const h = BJ().h; return h >= 5 && h < 8; } },
    { id: 'ret10', n: '回头客', d: '一天里回到 ToyToy 10 次', i: '🔙', t: 2 },
    { id: 'idle', n: '发呆', d: '在 ToyToy 里一动不动待了 5 分钟', i: '💤', t: 2 },
    // 搜索
    { id: 's1', n: '寻寻觅觅', d: '第一次搜索', i: '🔍', t: 1, c: (s) => (s.ac.sr || 0) >= 1 },
    { id: 's50', n: '搜索达人', d: '搜索了 50 次', i: '🔎', t: 2, c: (s) => (s.ac.sr || 0) >= 50 },
    { id: 'snone', n: '一无所获', d: '搜了一个找不到任何结果的词', i: '🕳️', t: 1 },
    { id: 'ssteam', n: '走错片场', d: '在 ToyToy 里搜了「Steam」', i: '🚂', t: 2 },
    { id: 'sself', n: '照镜子', d: '在 ToyToy 里搜了「ToyToy」', i: '🪞', t: 2 },
    { id: 'sach', n: '想走捷径？', d: '搜了「成就」', i: '🙈', t: 2 },
    // 逛
    { id: 'v10', n: '逛逛', d: '看了 10 个 Toy 的详情页', i: '👣', t: 1, c: (s) => (s.ac.dv || 0) >= 10 },
    { id: 'v100', n: '橱窗常客', d: '看了 100 个 Toy 的详情页', i: '🛍️', t: 2, c: (s) => (s.ac.dv || 0) >= 100 },
    { id: 'v1000', n: '阅尽千帆', d: '看了 1000 个 Toy 的详情页', i: '⛵', t: 3, c: (s) => (s.ac.dv || 0) >= 1000 },
    { id: 'cat6', n: '分门别类', d: '按全部 6 个类别都筛选过', i: '🗂️', t: 2, c: (s) => (s.ac.cv || []).length >= 6 },
    { id: 'tag10', n: '标签控', d: '按 10 种不同的标签筛选过', i: '🏷️', t: 2, c: (s) => (s.ac.tg || []).length >= 10 },
    { id: 'dev10', n: '拜码头', d: '看过 10 位开发者的主页', i: '🧑‍💻', t: 2, c: (s) => (s.ac.dm || []).length >= 10 },
    { id: 'space', n: '登门拜访', d: '打开了一位开发者的 B 站空间', i: '🏠', t: 1 },
    { id: 'share', n: '好东西要分享', d: '复制了一个 Toy 的分享链接', i: '📤', t: 1 },
    { id: 'feat20', n: '橱窗购物', d: '在首页的精选轮播里翻了 20 次', i: '🖼️', t: 2, c: (s) => (s.ac.ft || 0) >= 20 },
    { id: 'htab4', n: '货比四家', d: '把首页「浏览新品与热门」的四个标签页都点了一遍', i: '🧾', t: 1, c: (s) => (s.ac.ht || []).length >= 4 },
    { id: 'back50', n: '时光机', d: '后退了 50 次', i: '⏪', t: 2, c: (s) => (s.ac.bk || 0) >= 50 },
    { id: 'fwd', n: '反悔药', d: '后退之后又点了前进', i: '⏩', t: 1 },
    { id: 'swipe', n: '指尖穿梭', d: '用手指横滑完成了后退或前进', i: '👆', t: 2 },
    // 玩
    { id: 'pall6', n: '全能玩家', d: '六个类别的 Toy 都玩过', i: '🌈', t: 3, c: (s) => { const c = {}; played(s).forEach((t) => (c[t.c] = 1)); return ['GAME', 'INTERACTIVE_PLAY', 'TOOL', 'GUIDE', 'COLLECTION', 'OTHER'].every((k) => c[k]); } },
    { id: 'ptag10', n: '涉猎广泛', d: '玩过 10 种标签的 Toy', i: '🧭', t: 2, c: (s) => { const g = {}; played(s).forEach((t) => t.tags.forEach((x) => (g[x] = 1))); return Object.keys(g).length >= 10; } },
    { id: 'ptag25', n: '百科全书', d: '玩过 25 种标签的 Toy', i: '📖', t: 3, c: (s) => { const g = {}; played(s).forEach((t) => t.tags.forEach((x) => (g[x] = 1))); return Object.keys(g).length >= 25; } },
    { id: 'pmine', n: '自家人', d: '玩了 ToyToy 作者做的 Toy', i: '🏡', t: 1, c: (s) => played(s).some((t) => String(t.m) === String(X().MY)) },
    { id: 'pmineall', n: '铁杆粉丝', d: '玩遍了 ToyToy 作者的全部作品', i: '🛡️', t: 3, c: (s) => { const a = (X().authors || {})[X().MY]; return !!a && a.list.length > 0 && a.list.every((t) => s.recent[t.id]); } },
    { id: 'ptop', n: '随大流', d: '玩了全站游玩最多的 Toy', i: '🌊', t: 1, c: (s) => { const t = topToy(); return !!t && !!s.recent[t.id]; } },
    { id: 'prare', n: '考古学家', d: '玩了一个不到 100 次游玩的 Toy', i: '🏺', t: 2, c: (s) => played(s).some((t) => t.n < 100) },
    { id: 'pold', n: '活化石', d: '玩了 B 站最早发布的 Toy', i: '🦴', t: 3, c: (s) => { const t = oldToy(); return !!t && !!s.recent[t.id]; } },
    { id: 'pnew', n: '尝鲜', d: '玩了一个发布不到 3 天的 Toy', i: '🍓', t: 2 },
    { id: 'prep10', n: '真爱', d: '同一个 Toy 打开了 10 次', i: '❤️‍🔥', t: 2, c: (s) => Object.keys(s.recent).some((id) => (s.recent[id].n || 0) >= 10) },
    { id: 'psess', n: '试吃员', d: '一小时内打开了 10 个不同的 Toy', i: '🍡', t: 2 },
    { id: 'fish', n: '钓鱼佬', d: '玩了钓鱼类的 Toy', i: '🎣', t: 1, c: tagPlayed('钓鱼') },
    { id: 'horror', n: '胆大包天', d: '玩了恐怖类的 Toy', i: '👻', t: 1, c: tagPlayed('恐怖') },
    { id: 'love', n: '心动信号', d: '玩了恋爱类的 Toy', i: '💌', t: 1, c: tagPlayed('恋爱') },
    { id: 'stock', n: '韭菜的觉悟', d: '玩了股票类的 Toy', i: '📈', t: 1, c: tagPlayed('股票') },
    { id: 'pet', n: '铲屎官', d: '玩了宠物类的 Toy', i: '🐾', t: 1, c: tagPlayed('宠物') },
    { id: 'meme', n: '抽象派', d: '玩了整活类的 Toy', i: '🤡', t: 1, c: tagPlayed('整活') },
    { id: 'os', n: '系统之上', d: '在 ToyToy 里打开了一个「电脑系统」', i: '🖥️', t: 2, c: tagPlayed('电脑系统') },
    { id: 'nest', n: '套娃', d: '在 ToyToy 里打开了 ToyToy', i: '🪆', t: 3 },
    // 窗口游玩
    { id: 'w1', n: '画中画', d: '第一次在窗口里游玩', i: '🪟', t: 1 },
    { id: 'wrot', n: '换个角度', d: '窗口游玩时转了屏幕', i: '🔄', t: 1 },
    { id: 'w30', n: '沉浸', d: '一次窗口游玩超过 30 分钟', i: '🫧', t: 3 },
    { id: 'wt1h', n: '一小时', d: '窗口游玩累计 1 小时', i: '⏳', t: 2, c: (s) => (s.st.sec || 0) >= 3600 },
    { id: 'wt10h', n: '十小时', d: '窗口游玩累计 10 小时', i: '⌛', t: 4, c: (s) => (s.st.sec || 0) >= 36000 },
    // 探索队列
    { id: 'q12', n: '开卷', d: '在探索队列里看了 12 个 Toy', i: '📬', t: 1, c: (s) => (s.st.qv || 0) >= 12 },
    { id: 'q120', n: '探险家', d: '在探索队列里看了 120 个 Toy', i: '🗺️', t: 2, c: (s) => (s.st.qv || 0) >= 120 },
    { id: 'q600', n: '地图全开', d: '在探索队列里看了 600 个 Toy', i: '🌍', t: 3, c: (s) => (s.st.qv || 0) >= 600 },
    { id: 'qd10', n: '队列狂人', d: '完成了 10 次探索队列', i: '🔁', t: 2, c: (s) => (s.st.qd || 0) >= 10 },
    { id: 'qign', n: '眼光挑剔', d: '一整个探索队列都点了「不感兴趣」', i: '🙅', t: 3 },
    { id: 'qall', n: '照单全收', d: '一整个探索队列都收藏了', i: '🛒', t: 3 },
    // 排行榜
    { id: 'rk1', n: '争先', d: '打开了排行榜', i: '🏆', t: 1 },
    { id: 'rk5', n: '统计学家', d: '五个榜单都看过', i: '📊', t: 2, c: (s) => (s.ac.rb || []).length >= 5 },
    // 彩蛋
    { id: 'logo', n: '敲敲门', d: '连点顶栏的 ToyToy 标志 10 次', i: '🔔', t: 2 },
    { id: 'ver', n: '开发者模式', d: '连点页面底部的版本号 7 次', i: '🛠️', t: 3 },
    { id: 'konami', n: '上上下下', d: '在键盘上输入了 ↑↑↓↓←→←→BA', i: '🕹️', t: 4 },
    // 成就的成就
    { id: 'm10', n: '小有成就', d: '解锁了 10 个成就', i: '🥉', t: 1, m: 10 },
    { id: 'm30', n: '成就猎人', d: '解锁了 30 个成就', i: '🥈', t: 2, m: 30 },
    { id: 'm60', n: '成就大师', d: '解锁了 60 个成就', i: '🥇', t: 3, m: 60 },
    { id: 'mall', n: '白金', d: '解锁了其余全部成就', i: '💠', t: 4, m: -1 },
    // ToyDB 数据库（加在最后，原有成就在分享图鉴里的位置不变）
    { id: 'db1', n: '数据控', d: '第一次进入 ToyDB 数据库', i: '🔬', t: 1 },
    { id: 'dbnav', n: '逛遍数据库', d: 'ToyDB 的 10 个栏目都打开过', i: '🧭', t: 2, c: (s) => DB_PAGES.every((p) => (s.ac.dbp || []).indexOf(p) >= 0) },
    { id: 'dbv10', n: '翻阅档案', d: '在 ToyDB 看了 10 个 Toy 的详情', i: '📄', t: 1, c: (s) => (s.ac.dbv || 0) >= 10 },
    { id: 'dbv50', n: '资料员', d: '在 ToyDB 看了 50 个 Toy 的详情', i: '📚', t: 2, c: (s) => (s.ac.dbv || 0) >= 50 },
    { id: 'dbv200', n: '档案馆长', d: '在 ToyDB 看了 200 个 Toy 的详情', i: '🗄️', t: 3, c: (s) => (s.ac.dbv || 0) >= 200 },
    { id: 'dbtag', n: '贴标签的人', d: '在 ToyDB 打开了 10 个不同的标签', i: '🏷️', t: 1, c: (s) => (s.ac.dbt || []).length >= 10 },
    { id: 'dbtagall', n: '分类学家', d: '在 ToyDB 打开了全部标签', i: '🗂️', t: 3 },
    { id: 'dbsort', n: '表头党', d: '在 ToyDB 用表头换了 5 种排序', i: '🔀', t: 1, c: (s) => (s.ac.dbs || []).length >= 5 },
    { id: 'dbdev', n: '开发者侦探', d: '在 ToyDB 看了 20 位开发者的主页', i: '🕵️', t: 2, c: (s) => (s.ac.dbd || []).length >= 20 },
    { id: 'dbcal', n: '翻老黄历', d: '在 ToyDB 日历翻到了第一个 Toy 上线的那个月', i: '📜', t: 2 },
    { id: 'dbver', n: '版本迷', d: '看了一个更新到 v10 以上的 Toy 的版本历史', i: '🧾', t: 1 },
    { id: 'dbtrend', n: '追涨', d: '玩了 ToyDB「热度上升」第 1 名的 Toy', i: '🚀', t: 1 },
    // 抽卡（加在最后）
    { id: 'dr1', n: '拉一下', d: '抽卡时挑中一个 Toy', i: '🎰', t: 1, c: (s) => dkN(s) >= 1 },
    { id: 'dr10', n: '挑剔的眼光', d: '抽卡时挑过 10 个', i: '👀', t: 1, c: (s) => dkN(s) >= 10 },
    { id: 'dr50', n: '抽卡常客', d: '抽卡时挑过 50 个', i: '🎲', t: 2, c: (s) => dkN(s) >= 50 },
    { id: 'dr200', n: '阅 Toy 无数', d: '抽卡时挑过 200 个', i: '📚', t: 3, c: (s) => dkN(s) >= 200 },
    { id: 'drre', n: '再转一次', d: '三个都不想玩，又转了一次', i: '🔁', t: 1 },
    { id: 'drsk3', n: '三天打鱼', d: '连续 3 天抽卡', i: '🎣', t: 1, c: (s) => ((s.dw && s.dw.sk) || 0) >= 3 },
    { id: 'drsk7', n: '每日一转', d: '连续 7 天抽卡', i: '📅', t: 2, c: (s) => ((s.dw && s.dw.sk) || 0) >= 7 },
    { id: 'drsk30', n: '老主顾', d: '连续 30 天抽卡', i: '🗓️', t: 4, c: (s) => ((s.dw && s.dw.sk) || 0) >= 30 },
    { id: 'drcat', n: '博物学家', d: '抽卡时挑过 6 个类别', i: '🧬', t: 3, c: (s) => dkCats(s) >= 6 },
    { id: 'drset', n: '同好', d: '抽卡时挑过 5 个同一标签的', i: '🧩', t: 2, c: (s) => dkTagMax(s) >= 5 },
    { id: 'drplay', n: '说玩就玩', d: '抽卡转出来马上开玩', i: '▶️', t: 1 },
    { id: 'ptr', n: '换一批', d: '在首页下拉，换了一组推荐', i: '🔃', t: 1 },
    // 库（1128 起，加在最后）
    { id: 'lpin', n: '钉在墙上', d: '在库里置顶了一个 Toy', i: '📌', t: 1, c: (s) => pinN(s) >= 1 },
    { id: 'lpin12', n: '满墙都是爱', d: '库里置顶满 12 个', i: '🧷', t: 2, c: (s) => pinN(s) >= 12 },
    { id: 'lorder', n: '强迫症', d: '调整了库里置顶的顺序', i: '↕️', t: 1 },
    { id: 'lsort', n: '图书管理员', d: '在库里用过 3 种排序，还用过一次筛选', i: '🗂️', t: 1, c: (s) => (s.ac.lso || []).length >= 3 && !!s.ac.lfl },
    { id: 'lupd', n: '追更党', d: '玩了一个标着「有更新」的 Toy', i: '🆕', t: 2 },
    { id: 'lview', n: '换个看法', d: '把库切成了列表', i: '📋', t: 1 },
    // 抽卡新玩法
    { id: 'drrand', n: '听天由命', d: '用「纯随机」抽卡 10 次', i: '🎲', t: 1, c: (s) => (s.ac.drr || 0) >= 10 },
    { id: 'drfav', n: '先收着', d: '在抽卡结果里直接收藏了一个', i: '💗', t: 1, c: (s) => (s.ac.drf || 0) >= 1 },
    { id: 'drfav10', n: '囤货', d: '在抽卡结果里累计收藏 10 个', i: '🧺', t: 2, c: (s) => (s.ac.drf || 0) >= 10 },
    // 推荐设置
    { id: 'rwhy', n: '知其所以然', d: '在推荐设置里点开看了「为什么」', i: '🔍', t: 1 },
    { id: 'rtaste', n: '我有主见', d: '第一次手动设了「想多看」或「不想看」', i: '✋', t: 1, c: (s) => tasteMax(s) >= 1 },
    { id: 'rtaste10', n: '口味大师', d: '一个推荐方案里手动设满 10 项口味', i: '🎛️', t: 2, c: (s) => tasteMax(s) >= 10 },
    { id: 'radv', n: '调参侠', d: '改过一个高级参数', i: '🔧', t: 2 },
    { id: 'rstyle', n: '千人千面', d: '5 种推荐风格都试过', i: '🎭', t: 2, c: (s) => (s.ac.rst || []).length >= 5 },
    // 推荐方案
    { id: 'rsch2', n: '第二人格', d: '新建了第二个推荐方案', i: '👥', t: 1, c: (s) => schN(s) >= 2 },
    { id: 'rsch5', n: '多重人格', d: '推荐方案存满 5 个', i: '🎎', t: 3, c: (s) => schN(s) >= 5 },
    { id: 'rgrow', n: '从零养成', d: '一个「从头养」的推荐方案学到了 10 条记录', i: '🌱', t: 3, c: () => grown() },
    { id: 'rreset', n: '重新做人', d: '用过一次重新养号', i: '🔄', t: 1 },
  ];
  const BY = {}; DEFS.forEach((d) => (BY[d.id] = d));
  // 一共挑过几个：dk 只留最近 600 个，所以和 dw.tot 取大
  function dkN(s) { return Math.max(Object.keys(s.dk || {}).length, (s.dw && s.dw.tot) || 0); }
  const pinN = (s) => ((s.pin && s.pin.ids) || []).length;
  const schN = (s) => ((s.rps && s.rps.list) || []).length;
  // 所有方案里，手动设的口味最多的那个有几项
  function tasteMax(s) { let m = 0; ((s.rps && s.rps.list) || []).forEach((sc) => { const t = sc.m || {}; const n = Object.keys(t.tag || {}).length + Object.keys(t.cat || {}).length + Object.keys(t.au || {}).length; if (n > m) m = n; }); return m; }
  // 「从头养」= 新建时选了空白（没有复制来源），并且不是最早那个「默认」方案
  function grown() { const pk = TS.pick, s = S(); if (!pk || !s.rps) return false; return s.rps.list.some((sc) => !sc.base && sc.id !== 's1' && pk.schemeCount(sc) >= 10); }
  function dkCats(s) { const b = X().byId || {}, c = {}; for (const id in s.dk || {}) if (b[id]) c[b[id].c] = 1; return Object.keys(c).length; }
  function dkTagMax(s) { const b = X().byId || {}, c = {}; let m = 0; for (const id in s.dk || {}) if (b[id]) b[id].tags.forEach((g) => { c[g] = (c[g] || 0) + 1; if (c[g] > m) m = c[g]; }); return m; }
  let lastPick = '';
  let _top = null, _old = null;
  function topToy() { if (!_top && X().toys) _top = X().toys.reduce((a, b) => (b.n > a.n ? b : a)); return _top; }
  function oldToy() { if (!_old && X().toys) _old = X().toys.filter((t) => t.c !== 'TEST' && t.ct).reduce((a, b) => (b.ct < a.ct ? b : a)); return _old; }

  // ---------- 解锁 + 弹窗队列 ----------
  const Q = [];
  let dirty = false, holdUntil = 0;
  // 只数成就表里还有的（删掉的成就留在老存档里也不算数）
  const countIn = (s) => Object.keys((s && s.ach) || {}).filter((id) => BY[id]).length;
  const count = () => countIn(S());
  function unlock(id) {
    const s = S(); s.ach = s.ach || {};
    if (!BY[id] || s.ach[id]) return false;
    s.ach[id] = Date.now(); Q.push(BY[id]); dirty = true;
    return true;
  }
  function flush() {
    // 成就的成就
    const n = count();
    DEFS.forEach((d) => { if (d.m > 0 && n >= d.m) unlock(d.id); });
    const rest = DEFS.filter((d) => d.m !== -1);
    if (rest.every((d) => S().ach[d.id])) unlock('mall');
    if (dirty) { dirty = false; TS.save(); TS.emit('ach'); }
  }
  function check() {
    const s = S();
    for (const d of DEFS) if (d.c && !s.ach[d.id]) { try { if (d.c(s)) unlock(d.id); } catch (e) {} }
    flush();
  }
  let ckT = 0;
  const checkSoon = () => { clearTimeout(ckT); ckT = setTimeout(check, 60); };

  const canShow = () => document.visibilityState === 'visible' && !document.body.classList.contains('playing')
    && $('#login') && $('#login').hidden && (!$('#loading') || $('#loading').classList.contains('out')) && Date.now() > holdUntil;
  let showing = false;
  function pop(html, ms) {
    let box = $('#achpop');
    if (!box) { box = document.createElement('div'); box.id = 'achpop'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'ap-card'; el.innerHTML = html;
    el.onclick = () => { location.hash = '#/ach'; el.classList.add('out'); };
    box.appendChild(el);
    showing = true;
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); showing = false; }, 450); }, ms);
  }
  const tile = (d, big) => `<span class="ach-ic t${d.t}${big ? ' big' : ''}">${d.i}</span>`;
  function pump() {
    if (showing || !Q.length || !canShow()) return;
    const ai = Q.findIndex((d) => d.id === 'arrive'); // 「降临」永远最先弹，让玩家发现成就系统
    if (ai > 0) Q.unshift(Q.splice(ai, 1)[0]);
    // 多个成就逐一排队弹；后面还排着的就每张短一点，并标出还有几个
    const d = Q.shift();
    const first = d.id === 'arrive', more = Q.length;
    pop(`${tile(d, true)}<div class="ap-tx"><small>成就已解锁${more ? `<span class="ap-more">还有 ${more} 个</span>` : ''}</small><b>${esc(d.n)}</b><em>${esc(first ? '点这里查看全部成就' : d.d)}</em></div>`, first ? 6000 : more ? 3200 : 4800);
  }
  setInterval(pump, 600);

  // ---------- 事件 ----------
  let streak = 0, justRandom = false, lastRand = null, prevRandAuthor = null, sameRun = 0;
  const sess = []; // 最近打开的 Toy（试吃员）
  let logoN = 0, logoT = 0, verN = 0, verT = 0, kon = 0;
  const KON = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  function addSet(k, v) { const a = A(); const l = Array.isArray(a[k]) ? a[k] : (a[k] = []); if (l.indexOf(v) < 0) { l.push(v); if (l.length > 80) l.shift(); } }
  function inc(k, n) { const a = A(); a[k] = (a[k] || 0) + (n || 1); }

  function ev(type, p) {
    const x = X();
    switch (type) {
      case 'random': {
        inc('rnd'); streak++; justRandom = true;
        const t = p;
        for (const [k, id] of [[10, 'r10'], [20, 'r20'], [50, 'r50'], [100, 'r100'], [1000, 'r1000']]) if (streak >= k) unlock(id);
        if (t) {
          if (S().fav[t.id] && S().fav[t.id].on) unlock('rfav');
          sameRun = prevRandAuthor != null && String(prevRandAuthor) === String(t.m) ? sameRun + 1 : 1;
          if (sameRun >= 3) unlock('rsame');
          if (String(t.m) === String(x.MY)) unlock('rmine');
          if (t === topToy()) unlock('rtop');
          prevRandAuthor = t.m; lastRand = t;
        }
        break;
      }
      case 'page':
        if (!(p === 'app' && justRandom)) { streak = 0; prevRandAuthor = null; lastRand = null; }
        justRandom = false;
        if (p === 'ach') unlock('achpage');
        break;
      case 'play': {
        const t = x.byId && x.byId[p.id];
        if (lastRand && streak >= 1 && t === lastRand) { unlock('rplay'); if (streak === 1) unlock('rplay1'); }
        streak = 0; lastRand = null; prevRandAuthor = null;
        if (p.win) unlock('w1'); else holdUntil = Date.now() + 2500; // 跳去别的页面：别在跳走前那一下弹
        if (t && t.ct && Date.now() / 1000 - t.ct < 3 * 86400) unlock('pnew');
        if (t && t.slug === 'toytoy') unlock('nest');
        if (lastPick && p.id === lastPick) unlock('drplay');
        if (p.upd) unlock('lupd'); // 玩之前它标着「有更新」
        const now = Date.now();
        sess.push({ id: p.id, t: now });
        while (sess.length && now - sess[0].t > 3600e3) sess.shift();
        if (new Set(sess.map((o) => o.id)).size >= 10) unlock('psess');
        break;
      }
      case 'unfav': inc('uf'); break;
      case 'search': {
        inc('sr');
        const q = p.q.toLowerCase();
        if (!p.n) unlock('snone');
        if (q.indexOf('steam') >= 0) unlock('ssteam');
        if (q.replace(/\s/g, '').indexOf('toytoy') >= 0) unlock('sself');
        if (q.indexOf('成就') >= 0) unlock('sach');
        break;
      }
      case 'filter': (p.c || []).forEach((c) => addSet('cv', c)); (p.tag || []).forEach((g) => addSet('tg', g)); break;
      case 'view': inc('dv'); break;
      case 'dev': addSet('dm', String(p)); break;
      case 'space': unlock('space'); break;
      case 'share': unlock('share'); break;
      case 'feat': inc('ft'); break;
      case 'htab': addSet('ht', p); break;
      case 'back': inc('bk'); break;
      case 'fwd': unlock('fwd'); break;
      case 'swipe': unlock('swipe'); break;
      case 'rot': unlock('wrot'); break;
      case 'winsec': if (p >= 1800) unlock('w30'); break;
      case 'qend':
        if (p.ign >= p.n && p.n > 0) unlock('qign');
        if (p.fav >= p.n && p.n > 0) unlock('qall');
        break;
      case 'rank': unlock('rk1'); addSet('rb', p); break;
      case 'guest': unlock('guest'); break;
      // ToyDB
      case 'dbpage': unlock('db1'); if (DB_PAGES.indexOf(p) >= 0) addSet('dbp', p); break;
      case 'dbview': { // 看过的 Toy 详情：最近 80 个去重，之外的算新的一次
        const a = A(), l = Array.isArray(a.dbvs) ? a.dbvs : (a.dbvs = []);
        if (l.indexOf(p) < 0) { inc('dbv'); addSet('dbvs', p); }
        break;
      }
      case 'dbtag': addSet('dbt', p.g); if ((A().dbt || []).length >= p.all) unlock('dbtagall'); break;
      case 'dbsort': addSet('dbs', p); break;
      case 'dbdev': addSet('dbd', String(p)); break;
      case 'dbcal': unlock('dbcal'); break;
      case 'dbver': unlock('dbver'); break;
      case 'dbtrend': unlock('dbtrend'); break;
      case 'draw':
        if (p === 'deal') lastPick = '';
        else if (p === 'reroll') unlock('drre');
        else if (p && p.pick) lastPick = p.pick;
        else if (p && p.rand) inc('drr');
        else if (p && p.fav) inc('drf');
        break;
      case 'ptr': unlock('ptr'); break;
      case 'lib':
        if (p.sort) addSet('lso', p.sort);
        if (p.filter) A().lfl = 1;
        if (p.order) unlock('lorder');
        if (p.view === 'list') unlock('lview');
        break;
      case 'rec':
        if (p.why) unlock('rwhy');
        if (p.adv) unlock('radv');
        if (p.preset) addSet('rst', p.preset);
        if (p.restart) unlock('rreset');
        break;
    }
    check();
  }

  // 彩蛋：连点标志 / 版本号、键盘秘籍、发呆、回头客
  document.addEventListener('click', (e) => {
    const now = Date.now();
    if (e.target.closest('.g-logo')) { logoN = now - logoT < 1500 ? logoN + 1 : 1; logoT = now; if (logoN >= 10) { unlock('logo'); flush(); } }
    if (e.target.closest('#fver, .ab-ver')) { verN = now - verT < 1500 ? verN + 1 : 1; verT = now; if (verN >= 7) { unlock('ver'); flush(); } }
  }, true);
  document.addEventListener('keydown', (e) => {
    const k = String(e.key || '').toLowerCase();
    kon = k === KON[kon] ? kon + 1 : k === KON[0] ? 1 : 0;
    if (kon === KON.length) { kon = 0; unlock('konami'); flush(); }
  });
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove', 'scroll'].forEach((t) => addEventListener(t, () => (lastAct = Date.now()), { passive: true, capture: true }));
  setInterval(() => {
    if (document.visibilityState !== 'visible' || document.body.classList.contains('playing')) { lastAct = Date.now(); return; }
    if (Date.now() - lastAct > 300e3 && !S().ach.idle) { unlock('idle'); flush(); }
  }, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    lastAct = Date.now();
    const d = BJ(), day = d.y + '-' + (d.m + 1) + '-' + d.d;
    if (TS.local.retd !== day) { TS.local.retd = day; TS.local.retn = 0; }
    TS.local.retn = (TS.local.retn || 0) + 1; TS.saveLocal();
    if (TS.local.retn >= 10) unlock('ret10');
    check();
    vidCheck(false);
  });

  // ---------- 视频点赞 / 投币 / 收藏（作者自己的视频才查得到） ----------
  let vidBusy = false;
  async function vidCheck(manual) {
    if (!TS.env.inToyHost || vidBusy) return vid();
    vidBusy = true;
    try {
      const ask = () => TS.toyCall('getVideoUserActions', [{ videos: [{ bvid: VIDEO_BV }] }], 8000);
      let r = await ask();
      if (r && r.status === 'unauthorized' && manual && TS.follow.profile) { if (await TS.follow.profile()) r = await ask(); }
      vid().st = r ? r.status : 'error';
      const it = r && r.status === 'ok' && Array.isArray(r.items) ? r.items.find((o) => o && o.status === 'ok') : null;
      if (it) {
        const v = vid(); // 只增不减：查到做过就记住
        if (it.liked) v.liked = 1;
        if ((it.coinCount || 0) > 0) v.coin = 1;
        if (it.favorited) v.fav = 1;
      }
      TS.saveLocal();
    } catch (e) { vid().st = 'error'; } finally { vidBusy = false; }
    check(); TS.emit('vid');
    return vid();
  }

  // ---------- 成就页 ----------
  const TIER = ['', '铜', '银', '金', '白金'];
  function fmtDate(ms) { const d = BJ(ms); return d.y + ' 年 ' + (d.m + 1) + ' 月 ' + d.d + ' 日 ' + String(d.h).padStart(2, '0') + ':' + String(d.mi).padStart(2, '0'); }
  function page(el) {
    const s = S(), got = DEFS.filter((d) => s.ach[d.id]).sort((a, b) => s.ach[b.id] - s.ach[a.id]);
    const lock = DEFS.filter((d) => !s.ach[d.id]);
    const pct = Math.round((got.length / DEFS.length) * 100);
    const v = vid(), sup = !(TS.follow.ok() && v.liked && v.coin && v.fav);
    el.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 成就</div>
      <div class="ach-head"><div class="ah-l"><span class="ach-ic t4 big">🏆</span><div><h1>ToyToy 成就</h1></div></div>
        <div class="ah-r"><div class="ah-n"><b>${got.length}</b> / ${DEFS.length}<span>（${pct}%）</span></div><div class="ah-bar"><i style="width:${pct}%"></i></div>
          <button class="btn-green ah-share" id="achshare">📸 分享我的成就</button></div></div>
      ${sup ? `<div class="ach-sup"><span>给作者的视频点赞、投币、收藏，也能解锁成就</span><button class="btn-blue" id="achsup">支持作者</button></div>` : ''}
      <div class="ach-list">${got.map((d) => `<div class="ach-row"><span class="ach-ic t${d.t}">${d.i}</span><div class="ar-tx"><b>${esc(d.n)}</b><small>${esc(d.d)}</small></div><div class="ar-r"><em class="t${d.t}">${TIER[d.t]}</em><small>解锁于 ${fmtDate(s.ach[d.id])}</small></div></div>`).join('')}
        ${lock.map(() => '<div class="ach-row lock"><span class="ach-ic q">?</span><div class="ar-tx"><b>???</b><small>隐藏成就</small></div><div class="ar-r"></div></div>').join('')}</div>`;
    const b = el.querySelector('#achsup'); if (b) b.onclick = () => TS.showSupport && TS.showSupport();
    el.querySelector('#achshare').onclick = shareCard;
  }

  // ---------- 分享：把全部成就画成一张图鉴长图（未解锁的仍是问号） ----------
  const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const TIER_C = { 1: ['#8a5a34', '#4f3220'], 2: ['#8c99a6', '#4d5763'], 3: ['#d7a531', '#7d5a12'], 4: ['#6fd6ff', '#9c4dd8'] };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fitText(c, s, w) { if (c.measureText(s).width <= w) return s; while (s.length > 1 && c.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
  async function qrImage() {
    if (!TS.env.inToyHost) return null;
    try {
      const r = await TS.toyCall('getQrCode', [{ size: 320 }], 6000);
      if (!r || !r.base64) return null;
      return await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = r.base64; });
    } catch (e) { return null; }
  }
  async function drawCard() {
    const s = S(), n = count(), N = DEFS.length;
    const W = 1080, PAD = 48, COLS = 8, GAP = 16;
    const T = Math.floor((W - PAD * 2 - GAP * (COLS - 1)) / COLS), RH = T + 46;
    const rows = Math.ceil(N / COLS), HEAD = 300, FOOT = 240;
    const H = HEAD + rows * RH + 30 + FOOT;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#22405e'); g.addColorStop(0.35, '#1b2838'); g.addColorStop(1, '#0e141b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 头部
    const nick = TS.follow && TS.follow.user && TS.follow.user.nickname, name = nick ? nick + ' ' : '我';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#67c1f5'; c.font = 'bold 30px ' + FONT; c.fillText('ToyToy 成就图鉴', PAD, 78);
    c.fillStyle = '#fff'; c.font = 'bold 60px ' + FONT; c.fillText(fitText(c, name + '的成就', W - PAD * 2 - 220), PAD, 158);
    c.font = '96px ' + EMOJI; c.textAlign = 'right'; c.fillText('🏆', W - PAD, 170); c.textAlign = 'left';
    c.fillStyle = '#c6d4df'; c.font = '34px ' + FONT; c.fillText('已解锁 ' + n + ' / ' + N + '（' + Math.round((n / N) * 100) + '%）', PAD, 220);
    rr(c, PAD, 244, W - PAD * 2, 16, 8); c.fillStyle = '#0e141b'; c.fill();
    if (n) { rr(c, PAD, 244, Math.max(16, (W - PAD * 2) * n / N), 16, 8); g = c.createLinearGradient(PAD, 0, W - PAD, 0); g.addColorStop(0, '#47bfff'); g.addColorStop(1, '#1a44c2'); c.fillStyle = g; c.fill(); }
    // 图鉴格子（按成就表顺序固定位置；未解锁的是问号）
    DEFS.forEach((d, i) => {
      const x = PAD + (i % COLS) * (T + GAP), y = HEAD + Math.floor(i / COLS) * RH;
      const got = !!s.ach[d.id];
      rr(c, x, y, T, T, 12);
      if (got) { const tg = c.createLinearGradient(x, y, x + T, y + T); tg.addColorStop(0, TIER_C[d.t][0]); tg.addColorStop(1, TIER_C[d.t][1]); c.fillStyle = tg; }
      else c.fillStyle = '#23262e';
      c.fill();
      c.lineWidth = 3; c.strokeStyle = got ? 'rgba(255,255,255,.18)' : '#2f343d'; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (got) { c.font = Math.round(T * 0.52) + 'px ' + EMOJI; c.fillStyle = '#fff'; c.fillText(d.i, x + T / 2, y + T / 2 + 4); }
      else { c.font = 'bold ' + Math.round(T * 0.42) + 'px ' + FONT; c.fillStyle = '#4c535c'; c.fillText('?', x + T / 2, y + T / 2 + 2); }
      c.font = '21px ' + FONT; c.fillStyle = got ? '#dfe3e6' : '#4c535c';
      c.fillText(got ? fitText(c, d.n, T + GAP - 4) : '???', x + T / 2, y + T + 24);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    });
    // 底部：二维码 + 引导
    const fy = H - FOOT + 20;
    c.fillStyle = 'rgba(255,255,255,.06)'; rr(c, PAD, fy, W - PAD * 2, FOOT - 60, 16); c.fill();
    const qr = await qrImage();
    let tx = PAD + 40;
    if (qr) { c.fillStyle = '#fff'; rr(c, PAD + 24, fy + 20, 140, 140, 10); c.fill(); c.drawImage(qr, PAD + 32, fy + 28, 124, 124); tx = PAD + 196; }
    c.fillStyle = '#fff'; c.font = 'bold 38px ' + FONT; c.fillText('来 ToyToy 一起解锁成就', tx, fy + 78);
    c.fillStyle = '#8f98a0'; c.font = '28px ' + FONT; c.fillText(qr ? '扫码打开 · 6000+ 个 B 站 Toy 随便玩' : 'B 站 Toy 里搜「ToyToy」· 6000+ 个 Toy 随便玩', tx, fy + 128);
    return cv;
  }
  async function shareCard() {
    let box = $('#achcard');
    if (!box) { box = document.createElement('div'); box.id = 'achcard'; document.body.appendChild(box); }
    box.innerHTML = '<div class="acd-box"><div class="acd-img"><div class="acd-wait">正在生成成就图鉴…</div></div><div class="acd-btns"></div></div>';
    box.hidden = false; document.body.classList.add('noscroll');
    const close = () => { box.hidden = true; document.body.classList.remove('noscroll'); };
    box.onclick = (e) => { if (e.target === box) close(); };
    let url;
    try { url = (await drawCard()).toDataURL('image/jpeg', 0.9); }
    catch (e) { box.querySelector('.acd-img').innerHTML = '<div class="acd-wait">生成失败，请稍后再试</div>'; }
    if (url) box.querySelector('.acd-img').innerHTML = `<img src="${url}" alt="我的 ToyToy 成就">`;
    const canSave = url && TS.env.inToyHost && (await TS.supports('saveImageToAlbum'));
    const canShare = url && TS.env.inToyHost && (await TS.supports('sharePicture'));
    const btns = box.querySelector('.acd-btns');
    btns.innerHTML = (canShare ? '<button class="btn-green" data-a="share">分享给好友</button>' : '')
      + (canSave ? '<button class="btn-blue" data-a="save">保存到相册</button>' : url ? '<button class="btn-blue" data-a="dl">下载图片</button>' : '')
      + '<button class="btn-gray" data-a="close">关闭</button>'
      + (url && !canSave ? '<small>手机上也可以长按图片保存</small>' : '');
    btns.querySelectorAll('[data-a]').forEach((b) => (b.onclick = async () => {
      const a = b.dataset.a;
      if (a === 'close') return close();
      if (a === 'dl') { const l = document.createElement('a'); l.href = url; l.download = 'ToyToy成就.jpg'; l.click(); return; }
      try {
        await TS.toyCall(a === 'save' ? 'saveImageToAlbum' : 'sharePicture', [{ base64Data: url }], 30000);
        if (a === 'save') b.textContent = '✔ 已保存';
      } catch (e) { b.textContent = a === 'save' ? '保存失败，长按图片保存' : '分享失败'; }
    }));
  }

  TS.ach = {
    defs: DEFS, ev, check, unlock: (id) => { unlock(id); flush(); }, count, countIn, page, vidCheck, vid,
    boot() { unlock('arrive'); check(); vidCheck(false); },
  };
  // 存档有变化（收藏、游玩、队列、云存档合并）就复查一遍
  const save0 = TS.save;
  TS.save = function () { save0(); checkSoon(); };
  TS.on('state', checkSoon);
  TS.on('follow', checkSoon);
})();
