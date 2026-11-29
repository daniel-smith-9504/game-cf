/* ===========================================================
   Win10 · 会话：开机徽标 → 锁屏 → 登录 → 欢迎 → 桌面；锁定 / 注销 / 睡眠 / 关机 / 重启；
   Ctrl+Alt+Del 安全屏幕；空闲关屏与睡眠（设置 > 电源和睡眠）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  NS.spinner = function (size, color) {
    return '<div class="w10-spin" style="width:' + size + 'px;height:' + size + 'px;' + (color ? 'color:' + color : '') + '">' + '<i></i><i></i><i></i><i></i><i></i>' + '</div>';
  };
  NS.avatarHtml = function (sys, size) {
    const u = sys.user();
    if (u.pic) return '<span class="w10-ava" style="width:' + size + 'px;height:' + size + 'px;background-image:url(&quot;' + esc(u.pic) + '&quot;)"></span>';
    return '<span class="w10-ava" style="width:' + size + 'px;height:' + size + 'px">' + NS.icon('user', size) + '</span>';
  };

  NS.mkSession = function (sys) {
    const ctx = sys.ctx, el = sys.sessionEl;
    let state = 'off', lastInput = Date.now(), screenOff = false;
    const wd = d => OSSim.u.WD_L[d.getDay()];

    function show(html, cls) {
      el.innerHTML = '';
      const s = h('<div class="w10-ss ' + (cls || '') + '">' + html + '</div>');
      el.appendChild(s); el.classList.add('on');
      return s;
    }
    function hide() { el.classList.remove('on'); el.innerHTML = ''; }

    /* ---------- 开机 ---------- */
    function boot() {
      state = 'boot';
      show('<div class="bt-logo">' + NS.logo(124, '#1a8fe3') + '</div><div class="bt-spin">' + NS.spinner(46, '#fff') + '</div>', 'w10-boot');
      ctx.timeout(() => lock(true), 2800);
    }

    /* ---------- 锁屏 ---------- */
    function lock(fromBoot) {
      state = 'lock';
      sys.ui.closeMenus();
      if (sys.start) sys.start.close();
      if (sys.action) sys.action.close();
      const c = sys.cfg();
      const s = show('<div class="lk-bg"></div><div class="lk-pane"><div class="lk-time"></div><div class="lk-date"></div><div class="lk-notes"></div>' +
        '<div class="lk-stat">' + NS.g(c.airplane ? 'airplane' : c.wifi ? 'wifi' : 'wifioff', 20) + NS.g('battery', 22) + '</div></div>' +
        '<div class="lg"></div>', 'w10-lock' + (fromBoot ? ' fade' : ''));
      sys.lockWallUrl().then(u => { const b = s.querySelector('.lk-bg'); if (b) b.style.backgroundImage = 'url("' + u + '")'; const g = s.querySelector('.lg'); if (g) g.style.setProperty('--w10-lgbg', 'url("' + u + '")'); });
      const tick = () => {
        const d = sys.now(), t = s.querySelector('.lk-time'); if (!t) return;
        t.textContent = OSSim.u.fmtDate(d, c.shortTime === 'HH:mm' ? 'HH:mm' : 'H:mm');
        s.querySelector('.lk-date').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日，' + wd(d);
      };
      tick();
      const ti = setInterval(tick, 1000);
      // 锁屏通知
      if (c.notifyLock && sys.action && fromBoot !== true) {
        const n = sys.action.list().slice(0, 3);
        s.querySelector('.lk-notes').innerHTML = n.map(x => '<div class="lk-n">' + NS.icon(x.icon || 'winlogo', 16) + '<span>' + esc(x.title) + '</span></div>').join('');
      }
      let up = false;
      const pane = s.querySelector('.lk-pane');
      const goUp = () => { if (up) return; up = true; clearInterval(ti); pane.classList.add('up'); s.querySelector('.lk-bg').classList.add('up'); login(s); };
      s.addEventListener('click', e => { if (!up) goUp(); });
      let sy = null;
      pane.addEventListener('pointerdown', e => { sy = e.clientY; });
      pane.addEventListener('pointermove', e => { if (sy != null && sy - e.clientY > 40) { sy = null; goUp(); } });
      const key = e => { if (state === 'lock' && !up && e.key !== 'Shift') { goUp(); } };
      document.addEventListener('keydown', key);
      s._off = () => { document.removeEventListener('keydown', key); clearInterval(ti); };
      sys.emit('lock');
    }

    /* ---------- 登录 ---------- */
    function login(s) {
      state = 'login';
      const u = sys.user(), lg = s.querySelector('.lg');
      let mode = u.pin ? 'pin' : u.password ? 'pwd' : 'none';
      function render() {
        lg.innerHTML = '<div class="lg-c">' + NS.avatarHtml(sys, 190) + '<div class="lg-n">' + esc(u.name) + '</div>' +
          (mode === 'none' ? '<button class="lg-go">登录</button>' :
            '<div class="lg-in"><input type="password" placeholder="' + (mode === 'pin' ? 'PIN' : '密码') + '"' + (mode === 'pin' ? ' inputmode="numeric"' : '') + ' autocomplete="off"><i class="lg-eye">' + NS.g('eye', 14) + '</i>' +
            (mode === 'pwd' ? '<button class="lg-arrow">' + NS.g('arrowr', 16) + '</button>' : '') + '</div>' +
            '<div class="lg-msg"></div>' +
            (mode === 'pin' ? '<a class="lg-link" data-a="forgot">我忘记了我的 PIN</a>' : '') +
            (u.pin && u.password ? '<a class="lg-link" data-a="opts">登录选项</a><div class="lg-opts" hidden><i data-m="pin" data-tip="Windows Hello PIN">' + NS.g('pinpad', 22) + '</i><i data-m="pwd" data-tip="密码">' + NS.g('key', 22) + '</i></div>' : '')) +
          '</div><div class="lg-users"><div class="lg-u sel">' + NS.avatarHtml(sys, 40) + '<span>' + esc(u.name) + '</span></div></div>' +
          '<div class="lg-br"><i data-a="net" data-tip="网络">' + NS.g(sys.cfg().wifi && !sys.cfg().airplane ? 'wifi' : 'wifioff', 20) + '</i><i data-a="ease" data-tip="轻松使用">' + NS.g('accessibility', 20) + '</i><i data-a="power" data-tip="电源">' + NS.g('power', 20) + '</i></div>';
        const inp = lg.querySelector('input');
        if (inp) {
          setTimeout(() => inp.focus(), 420);
          inp.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Enter') check(inp.value);
            if (e.key === 'Escape') { inp.value = ''; }
          });
          inp.addEventListener('input', () => { if (mode === 'pin' && inp.value.length >= u.pin.length && inp.value === u.pin) check(inp.value); });
          lg.querySelector('.lg-eye').addEventListener('pointerdown', () => { inp.type = 'text'; });
          lg.querySelector('.lg-eye').addEventListener('pointerup', () => { inp.type = 'password'; });
        }
        const arrow = lg.querySelector('.lg-arrow'); if (arrow) arrow.onclick = () => check(inp.value);
        const go = lg.querySelector('.lg-go'); if (go) { go.onclick = () => welcome(s); setTimeout(() => go.focus(), 400); }
      }
      function check(v) {
        const ok = mode === 'pin' ? v === u.pin : v === u.password;
        if (ok) { welcome(s); return; }
        lg.querySelector('.lg-in').hidden = true;
        lg.querySelector('.lg-msg').innerHTML = (mode === 'pin' ? 'PIN 不正确。请重试。' : '密码不正确。请再试一次。') + '<button class="lg-ok">确定</button>';
        lg.querySelector('.lg-ok').onclick = () => render();
        setTimeout(() => { const b = lg.querySelector('.lg-ok'); b && b.focus(); }, 30);
      }
      lg.addEventListener('click', e => {
        e.stopPropagation();
        const a = e.target.closest('[data-a],[data-m]'); if (!a) return;
        const k = a.getAttribute('data-a');
        if (a.hasAttribute('data-m')) { mode = a.getAttribute('data-m'); render(); return; }
        if (k === 'opts') { const o = lg.querySelector('.lg-opts'); o.hidden = !o.hidden; }
        else if (k === 'forgot') {
          lg.querySelector('.lg-msg').innerHTML = u.password ? '请改用密码登录。' : '这台电脑上的 PIN 只能在"设置 &gt; 帐户 &gt; 登录选项"里重置。<button class="lg-ok">使用无密码登录</button>';
          if (u.password) { mode = 'pwd'; render(); }
          else lg.querySelector('.lg-ok').onclick = () => { sys.setUser({ pin: '' }); welcome(s); };
        }
        else if (k === 'power') sys.ui.menu([{ label: '睡眠', action: () => sleep() }, { label: '关机', action: () => shutdown('off') }, { label: '重启', action: () => shutdown('restart') }], { anchor: a, side: 'top', align: 'end' }, { dark: true });
        else if (k === 'net') { const c = sys.cfg(); sys.ui.menu([{ label: c.airplane ? '飞行模式' : c.wifi ? '已连接：' + c.wifiNet : 'WLAN 已关闭', disabled: true }, '-', { label: c.wifi ? '关闭 WLAN' : '打开 WLAN', action: () => { sys.set({ wifi: !c.wifi }); render(); } }], { anchor: a, side: 'top', align: 'end' }, { dark: true }); }
        else if (k === 'ease') { const c = sys.cfg(); sys.ui.menu([{ label: '颜色滤镜（灰度）', checked: c.filterOn, action: () => sys.set({ filterOn: !c.filterOn, filter: 'gray' }) }, { label: '在 Windows 中显示动画', checked: c.animations, action: () => sys.set({ animations: !c.animations }) }], { anchor: a, side: 'top', align: 'end' }, { dark: true }); }
      });
      render();
    }

    function welcome(s) {
      state = 'welcome';
      if (s && s._off) s._off();
      const lg = s.querySelector('.lg');
      lg.innerHTML = '<div class="lg-c">' + NS.avatarHtml(sys, 190) + '<div class="lg-n">' + esc(sys.user().name) + '</div><div class="lg-wel">' + NS.spinner(26, '#fff') + '<span>欢迎</span></div></div>';
      const first = !sys.desktopShown;
      ctx.timeout(() => { enterDesktop(); if (first) sys.afterDesktop(); }, first ? 1400 : 700);
    }

    function enterDesktop(instant) {
      state = 'desktop';
      const s = el.querySelector('.w10-ss');
      if (s && s._off) s._off();
      sys.desktopShown = true;
      if (instant || !s) hide();
      else { s.classList.add('out'); ctx.timeout(hide, 450); }
      lastInput = Date.now();
      sys.emit('desktop');
    }

    /* ---------- 关机 / 重启 / 注销 / 睡眠 ---------- */
    function busy(text) {
      return show('<div class="bz-c">' + NS.spinner(46, '#fff') + '<div class="bz-t">' + esc(text) + '</div></div>', 'w10-busy');
    }
    function closeAll() { sys.ui.closeMenus(); if (sys.start) sys.start.close(); if (sys.action) sys.action.close(); sys.wm.closeAll(true); }
    function shutdown(kind) {
      if (kind === 'sleep') return sleep();
      if (kind === 'logoff' || kind === 'signout') return signOut();
      state = 'busy';
      closeAll();
      sys.fs.flush();
      busy(kind === 'restart' ? '正在重新启动' : '正在关机');
      ctx.timeout(() => { show('', 'w10-black'); ctx.timeout(() => ctx.power(kind === 'restart' ? 'restart' : 'off'), 500); }, 2400);
    }
    function signOut() {
      state = 'busy';
      closeAll();
      busy('正在注销');
      sys.desktopShown = false;
      ctx.timeout(() => lock(), 1600);
    }
    function sleep() {
      state = 'sleep';
      sys.ui.closeMenus(); if (sys.start) sys.start.close(); if (sys.action) sys.action.close();
      const s = show('', 'w10-black');
      const wake = () => {
        document.removeEventListener('keydown', wake);
        if (sys.cfg().requireSignIn || !sys.desktopShown) lock(); else enterDesktop(true);
      };
      setTimeout(() => { s.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake); }, 600);
    }

    /* ---------- Ctrl+Alt+Del ---------- */
    function security() {
      if (state !== 'desktop') return;
      state = 'secure';
      sys.ui.closeMenus();
      const s = show('<div class="sc-l">' + [['lock', '锁定'], ['switch', '切换用户'], ['signout', '注销'], ['pwd', '更改密码'], ['taskmgr', '任务管理器']].map(a => '<a data-a="' + a[0] + '">' + a[1] + '</a>').join('') +
        '</div><button class="sc-cancel">取消</button><div class="lg-br"><i data-a="power" data-tip="电源">' + NS.g('power', 20) + '</i></div>', 'w10-secure');
      const back = () => enterDesktop(true);
      s.addEventListener('click', e => {
        const a = e.target.closest('[data-a]');
        if (e.target.closest('.sc-cancel')) return back();
        if (!a) return;
        const k = a.getAttribute('data-a');
        if (k === 'lock' || k === 'switch') lock();
        else if (k === 'signout') signOut();
        else if (k === 'taskmgr') { back(); sys.launch('taskmgr', {}); }
        else if (k === 'pwd') { back(); sys.launch('settings', { page: 'signin' }); }
        else if (k === 'power') sys.ui.menu([{ label: '睡眠', action: sleep }, { label: '关机', action: () => shutdown('off') }, { label: '重启', action: () => shutdown('restart') }], { anchor: a, side: 'top', align: 'end' }, { dark: true });
      });
      const k = e => { if (e.key === 'Escape' && state === 'secure') { document.removeEventListener('keydown', k); back(); } };
      document.addEventListener('keydown', k);
    }
    ctx.listen(document, 'keydown', e => {
      if (e.ctrlKey && e.altKey && (e.key === 'Delete' || e.key === 'Del' || e.keyCode === 46)) { e.preventDefault(); security(); }
    });

    /* ---------- 空闲：关闭屏幕 / 睡眠 ---------- */
    const poke = () => { lastInput = Date.now(); if (screenOff) { screenOff = false; sys.root.classList.remove('w10-screenoff'); } };
    ['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach(t => ctx.listen(sys.root, t, poke, true));
    ctx.listen(document, 'keydown', poke, true);
    ctx.interval(() => {
      if (state !== 'desktop') return;
      const c = sys.cfg(), idle = (Date.now() - lastInput) / 60000;
      if (c.sleep > 0 && idle >= c.sleep) { sleep(); return; }
      if (c.screenOff > 0 && idle >= c.screenOff && !screenOff) { screenOff = true; sys.root.classList.add('w10-screenoff'); }
    }, 5000);

    function hostCmd(cmd) {
      if (cmd === 'shutdown') shutdown('off');
      else if (cmd === 'cad') { if (state === 'desktop') security(); else if (state === 'lock') { const s = el.querySelector('.w10-lock'); s && s.click(); } }
    }

    return { boot, lock, enterDesktop, shutdown, signOut, sleep, security, hostCmd, get state() { return state; } };
  };
})();
