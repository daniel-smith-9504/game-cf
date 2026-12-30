// 未结算战局保存在当前浏览器。只保存游戏进度，不保存 B 站互动核验结果。
(function (root) {
  class FishSave {
    constructor(storage, key = 'mmy-fatfish-earth-run-v1') {
      this.key = key;
      try { this.storage = storage === undefined ? root.localStorage : storage; }
      catch { this.storage = null; }
    }
    load() {
      try {
        const raw = this.storage?.getItem(this.key);
        if (!raw || raw.length > 500000) return null;
        const saved = JSON.parse(raw);
        return saved?.version === 1 && typeof saved.runId === 'string' && saved.runId.length > 0
          && saved.runId.length < 100 && Number.isFinite(saved.savedAt)
          && Number.isFinite(saved.snapshot?.state?.elapsed) && Number.isFinite(saved.snapshot?.state?.fish?.hp)
          && Number.isSafeInteger(saved.snapshot?.state?.bossRank) ? saved : null;
      } catch { return null; }
    }
    write(game, runId, paused) {
      const snapshot = game.exportRun(paused);
      if (!snapshot || !this.storage) return false;
      try {
        this.storage.setItem(this.key, JSON.stringify({ version: 1, savedAt: Date.now(), runId, snapshot }));
        return true;
      } catch { return false; }
    }
    clear() {
      try { this.storage?.removeItem(this.key); } catch { /* 禁用存储时继续游玩 */ }
    }
  }
  root.FishSave = FishSave;
  if (typeof module !== 'undefined') module.exports = FishSave;
})(typeof window !== 'undefined' ? window : globalThis);
