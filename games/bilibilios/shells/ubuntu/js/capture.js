/* OSSim · Ubuntu —— 屏幕截取：把当前 DOM 画面绘制到 Canvas（不依赖第三方库）
   支持：背景色/背景图（cover/contain）/线性与径向渐变、圆角与裁剪、阴影、边框、透明度、
        <img>/<canvas>/内联 <svg>、mask 符号图标（按 currentColor 着色）、文字（含换行与文字阴影）、
        输入框内容、同源 iframe（虚拟机里的系统）、z-index 层叠顺序
   NS.capture(root, { scale, skip(el) }) → Promise<HTMLCanvasElement>（逻辑分辨率 × scale） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const imgCache = new Map();
  function loadImg(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const p = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
    imgCache.set(url, p);
    if (imgCache.size > 300) imgCache.delete(imgCache.keys().next().value);
    return p;
  }
  const urlOf = s => { const m = /url\(["']?(.*?)["']?\)/.exec(s || ''); return m ? m[1] : null; };
  const px = v => parseFloat(v) || 0;
  function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function gradient(c, s, x, y, w, h) {
    const lin = /^(repeating-)?linear-gradient\((.*)\)$/.exec(s), rad = /^(repeating-)?radial-gradient\((.*)\)$/.exec(s);
    if (!lin && !rad) return null;
    let parts = splitTop((lin || rad)[2]), g;
    if (lin) {
      let ang = 180;
      const d = parts[0];
      if (/^-?[\d.]+(deg|turn|rad)$/.test(d)) { ang = parseFloat(d) * (/turn/.test(d) ? 360 : /rad/.test(d) ? 57.2958 : 1); parts.shift(); }
      else if (/^to /.test(d)) { const m = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135, 'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315 }; ang = m[d] != null ? m[d] : 180; parts.shift(); }
      const a = ang * Math.PI / 180, cx = x + w / 2, cy = y + h / 2, len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
      g = c.createLinearGradient(cx - Math.sin(a) * len / 2, cy + Math.cos(a) * len / 2, cx + Math.sin(a) * len / 2, cy - Math.cos(a) * len / 2);
    } else {
      if (!/^(rgb|#|hsl|transparent)/.test(parts[0])) parts.shift();
      g = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) / 2);
    }
    const stops = parts.map(p => { const m = /^(rgba?\([^)]*\)|#[0-9a-f]+|hsla?\([^)]*\)|transparent|[a-z]+)\s*([\d.]+%)?/i.exec(p); return m ? { c: m[1], at: m[2] ? parseFloat(m[2]) / 100 : null } : null; }).filter(Boolean);
    stops.forEach((st, i) => { if (st.at == null) st.at = stops.length > 1 ? i / (stops.length - 1) : 0; try { g.addColorStop(Math.max(0, Math.min(1, st.at)), st.c); } catch (e) {} });
    return g;
  }
  function shadowOf(s) {
    if (!s || s === 'none') return null;
    const first = splitTop(s).find(x => !/inset/.test(x));
    if (!first) return null;
    const col = (/(rgba?\([^)]*\)|#[0-9a-f]+)/i.exec(first) || [])[1];
    const nums = first.replace(/(rgba?\([^)]*\)|#[0-9a-f]+)/i, '').trim().split(/\s+/).map(parseFloat);
    if (!col || /rgba\([^)]*,\s*0\)/.test(col)) return null;
    return { col, x: nums[0] || 0, y: nums[1] || 0, b: nums[2] || 0, sp: nums[3] || 0 };
  }

  NS.capture = async function (root, o) {
    o = o || {};
    const sc = (OSSim.screen && OSSim.screen.scale) || 1;
    const R = root.getBoundingClientRect();
    const W = Math.round(R.width / sc), H = Math.round(R.height / sc), k = o.scale || Math.min(2, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const c = cv.getContext('2d'); c.scale(k, k);
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    await paint(root, c, { ox: -R.left / sc, oy: -R.top / sc, f: 1 / sc, win: window, skip: o.skip, k });
    return cv;
  };

  async function paint(el, c, ctx, alpha) {
    alpha = alpha == null ? 1 : alpha;
    if (ctx.skip && ctx.skip(el)) return;
    const cs = ctx.win.getComputedStyle(el);
    if (cs.display === 'none') return;
    const a = alpha * parseFloat(cs.opacity == null ? 1 : cs.opacity);
    if (a < .01) return;
    const b = el.getBoundingClientRect();
    const x = ctx.ox + b.left * ctx.f, y = ctx.oy + b.top * ctx.f, w = b.width * ctx.f, h = b.height * ctx.f;
    const ef = el.offsetWidth ? w / el.offsetWidth : (el.getBBox ? 1 : ctx.f / (ctx.f || 1));
    const visible = cs.visibility !== 'hidden';
    const rad = px(cs.borderTopLeftRadius) * ef;
    c.save();
    c.globalAlpha = a;
    const tag = el.tagName;
    if (visible && w > 0 && h > 0) {
      const mask = cs.webkitMaskImage || cs.maskImage;
      if (mask && mask !== 'none' && urlOf(mask)) {
        const img = await loadImg(urlOf(mask));
        if (img) {
          const off = document.createElement('canvas'); off.width = Math.max(1, Math.round(w * ctx.k)); off.height = Math.max(1, Math.round(h * ctx.k));
          const oc = off.getContext('2d');
          const s = Math.min(off.width / (img.naturalWidth || 16), off.height / (img.naturalHeight || 16));
          const iw = (img.naturalWidth || 16) * s, ih = (img.naturalHeight || 16) * s;
          oc.drawImage(img, (off.width - iw) / 2, (off.height - ih) / 2, iw, ih);
          oc.globalCompositeOperation = 'source-in'; oc.fillStyle = cs.backgroundColor; oc.fillRect(0, 0, off.width, off.height);
          c.drawImage(off, x, y, w, h);
        }
        c.restore();
        return;
      }
      const bg = cs.backgroundColor, hasBg = bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg);
      const sh = shadowOf(cs.boxShadow);
      if (sh && (hasBg || cs.backgroundImage !== 'none')) {
        c.save(); c.shadowColor = sh.col; c.shadowBlur = sh.b * ef * ctx.k; c.shadowOffsetX = sh.x * ef * ctx.k; c.shadowOffsetY = sh.y * ef * ctx.k;
        c.fillStyle = hasBg ? bg : '#000'; rr(c, x - sh.sp * ef, y - sh.sp * ef, w + 2 * sh.sp * ef, h + 2 * sh.sp * ef, rad); c.fill(); c.restore();
      }
      if (hasBg) { c.fillStyle = bg; rr(c, x, y, w, h, rad); c.fill(); }
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        const layers = splitTop(cs.backgroundImage).reverse();
        for (const L of layers) {
          c.save(); rr(c, x, y, w, h, rad); c.clip();
          const u = /^url\(/.test(L) ? urlOf(L) : null;
          if (u) {
            const img = await loadImg(u);
            if (img) {
              const iw = img.naturalWidth || w, ih = img.naturalHeight || h, bs = cs.backgroundSize;
              let s = 1;
              if (/cover/.test(bs)) s = Math.max(w / iw, h / ih); else if (/contain/.test(bs)) s = Math.min(w / iw, h / ih); else if (/px/.test(bs)) s = px(bs) * ef / iw; else if (/%/.test(bs)) s = w * parseFloat(bs) / 100 / iw;
              c.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
            }
          } else { const g = gradient(c, L, x, y, w, h); if (g) { c.fillStyle = g; c.fillRect(x, y, w, h); } }
          c.restore();
        }
      }
      const bw = px(cs.borderTopWidth) * ef;
      if (bw > 0 && cs.borderTopStyle !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(cs.borderTopColor)) { c.strokeStyle = cs.borderTopColor; c.lineWidth = bw; rr(c, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, rad - bw / 2)); c.stroke(); }
      if (tag === 'IMG' && el.complete && el.naturalWidth) {
        let dw = w, dh = h, dx = x, dy = y;
        if (cs.objectFit === 'contain' || cs.objectFit === 'cover') { const s = (cs.objectFit === 'contain' ? Math.min : Math.max)(w / el.naturalWidth, h / el.naturalHeight); dw = el.naturalWidth * s; dh = el.naturalHeight * s; dx = x + (w - dw) / 2; dy = y + (h - dh) / 2; }
        c.save(); rr(c, x, y, w, h, rad); c.clip(); try { c.drawImage(el, dx, dy, dw, dh); } catch (e) {} c.restore();
      } else if (tag === 'CANVAS') { try { c.drawImage(el, x, y, w, h); } catch (e) {} }
      else if (tag === 'svg' || (el.namespaceURI === 'http://www.w3.org/2000/svg' && tag.toLowerCase() === 'svg')) {
        let src = el.outerHTML; if (!/xmlns=/.test(src)) src = src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        src = src.replace(/currentColor/g, cs.color);
        const img = await loadImg(OSSim.u.svgUrl(src)); if (img) c.drawImage(img, x, y, w, h);
        c.restore(); return;
      } else if (tag === 'IFRAME') {
        try {
          const d = el.contentDocument;
          if (d && d.body) {
            c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
            const iw = el.clientWidth || 1;
            await paint(d.documentElement, c, { ox: x, oy: y, f: w / iw, win: el.contentWindow, skip: ctx.skip, k: ctx.k }, 1);
            c.restore();
          }
        } catch (e) {}
        c.restore(); return;
      } else if ((tag === 'INPUT' && !/checkbox|radio|range|hidden/.test(el.type)) || tag === 'TEXTAREA') {
        const txt = el.value ? (el.type === 'password' ? '•'.repeat(el.value.length) : el.value) : (el.placeholder || '');
        if (txt) {
          c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
          c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + px(cs.fontSize) * ef + 'px ' + cs.fontFamily;
          c.fillStyle = el.value ? cs.color : 'rgba(128,128,128,.8)'; c.textBaseline = 'middle';
          const al = cs.textAlign;
          c.textAlign = al === 'right' || al === 'end' ? 'right' : al === 'center' ? 'center' : 'left';
          const tx = c.textAlign === 'right' ? x + w - px(cs.paddingRight) * ef : c.textAlign === 'center' ? x + w / 2 : x + px(cs.paddingLeft) * ef;
          if (tag === 'TEXTAREA') { const lh = (px(cs.lineHeight) || px(cs.fontSize) * 1.4) * ef; txt.split('\n').forEach((ln, i) => c.fillText(ln, tx, y + px(cs.paddingTop) * ef + lh * (i + .5) - el.scrollTop * ef)); }
          else c.fillText(txt, tx, y + h / 2);
          c.restore();
        }
      }
    }
    // 子节点：溢出裁剪 + 层叠顺序
    const clip = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    if (clip && w > 0 && h > 0) { rr(c, x, y, w, h, rad); c.clip(); }
    const kids = [];
    let order = 0;
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (visible && n.nodeValue.trim()) kids.push({ n, z: -1e9, o: order++ }); }
      else if (n.nodeType === 1) {
        const ks = ctx.win.getComputedStyle(n);
        const z = ks.position !== 'static' ? (parseInt(ks.zIndex, 10) || 0) + (ks.position !== 'static' ? .5 : 0) : -1e8;
        kids.push({ n, z, o: order++ });
      }
    }
    kids.sort((p, q2) => p.z - q2.z || p.o - q2.o);
    for (const kd of kids) {
      if (kd.n.nodeType === 3) drawText(kd.n, c, ctx, cs, ef);
      else await paint(kd.n, c, ctx, 1);
    }
    c.restore();
  }

  function drawText(node, c, ctx, cs, ef) {
    const range = node.ownerDocument.createRange();
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    if (!rects.length) return;
    const fs = px(cs.fontSize);
    const sz = rects[0].height && fs ? Math.min(fs * ef * 1.2, fs * ef) : fs * ef;
    c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + sz + 'px ' + cs.fontFamily;
    c.fillStyle = cs.color;
    c.textBaseline = 'middle'; c.textAlign = 'left';
    const tsh = shadowOf(cs.textShadow);
    if (tsh) { c.shadowColor = tsh.col; c.shadowBlur = tsh.b * ef * ctx.k; c.shadowOffsetX = tsh.x * ef * ctx.k; c.shadowOffsetY = tsh.y * ef * ctx.k; }
    const pre = /pre/.test(cs.whiteSpace);
    const T = (x, yy, s) => c.fillText(s, ctx.ox + x * ctx.f, ctx.oy + yy * ctx.f);
    if (rects.length === 1) {
      let s = node.nodeValue; if (!pre) s = s.replace(/\s+/g, ' ');
      const r0 = rects[0];
      const lead = !pre && /^\s/.test(node.nodeValue) ? c.measureText(' ').width : 0;
      T(r0.left, r0.top + r0.height / 2, lead ? s.replace(/^ /, '') : s);
      if (lead) {} // 前导空格已由布局位置体现
    } else {
      // 多行：逐字定位，按行聚合
      const txt = node.nodeValue;
      let line = '', lx = 0, ly = null, lh = 0;
      for (let i = 0; i < txt.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getClientRects()[0];
        if (!r) continue;
        const ch = txt[i];
        if (ly === null || Math.abs(r.top - ly) > r.height / 2) { if (line.trim()) T(lx, ly + lh / 2, line); line = ''; ly = r.top; lh = r.height; lx = r.left; if (!pre && /\s/.test(ch)) { continue; } }
        if (!line && !pre && /\s/.test(ch)) { lx = r.right; continue; }
        line += pre ? ch : ch.replace(/\s/, ' ');
      }
      if (line.trim()) T(lx, ly + lh / 2, line);
    }
    c.shadowColor = 'transparent';
  }
})();
