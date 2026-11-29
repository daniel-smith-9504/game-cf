/* ===========================================================
   Win10 · ≤20px 用的简化图标（16×16 视框，按像素对齐：1px 线落在 .5 上，色块落在整数上）
   导航窗格、标题栏、详细信息视图、任务栏小图标用；和 Win10 一样，小尺寸的特殊文件夹直接画成图形（下载 = 蓝箭头、桌面 = 蓝屏……）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const S = NS.defSmall, lg = NS.lg, F = NS.fill;
  const BL = '#1b7fd6';

  const back = '<path d="M1 3.5a.5.5 0 0 1 .5-.5h4.3l1.3 1.4h7.4a.5.5 0 0 1 .5.5v8.6a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5z" fill="#e3a03a"/>';
  const front = '<path d="M1 6h14v7.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5z" fill="#ffd05a"/><rect x="1" y="6" width="14" height="1" fill="#ffe69a"/>';
  const paper = '<rect x="2" y="4.4" width="12" height="1.6" fill="#fff"/>';
  const folder = (inner, empty) => back + (empty ? '' : paper) + front + (inner || '');
  NS.smallFolder = folder;
  S('folder', () => folder());
  S('folder-empty', () => folder('', true));
  S('folder-zip', () => folder('<rect x="7" y="4" width="2" height="10" fill="#d9d9d9"/><rect x="7" y="5" width="1" height="1" fill="#666"/><rect x="8" y="6.5" width="1" height="1" fill="#666"/><rect x="7" y="8" width="1" height="1" fill="#666"/><rect x="6.5" y="9.5" width="3" height="3" fill="#5c5c5c"/>'));
  S('file-zip', () => NS.ICONS_SM['folder-zip']());

  /* 特殊位置（小尺寸直接用图形） */
  const scr = u => '<defs>' + lg(u('s'), 0, 0, 1, 1, [[0, '#7fd6ff'], [0.5, '#2c98ec'], [1, '#0f6ccb']]) + '</defs>';
  S('folder-desktop', u => scr(u) + '<rect x="1" y="2" width="14" height="11" fill="#1f5d9e"/><rect x="2" y="3" width="12" height="9" fill="' + F(u('s')) + '"/><rect x="2" y="10.5" width="12" height="1.5" fill="#123a63"/>');
  S('folder-docs', () => '<path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#8d9aa8"/><path d="M9.5 1.5v3h3" fill="#e2e8ee" stroke="#8d9aa8"/><path d="M5.5 7.5h5M5.5 9.5h5M5.5 11.5h3.5" stroke="#4f86c0"/>');
  S('folder-downloads', () => '<rect x="7" y="1" width="2" height="8" fill="' + BL + '"/><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="' + BL + '" stroke-width="2"/><rect x="2" y="13" width="12" height="2" fill="' + BL + '"/>');
  S('folder-music', () => '<path d="M5.5 12.5V4.3l7-1.6v8.2" fill="none" stroke="' + BL + '" stroke-width="1.3"/><path d="M5.5 4.3l7-1.6v1.9l-7 1.6z" fill="' + BL + '"/><ellipse cx="4.1" cy="12.6" rx="2" ry="1.6" fill="' + BL + '"/><ellipse cx="11.1" cy="11" rx="2" ry="1.6" fill="' + BL + '"/>');
  const pic = u => '<defs>' + lg(u('p'), 0, 0, 0, 1, [[0, '#9fdcff'], [1, '#43a3ee']]) + '</defs><rect x="1.5" y="2.5" width="13" height="11" fill="#fff" stroke="#8d9aa8"/><rect x="2.5" y="3.5" width="11" height="9" fill="' + F(u('p')) + '"/>' +
    '<path d="M2.5 12.5l3.5-4.2 2.4 2.5 1.8-1.7 3.3 3.4z" fill="#0f63b5"/><circle cx="10.6" cy="6" r="1.1" fill="#fff4b8"/>';
  S('folder-pics', pic);
  S('folder-shots', u => pic(u) + '<rect x="1.5" y="2.5" width="13" height="11" fill="none" stroke="' + BL + '" stroke-dasharray="2 1"/>');
  S('folder-videos', u => '<defs>' + lg(u('v'), 0, 0, 0, 1, [[0, '#6cc4ff'], [1, '#1d7fd8']]) + '</defs><rect x="1" y="3" width="14" height="10" fill="#3a3a3a"/>' +
    [2, 5, 8, 11, 13.5].map(x => '<rect x="' + x + '" y="3.5" width="1.2" height="1" fill="#e8e8e8"/><rect x="' + x + '" y="11.5" width="1.2" height="1" fill="#e8e8e8"/>').join('') +
    '<rect x="2" y="5" width="12" height="6" fill="' + F(u('v')) + '"/><path d="M7 6.3l3 1.7-3 1.7z" fill="#fff"/>');
  S('folder-3d', () => '<path d="M8 1.5l6 3v7l-6 3-6-3v-7z" fill="#1f7fd6"/><path d="M2 4.5l6 3 6-3-6-3z" fill="#8ed3ff"/><path d="M8 7.5v7l6-3v-7z" fill="#0f5fae"/>');
  S('folder-user', () => '<circle cx="8" cy="5" r="3" fill="' + BL + '"/><path d="M2.5 14.5c0-3.4 2.5-5.5 5.5-5.5s5.5 2.1 5.5 5.5z" fill="' + BL + '"/>');
  S('folder-camera', () => '<path d="M1.5 5h3l1.2-2h4.6l1.2 2h3v8.5h-13z" fill="#3c3c3c"/><circle cx="8" cy="9.2" r="2.6" fill="#3aa0f0" stroke="#e6e6e6"/>');

  /* 此电脑 / 网络 / 驱动器 / 回收站 */
  const pc = u => scr(u) + '<rect x="1" y="2" width="14" height="10" rx=".5" fill="#262626"/><rect x="2" y="3" width="12" height="8" fill="' + F(u('s')) + '"/><path d="M2 11L9 3h5v1.5L7 11z" fill="#fff" opacity=".13"/>' +
    '<rect x="6.5" y="12" width="3" height="1.5" fill="#a8a8a8"/><rect x="4" y="13.5" width="8" height="1.2" rx=".6" fill="#9a9a9a"/>';
  S('thispc', pc);
  S('computer-net', pc);
  S('network', u => scr(u) + '<rect x="4" y="1" width="8" height="6" fill="#262626"/><rect x="5" y="2" width="6" height="4" fill="' + F(u('s')) + '"/><path d="M8 7v2.5M2.5 9.5h11M2.5 9.5V11M8 9.5V11M13.5 9.5V11" stroke="#444" fill="none"/>' +
    [0.5, 6, 11.5].map(x => '<rect x="' + x + '" y="11" width="4" height="3.5" fill="#4a4a4a"/><rect x="' + (x + 0.7) + '" y="11.7" width="2.6" height="2.1" fill="#57b4f2"/>').join(''));
  const drv = logo => '<path d="M3 6.5h10l1.5 3.5h-13z" fill="#e8e8e8" stroke="#9b9b9b" stroke-width=".6"/><rect x="1.5" y="10" width="13" height="4" rx=".5" fill="#b8b8b8" stroke="#878787" stroke-width=".6"/>' +
    '<rect x="3" y="11.5" width="6" height="1" fill="#555"/><rect x="12" y="11.5" width="1.2" height="1" fill="#46d160"/>' +
    (logo ? '<path d="M4.6 7.2h1.5l-.3.9H4.3zM6.4 7.2h1.5l-.3.9H6.1zM4.1 8.5h1.5l-.3.9H3.8zM5.9 8.5h1.5l-.3.9H5.6z" fill="' + BL + '"/>' : '');
  S('drive-c', () => drv(true));
  S('drive', () => drv(false));
  const bin = full => (full ? '<path d="M4.5 4.5l1-3 2.2.8.8-1.8 2.6.9.3-.6 2 1.4-.9 2.3z" fill="#fff" stroke="#9eb0c2" stroke-width=".6"/>' : '') +
    '<path d="M3 4.3h10l-1.2 10a.8.8 0 0 1-.8.7H5a.8.8 0 0 1-.8-.7z" fill="#eef4f9" stroke="#7e98b2" stroke-width=".8"/><ellipse cx="8" cy="4.3" rx="5" ry="1.3" fill="#a9bccd" stroke="#7e98b2" stroke-width=".8"/>' +
    '<path d="M6 6.6l.3 7.6M8 6.6v7.6M10 6.6l-.3 7.6M3.6 9.2h8.8M4 12h8" stroke="#9db1c5" stroke-width=".7"/>';
  S('recycle-empty', () => bin(false));
  S('recycle-full', () => bin(true));

  /* 应用 */
  S('explorer', () => back + '<path d="M1 6h14v7.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5z" fill="#ffd05a"/><rect x="1" y="6" width="14" height="1" fill="#ffe69a"/>' +
    '<rect x="1" y="8.5" width="14" height="2.5" fill="#1b7ad4"/><rect x="1" y="8.5" width="14" height=".8" fill="#62b2ef"/>');
  S('settings', () => '<path d="' + NS.gearPath(8, 8, 6.9, 5.4, 8) + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor"/>');
  S('notepad', () => '<rect x="3.5" y="2.5" width="9" height="12" fill="#fff" stroke="#8d9aa8"/><rect x="3" y="2" width="10" height="3" fill="#3b95e0"/>' +
    [4.5, 6.5, 8.5, 10.5].map(x => '<rect x="' + x + '" y="1" width="1" height="2.5" fill="#444"/>').join('') + '<path d="M5 7.5h6M5 9.5h6M5 11.5h6" stroke="#9cc6ea"/>');
  S('cmd', () => '<rect x=".5" y="2.5" width="15" height="11" fill="#0c0c0c" stroke="#7a7a7a"/><rect x="1" y="3" width="14" height="2" fill="#d6d6d6"/><path d="M3 7l2.2 1.8L3 10.6M6.5 11.5h3.5" stroke="#e0e0e0" fill="none"/>');
  S('powershell', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#2c6bc0'], [1, '#012456']]) + '</defs><path d="M3.6 2.5h11.6L12.4 13.5H.8z" fill="' + F(u('a')) + '"/><path d="M4.8 5.2l3 2.4-3.8 2.7M8 10.6h3.2" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  S('taskmgr', () => '<rect x="1.5" y="2.5" width="13" height="10" fill="#d8d8d8" stroke="#8e8e8e"/><rect x="2.5" y="3.5" width="11" height="8" fill="#0e2a17"/><path d="M2.5 9.5l2-1.6 1.6.8 2-3.2 1.8 2.4 1.6-1.2 2-.6" stroke="#40e05e" fill="none"/><rect x="5.5" y="13" width="5" height="1.5" fill="#8a8a8a"/>');

  /* 文件 */
  const page = inner => '<path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#9a9a9a"/><path d="M9.5 1.5v3h3" fill="#ececec" stroke="#9a9a9a"/>' + (inner || '');
  NS.smallPage = page;
  S('file', () => page());
  S('file-txt', () => page('<path d="M5.5 7.5h5M5.5 9.5h5M5.5 11.5h3.5" stroke="#8f8f8f"/>'));
  S('file-ini', () => page('<path d="M5.5 7.5h5M5.5 9.5h2.5" stroke="#8f8f8f"/><circle cx="9.5" cy="11" r="1.8" fill="none" stroke="#6b6b6b" stroke-width="1.4" stroke-dasharray="1 .7"/>'));
  S('file-img', u => '<defs>' + lg(u('p'), 0, 0, 0, 1, [[0, '#9fdcff'], [1, '#3e9eea']]) + '</defs>' + page('<rect x="4.5" y="6" width="7" height="7" fill="' + F(u('p')) + '"/><path d="M4.5 13l2.5-3 1.7 1.7 1.2-1.1 1.6 2.4z" fill="#0f63b5"/>'));
  S('file-exe', () => '<rect x="1.5" y="2.5" width="13" height="11" fill="#fff" stroke="#8c8c8c"/><rect x="1" y="2" width="14" height="3" fill="#1a7fd6"/><rect x="3" y="6.5" width="10" height="5.5" fill="#eef2f6"/>');
})();
