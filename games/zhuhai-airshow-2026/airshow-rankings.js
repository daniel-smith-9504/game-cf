(() => {
  // 下标加一即 Toy 榜号。已有成绩的航线和机型编号不能改序或复用。
  const boards = ['star', 'heart', 'loop', 'spiral', 'cobra'];
  const aircraftIds = ['j10c', 'j20a', 'j35a', 'j50', 'j16', 'y20b', 'yy20a', 'j35', 'j15t', 'kj600',
    'jl15', 'z20j', 'z8c', 'z20f', 'su35s', 'su30sm', 'l15e', 'j16d', 'kj500a', 'h6k', 'wl10b', 'ag600', 'z9'];
  const names = new Map(window.AirshowCatalog.aircraft.map(item => [item.id, item.name]));
  const $ = id => document.getElementById(id);
  const dialog = $('rankings-dialog');
  const course = $('ranking-course');
  const status = $('player-rank-status');
  const list = $('player-rank-list');
  const table = $('player-rank-table');
  const presets = window.AirshowFlight.presets;
  const community = window.AirshowCommunity;
  const reads = new Map();
  const submitted = new WeakSet();
  let selection = 0;
  let report = null;

  // 原生榜只存整数。保留 0 至 10000 给未编码数据，低两位记录达成该成绩的机型。
  const base = 10100;
  function pack(points, aircraft) {
    const code = aircraftIds.indexOf(aircraft) + 1;
    return code && Number.isInteger(points) && points >= 0 && points <= 10000 ? base + points * 100 + code : null;
  }

  function unpack(value) {
    if (!Number.isInteger(value) || value < base || value >= base + 10001 * 100) return null;
    const code = (value - base) % 100;
    const aircraft = names.get(aircraftIds[code - 1]);
    return { points: Math.floor((value - base) / 100), aircraft: aircraft || '机型未记录' };
  }

  function rankRow(rank, nickname, score) {
    const row = document.createElement('tr');
    for (const text of [rank, nickname, score.aircraft, score.points + ' 分']) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    }
    return row;
  }

  async function showPlayerScores() {
    if (!dialog.open || !community.follows()) return;
    const version = ++selection;
    list.replaceChildren();
    table.hidden = true;
    $('rank-retry').hidden = true;
    const board = boards.indexOf(course.value) + 1;
    if (!board) return;
    status.textContent = '正在读取玩家成绩…';
    try {
      if (!reads.has(board)) {
        const request = community.request('getRankList', { board, period: 'all', limit: 20 }).then(rows => {
          if (!Array.isArray(rows)) throw new Error();
          return rows;
        }).catch(error => {
          if (reads.get(board) === request) reads.delete(board);
          throw error;
        });
        reads.set(board, request);
      }
      const rows = await reads.get(board);
      if (version !== selection || !dialog.open || !community.follows()) return;
      let previous = -1;
      let rank = 0;
      let count = 0;
      // 平台按整数降序，低位仅用于读出机型；游戏里相同飞行得分使用同一名次。
      for (const row of rows) {
        const score = unpack(row.score);
        if (!score) continue;
        count++;
        if (score.points !== previous) rank = count;
        previous = score.points;
        list.append(rankRow(rank, row.nickname, score));
      }
      status.textContent = count ? '' : '这条航线还没有玩家成绩。';
      table.hidden = !count;
    } catch (error) {
      if (version !== selection || !dialog.open) return;
      status.textContent = Number(error?.code) === 307044 ? 'B站玩家榜繁忙，请稍后重试。' : '暂时无法读取 B 站玩家榜。';
      $('rank-retry').hidden = false;
    }
  }

  function open(preset) {
    if (!community.follows()) return;
    course.value = boards.includes(preset) ? preset : boards[0];
    if (!dialog.open) dialog.showModal();
    showPlayerScores();
  }

  async function submit(current) {
    const board = boards.indexOf(current.preset) + 1;
    if (!current.eligible || current.training || !community.follows() || submitted.has(current)) return;
    if (!board) {
      $('score-status').textContent = '本航线不参加玩家排名。';
      return;
    }
    const score = pack(current.points, current.aircraft);
    if (score === null) return;
    submitted.add(current);
    $('score-retry').hidden = true;
    $('score-status').textContent = '正在提交本次玩家榜成绩…';
    try {
      const result = await community.request('submitScore', { board, score });
      const best = unpack(result?.score);
      reads.delete(board);
      if (report === current) $('score-status').textContent = best
        ? presets[current.preset].label + ' · 个人最高 ' + best.points + ' 分（' + best.aircraft + '）' : '玩家榜成绩已提交。';
      if (dialog.open && course.value === current.preset) showPlayerScores();
    } catch (error) {
      submitted.delete(current);
      if (report === current) {
        $('score-status').textContent = Number(error?.code) === 307044 ? 'B站玩家榜繁忙，稍后可重试提交。' : '本次玩家榜成绩暂未提交成功。';
        $('score-retry').hidden = false;
      }
    }
  }

  for (const id of boards) course.add(new Option(presets[id].label, id));
  course.addEventListener('change', showPlayerScores);
  $('rank-retry').addEventListener('click', showPlayerScores);
  $('score-retry').addEventListener('click', () => { if (report) submit(report); });
  dialog.addEventListener('close', () => { selection++; reads.clear(); });
  window.addEventListener('airshow-rewards-change', () => { if (dialog.open && !community.follows()) dialog.close(); });

  window.AirshowRankings = {
    open,
    finish(current) {
      report = current;
      $('score-status').textContent = '';
      $('score-retry').hidden = true;
      submit(current);
    }
  };
})();
