/* ===========================================================
   iOS · Safari 浏览器（iOS 18 默认"底部标签栏"布局）
   网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页 = 哔哩哔哩；其它任何网址 → "无法打开网页"
   结构：
     ① 网址工具、个人收藏、页面（哔哩哔哩 / 错误页）
     ② 起始页、地址栏编辑、共享/书签面板
     ③ 应用：标签页、导航、工具栏收缩、标签页概览（卡片缩放进出）
   跨块共享挂 NS.safariParts
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const SF = NS.safariParts = NS.safariParts || {};
  const esc = U.esc;
  const A = (href, text, cls) => '<a data-href="' + esc(href) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + text + '</a>';
  SF.BH = 'https://www.bilibili.com/';
  SF.bili = () => OSSim.web && OSSim.web.bilibili;
  SF.biliReady = () => SF.bili() ? Promise.resolve(SF.bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(SF.bili, e => { console.error(e); return null; });
  SF.isBili = u => { const B = SF.bili(); return !!(B && B.match(u)); };

  /* ---------- 网址工具 ---------- */
  SF.parse = function (url) {
    url = String(url || '').trim().replace(/^https?:\/\//i, '');
    const m = /^([^/?#]+)([^?#]*)(\?[^#]*)?/.exec(url) || [];
    const host = (m[1] || '').toLowerCase().replace(/^www\./, '');
    const q = {};
    (m[3] || '').slice(1).split('&').filter(Boolean).forEach(kv => { const i = kv.indexOf('='); try { q[decodeURIComponent(kv.slice(0, i < 0 ? kv.length : i))] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch (e) {} });
    let path = m[2] || '/';
    try { path = decodeURIComponent(path); } catch (e) {}
    return { host, path: path || '/', q };
  };
  /* 地址栏输入 → 网址：B 站 → 真实 B 站；不像网址的 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
  SF.toUrl = function (text) {
    text = String(text || '').trim();
    if (!text) return '';
    const B = SF.bili();
    return B ? B.fromInput(text) || B.address(text) : text;
  };
  const hasScheme = u => /^[a-z][a-z0-9+.-]*:/i.test(String(u || ''));
  SF.display = url => hasScheme(url) && !/^https?:/i.test(url) ? String(url) : SF.parse(url).host;
  SF.full = url => hasScheme(url) ? String(url) : 'https://' + String(url);

  /* ---------- 个人收藏（彩色字母方块） ---------- */
  SF.FAVS = [{ t: '哔哩哔哩', u: SF.BH, c: '#fb7299', l: 'b' }];
  SF.iconFor = function (url, size) {
    const host = SF.parse(url).host;
    const f = SF.isBili(url) ? SF.FAVS[0] : SF.FAVS.find(x => SF.parse(x.u).host === host);   // B 站各子域都用粉色 b
    const letter = f ? f.l : (host.replace(/^(www|m)\./, '')[0] || '?').toUpperCase();
    const color = f ? f.c : ['#64748b', '#0ea5e9', '#a855f7', '#f97316', '#10b981'][NS.hash(host) % 5];
    size = size || 60;
    return '<span class="sf-mono" style="width:' + size + 'px;height:' + size + 'px;background:' + color + ';font-size:' + Math.round(size * (letter.length > 1 ? 0.36 : 0.46)) + 'px;border-radius:' + Math.round(size * 0.23) + 'px">' + esc(letter) + '</span>';
  };

  /* ---------- 页面 ---------- */
  SF.errorPage = url => ({
    title: '无法打开网页', theme: null, cls: 'sfw-err', err: true,
    html: '<div class="er-box"><div class="er-ic">' + NS.sf('wifi', { size: 54 }) + '<i></i></div><h1>无法打开网页</h1><p>Safari 浏览器无法打开该网页，因为 iPhone 未接入互联网。目前只能访问哔哩哔哩。</p><p class="er-url">' + esc(SF.display(url) || url) + '</p>' +
      '<p><a data-href="' + SF.BH + '" style="display:inline-block;margin-top:6px;padding:10px 24px;border-radius:12px;background:#007aff;color:#fff;font-weight:600;text-decoration:none">打开哔哩哔哩</a></p></div>'
  });
  /* 解析网址 → 页面：哔哩哔哩（真实网页；这里的 html 只是标签页缩略图用的占位）或错误页 */
  SF.page = function (url) {
    const B = SF.bili();
    if (B && B.match(url)) return { title: B.title(url), theme: '#ffffff', cls: 'sfw-bili', bili: true, html: B.markup(url) };
    return SF.errorPage(url);
  };
  SF.A = A;
})();

/* ===================== ② 起始页、地址建议、共享 / 书签面板 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const SF = NS.safariParts;
  const esc = U.esc;

  /* 起始页背景（自绘） */
  function bgSvg(c1, c2, c3, kind) {
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset=".55" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + c3 + '"/></linearGradient>' +
      '<filter id="b"><feGaussianBlur stdDeviation="30"/></filter></defs><rect width="390" height="844" fill="url(#g)"/>';
    if (kind === 0) s += '<g filter="url(#b)"><circle cx="300" cy="160" r="140" fill="#fff" opacity=".35"/><circle cx="60" cy="560" r="170" fill="' + c1 + '" opacity=".7"/></g>';
    else if (kind === 1) s += '<path d="M0 520 C120 440 230 600 390 500 V844 H0Z" fill="#fff" opacity=".18"/><path d="M0 620 C140 560 250 700 390 610 V844 H0Z" fill="#fff" opacity=".22"/><path d="M0 720 C120 680 260 780 390 720 V844 H0Z" fill="#fff" opacity=".25"/>';
    else if (kind === 2) s += '<path d="M0 640 L90 520 L170 600 L260 470 L390 610 V844 H0Z" fill="#000" opacity=".25"/><path d="M0 720 L120 600 L210 680 L300 590 L390 680 V844 H0Z" fill="#000" opacity=".3"/>' + Array.from({ length: 40 }, (_, i) => '<circle cx="' + ((i * 97) % 390) + '" cy="' + ((i * 53) % 420) + '" r="' + (i % 3 ? 0.9 : 1.6) + '" fill="#fff" opacity=".7"/>').join('');
    else s += '<g filter="url(#b)">' + [0, 1, 2, 3, 4].map(i => '<ellipse cx="' + (60 + i * 70) + '" cy="' + (150 + (i % 2) * 380) + '" rx="110" ry="70" fill="#fff" opacity=".28" transform="rotate(' + (i * 35) + ' ' + (60 + i * 70) + ' ' + (150 + (i % 2) * 380) + ')"/>').join('') + '</g>';
    return U.svgUrl(s + '</svg>');
  }
  SF.BGS = [
    ['bg-dawn', '#fbc2eb', '#fda085', '#f6d365', 0], ['bg-sea', '#a1c4fd', '#4facfe', '#00b4db', 1], ['bg-night', '#0f2027', '#203a43', '#2c5364', 2],
    ['bg-mint', '#d4fc79', '#96e6a1', '#43cea2', 3], ['bg-lilac', '#e0c3fc', '#8ec5fc', '#a18cd1', 1]
  ].map(b => ({ id: b[0], url: bgSvg(b[1], b[2], b[3], b[4]) }));
  SF.bg = id => { const b = SF.BGS.find(x => x.id === id); return b ? b.url : ''; };

  const tile = (f, i) => '<a class="sp-fav" data-go="' + esc(f.u) + '"' + (i != null ? ' data-fi="' + i + '"' : '') + '>' + SF.iconFor(f.u, 62) + '<span>' + esc(f.t) + '</span></a>';
  const SHIELD = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M12 2.6 4.6 5.4v5.8c0 4.7 3.1 8.7 7.4 10.2 4.3-1.5 7.4-5.5 7.4-10.2V5.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6.4v11.2c2.8-1.3 4.8-4 4.8-7.2V7.9z" fill="currentColor"/></svg>';
  SF.SECS = [['favs', '个人收藏'], ['freq', '常访问的网站'], ['shared', '共享给你'], ['privacy', '隐私报告'], ['reading', '阅读列表'], ['cloud', 'iCloud 标签页']];

  /* ---------- 起始页 ---------- */
  SF.startHTML = function (c) {
    const on = c.secs(), bg = c.bgId(), favs = c.favs();
    let h = '<div class="sp' + (bg ? ' sp-hasbg' : '') + '">';
    if (c.isPrivate && c.isPrivate()) h += '<div class="sp-priv">' + NS.sf('hand-raised-fill', { size: 30 }) + '<b>无痕浏览</b><p>Safari 浏览器不会记住你在无痕浏览中访问的网页、搜索历史或自动填充信息。关闭无痕浏览标签页后，相关的记录会被清除。</p></div>';
    if (on.favs) h += '<div class="sp-sec"><div class="sp-h">个人收藏</div><div class="sp-favs">' + favs.map(tile).join('') + '</div></div>';
    if (on.freq) {
      const hist = c.history().filter(x => SF.isBili(x.u)), cnt = {};
      hist.forEach(x => { cnt[x.u] = (cnt[x.u] || 0) + 1; });
      const list = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 4).map(u => ({ u, t: (hist.find(x => x.u === u) || {}).t || SF.display(u) }));
      if (list.length) h += '<div class="sp-sec"><div class="sp-h">常访问的网站</div><div class="sp-favs">' + list.map(x => tile({ u: x.u, t: x.t.split(/[ _-]/)[0] || x.t })).join('') + '</div></div>';
    }
    if (on.privacy) h += '<div class="sp-sec"><div class="sp-h">隐私报告</div><div class="sp-card sp-priv" data-act="privacy"><span class="sp-shield">' + SHIELD + '</span><b>12</b><p>在过去七天中，Safari 浏览器已阻止 12 个跟踪器对你进行画像，并对它们隐藏了你的 IP 地址。</p></div></div>';
    if (on.reading) {
      const rl = c.reading();
      h += '<div class="sp-sec"><div class="sp-h">阅读列表<a class="sp-all" data-act="reading">显示全部</a></div>' + (rl.length ? '<div class="sp-rl">' + rl.slice(0, 3).map(r => '<a class="sp-card sp-rli" data-go="' + esc(r.u) + '">' + SF.iconFor(r.u, 44) + '<div><b>' + esc(r.t) + '</b><span>' + esc(SF.display(r.u)) + '</span></div></a>').join('') + '</div>' : '<div class="sp-card sp-empty">阅读列表中的项目会显示在这里。</div>') + '</div>';
    }
    h += '<button class="sp-edit" data-act="edit">编辑</button></div>';
    return h;
  };

  /* ---------- 地址栏建议 ---------- */
  SF.suggestHTML = function (c, q) {
    if (!q) return SF.startHTML(c).replace('class="sp', 'class="sp sp-insug');
    const ql = q.toLowerCase();
    const row = (ic, t, sub, attr, cls) => '<a class="sg-row' + (cls ? ' ' + cls : '') + '" ' + attr + '><span class="sg-ic">' + ic + '</span><span class="sg-t"><b>' + t + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</span></a>';
    const mark = s => esc(s).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), m => '<em>' + m + '</em>');
    let h = '<div class="sg">';
    const sugg = [q, q + ' 是什么', q + ' 官网', q + ' 最新消息'];
    h += '<div class="sg-h">哔哩哔哩搜索</div><div class="sg-g">' + sugg.map(s => row(NS.sf('magnifyingglass', { size: 17, weight: 2 }), mark(s), '', 'data-q="' + esc(s) + '"')).join('') + '</div>';
    const hist = c.history().concat(c.bookmarks()).filter((x, i, a) => a.findIndex(y => y.u === x.u) === i && (x.t + x.u).toLowerCase().includes(ql)).slice(0, 4);
    if (hist.length) h += '<div class="sg-h">书签和历史记录</div><div class="sg-g">' + hist.map(x => row(SF.iconFor(x.u, 30), mark(x.t), esc(SF.display(x.u)), 'data-go="' + esc(x.u) + '"')).join('') + '</div>';
    const ptext = c.pageText ? c.pageText() : '';
    if (ptext) {
      const n = (ptext.toLowerCase().split(ql).length - 1);
      h += '<div class="sg-h">在此页面上（' + n + ' 个匹配项）</div><div class="sg-g">' + row(NS.sf('doc-text', { size: 18 }), '查找"' + esc(q) + '"', '', 'data-find="' + esc(q) + '"') + '</div>';
    }
    return h + '</div>';
  };

  /* ---------- 共享面板 ---------- */
  SF.shareSheet = function (c) {
    const t = c.current();
    const repo = NS.contactsOf(c.api.sys);
    const people = repo.favs().concat(repo.all()).filter((x, i, a) => a.indexOf(x) === i && x.phones && x.phones.length).slice(0, 4);
    c.api.ui.sheet({
      cls: 'sf-share', height: 'min(620px, 76%)',
      render(el, sh) {
        el.innerHTML = '<div class="sh-head">' + SF.iconFor(t.url || 'start', 44) + '<div><b>' + esc(t.title || '起始页') + '</b><span>' + esc(t.url ? SF.display(t.url) : '') + ' <em>选项 ›</em></span></div><button class="sh-x">' + NS.sf('xmark', { size: 13, weight: 2.8 }) + '</button></div>' +
          '<div class="sh-people ios-hscroll"><div><a class="sh-p" data-share="隔空投送"><span class="sh-ad">' + NS.sf('airdrop', { size: 36, color: '#fff' }) + '</span><span>隔空投送</span></a>' +
          people.map(p => '<a class="sh-p" data-person="' + esc(p.id) + '">' + NS.contactAvatar(p, 62) + '<span>' + esc(p.name) + '</span></a>').join('') + '</div></div>' +
          '<div class="sh-apps ios-hscroll"><div>' + [['messages', '信息'], ['mail', '邮件'], ['notes', '备忘录'], ['reminders', '提醒事项']].map(a => '<a class="sh-a" data-app="' + a[0] + '">' + NS.iconHTML(a[0], 60) + '<span>' + a[1] + '</span></a>').join('') + '</div></div>' +
          '<div class="sh-acts">' + [['拷贝', 'square-on-square', 'copy'], ['添加到阅读列表', 'eye', 'reading'], ['添加书签', 'book', 'bookmark'], ['添加到个人收藏', 'star', 'fav']].map(a => '<a class="sh-act" data-a="' + a[2] + '">' + a[0] + NS.sf(a[1], { size: 21 }) + '</a>').join('') + '</div>' +
          '<div class="sh-acts">' + [['在页面上查找', 'magnifyingglass', 'find'], ['添加到主屏幕', 'plus', 'home'], ['打印', 'doc-text', 'print']].map(a => '<a class="sh-act" data-a="' + a[2] + '">' + a[0] + NS.sf(a[1], { size: 21 }) + '</a>').join('') + '</div>';
        U.q('.sh-x', el).addEventListener('click', () => sh.close());
        U.on(el, 'click', '[data-share]', (e, b) => { sh.close(); setTimeout(() => SF.airDrop(c), 250); });
        U.on(el, 'click', '[data-person]', (e, b) => { sh.close(); setTimeout(() => c.api.open('messages', { contact: b.getAttribute('data-person'), text: t.url || '' }), 250); });
        U.on(el, 'click', '[data-app]', (e, b) => { sh.close(); setTimeout(() => SF.shareTo(c, b.getAttribute('data-app'), t), 250); });
        U.on(el, 'click', '[data-a]', (e, b) => { sh.close(); setTimeout(() => c.shareAction(b.getAttribute('data-a')), 250); });
      }
    });
  };

  /* 分享到 App：信息（新信息草稿）、邮件（新邮件）、备忘录（新建一条备忘录）、提醒事项（新提醒，带网址） */
  SF.shareTo = function (c, app, t) {
    const api = c.api, sys = api.sys, u = t.url || '', title = t.title || '起始页';
    if (app === 'messages') api.open('messages', { compose: true, text: u });
    else if (app === 'mail') api.open('mail', { compose: { sub: title, quote: '\n\n' + u } });
    else if (app === 'notes') {
      try {
        const dir = '/var/mobile/Library/Notes', name = sys.fs.uniqueName(dir, title.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 40) || '网页', '.txt');
        sys.fs.write(dir + '/' + name, title + '\n' + u + '\n', { parents: true });
        api.open('notes', { path: dir + '/' + name });
      } catch (e) { api.toast('无法存储到"备忘录"'); }
    } else if (app === 'reminders') {
      const RP = NS.remParts, seed = RP && RP.seed ? RP.seed() : { lists: [], items: [] };
      if (sys.apps.running.has('reminders')) sys.apps.terminate('reminders');
      const lists = sys.store.get('app.reminders.lists', null) || seed.lists, items = sys.store.get('app.reminders.items', null) || seed.items;
      items.push({ id: 'i' + Date.now().toString(36), list: lists[0] ? lists[0].id : '', title, notes: '', url: u, due: null, hasTime: false, flag: false, prio: 0, done: false, doneAt: 0, created: Date.now() });
      sys.store.set('app.reminders.lists', lists); sys.store.set('app.reminders.items', items);
      api.toast('已添加到"' + (lists[0] ? lists[0].name : '提醒事项') + '"', { icon: 'checkmark' });
    }
  };
  /* 隔空投送：附近的设备（同一个人的 iPad / Mac），选中后显示发送进度 */
  SF.airDrop = function (c) {
    const api = c.api, me = api.sys.settings.userName || '我';
    const devs = [[me + '的 iPad', 'ipad'], [me + '的 MacBook Pro', 'laptopcomputer']];
    api.ui.sheet({ title: '隔空投送', right: [{ text: '完成', bold: true }], height: 'min(420px, 60%)', render(el) {
      el.innerHTML = '<div class="sf-ad"><p>附近的设备</p><div class="sf-ad-row">' + devs.map((d, i) => '<button class="sf-ad-d" data-i="' + i + '"><span class="sf-ad-ic"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#e5e5ea"/><text x="32" y="40" font-size="22" text-anchor="middle" fill="#3a3a3c">' + (i ? 'Mac' : 'iPad') + '</text></svg><i></i></span><span>' + esc(d[0]) + '</span><em></em></button>').join('') + '</div></div>';
      U.on(el, 'click', '.sf-ad-d', (e, b) => {
        if (b.classList.contains('sending') || b.classList.contains('sent')) return;
        b.classList.add('sending'); U.q('em', b).textContent = '正在发送…';
        api.timeout(() => { b.classList.remove('sending'); b.classList.add('sent'); U.q('em', b).textContent = '已发送'; }, 1600);
      });
    } });
  };

  /* ---------- 书签 / 阅读列表 / 历史记录 ---------- */
  SF.bookSheet = function (c, which) {
    const ui = c.api.ui;
    let seg = which || 0;
    ui.sheet({
      cls: 'sf-books grouped', right: [{ text: '完成', bold: true }], title: '',
      render(el, sh) {
        const segc = ui.segmented(['书签', '阅读列表', '历史记录'], seg, i => { seg = i; paint(); });
        U.q('.sh-title', sh.el.parentNode).appendChild(segc.el);
        const body = U.h('<div class="bk-body"></div>');
        el.appendChild(body);
        function go(u) { sh.close(); setTimeout(() => c.go(u), 200); }
        function paint() {
          body.innerHTML = '';
          if (seg === 0) {
            ui.list(body, [{ rows: [{ title: '个人收藏', icon: 'star', chevron: true, onTap: () => { seg = 3; paint(); } }].concat(c.bookmarks().map(b => ({ title: b.t, icon: { html: SF.iconFor(b.u, 29) }, onTap: () => go(b.u) }))) }]);
          } else if (seg === 3) {
            ui.list(body, [{ header: '个人收藏', rows: c.favs().map(f => ({ title: f.t, subtitle: SF.display(f.u), icon: { html: SF.iconFor(f.u, 29) }, onTap: () => go(f.u) })) }]);
          } else if (seg === 1) {
            const rl = c.reading();
            if (!rl.length) { body.innerHTML = ui.empty('eye', '阅读列表为空', '用"共享"按钮把网页添加到阅读列表，稍后离线阅读。'); return; }
            ui.list(body, [{ rows: rl.map(r => ({ title: r.t, subtitle: SF.display(r.u), icon: { html: SF.iconFor(r.u, 40) }, iconSize: 40, onTap: () => go(r.u) })) }]);
          } else {
            const hs = c.history();
            if (!hs.length) { body.innerHTML = ui.empty('clock', '没有历史记录', ''); return; }
            ui.list(body, [{ header: '今天', rows: hs.slice(0, 30).map(x => ({ title: x.t, subtitle: SF.display(x.u), onTap: () => go(x.u) })) },
              { rows: [{ title: '清除…', danger: true, center: true, onTap: () => c.api.sheet({ title: '清除历史记录', message: '清除历史记录会移除相关的 Cookie 和其他网站数据。', items: [{ text: '清除全部历史记录', style: 'destructive', onTap: () => { c.clearHistory(); paint(); } }] }) }] }]);
          }
        }
        paint();
      }
    });
  };

  /* ---------- 自定起始页 ---------- */
  SF.editStart = function (c) {
    const ui = c.api.ui;
    ui.sheet({
      title: '自定起始页', cls: 'grouped', right: [{ text: '完成', bold: true }], onClose: () => c.refreshStart(),
      render(el) {
        const on = c.secs();
        ui.list(el, [{ rows: SF.SECS.map(s => ({ title: s[1], toggle: { on: !!on[s[0]], onChange: v => { on[s[0]] = v; c.setSecs(on); } } })) }]);
        const cur = c.bgId();
        const g = U.h('<div class="ios-group"><div class="grp-body"><div class="ios-row"><div class="row-main"><div class="row-text"><div class="row-title">背景图像</div></div><div class="row-right sf-bgt"></div></div></div>' +
          '<div class="sf-bgs"><button class="sf-bg sf-bg-none' + (cur ? '' : ' on') + '" data-bg="">' + NS.sf('xmark', { size: 22 }) + '</button>' + SF.BGS.map(b => '<button class="sf-bg' + (cur === b.id ? ' on' : '') + '" data-bg="' + b.id + '" style="background-image:url(\'' + b.url + '\')"></button>').join('') + '</div></div></div>');
        const t = ui.toggle(!!cur, v => { const id = v ? (c.bgId() || SF.BGS[0].id) : ''; c.setBg(id); mark(id); });
        U.q('.sf-bgt', g).appendChild(t.el);
        const mark = id => U.qa('.sf-bg', g).forEach(b => b.classList.toggle('on', b.getAttribute('data-bg') === id));
        U.on(g, 'click', '.sf-bg', (e, b) => { const id = b.getAttribute('data-bg'); c.setBg(id); t.set(!!id); mark(id); });
        el.appendChild(g);
      }
    });
  };
})();

