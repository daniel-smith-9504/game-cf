/* ===========================================================
   macOS · 控制中心、通知中心（小组件 + 通知）、通知横幅
   S.toggleCC(anchor)  S.toggleNC(edit)  S.notify({ app, title, subtitle, body, action })
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate, pad } = OSSim.u;

  NS.mod.cc = function (S) {
    const ctx = S.ctx, A = S.A, ov = S.el.overlay;
    let ccEl = null, ncEl = null;
    const notes = [];   // 通知中心里的通知

    function outside(el, closeFn, anchorSel) {
      const fn = e => { if (!el.contains(e.target) && !(anchorSel && e.target.closest(anchorSel))) closeFn(); };
      setTimeout(() => document.addEventListener('pointerdown', fn, true), 0);
      return () => document.removeEventListener('pointerdown', fn, true);
    }

    /* ================= 控制中心 ================= */
    function circ(on, glyph) { return '<span class="mx-cc-circ' + (on ? ' mx-on' : '') + '">' + glyph + '</span>'; }
    function ccHtml() {
      const st = S.settings;
      return '<div class="mx-cc-grid">' +
        '<div class="mx-cc-mod mx-cc-net">' +
          '<div class="mx-cc-row" data-act="wifi">' + circ(st.wifi, A.glyph(st.wifi ? 'wifi' : 'wifi-off', { size: 15, level: 3 })) + '<div><b>Wi-Fi</b><span>' + (st.wifi ? esc(st.wifiName) : '关') + '</span></div><i class="mx-cc-more" data-act="wifi-more">' + NS.symSvg('nav-fwd', 10) + '</i></div>' +
          '<div class="mx-cc-row" data-act="bt">' + circ(st.bluetooth, A.glyph('bluetooth', { size: 15 })) + '<div><b>蓝牙</b><span>' + (st.bluetooth ? '开' : '关') + '</span></div><i class="mx-cc-more" data-act="bt-more">' + NS.symSvg('nav-fwd', 10) + '</i></div>' +
          '<div class="mx-cc-row" data-act="airdrop">' + circ(st.airdrop !== 'off', A.glyph('airdrop', { size: 15 })) + '<div><b>隔空投送</b><span>' + ({ off: '关闭', contacts: '仅限联系人', everyone: '所有人' }[st.airdrop] || '仅限联系人') + '</span></div><i class="mx-cc-more" data-act="airdrop-more">' + NS.symSvg('nav-fwd', 10) + '</i></div>' +
        '</div>' +
        '<div class="mx-cc-mod mx-cc-focus' + (st.focus ? ' mx-active' : '') + '" data-act="focus">' + circ(st.focus, A.glyph('moon', { size: 15 })) + '<div><b>专注模式</b>' + (st.focus ? '<span>勿扰模式</span>' : '') + '</div></div>' +
        '<div class="mx-cc-mod mx-cc-sq' + (st.stage ? ' mx-active' : '') + '" data-act="stage">' + circ(st.stage, A.glyph('stage-manager', { size: 15 })) + '<b>台前调度</b></div>' +
        '<div class="mx-cc-mod mx-cc-sq" data-act="mirror">' + circ(false, A.glyph('screen-mirroring', { size: 15 })) + '<b>屏幕镜像</b></div>' +
        '<div class="mx-cc-mod mx-cc-wide"><div class="mx-cc-title">显示器</div><div class="mx-cc-slider" data-sl="brightness"><span class="mx-cc-sl-ic">' + A.glyph('sun', { size: 13 }) + '</span></div></div>' +
        '<div class="mx-cc-mod mx-cc-wide"><div class="mx-cc-title">声音</div><div class="mx-cc-slider" data-sl="volume"><span class="mx-cc-sl-ic">' + A.glyph(st.volume < .01 ? 'speaker-mute' : 'speaker', { size: 13, level: Math.ceil(st.volume * 3) }) + '</span></div></div>' +
        '<div class="mx-cc-mod mx-cc-wide mx-cc-np">' + nowPlaying() + '</div>' +
        '</div>';
    }
    function nowPlaying() {
      const np = S.nowPlaying ? S.nowPlaying() : null;
      return '<div class="mx-cc-art">' + (np && np.art ? np.art : NS.iconSvg('music', { size: 40 })) + '</div>' +
        '<div class="mx-cc-np-t"><b>' + esc(np ? np.title : '音乐') + '</b><span>' + esc(np ? np.artist : '未在播放') + '</span></div>' +
        '<button class="mx-cc-btn" data-act="np-prev">' + NS.symSvg('prev', 16) + '</button>' +
        '<button class="mx-cc-btn" data-act="np-play">' + NS.symSvg(np && np.playing ? 'pause' : 'play', 16) + '</button>' +
        '<button class="mx-cc-btn" data-act="np-next">' + NS.symSvg('next', 16) + '</button>';
    }
    function bindSliders(root) {
      root.querySelectorAll('.mx-cc-slider').forEach(el => {
        const k = el.dataset.sl;
        const fill = h('<div class="mx-cc-sl-fill"></div>'); el.insertBefore(fill, el.firstChild);
        const set = v => { fill.style.width = 'calc(' + (v * 100) + '% * 1)'; };
        set(S.settings[k]);
        /* 跟手：按下时量一次尺寸并捕获指针；拖动中只改填充宽度/遮罩（无过渡），松手才写存储 */
        let r = null, lvl = -2;
        OSSim.u.drag(el, {
          start: e => { r = el.getBoundingClientRect(); try { el.setPointerCapture(e.pointerId); } catch (er) {} mv(e); },
          move: e => mv(e),
          end: () => { r = null; S.set(k, S.settings[k]); if (k === 'brightness') S.applyDisplay(); }
        });
        function mv(e) {
          const v = OSSim.u.clamp((e.clientX - r.left) / r.width, 0, 1);
          S.settings[k] = v; set(v);
          if (k === 'brightness') S.applyDisplay(true);
          if (k === 'volume') {
            const nl = v < .01 ? -1 : Math.ceil(v * 3);
            if (nl !== lvl) { lvl = nl; el.querySelector('.mx-cc-sl-ic').innerHTML = A.glyph(v < .01 ? 'speaker-mute' : 'speaker', { size: 13, level: Math.ceil(v * 3) }); }
            S.emit('volume', v);
          }
        }
      });
    }
    S.toggleCC = function () {
      if (ccEl) { closeCC(); return; }
      closeNC();
      ccEl = h('<div class="mx-cc">' + ccHtml() + '</div>');
      ov.appendChild(ccEl);
      bindSliders(ccEl);
      S.el.menubar.querySelector('[data-s="cc"]') && S.el.menubar.querySelector('[data-s="cc"]').classList.add('mx-open');
      ccEl._off = outside(ccEl, closeCC, '.mx-mb-item[data-s="cc"],.mx-mb-item[data-s="focus"]');
      ccEl.addEventListener('click', ccClick);
      requestAnimationFrame(() => ccEl && ccEl.classList.add('mx-in'));
    };
    function closeCC() {
      if (!ccEl) return;
      const el = ccEl; ccEl = null; el._off();
      const it = S.el.menubar.querySelector('[data-s="cc"]'); if (it) it.classList.remove('mx-open');
      el.classList.remove('mx-in'); setTimeout(() => el.remove(), 200);
    }
    S.closeCC = closeCC;
    function refreshCC() { if (!ccEl) return; ccEl.innerHTML = ccHtml(); bindSliders(ccEl); }
    function ccClick(e) {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act, st = S.settings;
      if (a === 'wifi') S.set('wifi', !st.wifi);
      else if (a === 'bt') S.set('bluetooth', !st.bluetooth);
      else if (a === 'airdrop') S.set('airdrop', st.airdrop === 'off' ? 'contacts' : 'off');
      else if (a === 'focus') { S.set('focus', !st.focus); }
      else if (a === 'stage') { S.set('stage', !st.stage); S.notify({ app: 'settings', title: '台前调度', body: st.stage ? '台前调度已打开（复刻中只做了开关）。' : '台前调度已关闭。' }); }
      else if (a === 'mirror') { S.notify({ app: 'settings', title: '屏幕镜像', body: '未找到可用的设备。' }); }
      else if (a === 'wifi-more') { closeCC(); S.openApp('settings', { pane: 'wifi' }); return; }
      else if (a === 'bt-more') { closeCC(); S.openApp('settings', { pane: 'bluetooth' }); return; }
      else if (a === 'airdrop-more') { closeCC(); S.openApp('settings', { pane: 'general' }); return; }
      else if (/^np-/.test(a)) { S.musicControl ? S.musicControl(a.slice(3)) : S.openApp('music'); setTimeout(refreshCC, 60); return; }
      refreshCC();
    }
    ['wifi', 'bluetooth', 'airdrop', 'focus', 'stage'].forEach(k => S.on('setting:' + k, refreshCC));
    S.on('nowplaying', () => { if (ccEl) { const np = ccEl.querySelector('.mx-cc-np'); if (np) np.innerHTML = nowPlaying(); } });

    /* ================= 通知中心 ================= */
    function worldClock(city, off) {
      const d = new Date(Date.now() + (off - (-new Date().getTimezoneOffset() / 60)) * 3600e3);
      const hh = d.getHours(), mm = d.getMinutes(), day = hh >= 6 && hh < 18;
      const ticks = Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return '<line x1="' + (24 + Math.sin(a) * 19) + '" y1="' + (24 - Math.cos(a) * 19) + '" x2="' + (24 + Math.sin(a) * 21) + '" y2="' + (24 - Math.cos(a) * 21) + '" stroke="currentColor" stroke-width="1.2" opacity=".6"/>'; }).join('');
      const ha = ((hh % 12) + mm / 60) * 30, ma = mm * 6;
      return '<div class="mx-wc"><svg viewBox="0 0 48 48" class="mx-wc-face' + (day ? '' : ' mx-night') + '"><circle cx="24" cy="24" r="23" fill="currentColor" opacity="0"/>' + ticks +
        '<line x1="24" y1="24" x2="' + (24 + Math.sin(ha * Math.PI / 180) * 11) + '" y2="' + (24 - Math.cos(ha * Math.PI / 180) * 11) + '" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="24" y1="24" x2="' + (24 + Math.sin(ma * Math.PI / 180) * 17) + '" y2="' + (24 - Math.cos(ma * Math.PI / 180) * 17) + '" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="24" cy="24" r="1.8" fill="#ff9500"/></svg><b>' + city + '</b><span>' + (off === 8 ? '今天' : (d.getDate() !== new Date().getDate() ? (d.getDate() > new Date().getDate() ? '明天' : '昨天') : '今天')) + '</span></div>';
    }
    function widgetsHtml() {
      const now = new Date();
      const evs = S.calendarToday ? S.calendarToday() : [{ t: '10:00', title: '产品周会', c: '#ff9500' }, { t: '14:30', title: '设计评审', c: '#007aff' }];
      const rem = S.remindersOpen ? S.remindersOpen() : ['给妈妈打电话', '买牛奶', '提交报销单'];
      const W = S.weatherNow ? S.weatherNow() : { city: '上海', temp: 16, cond: '多云', hi: 19, lo: 12, icon: 'cloud-sun', hours: [[now.getHours() + 1, 'cloud-sun', 17], [now.getHours() + 2, 'sun-max', 18], [now.getHours() + 3, 'cloud', 17], [now.getHours() + 4, 'cloud', 15], [now.getHours() + 5, 'moon-stars', 14]] };
      return '<div class="mx-nc-widgets">' +
        '<div class="mx-wg mx-wg-s mx-wg-cal" data-app="calendar"><div class="mx-wg-cal-d"><span>' + OSSim.u.WD_L[now.getDay()] + '</span><b>' + now.getDate() + '</b></div>' +
          (evs.length ? evs.slice(0, 2).map(e => '<div class="mx-wg-ev" style="--c:' + e.c + '"><b>' + esc(e.title) + '</b><span>' + esc(e.t) + '</span></div>').join('') : '<div class="mx-dim" style="font-size:11px">今天没有更多日程</div>') + '</div>' +
        '<div class="mx-wg mx-wg-s mx-wg-weather" data-app="weather"><div class="mx-wg-w-city">' + esc(W.city) + ' ' + NS.symSvg('location', 9) + '</div><div class="mx-wg-w-t">' + W.temp + '°</div>' +
          '<div class="mx-wg-w-ic">' + A.glyph(W.icon, { size: 16 }) + '</div><div class="mx-wg-w-c">' + esc(W.cond) + '</div><div class="mx-wg-w-hl">最高 ' + W.hi + '° 最低 ' + W.lo + '°</div></div>' +
        '<div class="mx-wg mx-wg-m mx-wg-clock" data-app="clock">' + worldClock('北京', 8) + worldClock('东京', 9) + worldClock('伦敦', 0) + worldClock('纽约', -5) + '</div>' +
        '<div class="mx-wg mx-wg-m mx-wg-rem" data-app="reminders"><div class="mx-wg-rem-h"><span class="mx-wg-rem-ic">' + NS.symSvg('list-bullet', 14) + '</span><b>提醒事项</b><span class="mx-wg-rem-n">' + rem.length + '</span></div>' +
          rem.slice(0, 4).map(r => '<div class="mx-wg-rem-i"><i></i>' + esc(r) + '</div>').join('') + '</div>' +
        '<div class="mx-wg mx-wg-m mx-wg-wh" data-app="weather">' + W.hours.map(hr => '<div><span>' + pad((hr[0]) % 24) + '时</span>' + A.glyph(hr[1], { size: 18 }) + '<b>' + hr[2] + '°</b></div>').join('') + '</div>' +
        '' +
        '</div>';
    }
    function notesHtml() {
      if (!notes.length) return '';
      return '<div class="mx-nc-notes"><div class="mx-nc-nh"><b>通知</b><button class="mx-nc-clear" data-act="clear">' + NS.symSvg('xmark', 10) + '</button></div>' +
        notes.slice(0, 6).map((n, i) => '<div class="mx-ban mx-ban-nc" data-i="' + i + '">' + banInner(n) + '</div>').join('') + '</div>';
    }
    function banInner(n) {
      const def = NS.apps[n.app];
      const t = Date.now() - n.t < 60e3 ? '现在' : Math.floor((Date.now() - n.t) / 60e3) + '分钟前';
      return '<span class="mx-ban-ic">' + S.icon(def ? def.icon : (n.icon || 'finder'), 32) + '</span><div class="mx-ban-txt"><div class="mx-ban-top"><b>' + esc(n.title) + '</b><span>' + t + '</span></div>' +
        (n.subtitle ? '<div class="mx-ban-sub">' + esc(n.subtitle) + '</div>' : '') + '<div class="mx-ban-body">' + esc(n.body || '') + '</div></div><button class="mx-ban-x" data-x="1">' + NS.symSvg('xmark', 9) + '</button>';
    }
    S.toggleNC = function (edit) {
      if (ncEl) { closeNC(); return; }
      closeCC(); S.closeStatus && S.closeStatus();
      ncEl = h('<div class="mx-nc">' + notesHtml() + widgetsHtml() + '</div>');
      ov.appendChild(ncEl);
      const clk = S.el.menubar.querySelector('.mx-clock'); if (clk) clk.classList.add('mx-open');
      ncEl._off = outside(ncEl, closeNC, '.mx-clock');
      ncEl.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'), b = e.target.closest('.mx-ban-nc'), a = e.target.closest('[data-act]'), wg = e.target.closest('[data-app]');
        if (x && b) { notes.splice(+b.dataset.i, 1); rerenderNC(); return; }
        if (a && a.dataset.act === 'clear') { notes.length = 0; rerenderNC(); return; }
        if (a && a.dataset.act === 'edit') { S.notify({ app: 'settings', title: '小组件', body: '小组件编辑在复刻中暂未提供。' }); return; }
        if (b) { const n = notes[+b.dataset.i]; closeNC(); if (n) { n.action ? n.action() : S.openApp(n.app); } return; }
        if (wg) { closeNC(); S.openApp(wg.dataset.app); }
      });
      requestAnimationFrame(() => ncEl && ncEl.classList.add('mx-in'));
    };
    function rerenderNC() { if (ncEl) ncEl.innerHTML = notesHtml() + widgetsHtml(); }
    function closeNC() {
      if (!ncEl) return;
      const el = ncEl; ncEl = null; el._off();
      const clk = S.el.menubar.querySelector('.mx-clock'); if (clk) clk.classList.remove('mx-open');
      el.classList.remove('mx-in'); setTimeout(() => el.remove(), 300);
    }
    S.closeNC = closeNC;

    /* ================= 通知横幅 ================= */
    const stack = h('<div class="mx-banners"></div>');
    ov.appendChild(stack);
    S.notify = function (n) {
      n = Object.assign({ t: Date.now() }, n);
      notes.unshift(n); if (notes.length > 30) notes.pop();
      if (S.settings.focus && !n.force) return;
      const el = h('<div class="mx-ban">' + banInner(n) + '</div>');
      stack.insertBefore(el, stack.firstChild);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('mx-in')));
      let t = setTimeout(dismiss, n.duration || 5200);
      el.addEventListener('pointerenter', () => clearTimeout(t));
      el.addEventListener('pointerleave', () => { t = setTimeout(dismiss, 2500); });
      el.addEventListener('click', e => {
        if (e.target.closest('[data-x]')) { dismiss(); return; }
        dismiss(); n.action ? n.action() : (NS.apps[n.app] && S.openApp(n.app));
      });
      function dismiss() { clearTimeout(t); el.classList.remove('mx-in'); el.classList.add('mx-out'); setTimeout(() => el.remove(), 420); }
      while (stack.children.length > 3) stack.lastChild.remove();
      if (ncEl) rerenderNC();
    };

    S.sound = function () {};   // 不使用苹果原版声音
    S.keyHandlers = S.keyHandlers || [];
    S.keyHandlers.push(e => { if (e.key === 'Escape' && (ccEl || ncEl)) { closeCC(); closeNC(); return true; } return false; });
  };
})();
