(function () {
  'use strict';

  const looks = [
    { colors: ['#f6fcff', '#9ed3fe', '#cfe8ff'], particles: 13, strength: .50, turn: 520, stop: 0, hit: 170, hold: 1030 },
    { colors: ['#e9fbff', '#79d7ff', '#67a6ff'], particles: 31, strength: .68, turn: 675, stop: 0, hit: 250, hold: 1330 },
    { colors: ['#e6beff', '#bc77ff', '#855dff', '#fff0ff'], particles: 43, strength: .90, turn: 840, stop: 52, hit: 350, hold: 1640 },
    { colors: ['#fff4bb', '#f9ae4e', '#ffd975', '#fffce4'], particles: 60, strength: 1.12, turn: 1030, stop: 80, hit: 440, hold: 1960 },
    { colors: ['#fff1ff', '#ff9bfa', '#6cf4eb', '#a194ff', '#ffd69a'], particles: 70, strength: 1.26, turn: 1100, stop: 104, hit: 500, hold: 2180 }
  ];
  const foilColors = ['#fff9ec', '#f9a3ff', '#aafbfa', '#afbcff', '#ffdf89'];

  function recipe(tier, shiny) {
    const look = looks[tier];
    const stop = shiny ? Math.max(52, look.stop) : look.stop;
    const hit = shiny ? Math.max(300, look.hit) : look.hit;
    const turn = shiny ? Math.max(720, look.turn) : look.turn;
    const hold = shiny ? Math.max(1860, look.hold) : look.hold;
    return {
      colors: look.colors, particles: look.particles, strength: look.strength,
      recover: turn - hit, hit: hit, stop: stop, hold: hold + stop
    };
  }

  function create(canvas) {
    const context = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = null;
    let elapsed = 0;
    let beat = null;
    let width = 0;
    let height = 0;
    let paused = false;
    let visualSeed = Date.now() >>> 0 || 1;

    function visualRandom() {
      visualSeed ^= visualSeed << 13;
      visualSeed ^= visualSeed >>> 17;
      visualSeed ^= visualSeed << 5;
      return (visualSeed >>> 0) / 4294967296;
    }

    function clear() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      beat = null;
      if (context) context.clearRect(0, 0, width, height);
    }

    function createParticles(count, strength, colors) {
      return Array.from({ length: count }, function (_, index) {
        const bearing = (index + visualRandom() * .85) / count * Math.PI * 2;
        const distance = (.12 + visualRandom() * .49) * width * strength;
        return {
          x: Math.cos(bearing) * distance,
          y: Math.sin(bearing) * distance * 1.22,
          color: colors[index % colors.length],
          size: 1.1 + visualRandom() * (2.6 + strength * 2.3),
          wait: visualRandom() * 170,
          life: 530 + visualRandom() * 540
        };
      });
    }

    function glint(x, y, size, alpha, color) {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(x, y - size * 1.95);
      context.quadraticCurveTo(x + size * .31, y - size * .28, x + size, y);
      context.quadraticCurveTo(x + size * .29, y + size * .35, x, y + size * 1.95);
      context.quadraticCurveTo(x - size * .30, y + size * .30, x - size, y);
      context.quadraticCurveTo(x - size * .27, y - size * .28, x, y - size * 1.95);
      context.fill();
    }

    function orbit(r, alpha, color, side, spin) {
      const cy = height * .48;
      const cx = width * .5;
      context.globalAlpha = alpha;
      context.strokeStyle = color;
      context.lineWidth = side === 1 ? 1.7 : 1.1;
      context.beginPath();
      context.ellipse(cx, cy, r, r * .71, spin, side * .7, side * .7 + Math.PI * (side === 1 ? 1.13 : .63));
      context.stroke();
    }

    function draw() {
      context.clearRect(0, 0, width, height);
      const t = elapsed - beat.hit;
      if (t < 0) return;
      const cx = width * .5;
      const cy = height * .46;
      const fade = Math.max(0, 1 - t / (beat.duration || 960));
      const expand = 1 - Math.exp(-t / 260);
      context.globalCompositeOperation = 'lighter';
      if (beat.swirl) {
        const spin = elapsed * 0.0045;
        orbit(width * (.18 + .25 * expand), fade * .9, beat.color, 1, spin);
        orbit(width * (.12 + .31 * expand), fade * .75, '#ffffff', 2, -spin * 1.3);
        orbit(width * (.24 + .22 * expand), fade * .65, beat.color, 3, spin * .7);
      } else {
        orbit(width * (.22 + .34 * expand), fade * .85, beat.color, 1, -.35);
        if (beat.strength > .6) orbit(width * (.16 + .37 * expand), fade * .7, beat.color, 2, .47);
        if (beat.shiny) orbit(width * (.26 + .27 * expand), fade * .58, '#a9fef5', 3, -.17);
      }

      for (const particle of beat.particles) {
        const k = (t - particle.wait) / particle.life;
        if (k < 0 || k >= 1) continue;
        const spread = .21 + .79 * (1 - Math.pow(1 - k, 2.4));
        const alpha = Math.min(1, k * 8) * Math.pow(1 - k, .76);
        let px = particle.x * spread;
        let py = particle.y * spread;
        if (beat.swirl) {
          const ang = k * 2.2;
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          const rx = px * cos - py * sin;
          const ry = px * sin + py * cos;
          px = rx;
          py = ry;
        }
        const x = cx + px;
        const y = cy + py + (beat.swirl ? 0 : k * k * 15);
        glint(x, y, particle.size * (1 - k * .33), alpha, particle.color);
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
    }

    function tick(now) {
      frame = 0;
      if (!beat || paused) return;
      if (last !== null) elapsed += Math.min(50, now - last);
      last = now;
      draw();
      if (elapsed >= beat.hit + (beat.end || 1320)) { clear(); return; }
      frame = requestAnimationFrame(tick);
    }

    function prep() {
      if (!context || reduced.matches) return false;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return false;
      canvas.width = width;
      canvas.height = height;
      return true;
    }

    function play(tier, shiny, look) {
      clear();
      if (!prep()) return;
      const base = createParticles(look.particles, look.strength, look.colors);
      const extra = shiny ? createParticles(30, .94, foilColors) : [];
      beat = {
        hit: look.hit, color: look.colors[0], strength: look.strength,
        shiny: shiny, swirl: false, duration: 960, end: 1320,
        particles: base.concat(extra)
      };
      elapsed = 0;
      if (!paused) frame = requestAnimationFrame(tick);
    }

    function swirl(color) {
      clear();
      if (!prep()) return;
      const palette = [color || '#ffe5aa', '#a4f5ff', '#f3c1ff', '#fff8d6'];
      beat = {
        hit: 0, color: color || '#ffe5aa', strength: .92,
        shiny: true, swirl: true, duration: 1120, end: 1200,
        particles: createParticles(38, .86, palette)
      };
      elapsed = 0;
      if (!paused) frame = requestAnimationFrame(tick);
    }

    function swordBurst() {
      clear();
      if (!prep()) return;
      const palette = ['#fff6bd', '#ff7952', '#ffd17a', '#ff4747'];
      beat = {
        hit: 40, color: '#ffad5e', strength: 1.18,
        shiny: false, swirl: false, duration: 1200, end: 1450,
        particles: createParticles(56, 1.05, palette)
      };
      elapsed = 0;
      if (!paused) frame = requestAnimationFrame(tick);
    }

    function pause(value) {
      if (value === paused) return;
      paused = value;
      last = null;
      if (paused && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!paused && beat && !frame) frame = requestAnimationFrame(tick);
    }

    return { play: play, swirl: swirl, swordBurst: swordBurst, clear: clear, pause: pause };
  }

  /* Lightweight offline Web Audio synthesizer for ritual atmosphere. */
  function createSound() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    var ctx = null;
    var muted = false;

    function ready() {
      if (muted || !AudioCtx) return null;
      try {
        if (!ctx) ctx = new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }

    function tone(freq, delay, dur, gainPeak, type) {
      var c = ready();
      if (!c) return;
      try {
        var t0 = c.currentTime + (delay || 0);
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(gainPeak || 0.08, t0 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      } catch (e) { /* Ignore restricted audio contexts. */ }
    }

    function noiseSweep(delay, dur, startFreq, endFreq, gainPeak) {
      var c = ready();
      if (!c) return;
      try {
        var t0 = c.currentTime + (delay || 0);
        var size = Math.max(1, Math.floor(c.sampleRate * dur));
        var buffer = c.createBuffer(1, size, c.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
        var src = c.createBufferSource();
        src.buffer = buffer;
        var filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(startFreq, t0);
        filter.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
        filter.Q.value = 2.2;
        var gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainPeak || 0.09, t0 + dur * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        src.start(t0);
        src.stop(t0 + dur + 0.02);
      } catch (e) { /* Ignore restricted audio contexts. */ }
    }

    return {
      isMuted: function () { return muted; },
      toggleMute: function () { muted = !muted; return muted; },
      enter: function () {
        noiseSweep(.14, .28, 520, 210, .075);
        tone(174.6, .20, .31, .043, 'triangle');
        for (var j = 0; j < 3; j += 1) noiseSweep(.39 + j * .24, .10, 290, 130, .06);
        tone(698.46, 1.09, .41, .045, 'sine');
        tone(1046.5, 1.2, .66, .036, 'sine');
      },
      select: function () {
        tone(523.25, 0, 0.22, 0.06, 'triangle');
        tone(783.99, 0.06, 0.28, 0.05, 'sine');
      },
      ask: function () {
        tone(261.63, 0, .6, .035, 'sine');
        tone(783.99, .32, .54, .032, 'triangle');
        tone(1174.66, .47, .46, .024, 'sine');
      },
      meteor: function () {
        noiseSweep(.12, .65, 3100, 640, .05);
        tone(1046.5, .54, .54, .045, 'sine');
        tone(1568, .59, .57, .03, 'sine');
      },
      shuffle: function () {
        for (var i = 0; i < 6; i += 1) {
          noiseSweep(i * 0.13, 0.11, 900 + i * 160, 2200, 0.045);
          tone(330 + i * 44, i * 0.13, 0.18, 0.028, 'sine');
        }
        tone(659.25, 0.82, 0.45, 0.06, 'triangle');
      },
      reveal: function (slot) {
        var roots = [440, 523.25, 587.33];
        var base = roots[slot] || 440;
        noiseSweep(0, 0.18, 1200, 3200, 0.04);
        tone(base, 0.08, 0.42, 0.06, 'triangle');
        tone(base * 1.25, 0.18, 0.48, 0.055, 'sine');
        tone(base * 1.5, 0.28, 0.62, 0.05, 'sine');
      },
      complete: function () {
        var notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (n, idx) { tone(n, idx * 0.09, 0.55, 0.055, 'triangle'); });
      },
      slash: function (delayMs) {
        var d = (delayMs || 0) / 1000;
        noiseSweep(d, 0.22, 3400, 420, 0.11);
        tone(1180, d + 0.05, 0.26, 0.05, 'sawtooth');
        tone(220, d + 0.14, 0.45, 0.075, 'triangle');
      },
      gong: function (delayMs) {
        var d = (delayMs || 0) / 1000;
        tone(196, d, 1.15, 0.08, 'triangle');
        tone(392, d + 0.02, 0.9, 0.045, 'sine');
        tone(587.33, d + 0.08, 0.75, 0.04, 'sine');
      }
    };
  }

  window.DestinyRevealEffects = { create: create, recipe: recipe };
  window.TarotSound = createSound();
})();
