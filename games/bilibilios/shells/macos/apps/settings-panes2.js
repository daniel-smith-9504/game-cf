/* ===========================================================
   系统设置 · 面板（二）：桌面与程序坞、显示器、屏幕保护程序、聚焦、墙纸、通知、声音、专注模式、屏幕使用时间、
   锁定屏幕、隐私与安全性、触控 ID 与密码、用户与群组、互联网账户、Game Center、钱包、键盘、鼠标、触控板、打印机
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;
  const PN = NS.setPanes = NS.setPanes || {};

  PN.dock = { title: '桌面与程序坞', keywords: 'dock 程序坞 桌面 台前调度 调度中心 最小化', live: ['dockMag', 'stage'], render(S, P) {
    return P.group([
      P.row('大小', P.sl('dockSize', 24, 110, { l: '小', r: '大' })),
      P.row('放大', (S.settings.dockMag ? P.sl('dockMagSize', S.settings.dockSize, 128, { l: '关', r: '大' }) : '') + P.sw(S, 'dockMag')),
      P.row('置于屏幕上的位置', P.pop(S, 'dockPos', [['left', '左'], ['bottom', '底部'], ['right', '右']])),
      P.row('最小化窗口时使用', P.pop(S, 'minimizeEffect', [['genie', '神奇效果'], ['scale', '缩放效果']])),
      P.row('连按窗口标题栏以', P.popv(['填充', '缩放', '最小化', '无操作'], '缩放')),
      P.row('将窗口最小化至应用程序图标', P.sw(S, 'minimizeToApp')),
      P.row('自动隐藏和显示程序坞', P.sw(S, 'dockAutohide')),
      P.row('弹跳打开应用程序', P.sw(S, 'dockBounce')),
      P.row('为打开的应用程序显示指示灯', P.sw(S, 'dockIndicators')),
      P.row('在程序坞中显示建议和最近使用的 App', P.sw(S, 'dockRecents'))
    ], { title: '程序坞' }) +
    P.group([
      P.row('显示项目', '<div class="st-checks"><div class="mx-check mx-on" data-k="dtshow"><span class="mx-box"></span>在桌面上</div><div class="mx-check" data-k="stshow"><span class="mx-box"></span>在台前调度中</div></div>'),
      P.row('点按墙纸以显示桌面', P.popv(['始终', '仅在台前调度中'], '仅在台前调度中'), { sub: '点按墙纸将移开所有窗口，以便你访问桌面项目和小组件。' }),
      P.row('台前调度', P.sw(S, 'stage') + P.btn('自定…'), { sub: '台前调度会将最近使用的窗口排列成单个条带，减少杂乱，同时可以快速访问。' })
    ], { title: '桌面与台前调度' }) +
    P.group([P.row('显示小组件', '<div class="st-checks"><div class="mx-check mx-on"><span class="mx-box"></span>在桌面上</div><div class="mx-check"><span class="mx-box"></span>在台前调度中</div></div>'), P.row('小组件样式', P.popv(['自动', '单色', '全彩'], '自动'))], { title: '小组件' }) +
    P.group([P.row('默认网页浏览器', P.popv(['Safari 浏览器'], 'Safari 浏览器')), P.row('选择标签页偏好', P.popv(['始终', '全屏幕时', '永不'], '全屏幕时')), P.row('关闭应用程序时询问是否保留更改', P.swv(false)), P.row('退出应用程序时关闭窗口', P.swv(true), { sub: '启用后，重新打开应用程序时不会恢复打开的文稿和窗口。' })], { title: '窗口' }) +
    P.group([P.row('将窗口拖移到屏幕边缘以平铺', P.swv(true)), P.row('将窗口拖移到菜单栏以填充屏幕', P.swv(true)), P.row('按住 Option 键并拖移窗口以平铺', P.swv(true)), P.row('平铺的窗口有间距', P.swv(true))], { title: '' }) +
    P.group([P.row('根据最近的使用情况自动重新排列空间', P.swv(false)), P.row('切换到某个应用程序时，会切换到包含该应用程序的打开窗口的空间', P.swv(true)), P.row('按应用程序将窗口成组', P.swv(false)), P.row('显示器具有单独的空间', P.swv(true))], { title: '调度中心' }) +
    '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('快捷键…') + P.btn('触发角…', 'data-a="hot"') + P.btn('?', 'class="mx-help"') + '</div>';
  }, bind(el, S) {
    const b = el.querySelector('[data-a="hot"]');
    b.addEventListener('click', () => S.alert({ icon: S.icon('settings', 64), title: '触发角', message: '左上：—　右上：—\n左下：—　右下：快速备忘录（复刻中未实现）' }));
  } };

  PN.displays = { title: '显示器', keywords: 'display 亮度 分辨率 夜览 原彩', live: ['nightShift'], render(S, P) {
    const res = ['更多空间', '', '默认', '', '更大字体'];
    return '<div class="st-disp-hero"><div class="st-disp-mon"><i style="background-image:url(&quot;' + S.wallpaperUrl(S.currentWallpaperId(), 300, 190) + '&quot;)"></i></div><b>内建显示器</b><span>13.6 英寸（2560 × 1664）</span></div>' +
      P.group([P.row('使用方式', '<div class="st-res">' + res.map((n, i) => '<div class="st-res-i' + (i === 2 ? ' mx-sel' : '') + '"><i style="--s:' + (0.62 + i * .1) + '"><b></b></i><span>' + n + '</span></div>').join('') + '</div>')]) +
      P.group([P.row('亮度', P.sl('brightness', .05, 1)), P.row('自动调节亮度', P.swv(true)), P.row('原彩显示', P.swv(true), { sub: '根据环境光线条件自动调整显示器，以在不同环境中保持一致的颜色。' })]) +
      P.group([P.row('预设', P.popv(['Apple XDR 显示屏（P3-1600 尼特）', '彩色 LCD'], '彩色 LCD')), P.row('刷新率', P.popv(['ProMotion', '60 赫兹'], '60 赫兹'))]) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('高级…') + P.btn('夜览…', 'data-a="night"') + P.btn('?', 'class="mx-help"') + '</div>';
  }, bind(el, S, P, api) {
    el.querySelector('[data-a="night"]').addEventListener('click', () => {
      const sh = api.sheet('<div class="mx-sheet-pad st-night"><div class="mx-group">' + P.row('定时', P.popv(['关闭', '自定', '日落到日出'], '日落到日出')) + P.row('打开直至明天', NS.ui.switchHtml(S.settings.nightShift, 'data-ns="1"')) + P.row('色温', '<div class="st-ns-bar"><span>较少暖色</span><i></i><span>更多暖色</span></div>') + '</div></div><div class="mx-sheet-btns"><button class="mx-btn mx-primary">完成</button></div>', { width: 440 });
      sh.el.querySelector('[data-ns]').addEventListener('click', e => { e.currentTarget.classList.toggle('mx-on'); S.set('nightShift', e.currentTarget.classList.contains('mx-on')); });
      sh.el.querySelector('.mx-primary').addEventListener('click', () => sh.close());
    });
    el.querySelectorAll('.st-res-i').forEach(r => r.addEventListener('click', () => { el.querySelectorAll('.st-res-i').forEach(x => x.classList.toggle('mx-sel', x === r)); }));
  } };

  const SAVERS = [['flurry', 'Flurry', 'radial-gradient(circle at 50% 55%, #ff5ab4 0, #7a4bff 18%, #0a0a2a 46%, #000 70%)'], ['drift', '漂移', 'linear-gradient(160deg,#0b1d3a,#1f6f8b 50%,#7fd3c7)'], ['hello', 'Hello', 'linear-gradient(135deg,#ff9a3c,#ff4f7b 45%,#7b5cff)'], ['shell', '贝壳', 'radial-gradient(circle at 30% 40%,#ffe2c2,#d9a07a 40%,#5a3b2c)'],
    ['monterey', 'Monterey', 'linear-gradient(160deg,#3a1c71,#d76d77 55%,#ffaf7b)'], ['album', '相册', 'linear-gradient(135deg,#34c759,#0a84ff)'], ['word', '每日一词', 'linear-gradient(180deg,#1c1c1e,#3a3a3c)'], ['message', '信息', 'linear-gradient(180deg,#2c2c2e,#000)']];
  PN.screensaver = { title: '屏幕保护程序', keywords: 'screensaver 屏保', live: ['screensaver'], render(S, P) {
    return '<div class="st-saver-prev" style="background:' + (SAVERS.find(s => s[0] === S.settings.screensaver) || SAVERS[0])[2] + '"><span>' + esc((SAVERS.find(s => s[0] === S.settings.screensaver) || SAVERS[0])[1]) + '</span></div>' +
      P.group([P.row('在所有空间中显示', P.swv(true)), P.row('与时钟一起显示', P.swv(false))]) +
      '<div class="mx-group-title">屏幕保护程序</div><div class="st-savers">' + SAVERS.map(s => '<div class="st-saver' + (S.settings.screensaver === s[0] ? ' mx-sel' : '') + '" data-sv="' + s[0] + '"><i style="background:' + s[2] + '"></i><span>' + s[1] + '</span></div>').join('') + '</div>' +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('预览', 'data-a="preview"') + P.btn('锁定屏幕设置…', 'data-go="lockscreen"') + '</div>';
  }, bind(el, S) {
    el.querySelectorAll('[data-sv]').forEach(t => t.addEventListener('click', () => S.set('screensaver', t.dataset.sv)));
    el.querySelector('[data-a="preview"]').addEventListener('click', () => {
      const s = SAVERS.find(x => x[0] === S.settings.screensaver) || SAVERS[0];
      const z = OSSim.u.h('<div class="mx-saver" style="background:' + s[2] + '"><div class="mx-saver-glow"></div><span>' + esc(s[1]) + '</span></div>');
      S.root.appendChild(z);
      const end = () => { z.remove(); document.removeEventListener('keydown', end, true); };
      setTimeout(() => { z.addEventListener('pointermove', end); z.addEventListener('pointerdown', end); document.addEventListener('keydown', end, true); }, 900);
    });
  } };

  PN.spotlight = { title: '聚焦', keywords: 'spotlight 搜索', render(S, P) {
    const cats = ['应用程序', '计算器', '联系人', '转换', '定义', '开发者', '文稿', '事件与提醒事项', '文件夹', '字体', '图像', '邮件与信息', '影片', '音乐', '其他', 'PDF 文稿', '演示文稿', 'Siri 建议', '电子表格', '系统设置', '提示', '网站'];
    return P.hero('spotlight', '聚焦', '聚焦可帮助你在 Mac 上快速查找内容，并显示来自互联网、音乐、App Store、地图位置等的建议。') +
      P.group(cats.map(c => P.row(c, P.swv(true))), { title: '搜索结果' }) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('搜索隐私…') + P.btn('?', 'class="mx-help"') + '</div>';
  } };

  PN.wallpaper = { title: '墙纸', keywords: 'wallpaper 壁纸 桌面背景', live: ['wallpaper', 'wallpaperDynamic', 'appearance'], render(S, P) {
    const list = (S.A.wallpapers || []).filter(w => w.for !== 'ios' && !/-dark$/.test(w.id));
    const cur = S.settings.wallpaper, meta = list.find(w => w.id === cur) || { name: cur };
    const dyn = list.filter(w => w.dark), pics = list.filter(w => !w.dark && !/^solid/.test(w.id)), solids = list.filter(w => /^solid/.test(w.id));
    const tile = w => '<div class="st-wp' + (w.id === cur ? ' mx-sel' : '') + '" data-wp="' + w.id + '" title="' + esc(w.name) + '"><i style="background-image:url(&quot;' + S.wallpaperUrl(w.id, 240, 150) + '&quot;)"></i></div>';
    return '<div class="mx-group st-wp-cur"><i style="background-image:url(&quot;' + S.wallpaperUrl(S.currentWallpaperId(), 320, 200) + '&quot;)"></i><div><b>' + esc(meta.name || '') + '</b>' +
      (meta.dark ? '<div class="st-wp-opt">' + NS.ui.popupHtml([{ v: 'dyn', label: '自动' }, { v: 'light', label: '浅色（静态）' }, { v: 'dark', label: '深色（静态）' }], S.settings.wallpaperDynamic ? 'dyn' : 'light', 'data-wpmode="1"') + '</div>' : '') +
      '<div class="st-wp-opt"><span>在屏幕保护程序中显示为墙纸</span>' + P.swv(false) + '</div><div class="st-wp-opt"><span>在所有空间中显示</span>' + P.swv(true) + '</div></div></div>' +
      '<div class="st-wp-sec"><div class="mx-group-title">动态墙纸</div><div class="st-wps">' + dyn.map(tile).join('') + '</div></div>' +
      '<div class="st-wp-sec"><div class="mx-group-title">图片</div><div class="st-wps">' + pics.map(tile).join('') + '</div></div>' +
      '<div class="st-wp-sec"><div class="mx-group-title">颜色</div><div class="st-wps st-wps-c">' + solids.map(tile).join('') + '</div></div>' +
      '<div class="st-btns st-btns-l">' + P.btn('添加文件夹或相册…', 'disabled') + '</div>';
  }, bind(el, S) {
    el.querySelectorAll('[data-wp]').forEach(t => t.addEventListener('click', () => S.set('wallpaper', t.dataset.wp)));
    const m = el.querySelector('[data-wpmode] select');
    if (m) m.addEventListener('change', () => {
      if (m.value === 'dyn') S.set('wallpaperDynamic', true);
      else { const meta = (S.A.wallpapers || []).find(w => w.id === S.settings.wallpaper); S.set({ wallpaperDynamic: false }); if (m.value === 'dark' && meta && meta.dark) S.set('wallpaper', meta.dark); }
    });
  } };

  PN.notifications = { title: '通知', keywords: 'notification 通知 横幅', render(S, P) {
    const apps = ['calendar', 'reminders', 'notes', 'music', 'safari', 'photos', 'terminal', 'weather', 'clock', 'appstore', 'finder'].filter(id => NS.apps[id]);
    return P.group([P.row('显示预览', P.pop(S, 'notifyPreview', [['always', '始终'], ['unlocked', '解锁时'], ['never', '永不']])), P.row('允许在显示器睡眠时显示通知', P.swv(false)), P.row('允许在屏幕锁定时显示通知', P.swv(true)), P.row('允许在镜像或共享显示器时显示通知', P.swv(false))], { title: '通知中心' }) +
      P.group(apps.map(id => P.row(S.icon(NS.apps[id].icon, 26) + ' ' + esc(NS.apps[id].name), '', { sub: '横幅、标记、声音', go: 'notifications' })), { title: '应用程序通知' });
  } };

  PN.sound = { title: '声音', keywords: 'sound 音量 提醒声', render(S, P) {
    return P.group([P.row('提醒声', P.popv(['Boop', 'Breeze', 'Bubble', 'Crystal', 'Funky', 'Heroine', 'Jump', 'Mezzo', 'Pebble', 'Pluck', 'Pong', 'Sonar', 'Sonumi', 'Submerge'], 'Boop') + '<span class="st-play">' + NS.symSvg('play', 10) + '</span>'), P.row('播放声音效果', P.popv(['所选声音输出设备', 'MacBook Air 扬声器'], 'MacBook Air 扬声器')), P.row('提醒音量', P.sl('alertVolume', 0, 1)),
      P.row('启动时播放声音', P.sw(S, 'startupSound')), P.row('播放用户界面声音效果', P.sw(S, 'soundEffects')), P.row('更改音量时播放反馈', P.swv(false))], { title: '声音效果' }) +
      P.group([P.row('输出音量', P.sl('volume', 0, 1) + '<span class="st-mute">' + NS.ui.switchHtml(S.settings.volume > 0.01, 'data-mute="1"') + '</span>'), P.row('平衡', P.sl('balance', 0, 1, { l: '左', r: '右' }))], { title: '输出与输入' }) +
      '<div class="st-seg-c">' + NS.ui.segHtml([{ v: 'out', label: '输出' }, { v: 'in', label: '输入' }], 'out') + '</div>' +
      '<div class="mx-group st-devtable"><div class="st-dt-h"><span>名称</span><span>类型</span></div><div class="st-dt-r mx-sel"><span>MacBook Air 扬声器</span><span>内建</span></div><div class="st-dt-r"><span>AirPods Pro</span><span>蓝牙</span></div></div>';
  }, bind(el, S) { const m = el.querySelector('[data-mute]'); m.addEventListener('click', () => { S.set('volume', m.classList.contains('mx-on') ? .55 : 0); }); } };

  PN.focus = { title: '专注模式', keywords: 'focus 勿扰 睡眠', live: ['focus'], render(S, P) {
    const mode = (n, ic, c, on, k) => P.row(P.ic(ic, c) + ' ' + n, k ? P.sw(S, k) : P.val(on ? '打开' : ''), { go: k ? null : 'focus' });
    return P.hero('focus', '专注模式', '专注模式可让你在需要集中注意力时减少干扰。在你开启某个专注模式时，会将通知静音并告诉他人。') +
      P.group([mode('勿扰模式', 'moon', '#5e5ce6', S.settings.focus, 'focus'), mode('睡眠', 'moon', '#30b0c7'), mode('个人', 'person', '#bf5af2'), mode('工作', 'doc', '#34c759')]) +
      '<div class="st-btns st-btns-l">' + P.btn('添加专注模式…') + '</div>' +
      P.group([P.row('跨设备共享', P.swv(true), { sub: '在一台设备上打开专注模式时，也会在你的其他设备上打开该专注模式。' }), P.row('专注模式状态', P.val('打开'), { go: 'focus' })]);
  } };

  PN.screentime = { title: '屏幕使用时间', keywords: 'screen time', render(S, P) {
    const days = ['日', '一', '二', '三', '四', '五', '六'], d = new Date().getDay();
    return '<div class="mx-group st-stime"><div class="st-st-top"><div><span>日平均</span><b>5小时 12分钟</b></div><span class="st-st-pct">' + NS.symSvg('chev-down', 9) + ' 比上周减少 8%</span></div>' +
      '<div class="st-st-chart">' + days.map((n, i) => '<div><i style="height:' + (35 + ((i * 37) % 55)) + '%" class="' + (i === d ? 'st-today' : '') + '"></i><span>' + n + '</span></div>').join('') + '</div></div>' +
      P.group([P.row(P.ic('chart', '#5e5ce6') + ' App 与网站活动', '', { go: 'screentime', sub: '获取 App 和网站使用情况、通知、拿起设备次数等的详细信息' }), P.row(P.ic('bell', '#ff3b30') + ' 通知', '', { go: 'screentime' }), P.row(P.ic('arrow-up-circle', '#ff9500') + ' 拿起次数', '', { go: 'screentime' })]) +
      P.group([P.row(P.ic('moon', '#5e5ce6') + ' 停用时间', P.val('关闭'), { go: 'screentime' }), P.row(P.ic('hourglass', '#ff9500') + ' App 限额', '', { go: 'screentime' }), P.row(P.ic('shield', '#ff3b30') + ' 内容与隐私', '', { go: 'screentime' })], { title: '限制使用' });
  } };

  PN.lockscreen = { title: '锁定屏幕', keywords: 'lock 锁屏 密码 屏保', render(S, P) {
    const t = ['永不', '1 分钟', '2 分钟', '5 分钟', '10 分钟', '20 分钟', '30 分钟', '1 小时'];
    return P.group([P.row('不活跃时启动屏幕保护程序', P.popv(t, '20 分钟')), P.row('使用电池供电且不活跃时关闭显示器', P.popv(t, '2 分钟')), P.row('使用电源适配器供电且不活跃时关闭显示器', P.popv(t, '10 分钟')),
      P.row('屏幕保护程序启动或显示器关闭后需要密码', P.popv(['立即', '5 秒钟后', '1 分钟后', '5 分钟后', '15 分钟后', '1 小时后', '8 小时后'], '立即'))]) +
      P.group([P.row('在锁定屏幕上显示大号时钟', P.popv(['在屏幕保护程序和锁定屏幕上', '仅在锁定屏幕上', '永不'], '在屏幕保护程序和锁定屏幕上')), P.row('锁定时显示信息', P.swv(false))]) +
      P.group([P.row('登录窗口显示为', '<div class="st-radios"><div class="mx-radio mx-on"><span class="mx-box"></span>用户列表</div><div class="mx-radio"><span class="mx-box"></span>名称和密码</div></div>'), P.row('显示"睡眠"、"重新启动"和"关机"按钮', P.swv(true)), P.row('显示密码提示', P.swv(false))], { title: '切换用户时' }) +
      '<div class="st-btns st-btns-l">' + P.btn('立即锁定屏幕', 'data-a="lock"') + '</div>';
  }, bind(el, S) { el.querySelector('[data-a="lock"]').addEventListener('click', () => S.lock()); } };

  PN.privacy = { title: '隐私与安全性', keywords: 'privacy security 定位 摄像头 麦克风', render(S, P) {
    const it = (n, ic, c) => P.row(P.ic(ic, c) + ' ' + n, '', { go: 'privacy' });
    return P.group([it('定位服务', 'location', '#0a84ff'), it('通讯录', 'person', '#8e8e93'), it('日历', 'calendar', '#ff3b30'), it('提醒事项', 'list-bullet', '#ff9500'), it('照片', 'photo', '#ff9500'), it('蓝牙', 'bluetooth', '#0a84ff'), it('麦克风', 'siri', '#ff9500'), it('摄像头', 'film', '#34c759'), it('辅助功能', 'accessibility', '#0a84ff'), it('完全磁盘访问权限', 'hd', '#8e8e93'), it('文件和文件夹', 'folder', '#0a84ff')], { title: '隐私' }) +
      P.group([P.row('允许从以下位置下载的应用程序', '<div class="st-radios"><div class="mx-radio"><span class="mx-box"></span>App Store</div><div class="mx-radio mx-on"><span class="mx-box"></span>App Store 和已知开发者</div></div>'), P.row(P.ic('lock', '#1d1d1f') + ' 文件保险箱', P.val('打开'), { go: 'privacy' }), P.row(P.ic('shield', '#ff9500') + ' 锁定模式', P.val('关闭'), { go: 'privacy' })], { title: '安全性' });
  } };

  PN.touchid = { title: '触控 ID 与密码', keywords: 'touch id 密码 指纹 password', render(S, P) {
    return '<div class="st-touchid"><div class="st-finger">' + NS.symSvg('touchid', 40) + '</div><div class="st-finger st-finger-add">' + NS.symSvg('plus', 26) + '<span>添加指纹</span></div></div>' +
      P.group([P.row('使用触控 ID 解锁 Mac', P.swv(true)), P.row('使用触控 ID 进行 Apple Pay', P.swv(true)), P.row('使用触控 ID 进行 iTunes Store、App Store 和 Apple 图书', P.swv(true)), P.row('使用触控 ID 自动填充密码', P.swv(true))], { title: '触控 ID' }) +
      P.group([P.row('登录密码', P.val(S.settings.password ? '已设置' : '未设置（输入任意内容即可登录）') + P.btn('更改…', 'data-a="pw"'))], { title: '密码' });
  }, bind(el, S, P, api, st) {
    el.querySelector('[data-a="pw"]').addEventListener('click', () => {
      const sh = api.sheet('<div class="mx-sheet-pad st-pw"><b>更改密码</b>' + (S.settings.password ? '<label>旧密码：<input class="mx-field" type="password" data-f="old"></label>' : '') + '<label>新密码：<input class="mx-field" type="password" data-f="n1"></label><label>验证：<input class="mx-field" type="password" data-f="n2"></label><p class="st-pw-err"></p></div><div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn mx-primary" data-x="1">更改密码</button></div>', { width: 380 });
      const f = k => sh.el.querySelector('[data-f="' + k + '"]');
      sh.el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
      sh.el.addEventListener('click', e => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === '0') { sh.close(); return; }
        const err = sh.el.querySelector('.st-pw-err');
        if (S.settings.password && f('old').value !== S.settings.password) { err.textContent = '旧密码不正确。'; return; }
        if (f('n1').value !== f('n2').value) { err.textContent = '两次输入的新密码不一致。'; return; }
        S.set('password', f('n1').value); sh.close(); st.refresh();
        S.notify({ app: 'settings', title: '密码已更改', body: f('n1').value ? '下次登录时请使用新密码。' : '已移除密码，登录时输入任意内容即可。' });
      });
    });
  } };

  PN.users = { title: '用户与群组', keywords: 'users 用户 账户 群组', live: ['userName'], render(S, P) {
    return P.group([P.row(S.A.avatar({ size: 34, name: S.settings.userName }).replace('<svg', '<svg class="st-uav"') + ' <span><b>' + esc(S.settings.userName) + '</b><span class="mx-sub">管理员</span></span>', P.btn('ⓘ', 'class="st-info-btn" data-a="info"')), P.row('<span class="st-guest">' + NS.symSvg('person', 18) + '</span> 客人用户', P.val('关闭') + P.btn('ⓘ', 'class="st-info-btn"'))]) +
      '<div class="st-btns st-btns-l">' + P.btn('添加用户…', 'disabled') + '<span class="mx-grow"></span>' + P.btn('?', 'class="mx-help"') + '</div>' +
      P.group([P.row('自动以此身份登录', P.popv(['关闭', S.settings.userName], '关闭')), P.row('网络账户服务器', P.btn('编辑…', 'disabled'))]);
  }, bind(el, S, P, api) {
    el.querySelector('[data-a="info"]').addEventListener('click', async () => {
      const r = await api.alert({ icon: S.A.avatar({ size: 64, name: S.settings.userName }), title: '用户全名', input: { value: S.settings.userName }, buttons: ['好', { label: '取消', cancel: true }] });
      if (r.index === 0 && r.value && r.value.trim()) S.set({ userName: r.value.trim(), computerName: r.value.trim() + '的MacBook Air' });
    });
  } };

  ['accounts', 'gamecenter', 'wallet', 'printers'].forEach(k => {
    const d = { accounts: ['互联网账户', '为邮件、通讯录、日历等应用添加账户。'], gamecenter: ['Game Center', '登录以和朋友一起玩游戏、追踪成就。'], wallet: ['钱包与 Apple Pay', '在 Mac 上使用 Apple Pay 安全便捷地付款。'], printers: ['打印机与扫描仪', '没有可用的打印机。'] }[k];
    PN[k] = { title: d[0], render(S, P) { return P.hero(k, d[0], d[1]) + P.group([P.row(k === 'printers' ? '默认打印机' : '账户', P.val(k === 'printers' ? '上次使用的打印机' : '无'))]) + '<div class="st-btns st-btns-l">' + P.btn(k === 'printers' ? '添加打印机、扫描仪或传真…' : '添加账户…', 'disabled') + '</div>'; } };
  });

  PN.keyboard = { title: '键盘', keywords: 'keyboard 输入法 快捷键', render(S, P) {
    return P.group([P.row('按键重复速率', P.sl('keyRepeat', 0, 10, { l: '关', r: '快', ticks: 8 })), P.row('重复前延迟', P.sl('keyDelay', 0, 10, { l: '长', r: '短', ticks: 6 })), P.row('在弱光下调整键盘亮度', P.swv(true)), P.row('键盘亮度', P.sl('kbBright', 0, 1)), P.row('按下 🌐 键时', P.popv(['更改输入法', '显示表情与符号', '开始听写', '无操作'], '更改输入法')), P.row('键盘导航', P.swv(false), { sub: '使用键盘导航在控件之间移动焦点。按下 Tab 键前移焦点，按下 Shift Tab 键后移焦点。' })]) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('键盘快捷键…') + '</div>' +
      P.group([P.row('输入法', P.val('简体拼音、ABC') + P.btn('编辑…')), P.row('在菜单栏中显示输入法菜单', P.swv(true))], { title: '文本输入' }) +
      P.group([P.row('听写', P.swv(false), { sub: '在可输入文本的任何位置使用听写。' }), P.row('语言', P.val('普通话（中国大陆）'))], { title: '听写' });
  } };
  PN.mouse = { title: '鼠标', keywords: 'mouse 鼠标 跟踪速度 自然滚动', render(S, P) {
    return '<div class="st-mouse">' + NS.symSvg('mouse', 70) + '</div>' + P.group([P.row('跟踪速度', P.sl('mouseSpeed', 0, 1, { l: '慢', r: '快', ticks: 10 })), P.row('自然滚动', P.sw(S, 'naturalScroll'), { sub: '内容会跟踪手指移动' }), P.row('辅助点按', P.popv(['点按右侧', '点按左侧', '关闭'], '点按右侧')), P.row('滚动速度', P.sl('scrollSpeed', 0, 1, { l: '慢', r: '快', ticks: 8 })), P.row('连按速度', P.sl('dblSpeed', 0, 1, { l: '慢', r: '快', ticks: 11 }))]) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('高级…') + P.btn('设置蓝牙鼠标…') + '</div>';
  } };
  PN.trackpad = { title: '触控板', keywords: 'trackpad 触控板 轻点 手势', render(S, P) {
    return '<div class="st-seg-c">' + NS.ui.segHtml([{ v: 'a', label: '光标与点按' }, { v: 'b', label: '滚动缩放' }, { v: 'c', label: '更多手势' }], 'a', 'data-tp="1"') + '</div>' +
      '<div class="st-tp-demo"><div class="st-tp-pad"><i></i></div></div>' +
      P.group([P.row('跟踪速度', P.sl('mouseSpeed', 0, 1, { l: '慢', r: '快', ticks: 10 })), P.row('点按', P.popv(['轻', '中', '重'], '中')), P.row('强制点按和触觉反馈', P.swv(true)), P.row('查询与数据检测器', P.popv(['用一个手指用力点按', '用三个手指轻点', '关闭'], '用一个手指用力点按')), P.row('辅助点按', P.popv(['双指点按或轻点', '在右下角点按', '在左下角点按', '关闭'], '双指点按或轻点')), P.row('轻点来点按', P.sw(S, 'tapToClick'))]) +
      '<div class="st-btns"><span class="mx-grow"></span>' + P.btn('设置蓝牙触控板…') + P.btn('?', 'class="mx-help"') + '</div>';
  } };
})();
