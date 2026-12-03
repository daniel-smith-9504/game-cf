import { CONFIG } from './config.js?v=1.6.0';

const DEFAULT_SAVE = {
  fullUnlocked: false,
  unlockBonusClaimed: false,
  coins: 0,
  keysTotal: 0,
  unlockTokens: 0,
  currentLevel: 1,
  bestStack: 0,
  bestEndlessIslands: 0,
  bestSpeedIslands: 0,
  bestStepsIslands: 0,
  startTilesLv: 0,
  doubleRateLv: 0,
  coinBonusLv: 0,
  startShield: false,
  lockedSkinStage: -1, // -1 = 自动随堆叠进化(仅限已拥有), 0..27 = 手动指定小跳蛙
  lockedCoinStage: 0,  // 0..10 = 手动指定的硬币外观
  autoEvolveCoins: true, // 独立开关：自动进化时是否同步切换已拥有的硬币外观
  ownedSkins: [0],     // 已拥有的小跳蛙皮肤 ID 列表（0号免费默认拥有）
  ownedCoins: [0],     // 已拥有的硬币外观 ID 列表（0号免费默认拥有）
  frogShards: 0,       // 小跳蛙万能碎片（满 10 片可任选解锁 1 款未拥有小跳蛙）
  coinShards: 0        // 硬币万能碎片（满 10 片可任选解锁 1 款未拥有硬币）
};

function unwrapSdk(r) {
  if (r && typeof r === 'object' && 'data' in r && r.data !== undefined) {
    return r.data || {};
  }
  return r || {};
}

