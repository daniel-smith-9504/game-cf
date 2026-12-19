/* ===========================================================
   Win10 · 主要应用图标（自绘，48×48，按 Win10 1903+ / 2020 Fluent 图标的造型和配色重画，不含厂商图标文件）
   文件资源管理器 = 黄色文件夹 + 横贯的蓝色条；Edge = 蓝绿"浪花 e"（上面青绿浪头、左侧蓝色、右下深蓝唇，中间留出 e 的开口）；
   Store = 浅色购物袋 + 四色方块；设置 = 跟随主题的线条齿轮（currentColor）；其余为 2020 版 Fluent 彩色图标风格。
   其它小应用 / 控制面板项在 icons-misc.js
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const D = NS.defIcon, lg = NS.lg, rg = NS.rg, F = NS.fill;

  function gearPath(cx, cy, R, r0, n) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n * 0.62, a2 = a0 + Math.PI / n, a3 = a2 + Math.PI / n * 0.38;
      const P = (a, rr) => (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2);
      d += (i ? 'L' : 'M') + P(a0, R) + 'L' + P(a1, R) + 'L' + P(a1 + 0.1, r0) + 'L' + P(a3 - 0.1, r0) + 'L' + P(a3, R);
    }
    return d + 'Z';
  }
  NS.gearPath = gearPath;

  /* ---------- 文件资源管理器 ---------- */
  D('explorer', u => '<defs>' + lg(u('b'), 0, 0, 0, 1, [[0, '#eaa83f'], [1, '#d6922a']]) + lg(u('f'), 0, 0, 0, 1, [[0, '#ffda72'], [1, '#f7c13f']]) +
    lg(u('s'), 0, 0, 0, 1, [[0, '#45a6ee'], [1, '#1671cc']]) + '</defs>' +
    '<path d="M4 10A1.8 1.8 0 0 1 5.8 8.2h11.6l3 3.2H42.2A1.8 1.8 0 0 1 44 13.2V38a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="' + F(u('b')) + '"/>' +
    '<path d="M4 15.8h40V38a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="' + F(u('f')) + '"/><path d="M4 16.3h40" stroke="#ffeaa8"/>' +
    '<rect x="4" y="24.4" width="40" height="7" fill="' + F(u('s')) + '"/><path d="M4 24.9h40" stroke="#7cc4f6" stroke-width="1"/><path d="M4 31.6h40" stroke="#0d5aa8" stroke-width=".8" opacity=".6"/>');

  /* ---------- Microsoft Edge（Chromium）---------- */
  D('edge', u => '<defs>' +
    lg(u('l'), 13, 26, 44, 42, [[0, '#0b4f9c'], [0.55, '#0c59a4'], [1, '#1e6fc0']], true) +
    lg(u('m'), 26, 10, 10, 42, [[0, '#22a6e8'], [0.5, '#1385da'], [1, '#0a62bd']], true) +
    lg(u('g'), 6, 30, 42, 9, [[0, '#35c1f1'], [0.45, '#2fc2df'], [0.78, '#3dcf93'], [1, '#64e570']], true) +
    rg(u('sh'), 31, 31, 9, [[0, '#0a3f7e', 0.45], [1, '#0a3f7e', 0]], true) + '</defs>' +
    '<path d="M44.4 34.8C41.8 36.8 38.6 37.8 35.2 37.8 27 37.8 19.8 31.8 19.8 25.6c0-2.8 1.2-5.2 2.8-6.4-7 .8-10.8 6.6-10.8 12.2 0 9 7.8 13.8 15.4 13.8 7.2 0 14-4.2 17.7-9.5.2-.5-.1-1.1-.5-.9z" fill="' + F(u('l')) + '"/>' +
    '<path d="M24.6 45.2C13.6 44.6 3 35.6 3.2 23.6 3.6 15.6 10 9 17 9c8.4 0 14.2 6 13.4 14.8-.6-3.4-3.2-5.6-6.6-5.6-6.8 0-12 6.2-12 13 0 7.2 4.8 12.4 12.8 14z" fill="' + F(u('m')) + '"/>' +
    '<path d="M35.2 37.8c-3.6 0-7-1.2-9.8-3.2 2.4 1.2 6.6 1.6 9.4.6z" fill="' + F(u('sh')) + '"/>' +
    '<path d="M3.2 23.6C3.6 12.2 12.8 3 24.2 3 35.8 3 45 12.2 45 22.6c0 4-1.4 7-3.8 8.6-2 1.3-4.4 1.8-6.2 1.8-2.6 0-5-.7-6.1-1.8-.7-.7-.8-1.6-.2-2.4 1.1-1.4 1.7-3.2 1.7-5 0-7.2-6.6-12.2-14.4-12.2-6.4 0-12 4.8-12.8 12z" fill="' + F(u('g')) + '"/>');

  /* ---------- Microsoft Store ---------- */
  D('store', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#fafafa'], [1, '#dedede']]) + lg(u('t'), 0, 0, 0, 1, [[0, '#e9e9e9'], [1, '#d2d2d2']]) + '</defs>' +
    '<path d="M16.6 15.5v-3.2a7.4 7.4 0 0 1 14.8 0v3.2" fill="none" stroke="#4f4f4f" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M6.5 15h35l-1.6 25.4a2.4 2.4 0 0 1-2.4 2.2H10.5a2.4 2.4 0 0 1-2.4-2.2z" fill="' + F(u('a')) + '" stroke="#b4b4b4" stroke-width=".8"/>' +
    '<path d="M6.5 15h35l-.2 3.2H6.7z" fill="' + F(u('t')) + '"/>' +
    '<rect x="16.4" y="21.6" width="7.2" height="7.2" fill="#f25022"/><rect x="24.4" y="21.6" width="7.2" height="7.2" fill="#7fba00"/>' +
    '<rect x="16.4" y="29.6" width="7.2" height="7.2" fill="#00a4ef"/><rect x="24.4" y="29.6" width="7.2" height="7.2" fill="#ffb900"/>');

  /* ---------- 设置：线条齿轮，跟随主题色（Win10 20H2 起开始菜单/任务栏里就是这样） ---------- */
  D('settings', u => '<path d="' + gearPath(24, 24, 19.5, 15.4, 8) + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="24" r="6.4" fill="none" stroke="currentColor" stroke-width="2.6"/>');

  /* ---------- 计算器（2020 Fluent：深灰机身、浅色显示屏、蓝色等号键）---------- */
  D('calc', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#5b5b5b'], [1, '#2f2f2f']]) + lg(u('d'), 0, 0, 0, 1, [[0, '#f2f2f2'], [1, '#d4d4d4']]) + '</defs>' +
    '<rect x="9" y="4" width="30" height="40" rx="3.2" fill="' + F(u('a')) + '"/><rect x="12" y="7.4" width="24" height="8.6" rx="1.4" fill="' + F(u('d')) + '"/>' +
    '<path d="M28.5 13.2h4.6" stroke="#4a4a4a" stroke-width="1.4"/>' +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => (c === 3 && r >= 2) ? '' : '<rect x="' + (12 + c * 6.2).toFixed(1) + '" y="' + (19 + r * 6.1).toFixed(1) + '" width="5" height="4.7" rx=".9" fill="' + (c === 3 ? '#9a9a9a' : '#d9d9d9') + '"/>').join('')).join('') +
    '<rect x="30.6" y="31.2" width="5" height="10.8" rx=".9" fill="#1a86e0"/>');

  /* ---------- 记事本（经典 Win32：蓝色封皮 + 线圈 + 横线纸）---------- */
  D('notepad', u => '<defs>' + lg(u('p'), 0, 0, 0, 1, [[0, '#ffffff'], [1, '#eef1f4']]) + lg(u('c'), 0, 0, 0, 1, [[0, '#6fbcf2'], [1, '#2a86d6']]) + '</defs>' +
    '<rect x="9.5" y="7" width="29" height="37" rx="1.2" fill="' + F(u('p')) + '" stroke="#a9b2bc" stroke-width=".8"/>' +
    '<rect x="9.5" y="7" width="29" height="7.4" rx="1.2" fill="' + F(u('c')) + '"/><path d="M9.5 14.4h29" stroke="#1a6cb8" stroke-width=".8"/>' +
    [13, 17, 21, 25, 29, 33].map(x => '<rect x="' + (x + 0.6) + '" y="4" width="1.6" height="5.6" rx=".8" fill="#4d4d4d"/>').join('') +
    [19.5, 23.5, 27.5, 31.5, 35.5, 39.5].map(y => '<path d="M13 ' + y + 'h22" stroke="#9cc6ea" stroke-width="1"/>').join('') + '<path d="M15.5 15v29" stroke="#f1a3a3" stroke-width=".7"/>');

  /* ---------- 画图（经典调色板 + 画笔）---------- */
  D('paint', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#fcebcc'], [1, '#e7c38b']]) + lg(u('h'), 0, 0, 1, 1, [[0, '#c9894a'], [1, '#8a5527']]) + '</defs>' +
    '<path d="M24 6C12.4 6 4.4 14 5 24c.4 8.6 7.6 16.5 16.4 16.8 4 .1 4.8-2.6 3.6-5-1.3-2.6.6-5 3.6-4.8h5.6C39.8 31 43.6 27 43 21 42 12.5 34.4 6 24 6z" fill="' + F(u('a')) + '" stroke="#bf955a" stroke-width=".8"/>' +
    '<circle cx="14.5" cy="21" r="3.3" fill="#e81123"/><circle cx="20.8" cy="13.6" r="3.3" fill="#ffb900"/><circle cx="30.4" cy="13.2" r="3.3" fill="#16c60c"/><circle cx="36.6" cy="21.2" r="3.3" fill="#0078d7"/><circle cx="15.6" cy="30.2" r="3.3" fill="#881798"/>' +
    '<path d="M41.5 28.5L29 41" stroke="' + F(u('h')) + '" stroke-width="3.2" stroke-linecap="round"/><path d="M29.4 40.6l-3.4 3.6 1-4.6z" fill="#3a3a3a"/><path d="M30.6 37.6l2.6 2.6" stroke="#b0b0b0" stroke-width="2"/>');

  /* ---------- 照片（2020 Fluent：蓝天 + 深蓝山峰 + 太阳）---------- */
  D('photos', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#62d3ff'], [1, '#1683df']]) + lg(u('m'), 0, 0, 0, 1, [[0, '#1061b8'], [1, '#0a4a93']]) + '</defs>' +
    '<clipPath id="' + u('c') + '"><rect x="5" y="8" width="38" height="32" rx="3.4"/></clipPath>' +
    '<rect x="5" y="8" width="38" height="32" rx="3.4" fill="' + F(u('a')) + '"/><g clip-path="url(#' + u('c') + ')">' +
    '<path d="M25 40l8-8.4a2 2 0 0 1 2.9 0L45 41z" fill="#0d57a6"/><path d="M3 40l14.1-14.6a2 2 0 0 1 2.9 0L35 41z" fill="' + F(u('m')) + '"/></g>' +
    '<circle cx="33.6" cy="16.6" r="3.6" fill="#fff"/>');

  /* ---------- 日历 / 邮件（2020 Fluent）---------- */
  D('calendar', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#2a8ee6'], [1, '#0d62b8']]) + '</defs>' +
    '<rect x="6" y="8" width="36" height="34" rx="3.2" fill="#fff" stroke="#c4cbd3" stroke-width=".8"/><path d="M6 11.2A3.2 3.2 0 0 1 9.2 8h29.6A3.2 3.2 0 0 1 42 11.2V17H6z" fill="' + F(u('a')) + '"/>' +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => '<rect x="' + (10 + c * 6) + '" y="' + (20.5 + r * 5) + '" width="4" height="3.2" rx=".4" fill="' + (r === 1 && c === 2 ? '#0d62b8' : '#bcd6ef') + '"/>').join('')).join(''));
  D('mail', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#1b8fe6'], [1, '#0a5fb8']]) + lg(u('f'), 0, 0, 0, 1, [[0, '#3db2f5'], [1, '#1683df']]) + '</defs>' +
    '<rect x="4" y="10" width="40" height="29" rx="3" fill="' + F(u('a')) + '"/><path d="M8 13.5h32v14H8z" fill="#fff"/><path d="M12 18h18M12 22h14" stroke="#9cc6ea" stroke-width="1.4"/>' +
    '<path d="M4 18.4L24 30l20-11.6V36a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="' + F(u('f')) + '"/><path d="M4 36.5l15-11M44 36.5l-15-11" stroke="#0a5fb8" stroke-width="1" opacity=".5"/>');

  /* ---------- 闹钟和时钟 ---------- */
  D('clock', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#2a9df4'], [1, '#0a5fb4']]) + '</defs>' +
    '<path d="M7.5 13.2l6-6M40.5 13.2l-6-6" stroke="#0a5fb4" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="24" cy="26" r="16.5" fill="' + F(u('a')) + '"/><circle cx="24" cy="26" r="13.2" fill="#fff"/>' +
    [0, 3, 6, 9].map(i => { const a = i * Math.PI / 6; return '<circle cx="' + (24 + 10.6 * Math.sin(a)).toFixed(2) + '" cy="' + (26 - 10.6 * Math.cos(a)).toFixed(2) + '" r=".9" fill="#7a7a7a"/>'; }).join('') +
    '<path d="M24 17.2v9.2l6.2 3.8" stroke="#1f1f1f" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M15 42l-2.5 3M33 42l2.5 3" stroke="#0a5fb4" stroke-width="2.6" stroke-linecap="round"/>');

  /* ---------- 任务管理器 / 命令提示符 / PowerShell / 控制面板 / 虚拟机 ---------- */
  D('taskmgr', u => '<defs>' + lg(u('a'), 0, 0, 0, 1, [[0, '#f0f0f0'], [1, '#c9c9c9']]) + '</defs>' +
    '<rect x="4.5" y="7" width="39" height="30" rx="1.6" fill="' + F(u('a')) + '" stroke="#8e8e8e" stroke-width=".8"/><rect x="7.5" y="10" width="33" height="24" fill="#0e2a17"/>' +
    '<path d="M7.5 18h33M7.5 26h33M18.5 10v24M29.5 10v24" stroke="#1e5a30" stroke-width=".6"/>' +
    '<path d="M7.5 29l5-4.2 4 2 5-9 5 7 4-3.2 4 2.2 6-7" stroke="#40e05e" stroke-width="1.8" fill="none" stroke-linejoin="round"/><path d="M18.5 37h11l1.8 4.6H16.7z" fill="#8a8a8a"/>');
  D('cmd', u => '<rect x="4" y="8" width="40" height="32" rx="1.2" fill="#0c0c0c" stroke="#7a7a7a" stroke-width=".8"/><path d="M4.4 9.2A1 1 0 0 1 5.4 8.4h37.2a1 1 0 0 1 1 .8v4.4H4.4z" fill="#d6d6d6"/>' +
    '<text x="7.6" y="25.6" font-family="Consolas,\'Courier New\',monospace" font-size="8.6" font-weight="700" fill="#d8d8d8">C:\\&gt;</text><rect x="30" y="23.6" width="6" height="1.8" fill="#d8d8d8"/>');
  D('powershell', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#2c6bc0'], [0.5, '#123f7d'], [1, '#012456']]) + '</defs>' +
    '<path d="M10.6 8.5h32.2a1.4 1.4 0 0 1 1.4 1.7L39 38a2 2 0 0 1-2 1.5H5.2a1.4 1.4 0 0 1-1.4-1.7L9 10a2 2 0 0 1 1.6-1.5z" fill="' + F(u('a')) + '"/>' +
    '<path d="M14.4 16.4l9 7.2-11.2 8" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M23.6 31.8h9.6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>');
  D('control', u => '<defs>' + lg(u('scr'), 0, 0, 1, 1, [[0, '#7fd6ff'], [0.45, '#2c98ec'], [1, '#0f6ccb']]) + '</defs>' +'<rect x="4.5" y="6" width="39" height="28" rx="1.2" fill="#262626"/><rect x="5.9" y="7.4" width="36.2" height="25.2" fill="' + F(u('scr')) + '"/>' +
    '<rect x="11" y="21" width="4.4" height="8" fill="#ffb900"/><rect x="17.4" y="15" width="4.4" height="14" fill="#7fba00"/><rect x="23.8" y="18.4" width="4.4" height="10.6" fill="#f25022"/>' +
    '<circle cx="35" cy="17.4" r="4.6" fill="#fff"/><path d="M35 17.4V12.8a4.6 4.6 0 0 1 4.6 4.6z" fill="#0f78d4"/><path d="M20.4 34h7.2l1.1 4.3h-9.4z" fill="#a8a8a8"/><rect x="14" y="38.3" width="20" height="2.4" rx="1.2" fill="#a9a9a9"/>');
  D('hyperv', u => '<defs>' + lg(u('a'), 0, 0, 1, 1, [[0, '#62c0f6'], [1, '#0c5fb0']]) + '</defs>' +
    '<rect x="4" y="13" width="29" height="21" rx="1.4" fill="#2b2b2b"/><rect x="5.6" y="14.6" width="25.8" height="17.8" fill="' + F(u('a')) + '"/>' +
    '<rect x="15" y="6" width="29" height="21" rx="1.4" fill="#3a3a3a"/><rect x="16.6" y="7.6" width="25.8" height="17.8" fill="' + F(u('a')) + '"/>' +
    '<path transform="translate(23.4 10.6) scale(.137)" fill="#fff" d="' + NS.logoPath() + '"/><path d="M14 34h9l1.6 5H12.4z" fill="#8a8a8a"/><rect x="9" y="39" width="19" height="2.2" rx="1.1" fill="#9a9a9a"/>');
})();
