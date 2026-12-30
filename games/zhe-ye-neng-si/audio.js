(function (root) {
  'use strict';
  var context = null, enabled = true, supported = true, voices = [], lastLand = -1;
  var musicEnabled = true, wanted = false, music = null, musicGain = null, musicOffset = 0, musicStartedAt = 0;
  var buffers = {}, intent = 0, musicStarts = 0, sampleCount = 0, lastSample = '', decodeTime = 0;
  function quiet(promise) { if (promise && typeof promise.catch === 'function') promise.catch(function () {}); }
  function stopVoices() {
    voices.slice().forEach(function (voice) { try { voice.stop(); } catch (error) {} });
    voices = [];
  }
  function configure(value, musicValue) {
    enabled = value !== false; musicEnabled = musicValue === undefined ? enabled : musicValue !== false;
    if (!enabled) stopVoices();
    if (!musicEnabled) stopMusic(); else if (wanted) startMusic();
  }
  function getBuffer(name) {
    if (Object.prototype.hasOwnProperty.call(buffers, name)) return buffers[name];
    var entry = root.RageAudioBank && root.RageAudioBank[name];
    if (!context || !entry || !entry.samples || typeof root.atob !== 'function' || typeof context.createBuffer !== 'function') return null;
    var began = Date.now();
    try {
      var bytes = root.atob(entry.samples), size = entry.format === 'pcm-u8' ? 1 : 2;
      var length = bytes.length / size;
      if (!length || length !== Math.floor(length) || bytes.length > 1048576) throw new Error('Invalid sample size');
      var buffer = context.createBuffer(1, length, entry.rate), channel = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        if (size === 1) channel[i] = (bytes.charCodeAt(i) - 128) / 128;
        else {
          var n = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
          channel[i] = (n >= 32768 ? n - 65536 : n) / 32768;
        }
      }
      buffers[name] = buffer;
      entry.samples = ''; // Decoded once; release the redundant base64 copy.
      decodeTime += Date.now() - began;
      return buffer;
    } catch (error) { buffers[name] = null; return null; }
  }
  function musicPosition() {
    var duration = buffers.bgm && buffers.bgm.duration;
    return duration ? (musicOffset + (music && context ? Math.max(0, context.currentTime - musicStartedAt) : 0)) % duration : 0;
  }
  function stopMusic() {
    musicOffset = musicPosition();
    var old = music; music = null;
    if (old) { try { old.stop(); old.disconnect(); } catch (error) {} }
    if (musicGain) { try { musicGain.disconnect(); } catch (error) {} musicGain = null; }
  }
  function startMusic() {
    if (music || !wanted || !musicEnabled || !supported || !context || context.state !== 'running') return;
    var buffer = getBuffer('bgm'), source = null, gain = null;
    if (!buffer) return;
    try {
      source = context.createBufferSource(); gain = context.createGain();
      source.buffer = buffer; source.loop = true; source.loopStart = 0; source.loopEnd = buffer.duration;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.16, context.currentTime + 0.06);
      source.connect(gain); gain.connect(context.destination);
      source.onended = function () { try { source.disconnect(); gain.disconnect(); } catch (error) {} if (music === source) music = null; };
      source.start(0, musicOffset % buffer.duration);
      music = source; musicGain = gain; musicStartedAt = context.currentTime; musicStarts++;
    } catch (error) { if (source) { try { source.disconnect(); } catch (ignore) {} } if (gain) { try { gain.disconnect(); } catch (ignore) {} } }
  }
  function unlock() {
    wanted = true; var ticket = ++intent;
    if ((!enabled && !musicEnabled) || !supported) return;
    try {
      if (!context) {
        var Constructor = root.AudioContext || root.webkitAudioContext;
        if (!Constructor) { supported = false; return; }
        context = new Constructor();
      }
      // Always issue resume so a quick close can supersede a pending suspend.
      if (typeof context.resume === 'function') quiet(Promise.resolve(context.resume()).then(function () { if (ticket === intent && wanted) startMusic(); }));
      else startMusic();
    } catch (error) { supported = false; }
  }
  function pause() {
    wanted = false; intent++; stopVoices(); stopMusic();
    if (context && typeof context.suspend === 'function') {
      try { quiet(context.suspend()); } catch (error) {}
    }
  }
  function sampled(name, volume, rate, delay) {
    if (!enabled || !supported || !context || context.state !== 'running' || voices.length >= 8) return false;
    var buffer = getBuffer(name), source = null, gain = null;
    if (!buffer) return false;
    try {
      source = context.createBufferSource(); gain = context.createGain(); source.buffer = buffer;
      source.playbackRate.setValueAtTime(rate || 1, context.currentTime);
      gain.gain.setValueAtTime(volume, context.currentTime);
      source.connect(gain); gain.connect(context.destination); voices.push(source);
      source.onended = function () { var i = voices.indexOf(source); if (i !== -1) voices.splice(i, 1); try { source.disconnect(); gain.disconnect(); } catch (error) {} };
      source.start(context.currentTime + (delay || 0)); sampleCount++; lastSample = name; return true;
    } catch (error) {
      var i = voices.indexOf(source); if (i !== -1) voices.splice(i, 1);
      if (source) { try { source.disconnect(); } catch (ignore) {} } if (gain) { try { gain.disconnect(); } catch (ignore) {} }
      return false;
    }
  }
  function note(startHz, endHz, duration, type, delay, volume) {
    if (!enabled || !supported || !context || context.state !== 'running' || voices.length >= 8) return;
    var oscillator, gain;
    try {
      oscillator = context.createOscillator(); gain = context.createGain();
      var start = context.currentTime + (delay || 0);
      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(startHz, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.035, start + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain); gain.connect(context.destination);
      voices.push(oscillator);
      oscillator.onended = function () {
        var index = voices.indexOf(oscillator); if (index !== -1) voices.splice(index, 1);
        try { oscillator.disconnect(); gain.disconnect(); } catch (error) {}
      };
      oscillator.start(start); oscillator.stop(start + duration + 0.015);
    } catch (error) {
      var index = voices.indexOf(oscillator); if (index !== -1) voices.splice(index, 1);
      if (oscillator) { try { oscillator.disconnect(); } catch (ignore) {} }
      if (gain) { try { gain.disconnect(); } catch (ignore) {} }
    }
  }
  function play(event) {
    if (!context || !enabled) return;
    if (event === 'death') stopVoices();
    if (event === 'land') { if (context.currentTime - lastLand <= 0.08) return; lastLand = context.currentTime; }
    var cue = { jump: ['jump', .42], spring: ['jump-high', .48], stomp: ['bump', .42, 1.3],
      land: ['bump', .11, .8], coin: ['coin', .42], gem: ['gem', .45], death: ['hurt', .52],
      trap: ['throw', .25, .8], 'enemy-warning': ['throw', .18, .85], impact: ['bump', .4, .75],
      crumble: ['disappear', .30], fake: ['disappear', .32], switch: ['select', .5], key: ['magic', .48], win: ['magic', .52] }[event];
    if (cue && sampled('sfx_' + cue[0], cue[1], cue[2])) {
      if (event === 'win') sampled('sfx_gem', .35, 1.15, .18);
      return;
    }
    if (event === 'jump') note(260, 530, 0.08, 'sine');
    else if (event === 'stomp') note(190, 560, 0.10, 'triangle');
    else if (event === 'spring') note(210, 1020, 0.16, 'sine');
    else if (event === 'switch') { note(440, 660, 0.10, 'sine'); note(880, 990, 0.10, 'sine', 0.08); }
    else if (event === 'enemy-warning') note(110, 190, 0.06, 'triangle', 0, 0.025);
    else if (event === 'land') note(110, 60, 0.045, 'triangle', 0, 0.025);
    else if (event === 'coin' || event === 'gem') note(820, 1320, 0.09, 'sine');
    else if (event === 'death') { stopVoices(); note(240, 45, 0.20, 'triangle', 0, 0.065); }
    else if (event === 'trap' || event === 'impact') note(95, 52, 0.07, 'triangle', 0, 0.035);
    else if (event === 'key') { note(660, 880, 0.12, 'sine'); note(990, 1320, 0.15, 'sine', 0.10); }
    else if (event === 'win') {
      [523, 659, 784, 1046].forEach(function (hz, index) { note(hz, hz, 0.18, 'sine', index * 0.10, 0.04); });
    }
  }
  root.RageAudio = { configure: configure, unlock: unlock, pause: pause, play: play,
    inspect: function () { return { enabled: enabled, supported: supported, created: !!context, voices: voices.length, state: context ? context.state : 'idle',
      musicEnabled: musicEnabled, musicPlaying: !!music && context.state === 'running', musicPosition: musicPosition(), musicStarts: musicStarts,
      sampleCount: sampleCount, lastSample: lastSample, decoded: Object.keys(buffers).filter(function (name) { return !!buffers[name]; }), decodeMilliseconds: decodeTime }; } };
}(window));
