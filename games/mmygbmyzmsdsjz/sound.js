'use strict';

const SFX_SAMPLE_RATE = 24000;
const SOUND_PREF_KEY = 'grayline.endless.sound';

const noise = (at, length, gain, low, high) => ({ at, length, gain, low, high });
const tone = (at, length, gain, from, to = from, overtone = 2) => ({ at, length, gain, from, to, overtone });
const notes = (pitches, spacing, gain, at = 0) => pitches.map((pitch, index) =>
  tone(at + spacing * index, .15, gain, pitch));

// Each shot is a short transient, a low report and the action of the weapon.
const gunSounds = [
  [noise(0,.043,.54,1200,7600), tone(0,.072,.19,185,94), noise(.030,.034,.15,2600,5800)],
  [noise(0,.054,.53,850,6250), tone(0,.083,.21,151,78), noise(.028,.042,.19,1800,4300), tone(.041,.037,.071,570,378,2.8)],
  [noise(0,.073,.59,760,5100), tone(0,.11,.28,139,62), noise(.044,.058,.18,1200,3700), noise(.097,.071,.077,150,1740)],
  [noise(0,.081,.57,540,4590), tone(0,.133,.34,111,49), noise(.036,.048,.18,1750,4250),
    noise(.068,.048,.15,1200,3400), tone(.088,.071,.065,332,235,2.39)],
  [noise(0,.092,.56,380,3700), tone(0,.16,.40,94,43), noise(.027,.052,.24,1050,3900),
    tone(.057,.106,.085,276,151,2.61), noise(.108,.072,.105,120,1240)],
];

const effects = {
  deploy: [noise(0,.058,.19,950,4400), noise(.069,.054,.13,1750,4500), ...notes([392,587.3,784],.064,.14,.08)],
  pickup: [...notes([620,930],.035,.12)],
  upgrade: [noise(0,.046,.28,1230,4600), noise(.072,.054,.20,1700,5030), ...notes([392,523.3,659.3,880],.056,.17,.055)],
  metal: [noise(0,.037,.34,1250,7600), tone(.002,.093,.16,1110,854,2.67)],
  barrier: [noise(0,.16,.48,460,3950), tone(0,.16,.25,142,56), noise(.056,.15,.18,1250,5470), noise(.126,.083,.12,920,3500)],
  crate: [noise(0,.073,.39,790,5100), tone(.004,.11,.24,229,97), noise(.065,.09,.25,970,4290)],
  loot: [noise(0,.12,.42,630,4050), tone(0,.11,.18,171,81), ...notes([523.3,659.3,784,1046.5,1318.5],.068,.19,.105)],
  hurt: [noise(0,.074,.38,290,2450), tone(0,.12,.26,132,57)],
  shield: [noise(0,.055,.28,1000,5700), tone(.004,.15,.21,910,390,2.48)],
  boss: [tone(0,.27,.33,167,112), noise(0,.19,.20,130,990), tone(.24,.32,.25,125,80), tone(.24,.23,.12,251,150)],
  step: [noise(0,.096,.28,85,460), tone(0,.135,.26,80,42), noise(.045,.065,.14,740,2200)],
  melee: [noise(0,.078,.51,390,4500), tone(.02,.19,.44,113,47), noise(.03,.117,.30,620,3370)],
  clear: [...notes([392,523.3,659.3,783.99],.075,.18), tone(.18,.32,.10,261.6)],
  extract: [...notes([523.3,659.3,784,1046.5,1318.5],.074,.20), tone(.16,.42,.13,261.6), tone(.30,.27,.075,1568)],
  defeat: [...notes([349.2,293.7,220,130.8],.115,.21), tone(0,.39,.13,87.3,53.5)],
  toggle: [tone(0,.095,.17,659.3,784)],
};

const minimumGap = { metal: .085, pickup: .080, hurt: .092, shield: .10, step: .19 };

