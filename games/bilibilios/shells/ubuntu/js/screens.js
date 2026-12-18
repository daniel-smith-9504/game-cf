/* OSSim · Ubuntu —— 开机画面（Plymouth）、GDM 登录、锁屏、结束会话对话框、关机画面 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const { h, q, qa, esc, fmtDate, sleep } = OSSim.u;
  const ui = NS.ui;
  const sc = NS.screens = {};

  const WD = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function spinner(cls) {
    let s = '<div class="ub-plym-spin ' + (cls || '') + '">';
    for (let i = 0; i < 12; i++) s += '<i style="transform:rotate(' + (i * 30) + 'deg);animation-delay:' + (-(12 - i) / 12).toFixed(3) + 's"></i>';
    return s + '</div>';
  }

  /* ---------- Plymouth 开机画面 ---------- */
  sc.boot = function (S, o) {
    o = o || {};
    return new Promise(resolve => {
      const el = h('<div class="ub-plymouth">' +
        '<div class="ub-plym-logo">' + NS.art.cof({ color: '#fff' }) + '</div>' +
        spinner() +
        '<div class="ub-plym-brand"><span class="cof">' + NS.art.cof({ color: '#fff' }) + '</span><span class="word">ubuntu</span></div>' +
        (o.msg ? '<div class="ub-plym-msg">' + esc(o.msg) + '</div>' : '') +
      '</div>');
      S.root.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      S.ctx.timeout(() => {
        if (o.stay) { resolve(el); return; }
        el.classList.add('fade');
        S.ctx.timeout(() => { el.remove(); resolve(); }, 450);
      }, o.duration || 3200);
    });
  };

  /* ---------- 顶栏（GDM / 锁屏用的精简版） ---------- */
  function miniPanel(S, o) {
    o = o || {};
    const el = h('<div class="ub-panel ub-mini-panel">' +
      '<div class="ub-panel-left"></div>' +
      '<div class="ub-panel-center">' + (o.clock ? '<span class="ub-pbtn ub-clock"><span class="ub-clock-text"></span></span>' : '') + '</div>' +
      '<div class="ub-panel-right"><span class="ub-pbtn ub-status"><span class="ub-st-icons">' +
        ui.ic('preferences-desktop-accessibility') + ui.ic(S.set.wifi ? 'network-wireless-signal-excellent' : 'network-wireless-offline') + ui.ic('audio-volume-medium') + ui.ic('battery-level-90-charging') + ui.ic('system-shutdown') +
      '</span></span></div></div>');
    if (o.clock) {
      const paint = () => { const t = q('.ub-clock-text', el); if (t) t.textContent = fmtDate(new Date(), 'M月D日 HH:mm'); };
      paint(); const iv = setInterval(paint, 1000); el._stop = () => clearInterval(iv);
    }
    q('.ub-status', el).addEventListener('click', e => {
      e.stopPropagation();
      ui.menu([
        { label: '挂起', action: () => {} },
        { label: '重启…', action: () => sc.endSessionDialog(S, 'restart', { greeter: true }) },
        { label: '关机…', action: () => sc.endSessionDialog(S, 'off', { greeter: true }) }
      ], { anchor: q('.ub-status', el), side: 'bottom', align: 'end', gap: 4 }, { shell: true });
    });
    return el;
  }

  /* ---------- GDM 登录界面 ---------- */
  sc.gdm = function (S) {
    return new Promise(resolve => {
      const el = h('<div class="ub-gdm">' +
        '<div class="ub-gdm-stage">' +
          '<div class="ub-gdm-list">' +
            '<button class="ub-gdm-user"><span class="ub-avatar">' + NS.art.avatar() + '</span><span class="name">' + esc(S.user.full) + '</span></button>' +
          '</div>' +
          '<div class="ub-gdm-notlisted">未列出？</div>' +
          '<div class="ub-gdm-auth">' +
            '<div class="ub-gdm-who"><span class="ub-avatar big">' + NS.art.avatar() + '</span><div class="name">' + esc(S.user.full) + '</div></div>' +
            '<div class="ub-gdm-row"><button class="ub-gdm-back" title="返回">' + ui.ic('go-previous') + '</button>' +
              '<div class="ub-gdm-entry"><input type="password" placeholder="密码" autocomplete="off"><span class="ub-gdm-busy">' + ui.spinner(16) + '</span>' +
              '<button class="ub-gdm-go" title="解锁">' + ui.ic('go-next') + '</button></div>' +
              '<span class="ub-gdm-spacer"></span></div>' +
            '<div class="ub-gdm-msg"></div>' +
          '</div>' +
        '</div>' +
        '<div class="ub-gdm-logo"><span class="cof">' + NS.art.cof({ color: '#fff' }) + '</span><span class="word">ubuntu</span></div>' +
      '</div>');
      const panel = miniPanel(S, { clock: true });
      el.appendChild(panel);
      S.root.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      const input = q('input', el);
      const pick = () => { el.classList.add('authing'); setTimeout(() => input.focus(), 260); };
      q('.ub-gdm-user', el).addEventListener('click', pick);
      q('.ub-gdm-back', el).addEventListener('click', () => { el.classList.remove('authing'); input.value = ''; q('.ub-gdm-msg', el).textContent = ''; });
      q('.ub-gdm-notlisted', el).addEventListener('click', () => { q('.ub-gdm-msg', el).textContent = ''; pick(); });
      let busy = false;
      const submit = () => {
        if (busy) return;
        busy = true;
        el.classList.add('busy');
        input.disabled = true;
        setTimeout(() => {
          if (!pwOk(S, input, el, q('.ub-gdm-msg', el))) { busy = false; return; }
          el.classList.add('leaving');
          setTimeout(() => { panel._stop && panel._stop(); el.remove(); resolve(); }, 520);
        }, 700);
      };
      q('.ub-gdm-go', el).addEventListener('click', submit);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') q('.ub-gdm-back', el).click(); });
      el.addEventListener('keydown', e => { if (!el.classList.contains('authing') && e.key === 'Enter') pick(); });
      setTimeout(() => q('.ub-gdm-user', el).focus(), 400);
    });
  };

  /* 密码校验：设置了密码时必须输入正确；未设置时任意输入均可 */
  function pwOk(S, input, el, msg) {
    const pw = S.set.password;
    if (!pw || input.value === pw) { if (msg) msg.textContent = ''; return true; }
    el.classList.remove('busy');
    input.disabled = false; input.value = ''; input.focus();
    if (msg) msg.textContent = '抱歉，认证失败。请再试一次。';
    const box = input.closest('.ub-gdm-entry');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    NS.audio && NS.audio.beep();
    return false;
  }

  /* ---------- 锁屏 ---------- */
  sc.lock = function (S, o) {
    o = o || {};
    if (S.locked || !S.el.session) return;
    S.locked = true;
    ui.closeMenus();
    S.panel && S.panel.closePop();
    const el = h('<div class="ub-lock">' +
      '<div class="ub-lock-bg"></div>' +
      '<div class="ub-lock-clock"><div class="date"></div><div class="time"></div><div class="hint">' + (o.switchUser ? '点击或按任意键切换用户' : '点击或按任意键以解锁') + '</div></div>' +
      '<div class="ub-lock-auth">' +
        '<span class="ub-avatar big">' + NS.art.avatar() + '</span><div class="name">' + esc(S.user.full) + '</div>' +
        '<div class="ub-gdm-entry"><input type="password" placeholder="密码" autocomplete="off"><span class="ub-gdm-busy">' + ui.spinner(16) + '</span><button class="ub-gdm-go">' + ui.ic('go-next') + '</button></div>' +
        '<div class="ub-gdm-msg ub-lock-msg"></div>' +
        '<button class="ub-lock-switch">切换用户…</button>' +
      '</div>' +
      '<div class="ub-lock-notifs"></div>' +
    '</div>');
    q('.ub-lock-bg', el).style.backgroundImage = 'url("' + S.wallpaperUrl() + '")';
    const panel = miniPanel(S, { clock: false });
    el.appendChild(panel);
    const ns = (S.notifs || []).slice(0, 2);
    if (ns.length && S.set.notifLock) q('.ub-lock-notifs', el).innerHTML = ns.map(n => '<div class="ub-lock-nt">' + ui.appImg(n.icon && n.icon.indexOf('png:') === 0 ? n.icon.slice(4) : 'settings', 'ub-nt-icon') + '<span>' + esc(n.title) + '</span></div>').join('');
    S.root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const paint = () => {
      const d = new Date();
      q('.date', el).textContent = fmtDate(d, 'M月D日') + WD[d.getDay()];
      q('.time', el).textContent = S.set.h24 ? fmtDate(d, 'HH:mm') : fmtDate(d, 'h:mm');
    };
    paint();
    const iv = setInterval(paint, 1000);
    const input = q('input', el);
    const raise = () => { if (el.classList.contains('auth')) return; el.classList.add('auth'); setTimeout(() => input.focus(), 250); };
    el.addEventListener('click', e => { if (!e.target.closest('.ub-lock-auth') && !e.target.closest('.ub-panel')) raise(); });
    const key = e => {
      if (!document.body.contains(el)) return;
      if (!el.classList.contains('auth')) { if (e.key !== 'Shift' && e.key !== 'Control' && e.key !== 'Alt') { raise(); } e.stopPropagation(); return; }
      if (e.key === 'Escape') { el.classList.remove('auth'); input.blur(); }
    };
    document.addEventListener('keydown', key, true);
    let sy = null;
    el.addEventListener('pointerdown', e => { sy = e.clientY; });
    el.addEventListener('pointerup', e => { if (sy != null && sy - e.clientY > 60) raise(); sy = null; });
    const unlock = () => {
      if (el.classList.contains('busy')) return;
      el.classList.add('busy'); input.disabled = true;
      setTimeout(() => {
        if (!pwOk(S, input, el, q('.ub-lock-msg', el))) return;
        el.classList.add('leaving');
        setTimeout(() => { clearInterval(iv); document.removeEventListener('keydown', key, true); el.remove(); S.locked = false; }, 420);
      }, 500);
    };
    q('.ub-gdm-go', el).addEventListener('click', unlock);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
    q('.ub-lock-switch', el).addEventListener('click', () => {
      clearInterval(iv); document.removeEventListener('keydown', key, true);
      el.remove(); S.locked = false;
      NS.endSession(S, 'switch');
      sc.gdm(S).then(() => S.startSession());
    });
  };

  sc.suspend = function (S) {
    const el = h('<div class="ub-blackout"></div>');
    S.root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const wake = () => {
      el.removeEventListener('click', wake); document.removeEventListener('keydown', wake, true);
      if (S.set.screenLock) sc.lock(S);
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
    };
    setTimeout(() => { el.addEventListener('click', wake); document.addEventListener('keydown', wake, true); }, 800);
  };

  /* ---------- 空闲熄屏：任意输入唤醒；超过锁屏延迟则唤醒后为锁屏 ---------- */
  sc.blank = function (S) {
    if (S._blank || !S.el.session) return;
    const el = h('<div class="ub-blackout idle"></div>');
    S.root.appendChild(el);
    S._blank = el;
    requestAnimationFrame(() => el.classList.add('show'));
    const t0 = Date.now();
    const wake = () => {
      ['pointerdown', 'pointermove', 'wheel'].forEach(t => el.removeEventListener(t, wake));
      document.removeEventListener('keydown', wake, true);
      S._blank = null;
      if (S.set.screenLock && Date.now() - t0 >= (S.set.lockDelay || 0) * 1000) sc.lock(S);
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
      S.emit('wake');
    };
    setTimeout(() => { ['pointerdown', 'pointermove', 'wheel'].forEach(t => el.addEventListener(t, wake)); document.addEventListener('keydown', wake, true); }, 600);
  };

  /* ---------- 结束会话对话框（60 秒倒计时） ---------- */
  sc.endSessionDialog = function (S, kind, o) {
    o = o || {};
    if (S._esd) return;
    const T = {
      off: { title: '关机', msg: n => '系统将在 ' + n + ' 秒后自动关机。', btns: [['cancel', '取消'], ['restart', '重启'], ['off', '关机', 'destructive']] },
      restart: { title: '重启', msg: n => '系统将在 ' + n + ' 秒后自动重启。', btns: [['cancel', '取消'], ['restart', '重启', 'destructive']] },
      logout: { title: '注销', msg: n => S.user.full + ' 将在 ' + n + ' 秒后自动注销。', btns: [['cancel', '取消'], ['logout', '注销', 'destructive']] }
    }[kind];
    if (!T) return;
    let n = 60;
    const el = h('<div class="ub-modal-scrim"><div class="ub-esd">' +
      '<div class="ub-esd-body"><div class="ub-esd-title">' + T.title + '</div><div class="ub-esd-msg"></div>' +
      (kind !== 'logout' ? '<label class="ub-esd-upd"><span class="ub-check"></span>安装待处理的软件更新</label>' : '') + '</div>' +
      '<div class="ub-esd-btns">' + T.btns.map(b => '<button data-b="' + b[0] + '" class="' + (b[2] || '') + '">' + b[1] + '</button>').join('') + '</div></div></div>');
    S._esd = el;
    S.root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const msg = q('.ub-esd-msg', el);
    const paint = () => { msg.textContent = T.msg(n); };
    paint();
    const iv = setInterval(() => { n--; paint(); if (n <= 0) { done(kind); } }, 1000);
    const upd = q('.ub-esd-upd', el);
    if (upd) upd.addEventListener('click', () => upd.classList.toggle('on'));
    function close() { clearInterval(iv); document.removeEventListener('keydown', key, true); el.classList.remove('show'); setTimeout(() => el.remove(), 200); S._esd = null; }
    function done(b) {
      close();
      if (b === 'cancel') return;
      if (b === 'logout') { NS.endSession(S, 'logout'); sc.gdm(S).then(() => S.startSession()); return; }
      sc.shutdown(S, b);
    }
    qa('[data-b]', el).forEach(b => b.addEventListener('click', () => done(b.getAttribute('data-b'))));
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done('cancel'); } };
    document.addEventListener('keydown', key, true);
    setTimeout(() => { const d = q('[data-b="cancel"]', el); d && d.focus(); }, 50);
  };

  /* ---------- 关机 / 重启动画 ---------- */
  sc.shutdown = function (S, kind) {
    try { S.fs.flush(); S.save.flush && S.save.flush(); } catch (e) {}
    const fade = h('<div class="ub-blackout"></div>');
    S.root.appendChild(fade);
    requestAnimationFrame(() => fade.classList.add('show'));
    setTimeout(() => {
      NS.endSession(S, kind);
      sc.boot(S, { duration: 1800, msg: kind === 'restart' ? '' : '' }).then(() => {
        S.ctx.power(kind === 'restart' ? 'restart' : 'off');
      });
      setTimeout(() => fade.remove(), 100);
    }, 500);
  };
})();
