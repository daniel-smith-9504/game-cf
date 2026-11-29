"use strict";

const echoAudio = (() => {
  let context, master, room, noise;
  let nextBeat = 0;
  let scene = 0;
  let audible = false;

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      master = context.createGain();
      room = context.createGain();
      master.gain.value = 0;
      room.gain.value = 0;
      master.connect(context.destination);
      room.connect(master);

      const count = context.sampleRate * 2;
      noise = context.createBuffer(1, count, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < count; i++) samples[i] = Math.random() * 2 - 1;
      for (const pitch of [47, 61.5]) {
        const hum = context.createOscillator();
        hum.frequency.value = pitch;
        hum.type = "sine";
        hum.connect(room);
        hum.start();
      }
    }
    if (context.state !== "running") return context.resume().catch(() => {});
  }

  function mix(enabled, level) {
    if (!context) return;
    const at = context.currentTime;
    if (enabled !== audible) {
      master.gain.setTargetAtTime(enabled ? .68 : 0, at, .045);
      audible = enabled;
    }
    if (level !== scene) {
      room.gain.setTargetAtTime([0, .021, .031, .038][level], at, .16);
      nextBeat = at + .22;
      scene = level;
    }
  }

  function envelope(at, rise, duration, volume, pan = 0) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + rise);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    if (pan && context.createStereoPanner) {
      const stereo = context.createStereoPanner();
      stereo.pan.value = pan;
      gain.connect(stereo).connect(master);
    } else gain.connect(master);
    return gain;
  }

  function tone(at, from, to, duration, volume, type = "sine", rise = .03) {
    const node = context.createOscillator();
    const gain = envelope(at, rise, duration, volume);
    node.type = type;
    node.frequency.setValueAtTime(from, at);
    node.frequency.exponentialRampToValueAtTime(to, at + duration);
    node.connect(gain);
    node.start(at);
    node.stop(at + duration);
  }

  function hiss(at, frequency, duration, volume, pan, rise = .06) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = envelope(at, rise, duration, volume, pan);
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = .68;
    source.connect(filter).connect(gain);
    source.start(at, Math.random() * .4, duration);
  }

  function update() {
    if (context?.state !== "running" || scene === 0 || context.currentTime < nextBeat) return;
    const at = context.currentTime + .015;
    if (scene >= 2) {
      tone(at, 94, 49, .25, .20, "triangle", .018);
      tone(at + .22, 77, 44, .28, .135, "triangle", .022);
    }
    hiss(at + .07, scene === 3 ? 1140 : 550, scene === 1 ? .72 : 1.2,
      scene === 3 ? .23 : .12, Math.random() < .5 ? -.59 : .59, .19);
    nextBeat = at + [0, 3.6, 2.2, 1.42][scene] + Math.random() * .35;
  }

  function play(kind) {
    if (context?.state !== "running") return;
    const at = context.currentTime + .015;
    switch (kind) {
      case "alert":
        hiss(at, 1420, .27, .47, -.38, .015);
        tone(at, 632, 72, .4, .12, "triangle");
        break;
      case "rewind":
        hiss(at, 970, 1.25, .41, .5, .18);
        tone(at, 99, 237, 1.18, .10, "triangle", .43);
        tone(at + .18, 135, 281, .98, .06, "sine", .28);
        break;
      case "error":
        hiss(at, 590, .9, .48, 0, .024);
        tone(at, 202, 35, .88, .17, "triangle");
        break;
      default: {
        const notes = { signin: [164, 247, 354], zip: [415, 622, 831], egg: [467, 622, 698], test: [523] }[kind];
        notes?.forEach((hz, index) => tone(at + index * .094, hz, hz, .28, .073));
      }
    }
  }

  return { init, mix, update, play };
})();

const echoFeed = (() => {
  const field = document.getElementById("echo-feed");
  const messages = [
    ["还有一条没撤回。", "原话呢？", "这条记录刚被打开。"],
    ["你把声音关掉了。", "你听过前半段吗？", "谁在用你的名字发消息？", "这句是谁先说的？"],
    ["播放次数还在增加。", "删掉以后，他们又传了一次。", "你还在屏幕前。", "转发来源 · 本机", "看见了吗？光标刚刚动了。"]
  ];
  let level = 0, next = 0, count = 0;

  return (severity, elapsed) => {
    if (level !== severity) {
      field.replaceChildren();
      level = severity;
      next = elapsed + .32;
      count = 0;
    }
    if (!level || elapsed < next) return;
    for (const line of [...field.children]) {
      if (Number(line.dataset.expires) <= elapsed) line.remove();
    }
    const lines = messages[level - 1];
    const row = document.createElement("span");
    row.className = "echo-line";
    row.textContent = lines[count % lines.length];
    row.dataset.expires = String(elapsed + 7);
    row.style.setProperty("--echo-lane", [12, 68, 26, 79][count % 4] + "%");
    row.style.setProperty("--echo-time", [6.4, 5.2, 4.8][level - 1] + "s");
    field.append(row);
    next = elapsed + [0, 5.7, 3.3, 2.05][level];
    count++;
  };
})();
