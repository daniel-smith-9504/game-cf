/* ===========================================================
   iPadOS · shell/lockscreen.js —— 锁定屏幕 + 通知中心（同一个界面）、通知存储、密码键盘
   横屏：时间和小组件在左栏，通知在右边；竖屏：时间居中，下面小组件，再下面通知
   上滑跟手解锁（有密码时先输入密码）；解锁后从顶部左侧/中间下拉 = 通知中心
   sys.lock = { el, lock(), finishUnlock(instant) → Promise, upDrag, ncDrag, ncOpen, hideNow() }
   sys.notifs = { list, push(n), remove(id), clear(), on }   n = { app, title, body, params, sound }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.lockscreen = function (sys) {
    const { ctx, settings } = sys;
    const el = sys.layer('lock', 'pd-lock',
      '<div class="lk-wall"></div><div class="lk-blur"></div>' +
      '<div class="lk-padlock">' + NS.sf('lock-fill', { size: 18 }) + '</div>' +
      '<div class="lk-main"><div class="lk-clock"><div class="lk-date"></div><div class="lk-time"></div></div><div class="lk-widgets"></div></div>' +
      '<div class="lk-notifs pd-scroll"><div class="lk-ninner"></div></div>' +
      '<div class="lk-hint">上滑以打开</div>' +
      '<div class="lk-pass"><div class="lp-title">输入密码</div><div class="lp-dots"></div><div class="lp-pad"></div><div class="lp-foot"><button class="pd-btn lp-cancel">取消</button></div></div>');
    const wall = U.q('.lk-wall', el), dateEl = U.q('.lk-date', el), timeEl = U.q('.lk-time', el), wid = U.q('.lk-widgets', el);
    const nlist = U.q('.lk-ninner', el), pass = U.q('.lk-pass', el), hint = U.q('.lk-hint', el), padlock = U.q('.lk-padlock', el);

    /* ---------- 通知存储 ---------- */
    const nem = new OSSim.Emitter();
    const notifs = sys.notifs = {
      list: (sys.store.get('notifs', null) || seedNotifs()).filter(n => Date.now() - n.t < 3 * 864e5),
      on: (t, f) => nem.on(t, f),
      push(n) {
        const it = Object.assign({ id: U.uid('n'), t: Date.now() }, n);
        notifs.list.unshift(it);
        if (notifs.list.length > 40) notifs.list.length = 40;
        save(); renderNotifs();
        nem.emit('push', it);
        sys.emit('notif', it);
        return it;
      },
      remove(id) { notifs.list = notifs.list.filter(n => n.id !== id); save(); renderNotifs(); },
      clear() { notifs.list = []; save(); renderNotifs(); }
    };
    function save() { sys.store.set('notifs', notifs.list); }
    function seedNotifs() {
      const now = Date.now();
      return [
        { id: 'n1', app: 'messages', title: '妈妈', body: '周末回来吃饭吗？给你炖了排骨汤', t: now - 18 * 60e3, params: { chat: 'mom' } },
        { id: 'n2', app: 'calendar', title: '周会', body: '明天 10:00 · 3 楼会议室', t: now - 2 * 3600e3 },
        { id: 'n3', app: 'mail', title: '王磊', body: '首页改版设计稿：附件里是最终版，周五前给意见', t: now - 5 * 3600e3 }
      ];
    }

    /* ---------- 绘制 ---------- */
    function paintWall() { const w = sys.wallpaper('lock'); wall.style.backgroundImage = 'url("' + w.bg + '")'; U.rasterBg(wall, w.bg); }
    function paintClock() {
      const d = new Date();
      dateEl.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()];
      timeEl.textContent = sys.fmtClock(d);
    }
    function paintWidgets() {
      const W = NS.lockWidgets ? NS.lockWidgets(sys) : [];
      wid.innerHTML = W.map(w => '<div class="lkw' + (w.wide ? ' wide' : '') + '" data-app="' + (w.app || '') + '">' + w.html + '</div>').join('');
    }
    function renderNotifs() {
      const list = notifs.list;
      const preview = settings.notifPreview === 'always' || (settings.notifPreview === 'unlocked' && !sys.state.locked);
      if (!list.length) { nlist.innerHTML = '<div class="lk-none">' + (ncOpen ? '没有较早的通知' : '') + '</div>'; return; }
      nlist.innerHTML = '<div class="lk-nhead"><span>通知中心</span><button class="lk-nclear" title="清除全部">' + NS.sf('xmark', { size: 13, weight: 2.6 }) + '</button></div>' +
        list.map(n => {
          const def = NS.app(n.app);
          return '<div class="lk-n" data-id="' + n.id + '"><div class="lk-nslide"><div class="lk-nrow">' + NS.iconHTML(def ? (def.icon || def.id) : 'app-generic', 36) +
            '<div class="lk-nbody"><div class="lk-ntop"><b>' + U.esc(preview ? n.title : (def ? def.name : '通知')) + '</b><span>' + NS.notifTime(n.t) + '</span></div>' +
            '<div class="lk-ntext">' + U.esc(preview ? n.body : '通知') + '</div></div></div></div><button class="lk-nx">清除</button></div>';
        }).join('');
    }
    paintWall(); paintClock(); paintWidgets(); renderNotifs();
    sys.on('minute', () => { paintClock(); if (ncOpen || sys.state.locked) { paintWidgets(); renderNotifs(); } });
    sys.on('settings', ch => { if ('wallLock' in ch || 'dark' in ch) paintWall(); if ('use24h' in ch) paintClock(); if ('notifPreview' in ch) renderNotifs(); });
    sys.on('theme', paintWall);
    sys.on('widgets-changed', paintWidgets);

    /* 通知：点按打开、左滑清除 */
    U.on(nlist, 'click', '.lk-nclear', e => { e.stopPropagation(); notifs.clear(); });
    U.on(nlist, 'click', '.lk-nx', (e, b) => { e.stopPropagation(); notifs.remove(b.closest('.lk-n').getAttribute('data-id')); });
    U.on(nlist, 'click', '.lk-nrow', (e, r) => {
      const card = r.closest('.lk-n');
      if (card.classList.contains('swiped')) { card.classList.remove('swiped'); U.q('.lk-nslide', card).style.transform = ''; return; }
      const n = notifs.list.find(x => x.id === card.getAttribute('data-id'));
      if (!n) return;
      notifs.remove(n.id);
      openFromLock(n.app, n.params);
    });
    sys.G.pan(nlist, {
      axis: 'x', threshold: 8,
      filter: e => !!e.target.closest('.lk-n'),
      start(p, e) { this.card = e.target.closest('.lk-n'); this.sl = U.q('.lk-nslide', this.card); this.base = this.card.classList.contains('swiped') ? -84 : 0; },
      move(p) { this.sl.style.transform = 'translateX(' + Math.min(0, this.base + p.dx) + 'px)'; },
      end(p) {
        const x = this.base + p.dx;
        if (x < -220) { notifs.remove(this.card.getAttribute('data-id')); return; }
        const open = x < -42;
        this.card.classList.toggle('swiped', open);
        this.sl.style.transition = 'transform .3s'; this.sl.style.transform = open ? 'translateX(-84px)' : '';
        setTimeout(() => { if (this.sl) this.sl.style.transition = ''; }, 320);
      }
    });
    U.on(wid, 'click', '.lkw', (e, w) => { const a = w.getAttribute('data-app'); if (a) openFromLock(a); });

    function openFromLock(app, params) {
      if (ncOpen && !sys.state.locked) { closeNC().then(() => sys.openApp(app, { params })); return; }
      unlockThen(() => sys.openApp(app, { params, instant: true }));
    }

    /* ---------- 解锁/上锁 ---------- */
    let ncOpen = false, progress = 0, anim = null;
    function setP(p) { // 0 = 锁屏完全显示；1 = 完全收起（上移出屏幕）
      progress = p;
      const H = sys.metrics.h;
      el.style.transform = p > 0.0005 ? 'translate3d(0,' + (-p * H) + 'px,0)' : '';
      el.style.visibility = p >= 0.999 ? 'hidden' : '';
      if (!ncOpen && sys.home) sys.home.reveal(p);
    }
    function show(nc) {
      ncOpen = !!nc;
      el.classList.toggle('lk-nc', ncOpen);
      el.classList.remove('lk-passmode');
      el.style.visibility = '';
      renderNotifs(); paintWidgets(); paintClock();
    }
    function lock(o) {
      o = o || {};
      if (anim) anim.stop();
      sys.closeOverlays && sys.closeOverlays();
      sys.state.locked = true;
      show(false);
      padlock.classList.remove('open');
      setP(0);
      if (!o.silent) sys.beep('lock');
      sys.emit('locked');
    }
    function finishUnlock(instant, v0) {
      if (anim) anim.stop();
      const was = sys.state.locked;
      sys.state.locked = false;
      padlock.classList.add('open');
      if (was) { sys.emit('unlocking'); if (!instant) sys.beep('unlock'); }
      if (instant) { setP(1); afterUnlock(was); return Promise.resolve(); }
      return (anim = NS.spring({ from: progress, to: 1, velocity: v0 || 0, response: 0.45, damping: 1, onUpdate: setP })).promise.then(() => afterUnlock(was));
    }
    function afterUnlock(was) { el.classList.remove('lk-passmode'); ncOpen = false; el.classList.remove('lk-nc'); if (was) sys.emit('unlocked'); else sys.emit('nc', false); }
    function needPass() { return !!settings.passcode && sys.state.locked; }
    let afterPass = null;
    function unlockThen(fn) {
      if (needPass()) { afterPass = fn; showPass(); return; }
      finishUnlock(false).then(() => fn && fn());
    }
    function spring(to, v0) { if (anim) anim.stop(); return (anim = NS.spring({ from: progress, to, velocity: v0 || 0, response: 0.42, damping: 1, onUpdate: setP })).promise; }

    /* 上滑（锁屏 → 解锁；通知中心 → 收起） */
    const upDrag = {
      start() {
        if (el.classList.contains('lk-passmode')) return false;
        if (anim) anim.stop();
      },
      move(p) { const H = sys.metrics.h; setP(U.clamp(-p.dy / H, 0, 1) * (needPass() ? 0.35 : 1)); },
      end(p) {
        const H = sys.metrics.h;
        const go = -p.dy > H * 0.18 || p.vy < -500;
        if (!go) { spring(0); return; }
        if (ncOpen && !sys.state.locked) { closeNC(-p.vy / H); return; }
        if (needPass()) { spring(0); showPass(); return; }
        finishUnlock(false, -p.vy / H);
      }
    };
    sys.G.pan(el, {
      axis: 'y', dir: 'up', threshold: 8,
      filter: e => !e.target.closest('.lk-pass, .lk-notifs .lk-n, input'),
      start(p, e) { return upDrag.start(p, e); }, move: p => upDrag.move(p), end: p => upDrag.end(p)
    });
    hint.addEventListener('click', () => { if (!sys.state.locked) return; unlockThen(null); });

    /* 通知中心：解锁状态下从顶部下拉 */
    function openNC() {
      if (ncOpen || sys.state.locked) return Promise.resolve();
      show(true); setP(1);
      sys.emit('nc', true);
      return spring(0);
    }
    function closeNC(v0) {
      if (!ncOpen) return Promise.resolve();
      return spring(1, v0).then(() => { ncOpen = false; el.classList.remove('lk-nc'); sys.emit('nc', false); });
    }
    const ncDrag = {
      start() { if (sys.state.locked || ncOpen) return false; show(true); setP(1); sys.emit('nc', true); },
      move(p) { setP(U.clamp(1 - p.dy / sys.metrics.h, 0, 1)); },
      end(p) { if (p.dy > sys.metrics.h * 0.15 || p.vy > 500) spring(0, -p.vy / sys.metrics.h); else closeNC(); }
    };

    /* ---------- 密码键盘 ---------- */
    const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['', ''], ['0', ''], ['', '']];
    U.q('.lp-pad', pass).innerHTML = KEYS.map(k => k[0] ? '<button class="lp-key" data-k="' + k[0] + '"><b>' + k[0] + '</b><small>' + k[1] + '</small></button>' : '<span></span>').join('');
    let entry = '';
    const dots = U.q('.lp-dots', pass);
    function paintDots() { const n = (settings.passcode || '').length || 6; dots.innerHTML = Array.from({ length: n }, (x, i) => '<i class="' + (i < entry.length ? 'on' : '') + '"></i>').join(''); U.q('.lp-cancel', pass).textContent = entry ? '删除' : '取消'; }
    function showPass() { entry = ''; paintDots(); el.classList.add('lk-passmode'); }
    function hidePass() { el.classList.remove('lk-passmode'); entry = ''; afterPass = null; }
    function keyIn(k) {
      const code = settings.passcode || '';
      if (entry.length >= code.length) return;
      entry += k; paintDots(); sys.beep('click');
      if (entry.length === code.length) {
        if (entry === code) { setTimeout(() => { const fn = afterPass; afterPass = null; finishUnlock(false).then(() => fn && fn()); }, 120); }
        else { setTimeout(() => { dots.classList.add('shake'); U.q('.lp-title', pass).textContent = '密码错误'; setTimeout(() => { dots.classList.remove('shake'); entry = ''; paintDots(); U.q('.lp-title', pass).textContent = '输入密码'; }, 520); }, 100); }
      }
    }
    U.on(pass, 'click', '.lp-key', (e, b) => keyIn(b.getAttribute('data-k')));
    U.q('.lp-cancel', pass).addEventListener('click', () => { if (entry) { entry = entry.slice(0, -1); paintDots(); } else hidePass(); });
    ctx.listen(window, 'keydown', e => {
      if (!el.classList.contains('lk-passmode')) return;
      if (/^[0-9]$/.test(e.key)) keyIn(e.key);
      else if (e.key === 'Backspace') { entry = entry.slice(0, -1); paintDots(); }
      else if (e.key === 'Escape') hidePass();
    });

    sys.lock = {
      el, lock, finishUnlock, upDrag, ncDrag, openNC, closeNC, unlockThen,
      get ncOpen() { return ncOpen; },
      hideNow() { if (anim) anim.stop(); sys.state.locked = false; ncOpen = false; el.classList.remove('lk-nc'); setP(1); },
      refresh() { paintWidgets(); renderNotifs(); }
    };
  };
})();
