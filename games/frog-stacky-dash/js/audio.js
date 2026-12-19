const AUDIO_PREF_KEY = 'stacky_dash_audio_v1';

export const BGM_TRACKS = [
  {
    id: 'original',
    name: '🎵 小跳蛙の小曲（默认）',
    sub: '今天你听小跳蛙了吗',
    src: './assets/audio/bgm_frog_original.m4a?v=1.3.0'
  },
  {
    id: 'sifeng',
    name: '⚡ 司凤版·小霸蛙',
    sub: '好司凤的一只小霸蛙',
    src: './assets/audio/bgm_frog_sifeng.m4a?v=1.3.0'
  }
];

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.comboCount = 0;
    this.lastTileTime = 0;

    // 默认开启原版小跳蛙 BGM 且响度为 50%
    const pref = this.loadPrefs();
    this.bgmEnabled = pref.bgmEnabled;
    this.bgmTrackId = pref.bgmTrackId;
    this.bgmVolume = pref.bgmVolume;
    this.sfxVolume = pref.sfxVolume;

    this.bgmEl = new Audio();
    this.bgmEl.loop = true;
    this.bgmEl.preload = 'auto';
    this.applyTrackSrc(this.bgmTrackId, false);
    this.bgmEl.volume = this.bgmEnabled ? this.bgmVolume : 0;

    // 切后台自动暂停，回到页面自动恢复
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (!this.bgmEl.paused) this.bgmEl.pause();
      } else if (this.bgmEnabled && this.bgmVolume > 0) {
        this.tryPlayBgm();
      }
    });

    // 尝试自动起播；若被浏览器拦截，则绑定首次任意交互立刻起播
    if (this.bgmEnabled && this.bgmVolume > 0) {
      this.tryPlayBgm();
      const autoKick = () => {
        this.unlock();
        window.removeEventListener('pointerdown', autoKick, true);
        window.removeEventListener('touchstart', autoKick, true);
        window.removeEventListener('keydown', autoKick, true);
      };
      window.addEventListener('pointerdown', autoKick, true);
      window.addEventListener('touchstart', autoKick, true);
      window.addEventListener('keydown', autoKick, true);
    }
  }

  loadPrefs() {
    const defaults = {
      bgmEnabled: true,
      bgmTrackId: 'original',
      bgmVolume: 0.5,
      sfxVolume: 0.8
    };
    try {
      const raw = localStorage.getItem(AUDIO_PREF_KEY);
      if (!raw) return defaults;
      const p = JSON.parse(raw);
      return {
        bgmEnabled: typeof p.bgmEnabled === 'boolean' ? p.bgmEnabled : defaults.bgmEnabled,
        bgmTrackId: BGM_TRACKS.some((t) => t.id === p.bgmTrackId) ? p.bgmTrackId : defaults.bgmTrackId,
        bgmVolume: typeof p.bgmVolume === 'number' ? Math.max(0, Math.min(1, p.bgmVolume)) : defaults.bgmVolume,
        sfxVolume: typeof p.sfxVolume === 'number' ? Math.max(0, Math.min(1, p.sfxVolume)) : defaults.sfxVolume
      };
    } catch {
      return defaults;
    }
  }

  savePrefs() {
    try {
      localStorage.setItem(
        AUDIO_PREF_KEY,
        JSON.stringify({
          bgmEnabled: this.bgmEnabled,
          bgmTrackId: this.bgmTrackId,
          bgmVolume: this.bgmVolume,
          sfxVolume: this.sfxVolume
        })
      );
    } catch {}
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
    if (this.bgmEnabled && this.bgmVolume > 0 && this.bgmEl.paused) {
      this.tryPlayBgm();
    }
  }

  applyTrackSrc(trackId, autoPlay = true) {
    const track = BGM_TRACKS.find((t) => t.id === trackId) || BGM_TRACKS[0];
    this.bgmTrackId = track.id;
    const needSwitch = !this.bgmEl.src || !this.bgmEl.src.includes(track.src.split('?')[0].replace('./', ''));
    if (needSwitch) {
      this.bgmEl.src = track.src;
      this.bgmEl.load();
    }
    if (autoPlay && this.bgmEnabled && this.bgmVolume > 0) {
      this.tryPlayBgm();
    }
  }

  tryPlayBgm() {
    if (!this.bgmEnabled || this.bgmVolume <= 0) return;
    this.bgmEl.volume = this.bgmVolume;
    const p = this.bgmEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  selectBgmTrack(trackId) {
    if (trackId === 'off') {
      this.bgmEnabled = false;
      this.bgmEl.pause();
      this.savePrefs();
      return;
    }
    this.bgmEnabled = true;
    if (this.bgmVolume <= 0) this.bgmVolume = 0.5;
    this.applyTrackSrc(trackId, true);
    this.bgmEl.volume = this.bgmVolume;
    this.savePrefs();
  }

  setBgmVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol)));
    this.bgmVolume = v;
    if (v <= 0) {
      this.bgmEl.volume = 0;
      this.bgmEl.pause();
    } else {
      this.bgmEnabled = true;
      this.bgmEl.volume = v;
      if (this.bgmEl.paused) this.tryPlayBgm();
    }
    this.savePrefs();
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol)));
    this.savePrefs();
  }

  isBgmAudible() {
    return this.bgmEnabled && this.bgmVolume > 0;
  }

  isSfxAudible() {
    return this.sfxVolume > 0;
  }

  playTone(freq, dur = 0.08, type = 'sine', baseVol = 0.12, endFreq = null) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    // 整体提高 150%（2.5 倍响度），并做防破音上限钳制
    const vol = Math.min(0.85, Math.max(0.0002, baseVol * 2.5 * this.sfxVolume));
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playClick() {
    this.playTone(620, 0.05, 'triangle', 0.1, 820);
  }

  playCollectTile() {
    if (this.sfxVolume <= 0) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTileTime > 320) {
      this.comboCount = 0;
    } else {
      this.comboCount = Math.min(24, this.comboCount + 1);
    }
    this.lastTileTime = nowMs;
    const baseFreq = 420 * Math.pow(1.045, this.comboCount);
    this.playTone(baseFreq, 0.065, 'sine', 0.12, baseFreq * 1.15);
  }

  playBridgePlace() {
    this.playTone(300, 0.045, 'square', 0.06, 220);
  }

  playBump() {
    this.playTone(150, 0.05, 'triangle', 0.09, 90);
  }

  playKeyPickup() {
    if (this.sfxVolume <= 0) return;
    [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.14, 'triangle', 0.14, f * 1.03), idx * 55);
    });
  }

  playEvolve() {
    if (this.sfxVolume <= 0) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.16, 'sine', 0.13, f * 1.05), idx * 65);
    });
  }

  playShieldSave() {
    if (this.sfxVolume <= 0) return;
    this.playTone(350, 0.25, 'sawtooth', 0.1, 920);
    setTimeout(() => this.playTone(880, 0.22, 'triangle', 0.13, 1320), 120);
  }

  playFallDeath() {
    if (this.sfxVolume <= 0) return;
    this.playTone(680, 0.45, 'sawtooth', 0.13, 110);
    setTimeout(() => this.playTone(190, 0.18, 'square', 0.1, 75), 320);
  }

  playVictory(isChest = false) {
    if (this.sfxVolume <= 0) return;
    const notes = isChest
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.2, 'triangle', 0.14, f * 1.02), idx * 75);
    });
  }
}
