/* ==========================================================================
   storage.js · 存档管理 + B站 Toy JS SDK 适配层 + 联机异步镜像编解码
   + 预留实时 WebSocket 联机客户端接口
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});
  const SAVE_KEY = 'meme_match_toy_save_v2';

  const DEFAULT_SAVE = {
    coins: 120,
    maxClearedStage: 0,      // 0 代表当前挑战第 1 关
    stageClears: {},         // 每关累计通关次数 { "1": 3, "5": 2, ... }，支持多次刷关冲精通！
    selectedHero: 'naiwa',
    unlockedHeroes: ['naiwa'],
    unlockedSkills: ['sanlian'],
    equippedSkills: ['sanlian'],
    permUpgrades: { atk: 0, wall: 0, charge: 0, luck: 0 },
    pvp: { elo: 1000, wins: 0, losses: 0, lastGhostCode: '' },
    settings: { sfx: true, bgm: true, bgmVol: 0.45, danmaku: true, difficulty: 'normal' }
  };

  const DEFAULT_DISK_DIR = 'D:\\Projects\\meme-match-toy\\save_data';

  function mergeWithDefaults(parsed) {
    if (!parsed || typeof parsed !== 'object') return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    return {
      ...JSON.parse(JSON.stringify(DEFAULT_SAVE)),
      ...parsed,
      stageClears: { ...(parsed.stageClears && typeof parsed.stageClears === 'object' ? parsed.stageClears : {}) },
      permUpgrades: { ...DEFAULT_SAVE.permUpgrades, ...(parsed.permUpgrades || {}) },
      pvp: { ...DEFAULT_SAVE.pvp, ...(parsed.pvp || {}) },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) }
    };
  }

  function isLocalServer() {
    return false;
  }

  const Storage = {
    data: null,
    toySDK: null,
    diskStorageDir: DEFAULT_DISK_DIR,
    diskSynced: false,
    isLocalDev: false,
    backendLabel: '本地存档 (localStorage)',

    init() {
      this.isLocalDev = isLocalServer();
      this.toySDK = (G.ToySDK && G.ToySDK.isHostRuntime && G.ToySDK.isHostRuntime()) ? G.ToySDK.raw() : null;
      this.data = this.loadLocal();
      this._ensureMilestoneUnlocks();
      if (this.toySDK) {
        this.backendLabel = 'B站 Toy 云存档 + 本地双备';
      } else if (this.isLocalDev) {
        this.backendLabel = 'D盘默认存储 (同步中...)';
        this.syncWithDiskStorage();
      } else {
        this.backendLabel = '本地存档 (localStorage)';
      }
      return this.data;
    },

    // 自动补发已通关但新版本新增的里程碑主将 + 为旧存档回填已通关关卡的初始通关次数（1次）
    _ensureMilestoneUnlocks() {
      if (!this.data) return;
      const mc = this.data.maxClearedStage || 0;
      if (mc >= 25 && !this.data.unlockedHeroes.includes('doroguga')) {
        this.data.unlockedHeroes.push('doroguga');
      }
      if (!this.data.stageClears || typeof this.data.stageClears !== 'object') {
        this.data.stageClears = {};
      }
      for (let s = 1; s <= mc; s++) {
        const k = String(s);
        if (!this.data.stageClears[k] || this.data.stageClears[k] < 1) {
          this.data.stageClears[k] = 1;
        }
      }
    },

    getStageClears(stageId) {
      if (!this.data || !this.data.stageClears) return 0;
      return Math.max(0, Number(this.data.stageClears[String(stageId)]) || 0);
    },

    recordStageClear(stageId) {
      if (!this.data) return 1;
      if (!this.data.stageClears || typeof this.data.stageClears !== 'object') {
        this.data.stageClears = {};
      }
      const key = String(stageId);
      const next = (Number(this.data.stageClears[key]) || 0) + 1;
      this.data.stageClears[key] = next;
      if (stageId > (this.data.maxClearedStage || 0)) {
        this.data.maxClearedStage = stageId;
      }
      return next;
    },

    getTotalClears() {
      if (!this.data || !this.data.stageClears) return 0;
      return Object.values(this.data.stageClears).reduce((acc, v) => acc + (Number(v) || 0), 0);
    },

    getMasteredCount() {
      if (!this.data || !this.data.stageClears || !G.STAGES) return 0;
      let cnt = 0;
      for (const st of G.STAGES) {
        if (this.getStageClears(st.id) >= (st.targetClears || 3)) cnt++;
      }
      return cnt;
    },

    loadLocal() {
      try {
        const raw = global.localStorage.getItem(SAVE_KEY);
        if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
        return mergeWithDefaults(JSON.parse(raw));
      } catch (e) {
        return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      }
    },

    saveToDisk() {
      if (!isLocalServer() || typeof global.fetch !== 'function') return;
      try {
        global.fetch('./api/storage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.data)
        }).then(r => {
          if (r && r.ok) {
            this.diskSynced = true;
            if (!this.toySDK) this.backendLabel = 'D盘默认存储 (已同步)';
          }
        }).catch(() => {});
      } catch (e) {}
    },

    async syncWithDiskStorage() {
      if (!isLocalServer() || typeof global.fetch !== 'function') return;
      try {
        const res = await global.fetch('./api/storage', { cache: 'no-store' });
        if (!res.ok) {
          this.backendLabel = '本地存档 (localStorage)';
          return;
        }
        const json = await res.json();
        if (!json || !json.ok) return;
        this.diskSynced = true;
        if (json.storageDir) this.diskStorageDir = json.storageDir;
        this.backendLabel = 'D盘默认存储 (已同步)';

        if (json.exists && json.data && typeof json.data === 'object') {
          const diskData = mergeWithDefaults(json.data);
          const diskTs = Number(diskData._savedAt || 0);
          const localTs = Number(this.data._savedAt || 0);
          const diskClears = Object.values(diskData.stageClears || {}).reduce((a, v) => a + (Number(v) || 0), 0);
          const localClears = Object.values(this.data.stageClears || {}).reduce((a, v) => a + (Number(v) || 0), 0);
          const diskScore = (diskData.maxClearedStage || 0) * 10 + (diskData.unlockedHeroes || []).length + diskClears;
          const localScore = (this.data.maxClearedStage || 0) * 10 + (this.data.unlockedHeroes || []).length + localClears;
          if (diskTs > localTs || (diskTs === localTs && diskScore > localScore)) {
            this.data = diskData;
            this._ensureMilestoneUnlocks();
            try { global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) {}
            if (G.Audio) {
              G.Audio.enabled = Boolean(this.data.settings.sfx);
              if (G.Audio.setBgmVolume) G.Audio.setBgmVolume(this.data.settings.bgmVol != null ? this.data.settings.bgmVol : 0.45);
              if (G.Audio.setBgmEnabled) G.Audio.setBgmEnabled(this.data.settings.bgm !== false);
            }
            if (G.App && typeof G.App.refreshHomeUI === 'function') G.App.refreshHomeUI();
          } else {
            this.saveToDisk();
          }
        } else {
          // 首次迁移到 D 盘：立即把当前浏览器存档与设置落盘到 D:\Projects\meme-match-toy\save_data\game_save.json
          if (!this.data._savedAt) this.data._savedAt = Date.now();
          this.saveToDisk();
        }
        const statusEl = global.document && global.document.getElementById('toy-sdk-status');
        if (statusEl) statusEl.textContent = this.backendLabel;
        const dirEl = global.document && global.document.getElementById('storage-dir-status');
        if (dirEl) dirEl.textContent = this.diskStorageDir;
      } catch (e) {
        if (!this.toySDK) this.backendLabel = '本地存档 (localStorage)';
      }
    },

    save(urgent = false) {
      this.data._savedAt = Date.now();
      try {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch (e) { /* 忽略无痕模式写入异常 */ }

      // 仅本地开发服务（127.0.0.1 / localhost）时同步落盘至 D 盘 save_data/game_save.json
      if (isLocalServer()) {
        this.saveToDisk();
      }

      // B站 Toy 云存储：严格防抖合并 + 关键节点批量落盘，杜绝高频写爆 307044 限流
      if (G.ToySDK && G.ToySDK.scheduleCloudSave) {
        G.ToySDK.scheduleCloudSave(this.data, Boolean(urgent));
      }
    },

    mergeCloudSave(cloudRaw) {
      if (!cloudRaw || typeof cloudRaw !== 'object') return false;
      const cloudData = mergeWithDefaults(cloudRaw);
      const cloudTs = Number(cloudData._savedAt || 0);
      const localTs = Number((this.data && this.data._savedAt) || 0);
      const cloudClears = Object.values(cloudData.stageClears || {}).reduce((a, v) => a + (Number(v) || 0), 0);
      const localClears = Object.values((this.data && this.data.stageClears) || {}).reduce((a, v) => a + (Number(v) || 0), 0);
      const cloudScore = (cloudData.maxClearedStage || 0) * 100 + (cloudData.unlockedHeroes || []).length * 10 + cloudClears;
      const localScore = ((this.data && this.data.maxClearedStage) || 0) * 100 + ((this.data && this.data.unlockedHeroes) || []).length * 10 + localClears;

      if (cloudScore > localScore || (cloudScore === localScore && cloudTs > localTs)) {
        this.data = cloudData;
        this._ensureMilestoneUnlocks();
        this.backendLabel = 'B站 Toy 云存档 (已同步)';
        try { global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) {}
        if (G.Audio) {
          G.Audio.enabled = Boolean(this.data.settings.sfx);
          if (G.Audio.setBgmVolume) G.Audio.setBgmVolume(this.data.settings.bgmVol != null ? this.data.settings.bgmVol : 0.45);
          if (G.Audio.setBgmEnabled) G.Audio.setBgmEnabled(this.data.settings.bgm !== false);
        }
        if (G.App && typeof G.App.refreshHomeUI === 'function') G.App.refreshHomeUI();
        return true;
      } else if (localScore > cloudScore && G.ToySDK && G.ToySDK.scheduleCloudSave) {
        this.backendLabel = 'B站 Toy 云存档 (已同步)';
        G.ToySDK.scheduleCloudSave(this.data, true);
      }
      return false;
    },

    reset() {
      this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      this.save(true);
      if (G.ToySDK && G.ToySDK.clearCloudSave) {
        G.ToySDK.clearCloudSave();
      }
    },

    // ============== 异步真玩家联机：镜像约战码编解码 ==============
    // 将一场对局的主将、段位、前 40 次关键出兵/干扰事件压缩为短字符串，可发在 B站 评论区约战
    encodeGhost(ghostObj) {
      try {
        const compact = {
          n: String(ghostObj.name || 'B站玩家').slice(0, 12),
          h: ghostObj.heroId || 'naiwa',
          e: Math.round(ghostObj.elo || 1000),
          // events: [timeSec, col, heroIdx, tier, garbageFlag]
          ev: (ghostObj.events || []).slice(0, 45).map(ev => [
            Math.round(ev.t * 10) / 10,
            ev.col,
            ev.heroIdx,
            ev.tier,
            ev.garbage ? 1 : 0
          ])
        };
        const json = JSON.stringify(compact);
        const b64 = btoa(unescape(encodeURIComponent(json)));
        return 'MEME1:' + b64;
      } catch (e) {
        return '';
      }
    },

    decodeGhost(code) {
      if (!code || typeof code !== 'string') return null;
      const trimmed = code.trim();
      if (!trimmed.startsWith('MEME1:')) return null;
      try {
        const b64 = trimmed.slice(6);
        const json = decodeURIComponent(escape(atob(b64)));
        const obj = JSON.parse(json);
        if (!obj || !Array.isArray(obj.ev)) return null;
        return {
          name: obj.n || '神秘挑战者',
          heroId: obj.h || 'naiwa',
          elo: obj.e || 1000,
          isGhostReplay: true,
          events: obj.ev.map(arr => ({
            t: Number(arr[0]) || 1,
            col: Math.max(0, Math.min(G.GRID_COLS - 1, Number(arr[1]) || 0)),
            heroIdx: Math.max(0, Math.min((G.HEROES ? G.HEROES.length - 1 : 4), Number(arr[2]) || 0)),
            tier: Math.max(1, Math.min(3, Number(arr[3]) || 1)),
            garbage: Boolean(arr[4])
          }))
        };
      } catch (e) {
        return null;
      }
    },

    // 确定性种子伪随机数（用于好友房间码同盘竞速）
    createSeededRng(seedStr) {
      let h = 2166136261 >>> 0;
      const s = String(seedStr || 'DORO66');
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return function () {
        h += 0x6D2B79F5;
        let t = Math.imul(h ^ (h >>> 15), 1 | h);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
  };

  // V2.0 实时 WebSocket 联机预留适配层（后续部署轻量 Node/Go 服务器可直接接入）
  G.PvPRealtime = {
    ws: null,
    connected: false,
    connect(wsUrl, roomId, handlers) {
      if (!wsUrl) return false;
      try {
        this.ws = new WebSocket(wsUrl);
        this.ws.onopen = () => {
          this.connected = true;
          this.send({ type: 'join', roomId });
          if (handlers && handlers.onOpen) handlers.onOpen();
        };
        this.ws.onmessage = e => {
          try {
            const msg = JSON.parse(e.data);
            if (handlers && handlers.onMessage) handlers.onMessage(msg);
          } catch (err) {}
        };
        this.ws.onclose = () => {
          this.connected = false;
          if (handlers && handlers.onClose) handlers.onClose();
        };
        return true;
      } catch (e) {
        return false;
      }
    },
    send(payload) {
      if (this.ws && this.connected) {
        this.ws.send(JSON.stringify(payload));
      }
    },
    disconnect() {
      if (this.ws) { this.ws.close(); this.ws = null; this.connected = false; }
    }
  };

  G.Storage = Storage;
})(window);
