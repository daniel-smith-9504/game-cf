/* ===========================================================
   macOS 应用 · 系统信息（系统报告）
   规格与"关于本机"、系统设置"关于"、终端 system_profiler 一致：MacBook Air 13 英寸 M3 2024、Apple M3、16 GB、OSSIM2024M3、macOS 15.1 (24B83)
   左侧：硬件 / 网络 / 软件 树；右侧：上半表格（可排序、可选中）+ 下半详情；底部路径栏
   动态数据：应用程序（NS.apps）、存储与 USB（读取"磁盘工具"的外置盘/宗卷状态 + S.fs.usage()）、电脑名称、Wi-Fi/蓝牙开关、已安装的商店应用
   菜单：文件 > 存储…（导出 .txt）/ 打印…；编辑 > 拷贝 / 查找（⌘F）；显示 > 刷新 / 精简报告 / 完整报告；窗口 > 关于本机
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, fmtDate } = OSSim.u;
  const DAY = 864e5;
  const HW_UUID = '0A1B2C3D-0000-4E5F-8A9B-0C1D2E3F4A5B';
  function size(b) { return b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : b >= 1e3 ? (b / 1e3).toFixed(1) + ' KB' : Math.round(b) + ' 字节'; }
  const day = ms => fmtDate(new Date(ms), 'YYYY/M/D HH:mm');
  const yes = b => b ? '是' : '否';

  /* ---------------- 报告数据 ----------------
     节点：{ name, brief(精简报告里也显示), report(c) → 行 | table:{ cols, rows(c), detail(row, c) }, empty: '没有…' }
     行：[层级, 键] = 小标题；[层级, 键, 值] = 键值                                          */
  const H = (l, k) => [l, k], KV = (l, k, v) => [l, k, String(v)];
  function diskData(c) { return c.S.appStore('diskutility').get('data', null); }
  const N = {};
  N.hw = { name: '硬件', brief: true, report: () => [H(0, '硬件概览：'), KV(1, '型号名称', 'MacBook Air'), KV(1, '型号标识符', 'Mac15,12'), KV(1, '型号号码', 'MRXN3CH/A'), KV(1, '芯片', 'Apple M3'),
    KV(1, '核总数', '8（4 性能和 4 能效）'), KV(1, '内存', '16 GB'), KV(1, '系统固件版本', '11881.41.5'), KV(1, '操作系统加载程序版本', '11881.41.5'), KV(1, '序列号（系统）', 'BILIBILIOS2024M3'),
    KV(1, '硬件 UUID', HW_UUID), KV(1, '预置 UDID', '00008122-000A1B2C3D4E5F01'), KV(1, '激活锁状态', '已停用')] };
  N.ata = { name: 'ATA', empty: '此电脑没有 ATA 总线。' };
  N.applepay = { name: 'Apple Pay', report: () => [H(0, '控制器信息：'), KV(1, '平台 ID', '0x200'), KV(1, '序列号', '0x0A1B2C3D'), KV(1, '硬件版本', '1.0'), KV(1, '固件版本', '16.21.0'), KV(1, '配置', '已配置')] };
  N.audio = { name: '音频', brief: true, table: { cols: [['n', '设备', 60], ['k', '类型', 40]], rows: c => [
    { n: 'MacBook Air 扬声器', k: '输出', d: [KV(1, '默认输出设备', '是'), KV(1, '默认系统输出设备', '是'), KV(1, '制造商', 'Apple Inc.'), KV(1, '输出声道', 2), KV(1, '当前采样率', 48000), KV(1, '传输', '内建'), KV(1, '输出源', 'MacBook Air 扬声器'), KV(1, '音量', Math.round((c.S.settings.volume || 0) * 100) + '%')] },
    { n: 'MacBook Air 麦克风', k: '输入', d: [KV(1, '默认输入设备', '是'), KV(1, '输入声道', 3), KV(1, '制造商', 'Apple Inc.'), KV(1, '当前采样率', 48000), KV(1, '传输', '内建'), KV(1, '输入源', 'MacBook Air 麦克风')] }].concat(c.S.settings.bluetooth ? [
    { n: 'AirPods Pro', k: '蓝牙', d: [KV(1, '输入声道', 1), KV(1, '输出声道', 2), KV(1, '制造商', 'Apple Inc.'), KV(1, '当前采样率', 24000), KV(1, '传输', '蓝牙')] }] : []), detail: r => [H(0, r.n + '：')].concat(r.d) } };
  N.bt = { name: '蓝牙', report: c => {
    const on = !!c.S.settings.bluetooth;
    return [H(0, '蓝牙控制器：'), KV(1, '地址', 'A4:FC:14:3B:9E:21'), KV(1, '状态', on ? '开' : '关'), KV(1, '芯片组', 'BCM_4388'), KV(1, '发现能力', '关'), KV(1, '固件版本', '22.5.540.3384'), KV(1, '产品 ID', '0x4A5D'), KV(1, '支持的服务', '0x392039 < HFP AVRCP A2DP HID Braille LEA AACP GATT SerialPort >'), KV(1, '传输', 'PCIe'), KV(1, '供应商 ID', '0x004C (Apple)')]
      .concat(on ? [H(0, '已连接：'), H(1, 'AirPods Pro：'), KV(2, '地址', '6C:4A:85:1E:22:9D'), KV(2, '供应商 ID', '0x004C'), KV(2, '产品 ID', '0x2014'), KV(2, '左耳电池电量', '82%'), KV(2, '右耳电池电量', '85%'), KV(2, '充电盒电池电量', '64%'), KV(2, '固件版本', '7A305'), KV(2, '次要类型', '耳机')] : [])
      .concat([H(0, '未连接：'), H(1, '妙控键盘：'), KV(2, '地址', '40:BC:60:8E:10:3A'), KV(2, '次要类型', '键盘'), H(1, '妙控鼠标：'), KV(2, '地址', '40:BC:60:91:7C:05'), KV(2, '次要类型', '鼠标')]);
  } };
  N.camera = { name: '摄像头', report: () => [H(0, 'FaceTime 高清摄像头：'), KV(1, '型号 ID', 'FaceTime 高清摄像头'), KV(1, '唯一 ID', '3F2A1C5B-0000-4D21-9E6A-1B7C8D9E0F11')] };
  N.cardreader = { name: '读卡器', empty: '此电脑没有内建读卡器。' };
  N.controller = { name: '控制器', report: () => [H(0, '控制器信息：'), KV(1, '型号标识符', 'Mac15,12'), KV(1, '固件版本', 'iBoot-11881.41.5'), KV(1, '启动策略', '完整安全性'), KV(1, '系统完整性保护', '已启用'), KV(1, '安全启动', '已启用')] };
  N.diag = { name: '诊断', report: c => [H(0, '开机自检：'), KV(1, '上次运行', day(c.S.bootTime || Date.now())), KV(1, '结果', '通过')] };
  N.burn = { name: '光盘刻录', empty: '没有找到光盘刻录设备。' };
  N.ethernet = { name: '以太网', empty: '此电脑没有内建以太网端口。' };
  N.display = { name: '图形卡/显示器', brief: true, report: () => [H(0, 'Apple M3：'), KV(1, '芯片组型号', 'Apple M3'), KV(1, '类型', 'GPU'), KV(1, '总线', '内建'), KV(1, '核总数', 10), KV(1, '供应商', 'Apple (0x106b)'), KV(1, 'Metal 支持', 'Metal 3'),
    H(1, '显示器：'), H(2, '内建视网膜显示屏：'), KV(3, '显示器类型', '内建液态视网膜显示屏'), KV(3, '分辨率', '2560 x 1664 视网膜'), KV(3, '尺寸', '13.6 英寸'), KV(3, '主显示器', '是'), KV(3, '镜像', '关'), KV(3, '联机', '是'), KV(3, '自动调节亮度', '是'), KV(3, '连接类型', '内建')] };
  N.memory = { name: '内存', brief: true, report: () => [H(0, '内存：'), KV(1, '内存', '16 GB'), KV(1, '类型', 'LPDDR5'), KV(1, '制造商', 'Micron')] };
  N.nvme = { name: 'NVMExpress', report: () => [H(0, 'Apple SSD Controller：'), H(1, 'APPLE SSD AP0512Z：'), KV(2, '容量', '500.28 GB（500,277,792,768 字节）'), KV(2, 'TRIM 支持', '是'), KV(2, '型号', 'APPLE SSD AP0512Z'), KV(2, '版本', '963.40.4'), KV(2, '序列号', '0ba02a1c7f3e9d21'), KV(2, '分离式', '否'), KV(2, '可移除介质', '否'), KV(2, 'BSD 名称', 'disk0'), KV(2, '分区图类型', 'GUID'), KV(2, 'S.M.A.R.T. 状态', '已验证')] };
  N.pci = { name: 'PCI', empty: '没有找到 PCI 设备。' };
  N.power = { name: '电源', brief: true, report: c => [H(0, '电池信息：'), H(1, '型号信息：'), KV(2, '序列号', 'F8Y34100ABC1Q2RAX'), KV(2, '设备名称', 'bq40z651'), KV(2, '固件版本', 'c03'), KV(2, '硬件版本', '1'),
    H(1, '充电信息：'), KV(2, '电量剩余（%）', '87%'), KV(2, '已充满', '否'), KV(2, '正在充电', '否'), KV(2, '满充容量（mAh）', 4382), H(1, '健康信息：'), KV(2, '循环计数', 142), KV(2, '状况', '正常'), KV(2, '最大容量', '96%'),
    H(0, '系统电源设置：'), H(1, '交流电源：'), KV(2, '系统睡眠定时器（分钟）', 1), KV(2, '显示器睡眠定时器（分钟）', 10), KV(2, '低电量模式', yes(c.S.settings.lowPower)), H(1, '电池电源：'), KV(2, '系统睡眠定时器（分钟）', 1), KV(2, '显示器睡眠定时器（分钟）', 2), KV(2, '降低亮度', '是')] };
  N.printers = { name: '打印机', empty: '没有设置打印机。' };
  N.sas = { name: 'SAS', empty: '没有找到 SAS 设备。' };
  N.sata = { name: 'SATA', empty: '没有找到 SATA 设备。' };
  N.spi = { name: 'SPI', report: () => [H(0, 'Apple Internal Keyboard / Trackpad：'), KV(1, '供应商 ID', '0x05ac'), KV(1, '产品 ID', '0x0351'), KV(1, '序列号', 'FM7234500QH1N2QA4'), KV(1, '制造商', 'Apple Inc.'), KV(1, '位置 ID', '0x01000000')] };
  N.storage = { name: '存储', brief: true, table: { cols: [['n', '宗卷名称', 26], ['free', '可用', 14], ['cap', '容量', 14], ['w', '可写', 10], ['fs', '文件系统', 16], ['bsd', 'BSD 名称', 20]], rows: c => {
    const fs = c.S.fs, u = p => { try { return fs.exists(p) ? fs.usage(p) : 0; } catch (e) { return 0; } }, D = diskData(c);
    const extra = D ? D.extra.filter(x => x.mounted) : [], extUsed = extra.reduce((a, x) => a + u('/Volumes/' + x.name), 0);
    const data = Math.max(0, u('/') - u('/Volumes') - u('/private/var/db/.ossim-volumes')), free = 494.38e9 - 11.21e9 - 7.16e9 - data - extUsed;
    const vol = (n, cap, used, fsn, bsd, mp, med) => ({ n, free: Math.max(0, cap - used), cap, w: mp === '/' ? '否' : '是', fs: fsn, bsd, mp, med });
    const out = [vol('Macintosh HD', 494.38e9, 494.38e9 - free, 'APFS', 'disk3s1s1', '/', 'APPLE SSD AP0512Z'), vol('Macintosh HD - 数据', 494.38e9, 494.38e9 - free, 'APFS', 'disk3s5', '/System/Volumes/Data', 'APPLE SSD AP0512Z')];
    extra.forEach(x => out.push(vol(x.name, 494.38e9, 494.38e9 - free, x.fmt, 'disk3s' + x.n, '/Volumes/' + x.name, 'APPLE SSD AP0512Z')));
    if (D && D.ext) D.ext.parts.forEach((p, i) => { if (p.mounted) out.push(vol(p.name, p.size, u('/Volumes/' + p.name), p.fmt === 'MS-DOS (FAT)' ? 'MS-DOS (FAT32)' : p.fmt, 'disk4s' + (i + 2), '/Volumes/' + p.name, 'USB DISK 3.0')); });
    if (D && D.img) out.push(vol('BiliBiliOS 1.0', 52.2e6, u('/Volumes/BiliBiliOS 1.0') + u('/Volumes/OSSim 1.0') + 9.1e6, 'Mac OS 扩展（日志式）', 'disk5s1', '/Volumes/BiliBiliOS 1.0', 'Apple 磁盘映像'));
    return out;
  }, show: { free: size, cap: size }, detail: r => [H(0, r.n + '：'), KV(1, '可用', size(r.free) + '（' + Math.round(r.free).toLocaleString('en-US') + ' 字节）'), KV(1, '容量', size(r.cap) + '（' + Math.round(r.cap).toLocaleString('en-US') + ' 字节）'),
    KV(1, '装载点', r.mp), KV(1, '文件系统', r.fs), KV(1, '可写', r.w), KV(1, '可忽略所有权', '否'), KV(1, 'BSD 名称', r.bsd), H(1, '物理驱动器：'), KV(2, '设备名称', r.med), KV(2, '介质名称', r.med + ' 媒体'), KV(2, '内部', yes(/APPLE SSD/.test(r.med)))] } };
  N.tb = { name: '雷雳/USB4', report: () => [H(0, '雷雳/USB4 总线 0：'), KV(1, '供应商名称', 'Apple Inc.'), KV(1, '设备名称', 'MacBook Air'), KV(1, 'UID', '0x0000000000000000'), KV(1, '路由字符串', 0), KV(1, '固件版本', '23.1'), H(1, '端口：'), KV(2, '状态', '未连接设备'), KV(2, '链路状态', '0x7'), KV(2, '速度', '高达 40 Gb/s')] };
  N.usb = { name: 'USB', brief: true, report: c => {
    const D = diskData(c), ext = !D || D.ext;
    return [H(0, 'USB 3.1 总线：'), KV(1, '主机控制器名称', 'USB 主机控制器'), KV(1, '主机控制器驱动程序', 'AppleT8122USBXHCI')].concat(ext ? [H(1, 'USB DISK 3.0：'), KV(2, '产品 ID', '0x1666'), KV(2, '供应商 ID', '0x0951（Kingston）'),
      KV(2, '版本', '1.00'), KV(2, '序列号', '60A44C3FAE1B9E31C9E0'), KV(2, '速度', '最高 5 Gb/s'), KV(2, '制造商', 'Kingston'), KV(2, '位置 ID', '0x01100000'), KV(2, '可用电流（mA）', 900), KV(2, '所需电流（mA）', 224), KV(2, '额外的操作电流（mA）', 0)] : [])
      .concat([H(0, 'USB 3.1 总线：'), KV(1, '主机控制器名称', 'USB 主机控制器'), KV(1, '主机控制器驱动程序', 'AppleT8122USBXHCI')]);
  } };
  /* 网络 */
  N.net = { name: '网络', brief: true, table: { cols: [['n', '名称', 30], ['t', '类型', 25], ['ip', 'IPv4 地址', 45]], rows: c => [
    { n: 'Wi-Fi', t: 'AirPort', ip: c.S.settings.wifi ? '192.168.31.86' : '', d: [KV(1, '类型', 'AirPort'), KV(1, '硬件', 'AirPort'), KV(1, 'BSD 设备名称', 'en0'), KV(1, 'IPv4 地址', c.S.settings.wifi ? '192.168.31.86' : '无'), KV(1, '子网掩码', '255.255.255.0'), KV(1, '路由器', '192.168.31.1'), KV(1, 'DNS 服务器', '192.168.31.1'), KV(1, 'MAC 地址', 'a4:fc:14:3b:9e:20')] },
    { n: '雷雳网桥', t: '以太网', ip: '', d: [KV(1, '类型', '以太网'), KV(1, '硬件', '以太网'), KV(1, 'BSD 设备名称', 'bridge0'), KV(1, 'IPv4', '使用 DHCP')] }], detail: r => [H(0, r.n + '：')].concat(r.d) } };
  N.firewall = { name: '防火墙', report: () => [H(0, '防火墙设置：'), KV(1, '模式', '允许所有传入连接'), KV(1, '自动允许内建软件接收传入连接', '是'), KV(1, '自动允许已下载的签名软件接收传入连接', '是'), KV(1, '隐身模式', '否'), KV(1, '防火墙日志记录', '否')] };
  N.locations = { name: '位置', report: c => [H(0, '自动：'), KV(1, '活跃位置', '是'), H(1, '服务：'), H(2, 'Wi-Fi：'), KV(3, '类型', 'IEEE80211'), KV(3, 'BSD 设备名称', 'en0'), KV(3, '硬件（MAC）地址', 'a4:fc:14:3b:9e:20'), KV(3, '加入模式', '自动'), KV(3, '首选网络', c.S.settings.wifiName),
    H(2, '雷雳网桥：'), KV(3, '类型', '以太网'), KV(3, 'BSD 设备名称', 'bridge0')] };
  N.netvol = { name: '宗卷', table: { cols: [['n', '名称', 30], ['t', '类型', 25], ['mp', '装载点', 45]], rows: () => [{ n: 'home', t: 'autofs', mp: '/System/Volumes/Data/home', a: '是' }, { n: 'net', t: 'autofs', mp: '/net', a: '是' }, { n: 'devfs', t: 'devfs', mp: '/dev', a: '否' }],
    detail: r => [H(0, r.n + '：'), KV(1, '类型', r.t), KV(1, '装载点', r.mp), KV(1, '装载自', 'map ' + r.n), KV(1, '自动装载', r.a)] } };
  N.wwan = { name: 'WWAN', empty: '此电脑没有蜂窝网络（WWAN）接口。' };
  N.wifi = { name: 'Wi-Fi', report: c => {
    const on = !!c.S.settings.wifi;
    return [H(0, '软件版本：'), KV(1, 'CoreWLAN', '16.0 (1657)'), KV(1, 'CoreWLANKit', '16.0 (1657)'), KV(1, '系统信息插件', '6.0 (600.16)'), KV(1, 'IO80211 驱动程序系列', '1200.13.0'), KV(1, '诊断', '11.0 (1163)'),
      H(0, '接口：'), H(1, 'en0：'), KV(2, '卡类型', 'Wi-Fi (0x14E4, 0x4388)'), KV(2, '固件版本', 'wl0: Oct 21 2024 18:21:43 version 23.10.1083.0.41.51.163'), KV(2, 'MAC 地址', 'a4:fc:14:3b:9e:20'), KV(2, '区域代码', 'CN'), KV(2, '支持的 PHY 模式', '802.11 a/b/g/n/ac/ax'), KV(2, '支持的频道', '1 (2GHz), 2 (2GHz) … 149 (5GHz), 153 (5GHz), 157 (5GHz), 161 (5GHz), 165 (5GHz)'), KV(2, '隔空投送', '支持'), KV(2, '状态', on ? '已连接' : '关')]
      .concat(on ? [H(2, '当前网络信息：'), H(3, c.S.settings.wifiName + '：'), KV(4, 'PHY 模式', '802.11ax'), KV(4, '频道', '149 (5GHz, 80MHz)'), KV(4, '国家/地区代码', 'CN'), KV(4, '网络类型', '基础结构'), KV(4, '安全性', 'WPA2/WPA3 个人级'), KV(4, '信号/噪声', '-52 dBm / -94 dBm'), KV(4, '传输速率', 1201), KV(4, 'MCS 指数', 11),
        H(2, '其他本地 Wi-Fi 网络：'), H(3, 'ChinaNet-5G：'), KV(4, 'PHY 模式', '802.11ac'), KV(4, '频道', '36 (5GHz, 80MHz)'), KV(4, '安全性', 'WPA2 个人级'), H(3, 'TP-LINK_8A2E：'), KV(4, 'PHY 模式', '802.11n'), KV(4, '频道', '6 (2GHz, 20MHz)'), KV(4, '安全性', 'WPA2 个人级')] : []);
  } };
  /* 软件 */
  N.sw = { name: '软件', brief: true, report: c => {
    const up = Math.floor((Date.now() - (c.S.bootTime || Date.now())) / 60000);
    return [H(0, '系统软件概览：'), KV(1, '系统版本', 'macOS 15.1 (24B83)'), KV(1, '内核版本', 'Darwin 24.1.0'), KV(1, '启动宗卷', 'Macintosh HD'), KV(1, '启动模式', '正常'), KV(1, '电脑名称', c.S.settings.computerName),
      KV(1, '用户名', c.S.settings.userName + '（' + c.S.settings.account + '）'), KV(1, '安全虚拟内存', '已启用'), KV(1, '系统完整性保护', '已启用'), KV(1, '启动后的时间', up >= 60 ? Math.floor(up / 60) + ' 小时 ' + (up % 60) + ' 分钟' : up + ' 分钟')];
  } };
  N.a11y = { name: '辅助功能', report: () => [H(0, '辅助功能信息：'), KV(1, '光标放大', '关'), KV(1, '显示器', '黑底白字'), KV(1, '显示对比度', '正常'), KV(1, '鼠标键', '关'), KV(1, '粘滞键', '关'), KV(1, '旁白', '关'), KV(1, '缩放', '关'), KV(1, '缩放模式', '全屏幕'), KV(1, '对比度', 0)] };
  N.apps = { name: '应用程序', brief: true, table: { cols: [['n', '应用程序名称', 34], ['v', '版本', 16], ['src', '获取来源', 22], ['m', '上次修改日期', 28]], rows: c => {
    const fs = c.S.fs;
    return NS.appList.map(id => NS.apps[id]).filter(d => d && !d.system && !d.hiddenApp && d.id !== 'launchpad').map(d => {
      const p = (d.utility ? '/Applications/Utilities/' : '/Applications/') + d.bundle, st = fs.stat(p) || fs.stat('/Applications/' + d.bundle);
      return { n: d.name, v: (d.about && d.about.version) || '15.1', src: d.store ? 'Mac App Store' : 'Apple', m: st ? st.mtime : Date.now() - 30 * DAY, p: st ? st.path : p, store: !!d.store, b: d.about && d.about.build };
    });
  }, show: { m: day }, detail: r => [H(0, r.n + '：'), KV(1, '版本', r.v), KV(1, '获取来源', r.src), KV(1, '上次修改日期', day(r.m)), KV(1, '类型', 'Apple Silicon'), KV(1, '位置', r.p),
    KV(1, '获取信息字符串', r.n + ' ' + r.v + (r.b ? '（' + r.b + '）' : '')), KV(1, '签名者', r.store ? 'Apple Mac OS Application Signing, Apple Worldwide Developer Relations Certification Authority, Apple Root CA' : 'Software Signing, Apple Code Signing Certification Authority, Apple Root CA')] } };
  N.dev = { name: '开发者', report: () => [H(0, '开发者：'), KV(1, '版本', '16.1 (16B40)'), KV(1, '位置', '/Library/Developer/CommandLineTools'), H(1, 'SDK：'), KV(2, 'macOS', '15.1'), KV(2, 'DriverKit', '24.1')] };
  N.ext = { name: '扩展', table: { cols: [['n', '扩展名称', 40], ['v', '版本', 18], ['src', '获取来源', 18], ['l', '已载入', 24]], rows: () => [['apfs', '2317.41.1', '是'], ['AppleARMPlatform', '1.0.2', '是'], ['AppleSMC', '1.0', '是'], ['IOAudio2Family', '1.0', '是'], ['IOUSBHostFamily', '1.2', '是'],
    ['IOSkywalkFamily', '1.0', '是'], ['AppleH11ANEInterface', '8.104.1', '是'], ['IONVMeFamily', '2.1.0', '是'], ['AppleBluetoothModule', '9.0.0', '是'], ['AppleMultitouchDriver', '8440.1', '是'], ['msdosfs', '1.10', '否'], ['exfat', '1.4', '否']].map(a => ({ n: a[0], v: a[1], src: 'Apple', l: a[2] })),
    detail: r => [H(0, r.n + '：'), KV(1, '版本', r.v), KV(1, '获取来源', r.src), KV(1, '已载入', r.l), KV(1, '已公证', '不适用'), KV(1, '位置', '/System/Library/Extensions/' + r.n + '.kext'), KV(1, '依赖项', '满足')] } };
  N.fonts = { name: '字体', table: { cols: [['n', '字体名称', 40], ['k', '类型', 20], ['loc', '位置', 40]], rows: () => [['PingFang SC', 'TrueType'], ['Hiragino Sans GB', 'OpenType'], ['Songti SC', 'TrueType'], ['Kaiti SC', 'OpenType'], ['Helvetica Neue', 'TrueType'], ['Menlo', 'TrueType'],
    ['Avenir Next', 'TrueType'], ['Courier New', 'TrueType'], ['Georgia', 'TrueType'], ['Times New Roman', 'TrueType'], ['Futura', 'TrueType'], ['Optima', 'TrueType']].map(a => ({ n: a[0], k: a[1], loc: '/System/Library/Fonts/' + a[0].replace(/ /g, '') + (a[1] === 'OpenType' ? '.otf' : '.ttc') })),
    detail: r => [H(0, r.n + '：'), KV(1, '类型', r.k), KV(1, '位置', r.loc), KV(1, '有效', '是'), KV(1, '已启用', '是'), KV(1, '获取来源', 'Apple'), KV(1, '复制保护', '否')] } };
  N.frameworks = { name: '框架', table: { cols: [['n', '名称', 40], ['v', '版本', 20], ['src', '获取来源', 40]], rows: () => [['AppKit', '6.9'], ['AVFoundation', '2.0'], ['CoreData', '120'], ['CoreImage', '1.4.1'], ['CoreML', '1.0'], ['Foundation', '6.9'], ['Metal', '368.12'], ['QuartzCore', '1.11'], ['SwiftUI', '6.1.5'], ['WebKit', '20620'], ['Vision', '8.0.65']]
    .map(a => ({ n: a[0], v: a[1], src: 'Apple' })), detail: r => [H(0, r.n + '：'), KV(1, '版本', r.v), KV(1, '获取来源', r.src), KV(1, '私有', '否'), KV(1, '位置', '/System/Library/Frameworks/' + r.n + '.framework'), KV(1, '类型', 'Apple Silicon')] } };
  N.install = { name: '安装', table: { cols: [['n', '软件名称', 42], ['v', '版本', 18], ['src', '获取来源', 16], ['t', '安装日期', 24]], rows: c => {
    const now = Date.now(), base = [['macOS Sequoia 15.1', '15.1', '软件更新', 21], ['XProtectPayloads', '147', '软件更新', 9], ['XProtectPlistConfigData', '5279', '软件更新', 9], ['MRTConfigData', '1.93', '软件更新', 33], ['Gatekeeper Compatibility Data', '181', '软件更新', 40]]
      .map(a => ({ n: a[0], v: a[1], src: a[2], t: now - a[3] * DAY }));
    let store = [];
    try { store = OSSim.storeApps ? OSSim.storeApps.installed('macos').map(id => { const a = OSSim.storeApps.get(id) || {}; return { n: a.name || id, v: a.version || '1.0', src: 'App Store', t: now - 2 * DAY }; }) : []; } catch (e) {}
    return base.concat(store);
  }, show: { t: day }, detail: r => [H(0, r.n + '：'), KV(1, '版本', r.v), KV(1, '获取来源', r.src), KV(1, '安装日期', day(r.t))] } };
  N.lang = { name: '语言与地区', report: c => [H(0, '语言与地区设置：'), H(1, '系统设置：'), KV(2, '系统区域', '中文（中国大陆）'), KV(2, '系统语言', '简体中文'), H(1, '用户设置：'), KV(2, '用户区域', '中文（中国大陆）'), KV(2, '首选语言', '简体中文，English'), KV(2, '日历', '公历'), KV(2, '温度单位', '摄氏度'), KV(2, '度量衡', '公制'), KV(2, '24 小时制', yes(c.S.settings.clock24))] };
  N.logs = { name: '日志', table: { cols: [['n', '日志名称', 40], ['t', '上次修改日期', 30], ['p', '路径', 30]], rows: c => {
    const b = c.S.bootTime || Date.now(), at = ms => '[' + fmtDate(new Date(ms), 'MM-DD HH:mm:ss') + ']';
    return [{ n: '系统日志', t: Date.now() - 6e4, p: '/private/var/log/system.log', x: [at(b) + ' 内核：Darwin Kernel Version 24.1.0', at(b + 4e3) + ' loginwindow：登录窗口已启动', at(b + 9e3) + ' WindowServer：显示器 1 已联机', at(b + 15e3) + ' bluetoothd：蓝牙控制器已开启', at(Date.now() - 6e4) + ' syslogd：ASL 模块已载入'] },
      { n: '安装日志', t: Date.now() - 9 * DAY, p: '/private/var/log/install.log', x: [at(Date.now() - 21 * DAY) + ' softwareupdated：正在安装 macOS Sequoia 15.1', at(Date.now() - 21 * DAY + 9e5) + ' installd：安装成功', at(Date.now() - 9 * DAY) + ' softwareupdated：已更新 XProtectPayloads 147'] },
      { n: '电源管理日志', t: b, p: 'pmset -g log', x: [at(b) + ' 唤醒：用户激活', at(b + 2e3) + ' 电池：87%，未充电', at(b + 3e3) + ' 断言：PreventUserIdleDisplaySleep 已创建'] }];
  }, show: { t: day }, detail: r => [H(0, r.n + '：'), KV(1, '路径', r.p), KV(1, '上次修改日期', day(r.t)), H(1, '内容：')].concat(r.x.map(l => KV(2, l.slice(0, 16), l.slice(17)))) } };
  N.panes = { name: '偏好设置面板', table: { cols: [['n', '偏好设置面板', 50], ['v', '版本', 20], ['src', '获取来源', 30]], rows: () => ['Apple 账户', '通用', '外观', '辅助功能', '控制中心', '桌面与程序坞', '显示器', '墙纸', '通知', '声音', '专注模式', '屏幕使用时间', '锁定屏幕', '隐私与安全性', '触控 ID 与密码', '用户与群组', '网络', '电池', '键盘', '触控板', '打印机与扫描仪']
    .map(n => ({ n, v: '15.1', src: 'Apple' })), detail: r => [H(0, r.n + '：'), KV(1, '版本', r.v), KV(1, '获取来源', r.src), KV(1, '受支持的平台', 'Apple Silicon'), KV(1, '可见', '是')] } };
  N.profiles = { name: '配置描述文件', empty: '此电脑没有安装配置描述文件。' };
  N.startup = { name: '启动项', empty: '此电脑没有安装旧式启动项。' };
  N.smartcard = { name: '智能卡', report: () => [H(0, '可用的智能卡读卡器：'), KV(1, '数量', 0), H(0, '智能卡驱动程序：'), KV(1, 'com.apple.CryptoTokenKit.pivtoken', '1.0')] };

  const TREE = [['hw', ['ata', 'applepay', 'audio', 'bt', 'camera', 'cardreader', 'controller', 'diag', 'burn', 'ethernet', 'display', 'memory', 'nvme', 'pci', 'power', 'printers', 'sas', 'sata', 'spi', 'storage', 'tb', 'usb']],
    ['net', ['firewall', 'locations', 'netvol', 'wwan', 'wifi']], ['sw', ['a11y', 'apps', 'dev', 'ext', 'fonts', 'frameworks', 'install', 'lang', 'logs', 'panes', 'profiles', 'startup', 'smartcard']]];
  const PARENT = {}; TREE.forEach(([p, kids]) => kids.forEach(k => { PARENT[k] = p; }));

  /* 报告行 → 纯文本 */
  const textOf = lines => lines.map(l => '    '.repeat(l[0] + 1) + l[1] + (l.length > 2 ? '：' + l[2] : '')).join('\n');
  function nodeText(id, c, all) {
    const n = N[id];
    if (n.empty) return n.empty;
    if (n.report) return textOf(n.report(c));
    const rows = n.table.rows(c);
    if (!rows.length) return '无';
    return all ? rows.map(r => textOf(n.table.detail(r, c))).join('\n\n') : textOf(n.table.detail(rows[0], c));
  }

  NS.defineApp({
    id: 'sysinfo', name: '系统信息', icon: 'system-information', bundle: '系统信息.app', utility: true, procName: 'System Information', keywords: 'system information 系统信息 系统报告 硬件 profiler xtxx',
    titlebar: 'plain', title: 'MacBook Air', w: 940, h: 620, minW: 680, minH: 420, single: true, cls: 'si-win',
    about: { version: '11.0', build: '1043' },
    menus(api, S) {
      const I = api.si, has = !!(I && api.win);
      return [
        { title: '文件', items: [{ label: '存储…', key: '⌘S', disabled: !has, action: () => I.saveAs() }, '-', { label: '打印…', key: '⌘P', disabled: !has, action: () => I.print() }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        { title: '编辑', items: [{ label: '拷贝', key: '⌘C', disabled: !has, action: () => I.copy() }, { label: '全选', key: '⌘A', disabled: !has, action: () => I.selectAll() }, '-',
          { label: '查找', key: '⌘F', disabled: !has, action: () => I.find() }, { label: '查找下一个', key: '⌘G', disabled: !has || !I.q, action: () => I.findNext(1) }, { label: '查找上一个', key: '⇧⌘G', disabled: !has || !I.q, action: () => I.findNext(-1) }] },
        { title: '显示', items: [{ label: '刷新', key: '⌘R', disabled: !has, action: () => I.refresh() }, '-',
          { label: '精简报告', checked: has && I.brief, disabled: !has, action: () => I.setBrief(true) }, { label: '完整报告', checked: has && !I.brief, disabled: !has, action: () => I.setBrief(false) }] },
        { title: '窗口', items: [{ label: '最小化', key: '⌘M', disabled: !has, action: () => S.minimizeActive() }, { label: '缩放', disabled: !has, action: () => S.zoomActive() }, '-',
          { label: '关于本机', action: () => S.openApp('about') }, { label: '系统信息', key: '⌘0', checked: has, action: () => has ? api.focus() : S.openApp('sysinfo') }, '-', { label: '前置全部窗口', action: () => S.bringAllToFront() }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      const I = api.si = { sel: store.get('sel', 'hw'), brief: store.get('brief', false), open: store.get('open', { hw: true, net: true, sw: true }), sort: {}, row: {}, q: '', hits: [], focus: 'tree' };
      if (!N[I.sel]) I.sel = 'hw';
      api.setTitle('MacBook Air');
      body.innerHTML = '<div class="si"><div class="si-tree" tabindex="-1"></div><div class="si-right"><div class="si-find"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="查找"></div>' +
        '<span class="si-fc"></span><button class="mx-btn mx-small" data-f="-1" title="查找上一个">' + NS.symSvg('nav-back', 10) + '</button><button class="mx-btn mx-small" data-f="1" title="查找下一个">' + NS.symSvg('nav-fwd', 10) + '</button><button class="mx-btn mx-small" data-f="done">完成</button></div>' +
        '<div class="si-top"></div><div class="si-split"></div><div class="si-detail"></div><div class="si-busy"><span class="mx-spinner"></span>正在收集系统信息…</div></div><div class="si-path"></div></div>';
      const $ = s => body.querySelector(s);
      const root = $('.si'), tree = $('.si-tree'), right = $('.si-right'), top = $('.si-top'), split = $('.si-split'), detail = $('.si-detail'), pathEl = $('.si-path'), findIn = $('.si-find input');
      const ctx = () => ({ S });
      let rowsCache = {};
      const rowsOf = id => rowsCache[id] || (rowsCache[id] = N[id].table.rows(ctx()));
      const kids = p => TREE.find(t => t[0] === p)[1].filter(k => !I.brief || N[k].brief);
      const order = () => TREE.reduce((a, [p]) => a.concat([p], I.open[p] || I.q ? kids(p) : []), []);
      const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hl = t => { const s = esc(t); return I.q ? s.replace(new RegExp(reEsc(esc(I.q)), 'gi'), m => '<mark>' + m + '</mark>') : s; };
      const has = t => !!I.q && String(t).toLowerCase().indexOf(I.q.toLowerCase()) >= 0;
      function setSplit(r) { right.style.setProperty('--si-top', (r * 100).toFixed(2) + '%'); }
      setSplit(store.get('split', .42));

      /* ---------- 树 ---------- */
      function renderTree() {
        tree.innerHTML = TREE.map(([p]) => '<div class="si-ti si-cat' + (p === I.sel ? ' si-sel' : '') + (I.hits.includes(p) ? ' si-hit' : '') + '" data-id="' + p + '"><button class="si-tw' + (I.open[p] ? ' si-open' : '') + '" data-tw="' + p + '">' + NS.symSvg('chev-right-sm', 9) + '</button>' + esc(N[p].name) + '</div>' +
          (I.open[p] ? kids(p).map(k => '<div class="si-ti' + (k === I.sel ? ' si-sel' : '') + (I.hits.includes(k) ? ' si-hit' : '') + '" data-id="' + k + '">' + esc(N[k].name) + '</div>').join('') : '')).join('');
      }
      /* ---------- 右侧 ---------- */
      function lineHtml(l) {
        return '<div class="si-l' + (l.length > 2 ? '' : ' si-h') + '" style="padding-left:' + (14 + l[0] * 20) + 'px">' + (l.length > 2 ? '<span class="si-k">' + hl(l[1]) + '：</span><span class="si-v">' + hl(l[2]) + '</span>' : hl(l[1])) + '</div>';
      }
      function curRows() {
        const n = N[I.sel]; if (!n.table) return [];
        const rows = rowsOf(I.sel).slice(), so = I.sort[I.sel];
        if (so) rows.sort((a, b) => { const x = a[so.k], y = b[so.k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'zh')) * so.d; });
        return rows;
      }
      function curRow() { const rows = curRows(); return rows.find(r => r.n === I.row[I.sel]) || rows[0] || null; }
      function currentLines() {
        const n = N[I.sel];
        if (n.empty) return null;
        if (n.report) return n.report(ctx());
        const r = curRow(); return r ? n.table.detail(r, ctx()) : [];
      }
      function renderRight() {
        const n = N[I.sel], isT = !!n.table;
        root.classList.toggle('si-notable', !isT);
        if (isT) {
          const rows = curRows(), so = I.sort[I.sel], cur = curRow(), sh = n.table.show || {};
          top.innerHTML = '<table class="mx-table si-t"><colgroup>' + n.table.cols.map(c => '<col style="width:' + c[2] + '%">').join('') + '</colgroup><thead><tr>' +
            n.table.cols.map(c => '<th data-k="' + c[0] + '" class="' + (so && so.k === c[0] ? 'si-sorted' : '') + '">' + esc(c[1]) + (so && so.k === c[0] ? '<span>' + (so.d > 0 ? '▲' : '▼') + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
            rows.map((r, i) => '<tr data-i="' + i + '" class="' + (r === cur ? 'mx-sel' : '') + '">' + n.table.cols.map(c => '<td>' + hl(sh[c[0]] ? sh[c[0]](r[c[0]]) : r[c[0]] == null ? '' : r[c[0]]) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
          if (!rows.length) top.insertAdjacentHTML('beforeend', '<div class="si-none">无</div>');
        } else top.innerHTML = '';
        const lines = currentLines();
        detail.innerHTML = lines ? lines.map(lineHtml).join('') : '<div class="si-none">' + esc(n.empty) + '</div>';
        const par = PARENT[I.sel];
        pathEl.innerHTML = '<span>' + esc(S.settings.computerName) + '</span>' + (par ? '<i>›</i><span>' + esc(N[par].name) + '</span>' : '') + '<i>›</i><span>' + esc(n.name) + '</span>';
        const fc = $('.si-fc'); if (fc) fc.textContent = I.q ? (I.hits.length ? I.hits.length + ' 个类别匹配' : '没有匹配') : '';
      }
      function render() { renderTree(); renderRight(); api.refreshMenus(); }
      I.go = function (id) {
        if (!N[id]) return;
        I.sel = id; store.set('sel', id);
        if (PARENT[id] && !I.open[PARENT[id]]) { I.open[PARENT[id]] = true; store.set('open', I.open); }
        if (I.q && N[id].table && !has((N[id].table.cols.map(c => c[1]).join(' ')))) {
          const r = rowsOf(id).find(x => has(textOf(N[id].table.detail(x, ctx())))); if (r) I.row[id] = r.n;
        }
        render(); detail.scrollTop = 0;
        const el = tree.querySelector('.si-sel'); if (el) el.scrollIntoView({ block: 'nearest' });
      };

      /* ---------- 查找（⌘F）：在所有类别（含表格每一行的详情）里找，命中的类别在树里标出，⌘G 跳到下一个 ---------- */
      function computeHits() {
        const c = ctx();
        I.hits = !I.q ? [] : TREE.reduce((a, [p]) => a.concat([p], kids(p)), []).filter(id => has(N[id].name) || has(nodeText(id, c, true)) || (N[id].table && rowsOf(id).some(r => N[id].table.cols.some(col => has(r[col[0]])))));
      }
      I.find = function () { root.classList.add('si-finding'); findIn.focus(); findIn.select(); };
      I.findNext = function (d) {
        if (!I.hits.length) return;
        const i = I.hits.indexOf(I.sel), n = I.hits.length;
        I.go(I.hits[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n]);
      };
      function endFind() { root.classList.remove('si-finding'); I.q = ''; findIn.value = ''; I.hits = []; render(); }
      findIn.addEventListener('input', () => { I.q = findIn.value.trim(); computeHits(); render(); });
      findIn.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); I.findNext(e.shiftKey ? -1 : 1); }
        else if (e.key === 'Escape') endFind();
        else if ((e.metaKey || e.ctrlKey) && (e.key === 'g' || e.key === 'G')) { e.preventDefault(); I.findNext(e.shiftKey ? -1 : 1); }
      });
      $('.si-find').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; if (b.dataset.f === 'done') endFind(); else I.findNext(+b.dataset.f); });

      /* ---------- 存储 / 打印 / 拷贝 / 刷新 ---------- */
      function reportText(scope) {
        const c = ctx(), ids = scope === 'cur' ? [I.sel] : TREE.reduce((a, [p]) => a.concat([p], kids(p)), []);
        return 'MacBook Air — 系统报告\n电脑名称：' + S.settings.computerName + '\n生成时间：' + fmtDate(new Date(), 'YYYY年M月D日 HH:mm:ss') + '\n报告类型：' + (scope === 'cur' ? '当前类别' : I.brief ? '精简报告' : '完整报告') + '\n\n' +
          ids.map(id => (PARENT[id] ? N[PARENT[id]].name + ' › ' : '') + N[id].name + '：\n\n' + nodeText(id, c, true)).join('\n\n\n') + '\n';
      }
      I.saveAs = function () {
        const dirs = [['/Users/user/Documents', '文稿'], ['/Users/user/Desktop', '桌面'], ['/Users/user/Downloads', '下载']];
        const o = { dir: store.get('saveDir', '/Users/user/Documents'), scope: 'all' };
        const sh = api.sheet('<div class="mx-sheet-pad si-sh"><div class="si-sh-t">存储系统报告</div><div class="si-form"><label>存储为：</label><input class="mx-field" value="' + esc(S.settings.computerName + '的系统报告') + '">' +
          '<label>位置：</label>' + NS.ui.popupHtml(dirs.map(([v, label]) => ({ v, label })), o.dir, 'data-k="dir"') +
          '<label>内容：</label>' + NS.ui.popupHtml([{ v: 'all', label: I.brief ? '精简报告（全部类别）' : '完整报告（全部类别）' }, { v: 'cur', label: '当前类别：' + N[I.sel].name }], 'all', 'data-k="scope"') + '</div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">存储</button></div>', { width: 440 });
        const inp = sh.el.querySelector('input');
        NS.ui.bindControls(sh.el, (k, v) => { o[k] = v; });
        setTimeout(() => { inp.focus(); inp.select(); }, 60);
        const ok = () => {
          const base = (inp.value.trim() || '系统报告').replace(/\//g, ':').replace(/\.txt$/i, ''), fs = S.fs, name = fs.uniqueName(o.dir, base, '.txt');
          fs.write(o.dir + '/' + name, reportText(o.scope), { parents: true });
          store.set('saveDir', o.dir); sh.close();
          api.notify({ title: '已存储系统报告', body: '“' + name + '”已存储到“' + dirs.find(d => d[0] === o.dir)[1] + '”。' });
        };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') sh.close(); });
        sh.el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        sh.el.querySelector('[data-b="1"]').addEventListener('click', ok);
      };
      /* 打印：把当前报告排成纸面版式放进隐藏的 iframe（srcdoc，本地内容），调用浏览器的打印 */
      I.print = function () {
        const f = document.createElement('iframe');
        f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px;top:0';
        f.srcdoc = '<!doctype html><meta charset="utf-8"><title>系统报告</title><style>body{font:11px/1.55 "PingFang SC","Microsoft YaHei",sans-serif;margin:24px;color:#000}pre{white-space:pre-wrap;font:inherit}h1{font-size:15px}</style><h1>MacBook Air — 系统报告</h1><pre>' + esc(reportText('all')) + '</pre>';
        f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 1500); };
        document.body.appendChild(f);
      };
      I.copy = function () {
        const s = String(window.getSelection() || '');
        if (s && body.contains(window.getSelection().anchorNode)) { S.setTextClip(s); return; }
        const lines = currentLines();
        S.setTextClip(N[I.sel].name + '：\n\n' + (lines ? textOf(lines) : N[I.sel].empty));
      };
      I.selectAll = function () { const r = document.createRange(); r.selectNodeContents(detail); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); };
      I.refresh = function () {
        root.classList.add('si-loading');
        api.timeout(() => { rowsCache = {}; if (I.q) computeHits(); root.classList.remove('si-loading'); render(); }, 500);
      };
      I.setBrief = function (b) {
        I.brief = b; store.set('brief', b);
        if (b && PARENT[I.sel] && !N[I.sel].brief) I.sel = PARENT[I.sel];
        if (I.q) computeHits();
        render();
      };

      /* ---------- 事件 ---------- */
      tree.addEventListener('click', e => {
        I.focus = 'tree';
        const tw = e.target.closest('[data-tw]');
        if (tw) { const p = tw.dataset.tw; I.open[p] = !I.open[p]; store.set('open', I.open); if (!I.open[p] && PARENT[I.sel] === p) I.go(p); else renderTree(); return; }
        const it = e.target.closest('[data-id]'); if (it) I.go(it.dataset.id);
      });
      top.addEventListener('click', e => {
        I.focus = 'table';
        const th = e.target.closest('th[data-k]');
        if (th) { const k = th.dataset.k, so = I.sort[I.sel]; I.sort[I.sel] = { k, d: so && so.k === k ? -so.d : 1 }; renderRight(); return; }
        const tr = e.target.closest('tr[data-i]'); if (tr) { const r = curRows()[+tr.dataset.i]; if (r) { I.row[I.sel] = r.n; renderRight(); } }
      });
      [top, detail].forEach(el => el.addEventListener('contextmenu', e => {
        const tr = e.target.closest('tr[data-i]'); if (tr) { const r = curRows()[+tr.dataset.i]; if (r) { I.row[I.sel] = r.n; renderRight(); } }
        e.preventDefault();
        api.menu([{ label: '拷贝', action: () => I.copy() }, { label: '全选', action: () => I.selectAll() }, '-', { label: '存储…', action: () => I.saveAs() }, { label: '打印…', action: () => I.print() }], S.evPos(e));
      }));
      /* 表格/详情分隔条：跟手拖动，松手才写入 */
      let drag = null;
      split.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { split.setPointerCapture(e.pointerId); } catch (x) {} drag = { r: right.getBoundingClientRect() }; split.classList.add('si-drag'); });
      split.addEventListener('pointermove', e => { if (!drag) return; drag.v = Math.min(.8, Math.max(.15, (e.clientY - drag.r.top) / drag.r.height)); setSplit(drag.v); });
      const endDrag = () => { if (!drag) return; if (drag.v) store.set('split', drag.v); drag = null; split.classList.remove('si-drag'); };
      split.addEventListener('pointerup', endDrag); split.addEventListener('pointercancel', endDrag);
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || NS.ui.menuOpen() || e.metaKey || e.ctrlKey || e.altKey || api.el.classList.contains('mx-has-sheet')) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const d = e.key === 'ArrowDown' ? 1 : -1;
        if (I.focus === 'table' && N[I.sel].table) {
          const rows = curRows(), i = rows.indexOf(curRow()), r = rows[Math.max(0, Math.min(rows.length - 1, i + d))];
          if (r) { I.row[I.sel] = r.n; renderRight(); const tr = top.querySelector('tr.mx-sel'); if (tr) tr.scrollIntoView({ block: 'nearest' }); }
        } else { const o = order(), i = o.indexOf(I.sel); I.go(o[Math.max(0, Math.min(o.length - 1, i + d))]); }
      });
      api.sub('settings', () => { rowsCache = {}; renderRight(); });
      api.sub('running', () => { delete rowsCache.apps; if (I.sel === 'apps') renderRight(); });
      render();
    }
  });
})();
