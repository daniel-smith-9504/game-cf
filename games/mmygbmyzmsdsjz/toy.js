'use strict';

// Board 1 belongs to the current Toy. It stores each player's best finished run.
const TOY_RANK_BOARD = 1;
const TOY_RANK_LIMIT = 50;
const TOY_SCORE_MIN = -16777216;
const TOY_SCORE_MAX = 16777215;
const SUPPORT_COINS = 2;
const TARGET_BVID = document.querySelector('meta[name="toy-support-bvid"]')?.content.trim() || '';
const TOY_TIMEOUT = 6200;
const TOY_RANK_CACHE = 12000;

function toyApi() {
  return location.protocol === 'file:' ? undefined : window.toy;
}

function toyCall(call) {
  let timer;
  return Promise.race([
    Promise.resolve().then(call),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('toy_timeout')), TOY_TIMEOUT);
    }),
  ]).finally(() => clearTimeout(timer));
}

function toyError(error) {
  const code = error?.code ?? error?.status ?? error?.type;
  const detail = String(error?.message ?? error?.msg ?? error ?? '');
  if (Number(code) === 307044) return '请求较频繁，请稍后重试。';
  if (Number(code) === 401 || code === 'unauthorized' || /unauthorized|login|未登录|登录/i.test(detail)) return '请在 B 站登录后重试。';
  if (/toy_timeout|timeout/i.test(detail)) return '连接超时，请稍后重试。';
  if (code === 'unsupported' || /unsupported/i.test(detail)) return '请在支持此功能的 B 站 Toy 中打开。';
  return '请求失败，请稍后重试。';
}

