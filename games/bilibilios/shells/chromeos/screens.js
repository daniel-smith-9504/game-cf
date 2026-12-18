/* ===========================================================
   ChromeOS · screens.js —— 开机动画、登录屏、锁屏、退出登录、关机/重启、加入 Wi-Fi
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.screens = { init(S) {
    const host = S.screens, ctx = S.ctx;
    let cur = null;
    function show(cls, html) {
      if (cur) cur.remove();
      cur = h('<div class="scr ' + cls + '">' + html + '</div>');
      host.appendChild(cur);
      return cur;
    }
    function hide(fade) {
      const c = cur; cur = null; if (!c) return;
      if (fade) { c.classList.add('out'); setTimeout(() => c.remove(), 450); } else c.remove();
    }
    const clock = () => '<div class="scr-time">' + S.timeText() + '</div><div class="scr-date">' + OSSim.u.fmtDate(new Date(), 'M月D日 dddd') + '</div>';
    const wallBg = () => 'style="background-image:url(&quot;' + S.wallUrl() + '&quot;)"';

    /* ---------- 开机 ---------- */
    S.bootSequence = function () {
      const el = show('scr-boot', '<div class="bt-logo">' + NS.logo(112) + '</div><div class="bt-bar"><i></i></div>');
      S.sound('startup');
      ctx.timeout(() => { if (cur === el) login(); }, 2300);
    };

    /* ---------- 登录 ---------- */
    function login(msg) {
      const u = S.set.user, hasPw = !!S.set.password;
      const el = show('scr-login', '<div class="scr-bg" ' + wallBg() + '></div><div class="scr-sh"></div>' +
        '<div class="lg-card"><img class="lg-av" src="' + NS.avatarUrl(u.avatar) + '"><div class="lg-n">' + esc(u.name) + '</div>' +
        '<div class="lg-e">' + esc(u.email) + '</div>' +
        (hasPw ? '<input class="cr-input lg-pw" type="password" placeholder="输入密码" autocomplete="off"><div class="lg-err">' + esc(msg || '') + '</div>' : '') +
        '<button class="cr-btn primary lg-go">' + (hasPw ? '登录' : '进入') + '</button>' +
        '<button class="cr-btn text lg-guest">以访客身份浏览</button></div>' +
        '<div class="lg-foot"><button class="cr-btn text inv lg-off">' + ic('power_settings_new') + '关机</button><span class="sp"></span><span>' + S.timeText() + '</span></div>');
      const pw = q('.lg-pw', el);
      const go = () => {
        if (hasPw && pw.value !== S.set.password) { q('.lg-err', el).textContent = '密码不正确，请重试'; pw.value = ''; pw.classList.add('shake'); setTimeout(() => pw.classList.remove('shake'), 400); S.sound('error'); return; }
        S.sound('unlock'); hide(true); S.startSession(false);
      };
      q('.lg-go', el).addEventListener('click', go);
      q('.lg-guest', el).addEventListener('click', () => { S.sound('unlock'); hide(true); S.startSession(true); });
      q('.lg-off', el).addEventListener('click', () => S.power('off'));
      el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setTimeout(() => (pw || q('.lg-go', el)).focus(), 60);
    }
    S.showLogin = login;

    /* ---------- 锁屏 ---------- */
    S.lock = function () {
      if (!S.session || S.locked) return;
      S.closeBubbles(); S.overviewClose(true);
      S.locked = true;
      const u = S.set.user, hasPw = !!S.set.password;
      const el = show('scr-lock', '<div class="scr-bg" ' + wallBg() + '></div><div class="scr-sh"></div>' + clock() +
        '<div class="lg-card sm"><img class="lg-av" src="' + NS.avatarUrl(u.avatar) + '"><div class="lg-n">' + esc(u.name) + '</div>' +
        (hasPw ? '<input class="cr-input lg-pw" type="password" placeholder="输入密码" autocomplete="off"><div class="lg-err"></div>' : '') +
        '<button class="cr-btn primary lg-go">' + (hasPw ? '解锁' : '点按解锁') + '</button><button class="cr-btn text lg-out">退出登录</button></div>');
      const pw = q('.lg-pw', el);
      const tick = ctx.interval(() => { const t = q('.scr-time', el); if (t) t.textContent = S.timeText(); }, 1000);
      void tick;
      const go = () => {
        if (hasPw && pw.value !== S.set.password) { q('.lg-err', el).textContent = '密码不正确'; pw.value = ''; pw.classList.add('shake'); setTimeout(() => pw.classList.remove('shake'), 400); S.sound('error'); return; }
        S.locked = false; S.sound('unlock'); hide(true);
      };
      q('.lg-go', el).addEventListener('click', go);
      q('.lg-out', el).addEventListener('click', () => { S.locked = false; hide(); S.signOut(); });
      el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setTimeout(() => (pw || q('.lg-go', el)).focus(), 60);
    };

    /* ---------- 退出登录 ---------- */
    S.signOut = function () { S.endSession(); login(); };
    S.signOutConfirm = function () { NS.ui.confirm('要退出登录吗？', '所有打开的窗口都将关闭，未保存的内容会丢失。', '退出登录').then(ok => { if (ok) S.signOut(); }); };

    /* ---------- 关机 / 重启 ---------- */
    S.power = function (kind) {
      S.closeBubbles();
      const el = show('scr-off', '<div class="bt-logo">' + NS.logo(88) + '</div><div class="off-t">' + (kind === 'restart' ? '正在重启…' : '正在关机…') + '</div>');
      void el;
      S.set.dnd = S.set.dnd; S.save();
      setTimeout(() => ctx.power(kind === 'restart' ? 'restart' : 'off'), 1400);
    };

    /* ---------- 加入 Wi-Fi ---------- */
    S.joinWifi = function (n) {
      const d = NS.ui.dialog({
        title: '加入 Wi-Fi 网络', icon: 'wifi_password',
        body: '<div style="margin-bottom:8px">网络：<b>' + esc(n.n) + '</b></div><label class="cr-field"><span class="fl">密码（至少 8 位）</span><input class="cr-input" type="password" autocomplete="off"></label>',
        buttons: [{ label: '取消', kind: 'text', value: null }, { label: '连接', kind: 'primary', value: '__ok', action: b => {
          const v = q('input', b).value;
          if (v.length < 8) { let er = q('.dl-err', b); if (!er) { er = h('<div class="dl-err"></div>'); b.appendChild(er); } er.textContent = '密码至少需要 8 个字符'; return false; }
        } }]
      });
      d.promise.then(v => {
        if (v !== '__ok') return;
        const known = S.set.knownNets.slice(); known.push(n.n);
        S.setKey('knownNets', known); S.setKey('wifi', true); S.setKey('airplane', false); S.setKey('wifiNet', n.n);
        S.toast('已连接到“' + n.n + '”', { icon: 'wifi' });
      });
    };
  } };
})();
