/* ===========================================================
   Win10 · 其它小应用 / 控制面板项图标（自绘，48×48；从 icons-apps.js 原样移过来）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const D = NS.defIcon, lg = NS.lg, rg = NS.rg;
  const sh = '<ellipse cx="24" cy="44.5" rx="16" ry="1.6" fill="#000" opacity=".12"/>';
  const gearPath = NS.gearPath;
  D('snip', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#2fb4f0'], [1, '#0a62b8']]) + '</defs>' + sh +
    '<rect x="6" y="8" width="36" height="28" rx="2" fill="url(#' + u('a') + ')"/>' +
    '<rect x="11" y="13" width="26" height="18" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2.2"/>' +
    '<path d="M27 24l11 17M38 24L27 41" stroke="#fff" stroke-width="2"/><circle cx="25.5" cy="42" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="39.5" cy="42" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>');
  D('weather', u => '<defs>' + rg(u('a'), 0.5, 0.5, 0.5, [[0, '#ffe066'], [1, '#ffaa00']]) + lg(u('b'), 0, 0, 0, 1, [[0, '#ffffff'], [1, '#d6e6f5']]) + '</defs>' + sh +
    '<circle cx="19" cy="17" r="10" fill="url(#' + u('a') + ')"/>' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return '<path d="M' + (19 + 13 * Math.cos(a)).toFixed(1) + ' ' + (17 + 13 * Math.sin(a)).toFixed(1) + 'L' + (19 + 16 * Math.cos(a)).toFixed(1) + ' ' + (17 + 16 * Math.sin(a)).toFixed(1) + '" stroke="#ffb900" stroke-width="2.2" stroke-linecap="round"/>'; }).join('') +
    '<path d="M14 40a7 7 0 0 1-.6-14 9.5 9.5 0 0 1 18.3-2.2A7.6 7.6 0 1 1 36 40z" fill="url(#' + u('b') + ')" stroke="#a9c4de" stroke-width=".8"/>');
  D('run', u => sh + '<rect x="5" y="9" width="38" height="30" rx="2" fill="#fff" stroke="#a0a0a0" stroke-width=".8"/><rect x="5" y="9" width="38" height="6" fill="#0f78d4"/>' +
    '<rect x="10" y="22" width="22" height="6" fill="#fff" stroke="#7a7a7a" stroke-width=".8"/><path d="M34 25h6M37 22l3 3-3 3" stroke="#0f78d4" stroke-width="2" fill="none"/>');
  D('winlogo', u => '<path transform="translate(6 6) scale(.409)" fill="#0f78d4" d="' + NS.logoPath() + '"/>');
  D('winver', u => '<rect x="4" y="4" width="40" height="40" rx="3" fill="#0f78d4"/><path transform="translate(12 12) scale(.2727)" fill="#fff" d="' + NS.logoPath() + '"/>');
  D('vm', u => NS.ICONS.hyperv(u));
  D('search', u => '<circle cx="21" cy="20" r="11" fill="none" stroke="#0f78d4" stroke-width="3.4"/><path d="M13 28L5 37" stroke="#0f78d4" stroke-width="4" stroke-linecap="round"/>');
  D('help', u => '<circle cx="24" cy="24" r="19" fill="#0f78d4"/><path d="M18 18.5a6 6 0 1 1 8.6 5.4c-1.6.8-2.6 1.9-2.6 3.8v1.3" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="24" cy="35" r="2.2" fill="#fff"/>');
  D('security', u => '<path d="M24 4l16 6v12c0 10-7 17-16 21C15 39 8 32 8 22V10z" fill="#0f78d4"/><path d="M24 4v39C15 39 8 32 8 22V10z" fill="#3aa0f0"/><path d="M17 23l5 5 9-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  D('printer', u => '<rect x="12" y="6" width="24" height="12" fill="#fff" stroke="#8a8a8a"/><rect x="5" y="17" width="38" height="16" rx="2" fill="#5a5a5a"/><rect x="12" y="28" width="24" height="14" fill="#fff" stroke="#8a8a8a"/><path d="M16 33h16M16 37h12" stroke="#bbb"/><circle cx="37" cy="22" r="1.5" fill="#3ce35a"/>');
  D('fonts', u => '<rect x="6" y="5" width="36" height="38" rx="2" fill="#fff" stroke="#a0a0a0" stroke-width=".8"/><text x="24" y="33" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#0f78d4">Aa</text>');
  D('sound', u => '<path d="M8 18h7l10-9v30l-10-9H8z" fill="#5a5a5a"/><path d="M30 17a9 9 0 0 1 0 14M34 12a15 15 0 0 1 0 24" stroke="#0f78d4" stroke-width="3" fill="none" stroke-linecap="round"/>');
  D('poweropt', u => '<rect x="5" y="14" width="34" height="20" rx="3" fill="#fff" stroke="#6a6a6a" stroke-width="1.5"/><rect x="39" y="20" width="4" height="8" rx="1" fill="#6a6a6a"/><rect x="8" y="17" width="20" height="14" fill="#3ce35a"/><path d="M23 15l-6 10h5l-2 8 7-11h-5z" fill="#ffb900" stroke="#8a5a00" stroke-width=".6"/>');
  D('users-cp', u => '<circle cx="18" cy="17" r="7" fill="#0f78d4"/><path d="M6 38a12 12 0 0 1 24 0z" fill="#0f78d4"/><circle cx="32" cy="19" r="6" fill="#3aa0f0"/><path d="M24 38a10 10 0 0 1 18 0z" fill="#3aa0f0"/>');
  D('region', u => '<circle cx="22" cy="24" r="16" fill="#3aa0f0"/><path d="M14 14c4 2 3 6 7 7s3 6 0 8M28 10c-2 4 2 6 6 6M30 30c2-2 6-2 7 1" stroke="#7fba00" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="35" cy="34" r="9" fill="#fff" stroke="#6a6a6a"/><path d="M35 28v6l4 2" stroke="#333" stroke-width="1.6" fill="none"/>');
  D('ease', u => '<circle cx="24" cy="24" r="19" fill="#0f78d4"/><circle cx="24" cy="13" r="3" fill="#fff"/><path d="M12 19l12 2.5L36 19M24 21.5v8l-5 10M24 29.5l5 10" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  D('devices-cp', u => '<rect x="4" y="9" width="28" height="20" rx="2" fill="#3a3a3a"/><rect x="6.5" y="11.5" width="23" height="15" fill="#4cb2f5"/><path d="M12 29h12l2 5H10z" fill="#6a6a6a"/><rect x="30" y="18" width="14" height="22" rx="2" fill="#5a5a5a"/><circle cx="37" cy="34" r="2.5" fill="#bbb"/><rect x="33" y="21" width="8" height="2" fill="#bbb"/>');
  D('appwiz', u => '<rect x="6" y="10" width="36" height="28" rx="2" fill="#e6e6e6" stroke="#9a9a9a"/><rect x="10" y="15" width="12" height="9" fill="#0f78d4"/><rect x="26" y="15" width="12" height="9" fill="#7fba00"/><rect x="10" y="27" width="12" height="7" fill="#ffb900"/><rect x="26" y="27" width="12" height="7" fill="#f25022"/>');
  D('folderopt', u => NS.ICONS.explorer(u) + '<path transform="translate(24 24) scale(.5)" d="' + gearPath(24, 24, 19, 14.5, 8) + '" fill="#5a5a5a"/><circle cx="36" cy="36" r="3" fill="#fff"/>');
  D('sysicon', u => '<rect x="5" y="7" width="38" height="28" rx="2" fill="#3a3a3a"/><rect x="8" y="10" width="32" height="22" fill="#0f78d4"/><path transform="translate(17 13) scale(.17)" fill="#fff" d="' + NS.logoPath() + '"/><path d="M18 35h12l2 6H16z" fill="#6a6a6a"/>');
  D('network-cp', u => '<circle cx="24" cy="24" r="18" fill="#3aa0f0"/><ellipse cx="24" cy="24" rx="8" ry="18" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M6 24h36M9 15h30M9 33h30" stroke="#fff" stroke-width="1.6"/>');
})();
