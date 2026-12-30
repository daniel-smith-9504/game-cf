/**
 * 洗脑中文语音调度（18 条预合成 MP3，支持 正常 / 鬼畜连播 / 静音 三档）
 * + Web Audio 零依赖实时打击音效（折扇破风、红章锤击、纸张撕裂、奶茶咕噜、连击五声音阶）
 */

const VOICE_IDS = [
  'v_help_1', 'v_help_2', 'v_help_3', 'v_help_4', 'v_help_5',
  'v_ok_1', 'v_ok_2', 'v_ok_3', 'v_ok_4', 'v_ok_5',
  'v_tea_1', 'v_tea_2', 'v_burst_1', 'v_burst_2',
  'v_vein_1', 'v_vein_2', 'v_boss_win', 'v_ending',
];

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundEngine {
  constructor() {
    this.ac = null;
    this.noiseBuf = null;
    this.voiceMode = 'normal'; // 'normal' | 'kichiku' | 'mute'
    this.sfxOn = true;
    this.lastVoiceAt = 0;
    this.perLineAt = Object.create(null);
    this.voiceCache = Object.create(null);
    this.activeVoices = [];
    this.unlocked = false;
  }

  unlock() {
    if (!this.ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          this.ac = new Ctx();
          const len = this.ac.sampleRate * 0.4;
          this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
          const data = this.noiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        } catch {
          this.ac = null;
        }
      }
    }
    if (this.ac && this.ac.state === 'suspended') {
      this.ac.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      // 懒加载高频核心洗脑语音
      for (const id of ['v_help_1', 'v_ok_1', 'v_tea_1', 'v_burst_1']) {
        this._getAudio(id);
      }
    }
  }

  _getAudio(id) {
    if (!VOICE_IDS.includes(id)) return null;
    if (!this.voiceCache[id]) {
      const a = new Audio(`./assets/voice/${id}.mp3`);
      a.preload = 'auto';
      this.voiceCache[id] = a;
    }
    return this.voiceCache[id];
  }

  setMode(voiceMode, sfxOn) {
    this.voiceMode = voiceMode;
    this.sfxOn = sfxOn;
    if (voiceMode === 'mute') {
      this.stopVoices();
    }
  }

  stopVoices() {
    for (const a of this.activeVoices) {
      try {
        a.pause();
        a.currentTime = 0;
      } catch {}
    }
    this.activeVoices = [];
  }

  /**
   * 播放指定洗脑语音
   * priority: 'high' (大招/Boss/终局/奶茶，可打断低优) | 'normal'
   */
  playVoice(id, { priority = 'normal', cooldownMs = 2800 } = {}) {
    if (this.voiceMode === 'mute' || !this.unlocked) return;
    const now = performance.now();
    const isKichiku = this.voiceMode === 'kichiku';
    const globalGap = isKichiku ? 420 : (priority === 'high' ? 200 : 1850);
    const lineGap = isKichiku ? 750 : cooldownMs;

    if (priority !== 'high' && now - this.lastVoiceAt < globalGap) return;
    if (priority !== 'high' && now - (this.perLineAt[id] || 0) < lineGap) return;

    const base = this._getAudio(id);
    if (!base) return;

    if (!isKichiku) {
      this.stopVoices();
    } else if (this.activeVoices.length >= 3) {
      const oldest = this.activeVoices.shift();
      try { oldest.pause(); } catch {}
    }

    try {
      const clip = isKichiku ? base.cloneNode() : base;
      clip.currentTime = 0;
      clip.volume = priority === 'high' ? 0.92 : 0.78;
      clip.playbackRate = isKichiku ? (1.06 + Math.random() * 0.12) : 1.0;
      const p = clip.play();
      if (p && p.catch) p.catch(() => {});
      this.activeVoices.push(clip);
      clip.onended = () => {
        const idx = this.activeVoices.indexOf(clip);
        if (idx >= 0) this.activeVoices.splice(idx, 1);
      };
      this.lastVoiceAt = now;
      this.perLineAt[id] = now;
    } catch {}
  }

  /** 折扇划屏破风 + 盖章 + 五声连击清脆音 */
  playSlice(combo = 1, isCrit = false) {
    if (!this.sfxOn || !this.ac || this.ac.state !== 'running') return;
    const t = this.ac.currentTime;

    // 1. 折扇破风短噪声
    if (this.noiseBuf) {
      const src = this.ac.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ac.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(isCrit ? 2600 : 1900, t);
      flt.frequency.exponentialRampToValueAtTime(620, t + 0.11);
      flt.Q.value = 1.6;
      const g = this.ac.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(isCrit ? 0.16 : 0.10, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(flt).connect(g).connect(this.ac.destination);
      src.start(t);
      src.stop(t + 0.13);
    }

    // 2. 连击五声音阶清脆盖章音
    const freq = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.floor(combo / 3))];
    const osc = this.ac.createOscillator();
    osc.type = isCrit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * (isCrit ? 1.5 : 1.04), t + 0.11);
    const vg = this.ac.createGain();
    vg.gain.setValueAtTime(0.001, t);
    vg.gain.linearRampToValueAtTime(isCrit ? 0.13 : 0.075, t + 0.008);
    vg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(vg).connect(this.ac.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** 购买升级 / 奶茶暴走国风琵琶和弦 */
  playChime(big = false) {
    if (!this.sfxOn || !this.ac || this.ac.state !== 'running') return;
    const t = this.ac.currentTime;
    const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880.0];
    notes.forEach((f, idx) => {
      const osc = this.ac.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      const g = this.ac.createGain();
      g.gain.setValueAtTime(0.001, t + idx * 0.055);
      g.gain.linearRampToValueAtTime(big ? 0.12 : 0.08, t + idx * 0.055 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + (big ? 0.34 : 0.18));
      osc.connect(g).connect(this.ac.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.38);
    });
  }

  /** Boss 登场警报低鼓 */
  playBossHorn() {
    if (!this.sfxOn || !this.ac || this.ac.state !== 'running') return;
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(82, t + 0.36);
    const flt = this.ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 520;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(flt).connect(g).connect(this.ac.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }
}
