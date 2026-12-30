(() => {
  "use strict";

  const SDK_URL = "_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";
  const MAX_SCORE = 16777215;
  const INTERACTION_COINS = 2;
  const BUCKET_PREFIX = "cube_divide_distance_v1_";
  const CACHE_MS = 15000;
  const BVID = /^BV[0-9A-Za-z]{10}$/;
  const TOKEN = /^[0-9a-f]{24}$/;
  const EMPTY_CHECK = {liked: null, coins: null, favorite: null, allowed: false};

  function issue(type) {
    return {type};
  }

  function errorText(error, ranking = false) {
    if (error?.code === 307044) return "B站请求较多，请稍后手动重试。";
    return {
      unsupported: ranking ? "在 B站 Toy 中打开即可查看在线总距离榜。" : "请在 B站 Toy 中打开并核验互动。",
      unauthorized: "请先登录 B站，再回来重试。",
      denied: "核验未获授权，请稍后重试。",
      author_mismatch: "该视频与本 Toy 作者不匹配，请联系作者。",
      video_not_found: "未找到用于验证的视频，请联系作者。",
      unconfigured: "作者尚未配置用于三连验证的视频。",
      timeout: "B站响应超时，请稍后重试。",
      invalid_response: "B站返回的数据不完整，请稍后重试。",
      account_changed: "无法确认还是原账号，本局距离已保存在本机。",
      limit: "累计距离已超过平台榜单上限 16,777,215 m，云存档仍会累计。",
      navigate: "站内跳转失败。游戏会保留在这里，请稍后重试。",
    }[error?.type] || (ranking ? "B站排行榜暂时不可用，本地记录已保留。" : "暂时无法核验 B站互动，请稍后重试。");
  }

  function timeLimit(makeRequest, ms) {
    let timer;
    return Promise.race([
      Promise.resolve().then(makeRequest),
      new Promise((_, reject) => { timer = setTimeout(() => reject(issue("timeout")), ms); }),
    ]).finally(() => clearTimeout(timer));
  }

  function httpsAvatar(value) {
    if (typeof value !== "string" || !value) return "";
    try {
      const url = new URL(value.startsWith("//") ? "https:" + value : value);
      if (url.protocol === "https:" && !url.username && !url.password) return url.href;
    } catch {}
    return "";
  }

  function blankBucket(owner) {
    return {owner, total: 0, receipts: []};
  }

  function readBucket(raw) {
    try {
      const data = JSON.parse(raw);
      if (TOKEN.test(data.owner) && Number.isSafeInteger(data.total) && data.total >= 0
          && Array.isArray(data.receipts) && data.receipts.length <= 24
          && data.receipts.every(id => typeof id === "string" && TOKEN.test(id))) return data;
    } catch {}
    throw issue("invalid_response");
  }

  function createServices({video, board, getSdk, callToken, device, lock, ms = 8000}) {
    const bucketKey = BUCKET_PREFIX + device;
    const settled = new Map();
    let verification, verifyEpoch = 0, rankCache, rankJob, rankEpoch = 0;
    let queue = Promise.resolve();
    let sessionEpoch = 0;
    let cooldown = 0;
    const call = make => timeLimit(make, ms);

    async function sdkFor(methods) {
      const sdk = await call(getSdk);
      if (!sdk || methods.some(method => typeof sdk[method] !== "function")) throw issue("unsupported");
      return sdk;
    }

    function invalidateGate() {
      verifyEpoch++;
      verification = undefined;
    }

    function invalidateRanks() {
      rankEpoch++;
      rankCache = undefined;
      rankJob = undefined;
    }

    function leave() {
      sessionEpoch++;
      invalidateGate();
      invalidateRanks();
    }

    function verify() {
      if (verification) return verification;
      const epoch = verifyEpoch;
      const job = (async () => {
        const state = {...EMPTY_CHECK};
        try {
          if (!BVID.test(video)) throw issue("unconfigured");
          const sdk = await sdkFor(["getVideoUserActions"]);
          if (epoch !== verifyEpoch) return null;
          const result = await call(() => sdk.getVideoUserActions({videos: [{bvid: video}]}));
          if (epoch !== verifyEpoch) return null;
          const item = Array.isArray(result?.items) && result.items.find(entry => entry?.bvid === video);
          if ((result?.status === "ok" || result?.status === "partial") && item?.status === "ok") {
            state.liked = typeof item.liked === "boolean" ? item.liked : null;
            state.favorite = typeof item.favorited === "boolean" ? item.favorited : null;
            state.coins = Number.isInteger(item.coinCount) && item.coinCount >= 0 ? item.coinCount : null;
          }
          if (state.liked === null || state.favorite === null || state.coins === null) {
            const status = item?.status !== "ok" && item?.status
              || (!["ok", "partial"].includes(result?.status) && result?.status)
              || "invalid_response";
            state.error = issue(status);
          }
          state.allowed = state.liked === true &&
            state.favorite === true && Number.isInteger(state.coins) && state.coins >= INTERACTION_COINS;
        } catch (error) {
          state.error = error;
        }
        return epoch === verifyEpoch ? state : null;
      })();
      verification = job;
      job.finally(() => { if (verification === job) verification = undefined; });
      return job;
    }

    async function syncDistance(record) {
      if (Date.now() < cooldown) throw {code: 307044};
      const epoch = sessionEpoch;
      const sdk = await sdkFor(["getCloudStorage", "setCloudStorage", "submitScore"]);
      const getCloud = async () => {
        const cloud = await call(() => sdk.getCloudStorage());
        if (!cloud || typeof cloud !== "object" || Array.isArray(cloud)) throw issue("invalid_response");
        if (epoch !== sessionEpoch) throw issue("account_changed");
        return cloud;
      };
      const cloud = await getCloud();
      const saved = Object.hasOwn(cloud, bucketKey) ? readBucket(cloud[bucketKey]) : null;
      if ((record.owner && saved && record.owner !== saved.owner)
          || (record.cloudSaved && !saved)
          || (record.epoch !== epoch && (!saved || record.owner !== saved.owner))) {
        throw issue("account_changed");
      }
      const bucket = saved || blankBucket(record.owner || callToken());
      record.owner = bucket.owner;
      if (!record.cloudSaved && !bucket.receipts.includes(record.receipt)) {
        bucket.total += record.distance;
        if (!Number.isSafeInteger(bucket.total)) throw issue("limit");
        bucket.receipts = [...bucket.receipts.slice(-23), record.receipt];
        await call(() => {
          if (epoch !== sessionEpoch) throw issue("account_changed");
          return sdk.setCloudStorage({[bucketKey]: JSON.stringify(bucket)});
        });
        record.cloudSaved = true;
      }
      // Devices write distinct cloud keys, so simultaneous runs preserve both distances.
      const latest = await getCloud();
      if (!Object.hasOwn(latest, bucketKey) || readBucket(latest[bucketKey]).owner !== bucket.owner) {
        throw issue("account_changed");
      }
      const total = Object.entries(latest)
        .filter(([key]) => key.startsWith(BUCKET_PREFIX))
        .reduce((sum, [, value]) => sum + readBucket(value).total, 0);
      if (!Number.isSafeInteger(total) || total > MAX_SCORE) throw issue("limit");
      const result = await call(() => {
        if (epoch !== sessionEpoch) throw issue("account_changed");
        return sdk.submitScore({board, score: total});
      });
      if (epoch !== sessionEpoch) throw issue("account_changed");
      if (!Number.isInteger(result?.score) || result.score < total || result.score > MAX_SCORE) {
        throw issue("invalid_response");
      }
      record.total = total;
      invalidateRanks();
    }

    function send(record, retry = false) {
      if (record.job) return record.job;
      if (record.state !== "new" && !(retry && record.state === "failed")) return Promise.resolve(record);
      record.state = "pending";
      const run = async () => {
        try {
          await lock(() => syncDistance(record));
          record.state = "submitted";
          record.error = null;
        } catch (error) {
          record.error = error;
          record.state = ({unsupported: "offline", limit: "limit", account_changed: "account_changed"})[error?.type] || "failed";
          if (error?.code === 307044) cooldown = Date.now() + 30000;
        } finally {
          record.job = null;
        }
        return record;
      };
      record.job = queue.then(run);
      queue = record.job;
      return record.job;
    }

    function finish(id, distance) {
      if (!Number.isSafeInteger(id) || !Number.isSafeInteger(distance) || distance <= 0) return null;
      if (!settled.has(id)) {
        settled.set(id, {distance, receipt: callToken(), owner: "", epoch: sessionEpoch, state: "new"});
      }
      return send(settled.get(id));
    }

    function retry() {
      const failed = [...settled.values()].find(record => record.state === "failed" || record.state === "pending");
      return failed ? send(failed, true) : Promise.resolve(null);
    }

    function report() {
      const records = [...settled.values()];
      return records.find(record => record.state === "failed" || record.state === "pending") || records.at(-1);
    }

    function ranks(refresh) {
      if (rankJob) return rankJob;
      if (!refresh && rankCache && Date.now() - rankCache.time < CACHE_MS) return Promise.resolve(rankCache.data);
      const epoch = rankEpoch;
      const job = (async () => {
        if (Date.now() < cooldown) throw {code: 307044};
        const sdk = await sdkFor(["getRankList", "getMyRank"]);
        const [rows, mine] = await Promise.allSettled([
          call(() => sdk.getRankList({board, period: "all", limit: 30})),
          call(() => sdk.getMyRank({board, period: "all"})),
        ]);
        if (epoch !== rankEpoch) throw issue("stale");
        if (rows.status === "rejected") throw rows.reason;
        if (!Array.isArray(rows.value)) throw issue("invalid_response");
        const data = {
          players: rows.value.filter(row => Number.isInteger(row?.rank) && row.rank > 0
            && Number.isInteger(row.score) && row.score >= 0 && row.score <= MAX_SCORE).map(row => ({
            rank: row.rank, distance: row.score, name: typeof row.nickname === "string" ? row.nickname : "",
            avatar: httpsAvatar(row.avatar),
          })),
          mine: null,
          mineError: null,
        };
        const me = mine.value;
        if (me?.ranked === false || (me?.ranked === true && Number.isInteger(me.rank) && me.rank > 0
            && Number.isInteger(me.score) && me.score >= 0 && me.score <= MAX_SCORE)) data.mine = me;
        else data.mineError = mine.reason || issue("invalid_response");
        rankCache = {time: Date.now(), data};
        return data;
      })().catch(error => {
        if (error?.code === 307044) cooldown = Date.now() + 30000;
        throw error;
      }).finally(() => { if (rankJob === job) rankJob = undefined; });
      rankJob = job;
      return job;
    }

    return {verify, invalidateGate, leave, finish, retry, report, ranks};
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {createServices, httpsAvatar};
    return;
  }

  function randomToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function browserDevice() {
    const key = "cube-divide-toy-device-v1";
    try {
      const found = localStorage.getItem(key);
      if (TOKEN.test(found)) return found;
      const created = randomToken();
      localStorage.setItem(key, created);
      return localStorage.getItem(key) || created;
    } catch {
      return randomToken();
    }
  }

  const config = globalThis.CubeDivideToyConfig;
  const device = browserDevice();
  const online = true;
  const sdkLoad = online && !globalThis.toy ? new Promise(resolve => {
    const sdk = document.createElement("script");
    sdk.src = SDK_URL;
    sdk.async = true;
    sdk.onload = sdk.onerror = resolve;
    document.head.append(sdk);
  }) : Promise.resolve();
  const services = createServices({
    ...config, device, callToken: randomToken,
    getSdk: async () => online && (globalThis.toy || (await sdkLoad, globalThis.toy)),
    lock: run => navigator.locks ? navigator.locks.request(BUCKET_PREFIX + device, run) : run(),
  });

  const byId = id => document.getElementById(id);
  const dialog = byId("toy-panel");
  const gatePanel = byId("toy-gate");
  const leaderboard = byId("toy-leaderboard");
  const verificationStatus = byId("toy-verification");
  const verifyButton = byId("toy-check");
  const videoButton = byId("toy-video");
  const rows = byId("toy-ranks");
  const mine = byId("toy-mine");
  const refreshButton = byId("toy-refresh");
  const syncText = byId("toy-sync");
  const retryButton = byId("toy-retry");
  const number = new Intl.NumberFormat("zh-CN");
  const meters = value => number.format(value) + " m";
  let engine, screen = "", gateRequest, panelEpoch = 0, away = false, openingVideo = false;

  function open(kind, title) {
    panelEpoch++;
    screen = kind;
    byId("toy-title").textContent = title;
    gatePanel.hidden = kind !== "gate";
    leaderboard.hidden = kind !== "ranks";
    if (!dialog.open) dialog.showModal();
    byId("toy-close").focus();
  }

  function close() {
    panelEpoch++;
    screen = "";
    gateRequest = null;
    openingVideo = false;
    services.invalidateGate();
    if (dialog.open) dialog.close();
    byId("canvas").focus();
  }

  function cancelPanel() {
    const request = gateRequest;
    close();
    if (request?.command === "access") engine?.("access_cancel", request.id);
  }

  function setCheck(state, checking = false) {
    const yesNo = value => value === null ? "待核验" : value ? "已完成" : "未完成";
    const checks = [
      [state.liked === true, yesNo(state.liked)],
      [state.coins !== null && state.coins >= INTERACTION_COINS, state.coins === null ? "待核验" : state.coins + " / 2 枚"],
      [state.favorite === true, yesNo(state.favorite)],
    ];
    byId("toy-checklist").querySelectorAll("dd").forEach((label, i) => {
      label.textContent = checks[i][1];
      label.classList.toggle("checked", checks[i][0]);
    });
    const revival = gateRequest?.command === "revive";
    const canCheck = online && BVID.test(config.video);
    verifyButton.disabled = checking || !canCheck;
    videoButton.disabled = !canCheck;
    verifyButton.textContent = checking ? "核验中…" : revival ? "核验并复活" : "核验并解锁";
    verificationStatus.textContent = checking ? "正在核验 B站三连…"
      : state.error ? errorText(state.error)
      : state.allowed ? "三连核验通过。" : "点赞、投 2 枚币并收藏后回来核验。";
  }

  async function checkGate(activate = true) {
    if (screen !== "gate" || away || !gateRequest) return;
    const request = gateRequest;
    const epoch = panelEpoch;
    setCheck(EMPTY_CHECK, true);
    const state = await services.verify();
    if (!state || epoch !== panelEpoch || gateRequest !== request || away) return;
    setCheck(state);
    if (activate && state.allowed) {
      close();
      engine?.(request.command, request.id);
    }
  }

  function openGate(command, id, value = "") {
    services.invalidateGate();
    gateRequest = {command, id};
    const revival = command === "revive";
    open("gate", revival ? "以 " + value + " 复活" : "解锁第三关及无尽模式");
    byId("toy-requirement").textContent = revival
      ? "完成指定视频的三连并投 2 枚币后，每局可用挡板数值复活一次。"
      : "完成指定视频的三连并投 2 枚币，即可解锁第三关及后续关卡和无尽模式。";
    setCheck(EMPTY_CHECK);
    if (online && BVID.test(config.video)) void checkGate();
    else setCheck({...EMPTY_CHECK, error: issue(online ? "unconfigured" : "unsupported")});
  }

  function renderSync() {
    const record = services.report();
    retryButton.hidden = record?.state !== "failed";
    retryButton.disabled = record?.state === "pending";
    syncText.textContent = record?.state === "pending" ? "正在同步本局距离…"
      : record?.state === "submitted" ? "最近一局已计入线上累计。"
      : record?.error ? errorText(record.error, true) : "";
  }

  function playerRow(player) {
    const row = document.createElement("li");
    const rank = document.createElement("span");
    const avatar = document.createElement("span");
    const name = document.createElement("span");
    const distance = document.createElement("strong");
    rank.textContent = String(player.rank);
    avatar.className = "toy-avatar";
    avatar.textContent = Array.from(player.name.trim())[0] || "·";
    avatar.setAttribute("aria-hidden", "true");
    if (player.avatar) {
      const image = document.createElement("img");
      image.alt = "";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => image.remove(), {once: true});
      image.src = player.avatar;
      avatar.append(image);
    }
    name.className = "toy-name";
    name.textContent = player.name || "B站玩家";
    distance.textContent = meters(player.distance);
    row.append(rank, avatar, name, distance);
    return row;
  }

  async function readRanks(refresh = false) {
    const epoch = panelEpoch;
    refreshButton.disabled = true;
    rows.replaceChildren();
    mine.textContent = "正在读取总距离榜…";
    try {
      const data = await services.ranks(refresh);
      if (epoch !== panelEpoch || screen !== "ranks") return;
      rows.replaceChildren(...data.players.map(playerRow));
      mine.textContent = data.mine?.ranked ? "我的排名  #" + data.mine.rank + " · " + meters(data.mine.score)
        : data.mine ? (data.players.length ? "我还未上榜" : "榜单暂无成绩") : errorText(data.mineError, true);
    } catch (error) {
      if (epoch === panelEpoch && screen === "ranks") {
        mine.textContent = error?.type === "stale" ? "排行数据已更新，点击刷新查看。" : errorText(error, true);
      }
    } finally {
      if (epoch === panelEpoch && screen === "ranks") refreshButton.disabled = !online;
    }
  }

  function openLeaderboard(distance) {
    open("ranks", "B站总距离榜");
    byId("toy-local-distance").textContent = "本机累计 " + meters(distance);
    rows.replaceChildren();
    renderSync();
    if (online) void readRanks();
    else {
      refreshButton.disabled = true;
      mine.textContent = errorText(issue("unsupported"), true);
    }
  }

  globalThis.CubeDivideToy = Object.freeze({
    attachGame: callback => { engine = callback; },
    openAccess: id => openGate("access", id),
    openRevival: (id, value) => openGate("revive", id, value),
    openLeaderboard,
    finishRun(id, distance) {
      if (!online) return;
      services.finish(id, distance)?.then(() => { if (screen === "ranks") renderSync(); });
      if (screen === "ranks") renderSync();
    },
  });

  byId("toy-close").addEventListener("click", cancelPanel);
  dialog.addEventListener("cancel", event => { event.preventDefault(); cancelPanel(); });
  dialog.addEventListener("keydown", event => event.stopPropagation());
  verifyButton.addEventListener("click", () => { void checkGate(); });
  videoButton.addEventListener("click", () => {
    const sdk = globalThis.toy;
    if (!online || !BVID.test(config.video) || typeof sdk?.navigate !== "function") {
      verificationStatus.textContent = errorText(issue("unsupported"));
      return;
    }
    const epoch = panelEpoch;
    const failed = () => {
      if (epoch !== panelEpoch) return;
      openingVideo = false;
      verificationStatus.textContent = errorText(issue("navigate"));
    };
    services.invalidateGate();
    openingVideo = true;
    setCheck(EMPTY_CHECK);
    try {
      Promise.resolve(sdk.navigate({type: "video", id: config.video})).catch(failed);
    } catch {
      failed();
    }
  });
  refreshButton.addEventListener("click", () => { void readRanks(true); });
  retryButton.addEventListener("click", async () => {
    const request = services.retry();
    renderSync();
    await request;
    if (screen === "ranks") renderSync();
  });

  function leave() {
    if (away) return;
    away = true;
    engine?.("access_leave", 0);
    services.leave();
  }

  function returned() {
    if (document.hidden || (!away && !openingVideo)) return;
    away = false;
    openingVideo = false;
    if (screen === "gate" && online && BVID.test(config.video)) void checkGate(gateRequest?.command === "access");
    if (screen === "ranks" && online) {
      mine.textContent = "点击刷新可查看当前账号的排名。";
      rows.replaceChildren();
    }
  }

  window.addEventListener("blur", leave);
  window.addEventListener("focus", returned);
  document.addEventListener("visibilitychange", () => document.hidden ? leave() : returned());
})();
