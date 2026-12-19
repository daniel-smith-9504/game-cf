/* ===========================================================
   macOS 应用 · 股市
   侧栏：搜索（可添加新股票）、"我的自选"列表（代码/名称、迷你走势、价格、涨跌胶囊——点胶囊切换 涨跌幅/涨跌额/市值）、右键移除/上移/下移
   主区：大走势图（1天…全部，悬停十字线看价格日期，按住拖动看区间涨跌）、数据格、公司简介、热门新闻（点开看文章）
   数据全部虚构、确定性生成（按代码 + 交易日做种子）；价格每 3 秒小幅跳动；"显示"菜单可切换红涨绿跌 / 绿涨红跌
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp } = OSSim.u;

  /* ---------------- 工具 ---------------- */
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  /* mulberry32（公有领域算法），均值无偏，走势不会系统性下滑 */
  const rng = seed => { let a = hash(seed) || 7; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const gauss = r => (r() + r() + r() + r() - 2) * 0.866;
  const fmt = (n, d) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  const big = v => v >= 1e12 ? fmt(v / 1e12) + '万亿' : v >= 1e8 ? fmt(v / 1e8) + '亿' : v >= 1e4 ? fmt(v / 1e4) + '万' : fmt(v, 0);
  const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const md = d => (d.getMonth() + 1) + '月' + d.getDate() + '日';
  const ymd = d => d.getFullYear() + '年' + md(d);
  const hm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');

  /* ---------------- 股票表（公司全部虚构；指数为常见指数，点位为示例） ----------------
     [代码, 名称, 参考价, 交易所, 行业, 简介, 是否指数, 总股本(亿)] */
  const ALL = [
    ['000001.SS', '上证指数', 3368.07, '上海', '指数', '上海证券交易所综合股价指数，反映上海证券交易所上市股票价格的整体变动情况。', 1],
    ['399001.SZ', '深证成指', 10862.15, '深圳', '指数', '深圳证券交易所成份股价指数，由深市规模大、流动性好的股票组成。', 1],
    ['399006.SZ', '创业板指', 2236.48, '深圳', '指数', '反映创业板市场中规模大、流动性好的成长型企业整体表现。', 1],
    ['HSI', '恒生指数', 20385.41, '香港', '指数', '香港股市最具代表性的指数之一，涵盖香港交易所市值最大的一批公司。', 1],
    ['DJI', '道琼斯工业平均指数', 43870.35, '纽约', '指数', '美国历史最悠久的股价指数之一，由 30 家大型公司组成。', 1],
    ['IXIC', '纳斯达克综合指数', 19016.87, '纽约', '指数', '涵盖在纳斯达克交易所上市的所有股票，科技公司权重较高。', 1],
    ['GSPC', '标普 500 指数', 5948.71, '纽约', '指数', '由美国 500 家大型上市公司组成，被视为美国股市的整体风向标。', 1],
    ['N225', '日经 225 指数', 38283.85, '东京', '指数', '东京证券交易所 225 家代表性公司的价格加权指数。', 1],
    ['XHKJ', '星河科技', 186.42, '深圳', '科技', '星河科技是一家专注于云计算、人工智能芯片和智能终端的科技公司，产品覆盖数据中心、个人电脑与可穿戴设备。', 0, 52],
    ['YSDZ', '远山电子', 42.18, '深圳', '电子元件', '远山电子主要生产显示面板驱动芯片与精密连接器，是多家终端厂商的核心供应商。', 0, 38],
    ['YFQC', '云帆汽车', 97.60, '上海', '汽车', '云帆汽车是一家新能源汽车制造商，主营纯电动轿车与 SUV，并自研电驱与智能驾驶系统。', 0, 71],
    ['QHSP', '青禾食品', 23.37, '上海', '食品饮料', '青禾食品以谷物早餐、即食燕麦和植物饮品为主业，销售网络覆盖全国两千多个县市。', 0, 24],
    ['JLNY', '鲸落能源', 15.82, '上海', '新能源', '鲸落能源从事海上风电场的投资、建设与运营，同时布局储能电站业务。', 0, 140],
    ['CGYY', '晨光医药', 61.05, '深圳', '医药', '晨光医药是一家创新药企业，研发管线聚焦肿瘤、自身免疫和代谢类疾病。', 0, 31],
    ['BCBD', '北辰半导体', 128.90, '上海', '半导体', '北辰半导体提供晶圆代工与先进封装服务，在功率器件领域拥有领先的市场份额。', 0, 46],
    ['HOWL', '海鸥物流', 33.61, '深圳', '物流', '海鸥物流提供跨境快递、仓储与供应链服务，在全球拥有 120 多个转运中心。', 0, 55],
    ['MSYL', '木森园林', 8.77, '深圳', '建筑', '木森园林从事城市园林绿化工程设计与施工，近年拓展生态修复业务。', 0, 18],
    ['TXHK', '天行航空', 12.46, '上海', '航空', '天行航空是一家以国内干线为主、逐步拓展国际航线的航空公司，机队规模超过 200 架。', 0, 160],
    ['NFRY', '南风乳业', 27.94, '上海', '食品饮料', '南风乳业拥有自有牧场和低温乳品生产线，主打鲜奶、酸奶和奶酪产品。', 0, 33],
    ['QSYH', '青松银行', 6.38, '上海', '银行', '青松银行是一家全国性股份制商业银行，零售与小微金融业务增长较快。', 0, 410],
    ['BLJD', '白鹭酒店', 19.25, '深圳', '酒店旅游', '白鹭酒店经营中高端连锁酒店品牌，门店主要分布在一二线城市和热门旅游目的地。', 0, 27],
    ['JGTX', '极光通信', 54.70, '深圳', '通信设备', '极光通信生产光模块与无线基站设备，客户包括国内外主要电信运营商。', 0, 44]
  ];
  const DEF_LIST = ['000001.SS', '399001.SZ', 'HSI', 'XHKJ', 'YSDZ', 'YFQC', 'QHSP', 'JLNY', 'CGYY', 'BCBD'];
  const RANGES = [['1D', '1天'], ['1W', '1周'], ['1M', '1个月'], ['3M', '3个月'], ['6M', '6个月'], ['YTD', '年初至今'], ['1Y', '1年'], ['2Y', '2年'], ['5Y', '5年'], ['10Y', '10年'], ['ALL', '全部']];
  const MODES = ['涨跌幅', '涨跌额', '市值'];

  /* ---------------- 新闻（虚构） [来源, 标题, 几分钟前, 配色, 相关代码, 正文段落] ---------------- */
  const NEWS = [
    ['晨星财经', '星河科技发布新一代 AI 芯片，盘中股价一度涨超 4%', 38, ['#1d3557', '#457b9d'], ['XHKJ', 'BCBD'], [
      '星河科技今日在年度开发者大会上发布了新一代人工智能加速芯片“天枢 3”。公司表示，新芯片在同等功耗下的训练性能较上一代提升约 2.4 倍，并将于明年第一季度开始向数据中心客户供货。',
      '受消息带动，星河科技股价早盘快速拉升，盘中一度上涨超过 4%，成交额明显放大。为其提供先进封装服务的北辰半导体同步走强。',
      '多位分析师认为，新品发布有望巩固公司在国产算力市场的地位，但也提醒，芯片量产节奏和下游客户的采购意愿仍有待观察。']],
    ['南方财讯', '新能源车 11 月销量预期上调，云帆汽车获多家机构增持', 95, ['#2a9d8f', '#264653'], ['YFQC', 'JLNY'], [
      '据行业协会最新发布的周度数据，11 月前两周新能源乘用车零售量同比增长约 35%，多家券商随即上调了全年销量预期。',
      '云帆汽车三季度报告显示，公司单季交付量创下新高，毛利率环比提升 1.8 个百分点。最新披露的持仓数据显示，已有六家机构在三季度增持了该公司股份。',
      '业内人士表示，年底购车需求集中释放叠加新车型密集上市，四季度通常是新能源车企的销售旺季。']],
    ['第一经济', '半导体板块持续走强，北辰半导体股价创年内新高', 160, ['#6d597a', '#355070'], ['BCBD', 'YSDZ', 'XHKJ'], [
      '半导体板块本周延续强势，板块指数累计上涨超过 6%。龙头公司北辰半导体股价连续三个交易日上涨，盘中创下年内新高。',
      '公司此前公告称，新建的 12 英寸功率器件产线已进入试产阶段，预计明年中期实现满产。远山电子等上游企业也受到资金关注。',
      '分析人士指出，消费电子需求回暖与汽车电子渗透率提升，是推动本轮行情的主要因素。']],
    ['蓝鲸科技', '消费复苏信号显现，食品饮料板块走势分化', 260, ['#e76f51', '#f4a261'], ['QHSP', 'NFRY'], [
      '最新公布的社会消费品零售数据好于市场预期，但食品饮料板块内部表现分化：以早餐谷物和植物饮品为主的青禾食品小幅下跌，乳制品企业南风乳业则上涨近 2%。',
      '有观点认为，市场正在从“全面复苏”的预期转向对公司个体盈利质量的关注，渠道库存和原材料成本成为投资者讨论的焦点。',
      '青禾食品管理层在业绩说明会上表示，公司将继续推进低糖新品和县域渠道下沉。']],
    ['晨星财经', '三大指数集体收涨，沪市成交额重回五千亿元上方', 420, ['#bc4749', '#6a994e'], ['000001.SS', '399001.SZ', '399006.SZ'], [
      '今日 A 股三大指数集体收涨，上证指数涨 0.62%，深证成指涨 0.85%，创业板指涨 1.12%。沪市成交额重回五千亿元上方，两市超过三千只个股上涨。',
      '板块方面，半导体、通信设备和新能源车涨幅居前，银行、煤炭板块小幅回调。',
      '市场人士表示，近期成交量温和放大，显示市场情绪有所回暖，但仍需关注外部环境变化带来的扰动。']],
    ['环球市场观察', '隔夜美股：科技股领涨，纳指创收盘新高', 610, ['#0b132b', '#3a506b'], ['IXIC', 'GSPC', 'DJI'], [
      '隔夜美股三大指数涨跌不一。纳斯达克综合指数上涨 1.1%，创下收盘历史新高；标普 500 指数上涨 0.4%，道琼斯工业平均指数基本持平。',
      '大型科技股普遍走强，芯片股表现尤为突出。投资者正在等待本周晚些时候公布的通胀数据，以判断利率前景。',
      '欧洲主要股指小幅收高，亚太市场今早开盘多数上涨。']],
    ['航空观察', '冬季航班计划公布，天行航空新增 12 条国际航线', 780, ['#4361ee', '#4cc9f0'], ['TXHK', 'HOWL', 'BLJD'], [
      '民航冬春航季今日起执行。天行航空宣布新增 12 条国际及地区航线，覆盖东南亚、中东和欧洲的多个热门城市，国际航班量较去年同期增长约 40%。',
      '随着出境游需求持续恢复，航空、酒店和跨境物流板块近期受到市场关注。白鹭酒店表示，其在海外热门目的地的合作门店预订量明显上升。',
      '不过，燃油价格波动和汇率变化仍可能影响航空公司的盈利表现。']],
    ['医药前沿', '晨光医药创新药获批上市，研发管线进入收获期', 1030, ['#7b2cbf', '#e0aaff'], ['CGYY'], [
      '晨光医药公告称，公司自主研发的一款治疗类风湿关节炎的口服创新药获得上市批准，这是公司今年第二款获批的创新药。',
      '公司目前有 14 个在研项目处于临床阶段，其中 3 个进入三期临床。管理层预计，明后两年将迎来新药集中获批期。',
      '受此消息影响，晨光医药股价早盘一度上涨 3%，随后涨幅有所收窄。']]
  ];
  const ago = m => m < 60 ? m + ' 分钟前' : Math.floor(m / 60) + ' 小时前';
  let gid = 0;
  function newsArt(n, cls) {
    const r = rng(n[1]), g = 'stkn' + (++gid);
    let y = 60, d = 'M0 ' + y;
    for (let x = 8; x <= 200; x += 8) { y = clamp(y + (r() - 0.52) * 22, 14, 96); d += 'L' + x + ' ' + y.toFixed(1); }
    return '<div class="stk-nimg' + (cls ? ' ' + cls : '') + '"><svg viewBox="0 0 200 110" preserveAspectRatio="none"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + n[3][0] + '"/><stop offset="1" stop-color="' + n[3][1] + '"/></linearGradient></defs>' +
      '<rect width="200" height="110" fill="url(#' + g + ')"/>' + [30, 55, 80].map(v => '<line x1="0" x2="200" y1="' + v + '" y2="' + v + '" stroke="rgba(255,255,255,.12)"/>').join('') +
      '<path d="' + d + 'L200 110L0 110Z" fill="rgba(255,255,255,.14)"/><path d="' + d + '" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg></div>';
  }

  /* ---------------- 交易日与行情 ---------------- */
  /* 当前交易日：周末取上周五；工作日 9:30 之前取前一个交易日。n = 当天分时已有的点数（9:30–11:30、13:00–15:00，每 5 分钟一点，共 49 点） */
  function sessionInfo() {
    const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    const wk = x => x.getDay() > 0 && x.getDay() < 6;
    const today = wk(d) && m >= 570;
    if (!today) { do d.setDate(d.getDate() - 1); while (!wk(d)); }
    let n = 49;
    if (today && m < 900) n = m <= 690 ? Math.floor((m - 570) / 5) + 1 : m < 780 ? 25 : 25 + Math.floor((m - 780) / 5);
    n = clamp(n, 2, 49);
    const open = today && ((m >= 570 && m < 690) || (m >= 780 && m < 900));
    return { day: d, key: d.toDateString(), n, open, today };
  }
  const slotMin = i => i <= 24 ? 570 + i * 5 : 780 + (i - 24) * 5;
  /* 布朗桥：a → b，n 点，vol = 每步相对波动 */
  function bridge(seed, n, a, b, vol) {
    const r = rng(seed), w = [0];
    for (let i = 1; i < n; i++) w.push(w[i - 1] + gauss(r) * vol);
    const last = w[n - 1];
    return w.map((x, i) => { const t = n > 1 ? i / (n - 1) : 1; return a + (b - a) * t + (x - last * t) * a; });
  }
  /* 从 day 往前 N 个工作日（不含 day），升序 */
  function pastDays(day, N) {
    const out = [], d = new Date(day);
    while (out.length < N) { d.setDate(d.getDate() - 1); if (d.getDay() > 0 && d.getDay() < 6) out.push(new Date(d)); }
    return out.reverse();
  }
  const HIST_N = 3000;
  /* 一只股票当天的行情对象 */
  function makeQuote(a, sess) {
    const idx = !!a[6], r = rng(a[0] + sess.key), rc = rng('cap' + a[0]);
    const pc = +(a[2] * (1 + (r() - 0.5) * (idx ? 0.03 : 0.08))).toFixed(2);
    const p = +(pc * (1 + (r() - 0.48) * (idx ? 0.022 : 0.06))).toFixed(2);
    const q = { s: a[0], n: a[1], ex: a[3], sec: a[4], desc: a[5], idx, pc, p, open: +(pc * (1 + (r() - 0.5) * (idx ? 0.006 : 0.014))).toFixed(2) };
    q.shares = idx ? 0 : (a[7] || 20) * 1e8;
    q.pe = idx ? null : 10 + rc() * 45;
    q.div = idx ? null : rc() * 2.4;
    q.beta = idx ? null : 0.6 + rc() * 0.9;
    q.vol = (idx ? 2.6e10 + rc() * 1.4e10 : q.shares * (0.006 + rc() * 0.012)) * (0.7 + r() * 0.6);
    q.avgVol = q.vol * (0.85 + rc() * 0.3);
    q.dvol = idx ? 0.011 : 0.016 + rc() * 0.012;
    return q;
  }
  /* 日线历史（HIST_N 个交易日，最后一个 = 昨收），按需生成并缓存 */
  function history(q, sess) {
    if (q._h) return q._h;
    const r = rng(q.s + 'h'), cum = [0];
    for (let i = 1; i < HIST_N; i++) cum.push(cum[i - 1] + 0.0003 + gauss(r) * q.dvol * 0.7);
    const end = cum[HIST_N - 1];
    q._h = { vals: cum.map(c => q.pc * Math.exp(c - end)), dates: pastDays(sess.day, HIST_N) };
    return q._h;
  }
  /* 当日分时（开盘 → 现价） */
  const intraday = (q, sess) => bridge(q.s + 'i' + sess.key, sess.n, q.open, q.p, q.idx ? 0.0012 : 0.0026);

  /* 某个时间范围的走势：{ vals, n(横轴总点数), base(比较基准), at(i) 悬停时显示的时间, labels:[[i, 文本]], unit } */
  const COUNT = { '1M': 22, '3M': 64, '6M': 125, '1Y': 245, '2Y': 490, '5Y': 1225, '10Y': 2450, 'ALL': HIST_N };
  const STEP = { '2Y': 2, '5Y': 5, '10Y': 10, 'ALL': 12 };
  const UNIT = { '1M': 'week', '3M': 'month', '6M': 'month', 'YTD': 'month', '1Y': 'month', '2Y': 'quarter', '5Y': 'year', '10Y': 'year', 'ALL': 'year' };
  function series(q, rk, sess) {
    if (rk === '1D') {
      return { vals: intraday(q, sess), n: 49, base: q.pc, baseLine: true, at: i => md(sess.day) + ' ' + hm(slotMin(i)),
        labels: [[6, '10时'], [18, '11时'], [24, '13时'], [36, '14时']] };
    }
    const H = history(q, sess);
    if (rk === '1W') {
      const days = H.dates.slice(-4).concat([sess.day]), closes = H.vals.slice(-5).concat([q.p]), prevDay = H.dates[HIST_N - 5];
      let vals = [closes[0]];
      days.forEach((d, k) => { vals = vals.concat(bridge(q.s + 'w' + d.toDateString(), 17, closes[k], closes[k + 1], q.idx ? 0.0016 : 0.003).slice(1)); });
      const slot = j => slotMin(Math.round((j + 1) * 48 / 16));
      return { vals, n: vals.length, base: closes[0], labels: days.map((d, k) => [1 + k * 16, WD[d.getDay()]]),
        at: i => { if (!i) return md(prevDay) + ' ' + WD[prevDay.getDay()] + ' 15:00'; const k = Math.floor((i - 1) / 16), d = days[k]; return md(d) + ' ' + WD[d.getDay()] + ' ' + hm(slot((i - 1) % 16)); } };
    }
    let cnt = COUNT[rk];
    if (rk === 'YTD') { const y = sess.day.getFullYear(); cnt = H.dates.filter(d => d.getFullYear() === y).length + 1; }
    cnt = clamp(cnt || 2, 2, HIST_N);
    const vals0 = H.vals.slice(HIST_N - cnt + 1).concat([q.p]), dates0 = H.dates.slice(HIST_N - cnt + 1).concat([sess.day]);
    const step = STEP[rk] || 1, ids = [];
    for (let i = vals0.length - 1; i >= 0; i -= step) ids.unshift(i);
    const vals = ids.map(i => vals0[i]), dates = ids.map(i => dates0[i]), unit = UNIT[rk] || 'month';
    const labels = [];
    dates.forEach((d, i) => {
      if (!i) return;
      const p = dates[i - 1];
      if (unit === 'week' && d.getDay() < p.getDay()) labels.push([i, md(d)]);
      else if ((unit === 'month' || unit === 'quarter') && d.getMonth() !== p.getMonth() && (unit === 'month' || d.getMonth() % 3 === 0)) labels.push([i, d.getMonth() ? (d.getMonth() + 1) + '月' : d.getFullYear() + '年']);
      else if (unit === 'year' && d.getFullYear() !== p.getFullYear()) labels.push([i, String(d.getFullYear())]);
    });
    return { vals, n: vals.length, base: cnt >= HIST_N ? H.vals[0] : H.vals[HIST_N - cnt], labels, at: i => ymd(dates[i]) + (step === 1 ? ' ' + WD[dates[i].getDay()] : '') };
  }
  const isUp = q => q.p >= q.pc;
  function chg(q, mode) {
    const d = q.p - q.pc, pct = d / q.pc * 100, sg = d >= 0 ? '+' : '';
    if (mode === 1) return sg + fmt(d);
    if (mode === 2 && !q.idx) return big(q.p * q.shares);
    return sg + pct.toFixed(2) + '%';
  }
  function spark(q, sess) {
    const vals = intraday(q, sess), w = 58, h = 28;
    let lo = Math.min(q.pc, ...vals), hi = Math.max(q.pc, ...vals);
    const pd = (hi - lo) * 0.1 || 1; lo -= pd; hi += pd;
    const y = v => (h - (v - lo) / (hi - lo) * h).toFixed(1);
    const d = 'M' + vals.map((v, i) => (i / 48 * w).toFixed(1) + ' ' + y(v)).join('L');
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><line x1="0" x2="' + w + '" y1="' + y(q.pc) + '" y2="' + y(q.pc) + '" class="stk-sbase"/><path d="' + d + '" class="stk-ln ' + (isUp(q) ? 'stk-up' : 'stk-dn') + '"/></svg>';
  }
  const niceStep = raw => { const m = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };

  function editMenu(S) {
    const m = S.stdEditMenu();
    const drop = ['自动填充', '开始听写…', '表情与符号'];
    m.items = m.items.filter(it => !(it && drop.includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  NS.defineApp({
    id: 'stocks', name: '股市', icon: 'stocks', bundle: '股市.app', procName: 'Stocks', keywords: 'stocks 股市 股票 行情 自选 指数 走势',
    titlebar: 'toolbar', sidebar: 300, w: 1080, h: 700, minW: 780, minH: 480, single: true,
    about: { version: '7.0', build: '1240.6' },
    menus(api, S) {
      const K = api.stk, has = !!(K && api.win), q = has ? K.cur() : null, inList = q && K.D.list.includes(q.s);
      return [
        { title: '文件', items: [
          { label: '添加股票…', key: '⌘F', disabled: !has, action: () => K.focusSearch() },
          { label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: [
          ...MODES.map((t, i) => ({ label: '显示' + t, key: '⌘' + (i + 1), checked: has && K.D.mode === i, disabled: !has, action: () => K.setMode(i) })), '-',
          { label: '红涨绿跌', checked: has && K.D.cn, disabled: !has, action: () => K.setCn(true) },
          { label: '绿涨红跌', checked: has && !K.D.cn, disabled: !has, action: () => K.setCn(false) }, '-',
          { label: '时间范围', disabled: !has || !q, sub: RANGES.map(r => ({ label: r[1], checked: has && K.D.range === r[0], action: () => K.setRange(r[0]) })) },
          { label: has && !K.D.sb ? '显示边栏' : '隐藏边栏', key: '⌃⌘S', disabled: !has, action: () => K.toggleSb() }, '-',
          { label: '刷新', key: '⌘R', disabled: !has, action: () => K.refresh() }] },
        { title: '自选', items: [
          { label: inList ? '从“我的自选”中移除' : '添加到“我的自选”', disabled: !q, action: () => K.toggleList(q.s) },
          { label: '上移', key: '⌥⌘↑', disabled: !inList || K.D.list[0] === q.s, action: () => K.move(q.s, -1) },
          { label: '下移', key: '⌥⌘↓', disabled: !inList || K.D.list[K.D.list.length - 1] === q.s, action: () => K.move(q.s, 1) }, '-',
          { label: '排序方式', disabled: !has, sub: [['name', '名称'], ['pct', '涨跌幅'], ['price', '价格'], ['code', '代码']].map(x => ({ label: x[1], action: () => K.sortBy(x[0]) })) }, '-',
          { label: '拷贝报价', key: '⇧⌘C', disabled: !q, action: () => K.copyQuote(q) },
          { label: '上一只', key: '⌘[', disabled: !has, action: () => K.step(-1) },
          { label: '下一只', key: '⌘]', disabled: !has, action: () => K.step(1) }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, win = api.win.el, tb = api.toolbar;
      const D = { list: store.get('list', DEF_LIST.slice()), mode: store.get('mode', 0), cn: store.get('cn', true), sel: store.get('sel', null), range: store.get('range', '1D'), sb: store.get('sb', true) };
      const put = k => store.set(k, D[k]);
      let sess = sessionInfo(), Q = {};
      const build = () => { Q = {}; ALL.forEach(a => { Q[a[0]] = makeQuote(a, sess); }); };
      build();
      D.list = D.list.filter(s => Q[s]);
      if (!RANGES.some(r => r[0] === D.range)) D.range = '1D';
      if (!D.sel || !Q[D.sel]) D.sel = D.list[0] || null;
      const V = { q: '', news: null };
      const C = { s: null, active: false, a: null };
      const K = api.stk = { D };
      K.cur = () => (D.sel && Q[D.sel]) || null;
      win.classList.add('stk-win');
      const applyCn = () => win.classList.toggle('stk-cn', !!D.cn);
      const applySb = () => { win.style.setProperty('--mx-sb-w', D.sb ? '300px' : '0px'); win.classList.toggle('stk-nosb', !D.sb); };
      applyCn(); applySb();

      tb.innerHTML = '<button class="mx-tbtn" data-a="sb" title="显示或隐藏边栏">' + NS.sym('sidebar-left') + '</button>' +
        '<button class="mx-tbtn stk-back" data-a="back" title="返回" hidden>' + NS.sym('nav-back') + '</button><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="add"></button><button class="mx-tbtn" data-a="share" title="共享">' + NS.sym('share') + '</button>';
      body.innerHTML = '<div class="mx-sidebar stk-sb"><div class="mx-search mx-small stk-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索代码或名称"><button class="stk-clr" title="清除" hidden>' + NS.symSvg('xmark') + '</button></div>' +
        '<div class="stk-lh"></div><div class="stk-list"></div><div class="stk-foot"></div></div>' +
        '<div class="mx-main stk-main"><div class="stk-scroll"></div></div>';
      const sb = body.querySelector('.stk-sb'), listEl = sb.querySelector('.stk-list'), lh = sb.querySelector('.stk-lh'), foot = sb.querySelector('.stk-foot');
      const search = sb.querySelector('input'), clr = sb.querySelector('.stk-clr'), main = body.querySelector('.stk-scroll');
      const nowTxt = () => { const n = new Date(); return md(n) + ' ' + hm(n.getHours() * 60 + n.getMinutes()); };

      /* ---------- 侧栏 ---------- */
      function rowHtml(q, add) {
        return '<div class="stk-row' + (q.s === D.sel ? ' mx-sel' : '') + '" data-s="' + esc(q.s) + '"><div class="stk-nm"><b>' + esc(q.s) + '</b><span>' + esc(q.n) + '</span></div>' +
          '<div class="stk-sp">' + spark(q, sess) + '</div><div class="stk-pr"><b>' + fmt(q.p) + '</b>' +
          (add ? (D.list.includes(q.s) ? '<span class="stk-in" title="已在“我的自选”中">' + NS.symSvg('check') + '</span>' : '<button class="stk-add" data-add="' + esc(q.s) + '" title="添加到“我的自选”">' + NS.symSvg('plus') + '</button>')
            : '<button class="stk-pill ' + (isUp(q) ? 'stk-up' : 'stk-dn') + '" title="点按以切换涨跌幅、涨跌额和市值">' + chg(q, D.mode) + '</button>') + '</div></div>';
      }
      const results = () => { const k = V.q.toLowerCase(); return ALL.map(a => Q[a[0]]).filter(q => (q.s + ' ' + q.n + ' ' + q.sec).toLowerCase().includes(k)); };
      function paintList() {
        if (V.q) {
          const r = results();
          lh.innerHTML = '<span class="stk-lhs">' + (r.length ? '代码与名称' : '无结果') + '</span>';
          listEl.innerHTML = r.length ? r.map(q => rowHtml(q, true)).join('') : '<div class="stk-none">找不到与“' + esc(V.q) + '”相符的股票或指数。</div>';
        } else {
          lh.innerHTML = '<button class="stk-lt" title="自选列表选项">我的自选' + NS.symSvg('chev-down') + '</button>';
          listEl.innerHTML = D.list.length ? D.list.map(s => rowHtml(Q[s])).join('') : '<div class="stk-none">“我的自选”中没有股票。<br>在上方的搜索栏中搜索并添加。</div>';
        }
        paintFoot();
      }
      const paintFoot = () => { foot.innerHTML = '截至 ' + nowTxt() + '<br>行情与新闻均为虚构的示例数据'; };
      function paintLive() {
        listEl.querySelectorAll('.stk-row').forEach(r => {
          const q = Q[r.dataset.s]; if (!q) return;
          r.querySelector('.stk-pr b').textContent = fmt(q.p);
          const pill = r.querySelector('.stk-pill');
          if (pill) { pill.textContent = chg(q, D.mode); pill.className = 'stk-pill ' + (isUp(q) ? 'stk-up' : 'stk-dn'); }
          r.querySelector('.stk-sp').innerHTML = spark(q, sess);
        });
        paintFoot();
        if (V.news == null && K.cur() && main.querySelector('.stk-chart')) { if (!C.active) { drawChart(); paintHead(); } paintStats(); }
      }
      function markSel() { listEl.querySelectorAll('.stk-row').forEach(r => r.classList.toggle('mx-sel', r.dataset.s === D.sel)); }

      /* ---------- 主区 ---------- */
      function paintTb() {
        const q = K.cur(), add = tb.querySelector('[data-a="add"]'), inL = !!q && D.list.includes(q.s);
        add.disabled = !q || V.news != null;
        add.innerHTML = NS.sym(inL ? 'check' : 'plus');
        add.title = inL ? '从“我的自选”中移除' : '添加到“我的自选”';
        tb.querySelector('.stk-back').hidden = V.news == null;
        tb.querySelector('[data-a="share"]').disabled = !q && V.news == null;
      }
      const relNews = q => { const a = NEWS.map((n, i) => i), hit = a.filter(i => q && NEWS[i][4].includes(q.s)); return hit.concat(a.filter(i => !hit.includes(i))); };
      const newsCard = (i, bigc) => { const n = NEWS[i]; return '<div class="stk-nc' + (bigc ? ' stk-ncb' : '') + '" data-n="' + i + '">' + newsArt(n) + '<div class="stk-nt"><small>' + esc(n[0]) + '</small><b>' + esc(n[1]) + '</b><span>' + ago(n[2]) + '</span></div></div>'; };
      const newsBlock = (ids, title) => '<h2 class="stk-nh">' + title + '<span>财经资讯</span></h2><div class="stk-news">' + ids.map((i, k) => newsCard(i, k === 0)).join('') + '</div>';
      function renderMain() {
        const q = K.cur();
        C.active = false; C.a = null;
        paintTb();
        if (V.news != null) { renderArticle(NEWS[V.news]); return; }
        if (!q) { main.innerHTML = '<div class="stk-empty"><h1>股市</h1><span>' + md(new Date()) + '</span></div>' + newsBlock(NEWS.map((n, i) => i), '热门新闻'); return; }
        main.innerHTML = '<div class="stk-head"><div class="stk-ht"><h1>' + esc(q.s) + '</h1><span>' + esc(q.n) + '</span></div><div class="stk-hp"></div></div>' +
          '<div class="stk-rng">' + RANGES.map(r => '<button data-r="' + r[0] + '"' + (r[0] === D.range ? ' class="mx-on"' : '') + '>' + r[1] + '</button>').join('') + '</div>' +
          '<div class="stk-chart"></div><div class="stk-stats"></div>' +
          '<div class="stk-about"><h2>关于' + esc(q.n) + '</h2><p>' + esc(q.desc) + '</p><div class="stk-kv">' +
          [['类别', q.idx ? '指数' : '股票'], ['行业', q.sec], ['交易所', q.ex], ['代码', q.s]].map(x => '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>').join('') + '</div></div>' +
          newsBlock(relNews(q).slice(0, 5), '热门新闻');
        drawChart(); paintHead(); paintStats();
      }
      function renderArticle(n) {
        main.innerHTML = '<div class="stk-art">' + newsArt(n, 'stk-artimg') + '<small>' + esc(n[0]) + ' · ' + ago(n[2]) + '</small><h1>' + esc(n[1]) + '</h1>' +
          n[5].map(p => '<p>' + esc(p) + '</p>').join('') +
          '<div class="stk-tags"><span>本文提及</span>' + n[4].filter(s => Q[s]).map(s => '<button class="stk-tag" data-s="' + esc(s) + '"><b>' + esc(Q[s].n) + '</b><em class="' + (isUp(Q[s]) ? 'stk-up' : 'stk-dn') + '">' + chg(Q[s], 0) + '</em></button>').join('') + '</div>' +
          '<p class="stk-disc">本文为虚构的示例内容，不构成任何投资建议。</p></div>';
      }
      function paintHead(i, j) {
        const q = K.cur(), hp = main.querySelector('.stk-hp'); if (!q || !hp) return;
        const s = C.s;
        let price = q.p, base = D.range === '1D' || !s ? q.pc : s.base, when;
        if (s && i != null && j != null) { const a = Math.min(i, j), b = Math.max(i, j); base = s.vals[a]; price = s.vals[b]; when = s.at(a) + ' – ' + s.at(b); }
        else if (s && i != null) { price = s.vals[i]; when = s.at(i); }
        else when = (D.range === '1D' ? '截至 ' + nowTxt() : RANGES.find(r => r[0] === D.range)[1] + '涨跌') + ' · ' + q.ex;
        const d = price - base, up = d >= 0;
        hp.innerHTML = '<b class="stk-price">' + fmt(price) + '</b><span class="stk-chg ' + (up ? 'stk-up' : 'stk-dn') + '">' + (up ? '+' : '') + fmt(d) + '（' + (up ? '+' : '') + (d / base * 100).toFixed(2) + '%）</span><small>' + esc(when) + '</small>';
      }
      function paintStats() {
        const el = main.querySelector('.stk-stats'), q = K.cur(); if (!el || !q) return;
        const d1 = intraday(q, sess).concat([q.p]), yr = history(q, sess).vals.slice(-245).concat([q.p]);
        const mx = a => Math.max(...a), mn = a => Math.min(...a), na = '—';
        const cols = [
          [['开盘', fmt(q.open)], ['最高', fmt(mx(d1))], ['最低', fmt(mn(d1))]],
          [['成交量', big(q.vol)], ['市盈率', q.idx ? na : fmt(q.pe)], ['市值', q.idx ? na : big(q.p * q.shares)]],
          [['52周最高', fmt(mx(yr))], ['52周最低', fmt(mn(yr))], ['平均成交量', big(q.avgVol)]],
          [['昨收', fmt(q.pc)], ['收益率', q.idx ? na : fmt(q.div) + '%'], ['贝塔系数', q.idx ? na : fmt(q.beta)]]
        ];
        el.innerHTML = cols.map(c => '<div class="stk-col">' + c.map(x => '<p><span>' + x[0] + '</span><b>' + x[1] + '</b></p>').join('') + '</div>').join('');
      }

      /* ---------- 走势图 ---------- */
      function drawChart() {
        const el = main.querySelector('.stk-chart'), q = K.cur(); if (!el || !q) return;
        const s = C.s = series(q, D.range, sess);
        const W = Math.max(320, el.clientWidth), H = 300, AX = 64, TOP = 34, BOT = 26, cw = W - AX, ch = H - TOP - BOT;
        const all = s.vals.concat(s.baseLine ? [s.base] : []);
        let lo = Math.min(...all), hi = Math.max(...all);
        const pd = (hi - lo) * 0.1 || hi * 0.01; lo -= pd; hi += pd;
        const X = i => s.n > 1 ? i / (s.n - 1) * cw : 0, Y = v => (1 - (v - lo) / (hi - lo)) * ch;
        Object.assign(C, { X, Y, cw, ch, top: TOP });
        let step = niceStep((hi - lo) / 5), g = '';
        if (Math.floor(hi / step) - Math.ceil(lo / step) < 2) step /= 2;
        for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
          const y = Y(v).toFixed(1);
          g += '<line x1="0" x2="' + cw + '" y1="' + y + '" y2="' + y + '" class="stk-gl"/><text x="' + (cw + 8) + '" y="' + (+y + 4) + '" class="stk-ax">' + fmt(v, step < 1 ? 2 : 0) + '</text>';
        }
        const lab = s.labels.filter(l => X(l[0]) <= cw - 24);
        const gap = lab.length > 1 ? (X(lab[lab.length - 1][0]) - X(lab[0][0])) / (lab.length - 1) : 999, every = Math.max(1, Math.ceil(56 / gap));
        lab.forEach((l, k) => {
          if (k % every) return;
          const x = X(l[0]);
          g += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="0" y2="' + ch + '" class="stk-vl"/><text x="' + (x + 4).toFixed(1) + '" y="' + (ch + 18) + '" class="stk-ax">' + l[1] + '</text>';
        });
        if (s.baseLine) { const y = Y(s.base).toFixed(1); g += '<line x1="0" x2="' + cw + '" y1="' + y + '" y2="' + y + '" class="stk-base"/>'; }
        const up = s.vals[s.vals.length - 1] >= s.base, cls = up ? 'stk-up' : 'stk-dn', id = 'stkg' + (++gid);
        const d = 'M' + s.vals.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L');
        const area = d + 'L' + X(s.vals.length - 1).toFixed(1) + ' ' + ch + 'L0 ' + ch + 'Z';
        el.innerHTML = '<svg class="stk-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" class="stk-gs ' + cls + '" stop-opacity=".3"/><stop offset="1" class="stk-gs ' + cls + '" stop-opacity="0"/></linearGradient></defs><g transform="translate(0,' + TOP + ')">' + g +
          '<rect class="stk-selr" x="0" y="0" width="0" height="' + ch + '"/><path d="' + area + '" fill="url(#' + id + ')"/><path d="' + d + '" class="stk-ln stk-lnb ' + cls + '"/>' +
          '<line class="stk-rule" x1="0" x2="0" y1="0" y2="' + ch + '"/><line class="stk-rule stk-r2" x1="0" x2="0" y1="0" y2="' + ch + '"/>' +
          '<circle class="stk-dot ' + cls + '" r="4.5"/><circle class="stk-dot stk-r2 ' + cls + '" r="4.5"/></g></svg><div class="stk-tip"></div>';
      }
      function idxAt(e) {
        const el = main.querySelector('.stk-chart'); if (!el || !C.s) return null;
        const r = el.getBoundingClientRect(), k = r.width / (el.offsetWidth || 1), x = (e.clientX - r.left) / k;
        if (x < -4 || x > C.cw + 4) return null;
        return clamp(Math.round(x / C.cw * (C.s.n - 1)), 0, C.s.vals.length - 1);
      }
      function mark(i, j) {
        const el = main.querySelector('.stk-chart'); if (!el || !C.s) return;
        const s = C.s, svg = el.querySelector('svg'), tip = el.querySelector('.stk-tip');
        const put1 = (sel, k) => { const x = C.X(k).toFixed(1), y = C.Y(s.vals[k]).toFixed(1); svg.querySelectorAll('.stk-rule' + sel).forEach(l => { l.setAttribute('x1', x); l.setAttribute('x2', x); }); const c = svg.querySelector('.stk-dot' + sel); c.setAttribute('cx', x); c.setAttribute('cy', y); };
        const two = j != null && j !== i;
        put1(':not(.stk-r2)', i);
        if (two) put1('.stk-r2', j);
        el.classList.add('stk-hov'); el.classList.toggle('stk-two', two);
        const rect = svg.querySelector('.stk-selr'), a = Math.min(i, two ? j : i), b = Math.max(i, two ? j : i);
        rect.setAttribute('x', C.X(a).toFixed(1)); rect.setAttribute('width', two ? (C.X(b) - C.X(a)).toFixed(1) : 0);
        if (two) { const dd = s.vals[b] - s.vals[a], up = dd >= 0; tip.innerHTML = '<b class="' + (up ? 'stk-up' : 'stk-dn') + '">' + (up ? '+' : '') + fmt(dd) + '（' + (up ? '+' : '') + (dd / s.vals[a] * 100).toFixed(2) + '%）</b><span>' + esc(s.at(a)) + ' – ' + esc(s.at(b)) + '</span>'; }
        else tip.innerHTML = '<b>' + fmt(s.vals[i]) + '</b><span>' + esc(s.at(i)) + '</span>';
        const mid = two ? (C.X(a) + C.X(b)) / 2 : C.X(i), w = tip.offsetWidth;
        tip.style.left = clamp(mid - w / 2, 0, Math.max(0, C.cw - w)) + 'px';
        paintHead(i, two ? j : null);
      }
      function unmark() {
        C.active = false; C.a = null;
        const el = main.querySelector('.stk-chart'); if (el) el.classList.remove('stk-hov', 'stk-two');
        paintHead();
      }
      main.addEventListener('pointermove', e => {
        if (C.a != null && e.buttons) return;
        const i = e.target.closest('.stk-chart') ? idxAt(e) : null;
        if (i == null) { if (C.active && C.a == null) unmark(); return; }
        C.active = true; mark(i);
      });
      main.addEventListener('pointerleave', () => { if (C.a == null && C.active) unmark(); });
      OSSim.u.drag(main, {
        filter: e => !!e.target.closest('.stk-chart'),
        start: e => { const i = idxAt(e); if (i == null) return false; C.a = i; C.active = true; mark(i); },
        move: e => { const i = idxAt(e); if (i != null && C.a != null) mark(C.a, i); },
        end: () => { C.a = null; }
      });

      /* ---------- 操作 ---------- */
      K.select = function (s) {
        if (!Q[s]) return;
        D.sel = s; put('sel'); V.news = null;
        markSel(); renderMain(); main.scrollTop = 0; api.refreshMenus();
      };
      K.setMode = m => { D.mode = m; put('mode'); paintLive(); api.refreshMenus(); };
      K.setCn = v => { D.cn = !!v; put('cn'); applyCn(); api.refreshMenus(); };
      K.setRange = r => {
        D.range = r; put('range');
        main.querySelectorAll('.stk-rng button').forEach(b => b.classList.toggle('mx-on', b.dataset.r === r));
        C.active = false; C.a = null; drawChart(); paintHead(); api.refreshMenus();
      };
      K.toggleSb = () => { D.sb = !D.sb; put('sb'); applySb(); api.refreshMenus(); requestAnimationFrame(() => { if (!C.active) drawChart(); }); };
      K.refresh = () => { sess = sessionInfo(); paintList(); renderMain(); };
      K.toggleList = function (s) {
        const i = D.list.indexOf(s);
        if (i >= 0) {
          D.list.splice(i, 1);
          if (D.sel === s && !V.q) D.sel = D.list[Math.min(i, D.list.length - 1)] || null;
        } else { D.list.push(s); }
        put('list'); put('sel'); paintList(); renderMain(); api.refreshMenus();
      };
      K.move = function (s, d) {
        const i = D.list.indexOf(s); if (i < 0) return;
        const j = d === 'top' ? 0 : d === 'bottom' ? D.list.length - 1 : clamp(i + d, 0, D.list.length - 1);
        D.list.splice(i, 1); D.list.splice(j, 0, s); put('list'); paintList(); api.refreshMenus();
      };
      K.sortBy = function (how) {
        const f = { name: (a, b) => a.n.localeCompare(b.n, 'zh'), pct: (a, b) => (b.p - b.pc) / b.pc - (a.p - a.pc) / a.pc, price: (a, b) => b.p - a.p, code: (a, b) => a.s.localeCompare(b.s) }[how];
        D.list = D.list.map(s => Q[s]).sort(f).map(q => q.s); put('list'); paintList();
      };
      K.copyQuote = q => { if (q) S.setTextClip(q.n + '（' + q.s + '）' + fmt(q.p) + ' ' + chg(q, 1) + ' (' + chg(q, 0) + ')'); };
      K.step = function (d) {
        const arr = V.q ? results().map(q => q.s) : D.list; if (!arr.length) return;
        const i = arr.indexOf(D.sel);
        K.select(arr[i < 0 ? 0 : clamp(i + d, 0, arr.length - 1)]);
        const r = listEl.querySelector('.stk-row.mx-sel'); if (r) r.scrollIntoView({ block: 'nearest' });
      };
      K.focusSearch = () => { if (!D.sb) K.toggleSb(); search.focus(); search.select(); };
      const openNews = i => { V.news = i; renderMain(); main.scrollTop = 0; };
      const back = () => { if (V.news == null) return; V.news = null; renderMain(); };
      function setQuery(v) { V.q = v.trim(); clr.hidden = !v; paintList(); }

      function rowMenu(q) {
        const inL = D.list.includes(q.s), i = D.list.indexOf(q.s);
        return [
          inL ? { label: '从“我的自选”中移除', action: () => K.toggleList(q.s) } : { label: '添加到“我的自选”', action: () => K.toggleList(q.s) }, '-',
          { label: '上移', disabled: !inL || i === 0, action: () => K.move(q.s, -1) },
          { label: '下移', disabled: !inL || i === D.list.length - 1, action: () => K.move(q.s, 1) },
          { label: '移到顶部', disabled: !inL || i === 0, action: () => K.move(q.s, 'top') },
          { label: '移到底部', disabled: !inL || i === D.list.length - 1, action: () => K.move(q.s, 'bottom') }, '-',
          ...MODES.map((t, k) => ({ label: '显示' + t, checked: D.mode === k, action: () => K.setMode(k) })), '-',
          { label: '拷贝代码', action: () => S.setTextClip(q.s) },
          { label: '拷贝报价', action: () => K.copyQuote(q) }
        ];
      }
      function listMenu() {
        return [{ header: '排序方式' }, ...[['name', '按名称'], ['pct', '按涨跌幅'], ['price', '按价格'], ['code', '按代码']].map(x => ({ label: x[1], action: () => K.sortBy(x[0]) })),
          '-', ...MODES.map((t, k) => ({ label: '显示' + t, checked: D.mode === k, action: () => K.setMode(k) })), '-',
          { label: '红涨绿跌', checked: D.cn, action: () => K.setCn(true) }, { label: '绿涨红跌', checked: !D.cn, action: () => K.setCn(false) }];
      }

      /* ---------- 事件 ---------- */
      const at = e => S.evPos(e);
      listEl.addEventListener('click', e => {
        const ad = e.target.closest('[data-add]');
        if (ad) { K.toggleList(ad.dataset.add); K.select(ad.dataset.add); return; }
        if (e.target.closest('.stk-pill')) { K.setMode((D.mode + 1) % 3); return; }
        const r = e.target.closest('.stk-row'); if (r) K.select(r.dataset.s);
      });
      listEl.addEventListener('contextmenu', e => {
        const r = e.target.closest('.stk-row'); if (!r) return;
        e.preventDefault(); r.classList.add('stk-ctx');
        api.menu(rowMenu(Q[r.dataset.s]), at(e), { onClose: () => r.classList.remove('stk-ctx') });
      });
      lh.addEventListener('click', e => { const b = e.target.closest('.stk-lt'); if (b) api.menu(listMenu(), { anchor: b, side: 'bottom', align: 'start', gap: 2 }); });
      search.addEventListener('input', () => setQuery(search.value));
      search.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') { search.value = ''; setQuery(''); search.blur(); }
        else if (e.key === 'Enter') {
          const r = results(); if (!r.length) return;
          const q = r.find(x => !D.list.includes(x.s)) || r[0];
          if (!D.list.includes(q.s)) K.toggleList(q.s);
          K.select(q.s);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); K.step(e.key === 'ArrowDown' ? 1 : -1); }
      });
      clr.addEventListener('click', () => { search.value = ''; setQuery(''); search.focus(); });
      main.addEventListener('click', e => {
        const rb = e.target.closest('[data-r]'); if (rb) { K.setRange(rb.dataset.r); return; }
        const nc = e.target.closest('[data-n]'); if (nc) { openNews(+nc.dataset.n); return; }
        const tg = e.target.closest('[data-s]'); if (tg) K.select(tg.dataset.s);
      });
      tb.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
        const a = b.dataset.a, q = K.cur();
        if (a === 'sb') K.toggleSb();
        else if (a === 'back') back();
        else if (a === 'add' && q) K.toggleList(q.s);
        else if (a === 'share') {
          const n = V.news != null ? NEWS[V.news] : null;
          api.menu(n ? [{ label: '拷贝标题', action: () => S.setTextClip(n[1]) }, { label: '拷贝全文', action: () => S.setTextClip(n[1] + '\n' + n[0] + '\n\n' + n[5].join('\n\n')) }]
            : [{ label: '拷贝报价', action: () => K.copyQuote(q) }, { label: '拷贝代码', action: () => S.setTextClip(q.s) }, '-', { label: '用“邮件”发送', action: () => api.openApp('mail', { compose: { subject: q.n + '（' + q.s + '）行情', body: q.n + '（' + q.s + '）\n现价 ' + fmt(q.p) + '，' + chg(q, 1) + '（' + chg(q, 0) + '）\n截至 ' + nowTxt() + '\n\n——来自“股市”' } }) }],
          { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        }
      });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || e.metaKey || e.ctrlKey || NS.ui.menuOpen()) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
        if (e.altKey) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); K.step(e.key === 'ArrowDown' ? 1 : -1); }
        else if ((e.key === 'Backspace' || e.key === 'Delete') && K.cur() && D.list.includes(D.sel)) { e.preventDefault(); K.toggleList(D.sel); }
        else if (e.key === 'Escape' && V.news != null) back();
      });
      if (window.ResizeObserver) {
        let raf = 0;
        const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!C.active && main.querySelector('.stk-chart')) drawChart(); }); });
        ro.observe(main); api.cleanup(() => ro.disconnect());
      }

      /* 价格每 3 秒小幅跳动（按时间片做种子，确定性）；跨日重建行情 */
      api.interval(() => {
        const ns = sessionInfo();
        if (ns.key !== sess.key) { sess = ns; build(); paintList(); renderMain(); return; }
        sess = ns;
        const t = Math.floor(Date.now() / 3000);
        ALL.forEach(a => { const q = Q[a[0]], r = rng(q.s + ':' + t); q.p = +clamp(q.p * (1 + (r() - 0.5) * (q.idx ? 0.0008 : 0.0018)), q.pc * 0.9, q.pc * 1.1).toFixed(2); });
        paintLive();
      }, 3000);
      paintList(); renderMain();
      api.cleanup(() => { delete api.stk; });
    }
  });
})();
