// 有上限的视觉对象与限流音效，避免分裂弹和召唤物多时无限累积。
window.createBattleEffects = function ({ sound }) {
  let sparks = [], rings = [], labels = [], slashes = [], shake = 0, clock = 0, flash = 0, hitstop = 0;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  let audioBus = null, audioOwner = null, voices = 0;
  const lastSound = new Map();
  const cap = () => { if (sparks.length > 480) sparks.splice(0, sparks.length - 480); if (rings.length > 60) rings.splice(0, rings.length - 60); if (labels.length > 36) labels.splice(0, labels.length - 36); if (slashes.length > 48) slashes.splice(0, slashes.length - 48); };
  function burst(x, y, color, count = 11) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, speed = 70 + Math.random() * 200;
      sparks.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, life: .2 + Math.random() * .3, color, r: 1.5 + Math.random() * 2.5 });
    }
    cap();
  }
  function ring(x, y, color, size = 45, life = .32) { rings.push({ x, y, color, size, life, age: 0 }); cap(); }
  function label(x, y, text, color, big = false) { labels.push({ x: x + (Math.random() - .5) * 14, y, text, color, big, age: 0, life: big ? .85 : .65 }); cap(); }
  function impact(f, amount, source) {
    const kind = (source?.owner || source)?.type.ability?.kind;
    const heavy = amount >= 8, tiny = amount < 1;
    const color = ({ electric: "#7dffc3", frost: "#b6efff", stances: "#ffe09e", vampire: "#ff92ba", fruit: "#d5f787", guards: "#e0e7ff", train: "#a8d8ff" })[kind] || (heavy ? "#ffd69a" : "#fff0bc");
    const recent = labels.find(p => p.target === f && p.age < .14);
    if (recent && amount < 4) {
      recent.amount += amount; recent.text = `−${Number(recent.amount.toFixed(1))}`;
    } else {
      label(f.x, f.y - f.type.radius - 6, `−${Number(amount.toFixed(1))}`, color, heavy);
      Object.assign(labels[labels.length - 1], { target: f, amount });
    }
    // Hundred-pea volleys share a brief impact window, rather than covering the arena in flashes.
    if (clock >= (f.nextImpactVisual || 0)) {
      f.nextImpactVisual = clock + (tiny ? .075 : .035);
      burst(f.x, f.y, color, heavy ? 20 : tiny ? 3 : 8);
      ring(f.x, f.y, color, heavy ? 78 : tiny ? 18 : 36, heavy ? .38 : .24);
      const angle = source ? Math.atan2(f.y - source.y, f.x - source.x) : clock * 7;
      slashes.push({ x:f.x, y:f.y, color, angle:angle + Math.PI / 3, kind, age:0, life:heavy ? .22 : .15, size:heavy ? 46 : 25 });
      if (kind === "frost") for (const p of sparks.slice(-8)) { p.shard = true; p.r *= 1.7; }
      shake = Math.max(shake, heavy ? 4.8 : Math.min(2.4, amount * .22));
      if (heavy) { flash = Math.max(flash, .07); hitstop = Math.max(hitstop, .028); }
    }
    sound?.(heavy ? "heavyHit" : "impact");
    if (f.hp <= 0) { burst(f.x, f.y, f.type.color, 32); ring(f.x, f.y, "#fff2d0", 115, .55); label(f.x, f.y - 38, "击破！", "#ffe19e", true); sound?.("defeat"); }
  }
  function heal(f, amount) { ring(f.x, f.y, "#a1f2b1", 52, .45); label(f.x, f.y - f.type.radius, `+${Number(amount.toFixed(1))}`, "#b9ffd0"); }
  function guard(f) { ring(f.x, f.y, "#b4dfff", 58); label(f.x, f.y - f.type.radius, "格挡", "#c6e9ff"); sound?.("guard"); }
  function cast(f, text) {
    ring(f.x, f.y, f.type.color, 68, .42);
    Object.assign(rings[rings.length - 1], { cast:true, phase:clock });
    label(f.x, f.y - f.type.radius - 24, text, f.type.color);
  }
  function wall(x, y, color) { burst(x, y, color, 4); sound?.("ricochet"); }
  function finish(winner) { if (winner) { burst(winner.x, winner.y, winner.type.color, 48); ring(winner.x, winner.y, "#ffdd96", 160, .8); } sound?.("victory"); }
  function reset() { sparks = []; rings = []; labels = []; slashes = []; shake = 0; flash = 0; hitstop = 0; lastSound.clear(); }
  function update(dt) {
    clock += dt; shake = Math.max(0, shake - dt * 24); flash = Math.max(0, flash - dt * .65);
    for (const p of sparks) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 3); p.vy = p.vy * Math.exp(-dt * 3) + dt * 70; }
    for (const p of rings) p.age += dt;
    for (const p of labels) { p.age += dt; p.y -= dt * (p.big ? 48 : 36); }
    for (const p of slashes) p.age += dt;
    sparks = sparks.filter(p => p.age < p.life); rings = rings.filter(p => p.age < p.life); labels = labels.filter(p => p.age < p.life); slashes = slashes.filter(p => p.age < p.life);
    cap();
  }
  function draw(ctx) {
    ctx.save();
    if (flash && !reducedMotion) { ctx.globalAlpha = flash; ctx.fillStyle = "#e5f5ff"; ctx.fillRect(0, 0, ctx.canvas?.width || 720, ctx.canvas?.height || 720); }
    for (const p of rings) {
      const t = p.age / p.life, radius = 8 + p.size * (1 - (1-t)*(1-t));
      ctx.globalAlpha = (1 - t) * .8; ctx.strokeStyle = p.color; ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.stroke();
      if (p.cast) for (let i=0;i<6;i++) { const a=p.phase + i*Math.PI/3 + t; ctx.beginPath(); ctx.arc(p.x,p.y,radius*.75,a,a+.32); ctx.stroke(); }
    }
    ctx.lineCap = "round";
    for (const p of sparks) {
      ctx.globalAlpha = 1 - p.age / p.life; ctx.strokeStyle = p.color; ctx.lineWidth = p.r;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.stroke();
      if (p.shard) { ctx.fillStyle = "#e9fcff"; ctx.beginPath(); ctx.moveTo(p.x,p.y-p.r*1.8); ctx.lineTo(p.x+p.r,p.y); ctx.lineTo(p.x,p.y+p.r*1.8); ctx.lineTo(p.x-p.r,p.y); ctx.closePath(); ctx.fill(); }
    }
    for (const p of slashes) {
      const t=p.age/p.life, size=p.size*(.65+t), dx=Math.cos(p.angle),dy=Math.sin(p.angle);
      ctx.globalAlpha=(1-t)*.9; ctx.lineWidth=5*(1-t)+1; ctx.strokeStyle=p.color;
      ctx.beginPath(); ctx.moveTo(p.x-dx*size,p.y-dy*size);
      if (p.kind === "electric") {
        for(let i=1;i<7;i++) {const u=i/6,zig=i%2?9:-9;ctx.lineTo(p.x+dx*size*(u*2-1)-dy*zig,p.y+dy*size*(u*2-1)+dx*zig);}
      } else ctx.quadraticCurveTo(p.x-dy*size*.4,p.y+dx*size*.4,p.x+dx*size,p.y+dy*size);
      ctx.stroke(); ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.lineJoin = "round";
    for (const p of labels) { ctx.globalAlpha = Math.min(1, (p.life - p.age) * 5); const pop = 1 + Math.max(0,1-p.age/.1)*.24; ctx.font = `900 ${(p.big ? 27 : 17)*pop}px sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = "#091220"; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y); }
    ctx.restore();
  }
  function play(kind, context) {
    if (!context || context.state !== "running") return;
    const now = context.currentTime, gap = ["ricochet", "impact", "milkHit", "voiceTick", "drainTick", "electricHit"].includes(kind) ? .09 : .045;
    if (now - (lastSound.get(kind) ?? -10) < gap || voices >= 28) return;
    lastSound.set(kind, now);
    try {
      if (audioOwner !== context) {
        audioOwner = context; audioBus = context.createGain(); audioBus.gain.value = .55;
        const limiter = context.createDynamicsCompressor(); limiter.threshold.value = -18; limiter.ratio.value = 8;
        audioBus.connect(limiter).connect(context.destination);
      }
      const layers = {
        start: [["sine", 420, 680, .22, .09], ["triangle", 840, 1260, .18, .04]],
        impact: [["triangle", 190, 55, .11, .12], ["noise", 2600, 300, .065, .055]],
        heavyHit: [["sine", 105, 32, .26, .19], ["noise", 3300, 160, .14, .1]],
        hit: [["triangle", 220, 70, .1, .065]],
        ricochet: [["sine", 610, 350, .055, .035]], bounce: [["sine", 310, 100, .09, .065]],
        heal: [["sine", 650, 1000, .2, .07], ["sine", 980, 1450, .25, .035]],
        spawn: [["triangle", 300, 720, .25, .07]], milk: [["sine", 570, 970, .11, .065]],
        milkHit: [["sine", 420, 160, .08, .04]], split: [["triangle", 950, 480, .1, .045]],
        build: [["triangle", 220, 90, .12, .08], ["noise", 800, 250, .07, .05]],
        rail: [["square", 230, 390, .16, .025]], train: [["sawtooth", 130, 60, .4, .04], ["sine", 360, 210, .32, .05]],
        trainHit: [["sine", 90, 30, .28, .14], ["noise", 2000, 100, .19, .07]],
        voice: [["triangle", 560, 300, .2, .05]], voiceTick: [["sine", 520, 240, .07, .04]],
        drain: [["sawtooth", 230, 100, .22, .035]], drainTick: [["sine", 300, 170, .08, .04]],
        frost: [["sine", 850, 1450, .25, .065], ["noise", 5000, 1800, .2, .025]],
        iceBolt: [["triangle", 1450, 700, .12, .045]], iceHit: [["noise", 5500, 900, .15, .055], ["sine", 1700, 700, .1, .04]],
        guard: [["triangle", 800, 500, .18, .045], ["sine", 1240, 850, .15, .03]],
        blade: [["noise", 1800, 5200, .18, .055]], bladeHit: [["triangle", 1300, 600, .09, .04]],
        electric: [["square", 1400, 480, .1, .025], ["noise", 6400, 2200, .08, .04]],
        electricStorm: [["sawtooth", 240, 1200, .28, .035], ["noise", 7000, 600, .25, .05]],
        electricHit: [["square", 1700, 380, .07, .023], ["noise", 6500, 1400, .065, .035]],
        charge: [["triangle", 180, 620, .24, .06], ["noise", 800, 3600, .16, .04]],
        spit: [["sine", 520, 130, .11, .065]], fruit: [["sine", 720, 380, .13, .05]],
        defeat: [["triangle", 600, 90, .3, .06]], victory: [["sine", 520, 1040, .45, .08], ["triangle", 780, 1560, .4, .035]]
      }[kind] || [["sine", 440, 220, .1, .04]];
      for (const [type, from, to, duration, volume] of layers) {
        if (voices >= 28) break;
        const gain = context.createGain(); gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(volume, now + .006); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
        let source, filter = null;
        if (type === "noise") {
          source = context.createBufferSource(); const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
          const data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          source.buffer = buffer; filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.setValueAtTime(from, now); filter.frequency.exponentialRampToValueAtTime(to, now + duration); source.connect(filter).connect(gain);
        } else { source = context.createOscillator(); source.type = type; source.frequency.setValueAtTime(from, now); source.frequency.exponentialRampToValueAtTime(to, now + duration); source.connect(gain); }
        gain.connect(audioBus); voices++; source.onended = () => { voices--; source.disconnect(); gain.disconnect(); filter?.disconnect(); };
        source.start(now); source.stop(now + duration + .015);
      }
    } catch (_) { /* 音频不可用时仍可正常游戏。 */ }
  }
  return { burst, impact, heal, guard, cast, wall, finish, reset, update, draw, play,
    consumeHitstop(dt) { if(reducedMotion) {hitstop=0;return 0;}const held=Math.min(dt,hitstop);hitstop-=held;return held; },
    offset: () => shake && !reducedMotion ? ({ x: Math.sin(clock * 119) * shake, y: Math.cos(clock * 97) * shake * .65 }) : ({ x: 0, y: 0 }),
    counts: () => ({ sparks: sparks.length, rings: rings.length, labels: labels.length, slashes: slashes.length, voices }) };
};

window.drawProjectileTrail = function (ctx, p, color, size = 7) {
  const speed = Math.hypot(p.vx || 0, p.vy || 0);
  if (speed < 1) return;
  const length = Math.min(46, speed * .085), dx = p.vx / speed, dy = p.vy / speed;
  ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = color;
  for (const [width, alpha, fraction] of [[size * 1.6, .12, 1], [size * .7, .35, .7], [2, .8, .4]]) {
    ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(p.x - dx * length * fraction, p.y - dy * length * fraction); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
  ctx.restore();
};
