(() => {
  const byId = id => document.getElementById(id);
  const clamp = (n, max = 100) => Math.min(max, Math.max(0, n));
  const fixed = (n, digits = 0) => Number(n).toFixed(digits);
  const value = (n, unit, digits = 0) => fixed(n, digits) + ' ' + unit;
  const labels = { S: '航展王牌', A: '优秀飞行员', B: '合格表演', C: '险象环生', D: '飞行事故', F: '紧急中止' };
  const scoreStorageKey = 'airshow-toy-scores-v2';
  const ink = {
    paper: '#0d1922', plot: '#132330', grid: '#2b424f', planned: '#8daac1',
    flight: '#b5ecbb', text: '#e5eef6', secondary: '#aec1ce', row: '#192b39'
  };

  function matchingPreset(points) {
    // 只按实际规划坐标认定预设，文件里的航线名称可以由玩家修改。
    return Object.entries(window.AirshowFlight.presets).find(([, preset]) =>
      points?.length === preset.points.length && preset.points.every((point, index) => point.equals(points[index])))?.[0] || '';
  }

  function similarity(reference, actual) {
    if (actual.length < 3) return 0;
    const meanDistance = (a, b) => a.reduce((total, point) => {
      const distance = Math.min(...b.map(other => Math.hypot(point.x - other.x, point.y - other.y)));
      return total + distance / a.length;
    }, 0);
    return clamp(100 - (meanDistance(reference, actual) + meanDistance(actual, reference)) * 4.2);
  }

  function evaluate({ aircraft, route, target, mode, objective, flown, telemetry: t, peak, name, formation, smoke, manual,
    automaticUsed = false, pilotChanged = false, routeAssist = false, weather = 'clear', events = false }) {
    // 飞行航线按世界尺度展开，报告及涂鸦判分使用原规划坐标。
    const planned = route.planningRoute || route;
    const reference = planned.curve.getSpacedPoints(100);
    const actual = flown.filter((_, index) => index % Math.max(1, Math.floor(flown.length / 120)) === 0)
      .map(point => route.toPlan ? route.toPlan(point) : point);
    const incident = t.state === 'incident';
    const visitedGates = t.gatesVisited ?? 0;
    const missedGates = (t.nextGateIndex ?? visitedGates) - visitedGates;
    const completion = Math.round(t.progress * 100);
    const safety = clamp(t.structure - Math.max(0, peak.g - aircraft.stats.g) * 4.4 - (incident ? 29 : 0));
    const precision = clamp(100 - (manual ? (t.pathError || 0) * 11 : peak.deviation * 12));
    const spectacle = clamp(51 + flightVariety(actual) * 10 + (smoke !== 'off' ? 15 : 0) + (formation > 1 ? 8 : 0) - route.risks.length * 1.6);
    const likeness = target ? Math.round(similarity(target.curve.getSpacedPoints(100), actual)) : null;
    const flightScore = manual ? completion * .44 + precision * .36 + safety * .14 + spectacle * .06
      : completion * .42 + safety * .34 + precision * .24;
    const rawScore = route.quick ? completion * (.7 + precision * .0015 + safety * .0015)
      : mode === 'graffiti' && likeness !== null ? flightScore * .52 + likeness * .48 : flightScore;
    const score = Math.round(rawScore);
    const aborted = /中止/.test(t.reason || t.event);
    const missed = manual && /空域|时限/.test(t.reason);
    // 自动预演的 S 衡量航线执行，平飞和不喷彩烟也有机会拿满评级。
    const previewReady = t.state === 'complete' && completion === 100 && safety >= 90 && !peak.blackout;
    const grade = aborted ? 'F' : missed ? 'C' : incident ? 'D'
      : score >= 92 && (manual || previewReady) ? 'S' : score >= 83 ? 'A' : score >= 69 ? 'B' : 'C';
    const completed = t.state === 'complete' && completion === 100 && t.gatesTotal > 0 && visitedGates === t.gatesTotal;
    const missionMet = mode === 'challenge' && objective && aircraft.id === objective.aircraft
      && (likeness ?? 100) >= 77 && !incident && (!objective.maxG || peak.g <= objective.maxG)
      && (!objective.maxTime || t.time <= objective.maxTime) && (!objective.formation || formation === objective.formation)
      && (!objective.requiresSmoke || smoke !== 'off') && (manual || completed) && (!objective.rolls || t.rollsCompleted >= objective.rolls);
    const stars = mode === 'challenge' ? (missionMet ? (score >= 88 ? 3 : score >= 75 ? 2 : 1) : 0) : null;
    let comment = '地面摄影师完整拍到了这条航线，终于不用靠剪辑救场。';
    if (aborted) comment = '表演已经叫停。地勤为这个决定鼓了掌。';
    else if (/黑视/.test(t.reason || t.pilot) || peak.blackout) comment = '飞行员申请关灯休息，调查组决定先替他关掉演习。';
    else if (/界/.test(t.reason)) comment = '观众还在原地，航线已经先一步离开了表演区。';
    else if (completion < 100 && t.structure > 65) comment = missedGates > 0
      ? '本局按实际穿过的航门计分。' : '轨迹有创意，航点还在等你。';
    else if (incident || t.structure < 68) comment = '飞行员展现了勇气，机务组展现了连夜加班的决心。';
    else if (mode === 'graffiti' && likeness >= 84) comment = '看台观众认出了图案，彩烟本场表现比主持词更直观。';
    else if (aircraft.role === 'heavy' && route.maxCurvature > .09) comment = '机务工程师看完表演，已经把下次例行检查提前了。';
    const points = Math.round(clamp(rawScore) * 100);
    // 排行需要全程手动。自动接管的演习照常生成成绩和回放。
    const eligible = Boolean(manual && completed && !aborted && !automaticUsed);
    // 成绩按飞行条件比较。保留旧版无复位成绩的分类键，让已有个人最佳可以继续读取。
    const signature = JSON.stringify(reference.map(point => [point.x, point.y, point.z].map(n => Number(n.toFixed(2)))));
    let hash = 2166136261;
    for (const character of signature) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
    const category = [routeAssist ? 'assisted' : 'manual', route.quick ? 'training' : 'normal', mode, objective?.key || '',
      aircraft.id, hash, route.length.toFixed(2), formation, weather, Boolean(events),
      t.hasSpeedReference ? 'calibrated' : 'game', 'clean'].join(':');
    const ranking = {
      version: 2, category, points, score, eligible, completed, aircraft: aircraft.id, mode, weather,
      preset: matchingPreset(planned.curve.points), routeHash: String(hash),
      events: Boolean(events), routeAssist: Boolean(routeAssist), training: Boolean(route.quick),
      seconds: Number(t.time.toFixed(3)), gates: visitedGates, gatesTotal: t.gatesTotal || 0,
      peakG: Number(peak.g.toFixed(2)), createdAt: new Date().toISOString()
    };
    let best = null;
    let storageAvailable = true;
    try {
      const parsed = JSON.parse(localStorage.getItem(scoreStorageKey) || '[]');
      const records = Array.isArray(parsed) ? parsed.filter(record => record?.version === 2 && record.eligible
        && Number.isFinite(record.points) && record.points >= 0 && record.points <= 10000) : [];
      if (eligible) {
        records.push(ranking);
        records.sort((a, b) => b.points - a.points || a.seconds - b.seconds);
        localStorage.setItem(scoreStorageKey, JSON.stringify(records.slice(0, 100)));
      }
      const matching = records.filter(record => record.category === category);
      if (matching.length) best = Math.max(...matching.map(record => record.points));
    } catch {
      storageAvailable = false;
    }
    const bestLabel = storageAvailable ? (best === null ? '—' : best + ' / 10000') : '本地存储不可用';
    const cells = [
      ['飞行得分', points + ' / 10000'], ['同科目个人最佳', bestLabel], ['综合评分', score + ' / 100'],
      ['航线完成度', completion + '%'], ['飞行时间', value(t.time, '秒', 1)],
      ['最高空速', value(peak.speed, 'km/h')], ['最大判定过载', value(peak.g, 'G', 1)], ['最高高度', value(peak.altitude, 'm')],
      [aircraft.role === 'drone' ? '飞控状态' : '飞行员状态', t.pilot], ['机体结构', Math.round(t.structure) + '%'], ['演习结果', t.reason || t.status],
      ['飞行安全', Math.round(safety) + ' / 100'], ['表演观赏性', Math.round(spectacle) + ' / 100'], ['动作精准度', Math.round(precision) + ' / 100']
    ];
    if (likeness !== null) cells.push(['目标航迹相似度', Math.round(likeness) + '%']);
    if (mode === 'challenge') cells.push(['任务达成', missionMet ? '已达到挑战要求' : '目标未达成']);
    cells.push(['模拟速度依据', t.hasSpeedReference ? '公开速度校准' : '游戏平衡参数']);
    if (t.gatesTotal > 0) {
      cells.push(['通过航点', visitedGates + ' / ' + t.gatesTotal]);
      if (missedGates > 0) cells.push(['漏过航门', missedGates + ' 道']);
      cells.push(['平均航线偏差', value((t.pathError || 0) * (t.metersPerUnit || window.AirshowFlight.worldMeters), 'm', 1)]);
      if (objective?.rolls || t.rollsCompleted) cells.push(['完整滚转', (t.rollsCompleted || 0) + ' 次']);
    }
    return { aircraft, reference, actual, grade, title: labels[grade], comment, name, cells, stars, formation, manual, pilotChanged,
      score, points, ranking, best, storageAvailable };
  }

  function flightVariety(points) {
    let angle = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i].clone().sub(points[i - 1]);
      const b = points[i + 1].clone().sub(points[i]);
      if (a.lengthSq() && b.lengthSq()) angle += a.angleTo(b);
    }
    return Math.min(3.4, angle);
  }

  function plot(report, width = 1000, height = 214) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = ink.plot;
    context.fillRect(0, 0, width, height);
    const frame = { x: 24, y: 43, width: width - 48, height: height - 56 };
    const unitY = frame.height / 43;
    const unitX = ['star', 'heart'].includes(report.ranking.preset) ? Math.min(frame.width / 96, unitY) : frame.width / 96;
    context.lineWidth = 1;
    context.strokeStyle = ink.grid;
    for (let i = 0; i <= 12; i++) {
      const x = frame.x + frame.width * i / 12;
      context.beginPath(); context.moveTo(x, frame.y); context.lineTo(x, frame.y + frame.height); context.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const y = frame.y + frame.height * i / 4;
      context.beginPath(); context.moveTo(frame.x, y); context.lineTo(frame.x + frame.width, y); context.stroke();
    }
    const drawLine = (points, color, dash) => {
      context.beginPath();
      context.lineWidth = 3;
      context.setLineDash(dash);
      context.strokeStyle = color;
      points.forEach((point, i) => {
        const x = frame.x + frame.width * .5 + point.x * unitX;
        const y = frame.y + (43 - point.y) * unitY;
        if (i) context.lineTo(x, y);
        else context.moveTo(x, y);
      });
      context.stroke();
    };
    drawLine(report.reference, ink.planned, [6, 7]);
    drawLine(report.actual, ink.flight, []);
    context.font = '20px "Microsoft YaHei", sans-serif';
    context.fillStyle = ink.text;
    context.fillText('计划航线', 49, 30);
    context.fillText('实际轨迹', 181, 30);
    context.strokeStyle = ink.planned;
    context.setLineDash([4, 4]);
    context.beginPath(); context.moveTo(24, 24); context.lineTo(42, 24); context.stroke();
    context.strokeStyle = ink.flight;
    context.setLineDash([]);
    context.beginPath(); context.moveTo(156, 24); context.lineTo(174, 24); context.stroke();
    return canvas;
  }

  function render(report) {
    byId('report-details').open = false;
    byId('report-dialog').scrollTop = 0;
    byId('report-grade').textContent = report.grade;
    byId('report-grade').dataset.grade = report.grade;
    byId('report-name').textContent = report.title + ' · ' + report.aircraft.name;
    byId('report-comment').textContent = '「' + report.comment + '」';
    const pilot = report.pilotChanged ? '手动／自动切换' : report.manual ? (report.ranking.routeAssist ? '图案辅助' : '手动操纵') : '自动预演';
    const subtitle = [pilot, report.name, report.aircraft.country, report.aircraft.affiliation];
    if (report.formation > 1) subtitle.push('三机编队');
    if (report.stars !== null) subtitle.push('★'.repeat(report.stars) + '☆'.repeat(3 - report.stars));
    byId('report-stars').textContent = subtitle.join(' · ');
    // 摘要和展开后的遥测取同一份报告数据。
    const readings = new Map(report.cells);
    byId('debrief-points').textContent = report.points;
    const completion = byId('debrief-completion');
    completion.textContent = readings.get('航线完成度') ?? '—';
    if (readings.has('通过航点')) {
      const gates = document.createElement('small');
      gates.textContent = readings.get('通过航点').replace(' / ', '/') + ' 门';
      completion.append(' ', gates);
    }
    byId('debrief-time').textContent = readings.get('飞行时间') ?? '—';
    byId('report-plot').replaceChildren(plot(report));
    byId('report-data').replaceChildren(...report.cells.map(([label, reading]) => {
      const cell = document.createElement('div');
      cell.className = 'report-cell';
      const caption = document.createElement('span');
      const content = document.createElement('b');
      caption.textContent = label;
      content.textContent = reading;
      cell.append(caption, content);
      return cell;
    }));
  }

  function image(report, view) {
    const canvas = document.createElement('canvas');
    canvas.width = 1040;
    canvas.height = 1000 + Math.max(0, Math.ceil(report.cells.length / 3) - 5) * 55;
    const c = canvas.getContext('2d');
    c.fillStyle = ink.paper;
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = ink.flight;
    c.font = 'bold 24px "Microsoft YaHei", sans-serif';
    c.fillText('珠海航展 2026  /  数字飞行表演中心', 32, 43);
    c.font = 'bold 42px "Microsoft YaHei", sans-serif';
    c.fillText(report.grade + '  ' + report.title + ' · ' + report.aircraft.name, 32, 102);
    c.font = '22px "Microsoft YaHei", sans-serif';
    c.fillStyle = ink.text;
    c.fillText(report.name + ' · ' + report.aircraft.affiliation + ' · 游戏演习', 32, 140);
    c.font = '18px "Microsoft YaHei", sans-serif';
    c.fillText(report.comment, 32, 171);
    if (view?.width && view.height) {
      const height = 285;
      const viewWidth = Math.min(976, view.width / view.height * height);
      c.drawImage(view, (1040 - viewWidth) / 2, 194, viewWidth, height);
    }
    c.drawImage(plot(report, 976, 184), 32, 494);
    for (const [i, [label, reading]] of report.cells.entries()) {
      const x = 32 + (i % 3) * 328;
      const y = 695 + 55 * Math.floor(i / 3);
      c.fillStyle = ink.row;
      c.fillRect(x, y, 317, 47);
      c.fillStyle = ink.secondary;
      c.font = '15px "Microsoft YaHei", sans-serif';
      c.fillText(label, x + 12, y + 17);
      c.fillStyle = ink.text;
      c.font = 'bold 17px "Microsoft YaHei", sans-serif';
      c.fillText(reading, x + 12, y + 36, 295);
    }
    c.fillStyle = ink.planned;
    c.font = '16px "Microsoft YaHei", sans-serif';
    c.fillText('数字航展演习记录 · 参数及表演结果均为游戏设定', 32, canvas.height - 14);
    return canvas;
  }

  window.AirshowReport = { evaluate, render, image, matchingPreset };
})();

