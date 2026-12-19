/* ===========================================================
   Win10 · 桌面上的常用快捷方式和示例文件（OSSim.winDesk，见 apps/deskkit.js）
   NS.deskFill(sys)：新装和老存档都只补一次（store 'deskFillV'）；已有文件不覆盖，用户删掉的以后不再补。
   桌面顺序记在 store 'deskorder'（没有固定位置的图标按这个顺序从左上角按列往下排）。
   "控制面板"系统图标默认打开（theme.js 的 deskIcons.control）。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const FILL_V = 1;

  NS.deskFill = async function (sys) {
    const st = sys.store;
    if ((st.get('deskFillV', 0) || 0) >= FILL_V) return;
    const K = OSSim.winDesk;
    if (!K || !OSSim.office) return;
    const lnk = app => () => JSON.stringify({ app });
    const pic = id => () => { try { return K.jpeg(NS.walls.canvas(id, 960, 600)); } catch (e) { return null; } };
    const items = [
      { name: 'Microsoft Edge.lnk', own: false },   // 种子文件
      { name: 'Word.lnk', make: lnk('word') },
      { name: 'Excel.lnk', make: lnk('excel') },
      { name: 'PowerPoint.lnk', make: lnk('powerpoint') },
      { name: 'Microsoft Store.lnk', make: lnk('store') },
      { name: '设置.lnk', make: lnk('settings') },
      { name: '照片.lnk', make: lnk('photos') },
      { name: '计算器.lnk', make: lnk('calc') },   // 记事本不放：最小分辨率（1000×620，每列 6 个）下正好排满 3 列
      { name: '虚拟机.lnk', own: false },           // hyperv.js 的 vmMigrate 负责创建
      { name: '旅行照片', make: () => ({ dir: [{ name: '湖光山色.jpg', make: pic('lake') }, { name: '沙丘.jpg', make: pic('dunes') }, { name: '鲜花.jpg', make: pic('bloom') }] }) },
      { name: '极光.jpg', make: pic('aurora') },
      { name: '海岸日落.jpg', make: pic('coast') },
      { name: '项目周报.docx', make: () => K.doc('weekly', 'Word') },
      { name: '销售数据.xlsx', make: () => K.sheet('sales', 'Excel') },
      { name: '年度汇报.pptx', make: () => K.slides('annual', 'PowerPoint') }
    ];
    try { st.set('deskorder', await K.fill({ fs: sys.fs, dir: sys.F.P.desktop, items })); }
    catch (e) { console.warn('[win10 desk] 补桌面失败', e); }
    st.set('deskFillV', FILL_V);
  };
})();
