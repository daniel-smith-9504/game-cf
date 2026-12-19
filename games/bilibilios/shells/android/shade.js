/* ===========================================================
   Android · shade.js —— 通知栏 + 快捷设置 + 浮动通知
   展开度 e：0 关闭 → 1 第一次下拉（4 个功能块 + 通知）→ 2 完全展开（亮度 + 8 块/页 + 编辑/设置/电源）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  NS.mods = NS.mods || {};
  const { h, q, qa, esc, clamp, lerp } = OSSim.u;

  NS.mods.shade = function (sys) {
    const { ctx, S, art, ic, ui, EASE, tween } = sys;
    const L = sys.layers;

    /* ---------- 功能块定义 ---------- */
    const TILES = {
      wifi: { label: '互联网', icon: 'wifi', iconOn: 'wifi_full', on: () => S.wifi && !S.airplane, sub: () => S.airplane ? '飞行模式' : S.wifi ? 'BiliBiliOS-5G' : '移动数据', toggle: () => internetDialog(), chevron: true, long: 'network' },
      bt: { label: '蓝牙', icon: 'bluetooth', on: () => S.bt, sub: () => S.bt ? '已开启' : '已关闭', toggle: () => sys.toggle('bt'), long: 'devices' },
      flash: { label: '手电筒', icon: 'flashlight_off', iconOn: 'flashlight_on.f', on: () => S.flash, sub: () => S.flash ? '已开启' : '已关闭', toggle: () => sys.toggle('flash') },
      dnd: { label: '勿扰模式', icon: 'do_not_disturb_on', iconOn: 'do_not_disturb_on.f', on: () => S.dnd, sub: () => S.dnd ? '已开启' : '已关闭', toggle: () => sys.toggle('dnd'), long: 'notifications' },
      rotate: { label: '自动旋转', icon: 'rotate', on: () => S.rotate, sub: () => S.rotate ? '已开启' : '已关闭', toggle: () => sys.toggle('rotate'), long: 'display' },
      saver: { label: '省电模式', icon: 'battery_plus', iconOn: 'battery_plus.f', on: () => S.saver, sub: () => S.saver ? '已开启' : '已关闭', toggle: () => sys.toggle('saver'), long: 'battery' },
      airplane: { label: '飞行模式', icon: 'flight', iconOn: 'flight.f', on: () => S.airplane, sub: () => S.airplane ? '已开启' : '已关闭', toggle: () => sys.toggle('airplane'), long: 'network' },
      dark: { label: '深色主题', icon: 'dark_mode', iconOn: 'dark_mode.f', on: () => S.dark, sub: () => S.saver ? '省电模式下无法使用' : S.dark ? '已开启' : '已关闭', toggle: () => { if (!S.saver) sys.toggle('dark'); }, long: 'display' },
      location: { label: '位置信息', icon: 'location_on', iconOn: 'location_on.f', on: () => S.location, sub: () => S.location ? '已开启' : '已关闭', toggle: () => sys.toggle('location'), long: 'location' },
      qr: { label: '扫描二维码', icon: 'qr_code_scanner', on: () => false, sub: () => '', toggle: () => { sys.closeShade(); setTimeout(() => sys.openApp('camera', { args: { mode: 'qr' }, from: null }), 200); } },
      night: { label: '护眼模式', icon: 'nightlight', iconOn: 'nightlight.f', on: () => S.night, sub: () => S.night ? '已开启' : '日落时开启', toggle: () => sys.toggle('night'), long: 'display' },
      hotspot: { label: '热点', icon: 'wifi_tethering', on: () => S.hotspot, sub: () => S.hotspot ? '已连接 0 台设备' : '已关闭', toggle: () => sys.toggle('hotspot') },
      record: { label: '屏幕录制', icon: 'screen_record', on: () => !!sys.recording, sub: () => sys.recording ? '正在录制' : '开始', toggle: () => screenRecord() },
      dataSaver: { label: '省流量', icon: 'data_saver_on', on: () => S.dataSaver, sub: () => S.dataSaver ? '已开启' : '已关闭', toggle: () => sys.toggle('dataSaver') },
      cast: { label: '投放', icon: 'cast', on: () => false, sub: () => '已断开连接', toggle: () => sys.toast('未找到附近的设备') },
      alarm: { label: '闹钟', icon: 'alarm', on: () => !!(sys.alarmSet && sys.alarmSet()), sub: () => (sys.alarmSet && sys.alarmSet()) || '无闹钟', toggle: () => { sys.closeShade(); sys.openApp('clock', { from: null }); } }
    };

    L.shade.innerHTML = '<div class="a-shade"><div class="sh-scrim"></div><div class="sh-panel">' +
      '<div class="sh-head"><div class="sh-clock tnum"></div><div class="sh-date"></div></div>' +
      '<div class="sh-bright"><div class="m-slider sh-sl"><div class="fill"></div>' + ic('brightness_medium.f', 'ico') + '</div></div>' +
      '<div class="sh-tiles"><div class="sh-tp"></div></div>' +
      '<div class="sh-foot"><button class="m-icbtn rp" data-f="edit" title="编辑">' + ic('edit') + '</button><div class="sh-dots"></div>' +
        '<button class="m-icbtn rp" data-f="settings" title="设置">' + ic('settings') + '</button><button class="sh-pw rp" data-f="power" title="电源菜单">' + ic('power_settings_new', 's20') + '</button></div>' +
      '<div class="sh-notifs"><div class="sh-list"></div><div class="sh-empty">没有通知</div><div class="sh-nfoot"><button class="sh-b rp" data-f="manage">管理</button><button class="sh-b rp" data-f="clear">全部清除</button></div></div>' +
      '</div></div>';
    const shade = q('.a-shade', L.shade), panel = q('.sh-panel', shade), scrim = q('.sh-scrim', shade);
    const head = q('.sh-head', shade), bright = q('.sh-bright', shade), tilesBox = q('.sh-tiles', shade), tp = q('.sh-tp', shade);
    const foot = q('.sh-foot', shade), nBox = q('.sh-notifs', shade), list = q('.sh-list', shade);
    // 拖动中只改内存 + 亮度遮罩（setLive），不重绘磁贴；松手保存一次
    const sl = ui.slider(q('.sh-sl', shade), { value: S.brightness, min: 0, max: 1, onInput: v => sys.setLive('brightness', v), onChange: () => sys.commit() });
    sys.on('set:brightness', v => sl.set(v));

    let e = 0, qsPage = 0, unback = null;
    const ROW = 76; // 每行高度（含间距）
    function tileHtml(id) {
      const t = TILES[id]; if (!t) return '';
      const on = t.on();
      return '<div class="sh-tile rp' + (on ? ' on' : '') + '" data-t="' + id + '">' + ic(on && t.iconOn ? t.iconOn : t.icon, 's20 tl-i') +
        '<div class="tl-tx"><div class="tl-l">' + esc(t.label) + '</div>' + (t.sub() ? '<div class="tl-s">' + esc(t.sub()) + '</div>' : '') + '</div>' +
        (t.chevron ? ic('chevron_right', 's18 tl-c') : '') + '</div>';
    }
    function renderTiles() {
      const ids = S.qsTiles.filter(id => TILES[id]);
      const pages = []; for (let i = 0; i < ids.length; i += 8) pages.push(ids.slice(i, i + 8));
      qsPage = clamp(qsPage, 0, pages.length - 1);
      tp.innerHTML = pages.map((pg, i) => '<div class="sh-tpg" style="left:' + (i * 100) + '%">' + pg.map(tileHtml).join('') + '</div>').join('');
      tp.style.transform = 'translateX(' + (-qsPage * 100) + '%)';
      q('.sh-dots', shade).innerHTML = pages.length > 1 ? pages.map((_, i) => '<i class="' + (i === qsPage ? 'on' : '') + '"></i>').join('') : '';
    }
    function renderHead() {
      const d = new Date();
      q('.sh-clock', shade).textContent = sys.fmtTime(d);
      q('.sh-date', shade).textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日' + OSSim.u.WD_S[d.getDay()];
      clockW = 0;
    }
    let clockW = 0;   // 时钟宽度缓存：拖动下拉时每帧都要用，避免写样式后立刻读 offsetWidth 造成强制重排
    sys.on('minute', renderHead);
    sys.on('set', () => renderTiles());

    /* ---------- 通知卡片 ---------- */
    function notifHtml(n, hun) {
      const a = sys.app(n.app);
      const appName = n.appName || (a ? a.name : 'Android 系统');
      const lead = n.person ? '<div class="nf-av">' + ui.avatar(n.person, 40) + '<span class="nf-badge">' + ic(sys.appSmallIcon(n.app), 's16') + '</span></div>'
        : '<div class="nf-ic">' + ic(n.icon || sys.appSmallIcon(n.app), 's18') + '</div>';
      return '<div class="nf' + (hun ? ' hun' : '') + '" data-id="' + n.id + '">' + lead + '<div class="nf-m">' +
        '<div class="nf-hd"><span>' + esc(appName) + '</span><span class="nf-tm">' + esc(n.sub ? n.sub + ' · ' : '') + esc(ui.ago(n.time)) + '</span></div>' +
        '<div class="nf-ti">' + esc(n.title || '') + '</div>' + (n.text ? '<div class="nf-tx">' + esc(n.text) + '</div>' : '') +
        (n.progress != null ? '<div class="m-linear nf-pg" style="--v:' + n.progress + '"><i></i></div>' : '') +
        (n.actions && n.actions.length ? '<div class="nf-acts">' + n.actions.map((x, i) => '<button class="nf-a rp" data-ai="' + i + '">' + esc(x.label) + '</button>').join('') + '</div>' : '') +
        '</div></div>';
    }
    function renderNotifs() {
      const ns = sys.notifs;
      list.innerHTML = ns.map(n => notifHtml(n)).join('');
      nBox.classList.toggle('empty', !ns.length);
      bindSwipes(list);
    }
    sys.on('notifs', (kind, n) => {
      renderNotifs();
      if (kind === 'add' && !n.silent) heads(n);
    });
    function cardAction(card, ev) {
      const n = sys.notifs.find(x => x.id === card.dataset.id); if (!n) return;
      const ab = ev.target.closest('.nf-a');
      if (ab) { const act = n.actions[+ab.dataset.ai]; if (act.onClick) act.onClick(n); if (act.dismiss !== false) sys.unnotify(n.id); if (act.close !== false) sys.closeShade(); return; }
      sys.closeShade();
      if (sys.state === 'lock') { sys.lock.unlock(() => sys.clickNotif(n)); return; }
      sys.clickNotif(n);
    }
    function bindSwipes(root) {
      qa('.nf', root).forEach(card => {
        if (card._b) return; card._b = 1;
        card.addEventListener('pointerdown', ev => {
          if (ev.button > 0) return;
          ev.stopPropagation();
          const p0 = sys.pt(ev); let mode = null, dx = 0, vx = 0, last = p0, lt = performance.now();
          const mv = e2 => {
            const p = sys.pt(e2), now = performance.now();
            vx = (p.x - last.x) / Math.max(1, now - lt); last = p; lt = now;
            dx = p.x - p0.x; const dy = p.y - p0.y;
            if (!mode) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) mode = 'x'; else if (Math.abs(dy) > 8) { mode = 'y'; panelDrag.begin(p0); } else return; }
            if (mode === 'x') { card.style.transform = 'translateX(' + dx + 'px)'; card.style.opacity = 1 - Math.min(.8, Math.abs(dx) / sys.W()); }
            else panelDrag.move(p);
          };
          const up = e2 => {
            window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
            if (!mode) { if (e2.type !== 'pointercancel') cardAction(card, ev); return; }
            if (mode === 'y') { panelDrag.end(); return; }
            const n = sys.notifs.find(x => x.id === card.dataset.id);
            if ((Math.abs(dx) > sys.W() * .35 || Math.abs(vx) > .7) && n && !n.ongoing) {
              card.style.transition = 'transform .2s var(--android-ease-acc), opacity .2s';
              card.style.transform = 'translateX(' + (dx > 0 ? 1 : -1) * sys.W() + 'px)'; card.style.opacity = 0;
              setTimeout(() => { card.style.transition = 'height .25s var(--android-ease), margin .25s, padding .25s'; card.style.height = card.offsetHeight + 'px'; requestAnimationFrame(() => { card.style.height = '0px'; card.style.paddingTop = card.style.paddingBottom = '0px'; card.style.marginTop = '0px'; }); setTimeout(() => sys.unnotify(n.id), 250); }, 190);
            } else { card.style.transition = 'transform .3s var(--android-ease-dec), opacity .3s'; card.style.transform = ''; card.style.opacity = ''; setTimeout(() => { card.style.transition = ''; }, 320); }
          };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
        });
      });
    }

    /* ---------- 浮动通知（Heads-up） ---------- */
    let hunT = null;
    function heads(n) {
      if (S.dnd || e > 0 || !['app', 'home'].includes(sys.state)) return;
      if (sys.state === 'app' && sys.cur() && sys.cur().app.id === n.app && n.app === 'messages' && sys.cur().api.active && n.noHunInApp) return;
      clearTimeout(hunT);
      L.hun.innerHTML = notifHtml(n, true);
      const card = q('.nf', L.hun);
      card.style.top = (sys.SB() + 4) + 'px';
      requestAnimationFrame(() => card.classList.add('in'));
      bindSwipes(L.hun);
      // 上滑收起
      card.addEventListener('pointerdown', ev => {
        const p0 = sys.pt(ev);
        const mv = e2 => { const dy = sys.pt(e2).y - p0.y; if (dy < -10) { dismissHun(); window.removeEventListener('pointermove', mv); } };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', () => window.removeEventListener('pointermove', mv), { once: true });
      }, true);
      hunT = setTimeout(dismissHun, 5000);
    }
    function dismissHun() {
      const card = q('.nf', L.hun); if (!card) return;
      card.classList.remove('in'); card.classList.add('out');
      setTimeout(() => { if (card.parentNode) card.remove(); }, 300);
    }
    sys.dismissHun = dismissHun;

    /* ---------- 展开度 ---------- */
    function D1() { return Math.min(300, sys.H() * .34); }
    const D2 = 300;
    function setE(v) {
      e = clamp(v, 0, 2);
      const t1 = clamp(e, 0, 1), t2 = clamp(e - 1, 0, 1), tt = EASE.std(t2);
      shade.style.visibility = e > 0.001 ? 'visible' : 'hidden';
      scrim.style.opacity = t1;
      panel.style.transform = 'translateY(' + (-(1 - EASE.out(t1)) * 160) + 'px)';
      panel.style.opacity = clamp(t1 * 1.8, 0, 1);
      // 头部时钟：随展开变大
      q('.sh-clock', shade).style.transform = 'scale(' + lerp(1, 1.9, tt) + ')';
      if (!clockW && tt > 0) clockW = q('.sh-clock', shade).offsetWidth;
      q('.sh-date', shade).style.transform = 'translate(' + lerp(0, -clockW - 10, tt) + 'px,' + lerp(0, 34, tt) + 'px)';
      head.style.height = lerp(40, 82, tt) + 'px';
      bright.style.height = lerp(0, 60, tt) + 'px'; bright.style.opacity = tt;
      const rowsTotal = Math.max(1, Math.ceil(Math.min(8, S.qsTiles.length) / 2));
      tilesBox.style.height = lerp(2 * ROW, rowsTotal * ROW, tt) + 'px';
      qa('.sh-tpg .sh-tile:nth-child(n+5)', shade).forEach(x => { x.style.opacity = tt; });
      foot.style.height = lerp(0, 56, tt) + 'px'; foot.style.opacity = tt; foot.style.pointerEvents = tt > .5 ? '' : 'none';
      nBox.style.opacity = clamp(1 - t2 * 1.6, 0, 1); nBox.style.transform = 'translateY(' + (t2 * 60) + 'px)';
      nBox.style.pointerEvents = t2 > .3 ? 'none' : '';
      L.sb.classList.toggle('shade-on', e > .05);
      sys.updateBars();
    }
    sys.shadeOpen = () => e;
    function animTo(v, dur) {
      const from = e;
      if (v > 0 && !unback) unback = sys.pushBack(() => animTo(e > 1.5 ? 1 : 0));
      if (v === 0 && unback) { unback(); unback = null; }
      if (v > 0) { renderHead(); renderTiles(); }
      return tween(dur || 380, EASE.dec, k => setE(lerp(from, v, k))).promise.then(() => { if (v === 0) { qsPage = 0; renderTiles(); } });
    }
    sys.openShade = s => { renderNotifs(); dismissHun(); animTo(s || 1); };
    sys.closeShade = instant => { if (e === 0) return; if (instant) { setE(0); if (unback) { unback(); unback = null; } } else animTo(0, 300); };

    // 从状态栏下拉
    let pull0 = 0;
    sys.shadePull = function (ph, dy, vy) {
      if (ph === 'start') { pull0 = e; renderHead(); renderTiles(); renderNotifs(); dismissHun(); return; }
      const d1 = D1();
      const mapE = d => { const tot = (pull0 <= 1 ? pull0 * d1 : d1 + (pull0 - 1) * D2) + d; return tot <= d1 ? tot / d1 : 1 + (tot - d1) / D2; };
      if (ph === 'move') { setE(mapE(Math.max(dy, -9999))); return; }
      if (ph === 'end') {
        vy = vy || 0;
        let t;
        if (e < .35 || vy < -.5) t = e > 1.3 && vy > -1.2 ? 1 : 0;
        else if (e < 1.35) t = vy > .9 && pull0 >= 1 ? 2 : 1;
        else t = vy < -.5 ? 1 : 2;
        if (pull0 === 0 && t === 0 && e > .2 && vy > .2) t = 1;
        animTo(t);
      }
    };

    // 面板内拖动：展开/收起；功能块横滑翻页
    const panelDrag = {
      begin(p) { this.p0 = p; this.e0 = e; this.v = 0; this.last = p; this.lt = performance.now(); },
      move(p) {
        const now = performance.now(); this.v = (p.y - this.last.y) / Math.max(1, now - this.lt); this.last = p; this.lt = now;
        const dy = p.y - this.p0.y;
        let v = this.e0 + dy / (this.e0 >= 1 && dy > 0 ? D2 : this.e0 > 1 ? D2 : D1());
        if (this.e0 > 1 && v < 1) v = 1 + (v - 1) * (D2 / D1());
        setE(v);
      },
      end() {
        const v = this.v;
        let t = e < .6 ? 0 : e < 1.4 ? 1 : 2;
        if (v > .6) t = Math.min(2, Math.ceil(e)); else if (v < -.6) t = Math.max(0, Math.floor(e));
        animTo(t);
      }
    };
    shade.addEventListener('pointerdown', ev => {
      if (ev.button > 0 || ev.target.closest('.m-slider') || ev.target.closest('.nf')) return;
      const p0 = sys.pt(ev);
      const tile = ev.target.closest('.sh-tile');
      let mode = null, lpT = null, lp = false;
      if (tile) lpT = setTimeout(() => { lp = true; const t = TILES[tile.dataset.t]; if (t && t.long) { sys.closeShade(); const go = () => sys.openApp('settings', { args: { page: t.long }, from: null }); if (sys.state === 'lock') sys.lock.unlock(go); else go(); } }, 550);
      const x0 = -qsPage * tilesBox.offsetWidth;
      const mv = e2 => {
        const p = sys.pt(e2), dx = p.x - p0.x, dy = p.y - p0.y;
        if (!mode) {
          if (Math.hypot(dx, dy) < 8) return;
          clearTimeout(lpT);
          mode = Math.abs(dx) > Math.abs(dy) && e > 1.5 && ev.target.closest('.sh-tiles') ? 'x' : 'y';
          if (mode === 'y') panelDrag.begin(p0);
          if (mode === 'x') tp.style.transition = 'none';
        }
        if (mode === 'y') panelDrag.move(p);
        else tp.style.transform = 'translateX(' + (x0 + dx) + 'px)';
      };
      const up = e2 => {
        clearTimeout(lpT);
        if (mode) sys.swallowClick();
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (lp) return;
        if (mode === 'y') return panelDrag.end();
        if (mode === 'x') {
          const dx = sys.pt(e2).x - p0.x, n = tp.children.length;
          if (dx < -50) qsPage = Math.min(n - 1, qsPage + 1); else if (dx > 50) qsPage = Math.max(0, qsPage - 1);
          tp.style.transition = ''; tp.style.transform = 'translateX(' + (-qsPage * 100) + '%)';
          qa('i', q('.sh-dots', shade)).forEach((d, i) => d.classList.toggle('on', i === qsPage));
          return;
        }
        if (e2.type === 'pointercancel') return;
        // 点按
        if (tile) { const t = TILES[tile.dataset.t]; t && t.toggle(); renderTiles(); setE(e); return; }
        const f = ev.target.closest('[data-f]');
        if (f) return footer(f.dataset.f);
        if (ev.target === scrim || ev.target === panel || ev.target.closest('.sh-notifs') && !ev.target.closest('.nf, button')) {
          if (!ev.target.closest('.sh-list') || !sys.notifs.length) animTo(0, 300);
        }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    function footer(f) {
      const run = fn => { if (sys.state === 'lock') { sys.closeShade(); sys.lock.unlock(fn); } else { sys.closeShade(); setTimeout(fn, 120); } };
      if (f === 'settings') run(() => sys.openApp('settings', { from: null }));
      else if (f === 'power') { sys.closeShade(true); sys.lock.powerMenu(); }
      else if (f === 'edit') editTiles();
      else if (f === 'clear') { qa('.nf', list).forEach((c, i) => { c.style.transition = 'transform .3s var(--android-ease-acc) ' + i * 40 + 'ms, opacity .3s ' + i * 40 + 'ms'; c.style.transform = 'translateX(' + sys.W() + 'px)'; c.style.opacity = 0; }); setTimeout(() => { sys.clearNotifs(); if (!sys.notifs.length) animTo(0, 300); }, 320); }
      else if (f === 'manage') run(() => sys.openApp('settings', { args: { page: 'notifications' }, from: null }));
    }

    /* ---------- 互联网面板 ---------- */
    function internetDialog() {
      const nets = [['BiliBiliOS-5G', 4, true], ['BiliBiliOS-2.4G', 3, true], ['邻居家的 Wi-Fi', 2, true], ['ChinaNet-Free', 1, false]];
      const body = h('<div class="inet">' +
        '<div class="in-row"><div class="in-ic">' + ic('cell', 's20') + '</div><div class="in-t"><b>中国移动</b><span>' + (S.airplane ? '飞行模式' : S.wifi ? '已连接 · 5G' : '移动数据 · 5G') + '</span></div></div>' +
        '<div class="in-row"><div class="in-t"><b>WLAN</b></div>' + ui.sw(S.wifi && !S.airplane) + '</div>' +
        '<div class="in-list">' + nets.map((n, i) => '<div class="in-net rp' + (S.wifi && i === 0 ? ' cur' : '') + '" data-i="' + i + '">' + ic('wifi_full', 's20') + '<div class="in-t"><b>' + esc(n[0]) + '</b><span>' + (S.wifi && i === 0 ? '已连接' : n[2] ? '已加密' : '开放') + '</span></div>' + (n[2] ? ic('lock', 's16') : '') + '</div>').join('') + '</div></div>');
      const inp = q('.m-switch input', body);
      inp.addEventListener('change', () => { if (S.airplane && inp.checked) sys.set('airplane', false); sys.set('wifi', inp.checked); q('.in-list', body).classList.toggle('off', !inp.checked); renderTiles(); });
      q('.in-list', body).classList.toggle('off', !(S.wifi && !S.airplane));
      body.addEventListener('click', ev => { const n = ev.target.closest('.in-net'); if (n && n.dataset.i !== '0') sys.toast('需要输入密码'); });
      const dlgHost = L.ovl;
      ui.dialog(dlgHost, { title: '互联网', icon: null, body, actions: [{ label: '设置', value: 'set' }, { label: '完成', value: 'ok' }], reg: sys.pushBack, focus: false }).then(v => {
        renderTiles(); setE(e);
        if (v === 'set') { sys.closeShade(); sys.openApp('settings', { args: { page: 'network' }, from: null }); }
      });
      const dl = qa('.m-dialog', dlgHost).pop(); if (dl) dl.classList.add('a-modal');
    }

    /* ---------- 屏幕录制 ---------- */
    function screenRecord() {
      if (sys.recording) { sys.recording = false; sys.unnotify('rec'); sys.renderSB(); renderTiles(); sys.toast('屏幕录制内容已保存'); try { sys.fs.write('/storage/emulated/0/Movies/屏幕录制_' + OSSim.u.fmtDate(new Date(), 'YYYYMMDD_HHmmss') + '.mp4', '', { parents: true, mime: 'video/mp4' }); } catch (er) {} return; }
      sys.closeShade();
      let n = 3;
      const c = h('<div class="a-count a-modal">3</div>'); L.ovl.appendChild(c);
      const t = setInterval(() => {
        n--; if (n > 0) { c.textContent = n; return; }
        clearInterval(t); c.remove();
        sys.recording = true; sys.renderSB(); renderTiles();
        sys.notify({ key: 'rec', id: 'rec', app: 'android', appName: '屏幕录制', icon: 'screen_record', title: '正在录制屏幕', text: '点按即可停止', ongoing: true, silent: true, onClick: () => screenRecord() });
      }, 800);
    }

    /* ---------- 编辑功能块 ---------- */
    function editTiles() {
      const all = Object.keys(TILES);
      const ed = h('<div class="sh-edit a-modal"><div class="m-topbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><div class="m-title">修改</div><button class="m-btn text rp" data-x="reset">重置</button></div>' +
        '<div class="se-body scroll"><div class="se-h">点按即可移除功能块</div><div class="se-grid se-on"></div><div class="se-h">点按即可添加功能块</div><div class="se-grid se-off"></div></div></div>');
      L.ovl.appendChild(ed);
      const un = sys.pushBack(close);
      function draw() {
        const mk = id => '<div class="sh-tile se-t rp" data-t="' + id + '">' + ic(TILES[id].icon, 's20 tl-i') + '<div class="tl-tx"><div class="tl-l">' + esc(TILES[id].label) + '</div></div></div>';
        q('.se-on', ed).innerHTML = S.qsTiles.filter(id => TILES[id]).map(mk).join('');
        q('.se-off', ed).innerHTML = all.filter(id => !S.qsTiles.includes(id)).map(mk).join('') || '<div class="se-none">已添加全部功能块</div>';
      }
      function close() { un(); ed.classList.add('out'); setTimeout(() => ed.remove(), 250); renderTiles(); setE(e); }
      draw();
      ed.addEventListener('click', ev => {
        const x = ev.target.closest('[data-x]');
        if (x && x.dataset.x === 'back') return close();
        if (x && x.dataset.x === 'reset') { sys.set('qsTiles', ['wifi', 'bt', 'flash', 'dnd', 'rotate', 'saver', 'airplane', 'dark', 'location', 'qr', 'night', 'hotspot', 'record', 'dataSaver']); draw(); return; }
        const t = ev.target.closest('.se-t'); if (!t) return;
        const id = t.dataset.t, arr = S.qsTiles.slice();
        if (t.closest('.se-on')) { if (arr.length <= 4) return sys.toast('至少需要 4 个功能块'); arr.splice(arr.indexOf(id), 1); } else arr.push(id);
        sys.set('qsTiles', arr); draw();
      });
    }

    sys.on('set', (k) => { if (e > 0) setE(e); });
    sys.on('theme', () => { clockW = 0; });
    sys.on('theme', () => { if (e > 0) setE(e); });
    renderHead(); renderTiles(); renderNotifs(); setE(0);
    return { TILES, renderNotifs, notifHtml, bindSwipes, open: s => sys.openShade(s), close: () => sys.closeShade() };
  };
})();
