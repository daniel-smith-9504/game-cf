/* ===========================================================
   OSSim 图片编辑引擎 · render.js —— 几何、标注绘制、最终合成导出
   坐标约定：
     原图 W×H → 先翻转(fh/fv) → 再顺时针转 rot×90° 得到"画框"（frame，fw×fh 像素，原图分辨率）
     → 画框内按 ang 度拉直，并自动放大 s 倍避免露底。
     裁剪框 crop = {x,y,w,h}，为画框归一化坐标（0..1）。
     标注 marks 用画框像素坐标（原图分辨率），粗细/字号也是画框像素。
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Segoe UI", sans-serif';

  function frameSize(st, W, H) { return st.rot % 2 ? { w: H, h: W } : { w: W, h: H }; }
  function straightScale(deg, fw, fh) {
    const t = Math.abs(deg) * Math.PI / 180;
    return Math.cos(t) + Math.max(fw / fh, fh / fw) * Math.sin(t);
  }

  /* 在 ctx 上画出画框中的 region（画框像素）区域，缩放 k（输出像素/画框像素）
     src 可以是原图或缩小的预览副本（按 W×H 绘制） */
  function drawGeom(ctx, src, W, H, st, region, k, ky) {
    const f = frameSize(st, W, H), s = straightScale(st.ang, f.w, f.h) * (st.ang ? 1.002 : 1);
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.scale(k, ky || k); ctx.translate(-region.x, -region.y);
    ctx.translate(f.w / 2, f.h / 2);
    ctx.rotate(st.ang * Math.PI / 180); ctx.scale(s, s);
    ctx.rotate(st.rot * Math.PI / 2);
    ctx.scale(st.fh ? -1 : 1, st.fv ? -1 : 1);
    ctx.drawImage(src, -W / 2, -H / 2, W, H);
    ctx.restore();
  }

  /* ---------- 标注 ---------- */
  function arrowHead(ctx, a, b, w) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.max(10, w * 4.5);
    ctx.beginPath();
    ctx.moveTo(b[0] - len * Math.cos(ang - 0.45), b[1] - len * Math.sin(ang - 0.45));
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(b[0] - len * Math.cos(ang + 0.45), b[1] - len * Math.sin(ang + 0.45));
    ctx.stroke();
  }
  function drawMark(ctx, m) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = m.c; ctx.lineWidth = m.w;
    if (m.t === 'pen' || m.t === 'hl') {
      if (m.t === 'hl') { ctx.globalAlpha = 0.38; ctx.globalCompositeOperation = 'multiply'; ctx.lineCap = 'square'; }
      const p = m.pts;
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
      }
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.stroke();
    } else if (m.t === 'arrow') {
      ctx.beginPath(); ctx.moveTo(m.a[0], m.a[1]); ctx.lineTo(m.b[0], m.b[1]); ctx.stroke();
      arrowHead(ctx, m.a, m.b, m.w);
    } else if (m.t === 'rect') {
      ctx.strokeRect(Math.min(m.a[0], m.b[0]), Math.min(m.a[1], m.b[1]), Math.abs(m.b[0] - m.a[0]), Math.abs(m.b[1] - m.a[1]));
    } else if (m.t === 'text') {
      ctx.font = m.size + 'px ' + FONT; ctx.textBaseline = 'alphabetic';
      /* 与输入框一致（CSS 行框算法）：行高 1.25，基线 = 行顶 + 半行距 + 字体上升高度 */
      const mt = ctx.measureText('国Ag'), lh = m.size * 1.25;
      const asc = mt.fontBoundingBoxAscent || m.size * 0.88, desc = mt.fontBoundingBoxDescent || m.size * 0.24;
      const off = (lh - asc - desc) / 2 + asc;
      String(m.text).split('\n').forEach((ln, i) => ctx.fillText(ln, m.a[0], m.a[1] + i * lh + off));
    }
    ctx.restore();
  }
  function drawMarks(ctx, marks, region, k, extra, ky) {
    ctx.save(); ctx.scale(k, ky || k); ctx.translate(-region.x, -region.y);
    marks.forEach(m => drawMark(ctx, m));
    if (extra) drawMark(ctx, extra);
    ctx.restore();
  }

  /* 文字外框（画框像素） */
  let mctx = null;
  function textBox(m) {
    mctx = mctx || document.createElement('canvas').getContext('2d');
    mctx.font = m.size + 'px ' + FONT;
    const lines = String(m.text).split('\n');
    const w = Math.max.apply(null, lines.map(l => mctx.measureText(l).width));
    return { x: m.a[0], y: m.a[1], w, h: lines.length * m.size * 1.25 };
  }
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  /* 命中测试：返回最上层被点中的标注下标，tol 为容差（画框像素） */
  function hitMark(marks, p, tol) {
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i], r = m.w / 2 + tol;
      if (m.t === 'pen' || m.t === 'hl') {
        const q = m.pts;
        if (q.length === 1 && Math.hypot(p[0] - q[0][0], p[1] - q[0][1]) <= r) return i;
        for (let j = 1; j < q.length; j++) if (segDist(p, q[j - 1], q[j]) <= r) return i;
      } else if (m.t === 'arrow') {
        if (segDist(p, m.a, m.b) <= r) return i;
      } else if (m.t === 'rect') {
        const x1 = Math.min(m.a[0], m.b[0]), x2 = Math.max(m.a[0], m.b[0]), y1 = Math.min(m.a[1], m.b[1]), y2 = Math.max(m.a[1], m.b[1]);
        const C = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
        for (let j = 0; j < 4; j++) if (segDist(p, C[j], C[(j + 1) % 4]) <= r) return i;
      } else if (m.t === 'text') {
        const b = textBox(m);
        if (p[0] >= b.x - tol && p[0] <= b.x + b.w + tol && p[1] >= b.y - tol && p[1] <= b.y + b.h + tol) return i;
      }
    }
    return -1;
  }

  /* 对画框做"顺时针 90°×n / 水平翻转 / 垂直翻转"时，同步变换裁剪框与标注
     op: 'cw' | 'ccw' | 'h' | 'v'；fw/fh 为变换前画框尺寸 */
  function mapPoint(op, p, fw, fh) {
    if (op === 'cw') return [fh - p[1], p[0]];
    if (op === 'ccw') return [p[1], fw - p[0]];
    if (op === 'h') return [fw - p[0], p[1]];
    return [p[0], fh - p[1]];
  }
  function transformState(st, op, fw, fh) {
    const c = st.crop;
    if (op === 'cw') st.crop = { x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w };
    else if (op === 'ccw') st.crop = { x: c.y, y: 1 - c.x - c.w, w: c.h, h: c.w };
    else if (op === 'h') st.crop = { x: 1 - c.x - c.w, y: c.y, w: c.w, h: c.h };
    else st.crop = { x: c.x, y: 1 - c.y - c.h, w: c.w, h: c.h };
    st.marks = st.marks.map(m => {
      const n = Object.assign({}, m);
      if (m.pts) n.pts = m.pts.map(p => mapPoint(op, p, fw, fh));
      if (m.t === 'text') {
        /* 文字保持正向：以文字框中心做映射 */
        const b = textBox(m), cpt = mapPoint(op, [b.x + b.w / 2, b.y + b.h / 2], fw, fh);
        n.a = [cpt[0] - b.w / 2, cpt[1] - b.h / 2];
      } else {
        if (m.a) n.a = mapPoint(op, m.a, fw, fh);
        if (m.b) n.b = mapPoint(op, m.b, fw, fh);
      }
      return n;
    });
    if (op === 'h' || op === 'v') st.ang = -st.ang;
  }

  /* 最终合成：几何 → 调色 → 晕影 → 标注，返回画布（原图分辨率） */
  function compose(img, W, H, st, maxSide) {
    const f = frameSize(st, W, H), c = st.crop;
    const region = { x: c.x * f.w, y: c.y * f.h, w: c.w * f.w, h: c.h * f.h };
    let k = 1;
    if (maxSide && Math.max(region.w, region.h) > maxSide) k = maxSide / Math.max(region.w, region.h);
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(region.w * k)); cv.height = Math.max(1, Math.round(region.h * k));
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    /* 宽高分别取比例，避免取整造成的半透明边 */
    const kx = cv.width / region.w, ky = cv.height / region.h;
    drawGeom(ctx, img, W, H, st, region, kx, ky);
    I.color.applyCanvas(cv, st);
    drawMarks(ctx, st.marks, region, kx, null, ky);
    return cv;
  }
  function exportImage(img, W, H, st, type, quality) {
    const cv = compose(img, W, H, st);
    if (type === 'image/jpeg') {
      /* JPEG 无透明：垫白底 */
      const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height;
      const g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.drawImage(cv, 0, 0);
      return out.toDataURL('image/jpeg', quality || 0.92);
    }
    return cv.toDataURL('image/png');
  }

  I.render = { FONT, frameSize, straightScale, drawGeom, drawMark, drawMarks, hitMark, textBox, transformState, compose, exportImage };
})();
