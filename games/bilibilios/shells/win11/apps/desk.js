/* ===========================================================
   Win11 · 桌面上的常用快捷方式和示例文件（OSSim.winDesk，见 apps/deskkit.js）
   NS.deskFill(sys)：新装和老存档都只补一次（store 'deskFillV'）；已有文件不覆盖，用户删掉的以后不再补。
   桌面顺序记在 store 'deskorder'（自动排列时按这个顺序从左上角按列往下排）。
   "此电脑"系统图标默认打开（theme.js 的 deskIcons.pc）。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win11;
  const FILL_V = 1;

  NS.deskFill = async function (sys) {
    const st = sys.store;
    if ((st.get('deskFillV', 0) || 0) >= FILL_V) return;
    const K = OSSim.winDesk;
    if (!K || !OSSim.office) return;
    const lnk = app => () => JSON.stringify({ app });
    const pic = id => () => { try { return K.jpeg(NS.walls.draw(id, 960, 600)); } catch (e) { return null; } };
    const items = [
      { name: 'Microsoft Edge.lnk', make: lnk('edge') },
      { name: 'Word.lnk', make: lnk('word') },
      { name: 'Excel.lnk', make: lnk('excel') },
      { name: 'PowerPoint.lnk', make: lnk('powerpoint') },
      { name: 'Microsoft Store.lnk', make: lnk('store') },
      { name: '设置.lnk', make: lnk('settings') },
      { name: '照片.lnk', make: lnk('photos') },
      { name: '文件资源管理器.lnk', make: lnk('explorer') },
      { name: '终端.lnk', make: lnk('terminal') },
      { name: '虚拟机.lnk', own: false },   // hyperv.js 的 vmMigrate 负责创建
      { name: '旅行照片', make: () => ({ dir: [{ name: '湖畔夜色.jpg', make: pic('lake-night') }, { name: '流动.jpg', make: pic('flow-light') }, { name: '绽放.jpg', make: pic('bloom-dark') }] }) },
      { name: '湖畔晨光.jpg', make: pic('lake') },
      { name: '辉光.jpg', make: pic('glow') },
      { name: '会议纪要.docx', make: () => K.doc('minutes', 'Word') },
      { name: '家庭预算.xlsx', make: () => K.sheet('family', 'Excel') },
      { name: '旅行计划.pptx', make: () => K.slides('trip', 'PowerPoint') }
    ];
    try { st.set('deskorder', await K.fill({ fs: sys.fs, dir: sys.F.P.desktop, items })); }
    catch (e) { console.warn('[win11 desk] 补桌面失败', e); }
    st.set('deskFillV', FILL_V);
  };
})();
