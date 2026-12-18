/* ===========================================================
   ChromeOS · apps/browser2.js —— 浏览器页面：哔哩哔哩（真实网页）、chrome:// 内部页面（历史记录/书签/关于）、
   本地文件（file://）、断网错误页
   网络策略（shared/web/bilibili.js）：只能打开哔哩哔哩；其它任何网址 → "未连接到互联网"
   resolve(url) → { title, icon?, html | native(container, ctx), noHistory? }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { esc } = OSSim.u;
  const P = NS.browserPages = {};
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;   // 由 browser.js 懒加载
  /* 本地 HTML 显示在 allow-same-origin 的 iframe 里：去掉外部资源，也去掉页面脚本（同源脚本能借父页面联网） */
  const lock = h => OSSim.web && OSSim.web.lockdown ? OSSim.web.lockdown(h, { scripts: false }) : h;
  const INTERNAL = /^chrome:\/\/(history|bookmarks|settings\/help)\/?(\?.*)?$/i;

  const css = dark => '<style>:root{color-scheme:' + (dark ? 'dark' : 'light') + '}body{margin:0;font-family:"OSSim Roboto","Noto Sans SC","Microsoft YaHei",sans-serif;background:' + (dark ? '#1b1d21' : '#fff') + ';color:' + (dark ? '#e3e3e8' : '#1d1f24') + ';line-height:1.7}a{color:' + (dark ? '#8ab4ff' : '#1a56c4') + ';text-decoration:none}a:hover{text-decoration:underline}.w{max-width:760px;margin:0 auto;padding:28px 24px}h1{font-weight:500;font-size:28px;margin:.2em 0}.dim{color:' + (dark ? '#9aa0aa' : '#666') + '}.card{border:1px solid ' + (dark ? '#3a3d44' : '#dde0e6') + ';border-radius:14px;padding:14px 18px;margin:12px 0}' +
    '.btn{display:inline-block;padding:8px 22px;border-radius:20px;background:' + (dark ? '#a8c7fa' : '#0b57d0') + ';color:' + (dark ? '#062e6f' : '#fff') + ';font-weight:500}.btn:hover{text-decoration:none;filter:brightness(1.08)}</style>';
  const doc = (title, body, dark) => '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' + css(dark) + '</head><body>' + body + '</body></html>';

  /* ---------- 地址栏输入 → 地址：本机文件、chrome:// 照常；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） ---------- */
  P.normalize = function (input) {
    const v = String(input || '').trim(); if (!v) return BH;
    if (/^file:\/\//i.test(v) || INTERNAL.test(v)) return v;
    if (/^\//.test(v)) return 'file://' + v;
    const B = bili();
    if (!B) return v;
    if (/^search:/i.test(v)) return B.search(v.slice(7));   // 启动器"在网上搜索" → 哔哩哔哩搜索（搜索引擎只有哔哩哔哩）
    return B.fromInput(v) || B.address(v);
  };

  function errorPage(url, dark, kind) {
    const host = (url.match(/^\w+:\/\/([^\/]+)/) || [])[1] || url;
    if (kind === 404) return { title: host, noHistory: true, html: doc('找不到您的文件', '<div class="w" style="margin-top:12vh"><div style="font-size:64px">:(</div><h1>找不到您的文件</h1><p>该文件可能已被移至别处、修改或删除。</p><p class="dim" style="font-size:12px">ERR_FILE_NOT_FOUND</p></div>', dark) };
    const dino = '<svg width="64" height="68" viewBox="0 0 32 34" fill="' + (dark ? '#9aa0aa' : '#535353') + '"><path d="M15 0h14v2h2v8h-8v2h6v2h-8v4h4v4h-2v-2h-2v6h-2v2h-2v2h-2v4h2v2h-4v-6h-2v2h-2v2h-2v2h2v2H5v-8H3v-2H1v-2H0V12h2v4h2v2h2v2h4v-2h2v-2h2V2h1z"/><rect x="18" y="2" width="2" height="2" fill="' + (dark ? '#1b1d21' : '#fff') + '"/></svg>';
    return { title: host, noHistory: true, html: doc('未连接到互联网', '<div class="w" style="margin-top:12vh">' + dino + '<h1>未连接到互联网</h1><p>请试试以下办法：</p><ul class="dim"><li>检查网线、调制解调器和路由器</li><li>重新连接到 Wi-Fi 网络</li></ul><p>这台设备目前只能访问哔哩哔哩。</p><p style="margin:22px 0"><a class="btn" href="' + BH + '">打开哔哩哔哩</a></p><p class="dim" style="font-size:12px">ERR_INTERNET_DISCONNECTED</p></div>', dark) };
  }

  function localFile(path, S, dark) {
    const st = S.fs.stat(path); if (!st) return errorPage('file://' + path, dark, 404);
    if (st.isDir) return { title: path, html: doc(path, '<div class="w"><h1>' + esc(path) + ' 的索引</h1>' + S.fs.list(path).map(s => '<div><a href="file://' + esc(s.path) + '">' + esc(s.name) + (s.isDir ? '/' : '') + '</a></div>').join('') + '</div>', dark) };
    const m = st.mime || '', data = String(S.fs.read(path));
    if (/html/.test(m) || st.ext === 'html' || st.ext === 'htm') return { title: st.name, html: lock(data) };
    if (/^image\//.test(m) && /^data:/.test(data)) return { title: st.name, html: doc(st.name, '<div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#202124"><img src="' + data + '" style="max-width:96%;max-height:96vh"></div>', true) };
    return { title: st.name, html: doc(st.name, '<pre style="white-space:pre-wrap;margin:0;padding:16px;font:14px/1.6 \'OSSim Mono\',monospace">' + esc(data) + '</pre>', dark) };
  }

  function listPage(title, items, dark, clearKey) {
    return { title, noHistory: true, html: doc(title, '<div class="w"><h1>' + title + '</h1>' + (clearKey ? '<p><a href="chrome://' + clearKey + '?clear=1">清除全部</a></p>' : '') + (items.length ? items.map(x => '<div class="card"><a href="' + esc(x.u) + '"><b>' + esc(x.t || x.u) + '</b></a><div class="dim" style="font-size:12px">' + esc(x.u) + (x.time ? ' · ' + esc(NS.ui.fmtTime(x.time)) : '') + '</div></div>').join('') : '<p class="dim">这里还没有内容。</p>') + '</div>', dark) };
  }

  P.resolve = function (url, S, o) {
    const dark = !!(o && o.dark); let m;
    const B = bili();
    if (B && B.match(url)) return { title: B.title(url), icon: B.iconUrl(), native(el, ctx) { B.render(el, url, { spin: 'material', color: dark ? '#a8c7fa' : '#0b57d0', onLoading: ctx.loading }); } };
    if ((m = url.match(INTERNAL))) {
      const host = m[1].toLowerCase(), qs = new URLSearchParams((m[2] || '').slice(1));
      if (host === 'history') { if (qs.get('clear')) S.store.set('browser:history', []); return listPage('历史记录', S.store.get('browser:history', []) || [], dark, 'history'); }
      if (host === 'bookmarks') return listPage('书签', S.store.get('browser:bm', []) || [], dark);
      return { title: '关于 Chrome', noHistory: true, html: doc('关于 Chrome', '<div class="w"><h1>关于 Chrome</h1><p>版本 ' + esc(S.set.version) + '（正式版本）（64 位）</p><p class="dim">这是 Chrome 浏览器界面的复刻学习作品，与 Google 无关，不含任何原版素材。这台设备没有连接到互联网，只能浏览哔哩哔哩和本机文件。</p></div>', dark) };
    }
    if ((m = url.match(/^file:\/\/(\/.*)$/i))) { let p = m[1]; try { p = decodeURIComponent(p); } catch (e) {} return localFile(p, S, dark); }
    return errorPage(url, dark);
  };
})();
