/* Win10 · 设置：系统 / 设备 / 网络 / 应用 / 帐户 / 时间 / 更新 页面 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const P = NS.settingsPages, esc = OSSim.u.esc;

  P.display = { group: 'system', title: '显示', icon: 'display', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('亮度', '更改内置显示器的亮度', S.slider('brightness', 10, 100, c.brightness)) + S.row('夜间模式', '', S.toggle('night', c.night)) +
      S.row('颜色强度', '', S.slider('nightStrength', 0, 100, c.nightStrength)) +
      '<h2>颜色滤镜</h2>' + S.row('应用颜色滤镜', '', S.toggle('filterOn', c.filterOn)) + S.row('选择滤镜', '', S.select('filter', [['gray', '灰度'], ['invert', '反转'], ['grayinv', '灰度反转'], ['deut', '红绿滤镜(绿色弱)'], ['prot', '红绿滤镜(红色弱)'], ['trit', '蓝黄滤镜']], c.filter)) +
      '<h2>缩放与布局</h2>' + S.row('分辨率', '', '<span>' + S.sys.ctx.screen.w + ' × ' + S.sys.ctx.screen.h + ' (推荐)</span>');
  } };
  P.sound = { group: 'system', title: '声音', icon: 'vol2', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('输出设备', '', '<span>扬声器 (BiliBiliOS Audio)</span>') + S.row('主音量', '', S.slider('volume', 0, 100, c.volume)) + S.row('静音', '', S.toggle('muted', c.muted)) + S.row('系统声音', '', S.toggle('sysSounds', c.sysSounds)) +
      S.row('测试', '播放一段提示音', '<button class="w10-btn" data-t>测试</button>');
    box.querySelector('[data-t]').onclick = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); g.gain.value = (S.sys.cfg().muted ? 0 : S.sys.cfg().volume / 100) * .3; o.frequency.value = 660; o.start(); o.stop(a.currentTime + .25); } catch (e) {} };
  } };
  P.notify = { group: 'system', title: '通知和操作', icon: 'note', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('获取来自应用和其他发送者的通知', '', S.toggle('notifyOn', c.notifyOn)) + S.row('通知出现时播放声音', '', S.toggle('notifySound', c.notifySound)) + S.row('通知显示时间', '', S.select('toastSecs', [[5, '5 秒'], [7, '7 秒'], [15, '15 秒'], [30, '30 秒']], c.toastSecs)) +
      S.row('专注助手', '', S.select('focus', [['off', '关'], ['priority', '仅优先通知'], ['alarms', '仅闹钟']], c.focus)) + S.row('发送测试通知', '', '<button class="w10-btn" data-t>发送</button>');
    box.querySelector('[data-t]').onclick = () => S.sys.notify({ title: '测试通知', body: '这是一条来自设置的通知。', app: 'settings' });
  } };
  P.power = { group: 'system', title: '电源和睡眠', icon: 'battery', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('屏幕', '关闭屏幕前的等待时间', S.select('screenOff', [[1, '1 分钟'], [5, '5 分钟'], [10, '10 分钟'], [0, '从不']], c.screenOff)) + S.row('睡眠', '进入睡眠状态前的等待时间', S.select('sleep', [[5, '5 分钟'], [15, '15 分钟'], [30, '30 分钟'], [0, '从不']], c.sleep)) +
      S.row('电源模式', '', S.select('powerPlan', [['saver', '节能'], ['balanced', '平衡'], ['perf', '高性能']], c.powerPlan));
  } };
  P.about = { group: 'system', title: '关于', icon: 'about', render(box, S) {
    const sys = S.sys, rows = [['设备名称', sys.cfg().pcName], ['处理器', 'Intel(R) Core(TM) i7-10700 CPU @ 2.90GHz'], ['已安装的 RAM', '16.0 GB'], ['系统类型', '64 位操作系统, 基于 x64 的处理器'], ['版本', 'Windows 10 专业版'], ['版本号', '22H2'], ['OS 内部版本', '19045.3693']];
    box.innerHTML = '<h2>设备规格</h2>' + rows.map(r => '<div class="ab"><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>').join('') + S.row('重命名这台电脑', '', '<button class="w10-btn" data-r>重命名电脑</button>') +
      '<p class="ab-n">界面复刻学习作品，与 Microsoft 无关。</p>';
    box.querySelector('[data-r]').onclick = async () => { const v = await sys.ui.prompt({ title: '重命名你的电脑', text: '输入新的电脑名称', value: sys.cfg().pcName }); if (v && /^[\w-]{1,15}$/.test(v)) { sys.set({ pcName: v.toUpperCase() }); P.about.render(box, S); } else if (v) sys.ui.msgbox({ title: '设置', icon: 'error', text: '名称只能包含字母、数字和连字符，且不超过 15 个字符。' }); };
  } };
  P.devices = { group: 'devices', title: '蓝牙和其他设备', icon: 'bluetooth', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('蓝牙', '', S.toggle('bt', c.bt)) + S.row('鼠标主按钮', '', S.select('mouseSwap', [['false', '左'], ['true', '右']], String(c.mouseSwap))) + S.row('滚动鼠标滚轮即可滚动', '', S.select('wheelLines', [[1, '1 行'], [3, '3 行'], [5, '5 行']], c.wheelLines));
  } };
  P.netstatus = { group: 'network', title: '状态', icon: 'wifi', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('WLAN', c.wifi && !c.airplane ? '已连接到 ' + c.wifiNet : '未连接', S.toggle('wifi', c.wifi)) + S.row('飞行模式', '', S.toggle('airplane', c.airplane)) + S.row('移动热点', '', S.toggle('hotspot', c.hotspot)) +
      S.row('网络名称', '', S.select('wifiNet', ['BiliBiliOS-5G', 'BiliBiliOS-Guest', 'ChinaNet-A1B2', 'Home-WiFi'].map(x => [x, x]), c.wifiNet));
    S.after = () => setTimeout(() => P.netstatus.render(box, S), 0);
  } };
  P.apps = { group: 'apps', title: '应用和功能', icon: 'apps', render(box, S, redraw) {
    const sys = S.sys, ids = (OSSim.storeApps && OSSim.storeApps.installed('win10')) || [];
    const builtin = Object.keys(NS.apps).filter(k => !NS.apps[k].hidden).map(k => [NS.apps[k].name, NS.apps[k].icon, null]);
    const store = ids.map(id => { const d = sys.appDef('sa:' + id); return d ? [d.name, 'sa:' + id, id] : null; }).filter(Boolean);
    box.innerHTML = '<h2>已安装的应用 (' + (builtin.length + store.length) + ')</h2>' + store.concat(builtin).map(a => '<div class="sr"><div class="sr-t" style="display:flex;gap:12px;align-items:center">' + NS.icon(a[1], 28) + '<div>' + esc(a[0]) + '<small>' + (a[2] ? '来自 Microsoft Store' : '系统组件') + '</small></div></div><div class="sr-c">' + (a[2] ? '<button class="w10-btn" data-u="' + a[2] + '">卸载</button>' : '') + '</div></div>').join('');
    box.addEventListener('click', async e => { const u = e.target.closest('[data-u]'); if (!u) return; const r = await sys.ui.msgbox({ title: '卸载', icon: 'warn', text: '此应用及其相关信息将被卸载。', buttons: ['卸载', '取消'] }); if (r === '卸载') { OSSim.storeApps.uninstall('win10', u.dataset.u); redraw(); } });
  } };
  P.accounts = { group: 'accounts', title: '你的信息', icon: 'user', render(box, S, redraw) {
    const sys = S.sys, u = sys.user();
    box.innerHTML = '<div class="acct">' + NS.avatarHtml(sys, 96) + '<div><b>' + esc(u.name) + '</b><div>本地帐户</div><div>管理员</div></div></div>' + S.row('用户名', '', '<button class="w10-btn" data-n>更改</button>') + S.row('登录密码', u.password ? '已设置' : '未设置', '<button class="w10-btn" data-p>' + (u.password ? '更改' : '添加') + '</button>');
    box.querySelector('[data-n]').onclick = async () => { const v = await sys.ui.prompt({ title: '更改用户名', text: '新的用户名', value: u.name }); if (v && v.trim()) { sys.setUser({ name: v.trim() }); redraw(); } };
    box.querySelector('[data-p]').onclick = async () => { const v = await sys.ui.prompt({ title: '登录密码', text: '输入新密码（留空 = 无密码）', password: true }); if (v != null) { sys.setUser({ password: v }); redraw(); } };
  } };
  P.datetime = { group: 'time', title: '日期和时间', icon: 'clock', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = '<div class="dt-big">' + OSSim.u.fmtDate(S.sys.now(), 'H:mm') + '<small>' + OSSim.u.fmtDate(S.sys.now(), 'YYYY年M月D日 dddd') + '</small></div>' + S.row('自动设置时间', '', S.toggle('autoTime', c.autoTime)) +
      (c.autoTime ? '' : S.row('手动设置日期和时间', '', '<input type="datetime-local" class="w10-input" data-dt><button class="w10-btn" data-set>更改</button>')) +
      S.row('时区', '', S.select('tz', [[480, '(UTC+08:00) 北京，重庆，香港'], [540, '(UTC+09:00) 东京'], [0, '(UTC) 协调世界时'], [-300, '(UTC-05:00) 东部时间'], [-480, '(UTC-08:00) 太平洋时间']], c.tz)) +
      S.row('日历中每周的第一天', '', S.select('firstDay', [[0, '星期日'], [1, '星期一']], c.firstDay)) + S.row('时间格式', '', S.select('shortTime', [['H:mm', '13:30'], ['h:mm A', '1:30 PM']], c.shortTime));
    const st = box.querySelector('[data-set]'); if (st) st.onclick = () => { const v = box.querySelector('[data-dt]').value; if (v) S.sys.set({ timeOffset: new Date(v).getTime() - Date.now() }); P.datetime.render(box, S); };
    S.after = k => { if (k === 'autoTime') P.datetime.render(box, S); };
  } };
  P.language = { group: 'time', title: '语言', icon: 'timelang', render(box, S) {
    box.innerHTML = S.row('Windows 显示语言', '', '<span>中文(中华人民共和国)</span>') + S.row('输入法', '', S.select('ime', [['zh', '微软拼音'], ['en', '美式键盘']], S.sys.cfg().ime));
  } };
  P.update = { group: 'update', title: 'Windows 更新', icon: 'update', render(box, S) {
    const c = S.sys.cfg(), t = c.lastCheck ? OSSim.u.fmtDate(new Date(c.lastCheck), 'YYYY年M月D日, H:mm') : '从未';
    box.innerHTML = '<div class="up-t">你使用的是最新版本</div><small>上次检查时间: ' + t + '</small><div><button class="w10-btn accent" data-c style="margin-top:12px">检查更新</button></div>' +
      S.row('暂停更新', '', S.select('updatesPaused', [[0, '未暂停'], [7, '暂停 7 天']], c.updatesPaused)) + S.row('重置此电脑', '清除所有设置与文件并重启', '<button class="w10-btn" data-w>开始</button>');
    box.querySelector('[data-c]').onclick = e => { e.target.textContent = '正在检查...'; e.target.disabled = true; setTimeout(() => { S.sys.set({ lastCheck: Date.now() }); P.update.render(box, S); }, 1500); };
    box.querySelector('[data-w]').onclick = async () => { const r = await S.sys.ui.msgbox({ title: '重置此电脑', icon: 'warn', text: '这将删除所有数据并恢复出厂设置。继续吗?', buttons: ['重置', '取消'], def: 1 }); if (r === '重置') S.sys.ctx.wipe(); };
  } };
})();
