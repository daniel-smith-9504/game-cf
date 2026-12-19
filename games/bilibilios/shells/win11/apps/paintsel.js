/* ===========================================================
   Win11 · 画图的"选择"：矩形选区、拖动移动、复制/剪切/粘贴/删除、全选、裁剪
   NS.paintSel({ cv, g, wrap, bg(), snap(), mark(), onResize(w,h) }) → 控制器
     snap() 在修改画布之前调用（记录撤消点）；mark() 标记已修改；bg() = 擦除后填的颜色
   选区内容被拖动时"浮起"成一张小画布（叠在原画布上），提交时再画回去；剪贴板按系统共享（NS.paintClip）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};

  NS.paintSel = function (o) {
    const { cv, g, wrap } = o;
    const box = document.createElement('div');
    box.className = 'ptsel'; box.style.display = 'none';
    wrap.appendChild(box);
    let sel = null, drag = null;
    function region(x, y, w, h) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, w, h);
      return c;
    }
    function clone(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
    function show() {
      if (!sel) { box.style.display = 'none'; box.innerHTML = ''; return; }
      box.style.display = 'block';
      box.style.left = (cv.offsetLeft + sel.x) + 'px'; box.style.top = (cv.offsetTop + sel.y) + 'px';
      box.style.width = sel.w + 'px'; box.style.height = sel.h + 'px';
      if (sel.float && box.firstChild !== sel.float) { box.innerHTML = ''; box.appendChild(sel.float); }
      if (!sel.float && box.firstChild) box.innerHTML = '';
    }
    function lift() {                       // 选区内容浮起：原位置填背景色
      if (!sel || sel.float) return;
      o.snap();
      sel.float = region(sel.x, sel.y, sel.w, sel.h);
      g.fillStyle = o.bg(); g.fillRect(sel.x, sel.y, sel.w, sel.h);
      o.mark();
    }
    function commit() {
      if (sel && sel.float) { g.drawImage(sel.float, sel.x, sel.y); o.mark(); }
      sel = null; drag = null; show();
    }
    const inside = p => sel && p.x >= sel.x && p.y >= sel.y && p.x < sel.x + sel.w && p.y < sel.y + sel.h;
    const ctl = {
      has: () => !!sel,
      floating: () => !!(sel && sel.float),
      rect: () => (sel ? { x: sel.x, y: sel.y, w: sel.w, h: sel.h } : null),
      commit,
      cancel() { sel = null; drag = null; show(); },
      /* 鼠标：p = 画布像素坐标 */
      down(p) {
        if (inside(p)) { lift(); drag = { mode: 'move', dx: p.x - sel.x, dy: p.y - sel.y }; return; }
        commit();
        drag = { mode: 'new', x0: Math.max(0, Math.min(cv.width, p.x)), y0: Math.max(0, Math.min(cv.height, p.y)) };
        sel = { x: drag.x0, y: drag.y0, w: 0, h: 0, float: null }; show();
      },
      move(p) {
        box.style.cursor = drag ? (drag.mode === 'move' ? 'move' : 'crosshair') : '';
        if (!drag) return;
        if (drag.mode === 'move') { sel.x = Math.round(p.x - drag.dx); sel.y = Math.round(p.y - drag.dy); }
        else {
          const x = Math.max(0, Math.min(cv.width, p.x)), y = Math.max(0, Math.min(cv.height, p.y));
          sel.x = Math.min(drag.x0, x); sel.y = Math.min(drag.y0, y); sel.w = Math.abs(x - drag.x0); sel.h = Math.abs(y - drag.y0);
        }
        show();
      },
      up() {
        if (drag && drag.mode === 'new' && (sel.w < 2 || sel.h < 2)) sel = null;
        drag = null; show();
      },
      dragging: () => !!drag,
      overSel: p => inside(p),
      selectAll() { commit(); sel = { x: 0, y: 0, w: cv.width, h: cv.height, float: null }; show(); },
      copy() {
        if (!sel) return false;
        NS.paintClip = sel.float ? clone(sel.float) : region(sel.x, sel.y, sel.w, sel.h);
        return true;
      },
      cut() {
        if (!ctl.copy()) return false;
        ctl.del(); return true;
      },
      del() {
        if (!sel) return false;
        if (!sel.float) { o.snap(); g.fillStyle = o.bg(); g.fillRect(sel.x, sel.y, sel.w, sel.h); o.mark(); }
        sel = null; drag = null; show(); return true;
      },
      paste() {
        const c = NS.paintClip; if (!c) return false;
        commit();
        o.snap();
        if (c.width > cv.width || c.height > cv.height) {      // 粘贴的图比画布大：自动扩大画布
          const old = region(0, 0, cv.width, cv.height), w = Math.max(cv.width, c.width), h = Math.max(cv.height, c.height);
          cv.width = w; cv.height = h; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.drawImage(old, 0, 0);
          o.onResize && o.onResize(w, h);
        }
        // 粘贴到当前可见区域的左上角（同原版）
        const x = Math.max(0, Math.min(cv.width - c.width, Math.round(wrap.scrollLeft - cv.offsetLeft))), y = Math.max(0, Math.min(cv.height - c.height, Math.round(wrap.scrollTop - cv.offsetTop)));
        sel = { x, y, w: c.width, h: c.height, float: clone(c) }; show(); o.mark();
        return true;
      },
      crop() {
        if (!sel) return false;
        const src = sel.float ? sel.float : region(sel.x, sel.y, sel.w, sel.h);
        o.snap();
        cv.width = sel.w; cv.height = sel.h; g.fillStyle = '#ffffff'; g.fillRect(0, 0, sel.w, sel.h); g.drawImage(src, 0, 0);
        sel = null; drag = null; show(); o.mark(); o.onResize && o.onResize(cv.width, cv.height);
        return true;
      },
      /* 键盘：返回 true = 已处理 */
      key(e) {
        const k = (e.key || '').toLowerCase(), c = e.ctrlKey || e.metaKey;
        if (c && k === 'a') { ctl.selectAll(); return 'select'; }
        if (c && k === 'c') return ctl.copy();
        if (c && e.shiftKey && k === 'x') return ctl.crop();
        if (c && k === 'x') return ctl.cut();
        if (c && k === 'v') return ctl.paste() ? 'select' : false;
        if (!c && (e.key === 'Delete' || e.key === 'Backspace')) return ctl.del();
        if (!c && e.key === 'Escape' && sel) { commit(); return true; }
        if (!c && sel && /^Arrow/.test(e.key)) {
          lift(); const d = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowLeft') sel.x -= d; else if (e.key === 'ArrowRight') sel.x += d; else if (e.key === 'ArrowUp') sel.y -= d; else sel.y += d;
          show(); return true;
        }
        return false;
      },
      destroy() { box.remove(); }
    };
    return ctl;
  };
})();
