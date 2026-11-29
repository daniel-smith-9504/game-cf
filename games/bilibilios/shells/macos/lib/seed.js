/* ===========================================================
   macOS · VFS 种子 + 自绘"照片"生成器
   NS.seed()                → 文件系统初始树（/Applications、/System、/Users/user/...）
   NS.photo(seed, kind, o)  → 一张矢量风景"照片"的 SVG 字符串（照片/预览/壁纸缩略图共用）
   NS.PHOTOS                → 种子照片清单 [{ name, seed, kind, date }]
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;

  /* ---------------- 照片生成 ---------------- */
  const KINDS = ['mountain', 'sea', 'forest', 'city', 'desert', 'aurora', 'flower', 'lake', 'snow', 'sunset'];
  NS.PHOTO_KINDS = KINDS;
  function rnd(seed) { const r = OSSim.u.rng(seed * 9301 + 49297); return (a, b) => a + (b - a) * r(); }
  function ridge(R, y0, amp, n, w, hgt) {
    let d = 'M0 ' + hgt + ' L0 ' + y0.toFixed(1);
    let y = y0;
    for (let i = 1; i <= n; i++) { y = y0 + R(-amp, amp) * (0.6 + 0.4 * Math.sin(i)); d += ' L' + (w * i / n).toFixed(1) + ' ' + y.toFixed(1); }
    return d + ' L' + w + ' ' + hgt + ' Z';
  }
  NS.photo = function (seed, kind, o) {
    o = o || {};
    const W = 1500, H = 1000, R = rnd(seed), id = 'p' + seed + kind.slice(0, 2);
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"' + (o.size ? ' width="' + o.size + '" height="' + Math.round(o.size * H / W) + '"' : '') + '><defs>';
    const sky = {
      mountain: ['#5b8fd6', '#a9cdf0', '#f3e3c8'], sea: ['#2f7fd0', '#8cc4ef', '#fde3b6'], forest: ['#7fb0d6', '#cfe5ee', '#eef3e0'],
      city: ['#0b1030', '#26285a', '#7a3d6a'], desert: ['#3f87d3', '#9fd0f2', '#f6d9a7'], aurora: ['#030b1c', '#0b2442', '#12304a'],
      flower: ['#bfe3f7', '#e9f6fb', '#ffffff'], lake: ['#6aa5dc', '#b9dbf4', '#f0f4f2'], snow: ['#9ab8d6', '#d5e3ef', '#f4f7fa'], sunset: ['#2b2d6e', '#d0587e', '#ffb35c']
    }[kind];
    const hue = R(-12, 12);
    s += '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".6" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>';
    s += '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#fff8e0" stop-opacity=".95"/><stop offset=".25" stop-color="#ffe8b0" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>';
    s += '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8cc9"/><stop offset="1" stop-color="#0f3f6e"/></linearGradient>';
    s += '<filter id="' + id + 'b"><feGaussianBlur stdDeviation="18"/></filter></defs>';
    s += '<g style="filter:hue-rotate(' + hue.toFixed(0) + 'deg)">';
    s += '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 's)"/>';
    const sunX = R(300, 1200), sunY = R(180, 420);
    if (kind !== 'city' && kind !== 'aurora') s += '<circle cx="' + sunX + '" cy="' + sunY + '" r="260" fill="url(#' + id + 'g)"/>';
    if (kind === 'sunset' || kind === 'sea' || kind === 'desert') s += '<circle cx="' + sunX + '" cy="' + (kind === 'sunset' ? 560 : sunY) + '" r="' + (kind === 'sunset' ? 70 : 46) + '" fill="#fff4d6" opacity=".95"/>';
    // 云
    if (['mountain', 'sea', 'desert', 'lake', 'forest', 'flower'].includes(kind)) for (let i = 0; i < 5; i++) {
      const cx = R(0, W), cy = R(80, 340), cw = R(120, 260);
      s += '<g fill="#fff" opacity="' + R(.45, .8).toFixed(2) + '" filter="url(#' + id + 'b)"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + cw + '" ry="' + (cw * .28) + '"/><ellipse cx="' + (cx + cw * .4) + '" cy="' + (cy - 20) + '" rx="' + (cw * .6) + '" ry="' + (cw * .3) + '"/></g>';
    }
    if (kind === 'aurora') {
      for (let i = 0; i < 160; i++) s += '<circle cx="' + R(0, W).toFixed(0) + '" cy="' + R(0, 620).toFixed(0) + '" r="' + R(.8, 2.4).toFixed(1) + '" fill="#fff" opacity="' + R(.3, .9).toFixed(2) + '"/>';
      for (let i = 0; i < 3; i++) s += '<path d="M-50 ' + R(300, 420) + ' C 400 ' + R(80, 300) + ', 900 ' + R(380, 520) + ', 1600 ' + R(150, 300) + '" stroke="' + ['#3dffb0', '#30e0a0', '#a070ff'][i] + '" stroke-width="' + R(70, 140) + '" fill="none" opacity=".45" filter="url(#' + id + 'b)"/>';
    }
    if (kind === 'city') {
      for (let i = 0; i < 90; i++) s += '<circle cx="' + R(0, W).toFixed(0) + '" cy="' + R(0, 400).toFixed(0) + '" r="' + R(.6, 1.8).toFixed(1) + '" fill="#fff" opacity="' + R(.2, .8).toFixed(2) + '"/>';
      s += '<circle cx="' + R(200, 1300) + '" cy="150" r="38" fill="#fdf6dd"/>';
      let x = 0;
      while (x < W) {
        const bw = R(50, 130), bh = R(220, 640), col = ['#1a1d3a', '#141730', '#20244a'][Math.floor(R(0, 3))];
        s += '<rect x="' + x.toFixed(0) + '" y="' + (H - bh).toFixed(0) + '" width="' + bw.toFixed(0) + '" height="' + bh.toFixed(0) + '" fill="' + col + '"/>';
        for (let wy = H - bh + 16; wy < H - 20; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 16) if (R(0, 1) > .55) s += '<rect x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="7" height="10" fill="' + (R(0, 1) > .3 ? '#ffd27a' : '#9fd3ff') + '" opacity="' + R(.5, 1).toFixed(2) + '"/>';
        x += bw + R(2, 10);
      }
      s += '<rect y="' + (H - 60) + '" width="' + W + '" height="60" fill="#0a0c1c"/>';
    }
    if (['mountain', 'lake', 'snow', 'aurora', 'sunset'].includes(kind)) {
      const cols = kind === 'snow' ? ['#c9d6e3', '#a8bbcf', '#8aa1b8'] : kind === 'aurora' ? ['#0d1d2c', '#0a1622', '#060e17'] : kind === 'sunset' ? ['#6b3a6e', '#4a2a55', '#2b1a3a'] : ['#7d93b8', '#5d7898', '#3e5a74'];
      cols.forEach((c, i) => {
        s += '<path d="' + ridge(R, 470 + i * 110, 120 - i * 25, 9 + i * 3, W, H) + '" fill="' + c + '"/>';
        if (i === 0 && (kind === 'mountain' || kind === 'snow')) s += '<path d="' + ridge(R, 470, 120, 9, W, H).replace(/Z$/, '') + '" fill="none" stroke="#fff" stroke-width="10" opacity=".55"/>';
      });
    }
    if (kind === 'sea' || kind === 'lake' || kind === 'sunset') {
      const wy = kind === 'lake' ? 760 : 600;
      s += '<rect y="' + wy + '" width="' + W + '" height="' + (H - wy) + '" fill="' + (kind === 'sunset' ? '#3a2a5a' : 'url(#' + id + 'w)') + '" opacity="' + (kind === 'lake' ? .85 : 1) + '"/>';
      for (let i = 0; i < 40; i++) s += '<rect x="' + R(0, W).toFixed(0) + '" y="' + R(wy + 10, H).toFixed(0) + '" width="' + R(30, 160).toFixed(0) + '" height="3" rx="1.5" fill="#fff" opacity="' + R(.1, .35).toFixed(2) + '"/>';
      if (kind !== 'lake') s += '<rect x="' + (sunX - 40) + '" y="' + wy + '" width="80" height="' + (H - wy) + '" fill="#fff3c8" opacity=".25" filter="url(#' + id + 'b)"/>';
      if (kind === 'sea') s += '<path d="M0 ' + (H - 120) + ' Q 400 ' + (H - 190) + ' 800 ' + (H - 130) + ' T ' + W + ' ' + (H - 150) + ' V ' + H + ' H 0 Z" fill="#f1dcb0"/>';
    }
    if (kind === 'forest' || kind === 'lake' || kind === 'snow') {
      const rows = kind === 'forest' ? 3 : 1;
      for (let r = 0; r < rows; r++) {
        const base = (kind === 'lake' ? 770 : 640) + r * 130, col = kind === 'snow' ? ['#2e4a3c', '#24392f'][r % 2] : ['#3f6b45', '#2e5535', '#1f3f27'][r];
        for (let x = -20; x < W + 40; x += R(28, 60)) {
          const th = R(120, 260) * (1 + r * .3), tw = th * .32;
          s += '<path d="M' + x.toFixed(0) + ' ' + (base - th).toFixed(0) + ' L' + (x + tw).toFixed(0) + ' ' + base + ' L' + (x - tw).toFixed(0) + ' ' + base + ' Z" fill="' + col + '"/>';
          if (kind === 'snow') s += '<path d="M' + x.toFixed(0) + ' ' + (base - th).toFixed(0) + ' L' + (x + tw * .35).toFixed(0) + ' ' + (base - th * .65).toFixed(0) + ' L' + (x - tw * .35).toFixed(0) + ' ' + (base - th * .65).toFixed(0) + ' Z" fill="#fff"/>';
        }
        if (kind !== 'lake') s += '<rect y="' + base + '" width="' + W + '" height="' + (H - base) + '" fill="' + (kind === 'snow' ? '#eef3f8' : col) + '"/>';
      }
    }
    if (kind === 'desert') {
      ['#e9b770', '#d99a55', '#c67f3e'].forEach((c, i) => {
        const y = 600 + i * 120;
        s += '<path d="M0 ' + y + ' Q ' + R(200, 500) + ' ' + (y - R(60, 160)) + ' ' + R(700, 900) + ' ' + y + ' T ' + W + ' ' + (y - R(20, 80)) + ' V ' + H + ' H 0 Z" fill="' + c + '"/>';
      });
    }
    if (kind === 'flower') {
      s += '<rect y="620" width="' + W + '" height="380" fill="#7cb85a"/>';
      for (let i = 0; i < 46; i++) {
        const fx = R(0, W), fy = R(560, 1000), fr = R(14, 40) * (fy / 800), col = ['#ff6b8a', '#ffd23f', '#ffffff', '#c86bff', '#ff8f4a'][Math.floor(R(0, 5))];
        s += '<path d="M' + fx.toFixed(0) + ' ' + fy.toFixed(0) + ' v' + (fr * 2.5).toFixed(0) + '" stroke="#3f7a32" stroke-width="' + (fr / 6).toFixed(1) + '"/>';
        for (let p = 0; p < 6; p++) { const a = p * Math.PI / 3; s += '<ellipse cx="' + (fx + Math.cos(a) * fr * .7).toFixed(1) + '" cy="' + (fy + Math.sin(a) * fr * .7).toFixed(1) + '" rx="' + (fr * .55).toFixed(1) + '" ry="' + (fr * .38).toFixed(1) + '" transform="rotate(' + (p * 60) + ' ' + (fx + Math.cos(a) * fr * .7).toFixed(1) + ' ' + (fy + Math.sin(a) * fr * .7).toFixed(1) + ')" fill="' + col + '"/>'; }
        s += '<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + (fr * .35).toFixed(1) + '" fill="#f6b21a"/>';
      }
    }
    s += '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'g)" opacity=".08"/>';
    s += '</g></svg>';
    return s;
  };

  const PH = [];
  const places = ['mountain', 'sea', 'forest', 'city', 'desert', 'aurora', 'flower', 'lake', 'snow', 'sunset'];
  for (let i = 0; i < 24; i++) {
    const d = new Date(2026, 10, 18 - Math.floor(i * 3.7), 9 + (i * 5) % 11, (i * 17) % 60);
    PH.push({ name: 'IMG_' + (4210 + i * 7) + '.HEIC', seed: 11 + i * 13, kind: places[i % places.length], date: d.getTime(), fav: i % 5 === 1 });
  }
  NS.PHOTOS = PH;

  /* ---------------- 文件系统种子 ---------------- */
  const plist = (name, id) => '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>CFBundleName</key>\n\t<string>' + name + '</string>\n\t<key>CFBundleIdentifier</key>\n\t<string>com.ossim.' + id + '</string>\n\t<key>CFBundleShortVersionString</key>\n\t<string>15.1</string>\n</dict>\n</plist>\n';
  const app = (name, id) => ({ Contents: { 'Info.plist': plist(name, id), MacOS: { [id]: '#!binary' }, Resources: {} } });
  const svgFile = (svg) => ({ $file: true, data: svg, mime: 'image/svg+xml' });
  /* 办公文稿（OSSim 自定义 JSON，不是真正的 iWork/OOXML 格式） */
  const officeFile = (kind, app, data) => ({ $file: true, mime: 'application/x-ossim-office', data: JSON.stringify({ $header: 'OSSim Office 文档 · JSON · 不是 OOXML', format: 'ossim-office', version: 1, kind, meta: { modified: '2026-11-18T10:20:00.000Z', app }, data }, null, 1) });
  const sheetCells = rows => { const c = {}; rows.forEach((r, i) => r.forEach((v, j) => { if (v !== '') c[String.fromCharCode(65 + j) + (i + 1)] = i === 0 ? { v, s: { b: true } } : { v }; })); return c; };
  NS.officeSeedFile = officeFile; NS.officeSheetCells = sheetCells;

  NS.seed = function () {
    const apps = {};
    NS.appList.forEach(id => {
      const d = NS.apps[id];
      if (d.system || d.utility) return;
      apps[d.bundle] = app(d.name, id);
    });
    ['邮件', '信息', '地图', 'FaceTime 通话', '通讯录', '无边记', '播客', 'TV', '图书', '股市', '家庭', '语音备忘录', '查找', '快捷指令', '翻译', '密码', 'Photo Booth'].forEach(n => { apps[n + '.app'] = app(n, n); });
    const util = {};
    NS.appList.forEach(id => { const d = NS.apps[id]; if (d.utility) util[d.bundle] = app(d.name, id); });
    util['磁盘工具.app'] = app('磁盘工具', 'diskutility');
    util['系统信息.app'] = app('系统信息', 'sysinfo');
    apps.Utilities = util;

    const pics = {};
    PH.slice(0, 8).forEach(p => { pics[p.name.replace('.HEIC', '.jpg')] = svgFile(NS.photo(p.seed, p.kind)); });

    return {
      Applications: apps,
      Library: { Fonts: {}, Preferences: {}, 'Application Support': {}, 'Desktop Pictures': {} },
      System: { Library: { CoreServices: { 'Finder.app': app('访达', 'finder'), 'SystemVersion.plist': plist('macOS', 'system') }, Fonts: {} }, Applications: {} },
      Users: {
        Shared: {},
        user: {
          Desktop: {
            '会议纪要.txt': '产品周会 · 11月18日\n\n参会：小王、小李、我\n\n1. 新版首页设计稿评审通过，周五前出切图。\n2. 登录流程改为短信验证码 + 密码两种方式。\n3. 下周三之前整理用户反馈 Top 10。\n\n待办：\n- [ ] 和设计确认深色模式配色\n- [x] 更新排期表\n',
            '截屏 2026-11-18 15.42.11.png': svgFile(NS.photo(77, 'lake')),
            '旅行计划': { '行程.txt': '云南 7 日游\n\nD1 昆明 → 大理\nD2 洱海环湖骑行\nD3 苍山索道\nD4 丽江古城\nD5 玉龙雪山\nD6 泸沽湖\nD7 返程\n', '预算.csv': '项目,金额\n机票,2400\n住宿,1800\n餐饮,1200\n门票,650\n交通,500\n' }
          },
          Documents: {
            '读书笔记.txt': '《设计心理学》读书笔记\n\n· 可供性（affordance）：物品本身暗示了它的用法。\n· 意符（signifier）：告诉人们该在哪里操作。\n· 反馈要及时、明确，否则用户会反复操作。\n· 概念模型要和用户的心智模型一致。\n',
            '欢迎使用 BiliBiliOS.rtf': '欢迎使用 BiliBiliOS 的 macOS 复刻！\n\n这是一个用网页技术复刻的 macOS Sequoia 界面，用来学习界面设计与交互细节。\n\n你可以：\n• 在程序坞里打开应用，悬停查看放大效果；\n• 点菜单栏右上角的控制中心调节亮度和音量；\n• 按 ⌘ 空格（或 Ctrl 空格）打开聚焦搜索；\n• 在系统设置里切换深色模式、强调色和墙纸。\n\n本作品与 Apple Inc. 无关。\n',
            '工作': {
              '季度总结.md': '# 第三季度工作总结\n\n## 完成情况\n- 上线新版设置页\n- 修复 128 个问题\n- 性能提升 23%\n\n## 下季度计划\n1. 无障碍适配\n2. 国际化\n',
              '数据.csv': '月份,访问量,注册数\n7月,12034,830\n8月,15120,1022\n9月,18850,1310\n'
            },
            'hello.py': '#!/usr/bin/env python3\n\ndef main():\n    print("你好，macOS！")\n\nif __name__ == "__main__":\n    main()\n',
            '家庭开支.numbers': officeFile('sheet', 'Numbers', { active: 0, sheets: [{ name: '工作表 1', cells: sheetCells([['项目', '十月', '十一月'], ['房租', 3200, 3200], ['餐饮', 1850, 1720], ['交通', 420, 388], ['水电', 260, 245], ['合计', '=SUM(B2:B5)', '=SUM(C2:C5)']]), colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }),
            '读书会邀请.pages': officeFile('doc', 'Pages', { html: '<h1>十二月读书会</h1><p>时间：12 月 6 日（周六）下午 2 点</p><p>地点：社区图书馆二楼活动室</p><p>本期书目：《设计心理学》</p><p><br></p><p>欢迎带上你的读书笔记，一起聊聊"好设计"是什么样的。</p>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] } })
          },
          Downloads: {
            'Sequoia 使用技巧.txt': 'macOS Sequoia 小技巧\n\n1. 把窗口拖到屏幕边缘即可平铺。\n2. 按住 Option 点按绿色按钮可以缩放而不是全屏。\n3. ⌘ + 空格 打开聚焦搜索，可以直接算数：输入 128*4。\n4. 控制中心可以调节显示器亮度和声音。\n',
            '风景.jpg': svgFile(NS.photo(205, 'mountain')),
            'BiliBiliOS-1.0.dmg': { $file: true, data: 'koly-fake-disk-image', mime: 'application/x-apple-diskimage' }
          },
          Pictures: pics,
          Music: { '音乐': { Media: {} } },
          Movies: {},
          Public: { 'Drop Box': {} },
          Library: { Preferences: {}, 'Application Support': {}, Caches: {}, Mobile: {} },
          '.Trash': {},
          '.zshrc': '# ~/.zshrc\nexport PATH="/opt/homebrew/bin:$PATH"\nalias ll="ls -lG"\nalias la="ls -laG"\n',
          '.zsh_history': ''
        }
      },
      bin: { zsh: '#!binary', ls: '#!binary', cat: '#!binary', echo: '#!binary' },
      usr: { bin: {}, local: {}, lib: {}, share: {} },
      opt: { homebrew: { bin: {}, Cellar: {} } },
      etc: { hosts: '##\n# Host Database\n##\n127.0.0.1\tlocalhost\n255.255.255.255\tbroadcasthost\n::1             localhost\n', shells: '/bin/bash\n/bin/csh\n/bin/dash\n/bin/ksh\n/bin/sh\n/bin/tcsh\n/bin/zsh\n' },
      private: { tmp: {}, var: {} },
      tmp: {},
      Volumes: {}
    };
  };
})();
