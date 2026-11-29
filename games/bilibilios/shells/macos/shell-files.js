/* ===========================================================
   macOS · 文件操作（访达与桌面共用）
   S.files.trash(paths)  restore(trashPath)  emptyTrash()  newFolder(dir)  duplicate(path)  rename(path, name)
   compress(paths)  alias(path)  copy(paths)  cut(paths)  paste(dir)  info(path)  kind(stat)  sizeText(stat)
   S.recentItems() / S.addRecent(path)  最近使用的项目（苹果菜单）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate, fmtBytes } = OSSim.u;

  NS.KIND_NAMES = {
    txt: '纯文本文稿', md: 'Markdown 文稿', rtf: 'RTF 文稿', csv: '逗号分隔值', pdf: 'PDF 文稿', png: 'PNG 图像', jpg: 'JPEG 图像', jpeg: 'JPEG 图像',
    heic: 'HEIC 图像', gif: 'GIF 图像', svg: 'SVG 图像', mp3: 'MP3 音频', m4a: 'Apple MPEG-4 音频', mp4: 'MPEG-4 影片', mov: 'QuickTime 影片',
    zip: 'ZIP 归档', dmg: '磁盘映像', py: 'Python 脚本', js: 'JavaScript 脚本', sh: 'Shell 脚本', html: 'HTML 文稿', json: 'JSON 文稿', plist: '属性列表'
  };
  NS.kindOf = function (st) {
    if (!st) return '';
    if (st.isDir) return /\.app$/.test(st.name) ? '应用程序' : '文件夹';
    if (st.alias || st.mime === 'application/x-alias') return '替身';
    return NS.KIND_NAMES[st.ext] || (st.ext ? st.ext.toUpperCase() + ' 文稿' : '文稿');
  };
  /* 替身角标：白底圆角小方块 + 黑色弯箭头（原创绘制） */
  NS.ALIAS_BADGE = '<svg class="mx-alias-badge" viewBox="0 0 16 16"><rect x=".75" y=".75" width="14.5" height="14.5" rx="3" fill="#fff" stroke="rgba(0,0,0,.28)" stroke-width="1"/>' +
    '<path d="M5 11.6V9.2a3.4 3.4 0 0 1 3.4-3.4h2.4" fill="none" stroke="#1d1d1f" stroke-width="1.7" stroke-linecap="round"/><path d="M9.3 3.6l2.6 2.2-2.6 2.2z" fill="#1d1d1f" stroke="#1d1d1f" stroke-width=".8" stroke-linejoin="round"/></svg>';
  NS.sizeText = function (st, fs) {
    if (!st) return '';
    if (st.isDir) {
      if (/\.app$/.test(st.name)) return fmtBytes(18e6 + (st.name.length * 7.3e6) % 9e8).replace(' ', ' ');
      let n = 0; fs.walk(st.path, s => { n += s.size; });
      return n ? fmtBytes(n) : '零字节';
    }
    return st.size ? fmtBytes(st.size).replace(/^(\d+) B$/, '$1 字节') : '零字节';
  };
  NS.dateText = function (t) {
    const d = new Date(t), now = new Date();
    const day = 864e5, start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (t >= start) return '今天 ' + fmtDate(d, 'HH:mm');
    if (t >= start - day) return '昨天 ' + fmtDate(d, 'HH:mm');
    return fmtDate(d, 'YYYY年M月D日 HH:mm');
  };

  NS.mod.files = function (S) {
    const fs = S.fs, ctx = S.ctx;
    const F = S.files = {};
    let clip = null;  // { paths, cut }

    /* ---------- 替身：文件内容 {"alias": 原身路径}，mime application/x-alias ---------- */
    S.aliasOf = function (st) {
      if (!st || st.isDir || st.mime !== 'application/x-alias') return null;
      try { const o = JSON.parse(fs.read(st.path)); return o && typeof o.alias === 'string' ? o.alias : null; } catch (e) { return null; }
    };
    /* 文件图标 HTML（替身 = 原身图标 + 左下角小箭头） */
    S.iconHtml = function (st, size) {
      const t = S.aliasOf(st);
      if (t == null) return S.icon(NS.fileIcon(st, st && st.path), size);
      const ts = fs.stat(t);
      return '<span class="mx-alias-wrap" style="width:' + size + 'px;height:' + size + 'px">' + S.icon(ts ? NS.fileIcon(ts, t) : 'file-generic', size) + NS.ALIAS_BADGE + '</span>';
    };

    const trashInfo = () => ctx.store.get('trashInfo', {}) || {};
    F.trash = function (paths) {
      // 应用程序文件夹里的商店应用：拖进废纸篓 = 卸载
      paths = paths.filter(p => { const m = /^\/Applications\/([^/]+\.app)$/.exec(p); const sid = m && S.storeAppForBundle && S.storeAppForBundle(m[1]); if (sid) { S.storeUninstall(sid, true); return false; } return true; });
      const info = trashInfo();
      let moved = 0;
      paths.forEach(p => {
        if (!fs.exists(p) || p.indexOf(S.trashDir) === 0) return;
        const base = fs.basename(p), dot = base.lastIndexOf('.');
        const nm = fs.exists(S.trashDir + '/' + base) ? fs.uniqueName(S.trashDir, dot > 0 ? base.slice(0, dot) : base, dot > 0 ? base.slice(dot) : '') : base;
        try { fs.mv(p, S.trashDir + '/' + nm); info[nm] = p; moved++; } catch (e) { console.warn(e); }
      });
      ctx.store.set('trashInfo', info);
      if (moved) S.sound && S.sound('trash');
      return moved;
    };
    F.restore = function (tp) {
      const info = trashInfo(), nm = fs.basename(tp), orig = info[nm];
      if (!orig) return false;
      let dst = orig;
      const dir = fs.dirname(orig);
      if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
      if (fs.exists(dst)) { const b = fs.basename(orig), d = b.lastIndexOf('.'); dst = dir + '/' + fs.uniqueName(dir, d > 0 ? b.slice(0, d) : b, d > 0 ? b.slice(d) : ''); }
      fs.mv(tp, dst);
      delete info[nm]; ctx.store.set('trashInfo', info);
      return dst;
    };
    F.trashOrigin = tp => trashInfo()[fs.basename(tp)] || null;
    F.emptyTrash = async function (noAsk) {
      let list = [];
      try { list = fs.list(S.trashDir, null, { hidden: true }); } catch (e) {}
      if (!list.length) return;
      if (!noAsk) {
        const r = await S.alert({ icon: S.icon('trash-full', 64), title: '你确定要永久抹掉废纸篓中的项目吗？', message: '你不能撤销此操作。', buttons: [{ label: '清倒废纸篓', primary: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
      }
      list.forEach(s => { try { fs.rm(s.path, { recursive: true, force: true }); } catch (e) {} });
      ctx.store.set('trashInfo', {});
      S.sound && S.sound('empty');
    };
    S.emptyTrash = () => F.emptyTrash();
    F.newFolder = function (dir) {
      const nm = fs.uniqueName(dir, '未命名文件夹');
      fs.mkdir(dir + '/' + nm);
      return dir + '/' + nm;
    };
    F.duplicate = function (p) {
      const b = fs.basename(p), d = b.lastIndexOf('.'), dir = fs.dirname(p);
      const st = fs.stat(p);
      const nm = fs.uniqueName(dir, (d > 0 && !st.isDir ? b.slice(0, d) : b) + ' 副本', d > 0 && !st.isDir ? b.slice(d) : '');
      fs.cp(p, dir + '/' + nm, { recursive: true });
      return dir + '/' + nm;
    };
    F.rename = function (p, name) {
      name = String(name || '').trim().replace(/\//g, ':');
      if (!name || name === fs.basename(p)) return p;
      const np = fs.dirname(p).replace(/\/$/, '') + '/' + name;
      if (fs.exists(np)) {
        S.alert({ icon: S.icon('finder', 64), title: '名称"' + name + '"已被使用。请选取其他名称。', buttons: ['好'] });
        return p;
      }
      fs.mv(p, np);
      // 桌面上改名：保持它在桌面排列里的位置
      const ord = S.settings.deskOrder, oi = Array.isArray(ord) && fs.dirname(p) === '/Users/user/Desktop' ? ord.indexOf(fs.basename(p)) : -1;
      if (oi >= 0) { const o2 = ord.slice(); o2[oi] = name; S.set('deskOrder', o2); }
      return np;
    };
    F.compress = function (paths) {
      if (!paths.length) return null;
      const dir = fs.dirname(paths[0]);
      const base = paths.length === 1 ? fs.basename(paths[0]).replace(/\.[^.]+$/, '') : '归档';
      const nm = fs.uniqueName(dir, base, '.zip');
      let total = 0; paths.forEach(p => fs.walk(p, s => { total += s.size; }));
      fs.write(dir + '/' + nm, 'PK\u0003\u0004' + JSON.stringify(paths.map(p => fs.basename(p))) + ' '.repeat(Math.min(4000, Math.floor(total * .4))), { mime: 'application/zip' });
      return dir + '/' + nm;
    };
    F.alias = function (p) {
      const dir = fs.dirname(p), nm = fs.uniqueName(dir, fs.basename(p) + ' 的替身');
      fs.write(dir + '/' + nm, JSON.stringify({ alias: p }), { mime: 'application/x-alias' });
      return dir + '/' + nm;
    };
    F.copy = paths => { clip = { paths: paths.slice(), cut: false }; S.emit('clipboard'); };
    F.cut = paths => { clip = { paths: paths.slice(), cut: true }; S.emit('clipboard'); };
    F.hasClip = () => !!(clip && clip.paths.some(p => fs.exists(p)));
    F.clipCount = () => clip ? clip.paths.length : 0;
    F.paste = function (dir) {
      if (!clip) return [];
      const out = [];
      clip.paths.forEach(p => {
        if (!fs.exists(p)) return;
        const b = fs.basename(p);
        if (clip.cut) {
          if (fs.dirname(p) === dir) return;
          let nm = b; if (fs.exists(dir + '/' + nm)) { const d = b.lastIndexOf('.'); nm = fs.uniqueName(dir, d > 0 ? b.slice(0, d) : b, d > 0 ? b.slice(d) : ''); }
          try { fs.mv(p, dir + '/' + nm); out.push(dir + '/' + nm); } catch (e) { S.alert({ title: '无法移动"' + b + '"', message: e.message }); }
        } else {
          let nm = b;
          if (fs.exists(dir + '/' + nm)) { const d = b.lastIndexOf('.'), st = fs.stat(p); nm = fs.uniqueName(dir, (d > 0 && !st.isDir ? b.slice(0, d) : b) + ' 副本', d > 0 && !st.isDir ? b.slice(d) : ''); }
          try { fs.cp(p, dir + '/' + nm, { recursive: true }); out.push(dir + '/' + nm); } catch (e) { S.alert({ title: '无法拷贝"' + b + '"', message: e.message }); }
        }
      });
      if (clip.cut) clip = null;
      S.emit('clipboard');
      return out;
    };
    F.moveInto = function (paths, dir) {
      paths.forEach(p => {
        if (p === dir || fs.dirname(p) === dir) return;
        if ((dir + '/').indexOf(p + '/') === 0) return;
        if (dir === S.trashDir) { F.trash([p]); return; }
        const b = fs.basename(p);
        let nm = b; if (fs.exists(dir + '/' + nm)) { const d = b.lastIndexOf('.'); nm = fs.uniqueName(dir, d > 0 ? b.slice(0, d) : b, d > 0 ? b.slice(d) : ''); }
        try { fs.mv(p, dir + '/' + nm); } catch (e) { console.warn(e); }
      });
    };

    /* ---------- 显示简介 ---------- */
    F.info = function (p) {
      const st = p === '/' ? { name: 'Macintosh HD', isDir: true, path: '/', mtime: Date.now(), ctime: Date.now(), size: 0 } : fs.stat(p);
      if (!st) return;
      const ex = S.wm.list().find(w => w.data && w.data.infoOf === p);
      if (ex) { ex.focus(); return; }
      const disp = NS.displayName(p, st.name);
      const sz = p === '/' ? '494.38 GB 总容量' : NS.sizeText(st, fs);
      const app = NS.openWith(st);
      const appName = app && NS.apps[app] ? NS.apps[app].name : '';
      const isImg = /^image\//.test(st.mime || '');
      let prev = S.icon(NS.fileIcon(st, p), 128);
      if (isImg) { const d = fs.read(p); prev = '<img src="' + (/^data:/.test(d) ? d : OSSim.u.svgUrl(d)) + '" style="max-width:220px;max-height:150px;border-radius:2px;box-shadow:0 1px 4px rgba(0,0,0,.25)">'; }
      const sect = (title, body, open) => '<details class="mx-info-sec"' + (open ? ' open' : '') + '><summary>' + title + '</summary><div class="mx-info-body">' + body + '</div></details>';
      const kv = (k, v) => '<div class="mx-info-kv"><span>' + k + '</span><b>' + esc(v) + '</b></div>';
      S.wm.open({
        app: 'finder', title: disp + '简介', w: 270, h: 520, minW: 270, maxW: 270, resizable: true, maximizable: false, x: 40 + (S.wm.list().length % 6) * 22, y: 50,
        cls: 'mx-win mx-tb-plain mx-info-win', mxDef: { titlebar: 'plain', noFullscreen: true }, mxPanel: true, data: { infoOf: p },
        render(body, win) {
          win.el.style.setProperty('--mx-tb-h', '28px');
          body.innerHTML = '<div class="mx-info">' +
            '<div class="mx-info-top">' + S.icon(NS.fileIcon(st, p), 32) + '<div class="mx-grow"><div class="mx-info-name mx-ell">' + esc(disp) + '</div><div class="mx-info-mod">修改时间：' + esc(NS.dateText(st.mtime)) + '</div></div><div class="mx-info-size">' + esc(sz) + '</div></div>' +
            '<div class="mx-info-tags"><input class="mx-field" placeholder="添加标签…"></div>' +
            sect('通用：', kv('种类：', p === '/' ? '卷宗' : NS.kindOf(st)) + kv('大小：', sz) + kv('位置：', p === '/' ? '/' : fs.dirname(p)) + kv('创建时间：', NS.dateText(st.ctime)) + kv('修改时间：', NS.dateText(st.mtime)) +
              '<div class="mx-check" style="margin:8px 0 2px 64px"><span class="mx-box"></span><span>已锁定</span></div>', true) +
            sect('更多信息：', st.isDir ? kv('上次打开时间：', NS.dateText(st.mtime)) : kv('上次打开时间：', NS.dateText(st.mtime)), false) +
            sect('名称与扩展名：', '<input class="mx-field mx-info-rename" style="width:100%" value="' + esc(st.name) + '"' + (p === '/' ? ' disabled' : '') + '><div class="mx-check' + (S.settings.showExt ? ' mx-on' : '') + '" style="margin-top:6px"><span class="mx-box"></span><span>隐藏扩展名</span></div>', true) +
            sect('注释：', '<textarea class="mx-field" rows="2" style="width:100%"></textarea>', false) +
            (!st.isDir ? sect('打开方式：', '<span class="mx-popup">' + S.icon(NS.apps[app] ? NS.apps[app].icon : 'app-generic', 16) + '<span class="mx-pv" style="margin-left:5px">' + esc(appName || '其他…') + '</span></span><p class="mx-dim" style="font-size:11px;margin:8px 0 0">使用此应用程序来打开所有类似的文稿。</p>', true) : '') +
            sect('预览：', '<div class="mx-info-prev">' + prev + '</div>', true) +
            sect('共享与权限：', '<p class="mx-dim" style="font-size:11px;margin:0 0 6px">你可以读与写</p><table class="mx-table"><thead><tr><th>名称</th><th>权限</th></tr></thead><tbody><tr><td>' + esc(S.settings.account) + '（我）</td><td>读与写</td></tr><tr><td>staff</td><td>只读</td></tr><tr><td>everyone</td><td>只读</td></tr></tbody></table>', false) +
            '</div>';
          const inp = body.querySelector('.mx-info-rename');
          if (inp) inp.addEventListener('change', () => { const np = F.rename(p, inp.value); if (np !== p) win.close(); });
          body.querySelectorAll('.mx-check').forEach(c => c.addEventListener('click', () => c.classList.toggle('mx-on')));
        }
      });
    };

    /* ---------- 最近使用的项目 ---------- */
    S.addRecent = function (p) {
      const l = (ctx.store.get('recents', []) || []).filter(x => x !== p);
      l.unshift(p); ctx.store.set('recents', l.slice(0, 10));
    };
    S.clearRecents = () => ctx.store.set('recents', []);
    S.recentItems = function () {
      const apps = [];
      S.running.forEach((r, id) => { if (NS.apps[id] && !NS.apps[id].system) apps.push(id); });
      const docs = (ctx.store.get('recents', []) || []).filter(p => fs.exists(p));
      const out = [];
      if (apps.length) { out.push({ header: '应用程序' }); apps.slice(0, 8).forEach(id => out.push({ label: NS.apps[id].name, icon: NS.iconSvg(NS.apps[id].icon, { size: 16 }), action: () => S.openApp(id) })); }
      if (docs.length) { if (out.length) out.push('-'); out.push({ header: '文稿' }); docs.forEach(p => { const st = fs.stat(p); out.push({ label: st.name, icon: NS.iconSvg(NS.fileIcon(st, p), { size: 16 }), action: () => S.openFile(p) }); }); }
      return out;
    };

    /* 剪贴板文本（pbcopy/pbpaste、编辑菜单的粘贴） */
    let textClip = '';
    S.setTextClip = t => { textClip = String(t); try { navigator.clipboard && navigator.clipboard.writeText(textClip).catch(() => {}); } catch (e) {} };
    S.getTextClip = () => textClip;
    S.pasteText = function () { try { document.execCommand('insertText', false, textClip); } catch (e) {} };
    ctx.listen(document, 'copy', () => { const s = String(window.getSelection() || ''); if (s) textClip = s; });
    ctx.listen(document, 'cut', () => { const s = String(window.getSelection() || ''); if (s) textClip = s; });

    /* ---------- 快速查看（空格） ---------- */
    let ql = null;
    S.quickLook = function (p) {
      if (ql) { const same = ql.path === p; ql.close(); if (same) return; }
      const st = fs.stat(p); if (!st) return;
      let body;
      if (/^image\//.test(st.mime)) { const d = fs.read(p); body = '<img src="' + (/^data:/.test(d) ? d : OSSim.u.svgUrl(d)) + '">'; }
      else if (!st.isDir && st.size < 200000 && /^(text|application\/json)/.test(st.mime) || ['md', 'rtf', 'csv', 'py', 'js', 'sh', 'plist'].includes(st.ext)) body = '<pre>' + esc(fs.read(p)) + '</pre>';
      else body = '<div class="mx-ql-meta">' + S.icon(NS.fileIcon(st, p), 128) + '<b>' + esc(st.name) + '</b>' + esc(NS.kindOf(st)) + ' · ' + esc(NS.sizeText(st, fs)) + '<br>修改时间：' + esc(NS.dateText(st.mtime)) + '</div>';
      const W = Math.min(720, S.screenW() - 80), H = Math.min(560, S.screenH() - 120);
      const el = h('<div class="mx-ql" style="left:' + ((S.screenW() - W) / 2) + 'px;top:' + ((S.screenH() - H) / 2.4) + 'px;width:' + W + 'px;height:' + H + 'px">' +
        '<div class="mx-ql-bar"><button class="mx-l mx-l-close">' + NS.LIGHT_SVG.close + '</button><span class="mx-ql-title">' + esc(st.name) + '</span>' +
        '<button class="mx-btn mx-small" data-open="1">用"' + esc((NS.apps[NS.openWith(st)] || NS.apps.finder).name) + '"打开</button></div><div class="mx-ql-body">' + body + '</div></div>');
      S.el.pop.appendChild(el);
      const key = e => { if (e.key === ' ' || e.key === 'Escape') { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; e.preventDefault(); e.stopPropagation(); close(); } };
      document.addEventListener('keydown', key, true);
      function close() { document.removeEventListener('keydown', key, true); el.remove(); if (ql && ql.el === el) ql = null; }
      el.querySelector('.mx-l-close').addEventListener('click', close);
      el.querySelector('[data-open]').addEventListener('click', () => { close(); S.openFile(p); });
      OSSim.u.drag(el.querySelector('.mx-ql-bar'), { threshold: 3, prevent: false, filter: e => !e.target.closest('button'), start: () => { el._x = el.offsetLeft; el._y = el.offsetTop; }, move: (e, d) => { el.style.left = (el._x + d.dx) + 'px'; el.style.top = Math.max(24, el._y + d.dy) + 'px'; } });
      ql = { path: p, el, close };
    };

    /* ---------- 共享面板 ---------- */
    S.shareSheet = function (paths, anchor) {
      const p = paths[0], st = fs.stat(p) || { name: p, isDir: true };
      const el = h('<div class="mx-share"><div class="mx-share-head">' + S.icon(NS.fileIcon(st, p), 40) + '<div><b>' + esc(paths.length > 1 ? paths.length + ' 个项目' : NS.displayName(p, st.name)) + '</b><span>' + esc(paths.length > 1 ? '' : NS.kindOf(st)) + '</span></div></div>' +
        '<div class="mx-share-apps">' + [['airdrop', '隔空投送'], ['mail', '邮件'], ['messages', '信息'], ['notes', '备忘录']].map(([i, n]) => '<div class="mx-share-app" data-a="' + i + '">' + S.icon(i, 48) + n + '</div>').join('') + '</div>' +
        '<div class="mx-share-row" data-a="copy">' + NS.symSvg('square-on-square') + '拷贝</div><div class="mx-share-row" data-a="more">' + NS.symSvg('ellipsis-circle') + '编辑扩展…</div></div>');
      S.el.pop.appendChild(el);
      if (anchor) { const r = NS.ui.localRect(anchor, S.el.pop); el.style.left = Math.min(S.screenW() - 310, r.x + r.w / 2 - 150) + 'px'; el.style.top = (r.y + r.h + 6) + 'px'; }
      else { el.style.left = (S.screenW() / 2 - 150) + 'px'; el.style.top = '30%'; }
      const out = e => { if (!el.contains(e.target)) close(); };
      setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
      function close() { document.removeEventListener('pointerdown', out, true); el.remove(); }
      el.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        close();
        const k = a.dataset.a;
        if (k === 'copy') { F.copy(paths); return; }
        if (k === 'notes' && NS.apps.notes) { S.openApp('notes', { newNote: '共享的项目：' + paths.map(x => fs.basename(x)).join('、') }); return; }
        S.notify({ app: k === 'airdrop' ? 'finder' : 'finder', icon: k, title: k === 'airdrop' ? '隔空投送' : '共享', body: k === 'airdrop' ? '附近没有可用的设备。' : '"' + ({ mail: '邮件', messages: '信息' }[k] || '扩展') + '"在复刻中未提供。' });
      });
    };
  };
})();
