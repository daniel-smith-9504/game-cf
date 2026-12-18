/* ===========================================================
   iPadOS · shell/services.js —— 后台服务
   1) 闹钟与计时器引擎：到点响铃（锁屏/熄屏也会亮屏响铃）、稍后提醒、停止；数据在 store 'app.clock.alarms' / 'app.clock.timers'
      sys.alarms = { list(), save(arr), ring(info), stop(), snooze(), ringing }   sys.emit('alarms-changed') 通知状态栏刷新
   2) App Store 安装的共享应用（OSSim.storeApps）注册成主屏幕 App，打开时用 iPad 场景包裹 mount()
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const SA = 'sa-';
  NS.customIcons = NS.customIcons || {};

  NS.services = function (sys) {
    const { ctx, settings } = sys;
    const S = OSSim.storeApps;

    /* ---------- 响铃界面 ---------- */
    const ov = sys.layer('alarm', 'pd-alarm');
    ov.style.zIndex = 105; ov.style.display = 'none';
    let ringing = null, tone = 0, snoozes = sys.store.get('snoozes', []), fired = {};
    function playTone() {
      const a = sys.audio(); if (!a) return;
      const t = a.currentTime;
      [0, 0.18, 0.36, 0.54].forEach(d => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = 'sine'; o.frequency.value = ringing && ringing.kind === 'timer' ? 1046 : 880;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.35, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.15);
        o.connect(g); g.connect(a.destination); o.start(t + d); o.stop(t + d + 0.18);
      });
    }
    function ring(info) {
      if (ringing) return;
      ringing = info;
      if (sys.state.screenOff) { const off = U.q('.pd-screenoff', sys.device); off && off.click(); }
      const d = new Date();
      ov.innerHTML = '<div class="al-card"><div class="al-ico">' + NS.sf(info.kind === 'timer' ? 'timer-fill' : 'alarm-fill', { size: 64, color: '#ff9f0a' }) + '</div>' +
        '<div class="al-time">' + (info.kind === 'timer' ? '计时器' : sys.fmtClock(d)) + '</div><div class="al-label">' + U.esc(info.label || (info.kind === 'timer' ? '时间到' : '闹钟')) + '</div>' +
        '<div class="al-btns">' + (info.snooze !== false && info.kind !== 'timer' ? '<button class="al-snooze">稍后提醒</button>' : '') + '<button class="al-stop">停止</button></div></div>';
      ov.style.display = '';
      requestAnimationFrame(() => ov.classList.add('on'));
      playTone(); tone = setInterval(playTone, 1100);
      sys.notifs.push({ app: 'clock', title: info.kind === 'timer' ? '计时器' : (info.label || '闹钟'), body: info.kind === 'timer' ? '时间到' : sys.fmtClock(d), sound: false });
      sys.emit('alarm-ring', info);
    }
    function stop() {
      if (!ringing) return;
      clearInterval(tone); tone = 0; ringing = null;
      ov.classList.remove('on'); setTimeout(() => { if (!ringing) ov.style.display = 'none'; }, 250);
    }
    function snooze() {
      if (!ringing) return;
      const r = ringing; stop();
      snoozes.push({ at: Date.now() + 9 * 60e3, info: { kind: 'alarm', label: r.label, snooze: true } });
      sys.store.set('snoozes', snoozes);
      sys.toast('9 分钟后再次响铃', { icon: 'alarm-fill' });
      sys.emit('alarms-changed');
    }
    U.on(ov, 'click', '.al-stop', stop);
    U.on(ov, 'click', '.al-snooze', snooze);
    ctx.cleanup(() => clearInterval(tone));

    const readAlarms = () => sys.store.get('app.clock.alarms', []) || [];
    sys.alarms = {
      list: readAlarms, save(a) { sys.store.set('app.clock.alarms', a); refreshIcon(); sys.emit('alarms-changed'); },
      ring, stop, snooze, get ringing() { return ringing; }, get snoozes() { return snoozes; },
      cancelSnooze() { snoozes = []; sys.store.set('snoozes', snoozes); sys.emit('alarms-changed'); },
      next() { // 下一个响铃时间（毫秒）或 0
        const now = new Date(); let best = 0;
        readAlarms().filter(a => a.on).forEach(a => {
          for (let i = 0; i < 8; i++) {
            const t = new Date(now); t.setDate(now.getDate() + i); t.setHours(a.h, a.m, 0, 0);
            if (t <= now) continue;
            if (a.repeat && a.repeat.length && a.repeat.indexOf(t.getDay()) < 0) continue;
            if (!best || t.getTime() < best) best = t.getTime();
            break;
          }
        });
        snoozes.forEach(s => { if (!best || s.at < best) best = s.at; });
        return best;
      }
    };
    function refreshIcon() { const on = readAlarms().some(a => a.on) || snoozes.length > 0; if (on !== !!sys.state.alarmOn) { sys.state.alarmOn = on; sys.emit('status-icons'); } }
    refreshIcon();
    sys.on('alarms-changed', refreshIcon);

    function tick() {
      const d = new Date(), now = d.getTime();
      const day = d.toDateString() + d.getHours() + ':' + d.getMinutes();
      const list = readAlarms();
      let changed = false;
      list.forEach(a => {
        if (!a.on || a.h !== d.getHours() || a.m !== d.getMinutes()) return;
        if (a.repeat && a.repeat.length && a.repeat.indexOf(d.getDay()) < 0) return;
        if (fired[a.id] === day) return;
        fired[a.id] = day;
        if (!(a.repeat && a.repeat.length)) { a.on = false; changed = true; }
        ring({ kind: 'alarm', label: a.label, snooze: a.snooze !== false });
      });
      if (changed) sys.alarms.save(list);
      const due = snoozes.filter(s => s.at <= now);
      if (due.length) { snoozes = snoozes.filter(s => s.at > now); sys.store.set('snoozes', snoozes); due.forEach(s => ring(s.info)); refreshIcon(); }
      const timers = sys.store.get('app.clock.timers', []) || [];
      let tc = false;
      timers.forEach(t => { if (t.running && t.endAt <= now) { t.running = false; t.left = t.total; t.endAt = 0; tc = true; ring({ kind: 'timer', label: t.label || '' }); } });
      if (tc) { sys.store.set('app.clock.timers', timers); sys.emit('timers-changed'); }
    }
    ctx.interval(tick, 1000);

    /* ---------- App Store 安装的应用 ---------- */
    function defineStoreApp(id) {
      const meta = S.get(id); if (!meta) return null;
      const aid = SA + id;
      NS.customIcons[aid] = S.icon(id, { size: 180, style: 'apple' });
      return NS.defineApp({
        id: aid, name: meta.name, short: meta.short, icon: aid, category: meta.category, store: true, statusBar: 'auto', bg: '#fff',
        render(view, api) {
          view.classList.add('sa-view');
          const box = U.h('<div class="sa-box"></div>');
          view.appendChild(box);
          const theme = () => ({ dark: !!settings.dark, accent: '#007aff', font: getComputedStyle(sys.root).fontFamily, radius: 12, platform: 'ios' });
          let handle = null;
          const ns = OSSim.store.ns('ipados:app:' + id);
          S.mount(id, box, { os: 'ipados', theme: theme(), store: ns, fs: sys.fs, setTitle() {}, close: () => api.close(), notify: (t, b) => api.notify({ title: t, body: b }) })
            .then(h => { handle = h; }).catch(e => { box.innerHTML = '<div class="pd-app-crash">无法打开“' + U.esc(meta.name) + '”<br><small>' + U.esc(e.message) + '</small></div>'; });
          return {
            onTheme() { handle && handle.setTheme && handle.setTheme(theme()); },
            onTerminate() { try { handle && handle.destroy && handle.destroy(); } catch (e) {} }
          };
        }
      });
    }
    function undefineStoreApp(id) {
      const aid = SA + id;
      if (sys.scenes.insts.get(aid)) sys.scenes.closeApp(aid);
      sys.scenes.insts.get(aid) && sys.apps.terminate(aid);
      sys.dock.remove(aid); sys.home.removeApp(aid);
      const i = NS.apps.findIndex(a => a.id === aid); if (i >= 0) NS.apps.splice(i, 1);
      delete NS.customIcons[aid];
      sys.emit('apps-changed');
    }
    if (S && S.installed) {
      S.installed('ipados').forEach(defineStoreApp);
      sys.home.render();
      const off = S.on('change', e => {
        if (e.os !== 'ipados') return;
        if (e.installed) { if (defineStoreApp(e.id)) { sys.home.addApp(SA + e.id); sys.emit('apps-changed'); } }
        else undefineStoreApp(e.id);
      });
      ctx.cleanup(() => { try { typeof off === 'function' && off(); } catch (e) {} });
    }
    // 把已安装应用补进主屏幕（首次启动时）
    if (S && S.installed) S.installed('ipados').forEach(id => sys.home.addApp(SA + id));
    // 主屏幕里残留的已卸载应用
    sys.home.data.pages.forEach(p => { for (let i = p.length - 1; i >= 0; i--) if (p[i].t === 'a' && p[i].id.indexOf(SA) === 0 && !NS.app(p[i].id)) p.splice(i, 1); });
    sys.dock.setPinned(sys.dock.pinned.filter(id => id.indexOf(SA) !== 0 || NS.app(id)));
  };
})();
