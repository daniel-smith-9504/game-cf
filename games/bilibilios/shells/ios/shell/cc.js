/* ===========================================================
   iOS · shell/cc.js —— 控制中心（iOS 18）：右上角下拉跟手打开
   网络组块（飞行/蜂窝/无线/蓝牙）、正在播放、方向锁定、屏幕镜像、亮度/音量竖滑块、专注模式、
   手电筒/计时器/计算器/相机、深色模式/低电量/静音/屏幕录制；顶部 + 和 iOS 18 的电源按钮
   sys.cc = { open(), close(), drag:{start,move,end}, isOpen }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.controlCenter = function (sys) {
    const { settings, G } = sys;
    const el = sys.layer('cc', 'ios-cc', '<div class="cc-bg"></div><div class="cc-top"><button class="cc-tbtn" data-cc="edit"></button><button class="cc-tbtn" data-cc="power"></button></div><div class="cc-grid"></div><div class="cc-pages"></div>');
    const grid = U.q('.cc-grid', el), bg = U.q('.cc-bg', el);
    let p = 0, anim = null, isOpen = false;
    const gl = (n, o) => NS.glyph(n, Object.assign({ size: 24, color: 'currentColor' }, o || {}));

    /* ---------- 布局：4 列网格，单位 u ---------- */
    function metrics() {
      const w = sys.metrics.w;
      const m = Math.round(w * 0.072), g = Math.round(w * 0.044);
      const u = (w - 2 * m - 3 * g) / 4;
      return { m, g, u, top: sys.metrics.sat + 50 };
    }
    const MODS = [
      // [id, 列, 行, 宽, 高]
      ['net', 0, 0, 2, 2], ['music', 2, 0, 2, 2],
      ['rotation', 0, 2, 1, 1], ['alarm', 1, 2, 1, 1], ['bright', 2, 2, 1, 2], ['vol', 3, 2, 1, 2],
      ['focus', 0, 3, 2, 1],
      ['flash', 0, 4, 1, 1], ['timer', 1, 4, 1, 1], ['calc', 2, 4, 1, 1], ['camera', 3, 4, 1, 1],
      ['x0', 0, 5, 1, 1], ['x1', 1, 5, 1, 1], ['x2', 2, 5, 1, 1], ['x3', 3, 5, 1, 1]
    ];
    function build() {
      const M = metrics();
      grid.innerHTML = '';
      el.style.setProperty('--ios-cc-u', M.u + 'px');
      MODS.forEach(([id, c, r, cw, ch], i) => {
        const x = M.m + c * (M.u + M.g), y = M.top + r * (M.u + M.g);
        const w = cw * M.u + (cw - 1) * M.g, h = ch * M.u + (ch - 1) * M.g;
        if (y + h > sys.metrics.h - sys.metrics.sab - 6) return; // 小屏放不下就省略最后几行
        const mod = U.h('<div class="cc-mod cc-' + id + (cw === 1 && ch === 1 ? ' cc-circle' : '') + '" data-mod="' + id + '"></div>');
        Object.assign(mod.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
        mod.style.setProperty('--ios-cc-i', String(r + c * 0.3));
        grid.appendChild(mod);
      });
      paint();
    }
    function circleBtn(id, glyph, on, cls) { return '<button class="cc-btn ' + (cls || '') + (on ? ' on' : '') + '" data-act="' + id + '">' + gl(glyph) + '</button>'; }
    function paint() {
      const s = settings, q = id => U.q('[data-mod="' + id + '"]', grid);
      const set = (id, html) => { const m = q(id); if (m) m.innerHTML = html; };
      set('net', circleBtn('airplane', 'airplane', s.airplane, 'c-orange') + circleBtn('cellular', 'antenna', s.cellular && !s.airplane, 'c-green') +
        circleBtn('wifi', 'wifi', s.wifi, 'c-blue') + circleBtn('bt', 'bluetooth', s.bt, 'c-blue'));
      const mu = sys.music, tr = mu && mu.track;
      set('music', mu && mu.active ? '<div class="cc-mu-top"><span class="cc-mu-art" style="background-image:url(\'' + NS.albumArt(tr, 96) + '\')"></span><span class="cc-mu-air">' + NS.sf('airplay', { size: 22 }) + '</span></div>' +
        '<div class="cc-mu-t"><b>' + U.esc(tr.t) + '</b><span>' + U.esc(tr.a) + '</span></div><div class="cc-mu-ctl"><button data-act="prev">' + NS.sf('backward-fill', { size: 22 }) + '</button><button data-act="play">' + NS.sf(mu.playing ? 'pause-fill' : 'play-fill', { size: 26 }) + '</button><button data-act="next">' + NS.sf('forward-fill', { size: 22 }) + '</button></div>'
        : '<div class="cc-mu-top"><span class="cc-mu-art cc-mu-none">' + NS.sf('music-note', { size: 22 }) + '</span><span class="cc-mu-air">' + NS.sf('airplay', { size: 22 }) + '</span></div><div class="cc-mu-t"><b>未在播放</b></div><div class="cc-mu-ctl"><button data-act="prev">' + NS.sf('backward-fill', { size: 22 }) + '</button><button data-act="play">' + NS.sf('play-fill', { size: 26 }) + '</button><button data-act="next">' + NS.sf('forward-fill', { size: 22 }) + '</button></div>');
      set('rotation', circleBtn('rotation', 'rotation-lock', s.rotationLock, 'c-red'));
      set('alarm', circleBtn('alarm', 'alarm', false));
      set('bright', '<div class="cc-slider" data-sl="brightness"><i></i><span>' + gl('sun-max') + '</span></div>');
      set('vol', '<div class="cc-slider" data-sl="volume"><i></i><span>' + gl(s.volume < 0.01 ? 'speaker-mute' : 'speaker', { level: Math.ceil(s.volume * 3) }) + '</span></div>');
      const fnames = { dnd: '勿扰模式', personal: '个人', sleep: '睡眠', work: '工作' };
      set('focus', '<button class="cc-focusbtn' + (s.focus ? ' on' : '') + '" data-act="focus"><span class="cc-fic">' + NS.sf('moon-fill', { size: 20 }) + '</span><b>' + (s.focus ? fnames[s.focus] || '专注模式' : '专注模式') + '</b>' + (s.focus ? '<small>打开</small>' : '') + '</button>');
      set('flash', circleBtn('flash', 'flashlight', sys.state.flashlight));
      set('timer', circleBtn('timer', 'timer', sys.clock && sys.clock.timer.state().running, 'c-orange'));
      set('calc', circleBtn('calc', 'calculator'));
      set('camera', circleBtn('camera', 'camera'));
      const X = {};
      X.dark = '<button class="cc-btn' + (s.dark ? ' on' : '') + '" data-act="dark"><svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>';
      X.lowpower = circleBtn('lowpower', 'battery-25', s.lowPower, 'c-yellow');
      X.silent = circleBtn('silent', s.silent ? 'bell-slash' : 'bell', s.silent, 'c-red');
      X.stopwatch = circleBtn('stopwatch', 'stopwatch');
      X.notes = '<button class="cc-btn" data-act="notes">' + NS.sf('compose', { size: 24, weight: 2 }) + '</button>';
      X.voice = '<button class="cc-btn" data-act="voice">' + NS.sf('mic-fill', { size: 24 }) + '</button>';
      X.wallet = '<button class="cc-btn" data-act="wallet">' + NS.sf('wallet-pass', { size: 24, weight: 2 }) + '</button>';
      X.textsize = '<button class="cc-btn' + (s.boldText ? ' on' : '') + '" data-act="bold">' + NS.sf('textformat', { size: 24 }) + '</button>';
      NS.ccExtras(s).forEach((k, i) => set('x' + i, X[k] || ''));
      paintSliders();
    }
    function paintSliders() { U.qa('.cc-slider', grid).forEach(paintSlider); }
    /* 只改填充条的 transform（合成层，不触发布局），音量图标只在档位变化时换 */
    function paintSlider(sl) {
      const k = sl.getAttribute('data-sl'), v = settings[k];
      U.q('i', sl).style.transform = 'scaleY(' + v + ')';
      sl.classList.toggle('lowfill', v < 0.2);
      if (k === 'volume') {
        const lv = v < 0.01 ? -1 : Math.ceil(v * 3);
        if (sl.__lv !== lv) { sl.__lv = lv; U.q('span', sl).innerHTML = gl(lv < 0 ? 'speaker-mute' : 'speaker', { level: lv < 0 ? 0 : lv }); }
      }
    }
    build();
    sys.on('settings', () => { if (isOpen || p > 0) paint(); });
    sys.on('music', () => { if (isOpen) paint(); });
    sys.on('flashlight', () => { if (isOpen) paint(); });
    sys.on('timer', () => { if (isOpen) paint(); });
    sys.on('resize', build);
    U.q('[data-cc=edit]', el).innerHTML = NS.sf('plus', { size: 22, weight: 2.4 });
    U.q('[data-cc=power]', el).innerHTML = gl('power', { size: 22 });
    U.q('.cc-pages', el).innerHTML = ['heart', 'music-note', 'house', 'wifi'].map((n, i) => '<i class="' + (i === 0 ? 'on' : '') + '">' + NS.sf(n === 'heart' ? 'heart-fill' : n === 'house' ? 'house-fill' : n, { size: 12 }) + '</i>').join('');

    /* ---------- 按钮 ---------- */
    U.on(grid, 'click', '[data-act]', (e, b) => {
      const a = b.getAttribute('data-act'), s = settings;
      NS.haptic(8);
      switch (a) {
        case 'airplane': sys.set(s.airplane ? { airplane: false, wifi: true, bt: true } : { airplane: true, wifi: false, bt: false }); break;
        case 'cellular': sys.toggle('cellular'); break;
        case 'wifi': sys.toggle('wifi'); break;
        case 'bt': sys.toggle('bt'); break;
        case 'rotation': sys.toggle('rotationLock'); sys.island.flash({ lead: '<span class="isl-rot">' + gl('rotation-lock', { size: 18 }) + '</span>', trail: '<span class="isl-silent-t">' + (s.rotationLock ? '竖排方向锁定：打开' : '竖排方向锁定：关闭') + '</span>', wide: true, ms: 1500 }); break;
        case 'alarm': close(); sys.openApp('clock', { params: { tab: 'alarm' } }); break;
        case 'stopwatch': close(); sys.openApp('clock', { params: { tab: 'stopwatch' } }); break;
        case 'notes': close(); sys.openApp('notes', { params: { action: 'new' } }); break;
        case 'voice': close(); sys.openApp('voice-memos'); break;
        case 'wallet': close(); sys.openApp('wallet'); break;
        case 'bold': sys.toggle('boldText'); break;
        case 'focus': sys.set('focus', s.focus ? null : 'dnd'); break;
        case 'flash': sys.setFlashlight(!sys.state.flashlight); break;
        case 'timer': close(); sys.openApp('clock', { params: { tab: 'timer' } }); break;
        case 'calc': close(); sys.openApp('calculator'); break;
        case 'camera': close(); sys.openApp('camera'); break;
        case 'dark': sys.set({ dark: !s.dark, autoDark: false }); break;
        case 'lowpower': sys.toggle('lowPower'); break;
        case 'silent': sys.toggle('silent'); sys.island.flash(NS.silentFlash ? NS.silentFlash(s.silent) : { lead: '', trail: '' }); break;
        case 'play': sys.music && sys.music.toggle(); break;
        case 'next': sys.music && sys.music.next(); break;
        case 'prev': sys.music && sys.music.prev(); break;
      }
      paint();
    });
    U.q('[data-cc=power]', el).addEventListener('click', () => { close(); setTimeout(() => sys.power && sys.power.slideToPowerOff(), 250); });
    // "+"：选择最后一行显示哪 4 个控制
    U.q('[data-cc=edit]', el).addEventListener('click', () => {
      const cur = NS.ccExtras(settings);
      sys.actionSheet({ menu: true, anchor: U.q('[data-cc=edit]', el), items: NS.CC_EXTRA.filter(x => !x[2] || NS.app(x[2])).map(x => ({ text: x[1], checked: cur.indexOf(x[0]) >= 0, onTap: () => NS.ccToggleExtra(sys, x[0]) })) });
    });
    U.on(grid, 'click', '.cc-music .cc-mu-t, .cc-music .cc-mu-art', () => { close(); sys.openApp('music'); });

    /* 竖滑块：拖动或点按 */
    U.qa('.cc-grid', el).forEach(() => {});
    G.pan(grid, {
      axis: 'any', threshold: 0,
      filter: e => !!e.target.closest('.cc-slider'),
      // 拖动中：只写内存（sys.setLive，不存储、不重绘面板），直接改这一个滑块；松手 commit 一次
      start(pp, e) { this.sl = e.target.closest('.cc-slider'); this.k = this.sl.getAttribute('data-sl'); this.v0 = settings[this.k]; this.h = this.sl.offsetHeight || 1; this.sl.classList.add('active'); },
      move(pp) {
        const v = U.clamp(this.v0 - pp.dy / this.h, this.k === 'brightness' ? 0.03 : 0, 1);
        sys.setLive(this.k, v); paintSlider(this.sl);
      },
      end() { this.sl.classList.remove('active'); sys.commit(); },
      cancel() { this.sl.classList.remove('active'); sys.commit(); },
      tap() {}
    });

    /* ---------- 打开 / 关闭（跟手） ---------- */
    function setP(v) {
      p = v;
      const q = U.clamp(v, 0, 1.1);
      el.style.visibility = q > 0.001 ? 'visible' : 'hidden';
      // （原来每帧写一个没人用的 --ios-cc-p 变量：根上的自定义属性一变，整个控制中心子树每帧都要重算样式，已去掉）
      bg.style.opacity = String(Math.min(1, q * 1.4));
      grid.style.transform = 'translate3d(0,' + ((1 - Math.min(1, q)) * -90 + Math.max(0, q - 1) * 60) + 'px,0) scale(' + (0.86 + 0.14 * Math.min(1, q)) + ')';
      grid.style.opacity = String(U.clamp(q * 1.6 - 0.3, 0, 1));
      U.q('.cc-top', el).style.opacity = String(U.clamp(q * 2 - 1, 0, 1));
      U.q('.cc-pages', el).style.opacity = String(U.clamp(q * 2 - 1, 0, 1));
    }
    setP(0);
    function animateTo(t, v0) {
      if (anim) anim.stop();
      return (anim = NS.spring({ from: p, to: t, velocity: v0 || 0, response: 0.42, damping: t ? 0.82 : 1, onUpdate: setP })).promise;
    }
    function open(v0) {
      isOpen = true; paint();
      sys.island.collapse && sys.island.collapse();
      sys.statusbar.setMode('cc'); sys.statusbar.setStyle('light');
      el.classList.add('on');
      return animateTo(1, v0);
    }
    function close(v0) {
      isOpen = false;
      el.classList.remove('on');
      sys.statusbar.setMode(sys.state.mode === 'lock' ? 'lock' : 'normal');
      sys.applyChrome && sys.applyChrome();
      if (sys.state.mode === 'lock' || sys.lock.ncOpen) sys.statusbar.setStyle('light');
      return animateTo(0, v0);
    }
    const drag = {
      start() { if (anim) anim.stop(); paint(); el.classList.add('on'); sys.statusbar.setMode('cc'); sys.statusbar.setStyle('light'); this.p0 = isOpen ? 1 : p; },
      move(pp) { setP(Math.max(0, this.p0 + pp.dy / (sys.metrics.h * 0.38))); },
      end(pp) { if (pp.vy > 250 || (pp.vy > -250 && p > 0.45)) open(pp.vy / 400); else close(pp.vy / 400); }
    };
    // 在控制中心里上滑或点空白处关闭
    G.pan(el, {
      axis: 'y', filter: e => isOpen && !e.target.closest('.cc-slider'),
      start() { if (anim) anim.stop(); },
      move(pp) { setP(U.clamp(1 + pp.dy / (sys.metrics.h * 0.5), 0, 1.06)); },
      end(pp) { if (pp.vy < -250 || p < 0.7) close(pp.vy / 400); else open(); },
      tap(pp, e) { if (!e.target.closest('.cc-mod, .cc-tbtn')) close(); }
    });
    sys.cc = { el, open, close, drag, get isOpen() { return isOpen; } };
    const prevClose = sys.closeOverlays;
    sys.closeOverlays = function () { if (isOpen) close(); if (prevClose) prevClose(); };
  };
})();

/* 控制中心最后一行可选的控制（设置 → 控制中心 也用这份） */
(function () {
  const NS = OSSim.ns.ios;
  NS.CC_EXTRA = [['dark', '深色模式'], ['lowpower', '低电量模式'], ['silent', '静音模式'], ['stopwatch', '秒表', 'clock'], ['notes', '快速备忘录', 'notes'], ['voice', '语音备忘录', 'voice-memos'], ['wallet', '钱包', 'wallet'], ['textsize', '粗体文本']];
  NS.ccExtras = s => (Array.isArray(s.ccExtra) ? s.ccExtra : ['dark', 'lowpower', 'silent', 'stopwatch']).filter(k => NS.CC_EXTRA.some(x => x[0] === k && (!x[2] || NS.app(x[2])))).slice(0, 4);
  NS.ccToggleExtra = function (sys, k) {
    const cur = NS.ccExtras(sys.settings).slice(), i = cur.indexOf(k);
    if (i >= 0) cur.splice(i, 1); else { if (cur.length >= 4) cur.shift(); cur.push(k); }
    sys.set('ccExtra', cur);
  };
})();
