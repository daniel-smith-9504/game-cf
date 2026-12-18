/* ===========================================================
   macOS 应用 · 文本编辑（TextEdit）
   富文本（.rtf 存 HTML）/ 纯文本（.txt 等）；格式栏、标尺；存储 sheet、打开面板、未存储提醒
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;
  const W = OSSim.web = OSSim.web || {};   // shared/web/safehtml.js：粘贴过滤 + 打开文档时去掉外网资源
  const safe = html => W.stripExternal ? W.stripExternal(html) : html;
  const PLAIN_EXT = ['txt', 'md', 'py', 'js', 'sh', 'json', 'csv', 'log', 'css', 'html', 'xml', 'plist', 'zshrc', 'c', 'swift'];
  const FONTS = ['Helvetica', 'Helvetica Neue', 'PingFang SC', 'Songti SC', 'Kaiti SC', 'Menlo', 'Times New Roman', 'Georgia', 'Avenir Next', 'Courier New'];
  const SIZES = [9, 10, 11, 12, 13, 14, 18, 24, 36, 48, 64];
  const LOCS = [['/Users/user/Documents', '文稿', 'doc'], ['/Users/user/Desktop', '桌面', 'desktop'], ['/Users/user/Downloads', '下载', 'download'], ['/Users/user', 'user', 'house']];

  function exec(cmd, val) { try { document.execCommand('styleWithCSS', false, true); document.execCommand(cmd, false, val); } catch (e) {} }

  NS.defineApp({
    id: 'textedit', name: '文本编辑', icon: 'textedit', bundle: '文本编辑.app', procName: 'TextEdit', keywords: 'textedit 文本 记事本 rtf',
    titlebar: 'plain', w: 680, h: 560, minW: 360, minH: 220,
    about: { version: '1.20', build: '396' },
    menus(api, S) {
      const E = api.te;
      const has = !!(E && api.win);
      return [
        { title: '文件', items: [
          { label: '新建', key: '⌘N', action: () => S.openWindow('textedit', {}) },
          { label: '打开…', key: '⌘O', action: () => has ? E.openPanel() : S.openWindow('textedit', { openPanel: true }) },
          { label: '打开最近使用', sub: () => (S.ctx.store.get('recents', []) || []).filter(p => S.fs.isFile(p) && NS.openWith(S.fs.stat(p)) === 'textedit').map(p => ({ label: S.fs.basename(p), action: () => S.openFile(p, 'textedit') })).concat(['-', { label: '清除菜单', action: () => S.clearRecents() }]) }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() },
          { label: '存储…', key: '⌘S', disabled: !has, action: () => E.save() },
          { label: '复制', key: '⇧⌘S', disabled: !has, action: () => E.duplicate() },
          { label: '重新命名…', disabled: !has || !E.path, action: () => E.rename() },
          { label: '移到…', disabled: !has || !E.path, action: () => E.save(true) },
          { label: '恢复到', disabled: !has || !E.path, sub: [{ label: '上次存储的版本', action: () => E.revert() }] }, '-',
          { label: '导出为 PDF…', disabled: true }, '-',
          { label: '显示属性', key: '⌥⌘P', disabled: true },
          { label: '页面设置…', key: '⇧⌘P', disabled: true },
          { label: '打印…', key: '⌘P', disabled: true }
        ] },
        S.stdEditMenu(['-', { label: '查找', sub: [{ label: '查找…', key: '⌘F', disabled: !has, action: () => E.find() }, { label: '查找下一个', key: '⌘G', disabled: !has, action: () => E.find(true) }] }]),
        { title: '格式', items: [
          { label: '字体', disabled: !has || E.plain, sub: [{ label: '显示字体', key: '⌘T', disabled: true }, { label: '粗体', key: '⌘B', action: () => exec('bold') }, { label: '斜体', key: '⌘I', action: () => exec('italic') }, { label: '下划线', key: '⌘U', action: () => exec('underline') }, '-', { label: '变大', key: '⌘+', action: () => E.bump(1) }, { label: '变小', key: '⌘-', action: () => E.bump(-1) }] },
          { label: '文本', disabled: !has || E.plain, sub: [{ label: '左对齐', key: '⌘{', action: () => exec('justifyLeft') }, { label: '居中', key: '⌘|', action: () => exec('justifyCenter') }, { label: '两端对齐', action: () => exec('justifyFull') }, { label: '右对齐', key: '⌘}', action: () => exec('justifyRight') }] },
          { label: '列表…', disabled: !has || E.plain, action: () => exec('insertUnorderedList') },
          { label: '表格…', disabled: true }, '-',
          { label: has && E.plain ? '制作富文本' : '制作纯文本', key: '⇧⌘T', disabled: !has, action: () => E.togglePlain() }, '-',
          { label: '页面自动换行', checked: true, disabled: !has }
        ] },
        { title: '显示', items: [
          { label: '实际大小', key: '⌘0', disabled: !has, action: () => E.zoom(1) },
          { label: '放大', key: '⌘.', disabled: !has, action: () => E.zoom(E.z * 1.2) },
          { label: '缩小', key: '⌘,', disabled: !has, action: () => E.zoom(E.z / 1.2) }, '-',
          { label: has && E.rulerOn ? '隐藏标尺' : '显示标尺', key: '⌘R', disabled: !has || E.plain, action: () => E.toggleRuler() }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, fs = api.fs, a = api.args || {};
      const E = api.te = { path: null, plain: false, dirty: false, z: 1, rulerOn: true, saved: '' };
      body.innerHTML = '<div class="mx-te">' +
        '<div class="mx-te-fmt">' +
          NS.ui.popupHtml(['正文', '标题', '标题 1', '标题 2', '副标题'].map(v => ({ v, label: v })), '正文', 'data-f="style" title="段落样式"') +
          NS.ui.popupHtml(FONTS.map(v => ({ v, label: v })), 'Helvetica', 'data-f="font" title="字体"') +
          NS.ui.popupHtml(['常规', '粗体', '斜体', '粗斜体'].map(v => ({ v, label: v })), '常规', 'data-f="weight"') +
          NS.ui.popupHtml(SIZES.map(v => ({ v, label: String(v) })), 12, 'data-f="size"') +
          '<label class="mx-te-well" title="文本颜色"><i style="background:#000"></i><input type="color" data-f="color" value="#000000"></label>' +
          '<label class="mx-te-well mx-te-well-hl" title="文本背景颜色"><i></i><input type="color" data-f="hl" value="#ffff00"></label>' +
          '<div class="mx-seg mx-te-bius">' + [['bold', 'bold'], ['italic', 'italic'], ['underline', 'underline'], ['strikeThrough', 'strike']].map(([c, s]) => '<button data-c="' + c + '">' + NS.sym(s) + '</button>').join('') + '</div>' +
          '<div class="mx-seg mx-te-align">' + [['justifyLeft', 'align-left'], ['justifyCenter', 'align-center'], ['justifyFull', 'align-justify'], ['justifyRight', 'align-right']].map(([c, s], i) => '<button data-c="' + c + '" class="' + (i ? '' : 'mx-on') + '">' + NS.sym(s) + '</button>').join('') + '</div>' +
          NS.ui.popupHtml(['1.0', '1.15', '1.5', '2.0'].map(v => ({ v, label: v })), '1.0', 'data-f="lh" title="行距和段落间距"') +
          '<button class="mx-te-list" data-c="insertUnorderedList" title="列表项目符号">' + NS.sym('list-bullet') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
        '</div>' +
        '<div class="mx-te-ruler"><div class="mx-te-ticks"></div></div>' +
        '<div class="mx-te-scroll"><div class="mx-te-doc" contenteditable="true" spellcheck="false"></div></div></div>';
      const root = body.querySelector('.mx-te'), doc = body.querySelector('.mx-te-doc'), scroll = body.querySelector('.mx-te-scroll');
      const ticks = body.querySelector('.mx-te-ticks');
      let t = ''; for (let i = 0; i <= 40; i++) t += '<i class="' + (i % 4 === 0 ? 'mx-big' : '') + '" style="left:' + (i * 18) + 'px">' + (i % 4 === 0 && i ? '<span>' + (i / 4) + '</span>' : '') + '</i>'; ticks.innerHTML = t;

      const isHtml = s => /<\/?(p|div|b|i|u|span|br|ul|ol|li|h[1-6]|font|strong|em)\b/i.test(s);
      const textToHtml = s => esc(s).replace(/\n/g, '<br>');
      function setPlain(p) {
        E.plain = p; root.classList.toggle('mx-te-plain', p);
        api.refreshMenus();
      }
      function load(path) {
        const st = fs.stat(path); if (!st) return;
        const data = fs.read(path);
        E.path = path;
        setPlain(PLAIN_EXT.includes(st.ext) || (!isHtml(data) && st.ext !== 'rtf'));
        if (E.plain) doc.textContent = data; else doc.innerHTML = isHtml(data) ? safe(data) : textToHtml(data);
        E.saved = content();
        markClean();
        api.setDocument(path);
        S.addRecent(path);
      }
      function content() { return E.plain ? doc.innerText : doc.innerHTML; }
      function markClean() { E.dirty = false; api.setEdited(false); }
      doc.addEventListener('input', () => { if (!E.dirty) { E.dirty = true; api.setEdited(true); } });
      doc.addEventListener('keydown', e => {
        if (e.key === 'Tab') { e.preventDefault(); exec('insertText', '\t'); }
      });
      /* 网络策略：粘贴/拖入时纯文本模式只插文字，富文本模式只留基本格式、去掉远程图片等外部资源（shared/web/safehtml.js） */
      if (W.guardEditable) W.guardEditable(doc, { plain: () => E.plain });
      else doc.addEventListener('paste', e => { e.preventDefault(); exec('insertText', (e.clipboardData || window.clipboardData).getData('text')); });

      /* 格式栏 */
      root.querySelector('.mx-te-fmt').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
      root.querySelector('.mx-te-fmt').addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        doc.focus(); exec(b.dataset.c);
        if (b.parentNode.classList.contains('mx-te-align')) b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('mx-on', x === b));
        syncState();
      });
      NS.ui.bindControls(root.querySelector('.mx-te-fmt'), () => {});
      root.querySelector('.mx-te-fmt').addEventListener('change', e => {
        const el = e.target, f = el.dataset.f || (el.closest('[data-f]') || {}).dataset && el.closest('[data-f]').dataset.f;
        const v = el.value;
        doc.focus();
        if (f === 'font') exec('fontName', v);
        else if (f === 'size') { exec('fontSize', 7); doc.querySelectorAll('font[size="7"], [style*="xxx-large"]').forEach(n => { n.removeAttribute('size'); n.style.fontSize = v + 'px'; }); }
        else if (f === 'weight') { const want = v; if (/粗/.test(want) !== document.queryCommandState('bold')) exec('bold'); if (/斜/.test(want) !== document.queryCommandState('italic')) exec('italic'); }
        else if (f === 'color') { exec('foreColor', v); el.previousElementSibling.style.background = v; }
        else if (f === 'hl') { exec('hiliteColor', v); el.previousElementSibling.style.background = v; }
        else if (f === 'style') exec('formatBlock', { '标题': 'h1', '标题 1': 'h2', '标题 2': 'h3', '副标题': 'h4' }[v] || 'p');
        else if (f === 'lh') doc.style.lineHeight = v === '1.0' ? '' : v;
      });
      function syncState() {
        root.querySelectorAll('.mx-te-bius button').forEach(b => { let on = false; try { on = document.queryCommandState(b.dataset.c); } catch (e) {} b.classList.toggle('mx-on', on); });
      }
      api.listen(document, 'selectionchange', () => { if (document.activeElement === doc && !E.plain) syncState(); });

      /* 存储 / 打开 */
      E.save = function (forceSheet) {
        if (E.path && !forceSheet) { fs.write(E.path, content()); E.saved = content(); markClean(); return Promise.resolve(true); }
        return new Promise(resolve => {
          const base = E.path ? fs.basename(E.path).replace(/\.[^.]+$/, '') : '未命名';
          const sh = api.sheet('<div class="mx-sheet-pad mx-te-save">' +
            '<label><span>存储为：</span><input class="mx-field" data-n value="' + esc(base) + '"></label>' +
            '<label><span>标签：</span><input class="mx-field" placeholder=""></label>' +
            '<label><span>位置：</span>' + NS.ui.popupHtml(LOCS.map(([v, n]) => ({ v, label: n })), (E.path && fs.dirname(E.path)) || LOCS[0][0], 'data-loc') + '</label>' +
            '<div class="mx-te-save-sep"></div>' +
            '<label><span>文件格式：</span>' + NS.ui.popupHtml([{ v: 'rtf', label: '富文本文稿' }, { v: 'txt', label: '纯文本' }], E.plain ? 'txt' : 'rtf', 'data-fmt') + '</label>' +
            '</div><div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn mx-primary" data-x="1">存储</button></div>', { width: 420 });
          NS.ui.bindControls(sh.el, () => {});
          const nm = sh.el.querySelector('[data-n]');
          setTimeout(() => { nm.focus(); nm.select(); }, 250);
          sh.el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(true); if (e.key === 'Escape') go(false); }));
          sh.el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) go(b.dataset.x === '1'); });
          function go(ok) {
            if (!ok) { sh.close(); resolve(false); return; }
            const fmt = sh.el.querySelector('[data-fmt] select').value, dir = sh.el.querySelector('[data-loc] select').value;
            const name = (nm.value.trim() || '未命名').replace(/\.(rtf|txt)$/i, '') + '.' + fmt;
            const p = dir + '/' + name;
            if (fmt === 'txt' && !E.plain) { const txt = doc.innerText; setPlain(true); doc.textContent = txt; }
            const doWrite = () => {
              if (E.path && E.path !== p && forceSheet) { try { fs.mv(E.path, p, { overwrite: true }); } catch (err) {} }
              fs.write(p, content()); E.path = p; E.saved = content(); markClean(); api.setDocument(p); S.addRecent(p); sh.close(); resolve(true);
            };
            if (fs.exists(p) && p !== E.path) {
              api.alert({ title: '"' + name + '"已经存在。您要替换它吗？', message: '同一位置已经存在同名文件。替换它将覆盖其当前内容。', buttons: [{ label: '替换', primary: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) doWrite(); });
            } else doWrite();
          }
        });
      };
      E.duplicate = () => { const w = S.openWindow('textedit', {}); setTimeout(() => { if (w && w.api && w.api.te) w.api.te.setContent(content(), E.plain); }, 30); };
      E.setContent = (c, plain) => { setPlain(plain); if (plain) doc.textContent = c; else doc.innerHTML = safe(c); E.dirty = true; api.setEdited(true); };
      E.revert = () => { if (E.path) load(E.path); };
      E.rename = async () => {
        const r = await api.alert({ title: '重新命名', input: { value: fs.basename(E.path) }, buttons: ['重新命名', { label: '取消', cancel: true }] });
        if (r.index === 0 && r.value) { const np = S.files.rename(E.path, r.value); E.path = np; api.setDocument(np); }
      };
      E.togglePlain = async () => {
        if (!E.plain) {
          const r = await api.alert({ title: '将此文稿转换为纯文本吗？', message: '制作纯文本将移除所有的文本格式（字体、颜色等）和图像。', buttons: [{ label: '好', primary: true }, { label: '取消', cancel: true }] });
          if (r.index !== 0) return;
          const txt = doc.innerText; setPlain(true); doc.textContent = txt;
        } else { const txt = doc.innerText; setPlain(false); doc.innerHTML = textToHtml(txt); }
        E.dirty = true; api.setEdited(true);
      };
      E.zoom = z => { E.z = Math.max(.5, Math.min(3, z)); doc.style.zoom = E.z; };
      E.bump = d => { const cur = parseFloat(getComputedStyle(doc).fontSize) || 12; exec('fontSize', 7); doc.querySelectorAll('font[size="7"]').forEach(n => { n.removeAttribute('size'); n.style.fontSize = (cur + d * 2) + 'px'; }); };
      E.toggleRuler = () => { E.rulerOn = !E.rulerOn; root.classList.toggle('mx-te-noruler', !E.rulerOn); };
      E.find = async (next) => {
        if (!next || !E.q) { const r = await api.alert({ title: '查找', input: { value: E.q || '', placeholder: '查找' }, buttons: ['下一个', { label: '取消', cancel: true }] }); if (r.index !== 0) return; E.q = r.value; }
        doc.focus(); if (!window.find || !window.find(E.q, false, false, true)) api.notify({ title: '文本编辑', body: '找不到"' + E.q + '"。' });
      };
      E.openPanel = function () {
        let dir = LOCS[0][0], sel = null;
        const sh = api.sheet('<div class="mx-te-open"><div class="mx-te-open-sb">' + LOCS.map(([p, n, ic]) => '<div class="mx-sb-item" data-d="' + p + '">' + NS.sym(ic) + '<span class="mx-sb-label">' + n + '</span></div>').join('') + '</div><div class="mx-te-open-list"></div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn mx-primary" data-x="1">打开</button></div>', { width: 560 });
        const list = sh.el.querySelector('.mx-te-open-list');
        function paint() {
          sh.el.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('mx-sel', x.dataset.d === dir));
          let items = []; try { items = fs.list(dir); } catch (e) {}
          list.innerHTML = items.map(st => '<div class="mx-te-of' + (st.path === sel ? ' mx-sel' : '') + (st.isDir || NS.openWith(st) === 'textedit' ? '' : ' mx-dis') + '" data-p="' + esc(st.path) + '"' + (st.isDir ? ' data-dir="1"' : '') + '>' + S.icon(NS.fileIcon(st, st.path), 16) + '<span>' + esc(st.name) + '</span><em>' + esc(NS.dateText(st.mtime)) + '</em></div>').join('') || '<div class="mx-dim" style="padding:20px;text-align:center">无项目</div>';
        }
        sh.el.addEventListener('click', e => {
          const d = e.target.closest('[data-d]'); if (d) { dir = d.dataset.d; sel = null; paint(); return; }
          const f = e.target.closest('[data-p]'); if (f && !f.classList.contains('mx-dis')) { sel = f.dataset.p; paint(); return; }
          const b = e.target.closest('[data-x]'); if (b) { if (b.dataset.x === '1' && sel) openSel(); else if (b.dataset.x === '0') sh.close(); }
        });
        sh.el.addEventListener('dblclick', e => { const f = e.target.closest('[data-p]'); if (!f || f.classList.contains('mx-dis')) return; sel = f.dataset.p; openSel(); });
        function openSel() {
          if (fs.isDir(sel)) { dir = sel; sel = null; paint(); return; }
          sh.close();
          if (!E.path && !E.dirty) load(sel); else S.openFile(sel, 'textedit');
        }
        paint();
      };

      api.onClose(() => {
        if (!E.dirty || api._forceClose) return;
        const name = E.path ? fs.basename(E.path) : '未命名';
        api.alert({ title: '你想要存储对文稿"' + name + '"所做的更改吗？', message: '如果不存储，你的更改将会丢失。', buttons: [{ label: '存储…', primary: true }, { label: '取消', cancel: true }, { label: '不存储' }] }).then(async r => {
          if (r.index === 0) { if (await E.save()) { api._forceClose = true; api.closeNow(); } }
          else if (r.index === 2) { api._forceClose = true; api.closeNow(); }
        });
        return false;
      });
      api.on('focus', () => setTimeout(() => { if (!sheetOpen()) doc.focus({ preventScroll: true }); }, 0));
      const sheetOpen = () => !!api.el.querySelector('.mx-sheet-wrap, .mx-alert-wrap');

      if (a.path && fs.isFile(a.path)) load(a.path);
      else { setPlain(false); doc.innerHTML = ''; markClean(); api.setTitle('未命名'); }
      if (a.openPanel) setTimeout(E.openPanel, 80);
      setTimeout(() => doc.focus(), 60);
    }
  });
})();
