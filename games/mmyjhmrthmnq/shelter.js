(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const INFO = { food:['食物','份'], water:['饮水','升'], fuel:['燃料','组'], medicine:['药品','包'], insulation:['保温','套'], battery:['电池','组'] };
  const PERIODS = ['上午','中午','下午'];
  const HUMANS = [0,1,2,3,4,5,6,7,8,9,10], IMPOSTORS = [0,1,2,3,4,5,6,7,8,9,10];
  let run = null, complete, draw, sound, visitor = null, view = '';
  const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);
  const choose = list => list[Math.floor(Math.random() * list.length)];
  function log(message) {
    const item = document.createElement('div'); item.className = 'journal-entry';
    const time = document.createElement('time'); time.textContent = `第 ${run.day} 天 · ${PERIODS[run.period]}`;
    const p = document.createElement('p'); p.textContent = message; item.append(time, p); $('shelterLog').prepend(item);
  }
  function render() {
    $('shelterDay').textContent = `第 ${run.day} 天`; $('shelterPeriod').textContent = PERIODS[run.period];
    $('shelterHealth').textContent = Math.max(0, Math.ceil(run.health)); $('shelterMoney').textContent = '¥ ' + run.money.toLocaleString('zh-CN');
    $('shelterGoal').textContent = run.completed >= run.goal ? `已达成 ${run.goal} 天目标` : `生存目标 ${run.goal} 天`;
    $('shelterScreen').setAttribute('data-dread', String(Math.min(4, Math.floor((run.day - 1) / 3))));
    $('shelterStock').replaceChildren(...Object.entries(INFO).map(([key, [name, unit]]) => {
      const item = document.createElement('span'); item.textContent = `${name} ${fmt(run.stock[key])}${unit}`; if (run.stock[key] <= 1) item.className = 'low'; return item;
    }));
  }
  function button(label, detail, action, disabled = false) {
    const b = document.createElement('button'); b.type = 'button'; b.disabled = disabled;
    const strong = document.createElement('strong'); strong.textContent = label; const small = document.createElement('span'); small.textContent = detail;
    b.append(strong, small); b.addEventListener('click', action); return b;
  }
  function show(title, text, choices, label) {
    $('shelterEventLabel').textContent = label || `第 ${run.day} 天 · ${PERIODS[run.period]}`;
    $('shelterEventTitle').textContent = title; $('shelterEventText').textContent = text;
    $('shelterChoices').replaceChildren(...choices); render();
  }
  function end(cause, murdered = false) {
    if (!run) return;
    $('peephole').hidden = true; $('shelterScreen').className = 'shelter-screen'; sound.effect(murdered ? 'horror' : 'result');
    const outcome = { days: run.completed, cause, murdered, chart: run.chart.length ? run.chart : [Math.max(0, Math.round(run.health))], notes: run.notes, goal: run.goal };
    const callback = complete; run = null; callback(outcome);
  }
  function advance() {
    $('peephole').hidden = true; $('shelterScreen').className = 'shelter-screen'; visitor = null;
    if (run.health <= 0) { end('健康耗尽'); return; }
    if (run.period < 2) { run.period++; nextEvent(); return; }
    endDay();
  }
  function endDay() {
    view = 'night';
    const s = run.stock, w = run.weather, d = run.day;
    const snap = d >= 4 && d <= 7 ? 1.28 : d >= 15 ? 1.15 : 1;
    const fuelNeed = Math.max(.65, (w.fuel + Math.floor((d - 1) / 8) * w.drift) * snap - Math.min(1.2, s.insulation * .16) - run.repair);
    const food = Math.min(s.food, 2), water = Math.min(s.water, 3), fuel = Math.min(s.fuel, fuelNeed);
    s.food -= food; s.water -= water; s.fuel = Math.max(0, s.fuel - fuel);
    if (s.battery > 0) s.battery = Math.max(0, s.battery - .4);
    let injury = 0, reason = '健康耗尽';
    if (food < 2) { injury += 12 * (1 - food / 2); reason = '食物耗尽'; }
    if (water < 3) { injury += 20 * (1 - water / 3); reason = '饮水耗尽'; }
    if (fuel < fuelNeed) { injury += (w.name === '白灾' ? 24 : 17) * (1 - fuel / fuelNeed); reason = '失温'; }
    run.health -= injury;
    let medicine = '';
    if (run.health > 0 && run.health < 38 && s.medicine >= 1) { s.medicine--; run.health = Math.min(100, run.health + 17); medicine = ' 自动使用药品 1 包，恢复 17 点健康。'; }
    const summary = `消耗食物 ${fmt(food)}/2 份、饮水 ${fmt(water)}/3 升、燃料 ${fmt(fuel)}/${fuelNeed.toFixed(1)} 组。${injury ? `缺口造成 ${Math.ceil(injury)} 点健康损失。` : '今天物资充足。'}${medicine}`;
    log(summary); run.notes.push(`第 ${d} 天：${summary}`); run.chart.push(Math.max(0, Math.round(run.health)));
    if (run.health <= 0) { end(reason); return; }
    run.completed++;
    if (run.completed >= 40) { end('等到救援'); return; }
    const target = run.completed === run.goal ? `你已达成 ${run.goal} 天目标，可以结算或继续生存。` : '';
    const choices = [button('迎接新的一天', '继续生存', () => { run.day++; run.period = 0; nextEvent(); })];
    if (run.completed >= run.goal) choices.push(button('结束并结算', '完成本次生存目标', () => end('达成生存目标')));
    show(`第 ${d} 天结束`, `${summary} ${target}`, choices, '夜晚 · 每日消耗');
  }
  function incident() {
    view = 'incident';
    const s = run.stock;
    const list = [
      { title:'水管结冰', text:'厨房的水管冻住了。融冰需要燃料，也可以等待气温回升。', actions:[['融冰','燃料 -1，饮水 +4',() => { s.fuel -= 1; s.water += 4; return '你烧开了冰，接到 4 升水。'; }, () => s.fuel < 1],['暂时不处理','保留燃料',() => '你拧紧水龙头，等待天气好转。']] },
      { title:'窗边漏风', text:'窗框透进冷风。可以用一套保温物资修补，减少今后的燃料消耗。', actions:[['修补窗框','保温 -1，改善小屋保暖',() => { s.insulation--; run.repair = Math.min(1.4, run.repair + .35); return '你修补了窗框，屋内暖和了一些。'; }, () => s.insulation < 1 || run.repair >= 1.4],['用旧布堵住','不消耗物资，保温效果有限',() => '你用旧布堵住缝隙。']] },
      { title:'炉火摇晃', text:'阵风让炉火忽明忽暗。可以添燃料稳定火势，也可以忍受一阵寒冷。', actions:[['添燃料','燃料 -1，健康 +5（最高 100）',() => { s.fuel--; run.health = Math.min(100, run.health + 5); return '你守着炉火，身体慢慢暖了起来。'; }, () => s.fuel < 1],['裹紧衣服','不消耗物资，健康 -3',() => { run.health -= 3; return '你裹紧衣服，仍然冻得发抖。'; }]] },
      { title:'储物架倒塌', text:'储物架摇晃了一下。可以用电池照明抢救，也可以任由部分食物滚进暗处。', actions:[['照明整理','电池 -1，保住食物',() => { s.battery--; return '手电照亮了地板，你重新整理好架子。'; }, () => s.battery < 1],['摸黑收拾','最多损失食物 2 份',() => { const n = Math.min(2,s.food); s.food -= n; return `你在黑暗中丢失了 ${n} 份食物。`; }]] },
      { title:'发霉的面包', text:'一袋面包受了潮。仔细处理能挽回一部分，但需要消耗饮水。', actions:[['清理食物','饮水 -1，食物 +3',() => { s.water--; s.food += 3; return '你清理并晾好了 3 份食物。'; }, () => s.water < 1],['舍弃它','不消耗其他物资',() => '你把受潮的部分放到门外。']] },
      { title:'广播里的天气', text:'气象台断断续续播报：寒潮仍未结束。你可以处理伤口，也可以继续休息。', actions:[['包扎冻伤','药品 -1，健康 +12（最高 100）',() => { s.medicine--; run.health = Math.min(100,run.health+12); return '你处理了冻伤。'; }, () => s.medicine < 1 || run.health >= 100],['安静休息','不消耗物资',() => '你关小广播，在炉边休息了一会儿。']] }
    ];
    const event = list[(run.day * 3 + run.period - 3) % list.length];
    show(event.title, event.text, event.actions.map(([label, detail, action, disabled]) => button(label, detail, () => { log(action()); sound.effect('pass'); advance(); }, disabled && disabled())));
  }
  function visit() {
    const isHuman = Math.random() < .55, face = choose(isHuman ? HUMANS : IMPOSTORS);
    const item = choose([{ key:'food', qty:5 }, { key:'water', qty:6 }, { key:'fuel', qty:4 }, { key:'medicine', qty:2 }]);
    const roll = Math.random(), kind = roll < .35 ? 'gift' : roll < .75 ? 'sale' : 'fraud';
    const cost = choose([{key:'food',qty:4},{key:'water',qty:5},{key:'fuel',qty:3},{key:'medicine',qty:2},{key:'battery',qty:2}].filter(x => x.key !== item.key));
    visitor = { isHuman, face, item, kind, cost, looked:false, id:`shelter-${run.day}-${run.period}` };
    sound.effect('knock');
    showKnock();
  }
  function showKnock() {
    view = 'knock';
    const v = visitor, [name, unit] = INFO[v.item.key];
    const [costName,costUnit] = INFO[v.cost.key];
    const offer = v.kind === 'gift' ? `门外的声音说要送你 ${name} ${v.item.qty}${unit}。` : `门外的声音提出用你的 ${costName} ${v.cost.qty}${costUnit}，换取 ${name} ${v.item.qty}${unit}。`;
    show('有人敲门', `${offer} 开门之前可以看猫眼；如果不开门，这次机会就会过去。`, [
      button(v.looked ? '正在看猫眼' : '从猫眼看', '只观察，不开门', () => { v.looked = true; draw(v.face, 'visitorPortrait', !v.isHuman, v.id); $('peephole').hidden = false; $('shelterScreen').className = 'shelter-screen peeking'; showKnock(); }, v.looked),
      button('打开门', '请先自己判断；给伪人开门会立即死亡', () => openDoor()),
      button('不开门', '跳过这次机会，进入下一时段', () => { log('你没有开门，敲门声渐渐远去。'); sound.effect('pass'); advance(); })
    ]);
  }
  function openDoor(silent = false) {
    $('peephole').hidden = true; $('shelterScreen').className = 'shelter-screen'; if (!silent) sound.effect('door');
    if (!visitor.isHuman) { log('你打开了门。'); end('伪人闯入', true); return; }
    view = 'trade';
    const v = visitor, [name, unit] = INFO[v.item.key];
    const [costName,costUnit] = INFO[v.cost.key];
    const text = v.kind === 'gift' ? `来客说愿意免费留下 ${name} ${v.item.qty}${unit}。` : `来客提出用你的 ${costName} ${v.cost.qty}${costUnit}，换取 ${name} ${v.item.qty}${unit}。`;
    show('来客走进门廊', text, [
      button(v.kind === 'gift' ? '收下赠品' : '同意交换', v.kind === 'gift' ? '免费' : `交出${costName} ${v.cost.qty}${costUnit}`, () => {
        if (v.kind !== 'gift') run.stock[v.cost.key] -= v.cost.qty;
        if (v.kind === 'fraud') { view = 'aftermath'; log(`对方拿走 ${costName} ${v.cost.qty}${costUnit} 后逃跑。`); sound.effect('event'); show('交易出了问题', `对方拿走 ${costName} ${v.cost.qty}${costUnit} 后逃跑，你没有收到物资。`, [button('继续', '进入下一时段', advance)]); }
        else { run.stock[v.item.key] += v.item.qty; log(`获得${name} ${v.item.qty}${unit}${v.kind === 'gift' ? '' : `，交出${costName} ${v.cost.qty}${costUnit}`}。`); sound.effect('buy'); advance(); }
      }, v.kind !== 'gift' && run.stock[v.cost.key] < v.cost.qty),
      button('谢绝并关门', '不交换、不获得物资', () => { log('你谢绝来客并关上了门。'); advance(); })
    ]);
  }
  function nextEvent() {
    if (!run) return;
    render(); sound.setMood(Math.min(4, 2 + Math.floor(run.day / 4)));
    // The first day demonstrates both the daily event system and a visitor.
    if ((run.day === 1 && run.period === 1) || (run.day > 1 && Math.random() < .25)) visit();
    else incident();
  }
  function start(config, onComplete, drawCharacter, audio) {
    complete = onComplete; draw = drawCharacter; sound = audio;
    run = { stock:{...config.stock}, money:config.money, weather:config.weather, goal:config.goal, health:Math.max(20,100-config.stress*6), day:1, period:0, completed:0, repair:0, chart:[], notes:[] };
    $('shelterLog').replaceChildren(); $('gameScreen').hidden = true; $('shelterScreen').hidden = false; $('shelterScreen').className = 'shelter-screen'; $('peephole').hidden = true;
    view = 'intro'; log('你锁好门，暴雪终于抵达。每天结束时会消耗食物、饮水和燃料。');
    show('回到避难所', '暴雪开始了。每天分上午、中午、下午，每个时段都有事件；夜里消耗物资。敲门时可以先看猫眼，给伪人开门会立即死亡。', [button('开始第一天', '上午', nextEvent)], '小屋 · 生存开始');
  }
  function stop() { run = null; $('shelterScreen').hidden = true; $('shelterScreen').className = 'shelter-screen'; $('peephole').hidden = true; }
  function grant(type) {
    if (!run) return false;
    if (type === 'coins') run.money += 1600;
    else if (type === 'supplies') Object.keys(INFO).forEach(key => { run.stock[key] += 10; });
    else return false;
    log(type === 'coins' ? '获得互动奖励：资金 +1,600。' : '获得互动奖励：所有物资各 +10。');
    if (view === 'incident') incident(); else if (view === 'trade') openDoor(true); else render();
    return true;
  }
  window.ShelterGame = { start, stop, grant };
})();
