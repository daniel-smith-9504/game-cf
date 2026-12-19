/* ===========================================================
   OSSim · Windows XP —— 画图：工具图标（原创像素画）、填充、BMP 编码等辅助
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const K = NS.paintkit = {};

  const sv = s => OSSim.u.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges">' + s + '</svg>');
  /* 16 个工具（顺序同 XP：任意形状的裁剪 / 选定 / 橡皮 / 填充 / 取色 / 放大镜 / 铅笔 / 刷子 / 喷枪 / 文字 / 直线 / 曲线 / 矩形 / 多边形 / 椭圆 / 圆角矩形） */
  K.TOOLS = [
    ['free', '任意形状的裁剪', '<path d="M3 6Q2 2 7 2Q13 2 13 6Q13 9 9 9L6 13L5 9Q3 9 3 6Z" fill="none" stroke="#000" stroke-dasharray="1 1"/>'],
    ['select', '选定', '<rect x="1.5" y="2.5" width="13" height="10" fill="none" stroke="#000" stroke-dasharray="1 1"/>'],
    ['eraser', '橡皮/彩色橡皮擦', '<path d="M2 11L8 3L14 7L8 14H4Z" fill="#fff" stroke="#000"/><path d="M2 11L5 7L11 11L8 14H4Z" fill="#e8d050" stroke="#000"/>'],
    ['fill', '用颜色填充', '<path d="M3 8L8 3L13 8L8 13Z" fill="#ddd" stroke="#000"/><path d="M8 3V1" stroke="#000"/><path d="M13 8Q15 10 14 13Q13 15 13 11Z" fill="#1d5fd0"/><path d="M4 9H12L8 13Z" fill="#1d5fd0"/>'],
    ['pick', '取色', '<path d="M3 13L9 7L11 9L5 15H3Z" fill="#fff" stroke="#000"/><path d="M9 5L11 3Q13 1 14 2Q15 3 13 5L11 7L13 9L12 10L6 4L7 3Z" fill="#000"/>'],
    ['zoom', '放大镜', '<circle cx="6" cy="6" r="4" fill="#cfe8ff" stroke="#000"/><path d="M9 9L14 14" stroke="#000" stroke-width="2"/>'],
    ['pencil', '铅笔', '<path d="M2 14L3 11L11 3L13 5L5 13Z" fill="#ffd040" stroke="#000"/><path d="M2 14L3 11L5 13Z" fill="#000"/><path d="M10 4L12 6" stroke="#000"/>'],
    ['brush', '刷子', '<path d="M9 7L14 2" stroke="#8a5a1a" stroke-width="2"/><path d="M8 6L10 8" stroke="#888" stroke-width="2"/><path d="M8 8Q4 8 3 12Q2 14 1 14Q5 15 7 13Q9 11 8 8Z" fill="#000"/>'],
    ['air', '喷枪', '<path d="M8 6H13V13H8Z" fill="#aaa" stroke="#000"/><path d="M9 6V3H11V6" fill="#555" stroke="#000"/><g fill="#000"><rect x="2" y="2" width="1" height="1"/><rect x="4" y="3" width="1" height="1"/><rect x="1" y="5" width="1" height="1"/><rect x="3" y="6" width="1" height="1"/><rect x="5" y="1" width="1" height="1"/><rect x="2" y="8" width="1" height="1"/></g>'],
    ['text', '文字', '<text x="8" y="13" text-anchor="middle" font-family="Times New Roman,serif" font-size="14" font-weight="bold" fill="#000">A</text>'],
    ['line', '直线', '<path d="M2 13L14 3" stroke="#000" stroke-width="1.4"/>'],
    ['curve', '曲线', '<path d="M2 13Q4 2 8 8T14 3" fill="none" stroke="#000" stroke-width="1.3"/>'],
    ['rect', '矩形', '<rect x="2.5" y="3.5" width="11" height="9" fill="#fff" stroke="#000"/>'],
    ['poly', '多边形', '<path d="M2.5 13.5L4.5 3.5L9 7L13.5 2.5V13.5Z" fill="#fff" stroke="#000"/>'],
    ['ellipse', '椭圆', '<ellipse cx="8" cy="8" rx="6" ry="4.5" fill="#fff" stroke="#000"/>'],
    ['rrect', '圆角矩形', '<rect x="2.5" y="3.5" width="11" height="9" rx="3" fill="#fff" stroke="#000"/>']
  ].map(([id, name, s]) => ({ id, name, icon: sv(s) }));

  K.PALETTE = ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000',
    '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040'];

  K.hex2rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  K.rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

  /* 扫描线填充（精确匹配颜色） */
  K.flood = function (ctx, x, y, color) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const img = ctx.getImageData(0, 0, W, H), d = new Uint32Array(img.data.buffer);
    const [r, g, b] = K.hex2rgb(color);
    const fill = (255 << 24) | (b << 16) | (g << 8) | r;
    const target = d[y * W + x];
    if (target === fill) return;
    const stack = [[x, y]];
    while (stack.length) {
      let [cx, cy] = stack.pop();
      let i = cy * W + cx;
      while (cx >= 0 && d[i] === target) { cx--; i--; }
      cx++; i++;
      let up = false, dn = false;
      while (cx < W && d[i] === target) {
        d[i] = fill;
        if (cy > 0) { const t = d[i - W] === target; if (t && !up) { stack.push([cx, cy - 1]); up = true; } else if (!t) up = false; }
        if (cy < H - 1) { const t = d[i + W] === target; if (t && !dn) { stack.push([cx, cy + 1]); dn = true; } else if (!t) dn = false; }
        cx++; i++;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  /* 24 位 BMP 编码 → data URL */
  K.toBMP = function (canvas) {
    const W = canvas.width, H = canvas.height;
    const px = canvas.getContext('2d').getImageData(0, 0, W, H).data;
    const row = Math.ceil(W * 3 / 4) * 4, size = 54 + row * H;
    const buf = new Uint8Array(size), dv = new DataView(buf.buffer);
    buf[0] = 0x42; buf[1] = 0x4d; dv.setUint32(2, size, true); dv.setUint32(10, 54, true);
    dv.setUint32(14, 40, true); dv.setInt32(18, W, true); dv.setInt32(22, H, true); dv.setUint16(26, 1, true); dv.setUint16(28, 24, true);
    dv.setUint32(34, row * H, true); dv.setInt32(38, 2835, true); dv.setInt32(42, 2835, true);
    for (let y = 0; y < H; y++) {
      const o = 54 + (H - 1 - y) * row;
      for (let x = 0; x < W; x++) { const s = (y * W + x) * 4, t = o + x * 3; buf[t] = px[s + 2]; buf[t + 1] = px[s + 1]; buf[t + 2] = px[s]; }
    }
    let bin = ''; const CH = 0x8000;
    for (let i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
    return 'data:image/bmp;base64,' + btoa(bin);
  };

  /* 画线（整像素，Bresenham），用于铅笔/橡皮/刷子 */
  K.stamp = function (x0, y0, x1, y1, fn) {
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      fn(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  /* 选项框内容 */
  K.optionsFor = function (tool, st) {
    const box = (items, cur, key) => items.map((it, i) => '<div class="po' + (cur === it.v ? ' sel' : '') + '" data-k="' + key + '" data-v="' + it.v + '">' + it.h + '</div>').join('');
    if (tool === 'line' || tool === 'curve') return box([1, 2, 3, 4, 5].map(v => ({ v, h: '<i style="height:' + v + 'px"></i>' })), st.lineW, 'lineW');
    if (tool === 'rect' || tool === 'ellipse' || tool === 'rrect' || tool === 'poly') return box([{ v: 0, h: '<b class="f0"></b>' }, { v: 1, h: '<b class="f1"></b>' }, { v: 2, h: '<b class="f2"></b>' }], st.fillMode, 'fillMode');
    if (tool === 'eraser') return box([4, 6, 8, 10].map(v => ({ v, h: '<i class="sq" style="width:' + v + 'px;height:' + v + 'px"></i>' })), st.eraser, 'eraser');
    if (tool === 'brush') return box([7, 4, 1].map(v => ({ v, h: '<i class="dot" style="width:' + v + 'px;height:' + v + 'px"></i>' })), st.brush, 'brush');
    if (tool === 'air') return box([4, 8, 12].map(v => ({ v, h: '<i class="air" style="width:' + (v + 6) + 'px;height:' + (v + 6) + 'px"></i>' })), st.air, 'air');
    if (tool === 'zoom') return box([1, 2, 6, 8].map(v => ({ v, h: v + 'x' })), st.zoomPick, 'zoomPick');
    if (tool === 'select' || tool === 'free' || tool === 'text') return box([{ v: 0, h: '<b class="op"></b>' }, { v: 1, h: '<b class="tr"></b>' }], st.transparent, 'transparent');
    return '';
  };
})();
