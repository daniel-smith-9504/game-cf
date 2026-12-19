/* ===========================================================
   macOS · 共享商店应用（OSSim.storeApps）接入
   已安装的应用注册成 'sa-<id>' 应用：/Applications 里有 .app、启动台/程序坞/聚焦都能找到；
   打开时用 mac 窗口包住 storeApps.mount()，theme 传深浅色、强调色、字体、platform 'mac'。
   S.storeInstall(id) → Promise   S.storeUninstall(id, ask)   S.isStoreApp(appId)
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;

  NS.mod.store = function (S) {
    const SA = OSSim.storeApps; NS.shell = S;
    if (!SA) { S.storeInstall = () => Promise.reject(new Error('no store')); S.isStoreApp = () => false; return; }
    const appId = id => 'sa-' + id;
    S.isStoreApp = id => String(id).indexOf('sa-') === 0;
    const theme = () => ({ dark: S.isDark(), accent: getComputedStyle(S.root).getPropertyValue('--mx-accent').trim() || '#007aff', font: '-apple-system, BlinkMacSystemFont, "OSSim Inter", "PingFang SC", "Microsoft YaHei", sans-serif', radius: 8, platform: 'mac' });

    function register(id) {
      const a = SA.get(id); if (!a) return;
      NS.defineApp({
        id: appId(id), name: a.name, icon: 'sa:' + id, bundle: a.name + '.app', store: true, keywords: a.short + ' ' + a.category,
        titlebar: 'plain', w: a.w || 640, h: (a.h || 480) + 28, minW: a.minW, minH: (a.minH || 300) + 28, resizable: a.resizable !== false, maximizable: a.resizable !== false,
        about: { version: a.version, copyright: a.developer + ' · 来自 BiliBiliOS 应用商店' },
        menus: (api) => [{ title: '文件', items: [{ label: '关闭窗口', key: '⌘W', disabled: !api.win, action: () => api.close() }] }, S.stdEditMenu()],
        render(body, api) {
          body.classList.add('mx-sa-body');
          let inst = null, dead = false;
          body.innerHTML = '<div class="mx-sa-loading"><span class="mx-spinner"></span></div>';
          SA.mount(id, body, {
            os: 'macos', theme: theme(), fs: S.fs,
            setTitle: t => api.setTitle(t || a.name), close: () => api.close(),
            notify: (t, b) => S.notify({ app: appId(id), title: t || a.name, body: b || '' })
          }).then(r => {
            const l = body.querySelector('.mx-sa-loading'); if (l) l.remove();
            if (dead) { r.destroy(); return; }
            inst = r;
          }).catch(e => { body.innerHTML = '<div class="mx-sa-err">"' + OSSim.u.esc(a.name) + '"无法打开。<br><small>' + OSSim.u.esc(e.message || e) + '</small></div>'; });
          const off = S.on('theme', () => inst && inst.setTheme(theme()));
          const off2 = S.on('setting:accent', () => setTimeout(() => inst && inst.setTheme(theme()), 0));
          api.cleanup(() => { dead = true; off(); off2(); if (inst) inst.destroy(); });
        }
      });
    }
    function ensureBundle(id) {
      const a = SA.get(id); if (!a) return;
      const p = '/Applications/' + a.name + '.app';
      if (!S.fs.exists(p)) {
        S.fs.mkdir(p + '/Contents/MacOS', { parents: true });
        S.fs.write(p + '/Contents/Info.plist', '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleName</key><string>' + a.name + '</string><key>CFBundleIdentifier</key><string>com.ossim.store.' + id + '</string><key>CFBundleShortVersionString</key><string>' + a.version + '</string></dict></plist>\n');
      }
    }
    SA.installed('macos').forEach(id => { register(id); ensureBundle(id); });

    S.storeInstall = function (id) {
      register(id); ensureBundle(id);
      return SA.install('macos', id).then(() => { S.emit('storeapps', id, true); });
    };
    S.storeUninstall = async function (id, ask) {
      const a = SA.get(id); if (!a) return false;
      if (ask) {
        const r = await S.alert({ icon: S.icon('sa:' + id, 64), title: '删除"' + a.name + '"？', message: '删除此应用也会删除它的数据。', buttons: [{ label: '删除', primary: true, danger: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return false;
      }
      const aid = appId(id);
      if (S.running.has(aid)) S.quitApp(aid, true);
      const pins = (S.settings.dock || []).filter(x => x !== aid);
      if (S.settings.dock) S.set('dock', pins);
      SA.uninstall('macos', id);
      NS.removeApp(aid);
      const p = '/Applications/' + a.name + '.app';
      try { S.fs.rm(p, { recursive: true, force: true }); } catch (e) {}
      S.emit('storeapps', id, false);
      S.emit('running', aid, false);
      return true;
    };
    /* 把 .app 拖进废纸篓 = 卸载 */
    S.storeAppForBundle = function (bundleName) {
      const a = SA.list().find(x => x.name + '.app' === bundleName);
      return a && SA.isInstalled('macos', a.id) ? a.id : null;
    };

    /* ---------- 闹钟服务：时钟应用关着也会响（WebAudio 铃声 + 通知） ---------- */
    S.playAlarm = function (secs) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ac = S._alarmAc || (S._alarmAc = new AC()); if (ac.state === 'suspended') ac.resume();
        const t0 = ac.currentTime, n = Math.max(1, Math.round((secs || 4) * 2));
        for (let i = 0; i < n; i++) [0, .13].forEach((o, j) => {
          const os = ac.createOscillator(), g = ac.createGain(), t = t0 + i * .5 + o;
          os.type = 'sine'; os.frequency.value = j ? 1175 : 880;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .12);
          os.connect(g); g.connect(ac.destination); os.start(t); os.stop(t + .14);
        });
      } catch (e) {}
    };
    let lastKey = '';
    /* 闹钟响：横幅（进通知中心）+ 提醒框「停止 / 稍后提醒」（稍后提醒 = 9 分钟后再响一次） */
    const ring = (st, label, t, snoozable) => {
      S.notify({ app: 'clock', title: '闹钟', body: label + ' · ' + t, force: true });
      S.alert({ icon: S.icon('clock', 64), title: label || '闹钟', message: t, buttons: snoozable ? ['停止', '稍后提醒'] : ['停止'] }).then(r => {
        if (r.index !== 1) return;
        const sn = st.get('snooze', []) || [];
        sn.push({ label, t, at: Date.now() + 9 * 60000 }); st.set('snooze', sn);
        S.notify({ app: 'clock', title: '闹钟', body: '"' + label + '"将在 9 分钟后再次响铃。' });
      });
    };
    const alarmTick = () => {
      const d = new Date(), pad = x => String(x).padStart(2, '0'), hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
      const st = S.appStore('clock');
      const sn = st.get('snooze', []) || [], due = sn.filter(x => x.at <= d.getTime());
      if (due.length) { st.set('snooze', sn.filter(x => x.at > d.getTime())); due.forEach(x => ring(st, x.label, x.t, true)); S.playAlarm(5); }
      const key = d.toDateString() + hm; if (key === lastKey) return;
      const alarms = st.get('alarms', [{ t: '07:00', label: '起床', on: true, rep: '工作日' }, { t: '08:30', label: '闹钟', on: false, rep: '永不' }, { t: '22:30', label: '睡觉', on: true, rep: '每天' }]);
      const wk = d.getDay() > 0 && d.getDay() < 6; let hit = false, changed = false;
      alarms.forEach(a => {
        if (!a.on || a.t !== hm) return;
        if (a.rep === '工作日' && !wk) return;
        if (a.rep === '周末' && wk) return;
        hit = true;
        if (!a.rep || a.rep === '永不') { a.on = false; changed = true; }   // 一次性闹钟响过自动关掉；再打开开关后下次到点照常响
        ring(st, a.label, a.t, a.snooze !== false);
      });
      lastKey = key;
      if (hit) { S.playAlarm(5); S.bounceDock && S.bounceDock('clock', true); }
      if (changed) { st.set('alarms', alarms); S.emit('alarms'); }
    };
    const timerTick = () => {
      const st = S.appStore('clock'), o = st.get('timer', null);
      if (!o || !o.run || o.end > Date.now()) return;
      st.set('timer', { dur: o.dur, run: false, end: 0 });
      S.notify({ app: 'clock', title: '计时器', body: '计时结束。', force: true });
      S.playAlarm && S.playAlarm(4); S.bounceDock && S.bounceDock('clock', true); S.emit('timer');
    };
    S.ctx.interval(() => { alarmTick(); timerTick(); }, 1000);
    S.alarmTick = alarmTick;
  };
})();
