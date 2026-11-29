/* ===========================================================
   Win11 · 设置左侧导航的彩色小图标（24H2 的设置导航是彩色的，不是单色线条）
   形状取 Fluent UI System Icons 的 Filled 路径（MIT，见 fluent-f.js / CREDITS.md），上色和渐变为本项目自配
   NS.navIcon(name, size=18) → <svg>；没有配色的名字退回 NS.gl 单色字形
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  /* 名字 → [浅色端, 深色端]（从上到下的渐变） */
  const COL = {
    desktop: ['#3aa0f2', '#0b5cc2'], bluetooth: ['#4aa8f5', '#1564c8'], wifi: ['#6f8bab', '#3c5675'], brush: ['#ffb347', '#e0621b'],
    apps: ['#7b93ae', '#4a627e'], user: ['#38c08a', '#14845a'], clock: ['#47a6f5', '#1663c9'], access: ['#3f9cf0', '#1158c0'],
    shield: ['#8d99a6', '#56626f'], update: ['#3aa0f2', '#0b5cc2'], game: ['#8d99a6', '#4f5b67']
  };
  let seq = 0;
  NS.navIcon = function (name, size) {
    size = size || 18;
    const c = COL[name], d = NS.FLUENT_F && NS.FLUENT_F[name];
    if (!c || !d) return NS.gl(name, size);
    const id = 'w11n' + (++seq).toString(36);
    return '<svg class="w11-gl w11-navic" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs><path d="' + d + '" fill="url(#' + id + ')"/></svg>';
  };
})();
