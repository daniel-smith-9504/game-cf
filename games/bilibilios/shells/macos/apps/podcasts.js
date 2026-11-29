/* ===========================================================
   macOS 应用 · 播客（虚构节目 + 自绘渐变封面）
   侧栏：立即收听 / 浏览 / 排行榜 / 资料库（节目、已存储、最新单集）+ 搜索
   工具栏迷你播放器：后退 15 秒 / 播放暂停 / 前进 15 秒、LCD（进度可拖动）、倍速、音量、接下来播放
   不播放真实音频，进度按时间推进（受倍速影响）；订阅、已播放、存储、进度、队列都持久化在 app store
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, fmtDate, clamp } = OSSim.u;
  const DAY = 864e5;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  /* ---------------- 节目数据（全部虚构） ---------------- */
  const SHOWS = [
    { id: 'p1', t: '深夜电台局', host: '阿乔与小满', cat: '社会与文化', freq: 7, off: 1, motif: 'moon', c: ['#2b1055', '#5b4bb7', '#9d8cff'],
      desc: '两个夜猫子在城市入睡之后聊天：关于工作、关系、那些说不出口的小情绪，以及深夜便利店里的人间烟火。',
      list: [['第 86 期｜三十岁以后，朋友去哪儿了', '成年人的友谊需要刻意经营吗？我们聊了各自“走散”的朋友，以及重新联系的那一通电话。', 58],
        ['第 85 期｜凌晨两点的便利店', '夜班店员、出租车司机和加班族，深夜便利店是城市里最温柔的角落。', 47],
        ['第 84 期｜如何体面地拒绝别人', '不想帮忙又怕伤感情？聊聊说“不”的技巧，以及拒绝之后的内疚感从哪里来。', 52],
        ['第 83 期｜搬家这件小事', '十年搬了七次家，每一次打包都是一次和过去的告别。', 44],
        ['第 82 期｜我们为什么爱听别人的故事', '从睡前故事到深夜电台，人类对“讲故事”的需求从未改变。', 61]] },
    { id: 'p2', t: '硅基漫谈', host: '硅基工作室', cat: '科技', freq: 7, off: 3, motif: 'chip', c: ['#0f2027', '#2c5364', '#00b4db'],
      desc: '用聊天的方式拆解科技新闻背后的原理：芯片、人工智能、操作系统，以及那些悄悄改变生活的小发明。',
      list: [['EP120 一颗芯片是怎样造出来的', '从沙子到晶圆，再到封装测试，我们把半导体制造的几百道工序讲成一个故事。', 72],
        ['EP119 大模型到底“懂”不懂', '语言模型的训练、推理和幻觉问题，以及我们应该怎样看待它给出的答案。', 66],
        ['EP118 操作系统简史', '从批处理到图形界面，再到手机系统，操作系统如何一步步变成今天的样子。', 58],
        ['EP117 电池为什么总是不够用', '锂电池的化学原理、快充的代价，以及下一代电池技术还要等多久。', 49],
        ['EP116 二维码里藏着什么', '黑白方块是怎么存下一串网址的？纠错码、定位图案和设计背后的巧思。', 37]] },
    { id: 'p3', t: '历史的边角料', host: '老周讲史', cat: '历史', freq: 14, off: 5, motif: 'column', c: ['#4e342e', '#8d6e63', '#ffcc80'],
      desc: '正史之外的细节最动人。每期挑一个小物件、一道菜或一个普通人，讲讲它背后的大历史。',
      list: [['第 42 集｜宋朝人怎么过冬', '暖炉、汤婆子和烤羊肉——从《东京梦华录》里看宋代都市的冬日生活。', 41],
        ['第 41 集｜一张驿站的通行证', '古代的“快递”系统如何运转？驿卒、驿马和那些十万火急的公文。', 38],
        ['第 40 集｜丝绸之路上的葡萄', '一颗葡萄如何从西域来到长安，又如何走进唐诗里。', 45],
        ['第 39 集｜明朝的考试焦虑', '科举考场里的号舍、夹带和放榜，读书人的压力一点也不比今天小。', 52],
        ['第 38 集｜钟表进宫记', '西洋自鸣钟如何成为清代宫廷的宠儿，又怎样改变了人们对时间的感受。', 43]] },
    { id: 'p4', t: '心事研究所', host: '许医生和她的朋友们', cat: '健康与健身', freq: 7, off: 2, motif: 'heart', c: ['#e8577e', '#ff7eb3', '#ffd1dc'],
      desc: '一档温和的心理学节目。我们不贩卖焦虑，只陪你看清情绪、照顾好自己。',
      list: [['第 64 期｜拖延不是懒', '拖延背后往往是对失败的恐惧。把大任务拆成“小到不可能失败”的一步，是最好的开始。', 36],
        ['第 63 期｜睡不着的夜晚', '失眠时越努力越清醒？聊聊睡眠卫生和几个简单好用的放松练习。', 42],
        ['第 62 期｜和父母好好说话', '代际沟通里的误解与期待，如何在不争吵的情况下表达自己的需要。', 48],
        ['第 61 期｜情绪的颗粒度', '能准确说出“我现在是失落而不是生气”，本身就是一种调节情绪的能力。', 33],
        ['第 60 期｜一个人吃饭也很好', '独处不等于孤独，聊聊如何享受和自己相处的时间。', 29]] },
    { id: 'p5', t: '早安财经速递', host: '财经晨读组', cat: '商业', freq: 1, off: 0, motif: 'chart', c: ['#0b4f4a', '#2f9e76', '#b7f0cf'],
      desc: '每个工作日早上 7 点更新，用 15 分钟带你读懂昨天的经济新闻和今天值得关注的事。',
      list: [['Vol.312 消费季的数字', '购物节成交额背后的结构变化，以及“理性消费”这个词的新含义。', 16],
        ['Vol.311 利率与房贷', '贷款利率下调对普通家庭意味着什么？一张表算清每月月供的变化。', 15],
        ['Vol.310 新能源车出海', '从港口到海外展厅，国产新能源车如何在海外市场站稳脚跟。', 17],
        ['Vol.309 读懂财报的三张表', '资产负债表、利润表和现金流量表，用开一家奶茶店来解释。', 18],
        ['Vol.308 年轻人的储蓄观', '“断舍离”与“攒钱搭子”，新一代人的理财方式正在悄悄变化。', 14]] },
    { id: 'p6', t: '故事铺子', host: '说书人阿木', cat: '小说', freq: 7, off: 4, motif: 'book', c: ['#9b1028', '#e0503a', '#ffb88c'],
      desc: '每周一个原创短篇故事，由说书人阿木和配音演员们共同演绎，适合通勤和睡前收听。',
      list: [['《灯塔看守人》下', '信里提到的那个人，终于在暴风雨的夜里出现了。', 37],
        ['《灯塔看守人》上', '海岛上的老看守人收到了一封三十年前寄出的信。', 34],
        ['《会说话的旧收音机》', '外婆留下的收音机，每到午夜就会播放一段没人听过的节目。', 28],
        ['《第七站下车》', '一趟永远开不到终点的末班公交，乘客们各自藏着心事。', 31],
        ['《雪人邮局》', '一个关于冬天、信件和等待的温暖故事，送给所有想念远方的人。', 26]] },
    { id: 'p7', t: '地球漫游指南', host: '远方编辑部', cat: '休闲', freq: 14, off: 9, motif: 'globe', c: ['#1a2980', '#1f8fb8', '#7ee0d6'],
      desc: '跟着旅行作者和地理爱好者，去看冰川、沙漠、雨林，以及那些地图上不起眼的小镇。',
      list: [['第 28 站｜在冰岛追极光', '零下十五度的夜里守了四个小时，极光出现的那一刻一切都值得。', 54],
        ['第 27 站｜敦煌的沙与光', '鸣沙山的落日、莫高窟的壁画，以及一位守窟人三十年的故事。', 49],
        ['第 26 站｜云南的雨季', '雨季的菌子、赶集的马帮和被云雾包围的茶山。', 46],
        ['第 25 站｜一条河流的一生', '从雪山源头到入海口，跟着一条河走完三千公里。', 57],
        ['第 24 站｜小镇的火车站', '那些一天只停两趟车的小站，和站台上等车的人。', 39]] },
    { id: 'p8', t: '十分钟英语', host: '每日英语角', cat: '教育', freq: 1, off: 0, motif: 'bubble', c: ['#f27b13', '#f7b500', '#ffe8a3'],
      desc: '每天十分钟，用真实场景学地道表达。点餐、问路、开会、闲聊，学了马上就能用。',
      list: [['Day 245｜在咖啡店点单', 'Can I get a flat white? 学会点单时最常用的五个句型。', 11],
        ['Day 244｜礼貌地打断别人', 'Sorry to interrupt, but… 开会时如何插话又不失礼貌。', 10],
        ['Day 243｜描述天气', 'It’s pouring! 下雨、闷热和刮风天的地道说法。', 9],
        ['Day 242｜机场值机', 'Window or aisle? 值机、托运和安检的常用对话。', 12],
        ['Day 241｜表达感谢', '不止 Thank you：不同场合表达感谢的七种方式。', 10]] }
  ];
  const EPS = [];
  SHOWS.forEach((s, si) => {
    s.eps = s.list.map((e, i) => {
      const ep = { id: s.id + 'e' + i, show: s, t: e[0], d: e[1], dur: e[2] * 60 + (i * 37 + si * 11) % 60, age: s.off + i * s.freq, hr: 6 + (si * 5 + i * 3) % 13 };
      EPS.push(ep); return ep;
    });
  });
  const CATS = ['全部'].concat(SHOWS.map(s => s.cat).filter((c, i, a) => a.indexOf(c) === i));
  const epById = id => EPS.find(e => e.id === id) || null;
  const showById = id => SHOWS.find(s => s.id === id) || null;
  const sod = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const epTime = ep => Math.min(sod() - ep.age * DAY + ep.hr * 36e5, Date.now() - 40 * 60e3);
  function dateLabel(t) {
    const s = sod();
    if (t >= s) return '今天'; if (t >= s - DAY) return '昨天';
    if (t >= s - 6 * DAY) return Math.ceil((s - t) / DAY) + ' 天前';
    const d = new Date(t);
    return d.getFullYear() === new Date().getFullYear() ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : fmtDate(d, 'YYYY年M月D日');
  }
  const mins = sec => { const m = Math.max(1, Math.round(sec / 60)); return m >= 60 ? Math.floor(m / 60) + ' 小时 ' + (m % 60 ? m % 60 + ' 分钟' : '') : m + ' 分钟'; };
  const clock = sec => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const spd = v => (v === 1 ? '1' : String(v)) + '×';

  /* ---------------- 封面（自绘渐变） ---------------- */
  let gid = 0;
  const MOTIF = {
    moon: g => '<circle cx="68" cy="32" r="17" fill="#fff" opacity=".95"/><circle cx="76" cy="26" r="15" fill="url(#' + g + ')"/>' + [[18, 18, 1.2], [34, 30, .8], [26, 50, 1], [86, 56, .9], [52, 14, .7], [44, 44, .6]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fff" opacity=".8"/>').join(''),
    chip: () => '<rect x="46" y="14" width="38" height="38" rx="6" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><rect x="56" y="24" width="18" height="18" rx="3" fill="#fff" opacity=".85"/>' + [0, 1, 2, 3].map(i => '<path d="M' + (52 + i * 9) + ' 6v8M' + (52 + i * 9) + ' 52v8M38 ' + (20 + i * 9) + 'h8M84 ' + (20 + i * 9) + 'h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>').join(''),
    column: () => '<path d="M40 22 66 10 92 22Z" fill="#fff" opacity=".9"/><rect x="40" y="24" width="52" height="4" fill="#fff" opacity=".9"/>' + [0, 1, 2].map(i => '<rect x="' + (44 + i * 17) + '" y="30" width="7" height="30" rx="1" fill="#fff" opacity=".85"/>').join('') + '<rect x="38" y="60" width="56" height="5" fill="#fff" opacity=".9"/>',
    heart: () => '<path d="M66 58S42 44 42 28a12 12 0 0 1 24-3 12 12 0 0 1 24 3c0 16-24 30-24 30Z" fill="#fff" opacity=".92"/><path d="M54 30h6l3-6 4 12 3-6h6" fill="none" stroke="#e8577e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: () => [0, 1, 2, 3].map(i => '<rect x="' + (44 + i * 12) + '" y="' + (50 - i * 10) + '" width="8" height="' + (12 + i * 10) + '" rx="1.5" fill="#fff" opacity="' + (.55 + i * .12) + '"/>').join('') + '<path d="M42 40 56 30 66 34 88 12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 12h8v8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    book: () => '<path d="M66 22c-6-6-15-7-24-6v36c9-1 18 0 24 6 6-6 15-7 24-6V16c-9-1-18 0-24 6Z" fill="#fff" opacity=".92"/><path d="M66 22v36" stroke="#e0503a" stroke-width="1.6"/><path d="M48 26h12M48 32h12M48 38h10M72 26h12M72 32h12M72 38h10" stroke="#e0503a" stroke-width="1.4" opacity=".55"/>',
    globe: () => '<circle cx="66" cy="34" r="22" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><ellipse cx="66" cy="34" rx="10" ry="22" fill="none" stroke="#fff" stroke-width="2.2" opacity=".8"/><path d="M44 34h44M48 22h36M48 46h36" stroke="#fff" stroke-width="2" opacity=".75"/>',
    bubble: () => '<path d="M42 14h30a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H56l-8 7v-7h-6a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z" fill="#fff" opacity=".95"/><text x="57" y="32" font-size="12" font-weight="800" text-anchor="middle" fill="#f27b13" font-family="Helvetica,Arial,sans-serif">Hi</text><path d="M70 36h18a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-3v6l-7-6H70a5 5 0 0 1-5-5V41a5 5 0 0 1 5-5Z" fill="#fff" opacity=".6"/>'
  };
  function cover(s, size) {
    const g = 'mxpod' + (++gid), c = s.c;
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".6" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
      '<rect width="100" height="100" fill="url(#' + g + ')"/>' + MOTIF[s.motif](g) +
      '<text x="8" y="86" font-size="' + (s.t.length > 5 ? 10.5 : 12.5) + '" font-weight="800" fill="#fff" font-family="PingFang SC,Microsoft YaHei,sans-serif">' + esc(s.t) + '</text>' +
      '<text x="8" y="95" font-size="5" fill="#fff" opacity=".8" font-family="PingFang SC,Microsoft YaHei,sans-serif">' + esc(s.host) + '</text></svg>';
  }

  /* ---------------- 自绘小图标 ---------------- */
  const sv = (d, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 16 16">' + d + '</svg>';
  const ln = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const IC = {
    'play-circle': ln('M8 1.7a6.3 6.3 0 1 0 0 12.6A6.3 6.3 0 0 0 8 1.7Z') + '<path d="M6.5 5.3v5.4l4.3-2.7Z" fill="currentColor"/>',
    grid: '<g fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="1.2"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/></g>',
    'list-number': ln('M7 4h7M7 8h7M7 12h7') + '<text x="3" y="5.6" font-size="4.6" font-weight="700" text-anchor="middle" fill="currentColor">1</text><text x="3" y="9.6" font-size="4.6" font-weight="700" text-anchor="middle" fill="currentColor">2</text><text x="3" y="13.6" font-size="4.6" font-weight="700" text-anchor="middle" fill="currentColor">3</text>',
    bookmark: ln('M4 2.2h8v11.6l-4-2.9-4 2.9Z'),
    'bookmark-fill': '<path d="M4 2.2h8v11.6l-4-2.9-4 2.9Z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    shows: '<g fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.8" y="4.5" width="9.5" height="9.5" rx="1.8"/><path d="M4.5 2.4h8.1a1.8 1.8 0 0 1 1.8 1.8v8.1" stroke-linecap="round"/></g>',
    latest: ln('M2 3.5h12M2 8h12M2 12.5h7') + '<circle cx="12.5" cy="12.5" r="1.8" fill="currentColor"/>',
    back15: ln('M8 2.6a5.6 5.6 0 1 1-5.4 4.1', 1.25) + ln('M8.4 .9 6.6 2.6l1.8 1.7', 1.25) + '<text x="8" y="10.9" font-size="5.2" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">15</text>',
    fwd15: ln('M8 2.6a5.6 5.6 0 1 0 5.4 4.1', 1.25) + ln('M7.6 .9l1.8 1.7-1.8 1.7', 1.25) + '<text x="8" y="10.9" font-size="5.2" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">15</text>',
    check: ln('M3 8.5 6.4 12 13 4.5', 1.7),
    pod: '<circle cx="8" cy="6.6" r="1.9" fill="currentColor"/><path d="M7 9.6h2l-.4 4.8h-1.2Z" fill="currentColor"/>' + ln('M4.6 10.2a4.6 4.6 0 1 1 6.8 0M2.8 12.2a7 7 0 1 1 10.4 0', 1.3),
    plus: ln('M8 3v10M3 8h10', 1.6),
    ellipsis: '<circle cx="3.5" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="12.5" cy="8" r="1.3" fill="currentColor"/>'
  };
  const ic = (n, s) => IC[n] ? sv(IC[n], s) : NS.symSvg(n, s);

  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    const drop = ['自动填充', '开始听写…', '表情与符号'];
    m.items = m.items.filter(it => !(it && drop.includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  const VIEWS = [['listen', '立即收听', 'play-circle'], ['browse', '浏览', 'grid'], ['charts', '排行榜', 'list-number']];
  const LIB = [['shows', '节目', 'shows'], ['saved', '已存储', 'bookmark'], ['latest', '最新单集', 'latest']];
  const TITLES = { listen: '立即收听', browse: '浏览', charts: '排行榜', shows: '节目', saved: '已存储', latest: '最新单集' };

  NS.defineApp({
    id: 'podcasts', name: '播客', icon: 'podcasts', bundle: '播客.app', procName: 'Podcasts', keywords: 'podcasts 播客 电台 节目',
    titlebar: 'toolbar', sidebar: 210, w: 1040, h: 660, minW: 760, minH: 420, single: true,
    about: { version: '1.1.0', build: '4035.1.12' },
    menus(api, S) {
      const P = api.pod, has = !!(P && api.win), cur = has ? P.st.ep : null;
      const nav = (v, i) => ({ label: TITLES[v], key: '⌘' + (i + 1), checked: has && !P.nav.show && P.nav.view === v, disabled: !has, action: () => P.go(v) });
      const vol = d => () => S.set('volume', clamp(Math.round((S.settings.volume + d) * 100) / 100, 0, 1));
      return [
        { title: '文件', items: [{ label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: ['listen', 'browse', 'charts', 'shows', 'saved', 'latest'].map(nav).concat(['-', { label: '返回', key: '⌘[', disabled: !has || !P.nav.show, action: () => P.back() }]) },
        { title: '控制', items: [
          { label: cur && P.st.playing ? '暂停' : '播放', key: '空格', disabled: !has, action: () => P.toggle() },
          { label: '后退 15 秒', key: '⌘←', disabled: !cur, action: () => P.skip(-15) },
          { label: '前进 15 秒', key: '⌘→', disabled: !cur, action: () => P.skip(15) }, '-',
          { label: '播放速度', disabled: !has, sub: SPEEDS.map(v => ({ label: spd(v), checked: has && P.D.speed === v, action: () => P.setSpeed(v) })) },
          { label: '加快播放速度', key: '⇧⌘.', disabled: !has || P.D.speed >= 2, action: () => P.stepSpeed(1) },
          { label: '减慢播放速度', key: '⇧⌘,', disabled: !has || P.D.speed <= .5, action: () => P.stepSpeed(-1) }, '-',
          { label: '提高音量', key: '⌘↑', action: vol(.1) }, { label: '降低音量', key: '⌘↓', action: vol(-.1) }, '-',
          { label: '停止', key: '⌘.', disabled: !cur, action: () => P.stop() }
        ] },
        { title: '单集', items: [
          { label: cur && P.D.saved.includes(cur.id) ? '从“已存储”中移除' : '存储单集', disabled: !cur, action: () => P.toggleSaved(cur) },
          { label: cur && P.D.played[cur.id] ? '标记为未播放' : '标记为已播放', disabled: !cur, action: () => P.togglePlayed(cur) }, '-',
          { label: '前往节目', key: '⌘G', disabled: !cur, action: () => P.openShow(cur.show.id) }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let D = store.get('data', null);
      if (!D) D = { subs: ['p1', 'p2', 'p4', 'p6'], played: { p1e3: 1, p1e4: 1, p4e4: 1 }, pos: { p2e0: 1520, p6e1: 760 }, saved: ['p3e0', 'p7e1'], queue: [], speed: 1, cur: 'p2e0' };
      const save = OSSim.u.debounce(() => store.set('data', D), 300);
      const st = { ep: null, pos: 0, playing: false };
      const nav = { view: 'listen', show: null, q: '', cat: '全部' };
      const P = api.pod = { D, st, nav };
      if (D.cur && epById(D.cur)) { st.ep = epById(D.cur); st.pos = D.pos[D.cur] || 0; }

      api.toolbar.innerHTML = '<button class="mx-tbtn mx-pod-back" data-a="back" title="返回">' + NS.sym('nav-back') + '</button>' +
        '<div class="mx-pod-tr"><button class="mx-tbtn" data-a="b15" title="后退 15 秒">' + ic('back15', 19) + '</button><button class="mx-tbtn mx-pod-pp" data-a="play" title="播放">' + NS.sym('play') + '</button><button class="mx-tbtn" data-a="f15" title="前进 15 秒">' + ic('fwd15', 19) + '</button></div>' +
        '<span class="mx-spacer"></span><div class="mx-pod-lcd" data-wm-nodrag><div class="mx-pod-lcd-art"></div><div class="mx-pod-lcd-t"><b></b><span></span><div class="mx-pod-lcd-times"><em></em><em></em></div><div class="mx-pod-lcd-bar"><i></i><s></s></div></div></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn mx-pod-speed" data-a="speed" title="播放速度"></button><div class="mx-pod-vol" data-wm-nodrag>' + NS.sym('speaker') + '<div class="mx-pod-vs"></div></div><button class="mx-tbtn" data-a="queue" title="接下来播放">' + NS.sym('queue') + '</button>';
      body.innerHTML = '<div class="mx-sidebar mx-pod-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>' +
        '<div class="mx-sb-head">Apple 播客</div>' + VIEWS.map(r => '<div class="mx-sb-item" data-v="' + r[0] + '"><span class="mx-sym">' + ic(r[2]) + '</span><span class="mx-sb-label">' + r[1] + '</span></div>').join('') +
        '<div class="mx-sb-head">资料库</div>' + LIB.map(r => '<div class="mx-sb-item" data-v="' + r[0] + '"><span class="mx-sym">' + ic(r[2]) + '</span><span class="mx-sb-label">' + r[1] + '</span><span class="mx-sb-count"></span></div>').join('') +
        '</div><div class="mx-main mx-pod-main"><div class="mx-pod-scroll"></div></div>';
      const sb = body.querySelector('.mx-pod-sb'), main = body.querySelector('.mx-pod-scroll'), search = sb.querySelector('input'), tb = api.toolbar;
      const lcdBar = tb.querySelector('.mx-pod-lcd-bar');
      const volSlider = NS.ui.slider(tb.querySelector('.mx-pod-vs'), { value: S.settings.volume, onInput: v => { S.settings.volume = v; }, onChange: v => S.set('volume', v) });
      api.sub('setting:volume', v => volSlider.set(v));

      /* ---------- 状态工具 ---------- */
      const posOf = ep => st.ep === ep ? st.pos : (D.pos[ep.id] || 0);
      const subd = s => D.subs.includes(s.id);
      const unplayed = s => s.eps.filter(e => !D.played[e.id]).length;
      function pillHtml(ep) {
        const cur = st.ep === ep, p = posOf(ep), played = !!D.played[ep.id] && !(cur && p > 0);
        const icon = cur && st.playing ? NS.symSvg('pause', 10) : NS.symSvg('play', 10);
        if (played) return icon + '<span>已播放</span>';
        if (p > 0) return icon + '<span class="mx-pod-prog"><i style="width:' + (p / ep.dur * 100).toFixed(1) + '%"></i></span><span>剩余 ' + mins(ep.dur - p) + '</span>';
        return icon + '<span>' + mins(ep.dur) + '</span>';
      }
      function epRow(ep, art) {
        const fresh = !D.played[ep.id] && !(D.pos[ep.id] > 0) && ep.age <= 7;
        return '<div class="mx-pod-ep' + (st.ep === ep ? ' mx-pod-cur' : '') + '" data-ep="' + ep.id + '">' + (art ? '<div class="mx-pod-ep-art" data-show="' + ep.show.id + '">' + cover(ep.show, 64) + '</div>' : '') +
          '<div class="mx-pod-ep-m"><span class="mx-pod-ep-date">' + (fresh ? '<i class="mx-pod-dot"></i>' : '') + dateLabel(epTime(ep)) + (art ? ' · ' + esc(ep.show.t) : '') + (D.saved.includes(ep.id) ? '<span class="mx-pod-bm">' + ic('bookmark-fill', 10) + '</span>' : '') + '</span>' +
          '<b>' + esc(ep.t) + '</b><p>' + esc(ep.d) + '</p><button class="mx-pod-pill" data-play="' + ep.id + '">' + pillHtml(ep) + '</button></div>' +
          '<button class="mx-pod-more" data-more="' + ep.id + '" title="更多">' + ic('ellipsis') + '</button></div>';
      }
      const showCard = s => '<div class="mx-pod-card" data-show="' + s.id + '"><div class="mx-pod-art">' + cover(s, 180) + '</div><b>' + esc(s.t) + '</b><span>' + (subd(s) && unplayed(s) ? unplayed(s) + ' 集未播放' : esc(s.cat)) + '</span></div>';
      const empty = (t, sub, btn) => '<div class="mx-pod-empty">' + ic('play-circle', 44) + '<b>' + t + '</b><span>' + sub + '</span>' + (btn ? '<button class="mx-btn mx-large" data-nav="browse">' + btn + '</button>' : '') + '</div>';
      function upNext() {
        return D.subs.map(showById).filter(Boolean).map(s => {
          const prog = s.eps.find(e => (D.pos[e.id] || 0) > 0 && !D.played[e.id]);
          return prog || s.eps.find(e => !D.played[e.id]);
        }).filter(Boolean).sort((a, b) => ((D.pos[b.id] > 0) - (D.pos[a.id] > 0)) || epTime(b) - epTime(a));
      }

      /* ---------- 页面 ---------- */
      function render() {
        sb.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('mx-sel', !nav.show && !nav.q && x.dataset.v === nav.view));
        sb.querySelector('[data-v="shows"] .mx-sb-count').textContent = D.subs.length || '';
        sb.querySelector('[data-v="saved"] .mx-sb-count').textContent = D.saved.length || '';
        tb.querySelector('.mx-pod-back').style.visibility = nav.show ? 'visible' : 'hidden';
        let html = '';
        if (nav.show) html = detail(showById(nav.show));
        else if (nav.q) html = results();
        else if (nav.view === 'listen') {
          const un = upNext();
          html = '<h1 class="mx-pod-h">立即收听</h1><h2 class="mx-pod-h2">接下来播放</h2>' + (un.length ? '<div class="mx-pod-unrow">' + un.map(ep => {
            const p = D.pos[ep.id] || 0;
            return '<div class="mx-pod-un" data-show="' + ep.show.id + '" data-cep="' + ep.id + '" style="--a:' + ep.show.c[0] + ';--b:' + ep.show.c[1] + '"><div class="mx-pod-un-art">' + cover(ep.show, 96) + '</div><div class="mx-pod-un-i"><span>' + (p > 0 ? '继续播放' : '新单集 · ' + dateLabel(epTime(ep))) + '</span><b>' + esc(ep.t) + '</b><em>' + esc(ep.show.t) + '</em>' +
              '<div class="mx-pod-unp" data-ep="' + ep.id + '"><button class="mx-pod-pill mx-pod-pill-w" data-play="' + ep.id + '">' + pillHtml(ep) + '</button></div></div></div>';
          }).join('') + '</div>' : '<div class="mx-pod-note">订阅节目后，新单集会出现在这里。</div>') +
            '<h2 class="mx-pod-h2">你可能会喜欢</h2><div class="mx-pod-grid">' + SHOWS.filter(s => !subd(s)).concat(SHOWS.filter(subd)).slice(0, 6).map(showCard).join('') + '</div>';
        } else if (nav.view === 'browse') {
          const list = SHOWS.filter(s => nav.cat === '全部' || s.cat === nav.cat);
          html = '<h1 class="mx-pod-h">浏览</h1><div class="mx-pod-hero">' + [SHOWS[6], SHOWS[2]].map(s => '<div class="mx-pod-hcard" data-show="' + s.id + '" style="--a:' + s.c[0] + ';--b:' + s.c[1] + '"><div class="mx-pod-hcard-t"><span>编辑推荐</span><b>' + esc(s.t) + '</b><em>' + esc(s.desc) + '</em></div><div class="mx-pod-hcard-art">' + cover(s, 120) + '</div></div>').join('') + '</div>' +
            '<div class="mx-pod-cats">' + CATS.map(c => '<button class="' + (c === nav.cat ? 'mx-on' : '') + '" data-cat="' + c + '">' + c + '</button>').join('') + '</div>' +
            '<h2 class="mx-pod-h2">' + (nav.cat === '全部' ? '新鲜好听' : esc(nav.cat)) + '</h2><div class="mx-pod-grid">' + list.map(showCard).join('') + '</div>';
        } else if (nav.view === 'charts') {
          const top = ['p4', 'p1', 'p6', 'p2', 'p8', 'p5', 'p3', 'p7'].map(showById);
          const topEps = ['p6e0', 'p4e0', 'p1e0', 'p2e1', 'p5e0', 'p8e0', 'p3e0', 'p7e0', 'p4e1', 'p6e1'].map(epById);
          html = '<h1 class="mx-pod-h">排行榜</h1><div class="mx-pod-charts"><div><h2 class="mx-pod-h2">热门节目</h2>' + top.map((s, i) => '<div class="mx-pod-rank" data-show="' + s.id + '"><em>' + (i + 1) + '</em><div class="mx-pod-rank-art">' + cover(s, 48) + '</div><div><b>' + esc(s.t) + '</b><span>' + esc(s.cat) + '</span></div></div>').join('') + '</div>' +
            '<div><h2 class="mx-pod-h2">热门单集</h2>' + topEps.map((e, i) => '<div class="mx-pod-rank mx-pod-rank-ep" data-play="' + e.id + '"><em>' + (i + 1) + '</em><div class="mx-pod-rank-art">' + cover(e.show, 48) + '</div><div><b>' + esc(e.t) + '</b><span>' + esc(e.show.t) + ' · ' + mins(e.dur) + '</span></div></div>').join('') + '</div></div>';
        } else if (nav.view === 'shows') {
          const list = D.subs.map(showById).filter(Boolean);
          html = '<h1 class="mx-pod-h">节目</h1>' + (list.length ? '<div class="mx-pod-grid">' + list.map(showCard).join('') + '</div>' : empty('没有节目', '你订阅的节目会显示在这里。', '浏览节目'));
        } else if (nav.view === 'saved') {
          const list = D.saved.map(epById).filter(Boolean);
          html = '<h1 class="mx-pod-h">已存储</h1>' + (list.length ? '<div class="mx-pod-eps">' + list.map(e => epRow(e, true)).join('') + '</div>' : empty('没有存储的单集', '在单集的“更多”菜单中选取“存储单集”，它就会显示在这里。'));
        } else if (nav.view === 'latest') {
          const list = EPS.filter(e => D.subs.includes(e.show.id) && e.age <= 30).sort((a, b) => epTime(b) - epTime(a));
          html = '<h1 class="mx-pod-h">最新单集</h1>' + (list.length ? '<div class="mx-pod-eps">' + list.map(e => epRow(e, true)).join('') + '</div>' : empty('没有新单集', '订阅节目后，最近 30 天发布的单集会显示在这里。', '浏览节目'));
        }
        main.innerHTML = html;
        api.refreshMenus();
      }
      function detail(s) {
        const latest = s.eps[0];
        return '<div class="mx-pod-dh" style="--a:' + s.c[0] + ';--b:' + s.c[1] + '"><div class="mx-pod-dh-art">' + cover(s, 200) + '</div><div class="mx-pod-dh-i"><b>' + esc(s.t) + '</b><span class="mx-pod-host">' + esc(s.host) + '</span>' +
          '<span class="mx-pod-meta">' + esc(s.cat) + ' · ' + (s.freq === 1 ? '每日更新' : s.freq === 7 ? '每周更新' : '每两周更新') + '</span><p>' + esc(s.desc) + '</p>' +
          '<div class="mx-pod-dh-btns"><button class="mx-pod-btn mx-pod-btn-p" data-play="' + latest.id + '">' + (st.ep === latest && st.playing ? NS.symSvg('pause', 11) + ' 暂停' : NS.symSvg('play', 11) + ' 最新单集') + '</button>' +
          '<button class="mx-pod-btn' + (subd(s) ? ' mx-pod-btn-on' : '') + '" data-sub="' + s.id + '">' + (subd(s) ? ic('check', 12) + ' 已订阅' : ic('plus', 12) + ' 订阅') + '</button>' +
          '<button class="mx-pod-btn mx-pod-btn-i" data-smore="' + s.id + '" title="更多">' + ic('ellipsis') + '</button></div></div></div>' +
          '<h2 class="mx-pod-h2">单集 <span class="mx-pod-cnt">' + s.eps.length + ' 集 · ' + unplayed(s) + ' 集未播放</span></h2><div class="mx-pod-eps">' + s.eps.map(e => epRow(e, false)).join('') + '</div>';
      }
      function results() {
        const q = nav.q.toLowerCase(), hit = x => x.toLowerCase().indexOf(q) >= 0;
        const ss = SHOWS.filter(s => hit(s.t) || hit(s.host) || hit(s.cat)), es = EPS.filter(e => hit(e.t) || hit(e.d));
        return '<h1 class="mx-pod-h">“' + esc(nav.q) + '”的搜索结果</h1>' + (ss.length ? '<h2 class="mx-pod-h2">节目</h2><div class="mx-pod-grid">' + ss.map(showCard).join('') + '</div>' : '') +
          (es.length ? '<h2 class="mx-pod-h2">单集</h2><div class="mx-pod-eps">' + es.map(e => epRow(e, true)).join('') + '</div>' : '') +
          (ss.length || es.length ? '' : '<div class="mx-pod-note mx-pod-nores">没有结果<br><span>请尝试新的搜索。</span></div>');
      }

      /* ---------- 播放器 ---------- */
      function paintLcd() {
        const ep = st.ep;
        tb.querySelector('.mx-pod-lcd').classList.toggle('mx-pod-idle', !ep);
        tb.querySelector('.mx-pod-lcd-art').innerHTML = ep ? cover(ep.show, 40) : '<span class="mx-pod-logo">' + ic('pod', 20) + '</span>';
        tb.querySelector('.mx-pod-lcd-t b').textContent = ep ? ep.t : '';
        tb.querySelector('.mx-pod-lcd-t span').textContent = ep ? ep.show.t + ' — ' + dateLabel(epTime(ep)) : '';
        paintProg();
        const pp = tb.querySelector('.mx-pod-pp');
        pp.innerHTML = NS.sym(st.playing ? 'pause' : 'play'); pp.title = st.playing ? '暂停' : '播放';
        const sp = tb.querySelector('.mx-pod-speed');
        sp.textContent = spd(D.speed); sp.classList.toggle('mx-pod-on', D.speed !== 1);
        tb.querySelector('[data-a="b15"]').disabled = !ep; tb.querySelector('[data-a="f15"]').disabled = !ep;
      }
      function paintProg() {
        const ep = st.ep; if (!ep) return;
        const r = clamp(st.pos / ep.dur, 0, 1) * 100 + '%';
        lcdBar.querySelector('i').style.width = r; lcdBar.querySelector('s').style.left = r;
        const t = tb.querySelectorAll('.mx-pod-lcd-times em');
        t[0].textContent = clock(st.pos); t[1].textContent = '-' + clock(ep.dur - st.pos);
      }
      function paintRows() { if (st.ep) main.querySelectorAll('[data-ep="' + st.ep.id + '"] .mx-pod-pill').forEach(b => { b.innerHTML = pillHtml(st.ep); }); }
      function persist() { if (st.ep) { D.pos[st.ep.id] = Math.floor(st.pos); D.cur = st.ep.id; } save(); }
      function changed() { persist(); paintLcd(); render(); }
      function unload() { st.ep = null; st.pos = 0; st.playing = false; D.cur = null; }
      P.play = function (ep) {
        if (!ep) return;
        if (st.ep === ep) { st.playing = !st.playing; changed(); return; }
        if (st.ep) D.pos[st.ep.id] = Math.floor(st.pos);
        st.ep = ep; st.pos = D.pos[ep.id] || 0;
        if (D.played[ep.id]) { delete D.played[ep.id]; st.pos = 0; }
        D.queue = D.queue.filter(id => id !== ep.id);
        st.playing = true; changed();
      };
      P.toggle = function () {
        if (!st.ep) { P.play(upNext()[0] || EPS[0]); return; }
        st.playing = !st.playing; changed();
      };
      P.stop = function () { if (!st.ep) return; persist(); unload(); save(); paintLcd(); render(); };
      P.seek = function (sec, live) {
        if (!st.ep) return;
        st.pos = clamp(sec, 0, st.ep.dur - 1); D.pos[st.ep.id] = Math.floor(st.pos);
        paintProg(); if (live) return;   // 拖动中只移动进度条，松手再刷新列表、写存储
        paintRows(); save();
      };
      P.skip = d => P.seek(st.pos + d);
      P.setSpeed = v => { D.speed = v; save(); paintLcd(); api.refreshMenus(); };
      P.stepSpeed = d => P.setSpeed(SPEEDS[clamp(SPEEDS.indexOf(D.speed) + d, 0, SPEEDS.length - 1)]);
      function finish() {
        const ep = st.ep;
        D.played[ep.id] = 1; delete D.pos[ep.id];
        unload();
        const next = D.queue.map(epById).filter(Boolean)[0];
        if (next) { P.play(next); return; }
        save(); paintLcd(); render();
      }
      P.togglePlayed = function (ep) {
        if (!ep) return;
        if (D.played[ep.id]) delete D.played[ep.id];
        else { D.played[ep.id] = 1; delete D.pos[ep.id]; if (st.ep === ep) unload(); }
        save(); paintLcd(); render();
      };
      P.toggleSaved = function (ep) {
        if (!ep) return;
        const i = D.saved.indexOf(ep.id);
        if (i >= 0) D.saved.splice(i, 1); else D.saved.unshift(ep.id);
        save(); render();
      };
      P.toggleSub = function (sid) { const i = D.subs.indexOf(sid); if (i >= 0) D.subs.splice(i, 1); else D.subs.push(sid); save(); render(); };
      P.markAll = function (s, v) {
        s.eps.forEach(e => { if (v) { D.played[e.id] = 1; delete D.pos[e.id]; } else delete D.played[e.id]; });
        if (v && st.ep && st.ep.show === s) unload();
        save(); paintLcd(); render();
      };
      P.queueAdd = function (ep, front) { D.queue = D.queue.filter(id => id !== ep.id); if (front) D.queue.unshift(ep.id); else D.queue.push(ep.id); save(); };
      P.go = v => { nav.view = v; nav.show = null; nav.q = ''; search.value = ''; render(); main.scrollTop = 0; };
      P.openShow = sid => { nav.show = sid; render(); main.scrollTop = 0; };
      P.back = () => { if (!nav.show) return; nav.show = null; render(); };

      function epMenu(ep) {
        const cur = st.ep === ep;
        return [
          { label: cur && st.playing ? '暂停' : '播放', action: () => P.play(ep) },
          { label: '下一个播放', disabled: cur, action: () => P.queueAdd(ep, true) },
          { label: '稍后播放', disabled: cur, action: () => P.queueAdd(ep, false) }, '-',
          { label: D.played[ep.id] ? '标记为未播放' : '标记为已播放', action: () => P.togglePlayed(ep) },
          { label: D.saved.includes(ep.id) ? '从“已存储”中移除' : '存储单集', action: () => P.toggleSaved(ep) }, '-',
          { label: '前往节目', disabled: nav.show === ep.show.id, action: () => P.openShow(ep.show.id) },
          { label: '拷贝单集标题', action: () => S.setTextClip && S.setTextClip(ep.show.t + '：' + ep.t) }
        ];
      }
      function showMenu(s) {
        return [
          { label: '前往节目', disabled: nav.show === s.id, action: () => P.openShow(s.id) },
          { label: '播放最新单集', action: () => P.play(s.eps[0]) }, '-',
          { label: subd(s) ? '取消订阅' : '订阅', action: () => P.toggleSub(s.id) }, '-',
          { label: '将所有单集标记为已播放', disabled: !unplayed(s), action: () => P.markAll(s, true) },
          { label: '将所有单集标记为未播放', disabled: unplayed(s) === s.eps.length, action: () => P.markAll(s, false) }
        ];
      }
      const at = e => { const r = S.el.pop.getBoundingClientRect(), k = S.ctx.screen.scale || 1; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };

      /* ---------- 事件 ---------- */
      tb.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'back') P.back();
        else if (a === 'play') P.toggle();
        else if (a === 'b15') P.skip(-15);
        else if (a === 'f15') P.skip(15);
        else if (a === 'speed') api.menu([{ header: '播放速度' }].concat(SPEEDS.map(v => ({ label: spd(v), checked: D.speed === v, action: () => P.setSpeed(v) }))), { anchor: b, side: 'bottom', align: 'center', gap: 2 });
        else if (a === 'queue') {
          const q = D.queue.map(epById).filter(Boolean);
          api.menu([{ header: '接下来播放' }].concat(q.length ? q.map(ep => ({ label: ep.t + ' — ' + ep.show.t, action: () => P.play(ep) })).concat(['-', { label: '清除“接下来播放”', action: () => { D.queue = []; save(); } }]) : [{ label: '没有接下来播放的单集', disabled: true }]), { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        }
      });
      let barR = null;
      const ratioAt = e => { const r = barR || lcdBar.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
      OSSim.u.drag(lcdBar, {
        start: e => { if (!st.ep) return false; barR = lcdBar.getBoundingClientRect(); try { lcdBar.setPointerCapture(e.pointerId); } catch (er) {} lcdBar.classList.add('mx-pod-drag'); P.seek(ratioAt(e) * st.ep.dur, true); },
        move: e => { if (st.ep) P.seek(ratioAt(e) * st.ep.dur, true); },
        end: () => { lcdBar.classList.remove('mx-pod-drag'); if (st.ep) P.seek(st.pos); barR = null; }
      });
      main.addEventListener('click', e => {
        const t = e.target;
        const pl = t.closest('[data-play]'); if (pl) { P.play(epById(pl.dataset.play)); return; }
        const mo = t.closest('[data-more]'); if (mo) { api.menu(epMenu(epById(mo.dataset.more)), { anchor: mo, side: 'bottom', align: 'end', gap: 2 }); return; }
        const sm = t.closest('[data-smore]'); if (sm) { api.menu(showMenu(showById(sm.dataset.smore)), { anchor: sm, side: 'bottom', align: 'start', gap: 2 }); return; }
        const su = t.closest('[data-sub]'); if (su) { P.toggleSub(su.dataset.sub); return; }
        const ca = t.closest('[data-cat]'); if (ca) { nav.cat = ca.dataset.cat; render(); return; }
        const nv = t.closest('[data-nav]'); if (nv) { P.go(nv.dataset.nav); return; }
        const sh = t.closest('[data-show]'); if (sh) { P.openShow(sh.dataset.show); return; }
        const row = t.closest('.mx-pod-ep'); if (row) { main.querySelectorAll('.mx-pod-ep.mx-sel').forEach(x => x.classList.remove('mx-sel')); row.classList.add('mx-sel'); }
      });
      main.addEventListener('dblclick', e => { const row = e.target.closest('.mx-pod-ep'); if (row && !e.target.closest('button,[data-show]')) P.play(epById(row.dataset.ep)); });
      main.addEventListener('contextmenu', e => {
        const el = e.target.closest('.mx-pod-ep,[data-cep],[data-show]'); if (!el) return;
        e.preventDefault();
        const id = el.dataset.ep || el.dataset.cep;
        api.menu(id ? epMenu(epById(id)) : showMenu(showById(el.dataset.show)), at(e));
      });
      sb.addEventListener('click', e => { const it = e.target.closest('[data-v]'); if (it) P.go(it.dataset.v); });
      search.addEventListener('input', () => { nav.q = search.value.trim(); nav.show = null; render(); main.scrollTop = 0; });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; nav.q = ''; render(); } });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || e.metaKey || e.ctrlKey || e.altKey || NS.ui.menuOpen()) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
        if (e.key === ' ') { e.preventDefault(); P.toggle(); }
      });

      /* 进度按时间推进：每 250ms 前进 0.25 秒 × 倍速 */
      let ticks = 0;
      api.interval(() => {
        if (!st.playing || !st.ep) return;
        st.pos += .25 * D.speed;
        if (st.pos >= st.ep.dur) { finish(); return; }
        paintProg();
        if (++ticks % 4 === 0) paintRows();
        if (ticks % 20 === 0) { D.pos[st.ep.id] = Math.floor(st.pos); store.set('data', D); }
      }, 250);
      api.cleanup(() => { persist(); save.flush(); });
      paintLcd(); render();
    }
  });
})();
