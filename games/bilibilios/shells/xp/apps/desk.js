/* ===========================================================
   OSSim · Windows XP —— 桌面上的常用快捷方式和示例文件（OSSim.winDesk，见 apps/deskkit.js）
   NS.deskFill(S)：新装和老存档都只补一次（settings.deskFillV 标记）；已有文件不覆盖，用户删掉的以后不再补。
   桌面顺序记在 settings.deskOrder（没有固定位置的图标按这个顺序从左上角按列往下排）。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const FILL_V = 1;
  const OFF = 'C:\\Program Files\\Microsoft Office\\OFFICE11\\';

  NS.deskFill = async function (S) {
    if ((S.settings.deskFillV || 0) >= FILL_V) return;
    const K = OSSim.winDesk, fs = S.fs;
    if (!K || !OSSim.office) return;
    /* 快捷方式指向的程序文件（老存档里可能没有，补上占位的 .exe） */
    const exe = (path, desc) => {
      if (!fs.exists(path)) { fs.mkdir(fs.dirname(path), { parents: true }); fs.write(path, 'MZ\u0090\u0000\u0003 —— 模拟的 Win32 可执行文件（' + desc + '）。本文件只是占位，双击由外壳打开对应程序。', { mime: 'application/x-msdownload' }); }
      return path;
    };
    const lnk = (target, desc) => () => ({ data: JSON.stringify({ ossimLnk: 1, target: exe(target, desc) }), mime: 'application/x-ms-shortcut' });
    const PIC = NS.PICS || {};
    const pic = id => () => (PIC[id] ? K.svgJpeg(PIC[id], 800, 600) : null);
    const wall = id => async () => { try { return K.jpeg(await NS.genWallpaper(id, 800, 600)); } catch (e) { return null; } };
    const items = [
      { name: '虚拟机.lnk', own: false },   // vpc.js 的 vmMigrate 负责创建
      { name: 'Microsoft Office Word 2003.lnk', make: lnk(OFF + 'WINWORD.EXE', 'Microsoft Office Word 2003') },
      { name: 'Microsoft Office Excel 2003.lnk', make: lnk(OFF + 'EXCEL.EXE', 'Microsoft Office Excel 2003') },
      { name: 'Microsoft Office PowerPoint 2003.lnk', make: lnk(OFF + 'POWERPNT.EXE', 'Microsoft Office PowerPoint 2003') },
      { name: 'Windows Media Player.lnk', make: lnk('C:\\Program Files\\Windows Media Player\\wmplayer.exe', 'Windows Media Player') },
      { name: '画图.lnk', make: lnk('C:\\WINDOWS\\system32\\mspaint.exe', '画图') },
      { name: '计算器.lnk', make: lnk('C:\\WINDOWS\\system32\\calc.exe', '计算器') },
      { name: '旅游照片', make: () => ({ dir: [{ name: '雪景.jpg', make: pic('winter') }, { name: '草原暮色.jpg', make: wall('dusk') }, { name: '碧波.jpg', make: wall('azul') }, { name: '晴空.jpg', make: wall('sky') }] }) },
      { name: '湖光山色.jpg', make: pic('lake') },
      { name: '日落.jpg', make: pic('sunset') },
      { name: '向日葵.jpg', make: pic('sunflower') },
      { name: '暑假计划.docx', make: () => K.doc('plan', 'Microsoft Word') },
      { name: '零花钱账本.xlsx', make: () => K.sheet('pocket', 'Microsoft Excel') },
      { name: '我的家乡.pptx', make: () => K.slides('hometown', 'Microsoft PowerPoint') },
      { name: '使用说明.txt', own: false }     // 种子文件
    ];
    try {
      S.settings.deskOrder = await K.fill({ fs, dir: S.paths.desktop, items });
    } catch (e) { console.warn('[xp desk] 补桌面失败', e); }
    S.settings.deskFillV = FILL_V;
    S.save();
  };
})();
