/* iPadOS · 备忘录：三栏（文件夹 | 列表 | 编辑器）、富文本、清单、表格、图片、涂鸦、最近删除、导出到文件 App */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const ATT = '/var/mobile/Library/Notes/Attachments', DOCS = '/var/mobile/Documents';
  const DAY = 864e5;

  NS.sfDefine('nt-bold', 't:12,17.5,17,800,B');
  NS.sfDefine('nt-italic', 't:12,17.5,17,500,I');
  NS.sfDefine('nt-under', 't:12,16.5,16,600,U|s:M6 20.5h12');
  NS.sfDefine('nt-strike', 't:12,17,16,600,S|s:M5 12.5h14');

  const sketch = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="260" viewBox="0 0 600 260"><rect width="600" height="260" fill="#fffdf5"/><path d="M40 200C90 60 150 60 190 150S280 230 330 110 430 40 470 120 540 190 565 90" fill="none" stroke="#007aff" stroke-width="5" stroke-linecap="round"/><circle cx="330" cy="110" r="14" fill="none" stroke="#ff3b30" stroke-width="4"/><path d="M60 230h480" stroke="#34c759" stroke-width="4" stroke-linecap="round"/></svg>');

  function seedNotes() {
    const now = Date.now(), d = (days, h) => now - days * DAY - (h || 0) * 36e5;
    const chk = (arr) => '<ul class="n-check">' + arr.map(a => '<li' + (a[1] ? ' class="done"' : '') + '>' + a[0] + '</li>').join('') + '</ul>';
    const L = [
      { title: '周末购物清单', folder: 'notes', pinned: true, t: d(0, 1), body: '<div>周六去盒马和山姆，记得带购物袋。</div>' + chk([['牛奶 2 盒', 1], ['鸡蛋 一板', 1], ['西红柿、青菜', 0], ['三文鱼 500g', 0], ['洗衣液', 0], ['猫粮（冠能）', 0]]) },
      { title: '杭州两日游行程', folder: 'f-life', pinned: true, t: d(1, 3), body: '<h2>第一天</h2><ul><li>上午：灵隐寺，建议 8 点前入园</li><li>中午：龙井村吃农家菜</li><li>下午：九溪十八涧徒步</li><li>晚上：河坊街，尝尝定胜糕</li></ul><h2>第二天</h2><ol><li>西湖苏堤骑行</li><li>雷峰塔看日落</li><li>返程：杭州东站 19:40</li></ol><div>住宿订在湖滨，步行可到西湖。</div>' },
      { title: 'Q4 项目周会纪要', folder: 'f-work', t: d(2, 5), body: '<div>参会：产品、设计、前端、测试</div><h2>结论</h2><table class="n-table"><tbody><tr><td>事项</td><td>负责人</td><td>截止</td></tr><tr><td>首页改版</td><td>小林</td><td>11 月 28 日</td></tr><tr><td>性能优化</td><td>阿杰</td><td>12 月 5 日</td></tr><tr><td>回归测试</td><td>小周</td><td>12 月 10 日</td></tr></tbody></table><div><br></div><div>下周三前同步最新设计稿。</div>' },
      { title: '读书笔记：《小王子》', folder: 'notes', t: d(4, 2), body: '<div>“真正重要的东西，用眼睛是看不见的，只有用心才能看见。”</div><div><br></div><h2>摘记</h2><ul><li>驯养意味着建立联系</li><li>花费在玫瑰上的时间，让玫瑰变得重要</li><li>大人们总是需要解释</li></ul><div>下次重读时留意飞行员的视角。</div>' },
      { title: '番茄炒蛋（家常版）', folder: 'f-life', t: d(9, 6), body: '<div>两人份，十分钟搞定。</div><ol><li>鸡蛋 3 个打散，加一小撮盐和几滴料酒</li><li>热油下蛋液，凝固后盛出</li><li>西红柿 2 个切块，炒出汁</li><li>倒回鸡蛋，加糖 1 小勺，翻炒 30 秒</li></ol><div>小技巧：西红柿先烫去皮，口感更细腻。</div>' },
      { title: '灵感碎片', folder: 'notes', t: d(15, 4), body: '<div>周三地铁上画的曲线草图，之后可以做成动效参考。</div><div><img src="' + sketch + '" class="n-img"></div><div>想法：把加载动画做成“呼吸”节奏。</div>' },
      { title: '健身计划', folder: 'f-life', t: d(30, 1), body: '<table class="n-table"><tbody><tr><td>星期</td><td>内容</td></tr><tr><td>一</td><td>胸 + 三头</td></tr><tr><td>三</td><td>背 + 二头</td></tr><tr><td>五</td><td>腿 + 核心</td></tr></tbody></table><div><br></div>' + chk([['每次热身 10 分钟', 0], ['蛋白质 ≥ 120g', 0], ['睡前拉伸', 0]]) }
    ];
    return L.map((n, i) => Object.assign({ id: 'n' + (i + 1), created: n.t - 2 * DAY, deleted: 0 }, n));
  }

  /* ---------- 工具 ---------- */
  /* 解析到 template 里（惰性文档：里面的 <img> 不会去加载） */
  const textOf = html => { const t = document.createElement('template'); t.innerHTML = '<div>' + (html || '') + '</div>'; return t.content.firstChild; };
  const W = OSSim.web = OSSim.web || {};   // shared/web/safehtml.js：拖入过滤 + 打开时去掉外网资源
  function plain(html) {
    const e = textOf(html);
    e.querySelectorAll('li,div,h1,h2,p,tr,br').forEach(x => x.insertAdjacentText('afterend', '\n'));
    return e.textContent.replace(/\n{2,}/g, '\n').trim();
  }
  function dayStart(t) { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function listTime(t) {
    const diff = Math.round((dayStart(Date.now()) - dayStart(t)) / DAY), d = new Date(t);
    if (diff === 0) return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    if (diff === 1) return '昨天';
    if (diff < 7) return U.WD_L[d.getDay()];
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }
  function fullTime(t) {
    const d = new Date(t), h = d.getHours();
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + (h < 12 ? '上午' : '下午') + (h % 12 || 12) + ':' + U.pad(d.getMinutes());
  }
  function groupName(t) {
    const diff = Math.round((dayStart(Date.now()) - dayStart(t)) / DAY), d = new Date(t);
    if (diff <= 0) return '今天'; if (diff === 1) return '昨天'; if (diff < 8) return '过去 7 天'; if (diff < 31) return '过去 30 天';
    return d.getFullYear() === new Date().getFullYear() ? (d.getMonth() + 1) + '月' : d.getFullYear() + '年';
  }
  function dataToBlob(d) {
    const i = d.indexOf(','), head = d.slice(5, i), b64 = /;base64/.test(head), mime = head.split(';')[0] || 'application/octet-stream';
    if (!b64) return new Blob([decodeURIComponent(d.slice(i + 1))], { type: mime });
    const bin = atob(d.slice(i + 1)), arr = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return new Blob([arr], { type: mime });
  }

  NS.defineApp({
    id: 'notes', name: '备忘录', category: '效率', statusBar: 'auto', bg: 'var(--ipados-bg)',
    render(view, api) {
      const ui = api.ui, UIx = NS.UI;
      let items = api.store.get('items', null);
      if (!items) { items = seedNotes(); api.store.set('items', items); }
      let folders = api.store.get('folders', null);
      if (!folders) { folders = [{ id: 'f-work', name: '工作' }, { id: 'f-life', name: '生活' }]; api.store.set('folders', folders); }
      let sort = api.store.get('sort', 'edited');
      const sel = { folder: api.store.get('folder', 'all'), q: '', id: null };
      if (sel.folder !== 'all' && sel.folder !== 'notes' && sel.folder !== 'trash' && !folders.some(f => f.id === sel.folder)) sel.folder = 'all';
      let editMode = false;
      const save = () => api.store.set('items', items);
      const saveF = () => api.store.set('folders', folders);
      const byId = id => items.find(n => n.id === id);
      const folderName = id => id === 'all' ? '全部备忘录' : id === 'notes' ? '备忘录' : id === 'trash' ? '最近删除' : (folders.find(f => f.id === id) || { name: '备忘录' }).name;
      const esc = U.esc;

      view.innerHTML = '<div class="nt-root"></div>';
      const root = U.q('.nt-root', view);
      const cols = ui.columns(root, [{ id: 'folders', width: 280 }, { id: 'list', width: 350 }, { id: 'editor' }], { compactAt: 620, minMain: 400 });
      const barHTML = '<div class="nt-bar"><div class="nt-bl"></div><div class="nt-bt"></div><div class="nt-br"></div></div>';
      const setBtns = (el, list) => UIx.bindBtns(el, list);

      /* ===================== 文件夹栏 ===================== */
      const fp = cols.col('folders');
      fp.innerHTML = barHTML + '<div class="nt-scroll nt-fscroll"></div><div class="nt-foot"><button class="nt-newf">' + NS.sf('plus-circle-fill', { size: 22 }) + '<span>新建文件夹</span></button></div>';
      const fBar = U.q('.nt-bar', fp), fList = U.q('.nt-fscroll', fp);
      U.q('.nt-bt', fBar).textContent = '文件夹';
      function count(fid) {
        return items.filter(n => fid === 'trash' ? n.deleted : !n.deleted && (fid === 'all' || n.folder === fid)).length;
      }
      function paintFolders() {
        setBtns(U.q('.nt-br', fBar), [{ text: editMode ? '完成' : '编辑', bold: editMode, onTap: () => { editMode = !editMode; paintFolders(); } }]);
        const row = (f, ic, edit) => '<div class="nt-frow' + (sel.folder === f.id ? ' on' : '') + '" data-f="' + f.id + '">' +
          (edit && editMode ? '<button class="nt-fdel" data-f="' + f.id + '">' + NS.sf('minus-circle-fill', { size: 22, color: 'var(--ipados-red)', knock: '#fff' }) + '</button>' : '') +
          '<span class="nt-fic">' + NS.sf(ic, { size: 22 }) + '</span><span class="nt-fn">' + esc(f.name) + '</span><span class="nt-fc">' +
          (edit && editMode ? NS.sf('pencil', { size: 17 }) : count(f.id)) + '</span></div>';
        let h = '<div class="nt-fhead">我的 iPad</div>' + row({ id: 'all', name: '全部备忘录' }, 'tray') + row({ id: 'notes', name: '备忘录' }, 'folder');
        h += folders.map(f => row(f, 'folder', true)).join('');
        h += '<div class="nt-fsp"></div>' + row({ id: 'trash', name: '最近删除' }, 'trash');
        fList.innerHTML = h;
      }
      U.on(fList, 'click', '.nt-fdel', (e, b) => {
        e.stopPropagation();
        const f = folders.find(x => x.id === b.getAttribute('data-f'));
        api.alert({ title: '删除“' + f.name + '”？', message: '其中的备忘录会移到“最近删除”。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => deleteFolder(f.id) }] });
      });
      U.on(fList, 'click', '.nt-frow', (e, r) => {
        const id = r.getAttribute('data-f');
        if (editMode) { const f = folders.find(x => x.id === id); if (f) renameFolder(f); return; }
        pickFolder(id);
      });
      function pickFolder(id) {
        sel.folder = id; sel.q = ''; searchBar.set('');
        api.store.set('folder', id); paintList();
        const vis = visible();
        if (!cols.isCompact()) { if (!sel.id || !vis.some(n => n.id === sel.id)) { if (vis[0]) openNote(vis[0].id, true); else closeEditor(); } }
        cols.show('list');
      }
      function askName(title, value, ok) {
        api.alert({ title, input: { placeholder: '名称', value: value || '' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', bold: true, onTap: v => { v = (v || '').trim(); if (v) ok(v); } }] });
      }
      function renameFolder(f) { askName('重命名文件夹', f.name, v => { f.name = v; saveF(); paintList(); }); }
      function deleteFolder(id) {
        const now = Date.now();
        items.forEach(n => { if (n.folder === id && !n.deleted) { n.deleted = now; n.prevFolder = id; n.folder = 'notes'; } });
        folders = folders.filter(f => f.id !== id); save(); saveF();
        if (sel.folder === id) pickFolder('all'); else paintList();
        if (sel.id && byId(sel.id) && byId(sel.id).deleted && sel.folder !== 'trash') closeEditor();
        api.toast('已删除文件夹');
      }
      U.q('.nt-newf', fp).addEventListener('click', () => askName('新建文件夹', '', v => {
        folders.push({ id: U.uid('f-'), name: v }); saveF(); paintList(); NS.haptic(8);
      }));

      /* ===================== 列表栏 ===================== */
      const lp = cols.col('list');
      lp.innerHTML = barHTML + '<div class="nt-searchw"></div><div class="nt-scroll nt-lscroll"></div><div class="nt-count"></div>';
      const lBar = U.q('.nt-bar', lp), lList = U.q('.nt-lscroll', lp), lCount = U.q('.nt-count', lp);
      const searchBar = ui.searchBar({ placeholder: '搜索', mic: false, onInput: q => { sel.q = q; paintList(); } });
      U.q('.nt-searchw', lp).appendChild(searchBar.el);

      function visible() {
        const q = sel.q.toLowerCase();
        let a = items.filter(n => sel.folder === 'trash' ? n.deleted : !n.deleted);
        if (sel.folder !== 'trash' && sel.folder !== 'all' && !q) a = a.filter(n => n.folder === sel.folder);
        if (q) a = a.filter(n => (n.title || '').toLowerCase().indexOf(q) >= 0 || plain(n.body).toLowerCase().indexOf(q) >= 0);
        const key = n => sort === 'created' ? n.created || n.t : n.t;
        a.sort((x, y) => (sel.folder !== 'trash' ? (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) : 0) ||
          (sort === 'title' ? (x.title || '').localeCompare(y.title || '', 'zh') : key(y) - key(x)));
        return a;
      }
      function paintListBar() {
        const left = [];
        const bb = cols.backBtn('list', '文件夹');
        if (bb) left.push({ icon: 'chevron-left', text: bb.title, onTap: bb.onTap });
        else left.push({ icon: 'line-3-decrease', title: '文件夹', onTap: () => { cols.sidebar(); } });
        setBtns(U.q('.nt-bl', lBar), left);
        U.q('.nt-bt', lBar).textContent = folderName(sel.folder);
        const right = [{ icon: 'ellipsis-circle', title: '更多', onTap: (e, el) => listMenu(el) }];
        if (sel.folder !== 'trash') right.push({ icon: 'compose', title: '新建备忘录', onTap: () => newNote() });
        setBtns(U.q('.nt-br', lBar), right);
      }
      function paintList() {
        paintListBar();
        const vis = visible();
        const showF = sel.folder === 'all' || !!sel.q;
        let h = '', last = null;
        vis.forEach(n => {
          const g = n.pinned && sel.folder !== 'trash' ? '已置顶' : groupName(n.deleted || n.t);
          if (g !== last) { h += '<div class="nt-gh">' + (g === '已置顶' ? NS.sf('star-fill', { size: 12, color: 'var(--ipados-orange)' }) + ' ' : '') + esc(g) + '</div>'; last = g; }
          const lines = plain(n.body).split('\n').filter(Boolean);
          const img = /<img/.test(n.body || '');
          h += '<div class="nt-row' + (sel.id === n.id ? ' on' : '') + '" data-id="' + n.id + '"><div class="nt-rm"><div class="nt-rt">' + esc(n.title || '新建备忘录') + '</div>' +
            '<div class="nt-rs"><span class="nt-rd">' + listTime(n.deleted || n.t) + '</span><span class="nt-rp">' + esc(lines[0] || '无其他文本') + '</span></div>' +
            (showF ? '<div class="nt-rf">' + NS.sf('folder', { size: 13 }) + esc(folderName(n.folder)) + '</div>' : '') + '</div>' +
            (img ? '<div class="nt-rimg">' + NS.sf('photo', { size: 22 }) + '</div>' : '') + '</div>';
        });
        if (!vis.length) h = ui.empty(sel.q ? 'magnifyingglass' : 'doc-text', sel.q ? '无结果' : sel.folder === 'trash' ? '最近删除为空' : '没有备忘录', sel.q ? '请尝试其他搜索词。' : sel.folder === 'trash' ? '删除的备忘录会在这里保留 30 天。' : '点右上角的按钮新建备忘录。');
        const y = lList.scrollTop; lList.innerHTML = h; lList.scrollTop = y;
        lCount.textContent = vis.length + ' 个备忘录';
        paintFolders();
      }
      U.on(lList, 'click', '.nt-row', (e, r) => openNote(r.getAttribute('data-id')));
      U.on(lList, 'contextmenu', '.nt-row', (e, r) => { e.preventDefault(); const n = byId(r.getAttribute('data-id')); n && noteMenu(r, n); });
      let lpTimer = 0;
      U.on(lList, 'pointerdown', '.nt-row', (e, r) => {
        if (e.pointerType === 'mouse') return;
        clearTimeout(lpTimer); lpTimer = setTimeout(() => { const n = byId(r.getAttribute('data-id')); n && noteMenu(r, n); }, 600);
      });
      ['pointerup', 'pointermove', 'pointercancel', 'scroll'].forEach(t => lList.addEventListener(t, () => clearTimeout(lpTimer), { passive: true }));
      cols.on(() => { paintListBar(); paintEditorBar(); });
      function listMenu(el) {
        const m = [
          { title: '按编辑日期排序', checked: sort === 'edited', onTap: () => setSort('edited') },
          { title: '按创建日期排序', checked: sort === 'created', onTap: () => setSort('created') },
          { title: '按标题排序', checked: sort === 'title', onTap: () => setSort('title') }
        ];
        if (sel.folder === 'trash') {
          const has = visible().length > 0;
          m.push('-', { title: '全部恢复', icon: 'arrow-clockwise', disabled: !has, onTap: () => { visible().forEach(restoreNote); api.toast('已恢复全部备忘录'); } },
            { title: '清空最近删除', icon: 'trash', danger: true, disabled: !has, onTap: () => api.alert({ title: '永久删除全部备忘录？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '全部删除', style: 'destructive', onTap: () => { visible().forEach(n => purge(n.id, true)); save(); paintList(); closeEditor(); } }] }) });
        }
        ui.menu(el, m, { align: 'end' });
      }
      function setSort(s) { sort = s; api.store.set('sort', s); paintList(); }

      /* ===================== 编辑器栏 ===================== */
      const ep = cols.col('editor');
      ep.classList.add('nt-empty');
      ep.innerHTML = barHTML + '<div class="nt-fmt"></div><div class="nt-banner"></div><div class="nt-escroll"><div class="nt-page"><div class="nt-date"></div>' +
        '<div class="nt-ed" contenteditable="true" spellcheck="false"></div></div></div><div class="nt-none">' + ui.empty('doc-text', '未选择备忘录', '从列表中选择一条备忘录，或新建一条。') + '</div>';
      const eBar = U.q('.nt-bar', ep), fmt = U.q('.nt-fmt', ep), banner = U.q('.nt-banner', ep), ed = U.q('.nt-ed', ep), dateEl = U.q('.nt-date', ep), escroll = U.q('.nt-escroll', ep);
      try { document.execCommand('defaultParagraphSeparator', false, 'div'); } catch (e) {}

      /* ---------- 附件（图片存进 VFS，笔记里只留路径） ---------- */
      const blobs = new Map();
      function attUrl(path) {
        if (blobs.has(path)) return blobs.get(path);
        let d = '';
        try { d = api.fs.read(path); } catch (e) { return ''; }
        let st = null; try { st = api.fs.stat(path); } catch (e) {}
        let b; try { b = /^data:/.test(d) ? dataToBlob(d) : new Blob([d], { type: (st && st.mime) || 'image/svg+xml' }); } catch (e) { return ''; }
        const u = URL.createObjectURL(b); blobs.set(path, u); return u;
      }
      api.cleanup(() => blobs.forEach(u => URL.revokeObjectURL(u)));
      function saveAttachment(data, ext, mime) {
        const name = 'att-' + Date.now().toString(36) + Math.floor(Math.random() * 1000) + '.' + ext, p = ATT + '/' + name;
        api.fs.write(p, data, { parents: true, mime });
        return p;
      }

      /* ---------- 读写编辑器 ---------- */
      function loadEditor(n) {
        const t = n.title || '';
        ed.innerHTML = (t || n.body ? '<div>' + esc(t) + (t ? '' : '<br>') + '</div>' : '<div><br></div>') + (W.stripExternal ? W.stripExternal(n.body || '') : (n.body || ''));
        ed.querySelectorAll('img[data-fs]').forEach(i => { i.src = attUrl(i.getAttribute('data-fs')); });
        const trash = !!n.deleted;
        ed.contentEditable = trash ? 'false' : 'true';
        dateEl.textContent = fullTime(n.t);
        ep.classList.toggle('nt-trashed', trash);
        banner.innerHTML = trash ? '<span>此备忘录在“最近删除”中，不能编辑。</span><button class="nt-bb" data-a="restore">恢复</button><button class="nt-bb danger" data-a="purge">永久删除</button>' : '';
        escroll.scrollTop = 0;
      }
      function serialize() {
        const c = ed.cloneNode(true);
        let title = '';
        const f = c.firstChild;
        if (f) { title = (f.textContent || '').trim(); c.removeChild(f); }
        c.querySelectorAll('img[data-fs]').forEach(i => i.removeAttribute('src'));
        c.querySelectorAll('li.done').forEach(li => { if (!li.parentNode.classList.contains('n-check')) li.classList.remove('done'); });
        return { title: title.slice(0, 100), body: c.innerHTML.replace(/ contenteditable="[^"]*"/g, '') };
      }
      let dirty = false;
      function flush() {
        if (!dirty) return; dirty = false;
        const n = byId(sel.id); if (!n || n.deleted) return;
        const s = serialize();
        if (s.title === (n.title || '') && s.body === n.body) return;
        n.title = s.title; n.body = s.body; n.t = Date.now();
        dateEl.textContent = fullTime(n.t); save(); paintList();
      }
      const schedule = U.debounce(flush, 350);
      function touch() { dirty = true; schedule(); }
      api.cleanup(() => { try { flush(); } catch (e) {} });
      function isEmpty(n) { return n && !n.deleted && !(n.title || '').trim() && !plain(n.body) && !/<img|<table/.test(n.body || ''); }
      function leave() {
        flush();
        const n = byId(sel.id);
        if (n && isEmpty(n)) { items = items.filter(x => x !== n); save(); }
      }

      function openNote(id, quiet) {
        if (sel.id !== id) leave();
        const n = byId(id); if (!n) return;
        sel.id = id; loadEditor(n);
        ep.classList.remove('nt-empty');
        paintList(); paintEditorBar();
        if (!quiet) cols.show('editor');
      }
      function closeEditor() {
        leave(); sel.id = null; ep.classList.add('nt-empty'); paintList(); paintEditorBar();
        if (cols.isCompact() && cols.focus === 'editor') cols.show('list');
      }
      function newNote(folder, body) {
        if (sel.q) searchBar.set('');
        const now = Date.now();
        const f = folder || (sel.folder === 'all' || sel.folder === 'trash' ? 'notes' : sel.folder);
        if (sel.folder === 'trash') pickFolder('notes');
        leave();
        const n = { id: U.uid('n'), title: '', body: body || '', t: now, created: now, folder: f, deleted: 0, pinned: false };
        items.unshift(n); save(); openNote(n.id);
        setTimeout(() => { ed.focus(); const r = document.createRange(); r.selectNodeContents(ed.firstChild || ed); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, cols.isCompact() ? 450 : 30);
        return n;
      }
      function deleteNote(n) {
        flush();
        n.deleted = Date.now(); n.prevFolder = n.folder; n.pinned = false; save();
        if (sel.id === n.id) { const v = visible(); if (!cols.isCompact() && v[0]) openNote(v[0].id, true); else closeEditor(); }
        paintList(); api.toast('已移到“最近删除”', { icon: 'trash' });
      }
      function restoreNote(n) {
        n.deleted = 0; n.folder = n.prevFolder && (n.prevFolder === 'notes' || folders.some(f => f.id === n.prevFolder)) ? n.prevFolder : 'notes'; n.t = Date.now(); save();
        if (sel.id === n.id) { if (sel.folder === 'trash') closeEditor(); else loadEditor(n); }
        paintList(); api.toast('已恢复备忘录');
      }
      function purge(id, quiet) {
        const n = byId(id); if (!n) return;
        items = items.filter(x => x !== n);
        const refs = (n.body.match(/data-fs="([^"]+)"/g) || []).map(s => s.slice(9, -1));
        refs.forEach(p => { if (!items.some(x => x.body.indexOf(p) >= 0)) { try { api.fs.rm(p, { force: true }); } catch (e) {} } });
        if (quiet) return;
        save(); if (sel.id === id) closeEditor(); else paintList();
      }
      function moveTo(n, fid) { n.folder = fid; n.t = Date.now(); save(); paintList(); api.toast('已移到“' + folderName(fid) + '”'); }
      function moveMenu(anchor, n) {
        const m = [{ title: '备忘录', icon: 'folder', checked: n.folder === 'notes', onTap: () => moveTo(n, 'notes') }].concat(folders.map(f => ({ title: f.name, icon: 'folder', checked: n.folder === f.id, onTap: () => moveTo(n, f.id) })));
        ui.menu(anchor, m, { title: '移到文件夹' });
      }
      function duplicate(n) {
        const now = Date.now(), c = Object.assign({}, n, { id: U.uid('n'), t: now, created: now, title: (n.title || '新建备忘录') + ' 副本', pinned: false });
        items.unshift(c); save(); paintList(); api.toast('已拷贝备忘录');
      }
      function noteMenu(anchor, n) {
        if (n.deleted) return ui.menu(anchor, [{ title: '恢复', icon: 'arrow-clockwise', onTap: () => restoreNote(n) }, { title: '永久删除', icon: 'trash', danger: true, onTap: () => purgeAsk(n) }]);
        ui.menu(anchor, [
          { title: n.pinned ? '取消置顶' : '置顶备忘录', icon: 'star', onTap: () => { n.pinned = !n.pinned; save(); paintList(); } },
          { title: '移到…', icon: 'folder', onTap: () => moveMenu(anchor, n) },
          { title: '拷贝备忘录', icon: 'square-on-square', onTap: () => duplicate(n) },
          { title: '共享…', icon: 'share', onTap: () => shareMenu(anchor, n) },
          '-', { title: '删除', icon: 'trash', danger: true, onTap: () => deleteNote(n) }]);
      }
      function purgeAsk(n) {
        api.alert({ title: '永久删除此备忘录？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => purge(n.id) }] });
      }
      U.on(banner, 'click', '.nt-bb', (e, b) => { const n = byId(sel.id); if (!n) return; b.getAttribute('data-a') === 'restore' ? restoreNote(n) : purgeAsk(n); });

      /* ---------- 分享 / 导出 ---------- */
      const noteText = n => (n.title || '新建备忘录') + '\n\n' + plain(n.body);
      function copyText(t) {
        const done = () => api.toast('已拷贝', { icon: 'checkmark-circle-fill' });
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done)); else fallbackCopy(t, done);
      }
      function fallbackCopy(t, cb) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; view.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); cb(); }
      function exportNote(n, kind, show) {
        flush();
        const base = (n.title || '备忘录').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) || '备忘录';
        const ext = kind === 'html' ? 'html' : 'txt';
        let name = base + '.' + ext, i = 1;
        try { api.fs.mkdir(DOCS, { parents: true }); } catch (e) {}
        while (api.fs.exists(DOCS + '/' + name)) name = base + ' ' + (++i) + '.' + ext;
        let data = noteText(n);
        if (kind === 'html') {
          const box = textOf(n.body);
          box.querySelectorAll('img[data-fs]').forEach(im => { try { const d = api.fs.read(im.getAttribute('data-fs')); im.src = /^data:/.test(d) ? d : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d); } catch (e) {} });
          data = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(n.title) + '</title><style>body{font-family:sans-serif;max-width:720px;margin:40px auto;line-height:1.6}table{border-collapse:collapse}td{border:1px solid #bbb;padding:6px 10px}img{max-width:100%}</style></head><body><h1>' + esc(n.title) + '</h1>' + box.innerHTML + '</body></html>';
        }
        try { api.fs.write(DOCS + '/' + name, data, { parents: true, mime: kind === 'html' ? 'text/html' : 'text/plain' }); }
        catch (e) { api.toast('导出失败'); return; }
        api.toast('已存储到“文件”：' + name, { icon: 'checkmark-circle-fill' });
        if (show) api.open('files', { path: DOCS + '/' + name });
      }
      function shareMenu(anchor, n) {
        ui.menu(anchor, [
          { title: '拷贝文本', icon: 'square-on-square', onTap: () => copyText(noteText(n)) },
          { title: '存储为文本到“文件”', icon: 'doc-text', onTap: () => exportNote(n, 'txt') },
          { title: '存储为网页到“文件”', icon: 'doc-richtext', onTap: () => exportNote(n, 'html') },
          { title: '导出并在“文件”中显示', icon: 'folder', onTap: () => exportNote(n, 'txt', true) }
        ], { align: 'end' });
      }
      function moreMenu(anchor, n) {
        const text = plain(n.body), words = (text.replace(/\s/g, '').length);
        ui.menu(anchor, [
          { title: n.pinned ? '取消置顶' : '置顶备忘录', icon: 'star', onTap: () => { n.pinned = !n.pinned; save(); paintList(); } },
          { title: '移到…', icon: 'folder', onTap: () => moveMenu(anchor, n) },
          { title: '拷贝备忘录', icon: 'square-on-square', onTap: () => duplicate(n) },
          { title: '字数统计', icon: 'info-circle', onTap: () => api.alert({ title: '字数统计', message: '字符：' + (words + (n.title || '').length) + '　行数：' + (text ? text.split('\n').length : 0) + '　创建于 ' + fullTime(n.created || n.t) }) }
        ], { align: 'end' });
      }
      function paintEditorBar() {
        const n = byId(sel.id);
        const left = [];
        const bb = cols.backBtn('editor', folderName(sel.folder));
        if (bb) left.push({ icon: 'chevron-left', text: bb.title, onTap: bb.onTap });
        else if (!cols.sideOpen) left.push({ icon: 'line-3-decrease', title: '文件夹', onTap: () => cols.sidebar() });
        setBtns(U.q('.nt-bl', eBar), left);
        U.q('.nt-bt', eBar).textContent = '';
        const right = [];
        if (n && !n.deleted) right.push({ icon: 'share', title: '共享', onTap: (e, el) => shareMenu(el, n) }, { icon: 'trash', title: '删除', onTap: () => deleteNote(n) },
          { icon: 'ellipsis-circle', title: '更多', onTap: (e, el) => moreMenu(el, n) });
        if (sel.folder !== 'trash') right.push({ icon: 'compose', title: '新建备忘录', onTap: () => newNote() });
        setBtns(U.q('.nt-br', eBar), right);
      }

      /* ===================== 格式工具栏 ===================== */
      const FB = [['style', 'textformat', '文本样式'], ['bold', 'nt-bold', '粗体'], ['italic', 'nt-italic', '斜体'], ['underline', 'nt-under', '下划线'], ['strike', 'nt-strike', '删除线'], '|',
        ['ul', 'list-bullet', '项目符号列表'], ['check', 'checklist', '清单'], ['table', 'square-grid-2x2', '表格'], ['photo', 'photo', '照片'], ['draw', 'pencil-tip-circle', '涂鸦'], '|', ['undo', 'arrow-clockwise', '撤销'], ['redo', 'arrow-clockwise', '重做']];
      fmt.innerHTML = FB.map(b => b === '|' ? '<i class="nt-fsep"></i>' : '<button class="nt-fb' + (b[0] === 'undo' ? ' flip' : '') + '" data-c="' + b[0] + '" title="' + b[2] + '">' + NS.sf(b[1], { size: 22, weight: 1.9 }) + '</button>').join('');
      fmt.addEventListener('mousedown', e => e.preventDefault());

      let saved = null;
      const inEd = () => { const s = getSelection(); return s.rangeCount && ed.contains(s.anchorNode); };
      api.listen(document, 'selectionchange', () => { if (inEd()) { saved = getSelection().getRangeAt(0).cloneRange(); paintFmtState(); } });
      function restoreSel() {
        if (!ed.isContentEditable) return false;
        ed.focus();
        const s = getSelection();
        if (saved && ed.contains(saved.startContainer)) { s.removeAllRanges(); s.addRange(saved); }
        else { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
        return true;
      }
      function exec(c, v) { if (!restoreSel()) return false; document.execCommand(c, false, v); touch(); paintFmtState(); return true; }
      function ctxEl(sel2) {
        let n = inEd() ? getSelection().anchorNode : saved && saved.startContainer;
        if (!n) return null;
        if (n.nodeType !== 1) n = n.parentElement;
        const e = n && n.closest(sel2);
        return e && ed.contains(e) ? e : null;
      }
      function paintFmtState() {
        const on = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strikeThrough' };
        let ok = inEd();
        Object.keys(on).forEach(k => { let v = false; try { v = ok && document.queryCommandState(on[k]); } catch (e) {} const b = U.q('[data-c="' + k + '"]', fmt); b && b.classList.toggle('on', !!v); });
        const ul = ok && ctxEl('ul'); U.q('[data-c="ul"]', fmt).classList.toggle('on', !!(ul && !ul.classList.contains('n-check')));
        U.q('[data-c="check"]', fmt).classList.toggle('on', !!(ul && ul.classList.contains('n-check')));
      }
      function toggleCheck() {
        if (!restoreSel()) return;
        const ul = ctxEl('ul');
        if (ul && ul.classList.contains('n-check')) { document.execCommand('insertUnorderedList'); }
        else if (ul) { ul.classList.add('n-check'); }
        else { document.execCommand('insertUnorderedList'); const u2 = ctxEl('ul'); if (u2) u2.classList.add('n-check'); }
        touch(); paintFmtState();
      }
      function toggleBullet() {
        if (!restoreSel()) return;
        const ul = ctxEl('ul');
        if (ul && ul.classList.contains('n-check')) ul.classList.remove('n-check'); else document.execCommand('insertUnorderedList');
        touch(); paintFmtState();
      }
      function styleMenu(el) {
        ui.menu(el, [
          { title: '标题', onTap: () => exec('formatBlock', 'h1') }, { title: '小标题', onTap: () => exec('formatBlock', 'h2') },
          { title: '正文', onTap: () => exec('formatBlock', 'div') }, { title: '等宽', onTap: () => exec('formatBlock', 'pre') }, '-',
          { title: '项目符号列表', icon: 'list-bullet', onTap: toggleBullet }, { title: '编号列表', onTap: () => exec('insertOrderedList') },
          { title: '清单', icon: 'checklist', onTap: toggleCheck }, '-',
          { title: '增加缩进', onTap: () => exec('indent') }, { title: '减少缩进', onTap: () => exec('outdent') }
        ]);
      }
      /* ---------- 表格 ---------- */
      function tableHTML(r, c) {
        let h = '<table class="n-table"><tbody>';
        for (let i = 0; i < r; i++) { h += '<tr>'; for (let j = 0; j < c; j++) h += '<td><br></td>'; h += '</tr>'; }
        return h + '</tbody></table><div><br></div>';
      }
      function tableMenu(el) {
        const td = ctxEl('td'), tr = td && td.parentElement, tb = td && td.closest('table');
        const m = [{ title: '插入 2 × 2 表格', onTap: () => insertTable(2, 2) }, { title: '插入 3 × 3 表格', onTap: () => insertTable(3, 3) }, { title: '插入 4 × 3 表格', onTap: () => insertTable(4, 3) }];
        if (td) {
          const idx = Array.prototype.indexOf.call(tr.children, td);
          m.push('-', { title: '在下方添加行', onTap: () => { const nr = tr.cloneNode(true); nr.querySelectorAll('td').forEach(x => { x.innerHTML = '<br>'; }); tr.after(nr); touch(); } },
            { title: '在右侧添加列', onTap: () => { tb.querySelectorAll('tr').forEach(r => { const c = document.createElement('td'); c.innerHTML = '<br>'; r.children[idx] ? r.children[idx].after(c) : r.appendChild(c); }); touch(); } },
            { title: '删除行', onTap: () => { if (tb.querySelectorAll('tr').length <= 1) tb.remove(); else tr.remove(); touch(); } },
            { title: '删除列', onTap: () => { if (tr.children.length <= 1) tb.remove(); else tb.querySelectorAll('tr').forEach(r => r.children[idx] && r.children[idx].remove()); touch(); } },
            { title: '删除表格', danger: true, onTap: () => { tb.remove(); touch(); } });
        }
        ui.menu(el, m);
      }
      function insertTable(r, c) { exec('insertHTML', tableHTML(r, c).replace('<table ', '<table data-new="1" ')); const t = ed.querySelector('table[data-new]'); if (t) { t.removeAttribute('data-new'); const td = t.querySelector('td'); const rg = document.createRange(); rg.selectNodeContents(td); rg.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); touch(); } }
      /* ---------- 图片 ---------- */
      function insertImg(path, cls) {
        exec('insertHTML', '<div><img class="n-img' + (cls ? ' ' + cls : '') + '" data-fs="' + path + '" src="' + attUrl(path) + '"></div><div><br></div>');
      }
      const fileIn = U.h('<input type="file" accept="image/*" style="display:none">');
      view.appendChild(fileIn);
      fileIn.addEventListener('change', () => {
        const f = fileIn.files && fileIn.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { const p = saveAttachment(rd.result, (f.type.split('/')[1] || 'png').replace('+xml', ''), f.type || 'image/png'); picker && picker.close(); picker = null; setTimeout(() => insertImg(p), 330); };
        rd.readAsDataURL(f); fileIn.value = '';
      });
      let picker = null;
      function photoPicker() {
        if (!restoreSel()) return;
        const list = (NS.photoLib && NS.photoLib.list(api.fs) || []).filter(x => !x.video).reverse();
        picker = ui.sheet({
          title: '照片', width: 640, height: 640, grouped: true, left: [{ text: '取消' }], right: [{ text: '选取文件…', onTap: () => fileIn.click() }],
          render(el, sh) {
            el.innerHTML = '<div class="nt-pgrid">' + list.map((it, i) => '<button class="nt-pcell" data-i="' + i + '"><img src="' + NS.photoLib.url(api.fs, it) + '" alt=""></button>').join('') + '</div>';
            U.on(el, 'click', '.nt-pcell', (e, b) => {
              const it = list[+b.getAttribute('data-i')];
              try { api.fs.mkdir(ATT, { parents: true }); } catch (x) {}
              const dst = ATT + '/ph-' + Date.now().toString(36) + '-' + it.name;
              api.fs.cp(it.path, dst);
              sh.close(); picker = null; setTimeout(() => insertImg(dst), 330);
            });
          }
        });
      }
      /* ---------- 涂鸦 ---------- */
      function drawSheet() {
        if (!restoreSel()) return;
        const colors = ['#1c1c1e', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de', '#8e8e93'];
        let tool = 'pen', color = colors[0], size = 4; const strokes = [], redo = [];
        const ov = U.h('<div class="nt-draw"><div class="nt-dbar"><button class="nt-dcancel">取消</button><div class="nt-dmid"><button data-d="undo" title="撤销">' + NS.sf('arrow-clockwise', { size: 22 }) + '</button><button data-d="redo" title="重做">' + NS.sf('arrow-clockwise', { size: 22 }) + '</button><button data-d="clear" title="清除">' + NS.sf('trash', { size: 22 }) + '</button></div><button class="nt-ddone">完成</button></div>' +
          '<div class="nt-dstage"><canvas></canvas></div><div class="nt-dtools"><div class="nt-dt">' + [['pen', '钢笔'], ['marker', '马克笔'], ['eraser', '橡皮']].map(t => '<button data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
          '<div class="nt-dc">' + colors.map(c => '<button class="nt-dcol" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div><div class="nt-ds">' + [2, 4, 8, 14].map(s => '<button data-s="' + s + '"><i style="width:' + (s + 4) + 'px;height:' + (s + 4) + 'px"></i></button>').join('') + '</div></div></div>');
        view.appendChild(ov);
        const stage = U.q('.nt-dstage', ov), cv = U.q('canvas', ov), cx = cv.getContext('2d');
        let W = 0, H = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        function fit() { W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; paint(); }
        function paint() {
          cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
          strokes.forEach(s => {
            cx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
            cx.globalAlpha = s.tool === 'marker' ? 0.4 : 1; cx.strokeStyle = s.color; cx.fillStyle = s.color;
            cx.lineWidth = s.w * (s.tool === 'marker' ? 3 : s.tool === 'eraser' ? 3 : 1); cx.lineCap = 'round'; cx.lineJoin = 'round';
            const p = s.pts;
            if (p.length === 1) { cx.beginPath(); cx.arc(p[0][0], p[0][1], cx.lineWidth / 2, 0, 7); cx.fill(); return; }
            cx.beginPath(); cx.moveTo(p[0][0], p[0][1]);
            for (let i = 1; i < p.length - 1; i++) cx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
            cx.lineTo(p[p.length - 1][0], p[p.length - 1][1]); cx.stroke();
          });
          cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
        }
        const ro = new ResizeObserver(() => fit()); ro.observe(stage);
        let cur = null;
        const pt = e => { const r = cv.getBoundingClientRect(), k = r.width / (cv.clientWidth || 1); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
        cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { tool, color, w: size, pts: [pt(e)] }; strokes.push(cur); redo.length = 0; paint(); });
        cv.addEventListener('pointermove', e => { if (!cur) return; cur.pts.push(pt(e)); paint(); });
        ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { cur = null; upd(); }));
        function upd() {
          U.qa('[data-t]', ov).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === tool));
          U.qa('.nt-dcol', ov).forEach(b => b.classList.toggle('on', b.getAttribute('data-c') === color));
          U.qa('[data-s]', ov).forEach(b => b.classList.toggle('on', +b.getAttribute('data-s') === size));
          U.q('[data-d="undo"]', ov).disabled = !strokes.length; U.q('[data-d="redo"]', ov).disabled = !redo.length; U.q('[data-d="clear"]', ov).disabled = !strokes.length;
        }
        U.on(ov, 'click', '[data-t]', (e, b) => { tool = b.getAttribute('data-t'); upd(); });
        U.on(ov, 'click', '.nt-dcol', (e, b) => { color = b.getAttribute('data-c'); if (tool === 'eraser') tool = 'pen'; upd(); });
        U.on(ov, 'click', '[data-s]', (e, b) => { size = +b.getAttribute('data-s'); upd(); });
        U.on(ov, 'click', '[data-d]', (e, b) => {
          const d = b.getAttribute('data-d');
          if (d === 'undo' && strokes.length) redo.push(strokes.pop()); else if (d === 'redo' && redo.length) strokes.push(redo.pop()); else if (d === 'clear') { redo.length = 0; strokes.length = 0; }
          paint(); upd();
        });
        const close = () => { ro.disconnect(); ov.remove(); };
        U.q('.nt-dcancel', ov).addEventListener('click', close);
        U.q('.nt-ddone', ov).addEventListener('click', () => {
          if (strokes.some(s => s.tool !== 'eraser')) {
            const out = document.createElement('canvas'); out.width = W; out.height = H;
            const oc = out.getContext('2d'); oc.fillStyle = '#fff'; oc.fillRect(0, 0, W, H); oc.drawImage(cv, 0, 0, W, H);
            const p = saveAttachment(out.toDataURL('image/png'), 'png', 'image/png');
            close(); insertImg(p, 'n-draw'); api.toast('涂鸦已插入');
          } else close();
        });
        upd(); requestAnimationFrame(fit);
      }
      U.on(fmt, 'click', '.nt-fb', (e, b) => {
        const c = b.getAttribute('data-c');
        if (!ed.isContentEditable) return;
        const map = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strikeThrough', undo: 'undo', redo: 'redo' };
        if (map[c]) exec(map[c]);
        else if (c === 'style') { restoreSel(); styleMenu(b); }
        else if (c === 'ul') toggleBullet();
        else if (c === 'check') toggleCheck();
        else if (c === 'table') { restoreSel(); tableMenu(b); }
        else if (c === 'photo') photoPicker();
        else if (c === 'draw') drawSheet();
      });

      /* ---------- 编辑区事件 ---------- */
      ed.addEventListener('input', e => {
        if (e.inputType === 'insertParagraph') { const li = ctxEl('li'); if (li) li.classList.remove('done'); }
        if (!ed.firstChild) ed.innerHTML = '<div><br></div>';
        touch();
      });
      if (W.guardEditable) W.guardEditable(ed, { plain: true, paste: false });   // 拖入网页内容只插文字（粘贴见下）
      ed.addEventListener('paste', e => {
        e.preventDefault();
        const t = (e.clipboardData || window.clipboardData).getData('text/plain');
        if (t) document.execCommand('insertText', false, t);
      });
      ed.addEventListener('click', e => {
        const li = e.target;
        if (ed.isContentEditable && li.tagName === 'LI' && li.parentNode.classList.contains('n-check') && e.offsetX < 30) { li.classList.toggle('done'); NS.haptic(8); touch(); }
      });
      ed.addEventListener('keydown', e => {
        if (e.key === 'Tab') {
          const td = ctxEl('td'); if (!td) return;
          e.preventDefault();
          let nx = td.nextElementSibling || (td.parentElement.nextElementSibling && td.parentElement.nextElementSibling.firstElementChild);
          if (!nx) { const nr = td.parentElement.cloneNode(true); nr.querySelectorAll('td').forEach(x => { x.innerHTML = '<br>'; }); td.parentElement.after(nr); nx = nr.firstElementChild; touch(); }
          const r = document.createRange(); r.selectNodeContents(nx); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        }
      });
      ed.addEventListener('blur', () => flush());

      /* ===================== 启动 ===================== */
      const now0 = Date.now();
      const old = items.filter(n => n.deleted && now0 - n.deleted > 30 * DAY);
      if (old.length) { old.forEach(n => purge(n.id, true)); save(); }
      paintFolders(); paintList(); paintEditorBar();
      let inited = false;
      const initRO = new ResizeObserver(() => {
        if (inited || !root.clientWidth) return;
        inited = true; initRO.disconnect();
        cols.layout();
        if (cols.isCompact()) cols.show('list', false);
        else { cols.sidebar(true); if (fp.classList.contains('col-overlay')) cols.sidebar(false); if (!sel.id) { const v = visible(); if (v[0]) openNote(v[0].id, true); } }
        paintEditorBar(); paintListBar();
      });
      initRO.observe(root); api.cleanup(() => initRO.disconnect());

      function deepLink(p) {
        if (!p) return;
        if (p.note) {
          const n = byId(p.note) || items.find(x => !x.deleted && (x.title || '').indexOf(p.note) >= 0);
          if (n) { if (n.deleted) { sel.folder = 'trash'; } else if (sel.folder !== 'all' && sel.folder !== n.folder) sel.folder = 'all'; searchBar.set(''); sel.q = ''; openNote(n.id); }
        } else if (p.folder && (p.folder === 'all' || p.folder === 'notes' || folders.some(f => f.id === p.folder))) pickFolder(p.folder);
        else if (p.new) newNote();
      }
      api.listen(window, 'resize', () => paintEditorBar());
      return {
        onShow(params) { deepLink(params); paintList(); paintEditorBar(); },
        onHide() { flush(); },
        onTheme() {},
        onTerminate() { flush(); }
      };
    }
  });
})();
