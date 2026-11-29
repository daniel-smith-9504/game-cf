/* ===========================================================
   Win11 · 彩色应用图标（续）：Microsoft Edge、Microsoft Store 与其它系统工具；NS.svgIcon / NS.icon
   全部手写 SVG（48×48），只按原版的造型与配色还原，不使用厂商图标文件
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { LG, RG, U } = NS.SVGH;
  const LOGO = NS.LOGO_PATH;
  const A = NS.APP_ICONS;

  /* Microsoft Edge：外圈深蓝的"浪"托着上方青绿色的浪峰，浪峰在右侧卷回圆心 */
  A.edge = [LG('a', 0.1, 0.9, 0.8, 0.2, [[0, '#0b4f9e'], [0.55, '#0f63c0'], [1, '#1b86e0']]) +
    LG('b', 0, 0.2, 1, 0.8, [[0, '#1c95dd'], [0.45, '#33c0ea'], [0.8, '#52d98a'], [1, '#6ce26a']]) +
    RG('c', 0.62, 0.62, 0.42, [[0, '#062f6b', 0.55], [1, '#062f6b', 0]]) + LG('d', 0, 0, 1, 1, [[0, '#ffffff', 0.45], [1, '#ffffff', 0]]) +
    LG('e', 0, 0, 1, 1, [[0, '#2a9bec'], [0.6, '#1673d2', 0.85], [1, '#0c56ad', 0]]),
    '<circle cx="24" cy="24" r="20" fill="' + U('a') + '"/>' +
    '<path d="M4.2 26.6C3.8 13.9 13 4 25 4c11.4 0 19 8.4 19 18.4 0 7.6-5.6 12.3-12.2 12.3-6 0-9.6-3.4-9.6-7.4 0-2.6 2.1-4.4 2.1-7 0-3.6-3.4-6-7.8-6-6.9 0-11.4 5.6-12.3 12.3z" fill="' + U('b') + '"/>' +
    '<path d="M22.3 27.3c0 4 3.6 7.4 9.6 7.4 2.2 0 4.3-.5 6.1-1.5-3.1 4.6-8.3 7.4-14.2 7.4-4.5 0-8.6-1.7-11.6-4.6 3.8 1.4 9.3.9 10.6-3.3.5-1.7-.5-3.4-.5-5.4z" fill="' + U('c') + '"/>' +
    '<path d="M5 30.6C7.4 38.8 15 44 24 44c5.4 0 10.2-2 13.8-5.4-4.8 1.8-10.8 1.5-15.3-1.6-4.6-3.1-7-8-6.7-13.2-4.8 1-8.4 3.4-10.8 6.8z" fill="' + U('e') + '"/>' +
    '<path d="M8.6 15.5C11.8 9 17.8 5.6 24.6 5.6" stroke="' + U('d') + '" stroke-width="2" fill="none" stroke-linecap="round"/>'];
  /* Microsoft Store：蓝色购物袋 + 深蓝提手 + 四色方块标志 */
  const SQ = (x, y, s, g) => [['#f25022', 0, 0], ['#7fba00', 1, 0], ['#00a4ef', 0, 1], ['#ffb900', 1, 1]].map(c => '<rect x="' + (x + c[1] * (s + g)) + '" y="' + (y + c[2] * (s + g)) + '" width="' + s + '" height="' + s + '" rx="' + (s * 0.12) + '" fill="' + c[0] + '"/>').join('');
  const STD = LG('a', 0, 0, 0.6, 1, [[0, '#45bdfa'], [0.5, '#1f7fe6'], [1, '#0d4dbe']]) + LG('h', 0, 0, 0, 1, [[0, '#1b5cc4'], [1, '#0a3b8f']]);
  A.store = [STD,
    '<path d="M16.5 15.5V12a7.5 7.5 0 0 1 15 0v3.5" stroke="' + U('h') + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M6 16.5A3 3 0 0 1 9 13.5h30a3 3 0 0 1 3 3V37a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="' + U('a') + '"/>' +
    '<path d="M9 14.2h30" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>' +
    SQ(16.2, 21.2, 7.2, 1.2),
    STD, '<path d="M16 15V12a8 8 0 0 1 16 0v3" stroke="' + U('h') + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M5 16A3 3 0 0 1 8 13h32a3 3 0 0 1 3 3v21a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7z" fill="' + U('a') + '"/>' +
    SQ(13.5, 19.5, 9.8, 1.4)];

  /* ---------- 其它系统工具（自绘） ---------- */
  A.media = [LG('a', 0, 0, 1, 1, [[0, '#ffa142'], [0.55, '#ff5a3c'], [1, '#e3216a']]),
    '<rect x="4" y="4" width="40" height="40" rx="10" fill="' + U('a') + '"/><path d="M18.5 14.5c0-1.6 1.7-2.5 3-1.6l12 8.2a2.1 2.1 0 0 1 0 3.6l-12 8.2c-1.3.9-3 0-3-1.6z" fill="#fff"/>'];
  A.cmd = [LG('a', 0, 0, 0, 1, [[0, '#3c3c3c'], [1, '#0c0c0c']]),
    '<rect x="4" y="7" width="40" height="34" rx="5" fill="' + U('a') + '"/><path d="M4 12a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v1.6H4z" fill="#5a5a5a"/><text x="10" y="32" font-family="Consolas,monospace" font-size="13" font-weight="700" fill="#ddd">C:\\</text><rect x="32" y="29" width="6" height="2.6" fill="#ddd"/>'];
  A.powershell = [LG('a', 0, 0, 1, 1, [[0, '#2a8de8'], [1, '#0d3c8f']]),
    '<rect x="4" y="7" width="40" height="34" rx="5" fill="' + U('a') + '"/><path d="M13 18l9 6.5-9 6.5" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="29.5" width="11" height="3" rx="1.5" fill="#fff"/>'];
  A.weather = [RG('a', 0.4, 0.35, 0.7, [[0, '#ffe36e'], [1, '#ff9f1a']]) + LG('b', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#cfe3f6']]),
    '<circle cx="19" cy="18" r="11" fill="' + U('a') + '"/><path d="M16 40a7.5 7.5 0 0 1-.6-15A10 10 0 0 1 34.6 23 8.5 8.5 0 0 1 35 40z" fill="' + U('b') + '" stroke="#a9c4de" stroke-width=".8"/>'];
  A.control = [LG('a', 0, 0, 1, 1, [[0, '#4ab8ff'], [1, '#0c56b8']]),
    '<rect x="4" y="7" width="40" height="28" rx="4" fill="' + U('a') + '"/><rect x="18" y="35" width="12" height="4" fill="#7b8a99"/><rect x="12" y="39" width="24" height="3" rx="1.5" fill="#9aa7b3"/>' +
    '<rect x="10" y="22" width="5" height="8" rx="1" fill="#ffd23f"/><rect x="17.5" y="15" width="5" height="15" rx="1" fill="#6ee07a"/><rect x="25" y="18" width="5" height="12" rx="1" fill="#fff"/><rect x="32.5" y="12" width="5" height="18" rx="1" fill="#ff8a5c"/>'];
  A.hyperv = [LG('a', 0, 0, 1, 1, [[0, '#35537a'], [1, '#14243a']]) + LG('b', 0, 0, 1, 1, [[0, '#4cc2ff'], [1, '#1663c7']]),
    '<rect x="3" y="6" width="42" height="30" rx="4" fill="' + U('a') + '"/><rect x="18" y="36" width="12" height="4" fill="#6b7a8a"/><rect x="12" y="40" width="24" height="3" rx="1.5" fill="#8f9cab"/>' +
    '<rect x="10" y="12" width="28" height="18" rx="2.5" fill="' + U('b') + '"/>' + LOGO(19, 15, 10, '#fff')];
  A.sandbox = [LG('a', 0, 0, 1, 1, [[0, '#ffcf5a'], [1, '#f08a00']]) + LG('b', 0, 0, 1, 1, [[0, '#4cc2ff'], [1, '#1663c7']]),
    '<rect x="6" y="6" width="36" height="36" rx="7" fill="' + U('a') + '"/><rect x="12" y="13" width="24" height="18" rx="2" fill="' + U('b') + '"/>' + LOGO(19.5, 17, 9, '#fff') + '<path d="M12 36h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'];
  A.run = [LG('a', 0, 0, 1, 1, [[0, '#f2f5f8'], [1, '#cfd8e1']]) + LG('b', 0, 0, 1, 1, [[0, '#4cc2ff'], [1, '#1663c7']]),
    '<rect x="5" y="8" width="38" height="32" rx="4" fill="' + U('a') + '" stroke="#8d9aa7"/><rect x="5" y="8" width="38" height="6" rx="3" fill="' + U('b') + '"/><path d="M16 32l14-14M19 18h11v11" stroke="#1663c7" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'];
  A.tips = [LG('a', 0, 0, 1, 1, [[0, '#4cc2ff'], [1, '#1663c7']]),
    '<circle cx="24" cy="24" r="19" fill="' + U('a') + '"/><path d="M18 19a6 6 0 1 1 8.5 5.5c-1.6.8-2.5 2-2.5 3.8V30" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="24" cy="35.5" r="2.4" fill="#fff"/>'];
  A.avatar = [LG('a', 0, 0, 0, 1, [[0, '#c7d0d9'], [1, '#8f9cab']]),
    '<circle cx="24" cy="24" r="22" fill="' + U('a') + '"/><circle cx="24" cy="19" r="8" fill="#eef2f6"/><path d="M9.5 39c2.5-7 8-10 14.5-10s12 3 14.5 10a20 20 0 0 1-29 0z" fill="#eef2f6"/>'];
  A.tools = [LG('a', 0, 0, 0, 1, [[0, '#f4b43a'], [1, '#e08f00']]) + LG('b', 0, 0, 0, 1, [[0, '#ffdb6e'], [1, '#ffc02b']]),
    '<path d="M4 11.5A3.5 3.5 0 0 1 7.5 8h9.3c.9 0 1.8.4 2.4 1l2.6 2.6h18.7A3.5 3.5 0 0 1 44 15.1V36H4z" fill="' + U('a') + '"/><path d="M4 18A3.5 3.5 0 0 1 7.5 14.5h33A3.5 3.5 0 0 1 44 18v19.5a3.5 3.5 0 0 1-3.5 3.5h-33A3.5 3.5 0 0 1 4 37.5z" fill="' + U('b') + '"/>' +
    '<path d="' + NS.gearPath(24, 28.5, 8.6, 6.6, 8, 10, 15) + '" fill="#5b6876" stroke="#5b6876" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="28.5" r="3" fill="#ffd96a"/>'];

  /* ---------- 渲染 ---------- */
  let seq = 0;
  NS.svgIcon = function (def, size) {
    const p = 'w11i' + (++seq).toString(36) + '_', sm = size <= 20 && def[3];
    const defs = sm ? def[2] : def[0], body = sm ? def[3] : def[1];
    return '<svg class="w11-ic" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true"><defs>' + defs.replace(/\$/g, p) + '</defs>' + body.replace(/\$/g, p) + '</svg>';
  };
  NS.icon = function (name, size) {
    size = size || 32;
    if (name && name.indexOf('store:') === 0) {
      const id = name.slice(6);
      return OSSim.storeApps && OSSim.storeApps.get(id) ? OSSim.storeApps.icon(id, { size, style: 'win' }).replace('<svg ', '<svg class="w11-ic" ') : '';
    }
    if (name && name[0] === '<') return name;
    if (name && name.indexOf('app:') === 0) {   // 应用自己的图标（lib/files.js iconOf：快捷方式指向 Office 等带 iconHtml 的应用）
      const d = NS.apps && NS.apps[name.slice(4)];
      if (d) return d.iconHtml ? d.iconHtml(size) : NS.icon(d.icon, size);
    }
    const def = A[name] || (NS.FILE_ICONS && NS.FILE_ICONS[name]) || (NS.FILE_ICONS && NS.FILE_ICONS.file);
    return def ? NS.svgIcon(def, size) : '';
  };
})();
