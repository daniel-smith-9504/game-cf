/* ===========================================================
   系统设置 · 面板（一）：Apple 账户、Wi-Fi、蓝牙、网络、电池、通用（关于本机/软件更新/储存空间/日期与时间/语言与地区/登录项）、
   辅助功能、外观、Apple 智能与 Siri、控制中心
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;
  const PN = NS.setPanes = NS.setPanes || {};
  const U = () => NS.setUI;

  PN.account = { title: 'Apple 账户', render(S, P) {
    return '<div class="st-acct-hero">' + S.A.avatar({ size: 84, name: S.settings.userName }) + '<b>' + esc(S.settings.userName) + '</b><span>未登录 Apple 账户</span></div>' +
      P.group([P.row('登录', P.btn('使用 Apple 账户登录…', 'data-a="signin"'), { sub: '登录以访问你的 iCloud 数据、App Store、Apple 服务等。' })]) +
      P.group([P.row('个人信息', '', { go: 'users' }), P.row('登录与安全性', '', { go: 'touchid' }), P.row('付款与配送', '', { go: 'wallet' })]) +
      '<div class="st-note">本复刻不会连接任何真实账户。</div>';
  }, bind(el, S) { el.querySelector('[data-a="signin"]').addEventListener('click', () => S.alert({ icon: S.icon('settings', 64), title: '无法登录', message: 'BiliBiliOS 是离线的界面复刻，不能登录 Apple 账户。' })); } };

  const NETS = ['Home-5G', 'Home-2.4G', 'CMCC-8F2A', 'ChinaNet-Guest', 'TP-LINK_3A71'];
  PN.wifi = { title: 'Wi-Fi', keywords: 'wifi 无线 网络', live: ['wifi', 'wifiName'], render(S, P) {
    const on = S.settings.wifi, cur = S.settings.wifiName;
    const net = (n, c) => P.row('<span class="st-net">' + esc(n) + (c ? '<span class="st-ok"><i></i>已连接</span>' : '') + '</span>', NS.symSvg('lock', 12) + '<span class="st-wifi-ic">' + S.A.glyph('wifi', { size: 16, level: 2 + n.length % 2 }) + '</span>' + (c ? P.btn('详细信息…', 'data-a="detail"') : ''), { attr: 'data-net="' + esc(n) + '"' });
    return P.hero('wifi', 'Wi-Fi', '设置 Wi-Fi 以无线连接到互联网，然后打开 Wi-Fi，选择网络并加入。') +
      P.group([P.row(NS.setIcon('wifi', 26) + ' Wi-Fi', P.sw(S, 'wifi'))]) +
      (on ? P.group([net(cur, true)]) + P.group(NETS.filter(n => n !== cur).map(n => net(n, false)), { title: '其他网络' }) : '') +
      P.group([P.row('询问是否加入热点', P.popv(['从不', '询问', '自动'], '自动')), P.row('询问是否加入网络', P.popv(['从不', '询问', '通知'], '通知'), { sub: '附近的已知网络将被自动加入。如果没有可用的已知网络，系统会在附近有可用网络时通知你。' })]) +
      '<div class="st-btns">' + P.btn('高级…') + P.btn('?', 'class="mx-help"') + '</div>';
  }, bind(el, S) {
    el.querySelectorAll('[data-net]').forEach(r => r.addEventListener('dblclick', () => S.set('wifiName', r.dataset.net)));
    el.querySelectorAll('[data-net] .mx-lbl').forEach(r => r.addEventListener('click', () => S.set('wifiName', r.closest('[data-net]').dataset.net)));
  } };

  PN.bluetooth = { title: '蓝牙', keywords: 'bluetooth', live: ['bluetooth'], render(S, P) {
    const on = S.settings.bluetooth;
    const dev = (n, ic, st) => P.row(n, '<span class="mx-val">' + st + '</span>' + P.btn('ⓘ', 'class="st-info-btn"'), { icon: '<span class="st-devic">' + NS.symSvg(ic, 16) + '</span>' });
    return P.hero('bluetooth', '蓝牙', '无线连接耳机、键盘、鼠标等配件。') +
      P.group([P.row(NS.setIcon('bluetooth', 26) + ' 蓝牙', P.sw(S, 'bluetooth'), { sub: on ? '现在可被发现为"' + esc(S.settings.computerName) + '"。' : '' })]) +
      (on ? P.group([dev('Magic Keyboard', 'keyboard', '已连接'), dev('Magic Mouse', 'mouse', '已连接'), dev('AirPods Pro', 'speaker', '未连接')], { title: '我的设备' }) +
        P.group([P.row('<span class="mx-spinner st-inline-spin"></span> 正在搜索附近的设备…', '')], { title: '附近设备' }) : '');
  } };

  PN.network = { title: '网络', keywords: 'network 以太网 vpn 防火墙', render(S, P) {
    const dot = c => '<span class="st-dot" style="background:' + c + '"></span>';
    return P.group([
      P.row(P.ic('wifi', '#0a84ff') + ' Wi-Fi', dot(S.settings.wifi ? '#34c759' : '#8e8e93') + P.val(S.settings.wifi ? '已连接' : '未连接'), { go: 'wifi' }),
      P.row(P.ic('network', '#0a84ff') + ' 以太网', dot('#8e8e93') + P.val('未连接'), { go: 'network' }),
      P.row(P.ic('bolt', '#8e8e93') + ' 雷雳网桥', dot('#8e8e93') + P.val('未连接'), { go: 'network' })
    ]) + P.group([P.row(P.ic('shield', '#0a84ff') + ' 防火墙', P.val('不活跃'), { go: 'network' }), P.row(P.ic('globe', '#0a84ff') + ' VPN 与过滤条件', '', { go: 'network' })]) +
      '<div class="st-btns"><button class="mx-btn">…</button>' + P.btn('?', 'class="mx-help"') + '</div>';
  } };

  PN.battery = { title: '电池', keywords: 'battery 电量 能耗', render(S, P) {
    const bars = Array.from({ length: 24 }, (_, i) => { const v = Math.max(12, 100 - ((i * 7 + 13) % 70)); return '<i style="height:' + v + '%;background:' + (v < 20 ? '#ff3b30' : '#34c759') + '"></i>'; }).join('');
    return P.group([P.row('低电量模式', P.pop(S, 'lowPowerMode', [['never', '永不'], ['always', '始终'], ['battery', '仅在使用电池时'], ['adapter', '仅在使用电源适配器时']])), P.row('电池健康', P.val('正常') + '<span class="st-info-i">ⓘ</span>')]) +
      '<div class="st-seg-c">' + NS.ui.segHtml([{ v: 24, label: '过去 24 小时' }, { v: 10, label: '过去 10 天' }], 24) + '</div>' +
      '<div class="mx-group st-chart"><div class="st-chart-h">电池电量</div><div class="st-bars">' + bars + '</div><div class="st-chart-x"><span>15时</span><span>18时</span><span>21时</span><span>0时</span><span>3时</span><span>6时</span><span>9时</span><span>12时</span></div>' +
      '<div class="st-chart-h">屏幕使用时间</div><div class="st-bars st-bars-blue">' + bars + '</div></div>' +
      '<div class="st-btns">' + P.btn('选项…') + P.btn('?', 'class="mx-help"') + '</div>';
  } };

  PN.general = { title: '通用', keywords: 'general 关于 更新 储存', render(S, P) {
    const it = (k, n, ic, c) => P.row(P.ic(ic, c) + ' ' + n, '', { go: k });
    return P.hero('general', '通用', '管理 Mac 的整体设置和偏好设置，例如软件更新、设备语言、隔空投送等。') +
      P.group([it('about', '关于本机', 'display', '#8e8e93'), it('swupdate', '软件更新', 'gear', '#8e8e93'), it('storage', '储存空间', 'hd', '#8e8e93')]) +
      P.group([it('applecare', 'AppleCare 与保修', 'sparkle', '#ff3b30'), it('airdrop', '隔空投送与隔空播放', 'airdrop', '#0a84ff')]) +
      P.group([it('autofill', '自动填充与密码', 'keyboard', '#8e8e93'), it('datetime', '日期与时间', 'calendar', '#0a84ff'), it('language', '语言与地区', 'globe', '#0a84ff'), it('loginitems', '登录项与扩展', 'list-bullet', '#8e8e93'), it('sharing', '共享', 'users', '#8e8e93'), it('startup', '启动磁盘', 'hd', '#8e8e93'), it('timemachine', '时间机器', 'clock', '#34c759')]) +
      P.group([it('transfer', '传输或还原', 'refresh', '#8e8e93')]);
  } };
  const sub = (title, parent, body, extra) => Object.assign({ title, parent, render: body }, extra || {});

  PN.about = sub('关于本机', 'general', (S, P) => {
    const wp = S.wallpaperUrl(S.currentWallpaperId(), 480, 300);
    return '<div class="st-about-hero">' + NS.macbookSvg(wp, 220) + '<b>MacBook Air</b><span>13 英寸，M3，2024</span></div>' +
      P.group([P.row('名称', '<input class="mx-field st-name-in" value="' + esc(S.settings.computerName) + '">'), P.row('芯片', P.val('Apple M3')), P.row('内存', P.val('16 GB')), P.row('序列号', P.val('BILIBILIOS2024M3')), P.row('有限保修', P.val('到期日：2025年11月18日') + P.btn('详细信息…'))]) +
      P.group([P.row(S.icon('settings', 26) + ' macOS', P.val('Sequoia 15.1') + P.btn('ⓘ', 'class="st-info-btn"'))], { title: 'macOS' }) +
      P.group([P.row('<span class="st-disp">' + NS.symSvg('display', 22) + '</span> 内建视网膜显示屏', P.val('13.6 英寸（2560 × 1664）') + P.btn('显示器设置…', 'data-go="displays"'))], { title: '显示器' }) +
      P.group([P.row(S.icon('hd', 26) + ' Macintosh HD', P.val('494.38 GB 可用（共 494.38 GB）') + P.btn('储存空间设置…', 'data-go="storage"'))], { title: '储存空间' }) +
      '<div class="st-btns st-btns-l">' + P.btn('系统报告…', 'data-a="report"') + '<span class="mx-grow"></span></div>' +
      '<div class="st-legal">软件许可协议 · 监管认证 · ENERGY STAR® 合规性<br>界面复刻学习作品，与 Apple Inc. 无关；不含任何 Apple 原版图片、字体、声音或代码。</div>';
  }, { bind(el, S) {
    const inp = el.querySelector('.st-name-in');
    inp.addEventListener('change', () => S.set('computerName', inp.value.trim() || S.settings.computerName));
    inp.addEventListener('keydown', e => e.stopPropagation());
    el.querySelector('[data-a="report"]').addEventListener('click', () => S.openApp('terminal', { cmd: 'system_profiler SPHardwareDataType' }));
  } });

  PN.swupdate = sub('软件更新', 'general', (S, P) =>
    '<div class="mx-group st-upd"><div class="st-upd-row">' + S.icon('settings', 40) + '<div class="st-upd-t"><span class="st-upd-s"><span class="mx-spinner"></span> 正在检查更新…</span></div></div></div>' +
    P.group([P.row('自动更新', P.val('仅安全响应和系统文件') + '<span class="st-info-i">ⓘ</span>'), P.row('Beta 版更新', P.val('关闭') + '<span class="st-info-i">ⓘ</span>')]) +
    '<div class="st-foot">使用此软件即表示你同意原始软件许可协议中的条款。</div>', { bind(el) {
    setTimeout(() => { const s = el.querySelector('.st-upd-s'); if (s) s.innerHTML = '<b>macOS Sequoia 15.1</b><br>你的 Mac 已是最新版本。'; }, 1600);
  } });

  PN.storage = sub('储存空间', 'general', (S, P) => {
    const segs = [['应用程序', '#ff3b30', 18], ['文稿', '#ff9500', 9], ['照片', '#ffcc00', 6], ['iCloud 云盘', '#34c759', 4], ['macOS', '#8e8e93', 13], ['系统数据', '#c7c7cc', 11]];
    return '<div class="mx-group st-storage"><div class="st-st-h"><b>Macintosh HD</b><span>已使用 126.0 GB（共 494.38 GB）</span></div><div class="st-st-bar">' + segs.map(s => '<i style="flex:' + s[2] + ';background:' + s[1] + '"></i>').join('') + '<i style="flex:39;background:transparent"></i></div>' +
      '<div class="st-st-leg">' + segs.map(s => '<span><i style="background:' + s[1] + '"></i>' + s[0] + '</span>').join('') + '</div></div>' +
      P.group([P.row(P.ic('icloud', '#0a84ff') + ' 储存在 iCloud 中', P.btn('打开…'), { sub: '将所有文件、照片和信息储存在 iCloud 中，在需要空间时仅在本 Mac 上保留最近使用的文件。' }), P.row(P.ic('trash', '#8e8e93') + ' 自动清倒废纸篓', P.btn('打开…'), { sub: '自动永久抹掉在废纸篓中存放超过 30 天的项目。' })], { title: '建议' }) +
      P.group([['应用程序', '18.3 GB', 'apps'], ['文稿', '8.6 GB', 'doc'], ['照片', '5.9 GB', 'photo'], ['iCloud 云盘', '3.8 GB', 'icloud'], ['macOS', '12.6 GB', 'display'], ['系统数据', '10.8 GB', 'gear']].map(([n, v, ic]) => P.row(P.ic(ic, '#8e8e93') + ' ' + n, P.val(v) + '<span class="st-info-i">ⓘ</span>')));
  });

  PN.datetime = sub('日期与时间', 'general', (S, P) => {
    const d = new Date();
    return P.group([P.row('自动设定时间和日期', P.swv(true), { sub: '来源：time.apple.com' }), P.row('日期与时间', P.val(OSSim.u.fmtDate(d, 'YYYY/M/D HH:mm:ss')) + P.btn('设定…', 'disabled'))]) +
      P.group([P.row('使用当前位置自动设定时区', P.swv(true)), P.row('时区', P.val('中国标准时间')), P.row('最近的城市', P.val('上海 - 中国'))]) +
      P.group([P.row('24 小时制时间', P.sw(S, 'clock24')), P.row('在锁定屏幕上显示 24 小时制时间', P.sw(S, 'clock24'))]);
  }, { live: ['clock24'] });
  PN.language = sub('语言与地区', 'general', (S, P) =>
    P.group([P.row('<span class="st-lang">简体中文 — 主要</span>', P.val('简体中文')), P.row('<span class="st-lang">English</span>', P.val('English'))], { title: '首选语言' }) +
    P.group([P.row('地区', P.popv(['中国大陆', '中国香港', '中国台湾', '新加坡', '美国'], '中国大陆')), P.row('日历', P.popv(['公历', '农历', '佛历'], '公历')), P.row('温度', NS.ui.segHtml([{ v: 'c', label: '摄氏度（°C）' }, { v: 'f', label: '华氏度（°F）' }], 'c')), P.row('度量衡', P.popv(['公制', '英制', '美制'], '公制')), P.row('一周的第一天', P.popv(['星期日', '星期一'], '星期一')), P.row('日期格式', P.popv(['2026/11/19', '2026-11-19', '19/11/2026'], '2026/11/19')), P.row('数字格式', P.popv(['1,234,567.89', '1.234.567,89'], '1,234,567.89'))]) +
    '<div class="st-foot">' + OSSim.u.fmtDate(new Date(), 'YYYY年M月D日 dddd HH:mm') + ' · ¥12,345.67 · 4,567.89</div>');
  PN.loginitems = sub('登录项与扩展', 'general', (S, P) => {
    const items = (S.settings.loginItems || []).filter(id => NS.apps[id]);
    return P.group(items.length ? items.map(id => P.row(S.icon(NS.apps[id].icon, 22) + ' ' + esc(NS.apps[id].name), P.val('应用程序'))) : [P.row('<span class="mx-dim">登录时打开的项目会显示在这里。在程序坞中右键点按应用 › 选项 › 登录时打开。</span>', '')], { title: '登录时打开' }) +
      P.group([P.row('Spotlight 聚焦扩展', P.swv(true)), P.row('共享扩展', P.swv(true)), P.row('访达扩展', P.swv(false))], { title: '允许在后台' });
  });
  ['applecare', 'airdrop', 'autofill', 'sharing', 'startup', 'timemachine', 'transfer'].forEach(k => {
    const names = { applecare: 'AppleCare 与保修', airdrop: '隔空投送与隔空播放', autofill: '自动填充与密码', sharing: '共享', startup: '启动磁盘', timemachine: '时间机器', transfer: '传输或还原' };
    PN[k] = sub(names[k], 'general', (S, P) => k === 'airdrop'
      ? P.group([P.row('隔空投送', P.pop(S, 'airdrop', [['off', '关闭'], ['contacts', '仅限联系人'], ['everyone', '所有人（10 分钟）']]))]) + P.group([P.row('隔空播放接收器', P.swv(true)), P.row('允许隔空播放到', P.popv(['当前用户', '同一网络上的任何人', '所有人'], '当前用户'))])
      : k === 'startup' ? '<div class="mx-group st-startup"><div class="st-disk mx-sel">' + S.icon('hd', 64) + '<b>Macintosh HD</b><span>macOS 15.1</span></div></div><div class="st-foot">你已选择使用"Macintosh HD"上的 macOS 15.1 来启动电脑。</div>'
      : k === 'timemachine' ? P.hero('general', '时间机器', '时间机器可备份你的 Mac。添加备份磁盘以开始备份。') + '<div class="st-btns">' + P.btn('添加备份磁盘…') + '</div>'
      : P.group([P.row(names[k], P.val('—'))]) + '<div class="st-note">此页面在复刻中只做了外观。</div>', k === 'airdrop' ? { live: ['airdrop'] } : null);
  });

  PN.accessibility = { title: '辅助功能', keywords: 'accessibility 旁白 缩放', render(S, P) {
    const it = (n, ic, c) => P.row(P.ic(ic, c) + ' ' + n, '', { go: 'accessibility' });
    return P.hero('accessibility', '辅助功能', '根据你的视觉、听觉、动作和认知需求个性化 Mac。') +
      P.group([it('旁白', 'speaker', '#1d1d1f'), it('缩放', 'zoom-in', '#1d1d1f'), it('悬停文本', 'textformat', '#1d1d1f'), it('显示', 'display', '#0a84ff'), it('朗读内容', 'speaker', '#1d1d1f'), it('描述', 'quote', '#0a84ff')], { title: '视觉' }) +
      P.group([it('音频', 'speaker', '#ff2d55'), it('RTT', 'keyboard', '#34c759'), it('字幕', 'quote', '#0a84ff')], { title: '听觉' }) +
      P.group([it('语音控制', 'siri', '#0a84ff'), it('键盘', 'keyboard', '#8e8e93'), it('指针控制', 'mouse', '#0a84ff'), it('切换控制', 'gear', '#8e8e93')], { title: '动作' });
  } };

  const ACC = ['multicolor', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow', 'green', 'graphite'];
  PN.appearance = { title: '外观', keywords: 'appearance 深色 浅色 暗色 dark 强调色', live: ['appearance', 'accent'], render(S, P) {
    const a = S.settings.appearance;
    const thumb = (v, n) => '<div class="st-apr' + (a === v ? ' mx-sel' : '') + '" data-apr="' + v + '"><div class="st-apr-img st-apr-' + v + '"><i class="st-apr-win"><b></b></i><i class="st-apr-win2"><b></b></i></div><span>' + n + '</span></div>';
    return P.group([P.row('外观', '<div class="st-aprs">' + thumb('light', '浅色') + thumb('dark', '深色') + thumb('auto', '自动') + '</div>')], { cls: 'st-apr-group' }) +
      P.group([
        P.row('强调色', '<div class="mx-swatches">' + ACC.map(k => '<button class="mx-swatch' + (k === 'multicolor' ? ' mx-multi' : '') + (S.settings.accent === k ? ' mx-on' : '') + '" data-acc="' + k + '" title="' + NS.ACCENTS[k].name + '" style="' + (k === 'multicolor' ? '' : 'background:' + NS.ACCENTS[k].c) + '"></button>').join('') + '</div>', { sub: (NS.ACCENTS[S.settings.accent] || {}).name }),
        P.row('高亮颜色', P.pop(S, 'highlight', [['accent', '强调色'], ['blue', '蓝色'], ['purple', '紫色'], ['pink', '粉色'], ['red', '红色'], ['orange', '橙色'], ['yellow', '黄色'], ['green', '绿色'], ['graphite', '石墨色']])),
        P.row('边栏图标大小', P.pop(S, 'sidebarIcon', [['small', '小'], ['medium', '中'], ['large', '大']])),
        P.row('允许墙纸染色窗口', P.sw(S, 'wallpaperTint'))
      ]) +
      P.group([P.row('显示滚动条', '<div class="st-radios">' + [['auto', '根据鼠标或触控板自动显示'], ['scroll', '滚动时'], ['always', '始终']].map(([v, n]) => '<div class="mx-radio' + (S.settings.scrollbars === v ? ' mx-on' : '') + '" data-k="s:scrollbars" data-v="' + v + '"><span class="mx-box"></span>' + n + '</div>').join('') + '</div>'),
        P.row('点按滚动条', '<div class="st-radios"><div class="mx-radio mx-on" data-k="jump" data-v="0"><span class="mx-box"></span>跳至下一页</div><div class="mx-radio" data-k="jump" data-v="1"><span class="mx-box"></span>跳至所点按的位置</div></div>')]) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('?', 'class="mx-help"') + '</div>';
  }, bind(el, S) {
    el.querySelectorAll('[data-apr]').forEach(t => t.addEventListener('click', () => S.set('appearance', t.dataset.apr)));
    el.querySelectorAll('[data-acc]').forEach(t => t.addEventListener('click', () => S.set('accent', t.dataset.acc)));
  } };

  PN.siri = { title: 'Apple 智能与 Siri', keywords: 'siri', render(S, P) {
    return P.hero('siri', 'Apple 智能与 Siri', '你所在的地区暂不提供 Apple 智能。Siri 可以帮助你完成各种事情。') +
      P.group([P.row('询问 Siri', P.swv(false)), P.row('键盘快捷键', P.popv(['按住麦克风键', '按两下 Command 键', '关闭'], '按两下 Command 键')), P.row('语言', P.popv(['中文（普通话 - 中国大陆）', 'English (United States)'], '中文（普通话 - 中国大陆）')), P.row('Siri 声音', P.val('中文（普通话）（声音 2）') + P.btn('选择…'))]);
  } };

  PN.controlcenter = { title: '控制中心', keywords: 'control center 菜单栏 时钟 电池', live: ['batteryPct', 'showDate', 'showWeekday', 'showSeconds', 'clock24'], render(S, P) {
    const MBV = [['show', '在菜单栏中显示'], ['hide', '不在菜单栏中显示'], ['active', '处于活跃状态时显示']];
    const mod = (ic, c, n, v) => P.row(P.ic(ic, c) + ' ' + n, P.popv(['在菜单栏中显示', '不在菜单栏中显示', '处于活跃状态时显示'], v || '在菜单栏中显示'));
    return P.group([mod('wifi', '#0a84ff', 'Wi-Fi'), mod('bluetooth', '#0a84ff', '蓝牙', '不在菜单栏中显示'), mod('airdrop', '#0a84ff', '隔空投送', '不在菜单栏中显示'), mod('moon', '#5e5ce6', '专注模式', '处于活跃状态时显示'), P.row(P.ic('sun', '#0a84ff') + ' 显示器', P.pop(S, 'mbDisplay', MBV)), P.row(P.ic('speaker', '#ff2d55') + ' 声音', P.pop(S, 'mbSound', MBV))], { title: '控制中心模块' }) +
      P.group([P.row(P.ic('battery', '#34c759') + ' 电池', P.swv(true)), P.row('显示百分比', P.sw(S, 'batteryPct'))], { title: '其他模块' }) +
      P.group([P.row('显示日期', P.popv(['总是', '空间允许时', '永不'], S.settings.showDate ? '总是' : '永不'), { attr: 'data-date="1"' }), P.row('显示星期', P.sw(S, 'showWeekday')), P.row('24 小时制时间', P.sw(S, 'clock24')), P.row('显示秒', P.sw(S, 'showSeconds')), P.row('闪烁时间分隔符', P.swv(false))], { title: '菜单栏时钟' }) +
      P.group([P.row('自动隐藏和显示菜单栏', P.popv(['永不', '在全屏幕下', '总是'], '在全屏幕下')), P.row('最近使用的文稿、应用程序和服务器', P.popv(['5', '10', '15', '20', '30', '50', '无'], '10'))], { title: '菜单栏' });
  }, bind(el, S) {
    const d = el.querySelector('[data-date] select');
    if (d) d.addEventListener('change', () => S.set('showDate', d.value !== '永不'));
  } };
})();
