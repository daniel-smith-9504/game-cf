/* ===========================================================
   iOS · 设置（三）：无线局域网、蓝牙、蜂窝网络、个人热点、电池、通用（关于本机/软件更新/存储空间/日期与时间/法律/还原/关机）+ 应用定义
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const P = NS.settingsPages;
  const K = NS.stKit;
  const ic = NS.settingsIcon;
  [['通用', 'general'], ['关于本机', 'about'], ['软件更新', 'update'], ['iPhone 存储空间', 'storage'], ['关机', 'general'], ['日期与时间', 'datetime'], ['24 小时制', 'datetime'],
    ['隔空投送', 'general'], ['后台 App 刷新', 'general'], ['法律与监管', 'legal'], ['名称', 'about']].forEach(a => NS.settingsIndex.push(a));

  /* ---------- 无线局域网 ---------- */
  P.wifi = c => {
    const nets = ['ChinaNet-7F2A', 'TP-LINK_5G_3C1D', 'CMCC-Home', 'Xiaomi_88E2', '星巴克WiFi'];
    let scanning = true;
    return K.page('无线局域网', (el, page) => {
      const draw = () => {
        const s = c.sys.settings;
        el.innerHTML = '';
        el.appendChild(K.hero('wifi', '#007aff', '无线局域网', '连接到无线局域网，接入互联网、发现可用网络，以及使用隔空投送等功能。'));
        const g1 = [{ title: '无线局域网', toggle: { on: s.wifi, onChange: v => { c.sys.set(v ? { wifi: true, airplane: false } : { wifi: false }); draw(); } } }];
        if (s.wifi) g1.push({ titleHTML: '<span class="st-net-cur">' + NS.sf('checkmark', { size: 16, weight: 2.6, color: 'var(--ios-tint)' }) + U.esc(s.wifiName) + '</span>', html: '<span class="st-net-ic">' + NS.sf('lock-fill', { size: 14 }) + NS.sbGlyph('wifi', { level: 3 }) + '</span>',
          info: () => c.nav.push(K.page(s.wifiName, e2 => c.ui.list(e2, [{ rows: [{ title: 'IP 地址', value: '192.168.1.23' }, { title: '路由器', value: '192.168.1.1' }, { title: '子网掩码', value: '255.255.255.0' }] },
            { rows: [{ title: '忽略此网络', danger: true, center: true, onTap: () => { c.sys.set('wifiName', nets.find(n => n !== s.wifiName)); c.nav.pop(); } }] }]))) });
        c.ui.list(el, [{ rows: g1 }]);
        if (!s.wifi) return;
        c.ui.list(el, [{ headerHTML: true, header: '其他网络 ' + (scanning ? NS.spinnerHTML(14) : ''), rows: nets.filter(n => n !== s.wifiName).map(n => ({
          title: n, html: '<span class="st-net-ic">' + (n === '星巴克WiFi' ? '' : NS.sf('lock-fill', { size: 14 })) + NS.sbGlyph('wifi', { level: 1 + (NS.hash(n) % 3) }) + '</span>',
          onTap: () => n === '星巴克WiFi' ? (c.sys.set('wifiName', n), draw()) : c.api.alert({ title: '输入"' + n + '"的密码', input: { placeholder: '密码（至少 8 位）', type: 'password' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '加入', bold: true, onTap: pw => {
            if (!pw || pw.length < 8) { c.api.alert({ title: '无法加入"' + n + '"', message: '密码不正确。', buttons: [{ text: '好' }] }); return; }
            c.sys.set('wifiName', n); draw(); c.toast('已连接到 ' + n);
          } }] })
        })) },
        { rows: [K.CH(c, '询问是否加入网络', 'o.wifiAsk', [['off', '关闭'], ['notify', '通知'], ['ask', '询问']], 'notify'), K.CH(c, '自动加入热点', 'o.wifiHotspot', [['never', '永不'], ['ask', '询问加入'], ['auto', '自动']], 'ask')],
          footer: '将自动加入已知网络。如果没有可用的已知网络，你将收到可用网络通知。' }]);
      };
      draw();
      c.api.timeout(() => { scanning = false; if (page.el.isConnected) draw(); }, 2400);
    });
  };
  /* ---------- 蓝牙 ---------- */
  P.bluetooth = c => K.page('蓝牙', el => {
    const draw = () => {
      const s = c.sys.settings;
      el.innerHTML = '';
      el.appendChild(K.hero('bluetooth', '#007aff', '蓝牙', '连接到附近的配件，如耳机、手表和其他蓝牙设备。'));
      c.ui.list(el, [{ rows: [{ title: '蓝牙', toggle: { on: s.bt, onChange: v => { c.sys.set(v ? { bt: true, airplane: false } : { bt: false }); draw(); } } }], footer: s.bt ? '现在可被发现为"' + s.deviceName + '"。' : '' }]);
      if (!s.bt) return;
      const con = K.get(c, 'o.btConn', 'watch');
      const dev = (id, name) => ({ title: name, value: con === id ? '已连接' : '未连接', onTap: () => { c.sys.set('o.btConn', con === id ? null : id); draw(); } });
      c.ui.list(el, [{ header: '我的设备', rows: [dev('pods', s.userName + '的 AirPods Pro'), dev('watch', 'Apple Watch')], footer: '轻点设备可以连接或断开。' }]);
    };
    draw();
  });
  /* ---------- 蜂窝网络 / 个人热点 ---------- */
  P.cellular = c => K.page('蜂窝网络', el => {
    const s = c.sys.settings;
    const apps = [['photos', '1.2 GB'], ['appstore', '846 MB'], ['safari', '612 MB'], ['maps', '233 MB'], ['music', '187 MB'], ['messages', '96.4 MB'], ['weather', '12.8 MB']].filter(a => NS.app(a[0]));
    c.ui.list(el, [
      { rows: [{ title: '蜂窝数据', toggle: { on: s.cellular, onChange: v => c.sys.set('cellular', v) } }, K.T(c, '数据漫游', 'o.roaming', false), { title: '个人热点', value: s.hotspot ? '打开' : '关闭', chevron: true, onTap: () => c.go('hotspot') }],
        footer: '关闭蜂窝数据后，只能通过无线局域网上网。' },
      { header: 'SIM 卡', rows: [{ title: s.carrier, subtitle: '主号' }] },
      { header: '蜂窝数据', rows: [{ title: '当前周期', value: '3.6 GB' }].concat(apps.map(a => Object.assign(K.T(c, NS.app(a[0]).name, 'o.cell.' + a[0], true), { icon: { app: a[0] }, subtitle: a[1] }))) }
    ]);
  });
  P.hotspot = c => K.page('个人热点', el => {
    const s = c.sys.settings, pw = K.get(c, 'o.hotspotPw', 'bilibili2026');
    el.appendChild(K.hero('link', '#34c759', '个人热点', '个人热点可以通过无线局域网共享 iPhone 的互联网连接。'));
    c.ui.list(el, [
      { rows: [{ title: '允许其他人加入', toggle: { on: s.hotspot, onChange: v => c.sys.set('hotspot', v) } }, { title: '无线局域网密码', value: pw, chevron: true,
        onTap: () => c.api.alert({ title: '无线局域网密码', input: { value: pw }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', bold: true, onTap: v => { if (v && v.length >= 8) { c.sys.set('o.hotspotPw', v); c.nav.top.refresh(); } else c.api.alert({ title: '密码太短', message: '至少需要 8 个字符。', buttons: [{ text: '好' }] }); } }] }) }],
        footer: '其他设备可以搜索"' + s.deviceName + '"并用这个密码加入。' },
      { rows: [K.T(c, '最大化兼容性', 'o.hotspotCompat', false)], footer: '最大化兼容性可能会降低连接到此热点的设备的互联网性能。' }
    ]);
  });
  /* ---------- 电池 ---------- */
  P.battery = c => K.page('电池', el => {
    const s = c.sys.settings, lv = c.sys.battery.level;
    c.ui.list(el, [
      { rows: [{ title: '电池百分比', toggle: { on: s.batteryPct, onChange: v => c.sys.set('batteryPct', v) } }, { title: '低电量模式', toggle: { on: s.lowPower, onChange: v => c.sys.set('lowPower', v) } }],
        footer: '低电量模式将暂时减少后台活动，状态栏里的电池会变成黄色。' },
      { rows: [{ title: '电池健康与充电', value: '100%', chevron: true, onTap: () => c.nav.push(K.page('电池健康与充电', e2 => c.ui.list(e2, [{ rows: [{ title: '最大容量', value: '100%' }] }, { rows: [K.T(c, '优化电池充电', 'o.optCharge', true)], footer: '为减缓电池老化，iPhone 会学习你的充电习惯，在需要使用之前才充满。' }]))) }] }
    ]);
    const bars = []; const r = U.rng(11); let level = 100;
    for (let i = 0; i < 24; i++) { level = Math.max(15, level - r() * 6); if (i === 9) level = 100; bars.push(level); }
    el.appendChild(U.h('<div class="ios-group"><div class="grp-head">过去 24 小时</div><div class="grp-body st-bat-chart"><div class="st-bat-top"><div><b>' + lv + '%</b><span>电池电量</span></div><div><b>4 小时 12 分钟</b><span>屏幕使用</span></div></div>' +
      '<div class="st-bat-bars">' + bars.map((b, i) => '<i style="height:' + b.toFixed(0) + '%;' + (i === 9 ? 'background:var(--ios-green)' : '') + '"></i>').join('') + '</div><div class="st-bat-axis"><span>15时</span><span>21时</span><span>3时</span><span>9时</span></div></div></div>'));
    c.ui.list(el, [{ header: '按 App 的电池用量', rows: [['messages', '31%'], ['photos', '18%'], ['safari', '14%'], ['music', '9%'], ['maps', '7%']].filter(a => NS.app(a[0])).map(a => ({ title: NS.app(a[0]).name, icon: { app: a[0] }, value: a[1] })) }]);
  });

  /* ---------- 通用 ---------- */
  P.general = c => K.page('通用', el => {
    el.appendChild(K.hero('gear', '#8e8e93', '通用', '管理 iPhone 的整体设置和偏好设置，如软件更新、设备存储空间等等。', 46));
    c.ui.list(el, [
      { rows: [{ title: '关于本机', icon: ic('apps-iphone', '#8e8e93'), chevron: true, onTap: () => c.go('about') }, { title: '软件更新', icon: ic('gear', '#8e8e93', { scale: .72 }), chevron: true, onTap: () => c.go('update') }] },
      { rows: [K.CH(c, '隔空投送', 'o.airdrop', [['off', '接收关闭'], ['contacts', '仅限联系人'], ['all', '所有人（10 分钟）']], 'contacts', { row: { icon: ic('airdrop', '#007aff') } })] },
      { rows: [{ title: 'iPhone 存储空间', icon: ic('doc', '#8e8e93'), chevron: true, onTap: () => c.go('storage') },
        K.CH(c, '后台 App 刷新', 'o.bgRefresh', [['off', '关闭'], ['wifi', '无线局域网'], ['all', '无线局域网与蜂窝数据']], 'all', { row: { icon: ic('arrow-clockwise', '#8e8e93') } })] },
      { rows: [{ title: '日期与时间', icon: ic('calendar', '#007aff'), chevron: true, onTap: () => c.go('datetime') }] },
      { rows: [{ title: '法律与监管', icon: ic('doc-text', '#8e8e93'), chevron: true, onTap: () => c.go('legal') }] },
      { rows: [{ title: '传输或还原 iPhone', icon: ic('arrow-clockwise', '#8e8e93'), chevron: true, onTap: () => c.api.sheet({ title: '还原', items: [
        { text: '还原主屏幕布局', onTap: () => { c.sys.store.del('home'); c.sys.home.setData(JSON.parse(JSON.stringify(NS.HOME_DEFAULT))); c.toast('已还原主屏幕布局'); } },
        { text: '抹掉所有内容和设置', style: 'destructive', onTap: () => c.api.alert({ title: '抹掉此 iPhone？', message: '将清空 iOS 的全部设置和文件，并重新启动。', buttons: [{ text: '取消', style: 'cancel' }, { text: '抹掉 iPhone', style: 'destructive', onTap: () => c.sys.ctx.wipe() }] }) }] }) },
        { title: '关机', tint: true, onTap: () => c.sys.power && c.sys.power.slideToPowerOff() }] }
    ]);
  });
  P.about = c => K.page('关于本机', el => {
    const s = c.sys.settings, fs = c.sys.fs;
    let photos = 0, notes = 0;
    try { photos = fs.list('/var/mobile/Media/DCIM/100APPLE').length; notes = fs.list('/var/mobile/Library/Notes').length; } catch (e) {}
    const used = fs ? fs.usage('/') : 0;
    c.ui.list(el, [
      { rows: [{ title: '名称', value: s.deviceName, chevron: true, onTap: () => c.api.alert({ title: '名称', input: { value: s.deviceName }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', bold: true, onTap: v => { if (v && v.trim()) { c.sys.set('deviceName', v.trim()); c.nav.top.refresh(); } } }] }) },
        { title: 'iOS 版本', value: '18.1', chevron: true, onTap: () => c.go('update') }, { title: '型号名称', value: 'iPhone 15 Pro' }, { title: '型号号码', value: 'MTQ83CH/A' }, { title: '序列号', value: 'BILIBILIOS18IOS01' }] },
      { rows: [{ title: '有限保修', value: '到期：2027/11/19' }] },
      { rows: [{ title: '照片', value: String(photos) }, { title: '备忘录', value: String(notes) }, { title: '应用程序', value: String(NS.apps.length) }, { title: '容量', value: '256 GB' }, { title: '可用容量', value: (196.4 - used / 1e9).toFixed(1) + ' GB' }] },
      { rows: [{ title: '无线局域网地址', value: '7A:3E:91:C2:05:6D' }, { title: '蓝牙', value: '7A:3E:91:C2:05:6E' }, { title: '运营商', value: s.carrier }],
        footer: '本"iOS"是网页上的界面复刻学习作品（BiliBiliOS 多系统模拟器的一部分），仅用于学习与交流，与 Apple Inc. 无关，也不包含任何 Apple 的软件、图片、字体或声音。iPhone、iOS 等名称属于其各自所有者。所有图标与壁纸均为自绘。' }
    ]);
  });
  P.update = c => K.page('软件更新', (el, page) => {
    c.ui.list(el, [{ rows: [K.T(c, '自动更新', 'o.autoUpdate', true), K.CH(c, 'Beta 版更新', 'o.beta', [['off', '关闭'], ['public', 'iOS 18 公测版']], 'off')] }]);
    const st = U.h('<div class="st-update">' + NS.spinnerHTML(22) + '<span>正在检查更新…</span></div>');
    el.appendChild(st);
    c.api.timeout(() => { st.innerHTML = '<b>iOS 18.1</b><span>iOS 已是最新版本</span>'; }, 1600);
  });
  P.storage = c => K.page('iPhone 存储空间', el => {
    const fs = c.sys.fs; let photoBytes = 0, docBytes = 0;
    try { fs.walk('/var/mobile/Media', st => { photoBytes += st.size; }); fs.walk('/var/mobile/Documents', st => { docBytes += st.size; }); } catch (e) {}
    const seg = [['App', 38.2, '#ff3b30'], ['照片', 21.6 + photoBytes / 1e9, '#ffcc00'], ['iOS', 11.9, '#8e8e93'], ['系统数据', 9.4, '#c7c7cc'], ['媒体', 6.3, '#34c759'], ['信息', 2.2, '#007aff']];
    const used = seg.reduce((a, b) => a + b[1], 0);
    el.appendChild(U.h('<div class="ios-group"><div class="grp-body st-storage"><div class="st-st-top"><b>iPhone</b><span>已使用 ' + used.toFixed(1) + ' GB / 256 GB</span></div>' +
      '<div class="st-st-bar">' + seg.map(x => '<i style="width:' + (x[1] / 256 * 100).toFixed(2) + '%;background:' + x[2] + '"></i>').join('') + '</div><div class="st-st-leg">' + seg.map(x => '<span><i style="background:' + x[2] + '"></i>' + x[0] + '</span>').join('') + '</div></div></div>'));
    c.ui.list(el, [{ rows: [K.T(c, '卸载未使用的 App', 'o.offload', false, { row: { subtitle: '自动卸载未使用的 App，但保留文稿和数据。' } })] },
      { rows: [['photos', 21.6], ['music', 6.3], ['messages', 2.2], ['maps', 0.6], ['safari', 0.5], ['notes', 0.12], ['files', 0.08 + docBytes / 1e9]].filter(a => NS.app(a[0])).map(a => ({ title: NS.app(a[0]).name, icon: { app: a[0] }, subtitle: '上次使用日期：今天', value: a[1].toFixed(a[1] < 1 ? 2 : 1) + ' GB' })) }]);
  });
  P.datetime = c => K.page('日期与时间', el => {
    const d = new Date();
    c.ui.list(el, [{ rows: [K.T(c, '24 小时制', 'h24', true)], footer: '关闭后，状态栏和锁定屏幕使用 12 小时制。' },
      { rows: [{ title: '时区', value: '上海' }, { title: '当前时间', value: d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + NS.fmtTime(d) }] }]);
  });
  P.legal = c => K.page('法律与监管', el => {
    el.appendChild(U.h('<div class="st-legal"><b>界面复刻学习作品声明</b><p>这里的 iOS 界面是 BiliBiliOS 多系统模拟器的一部分，用网页技术从零绘制，仅用于学习与交流。</p><p>它与 Apple Inc. 没有任何关联，不包含 Apple 的软件代码、图片、图标、壁纸、SF 字体或声音。所有图标、壁纸、插画都是自绘的 SVG / CSS。</p><p>西文字体使用 Inter（SIL OFL 1.1）。iPhone、iOS、App Store 等名称属于其各自所有者。</p></div>'));
  });

  /* ---------- 应用定义 ---------- */
  NS.defineApp({
    id: 'settings', name: '设置', icon: 'settings', category: 'util', bg: 'var(--ios-gbg)',
    shortcuts: [{ title: '蓝牙', icon: 'bluetooth', action: 'bluetooth' }, { title: '无线局域网', icon: 'wifi', action: 'wifi' }, { title: '电池', icon: 'battery-100', action: 'battery' }],
    render(view, api) {
      const c = { api, ui: api.ui, sys: api.sys, toast: t => api.toast(t) };
      c.go = id => { const [k, arg] = String(id).split(':'); if (P[k]) c.nav.push(P[k](c, arg)); };
      c.search = q => {
        const res = c.resEl, body = c.rootBody;
        if (!res) return;
        res.innerHTML = ''; body.style.display = q ? 'none' : '';
        if (!q) return;
        const seen = {}, hits = NS.settingsIndex.filter(a => a[0].toLowerCase().includes(q.toLowerCase()) && P[a[1]] !== undefined || a[1] === 'root' && a[0].includes(q)).filter(a => !seen[a[0]] && (seen[a[0]] = 1));
        if (!hits.length) { res.innerHTML = '<div class="st-noresult">无结果<br><small>"' + U.esc(q) + '"</small></div>'; return; }
        c.ui.list(res, [{ rows: hits.slice(0, 30).map(h => ({ title: h[0], chevron: h[1] !== 'root', onTap: () => { if (h[1] !== 'root') c.go(h[1]); else c.rootPage.searchBar.clear(); } })) }]);
      };
      c.nav = api.ui.nav(view, P.root(c));
      api.on('settings', ch => { if (c.nav.stack.length === 1 && !('brightness' in ch) && !('volume' in ch)) NS.settingsRoot(c); });
      const popAll = () => { while (c.nav.stack.length > 1) { const p = c.nav.stack.pop(); p.el.remove(); } c.nav.top.el.classList.remove('pg-hidden'); c.nav.top.el.style.transform = ''; };
      return {
        onShow(params) { if (params && params.page && P[params.page]) { popAll(); c.go(params.page); } },
        onAction(a) { popAll(); c.go(a); }
      };
    }
  });
})();