function renderEffect(layers) {
  const duration = Math.max(...layers.map(layer => layer.at + layer.length));
  const samples = new Float32Array(Math.ceil(duration * SFX_SAMPLE_RATE));
  for (const [index, layer] of layers.entries()) {
    const start = Math.round(layer.at * SFX_SAMPLE_RATE);
    const frames = Math.min(samples.length - start, Math.round(layer.length * SFX_SAMPLE_RATE));
    const low = 1 - Math.exp(-2 * Math.PI * (layer.low ?? 0) / SFX_SAMPLE_RATE);
    const high = 1 - Math.exp(-2 * Math.PI * (layer.high ?? 0) / SFX_SAMPLE_RATE);
    const glide = layer.from ? (layer.to / layer.from) ** (1 / frames) : 1;
    let lowPass = 0;
    let highPass = 0;
    let phase = 0;
    let frequency = layer.from;
    let seed = (0x9e3779b9 + (index + 1) * 0x6a09e667 + frames) >>> 0;
    for (let i = 0; i < frames; i++) {
      let value;
      if (layer.from) {
        phase += 2 * Math.PI * frequency / SFX_SAMPLE_RATE;
        frequency *= glide;
        value = .82 * Math.sin(phase) + .18 * Math.sin(phase * layer.overtone);
      } else {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const white = (seed >>> 0) / 0x80000000 - 1;
        lowPass += (white - lowPass) * low;
        highPass += (white - highPass) * high;
        value = (highPass - lowPass) * 1.28;
      }
      const progress = i / frames;
      const envelope = Math.min(1, i / 44, (frames - i) / 85) * Math.exp(-4.4 * progress);
      samples[start + i] += value * envelope * layer.gain;
    }
  }
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak > .95) {
    for (let i = 0; i < samples.length; i++) samples[i] *= .95 / peak;
  }
  return samples;
}

function createBattleAudio() {
  const buffers = new Map();
  const lastPlayed = new Map();
  let enabled = true;
  let paused = false;
  let context;
  let master;
  try {
    enabled = localStorage.getItem(SOUND_PREF_KEY) !== 'off';
  } catch {
    // Sound remains enabled by default when local storage is unavailable.
  }

  function updateVolume() {
    if (!master) return;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(enabled && !paused ? .72 : 0, now, .011);
  }

  async function unlock() {
    if (!enabled) return false;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        context = new Audio();
        master = context.createGain();
        master.gain.value = enabled && !paused ? .72 : 0;
        const compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 15;
        compressor.ratio.value = 4;
        compressor.attack.value = .003;
        compressor.release.value = .12;
        master.connect(compressor).connect(context.destination);
      }
      if (context.state !== 'running') await context.resume();
      return enabled && context.state === 'running';
    } catch {
      return false;
    }
  }

  function play(name, { weapon = 0, pan = 0, volume = 1 } = {}) {
    if (!enabled || paused || context?.state !== 'running') return;
    const key = name === 'shot' ? 'shot:' + weapon : name;
    const now = context.currentTime;
    const gap = minimumGap[name];
    if (gap && now - (lastPlayed.get(key) ?? -Infinity) < gap) return;
    const layers = name === 'shot' ? gunSounds[weapon] : effects[name];
    if (!layers) return;
    let buffer = buffers.get(key);
    if (!buffer) {
      const samples = renderEffect(layers);
      buffer = context.createBuffer(1, samples.length, SFX_SAMPLE_RATE);
      buffer.getChannelData(0).set(samples);
      buffers.set(key, buffer);
    }
    lastPlayed.set(key, now);
    const source = context.createBufferSource();
    source.buffer = buffer;
    if (name === 'shot' || gap) source.playbackRate.value = 1 + (Math.random() - .5) * .11;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    if (context.createStereoPanner && pan) {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner).connect(master);
    } else {
      gain.connect(master);
    }
    source.start();
  }

  return {
    get enabled() { return enabled; },
    setEnabled(value) {
      enabled = value;
      updateVolume();
      try {
        localStorage.setItem(SOUND_PREF_KEY, enabled ? 'on' : 'off');
      } catch {
        // In this case the setting is kept for the current page.
      }
    },
    setPaused(value) {
      paused = value;
      updateVolume();
    },
    unlock,
    play,
  };
}
