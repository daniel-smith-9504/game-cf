/* ===========================================================
   macOS 应用 · 终端（Terminal.app，"Basic"描述文件；zsh 方言，引擎见 core/term*.js）
   标题"user — -zsh — 80×24"；Shell/编辑/显示菜单；字体缩放；open/edit 钩子在 shell-term.js
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;

  NS.defineApp({
    id: 'terminal', name: '终端', icon: 'terminal', bundle: '终端.app', utility: true, procName: 'Terminal', keywords: 'terminal shell zsh 命令行',
    titlebar: 'plain', w: 585, h: 404, minW: 300, minH: 140,
    about: { version: '2.14', build: '455' },
    menus(api, S) {
      const T = api.term;
      return [
        { title: 'Shell', items: [
          { label: '新建窗口', sub: [{ label: '使用描述文件"Basic"新建窗口', key: '⌘N', action: () => S.openWindow('terminal', {}) }, { label: '使用相同描述文件新建窗口', action: () => S.openWindow('terminal', { cwd: T && T.cwd }) }] },
          { label: '新建标签页', key: '⌘T', action: () => S.openWindow('terminal', { cwd: T && T.cwd }) },
          { label: '新建命令…', key: '⇧⌘N', action: () => api.win && runCommand(api, S) },
          { label: '新建远程连接…', key: '⇧⌘K', disabled: true }, '-',
          { label: '关闭窗口', key: '⌘W', disabled: !api.win, action: () => api.close() }, '-',
          { label: '将文本导出为…', key: '⌘S', disabled: !T, action: () => exportText(api, S) }, '-',
          { label: '显示检查器', key: '⌘I', disabled: true },
          { label: '编辑标题', key: '⇧⌘I', disabled: !api.win, action: () => editTitle(api) }, '-',
          { label: '打印…', key: '⌘P', disabled: true }
        ] },
        S.stdEditMenu([
          '-',
          { label: '清除到开头', key: '⌘K', disabled: !T, action: () => { T.clear(); T.focus(); } },
          { label: '查找', sub: [{ label: '查找…', key: '⌘F', disabled: true }] }
        ]),
        { title: '显示', items: [
          { label: '显示标签页栏', key: '⇧⌘T', disabled: true },
          { label: '显示所有标签页', key: '⇧⌘\\', disabled: true }, '-',
          { label: '默认字体大小', key: '⌘0', disabled: !T, action: () => api.setFont(12) },
          { label: '放大', key: '⌘+', disabled: !T, action: () => api.setFont(api.fontSize + 1) },
          { label: '缩小', key: '⌘-', disabled: !T, action: () => api.setFont(api.fontSize - 1) }, '-',
          { label: '滚动到顶部', key: '⌘↖', disabled: !T, action: () => { T.el.scrollTop = 0; } },
          { label: '滚动到底部', key: '⌘↘', disabled: !T, action: () => { T.el.scrollTop = T.el.scrollHeight; } }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell;
      const a = api.args || {};
      body.classList.add('mx-term-body');
      api.fontSize = api.store.get('font', 12);
      const updateTitle = () => {
        const t = api.term; if (!t) return;
        const base = t.cwd === S.fs.home ? '~' : t.cwd.split('/').pop() || '/';
        api.setTitle((t._title || S.settings.account + ' — -zsh') + ' — ' + t.cols + '×' + t.rows);
        api.win._termDir = base;
      };
      const term = api.term = S.makeTerm(body, {
        cwd: a.cwd && S.fs.isDir(a.cwd) ? a.cwd : S.fs.home,
        tty: (S.wm.findAll('terminal').length) % 10,
        onExit() { api.timeout(() => api.closeNow(), 120); },
        onTitle(s) { term._title = s; updateTitle(); },
        onCwd() { updateTitle(); }
      });
      api.setFont = n => { api.fontSize = Math.max(8, Math.min(28, n)); body.style.setProperty('--mx-term-fs', api.fontSize + 'px'); api.store.set('font', api.fontSize); setTimeout(updateTitle, 30); };
      api.setFont(api.fontSize);
      if (a.cmd) setTimeout(() => term.exec(a.cmd), 50);
      api.on('focus', () => setTimeout(() => term.focus(), 0));
      api.on('resize', () => setTimeout(updateTitle, 30));
      api.cleanup(() => term.dispose());
      setTimeout(() => { updateTitle(); term.focus(); }, 30);
      // 拖文件进终端 → 插入路径
      body.addEventListener('contextmenu', e => {
        e.preventDefault();
        const sel = String(window.getSelection() || '');
        api.menu([
          { label: '拷贝', disabled: !sel, action: () => S.setTextClip(sel) },
          { label: '粘贴', action: () => { term.focus(); try { document.execCommand('insertText', false, S.getTextClip()); } catch (err) {} } },
          { label: '全选', action: () => { const r = document.createRange(); r.selectNodeContents(term.el); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } }, '-',
          { label: '清除到开头', action: () => term.clear() }, '-',
          { label: '在访达中显示当前目录', action: () => S.openWindow('finder', { path: term.cwd }) }
        ], S.evPos(e));
      });
    }
  });

  async function runCommand(api, S) {
    const r = await api.alert({ title: '新建命令', input: { placeholder: '例如：top' }, buttons: ['运行', { label: '取消', cancel: true }] });
    if (r.index === 0 && r.value) S.openWindow('terminal', { cmd: r.value });
  }
  async function editTitle(api) {
    const r = await api.alert({ title: '编辑标题', input: { value: api.term._title || '' }, buttons: ['好', { label: '取消', cancel: true }] });
    if (r.index === 0) { api.term._title = r.value || ''; api.win.emit('resize'); }
  }
  function exportText(api, S) {
    const p = S.fs.uniqueName('/Users/user/Documents', '终端已存储的输出', '.txt');
    S.fs.write('/Users/user/Documents/' + p, api.term.el.innerText);
    api.notify({ title: '已导出文本', body: '已存储到"文稿"：' + p });
  }
})();
