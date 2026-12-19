'use strict';
/* ============ Toy 平台接入：云存档 / 关注校验 / 终局通关排行榜 ============ */
/* 本地开发（无 window.toy）时所有方法安全降级，不影响游戏本体 */

// 排行榜换算：榜单只保留历史最高分，而通关要比「最快」，
// 因此上报分数 = 基准分 - 用时（厘秒）。基准 600 秒，超时按 0 分计。
const RANK_BASE_CS = 60000;

// 用时厘秒 → "M:SS.d"
function fmtRankTime(cs) {
  const sec = cs / 100;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const d = Math.floor(sec * 10) % 10;
  return `${m}:${String(s).padStart(2, '0')}.${d}`;
}

const Toy = {
  RANK_BOARD: 1,          // 榜位 1：终局通关速度榜
  RANK_BOARD_ENDLESS: 2,  // 榜位 2：无尽远征最深层数榜（分数 = 层数，越大越强）
  _authorMid: null,   // UP主 mid（用于跳转关注页），启动时后台缓存
  sdk() { return window.toy || null; },
  // 生产环境页面固定在 /toy/<slug>/ 下；SDK 脚本本身在任何页面都能从 CDN 加载，
  // 因此以路径判断是否真在 Toy 容器内，本地开发（file://、localhost）走降级逻辑
  inToyPage() { return true; },
  available() { return !!this.sdk() && this.inToyPage(); },

  async isSupport(ability) {
    const t = this.sdk();
    if (!t) return false;
    try { return !!(await t.isSupport(ability)); } catch (e) { return false; }
  },

  /* --- 关注校验 --- */
  // 返回 'followed' | 'not-followed' | 'unsupported' | 'error'
  async checkFollow() {
    const t = this.sdk();
    if (!t || !this.inToyPage() || !(await this.isSupport('getAuthorRelation'))) return 'unsupported';
    try {
      const res = await t.getAuthorRelation();
      if (res && res.status === 'ok' && res.data) return res.data.isFollowing ? 'followed' : 'not-followed';
      return 'error';
    } catch (e) {
      return 'error';
    }
  },

  // 启动时后台取一次作者 mid，点击「去关注」时才能在用户手势内同步发起 navigate
  async precacheAuthor() {
    const t = this.sdk();
    if (!t || !this.inToyPage() || this._authorMid) return;
    try {
      const res = await t.getAuthorProfile();
      const d = res && res.data;
      if (d) this._authorMid = d.mid != null ? d.mid : (d.uid != null ? d.uid : null);
    } catch (e) { /* 拿不到 mid 就不跳转，靠文案引导 */ }
  },

  goAuthorSpace() {
    const t = this.sdk();
    if (!t || !this._authorMid) return false;
    t.navigate({ type: 'space', id: String(this._authorMid) }).catch(() => {});
    return true;
  },

  /* --- 排行榜 --- */
  // 上报终局通关用时（秒）。返回 'ok' | 'unsupported' | 'not-login' | 'rate-limit' | 'error'
  async submitFinalTime(sec) {
    const t = this.sdk();
    if (!t || !this.inToyPage()) return 'unsupported';
    const score = Math.max(0, RANK_BASE_CS - Math.max(0, Math.round(sec * 100)));
    try {
      await t.submitScore({ board: this.RANK_BOARD, score });
      return 'ok';
    } catch (e) {
      return this._errKind(e);
    }
  },

  // 上报无尽远征最深层数（分数 = 层数）。返回 'ok' | 'unsupported' | 'not-login' | 'rate-limit' | 'error'
  async submitEndlessDepth(depth) {
    const t = this.sdk();
    if (!t || !this.inToyPage()) return 'unsupported';
    try {
      await t.submitScore({ board: this.RANK_BOARD_ENDLESS, score: Math.max(1, Math.round(depth)) });
      return 'ok';
    } catch (e) {
      return this._errKind(e);
    }
  },

  // 拉取通关榜（分数已换算回用时厘秒）。period: 'week' | 'all'
  // board 传 RANK_BOARD_ENDLESS 时返回原始层数（row.depth）
  async fetchRanks(limit, period, board) {
    board = board || this.RANK_BOARD;
    const t = this.sdk();
    if (!t || !this.inToyPage()) return { ok: false, reason: 'unsupported' };
    try {
      const rows = await t.getRankList({ board, period: period || 'week', limit: limit || 50 });
      return {
        ok: true,
        board,
        list: (rows || []).map((r) => ({
          rank: r.rank, nickname: r.nickname, avatar: r.avatar,
          timeCs: Math.max(0, RANK_BASE_CS - (r.score || 0)),
          depth: r.score || 0,
        })),
      };
    } catch (e) {
      return { ok: false, reason: this._errKind(e) };
    }
  },

  // 我的排名（需登录）。ranked=false 表示未上榜。period: 'week' | 'all'
  async fetchMyRank(period, board) {
    board = board || this.RANK_BOARD;
    const t = this.sdk();
    if (!t || !this.inToyPage()) return { ok: false, reason: 'unsupported' };
    try {
      const res = await t.getMyRank({ board, period: period || 'week' });
      return {
        ok: true, ranked: !!res.ranked, rank: res.rank || 0,
        timeCs: Math.max(0, RANK_BASE_CS - (res.score || 0)),
        depth: res.score || 0,
      };
    } catch (e) {
      return { ok: false, reason: this._errKind(e) };
    }
  },

  /* --- 云存档（Toy 云存储，按登录用户 + Toy 隔离，跨设备持久化） --- */
  // 平台额度由全体玩家共享：启动拉一次、save() 防抖 2.5s 合并推、页面隐藏时冲刷
  SAVE_KEY: 'save-v1',
  _pushTimer: 0,
  _pushedOnce: false,
  _saveSyncOk: false, // initSaveSync 确认环境支持云存储后开启推送
  _cloudOff: false, // 未登录：本会话停用云同步（重新登录需刷新页面，SDK 才有新登录态）

  // 启动时调用：云端拉档 → 与本地按字段合并（进度只进不退）→ 落盘并回推云端
  async initSaveSync(onRestored) {
    if (!this.available() || !(await this.isSupport('getCloudStorage'))) return;
    this._saveSyncOk = true;
    let cloud = null;
    try {
      const items = await this.sdk().getCloudStorage([this.SAVE_KEY]);
      cloud = this._parseSave(items && items[this.SAVE_KEY]);
    } catch (e) {
      if (this._errKind(e) === 'not-login') this._cloudOff = true;
      return; // 未登录 / 网络失败：先用本地档玩，save() 时会再尝试推
    }
    const before = JSON.stringify(Save.data);
    Save.data = this._mergeSave(Save.data, cloud);
    const changed = JSON.stringify(Save.data) !== before;
    Save.save(); // 本地落盘 + 防抖回推云端（云端缺失或落后时即补齐）
    if (changed && typeof onRestored === 'function') onRestored();
  },

  _parseSave(str) {
    if (!str) return null;
    try {
      const d = JSON.parse(str);
      return (d && typeof d === 'object') ? Save.normalize(d) : null;
    } catch (e) { return null; }
  },

  // 逐字段合并，进度类只进不退；偏好类（音效/花纹/出兵比例）以较新写入为准。
  // pts 取 max：跨设备「一边花点一边推档」理论上可能重复计入少量升级点，
  // 本游戏升级点只影响单人难度、不影响排行榜，宁多勿丢。
  _mergeSave(a, b) {
    if (!b) return a;
    const m = Save.normalize({});
    m.unlocked = Math.max(a.unlocked || 0, b.unlocked || 0);
    for (const k in a.stars) m.stars[k] = a.stars[k];
    for (const k in b.stars) m.stars[k] = Math.max(m.stars[k] || 0, b.stars[k] || 0);
    for (const k in a.seen) if (a.seen[k]) m.seen[k] = true;
    for (const k in b.seen) if (b.seen[k]) m.seen[k] = true;
    for (const k in a.upg) m.upg[k] = a.upg[k];
    for (const k in b.upg) m.upg[k] = Math.max(m.upg[k] || 0, b.upg[k] || 0);
    m.pts = Math.max(a.pts || 0, b.pts || 0);
    m.followed = !!(a.followed || b.followed);
    m.bestFinal = a.bestFinal && b.bestFinal
      ? Math.min(a.bestFinal, b.bestFinal) : (a.bestFinal || b.bestFinal || 0);
    m.endlessBest = Math.max(a.endlessBest || 0, b.endlessBest || 0);
    m.endlessFloor = Math.max(a.endlessFloor || 1, b.endlessFloor || 1); // 进度只进不退
    // 远征遗物跟随进度层：更深的档胜出；同层取较新写入（重开远征的清零也能同步）
    const relicFrom = (b.endlessFloor || 1) > (a.endlessFloor || 1) ? (b.endlessRelics || {})
      : (a.endlessFloor || 1) > (b.endlessFloor || 1) ? (a.endlessRelics || {})
      : ((b.savedAt || 0) > (a.savedAt || 0) ? b : a).endlessRelics || {};
    m.endlessRelics = Object.assign({}, relicFrom);
    const newer = (b.savedAt || 0) > (a.savedAt || 0) ? b : a;
    m.muted = !!newer.muted;
    m.patterns = !!newer.patterns;
    m.ratio = newer.ratio != null ? newer.ratio : 0.5;
    m.savedAt = Math.max(a.savedAt || 0, b.savedAt || 0);
    return m;
  },

  // 只序列化非缺省字段，确保远低于云存储单值 1024 字节上限（满档实测约 500 字节）
  _serializeSave() {
    const d = Save.data, out = {};
    if (d.unlocked) out.unlocked = d.unlocked;
    if (Object.keys(d.stars).length) out.stars = d.stars;
    if (Object.keys(d.seen).length) out.seen = d.seen;
    if (d.pts) out.pts = d.pts;
    if (Object.keys(d.upg).length) out.upg = d.upg;
    if (d.followed) out.followed = true;
    if (d.bestFinal) out.bestFinal = d.bestFinal;
    if (d.endlessBest) out.endlessBest = d.endlessBest;
    if (d.endlessFloor && d.endlessFloor > 1) out.endlessFloor = d.endlessFloor;
    if (d.endlessRelics && Object.keys(d.endlessRelics).length) out.endlessRelics = d.endlessRelics;
    if (d.muted) out.muted = true;
    if (d.patterns) out.patterns = true;
    if (d.ratio != null && d.ratio !== 0.5) out.ratio = d.ratio;
    out.savedAt = d.savedAt || 0;
    return JSON.stringify(out);
  },

  // Save.save() 每次都会调这里；本地开发 / 未登录 / 环境/未确认支持时直接跳过
  scheduleCloudPush() {
    if (!this._saveSyncOk || this._cloudOff) return;
    clearTimeout(this._pushTimer);
    this._pushTimer = setTimeout(() => { this._pushTimer = 0; this._cloudPush(); }, 2500);
    this._bindFlushOnce();
  },

  _cloudPush(attempt) {
    attempt = attempt || 0;
    const payload = this._serializeSave();
    if (payload.length > 1024) return; // 超限保护：不同步也不报错（正常游玩到不了）
    this.sdk().setCloudStorage({ [this.SAVE_KEY]: payload }).then(() => {
      if (!this._pushedOnce) {
        this._pushedOnce = true;
        this._notify('☁️ 进度已自动云存档，换设备也能接着玩');
      }
    }).catch((e) => {
      const kind = this._errKind(e);
      if (kind === 'rate-limit' && attempt < 3) {
        // 307044 限流：指数退避，绝不立即重试（额度全体玩家共享）
        const delay = [5000, 15000, 45000][attempt] || 45000;
        setTimeout(() => this._cloudPush(attempt + 1), delay);
      } else if (kind === 'not-login') {
        this._cloudOff = true;
      }
      // 其余错误放弃本次，下次 save() 自然重试
    });
  },

  // 页面隐藏 / 关闭时立即冲刷待推送的存档（B站 App 内切后台即触发）
  _bindFlushOnce() {
    if (this._flushBound) return;
    this._flushBound = true;
    const flush = () => {
      if (!this._pushTimer) return;
      clearTimeout(this._pushTimer);
      this._pushTimer = 0;
      this._cloudPush();
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
  },

  _notify(msg) {
    if (typeof showToast === 'function') showToast(msg);
  },

  _errKind(e) {
    if (e && e.code === 307044) return 'rate-limit';
    if (e && /登录|login/i.test(String(e.message || ''))) return 'not-login';
    return 'error';
  },
};
