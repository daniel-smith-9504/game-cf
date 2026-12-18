// 背景音乐：两首，全部现场合成，没有音频文件。
//   calm  平时：慢、松，像深夜在工作台前干活
//   live  上热搜、全网直播的那十几秒：快、四四拍、带一点起哄的劲
// 两首用同一组音（C 大调 / A 小调），切过去不会觉得跑调。
// 用法：const m = makeMusic(ac, 输出节点); m.setMode('calm' | 'live'); m.setDim(true/false); m.setMuted(true/false)

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

// ───────── 平时那首：88 拍，带摇摆 ─────────
const CALM = {
  bpm: 88,
  swing: 0.58,
  bars: 8,
  chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59]], // Fmaj7 Em7 Dm9 Cmaj7
  roots: [41, 40, 38, 36],
  // 每小节的旋律：[第几个十六分音符, 音高, 时值（拍）]
  melody: [
    [[0, 69, 0.7], [3, 72, 0.7], [6, 76, 1], [10, 74, 0.5], [12, 72, 1]],
    [[0, 71, 1], [4, 74, 1], [8, 79, 2]],
    [[0, 69, 0.7], [3, 72, 0.7], [6, 76, 0.5], [8, 77, 0.7], [11, 76, 0.7], [14, 72, 0.5]],
    [[0, 76, 2], [8, 67, 1], [12, 71, 1]],
    [[2, 72, 0.5], [4, 76, 0.7], [7, 81, 2]],
    [[0, 79, 1], [4, 76, 1], [8, 74, 1], [12, 71, 1]],
    [[0, 69, 1], [4, 74, 1], [8, 77, 1], [12, 81, 1]],
    [[0, 79, 2.2], [10, 76, 0.5], [12, 74, 0.5], [14, 72, 0.5]],
  ],
};

// ───────── 直播那首：140 拍，四四拍 ─────────
const LIVE = {
  bpm: 140,
  swing: 0.5,
  bars: 8,
  chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], // Am F C G
  roots: [45, 41, 36, 43],
  melody: [
    [[0, 76, 0.5], [3, 76, 0.5], [6, 79, 0.5], [8, 81, 1.6]],
    [[0, 81, 0.5], [3, 79, 0.5], [6, 76, 0.5], [8, 77, 1.6]],
    [[0, 76, 0.5], [3, 79, 0.5], [6, 84, 0.5], [8, 79, 1.2], [14, 76, 0.4]],
    [[0, 74, 0.5], [3, 76, 0.5], [6, 79, 0.5], [8, 83, 0.9], [12, 86, 0.9]],
  ],
  arp: [0, 1, 2, 3, 2, 1, 3, 2],
  stabs: [0, 3, 6, 10, 12],
};

