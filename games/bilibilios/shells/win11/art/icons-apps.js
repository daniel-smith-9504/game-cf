/* ===========================================================
   Win11 · 彩色应用图标（自绘 SVG，Fluent 风格：圆角、柔和渐变、轻微立体感；48×48 视框）
   按原版的造型与配色还原，但全部是手写路径，没有拷贝任何厂商图标文件
   定义格式：[defs, body, 小号defs?, 小号body?] —— ≤20px 时若有小号版本就用小号（细节更少、线条更粗，16px 不糊）
   NS.icon(name, size=32) → <svg>（见 icons-apps2.js；每次调用生成唯一的渐变 id）
   模板里的 "$" 会被替换成唯一前缀；Edge/商店/其它应用见 icons-apps2.js，文件/文件夹见 icons-files.js
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const stops = st => st.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('');
  const LG = (id, x1, y1, x2, y2, st) => '<linearGradient id="$' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(st) + '</linearGradient>';
  const LGU = (id, x1, y1, x2, y2, st) => '<linearGradient id="$' + id + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(st) + '</linearGradient>';
  const RG = (id, cx, cy, r, st) => '<radialGradient id="$' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops(st) + '</radialGradient>';
  const U = id => 'url(#$' + id + ')';
  NS.SVGH = { LG, LGU, RG, U, stops };
  /* Windows 徽标：四个带小圆角的方块（x,y 左上角，s 总边长） */
  const LOGO = (x, y, s, fill) => {
    const g = s * 0.054, q = (s - g) / 2, r = Math.max(0.4, s * 0.04);
    return '<g fill="' + fill + '">' + [[0, 0], [1, 0], [0, 1], [1, 1]].map(p => '<rect x="' + (x + p[0] * (q + g)).toFixed(2) + '" y="' + (y + p[1] * (q + g)).toFixed(2) + '" width="' + q.toFixed(2) + '" height="' + q.toFixed(2) + '" rx="' + r.toFixed(2) + '"/>').join('') + '</g>';
  };
  NS.LOGO_PATH = LOGO;
  /* 齿轮路径：n 个齿，R 齿顶半径，r 齿根半径，tw/rw 齿顶/齿根半角（度） */
  function gear(cx, cy, R, r, n, tw, rw) {
    const P = (rad, deg) => { const a = (deg - 90) * Math.PI / 180; return (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2); };
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = i * 360 / n;
      d += (i ? 'L' : 'M') + P(r, a - rw) + 'L' + P(R, a - tw) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(R, a + tw) + 'L' + P(r, a + rw) + 'A' + r + ' ' + r + ' 0 0 1 ' + P(r, a + 360 / n - rw);
    }
    return d + 'Z';
  }
  NS.gearPath = gear;

  const A = {};
  /* 开始按钮 / Windows 徽标：整块共用一条从左上青蓝到右下深蓝的渐变 */
  A.winlogo = [LGU('a', 5, 5, 43, 43, [[0, '#45c8fc'], [0.45, '#1b93ea'], [1, '#0a5bc6']]), LOGO(5, 5, 38, U('a'))];
  A.winver = A.winlogo;
  /* 文件资源管理器：琥珀色后片 + 黄色前片 + 底部蓝色托条 */
  A.explorer = [LG('b', 0, 0, 0, 1, [[0, '#f4b43a'], [1, '#e08f00']]) + LG('f', 0, 0, 0, 1, [[0, '#ffdb6e'], [1, '#ffc02b']]) +
    LG('t', 0, 0, 0, 1, [[0, '#1c8ff0'], [1, '#0a52b5']]) + LG('h', 0, 0, 0, 1, [[0, '#6cc8ff'], [1, '#2e95ee']]),
    '<path d="M4 11.5A3.5 3.5 0 0 1 7.5 8h9.3c.9 0 1.8.4 2.4 1l2.6 2.6h18.7A3.5 3.5 0 0 1 44 15.1V30H4z" fill="' + U('b') + '"/>' +
    '<path d="M4 18A3.5 3.5 0 0 1 7.5 14.5h33A3.5 3.5 0 0 1 44 18v12H4z" fill="' + U('f') + '"/>' +
    '<path d="M7.5 15.1h33" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>' +
    '<path d="M4 28h40v9.5a3.5 3.5 0 0 1-3.5 3.5h-33A3.5 3.5 0 0 1 4 37.5z" fill="' + U('t') + '"/><path d="M4 28h40v2.4H4z" fill="' + U('h') + '"/>'];
  /* 设置：圆齿齿轮（灰色渐变）+ 深色轴孔 */
  A.settings = [LG('a', 0, 0, 1, 1, [[0, '#a9b4bf'], [0.5, '#7d8995'], [1, '#55616d']]) + RG('b', 0.4, 0.35, 0.75, [[0, '#4d5965'], [1, '#1d252d']]) + LG('c', 0, 0, 0, 1, [[0, '#ffffff', 0.55], [1, '#ffffff', 0]]),
    '<path d="' + gear(24, 24, 19.5, 15.6, 8, 10, 15) + '" fill="' + U('a') + '" stroke="' + U('a') + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="24" r="13.2" fill="none" stroke="' + U('c') + '" stroke-width="1"/>' +
    '<circle cx="24" cy="24" r="8.4" fill="' + U('b') + '"/><circle cx="24" cy="24" r="8.4" fill="none" stroke="#d6dde3" stroke-opacity=".55" stroke-width="1"/>'];
  /* 记事本：白色页面 + 蓝色页眉 + 线圈 */
  const npRings = (xs, y, h) => '<g fill="' + U('r') + '" stroke="#5f6e7d" stroke-width=".6">' + xs.map(x => '<rect x="' + x + '" y="' + y + '" width="2.8" height="' + h + '" rx="1.4"/>').join('') + '</g>';
  const NPD = LG('a', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#e3eefa']]) + LG('b', 0, 0, 0, 1, [[0, '#3fa2f6'], [1, '#1460c6']]) + LG('r', 0, 0, 0, 1, [[0, '#f4f7fa'], [1, '#a3b1bf']]);
  A.notepad = [NPD,
    '<rect x="8.5" y="7" width="31" height="37" rx="4" fill="' + U('a') + '" stroke="#93b0cf" stroke-width=".8"/><path d="M8.5 11a4 4 0 0 1 4-4h23a4 4 0 0 1 4 4v5h-31z" fill="' + U('b') + '"/>' +
    npRings([14, 20.2, 26.4, 32.6], 3.5, 7.5) +
    '<g fill="#a5b9cf">' + [22, 27, 32, 37].map((y, i) => '<rect x="13.5" y="' + y + '" width="' + (i === 3 ? 13 : 21) + '" height="2" rx="1"/>').join('') + '</g>',
    NPD, '<rect x="8" y="7" width="32" height="37" rx="4" fill="' + U('a') + '" stroke="#7f9fc2" stroke-width="1.4"/><path d="M8 11a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v6H8z" fill="' + U('b') + '"/>' +
    npRings([15, 22.6, 30.2], 2.5, 9) + '<g fill="#8aa3be"><rect x="13" y="24" width="22" height="3.4" rx="1.7"/><rect x="13" y="32" width="15" height="3.4" rx="1.7"/></g>'];
  /* 画图：调色盘（带拇指孔）+ 四色颜料 + 画笔 */
  const blob = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.38 + '" fill="#fff" opacity=".45"/>';
  const PALETTE = 'M24 5C12.7 5 4.5 12.8 4.5 22.8 4.5 33 12.6 40.5 22.4 40.5c3.6 0 4.8-2.4 3.8-4.8-1.3-3.2.4-5.9 4-5.9h4.6c5.4 0 9-3.6 9-8.8C43.8 12.4 35 5 24 5zm-6.2 25.6a3.4 3.4 0 1 1 0 .01z';
  const PTD = LG('a', 0, 0, 1, 1, [[0, '#ffffff'], [1, '#dfe5ec']]) + LG('h', 0, 0, 1, 1, [[0, '#ffd27a'], [1, '#d9822b']]) + LG('t', 0, 0, 1, 1, [[0, '#3a8ff0'], [1, '#1550b8']]);
  A.paint = [PTD,
    '<path d="' + PALETTE + '" fill="' + U('a') + '" fill-rule="evenodd" stroke="#aab6c3" stroke-width=".8"/>' +
    blob(12.5, 20.5, 3.7, '#e8344a') + blob(18.5, 12.5, 3.7, '#ffb900') + blob(28.5, 11.5, 3.7, '#16c172') + blob(36, 18.5, 3.7, '#1a86e8') +
    '<path d="M44.6 25.6l1.6 1.6c.6.6.6 1.5 0 2.1L35.6 40l-3.6-3.6 10.5-10.8c.6-.6 1.5-.6 2.1 0z" fill="' + U('h') + '"/>' +
    '<path d="M32 36.4l3.6 3.6-1.8 1.8-3.6-3.6z" fill="#9aa7b4"/><path d="M30.2 38.2l3.6 3.6c-1.2 2.6-4 3.6-7.6 3.4.9-1 1-2.4 1.4-3.6.5-1.6 1.2-2.8 2.6-3.4z" fill="' + U('t') + '"/>',
    PTD, '<path d="' + PALETTE + '" fill="' + U('a') + '" fill-rule="evenodd" stroke="#8d9bab" stroke-width="1.6"/>' +
    '<circle cx="13" cy="20" r="5" fill="#e8344a"/><circle cx="23" cy="12" r="5" fill="#ffb900"/><circle cx="34" cy="16" r="5" fill="#1a86e8"/>'];
  /* 计算器：石板灰机身 + 浅蓝显示屏 + 按键（右下角蓝色等号） */
  const CAD = LG('a', 0, 0, 0, 1, [[0, '#62717f'], [1, '#323d48']]) + LG('s', 0, 0, 0, 1, [[0, '#e3f2ff'], [1, '#b6d8f5']]) + LG('k', 0, 0, 0, 1, [[0, '#4cc2ff'], [1, '#1576e0']]);
  const keys = (n, x0, y0, kw, kh, gx, gy) => { let s = ''; for (let r = 0; r < n; r++) for (let c = 0; c < 3; c++) { const last = r === n - 1 && c === 2; s += '<rect x="' + (x0 + c * gx) + '" y="' + (y0 + r * gy) + '" width="' + kw + '" height="' + kh + '" rx="1.4" fill="' + (last ? U('k') : '#eef2f6') + '"' + (last ? '' : ' opacity=".92"') + '/>'; } return s; };
  A.calc = [CAD, '<rect x="8" y="4" width="32" height="40" rx="5.5" fill="' + U('a') + '"/><rect x="8.5" y="4.5" width="31" height="39" rx="5" fill="none" stroke="#fff" stroke-opacity=".12"/>' +
    '<rect x="12" y="8.5" width="24" height="9" rx="2" fill="' + U('s') + '"/><rect x="26" y="11.5" width="7" height="3" rx="1" fill="#5a7590" opacity=".55"/>' + keys(3, 12, 21.5, 6.6, 5.4, 8.7, 7.6),
    CAD, '<rect x="7" y="3" width="34" height="42" rx="6" fill="' + U('a') + '"/><rect x="11" y="8" width="26" height="11" rx="2.4" fill="' + U('s') + '"/>' +
    '<rect x="11" y="23" width="11" height="8" rx="2" fill="#eef2f6"/><rect x="26" y="23" width="11" height="8" rx="2" fill="#eef2f6"/><rect x="11" y="34" width="11" height="7" rx="2" fill="#eef2f6"/><rect x="26" y="34" width="11" height="7" rx="2" fill="' + U('k') + '"/>'];
  /* 照片：蓝色天空 + 双层山 + 太阳 */
  A.photos = [LG('a', 0, 0, 0.8, 1, [[0, '#67cbff'], [0.55, '#2a8ff0'], [1, '#0c5bc9']]) + LG('m', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#d3ecff']]) + LG('n', 0, 0, 0, 1, [[0, '#a9dcff'], [1, '#6fbaf5']]),
    '<rect x="4" y="7" width="40" height="34" rx="6.5" fill="' + U('a') + '"/>' +
    '<path d="M4 32.5l9.5-10.2c1.3-1.4 3.5-1.4 4.8 0L28 32.8V41H10.5A6.5 6.5 0 0 1 4 34.5z" fill="' + U('n') + '"/>' +
    '<path d="M13.5 41l12.2-12.6c1.4-1.4 3.6-1.4 5 0L44 41.2v-6.7 0A6.5 6.5 0 0 1 37.5 41z" fill="' + U('m') + '"/><circle cx="33.5" cy="17" r="4.2" fill="#fff"/>'];
  /* 截图工具：红粉渐变圆角方块 + 选区角标 + 剪刀 */
  A.snip = [LG('a', 0, 0, 1, 1, [[0, '#ff8a9a'], [0.5, '#f0365c'], [1, '#c2124a']]),
    '<rect x="5" y="5" width="38" height="38" rx="9" fill="' + U('a') + '"/><path d="M13 13.5v-3.5h4.5M30.5 10h4.5v3.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>' +
    '<circle cx="17.5" cy="32.5" r="4.4" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="30.5" cy="32.5" r="4.4" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M20 29.2L30 14.5M28 29.2L18 14.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'];
  /* 时钟：蓝色外圈 + 白色表盘 */
  A.clock = [LG('a', 0, 0, 1, 1, [[0, '#45abff'], [1, '#0b4fae']]) + LG('b', 0, 0, 0, 1, [[0, '#ffffff'], [1, '#dcebfb']]),
    '<path d="M8.5 10.5l5.5-4.5M39.5 10.5L34 6" stroke="#0d4fa8" stroke-width="4.2" stroke-linecap="round"/><circle cx="24" cy="26" r="18" fill="' + U('a') + '"/><circle cx="24" cy="26" r="14.2" fill="' + U('b') + '"/>' +
    '<g fill="#8aa1ba">' + [0, 90, 180, 270].map(a => '<rect x="23.2" y="13.6" width="1.6" height="2.6" rx=".8" transform="rotate(' + a + ' 24 26)"/>').join('') + '</g>' +
    '<path d="M24 17.5V26l6 3.6" stroke="#1a3a63" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="26" r="2" fill="#1a3a63"/>'];
  /* 终端：深色窗口 + 浅灰标题条 + ">_" */
  A.terminal = [LG('a', 0, 0, 0, 1, [[0, '#3d3d3d'], [1, '#141414']]),
    '<rect x="4" y="7" width="40" height="34" rx="5" fill="' + U('a') + '"/><path d="M4 12a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v1.6H4z" fill="#616161"/>' +
    '<rect x="4.5" y="7.5" width="39" height="33" rx="4.5" fill="none" stroke="#fff" stroke-opacity=".14"/>' +
    '<path d="M12 21.5l6.5 5-6.5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="21" y="30" width="11" height="3" rx="1.5" fill="#fff"/>'];
  /* 任务管理器：深蓝窗口 + 网格 + 青绿色性能曲线 */
  A.taskmgr = [LG('a', 0, 0, 1, 1, [[0, '#2f4359'], [1, '#101b27']]) + LG('b', 0, 0, 1, 0, [[0, '#4cc2ff'], [1, '#3ee07a']]),
    '<rect x="4" y="7" width="40" height="34" rx="6" fill="' + U('a') + '"/><path d="M4 18h40M4 29h40M17 7v34M31 7v34" stroke="#fff" stroke-opacity=".07"/>' +
    '<path d="M9 30h5.5l3.8-11 5 16.5 4.6-11 3 6.5H39" stroke="' + U('b') + '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'];
  NS.APP_ICONS = A;
})();