/* ===================== ③-1 标签页概览（卡片网格，从当前页缩放进出） ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const SF = NS.safariParts;
  const esc = U.esc;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* c: { api, root, view, page, bottom, tabs(), cur, select(i), thumb(i) → {html, bg, title, url, scroll}, newTab(), removeTab(i), onState(open) } */
  SF.overview = function (c) {
    const api = c.api;
    const el = U.h('<div class="sf-ov"><div class="sf-ov-sc ios-scroll"><div class="sf-ov-grid"></div></div>' +
      '<div class="sf-ov-bar"><div class="sf-ov-bg"></div><button class="ios-btn sf-ov-plus">' + NS.sf('plus', { size: 25, weight: 2 }) + '</button>' +
      '<button class="sf-ov-cnt"><span></span>' + NS.sf('chevron-down', { size: 12, weight: 3 }) + '</button><button class="ios-btn sf-ov-done">完成</button></div></div>');
    c.root.insertBefore(el, c.root.firstChild);
    const grid = U.q('.sf-ov-grid', el), sc = U.q('.sf-ov-sc', el);
    let open = false, anim = null, busy = false;

    function dims() {
      const W = api.screen.w;
      const gap = W < 380 ? 16 : 18;
      const cw = Math.floor((W - gap * 3) / 2);
      return { W, cw, ch: Math.round(cw * 1.4), gap, k: cw / W };
    }
    function rel(n) {
      const s = (OSSim.screen && OSSim.screen.scale) || 1, r = n.getBoundingClientRect(), v = c.root.getBoundingClientRect();
      return { x: (r.left - v.left) / s, y: (r.top - v.top) / s, w: r.width / s, h: r.height / s };
    }
    function build() {
      const d = dims();
      grid.style.setProperty('--ios-sf-cw', d.cw + 'px');
      grid.style.setProperty('--ios-sf-ch', d.ch + 'px');
      grid.style.gap = '14px ' + d.gap + 'px';
      grid.style.padding = '0 ' + d.gap + 'px';
      grid.innerHTML = c.tabs().map((t, i) => {
        const th = c.thumb(i);
        return '<div class="sf-card' + (i === c.cur() ? ' is-cur' : '') + '" data-i="' + i + '"><div class="sf-card-box" style="background:' + th.bg + '">' +
          '<div class="sf-thumb" style="width:' + d.W + 'px;transform:scale(' + d.k + ') translateY(' + (-th.scroll) + 'px)">' + th.html + '</div>' +
          '<button class="sf-card-x" aria-label="关闭">' + NS.sf('xmark', { size: 11, weight: 3.2 }) + '</button></div>' +
          '<div class="sf-card-t">' + (th.url ? SF.iconFor(th.url, 16) : '') + '<span>' + esc(th.title) + '</span></div></div>';
      }).join('');
      const n = c.tabs().length;
      U.q('.sf-ov-cnt span', el).textContent = c.isPrivate && c.isPrivate() ? (n + ' 个无痕浏览标签页') : n + ' 个标签页';
      el.classList.toggle('sf-ov-private', !!(c.isPrivate && c.isPrivate()));
    }
    /* 0 = 正常浏览，1 = 收进卡片 r */
    function zoom(p, r) {
      const W = api.screen.w, H = api.screen.h, sat = api.screen.sat, R = api.sys.metrics.radius || 0;
      const k = r.w / W, s = lerp(1, k, p);
      const visH = r.h / k;
      const top = lerp(0, sat, p), bot = Math.max(0, lerp(0, H - sat - visH, p));
      const v = c.view;
      v.style.transformOrigin = '0 0';
      v.style.transform = 'translate3d(' + lerp(0, r.x, p) + 'px,' + lerp(0, r.y - sat * k, p) + 'px,0) scale(' + s + ')';
      v.style.clipPath = 'inset(' + top + 'px 0 ' + bot + 'px 0 round ' + (lerp(R, 12, p) / s).toFixed(2) + 'px)';
      el.style.setProperty('--ios-sf-ovp', U.clamp(p, 0, 1).toFixed(3));
      c.bottom.style.opacity = String(U.clamp(1 - p * 2.2, 0, 1));
    }
    function clear() { const v = c.view; v.style.transform = ''; v.style.clipPath = ''; v.style.transformOrigin = ''; c.bottom.style.opacity = ''; }

    function show() {
      if (open || busy) return;
      busy = true; open = true;
      c.onState(true);
      build();
      c.root.classList.add('sf-ov-on');
      const card = grid.children[c.cur()];
      sc.scrollTop = Math.max(0, card.offsetTop - api.screen.h * 0.3);
      card.classList.add('sf-hide');
      const r = rel(U.q('.sf-card-box', card));
      if (anim) anim.stop();
      anim = NS.spring({
        from: 0, to: 1, response: 0.42, damping: 0.92, onUpdate: p => zoom(p, r),
        onDone: () => { card.classList.remove('sf-hide'); c.root.classList.add('sf-ov-full'); clear(); busy = false; }
      });
    }
    function hide(i) {
      if (!open || busy) return;
      busy = true;
      c.select(i);
      const card = grid.children[i];
      if (!card) { busy = false; return; }
      const r = rel(U.q('.sf-card-box', card));
      card.classList.add('sf-hide');
      c.root.classList.remove('sf-ov-full');
      zoom(1, r);
      if (anim) anim.stop();
      anim = NS.spring({
        from: 1, to: 0, response: 0.44, damping: 0.9, onUpdate: p => zoom(p, r),
        onDone: () => { clear(); el.style.setProperty('--ios-sf-ovp', '0'); c.root.classList.remove('sf-ov-on'); open = false; busy = false; c.onState(false); }
      });
    }
    function closeCard(i) {
      const card = grid.children[i];
      if (!card) return;
      card.classList.add('sf-card-out');
      api.timeout(() => {
        c.removeTab(i);
        if (!c.tabs().length) { c.newTab(); build(); hide(0); return; }
        build();
      }, 240);
    }

    U.on(grid, 'click', '.sf-card-x', (e, b) => { e.stopPropagation(); closeCard(+b.closest('.sf-card').getAttribute('data-i')); });
    U.on(grid, 'click', '.sf-card', (e, n) => hide(+n.getAttribute('data-i')));
    U.q('.sf-ov-done', el).addEventListener('click', () => hide(c.cur()));
    U.q('.sf-ov-plus', el).addEventListener('click', () => { c.newTab(); build(); hide(c.tabs().length - 1); });
    U.q('.sf-ov-cnt', el).addEventListener('click', e => api.sheet({ menu: true, anchor: e.currentTarget, items: [
      { text: (c.isPrivate() ? c.normalCount() : c.tabs().length) + ' 个标签页', icon: 'tabs', checked: !c.isPrivate(), onTap: () => { c.setPrivate(false); build(); } },
      { text: '无痕浏览', icon: 'hand-raised-fill', checked: c.isPrivate(), onTap: () => { c.setPrivate(true); build(); } }] }));
    /* 卡片左滑关闭 */
    api.pan(grid, {
      axis: 'x', dir: 'left',
      filter: e => open && !busy && !!e.target.closest('.sf-card'),
      start(p, e) { this.card = e.target.closest('.sf-card'); },
      move(p) { const x = Math.min(0, p.dx); this.card.style.transform = 'translateX(' + x + 'px)'; this.card.style.opacity = String(1 + x / 400); },
      end(p) {
        const card = this.card;
        if (p.dx < -90 || p.vx < -600) { card.style.transition = 'transform .25s, opacity .25s'; card.style.transform = 'translateX(-120%)'; card.style.opacity = '0'; api.timeout(() => closeCard(+card.getAttribute('data-i')), 120); }
        else { card.style.transition = 'transform .3s, opacity .3s'; card.style.transform = ''; card.style.opacity = ''; api.timeout(() => { card.style.transition = ''; }, 320); }
      }
    });
    return { el, show, hide, build, get open() { return open; } };
  };
})();

