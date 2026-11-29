/* ===========================================================
   Win7 · 控制面板（类别视图 + 各子页面框架）
   页面注册：NS.cpPages[id] = { title, parent, icon, side: cp => [...] , render(el, cp, args) }
   个性化/系统等页面在 personalize.js、system.js 里注册
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc, h } = OSSim.u;
  const P = NS.cpPages = NS.cpPages || {};

  const CATS = [
    { id: 'cat-sys', name: '系统和安全', icon: 'cp-system', links: [['查看您的计算机状态', 'action'], ['备份您的计算机', 'backup'], ['查找并解决问题', 'action']],
      items: [['操作中心', 'action', 'tray-flag-c'], ['Windows 防火墙', 'firewall', 'shield'], ['系统', 'system', 'computer'], ['Windows Update', 'update', 'shield'], ['电源选项', 'power', 'devices'], ['备份和还原', 'backup', 'drive']] },
    { id: 'cat-net', name: '网络和 Internet', icon: 'cp-network', links: [['查看网络状态和任务', 'network'], ['选择家庭组和共享选项', 'homegroup']],
      items: [['网络和共享中心', 'network', 'network'], ['家庭组', 'homegroup', 'cp-users'], ['Internet 选项', 'inetopt', 'ie']] },
    { id: 'cat-hw', name: '硬件和声音', icon: 'cp-hardware', links: [['查看设备和打印机', 'devices'], ['调整系统音量', 'sound']],
      items: [['设备和打印机', 'devices', 'devices'], ['声音', 'sound', 'cp-hardware'], ['电源选项', 'power', 'devices'], ['显示', 'display', 'control']] },
    { id: 'cat-prog', name: '程序', icon: 'cp-programs', links: [['卸载程序', 'programs'], ['获取程序', 'getprog']],
      items: [['程序和功能', 'programs', 'cp-programs'], ['获取程序', 'getprog', 'setup'], ['默认程序', 'defaults', 'defaults'], ['桌面小工具', 'gadgets-cp', 'gadgets']] },
    { id: 'cat-user', name: '用户帐户和家庭安全', icon: 'cp-users', links: [['更改帐户图片', 'users'], ['更改 Windows 密码', 'users']],
      items: [['用户帐户', 'users', 'cp-users']] },
    { id: 'cat-look', name: '外观和个性化', icon: 'cp-appearance', links: [['更改主题', 'personalize'], ['更改桌面背景', 'background'], ['调整屏幕分辨率', 'display']],
      items: [['个性化', 'personalize', 'personalize'], ['显示', 'display', 'control'], ['桌面小工具', 'gadgets-cp', 'gadgets'], ['任务栏和「开始」菜单', 'taskbar', 'control'], ['轻松访问中心', 'ease', 'cp-ease'], ['文件夹选项', 'folderopts', 'folder'], ['字体', 'fonts', 'file-doc']] },
    { id: 'cat-clock', name: '时钟、语言和区域', icon: 'cp-clock', links: [['更改日期、时间或数字格式', 'region']],
      items: [['日期和时间', 'datetime', 'cp-clock'], ['区域和语言', 'region', 'cp-network']] },
    { id: 'cat-ease', name: '轻松访问', icon: 'cp-ease', links: [['启用高对比度', 'ease'], ['优化视频显示', 'ease']],
      items: [['轻松访问中心', 'ease', 'cp-ease']] }
  ];
  NS.CP_CATS = CATS;
  NS.CP_ITEMS = [];
  CATS.forEach(c => c.items.forEach(it => { if (!NS.CP_ITEMS.some(x => x.page === it[1])) NS.CP_ITEMS.push({ name: it[0], page: it[1], icon: it[2] === 'tray-flag-c' ? 'shield' : it[2], cat: c.id }); }));
  const catOf = page => { const c = CATS.find(c => c.items.some(i => i[1] === page)); return c ? c.id : 'home'; };

  /* ---------- 通用小部件 ---------- */
  NS.cpHead = (t, sub) => '<h1 class="cp-h1">' + esc(t) + '</h1>' + (sub ? '<p class="cp-sub">' + sub + '</p>' : '');
  NS.cpSec = t => '<h2 class="cp-h2">' + esc(t) + '</h2>';
  NS.cpBtns = btns => '<div class="cp-btns">' + btns.map((b, i) => '<button class="' + (i === 0 ? 'default ' : '') + 'cp-b' + i + '">' + esc(b) + '</button>').join('') + '</div>';

  /* ---------- 页面：主页（类别） ---------- */
  P.home = {
    title: '控制面板', icon: 'control',
    render(el, cp) {
      el.innerHTML = '<div class="cp-home"><div class="cp-hrow">' + NS.cpHead('调整计算机的设置') + '<div class="cp-viewby">查看方式: <a class="w7-link" data-a="view">类别 ▾</a></div></div><div class="cp-cats">' +
        CATS.map(c => '<div class="cp-cat">' + NS.icon(c.icon, 48) + '<div><a class="cp-cat-t" data-p="' + c.id + '">' + esc(c.name) + '</a>' +
          c.links.map(l => '<a class="cp-cat-l" data-p="' + l[1] + '">' + esc(l[0]) + '</a>').join('') + '</div></div>').join('') + '</div></div>';
      el.querySelector('[data-a="view"]').onclick = e => cp.sys.ui.menu([{ label: '类别(C)', radio: true, checked: true }, { label: '大图标(L)', radio: true, action: () => cp.go('all') }, { label: '小图标(S)', radio: true, action: () => cp.go('all') }], { anchor: e.currentTarget });
    }
  };
  P.all = {
    title: '所有控制面板项', parent: 'home', icon: 'control',
    render(el, cp) {
      const items = NS.CP_ITEMS.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      el.innerHTML = '<div class="cp-hrow">' + NS.cpHead('调整计算机的设置') + '<div class="cp-viewby">查看方式: <a class="w7-link" data-a="view">小图标 ▾</a></div></div><div class="cp-all">' +
        items.map(i => '<a class="cp-ai" data-p="' + i.page + '">' + NS.icon(i.icon, 16) + '<span>' + esc(i.name) + '</span></a>').join('') + '</div>';
      el.querySelector('[data-a="view"]').onclick = e => cp.sys.ui.menu([{ label: '类别(C)', radio: true, action: () => cp.go('home') }, { label: '小图标(S)', radio: true, checked: true }], { anchor: e.currentTarget });
    }
  };
  CATS.forEach(c => {
    P[c.id] = {
      title: c.name, parent: 'home', icon: c.icon,
      side: () => [['控制面板主页', 'home']].concat(CATS.map(x => [x.name, x.id, x.id === c.id])),
      render(el) {
        el.innerHTML = '<div class="cp-catpage">' + c.items.map(it => '<div class="cp-ci">' + NS.icon(it[2] === 'tray-flag-c' ? 'shield' : it[2], 48) + '<div><a class="cp-cat-t" data-p="' + it[1] + '">' + esc(it[0]) + '</a>' +
          (SUBLINKS[it[1]] || []).map(l => '<a class="cp-cat-l" data-p="' + (l[1] || it[1]) + '">' + esc(l[0]) + '</a>').join('') + '</div></div>').join('') + '</div>';
      }
    };
  });
  const SUBLINKS = {
    action: [['查看您的计算机状态并解决问题']], firewall: [['检查防火墙状态'], ['打开或关闭 Windows 防火墙']], system: [['查看 RAM 的大小和处理器速度'], ['检查 Windows 体验指数', 'wei'], ['查看该计算机的名称']],
    update: [['启用或禁用自动更新'], ['检查更新']], power: [['选择电源计划'], ['更改关闭显示器的时间']], backup: [['备份您的计算机'], ['从备份还原文件']],
    network: [['查看网络状态和任务'], ['疑难解答']], homegroup: [['查看家庭组']], inetopt: [['更改主页'], ['删除浏览的历史记录']],
    devices: [['查看设备和打印机']], sound: [['调整系统音量']], display: [['调整屏幕分辨率'], ['识别显示器']],
    programs: [['卸载程序']], getprog: [['从软件库下载并安装程序']], defaults: [['始终使用指定的程序打开此文件类型', 'assoc'], ['设置默认程序', 'setdef']],
    users: [['更改帐户图片'], ['更改 Windows 密码']], personalize: [['更改主题'], ['更改桌面背景', 'background'], ['更改半透明窗口颜色', 'color'], ['更改桌面图标', 'desktopicons']],
    taskbar: [['自动隐藏任务栏'], ['自定义通知区域图标', 'tray']], datetime: [['查看日期和时间']], region: [['更改日期、时间或数字格式']],
    ease: [['启用高对比度'], ['关闭不必要的动画']], 'gadgets-cp': [['向桌面添加小工具']], folderopts: [['显示隐藏的文件和文件夹']], fonts: [['预览字体']]
  };

  const home3 = () => [['控制面板主页', 'home']];
  /* ---------- 获取程序：打开本地程序「软件下载」（softdl.js）。带 launch 的页面被点击时只启动程序、不离开当前页 ---------- */
  P.getprog = {
    title: '获取程序', icon: 'setup', parent: 'cat-prog',
    launch: cp => cp.sys.launch('softdl'),
    render(el, cp) { cp.go('cat-prog', {}, true); cp.sys.launch('softdl'); }
  };
  /* ---------- 程序和功能（含从「软件下载」安装的程序，可真正卸载） ---------- */
  P.programs = {
    title: '程序和功能', icon: 'cp-programs', parent: 'cat-prog', side: () => [['控制面板主页', 'home'], ['获取新程序', 'getprog'], ['默认程序', 'defaults'], ['桌面小工具', 'gadgets-cp']],
    render(el, cp) {
      const sys = cp.sys;
      const builtin = [['Internet Explorer 8', 'Microsoft Corporation', '', 'ie'], ['Windows Media Player 12', 'Microsoft Corporation', '', 'wmp'], ['BiliBiliOS Windows 7 界面复刻', 'BiliBiliOS', '2.3 MB', 'winver'], ['桌面小工具平台', 'BiliBiliOS', '1.2 MB', 'gadgets'], ['虚拟机', 'BiliBiliOS', '3.4 MB', 'vpc']];
      const S = OSSim.storeApps, inst = S ? S.installed('win7').map(id => S.get(id)) : [];
      const meta = sys.store.get('installMeta', {});
      let sel = null;
      el.innerHTML = NS.cpHead('卸载或更改程序', '若要卸载程序，请从列表中将其选中，然后单击「卸载」。') +
        '<div class="cp-tb"><span class="ex-cb pg-un" style="display:none">卸载</span></div><div class="cp-tbl"><div class="cp-tr cp-th"><span>名称</span><span>发布者</span><span>安装时间</span><span>大小</span></div>' +
        inst.map(a => '<div class="cp-tr" data-sa="' + a.id + '"><span><img class="w7-ico" width="16" height="16" src="' + NS.storeIconUrl(a.id) + '">' + esc(a.name) + '</span><span>' + esc(a.developer) + '</span><span>' + new Date((meta[a.id] || {}).time || Date.now()).toLocaleDateString('zh-CN') + '</span><span>' + esc(a.size) + '</span></div>').join('') +
        builtin.map(p => '<div class="cp-tr" data-sys="1"><span>' + NS.icon(p[3], 16) + esc(p[0]) + '</span><span>' + esc(p[1]) + '</span><span>' + new Date(sys.bootTime).toLocaleDateString('zh-CN') + '</span><span>' + p[2] + '</span></div>').join('') + '</div>' +
        '<div class="cp-det">' + NS.icon('cp-programs', 32) + '<span class="pg-det">当前安装的程序<br>已安装 ' + (inst.length + builtin.length) + ' 个程序</span></div>';
      const un = el.querySelector('.pg-un');
      el.querySelectorAll('.cp-tr:not(.cp-th)').forEach(r => r.addEventListener('click', () => {
        el.querySelectorAll('.cp-tr').forEach(x => x.classList.toggle('sel', x === r));
        sel = r.getAttribute('data-sa');
        un.style.display = sel ? '' : 'none';
        el.querySelector('.pg-det').innerHTML = sel ? esc(S.get(sel).name) + '　' + esc(S.get(sel).developer) + '<br>产品版本: ' + esc(S.get(sel).version) + '　大小: ' + esc(S.get(sel).size) : esc(r.textContent) + '<br>这是 Windows 的组成部分，不能卸载。';
      }));
      const uninstall = () => { if (sel) NS.uninstallStoreApp(sys, sel, cp.win).then(ok => { if (ok) cp.refresh(); }); };
      un.onclick = uninstall;
      el.querySelectorAll('.cp-tr[data-sa]').forEach(r => r.addEventListener('dblclick', uninstall));
    }
  };
  /* ---------- 网络和共享中心 ---------- */
  P.network = {
    title: '网络和共享中心', icon: 'network', parent: 'cat-net', side: () => [['控制面板主页', 'home'], null, ['另请参阅'], ['家庭组', 'homegroup'], ['Internet 选项', 'inetopt'], ['Windows 防火墙', 'firewall']],
    render(el, cp) {
      const sys = cp.sys;
      el.innerHTML = NS.cpHead('查看基本网络信息并设置连接') +
        '<div class="cp-netmap"><div>' + NS.icon('computer', 48) + '<span>' + esc(sys.pcName()) + '<br><small>(此计算机)</small></span></div><i></i><div>' + NS.icon('network', 48) + '<span>网络</span></div><i></i><div>' + NS.icon('cp-network', 48) + '<span>Internet</span></div></div>' +
        NS.cpSec('查看活动网络') + '<div class="cp-actnet">' + NS.icon('cp-users', 48) + '<div><b>网络</b><br>家庭网络</div><div class="kv"><span>访问类型:</span><span>Internet</span><span>连接:</span><span>无线网络连接 (BiliBiliOS-WiFi)</span></div></div>' +
        NS.cpSec('更改网络设置') + '<div class="cp-task"><a class="w7-link" data-n="conn">连接到网络</a></div><div class="cp-task"><a class="w7-link" data-p="homegroup">选择家庭组和共享选项</a></div><div class="cp-task"><a class="w7-link" data-n="diag">疑难解答</a></div>';
      el.querySelector('[data-n="conn"]').onclick = () => sys.showFly && sys.showFly('net');
      el.querySelector('[data-n="diag"]').onclick = () => sys.ui.dialog({ title: 'Windows 网络诊断', owner: cp.win, w: 400, render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:10px;padding:18px 20px"><span class="t">正在检测问题...</span><div role="progressbar"><div style="width:0%"></div></div></div><div class="w7-dlg-btns"><button class="x">关闭</button></div></div>';
        let p = 0; const bar = b.querySelector('[role=progressbar] div');
        const t = setInterval(() => { p += 20; bar.style.width = p + '%'; if (p >= 100) { clearInterval(t); b.querySelector('.t').innerHTML = '<b style="font-weight:400;color:#1e3287;font-size:14px">疑难解答已完成</b><br>疑难解答未能确定问题。网络连接正常：无线网络连接已连接到 Internet。'; } }, 400);
        b.querySelector('.x').onclick = () => { clearInterval(t); done(true); };
      } });
    }
  };
  /* ---------- 设备和打印机 ---------- */
  P.devices = {
    title: '设备和打印机', icon: 'devices', parent: 'cat-hw',
    render(el, cp) {
      const sys = cp.sys;
      const devs = [[sys.pcName(), 'computer', '计算机', 'BiliBiliOS Virtual PC'], ['通用 PnP 监视器', 'control', '监视器', '(标准监视器类型)'], ['USB 键盘', 'devices', '键盘', 'HID Keyboard Device'], ['USB 光学鼠标', 'devices', '鼠标', 'HID-compliant mouse'], ['扬声器', 'cp-hardware', '音频设备', 'High Definition Audio 设备']];
      const prns = [['传真', 'devices', '打印机', '传真'], ['XPS 文档写入程序', 'devices', '打印机', 'XPS 文档写入程序']];
      const html = list => list.map((d, i) => '<div class="cp-dev" data-d="' + i + '">' + NS.icon(d[1], 48) + '<span>' + esc(d[0]) + '</span></div>').join('');
      el.innerHTML = '<div class="ex-grp"><span>设备 (' + devs.length + ')</span></div><div class="cp-devs dv">' + html(devs) + '</div><div class="ex-grp"><span>打印机和传真 (' + prns.length + ')</span></div><div class="cp-devs pr">' + html(prns) + '</div>';
      el.querySelectorAll('.cp-dev').forEach(d => {
        d.onclick = () => el.querySelectorAll('.cp-dev').forEach(x => x.classList.toggle('sel', x === d));
        d.ondblclick = () => {
          const it = (d.parentNode.classList.contains('dv') ? devs : prns)[+d.getAttribute('data-d')];
          if (it[1] === 'computer') { cp.go('system'); return; }
          if (it[1] === 'cp-hardware') { cp.go('sound'); return; }
          sys.ui.msgbox({ title: it[0] + ' 属性', icon: 'info', inst: it[0], text: '设备类型: ' + it[2] + '\n型号: ' + it[3] + '\n设备状态: 这个设备运转正常。', owner: cp.win });
        };
      });
    }
  };
  /* ---------- 日期和时间 ---------- */
  P.datetime = {
    title: '日期和时间', icon: 'cp-clock', parent: 'cat-clock',
    render(el, cp) {
      el.innerHTML = NS.cpHead('日期和时间') + '<div class="cp-dt"><div class="cp-dtc"></div><div><p class="cp-dtl"></p><p>时区<br>(UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐</p><p>此时区不实行夏令时。</p><p>此计算机的时间与浏览器所在设备的时间同步。</p><p><a class="w7-link" data-p="region">更改日期和时间格式</a></p></div><div class="cp-dtcal"></div></div>';
      const upd = () => { const d = new Date(); el.querySelector('.cp-dtc').innerHTML = NS.clockSvg(d, 132); el.querySelector('.cp-dtl').innerHTML = '日期:<br>' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日<br><br>时间:<br>' + d.toLocaleTimeString('zh-CN', { hour12: false }); };
      upd(); cp.interval(upd, 1000);
      NS.renderCal(el.querySelector('.cp-dtcal'));
    }
  };
  /* ---------- 用户帐户 ---------- */
  P.users = {
    title: '用户帐户', icon: 'cp-users', parent: 'cat-user', side: home3,
    render(el, cp) {
      const sys = cp.sys, u = sys.user(), hasPw = !!sys.store.get('password', '');
      el.innerHTML = NS.cpHead('更改用户帐户') + '<div class="cp-user"><div class="cp-ulinks">' +
        [[hasPw ? '更改密码' : '创建密码', 'pw'], ['更改帐户名称', 'name'], ['更改图片', 'pic']].concat(hasPw ? [['删除密码', 'delpw']] : []).concat([['更改用户帐户控制设置', 'uac']]).map(x => '<a class="w7-link" data-u="' + x[1] + '">' + x[0] + '</a>').join('') + '</div>' +
        '<div class="cp-ucard"><img src="' + NS.avatar(u.pic) + '"><div><b>' + esc(u.name) + '</b><br>管理员<br>' + (hasPw ? '密码保护' : '') + '</div></div></div><div class="cp-upics" hidden></div>';
      const pics = el.querySelector('.cp-upics');
      el.querySelector('.cp-ulinks').addEventListener('click', e => {
        const k = e.target.getAttribute('data-u'); if (!k) return;
        if (k === 'uac') { sys.launch('uacset'); return; }
        if (k === 'pic') {
          pics.hidden = false;
          pics.innerHTML = NS.cpSec('为您的帐户选择一个新图片') + '<div class="cp-picg">' + NS.avatar.ids.map(id => '<img data-id="' + id + '" src="' + NS.avatar(id) + '"' + (id === u.pic ? ' class="sel"' : '') + '>').join('') + '</div>' + NS.cpBtns(['更改图片', '取消']);
          let pick = u.pic;
          pics.querySelectorAll('img').forEach(i => i.onclick = () => { pick = i.getAttribute('data-id'); pics.querySelectorAll('img').forEach(x => x.classList.toggle('sel', x === i)); });
          pics.querySelector('.cp-b0').onclick = () => { sys.store.patch('user', { pic: pick }); sys.emit('user'); cp.go('users', {}, true); };
          pics.querySelector('.cp-b1').onclick = () => { pics.hidden = true; };
        } else if (k === 'name') {
          sys.ui.prompt({ title: '更改帐户名称', text: '为您的帐户键入一个新帐户名:', value: u.name, owner: cp.win }).then(v => { if (v && v.trim()) { sys.store.patch('user', { name: v.trim().slice(0, 20) }); sys.emit('user'); cp.go('users', {}, true); } });
        } else if (k === 'pw') {
          sys.ui.prompt({ title: hasPw ? '更改密码' : '创建密码', text: '键入新密码（登录时需要输入）:', value: '', owner: cp.win }).then(v => { if (v) { sys.store.set('password', v); cp.go('users', {}, true); } });
        } else if (k === 'delpw') { sys.store.set('password', ''); cp.go('users', {}, true); }
      });
    }
  };
  P.sound = {
    title: '声音', icon: 'cp-hardware', parent: 'cat-hw',
    render(el, cp) {
      const sys = cp.sys;
      el.innerHTML = NS.cpHead('声音') + '<div class="cp-form w7ui"><fieldset><legend>播放</legend><div class="cp-snd">' + NS.icon('cp-hardware', 48) + '<div><b style="font-weight:400">扬声器</b><br>High Definition Audio 设备<br>默认设备</div></div>' +
        '<div class="field-row" style="margin-top:10px">音量: <input type="range" min="0" max="100" class="cp-vol" style="width:220px"> <span class="cp-vv"></span></div>' +
        '<div class="field-row"><input type="checkbox" id="mu' + cp.win.id + '" class="cp-mute"><label for="mu' + cp.win.id + '">静音</label></div></fieldset></div>';
      const v = el.querySelector('.cp-vol'), vv = el.querySelector('.cp-vv'), mu = el.querySelector('.cp-mute');
      v.value = sys.volume; vv.textContent = sys.volume; mu.checked = sys.muted;
      v.oninput = () => { sys.setVolume(+v.value); vv.textContent = v.value; };
      mu.onchange = () => sys.setVolume(null, mu.checked);
    }
  };
  P.start = {
    title: '入门', icon: 'getting-started', parent: 'home',
    render(el, cp) {
      const items = [['了解 Windows 7 中的新增功能', 'help', 'help'], ['个性化 Windows', 'personalize', 'personalize'], ['联机转移文件和设置', null, 'file-zip'], ['使用家庭组共享', 'homegroup', 'cp-users'],
        ['更改文本大小', 'display', 'control'], ['备份您的文件', 'backup', 'drive'], ['添加新用户', 'users', 'cp-users'], ['查看您的计算机详细信息', 'system', 'computer'], ['联机获取 Windows Live Essentials', null, 'ie']];
      el.innerHTML = '<div class="cp-gs"><div class="cp-gs-top">' + NS.icon('getting-started', 48) + '<div><h1 class="cp-h1">入门</h1><p class="cp-sub">了解有关 Windows 7 的详细信息</p></div></div><div class="cp-gs-grid">' +
        items.map(i => '<div class="cp-gs-i" data-p="' + (i[1] || '') + '">' + NS.icon(i[2], 32) + '<span>' + i[0] + '</span></div>').join('') + '</div></div>';
      el.querySelectorAll('.cp-gs-i').forEach(d => d.ondblclick = d.onclick = () => { const p = d.getAttribute('data-p'); if (!p) return; if (p === 'help') cp.sys.launch('help'); else cp.go(p); });
    }
  };
  P['gadgets-cp'] = { title: '桌面小工具', icon: 'gadgets', parent: 'cat-prog', render(el, cp) { cp.go('cat-prog', {}, true); cp.sys.launch('gadgets'); } };

  /* ---------- 窗口 ---------- */
  function render(body, api) {
    const { sys, win } = api;
    const back = [], fwd = [];
    let cur = null, curArgs = {};
    body.innerHTML = '<div class="ex cp"><div class="ex-top" data-drag><div class="ex-nb"><button class="ex-orb ex-back" data-tip="后退"></button><button class="ex-orb ex-fwd" data-tip="前进"></button><button class="ex-recent"></button></div>' +
      '<div class="ex-addr"><span class="ex-aico"></span><div class="ex-crumbs"></div><button class="ex-adrop"></button><button class="ex-refresh" data-tip="刷新">' + NS.REFRESH_SVG + '</button></div>' +
      '<div class="ex-search"><input spellcheck="false" placeholder="搜索控制面板"><span class="ex-sic">' + NS.SEARCH_SVG + '</span></div></div>' +
      '<div class="ex-main w7-cl cp-mainw"><div class="cp-side"></div><div class="cp-page"></div></div></div>';
    const q = s => body.querySelector(s);
    api.drag(q('.ex-top'));
    const pageEl = q('.cp-page'), side = q('.cp-side');
    const pageTimers = [];
    const cp = { sys, win, api, go, refresh: () => go(cur, curArgs, true), interval: (fn, ms) => { const t = setInterval(fn, ms); pageTimers.push(t); return t; } };
    win.on('close', () => pageTimers.splice(0).forEach(clearInterval));
    function chain(id) {
      const out = []; let p = id, guard = 0;
      while (p && guard++ < 5) { const pg = P[p]; if (!pg) break; out.unshift([p, pg.title]); p = p === 'home' ? null : (pg.parent !== undefined ? (pg.parent || 'home') : (catOf(p) || 'home')); }
      return out;
    }
    function go(id, args, replace) {
      if (!P[id]) id = 'home';
      if (!replace && cur && cur !== id) { back.push([cur, curArgs]); fwd.length = 0; }
      cur = id; curArgs = args || {};
      pageTimers.splice(0).forEach(clearInterval);
      const pg = P[id];
      win.setTitle(pg.title);
      win.setIcon(NS.icon(pg.icon || 'control', 16));
      q('.ex-aico').innerHTML = NS.icon(pg.icon || 'control', 16);
      const c = chain(id);
      q('.ex-crumbs').innerHTML = '<span class="ex-cs"></span>' + c.map(x => '<span class="ex-cr" data-p="' + x[0] + '">' + esc(x[1]) + '</span><span class="ex-cs" data-p="' + x[0] + '"></span>').join('');
      let links = pg.side ? pg.side(cp) : (id === 'home' || id === 'all' ? null : [['控制面板主页', 'home']]);
      if (links) links = links.filter(l => !l || l[0] === '另请参阅' || (l[1] && P[l[1]]));
      side.style.display = links ? '' : 'none';
      if (links) side.innerHTML = links.map(l => !l ? '<div class="cp-sgap"></div>' : l.length === 1 && l[0] === '另请参阅' ? '<div class="cp-see">另请参阅</div>' : '<a class="cp-sl' + (l[2] ? ' on' : '') + (l[1] === 'home' ? ' home' : '') + '"' + (l[1] ? ' data-p="' + l[1] + '"' : '') + '>' + esc(l[0]) + '</a>').join('');
      pageEl.scrollTop = 0;
      pageEl.innerHTML = '';
      pageEl.className = 'cp-page pg-' + id;
      try { pg.render(pageEl, cp, curArgs); } catch (e) { console.error(e); pageEl.textContent = '页面出错：' + e.message; }
      q('.ex-back').disabled = !back.length; q('.ex-fwd').disabled = !fwd.length;
    }
    body.addEventListener('click', e => {
      const a = e.target.closest('[data-p]');
      if (a && body.contains(a) && !a.classList.contains('ex-cs')) { e.preventDefault(); const p = a.getAttribute('data-p'); if (p === 'wei') { go('wei'); return; } if (P[p] && P[p].launch) { P[p].launch(cp); return; } if (P[p]) go(p); return; }
      const cs = e.target.closest('.ex-cs');
      if (cs) { const p = cs.getAttribute('data-p'); const kids = p ? (p === 'home' ? CATS.map(c => [c.id, c.name]) : (CATS.find(c => c.id === p) || { items: [] }).items.map(i => [i[1], i[0]])) : [['home', '控制面板'], ['all', '所有控制面板项'], ['::computer', '计算机'], ['::recycle', '回收站']]; sys.ui.menu(kids.map(k => ({ label: k[1], action: () => /^::/.test(k[0]) ? sys.open(k[0]) : go(k[0]) })), { anchor: cs }); }
    });
    q('.ex-back').onclick = () => { if (!back.length) return; fwd.push([cur, curArgs]); const b = back.pop(); go(b[0], b[1], true); };
    q('.ex-fwd').onclick = () => { if (!fwd.length) return; back.push([cur, curArgs]); const f = fwd.pop(); go(f[0], f[1], true); };
    q('.ex-refresh').onclick = () => cp.refresh();
    const sin = q('.ex-search input');
    sin.addEventListener('input', () => {
      const k = sin.value.trim().toLowerCase();
      if (!k) { cp.refresh(); return; }
      const hits = NS.CP_ITEMS.filter(i => i.name.toLowerCase().indexOf(k) >= 0 || Object.keys(SUBLINKS).some(s => s === i.page && SUBLINKS[s].some(l => l[0].indexOf(k) >= 0)));
      side.style.display = 'none';
      pageEl.innerHTML = '<div class="cp-catpage">' + (hits.length ? hits.map(i => '<div class="cp-ci">' + NS.icon(i.icon, 48) + '<div><a class="cp-cat-t" data-p="' + i.page + '">' + esc(i.name) + '</a>' + (SUBLINKS[i.page] || []).map(l => '<a class="cp-cat-l" data-p="' + (l[1] || i.page) + '">' + esc(l[0]) + '</a>').join('') + '</div></div>').join('') : '<p class="cp-sub">搜索结果中没有任何项目。</p>') + '</div>';
    });
    go(api.args.page || 'home', api.args, true);
    win.cpGo = go;
  }

  NS.defineApp({
    id: 'control', name: '控制面板', icon: 'control', exe: 'control', keywords: 'control 控制面板 设置', w: 880, h: 600, minW: 500, minH: 340, glass: true,
    title: '控制面板', render,
    launch(sys, args) {
      const ex = sys.wm.find('control');
      if (ex && args && args.page && ex.cpGo) { if (ex.state === 'min') ex.restore(); ex.focus(); ex.cpGo(args.page, args); return ex; }
      return null;
    },
    jump(sys) { return [{ header: '最近', items: [['个性化', 'personalize', 'personalize'], ['系统', 'system', 'computer'], ['程序和功能', 'programs', 'cp-programs'], ['设备和打印机', 'devices', 'devices']].map(x => ({ label: x[0], icon: x[2], action: () => sys.launch('control', { page: x[1] }) })) }]; }
  });
  /* control.launch 返回 null 时走默认流程：修正 —— launch 存在就不会走默认，所以这里补一个包装 */
  const def = NS.apps.control, orig = def.launch;
  def.launch = function (sys, args) {
    const pg = args && args.page && P[args.page];
    if (pg && pg.launch) return pg.launch({ sys });   // 例如「开始」菜单搜索到的“获取程序”：直接打开对应程序
    const r = orig(sys, args || {});
    if (r) return r;
    const save = def.launch; def.launch = null;
    try { return sys.launch('control', args); } finally { def.launch = save; }
  };
  NS.defineApp({ id: 'getting-started', name: '入门', icon: 'getting-started', keywords: '入门 getting started', jump: () => [{ header: '任务', items: [] }], launch: sys => sys.launch('control', { page: 'start' }) });
})();
