/* ===========================================================
   macOS 应用 · 备忘录（三栏：文件夹 / 列表 / 编辑器，持久化在 app store）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate, uid } = OSSim.u;
  const W = OSSim.web = OSSim.web || {};   // shared/web/safehtml.js：粘贴过滤 + 打开时去掉外网资源
  const DAY = 864e5;

  function seed() {
    const now = Date.now();
    const n = (html, ago, folder) => ({ id: uid('n'), folder: folder || 'notes', html, mtime: now - ago, ctime: now - ago - 3600e3 });
    return {
      folders: [{ id: 'notes', name: '备忘录' }, { id: 'work', name: '工作' }, { id: 'life', name: '生活' }],
      notes: [
        n('<div>购物清单</div><ul class="nt-check"><li class="done">牛奶</li><li>鸡蛋</li><li>全麦面包</li><li class="done">苹果</li><li>洗衣液</li></ul>', 25 * 60e3, 'life'),
        n('<div>周会要点</div><div>1. 新版首页设计稿周五前出切图</div><div>2. 登录流程改为短信验证码 + 密码</div><div>3. 整理用户反馈 Top 10</div><div><br></div><div>负责人：小王、小李</div>', 3 * 3600e3, 'work'),
        n('<div>读书清单 📚</div><div>《人类简史》— 读完</div><div>《设计心理学》— 第 4 章</div><div>《三体》— 重读</div><div>《置身事内》</div>', 26 * 3600e3),
        n('<div>旅行计划：云南</div><div>大理 → 丽江 → 泸沽湖</div><div>记得带防晒霜和外套，早晚温差大。</div>', 3 * DAY, 'life'),
        n('<div>灵感</div><div>做一个可以在网页里运行的多系统模拟器，把每个系统的细节都还原到位。</div>', 5 * DAY),
        n('<div>快捷键备忘</div><div>⌘ 空格：聚焦搜索</div><div>⌘ Tab：切换应用</div><div>⌃⌘Q：锁定屏幕</div><div>⇧⌘3：截屏</div>', 12 * DAY),
        n('<div>Wi-Fi 密码</div><div>家里：Home-5G</div><div>（密码见路由器背面）</div>', 40 * DAY),
        n('<div>健身计划</div><div>周一 / 三 / 五：跑步 5 公里</div><div>周二 / 四：力量训练</div>', 75 * DAY, 'life')
      ]
    };
  }
  const plain = html => { const d = document.createElement('template'); d.innerHTML = html.replace(/<\/(div|li|p|h\d)>/g, '\n</$1>').replace(/<br>/g, '\n'); return d.content.textContent; };   // template：解析时不加载图片
  const titleOf = n => (plain(n.html).split('\n').map(s => s.trim()).find(Boolean) || '新备忘录').slice(0, 60);
  const previewOf = n => plain(n.html).split('\n').map(s => s.trim()).filter(Boolean).slice(1).join(' ').slice(0, 80) || '无附加文本';

  NS.defineApp({
    id: 'notes', name: '备忘录', icon: 'notes', bundle: '备忘录.app', procName: 'Notes', keywords: 'notes 笔记 记事',
    titlebar: 'toolbar', sidebar: 196, w: 940, h: 580, minW: 640, minH: 300, single: true,
    about: { version: '4.12', build: '2826' },
    init(S) { S.notesStore = S.appStore('notes'); },
    menus(api, S) {
      const N = api.nt, has = !!(N && api.win);
      return [
        { title: '文件', items: [
          { label: '新建备忘录', key: '⌘N', action: () => has ? N.newNote() : S.openApp('notes', { newNote: '' }) },
          { label: '新建文件夹', key: '⇧⌘N', disabled: !has, action: () => N.newFolder() },
          { label: '新建智能文件夹', disabled: true }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }, '-',
          { label: '锁定备忘录', disabled: true }, { label: '固定备忘录', disabled: !has || !N.cur(), action: () => N.pin() }, '-',
          { label: '导出为 PDF…', disabled: true }, { label: '打印…', key: '⌘P', disabled: true }
        ] },
        S.stdEditMenu(['-', { label: '删除', disabled: !has || !N.cur(), action: () => N.del() }, '-', { label: '查找', sub: [{ label: '搜索', key: '⌥⌘F', disabled: !has, action: () => N.focusSearch() }] }]),
        { title: '格式', items: [
          { label: '标题', key: '⇧⌘T', disabled: !has, action: () => N.block('h1') }, { label: '小标题', key: '⇧⌘H', disabled: !has, action: () => N.block('h2') }, { label: '副标题', key: '⇧⌘J', disabled: !has, action: () => N.block('h3') },
          { label: '正文', key: '⇧⌘B', disabled: !has, action: () => N.block('div') }, { label: '等宽', key: '⇧⌘M', disabled: !has, action: () => N.block('pre') }, '-',
          { label: '核对清单', key: '⇧⌘L', disabled: !has, action: () => N.checklist() },
          { label: '项目符号列表', disabled: !has, action: () => N.exec('insertUnorderedList') }, { label: '编号列表', disabled: !has, action: () => N.exec('insertOrderedList') }, '-',
          { label: '字体', sub: [{ label: '粗体', key: '⌘B', action: () => N.exec('bold') }, { label: '斜体', key: '⌘I', action: () => N.exec('italic') }, { label: '下划线', key: '⌘U', action: () => N.exec('underline') }, { label: '删除线', action: () => N.exec('strikeThrough') }] }
        ] },
        { title: '显示', items: [
          { label: '为列表', key: '⌘1', checked: has && !N.gallery, disabled: !has, action: () => N.setGallery(false) }, { label: '为画廊', key: '⌘2', checked: has && N.gallery, disabled: !has, action: () => N.setGallery(true) }, '-',
          { label: has && N.sbHidden ? '显示文件夹' : '隐藏文件夹', key: '⌥⌘S', disabled: !has, action: () => N.toggleSb() }, '-',
          { label: '放大', key: '⌘+', disabled: !has, action: () => N.zoom(1) }, { label: '缩小', key: '⌘-', disabled: !has, action: () => N.zoom(-1) }, { label: '实际大小', key: '⌘0', disabled: !has, action: () => N.zoom(0) }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let data = store.get('data', null);
      if (!data) { data = seed(); store.set('data', data); }
      const N = api.nt = { folder: 'all', sel: null, q: '', gallery: false, sbHidden: false, z: 1 };
      const save = OSSim.u.debounce(() => store.set('data', data), 250);
      body.innerHTML = '<div class="mx-sidebar nt-sb"><div class="mx-sb-head">iCloud</div><div class="nt-folders"></div><div class="nt-newf">' + NS.sym('plus') + ' 新建文件夹</div></div>' +
        '<div class="mx-main nt-main"><div class="nt-list"></div><div class="nt-ed-wrap"><div class="nt-date"></div><div class="nt-ed" contenteditable="true" spellcheck="false"></div><div class="nt-empty">无备忘录</div></div></div>';
      api.toolbar.innerHTML = '<div class="nt-tb-l"><button class="mx-tbtn" data-a="list" title="以列表显示">' + NS.sym('view-list') + '</button><button class="mx-tbtn" data-a="gallery" title="以画廊显示">' + NS.sym('view-icons') + '</button><button class="mx-tbtn" data-a="del" title="删除">' + NS.sym('trash') + '</button></div>' +
        '<div class="nt-tb-r"><button class="mx-tbtn" data-a="new" title="新建备忘录">' + NS.sym('compose') + '</button><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="fmt" title="格式">' + NS.sym('textformat') + '</button><button class="mx-tbtn" data-a="check" title="核对清单">' + NS.sym('checklist') + '</button><button class="mx-tbtn" data-a="table" title="表格">' + NS.sym('table') + '</button><button class="mx-tbtn" data-a="media" title="附件">' + NS.sym('photo') + '</button>' +
        '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="share" title="共享">' + NS.sym('share') + '</button>' +
        '<div class="mx-search nt-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div></div>';
      const foldersEl = body.querySelector('.nt-folders'), listEl = body.querySelector('.nt-list'), ed = body.querySelector('.nt-ed'), dateEl = body.querySelector('.nt-date'), wrap = body.querySelector('.nt-ed-wrap');
      const search = api.toolbar.querySelector('input');

      const live = () => data.notes.filter(n => !n.deleted);
      function visible() {
        let arr = N.folder === 'trash' ? data.notes.filter(n => n.deleted) : N.folder === 'all' ? live() : live().filter(n => n.folder === N.folder);
        if (N.q) arr = data.notes.filter(n => !n.deleted && plain(n.html).toLowerCase().indexOf(N.q.toLowerCase()) >= 0);
        return arr.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.mtime - a.mtime);
      }
      N.cur = () => data.notes.find(n => n.id === N.sel) || null;

      function renderFolders() {
        const cnt = id => id === 'all' ? live().length : id === 'trash' ? data.notes.filter(n => n.deleted).length : live().filter(n => n.folder === id).length;
        const row = (id, name, ic) => '<div class="mx-sb-item nt-f' + (N.folder === id ? ' mx-sel' : '') + '" data-f="' + id + '">' + NS.sym(ic) + '<span class="mx-sb-label">' + esc(name) + '</span><span class="mx-sb-count">' + cnt(id) + '</span></div>';
        foldersEl.innerHTML = row('all', '所有 iCloud 备忘录', 'folder') + data.folders.map(f => row(f.id, f.name, 'folder')).join('') + (cnt('trash') ? row('trash', '最近删除', 'trash') : '');
      }
      function group(t) {
        const d = Date.now() - t, start = new Date(); start.setHours(0, 0, 0, 0);
        if (t >= start.getTime()) return '今天'; if (t >= start.getTime() - DAY) return '昨天';
        if (d < 7 * DAY) return '前 7 天'; if (d < 30 * DAY) return '前 30 天';
        return new Date(t).getFullYear() + '年' + (new Date(t).getMonth() + 1) + '月';
      }
      function timeLabel(t) { const d = new Date(t), start = new Date(); start.setHours(0, 0, 0, 0); return t >= start.getTime() ? fmtDate(d, 'HH:mm') : t >= start.getTime() - 6 * DAY ? OSSim.u.WD_L[d.getDay()] : fmtDate(d, 'YYYY/M/D'); }
      function renderList() {
        const arr = visible();
        if (N.sel && !arr.some(n => n.id === N.sel)) N.sel = null;
        if (!N.sel && arr[0]) N.sel = arr[0].id;
        let html = '', g = '';
        if (N.gallery) {
          html = '<div class="nt-gal">' + arr.map(n => '<div class="nt-card' + (n.id === N.sel ? ' mx-sel' : '') + '" data-n="' + n.id + '"><div class="nt-card-p">' + (W.stripExternal ? W.stripExternal(n.html) : n.html) + '</div><b>' + esc(titleOf(n)) + '</b><span>' + timeLabel(n.mtime) + '</span></div>').join('') + '</div>';
        } else {
          arr.forEach(n => {
            const gg = n.pinned ? '已置顶' : group(n.mtime);
            if (gg !== g) { g = gg; html += '<div class="nt-gh">' + gg + '</div>'; }
            html += '<div class="nt-item' + (n.id === N.sel ? ' mx-sel' : '') + '" data-n="' + n.id + '"><b>' + esc(titleOf(n)) + '</b><div><span class="nt-time">' + timeLabel(n.mtime) + '</span><span class="nt-prev">' + esc(previewOf(n)) + '</span></div>' +
              (N.folder === 'all' || N.q ? '<div class="nt-fo">' + NS.symSvg('folder', 11) + esc((data.folders.find(f => f.id === n.folder) || { name: '备忘录' }).name) + '</div>' : '') + '</div>';
          });
        }
        listEl.innerHTML = html || '<div class="nt-nolist">' + (N.q ? '没有结果' : '无备忘录') + '</div>';
        body.querySelector('.nt-main').classList.toggle('nt-gallery-on', N.gallery);
        renderEditor();
      }
      function renderEditor() {
        const n = N.cur();
        wrap.classList.toggle('nt-none', !n);
        if (!n) { ed.innerHTML = ''; dateEl.textContent = ''; return; }
        if (ed._id !== n.id) { ed.innerHTML = W.stripExternal ? W.stripExternal(n.html) : n.html; ed._id = n.id; }
        dateEl.textContent = fmtDate(new Date(n.mtime), 'YYYY年M月D日 HH:mm');
        ed.contentEditable = n.deleted ? 'false' : 'true';
      }
      /* 网络策略：粘贴/拖入网页内容时只留文字和基本格式，去掉远程图片等外部资源（shared/web/safehtml.js） */
      if (W.guardEditable) W.guardEditable(ed);
      ed.addEventListener('input', () => {
        const n = N.cur(); if (!n) return;
        n.html = ed.innerHTML; n.mtime = Date.now(); save();
        const it = listEl.querySelector('[data-n="' + n.id + '"]');
        if (it && listEl.firstElementChild && listEl.querySelector('.nt-item') !== it && !N.gallery) { renderList(); return; }
        if (it && !N.gallery) { it.querySelector('b').textContent = titleOf(n); it.querySelector('.nt-prev').textContent = previewOf(n); it.querySelector('.nt-time').textContent = timeLabel(n.mtime); }
        dateEl.textContent = fmtDate(new Date(n.mtime), 'YYYY年M月D日 HH:mm');
      });
      ed.addEventListener('click', e => {
        const li = e.target.closest('.nt-check > li');
        if (li && e.offsetX < 22) { li.classList.toggle('done'); ed.dispatchEvent(new Event('input')); }
      });
      ed.addEventListener('keydown', e => e.stopPropagation === undefined);

      foldersEl.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (!f) return; N.folder = f.dataset.f; N.q = ''; search.value = ''; N.sel = null; renderFolders(); renderList(); });
      foldersEl.addEventListener('contextmenu', e => {
        e.preventDefault(); const f = e.target.closest('[data-f]'); if (!f || ['all', 'trash', 'notes'].includes(f.dataset.f)) return;
        api.menu([{ label: '重新命名文件夹', action: () => renameFolder(f.dataset.f) }, { label: '删除文件夹', action: () => { data.notes.forEach(n => { if (n.folder === f.dataset.f) { n.deleted = true; } }); data.folders = data.folders.filter(x => x.id !== f.dataset.f); N.folder = 'all'; save(); renderFolders(); renderList(); } }], S.evPos(e));
      });
      listEl.addEventListener('click', e => { const it = e.target.closest('[data-n]'); if (!it) return; N.sel = it.dataset.n; listEl.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('mx-sel', x === it)); renderEditor(); });
      listEl.addEventListener('contextmenu', e => {
        e.preventDefault(); const it = e.target.closest('[data-n]'); if (!it) return;
        N.sel = it.dataset.n; renderList();
        const n = N.cur();
        api.menu(n.deleted ? [{ label: '恢复', action: () => { n.deleted = false; save(); renderFolders(); renderList(); } }, { label: '永久删除', action: () => { data.notes = data.notes.filter(x => x !== n); save(); renderFolders(); renderList(); } }]
          : [{ label: n.pinned ? '取消置顶备忘录' : '置顶备忘录', action: N.pin }, { label: '锁定备忘录', disabled: true }, '-', { label: '删除', action: N.del }, { label: '复制', action: () => { data.notes.push(Object.assign({}, n, { id: uid('n'), mtime: Date.now() })); save(); renderList(); } }, '-',
            { label: '移到', sub: data.folders.map(f => ({ label: f.name, checked: n.folder === f.id, action: () => { n.folder = f.id; save(); renderFolders(); renderList(); } })) }], S.evPos(e));
      });

      N.newNote = function (text) {
        if (N.folder === 'trash') N.folder = 'all';
        const n = { id: uid('n'), folder: N.folder === 'all' ? 'notes' : N.folder, html: text ? '<div>' + esc(text) + '</div>' : '<div><br></div>', mtime: Date.now(), ctime: Date.now() };
        data.notes.push(n); N.sel = n.id; N.q = ''; search.value = ''; save(); renderFolders(); renderList();
        setTimeout(() => { ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, 20);
      };
      N.del = function () {
        const n = N.cur(); if (!n) return;
        if (n.deleted) { data.notes = data.notes.filter(x => x !== n); } else n.deleted = true;
        N.sel = null; ed._id = null; save(); renderFolders(); renderList();
      };
      N.pin = () => { const n = N.cur(); if (n) { n.pinned = !n.pinned; save(); renderList(); } };
      N.newFolder = async function () {
        const r = await api.alert({ icon: S.icon('notes', 64), title: '新建文件夹', input: { value: '新建文件夹' }, buttons: ['好', { label: '取消', cancel: true }] });
        if (r.index !== 0 || !r.value) return;
        const f = { id: uid('f'), name: r.value.trim() }; data.folders.push(f); N.folder = f.id; save(); renderFolders(); renderList();
      };
      async function renameFolder(id) {
        const f = data.folders.find(x => x.id === id);
        const r = await api.alert({ icon: S.icon('notes', 64), title: '重新命名文件夹', input: { value: f.name }, buttons: ['好', { label: '取消', cancel: true }] });
        if (r.index === 0 && r.value) { f.name = r.value.trim(); save(); renderFolders(); renderList(); }
      }
      N.exec = (c, v) => { ed.focus(); try { document.execCommand(c, false, v); } catch (e) {} ed.dispatchEvent(new Event('input')); };
      N.block = tag => N.exec('formatBlock', tag);
      N.checklist = () => { ed.focus(); N.exec('insertHTML', '<ul class="nt-check"><li>' + (String(getSelection()) || '<br>') + '</li></ul>'); };
      N.setGallery = g => { N.gallery = g; renderList(); };
      N.toggleSb = () => { N.sbHidden = !N.sbHidden; api.win.el.style.setProperty('--mx-sb-w', N.sbHidden ? '0px' : '196px'); api.win.el.classList.toggle('nt-nosb', N.sbHidden); };
      N.zoom = d => { N.z = d === 0 ? 1 : Math.max(.6, Math.min(2.4, N.z + d * .15)); ed.style.zoom = N.z; };
      N.focusSearch = () => search.focus();

      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'new') N.newNote(); else if (a === 'del') N.del(); else if (a === 'list') N.setGallery(false); else if (a === 'gallery') N.setGallery(true);
        else if (a === 'check') N.checklist();
        else if (a === 'table') N.exec('insertHTML', '<table class="nt-table"><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></table><div><br></div>');
        else if (a === 'fmt') api.menu([{ label: '标题', action: () => N.block('h1') }, { label: '小标题', action: () => N.block('h2') }, { label: '副标题', action: () => N.block('h3') }, { label: '正文', action: () => N.block('div') }, { label: '等宽', action: () => N.block('pre') }, '-', { label: '• 项目符号列表', action: () => N.exec('insertUnorderedList') }, { label: '1. 编号列表', action: () => N.exec('insertOrderedList') }, '-', { label: '粗体', key: '⌘B', action: () => N.exec('bold') }, { label: '斜体', key: '⌘I', action: () => N.exec('italic') }, { label: '下划线', key: '⌘U', action: () => N.exec('underline') }, { label: '删除线', action: () => N.exec('strikeThrough') }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
        else if (a === 'media') api.menu([{ label: '照片', disabled: true }, { label: '附加文件…', disabled: true }, '-', { label: '从 iPhone 插入', disabled: true }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
        else if (a === 'lock') api.alert({ icon: S.icon('notes', 64), title: '锁定备忘录', message: '锁定备忘录需要设置密码，复刻中暂未提供。' });
        else if (a === 'share') S.shareSheet && S.shareSheet(['/Users/user/Documents'], b);
      });
      search.addEventListener('input', () => { N.q = search.value.trim(); renderList(); });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; N.q = ''; renderList(); } });
      body.querySelector('.nt-newf').addEventListener('click', N.newFolder);
      api.onArgs(a => { if (a && a.newNote != null) N.newNote(a.newNote); });
      api.cleanup(() => save.flush());

      renderFolders(); renderList();
      if (api.args && api.args.newNote != null) N.newNote(api.args.newNote);
    }
  });
})();