/* ===================== ③-2 应用定义 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  /* 面板打开时状态栏用浅色（背后应用缩小、露出黑底），关闭后恢复 */
  NS.safariParts.wrapSheets = function (api, restore) {
    const ui = api.ui, orig = ui.sheet;
    let n = 0;
    ui.sheet = function (o) {
      o = Object.assign({}, o);
      const oc = o.onClose;
      n++; api.setStatusBar('light');
      o.onClose = function () { n = Math.max(0, n - 1); if (!n) restore(); if (oc) oc.apply(this, arguments); };
      return orig.call(ui, o);
    };
  };
  const U = OSSim.u;
  const SF = NS.safariParts;
  const esc = U.esc;
  const newTab = () => ({ id: U.uid('t'), h: [SF.BH], i: 0 });   // 新标签页默认打开哔哩哔哩
  function lum(hex) { if (!hex || hex[0] !== '#') return 1; const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }

  NS.defineApp({
    id: 'safari', name: 'Safari 浏览器', short: 'Safari', icon: 'safari', category: 'web', bg: 'var(--ios-bg)',
    shortcuts: [{ title: '新建标签页', icon: 'plus', action: 'newtab' }, { title: '显示阅读列表', icon: 'eye', action: 'reading' }, { title: '显示书签', icon: 'book', action: 'bookmarks' }],
    render(view, api) {
      const S = api.store;
      let tabs = S.get('tabs', null);
      if (!Array.isArray(tabs) || !tabs.length) tabs = [newTab()];
      let cur = U.clamp(S.get('cur', 0) | 0, 0, tabs.length - 1);
      /* 旧存档清理（只做一次，等 bilibili.js 加载后）：标签页、书签、个人收藏、阅读列表、历史里只留哔哩哔哩（起始页保留） */
      function migrate() {
        if (S.get('webv', 0) >= 2) return;
        const ok = x => x && SF.isBili(x.u);
        tabs = tabs.map(t => { const h = t.h.filter(u => !u || SF.isBili(u)); return h.length === t.h.length ? t : { id: t.id, h: h.length ? h : [SF.BH], i: Math.max(0, Math.min(t.i, h.length - 1)) }; });
        const bk = (S.get('bookmarks', null) || []).filter(ok); if (!bk.some(x => x.u === SF.BH)) bk.unshift({ t: '哔哩哔哩', u: SF.BH });
        S.set('bookmarks', bk); S.set('reading', (S.get('reading', null) || []).filter(ok)); S.set('ufavs', (S.get('ufavs', []) || []).filter(ok)); S.set('history', (S.get('history', []) || []).filter(ok));
        S.set('webv', 2); save();
      }
      const meta = {}; // id → { title, scroll, pg }
      let priv = false, normal = null, desktop = false; // 无痕浏览：priv 时 tabs 换成一组不保存、不记历史的标签页，normal 暂存普通标签页
      let loading = null, readerOn = false, zoomI = 1, collapsed = false, pinned = false, editing = false, typed = false;
      const ZOOMS = [0.85, 1, 1.15, 1.3];

      const root = U.h('<div class="sf"><div class="sf-view"><div class="sf-page ios-scroll"><div class="sf-page-in"></div></div><div class="sf-sbar"></div></div>' +
        '<div class="sf-bottom"><div class="sf-bot-bg"></div>' +
          '<div class="sf-addr-row"><div class="sf-addr"><button class="sf-aa"></button><div class="sf-url"><span class="sf-host"></span></div><button class="sf-rl"></button><div class="sf-prog"><i></i></div></div></div>' +
          '<div class="sf-mini"><span></span></div>' +
          '<div class="sf-tool"><button data-t="back">' + NS.sf('chevron-left', { size: 25, weight: 2.3 }) + '</button><button data-t="fwd">' + NS.sf('chevron-right', { size: 25, weight: 2.3 }) + '</button>' +
          '<button data-t="share">' + NS.sf('share', { size: 25, weight: 1.9 }) + '</button><button data-t="book">' + NS.sf('book', { size: 25, weight: 1.9 }) + '</button><button data-t="tabs">' + NS.sf('tabs', { size: 25, weight: 1.9 }) + '</button></div></div>' +
        '<div class="sf-edit"><div class="sf-edit-list ios-scroll"><div class="sf-edit-in"></div></div><div class="sf-edit-bar"><label class="sf-edit-f">' + NS.sf('magnifyingglass', { size: 17, weight: 2.2 }) +
          '<input type="text" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="搜索或输入网站名称"><button class="sf-edit-x">' + NS.sf('xmark-circle-fill', { size: 18, knock: 'var(--ios-bg)' }) + '</button></label><button class="ios-btn sf-edit-cancel">取消</button></div></div></div>');
      view.appendChild(root);
      const $ = s => U.q(s, root);
      const vw = $('.sf-view'), page = $('.sf-page'), pin = $('.sf-page-in'), sbar = $('.sf-sbar'), bottom = $('.sf-bottom');
      const input = $('.sf-edit input'), editIn = $('.sf-edit-in');

      const save = () => { if (priv) return; S.set('tabs', tabs.map(t => ({ id: t.id, h: t.h.slice(-30), i: Math.min(t.i, t.h.slice(-30).length - 1) }))); S.set('cur', cur); };
      const tab = () => tabs[cur];
      const url = () => tab().h[tab().i];
      const m = t => meta[t.id] || (meta[t.id] = { title: '', scroll: 0 });
      const hist = () => S.get('history', []);
      const c = {
        api, go: u => go(u),
        secs: () => Object.assign({ favs: true, freq: true, shared: false, privacy: true, reading: true, cloud: false }, S.get('secs', {})),
        setSecs: o => S.set('secs', o), bgId: () => S.get('startBg', ''), setBg: id => { S.set('startBg', id); refreshStart(); },
        favs: () => SF.FAVS.concat(S.get('ufavs', [])), history: hist, clearHistory: () => S.set('history', []),
        bookmarks: () => S.get('bookmarks', [{ t: '哔哩哔哩', u: SF.BH }]),
        reading: () => S.get('reading', []),
        current: () => ({ url: url(), title: url() ? m(tab()).title : '起始页' }),
        pageText: () => url() ? (U.q('.sf-pg', pin) || pin).textContent : '',
        refreshStart: () => refreshStart(), shareAction: a => shareAction(a), isPrivate: () => priv
      };

      /* ---------- 页面渲染 ---------- */
      function startBgCss() { const id = c.bgId(); return id ? 'center / cover url("' + SF.bg(id) + '")' : ''; }
      function pageOf(u) { return u ? SF.page(u) : null; }
      let paintTok = null;
      function paint(pg, restore) {
        const u = url(), tok = paintTok = {};
        readerOn = false;
        const old = U.q('.sf-pg', pin); if (old && old.__bili) old.__bili.destroy();
        root.classList.toggle('sf-on-start', !u);
        if (!u) {
          pin.innerHTML = '<div class="sf-pg sf-startpg">' + SF.startHTML(c) + '</div>';
          page.style.background = startBgCss() || 'var(--ios-gbg)';
          page.classList.toggle('sf-has-bg', !!c.bgId());
          m(tab()).title = '起始页';
          setTheme(null);
        } else {
          pin.innerHTML = '<div class="sf-pg ' + pg.cls + '">' + pg.html + '</div>';
          /* 哔哩哔哩是真实网页：地址栏进度条跟着 iframe 的加载走 */
          if (pg.bili) SF.bili().render(U.q('.sf-pg', pin), u, { spin: 'spokes', onLoading: v => { if (paintTok === tok) biliProg(u, v); } });
          page.style.background = pg.theme || (pg.err ? 'var(--ios-gbg)' : 'var(--ios-bg)');
          page.classList.remove('sf-has-bg');
          m(tab()).title = pg.title;
          m(tab()).pg = pg;
          setTheme(pg.theme);
        }
        applyZoom();
        page.scrollTop = restore ? m(tab()).scroll : 0;
        collapse(false);
        paintBars();
      }
      function setTheme(th) {
        sbar.style.background = th || '';
        sbar.classList.toggle('sf-sbar-solid', !!th);
        api.setStatusBar(th ? (lum(th) < 0.55 ? 'light' : 'dark') : priv ? 'light' : null);   // 无痕浏览起始页是黑底
      }
      function refreshStart() { if (!url()) { const st = page.scrollTop; paint(null); page.scrollTop = st; } }
      function applyZoom() { const pg = U.q('.sf-pg', pin); if (pg && url()) { pg.style.zoom = ZOOMS[zoomI] * (desktop ? api.screen.w / 980 : 1); pg.style.width = desktop ? '980px' : ''; } }

      function paintBars() {
        const u = url(), t = tab();
        const host = $('.sf-host');
        host.textContent = u ? SF.display(u) : '搜索或输入网站名称';
        host.classList.toggle('ph', !u);
        $('.sf-mini span').textContent = u ? SF.display(u) : '';
        $('.sf-aa').innerHTML = u ? '<span class="sf-aa-t"><small>a</small>A</span>' : NS.sf('magnifyingglass', { size: 17, weight: 2.2 });
        $('.sf-aa').classList.toggle('on', readerOn);
        $('.sf-rl').innerHTML = loading ? NS.sf('xmark', { size: 15, weight: 2.6 }) : u ? NS.sf('arrow-clockwise', { size: 17, weight: 2.2 }) : NS.sf('mic-fill', { size: 17 });
        $('[data-t=back]').disabled = t.i <= 0;
        $('[data-t=fwd]').disabled = t.i >= t.h.length - 1;
        $('[data-t=share]').disabled = !u;
      }

      /* ---------- 加载 ---------- */
      const prog = $('.sf-prog'), progBar = $('.sf-prog i');
      function stopLoading() { if (loading) { clearTimeout(loading.t1); clearTimeout(loading.t2); } loading = null; prog.classList.remove('on'); paintBars(); }
      function biliProg(u, on) {
        if (on) { stopLoading(); loading = { u }; prog.classList.add('on'); progBar.style.transition = 'none'; progBar.style.width = '6%'; void progBar.offsetWidth; progBar.style.transition = 'width 3s cubic-bezier(.1,.7,.3,1)'; progBar.style.width = '78%'; paintBars(); }
        else if (loading && loading.u === u) { const L = loading; progBar.style.transition = 'width .2s'; progBar.style.width = '100%'; L.t2 = setTimeout(() => { if (loading === L) stopLoading(); }, 260); }
      }
      function load(u, restore) {
        if (u && !SF.bili()) { SF.biliReady().then(() => load(u, restore)); return; }
        stopLoading();
        if (!u) { paint(null); return; }
        const pg = pageOf(u);
        if (pg.bili) { paint(pg, restore); addHistory(u, pg.title); return; }   // 真实网页：进度条跟着 iframe 走（biliProg）
        const delay = 900 + Math.random() * 400;   // 断网错误页
        loading = { u };
        prog.classList.add('on'); progBar.style.transition = 'none'; progBar.style.width = '6%';
        void progBar.offsetWidth;
        progBar.style.transition = 'width ' + (delay / 1000) + 's cubic-bezier(.1,.7,.3,1)'; progBar.style.width = '78%';
        paintBars();
        loading.t1 = setTimeout(() => {
          if (!loading || loading.u !== u) return;
          paint(pg, restore);
          progBar.style.transition = 'width .2s'; progBar.style.width = '100%';
          loading.t2 = setTimeout(() => { stopLoading(); }, 260);
        }, delay);
      }
      function addHistory(u, t) { if (priv) return; const h = hist().filter(x => x.u !== u); h.unshift({ u, t, time: Date.now() }); S.set('history', h.slice(0, 60)); }
      function go(u) {
        u = u ? SF.full(u) : '';
        const t = tab();
        m(t).scroll = page.scrollTop;
        t.h = t.h.slice(0, t.i + 1); t.h.push(u); t.i = t.h.length - 1;
        save(); endEdit(); load(u);
      }
      function step(d) {
        const t = tab(); const ni = t.i + d;
        if (ni < 0 || ni >= t.h.length) return;
        t.i = ni; save();
        const u = url();
        stopLoading();
        paint(pageOf(u));
        if (u && SF.isBili(u)) addHistory(u, m(t).title);
      }

      /* ---------- 底部栏收缩 ---------- */
      function collapse(b) {
        if (b && (!url() || editing)) return;
        if (!b && pinned) pinned = false;
        if (collapsed === b) return;
        collapsed = b;
        root.classList.toggle('sf-collapsed', b);
      }
      let lastY = 0, acc = 0;
      page.addEventListener('scroll', () => {
        const y = page.scrollTop, dy = y - lastY; lastY = y;
        sbar.classList.toggle('sf-sbar-on', y > 4);
        if (editing || pinned) return;
        if (y + page.clientHeight >= page.scrollHeight - 6 && y > 40) { collapse(false); acc = 0; return; }
        if (dy > 0 && y > 24) { acc = Math.max(0, acc) + dy; if (acc > 22) collapse(true); }
        else if (dy < 0) { acc = Math.min(0, acc) + dy; if (acc < -30) collapse(false); }
      }, { passive: true });

      /* ---------- 地址栏编辑 ---------- */
      function startEdit(text) {
        if (ov.open) return;
        editing = true; typed = !!text;
        root.classList.add('sf-editing');
        input.value = text != null ? text : (url() ? SF.full(url()) : '');
        $('.sf-edit').style.setProperty('--ios-sf-ebg', startBgCss() || 'var(--ios-gbg)');
        suggest();
        setTimeout(() => { input.focus(); if (text == null) input.select(); }, 60);
      }
      function endEdit() { if (!editing) return; editing = false; root.classList.remove('sf-editing'); input.blur(); }
      function suggest() { editIn.innerHTML = SF.suggestHTML(c, typed ? input.value.trim() : ''); }
      input.addEventListener('input', () => { typed = true; suggest(); $('.sf-edit-f').classList.toggle('has', !!input.value); });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const v = input.value.trim(); if (!v) return; go(SF.toUrl(v)); }
        else if (e.key === 'Escape') endEdit();
      });
      $('.sf-edit-x').addEventListener('click', e => { e.preventDefault(); input.value = ''; typed = true; suggest(); input.focus(); });
      $('.sf-edit-cancel').addEventListener('click', endEdit);
      U.on(editIn, 'click', '[data-go], [data-q], [data-find], [data-act]', (e, n) => {
        if (n.hasAttribute('data-go')) go(n.getAttribute('data-go'));
        else if (n.hasAttribute('data-q')) go(SF.toUrl(n.getAttribute('data-q')));
        else if (n.hasAttribute('data-find')) { endEdit(); find(n.getAttribute('data-find')); }
        else startAct(n.getAttribute('data-act'));
      });

      /* ---------- 页面内点击 ---------- */
      U.on(pin, 'click', 'a[data-href], [data-go], [data-act]', (e, n) => {
        e.preventDefault();
        if (n.hasAttribute('data-href')) go(n.getAttribute('data-href'));
        else if (n.hasAttribute('data-go')) go(n.getAttribute('data-go'));
        else startAct(n.getAttribute('data-act'));
      });
      function startAct(a) {
        if (a === 'edit') SF.editStart(c);
        else if (a === 'reading') SF.bookSheet(c, 1);
        else if (a === 'privacy') privacyReport();
      }

      /* ---------- 底部栏按钮 ---------- */
      $('.sf-addr').addEventListener('click', e => { if (collapsed) return; if (e.target.closest('.sf-aa, .sf-rl')) return; startEdit(); });
      bottom.addEventListener('click', e => { if (collapsed) { e.stopPropagation(); collapse(false); } }, true);
      $('.sf-rl').addEventListener('click', () => { if (loading) stopLoading(); else if (url()) load(url(), true); else startEdit(''); });
      $('.sf-aa').addEventListener('click', e => { if (!url()) return startEdit(); pageMenu(e.currentTarget); });
      U.on($('.sf-tool'), 'click', 'button', (e, b) => {
        const t = b.getAttribute('data-t');
        if (t === 'back') step(-1); else if (t === 'fwd') step(1);
        else if (t === 'share') SF.shareSheet(c);
        else if (t === 'book') SF.bookSheet(c, 0);
        else if (t === 'tabs') { m(tab()).scroll = page.scrollTop; ov.show(); }
      });
      function pageMenu(anchor) {
        const pg = m(tab()).pg || {};
        api.sheet({ menu: true, anchor, items: [
          { text: readerOn ? '隐藏阅读器' : '显示阅读器', icon: 'doc-richtext', disabled: !pg.article, onTap: toggleReader },
          { text: '放大文字', icon: 'textformat', sub: Math.round(ZOOMS[zoomI] * 100) + '%', sep: true, disabled: zoomI >= ZOOMS.length - 1, onTap: () => { zoomI++; applyZoom(); } },
          { text: '缩小文字', icon: 'textformat', disabled: zoomI <= 0, onTap: () => { zoomI--; applyZoom(); } },
          { text: '隐藏工具栏', icon: 'arrow-up-right', sep: true, onTap: () => { pinned = false; collapse(true); pinned = true; } },
          { text: desktop ? '请求移动版网站' : '请求桌面网站', icon: 'apps-iphone', disabled: !url(), onTap: () => { desktop = !desktop; pin.classList.toggle('sf-desktop', desktop); applyZoom(); } },
          { text: '网站设置', icon: 'gear-outline', disabled: !url(), onTap: siteSettings },
          { text: '隐私报告', icon: 'hand-raised-fill', onTap: privacyReport }] });
      }
      function siteSettings() {
        const host = SF.display(url()), all = S.get('siteSet', {}), st = all[host] || {};
        const put = (k, v) => { st[k] = v; all[host] = st; S.set('siteSet', all); };
        api.ui.sheet({ title: host, cls: 'grouped', right: [{ text: '完成', bold: true }], render(el) {
          api.ui.list(el, [{ header: '"' + host + '"的设置', rows: [
            { title: '请求桌面网站', toggle: { on: !!st.desktop, onChange: v => { put('desktop', v); desktop = v; pin.classList.toggle('sf-desktop', v); applyZoom(); } } },
            { title: '使用阅读器', toggle: { on: !!st.reader, onChange: v => put('reader', v) } },
            { title: '启用内容拦截器', toggle: { on: st.block !== false, onChange: v => put('block', v) } }] },
            { rows: ['相机', '麦克风', '位置'].map(k => ({ title: k, value: st[k] || '询问', chevron: true, onTap: (e, row) => api.sheet({ title: k, items: ['询问', '拒绝', '允许'].map(x => ({ text: x, onTap: () => { put(k, x); const v = U.q('.cell-value, .row-value, .value', row); if (v) v.textContent = x; } })) }) })) }]);
        } });
      }
      function toggleReader() {
        const pg = U.q('.sf-pg', pin);
        if (readerOn) { paint(m(tab()).pg); return; }
        const art = U.q('.sfw-article', pin); if (!art) return;
        const h1 = U.q('h1', art);
        const ps = U.qa('p', art).filter(p => p.textContent.trim().length > 12).map(p => '<p>' + esc(p.textContent) + '</p>').join('');
        pg.className = 'sf-pg sf-reader';
        pg.innerHTML = '<div class="rd-in"><div class="rd-host">' + esc(SF.display(url())) + '</div><h1>' + esc(h1 ? h1.textContent : m(tab()).title) + '</h1><div class="rd-meta">阅读时间约 ' + Math.max(1, Math.round(ps.length / 600)) + ' 分钟</div>' + ps + '</div>';
        page.style.background = '';
        page.scrollTop = 0; readerOn = true; setTheme(null); paintBars();
      }
      function find(q) {
        const pg = U.q('.sf-pg', pin); if (!pg || !q) return;
        U.qa('mark.sf-mark', pg).forEach(mk => mk.replaceWith(document.createTextNode(mk.textContent)));
        const walker = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
        const nodes = []; let n; while ((n = walker.nextNode())) nodes.push(n);
        let count = 0; const ql = q.toLowerCase();
        nodes.forEach(t => {
          const s = t.nodeValue, low = s.toLowerCase(); let i = low.indexOf(ql); if (i < 0) return;
          const frag = document.createDocumentFragment(); let last = 0;
          while (i >= 0) { frag.appendChild(document.createTextNode(s.slice(last, i))); const mk = document.createElement('mark'); mk.className = 'sf-mark'; mk.textContent = s.slice(i, i + q.length); frag.appendChild(mk); count++; last = i + q.length; i = low.indexOf(ql, last); }
          frag.appendChild(document.createTextNode(s.slice(last))); t.parentNode.replaceChild(frag, t);
        });
        const first = U.q('mark.sf-mark', pg);
        if (first) { first.classList.add('cur'); page.scrollTop = Math.max(0, first.getBoundingClientRect().top - pin.getBoundingClientRect().top - 160); }
        api.toast(count ? '找到 ' + count + ' 个匹配项' : '未找到"' + q + '"');
      }
      function shareAction(a) {
        const u = url(), t = m(tab()).title;
        const add = (k, def) => { const l = (S.get(k, null) || def).filter(x => x.u !== u); l.unshift({ t, u }); S.set(k, l); };
        if (a === 'copy') NS.copyText(u || '', '已拷贝链接', api.sys);
        else if (a === 'reading') { add('reading', c.reading()); api.toast('已添加到阅读列表', { icon: 'eye' }); }
        else if (a === 'bookmark') { add('bookmarks', c.bookmarks()); api.toast('已添加书签', { icon: 'book' }); }
        else if (a === 'fav') { const l = S.get('ufavs', []).filter(x => x.u !== u); l.push({ t: t.replace(/ [-—].*$/, '').slice(0, 8), u }); S.set('ufavs', l); api.toast('已添加到个人收藏', { icon: 'star' }); }
        else if (a === 'find') startEdit('');
        else if (a === 'home') { if (!u) { api.toast('起始页不能添加到主屏幕'); return; } api.alert({ title: '添加到主屏幕', message: u, input: { value: (t.split(/[\s\-—_|·]/)[0] || SF.display(u)).slice(0, 12) }, buttons: [{ text: '取消', style: 'cancel' }, { text: '添加', onTap: v => { api.sys.webClips && api.sys.webClips.add((v || '').trim() || SF.display(u), u); api.close(); } }] }); }
        else if (a === 'print') api.ui.sheet({ title: '选项', right: [{ text: '打印', bold: true, onTap: (e, el, s) => { s && s.close && s.close(); api.alert({ title: '找不到打印机', message: '请确认打印机和 iPhone 连接到同一个无线局域网。' }); } }], left: [{ text: '取消' }], cls: 'grouped', render(el) {
          api.ui.list(el, [{ rows: [{ title: '打印机', value: '未选择', chevron: true, onTap: () => api.alert({ title: '正在查找打印机…', message: '附近没有找到可用的打印机。' }) }, { title: '份数', value: '1' }, { title: '黑白', toggle: { on: false } }] }]);
        } });
      }
      function privacyReport() {
        api.ui.sheet({ title: '隐私报告', cls: 'grouped', right: [{ text: '完成', bold: true }], render(el) {
          el.innerHTML = '<div class="sf-pr"><div class="sf-pr-n"><b>12</b><span>阻止的跟踪器</span></div><div class="sf-pr-n"><b>42%</b><span>联系过跟踪器的网站</span></div></div><p class="sf-pr-p">智能防跟踪功能会阻止跟踪器跨网站追踪你，并对已知跟踪器隐藏你的 IP 地址。</p>';
          api.ui.list(el, [{ header: '已联系最多的跟踪器', rows: [['metrics.example', 5], ['ads.sample-cdn.net', 4], ['pixel.tracker.test', 3]].map(r => ({ title: r[0], value: r[1] + ' 个网站' })) }]);
        } });
      }

      /* ---------- 左边缘右滑返回 ---------- */
      api.pan(vw, {
        axis: 'x', dir: 'right',
        filter: (e, p) => !ov.open && !editing && p.sx < 26 && tab().i > 0,
        move(p) { page.style.transform = 'translate3d(' + Math.max(0, p.dx) + 'px,0,0)'; page.classList.add('sf-swiping'); },
        end(p) {
          const W = api.screen.w, x = Math.max(0, p.dx);
          if (x > W * 0.33 || p.vx > 500) {
            NS.tween({ from: x, to: W, duration: 180, onUpdate: v => { page.style.transform = 'translate3d(' + v + 'px,0,0)'; }, onDone: () => {
              step(-1);
              NS.spring({ from: -W * 0.28, to: 0, response: 0.4, damping: 1, onUpdate: v => { page.style.transform = v ? 'translate3d(' + v + 'px,0,0)' : ''; }, onDone: () => page.classList.remove('sf-swiping') });
            } });
          } else NS.spring({ from: x, to: 0, response: 0.35, damping: 1, onUpdate: v => { page.style.transform = v ? 'translate3d(' + v + 'px,0,0)' : ''; }, onDone: () => page.classList.remove('sf-swiping') });
        }
      });

      /* ---------- 标签页概览 ---------- */
      const ov = SF.overview({
        api, root, view: vw, bottom,
        tabs: () => tabs, cur: () => cur,
        select(i) { if (i !== cur) { cur = i; save(); stopLoading(); paint(pageOf(url()), true); } else page.scrollTop = m(tab()).scroll; },
        thumb(i) {
          const t = tabs[i], u = t.h[t.i];
          if (!u) return { html: '<div class="sf-pg sf-startpg">' + SF.startHTML(c) + '</div>', bg: startBgCss() || 'var(--ios-gbg)', title: '起始页', url: '', scroll: i === cur ? page.scrollTop : 0 };
          const pg = (m(t).pg && i !== cur) ? m(t).pg : pageOf(u);
          return { html: '<div class="sf-pg ' + pg.cls + '">' + pg.html + '</div>', bg: pg.theme || (pg.err ? 'var(--ios-gbg)' : 'var(--ios-bg)'), title: pg.title, url: u, scroll: i === cur ? page.scrollTop : (m(t).scroll || 0) };
        },
        newTab() { tabs.push(newTab()); save(); },
        isPrivate: () => priv, normalCount: () => (normal ? normal.tabs.length : tabs.length),
        setPrivate(v) {
          if (v === priv) return;
          m(tab()).scroll = page.scrollTop; stopLoading();
          if (v) { normal = { tabs, cur }; tabs = [{ id: U.uid('t'), h: [''], i: 0 }]; cur = 0; }
          else { tabs.forEach(t => { delete meta[t.id]; }); tabs = normal.tabs; cur = normal.cur; normal = null; }
          priv = v; root.classList.toggle('sf-private', v);
          paint(pageOf(url()), true);
        },
        removeTab(i) { const t = tabs.splice(i, 1)[0]; delete meta[t.id]; if (cur >= tabs.length) cur = Math.max(0, tabs.length - 1); else if (i < cur) cur--; save(); },
        onState(open) { root.classList.toggle('sf-ov-mode', open); if (open) { endEdit(); collapse(false); api.setStatusBar(null); } else setTheme(readerOn ? null : (m(tab()).pg && url() ? m(tab()).pg.theme : null)); }
      });

      api.listen(window, 'keydown', e => {
        if (!api.isActive()) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') { e.preventDefault(); startEdit(); }
        else if ((e.ctrlKey || e.metaKey) && e.key === '[') step(-1);
        else if ((e.ctrlKey || e.metaKey) && e.key === ']') step(1);
      });
      api.on('theme', () => { if (!url()) refreshStart(); });
      SF.wrapSheets(api, () => setTheme(readerOn || !url() ? null : (m(tab()).pg ? m(tab()).pg.theme : null)));
      SF.biliReady().then(() => { migrate(); paint(pageOf(url())); });
      return {
        onShow(p) {
          if (!p) return;
          if (p.url) { if (url()) { tabs.push(newTab()); cur = tabs.length - 1; } go(p.url); }
          if (p.edit) setTimeout(() => startEdit(typeof p.edit === 'string' ? p.edit : null), 80);
          if (p.overview) setTimeout(() => ov.show(), 80);
        },
        onHide() { m(tab()).scroll = page.scrollTop; endEdit(); },
        onAction(a) {
          if (a === 'newtab') { if (ov.open) ov.hide(cur); tabs.push(newTab()); cur = tabs.length - 1; save(); load(url()); }
          else if (a === 'reading') SF.bookSheet(c, 1);
          else if (a === 'bookmarks') SF.bookSheet(c, 0);
        }
      };
    }
  });
})();

