/* ===========================================================
   macOS · 开机（黑屏白苹果 + 细进度条）、登录/锁定屏幕、退出登录、睡眠、关机/重新启动确认
   S.bootSequence()  S.enterDesktop(fast)  S.lock()  S.logoutDialog()  S.powerDialog('off'|'restart')  S.powerNow(action)  S.sleep()
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate } = OSSim.u;

  NS.mod.login = function (S) {
    const ctx = S.ctx, A = S.A, root = S.root;
    S.locked = false;

    /* ---------- 开机 ---------- */
    S.bootSequence = function () {
      S.locked = true;
      const boot = h('<div class="mx-boot"><div class="mx-boot-logo">' + A.glyph('apple-logo', { size: 112, color: '#fff' }) + '</div><div class="mx-boot-bar"><i></i></div></div>');
      root.appendChild(boot);
      const bar = boot.querySelector('.mx-boot-bar i');
      let p = 0;
      const steps = [[300, .08], [700, .22], [1100, .38], [1500, .52], [1800, .7], [2300, .86], [2700, 1]];
      steps.forEach(([t, v]) => ctx.timeout(() => { p = v; bar.style.width = (v * 100) + '%'; }, t));
      ctx.timeout(() => {
        showLogin({ boot: true });
        boot.classList.add('mx-out');
        ctx.timeout(() => boot.remove(), 700);
      }, 3200);
    };

    /* ---------- 登录 / 锁定屏幕 ---------- */
    let loginEl = null;
    function showLogin(o) {
      o = o || {};
      if (loginEl) return;
      S.locked = true;
      NS.ui.closeMenus(true);
      const st = S.settings;
      loginEl = h('<div class="mx-login' + (o.lock ? ' mx-login-lock' : '') + '">' +
        '<div class="mx-login-bg" style="background-image:url(&quot;' + S.wallpaperUrl(S.currentWallpaperId(), 1440, 900) + '&quot;)"></div>' +
        '<div class="mx-login-status"><span class="mx-login-ime">简体拼音</span>' + A.glyph('wifi', { size: 16, level: st.wifi ? 3 : 0 }) + A.glyph('battery', { size: 25, level: 87 }) + '</div>' +
        '<div class="mx-login-clock"><div class="mx-login-date"></div><div class="mx-login-time"></div></div>' +
        '<div class="mx-login-user">' +
          '<div class="mx-login-avatar">' + A.avatar({ size: 64, name: st.userName }) + '</div>' +
          '<div class="mx-login-name">' + esc(st.userName) + '</div>' +
          '<div class="mx-login-field"><input type="password" placeholder="输入密码" autocomplete="off"><button class="mx-login-go" tabindex="-1">' + NS.symSvg('nav-fwd', 12) + '</button><span class="mx-login-spin"></span></div>' +
          '<div class="mx-login-hint">' + (o.lock ? '' : '') + '</div>' +
        '</div>' +
        (o.lock ? '' : '<div class="mx-login-power">' +
          '<button data-p="sleep"><span>' + A.glyph('sleep', { size: 22 }) + '</span>睡眠</button>' +
          '<button data-p="restart"><span>' + A.glyph('restart', { size: 22 }) + '</span>重新启动</button>' +
          '<button data-p="off"><span>' + A.glyph('power', { size: 22 }) + '</span>关机</button></div>') +
        '</div>');
      root.appendChild(loginEl);
      const el = loginEl;
      // 背景是要再做 26px 模糊的壁纸：直接用桌面壁纸已经转好的位图（没有就转一张半分辨率的，模糊后看不出），WebKit 重画时不用再渲染 SVG
      { const bgEl = el.querySelector('.mx-login-bg'), m = /url\("(.*)"\)/.exec(bgEl.style.backgroundImage || ''); if (m) OSSim.u.rasterBg(bgEl, m[1], { reuse: true, factor: .5 }); }
      const input = el.querySelector('input'), field = el.querySelector('.mx-login-field');
      const tick = () => {
        const d = new Date();
        el.querySelector('.mx-login-date').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_L[d.getDay()];
        el.querySelector('.mx-login-time').textContent = fmtDate(d, S.settings.clock24 ? 'H:mm' : 'h:mm');
      };
      tick();
      const iv = setInterval(tick, 1000);
      el._iv = iv;
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('mx-in')));
      setTimeout(() => input.focus(), 400);
      const submit = () => {
        const pw = S.settings.password || '';
        if (pw && input.value !== pw) {
          field.classList.remove('mx-shake'); void field.offsetWidth; field.classList.add('mx-shake');
          el.querySelector('.mx-login-hint').textContent = '密码不正确';
          input.select();
          return;
        }
        field.classList.add('mx-busy');
        input.blur();
        setTimeout(() => unlock(o), 650);
      };
      input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') submit(); });
      input.addEventListener('input', () => { el.querySelector('.mx-login-hint').textContent = ''; field.classList.toggle('mx-has', !!input.value); });
      el.querySelector('.mx-login-go').addEventListener('click', submit);
      el.querySelector('.mx-login-avatar').addEventListener('click', () => input.focus());
      el.addEventListener('pointerdown', e => { if (!e.target.closest('input,button')) setTimeout(() => input.focus(), 0); });
      el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => {
        const p = b.dataset.p;
        if (p === 'sleep') { goSleep(); return; }
        blackout(() => ctx.power(p));
      }));
    }
    function unlock(o) {
      const el = loginEl; if (!el) return;
      loginEl = null;
      clearInterval(el._iv);
      el.classList.add('mx-out');
      S.locked = false;
      setTimeout(() => el.remove(), 700);
      if (!o.lock) S.enterDesktop(false);
    }

    S.enterDesktop = function (fast) {
      root.classList.add('mx-in-desktop');
      if (!fast) {
        S.el.stage.classList.add('mx-arrive');
        setTimeout(() => S.el.stage.classList.remove('mx-arrive'), 900);
      }
      S.locked = false;
      const a = ctx.openApp;
      const login = S.settings.loginItems || [];
      ctx.timeout(() => {
        if (a) S.openApp(a, ctx.params.get('pane') ? { pane: ctx.params.get('pane') } : undefined);
        else if (!fast) login.forEach(id => NS.apps[id] && S.openApp(id));
        if (!fast && !ctx.store.get('welcomed')) {
          ctx.store.set('welcomed', true);
          setTimeout(() => S.notify({ app: 'tips', icon: 'tips', title: '欢迎使用 macOS Sequoia', body: '这是用网页复刻的界面。按 ⌘ 空格（或 Ctrl 空格）可以打开聚焦搜索。' }), 1500);
        }
      }, fast ? 0 : 500);
    };
    S.lock = function () { showLogin({ lock: true }); };

    /* ---------- 睡眠 ---------- */
    function goSleep() {
      const z = h('<div class="mx-sleep"></div>');
      root.appendChild(z);
      requestAnimationFrame(() => z.classList.add('mx-in'));
      const wake = () => {
        document.removeEventListener('keydown', wake, true); z.removeEventListener('pointerdown', wake);
        if (!loginEl) showLogin({ lock: true });
        z.classList.remove('mx-in'); setTimeout(() => z.remove(), 500);
      };
      setTimeout(() => { document.addEventListener('keydown', wake, true); z.addEventListener('pointerdown', wake); }, 800);
    }
    S.sleep = goSleep;

    /* ---------- 黑屏 ---------- */
    function blackout(cb) {
      const z = h('<div class="mx-sleep mx-black"></div>');
      root.appendChild(z);
      requestAnimationFrame(() => z.classList.add('mx-in'));
      setTimeout(cb, 1100);
    }
    function quitAll() {
      Array.from(S.running.keys()).forEach(id => { if (id !== 'finder') S.quitApp(id, true); });
      S.wm.closeAll(true);
    }
    S.powerNow = function (action) {
      quitAll();
      blackout(() => ctx.power(action === 'restart' ? 'restart' : 'off'));
    };

    /* ---------- 确认对话框（带 60 秒倒计时） ---------- */
    async function confirmDialog(kind) {
      const T = {
        off: ['你确定要现在关闭电脑吗？', n => '如果你不进行任何操作，电脑将在 ' + n + ' 秒后自动关机。', '关机', 'power'],
        restart: ['你确定要现在重新启动电脑吗？', n => '如果你不进行任何操作，电脑将在 ' + n + ' 秒后自动重新启动。', '重新启动', 'restart'],
        logout: ['你确定要退出所有应用程序并退出登录吗？', n => '如果你不进行任何操作，系统将在 ' + n + ' 秒后自动退出登录。', '退出登录', 'person']
      }[kind];
      const icon = '<span class="mx-pw-icon">' + A.glyph(T[3], { size: 34 }) + '</span>';
      const r = await S.alert({ icon, title: T[0], checkbox: '再次登录时重新打开窗口', buttons: [{ label: T[2], primary: true }, { label: '取消', cancel: true }], countdown: { seconds: 60, format: T[1], onEnd: 0 } });
      return r.index === 0;
    }
    S.powerDialog = async function (kind) {
      if (!(await confirmDialog(kind))) return;
      S.powerNow(kind);
    };
    S.logoutDialog = async function () {
      if (!(await confirmDialog('logout'))) return;
      quitAll();
      root.classList.remove('mx-in-desktop');
      setTimeout(() => showLogin({}), 300);
    };
  };
})();
