/* ===========================================================
   OSSim 内核 · util.js —— 通用工具
   全局只占用一个命名空间 window.OSSim；本文件提供 OSSim.u
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};

  /* ---------- 事件发射器 ---------- */
  class Emitter {
    constructor() { this._ev = Object.create(null); }
    on(type, fn) {
      (this._ev[type] || (this._ev[type] = [])).push(fn);
      return () => this.off(type, fn);
    }
    once(type, fn) {
      const off = this.on(type, function () { off(); return fn.apply(this, arguments); });
      return off;
    }
    off(type, fn) {
      const a = this._ev[type]; if (!a) return;
      const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1);
    }
    emit(type, ...args) {
      const a = this._ev[type]; if (!a) return;
      a.slice().forEach(fn => { try { fn.apply(this, args); } catch (e) { console.error('[OSSim emit ' + type + ']', e); } });
    }
  }

  /* ---------- DOM ---------- */
  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  function hAll(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html);
    return Array.from(t.content.children);
  }
  const q = (sel, root) => (root || document).querySelector(sel);
  const qa = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  /* 事件委托：on(root, 'click', '.item', (e, el) => {}) ；返回解绑函数 */
  function on(root, type, sel, fn, opts) {
    if (typeof sel === 'function') { opts = fn; fn = sel; sel = null; }
    const handler = e => {
      if (!sel) return fn(e, root);
      const el = e.target && e.target.closest ? e.target.closest(sel) : null;
      if (el && root.contains(el)) fn(e, el);
    };
    root.addEventListener(type, handler, opts);
    return () => root.removeEventListener(type, handler, opts);
  }

  /* ---------- 杂项 ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let uidN = 0;
  const uid = (p) => (p || 'u') + Date.now().toString(36) + (uidN++).toString(36);
  function debounce(fn, ms) {
    let t = null;
    const d = function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); };
    d.flush = function () { if (t) { clearTimeout(t); t = null; fn(); } };
    return d;
  }
  function throttle(fn, ms) {
    let last = 0, t = null;
    return function () {
      const now = Date.now(), a = arguments, s = this;
      if (now - last >= ms) { last = now; fn.apply(s, a); }
      else { clearTimeout(t); t = setTimeout(() => { last = Date.now(); fn.apply(s, a); }, ms - (now - last)); }
    };
  }
  const pad = (n, w) => String(n).padStart(w || 2, '0');

  /* ---------- 日期格式化 ----------
     fmtDate(d, 'YYYY/M/D HH:mm:ss ddd')
     记号：YYYY YY M MM D DD H HH h hh m mm s ss A(上午/下午) a(AM/PM) ddd(周一) dddd(星期一) EEE(Mon) */
  const WD_S = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const WD_L = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const WD_E = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MON_E = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(d, f) {
    d = d || new Date();
    const H = d.getHours(), h12 = (H % 12) || 12;
    const map = {
      YYYY: d.getFullYear(), YY: String(d.getFullYear()).slice(2),
      MMM: MON_E[d.getMonth()], MM: pad(d.getMonth() + 1), M: d.getMonth() + 1,
      DD: pad(d.getDate()), D: d.getDate(),
      HH: pad(H), H: H, hh: pad(h12), h: h12,
      mm: pad(d.getMinutes()), m: d.getMinutes(),
      ss: pad(d.getSeconds()), s: d.getSeconds(),
      A: H < 12 ? '上午' : '下午', a: H < 12 ? 'AM' : 'PM',
      dddd: WD_L[d.getDay()], ddd: WD_S[d.getDay()], EEE: WD_E[d.getDay()]
    };
    return f.replace(/YYYY|YY|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|A|a|dddd|ddd|EEE|\[[^\]]*\]/g,
      t => t[0] === '[' ? t.slice(1, -1) : String(map[t]));
  }
  function fmtBytes(n) {
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' ' + u[i];
  }

  /* ---------- 资源加载 ---------- */
  const loaded = Object.create(null);
  function loadScript(url) {
    if (loaded[url]) return loaded[url];
    return (loaded[url] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = url; s.async = false;
      s.onload = () => res(); s.onerror = () => { delete loaded[url]; rej(new Error('脚本加载失败: ' + url)); };
      document.head.appendChild(s);
    }));
  }
  function loadCSS(url) {
    if (loaded[url]) return loaded[url];
    return (loaded[url] = new Promise((res, rej) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = url;
      l.onload = () => res(); l.onerror = () => { delete loaded[url]; rej(new Error('样式加载失败: ' + url)); };
      document.head.appendChild(l);
    }));
  }
  /* 发布包（tools/build_toy.py）：这些地址的内容已经在合并文件（bundle.js/bundle.css）里加载过了，
     之后再 loadScript/loadCSS 同一地址直接算已加载，不会再下载、再执行一遍 */
  function markLoaded(urls) { [].concat(urls || []).forEach(u => { if (u && !loaded[u]) loaded[u] = Promise.resolve(); }); }
  const isLoaded = url => !!loaded[url];   // 已加载或正在加载
  function loadImage(url) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  }
  /* 把 SVG 字符串变成可用于 background-image / <img src> 的 data URL */
  function svgUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/"/g, '%22');
  }
  /* ---------- 矢量背景转位图（性能，只在 WebKit 上做） ----------
     rasterBg(el, url, { scale, factor, reuse }) —— 每次给 el 设 background-image（url = SVG data URL，或 null/'none'）后调用：
     空闲时把 SVG 按 el 的实际像素（offsetWidth × devicePixelRatio × 屏幕缩放，夹在 1～2 倍、总像素 ≤ 4.2M；factor 直接指定倍数）
     画进一张新画布、转成 PNG blob 地址，解码好后换上；reuse = 同一张 SVG 已经转过（任意尺寸）就直接用（要再模糊的背景）。
     原因：WebKit（iPhone/iPad/Mac 的 Safari、B 站 App、iOS 上所有浏览器）不缓存 SVG 图片的渲染结果，每次重画都把带高斯模糊的壁纸重新
     渲染一遍（几十到几百毫秒），拖窗口、Dock 放大、开关应用时壁纸跟着重画就掉帧；换成位图后重画只是贴图。
     Chrome 本身按缩放比缓存 SVG 光栅结果，转换只会在开机时多花主线程时间，所以 Chrome/安卓上不做（URL 加 raster=1/0 可强制开/关，测试用）。
     效果与 background-size:cover 相同。失败（画布被污染、内存不足……）就保持 SVG；换上前 url 已经变了（换了壁纸）就不换。 */
  const UA = navigator.userAgent || '';
  const WEBKIT = /AppleWebKit/.test(UA) && (!/Chrome|Chromium|Edg|OPR|Android|Firefox/.test(UA) || /CriOS|FxiOS|EdgiOS/.test(UA));
  const rasterOn = () => { const m = /[?&]raster=([01])/.exec(location.search); return m ? m[1] === '1' : WEBKIT; };
  const rasterCache = new Map(), rasterAny = new Map();
  function rasterUrl(url, w, h) {
    const key = w + 'x' + h + '|' + url;
    if (rasterCache.has(key)) return rasterCache.get(key);
    const p = new Promise(res => {
      const img = new Image();
      img.onerror = () => res(url);
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = w; c.height = h;      // 每次新建画布（WebKit 复用画布做 drawImage 源会花屏）
          const g = c.getContext('2d', { willReadFrequently: true });   // CPU 画布：toBlob 读回 GPU 画布要等开机时的整页光栅化
          // 按 cover 铺满：比例取根元素 viewBox（没有宽高的 SVG，各浏览器 naturalWidth/Height 不一致；
          // drawImage 到比例不同的矩形时 Chrome 会直接拉伸、不管 preserveAspectRatio），目标矩形与 viewBox 同比例就不会变形
          let nw = img.naturalWidth || w, nh = img.naturalHeight || h;
          try {
            const body = url.slice(url.indexOf(',') + 1), end = body.indexOf('%3E');
            const tag = decodeURIComponent(end > 0 ? body.slice(0, end) : body.slice(0, 800));
            const vb = /viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(tag);
            if (vb && +vb[1] > 0 && +vb[2] > 0) { nw = +vb[1]; nh = +vb[2]; }
          } catch (e) {}
          const s = Math.max(w / nw, h / nh);
          g.drawImage(img, (w - nw * s) / 2, (h - nh * s) / 2, nw * s, nh * s);
          c.toBlob(b => {
            if (!b) return res(url);
            const u = URL.createObjectURL(b), im = new Image();
            im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => res(u), () => res(u));
            im.onerror = () => res(url);
            im.src = u;
          }, 'image/png');
        } catch (e) { res(url); }
      };
      img.src = url;
    });
    rasterCache.set(key, p);
    if (!rasterAny.has(url)) rasterAny.set(url, p);
    return p;
  }
  function rasterBg(el, url, o) {
    if (!el) return;
    o = o || {};
    el.__rasterSrc = url || null;            // 每次设背景都要调用（包括设成 none），旧的转换结果就不会盖回来
    if (!url || !/^data:image\/svg/.test(url) || !rasterOn()) return;
    const apply = p => p.then(u => { if (u !== url && el.__rasterSrc === url) el.style.backgroundImage = 'url("' + u + '")'; });
    if (o.reuse && rasterAny.has(url)) { apply(rasterAny.get(url)); return; }
    const go = () => {
      if (el.__rasterSrc !== url || !el.isConnected) return;
      if (o.reuse && rasterAny.has(url)) { apply(rasterAny.get(url)); return; }
      const sc = o.scale || (OSSim.screen && OSSim.screen.scale) || 1;
      let f = o.factor || Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * sc));
      const W = el.offsetWidth, H = el.offsetHeight;
      if (W < 2 || H < 2) return;
      if (W * H * f * f > 4.2e6) f = Math.max(.5, Math.sqrt(4.2e6 / (W * H)));
      apply(rasterUrl(url, Math.round(W * f), Math.round(H * f)));
    };
    // 先让 SVG 照常显示，等这一帧画完再在空闲时转
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
  }

  /* ---------- 指针拖拽助手 ----------
     drag(el, { start(e,p) → false 取消, move(e,p), end(e,p), threshold })
     p = { x, y, dx, dy, sx, sy } —— 以屏幕坐标（已除以 OSSim 屏幕缩放）计 */
  function drag(el, o) {
    const thr = o.threshold == null ? 0 : o.threshold;
    const down = e => {
      if (e.button != null && e.button !== 0 && e.pointerType === 'mouse') return;
      if (o.filter && !o.filter(e)) return;
      const sc = (OSSim.screen && OSSim.screen.scale) || 1;
      const sx = e.clientX / sc, sy = e.clientY / sc;
      let started = false;
      const pt = ev => {
        const x = ev.clientX / sc, y = ev.clientY / sc;
        return { x, y, dx: x - sx, dy: y - sy, sx, sy };
      };
      const mv = ev => {
        const p = pt(ev);
        if (!started) {
          if (Math.abs(p.dx) < thr && Math.abs(p.dy) < thr) return;
          started = true;
          if (o.start && o.start(e, p) === false) { cleanup(); return; }
        }
        o.move && o.move(ev, p);
      };
      const up = ev => {
        cleanup();
        if (started && o.end) o.end(ev, pt(ev));
        else if (!started && o.tap) o.tap(ev, pt(ev));
      };
      const cleanup = () => {
        window.removeEventListener('pointermove', mv);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      if (thr === 0) { started = true; if (o.start && o.start(e, pt(e)) === false) { cleanup(); return; } }
      if (o.prevent !== false) e.preventDefault();
    };
    el.addEventListener('pointerdown', down);
    return () => el.removeEventListener('pointerdown', down);
  }

  /* ---------- 浮层定位 ----------
     popup(el, { x, y } | { anchor: Element, side:'bottom'|'top'|'right'|'left', align:'start'|'end'|'center' },
           { container, onClose, closeOnOutside:true, minY, maxY })
     el 会被放到 container（默认当前系统的根元素 .ossim-shell-root，系统 CSS 能作用到）内、自动夹在屏幕内；返回 close() */
  function popup(el, pos, opts) {
    opts = opts || {};
    const sr = OSSim.screen && OSSim.screen.root;
    const cont = opts.container || (sr && (sr.querySelector(':scope > .ossim-shell-root') || sr)) || document.body;
    el.style.position = 'absolute';
    el.style.left = '0px'; el.style.top = '0px';
    el.style.visibility = 'hidden';
    cont.appendChild(el);
    const sc = (OSSim.screen && OSSim.screen.scale) || 1;
    const cr = cont.getBoundingClientRect();
    const cw = cr.width / sc, ch = cr.height / sc;
    const w = el.offsetWidth, hgt = el.offsetHeight;
    let x, y;
    if (pos.anchor) {
      const r = pos.anchor.getBoundingClientRect();
      const ax = (r.left - cr.left) / sc, ay = (r.top - cr.top) / sc, aw = r.width / sc, ah = r.height / sc;
      const side = pos.side || 'bottom', align = pos.align || 'start';
      const gap = pos.gap || 0;
      if (side === 'bottom' || side === 'top') {
        x = align === 'end' ? ax + aw - w : align === 'center' ? ax + aw / 2 - w / 2 : ax;
        y = side === 'bottom' ? ay + ah + gap : ay - hgt - gap;
      } else {
        y = align === 'end' ? ay + ah - hgt : align === 'center' ? ay + ah / 2 - hgt / 2 : ay;
        x = side === 'right' ? ax + aw + gap : ax - w - gap;
      }
    } else {
      x = pos.x; y = pos.y;
      if (x + w > cw) x = Math.max(0, x - w);
      if (y + hgt > ch) y = Math.max(0, y - hgt);
    }
    /* opts.minY / opts.maxY：避开顶栏、任务栏等区域 */
    const minY = opts.minY || 0, maxY = opts.maxY != null ? opts.maxY : ch;
    x = clamp(x, 0, Math.max(0, cw - w));
    y = clamp(y, minY, Math.max(minY, maxY - hgt));
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
    el.style.visibility = '';
    let closed = false, offOut = null;
    const close = () => {
      if (closed) return; closed = true;
      if (offOut) offOut();
      el.remove();
      opts.onClose && opts.onClose();
    };
    if (opts.closeOnOutside !== false) {
      const handler = e => { if (!el.contains(e.target) && !(pos.anchor && pos.anchor.contains(e.target))) close(); };
      setTimeout(() => { if (!closed) { document.addEventListener('pointerdown', handler, true); offOut = () => document.removeEventListener('pointerdown', handler, true); } }, 0);
    }
    return close;
  }

  /* ---------- 长按 ---------- */
  function longPress(el, ms, fn) {
    let t = null, sx = 0, sy = 0;
    const cancel = () => { clearTimeout(t); t = null; };
    el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; cancel(); t = setTimeout(() => { t = null; fn(e); }, ms); });
    el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) cancel(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, cancel));
  }

  /* ---------- 随机（可种子） ---------- */
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
  }

  OSSim.Emitter = Emitter;
  OSSim.u = {
    h, hAll, q, qa, esc, on, clamp, lerp, sleep, uid, debounce, throttle, pad,
    fmtDate, fmtBytes, loadScript, loadCSS, markLoaded, isLoaded, loadImage, svgUrl, rasterBg, drag, popup, longPress, rng,
    WD_S, WD_L, WD_E, MON_E
  };
})();
