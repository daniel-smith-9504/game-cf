(() => {
  'use strict';
  let context, master, timer, step = 0, mood = 0, enabled = true, started = false;
  function init() {
    if (context) return true;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try { context = new Audio(); master = context.createGain(); master.gain.value = .20; master.connect(context.destination); return true; } catch (_) { return false; }
  }
  function tone(frequency, length, volume, type = 'sine', delay = 0, slide = 1) {
    if (!context || !enabled || context.state !== 'running') return;
    const t = context.currentTime + delay, oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, t); oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, frequency * slide), t + length);
    envelope.gain.setValueAtTime(.0001, t); envelope.gain.exponentialRampToValueAtTime(volume, t + .025); envelope.gain.exponentialRampToValueAtTime(.0001, t + length);
    oscillator.connect(envelope); envelope.connect(master); oscillator.start(t); oscillator.stop(t + length + .02);
  }
  function wind() {
    if (!context || !enabled || context.state !== 'running') return;
    const length = 3, buffer = context.createBuffer(1, Math.floor(context.sampleRate * length), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), envelope = context.createGain(), t = context.currentTime;
    source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = 450;
    envelope.gain.setValueAtTime(.0001, t); envelope.gain.linearRampToValueAtTime(.055, t + 1); envelope.gain.linearRampToValueAtTime(.0001, t + length);
    source.connect(filter); filter.connect(envelope); envelope.connect(master); source.start(t); source.stop(t + length);
  }
  function tick() {
    if (!enabled || !context || context.state !== 'running') return;
    const warm = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
    const cold = [110, 130.81, 155.56, 123.47, 116.54, 138.59, 164.81, 130.81];
    const notes = mood < 2 ? warm : cold;
    tone(notes[step % 8], mood < 2 ? .7 : 1.4, mood < 2 ? .10 : .065, mood < 2 ? 'sine' : 'triangle');
    if (step % 4 === 0) tone(mood < 2 ? 130.81 : 55, 2.1, .045, 'sine');
    if (mood >= 2 && step % 8 === 0) wind();
    if (mood >= 3 && step % 8 === 5) tone(392, 1.8, .025, 'sine', 0, .72);
    step++;
  }
  function start() {
    started = true;
    if (!enabled || !init()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
    if (!timer) { tick(); timer = setInterval(tick, 650); }
  }
  function effect(name) {
    if (!context || !enabled) return;
    if (name === 'buy') { tone(330,.16,.14,'triangle'); tone(494,.3,.11,'sine',.11); }
    if (name === 'pass') tone(196,.22,.08,'sine',0,.8);
    if (name === 'haggle') { tone(440,.12,.1,'triangle'); tone(554,.16,.08,'triangle',.12); }
    if (name === 'lock') { tone(110,.16,.16,'square'); tone(82,.25,.09,'triangle',.12); }
    if (name === 'knock') { tone(115,.10,.18,'triangle'); tone(105,.10,.15,'triangle',.18); tone(95,.13,.14,'triangle',.36); }
    if (name === 'door') { tone(160,.6,.12,'triangle',0,.52); tone(78,.45,.10,'sine',.2,.7); }
    if (name === 'event') { tone(92,.8,.11,'triangle',0,.55); tone(233,.65,.07,'sine',.12,.7); }
    if (name === 'horror') { tone(80,1.1,.20,'sawtooth',0,.48); tone(370,.9,.09,'triangle',.08,.54); tone(185,1.3,.07,'sine',.14,.7); }
    if (name === 'result') { tone(220,.6,.10,'sine'); tone(164.81,1.3,.08,'sine',.22); }
  }
  function setMood(value) { if (value > mood && value >= 2) effect('event'); mood = value; }
  function toggle() {
    enabled = !enabled;
    if (context) { if (enabled && started) context.resume().catch(() => {}); else context.suspend().catch(() => {}); }
    if (enabled && started && !context) start();
    return enabled;
  }
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) context.suspend().catch(() => {});
    else if (enabled && started) context.resume().catch(() => {});
  });
  window.Soundscape = { start, effect, setMood, toggle };
})();
