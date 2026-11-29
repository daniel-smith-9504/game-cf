(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ITEMS = {
    food: { name: '食物', icon: '◒', unit: '份', use: '每日消耗 2 份' },
    water: { name: '饮水', icon: '◉', unit: '升', use: '每日消耗 3 升' },
    fuel: { name: '燃料', icon: '▥', unit: '组', use: '用于保暖' },
    medicine: { name: '药品', icon: '✚', unit: '包', use: '受伤时使用' },
    insulation: { name: '保温物资', icon: '▧', unit: '套', use: '降低燃料消耗' },
    battery: { name: '电池', icon: '▣', unit: '组', use: '维持照明和预警' }
  };
  const WEATHER = {
    mild: { name: '寒潮', min: -22, fuel: 1.8, drift: 0.12 },
    severe: { name: '暴雪', min: -35, fuel: 2.7, drift: 0.17 },
    extreme: { name: '白灾', min: -48, fuel: 3.6, drift: 0.23 }
  };
  const OFFERS = [
    { name: '林阿姨', type: '一位普通的邻居', face: '林', line: '“先拿点热汤吧。今天早上，我还看见有人给流浪猫搭了个小窝。”', goods: { food: 10, water: 8 }, price: 155, real: true, clue: '包装温热，封口日期清晰。她的手在灯下投出正常的影子。' },
    { name: '小周', type: '面包店学徒', face: '周', line: '“我们烤箱还热着！这些面包能撑一阵，顺便带些净水。”', goods: { food: 14, water: 4 }, price: 185, real: true, clue: '面包有新鲜的麦香，净水瓶盖完好。' },
    { name: '退休的郑医生', type: '街区志愿者', face: '郑', line: '“天气预报越来越吓人。药和保温毯，能备就备一点。”', goods: { medicine: 4, insulation: 2 }, price: 220, real: true, clue: '药盒批号和有效期都能核对。' },
    { name: '排队的顾客', type: '情绪激动的陌生人', face: '？', line: '“你凭什么先买？我在这里等了整整三个小时！”他拽住你的袖口。四周突然安静下来。', goods: { fuel: 9, battery: 2 }, price: 205, real: true, clue: '东西没有问题。对方眼下的黑眼圈很重，手却是暖的。', conflict: true },
    { name: '林阿姨', type: '又一位普通的邻居', face: '林', line: '“外面风更大了。这里还有一批东西，你看看需要什么。”', goods: { water: 13, food: 6 }, price: 135, real: true, clue: '水瓶里漂着细小的灰白丝线。她脚边没有影子。' },
    { name: '修理工阿海', type: '戴着脏手套的修理工', face: '海', line: '“发电机和电池都能用。我刚从仓库里拖出来的。”', goods: { fuel: 18, battery: 4 }, price: 245, real: true, clue: '燃料闻起来正常，电池仍有电量。' },
    { name: '戴红围巾的人', type: '戴着红围巾的顾客', face: '红', line: '“这批食物和药品都还好。你要不要看看？”', goods: { food: 18, medicine: 2 }, price: 180, real: true, clue: '食物的生产日期写着明年。围巾下传来两个人的呼吸声。' },
    { name: '许老师', type: '小学教师', face: '许', line: '“学校把剩下的东西分给大家。我希望孩子们也都找到了暖和的地方。”', goods: { insulation: 3, water: 9 }, price: 230, real: true, clue: '清单和学校的印章相符，物资干燥完整。' },
    { name: '没有名字的顾客', type: '前来交易的顾客', face: '　', line: '“我带了些吃的和燃料，价格可以商量。”', goods: { food: 15, fuel: 8 }, price: 110, real: true, clue: '袋底不是食物，而是混着雪的细碎纸屑。标签上的笔迹与你的一模一样。' },
    { name: '快递员', type: '头盔上覆着霜', face: '递', line: '“最后一趟了。签个字，我还得去下一户。”', goods: { water: 12, battery: 5 }, price: 175, real: true, clue: '运单地址准确，东西没有被拆过。' },
    { name: '排队的顾客', type: '前来交易的顾客', face: '？', line: '“我有一些药品和燃料，可以按这个价格卖给你。”', goods: { medicine: 5, fuel: 10 }, price: 165, real: true, clue: '他的手透过包装，指尖没有留下压痕。货架在他身后多出一层。' },
    { name: '孟奶奶', type: '住在街尾的人', face: '孟', line: '“别看他们的眼睛。把这几件拿走，赶紧回家。”', goods: { food: 12, insulation: 2 }, price: 185, real: true, clue: '保温物资有磨损，但仍然管用。她的手在发抖。' },
    { name: '你自己', type: '身份证照片和你一样', face: '我', line: '“剩下的钱没有意义。”它的嘴比声音慢了一秒。', goods: { food: 20, water: 20, fuel: 10 }, price: 260, real: false, clue: '箱子重量不对。镜面里只有你一个人。' },
    { name: '夜班保安', type: '夜班保安', face: '安', line: '“最后一班车不会来了。电池和燃料留给能活着的人。”', goods: { fuel: 12, battery: 5 }, price: 260, real: false, clue: '保安胸牌和物资登记表相符。' },
    { name: '广播里的声音', type: '前来交易的顾客', face: '◌', line: '“这些药品和饮水都能带走。需要的话就拿上吧。”', goods: { medicine: 7, water: 13 }, price: 120, real: true, clue: '药盒里只有雪。水面映出了你身后的一张脸。' },
    { name: '最后的摊主', type: '前来交易的顾客', face: '末', line: '“天快黑了，这是我手里最后一批货。”', goods: { food: 16, fuel: 9, insulation: 2 }, price: 285, real: false, clue: '围裙下面没有脚。每个盒子上都写着你今天的日期。' }
  ];
  const EVENTS = {
    4: { title: '争执之后', text: '那位顾客离开时，所有摊主都停下了手里的动作。广播说“请继续交易”，随后又用你的声音重复了一遍。你听到身后有人喊你的名字。', choices: [
      { label: '回头确认', sub: '节省时间，精神压力增加', effect: s => { s.stress += 2; return '你回过头。什么都没有，只有雪地上一排朝向你的脚印。'; } },
      { label: '低头整理背包', sub: '消耗 1 小时，保持镇定', effect: s => { s.hours -= 1; return '你数了一遍物资。广播终于停了。'; } }
    ] },
    8: { title: '第一次停电', text: '整条街瞬间暗下去。摊位后面传来此起彼伏的脚步声。发电机只够撑过今晚。', choices: [
      { label: '点亮集市的发电机', sub: '最多消耗燃料 2 组，减轻精神压力', effect: s => { const used = Math.min(2, s.stock.fuel); s.stock.fuel -= used; s.stress = Math.max(0, s.stress - 1); return `你用掉 ${used} 组燃料。灯重新亮起，几个摊位已经空了。`; } },
      { label: '摸黑继续', sub: '保留燃料，精神压力增加', effect: s => { s.stress += 2; return '你在黑暗里听见有人模仿你的脚步。'; } }
    ] },
    11: { title: '仓库的敲门声', text: '避难所的仓库门被轻轻敲了三下。你还在集市里，钥匙明明就在自己手上。', choices: [
      { label: '远程锁死仓库', sub: '消耗电池 2 组，保护物资', effect: s => { const used = Math.min(2, s.stock.battery); s.stock.battery -= used; if (used < 2) s.stress += 1; return used === 2 ? '电子锁闭合。敲门声忽然从你的口袋里传来。' : '电量不足，门锁没有完全闭合。'; } },
      { label: '不理会敲门声', sub: '不消耗电池，可能损失物资', effect: s => { const lost = Math.min(4, s.stock.food); s.stock.food -= lost; s.stress += 1; return `回到仓库时，${lost} 份食物不见了。门仍然锁着。`; } }
    ] }
  };
  let state = null, runEpoch = 0;
  const INITIAL_HOURS = 42, INITIAL_FUNDS = 1600;
  const sound = typeof window !== 'undefined' && window.Soundscape ? window.Soundscape : { start() {}, effect() {}, setMood() {}, toggle() { return false; } };
  const fmt = n => '¥ ' + Math.round(n).toLocaleString('zh-CN');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const goodsText = goods => Object.entries(goods).map(([key, qty]) => `${ITEMS[key].name} ${qty}${ITEMS[key].unit}`);
  function priceFor(offer, index) {
    if (index < 4) return offer.price;
    const roll = Math.random();
    return Math.max(10, Math.round(offer.price * (roll < 1 / 3 ? .22 : roll < 2 / 3 ? 1 : 1.6)));
  }
  function goalFor(hours, budget, weather) {
    const goals = budget < 1200 ? [9, 8, 7] : budget < 1600 ? [11, 10, 9] : hours < 42 ? [13, 12, 11] : [14, 14, 11];
    return goals[{ mild: 0, severe: 1, extreme: 2 }[weather]];
  }
  function updateSetupGoal() {
    $('setupGoal').textContent = goalFor(INITIAL_HOURS, INITIAL_FUNDS, $('setupWeather').value);
  }
  const displayNames = ['林阿姨','小周','郑医生','顾客','陈女士','阿海','李先生','许老师','王先生','快递员','刘先生','孟奶奶','赵女士','夜班保安','孙先生','徐女士'];
  const neutralLines = ['“这些是我留给你的，看看合不合适。”','“天冷了，带些物资回去吧。”','“还需要这些吗？我们可以谈谈价格。”','“这是我最后一批货。”','“外面风大，尽快决定吧。”','“这些东西也许能帮到你。”','“我一直在等愿意交易的人。”'];
  const CHARACTER_IMAGES = ['01.png','02.png','03.png','04.png','05.png','06.png','07.png','08.png','09.png','10.png','11.png'];
  const charactersSeen = new Set(), appearanceMemory = new Map();
  function drawCharacter(index, target = 'characterArt', impostor = false, encounterKey = `${target}:${index}`) {
    const person = ((Number(index) % CHARACTER_IMAGES.length) + CHARACTER_IMAGES.length) % CHARACTER_IMAGES.length;
    let seenBefore = appearanceMemory.get(encounterKey);
    if (seenBefore === undefined) { seenBefore = charactersSeen.has(person); appearanceMemory.set(encounterKey, seenBefore); charactersSeen.add(person); }
    const anomaly = impostor && seenBefore;
    const late = document.body.classList.contains('phase-4') || Number($('shelterScreen').getAttribute('data-dread') || 0) >= 3;
    const img = document.createElement('img'); img.className = `visitor-sprite person-${person}`; img.src = `assets/visitors/${CHARACTER_IMAGES[person]}`; img.alt = ''; img.draggable = false;
    $(target).replaceChildren();
    if (anomaly) {
      img.classList.add('uncanny', `uncanny-${person % 3}`);
      if (late) img.classList.add('late-uncanny');
      const echo = img.cloneNode(); echo.className = `visitor-sprite visitor-echo person-${person}${late ? ' late-uncanny' : ''}`;
      $(target).append(echo);
      const mark = document.createElement('span'); mark.className = `portrait-anomaly anomaly-${person % 3} person-${person}${late ? ' late-uncanny' : ''}`; mark.setAttribute('aria-hidden','true');
      mark.innerHTML = '<i class="horror-bag horror-left"></i><i class="horror-bag horror-right"></i><i class="horror-eye"></i><i class="horror-eye-second"></i><i class="horror-eye-third"></i><i class="horror-wound"></i><i class="horror-wound-second"></i><i class="horror-mouth"></i><i class="horror-mouth-two"></i><i class="horror-teeth"></i><i class="horror-crack"></i><i class="horror-blood"></i><i class="horror-blood-two"></i>';
      $(target).append(mark);
    }
    $(target).append(img);
  }
  function log(message, ominous = false) {
    const entry = document.createElement('div'); entry.className = 'journal-entry' + (ominous ? ' ominous' : '');
    const time = document.createElement('time'); time.textContent = state ? `T - ${Math.max(0, state.hours)}H` : '开市前';
    const p = document.createElement('p'); p.textContent = message; entry.append(time, p);
    $('journal').prepend(entry);
  }
  function phase() { return state.index < 3 ? 0 : state.index < 5 ? 1 : state.index < 8 ? 2 : state.index < 11 ? 3 : 4; }
  function updateView() {
    if (!state) return;
    const p = phase(), w = WEATHER[state.weather];
    sound.setMood(p);
    document.body.className = `phase-${p}`;
    $('hoursValue').textContent = Math.max(0, state.hours);
    $('timePercent').textContent = Math.round(clamp(state.hours / state.totalHours, 0, 1) * 100) + '%';
    $('timeFill').style.width = clamp(state.hours / state.totalHours, 0, 1) * 100 + '%';
    $('moneyValue').textContent = fmt(state.money);
    $('tempValue').textContent = `${w.min}°C`;
    $('weatherValue').textContent = w.name;
    $('stockCount').textContent = Object.values(state.stock).filter(n => n > 0).length + ' 项';
    $('inventory').replaceChildren(...Object.entries(ITEMS).map(([key, item]) => {
      const row = document.createElement('div'); row.className = 'inventory-row';
      row.innerHTML = `<span class="inventory-icon">${item.icon}</span><span class="inventory-name">${item.name}<small>${item.use}</small></span><strong>${state.stock[key]}</strong>`;
      return row;
    }));
    const fuelPerDay = Math.max(.65, w.fuel - Math.min(1.2, state.stock.insulation * .16));
    const supplies = [
      ['食物', state.stock.food, '份', Math.floor(state.stock.food / 2), '每天 2 份'],
      ['饮水', state.stock.water, '升', Math.floor(state.stock.water / 3), '每天 3 升'],
      ['燃料', state.stock.fuel, '组', Math.floor(state.stock.fuel / fuelPerDay), `首日约 ${fuelPerDay.toFixed(1)} 组`]
    ];
    $('supplyPreview').replaceChildren(...supplies.map(([name, amount, unit, days, rate]) => {
      const pill = document.createElement('span'); pill.className = 'supply-pill' + (days < 4 ? ' low' : '');
      pill.textContent = `${name} ${amount}${unit} · ${days}天`; pill.title = `${rate}；缺货后会损伤健康。燃料消耗会随寒流增加。`;
      return pill;
    }));
    $('dayLabel').textContent = state.index > 10 ? '不要回头' : '倒计时';
    $('chapterLabel').textContent = ['第一章 · 好天气', '第二章 · 争执', '第三章 · 重复的人', '第四章 · 灯灭之后', '终章 · 只有你'][p];
    $('goalInGame').textContent = `目标 ${state.goal} 天`;
    $('visitorCounter').textContent = `访客 ${String(Math.min(state.index + 1, OFFERS.length)).padStart(2, '0')} / ${String(OFFERS.length).padStart(2, '0')}`;
    $('forecastIcon').textContent = ['☀', '☁', '❄', '✳', '✳'][p];
    $('forecastTemp').innerHTML = `${[8, -6, -18, -29, w.min][p]}°<span>C</span>`;
    $('forecastDescription').textContent = [
      '冷空气尚未抵达。今天的街道仍有一点温度。',
      '云层压低。广播提醒居民尽早返回避难所。',
      '降雪开始覆盖街道。天气预报里出现了不属于这里的地名。',
      '能见度持续下降。气象站失去了两处观测点。',
      '气象站最后一次播报：请不要回应门外的声音。'
    ][p];
    $('windValue').textContent = [12, 23, 39, 58, 81][p] + ' km/h';
    $('visibilityValue').textContent = ['良好', '尚可', '较差', '很差', '未知'][p];
    $('sceneCaption').textContent = [
      '临时集市里，橘色灯串照着每一张笑脸。',
      '争执平息了。所有人却还在朝这里看。',
      '橘色灯泡熄灭了一半，摊位看起来比刚才更长。',
      '雪正在落。你已经认不出街道另一头的招牌。',
      '最后的灯光摇摇欲坠，集市即将关闭。'
    ][p];
    $('tickerText').textContent = [
      '今日气温 8°C。街角的面包店仍在营业。',
      '寒潮预警：请尽快完成采购。',
      '广播信号不稳定。雪正在覆盖街道。',
      '临时集市将在暴雪前关闭。请确认交易对象。',
      '请不要开门。请不要开门。请不要开门。'
    ][p];
    $('tickerCode').textContent = p < 3 ? 'CIVIL WEATHER SERVICE' : 'SIGNAL LOST / 07';
    const offer = OFFERS[state.index];
    if (!offer) return;
    drawCharacter(state.index, 'characterArt', !offer.real, `market-${state.index}`);
    $('customerName').textContent = displayNames[state.index]; $('visitorType').textContent = '前来交易的顾客';
    $('avatar').textContent = offer.face; $('visitorId').textContent = `#${String(state.index + 1).padStart(3, '0')}`;
    $('dialogue').textContent = state.index < 4 ? offer.line : neutralLines[state.index % neutralLines.length];
    $('offerItems').replaceChildren(...goodsText(offer.goods).map(text => { const chip = document.createElement('span'); chip.className = 'offer-chip'; chip.textContent = text; return chip; }));
    $('offerPrice').textContent = fmt(state.offerPrice);
    $('buyBtn').disabled = state.money < state.offerPrice;
    $('buyBtn').firstChild.textContent = state.money < state.offerPrice ? '资金不足 ' : '收下物资 ';
    $('haggleBtn').disabled = state.haggled || state.hours <= 1;
    $('haggleBtn').innerHTML = state.haggled ? '已砍价 <span>✓</span>' : '砍价 <span>· 1小时</span>';
    $('shieldBtn').disabled = state.shieldUsed || state.money < 100 || state.hours <= 2;
    $('shieldBtn').textContent = state.shieldActive ? '仓库已加锁 · 待触发' : state.shieldUsed ? '仓库加锁已用' : '加锁仓库 · ¥100 / 2小时';
    $('dealFeedback').textContent = state.haggleFeedback || '砍价：60% 降价两成，失败涨价一成；每人限一次。价格高低无法证明身份。';
    const tips = [
      `① 本次目标是活过 ${state.goal} 天。先看交易报价，收下或婉拒都会消耗 3 小时。`,
      '② 下方显示食物、饮水和燃料的储备。每天都要消耗，缺货会损伤健康。',
      '③ 砍价花 1 小时，有机会省钱，也可能涨价；价格高低不能证明对方的身份。',
      '④ 留意天气和背包，物资种类要均衡。倒计时归零后会回到小屋。',
      '⑤ 仔细看顾客的形象，自己判断。买到伪人的货会付钱，并按报价数量扣除同种库存（最多扣至零）。'
    ];
    $('guideTip').hidden = state.index >= tips.length;
    $('guideTip').textContent = tips[state.index] || '';
    $('progressDots').replaceChildren(...OFFERS.map((_, i) => { const dot = document.createElement('i'); dot.className = i < state.index ? 'done' : i === state.index ? 'current' : ''; return dot; }));
  }
  function begin(grants = []) {
    charactersSeen.clear(); appearanceMemory.clear();
    const hours = INITIAL_HOURS;
    const budget = INITIAL_FUNDS, weather = $('setupWeather').value;
    state = { hours, totalHours: hours, money: budget, weather, goal: goalFor(hours, budget, weather), index: 0, haggled: false, haggleFeedback: '', offerPrice: OFFERS[0].price, stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0])), breaches: 0, shieldUsed: false, shieldActive: false, stress: 0, buys: 0, safeBuys: 0 };
    if (grants.includes('coins')) state.money += INITIAL_FUNDS;
    if (grants.includes('supplies')) Object.keys(ITEMS).forEach(k => { state.stock[k] += 10; });
    window.ShelterGame.stop(); $('gameScreen').hidden = false;
    sound.setMood(0); sound.start();
    $('setupOverlay').hidden = true; $('resultOverlay').hidden = true;
    $('journal').replaceChildren(); log('集市开门了。灯串像往年冬天一样亮。'); updateView();
  }
  function start() {
    const token=++runEpoch, gate=window.RewardGate;
    if (!gate || !gate.hasPending()) { if (gate) gate.reset(); begin(); return; }
    $('startBtn').disabled=true;
    gate.takeForStart().then(result=>{ if (token===runEpoch) { begin(result.granted); if (result.failed.length) log('部分互动奖励在开局复核时未通过，请重新验证领取。'); } }).finally(()=>{ $('startBtn').disabled=false; });
  }
  function grantReward(type) {
    if (!state || !$('resultOverlay').hidden || !$('setupOverlay').hidden) return false;
    if (!$('shelterScreen').hidden) return window.ShelterGame.grant(type);
    if (type === 'coins') state.money += INITIAL_FUNDS;
    else if (type === 'supplies') Object.keys(ITEMS).forEach(k => { state.stock[k] += 10; });
    else return false;
    log(type === 'coins' ? '互动奖励：资金 +1,600。' : '互动奖励：所有物资各 +10。'); updateView(); return true;
  }
  function haggle() {
    if (!state || state.haggled || state.hours <= 1) return;
    const success = Math.random() < .6;
    sound.effect('haggle');
    state.hours -= 1; state.haggled = true;
    state.offerPrice = Math.round(state.offerPrice * (success ? .8 : 1.1));
    state.haggleFeedback = success ? `砍价成功！价格降到 ${fmt(state.offerPrice)}。` : `砍价失败，对方把价格提高到 ${fmt(state.offerPrice)}。`;
    log(state.haggleFeedback, state.index >= 4);
    updateView();
  }
  function transact(buy) {
    if (!state) return;
    const offer = OFFERS[state.index]; if (!offer) return;
    if (buy && state.money < state.offerPrice) return;
    let lossMessage = '';
    if (buy) {
      state.money -= state.offerPrice; state.buys++;
      if (offer.real) { Object.entries(offer.goods).forEach(([k, q]) => state.stock[k] += q); state.safeBuys++; sound.effect('buy'); }
      else {
        const protectedOnce = state.shieldActive;
        const lost = Object.entries(offer.goods).map(([k, q]) => {
          const amount = Math.min(state.stock[k], protectedOnce ? Math.ceil(q / 2) : q);
          state.stock[k] -= amount; return `${ITEMS[k].name} ${amount}${ITEMS[k].unit}`;
        });
        state.shieldActive = false; state.breaches++; state.stress++; sound.effect('horror');
        lossMessage = `你支付了 ${fmt(state.offerPrice)}，没有收到货物。仓库损失：${lost.join('、')}。${protectedOnce ? '加锁挡住了一半损失，锁已失效。' : '损失不会超过现有库存。'}`;
      }
      log(offer.real ? `收下${goodsText(offer.goods).join('、')}。${fmt(state.offerPrice)} 已支付。` : lossMessage, !offer.real);
    } else { sound.effect('pass'); log(`婉拒了${displayNames[state.index]}。对方离开了。`, state.index >= 4); }
    if (offer.conflict) log('你与那位顾客起了冲突。四周的人一起停住了动作。', true);
    state.hours -= 3; state.index++; state.haggled = false; state.haggleFeedback = '';
    const advance = () => {
      if (state.hours <= 0 || state.index >= OFFERS.length) return finish();
      state.offerPrice = priceFor(OFFERS[state.index], state.index); updateView();
      if (EVENTS[state.index]) showEvent(EVENTS[state.index]);
    };
    if (lossMessage) {
      $('eventKicker').textContent = '交易失控'; $('eventTitle').textContent = '它带走了你的物资'; $('eventText').textContent = lossMessage;
      const button = document.createElement('button'); button.type = 'button'; button.textContent = '继续';
      button.addEventListener('click', () => { $('eventOverlay').hidden = true; advance(); }, { once: true });
      $('eventChoices').replaceChildren(button); $('eventOverlay').hidden = false;
    } else advance();
  }
  function showEvent(event) {
    sound.effect('event');
    $('eventTitle').textContent = event.title; $('eventText').textContent = event.text;
    $('eventKicker').textContent = `突发事件 / T - ${state.hours}H`;
    $('eventChoices').replaceChildren(...event.choices.map(choice => {
      const button = document.createElement('button'); button.type = 'button';
      const strong = document.createElement('strong'); strong.textContent = choice.label;
      const span = document.createElement('span'); span.textContent = choice.sub;
      button.append(strong, span);
      button.addEventListener('click', () => { const result = choice.effect(state); log(result, true); $('eventOverlay').hidden = true; if (state.hours <= 0) finish(); else updateView(); }, { once: true });
      return button;
    }));
    $('eventOverlay').hidden = false;
  }
  function finish() {
    if (!state) return;
    state.hours = Math.max(0, state.hours);
    $('eventOverlay').hidden = true;
    window.ShelterGame.start({ stock:state.stock, money:state.money, weather:WEATHER[state.weather], stress:state.stress, goal:state.goal }, finishReport, drawCharacter, sound);
  }
  function finishReport(result) {
    $('resultTitle').innerHTML = `你活过了 <em id="survivalDays">${result.days}</em> 天`;
    $('resultSummary').textContent = result.murdered ? (result.days >= state.goal ? `你达成了 ${state.goal} 天目标，但最终为伪人打开了门。` : '你为伪人打开了门，生命在这一刻终结。') : result.days >= state.goal ? `达成 ${state.goal} 天生存目标！你在暴雪中撑了下来。` : `还差 ${state.goal - result.days} 天就能达到 ${state.goal} 天目标。下次试着平衡食物、饮水和燃料。`;
    $('resultStats').replaceChildren(...[
      ['结局', result.cause], ['可信交易', `${state.safeBuys} / ${state.buys}`], ['受骗次数', `${state.breaches} 次`]
    ].map(([label, value]) => { const el = document.createElement('div'); el.className = 'result-stat'; const small = document.createElement('small'); small.textContent = label; const strong = document.createElement('strong'); strong.textContent = value; el.append(small, strong); return el; }));
    $('reportChart').replaceChildren(...result.chart.map(value => { const bar = document.createElement('i'); bar.style.height = Math.max(2, value) + '%'; if (value < 35) bar.className = 'low'; bar.title = `健康值 ${value}`; return bar; }));
    $('reportNote').textContent = result.notes.slice(-2).join(' ') || '暴雪才刚开始。';
    $('eventOverlay').hidden = true; $('resultOverlay').hidden = false;
    if (window.SurvivalRank) window.SurvivalRank.submit(result.days);
  }
  $('setupWeather').addEventListener('change', updateSetupGoal);
  $('startBtn').addEventListener('click', start);
  $('buyBtn').addEventListener('click', () => transact(true));
  $('passBtn').addEventListener('click', () => transact(false));
  $('haggleBtn').addEventListener('click', haggle);
  $('shieldBtn').addEventListener('click', () => {
    if (!state || state.shieldUsed || state.hours <= 2 || state.money < 100) return;
    state.hours -= 2; state.money -= 100; state.shieldUsed = true; state.shieldActive = true;
    sound.effect('lock'); log('仓库已加锁：下一次伪人交易的物资损失减半。'); updateView();
  });
  function toggleSound() {
    const enabled = sound.toggle();
    ['soundBtn','shelterSoundBtn'].forEach(id => { $(id).textContent = enabled ? '♫ 声音开' : '♪ 声音关'; $(id).setAttribute('aria-pressed', String(enabled)); });
  }
  $('soundBtn').addEventListener('click', toggleSound); $('shelterSoundBtn').addEventListener('click', toggleSound);
  $('finishBtn').addEventListener('click', () => {
    if (!state) return;
    $('eventKicker').textContent = '提前结束采购';
    $('eventTitle').textContent = '现在返回避难所？';
    $('eventText').textContent = `你还剩 ${state.hours} 小时。返回后会放弃剩余采购时间，进入小屋生活。`;
    $('eventChoices').replaceChildren(...[
      ['继续逛集市', '保留剩余时间', () => { $('eventOverlay').hidden = true; }],
      ['返回避难所', '结束采购，开始小屋生活', () => { state.hours = 0; finish(); }]
    ].map(([label, sub, action]) => {
      const button = document.createElement('button'); button.type = 'button';
      const strong = document.createElement('strong'); strong.textContent = label;
      const span = document.createElement('span'); span.textContent = sub;
      button.append(strong, span); button.addEventListener('click', action); return button;
    }));
    $('eventOverlay').hidden = false;
  });
  function restart() { runEpoch++; if (window.RewardGate) window.RewardGate.reset(); sound.setMood(0); window.ShelterGame.stop(); $('gameScreen').hidden = false; $('eventOverlay').hidden = true; $('resultOverlay').hidden = true; $('setupOverlay').hidden = false; }
  $('restartBtn').addEventListener('click', restart); $('shelterRestartBtn').addEventListener('click', restart); $('playAgainBtn').addEventListener('click', restart);
  drawCharacter(0);
  updateSetupGoal();
  if (window.RewardGate) window.RewardGate.attach({ epoch:()=>runEpoch, phase:()=>!$('setupOverlay').hidden?'setup':state&&$('resultOverlay').hidden?'playing':'ended', grant:grantReward });
  $('inventory').replaceChildren(...Object.entries(ITEMS).map(([, item]) => { const row = document.createElement('div'); row.className = 'inventory-row'; row.textContent = `${item.icon} ${item.name}   0`; return row; }));
})();
