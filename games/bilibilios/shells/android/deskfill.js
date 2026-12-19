/* ===========================================================
   Android · deskfill.js —— Documents 里的示例文档/表格/幻灯片（"文档""表格""幻灯片"应用的列表里能看到、轻点能打开）
   NS.fillSamples(fs) 由 shell.js 的一次性迁移（store 'sampleFiles'）调用：新老存档只补一次，已有同名文件就跳过
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};

  NS.fillSamples = function (fs) {
    const O = OSSim.office;
    if (!O || !O.serialize) return;
    const dir = '/storage/emulated/0/Documents';
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    const c = (v, s) => (s ? { v, s } : { v });
    const H = { b: true, bg: '#d3e3fd' };
    let n = 0;
    const T = (role, x, y, w, h, fsz, html, al) => ({ id: 'an' + (n++), t: 'text', role, x, y, w, h, fs: fsz, al, html });
    const files = {
      '周末计划.docx': O.serialize('doc', { html: '<h1>周末计划</h1><p><b>周六</b></p><ul><li>上午：去图书馆还书，借两本摄影书</li><li>下午：和朋友骑行环湖 20 公里</li><li>晚上：整理这周拍的照片</li></ul>' +
        '<p><b>周日</b></p><ul><li>上午：大扫除，换季衣服收纳</li><li>下午：学做红烧排骨</li><li>晚上：写下周的待办清单</li></ul><p>记得给手机充电，骑行前检查车胎气压。</p>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 25.4, 25.4, 25.4] } }, '文档'),
      '运动记录.xlsx': O.serialize('sheet', { active: 0, sheets: [{ name: '工作表1', cells: {
        A1: c('日期', H), B1: c('项目', H), C1: c('时长(分钟)', H), D1: c('消耗(千卡)', H),
        A2: c('11月16日'), B2: c('跑步'), C2: c(32), D2: c(310),
        A3: c('11月17日'), B3: c('骑行'), C3: c(55), D3: c(420),
        A4: c('11月18日'), B4: c('游泳'), C4: c(40), D4: c(380),
        A5: c('11月19日'), B5: c('跳绳'), C5: c(15), D5: c(190),
        A6: c('11月20日'), B6: c('跑步'), C6: c(36), D6: c(345),
        A7: c('合计', { b: true }), C7: c('=SUM(C2:C6)', { b: true }), D7: c('=SUM(D2:D6)', { b: true })
      }, colW: {}, rowH: {}, freeze: { rows: 1, cols: 0 }, filter: null, charts: [] }] }, '表格'),
      '社团招新.pptx': O.serialize('slides', { theme: 'slate', ratio: '16:9', slides: [
        { layout: 'title', trans: 'fade', notes: '', items: [T('title', 80, 160, 800, 130, 44, '摄影社 · 秋季招新', 'center'), T('sub', 140, 300, 680, 70, 24, '用镜头记录校园的每一个瞬间', 'center')] },
        { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '我们会做什么'), T('body', 60, 130, 840, 370, 22, '<ul><li>每周一次外拍：公园、老街、夜景</li><li>手机摄影与后期修图入门课</li><li>期末摄影展，优秀作品印成明信片</li></ul>')] },
        { layout: 'content', trans: 'fade', notes: '', items: [T('title', 60, 28, 840, 90, 36, '报名方式'), T('body', 60, 130, 840, 370, 22, '<ul><li>时间：11 月 25 日 — 12 月 5 日</li><li>地点：学生活动中心 204</li><li>不需要相机，手机就能拍</li></ul>')] }
      ] }, '幻灯片')
    };
    Object.keys(files).forEach(k => { const p = dir + '/' + k; if (!fs.exists(p)) fs.write(p, files[k], { mime: 'application/x-ossim-office' }); });
  };
})();
