/* OSSim · Ubuntu —— 顶栏：活动/工作区指示器、时钟与日历通知、输入法、快速设置 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const { h, q, qa, esc, fmtDate } = OSSim.u;
  const ui = NS.ui;

  const WD = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const WDS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const TZ_NAMES = { 'Europe/London': '伦敦', 'America/New_York': '纽约', 'Asia/Tokyo': '东京', 'Europe/Paris': '巴黎', 'America/Los_Angeles': '洛杉矶', 'Australia/Sydney': '悉尼', 'Asia/Singapore': '新加坡', 'Europe/Berlin': '柏林', 'Asia/Dubai': '迪拜' };
  NS.TZ_NAMES = TZ_NAMES;
  function tzTime(tz, h24) {
    try { return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: !h24 }).format(new Date()); } catch (e) { return '--:--'; }
  }
  function tzOffset(tz) {
    try {
      const d = new Date();
      const a = new Date(d.toLocaleString('en-US', { timeZone: tz })), b = new Date(d.toLocaleString('en-US'));
      const diff = Math.round((a - b) / 3600000);
      return diff === 0 ? '与本地相同' : (diff > 0 ? '快 ' + diff + ' 小时' : '慢 ' + (-diff) + ' 小时');
    } catch (e) { return ''; }
  }
  NS.tzTime = tzTime;
  NS.clockText = function (S, d) {
    d = d || new Date();
    const t = S.set.h24 ? fmtDate(d, S.set.clockSeconds ? 'HH:mm:ss' : 'HH:mm') : fmtDate(d, S.set.clockSeconds ? 'A h:mm:ss' : 'A h:mm');
    let s = '';
    if (S.set.clockWeekday) s += WDS[d.getDay()] + ' ';
    if (S.set.clockDate) s += fmtDate(d, 'M月D日') + ' ';
    return s + t;
  };

  NS.Panel = function (S) {
    const panel = S.el.panel;
    panel.innerHTML =
      '<div class="ub-panel-left"><button class="ub-pbtn ub-act" title="活动"><span class="ub-ws-dots"></span></button></div>' +
      '<div class="ub-panel-center"><button class="ub-pbtn ub-clock"><span class="ub-clock-dnd">' + ui.ic('notifications-disabled') + '</span><span class="ub-clock-text"></span><span class="ub-clock-dot"></span></button></div>' +
      '<div class="ub-panel-right">' +
        '<button class="ub-pbtn ub-ime" title="输入法"><span class="ub-ime-text">zh</span></button>' +
        '<button class="ub-pbtn ub-status"><span class="ub-st-icons"></span></button>' +
      '</div>' +
      '<div class="ub-hotcorner"></div>';
    const P = S.panel = {};
    const actBtn = q('.ub-act', panel), clockBtn = q('.ub-clock', panel), stBtn = q('.ub-status', panel), imeBtn = q('.ub-ime', panel);

    /* ---------- 工作区指示器 ---------- */
    function paintWs() {
      const n = S.ws ? S.ws.n : 2, a = S.ws ? S.ws.active : 0;
      let html = '';
      for (let i = 0; i < n; i++) html += '<i class="' + (i === a ? 'on' : '') + '"></i>';
      q('.ub-ws-dots', panel).innerHTML = html;
      actBtn.classList.toggle('checked', !!(S.overview && S.overview.isOpen));
    }
    S.son('ws', paintWs); S.son('overview', paintWs);
    paintWs();
    actBtn.addEventListener('click', () => S.overview.toggle('windows'));
    actBtn.addEventListener('wheel', e => { e.preventDefault(); S.switchWs(S.ws.active + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
    const hc = q('.ub-hotcorner', panel);
    let hcT = 0;
    hc.addEventListener('pointerenter', () => { if (!S.set.hotCorner || Date.now() - hcT < 600) return; hcT = Date.now(); S.overview.toggle('windows'); });

    /* ---------- 时钟 ---------- */
    function paintClock() {
      q('.ub-clock-text', panel).textContent = NS.clockText(S);
      clockBtn.classList.toggle('dnd', !!S.set.dnd);
      clockBtn.classList.toggle('unread', !!(S.notifs && S.notifs.length) && !S.set.dnd);
    }
    paintClock();
    const tick = setInterval(paintClock, 1000);
    S.sessionOn.push(() => clearInterval(tick));
    ['clockWeekday', 'clockSeconds', 'clockDate', 'h24', 'dnd'].forEach(k => S.son('set:' + k, paintClock));
    S.son('notifs', paintClock);

    /* ---------- 状态图标 ---------- */
    function volIcon() {
      const v = S.set.volume;
      if (S.set.mute || v <= 0) return 'audio-volume-muted';
      return v < .34 ? 'audio-volume-low' : v < .67 ? 'audio-volume-medium' : 'audio-volume-high';
    }
    function netIcon() {
      if (S.set.airplane) return 'airplane-mode';
      return S.set.wifi ? 'network-wireless-signal-excellent' : 'network-wireless-offline';
    }
    P.volIcon = volIcon; P.netIcon = netIcon;
    function paintStatus() {
      let html = '';
      if (S.set.a11yMenu) html += '<span class="ub-st-a11y" title="无障碍">' + ui.ic('preferences-desktop-accessibility') + '</span>';
      if (S.set.night) html += ui.ic('night-light');
      if (S.set.bt && Object.values(S.set.btDevices || {}).some(Boolean)) html += ui.ic('bluetooth-active');
      html += ui.ic(netIcon()) + ui.ic(volIcon()) + ui.ic('battery-level-90-charging') + (S.set.batteryPct ? '<span class="ub-st-pct">92%</span>' : '') + ui.ic('system-shutdown');
      q('.ub-st-icons', panel).innerHTML = html;
      const a = q('.ub-st-a11y', panel);
      if (a) a.addEventListener('click', e => {
        e.stopPropagation();
        const T = (label, key) => ({ label, checked: !!S.set[key], action: () => S.setOpt(key, !S.set[key]) });
        ui.menu([T('高对比度', 'hiContrast'), T('大号文本', 'largeText'), T('总是显示滚动条', 'bigScroll'), T('动画效果', 'animations')], { anchor: a, align: 'end', gap: 4 });
      });
    }
    paintStatus();
    ['night', 'bt', 'wifi', 'airplane', 'volume', 'mute', 'batteryPct', 'btDevices', 'a11yMenu', 'hiContrast', 'largeText', 'bigScroll', 'animations'].forEach(k => S.son('set:' + k, paintStatus));

    /* ---------- 弹出面板通用 ---------- */
    let openPop = null;
    function closePop() { if (openPop) { const p = openPop; openPop = null; p.close(); } }
    P.closePop = closePop;
    function popup(btn, el, align) {
      if (openPop && openPop.btn === btn) { closePop(); return null; }
      closePop(); ui.closeMenus();
      el.classList.add('ub-shpop');
      S.el.popups.appendChild(el);
      const pr = S.root.getBoundingClientRect(), br = btn.getBoundingClientRect(), sc = OSSim.screen.scale;
      const W = pr.width / sc, w = el.offsetWidth;
      let x = align === 'center' ? (br.left - pr.left) / sc + br.width / sc / 2 - w / 2 : (br.right - pr.left) / sc - w + 6;
      x = Math.max(6, Math.min(W - w - 6, x));
      el.style.left = Math.round(x) + 'px';
      el.style.top = (S.PANEL_H + 4) + 'px';
      btn.classList.add('checked');
      requestAnimationFrame(() => el.classList.add('show'));
      const outside = e => { if (!el.contains(e.target) && !btn.contains(e.target) && !e.target.closest('.ub-menu')) closePop(); };
      setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); closePop(); } };
      document.addEventListener('keydown', key, true);
      const rec = {
        btn, el,
        close() {
          document.removeEventListener('pointerdown', outside, true);
          document.removeEventListener('keydown', key, true);
          btn.classList.remove('checked');
          el.classList.remove('show'); el.classList.add('hide');
          setTimeout(() => el.remove(), 180);
          rec.onClose && rec.onClose();
        }
      };
      openPop = rec;
      return rec;
    }
    S.son('session-end', closePop);
    S.son('overview', closePop);

    /* ================= 日历 / 通知 ================= */
    let calMonth = null;
    function openCalendar() {
      const now = new Date();
      calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const el = h('<div class="ub-datemenu">' +
        '<div class="ub-dm-left"><div class="ub-dm-list"></div>' +
          '<div class="ub-dm-foot"><span>请勿打扰</span>' + ui.switchHtml(S.set.dnd, 'data-k="dnd"') + '<span class="flex"></span><button class="ub-shbtn ub-dm-clear">清除</button></div></div>' +
        '<div class="ub-dm-right">' +
          '<button class="ub-dm-today"><div class="wd"></div><div class="dt"></div></button>' +
          '<div class="ub-dm-cal"></div>' +
          '<div class="ub-dm-card ub-dm-events"><div class="ub-dm-card-t">今天</div><div class="ub-dm-card-sub">没有事件</div></div>' +
          '<button class="ub-dm-card ub-dm-world"></button>' +
          '<button class="ub-dm-card ub-dm-weather"></button>' +
        '</div></div>');
      const rec = popup(clockBtn, el, 'center');
      if (!rec) return;
      q('.wd', el).textContent = WD[now.getDay()];
      q('.dt', el).textContent = fmtDate(now, 'YYYY年M月D日');
      q('.ub-dm-today', el).addEventListener('click', () => { calMonth = new Date(now.getFullYear(), now.getMonth(), 1); paintCal(); });
      const sw = q('.ub-switch', el);
      ui.bindSwitch(sw, on => S.setOpt('dnd', on));
      q('.ub-dm-clear', el).addEventListener('click', () => { S.notifs = []; S.emit('notifs'); });
      function paintCal() {
        const y = calMonth.getFullYear(), m = calMonth.getMonth();
        const first = new Date(y, m, 1), startOff = (first.getDay() + 6) % 7;
        const days = new Date(y, m + 1, 0).getDate();
        let html = '<div class="ub-cal-head"><button class="ub-cal-nav prev">' + ui.ic('pan-start') + '</button><div class="ub-cal-title">' + (y === now.getFullYear() ? MONTHS[m] : y + '年' + MONTHS[m]) + '</div><button class="ub-cal-nav next">' + ui.ic('pan-end') + '</button></div>';
        html += '<div class="ub-cal-grid">' + ['一', '二', '三', '四', '五', '六', '日'].map(d => '<span class="wd">' + d + '</span>').join('');
        if (S.set.weekNum) html = html.replace('<div class="ub-cal-grid">', '<div class="ub-cal-grid wk"><span class="wd"></span>');
        const wkOf = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
        const prevDays = new Date(y, m, 0).getDate();
        for (let i = 0; i < 42; i++) {
          const dnum = i - startOff + 1;
          let label, cls = 'day';
          if (dnum < 1) { label = prevDays + dnum; cls += ' other'; }
          else if (dnum > days) { label = dnum - days; cls += ' other'; }
          else label = dnum;
          const col = i % 7;
          if (S.set.weekNum && col === 0) html += '<span class="wkn">' + wkOf(new Date(y, m, dnum)) + '</span>';
          if (col >= 5) cls += ' weekend';
          if (dnum === now.getDate() && m === now.getMonth() && y === now.getFullYear()) cls += ' today';
          html += '<button class="' + cls + '">' + label + '</button>';
          if (i >= 34 && dnum >= days) { if (i % 7 === 6) break; }
        }
        html += '</div>';
        const cal = q('.ub-dm-cal', el);
        cal.innerHTML = html;
        q('.prev', cal).addEventListener('click', () => { calMonth = new Date(y, m - 1, 1); paintCal(); });
        q('.next', cal).addEventListener('click', () => { calMonth = new Date(y, m + 1, 1); paintCal(); });
        cal.onwheel = e => { e.preventDefault(); calMonth = new Date(y, m + (e.deltaY > 0 ? 1 : -1), 1); paintCal(); };
      }
      paintCal();
      function paintNotifs() {
        const list = q('.ub-dm-list', el);
        const ns = S.notifs || [];
        if (!ns.length) { list.innerHTML = '<div class="ub-dm-empty">' + ui.ic('notifications-disabled', 'big') + '<div>没有通知</div></div>'; }
        else {
          list.innerHTML = ns.map((n, i) => {
            const icon = n.icon && n.icon.indexOf('png:') === 0 ? ui.appImg(n.icon.slice(4), 'ub-nt-icon') : ui.appImg('settings', 'ub-nt-icon');
            const ago = Math.round((Date.now() - n.time) / 60000);
            return '<div class="ub-dm-notif" data-i="' + i + '"><div class="ub-nt-head">' + icon + '<span class="ub-nt-app">' + esc(n.app || '系统') + '</span><span class="ub-nt-time">' + (ago < 1 ? '现在' : ago < 60 ? ago + ' 分钟前' : fmtDate(new Date(n.time), 'HH:mm')) + '</span><button class="ub-nt-x">' + ui.ic('window-close') + '</button></div>' +
              '<div class="ub-nt-title">' + esc(n.title) + '</div>' + (n.body ? '<div class="ub-nt-body">' + esc(n.body) + '</div>' : '') + '</div>';
          }).join('');
        }
        q('.ub-dm-clear', el).disabled = !ns.length;
        qa('.ub-dm-notif', list).forEach(d => {
          const n = ns[+d.getAttribute('data-i')];
          q('.ub-nt-x', d).addEventListener('click', e => { e.stopPropagation(); S.notifs = S.notifs.filter(x => x !== n); S.emit('notifs'); });
          d.addEventListener('click', () => { closePop(); S.notifs = S.notifs.filter(x => x !== n); S.emit('notifs'); n.action && n.action(); });
        });
      }
      paintNotifs();
      const offN = S.on('notifs', paintNotifs);
      function paintWorld() {
        const w = q('.ub-dm-world', el);
        const zones = S.set.worldClocks || [];
        if (!zones.length) { w.innerHTML = '<div class="ub-dm-card-t">添加世界时钟…</div>'; return; }
        w.innerHTML = '<div class="ub-dm-card-t">世界时钟</div>' + zones.map(z => '<div class="ub-dm-wc"><span class="city">' + esc(TZ_NAMES[z] || z) + '</span><span class="off">' + esc(tzOffset(z)) + '</span><span class="tm">' + tzTime(z, S.set.h24) + '</span></div>').join('');
      }
      paintWorld();
      q('.ub-dm-world', el).addEventListener('click', () => { closePop(); S.launch('clocks', { page: 'world' }); });
      const wx = q('.ub-dm-weather', el);
      const hr = now.getHours();
      const fc = [['weather-clear', 13], ['weather-few-clouds', 12], ['weather-few-clouds', 11], ['weather-overcast', 9], ['weather-clear-night', 7]];
      wx.innerHTML = '<div class="ub-dm-card-t">天气<span class="loc">' + esc(S.set.weatherCity) + '</span></div><div class="ub-dm-fc">' +
        fc.map((f, i) => { const hh = (hr + i + 1) % 24, night = hh < 6 || hh >= 18; return '<div class="fc"><span class="t">' + hh + ':00</span>' + ui.ic(night ? (f[0] === 'weather-overcast' ? f[0] : 'weather-clear-night') : f[0]) + '<span class="d">' + f[1] + '°</span></div>'; }).join('') + '</div>';
      rec.onClose = () => offN();
    }
    clockBtn.addEventListener('click', openCalendar);
    P.openCalendar = openCalendar;

    /* ================= 输入法 ================= */
    let ime = 'zh';
    imeBtn.addEventListener('click', () => {
      const r = popup(imeBtn, h('<div class="ub-shpop-menu"></div>'), 'right');
      if (!r) return;
      const el = r.el;
      el.innerHTML = '<div class="ub-shmenu-in">' +
        '<button class="ub-shitem" data-v="zh"><span class="ub-shcheck">' + (ime === 'zh' ? '●' : '') + '</span>汉语</button>' +
        '<button class="ub-shitem" data-v="pinyin"><span class="ub-shcheck">' + (ime === 'pinyin' ? '●' : '') + '</span>中文（智能拼音）</button>' +
        '<div class="ub-shsep"></div><button class="ub-shitem" data-v="layout">显示键盘布局</button></div>';
      qa('.ub-shitem', el).forEach(b => b.addEventListener('click', () => {
        const v = b.getAttribute('data-v');
        closePop();
        if (v === 'layout') { S.launch('settings', { page: 'keyboard' }); return; }
        ime = v; q('.ub-ime-text', panel).textContent = v === 'zh' ? 'zh' : '拼';
      }));
    });

    /* ================= 快速设置 ================= */
    function openQS() {
      const el = h('<div class="ub-qs"></div>');
      const rec = popup(stBtn, el, 'right');
      if (!rec) return;
      let sub = null; // 当前展开的子菜单
      function render() {
        const pm = { performance: '性能', balanced: '平衡', 'power-saver': '节能' }[S.set.power];
        const btOn = S.set.bt && !S.set.airplane;
        const btDev = Object.keys(S.set.btDevices || {}).find(k => S.set.btDevices[k]);
        const tog = (k, icon, title, subt, on, arrow) =>
          '<div class="ub-qt' + (on ? ' on' : '') + (arrow ? ' menu' : '') + (sub === k ? ' open' : '') + '" data-k="' + k + '"><button class="ub-qt-main">' + ui.ic(icon) + '<span class="ub-qt-text"><span class="ub-qt-title">' + title + '</span>' + (subt ? '<span class="ub-qt-sub">' + esc(subt) + '</span>' : '') + '</span></button>' +
          (arrow ? '<button class="ub-qt-arrow">' + ui.ic('go-next') + '</button>' : '') + '</div>';
        let html = '<div class="ub-qs-top">' +
          '<button class="ub-qs-pill" data-a="power-settings">' + ui.ic('battery-level-90-charging') + '<span>92%</span></button><span class="flex"></span>' +
          '<button class="ub-qs-circle" data-a="shot" title="截图">' + ui.ic('camera-photo') + '</button>' +
          '<button class="ub-qs-circle" data-a="settings" title="设置">' + ui.ic('emblem-system') + '</button>' +
          '<button class="ub-qs-circle" data-a="lock" title="锁定屏幕">' + ui.ic('system-lock-screen') + '</button>' +
          '<button class="ub-qs-circle' + (sub === 'power' ? ' open' : '') + '" data-a="power" title="关机/注销">' + ui.ic('system-shutdown') + '</button></div>';
        if (sub === 'power') html += powerSub();
        html += '<div class="ub-qs-slider" data-s="vol"><button class="ub-qs-sicon" data-a="mute">' + ui.ic(volIcon()) + '</button>' + ui.sliderHtml(S.set.mute ? 0 : S.set.volume) + '<button class="ub-qs-sarrow' + (sub === 'out' ? ' open' : '') + '" data-a="out">' + ui.ic('go-next') + '</button></div>';
        if (sub === 'out') html += subMenu('audio-speakers', '声音输出', null, [['扬声器 - 内置音频', true], ['HDMI / DisplayPort - 内置音频', false]], '声音设置', 'sound');
        html += '<div class="ub-qs-slider" data-s="bri"><span class="ub-qs-sicon">' + ui.ic('display-brightness') + '</span>' + ui.sliderHtml(S.set.brightness) + '<span class="ub-qs-sgap"></span></div>';
        html += '<div class="ub-qs-grid">';
        const rows = [
          [tog('wifi', S.set.airplane || !S.set.wifi ? 'network-wireless-offline' : 'network-wireless-signal-excellent', 'Wi-Fi', S.set.wifi && !S.set.airplane ? S.set.wifiNet : '', S.set.wifi && !S.set.airplane, true),
           tog('bt', btOn ? 'bluetooth-active' : 'bluetooth-disabled', '蓝牙', btOn && btDev ? btDev : '', btOn, true)],
          [tog('power', 'power-profile-' + S.set.power, '电源模式', pm, S.set.power !== 'balanced', true),
           tog('night', 'night-light', '夜灯', '', S.set.night, false)],
          [tog('dark', 'ub-dark-mode', '深色风格', '', S.set.dark, false),
           tog('airplane', 'airplane-mode', '飞行模式', '', S.set.airplane, false)]
        ];
        rows.forEach(r => {
          html += r.join('');
          const k = r.map(x => /data-k="([^"]+)"/.exec(x)[1]).find(x => x === sub);
          if (k) html += toggleSub(k);
        });
        html += '</div>';
        el.innerHTML = html;
        bind();
      }
      function subMenu(icon, title, sw, items, foot, page, kind) {
        return '<div class="ub-qs-sub" data-kind="' + (kind || '') + '"><div class="ub-qs-sub-head"><span class="ub-qs-sub-ic">' + ui.ic(icon) + '</span><span class="ub-qs-sub-title">' + title + '</span>' + (sw != null ? ui.switchHtml(sw, 'data-sw="' + kind + '"') : '') + '</div>' +
          '<div class="ub-qs-sub-items">' + items.map((it, i) => '<button class="ub-shitem" data-i="' + i + '">' + (it[2] ? ui.ic(it[2]) : '') + '<span class="lbl">' + esc(it[0]) + '</span>' + (it[1] ? ui.ic('object-select', 'chk') : '') + '</button>').join('') + '</div>' +
          (foot ? '<div class="ub-shsep"></div><button class="ub-shitem ub-qs-foot" data-page="' + page + '">' + foot + '</button>' : '') + '</div>';
      }
      function toggleSub(k) {
        if (k === 'wifi') {
          const nets = [[S.set.wifiNet, true, 'network-wireless-signal-excellent'], ['ChinaNet-7F2A', false, 'network-wireless-signal-good'], ['CMCC-家里', false, 'network-wireless-signal-ok'], ['TP-LINK_5G_88', false, 'network-wireless-signal-weak']];
          return subMenu('network-wireless-signal-excellent', 'Wi-Fi', S.set.wifi && !S.set.airplane, S.set.wifi && !S.set.airplane ? nets : [], '所有网络', 'wifi', 'wifi');
        }
        if (k === 'bt') {
          const devs = Object.keys(S.set.btDevices || {}).map(n => [n, !!S.set.btDevices[n], /耳机/.test(n) ? 'audio-headphones' : 'input-mouse']);
          return subMenu('bluetooth-active', '蓝牙', S.set.bt && !S.set.airplane, S.set.bt && !S.set.airplane ? devs : [], '蓝牙设置', 'bluetooth', 'bt');
        }
        if (k === 'power') return subMenu('power-profile-balanced', '电源模式', null, [['性能', S.set.power === 'performance', 'power-profile-performance'], ['平衡', S.set.power === 'balanced', 'power-profile-balanced'], ['节能', S.set.power === 'power-saver', 'power-profile-power-saver']], '电源设置', 'power', 'power');
        return '';
      }
      function powerSub() {
        return '<div class="ub-qs-sub" data-kind="session"><div class="ub-qs-sub-head"><span class="ub-qs-sub-ic">' + ui.ic('system-shutdown') + '</span><span class="ub-qs-sub-title">关机</span></div>' +
          '<div class="ub-qs-sub-items">' +
          '<button class="ub-shitem" data-p="suspend"><span class="lbl">挂起</span></button>' +
          '<button class="ub-shitem" data-p="restart"><span class="lbl">重启…</span></button>' +
          '<button class="ub-shitem" data-p="off"><span class="lbl">关机…</span></button>' +
          '<div class="ub-shsep"></div>' +
          '<button class="ub-shitem" data-p="logout"><span class="lbl">注销…</span></button>' +
          '<button class="ub-shitem" data-p="switch"><span class="lbl">切换用户…</span></button></div></div>';
      }
      function bind() {
        qa('[data-a]', el).forEach(b => b.addEventListener('click', e => {
          e.stopPropagation();
          const a = b.getAttribute('data-a');
          if (a === 'shot') { closePop(); setTimeout(() => S.screenshot('ui'), 250); }
          else if (a === 'settings') { closePop(); S.launch('settings'); }
          else if (a === 'power-settings') { closePop(); S.launch('settings', { page: 'power' }); }
          else if (a === 'lock') { closePop(); NS.screens.lock(S); }
          else if (a === 'power') { sub = sub === 'power' ? null : 'power'; render(); }
          else if (a === 'out') { sub = sub === 'out' ? null : 'out'; render(); }
          else if (a === 'mute') { S.setOpt('mute', !S.set.mute); render(); }
        }));
        qa('.ub-qt', el).forEach(t => {
          const k = t.getAttribute('data-k');
          q('.ub-qt-main', t).addEventListener('click', e => { e.stopPropagation(); toggle(k); render(); });
          const ar = q('.ub-qt-arrow', t);
          if (ar) ar.addEventListener('click', e => { e.stopPropagation(); sub = sub === k ? null : k; render(); });
        });
        qa('.ub-qs-sub', el).forEach(sb => {
          const kind = sb.getAttribute('data-kind');
          qa('.ub-shitem[data-i]', sb).forEach(b => b.addEventListener('click', e => {
            e.stopPropagation();
            const i = +b.getAttribute('data-i');
            if (kind === 'power') S.setOpt('power', ['performance', 'balanced', 'power-saver'][i]);
            else if (kind === 'wifi') { const lbl = q('.lbl', b).textContent; S.setOpt('wifiNet', lbl); }
            else if (kind === 'bt') { const lbl = q('.lbl', b).textContent; const d = Object.assign({}, S.set.btDevices); d[lbl] = !d[lbl]; S.setOpt('btDevices', d); }
            render();
          }));
          qa('.ub-shitem[data-p]', sb).forEach(b => b.addEventListener('click', e => {
            e.stopPropagation(); closePop();
            const p = b.getAttribute('data-p');
            if (p === 'suspend') NS.screens.suspend(S);
            else if (p === 'switch') NS.screens.lock(S, { switchUser: true });
            else NS.screens.endSessionDialog(S, p);
          }));
          const foot = q('.ub-qs-foot', sb);
          if (foot) foot.addEventListener('click', e => { e.stopPropagation(); closePop(); S.launch('settings', { page: foot.getAttribute('data-page') }); });
          const sw = q('.ub-switch', sb);
          if (sw) ui.bindSwitch(sw, on => { if (kind === 'wifi') S.setOpt({ wifi: on, airplane: on ? false : S.set.airplane }); if (kind === 'bt') S.setOpt('bt', on); render(); });
        });
        const vs = q('[data-s="vol"] .ub-scale', el), bs = q('[data-s="bri"] .ub-scale', el);
        /* 拖动中：音量即时生效、图标只在档位变化时换；亮度直接改遮罩；都在松手时才写存储 */
        let volIc = volIcon();
        ui.slider(vs, { value: S.set.mute ? 0 : S.set.volume, onInput: v => { S.set.volume = v; S.set.mute = false; const ic = volIcon(); if (ic !== volIc) { volIc = ic; q('[data-s="vol"] .ub-qs-sicon', el).innerHTML = ui.ic(ic); } S.emit('set:volume', v); }, onChange: v => S.setOpt({ volume: v, mute: false }) });
        ui.slider(bs, { value: S.set.brightness, onInput: v => { S.set.brightness = Math.max(.05, v); S.applyFilters(); }, onChange: v => S.setOpt('brightness', Math.max(.05, v)) });
      }
      function toggle(k) {
        if (k === 'wifi') S.setOpt({ wifi: !(S.set.wifi && !S.set.airplane), airplane: false });
        else if (k === 'bt') S.setOpt('bt', !S.set.bt);
        else if (k === 'power') S.setOpt('power', S.set.power === 'balanced' ? 'power-saver' : 'balanced');
        else if (k === 'night') S.setOpt('night', !S.set.night);
        else if (k === 'dark') S.setOpt('dark', !S.set.dark);
        else if (k === 'airplane') S.setOpt('airplane', !S.set.airplane);
      }
      render();
      const offs = ['dark', 'night', 'wifi', 'bt', 'airplane', 'power'].map(k => S.on('set:' + k, () => render()));
      rec.onClose = () => offs.forEach(f => f());
    }
    stBtn.addEventListener('click', openQS);
    P.openQS = openQS;
  };
})();
