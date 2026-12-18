/* ===========================================================
   macOS 应用 · 无边记（侧栏看板列表 + 无限画布：便签、文本框、形状、箭头/线条、手绘；
   拖空白/滚轮平移，⌘+/⌘-/按钮/⌃滚轮缩放；撤销重做、拷贝粘贴、排列；导出 PNG 到桌面；全部持久化）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid, clamp, fmtDate } = OSSim.u;
  const DAY = 864e5;
  const NOTE_C = ['#ffe47a', '#c3eba5', '#aedcff', '#ffc4d6', '#dccbff', '#ffd09e'];
  const INK = ['auto', '#8e8e93', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'];
  const SHAPE_C = ['#8e8e93', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#30b0c7', '#007aff', '#af52de'];
  const SHAPES = [['rect', '矩形'], ['round', '圆角矩形'], ['ellipse', '圆形'], ['tri', '三角形'], ['diamond', '菱形'], ['star', '星形'], ['arrow', '箭头'], ['line', '线条']];
  const FONT = '-apple-system, "OSSim Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  const SHAPE = { rect: 1, round: 1, ellipse: 1, tri: 1, diamond: 1, star: 1 };
  const LINEY = { arrow: 1, line: 1 };
  const BOXY = Object.assign({ note: 1, text: 1 }, SHAPE);
  const f1 = v => Math.round(v * 10) / 10;

  /* 形状路径（局部坐标 0..w × 0..h），DOM 的 SVG 和导出用的 Path2D 共用 */
  function shapePath(t, w, hh) {
    if (t === 'round') { const r = f1(Math.min(w, hh) * .2); return 'M' + r + ' 0H' + (w - r) + 'Q' + w + ' 0 ' + w + ' ' + r + 'V' + (hh - r) + 'Q' + w + ' ' + hh + ' ' + (w - r) + ' ' + hh + 'H' + r + 'Q0 ' + hh + ' 0 ' + (hh - r) + 'V' + r + 'Q0 0 ' + r + ' 0Z'; }
    if (t === 'ellipse') { const rx = w / 2, ry = hh / 2; return 'M0 ' + ry + 'A' + rx + ' ' + ry + ' 0 1 0 ' + w + ' ' + ry + 'A' + rx + ' ' + ry + ' 0 1 0 0 ' + ry + 'Z'; }
    if (t === 'tri') return 'M' + f1(w / 2) + ' 0L' + w + ' ' + hh + 'H0Z';
    if (t === 'diamond') return 'M' + f1(w / 2) + ' 0L' + w + ' ' + f1(hh / 2) + 'L' + f1(w / 2) + ' ' + hh + 'L0 ' + f1(hh / 2) + 'Z';
    if (t === 'star') {
      const rx = w / 1.902, ry = hh / 1.809, cx = w / 2, cy = ry; let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .42 : 1; d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rx * r) + ' ' + f1(cy + Math.sin(a) * ry * r); }
      return d + 'Z';
    }
    return 'M0 0H' + w + 'V' + hh + 'H0Z';
  }
  /* 手绘：点列 → 平滑路径 */
  function penPath(pts) {
    if (!pts.length) return '';
    if (pts.length < 3) return 'M' + pts[0][0] + ' ' + pts[0][1] + 'L' + f1(pts[pts.length - 1][0] + .01) + ' ' + pts[pts.length - 1][1];
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length - 1; i++) d += 'Q' + pts[i][0] + ' ' + pts[i][1] + ' ' + f1((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + f1((pts[i][1] + pts[i + 1][1]) / 2);
    const l = pts[pts.length - 1];
    return d + 'L' + l[0] + ' ' + l[1];
  }
  /* 箭头/线条：返回包围盒（含边距）和相对路径 */
  function lineGeom(o) {
    const pad = 14 + o.lw * 2, x = Math.min(o.x, o.x2) - pad, y = Math.min(o.y, o.y2) - pad;
    const ax = o.x - x, ay = o.y - y, bx = o.x2 - x, by = o.y2 - y;
    let ex = bx, ey = by, head = '';
    if (o.t === 'arrow') {
      const a = Math.atan2(by - ay, bx - ax), L = 9 + o.lw * 2.4, W = 5 + o.lw * 1.5, len = Math.hypot(bx - ax, by - ay);
      const k = Math.min(L * .8, len);
      ex = bx - Math.cos(a) * k; ey = by - Math.sin(a) * k;
      const qx = bx - Math.cos(a) * L, qy = by - Math.sin(a) * L, px = -Math.sin(a) * W, py = Math.cos(a) * W;
      head = 'M' + f1(bx) + ' ' + f1(by) + 'L' + f1(qx + px) + ' ' + f1(qy + py) + 'L' + f1(qx - px) + ' ' + f1(qy - py) + 'Z';
    }
    return { x, y, w: Math.abs(o.x2 - o.x) + pad * 2, h: Math.abs(o.y2 - o.y) + pad * 2, d: 'M' + f1(ax) + ' ' + f1(ay) + 'L' + f1(ex) + ' ' + f1(ey), head };
  }
  const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };
  const shapeText = o => o.st === 'line' ? null : (lum(o.c) > .62 ? '#1d1d1f' : '#ffffff');
  function bboxOf(o) {
    if (LINEY[o.t]) return { x: Math.min(o.x, o.x2), y: Math.min(o.y, o.y2), w: Math.abs(o.x2 - o.x), h: Math.abs(o.y2 - o.y) };
    return { x: o.x, y: o.y, w: o.w, h: o.h || 30 };
  }
  function unionBox(objs) {
    if (!objs.length) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    objs.forEach(o => { const b = bboxOf(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* 小图标（16×16） */
  const IC = {
    note: '<svg viewBox="0 0 16 16"><path d="M2.5 3.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v6.2L9.7 13.5H3.5a1 1 0 0 1-1-1Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M13.3 9.6H10.4a.7.7 0 0 0-.7.7v3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    shape: '<svg viewBox="0 0 16 16"><rect x="1.8" y="1.8" width="7.4" height="7.4" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="10.4" cy="10.4" r="3.9" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    text: '<svg viewBox="0 0 16 16"><rect x="1.8" y="2.3" width="12.4" height="11.4" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.2 11 8 4.8l2.8 6.2M6.1 9h3.8" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 16 16"><path d="M10.9 2.4a1.4 1.4 0 0 1 2 0l.7.7a1.4 1.4 0 0 1 0 2L6 12.7l-3.4.9.9-3.4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.6 3.8l2.6 2.6" stroke="currentColor" stroke-width="1.2"/></svg>',
    undo: '<svg viewBox="0 0 16 16"><path d="M5.2 3.2 2.2 6.2l3 3M2.6 6.2h7a3.6 3.6 0 0 1 0 7.2H7.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    redo: '<svg viewBox="0 0 16 16"><path d="M10.8 3.2l3 3-3 3M13.4 6.2h-7a3.6 3.6 0 0 0 0 7.2h2.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dup: '<svg viewBox="0 0 16 16"><rect x="5" y="5" width="8.8" height="8.8" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M11 3V2.8a1.2 1.2 0 0 0-1.2-1.2H3a1.2 1.2 0 0 0-1.2 1.2v6.8A1.2 1.2 0 0 0 3 10.8h.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    fill: '<svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="11" height="11" rx="2" fill="currentColor"/></svg>',
    line: '<svg viewBox="0 0 16 16"><rect x="2.8" y="2.8" width="10.4" height="10.4" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    lw: '<svg viewBox="0 0 16 16"><path d="M2.5 4h11" stroke="currentColor" stroke-width="1"/><path d="M2.5 8h11" stroke="currentColor" stroke-width="2"/><path d="M2.5 12.5h11" stroke="currentColor" stroke-width="3"/></svg>',
    head: '<svg viewBox="0 0 16 16"><path d="M2.5 13.5 12 4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M13.6 2.4 12.6 7.6 8.4 3.4Z" fill="currentColor"/></svg>'
  };
  /* 绘图工具（竖放的笔尖） */
  const TOOL_IC = {
    pen: '<svg viewBox="0 0 22 40" width="22" height="40"><path d="M7 40V16l4-12 4 12v24Z" fill="#f2f2f2" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><path d="M8.6 11.2 11 4l2.4 7.2Z" style="fill:var(--c)"/><rect x="7" y="22" width="8" height="3" style="fill:var(--c)"/></svg>',
    marker: '<svg viewBox="0 0 22 40" width="22" height="40"><path d="M5 40V18l3-4h6l3 4v22Z" fill="#f2f2f2" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><path d="M8 14V8l6-2v8Z" style="fill:var(--c)" opacity=".8"/><rect x="5" y="24" width="12" height="3" style="fill:var(--c)"/></svg>',
    eraser: '<svg viewBox="0 0 22 40" width="22" height="40"><path d="M5 40V14a6 6 0 0 1 12 0v26Z" fill="#f2f2f2" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><path d="M5.4 16V14a5.6 5.6 0 0 1 11.2 0v2Z" fill="#ff8fa3"/></svg>'
  };

  function seed() {
    const now = Date.now();
    const o = (t, x, y, w, hh, extra) => Object.assign({ id: uid('o'), t, x, y, w, h: hh }, extra);
    const ring = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2.08 - .5; ring.push([f1(102 + Math.cos(a) * 100), f1(102 + Math.sin(a) * 100 + Math.sin(i * 1.7) * 3)]); }
    return {
      cur: 'b1', grid: true,
      boards: [
        { id: 'b1', name: '产品头脑风暴', mtime: now - 25 * 60e3, view: { x: 70, y: 40, z: 1 }, objs: [
          o('text', 40, 10, 460, 46, { text: '新版 App 头脑风暴', fs: 30, c: 'auto', b: true }),
          o('note', 40, 90, 170, 170, { c: NOTE_C[0], text: '首页改成卡片流，信息更集中', fs: 16 }),
          o('note', 235, 90, 170, 170, { c: NOTE_C[2], text: '深色模式跟随系统设置', fs: 16 }),
          o('note', 430, 90, 170, 170, { c: NOTE_C[3], text: '登录支持短信验证码', fs: 16 }),
          o('round', 40, 320, 200, 90, { c: '#34c759', st: 'fill', text: '第一阶段：设计', fs: 17 }),
          { id: uid('o'), t: 'arrow', x: 252, y: 365, x2: 335, y2: 365, c: 'auto', lw: 3 },
          o('round', 345, 320, 200, 90, { c: '#007aff', st: 'fill', text: '第二阶段：开发', fs: 17 }),
          o('pen', 218, 70, 204, 210, { c: '#ff3b30', lw: 3, op: 1, pts: ring }),
          o('text', 620, 120, 200, 60, { text: '★ 本周五前确定\n优先级', fs: 16, c: '#ff9500', b: false })
        ] },
        { id: 'b2', name: '周末旅行计划', mtime: now - 26 * 3600e3, view: { x: 60, y: 60, z: 1 }, objs: [
          o('text', 30, 0, 400, 40, { text: '杭州两日游', fs: 28, c: 'auto', b: true }),
          o('note', 30, 70, 160, 160, { c: NOTE_C[1], text: '第一天\n西湖 · 灵隐寺', fs: 16 }),
          { id: uid('o'), t: 'arrow', x: 200, y: 150, x2: 270, y2: 150, c: '#8e8e93', lw: 3 },
          o('note', 280, 70, 160, 160, { c: NOTE_C[5], text: '第二天\n龙井村 · 河坊街', fs: 16 }),
          o('ellipse', 480, 90, 130, 130, { c: '#ffcc00', st: 'fill', text: '预算\n1500 元', fs: 16 })
        ] },
        { id: 'b3', name: '读书笔记', mtime: now - 4 * DAY, view: { x: 60, y: 60, z: 1 }, objs: [
          o('text', 30, 0, 360, 40, { text: '《设计心理学》', fs: 26, c: 'auto', b: true }),
          o('rect', 30, 70, 180, 80, { c: '#007aff', st: 'line', text: '示能', fs: 18 }),
          o('rect', 250, 70, 180, 80, { c: '#af52de', st: 'line', text: '意符', fs: 18 }),
          o('note', 30, 190, 400, 120, { c: NOTE_C[4], text: '好的设计让人一眼就知道怎么用。', fs: 18 })
        ] }
      ]
    };
  }

  NS.defineApp({
    id: 'freeform', name: '无边记', icon: 'freeform', bundle: '无边记.app', procName: 'Freeform', keywords: 'freeform 无边记 白板 画板 便签 看板',
    titlebar: 'toolbar', sidebar: 220, w: 1080, h: 680, minW: 700, minH: 420, single: true, cls: 'mx-ff-win',
    about: { version: '3.2', build: '305.0.2' },
    menus(api, S) {
      const F = api.ff, has = !!(F && api.win), ed = has && !!F.editing, sel = has && F.selObj();
      const ex = c => () => { try { document.execCommand(c); } catch (e) {} };
      const shapeItems = SHAPES.map(([t, n]) => ({ label: n, disabled: !has, action: () => F.addShape(t) }));
      return [
        { title: '文件', items: [
          { label: '新建看板', key: '⌘N', action: () => has ? F.newBoard() : S.openApp('freeform') },
          { label: '复制看板', disabled: !has, action: () => F.dupBoard() },
          { label: '重新命名看板…', disabled: !has, action: () => F.renameBoard() },
          { label: '删除看板…', disabled: !has, action: () => F.delBoard() }, '-',
          { label: '导出为 PNG…', key: '⇧⌘E', disabled: !has, action: () => F.exportPng() }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }
        ] },
        { title: '编辑', items: [
          { label: '撤销', key: '⌘Z', disabled: !has || (!ed && !F.canUndo()), action: () => ed ? ex('undo')() : F.undo() },
          { label: '重做', key: '⇧⌘Z', disabled: !has || (!ed && !F.canRedo()), action: () => ed ? ex('redo')() : F.redo() }, '-',
          { label: '剪切', key: '⌘X', disabled: !has || (!ed && !sel), action: () => ed ? ex('cut')() : F.cut() },
          { label: '拷贝', key: '⌘C', disabled: !has || (!ed && !sel), action: () => ed ? ex('copy')() : F.copy() },
          { label: '粘贴', key: '⌘V', disabled: !has || (!ed && !F.clip), action: () => ed ? S.pasteText() : F.paste() },
          { label: '复制', key: '⌘D', disabled: !has || ed || !sel, action: () => F.dup() },
          { label: '删除', disabled: !has || ed || !sel, action: () => F.del() },
          ed ? { label: '全选', key: '⌘A', action: ex('selectAll') } : null
        ] },
        { title: '插入', items: [
          { label: '便签', key: '⌥⌘N', disabled: !has, action: () => F.addNote() },
          { label: '文本框', key: '⌥⌘T', disabled: !has, action: () => F.addText() },
          { label: '形状', disabled: !has, sub: shapeItems }, '-',
          { label: '绘图', key: '⌥⌘D', checked: has && !!F.tool, disabled: !has, action: () => F.setTool(F.tool ? null : 'pen') }
        ] },
        { title: '排列', items: [
          { label: '移到最前', key: '⇧⌘F', disabled: !has || !sel, action: () => F.order('top') },
          { label: '前移', key: '⌥⌘F', disabled: !has || !sel, action: () => F.order('up') },
          { label: '后移', key: '⌥⌘B', disabled: !has || !sel, action: () => F.order('down') },
          { label: '移到最后', key: '⇧⌘B', disabled: !has || !sel, action: () => F.order('bottom') }
        ] },
        { title: '显示', items: [
          { label: '放大', key: '⌘+', disabled: !has, action: () => F.zoomBy(1.25) },
          { label: '缩小', key: '⌘-', disabled: !has, action: () => F.zoomBy(.8) },
          { label: '缩放至 100%', key: '⌘0', disabled: !has, action: () => F.zoomTo(1) },
          { label: '缩放以适合', key: '⌘1', disabled: !has, action: () => F.fit() }, '-',
          { label: '显示网格', checked: has && F.data.grid, disabled: !has, action: () => F.toggleGrid() }, '-',
          { label: has && F.sbHidden ? '显示边栏' : '隐藏边栏', key: '⌥⌘S', disabled: !has, action: () => F.toggleSb() }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let data = store.get('data', null);
      if (!data || !Array.isArray(data.boards) || !data.boards.length) { data = seed(); store.set('data', data); }
      const F = api.ff = { data, sel: null, editing: null, tool: null, penC: 'auto', sbHidden: false, clip: null };
      const save = OSSim.u.debounce(() => store.set('data', data), 300);
      const sc = () => S.ctx.screen.scale || 1;
      const stacks = {};
      const st = () => stacks[data.cur] || (stacks[data.cur] = { u: [], r: [] });
      const board = () => data.boards.find(b => b.id === data.cur) || data.boards[0];
      const objs = () => board().objs;
      const byId = id => objs().find(o => o.id === id) || null;
      F.selObj = () => F.sel ? byId(F.sel) : null;
      F.canUndo = () => st().u.length > 0;
      F.canRedo = () => st().r.length > 0;

      api.toolbar.innerHTML = '<div class="mx-ff-title"><div class="mx-tb-title"></div><span class="mx-tb-sub"></span></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn mx-ff-zoom" data-a="zoom" title="缩放"><span>100%</span>' + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button><span class="mx-ff-tsep"></span>' +
        '<button class="mx-tbtn" data-a="note" title="便签"><span class="mx-sym">' + IC.note + '</span></button>' +
        '<button class="mx-tbtn" data-a="shape" title="形状"><span class="mx-sym">' + IC.shape + '</span></button>' +
        '<button class="mx-tbtn" data-a="text" title="文本框"><span class="mx-sym">' + IC.text + '</span></button>' +
        '<button class="mx-tbtn" data-a="pen" title="绘图"><span class="mx-sym">' + IC.pen + '</span></button><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="undo" title="撤销"><span class="mx-sym">' + IC.undo + '</span></button>' +
        '<button class="mx-tbtn" data-a="redo" title="重做"><span class="mx-sym">' + IC.redo + '</span></button>' +
        '<button class="mx-tbtn" data-a="export" title="导出为 PNG">' + NS.sym('share') + '</button>';
      body.innerHTML = '<div class="mx-sidebar mx-ff-sb"><div class="mx-sb-head">看板</div><div class="mx-ff-boards"></div><div class="mx-ff-newb">' + NS.sym('plus') + ' 新建看板</div></div>' +
        '<div class="mx-main mx-ff-main"><div class="mx-ff-stage"><div class="mx-ff-world"></div><svg class="mx-ff-draft"><path/></svg><div class="mx-ff-empty">使用工具栏添加便签、形状、文本框或绘图</div><div class="mx-ff-ui"></div></div>' +
        '<div class="mx-ff-pens"></div></div>';
      const stage = body.querySelector('.mx-ff-stage'), world = body.querySelector('.mx-ff-world'), ui = body.querySelector('.mx-ff-ui');
      const boardsEl = body.querySelector('.mx-ff-boards'), pens = body.querySelector('.mx-ff-pens'), empty = body.querySelector('.mx-ff-empty');
      const draft = body.querySelector('.mx-ff-draft'), draftPath = draft.firstChild;
      const titleEl = api.toolbar.querySelector('.mx-tb-title'), subEl = api.toolbar.querySelector('.mx-tb-sub'), zoomLbl = api.toolbar.querySelector('.mx-ff-zoom span');
      let pop = null;
      const closePop = () => { if (pop) { const p = pop; pop = null; p(); } };
      api.cleanup(closePop);

      /* ---------- 坐标与视图 ---------- */
      const V = () => board().view || (board().view = { x: 40, y: 40, z: 1 });
      function local(e) { const r = stage.getBoundingClientRect(), s = sc(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; }
      const toW = (sx, sy) => { const v = V(); return [(sx - v.x) / v.z, (sy - v.y) / v.z]; };
      const toS = (wx, wy) => { const v = V(); return [wx * v.z + v.x, wy * v.z + v.y]; };
      function applyView() {
        const v = V(), g = 22 * v.z;
        world.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.z + ')';
        draft.style.transform = world.style.transform;
        stage.style.backgroundSize = g + 'px ' + g + 'px';
        stage.style.backgroundPosition = v.x + 'px ' + v.y + 'px';
        stage.classList.toggle('mx-ff-nogrid', !data.grid || g < 7);
        zoomLbl.textContent = Math.round(v.z * 100) + '%';
        drawUI();
      }
      const saveView = OSSim.u.debounce(() => save(), 400);
      F.zoomAt = function (f, sx, sy) {
        const v = V(), z = clamp(v.z * f, .1, 4), wx = (sx - v.x) / v.z, wy = (sy - v.y) / v.z;
        v.z = z; v.x = sx - wx * z; v.y = sy - wy * z; applyView(); saveView();
      };
      F.zoomBy = f => F.zoomAt(f, stage.clientWidth / 2, stage.clientHeight / 2);
      F.zoomTo = z => F.zoomAt(z / V().z, stage.clientWidth / 2, stage.clientHeight / 2);
      F.fit = function () {
        const b = unionBox(objs()), v = V(), W = stage.clientWidth, H = stage.clientHeight;
        if (!b) { v.x = W / 2; v.y = H / 2; v.z = 1; applyView(); saveView(); return; }
        const z = clamp(Math.min((W - 100) / Math.max(b.w, 1), (H - 100) / Math.max(b.h, 1)), .1, 2);
        v.z = z; v.x = W / 2 - (b.x + b.w / 2) * z; v.y = H / 2 - (b.y + b.h / 2) * z; applyView(); saveView();
      };
      F.toggleGrid = () => { data.grid = !data.grid; save(); applyView(); api.refreshMenus(); };
      F.toggleSb = () => { F.sbHidden = !F.sbHidden; api.win.el.style.setProperty('--mx-sb-w', F.sbHidden ? '0px' : '220px'); api.win.el.classList.toggle('mx-ff-nosb', F.sbHidden); setTimeout(drawUI, 30); api.refreshMenus(); };

      /* ---------- 渲染对象 ---------- */
      const ink = c => c === 'auto' ? 'var(--ff-ink)' : c;
      function objHtml(o) {
        const pos = 'left:' + o.x + 'px;top:' + o.y + 'px;';
        const ed = F.editing === o.id ? ' mx-ff-editing' : '';
        if (o.t === 'note') return '<div class="mx-ff-o mx-ff-note' + ed + '" data-id="' + o.id + '" style="' + pos + 'width:' + o.w + 'px;height:' + o.h + 'px;background:' + o.c + '"><div class="mx-ff-txt" style="font-size:' + o.fs + 'px">' + esc(o.text || '') + '</div></div>';
        if (o.t === 'text') return '<div class="mx-ff-o mx-ff-text' + ed + '" data-id="' + o.id + '" style="' + pos + 'width:' + o.w + 'px;color:' + ink(o.c) + ';font-size:' + o.fs + 'px' + (o.b ? ';font-weight:700' : '') + '"><div class="mx-ff-txt">' + esc(o.text || '') + '</div></div>';
        if (SHAPE[o.t]) {
          const fill = o.st !== 'line', tc = shapeText(o);
          return '<div class="mx-ff-o mx-ff-shape' + ed + '" data-id="' + o.id + '" style="' + pos + 'width:' + o.w + 'px;height:' + o.h + 'px"><svg width="' + o.w + '" height="' + o.h + '"><path d="' + shapePath(o.t, o.w, o.h) + '" style="' + (fill ? 'fill:' + o.c + ';stroke:none' : 'fill:transparent;stroke:' + o.c + ';stroke-width:3') + '"/></svg>' +
            '<div class="mx-ff-tw"><div class="mx-ff-txt" style="font-size:' + o.fs + 'px;color:' + (tc || 'var(--ff-ink)') + '">' + esc(o.text || '') + '</div></div></div>';
        }
        if (LINEY[o.t]) {
          const g = lineGeom(o);
          return '<div class="mx-ff-o mx-ff-line" data-id="' + o.id + '" style="left:' + g.x + 'px;top:' + g.y + 'px;width:' + g.w + 'px;height:' + g.h + 'px"><svg width="' + g.w + '" height="' + g.h + '"><path class="mx-ff-hit" d="' + g.d + '"/>' +
            '<path d="' + g.d + '" style="fill:none;stroke:' + ink(o.c) + ';stroke-width:' + o.lw + ';stroke-linecap:round"/>' + (g.head ? '<path class="mx-ff-hit" d="' + g.head + '"/><path d="' + g.head + '" style="fill:' + ink(o.c) + ';stroke:' + ink(o.c) + ';stroke-width:1.5;stroke-linejoin:round"/>' : '') + '</svg></div>';
        }
        if (o.t === 'pen') {
          const d = penPath(o.pts);
          return '<div class="mx-ff-o mx-ff-pen" data-id="' + o.id + '" style="' + pos + 'width:' + Math.max(1, o.w) + 'px;height:' + Math.max(1, o.h) + 'px"><svg width="' + Math.max(1, o.w) + '" height="' + Math.max(1, o.h) + '"><path class="mx-ff-hit" d="' + d + '"/>' +
            '<path d="' + d + '" style="fill:none;stroke:' + ink(o.c) + ';stroke-width:' + o.lw + ';stroke-linecap:round;stroke-linejoin:round;opacity:' + (o.op || 1) + '"/></svg></div>';
        }
        return '';
      }
      function measure() {
        world.querySelectorAll('.mx-ff-text').forEach(el => { const o = byId(el.dataset.id); if (o) o.h = el.offsetHeight; });
      }
      function renderObjs() {
        world.innerHTML = objs().map(objHtml).join('');
        measure();
        empty.style.display = objs().length ? 'none' : '';
        drawUI();
      }
      function refreshObj(o) {
        const el = world.querySelector('[data-id="' + o.id + '"]');
        if (!el) { renderObjs(); return; }
        const n = h(objHtml(o)); el.replaceWith(n);
        if (o.t === 'text') o.h = n.offsetHeight;
      }
      function moveEl(o) {
        const el = world.querySelector('[data-id="' + o.id + '"]'); if (!el) return;
        if (LINEY[o.t]) { const g = lineGeom(o); el.style.left = g.x + 'px'; el.style.top = g.y + 'px'; }
        else { el.style.left = o.x + 'px'; el.style.top = o.y + 'px'; }
      }
      const shift = (o, dx, dy) => { o.x = f1(o.x + dx); o.y = f1(o.y + dy); if (o.x2 != null) { o.x2 = f1(o.x2 + dx); o.y2 = f1(o.y2 + dy); } };

      /* ---------- 选择框 + 格式条（屏幕坐标层，不随缩放变粗细） ---------- */
      function fmtBar(o) {
        const dots = arr => arr.map(c => '<button class="mx-ff-dot' + (c === o.c ? ' mx-on' : '') + '" data-f="c" data-v="' + c + '" style="--c:' + ink(c) + '" title="颜色"></button>').join('');
        const fb = (f, html, title, on, v) => '<button class="mx-ff-fb' + (on ? ' mx-on' : '') + '" data-f="' + f + '"' + (v ? ' data-v="' + v + '"' : '') + ' title="' + title + '">' + html + '</button>';
        let s = o.t === 'note' ? dots(NOTE_C) : SHAPE[o.t] ? dots(SHAPE_C) : dots(INK);
        s += '<i></i>';
        if (o.t === 'text') s += fb('b', '<b>B</b>', '粗体', o.b);
        if (SHAPE[o.t]) s += fb('st', IC.fill, '实心', o.st !== 'line', 'fill') + fb('st', IC.line, '描边', o.st === 'line', 'line');
        if (BOXY[o.t]) s += fb('fs-', 'A<small>−</small>', '缩小字体') + fb('fs+', 'A<small>+</small>', '放大字体');
        if (LINEY[o.t]) s += fb('lw', IC.lw, '线宽') + fb('head', IC.head, '箭头', o.t === 'arrow');
        if (o.t === 'pen') s += fb('lw', IC.lw, '笔画粗细');
        s += '<i></i>' + fb('dup', IC.dup, '复制') + fb('del', NS.symSvg('trash'), '删除');
        return '<div class="mx-ff-fmt">' + s + '</div>';
      }
      function drawUI() {
        const o = F.selObj();
        if (!o || F.tool) { ui.innerHTML = ''; return; }
        const b = bboxOf(o), p1 = toS(b.x, b.y), p2 = toS(b.x + b.w, b.y + b.h);
        let html = '';
        if (LINEY[o.t]) {
          const a = toS(o.x, o.y), c = toS(o.x2, o.y2);
          html += '<div class="mx-ff-hd" data-h="p1" style="left:' + a[0] + 'px;top:' + a[1] + 'px"></div><div class="mx-ff-hd" data-h="p2" style="left:' + c[0] + 'px;top:' + c[1] + 'px"></div>';
        } else {
          html += '<div class="mx-ff-box" style="left:' + (p1[0] - 3) + 'px;top:' + (p1[1] - 3) + 'px;width:' + (p2[0] - p1[0] + 6) + 'px;height:' + (p2[1] - p1[1] + 6) + 'px"></div>';
          if (o.t !== 'pen') [['nw', p1[0] - 3, p1[1] - 3], ['ne', p2[0] + 3, p1[1] - 3], ['sw', p1[0] - 3, p2[1] + 3], ['se', p2[0] + 3, p2[1] + 3]].forEach(([k, x, y]) => { html += '<div class="mx-ff-hd mx-ff-' + k + '" data-h="' + k + '" style="left:' + x + 'px;top:' + y + 'px"></div>'; });
        }
        ui.innerHTML = html + fmtBar(o);
        const fb = ui.querySelector('.mx-ff-fmt'), W = stage.clientWidth, H = stage.clientHeight, fw = fb.offsetWidth, fh = fb.offsetHeight;
        let top = p1[1] - fh - 14;
        if (top < 8) top = p2[1] + 14;
        if (top + fh > H - 8) top = clamp(p1[1] + 8, 8, Math.max(8, H - fh - 8));
        fb.style.left = clamp((p1[0] + p2[0]) / 2 - fw / 2, 8, Math.max(8, W - fw - 8)) + 'px';
        fb.style.top = top + 'px';
      }
      function select(id) { F.sel = id; drawUI(); api.refreshMenus(); }

      /* ---------- 撤销 ---------- */
      function syncBtns() {
        api.toolbar.querySelector('[data-a="undo"]').disabled = !F.canUndo();
        api.toolbar.querySelector('[data-a="redo"]').disabled = !F.canRedo();
        api.refreshMenus();
      }
      function snap() { const s = st(); s.u.push(JSON.stringify(objs())); if (s.u.length > 80) s.u.shift(); s.r.length = 0; syncBtns(); }
      function touch() { board().mtime = Date.now(); save(); renderBoards(); }
      function swapState(from, to) {
        if (F.editing) endEdit();
        const s = st(); if (!s[from].length) return;
        s[to].push(JSON.stringify(objs())); board().objs = JSON.parse(s[from].pop());
        if (F.sel && !byId(F.sel)) F.sel = null;
        touch(); renderObjs(); syncBtns();
      }
      F.undo = () => swapState('u', 'r');
      F.redo = () => swapState('r', 'u');

      /* ---------- 文字编辑 ---------- */
      function beginEdit(id, selAll) {
        const o = byId(id); if (!o || !BOXY[o.t]) return;
        if (F.editing && F.editing !== id) endEdit();
        if (F.tool) F.setTool(null);
        const el = world.querySelector('[data-id="' + id + '"] .mx-ff-txt'); if (!el) return;
        F.sel = id; F.editing = id; F.editStart = o.text || ''; F.editSnap = JSON.stringify(objs());
        el.closest('.mx-ff-o').classList.add('mx-ff-editing');
        try { el.contentEditable = 'plaintext-only'; } catch (e) { /* 旧浏览器 */ }
        if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
        el.focus();
        const r = document.createRange(); r.selectNodeContents(el); if (!selAll) r.collapse(false);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        drawUI(); syncBtns();
      }
      function liveText(id) { const el = world.querySelector('[data-id="' + id + '"] .mx-ff-txt'); return el ? el.innerText.replace(/\n+$/, '') : null; }
      function endEdit() {
        const id = F.editing; if (!id) return;
        F.editing = null;
        const o = byId(id), t = liveText(id);
        if (o && t != null) {
          if (t !== F.editStart) { const s = st(); s.u.push(F.editSnap); s.r.length = 0; o.text = t; }
          if (o.t === 'text' && !t.trim()) {
            board().objs = objs().filter(x => x !== o); if (F.sel === id) F.sel = null;
            const s = st(); if (s.u.length && s.u[s.u.length - 1] === JSON.stringify(objs())) s.u.pop();
          }
        }
        try { getSelection().removeAllRanges(); } catch (e) {}
        touch(); renderObjs(); syncBtns();
      }
      world.addEventListener('input', e => { const o = F.editing && byId(F.editing); if (o && o.t === 'text') { o.h = e.target.closest('.mx-ff-o').offsetHeight; drawUI(); } });
      world.addEventListener('keydown', e => {
        if (!F.editing) return;
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); e.stopPropagation(); const id = F.editing; endEdit(); select(byId(id) ? id : null); }
      });
      world.addEventListener('paste', e => { if (!F.editing) return; e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); try { document.execCommand('insertText', false, t); } catch (er) {} });
      world.addEventListener('focusout', () => setTimeout(() => { if (F.editing && !world.contains(document.activeElement)) endEdit(); }, 0));

      /* ---------- 指针：选择/移动/缩放/平移/绘图 ---------- */
      function dragLoop(e, o) {
        const s = sc(), x0 = e.clientX, y0 = e.clientY; let moved = false;
        const mv = ev => {
          const dx = (ev.clientX - x0) / s, dy = (ev.clientY - y0) / s;
          if (!moved && Math.hypot(dx, dy) < (o.thr || 0)) return;
          if (!moved) { moved = true; o.start && o.start(); }
          o.move(dx, dy, ev);
        };
        const up = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); o.end && o.end(moved, ev); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      }
      function move(e, id) {
        const o = byId(id), b0 = JSON.parse(JSON.stringify(o));
        dragLoop(e, { thr: 3,
          start: () => { snap(); stage.classList.add('mx-ff-moving'); },
          move: (dx, dy) => { const z = V().z; o.x = b0.x; o.y = b0.y; if (o.x2 != null) { o.x2 = b0.x2; o.y2 = b0.y2; } shift(o, dx / z, dy / z); moveEl(o); drawUI(); },
          end: moved => { stage.classList.remove('mx-ff-moving'); if (moved) touch(); } });
      }
      function pan(e) {
        const v = V(), x0 = v.x, y0 = v.y;
        dragLoop(e, { thr: 2, start: () => stage.classList.add('mx-ff-panning'), move: (dx, dy) => { v.x = x0 + dx; v.y = y0 + dy; applyView(); },
          end: moved => { stage.classList.remove('mx-ff-panning'); if (moved) saveView(); } });
      }
      function resize(e, hk) {
        const o = F.selObj(); if (!o) return;
        const b0 = Object.assign({}, o);
        dragLoop(e, { thr: 1, start: snap,
          move: (dx, dy, ev) => {
            const z = V().z, wx = dx / z, wy = dy / z;
            if (LINEY[o.t]) { const p = toW(...local(ev)); if (hk === 'p1') { o.x = f1(p[0]); o.y = f1(p[1]); } else { o.x2 = f1(p[0]); o.y2 = f1(p[1]); } }
            else {
              const minW = o.t === 'text' ? 40 : 24, minH = 24;
              let x = b0.x, y = b0.y, w, hh = b0.h;
              if (hk.indexOf('w') >= 0) { w = Math.max(minW, b0.w - wx); x = b0.x + b0.w - w; } else w = Math.max(minW, b0.w + wx);
              if (o.t !== 'text') {
                if (hk.indexOf('n') >= 0) { hh = Math.max(minH, b0.h - wy); y = b0.y + b0.h - hh; } else hh = Math.max(minH, b0.h + wy);
                if (ev.shiftKey) { const k = Math.max(w / b0.w, hh / b0.h); w = b0.w * k; hh = b0.h * k; if (hk.indexOf('w') >= 0) x = b0.x + b0.w - w; if (hk.indexOf('n') >= 0) y = b0.y + b0.h - hh; }
                o.h = f1(hh);
              }
              o.x = f1(x); o.y = f1(y); o.w = f1(w);
            }
            refreshObj(o); drawUI();
          },
          end: moved => { if (moved) touch(); } });
      }
      function stroke(e, sx, sy) {
        const kind = F.tool, pts = [toW(sx, sy).map(f1)], lw = kind === 'marker' ? 12 : 3, op = kind === 'marker' ? .45 : 1;
        draftPath.setAttribute('d', penPath(pts));
        draftPath.style.cssText = 'fill:none;stroke:' + ink(F.penC) + ';stroke-width:' + lw + ';stroke-linecap:round;stroke-linejoin:round;opacity:' + op;
        draft.style.display = 'block';
        dragLoop(e, { thr: 0,
          move: (dx, dy, ev) => { const p = toW(...local(ev)).map(f1), l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * V().z < 2) return; pts.push(p); draftPath.setAttribute('d', penPath(pts)); },
          end: () => {
            draft.style.display = 'none'; draftPath.setAttribute('d', '');
            let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
            snap();
            objs().push({ id: uid('o'), t: 'pen', x: f1(x0), y: f1(y0), w: f1(x1 - x0), h: f1(y1 - y0), c: F.penC, lw, op, pts: pts.map(p => [f1(p[0] - x0), f1(p[1] - y0)]) });
            touch(); renderObjs();
          } });
      }
      function erase(e) {
        let did = false;
        const hit = ev => {
          const el = document.elementFromPoint(ev.clientX, ev.clientY), oEl = el && el.closest ? el.closest('.mx-ff-pen') : null;
          if (!oEl || !world.contains(oEl)) return;
          if (!did) { snap(); did = true; }
          board().objs = objs().filter(o => o.id !== oEl.dataset.id); oEl.remove();
        };
        hit(e);
        dragLoop(e, { thr: 0, move: (dx, dy, ev) => hit(ev), end: () => { if (did) { touch(); renderObjs(); } } });
      }
      stage.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('.mx-ff-fmt')) return;
        closePop();
        const [sx, sy] = local(e);
        if (F.tool) { e.preventDefault(); if (F.tool === 'eraser') erase(e); else stroke(e, sx, sy); return; }
        const hd = e.target.closest('[data-h]');
        if (hd) { e.preventDefault(); resize(e, hd.dataset.h); return; }
        const oEl = e.target.closest('.mx-ff-o');
        if (oEl) {
          const id = oEl.dataset.id;
          if (F.editing === id) return;
          if (F.editing) endEdit();
          e.preventDefault(); select(id); move(e, id); return;
        }
        if (F.editing) endEdit();
        e.preventDefault(); select(null); pan(e);
      });
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        const [sx, sy] = local(e);
        if (e.ctrlKey || e.metaKey) { F.zoomAt(Math.exp(-e.deltaY * .01), sx, sy); return; }
        const v = V(), k = e.deltaMode === 1 ? 16 : 1, horiz = e.shiftKey && !e.deltaX;
        v.x -= (horiz ? e.deltaY : e.deltaX) * k; v.y -= (horiz ? 0 : e.deltaY) * k; applyView(); saveView();
      }, { passive: false });
      stage.addEventListener('dblclick', e => {
        if (F.tool || e.target.closest('.mx-ff-fmt, [data-h]')) return;
        const oEl = e.target.closest('.mx-ff-o');
        if (oEl) { const o = byId(oEl.dataset.id); if (o && BOXY[o.t] && F.editing !== o.id) beginEdit(o.id, true); return; }
        const p = toW(...local(e)); F.addText(p[0], p[1] - 14);
      });
      stage.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (F.tool || e.target.closest('.mx-ff-fmt')) return;
        const pos = S.evPos(e), oEl = e.target.closest('.mx-ff-o');
        const ex = c => () => { try { document.execCommand(c); } catch (er) {} };
        if (oEl && F.editing === oEl.dataset.id) { api.menu([{ label: '剪切', action: ex('cut') }, { label: '拷贝', action: ex('copy') }, { label: '粘贴', action: () => S.pasteText() }, '-', { label: '全选', action: ex('selectAll') }], pos); return; }
        if (oEl) {
          if (F.editing) endEdit();
          select(oEl.dataset.id); const o = F.selObj(); if (!o) return;
          api.menu([BOXY[o.t] ? { label: '编辑文本', action: () => beginEdit(o.id, true) } : null, BOXY[o.t] ? '-' : null,
            { label: '剪切', action: F.cut }, { label: '拷贝', action: F.copy }, { label: '复制', action: F.dup }, '-',
            { label: '移到最前', action: () => F.order('top') }, { label: '前移', action: () => F.order('up') }, { label: '后移', action: () => F.order('down') }, { label: '移到最后', action: () => F.order('bottom') }, '-',
            { label: '删除', action: F.del }], pos);
          return;
        }
        if (F.editing) endEdit();
        select(null);
        const p = toW(...local(e));
        api.menu([{ label: '粘贴', disabled: !F.clip, action: () => F.paste(p[0], p[1]) }, '-',
          { label: '添加便签', action: () => F.addNote(p[0], p[1]) }, { label: '添加文本框', action: () => F.addText(p[0], p[1]) },
          { label: '添加形状', sub: SHAPES.map(([t, n]) => ({ label: n, action: () => F.addShape(t, p[0], p[1]) })) }, '-',
          { label: '缩放以适合', action: F.fit }, { label: data.grid ? '隐藏网格' : '显示网格', action: F.toggleGrid }], pos);
      });
      ui.addEventListener('mousedown', e => { if (e.target.closest('.mx-ff-fmt')) e.preventDefault(); });
      ui.addEventListener('click', e => {
        const b = e.target.closest('[data-f]'); if (!b) return;
        const o = F.selObj(); if (!o) return;
        const f = b.dataset.f;
        if (f === 'dup') { if (F.editing) endEdit(); F.dup(); return; }
        if (f === 'del') { F.editing = null; F.del(); return; }
        const editing = F.editing === o.id;
        if (editing) { const t = liveText(o.id); if (t != null) o.text = t; F.editing = null; }
        snap();
        if (f === 'c') { o.c = b.dataset.v; if (o.t === 'note') F.lastNote = o.c; }
        else if (f === 'fs+') o.fs = Math.min(120, Math.round(o.fs * 1.2));
        else if (f === 'fs-') o.fs = Math.max(8, Math.round(o.fs / 1.2));
        else if (f === 'b') o.b = !o.b;
        else if (f === 'st') o.st = b.dataset.v;
        else if (f === 'lw') { const L = [2, 3, 5, 8, 12]; o.lw = L[(L.indexOf(o.lw) + 1) % L.length]; }
        else if (f === 'head') o.t = o.t === 'arrow' ? 'line' : 'arrow';
        refreshObj(o); touch();
        if (editing) beginEdit(o.id, false); else drawUI();
      });

      /* ---------- 对象操作 ---------- */
      function add(o, wx, wy, edit) {
        const center = wx == null;
        if (center) { const c = toW(stage.clientWidth / 2, stage.clientHeight / 2); wx = c[0]; wy = c[1]; }
        if (F.editing) endEdit();
        if (F.tool) F.setTool(null);
        o.id = uid('o');
        if (LINEY[o.t]) { o.x = f1(wx - 70); o.y = f1(wy); o.x2 = f1(wx + 70); o.y2 = f1(wy); }
        else { o.x = f1(wx - (center ? o.w / 2 : 0)); o.y = f1(wy - (center ? (o.h || 30) / 2 : 0)); }
        for (let k = 0; center && k < 30 && objs().some(q => q.t === o.t && Math.abs(q.x - o.x) < 1 && Math.abs(q.y - o.y) < 1); k++) shift(o, 24, 24);
        snap(); objs().push(o); touch(); renderObjs(); select(o.id);
        if (edit) beginEdit(o.id, false);
      }
      F.addNote = (wx, wy) => add({ t: 'note', w: 170, h: 170, c: F.lastNote || NOTE_C[0], fs: 16, text: '' }, wx, wy, true);
      F.addText = (wx, wy) => add({ t: 'text', w: 220, h: 30, c: 'auto', fs: 18, text: '', b: false }, wx, wy, true);
      F.addShape = (t, wx, wy) => add(LINEY[t] ? { t, c: 'auto', lw: 3 } : { t, w: t === 'rect' || t === 'round' ? 180 : 140, h: t === 'rect' || t === 'round' ? 110 : 140, c: SHAPE_C[6], st: 'fill', fs: 16, text: '' }, wx, wy, false);
      F.dup = function () { const o = F.selObj(); if (!o) return; const c = JSON.parse(JSON.stringify(o)); c.id = uid('o'); shift(c, 24, 24); snap(); objs().push(c); touch(); renderObjs(); select(c.id); };
      F.copy = function () { const o = F.selObj(); if (!o) return; F.clip = JSON.stringify(o); if (o.text) S.setTextClip(o.text); api.refreshMenus(); };
      F.cut = () => { F.copy(); F.del(); };
      F.paste = function (wx, wy) {
        if (!F.clip) return;
        if (F.editing) endEdit();
        const c = JSON.parse(F.clip); c.id = uid('o');
        if (wx != null) { const b = bboxOf(c); shift(c, wx - b.x, wy - b.y); } else shift(c, 24, 24);
        if (wx == null) F.clip = JSON.stringify(c);
        snap(); objs().push(c); touch(); renderObjs(); select(c.id);
      };
      F.del = function () { const o = F.selObj(); if (!o) return; F.editing = null; snap(); board().objs = objs().filter(x => x !== o); F.sel = null; touch(); renderObjs(); syncBtns(); };
      F.order = function (k) {
        const o = F.selObj(); if (!o) return;
        if (F.editing) endEdit();
        const a = objs(), i = a.indexOf(o);
        snap(); a.splice(i, 1);
        a.splice(k === 'top' ? a.length : k === 'bottom' ? 0 : k === 'up' ? Math.min(a.length, i + 1) : Math.max(0, i - 1), 0, o);
        touch(); renderObjs();
      };

      /* ---------- 绘图工具条 ---------- */
      function renderPens() {
        const nm = { pen: '钢笔', marker: '马克笔', eraser: '橡皮擦' };
        pens.innerHTML = ['pen', 'marker', 'eraser'].map(k => '<button class="mx-ff-tool' + (F.tool === k ? ' mx-on' : '') + '" data-p="' + k + '" title="' + nm[k] + '" style="--c:' + ink(F.penC) + '">' + TOOL_IC[k] + '</button>').join('') +
          '<i></i>' + INK.map(c => '<button class="mx-ff-dot' + (c === F.penC ? ' mx-on' : '') + '" data-pc="' + c + '" style="--c:' + ink(c) + '"></button>').join('') +
          '<i></i><button class="mx-btn mx-small mx-ff-done" data-p="done">完成</button>';
      }
      pens.addEventListener('click', e => {
        const p = e.target.closest('[data-p]'), c = e.target.closest('[data-pc]');
        if (c) { F.penC = c.dataset.pc; if (F.tool === 'eraser') F.tool = 'pen'; F.setTool(F.tool); return; }
        if (p) F.setTool(p.dataset.p === 'done' ? null : p.dataset.p);
      });
      F.setTool = function (t) {
        if (F.editing) endEdit();
        F.tool = t || null; if (t) F.sel = null;
        pens.classList.toggle('mx-on', !!t); stage.classList.toggle('mx-ff-drawing', !!t); stage.classList.toggle('mx-ff-erasing', t === 'eraser');
        api.toolbar.querySelector('[data-a="pen"]').classList.toggle('mx-on', !!t);
        renderPens(); drawUI(); api.refreshMenus();
      };

      /* ---------- 工具栏 ---------- */
      function shapePop(anchor) {
        if (pop) { closePop(); return; }
        const prev = t => LINEY[t] ? '<path d="M4 24 23 5" style="fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round"/>' + (t === 'arrow' ? '<path d="M25.5 2.5 23.6 11 17 4.4Z" style="fill:currentColor"/>' : '')
          : '<path transform="translate(0 ' + (t === 'rect' || t === 'round' ? 5 : 0) + ')" d="' + shapePath(t, 28, t === 'rect' || t === 'round' ? 18 : 28) + '" style="fill:currentColor"/>';
        const el = h('<div class="mx-ff-shpop">' + SHAPES.map(([t, n]) => '<button data-s="' + t + '"><svg viewBox="0 0 28 28" width="28" height="28">' + prev(t) + '</svg><span>' + n + '</span></button>').join('') + '</div>');
        el.addEventListener('click', e => { const s = e.target.closest('[data-s]'); if (s) { closePop(); F.addShape(s.dataset.s); } });
        pop = OSSim.u.popup(el, { anchor, side: 'bottom', align: 'center', gap: 6 }, { container: S.el.pop, onClose: () => { pop = null; } });
      }
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'note') F.addNote(); else if (a === 'text') F.addText(); else if (a === 'shape') shapePop(b);
        else if (a === 'pen') F.setTool(F.tool ? null : 'pen');
        else if (a === 'undo') F.undo(); else if (a === 'redo') F.redo(); else if (a === 'export') F.exportPng();
        else if (a === 'zoom') api.menu([.5, .75, 1, 1.25, 1.5, 2, 4].map(z => ({ label: z * 100 + '%', checked: Math.abs(V().z - z) < .005, action: () => F.zoomTo(z) }))
          .concat(['-', { label: '放大', key: '⌘+', action: () => F.zoomBy(1.25) }, { label: '缩小', key: '⌘-', action: () => F.zoomBy(.8) }, { label: '缩放以适合', key: '⌘1', action: F.fit }]), { anchor: b, side: 'bottom', align: 'start', gap: 2 });
      });

      /* ---------- 看板列表 ---------- */
      function when(t) { const d = new Date(t), s0 = new Date(); s0.setHours(0, 0, 0, 0); return t >= s0.getTime() ? fmtDate(d, 'HH:mm') : t >= s0.getTime() - DAY ? '昨天' : fmtDate(d, 'YYYY/M/D'); }
      function thumb(b) {
        const bb = unionBox(b.objs); if (!bb) return '';
        const pad = Math.max(16, Math.max(bb.w, bb.h) * .06), ns = ' vector-effect="non-scaling-stroke"';
        return '<svg viewBox="' + f1(bb.x - pad) + ' ' + f1(bb.y - pad) + ' ' + f1(bb.w + pad * 2) + ' ' + f1(bb.h + pad * 2) + '" width="46" height="32">' + b.objs.map(o => {
          if (o.t === 'note') return '<rect x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" style="fill:' + o.c + '"/>';
          if (o.t === 'text') return '<rect x="' + o.x + '" y="' + o.y + '" width="' + Math.min(o.w, Math.max(1, (o.text || '').split('\n')[0].length) * o.fs) + '" height="' + o.fs * .8 + '" style="fill:' + ink(o.c) + ';opacity:.6"/>';
          if (SHAPE[o.t]) return '<path transform="translate(' + o.x + ' ' + o.y + ')" d="' + shapePath(o.t, o.w, o.h) + '" style="' + (o.st === 'line' ? 'fill:none;stroke:' + o.c + ';stroke-width:1' : 'fill:' + o.c) + '"' + ns + '/>';
          if (LINEY[o.t]) return '<path d="M' + o.x + ' ' + o.y + 'L' + o.x2 + ' ' + o.y2 + '" style="stroke:' + ink(o.c) + ';stroke-width:1"' + ns + '/>';
          if (o.t === 'pen') return '<path transform="translate(' + o.x + ' ' + o.y + ')" d="' + penPath(o.pts) + '" style="fill:none;stroke:' + ink(o.c) + ';stroke-width:1"' + ns + '/>';
          return '';
        }).join('') + '</svg>';
      }
      function renderBoards() {
        boardsEl.innerHTML = data.boards.map(b => '<div class="mx-sb-item mx-ff-bi' + (b.id === data.cur ? ' mx-sel' : '') + '" data-b="' + b.id + '"><span class="mx-ff-thumb">' + thumb(b) + '</span><span class="mx-ff-bt"><span class="mx-sb-label">' + esc(b.name) + '</span><small>' + when(b.mtime) + '</small></span></div>').join('');
        titleEl.textContent = board().name; subEl.textContent = '编辑于 ' + when(board().mtime);
        api.setTitle(board().name);
      }
      function showBoard(id) {
        if (F.editing) endEdit();
        closePop();
        data.cur = id; F.sel = null;
        if (F.tool) F.setTool(null);
        save(); renderBoards(); renderObjs(); applyView(); syncBtns();
      }
      const nextName = base => { let n = base, i = 2; while (data.boards.some(b => b.name === n)) n = base + ' ' + (i++); return n; };
      F.newBoard = function () { const b = { id: uid('b'), name: nextName('未命名看板'), mtime: Date.now(), view: { x: 60, y: 60, z: 1 }, objs: [] }; data.boards.unshift(b); showBoard(b.id); };
      F.dupBoard = function (id) {
        const s = data.boards.find(b => b.id === (id || data.cur)); if (!s) return;
        const b = JSON.parse(JSON.stringify(s)); b.id = uid('b'); b.name = nextName(s.name + ' 副本'); b.mtime = Date.now(); b.objs.forEach(o => { o.id = uid('o'); });
        data.boards.splice(data.boards.indexOf(s) + 1, 0, b); showBoard(b.id);
      };
      F.renameBoard = async function (id) {
        const b = data.boards.find(x => x.id === (id || data.cur)); if (!b) return;
        const r = await api.alert({ title: '重新命名看板', input: { value: b.name }, buttons: ['好', { label: '取消', cancel: true }] });
        if (r.index !== 0 || !r.value || !r.value.trim()) return;
        b.name = r.value.trim().slice(0, 60); save(); renderBoards();
      };
      F.delBoard = async function (id) {
        const b = data.boards.find(x => x.id === (id || data.cur)); if (!b) return;
        const r = await api.alert({ title: '要删除看板"' + b.name + '"吗？', message: '看板上的所有内容都会被删除，此操作无法撤销。', buttons: [{ label: '删除', danger: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        data.boards = data.boards.filter(x => x !== b); delete stacks[b.id];
        if (!data.boards.length) data.boards.push({ id: uid('b'), name: '未命名看板', mtime: Date.now(), view: { x: 60, y: 60, z: 1 }, objs: [] });
        showBoard(data.cur === b.id || !data.boards.some(x => x.id === data.cur) ? data.boards[0].id : data.cur);
      };
      boardsEl.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b && b.dataset.b !== data.cur) showBoard(b.dataset.b); });
      boardsEl.addEventListener('dblclick', e => { const b = e.target.closest('[data-b]'); if (b) F.renameBoard(b.dataset.b); });
      boardsEl.addEventListener('contextmenu', e => {
        e.preventDefault(); const b = e.target.closest('[data-b]'); if (!b) return; const id = b.dataset.b;
        api.menu([{ label: '打开', action: () => showBoard(id) }, { label: '重新命名…', action: () => F.renameBoard(id) }, { label: '复制', action: () => F.dupBoard(id) }, '-',
          { label: '导出为 PNG…', action: () => { showBoard(id); F.exportPng(); } }, '-', { label: '删除…', action: () => F.delBoard(id) }], S.evPos(e));
      });
      body.querySelector('.mx-ff-newb').addEventListener('click', () => F.newBoard());

      /* ---------- 导出 PNG（canvas 重绘） ---------- */
      function wrapLines(c, text, maxW) {
        const out = [];
        String(text || '').split('\n').forEach(par => {
          let line = '';
          for (const ch of par) { if (line && c.measureText(line + ch).width > maxW) { out.push(line); line = ch === ' ' ? '' : ch; } else line += ch; }
          out.push(line);
        });
        return out;
      }
      function drawText(c, text, x, y, w, hh, fs, color, weight, center) {
        if (!text) return;
        c.save();
        c.font = (weight || 400) + ' ' + fs + 'px ' + FONT; c.fillStyle = color; c.textBaseline = 'top';
        const lines = wrapLines(c, text, w), lh = fs * 1.3;
        let yy = center ? y + Math.max(0, (hh - lines.length * lh) / 2) : y;
        c.beginPath(); c.rect(x - 4, y - 4, w + 8, hh + 8); c.clip();
        lines.forEach(l => { const lw = c.measureText(l).width; c.fillText(l, center ? x + (w - lw) / 2 : x, yy + (lh - fs) / 2); yy += lh; });
        c.restore();
      }
      const solid = c => c === 'auto' ? '#1d1d1f' : c;
      function drawObj(c, o) {
        c.save();
        if (o.t === 'note') {
          c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillStyle = o.c; c.fillRect(o.x, o.y, o.w, o.h);
          c.shadowColor = 'transparent'; drawText(c, o.text, o.x + 12, o.y + 12, o.w - 24, o.h - 24, o.fs, '#1d1d1f', 400, true);
        } else if (o.t === 'text') drawText(c, o.text, o.x + 4, o.y + 2, o.w - 8, Math.max(o.h - 4, o.fs * 1.3), o.fs, solid(o.c), o.b ? 700 : 400, false);
        else if (SHAPE[o.t]) {
          c.translate(o.x, o.y); const p = new Path2D(shapePath(o.t, o.w, o.h));
          if (o.st === 'line') { c.strokeStyle = o.c; c.lineWidth = 3; c.stroke(p); } else { c.fillStyle = o.c; c.fill(p); }
          drawText(c, o.text, 10, 10, o.w - 20, o.h - 20, o.fs, shapeText(o) || '#1d1d1f', 400, true);
        } else if (LINEY[o.t]) {
          const g = lineGeom(o), col = solid(o.c); c.translate(g.x, g.y);
          c.strokeStyle = col; c.lineWidth = o.lw; c.lineCap = 'round'; c.stroke(new Path2D(g.d));
          if (g.head) { const hp = new Path2D(g.head); c.fillStyle = col; c.lineJoin = 'round'; c.lineWidth = 1.5; c.fill(hp); c.stroke(hp); }
        } else if (o.t === 'pen') {
          c.translate(o.x, o.y); c.globalAlpha = o.op || 1; c.strokeStyle = solid(o.c); c.lineWidth = o.lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(penPath(o.pts)));
        }
        c.restore();
      }
      F.exportPng = function () {
        if (F.editing) endEdit();
        const b = board(), bb = unionBox(b.objs);
        if (!bb) { api.alert({ title: '无法导出空白看板', message: '请先在看板上添加一些内容。' }); return; }
        const pad = 40, W = bb.w + pad * 2, H = bb.h + pad * 2, k = Math.min(2, 8000 / Math.max(W, H));
        const cv = document.createElement('canvas'); cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
        const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.translate(pad - bb.x, pad - bb.y);
        b.objs.forEach(o => drawObj(c, o));
        const dir = '/Users/user/Desktop';
        try {
          const name = S.fs.uniqueName(dir, b.name.replace(/[\/:]/g, '-'), '.png'), path = dir + '/' + name;
          S.fs.write(path, cv.toDataURL('image/png'), { mime: 'image/png' });
          api.notify({ title: '已导出看板', body: '"' + name + '"已存储到桌面。', action: () => S.reveal(path) });
        } catch (er) { api.alert({ title: '无法导出看板', message: String(er && er.message || er) }); }
      };

      /* ---------- 键盘 ---------- */
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || NS.ui.menuOpen() || F.editing) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        const cmd = e.metaKey || e.ctrlKey;
        if (cmd && !e.altKey && e.key === '=') { e.preventDefault(); F.zoomBy(1.25); return; }
        if (cmd || e.altKey) return;
        if (e.key === 'Escape') { if (F.tool) F.setTool(null); else if (F.sel) select(null); return; }
        const o = F.selObj(); if (!o) return;
        if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); F.del(); }
        else if (e.key === 'Enter' && BOXY[o.t]) { e.preventDefault(); beginEdit(o.id, false); }
        else if (/^Arrow/.test(e.key)) {
          e.preventDefault();
          const d = e.shiftKey ? 10 : 1;
          snap(); shift(o, e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0);
          moveEl(o); drawUI(); touch();
        }
      });
      api.on('resize', () => drawUI());
      api.cleanup(() => { if (F.editing) { const o = byId(F.editing), t = liveText(F.editing); if (o && t != null) o.text = t; } save.flush(); });

      renderBoards(); renderPens(); renderObjs(); applyView(); syncBtns();
    }
  });
})();
