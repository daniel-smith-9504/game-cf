/* ===========================================================
   macOS · 默认桌面内容：示例图片（含截屏）、Pages/Numbers/Keynote 文稿、照片文件夹，
   以及 Safari浏览器、Pages、Numbers、Keynote、App Store、照片、系统设置 的替身（左下角小箭头）。
   NS.migrateDesktop(settings, fs) —— 一次性迁移（settings.deskFill）：新老存档都只补一次；
   已有同名项目就跳过（不覆盖、不重复）；用户之后删掉不再补。
   settings.deskOrder —— 没有手动摆放（排序方式"无"）时桌面图标的先后顺序（右上角起按列往下排）。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const DESK = '/Users/user/Desktop';

  /* 替身：应用 id 列表（名字 = 应用名，和"虚拟机"替身一样） */
  NS.DESK_ALIASES = ['safari', 'pages', 'numbers', 'keynote', 'appstore', 'photos', 'settings'];

  function officeSamples() {
    const F = NS.officeSeedFile, cells = NS.officeSheetCells;
    if (!F || !cells) return {};
    let n = 0;
    const T = (role, x, y, w, h, fs, html, al) => ({ id: 'mx' + (n++), t: 'text', role, x, y, w, h, fs, al, html });
    return {
      '年终总结.pages': F('doc', 'Pages', { html: '<h1>2026 年终总结</h1><p><b>部门：</b>产品设计组　<b>日期：</b>2026 年 11 月 20 日</p>' +
        '<h2>今年做成的事</h2><ul><li>完成新版首页与设置页改版，用户满意度提升 18%</li><li>建立组件库，设计稿交付时间缩短一半</li><li>组织 12 场用户访谈，整理出 5 个关键痛点</li></ul>' +
        '<h2>还可以更好</h2><p>跨团队沟通还不够及时，部分需求在开发阶段才发现遗漏。明年计划每两周做一次设计走查。</p>' +
        '<h2>明年目标</h2><ol><li>完成无障碍适配</li><li>上线深色模式</li><li>把组件库开放给全公司</li></ol>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] } }),
      '旅行预算.numbers': F('sheet', 'Numbers', { active: 0, sheets: [{ name: '工作表 1', cells: cells([
        ['项目', '预算', '实际', '差额'], ['机票', 2400, 2180, '=B2-C2'], ['住宿', 1800, 1960, '=B3-C3'], ['餐饮', 1200, 1085, '=B4-C4'],
        ['门票', 650, 620, '=B5-C5'], ['交通', 500, 455, '=B6-C6'], ['合计', '=SUM(B2:B6)', '=SUM(C2:C6)', '=SUM(D2:D6)']]), colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }),
      '产品发布会.key': F('slides', 'Keynote', { theme: 'gradient', ratio: '16:9', slides: [
        { layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 48, '全新首页', 'center'), T('sub', 140, 300, 680, 70, 24, '更快 · 更好找 · 更懂你', 'center')] },
        { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '三个变化'), T('body', 60, 130, 840, 370, 24, '<ul><li>首屏加载只要 1.1 秒，比上一版快 38%</li><li>搜索一步到位：智能联想 + 历史记录</li><li>卡片式布局，常用功能一眼就能找到</li></ul>')] },
        { layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 48, '谢谢', 'center'), T('sub', 140, 300, 680, 70, 24, '2026 年 12 月', 'center')] }
      ] })
    };
  }

  /* 默认顺序：图片 → 文稿 → 文件夹 → 其它种子文件 → 替身 */
  function defaultOrder() {
    return ['截屏 2026-11-18 15.42.11.png', '海边日落.jpg', '年终总结.pages', '旅行预算.numbers', '产品发布会.key', '风景照片', '旅行计划', '会议纪要.txt']
      .concat(NS.DESK_ALIASES.map(id => NS.apps[id] && NS.apps[id].name).filter(Boolean), ['虚拟机']);
  }

  NS.migrateDesktop = function (settings, fs) {
    if ((settings.deskFill | 0) >= 1) return false;
    try {
      if (!fs.exists(DESK)) fs.mkdir(DESK, { parents: true });
      const put = (name, data, mime) => { const p = DESK + '/' + name; if (!fs.exists(p)) fs.write(p, data, { mime }); };
      const svg = 'image/svg+xml';
      put('海边日落.jpg', NS.photo(431, 'sunset'), svg);
      const docs = officeSamples();
      Object.keys(docs).forEach(k => put(k, docs[k].data, docs[k].mime));
      const album = DESK + '/风景照片';
      if (!fs.exists(album)) {
        fs.mkdir(album, { parents: true });
        [['雪山.jpg', 512, 'snow'], ['极光.jpg', 233, 'aurora'], ['花田.jpg', 87, 'flower'], ['湖边.jpg', 161, 'lake']].forEach(([n, s, k]) => fs.write(album + '/' + n, NS.photo(s, k), { mime: svg }));
      }
      // 替身：桌面上已经有指向同一个应用的替身（不管叫什么）就不再放
      const have = new Set();
      fs.list(DESK).forEach(st => { if (st.mime === 'application/x-alias') { try { const o = JSON.parse(fs.read(st.path)); o && o.alias && have.add(o.alias); } catch (e) {} } });
      NS.DESK_ALIASES.forEach(id => {
        const d = NS.apps[id]; if (!d) return;
        const app = '/Applications/' + d.bundle;
        if (!fs.exists(app)) { fs.mkdir(app + '/Contents/MacOS', { parents: true }); fs.write(app + '/Contents/MacOS/' + id, '#!binary'); }
        if (!have.has(app)) put(d.name, JSON.stringify({ alias: app }), 'application/x-alias');
      });
    } catch (e) { console.warn('[macos] 桌面内容', e); }
    if (!Array.isArray(settings.deskOrder)) settings.deskOrder = defaultOrder();
    settings.deskFill = 1;
    return true;
  };
})();
