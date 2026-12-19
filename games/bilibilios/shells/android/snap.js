/* ===========================================================
   Android · snap.js —— 把真实 DOM 画面截成图片（截屏用）
   做法：克隆节点 → 内联计算样式（含 ::before/::after）→ canvas 换成图片 → SVG foreignObject → 画到 canvas → PNG
   画到 canvas 失败（个别浏览器会污染画布）时退回 SVG 图片
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};

  const PROPS = ['display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'box-sizing', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items', 'align-self', 'align-content', 'justify-content', 'justify-items', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end', 'grid-auto-rows', 'order', 'overflow-x', 'overflow-y',
    'transform', 'transform-origin', 'opacity', 'visibility', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'box-shadow', 'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration-line', 'text-shadow', 'text-overflow',
    'white-space', 'word-break', 'overflow-wrap', 'vertical-align', 'clip-path', 'filter', 'mix-blend-mode', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset',
    'stroke-linecap', 'stroke-linejoin', 'object-fit', 'column-count', '-webkit-line-clamp', '-webkit-box-orient', '-webkit-text-stroke-width', '-webkit-text-stroke-color', 'font-variant-numeric', 'zoom'];

  let fontP = null; // 字体只取一次（纯资源缓存）
  function fontCss() {
    if (fontP) return fontP;
    fontP = fetch(OSSim.url('shared/fonts/roboto-var.woff2')).then(r => r.blob()).then(b => new Promise(res => {
      const fr = new FileReader(); fr.onload = () => res('@font-face{font-family:"OSSim Roboto";font-weight:100 900;src:url(' + fr.result + ') format("woff2");}'); fr.onerror = () => res(''); fr.readAsDataURL(b);
    })).catch(() => '');
    return fontP;
  }
  function styleOf(cs) {
    let s = '';
    for (const p of PROPS) { const v = cs.getPropertyValue(p); if (v !== '' && v != null) s += p + ':' + v + ';'; }
    return s;
  }
  function pseudo(orig, which) {
    const cs = getComputedStyle(orig, which);
    const c = cs.getPropertyValue('content');
    if (!c || c === 'none' || c === 'normal' || cs.display === 'none') return null;
    const sp = document.createElement('span');
    sp.setAttribute('style', styleOf(cs));
    const txt = c.replace(/^["']|["']$/g, '');
    if (txt && !/^url\(/.test(c)) sp.textContent = txt;
    return sp;
  }
  function inline(orig, clone) {
    if (orig.nodeType !== 1) return;
    const cs = getComputedStyle(orig);
    if (cs.display === 'none') { clone.remove(); return; }
    const tag = orig.tagName;
    if (tag === 'CANVAS') {
      const img = document.createElement('img');
      try { img.src = orig.toDataURL('image/png'); } catch (e) {}
      img.setAttribute('style', styleOf(cs));
      clone.replaceWith(img); return;
    }
    if (tag === 'IFRAME' || tag === 'VIDEO') {
      const d = document.createElement('div'); d.setAttribute('style', styleOf(cs) + 'background:#000;'); clone.replaceWith(d); return;
    }
    if (tag === 'SCRIPT' || tag === 'STYLE') { clone.remove(); return; }
    clone.setAttribute('style', styleOf(cs));
    if (tag === 'INPUT') clone.setAttribute('value', orig.value);
    if (tag === 'TEXTAREA') clone.textContent = orig.value;
    if (orig.scrollTop || orig.scrollLeft) {
      // 滚动位置：用内层平移来还原
      const sh = document.createElement('div');
      sh.setAttribute('style', 'position:relative;transform:translate(' + (-orig.scrollLeft) + 'px,' + (-orig.scrollTop) + 'px);');
      while (clone.firstChild) sh.appendChild(clone.firstChild);
      clone.appendChild(sh);
      const oc = Array.from(orig.childNodes), cc = Array.from(sh.childNodes);
      oc.forEach((o, i) => cc[i] && inline(o, cc[i]));
    } else {
      const oc = Array.from(orig.childNodes), cc = Array.from(clone.childNodes);
      oc.forEach((o, i) => cc[i] && inline(o, cc[i]));
    }
    const b = pseudo(orig, '::before'), a = pseudo(orig, '::after');
    if (b && tag !== 'svg') clone.insertBefore(b, clone.firstChild);
    if (a && tag !== 'svg') clone.appendChild(a);
  }

  /* 截取 el（逻辑像素 w×h），返回 { url, png } */
  NS.snapshot = async function (el, opt) {
    opt = opt || {};
    const w = el.offsetWidth, h = el.offsetHeight;
    const clone = el.cloneNode(true);
    inline(el, clone);
    clone.style.position = 'relative'; clone.style.left = '0'; clone.style.top = '0'; clone.style.transform = 'none'; clone.style.margin = '0';
    clone.style.width = w + 'px'; clone.style.height = h + 'px'; clone.style.overflow = 'hidden';
    const font = await fontCss();
    const html = new XMLSerializer().serializeToString(clone);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><foreignObject x="0" y="0" width="100%" height="100%">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + w + 'px;height:' + h + 'px;overflow:hidden;position:relative"><style>' + font + '</style>' + html + '</div></foreignObject></svg>';
    const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    const scale = opt.scale || Math.min(2, window.devicePixelRatio || 1);
    try {
      const img = await OSSim.u.loadImage(svgUrl);
      const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      return { url: c.toDataURL(opt.type || 'image/png', .9), png: true, w, h };
    } catch (e) {
      return { url: svgUrl, png: false, w, h };
    }
  };
})();
