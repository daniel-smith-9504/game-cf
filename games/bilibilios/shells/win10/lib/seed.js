/* ===========================================================
   Win10 · 虚拟文件系统种子（只在第一次开机时生成）
   图片用 art/walls*.js 的生成器同步绘制成 JPEG data URL
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;

  function img(id, w, h) {
    try { return { $file: true, data: NS.walls.canvas(id, w || 960, h || 600).toDataURL('image/jpeg', 0.85), mime: 'image/jpeg' }; }
    catch (e) { return { $file: true, data: '', mime: 'image/jpeg' }; }
  }
  const exe = a => 'app:' + a;

  NS.buildSeed = function () {
    const today = OSSim.u.fmtDate(new Date(), 'YYYY年M月D日');
    return {
      'C:': {
        '$Recycle.Bin': { $hidden: true },
        'PerfLogs': {},
        'Program Files': {
          'Common Files': { 'microsoft shared': {} },
          'Hyper-V': { 'vmms.exe': exe('hyperv') },
          'Windows Defender': { 'MSASCui.exe': exe('settings') },
          'Windows NT': { 'Accessories': { 'wordpad.exe': exe('notepad') } },
          'Windows Mail': {},
          'WindowsApps': { $hidden: true },
          'WindowsPowerShell': { 'Modules': {} }
        },
        'Program Files (x86)': {
          'Common Files': {},
          'Microsoft': { 'Edge': { 'Application': { 'msedge.exe': exe('edge'), '119.0.2151.72': {} } } },
          'Windows Media Player': {}
        },
        'ProgramData': { $hidden: true, 'Microsoft': { 'Windows': { 'Start Menu': { 'Programs': {} } } } },
        'Users': {
          '用户': {
            '桌面': { 'Microsoft Edge.lnk': JSON.stringify({ app: 'edge' }) },
            '文档': {
              '工作计划.txt': '本周工作计划（' + today + '）\r\n\r\n1. 整理项目文档，归档到"文档\\项目资料"\r\n2. 周三下午 3 点项目例会\r\n3. 完成季度总结初稿\r\n4. 更新测试虚拟机\r\n\r\n备注：周五前把截图发给组长。\r\n',
              '读我.txt': '欢迎使用 Windows 10（BiliBiliOS 界面复刻）\r\n\r\n这是一份界面复刻学习作品，与 Microsoft 公司无关。\r\n所有图标、壁纸均为程序自绘。\r\n\r\n小技巧：\r\n· Ctrl+Esc 打开开始菜单（浏览器会拦截 Win 键）\r\n· 按住 Alt 再按 ` 切换窗口（代替 Alt+Tab）\r\n· 把窗口拖到屏幕左右边缘可以贴靠\r\n· 右下角的操作中心里可以调亮度、开夜间模式\r\n',
              '会议记录.txt': '项目例会记录\r\n\r\n参会：张三、李四、王五\r\n议题：\r\n  - 新版界面评审\r\n  - 测试计划\r\n结论：下周一提交测试版本。\r\n',
              '项目资料': { '需求说明.txt': '需求说明 v1.2\r\n\r\n1. 支持深色模式\r\n2. 支持多桌面\r\n3. 启动时间小于 3 秒\r\n', '数据.csv': '月份,访问量,下载量\r\n1月,12034,881\r\n2月,13870,1022\r\n3月,15211,1307\r\n' },
              '自定义 Office 模板': {}
            },
            '下载': { 'BiliBiliOS 使用说明.txt': 'BiliBiliOS 是一个纯前端的多系统界面复刻学习项目。\r\n双击桌面上的"虚拟机"，点一下就能在窗口里启动另一个系统（甚至另一个 Windows 10）。\r\n' },
            '图片': {
              '本机照片': {}, '屏幕截图': {}, '保存的图片': {},
              '湖光山色.jpg': img('lake'), '海岸日落.jpg': img('coast'), '极光.jpg': img('aurora'), '鲜花.jpg': img('bloom'), '沙丘.jpg': img('dunes')
            },
            '音乐': {},
            '视频': { '捕获': {} },
            '3D 对象': {},
            'AppData': { $hidden: true, 'Local': { 'Temp': {}, 'Microsoft': {} }, 'LocalLow': {}, 'Roaming': { 'Microsoft': {} } },
            'NTUSER.DAT': { $file: true, data: 'regf', hidden: true }
          },
          'Public': { '公用文档': {}, '公用图片': {}, '公用视频': {}, '公用音乐': {}, '公用下载': {} }
        },
        'Windows': {
          'System32': {
            'calc.exe': exe('calc'), 'cmd.exe': exe('cmd'), 'control.exe': exe('control'), 'mspaint.exe': exe('paint'), 'notepad.exe': exe('notepad'),
            'SnippingTool.exe': exe('snip'), 'taskmgr.exe': exe('taskmgr'), 'winver.exe': exe('winver'), 'virtmgmt.msc': exe('hyperv'),
            'WindowsPowerShell': { 'v1.0': { 'powershell.exe': exe('powershell') } },
            'drivers': { 'etc': { 'hosts': '# Copyright (c) 1993-2009 Microsoft Corp.\r\n#\r\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\r\n#\r\n# localhost name resolution is handled within DNS itself.\r\n#\t127.0.0.1       localhost\r\n#\t::1             localhost\r\n' } },
            'config': { $hidden: true }
          },
          'SysWOW64': {},
          'Fonts': { 'msyh.ttc': { $file: true, data: 'font' }, 'segoeui.ttf': { $file: true, data: 'font' }, 'simsun.ttc': { $file: true, data: 'font' }, 'consola.ttf': { $file: true, data: 'font' } },
          'Web': { 'Wallpaper': { 'Windows': { 'img0.jpg': img('hero', 1280, 800) }, '鲜花': { 'img1.jpg': img('bloom', 960, 600) } }, 'Screen': { 'img100.jpg': img('lake', 960, 600) } },
          'Temp': {},
          'explorer.exe': exe('explorer'), 'notepad.exe': exe('notepad'),
          'win.ini': '; for 16-bit app support\r\n[fonts]\r\n[extensions]\r\n[mci extensions]\r\n[files]\r\n[Mail]\r\nMAPI=1\r\n',
          'system.ini': '; for 16-bit app support\r\n[386Enh]\r\nwoafont=dosapp.fon\r\nEGA80WOA.FON=EGA80WOA.FON\r\n[drivers]\r\nwave=mmdrv.dll\r\ntimer=timer.drv\r\n'
        }
      },
      'D:': {
        '资料': { '读书笔记.txt': '《代码大全》读书笔记\r\n\r\n- 变量名要表达意图\r\n- 函数只做一件事\r\n', '旅行照片': { '海边.jpg': img('coast', 640, 400) } },
        '软件': {},
        '虚拟机': { 'README.txt': '虚拟机的虚拟硬盘存放在这里。\r\n' }
      }
    };
  };
})();