export function makeMusic(ac, out) {
  // 总线：音量 → 低通（进商店时闷一点）→ 压缩 → 输出
  const bus = ac.createGain();
  bus.gain.value = 0.85;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 18000;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  bus.connect(lp).connect(comp).connect(out);

  const noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  // ───────── 乐器 ─────────
  function voice(dest, t, type, freq, dur, peak, o = {}) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (o.detune) osc.detune.value = o.detune;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack ?? 0.006));
    if (o.hold) g.gain.setValueAtTime(peak, t + dur * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (o.cut) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = o.q ?? 1;
      f.frequency.setValueAtTime(o.cut, t);
      if (o.cutEnd) f.frequency.exponentialRampToValueAtTime(o.cutEnd, t + dur);
      osc.connect(f);
      node = f;
    }
    node.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  function hiss(dest, t, type, f0, f1, dur, peak, q = 0.8) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }
  function kick(dest, t, vol, punch = 150) {
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(punch, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.3);
  }
  const hat = (dest, t, vol, open) => hiss(dest, t, 'highpass', 7500, 7500, open ? 0.2 : 0.04, vol);
  function snare(dest, t, vol) {
    hiss(dest, t, 'bandpass', 1900, 1500, 0.14, vol, 0.7);
    voice(dest, t, 'triangle', 190, 0.09, vol * 0.6);
  }
  function clap(dest, t, vol) {
    for (const d of [0, 0.012, 0.026]) hiss(dest, t + d, 'bandpass', 1300, 1100, 0.1, vol, 1.2);
  }
  const rim = (dest, t, vol) => {
    voice(dest, t, 'triangle', 820, 0.035, vol);
    hiss(dest, t, 'highpass', 3000, 3000, 0.02, vol * 0.5);
  };

  // ───────── 两条轨 ─────────
  function makeTrack(def, play) {
    const gain = ac.createGain(); // 这首歌整体的音量（切歌时渐入渐出）
    gain.gain.value = 0;
    gain.connect(bus);
    const pump = ac.createGain(); // 被底鼓“压”一下的那一组（贝斯、和弦）
    pump.connect(gain);
    // 回声：三个十六分音符之后回来一下，旋律才不干
    const send = ac.createGain();
    const delay = ac.createDelay(1);
    delay.delayTime.value = (60 / def.bpm / 4) * 3;
    const fb = ac.createGain();
    fb.gain.value = 0.32;
    const wet = ac.createGain();
    wet.gain.value = 0.3;
    send.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(gain);
    return { def, play, gain, pump, send, step: 0, next: 0, on: false, want: false, offAt: 0, loops: 0 };
  }

  const calm = makeTrack(CALM, (tr, step, t) => {
    const d = tr.def, beat = 60 / d.bpm;
    const bar = Math.floor(step / 16) % d.bars, s = step % 16, c = bar % 4;
    const dry = tr.gain;
    // 鼓：松松垮垮的
    if (s === 0 || s === 10 || (s === 7 && bar % 2)) kick(dry, t, s === 0 ? 0.5 : 0.36, 120);
    if (s === 4 || s === 12) {
      rim(dry, t, 0.13);
      hiss(dry, t, 'bandpass', 1700, 1400, 0.12, 0.07, 0.6);
    }
    if (s % 2 === 0) hat(dry, t, s % 4 === 2 ? 0.05 : 0.028);
    else if (s === 15 || (s === 7 && c === 3)) hat(dry, t, 0.018);
    if (s === 14 && c === 3) hat(dry, t, 0.045, true);
    // 贝斯：又圆又软
    const root = d.roots[c];
    const bass = (m, len, v) => {
      voice(dry, t, 'sine', mtof(m), beat * len, v, { hold: 0.5 });
      voice(dry, t, 'triangle', mtof(m), beat * len * 0.7, v * 0.35, { cut: 500 });
    };
    if (s === 0) bass(root, 1.5, 0.3);
    if (s === 6) bass(root, 0.6, 0.22);
    if (s === 10) bass(root + 7, 0.8, 0.22);
    if (s === 14 && bar % 2) bass(root + 12, 0.4, 0.18);
    // 电钢：小节头上一个长和弦，后半拍再轻轻带一下
    const keys = (notes, len, v) =>
      notes.forEach((m, i) => {
        const tt = t + i * 0.014; // 一个音一个音扫下去
        voice(dry, tt, 'sine', mtof(m), beat * len, v, { attack: 0.01 });
        voice(dry, tt, 'triangle', mtof(m) * 2, beat * len * 0.35, v * 0.22, { detune: 5 });
        voice(tr.send, tt, 'sine', mtof(m), 0.12, v * 0.4);
      });
    if (s === 0) keys(d.chords[c], 2.6, 0.075);
    if (s === 7) keys(d.chords[c].slice(1), 1.2, 0.05);
    // 旋律：像有人随手哼
    for (const [at, m, len] of d.melody[bar]) {
      if (at !== s) continue;
      voice(dry, t, 'triangle', mtof(m), beat * len, 0.085, { attack: 0.012, cut: 2600, cutEnd: 1200 });
      voice(dry, t, 'sine', mtof(m) * 2, beat * len * 0.5, 0.016);
      voice(tr.send, t, 'triangle', mtof(m), 0.15, 0.05, { cut: 2200 });
    }
  });

  const live = makeTrack(LIVE, (tr, step, t) => {
    const d = tr.def, beat = 60 / d.bpm, s16 = beat / 4;
    const bar = Math.floor(step / 16) % d.bars, s = step % 16, c = bar % 4;
    const dry = tr.gain, pump = tr.pump;
    const fill = bar === d.bars - 1 && s >= 8; // 每八小节收尾：小军鼓滚奏，推进下一轮
    // 一上来先砸一下：低频一声 + 一片镲
    if (step === 0) {
      hiss(dry, t, 'highpass', 5000, 3000, 1.6, 0.16);
      voice(dry, t, 'sine', 90, 0.9, 0.5, { hold: 0.2 });
    }
    // 鼓
    if (s % 4 === 0) {
      kick(dry, t, 0.62);
      // 底鼓一响，贝斯与和弦让一下，再弹回来：那种一抽一抽的劲
      pump.gain.cancelScheduledValues(t);
      pump.gain.setValueAtTime(0.32, t);
      pump.gain.linearRampToValueAtTime(1, t + beat * 0.55);
    }
    if (s === 4 || s === 12) clap(dry, t, 0.2);
    if (s % 4 === 2) hat(dry, t, 0.085, true);
    else if (s % 2 === 1) hat(dry, t, 0.03);
    if (fill) {
      snare(dry, t, 0.1 + (s - 8) * 0.012);
      if (s >= 12) snare(dry, t + s16 / 2, 0.1 + (s - 8) * 0.012);
    }
    if (bar === d.bars - 1 && s === 0) hiss(dry, t, 'bandpass', 500, 7000, beat * 4, 0.07, 0.9); // 往上扫的噪声
    if (bar === 0 && s === 0 && step > 0) hiss(dry, t, 'highpass', 5000, 3500, 1.2, 0.11);
    // 贝斯：反拍上顶
    const root = d.roots[c];
    const bass = (m, len, v) => {
      voice(pump, t, 'sawtooth', mtof(m), len, v, { cut: 900, cutEnd: 220, q: 4 });
      voice(pump, t, 'sine', mtof(m), len, v * 0.9);
    };
    if (s % 4 === 2) bass(root - 12, s16 * 1.7, 0.2);
    if (s % 4 === 3) bass(root, s16 * 0.9, 0.13);
    // 和弦：切分的短促一下
    if (d.stabs.includes(s) && !fill) {
      for (const m of d.chords[c]) {
        voice(pump, t, 'sawtooth', mtof(m + 12), s16 * 1.5, 0.04, { cut: 3200, cutEnd: 700, detune: -7 });
        voice(pump, t, 'sawtooth', mtof(m + 12), s16 * 1.5, 0.04, { cut: 3200, cutEnd: 700, detune: 7 });
      }
    }
    // 琶音：十六分音符一直跑，后四小节高八度
    const tones = [...d.chords[c], d.chords[c][0] + 12];
    const am = tones[d.arp[s % 8]] + 12 + (bar >= 4 ? 12 : 0);
    voice(dry, t, 'square', mtof(am), s16 * 1.1, 0.026, { cut: 2800, cutEnd: 900 });
    if (s % 2 === 0) voice(tr.send, t, 'square', mtof(am), s16, 0.02, { cut: 2400 });
    // 主旋律：一句能跟着喊的
    for (const [at, m, len] of d.melody[c]) {
      if (at !== s) continue;
      for (const det of [-8, 8]) voice(dry, t, 'sawtooth', mtof(m), beat * len, 0.045, { attack: 0.01, hold: 0.6, cut: 4200, cutEnd: 1800, detune: det });
      voice(dry, t, 'square', mtof(m - 12), beat * len, 0.022, { cut: 1500 });
      voice(tr.send, t, 'sawtooth', mtof(m), 0.14, 0.03, { cut: 3000 });
    }
  });

  const tracks = { calm, live };
  let mode = 'off', muted = false, dim = false;

  /** 把每条在响的轨排到 until 这个时刻为止。 */
  function advance(until) {
    for (const tr of Object.values(tracks)) {
      if (!tr.on) continue;
      if (!tr.want && ac.currentTime > tr.offAt) {
        tr.on = false;
        continue;
      }
      const s16 = 60 / tr.def.bpm / 4;
      while (tr.next < until) {
        tr.play(tr, tr.step, tr.next);
        tr.next += (tr.step % 2 === 0 ? tr.def.swing : 1 - tr.def.swing) * 2 * s16;
        tr.step++;
      }
    }
  }

  function setMode(m) {
    if (m === mode) return;
    mode = m;
    const now = ac.currentTime;
    for (const [name, tr] of Object.entries(tracks)) {
      const g = tr.gain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      if (name === m) {
        tr.want = tr.on = true;
        tr.step = 0;
        tr.next = now + 0.06;
        g.linearRampToValueAtTime(name === 'live' ? 1.3 : 1, now + (name === 'live' ? 0.05 : 1.4)); // 直播那首直接砸进来，平时那首慢慢回来
      } else {
        tr.want = false;
        const fade = name === 'live' ? 1.0 : 0.25;
        g.linearRampToValueAtTime(0, now + fade);
        tr.offAt = now + fade;
      }
    }
  }

  function applyBus() {
    const now = ac.currentTime;
    bus.gain.setTargetAtTime(muted ? 0 : dim ? 0.55 : 0.85, now, 0.08);
    lp.frequency.setTargetAtTime(dim ? 1100 : 18000, now, 0.15);
  }
  /** 进商店、标题画面时：闷一点、轻一点，像隔着一扇门。 */
  function setDim(b) {
    if (b === dim) return;
    dim = b;
    applyBus();
  }
  function setMuted(b) {
    if (b === muted) return;
    muted = b;
    applyBus();
  }

  const timer = typeof setInterval === 'function' && !ac.startRendering ? setInterval(() => advance(ac.currentTime + 0.25), 60) : null;

  return {
    setMode, setDim, setMuted, advance,
    get mode() { return mode; },
    stop() { if (timer) clearInterval(timer); },
  };
}
