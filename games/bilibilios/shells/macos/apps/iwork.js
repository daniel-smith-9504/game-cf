/* ===========================================================
   macOS · Pages / Numbers / Keynote（共享办公引擎 OSSim.office，皮肤 iwork）
   - 三个应用进启动台和 /Applications（不进程序坞固定区、不放桌面）
   - .docx/.pages → Pages，.xlsx/.numbers → Numbers，.pptx/.key → Keynote
   - 每个文稿一个窗口；标题 = 文件名；关窗口时未存储提示（macOS 风格提醒）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const O = () => OSSim.office;
  const DOCS = '/Users/user/Documents';

  const IW = NS.IWORK = {
    pages: { kind: 'doc', name: 'Pages', bundle: 'Pages.app', proc: 'Pages', ext: ['pages', 'docx'], keywords: 'pages 文稿 文字处理 word docx' },
    numbers: { kind: 'sheet', name: 'Numbers', bundle: 'Numbers.app', proc: 'Numbers', ext: ['numbers', 'xlsx'], keywords: 'numbers 表格 电子表格 excel xlsx' },
    keynote: { kind: 'slides', name: 'Keynote', bundle: 'Keynote.app', proc: 'Keynote', ext: ['key', 'pptx'], keywords: 'keynote 讲演 演示 幻灯片 powerpoint pptx' }
  };
  const EXT_APP = { pages: 'pages', docx: 'pages', numbers: 'numbers', xlsx: 'numbers', key: 'keynote', pptx: 'keynote' };
  NS.iworkAppOf = st => (st && !st.isDir && EXT_APP[String(st.ext || '').toLowerCase()]) || null;

  /* ---------- 图标（引擎自绘，style 'iwork'） ---------- */
  NS.customIcons = NS.customIcons || {};
  Object.keys(IW).forEach(id => {
    const k = IW[id].kind;
    NS.customIcons['iw-' + id] = s => O().icon(k, 'iwork', s);
    NS.customIcons['iw-file-' + id] = s => O().fileIcon(k, 'iwork', s);
  });

  /* ---------- 文件类型：打开方式 / 图标 / 种类 ---------- */
  const baseOpenWith = NS.openWith, baseFileIcon = NS.fileIcon;
  NS.openWith = function (st) { return NS.iworkAppOf(st) || baseOpenWith(st); };
  NS.fileIcon = function (st, path) { const a = NS.iworkAppOf(st); return a ? 'iw-file-' + a : baseFileIcon(st, path); };
  NS.KIND_NAMES = NS.KIND_NAMES || {};
  Object.assign(NS.KIND_NAMES, { pages: 'Pages 文稿', numbers: 'Numbers 电子表格', key: 'Keynote 演示文稿',
    docx: 'Microsoft Word 文稿 (.docx)', xlsx: 'Microsoft Excel 工作簿 (.xlsx)', pptx: 'Microsoft PowerPoint 演示文稿 (.pptx)' });

  /* 老存档：补上 /Applications 里的 .app 包（新存档由种子生成） */
  NS.ensureIworkBundles = function (fs) {
    Object.keys(IW).forEach(id => {
      const p = '/Applications/' + IW[id].bundle;
      try { if (!fs.exists(p)) { fs.mkdir(p + '/Contents/MacOS', { parents: true }); fs.write(p + '/Contents/MacOS/' + id, '#!binary'); } } catch (e) { console.warn('[macos] iWork 包', e); }
    });
  };

  function define(id) {
    const M = IW[id], kind = M.kind;
    NS.defineApp({
      id, name: M.name, icon: 'iw-' + id, bundle: M.bundle, procName: M.proc, keywords: M.keywords, category: 'productivity',
      titlebar: 'plain', w: 1180, h: 760, minW: 640, minH: 420,
      about: { version: '14.2', build: '7041.0.109', copyright: '界面复刻学习作品，与 Apple Inc. 无关' },
      openFile(path, S) {
        const w = S.appWindows(id).find(x => x.docPath === path);
        if (w) { if (w.state === 'min') w.restore(); w.focus(); }
        else S.openWindow(id, { path });
        S.addRecent && S.addRecent(path);
      },
      menus(api, S) {
        const app = api && api.win && api.office, has = !!app;
        const run = c => () => app && app.run(c);
        const recent = () => (S.ctx.store.get('recents', []) || []).filter(p => S.fs.isFile(p) && NS.openWith(S.fs.stat(p)) === id)
          .map(p => ({ label: S.fs.basename(p), action: () => S.openFile(p, id) })).concat(['-', { label: '清除菜单', action: () => S.clearRecents && S.clearRecents() }]);
        const edit = S.stdEditMenu(kind === 'doc' ? ['-', { label: '查找…', key: '⌘F', disabled: !has, action: run('find') }, { label: '替换…', disabled: !has, action: run('replace') }] : []);
        if (has && app.cmds.undo) { edit.items[0] = { label: '撤销', key: '⌘Z', action: run('undo') }; edit.items[1] = { label: '重做', key: '⇧⌘Z', action: run('redo') }; }
        const menus = [
          { title: '文件', items: [
            { label: '新建', key: '⌘N', action: () => S.openWindow(id, {}) },
            { label: '打开…', key: '⌘O', action: () => has ? app.run('open') : S.openWindow(id, { openPanel: true }) },
            { label: '打开最近使用', sub: recent }, '-',
            { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() },
            { label: '存储…', key: '⌘S', disabled: !has, action: run('save') },
            { label: '复制', key: '⇧⌘S', disabled: !has, action: run('saveAs') },
            { label: '重新命名…', disabled: !has || !app.path, action: () => rename(api, S) },
            { label: '在访达中显示', disabled: !has || !app.path, action: () => S.reveal(app.path) }, '-',
            { label: '打印…', key: '⌘P', disabled: !has, action: run('print') }
          ] },
          edit
        ];
        if (kind === 'slides') menus.push({ title: '播放', items: [
          { label: '播放幻灯片放映', key: '⌥⌘P', disabled: !has, action: run('play') },
          { label: '从当前幻灯片播放', disabled: !has, action: run('playcur') }
        ] });
        return menus;
      },
      render(body, api) { mountDoc(body, api, id); }
    });
  }
  Object.keys(IW).forEach(define);

  /* 重新命名（文件菜单） */
  function rename(api, S) {
    const app = api.office, fs = api.fs; if (!app || !app.path) return;
    const old = app.path, ext = (/\.[^.]+$/.exec(old) || [''])[0];
    api.alert({ title: '重新命名', message: '为文稿输入新名称：', input: { value: fs.basename(old).replace(/\.[^.]+$/, '') }, buttons: [{ label: '重新命名', primary: true }, { label: '取消', cancel: true }] }).then(r => {
      if (r.index !== 0 || !r.value || !r.value.trim()) return;
      const dir = fs.dirname(old), np = (dir === '/' ? '' : dir) + '/' + r.value.trim().replace(/[/]/g, '-') + ext;
      if (np === old) return;
      if (fs.exists(np)) { api.alert({ title: '名称"' + fs.basename(np) + '"已被占用。', message: '请选取其他名称。' }); return; }
      try { fs.mv(old, np); app.path = np; app.updateTitle(); api.setDocument(np); } catch (e) { api.alert({ title: '无法重新命名', message: String(e.message || e) }); }
    });
  }

  function mountDoc(body, api, id) {
    const M = IW[id], S = api.shell, fs = api.fs, a = api.args || {};
    const host = document.createElement('div');
    host.className = 'mx-iw-host';
    body.appendChild(host);
    const path = a.path && fs.isFile(a.path) ? a.path : null;
    let app = null, dead = false, force = false;
    const setTitle = t => {
      const dirty = /\*$/.test(t), name = t.replace(/\*$/, '');
      if (app && app.path) { if (api.win.docPath !== app.path) api.setDocument(app.path); api.setTitle(name); }
      else api.setTitle(name);
      api.setEdited(dirty);
    };
    O().mount(host, {
      kind: M.kind, skin: 'iwork', dark: S.isDark(), appName: M.name, fs, path, dir: DOCS,
      onTitle: setTitle,
      onClose: () => { force = true; api.closeNow(); },
      onSaved: p => { api.setDocument(p); S.addRecent && S.addRecent(p); S.emit('menus'); }
    }).then(x => {
      if (dead) { x.destroy(); return; }
      app = api.office = x;
      if (path) api.setDocument(path);
      x.updateTitle();
      S.emit('menus');
      if (a.openPanel) setTimeout(() => x.run('open'), 60);
    }).catch(e => {
      console.error('[macos] 办公引擎', e);
      host.innerHTML = '<div class="mx-dim" style="padding:40px;text-align:center">无法载入' + OSSim.u.esc(M.name) + '。</div>';
    });

    api.sub('theme', dark => { if (app) app.el.classList.toggle('ofx-dark', !!dark); });
    api.on('focus', () => setTimeout(() => { if (app && !api.el.querySelector('.mx-alert-wrap, .mx-sheet-wrap')) app.focus(); }, 0));
    api.onArgs(x => { if (x && x.path) S.openFile(x.path, id); });
    api.onClose(() => {
      if (force || !app || !app.isDirty()) return;
      const name = app.fileName();
      api.alert({ icon: S.icon('iw-' + id, 64), title: '你想要存储对文稿"' + name + '"所做的更改吗？', message: '如果不存储，你的更改将会丢失。',
        buttons: [{ label: '存储…', primary: true }, { label: '取消', cancel: true }, { label: '不存储' }] }).then(async r => {
        if (r.index === 0) { if (await app.save()) { force = true; api.closeNow(); } }
        else if (r.index === 2) { force = true; api.closeNow(); }
      });
      return false;
    });
    api.cleanup(() => { dead = true; if (app) { try { app.destroy(); } catch (e) { /* 忽略 */ } } api.office = null; });
  }
})();
