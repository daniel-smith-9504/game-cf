/* ===========================================================
   Win7 · Windows Media Player 12
   媒体库（音乐/视频/图片）+ 正在播放（可视化）；音乐由 WebAudio 按种子合成（不含任何真实音频）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc, pad } = OSSim.u;
  const fmtT = s => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));

  /* ---------- 专辑封面（程序绘制） ---------- */
  const artCache = {};
  function albumArt(name, seed, size) {
    const k = name + size; if (artCache[k]) return artCache[k];
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const r = OSSim.u.rng(seed * 97 + name.length);
    const hue = Math.floor(r() * 360);
    const lg = g.createLinearGradient(0, 0, size, size); lg.addColorStop(0, 'hsl(' + hue + ',60%,55%)'); lg.addColorStop(1, 'hsl(' + ((hue + 60) % 360) + ',65%,25%)');
    g.fillStyle = lg; g.fillRect(0, 0, size, size);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { g.fillStyle = 'hsla(' + ((hue + i * 25) % 360) + ',80%,60%,' + (0.08 + r() * 0.15) + ')'; g.beginPath(); g.arc(r() * size, r() * size, size * (0.1 + r() * 0.35), 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 ' + Math.round(size * 0.12) + 'px "Microsoft YaHei", sans-serif'; g.fillText(name.slice(0, 6), size * 0.08, size * 0.88);
    return (artCache[k] = c.toDataURL());
  }

  /* ---------- 合成器 ---------- */
  function Synth(track, out) {
    const ac = out.context, r = OSSim.u.rng(track.seed || 1);
    const bpm = track.bpm || 100, beat = 60 / bpm;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const root = 57 + (track.key || 0);
    const prog = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]];
    const melody = []; for (let i = 0; i < 32; i++) melody.push(r() < 0.18 ? null : scale[Math.floor(r() * scale.length)] + (r() < 0.2 ? 12 : 0));
    const hz = n => 440 * Math.pow(2, (n - 69) / 12);
    function note(n, t, len, type, vol) {
      const o = ac.createOscillator(), gn = ac.createGain();
      o.type = type; o.frequency.value = hz(n);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0008, t + len);
      o.connect(gn); gn.connect(out); o.start(t); o.stop(t + len + 0.05);
    }
    return {
      schedule(fromBeat, toBeat, t0) {
        for (let b = Math.ceil(fromBeat * 2) / 2; b < toBeat; b += 0.5) {
          const t = t0 + b * beat;
          const bar = Math.floor(b / 4) % 4, step = Math.round(b * 2) % 32;
          const m = melody[step];
          if (m != null && b % 0.5 === 0) note(root + 12 + m, t, beat * 0.9, 'triangle', 0.16);
          if (b % 4 === 0) prog[bar].forEach(x => note(root + x, t, beat * 3.8, 'sine', 0.05));
          if (b % 1 === 0) note(root - 12 + prog[bar][b % 2 ? 2 : 0], t, beat * 0.8, 'sine', 0.12);
        }
      },
      beats: s => s / beat
    };
  }

  function render(body, api) {
    const { sys, win } = api;
    const { fs, F } = sys;
    let lib = 'music', view = 'all', mode = 'lib', queue = [], qi = -1, playing = false, pos = 0, vol = sys.store.get('wmp.vol', 80), muted = false, shuffle = false, repeat = false;
    let actx = null, master = null, analyser = null, synth = null, schedT = 0, startAt = 0, scheduledTo = 0, raf = 0;

    body.innerHTML = '<div class="wmp"><div class="wmp-top" data-drag><div class="ex-nb"><button class="ex-orb ex-back" disabled></button><button class="ex-orb ex-fwd" disabled></button></div>' +
      '<div class="wmp-crumb"><span>库</span><i></i><span class="c2">音乐</span><i></i><span class="c3">所有音乐</span></div>' +
      '<div class="wmp-tabs"><span class="on">播放</span><span>刻录</span><span>同步</span></div></div>' +
      '<div class="wmp-lib w7-cl"><div class="wmp-tb"><span class="ex-cb">组织 <i class="dd"></i></span><span class="ex-cb">流媒体 <i class="dd"></i></span><span class="ex-cb">创建播放列表 <i class="dd"></i></span><span class="wmp-sp"></span><div class="wmp-search"><input placeholder="搜索"><span>' + NS.SEARCH_SVG + '</span></div></div>' +
      '<div class="wmp-mid"><div class="wmp-nav"></div><div class="wmp-list"></div><div class="wmp-q"><div class="wmp-qh">未保存的列表</div><div class="wmp-ql"></div><div class="wmp-qf"></div></div></div></div>' +
      '<div class="wmp-np"><canvas class="wmp-vis"></canvas><img class="wmp-npart" alt=""><div class="wmp-npt"></div><span class="wmp-back" data-tip="切换到媒体库"></span></div>' +
      '<div class="wmp-ctl"><div class="wmp-seek"><i></i><b></b></div><div class="wmp-now"><img class="wmp-art" alt=""><div class="wmp-ti"><b></b><span></span></div></div>' +
      '<div class="wmp-btns"><button class="wb sh" data-tip="无序播放"></button><button class="wb rp" data-tip="重复"></button><span class="wsep"></span><button class="wb st" data-tip="停止"></button><button class="wb pv" data-tip="上一个"></button>' +
      '<button class="wplay" data-tip="播放"></button><button class="wb nx" data-tip="下一个"></button><span class="wsep"></span><button class="wb mu" data-tip="静音"></button><div class="wvol"><i></i><b></b></div></div>' +
      '<button class="wmp-sw" data-tip="切换到正在播放"></button><span class="wmp-time">00:00</span></div></div>';
    const q = s => body.querySelector(s);
    api.drag(q('.wmp-top'));

    /* ---------- 媒体库 ---------- */
    function scan(kind) {
      const paths = F.LIBS[kind].paths, out = [];
      const re = kind === 'music' ? /^(mp3|wma|wav|mid)$/ : kind === 'videos' ? /^(wmv|mp4|avi)$/ : /^(jpg|jpeg|png|bmp|gif)$/;
      paths.forEach(p => fs.walk(p, s => { if (!s.isDir && re.test(s.ext)) out.push(s); }));
      return out.map(s => {
        let meta = {}; try { const d = fs.read(s.path); if (/^\{/.test(d)) meta = JSON.parse(d); } catch (e) {}
        return { path: s.path, title: meta.title || F.stripExt(s.name), artist: meta.artist || '未知艺术家', album: meta.album || '未知唱片集', genre: meta.genre || '未知流派', year: meta.year || '', dur: meta.dur || 180, seed: meta.seed || s.name.length, bpm: meta.bpm, key: meta.key, video: kind === 'videos', stat: s };
      });
    }
    function navHtml() {
      const it = (k, label, icon, depth, on) => '<div class="wmp-ni' + (on ? ' on' : '') + '" data-k="' + k + '" style="padding-left:' + (6 + depth * 16) + 'px">' + NS.icon(icon, 16) + '<span>' + label + '</span></div>';
      return it('user', esc(sys.user().name), 'user', 0) + it('pl', '播放列表', 'file-audio', 0) + it('music', '音乐', 'lib-music', 0, lib === 'music' && view === 'all') +
        it('artist', '艺术家', 'cp-users', 1, view === 'artist') + it('album', '唱片集', 'music', 1, view === 'album') + it('genre', '流派', 'file-audio', 1, view === 'genre') +
        it('videos', '视频', 'lib-videos', 0, lib === 'videos') + it('pics', '图片', 'lib-pics', 0, lib === 'pics') + it('tv', '录制的电视', 'drive-dvd', 0) + '<div class="wmp-ngap"></div>' + it('other', '其他库', 'libraries', 0);
    }
    const stars = n => '<span class="wmp-stars">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= n ? 'f' : '') + '"></i>').join('') + '</span>';
    let tracks = [];
    function drawList() {
      q('.wmp-nav').innerHTML = navHtml();
      const kw = (q('.wmp-search input').value || '').trim().toLowerCase();
      tracks = scan(lib).filter(t => !kw || (t.title + t.artist + t.album).toLowerCase().indexOf(kw) >= 0);
      q('.c2').textContent = { music: '音乐', videos: '视频', pics: '图片' }[lib];
      q('.c3').textContent = lib === 'music' ? { all: '所有音乐', artist: '艺术家', album: '唱片集', genre: '流派' }[view] : lib === 'videos' ? '所有视频' : '所有图片';
      const L = q('.wmp-list');
      if (!tracks.length) { L.innerHTML = '<div class="wmp-empty">此库中没有项目。<br><small>可以将文件添加到「' + { music: '音乐', videos: '视频', pics: '图片' }[lib] + '」库。</small></div>'; return; }
      if (lib === 'pics' || lib === 'videos' || (lib === 'music' && view !== 'all')) {
        const groups = {};
        if (lib === 'music') tracks.forEach(t => { const k = view === 'artist' ? t.artist : view === 'genre' ? t.genre : t.album; (groups[k] = groups[k] || []).push(t); });
        L.innerHTML = '<div class="wmp-grid">' + (lib === 'music' ? Object.keys(groups).map(k => '<div class="wmp-tile" data-g="' + esc(k) + '"><img src="' + albumArt(k, groups[k][0].seed, 128) + '"><b>' + esc(k) + '</b><span>' + groups[k].length + ' 首</span></div>').join('')
          : tracks.map((t, i) => '<div class="wmp-tile" data-i="' + i + '"><img src="' + (lib === 'pics' ? fs.read(t.path) : albumArt(t.title, t.seed, 128)) + '"><b>' + esc(t.title) + '</b>' + (t.video ? '<span>' + fmtT(t.dur) + '</span>' : '') + '</div>').join('')) + '</div>';
        return;
      }
      const albums = []; tracks.forEach(t => { let a = albums.find(x => x.name === t.album); if (!a) albums.push(a = { name: t.album, items: [] }); a.items.push(t); });
      L.innerHTML = '<div class="wmp-hdr"><span>唱片集</span><span>#</span><span>标题</span><span>长度</span><span>分级</span><span>参与创作的艺术家</span></div>' +
        albums.map(a => { const t0 = a.items[0]; return '<div class="wmp-alb"><div class="wmp-ainfo"><img src="' + albumArt(a.name, t0.seed, 96) + '"><b>' + esc(a.name) + '</b><span>' + esc(t0.artist) + '</span><span>' + esc(t0.genre) + '</span><span>' + t0.year + '</span></div><div class="wmp-tracks">' +
          a.items.map((t, n) => '<div class="wmp-tr' + (queue[qi] && queue[qi].path === t.path ? ' cur' : '') + '" data-i="' + tracks.indexOf(t) + '"><span>' + (n + 1) + '</span><span>' + esc(t.title) + '</span><span>' + fmtT(t.dur) + '</span><span>' + stars(3 + (t.seed % 3)) + '</span><span>' + esc(t.artist) + '</span></div>').join('') + '</div></div>'; }).join('');
    }
    function drawQueue() {
      q('.wmp-ql').innerHTML = queue.length ? queue.map((t, i) => '<div class="wmp-qi' + (i === qi ? ' cur' : '') + '" data-q="' + i + '"><span>' + esc(t.title) + '</span><span>' + fmtT(t.dur) + '</span></div>').join('') : '<div class="wmp-qe">将项目拖到此处<br>以创建播放列表</div>';
      q('.wmp-qf').textContent = queue.length ? queue.length + ' 项，' + fmtT(queue.reduce((a, t) => a + t.dur, 0)) : '';
    }
    q('.wmp-nav').addEventListener('click', e => {
      const n = e.target.closest('.wmp-ni'); if (!n) return;
      const k = n.getAttribute('data-k');
      if (k === 'music') { lib = 'music'; view = 'all'; } else if (['artist', 'album', 'genre'].indexOf(k) >= 0) { lib = 'music'; view = k; }
      else if (k === 'videos' || k === 'pics') lib = k; else return;
      drawList();
    });
    q('.wmp-search input').addEventListener('input', drawList);
    q('.wmp-list').addEventListener('click', e => { const r = e.target.closest('.wmp-tr'); if (r) { q('.wmp-list').querySelectorAll('.wmp-tr').forEach(x => x.classList.toggle('sel', x === r)); } });
    q('.wmp-list').addEventListener('dblclick', e => {
      const r = e.target.closest('.wmp-tr, .wmp-tile'); if (!r) return;
      if (r.hasAttribute('data-g')) { const g = r.getAttribute('data-g'); playList(tracks.filter(t => (view === 'artist' ? t.artist : view === 'genre' ? t.genre : t.album) === g), 0); return; }
      const i = +r.getAttribute('data-i');
      if (lib === 'pics') { sys.launch('photos', { path: tracks[i].path }); return; }
      if (lib === 'videos') { playList([tracks[i]], 0); setMode('np'); return; }
      playList(tracks, i);
    });
    q('.wmp-ql').addEventListener('dblclick', e => { const r = e.target.closest('[data-q]'); if (r) { qi = +r.getAttribute('data-q'); startTrack(); } });

    /* ---------- 播放 ---------- */
    function ensureAudio() {
      if (actx) return true;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        actx = new AC(); master = actx.createGain(); analyser = actx.createAnalyser(); analyser.fftSize = 256;
        master.connect(analyser); analyser.connect(actx.destination); applyVol();
        return true;
      } catch (e) { return false; }
    }
    function applyVol() { if (master) master.gain.value = muted || sys.muted ? 0 : (vol / 100) * (sys.volume / 100); }
    api.on('volume', applyVol);
    function playList(list, i) { queue = list.slice(); qi = i; startTrack(); drawQueue(); }
    function startTrack() {
      stopSound(); pos = 0;
      const t = queue[qi]; if (!t) return;
      if (ensureAudio()) synth = Synth(t, master);
      play();
      drawNow(); drawList(); drawQueue();
    }
    function stopSound() {
      clearInterval(schedT); schedT = 0;
      if (master && actx) { const old = master; old.gain.setTargetAtTime(0, actx.currentTime, 0.02); master = actx.createGain(); master.connect(analyser); applyVol(); if (synth) synth = Synth(queue[qi] || {}, master); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 300); }
    }
    function play() {
      const t = queue[qi]; if (!t) { if (tracks.length && lib === 'music') playList(tracks, 0); return; }
      playing = true; q('.wplay').classList.add('pause'); q('.wplay').setAttribute('data-tip', '暂停');
      if (actx) {
        if (actx.state === 'suspended') actx.resume();
        if (!synth) synth = Synth(t, master);
        startAt = actx.currentTime - pos;
        scheduledTo = synth.beats(pos);
        const tick = () => {
          const now = actx.currentTime - startAt;
          const target = synth.beats(now + 0.6);
          if (target > scheduledTo && !t.video) { synth.schedule(scheduledTo, target, startAt); scheduledTo = target; }
        };
        tick(); schedT = setInterval(tick, 150);
      } else startAt = performance.now() / 1000 - pos;
      loop();
    }
    function pause() {
      playing = false; q('.wplay').classList.remove('pause'); q('.wplay').setAttribute('data-tip', '播放');
      stopSound();
    }
    function curTime() { return playing ? (actx ? actx.currentTime : performance.now() / 1000) - startAt : pos; }
    function next(d) {
      if (!queue.length) return;
      if (shuffle && d > 0) qi = Math.floor(Math.random() * queue.length);
      else qi += d;
      if (qi >= queue.length) { if (repeat) qi = 0; else { qi = queue.length - 1; pause(); pos = 0; drawNow(); return; } }
      if (qi < 0) qi = 0;
      startTrack();
    }
    function loop() {
      cancelAnimationFrame(raf);
      const step = () => {
        const t = queue[qi];
        if (playing && t) { pos = curTime(); if (pos >= t.dur) { next(1); return; } }
        drawTime(); if (mode === 'np') drawVis();
        if (playing) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    let seekPrev = null;   // 拖动进度条时的预览位置（秒）：只动进度条，松手才真正跳转
    function drawTime() {
      const t = queue[qi], p = seekPrev != null ? seekPrev : pos;
      q('.wmp-time').textContent = t ? fmtT(p) : '00:00';
      q('.wmp-seek i').style.width = t ? Math.min(100, p / t.dur * 100) + '%' : '0';
      q('.wmp-seek b').style.left = t ? Math.min(100, p / t.dur * 100) + '%' : '0';
    }
    function drawNow() {
      const t = queue[qi];
      q('.wmp-ti b').textContent = t ? t.title : ''; q('.wmp-ti span').textContent = t ? t.artist : '';
      const art = t ? albumArt(t.album || t.title, t.seed, 96) : '';
      q('.wmp-art').src = art || 'data:,'; q('.wmp-art').style.visibility = t ? '' : 'hidden';
      q('.wmp-npart').src = t ? albumArt(t.album || t.title, t.seed, 256) : 'data:,';
      q('.wmp-npt').innerHTML = t ? '<b>' + esc(t.title) + '</b><span>' + esc(t.artist) + ' · ' + esc(t.album) + '</span>' : '';
      body.querySelector('.wmp').classList.toggle('video', !!(t && t.video));
      win.setTitle(t ? (mode === 'np' ? t.title + ' - ' : '') + 'Windows Media Player' : 'Windows Media Player');
      drawTime();
    }
    /* 可视化：音乐 = 频谱光环；视频 = 程序动画「野生动物」 */
    function drawVis() {
      const c = q('.wmp-vis'), g = c.getContext('2d');
      const w = c.clientWidth, hh = c.clientHeight; if (c.width !== w) { c.width = w; c.height = hh; }
      const t = queue[qi];
      if (t && t.video) { drawNature(g, w, hh, pos); return; }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, hh);
      const data = new Uint8Array(128);
      if (analyser) analyser.getByteFrequencyData(data); else for (let i = 0; i < 128; i++) data[i] = playing ? 80 + 60 * Math.sin(pos * 3 + i * 0.3) : 0;
      const cx = w / 2, cy = hh / 2, R = Math.min(w, hh) * 0.22;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 96; i++) {
        const v = data[i % 64] / 255, a = i / 96 * Math.PI * 2 + pos * 0.2;
        const r2 = R + v * R * 1.1;
        g.strokeStyle = 'hsla(' + (200 + i * 1.5 + pos * 20) % 360 + ',90%,60%,' + (0.25 + v * 0.6) + ')'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
      }
      g.restore();
    }
    function drawNature(g, w, hh, t) {
      const sky = g.createLinearGradient(0, 0, 0, hh); sky.addColorStop(0, '#3a8ee0'); sky.addColorStop(0.7, '#bfe4f8'); sky.addColorStop(1, '#e8f4d8');
      g.fillStyle = sky; g.fillRect(0, 0, w, hh);
      g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(w * 0.8, hh * 0.22, hh * 0.08, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) { const x = ((i * 0.3 + t * 0.01) % 1.3 - 0.15) * w; g.beginPath(); g.ellipse(x, hh * (0.15 + i * 0.06), w * 0.08, hh * 0.03, 0, 0, 7); g.fill(); }
      [['#6aa83a', 0.62, 0.05], ['#4f8a28', 0.72, 0.07], ['#3a6e1c', 0.84, 0.04]].forEach((l, k) => { g.fillStyle = l[0]; g.beginPath(); g.moveTo(0, hh); for (let x = 0; x <= w; x += 8) g.lineTo(x, hh * l[1] - Math.sin(x / w * (4 + k) + k) * hh * l[2]); g.lineTo(w, hh); g.fill(); });
      g.strokeStyle = '#222'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const x = ((t * (0.04 + i * 0.006) + i * 0.17) % 1.2 - 0.1) * w, y = hh * (0.3 + 0.04 * i) + Math.sin(t * 2 + i) * 6, f = Math.sin(t * 9 + i) * 6; g.beginPath(); g.moveTo(x - 10, y - f); g.quadraticCurveTo(x - 4, y - 2, x, y); g.quadraticCurveTo(x + 4, y - 2, x + 10, y - f); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.font = '14px "Microsoft YaHei"'; g.fillText('野生动物 · BiliBiliOS 示例视频（程序动画）', 14, hh - 14);
    }
    function setMode(m) {
      mode = m;
      body.querySelector('.wmp').classList.toggle('np', m === 'np');
      if (m === 'np') { drawVis(); loop(); }
      drawNow();
    }
    /* ---------- 控件 ---------- */
    q('.wplay').onclick = () => { if (!actx) ensureAudio(); if (playing) { pos = curTime(); pause(); } else play(); };
    q('.st').onclick = () => { pause(); pos = 0; drawTime(); };
    q('.pv').onclick = () => { if (pos > 3) { pos = 0; if (playing) { pause(); play(); } drawTime(); } else next(-1); };
    q('.nx').onclick = () => next(1);
    q('.sh').onclick = e => { shuffle = !shuffle; e.currentTarget.classList.toggle('on', shuffle); };
    q('.rp').onclick = e => { repeat = !repeat; e.currentTarget.classList.toggle('on', repeat); };
    q('.mu').onclick = () => setMute(!muted);
    function setMute(m) { muted = !!m; q('.mu').classList.toggle('on', muted); applyVol(); sys.emit('wmp'); }
    function drawVol() { q('.wvol i').style.width = vol + '%'; q('.wvol b').style.left = vol + '%'; }
    const vb = q('.wvol');
    /* 拖动中只改样式和增益，松手才写存储（每次 pointermove 同步写 localStorage 会卡） */
    let vDrag = false, vSave = 0;
    const saveVol = () => { clearTimeout(vSave); vSave = setTimeout(() => sys.store.set('wmp.vol', vol), 250); };
    const setV = cx => { const r = vb.getBoundingClientRect(); vol = Math.round(Math.max(0, Math.min(1, (cx - r.left) / r.width)) * 100); drawVol(); applyVol(); sys.emit('wmp'); };
    OSSim.u.drag(vb, { start: e => { vDrag = true; setV(e.clientX); }, move: e => setV(e.clientX), end: () => { vDrag = false; sys.store.set('wmp.vol', vol); } });
    /* 给音量合成器的 WMP 通道用（窗口关闭时撤掉） */
    const wmpCh = { get vol() { return vol; }, get muted() { return muted; }, set(o) { if (o.vol != null && !vDrag) { vol = Math.round(o.vol); drawVol(); applyVol(); saveVol(); } if (o.muted != null) setMute(o.muted); } };
    sys.wmp = wmpCh;
    api.cleanup(() => { clearTimeout(vSave); sys.store.set('wmp.vol', vol); if (sys.wmp === wmpCh) { sys.wmp = null; } sys.emit('wmp'); });
    const sk = q('.wmp-seek'), ctl = q('.wmp-ctl');
    const seekAt = cx => { const t = queue[qi]; if (!t) return null; const r = sk.getBoundingClientRect(); return Math.max(0, Math.min(1, (cx - r.left) / r.width)) * t.dur; };
    const seekPrevAt = cx => { const p = seekAt(cx); if (p == null) return; seekPrev = p; drawTime(); };
    OSSim.u.drag(sk, {
      start: e => { ctl.classList.add('seeking'); seekPrevAt(e.clientX); },
      move: e => seekPrevAt(e.clientX),
      end: e => { ctl.classList.remove('seeking'); const p = seekAt(e.clientX); seekPrev = null; if (p == null) return; pos = p; if (playing) { pause(); play(); } drawTime(); }
    });
    q('.wmp-sw').onclick = () => setMode('np');
    q('.wmp-back').onclick = () => setMode('lib');
    q('.wmp-np').addEventListener('dblclick', () => win.toggleMax());
    q('.wmp-tabs').addEventListener('click', e => { const s = e.target.closest('span'); if (!s) return; q('.wmp-tabs').querySelectorAll('span').forEach(x => x.classList.toggle('on', x === s)); if (s.textContent !== '播放') api.msg({ icon: 'info', text: '请将空白光盘插入驱动器 DVD RW 驱动器 (D:)。' }); });
    win.on('close', () => { clearInterval(schedT); cancelAnimationFrame(raf); if (actx) try { actx.close(); } catch (e) {} });
    drawVol(); drawList(); drawQueue(); drawNow();
    const open = a => {
      if (a && a.path) {
        const kind = /\.(wmv|mp4|avi)$/i.test(a.path) ? 'videos' : 'music';
        const all = scan(kind); let i = all.findIndex(t => t.path.toLowerCase() === a.path.toLowerCase());
        let list = all; if (i < 0) { const s = fs.stat(a.path); list = [{ path: a.path, title: F.stripExt(s.name), artist: '未知艺术家', album: '未知唱片集', dur: 180, seed: s.name.length, video: kind === 'videos' }]; i = 0; }
        lib = kind; drawList(); playList(list, i); setMode('np');
      }
    };
    open(api.args);
    win.wmpOpen = open;
  }

  NS.defineApp({
    id: 'wmp', name: 'Windows Media Player', icon: 'wmp', exe: 'wmplayer', keywords: 'wmp media player 音乐 视频 播放器', w: 900, h: 600, minW: 480, minH: 340, glass: true, single: true, render,
    reuse(win, a) { if (win.wmpOpen) win.wmpOpen(a); },
    jump: sys => [{ header: '常用', items: (NS.sampleMusic || []).map(m => ({ label: m.title, icon: 'file-audio', action: () => sys.launch('wmp', { path: NS.files.P.pubMusic + '\\示例音乐\\' + m.f }) })) },
      { header: '任务', items: [{ label: '继续上一个列表', icon: 'wmp', action: () => sys.launch('wmp') }, { label: '播放所有音乐', icon: 'wmp', action: () => sys.launch('wmp') }] }]
  });
})();