/* ===================== 网页书签（Safari"添加到主屏幕"） =====================
   sys.webClips = { add(title, url), remove(appId), list() }   存储：sys.store 'webclips' = [{ k, t, u }]
   主屏幕上是一个普通图标（id 'wc-<k>'），轻点 = 在 Safari 里打开该网址；长按可"删除书签" */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const COLORS = ['#0a84ff', '#30b0c7', '#34c759', '#ff9f0a', '#ff375f', '#af52de', '#5e5ce6', '#fb7299'];
  NS.webClips = function (sys) {
    const list = () => sys.store.get('webclips', []);
    const idOf = c => 'wc-' + c.k;
    const find = id => list().find(c => idOf(c) === id);
    function iconSvg(c) {
      let h = 0; for (const ch of c.u) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const col = /bilibili|b23\.tv/.test(c.u) ? '#fb7299' : COLORS[h % COLORS.length];
      const ch = U.esc((c.t || '?').trim().charAt(0).toUpperCase());
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="#f2f2f7"/><rect x="0" y="0" width="180" height="180" fill="' + col + '" opacity=".14"/>' +
        '<text x="90" y="118" font-size="92" font-weight="600" text-anchor="middle" font-family="-apple-system, PingFang SC, Microsoft YaHei, sans-serif" fill="' + col + '">' + ch + '</text></svg>';
    }
    function reg(c) {
      const id = idOf(c);
      NS.customIcons = NS.customIcons || {};
      NS.customIcons[id] = () => iconSvg(c);
      NS.defineApp({ id, name: c.t, icon: id, category: 'web', webclip: c.u, render(view, api) { api.open('safari', { url: c.u }); return {}; } });
    }
    list().forEach(reg);
    // 轻点书签图标：直接在 Safari 里打开（从书签图标放大）
    const open0 = sys.openApp;
    sys.openApp = function (id, o) {
      const c = typeof id === 'string' && id.indexOf('wc-') === 0 ? find(id) : null;
      if (!c) return open0.call(this, id, o);
      o = Object.assign({}, o);
      return open0.call(this, 'safari', { fromEl: o.fromEl || (sys.home && sys.home.iconEl(id)), params: { url: c.u } });
    };
    sys.webClips = {
      list,
      add(t, u) {
        const c = { k: Date.now().toString(36), t: t || u, u };
        sys.store.set('webclips', list().concat([c]));
        reg(c);
        const d = sys.home.data, hid = idOf(c), rows = sys.metrics.rows;
        const pg = d.pages.find(p => !sys.home.flow(p.concat([hid]), rows).over.length);
        if (pg) pg.push(hid); else d.pages.push([hid]);
        sys.home.save(); sys.home.build();
        sys.emit('apps-changed');
        return hid;
      },
      remove(id) {
        sys.store.set('webclips', list().filter(c => idOf(c) !== id));
        const d = sys.home.data;
        d.pages.forEach(p => { const i = p.indexOf(id); if (i >= 0) p.splice(i, 1); });
        const j = d.dock.indexOf(id); if (j >= 0) d.dock.splice(j, 1);
        const k = NS.apps.findIndex(a => a.id === id); if (k >= 0) NS.apps.splice(k, 1);
        sys.home.save(); sys.home.build(); sys.emit('apps-changed');
      }
    };
  };
})();
