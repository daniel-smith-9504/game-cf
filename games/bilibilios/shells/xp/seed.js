/* ===========================================================
   OSSim · Windows XP —— 虚拟文件系统种子
   图片为原创 SVG；"音乐"为合成器乐谱（Windows Media Player 用 WebAudio 演奏，曲目均为公有领域旋律）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};

  NS.USER = '用户';
  NS.HOME = 'C:\\Documents and Settings\\' + NS.USER;
  NS.PATHS = {
    home: NS.HOME,
    desktop: NS.HOME + '\\桌面',
    docs: NS.HOME + '\\我的文档',
    pics: NS.HOME + '\\我的文档\\图片收藏',
    music: NS.HOME + '\\我的文档\\我的音乐',
    favorites: NS.HOME + '\\收藏夹',
    recent: NS.HOME + '\\Recent',
    startmenu: NS.HOME + '\\「开始」菜单',
    shared: 'C:\\Documents and Settings\\All Users\\共享文档',
    wallpapers: 'C:\\WINDOWS\\Web\\Wallpaper',
    recycler: 'C:\\RECYCLER',
    system32: 'C:\\WINDOWS\\system32'
  };

  const exe = (desc) => ({ $file: true, data: 'MZ\u0090\u0000\u0003 —— 模拟的 Win32 可执行文件（' + desc + '）。本文件只是占位，双击由外壳打开对应程序。', mime: 'application/x-msdownload' });
  const svg = s => ({ $file: true, data: s, mime: 'image/svg+xml' });
  const song = o => ({ $file: true, data: JSON.stringify(Object.assign({ ossimSynth: 1 }, o)), mime: 'audio/x-ms-wma' });

  /* ---------- 原创示例图片 ---------- */
  const PIC = {};
  PIC.lake = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><defs>' +
    '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a78c9"/><stop offset=".55" stop-color="#9cc6ec"/><stop offset="1" stop-color="#e6f1fb"/></linearGradient>' +
    '<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa3d6"/><stop offset="1" stop-color="#1d4f8a"/></linearGradient>' +
    '<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d97c2"/><stop offset="1" stop-color="#5a76a8"/></linearGradient>' +
    '<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f6f9e"/><stop offset="1" stop-color="#2f4e7c"/></linearGradient>' +
    '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7a2a"/><stop offset="1" stop-color="#1d4a14"/></linearGradient></defs>' +
    '<rect width="800" height="600" fill="url(#s)"/>' +
    '<ellipse cx="180" cy="110" rx="120" ry="22" fill="#fff" opacity=".7"/><ellipse cx="260" cy="95" rx="80" ry="18" fill="#fff" opacity=".6"/><ellipse cx="620" cy="150" rx="140" ry="20" fill="#fff" opacity=".5"/>' +
    '<path d="M0 330L90 250L160 290L260 180L330 240L420 160L520 260L600 210L700 280L800 230V360H0Z" fill="url(#m1)"/>' +
    '<path d="M260 180L290 205L275 210L300 230L330 240L300 215L310 212ZM420 160L450 190L440 195L470 215L460 200Z" fill="#fff" opacity=".85"/>' +
    '<path d="M0 360L120 300L220 340L330 290L460 350L560 300L680 345L800 310V380H0Z" fill="url(#m2)"/>' +
    '<rect y="372" width="800" height="228" fill="url(#w)"/>' +
    '<path d="M0 380L120 420L220 395L330 430L460 388L560 425L680 392L800 415V380Z" fill="#2f4e7c" opacity=".55"/>' +
    '<g stroke="#e6f1fb" stroke-width="2" opacity=".5"><path d="M80 440H200M300 470H450M520 455H600M150 510H330M420 530H640M60 560H190"/></g>' +
    '<path d="M0 372Q60 350 120 372L120 600H0Z" fill="url(#g)"/><path d="M640 372Q720 340 800 352V600H700Q680 470 640 372Z" fill="url(#g)"/>' +
    [30, 60, 90, 690, 730, 770].map((x, i) => '<path d="M' + x + ' ' + (300 + i % 3 * 8) + 'L' + (x - 22) + ' 385H' + (x + 22) + 'Z" fill="#1f4a1a"/><rect x="' + (x - 3) + '" y="385" width="6" height="14" fill="#3a2a1a"/>').join('') +
    '</svg>';
  PIC.sunset = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><defs>' +
    '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1d5a"/><stop offset=".35" stop-color="#a0406a"/><stop offset=".62" stop-color="#f08a3a"/><stop offset=".78" stop-color="#ffd27a"/></linearGradient>' +
    '<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e08a4a"/><stop offset="1" stop-color="#3a1d3a"/></linearGradient></defs>' +
    '<rect width="800" height="600" fill="url(#s)"/><circle cx="400" cy="400" r="150" fill="url(#sun)"/><circle cx="400" cy="400" r="58" fill="#fff6d0"/>' +
    '<g fill="#5a2a5a" opacity=".55"><ellipse cx="200" cy="180" rx="180" ry="14"/><ellipse cx="560" cy="220" rx="200" ry="12"/><ellipse cx="300" cy="280" rx="140" ry="8"/></g>' +
    '<rect y="430" width="800" height="170" fill="url(#sea)"/>' +
    '<g stroke="#ffe7a8" stroke-width="3" opacity=".7"><path d="M370 445H430M350 465H450M360 490H440M330 520H470M380 550H420"/></g>' +
    '<path d="M0 430Q80 380 160 410T320 430Z" fill="#2a1430"/><path d="M560 430Q660 370 800 400V430Z" fill="#2a1430"/>' +
    '<g fill="none" stroke="#2a1430" stroke-width="3" stroke-linecap="round"><path d="M520 170q10 -10 20 0q10 -10 20 0M580 140q8 -8 16 0q8 -8 16 0M480 200q7 -7 14 0q7 -7 14 0"/></g></svg>';
  PIC.sunflower = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><defs>' +
    '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f74d0"/><stop offset="1" stop-color="#b8dcf8"/></linearGradient>' +
    '<radialGradient id="c" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#8a5a1a"/><stop offset="1" stop-color="#3a220a"/></radialGradient>' +
    '<linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe14a"/><stop offset="1" stop-color="#f0a010"/></linearGradient></defs>' +
    '<rect width="800" height="600" fill="url(#s)"/><ellipse cx="640" cy="120" rx="110" ry="30" fill="#fff" opacity=".8"/><ellipse cx="700" cy="100" rx="60" ry="24" fill="#fff" opacity=".9"/>' +
    '<path d="M0 520Q200 470 400 510T800 490V600H0Z" fill="#4c9a2a"/>' +
    '<path d="M330 600Q340 450 360 300" stroke="#3a7a1a" stroke-width="14" fill="none"/><path d="M345 470Q260 420 230 440Q280 490 345 470Z" fill="#3f8a22"/><path d="M352 400Q440 360 470 380Q420 430 352 400Z" fill="#3f8a22"/>' +
    '<g transform="translate(365 230)">' + Array.from({ length: 22 }, (_, i) => '<ellipse cx="0" cy="-92" rx="20" ry="58" fill="url(#p)" stroke="#c88a00" stroke-width="2" transform="rotate(' + (i * 360 / 22) + ')"/>').join('') +
    '<circle r="62" fill="url(#c)"/>' + Array.from({ length: 60 }, (_, i) => { const a = i * 2.39996, r = 3.2 * Math.sqrt(i * 5.5); return '<circle cx="' + (Math.cos(a) * r).toFixed(1) + '" cy="' + (Math.sin(a) * r).toFixed(1) + '" r="3" fill="#2a1806" opacity=".6"/>'; }).join('') + '</g>' +
    '<g transform="translate(600 380) scale(.55)">' + Array.from({ length: 18 }, (_, i) => '<ellipse cx="0" cy="-90" rx="20" ry="56" fill="url(#p)" stroke="#c88a00" stroke-width="2" transform="rotate(' + (i * 20) + ')"/>').join('') + '<circle r="58" fill="url(#c)"/></g>' +
    '<path d="M600 600Q605 520 600 410" stroke="#3a7a1a" stroke-width="8" fill="none"/></svg>';
  PIC.winter = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><defs>' +
    '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb8d8"/><stop offset="1" stop-color="#eef3f9"/></linearGradient>' +
    '<linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d5e0ee"/></linearGradient></defs>' +
    '<rect width="800" height="600" fill="url(#s)"/>' +
    '<path d="M0 360L150 290L300 340L470 270L620 330L800 280V420H0Z" fill="#c7d6ea"/>' +
    '<path d="M0 430Q200 390 420 430T800 410V600H0Z" fill="url(#sn)"/>' +
    [[120, 330, 1.2], [210, 360, .9], [560, 320, 1.4], [660, 360, 1], [430, 380, .7], [740, 390, .8]].map(([x, y, s]) =>
      '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-6" y="70" width="12" height="40" fill="#4a3628"/>' +
      '<path d="M0 -60L-50 20H50Z" fill="#2a5a3a"/><path d="M0 -20L-62 75H62Z" fill="#244f33"/>' +
      '<path d="M0 -60L-22 -24Q0 -32 22 -24Z" fill="#fff"/><path d="M-50 20Q-25 8 0 16Q25 8 50 20L38 4Q0 -6 -38 4Z" fill="#fff"/><path d="M-62 75Q-30 60 0 70Q30 60 62 75L50 58Q0 46 -50 58Z" fill="#fff"/></g>').join('') +
    Array.from({ length: 80 }, (_, i) => '<circle cx="' + ((i * 97) % 800) + '" cy="' + ((i * 53) % 600) + '" r="' + (1 + i % 3) + '" fill="#fff" opacity=".85"/>').join('') + '</svg>';
  NS.PICS = PIC;   // 桌面示例图片（apps/desk.js）也用这几张

  /* ---------- 合成器曲目（公有领域旋律） ---------- */
  const SONGS = {
    ode: { title: '欢乐颂', artist: '贝多芬', album: '古典旋律合成器版', bpm: 132, wave: 'triangle',
      voices: ['E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2 D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2',
        'C3:2 G2:2 C3:2 G2:2 A2:2 F2:2 G2:4 C3:2 G2:2 C3:2 G2:2 A2:2 G2:2 C3:4 G2:2 C3:2 G2:2 C3:2 G2:2 C3:2 G2:4 C3:2 G2:2 C3:2 G2:2 A2:2 G2:2 C3:4'] },
    elise: { title: '致爱丽丝', artist: '贝多芬', album: '古典旋律合成器版', bpm: 150, wave: 'sine',
      voices: ['E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 R:.5 C4:.5 E4:.5 A4:.5 B4:1.5 R:.5 E4:.5 G#4:.5 B4:.5 C5:1.5 R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 R:.5 C4:.5 E4:.5 A4:.5 B4:1.5 R:.5 E4:.5 C5:.5 B4:.5 A4:3',
        'R:4 A2:.5 E3:.5 A3:.5 R:1.5 E2:.5 E3:.5 G#3:.5 R:1.5 A2:.5 E3:.5 A3:.5 R:4.5 A2:.5 E3:.5 A3:.5 R:1.5 E2:.5 E3:.5 G#3:.5 R:1.5 A2:.5 E3:.5 A3:2'] },
    star: { title: '小星星', artist: '法国民谣', album: '童谣合成器版', bpm: 112, wave: 'square',
      voices: ['C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2',
        'C3:2 E3:2 F3:2 E3:2 D3:2 C3:2 G2:2 C3:2 E3:2 D3:2 C3:2 G2:2 E3:2 D3:2 C3:2 G2:2 C3:2 E3:2 F3:2 E3:2 D3:2 C3:2 G2:2 C3:2'] },
    canon: { title: '卡农', artist: '帕赫贝尔', album: '古典旋律合成器版', bpm: 76, wave: 'triangle',
      voices: ['F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2 D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 A4 G4 B4 A4 G4',
        'D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2 D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2 D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2'] }
  };
  NS.SONGS = SONGS;

  /* "我的文档"里的 Office 示例文件（共享办公引擎的 JSON 格式；只在新建文件系统时写入，老存档不受影响） */
  function officeSamples() {
    const O = OSSim.office; if (!O || !O.serialize) return {};
    const cell = v => ({ v });
    return {
      '寒假计划.docx': O.serialize('doc', { html: '<h1>寒假计划</h1><p>这个寒假要做的几件事：</p><ul><li>每天背 30 个英语单词</li><li>做完数学练习册</li><li>学会五笔打字，目标 60 字/分钟</li><li>春节回老家看爷爷奶奶</li></ul><p><b>口号：</b>不浪费每一天！</p>' }, 'Microsoft Word'),
      '家庭开支.xlsx': O.serialize('sheet', { active: 0, sheets: [{ name: 'Sheet1', cells: {
        A1: cell('项目'), B1: cell('一月'), C1: cell('二月'), D1: cell('合计'),
        A2: cell('伙食'), B2: cell('620'), C2: cell('580'), D2: cell('=SUM(B2:C2)'),
        A3: cell('水电煤'), B3: cell('135'), C3: cell('160'), D3: cell('=SUM(B3:C3)'),
        A4: cell('电话费'), B4: cell('88'), C4: cell('95'), D4: cell('=SUM(B4:C4)'),
        A5: cell('合计'), B5: cell('=SUM(B2:B4)'), C5: cell('=SUM(C2:C4)'), D5: cell('=SUM(D2:D4)')
      }, colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }, 'Microsoft Excel')
    };
  }

  NS.seed = function () {
    const H = {
      '桌面': {
        '使用说明.txt': '欢迎使用 BiliBiliOS · Windows XP 界面复刻\r\n========================================\r\n\r\n这是一个界面复刻学习作品，与 Microsoft 无关。\r\n所有图标、壁纸、图片均为原创绘制，不含任何微软原版文件。\r\n\r\n可以试试：\r\n  · 双击桌面上的“我的电脑”浏览文件；右键可以新建文件夹、文本文档\r\n  · 「开始」→ 所有程序 → 游戏 → 扫雷 / 纸牌\r\n  · 「开始」→ 运行，输入 notepad、calc、mspaint、cmd、winmine、taskmgr\r\n  · 在桌面空白处右键 → 属性，更换壁纸、配色方案和屏幕保护程序\r\n  · 删除的文件会进入回收站，可以还原\r\n  · Ctrl+Alt+Delete 不会被浏览器放行，请用 Ctrl+Shift+Esc 或运行 taskmgr 打开任务管理器\r\n\r\n文件保存在浏览器本地（IndexedDB），刷新后仍在。\r\n'
      },
      '我的文档': {
        '图片收藏': {
          '湖光山色.svg': svg(PIC.lake), '日落.svg': svg(PIC.sunset), '向日葵.svg': svg(PIC.sunflower), '雪景.svg': svg(PIC.winter)
        },
        '我的音乐': {
          '示例音乐': {
            '欢乐颂.wma': song(SONGS.ode), '致爱丽丝.wma': song(SONGS.elise), '小星星.wma': song(SONGS.star), '卡农.wma': song(SONGS.canon)
          }
        },
        '读书笔记.txt': '《平凡的世界》读书笔记\r\n\r\n第一部\r\n  孙少平在县城读高中，每天只吃得起黑面馍。\r\n  “生活不能等待别人来安排，要自己去争取和奋斗。”\r\n\r\n待续……\r\n',
        '待办事项.txt': '本周待办\r\n--------\r\n[x] 整理照片\r\n[ ] 给电脑装上杀毒软件\r\n[ ] 刻录一张 MP3 光盘\r\n[ ] 周末去网吧和同学打 CS\r\n[ ] 备份“我的文档”到 D 盘\r\n',
        '我的视频': {},
        ...officeSamples()
      },
      '收藏夹': {
        // 浏览器只能上哔哩哔哩（网络策略），收藏夹和"链接"栏只放它
        '链接': { '哔哩哔哩.url': '[InternetShortcut]\r\nURL=https://www.bilibili.com/\r\n' },
        '哔哩哔哩.url': '[InternetShortcut]\r\nURL=https://www.bilibili.com/\r\n'
      },
      '「开始」菜单': { '程序': { '附件': {}, '启动': {}, '游戏': {} } },
      'Recent': { $hidden: true },
      'Cookies': { $hidden: true },
      'Local Settings': { $hidden: true, 'Temp': {}, 'Temporary Internet Files': {} }
    };
    return {
      'C:': {
        'Documents and Settings': {
          [NS.USER]: H,
          'All Users': { '共享文档': { '共享图片': {}, '共享音乐': {}, '共享视频': {} }, '桌面': {}, '「开始」菜单': { '程序': {} } },
          'Default User': { $hidden: true }
        },
        'Program Files': {
          'Common Files': { 'Microsoft Shared': {}, 'System': {} },
          'Internet Explorer': { 'iexplore.exe': exe('Internet Explorer') },
          'Microsoft Office': { 'OFFICE11': { 'WINWORD.EXE': exe('Microsoft Office Word 2003'), 'EXCEL.EXE': exe('Microsoft Office Excel 2003'), 'POWERPNT.EXE': exe('Microsoft Office PowerPoint 2003') } },
          'Windows Media Player': { 'wmplayer.exe': exe('Windows Media Player') },
          'Windows NT': { '附件': { 'wordpad.exe': exe('写字板') }, 'Pinball': {} },
          'Outlook Express': { 'msimn.exe': exe('Outlook Express') },
          'Messenger': {}, 'Movie Maker': {}, 'NetMeeting': {}, 'Online Services': {}, 'WindowsUpdate': {}, 'xerox': {}
        },
        'WINDOWS': {
          'system32': {
            'calc.exe': exe('计算器'), 'cmd.exe': exe('命令提示符'), 'notepad.exe': exe('记事本'), 'mspaint.exe': exe('画图'),
            'winmine.exe': exe('扫雷'), 'sol.exe': exe('纸牌'), 'taskmgr.exe': exe('任务管理器'), 'control.exe': exe('控制面板'),
            'winver.exe': exe('关于 Windows'), 'shimgvw.dll': { $file: true, data: 'MZ 图片和传真查看器' },
            'drivers': { 'etc': { 'hosts': '# Copyright (c) 1993-1999 Microsoft Corp.\r\n#\r\n# 这是 TCP/IP for Windows 使用的示例 HOSTS 文件。\r\n\r\n127.0.0.1       localhost\r\n', 'services': '' } },
            'config': {}, 'dllcache': {}, 'spool': { 'PRINTERS': {} }
          },
          'Web': { 'Wallpaper': {} },
          'Fonts': {}, 'Help': {}, 'Media': {}, 'Temp': {}, 'Cursors': {}, 'inf': {}, 'Prefetch': {},
          'explorer.exe': exe('Windows 资源管理器'), 'notepad.exe': exe('记事本'), 'regedit.exe': exe('注册表编辑器'),
          'win.ini': '; for 16-bit app support\r\n[fonts]\r\n[extensions]\r\n[mci extensions]\r\n[files]\r\n[Mail]\r\nMAPI=1\r\n',
          'system.ini': '; for 16-bit app support\r\n[drivers]\r\nwave=mmdrv.dll\r\ntimer=timer.drv\r\n\r\n[mci]\r\n[driver32]\r\n[386enh]\r\nwoafont=dosapp.FON\r\nEGA80WOA.FON=EGA80WOA.FON\r\n',
          'WindowsUpdate.log': '2026-11-19\t08:00:00\t 900\t 904\tAgent\t*************\r\n2026-11-19\t08:00:00\t 900\t 904\tAgent\t** START **  Agent: Finding updates [CallerId = AutomaticUpdates]\r\n2026-11-19\t08:00:02\t 900\t 904\tAgent\t  * Offline: 无法连接到更新服务器（离线模拟）\r\n',
          'setuplog.txt': '安装程序日志（模拟）\r\n安装完成。\r\n'
        },
        'RECYCLER': { $hidden: true, 'INFO2': { $file: true, data: '[]', hidden: true } },
        'boot.ini': { $file: true, hidden: true, data: '[boot loader]\r\ntimeout=30\r\ndefault=multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS\r\n[operating systems]\r\nmulti(0)disk(0)rdisk(0)partition(1)\\WINDOWS="Microsoft Windows XP Professional" /noexecute=optin /fastdetect\r\n' },
        'AUTOEXEC.BAT': '', 'CONFIG.SYS': ''
      },
      'D:': {
        '软件': { '装机必备.txt': '装机必备软件清单\r\n\r\n· 输入法\r\n· 解压缩工具\r\n· 播放器\r\n· 杀毒软件\r\n· 下载工具\r\n' },
        '资料': { '学习计划.txt': '寒假学习计划\r\n\r\n1. 每天背 30 个单词\r\n2. 做完数学练习册\r\n3. 学会打字（目标 60 字/分钟）\r\n' },
        '游戏': {},
        '备份': {}
      }
    };
  };
})();
