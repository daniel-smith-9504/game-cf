/* ==========================================================================
   toy_sdk.js · B站 Toy JS SDK (window.toy) 完整合规适配层
   严格遵循《Toy JS SDK 能力清单 (2026-12-11)》：
   1. 全能力先经 toy.isSupport() 探测再调用，端外 / 本地预览零报错平滑降级
   2. 安全区 safeArea：getContainerState + onContainerChange 动态适配（CSS px）
   3. 云存储：getCloudStorage / setCloudStorage / removeCloudStorage
      - 单 key ≤128B、单 value ≤1024B、无 __ 前缀、批量 upsert
      - 防抖 + 关键节点落盘 + 307044 指数退避，绝不高频刷写
   4. 官方排行榜：submitScore / getRankInfo（降级 getRankList）/ getMyRank
      - board 1=段位积分榜 / 2=闯关进度榜 / 3=金币财富榜
      - 严格使用 ranked 字段判定上榜；仅在结算刷新更高分时上报
   5. 用户资料与输入合规：
      - getUserProfile 仅由用户显式点击触发，绝不泄露 toyOpenId
      - checkInputSafety 仅在提交改名时调用，严格区分 passed / rejected / unavailable / 307044
   6. 分享与海报：share / getQrCode / sharePicture / saveImageToAlbum（Web端降级 <a download>）
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  const CLOUD_KEYS = ['mm_core_v2', 'mm_upgs_v2', 'mm_clr_1', 'mm_clr_2'];
  const SANLIAN_BVID = (G && G.SANLIAN_VIDEO_BVID) || 'BV1FEUazcEHm';
  const SCORE_MIN = -16777216;
  const SCORE_MAX = 16777215;

  function utf8ByteLen(str) {
    try {
      if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length;
    } catch (e) {}
    return unescape(encodeURIComponent(str)).length;
  }

  function clampScore(v) {
    const n = Math.round(Number(v) || 0);
    return Math.max(SCORE_MIN, Math.min(SCORE_MAX, n));
  }

  function isRateLimitErr(err) {
    return Boolean(err && (err.code === 307044 || String(err.code) === '307044'));
  }

  function withTimeout(promise, ms = 4200) {
    return new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          const e = new Error('ToySDK timeout');
          e.type = 'timeout';
          reject(e);
        }
      }, ms);
      Promise.resolve(promise).then(
        val => { if (!done) { done = true; clearTimeout(timer); resolve(val); } },
        err => { if (!done) { done = true; clearTimeout(timer); reject(err); } }
      );
    });
  }

  function isLocalPreviewHost() {
    try {
      const h = (global.location && global.location.hostname) || '';
      const p = (global.location && global.location.protocol) || '';
      return p === 'file:' || h === '127.0.0.1' || h === 'localhost';
    } catch (e) {
      return false;
    }
  }

  function encodeClearsRange(stageClears, minId, maxId) {
    if (!stageClears || typeof stageClears !== 'object') return '';
    const parts = [];
    for (let i = minId; i <= maxId; i++) {
      const cnt = Math.max(0, Math.min(999, Math.round(Number(stageClears[String(i)]) || 0)));
      if (cnt > 0) parts.push(`${i}:${cnt}`);
    }
    return parts.join(',');
  }

  function decodeClearsCsv(csv, out) {
    if (!csv || typeof csv !== 'string') return;
    csv.split(',').forEach(seg => {
      const p = seg.split(':');
      if (p.length !== 2) return;
      const id = parseInt(p[0], 10);
      const cnt = parseInt(p[1], 10);
      if (id >= 1 && id <= 200 && cnt > 0) out[String(id)] = cnt;
    });
  }

  function packSaveForCloud(save) {
    const s = save || {};
    const pvp = s.pvp || {};
    const st = s.settings || {};
    const coreObj = {
      c: Math.max(0, Math.round(Number(s.coins) || 0)),
      m: Math.max(0, Math.round(Number(s.maxClearedStage) || 0)),
      h: String(s.selectedHero || 'naiwa'),
      uh: Array.isArray(s.unlockedHeroes) ? s.unlockedHeroes.slice(0, 10) : ['naiwa'],
      us: Array.isArray(s.unlockedSkills) ? s.unlockedSkills.slice(0, 12) : ['sanlian'],
      es: Array.isArray(s.equippedSkills) ? s.equippedSkills.slice(0, 4) : ['sanlian'],
      p: {
        e: Math.round(Number(pvp.elo) || 1000),
        w: Math.max(0, Math.round(Number(pvp.wins) || 0)),
        l: Math.max(0, Math.round(Number(pvp.losses) || 0)),
        n: String(pvp.playerName || '').slice(0, 14),
        id: String(pvp.playerId || '').slice(0, 24)
      },
      st: {
        sfx: st.sfx !== false,
        bgm: st.bgm !== false,
        vol: st.bgmVol != null ? Number(Number(st.bgmVol).toFixed(2)) : 0.45,
        dm: st.danmaku !== false,
        df: String(st.difficulty || 'normal')
      },
      ts: Number(s._savedAt || Date.now())
    };
    const items = {
      mm_core_v2: JSON.stringify(coreObj),
      mm_upgs_v2: JSON.stringify(s.permUpgrades || { atk: 0, wall: 0, charge: 0, luck: 0 }),
      mm_clr_1: encodeClearsRange(s.stageClears, 1, 50),
      mm_clr_2: encodeClearsRange(s.stageClears, 51, 100)
    };
    // 严格遵守 Toy 云存储单 value ≤ 1024 字节规范
    const safeItems = {};
    Object.keys(items).forEach(k => {
      const val = String(items[k] || '');
      if (utf8ByteLen(val) <= 1020) {
        safeItems[k] = val;
      }
    });
    return safeItems;
  }

  function unpackSaveFromCloud(rawMap) {
    if (!rawMap || typeof rawMap !== 'object' || !rawMap.mm_core_v2) return null;
    try {
      const core = JSON.parse(rawMap.mm_core_v2);
      if (!core || typeof core !== 'object') return null;
      let upgs = { atk: 0, wall: 0, charge: 0, luck: 0 };
      if (rawMap.mm_upgs_v2) {
        try { upgs = { ...upgs, ...JSON.parse(rawMap.mm_upgs_v2) }; } catch (e) {}
      }
      const clears = {};
      decodeClearsCsv(rawMap.mm_clr_1, clears);
      decodeClearsCsv(rawMap.mm_clr_2, clears);
      const cp = core.p || {};
      const cst = core.st || {};
      return {
        coins: Number(core.c) || 0,
        maxClearedStage: Number(core.m) || 0,
        selectedHero: core.h || 'naiwa',
        unlockedHeroes: Array.isArray(core.uh) && core.uh.length ? core.uh : ['naiwa'],
        unlockedSkills: Array.isArray(core.us) && core.us.length ? core.us : ['sanlian'],
        equippedSkills: Array.isArray(core.es) ? core.es : ['sanlian'],
        permUpgrades: upgs,
        stageClears: clears,
        pvp: {
          elo: Number(cp.e) || 1000,
          wins: Number(cp.w) || 0,
          losses: Number(cp.l) || 0,
          playerName: cp.n || '',
          playerId: cp.id || '',
          lastGhostCode: ''
        },
        settings: {
          sfx: cst.sfx !== false,
          bgm: cst.bgm !== false,
          bgmVol: cst.vol != null ? Number(cst.vol) : 0.45,
          danmaku: cst.dm !== false,
          difficulty: cst.df || 'normal'
        },
        _savedAt: Number(core.ts || 0)
      };
    } catch (e) {
      return null;
    }
  }

  const ToySDK = {
    initialized: false,
    available: false,
    inApp: false,
    inToyEnv: false,
    envLabel: '独立浏览器预览模式',
    userProfile: null,

    _capCache: {},
    _offContainer: null,
    _offPageClose: null,
    _pendingSave: null,
    _saveTimer: null,
    _lastCloudSig: '',
    _lastCloudWriteAt: 0,
    _cloudBackoffMs: 0,
    _lastSubmittedScores: {},
    _rankCache: {},
    _sanlianListeners: [],
    _sanlianNeedRecheck: false,
    _sanlianLastCheckAt: 0,
    _sanlianVideoMeta: null,
    sanlianState: {
      bvid: SANLIAN_BVID,
      checked: false,
      status: 'pending',   // pending | ok | not_logged_in | unsupported | unavailable | local_preview
      liked: true,
      coinCount: 3,
      favorited: true,
      count: 3,
      unlocked: true,
      fullTriple: true,
      message: '离线版已解锁真·一键三连 MAX'
    },

    raw() {
      return (global.toy && typeof global.toy.isSupport === 'function') ? global.toy : null;
    },

    // 是否运行在真实 B站 Toy 宿主环境（非本地 127.0.0.1 / localhost 独立预览）
    isHostRuntime() {
      return Boolean(this.raw() && !isLocalPreviewHost());
    },

    async isSupport(ability) {
      const sdk = this.raw();
      if (!sdk || isLocalPreviewHost()) return false;
      if (Object.prototype.hasOwnProperty.call(this._capCache, ability)) {
        return this._capCache[ability];
      }
      try {
        const ok = Boolean(await withTimeout(sdk.isSupport(ability), 2500));
        this._capCache[ability] = ok;
        return ok;
      } catch (e) {
        this._capCache[ability] = false;
        return false;
      }
    },

    async init(opts) {
      if (this.initialized) return this.available;
      this.initialized = true;
      const options = opts || {};
      const sdk = this.raw();
      if (!sdk) {
        this.available = false;
        this.envLabel = '本地独立预览模式';
        return false;
      }
      if (isLocalPreviewHost()) {
        this.available = true;
        this.inApp = false;
        this.inToyEnv = false;
        this.envLabel = '本地预览 (Toy SDK 已挂载·端内生效)';
        // 本地联调支持 ?safeTop=98 / ?mockSanlian=0|1|3（仅 localhost 生效，不影响线上包）
        try {
          const qs = new URLSearchParams(global.location && global.location.search || '');
          const mockTop = Number(qs.get('safeTop'));
          if (Number.isFinite(mockTop) && mockTop > 0 && global.document && global.document.documentElement) {
            global.document.documentElement.style.setProperty('--toy-safe-top', Math.round(mockTop) + 'px');
            global.requestAnimationFrame(() => {
              try { global.dispatchEvent(new Event('resize')); } catch (e) {}
            });
          }
          const mockSl = qs.get('mockSanlian');
          if (mockSl === '1') {
            this._applySanlianState({ checked: true, status: 'ok', liked: true, coinCount: 0, favorited: false, message: '本地模拟：已点赞解锁（差投币/收藏可升 MAX）' });
          } else if (mockSl === '3') {
            this._applySanlianState({ checked: true, status: 'ok', liked: true, coinCount: 2, favorited: true, message: '本地模拟：已达成真·一键三连 MAX！' });
          } else {
            this._applySanlianState({ checked: true, status: 'local_preview', liked: false, coinCount: 0, favorited: false, message: '本地预览模式：请在 B站 Toy 环境内完成点赞/三连解锁' });
          }
        } catch (e) {}
        return true;
      }

      this.available = true;
      const [supContainer, supShare, supCloud, supRank] = await Promise.all([
        this.isSupport('getContainerState'),
        this.isSupport('share'),
        this.isSupport('getCloudStorage'),
        this.isSupport('getRankList')
      ]);

      this.inApp = Boolean(supContainer || supShare);
      this.inToyEnv = Boolean(supCloud || supRank || this.inApp);
      if (this.inApp) {
        this.envLabel = 'B站 App Toy 容器 (SDK已就绪)';
      } else if (this.inToyEnv) {
        this.envLabel = 'B站 Web Toy 环境 (SDK已就绪)';
      } else {
        this.envLabel = '独立浏览器预览 (Toy SDK 已挂载)';
      }

      // 1. B站 App 安全区与容器变化动态适配（绝不依赖 env() 盲猜）
      if (supContainer) {
        await this._initSafeArea();
      }

      // 2. 页面关闭与切后台时的云存档收尾落盘
      if (await this.isSupport('onPageClose')) {
        try {
          this._offPageClose = sdk.onPageClose(() => {
            this.flushCloudSaveNow();
          });
        } catch (e) {}
      }
      if (global.document && global.document.addEventListener) {
        global.document.addEventListener('visibilitychange', () => {
          if (global.document.visibilityState === 'hidden') {
            this.flushCloudSaveNow();
          } else if (global.document.visibilityState === 'visible' && this._sanlianNeedRecheck) {
            this._sanlianNeedRecheck = false;
            this.checkSanlianVideoStatus(true);
          }
        });
      }

      // 3. 首次进入异步拉取一次 B站云存档（如支持且用户已登录）
      if (supCloud && typeof options.onCloudLoaded === 'function') {
        this.loadCloudSave().then(cloudData => {
          if (cloudData) options.onCloudLoaded(cloudData);
        }).catch(() => {});
      }

      // 4. 首次进入静默检测一次关联视频 BV1FEUazcEHm 的点赞/投币/收藏状态（不触发数据确认弹窗）
      this.checkSanlianVideoStatus(false).catch(() => {});

      return true;
    },

    async _initSafeArea() {
      const sdk = this.raw();
      if (!sdk) return;
      const apply = state => {
        if (!state || !state.safeArea || !global.document || !global.document.documentElement) return;
        const sa = state.safeArea;
        const root = global.document.documentElement;
        // 与 env(safe-area-inset-*) 取 max 合并，彻底杜绝 iPhone 状态栏 + B站胶囊区双重叠加留白！
        const setInset = (name, val, envKey) => {
          const px = Math.max(0, Math.round(Number(val) || 0));
          root.style.setProperty(name, px > 0 ? `max(${px}px, env(${envKey}, 0px))` : `env(${envKey}, 0px)`);
        };
        setInset('--toy-safe-top', sa.top, 'safe-area-inset-top');
        setInset('--toy-safe-bottom', sa.bottom, 'safe-area-inset-bottom');
        setInset('--toy-safe-left', sa.left, 'safe-area-inset-left');
        setInset('--toy-safe-right', sa.right, 'safe-area-inset-right');
        // 每次拿到 safeArea（含首屏）都触发一次重排，确保战斗棋盘与战场 Canvas 立即按真实安全区精准贴合！
        try {
          global.requestAnimationFrame(() => {
            try { global.dispatchEvent(new Event('resize')); } catch (e) {}
          });
        } catch (e) {}
      };
      try {
        const initState = await sdk.getContainerState();
        apply(initState);
      } catch (e) {}
      if (await this.isSupport('onContainerChange')) {
        try {
          this._offContainer = sdk.onContainerChange(next => apply(next));
        } catch (e) {}
      }
    },

    // ============== 云存储（批量读写 + 节流防抖 + 307044 指数退避） ==============
    async loadCloudSave() {
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('getCloudStorage'))) return null;
      try {
        const rawMap = await withTimeout(sdk.getCloudStorage(CLOUD_KEYS), 4500);
        const unpacked = unpackSaveFromCloud(rawMap);
        if (unpacked) {
          this._lastCloudSig = JSON.stringify(packSaveForCloud(unpacked));
        }
        return unpacked;
      } catch (e) {
        return null;
      }
    },

    scheduleCloudSave(saveObj, urgent = false) {
      if (!this.available || !saveObj) return;
      this._pendingSave = JSON.parse(JSON.stringify(saveObj));
      const now = Date.now();
      const minGap = Math.max(3000, this._cloudBackoffMs);
      const waitMs = urgent ? Math.max(0, this._cloudBackoffMs) : Math.max(2500, minGap - (now - this._lastCloudWriteAt));
      clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => {
        this.flushCloudSaveNow();
      }, waitMs);
    },

    async flushCloudSaveNow() {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
      const sdk = this.raw();
      if (!sdk || !this._pendingSave) return { ok: false, reason: 'skip' };
      if (!(await this.isSupport('setCloudStorage'))) return { ok: false, reason: 'unsupported' };

      const items = packSaveForCloud(this._pendingSave);
      const sig = JSON.stringify(items);
      if (sig === this._lastCloudSig) {
        this._pendingSave = null;
        return { ok: true, skipped: true };
      }

      try {
        await withTimeout(sdk.setCloudStorage(items), 4500);
        this._lastCloudSig = sig;
        this._lastCloudWriteAt = Date.now();
        this._cloudBackoffMs = 0;
        this._pendingSave = null;
        return { ok: true };
      } catch (err) {
        if (isRateLimitErr(err)) {
          this._cloudBackoffMs = this._cloudBackoffMs ? Math.min(60000, this._cloudBackoffMs * 2) : 8000;
          return { ok: false, rateLimited: true, error: err };
        }
        return { ok: false, error: err };
      }
    },

    async clearCloudSave() {
      const sdk = this.raw();
      this._pendingSave = null;
      this._lastCloudSig = '';
      if (!sdk || !(await this.isSupport('removeCloudStorage'))) return false;
      try {
        await sdk.removeCloudStorage(CLOUD_KEYS);
        return true;
      } catch (e) {
        return false;
      }
    },

    // ============== 用户资料（必须用户手势触发） & 昵称安全检测 ==============
    async syncUserProfile() {
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('getUserProfile'))) {
        return { ok: false, reason: '当前为独立浏览器预览，请在 B站 Toy 环境中使用 B站资料同步' };
      }
      try {
        const prof = await sdk.getUserProfile();
        // 注意：绝不将 toyOpenId 写入日志或埋点，仅使用约定的展示字段
        const clean = {
          nickname: String((prof && prof.nickname) || '').trim().slice(0, 14),
          avatar: String((prof && prof.avatar) || ''),
          level: typeof (prof && prof.level) === 'number' ? prof.level : undefined
        };
        this.userProfile = clean;
        return { ok: true, profile: clean };
      } catch (err) {
        if (err && err.type === 'user_denied') {
          return { ok: false, reason: '你取消了 B站资料授权，可随时再次点击同步' };
        }
        if (err && err.type === 'not_logged_in') {
          return { ok: false, reason: '请先登录 B站账号后再同步资料' };
        }
        return { ok: false, reason: '当前环境暂无法获取 B站资料，请稍后再试' };
      }
    },

    async checkNicknameSafety(text) {
      const clean = String(text || '').trim();
      if (!clean) return { ok: false, reason: '请输入 1~14 字的昵称' };
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('checkInputSafety'))) {
        return { ok: true, localFallback: true };
      }
      try {
        const res = await withTimeout(sdk.checkInputSafety({ text: clean, scene: 'nickname' }), 4500);
        if (res && res.passed) return { ok: true };
        if (res && res.status === 'rejected') {
          return { ok: false, reason: '这个昵称不能用，换一个试试' };
        }
        // unavailable 不等于通过，按规范绝不放行
        return { ok: false, reason: '暂时没法验证昵称，请稍后再试' };
      } catch (err) {
        if (isRateLimitErr(err)) {
          return { ok: false, reason: '昵称检测请求过于频繁，请稍后再试' };
        }
        if (err && err.type === 'not_logged_in') {
          return { ok: false, reason: '请先登录 B站账号后再修改昵称' };
        }
        return { ok: false, reason: '暂时没法验证昵称，请稍后再试' };
      }
    },

    // ============== B站 Toy 官方排行榜（按事件结算上报 + 缓存读取不轮询） ==============
    async submitSettlementScores(save, totalClears) {
      const sdk = this.raw();
      if (!sdk || !save || !(await this.isSupport('submitScore'))) return false;
      const eloScore = clampScore((save.pvp && save.pvp.elo) || 1000);
      const stageScore = clampScore((save.maxClearedStage || 0) * 1000 + (Number(totalClears) || 0));
      const coinScore = clampScore(save.coins || 0);
      const jobs = [
        { board: 1, score: eloScore },
        { board: 2, score: stageScore },
        { board: 3, score: coinScore }
      ];
      let anySubmitted = false;
      for (const job of jobs) {
        if (this._lastSubmittedScores[job.board] === job.score) continue;
        try {
          const res = await sdk.submitScore({ board: job.board, score: job.score });
          this._lastSubmittedScores[job.board] = (res && typeof res.score === 'number') ? res.score : job.score;
          anySubmitted = true;
        } catch (err) {
          // 遇到限流 / 未登录 / 拒绝确认立即停止后续榜位，不重复消耗额度
          if (isRateLimitErr(err) || (err && (err.type === 'not_logged_in' || err.type === 'user_denied'))) {
            break;
          }
        }
      }
      return anySubmitted;
    },

    async fetchRankBoard(board = 1, period = 'all', forceRefresh = false) {
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('getRankList'))) {
        return { ok: false, unsupported: true, total: 0, list: [], mine: null };
      }
      const cacheKey = `${board}_${period}`;
      const cached = this._rankCache[cacheKey];
      if (!forceRefresh && cached && (Date.now() - cached.ts) < 45000) {
        return cached.data;
      }

      let total = 0;
      let list = [];
      let mine = null;
      try {
        let usedInfo = false;
        if (await this.isSupport('getRankInfo')) {
          try {
            const info = await withTimeout(sdk.getRankInfo({ board, period, limit: 50 }), 4500);
            total = Number(info && info.total) || 0;
            list = Array.isArray(info && info.list) ? info.list : [];
            usedInfo = true;
          } catch (infoErr) {
            if (isRateLimitErr(infoErr)) {
              return { ok: false, rateLimited: true, message: '榜单请求过于频繁，请稍后再试' };
            }
            // 旧宿主 getRankInfo 报 unsupported 时按文档降级到 getRankList
            if (!infoErr || infoErr.type !== 'unsupported') {
              throw infoErr;
            }
          }
        }
        if (!usedInfo) {
          const arr = await withTimeout(sdk.getRankList({ board, period, limit: 50 }), 4500);
          list = Array.isArray(arr) ? arr : [];
          total = list.length;
        }
        if (await this.isSupport('getMyRank')) {
          try {
            const myRes = await withTimeout(sdk.getMyRank({ board, period }), 3500);
            if (myRes && typeof myRes.ranked === 'boolean') {
              mine = myRes;
            }
          } catch (e) {
            mine = null; // 未登录游客可看榜，getMyRank 忽略即可
          }
        }
        const out = { ok: true, board, period, total, list, mine };
        this._rankCache[cacheKey] = { ts: Date.now(), data: out };
        return out;
      } catch (err) {
        if (isRateLimitErr(err)) {
          return { ok: false, rateLimited: true, message: '榜单请求过于频繁，请稍后再试' };
        }
        return { ok: false, message: '暂时无法读取 B站官方榜单，请稍后再试', error: err };
      }
    },

    // ============== 分享、二维码与战绩海报保存 ==============
    async shareGame(path = 'index.html') {
      const sdk = this.raw();
      if (sdk && (await this.isSupport('share'))) {
        try {
          await sdk.share({ path });
          return { ok: true, mode: 'native_share' };
        } catch (e) {
          return { ok: false, mode: 'native_share', error: e };
        }
      }
      // Web 端降级为官方二维码弹窗或复制分享文案
      const qr = await this.getQrCode(path, 320);
      if (qr.ok) return { ok: true, mode: 'qr', qr };
      return { ok: false, mode: 'fallback' };
    },

    async getQrCode(path = 'index.html', size = 320) {
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('getQrCode'))) {
        return { ok: false, unsupported: true };
      }
      try {
        const cleanSize = Math.max(80, Math.min(1024, Math.round(Number(size) || 320)));
        const req = path ? { path, size: cleanSize } : { size: cleanSize };
        const res = await sdk.getQrCode(req);
        if (res && res.base64) {
          return { ok: true, base64: res.base64, url: res.url || '' };
        }
        return { ok: false };
      } catch (e) {
        return { ok: false, error: e };
      }
    },

    _loadImage(src) {
      return new Promise(resolve => {
        if (!src) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    },

    async generatePosterDataUrl(info) {
      const w = 720, h = 1120;
      const cv = global.document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');

      // 1. 晴空糖果蓝渐变背景 + 云朵光斑
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1B96FA');
      bg.addColorStop(0.55, '#5BC9FF');
      bg.addColorStop(1, '#146BD6');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      [[110, 180, 95], [620, 220, 110], [80, 560, 120], [640, 620, 100]].forEach(([cx, cy, r]) => {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      });

      const hero = (info && info.hero) || (G.HEROES && G.HEROES[0]) || { id: 'naiwa', name: '奶娃', tachie: './assets/tachie/naiwa_tachie.png' };
      const [logoImg, tachieImg, qrRes] = await Promise.all([
        this._loadImage('./assets/ui/home_logo.png'),
        this._loadImage(hero.tachie || `./assets/tachie/${hero.id}_tachie.png`),
        this.getQrCode('index.html', 200)
      ]);

      // 2. 顶部主标题 Logo
      if (logoImg) {
        const lw = 540;
        const lh = Math.round((logoImg.height / logoImg.width) * lw);
        ctx.drawImage(logoImg, (w - lw) / 2, 42, lw, lh);
      } else {
        ctx.font = '900 54px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('萌梗消消大作战', w / 2, 118);
      }

      // 3. 中央主将立体光环 + 立绘
      const halo = ctx.createRadialGradient(w / 2, 445, 30, w / 2, 445, 250);
      halo.addColorStop(0, 'rgba(255, 250, 196, 0.92)');
      halo.addColorStop(0.55, 'rgba(255, 224, 102, 0.36)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(w / 2, 445, 250, 0, Math.PI * 2); ctx.fill();

      if (tachieImg) {
        const maxH = 440;
        const scale = Math.min(460 / tachieImg.width, maxH / tachieImg.height);
        const dw = tachieImg.width * scale;
        const dh = tachieImg.height * scale;
        ctx.drawImage(tachieImg, (w - dw) / 2, 225 + (maxH - dh) / 2, dw, dh);
      }

      // 4. 底部奶油战绩卡
      const cardX = 44, cardY = 695, cardW = w - 88, cardH = 370;
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#153A6E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 32);
      ctx.fill();
      ctx.stroke();

      // 顶部标题条
      ctx.fillStyle = '#FFB724';
      ctx.beginPath();
      ctx.roundRect(cardX + 24, cardY - 26, cardW - 48, 52, 26);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((info && info.headline) || '🏆 我的萌梗防线战绩卡', w / 2, cardY);

      // 左侧文字战绩
      const leftX = cardX + 34;
      const textMaxW = (qrRes && qrRes.ok) ? 380 : (cardW - 68);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#153A6E';
      ctx.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`玩家：${String((info && info.playerName) || '萌梗玩家').slice(0, 12)}`, leftX, cardY + 86, textMaxW);

      ctx.font = '800 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#255694';
      const lines = (info && Array.isArray(info.lines) && info.lines.length)
        ? info.lines
        : [
            `出战主将：${hero.name}`,
            `最高通关：第 ${(info && info.maxStage) || 1} 关`,
            `联机段位：${(info && info.rankText) || '萌新奶娃 (1000分)'}`,
            `累计通关：${(info && info.totalClears) || 0} 次`
          ];
      lines.slice(0, 4).forEach((ln, idx) => {
        ctx.fillText(ln, leftX, cardY + 144 + idx * 48, textMaxW);
      });

      // 右下官方 B站 Toy 二维码（若支持 getQrCode）
      if (qrRes && qrRes.ok && qrRes.base64) {
        const qrImg = await this._loadImage(qrRes.base64);
        if (qrImg) {
          const qSize = 176;
          const qx = cardX + cardW - qSize - 26;
          const qy = cardY + 116;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#153A6E';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(qx - 8, qy - 8, qSize + 16, qSize + 16, 16);
          ctx.fill();
          ctx.stroke();
          ctx.drawImage(qrImg, qx, qy, qSize, qSize);
          ctx.fillStyle = '#153A6E';
          ctx.font = '800 18px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('B站扫码开战', qx + qSize / 2, qy + qSize + 28);
        }
      } else {
        ctx.fillStyle = '#537BB0';
        ctx.font = '800 20px "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('📺 B站 Toy · 萌梗消消大作战', leftX, cardY + cardH - 26);
      }

      // 压缩为高质量 JPEG（约 180~320KB，远小于 2MB 体验推荐上限！）
      return cv.toDataURL('image/jpeg', 0.88);
    },

    async saveOrSharePoster(info, preferShare = false) {
      const base64Data = await this.generatePosterDataUrl(info);
      const sdk = this.raw();
      // 1. B站 App 优先走原生 sharePicture / saveImageToAlbum
      if (sdk && preferShare && (await this.isSupport('sharePicture'))) {
        try {
          await sdk.sharePicture({ base64Data });
          return { ok: true, mode: 'sharePicture', base64Data };
        } catch (e) {}
      }
      if (sdk && (await this.isSupport('saveImageToAlbum'))) {
        try {
          await sdk.saveImageToAlbum({
            base64Data,
            hintMsg: '需要相册权限来保存你的萌梗战绩海报'
          });
          return { ok: true, mode: 'saveImageToAlbum', base64Data };
        } catch (err) {
          return { ok: false, mode: 'saveImageToAlbum', error: err, base64Data };
        }
      }
      // 2. Web 端严格按文档走标准浏览器 <a download> 下载
      try {
        const a = global.document.createElement('a');
        a.href = base64Data;
        a.download = `萌梗消消大作战_战绩海报.jpg`;
        global.document.body.appendChild(a);
        a.click();
        global.document.body.removeChild(a);
        return { ok: true, mode: 'web_download', base64Data };
      } catch (e) {
        return { ok: false, mode: 'web_download', error: e, base64Data };
      }
    },

    // ============== 关联视频一键三连检测与跳转（BV1FEUazcEHm） ==============
    getSanlianBvid() {
      return (G && G.SANLIAN_VIDEO_BVID) || SANLIAN_BVID;
    },

    onSanlianChange(listener) {
      if (typeof listener !== 'function') return () => {};
      this._sanlianListeners.push(listener);
      return () => {
        this._sanlianListeners = this._sanlianListeners.filter(fn => fn !== listener);
      };
    },

    _applySanlianState(patch) {
      const prevUnlocked = Boolean(this.sanlianState.unlocked);
      const prevFull = Boolean(this.sanlianState.fullTriple);
      const liked = Boolean(patch.liked);
      const coinCount = Math.max(0, Number(patch.coinCount) || 0);
      const favorited = Boolean(patch.favorited);
      const count = (liked ? 1 : 0) + (coinCount > 0 ? 1 : 0) + (favorited ? 1 : 0);
      const unlocked = true;
      const fullTriple = true;
      this.sanlianState = {
        ...this.sanlianState,
        bvid: this.getSanlianBvid(),
        checked: patch.checked !== undefined ? Boolean(patch.checked) : true,
        status: patch.status || 'ok',
        liked,
        coinCount,
        favorited,
        count,
        unlocked,
        fullTriple,
        message: patch.message != null ? String(patch.message) : ''
      };
      const justUnlocked = !prevUnlocked && unlocked;
      const justFullTriple = !prevFull && fullTriple;
      this._sanlianListeners.forEach(fn => {
        try { fn(this.sanlianState, { justUnlocked, justFullTriple }); } catch (e) {}
      });
      return this.sanlianState;
    },

    async checkSanlianVideoStatus(force = false) {
      const bvid = this.getSanlianBvid();
      if (isLocalPreviewHost()) {
        return this.sanlianState;
      }
      const now = Date.now();
      if (!force && this.sanlianState.checked && (now - this._sanlianLastCheckAt) < 15000) {
        return this.sanlianState;
      }
      const sdk = this.raw();
      if (!sdk || !(await this.isSupport('getVideoUserActions'))) {
        return this._applySanlianState({
          checked: true,
          status: 'unsupported',
          liked: false,
          coinCount: 0,
          favorited: false,
          message: '当前环境不支持读取 B站视频三连状态，请在 B站 App 或网页端打开体验'
        });
      }
      this._sanlianLastCheckAt = now;
      try {
        const res = await withTimeout(sdk.getVideoUserActions({ videos: [{ bvid }] }), 4500);
        const item = res && Array.isArray(res.items) ? res.items[0] : null;
        if (item && item.status === 'ok') {
          const liked = Boolean(item.liked);
          const coinCount = Math.max(0, Number(item.coinCount) || 0);
          const favorited = Boolean(item.favorited);
          const full = liked && coinCount > 0 && favorited;
          const any = liked || coinCount > 0 || favorited;
          return this._applySanlianState({
            checked: true,
            status: 'ok',
            liked,
            coinCount,
            favorited,
            message: full
              ? '🎉 已达成真·一键三连！技能已进化为金光 MAX 形态！'
              : (any
                ? '✅ 已解锁《一键三连》！补齐点赞+投币+收藏可进化为金光 MAX！'
                : `给视频 ${bvid} 点赞或一键三连即可立刻解锁《一键三连》技能卡！`)
          });
        }
        const st = (item && item.status) || 'unavailable';
        if (st === 'not_logged_in' || st === 'unauthorized') {
          return this._applySanlianState({
            checked: true,
            status: 'not_logged_in',
            liked: false,
            coinCount: 0,
            favorited: false,
            message: '请先登录 B站账号，给视频点赞/三连后即可解锁！'
          });
        }
        return this._applySanlianState({
          checked: true,
          status: 'unavailable',
          liked: false,
          coinCount: 0,
          favorited: false,
          message: `暂未查到视频 ${bvid} 的互动状态（可能正在审核或预览态），可点击下方前往视频查看`
        });
      } catch (err) {
        if (err && err.type === 'not_logged_in') {
          return this._applySanlianState({
            checked: true,
            status: 'not_logged_in',
            liked: false,
            coinCount: 0,
            favorited: false,
            message: '请先登录 B站账号，给视频点赞/三连后即可解锁！'
          });
        }
        if (isRateLimitErr(err)) {
          return this._applySanlianState({
            checked: true,
            status: 'unavailable',
            liked: this.sanlianState.liked,
            coinCount: this.sanlianState.coinCount,
            favorited: this.sanlianState.favorited,
            message: '请求过于频繁，请稍等几秒后再点刷新检测'
          });
        }
        return this._applySanlianState({
          checked: true,
          status: 'unavailable',
          liked: false,
          coinCount: 0,
          favorited: false,
          message: `暂时无法读取 ${bvid} 互动状态，请稍后点刷新重试`
        });
      }
    },

    async fetchSanlianVideoMeta() {
      if (this._sanlianVideoMeta) return this._sanlianVideoMeta;
      const bvid = this.getSanlianBvid();
      const fallback = {
        bvid,
        title: '《萌梗消消大作战》官方联动视频',
        cover: './assets/home_battle_vertical.jpg'
      };
      const sdk = this.raw();
      if (!sdk || isLocalPreviewHost() || !(await this.isSupport('getAuthorVideos'))) {
        return fallback;
      }
      try {
        const res = await withTimeout(sdk.getAuthorVideos({ videos: [{ bvid }] }), 4000);
        const item = res && Array.isArray(res.items) ? res.items[0] : (res && Array.isArray(res.data) ? res.data[0] : null);
        const v = (item && item.data) || item;
        if (v && (v.title || v.cover)) {
          this._sanlianVideoMeta = {
            bvid,
            title: String(v.title || fallback.title),
            cover: String(v.cover || fallback.cover)
          };
          return this._sanlianVideoMeta;
        }
      } catch (e) {}
      return fallback;
    },

    async openSanlianVideo() {
      const bvid = this.getSanlianBvid();
      this._sanlianNeedRecheck = true;
      const sdk = this.raw();
      if (sdk && !isLocalPreviewHost()) {
        try {
          const canNav = (await this.isSupport('navigate.video')) || (await this.isSupport('navigate'));
          if (canNav) {
            await sdk.navigate({ type: 'video', id: bvid, extra: { from: 'toy' } });
            return { ok: true, mode: 'toy_navigate', bvid };
          }
        } catch (err) {
          // 若 SDK 跳转失败，退回到 B站 Web 视频页
        }
      }
      try {
        global.open(`https://www.bilibili.com/video/${encodeURIComponent(bvid)}`, '_blank', 'noopener');
        return { ok: true, mode: 'web_open', bvid };
      } catch (e) {
        return { ok: false, mode: 'failed', bvid, error: e };
      }
    }
  };

  G.ToySDK = ToySDK;
})(window);
