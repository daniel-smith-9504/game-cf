/* ===========================================================
   OSSim · 共享系统标志 —— shared/art/oslogos.js
   10 个系统的原创简化标志（SVG 字符串，64×64 视框；不用任何厂商素材文件）
   OSSim.art.osLogo(id, size, cls?) → '<svg ...>'（每次调用渐变 id 都不同，可在同一页面重复使用）
   来源：从 shells/win11/apps/vmkit.js 的标志图复制而来；以后虚拟机应用可改用本模块
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  const ART = OSSim.art = OSSim.art || {};
  if (ART.osLogo) return;
  let uid = 0;
  function flagWave(p) {
    // 四块带波浪的窗格（XP / Win7 风格）
    const pane = (x0, y0, x1, y1, a, b) => '<path d="M' + x0 + ' ' + y0 + 'Q' + ((x0 + x1) / 2) + ' ' + (y0 - 4) + ' ' + x1 + ' ' + y0 + 'L' + (x1 - 1.5) + ' ' + y1 + 'Q' + ((x0 + x1) / 2 - 1) + ' ' + (y1 - 4) + ' ' + (x0 - 1.5) + ' ' + y1 + 'Z" fill="url(#' + p + a + ')"/>';
    const lg = (id, c1, c2) => '<linearGradient id="' + p + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>';
    return '<defs>' + lg('r', '#ff7a45', '#d8340f') + lg('g', '#9be04a', '#3f9a12') + lg('b', '#5ab2ff', '#1462c8') + lg('y', '#ffe066', '#f2a40c') + '</defs>' +
      pane(13, 17, 31, 32, 'r') + pane(34, 15, 52, 30, 'g') + pane(11.5, 35, 29.5, 50, 'b') + pane(32.5, 33, 50.5, 48, 'y');
  }
  const LOGO = {
    xp: p => flagWave(p),
    win7: p => '<defs><radialGradient id="' + p + 'o" cx=".5" cy=".85" r=".8"><stop offset="0" stop-color="#53b9ff"/><stop offset=".55" stop-color="#0d4f9a"/><stop offset="1" stop-color="#06274f"/></radialGradient>' +
      '<linearGradient id="' + p + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<circle cx="32" cy="32" r="30" fill="#031529"/><circle cx="32" cy="32" r="28.5" fill="url(#' + p + 'o)"/>' +
      '<g transform="translate(9.5 9.5) scale(.7)">' + flagWave(p + 'f') + '</g>' +
      '<path d="M8 27Q9 7 32 6Q55 7 56 27Q45 21 32 21Q19 21 8 27Z" fill="url(#' + p + 'h)"/>',
    win10: () => '<g fill="#0078d4"><path d="M8 14.5L28.5 11.6V30.6H8Z"/><path d="M31.5 11.2L56 7.7V30.6H31.5Z"/><path d="M8 33.4H28.5V52.4L8 49.5Z"/><path d="M31.5 33.4H56V56.3L31.5 52.8Z"/></g>',
    win11: p => '<defs><linearGradient id="' + p + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ccbff"/><stop offset="1" stop-color="#0a5fd6"/></linearGradient></defs>' +
      '<g fill="url(#' + p + 'a)"><rect x="9" y="9" width="21.5" height="21.5" rx="1.5"/><rect x="33.5" y="9" width="21.5" height="21.5" rx="1.5"/><rect x="9" y="33.5" width="21.5" height="21.5" rx="1.5"/><rect x="33.5" y="33.5" width="21.5" height="21.5" rx="1.5"/></g>',
    ubuntu: () => '<circle cx="32" cy="32" r="28" fill="#e95420"/><circle cx="32" cy="32" r="12.5" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="20.2 6" transform="rotate(-22 32 32)"/>' +
      [-90, 30, 150].map(a => { const r = a * Math.PI / 180; return '<circle cx="' + (32 + Math.cos(r) * 19).toFixed(2) + '" cy="' + (32 + Math.sin(r) * 19).toFixed(2) + '" r="5.6" fill="#fff" stroke="#e95420" stroke-width="2.2"/>'; }).join(''),
    chromeos: () => {
      const C = 32, R = 27, pt = a => { const r = a * Math.PI / 180; return (C + Math.cos(r) * R).toFixed(2) + ' ' + (C + Math.sin(r) * R).toFixed(2); };
      const sec = (a0, a1, col) => '<path d="M32 32L' + pt(a0) + 'A27 27 0 0 1 ' + pt(a1) + 'Z" fill="' + col + '"/>';
      return sec(-150, -30, '#db4437') + sec(-30, 90, '#f4b400') + sec(90, 210, '#0f9d58') + '<circle cx="32" cy="32" r="12.5" fill="#fff"/><circle cx="32" cy="32" r="9.8" fill="#4285f4"/>';
    },
    macos: p => '<defs><linearGradient id="' + p + 'm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9aa2"/><stop offset="1" stop-color="#3a3a40"/></linearGradient></defs>' +
      '<path d="M32 22.5C27 19 14.5 19 13.5 33C12.6 45.5 20.5 56.5 26.3 56.5C29 56.5 30 55 32 55S35 56.5 37.7 56.5C43.5 56.5 49.6 47.4 51 41.6C46.4 39.6 43.6 35.6 44 30.6C44.4 26.6 46.8 24 49.4 22.4C46.4 18.6 41.3 18 38.4 19.2C35.8 20.3 34 21.8 32 22.5Z" fill="url(#' + p + 'm)"/>' +
      '<path d="M32.4 18.4C32 13.4 35.6 8.8 40.8 8.3C41.2 13.4 37.6 17.9 32.4 18.4Z" fill="url(#' + p + 'm)"/>',
    ios: p => '<defs><linearGradient id="' + p + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ac8fa"/><stop offset=".55" stop-color="#5e5ce6"/><stop offset="1" stop-color="#bf5af2"/></linearGradient></defs>' +
      '<rect x="18" y="5" width="28" height="54" rx="7" fill="#1c1c1e"/><rect x="20.2" y="7.2" width="23.6" height="49.6" rx="5" fill="url(#' + p + 's)"/><rect x="28" y="9.3" width="8" height="2.6" rx="1.3" fill="#1c1c1e"/>' +
      [[23, 16], [29, 16], [35, 16], [23, 22], [29, 22], [35, 22]].map((c, i) => '<rect x="' + c[0] + '" y="' + c[1] + '" width="4.4" height="4.4" rx="1.2" fill="#fff" opacity="' + (0.92 - i * 0.06) + '"/>').join('') +
      '<rect x="22.4" y="49" width="19.2" height="5.4" rx="2.2" fill="#fff" opacity=".35"/>',
    ipados: p => '<defs><linearGradient id="' + p + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9f0a"/><stop offset=".5" stop-color="#ff375f"/><stop offset="1" stop-color="#5e5ce6"/></linearGradient></defs>' +
      '<rect x="5" y="12" width="54" height="40" rx="5" fill="#1c1c1e"/><rect x="7.6" y="14.6" width="48.8" height="34.8" rx="2.8" fill="url(#' + p + 's)"/>' +
      [[13, 20], [21, 20], [29, 20], [37, 20], [45, 20], [13, 28], [21, 28], [29, 28]].map((c, i) => '<rect x="' + c[0] + '" y="' + c[1] + '" width="5.4" height="5.4" rx="1.4" fill="#fff" opacity="' + (0.92 - i * 0.05) + '"/>').join('') +
      '<rect x="16" y="41.5" width="32" height="5.2" rx="2.2" fill="#fff" opacity=".35"/>',
    android: () => '<g stroke="#3ddc84" stroke-width="3" stroke-linecap="round"><path d="M21.5 23.5L16 14.5"/><path d="M42.5 23.5L48 14.5"/></g>' +
      '<path d="M9 45A23 22 0 0 1 55 45Z" fill="#3ddc84"/><circle cx="22.5" cy="35.5" r="2.6" fill="#0d3b25"/><circle cx="41.5" cy="35.5" r="2.6" fill="#0d3b25"/>'
  };
  ART.osLogo = function (id, size, cls) {
    const s = size || 48, p = 'osl' + (++uid) + '_';
    const body = (LOGO[id] || (() => '<rect x="8" y="12" width="48" height="34" rx="3" fill="#5a6270"/><rect x="12" y="16" width="40" height="26" fill="#9fb4d0"/><rect x="24" y="48" width="16" height="4" fill="#5a6270"/>'))(p);
    return '<svg class="' + (cls || 'ossim-oslogo') + '" xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 64 64" aria-hidden="true">' + body + '</svg>';
  };
  ART.osLogoIds = Object.keys(LOGO);
})();
