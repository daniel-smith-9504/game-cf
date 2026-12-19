/* Win10 · 闹钟和时钟：闹钟（后台真响铃 + 通知）、计时器、秒表、世界时钟 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc, fmtDate } = OSSim.u;
  const pad = n => String(n).padStart(2, '0');

  /* 响铃 secs 秒，返回 stop()（点"关闭/推迟"时立即停） */
  function beep(sys, secs) {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)(); let i = 0, done = false;
      const stop = () => { if (done) return; done = true; clearInterval(t); try { a.close(); } catch (e) {} };
      const t = setInterval(() => { if (i++ >= secs * 2) { stop(); return; } const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.type = 'sine'; o.frequency.value = i % 2 ? 880 : 660; g.gain.value = sys.cfg().muted ? 0 : sys.cfg().volume / 100 * .35; o.start(); o.stop(a.currentTime + .22); }, 500);
      sys.ctx.cleanup(stop);
      return stop;
    } catch (e) { return () => {}; }
  }
  /* 后台闹钟 / 计时器检查（在 mount 里调用） */
  NS.mkAlarms = function (sys) {
    const store = sys.store;
    let fired = {};
    const snoozes = [];         // 推迟的闹钟：只在内存里再响一次，不改闹钟本身的时间
    function ring(name, hm) {
      const stop = beep(sys, 60);
      sys.action.notify({ title: '闹钟: ' + name, body: hm, app: 'clock', priority: true });
      sys.ui.msgbox({ title: '闹钟', icon: 'info', inst: name, text: hm + ' 时间到了', buttons: ['关闭', '推迟 5 分钟'] }).then(r => {
        stop();
        if (r === '推迟 5 分钟') snoozes.push({ at: Date.now() + 300000, name, hm });
      });
    }
    sys.ctx.interval(() => {
      for (let i = snoozes.length - 1; i >= 0; i--) if (Date.now() >= snoozes[i].at) { const s = snoozes.splice(i, 1)[0]; ring(s.name, s.hm); }
      const n = sys.now(), key = n.getFullYear() + '-' + n.getMonth() + '-' + n.getDate() + ' ' + n.getHours() + ':' + n.getMinutes();
      const list = store.get('alarms', []); let ch = false;
      list.forEach(a => {
        if (!a.on || a.h !== n.getHours() || a.m !== n.getMinutes() || fired[a.id] === key) return;
        const day = n.getDay(); if (a.days && a.days.length && a.days.indexOf(day) < 0) return;
        fired[a.id] = key; if (!a.days || !a.days.length) { a.on = false; ch = true; }
        ring(a.name || '闹钟', pad(a.h) + ':' + pad(a.m));
      });
      if (ch) { store.set('alarms', list); sys.emit('alarms'); }
      const tm = store.get('timers', []);
      tm.forEach(t => { if (t.end && Date.now() >= t.end && !t.done) { t.done = true; store.set('timers', tm); beep(sys, 6); sys.action.notify({ title: '计时器', body: (t.name || '计时器') + ' 时间到', app: 'clock', priority: true }); sys.emit('alarms'); } });
    }, 1000);
  };

  NS.defineApp({
    id: 'clock', name: '闹钟和时钟', icon: 'clock', chrome: 'uwp', dark: true, keywords: 'clock alarm timer 闹钟 计时器 秒表 世界时钟', w: 760, h: 540, minW: 420, minH: 380, single: true, title: '闹钟和时钟',
    reuse: (w, a) => w.api && w.api.tab && w.api.tab(a.tab),
    render(body, api) {
      const { sys } = api, st = sys.store;
      let tab = api.args.tab || 'alarm', sw = st.get('sw', { run: false, t0: 0, acc: 0, laps: [] });
      const ZONES = [['北京', 480], ['东京', 540], ['伦敦', 0], ['纽约', -300], ['洛杉矶', -480], ['悉尼', 600]];
      body.innerHTML = '<div class="ck"><div class="ck-n"></div><div class="ck-c"></div></div>';
      const nav = body.querySelector('.ck-n'), c = body.querySelector('.ck-c');
      const tabs = [['alarm', '闹钟', 'alarm'], ['world', '世界时钟', 'globe'], ['timer', '计时器', 'timer'], ['sw', '秒表', 'stopwatch']];
      const fmtMs = ms => { const s = ms / 1000; return pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60)) + '.' + pad(Math.floor(ms % 1000 / 10)); };
      const fmtT = s => pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(Math.floor(s % 60));
      function draw() {
        nav.innerHTML = tabs.map(t => '<div class="' + (t[0] === tab ? 'on' : '') + '" data-t="' + t[0] + '">' + NS.g(t[2], 18) + '<span>' + t[1] + '</span></div>').join('');
        if (tab === 'alarm') {
          const l = st.get('alarms', []);
          c.innerHTML = '<h1>闹钟</h1><div class="ck-l">' + (l.map(a => '<div class="ck-a"><div class="ck-tm">' + pad(a.h) + ':' + pad(a.m) + '</div><div class="ck-an">' + esc(a.name || '闹钟') + '<small>' + (a.days && a.days.length ? a.days.map(d => '日一二三四五六'[d]).join(' ') : '仅一次') + '</small></div><label class="swt"><input type="checkbox" data-on="' + a.id + '"' + (a.on ? ' checked' : '') + '><i></i></label><button class="w10-btn" data-del="' + a.id + '">删除</button></div>').join('') || '<div class="ck-e">没有闹钟，点击下方添加。</div>') + '</div>' +
            '<div class="ck-add"><input type="time" class="w10-input" value="07:00"><input class="w10-input" placeholder="闹钟名称" style="width:140px"><span class="ck-dy">' + '日一二三四五六'.split('').map((d, i) => '<b data-d="' + i + '">' + d + '</b>').join('') + '</span><button class="w10-btn accent" data-add>添加闹钟</button></div>';
        } else if (tab === 'world') {
          c.innerHTML = '<h1>世界时钟</h1><div class="ck-w" id="ckw"></div>'; world();
        } else if (tab === 'timer') {
          const l = st.get('timers', []);
          c.innerHTML = '<h1>计时器</h1><div class="ck-l">' + l.map((t, i) => '<div class="ck-a"><div class="ck-tm" data-tt="' + i + '">' + fmtT(t.end ? Math.max(0, (t.end - Date.now()) / 1000) : t.left) + '</div><div class="ck-an">' + esc(t.name || '计时器') + '<small>' + (t.done ? '时间到' : t.end ? '运行中' : '已暂停') + '</small></div><button class="w10-btn" data-tg="' + i + '">' + (t.end ? '暂停' : '开始') + '</button><button class="w10-btn" data-td="' + i + '">删除</button></div>').join('') + '</div><div class="ck-add"><input type="number" class="w10-input" min="0" value="0" id="th" style="width:60px"> 时 <input type="number" class="w10-input" min="0" max="59" value="5" id="tm" style="width:60px"> 分 <input type="number" class="w10-input" min="0" max="59" value="0" id="ts" style="width:60px"> 秒 <button class="w10-btn accent" data-tadd>添加计时器</button></div>';
        } else {
          c.innerHTML = '<h1>秒表</h1><div class="ck-sw"><span id="swt">00:00.00</span></div><div class="ck-add"><button class="w10-btn accent" data-sw="go">' + (sw.run ? '暂停' : '开始') + '</button><button class="w10-btn" data-sw="lap" ' + (sw.run ? '' : 'disabled') + '>计次</button><button class="w10-btn" data-sw="reset">重置</button></div><div class="ck-l">' + sw.laps.map((x, i) => '<div class="ck-a"><div>计次 ' + (i + 1) + '</div><div class="ck-an"></div><b>' + fmtMs(x) + '</b></div>').reverse().join('') + '</div>'; swTick();
        }
      }
      function world() { const el = c.querySelector('#ckw'); if (!el) return; const nowU = Date.now() + new Date().getTimezoneOffset() * 60000; el.innerHTML = ZONES.map(z => { const d = new Date(nowU + z[1] * 60000); return '<div class="ck-z"><b>' + z[0] + '</b><span>' + fmtDate(d, 'H:mm') + '</span><small>' + fmtDate(d, 'M月D日') + '</small></div>'; }).join(''); }
      function swTick() { const e = c.querySelector('#swt'); if (e) e.textContent = fmtMs(sw.acc + (sw.run ? Date.now() - sw.t0 : 0)); }
      const days = new Set();
      c.addEventListener('click', e => {
        const d = e.target.closest('[data-d]'), del = e.target.closest('[data-del]'), tg = e.target.closest('[data-tg]'), td = e.target.closest('[data-td]'), s = e.target.closest('[data-sw]');
        if (d) { const k = +d.dataset.d; days.has(k) ? days.delete(k) : days.add(k); d.classList.toggle('on'); }
        else if (e.target.closest('[data-add]')) { const v = c.querySelector('input[type=time]').value.split(':'); const l = st.get('alarms', []); l.push({ id: 'a' + Date.now(), h: +v[0], m: +v[1], name: c.querySelectorAll('.ck-add input')[1].value, days: [...days], on: true }); st.set('alarms', l); draw(); }
        else if (del) { st.set('alarms', st.get('alarms', []).filter(a => a.id !== del.dataset.del)); draw(); }
        else if (e.target.closest('[data-tadd]')) { const sec = +c.querySelector('#th').value * 3600 + +c.querySelector('#tm').value * 60 + +c.querySelector('#ts').value; if (!sec) return; const l = st.get('timers', []); l.push({ left: sec, total: sec, end: Date.now() + sec * 1000, name: fmtT(sec) }); st.set('timers', l); draw(); }
        else if (tg) { const l = st.get('timers', []), t = l[+tg.dataset.tg]; if (t.end) { t.left = Math.max(0, (t.end - Date.now()) / 1000); t.end = 0; } else { t.end = Date.now() + t.left * 1000; t.done = false; } st.set('timers', l); draw(); }
        else if (td) { const l = st.get('timers', []); l.splice(+td.dataset.td, 1); st.set('timers', l); draw(); }
        else if (s) { const k = s.dataset.sw; if (k === 'go') { if (sw.run) { sw.acc += Date.now() - sw.t0; sw.run = false; } else { sw.t0 = Date.now(); sw.run = true; } } else if (k === 'lap') sw.laps.push(sw.acc + Date.now() - sw.t0); else { sw = { run: false, t0: 0, acc: 0, laps: [] }; } st.set('sw', sw); draw(); }
        const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; draw(); }
      });
      nav.addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; draw(); } });
      c.addEventListener('change', e => { const o = e.target.dataset.on; if (o) { const l = st.get('alarms', []), a = l.find(x => x.id === o); a.on = e.target.checked; st.set('alarms', l); } });
      api.interval(() => { if (tab === 'sw') swTick(); else if (tab === 'world') world(); else if (tab === 'timer') c.querySelectorAll('[data-tt]').forEach(el => { const t = st.get('timers', [])[+el.dataset.tt]; if (t && t.end) el.textContent = fmtT(Math.max(0, (t.end - Date.now()) / 1000)); }); }, 100);
      api.on('alarms', () => { if (tab === 'alarm' || tab === 'timer') draw(); });
      api.tab = t => { if (t) { tab = t; draw(); } };
      draw();
    }
  });
})();
