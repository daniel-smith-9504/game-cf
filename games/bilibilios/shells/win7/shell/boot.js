/* ===========================================================
   Win7 · 会话：开机动画 → 登录 → 欢迎 → 桌面；注销 / 切换用户 / 锁定 / 睡眠 / 关机 / 重启
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc } = OSSim.u;

  const POWER_SVG = '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M9 2.2v6.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M5.2 4.6a6 6 0 1 0 7.6 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';
  const EASE_SVG = '<svg width="30" height="30" viewBox="0 0 30 30"><defs><radialGradient id="e" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#9fdcff"/><stop offset=".55" stop-color="#2a86de"/><stop offset="1" stop-color="#0b3f8c"/></radialGradient></defs><circle cx="15" cy="15" r="13.5" fill="url(#e)" stroke="#0a2f66"/><path d="M5 12 Q15 2 25 12" stroke="#fff" stroke-width="1.2" fill="none" opacity=".35"/><circle cx="15" cy="8" r="2" fill="#fff"/><path d="M7.5 11h15v2l-5 .6v3.8l2.6 6.4-2 .7-3.1-5.8-3.1 5.8-2-.7 2.6-6.4v-3.8l-5-.6z" fill="#fff"/></svg>';

  NS.mkSession = function (sys) {
    const { ctx, root } = sys;
    let scr = null, raf = 0;
    function clear() { cancelAnimationFrame(raf); if (scr) { scr.remove(); scr = null; } }
    ctx.cleanup(clear);
    function screen(cls, html) { clear(); scr = h('<div class="w7-scr ' + cls + '">' + (html || '') + '</div>'); root.appendChild(scr); return scr; }
    let logonBg = null;
    function logonUrl() {
      if (!logonBg) logonBg = NS.wallpapers.url('logon', Math.min(1920, ctx.screen.w), Math.min(1200, ctx.screen.h));
      return logonBg;
    }

    /* ---------- 开机动画 ---------- */
    function boot() {
      const el = screen('w7-boot', '<canvas></canvas><div class="bt-txt">正在启动 Windows</div>');
      const cvs = el.querySelector('canvas'), txt = el.querySelector('.bt-txt');
      const W = ctx.screen.w, H = ctx.screen.h;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = W * dpr; cvs.height = H * dpr;
      const g = cvs.getContext('2d'); g.scale(dpr, dpr);
      const S = Math.min(W, H), size = Math.round(S * 0.2), cx = W / 2, cy = H * 0.42;
      const x0 = cx - size / 2, y0 = cy - size / 2;
      txt.style.top = Math.round(cy + size * 0.85) + 'px';
      const centers = NS.flag.centers().map(c => ({ key: c.key, tx: x0 + c.x * size, ty: y0 + c.y * size, color: c.color, light: c.light }));
      logonUrl(); // 预生成登录背景
      const t0 = performance.now();
      const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setTimeout(() => txt.classList.add('on'), 250);
      function frame(now) {
        const t = now - t0;
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = t < 2900 ? 'rgba(0,0,0,.2)' : '#000'; g.fillRect(0, 0, W, H);
        // 光点
        const lt = Math.min(1, Math.max(0, (t - 300) / 2400));
        if (t > 300 && t < 3400) {
          g.globalCompositeOperation = 'lighter';
          centers.forEach((c, k) => {
            const e = ease(Math.min(1, Math.max(0, lt * 1.08 - k * 0.025)));
            const dx = c.tx - cx, dy = c.ty - cy, rEnd = Math.hypot(dx, dy), aEnd = Math.atan2(dy, dx);
            const r = rEnd + (S * 0.42 - rEnd) * (1 - e), a = aEnd + (1 - e) * (3.4 + k * 0.25);
            const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
            const fade = t > 2700 ? Math.max(0, 1 - (t - 2700) / 700) : Math.min(1, (t - 300) / 400);
            const R = size * (0.12 + 0.1 * e);
            const gr = g.createRadialGradient(x, y, 0, x, y, R);
            gr.addColorStop(0, 'rgba(255,255,255,' + 0.9 * fade + ')'); gr.addColorStop(0.25, hexA(c.light, 0.85 * fade)); gr.addColorStop(1, hexA(c.color, 0));
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
          });
        }
        // 徽标
        if (t > 2200) {
          g.globalCompositeOperation = 'source-over';
          const fa = Math.min(1, (t - 2200) / 1100);
          const pulse = t > 3300 ? 0.5 + 0.5 * Math.sin((t - 3300) / 520) : 1;
          g.save(); g.globalCompositeOperation = 'lighter';
          const gl = g.createRadialGradient(cx, cy, 0, cx, cy, size * 1.1);
          gl.addColorStop(0, 'rgba(120,170,255,' + (0.12 + 0.12 * pulse) * fa + ')'); gl.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gl; g.fillRect(cx - size * 1.2, cy - size * 1.2, size * 2.4, size * 2.4);
          g.restore();
          NS.flag.draw(g, x0, y0, size, { alpha: fa, glow: size * (0.06 + 0.08 * pulse) });
        }
        if (t < 6400) raf = requestAnimationFrame(frame);
        else logon();
      }
      raf = requestAnimationFrame(frame);
      el.addEventListener('click', () => { if (performance.now() - t0 > 600) logon(); });
    }
    function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

    /* ---------- 登录 ---------- */
    function logon(o) {
      o = o || {};
      const u = sys.user();
      const el = screen('w7-logon',
        '<div class="w7-tile"><div class="w7-ufr"><img src="' + NS.avatar(u.pic) + '" alt=""></div><div class="un">' + esc(u.name) + '</div>' +
        (o.locked ? '<div class="lk">已锁定</div>' : '') +
        '<div class="w7-pw"><input type="password" placeholder="密码" autocomplete="off"><button class="w7-go" data-tip="登录"></button></div><div class="lg-msg"></div></div>');
      chrome(el);
      const inp = el.querySelector('input');
      setTimeout(() => inp.focus(), 60);
      const pw = sys.store.get('password', '');
      function go() {
        if (pw && inp.value !== pw) {
          el.querySelector('.lg-msg').textContent = '用户名或密码不正确。';
          inp.value = ''; inp.focus();
          return;
        }
        welcome(o.locked || o.resume);
      }
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      el.querySelector('.w7-go').onclick = go;
      el.querySelector('.w7-ufr').onclick = () => inp.focus();
    }
    function welcome(resume) {
      const el = screen('w7-logon', '<div class="w7-busy"><div class="w7-spin"></div><span>欢迎</span></div>');
      logonUrl().then(u => { if (scr === el && u) el.style.backgroundImage = 'url("' + u + '")'; });
      setTimeout(() => { if (scr === el) enterDesktop(false, resume); }, resume ? 700 : 1500);
    }
    let entered = false;
    function enterDesktop(fast, resume) {
      clear();
      sys.root.classList.add('w7-in');
      if (!entered) { entered = true; sys.emit('login'); if (!fast) sys.afterDesktop && sys.afterDesktop(); }
      else if (!resume) sys.emit('login');
    }

    /* ---------- 电源 ---------- */
    function busy(text, ms) {
      return new Promise(res => {
        const el = screen('w7-logon', '<div class="w7-busy"><div class="w7-spin"></div><span>' + esc(text) + '</span></div>');
        logonUrl().then(u => { if (scr === el && u) el.style.backgroundImage = 'url("' + u + '")'; });
        setTimeout(res, ms);
      });
    }
    async function shutdown(kind) {
      sys.ui.closeMenus();
      if (sys.start) sys.start.close();
      if (kind === 'lock') { logon({ locked: true, resume: true }); return; }
      if (kind === 'switch') { logon({ resume: true }); return; }
      if (kind === 'sleep') { sleep(); return; }
      sys.fs.flush();
      if (kind === 'logoff') {
        await busy('正在注销...', 900);
        sys.wm.closeAll(true); sys.emit('logoff');
        await busy('正在注销...', 700);
        logon();
        return;
      }
      sys.wm.closeAll(true);
      await busy('正在关机...', 1900);
      clear();
      ctx.power(kind === 'restart' ? 'restart' : 'off');
    }
    function sleep() {
      const el = screen('w7-sleep');
      const wake = () => { logon({ locked: true, resume: true }); };
      setTimeout(() => { el.addEventListener('pointerdown', wake); el.addEventListener('keydown', wake); el.tabIndex = 0; el.focus(); }, 500);
    }

    /* ---------- 轻松访问（登录屏 / 安全屏左下角）：真改 ease 设置 ---------- */
    function easePanel(el) {
      const old = el.querySelector('.lg-easebox'); if (old) { old.remove(); return; }
      const e = Object.assign({ hc: false, cursor: false, anim: true }, sys.store.get('ease', {}));
      const row = (k, on, t) => '<div class="field-row"><input type="checkbox" id="eb' + k + '"' + (on ? ' checked' : '') + '><label for="eb' + k + '">' + t + '</label></div>';
      const box = h('<div class="lg-easebox w7ui"><div class="eb-h">轻松访问</div><div class="eb-b">选择要使用的选项：' +
        row('hc', e.hc, '使屏幕上的项目更易于查看（高对比度）(H)') + row('cur', e.cursor, '使鼠标指针更易于查看（大号指针）(P)') + row('an', !e.anim, '关闭所有不必要的动画(A)') +
        '</div><div class="eb-btns"><button class="ok">确定</button><button class="no">取消</button><button class="ap">应用(A)</button></div></div>');
      el.appendChild(box);
      const apply = () => {
        const g = k => box.querySelector('#eb' + k).checked;
        sys.store.set('ease', Object.assign({}, sys.store.get('ease', {}), { hc: g('hc'), cursor: g('cur'), anim: !g('an') }));
        sys.applyEase(); sys.emit('ease');
      };
      box.querySelector('.ok').onclick = () => { apply(); box.remove(); };
      box.querySelector('.ap').onclick = apply;
      box.querySelector('.no').onclick = () => box.remove();
    }
    /* 安全屏 / 登录屏共用的底部：轻松访问、电源按钮、徽标 */
    function chrome(el) {
      el.insertAdjacentHTML('beforeend', '<div class="lg-ease" data-tip="轻松访问">' + EASE_SVG + '</div>' +
        '<div class="lg-pow"><button class="p" data-tip="关机">' + POWER_SVG + '</button><button class="a" data-tip="关机选项"></button></div>' +
        '<div class="lg-brand">' + NS.flag.svg(46) + '<span class="bw">Windows<b>7</b></span><span class="be">旗舰版</span></div>');
      el.querySelector('.lg-pow .p').onclick = () => shutdown('off');
      el.querySelector('.lg-pow .a').onclick = e => sys.ui.menu([
        { label: '睡眠(S)', action: () => sleep() },
        { label: '重新启动(R)', action: () => shutdown('restart') },
        { label: '关机(U)', action: () => shutdown('off') }
      ], { anchor: e.currentTarget, side: 'top', container: el });
      el.querySelector('.lg-ease').onclick = () => easePanel(el);
      logonUrl().then(u => { if (scr === el && u) el.style.backgroundImage = 'url("' + u + '")'; });
      return el;
    }
    /* 方向键在安全屏的按钮之间移动焦点，Esc = 取消（挂在 document 捕获阶段：焦点还在别处时也能收到；画面换掉后自动摘掉） */
    function secKeys(el, cancel) {
      const kd = e => {
        if (scr !== el) { document.removeEventListener('keydown', kd, true); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); return; }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const bs = Array.from(el.querySelectorAll('.sec-list button, .sec-cancel'));
        const i = bs.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus();
      };
      document.addEventListener('keydown', kd, true);
    }

    /* ---------- Windows 安全（Ctrl+Alt+Del）：锁定 / 切换用户 / 注销 / 更改密码 / 任务管理器 / 取消 ---------- */
    function security() {
      if (!entered || (scr && !scr.classList.contains('w7-sec'))) return; // 登录/锁定/关机画面上不响应
      sys.ui.closeMenus();
      if (sys.start) sys.start.close();
      const el = chrome(screen('w7-logon w7-sec',
        '<div class="sec-list">' + [['lock', '锁定该计算机'], ['switch', '切换用户'], ['logoff', '注销'], ['pw', '更改密码...'], ['tm', '启动任务管理器']]
          .map(x => '<button data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><button class="sec-cancel">取消</button>'));
      const back = () => { if (scr === el) clear(); };
      secKeys(el, back);
      el.querySelector('.sec-cancel').onclick = back;
      el.querySelector('.sec-list').addEventListener('click', e => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        const k = b.getAttribute('data-k');
        if (k === 'pw') { changePw(); return; }
        if (k === 'tm') { back(); sys.launch('taskmgr'); return; }
        shutdown(k);
      });
      setTimeout(() => { const f = el.querySelector('.sec-list button'); if (f && scr === el) f.focus(); }, 60);
    }
    function changePw() {
      const u = sys.user();
      const el = chrome(screen('w7-logon w7-sec w7-chpw',
        '<div class="w7-tile"><div class="w7-ufr sm"><img src="' + NS.avatar(u.pic) + '" alt=""></div><div class="un">' + esc(u.name) + '</div>' +
        '<div class="sec-pw"><input type="password" class="o" placeholder="旧密码" autocomplete="off"><input type="password" class="n" placeholder="新密码" autocomplete="off">' +
        '<div class="w7-pw"><input type="password" class="c" placeholder="确认密码" autocomplete="off"><button class="w7-go" data-tip="确定"></button></div></div></div>' +
        '<button class="sec-cancel">取消</button>'));
      const q = s => el.querySelector(s);
      const cancel = () => security();
      secKeys(el, cancel);
      q('.sec-cancel').onclick = cancel;
      const go = () => {
        const cur = sys.store.get('password', '');
        if (q('.o').value !== cur) return note('您键入的旧密码不正确。', changePw);
        if (q('.n').value !== q('.c').value) return note('您键入的密码不匹配。请在两个框中都键入相同的新密码。', changePw);
        sys.store.set('password', q('.n').value);
        sys.emit('user');
        note(q('.n').value ? '您的密码已更改。' : '您的密码已删除。登录时将不再需要密码。', () => { if (scr) clear(); });
      };
      q('.w7-go').onclick = go;
      el.querySelectorAll('input').forEach((inp, i, all) => inp.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (i < all.length - 1) all[i + 1].focus(); else go();
      }));
      setTimeout(() => { if (scr === el) q('.o').focus(); }, 60);
    }
    /* 安全屏上的提示（带"确定"） */
    function note(text, next) {
      const el = chrome(screen('w7-logon w7-sec', '<div class="sec-note"><div>' + esc(text) + '</div><button class="sec-ok">确定</button></div>'));
      el.querySelector('.sec-ok').onclick = () => next();
      secKeys(el, () => next());
      setTimeout(() => { if (scr === el) el.querySelector('.sec-ok').focus(); }, 60);
    }

    return { boot, logon, welcome, enterDesktop, shutdown, sleep, security, easePanel, get locked() { return !!scr; } };
  };
})();