function createToyFeatures() {
  const $ = id => document.getElementById(id);
  const supportDialog = $('support-dialog');
  const rankDialog = $('rank-dialog');
  const links = [...document.querySelectorAll('[data-toy-support]')];
  const format = new Intl.NumberFormat('zh-CN');
  const validScore = score => Number.isInteger(score) && score >= TOY_SCORE_MIN && score <= TOY_SCORE_MAX;
  const validPlace = rank => Number.isInteger(rank) && rank > 0;
  const configured = /^BV[A-Za-z0-9]{10}$/.test(TARGET_BVID);
  const labels = ['关注作者', '点赞视频', '投 2 币', '收藏视频'];
  const uploadRecords = new WeakMap();
  const gate = {
    ok: false, flags: [], version: 0, job: null,
    message: configured ? '' : '目标视频待配置。当前每区提供 1 箱。',
  };
  let rankCache;
  let rankJob;
  let rankVersion = 0;
  let lastReturn = -Infinity;
  let displayedRun;

  function paintSupport() {
    for (const link of links) {
      link.classList.toggle('support-active', gate.ok);
    }
    const title = gate.ok ? '∞ 无限物资已解锁' : '解锁无限物资';
    $('field-support').textContent = title;
    $('support-button-title').textContent = title;
    $('support-button-subtitle').textContent = gate.ok ? '查看验证状态' : '关注＋三连（2 币）';
    $('support-status').textContent = gate.message || '每区 1 箱物资。完成下列条件可解锁连续补箱。';
    $('support-video').disabled = !configured;
    $('support-check').disabled = !configured || Boolean(gate.job);
    for (const [index, label] of labels.entries()) {
      const flag = gate.flags[index];
      const row = $('support-condition-' + index);
      row.dataset.verified = String(flag === true);
      row.textContent = label + (flag === true ? ' · 已验证' : flag === false ? ' · 待完成' : ' · 未验证');
    }
  }

  function invalidateSupport(message = '') {
    gate.version++;
    gate.ok = false;
    gate.flags = [];
    gate.message = message;
    paintSupport();
  }

  function verifySupport() {
    if (document.hidden) return Promise.resolve(false);
    if (gate.job?.version === gate.version) return gate.job.promise;
    if (!configured) {
      invalidateSupport('目标视频待配置。当前每区提供 1 箱。');
      return Promise.resolve(false);
    }
    const api = toyApi();
    if (typeof api?.getAuthorRelation !== 'function' || typeof api?.getVideoUserActions !== 'function') {
      invalidateSupport('请在 B 站 Toy 中登录后验证。当前每区提供 1 箱。');
      return Promise.resolve(false);
    }
    const version = ++gate.version;
    const wait = gate.job?.promise;
    const job = { version, promise: null };
    gate.job = job;
    gate.ok = false;
    gate.flags = [];
    gate.message = '正在核对关注和视频互动…';
    paintSupport();
    job.promise = Promise.resolve(wait).then(async () => {
      if (version !== gate.version || document.hidden) return false;
      const replies = await Promise.allSettled([
        toyCall(() => api.getAuthorRelation()),
        toyCall(() => api.getVideoUserActions({ videos: [{ bvid: TARGET_BVID }] })),
      ]);
      if (version !== gate.version || document.hidden) return false;
      const [relation, actions] = replies.map(reply => reply.status === 'fulfilled' ? reply.value : null);
      const item = Array.isArray(actions?.items) ? actions.items.find(entry => entry?.bvid === TARGET_BVID) : null;
      const videoValid = (actions?.status === 'ok' || actions?.status === 'partial') && item?.status === 'ok';
      const knownBoolean = value => typeof value === 'boolean' ? value : null;
      gate.flags = [
        relation?.status === 'ok' ? knownBoolean(relation.data?.isFollowing) : null,
        videoValid ? knownBoolean(item.liked) : null,
        videoValid && Number.isInteger(item.coinCount) && item.coinCount >= 0 ? item.coinCount >= SUPPORT_COINS : null,
        videoValid ? knownBoolean(item.favorited) : null,
      ];
      gate.ok = gate.flags.every(flag => flag === true);
      const status = [relation?.status, actions?.status, item?.status];
      const failure = replies.find(reply => reply.status === 'rejected');
      if (gate.ok) gate.message = '已验证。本区打破一箱后会继续补箱。';
      else if (failure) gate.message = toyError(failure.reason) + ' 当前每区仍为 1 箱。';
      else if (status.includes('unauthorized')) gate.message = '请在 B 站登录后重新验证。';
      else if (status.includes('unsupported')) gate.message = '当前环境不支持互动验证。';
      else if (status.includes('author_mismatch')) gate.message = '目标视频需由本 Toy 作者投稿或联合投稿。';
      else if (status.includes('video_not_found')) gate.message = '目标视频暂不可用。';
      else if (gate.flags.includes(null)) gate.message = 'B 站未返回完整互动状态，当前每区仍为 1 箱。';
      else gate.message = '完成剩余条件后回来验证。当前每区为 1 箱。';
      return gate.ok;
    }).catch(error => {
      if (version === gate.version) gate.message = toyError(error);
      return false;
    }).finally(() => {
      if (gate.job === job) {
        gate.job = null;
        paintSupport();
      }
    });
    return job.promise;
  }

  function navigateToVideo() {
    if (!configured) return;
    const api = toyApi();
    if (typeof api?.navigate !== 'function') {
      invalidateSupport('站内跳转需要从 B 站 Toy 打开。');
      return;
    }
    invalidateSupport('完成互动后返回游戏，将重新验证。');
    const version = gate.version;
    const failed = error => {
      if (gate.version !== version || gate.job?.version === version) return;
      gate.message = '视频跳转失败。' + toyError(error);
      paintSupport();
    };
    try {
      // Keep this call in the click stack to retain Bilibili's user gesture.
      const request = api.navigate({ type: 'video', id: TARGET_BVID });
      void toyCall(() => request).catch(failed);
    } catch (error) {
      failed(error);
    }
  }

  function invalidateRanks() {
    rankVersion++;
    rankCache = null;
  }

  function renderRanks(list, mine) {
    const rows = $('rank-rows');
    rows.replaceChildren();
    if (Array.isArray(list)) {
      for (const item of list.slice(0, TOY_RANK_LIMIT)) {
        if (!validPlace(item?.rank) || !validScore(item.score) || typeof item.nickname !== 'string') continue;
        const row = document.createElement('li');
        const place = document.createElement('b');
        const name = document.createElement('span');
        const score = document.createElement('strong');
        place.textContent = format.format(item.rank);
        name.textContent = item.nickname;
        score.textContent = format.format(item.score);
        row.append(place, name, score);
        if (typeof item.avatar === 'string' && /^https:\/\//i.test(item.avatar)) {
          try {
            const url = new URL(item.avatar);
            if (url.protocol === 'https:' && !url.username && !url.password) {
              const avatar = document.createElement('img');
              avatar.src = url.href;
              avatar.alt = '';
              avatar.loading = 'lazy';
              avatar.referrerPolicy = 'no-referrer';
              avatar.addEventListener('error', () => avatar.remove(), { once: true });
              name.prepend(avatar);
            }
          } catch {
            // A malformed avatar URL does not prevent the score from showing.
          }
        }
        rows.append(row);
      }
      $('rank-status').textContent = rows.childElementCount ? '全站总榜 · 每人最高单局总分' : '暂时还没有上榜成绩。';
    }
    $('rank-mine').textContent = mine?.ranked === false ? '我的排名 · 尚未上榜' :
      mine?.ranked === true && validPlace(mine.rank) && validScore(mine.score) ?
        '我的排名 · 第 ' + format.format(mine.rank) + ' 名 · ' + format.format(mine.score) + ' 分' :
        '我的排名暂不可用，登录后可刷新。';
  }

  function loadRanks(force = false) {
    if (rankJob) return rankJob;
    if (!force && rankCache && performance.now() - rankCache.at < TOY_RANK_CACHE) {
      renderRanks(rankCache.list, rankCache.mine);
      return Promise.resolve();
    }
    const api = toyApi();
    $('rank-rows').replaceChildren();
    $('rank-mine').textContent = '';
    if (typeof api?.getRankList !== 'function') {
      $('rank-status').textContent = '请从 B 站 Toy 打开，查看在线总分榜。';
      return Promise.resolve();
    }
    const version = rankVersion;
    $('rank-refresh').disabled = true;
    $('rank-status').textContent = '正在读取总分榜…';
    const filter = { board: TOY_RANK_BOARD, period: 'all' };
    rankJob = Promise.allSettled([
      toyCall(() => api.getRankList({ ...filter, limit: TOY_RANK_LIMIT })),
      typeof api.getMyRank === 'function' ? toyCall(() => api.getMyRank(filter)) : Promise.resolve(null),
    ]).then(([listResult, mineResult]) => {
      if (version !== rankVersion) {
        $('rank-status').textContent = '点击刷新查看最新总分榜。';
        return;
      }
      const list = listResult.status === 'fulfilled' ? listResult.value : null;
      const mine = mineResult.status === 'fulfilled' ? mineResult.value : null;
      renderRanks(list, mine);
      if (Array.isArray(list)) rankCache = { list, mine, at: performance.now() };
      else $('rank-status').textContent = '总分榜读取失败。' + toyError(listResult.reason);
    }).finally(() => {
      rankJob = null;
      $('rank-refresh').disabled = false;
    });
    return rankJob;
  }

  function paintUpload(run, message, retry = false) {
    if (displayedRun !== run) return;
    $('score-upload-status').textContent = message;
    $('score-upload-retry').hidden = !retry;
  }

  async function uploadRun(run) {
    const record = uploadRecords.get(run);
    if (!record || record.busy || record.done) return;
    if (!validScore(record.score)) {
      paintUpload(run, '本局已保存在本机。在线总分榜支持 -16,777,216 至 16,777,215 的整数分。');
      return;
    }
    const api = toyApi();
    if (typeof api?.submitScore !== 'function') {
      paintUpload(run, '已保存本机成绩。从 B 站 Toy 打开后可上传在线总分。', location.protocol !== 'file:');
      return;
    }
    record.busy = true;
    paintUpload(run, '正在上传本局总分…');
    try {
      const reply = await toyCall(() => api.submitScore({ board: TOY_RANK_BOARD, score: record.score }));
      if (reply?.status && reply.status !== 'ok') throw reply;
      if (!validScore(reply?.score) || reply.score < record.score) throw new Error('invalid score');
      record.done = true;
      invalidateRanks();
      paintUpload(run, '总分已同步 · 在线最高 ' + format.format(reply.score) + ' 分');
    } catch (error) {
      paintUpload(run, '上传未完成，已保留本机成绩。' + toyError(error), true);
    } finally {
      record.busy = false;
    }
  }

  function submitFinishedRun(run, score) {
    if (uploadRecords.has(run)) return;
    displayedRun = run;
    uploadRecords.set(run, { score, busy: false, done: false });
    void uploadRun(run);
  }

  function returned() {
    if (document.hidden || performance.now() - lastReturn < 320) return;
    lastReturn = performance.now();
    invalidateRanks();
    void verifySupport();
  }

  function init(pause) {
    for (const link of links) link.addEventListener('click', () => {
      pause();
      supportDialog.showModal();
      paintSupport();
    });
    for (const link of document.querySelectorAll('[data-toy-rank]')) link.addEventListener('click', () => {
      pause();
      rankDialog.showModal();
      void loadRanks();
    });
    $('support-video').addEventListener('click', navigateToVideo);
    $('support-check').addEventListener('click', verifySupport);
    $('rank-refresh').addEventListener('click', () => void loadRanks(true));
    $('score-upload-retry').addEventListener('click', () => void uploadRun(displayedRun));
    window.addEventListener('load', returned, { once: true });
    window.addEventListener('blur', () => {
      lastReturn = -Infinity;
      invalidateSupport();
    });
    window.addEventListener('focus', returned);
    window.addEventListener('pageshow', event => { if (event.persisted) returned(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        lastReturn = -Infinity;
        invalidateSupport();
        invalidateRanks();
      } else {
        returned();
      }
    });
    paintSupport();
  }

  return {
    get unlimited() { return gate.ok; },
    get modalOpen() { return supportDialog.open || rankDialog.open; },
    verifySupport,
    submitFinishedRun,
    init,
  };
}
