/* ===========================================================
   iOS · shell/alarm.js —— 闹钟 / 计时器真正响铃
   · WebAudio 合成铃声（每个铃声名字一段固定旋律，可试听）
   · 调度：闹钟到点（重复日期、稍后提醒 9 分钟、单次闹钟响后自动关闭）、计时器结束
   · 响铃界面：锁屏/息屏 → 全屏闹钟页；主屏或应用里 → 灵动岛展开（停止 / 稍后提醒 / 重复）
   sys.tones = { names, play(name, { loop }), preview(name), stop() }
   sys.alarm = { ring(o), stop(), snooze(), ringing }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.TONE_NAMES = ['雷达', '顶峰', '信号', '公告', '海边', '钟声', '电路', '星座', '宇宙', '水晶', '山坡', '照耀', '夜猫子', '开场', '游戏时间', '急板', '辐射', '涟漪', '煎茶', '丝绸', '缓慢上升', '观星', '顶点', '闪烁', '振奋', '波浪'];
  const SCALES = [[0, 2, 4, 7, 9, 12, 14, 16], [0, 3, 5, 7, 10, 12, 15, 17], [0, 2, 4, 5, 7, 9, 11, 12], [0, 4, 7, 11, 12, 16, 19, 23]];
  const WAVES = ['sine', 'triangle', 'sine', 'square', 'triangle'];

  /* 每个铃声 → { notes:[[开始秒, 时长, 频率, 音量]], len, wave } */
  function pattern(name) {
    if (name === '雷达') { // 经典"雷达"：两组急促的高音嘀嘀声
      const n = [];
      for (let g = 0; g < 2; g++) for (let i = 0; i < 6; i++) n.push([g * 0.95 + i * 0.105, 0.075, i % 2 ? 2093 : 1760, 0.32]);
      return { notes: n, len: 2.1, wave: 'square' };
    }
    if (name === '无') return { notes: [], len: 1, wave: 'sine' };
    const h = NS.hash(name), r = U.rng(h);
    const sc = SCALES[h % SCALES.length], base = 330 + (h % 7) * 37;
    const wave = WAVES[(h >> 3) % WAVES.length];
    const steps = 8 + (h % 5), stepT = 0.14 + ((h >> 5) % 4) * 0.04;
    const notes = [];
    let idx = (h >> 7) % sc.length;
    for (let i = 0; i < steps; i++) {
      idx = U.clamp(idx + Math.round((r() - 0.45) * 4), 0, sc.length - 1);
      const f = base * Math.pow(2, sc[idx] / 12);
      notes.push([i * stepT, stepT * (r() < 0.25 ? 2 : 0.9), f, 0.26]);
      if (r() < 0.3) notes.push([i * stepT, stepT * 0.9, f * 1.5, 0.12]);
    }
    return { notes, len: steps * stepT + 0.6, wave };
  }

  NS.alarmSystem = function (sys) {
    const { ctx, settings } = sys;
    let ac = null, master = null, loopT = null, playing = null;

    /* ---------- 音频（浏览器要求先有用户操作才能出声：首次点按时解锁） ---------- */
    function audio() {
      if (ac) return ac;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); master = ac.createGain(); master.connect(ac.destination); } catch (e) { ac = null; }
      return ac;
    }
    const unlock = () => { const a = audio(); if (a && a.state === 'suspended') a.resume().catch(() => {}); };
    ctx.listen(window, 'pointerdown', unlock, true);
    ctx.listen(window, 'keydown', unlock, true);
    function schedule(p, t0) {
      const vol = U.clamp(settings.ringVolume == null ? 0.6 : settings.ringVolume, 0.05, 1);
      p.notes.forEach(([st, dur, f, v]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = p.wave; o.frequency.value = f;
        const a = t0 + st;
        g.gain.setValueAtTime(0, a);
        g.gain.linearRampToValueAtTime(v * vol, a + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, a + dur + 0.08);
        o.connect(g); g.connect(master);
        o.start(a); o.stop(a + dur + 0.12);
      });
    }
    function play(name, o) {
      o = o || {};
      stop();
      const a = audio();
      if (!a) return;
      if (a.state === 'suspended') a.resume().catch(() => {});
      const p = pattern(name || '雷达');
      playing = name;
      master.gain.value = 1;
      let t = a.currentTime + 0.05;
      const once = () => { schedule(p, t); t += p.len; };
      once();
      if (o.loop) loopT = setInterval(() => { while (t < a.currentTime + 1.5) once(); }, 400);
      else loopT = setTimeout(() => { playing = null; }, p.len * 1000);
    }
    function stop() {
      clearInterval(loopT); clearTimeout(loopT); loopT = null; playing = null;
      if (master && ac) { // 快速淡出并换一个新的总线，旧音符全部丢掉
        try { master.gain.setTargetAtTime(0, ac.currentTime, 0.02); } catch (e) {}
        const old = master; setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 200);
        master = ac.createGain(); master.connect(ac.destination);
      }
    }
    /* 锁定声：一声短促的"咔嗒" */
    function click() {
      const a = audio(); if (!a) return;
      try {
        const n = Math.floor(a.sampleRate * 0.04), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
        const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = 0.5 * U.clamp(settings.ringVolume == null ? 0.6 : settings.ringVolume, 0.1, 1);
        src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start();
      } catch (e) {}
    }
    sys.tones = { names: NS.TONE_NAMES, play, stop, click, preview: n => play(n, { loop: false }), get playing() { return playing; } };
    ctx.cleanup(() => { stop(); try { ac && ac.close(); } catch (e) {} });

    /* ---------- 响铃界面 ---------- */
    NS.Z.alarm = 65; // 盖住锁屏和横幅，状态栏和灵动岛仍在上面
    const full = sys.layer('alarm', 'ios-alarm-full');
    let cur = null, autoT = null;
    function paintFull() {
      const d = new Date();
      full.innerHTML = '<div class="af-bg"></div><div class="af-in"><div class="af-kind">' + NS.sf(cur.kind === 'timer' ? 'timer' : 'alarm-fill', { size: 22, color: '#fff', knock: 'transparent', weight: 2.2 }) + '<span>' + U.esc(cur.kind === 'timer' ? '计时器' : '闹钟') + '</span></div>' +
        '<div class="af-time">' + d.getHours() + ':' + U.pad(d.getMinutes()) + '</div><div class="af-label">' + U.esc(cur.label) + '</div>' +
        '<div class="af-btns">' + (cur.kind === 'timer' ? '<button class="af-big" data-af="repeat">重复</button>' : cur.snooze ? '<button class="af-big" data-af="snooze">稍后提醒</button>' : '') +
        '<button class="af-stop" data-af="stop">停止</button></div></div>';
    }
    U.on(full, 'click', '[data-af]', (e, b) => act(b.getAttribute('data-af')));
    function islandAlert() {
      const isTimer = cur.kind === 'timer';
      sys.island.set('ring', {
        priority: 20, app: 'clock',
        lead: '<span class="isl-timer-ic">' + NS.sf(isTimer ? 'timer' : 'alarm-fill', { size: 19, color: '#ff9f0a', knock: 'transparent', weight: 2.2 }) + '</span>',
        trail: '<span class="isl-timer-t">' + U.esc(isTimer ? '完成' : cur.label) + '</span>',
        wide: true,
        expanded(el) {
          el.parentNode.style.setProperty('--ios-isl-h', '150px');
          el.innerHTML = '<div class="isl-ring"><div class="isl-ring-t"><span class="isl-ring-ic">' + NS.sf(isTimer ? 'timer' : 'alarm-fill', { size: 26, color: '#ff9f0a', knock: 'transparent', weight: 2.2 }) + '</span><div><small>' + (isTimer ? '计时器' : '闹钟') + '</small><b>' + U.esc(isTimer ? '计时结束' : cur.label) + '</b></div><em>' + cur.timeText + '</em></div>' +
            '<div class="isl-ring-b">' + (isTimer ? '<button data-act="repeat" class="o">重复</button>' : cur.snooze ? '<button data-act="snooze" class="o">稍后提醒</button>' : '') + '<button data-act="stop">停止</button></div></div>';
          U.on(el, 'click', '[data-act]', (e, b) => { e.stopPropagation(); act(b.getAttribute('data-act')); });
        }
      });
      setTimeout(() => sys.island.expand(), 60);
    }
    function ring(o) {
      if (cur) finish(false);
      const d = new Date();
      cur = Object.assign({ kind: 'alarm', label: '闹钟', sound: '雷达', snooze: true }, o, { timeText: d.getHours() + ':' + U.pad(d.getMinutes()) });
      play(cur.sound, { loop: true });
      NS.haptic(200);
      if (sys.state.screenOff && sys.wake) sys.wake();
      if (sys.state.locked || sys.state.mode === 'boot') { paintFull(); full.classList.add('on'); }
      else islandAlert();
      clearTimeout(autoT);
      autoT = setTimeout(() => { // 响 5 分钟没人理：停止并留一条通知
        const c = cur; finish(true);
        if (c) sys.notifs.push({ app: 'clock', title: c.kind === 'timer' ? '计时器' : '闹钟', body: (c.kind === 'timer' ? '计时结束' : c.label) + ' · ' + c.timeText });
      }, 5 * 60e3);
      sys.emit('ringing', cur);
    }
    function finish(silent) {
      stop();
      clearTimeout(autoT);
      full.classList.remove('on');
      sys.island.clear('ring');
      const c = cur; cur = null;
      if (!silent) sys.emit('ringing', null);
      return c;
    }
    function act(a) {
      const c = finish();
      if (!c) return;
      if (a === 'snooze') {
        const at = Date.now() + 9 * 60e3;
        const list = sys.store.get('snoozes', []); list.push({ at, label: c.label, sound: c.sound, id: c.id }); sys.store.set('snoozes', list);
        paintSnooze();
        sys.toast('已稍后提醒 9 分钟');
      } else if (a === 'repeat' && c.total) sys.clock.timer.start(c.total, c.label);
    }
    /* 稍后提醒倒计时显示在灵动岛 */
    function paintSnooze() {
      const list = sys.store.get('snoozes', []);
      if (!list.length) { sys.island.clear('snooze'); return; }
      const next = list.slice().sort((a, b) => a.at - b.at)[0];
      sys.island.set('snooze', { priority: 4, app: 'clock', lead: '<span class="isl-timer-ic">' + NS.sf('alarm-fill', { size: 18, color: '#ff9f0a', knock: 'transparent', weight: 2.2 }) + '</span>',
        trail: () => '<span class="isl-timer-t">' + NS.fmtDur(Math.max(0, next.at - Date.now()) + 999) + '</span>' });
    }
    sys.alarm = { ring, stop: () => act('stop'), snooze: () => act('snooze'), get ringing() { return cur; } };

    /* ---------- 调度 ---------- */
    let lastKey = '';
    ctx.interval(() => {
      const now = Date.now(), d = new Date(now);
      // 稍后提醒
      const sn = sys.store.get('snoozes', []);
      if (sn.length) {
        const due = sn.filter(x => x.at <= now);
        if (due.length) { sys.store.set('snoozes', sn.filter(x => x.at > now)); ring({ kind: 'alarm', label: due[0].label, sound: due[0].sound, snooze: true, id: due[0].id }); }
        paintSnooze(); sys.island.update('snooze', {});
      }
      // 闹钟（每分钟整点检查一次；页面卡顿时 0~4 秒内都算）
      const key = d.getHours() + ':' + d.getMinutes();
      if (key !== lastKey && d.getSeconds() < 5) {
        lastKey = key;
        const list = sys.clock.alarms;
        let changed = false;
        list.forEach(a => {
          if (!a.on || a.h !== d.getHours() || a.m !== d.getMinutes()) return;
          const days = Array.isArray(a.days) ? a.days : (a.rep === '工作日' ? [1, 2, 3, 4, 5] : a.rep === '每天' ? [0, 1, 2, 3, 4, 5, 6] : a.rep === '周末' ? [0, 6] : []);
          if (days.length && days.indexOf(d.getDay()) < 0) return;
          if (!days.length) { a.on = false; changed = true; } // 单次闹钟响过就关
          ring({ kind: 'alarm', label: a.label || '闹钟', sound: a.sound || '雷达', snooze: a.snooze !== false, id: a.id });
        });
        if (changed) sys.clock.setAlarms(list);
        // 睡眠计划的就寝提醒
        const sl = sys.store.get('sleepPlan', null);
        if (sl && sl.on && sl.remind) {
          const bt = (sl.bh * 60 + sl.bm - 15 + 1440) % 1440;
          if (bt === d.getHours() * 60 + d.getMinutes()) sys.notifs.push({ app: 'clock', title: '就寝时间', body: '还有 15 分钟就到就寝时间（' + sl.bh + ':' + U.pad(sl.bm) + '）。' });
        }
      }
    }, 1000);
    paintSnooze();
  };
})();
