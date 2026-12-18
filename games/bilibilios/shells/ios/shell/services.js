/* ===========================================================
   iOS · shell/services.js —— 系统服务（应用关闭后仍在运行，联动灵动岛/锁屏/控制中心）
   sys.notifs  { list(), get(id), push({ app, title, body, params }), remove(id), clear() }    横幅 + 通知中心
   sys.music   { tracks, cur, playing, pos(ms), play(i), pause(), toggle(), next(), prev(), seek(ms) }   事件 'music'
   sys.clock   { timer:{ start(ms,label), pause(), resume(), cancel(), state() }, sw:{ start(), stop(), reset(), lap(), state() }, alarms }  事件 'timer' 'stopwatch'
   sys.call    { start(name, number), end(), state() }   事件 'call'
   NS.albumArt(track, size) → data URL（自绘专辑封面）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.TRACKS = [
    { t: '晚风与灯塔', a: '远山乐队', al: '海岸线', d: 214, c: ['#ff7a59', '#6a3093'] },
    { t: 'Neon Rain', a: 'Luma Drive', al: 'Night Shift', d: 187, c: ['#00c6ff', '#f04a9b'] },
    { t: '城市的第十一个夏天', a: '陈一鸣', al: '十一', d: 241, c: ['#f7d046', '#e8743b'] },
    { t: 'Paper Planes', a: 'Mira & the Tides', al: 'Low Tide', d: 199, c: ['#2af598', '#009efd'] },
    { t: '慢慢', a: '苏小禾', al: '慢慢', d: 228, c: ['#c471f5', '#fa71cd'] },
    { t: 'Golden Hour Drive', a: 'Sunset Club', al: 'Coastline', d: 205, c: ['#fbc2eb', '#a18cd1'] },
    { t: '雪落下的声音', a: '白鹿', al: '冬日集', d: 263, c: ['#e0eafc', '#5b86e5'] },
    { t: 'Echoes', a: 'Hollow Pines', al: 'Echoes', d: 176, c: ['#434343', '#1cb5e0'] }
  ];
  const artCache = {};
  NS.albumArt = function (tr, size) {
    // 同一张专辑（专辑名 + 艺人）的封面一致
    const id = (tr.al || tr.t) + '|' + tr.a;
    const key = id + size;
    if (artCache[key]) return artCache[key];
    const r = U.rng(NS.hash(id));
    const [c1, c2] = tr.c;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
      '<radialGradient id="h" cx=".3" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="url(#g)"/>';
    const kind = NS.hash(tr.a) % 3;
    if (kind === 0) for (let i = 0; i < 5; i++) s += '<circle cx="' + (20 + r() * 60) + '" cy="' + (20 + r() * 60) + '" r="' + (8 + r() * 26) + '" fill="#fff" opacity="' + (0.08 + r() * 0.18).toFixed(2) + '"/>';
    else if (kind === 1) for (let i = 0; i < 7; i++) s += '<path d="M0 ' + (30 + i * 9) + ' Q 50 ' + (10 + i * 9 + r() * 20) + ' 100 ' + (35 + i * 8) + '" stroke="#fff" stroke-opacity="' + (0.15 + r() * 0.25).toFixed(2) + '" stroke-width="' + (1 + r() * 2).toFixed(1) + '" fill="none"/>';
    else s += '<rect x="18" y="18" width="64" height="64" rx="4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" transform="rotate(' + (r() * 30 - 15).toFixed(1) + ' 50 50)"/><circle cx="50" cy="50" r="16" fill="#fff" opacity=".22"/>';
    s += '<rect width="100" height="100" fill="url(#h)"/></svg>';
    return (artCache[key] = U.svgUrl(s));
  };

  NS.services = function (sys) {
    const { ctx, store } = sys;

    /* ===================== 通知 + 横幅 ===================== */
    let notifs = store.get('notifs', null);
    if (!notifs) {
      const now = Date.now();
      notifs = [
        { id: 'n1', app: 'messages', title: '妈妈', body: '周末回家吃饭吗？给你炖了排骨汤。', time: now - 22 * 60e3, params: { chat: 'mom' } },
        { id: 'n2', app: 'calendar', title: '项目周会', body: '明天 10:00 · 3 号会议室', time: now - 95 * 60e3 },
        { id: 'n3', app: 'weather', title: '降温提醒', body: '明天最低气温 6°，注意添衣。', time: now - 3.2 * 3600e3 }
      ];
    }
    const bannerLayer = sys.layer('banner', 'ios-banner-layer');
    let bannerEl = null, bannerT = null;
    function save() { store.set('notifs', notifs.slice(0, 40)); sys.emit('notifs', notifs); }
    function showBanner(n) {
      if (bannerEl) bannerEl.remove();
      clearTimeout(bannerT);
      const el = U.h('<div class="ios-banner">' + NS.notifCardHTML(Object.assign({}, n, { time: Date.now() })) + '</div>');
      bannerLayer.appendChild(el); bannerEl = el;
      requestAnimationFrame(() => el.classList.add('on'));
      const hide = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); if (bannerEl === el) bannerEl = null; };
      bannerT = setTimeout(hide, 4500);
      el.addEventListener('click', () => { hide(); sys.notifs.remove(n.id); sys.openApp(n.app, { params: n.params }); });
      sys.G.pan(el, { axis: 'y', dir: 'up', move(p) { el.style.transform = 'translateY(' + Math.min(0, p.dy) + 'px)'; }, end(p) { el.style.transform = ''; if (p.dy < -20) hide(); } });
    }
    sys.notifs = {
      list: () => notifs.slice().sort((a, b) => b.time - a.time),
      get: id => notifs.find(n => n.id === id),
      push(n) {
        n = Object.assign({ id: U.uid('n'), time: Date.now() }, n);
        notifs.unshift(n); save();
        const inApp = sys.state.mode === 'app' && sys.apps.current && sys.apps.current.def.id === n.app;
        if (!sys.state.locked && !inApp && !sys.state.screenOff && !sys.settings.focus) showBanner(n);
        if (sys.state.locked && sys.state.screenOff && sys.wake) sys.wake();
        return n;
      },
      remove(id) { notifs = notifs.filter(n => n.id !== id); save(); },
      clear() { notifs = []; save(); }
    };

    /* ===================== 音乐 ===================== */
    const ms0 = store.get('music', { cur: 0, pos: 0 });
    /* 播放队列：queue = 当前播放的上下文（专辑/歌单/资料库的曲目顺序），upNext = 用户"接下来播放"插队的歌 */
    const allIdx = () => NS.TRACKS.map((t, i) => i);
    const music = sys.music = {
      tracks: NS.TRACKS, cur: ms0.cur || 0, playing: false, _pos: ms0.pos || 0, _t0: 0, shuffle: false, repeat: false,
      queue: Array.isArray(ms0.queue) && ms0.queue.length ? ms0.queue : allIdx(), upNext: Array.isArray(ms0.upNext) ? ms0.upNext : [],
      get track() { return NS.TRACKS[music.cur]; },
      pos() { return music.playing ? music._pos + (Date.now() - music._t0) : music._pos; },
      play(i) {
        if (i != null && i !== music.cur) { music.cur = (i + NS.TRACKS.length) % NS.TRACKS.length; music._pos = 0; }
        music._t0 = Date.now(); music.playing = true; changed();
      },
      /* 按列表播放（list 为曲目序号数组），从 start 开始 */
      playList(list, start) {
        music.queue = (list && list.length ? list : allIdx()).slice();
        music.play(start != null ? start : music.queue[0]);
      },
      pause() { if (!music.playing) return; music._pos = music.pos(); music.playing = false; changed(); },
      toggle() { music.playing ? music.pause() : music.play(); },
      /* 接下来要播的几首（给"继续播放"列表用） */
      upcoming(n) {
        const out = music.upNext.slice(), q = music.queue;
        const k = q.indexOf(music.cur);
        for (let s = 1; s < q.length && out.length < n; s++) out.push(q[(k + s) % q.length]);
        return out.slice(0, n);
      },
      nextIndex() {
        if (music.upNext.length) return music.upNext[0];
        const q = music.queue.length ? music.queue : allIdx();
        if (music.shuffle && q.length > 1) { let r; do { r = q[Math.floor(Math.random() * q.length)]; } while (r === music.cur); return r; }
        const k = q.indexOf(music.cur);
        return q[(k + 1) % q.length];
      },
      next() {
        const was = music.playing;
        const n = music.nextIndex();
        if (music.upNext.length) music.upNext.shift();
        music.cur = n; music._pos = 0; music._t0 = Date.now(); music.playing = was || true; changed();
      },
      prev() {
        if (music.pos() > 3000) { music.seek(0); return; }
        const q = music.queue.length ? music.queue : allIdx();
        const k = q.indexOf(music.cur);
        music.cur = k < 0 ? (music.cur - 1 + NS.TRACKS.length) % NS.TRACKS.length : q[(k - 1 + q.length) % q.length];
        music._pos = 0; music._t0 = Date.now(); changed();
      },
      playNext(i) { music.upNext = [i].concat(music.upNext.filter(x => x !== i)); changed(); },
      playLast(i) { music.upNext = music.upNext.filter(x => x !== i).concat([i]); changed(); },
      seek(ms) { music._pos = U.clamp(ms, 0, music.track.d * 1000); music._t0 = Date.now(); changed(); },
      active: false
    };
    function changed() {
      music.active = true;
      store.set('music', { cur: music.cur, pos: music.pos(), queue: music.queue, upNext: music.upNext });
      sys.emit('music', music);
      paintMusicIsland();
    }
    ctx.interval(() => {
      if (!music.playing) return;
      if (music.pos() >= music.track.d * 1000) { if (music.repeat) music.seek(0); else music.next(); }
      sys.emit('music-tick', music);
    }, 500);
    function paintMusicIsland() {
      if (!music.active) return;
      const tr = music.track;
      sys.island.set('music', {
        priority: 1, app: 'music',
        lead: '<span class="isl-art" style="background-image:url(\'' + NS.albumArt(tr, 64) + '\')"></span>',
        trail: '<span class="isl-wave' + (music.playing ? '' : ' paused') + '" style="--ios-isl-wave:' + tr.c[0] + '"><i></i><i></i><i></i><i></i><i></i></span>',
        expanded(el, close) {
          el.innerHTML = '<div class="isl-mu"><div class="isl-mu-top"><span class="isl-mu-art" style="background-image:url(\'' + NS.albumArt(tr, 120) + '\')"></span><div class="isl-mu-t"><b>' + U.esc(tr.t) + '</b><span>' + U.esc(tr.a) + '</span></div>' +
            '<span class="isl-wave' + (music.playing ? '' : ' paused') + '" style="--ios-isl-wave:' + tr.c[0] + '"><i></i><i></i><i></i><i></i><i></i></span></div>' +
            '<div class="isl-mu-bar"><span class="t0"></span><div class="isl-mu-track"><i></i></div><span class="t1"></span></div>' +
            '<div class="isl-mu-ctl"><button data-act="prev">' + NS.sf('backward-fill', { size: 28, color: '#fff' }) + '</button><button data-act="play">' + NS.sf(music.playing ? 'pause-fill' : 'play-fill', { size: 34, color: '#fff' }) + '</button><button data-act="next">' + NS.sf('forward-fill', { size: 28, color: '#fff' }) + '</button></div></div>';
          const tick = () => {
            const p = music.pos(), d = tr.d * 1000;
            U.q('.isl-mu-track i', el).style.width = (p / d * 100) + '%';
            U.q('.t0', el).textContent = NS.fmtDur(p); U.q('.t1', el).textContent = '-' + NS.fmtDur(d - p);
          };
          tick();
          const iv = setInterval(tick, 500);
          U.on(el, 'click', '[data-act]', (e, b) => { e.stopPropagation(); const a = b.getAttribute('data-act'); if (a === 'play') music.toggle(); else if (a === 'next') music.next(); else music.prev(); });
          el.parentNode.style.setProperty('--ios-isl-h', '182px');
          return () => clearInterval(iv);
        }
      });
    }

    /* ===================== 时钟：计时器 / 秒表 / 闹钟 ===================== */
    const tm = store.get('timer', null) || { running: false, paused: false, endAt: 0, remain: 0, total: 0, label: '计时器' };
    const sw = store.get('stopwatch', null) || { running: false, t0: 0, acc: 0, laps: [] };
    const saveT = () => { store.set('timer', tm); sys.emit('timer', sys.clock.timer.state()); paintTimerIsland(); };
    const saveS = () => { store.set('stopwatch', sw); sys.emit('stopwatch', sys.clock.sw.state()); };
    sys.clock = {
      timer: {
        start(ms, label) { tm.total = ms; tm.endAt = Date.now() + ms; tm.running = true; tm.paused = false; tm.remain = ms; tm.label = label || '计时器'; saveT(); },
        pause() { if (!tm.running || tm.paused) return; tm.remain = tm.endAt - Date.now(); tm.paused = true; saveT(); },
        resume() { if (!tm.paused) return; tm.endAt = Date.now() + tm.remain; tm.paused = false; saveT(); },
        cancel() { tm.running = false; tm.paused = false; saveT(); },
        state() { return { running: tm.running, paused: tm.paused, total: tm.total, label: tm.label, remain: tm.running ? (tm.paused ? tm.remain : Math.max(0, tm.endAt - Date.now())) : 0 }; }
      },
      sw: {
        start() { if (sw.running) return; sw.t0 = Date.now(); sw.running = true; saveS(); },
        stop() { if (!sw.running) return; sw.acc += Date.now() - sw.t0; sw.running = false; saveS(); },
        reset() { sw.running = false; sw.acc = 0; sw.laps = []; saveS(); },
        lap() { sw.laps.unshift(sys.clock.sw.elapsed()); saveS(); },
        elapsed() { return sw.acc + (sw.running ? Date.now() - sw.t0 : 0); },
        state() { return { running: sw.running, elapsed: sys.clock.sw.elapsed(), laps: sw.laps.slice() }; }
      },
      get alarms() { return store.get('alarms', [{ id: 'a1', h: 7, m: 0, label: '闹钟', on: true, rep: '工作日' }, { id: 'a2', h: 8, m: 30, label: '闹钟', on: false, rep: '' }]); },
      setAlarms(list) { store.set('alarms', list); sys.emit('alarms', list); }
    };
    function paintTimerIsland() {
      const st = sys.clock.timer.state();
      if (!st.running) { sys.island.clear('timer'); return; }
      sys.island.set('timer', {
        priority: 2, app: 'clock',
        lead: '<span class="isl-timer-ic">' + NS.sf('timer', { size: 19, color: '#ff9f0a', weight: 2.2 }) + '</span>',
        trail: () => '<span class="isl-timer-t">' + NS.fmtDur(sys.clock.timer.state().remain + 999) + '</span>',
        expanded(el) {
          el.innerHTML = '<div class="isl-tm"><div class="isl-tm-l"><button data-act="pause" class="isl-tm-b pause"></button><button data-act="cancel" class="isl-tm-b x">' + NS.sf('xmark', { size: 20, color: '#fff', weight: 2.6 }) + '</button></div><div class="isl-tm-r"><span>' + U.esc(st.label) + '</span><b></b></div></div>';
          const tick = () => {
            const s = sys.clock.timer.state();
            U.q('b', el).textContent = NS.fmtDur(s.remain + 999);
            U.q('.pause', el).innerHTML = NS.sf(s.paused ? 'play-fill' : 'pause-fill', { size: 22, color: '#ff9f0a' });
          };
          tick();
          const iv = setInterval(tick, 250);
          U.on(el, 'click', '[data-act]', (e, b) => { e.stopPropagation(); const a = b.getAttribute('data-act'); const s = sys.clock.timer.state(); if (a === 'cancel') sys.clock.timer.cancel(); else if (s.paused) sys.clock.timer.resume(); else sys.clock.timer.pause(); });
          el.parentNode.style.setProperty('--ios-isl-h', '96px');
          return () => clearInterval(iv);
        }
      });
    }
    ctx.interval(() => {
      const st = sys.clock.timer.state();
      if (st.running && !st.paused) {
        sys.island.update('timer', {});
        if (st.remain <= 0) {
          tm.running = false; saveT();
          // 计时结束：按计时结束时选的铃声真正响铃（shell/alarm.js）
          const tone = sys.store.get('app.clock.timerTone', '雷达');
          if (sys.alarm && tone !== '停止播放') sys.alarm.ring({ kind: 'timer', label: st.label || '计时器', sound: tone, total: st.total });
          else sys.notifs.push({ app: 'clock', title: st.label, body: '计时结束' });
        }
      }
    }, 250);
    if (tm.running) paintTimerIsland();

    /* ===================== 通话 ===================== */
    let call = null;
    sys.call = {
      start(name, number) {
        call = { name, number, t0: Date.now() + 2500 };
        sys.emit('call', call);
        sys.island.set('call', {
          priority: 3, app: 'phone',
          lead: '<span class="isl-call-ic">' + NS.sf('phone-fill', { size: 15, color: '#30d158' }) + '</span>',
          trail: () => '<span class="isl-call-t">' + (call && Date.now() > call.t0 ? NS.fmtDur(Date.now() - call.t0) : '呼叫中') + '</span>'
        });
      },
      end() { call = null; sys.island.clear('call'); sys.emit('call', null); },
      state: () => call
    };
    ctx.interval(() => { if (call) sys.island.update('call', {}); }, 1000);
    sys.emit('notifs', notifs);
  };
})();
