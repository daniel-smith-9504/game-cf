// 无外部音频文件：Web Audio 合成像素音乐和战斗音效。首次操作后浏览器才允许播放。
(function (root) {
  class FishAudio {
    constructor() {
      this.ctx = null; this.enabled = true; this.nextBeat = 0; this.step = 0; this.lastEffect = {};
      this.melody = [76, 0, 79, 0, 83, 79, 76, 0, 74, 0, 79, 0, 81, 79, 74, 0];
      this.bass = [40, 40, 43, 43, 45, 45, 43, 38];
    }
    unlock() {
      if (!this.enabled) return;
      const AudioContext = root.AudioContext || root.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.ctx) this.ctx = new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (!this.nextBeat) this.nextBeat = this.ctx.currentTime + .08;
    }
    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) this.unlock();
      else if (this.ctx) this.ctx.suspend().catch(() => {});
      return this.enabled;
    }
    tone(midi, when, length, volume, type = 'square', slide = 0) {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      const hz = 440 * 2 ** ((midi - 69) / 12);
      oscillator.type = type; oscillator.frequency.setValueAtTime(hz, when);
      if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, hz * slide), when + length);
      gain.gain.setValueAtTime(.0001, when);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), when + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, when + length);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(when); oscillator.stop(when + length + .02);
    }
    update() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      while (this.nextBeat < ctx.currentTime + .18) {
        const n = this.step % 16, at = this.nextBeat;
        if (this.melody[n]) this.tone(this.melody[n], at, .16, .016, 'square');
        if (n % 2 === 0) this.tone(this.bass[Math.floor(n / 2)], at, .22, .023, 'triangle');
        if (n % 4 === 0) this.tone(38, at, .07, .032, 'sine', .3);
        if (n % 4 === 2) this.tone(72, at, .035, .009, 'square', .4);
        this.nextBeat += .215; this.step++;
      }
    }
    play(kind) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - (this.lastEffect[kind] || -10) < (kind === 'laser' ? .11 : kind === 'hit' ? .09 : .035)) return;
      this.lastEffect[kind] = now;
      const notes = {
        swing: [52, .065, .03, 'square', .65], hit: [43, .11, .085, 'triangle', .5],
        hurt: [48, .19, .065, 'sawtooth', .55], heal: [69, .22, .06, 'sine', 1.5],
        dash: [61, .16, .05, 'sawtooth', 1.8], shock: [45, .25, .08, 'sawtooth', 2.5],
        flight: [64, .3, .055, 'triangle', 1.8], laser: [83, .095, .045, 'sawtooth', .55],
        bubble: [67, .2, .04, 'sine', 1.65], cannon: [39, .24, .09, 'triangle', .35],
        ember: [52, .22, .06, 'sawtooth', .55], draft: [72, .16, .04, 'square', 1.25],
        upgrade: [76, .28, .065, 'square', 1.5], bossHit: [38, .3, .1, 'sawtooth', .35],
        bossWin: [60, .34, .085, 'square', 1.8], bossAlert: [43, .34, .065, 'sawtooth', .72],
        bossShot: [58, .15, .04, 'square', .68], explode: [34, .25, .075, 'sawtooth', .28]
      };
      const [midi, length, volume, type, slide] = notes[kind] || notes.hit;
      this.tone(midi, now, length, volume, type, slide);
      if (kind === 'bossWin' || kind === 'upgrade') {
        this.tone(midi + 4, now + .1, .27, .045, 'square', 1.2);
        this.tone(midi + 7, now + .2, .36, .05, 'square', 1.15);
      }
    }
  }
  root.FishAudio = FishAudio;
  if (typeof module !== 'undefined') module.exports = FishAudio;
})(typeof window !== 'undefined' ? window : globalThis);
