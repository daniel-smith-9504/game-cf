/* OSSim · Ubuntu —— 文本编辑器（GNOME Text Editor 46）
   标签页、打开/保存到 VFS、未保存提示、查找替换、行号、主题、缩放、光标位置 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  NS.defineApp({
    id: 'text-editor', name: '文本编辑器', icon: 'text-editor', desc: '编辑文本文件', keywords: ['gedit', 'text', 'editor', 'notepad', '记事本', '编辑器', 'wenben'],
    w: 820, h: 580, minW: 380, minH: 260, winCls: 'ub-editor-win',
    actions: [{ label: '新建文档', opts: { fresh: true } }],
    render(body, api, opts) {
      const S = api.S, fs = api.fs, HOME = NS.HOME;
      opts = opts || {};
      const pref = Object.assign({ lines: false, wrap: true, hl: false, zoom: 1, scheme: 'auto' }, S.set.editorPrefs || {});
      const savePref = () => S.setOpt('editorPrefs', pref);
      body.innerHTML = '<div class="ub-ed-tabs"></div><div class="ub-ed-find"><div class="row"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input class="f" placeholder="查找"><span class="cnt"></span></div>' +
        '<div class="ub-linked"><button class="ub-btn" data-f="prev">' + ui.ic('go-up') + '</button><button class="ub-btn" data-f="next">' + ui.ic('go-down') + '</button></div><button class="ub-btn flat" data-f="toggle" title="替换">' + ui.ic('edit-find-replace') + '</button><button class="ub-btn flat circular" data-f="close">' + ui.ic('window-close') + '</button></div>' +
        '<div class="row rep"><input class="ub-entry r" placeholder="替换"><button class="ub-btn" data-f="rep">替换</button><button class="ub-btn" data-f="all">全部替换</button></div></div>' +
        '<div class="ub-ed-stack"></div><div class="ub-ed-pos"></div>';
      api.hb.start.innerHTML = '<div class="ub-linked"><button class="ub-btn raised ub-ed-open" data-a="open">打开</button><button class="ub-btn raised ub-dd-arrow" data-a="recent">' + ui.ic('pan-down') + '</button></div>' +
        '<button class="ub-btn flat ub-hb-btn" data-a="new" title="新建标签页">' + ui.ic('tab-new') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="docmenu" title="文档菜单">' + ui.ic('view-more') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      const tabsEl = q('.ub-ed-tabs', body), stack = q('.ub-ed-stack', body), posEl = q('.ub-ed-pos', body), find = q('.ub-ed-find', body);
      const docs = [];
      let cur = null;

      function applyPrefs() {
        body.classList.toggle('lines', pref.lines);
        body.classList.toggle('nowrap', !pref.wrap);
        body.classList.toggle('hl', pref.hl);
        body.style.setProperty('--ed-zoom', pref.zoom);
        api.win.el.classList.toggle('ub-ed-dark', pref.scheme === 'dark' || (pref.scheme === 'auto' && S.set.dark));
        api.win.el.classList.toggle('ub-ed-light', pref.scheme === 'light');
        docs.forEach(d => paintGutter(d));
      }
      function newDoc(path) {
        let text = '', name, saved = '';
        if (path) {
          try { text = fs.read(path); } catch (e) { api.toast('无法打开“' + fs.basename(path) + '”'); return null; }
          if (/^data:|^@wallpaper:/.test(text)) { api.toast('“' + fs.basename(path) + '”不是文本文件'); return null; }
          name = fs.basename(path); saved = text;
          const ex = docs.find(d => d.path === path);
          if (ex) { select(ex); return ex; }
          api.addRecent(path);
        } else name = '未命名文档 ' + (S._untitled = (S._untitled || 0) + 1);
        const pane = h('<div class="ub-ed-pane"><div class="ub-ed-gutter"><div class="in"></div></div><textarea class="ub-ed-text" spellcheck="false" autocomplete="off"></textarea></div>');
        stack.appendChild(pane);
        const ta = q('textarea', pane);
        ta.value = text;
        const d = { path: path || null, name, saved, pane, ta, get dirty() { return ta.value !== d.saved; } };
        // 打开空的未命名文档时，若当前文档也是空的未命名文档，复用
        if (!path && cur && !cur.path && !cur.ta.value && !cur.dirty) { pane.remove(); return cur; }
        if (path && cur && !cur.path && !cur.ta.value && docs.length === 1) { const old = cur; docs.splice(docs.indexOf(old), 1); old.pane.remove(); }
        docs.push(d);
        ta.addEventListener('input', () => { paint(); paintGutter(d); });
        ta.addEventListener('scroll', () => { q('.ub-ed-gutter .in', pane).style.transform = 'translateY(' + (-ta.scrollTop) + 'px)'; paintHl(d); });
        ['keyup', 'click', 'select'].forEach(ev => ta.addEventListener(ev, () => { paintPos(); paintHl(d); }));
        ta.addEventListener('keydown', e => {
          if (e.key === 'Tab' && !e.ctrlKey) { e.preventDefault(); document.execCommand('insertText', false, '\t'); }
        });
        select(d);
        paintGutter(d);
        return d;
      }
      function select(d) {
        cur = d;
        docs.forEach(x => x.pane.classList.toggle('on', x === d));
        paint(); paintPos();
        setTimeout(() => d.ta.focus({ preventScroll: true }), 0);
      }
      function closeDoc(d) {
        const fin = () => {
          const i = docs.indexOf(d); if (i < 0) return;
          docs.splice(i, 1); d.pane.remove();
          if (!docs.length) { api.close(true); return; }
          select(docs[Math.min(i, docs.length - 1)]);
        };
        if (!d.dirty) return fin();
        askSave([d]).then(r => { if (r) fin(); });
      }
      function askSave(list) {
        return api.alert({ title: '保存更改？', body: list.length > 1 ? '打开的文档包含未保存的更改。未保存的更改将永久丢失。' : '“' + list[0].name + '”包含未保存的更改。未保存的更改将永久丢失。',
          buttons: [{ id: 'cancel', label: '取消' }, { id: 'discard', label: '放弃', style: 'destructive' }, { id: 'save', label: '保存', style: 'suggested' }] })
          .then(async id => {
            if (id === 'cancel') return false;
            if (id === 'discard') return true;
            for (const d of list) { if (!(await save(d))) return false; }
            return true;
          });
      }
      function paint() {
        if (!cur) return;
        const dir = cur.path ? fs.dirname(cur.path).replace(HOME, '~') : '草稿';
        api.setTitle((cur.dirty ? '• ' : '') + cur.name, dir);
        body.classList.toggle('multi', docs.length > 1);
        tabsEl.innerHTML = docs.length > 1 ? docs.map((d, i) => '<div class="ub-ed-tab' + (d === cur ? ' on' : '') + '" data-i="' + i + '"><span class="tt">' + (d.dirty ? '• ' : '') + esc(d.name) + '</span><button class="ub-btn flat circular x">' + ui.ic('window-close') + '</button></div>').join('') : '';
      }
      function paintPos() {
        if (!cur) return;
        const v = cur.ta.value.slice(0, cur.ta.selectionStart);
        const ln = v.split('\n').length, col = v.length - v.lastIndexOf('\n');
        posEl.textContent = '第 ' + ln + ' 行，第 ' + col + ' 列';
      }
      function paintGutter(d) {
        if (!pref.lines) return;
        const n = d.ta.value.split('\n').length;
        let s = ''; for (let i = 1; i <= n; i++) s += i + '\n';
        q('.ub-ed-gutter .in', d.pane).textContent = s;
      }
      function paintHl(d) { /* 当前行高亮：用 textarea 背景渐变定位 */
        if (!pref.hl) return;
        const lh = parseFloat(getComputedStyle(d.ta).lineHeight) || 20;
        const ln = d.ta.value.slice(0, d.ta.selectionStart).split('\n').length - 1;
        d.ta.style.setProperty('--hl-y', (ln * lh + 8 - d.ta.scrollTop) + 'px');
        d.ta.style.setProperty('--hl-h', lh + 'px');
      }
      async function save(d, as) {
        d = d || cur;
        let p = d.path;
        if (!p || as) {
          p = await NS.fileChooser(api, { mode: 'save', name: d.path ? d.name : (d.ta.value.split('\n')[0].trim().slice(0, 30).replace(/[\/\\:*?"<>|]/g, '') || '未命名文档') + (d.path ? '' : '.txt'), dir: d.path ? fs.dirname(d.path) : HOME + '/文档' });
          if (!p) return false;
        }
        try { fs.write(p, d.ta.value); } catch (e) { api.alert({ title: '无法保存文档', body: e.message }); return false; }
        d.path = p; d.name = fs.basename(p); d.saved = d.ta.value;
        api.addRecent(p);
        paint();
        return true;
      }
      async function openDlg() {
        const p = await NS.fileChooser(api, { mode: 'open', title: '打开文件', dir: cur && cur.path ? fs.dirname(cur.path) : HOME + '/文档', accept: s => !/^(image|audio|video)\//.test(s.mime) && !/^(zip|iso|deb|gz)$/.test(s.ext) });
        if (p) newDoc(p);
      }

      /* ---------- 查找 / 替换 ---------- */
      const fIn = q('input.f', find), rIn = q('input.r', find), cnt = q('.cnt', find);
      function showFind(rep) { body.classList.add('finding'); find.classList.toggle('replacing', !!rep); const s = cur.ta.value.slice(cur.ta.selectionStart, cur.ta.selectionEnd); if (s && s.indexOf('\n') < 0) fIn.value = s; fIn.focus(); fIn.select(); count(); }
      function hideFind() { body.classList.remove('finding'); cur && cur.ta.focus(); }
      function count() { const s = fIn.value; if (!s || !cur) { cnt.textContent = ''; return; } const n = cur.ta.value.split(s).length - 1; cnt.textContent = n ? n + ' 个匹配' : '无结果'; fIn.parentElement.classList.toggle('none', !n); }
      function findNext(back) {
        const s = fIn.value; if (!s || !cur) return;
        const t = cur.ta.value, ta = cur.ta;
        let i = back ? t.lastIndexOf(s, ta.selectionStart - 1) : t.indexOf(s, ta.selectionEnd);
        if (i < 0) i = back ? t.lastIndexOf(s) : t.indexOf(s);
        if (i < 0) return;
        ta.focus(); ta.setSelectionRange(i, i + s.length);
        const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
        ta.scrollTop = Math.max(0, (t.slice(0, i).split('\n').length - 3) * lh);
        paintPos();
        setTimeout(() => fIn.focus(), 0);
      }
      fIn.addEventListener('input', count);
      fIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findNext(e.shiftKey); } if (e.key === 'Escape') { e.stopPropagation(); hideFind(); } });
      rIn.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); hideFind(); } });
      find.addEventListener('click', e => {
        const b = e.target.closest('[data-f]'); if (!b) return;
        const f = b.getAttribute('data-f');
        if (f === 'next') findNext(false); else if (f === 'prev') findNext(true);
        else if (f === 'close') hideFind();
        else if (f === 'toggle') find.classList.toggle('replacing');
        else if (f === 'rep') { const ta = cur.ta; if (ta.value.slice(ta.selectionStart, ta.selectionEnd) === fIn.value && fIn.value) { ta.focus(); document.execCommand('insertText', false, rIn.value); } findNext(false); count(); }
        else if (f === 'all') { if (!fIn.value) return; const n = cur.ta.value.split(fIn.value).length - 1; cur.ta.focus(); cur.ta.select(); document.execCommand('insertText', false, cur.ta.value.split(fIn.value).join(rIn.value)); count(); api.toast('已替换 ' + n + ' 处'); }
      });

      /* ---------- 菜单 ---------- */
      function mainMenu(btn) {
        const sch = s => '<button class="ub-ed-scheme ' + s + (pref.scheme === s ? ' on' : '') + '" data-s="' + s + '" title="' + ({ auto: '跟随系统样式', light: '浅色样式', dark: '深色样式' }[s]) + '">' + ui.ic('object-select') + '</button>';
        api.menu([
          { html: '<div class="ub-ed-schemes">' + sch('auto') + sch('light') + sch('dark') + '</div>', mount: x => x.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); pref.scheme = b.getAttribute('data-s'); savePref(); applyPrefs(); qa('[data-s]', x).forEach(y => y.classList.toggle('on', y === b)); }) },
          { html: '<div class="ub-menu-zoom"><button class="ub-btn flat circular" data-z="-">' + ui.ic('zoom-out') + '</button><span class="flex"></span><span class="pct">' + Math.round(pref.zoom * 100) + '%</span><span class="flex"></span><button class="ub-btn flat circular" data-z="+">' + ui.ic('zoom-in') + '</button></div>', mount: x => x.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation(); zoom(b.getAttribute('data-z') === '+' ? .1 : -.1); q('.pct', x).textContent = Math.round(pref.zoom * 100) + '%'; }) },
          { sep: true },
          { label: '新建窗口', accel: 'Shift+Ctrl+N', action: () => api.launch('text-editor', { fresh: true }) },
          { sep: true },
          { label: '保存', accel: 'Ctrl+S', action: () => save() },
          { label: '另存为…', accel: 'Shift+Ctrl+S', action: () => save(cur, true) },
          { label: '全部保存', action: async () => { for (const d of docs) if (d.dirty) { if (!(await save(d))) break; } } },
          { label: '打印…', accel: 'Ctrl+P', action: () => api.toast('没有可用的打印机') },
          { sep: true },
          { label: '首选项', accel: 'Ctrl+,', action: prefs },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Ctrl+N  新建标签页\nCtrl+O  打开\nCtrl+S  保存\nShift+Ctrl+S  另存为\nCtrl+W  关闭文档\nCtrl+F  查找\nCtrl+H  查找并替换\nCtrl++ / Ctrl+-  放大 / 缩小' }) },
          { label: '帮助', accel: 'F1', action: () => api.launch('help', { page: 'editor' }) },
          { label: '关于 文本编辑器', action: () => api.alert({ title: '文本编辑器', body: '46.3（BiliBiliOS 复刻）\n一个简单的 GNOME 文本编辑器。\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], { anchor: btn, side: 'bottom', align: 'end', gap: 4 }, { cls: 'ub-ed-menu' });
      }
      function docMenu(btn) {
        api.menu([
          { label: '显示行号', checked: pref.lines, action: () => { pref.lines = !pref.lines; savePref(); applyPrefs(); } },
          { label: '自动换行', checked: pref.wrap, action: () => { pref.wrap = !pref.wrap; savePref(); applyPrefs(); } },
          { label: '高亮当前行', checked: pref.hl, action: () => { pref.hl = !pref.hl; savePref(); applyPrefs(); cur && paintHl(cur); } },
          { sep: true },
          { label: '查找…', accel: 'Ctrl+F', action: () => showFind(false) },
          { label: '查找并替换…', accel: 'Ctrl+H', action: () => showFind(true) },
          { label: '跳转到行…', accel: 'Ctrl+I', action: gotoLine },
          { sep: true },
          { label: '全选', accel: 'Ctrl+A', action: () => { cur.ta.focus(); cur.ta.select(); } },
          { label: '在文件中显示', disabled: !cur.path, action: () => api.launch('files', { path: fs.dirname(cur.path), select: cur.path }) },
          { label: '属性', action: () => api.alert({ title: '属性', body: '名称：' + cur.name + '\n位置：' + (cur.path ? fs.dirname(cur.path) : '草稿') + '\n行数：' + cur.ta.value.split('\n').length + '\n字数：' + cur.ta.value.replace(/\s/g, '').length + '\n字符：' + cur.ta.value.length + '\n编码：UTF-8　换行：Unix/Linux' }) }
        ], { anchor: btn, side: 'bottom', align: 'end', gap: 4 });
      }
      function prefs() {
        api.alert({ title: '首选项', html: '<div class="ub-list" style="text-align:left;margin-top:14px">' +
          '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">显示行号</div></div>' + ui.switchHtml(pref.lines, 'data-p="lines"') + '</div>' +
          '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">自动换行</div></div>' + ui.switchHtml(pref.wrap, 'data-p="wrap"') + '</div>' +
          '<div class="ub-row"><div class="ub-row-text"><div class="ub-row-title">高亮当前行</div></div>' + ui.switchHtml(pref.hl, 'data-p="hl"') + '</div></div>',
          buttons: [{ id: 'ok', label: '关闭', style: 'suggested' }],
          extra: dlg => qa('.ub-switch', dlg).forEach(sw => ui.bindSwitch(sw, on => { pref[sw.getAttribute('data-p')] = on; savePref(); applyPrefs(); }))
        });
      }
      function gotoLine() {
        api.prompt({ title: '跳转到行', placeholder: '行号', value: '', okLabel: '跳转' }).then(v => {
          const n = parseInt(v, 10); if (!n || !cur) return;
          const lines = cur.ta.value.split('\n');
          const idx = lines.slice(0, Math.min(n, lines.length) - 1).reduce((a, l) => a + l.length + 1, 0);
          cur.ta.focus(); cur.ta.setSelectionRange(idx, idx); paintPos();
        });
      }
      function zoom(dz) { pref.zoom = Math.max(.6, Math.min(2.4, +(pref.zoom + dz).toFixed(2))); savePref(); applyPrefs(); }
      function recentMenu(btn) {
        const rec = (S.set.recent || []).filter(p => { const s = fs.stat(p); return s && NS.appForFile(s) === 'text-editor'; }).slice(0, 8);
        api.menu(rec.length ? rec.map(p => ({ label: fs.basename(p) + '　' + fs.dirname(p).replace(HOME, '~'), action: () => newDoc(p) })).concat([{ sep: true }, { label: '打开…', accel: 'Ctrl+O', action: openDlg }]) : [{ label: '没有最近的文档', disabled: true }, { sep: true }, { label: '打开…', accel: 'Ctrl+O', action: openDlg }],
          { anchor: btn, side: 'bottom', align: 'start', gap: 4 });
      }
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'open') openDlg(); else if (a === 'recent') recentMenu(b); else if (a === 'new') newDoc(); else if (a === 'menu') mainMenu(b); else if (a === 'docmenu') docMenu(b);
      });
      tabsEl.addEventListener('click', e => {
        const t = e.target.closest('.ub-ed-tab'); if (!t) return;
        const d = docs[+t.getAttribute('data-i')];
        if (e.target.closest('.x')) closeDoc(d); else select(d);
      });
      tabsEl.addEventListener('auxclick', e => { const t = e.target.closest('.ub-ed-tab'); if (t && e.button === 1) closeDoc(docs[+t.getAttribute('data-i')]); });
      body.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (!e.ctrlKey) { if (k === 'escape' && body.classList.contains('finding')) hideFind(); return; }
        if (k === 's') { e.preventDefault(); save(cur, e.shiftKey); }
        else if (k === 'o') { e.preventDefault(); openDlg(); }
        else if (k === 'n' && e.shiftKey) { e.preventDefault(); api.launch('text-editor', { fresh: true }); }
        else if (k === 'n' || k === 't') { e.preventDefault(); newDoc(); }
        else if (k === 'w') { e.preventDefault(); closeDoc(cur); }
        else if (k === 'f') { e.preventDefault(); showFind(false); }
        else if (k === 'h') { e.preventDefault(); showFind(true); }
        else if (k === 'i') { e.preventDefault(); gotoLine(); }
        else if (k === '+' || k === '=') { e.preventDefault(); zoom(.1); }
        else if (k === '-') { e.preventDefault(); zoom(-.1); }
        else if (k === '0') { e.preventDefault(); pref.zoom = 1; savePref(); applyPrefs(); }
        else if (k === ',') { e.preventDefault(); prefs(); }
      });
      api.onClose(() => {
        const dirty = docs.filter(d => d.dirty);
        if (!dirty.length) return true;
        askSave(dirty).then(ok => { if (ok) { docs.forEach(d => { d.saved = d.ta.value; }); api.win.close(true); } });
        return false;
      });
      api.on('set:dark', applyPrefs);
      api.win.reopen = o => { if (o && o.path) newDoc(o.path); };
      api.win.on('focus', () => { if (cur) setTimeout(() => cur.ta.focus({ preventScroll: true }), 0); });
      applyPrefs();
      if (!newDoc(opts.path)) newDoc();
    }
  });
  NS.apps['text-editor'].tabbed = true;
})();
