(function (root) {
  "use strict";
  const api = root.BallBattle;
  const prefix = "arena_cards_device_";

  const randomId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join("");
  const monthOf = date => new Date(date + 8 * 3600000).toISOString().slice(0, 7);
  const boardIds = {all: 3, month: 4};
  let queue = Promise.resolve();
  function exclusive(work) {
    const run = () => navigator.locks ? navigator.locks.request(prefix, work) : work();
    queue = queue.catch(() => {}).then(run);
    return queue;
  }

  // A device writes only its own contribution. Two devices can finish matches
  // simultaneously without overwriting one another's points in cloud storage.
  async function account(sdk) {
    let device = root.localStorage.getItem(prefix);
    if (!device) {
      device = randomId();
      root.localStorage.setItem(prefix, device);
    }
    const key = prefix + device;
    const values = await sdk.getCloudStorage([key]);
    let shard;
    if (values[key] != null) shard = JSON.parse(values[key]);
    else {
      shard = {owner: randomId(), total: 0, month: "", monthly: 0};
      await sdk.setCloudStorage({[key]: JSON.stringify(shard)});
    }
    return {key, shard};
  }

  function checkpoint(owner) {
    return prefix + "local_" + owner;
  }

  function newer(a, b) {
    // This shard has one writer; both snapshots are absolute checkpoints.
    return b && b.total > a.total ? b : a;
  }

  async function sync(sdk, expectedOwner) {
    const {key, shard} = await account(sdk);
    if (expectedOwner && expectedOwner !== shard.owner) throw Error("账号已切换");
    const copy = JSON.parse(root.localStorage.getItem(checkpoint(shard.owner)) || "null");
    const next = newer(shard, copy);
    if (next !== shard) await sdk.setCloudStorage({[key]: JSON.stringify(next)});
    root.localStorage.setItem(checkpoint(shard.owner), JSON.stringify(next));
    const values = await sdk.getCloudStorage();
    const month = monthOf(Date.now());
    let total = 0, monthly = 0;
    for (const [name, raw] of Object.entries(values)) {
      if (!name.startsWith(prefix)) continue;
      const value = JSON.parse(raw);
      total += value.total;
      if (value.month === month) monthly += value.monthly;
    }
    await Promise.all(Object.entries({all: total, month: monthly}).map(async ([period, score]) => {
      if (!score) return;
      const board = boardIds[period];
      const best = await sdk.getMyRank({board, period});
      if ((!best.ranked || best.score < score) && (period !== "month" || monthOf(Date.now()) === month)) {
        await sdk.submitScore({board, score});
      }
    }));
  }

  async function save(points, owner, completed) {
    if (!points) return "";
    if (!owner) return "本局未连接 B 站账号，成绩仅在本局显示。";
    let recorded = false;
    try {
      await exclusive(async () => {
        const localKey = checkpoint(owner);
        const previous = JSON.parse(root.localStorage.getItem(localKey));
        const month = monthOf(completed);
        const next = {owner, total: previous.total + points, month,
          monthly: (previous.month === month ? previous.monthly : 0) + points};
        root.localStorage.setItem(localKey, JSON.stringify(next));
        recorded = true;
        await sync(await api.getToySdk(), owner);
      });
      return "积分已累计。";
    } catch (_) {
      return recorded ? "积分已暂存，打开积分榜可重试同步。" : "积分未能保存。";
    }
  }

  api.toyArenaPoints = {
    async connect() {
      const sdk = await api.getToySdk();
      if (!sdk) return null;
      return exclusive(async () => {
        const {shard} = await account(sdk);
        const key = checkpoint(shard.owner);
        root.localStorage.setItem(key, JSON.stringify(newer(shard, JSON.parse(root.localStorage.getItem(key)))));
        return shard.owner;
      }).catch(() => null);
    },
    save,
    async render(el, period, container) {
      const sdk = await api.getToySdk();
      if (!sdk) {
        container.textContent = "请在哔哩哔哩 App 内打开 Toy 查看积分榜。";
        return;
      }
      let warning = "";
      try { await exclusive(() => sync(sdk)); }
      catch (_) { warning = "积分暂未同步，可重新打开榜单重试。"; }
      const board = api.createToyScoreBoard(boardIds[period], period, "我的累计积分");
      container.replaceChildren(board.render(el));
      if (warning) container.append(el("p", "", warning));
    }
  };
})(globalThis);
