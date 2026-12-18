/* ===========================================================
   ChromeOS · apps/clock.js —— 时钟：世界时钟 / 闹钟（到点真响）/ 计时器 / 秒表
   闹钟和计时器由外壳后台检查（NS.inits），应用关闭后也会响；响铃用 WebAudio 合成，音量跟随系统音量。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const CITIES = [['北京', 8], ['东京', 9], ['伦敦', 0], ['纽约', -5], ['洛杉矶', -8], ['巴黎', 1], ['悉尼', 11], ['迪拜', 4]];
  const pad = n => (n < 10 ? '0' : '') + n;
  const DAYS = ['日', '一', '二', '三', '四', '五', '六'];

  NS.inits = NS.inits || [];
  NS.inits.push(function (S) {
    const st = { ring: null, timer: null };
    S.clock = { st, ringing: () => !!st.ring };
    const get = () => S.store.get('clock', { alarms: [], timer: null });
    const put = v => S.store.set('clock', v);
    let actx = null, beepT = null;
    function beep() {
      const v = S.vol() || 0.5; try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
        [0, 0.18, 0.36].forEach(t => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = 1040; g.gain.setValueAtTime(0.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.12 * v, actx.currentTime + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.12); o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.15); });
      } catch (e) {}
    }
    S.clock.ringNow = function (title, body) {
      if (st.ring) return; beep(); beepT = setInterval(beep, 1200);
      const d = NS.ui.dialog({ title, icon: 'alarm' in NS.SYM ? 'alarm' : 'schedule', body: '<div class="dl-text">' + esc(body) + '</div>', buttons: [{ label: '稍后提醒（5 分钟）', kind: 'text', value: 'snz' }, { label: '关闭', kind: 'primary', value: 'ok' }], dismiss: false });
      st.ring = d;
      S.notify({ app: '时钟', appId: 'clock', icon: 'schedule', iconUrl: S.iconUrl('clock'), title, body, tag: 'clock-ring' });
      d.promise.then(v => { clearInterval(beepT); st.ring = null; if (v === 'snz') { const c = get(); c.snooze = Date.now() + 5 * 60000; c.snoozeT = title; put(c); } });
    };
    let lastMin = -1;
    S.ctx.interval(() => {
      if (!S.session) return; const c = get(), now = new Date();
      if (c.timer && c.timer.end && now.getTime() >= c.timer.end) { c.timer = null; put(c); S.clock.ringNow('计时器', '计时结束了'); S.emit('clock'); }
      if (c.snooze && now.getTime() >= c.snooze) { const t = c.snoozeT; c.snooze = 0; put(c); S.clock.ringNow(t || '闹钟', '稍后提醒'); }
      const key = now.getHours() * 60 + now.getMinutes();
      if (key !== lastMin) {
        lastMin = key;
        c.alarms.forEach(a => { if (a.on && a.h === now.getHours() && a.m === now.getMinutes() && (!a.days.length || a.days.indexOf(now.getDay()) >= 0)) { S.clock.ringNow(a.label || '闹钟', pad(a.h) + ':' + pad(a.m)); if (!a.days.length) { a.on = false; put(c); S.emit('clock'); } } });
      }
    }, 1000);
  });

  NS.defineApp({
    id: 'clock', name: '时钟', w: 480, h: 600, minW: 380, minH: 460, keywords: ['clock', 'alarm', '闹钟', '计时器', '秒表', 'shizhong'],
    render(body, api) {
      const S = api.S; let tab = api.opts.tab || 'world';
      body.classList.add('cr-clock');
      body.innerHTML = '<div class="ck-tabs">' + [['world', '世界时钟', 'public'], ['alarm', '闹钟', 'schedule'], ['timer', '计时器', 'timer'], ['sw', '秒表', 'speed']].map(t => '<button data-t="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></button>').join('') + '</div><div class="ck-main"></div>';
      const main = q('.ck-main', body);
      const get = () => S.store.get('clock', { alarms: [], timer: null }), put = v => S.store.set('clock', v);
      let tick = null, sw = { run: false, t0: 0, acc: 0, laps: [] };
      const analog = d => { const hh = d.getHours() % 12, mm = d.getMinutes(), ss = d.getSeconds(); let t = ''; for (let i = 0; i < 12; i++) t += '<line x1="50" y1="6" x2="50" y2="' + (i % 3 ? 10 : 13) + '" transform="rotate(' + i * 30 + ' 50 50)" stroke="currentColor" stroke-width="' + (i % 3 ? 1 : 2) + '"/>';
        return '<svg viewBox="0 0 100 100" class="ck-an"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>' + t + '<line x1="50" y1="50" x2="50" y2="28" stroke="currentColor" stroke-width="4" stroke-linecap="round" transform="rotate(' + (hh * 30 + mm / 2) + ' 50 50)"/><line x1="50" y1="50" x2="50" y2="16" stroke="currentColor" stroke-width="3" stroke-linecap="round" transform="rotate(' + mm * 6 + ' 50 50)"/><line x1="50" y1="56" x2="50" y2="12" stroke="var(--cr-primary)" stroke-width="1.5" transform="rotate(' + ss * 6 + ' 50 50)"/><circle cx="50" cy="50" r="3" fill="var(--cr-primary)"/></svg>'; };
      function world() {
        const paint = () => { const now = new Date(), utc = now.getTime() + now.getTimezoneOffset() * 60000;
          main.innerHTML = '<div class="ck-hero">' + analog(now) + '<div class="ck-big">' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + '<small>:' + pad(now.getSeconds()) + '</small></div><div class="ck-sub">' + OSSim.u.fmtDate(now, 'M月D日 dddd') + ' · 本地时间</div></div><div class="ck-list">' +
            CITIES.map(c => { const d = new Date(utc + c[1] * 3600000), off = c[1] - (-now.getTimezoneOffset() / 60); return '<div class="ck-row"><b>' + c[0] + '</b><span class="dim">' + (d.getDate() === now.getDate() ? '今天' : d.getDate() > now.getDate() ? '明天' : '昨天') + ' ' + (off >= 0 ? '+' : '') + off + ' 小时</span><span class="sp"></span><span class="ck-t">' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</span></div>'; }).join('') + '</div>'; };
        paint(); tick = setInterval(paint, 1000);
      }
      function alarm() {
        const c = get();
        main.innerHTML = '<div class="ck-head"><b>闹钟</b><span class="sp"></span><button class="cr-btn tonal" data-a="add">' + ic('add') + '新建闹钟</button></div><div class="ck-list">' +
          (c.alarms.length ? c.alarms.map((a, i) => '<div class="ck-al' + (a.on ? '' : ' off') + '"><div class="ck-albig">' + pad(a.h) + ':' + pad(a.m) + '</div><div class="ck-alin"><b>' + esc(a.label || '闹钟') + '</b><small>' + (a.days.length ? (a.days.length === 7 ? '每天' : '周' + a.days.map(d => DAYS[d]).join('、')) : '仅一次') + '</small></div><span class="sp"></span>' +
            '<button class="cr-ib" data-a="edit" data-i="' + i + '" title="编辑">' + ic('edit') + '</button><button class="cr-ib" data-a="del" data-i="' + i + '" title="删除">' + ic('delete') + '</button>' + NS.ui.sw(a.on, 'data-a="tog" data-i="' + i + '"') + '</div>').join('') : '<div class="ck-empty">' + ic('schedule') + '<span>还没有闹钟</span></div>') + '</div>';
      }
      function editAlarm(i) {
        const c = get(), a = i == null ? { h: 7, m: 0, label: '', days: [1, 2, 3, 4, 5], on: true } : c.alarms[i];
        const d = NS.ui.dialog({ title: i == null ? '新建闹钟' : '编辑闹钟', body: '<div class="ck-ed"><input class="cr-input h" type="number" min="0" max="23" value="' + a.h + '"><b>:</b><input class="cr-input m" type="number" min="0" max="59" value="' + a.m + '"></div><label class="cr-field"><span class="fl">标签</span><input class="cr-input lab" value="' + esc(a.label) + '"></label><div class="ck-days">' + DAYS.map((x, k) => '<button class="ck-d' + (a.days.indexOf(k) >= 0 ? ' on' : '') + '" data-d="' + k + '">' + x + '</button>').join('') + '</div><div class="dl-hint">不选星期表示只响一次</div>',
          buttons: [{ label: '取消', kind: 'text', value: null }, { label: '保存', kind: 'primary', value: '__ok', action: b => { a.h = Math.max(0, Math.min(23, +q('.h', b).value | 0)); a.m = Math.max(0, Math.min(59, +q('.m', b).value | 0)); a.label = q('.lab', b).value.trim(); a.days = qa('.ck-d.on', b).map(x => +x.getAttribute('data-d')); } }] });
        d.body.addEventListener('click', e => { const b = e.target.closest('.ck-d'); if (b) b.classList.toggle('on'); });
        d.promise.then(v => { if (v !== '__ok') return; a.on = true; if (i == null) c.alarms.push(a); put(c); S.toast('闹钟已设置为 ' + pad(a.h) + ':' + pad(a.m), { icon: 'schedule' }); alarm(); });
      }
      function timer() {
        const paint = () => { const c = get(), t = c.timer; let left = 0;
          if (t) left = t.end ? Math.max(0, t.end - Date.now()) : t.left;
          const s = Math.ceil(left / 1000);
          main.innerHTML = '<div class="ck-hero"><div class="ck-big' + (t ? '' : ' edit') + '">' + (t ? pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) : '<input class="th" type="number" min="0" max="99" value="0">:<input class="tm" type="number" min="0" max="59" value="5">:<input class="ts" type="number" min="0" max="59" value="0">') + '</div></div>' +
            '<div class="ck-ctl">' + (t ? (t.end ? '<button class="cr-btn tonal" data-a="tpause">' + ic('pause') + '暂停</button>' : '<button class="cr-btn primary" data-a="tresume">' + ic('play_arrow') + '继续</button>') + '<button class="cr-btn text" data-a="tcancel">取消</button>' : '<button class="cr-btn primary" data-a="tstart">' + ic('play_arrow') + '开始</button>') + '</div>' +
            (t ? '' : '<div class="ck-presets">' + [1, 5, 10, 15, 30].map(m => '<button class="cr-btn outline sm" data-a="tpre" data-m="' + m + '">' + m + ' 分钟</button>').join('') + '</div>'); };
        if (!get().timer) paint(); else { paint(); }
        tick = setInterval(() => { const t = get().timer; if (t && t.end || (!t && q('.ck-big:not(.edit)', main))) paint(); }, 500);
      }
      const fmtSw = ms => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(Math.floor(ms / 10) % 100);
      function stopwatch() {
        const paint = () => { const ms = sw.acc + (sw.run ? Date.now() - sw.t0 : 0);
          main.innerHTML = '<div class="ck-hero"><div class="ck-big sw">' + fmtSw(ms) + '</div></div><div class="ck-ctl">' + (sw.run ? '<button class="cr-btn tonal" data-a="lap">' + ic('flag' in NS.SYM ? 'flag' : 'pin') + '计圈</button><button class="cr-btn primary" data-a="spause">' + ic('pause') + '暂停</button>' : '<button class="cr-btn primary" data-a="sstart">' + ic('play_arrow') + (ms ? '继续' : '开始') + '</button>' + (ms ? '<button class="cr-btn text" data-a="sreset">重置</button>' : '')) + '</div>' +
            '<div class="ck-list">' + sw.laps.slice().reverse().map((l, i) => '<div class="ck-row"><b>第 ' + (sw.laps.length - i) + ' 圈</b><span class="sp"></span><span class="ck-t">' + fmtSw(l) + '</span></div>').join('') + '</div>'; };
        paint(); tick = setInterval(() => { if (sw.run) { const e = q('.sw', main); if (e) e.textContent = fmtSw(sw.acc + Date.now() - sw.t0); } }, 40); main._paintSw = paint;
      }
      function show(t) { clearInterval(tick); tab = t; qa('.ck-tabs button', body).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === t)); ({ world, alarm, timer, sw: stopwatch })[t](); }
      body.addEventListener('click', e => {
        const tb = e.target.closest('.ck-tabs button'); if (tb) { show(tb.getAttribute('data-t')); return; }
        const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a'), c = get(), i = +b.getAttribute('data-i');
        if (a === 'add') editAlarm(null); else if (a === 'edit') editAlarm(i); else if (a === 'del') { c.alarms.splice(i, 1); put(c); alarm(); }
        else if (a === 'tog') return;
        else if (a === 'tstart') { const s = (+q('.th', main).value | 0) * 3600 + (+q('.tm', main).value | 0) * 60 + (+q('.ts', main).value | 0); if (s <= 0) { S.toast('请先设置时长'); return; } c.timer = { end: Date.now() + s * 1000 }; put(c); show('timer'); }
        else if (a === 'tpre') { q('.th', main).value = 0; q('.tm', main).value = +b.getAttribute('data-m'); q('.ts', main).value = 0; }
        else if (a === 'tpause') { c.timer = { left: Math.max(0, c.timer.end - Date.now()) }; put(c); show('timer'); }
        else if (a === 'tresume') { c.timer = { end: Date.now() + c.timer.left }; put(c); show('timer'); }
        else if (a === 'tcancel') { c.timer = null; put(c); show('timer'); }
        else if (a === 'sstart') { sw.run = true; sw.t0 = Date.now(); main._paintSw(); } else if (a === 'spause') { sw.acc += Date.now() - sw.t0; sw.run = false; main._paintSw(); }
        else if (a === 'sreset') { sw = { run: false, t0: 0, acc: 0, laps: [] }; main._paintSw(); } else if (a === 'lap') { sw.laps.push(sw.acc + Date.now() - sw.t0); main._paintSw(); }
      });
      body.addEventListener('change', e => { const t = e.target.closest('[data-a="tog"]'); if (t) { const c = get(), i = +t.getAttribute('data-i'); c.alarms[i].on = t.querySelector('input').checked; put(c); alarm(); } });
      api.onClose(() => clearInterval(tick));
      show(tab);
    }
  });
})();