export class BiliGateManager {
  constructor(onUnlockChange) {
    this.onUnlockChange = onUnlockChange;
    this.save = this.loadLocalSave();
    // 本地化：已去除三连/关注检测 —— 直接授予完整版全部权益
    if (!this.save.fullUnlocked) {
      this.save.fullUnlocked = true;
      this.save.startShield = true;
      if (!this.save.unlockBonusClaimed) {
        this.save.unlockBonusClaimed = true;
        this.save.coins = (this.save.coins || 0) + CONFIG.UNLOCK_BONUS_COINS;
      }
      this.persistSave(false);
    }
    this.cloudSynced = false;
    this.boardCache = new Map();

    const params = new URLSearchParams(window.location.search);
    let refBvid = '';
    try {
      const m = (document.referrer || '').match(/BV1[0-9A-Za-z]{9}/);
      if (m) refBvid = m[0];
    } catch {}

    this.bvid = (CONFIG.VIDEO_BVID || params.get('bvid') || refBvid || '').trim();
    this.aid = Number(CONFIG.VIDEO_AID || params.get('aid') || 0);
    this.authorMid = Number(CONFIG.AUTHOR_MID || params.get('mid') || 0);

    this.status = {
      liked: false,
      coinCount: 0,
      favorited: false,
      followed: false
    };

    if (this.save.fullUnlocked) {
      this.status = { liked: true, coinCount: 2, favorited: true, followed: true };
    }

    this.isGateModalOpen = false;
    this.pendingActionAfterUnlock = null;

    // 切去视频区操作返回后自动静默复查
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !this.save.fullUnlocked && this.isGateModalOpen) {
        this.verifyFromBili(true);
      }
    });

    // 启动仅拉取一次云端存档，严禁轮询
    this.tryInitCloudSync();
  }

  isRealBiliContainer() {
    return Boolean(window.__biliToyHello && window.toy != null);
  }

  loadLocalSave() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, ownedSkins: [0], ownedCoins: [0] };
      const parsed = { ...DEFAULT_SAVE, ...JSON.parse(raw) };
      parsed.ownedSkins = Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0
        ? Array.from(new Set([0, ...parsed.ownedSkins]))
        : [0];
      parsed.ownedCoins = Array.isArray(parsed.ownedCoins) && parsed.ownedCoins.length > 0
        ? Array.from(new Set([0, ...parsed.ownedCoins]))
        : [0];
      parsed.frogShards = Math.max(0, Number(parsed.frogShards || 0));
      parsed.coinShards = Math.max(0, Number(parsed.coinShards || 0));
      return parsed;
    } catch {
      return { ...DEFAULT_SAVE, ownedSkins: [0], ownedCoins: [0] };
    }
  }

  persistSave(syncCloud = false) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.save));
    } catch {}
    if (syncCloud) {
      this.saveToCloudWithBackoff();
    }
  }

  async tryInitCloudSync() {
    for (let i = 0; i < 5; i++) {
      if (this.isRealBiliContainer()) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (!this.isRealBiliContainer() || this.cloudSynced) return;
    this.cloudSynced = true;
    try {
      const res = await window.toy.getCloudStorage([CONFIG.STORAGE_KEY]);
      const d = unwrapSdk(res);
      let rawVal = d[CONFIG.STORAGE_KEY];
      if (!rawVal && Array.isArray(d.items)) {
        const found = d.items.find((it) => it && it.key === CONFIG.STORAGE_KEY);
        rawVal = found ? found.value : null;
      }
      if (rawVal) {
        const remote = JSON.parse(rawVal);
        this.save = {
          ...this.save,
          ...remote,
          fullUnlocked: Boolean(this.save.fullUnlocked || remote.fullUnlocked),
          coins: Math.max(this.save.coins || 0, remote.coins || 0),
          keysTotal: Math.max(this.save.keysTotal || 0, remote.keysTotal || 0),
          currentLevel: Math.max(this.save.currentLevel || 1, remote.currentLevel || 1),
          bestStack: Math.max(this.save.bestStack || 0, remote.bestStack || 0),
          bestEndlessIslands: Math.max(this.save.bestEndlessIslands || 0, remote.bestEndlessIslands || 0),
          bestSpeedIslands: Math.max(this.save.bestSpeedIslands || 0, remote.bestSpeedIslands || 0),
          bestStepsIslands: Math.max(this.save.bestStepsIslands || 0, remote.bestStepsIslands || 0),
          ownedSkins: Array.from(new Set([0, ...(this.save.ownedSkins || [0]), ...(remote.ownedSkins || [0])])),
          ownedCoins: Array.from(new Set([0, ...(this.save.ownedCoins || [0]), ...(remote.ownedCoins || [0])])),
          frogShards: Math.max(this.save.frogShards || 0, remote.frogShards || 0),
          coinShards: Math.max(this.save.coinShards || 0, remote.coinShards || 0)
        };
        if (this.save.fullUnlocked) {
          this.status = { liked: true, coinCount: 2, favorited: true, followed: true };
        }
        this.persistSave(false);
        if (this.onUnlockChange) this.onUnlockChange(this.save, false);
      }
    } catch {}
  }

  async saveToCloudWithBackoff(attempt = 0) {
    if (!this.isRealBiliContainer() || !window.toy?.setCloudStorage) return;
    try {
      await window.toy.setCloudStorage({
        [CONFIG.STORAGE_KEY]: JSON.stringify(this.save)
      });
    } catch (err) {
      if (err && (err.code === 307044 || err.type === 'http_error') && attempt < 2) {
        const delay = 1200 * Math.pow(2, attempt);
        setTimeout(() => this.saveToCloudWithBackoff(attempt + 1), delay);
      }
    }
  }

  isUnlocked() {
    return Boolean(this.save.fullUnlocked);
  }

  getUnlockTokens() {
    return Number(this.save.unlockTokens || 0);
  }

  addUnlockToken(amount = 1) {
    this.save.unlockTokens = this.getUnlockTokens() + amount;
    this.persistSave(true);
    return this.save.unlockTokens;
  }

  spendUnlockTokens(cost = CONFIG.UNLOCK_TOKEN_COST) {
    const cur = this.getUnlockTokens();
    if (cur < cost) return false;
    this.save.unlockTokens = cur - cost;
    this.persistSave(true);
    return true;
  }

  requireFullUnlock(action, onOpenModalUI) {
    if (this.isUnlocked()) {
      if (action) action();
      return true;
    }
    this.pendingActionAfterUnlock = action || null;
    if (onOpenModalUI) onOpenModalUI();
    return false;
  }

  async navigateToVideo() {
    const t = window.toy;
    if (this.bvid) {
      if (t && typeof t.navigate === 'function') {
        try {
          await t.navigate({ type: 'video', id: this.bvid });
          return { ok: true, mode: 'sdk_video' };
        } catch {}
      }
      window.open(`https://www.bilibili.com/video/${encodeURIComponent(this.bvid)}`, '_blank');
      return { ok: true, mode: 'web_video' };
    }
    if (this.authorMid) {
      if (t && typeof t.navigate === 'function') {
        try {
          await t.navigate({ type: 'space', id: String(this.authorMid) });
          return { ok: true, mode: 'sdk_space' };
        } catch {}
      }
      window.open(`https://space.bilibili.com/${encodeURIComponent(this.authorMid)}`, '_blank');
      return { ok: true, mode: 'web_space' };
    }
    return {
      ok: false,
      mode: 'inline_tip',
      msg: '请直接在当前页面上方的视频播放区：长按「点赞」投满 2 枚硬币完成一键三连，并点击「+关注」UP 主！'
    };
  }

  async verifyFromBili(silent = false) {
    if (this.save.fullUnlocked) {
      return { unlocked: true, status: this.status, msg: '已永久开启全部模式、8阶皮肤与叠叠工坊！' };
    }

    const t = window.toy;
    let relationChecked = false;
    let videoChecked = false;

    if (t != null) {
      if (typeof t.getAuthorRelation === 'function') {
        try {
          const relRaw = await t.getAuthorRelation();
          const rel = unwrapSdk(relRaw);
          if (typeof rel.isFollowing === 'boolean' || typeof rel.isAuthor === 'boolean') {
            this.status.followed = Boolean(rel.isFollowing || rel.isAuthor);
            relationChecked = true;
          }
        } catch {}
      }

      if ((this.bvid || this.aid) && typeof t.getVideoUserActions === 'function') {
        try {
          const req = this.bvid
            ? { videos: [{ bvid: this.bvid }] }
            : { aids: [this.aid] };
          const actRaw = await t.getVideoUserActions(req);
          const act = unwrapSdk(actRaw);
          const items = Array.isArray(act.items) ? act.items : (Array.isArray(actRaw?.items) ? actRaw.items : []);
          if (items.length > 0) {
            const v = items[0];
            this.status.liked = Boolean(v.liked);
            this.status.coinCount = Number(v.coinCount || 0);
            this.status.favorited = Boolean(v.favorited);
            videoChecked = true;
          }
        } catch {}
      }
    }

    return this.evaluateCurrentStatus(silent, relationChecked || videoChecked);
  }

  evaluateCurrentStatus(silent = false, hasRealApiData = true) {
    const s = this.status;
    const allPassed = Boolean(s.liked && s.coinCount >= 2 && s.favorited && s.followed);

    if (allPassed) {
      this.grantFullUnlock();
      return {
        unlocked: true,
        status: { ...s },
        msg: '🎉 核验通过！全部模式、8阶皮肤、叠叠工坊与防坠崖护盾已永久开启，并赠 +2500 金币！'
      };
    }

    if (!hasRealApiData && !this.isRealBiliContainer()) {
      return {
        unlocked: false,
        status: { ...s },
        msg: silent
          ? '请在视频播放区完成【点赞 + 投2枚硬币 + 收藏 + 关注UP主】后点击核验！'
          : '请在 B站 App 或本视频页面内打开，完成【点赞 + 投2枚硬币 + 收藏 + 关注UP主】即可永久解锁全部内容！'
      };
    }

    if (this.isRealBiliContainer() && !this.bvid && !this.aid) {
      return {
        unlocked: false,
        status: { ...s },
        msg: '提示：视频绑定生效后即可一键核验！当前可免费畅玩第 1 关积攒解锁币。'
      };
    }

    const missing = [];
    if (!s.liked) missing.push('点赞');
    if (s.coinCount < 2) {
      missing.push(s.coinCount === 1 ? '再补投 1 枚硬币（当前 1/2 枚）' : '投满 2 枚硬币（0/2）');
    }
    if (!s.favorited) missing.push('收藏');
    if (!s.followed) missing.push('关注 UP 主');

    return {
      unlocked: false,
      status: { ...s },
      msg: `⚠️ 还差：【${missing.join('、')}】即可一次性解锁全部模式与皮肤！`
    };
  }

  grantFullUnlock() {
    const firstTime = !this.save.unlockBonusClaimed;
    this.save.fullUnlocked = true;
    this.save.startShield = true;
    if (firstTime) {
      this.save.unlockBonusClaimed = true;
      this.save.coins = (this.save.coins || 0) + CONFIG.UNLOCK_BONUS_COINS;
    }
    this.status = { liked: true, coinCount: 2, favorited: true, followed: true };
    this.persistSave(true);

    if (this.onUnlockChange) this.onUnlockChange(this.save, true);

    const pending = this.pendingActionAfterUnlock;
    this.pendingActionAfterUnlock = null;
    if (pending) pending();
  }

  simulateUnlockForDev() {
    if (!CONFIG.ALLOW_LOCAL_DEV_SIMULATE) return false;
    this.grantFullUnlock();
    return true;
  }

  resetUnlockForDev() {
    if (!CONFIG.ALLOW_LOCAL_DEV_SIMULATE) return false;
    this.save.fullUnlocked = false;
    this.save.startShield = false;
    this.save.lockedSkinStage = -1;
    this.save.lockedCoinStage = 0;
    this.status = { liked: false, coinCount: 0, favorited: false, followed: false };
    this.persistSave(false);
    if (this.onUnlockChange) this.onUnlockChange(this.save, false);
    return true;
  }

  // 严格遵守官方 toy-sdk.js 规范：方法名为 submitScore / getRankList / getMyRank
  // board 仅 1~5，score 整数且 <= 16777215，仅在单局结束按事件提交
  async submitScore(board, rawScore, attempt = 0) {
    const b = Number(board);
    if (!Number.isInteger(b) || b < 1 || b > 5) return;
    const score = Math.min(CONFIG.MAX_SDK_SCORE, Math.max(1, Math.round(Number(rawScore) || 1)));
    const t = window.toy;
    if (!t || typeof t.submitScore !== 'function') return;
    try {
      await t.submitScore({ board: b, score });
      this.boardCache.delete(b);
    } catch (err) {
      if (err && (err.code === 307044 || err.type === 'http_error') && attempt < 2) {
        const delay = 1200 * Math.pow(2, attempt);
        setTimeout(() => this.submitScore(b, score, attempt + 1), delay);
      }
    }
  }

  async getLeaderboard(board, forceRefresh = false) {
    const b = Number(board);
    if (!forceRefresh && this.boardCache.has(b)) {
      return this.boardCache.get(b);
    }
    const localVal = b === 1
      ? this.save.currentLevel
      : b === 2
        ? this.save.bestStack
        : b === 3
          ? this.save.bestEndlessIslands
          : b === 4
            ? this.save.bestSpeedIslands
            : this.save.bestStepsIslands;

    const t = window.toy;
    if (!t || typeof t.getRankList !== 'function') {
      return {
        items: [{ rank: 1, name: '你 (本地记录)', score: localVal || 0, isMe: true }],
        isLocal: true
      };
    }

    try {
      const res = await t.getRankList({ board: b, limit: 20 });
      const d = unwrapSdk(res);

      // 兼容官方 SDK 直接返回数组或任意包装字段（entries / items / list / ranks / rankList 等）
      let rawItems = [];
      if (Array.isArray(res)) {
        rawItems = res;
      } else if (Array.isArray(d)) {
        rawItems = d;
      } else if (d && typeof d === 'object') {
        rawItems =
          d.items ||
          d.list ||
          d.entries ||
          d.ranks ||
          d.rankList ||
          d.rank_list ||
          Object.values(d).find((v) => Array.isArray(v)) ||
          [];
      }

      const items = rawItems.map((it, i) => ({
        rank: it.rank || it.ranking || i + 1,
        name:
          it.name ||
          it.uname ||
          it.nickname ||
          it.nick ||
          it.userName ||
          it.user?.uname ||
          it.user?.name ||
          `玩家#${i + 1}`,
        score: Number(it.score ?? it.value ?? 0),
        isMe: Boolean(it.isMe || it.isSelf || it.is_self || it.self)
      }));

      // 若前 20 名里还没包含自己，顺便尝试拉一次我的排名附在底部
      if (!items.some((x) => x.isMe) && typeof t.getMyRank === 'function') {
        try {
          const myRaw = await t.getMyRank({ board: b });
          const my = unwrapSdk(myRaw);
          if (my && Number(my.score ?? my.value ?? 0) > 0) {
            items.push({
              rank: my.rank || my.ranking || '-',
              name: my.name || my.uname || my.nickname || '我',
              score: Number(my.score ?? my.value ?? 0),
              isMe: true
            });
          }
        } catch {}
      }

      // 本地化：离线环境没有真实榜单数据时，回落到本地记录
      if (!items.length) {
        const local = {
          items: [{ rank: 1, name: '你 (本地记录)', score: localVal || 0, isMe: true }],
          isLocal: true
        };
        this.boardCache.set(b, local);
        return local;
      }

      const result = { items, isLocal: false };
      this.boardCache.set(b, result);
      return result;
    } catch (err) {
      if (!this.isRealBiliContainer()) {
        return {
          items: [{ rank: 1, name: '你 (本地记录)', score: localVal || 0, isMe: true }],
          isLocal: true
        };
      }
      return { items: [], isLocal: false, error: true, errMsg: err?.message || '', rateLimited: err?.code === 307044 };
    }
  }
}
