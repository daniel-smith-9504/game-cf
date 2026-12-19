/* ===========================================================
   Win11 · 文件夹 / 特殊文件夹 / 驱动器 / 文件类型 / 回收站 / 此电脑 图标（自绘 SVG，48×48）
   注册到 NS.FILE_ICONS，由 NS.icon(name) 统一取用；格式同 icons-apps.js：[defs, body, 小号defs?, 小号body?]
   特殊文件夹（桌面/文档/下载/图片/音乐/视频）= 各自独立的彩色图标（同原版），不是文件夹形状
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { LG, RG, U } = NS.SVGH;
  const F = {};

  /* ---------- 文件夹 ---------- */
  const FD = LG('fb', 0, 0, 0, 1, [[0, '#f4b43a'], [1, '#e08f00']]) + LG('ff', 0, 0, 0, 1, [[0, '#ffdb6e'], [1, '#ffc02b']]);
  const BACK = '<path d="M3.5 11.5A3.5 3.5 0 0 1 7 8h9.6c.9 0 1.8.4 2.4 1l2.6 2.6H41a3.5 3.5 0 0 1 3.5 3.5V37h-41z" fill="' + U('fb') + '"/>';
  const FRONT = '<path d="M3.5 18.5A3.5 3.5 0 0 1 7 15h34a3.5 3.5 0 0 1 3.5 3.5v19A3.5 3.5 0 0 1 41 41H7a3.5 3.5 0 0 1-3.5-3.5z" fill="' + U('ff') + '"/>' +
    '<path d="M7 15.6h34" stroke="#fff" stroke-opacity=".6" stroke-width=".9" stroke-linecap="round"/>';
  const PAPER = '<path d="M8 12.5h32v8H8z" fill="#fff"/><path d="M10 10.5h28v6H10z" fill="#eef2f6"/>';
  /* folder(徽标, 徽标defs, 小号, 夹纸) */
  function folder(badge, defs, small, paper) {
    const d = [FD + (defs || ''), BACK + (paper ? PAPER : '') + FRONT + (badge || '')];
    if (small) { d[2] = defs || ''; d[3] = small; }
    return d;
  }
  F.folder = folder();
  F['folder-open'] = [FD, BACK + PAPER + '<path d="M2.5 21.5A3 3 0 0 1 5.4 19h37.8a2.2 2.2 0 0 1 2.1 2.8l-4.4 16.6A3.5 3.5 0 0 1 37.5 41H7a3.5 3.5 0 0 1-3.5-3.5z" fill="' + U('ff') + '"/>'];

  /* 特殊文件夹（同 Win11 原版：不是文件夹形状，而是各自独立的彩色图标）：
     桌面 = 蓝/青色显示器，文档 = 蓝灰色文档，下载 = 绿色向下箭头，图片 = 蓝色山景，音乐 = 橙色音符，视频 = 紫色胶片
     每项 [defs, 大号, 小号]；小号（≤20px，导航窗格 / 详细信息）去掉细节、加粗，同样是彩色图形 */
  const B = {
    desk: [LG('ba', 0, 0, 1, 1, [[0, '#62d3ff'], [0.5, '#1f8ee8'], [1, '#0b55c0']]) + LG('bs', 0, 0, 0, 1, [[0, '#c3ccd5'], [1, '#8592a0']]) + LG('bg', 0, 0, 1, 1, [[0, '#ffffff', 0.5], [1, '#ffffff', 0]]),
      '<rect x="3.5" y="6.5" width="41" height="28.5" rx="3.6" fill="' + U('ba') + '"/><rect x="4" y="7" width="40" height="27.5" rx="3.2" fill="none" stroke="#0a4aa8" stroke-opacity=".55"/>' +
      '<path d="M7.5 9.5h17.5L12 32H7.5z" fill="' + U('bg') + '" opacity=".55"/><path d="M19.4 35h9.2l1.4 5.5H18z" fill="' + U('bs') + '"/><rect x="12.5" y="40" width="23" height="3.4" rx="1.7" fill="' + U('bs') + '"/>',
      '<rect x="3" y="6" width="42" height="29" rx="4" fill="' + U('ba') + '"/><path d="M18.5 35h11l1.6 5H16.9z" fill="#6f7d8b"/><rect x="11" y="39.5" width="26" height="5" rx="2.5" fill="#8592a0"/>'],
    docs: [LG('ba', 0, 0, 0, 1, [[0, '#f4f8fd'], [1, '#d4e1f1']]) + LG('bf', 0, 0, 1, 1, [[0, '#c9d9ee'], [1, '#9db6d6']]),
      '<path d="M11 3.5h17.2c.8 0 1.6.3 2.1.9l8.8 8.8c.6.6.9 1.3.9 2.1V41.5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3v-35a3 3 0 0 1 3-3z" fill="' + U('ba') + '" stroke="#5b7fae" stroke-width="1"/>' +
      '<path d="M28.2 3.9v8.6a2 2 0 0 0 2 2h9.6" fill="' + U('bf') + '" stroke="#5b7fae" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M13.5 21h21M13.5 26.5h21M13.5 32h21M13.5 37.5h13" stroke="#4d72a6" stroke-width="2.2" stroke-linecap="round"/>',
      '<path d="M11 3h17l11 11v27a3.5 3.5 0 0 1-3.5 3.5h-24.5A3.5 3.5 0 0 1 7.5 41V6.5A3.5 3.5 0 0 1 11 3z" fill="' + U('ba') + '" stroke="#4d72a6" stroke-width="2.4"/><path d="M28 3v11h11" fill="' + U('bf') + '" stroke="#4d72a6" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M13.5 24h20M13.5 31.5h20M13.5 39h12" stroke="#4d72a6" stroke-width="3.6" stroke-linecap="round"/>'],
    down: [LG('ba', 0, 0, 0, 1, [[0, '#4fe3a3'], [0.55, '#1db878'], [1, '#0b8a4f']]) + LG('bh', 0, 0, 1, 0, [[0, '#ffffff', 0.45], [1, '#ffffff', 0]]),
      '<path d="M19.2 3.5h9.6a1.5 1.5 0 0 1 1.5 1.5v15.5h7.4c1.8 0 2.7 2.1 1.5 3.4L25.5 37.4a2.1 2.1 0 0 1-3 0L8.8 23.9c-1.2-1.3-.3-3.4 1.5-3.4h7.4V5a1.5 1.5 0 0 1 1.5-1.5z" fill="' + U('ba') + '"/>' +
      '<path d="M19.2 3.5h4.3v17H17.7V5a1.5 1.5 0 0 1 1.5-1.5z" fill="' + U('bh') + '"/><rect x="6" y="40" width="36" height="5" rx="2.5" fill="' + U('ba') + '"/>',
      '<path d="M18.5 3h11v17h8.2c1.8 0 2.7 2.1 1.5 3.4L25.6 37.8a2.2 2.2 0 0 1-3.2 0L8.8 23.4c-1.2-1.3-.3-3.4 1.5-3.4h8.2z" fill="' + U('ba') + '"/><rect x="5" y="39.5" width="38" height="6" rx="3" fill="' + U('ba') + '"/>'],
    pics: [LG('ba', 0, 0, 0.5, 1, [[0, '#86d9ff'], [0.55, '#3398f0'], [1, '#1466d4']]) + LG('bb', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#d3ecff']]) + LG('bc', 0, 0, 0, 1, [[0, '#b9e3ff'], [1, '#7cc2f6']]) +
      '<clipPath id="$bk"><rect x="3.5" y="6.5" width="41" height="35" rx="5.5"/></clipPath>',
      '<rect x="3.5" y="6.5" width="41" height="35" rx="5.5" fill="' + U('ba') + '"/><g clip-path="url(#$bk)">' +
      '<path d="M1 34.5l12.1-11.8c1.4-1.4 3.6-1.4 5 0L30 34.5V44H1z" fill="' + U('bc') + '"/>' +
      '<path d="M11 44l14.4-15.1c1.4-1.4 3.6-1.4 5 0L46 44z" fill="' + U('bb') + '"/></g><circle cx="33.5" cy="16.5" r="4.2" fill="#ffe066"/><circle cx="33.5" cy="16.5" r="4.2" fill="none" stroke="#fff" stroke-opacity=".6"/>' +
      '<rect x="4" y="7" width="40" height="34" rx="5" fill="none" stroke="#0b56b8" stroke-opacity=".35"/>',
      '<rect x="3" y="6" width="42" height="36" rx="5" fill="' + U('ba') + '"/><path d="M3 33l10.5-10.5c1.4-1.4 3.6-1.4 5 0l7.5 7.5 4.5-4.5c1.4-1.4 3.6-1.4 5 0L45 35v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#fff"/><circle cx="33" cy="16" r="4.5" fill="#ffe066"/>'],
    music: [LG('ba', 0, 0, 1, 1, [[0, '#ffb661'], [0.55, '#ff7a35'], [1, '#e2461f']]) + LG('bh', 0, 0, 1, 0, [[0, '#ffffff', 0.4], [1, '#ffffff', 0]]),
      '<path d="M17.5 9.6l21.6-5a2 2 0 0 1 2.4 2V31a6.2 6.2 0 1 1-4-5.8V14.2L21.5 17.9v18.9a6.2 6.2 0 1 1-4-5.8V11.6a2 2 0 0 1 1.5-2z" fill="' + U('ba') + '"/>' +
      '<path d="M19 9.4l20.1-4.8a2 2 0 0 1 2.4 2v2.6L17.5 14.6v-3c0-1 .6-1.8 1.5-2.2z" fill="' + U('bh') + '"/><circle cx="13.3" cy="36.8" r="2" fill="#fff" opacity=".3"/>',
      '<path d="M17 9l22.5-5.2A2 2 0 0 1 42 5.8V31a6.5 6.5 0 1 1-4.5-6.2V14.2L21.5 17.8v19a6.5 6.5 0 1 1-4.5-6.2z" fill="' + U('ba') + '"/>'],
    video: [LG('ba', 0, 0, 1, 1, [[0, '#c09cff'], [0.5, '#8653e8'], [1, '#5a2bbf']]) + LG('bp', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e9dcff']]),
      '<rect x="3.5" y="8" width="41" height="32" rx="5" fill="' + U('ba') + '"/>' +
      '<g fill="#fff" opacity=".55">' + [8, 14, 20, 26, 32, 38].map(x => '<rect x="' + x + '" y="10.5" width="3" height="3" rx=".8"/><rect x="' + x + '" y="34.5" width="3" height="3" rx=".8"/>').join('') + '</g>' +
      '<path d="M3.5 16h41M3.5 32h41" stroke="#4a1fa6" stroke-opacity=".35"/>' +
      '<path d="M20 18.6v10.8c0 1 1.1 1.6 2 1.1l8.6-5.4c.8-.5.8-1.7 0-2.2L22 17.5c-.9-.5-2 .1-2 1.1z" fill="' + U('bp') + '"/>',
      '<rect x="3" y="7" width="42" height="34" rx="6" fill="' + U('ba') + '"/><path d="M18.5 15.5v17c0 1.3 1.4 2 2.5 1.4l13-8.5c1-.6 1-2.1 0-2.7l-13-8.5c-1.1-.7-2.5.1-2.5 1.3z" fill="#fff"/>']
  };
  const special = k => [B[k][0], B[k][1], B[k][0], B[k][2]];
  F['desktop-folder'] = special('desk'); F.docs = special('docs'); F.downloads = special('down');
  F.pics = special('pics'); F.music = special('music'); F.videos = special('video');

  F.user = [LG('a', 0, 0, 0, 1, [[0, '#8fd0ff'], [1, '#2f86e0']]),
    '<circle cx="24" cy="16" r="9.5" fill="' + U('a') + '"/><path d="M6.5 42c1.4-9.6 8.6-14.5 17.5-14.5S40.1 32.4 41.5 42a2 2 0 0 1-2 2.2h-31a2 2 0 0 1-2-2.2z" fill="' + U('a') + '"/>'];
  F.home = [LG('a', 0, 0, 0, 1, [[0, '#ffd56b'], [1, '#f0a30a']]) + LG('b', 0, 0, 0, 1, [[0, '#4fb6ff'], [1, '#0d5ec4']]),
    '<path d="M22 5.6c1.2-1 2.8-1 4 0l15 12.6c.6.5 1 1.3 1 2.1V40a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V20.3c0-.8.4-1.6 1-2.1z" fill="' + U('b') + '"/>' +
    '<path d="M22 5.6c1.2-1 2.8-1 4 0l15 12.6c.6.5 1 1.3 1 2.1v1.4L24 7.2 6 21.7v-1.4c0-.8.4-1.6 1-2.1z" fill="#fff" opacity=".3"/><rect x="18.5" y="28" width="11" height="15" rx="1.8" fill="' + U('a') + '"/>'];
  F.gallery = [LG('a', 0, 0, 1, 1, [[0, '#67cbff'], [1, '#0b62c4']]),
    '<rect x="10" y="5" width="32" height="26" rx="4" fill="#9bd0f5"/><rect x="6" y="11" width="34" height="30" rx="4" fill="' + U('a') + '"/><path d="M6 35l9-9 7 7 5-5 13 12H10a4 4 0 0 1-4-4z" fill="#fff" opacity=".9"/><circle cx="31" cy="19" r="3.5" fill="#fff"/>'];

  /* ---------- 此电脑：深色边框显示器 + 蓝色屏幕 + 银色支架 ---------- */
  F.pc = [LG('a', 0, 0, 1, 1, [[0, '#5ccbfc'], [0.5, '#1f80e4'], [1, '#0b46ad']]) + LG('b', 0, 0, 0, 1, [[0, '#3c454e'], [1, '#1f262d']]) + LG('c', 0, 0, 0, 1, [[0, '#c9d1d9'], [1, '#8a96a2']]),
    '<rect x="3" y="6" width="42" height="29.5" rx="3.2" fill="' + U('b') + '"/><rect x="5" y="8" width="38" height="25.5" rx="1.6" fill="' + U('a') + '"/>' +
    '<path d="M13.5 33.5c3.6-9.6 10.2-15.7 21.6-17.8-4.3 5.6-6.5 11.6-6.5 17.8z" fill="#fff" opacity=".2"/><path d="M19.6 35.5h8.8l1.4 5.5H18.2z" fill="' + U('c') + '"/><rect x="12.5" y="40.5" width="23" height="3.2" rx="1.6" fill="' + U('c') + '"/>'];
  /* ---------- 驱动器 / 光盘 / 网络 ---------- */
  function driveBase(extra) {
    return [LG('a', 0, 0, 0, 1, [[0, '#eef1f4'], [1, '#aeb8c2']]) + LG('t', 0, 0, 0, 1, [[0, '#dfe4e9'], [1, '#c3ccd4']]) + LG('l', 0, 0, 1, 1, [[0, '#4cc2ff'], [1, '#0a5fc8']]),
      '<path d="M7 26.5l3.6-13.3A3.5 3.5 0 0 1 14 10.5h20a3.5 3.5 0 0 1 3.4 2.7L41 26.5z" fill="' + U('t') + '"/><rect x="5" y="25" width="38" height="14" rx="3.2" fill="' + U('a') + '" stroke="#7f8b97" stroke-width=".9"/>' +
      '<rect x="9" y="31" width="20" height="2.6" rx="1.3" fill="#7d8996"/><circle cx="37" cy="32.3" r="1.9" fill="#3ee07a"/>' + (extra || '')];
  }
  F['drive-c'] = driveBase(NS.LOGO_PATH(18.5, 13, 11, U('l')));
  F.drive = driveBase();
  F.dvd = [LG('a', 0, 0, 1, 1, [[0, '#f5f7fa'], [1, '#b9c3cc']]),
    '<circle cx="24" cy="24" r="19" fill="' + U('a') + '" stroke="#8d9aa7"/><circle cx="24" cy="24" r="12" fill="none" stroke="#d0a8ff" stroke-width="5" opacity=".45"/><circle cx="24" cy="24" r="5" fill="#fff" stroke="#8d9aa7"/>'];
  F.network = [LG('a', 0, 0, 1, 1, [[0, '#53c1ff'], [1, '#0b4fae']]),
    '<circle cx="24" cy="22" r="15" fill="' + U('a') + '"/><path d="M9 22h30M24 7c-5 4-5 26 0 30M24 7c5 4 5 26 0 30M12 14h24M12 30h24" stroke="#fff" stroke-width="1.4" fill="none" opacity=".75"/><rect x="18" y="38" width="12" height="5" rx="1.5" fill="#5b6773"/>'];

  /* ---------- 回收站：半透明玻璃桶，椭圆桶口，无盖；满了能透过桶身看到纸团 ---------- */
  function bin(full, small) {
    const ribs = small ? '<path d="M18 17l1 22M30 17l-1 22" stroke="#7fa3c6" stroke-width="2" stroke-linecap="round"/>' :
      '<path d="M15.5 16.5l2 23M21 17l.6 23.5M27 17l-.6 23.5M32.5 16.5l-2 23" stroke="#7fa3c6" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/>';
    const trash = full ? '<path d="M14 15c1.5-5.5 6-8 10.5-6.5 2.5-3.2 8.5-2.8 10.5 1.2 1.5 2.8.8 4.8-.5 5.8z" fill="#fff" stroke="#b9c6d3" stroke-width=".8"/>' +
      '<path d="M16.5 13.2l5-5.2 3.4 5.6z" fill="#ffd56b"/><path d="M27.5 10l6.4-1.6.8 6.2z" fill="#8fd0ff"/><path d="M15 22c3-2 7-1.6 9 .6 2.4-2.4 7-2.6 9.5-.4l-1 9H16z" fill="#fff" opacity=".7"/>' : '';
    return [LG('a', 0, 0, 1, 0, [[0, '#bcd6ee', 0.82], [0.35, '#f4f9ff', 0.9], [0.7, '#d9e8f6', 0.85], [1, '#a9c7e3', 0.88]]) +
      LG('i', 0, 0, 0, 1, [[0, '#8fb0cf'], [1, '#c9dcee']]) + LG('r', 0, 0, 0, 1, [[0, '#f8fbff'], [1, '#b5cde3']]),
      trash + '<path d="M8.5 13.5h31l-3.3 27.3a3.5 3.5 0 0 1-3.5 3.2H15.3a3.5 3.5 0 0 1-3.5-3.2z" fill="' + U('a') + '" stroke="#7d9fc1" stroke-width="' + (small ? 1.8 : 0.9) + '"/>' + ribs +
      '<ellipse cx="24" cy="13.5" rx="15.5" ry="' + (small ? 3.2 : 3.8) + '" fill="' + (full ? 'none' : U('i')) + '" stroke="' + U('r') + '" stroke-width="' + (small ? 2.6 : 2) + '"/>' +
      '<ellipse cx="24" cy="13.5" rx="15.5" ry="' + (small ? 3.2 : 3.8) + '" fill="none" stroke="#7d9fc1" stroke-width=".7"/>' +
      (small ? '' : '<path d="M12.6 19l2.3 20" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>')];
  }
  F['recycle-empty'] = bin(false).concat(bin(false, true));
  F['recycle-full'] = bin(true).concat(bin(true, true));
  NS.FILE_ICONS = F;
})();
