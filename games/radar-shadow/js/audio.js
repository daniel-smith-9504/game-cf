/* ============================================================================
 * 雷达暗影：1980→2026  |  js/audio.js
 * Zero-Dependency Procedural Web Audio API SFX + Adaptive Military Tactical BGM
 * - Master Low-Pass Filter (smoothly sweeps to ~260Hz in EMCON silence!)
 * - Subtle Dotted-8th Delay Echo Bus (warm studio feel, non-fatiguing)
 * - 4 Adaptive Moods: title / tactical / alert / emcon + Era Timbre (1980/2008/2026)
 * - Smooth Victory/Defeat Fanfare Ducking
 * - Bilibili Mobile WebView Audio Discipline (1st-gesture unlock + visibilitychange)
 * ============================================================================ */
(function (root) {
  'use strict';

  // D Dorian / D Natural Minor harmonic palette (Cold-War coastal tactical vibe)
  var CHORDS = [
    // Bar 0: Dm9 (D3, F3, A3, E4)
    { bass: 73.42, notes: [146.83, 174.61, 220.00, 329.63], arp: [293.66, 349.23, 440.00, 523.25] },
    // Bar 1: BbMaj7 (Bb2, F3, A3, D4)
    { bass: 58.27, notes: [116.54, 174.61, 220.00, 293.66], arp: [233.08, 349.23, 440.00, 587.33] },
    // Bar 2: Cadd9 (C3, G3, D4, E4)
    { bass: 65.41, notes: [130.81, 196.00, 293.66, 329.63], arp: [261.63, 392.00, 523.25, 659.25] },
    // Bar 3: Am7 (A2, E3, G3, C4)
    { bass: 55.00, notes: [110.00, 164.81, 196.00, 261.63], arp: [220.00, 329.63, 392.00, 523.25] }
  ];

  // 104 BPM tactical groove: 16th-note step duration = 60 / 104 / 4 = 0.14423s
  var BPM = 104;
  var STEP_SEC = 60 / BPM / 4;

  // Bass ostinato accents across 16 steps (clean syncopated stealth tension)
  var BASS_PATTERN_TACTICAL = [1, 0, 0, 0.72, 0, 0, 0.8, 0, 0.92, 0, 0.65, 0, 0, 0, 0.75, 0];
  var BASS_PATTERN_ALERT = [1, 0, 0.75, 0.82, 1, 0, 0.78, 0.65, 1, 0, 0.85, 0.75, 1, 0, 0.9, 0.7];
  var SONAR_CHIME_NOTES = [587.33, 440.00, 523.25, 659.25, 880.00];

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;       // SFX mute flag
      this.bgmMuted = false;    // Independent BGM mute flag
      this.masterGain = null;   // SFX master bus
      this.initialized = false;

      // Adaptive BGM Engine Graph & State
      this.bgmBus = null;
      this.bgmFilter = null;
      this.bgmGain = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayWet = null;
      this.noiseBuffer = null;

      this.bgmMood = 'title';       // 'title' | 'tactical' | 'alert' | 'emcon'
      this.bgmEra = 'era1980';      // 'eraTutorial' | 'era1980' | 'era2008' | 'era2026'
      this.bgmTargetCutoff = 860;
      this.bgmNominalGain = 0.25;
      this.bgmDuckUntil = 0;

      this._bgmRunning = false;
      this._bgmTimer = null;
      this._stepIndex = 0;
      this._nextStepTime = 0;
      this._pausedByVisibility = false;
      this._gestureBound = false;
      this._visibilityBound = false;

      this._bindWebViewLifecycle();
    }

    _bindWebViewLifecycle() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;
      var self = this;

      if (!this._gestureBound) {
        this._gestureBound = true;
        var unlockHandler = function () {
          self.init();
          if (self.ctx && self.ctx.state === 'suspended') {
            self.ctx.resume().catch(function () {});
          }
          if (!self.bgmMuted && !document.hidden) {
            self.startBgm();
          }
          if (self.initialized && self.ctx && self.ctx.state === 'running') {
            window.removeEventListener('pointerdown', unlockHandler, true);
            window.removeEventListener('touchstart', unlockHandler, true);
            window.removeEventListener('click', unlockHandler, true);
            window.removeEventListener('keydown', unlockHandler, true);
          }
        };
        window.addEventListener('pointerdown', unlockHandler, true);
        window.addEventListener('touchstart', unlockHandler, true);
        window.addEventListener('click', unlockHandler, true);
        window.addEventListener('keydown', unlockHandler, true);
      }

      if (!this._visibilityBound) {
        this._visibilityBound = true;
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) {
            self._handleAppBackground();
          } else {
            self._handleAppForeground();
          }
        });
      }
    }

    _handleAppBackground() {
      this._pausedByVisibility = true;
      if (this._bgmTimer !== null) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(function () {});
      }
    }

    _handleAppForeground() {
      if (!this._pausedByVisibility) return;
      this._pausedByVisibility = false;
      if (!this.initialized || !this.ctx) return;
      if (!this.bgmMuted || !this.muted) {
        this.ctx.resume().catch(function () {});
      }
      if (this._bgmRunning && !this.bgmMuted) {
        this._nextStepTime = this.ctx.currentTime + 0.06;
        this._ensureSchedulerTimer();
      }
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended' && !this._pausedByVisibility) {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      if (typeof window === 'undefined') return;
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();

        // 1. SFX Bus
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.34;
        this.masterGain.connect(this.ctx.destination);

        // 2. Shared Noise Buffer (for crisp clockwork ticks & SFX)
        var sr = this.ctx.sampleRate;
        var len = Math.max(1, Math.floor(sr * 1.0));
        this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
        var nd = this.noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) {
          nd[i] = Math.random() * 2 - 1;
        }

        // 3. Adaptive BGM Bus -> Master Low-Pass Filter -> Dry + Subtle Delay Echo -> Output Gain
        this.bgmBus = this.ctx.createGain();
        this.bgmBus.gain.value = 1.0;

        this.bgmFilter = this.ctx.createBiquadFilter();
        this.bgmFilter.type = 'lowpass';
        this.bgmFilter.frequency.value = this._computeTargetCutoff();
        this.bgmFilter.Q.value = 1.1;

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmMuted ? 0.0001 : this.bgmNominalGain;

        this.bgmBus.connect(this.bgmFilter);
        this.bgmFilter.connect(this.bgmGain);
        this.bgmGain.connect(this.ctx.destination);

        // Subtle dotted-8th stereo-feel feedback delay bus (non-fatiguing spaciousness)
        try {
          if (typeof this.ctx.createDelay === 'function') {
            this.delayNode = this.ctx.createDelay(1.0);
            this.delayNode.delayTime.value = STEP_SEC * 3; // Dotted 8th echo (~0.432s)

            var delayLp = this.ctx.createBiquadFilter();
            delayLp.type = 'lowpass';
            delayLp.frequency.value = 1450;

            this.delayFeedback = this.ctx.createGain();
            this.delayFeedback.gain.value = 0.28;

            this.delayWet = this.ctx.createGain();
            this.delayWet.gain.value = 0.22;

            this.bgmFilter.connect(this.delayNode);
            this.delayNode.connect(delayLp);
            delayLp.connect(this.delayFeedback);
            this.delayFeedback.connect(this.delayNode);
            delayLp.connect(this.delayWet);
            this.delayWet.connect(this.bgmGain);
          }
        } catch (delayErr) {
          this.delayNode = null;
        }

        this.initialized = true;
      } catch (e) {
        this.ctx = null;
      }
    }

    // =========================================================================
    // INDEPENDENT SFX & BGM MUTE CONTROLS
    // =========================================================================
    setMuted(m) {
      this.muted = !!m;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    isMuted() {
      return this.muted;
    }

    setBgmMuted(m) {
      this.bgmMuted = !!m;
      if (!this.initialized && !this.bgmMuted) {
        this.init();
      }
      if (this.bgmGain && this.ctx) {
        var now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(this.bgmMuted ? 0.0001 : this.bgmNominalGain, now, 0.08);
      }
      if (this.bgmMuted) {
        this.stopBgm();
      } else {
        this.startBgm();
      }
      return this.bgmMuted;
    }

    toggleBgm() {
      return this.setBgmMuted(!this.bgmMuted);
    }

    isBgmMuted() {
      return this.bgmMuted;
    }

    // =========================================================================
    // ADAPTIVE BGM MOOD, ERA TIMBRE & FILTER AUTOMATION
    // =========================================================================
    _computeTargetCutoff() {
      if (this.bgmMood === 'emcon') {
        return 260; // Submerged bunker-silence low-pass sweep!
      }
      if (this.bgmMood === 'title') {
        return 860;
      }
      if (this.bgmMood === 'alert') {
        return 2900;
      }
      // Tactical era-tinted cutoff
      if (this.bgmEra === 'era1980') return 1280;
      if (this.bgmEra === 'era2008') return 1880;
      if (this.bgmEra === 'era2026') return 2480;
      return 1550;
    }

    setBgmState(mood, eraId) {
      var nextMood = mood || 'tactical';
      var nextEra = eraId || this.bgmEra || 'era1980';
      var changed = (nextMood !== this.bgmMood || nextEra !== this.bgmEra);
      this.bgmMood = nextMood;
      this.bgmEra = nextEra;
      this.bgmTargetCutoff = this._computeTargetCutoff();

      if (changed && this.bgmFilter && this.ctx) {
        var now = this.ctx.currentTime;
        var tc = nextMood === 'emcon' ? 0.22 : 0.30;
        this.bgmFilter.frequency.setTargetAtTime(this.bgmTargetCutoff, now, tc);
        if (this.delayWet) {
          var wetLvl = nextMood === 'emcon' ? 0.08 : (nextMood === 'title' ? 0.28 : 0.20);
          this.delayWet.gain.setTargetAtTime(wetLvl, now, 0.25);
        }
      }
    }

    duckBgm(targetLevel, holdSeconds) {
      if (!this.bgmGain || !this.ctx || this.bgmMuted) return;
      var now = this.ctx.currentTime;
      var lvl = typeof targetLevel === 'number' ? targetLevel : 0.05;
      var hold = typeof holdSeconds === 'number' ? holdSeconds : 2.8;
      this.bgmDuckUntil = now + hold;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(lvl, now, 0.08);
      this.bgmGain.gain.setTargetAtTime(this.bgmNominalGain, now + hold, 0.45);
    }

    startBgm() {
      if (this.bgmMuted) return false;
      if (!this.initialized) this.init();
      if (!this.ctx || !this.bgmBus) return false;
      if (typeof document !== 'undefined' && document.hidden) return false;

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }

      if (!this._bgmRunning) {
        this._bgmRunning = true;
        this._nextStepTime = this.ctx.currentTime + 0.06;
        if (this.bgmGain) {
          this.bgmGain.gain.setTargetAtTime(this.bgmNominalGain, this.ctx.currentTime, 0.16);
        }
        if (this.bgmFilter) {
          this.bgmFilter.frequency.setTargetAtTime(this._computeTargetCutoff(), this.ctx.currentTime, 0.18);
        }
      }
      this._ensureSchedulerTimer();
      return true;
    }

    stopBgm() {
      this._bgmRunning = false;
      if (this._bgmTimer !== null) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }

    _ensureSchedulerTimer() {
      if (this._bgmTimer !== null) return;
      var self = this;
      this._bgmTimer = setInterval(function () {
        self._scheduleLookahead();
      }, 50);
    }

    _scheduleLookahead() {
      if (!this._bgmRunning || this.bgmMuted || !this.ctx || this._pausedByVisibility) return;
      if (this.ctx.state !== 'running') return;

      var now = this.ctx.currentTime;
      // Guard against long stalls / wakeups so we never fire a burst of backlog notes
      if (this._nextStepTime < now - 0.35) {
        this._nextStepTime = now + 0.05;
      }

      var horizon = now + 0.16;
      while (this._nextStepTime < horizon) {
        this._scheduleStep(this._stepIndex, this._nextStepTime);
        this._nextStepTime += STEP_SEC;
        this._stepIndex = (this._stepIndex + 1) % 64; // 4 bars x 16 sixteenth-steps
      }
    }

    _scheduleStep(step, t) {
      var bar = Math.floor(step / 16); // 0..3
      var beatStep = step % 16;        // 0..15
      var chord = CHORDS[bar];
      var mood = this.bgmMood;
      var era = this.bgmEra;

      // 1. Deep Atmospheric Pad & Sub-Bass Drone on every bar downbeat (step 0)
      if (beatStep === 0) {
        var barDur = STEP_SEC * 16;
        if (mood === 'title') {
          this._playBgmDrone(chord.bass, t, barDur * 1.05, 0.28);
          this._playBgmPadChord(chord.notes, t, barDur * 1.08, 0.085, 'triangle');
        } else if (mood === 'emcon') {
          this._playBgmDrone(chord.bass, t, barDur * 1.05, 0.26);
          this._playBgmPadChord(chord.notes.slice(0, 3), t, barDur, 0.05, 'sine');
        } else {
          // Tactical / Alert warm sustaining pad underneath ostinato
          this._playBgmDrone(chord.bass, t, barDur * 0.96, 0.16);
          this._playBgmPadChord(chord.notes, t, barDur, mood === 'alert' ? 0.065 : 0.055, era === 'era1980' ? 'sawtooth' : 'triangle');
        }
      }

      // 2. Title Mood: Sparse Harmonic Sonar Chime every 2 bars
      if (mood === 'title') {
        if (beatStep === 4 && (bar === 0 || bar === 2)) {
          var chimeFreq = SONAR_CHIME_NOTES[(bar + Math.floor(t)) % SONAR_CHIME_NOTES.length];
          this._playBgmSonarChime(chimeFreq, t, 1.45, 0.085);
        }
        if (beatStep === 12 && bar === 3) {
          this._playBgmSonarChime(440.00, t, 1.2, 0.06);
        }
        return;
      }

      // 3. EMCON Silence Mood: Submerged muffled heartbeat pulse only (ultra-atmospheric!)
      if (mood === 'emcon') {
        if (beatStep === 0 || beatStep === 8) {
          this._playBgmKick(t, 0.20, 62);
        }
        if (beatStep === 6) {
          this._playBgmBassPluck(chord.bass * 2, t, STEP_SEC * 2.2, 0.16, 'sine');
        }
        return;
      }

      // 4. Tactical & Alert Moods: Tight 104 BPM Stealth Bass Ostinato
      var bassPattern = (mood === 'alert') ? BASS_PATTERN_ALERT : BASS_PATTERN_TACTICAL;
      var bassVel = bassPattern[beatStep];
      if (bassVel > 0) {
        var bassFreq = chord.bass * 2;
        if (beatStep === 10 || beatStep === 14) {
          bassFreq = chord.notes[2]; // Fifth/octave lift for forward momentum
        }
        var bassWave = (era === 'era1980') ? 'sawtooth' : ((era === 'era2026') ? 'triangle' : 'triangle');
        var bassGain = (mood === 'alert' ? 0.18 : 0.14) * bassVel;
        this._playBgmBassPluck(bassFreq, t, STEP_SEC * 1.45, bassGain, bassWave);
      }

      // 5. Soft Clockwork Percussive Tick & Muted Sub-Kick
      if (beatStep === 0 || beatStep === 8 || (mood === 'alert' && (beatStep === 4 || beatStep === 12))) {
        this._playBgmKick(t, mood === 'alert' ? 0.24 : 0.16, mood === 'alert' ? 92 : 76);
      }
      if (beatStep % 2 === 0) {
        var isAccent = (beatStep % 4 === 2);
        this._playBgmTick(t, isAccent ? 0.05 : 0.024, era === 'era2026' ? 4200 : 2800);
      }

      // 6. Restrained Era-Tinted Melodic Pulse & Urgency Layer
      if (mood === 'alert') {
        // Urgent high-tech pulse on 8th offbeats
        if (beatStep % 2 === 1) {
          var aNote = chord.arp[Math.floor(beatStep / 4) % chord.arp.length];
          this._playBgmPulseNote(aNote, t, STEP_SEC * 1.1, 0.068, 'triangle');
        }
        if (beatStep === 0 && (bar === 1 || bar === 3)) {
          this._playBgmSonarChime(chord.arp[3], t, 0.65, 0.075);
        }
      } else {
        // Restrained era-specific melodic color during Tactical gameplay
        if (era === 'era1980') {
          // Warm analog slow motif
          if (beatStep === 2 || beatStep === 10) {
            var n80 = chord.arp[(beatStep === 2 ? 1 : 2)];
            this._playBgmPulseNote(n80, t, STEP_SEC * 2.6, 0.052, 'triangle');
          }
        } else if (era === 'era2008') {
          // Crisp tactical digital plucks
          if (beatStep === 2 || beatStep === 6 || beatStep === 12) {
            var n08 = chord.arp[(beatStep % 4)];
            this._playBgmPulseNote(n08, t, STEP_SEC * 1.5, 0.055, 'sine');
          }
        } else if (era === 'era2026') {
          // Airy futuristic SkyNet shimmer arpeggio
          if (beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 11 || beatStep === 14) {
            var n26 = chord.arp[(beatStep + bar) % chord.arp.length] * (beatStep === 14 ? 2 : 1);
            this._playBgmPulseNote(n26, t, STEP_SEC * 1.6, 0.048, 'sine');
          }
        } else {
          // Tutorial gentle warm motif
          if (beatStep === 4 || beatStep === 12) {
            this._playBgmPulseNote(chord.arp[bar % chord.arp.length], t, STEP_SEC * 2.4, 0.046, 'sine');
          }
        }
      }
    }

    // --- BGM Synthesizer Voices (Soft Envelopes, Zero Harsh Clicks) ---
    _playBgmDrone(freq, t, dur, vol) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.35);
      g.gain.setValueAtTime(vol * 0.88, t + Math.max(0.4, dur - 0.45));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    _playBgmPadChord(freqs, t, dur, volPerVoice, waveType) {
      for (var i = 0; i < freqs.length; i++) {
        var osc = this.ctx.createOscillator();
        var g = this.ctx.createGain();
        osc.type = waveType || 'triangle';
        // Subtle warm analog detune (+/- 4 cents)
        var det = (i % 2 === 0 ? 4.5 : -4.5);
        osc.frequency.setValueAtTime(freqs[i], t);
        osc.detune.setValueAtTime(det, t);
        var v = volPerVoice * (waveType === 'sawtooth' ? 0.55 : 1.0);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + 0.55);
        g.gain.setValueAtTime(v * 0.82, t + Math.max(0.6, dur - 0.65));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(this.bgmBus);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
    }

    _playBgmBassPluck(freq, t, dur, vol, waveType) {
      var osc = this.ctx.createOscillator();
      var filt = this.ctx.createBiquadFilter();
      var g = this.ctx.createGain();
      osc.type = waveType || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(freq * 4.2, t);
      filt.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.4), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    _playBgmPulseNote(freq, t, dur, vol, waveType) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = waveType || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    _playBgmSonarChime(freq, t, dur, vol) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    _playBgmKick(t, vol, startHz) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz || 84, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + 0.20);
    }

    _playBgmTick(t, vol, centerHz) {
      if (!this.noiseBuffer) return;
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(centerHz || 3000, t);
      filt.Q.value = 3.2;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.bgmBus);
      src.start(t, 0, 0.045);
    }

    getBgmDebugState() {
      return {
        mood: this.bgmMood,
        era: this.bgmEra,
        muted: this.bgmMuted,
        running: this._bgmRunning,
        targetCutoffHz: this.bgmTargetCutoff,
        actualCutoffHz: this.bgmFilter ? Math.round(this.bgmFilter.frequency.value) : this.bgmTargetCutoff,
        ctxState: this.ctx ? this.ctx.state : 'uninitialized'
      };
    }

    // =========================================================================
    // PROCEDURAL TACTICAL SFX ENGINE (Independent from BGM)
    // =========================================================================
    _ready() {
      if (this.muted) return false;
      if (!this.initialized) this.init();
      if (!this.ctx || !this.masterGain) return false;
      if (this.ctx.state === 'suspended' && !this._pausedByVisibility) {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }

    _tone(freqStart, freqEnd, duration, type, volume, delay) {
      if (!this._ready()) return;
      var now = this.ctx.currentTime + (delay || 0);
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.25, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _noise(duration, filterFreq, filterType, volume, delay) {
      if (!this._ready()) return;
      var now = this.ctx.currentTime + (delay || 0);
      var buffer = this.noiseBuffer;
      if (!buffer || duration > buffer.duration) {
        var sampleRate = this.ctx.sampleRate;
        var length = Math.max(1, Math.floor(sampleRate * duration));
        buffer = this.ctx.createBuffer(1, length, sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      var src = this.ctx.createBufferSource();
      src.buffer = buffer;

      var filter = this.ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 800, now);
      filter.Q.value = 1.4;

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.25, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      var offset = buffer === this.noiseBuffer ? Math.random() * Math.max(0, buffer.duration - duration - 0.02) : 0;
      src.start(now, offset, duration + 0.02);
    }

    playHexClick(stepIndex) {
      var base = 520 + Math.min(stepIndex || 0, 6) * 65;
      this._tone(base, base * 1.12, 0.08, 'triangle', 0.18, 0);
    }

    playCancel() {
      this._tone(380, 220, 0.1, 'sine', 0.16, 0);
    }

    playLaunch(cardId) {
      if (cardId === 'recon') {
        this._tone(420, 760, 0.18, 'triangle', 0.2, 0);
        this._noise(0.28, 1600, 'bandpass', 0.14, 0.02);
      } else if (cardId === 'stealth') {
        this._tone(160, 85, 0.35, 'sawtooth', 0.2, 0);
        this._tone(640, 960, 0.14, 'sine', 0.16, 0.05);
        this._noise(0.32, 650, 'lowpass', 0.22, 0);
      } else if (cardId === 'decoy') {
        this._tone(880, 1320, 0.07, 'square', 0.13, 0);
        this._tone(980, 1480, 0.07, 'square', 0.13, 0.07);
        this._tone(1100, 1660, 0.09, 'square', 0.14, 0.14);
      } else if (cardId === 'satellite') {
        this._tone(330, 660, 0.45, 'sine', 0.22, 0);
        this._tone(495, 990, 0.45, 'triangle', 0.15, 0.06);
        this._tone(1320, 1760, 0.38, 'sine', 0.12, 0.16);
      }
    }

    playRadarPing(isMeterWave) {
      if (isMeterWave) {
        this._tone(320, 290, 0.22, 'sine', 0.14, 0);
        this._tone(640, 620, 0.14, 'triangle', 0.08, 0.02);
      } else {
        this._tone(1080, 1020, 0.13, 'sine', 0.12, 0);
      }
    }

    playLockWarning() {
      this._tone(1240, 1240, 0.08, 'sawtooth', 0.14, 0);
      this._tone(920, 920, 0.08, 'sawtooth', 0.14, 0.09);
    }

    playChannelSaturated() {
      this._tone(440, 210, 0.16, 'sawtooth', 0.15, 0);
      this._noise(0.18, 2200, 'highpass', 0.14, 0.02);
    }

    playSamLaunch() {
      this._noise(0.36, 1800, 'bandpass', 0.22, 0);
      this._tone(580, 1180, 0.22, 'sawtooth', 0.11, 0);
    }

    playExplosion(isHeavy) {
      var dur = isHeavy ? 0.65 : 0.36;
      this._noise(dur, isHeavy ? 260 : 480, 'lowpass', isHeavy ? 0.45 : 0.32, 0);
      this._tone(isHeavy ? 115 : 170, 32, dur * 0.9, 'sine', isHeavy ? 0.38 : 0.26, 0);
    }

    playEmcon(silent) {
      if (silent) {
        this._tone(480, 110, 0.32, 'triangle', 0.24, 0);
        this._tone(240, 75, 0.34, 'sine', 0.18, 0.02);
      } else {
        this._tone(140, 560, 0.28, 'triangle', 0.22, 0);
        this._tone(560, 840, 0.14, 'sine', 0.14, 0.18);
      }
    }

    playDiscovery() {
      this._tone(660, 660, 0.09, 'sine', 0.18, 0);
      this._tone(990, 990, 0.15, 'sine', 0.2, 0.09);
    }

    playInterlockBroken() {
      this._tone(880, 220, 0.42, 'sawtooth', 0.22, 0);
      this._tone(587.33, 880, 0.28, 'triangle', 0.20, 0.14);
      this._tone(1174.66, 1174.66, 0.34, 'sine', 0.16, 0.28);
      this._noise(0.32, 900, 'bandpass', 0.20, 0.02);
    }

    playPowerToggle(on) {
      if (on) {
        this._tone(440, 660, 0.10, 'triangle', 0.18, 0);
        this._tone(660, 990, 0.14, 'sine', 0.18, 0.08);
      } else {
        this._tone(520, 320, 0.12, 'sine', 0.16, 0);
      }
    }

    playVictory() {
      this.duckBgm(0.05, 3.0);
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        this._tone(notes[i], notes[i], 0.34, 'triangle', 0.22, i * 0.11);
      }
    }

    playDefeat() {
      this.duckBgm(0.05, 3.0);
      var notes = [392.0, 349.23, 311.13, 261.63];
      for (var i = 0; i < notes.length; i++) {
        this._tone(notes[i], notes[i] * 0.96, 0.38, 'sawtooth', 0.17, i * 0.14);
      }
    }
  }

  var audioInstance = new SoundFX();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SoundFX: SoundFX, audio: audioInstance };
  } else {
    root.SoundFX = audioInstance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
