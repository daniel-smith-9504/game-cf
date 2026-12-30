(() => {
  'use strict';

  const BOARD = 1; // This Toy's campaign total. The bridge supplies the owning Toy automatically.
  const { get: sdk, call: callSdk } = window.multiplierToy;
  const SDK_SCORE_MAX = 16777215;
  const LEVEL_SCORE_MAX = 23000;
  const CLOUD_KEY = 'multiplier_campaign_score_v1_';
  const ACCOUNT_KEY = 'multiplier_campaign_scope_v1';
  const LOCAL_KEY = 'multiplier-local-score-v1-';
  const RANK_CACHE_MS = 10000;
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const format = (value) => value.toLocaleString('zh-CN');
  const byId = (id) => document.getElementById(id);

  function scoreRun(hp, birds) {
    const remaining = Number.isFinite(hp) ? Math.ceil(Math.max(0, Math.min(100, hp))) : 0;
    const count = integer(birds, 0, Number.MAX_SAFE_INTEGER) ? birds : 70;
    return { hp: remaining, birds: count, score: 10000 + remaining * 60 + Math.max(0, 70 - count) * 100 };
  }

  function parseRecord(raw) {
    if (typeof raw !== 'string') return null;
    let data;
    try { data = JSON.parse(raw); } catch { return null; }
    if (!isObject(data) || !integer(data.hp, 0, 100) || !integer(data.birds, 0, 1000) || !integer(data.score, 10000, LEVEL_SCORE_MAX)) return null;
    return scoreRun(data.hp, data.birds).score === data.score ? data : null;
  }

  function errorMessage(error) {
    const code = error?.code;
    if (Number(code) === 307044) return '请求较频繁，请稍后手动重试。';
    if (code === 'timeout' || error?.name === 'AbortError') return '连接超时，请稍后重试。';
    if (code === 'session') return 'Toy 会话已变更。';
    if (code === 'cloud_record') return '云端关卡记录格式异常。';
    if (code === 'score_range') return '总分超出 Toy 榜单允许的整数范围。';
    if (Number(code) === 401 || /login|unauthorized|登录|游客/i.test(String(error?.message ?? ''))) return '请在 B 站登录后重试。';
    return '暂时无法连接 Toy，请稍后重试。';
  }

  function sessionError() {
    return Object.assign(new Error('Toy session changed'), { code: 'session' });
  }

  async function withBrowserLock(task) {
    if (typeof navigator.locks?.request !== 'function' || !window.AbortController) return task();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await navigator.locks.request(`multiplier-board:${location.pathname}`, { signal: controller.signal }, () => {
        clearTimeout(timer);
        return task();
      });
    } finally {
      clearTimeout(timer);
    }
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function create(levels) {
    const dialog = byId('rankDialog');
    const openButton = byId('rankOpen');
    const retryButton = byId('rankRetry');
    const refreshButton = byId('rankRefresh');
    const source = byId('rankSource');
    const local = levels.map((_, index) => {
      try { return parseRecord(localStorage.getItem(LOCAL_KEY + (index + 1))); } catch { return null; }
    });
    const keys = levels.map((_, index) => CLOUD_KEY + (index + 1));
    const cloudKeys = [ACCOUNT_KEY, ...keys];
    const pending = new Map();
    let currentRun, cloudBook, syncJob, readJob;
    let accountStamp = null;
    let accountEpoch = 0;
    let rankRevision = 0;
    let rankReadAt = -Infinity;

    const sum = (records) => records.reduce((total, record) => total + (record?.score ?? 0), 0);
    const belongsHere = (job, api = sdk()) => job.bridge === api && (job.epoch === accountEpoch || job.stamp);

    function paintBook() {
      const records = cloudBook ?? local;
      const total = format(sum(records));
      const progress = `${records.filter(Boolean).length}/${levels.length}`;
      byId('campaignTotal').value = total;
      byId('campaignScope').textContent = cloudBook ? '云端' : '本机';
      byId('clearedCount').textContent = `${progress} 关`;
      source.options[0].textContent = cloudBook ? 'B站云端' : '当前本机';
      source.disabled = !cloudBook;
      const detail = source.value === 'local' ? local : records;
      byId('rankTotal').textContent = format(sum(detail));
      byId('rankClear').textContent = `${detail.filter(Boolean).length}/${levels.length}`;
      if (!dialog.open) return;
      byId('rankLevels').replaceChildren(...levels.map((level, index) => {
        const record = detail[index];
        const row = element('div', 'rank-level');
        const name = `${index + 1}. ${level.name}`;
        row.append(element('span', '', name), element('strong', '', record ? format(record.score) : '未通关'));
        if (record) row.title = `${name} · 剩余血量 ${record.hp} · 用鸟 ${record.birds}`;
        return row;
      }));
    }

    function syncMessage(message) {
      byId('rankSync').textContent = message;
      const failed = [...pending.values()].some((job) => job.retry && belongsHere(job));
      retryButton.hidden = !failed;
      retryButton.disabled = Boolean(syncJob);
      openButton.textContent = failed ? '成绩待同步' : '总分榜';
    }

    function saveLocal(index, record) {
      try {
        const key = LOCAL_KEY + (index + 1);
        const existing = parseRecord(localStorage.getItem(key));
        if ((existing?.score ?? 0) > (local[index]?.score ?? 0)) local[index] = existing;
        if (record.score <= (local[index]?.score ?? 0)) return;
        local[index] = record;
        localStorage.setItem(key, JSON.stringify(record));
      } catch {
        if (record.score > (local[index]?.score ?? 0)) local[index] = record;
      }
    }

    function start(index) {
      currentRun = { index, birds: 0, engaged: false };
      byId('birdsUsed').textContent = '用鸟 0';
      byId('runScore').textContent = '';
    }

    function use(count) {
      if (!currentRun || !integer(count, 0, 1000)) return;
      if (!currentRun.engaged) {
        currentRun.engaged = true;
        currentRun.bridge = sdk();
        currentRun.epoch = accountEpoch;
        currentRun.stamp = accountStamp;
      }
      currentRun.birds += count;
      byId('birdsUsed').textContent = `用鸟 ${currentRun.birds}`;
    }

    function finish(won, hp) {
      const run = currentRun;
      currentRun = null;
      if (!run) return;
      const record = scoreRun(hp, run.birds);
      byId('runScore').textContent = `本关 ${won ? format(record.score) : '0'} 分 · 血量 ${record.hp} · 用鸟 ${record.birds}`;
      if (!won) return;
      saveLocal(run.index, record);
      paintBook();
      if (run.engaged && !run.bridge && run.epoch === accountEpoch) run.bridge = sdk();
      if (!run.bridge || !belongsHere(run)) {
        syncMessage('本机关卡成绩已保存。');
        return;
      }
      const earlier = pending.get(run.index);
      if (earlier && earlier.record.score >= record.score) return;
      pending.set(run.index, { ...run, record, retry: false, mayHaveSaved: false });
      submitReady();
    }

    async function readCloud(api) {
      const values = await callSdk(() => api.getCloudStorage(cloudKeys));
      if (!isObject(values)) throw Object.assign(new Error('Invalid storage'), { code: 'cloud_record' });
      const stamp = values[ACCOUNT_KEY];
      if (stamp !== undefined && (typeof stamp !== 'string' || !/^scope_[a-z0-9-]{12,64}$/i.test(stamp))) {
        throw Object.assign(new Error('Invalid account scope'), { code: 'cloud_record' });
      }
      const records = keys.map((key) => {
        if (values[key] === undefined) return null;
        const record = parseRecord(values[key]);
        if (!record) throw Object.assign(new Error('Invalid level record'), { code: 'cloud_record' });
        return record;
      });
      return { stamp: stamp ?? null, records };
    }

    function submitReady() {
      if (syncJob) return syncJob;
      const api = sdk();
      const epoch = accountEpoch;
      const batch = [...pending.values()].filter((job) => !job.retry && belongsHere(job, api));
      if (!batch.length) return Promise.resolve();
      const checkSession = () => {
        if (sdk() !== api || accountEpoch !== epoch) throw sessionError();
      };
      syncMessage('正在同步本次通关成绩…');

      syncJob = withBrowserLock(async () => {
        checkSession();
        if (!['getCloudStorage', 'setCloudStorage', 'submitScore'].every((key) => typeof api?.[key] === 'function')) throw new Error('Toy SDK unavailable');
        const { records, stamp } = await readCloud(api);
        checkSession();
        const eligible = batch.filter((job) => !job.stamp || job.stamp === stamp || !stamp && job.mayCreateStamp && job.epoch === epoch);
        if (!eligible.length) return '帐号已切换，本机成绩已保留。';
        const updates = {};
        let targetStamp = stamp;
        let needsRank = eligible.some((job) => job.mayHaveSaved && (records[job.index]?.score ?? 0) >= job.record.score);
        for (const job of eligible) {
          if (job.record.score <= (records[job.index]?.score ?? 0)) continue;
          records[job.index] = job.record;
          updates[keys[job.index]] = JSON.stringify(job.record);
          job.mayHaveSaved = true;
          needsRank = true;
        }
        const total = sum(records);
        if (!integer(total, 0, SDK_SCORE_MAX)) throw Object.assign(new Error('Unsupported total'), { code: 'score_range' });
        if (Object.keys(updates).length) {
          if (!targetStamp) {
            const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
            targetStamp = `scope_${id}`;
            updates[ACCOUNT_KEY] = targetStamp;
          }
          for (const job of eligible) {
            job.stamp = targetStamp;
            job.mayCreateStamp = !stamp;
          }
          await callSdk(() => api.setCloudStorage(updates));
          checkSession();
        }
        cloudBook = records;
        accountStamp = targetStamp;
        paintBook();
        if (!needsRank) return '本次未刷新云端最高分。';
        const result = await callSdk(() => api.submitScore({ board: BOARD, score: total }));
        checkSession();
        if (!integer(result?.score, total, SDK_SCORE_MAX)) throw new Error('Invalid submit score response');
        rankRevision++;
        rankReadAt = -Infinity;
        return `已同步榜单总分 ${format(result.score)} 分。`;
      }).then((message) => {
        for (const job of batch) {
          if (pending.get(job.index) === job) pending.delete(job.index);
        }
        syncMessage(message);
      }, (error) => {
        for (const job of batch) {
          if (pending.get(job.index) !== job) continue;
          if (!belongsHere(job)) pending.delete(job.index);
          else job.retry = true;
        }
        syncMessage(`${errorMessage(error)}本机成绩已保留。`);
      }).finally(() => {
        syncJob = null;
        retryButton.disabled = false;
        if ([...pending.values()].some((job) => !job.retry && belongsHere(job))) submitReady();
      });
      retryButton.disabled = true;
      return syncJob;
    }

    function renderRanks(items) {
      const rows = [];
      for (const item of items) {
        if (!integer(item?.rank, 1, Number.MAX_SAFE_INTEGER) || !integer(item.score, 0, SDK_SCORE_MAX) || typeof item.nickname !== 'string') continue;
        const row = element('li', 'rank-item');
        row.append(element('span', 'rank-place', String(item.rank)));
        row.append(element('span', 'rank-name', item.nickname), element('strong', '', format(item.score)));
        rows.push(row);
      }
      byId('rankList').replaceChildren(...rows);
      return rows.length;
    }

    function loadRanks(force = false) {
      if (readJob) return readJob;
      if (!force && performance.now() - rankReadAt < RANK_CACHE_MS) return Promise.resolve();
      const api = sdk();
      if (typeof api?.getRankList !== 'function') {
        byId('rankStatus').textContent = '当前是本地预览或 Toy 尚未连接，可查看各关本机成绩。';
        byId('rankMine').textContent = '';
        byId('rankList').replaceChildren();
        return Promise.resolve();
      }
      const revision = rankRevision;
      const epoch = accountEpoch;
      const params = { board: BOARD, period: 'all' };
      byId('rankStatus').textContent = '正在读取总榜…';
      refreshButton.disabled = true;
      readJob = Promise.allSettled([
        callSdk(() => api.getRankList({ ...params, limit: 20 })),
        typeof api.getMyRank === 'function' ? callSdk(() => api.getMyRank(params)) : Promise.reject(new Error('No rank API')),
        syncJob ? syncJob.then(() => null) : typeof api.getCloudStorage === 'function' ? readCloud(api) : Promise.resolve(null)
      ]).then(([list, mine, saved]) => {
        if (api !== sdk() || epoch !== accountEpoch) return;
        if (revision === rankRevision && saved.status === 'fulfilled' && saved.value) {
          cloudBook = saved.value.records;
          accountStamp = saved.value.stamp;
          paintBook();
        }
        if (list.status === 'fulfilled' && Array.isArray(list.value)) {
          byId('rankStatus').textContent = renderRanks(list.value) ? '本 Toy 总榜前 20 名' : '暂无上榜玩家。';
          if (revision === rankRevision) rankReadAt = performance.now();
        } else {
          byId('rankStatus').textContent = `总榜读取失败。${errorMessage(list.reason)}`;
          byId('rankList').replaceChildren();
        }
        const rank = mine.status === 'fulfilled' ? mine.value : null;
        if (rank?.ranked === false) byId('rankMine').textContent = '我的排名 · 尚未上榜';
        else if (rank?.ranked === true && integer(rank.rank, 1, Number.MAX_SAFE_INTEGER) && integer(rank.score, 0, SDK_SCORE_MAX)) {
          byId('rankMine').textContent = `我的排名 · 第 ${rank.rank} 名 · ${format(rank.score)} 分`;
        } else byId('rankMine').textContent = `我的排名暂不可用。${errorMessage(mine.reason)}`;
        if (saved.status === 'rejected' && !syncJob && !pending.size) syncMessage(`云端关卡成绩读取失败。${errorMessage(saved.reason)}`);
      }).finally(() => {
        readJob = null;
        refreshButton.disabled = false;
      });
      return readJob;
    }

    openButton.addEventListener('click', () => {
      dialog.showModal();
      paintBook();
      loadRanks();
    });
    byId('rankClose').addEventListener('click', () => dialog.close());
    source.addEventListener('change', paintBook);
    refreshButton.addEventListener('click', () => loadRanks(true));
    retryButton.addEventListener('click', () => {
      for (const job of pending.values()) if (belongsHere(job)) job.retry = false;
      submitReady();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      accountEpoch++;
      rankReadAt = -Infinity;
      cloudBook = null;
      accountStamp = null;
      for (const [index, job] of pending) {
        if (!job.stamp) pending.delete(index);
        else job.retry = true;
      }
      paintBook();
      byId('rankList').replaceChildren();
      byId('rankMine').textContent = '';
      byId('rankStatus').textContent = '返回后可点刷新，读取当前帐号的总榜。';
      syncMessage(pending.size ? '有本次会话的成绩等待重试。' : '');
    });

    paintBook();
    window.multiplierToy.ready();
    return { start, use, finish };
  }

  window.multiplierScore = { create };
})();
