/* ===========================================================
   Win7 · 文件系统种子（首次启动时生成；示例图片用 canvas 现画）
   NS.buildSeed() → VFS seed 对象
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};

  const app = id => ({ $file: true, data: 'app:' + id + '\n' + 'MZ'.padEnd(64, '\u0000'), mime: 'application/x-msdownload' });
  const url = u => '[InternetShortcut]\r\nURL=' + u + '\r\n';
  const json = o => JSON.stringify(o);

  /* ---------- 示例图片 ---------- */
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function jpg(c) { try { return { $file: true, data: c.toDataURL('image/jpeg', 0.86), mime: 'image/jpeg' }; } catch (e) { return ''; } }
  function grad(g, y0, y1, stops) { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(s => l.addColorStop(s[0], s[1])); return l; }
  const W = 800, H = 600;

  function tulips() {
    const c = cv(W, H), g = c.getContext('2d'), r = OSSim.u.rng(31);
    g.fillStyle = grad(g, 0, H, [[0, '#6fb8f5'], [0.5, '#cfe9fb'], [1, '#e9f6ff']]); g.fillRect(0, 0, W, H);
    for (let row = 0; row < 5; row++) {
      const n = 9 + row * 3, sc = 0.45 + row * 0.22, y0 = H * (0.42 + row * 0.13);
      for (let i = 0; i < n; i++) {
        const x = (i + r() * 0.7) * W / n, y = y0 + r() * 20;
        const col = r() < 0.6 ? ['#ff4a3a', '#b8140a'] : ['#ffd23a', '#e08a00'];
        g.strokeStyle = '#3f8a24'; g.lineWidth = 5 * sc; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8 * sc, y + 80 * sc, x - 4 * sc, H + 10); g.stroke();
        g.fillStyle = '#4f9a2c'; g.beginPath(); g.ellipse(x + 14 * sc, y + 70 * sc, 9 * sc, 40 * sc, 0.4, 0, 7); g.fill();
        const lg = g.createLinearGradient(x, y - 50 * sc, x, y); lg.addColorStop(0, col[0]); lg.addColorStop(1, col[1]);
        g.fillStyle = lg; g.beginPath();
        g.moveTo(x - 22 * sc, y - 48 * sc); g.quadraticCurveTo(x - 26 * sc, y, x, y + 2 * sc); g.quadraticCurveTo(x + 26 * sc, y, x + 22 * sc, y - 48 * sc);
        g.lineTo(x + 11 * sc, y - 34 * sc); g.lineTo(x, y - 52 * sc); g.lineTo(x - 11 * sc, y - 34 * sc); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x - 8 * sc, y - 28 * sc, 5 * sc, 16 * sc, 0.2, 0, 7); g.fill();
      }
    }
    return jpg(c);
  }
  function penguins() {
    const c = cv(W, H), g = c.getContext('2d'), r = OSSim.u.rng(5);
    g.fillStyle = grad(g, 0, H, [[0, '#9fc9e8'], [0.45, '#e2eef7'], [0.46, '#f4f8fb'], [1, '#d5e3ee']]); g.fillRect(0, 0, W, H);
    g.fillStyle = '#c6d9e8'; g.beginPath(); g.moveTo(0, H * 0.46); for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.46 - r() * 30); g.lineTo(W, H * 0.46); g.fill();
    [[250, 330, 1], [430, 300, 1.15], [600, 350, 0.95]].forEach(p => {
      const [x, y, s] = p;
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(0, 175, 70, 14, 0, 0, 7); g.fill();
      g.fillStyle = '#16191e'; g.beginPath(); g.ellipse(0, 70, 62, 110, 0, 0, 7); g.fill();
      g.fillStyle = '#fbfbf8'; g.beginPath(); g.ellipse(0, 88, 44, 88, 0, 0, 7); g.fill();
      g.fillStyle = '#16191e'; g.beginPath(); g.arc(0, -40, 40, 0, 7); g.fill();
      g.fillStyle = '#f5a623'; g.beginPath(); g.ellipse(-26, -28, 14, 9, 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(26, -28, 14, 9, -0.6, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-14, -46, 6, 0, 7); g.arc(14, -46, 6, 0, 7); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.arc(-13, -46, 3, 0, 7); g.arc(13, -46, 3, 0, 7); g.fill();
      g.fillStyle = '#e0731a'; g.beginPath(); g.moveTo(-9, -32); g.lineTo(9, -32); g.lineTo(0, -12); g.fill();
      g.fillStyle = '#16191e'; g.beginPath(); g.ellipse(-58, 70, 14, 60, 0.25, 0, 7); g.ellipse(58, 70, 14, 60, -0.25, 0, 7); g.fill();
      g.fillStyle = '#e0731a'; g.beginPath(); g.ellipse(-22, 172, 20, 7, 0, 0, 7); g.ellipse(22, 172, 20, 7, 0, 0, 7); g.fill();
      g.restore();
    });
    return jpg(c);
  }
  function lighthouse() {
    const c = cv(W, H), g = c.getContext('2d'), r = OSSim.u.rng(9);
    g.fillStyle = grad(g, 0, H * 0.6, [[0, '#1e5fa8'], [1, '#bfe0f5']]); g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 6; i++) { const x = r() * W, y = 60 + r() * 150; g.beginPath(); g.ellipse(x, y, 60 + r() * 60, 16, 0, 0, 7); g.ellipse(x + 40, y - 10, 40, 18, 0, 0, 7); g.fill(); }
    g.fillStyle = grad(g, H * 0.6, H, [[0, '#2a6fa8'], [1, '#0d3a66']]); g.fillRect(0, H * 0.6, W, H * 0.4);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 80; i++) g.fillRect(r() * W, H * 0.6 + r() * H * 0.4, 20 + r() * 40, 2);
    g.fillStyle = '#3b3a36'; g.beginPath(); g.moveTo(330, H); g.lineTo(380, H * 0.7); g.lineTo(470, H * 0.66); g.lineTo(560, H * 0.72); g.lineTo(640, H); g.fill();
    g.fillStyle = '#6b5a44'; g.beginPath(); g.moveTo(380, H * 0.72); g.lineTo(470, H * 0.68); g.lineTo(540, H * 0.73); g.lineTo(470, H * 0.76); g.fill();
    const lx = 470, top = 150, bot = H * 0.68;
    for (let i = 0; i < 6; i++) {
      const y0 = top + (bot - top) * i / 6, y1 = top + (bot - top) * (i + 1) / 6;
      const w0 = 26 + i * 6, w1 = 26 + (i + 1) * 6;
      g.fillStyle = i % 2 ? '#f2f2ee' : '#d8261c'; g.beginPath(); g.moveTo(lx - w0, y0); g.lineTo(lx + w0, y0); g.lineTo(lx + w1, y1); g.lineTo(lx - w1, y1); g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(lx, top); g.lineTo(lx + 26, top); g.lineTo(lx + 62, bot); g.lineTo(lx, bot); g.fill();
    g.fillStyle = '#2b2b2b'; g.fillRect(lx - 34, top - 8, 68, 10);
    g.fillStyle = '#fff6b0'; g.fillRect(lx - 20, top - 46, 40, 38);
    g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(lx - 20, top - 46, 40, 38);
    g.fillStyle = '#c0201a'; g.beginPath(); g.moveTo(lx - 28, top - 46); g.lineTo(lx, top - 74); g.lineTo(lx + 28, top - 46); g.fill();
    return jpg(c);
  }
  function jellyfish() {
    const c = cv(W, H), g = c.getContext('2d'), r = OSSim.u.rng(17);
    g.fillStyle = grad(g, 0, H, [[0, '#062a52'], [1, '#00101f']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(160,220,255,' + r() * 0.3 + ')'; g.beginPath(); g.arc(r() * W, r() * H, r() * 2.5, 0, 7); g.fill(); }
    [[380, 230, 1.2, '#ffb36a'], [620, 150, 0.6, '#ff8fb0'], [170, 380, 0.7, '#ffc98a']].forEach(j => {
      const [x, y, s, col] = j;
      g.save(); g.translate(x, y); g.scale(s, s);
      g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(0, -20, 10, 0, 0, 130); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,150,80,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(255,200,140,.75)'; g.beginPath(); g.moveTo(-90, 10); g.bezierCurveTo(-90, -110, 90, -110, 90, 10); g.quadraticCurveTo(0, 30, -90, 10); g.fill();
      g.strokeStyle = 'rgba(255,220,180,.6)'; g.lineWidth = 3;
      for (let k = 0; k < 9; k++) { g.beginPath(); const sx = -75 + k * 19; g.moveTo(sx, 14); g.bezierCurveTo(sx + 20, 90, sx - 20, 160, sx + 10, 240 + r() * 60); g.stroke(); }
      g.restore();
    });
    return jpg(c);
  }
  function desert() { const c = NS.wallpapers ? NS.wallpapers.render('dunes', W, H) : cv(W, H); return jpg(c); }
  function chrysanthemum() {
    const c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = grad(g, 0, H, [[0, '#2f5a1c'], [1, '#0e2108']]); g.fillRect(0, 0, W, H);
    const cx = 400, cy = 300;
    for (let layer = 0; layer < 5; layer++) {
      const n = 22 + layer * 4, len = 260 - layer * 46, wd = 26 - layer * 3;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + layer * 0.3;
        g.save(); g.translate(cx, cy); g.rotate(a);
        const lg = g.createLinearGradient(0, 0, len, 0); lg.addColorStop(0, '#9a2a00'); lg.addColorStop(0.4, '#e2561a'); lg.addColorStop(1, '#ffb03a');
        g.fillStyle = lg; g.beginPath(); g.ellipse(len / 2, 0, len / 2, wd / 2, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(120,30,0,.35)'; g.lineWidth = 1; g.stroke();
        g.restore();
      }
    }
    const rg = g.createRadialGradient(cx, cy, 2, cx, cy, 40); rg.addColorStop(0, '#ffcf4a'); rg.addColorStop(1, '#a8400a');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fill();
    return jpg(c);
  }

  const MUSIC = [
    { f: '春日序曲.mp3', title: '春日序曲', artist: 'BiliBiliOS 室内乐团', album: '四季小品', genre: '古典', year: 2009, dur: 156, seed: 3, bpm: 104, key: 0 },
    { f: '夜空.mp3', title: '夜空', artist: '晨星', album: '城市之光', genre: '流行', year: 2009, dur: 188, seed: 7, bpm: 84, key: 5 },
    { f: '山间小路.mp3', title: '山间小路', artist: '林间乐队', album: '远方', genre: '民谣', year: 2008, dur: 204, seed: 11, bpm: 118, key: 7 }
  ];

  NS.sampleMusic = MUSIC;
  NS.samplePics = { tulips, penguins, lighthouse, jellyfish, desert, chrysanthemum };   // 桌面示例图片（apps/desk.js）也用
  NS.buildSeed = function () {
    const F = NS.files;
    const music = {}; MUSIC.forEach(m => { music[m.f] = { $file: true, data: json(Object.assign({ type: 'ossim-audio' }, m)), mime: 'audio/mpeg' }; });
    const pics = {
      '八仙花.jpg': null, '菊花.jpg': chrysanthemum(), '企鹅.jpg': penguins(), '灯塔.jpg': lighthouse(), '沙漠.jpg': desert(), '水母.jpg': jellyfish(), '郁金香.jpg': tulips()
    };
    delete pics['八仙花.jpg'];
    const docs = {
      '欢迎使用 Windows 7.txt': '欢迎使用 Windows 7！\r\n\r\n这是 BiliBiliOS 中的 Windows 7 旗舰版界面复刻。你可以：\r\n\r\n· 把窗口拖到屏幕顶部最大化，拖到左右边缘占半屏（Aero Snap）\r\n· 鼠标停在任务栏按钮上查看窗口缩略图（Aero Peek）\r\n· 右键任务栏按钮打开跳转列表\r\n· 鼠标移到任务栏最右端，透视桌面\r\n· 按 Alt+` 或 Alt+Tab 切换窗口，Ctrl+Win+Tab 打开 Flip 3D\r\n· 在桌面右键 → 个性化，更换主题、桌面背景和窗口颜色\r\n\r\n本作品为界面复刻学习作品，与 Microsoft 公司无关。\r\n',
      '工作计划.txt': '本周工作计划\r\n============\r\n\r\n周一  整理文档库，归档旧文件\r\n周二  更新个人简历\r\n周三  备份照片到移动硬盘\r\n周四  学习 PowerShell 基础命令\r\n周五  周总结\r\n',
      '读书笔记.txt': '《人月神话》读书笔记\r\n\r\n1. 向进度落后的项目中增加人手，只会使进度更加落后。\r\n2. 概念完整性是系统设计中最重要的考虑因素。\r\n3. 没有银弹。\r\n'
    };
    /* Office 示例文件（共享办公引擎的 JSON 格式；只在新建文件系统时写入，老存档不受影响） */
    const O = OSSim.office;
    if (O && O.serialize) {
      const c = v => ({ v });
      docs['会议纪要.docx'] = O.serialize('doc', { html: '<h1>项目周会纪要</h1><p><b>时间：</b>周一上午 10:00　<b>地点：</b>3 号会议室</p><h2>议题</h2><ol><li>上周进度回顾</li><li>新版本发布计划</li><li>测试环境资源分配</li></ol><h2>结论</h2><p>下周三前完成测试，周五发布。各组长周四下班前提交风险清单。</p>' }, 'Microsoft Word');
      docs['季度销售.xlsx'] = O.serialize('sheet', { active: 0, sheets: [{ name: 'Sheet1', cells: {
        A1: c('地区'), B1: c('第一季度'), C1: c('第二季度'), D1: c('第三季度'), E1: c('合计'),
        A2: c('华北'), B2: c('1280'), C2: c('1430'), D2: c('1520'), E2: c('=SUM(B2:D2)'),
        A3: c('华东'), B3: c('1650'), C3: c('1720'), D3: c('1890'), E3: c('=SUM(B3:D3)'),
        A4: c('华南'), B4: c('1340'), C4: c('1260'), D4: c('1475'), E4: c('=SUM(B4:D4)'),
        A5: c('总计'), B5: c('=SUM(B2:B4)'), C5: c('=SUM(C2:C4)'), D5: c('=SUM(D2:D4)'), E5: c('=SUM(E2:E4)')
      }, colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }, 'Microsoft Excel');
    }
    const seed = {
      'C:': {
        '$Recycle.Bin': { $hidden: true },
        'Program Files': {
          'Common Files': { 'microsoft shared': {}, 'System': {} },
          'Internet Explorer': { 'iexplore.exe': app('ie'), 'ExtExport.exe': app('ie') },
          'Microsoft Office': { 'Office14': { 'WINWORD.EXE': app('winword'), 'EXCEL.EXE': app('excel'), 'POWERPNT.EXE': app('powerpnt') } },
          'Windows Defender': { 'MSASCui.exe': '' },
          'Windows Journal': {},
          'Windows Mail': {},
          'Windows Media Player': { 'wmplayer.exe': app('wmp'), 'setup_wm.exe': '' },
          'Windows NT': { 'Accessories': { 'wordpad.exe': app('notepad') } },
          'Windows Photo Viewer': { 'PhotoViewer.dll': '' },
          'Windows Sidebar': { 'sidebar.exe': app('gadgets'), 'Gadgets': {} },
          'Microsoft Games': { 'Minesweeper': { 'MineSweeper.exe': app('mines') }, 'Solitaire': { 'Solitaire.exe': app('solitaire') } }
        },
        'Program Files (x86)': { 'Common Files': {}, 'Internet Explorer': { 'iexplore.exe': app('ie') }, 'Windows Media Player': { 'wmplayer.exe': app('wmp') } },
        'ProgramData': { $hidden: true, 'Microsoft': {} },
        'Users': {
          [F.USER]: {
            '桌面': { '关于 BiliBiliOS.txt': 'BiliBiliOS · Windows 7 旗舰版 界面复刻\r\n\r\n这是一个纯前端的界面复刻学习作品，所有图标、壁纸与示例图片均为程序绘制，\r\n不包含任何 Microsoft 原版文件、图片、字体或声音。与 Microsoft 公司无关。\r\n' },
            '文档': docs,
            '图片': {},
            '音乐': {},
            '视频': {},
            '下载': {},
            '收藏夹': { '收藏夹栏': { '哔哩哔哩.url': url('https://www.bilibili.com/') }, '哔哩哔哩.url': url('https://www.bilibili.com/') },   // 浏览器只能上哔哩哔哩（网络策略）
            '链接': { '哔哩哔哩.url': url('https://www.bilibili.com/') },
            '联系人': {},
            '保存的游戏': {},
            '搜索': {},
            '虚拟机': { 'Windows XP Mode.vmcx': JSON.stringify({ name: 'Windows XP Mode', os: 'xp', mem: 512, created: Date.now() }), 'Windows 7 测试机.vmcx': JSON.stringify({ name: 'Windows 7 测试机', os: 'win7', mem: 1024, created: Date.now() }) }
          },
          'Public': {
            '公用文档': {}, '公用下载': {},
            '公用图片': { '示例图片': pics },
            '公用音乐': { '示例音乐': music },
            '公用视频': { '示例视频': { '野生动物.wmv': { $file: true, data: json({ type: 'ossim-video', title: '野生动物', dur: 30, seed: 2 }), mime: 'video/x-ms-wmv' } } }
          }
        },
        'Windows': {
          'System32': {
            'calc.exe': app('calc'), 'cmd.exe': app('cmd'), 'control.exe': app('control'), 'mspaint.exe': app('paint'), 'notepad.exe': app('notepad'),
            'SnippingTool.exe': app('snip'), 'StikyNot.exe': app('sticky'), 'taskmgr.exe': app('taskmgr'), 'winver.exe': app('winver'), 'explorer.exe': app('explorer'),
            'drivers': { 'etc': { 'hosts': '# Copyright (c) 1993-2009 Microsoft Corp.\r\n#\r\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\r\n#\r\n# localhost name resolution is handled within DNS itself.\r\n#\t127.0.0.1       localhost\r\n#\t::1             localhost\r\n' } },
            'WindowsPowerShell': { 'v1.0': { 'powershell.exe': app('powershell') } },
            'config': {}, 'zh-CN': {}
          },
          'Fonts': {}, 'Help': {}, 'Media': {}, 'Temp': {}, 'Logs': {},
          'Web': { 'Wallpaper': { 'Windows': {}, '风景': {}, '自然': {}, '场景': {} } },
          'explorer.exe': app('explorer'), 'notepad.exe': app('notepad'), 'regedit.exe': app('regedit'), 'winhlp32.exe': app('help'),
          'win.ini': '; for 16-bit app support\r\n[fonts]\r\n[extensions]\r\n[mci extensions]\r\n[files]\r\n[Mail]\r\nMAPI=1\r\n',
          'system.ini': '; for 16-bit app support\r\n[386Enh]\r\nwoafont=dosapp.fon\r\nEGA80WOA.FON=EGA80WOA.FON\r\n\r\n[drivers]\r\nwave=mmdrv.dll\r\ntimer=timer.drv\r\n'
        },
        'pagefile.sys': { $file: true, data: '', hidden: true }, 'hiberfil.sys': { $file: true, data: '', hidden: true }
      }
    };
    // 我的图片/音乐里放快捷方式式的样例（真实 Win7 示例在公用文件夹，库会聚合）
    return seed;
  };
  NS.HIDDEN_NAMES = ['$recycle.bin', 'programdata', 'pagefile.sys', 'hiberfil.sys', 'system volume information', 'recovery', 'boot', 'bootmgr', 'desktop.ini'];
})();
