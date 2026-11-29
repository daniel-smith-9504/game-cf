(function (root) {
  "use strict";


  const limit = 10;
  let sdkLoad = null;

  function currentSdk() {
    const sdk = root.toy;
    return sdk && (typeof sdk.getRankList === "function" || typeof sdk.getCloudStorage === "function") ? sdk : null;
  }

  async function getSdk() {
    const sdk = currentSdk();
    if (sdk) return sdk;
    if (root.parent === root || root.location.protocol !== "https:" ||
        !/(^|\.)bilibilitoy\.com$/.test(root.location.hostname)) return null;
    if (!sdkLoad) {
      sdkLoad = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = "../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";
        const finish = sdk => {
          root.clearTimeout(timer);
          if (!sdk) script.remove();
          resolve(sdk);
        };
        const timer = root.setTimeout(() => finish(null), 10000);
        script.onload = () => finish(currentSdk());
        script.onerror = () => finish(null);
        document.head.append(script);
      }).then(loaded => {
        if (!loaded) sdkLoad = null;
        return loaded;
      });
    }
    return sdkLoad;
  }

  function createScoreBoard(board, period = "all", personalTitle = "我的最好成绩") {
    const accounts = new Map();
    let immediateSubmission = null;

    async function accountId(sdk) {
      if (!sdk.getUserProfile) return null;
      try {
        const profile = await sdk.getUserProfile();
        return profile && profile.toyOpenId || null;
      } catch (_) { return null; }
    }

    function flushScore(sdk, owner, state) {
      if (!state.submission && state.score !== null) {
        state.submission = (async () => {
          let updated = false;
          try {
            while (state.score !== null) {
              const best = await sdk.getMyRank({board, period});
              if (owner && await accountId(sdk) !== owner) break;
              const score = state.score;
              if (!best.ranked || score > best.score) {
                await sdk.submitScore({board, score});
                updated = true;
              }
              if (state.score === score) state.score = null;
            }
          } catch (_) {
            // Keep the score in this session so reopening the board can retry it.
          }
          return updated;
        })().finally(() => { state.submission = null; });
      }
      return state.submission;
    }

    async function submit(score) {
      if (!Number.isInteger(score) || score < 0 || score > 16777215) return;
      const sdk = await getSdk();
      if (!sdk) return;
      const owner = await accountId(sdk);
      const state = accounts.get(owner) || {score: null, submission: null};
      if (owner) accounts.set(owner, state);
      state.score = state.score === null ? score : Math.max(state.score, score);
      const update = flushScore(sdk, owner, state);
      if (!owner) {
        // Older containers may omit toyOpenId. Never replay this score later.
        immediateSubmission = update;
        await update;
        if (immediateSubmission === update) immediateSubmission = null;
      }
    }

    function personalMessage(error) {
      const reason = error && (error.type || error.code);
      if (reason === "not_logged_in") return "登录 B 站后可查看自己的成绩和排名。";
      return "个人成绩暂时无法加载，请稍后重试。";
    }

    async function drawRankings(el, content, sdk) {
      const top = el("section", "toy-wood-top");
      top.append(el("h4", "", "前 10 名"));
      const personal = el("section", "toy-wood-personal");
      personal.append(el("h4", "", personalTitle));
      const [leaders, mine] = await Promise.allSettled([
        sdk.getRankList({board, period, limit}), sdk.getMyRank({board, period})
      ]);

      if (leaders.status === "fulfilled" && leaders.value.length) {
        const list = el("ol", "wood-scores toy-wood-scores");
        for (const entry of leaders.value.slice(0, limit)) {
          const row = el("li", "");
          row.value = entry.rank;
          const line = el("div", "toy-wood-score-line");
          line.append(el("span", "toy-wood-name", entry.nickname || "B 站玩家"),
            el("strong", "toy-wood-score", entry.score + " 分"));
          row.append(line);
          list.append(row);
        }
        top.append(list);
      } else {
        top.append(el("p", "", leaders.status === "fulfilled"
          ? "暂时还没有上榜成绩。" : "排行暂时无法加载，请稍后重试。"));
      }

      if (mine.status === "fulfilled") {
        const best = mine.value;
        personal.append(el("p", "", best.ranked ? "第 " + best.rank + " 名 · " + best.score + " 分" : "暂无上榜成绩。"));
      } else {
        personal.append(el("p", "", personalMessage(mine.reason)));
      }
      const pending = el("p", "toy-wood-pending");
      personal.append(pending);
      content.replaceChildren(top, personal);
      return pending;
    }

    function renderSyncStatus(status, state) {
      status.hidden = !state || state.score === null;
      status.textContent = state && state.submission ? "正在同步成绩…" : "有成绩待同步，重新打开榜单可重试。";
    }

    async function loadRankings(el, content, status) {
      const sdk = await getSdk();
      if (!sdk) {
        status.textContent = "请在哔哩哔哩 App 内打开 Toy 查看排行榜。";
        return;
      }

      const owner = accounts.size ? await accountId(sdk) : null;
      const state = accounts.get(owner);
      const update = state ? flushScore(sdk, owner, state) : immediateSubmission;
      let pending = await drawRankings(el, content, sdk);
      renderSyncStatus(pending, state);
      if (!update) return;
      const updated = await update;
      if (!content.isConnected) return;
      if (updated) pending = await drawRankings(el, content, sdk);
      renderSyncStatus(pending, state);
    }

    function render(el) {
      const content = el("div", "toy-wood-rankings");
      const status = el("p", "", "正在加载排行榜…");
      status.setAttribute("role", "status");
      content.append(status);
      loadRankings(el, content, status).catch(() => {
        status.textContent = "排行暂时无法加载，请稍后重试。";
        content.replaceChildren(status);
      });
      return content;
    }

    return {submit, render};
  }

  root.BallBattle.getToySdk = getSdk;
  root.BallBattle.toyWoodTowerLeaderboard = createScoreBoard(1);
  root.BallBattle.createToyScoreBoard = createScoreBoard;
})(globalThis);
