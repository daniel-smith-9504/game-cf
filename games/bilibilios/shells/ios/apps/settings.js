/* ===========================================================
   iOS · 设置（一）：小工具 K（开关/选项都真的保存并生效）、根页面、Apple 账户、无线局域网、蓝牙、蜂窝网络、个人热点、电池
   原则：每一行要么是保存的开关、要么能选的选项、要么进入真实页面、要么只是信息（没有箭头）
   子页面注册在 NS.settingsPages[id] = c => pageSpec（settings2.js / settings3.js 里还有）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const P = NS.settingsPages = NS.settingsPages || {};
  const ic = (sf, bg, o) => Object.assign({ sf, bg }, o || {});
  NS.settingsIcon = ic;

  /* ---------- 小工具 ---------- */
  const K = NS.stKit = {
    get(c, key, def) { const v = c.sys.settings[key]; return v === undefined ? def : v; },
    set(c, key, v) { c.sys.set(key, v); },
    /* 开关行 */
    T(c, title, key, def, o) { o = o || {}; return Object.assign({ title, toggle: { on: !!K.get(c, key, def), onChange: v => { K.set(c, key, v); o.after && o.after(v); } } }, o.row || {}); },
    /* 选项行：点进去打勾选择 */
    CH(c, title, key, opts, def, o) {
      o = o || {};
      opts = opts.map(x => Array.isArray(x) ? x : [x, x]);
      const cur = K.get(c, key, def), hit = opts.find(x => x[0] === cur);
      return Object.assign({ title, value: hit ? hit[1] : '', chevron: true, onTap: () => c.nav.push({
        title: o.pageTitle || title, bg: 'grouped',
        render(el) {
          const draw = () => {
            el.innerHTML = '';
            const now = K.get(c, key, def);
            c.ui.list(el, [{ header: o.header, rows: opts.map(x => ({ title: x[1], subtitle: x[2], check: x[0] === now, onTap: () => { K.set(c, key, x[0]); o.preview && o.preview(x[0]); o.after && o.after(x[0]); draw(); } })), footer: o.footer }]);
          };
          draw();
        },
        onHide() { o.onLeave && o.onLeave(); }
      }) }, o.row || {});
    },
    /* 普通子页面（从下一级返回时刷新数值） */
    page(title, build, o) { return Object.assign({ title, bg: 'grouped', render(el, pg) { build(el, pg); }, onShow(pg) { if (pg.__shown) pg.refresh(); pg.__shown = true; } }, o || {}); },
    hero(sf, bg, title, text, size) {
      return U.h('<div class="st-hero"><span class="st-hero-ic" style="background:' + bg + '">' + NS.sf(sf, { size: size || 40, color: '#fff', weight: 2 }) + '</span><b>' + U.esc(title) + '</b><p>' + U.esc(text) + '</p></div>');
    }
  };

  /* 搜索索引：[标题, 页面 id] */
  NS.settingsIndex = NS.settingsIndex || [];
  [['飞行模式', 'root'], ['无线局域网', 'wifi'], ['蓝牙', 'bluetooth'], ['蜂窝网络', 'cellular'], ['数据漫游', 'cellular'], ['个人热点', 'hotspot'], ['电池', 'battery'], ['电池百分比', 'battery'], ['低电量模式', 'battery'],
    ['Apple 账户', 'account'], ['个人信息', 'personal'], ['iCloud', 'icloud'], ['查找', 'findmy']].forEach(a => NS.settingsIndex.push(a));

  P.root = c => ({
    title: '设置', large: true, bg: 'grouped', search: { placeholder: '搜索', onInput: q => c.search(q), onCancel: () => c.search('') },
    render(el, page) {
      c.rootPage = page;
      const res = U.h('<div class="st-search-res"></div>'); el.appendChild(res); c.resEl = res;
      const body = U.h('<div class="st-root-body"></div>'); el.appendChild(body); c.rootBody = body;
      NS.settingsRoot(c);
    },
    onShow() { NS.settingsRoot(c); }
  });
  NS.settingsRoot = function (c) {
    const { ui, sys, go } = c, s = sys.settings, body = c.rootBody;
    if (!body) return;
    body.innerHTML = '';
    const acct = U.h('<div class="ios-group st-acct-g"><div class="grp-body"><div class="ios-row ios-pressable st-acct">' +
      '<div class="st-acct-av">' + NS.avatarHTML(s.userName, 60, { color: '#8e9aaf' }) + '</div><div class="row-main"><div class="row-text"><div class="st-acct-name">' + U.esc(s.userName) + '</div>' +
      '<div class="row-subtitle">Apple 账户、iCloud 及更多</div></div><div class="row-right"><span class="row-chev">' + NS.sf('chevron-right', { size: 14, weight: 3 }) + '</span></div></div></div></div></div>');
    U.q('.st-acct', acct).addEventListener('click', () => go('account'));
    body.appendChild(acct);
    ui.list(body, [
      { rows: [
        { title: '飞行模式', icon: ic('airplane', '#ff9500'), toggle: { on: !!s.airplane, onChange: v => sys.set(v ? { airplane: true, wifi: false, bt: false } : { airplane: false, wifi: true, bt: true }) } },
        { title: '无线局域网', icon: ic('wifi', '#007aff', { scale: .62 }), value: s.wifi ? s.wifiName : '关闭', chevron: true, onTap: () => go('wifi') },
        { title: '蓝牙', icon: ic('bluetooth', '#007aff'), value: s.bt ? '打开' : '关闭', chevron: true, onTap: () => go('bluetooth') },
        { title: '蜂窝网络', icon: ic('antenna', '#34c759'), value: s.airplane ? '飞行模式' : s.cellular ? '' : '关闭', chevron: true, onTap: () => go('cellular') },
        { title: '个人热点', icon: ic('link', '#34c759'), value: s.hotspot ? '打开' : '关闭', chevron: true, onTap: () => go('hotspot') },
        { title: '电池', icon: ic('battery-100', '#34c759', { scale: .72 }), chevron: true, onTap: () => go('battery') }
      ] },
      { rows: [
        { title: '通用', icon: ic('gear', '#8e8e93', { scale: .72 }), chevron: true, onTap: () => go('general') },
        { title: '辅助功能', icon: ic('accessibility', '#007aff'), chevron: true, onTap: () => go('accessibility') },
        { title: '操作按钮', icon: ic('arrow-up-right', '#007aff'), chevron: true, onTap: () => go('actionbutton') },
        { title: '控制中心', icon: ic('switch-2', '#8e8e93'), chevron: true, onTap: () => go('controlcenter') },
        { title: '显示与亮度', icon: ic('sun-max-fill', '#007aff'), chevron: true, onTap: () => go('display') },
        { title: '主屏幕与 App 资源库', icon: ic('square-grid-2x2-fill', '#5e5ce6', { scale: .58 }), chevron: true, onTap: () => go('homescreen') },
        { title: '墙纸', icon: ic('flower', '#32ade6', { scale: .7, weight: 1.6 }), chevron: true, onTap: () => go('wallpaper') }
      ] },
      { rows: [
        { title: '通知', icon: ic('bell-fill', '#ff3b30'), chevron: true, onTap: () => go('notifications') },
        { title: '声音与触感', icon: ic('speaker-wave-fill', '#ff2d55', { scale: .6 }), chevron: true, onTap: () => go('sounds') },
        { title: '专注模式', icon: ic('moon-fill', '#5e5ce6'), value: s.focus ? '打开' : '', chevron: true, onTap: () => go('focus') },
        { title: '屏幕使用时间', icon: ic('hourglass', '#5e5ce6'), chevron: true, onTap: () => go('screentime') }
      ] },
      { rows: [
        { title: '面容 ID 与密码', icon: ic('faceid', '#34c759'), chevron: true, onTap: () => go('faceid') },
        { title: '隐私与安全性', icon: ic('hand-raised-fill', '#007aff'), chevron: true, onTap: () => go('privacy') }
      ] },
      { rows: [{ title: 'iCloud', icon: ic('cloud-fill', '#3e8ef7', { color: '#fff' }), chevron: true, onTap: () => go('icloud') }] },
      { rows: [{ title: 'App', icon: ic('square-grid-2x2-fill', '#5e5ce6', { scale: .58 }), chevron: true, onTap: () => go('apps') }] }
    ]);
  };

  /* ---------- Apple 账户 ---------- */
  P.account = c => K.page('Apple 账户', el => {
    const s = c.sys.settings;
    el.appendChild(U.h('<div class="st-acct-hero">' + NS.avatarHTML(s.userName, 86, { color: '#8e9aaf' }) + '<b>' + U.esc(s.userName) + '</b><span>' + U.esc(s.appleId) + '</span></div>'));
    c.ui.list(el, [
      { rows: [{ title: '个人信息', icon: ic('person-fill', '#8e8e93'), chevron: true, onTap: () => c.go('personal') }, { title: '登录与安全性', icon: ic('lock-fill', '#8e8e93'), chevron: true, onTap: () => c.go('signin') }] },
      { rows: [{ title: 'iCloud', icon: ic('cloud-fill', '#3e8ef7'), value: '5 GB', chevron: true, onTap: () => c.go('icloud') }, { title: '查找', icon: ic('location-fill', '#34c759'), value: K.get(c, 'o.findmy', true) ? '打开' : '关闭', chevron: true, onTap: () => c.go('findmy') }] },
      { rows: [{ title: s.deviceName, subtitle: '此 iPhone 15 Pro', icon: ic('apps-iphone', '#1c1c1e'), chevron: true, onTap: () => c.go('about') }] }
    ]);
  });
  P.personal = c => K.page('个人信息', el => {
    const s = c.sys.settings;
    const edit = (title, key) => c.api.alert({ title, input: { value: s[key] }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', bold: true, onTap: v => { if (v && v.trim()) { c.sys.set(key, v.trim()); c.nav.top.refresh(); } } }] });
    c.ui.list(el, [{ rows: [{ title: '名字', value: s.userName, chevron: true, onTap: () => edit('名字', 'userName') }, { title: '电子邮件', value: s.appleId, chevron: true, onTap: () => edit('电子邮件', 'appleId') }],
      footer: '名字会显示在设置、App Store 等处。' }]);
  });
  P.signin = c => K.page('登录与安全性', el => {
    c.ui.list(el, [{ rows: [{ title: '电子邮件', value: c.sys.settings.appleId }] }, { rows: [K.T(c, '双重认证', 'o.twofa', true)], footer: '登录新设备时，需要在你信任的设备上确认。' }]);
  });
  P.icloud = c => K.page('iCloud', el => {
    el.appendChild(U.h('<div class="ios-group"><div class="grp-body st-storage"><div class="st-st-top"><b>iCloud</b><span>已使用 2.1 GB / 5 GB</span></div><div class="st-st-bar"><i style="width:22%;background:#ff9500"></i><i style="width:13%;background:#007aff"></i><i style="width:7%;background:#34c759"></i></div>' +
      '<div class="st-st-leg"><span><i style="background:#ff9500"></i>照片</span><span><i style="background:#007aff"></i>备份</span><span><i style="background:#34c759"></i>文稿</span></div></div></div>'));
    c.ui.list(el, [{ header: '使用 iCloud 的 App', rows: [['photos', '照片'], ['notes', '备忘录'], ['messages', '信息'], ['calendar', '日历'], ['reminders', '提醒事项'], ['files', 'iCloud 云盘']].filter(a => NS.app(a[0]))
      .map(a => Object.assign(K.T(c, a[1], 'o.icloud.' + a[0], true), { icon: { app: a[0] } })) },
      { rows: [K.T(c, 'iCloud 云备份', 'o.icloudBackup', true)], footer: '接入电源并连接无线局域网时自动备份。' }]);
  });
  P.findmy = c => K.page('查找', el => {
    c.ui.list(el, [{ rows: [K.T(c, '查找我的 iPhone', 'o.findmy', true), K.T(c, '发送最后的位置', 'o.findmyLast', true)], footer: '电量不足时自动发送这台 iPhone 的位置。' }]);
  });
})();
