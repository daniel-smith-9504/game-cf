/* ===========================================================
   OSSim 共享 · web/safehtml.js —— 富文本编辑器（contenteditable）的网络防护
   网络策略见 docs/ARCHITECTURE.md："整个项目唯一允许的真实网络请求 = B 站官方外链播放器"。
   从网页复制再粘贴进备忘录/文本编辑/写字板，会把远程 <img>、<iframe>、style 里的 url() 一起带进来并立刻加载；
   这里统一过滤。各外壳在 index.js 的 scripts 里加 '/shared/web/safehtml.js'（体积小、无依赖，启动时加载）。

   OSSim.web.cleanPaste(html)        粘贴/拖入用：只保留文字和基本格式（粗体/斜体/下划线/删除线/标题/列表/引用/表格/代码），
                                     去掉一切资源、链接地址、样式、脚本；data:image 图片保留
   OSSim.web.stripExternal(html)     打开已存文档用：保留原排版，只删掉脚本/框架和所有指向外网的资源地址
                                     （src/srcset/poster/background、非链接的 href、style 和 <style> 里的外部 url()、@import）；
                                     外部链接的 href 挪到 data-href（点不出去）
   OSSim.web.guardEditable(el, o)    给 contenteditable 装粘贴 + 拖放过滤，返回取消函数
                                     o.plain   只插入纯文本（可以是函数，每次粘贴时求值）
                                     o.paste   false = 应用自己处理粘贴（已是纯文本），这里只管拖放
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  const WEB = OSSim.web = OSSim.web || {};
  if (WEB.guardEditable) return;

  const isExt = u => { u = String(u == null ? '' : u).trim(); return !/^file:/i.test(u) && (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(u) || /^(https?|ftp|wss?):/i.test(u)); };
  const CSS_URL = /url\(\s*(['"]?)\s*(?:(?:[a-z][a-z0-9+.-]*:)?\/\/|https?:)[^)]*\)/gi;
  const RES_ATTR = /^(src|srcset|imagesrcset|href|xlink:href|poster|data|background|action|formaction|ping|lowsrc|dynsrc|longdesc|codebase|manifest|cite)$/i;
  const parse = html => { const t = document.createElement('template'); t.innerHTML = String(html == null ? '' : html); return t; };   // template 内容是惰性的：解析时不加载任何资源

  /* ---------- 粘贴：只留基本格式 ---------- */
  const KEEP = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'ins', 'sub', 'sup', 'br', 'p', 'div', 'span', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'hr']);
  const AS_DIV = new Set(['section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'figure', 'figcaption', 'address', 'dl', 'dt', 'dd', 'center', 'details', 'summary', 'caption']);
  const DROP = new Set(['script', 'style', 'link', 'meta', 'base', 'title', 'head', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'video', 'audio', 'source', 'track', 'picture', 'img', 'image', 'svg', 'math', 'canvas', 'noscript', 'template', 'form', 'input', 'button', 'select', 'textarea', 'option', 'map', 'area', 'portal', 'fencedframe', 'dialog']);
  function cleanNode(src, out) {
    src.childNodes.forEach(n => {
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      const tag = n.localName;
      if (tag === 'img') {
        const s = n.getAttribute('src') || '';
        if (/^data:image\//i.test(s)) { const im = document.createElement('img'); im.setAttribute('src', s); if (n.getAttribute('alt')) im.setAttribute('alt', n.getAttribute('alt')); out.appendChild(im); }
        return;
      }
      if (DROP.has(tag)) return;
      let host = out;
      const st = (n.getAttribute('style') || '').toLowerCase();
      const wrap = t => { const w = document.createElement(t); host.appendChild(w); host = w; };
      if (/font-weight\s*:\s*(bold|[6-9]00)/.test(st) && !/^(b|strong|h\d|th)$/.test(tag)) wrap('b');
      if (/font-style\s*:\s*italic/.test(st) && !/^(i|em)$/.test(tag)) wrap('i');
      if (/text-decoration[^;]*underline/.test(st) && tag !== 'u') wrap('u');
      if (/text-decoration[^;]*line-through/.test(st) && !/^(s|strike|del)$/.test(tag)) wrap('s');
      if (KEEP.has(tag) || AS_DIV.has(tag)) {
        const e = document.createElement(KEEP.has(tag) ? tag : 'div');
        if (tag === 'td' || tag === 'th') ['colspan', 'rowspan'].forEach(a => { const v = n.getAttribute(a); if (v && /^\d+$/.test(v)) e.setAttribute(a, v); });
        host.appendChild(e); host = e;
      }
      cleanNode(n, host);   // 其它标签（a、font、label……）只留里面的文字
    });
  }
  function cleanPaste(html) {
    const t = parse(html), d = document.createElement('div');
    cleanNode(t.content, d);
    return d.innerHTML;
  }

  /* ---------- 打开已存文档：保留排版，去掉外网资源 ---------- */
  function stripExternal(html) {
    const s = String(html == null ? '' : html);
    if (!/[<]/.test(s)) return s;
    const t = parse(s), c = t.content;
    c.querySelectorAll('script,iframe,frame,frameset,object,embed,applet,link,meta,base,portal,fencedframe,noscript').forEach(n => n.remove());
    c.querySelectorAll('*').forEach(n => {
      Array.from(n.attributes).forEach(a => {
        const nm = a.name, v = a.value;
        if (/^on/i.test(nm) || /^\s*javascript:/i.test(v)) n.removeAttribute(nm);
        else if (nm === 'style') { if (CSS_URL.test(v)) n.setAttribute('style', v.replace(CSS_URL, 'none')); CSS_URL.lastIndex = 0; }
        else if (nm === 'href' && n.localName === 'a') { if (isExt(v)) { n.setAttribute('data-href', v); n.removeAttribute('href'); } }
        else if (RES_ATTR.test(nm) && (/srcset$/i.test(nm) ? /(^|,)\s*(?:[a-z][\w+.-]*:)?\/\//i.test(v) : isExt(v))) n.removeAttribute(nm);
      });
      if (n.localName === 'a') n.removeAttribute('target');
      if (n.localName === 'style') n.textContent = n.textContent.replace(CSS_URL, 'none').replace(/@import[^;]*;?/gi, '');
    });
    return t.innerHTML;
  }

  /* ---------- 编辑器：粘贴 + 拖放过滤 ---------- */
  let internalDrag = false;   // 本页面里开始的拖动（编辑器内移动文字）走浏览器默认
  document.addEventListener('dragstart', () => { internalDrag = true; }, true);
  document.addEventListener('dragend', () => { internalDrag = false; }, true);
  document.addEventListener('drop', () => { setTimeout(() => { internalDrag = false; }, 0); }, true);
  const exec = (cmd, v) => { try { return document.execCommand(cmd, false, v); } catch (e) { return false; } };
  function insertFrom(dt, plain) {
    const html = dt.getData('text/html'), text = dt.getData('text/plain') || dt.getData('text');
    if (!plain && html) { const c = cleanPaste(html); if (c.trim() && exec('insertHTML', c)) return; }
    if (text) exec('insertText', text);
  }
  function guardEditable(el, o) {
    o = o || {};
    const plain = () => typeof o.plain === 'function' ? !!o.plain() : !!o.plain;
    const onPaste = e => {
      const dt = e.clipboardData || window.clipboardData; if (!dt) return;
      e.preventDefault(); insertFrom(dt, plain());
    };
    const onDrop = e => {
      if (internalDrag) return;
      const dt = e.dataTransfer; if (!dt) return;
      const types = Array.from(dt.types || []);
      if (!types.some(t => t === 'text/html' || t === 'text/uri-list' || t === 'text/plain')) return;
      e.preventDefault();
      if (el.isContentEditable === false) return;
      el.focus();
      const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
      if (r && el.contains(r.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      insertFrom(dt, plain());
    };
    if (o.paste !== false) el.addEventListener('paste', onPaste);
    el.addEventListener('drop', onDrop);
    return () => { el.removeEventListener('paste', onPaste); el.removeEventListener('drop', onDrop); };
  }

  WEB.cleanPaste = cleanPaste;
  WEB.stripExternal = stripExternal;
  WEB.guardEditable = guardEditable;
  if (!WEB.isExternal) WEB.isExternal = isExt;
})();
