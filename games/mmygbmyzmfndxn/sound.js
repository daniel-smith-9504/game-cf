(() => {
  'use strict';

  const launches = {
    standard: [520, 330], blue: [1020, 620], drill: [720, 415], heavy: [240, 115],
    white: [810, 500], green: [470, 255], orange: [460, 740], giant: [255, 125]
  };

  const cues = {
    grab: ['弹弓 · 抓取', '操作', 'ui', .08, 2, ({ tone, noise }) => {
      tone(0, 506, 273, .073, .14, 'triangle');
      noise(0, .046, .09, 'bandpass', 1120, 460, 1.1);
    }],
    pull: ['弹弓 · 皮筋拉伸', '操作', 'ui', .057, 1, ({ tone, noise, strength }) => {
      const tension = 223 + strength * 440;
      noise(0, .087, .18, 'bandpass', tension, tension * 1.65, 2.7);
      tone(.015, tension, tension * 1.22, .071, .135, 'triangle');
    }],
    release: ['弹弓 · 收回皮筋', '操作', 'ui', .1, 1, ({ tone, noise }) => {
      tone(0, 455, 130, .115, .16, 'triangle');
      noise(.012, .08, .07, 'lowpass', 1580, 386);
    }],
    select: ['选择小鸟', '操作', 'ui', .07, 1, ({ tone }) => {
      tone(0, 704, 496, .064, .17, 'triangle');
      tone(.032, 880, 671, .044, .07);
    }],
    launch: ['我方弹弓 · 发射', '操作', 'launch', .15, 3, ({ tone, noise, variant, strength }) => {
      const [hi, lo] = launches[variant] ?? launches.standard;
      tone(0, 219 + strength * 89, 76, .22, .42, 'triangle');
      noise(.011, .22, .28, 'bandpass', 560, 2510, .65);
      tone(.054, hi, lo, .155, .17, 'triangle');
      tone(.142, lo * 1.28, lo * .8, .14, .11);
    }],
    enemyLaunch: ['对手弹弓 · 发射', '操作', 'launch', .15, 3, ({ tone, noise }) => {
      tone(0, 184, 78, .201, .37, 'triangle');
      noise(0, .15, .23, 'bandpass', 480, 1370, .7);
      tone(.071, 170, 256, .11, .14, 'triangle');
      tone(.164, 205, 94, .13, .11, 'triangle');
    }],
    gate: ['穿过倍率门', '倍率与技能', 'gate', .085, 4, ({ tone, noise, strength }) => {
      const base = 493.88 * 2 ** (strength * 4 / 12);
      [1, 1.25, 1.5, 2].forEach((ratio, i) => tone(i * .045, base * ratio, base * ratio * .986, .27 - i * .024, .25 / (1 + i * .23)));
      tone(.105, base * 3, base * 2, .125, .09, 'triangle');
      noise(0, .19, .1, 'bandpass', 1250, 4300, 1.4);
    }],
    overload: ['穿过过载倍率门', '倍率与技能', 'gate', .085, 5, ({ tone, noise }) => {
      tone(0, 164.81, 122.43, .22, .3, 'triangle');
      [440, 659.25, 880, 1108.73, 1318.51].forEach((note, i) => {
        tone(.021 + i * .045, note, note * 1.02, .28, .21 - i * .02, i === 0 ? 'triangle' : 'sine');
      });
      noise(.019, .28, .17, 'bandpass', 830, 5200, 1.6);
    }],
    blue: ['蓝鸟 · 三重分裂', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      [830, 1200, 1510].forEach((base, i) => {
        tone(i * .032, base * 1.14, base * .78, .135, .23, 'triangle');
        tone(.02 + i * .039, base * 1.6, base, .095, .08);
      });
      noise(.018, .18, .1, 'highpass', 2650, 5300);
    }],
    drill: ['黄鸟 · 加速冲刺', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      tone(0, 194, 921, .182, .33, 'triangle');
      noise(.012, .32, .38, 'bandpass', 710, 3820, .66);
      tone(.119, 1150, 270, .20, .16);
    }],
    heavy: ['黑鸟 · 引爆', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      tone(0, 206, 75, .26, .49, 'triangle');
      noise(.007, .088, .35, 'highpass', 1970, 660);
      noise(.034, .35, .37, 'lowpass', 908, 155);
      tone(.12, 76, 48, .29, .22);
    }],
    white: ['白鸟 · 投下炸蛋', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      tone(0, 520, 160, .205, .36, 'triangle');
      tone(.042, 665, 1330, .218, .22);
      noise(.051, .2, .14, 'bandpass', 940, 2100, 1.6);
      tone(.158, 390, 255, .105, .14, 'triangle');
    }],
    green: ['绿鸟 · 折返回旋', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      tone(0, 356, 925, .132, .25, 'triangle');
      tone(.088, 885, 232, .288, .23, 'triangle');
      noise(.036, .33, .25, 'bandpass', 2850, 420, 2.2);
    }],
    orange: ['橙鸟 · 膨胀推倒', '倍率与技能', 'skill', .12, 5, ({ tone, noise }) => {
      tone(0, 107, 482, .226, .37, 'triangle');
      tone(.14, 423, 128, .224, .35);
      noise(.151, .16, .19, 'bandpass', 1290, 310, 1);
    }],
    woodHit: ['木板 · 碰撞', '材质与坍塌', 'collision', .08, 1, ({ tone, noise }) => {
      tone(0, 361, 193, .113, .35, 'triangle');
      tone(.006, 991, 562, .042, .1);
      noise(0, .084, .22, 'bandpass', 1570, 720, 1.5);
    }],
    woodBreak: ['木板 · 断裂', '材质与坍塌', 'collision', .11, 2, ({ tone, noise }) => {
      tone(0, 244, 97, .169, .29, 'triangle');
      noise(0, .091, .45, 'highpass', 1860, 860);
      noise(.052, .099, .23, 'bandpass', 2250, 735, 1.2);
      noise(.115, .141, .15, 'lowpass', 1080, 450);
    }],
    iceHit: ['冰块 · 轻响', '材质与坍塌', 'collision', .086, 1, ({ tone, noise }) => {
      tone(0, 1320, 1292, .183, .25);
      tone(.01, 1945, 1880, .143, .18);
      noise(0, .077, .10, 'highpass', 3210, 1800);
    }],
    iceBreak: ['冰块 · 碎裂', '材质与坍塌', 'collision', .115, 2, ({ tone, noise }) => {
      [2200, 1640, 2640, 1210, 1850].forEach((note, i) => tone(i * .025, note, note * .947, .18 + i * .013, .19 / (1 + i * .21)));
      noise(0, .158, .28, 'highpass', 2440, 4760);
    }],
    stoneHit: ['石块 · 碰撞', '材质与坍塌', 'collision', .085, 1, ({ tone, noise }) => {
      tone(0, 161, 66, .17, .42, 'triangle');
      noise(0, .115, .36, 'bandpass', 940, 433, 2);
    }],
    stoneBreak: ['石块 · 崩裂', '材质与坍塌', 'collision', .12, 2, ({ tone, noise }) => {
      tone(0, 139, 61, .27, .48, 'triangle');
      noise(0, .138, .43, 'bandpass', 1230, 310, 1);
      noise(.082, .203, .28, 'lowpass', 780, 277);
      noise(.16, .21, .2, 'lowpass', 451, 140);
    }],
    soil: ['撞入地面', '材质与坍塌', 'collision', .096, 1, ({ tone, noise }) => {
      tone(0, 123, 51, .17, .37, 'triangle');
      noise(0, .244, .37, 'lowpass', 1020, 240, .58);
    }],
    collapse: ['承重失稳 · 坍塌', '材质与坍塌', 'fall', .24, 4, ({ tone, noise }) => {
      tone(0, 291, 116, .21, .2, 'triangle');
      noise(.038, .22, .26, 'bandpass', 608, 310, 2.1);
      tone(.12, 146, 49, .34, .38, 'triangle');
      noise(.142, .38, .43, 'lowpass', 978, 152);
      noise(.26, .25, .19, 'bandpass', 720, 258, .95);
    }],
    blast: ['炸蛋或爆弹 · 冲击', '材质与坍塌', 'blast', .13, 4, ({ tone, noise }) => {
      tone(0, 137, 46, .34, .52, 'triangle');
      noise(0, .065, .34, 'highpass', 2260, 1050);
      noise(.015, .34, .48, 'lowpass', 1740, 218);
    }],
    tnt: ['炸药箱 · 连爆', '材质与坍塌', 'tnt', .066, 5, ({ tone, noise }) => {
      tone(0, 132, 42, .51, .56, 'triangle');
      noise(0, .095, .49, 'bandpass', 2510, 840, .75);
      noise(.014, .48, .52, 'lowpass', 1830, 160);
      tone(.105, 81, 43, .39, .25);
    }],
    splash: ['落入谷底 · 水花', '材质与坍塌', 'splash', .11, 1, ({ tone, noise }) => {
      noise(0, .24, .31, 'bandpass', 2670, 639, .89);
      [295, 460, 685].forEach((pitch, i) => tone(.055 + i * .039, pitch, pitch * 1.52, .084, .17 / (1 + i * .22)));
    }],
    pigHit: ['野猪 · 受击', '对战与结算', 'pig', .13, 2, ({ tone }) => {
      tone(0, 271, 355, .107, .32, 'triangle');
      tone(.055, 308, 141, .124, .29, 'triangle');
      tone(.049, 616, 302, .09, .10);
    }],
    pigDown: ['野猪 · 击倒', '对战与结算', 'pig', .087, 5, ({ tone, noise }) => {
      tone(0, 321, 618, .103, .36, 'triangle');
      tone(.076, 580, 116, .238, .35, 'triangle');
      tone(.174, 211, 116, .137, .23);
      noise(.13, .161, .12, 'lowpass', 1140, 300);
    }],
    fortHit: ['堡垒 · 受击', '对战与结算', 'collision', .10, 2, ({ tone, noise }) => {
      tone(0, 145, 65, .23, .41, 'triangle');
      noise(0, .16, .3, 'bandpass', 822, 332, 1.6);
      tone(.018, 492, 173, .149, .14);
    }],
    shield: ['护盾 · 展开', '对战与结算', 'shield', .16, 3, ({ tone, noise }) => {
      tone(0, 242, 489, .255, .31, 'triangle');
      tone(.073, 367, 743, .24, .20);
      tone(.125, 980, 970, .29, .16);
      noise(.017, .23, .13, 'bandpass', 700, 3100, 1.5);
    }],
    shieldHit: ['护盾 · 挡住', '对战与结算', 'shield', .1, 2, ({ tone, noise }) => {
      tone(0, 1020, 636, .124, .29);
      tone(.019, 495, 418, .19, .24, 'triangle');
      noise(0, .127, .15, 'bandpass', 2090, 759, 1.3);
    }],
    shieldBreak: ['护盾 · 破裂', '对战与结算', 'shield', .1, 4, ({ tone, noise }) => {
      tone(0, 849, 218, .231, .31, 'triangle');
      tone(.037, 1183, 405, .18, .19);
      noise(0, .26, .35, 'bandpass', 3160, 532, .85);
    }],
    level: ['进入下一场战斗', '对战与结算', 'result', .24, 4, ({ tone }) => {
      [392, 493.88, 587.33].forEach((note, i) => tone(i * .072, note, note * .997, .19, .24, 'triangle'));
    }],
    win: ['通关', '对战与结算', 'result', .42, 6, ({ tone, noise }) => {
      [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.51].forEach((note, i) => tone(i * .085, note, note, i > 2 ? .45 : .25, .26 / (1 + i * .05), 'triangle'));
      [261.63, 329.63, 392].forEach((note) => tone(.35, note, note, .51, .15));
      noise(.24, .301, .088, 'highpass', 4120, 7170);
    }],
    lose: ['战败', '对战与结算', 'result', .42, 6, ({ tone }) => {
      [392, 349.23, 261.63, 196].forEach((note, i) => tone(i * .135, note, note * .986, .43, .26, 'triangle'));
      tone(.31, 146.83, 97.99, .47, .21);
    }],
    draw: ['平局', '对战与结算', 'result', .42, 6, ({ tone }) => {
      [392, 349.23, 440, 329.63].forEach((note, i) => tone(i * .105, note, note * .997, .30, .25, 'triangle'));
    }]
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const noiseCache = new WeakMap();

  function whiteNoise(context) {
    if (!noiseCache.has(context)) {
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noiseCache.set(context, buffer);
    }
    return noiseCache.get(context);
  }

  function renderCue(context, bus, recipe, settings, onDone) {
    const now = context.currentTime + .007;
    const { strength, detune, variant } = settings;
    let sources = 0;
    function envelope(source, delay, length, peak, filter) {
      const t = now + delay;
      const amp = context.createGain();
      amp.gain.setValueAtTime(.0001, t);
      amp.gain.linearRampToValueAtTime(peak * (.45 + strength * .55), t + Math.min(.012, length * .2));
      amp.gain.exponentialRampToValueAtTime(.0001, t + length);
      if (filter) source.connect(filter).connect(amp);
      else source.connect(amp);
      amp.connect(bus);
      sources++;
      source.onended = () => {
        source.disconnect();
        filter?.disconnect();
        amp.disconnect();
        if (--sources === 0) onDone();
      };
      if (filter) source.start(t, Math.random() * .8);
      else source.start(t);
      source.stop(t + length + .005);
    }

    function tone(delay, from, to, length, peak, shape = 'sine') {
      const osc = context.createOscillator();
      osc.type = shape;
      osc.frequency.setValueAtTime(from * detune, now + delay);
      osc.frequency.exponentialRampToValueAtTime(to * detune, now + delay + length);
      envelope(osc, delay, length, peak, null);
    }

    function noise(delay, length, peak, type, from, to, q = .7) {
      const source = context.createBufferSource();
      source.buffer = whiteNoise(context);
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from * detune, now + delay);
      filter.frequency.exponentialRampToValueAtTime(to * detune, now + delay + length);
      envelope(source, delay, length, peak, filter);
    }

    recipe({ tone, noise, strength, variant });
  }

  function createSound() {
    let enabled = true;
    let volume = .68;
    let musicEnabled = true;
    let musicVolume = .40;
    try {
      const saved = JSON.parse(localStorage.getItem('multiplier-sfx-v1') ?? '{}');
      enabled = saved.enabled !== false;
      if (Number.isFinite(saved.volume)) volume = clamp(saved.volume, 0, 1);
      musicEnabled = saved.musicEnabled !== false;
      if (Number.isFinite(saved.musicVolume)) musicVolume = clamp(saved.musicVolume, 0, 1);
    } catch { /* Local files can run with storage disabled. */ }

    let context, gain, resuming, previewVoice;
    let musicElement, musicGain, musicStarting, duckTimer;
    let duckUntil = 0;
    let duckFactor = 1;
    let musicTarget = -1;
    let musicFrame, lastMusicFrame;
    let restoreMusic = false;
    const voices = new Set();
    const lastCue = new Map();
    const lastChannel = new Map();
    const channelSpacing = { collision: .047, gate: .07, blast: .105, tnt: .047 };

    function updateVolume() {
      if (context && gain) gain.gain.setTargetAtTime(enabled ? volume * .78 : 0, context.currentTime, .018);
    }

    function save() {
      try { localStorage.setItem('multiplier-sfx-v1', JSON.stringify({ enabled, volume, musicEnabled, musicVolume })); } catch { /* Audio keeps its current session settings. */ }
    }

    function updateMusic(fade = .075) {
      if (!musicElement) return;
      const level = musicEnabled ? musicVolume * .24 * duckFactor : 0;
      if (musicTarget === level) return;
      musicTarget = level;
      if (musicGain) {
        musicGain.gain.setTargetAtTime(level, context.currentTime, fade);
      } else if (!musicFrame) {
        lastMusicFrame = performance.now();
        const ramp = (now) => {
          const value = musicElement.volume;
          const gap = musicTarget - value;
          if (Math.abs(gap) < .001) {
            musicElement.volume = musicTarget;
            musicFrame = null;
            return;
          }
          const seconds = Math.max(.005, (now - lastMusicFrame) / 1000);
          lastMusicFrame = now;
          musicElement.volume = value + gap * (1 - Math.exp(-seconds / fade));
          // Some media engines only permit volume changes through their hardware controls.
          if (musicElement.volume === value) {
            musicFrame = null;
            return;
          }
          musicFrame = requestAnimationFrame(ramp);
        };
        musicFrame = requestAnimationFrame(ramp);
      }
    }

    function ensureMusic() {
      if (!musicEnabled || musicVolume === 0 || musicStarting || document.hidden) return;
      if (!musicElement) {
        musicElement = new Audio();
        musicElement.src = 'assets/music/classic.m4a';
        musicElement.loop = true;
        musicElement.preload = 'none';
        // With file URLs, media elements can play directly even when Web Audio denies their origin.
        if (context && /^(https?:)$/.test(location.protocol)) {
          try {
            const input = context.createMediaElementSource(musicElement);
            const bus = context.createGain();
            bus.gain.value = 0;
            input.connect(bus).connect(context.destination);
            musicGain = bus;
          } catch { /* The media element uses its own volume when the mixer is unavailable. */ }
        }
        if (!musicGain) musicElement.volume = 0;
        updateMusic(.012);
      }
      if (!musicElement.paused) return;
      musicStarting = Promise.resolve(musicElement.play()).catch(() => {}).finally(() => { musicStarting = null; });
    }

    function duckMusic(priority, preview) {
      if (!musicElement || !musicEnabled) return;
      const now = performance.now();
      const hold = priority >= 6 ? 990 : priority >= 4 ? 480 : priority >= 3 || preview ? 280 : 145;
      duckUntil = Math.max(duckUntil, now + hold);
      duckFactor = Math.min(duckFactor, priority >= 4 ? .27 : priority >= 3 || preview ? .47 : .62);
      updateMusic(.025);
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => { duckFactor = 1; updateMusic(.16); }, Math.max(0, duckUntil - now));
    }

    function unlock() {
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      if (!enabled && !musicEnabled) return false;
      try {
        if (!context && Audio) {
          const fresh = new Audio();
          const effects = fresh.createGain();
          effects.gain.value = enabled ? volume * .78 : 0;
          const limiter = fresh.createDynamicsCompressor();
          limiter.threshold.value = -18;
          limiter.knee.value = 17;
          limiter.ratio.value = 7;
          limiter.attack.value = .005;
          limiter.release.value = .17;
          effects.connect(limiter).connect(fresh.destination);
          context = fresh;
          gain = effects;
        }
        if (context && context.state !== 'running' && !resuming) {
          resuming = context.resume().catch(() => {}).finally(() => { resuming = null; });
        }
        ensureMusic();
        return Boolean(context);
      } catch {
        return false;
      }
    }

    function disconnect(voice) {
      if (!voices.delete(voice)) return;
      voice.bus.disconnect();
      voice.pan?.disconnect();
      if (previewVoice === voice) previewVoice = null;
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        restoreMusic = Boolean(musicElement && !musicElement.paused);
        if (restoreMusic) musicElement.pause();
      } else if (restoreMusic) {
        restoreMusic = false;
        unlock();
      }
    });

    function play(id, options = {}) {
      const cue = cues[id];
      if (!cue || !enabled || volume <= 0 || !context || context.state !== 'running' && !resuming) return false;
      const [, , channel, cooldown, priority, recipe] = cue;
      const now = context.currentTime;
      if (!options.preview) {
        if (now - (lastCue.get(id) ?? -10) < cooldown) return false;
        const previous = lastChannel.get(channel);
        if (previous && now - previous.at < (channelSpacing[channel] ?? .03) && priority <= previous.priority) return false;
      } else if (previewVoice) {
        disconnect(previewVoice);
      }
      if (voices.size >= 12) {
        const weaker = [...voices].find((voice) => voice.priority < priority);
        if (!weaker) return false;
        disconnect(weaker);
      }

      const bus = context.createGain();
      const pan = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = clamp(options.pan ?? 0, -.68, .68);
        bus.connect(pan).connect(gain);
      } else {
        bus.connect(gain);
      }
      const voice = { bus, pan, priority };
      voices.add(voice);
      if (options.preview) previewVoice = voice;
      else {
        lastCue.set(id, now);
        lastChannel.set(channel, { at: now, priority });
      }
      renderCue(context, bus, recipe, {
        strength: clamp(options.strength ?? .75, 0, 1),
        detune: options.preview || channel === 'result' ? 1 : .96 + Math.random() * .08,
        variant: options.variant
      }, () => disconnect(voice));
      duckMusic(priority, options.preview);
      return true;
    }

    return {
      unlock, play,
      get enabled() { return enabled; },
      get volume() { return volume; },
      get musicEnabled() { return musicEnabled; },
      get musicVolume() { return musicVolume; },
      setEnabled(value) { enabled = value; updateVolume(); save(); },
      setVolume(value) { volume = clamp(value, 0, 1); updateVolume(); save(); },
      setMusicEnabled(value) { musicEnabled = value; updateMusic(); if (!value) musicElement?.pause(); save(); },
      setMusicVolume(value) { musicVolume = clamp(value, 0, 1); updateMusic(); save(); },
      stopPreview() { if (previewVoice) disconnect(previewVoice); },
      stop() { for (const voice of voices) disconnect(voice); lastCue.clear(); lastChannel.clear(); }
    };
  }

  window.multiplierSound = {
    create: createSound,
    catalog: Object.entries(cues).map(([id, [label, group]]) => ({ id, label, group }))
  };
})();
