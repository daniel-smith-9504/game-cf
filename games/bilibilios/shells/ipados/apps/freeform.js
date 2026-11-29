/* iPadOS · 无边记：无限画布看板（画笔/马克笔/荧光笔/橡皮/套索/形状/文字/便签/图片）、撤销重做、缩放平移、多看板、导出 PNG */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  /* ---------- 图标 ---------- */
  [['ff-undo', 's:M9 5L4 10l5 5|s:M4 10h9.5a6 6 0 0 1 0 12H10'], ['ff-redo', 's:M15 5l5 5-5 5|s:M20 10h-9.5a6 6 0 0 0 0 12H14'],
    ['ff-lasso', 's:M12 4C6.5 4 3 6.5 3 9.5S6.5 15 12 15s9-2.5 9-5.5S17.5 4 12 4z|s:M8 14.5c-.5 2 .5 4 3 5'],
    ['ff-hand', 's:M8 12V6a1.5 1.5 0 0 1 3 0v5|s:M11 11V4.5a1.5 1.5 0 0 1 3 0V11|s:M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2 7-6 7-3 0-4.5-1.5-6-4l-2-3a1.5 1.5 0 0 1 2.5-1.5L8 14'],
    ['ff-marker', 's:M4 20l3-1 11-11-2-2L5 17z|s:M14 6l4 4|s:M4 21h8'], ['ff-hl', 'f:M5 19l2-5 9-9 3 3-9 9z|s:M4 21h10'],
    ['ff-eraser', 's:M4 15l8-9a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-5 5H8z|s:M9 10l6 6|s:M13 20h8'], ['ff-shape', 'r:3,3,11,11,1.5|c:15.5,15.5,5.5'],
    ['ff-text', 's:M5 6V4h14v2|s:M12 4v16|s:M9 20h6'], ['ff-note', 's:M4 4h16v10l-6 6H4z|s:M14 20v-6h6'],
    ['ff-fit', 's:M4 9V4h5|s:M20 9V4h-5|s:M4 15v5h5|s:M20 15v5h-5']].forEach(a => NS.sfDefine(a[0], a[1]));

  const INK = ['auto', '#007aff', '#ff3b30', '#34c759', '#ff9500', '#af52de', '#ffcc00', '#8e8e93'];
  const NOTE_C = ['#ffe680', '#ffb3c1', '#a6e3a1', '#a5d8ff', '#d0bfff', '#ffd8a8'];
  const FONT = '-apple-system, "OSSim Inter", "PingFang SC", sans-serif';
  const ink = (c, dark) => c === 'auto' ? (dark ? '#f2f2f7' : '#1c1c1e') : c;
  const WIDTHS = { pen: [2, 4, 8], marker: [8, 14, 22], hl: [16, 26, 40] };

  /* ---------- 几何 ---------- */
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function inPoly(x, y, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
      const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  /* 文字换行（逐字，英文按空格优先） */
  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach(par => {
      let line = '';
      for (const ch of par) {
        if (ctx.measureText(line + ch).width > maxW && line) {
          const sp = line.lastIndexOf(' ');
          if (ch !== ' ' && sp > 0 && /[A-Za-z0-9]/.test(ch)) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; } else { out.push(line); line = ch === ' ' ? '' : ch; }
        } else line += ch;
      }
      out.push(line);
    });
    return out;
  }
  const mctx = document.createElement('canvas').getContext('2d');
  function textH(it) {
    mctx.font = '500 ' + it.size + 'px ' + FONT;
    return wrapLines(mctx, it.text || ' ', it.w).length * it.size * 1.32;
  }
  function bounds(it) {
    if (it.t === 's') {
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const p = it.pts;
      for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); }
      return { x: a - it.w / 2, y: b - it.w / 2, w: c - a + it.w, h: d - b + it.w };
    }
    if (it.t === 'text') return { x: it.x, y: it.y, w: it.w, h: textH(it) };
    if (it.t === 'note' || it.t === 'img') return { x: it.x, y: it.y, w: it.w, h: it.h };
    const x = Math.min(it.x1, it.x2), y = Math.min(it.y1, it.y2), p = it.w / 2 + (it.t === 'arrow' ? 8 : 0);
    return { x: x - p, y: y - p, w: Math.abs(it.x2 - it.x1) + p * 2, h: Math.abs(it.y2 - it.y1) + p * 2 };
  }
  function hit(it, x, y, tol) {
    if (it.t === 's') {
      const p = it.pts, r = it.w / 2 + tol;
      if (p.length === 2) return Math.hypot(x - p[0], y - p[1]) <= r;
      for (let i = 0; i < p.length - 2; i += 2) if (segDist(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= r) return true;
      return false;
    }
    if (it.t === 'line' || it.t === 'arrow') return segDist(x, y, it.x1, it.y1, it.x2, it.y2) <= it.w / 2 + tol;
    const b = bounds(it);
    const inb = x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
    if (it.t === 'rect' || it.t === 'ellipse') {
      const g = tol + it.w + 2;
      return inb && !(x > b.x + g && x < b.x + b.w - g && y > b.y + g && y < b.y + b.h - g);
    }
    return inb;
  }

  /* ---------- 绘制 ---------- */
  const imgCache = new Map();
  function getImg(it, repaint) {
    let e = imgCache.get(it.id);
    if (!e || e.src !== it.src) {
      const im = new Image(); e = { src: it.src, im, ok: false }; imgCache.set(it.id, e);
      im.onload = () => { e.ok = true; repaint && repaint(); }; im.src = it.src;
    }
    return e.ok ? e.im : null;
  }
  function strokePath(ctx, p) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    if (p.length === 2) { ctx.lineTo(p[0] + 0.01, p[1]); return; }
    for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    ctx.lineTo(p[p.length - 2], p[p.length - 1]);
  }
  function drawItem(ctx, it, dark, repaint) {
    ctx.save();
    if (it.t === 's') {
      ctx.strokeStyle = ink(it.c, dark); ctx.lineWidth = it.w; ctx.lineJoin = 'round';
      if (it.k === 'hl') { ctx.globalAlpha = 0.38; ctx.lineCap = 'butt'; ctx.globalCompositeOperation = dark ? 'screen' : 'multiply'; } else ctx.lineCap = 'round';
      strokePath(ctx, it.pts); ctx.stroke();
    } else if (it.t === 'line' || it.t === 'arrow') {
      ctx.strokeStyle = ink(it.c, dark); ctx.lineWidth = it.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(it.x1, it.y1); ctx.lineTo(it.x2, it.y2); ctx.stroke();
      if (it.t === 'arrow') {
        const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), L = 10 + it.w * 2.2;
        ctx.beginPath(); ctx.moveTo(it.x2 - Math.cos(a - 0.45) * L, it.y2 - Math.sin(a - 0.45) * L); ctx.lineTo(it.x2, it.y2); ctx.lineTo(it.x2 - Math.cos(a + 0.45) * L, it.y2 - Math.sin(a + 0.45) * L); ctx.stroke();
      }
    } else if (it.t === 'rect' || it.t === 'ellipse') {
      const b = { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) };
      ctx.strokeStyle = ink(it.c, dark); ctx.lineWidth = it.w; ctx.lineJoin = 'round'; ctx.beginPath();
      if (it.t === 'rect') { if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(10, b.w / 4, b.h / 4)); else ctx.rect(b.x, b.y, b.w, b.h); } else ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 7);
      ctx.stroke();
    } else if (it.t === 'text') {
      ctx.fillStyle = ink(it.c, dark); ctx.font = '500 ' + it.size + 'px ' + FONT; ctx.textBaseline = 'top';
      wrapLines(ctx, it.text, it.w).forEach((l, i) => ctx.fillText(l, it.x, it.y + i * it.size * 1.32 + it.size * 0.1));
    } else if (it.t === 'note') {
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; ctx.fillStyle = it.c;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(it.x, it.y, it.w, it.h, 6); else ctx.rect(it.x, it.y, it.w, it.h); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#2a2a2c'; ctx.font = '500 ' + it.size + 'px ' + FONT; ctx.textBaseline = 'top';
      ctx.beginPath(); ctx.rect(it.x, it.y, it.w, it.h); ctx.clip();
      wrapLines(ctx, it.text, it.w - 24).forEach((l, i) => ctx.fillText(l, it.x + 12, it.y + 12 + i * it.size * 1.32));
    } else if (it.t === 'img') {
      const im = getImg(it, repaint);
      if (im) { ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.drawImage(im, it.x, it.y, it.w, it.h); }
      else { ctx.fillStyle = 'rgba(128,128,128,.25)'; ctx.fillRect(it.x, it.y, it.w, it.h); }
    }
    ctx.restore();
  }
  function contentBounds(items) {
    if (!items.length) return null;
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    items.forEach(it => { const r = bounds(it); a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.w); d = Math.max(d, r.y + r.h); });
    return { x: a, y: b, w: c - a, h: d - b };
  }
  /* 导出/缩略图：把全部内容画到一张白底图上 */
  function renderImage(items, maxW, maxH, margin, scaleCap) {
    const bb = contentBounds(items) || { x: 0, y: 0, w: 400, h: 300 };
    const sc = Math.min(maxW / (bb.w + margin * 2), maxH / (bb.h + margin * 2), scaleCap || 2);
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round((bb.w + margin * 2) * sc)); cv.height = Math.max(1, Math.round((bb.h + margin * 2) * sc));
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    c.scale(sc, sc); c.translate(margin - bb.x, margin - bb.y);
    items.forEach(it => drawItem(c, it, false));
    return cv;
  }
  const uid = p => U.uid(p || 'f');

  /* ---------- 种子看板 ---------- */
  function wave(x, y, len, amp, n, seed) {
    const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(x + t * len, y + Math.sin(t * 9 + seed) * amp * (0.6 + 0.4 * Math.sin(t * 3))); } return p;
  }
  function circlePts(cx, cy, rx, ry, n) {
    const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2.1 - 1; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } return p;
  }
  function seedBoards() {
    const S = (pts, c, w, k) => ({ id: uid(), t: 's', pts, c, w: w || 4, k: k || 'pen' });
    const N = (x, y, c, text, w, h) => ({ id: uid(), t: 'note', x, y, w: w || 190, h: h || 160, c, text, size: 19 });
    const T = (x, y, text, size, c, w) => ({ id: uid(), t: 'text', x, y, w: w || 520, text, c: c || 'auto', size: size || 28 });
    const Sh = (t, x1, y1, x2, y2, c, w) => ({ id: uid(), t, x1, y1, x2, y2, c: c || 'auto', w: w || 3 });
    const now = Date.now();
    return [
      { id: uid('b'), name: '周末杭州行', t: now - 3600e3 * 5, view: { x: 40, y: 20, z: 1 }, items: [
        T(60, 50, '周末杭州行 · 行程板', 40, 'auto', 700), S(wave(62, 104, 430, 4, 40, 1), '#ff9500', 5, 'marker'),
        N(60, 160, '#ffe680', '周六 09:00\n高铁出发\n中午：楼外楼 西湖醋鱼'), N(290, 190, '#a5d8ff', '周六下午\n西湖苏堤骑行\n带防晒 / 充电宝'), N(520, 160, '#a6e3a1', '周日\n龙井村喝茶\n16:30 返程'),
        Sh('rect', 40, 380, 440, 520, '#007aff', 3), T(60, 400, '预算：高铁 2×73，住宿 ¥420，餐饮 ¥300，合计约 ¥870', 20, 'auto', 380),
        Sh('arrow', 480, 450, 640, 450, '#ff3b30', 4), N(650, 390, '#ffb3c1', '别忘了订民宿！\n周五之前', 180, 130),
        S(circlePts(150, 275, 110, 30, 30).map((v, i) => v), '#ff3b30', 3), S(wave(100, 590, 360, 3, 30, 4), '#34c759', 14, 'hl'), T(100, 560, '拍照打卡点：断桥 · 雷峰塔 · 曲院风荷', 22, 'auto', 420)] },
      { id: uid('b'), name: '产品头脑风暴', t: now - 86400e3 * 2, view: { x: 60, y: 40, z: 1 }, items: [
        T(60, 40, '新功能想法', 38, '#af52de', 500),
        N(60, 120, '#ffe680', '离线模式\n无网也能记笔记', 180, 140), N(270, 120, '#d0bfff', '深色主题\n跟随系统切换', 180, 140), N(480, 120, '#ffd8a8', '多人协作\n实时同步光标', 180, 140),
        Sh('ellipse', 240, 330, 520, 450, '#007aff', 3), T(290, 372, '优先级最高', 26, '#007aff', 220), Sh('line', 150, 270, 300, 340, 'auto', 3), Sh('line', 360, 270, 380, 330, 'auto', 3)] },
      { id: uid('b'), name: '空白画板', t: now - 86400e3 * 9, view: { x: 0, y: 0, z: 1 }, items: [] }
    ];
  }
  const thumbOf = items => { try { return renderImage(items, 360, 270, 24, 1).toDataURL('image/jpeg', 0.7); } catch (e) { return ''; } };
  const INK_NAMES = ['自动', '蓝色', '红色', '绿色', '橙色', '紫色', '黄色', '灰色'], NOTE_NAMES = ['黄色', '粉色', '绿色', '蓝色', '紫色', '橙色'];
  const TOOLS = [['select', 'ff-lasso', '选择（套索）'], ['hand', 'ff-hand', '平移'], ['pen', 'pencil', '钢笔'], ['marker', 'ff-marker', '马克笔'], ['hl', 'ff-hl', '荧光笔'],
    ['eraser', 'ff-eraser', '橡皮'], ['shape', 'ff-shape', '形状'], ['text', 'ff-text', '文字'], ['note', 'ff-note', '便签'], ['image', 'photo', '图片']];
  const KINDS = [['rect', '矩形'], ['ellipse', '椭圆'], ['line', '直线'], ['arrow', '箭头']];
  const cloneItems = a => a.map(o => Object.assign({}, o));

  NS.defineApp({
    id: 'freeform', name: '无边记', category: '效率', statusBar: 'auto', bg: 'var(--ipados-bg)',
    render(view, api) {
      const store = api.store, ui = api.ui;
      let index = store.get('index', null);
      if (!index) {
        index = seedBoards().map(b => { store.set('b.' + b.id, { items: b.items, view: b.view }); return { id: b.id, name: b.name, t: b.t, th: thumbOf(b.items), n: b.items.length }; });
        store.set('index', index);
      }
      const saveIndex = () => { try { store.set('index', index); } catch (e) { api.toast('存储空间不足', { icon: 'exclamation-circle-fill' }); } };

      view.innerHTML = '<div class="ff"><div class="ff-list"><div class="ff-lhead"><h1>无边记</h1><button class="ff-new pd-btn">' + NS.sf('plus', { size: 20, weight: 2.4 }) + '<span>新建看板</span></button></div><div class="ff-grid"></div></div>' +
        '<div class="ff-edit"><div class="ff-top"><button class="pd-btn ff-back">' + NS.sf('chevron-left', { size: 22, weight: 2.6 }) + '<span>看板</span></button><button class="ff-title pd-btn"></button><div class="ff-tr"></div></div>' +
        '<div class="ff-stage"><canvas class="ff-cv"></canvas><div class="ff-selbar"></div><textarea class="ff-ta" spellcheck="false"></textarea></div>' +
        '<div class="ff-zoom"><button data-z="out">' + NS.sf('minus', { size: 16, weight: 2.4 }) + '</button><button data-z="reset" class="ff-pct">100%</button><button data-z="in">' + NS.sf('plus', { size: 16, weight: 2.4 }) + '</button><button data-z="fit">' + NS.sf('ff-fit', { size: 17, weight: 2 }) + '</button></div>' +
        '<div class="ff-opts"></div><div class="ff-dock"></div></div></div>';
      const $ = s => U.q(s, view);
      const root = $('.ff'), listEl = $('.ff-list'), grid = $('.ff-grid'), edit = $('.ff-edit'), cv = $('.ff-cv'), stage = $('.ff-stage'), ta = $('.ff-ta'),
        selbar = $('.ff-selbar'), optsEl = $('.ff-opts'), dockEl = $('.ff-dock'), titleEl = $('.ff-title'), pctEl = $('.ff-pct'), ctx = cv.getContext('2d');

      /* ---------- 状态 ---------- */
      let cur = null, items = [], vw = { x: 0, y: 0, z: 1 }, hist = [], hi = 0, sel = [], tool = 'pen', kind = 'rect', color = 'auto', wIdx = 1, noteColor = NOTE_C[0], textSize = 32;
      let g = null, preview = null, lasso = null, eraserAt = null, editing = null, pendingNew = false, saveT = 0, dirty = false, space = false, W = 0, H = 0, raf = 0;
      const ptrs = new Map();
      const meta = () => index.find(b => b.id === cur);

      /* ---------- 看板列表 ---------- */
      function paintList() {
        const arr = index.slice().sort((a, b) => b.t - a.t);
        grid.innerHTML = arr.length ? arr.map(b => '<div class="ff-card" data-id="' + b.id + '"><div class="ff-thumb">' + (b.th ? '<img alt="" src="' + b.th + '">' : '') + (b.n ? '' : '<span class="ff-blank">空白</span>') + '</div>' +
          '<div class="ff-cmeta"><div><b>' + U.esc(b.name) + '</b><small>' + NS.relTime(b.t) + ' · ' + b.n + ' 个对象</small></div><button class="ff-more pd-btn" data-id="' + b.id + '">' + NS.sf('ellipsis-circle', { size: 24, weight: 1.6 }) + '</button></div></div>').join('')
          : ui.empty('ff-note', '没有看板', '点按右上角“新建看板”开始创作');
      }
      function newBoard(name) {
        const b = { id: uid('b'), name: name || '无标题看板', t: Date.now(), th: '', n: 0 };
        index.push(b); store.set('b.' + b.id, { items: [], view: { x: 0, y: 0, z: 1 } }); saveIndex(); return b;
      }
      function askName(title, val, ok) {
        api.alert({ title, input: { placeholder: '看板名称', value: val }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => { v = (v || '').trim(); if (v) ok(v); } }] });
      }
      $('.ff-new').addEventListener('click', () => askName('新建看板', '无标题看板', v => { openBoard(newBoard(v).id); }));
      grid.addEventListener('click', e => {
        const more = e.target.closest('.ff-more');
        if (more) {
          e.stopPropagation(); const id = more.getAttribute('data-id'), b = index.find(x => x.id === id);
          api.menu(more, [
            { title: '重命名', icon: 'pencil', onTap: () => askName('重命名看板', b.name, v => { b.name = v; saveIndex(); paintList(); }) },
            { title: '复制', icon: 'square-on-square', onTap: () => { const d = store.get('b.' + id, { items: [], view: vw }); const nb = newBoard(b.name + ' 副本'); store.set('b.' + nb.id, d); nb.th = b.th; nb.n = b.n; saveIndex(); paintList(); } },
            '-', { title: '删除', icon: 'trash', danger: true, onTap: () => confirmDelete(id) }]);
          return;
        }
        const c = e.target.closest('.ff-card'); if (c) openBoard(c.getAttribute('data-id'));
      });
      function confirmDelete(id) {
        const b = index.find(x => x.id === id);
        api.alert({ title: '删除“' + b.name + '”？', message: '此看板及其全部内容将被删除，无法恢复。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
          index = index.filter(x => x.id !== id); store.del('b.' + id); saveIndex();
          if (cur === id) { cur = null; closeBoard(true); } else paintList();
        } }] });
      }

      /* ---------- 打开 / 关闭 ---------- */
      function openBoard(id) {
        const d = store.get('b.' + id, { items: [], view: { x: 0, y: 0, z: 1 } });
        cur = id; items = d.items || []; vw = Object.assign({ x: 0, y: 0, z: 1 }, d.view); hist = [cloneItems(items)]; hi = 0; sel = []; g = null; preview = null; editing = null; dirty = false;
        titleEl.textContent = meta().name; root.classList.add('is-edit');
        setTool(tool === 'image' ? 'pen' : tool);
        requestAnimationFrame(() => { sizeCanvas(); if (!d.view && items.length) fit(); paintTop(); render(); });
      }
      function closeBoard(deleted) {
        finishEdit(); if (cur && !deleted) { saveNow(true); } cur = null; root.classList.remove('is-edit'); paintList();
      }
      $('.ff-back').addEventListener('click', () => closeBoard());

      /* ---------- 保存 / 历史 ---------- */
      function saveNow(thumb) {
        if (!cur) return; clearTimeout(saveT); saveT = 0;
        const b = meta(); if (!b) return;
        try { store.set('b.' + cur, { items, view: { x: Math.round(vw.x), y: Math.round(vw.y), z: vw.z } }); } catch (e) { api.toast('存储空间不足，部分内容未保存', { icon: 'exclamation-circle-fill' }); }
        if (dirty) { b.t = Date.now(); dirty = false; }
        b.n = items.length; if (thumb) b.th = thumbOf(items); saveIndex();
      }
      const scheduleSave = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(() => saveNow(false), 500); };
      function commit() {
        hist = hist.slice(0, hi + 1); hist.push(cloneItems(items)); if (hist.length > 80) hist.shift(); hi = hist.length - 1;
        sel = sel.filter(id => items.some(i => i.id === id)); scheduleSave(); paintTop(); render();
      }
      function undo() { finishEdit(); if (hi > 0) { hi--; items = cloneItems(hist[hi]); sel = sel.filter(id => items.some(i => i.id === id)); scheduleSave(); paintTop(); render(); } }
      function redo() { finishEdit(); if (hi < hist.length - 1) { hi++; items = cloneItems(hist[hi]); sel = sel.filter(id => items.some(i => i.id === id)); scheduleSave(); paintTop(); render(); } }

      /* ---------- 画布尺寸与渲染 ---------- */
      function sizeCanvas() {
        W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
        const d = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        root.classList.toggle('ff-compact', root.clientWidth < 640); root.classList.toggle('ff-mid', root.clientWidth < 960);
        render();
      }
      const ro = new ResizeObserver(() => sizeCanvas()); ro.observe(root); api.cleanup(() => ro.disconnect());
      const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
      function selBounds() { return contentBounds(items.filter(i => sel.includes(i.id))); }
      function render() {
        if (!cur || !W) return;
        const dark = api.isDark(), d = cv.width / W;
        ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = dark ? '#1c1c1e' : '#fcfcfd'; ctx.fillRect(0, 0, W, H);
        const sp = 32 * vw.z;
        if (sp > 9) {
          ctx.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)';
          const ox = ((vw.x % sp) + sp) % sp, oy = ((vw.y % sp) + sp) % sp;
          for (let x = ox; x < W; x += sp) for (let y = oy; y < H; y += sp) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
        ctx.save(); ctx.translate(vw.x, vw.y); ctx.scale(vw.z, vw.z);
        const vx0 = -vw.x / vw.z, vy0 = -vw.y / vw.z, vx1 = vx0 + W / vw.z, vy1 = vy0 + H / vw.z;
        items.forEach(it => {
          if (it.id === editing) return;
          const b = bounds(it); if (b.x > vx1 || b.y > vy1 || b.x + b.w < vx0 || b.y + b.h < vy0) return;
          drawItem(ctx, it, dark, req);
        });
        if (preview) drawItem(ctx, preview, dark);
        ctx.restore();
        const tint = '#007aff';
        if (sel.length && !editing) {
          const b = selBounds();
          if (b) {
            const x = b.x * vw.z + vw.x - 4, y = b.y * vw.z + vw.y - 4, w = b.w * vw.z + 8, h = b.h * vw.z + 8;
            ctx.strokeStyle = tint; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w, y + h, 8, 0, 7); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
          }
        }
        if (lasso && lasso.length > 2) {
          ctx.beginPath(); ctx.moveTo(lasso[0] * vw.z + vw.x, lasso[1] * vw.z + vw.y);
          for (let i = 2; i < lasso.length; i += 2) ctx.lineTo(lasso[i] * vw.z + vw.x, lasso[i + 1] * vw.z + vw.y);
          ctx.closePath(); ctx.fillStyle = 'rgba(0,122,255,.1)'; ctx.fill(); ctx.strokeStyle = tint; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
        }
        if (eraserAt && tool === 'eraser') { ctx.beginPath(); ctx.arc(eraserAt.x, eraserAt.y, 12, 0, 7); ctx.strokeStyle = dark ? '#fff' : '#555'; ctx.lineWidth = 1.5; ctx.stroke(); }
        pctEl.textContent = Math.round(vw.z * 100) + '%';
        placeSelBar();
      }
      /* ---------- 顶栏 ---------- */
      function paintTop() {
        if (!cur) return;
        NS.UI.bindBtns($('.ff-tr'), [
          { icon: 'ff-undo', title: '撤销', disabled: hi <= 0, onTap: undo, size: 22 }, { icon: 'ff-redo', title: '重做', disabled: hi >= hist.length - 1, onTap: redo, size: 22 },
          { icon: 'share', title: '分享', onTap: (e, el) => shareMenu(el) }, { icon: 'ellipsis-circle', title: '更多', onTap: (e, el) => moreMenu(el) }]);
      }
      function shareMenu(el) {
        api.menu(el, [{ title: '导出为图片到“文件”', icon: 'folder', onTap: () => exportPNG(false) }, { title: '存储到“照片”', icon: 'photo', onTap: () => exportPNG(true) }]);
      }
      function moreMenu(el) {
        api.menu(el, [{ title: '重命名', icon: 'pencil', onTap: renameCur }, { title: '适合内容显示', icon: 'ff-fit', onTap: fit },
          { title: '全选', icon: 'ff-lasso', onTap: () => { setTool('select'); sel = items.map(i => i.id); render(); } },
          { title: '清除画布', icon: 'trash', danger: true, disabled: !items.length, onTap: () => api.alert({ title: '清除画布？', message: '可通过撤销恢复。', buttons: [{ text: '取消', style: 'cancel' }, { text: '清除', style: 'destructive', onTap: () => { items = []; sel = []; commit(); } }] }) },
          '-', { title: '删除看板', icon: 'trash', danger: true, onTap: () => confirmDelete(cur) }]);
      }
      function renameCur() { const b = meta(); askName('重命名看板', b.name, v => { b.name = v; titleEl.textContent = v; saveIndex(); }); }
      titleEl.addEventListener('click', renameCur);
      function exportPNG(toPhotos) {
        if (!items.length) { api.toast('看板是空的', { icon: 'exclamation-circle-fill' }); return; }
        finishEdit();
        const c = renderImage(items, 4096, 4096, 40, 2), url = c.toDataURL('image/png'), b = meta();
        try {
          if (toPhotos) { NS.photoLib.add(api.fs, url, { mime: 'image/png', w: c.width, h: c.height, loc: '', cam: '无边记' }); api.toast('已存储到“照片”', { icon: 'checkmark-circle-fill' }); return; }
          const dir = '/var/mobile/Documents', base = b.name.replace(/[\\/:*?"<>|]/g, '_');
          api.fs.mkdir(dir, { parents: true });
          let p = dir + '/' + base + '.png', n = 1; while (api.fs.exists(p)) p = dir + '/' + base + ' ' + (++n) + '.png';
          api.fs.write(p, url, { mime: 'image/png', parents: true });
          api.toast('已导出到“文件” · ' + p.split('/').pop(), { icon: 'checkmark-circle-fill' });
        } catch (e) { api.toast('导出失败：' + e.message, { icon: 'exclamation-circle-fill' }); }
      }

      /* ---------- 工具栏 ---------- */
      function paintDock() {
        dockEl.innerHTML = TOOLS.map(t => '<button class="ff-tool' + (t[0] === tool ? ' on' : '') + '" data-tool="' + t[0] + '" title="' + t[2] + '">' + NS.sf(t[1], { size: 24, weight: 1.7 }) + '</button>').join('');
      }
      dockEl.addEventListener('click', e => { const b = e.target.closest('.ff-tool'); if (b) setTool(b.getAttribute('data-tool')); });
      const curWidth = () => (tool === 'shape' ? WIDTHS.pen : WIDTHS[tool] || WIDTHS.pen)[wIdx];
      const swatch = c => '<button class="ff-sw' + (c === color ? ' on' : '') + '" data-c="' + c + '" style="' + (c === 'auto' ? 'background:linear-gradient(135deg,#1c1c1e 50%,#f2f2f7 50%)' : 'background:' + c) + '"></button>';
      function paintOpts() {
        let h = '';
        const widths = () => '<div class="ff-wgrp">' + (tool === 'shape' ? WIDTHS.pen : WIDTHS[tool]).map((w, i) => '<button class="ff-wd' + (i === wIdx ? ' on' : '') + '" data-w="' + i + '"><i style="width:' + Math.min(24, 4 + w * 0.7) + 'px;height:' + Math.min(24, 4 + w * 0.7) + 'px"></i></button>').join('') + '</div>';
        if (tool === 'pen' || tool === 'marker' || tool === 'hl') h = widths() + '<div class="ff-sep"></div>' + INK.map(swatch).join('');
        else if (tool === 'shape') h = '<div class="ff-kinds">' + KINDS.map(k => '<button class="ff-kind' + (k[0] === kind ? ' on' : '') + '" data-k="' + k[0] + '">' + k[1] + '</button>').join('') + '</div><div class="ff-sep"></div>' + widths() + '<div class="ff-sep"></div>' + INK.map(swatch).join('');
        else if (tool === 'text') h = '<div class="ff-kinds">' + [['小', 24], ['中', 32], ['大', 48]].map(s => '<button class="ff-kind' + (s[1] === textSize ? ' on' : '') + '" data-s="' + s[1] + '">' + s[0] + '</button>').join('') + '</div><div class="ff-sep"></div>' + INK.map(swatch).join('');
        else if (tool === 'note') h = NOTE_C.map(c => '<button class="ff-sw' + (c === noteColor ? ' on' : '') + '" data-n="' + c + '" style="background:' + c + '"></button>').join('');
        optsEl.innerHTML = h; optsEl.style.display = h ? '' : 'none';
      }
      optsEl.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-w')) wIdx = +b.getAttribute('data-w');
        else if (b.hasAttribute('data-c')) color = b.getAttribute('data-c');
        else if (b.hasAttribute('data-k')) kind = b.getAttribute('data-k');
        else if (b.hasAttribute('data-s')) textSize = +b.getAttribute('data-s');
        else if (b.hasAttribute('data-n')) noteColor = b.getAttribute('data-n');
        paintOpts();
      });
      function setTool(t) {
        finishEdit();
        if (t === 'image') { pickImage(); return; }
        tool = t; if (t !== 'select') sel = [];
        if (wIdx > 2) wIdx = 1;
        paintDock(); paintOpts(); stage.setAttribute('data-tool', t); render();
      }

      /* ---------- 缩放 ---------- */
      function zoomAt(cx, cy, nz) {
        nz = U.clamp(nz, 0.1, 5); const wx = (cx - vw.x) / vw.z, wy = (cy - vw.y) / vw.z;
        vw.x = cx - wx * nz; vw.y = cy - wy * nz; vw.z = nz; scheduleSave(); render();
      }
      function fit() {
        const bb = contentBounds(items);
        if (!bb) { vw = { x: W / 2 - 200, y: H / 2 - 150, z: 1 }; } else {
          const z = U.clamp(Math.min((W - 80) / bb.w, (H - 200) / bb.h, 1.5), 0.1, 5);
          vw = { z, x: (W - bb.w * z) / 2 - bb.x * z, y: (H - 120 - bb.h * z) / 2 + 20 - bb.y * z };
        }
        scheduleSave(); render();
      }
      $('.ff-zoom').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const k = b.getAttribute('data-z');
        if (k === 'in') zoomAt(W / 2, H / 2, vw.z * 1.25); else if (k === 'out') zoomAt(W / 2, H / 2, vw.z / 1.25);
        else if (k === 'reset') zoomAt(W / 2, H / 2, 1); else fit();
      });

      /* ---------- 文字 / 便签编辑 ---------- */
      let editOrig = '';
      function startEdit(it, isNew) {
        finishEdit(); editing = it.id; pendingNew = !!isNew; editOrig = it.text || ''; sel = [it.id];
        const z = vw.z, note = it.t === 'note', pad = note ? 12 * z : 0, h = note ? it.h : textH(it) + it.size * 0.5;
        ta.style.cssText = 'display:block;left:' + (it.x * z + vw.x) + 'px;top:' + (it.y * z + vw.y) + 'px;width:' + (it.w * z) + 'px;height:' + (h * z) + 'px;font-size:' + (it.size * z) + 'px;padding:' + pad + 'px;color:' +
          (note ? '#2a2a2c' : ink(it.c, api.isDark())) + ';background:' + (note ? it.c : 'transparent') + ';box-shadow:' + (note ? '0 5px 14px rgba(0,0,0,.25)' : 'none');
        ta.value = it.text || ''; ta.setAttribute('data-kind', it.t);
        render(); setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
      }
      ta.addEventListener('input', () => {
        const it = items.find(x => x.id === editing); if (!it) return; it.text = ta.value;
        if (it.t === 'text') { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, it.size * vw.z * 1.4) + 'px'; }
      });
      ta.addEventListener('blur', finishEdit);
      ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') ta.blur(); });
      function finishEdit() {
        if (!editing) return;
        const it = items.find(x => x.id === editing), isNew = pendingNew; editing = null; pendingNew = false;
        ta.style.display = 'none';
        if (!it) { render(); return; }
        it.text = ta.value;
        if (it.t === 'text' && !it.text.trim()) { items = items.filter(x => x !== it); sel = []; if (isNew) render(); else commit(); }
        else if (isNew || it.text !== editOrig) commit(); else render();
      }

      /* ---------- 选中工具条 ---------- */
      function placeSelBar() {
        const b = tool === 'select' && sel.length && !editing && !(g && (g.type === 'move' || g.type === 'resize' || g.type === 'lasso')) ? selBounds() : null;
        if (!b) { selbar.style.display = 'none'; return; }
        const single = sel.length === 1 ? items.find(i => i.id === sel[0]) : null;
        selbar.innerHTML = (single && (single.t === 'text' || single.t === 'note') ? '<button data-a="edit">编辑</button>' : '') + (single && single.t !== 'img' || sel.length > 1 ? '<button data-a="color">颜色</button>' : '') +
          '<button data-a="dup">复制</button><button data-a="front">置前</button><button data-a="del" class="danger">删除</button>';
        selbar.style.display = 'flex';
        const bw = selbar.offsetWidth, bh = selbar.offsetHeight;
        let x = (b.x + b.w / 2) * vw.z + vw.x - bw / 2, y = b.y * vw.z + vw.y - bh - 14;
        if (y < 6) y = (b.y + b.h) * vw.z + vw.y + 16;
        selbar.style.left = U.clamp(x, 6, Math.max(6, W - bw - 6)) + 'px'; selbar.style.top = U.clamp(y, 6, Math.max(6, H - bh - 150)) + 'px';
      }
      selbar.addEventListener('pointerdown', e => e.stopPropagation());
      selbar.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const a = b.getAttribute('data-a'), list = items.filter(i => sel.includes(i.id));
        if (a === 'edit') startEdit(list[0]);
        else if (a === 'del') { items = items.filter(i => !sel.includes(i.id)); sel = []; commit(); }
        else if (a === 'dup') { const cp = list.map(o => Object.assign({}, translate(o, 28, 28), { id: uid() })); items = items.concat(cp); sel = cp.map(c => c.id); commit(); }
        else if (a === 'front') { items = items.filter(i => !sel.includes(i.id)).concat(list); commit(); }
        else if (a === 'color') {
          const isNote = list.every(i => i.t === 'note'), cols = isNote ? NOTE_C : INK, names = isNote ? NOTE_NAMES : INK_NAMES;
          api.menu(b, cols.map((c, i) => ({ title: names[i], checked: list.length === 1 && list[0].c === c, onTap: () => { list.forEach(o => { if (o.t !== 'img' && (!isNote || o.t === 'note')) o.c = c; }); commit(); } })));
        }
      });
      /* ---------- 变换 ---------- */
      function translate(o, dx, dy) {
        const n = Object.assign({}, o);
        if (o.t === 's') n.pts = o.pts.map((v, i) => v + (i % 2 ? dy : dx));
        else if (o.x1 != null) { n.x1 += dx; n.x2 += dx; n.y1 += dy; n.y2 += dy; } else { n.x += dx; n.y += dy; }
        return n;
      }
      function scaleItem(o, ox, oy, k) {
        const n = Object.assign({}, o), sx = v => ox + (v - ox) * k, sy = v => oy + (v - oy) * k;
        if (o.t === 's') n.pts = o.pts.map((v, i) => i % 2 ? sy(v) : sx(v));
        else if (o.x1 != null) { n.x1 = sx(o.x1); n.x2 = sx(o.x2); n.y1 = sy(o.y1); n.y2 = sy(o.y2); }
        else { n.x = sx(o.x); n.y = sy(o.y); n.w = o.w * k; if (o.h) n.h = o.h * k; if (o.size) n.size = Math.max(8, o.size * k); }
        return n;
      }
      const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.clientWidth / (r.width || 1)), y: (e.clientY - r.top) * (cv.clientHeight / (r.height || 1)) }; };
      const toW = p => ({ x: (p.x - vw.x) / vw.z, y: (p.y - vw.y) / vw.z });
      const topHit = (w, tol, only) => { for (let i = items.length - 1; i >= 0; i--) if ((!only || only.includes(items[i].t)) && hit(items[i], w.x, w.y, tol / vw.z)) return items[i]; return null; };
      function eraseAt(w) {
        const n = items.length; items = items.filter(it => !hit(it, w.x, w.y, 10 / vw.z)); if (items.length !== n) g.n = (g.n || 0) + n - items.length;
      }

      /* ---------- 指针手势 ---------- */
      function startPinch() {
        if (g) {
          if (g.type === 'move' || g.type === 'resize') items = items.map(it => g.orig.find(o => o.id === it.id) || it);
          preview = null; lasso = null;
        }
        const [a, b] = Array.from(ptrs.values()), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        g = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: vw.z, wx: (mx - vw.x) / vw.z, wy: (my - vw.y) / vw.z };
        render();
      }
      cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('pointerdown', e => {
        if (!cur) return; e.preventDefault(); finishEdit();
        try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        const p = pt(e); ptrs.set(e.pointerId, p);
        if (ptrs.size === 2) { startPinch(); return; }
        if (ptrs.size > 2) return;
        const w = toW(p);
        if (e.button === 1 || e.button === 2 || space || tool === 'hand') { g = { type: 'pan', sx: p.x, sy: p.y, vx: vw.x, vy: vw.y }; stage.classList.add('ff-grab'); return; }
        if (tool === 'pen' || tool === 'marker' || tool === 'hl') { g = { type: 'draw' }; preview = { id: uid(), t: 's', pts: [w.x, w.y], c: color, w: curWidth(), k: tool }; }
        else if (tool === 'eraser') { g = { type: 'erase', n: 0 }; eraserAt = p; eraseAt(w); }
        else if (tool === 'shape') { g = { type: 'shape' }; preview = { id: uid(), t: kind, x1: w.x, y1: w.y, x2: w.x, y2: w.y, c: color, w: curWidth() }; }
        else if (tool === 'text' || tool === 'note') g = { type: 'tap', x: p.x, y: p.y, w };
        else if (tool === 'select') {
          const b = sel.length ? selBounds() : null;
          if (b && Math.hypot(p.x - (b.x + b.w) * vw.z - vw.x - 4, p.y - (b.y + b.h) * vw.z - vw.y - 4) < 18) {
            g = { type: 'resize', b, orig: cloneItems(items.filter(i => sel.includes(i.id))) };
          } else {
            const hitIt = topHit(w, 6), inSel = b && w.x >= b.x && w.x <= b.x + b.w && w.y >= b.y && w.y <= b.y + b.h && sel.length > 1;
            if (hitIt || inSel) {
              const wasSel = !!hitIt && sel.length === 1 && sel[0] === hitIt.id;
              if (hitIt && !sel.includes(hitIt.id) && !inSel) sel = [hitIt.id];
              g = { type: 'move', sx: w.x, sy: w.y, orig: cloneItems(items.filter(i => sel.includes(i.id))), moved: false, wasSel, it: hitIt };
            } else { sel = []; g = { type: 'lasso' }; lasso = [w.x, w.y]; }
          }
        }
        render();
      });
      cv.addEventListener('pointermove', e => {
        const p = pt(e);
        if (tool === 'eraser' && !ptrs.size) { eraserAt = p; req(); }
        if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, p);
        if (!g) return;
        if (g.type === 'pinch') {
          if (ptrs.size < 2) return;
          const [a, b] = Array.from(ptrs.values()), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, z = U.clamp(g.z0 * Math.hypot(a.x - b.x, a.y - b.y) / g.d0, 0.1, 5);
          vw.z = z; vw.x = mx - g.wx * z; vw.y = my - g.wy * z; req(); return;
        }
        const w = toW(p);
        if (g.type === 'pan') { vw.x = g.vx + p.x - g.sx; vw.y = g.vy + p.y - g.sy; }
        else if (g.type === 'draw') { const q = preview.pts; if (Math.hypot(w.x - q[q.length - 2], w.y - q[q.length - 1]) * vw.z > 2) q.push(w.x, w.y); }
        else if (g.type === 'erase') { eraserAt = p; eraseAt(w); }
        else if (g.type === 'shape') { preview.x2 = w.x; preview.y2 = w.y; }
        else if (g.type === 'lasso') lasso.push(w.x, w.y);
        else if (g.type === 'move') {
          const dx = w.x - g.sx, dy = w.y - g.sy;
          if (!g.moved && Math.hypot(dx, dy) * vw.z < 4) return;
          g.moved = true; items = items.map(it => { const o = g.orig.find(x => x.id === it.id); return o ? translate(o, dx, dy) : it; });
        } else if (g.type === 'resize') {
          const b = g.b, k = U.clamp(((w.x - b.x) / b.w + (w.y - b.y) / b.h) / 2, 0.1, 12);
          items = items.map(it => { const o = g.orig.find(x => x.id === it.id); return o ? scaleItem(o, b.x, b.y, k) : it; }); g.moved = true;
        }
        req();
      });
      function endPtr(e) {
        if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
        if (!g) return;
        const t = g.type; stage.classList.remove('ff-grab');
        if (t === 'pinch') { if (ptrs.size < 2) { g = null; scheduleSave(); render(); } return; }
        const G = g; g = null;
        if (t === 'pan') scheduleSave();
        else if (t === 'draw') { items.push(preview); preview = null; commit(); }
        else if (t === 'erase') { if (G.n) commit(); }
        else if (t === 'shape') {
          const ok = Math.hypot(preview.x2 - preview.x1, preview.y2 - preview.y1) * vw.z > 6; if (ok) items.push(preview); preview = null; if (ok) commit();
        } else if (t === 'tap') {
          const it = tool === 'text' ? topHit(G.w, 4, ['text', 'note']) : null;
          if (it) startEdit(it);
          else if (tool === 'text') { const n = { id: uid(), t: 'text', x: G.w.x, y: G.w.y - textSize * 0.6, w: 300, text: '', c: color, size: textSize }; items.push(n); startEdit(n, true); }
          else { const n = { id: uid(), t: 'note', x: G.w.x - 90, y: G.w.y - 80, w: 180, h: 160, c: noteColor, text: '', size: 20 }; items.push(n); startEdit(n, true); }
        } else if (t === 'move') {
          if (G.moved) commit(); else if (G.wasSel && G.it && (G.it.t === 'text' || G.it.t === 'note')) startEdit(items.find(i => i.id === G.it.id)); else render();
        } else if (t === 'resize') { if (G.moved) commit(); else render(); }
        else if (t === 'lasso') {
          const poly = lasso; lasso = null;
          if (poly.length >= 8) sel = items.filter(it => { const b = bounds(it); return inPoly(b.x + b.w / 2, b.y + b.h / 2, poly) || (it.t === 's' && it.pts.some((v, i) => i % 2 === 0 && inPoly(v, it.pts[i + 1], poly))); }).map(i => i.id);
          render();
        }
      }
      cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
      cv.addEventListener('pointerleave', () => { if (!ptrs.size) { eraserAt = null; req(); } });
      cv.addEventListener('wheel', e => {
        e.preventDefault(); const p = pt(e);
        if (e.ctrlKey || e.metaKey) zoomAt(p.x, p.y, vw.z * Math.exp(-e.deltaY * 0.012));
        else { vw.x -= e.deltaX; vw.y -= e.deltaY; scheduleSave(); render(); }
      }, { passive: false });

      /* ---------- 插入图片 ---------- */
      function placeImage(im, nw, nh) {
        const m = Math.min(1, 800 / Math.max(nw, nh)), c = document.createElement('canvas'); c.width = Math.round(nw * m); c.height = Math.round(nh * m);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        const dw = Math.min(360, 360 / vw.z * Math.min(1, vw.z * 1.2)) , dh = dw * nh / nw, cx = (W / 2 - vw.x) / vw.z, cy = (H / 2 - vw.y) / vw.z;
        const it = { id: uid(), t: 'img', x: cx - dw / 2, y: cy - dh / 2, w: dw, h: dh, src: c.toDataURL('image/jpeg', 0.85) };
        setTool('select'); items.push(it); sel = [it.id]; commit();
      }
      function loadImg(url, fallback) {
        const im = new Image(); im.onload = () => placeImage(im, im.naturalWidth || fallback[0], im.naturalHeight || fallback[1]);
        im.onerror = () => api.toast('无法读取这张图片', { icon: 'exclamation-circle-fill' }); im.src = url;
      }
      function pickImage() {
        finishEdit(); const lib = NS.photoLib.list(api.fs).reverse();
        ui.sheet({ title: '插入图片', right: [{ text: '取消', bold: true }], width: 640, height: 680, render(el, s) {
          el.innerHTML = '<div class="ff-pick"><label class="ff-file">' + NS.sf('folder', { size: 20 }) + '<span>从本机选取文件…</span><input type="file" accept="image/*" hidden></label><div class="ff-ptitle">照片图库</div><div class="ff-pgrid">' +
            lib.map((it, i) => '<button data-i="' + i + '"><img alt="" src="' + NS.photoLib.url(api.fs, it) + '"></button>').join('') + '</div></div>';
          U.q('input', el).addEventListener('change', ev => {
            const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { s.close(); loadImg(r.result, [800, 600]); }; r.readAsDataURL(f);
          });
          U.on(el, 'click', '.ff-pgrid button', (ev, b) => { const it = lib[+b.getAttribute('data-i')]; s.close(); loadImg(NS.photoLib.url(api.fs, it), [it.w || 800, it.h || 600]); });
        } });
      }

      /* ---------- 键盘 ---------- */
      api.listen(document, 'keydown', e => {
        if (!cur || !api.isActive() || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
        const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
        if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
        else if (mod && k === 'y') { e.preventDefault(); redo(); }
        else if (mod && k === 'a') { e.preventDefault(); setTool('select'); sel = items.map(i => i.id); render(); }
        else if ((k === 'delete' || k === 'backspace') && sel.length) { items = items.filter(i => !sel.includes(i.id)); sel = []; commit(); }
        else if (k === ' ') { space = true; stage.classList.add('ff-grab'); e.preventDefault(); }
        else if (k === '=' || k === '+') zoomAt(W / 2, H / 2, vw.z * 1.25); else if (k === '-') zoomAt(W / 2, H / 2, vw.z / 1.25);
      });
      api.listen(document, 'keyup', e => { if (e.key === ' ') { space = false; if (!g) stage.classList.remove('ff-grab'); } });

      paintList(); paintDock(); paintOpts(); stage.setAttribute('data-tool', tool);
      return {
        onShow(params) {
          sizeCanvas();
          if (params && params.board && index.some(b => b.id === params.board)) openBoard(params.board);
        },
        onHide() { finishEdit(); if (cur) saveNow(true); },
        onTheme() { render(); },
        onTerminate() { finishEdit(); if (cur) saveNow(true); }
      };
    }
  });
})();
