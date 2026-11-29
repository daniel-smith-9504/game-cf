/* ===========================================================
   Win7 · 桌面上的常用快捷方式和示例文件（OSSim.winDesk，见 apps/deskkit.js）
   NS.deskFill(sys)：新装和老存档都只补一次（store 'deskFillV'）；已有文件不覆盖，用户删掉的以后不再补。
   桌面顺序记在 store 'deskorder'（没有固定位置的图标按这个顺序从左上角按列往下排）。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const FILL_V = 1;

  NS.deskFill = async function (sys) {
    const st = sys.store;
    if ((st.get('deskFillV', 0) || 0) >= FILL_V) return;
    const K = OSSim.winDesk;
    if (!K || !OSSim.office) return;
    // 老存档：系统图标默认值从"计算机/用户/网络/回收站"改成了"计算机/用户/回收站"，没改过的保留原来的"网络"
    if (!sys.freshFs && !st.get('desk', null)) st.set('desk', { special: ['computer', 'user', 'network', 'recycle'] });
    // 新装：虚拟机快捷方式不用 vmMigrate 给的固定格子，和其它图标一起按顺序排
    if (sys.freshFs) { const pos = st.get('deskpos', {}); if (pos['f:虚拟机.lnk']) { delete pos['f:虚拟机.lnk']; st.set('deskpos', pos); } }
    const lnk = app => () => JSON.stringify({ app });
    const P = NS.samplePics || {};
    const pic = fn => () => (P[fn] ? P[fn]() : null);
    const items = [
      { name: '虚拟机.lnk', own: false },   // vpc.js 的 vmMigrate 负责创建
      { name: 'Internet Explorer.lnk', make: lnk('ie') },
      { name: 'Microsoft Word 2010.lnk', make: lnk('winword') },
      { name: 'Microsoft Excel 2010.lnk', make: lnk('excel') },
      { name: 'Microsoft PowerPoint 2010.lnk', make: lnk('powerpnt') },
      { name: 'Windows Media Player.lnk', make: lnk('wmp') },
      { name: '软件下载.lnk', make: lnk('softdl') },
      { name: '计算器.lnk', make: lnk('calc') },
      { name: '照片', make: () => ({ dir: [{ name: '企鹅.jpg', make: pic('penguins') }, { name: '水母.jpg', make: pic('jellyfish') }, { name: '菊花.jpg', make: pic('chrysanthemum') }, { name: '沙漠.jpg', make: pic('desert') }] }) },
      { name: '灯塔.jpg', make: pic('lighthouse') },
      { name: '郁金香.jpg', make: pic('tulips') },
      { name: '工作总结.docx', make: () => K.doc('report', 'Microsoft Word') },
      { name: '部门预算.xlsx', make: () => K.sheet('budget', 'Microsoft Excel') },
      { name: '新品发布.pptx', make: () => K.slides('product', 'Microsoft PowerPoint') },
      { name: '关于 BiliBiliOS.txt', own: false },   // 种子文件
      { name: '关于 OSSim.txt', own: false }   // 改名前的老存档里种子文件叫这个
    ];
    try { st.set('deskorder', await K.fill({ fs: sys.fs, dir: sys.F.P.desktop, items })); }
    catch (e) { console.warn('[win7 desk] 补桌面失败', e); }
    st.set('deskFillV', FILL_V);
  };
})();
