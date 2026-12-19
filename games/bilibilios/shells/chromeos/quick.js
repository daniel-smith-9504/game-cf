/* ===========================================================
   ChromeOS · quick.js —— 气泡管理（启动器/快速设置/日历通知互斥）+ 快速设置
   磁贴：网络、蓝牙、通知（勿扰）、夜灯、深色主题、投放、无障碍、屏幕截图、锁定；音量/亮度滑块；
   底部：退出、关机菜单、锁定、设置。网络/蓝牙/投放/无障碍有二级页面。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  const NETS = [{ n: 'BiliBiliOS-5G', s: 3, lock: true }, { n: 'Chromebook-Lab', s: 3, lock: true }, { n: '咖啡馆免费 Wi-Fi', s: 2, lock: false }, { n: 'TP-LINK_8A2F', s: 2, lock: true }, { n: 'ChinaNet-xk7Q', s: 1, lock: true }];
  const BT = [{ id: 'k-mouse', n: 'Logi 无线鼠标', i: 'mouse' }, { id: 'buds', n: '降噪耳机 Pro', i: 'headphones' }, { id: 'kb', n: '蓝牙键盘 K380', i: 'keyboard' }, { id: 'spk', n: '客厅音箱', i: 'speaker' }];
  const CASTS = [{ n: '客厅电视', i: 'tv' }, { n: '会议室投影', i: 'cast' }];
  NS.NETS = NETS; NS.BT = BT;

  NS.quick = { init(S) {
    /* ---------- 气泡管理 ---------- */
    const bubbles = {};
    let openName = null;
    S.registerBubble = (name, b) => { bubbles[name] = b; };
    S.bubbleOpen = () => openName;
    S.closeBubbles = () => { if (openName) { const b = bubbles[openName]; openName = null; b.close(); S.emit('bubble', null); } };
    S.toggleBubble = name => {
      if (!S.session || S.locked) return;
      if (openName === name) { S.closeBubbles(); return; }
      S.closeBubbles(); S.overviewClose(true);
      openName = name; bubbles[name].open(); S.emit('bubble', name);
    };
    S.ctx.listen(document, 'pointerdown', e => {
      if (!openName) return;
      const b = bubbles[openName];
      if (b.el.contains(e.target) || e.target.closest('.cr-menu,.cr-scrim') || (b.anchor && b.anchor().contains(e.target))) return;
      S.closeBubbles();
    }, true);
    S.ctx.listen(window, 'keydown', e => { if (e.key === 'Escape' && openName && !q('.cr-scrim', S.root)) { S.closeBubbles(); } });
    S.placeBubble = function (el, side) {
      const p = S.set.shelfPos, gap = 8, sh = 48;
      el.style.left = el.style.right = el.style.top = el.style.bottom = '';
      if (p === 'bottom') { el.style.bottom = (sh + gap) + 'px'; el.style[side] = gap + 'px'; }
      else { el.style.bottom = gap + 'px'; el.style[p] = (sh + gap) + 'px'; if (side === 'left') { el.style.top = gap + 'px'; el.style.bottom = ''; } }
    };

    /* ---------- 快速设置 ---------- */
    const el = h('<div class="cr-bubble cr-qs"></div>');
    S.layer.appendChild(el);
    let page = 'main', sliders = [];
    S.registerBubble('quick', { el, open: () => { page = 'main'; render(); S.placeBubble(el, 'right'); el.classList.add('on'); }, close: () => el.classList.remove('on'), anchor: () => q('.sh-status', S.shelfEl) });

    function tile(id, icon, label, sub, on, more) {
      return '<div class="qs-tile' + (on ? ' on' : '') + (more ? ' more' : '') + '" data-t="' + id + '"><button class="qt-main">' + ic(icon) + '<span class="qt-tx"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span></button>' +
        (more ? '<button class="qt-more" data-more="' + id + '" title="' + esc(label) + '设置">' + ic('chevron_right') + '</button>' : '') + '</div>';
    }
    function main() {
      const s = S.set, a = s.a11y;
      const net = s.airplane ? '飞行模式' : !s.wifi ? '已关闭' : s.wifiNet || '未连接';
      const btOn = s.bt && !s.airplane, btc = BT.filter(d => s.btDevices[d.id]);
      return '<div class="qs-top"><div class="qs-bat">' + ic(S.batteryIcon()) + '<span>' + esc(S.batteryText()) + '</span></div><span class="sp"></span>' +
        '<button class="qs-ib" data-a="signout" title="退出">' + ic('logout') + '</button>' +
        '<button class="qs-ib" data-a="power" title="关机、重启">' + ic('power_settings_new') + '</button>' +
        '<button class="qs-ib" data-a="lock" title="锁定">' + ic('lock') + '</button>' +
        '<button class="qs-ib" data-a="settings" title="设置">' + ic('settings') + '</button></div>' +
        '<div class="qs-grid">' +
        tile('net', s.wifi && !s.airplane ? 'wifi' : 'wifi_off', '网络', net, s.wifi && !s.airplane, true) +
        tile('bt', btOn ? (btc.length ? 'bluetooth_connected' : 'bluetooth') : 'bluetooth_disabled', '蓝牙', !btOn ? '已关闭' : btc.length ? btc[0].n : '已开启', btOn, true) +
        tile('dnd', s.dnd ? 'notifications_off' : 'notifications', '通知', s.dnd ? '勿扰模式' : '开启', s.dnd, false) +
        tile('night', 'nightlight', '夜灯', s.night ? '开启' : '关闭', s.night, false) +
        tile('dark', 'dark_mode', '深色主题', s.theme === 'auto' ? '自动' : S.dark ? '开启' : '关闭', S.dark, false) +
        tile('cast', S.casting ? 'cast_connected' : 'cast', '投放屏幕', S.casting ? '正在投放到' + S.casting : '可用设备 ' + CASTS.length + ' 台', !!S.casting, true) +
        tile('a11y', 'accessibility_new', '无障碍', a11yOn(a) ? '已开启 ' + a11yOn(a) + ' 项' : '关闭', !!a11yOn(a), true) +
        tile('capture', 'screenshot_region', '屏幕截图', '截取全屏、区域或窗口', false, false) +
        tile('airplane', 'flight', '飞行模式', s.airplane ? '开启' : '关闭', s.airplane, false) +
        tile('lockt', 'lock', '锁定', '锁定屏幕', false, false) +
        '</div>' +
        '<div class="qs-sl"><div class="cr-slider big" data-s="vol"><span class="sl-ic" role="button" tabindex="0" data-a="mute" title="静音">' + ic(s.muted || !s.volume ? 'volume_off' : s.volume < 40 ? 'volume_down' : 'volume_up') + '</span></div><button class="qs-ib sm" data-more="audio" title="音频设置">' + ic('tune') + '</button></div>' +
        '<div class="qs-sl"><div class="cr-slider big" data-s="bri"><span class="sl-ic">' + ic('light_mode') + '</span></div><button class="qs-ib sm" data-a="display" title="显示设置">' + ic('chevron_right') + '</button></div>' +
        '<div class="qs-foot"><span>' + esc(OSSim.u.fmtDate(new Date(), 'M月D日 dddd')) + '</span><span class="sp"></span><span class="dim">ChromeOS 版本 ' + esc(s.version) + '</span></div>';
    }
    const a11yOn = a => Object.keys(a).filter(k => a[k] && k !== 'magnifier').length;   // 放大镜已去掉，老存档里的值不算
    function sub(title, body, toggle) {
      return '<div class="qs-sub-h"><button class="qs-ib" data-a="back" title="返回">' + ic('arrow_back') + '</button><b>' + esc(title) + '</b><span class="sp"></span>' + (toggle != null ? NS.ui.sw(toggle, 'data-a="subtoggle"') : '') + '</div><div class="qs-sub-b">' + body + '</div>';
    }
    function pageNet() {
      const s = S.set;
      if (s.airplane) return sub('网络', '<div class="qs-empty">' + ic('flight') + '飞行模式已开启<button class="cr-btn tonal" data-a="noair">关闭飞行模式</button></div>');
      return sub('网络', !s.wifi ? '<div class="qs-empty">' + ic('wifi_off') + 'Wi-Fi 已关闭</div>' :
        '<div class="qs-sec">Wi-Fi</div>' + NETS.map(n => '<div class="qs-row' + (s.wifiNet === n.n ? ' on' : '') + '" data-net="' + esc(n.n) + '">' + ic(['network_wifi_1_bar', 'network_wifi_2_bar', 'network_wifi_3_bar', 'wifi'][n.s]) + '<span class="l"><b>' + esc(n.n) + '</b>' + (s.wifiNet === n.n ? '<small>已连接</small>' : n.lock ? '<small>已加密</small>' : '') + '</span>' + (n.lock ? ic('lock', 'sm') : '') + '</div>').join('') +
        '<button class="cr-btn text qs-link" data-a="netsettings">' + ic('settings') + '网络设置</button>', s.wifi);
    }
    function pageBt() {
      const s = S.set;
      return sub('蓝牙', !s.bt ? '<div class="qs-empty">' + ic('bluetooth_disabled') + '蓝牙已关闭</div>' :
        '<div class="qs-sec">设备</div>' + BT.map(d => '<div class="qs-row' + (s.btDevices[d.id] ? ' on' : '') + '" data-bt="' + d.id + '">' + ic(d.i) + '<span class="l"><b>' + esc(d.n) + '</b><small>' + (s.btDevices[d.id] ? '已连接' : '未连接 · 点按即可连接') + '</small></span></div>').join('') +
        '<button class="cr-btn text qs-link" data-a="btsettings">' + ic('settings') + '蓝牙设置</button>', s.bt);
    }
    function pageCast() {
      return sub('投放屏幕', CASTS.map(c => '<div class="qs-row' + (S.casting === c.n ? ' on' : '') + '" data-cast="' + esc(c.n) + '">' + ic(c.i) + '<span class="l"><b>' + esc(c.n) + '</b><small>' + (S.casting === c.n ? '正在投放整个屏幕 · 点按即可停止' : '可用') + '</small></span></div>').join(''));
    }
    function pageA11y() {
      const a = S.set.a11y;
      const rows = [['vox', 'record_voice_over', 'ChromeVox（语音反馈）'], ['contrast', 'contrast', '高对比度模式'], ['cursor', 'arrow_selector_tool', '大号鼠标光标'], ['mono', 'palette', '灰度显示'], ['bigText', 'text_fields', '大号文字'], ['reduceMotion', 'animation', '减少动画']];
      return sub('无障碍', rows.map(r => '<div class="qs-row chk" data-a11y="' + r[0] + '">' + ic(r[1]) + '<span class="l"><b>' + esc(r[2]) + '</b></span>' + (a[r[0]] ? ic('check', 'ok') : '') + '</div>').join('') +
        '<button class="cr-btn text qs-link" data-a="a11ysettings">' + ic('settings') + '无障碍设置</button>');
    }
    function pageAudio() {
      return sub('音频设置', '<div class="qs-sec">输出</div>' + ['内置扬声器', '降噪耳机 Pro'].filter((n, i) => i === 0 || S.set.btDevices.buds).map((n, i) => '<div class="qs-row' + ((S.set.audioOut || 0) === i ? ' on' : '') + '" data-out="' + i + '">' + ic(i ? 'headphones' : 'speaker') + '<span class="l"><b>' + n + '</b></span>' + ((S.set.audioOut || 0) === i ? ic('check', 'ok') : '') + '</div>').join('') +
        '<div class="qs-sec">输入</div><div class="qs-row on">' + ic('mic') + '<span class="l"><b>内置麦克风</b></span>' + ic('check', 'ok') + '</div>');
    }
    function render() {
      sliders = [];
      el.innerHTML = '<div class="qs-in">' + ({ main, net: pageNet, bt: pageBt, cast: pageCast, a11y: pageA11y, audio: pageAudio }[page] || main)() + '</div>';
      el.classList.toggle('subpage', page !== 'main');
      const vol = q('[data-s="vol"]', el), bri = q('[data-s="bri"]', el);
      if (vol) sliders.push(NS.ui.slider(vol, { value: S.set.muted ? 0 : S.set.volume, onInput: v => { S.set.volume = v; S.set.muted = v === 0; S.save(); S.emit('set', 'volume'); const mi = q('[data-a="mute"]', el), nm = !v ? 'volume_off' : v < 40 ? 'volume_down' : 'volume_up'; if (mi._ic !== nm) { mi._ic = nm; mi.innerHTML = ic(nm); } }, onChange: () => S.sound('volume') }));   // 图标没变就不重建（拖动中每次重建，触屏手指下的节点被换掉，后续触摸事件就丢了）
      if (bri) sliders.push(NS.ui.slider(bri, { value: S.set.brightness, min: 5, onInput: v => { S.set.brightness = v; S.save(); S.applyFx(); } }));
    }
    S.refreshQuick = () => { if (el.classList.contains('on')) render(); };
    S.on('set', () => { if (el.classList.contains('on') && !q('.cr-slider.drag', el)) render(); });
    S.on('theme', S.refreshQuick);

    function toggleTile(t) {
      const s = S.set;
      if (t === 'net') { if (s.airplane) S.setKey('airplane', false); else S.setKey('wifi', !s.wifi); if (s.wifi && !s.wifiNet) S.setKey('wifiNet', NETS[0].n); }
      else if (t === 'bt') S.setKey('bt', !s.bt);
      else if (t === 'dnd') S.setKey('dnd', !s.dnd);
      else if (t === 'night') S.setKey('night', !s.night);
      else if (t === 'dark') S.setKey('theme', S.dark ? 'light' : 'dark');
      else if (t === 'cast') { if (S.casting) S.stopCast(); else { page = 'cast'; render(); } return; }
      else if (t === 'a11y') { page = 'a11y'; render(); return; }
      else if (t === 'capture') { S.closeBubbles(); setTimeout(() => S.capture.start(), 120); return; }
      else if (t === 'airplane') S.setKey('airplane', !s.airplane);
      else if (t === 'lockt') { S.closeBubbles(); S.lock(); return; }
      render();
    }
    S.startCast = function (n) {
      S.casting = n; S.paintTray();
      S.desktop.classList.add('cr-casting');
      S.notify({ tag: 'cast', app: '投放', icon: 'cast_connected', title: '正在投放到“' + n + '”', body: '整个屏幕正在投放。', persistent: true, actions: [{ label: '停止', fn: () => S.stopCast() }] });
    };
    S.stopCast = function () {
      if (!S.casting) return; const n = S.casting; S.casting = null; S.paintTray(); S.desktop.classList.remove('cr-casting');
      const x = S.notifs.find(m => m.tag === 'cast'); if (x) S.dismiss(x.id);
      S.toast('已停止投放到“' + n + '”'); S.refreshQuick();
    };

    el.addEventListener('click', e => {
      const more = e.target.closest('[data-more]');
      if (more) { page = more.getAttribute('data-more'); render(); return; }
      const t = e.target.closest('.qs-tile .qt-main');
      if (t) { toggleTile(t.closest('.qs-tile').getAttribute('data-t')); return; }
      const net = e.target.closest('[data-net]');
      if (net) {
        const n = NETS.find(x => x.n === net.getAttribute('data-net'));
        if (S.set.wifiNet === n.n) { S.launch('settings', { page: 'network' }); return; }
        if (n.lock && S.set.knownNets.indexOf(n.n) < 0) { S.closeBubbles(); S.joinWifi(n); return; }
        S.setKey('wifiNet', n.n); S.toast('已连接到“' + n.n + '”', { icon: 'wifi' }); return;
      }
      const bt = e.target.closest('[data-bt]');
      if (bt) { const id = bt.getAttribute('data-bt'), d = Object.assign({}, S.set.btDevices); d[id] = !d[id]; S.setKey('btDevices', d); S.toast((d[id] ? '已连接：' : '已断开：') + BT.find(x => x.id === id).n, { icon: 'bluetooth' }); return; }
      const c = e.target.closest('[data-cast]');
      if (c) { const n = c.getAttribute('data-cast'); if (S.casting === n) S.stopCast(); else { S.startCast(n); S.closeBubbles(); } return; }
      const a1 = e.target.closest('[data-a11y]');
      if (a1) { const k = a1.getAttribute('data-a11y'), a = Object.assign({}, S.set.a11y); a[k] = !a[k]; S.setKey('a11y', a); render(); return; }
      const out = e.target.closest('[data-out]');
      if (out) { S.setKey('audioOut', +out.getAttribute('data-out')); render(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.getAttribute('data-a');
      if (a === 'back') { page = 'main'; render(); }
      else if (a === 'subtoggle') { /* 由 change 处理 */ }
      else if (a === 'noair') { S.setKey('airplane', false); }
      else if (a === 'signout') { S.closeBubbles(); S.signOut(); }
      else if (a === 'lock') { S.closeBubbles(); S.lock(); }
      else if (a === 'settings') S.launch('settings');
      else if (a === 'display') S.launch('settings', { page: 'device' });
      else if (a === 'netsettings') S.launch('settings', { page: 'network' });
      else if (a === 'btsettings') S.launch('settings', { page: 'bluetooth' });
      else if (a === 'a11ysettings') S.launch('settings', { page: 'a11y' });
      else if (a === 'mute') { S.setKey('muted', !S.set.muted); if (!S.set.muted && !S.set.volume) S.setKey('volume', 40); render(); }
      else if (a === 'power') NS.ui.menu([
        { label: '关机', icon: 'power_settings_new', action: () => S.power('off') },
        { label: '重启', icon: 'restart_alt', action: () => S.power('restart') },
        { label: '退出', icon: 'logout', action: () => S.signOut() },
        { label: '锁定', icon: 'lock', action: () => S.lock() },
        { label: '睡眠', icon: 'bedtime', action: () => S.sleep && S.sleep() }
      ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
    });
    el.addEventListener('change', e => {
      if (!e.target.closest('[data-a="subtoggle"]')) return;
      const on = e.target.checked;
      if (page === 'net') S.setKey('wifi', on); else if (page === 'bt') S.setKey('bt', on);
      render();
    });
    void CASTS;
  } };
})();
