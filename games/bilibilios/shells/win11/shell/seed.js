/* Win11 · 虚拟磁盘初始内容 NS.buildSeed() */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const svg = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>');
  function pic(kind) {
    const defs = '<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + kind[0] + '"/><stop offset="1" stop-color="' + kind[1] + '"/></linearGradient></defs>';
    return svg(960, 640, defs + '<rect width="960" height="640" fill="url(#a)"/><circle cx="' + kind[3] + '" cy="170" r="70" fill="' + kind[4] + '" opacity=".9"/>' +
      '<path d="M0 470 Q200 340 400 450 T800 400 L960 430 V640 H0z" fill="' + kind[2] + '" opacity=".85"/><path d="M0 540 Q250 450 520 540 T960 520 V640 H0z" fill="#000" opacity=".28"/>');
  }
  const txt = s => s.replace(/\n/g, '\r\n');
  NS.buildSeed = function () {
    const exe = id => ({ $file: true, data: 'app:' + id, mime: 'application/x-msdownload' });
    const sys32 = {};
    [['notepad', 'notepad'], ['calc', 'calc'], ['mspaint', 'paint'], ['cmd', 'cmd'], ['taskmgr', 'taskmgr'], ['explorer', 'explorer'], ['SnippingTool', 'snip'], ['control', 'control'], ['mmc', 'hyperv'], ['winver', 'about']]
      .forEach(a => { sys32[a[0] + '.exe'] = exe(a[1]); });
    sys32.WindowsPowerShell = { v1_0: { 'powershell.exe': exe('powershell') } };
    sys32.drivers = { etc: { hosts: txt('# Copyright (c) Microsoft Corp.\n127.0.0.1       localhost\n::1             localhost\n') } };
    const user = {
      '桌面': {},
      '文档': {
        '欢迎使用.txt': txt('欢迎使用 Windows 11！\n\n这是一份示例文本文档，可以用记事本打开、编辑并保存。\n\n提示：按 Win 键打开开始菜单，右键桌面可以个性化。\n'),
        '购物清单.txt': txt('牛奶\n鸡蛋\n全麦面包\n苹果\n咖啡豆\n'),
        '会议记录.md': txt('# 周会记录\n\n- 讨论了项目进度\n- 确定下周计划\n- 待办：整理文档\n'),
        '数据.csv': txt('姓名,年龄,城市\n张三,28,北京\n李四,34,上海\n王五,25,广州\n'),
        '项目资料': { '说明.txt': txt('项目资料文件夹。\n') }
      },
      '图片': {
        '本机照片': {}, '屏幕截图': {},
        '日落.svg': { $file: true, data: pic(['#ff9a56', '#7b3f8c', '#2d1b4e', 700, '#ffe29a']), mime: 'image/svg+xml' },
        '山谷.svg': { $file: true, data: pic(['#6cc0f0', '#d6f0ff', '#2e7d52', 220, '#fff7c2']), mime: 'image/svg+xml' },
        '夜空.svg': { $file: true, data: pic(['#0b1a40', '#3a2c78', '#10142e', 760, '#e8ecff']), mime: 'image/svg+xml' }
      },
      '音乐': {}, '视频': {},
      '下载': { '安装说明.txt': txt('从 Microsoft Store 获取应用。\n') },
      AppData: { $hidden: true, Local: {}, Roaming: {} }
    };
    return {
      'C:': {
        Users: { '用户': user, Public: { Documents: { 'Hyper-V': { 'Virtual Hard Disks': {} } }, Downloads: {}, Pictures: {} } },
        Windows: { System32: sys32, Web: { Wallpaper: {} }, Fonts: {}, 'notepad.exe': exe('notepad'), 'explorer.exe': exe('explorer'), 'win.ini': txt('; for 16-bit app support\n[fonts]\n[extensions]\n') },
        'Program Files': { 'Microsoft Edge': {}, 'Windows NT': {}, 'Hyper-V': {} },
        'Program Files (x86)': {},
        ProgramData: { Microsoft: { Windows: { 'Hyper-V': {} } } },
        '$Recycle.Bin': { $hidden: true }
      },
      'D:': { '资料': { '备份.txt': txt('这是数据盘 D: 上的示例文件。\n') }, '软件': {} }
    };
  };
})();
