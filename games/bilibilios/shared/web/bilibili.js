/* ===========================================================
   OSSim 共享 · web/bilibili.js —— 网络策略 + 浏览器里的真实哔哩哔哩
   项目发布在 B 站 Toy 平台：所有浏览器只能打开 B 站（真实网页，放在 iframe 里），其它任何网站一律显示断网错误页。
   整个项目里唯一的真实网络请求 = 浏览器里的 B 站 iframe（bilibili.com 及其子域、b23.tv）。
   标志、图标全部自绘。

   浏览器应用里按需懒加载（不进 index.html）：
     OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(() => OSSim.web.bilibili)

   OSSim.web.bilibili
     HOME / SLOGAN             'https://www.bilibili.com/' / 首页标题
     match(url)                是否 B 站地址（bilibili.com 及子域、b23.tv、裸 BV 号 / av 号）
     normalize(input)          B 站地址 / BV 号 / av 号 → 规范 https 网址；不是 B 站返回 null
     search(kw)                B 站搜索页网址
     isUrlLike(s)              像网址（带协议、域名、IP、localhost、路径）
     fromInput(s)              地址栏输入：B 站 → 规范网址；不像网址 → B 站搜索；其它网址 → null（调用方显示断网错误页）
     address(s, scheme)        非 B 站网址补全成完整地址（错误页 / 地址栏显示用），scheme 默认 'https://'
     hostOf(url)               任意网址的主机名
     title(url) / host(url)    B 站页面的标签页标题 / 主机名（iframe 跨域读不到真实标题）
     icon(size) / iconUrl()    站点小图标（自绘 SVG / data URL）
     markup(url)               静态占位（标签页缩略图等用；不含 iframe，不联网）
     render(el, url, o)        在 el 里放真实 B 站 iframe（el 要有确定的宽高；static 定位会改成 relative），
                               返回 { url, title, frame, loading, reload(), destroy() }；同一个 el 再次 render 会先 destroy 上一个
                               o = { spin: 'spokes'|'material'|'dots'|'ring'|'none' 加载转圈样式, color 转圈颜色,
                                     onLoading(bool) 开始/结束加载（给浏览器自己的进度条、标签页转圈用）, setTitle(t) }
   OSSim.web.lockdown(html)    给 iframe srcdoc 里的本地 HTML 加 CSP：禁止一切外部请求
   OSSim.web.scrub(html)       innerHTML 方式显示本地 HTML 前：去掉脚本、内嵌框架和所有外部资源地址
   OSSim.web.isExternal(url)   是否指向外部网络
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  const WEB = OSSim.web = OSSim.web || {};
  const HOME = 'https://www.bilibili.com/';
  const PINK = '#FB7299';
  const SLOGAN = '哔哩哔哩 (゜-゜)つロ 干杯~-bilibili';
  /* 不给 allow-top-navigation：B 站页面不能把整个模拟器跳走；新窗口链接在真实浏览器新标签里打开 */
  const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation';
  const ALLOW = 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================= 地址 ================= */
  const isBiliHost = h => h === 'bilibili.com' || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.bilibili\.com$/.test(h) || h === 'b23.tv';
  const idOf = s => { let m = /^bv([0-9a-z]{10})$/i.exec(s); if (m) return 'BV' + m[1]; m = /^av(\d{1,12})$/i.exec(s); return m ? 'av' + m[1] : null; };
  function normalize(input) {
    const s = String(input == null ? '' : input).trim();
    if (!s || /\s/.test(s)) return null;
    const id = idOf(s);
    if (id) return 'https://www.bilibili.com/video/' + id + '/';
    /* 只认 http/https 或不带协议；路径必须以 / 开头（防止 bilibili.com@别的网站 这种写法） */
    const m = /^(?:(?:https?):)?(?:\/\/)?([a-z0-9.-]+)(?::(\d+))?(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i.exec(s);
    if (!m || (m[2] && m[2] !== '80' && m[2] !== '443')) return null;
    let host = m[1].toLowerCase().replace(/\.$/, '');
    if (!isBiliHost(host)) return null;
    if (host === 'bilibili.com') host = 'www.bilibili.com';
    return 'https://' + host + (m[3] || '/') + (m[4] || '') + (m[5] || '');
  }
  const match = url => !!normalize(url);
  const search = kw => 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(String(kw == null ? '' : kw).trim());
  function isUrlLike(s) {
    s = String(s == null ? '' : s).trim();
    if (!s || /\s/.test(s)) return false;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) || /^[\/\\]/.test(s)) return true;          // 协议（about: file: ossim: C:）、路径
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?([\/?#]|$)/.test(s)) return true;           // IP
    return /^[^\/?#:]+\.[a-z][a-z0-9-]*\.?(:\d+)?([\/?#]|$)/i.test(s);           // 域名.后缀
  }
  function fromInput(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return null;
    return normalize(s) || (isUrlLike(s) ? null : search(s));
  }
  function address(s, scheme) {
    s = String(s == null ? '' : s).trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^localhost:\d/i.test(s)) return s;
    if (/^\/\//.test(s)) return 'https:' + s;
    const u = (scheme || 'https://') + s;
    return /^[a-z]+:\/\/[^\/?#]+$/i.test(u) ? u + '/' : u;
  }
  const hostOf = url => { const m = /^[a-z][a-z0-9+.-]*:\/\/([^\/?#]*)/i.exec(String(url || '')); return m ? m[1].toLowerCase() : String(url || ''); };
  const host = url => { const u = normalize(url); return u ? hostOf(u) : ''; };
  function title(url) {
    const u = normalize(url); if (!u) return '';
    const m = /^https:\/\/([^\/?#]+)(\/[^?#]*)(\?[^#]*)?/.exec(u), h = m[1], p = m[2];
    let qs; try { qs = new URLSearchParams((m[3] || '').slice(1)); } catch (e) { qs = new URLSearchParams(); }
    const v = /^\/video\/((?:BV|av)\w+)/i.exec(p);
    if (v) return v[1] + '_哔哩哔哩_bilibili';
    if (h === 'search.bilibili.com' || /^\/search/.test(p)) { const k = (qs.get('keyword') || '').trim(); return (k || '搜索') + '-哔哩哔哩_bilibili'; }
    if (h === 'space.bilibili.com') return '个人空间-哔哩哔哩';
    if (h === 'live.bilibili.com') return '哔哩哔哩直播，二次元弹幕直播平台';
    if (h === 't.bilibili.com') return '动态首页-哔哩哔哩';
    if (h === 'b23.tv') return '哔哩哔哩';
    return SLOGAN;
  }

  /* ================= 图形（自绘，不用 B 站原版素材） ================= */
  const TV = '<rect x="2.6" y="6.2" width="18.8" height="13.6" rx="3.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 2.8l3 3M16 2.8l-3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10.2 10.4v5.2l4.4-2.6z" fill="currentColor"/>';
  const icon = sz => '<svg viewBox="0 0 32 32" width="' + (sz || 16) + '" height="' + (sz || 16) + '" aria-hidden="true"><rect width="32" height="32" rx="8" fill="' + PINK + '"/><g transform="translate(4 4)" color="#fff">' + TV + '</g></svg>';
  const iconUrl = () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon(32).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  const markup = url => '<div class="ossim-bili-ph"><i>' + icon(56) + '</i><b>' + esc(title(url) || SLOGAN) + '</b><small>' + esc(host(url) || 'www.bilibili.com') + '</small></div>';

  /* 加载转圈：各浏览器按自己系统的风格选 */
  function spinner(kind, color) {
    const c = color ? ' style="--obs-c:' + esc(color) + '"' : '';
    if (kind === 'none') return '';
    if (kind === 'spokes') return '<div class="obs-spokes"' + c + '>' + Array.from({ length: 12 }, (_, i) => '<i style="transform:rotate(' + i * 30 + 'deg);opacity:' + (0.25 + 0.75 * i / 11).toFixed(2) + '"></i>').join('') + '</div>';
    if (kind === 'material') return '<svg class="obs-mat"' + c + ' viewBox="0 0 48 48" width="40" height="40"><circle cx="24" cy="24" r="19" fill="none" stroke-width="4.4" stroke-linecap="round"/></svg>';
    if (kind === 'dots') return '<div class="obs-dots"' + c + '>' + '<i></i>'.repeat(5) + '</div>';
    return '<div class="obs-ring"' + c + '></div>';
  }

  /* ================= 样式（只注入一次；见 ensureCss） ================= */
  const CSS = [
    '.ossim-bili{position:absolute;inset:0;overflow:hidden;background:#fff}',
    '.ossim-bili>iframe{display:block;width:100%;height:100%;border:0;margin:0;background:#fff}',
    '.ossim-bili-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#fff;transition:opacity .3s;pointer-events:none}',
    '.ossim-bili-load.off{opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s}',
    '@keyframes obs-r{to{transform:rotate(360deg)}}',
    '.obs-ring{width:30px;height:30px;box-sizing:border-box;border-radius:50%;border:3px solid rgba(0,0,0,.1);border-top-color:var(--obs-c,#0067c0);animation:obs-r .8s linear infinite}',
    '.obs-spokes{position:relative;width:30px;height:30px;animation:obs-r 1s steps(12) infinite}',
    '.obs-spokes i{position:absolute;left:13.5px;top:0;width:3px;height:9px;border-radius:2px;background:var(--obs-c,#8e8e93);transform-origin:1.5px 15px}',
    '.obs-mat{animation:obs-r 1.6s linear infinite}.obs-mat circle{stroke:var(--obs-c,#1a73e8);stroke-dasharray:1 200;animation:obs-dash 1.4s ease-in-out infinite}',
    '@keyframes obs-dash{0%{stroke-dasharray:1 200;stroke-dashoffset:0}50%{stroke-dasharray:90 200;stroke-dashoffset:-30}100%{stroke-dasharray:90 200;stroke-dashoffset:-118}}',
    '.obs-dots{position:relative;width:40px;height:40px}',
    '.obs-dots i{position:absolute;inset:0;opacity:0;animation:obs-orbit 4.4s infinite}',
    '.obs-dots i::after{content:"";position:absolute;left:50%;top:0;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--obs-c,#0078d4)}',
    '.obs-dots i:nth-child(2){animation-delay:.24s}.obs-dots i:nth-child(3){animation-delay:.48s}.obs-dots i:nth-child(4){animation-delay:.72s}.obs-dots i:nth-child(5){animation-delay:.96s}',
    '@keyframes obs-orbit{0%{transform:rotate(225deg);opacity:1;animation-timing-function:ease-out}7%{transform:rotate(345deg);animation-timing-function:linear}30%{transform:rotate(455deg);animation-timing-function:ease-in-out}39%{transform:rotate(690deg);animation-timing-function:linear}70%{transform:rotate(815deg);opacity:1;animation-timing-function:ease-out}75%{transform:rotate(945deg);animation-timing-function:ease-out}76%,100%{transform:rotate(945deg);opacity:0}}',
    '.ossim-bili-ph{box-sizing:border-box;min-height:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;background:#fff;color:#18191c;text-align:center;font:15px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}',
    '.ossim-bili-ph i{display:block;line-height:0}.ossim-bili-ph b{font-weight:600}.ossim-bili-ph small{color:#9499a0;font-size:13px}'
  ].join('');
  /* 样式只注入一次：主文档 <head>；页面在 Shadow DOM 里（XP 的 IE）时注入到那个 shadow root */
  function ensureCss(node) {
    const rn = node && node.getRootNode ? node.getRootNode() : document;
    const box = rn instanceof ShadowRoot ? rn : document.head;
    if (!box || Array.from(box.children).some(c => c.localName === 'style' && c.hasAttribute('data-ossim-bili'))) return;
    const s = document.createElement('style'); s.setAttribute('data-ossim-bili', ''); s.textContent = CSS; box.appendChild(s);
  }
  if (typeof document !== 'undefined' && document.head) ensureCss(document);

  /* ================= 渲染：真实 B 站 iframe ================= */
  function render(el, url, o) {
    o = o || {};
    if (el.__bili) el.__bili.destroy();
    ensureCss(el);
    const u = normalize(url) || HOME, t = title(u);
    try { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; } catch (e) {}
    el.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = 'ossim-bili';
    /* 每次导航都新建 iframe：新 iframe 的首次加载会替换 about:blank，不往顶层页面的历史记录里加条目 */
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', SANDBOX);
    f.setAttribute('allow', ALLOW);
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.title = t;
    f.src = u;
    const sp = document.createElement('div'); sp.className = 'ossim-bili-load'; sp.innerHTML = spinner(o.spin, o.color);
    wrap.appendChild(f); wrap.appendChild(sp);
    let dead = false, busy = true;
    const tell = v => { if (o.onLoading) { try { o.onLoading(v); } catch (e) { console.error(e); } } };
    const hide = () => sp.classList.add('off');
    const t1 = setTimeout(hide, 2500);                    // 页面一般已经开始显示了，转圈先撤掉，进度条等 load
    const t2 = setTimeout(() => done(), 20000);           // 网络很慢也别一直转
    function done() { if (dead || !busy) return; busy = false; hide(); clearTimeout(t1); clearTimeout(t2); tell(false); }
    f.addEventListener('load', done);
    el.appendChild(wrap);
    const api = {
      url: u, title: t, frame: f,
      get loading() { return busy; },
      reload() { return render(el, u, o); },
      destroy() {
        if (dead) return;
        dead = true; clearTimeout(t1); clearTimeout(t2);
        if (busy) { busy = false; tell(false); }
        wrap.remove();                                    // 直接移除（改 src 会往顶层历史里加一条）
        if (el.__bili === api) el.__bili = null;
      }
    };
    el.__bili = api;
    tell(true);
    if (o.setTitle) { try { o.setTitle(t); } catch (e) { console.error(e); } }
    return api;
  }

  /* ================= 网络策略：本地 HTML 也不准访问外网 ================= */
  const CSP = "default-src 'none'; img-src data: blob:; media-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";
  const CSS_URL = /url\(\s*(['"]?)\s*(?:(?:[a-z][a-z0-9+.-]*:)?\/\/|https?:)[^)]*\)/gi;
  const RES_ATTR = /^(src|srcset|imagesrcset|href|xlink:href|poster|data|background|action|formaction|ping|lowsrc|dynsrc|longdesc|codebase|manifest)$/i;
  function isExternal(u) {
    u = String(u == null ? '' : u).trim();
    if (/^file:/i.test(u)) return false;
    return /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(u) || /^(https?|ftp|wss?):/i.test(u);
  }
  /* srcdoc 用：加 CSP（拦截图片/脚本/样式/字体/媒体/连接/表单），去掉 meta 跳转与 <base>，外部链接改成不可跳转。
     o.scripts === false：连页面脚本也去掉（iframe 带 allow-same-origin 时用：同源脚本能借父页面绕过 CSP） */
  function lockdown(html, o) {
    const noJs = o && o.scripts === false;
    const s = String(html == null ? '' : html), meta = '<meta http-equiv="Content-Security-Policy" content="' + (noJs ? CSP.replace("script-src 'unsafe-inline'", "script-src 'none'") : CSP) + '">';
    try {
      const d = new DOMParser().parseFromString(s, 'text/html');
      d.querySelectorAll('meta[http-equiv],base,link[rel~="prefetch"],link[rel~="preconnect"],link[rel~="dns-prefetch"],link[rel~="prerender"]').forEach(n => n.remove());
      if (noJs) {
        d.querySelectorAll('script,noscript').forEach(n => n.remove());
        d.querySelectorAll('*').forEach(n => Array.from(n.attributes).forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
      }
      d.querySelectorAll('a[href],area[href]').forEach(a => { if (isExternal(a.getAttribute('href'))) { a.setAttribute('data-ossim-href', a.getAttribute('href')); a.removeAttribute('href'); } a.removeAttribute('target'); });
      return (d.doctype ? '<!doctype html>' : '') + d.documentElement.outerHTML.replace(/<head([^>]*)>/i, '<head$1>' + meta);
    } catch (e) { return meta + s; }
  }
  /* innerHTML 用：去掉脚本/框架/外链样式，删掉所有指向外网的资源属性（普通 <a href> 保留，点击由浏览器拦截） */
  function scrub(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html == null ? '' : html);
    const c = t.content;
    c.querySelectorAll('script,iframe,frame,frameset,object,embed,applet,link,meta,base,portal,noscript').forEach(n => n.remove());
    c.querySelectorAll('*').forEach(n => {
      Array.from(n.attributes).forEach(a => {
        const nm = a.name, v = a.value;
        if (/^on/i.test(nm) || /^\s*javascript:/i.test(v)) n.removeAttribute(nm);
        else if (nm === 'style') { if (CSS_URL.test(v)) n.setAttribute('style', v.replace(CSS_URL, 'none')); CSS_URL.lastIndex = 0; }
        else if (RES_ATTR.test(nm) && !(nm === 'href' && n.localName === 'a')) {
          if (/srcset$/i.test(nm) ? /(^|,)\s*(?:[a-z][\w+.-]*:)?\/\//i.test(v) : isExternal(v)) n.removeAttribute(nm);
        }
      });
      if (n.localName === 'style') n.textContent = n.textContent.replace(CSS_URL, 'none').replace(/@import[^;]*;?/gi, '');
    });
    return t.innerHTML;
  }

  WEB.bilibili = { HOME, SLOGAN, match, normalize, search, isUrlLike, fromInput, address, hostOf, title, host, icon, iconUrl, markup, render };
  WEB.lockdown = lockdown;
  WEB.scrub = scrub;
  WEB.isExternal = isExternal;
})();
