/* ===========================================================
   Android · 时钟（闹钟 / 时钟 / 计时器 / 秒表 / 就寝）
   闹钟和计时器在后台服务里运行（关掉应用也会响）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, clamp, pad } = OSSim.u;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];

  function fmtDur(ms, cs) {
    ms = Math.max(0, ms);
    const t = Math.floor(ms / 1000), hh = Math.floor(t / 3600), mm = Math.floor(t / 60) % 60, ss = t % 60;
    let s = (hh ? hh + ':' + pad(mm) : pad(mm)) + ':' + pad(ss);
    if (cs) s += '<small>.' + pad(Math.floor(ms / 10) % 100) + '</small>';
    return s;
  }
  function daysText(days) {
    if (!days || !days.length) return '只响一次';
    if (days.length === 7) return '每天';
    if (days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))) return '工作日';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return '周末';
    return days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => '周' + WD[d]).join('、');
  }

  /* ---------- M3 时间选择器（表盘） ---------- */
  function timePicker(api, hh, mm) {
    let mode = 'h';
    const body = h('<div class="tp"><div class="tp-tt"><button class="tp-b on tnum" data-m="h"></button><span>:</span><button class="tp-b tnum" data-m="m"></button></div>' +
      '<div class="tp-dial"><svg class="tp-hand" viewBox="0 0 256 256"><line x1="128" y1="128"/><circle class="k" r="20"/><circle cx="128" cy="128" r="3"/></svg><div class="tp-nums"></div></div></div>');
    const dial = q('.tp-dial', body), nums = q('.tp-nums', body), svg = q('.tp-hand', body);
    const pos = (i, n, R) => { const a = i / n * Math.PI * 2; return [128 + Math.sin(a) * R, 128 - Math.cos(a) * R]; };
    function draw() {
      q('[data-m="h"]', body).textContent = pad(hh); q('[data-m="m"]', body).textContent = pad(mm);
      qa('.tp-b', body).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
      let html = '';
      if (mode === 'h') {
        for (let i = 0; i < 12; i++) { const p = pos(i, 12, 102); html += '<span class="' + (hh === i ? 'sel' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px">' + (i === 0 ? '00' : i) + '</span>'; }
        for (let i = 0; i < 12; i++) { const p = pos(i, 12, 66); html += '<span class="in' + (hh === i + 12 ? ' sel' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px">' + (i + 12) + '</span>'; }
      } else for (let i = 0; i < 12; i++) { const p = pos(i, 12, 102); html += '<span class="' + (mm === i * 5 ? 'sel' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px">' + pad(i * 5) + '</span>'; }
      nums.innerHTML = html;
      const p = mode === 'h' ? pos(hh % 12, 12, hh >= 12 ? 66 : 102) : pos(mm, 60, 102);
      const ln = q('line', svg), k = q('.k', svg);
      ln.setAttribute('x2', p[0]); ln.setAttribute('y2', p[1]); k.setAttribute('cx', p[0]); k.setAttribute('cy', p[1]);
    }
    function pick(e) {
      const r = dial.getBoundingClientRect(), sc = r.width / 256;
      const x = (e.clientX - r.left) / sc - 128, y = (e.clientY - r.top) / sc - 128;
      let a = Math.atan2(x, -y); if (a < 0) a += Math.PI * 2;
      if (mode === 'h') { const i = Math.round(a / (Math.PI / 6)) % 12; hh = Math.hypot(x, y) < 84 ? i + 12 : i; }
      else mm = Math.round(a / (Math.PI / 30)) % 60;
      draw();
    }
    dial.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); pick(e);
      const mv = ev => pick(ev);
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (mode === 'h') setTimeout(() => { mode = 'm'; draw(); }, 200); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    body.addEventListener('click', e => { const b = e.target.closest('.tp-b'); if (b) { mode = b.dataset.m; draw(); } });
    draw();
    return api.dialog({ title: '选择时间', body, focus: false, actions: [{ label: '取消', value: null }, { label: '确定', value: 'ok' }] }).then(v => v === 'ok' ? { h: hh, m: mm } : null);
  }

  NS.defineApp({
    id: 'clock', name: '时钟', py: 'shizhong', icon: 'clock', small: 'alarm.f',
    shortcuts: [{ label: '新建闹钟', icon: 'alarm_add', args: { tab: 'alarm', add: 1 } }, { label: '计时器', icon: 'hourglass_empty', args: { tab: 'timer' } }, { label: '秒表', icon: 'timer', args: { tab: 'stopwatch' } }],

    /* ---------- 后台服务 ---------- */
    service(sys) {
      const st = sys.ctx.store;
      const C = sys.clock = {
        alarms: () => st.get('app.clock.alarms', null) || [
          { id: 'a1', h: 7, m: 0, on: true, days: [1, 2, 3, 4, 5], label: '起床' },
          { id: 'a2', h: 8, m: 30, on: false, days: [0, 6], label: '' },
          { id: 'a3', h: 22, m: 30, on: false, days: [], label: '记得吃药' }],
        save: l => { st.set('app.clock.alarms', l); sys.emit('alarms'); sys.renderSB(); },
        timer: { total: 0, endAt: 0, remain: 0, running: false, done: false },
        sw: { start: 0, acc: 0, running: false, laps: [] }
      };
      C.next = function () {
        const now = new Date(); let best = null;
        C.alarms().filter(a => a.on).forEach(a => {
          for (let d = 0; d < 8; d++) {
            const t = new Date(now); t.setDate(now.getDate() + d); t.setHours(a.h, a.m, 0, 0);
            if (t <= now) continue;
            if (a.days && a.days.length && !a.days.includes(t.getDay())) continue;
            if (!best || t < best.t) best = { t, a };
            break;
          }
        });
        return best;
      };
      sys.alarmSet = () => { const n = C.next(); return n ? '周' + WD[n.t.getDay()] + ' ' + pad(n.t.getHours()) + ':' + pad(n.t.getMinutes()) : ''; };
      let lastFire = '';
      sys.ctx.interval(() => {
        const d = new Date(), key = d.getHours() + ':' + d.getMinutes();
        if (key !== lastFire) {
          const l = C.alarms();
          const hit = l.find(a => a.on && a.h === d.getHours() && a.m === d.getMinutes() && (!a.days || !a.days.length || a.days.includes(d.getDay())));
          if (hit) { lastFire = key; if (!hit.days || !hit.days.length) { hit.on = false; C.save(l); } ring('alarm', hit); }
        }
        const T = C.timer;
        if (T.running && Date.now() >= T.endAt && !T.done) { T.done = true; T.running = false; ring('timer'); }
      }, 500);
      function ring(kind, a) {
        if (sys.state === 'aod') sys.lock.wake();
        const d = new Date();
        const el = h('<div class="ck-ring a-modal"><div class="cr-in"><div class="cr-ic">' + sys.ic(kind === 'alarm' ? 'alarm.f' : 'hourglass_empty.f', 's36') + '</div>' +
          '<div class="cr-t tnum">' + (kind === 'alarm' ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '时间到') + '</div><div class="cr-l">' + esc(kind === 'alarm' ? (a.label || '闹钟') : '计时器') + '</div>' +
          '<div class="cr-acts"><button class="m-btn tonal lg rp" data-x="snooze">' + (kind === 'alarm' ? '贪睡' : '+1:00') + '</button><button class="m-btn lg rp" data-x="stop">停止</button></div></div></div>');
        sys.layers.ovl.appendChild(el);
        const nid = sys.notify({ app: 'clock', title: kind === 'alarm' ? '闹钟 ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : '计时器', text: kind === 'alarm' ? (a.label || '闹钟正在响铃') : '时间到', ongoing: true, silent: true });
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-x]'); if (!b) return;
          el.classList.add('out'); setTimeout(() => el.remove(), 250); sys.unnotify(nid);
          if (b.dataset.x === 'snooze') {
            if (kind === 'alarm') { sys.toast('闹钟已推迟 10 分钟'); sys.ctx.timeout(() => ring('alarm', a), 600000); }
            else { C.timer = { total: 60000, endAt: Date.now() + 60000, remain: 60000, running: true, done: false }; sys.emit('timer'); }
          } else if (kind === 'timer') { C.timer = { total: 0, endAt: 0, remain: 0, running: false, done: false }; sys.emit('timer'); }
        });
      }
      sys.renderSB();
    },

    render(view, api, args) {
      const { sys, ui, ic } = api;
      const C = sys.clock;
      const TABS = [{ id: 'alarm', label: '闹钟', icon: 'alarm', iconF: 'alarm.f' }, { id: 'clock', label: '时钟', icon: 'schedule', iconF: 'schedule.f' },
        { id: 'timer', label: '计时器', icon: 'hourglass_empty', iconF: 'hourglass_empty.f' }, { id: 'stopwatch', label: '秒表', icon: 'timer', iconF: 'timer.f' }, { id: 'bedtime', label: '就寝', icon: 'bedtime', iconF: 'bedtime.f' }];
      let tab = (args && args.tab) || api.store.get('tab', 'alarm');
      view.innerHTML = '<div class="m-page ck with-navbar"><div class="m-topbar"><div class="m-title"></div><button class="m-icbtn rp" data-x="more">' + ic('more_vert') + '</button></div>' +
        '<div class="m-body scroll ck-body"></div><button class="m-fab ck-fab rp"></button>' + ui.navbar(TABS, tab) + '</div>';
      const body = q('.ck-body', view), fab = q('.ck-fab', view), title = q('.m-title', view);
      ui.bindNav(view, id => { tab = id; api.store.set('tab', id); show(); });
      q('[data-x="more"]', view).addEventListener('click', e => api.menu(e.currentTarget, [{ label: '设置' }, { label: '发送反馈' }, { label: '帮助' }]).then(it => { if (it) api.toast(it.label); }));
      let tick = null;
      const offs = [sys.on('alarms', () => { if (tab === 'alarm') show(true); }), sys.on('timer', () => { if (tab === 'timer') show(true); })];
      api.on('destroy', () => { offs.forEach(f => f()); if (tick) clearInterval(tick); });

      function show(quiet) {
        title.textContent = TABS.find(t => t.id === tab).label;
        body.className = 'm-body scroll ck-body t-' + tab;
        if (tick) { clearInterval(tick); tick = null; }
        fab.className = 'm-fab ck-fab rp'; fab.innerHTML = ''; fab.onclick = null;
        ({ alarm: showAlarms, clock: showClock, timer: showTimer, stopwatch: showSW, bedtime: showBed })[tab]();
        if (!quiet) body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.2,0,0,1)' });
      }

      /* 闹钟 */
      let openId = null;
      function showAlarms() {
        const l = C.alarms();
        body.innerHTML = l.map(a => '<div class="ck-al' + (a.on ? ' on' : '') + (openId === a.id ? ' open' : '') + '" data-id="' + a.id + '">' +
          '<div class="al-top"><div class="al-l">' + esc(a.label || '') + '</div>' + ic('keyboard_arrow_down', 'al-ex') + '</div>' +
          '<div class="al-row"><div class="al-t tnum" data-x="time">' + pad(a.h) + ':' + pad(a.m) + '</div>' + ui.sw(a.on, 'data-x="sw"') + '</div>' +
          (openId === a.id ? '<div class="al-days">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button class="al-dy rp' + ((a.days || []).includes(d) ? ' on' : '') + '" data-d="' + d + '">' + WD[d] + '</button>').join('') + '</div>' +
            '<div class="al-opt rp" data-x="label">' + ic('label', 's20') + '<span>' + esc(a.label || '添加标签') + '</span></div>' +
            '<div class="al-opt rp">' + ic('notifications', 's20') + '<span>默认（日出）</span></div>' +
            '<div class="al-opt rp" data-x="del">' + ic('delete', 's20') + '<span>删除</span></div>' : '<div class="al-d">' + esc(daysText(a.days)) + '</div>') + '</div>').join('') + '<div style="height:110px"></div>';
        qa('.m-switch', body).forEach(s => s.addEventListener('click', e => e.preventDefault()));
        fab.classList.add('ctr'); fab.innerHTML = ic('add', 's32'); fab.onclick = addAlarm;
      }
      body.addEventListener('click', e => {
        if (tab !== 'alarm') return;
        const card = e.target.closest('.ck-al'); if (!card) return;
        const l = C.alarms(), a = l.find(x => x.id === card.dataset.id); if (!a) return;
        const x = e.target.closest('[data-x]'), dy = e.target.closest('.al-dy');
        if (x && x.dataset.x === 'sw') { a.on = !a.on; C.save(l); if (a.on) api.toast('闹钟将在 ' + untilText(a) + '后响铃'); return; }
        if (x && x.dataset.x === 'time') { timePicker(api, a.h, a.m).then(r => { if (r) { a.h = r.h; a.m = r.m; a.on = true; C.save(l); api.toast('闹钟将在 ' + untilText(a) + '后响铃'); } }); return; }
        if (x && x.dataset.x === 'del') { const keep = l.slice(); C.save(l.filter(y => y !== a)); api.snack('已删除闹钟', { action: '撤消', onAction: () => C.save(keep) }); return; }
        if (x && x.dataset.x === 'label') { api.dialog({ title: '标签', html: '<label class="m-field"><input value="' + esc(a.label || '') + '" placeholder=" "><label>标签</label></label>', actions: [{ label: '取消' }, { label: '确定', onClick: d => { a.label = q('input', d).value.trim(); C.save(l); } }] }); return; }
        if (dy) { const d = +dy.dataset.d; a.days = a.days || []; if (a.days.includes(d)) a.days = a.days.filter(z => z !== d); else a.days.push(d); C.save(l); return; }
        openId = openId === a.id ? null : a.id; showAlarms();
      });
      function untilText(a) {
        const nx = new Date(); const t = new Date(nx); t.setHours(a.h, a.m, 0, 0); if (t <= nx) t.setDate(t.getDate() + 1);
        const m = Math.round((t - nx) / 60000); return (m >= 60 ? Math.floor(m / 60) + ' 小时 ' : '') + (m % 60) + ' 分钟';
      }
      function addAlarm() {
        const d = new Date();
        timePicker(api, d.getHours(), d.getMinutes()).then(r => {
          if (!r) return;
          const l = C.alarms(); const a = { id: 'a' + Date.now(), h: r.h, m: r.m, on: true, days: [], label: '' };
          l.push(a); l.sort((x, y) => x.h * 60 + x.m - y.h * 60 - y.m); openId = a.id; C.save(l);
          api.toast('闹钟将在 ' + untilText(a) + '后响铃');
        });
      }

      /* 时钟 */
      const CITIES = [['东京', 9], ['伦敦', 0], ['纽约', -5], ['悉尼', 11]];
      function showClock() {
        body.innerHTML = '<div class="ck-big"><div class="cb-t tnum"></div><div class="cb-d"></div></div><div class="ck-cities"></div>';
        const draw = () => {
          const d = new Date(), utc = d.getTime() + d.getTimezoneOffset() * 60000, loc = -d.getTimezoneOffset() / 60;
          q('.cb-t', body).innerHTML = sys.fmtTime(d) + '<span class="cb-s">' + pad(d.getSeconds()) + '</span>';
          q('.cb-d', body).innerHTML = (d.getMonth() + 1) + '月' + d.getDate() + '日' + OSSim.u.WD_S[d.getDay()] + (sys.alarmSet() ? '<span class="cb-al">' + ic('alarm', 's16') + sys.alarmSet() + '</span>' : '');
          q('.ck-cities', body).innerHTML = CITIES.map(c => { const t = new Date(utc + c[1] * 3600e3), diff = c[1] - loc; return '<div class="ck-city"><div><b>' + c[0] + '</b><span>' + (diff === 0 ? '与本地时间相同' : (diff > 0 ? '早 ' : '晚 ') + Math.abs(diff) + ' 小时') + (t.getDate() !== d.getDate() ? (t > d ? '，明天' : '，昨天') : '，今天') + '</span></div><div class="cc-t tnum">' + sys.fmtTime(t) + '</div></div>'; }).join('');
        };
        draw(); tick = setInterval(draw, 1000);
        fab.classList.add('ctr'); fab.innerHTML = ic('public', 's28'); fab.onclick = () => api.toast('添加城市需要联网（模拟）');
      }

      /* 计时器 */
      let digits = '';
      function showTimer() {
        const T = C.timer;
        if (!T.running && !T.remain) {
          const dd = digits.padStart(6, '0');
          body.innerHTML = '<div class="tm-disp' + (digits ? ' has' : '') + '"><span class="tnum">' + dd.slice(0, 2) + '<small>时</small></span><span class="tnum">' + dd.slice(2, 4) + '<small>分</small></span><span class="tnum">' + dd.slice(4) + '<small>秒</small></span><button class="m-icbtn rp" data-k="bk">' + ic('backspace') + '</button></div>' +
            '<div class="tm-pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map(k => '<button class="tk rp" data-k="' + k + '">' + k + '</button>').join('') + '</div>';
          if (digits) { fab.classList.add('ctr', 'lg'); fab.innerHTML = ic('play_arrow', 's36'); fab.onclick = startTimer; } else fab.classList.add('hide');
          return;
        }
        body.innerHTML = '<div class="tm-run"><div class="tm-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" cx="100" cy="100" r="92"/></svg><div class="tm-in"><div class="tm-lb">计时器</div><div class="tm-left tnum"></div><button class="m-btn tonal rp" data-k="plus">+1:00</button></div></div>' +
          '<div class="tm-acts"><button class="m-btn tonal lg rp" data-k="reset">' + ic('restart_alt') + '重置</button></div></div>';
        fab.classList.add('ctr', 'lg'); fab.innerHTML = ic(T.running ? 'pause' : 'play_arrow', 's36');
        fab.onclick = () => { if (T.running) { T.remain = T.endAt - Date.now(); T.running = false; } else { T.endAt = Date.now() + T.remain; T.running = true; T.done = false; } sys.emit('timer'); };
        const fg = q('.fg', body), C2 = 2 * Math.PI * 92;
        fg.style.strokeDasharray = C2;
        const draw = () => { const left = T.running ? T.endAt - Date.now() : T.remain; q('.tm-left', body).innerHTML = fmtDur(left + 999); fg.style.strokeDashoffset = C2 * (1 - clamp(left / (T.total || 1), 0, 1)); q('.tm-ring', body).classList.toggle('paused', !T.running); };
        draw(); tick = setInterval(draw, 100);
      }
      function startTimer() {
        const dd = digits.padStart(6, '0'), ms = ((+dd.slice(0, 2)) * 3600 + (+dd.slice(2, 4)) * 60 + (+dd.slice(4))) * 1000;
        if (!ms) return;
        C.timer = { total: ms, endAt: Date.now() + ms, remain: ms, running: true, done: false }; digits = ''; sys.emit('timer');
      }
      body.addEventListener('click', e => {
        if (tab !== 'timer') return;
        const k = e.target.closest('[data-k]'); if (!k) return;
        const T = C.timer, key = k.dataset.k;
        if (key === 'bk') digits = digits.slice(0, -1);
        else if (key === 'plus') { T.total += 60000; if (T.running) T.endAt += 60000; else T.remain += 60000; }
        else if (key === 'reset') { C.timer = { total: 0, endAt: 0, remain: 0, running: false, done: false }; }
        else if (digits.length < 6) digits = (digits + key).replace(/^0+/, '').slice(0, 6);
        show(true);
      });

      /* 秒表 */
      function showSW() {
        const W = C.sw;
        const el = () => W.acc + (W.running ? Date.now() - W.start : 0);
        body.innerHTML = '<div class="sw-wrap"><div class="sw-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="dot" r="6"/></svg><div class="sw-t tnum"></div></div>' +
          '<div class="sw-laps">' + W.laps.map((l, i) => '<div class="sw-lap"><span>#' + (W.laps.length - i) + '</span><span class="tnum">' + fmtDur(l.d, true) + '</span><span class="tnum">' + fmtDur(l.t, true) + '</span></div>').join('') + '</div>' +
          '<div class="sw-btns"><button class="m-btn tonal lg rp" data-s="left">' + (W.running ? '计次' : '重置') + '</button></div></div>';
        q('[data-s="left"]', body).classList.toggle('hidden', !W.running && !W.acc);
        fab.classList.add('ctr', 'lg'); fab.innerHTML = ic(W.running ? 'pause' : 'play_arrow', 's36');
        fab.onclick = () => { if (W.running) { W.acc += Date.now() - W.start; W.running = false; } else { W.start = Date.now(); W.running = true; } show(true); };
        q('[data-s="left"]', body).onclick = () => {
          if (W.running) { const t = el(); W.laps.unshift({ t, d: t - (W.laps[0] ? W.laps[0].t : 0) }); }
          else { W.acc = 0; W.laps = []; }
          show(true);
        };
        const dot = q('.dot', body);
        const draw = () => { const t = el(); q('.sw-t', body).innerHTML = fmtDur(t, true); const a = (t % 60000) / 60000 * Math.PI * 2; dot.setAttribute('cx', 100 + Math.sin(a) * 92); dot.setAttribute('cy', 100 - Math.cos(a) * 92); };
        draw(); if (W.running) tick = setInterval(draw, 33);
      }

      /* 就寝 */
      function showBed() {
        const on = api.store.get('bed', true);
        body.innerHTML = '<div class="bd-card"><div class="bd-sky"><div class="bd-moon"></div><i></i><i></i><i></i></div><div class="bd-row"><div><span>' + ic('bedtime', 's20') + '就寝时间</span><b class="tnum">23:00</b></div><div><span>' + ic('sunny', 's20') + '起床</span><b class="tnum">07:00</b></div></div>' +
          '<div class="bd-sl">睡眠时间：8 小时 · 每天</div><div class="bd-sw"><span>就寝模式</span>' + ui.sw(on) + '</div></div>' +
          '<div class="bd-tip">' + ic('info', 's20') + '<span>在就寝时间开启勿扰模式并把屏幕调成灰度，帮助您规律作息。</span></div>';
        q('.m-switch', body).addEventListener('click', e => { e.preventDefault(); const v = !api.store.get('bed', true); api.store.set('bed', v); q('input', body).checked = v; api.toast(v ? '已开启就寝模式' : '已关闭就寝模式'); });
        fab.classList.add('hide');
      }

      show();
      api.on('args', a => { if (a && a.tab) { tab = a.tab; qa('.m-nav-it', view).forEach(x => x.classList.toggle('on', x.dataset.nav === tab)); show(); if (a.add) addAlarm(); } });
      if (args && args.add) setTimeout(addAlarm, 400);
    }
  });
})();
