/* ===========================================================
   Win10 · 文件类型图标（自绘，48×48）：白纸 + 右上折角（浅灰细边），里面画类型标识
   txt = 灰色文字行；图片 = 照片（蓝天、山）；exe = 白色窗口 + 蓝色标题栏；zip = 拉链文件夹；未知 = 空白纸
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const D = NS.defIcon, lg = NS.lg, F = NS.fill;

  function page(u, inner, fold) {
    return '<defs>' + lg(u('p'), 0, 0, 0, 1, [[0, '#ffffff'], [1, '#f4f4f4']]) + '</defs>' +
      '<path d="M10 3.5h19.6l9 9V44a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" fill="' + F(u('p')) + '" stroke="#adadad" stroke-width=".8"/>' +
      '<path d="M29.6 3.5v8a1 1 0 0 0 1 1h8" fill="' + (fold || '#ececec') + '" stroke="#adadad" stroke-width=".8" stroke-linejoin="round"/>' + (inner || '');
  }
  NS.pageSvg = page;
  const lines = (ys, x, w, last, col) => ys.map((y, i) => '<path d="M' + x + ' ' + y + 'h' + (i === ys.length - 1 && last ? last : w) + '" stroke="' + (col || '#8f8f8f') + '" stroke-width="1"/>').join('');

  D('file', u => page(u));
  D('file-txt', u => page(u, lines([17.5, 21, 24.5, 28, 31.5, 35, 38.5], 14, 20, 12)));
  D('file-ini', u => page(u, lines([17.5, 21, 24.5], 14, 15) + '<path transform="translate(19.5 24) scale(.44)" d="' + NS.gearPath(24, 24, 19, 14.5, 8) + '" fill="#6b6b6b"/><circle cx="30.1" cy="34.6" r="2.7" fill="#fff"/>'));
  D('file-img', u => page(u, '<defs>' + lg(u('s'), 0, 0, 0, 1, [[0, '#9fdcff'], [1, '#3e9eea']]) + '</defs>' +
    '<rect x="13" y="17" width="22" height="20" fill="' + F(u('s')) + '"/><path d="M13 37l6.6-8.2 4.4 4.6 3.4-3.2L35 37z" fill="#0f63b5"/><path d="M13 37l6.6-8.2 2.8 2.9L17 37z" fill="#2d8be0"/><circle cx="30" cy="22.4" r="2.3" fill="#fff4b8"/>'));
  D('file-audio', u => page(u, '<path d="M20.4 36.4V24l11.2-2.6v12.4" fill="none" stroke="#e46a00" stroke-width="2"/><path d="M20.4 24l11.2-2.6v2.8L20.4 26.8z" fill="#e46a00"/><ellipse cx="18.3" cy="36.6" rx="2.8" ry="2.2" transform="rotate(-18 18.3 36.6)" fill="#e46a00"/><ellipse cx="29.5" cy="34" rx="2.8" ry="2.2" transform="rotate(-18 29.5 34)" fill="#e46a00"/>'));
  D('file-video', u => page(u, '<rect x="12.5" y="19" width="23" height="17" rx="1" fill="#333"/>' + [0, 1, 2, 3, 4].map(i => '<rect x="' + (14 + i * 4.2).toFixed(1) + '" y="20" width="2.2" height="1.6" fill="#ddd"/><rect x="' + (14 + i * 4.2).toFixed(1) + '" y="33.4" width="2.2" height="1.6" fill="#ddd"/>').join('') + '<path d="M21.6 23.8l6.8 3.7-6.8 3.7z" fill="#3aa0f0"/>'));
  // Win10 默认应用程序图标：白色窗口、蓝色标题栏、浅色内容区
  D('file-exe', u => '<defs>' + lg(u('t'), 0, 0, 0, 1, [[0, '#2a8ee6'], [1, '#0f6cc4']]) + '</defs>' +
    '<rect x="5" y="9" width="38" height="31" rx="1" fill="#000" opacity=".08" transform="translate(.8 .8)"/>' +
    '<rect x="5" y="9" width="38" height="31" rx="1" fill="#fff" stroke="#8c8c8c" stroke-width=".8"/><path d="M5 10a1 1 0 0 1 1-1h36a1 1 0 0 1 1 1v5H5z" fill="' + F(u('t')) + '"/>' +
    '<rect x="36.6" y="10.6" width="4.6" height="2.8" fill="#fff" opacity=".35"/><rect x="8.5" y="18.5" width="31" height="18" fill="#f3f6f9" stroke="#d3dae2" stroke-width=".6"/>');
  D('file-zip', u => NS.ICONS['folder-zip'](u));
  D('file-html', u => page(u, '<circle cx="24" cy="28" r="9" fill="#3aa0f0"/><ellipse cx="24" cy="28" rx="4" ry="9" fill="none" stroke="#fff"/><path d="M15 28h18M16.5 24h15M16.5 32h15" stroke="#fff"/>'));
  D('file-pdf', u => page(u, '<rect x="11" y="24" width="20" height="10" rx="1" fill="#d13438"/><text x="21" y="31.6" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="700" font-size="7" fill="#fff">PDF</text>'));
  D('file-doc', u => page(u, '<rect x="10" y="20" width="14" height="14" rx="1" fill="#2b579a"/><text x="17" y="31" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="700" font-size="10" fill="#fff">W</text><path d="M26 23h9M26 27h9M26 31h9" stroke="#2b579a"/>'));
  D('file-xls', u => page(u, '<rect x="10" y="20" width="14" height="14" rx="1" fill="#217346"/><text x="17" y="31" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="700" font-size="10" fill="#fff">X</text><path d="M26 23h9M26 27h9M26 31h9" stroke="#217346"/>'));
  D('file-ps1', u => page(u, '<path d="M15.5 21h20l-3.2 15h-20z" fill="#0b3a7a"/><path d="M17.6 25l4.2 3-5.2 3.6M22.6 32.2h5" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'));
  D('file-bat', u => page(u, '<rect x="11" y="19" width="26" height="18" rx="1" fill="#1b1b1b"/><path d="M14 24l3 2.5-3 2.5M19 30h5" stroke="#ddd" stroke-width="1.3" fill="none"/><path transform="translate(26 26) scale(.3)" d="' + NS.gearPath(24, 24, 19, 14.5, 8) + '" fill="#bbb"/>'));
  D('file-lnk', u => '<rect x="4" y="30" width="14" height="14" fill="#fff" stroke="#8a8a8a" stroke-width=".8"/><path d="M8 40c0-5 3-6 7-6M12.5 31.5L15.5 34l-3 2.6" stroke="#0f78d4" stroke-width="1.6" fill="none"/>');
  D('file-cal', u => page(u, '<rect x="12" y="18" width="24" height="18" fill="#fff" stroke="#0f78d4"/><rect x="12" y="18" width="24" height="5" fill="#0f78d4"/>'));
  D('file-vm', u => page(u, '<rect x="12" y="19" width="24" height="15" rx="1" fill="#3a3a3a"/><rect x="14" y="21" width="20" height="11" fill="#4cb2f5"/>'));
})();
