/* ==========================================================================
   audio.js · Web Audio API 零外部素材 Q弹卡通音效合成器
   消除升调音阶 / 4消5消爆发 / 发射 / 受击 / 障碍破碎 / 大招 / 胜负音效
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  const CUSTOM_SFX_KEY = 'meme_match_toy_custom_sfx_v1';

  const MEME_CLIPS = {
    naiwa_bv:      './assets/audio/naiwa_bv.wav?v=27',
    doro_bv:       './assets/audio/doro_bv.wav?v=27',
    guga_bv:       './assets/audio/guga_bv.wav?v=27',
    fatfish_bv:    './assets/audio/fatfish_bv.wav?v=27',
    fatfish_error: './assets/audio/fatfish_error.mp3?v=27',
    fatfish_munch: './assets/audio/fatfish_munch.mp3?v=27'
  };

  // 5 大主将专属模拟声线文字旁白包（1.奶娃魔性小奶音 / 2.Doro软萌萝莉音 / 3.咕嘎元气热血音 / 4.大肥鱼赛博女仆音 / 5.咕嘎×Doro双人合唱）
  const ANNOUNCER_HEROES = ['naiwa', 'doro', 'guga', 'fatfish', 'doroguga'];
  const ANNOUNCER_KEYS = ['good', 'nice', 'combo2', 'combo3', 'combo4', 'combo5', 'four', 'lt', 'five', 'super_combo', 'rainbow', 'double_rainbow', 'shuffle'];
  const THREE_LABELS = {
    naiwa:    ['✨ 哈哈漂亮!', '✨ 嘿嘿干得好!'],
    doro:     ['🍊 欧润吉漂亮!', '✨ 嘻嘻干得好!'],
    guga:     ['🥊 咕嘎漂亮!', '✨ 嘿呀干得好!'],
    fatfish:  ['🍚 嗯哼漂亮!', '✨ 理直气壮!'],
    doroguga: ['💞 双子漂亮!', '💞 天下第一好!']
  };
  function getAnnouncerUrl(heroId, key) {
    const hid = ANNOUNCER_HEROES.includes(heroId) ? heroId : 'naiwa';
    return `./assets/audio/announcer/${hid}/${key}.wav?v=46`;
  }

  // 16 张局内肉鸽 B站 热梗强化卡专属原声音效包
  const ROGUE_MEME_IDS = [
    'atk_up', 'hp_up', 'spd_up', 'mambo_heal', 'love_self',
    'ult_fast', 'double_4', 'crit_up', 'frost_ammo', 'cd_fast', 'jiehuafa',
    'yanpai', 'zhijing', 'jie_luck', 'meteor', 'cao_burst'
  ];
  function getRogueClipUrl(upgId) {
    return `./assets/audio/rogue/${upgId}.wav?v=69`;
  }

  const AudioSFX = {
    ctx: null,
    enabled: true,
    bgmEnabled: true,
    bgmVolume: 0.45,
    bgmTrack: null,
    _bgmPaused: false,
    _bgmTimer: null,
    _bgmStep: 0,
    _bgmNextTime: 0,
    _bgmBus: null,
    _bgmDuckGain: null,
    _bgmMasterGain: null,
    _bgmDuckTimer: null,
    _noiseBuf: null,
    _bgmUnlockBound: false,
    _bgmAutoHidden: false,
    _clipCache: {},
    _bufCache: {},
    _bufPending: {},
    _customVoices: {},
    _activeVoice: null,
    _activeVoiceSrc: null,
    _activeAnnouncer: null,
    _activeAnnouncerSrc: null,
    _activeTimers: [],
    _lastComboVoiceTs: 0,
    _lastThreeAnnounceTs: 0,
    _threeAnnounceAlt: false,

    loadCustomVoices() {
      try {
        const raw = global.localStorage.getItem(CUSTOM_SFX_KEY);
        this._customVoices = raw ? JSON.parse(raw) : {};
      } catch (e) {
        this._customVoices = {};
      }
      this._syncCustomVoicesFromDisk();
    },

    _isLocalDiskApi() {
      return false;
    },

    _saveCustomVoicesToDisk() {
      if (!this._isLocalDiskApi()) return;
      try {
        global.fetch('./api/custom-sfx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this._customVoices || {})
        }).catch(() => {});
      } catch (e) {}
    },

    _syncCustomVoicesFromDisk() {
      if (!this._isLocalDiskApi()) return;
      try {
        global.fetch('./api/custom-sfx', { cache: 'no-store' })
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (!json || !json.ok) return;
            if (json.exists && json.data && Object.keys(json.data).length > 0 && Object.keys(this._customVoices).length === 0) {
              this._customVoices = json.data;
              try { global.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this._customVoices)); } catch (e) {}
            } else if (Object.keys(this._customVoices).length > 0) {
              this._saveCustomVoicesToDisk();
            }
          }).catch(() => {});
      } catch (e) {}
    },

    hasCustomVoice(heroId) {
      return Boolean(this._customVoices && this._customVoices[heroId]);
    },

    setCustomVoice(heroId, dataUrl) {
      this._customVoices[heroId] = dataUrl;
      try {
        global.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this._customVoices));
      } catch (e) {
        delete this._customVoices[heroId];
        return false;
      }
      this._saveCustomVoicesToDisk();
      return true;
    },

    clearCustomVoice(heroId) {
      delete this._customVoices[heroId];
      try {
        global.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this._customVoices));
      } catch (e) {}
      this._saveCustomVoicesToDisk();
    },

    // Web Audio API 零卡顿解码缓存（消除手机端每次三消/大招 new Audio 导致的瞬时顿挫！）
    _ensureBuffer(cacheKey, url) {
      if (!cacheKey || !url || this._bufCache[cacheKey] || this._bufPending[cacheKey]) return;
      if (typeof global.fetch !== 'function') return;
      const ctx = this.ctx;
      if (!ctx || typeof ctx.decodeAudioData !== 'function') return;
      this._bufPending[cacheKey] = true;
      global.fetch(url)
        .then(r => (r && r.ok ? r.arrayBuffer() : null))
        .then(ab => {
          if (!ab || !this.ctx) return null;
          return new Promise((resolve) => {
            try {
              const p = this.ctx.decodeAudioData(ab, buf => resolve(buf), () => resolve(null));
              if (p && typeof p.then === 'function') p.then(resolve).catch(() => resolve(null));
            } catch (e) { resolve(null); }
          });
        })
        .then(buf => {
          if (buf) this._bufCache[cacheKey] = buf;
        })
        .catch(() => {})
        .finally(() => { delete this._bufPending[cacheKey]; });
    },

    _getPooledAudio(cacheKey, url) {
      let a = this._clipCache[cacheKey];
      if (!a) {
        a = new Audio(url);
        a.preload = 'metadata';
        this._clipCache[cacheKey] = a;
      }
      return a;
    },

    _playCachedClip(cacheKey, url, opts = {}) {
      const vol = Math.max(0, Math.min(1, opts.volume != null ? opts.volume : 0.9));
      const rate = opts.playbackRate || 1.0;
      const startSec = opts.startSec || 0;
      const maxDurSec = opts.maxDurSec || 0;
      const isAnnouncer = Boolean(opts.isAnnouncer);
      const replaceVoice = opts.replaceVoice !== false;

      // 优先走 Web Audio AudioBuffer 播放：0ms 启动延迟、零原生播放器 GC 抖动！
      const ctx = this.ensureCtx();
      const buf = this._bufCache[cacheKey];
      if (ctx && buf && ctx.state === 'running') {
        try {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          if (rate !== 1.0) src.playbackRate.value = rate;
          const gain = ctx.createGain();
          const now = ctx.currentTime;
          gain.gain.setValueAtTime(vol, now);
          const safeOffset = Math.min(startSec, Math.max(0, buf.duration - 0.1));
          const playDur = maxDurSec > 0 ? Math.min(maxDurSec, Math.max(0.1, buf.duration - safeOffset)) : 0;
          if (playDur > 0.35) {
            gain.gain.setValueAtTime(vol, now + playDur - 0.28);
            gain.gain.linearRampToValueAtTime(0.0001, now + playDur);
          }
          src.connect(gain);
          gain.connect(ctx.destination);
          if (isAnnouncer) {
            this._activeAnnouncerSrc = src;
          } else if (replaceVoice) {
            this._activeVoiceSrc = src;
          }
          src.onended = () => {
            if (this._activeAnnouncerSrc === src) this._activeAnnouncerSrc = null;
            if (this._activeVoiceSrc === src) this._activeVoiceSrc = null;
            try { src.disconnect(); gain.disconnect(); } catch (e) {}
          };
          if (playDur > 0) src.start(now, safeOffset, playDur);
          else src.start(now, safeOffset);
          return true;
        } catch (e) {}
      }

      // 后台异步解码为 AudioBuffer 供后续零卡顿复用，同时本次直接复用池内 <audio> 实例
      this._ensureBuffer(cacheKey, url);
      try {
        const audio = this._getPooledAudio(cacheKey, url);
        try { audio.pause(); } catch (e) {}
        audio.volume = vol;
        if (rate !== 1.0) {
          audio.playbackRate = rate;
          if ('preservesPitch' in audio) audio.preservesPitch = false;
          if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = false;
          if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = false;
        } else if (audio.playbackRate !== 1.0) {
          audio.playbackRate = 1.0;
        }
        try {
          audio.currentTime = startSec > 0 && Number.isFinite(audio.duration)
            ? Math.min(startSec, Math.max(0, audio.duration - 0.5))
            : 0;
        } catch (e) {}
        if (isAnnouncer) this._activeAnnouncer = audio;
        else if (replaceVoice) this._activeVoice = audio;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});

        if (maxDurSec > 0) {
          const fadeStartMs = Math.max(120, (maxDurSec - 0.32) * 1000);
          const tFade = setTimeout(() => {
            try { audio.pause(); audio.currentTime = 0; } catch (e) {}
          }, fadeStartMs + 280);
          this._activeTimers.push(tFade);
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    preloadHeroAnnouncer(heroId) {
      const hid = ANNOUNCER_HEROES.includes(heroId) ? heroId : 'naiwa';
      // 仅预热常用消除旁白，避免首屏一口气新建过多原生 Audio 实例
      ['good', 'nice', 'combo2', 'combo3', 'four', 'lt', 'five'].forEach(k => {
        const ck = `ann_${hid}_${k}`;
        const url = getAnnouncerUrl(hid, k);
        this._ensureBuffer(ck, url);
        if (!this._clipCache[ck]) {
          try {
            const a = new Audio(url);
            a.preload = 'metadata';
            this._clipCache[ck] = a;
          } catch (e) {}
        }
      });
    },

    preloadMemeClips() {
      this.loadCustomVoices();
      Object.keys(MEME_CLIPS).forEach(k => {
        this._ensureBuffer(`meme_${k}`, MEME_CLIPS[k]);
        if (!this._clipCache[`meme_${k}`]) {
          try {
            const a = new Audio(MEME_CLIPS[k]);
            a.preload = 'metadata';
            this._clipCache[`meme_${k}`] = a;
          } catch (e) {}
        }
      });
      const curHero = (G.Storage && G.Storage.data && G.Storage.data.selectedHero) || 'naiwa';
      this.preloadHeroAnnouncer(curHero);
    },

    stopAnnouncer() {
      if (this._activeAnnouncerSrc) {
        try { this._activeAnnouncerSrc.stop(); } catch (e) {}
        this._activeAnnouncerSrc = null;
      }
      if (this._activeAnnouncer) {
        try {
          this._activeAnnouncer.pause();
          this._activeAnnouncer.currentTime = 0;
        } catch (e) {}
        this._activeAnnouncer = null;
      }
    },

    // 按当前出战主将的专属模拟声线播报棋盘文字旁白（自动避让大招原声，连消顺滑衔接）
    playAnnouncer(kind = 'three', combo = 1, heroId = null) {
      if (!this.enabled) return null;
      if (this._activeVoiceSrc || (this._activeVoice && !this._activeVoice.paused && !this._activeVoice.ended)) {
        return null;
      }

      const activeHero = heroId
        || (G.App && G.App.battle && G.App.battle.mainHero && G.App.battle.mainHero.id)
        || (G.Storage && G.Storage.data && G.Storage.data.selectedHero)
        || 'naiwa';
      const hid = ANNOUNCER_HEROES.includes(activeHero) ? activeHero : 'naiwa';

      let clipKey = null;
      let spokenLabel = null;
      if (kind === 'super_combo') {
        clipKey = 'super_combo';
      } else if (kind === 'double_rainbow') {
        clipKey = 'double_rainbow';
      } else if (kind === 'rainbow') {
        clipKey = 'rainbow';
      } else if (kind === 'five') {
        clipKey = 'five';
      } else if (kind === 'lt') {
        clipKey = 'lt';
      } else if (kind === 'four') {
        clipKey = 'four';
      } else if (kind === 'combo') {
        if (combo >= 5) clipKey = 'combo5';
        else if (combo === 4) clipKey = 'combo4';
        else if (combo === 3) clipKey = 'combo3';
        else clipKey = 'combo2';
      } else if (kind === 'shuffle') {
        clipKey = 'shuffle';
      } else if (kind === 'three') {
        const now = Date.now();
        if (now - this._lastThreeAnnounceTs < 3000) return null;
        this._lastThreeAnnounceTs = now;
        this._threeAnnounceAlt = !this._threeAnnounceAlt;
        clipKey = this._threeAnnounceAlt ? 'good' : 'nice';
        const pair = THREE_LABELS[hid] || THREE_LABELS.naiwa;
        spokenLabel = this._threeAnnounceAlt ? pair[0] : pair[1];
      }

      if (!clipKey || !ANNOUNCER_KEYS.includes(clipKey)) return null;
      this.stopAnnouncer();
      this.duckBgm(0.54, 1.05);
      const ck = `ann_${hid}_${clipKey}`;
      const url = getAnnouncerUrl(hid, clipKey);
      this._playCachedClip(ck, url, {
        volume: kind === 'three' ? 0.88 : 0.96,
        isAnnouncer: true
      });
      return spokenLabel || clipKey;
    },

    _playDataUrl(dataUrl, opts = {}) {
      if (!this.enabled || !dataUrl) return false;
      const vol = opts.volume != null ? opts.volume : 0.9;
      if (opts.replaceVoice !== false) this.stopMemeVoice();
      this.duckBgm(0.28, 2.0);
      try {
        const audio = new Audio(dataUrl);
        audio.volume = Math.max(0, Math.min(1, vol));
        if (opts.replaceVoice !== false) this._activeVoice = audio;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        return true;
      } catch (e) {
        return false;
      }
    },

    stopMemeVoice() {
      this.stopAnnouncer();
      this._activeTimers.forEach(t => clearTimeout(t));
      this._activeTimers = [];
      if (this._activeVoiceSrc) {
        try { this._activeVoiceSrc.stop(); } catch (e) {}
        this._activeVoiceSrc = null;
      }
      if (this._activeVoice) {
        try {
          this._activeVoice.pause();
          this._activeVoice.currentTime = 0;
        } catch (e) {}
        this._activeVoice = null;
      }
    },

    // 播放本地热梗音频片段（复用 AudioBuffer / 池化实例，零主线程卡顿）
    playMemeClip(key, opts = {}) {
      if (!this.enabled || !MEME_CLIPS[key]) return false;
      const vol = opts.volume != null ? opts.volume : 0.88;
      const startSec = opts.startSec || 0;
      const maxDurSec = opts.maxDurSec || 0;
      const replaceVoice = opts.replaceVoice !== false;
      const rate = opts.playbackRate || 1.0;

      if (replaceVoice) this.stopMemeVoice();
      this.duckBgm(0.30, maxDurSec > 0 ? Math.min(3.0, maxDurSec) : 1.75);
      return this._playCachedClip(`meme_${key}`, MEME_CLIPS[key], {
        volume: vol,
        startSec,
        maxDurSec,
        replaceVoice,
        playbackRate: rate
      });
    },

    // 预载即将展示的肉鸽热梗卡原声，确保玩家点击瞬间 0 延迟播放！
    preloadRogueVoices(ids) {
      const list = Array.isArray(ids) && ids.length ? ids : ROGUE_MEME_IDS;
      list.forEach(id => {
        if (!ROGUE_MEME_IDS.includes(id)) return;
        const ck = `rogue_${id}`;
        const url = getRogueClipUrl(id);
        this._ensureBuffer(ck, url);
        if (!this._clipCache[ck]) {
          try {
            const a = new Audio(url);
            a.preload = 'metadata';
            this._clipCache[ck] = a;
          } catch (e) {}
        }
      });
    },

    // 点击「✨ 选择强化 ✨」热梗卡片时播放对应的网络经典原声音效！
    playRogueMemeVoice(upgId) {
      if (!this.enabled) return false;
      if (!ROGUE_MEME_IDS.includes(upgId)) {
        this.match(3, 2);
        return false;
      }
      const url = getRogueClipUrl(upgId);
      const ck = `rogue_${upgId}`;
      this.stopMemeVoice();
      this.stopAnnouncer();
      this.duckBgm(0.24, upgId === 'spd_up' ? 4.8 : 2.8);
      return this._playCachedClip(ck, url, { volume: 0.96, replaceVoice: true });
    },

    // 四主角释放【五消大招 / 最强觉醒】时的专属热梗语音组合（优先播放玩家自定义上传音频！）
    playHeroUltVoice(heroId) {
      if (!this.enabled) return;
      this.ultByHero(heroId);
      if (this.hasCustomVoice(heroId)) {
        this._playDataUrl(this._customVoices[heroId], { volume: 0.94, replaceVoice: true });
        return;
      }
      if (heroId === 'naiwa') {
        // 奶娃：B站无BGM原声纯享「奶娃大笑」（BV1HvCCznEpv）
        this.playMemeClip('naiwa_bv', { volume: 0.96, replaceVoice: true });
      } else if (heroId === 'doro') {
        // Doro：BV1zFy6z6EWg 去BGM纯净人声「Doro~! Doro!!」
        this.playMemeClip('doro_bv', { volume: 0.98, replaceVoice: true });
        const t = setTimeout(() => {
          this.playMemeClip('doro_bv', { volume: 0.96, playbackRate: 1.07, replaceVoice: false });
        }, 500);
        this._activeTimers.push(t);
      } else if (heroId === 'guga') {
        // 咕嘎：BV1zFy6z6EWg 去BGM纯净人声「咕嘎~! 咕嘎!!」
        this.playMemeClip('guga_bv', { volume: 0.98, replaceVoice: true });
        const t = setTimeout(() => {
          this.playMemeClip('guga_bv', { volume: 0.96, playbackRate: 1.07, replaceVoice: false });
        }, 500);
        this._activeTimers.push(t);
      } else if (heroId === 'fatfish') {
        // 大肥鱼：B站去BGM纯净原声「我才没有吃白饭！」(BV1P9nR6EEpx)
        this.playMemeClip('fatfish_bv', { volume: 0.98, replaceVoice: true });
      } else if (heroId === 'doroguga') {
        // 咕嘎×Doro 合体：BV1zFy6z6EWg 正版去BGM原声双人连呼「Doro~! 咕嘎!!」
        this.playMemeClip('doro_bv', { volume: 0.98, replaceVoice: true });
        const t = setTimeout(() => {
          this.playMemeClip('guga_bv', { volume: 0.98, playbackRate: 1.04, replaceVoice: false });
        }, 480);
        this._activeTimers.push(t);
      }
    },

    // 4/5 消多消连击时的简短热梗音效（带 2.4 秒冷却防刷屏）
    playHeroComboVoice(heroId) {
      if (!this.enabled) return;
      const now = Date.now();
      if (now - this._lastComboVoiceTs < 2400) return;
      this._lastComboVoiceTs = now;
      if (this.hasCustomVoice(heroId)) {
        this._playDataUrl(this._customVoices[heroId], { volume: 0.82, replaceVoice: false });
        return;
      }
      if (heroId === 'naiwa') {
        this.playMemeClip('naiwa_bv', { volume: 0.80, maxDurSec: 1.35, replaceVoice: false });
      } else if (heroId === 'doro') {
        this.playMemeClip('doro_bv', { volume: 0.95, replaceVoice: false });
      } else if (heroId === 'guga') {
        this.playMemeClip('guga_bv', { volume: 0.95, replaceVoice: false });
      } else if (heroId === 'fatfish') {
        this.playMemeClip('fatfish_bv', { volume: 0.88, replaceVoice: false });
      } else if (heroId === 'doroguga') {
        this._duoToggle = !this._duoToggle;
        this.playMemeClip(this._duoToggle ? 'doro_bv' : 'guga_bv', { volume: 0.95, replaceVoice: false });
      }
    },

    // 网梗技能卡释放时的热梗配音！
    playSkillCardVoice(skillId) {
      if (!this.enabled) return;
      if (skillId === 'tunbing') {
        this.playMemeClip('fatfish_munch', { volume: 0.9, replaceVoice: true });
        const t = setTimeout(() => this.playMemeClip('fatfish_error', { volume: 0.75, replaceVoice: false }), 350);
        this._activeTimers.push(t);
      } else if (skillId === 'juzi') {
        if (this.hasCustomVoice('doro')) this._playDataUrl(this._customVoices.doro, { volume: 0.94, replaceVoice: true });
        else this.playMemeClip('doro_bv', { volume: 0.98, replaceVoice: true });
      } else if (skillId === 'jingshen') {
        if (this.hasCustomVoice('guga')) this._playDataUrl(this._customVoices.guga, { volume: 0.94, replaceVoice: true });
        else this.playMemeClip('guga_bv', { volume: 0.98, replaceVoice: true });
      } else if (skillId === 'yidu') {
        this.playMemeClip('fatfish_error', { volume: 0.85, replaceVoice: true });
      } else if (skillId === 'sanlian') {
        this.playMemeClip('naiwa_bv', { volume: 0.84, maxDurSec: 1.35, replaceVoice: true });
      }
    },

    // Boss 释放专属技能 / 狂暴时的标志性热梗音
    playBossSkillVoice(heroKey) {
      if (!this.enabled) return;
      this.bossWarn();
      if (heroKey === 'doro') {
        if (this.hasCustomVoice('doro')) this._playDataUrl(this._customVoices.doro, { volume: 0.88, replaceVoice: false });
        else this.playMemeClip('doro_bv', { volume: 0.94, replaceVoice: false });
      } else if (heroKey === 'guga') {
        if (this.hasCustomVoice('guga')) this._playDataUrl(this._customVoices.guga, { volume: 0.88, replaceVoice: false });
        else this.playMemeClip('guga_bv', { volume: 0.94, replaceVoice: false });
      } else if (heroKey === 'fatfish') {
        this.playMemeClip('fatfish_error', { volume: 0.75, replaceVoice: false });
        const t = setTimeout(() => {
          this.playMemeClip('fatfish_bv', { volume: 0.92, replaceVoice: false });
        }, 280);
        this._activeTimers.push(t);
      } else if (heroKey === 'ddl' || heroKey === 'omega') {
        this.playMemeClip('fatfish_error', { volume: 0.82, replaceVoice: false });
      }
    },

    _ensureRawCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    ensureCtx() {
      if (!this.enabled) return null;
      return this._ensureRawCtx();
    },

    // ============== 动态多轨游戏 BGM 引擎（首页轻快萌系 / 战斗燃萌电子 / Boss高燃变奏） ==============
    _midiToHz(m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    },

    _ensureBgmNodes() {
      const ctx = this._ensureRawCtx();
      if (!ctx) return null;
      if (!this._bgmBus) {
        const bus = ctx.createGain();
        bus.gain.value = 1.0;

        // 温暖低通滤波，消除纯波形数码刺耳感
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 5000;
        lp.Q.value = 0.65;

        // 轻柔回声空间感（Slapback Delay Send）
        const delay = ctx.createDelay(0.5);
        delay.delayTime.value = 0.19;
        const dLp = ctx.createBiquadFilter();
        dLp.type = 'lowpass';
        dLp.frequency.value = 2300;
        const dFb = ctx.createGain();
        dFb.gain.value = 0.22;
        const dWet = ctx.createGain();
        dWet.gain.value = 0.16;

        bus.connect(lp);
        bus.connect(delay);
        delay.connect(dLp);
        dLp.connect(dFb);
        dFb.connect(delay);
        dLp.connect(dWet);

        // 人声自动闪避增益 + 用户 BGM 总音量
        const duck = ctx.createGain();
        duck.gain.value = 1.0;
        const master = ctx.createGain();
        master.gain.value = this.bgmEnabled ? this.bgmVolume : 0.0001;

        lp.connect(duck);
        dWet.connect(duck);
        duck.connect(master);
        master.connect(ctx.destination);

        // 预烘焙打击乐白噪声 Buffer（零 GC 复用）
        const len = Math.floor(ctx.sampleRate * 0.25);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

        this._bgmBus = bus;
        this._bgmDuckGain = duck;
        this._bgmMasterGain = master;
        this._noiseBuf = nb;
      }
      return ctx;
    },

    _getBgmTracks() {
      if (this._bgmTracksCache) return this._bgmTracksCache;
      this._bgmTracksCache = {
        // 🏠 首页营地 BGM（108 BPM · C大调阳光马林巴萌系小调 · 8小节64步）
        home: {
          label: '🏠 阳光萌梗营地',
          bpm: 108,
          leadVoice: 'marimba',
          chords: [
            [60, 64, 67],     // C
            [59, 62, 67],     // G
            [57, 60, 64, 67], // Am7
            [59, 62, 64, 67], // Em7
            [57, 60, 64, 65], // Fmaj7
            [60, 64, 67],     // C
            [57, 60, 62, 65], // Dm7
            [59, 62, 65, 67]  // G7
          ],
          bassRoots: [48, 43, 45, 40, 41, 48, 50, 43],
          bassAlt:   [55, 50, 52, 47, 48, 52, 45, 47],
          lead: [
            76, 0, 79, 76, 72, 0, 74, 76,
            74, 0, 71, 74, 79, 0, 74, 0,
            72, 0, 76, 72, 69, 0, 72, 74,
            76, 0, 74, 71, 76, 0, 0, 0,
            77, 0, 81, 79, 77, 76, 72, 0,
            76, 0, 79, 76, 72, 0, 76, 0,
            74, 0, 77, 76, 74, 72, 69, 72,
            74, 0, 79, 0, 76, 74, 72, 0
          ],
          sparkle: [
            0, 0, 0, 0, 84, 0, 0, 0,
            0, 0, 0, 0, 83, 0, 79, 0,
            0, 0, 0, 0, 81, 0, 0, 0,
            0, 0, 0, 0, 79, 0, 83, 0,
            0, 0, 0, 0, 84, 0, 81, 0,
            0, 0, 0, 0, 84, 0, 79, 0,
            0, 0, 0, 0, 81, 0, 77, 0,
            0, 0, 83, 0, 86, 0, 84, 0
          ],
          drumStyle: 'chill'
        },

        // ⚔️ 战斗/闯关/联机 BGM（134 BPM · F大调王道二次元燃萌电子 · 8小节64步）
        battle: {
          label: '⚔️ 萌梗大作战',
          bpm: 134,
          leadVoice: 'synthLead',
          chords: [
            [58, 62, 65],     // Bb
            [60, 64, 67],     // C
            [57, 60, 64],     // Am
            [57, 62, 65],     // Dm
            [58, 62, 65, 67], // Gm7
            [60, 64, 67],     // C
            [57, 60, 65],     // F
            [60, 64, 67, 70]  // C7
          ],
          bassRoots: [46, 48, 45, 50, 43, 48, 41, 48],
          bassAlt:   [58, 60, 57, 62, 55, 60, 53, 55],
          lead: [
            74, 77, 81, 0, 79, 77, 74, 77,
            79, 0, 81, 79, 76, 0, 72, 76,
            76, 79, 81, 0, 84, 81, 79, 76,
            77, 0, 74, 77, 81, 0, 79, 0,
            79, 82, 81, 79, 77, 0, 74, 77,
            79, 0, 84, 82, 81, 79, 76, 0,
            77, 81, 84, 0, 81, 77, 79, 81,
            79, 0, 76, 79, 84, 0, 82, 79
          ],
          sparkle: [
            0, 0, 0, 86, 0, 0, 0, 0,
            0, 0, 0, 84, 0, 0, 0, 0,
            0, 0, 0, 88, 0, 0, 0, 0,
            0, 0, 0, 86, 0, 0, 81, 0,
            0, 0, 0, 86, 0, 0, 0, 0,
            0, 0, 0, 88, 0, 0, 0, 0,
            0, 0, 0, 89, 0, 0, 0, 0,
            0, 0, 88, 0, 84, 0, 86, 0
          ],
          drumStyle: 'arcade'
        },

        // 🔥 Boss 来袭高燃变奏 BGM（148 BPM · A小调疾走热血电音 · 8小节64步）
        boss: {
          label: '🔥 Boss狂暴乱斗',
          bpm: 148,
          leadVoice: 'brassLead',
          chords: [
            [57, 60, 64],     // Am
            [57, 60, 65],     // F
            [59, 62, 67],     // G
            [59, 64, 67],     // Em
            [57, 60, 65],     // F
            [59, 62, 67],     // G
            [57, 60, 64],     // Am
            [56, 59, 62, 64]  // E7
          ],
          bassRoots: [45, 41, 43, 40, 41, 43, 45, 40],
          bassAlt:   [57, 53, 55, 52, 53, 55, 57, 52],
          lead: [
            81, 81, 84, 81, 79, 76, 81, 0,
            77, 77, 81, 77, 76, 72, 77, 0,
            79, 79, 83, 79, 77, 74, 79, 81,
            83, 0, 79, 76, 83, 0, 79, 0,
            81, 84, 86, 84, 81, 77, 81, 84,
            83, 86, 88, 86, 83, 79, 83, 0,
            88, 0, 84, 81, 84, 81, 79, 76,
            80, 83, 88, 0, 83, 80, 76, 0
          ],
          sparkle: [
            0, 0, 0, 0, 88, 0, 0, 0,
            0, 0, 0, 0, 84, 0, 0, 0,
            0, 0, 0, 0, 86, 0, 0, 0,
            0, 0, 0, 0, 88, 0, 83, 0,
            0, 0, 0, 0, 89, 0, 0, 0,
            0, 0, 0, 0, 91, 0, 0, 0,
            0, 0, 0, 0, 93, 0, 88, 0,
            0, 0, 92, 0, 88, 0, 83, 0
          ],
          drumStyle: 'boss'
        }
      };
      return this._bgmTracksCache;
    },

    _bgmNoteMarimba(ctx, freq, t, dur, vol) {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      o1.type = 'sine';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 4, t);

      g1.gain.setValueAtTime(0.0001, t);
      g1.gain.linearRampToValueAtTime(vol, t + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(vol * 0.22, t + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

      o1.connect(g1); g1.connect(this._bgmBus);
      o2.connect(g2); g2.connect(this._bgmBus);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.02); o2.stop(t + 0.06);
    },

    _bgmNoteSynthLead(ctx, freq, t, dur, vol, brass) {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      o1.type = brass ? 'sawtooth' : 'square';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * (brass ? 0.5 : 1.003), t);

      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(brass ? 3200 : 2900, t);
      filt.frequency.exponentialRampToValueAtTime(brass ? 1050 : 1200, t + dur);
      filt.Q.value = brass ? 2.2 : 1.2;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.35), t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      o1.connect(filt); o2.connect(filt);
      filt.connect(g); g.connect(this._bgmBus);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    },

    _bgmNoteBell(ctx, freq, t, dur, vol) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this._bgmBus);
      o.start(t); o.stop(t + dur + 0.02);
    },

    _bgmNoteBass(ctx, freq, t, dur, vol) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this._bgmBus);
      o.start(t); o.stop(t + dur + 0.02);
    },

    _bgmChordPluck(ctx, midiNotes, t, dur, vol) {
      midiNotes.forEach(m => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(this._midiToHz(m), t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this._bgmBus);
        o.start(t); o.stop(t + dur + 0.02);
      });
    },

    _bgmKick(ctx, t, vol) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(145, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.085);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g); g.connect(this._bgmBus);
      o.start(t); o.stop(t + 0.14);
    },

    _bgmNoisePerc(ctx, t, freq, q, dur, vol, filterType) {
      if (!this._noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = filterType || 'highpass';
      f.frequency.value = freq;
      f.Q.value = q || 1.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this._bgmBus);
      src.start(t); src.stop(t + dur + 0.01);
    },

    _scheduleBgmStep(track, stepIdx, t, stepDur) {
      const ctx = this.ctx;
      if (!ctx || !this._bgmBus) return;
      const bar = Math.floor(stepIdx / 8) % 8;
      const beat = stepIdx % 8; // 8th-note index inside bar (0..7)
      const chord = track.chords[bar];

      // 1. 主旋律（Lead）
      const leadMidi = track.lead[stepIdx];
      if (leadMidi > 0) {
        const hz = this._midiToHz(leadMidi);
        if (track.leadVoice === 'marimba') {
          this._bgmNoteMarimba(ctx, hz, t, stepDur * 1.45, 0.17);
        } else if (track.leadVoice === 'brassLead') {
          this._bgmNoteSynthLead(ctx, hz, t, stepDur * 1.15, 0.105, true);
        } else {
          this._bgmNoteSynthLead(ctx, hz, t, stepDur * 1.18, 0.11, false);
        }
      }

      // 2. 闪耀钟琴点缀（Sparkle）
      const spMidi = track.sparkle[stepIdx];
      if (spMidi > 0) {
        this._bgmNoteBell(ctx, this._midiToHz(spMidi), t, stepDur * 1.7, 0.065);
      }

      // 3. 和弦伴奏 / 萌系琶音（Chords & Arpeggio）
      if (track.drumStyle === 'chill') {
        if (beat === 0 || beat === 3 || beat === 6) {
          this._bgmChordPluck(ctx, chord, t, stepDur * 1.35, 0.036);
        }
      } else {
        // 战斗与Boss：活力分解琶音 + 重拍和弦推力
        const arpNote = chord[beat % chord.length] + (beat >= 4 ? 12 : 0);
        this._bgmNoteBell(ctx, this._midiToHz(arpNote), t, stepDur * 0.92, 0.042);
        if (beat === 0 || beat === 4) {
          this._bgmChordPluck(ctx, chord, t, stepDur * 1.1, 0.026);
        }
      }

      // 4. 弹跳低音（Bassline）
      const bRoot = track.bassRoots[bar];
      const bAlt = track.bassAlt[bar];
      if (track.drumStyle === 'chill') {
        if (beat === 0) this._bgmNoteBass(ctx, this._midiToHz(bRoot), t, stepDur * 1.8, 0.16);
        else if (beat === 4) this._bgmNoteBass(ctx, this._midiToHz(bAlt), t, stepDur * 1.6, 0.13);
        else if (beat === 6) this._bgmNoteBass(ctx, this._midiToHz(bRoot), t, stepDur * 0.9, 0.10);
      } else {
        // 战斗/Boss 八分音符弹跳八度贝斯
        const bMidi = (beat % 2 === 0) ? bRoot : bAlt;
        this._bgmNoteBass(ctx, this._midiToHz(bMidi), t, stepDur * 0.85, track.drumStyle === 'boss' ? 0.165 : 0.145);
      }

      // 5. 节奏鼓组（Drums）
      if (track.drumStyle === 'chill') {
        if (beat === 0 || beat === 4) this._bgmKick(ctx, t, 0.13);
        if (beat === 2 || beat === 6) this._bgmNoisePerc(ctx, t, 2200, 2.2, 0.045, 0.038, 'bandpass');
        if (beat % 2 === 1) this._bgmNoisePerc(ctx, t, 6400, 1.0, 0.03, 0.022, 'highpass');
      } else if (track.drumStyle === 'arcade') {
        if (beat === 0 || beat === 4 || (bar % 2 === 1 && beat === 7)) this._bgmKick(ctx, t, 0.20);
        if (beat === 2 || beat === 6) {
          this._bgmNoisePerc(ctx, t, 1800, 1.1, 0.09, 0.075, 'bandpass');
          this._bgmNoteBass(ctx, 185, t, 0.045, 0.07);
        }
        this._bgmNoisePerc(ctx, t, 7600, 0.9, beat % 2 === 1 ? 0.045 : 0.025, beat % 2 === 1 ? 0.038 : 0.022, 'highpass');
      } else {
        // Boss 高燃双踩鼓点
        if (beat === 0 || beat === 3 || beat === 4 || (bar === 7 && beat >= 5)) this._bgmKick(ctx, t, 0.23);
        if (beat === 2 || beat === 6 || (bar === 7 && beat === 7)) {
          this._bgmNoisePerc(ctx, t, 1750, 1.0, 0.10, 0.095, 'bandpass');
          this._bgmNoteBass(ctx, 195, t, 0.05, 0.085);
        }
        this._bgmNoisePerc(ctx, t, 7800, 0.9, 0.032, 0.036, 'highpass');
      }
    },

    _startBgmScheduler() {
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
      if (!this.bgmEnabled || this._bgmPaused || !this.bgmTrack) return;
      const ctx = this._ensureBgmNodes();
      if (!ctx || ctx.state !== 'running') return;

      const tracks = this._getBgmTracks();
      const track = tracks[this.bgmTrack] || tracks.home;
      const stepDur = (60 / track.bpm) / 2; // 八分音符步长
      this._bgmNextTime = ctx.currentTime + 0.06;

      if (this._bgmMasterGain) {
        const now = ctx.currentTime;
        this._bgmMasterGain.gain.cancelScheduledValues(now);
        this._bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, this._bgmMasterGain.gain.value), now);
        this._bgmMasterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.bgmVolume), now + 0.28);
      }

      this._bgmTimer = setInterval(() => {
        if (!this.bgmEnabled || this._bgmPaused || !this.ctx || this.ctx.state !== 'running') return;
        const curTrack = this._getBgmTracks()[this.bgmTrack];
        if (!curTrack) return;
        const sd = (60 / curTrack.bpm) / 2;
        if (this._bgmNextTime < this.ctx.currentTime - 0.35) {
          this._bgmNextTime = this.ctx.currentTime + 0.04;
        }
        while (this._bgmNextTime < this.ctx.currentTime + 0.14) {
          this._scheduleBgmStep(curTrack, this._bgmStep, this._bgmNextTime, sd);
          this._bgmStep = (this._bgmStep + 1) % 64;
          this._bgmNextTime += sd;
        }
      }, 30);
    },

    _stopBgmScheduler(fadeSec = 0.14) {
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
      if (this.ctx && this._bgmMasterGain) {
        const now = this.ctx.currentTime;
        this._bgmMasterGain.gain.cancelScheduledValues(now);
        this._bgmMasterGain.gain.setTargetAtTime(0.0001, now, Math.max(0.02, fadeSec / 3));
      }
    },

    initBgmUnlock() {
      if (this._bgmUnlockBound) return;
      this._bgmUnlockBound = true;
      const tryUnlock = () => {
        if (!this.bgmEnabled) return;
        const ctx = this._ensureBgmNodes();
        if (!ctx) return;
        const resumeDone = () => {
          if (this.bgmEnabled && !this._bgmPaused && this.bgmTrack && !this._bgmTimer) {
            this._startBgmScheduler();
          }
        };
        if (ctx.state === 'suspended') {
          ctx.resume().then(resumeDone).catch(() => {});
        } else {
          resumeDone();
        }
      };
      ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => {
        global.addEventListener(ev, tryUnlock, { passive: true });
      });
      if (global.document) {
        global.document.addEventListener('visibilitychange', () => {
          if (global.document.hidden) {
            if (this._bgmTimer) {
              this._bgmAutoHidden = true;
              this._stopBgmScheduler(0.08);
            }
          } else if (this._bgmAutoHidden) {
            this._bgmAutoHidden = false;
            if (this.bgmEnabled && !this._bgmPaused && this.bgmTrack) {
              this._startBgmScheduler();
            }
          }
        });
      }
    },

    playBgm(trackName) {
      const tracks = this._getBgmTracks();
      const target = tracks[trackName] ? trackName : 'home';
      const sameTrack = this.bgmTrack === target;
      this.bgmTrack = target;
      this._bgmPaused = false;
      if (!this.bgmEnabled) return;
      if (sameTrack && this._bgmTimer) return;

      this._bgmStep = 0;
      const ctx = this._ensureBgmNodes();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (this.bgmEnabled && !this._bgmPaused && this.bgmTrack === target) {
            this._startBgmScheduler();
          }
        }).catch(() => {});
      } else {
        this._startBgmScheduler();
      }
    },

    setBgmEnabled(on) {
      this.bgmEnabled = Boolean(on);
      if (!this.bgmEnabled) {
        this._stopBgmScheduler(0.12);
      } else {
        this._bgmPaused = false;
        this.playBgm(this.bgmTrack || 'home');
      }
    },

    setBgmVolume(vol) {
      const v = Math.max(0, Math.min(1, Number(vol)));
      this.bgmVolume = isNaN(v) ? 0.45 : v;
      if (this.ctx && this._bgmMasterGain && this.bgmEnabled && !this._bgmPaused) {
        const now = this.ctx.currentTime;
        this._bgmMasterGain.gain.cancelScheduledValues(now);
        this._bgmMasterGain.gain.setTargetAtTime(Math.max(0.0001, this.bgmVolume), now, 0.04);
      }
    },

    setBgmPaused(paused) {
      this._bgmPaused = Boolean(paused);
      if (this._bgmPaused) {
        this._stopBgmScheduler(0.12);
      } else if (this.bgmEnabled && this.bgmTrack) {
        this._startBgmScheduler();
      }
    },

    // 播放角色热梗原声或胜负号角时自动压低 BGM，确保原声清晰不糊！
    duckBgm(factor = 0.28, holdSec = 1.6) {
      if (!this.ctx || !this._bgmDuckGain || !this.bgmEnabled) return;
      const now = this.ctx.currentTime;
      this._bgmDuckGain.gain.cancelScheduledValues(now);
      this._bgmDuckGain.gain.setTargetAtTime(Math.max(0.08, Math.min(1, factor)), now, 0.04);
      clearTimeout(this._bgmDuckTimer);
      this._bgmDuckTimer = setTimeout(() => {
        if (!this.ctx || !this._bgmDuckGain) return;
        const t = this.ctx.currentTime;
        this._bgmDuckGain.gain.cancelScheduledValues(t);
        this._bgmDuckGain.gain.setTargetAtTime(1.0, t, 0.22);
      }, Math.max(250, holdSec * 1000));
    },

    getBgmTrackLabel() {
      const t = this._getBgmTracks()[this.bgmTrack];
      return t ? t.label : '未播放';
    },

    tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    click() {
      this.tone(520, 0.07, 'triangle', 0.12, 680);
    },

    swap() {
      this.tone(360, 0.08, 'sine', 0.10, 480);
    },

    invalid() {
      this.tone(220, 0.12, 'sawtooth', 0.08, 140);
    },

    // 连消升调音阶（Combo越高越清脆爽快）
    match(combo = 1, tier = 1) {
      const scale = [523, 587, 659, 784, 880, 1046, 1175, 1318];
      const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
      this.tone(base, 0.14, 'triangle', 0.15, base * 1.15);
      if (tier >= 2) {
        this.tone(base * 1.25, 0.18, 'sine', 0.16, base * 1.5, 0.05);
      }
      if (tier >= 3) {
        this.tone(base * 1.5, 0.28, 'triangle', 0.18, base * 2.0, 0.10);
        this.tone(base * 2.0, 0.25, 'sine', 0.14, base * 2.2, 0.16);
      }
    },

    specialBurst() {
      this.tone(780, 0.22, 'sawtooth', 0.12, 240);
      this.tone(1100, 0.16, 'triangle', 0.14, 1560, 0.04);
    },

    spawn() {
      this.tone(420, 0.09, 'sine', 0.08, 690);
    },

    hit() {
      this.tone(180, 0.06, 'square', 0.05, 90);
    },

    obstacleBreak() {
      this.tone(660, 0.09, 'triangle', 0.12, 990);
    },

    // B站弹幕飞入专属 Q 弹气泡 + 轻快划过音效（三消/四消/五消/连击分档，防刷屏 220ms 节流！）
    danmakuPop(kind = 'match3', combo = 1) {
      if (!this.enabled) return;
      const nowMs = Date.now();
      if (this._lastDanmakuSfxTs && nowMs - this._lastDanmakuSfxTs < 220) return;
      this._lastDanmakuSfxTs = nowMs;

      const ctx = this.ensureCtx();
      if (!ctx) return;
      const lift = Math.min(6, Math.max(0, (combo || 1) - 1));
      const pitchMult = Math.pow(1.06, lift);

      // 轻快空气“咻”划过感（短促高通滤波噪声）
      try {
        if (!this._noiseBuf) {
          const len = Math.floor(ctx.sampleRate * 0.25);
          const nb = ctx.createBuffer(1, len, ctx.sampleRate);
          const ch = nb.getChannelData(0);
          for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
          this._noiseBuf = nb;
        }
        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this._noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(kind === 'match4' || kind === 'match5' ? 2400 : 1900, now);
        bp.frequency.exponentialRampToValueAtTime(4200, now + 0.07);
        bp.Q.value = 1.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(kind === 'match3' ? 0.035 : 0.048, now + 0.014);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.085);
      } catch (e) {}

      if (kind === 'match3') {
        // 三消弹幕：清脆 Q 弹气泡“啵~叮！”
        this.tone(560 * pitchMult, 0.065, 'sine', 0.11, 880 * pitchMult, 0);
        this.tone(1046 * pitchMult, 0.085, 'triangle', 0.085, 1318 * pitchMult, 0.04);
      } else if (kind === 'match4') {
        // 四消弹幕：高亮双连弹幕“咻啵-叮铃!”
        this.tone(660 * pitchMult, 0.07, 'sine', 0.12, 1046 * pitchMult, 0);
        this.tone(988 * pitchMult, 0.09, 'triangle', 0.115, 1480 * pitchMult, 0.045);
        this.tone(1568 * pitchMult, 0.11, 'sine', 0.095, 1760 * pitchMult, 0.09);
      } else if (kind === 'match5' || kind === 'combo') {
        // 五消 / 高连击弹幕：璀璨三连星光弹幕音
        this.tone(784 * pitchMult, 0.07, 'triangle', 0.12, 1175 * pitchMult, 0);
        this.tone(1175 * pitchMult, 0.08, 'sine', 0.12, 1568 * pitchMult, 0.045);
        this.tone(1568 * pitchMult, 0.13, 'triangle', 0.11, 2093 * pitchMult, 0.095);
      } else {
        // 其他弹幕（Boss / PvP / 大招提示）：轻量点缀气泡音，不抢人声
        this.tone(640, 0.06, 'sine', 0.07, 940, 0);
      }
    },

    // 棋盘消除漂浮特效弹幕专属音效（超级十字爆破 / 彩虹清盘 / 4消 / L-T爆破 / 5消 / Combo / 3消 / 洗牌 / 提示）
    boardCallout(kind = 'three', combo = 1) {
      if (!this.enabled) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;

      const burstNoise = (dur, freqFrom, freqTo, vol, delay = 0) => {
        try {
          if (!this._noiseBuf) {
            const len = Math.floor(ctx.sampleRate * 0.25);
            const nb = ctx.createBuffer(1, len, ctx.sampleRate);
            const ch = nb.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
            this._noiseBuf = nb;
          }
          const now = ctx.currentTime + delay;
          const src = ctx.createBufferSource();
          src.buffer = this._noiseBuf;
          const f = ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.setValueAtTime(freqFrom, now);
          f.frequency.exponentialRampToValueAtTime(Math.max(120, freqTo), now + dur);
          f.Q.value = 1.1;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(vol, now + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          src.connect(f); f.connect(g); g.connect(ctx.destination);
          src.start(now); src.stop(now + dur + 0.02);
        } catch (e) {}
      };

      const lift = Math.min(7, Math.max(0, (combo || 1) - 1));
      const scale = [523, 587, 659, 784, 880, 1046, 1175, 1318];
      const base = scale[lift];

      if (kind === 'super_combo') {
        // 💥 超级十字爆破!!：双十字激光急扫 + 低频爆破冲击 + 爽快金色和弦
        burstNoise(0.20, 1800, 320, 0.13, 0);
        this.tone(165, 0.24, 'sawtooth', 0.17, 42, 0);
        this.tone(940, 0.16, 'triangle', 0.14, 280, 0.02);
        this.tone(440, 0.18, 'triangle', 0.14, 1568, 0.04);
        [784, 1046, 1318, 1568].forEach((f, i) => {
          this.tone(f, 0.20, 'sine', 0.11, f * 1.05, 0.07 + i * 0.035);
        });
      } else if (kind === 'double_rainbow') {
        // 🌈 双彩虹全屏清盘!!：超长彩虹竖琴滑音 + 震撼清盘重击
        burstNoise(0.22, 3200, 800, 0.12, 0);
        this.tone(150, 0.28, 'triangle', 0.16, 48, 0);
        [523, 659, 784, 988, 1175, 1568, 2093].forEach((f, i) => {
          this.tone(f, 0.24, 'triangle', 0.13, f * 1.06, i * 0.04);
        });
      } else if (kind === 'rainbow') {
        // 🌈 彩虹大军压境!!：璀璨星光滑音
        burstNoise(0.14, 2800, 1100, 0.09, 0);
        [587, 784, 988, 1318, 1760].forEach((f, i) => {
          this.tone(f, 0.20, 'sine', 0.13, f * 1.05, i * 0.042);
        });
      } else if (kind === 'five') {
        // 5消 终极觉醒!!：高燃五连晶莹和弦
        [523, 659, 784, 1046, 1568].forEach((f, i) => {
          this.tone(f, 0.22, 'triangle', 0.14, f * 1.06, i * 0.04);
        });
      } else if (kind === 'lt') {
        // L/T消 爆破重装!：Q弹重炮嘭击 + 金色火花
        burstNoise(0.14, 1400, 260, 0.11, 0);
        this.tone(155, 0.18, 'triangle', 0.16, 48, 0);
        this.tone(784, 0.14, 'triangle', 0.12, 1175, 0.04);
        this.tone(1175, 0.16, 'sine', 0.10, 1568, 0.08);
      } else if (kind === 'four') {
        // 4消 强化出击!：清脆光束“咻叮！”连音
        burstNoise(0.09, 2600, 4600, 0.07, 0);
        this.tone(420, 0.12, 'triangle', 0.13, 1280, 0);
        this.tone(1046, 0.14, 'sine', 0.12, 1568, 0.05);
      } else if (kind === 'combo') {
        // COMBO ×N!：按连击数步步飙升的果冻弹跳音
        this.tone(base, 0.10, 'sine', 0.12, base * 1.28, 0);
        this.tone(base * 1.5, 0.13, 'triangle', 0.11, base * 1.75, 0.045);
      } else if (kind === 'three') {
        // 3消：轻盈 Q 弹果冻波啵音
        this.tone(base * 0.92, 0.07, 'sine', 0.09, base * 1.22, 0);
      } else if (kind === 'shuffle') {
        [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.08, 'triangle', 0.10, f * 1.1, i * 0.045));
      } else if (kind === 'skill') {
        [659, 988, 1318].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.12, f * 1.08, i * 0.04));
      } else if (kind === 'hint') {
        this.tone(880, 0.10, 'sine', 0.09, 1318, 0);
      } else if (kind === 'warn') {
        this.tone(310, 0.12, 'sawtooth', 0.09, 190, 0);
      }

      // 同步播报棋盘文字旁白语音（二连击 / 四消强化出击 / 爆破重装 / 超级十字爆破 / 彩虹清盘等，非角色音效！）
      return this.playAnnouncer(kind, combo);
    },

    garbageIncoming() {
      this.tone(280, 0.16, 'sawtooth', 0.11, 160);
      this.tone(220, 0.18, 'sawtooth', 0.11, 120, 0.10);
    },

    ult() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((f, idx) => {
        this.tone(f, 0.22, 'triangle', 0.16, f * 1.05, idx * 0.06);
      });
    },

    // 四大主角专属梗大招音效（各具魔性辨识度！）
    ultByHero(heroId) {
      if (heroId === 'naiwa') {
        // 魔性“哈-哈-哈-哈哈!”弹跳笑声波
        [440, 587, 466, 659, 523, 784, 1046].forEach((f, i) => {
          this.tone(f, 0.13, 'triangle', 0.16, f * 1.22, i * 0.065);
        });
      } else if (heroId === 'doro') {
        // 逆进化天使圣光竖琴 + 欧润吉嘭嘭坠落
        [659, 880, 1046, 1318, 1568].forEach((f, i) => {
          this.tone(f, 0.24, 'sine', 0.14, f * 1.04, i * 0.055);
        });
        [0.24, 0.36, 0.48].forEach(d => this.tone(240, 0.14, 'triangle', 0.15, 95, d));
      } else if (heroId === 'guga') {
        // 咕咕嘎嘎高音 + 大红拳套欧拉重拳连击
        [988, 1175, 880, 1318].forEach((f, i) => {
          this.tone(f, 0.09, 'square', 0.10, f * 1.15, i * 0.055);
        });
        [0.18, 0.26, 0.34, 0.42, 0.50].forEach(d => this.tone(160, 0.11, 'sawtooth', 0.14, 65, d));
      } else if (heroId === 'fatfish') {
        // 服务器繁忙卡顿电音 + 深海冰霜脉冲
        this.tone(880, 0.28, 'sawtooth', 0.11, 220, 0);
        this.tone(660, 0.26, 'sine', 0.15, 180, 0.14);
        [523, 784, 1046].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.14, f * 0.96, 0.24 + i * 0.08));
      } else if (heroId === 'doroguga') {
        // 咕嘎×Doro 合体：天使圣光竖琴 + 烈焰拳套欧拉重拳二重奏！
        [659, 880, 1046, 1318, 1568].forEach((f, i) => {
          this.tone(f, 0.20, 'sine', 0.13, f * 1.06, i * 0.05);
        });
        [0.16, 0.25, 0.34, 0.43].forEach(d => this.tone(175, 0.11, 'sawtooth', 0.13, 72, d));
      } else {
        this.ult();
      }
    },

    bossWarn() {
      this.tone(190, 0.24, 'sawtooth', 0.14, 150, 0);
      this.tone(190, 0.24, 'sawtooth', 0.14, 150, 0.28);
    },

    ssrReady() {
      // SSR 卡蓄满 100% 专属清脆流光提示音
      [659, 880, 1046, 1318, 1760].forEach((f, i) => {
        this.tone(f, 0.24, 'sine', 0.14, f * 1.04, i * 0.055);
      });
      this.tone(1318, 0.34, 'triangle', 0.11, 1568, 0.24);
    },

    ssrUnleash(heroId) {
      // SSR 全屏终极觉醒大招低音爆发冲击 + 闪耀和弦
      this.duckBgm(0.18, 2.8);
      this.tone(130, 0.38, 'sawtooth', 0.16, 42, 0);
      this.tone(260, 0.28, 'triangle', 0.14, 110, 0.04);
      [523, 784, 1046, 1568].forEach((f, i) => {
        this.tone(f, 0.32, 'triangle', 0.15, f * 1.08, 0.08 + i * 0.05);
      });
    },

    victory() {
      this.duckBgm(0.18, 2.2);
      [523, 659, 784, 1046].forEach((f, i) => {
        this.tone(f, 0.26, 'triangle', 0.16, f, i * 0.11);
      });
    },

    defeat() {
      this.duckBgm(0.18, 2.2);
      [392, 349, 311, 261].forEach((f, i) => {
        this.tone(f, 0.28, 'sawtooth', 0.10, f * 0.92, i * 0.14);
      });
    }
  };

  G.Audio = AudioSFX;
})(window);
