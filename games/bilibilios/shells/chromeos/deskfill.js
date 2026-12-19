/* ===========================================================
   ChromeOS · deskfill.js —— 书架默认固定应用 + "下载"里的示例图片和文稿
   原版 ChromeOS 桌面上不放图标，所以"让桌面更丰富"体现在：书架固定常用应用（含文档/表格/幻灯片），
   文件 → 我的文件/下载 里有示例图片（图库里能看到）和文档/表格/幻灯片文件（双击用对应应用打开）。
   NS.SHELF_PINS            默认书架顺序（shell.js 的 DEFAULTS 与一次性迁移 shelfFill 共用）
   NS.fillSamples(fs)       写入示例文件（已有同名文件就跳过），由 shell.js 的一次性迁移 sampleFiles 调用
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};

  NS.SHELF_PINS = ['browser', 'files', 'vm', 'gdoc', 'gsheet', 'gslides', 'store', 'camera', 'gallery', 'terminal', 'settings'];

  /* SVG 图（壁纸/场景照片的 data URL）栅格化成真正的位图 */
  async function raster(url, type) {
    const im = await OSSim.u.loadImage(url);
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
    const g = c.getContext('2d'), iw = im.naturalWidth || 1600, ih = im.naturalHeight || 1000, s = Math.max(1600 / iw, 1000 / ih);
    g.drawImage(im, (1600 - iw * s) / 2, (1000 - ih * s) / 2, iw * s, ih * s);
    return c.toDataURL(type, 0.86);
  }

  function officeSamples() {
    const O = OSSim.office;
    if (!O || !O.serialize) return {};
    const c = (v, s) => (s ? { v, s } : { v });
    const H = { b: true, bg: '#d3e3fd' };
    let n = 0;
    const T = (role, x, y, w, h, fs, html, al) => ({ id: 'cr' + (n++), t: 'text', role, x, y, w, h, fs, al, html });
    return {
      '项目计划.docx': O.serialize('doc', { html: '<h1>新版首页项目计划</h1><p><b>负责人：</b>林夏　<b>更新：</b>2026 年 11 月 20 日</p>' +
        '<h2>目标</h2><p>让新用户在 30 秒内找到想看的内容，七日留存提升 5 个百分点。</p>' +
        '<h2>里程碑</h2><ol><li>11 月 28 日：设计稿定稿</li><li>12 月 12 日：开发完成并灰度 10%</li><li>12 月 26 日：全量上线</li></ol>' +
        '<h2>风险</h2><ul><li>推荐接口改造排期紧张</li><li>旧版收藏数据需要迁移</li></ul>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 25.4, 25.4, 25.4] } }, '文档'),
      '家庭账本.xlsx': O.serialize('sheet', { active: 0, sheets: [{ name: '工作表1', cells: {
        A1: c('类别', H), B1: c('预算', H), C1: c('实际', H), D1: c('结余', H),
        A2: c('餐饮'), B2: c(1500), C2: c(1380), D2: c('=B2-C2'),
        A3: c('交通'), B3: c(400), C3: c(352), D3: c('=B3-C3'),
        A4: c('住房'), B4: c(3200), C4: c(3200), D4: c('=B4-C4'),
        A5: c('娱乐'), B5: c(600), C5: c(712), D5: c('=B5-C5'),
        A6: c('学习'), B6: c(300), C6: c(268), D6: c('=B6-C6'),
        A7: c('合计', { b: true }), B7: c('=SUM(B2:B6)', { b: true }), C7: c('=SUM(C2:C6)', { b: true }), D7: c('=SUM(D2:D6)', { b: true })
      }, colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }, '表格'),
      '产品介绍.pptx': O.serialize('slides', { theme: 'ion', ratio: '16:9', slides: [
        { layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 44, '城市夜景摄影集', 'center'), T('sub', 140, 300, 680, 70, 24, '林夏 · 2026 秋季作品', 'center')] },
        { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '拍摄地点'), T('body', 60, 130, 840, 370, 22, '<ul><li>外滩与陆家嘴天际线</li><li>北京国贸桥夜景</li><li>香港维多利亚港</li><li>重庆洪崖洞</li></ul>')] },
        { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '器材与参数'), T('body', 60, 130, 840, 370, 22, '<ul><li>三脚架 + 快门线，长曝光 8～30 秒</li><li>光圈 f/8～f/11，ISO 100</li><li>蓝调时刻（日落后 20 分钟）拍摄效果最好</li></ul>')] }
      ] }, '幻灯片')
    };
  }

  NS.fillSamples = async function (fs) {
    const dl = NS.PATHS.dl;
    if (!fs.exists(dl)) fs.mkdir(dl, { parents: true });
    const docs = officeSamples();
    Object.keys(docs).forEach(k => { const p = dl + '/' + k; if (!fs.exists(p)) fs.write(p, docs[k], { mime: 'application/x-ossim-office' }); });
    const pics = [['屏幕截图 2026-11-20 10.12.35.png', () => NS.wallUrl('hills'), 'image/png'], ['花瓣.jpg', () => NS.wallUrl('petals'), 'image/jpeg'], ['夜空.jpg', () => NS.wallUrl('night'), 'image/jpeg']];
    for (const [name, url, type] of pics) {
      const p = dl + '/' + name;
      if (fs.exists(p)) continue;
      try { fs.write(p, await raster(url(), type), { mime: type }); }
      catch (e) { fs.write(p, url(), { mime: 'image/svg+xml' }); }
    }
  };
})();
