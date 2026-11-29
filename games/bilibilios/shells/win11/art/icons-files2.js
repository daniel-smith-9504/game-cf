/* ===========================================================
   Win11 · 文件类型图标（自绘 SVG，48×48）：白色圆角页面 + 右上折角 + 类型徽记；
   应用程序 = 带蓝色标题栏的窗口；压缩文件夹 = 带拉链的黄色文件夹；快捷方式角标
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { LG, U } = NS.SVGH;
  const F = NS.FILE_ICONS;

  const PD = LG('p', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#eff2f5']]) + LG('k', 0, 0, 1, 1, [[0, '#f1f4f7'], [1, '#cdd5dd']]);
  const PAGE = sw => '<path d="M11 4h17.2c.8 0 1.6.3 2.1.9l8.8 8.8c.6.6.9 1.3.9 2.1V41a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="' + U('p') + '" stroke="#aeb8c2" stroke-width="' + sw + '"/>' +
    '<path d="M28.2 4.4V12a2 2 0 0 0 2 2h9.6" fill="' + U('k') + '" stroke="#aeb8c2" stroke-width="' + sw + '" stroke-linejoin="round"/>';
  /* page(徽记, 额外defs, 小号徽记) */
  function page(badge, defs, small) {
    const d = [PD + (defs || ''), PAGE(0.9) + (badge || '')];
    d[2] = PD + (defs || ''); d[3] = PAGE(1.8) + (small != null ? small : (badge || ''));
    return d;
  }
  F.file = page();
  F['file-txt'] = page('<path d="M13.5 20h17M13.5 25h21M13.5 30h21M13.5 35h14" stroke="#8a96a3" stroke-width="1.8" stroke-linecap="round"/>', '',
    '<path d="M13 22h22M13 29h22M13 36h14" stroke="#6f7c89" stroke-width="3.2" stroke-linecap="round"/>');
  F['file-code'] = page('<path d="M18 22l-5.5 5.5L18 33M28 22l5.5 5.5L28 33" stroke="#1a7fe0" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  F['file-img'] = page('<rect x="12" y="19" width="24" height="19" rx="2.4" fill="' + U('s') + '"/><path d="M12 34.5l6-6c.7-.7 1.8-.7 2.5 0l4.3 4.3 2.6-2.6c.7-.7 1.8-.7 2.5 0l6.1 6.1v.3a2.4 2.4 0 0 1-2.4 2.4H14.4a2.4 2.4 0 0 1-2.4-2.4z" fill="#fff" opacity=".92"/><circle cx="30" cy="24" r="2.2" fill="#ffd23f"/>',
    LG('s', 0, 0, 0.6, 1, [[0, '#6acdff'], [1, '#1677e0']]),
    '<rect x="11" y="18" width="26" height="22" rx="2.6" fill="' + U('s') + '"/><path d="M11 36l7.5-7.5 6 6 4-4 8.5 8.5H13.6A2.6 2.6 0 0 1 11 36.4z" fill="#fff"/>');
  F['file-audio'] = page('<path d="M20 35V22.5l11-2.5V32" stroke="#ff7a2f" stroke-width="2.6" fill="none"/><circle cx="17.5" cy="35" r="3.2" fill="#ff7a2f"/><circle cx="28.5" cy="32" r="3.2" fill="#ff7a2f"/>');
  F['file-video'] = page('<rect x="11" y="20" width="24" height="17" rx="2.5" fill="#8a5be0"/><path d="M20.5 24.5v8l6.5-4z" fill="#fff"/>');
  F['file-pdf'] = page('<rect x="9" y="27" width="28" height="12" rx="2" fill="#d6262f"/><text x="23" y="36.5" text-anchor="middle" font-family="Segoe UI,Arial" font-size="8.5" font-weight="700" fill="#fff">PDF</text>');
  F['file-doc'] = page('<rect x="9" y="25" width="16" height="16" rx="2.5" fill="#1a5fb4"/><text x="17" y="37" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="700" fill="#fff">W</text><path d="M28 28h6M28 32h6M28 36h6" stroke="#8b97a3" stroke-width="1.8"/>');
  F['file-xls'] = page('<rect x="9" y="25" width="16" height="16" rx="2.5" fill="#1d7a45"/><text x="17" y="37" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="700" fill="#fff">X</text><path d="M28 28h6M28 32h6M28 36h6" stroke="#8b97a3" stroke-width="1.8"/>');
  F['file-html'] = page('<circle cx="23" cy="29" r="9" fill="none" stroke="#1a7fe0" stroke-width="2"/><path d="M14 29h18M23 20c-3.5 3-3.5 15 0 18M23 20c3.5 3 3.5 15 0 18" stroke="#1a7fe0" stroke-width="1.4" fill="none"/>');
  F['file-ini'] = page('<path d="' + NS.gearPath(24, 29.5, 8, 6.2, 8, 10, 15) + '" fill="#7d8996" stroke="#7d8996" stroke-width="1" stroke-linejoin="round"/><circle cx="24" cy="29.5" r="2.6" fill="#fff"/>');
  F['file-vhd'] = page('<rect x="10" y="22" width="26" height="15" rx="2" fill="#35537a"/><rect x="13" y="25" width="20" height="9" rx="1" fill="#4cc2ff"/>');

  /* 应用程序（exe）：白色窗口 + 蓝色标题栏 */
  const WD = LG('w', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e6ebf0']]) + LG('t', 0, 0, 1, 0, [[0, '#3a9af0'], [1, '#1460c4']]);
  F['file-exe'] = [WD,
    '<rect x="5" y="8.5" width="38" height="31" rx="3.5" fill="' + U('w') + '" stroke="#8795a3" stroke-width=".9"/><path d="M5 12a3.5 3.5 0 0 1 3.5-3.5h31A3.5 3.5 0 0 1 43 12v4H5z" fill="' + U('t') + '"/>' +
    '<g fill="#fff" opacity=".9"><circle cx="35" cy="12.3" r="1.2"/><circle cx="38.8" cy="12.3" r="1.2"/></g><path d="M10 22h16M10 27h22M10 32h12" stroke="#b9c3cd" stroke-width="1.8" stroke-linecap="round"/>',
    WD, '<rect x="4" y="8" width="40" height="32" rx="4" fill="' + U('w') + '" stroke="#6f7e8d" stroke-width="2"/><path d="M4 12a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v6H4z" fill="' + U('t') + '"/>'];
  /* 压缩(zipped)文件夹：黄色文件夹 + 中间一条拉链 */
  const teeth = () => { let s = ''; for (let y = 15.5; y < 32; y += 2.4) s += '<rect x="' + (y % 4.8 < 2.4 ? 21.6 : 24) + '" y="' + y.toFixed(1) + '" width="2.4" height="1.5" rx=".4"/>'; return s; };
  const fz = F.folder;
  F['file-zip'] = [fz[0] + LG('z', 0, 0, 0, 1, [[0, '#e6ebf0'], [1, '#96a3b0']]),
    fz[1] + '<rect x="21" y="15" width="6" height="18" fill="#4f5b67" opacity=".85"/><g fill="#d5dce3">' + teeth() + '</g>' +
    '<rect x="20.5" y="31.5" width="7" height="9" rx="1.8" fill="' + U('z') + '" stroke="#5b6876" stroke-width=".8"/><rect x="22.6" y="35" width="2.8" height="3.6" rx="1" fill="#5b6876"/>',
    fz[0] + LG('z', 0, 0, 0, 1, [[0, '#e6ebf0'], [1, '#96a3b0']]), fz[1] + '<rect x="20" y="15" width="8" height="26" fill="#4f5b67"/><rect x="19" y="29" width="10" height="12" rx="2" fill="' + U('z') + '" stroke="#4f5b67" stroke-width="1.5"/>'];

  /* 快捷方式小箭头（叠加在图标左下角） */
  NS.LNK_BADGE = '<svg class="w11-lnk" width="12" height="12" viewBox="0 0 12 12"><rect x=".5" y=".5" width="11" height="11" rx="2" fill="#fff" stroke="#8d9aa7"/><path d="M4 8.5L8 4.5M5 4.2h3.3v3.3" stroke="#1a5fb4" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';
})();
