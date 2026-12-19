// Bilibili Toy 官方浏览器 SDK。未运行在 Toy 宿主或响应不完整时，互动奖励一律锁定。
(function (root) {
  class FishToy {
    constructor(config, provider = () => root.toy) {
      this.config = config; this.provider = provider; this.checkJob = null; this.submitJob = null;
      this.follow = false; this.triple = false; this.message = '等待 B 站 Toy 核验';
    }
    api() { return this.provider(); }
    call(task) {
      let timer;
      return Promise.race([Promise.resolve().then(task), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('接口超时')), 8000); })]).finally(() => clearTimeout(timer));
    }
    async check() {
      if (this.checkJob) return this.checkJob;
      this.checkJob = this._check().finally(() => { this.checkJob = null; });
      return this.checkJob;
    }
    async _check() {
      this.follow = this.triple = false;
      const api = this.api(), bvid = this.config.videoBvid;
      if (typeof api?.getAuthorRelation !== 'function') { this.message = '请在 B 站 Toy 中登录后核验'; return this.status(); }
      const tasks = [this.call(() => api.getAuthorRelation())];
      if (bvid && typeof api.getVideoUserActions === 'function') tasks.push(this.call(() => api.getVideoUserActions({ videos: [{ bvid }] })));
      const [relation, actions] = await Promise.allSettled(tasks);
      this.follow = relation.status === 'fulfilled' && relation.value?.status === 'ok' && relation.value.data?.isFollowing === true;
      const video = actions?.status === 'fulfilled' ? actions.value : null;
      const item = Array.isArray(video?.items) ? video.items.find(x => typeof x?.bvid === 'string' && x.bvid.toUpperCase() === bvid.toUpperCase()) : null;
      this.triple = !!bvid && (video?.status === 'ok' || video?.status === 'partial') && item?.status === 'ok'
        && item.liked === true && Number.isInteger(item.coinCount) && item.coinCount >= 1 && item.favorited === true;
      const failure = item?.status !== 'ok' ? item?.status : video?.status;
      this.message = !bvid ? '视频尚未配置，三连开局奖励暂不可领取'
        : this.triple ? '三连已核验，开局随机解锁两个技能'
          : typeof api.getVideoUserActions !== 'function' ? '当前 Toy 环境不支持视频互动核验'
            : failure === 'unauthorized' ? '请登录 B 站后检查三连'
              : failure === 'author_mismatch' ? '该视频不是本 Toy 作者投稿或联合投稿，暂不能核验三连'
                : failure === 'video_not_found' ? '未找到指定视频，请核对 BV 号'
                  : failure === 'unsupported' ? '当前 Toy 环境暂不支持三连核验'
                    : actions?.status === 'rejected' ? '视频互动核验失败，请返回 Toy 后重试'
                      : !item ? '没有收到匹配此 BV 号的核验结果'
                        : '还需完成指定视频的点赞、投至少 1 枚币和收藏';
      return this.status();
    }
    status() { return { follow: this.follow, triple: this.triple, message: this.message }; }
    async checkFollow() {
      this.follow = false;
      const api = this.api();
      if (typeof api?.getAuthorRelation !== 'function') return false;
      try { const result = await this.call(() => api.getAuthorRelation()); this.follow = result?.status === 'ok' && result.data?.isFollowing === true; }
      catch { this.follow = false; }
      return this.follow;
    }
    async submitRun(runId, runScore) {
      if (this.submitJob) return this.submitJob;
      this.submitJob = this._submitRun(runId, runScore).finally(() => { this.submitJob = null; });
      return this.submitJob;
    }
    async _submitRun(runId, runScore) {
      const api = this.api(), key = this.config.cloudKey;
      if (!['getCloudStorage', 'setCloudStorage', 'submitScore'].every(name => typeof api?.[name] === 'function')) throw Error('仅 B 站 Toy 登录玩家可提交总分');
      if (!Number.isSafeInteger(runScore) || runScore < 0 || !runId) throw Error('本局成绩无效');
      const saved = await this.call(() => api.getCloudStorage([key]));
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw Error('云存档读取失败');
      let record = { total: 0, lastRunId: '' };
      if (saved[key] !== undefined) {
        if (typeof saved[key] !== 'string') throw Error('云存档格式错误');
        record = JSON.parse(saved[key]);
        if (!record || !Number.isSafeInteger(record.total) || record.total < 0 || typeof record.lastRunId !== 'string') throw Error('云存档格式错误');
      }
      const total = Math.min(16777215, record.total + (record.lastRunId === runId ? 0 : runScore));
      if (record.lastRunId !== runId) await this.call(() => api.setCloudStorage({ [key]: JSON.stringify({ total, lastRunId: runId }) }));
      const result = await this.call(() => api.submitScore({ board: this.config.rankBoard, score: total }));
      if (!Number.isSafeInteger(result?.score) || result.score < total) throw Error('排行榜提交未确认');
      return total;
    }
    async loadRanks() {
      const api = this.api();
      if (typeof api?.getRankList !== 'function') throw Error('请在 B 站 Toy 中查看玩家总分板');
      const list = await this.call(() => api.getRankList({ board: this.config.rankBoard, period: 'all', limit: 20 }));
      if (!Array.isArray(list)) throw Error('排行榜数据无效');
      let mine = null;
      if (typeof api.getMyRank === 'function') {
        try { mine = await this.call(() => api.getMyRank({ board: this.config.rankBoard, period: 'all' })); } catch { /* 游客仍可看榜 */ }
      }
      return { list, mine };
    }
  }
  root.FishToy = FishToy;
  if (typeof module !== 'undefined') module.exports = FishToy;
})(typeof window !== 'undefined' ? window : globalThis);
