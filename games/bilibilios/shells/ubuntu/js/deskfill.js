/* OSSim · Ubuntu —— 默认桌面内容（DING 桌面图标）：常用应用的 .desktop 启动器 + 示例图片/文稿/文件夹
   NS.fillDesktop(fs) 由 shell.js 的一次性迁移（设置 deskFill）调用：新存档、老存档都只补一次；
   已有同名文件、已有同一应用的启动器就跳过；用户之后删掉不再补。 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};

  /* 桌面启动器（像从应用网格拖到桌面上的快捷方式） */
  NS.DESK_LAUNCHERS = ['firefox', 'files', 'settings', 'app-center', 'terminal', 'libreoffice-writer', 'libreoffice-calc', 'libreoffice-impress', 'boxes'];

  /* 示例办公文稿（共享办公引擎的 JSON 格式，LibreOffice 默认的 ODF 扩展名） */
  function officeSamples() {
    const O = OSSim.office;
    if (!O || !O.serialize) return {};
    const c = (v, s) => (s ? { v, s } : { v });
    const H = { b: true, bg: '#fde3d6' };
    const doc = O.serialize('doc', {
      html: '<h1>2026 年个人学习总结</h1><p><b>作者：</b>用户　<b>日期：</b>2026 年 11 月 20 日</p>' +
        '<h2>一、完成情况</h2><ul><li>熟悉了 GNOME 桌面、工作区和常用快捷键</li><li>能用终端完成文件管理、软件安装和日志查看</li><li>用 Python 写了三个自动整理文件的小脚本</li></ul>' +
        '<h2>二、遇到的问题</h2><p>刚开始不习惯没有"开始菜单"，后来发现按 <b>Super</b> 键打开概览，直接输入应用名称更快。</p>' +
        '<h2>三、下一步计划</h2><ol><li>学习 Shell 脚本与管道</li><li>了解 systemd 服务管理</li><li>把常用配置放进 Git 仓库</li></ol>',
      page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] }
    }, 'LibreOffice Writer');
    const sheet = O.serialize('sheet', { active: 0, sheets: [{ name: '工作表1', cells: {
      A1: c('类别', H), B1: c('九月', H), C1: c('十月', H), D1: c('十一月', H), E1: c('合计', H),
      A2: c('房租'), B2: c(2800), C2: c(2800), D2: c(2800), E2: c('=SUM(B2:D2)'),
      A3: c('餐饮'), B3: c(1460), C3: c(1525), D3: c(1390), E3: c('=SUM(B3:D3)'),
      A4: c('交通'), B4: c(320), C4: c(286), D4: c(305), E4: c('=SUM(B4:D4)'),
      A5: c('学习'), B5: c(199), C5: c(468), D5: c(120), E5: c('=SUM(B5:D5)'),
      A6: c('娱乐'), B6: c(360), C6: c(255), D6: c(410), E6: c('=SUM(B6:D6)'),
      A7: c('总计', { b: true }), B7: c('=SUM(B2:B6)', { b: true }), C7: c('=SUM(C2:C6)', { b: true }), D7: c('=SUM(D2:D6)', { b: true }), E7: c('=SUM(E2:E6)', { b: true })
    }, colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }, 'LibreOffice Calc');
    let n = 0;
    const T = (role, x, y, w, hh, fs, html, al) => ({ id: 'ub' + (n++), t: 'text', role, x, y, w, h: hh, fs, al, html });
    const slides = O.serialize('slides', { theme: 'facet', ratio: '16:9', slides: [
      { layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 44, '毕业旅行 · 云南七日', 'center'), T('sub', 140, 300, 680, 70, 24, '2026 年暑假 · 行程与预算', 'center')] },
      { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '行程安排'), T('body', 60, 130, 840, 370, 22, '<ul><li>第 1-2 天：昆明 · 滇池、翠湖</li><li>第 3-4 天：大理 · 洱海骑行、喜洲古镇</li><li>第 5-6 天：丽江 · 古城、玉龙雪山</li><li>第 7 天：返程</li></ul>')] },
      { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '预算（每人）'), T('body', 60, 130, 840, 370, 22, '<ul><li>交通：约 2400 元</li><li>住宿：约 1800 元</li><li>餐饮与门票：约 1500 元</li><li>合计：约 5700 元</li></ul>')] }
    ] }, 'LibreOffice Impress');
    return { '学习总结.odt': doc, '家庭账本.ods': sheet, '毕业旅行.odp': slides };
  }

  NS.fillDesktop = function (fs) {
    const dir = NS.HOME + '/桌面';
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    // 桌面上已经有的启动器（不管文件名叫什么）不再重复放
    const have = new Set();
    try { fs.list(dir).forEach(st => { const L = NS.launcherInfo(fs, st); if (L) have.add(L.id); }); } catch (e) {}
    NS.DESK_LAUNCHERS.forEach(id => { if (!have.has(id)) { try { NS.addDesktopLauncher(fs, id); } catch (e) { console.warn('[ubuntu] 桌面启动器', id, e); } } });
    const put = (p, data, mime) => { if (!fs.exists(p)) fs.write(p, data, mime ? { mime } : undefined); };
    const pics = NS.art.samplePictures();
    put(dir + '/湖畔清晨.svg', pics['湖畔清晨.svg'], 'image/svg+xml');
    put(dir + '/向日葵.svg', pics['向日葵.svg'], 'image/svg+xml');
    const docs = officeSamples();
    Object.keys(docs).forEach(k => put(dir + '/' + k, docs[k], 'application/x-ossim-office'));
    const album = dir + '/旅行照片';
    if (!fs.exists(album)) {
      fs.mkdir(album, { parents: true });
      put(album + '/夜空.svg', pics['夜空.svg'], 'image/svg+xml');
      put(album + '/抽象几何.svg', pics['抽象几何.svg'], 'image/svg+xml');
      put(album + '/湖畔清晨.svg', pics['湖畔清晨.svg'], 'image/svg+xml');
      (NS.art.wallpapers || []).slice(0, 2).forEach(w => put(album + '/' + w.id + '.svg', '@wallpaper:' + w.id, 'image/svg+xml'));
    }
  };
})();
