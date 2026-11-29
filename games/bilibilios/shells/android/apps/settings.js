/* ===========================================================
   Android · 设置（第 1 部分：框架、首页、搜索、网络、设备、应用、通知、电池、存储、声音、显示）
   第 2 部分在 settings2.js（壁纸和样式、无障碍、安全、位置、系统、关于等）
   原则：每个可点的条目、开关都有真实效果；纯信息条目不可点按
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, clamp } = OSSim.u;

  const TOP = [
    { id: 'network', title: '网络和互联网', sub: S => S.airplane ? '飞行模式' : (S.wifi ? 'WLAN、' : '') + '移动网络、热点', icon: 'wifi', color: '#3b78e7' },
    { id: 'devices', title: '已连接的设备', sub: S => S.bt ? (S.btDevice ? '已连接到 ' + S.btDevice : '蓝牙已开启') : '蓝牙、配对', icon: 'devices', color: '#2e9c6a' },
    { id: 'apps', title: '应用', sub: () => '近期使用的应用、卸载应用', icon: 'apps', color: '#e8833a' },
    { id: 'notifications', title: '通知', sub: S => S.dnd ? '勿扰模式已开启' : '通知历史记录、应用通知', icon: 'notifications', color: '#d9961a' },
    { id: 'battery', title: '电池', sub: (S, sys) => Math.round(sys.batt.level * 100) + '%' + (sys.batt.charging ? ' - 正在充电' : ' - 预计还可使用 ' + Math.max(1, Math.round(sys.batt.level * 26)) + ' 小时'), icon: 'battery_full', color: '#2f9e57' },
    { id: 'storage', title: '存储', sub: () => '图片、视频、音频和文档', icon: 'pie_chart', color: '#8d5cd6' },
    { id: 'sound', title: '提示音和振动', sub: () => '音量、铃声、勿扰模式', icon: 'volume_up', color: '#1f9aa5' },
    { id: 'display', title: '显示', sub: S => (S.dark ? '深色主题已开启、' : '') + '字体大小、亮度', icon: 'brightness_medium', color: '#e06c2e' },
    { id: 'wallpaper', title: '壁纸和样式', sub: () => '颜色、主题图标、应用网格', icon: 'palette', color: '#c2508a' },
    { id: 'accessibility', title: '无障碍', sub: () => '颜色反转、移除动画、文字大小', icon: 'accessibility_new', color: '#4a6fe3' },
    { id: 'security', title: '安全和隐私', sub: S => S.lockType === 'pin' && S.pin ? '屏幕锁定：PIN 码' : '设备锁定、系统更新', icon: 'security', color: '#2f9e57' },
    { id: 'location', title: '位置信息', sub: S => S.location ? '已开启' : '已关闭', icon: 'location_on', color: '#2d8fd5' },
    { id: 'emergency', title: '安全与紧急情况', sub: () => '紧急 SOS、紧急联系人', icon: 'emergency_home', color: '#d6453d' },
    { id: 'system', title: '系统', sub: () => '手势、时间、重置、关机', icon: 'info', color: '#6b7680' },
    { id: 'about', title: '关于手机', sub: S => S.deviceName, icon: 'smartphone', color: '#3b78e7' }
  ];
  const TONE_OPTS = (sys, kinds) => kinds.map(k => ({ label: sys.sound.TONES[k].name, value: k }));
  const SCALE_STEPS = { fontScale: [[.9, '小'], [1, '默认'], [1.12, '大'], [1.25, '最大']], displayScale: [[.9, '小'], [1, '默认'], [1.1, '大'], [1.2, '最大']] };

  NS.defineApp({
    id: 'settings', name: '设置', py: 'shezhi', icon: 'settings', small: 'settings.f', kw: 'settings shezhi',
    shortcuts: [{ label: '电池', icon: 'battery_full', args: { page: 'battery' } }, { label: 'WLAN', icon: 'wifi', args: { page: 'internet' } }, { label: '壁纸和样式', icon: 'palette', args: { page: 'wallpaper' } }],
    render(view, api, args) {
      const { sys, ui, ic, S } = api;
      const st = api.stack(view);
      const offs = [];
      const onSet = fn => { const off = sys.on('set', fn); offs.push(off); return off; };
      api.on('destroy', () => offs.forEach(f => f()));

      /* ---------- 通用：列表构造 ---------- */
      function list(defs, host) {
        host = host || h('<div class="st-list"></div>');
        const draw = () => {
          host.innerHTML = defs.map((d, i) => {
            if (!d || (d.hidden && d.hidden())) return '';
            if (d.hd) return '<div class="m-sub' + (d.flat ? ' flat' : '') + '">' + esc(d.hd) + '</div>';
            if (d.div) return '<div class="m-div"></div>';
            if (d.html) return typeof d.html === 'function' ? d.html() : d.html;
            if (d.foot) return '<div class="m-foot">' + ic('info', 's20') + '<span>' + esc(d.foot) + '</span></div>';
            const sub = typeof d.sub === 'function' ? d.sub(S, sys) : d.sub;
            const clickable = d.sw || d.go || d.onClick;
            return ui.li({ title: typeof d.title === 'function' ? d.title() : d.title, sub, icon: d.icon, color: d.color, avatar: d.avatar, indent: d.indent && !d.icon && !d.color && !d.avatar, sw: d.sw ? !!d.sw() : null, trail: d.trail, cls: (d.dis && d.dis() ? 'dis' : '') + (clickable ? '' : ' static no-rp'), attrs: ' data-i="' + i + '"' });
          }).join('');
          qa('.m-switch', host).forEach(s => s.addEventListener('click', e => e.preventDefault()));
        };
        draw();
        host.addEventListener('click', e => {
          const row = e.target.closest('.m-li'); if (!row || !host.contains(row)) return;
          const d = defs[+row.dataset.i]; if (!d) return;
          if (d.sw && (!d.go || e.target.closest('.m-switch'))) { d.onSw(!d.sw()); const inp = q('.m-switch input', row); if (inp) inp.checked = !!d.sw(); return; }
          if (d.go) st.push(d.go()); else if (d.onClick) d.onClick(row);
        });
        host._redraw = draw;
        return host;
      }
      function sub(title, defs, opt) {
        opt = opt || {};
        const p = ui.page({ title, large: true, actions: opt.actions, onAction: opt.onAction });
        if (opt.top) p.content.appendChild(typeof opt.top === 'string' ? h(opt.top) : opt.top);
        const l = list(defs);
        p.content.appendChild(l);
        const off = onSet(() => l._redraw());
        p._onPop = () => off();
        p._onResume = () => l._redraw();
        p._list = l;
        return p;
      }
      const set = (k, v) => sys.set(k, v);
      const swOf = k => ({ sw: () => S[k], onSw: v => set(k, v) });
      const appAv = id => '<div class="st-appic">' + api.art.appIcon(id, S.themedIcons) + '</div>';
      function choose(title, options, cur, fn, onPick) {
        api.dialog({ title, options, selected: cur, actions: [{ label: '取消', value: null }], onOpen: d => { if (onPick) d.addEventListener('click', e => { const o = e.target.closest('.d-opt'); if (o) onPick(options[+o.dataset.i].value); }); } }).then(v => { if (v != null) fn(v); });
      }
      const H = { api, sys, ui, ic, S, st, list, sub, set, swOf, appAv, choose, onSet, TOP };

      /* ---------- 首页 ---------- */
      const home = ui.page({ title: '设置', back: false, bar: false, cls: 'st-home' });
      home.content.innerHTML = '<div class="st-top"><div class="m-search st-search rp">' + ic('search') + '<span class="ph">搜索设置</span></div></div>' +
        '<div class="st-card rp"><div class="sc-ic">' + ic('verified', 's20') + '</div><div class="sc-t"><b>保护您的手机</b><span>设置 PIN 码屏幕锁定</span></div>' + ic('chevron_right', 's20') + '</div>';
      const topList = list(TOP.map(t => ({ title: t.title, sub: t.sub, icon: t.icon, color: t.color, go: () => PAGES[t.id]() })));
      home.content.appendChild(topList);
      home.content.appendChild(h('<div class="st-note">BiliBiliOS 界面复刻学习作品 · 与 Google 无关</div>'));
      onSet(() => { topList._redraw(); q('.st-card', home).classList.toggle('hidden', S.lockType === 'pin' && !!S.pin); });
      q('.st-card', home).classList.toggle('hidden', S.lockType === 'pin' && !!S.pin);
      q('.st-search', home).addEventListener('click', () => st.push(searchPage()));
      q('.st-card', home).addEventListener('click', () => st.push(PAGES.screenlock()));
      st.push(home);

      /* ---------- 搜索 ---------- */
      function searchPage() {
        const p = ui.page({ title: '', bar: false, cls: 'st-sp' });
        p.content.innerHTML = '<div class="st-sbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><input placeholder="搜索设置" spellcheck="false"></div><div class="st-res"></div>';
        const inp = q('input', p), res = q('.st-res', p);
        const IDX = TOP.map(t => ({ t: t.title, path: '设置', go: t.id }));
        [['深色主题', '显示', 'display'], ['亮度', '显示', 'display'], ['屏幕超时', '显示', 'display'], ['字体大小', '显示', 'fontsize'], ['显示大小', '显示', 'dispsize'], ['WLAN', '网络和互联网', 'internet'], ['飞行模式', '网络和互联网', 'network'],
          ['热点', '网络和互联网', 'hotspot'], ['蓝牙', '已连接的设备', 'devices'], ['导航模式', '系统 > 手势', 'navmode'], ['三按钮导航', '系统 > 手势', 'navmode'], ['屏幕锁定', '安全和隐私', 'screenlock'], ['PIN 码', '安全和隐私', 'screenlock'],
          ['壁纸', '壁纸和样式', 'wallpaper'], ['主题图标', '壁纸和样式', 'wallpaper'], ['应用网格', '壁纸和样式', 'wallpaper'], ['电池电量百分比', '电池', 'battery'], ['省电模式', '电池', 'battery'], ['音量', '提示音和振动', 'sound'],
          ['铃声', '提示音和振动', 'sound'], ['勿扰模式', '通知', 'notifications'], ['应用通知', '通知', 'appnotif'], ['卸载应用', '应用', 'allapps'], ['恢复出厂设置', '系统 > 重置选项', 'reset'], ['关机', '系统', 'system'], ['重新启动', '系统', 'system'],
          ['Android 版本', '关于手机', 'version'], ['版本号', '关于手机', 'about'], ['开发者选项', '系统', 'dev'], ['日期和时间', '系统', 'datetime'], ['24 小时制', '系统 > 日期和时间', 'datetime'], ['颜色反转', '无障碍', 'coloranim']
        ].forEach(x => IDX.push({ t: x[0], path: x[1], go: x[2] }));
        function draw() {
          const v = inp.value.trim().toLowerCase();
          if (!v) { res.innerHTML = '<div class="st-hint">' + ic('history', 's20') + '<span>试试搜索：深色主题、导航模式、字体大小</span></div>'; return; }
          const m = IDX.filter(x => (PAGES[x.go] && (x.go !== 'dev' || S.devOpts)) && (x.t.toLowerCase().includes(v) || x.path.toLowerCase().includes(v)));
          res.innerHTML = m.length ? m.map(x => ui.li({ title: x.t, sub: x.path, icon: 'settings', attrs: ' data-g="' + x.go + '"' })).join('') : '<div class="st-hint">没有找到“' + esc(inp.value) + '”的结果</div>';
        }
        inp.addEventListener('input', draw);
        res.addEventListener('click', e => { const r = e.target.closest('[data-g]'); if (r && PAGES[r.dataset.g]) st.push(PAGES[r.dataset.g]()); });
        q('[data-x="back"]', p).addEventListener('click', () => st.pop());
        draw(); setTimeout(() => inp.focus(), 350);
        return p;
      }

      /* ---------- 网络 ---------- */
      const PAGES = {};
      const NETS = [['BiliBiliOS-5G', true], ['BiliBiliOS-2.4G', true], ['邻居家的 Wi-Fi', true], ['ChinaNet-Free', false], ['TP-LINK_8A2C', true]];
      PAGES.network = () => sub('网络和互联网', [
        { title: '互联网', sub: () => S.airplane ? '不可用' : S.wifi ? (S.wifiNet || 'BiliBiliOS-5G') : '中国移动 5G', icon: 'wifi', go: PAGES.internet },
        { title: '飞行模式', icon: 'flight', ...swOf('airplane') },
        { title: '热点和网络共享', sub: () => S.hotspot ? 'WLAN 热点已开启' : '已关闭', icon: 'wifi_tethering', go: PAGES.hotspot },
        { title: '省流量模式', sub: () => S.dataSaver ? '已开启 · 状态栏会显示图标' : '已关闭', icon: 'data_saver_on', ...swOf('dataSaver') }
      ]);
      PAGES.hotspot = () => sub('热点和网络共享', [{ title: 'WLAN 热点', sub: () => S.hotspot ? '已开启 · 名称“' + S.deviceName + '”' : '不与其他设备共享互联网连接', ...swOf('hotspot'), indent: true }]);
      PAGES.internet = () => sub('互联网', [
        { title: '中国移动', sub: () => S.airplane ? '飞行模式' : S.wifi ? '已连接 WLAN 时不使用移动数据' : '已连接 · 5G', icon: 'cell' },
        { title: 'WLAN', sw: () => S.wifi && !S.airplane, onSw: v => { if (S.airplane && v) set('airplane', false); set('wifi', v); }, indent: true },
        ...NETS.map(n => ({ title: n[0], sub: () => (S.wifiNet || 'BiliBiliOS-5G') === n[0] ? '已连接' : n[1] ? '已加密 · 点按即可连接' : '开放网络 · 点按即可连接', icon: 'wifi_full', hidden: () => !S.wifi || S.airplane, trail: n[1] ? ic('lock', 's18') : '',
          onClick: () => {
            if ((S.wifiNet || 'BiliBiliOS-5G') === n[0]) { api.dialog({ title: n[0], html: '<div class="fl-info"><div><span>信号强度</span><b>极佳</b></div><div><span>安全性</span><b>' + (n[1] ? 'WPA3' : '无') + '</b></div><div><span>IP 地址</span><b>192.168.1.23</b></div></div>', actions: [{ label: '取消' }, { label: '断开连接', value: 1 }] }).then(v => { if (v) set('wifi', false); }); return; }
            const go = () => { set('wifiNet', n[0]); api.toast('已连接到“' + n[0] + '”'); };
            if (!n[1]) return go();
            api.dialog({ title: n[0], html: '<label class="m-field"><input type="password" placeholder=" "><label>密码（至少 8 位）</label></label>', actions: [{ label: '取消' }, { label: '连接', onClick: d => { if (q('input', d).value.length < 8) { api.toast('密码至少需要 8 位'); return false; } go(); } }] });
          } }))
      ]);
      PAGES.devices = () => sub('已连接的设备', [
        { title: '配对新设备', icon: 'add', onClick: pairNew },
        { hd: '已保存的设备', hidden: () => !(S.btPaired || ['Pixel Buds Pro', '车载蓝牙']).length },
        ...[0, 1, 2, 3, 4, 5].map(i => ({ title: () => (S.btPaired || ['Pixel Buds Pro', '车载蓝牙'])[i], hidden: () => !(S.btPaired || ['Pixel Buds Pro', '车载蓝牙'])[i], icon: 'headphones',
          sub: () => { const n = (S.btPaired || ['Pixel Buds Pro', '车载蓝牙'])[i]; return S.bt && S.btDevice === n ? '已连接 · 点按即可断开' : '点按即可连接'; },
          onClick: () => { const n = (S.btPaired || ['Pixel Buds Pro', '车载蓝牙'])[i]; if (!S.bt) set('bt', true); set('btDevice', S.btDevice === n ? '' : n); api.toast(S.btDevice ? '已连接到“' + n + '”' : '已断开连接'); } })),
        { hd: '连接偏好设置' },
        { title: '蓝牙', sub: () => S.bt ? '已开启 · 对附近设备显示为“' + S.deviceName + '”' : '已关闭', icon: 'bluetooth', sw: () => S.bt, onSw: v => { set('bt', v); if (!v) set('btDevice', ''); } }
      ]);
      function pairNew() {
        if (!S.bt) set('bt', true);
        const paired = S.btPaired || ['Pixel Buds Pro', '车载蓝牙'];
        const near = ['客厅音箱', 'MX 键盘', '运动手环'].filter(n => !paired.includes(n));
        if (!near.length) { api.toast('附近没有可配对的新设备'); return; }
        api.dialog({ title: '配对新设备', options: near.map(n => ({ label: n, value: n })), actions: [{ label: '取消', value: null }] }).then(n => {
          if (!n) return;
          set('btPaired', paired.concat(n)); set('btDevice', n); api.toast('已与“' + n + '”配对');
        });
      }

      /* ---------- 应用 ---------- */
      PAGES.apps = () => {
        const recent = sys.tasks.slice().sort((a, b) => b.ts - a.ts).map(t => t.app).filter(a => a.id !== 'settings').slice(0, 3);
        return sub('应用', [
          { hd: '最近打开的应用', hidden: () => !recent.length },
          ...recent.map(a => ({ title: a.name, sub: '运行中', avatar: appAv(a.icon || a.id), onClick: () => st.push(PAGES.appinfo(a.id)) })),
          { title: () => '查看全部 ' + sys.apps.length + ' 个应用', icon: 'apps', go: PAGES.allapps },
          { title: '应用商店', sub: () => '已从应用商店安装 ' + sys.apps.filter(a => a.store).length + ' 个应用', icon: 'shopping_bag', onClick: () => sys.openApp('store', { args: { tab: 'mine' }, from: null }) }
        ]);
      };
      PAGES.allapps = () => {
        const p = sub('所有应用', []);
        const drawAll = () => {
          p._list.innerHTML = sys.apps.slice().sort((a, b) => (a.py || '').localeCompare(b.py || '')).map(a => ui.li({ title: a.name, sub: a.store ? '应用商店 · 可卸载' : '系统应用', avatar: appAv(a.icon || a.id), attrs: ' data-app="' + esc(a.id) + '"' })).join('');
        };
        p._list.addEventListener('click', e => { const r = e.target.closest('[data-app]'); if (r) st.push(PAGES.appinfo(r.dataset.app)); });
        const off = sys.on('apps', drawAll); const op = p._onPop; p._onPop = () => { off(); op && op(); };
        p._list._redraw = drawAll; drawAll();
        return p;
      };
      PAGES.appinfo = id => {
        const a = sys.app(id) || sys.app('settings');
        const running = () => sys.tasks.some(t => t.app.id === a.id);
        const p = sub('应用信息', [
          { title: '允许通知', sub: () => (S.blockedNotif || []).includes(a.id) ? '已屏蔽此应用的所有通知' : '显示此应用的通知', sw: () => !(S.blockedNotif || []).includes(a.id), onSw: v => set('blockedNotif', v ? (S.blockedNotif || []).filter(x => x !== a.id) : (S.blockedNotif || []).concat(a.id)), icon: 'notifications' },
          { title: '来源', sub: a.store ? '应用商店' : '系统预装', icon: 'storage' },
          { html: '<div class="st-ver">' + (a.store && OSSim.storeApps.get(a.sid) ? '版本 ' + esc(OSSim.storeApps.get(a.sid).version) + ' · ' + esc(OSSim.storeApps.get(a.sid).developer) : '版本 15.0 · 系统应用') + '</div>' }
        ], { top: '<div class="st-ai"><div class="st-ai-ic">' + api.art.appIcon(a.icon || a.id, S.themedIcons) + '</div><div class="st-ai-n">' + esc(a.name) + '</div><div class="st-ai-b"><button class="st-ab rp" data-a="open">' + ic('open_in_new') + '<span>打开</span></button>' +
          '<button class="st-ab rp' + (a.store ? '' : ' dis') + '" data-a="uninst">' + ic('delete') + '<span>卸载</span></button><button class="st-ab rp' + (running() ? '' : ' dis') + '" data-a="stop">' + ic('stop_circle') + '<span>强行停止</span></button></div></div>' });
        q('.st-ai-b', p).addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b || b.classList.contains('dis')) return;
          if (b.dataset.a === 'open') sys.openApp(a.id, { from: null });
          else if (b.dataset.a === 'uninst') sys.uninstall(a.id, () => st.pop());
          else api.dialog({ title: '要强行停止吗？', text: '如果强行停止某个应用，可能会导致其出现异常。', actions: [{ label: '取消' }, { label: '确定', value: 'ok' }] }).then(v => {
            if (v !== 'ok') return;
            const t = sys.tasks.find(x => x.app.id === a.id);
            if (t && a.id !== 'settings') { sys.closeTask(t, false); b.classList.add('dis'); api.toast('已强行停止「' + a.name + '」'); }
            else if (a.id === 'settings') { api.toast('正在重启「设置」'); setTimeout(() => api.close(), 400); }
          });
        });
        return p;
      };

      /* ---------- 通知 ---------- */
      PAGES.notifications = () => sub('通知', [
        { title: '应用通知', sub: () => (S.blockedNotif || []).length ? '已屏蔽 ' + S.blockedNotif.length + ' 个应用' : '所有应用都可以发送通知', icon: 'apps', go: PAGES.appnotif },
        { title: '通知历史记录', sub: () => sys.notifs.length ? '当前 ' + sys.notifs.length + ' 条通知' : '没有通知', icon: 'history', go: () => sub('通知历史记录', sys.notifs.length ? sys.notifs.map(n => ({ title: n.title, sub: (n.text || '') + ' · ' + ui.ago(n.time), avatar: '<div class="nf-ic">' + ic(sys.appSmallIcon(n.app), 's18') + '</div>' })) : [{ html: '<div class="st-empty">' + ic('notifications', 's48') + '<div>没有通知</div></div>' }]) },
        { hd: '隐私' },
        { title: '锁定屏幕上的通知', sub: () => S.lockNotifs ? '显示通知' : '不显示任何通知', ...swOf('lockNotifs'), indent: true },
        { title: '敏感通知', sub: () => S.sensitive === false ? '锁定时只显示“有新消息”' : '在锁定状态下显示通知内容', sw: () => S.sensitive !== false, onSw: v => set('sensitive', v), indent: true },
        { hd: '常规' },
        { title: '勿扰模式', sub: () => S.dnd ? '已开启 · 不弹出通知、不响提示音' : '已关闭', ...swOf('dnd'), indent: true },
        { title: '闪烁通知', sub: '有新通知时闪烁屏幕', sw: () => !!S.flashNotif, onSw: v => set('flashNotif', v), indent: true },
        { title: '在状态栏中隐藏静音通知', sw: () => !!S.hideSilent, onSw: v => set('hideSilent', v), indent: true }
      ]);
      PAGES.appnotif = () => sub('应用通知', sys.apps.slice().sort((a, b) => (a.py || '').localeCompare(b.py || '')).map(a => ({ title: a.name, avatar: appAv(a.icon || a.id), sw: () => !(S.blockedNotif || []).includes(a.id), onSw: v => set('blockedNotif', v ? (S.blockedNotif || []).filter(x => x !== a.id) : (S.blockedNotif || []).concat(a.id)) })));

      /* ---------- 电池 / 存储 ---------- */
      PAGES.battery = () => {
        const lv = Math.round(sys.batt.level * 100);
        const bars = Array.from({ length: 24 }, (_, i) => '<i style="height:' + clamp(100 - i * 1.4 - (i > 16 ? (i - 16) * 3 : 0), 10, 100) + '%"></i>').join('');
        return sub('电池', [
          { html: '<div class="st-bat"><div class="sb-big">' + lv + '<small>%</small></div><div class="sb-sub">' + (sys.batt.charging ? '正在充电' : '预计还可使用 ' + Math.max(1, Math.round(sys.batt.level * 26)) + ' 小时') + '</div><div class="m-linear sb-lin" style="--v:' + sys.batt.level + '"><i></i></div></div>' },
          { html: '<div class="st-chart"><div class="sc-h">自上次充满电后的电池用量</div><div class="sc-bars">' + bars + '</div><div class="sc-x"><span>昨天 20:00</span><span>现在</span></div></div>' },
          { title: '省电模式', sub: () => S.saver ? '已开启 · 深色主题、电池图标加号' : '已关闭', icon: 'battery_plus', ...swOf('saver') },
          { title: '电池电量百分比', sub: '在状态栏中显示电池电量百分比', icon: 'percent', ...swOf('battPct') }
        ]);
      };
      PAGES.storage = () => {
        const cats = { img: 0, vid: 0, aud: 0, doc: 0 };
        try { sys.fs.walk('/storage/emulated/0', s => { if (s.isDir) return; const m = s.mime || ''; if (/^image/.test(m)) cats.img += s.size; else if (/^video/.test(m)) cats.vid += s.size; else if (/^audio/.test(m)) cats.aud += s.size; else cats.doc += s.size; }); } catch (e) {}
        const rows = [['图片', 'img', '#e8833a'], ['视频', 'vid', '#c2508a'], ['音频', 'aud', '#2e9c6a'], ['文档和其他', 'doc', '#7b5ad6']];
        const used = Object.values(cats).reduce((a, b) => a + b, 0), sys0 = 12.4 * 1e9, tot = 128e9;
        return sub('存储', [
          { html: '<div class="st-stor"><div class="ss-n">' + ((used + sys0) / 1e9).toFixed(1) + ' GB<small> / 128 GB</small></div><div class="ss-sub">系统占用 12.4 GB，您的文件占用 ' + OSSim.u.fmtBytes(used) + '</div><div class="ss-bar"><i style="flex:' + sys0 + ';background:#6b7680"></i>' + rows.map(c => '<i style="flex:' + (cats[c[1]] * 2000 + 1) + ';background:' + c[2] + '"></i>').join('') + '<i style="flex:' + (tot - sys0) + '"></i></div></div>' },
          ...rows.map(c => ({ title: c[0], sub: OSSim.u.fmtBytes(cats[c[1]]) + ' · 点按即可在“文件”中查看', avatar: '<div class="st-dot" style="background:' + c[2] + '"></div>', onClick: () => sys.openApp('files', { args: { cat: c[1] }, from: null }) })),
          { title: '系统', sub: '12.4 GB · Android 15 系统文件', avatar: '<div class="st-dot" style="background:#6b7680"></div>' }
        ]);
      };

      /* ---------- 声音 ---------- */
      PAGES.sound = () => {
        const VS = [['media', '媒体音量', 'music_note'], ['call', '通话音量', 'call.f'], ['ring', '铃声和通知音量', 'notifications.f'], ['alarm', '闹钟音量', 'alarm.f']];
        const p = sub('提示音和振动', [
          { html: '<div class="st-vols"></div>' },
          { title: '勿扰模式', sub: () => S.dnd ? '已开启' : '已关闭', icon: 'do_not_disturb_on', ...swOf('dnd') },
          { title: '响铃模式', sub: () => ({ ring: '响铃', vibrate: '振动（静音）', silent: '静音' })[S.ringer || 'ring'], icon: 'vibration', onClick: () => choose('响铃模式', [{ label: '响铃', value: 'ring' }, { label: '振动（静音）', value: 'vibrate' }, { label: '静音', value: 'silent' }], S.ringer || 'ring', v => set('ringer', v)) },
          { title: '手机铃声', sub: () => sys.sound.TONES[S.ringTone || 'ring'].name, indent: true, onClick: () => tone('手机铃声', 'ringTone', ['ring', 'dawn', 'sunrise'], 'ring') },
          { title: '默认通知提示音', sub: () => sys.sound.TONES[S.notifTone || 'drop'].name, indent: true, onClick: () => tone('默认通知提示音', 'notifTone', ['drop', 'chime'], 'ring') },
          { title: '默认闹钟提示音', sub: () => sys.sound.TONES[S.alarmTone || 'sunrise'].name, indent: true, onClick: () => tone('默认闹钟提示音', 'alarmTone', ['sunrise', 'dawn', 'tick'], 'alarm') }
        ]);
        let stopPrev = null;
        function tone(title, key, kinds, stream) {
          choose(title, TONE_OPTS(sys, kinds), S[key], v => set(key, v), v => { if (stopPrev) stopPrev(); stopPrev = sys.sound.play(v, { stream }); setTimeout(() => { if (stopPrev) { stopPrev(); stopPrev = null; } }, 2500); });
        }
        const mount = () => {
          const box = q('.st-vols', p); if (!box || box._m) return; box._m = 1;
          box.innerHTML = VS.map(v => '<div class="st-vol"><div class="sv-l">' + v[1] + '</div>' + ui.sliderHtml(v[2]) + '</div>').join('');
          qa('.m-slider', box).forEach((el, i) => ui.slider(el, { value: S.vol[VS[i][0]], min: 0, max: 15, step: 1, onInput: val => sys.setLive('vol', Object.assign({}, S.vol, { [VS[i][0]]: val })), onChange: () => { sys.commit(); if (VS[i][0] !== 'call') sys.sound.play(VS[i][0] === 'alarm' ? 'chime' : 'drop', { stream: VS[i][0] }); } }));
        };
        mount();
        const l = p._list, rd = l._redraw; l._redraw = () => { rd(); mount(); };
        return p;
      };

      /* ---------- 显示 ---------- */
      const fmtTimeout = s => s < 60 ? s + ' 秒' : s < 3600 ? s / 60 + ' 分钟' : s / 3600 + ' 小时';
      const stepName = (k) => (SCALE_STEPS[k].find(x => x[0] === (S[k] || 1)) || [0, '默认'])[1];
      PAGES.display = () => {
        const p = sub('显示', [
          { hd: '亮度' },
          { html: '<div class="st-bright"></div>' },
          { hd: '外观' },
          { title: '深色主题', sub: () => S.saver ? '省电模式开启时无法更改' : S.dark ? '已开启' : '已关闭', ...swOf('dark'), dis: () => S.saver, indent: true },
          { title: '字体大小', sub: () => stepName('fontScale'), indent: true, go: PAGES.fontsize },
          { title: '显示大小', sub: () => stepName('displayScale'), indent: true, go: PAGES.dispsize },
          { title: '护眼模式', sub: () => S.night ? '已开启 · 屏幕呈暖黄色' : '已关闭', ...swOf('night'), indent: true },
          { hd: '其他显示控件' },
          { title: '屏幕超时', sub: () => fmtTimeout(S.timeout || 300) + '无操作后自动锁屏', indent: true, onClick: () => choose('屏幕超时', [15, 30, 60, 120, 300, 600, 1800].map(s => ({ label: fmtTimeout(s), value: s })), S.timeout || 300, v => set('timeout', v)) }
        ]);
        const mount = () => {
          const box = q('.st-bright', p); if (!box || box._m) return; box._m = 1;
          const b = h(ui.sliderHtml('brightness_medium.f')); box.appendChild(b);
          ui.slider(b, { value: S.brightness, onInput: v => sys.setLive('brightness', v), onChange: () => sys.commit() });   // 拖动中只改内存，松手保存
        };
        mount();
        const l = p._list, rd = l._redraw; l._redraw = () => { rd(); mount(); };
        return p;
      };
      function scalePage(title, key, note) {
        const steps = SCALE_STEPS[key];
        const p = sub(title, [{ html: '<div class="st-scale"><div class="ss-pv"><div class="pv-bar"></div><div class="pv-t">示例文字</div><div class="pv-s">您可以拖动下方的滑块，调整' + title + '。界面会立即变化。</div><div class="pv-b"><span></span><span></span></div></div><div class="ss-sl"><span>A</span><div class="m-sl"><div class="fill"></div><div class="knob"></div></div><span class="big">A</span></div><div class="ss-v"></div></div>' }, { foot: note }]);
        const sl = q('.m-sl', p), vv = q('.ss-v', p);
        const idx = () => Math.max(0, steps.findIndex(x => x[0] === (S[key] || 1)));
        const s = ui.slider(sl, { value: idx(), min: 0, max: steps.length - 1, step: 1, onChange: v => { set(key, steps[v][0]); vv.textContent = steps[v][1]; } });
        vv.textContent = steps[idx()][1];
        const pv = q('.ss-pv', p); pv.style.zoom = String(S[key] || 1);
        const off = sys.on('set:' + key, v => { pv.style.zoom = key === 'fontScale' ? '1' : '1'; vv.textContent = stepName(key); s.set(idx()); });
        const op = p._onPop; p._onPop = () => { off(); op && op(); };
        pv.style.zoom = '1';
        return p;
      }
      PAGES.fontsize = () => scalePage('字体大小', 'fontScale', '应用里的文字和控件会按比例放大或缩小（状态栏和主屏幕不变）。');
      PAGES.dispsize = () => scalePage('显示大小', 'displayScale', '整个系统的元素都会变大或变小，包括主屏幕图标和通知栏。');

      /* ---------- 第 2 部分 ---------- */
      Object.assign(PAGES, NS.settingsPages2(H, PAGES));

      function go(a, anim) {
        if (!a || !a.page) return;
        st.reset();
        const pg = a.page === 'appinfo' ? PAGES.appinfo(a.app) : PAGES[a.page] ? PAGES[a.page]() : null;
        if (pg) st.push(pg, { anim });
      }
      go(args, false);
      api.on('args', a => go(a, true));
    }
  });
})();
