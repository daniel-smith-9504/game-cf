/* iPadOS · 音乐引擎：原创曲目（WebAudio 按种子程序化生成旋律，无任何外部音频）、队列/随机/循环/跳转；
   状态放在 NS.music，应用关掉后继续播放；同步到 sys.media（控制中心、迷你播放器共用）
   NS.music = { tracks, albums(), artists(), cur, queue, playing, pos, shuffle, repeat, play(id, queue), toggle(), next(), prev(), seek(s), on(fn) → off, fav(id, v?), init(sys) } */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const T = (t, a, al, dur, bpm, root, mode, c, wave) => ({ id: 't' + NS.hash(t + a).toString(36), title: t, artist: a, album: al, dur, bpm, root, mode, c, wave });
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PEN = [0, 2, 4, 7, 9];
  const tracks = [
    T('海风信箱', '远山乐队', '海岸线', 112, 96, 57, MAJ, ['#ff7a59', '#6a3093'], 'triangle'),
    T('退潮以后', '远山乐队', '海岸线', 98, 78, 55, MIN, ['#ff7a59', '#6a3093'], 'sine'),
    T('灯塔守夜人', '远山乐队', '海岸线', 125, 88, 52, PEN, ['#ff7a59', '#6a3093'], 'triangle'),
    T('Midnight Tram', 'Luma Drive', 'Night Shift', 103, 118, 57, MIN, ['#00c6ff', '#f04a9b'], 'sawtooth'),
    T('Afterglow', 'Luma Drive', 'Night Shift', 121, 104, 60, MAJ, ['#00c6ff', '#f04a9b'], 'sawtooth'),
    T('十一点的便利店', '陈一鸣', '十一', 119, 90, 59, PEN, ['#f7d046', '#e8743b'], 'sine'),
    T('旧胶片', '陈一鸣', '十一', 136, 72, 53, MIN, ['#f7d046', '#e8743b'], 'triangle'),
    T('小城日记', '苏小禾', '慢慢', 107, 84, 62, MAJ, ['#c471f5', '#fa71cd'], 'sine'),
    T('云边信号', '白鹿', '冬日集', 124, 68, 50, PEN, ['#e0eafc', '#5b86e5'], 'sine'),
    T('Wildflower', 'Mira & the Tides', 'Low Tide', 100, 110, 58, MAJ, ['#2af598', '#009efd'], 'square'),
    T('晴天预报', '橘子汽水', '晴天预报', 93, 124, 60, MAJ, ['#f6d365', '#fda085'], 'triangle'),
    T('山与海之间', '林间', '山与海之间', 138, 80, 55, MIN, ['#96fbc4', '#2b5876'], 'sine')
  ];
  const listeners = [];
  const M = NS.music = {
    tracks, cur: null, queue: [], playing: false, shuffle: false, repeat: 0, sys: null,
    byId: id => tracks.find(t => t.id === id),
    albums() { const o = {}; tracks.forEach(t => (o[t.album + '|' + t.artist] = o[t.album + '|' + t.artist] || { name: t.album, artist: t.artist, c: t.c, tracks: [] }).tracks.push(t)); return Object.keys(o).map(k => o[k]); },
    artists() { const o = {}; tracks.forEach(t => (o[t.artist] = o[t.artist] || { name: t.artist, c: t.c, tracks: [] }).tracks.push(t)); return Object.keys(o).map(k => o[k]); },
    on(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; },
    emit(k) { listeners.slice().forEach(f => { try { f(k); } catch (e) { console.error(e); } }); if (M.sys) { M.syncMedia(); M.sys.emit && M.sys.emit('media'); } },
    syncMedia() { const t = M.cur; M.sys.media = { title: t ? t.title : '', artist: t ? t.artist : '', playing: M.playing, toggle: () => M.toggle(), next: () => M.next(), prev: () => M.prev() }; },
    cover(t, size, r) { return '<div class="mu-cv" style="width:' + size + 'px;height:' + size + 'px;border-radius:' + (r == null ? 8 : r) + 'px;background:linear-gradient(145deg,' + t.c[0] + ',' + t.c[1] + ')"><svg viewBox="0 0 100 100"><circle cx="72" cy="28" r="' + (14 + NS.hash(t.title) % 14) + '" fill="#fff" opacity=".22"/><path d="M0 72 Q25 52 50 66 T100 58 V100 H0Z" fill="#fff" opacity=".2"/><path d="M0 86 Q30 70 60 84 T100 78 V100 H0Z" fill="#000" opacity=".12"/></svg></div>'; },
    fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + U.pad(s % 60, 2); },
    favs() { return M.sys ? M.sys.store.get('music.favs', []) : []; },
    fav(id, v) { const f = M.favs(), i = f.indexOf(id); const on = v == null ? i < 0 : v; if (on && i < 0) f.push(id); else if (!on && i >= 0) f.splice(i, 1); M.sys.store.set('music.favs', f); M.emit('fav'); return on; },
    init(sys) {
      if (M.sys) return; M.sys = sys; M.syncMedia();
      sys.on && sys.on('settings', () => { if (master) master.gain.value = vol(); });
      sys.on && sys.on('settings-live', () => { if (master) master.gain.value = vol(); });
    },
    get pos() { return playing() ? Math.min(M.cur.dur, ac().currentTime - t0) : posAt; },
    play(id, queue) {
      const t = M.byId(id); if (!t) return;
      if (queue) M.queue = queue.slice(); else if (M.queue.indexOf(t) < 0) M.queue = tracks.slice();
      M.cur = t; posAt = 0; start();
    },
    toggle() { if (!M.cur) { M.play(tracks[0].id, tracks); return; } if (M.playing) stop(); else start(); },
    seek(s) { if (!M.cur) return; posAt = U.clamp(s, 0, M.cur.dur - 1); if (M.playing) { stop(true); start(); } else M.emit('seek'); },
    next(auto) {
      if (!M.cur) return; const q = M.queue, i = q.indexOf(M.cur);
      if (auto && M.repeat === 2) { posAt = 0; start(); return; }
      let n = M.shuffle ? q[Math.floor(Math.random() * q.length)] : q[i + 1];
      if (!n) { if (auto && !M.repeat) { stop(); posAt = 0; M.emit('end'); return; } n = q[0]; }
      M.cur = n; posAt = 0; start();
    },
    prev() { if (!M.cur) return; if (M.pos > 3) { M.seek(0); return; } const q = M.queue, i = q.indexOf(M.cur); M.cur = q[i > 0 ? i - 1 : q.length - 1]; posAt = 0; start(); }
  };
  let master = null, timer = 0, t0 = 0, posAt = 0, nextStep = 0, voices = [];
  const ac = () => M.sys.audio();
  const playing = () => M.playing && M.cur;
  const vol = () => 0.55 * (M.sys.get('volume') == null ? 0.6 : M.sys.get('volume'));
  function note(a, when, freq, len, type, g, lp) {
    const o = a.createOscillator(), e = a.createGain(), f = a.createBiquadFilter();
    o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = lp || 2400;
    e.gain.setValueAtTime(0, when); e.gain.linearRampToValueAtTime(g, when + 0.015); e.gain.exponentialRampToValueAtTime(0.0008, when + len);
    o.connect(f); f.connect(e); e.connect(master); o.start(when); o.stop(when + len + 0.05);
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  /* 第 n 个八分音符：由种子决定的确定性旋律（可随意跳转） */
  function step(t, n, when, sd) {
    const a = ac(), sc = t.mode, bar = Math.floor(n / 8), s = n % 8;
    const prog = [0, 3, 4, 2, 0, 5, 3, 4][(bar + NS.hash(t.title)) % 8] % sc.length;
    const deg = k => { const i = ((k % sc.length) + sc.length) % sc.length; return sc[i] + 12 * Math.floor(k / sc.length); };
    const r = U.rng(NS.hash(t.title) + n * 7919)();
    const r2 = U.rng(NS.hash(t.artist) + n * 104729)();
    if (s === 0) { [0, 2, 4].forEach(k => note(a, when, hz(t.root + deg(prog + k) - 12), sd * 7.6, 'sine', 0.05, 900)); note(a, when, hz(t.root + deg(prog) - 24), sd * 3.8, 'triangle', 0.16, 500); }
    if (s === 4) note(a, when, hz(t.root + deg(prog) - 24 + (r2 > 0.5 ? 7 : 0)), sd * 3, 'triangle', 0.12, 500);
    if (r < 0.72) { const k = prog + Math.floor(r2 * 7) - 1 + (s % 2 ? 2 : 0); note(a, when, hz(t.root + deg(k)), sd * (r2 > 0.6 ? 2.6 : 1.4), t.wave, 0.09, 2600); }
    if (s % 2 === 0 && t.bpm > 100) note(a, when, 7000 + r * 800, sd * 0.25, 'square', 0.012, 9000);
  }
  function pump() {
    if (!M.playing) return;
    const a = ac(), t = M.cur, sd = 30 / t.bpm;
    while (t0 + nextStep * sd < a.currentTime + 0.35) { const w = t0 + nextStep * sd; if (w >= a.currentTime - 0.05) step(t, nextStep, Math.max(w, a.currentTime), sd); nextStep++; }
    if (a.currentTime - t0 >= t.dur) { M.next(true); return; }
  }
  function start() {
    const a = ac(); if (!a) return;
    stop(true);
    if (!master) { master = a.createGain(); master.connect(a.destination); }
    master.gain.value = vol();
    t0 = a.currentTime - posAt; nextStep = Math.ceil(posAt / (30 / M.cur.bpm));
    M.playing = true; timer = setInterval(pump, 90); pump(); M.emit('play');
  }
  function stop(quiet) {
    if (M.playing && M.cur) posAt = Math.min(M.cur.dur, ac().currentTime - t0);
    M.playing = false; clearInterval(timer);
    if (master) { const g = master; master = null; try { g.gain.setTargetAtTime(0, g.context.currentTime, 0.03); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 300); } catch (e) {} }
    if (!quiet) M.emit('pause');
  }
})();
