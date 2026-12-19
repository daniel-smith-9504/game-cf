/* Win11 · 会话：开机动画 → 锁屏 → 登录 → 桌面；锁定/注销/睡眠/关机/重启  sys.session */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, pad, WD_L } = OSSim.u;

  NS.mkSession = function (sys) {
    const { ctx, root } = sys;
    const el = sys.sessionEl;
    sys.sysScope(el);
    let stage = 'none', clockOff = null, lockUrl = null;
    const P = () => sys.prefs();
    const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
    const dateStr = d => (d.getMonth() + 1) + '月' + d.getDate() + '日，' + WD_L[d.getDay()];

    function show(html, cls) { el.className = 'w11-session w11-sys ' + (sys.shellMode === 'D' ? 'w11-D' : 'w11-L') + ' ' + (cls || ''); el.innerHTML = html; el.style.display = 'flex'; el.style.opacity = '1'; }
    function hide() { el.style.opacity = '0'; setTimeout(() => { if (stage === 'desktop') { el.style.display = 'none'; el.innerHTML = ''; } }, 400); }
    function stopClock() { if (clockOff) { clockOff(); clockOff = null; } }
    async function lockBg() {
      if (!lockUrl || lockUrl.w !== P().lockWall) lockUrl = { w: P().lockWall, u: await NS.walls.url(P().lockWall, ctx.screen.w, ctx.screen.h) };
      return lockUrl.u;
    }
    const spinner = '<div class="w11-ring"></div>';

    function boot() {
      stage = 'boot';
      show('<div class="ss-boot">' + NS.icon('winlogo', 110) + '<div class="ss-ring">' + spinner + '</div></div>', 'ss-black');
      ctx.timeout(lock, 2600);
    }
    async function lock() {
      stage = 'lock';
      const u = await lockBg();
      show('<div class="ss-bg" style="background-image:url(\'' + u + '\')"></div><div class="ss-lockc"><div class="ss-time"></div><div class="ss-date"></div></div>' +
        '<div class="ss-lstat">' + NS.gl('wifi', 18) + NS.gl('battery', 18) + '</div><div class="ss-hint">单击或按任意键解锁</div>', 'ss-lock');
      const tick = () => { const d = new Date(), t = el.querySelector('.ss-time'); if (t) { t.textContent = hm(d); el.querySelector('.ss-date').textContent = dateStr(d); } };
      tick(); stopClock(); const iv = setInterval(tick, 1000); clockOff = () => clearInterval(iv);
      const up = () => { el.removeEventListener('pointerdown', up); document.removeEventListener('keydown', kd, true); sys.beep('unlock'); login(); };
      const kd = e => { if (stage === 'lock' && !e.repeat) up(); };
      el.addEventListener('pointerdown', up);
      ctx.listen(document, 'keydown', kd, true);
    }
    async function login() {
      stage = 'login';
      const u = await lockBg();
      show('<div class="ss-bg blur" style="background-image:url(\'' + u + '\')"></div><div class="ss-login"><div class="ss-av">' + NS.icon('avatar', 128) + '</div><div class="ss-name">' + sys.userName() + '</div>' +
        '<button class="w11-btn accent ss-go">登录</button></div><div class="ss-lstat"><button class="w11-ib ss-wifi" data-tip="网络">' + NS.gl('wifi', 18) + '</button><button class="w11-ib ss-pw" data-tip="电源">' + NS.gl('power', 18) + '</button></div>', 'ss-lock');
      const go = el.querySelector('.ss-go'); go.focus();
      go.onclick = () => enterDesktop();
      el.querySelector('.ss-pw').onclick = e => sys.ui.menu([
        { label: '睡眠', icon: 'sleep', action: () => power('sleep') }, { label: '关机', icon: 'shutdown', action: () => power('shutdown') }, { label: '重启', icon: 'restart', action: () => power('restart') }],
        { anchor: e.currentTarget, side: 'top', align: 'end' });
      el.querySelector('.ss-wifi').onclick = () => sys.msgbox({ title: '网络', text: '当前已连接到 ' + P().wifiNet + '。', icon: 'info' });
    }
    function enterDesktop(instant) {
      stage = 'desktop'; stopClock();
      sys.loggedIn = true;
      if (instant) { el.style.display = 'none'; el.innerHTML = ''; } else { hide(); if (P().startupSound) sys.beep('logon'); }
      sys.desktop.layout(); sys.emit('login');
      if (!instant) { sys.afterDesktop && sys.afterDesktop(); sys.notify && ctx.timeout(() => sys.notify({ title: '欢迎使用 Windows 11', body: '按 Win 键打开开始菜单，右键桌面可个性化设置。', app: 'settings' }), 1800); }
    }
    function lockNow() { sys.ui.closeMenus(); sys.flyouts.closeAll(); sys.loggedIn = false; lock(); }
    function power(kind) {
      sys.ui.closeMenus(); sys.flyouts.closeAll();
      if (kind === 'lock') return lockNow();
      if (kind === 'logoff') { sys.wm.closeAll(true); sys.loggedIn = false; return login(); }
      if (kind === 'sleep') {
        show('', 'ss-black'); stage = 'sleep'; sys.loggedIn = false;
        const wake = () => { document.removeEventListener('keydown', wake, true); el.removeEventListener('pointerdown', wake); lock(); };
        el.addEventListener('pointerdown', wake); ctx.listen(document, 'keydown', wake, true); return;
      }
      const msg = kind === 'restart' ? '正在重新启动' : '正在关机';
      sys.wm.closeAll(true); stage = 'off'; sys.loggedIn = false; sys.fs.flush();
      show('<div class="ss-boot">' + spinner + '<div class="ss-msg">' + msg + '</div></div>', 'ss-black');
      ctx.timeout(() => ctx.power(kind === 'restart' ? 'restart' : 'off'), ctx.fast ? 400 : 1800);
    }
    ctx.on('power-press', () => { if (stage === 'desktop') sys.ui.menu([{ label: '睡眠', icon: 'sleep', action: () => power('sleep') }, { label: '关机', icon: 'shutdown', action: () => power('shutdown') }, { label: '重启', icon: 'restart', action: () => power('restart') }], { x: 20, y: 20 }); });
    /* Ctrl+Alt+Del 安全屏幕 */
    ctx.listen(document, 'keydown', e => {
      if (!(e.ctrlKey && e.altKey && e.key === 'Delete') || stage !== 'desktop') return;
      e.preventDefault(); sys.ui.closeMenus(); sys.flyouts.closeAll(); sys.start.close();
      const cad = sys.sysScope(h('<div class="ss-cad"><div class="cl">' + [['lock', '锁定', 'lock'], ['logoff', '注销', 'signout'], ['task', '任务管理器', 'task'], ['cancel', '取消', 'close']].map(a => '<button data-a="' + a[0] + '">' + NS.gl(a[2], 18) + a[1] + '</button>').join('') + '</div></div>'));
      sys.overlay.appendChild(cad);
      cad.onclick = ev => { const b = ev.target.closest('[data-a]'); if (!b && ev.target !== cad) return; cad.remove(); if (!b) return; const a = b.dataset.a; if (a === 'lock') power('lock'); else if (a === 'logoff') power('logoff'); else if (a === 'task') sys.launch('taskmgr', {}); };
    });
    ctx.cleanup(stopClock);
    return { boot, lock: lockNow, power, enterDesktop, stage: () => stage };
  };
})();
