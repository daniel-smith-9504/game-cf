/* OSSim · Ubuntu —— 音频引擎（WebAudio 程序化合成）
   给“音乐”“视频”和提示音用：根据种子生成可播放、可暂停、可跳转的乐曲；受系统音量/静音控制。
   NS.audio.init(S)                      绑定系统音量
   NS.audio.song(seed, { kind:'music'|'ambient' }) → { duration, play(at), pause(), seek(t), get time, get playing, onend, destroy() }
   NS.audio.beep(kind)                    提示音 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const A = NS.audio = {};
  let ac = null, master = null, pan = null, S0 = null;
  function ctx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C();
      master = ac.createGain();
      pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
      if (pan) { master.connect(pan); pan.connect(ac.destination); } else master.connect(ac.destination);
      applyVol();
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function applyVol() {
    if (!S0) return;
    if (master) master.gain.value = S0.set.mute ? 0 : Math.pow(S0.set.volume, 1.6);
    if (pan) pan.pan.value = Math.max(-1, Math.min(1, ((S0.set.balance != null ? S0.set.balance : .5) - .5) * 2));
  }
  A.init = function (S) {
    S0 = S;
    const offs = [S.on('set:volume', applyVol), S.on('set:mute', applyVol), S.on('set:balance', applyVol)];
    S.ctx.cleanup(() => { offs.forEach(f => f()); A.stopAll(); });
  };
  const players = new Set();
  A.stopAll = () => players.forEach(p => p.pause());

  const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 3, 7, 8]];
  const PROGS = [[0, 5, 3, 4], [0, 3, 4, 3], [5, 3, 0, 4], [0, 4, 5, 3]];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  A.song = function (seed, o) {
    o = o || {};
    const r = OSSim.u.rng(seed * 9301 + 49297);
    const ambient = o.kind === 'ambient';
    const bpm = ambient ? 60 + Math.floor(r() * 16) : 82 + Math.floor(r() * 40);
    const beat = 60 / bpm, bar = beat * 4;
    const bars = o.bars || (ambient ? 40 : 48 + Math.floor(r() * 24));
    const root = 48 + Math.floor(r() * 7);
    const prog = PROGS[Math.floor(r() * PROGS.length)];
    const scale = SCALES[Math.floor(r() * SCALES.length)];
    const melody = [];       // 预生成旋律：每拍一个音（或休止）
    let deg = 2;
    for (let i = 0; i < bars * 4; i++) { deg = Math.max(0, Math.min(9, deg + Math.floor(r() * 5) - 2)); melody.push(r() < (ambient ? .55 : .22) ? null : deg); }
    const duration = bars * bar;
    let pos = 0, startAt = 0, playing = false, timer = null, nextBeat = 0, out = null, vol = o.volume != null ? o.volume : .9;
    const live = [];
    const p = {
      duration, onend: null,
      get playing() { return playing; },
      get time() { return playing && ac ? Math.min(duration, pos + (ac.currentTime - startAt)) : pos; },
      play(at) {
        const c = ctx(); if (!c) return false;
        if (at != null) pos = Math.max(0, Math.min(duration - .05, at));
        if (playing) return true;
        out = c.createGain(); out.gain.value = vol; out.connect(master);
        startAt = c.currentTime + .05; playing = true;
        nextBeat = Math.ceil(pos / beat - 1e-6);
        players.add(p);
        timer = setInterval(tick, 60); tick();
        return true;
      },
      pause() { if (!playing) return; pos = p.time; playing = false; clearInterval(timer); stopLive(); players.delete(p); },
      seek(t) { const was = playing; p.pause(); pos = Math.max(0, Math.min(duration - .05, t)); if (was) p.play(); },
      setVolume(v) { vol = v; if (out) out.gain.value = v; },
      destroy() { p.pause(); }
    };
    function stopLive() {
      const c = ac, t = c ? c.currentTime : 0;
      if (out) { try { out.gain.setTargetAtTime(0, t, .03); } catch (e) {} const o2 = out; setTimeout(() => { try { o2.disconnect(); } catch (e) {} }, 300); out = null; }
      live.splice(0).forEach(n => { try { n.stop(t + .1); } catch (e) {} });
    }
    function tone(freq, t, len, type, vol, attack, cutoff) {
      const c = ac, osc = c.createOscillator(), g = c.createGain();
      osc.type = type; osc.frequency.value = freq;
      let node = osc;
      if (cutoff) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; osc.connect(f); node = f; }
      node.connect(g); g.connect(out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + len * .7, len * .25 + .02);
      osc.start(t); osc.stop(t + len + .5);
      live.push(osc); osc.onended = () => { const i = live.indexOf(osc); if (i >= 0) live.splice(i, 1); };
    }
    function noise(t, len, vol, hp) {
      const c = ac, buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); g.connect(out);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      s.start(t); live.push(s);
    }
    function kick(t) {
      const c = ac, osc = c.createOscillator(), g = c.createGain();
      osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(42, t + .25);
      g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + .4); live.push(osc);
    }
    function tick() {
      if (!playing) return;
      const c = ac, now = c.currentTime;
      const songNow = pos + (now - startAt);
      if (songNow >= duration) { p.pause(); pos = 0; p.onend && p.onend(); return; }
      while (nextBeat * beat < songNow + .35 && nextBeat < bars * 4) {
        const bt = nextBeat * beat, t = startAt + (bt - pos);
        if (t >= now - .02) {
          const b = nextBeat % 4, barI = Math.floor(nextBeat / 4), chordDeg = prog[barI % 4];
          const chordRoot = root + MAJOR[chordDeg % 7];
          if (b === 0) {
            [0, 4, 7].forEach(iv => tone(hz(chordRoot + 12 + iv + (iv === 4 && [1, 2, 5].includes(chordDeg) ? -1 : 0)), t, bar * .95, 'triangle', ambient ? .07 : .045, ambient ? .8 : .04, 1800));
            tone(hz(chordRoot - 12), t, bar * .9, 'sine', ambient ? .12 : .16, .02);
          }
          if (!ambient) {
            if (b === 0 || b === 2) kick(t);
            if (b === 1 || b === 3) noise(t, .18, .12, 1500);
            noise(t + beat / 2, .05, .05, 6000);
            if (b === 2 && barI % 2) tone(hz(chordRoot - 12 + 7), t, beat * .8, 'sine', .12, .01);
          }
          const m = melody[nextBeat];
          if (m != null && barI >= (ambient ? 2 : 4)) {
            const oct = Math.floor(m / 5), note = root + 24 + scale[m % 5] + oct * 12;
            tone(hz(note), t, beat * (ambient ? 1.8 : .85), ambient ? 'sine' : 'square', ambient ? .05 : .035, .015, ambient ? 1200 : 2600);
          }
        }
        nextBeat++;
      }
    }
    return p;
  };

  /* 测试扬声器：左声道、右声道依次播放（不受平衡影响，直接接到输出） */
  A.testSpeakers = function () {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    [-1, 1].forEach((side, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = i ? 660 : 523;
      g.gain.setValueAtTime(0, t + i * .9); g.gain.linearRampToValueAtTime(.2 * (S0 && S0.set.mute ? 0 : 1) * (S0 ? Math.pow(S0.set.volume, 1.6) * 1.6 : 1), t + i * .9 + .03); g.gain.linearRampToValueAtTime(0, t + i * .9 + .7);
      let node = g;
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = side; g.connect(p); node = p; }
      o.connect(g); node.connect(c.destination); o.start(t + i * .9); o.stop(t + i * .9 + .75);
    });
    return 1.7;
  };
  /* 系统事件声音（截图快门、通知）：受“系统事件声音”开关控制 */
  A.event = function (kind) {
    if (!S0 || S0.set.eventSounds === false) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    if (kind === 'shutter') {
      const len = .12, buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * (i < d.length * .4 || i > d.length * .5 ? 1 : .2);
      const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = .5;
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
    } else A.beep('水滴', .12);
  };
  A.beep = function (kind, gain) {
    const c = ctx(); if (!c) return;
    if (kind == null && S0) kind = S0.set.alertSound || '默认';
    const g = c.createGain(); g.connect(master);
    if (gain != null) g.gain.value = gain / .25;
    const t = c.currentTime;
    const notes = { 默认: [[880, 0, .12], [660, .1, .18]], 点击: [[1500, 0, .05]], 弦乐: [[523, 0, .4], [659, .05, .4], [784, .1, .45]], 水滴: [[1200, 0, .08], [1800, .05, .1]] }[kind] || [[880, 0, .15]];
    notes.forEach(n => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = kind === '弦乐' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(n[0], t + n[1]);
      if (kind === '水滴') o.frequency.exponentialRampToValueAtTime(n[0] * 1.6, t + n[1] + n[2]);
      og.gain.setValueAtTime(0, t + n[1]); og.gain.linearRampToValueAtTime(.25, t + n[1] + .01); og.gain.exponentialRampToValueAtTime(.001, t + n[1] + n[2]);
      o.connect(og); og.connect(g); o.start(t + n[1]); o.stop(t + n[1] + n[2] + .05);
    });
  };
  A.fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + OSSim.u.pad(s % 60); };
  A.hash = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
})();
