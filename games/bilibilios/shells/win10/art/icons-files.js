/* ===========================================================
   Win10 · 文件夹 / 驱动器 / 系统位置图标（自绘，48×48；文件类型在 icons-doc.js，16px 简化版在 icons-small.js）
   造型参照 Win10 1903+：扁平马尼拉纸夹（后片带左侧标签、偏橙；前片浅黄、顶边一条亮线；有内容时夹着白纸），
   特殊文件夹 = 文件夹前片上叠一个蓝色图形；此电脑 = 细黑边显示器 + 蓝色屏幕 + 银色支架；回收站 = 半透明网格篮。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const D = NS.defIcon, lg = NS.lg, F = NS.fill;

  /* ---------- 文件夹 ---------- */
  function folder(u, overlay, opt) {
    opt = opt || {};
    return '<defs>' + lg(u('fb'), 0, 0, 0, 1, [[0, '#eaa83f'], [1, '#d8952b']]) + lg(u('ff'), 0, 0, 0, 1, [[0, '#ffd96f'], [0.55, '#fecf55'], [1, '#f8c240']]) + '</defs>' +
      '<path d="M3.5 9.5A1.5 1.5 0 0 1 5 8h12.2l2.6 3H43a1.5 1.5 0 0 1 1.5 1.5v26A1.5 1.5 0 0 1 43 40H5a1.5 1.5 0 0 1-1.5-1.5z" fill="' + F(u('fb')) + '"/>' +
      (opt.empty ? '' : '<rect x="6.5" y="12.4" width="35" height="6" fill="#fff"/><path d="M6.5 12.9h35" stroke="#e2e2e2" stroke-width=".8"/><rect x="8.5" y="13.8" width="31" height="4.6" fill="#f3f6f9"/>') +
      '<path d="M3.5 16.6h41v21.9A1.5 1.5 0 0 1 43 40H5a1.5 1.5 0 0 1-1.5-1.5z" fill="' + F(u('ff')) + '"/>' +
      '<path d="M3.5 17.1h41" stroke="#ffeaa8" stroke-width="1"/>' + (overlay || '');
  }
  NS.folderSvg = folder;
  D('folder', u => folder(u));
  D('folder-empty', u => folder(u, '', { empty: true }));

  const BL = '#1b7fd6', BLD = '#0f63b5';
  const ov = {
    docs: u => '<defs>' + lg(u('d'), 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e9eef3']]) + '</defs><path d="M17 20.5h10.5l4 4V38H17z" fill="' + F(u('d')) + '" stroke="#9aa7b4" stroke-width=".8"/><path d="M27.5 20.5v4h4" fill="#dfe6ee" stroke="#9aa7b4" stroke-width=".8"/>' +
      '<path d="M20 27h8.5M20 29.8h8.5M20 32.6h8.5M20 35.2h5.5" stroke="#5f8fc0" stroke-width="1"/>',
    pics: u => '<defs>' + lg(u('s'), 0, 0, 0, 1, [[0, '#9fdcff'], [1, '#43a3ee']]) + '</defs><rect x="14" y="21" width="20" height="16" rx=".8" fill="#fff" stroke="#9aa7b4" stroke-width=".7"/><rect x="15.6" y="22.6" width="16.8" height="12.8" fill="' + F(u('s')) + '"/>' +
      '<path d="M15.6 35.4l5.2-6.4 3.4 3.6 2.8-2.6 5.4 5.4z" fill="' + BLD + '"/><path d="M15.6 35.4l5.2-6.4 2.2 2.4-3.8 4z" fill="#2d8be0"/><circle cx="28.6" cy="26" r="1.7" fill="#fff4b8"/>',
    music: () => '<path d="M20.6 36.2V25.4l11.6-2.6v11" fill="none" stroke="' + BL + '" stroke-width="1.9" stroke-linejoin="round"/><path d="M20.6 25.4l11.6-2.6v2.8l-11.6 2.6z" fill="' + BL + '"/>' +
      '<ellipse cx="18.6" cy="36.4" rx="2.7" ry="2.1" transform="rotate(-18 18.6 36.4)" fill="' + BL + '"/><ellipse cx="30.2" cy="33.8" rx="2.7" ry="2.1" transform="rotate(-18 30.2 33.8)" fill="' + BL + '"/>',
    videos: u => '<rect x="13.5" y="21.5" width="21" height="16" rx=".8" fill="#3a3a3a"/>' + [0, 1, 2, 3, 4].map(i => '<rect x="' + (15 + i * 3.9).toFixed(1) + '" y="22.5" width="2.1" height="1.7" rx=".3" fill="#e8e8e8"/><rect x="' + (15 + i * 3.9).toFixed(1) + '" y="34.8" width="2.1" height="1.7" rx=".3" fill="#e8e8e8"/>').join('') +
      '<defs>' + lg(u('v'), 0, 0, 0, 1, [[0, '#6cc4ff'], [1, '#1d7fd8']]) + '</defs><rect x="14.8" y="25.2" width="18.4" height="8.6" fill="' + F(u('v')) + '"/><path d="M22 26.8l5.2 2.7-5.2 2.7z" fill="#fff"/>',
    downloads: () => '<path d="M24 20.5v11.2" stroke="' + BL + '" stroke-width="3.2"/><path d="M17.6 26.6L24 33l6.4-6.4" fill="none" stroke="' + BL + '" stroke-width="3.2" stroke-linejoin="miter"/><rect x="15.5" y="35" width="17" height="2.6" fill="' + BL + '"/>',
    desktop: u => '<defs>' + lg(u('k'), 0, 0, 1, 1, [[0, '#7dd0ff'], [1, '#1f86e0']]) + '</defs><rect x="13" y="21" width="22" height="15.5" fill="#1f5d9e"/><rect x="14" y="22" width="20" height="13.5" fill="' + F(u('k')) + '"/>' +
      '<rect x="14" y="33.4" width="20" height="2.1" fill="#123a63" opacity=".85"/><path d="M14 35.5L28 22h6v1.2L21.4 35.5z" fill="#fff" opacity=".14"/>',
    objects: () => '<path d="M24 19.8l9 4.6v10L24 39l-9-4.6v-10z" fill="#1f7fd6"/><path d="M15 24.4l9 4.6 9-4.6-9-4.6z" fill="#8ed3ff"/><path d="M24 29v10l9-4.6v-10z" fill="#0f5fae"/><path d="M15 24.4l9 4.6v10" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>',
    user: () => '<circle cx="24" cy="25.4" r="4.6" fill="' + BL + '"/><path d="M15 38c0-5 4-8.2 9-8.2s9 3.2 9 8.2z" fill="' + BL + '"/>',
    shots: u => ov.pics(u) + '<rect x="14" y="21" width="20" height="16" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 1.5"/>',
    camera: () => '<path d="M15 26h3.6l1.8-2.6h7.2l1.8 2.6H33v10.5H15z" fill="#3c3c3c"/><circle cx="24" cy="31" r="3.6" fill="#3aa0f0" stroke="#e6e6e6" stroke-width="1.1"/>',
    zip: () => '<rect x="21.2" y="16.6" width="5.6" height="23.4" fill="#d9d9d9"/>' + [17.2, 20, 22.8, 25.6, 28.4].map((y, i) => '<rect x="' + (i % 2 ? 24 : 21.2) + '" y="' + y + '" width="2.8" height="1.8" fill="#707070"/>').join('') +
      '<rect x="20.8" y="30.6" width="6.4" height="6.6" rx=".8" fill="#5c5c5c"/><rect x="22.4" y="32.4" width="3.2" height="3" rx=".4" fill="#c8c8c8"/>'
  };
  NS.folderOverlay = ov;
  [['docs'], ['pics'], ['music'], ['videos'], ['downloads'], ['desktop'], ['3d', 'objects'], ['user'], ['shots'], ['camera'], ['zip']].forEach(([id, k]) => {
    D('folder-' + id, u => folder(u, ov[k || id](u), { empty: id !== 'docs' && id !== 'zip' }));
  });

  D('quick', u => '<defs>' + lg(u('q'), 0, 0, 0, 1, [[0, '#3fa4f2'], [1, '#0f6cc4']]) + '</defs><path d="M24 4.5l5.9 12.4 13.6 1.7-10 9.4 2.6 13.4L24 34.7l-12.1 6.7 2.6-13.4-10-9.4 13.6-1.7z" fill="' + F(u('q')) + '"/>');
  D('star', u => NS.ICONS.quick(u));

  /* ---------- 此电脑 / 网络 ---------- */
  function monitor(u, x, y, w, h) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.2" fill="#262626"/>' +
      '<rect x="' + (x + 1.4) + '" y="' + (y + 1.4) + '" width="' + (w - 2.8) + '" height="' + (h - 2.8) + '" fill="' + F(u('scr')) + '"/>' +
      '<path d="M' + (x + 1.4) + ' ' + (y + h - 1.4) + 'L' + (x + w * 0.62) + ' ' + (y + 1.4) + 'H' + (x + w - 1.4) + 'v' + (h * 0.22).toFixed(1) + 'L' + (x + w * 0.5) + ' ' + (y + h - 1.4) + 'z" fill="#fff" opacity=".13"/>';
  }
  const scrGrad = u => lg(u('scr'), 0, 0, 1, 1, [[0, '#7fd6ff'], [0.45, '#2c98ec'], [1, '#0f6ccb']]);
  NS.monitorSvg = (u, x, y, w, h) => scrGrad(u) + monitor(u, x, y, w, h);
  D('thispc', u => '<defs>' + scrGrad(u) + lg(u('st'), 0, 0, 0, 1, [[0, '#d4d4d4'], [1, '#9c9c9c']]) + '</defs>' +
    monitor(u, 3, 7, 42, 28.5) + '<path d="M20.4 35.5h7.2l1.1 4.3h-9.4z" fill="' + F(u('st')) + '"/><rect x="13" y="39.6" width="22" height="2.6" rx="1.3" fill="#a9a9a9"/><rect x="13" y="39.6" width="22" height="1" rx=".5" fill="#cfcfcf"/>');
  D('computer-net', u => NS.ICONS.thispc(u));
  D('network', u => '<defs>' + scrGrad(u) + '</defs>' + monitor(u, 11, 4, 26, 18) + '<path d="M22 22h4v3h-4z" fill="#8a8a8a"/>' +
    '<path d="M24 25v5M8.5 30h31M8.5 30v4M24 30v4M39.5 30v4" stroke="#3a3a3a" stroke-width="1.6" fill="none"/>' +
    [3, 18.5, 34].map(x => '<rect x="' + x + '" y="34" width="11" height="8" rx="1" fill="#4a4a4a"/><rect x="' + (x + 1.2) + '" y="35.2" width="8.6" height="5.6" fill="#57b4f2"/>').join(''));

  /* ---------- 驱动器 ---------- */
  function drive(u, logo) {
    return '<defs>' + lg(u('t'), 0, 0, 0, 1, [[0, '#f2f2f2'], [1, '#d6d6d6']]) + lg(u('f'), 0, 0, 0, 1, [[0, '#c9c9c9'], [1, '#a3a3a3']]) + '</defs>' +
      '<path d="M7.5 18.5h33l3 9.5h-39z" fill="' + F(u('t')) + '" stroke="#9b9b9b" stroke-width=".6"/>' +
      '<rect x="4.5" y="28" width="39" height="11" rx="1.2" fill="' + F(u('f')) + '" stroke="#8a8a8a" stroke-width=".6"/><path d="M5 28.6h38" stroke="#e8e8e8" stroke-width=".8"/>' +
      '<rect x="8.5" y="32.4" width="19" height="2.2" rx="1.1" fill="#5f5f5f"/><circle cx="37.5" cy="33.5" r="1.5" fill="#46d160"/>' +
      (logo ? '<g transform="matrix(.115 0 -.05 .072 15 20)" fill="#1a7fd6"><path d="' + NS.logoPath() + '"/></g>' : '');
  }
  D('drive-c', u => drive(u, true));
  D('drive', u => drive(u, false));
  D('dvd', u => '<defs>' + lg(u('f'), 0, 0, 0, 1, [[0, '#d0d0d0'], [1, '#a8a8a8']]) + lg(u('c'), 0, 0, 1, 1, [[0, '#f4f7fb'], [0.5, '#d7deea'], [1, '#e9ddf3']]) + '</defs>' +
    '<rect x="4.5" y="30" width="39" height="9" rx="1.2" fill="' + F(u('f')) + '" stroke="#8a8a8a" stroke-width=".6"/><rect x="9" y="33.6" width="21" height="1.8" rx=".9" fill="#5f5f5f"/>' +
    '<ellipse cx="24" cy="21" rx="16" ry="7.4" fill="' + F(u('c')) + '" stroke="#9aa4b2" stroke-width=".7"/><ellipse cx="24" cy="21" rx="4.2" ry="1.9" fill="#fff" stroke="#9aa4b2" stroke-width=".7"/>' +
    '<path d="M12 18.4c3.4-2.8 8.8-3.8 13-3.3" stroke="#b48ae6" stroke-width="2" fill="none" opacity=".55"/>');

  /* ---------- 回收站：半透明网格篮 ---------- */
  function bin(u, full) {
    const vx = [12.6, 16.6, 20.6, 24.6, 28.6, 32.6, 36.2];
    return '<defs>' + lg(u('b'), 0, 0, 1, 0, [[0, '#d5e2ee', 0.92], [0.45, '#f8fbfe', 0.92], [1, '#bccddd', 0.92]]) + lg(u('in'), 0, 0, 0, 1, [[0, '#9fb2c4'], [1, '#cbd7e3']]) + '</defs>' +
      '<path d="M9 12.5h30l-3.4 29.2a2 2 0 0 1-2 1.8H14.4a2 2 0 0 1-2-1.8z" fill="' + F(u('b')) + '"/>' +
      '<ellipse cx="24" cy="12.5" rx="15" ry="3.7" fill="' + F(u('in')) + '"/>' +
      (full ? '<path d="M14.5 13.5l2-6.5 5 1.6 1.5-4.6 6.4 2 .6-1.8 5.2 3.4-1.8 5.9z" fill="#fff" stroke="#9eb0c2" stroke-width=".7" stroke-linejoin="round"/><path d="M17 9.6l4 1.4M23.4 7.4l5.2 1.7M30.6 8.4l3.3 2.4" stroke="#c3cfdb" stroke-width=".7"/>' +
        '<path d="M26 14l3.6-7.6 6.2 3.2-2.6 4.4z" fill="#f4f0da" stroke="#b2a98a" stroke-width=".6"/>' : '') +
      '<g stroke="#9db1c5" stroke-width=".8" fill="none">' + vx.map(x => '<path d="M' + x + ' 16.4L' + (24 + (x - 24) * 0.78).toFixed(2) + ' 42.6"/>').join('') +
      [21, 27.5, 34, 39.6].map(y => { const t = (y - 12.5) / 31, hw = 15 - t * 4.3; return '<path d="M' + (24 - hw).toFixed(2) + ' ' + y + 'Q24 ' + (y + 2.6) + ' ' + (24 + hw).toFixed(2) + ' ' + y + '"/>'; }).join('') + '</g>' +
      '<path d="M9 12.5h30l-3.4 29.2a2 2 0 0 1-2 1.8H14.4a2 2 0 0 1-2-1.8z" fill="none" stroke="#7e98b2" stroke-width="1"/>' +
      '<ellipse cx="24" cy="12.5" rx="15" ry="3.7" fill="none" stroke="#7e98b2" stroke-width="1.4"/><path d="M9.8 13.4c3 1.9 8.4 2.8 14.2 2.8s11.2-.9 14.2-2.8" stroke="#fff" stroke-width=".8" fill="none" opacity=".8"/>';
  }
  D('recycle-empty', u => bin(u, false));
  D('recycle-full', u => bin(u, true));

  D('user', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#d2d2d2'], [1, '#b4b4b4']]) + '</defs><circle cx="24" cy="24" r="22" fill="' + F(u('a')) + '"/><circle cx="24" cy="19" r="8.5" fill="#f2f2f2"/><path d="M8.6 39.6a17 17 0 0 1 30.8 0A22 22 0 0 1 8.6 39.6z" fill="#f2f2f2"/>');
  D('user-blue', u => '<circle cx="24" cy="24" r="22" fill="#0f78d4"/><circle cx="24" cy="19" r="8.5" fill="#fff"/><path d="M8.6 39.6a17 17 0 0 1 30.8 0A22 22 0 0 1 8.6 39.6z" fill="#fff"/>');
})();
