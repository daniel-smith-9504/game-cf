/* OSSim · Ubuntu —— 时钟（GNOME Clocks 46）：世界时钟 / 闹钟 / 秒表 / 计时器 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc, pad } = OSSim.u;
  const ui = NS.ui;
  const ZONES = ['Europe/London', 'America/New_York', 'Asia/Tokyo', 'Europe/Paris', 'America/Los_Angeles', 'Australia/Sydney', 'Asia/Singapore', 'Europe/Berlin', 'Asia/Dubai'];
  const WD = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  NS.defineApp({
    id: 'clocks', name: '时钟', icon: 'clocks', desc: '世界时钟、闹钟、秒表和计时器', keywords: ['clock', 'alarm', 'timer', 'stopwatch', 'world', '闹钟', '秒表', '计时器', 'shizhong'],
    w: 680, h: 560, minW: 420, minH: 400, single: true, winCls: 'ub-clk-win',
    render(body, api, opts) {
      const S = api.S;
      opts = opts || {};
      let tab = opts.page || 'world';
      const sw = { run: false, t0: 0, acc: 0, laps: [] };
      const tm = { run: false, total: 0, left: 0, end: 0 };
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="add" title="添加">' + ui.ic('list-add') + '</button>';
      api.hb.center.innerHTML = '<div class="ub-viewswitch">' + [['world', '世界时钟', 'globe'], ['alarm', '闹钟', 'alarm'], ['stopwatch', '秒表', 'stopwatch'], ['timer', '计时器', 'timer']].map(t => '<button data-tab="' + t[0] + '">' + ui.ic(t[2]) + t[1] + '</button>').join('') + '</div>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="menu">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-page ub-clk"></div>';
      const page = q('.ub-clk', body);
      const alarms = () => S.ctx.store.get('alarms', [{ h: 7, m: 0, name: '起床', days: '工作日', on: true }, { h: 22, m: 30, name: '睡觉', days: '每天', on: false }]);
      const fmtT = (h, m) => S.set.h24 ? pad(h) + ':' + pad(m) : (h < 12 ? '上午 ' : '下午 ') + ((h % 12) || 12) + ':' + pad(m);
      function render() {
        qa('[data-tab]', api.hb.center).forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === tab));
        q('[data-a="add"]', api.hb.start).style.visibility = tab === 'world' || tab === 'alarm' ? '' : 'hidden';
        if (tab === 'world') {
          const now = new Date();
          const zs = S.set.worldClocks || [];
          page.innerHTML = '<div class="ub-clamp"><div class="ub-clk-local"><div class="t">' + fmtT(now.getHours(), now.getMinutes()) + '</div><div class="d">' + OSSim.u.fmtDate(now, 'M月D日') + WD[now.getDay()] + '　·　当前位置：上海</div></div>' +
            (zs.length ? '<div class="ub-list">' + zs.map(z => {
              const parts = new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: 'numeric', hour12: false, day: 'numeric' }).formatToParts(now);
              const g = k => +(parts.find(p => p.type === k) || {}).value;
              const hh = g('hour') % 24, mm = g('minute'), day = g('day');
              const rel = day === now.getDate() ? '今天' : (day > now.getDate() || (now.getDate() > 25 && day < 3)) ? '明天' : '昨天';
              const night = hh < 6 || hh >= 19;
              return '<div class="ub-row ub-clk-row" data-z="' + z + '"><span class="ub-clk-dial' + (night ? ' night' : '') + '">' + ui.ic(night ? 'weather-clear-night' : 'weather-clear') + '</span><div class="ub-row-text"><div class="ub-row-title">' + esc(NS.TZ_NAMES[z] || z) + '</div><div class="ub-row-sub">' + rel + '　' + esc(tzOff(z)) + '</div></div><div class="ub-clk-time">' + fmtT(hh, mm) + '</div><button class="ub-btn flat circular" data-del="' + z + '" title="删除">' + ui.ic('window-close') + '</button></div>';
            }).join('') + '</div>' : '<div class="ub-set-status">' + ui.ic('globe', 'big') + '<div class="t">添加世界时钟</div><div class="d">使用 + 按钮添加城市</div></div>') + '</div>';
        } else if (tab === 'alarm') {
          const al = alarms();
          page.innerHTML = '<div class="ub-clamp">' + (al.length ? '<div class="ub-list">' + al.map((a, i) => '<div class="ub-row ub-clk-row' + (a.on ? '' : ' off') + '"><div class="ub-row-text"><div class="ub-clk-atime">' + fmtT(a.h, a.m) + '</div><div class="ub-row-sub">' + esc(a.name) + ' · ' + esc(a.days) + '</div></div>' + ui.switchHtml(a.on, 'data-al="' + i + '"') + '<button class="ub-btn flat circular" data-adel="' + i + '">' + ui.ic('window-close') + '</button></div>').join('') + '</div>' : '<div class="ub-set-status">' + ui.ic('alarm', 'big') + '<div class="t">没有闹钟</div><div class="d">使用 + 按钮添加闹钟</div></div>') + '</div>';
          qa('[data-al]', page).forEach(s => ui.bindSwitch(s, on => { const a = alarms(); a[+s.getAttribute('data-al')].on = on; S.ctx.store.set('alarms', a); render(); }));
        } else if (tab === 'stopwatch') {
          page.innerHTML = '<div class="ub-clk-sw"><div class="big" data-sw></div><div class="btns"><button class="ub-btn pill ' + (sw.run ? 'destructive' : 'suggested') + '" data-a="sw-go">' + (sw.run ? '停止' : sw.acc ? '继续' : '开始') + '</button><button class="ub-btn pill" data-a="sw-lap"' + (sw.run || sw.acc ? '' : ' disabled') + '>' + (sw.run ? '计次' : '清零') + '</button></div>' +
            (sw.laps.length ? '<div class="ub-list laps">' + sw.laps.map((l, i) => '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">第 ' + (sw.laps.length - i) + ' 次</div></div><span class="ub-row-value">' + fmtSw(l.d) + '</span><span class="ub-clk-lt">' + fmtSw(l.t) + '</span></div>').join('') + '</div>' : '') + '</div>';
          paintSw();
        } else {
          if (tm.run || tm.left) {
            page.innerHTML = '<div class="ub-clk-tm run"><div class="ring" style="--p:' + (1 - tm.left / tm.total) + '"><div class="big" data-tm></div></div><div class="btns"><button class="ub-btn pill" data-a="tm-del">删除</button><button class="ub-btn pill ' + (tm.run ? '' : 'suggested') + '" data-a="tm-go">' + (tm.run ? '暂停' : '继续') + '</button></div></div>';
            paintTm();
          } else {
            const pre = [[60, '1 分钟'], [150, '2:30 分钟'], [180, '3 分钟'], [300, '5 分钟'], [900, '15 分钟'], [1800, '30 分钟'], [3600, '1 小时'], [5400, '1:30 小时']];
            page.innerHTML = '<div class="ub-clk-tm"><div class="presets">' + pre.map(p => '<button class="ub-clk-pre" data-sec="' + p[0] + '">' + p[1] + '</button>').join('') + '</div><div class="custom"><span>自定义：</span><input class="ub-entry" type="number" min="0" max="23" value="0" data-u="h"><b>:</b><input class="ub-entry" type="number" min="0" max="59" value="10" data-u="m"><b>:</b><input class="ub-entry" type="number" min="0" max="59" value="0" data-u="s"><button class="ub-btn suggested pill" data-a="tm-custom">开始</button></div></div>';
          }
        }
      }
      function tzOff(z) { try { const d = new Date(); const a = new Date(d.toLocaleString('en-US', { timeZone: z })), b = new Date(d.toLocaleString('en-US')); const h = Math.round((a - b) / 36e5); return h === 0 ? '当前时区' : (h > 0 ? '快 ' + h + ' 小时' : '慢 ' + (-h) + ' 小时'); } catch (e) { return ''; } }
      const swNow = () => sw.acc + (sw.run ? performance.now() - sw.t0 : 0);
      function fmtSw(ms) { const t = Math.floor(ms / 100); const s = Math.floor(t / 10); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + '.' + (t % 10); }
      function paintSw() { const el = q('[data-sw]', page); if (el) el.textContent = fmtSw(swNow()); }
      function fmtTm(s) { s = Math.ceil(s); return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); }
      function paintTm() {
        if (tm.run) { tm.left = Math.max(0, (tm.end - performance.now()) / 1000); if (tm.left <= 0) { tm.run = false; tm.left = 0; S.notify({ app: '时钟', icon: 'png:clocks', title: '时间到了', body: '计时器已结束' }); render(); return; } }
        const el = q('[data-tm]', page); if (el) el.textContent = fmtTm(tm.left);
        const r = q('.ring', page); if (r) r.style.setProperty('--p', 1 - tm.left / tm.total);
      }
      function startTm(sec) { if (sec <= 0) return; tm.total = sec; tm.left = sec; tm.end = performance.now() + sec * 1000; tm.run = true; render(); }
      api.interval(() => {
        if (!api.win.el.isConnected) return;
        if (tab === 'stopwatch' && sw.run) paintSw();
        if (tm.run || tab === 'timer') paintTm();
        // 闹钟
        const n = new Date();
        if (n.getSeconds() === 0 && n.getMilliseconds() < 120) alarms().forEach(a => { if (a.on && a.h === n.getHours() && a.m === n.getMinutes()) S.notify({ app: '时钟', icon: 'png:clocks', title: '闹钟：' + a.name, body: fmtT(a.h, a.m) }); });
      }, 100);
      api.interval(() => { if (tab === 'world' && api.win.el.isConnected) render(); }, 15000);
      page.addEventListener('click', e => {
        const d = e.target.closest('[data-del]'); if (d) { S.setOpt('worldClocks', (S.set.worldClocks || []).filter(z => z !== d.getAttribute('data-del'))); render(); return; }
        const ad = e.target.closest('[data-adel]'); if (ad) { const a = alarms(); a.splice(+ad.getAttribute('data-adel'), 1); S.ctx.store.set('alarms', a); render(); return; }
        const pr = e.target.closest('[data-sec]'); if (pr) { startTm(+pr.getAttribute('data-sec')); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'sw-go') { if (sw.run) { sw.acc = swNow(); sw.run = false; } else { sw.t0 = performance.now(); sw.run = true; } render(); }
        else if (a === 'sw-lap') { if (sw.run) { const t = swNow(); const prev = sw.laps.length ? sw.laps[0].t : 0; sw.laps.unshift({ t, d: t - prev }); render(); } else { sw.acc = 0; sw.laps = []; render(); } }
        else if (a === 'tm-go') { if (tm.run) { tm.run = false; } else { tm.end = performance.now() + tm.left * 1000; tm.run = true; } render(); }
        else if (a === 'tm-del') { tm.run = false; tm.left = 0; render(); }
        else if (a === 'tm-custom') { const g = u => +q('[data-u="' + u + '"]', page).value || 0; startTm(g('h') * 3600 + g('m') * 60 + g('s')); }
      });
      api.hb.el.addEventListener('click', e => {
        const t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); render(); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'add' && tab === 'world') {
          const have = S.set.worldClocks || [];
          api.menu(ZONES.filter(z => !have.includes(z)).map(z => ({ label: NS.TZ_NAMES[z] || z, action: () => { S.setOpt('worldClocks', have.concat(z)); render(); } })), { anchor: b, side: 'bottom', align: 'start', gap: 4 });
        } else if (a === 'add' && tab === 'alarm') {
          api.prompt({ title: '添加闹钟', value: '08:00', hint: '格式：时:分（24 小时制）', okLabel: '添加' }).then(v => {
            const m = /^(\d{1,2})[:：](\d{2})$/.exec((v || '').trim()); if (!m) return;
            const al = alarms(); al.push({ h: Math.min(23, +m[1]), m: Math.min(59, +m[2]), name: '闹钟', days: '一次', on: true }); S.ctx.store.set('alarms', al); render();
          });
        } else if (a === 'menu') api.menu([{ label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Alt+1 … Alt+4  切换页面\nCtrl+N  新建\n空格  开始/停止秒表' }) }, { label: '帮助', action: () => api.launch('help') }, { label: '关于 时钟', action: () => api.alert({ title: '时钟', body: '46.0（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.tabIndex = 0;
      body.addEventListener('keydown', e => { if (e.altKey && /^[1-4]$/.test(e.key)) { tab = ['world', 'alarm', 'stopwatch', 'timer'][+e.key - 1]; render(); } if (e.key === ' ' && tab === 'stopwatch' && !e.target.closest('input,button')) { e.preventDefault(); q('[data-a="sw-go"]', page).click(); } });
      api.on('set:h24', render);
      api.win.reopen = o => { if (o && o.page) { tab = o.page; render(); } };
      render();
    }
  });
})();
