(function () {
  "use strict";

  var STEP_MS = 60000 / 112 / 2;
  var CHORDS = [
    { bass: 48, notes: [60, 64, 67, 69], safe: [0, 4, 7, 9] },
    { bass: 45, notes: [57, 60, 64, 67], safe: [9, 0, 4, 7] },
    { bass: 41, notes: [57, 60, 64, 67], safe: [9, 0, 4] },
    { bass: 43, notes: [55, 57, 62, 67], safe: [7, 9, 2] }
  ];
  var PLUCKS = [2, 0, 1, 2, 3, 2, 1, 0];
  var BED_LEVEL = 0.28;
  // Measured voiced windows in this project's bundled recordings (seconds, MIDI).
  const MEADOW_TIMBRES = {
    "big-bark": { offset: 0.735, length: 0.18, pitch: 71.2, targets: [67, 72, 76] },
    drog: { offset: 0.488, length: 0.15, pitch: 67.8, targets: [64, 67, 72] },
    "laughing-dragon": { offset: 0.299, length: 0.14, pitch: 70.5, targets: [67, 72, 76] },
    "banana-cat": { offset: 0.33, length: 0.17, pitch: 67.7, targets: [64, 67, 72] },
    luna: { offset: 0.233, length: 0.105, pitch: 46.8, targets: [43, 48, 52] },
    "grass-cow": { offset: 0.514, length: 0.14, pitch: 47.9, targets: [43,48,52] },
    "classmate-dog": { offset: 0.768, length: 0.10, pitch: 62.3, targets: [60,64,67] },
    "milk-frog": { offset: 0.56, length: 0.10, pitch: 79.3, targets: [76,79,81] },
    "night-heron": { offset: 0.34, length: 0.12, pitch: 73.5, targets: [69,72,76] },
    "bugles-cat": { offset: 0.51, length: 0.13 }
  };
  const PENTATONIC = [0, 2, 4, 7, 9];

  function frequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  class RanchAudio {
    constructor() {
      this.buffers = new Map();
      this.customVoices = new Map();
      this.motifVoices = new Set();
      this.voice = null;
      this.voiceOn = true;
      this.musicOn = true;
      this.epoch = 0;
      this.nextStep = 0;
      this.ctx = null;
    }

    async prepare(rows) {
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      try {
        this.ctx = new AudioContext();
        var ctx = this.ctx;
        this.music = ctx.createGain();
        this.duck = ctx.createGain();
        this.beatGate = ctx.createGain();
        this.speech = ctx.createGain();
        var limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -16;
        limiter.ratio.value = 5;
        this.music.gain.value = BED_LEVEL;
        this.duck.gain.value = 1;
        this.music.connect(this.beatGate);
        this.beatGate.connect(this.duck);
        this.duck.connect(limiter);
        this.speech.connect(limiter);
        limiter.connect(ctx.destination);
        this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
        var data = this.noise.getChannelData(0);
        for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        await ctx.resume();
        var tracks = [];
        for (var row of rows) {
          tracks.push([row.slug, row.track]);
          if (row.tap) tracks.push([row.slug + ":tap", row.tap.track]);
        }
        await Promise.all(tracks.map(([key, track]) => this.decode(key, track)));
        return this.buffers.size === tracks.length;
      } catch (error) {
        return false;
      }
    }

    async decode(key, track) {
      try {
        var bytes = Uint8Array.from(atob(track.split(",")[1]), value => value.charCodeAt(0));
        var buffer = await new Promise((resolve, reject) => {
          this.ctx.decodeAudioData(bytes.buffer, resolve, reject);
        });
        this.buffers.set(key, buffer);
      } catch (error) {
        // A bad clip only affects this character's audio.
      }
    }

    resetClock(now) {
      this.epoch = now + 50;
      this.nextStep = 0;
    }

    stepAt(time) {
      return Math.max(0, Math.floor((time - this.epoch + 0.01) / STEP_MS));
    }

    advance(now, onStep) {
      if (this.epoch + this.nextStep * STEP_MS < now - STEP_MS) this.nextStep = this.stepAt(now) + 1;
      while (this.epoch + this.nextStep * STEP_MS <= now + 70) {
        var step = this.nextStep++;
        var time = this.epoch + step * STEP_MS;
        this.scheduleMusic(step, time);
        onStep(step, time);
      }
    }

    audioTime(time) {
      return this.ctx.currentTime + Math.max(0, (time - performance.now()) / 1000);
    }

    scheduleMusic(step, time) {
      if (!this.ctx || this.ctx.state !== "running") return;
      var at = this.audioTime(time);
      var position = step % 8;
      var chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
      var note = chord.notes[PLUCKS[position]];
      if (position % 2 === 0) this.tone(chord.bass - 12, at, 0.27, 0.19, "sine");
      if ([1, 3, 6, 7].includes(position)) this.tone(note + (position === 7 ? 12 : 0), at, 0.19, 0.14, "triangle");
      if (position === 0 || position === 4) this.tone(38, at, 0.125, 0.11, "sine", 57);
      if (position % 2 === 1 || position === 2) this.hat(at, position === 2 ? 0.091 : 0.05);
    }

    tone(midi, at, duration, level, shape, from) {
      var ctx = this.ctx;
      var source = ctx.createOscillator();
      var gain = ctx.createGain();
      source.type = shape;
      source.frequency.setValueAtTime(frequency(from || midi), at);
      if (from) source.frequency.exponentialRampToValueAtTime(frequency(midi), at + 0.07);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      source.connect(gain);
      gain.connect(this.music);
      source.start(at);
      source.stop(at + duration + 0.01);
    }

    hat(at, level) {
      var ctx = this.ctx;
      var source = ctx.createBufferSource();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();
      source.buffer = this.noise;
      filter.type = "highpass";
      filter.frequency.value = 5400;
      gain.gain.setValueAtTime(level, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.066);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.music);
      source.start(at);
      source.stop(at + 0.078);
    }

    playbackRate(row, time, full) {
      if (full || !Number.isFinite(row.sourceMidi)) return 1;
      var safe = CHORDS[Math.floor(this.stepAt(time) / 8) % CHORDS.length].safe;
      var center = Math.round(row.sourceMidi);
      var best = [center - 2, center - 1, center, center + 1, center + 2]
        .filter(note => safe.includes((note % 12 + 12) % 12))
        .sort((a, b) => Math.abs(a - row.sourceMidi) - Math.abs(b - row.sourceMidi))[0];
      var change = best - row.sourceMidi;
      return Math.abs(change) <= 2.1 ? Math.pow(2, change / 12) : 1;
    }

    play(row, time, mode, preview) {
      this.cut();
      var full = mode === "full" || mode === "preview";
      var custom = mode === "preview" ? preview : !full && this.customVoices.get(row.slug);
      var tap = !full && row.tap && this.buffers.has(row.slug + ":tap") ? row.tap : null;
      var [offset, fullLength, autoLength, trimGain] = tap ? tap.clip : row.clip;
      var rate = this.playbackRate(row, time, mode !== "auto");
      var length = mode === "auto" ? autoLength : fullLength;
      var buffer = this.buffers.get(tap ? row.slug + ":tap" : row.slug);
      var ranges = tap ? tap.ranges : row.aRanges;
      if (custom) {
        ({ buffer, offset, length, gain: trimGain } = custom);
        rate = 1;
        ranges = [[offset * 1000, (offset + length) * 1000]];
      }
      if (buffer) length = Math.min(length, Math.max(0, buffer.duration - offset));
      var duration = 1000 * length / rate;
      if (!this.ctx || this.ctx.state !== "running" || !buffer || !length || (!this.voiceOn && mode !== "preview")) {
        return { duration: duration, offset: offset * 1000, rate: rate, ranges: ranges };
      }
      var ctx = this.ctx;
      var at = this.audioTime(time);
      var end = at + duration / 1000;
      var gain = ctx.createGain();
      var source = ctx.createBufferSource();
      var level = trimGain * (full ? 0.89 : 1);
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level, at + 0.014);
      gain.gain.setValueAtTime(level, Math.max(at + 0.014, end - 0.04));
      gain.gain.linearRampToValueAtTime(0, end + 0.001);
      source.connect(gain);
      gain.connect(this.speech);
      this.duck.gain.cancelScheduledValues(at);
      this.duck.gain.setTargetAtTime(row.musicClip ? 0.015 : 0.52, at, 0.022);
      this.duck.gain.setTargetAtTime(1, end, 0.105);
      source.start(at, offset, length);
      this.voice = { source: source, gain: gain, at: at, level: level };
      source.onended = () => {
        if (this.voice && this.voice.source === source) this.voice = null;
        source.disconnect();
        gain.disconnect();
      };
      return { duration: duration, offset: offset * 1000, rate: rate, ranges: ranges };
    }

    accent(row, time, seconds, level) {
      var buffer = this.buffers.get(row.slug);
      if (!buffer || !this.voiceOn || !this.ctx || this.ctx.state !== "running") return;
      this.cutAccent();
      var at = this.audioTime(time);
      var length = Math.min(seconds, row.clip[1], buffer.duration - row.clip[0]);
      if (length <= 0) return;
      var source = this.ctx.createBufferSource();
      var gain = this.ctx.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(row.clip[3] * level, at + 0.01);
      gain.gain.setTargetAtTime(0, at + Math.max(0.015, length - 0.05), 0.012);
      source.connect(gain);
      gain.connect(this.speech);
      source.start(at, row.clip[0], length);
      this.accentVoice = { source, gain };
      source.onended = () => {
        if (this.accentVoice && this.accentVoice.source === source) this.accentVoice = null;
        source.disconnect();
        gain.disconnect();
      };
    }

    cutAccent() {
      if (!this.accentVoice) return;
      var now = this.ctx.currentTime;
      var { source, gain } = this.accentVoice;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.007);
      source.stop(now + 0.025);
      this.accentVoice = null;
    }

    rest(time, end) {
      if (!this.beatGate) return;
      var at = this.audioTime(time);
      this.beatGate.gain.cancelScheduledValues(at);
      this.beatGate.gain.setTargetAtTime(0, at, 0.009);
      this.beatGate.gain.setTargetAtTime(1, this.audioTime(end), 0.014);
    }

    showNote(key, step, time, tier = 1) {
      if (!this.ctx || this.ctx.state !== "running" || !this.voiceOn || key === "opossum") return;
      if (key === "cicada-seal") {
        const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
        this.tone(chord.notes[tier] - 12, this.audioTime(time), 0.13, 0.18, "sine");
        return;
      }
      if (key === "happy-frog" || key === "deepseek-fish") {
        const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
        this.tone(chord.notes[tier] + (key === "happy-frog" ? 12 : 0), this.audioTime(time), 0.13, 0.14, "sine");
        return;
      }
      if (["cowlai","kangaroo","administrator-penguin","elegant-penguin","crying-horse"].includes(key)) {
        const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
        this.tone(chord.notes[tier] + (["cowlai","crying-horse"].includes(key) ? 0 : 12),
          this.audioTime(time), 0.13, 0.14, "triangle");
        return;
      }
      if (key === "crazy-pigeon") {
        this.hat(this.audioTime(time), 0.09 + tier * 0.035);
        return;
      }
      const timbre = MEADOW_TIMBRES[key], buffer = this.buffers.get(key);
      if (!timbre || !buffer) return;
      let rate = 1;
      if (timbre.targets) {
        const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
        const allowed = step % 2 ? PENTATONIC : chord.safe;
        const desired = timbre.targets[tier];
        let target = desired;
        for (let distance = 0; distance < 6; distance++) {
          if (allowed.includes((desired - distance) % 12)) { target = desired - distance; break; }
          if (allowed.includes((desired + distance) % 12)) { target = desired + distance; break; }
        }
        rate = Math.pow(2, (target - timbre.pitch) / 12);
      }
      const at = this.audioTime(time);
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      const length = Math.min(timbre.length, 0.20 * rate, buffer.duration - timbre.offset);
      if (length <= 0) return;
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const end = at + length / rate;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(step % 2 ? 0.27 : 0.34, at + 0.012);
      gain.gain.setTargetAtTime(0, end - 0.04, 0.011);
      source.connect(gain);
      gain.connect(this.speech);
      source.start(at, timbre.offset, length);
      const voice = { source, gain, at };
      this.motifVoices.add(voice);
      source.onended = () => {
        this.motifVoices.delete(voice);
        source.disconnect();
        gain.disconnect();
      };
    }

    clearMotif() {
      for (const { source, gain, at } of this.motifVoices) {
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.004);
        source.stop(at > now ? now : now + 0.015);
      }
      this.motifVoices.clear();
    }

    cut() {
      if (!this.voice) return;
      var { source, gain, at, level } = this.voice;
      var now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      if (now > at) {
        gain.gain.setValueAtTime(Math.min(gain.gain.value, level), now);
        gain.gain.linearRampToValueAtTime(0, now + 0.027);
      }
      try { source.stop(now > at ? now + 0.032 : now); } catch (error) {}
      this.duck.gain.cancelScheduledValues(now);
      this.duck.gain.setTargetAtTime(1, now, 0.065);
      this.voice = null;
    }

    setMusic(on) {
      this.musicOn = on;
      if (this.ctx && this.music) this.music.gain.setTargetAtTime(on ? BED_LEVEL : 0, this.ctx.currentTime, 0.04);
    }

    setVoice(on) {
      this.voiceOn = on;
      if (!on) { this.cut(); this.cutAccent(); this.clearMotif(); }
    }
  }

  window.RanchAudio = RanchAudio;
}());
