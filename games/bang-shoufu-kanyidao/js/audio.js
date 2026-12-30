/* Lightweight procedural Web Audio SFX (zero external audio files) */
(function () {
  let ctx = null;
  let muted = localStorage.getItem('musk_mall_muted') === '1';

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(ac, freq, endFreq, dur, type, gainVal, delay) {
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  window.GameAudio = {
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('musk_mall_muted', muted ? '1' : '0'); } catch (_) {}
      if (!muted) this.playClick();
      return muted;
    },
    playClick() {
      const ac = ensureCtx();
      if (!ac) return;
      tone(ac, 520, 620, 0.05, 'triangle', 0.06, 0);
    },
    playBuy(combo, isBig) {
      const ac = ensureCtx();
      if (!ac) return;
      // Ascending pentatonic-ish step based on combo
      const step = Math.min(combo || 1, 20);
      const base = 440 * Math.pow(1.045, step);
      tone(ac, base, base * 1.28, 0.085, 'triangle', 0.11, 0);
      tone(ac, base * 1.5, base * 2, 0.07, 'sine', 0.05, 0.025);
      if (isBig) {
        // Satisfying rubber-stamp thud for huge purchases
        tone(ac, 150, 52, 0.16, 'sine', 0.22, 0);
        tone(ac, 260, 120, 0.12, 'triangle', 0.12, 0.01);
      }
    },
    playUnlock() {
      const ac = ensureCtx();
      if (!ac) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(ac, f, f * 1.02, 0.22, 'triangle', 0.12, i * 0.065);
      });
    },
    playNotif() {
      const ac = ensureCtx();
      if (!ac) return;
      // Pleasant subtle iOS-style double chime
      tone(ac, 880, 880, 0.12, 'sine', 0.09, 0);
      tone(ac, 1174.66, 1174.66, 0.18, 'sine', 0.09, 0.095);
    },
    playWindfall() {
      const ac = ensureCtx();
      if (!ac) return;
      tone(ac, 659.25, 659.25, 0.1, 'triangle', 0.11, 0);
      tone(ac, 880, 880, 0.1, 'triangle', 0.11, 0.07);
      tone(ac, 1318.5, 1396.9, 0.22, 'sine', 0.12, 0.14);
    },
    playLoss() {
      const ac = ensureCtx();
      if (!ac) return;
      tone(ac, 280, 140, 0.18, 'sawtooth', 0.07, 0);
      tone(ac, 170, 75, 0.24, 'triangle', 0.14, 0.08);
    },
    playVictory() {
      const ac = ensureCtx();
      if (!ac) return;
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.37];
      notes.forEach((f, i) => tone(ac, f, f, 0.32, 'triangle', 0.14, times[i]));
      tone(ac, 261.63, 261.63, 0.55, 'sine', 0.12, 0.37);
    }
  };
})();
