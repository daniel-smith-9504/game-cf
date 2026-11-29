/* ===========================================================
   macOS 应用 · 时钟（世界时钟 / 闹钟 / 秒表 / 计时器）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, pad } = OSSim.u;
  const CITIES = [['北京', 8], ['东京', 9], ['伦敦', 0], ['纽约', -5], ['悉尼', 11], ['巴黎', 1], ['旧金山', -8], ['新加坡', 8], ['迪拜', 4], ['莫斯科', 3]];
  const localOff = () => -new Date().getTimezoneOffset() / 60;

  function face(d, big) {
    const hh = d.getHours(), mm = d.getMinutes(), ss = d.getSeconds(), night = hh < 6 || hh >= 18;
    const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * 30 * Math.PI / 180; return '<text x="' + (50 + Math.sin(a) * 37).toFixed(1) + '" y="' + (50 - Math.cos(a) * 37 + 4).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="500" fill="currentColor">' + (i + 1) + '</text>'; }).join('');
    const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180, l = i % 5 ? 46 : 44; return '<line x1="' + (50 + Math.sin(a) * l).toFixed(1) + '" y1="' + (50 - Math.cos(a) * l).toFixed(1) + '" x2="' + (50 + Math.sin(a) * 47.5).toFixed(1) + '" y2="' + (50 - Math.cos(a) * 47.5).toFixed(1) + '" stroke="currentColor" stroke-width="' + (i % 5 ? .5 : 1) + '" opacity=".5"/>'; }).join('');
    const hand = (deg, len, w, col) => '<line x1="50" y1="50" x2="' + (50 + Math.sin(deg * Math.PI / 180) * len).toFixed(2) + '" y2="' + (50 - Math.cos(deg * Math.PI / 180) * len).toFixed(2) + '" stroke="' + (col || 'currentColor') + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 100 100" class="ck-face' + (night ? ' ck-night' : '') + '"><circle cx="50" cy="50" r="49" class="ck-bg"/>' + ticks + nums +
      hand((hh % 12 + mm / 60) * 30, 24, 3.4) + hand((mm + ss / 60) * 6, 36, 2.2) + (big !== false ? hand(ss * 6, 40, .9, '#ff9500') : '') + '<circle cx="50" cy="50" r="2.2" fill="#ff9500"/></svg>';
  }
  NS.clockFace = face;

  NS.defineApp({
    id: 'clock', name: '时钟', icon: 'clock', bundle: '时钟.app', procName: 'Clock', keywords: 'clock 时钟 闹钟 秒表 计时器 世界时钟',
    titlebar: 'toolbar', w: 860, h: 560, minW: 520, minH: 360, single: true,
    about: { version: '2.0', build: '64' },
    menus(api, S) {
      const K = api.ck, has = !!(K && api.win);
      return [{ title: '文件', items: [{ label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] }, S.stdEditMenu(),
        { title: '显示', items: [['world', '世界时钟', '⌘1'], ['alarm', '闹钟', '⌘2'], ['sw', '秒表', '⌘3'], ['timer', '计时器', '⌘4']].map(([v, n, k]) => ({ label: n, key: k, checked: has && K.tab === v, disabled: !has, action: () => K.go(v) })) }];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      const K = api.ck = { tab: store.get('tab', 'world') };
      let cities = store.get('cities', ['北京', '东京', '伦敦', '纽约', '悉尼', '巴黎']);
      let alarms = store.get('alarms', [{ t: '07:00', label: '起床', on: true, rep: '工作日' }, { t: '08:30', label: '闹钟', on: false, rep: '永不' }, { t: '22:30', label: '睡觉', on: true, rep: '每天' }]);
      const sw = { run: false, t0: 0, acc: 0, laps: [] };
      const tm = { dur: 300, left: 300, run: false, end: 0, label: '计时器' };
      function loadTm() { const o = store.get('timer', null); if (!o) return; tm.dur = o.dur || 300; tm.run = !!o.run; tm.end = o.end || 0; tm.left = tm.run ? Math.max(0, (tm.end - Date.now()) / 1000) : tm.dur; }
      function saveTm() { store.set('timer', { dur: tm.dur, run: tm.run, end: tm.end }); }
      loadTm();
      api.toolbar.innerHTML = '<span class="mx-spacer"></span>' + NS.ui.segHtml([{ v: 'world', label: '世界时钟' }, { v: 'alarm', label: '闹钟' }, { v: 'sw', label: '秒表' }, { v: 'timer', label: '计时器' }], K.tab, 'class="ck-seg"') + '<span class="mx-spacer"></span><button class="mx-tbtn ck-add" data-a="add">' + NS.sym('plus') + '</button>';
      body.innerHTML = '<div class="ck"></div>';
      const root = body.querySelector('.ck');
      K.go = v => { K.tab = v; store.set('tab', v); api.toolbar.querySelectorAll('.ck-seg button').forEach(b => b.classList.toggle('mx-on', b.dataset.v === v)); render(); api.refreshMenus(); };

      function cityTime(off) { return new Date(Date.now() + (off - localOff()) * 36e5); }
      function render() {
        api.toolbar.querySelector('.ck-add').style.visibility = K.tab === 'world' || K.tab === 'alarm' ? '' : 'hidden';
        if (K.tab === 'world') {
          root.innerHTML = '<div class="ck-world">' + cities.map(n => { const c = CITIES.find(x => x[0] === n) || [n, 8], d = cityTime(c[1]), diff = c[1] - localOff(); const today = new Date(); const dd = d.getDate() === today.getDate() ? '今天' : (d > today ? '明天' : '昨天');
            return '<div class="ck-card" data-city="' + esc(n) + '">' + face(d) + '<b>' + esc(n) + '</b><span>' + dd + '，' + (diff === 0 ? '+0' : (diff > 0 ? '+' : '') + diff) + '小时</span><em>' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '</em></div>'; }).join('') + '</div>';
        } else if (K.tab === 'alarm') {
          root.innerHTML = '<div class="ck-alarms">' + alarms.map((a, i) => '<div class="ck-al' + (a.on ? '' : ' ck-off') + '" data-i="' + i + '"><div><b>' + a.t + '</b><span>' + esc(a.label) + '，' + esc(a.rep) + '</span></div>' + NS.ui.switchHtml(a.on, 'data-al="' + i + '"').replace('mx-switch', 'mx-switch mx-lg') + '</div>').join('') + '</div>';
        } else if (K.tab === 'sw') {
          root.innerHTML = '<div class="ck-sw"><div class="ck-sw-t"></div><div class="ck-btns"><button class="ck-rb ck-gray" data-s="lap">' + (sw.run || !sw.acc ? '计次' : '复位') + '</button><button class="ck-rb ' + (sw.run ? 'ck-red' : 'ck-green') + '" data-s="go">' + (sw.run ? '停止' : '开始') + '</button></div><div class="ck-laps"></div></div>';
          paintSw();
        } else {
          const p = tm.dur ? tm.left / tm.dur : 0;
          root.innerHTML = '<div class="ck-tm">' + (tm.run || tm.left !== tm.dur ? '<div class="ck-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" class="ck-ring-bg"/><circle cx="50" cy="50" r="46" class="ck-ring-fg" stroke-dasharray="289" stroke-dashoffset="' + (289 * (1 - p)).toFixed(1) + '"/></svg><div class="ck-tm-t"></div><span class="ck-tm-end">🔔 ' + new Date(Date.now() + tm.left * 1000).getHours() + ':' + pad(new Date(Date.now() + tm.left * 1000).getMinutes()) + '</span></div>'
            : '<div class="ck-pick">' + [['小时', 0, 23, Math.floor(tm.dur / 3600)], ['分钟', 0, 59, Math.floor(tm.dur % 3600 / 60)], ['秒', 0, 59, tm.dur % 60]].map(([n, a, b, v], i) => '<label><input type="number" min="' + a + '" max="' + b + '" value="' + v + '" data-u="' + i + '"><span>' + n + '</span></label>').join('') + '</div><div class="ck-presets">' + [1, 3, 5, 10, 15, 30].map(m => '<button class="mx-btn" data-m="' + m + '">' + m + ' 分钟</button>').join('') + '</div>') +
            '<div class="ck-btns"><button class="ck-rb ck-gray" data-t="cancel"' + (tm.run || tm.left !== tm.dur ? '' : ' disabled') + '>取消</button><button class="ck-rb ' + (tm.run ? 'ck-orange' : 'ck-green') + '" data-t="go">' + (tm.run ? '暂停' : (tm.left !== tm.dur ? '继续' : '开始')) + '</button></div></div>';
          paintTm();
        }
      }
      const fmtSw = ms => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(Math.floor(ms / 10) % 100);
      function swNow() { return sw.acc + (sw.run ? Date.now() - sw.t0 : 0); }
      function paintSw() {
        const t = root.querySelector('.ck-sw-t'); if (!t) return;
        t.textContent = fmtSw(swNow());
        const l = root.querySelector('.ck-laps');
        const cur = swNow() - sw.laps.reduce((a, b) => a + b, 0);
        if (l && (sw.run || sw.laps.length)) l.innerHTML = '<div class="ck-lap"><span>计次 ' + (sw.laps.length + 1) + '</span><span>' + fmtSw(cur) + '</span></div>' + sw.laps.map((x, i) => '<div class="ck-lap"><span>计次 ' + (i + 1) + '</span><span>' + fmtSw(x) + '</span></div>').reverse().join('');
      }
      function paintTm() {
        const t = root.querySelector('.ck-tm-t'); if (!t) return;
        const s = Math.max(0, Math.ceil(tm.left));
        t.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
        const fg = root.querySelector('.ck-ring-fg'); if (fg) fg.setAttribute('stroke-dashoffset', (289 * (1 - tm.left / tm.dur)).toFixed(1));
      }
      root.addEventListener('click', e => {
        const s = e.target.closest('[data-s]');
        if (s) {
          if (s.dataset.s === 'go') { if (sw.run) { sw.acc += Date.now() - sw.t0; sw.run = false; } else { sw.t0 = Date.now(); sw.run = true; } }
          else if (sw.run) sw.laps.push(swNow() - sw.laps.reduce((a, b) => a + b, 0));
          else { sw.acc = 0; sw.laps = []; }
          render(); return;
        }
        const t = e.target.closest('[data-t]');
        if (t) {
          if (t.dataset.t === 'go') {
            if (!tm.run && tm.left === tm.dur) { const v = [...root.querySelectorAll('[data-u]')].map(i => +i.value || 0); tm.dur = tm.left = v[0] * 3600 + v[1] * 60 + v[2]; if (!tm.dur) return; }
            tm.run = !tm.run; tm.end = Date.now() + tm.left * 1000;
          } else { tm.run = false; tm.left = tm.dur; }
          saveTm(); render(); return;
        }
        const m = e.target.closest('[data-m]'); if (m) { tm.dur = tm.left = +m.dataset.m * 60; tm.run = true; tm.end = Date.now() + tm.dur * 1000; saveTm(); render(); return; }
        const al = e.target.closest('[data-al]'); if (al) { alarms = store.get('alarms', alarms); alarms[+al.dataset.al].on = al.classList.contains('mx-on'); store.set('alarms', alarms); al.closest('.ck-al').classList.toggle('ck-off', !alarms[+al.dataset.al].on); return; }
        const row = e.target.closest('.ck-al'); if (row) editAlarm(+row.dataset.i);
      });
      /* 添加 / 编辑闹钟（时间、重复、标签、稍后提醒），像真 Mac 的编辑面板 */
      const REPS = ['永不', '每天', '工作日', '周末'];
      function editAlarm(i) {
        alarms = store.get('alarms', alarms);
        const now = new Date(Date.now() + 60000);
        const a = i >= 0 && alarms[i] ? alarms[i] : { t: pad(now.getHours()) + ':' + pad(now.getMinutes()), label: '闹钟', on: true, rep: '永不', snooze: true };
        const [hh, mm] = a.t.split(':');
        const sh = api.sheet('<div class="mx-sheet-pad ck-ed"><div class="ck-ed-time"><input type="number" min="0" max="23" value="' + pad(+hh) + '" data-h><span>:</span><input type="number" min="0" max="59" value="' + pad(+mm) + '" data-mm></div>' +
          '<div class="ck-ed-row"><span>重复</span>' + NS.ui.popupHtml(REPS.map(r => ({ v: r, label: r })), a.rep || '永不', 'data-rep') + '</div>' +
          '<div class="ck-ed-row"><span>标签</span><input class="mx-field" data-l maxlength="30" value="' + esc(a.label || '闹钟') + '"></div>' +
          '<div class="ck-ed-row"><span>稍后提醒</span>' + NS.ui.switchHtml(a.snooze !== false, 'data-sn') + '</div></div>' +
          '<div class="mx-sheet-btns">' + (i >= 0 ? '<button class="mx-btn ck-ed-del" data-a="del">删除闹钟</button><span class="mx-spacer"></span>' : '') +
          '<button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="ok">存储</button></div>', { width: 340 });
        const el = sh.el, q = s => el.querySelector(s);
        const sel = q('[data-rep] select'); sel.addEventListener('change', () => { q('[data-rep] .mx-pv').textContent = sel.value; });
        q('[data-sn]').addEventListener('click', e => e.currentTarget.classList.toggle('mx-on'));
        el.querySelectorAll('input').forEach(inp => inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') q('[data-a="ok"]').click(); }));
        el.querySelectorAll('[data-h],[data-mm]').forEach(inp => inp.addEventListener('blur', () => { const max = inp.hasAttribute('data-h') ? 23 : 59; inp.value = pad(Math.max(0, Math.min(max, Math.floor(+inp.value) || 0))); }));
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b) return;
          alarms = store.get('alarms', alarms);
          if (b.dataset.a === 'ok') {
            const H = Math.max(0, Math.min(23, Math.floor(+q('[data-h]').value) || 0)), M = Math.max(0, Math.min(59, Math.floor(+q('[data-mm]').value) || 0));
            const na = { t: pad(H) + ':' + pad(M), label: q('[data-l]').value.trim() || '闹钟', on: true, rep: sel.value, snooze: q('[data-sn]').classList.contains('mx-on') };
            if (i >= 0 && alarms[i]) alarms[i] = na; else alarms.push(na);
            alarms.sort((x, y) => x.t.localeCompare(y.t));
          } else if (b.dataset.a === 'del' && i >= 0) alarms.splice(i, 1);
          else { sh.close(); return; }
          store.set('alarms', alarms); sh.close(); render();
        });
        setTimeout(() => { const f = q('[data-h]'); f && f.focus(); f && f.select(); }, 280);
      }
      K.editAlarm = editAlarm;
      root.addEventListener('click', e => { const sw2 = e.target.closest('.mx-switch'); if (sw2) { sw2.classList.toggle('mx-on'); const i = +sw2.dataset.al; alarms = store.get('alarms', alarms); alarms[i].on = sw2.classList.contains('mx-on'); store.set('alarms', alarms); sw2.closest('.ck-al').classList.toggle('ck-off', !alarms[i].on); } }, true);
      root.addEventListener('keydown', e => e.stopPropagation());
      root.addEventListener('contextmenu', e => {
        const c = e.target.closest('[data-city]'), a = e.target.closest('.ck-al'); if (!c && !a) return;
        e.preventDefault();
        api.menu([{ label: '删除', action: () => { if (c) { cities = cities.filter(x => x !== c.dataset.city); store.set('cities', cities); } else { alarms.splice(+a.dataset.i, 1); store.set('alarms', alarms); } render(); } }], S.evPos(e));
      });
      api.toolbar.addEventListener('click', async e => {
        const s = e.target.closest('.ck-seg > button'); if (s) { K.go(s.dataset.v); return; }
        if (!e.target.closest('[data-a="add"]')) return;
        if (K.tab === 'world') api.menu(CITIES.filter(c => !cities.includes(c[0])).map(c => ({ label: c[0], action: () => { cities.push(c[0]); store.set('cities', cities); render(); } })), { anchor: e.target.closest('button'), side: 'bottom', align: 'end', gap: 2 });
        else editAlarm(-1);
      });
      let lastMin = -1;
      api.interval(() => {
        if (K.tab === 'sw' && sw.run) paintSw();
        if (tm.run) {
          tm.left = (tm.end - Date.now()) / 1000;
          if (tm.left <= 0) { tm.left = 0; if (K.tab === 'timer') paintTm(); }
          else if (K.tab === 'timer') paintTm();
        }
        const d = new Date();
        if (K.tab === 'world' && d.getSeconds() !== lastMin) { lastMin = d.getSeconds(); render(); }
      }, 50);
      api.sub && api.sub('alarms', () => { alarms = store.get('alarms', alarms); render(); });
      api.sub && api.sub('timer', () => { loadTm(); render(); });
      render();
    }
  });
})();
