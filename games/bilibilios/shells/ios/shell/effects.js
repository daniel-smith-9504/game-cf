/* ===========================================================
   iOS · shell/effects.js —— 设置项的真实效果（设置 App 只负责改 sys.settings）
   自动锁定 autoLock(秒，0=永不) · 夜览 nightShift/nightWarm · 原彩 trueTone · 始终显示 aod · 24 小时制 h24
   显示预览 notifPreview('always'|'unlocked'|'never') · 按 App 允许通知 notifOff[appId] · 锁定声 lockSound
   按钮形状 buttonShapes · 用按钮调整铃声 volButtonsRing · 操作按钮 actionFn · 在 App 内访问控制中心 ccInApps
   锁定时允许控制中心 ccOnLock · 锁定屏幕小组件 lockWidgets
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  Object.assign(NS.DEFAULTS, {
    autoLock: 120, nightWarm: 0.5, aod: true, h24: true, lockSound: true, buttonShapes: false, volButtonsRing: true,
    actionFn: 'silent', ccInApps: true, ccOnLock: true, lockWidgets: true, notifOff: {}
  });

  NS.effects = function (sys) {
    const { ctx, settings, root } = sys;
    Object.keys(NS.DEFAULTS).forEach(k => { if (settings[k] === undefined) settings[k] = JSON.parse(JSON.stringify(NS.DEFAULTS[k])); });

    /* ---------- 夜览 / 原彩：暖色滤镜层 ---------- */
    const warm = sys.layer('dim', 'ios-warm');
    const paintWarm = () => {
      const nsOn = !!settings.nightShift, tt = !!settings.trueTone;
      const a = (nsOn ? 0.08 + settings.nightWarm * 0.22 : 0) + (tt ? 0.018 : 0);
      warm.style.opacity = String(a);
    };
    /* ---------- 24 小时制 / 按钮形状 ---------- */
    const baseFmt = NS._fmt0 = NS._fmt0 || NS.fmtTime;
    NS.fmtTime = function (d, sec) {
      if (NS.h24 !== false) return baseFmt(d, sec);
      const h = d.getHours() % 12 || 12;
      return h + ':' + U.pad(d.getMinutes()) + (sec ? ':' + U.pad(d.getSeconds()) : '');
    };
    const apply = ch => {
      NS.h24 = settings.h24 !== false;
      root.classList.toggle('ios-btn-shapes', !!settings.buttonShapes);
      paintWarm();
      if (!ch || 'h24' in ch) sys.emit('minute', new Date());
    };
    apply();
    sys.on('settings', apply);
    sys.on('settings-live', ch => { if ('nightWarm' in ch) paintWarm(); });

    /* ---------- 自动锁定：一段时间没有操作就息屏 ---------- */
    let last = Date.now();
    const poke = () => { last = Date.now(); };
    ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(t => ctx.listen(window, t, poke, true));
    sys.on('wake', poke);
    ctx.interval(() => {
      const s = settings.autoLock | 0;
      if (!s || sys.state.screenOff || sys.state.mode === 'boot' || (sys.alarm && sys.alarm.ringing)) return;
      if (sys.call && sys.call.state()) return;
      if (Date.now() - last > s * 1000 && sys.power) sys.power.sleep();
    }, 1000);

    /* ---------- 始终显示：息屏时显示变暗的时间和日期 ---------- */
    const aod = sys.layer('off', 'ios-aod', '<div class="aod-date"></div><div class="aod-time"></div>');
    const paintAod = () => {
      const d = new Date();
      U.q('.aod-time', aod).textContent = NS.fmtTime(d);
      U.q('.aod-date', aod).textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()];
    };
    aod.style.zIndex = String(NS.Z.off + 1);
    aod.addEventListener('click', () => sys.wake && sys.wake());
    const syncAod = () => { const on = !!settings.aod && sys.state.screenOff; aod.classList.toggle('on', on); if (on) paintAod(); };
    sys.on('minute', () => { if (aod.classList.contains('on')) paintAod(); });
    sys.on('wake', syncAod);
    sys.on('locked', () => setTimeout(syncAod, 30));
    sys.on('settings', ch => { if ('aod' in ch) syncAod(); if ('lockWidgets' in ch) paintLockW(); });
    const paintLockW = () => { const w = U.q('.lk-widgets', sys.lock.el); if (w) w.style.visibility = settings.lockWidgets ? '' : 'hidden'; };
    paintLockW();

    /* ---------- 锁定声 ---------- */
    sys.on('locked', () => {
      if (!settings.lockSound || settings.silent || !sys.state.screenOff || !sys.tones) return;
      sys.tones.click && sys.tones.click();
    });

    /* ---------- 通知：按 App 关闭、预览方式 ---------- */
    const push0 = sys.notifs && sys.notifs.push;
    if (push0) sys.notifs.push = function (n) { if (settings.notifOff && settings.notifOff[n.app]) return null; return push0.call(sys.notifs, n); };
    const card0 = NS._card0 = NS._card0 || NS.notifCardHTML;
    NS.notifCardHTML = function (n) {
      const mode = settings.notifPreview || 'always';
      const hide = mode === 'never' || (mode === 'unlocked' && sys.state.locked);
      return card0(hide ? Object.assign({}, n, { title: NS.app(n.app) ? NS.app(n.app).name : n.title, body: '通知' }) : n);
    };

    /* ---------- 音量键也调铃声 ---------- */
    const vol0 = sys.volumeStep;
    if (vol0) sys.volumeStep = function (d) { vol0(d); if (settings.volButtonsRing) sys.set('ringVolume', settings.volume); };

    /* ---------- 操作按钮的功能 ---------- */
    const act0 = sys.actionButton;
    sys.actionButton = function () {
      if (sys.state.screenOff) return;
      const f = settings.actionFn || 'silent';
      if (f === 'silent') return act0 && act0();
      NS.haptic(15);
      if (f === 'flashlight') { sys.setFlashlight(!sys.state.flashlight); sys.island.flash({ lead: '<span class="isl-silent' + (sys.state.flashlight ? ' on-w' : '') + '">' + NS.sf('flashlight', { size: 15, color: '#fff' }) + '</span>', trail: '<span class="isl-silent-t">' + (sys.state.flashlight ? '手电筒 打开' : '手电筒 关闭') + '</span>', ms: 1400, wide: true }); }
      else if (f === 'focus') { sys.set('focus', settings.focus ? null : 'dnd'); sys.island.flash({ lead: '<span class="isl-silent' + (settings.focus ? ' on-f' : '') + '">' + NS.sf('moon-fill', { size: 15, color: '#fff' }) + '</span>', trail: '<span class="isl-silent-t">' + (settings.focus ? '勿扰模式 打开' : '勿扰模式 关闭') + '</span>', ms: 1400, wide: true }); }
      else if (f === 'camera') sys.openApp('camera');
      else if (f === 'voice' && NS.app('voice-memos')) sys.openApp('voice-memos');
      else if (f === 'translate' && NS.app('translate')) sys.openApp('translate');
    };
  };
  NS.ACTION_FNS = [['silent', '静音模式'], ['focus', '专注模式'], ['camera', '相机'], ['flashlight', '手电筒'], ['voice', '语音备忘录'], ['translate', '翻译']];
})();
