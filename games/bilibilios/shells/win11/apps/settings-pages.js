/* Win11 · 设置：页面数据  NS.SPAGES = { id: { title, icon, group, rows:[...] } }
   行：{ t, d, ic, k(偏好键), type:'toggle'|'select'|'range'|'button'|'info'|'custom', opts, min, max, fn(sys,api,re), render(el,sys,api,re) } */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const T = (t, d, k, ic) => ({ t, d, k, ic, type: 'toggle' });
  const S = (t, d, k, opts, ic) => ({ t, d, k, opts, ic, type: 'select' });
  const R = (t, d, k, min, max, ic) => ({ t, d, k, min, max, ic, type: 'range' });
  const B = (t, d, label, fn, ic) => ({ t, d, label, fn, ic, type: 'button' });
  const I = (t, v) => ({ t, v, type: 'info' });
  const P = NS.SPAGES = {};
  const mem = () => Math.round(8 + 0);

  P.system = { title: '系统', icon: 'desktop', group: 'nav', rows: [
    { type: 'card' }, B('显示', '亮度、夜间模式、缩放与颜色', '打开', (s, a, re) => re('display'), 'desktop'), B('声音', '音量、静音', '打开', (s, a, re) => re('sound'), 'vol-3'),
    B('通知', '来自应用和系统的提醒', '打开', (s, a, re) => re('notify'), 'bell'), B('电源', '节能模式', '打开', (s, a, re) => re('power'), 'battery'), B('存储', '磁盘使用情况', '打开', (s, a, re) => re('storage'), 'hdd'), B('关于', '设备规格与重命名', '打开', (s, a, re) => re('about'), 'info')] };
  P.display = { title: '系统 > 显示', icon: 'desktop', rows: [
    R('亮度', '更改内置显示器的亮度', 'brightness', 10, 100, 'sun'), T('夜间模式', '使用暖色减少蓝光', 'night', 'nightlight'), R('夜间模式强度', '', 'nightStrength', 0, 100, 'nightlight'),
    S('缩放（文本大小）', '放大界面文字', 'textScale', [[100, '100%'], [110, '110%'], [125, '125%'], [150, '150%']], 'zoom'),
    S('颜色滤镜', '为色觉障碍用户提供', 'colorFilter', [['none', '无'], ['gray', '灰度'], ['invert', '反转'], ['grayinv', '灰度反转'], ['deuter', '红绿滤镜（绿色弱）'], ['protan', '红绿滤镜（红色弱）'], ['tritan', '蓝黄滤镜']], 'contrast')] };
  P.sound = { title: '系统 > 声音', icon: 'vol-3', rows: [R('主音量', '', 'volume', 0, 100, 'vol-3'), T('静音', '', 'muted', 'mute'), T('开机声音', '登录时播放', 'startupSound', 'music'), T('通知声音', '', 'notifySound', 'bell'),
    B('测试声音', '播放系统提示音', '播放', s => s.beep('notify'), 'play')] };
  P.notify = { title: '系统 > 通知', icon: 'bell', rows: [T('通知', '获取来自应用和其他发送者的通知', 'notify', 'bell'), T('勿扰', '不显示通知弹出', 'dnd', 'bell-off'), T('通知声音', '', 'notifySound', 'vol-2'),
    B('发送测试通知', '', '发送', s => s.notify({ title: '测试通知', body: '这是一条来自设置的测试通知。', app: 'settings' }), 'bell')] };
  P.power = { title: '系统 > 电源', icon: 'battery', rows: [T('节能模式', '降低透明效果以省电', 'saver', 'battery-saver'), I('电池', '100%（已接通电源）')] };
  P.storage = { title: '系统 > 存储', icon: 'hdd', rows: [{ type: 'custom', render(el, sys) {
    const F = sys.F; el.innerHTML = ['C:\\', 'D:\\'].map(d => { const m = F.measure(sys.fs, d), tot = 256 * 1073741824, pc = Math.max(1, Math.round(m.size / tot * 100)); return '<div class="sr-card"><div class="sr-t">' + F.driveLabel(d) + '</div><div class="w11-prog"><b style="width:' + pc + '%"></b></div><div class="sr-d">已用 ' + F.fmtSize(m.size) + '，共 256 GB</div></div>'; }).join('');
  } }, B('回收站', '', '清空回收站', (s, a) => s.bin.empty(), 'delete')] };
  P.about = { title: '系统 > 关于', icon: 'info', rows: [
    { type: 'custom', render(el, sys) { el.innerHTML = '<div class="sr-card"><div class="sr-t" style="font-size:20px">' + sys.pcName() + '</div><div class="sr-d">BiliBiliOS 虚拟设备</div></div>'; } },
    B('重命名这台电脑', '', '重命名', async (s, a, re) => { const n = await a.prompt({ title: '重命名你的电脑', text: '输入新的电脑名称：', value: s.pcName() }); if (n && /^[\w-]{1,15}$/.test(n)) { s.store.set('pcname', n); re(); } else if (n) a.msgbox({ icon: 'error', text: '名称只能包含字母、数字和连字符，长度不超过 15。' }); }, 'rename'),
    { type: 'sec', t: '设备规格' }, I('设备名称', 'BILIBILIOS-PC'), I('处理器', 'BiliBiliOS Virtual CPU @ 3.40 GHz'), I('机带 RAM', '16.0 GB'), I('系统类型', '64 位操作系统，基于 x64 的处理器'),
    { type: 'sec', t: 'Windows 规格' }, I('版本', 'Windows 11 专业版'), I('版本号', '24H2'), I('操作系统版本', '26100.2033'),
    I('说明', '此界面为复刻学习作品，与微软公司无关。'),
    B('恢复出厂设置', '清除所有设置与文件并重新启动', '重置', async (s, a) => { const r = await a.msgbox({ title: '重置此电脑', icon: 'warn', inst: '确定要重置吗？', text: '所有设置、文件和已安装应用都将被清除。', buttons: ['重置', '取消'] }); if (r === '重置') s.ctx.wipe(); }, 'restart')] };
  P.bluetooth = { title: '蓝牙和设备', icon: 'bluetooth', group: 'nav', rows: [T('蓝牙', '', 'bt', 'bluetooth'), I('已连接的设备', '无'), I('鼠标与键盘', '已连接（USB 输入设备）')] };
  P.network = { title: '网络和 Internet', icon: 'wifi', group: 'nav', rows: [T('WLAN', '', 'wifi', 'wifi'), T('飞行模式', '关闭所有无线通信', 'airplane', 'airplane'), T('移动热点', '', 'hotspot', 'hotspot'),
    S('当前网络', '', 'wifiNet', [['BiliBiliOS-5G', 'BiliBiliOS-5G'], ['BiliBiliOS-2.4G', 'BiliBiliOS-2.4G'], ['Guest', 'Guest']], 'wifi'), I('状态', '已连接，无 Internet 访问（模拟环境）')] };
  P.personalize = { title: '个性化', icon: 'brush', group: 'nav', rows: [
    { type: 'custom', render(el, sys) { el.innerHTML = '<div class="sr-prev"><div class="pv-wall" style="background-image:' + (sys.wallUrl ? 'url(\'' + sys.wallUrl + '\')' : 'none') + '"></div></div>'; } },
    B('背景', '壁纸、适应方式', '打开', (s, a, re) => re('background'), 'picture'), B('颜色', '模式、强调色、透明效果', '打开', (s, a, re) => re('colors'), 'brush'),
    B('锁屏界面', '锁屏壁纸', '打开', (s, a, re) => re('lock'), 'lock'), B('开始', '推荐内容、文件夹', '打开', (s, a, re) => re('start'), 'apps'), B('任务栏', '对齐方式、图标', '打开', (s, a, re) => re('taskbar'), 'task')] };
  P.background = { title: '个性化 > 背景', icon: 'picture', rows: [{ type: 'wall' }, S('选择适合你桌面图像的契合度', '', 'wallFit', [['fill', '填充'], ['fit', '适应'], ['stretch', '拉伸'], ['tile', '平铺'], ['center', '居中']], 'picture')] };
  P.colors = { title: '个性化 > 颜色', icon: 'brush', rows: [
    S('选择你的模式', '', 'mode', [['light', '浅色'], ['dark', '深色'], ['custom', '自定义']], 'moon'),
    { type: 'cond', when: p => p.mode === 'custom', rows: [S('选择默认 Windows 模式', '', 'sysMode', [['light', '浅色'], ['dark', '深色']], 'desktop'), S('选择默认应用模式', '', 'appMode', [['light', '浅色'], ['dark', '深色']], 'apps')] },
    T('透明效果', '窗口和图面显示为半透明', 'trans', 'layers'), T('动画效果', '', 'anim', 'play'), T('自动从背景选取主题色', '', 'accentAuto', 'picker'), { type: 'accent' },
    T('在“开始”和任务栏上显示主题色', '', 'accentBar', 'brush'), T('在标题栏和窗口边框上显示主题色', '', 'accentTitle', 'window')] };
  P.lock = { title: '个性化 > 锁屏界面', icon: 'lock', rows: [{ type: 'lockwall' }] };
  P.start = { title: '个性化 > 开始', icon: 'apps', rows: [T('显示最近添加的应用', '', 'startRecApps', 'star'), T('显示最近打开的项目', '', 'startRecent', 'history'), B('清除最近的文件列表', '', '清除', s => { s.store.set('recentFiles', []); s.emit('prefs', ['startRecent']); }, 'delete')] };
  P.taskbar = { title: '个性化 > 任务栏', icon: 'task', rows: [S('任务栏对齐方式', '', 'taskAlign', [['center', '居中'], ['left', '靠左']], 'task'), S('搜索', '', 'tbSearch', [['box', '搜索框'], ['icon', '仅搜索图标'], ['none', '隐藏']], 'search'),
    T('任务视图', '', 'tbTaskview', 'taskview'), T('小组件', '', 'tbWidgets', 'widgets'), T('在任务栏应用上显示徽章', '', 'tbBadges', 'bell'), T('在系统托盘时钟中显示秒', '', 'tbSecs', 'clock')] };
  P.apps = { title: '应用', icon: 'apps', group: 'nav', rows: [{ type: 'apps' }] };
  P.accounts = { title: '账户', icon: 'user', group: 'nav', rows: [{ type: 'custom', render(el, sys) { el.innerHTML = '<div class="sr-card" style="display:flex;gap:16px;align-items:center">' + NS.icon('avatar', 64) + '<div><div class="sr-t" style="font-size:18px">' + sys.userName() + '</div><div class="sr-d">本地帐户 · 管理员</div></div></div>'; } },
    B('锁定此电脑', '', '锁定', s => s.power('lock'), 'lock'), B('注销', '', '注销', s => s.power('logoff'), 'signout')] };
  P.time = { title: '时间和语言', icon: 'clock', group: 'nav', rows: [T('24 小时制', '任务栏时钟使用 24 小时格式', 'clock24', 'clock'), T('自动设置时间', '', 'autoTime', 'clock'), S('温度单位', '天气小组件', 'unitF', [[false, '摄氏度'], [true, '华氏度']], 'sun'),
    S('输入语言', '', 'ime', [['zh', '中文(简体)'], ['en', 'English']], 'language'), I('当前时间', () => new Date().toLocaleString('zh-CN'))] };
  P.access = { title: '辅助功能', icon: 'access', group: 'nav', rows: [S('文本大小', '', 'textScale', [[100, '100%'], [110, '110%'], [125, '125%'], [150, '150%']], 'text'), S('颜色滤镜', '', 'colorFilter', [['none', '无'], ['gray', '灰度'], ['invert', '反转']], 'contrast'), T('动画效果', '', 'anim', 'play'), T('透明效果', '', 'trans', 'layers')] };
  P.privacy = { title: '隐私和安全性', icon: 'shield', group: 'nav', rows: [T('位置服务', '', 'location', 'location'), I('Windows 安全中心', '没有威胁。'), I('设备加密', '已启用')] };
  P.update = { title: 'Windows 更新', icon: 'update', group: 'nav', rows: [B('检查更新', '', '检查更新', async (s, a) => { await a.msgbox({ title: 'Windows 更新', icon: 'info', text: '你使用的是最新版本。\n上次检查时间：' + new Date().toLocaleString('zh-CN') }); }, 'update'), I('当前版本', 'Windows 11 24H2')] };
})();
