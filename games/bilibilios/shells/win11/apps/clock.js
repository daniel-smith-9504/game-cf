/* Win11 · 时钟：闹钟（后台真响铃）/ 计时器 / 秒表 / 世界时钟 */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc, pad } = OSSim.u;
  const CITIES = [['北京', 8], ['东京', 9], ['首尔', 9], ['新加坡', 8], ['迪拜', 4], ['伦敦', 0], ['巴黎', 1], ['莫斯科', 3], ['纽约', -5], ['洛杉矶', -8], ['悉尼', 11], ['圣保罗', -3]];
  const DAYS = ['日', '一', '二', '三', '四', '五', '六'];
  const hms = s => pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(Math.floor(s) % 60);

  /* 后台：闹钟 + 计时器到点提醒（外壳挂载时启动） */
  NS.mkAlarms = function (sys) {
    const k0 = new Date();
    let last = k0.getHours() + ':' + k0.getMinutes();     // 开机这一分钟不补响；之后每跨过一分钟检查一次（标签页被节流也不会漏）
    sys.timers = sys.timers || [];
    const snoozes = [];
    /* 响铃：提醒带"暂停 5 分钟 / 关闭"按钮，点之前每 2 秒响一次（最多 2 分钟） */
    const ring = (title, body, snooze) => {
      let stop = false, n = 0;
      const loop = () => { if (stop || n++ >= 60) return; sys.beep('alarm'); setTimeout(loop, 2000); };
      const actions = (snooze ? [{ label: '暂停 5 分钟', action: () => { stop = true; snoozes.push({ at: Date.now() + 5 * 60000, title, body }); } }] : []).concat([{ label: '关闭', action: () => { stop = true; } }]);
      sys.notify({ title, body, app: 'clock', args: {}, sound: 'alarm', sticky: true, appName: '时钟', actions, onDismiss: () => { stop = true; } });
      setTimeout(loop, 700);
    };
    sys.ringAlarm = ring;
    sys.ctx.interval(() => {
      const d = new Date(), key = d.getHours() + ':' + d.getMinutes();
      for (let i = snoozes.length - 1; i >= 0; i--) if (Date.now() >= snoozes[i].at) { const s = snoozes.splice(i, 1)[0]; ring(s.title, s.body, true); }
      if (key !== last) {
        last = key;
        sys.store.get('alarms', []).forEach(a => { if (a.on && a.h === d.getHours() && a.m === d.getMinutes() && (!a.days.length || a.days.indexOf(d.getDay()) >= 0)) { ring('闹钟', (a.label || '闹钟') + ' · ' + pad(a.h) + ':' + pad(a.m), true); if (!a.days.length) { const al = sys.store.get('alarms', []); al.find(x => x.id === a.id).on = false; sys.store.set('alarms', al); sys.emit('alarms'); } } });
      }
      sys.timers.forEach(t => { if (t.running && Date.now() >= t.end) { t.running = false; t.left = 0; ring('计时器', (t.label || '计时器') + ' 时间到'); sys.emit('timers'); } });
    }, 500);
  };

  NS.defineApp({
    id: 'clock', name: '时钟', icon: 'clock', w: 760, h: 560, minW: 420, minH: 400, single: true, ctb: true, py: 'S', keywords: 'clock alarm timer stopwatch 时钟 闹钟 计时器 秒表',
    render(body, api) {
      const sys = api.sys, st = sys.store; let tab = api.args.tab || 'alarm', sw = { run: false, t0: 0, acc: 0, laps: [] };
      const TABS = [['alarm', 'alarm', '闹钟'], ['timer', 'timer', '计时器'], ['sw', 'stopwatch', '秒表'], ['world', 'globe', '世界时钟']];
      body.innerHTML = '<div class="ck"><div class="ck-nav" data-wm-drag>' + TABS.map(t => '<button data-t="' + t[0] + '">' + NS.gl(t[1], 18) + '<span>' + t[2] + '</span></button>').join('') + '</div><div class="ck-c"></div></div>';
      const c = body.querySelector('.ck-c');
      const alarms = () => st.get('alarms', []), saveA = a => { st.set('alarms', a); sys.emit('alarms'); };
      async function editAlarm(a) {
        const isNew = !a; a = a || { id: Date.now(), h: 7, m: 0, label: '闹钟', on: true, days: [] };
        const r = await sys.dlg.dialog({ title: isNew ? '添加新闹钟' : '编辑闹钟', owner: api.win, w: 380, h: 320, render(b, w, done) {
          b.innerHTML = '<div class="w11-dlg"><div class="dm col"><div style="display:flex;gap:8px;align-items:center"><input class="w11-input" data-h type="number" min="0" max="23" value="' + a.h + '" style="width:70px"><b>:</b><input class="w11-input" data-m type="number" min="0" max="59" value="' + a.m + '" style="width:70px"></div><input class="w11-input" data-l value="' + esc(a.label) + '" placeholder="闹钟名称"><div class="ck-days">' + DAYS.map((d, i) => '<label><input type="checkbox" data-d="' + i + '"' + (a.days.indexOf(i) >= 0 ? ' checked' : '') + '>' + d + '</label>').join('') + '</div></div><div class="db"><button class="w11-btn accent" data-ok>保存</button><button class="w11-btn" data-no>取消</button></div></div>';
          b.querySelector('[data-ok]').onclick = () => done({ id: a.id, on: true, h: Math.min(23, Math.max(0, +b.querySelector('[data-h]').value | 0)), m: Math.min(59, Math.max(0, +b.querySelector('[data-m]').value | 0)), label: b.querySelector('[data-l]').value, days: [...b.querySelectorAll('[data-d]')].filter(x => x.checked).map(x => +x.dataset.d) });
          b.querySelector('[data-no]').onclick = () => done(null);
        } });
        if (!r) return; const all = alarms(), i = all.findIndex(x => x.id === r.id); if (i >= 0) all[i] = r; else all.push(r); all.sort((x, y) => x.h * 60 + x.m - y.h * 60 - y.m); saveA(all);
      }
      function drawAlarm() {
        const al = alarms();
        c.innerHTML = '<div class="ck-h"><h2>闹钟</h2><button class="w11-btn" data-a="add">' + NS.gl('add', 14) + '添加闹钟</button></div><div class="ck-list">' + (al.length ? al.map(a => '<div class="ck-al" data-id="' + a.id + '"><div class="at">' + pad(a.h) + ':' + pad(a.m) + '</div><div class="ad">' + esc(a.label) + ' · ' + (a.days.length ? a.days.map(d => '周' + DAYS[d]).join(' ') : '仅一次') + '</div><label class="w11-toggle"><input type="checkbox" data-on="' + a.id + '"' + (a.on ? ' checked' : '') + '><i></i></label><button class="w11-ib" data-del="' + a.id + '" data-tip="删除">' + NS.gl('delete', 16) + '</button></div>').join('') : '<div class="ck-none">没有闹钟。点击“添加闹钟”创建一个。</div>') + '</div>';
      }
      function timers() { return sys.timers; }
      function drawTimer() {
        c.innerHTML = '<div class="ck-h"><h2>计时器</h2></div><div class="ck-list">' + timers().map((t, i) => { const left = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : t.left; return '<div class="ck-al" data-i="' + i + '"><div class="at" data-tl>' + hms(left) + '</div><div class="ad">' + esc(t.label) + ' · 共 ' + hms(t.total) + '</div><button class="w11-btn" data-tp="' + i + '">' + (t.running ? '暂停' : left > 0 ? '开始' : '重置') + '</button><button class="w11-ib" data-td="' + i + '">' + NS.gl('delete', 16) + '</button></div>'; }).join('') +
          '</div><div class="ck-new"><b>新建计时器</b><div><input class="w11-input" data-th type="number" min="0" max="99" value="0" style="width:64px">时 <input class="w11-input" data-tm type="number" min="0" max="59" value="5" style="width:64px">分 <input class="w11-input" data-ts type="number" min="0" max="59" value="0" style="width:64px">秒 <input class="w11-input" data-tn placeholder="名称" style="width:120px"><button class="w11-btn accent" data-a="tadd">开始</button></div></div>';
      }
      const swT = () => (sw.run ? sw.acc + (Date.now() - sw.t0) : sw.acc) / 1000;
      const swF = s => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s) % 60) + '.' + pad(Math.floor(s * 100) % 100);
      function drawSw() {
        c.innerHTML = '<div class="ck-h"><h2>秒表</h2></div><div class="ck-sw"><div class="big" data-sw>' + swF(swT()) + '</div><div class="ck-bt"><button class="w11-btn accent" data-a="swgo">' + (sw.run ? '暂停' : '开始') + '</button><button class="w11-btn" data-a="swlap"' + (sw.run ? '' : ' disabled') + '>计次</button><button class="w11-btn" data-a="swrst">重置</button></div><div class="ck-laps">' + sw.laps.map((l, i) => '<div><span>第 ' + (sw.laps.length - i) + ' 圈</span><b>' + swF(l.d) + '</b><span>' + swF(l.t) + '</span></div>').join('') + '</div></div>';
      }
      function drawWorld() {
        const cs = st.get('cities', ['北京', '纽约', '伦敦']), now = Date.now();
        c.innerHTML = '<div class="ck-h"><h2>世界时钟</h2><button class="w11-btn" data-a="wadd">' + NS.gl('add', 14) + '添加城市</button></div><div class="ck-list">' + cs.map(n => { const o = CITIES.find(x => x[0] === n); if (!o) return ''; const d = new Date(now + new Date().getTimezoneOffset() * 60000 + o[1] * 3600000); const dd = Math.round((o[1] - 8) / 24 * 100) / 100; return '<div class="ck-al"><div class="at" data-wc="' + o[1] + '">' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</div><div class="ad">' + o[0] + ' · UTC' + (o[1] >= 0 ? '+' : '') + o[1] + '</div><button class="w11-ib" data-wd="' + o[0] + '" data-tip="移除">' + NS.gl('delete', 16) + '</button></div>'; }).join('') + '</div>';
      }
      const draw = () => { body.querySelectorAll('.ck-nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); ({ alarm: drawAlarm, timer: drawTimer, sw: drawSw, world: drawWorld })[tab](); };
      body.addEventListener('click', async e => {
        const t = e.target.closest('[data-t]'), a = e.target.closest('[data-a]'), g = k => e.target.closest('[' + k + ']');
        if (t) { tab = t.dataset.t; return draw(); }
        if (g('data-del')) { saveA(alarms().filter(x => String(x.id) !== g('data-del').dataset.del)); return; }
        const row = e.target.closest('.ck-al'); if (row && tab === 'alarm' && !e.target.closest('label,button')) return editAlarm(alarms().find(x => String(x.id) === row.dataset.id));
        if (g('data-td')) { timers().splice(+g('data-td').dataset.td, 1); return draw(); }
        if (g('data-tp')) { const tm = timers()[+g('data-tp').dataset.tp]; if (tm.running) { tm.left = Math.max(0, (tm.end - Date.now()) / 1000); tm.running = false; } else { if (tm.left <= 0) tm.left = tm.total; tm.end = Date.now() + tm.left * 1000; tm.running = true; } return draw(); }
        if (g('data-wd')) { st.set('cities', st.get('cities', ['北京', '纽约', '伦敦']).filter(x => x !== g('data-wd').dataset.wd)); return draw(); }
        if (!a) return; const k = a.dataset.a;
        if (k === 'add') editAlarm(null);
        else if (k === 'tadd') { const v = s => +c.querySelector(s).value | 0, tot = v('[data-th]') * 3600 + v('[data-tm]') * 60 + v('[data-ts]'); if (tot > 0) { timers().push({ total: tot, left: tot, end: Date.now() + tot * 1000, running: true, label: c.querySelector('[data-tn]').value || '计时器' }); draw(); } }
        else if (k === 'swgo') { if (sw.run) { sw.acc += Date.now() - sw.t0; sw.run = false; } else { sw.t0 = Date.now(); sw.run = true; } draw(); }
        else if (k === 'swlap') { const t = swT(), prev = sw.laps.length ? sw.laps[0].t : 0; sw.laps.unshift({ t, d: t - prev }); draw(); }
        else if (k === 'swrst') { sw = { run: false, t0: 0, acc: 0, laps: [] }; draw(); }
        else if (k === 'wadd') { const cs = st.get('cities', ['北京', '纽约', '伦敦']); api.ui.menu(CITIES.filter(x => cs.indexOf(x[0]) < 0).map(x => ({ label: x[0], action: () => { st.set('cities', cs.concat(x[0])); draw(); } })), { anchor: a }); }
      });
      body.addEventListener('change', e => { const on = e.target.dataset.on; if (on) { const al = alarms(); al.find(x => String(x.id) === on).on = e.target.checked; saveA(al); } });
      api.sub('alarms', () => tab === 'alarm' && draw()); api.sub('timers', () => tab === 'timer' && draw());
      api.sub('tick', () => {
        if (tab === 'timer') c.querySelectorAll('[data-tl]').forEach((el, i) => { const t = timers()[i]; if (t && t.running) el.textContent = hms(Math.max(0, (t.end - Date.now()) / 1000)); });
        if (tab === 'world') drawWorld();
      });
      const iv = setInterval(() => { const el = c.querySelector('[data-sw]'); if (el && tab === 'sw') el.textContent = swF(swT()); }, 50); api.onClose(() => clearInterval(iv));
      draw();
    }
  });
})();
