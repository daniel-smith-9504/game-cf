/* ===========================================================
   Win10 · 彩色图标注册表（应用 / 文件夹 / 文件；自绘 SVG，按 Win10 1903+ 的造型和配色重画）
   NS.defIcon(id, fn(u) → 48×48 视框的 svg 内容, small?)   u(name) 生成本实例唯一的渐变 id
   NS.defSmall(id, fn(u) → 16×16 视框的 svg 内容)   ≤ 20px 时用的简化版（像素对齐，线条不糊）
   NS.icon(id, size) → SVG 字符串；未知 id 回落到通用文件图标
   商店应用：id 形如 'sa:<appId>'，用 OSSim.storeApps.icon(..., { style:'win' })
   部分图标（设置齿轮）跟随主题：用 currentColor，在深色界面里是白色、浅色界面里是黑色（和 Win10 一样）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win10 = OSSim.ns.win10 || {};
  NS.ICONS = NS.ICONS || {};
  NS.ICONS_SM = NS.ICONS_SM || {};
  let seq = 0;

  NS.defIcon = function (id, fn, small) { NS.ICONS[id] = fn; if (small) NS.ICONS_SM[id] = small; };
  NS.defSmall = function (id, fn) { NS.ICONS_SM[id] = fn; };
  NS.lg = (id, x1, y1, x2, y2, stops, abs) => '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (abs ? ' gradientUnits="userSpaceOnUse"' : '') + '>' +
    stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('') + '</linearGradient>';
  NS.rg = (id, cx, cy, rr, stops, abs) => '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + rr + '"' + (abs ? ' gradientUnits="userSpaceOnUse"' : '') + '>' +
    stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('') + '</radialGradient>';
  NS.fill = (id) => 'url(#' + id + ')';

  NS.icon = function (id, size) {
    size = size || 32;
    if (/^sa:/.test(id)) {
      const S = OSSim.storeApps;
      return S ? S.icon(id.slice(3), { size, style: 'win' }) : '';
    }
    if (/^data:|^blob:/.test(id)) return '<img src="' + id + '" width="' + size + '" height="' + size + '" style="object-fit:cover;display:block" alt="">';
    const known = NS.ICONS[id] ? id : 'file';
    const sm = size <= 20 && NS.ICONS_SM[known];
    const fn = sm || NS.ICONS[known];
    if (!fn) return '';
    const pre = 'w10i' + (++seq).toString(36) + '_';
    const u = n => pre + n;
    return '<svg class="w10i" xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + (sm ? '16 16' : '48 48') + '">' + fn(u) + '</svg>';
  };
  NS.iconUrl = function (id, size) { return OSSim.u.svgUrl(NS.icon(id, size || 48).replace('<svg class="w10i"', '<svg')); };
})();
