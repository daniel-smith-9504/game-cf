/* Win11 · 记事本：标签页之外的完整单文档编辑器（打开/保存/另存为/查找替换/自动换行/缩放/状态栏） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;

  NS.defineApp({
    id: 'notepad', name: '记事本', icon: 'notepad', w: 760, h: 520, minW: 360, minH: 240, py: 'J', keywords: 'notepad txt 文本 记事本',
    title: a => (a.path ? a.path.split('\\').pop() : '无标题') + ' - 记事本',
    render(body, api) {
      const sys = api.sys, fs = sys.fs, st = api.store;
      let path = null, dirty = false, zoom = 100, wrap = st.get('wrap', true), bar = st.get('bar', true), findOpen = false;
      body.innerHTML = '<div class="np"><div class="np-mb" data-wm-drag><button data-m="file">文件</button><button data-m="edit">编辑</button><button data-m="view">查看</button></div>' +
        '<div class="np-find" style="display:none"><input class="w11-input" data-f placeholder="查找"><input class="w11-input" data-r placeholder="替换为"><button class="w11-btn small" data-a="next">查找下一个</button><button class="w11-btn small" data-a="rep">替换</button><button class="w11-btn small" data-a="all">全部替换</button><button class="w11-ib" data-a="close">' + NS.gl('close', 12) + '</button></div>' +
        '<textarea class="np-ta" spellcheck="false"></textarea><div class="np-st"></div></div>';
      const ta = body.querySelector('.np-ta'), stEl = body.querySelector('.np-st'), fnd = body.querySelector('.np-find');
      const name = () => (path ? path.split('\\').pop() : '无标题');
      const title = () => api.setTitle((dirty ? '*' : '') + name() + ' - 记事本');
      function status() {
        const v = ta.value.slice(0, ta.selectionStart), ln = v.split('\n').length, col = v.length - v.lastIndexOf('\n');
        stEl.style.display = bar ? '' : 'none';
        stEl.innerHTML = '<span>第 ' + ln + ' 行，第 ' + col + ' 列</span><span>' + ta.value.length + ' 个字符</span><span>' + zoom + '%</span><span>Windows (CRLF)</span><span>UTF-8</span>';
      }
      function style() { ta.style.whiteSpace = wrap ? 'pre-wrap' : 'pre'; ta.style.overflowX = wrap ? 'hidden' : 'auto'; ta.style.fontSize = (14 * zoom / 100) + 'px'; status(); }
      function load(p) { try { ta.value = String(fs.read(p)).replace(/\r\n/g, '\n'); path = p; dirty = false; title(); style(); } catch (e) { api.msgbox({ title: '记事本', icon: 'error', text: '无法打开文件：' + p }); } }
      async function save(as) {
        let p = path;
        if (!p || as) { p = await api.fileDialog({ mode: 'save', title: '另存为', name: path ? name() : '无标题.txt', filters: [{ name: '文本文档 (*.txt)', ext: ['txt'] }, { name: '所有文件 (*.*)', ext: [] }], dir: path ? fs.dirname(path) : sys.F.P.docs }); if (!p) return false; if (!/\.[^\\.]+$/.test(p)) p += '.txt'; }
        try { fs.write(p, ta.value.replace(/\n/g, '\r\n')); path = p; dirty = false; title(); sys.addRecentFile(p); return true; } catch (e) { api.msgbox({ title: '记事本', icon: 'error', text: '保存失败：' + e.message }); return false; }
      }
      async function guard() {
        if (!dirty) return true;
        const r = await api.msgbox({ title: '记事本', icon: 'warn', inst: '你要将更改保存到 ' + name() + ' 吗？', buttons: ['保存', '不保存', '取消'] });
        if (r === '保存') return save(); return r === '不保存';
      }
      async function open() { if (!await guard()) return; const p = await api.fileDialog({ mode: 'open', title: '打开', filters: [{ name: '文本文档 (*.txt)', ext: ['txt', 'md', 'log', 'ini', 'json', 'js', 'css', 'html', 'csv'] }, { name: '所有文件 (*.*)', ext: [] }] }); if (p) load(p); }
      async function newDoc() { if (!await guard()) return; ta.value = ''; path = null; dirty = false; title(); status(); }
      function find(fromSel) {
        const f = fnd.querySelector('[data-f]').value; if (!f) return false;
        const i = ta.value.toLowerCase().indexOf(f.toLowerCase(), fromSel ? ta.selectionEnd : 0); const j = i < 0 ? ta.value.toLowerCase().indexOf(f.toLowerCase()) : i;
        if (j < 0) { api.msgbox({ title: '记事本', icon: 'info', text: '找不到“' + f + '”' }); return false; }
        ta.focus(); ta.setSelectionRange(j, j + f.length); return true;
      }
      function showFind() { findOpen = true; fnd.style.display = ''; const s = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (s) fnd.querySelector('[data-f]').value = s; fnd.querySelector('[data-f]').focus(); }
      const ins = t => { ta.focus(); document.execCommand('insertText', false, t); };
      const menus = {
        file: () => [{ label: '新建', key: 'Ctrl+N', action: newDoc }, { label: '新窗口', key: 'Ctrl+Shift+N', action: () => sys.launch('notepad', {}) }, { label: '打开...', key: 'Ctrl+O', action: open }, { label: '保存', key: 'Ctrl+S', action: () => save() }, { label: '另存为...', key: 'Ctrl+Shift+S', action: () => save(true) }, '-', { label: '退出', action: () => api.win.close() }],
        edit: () => [{ label: '撤消', key: 'Ctrl+Z', action: () => { ta.focus(); document.execCommand('undo'); } }, '-', { label: '剪切', key: 'Ctrl+X', action: () => { ta.focus(); document.execCommand('cut'); } }, { label: '复制', key: 'Ctrl+C', action: () => { ta.focus(); document.execCommand('copy'); } },
          { label: '粘贴', key: 'Ctrl+V', action: async () => { try { ins(await navigator.clipboard.readText()); } catch (e) { ta.focus(); document.execCommand('paste'); } } }, { label: '删除', key: 'Del', action: () => { ta.focus(); document.execCommand('delete'); } }, '-',
          { label: '查找/替换', key: 'Ctrl+F', action: showFind }, { label: '全选', key: 'Ctrl+A', action: () => { ta.focus(); ta.select(); } }, { label: '时间/日期', key: 'F5', action: () => ins(new Date().toLocaleString('zh-CN')) }],
        view: () => [{ label: '放大', key: 'Ctrl+加号', action: () => { zoom = Math.min(500, zoom + 10); style(); } }, { label: '缩小', key: 'Ctrl+减号', action: () => { zoom = Math.max(50, zoom - 10); style(); } }, { label: '恢复默认缩放', action: () => { zoom = 100; style(); } }, '-',
          { label: '状态栏', checked: bar, action: () => { bar = !bar; st.set('bar', bar); style(); } }, { label: '自动换行', checked: wrap, action: () => { wrap = !wrap; st.set('wrap', wrap); style(); } }]
      };
      body.querySelector('.np-mb').onclick = e => { const b = e.target.closest('[data-m]'); if (b) api.ui.menu(menus[b.dataset.m](), { anchor: b }, { classic: true }); };
      fnd.onclick = e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'close') { fnd.style.display = 'none'; ta.focus(); } else if (a.dataset.a === 'next') find(true);
        else if (a.dataset.a === 'rep') { const f = fnd.querySelector('[data-f]').value; if (ta.value.slice(ta.selectionStart, ta.selectionEnd).toLowerCase() === f.toLowerCase() && f) ins(fnd.querySelector('[data-r]').value); find(true); }
        else if (a.dataset.a === 'all') { const f = fnd.querySelector('[data-f]').value; if (f) { const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); ta.select(); ins(ta.value.replace(re, fnd.querySelector('[data-r]').value)); } }
      };
      fnd.onkeydown = e => { if (e.key === 'Enter') find(true); if (e.key === 'Escape') { fnd.style.display = 'none'; ta.focus(); } };
      ta.addEventListener('input', () => { if (!dirty) { dirty = true; title(); } status(); });
      ['keyup', 'click', 'select'].forEach(t => ta.addEventListener(t, status));
      ta.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoom = Math.max(50, Math.min(500, zoom + (e.deltaY < 0 ? 10 : -10))); style(); } }, { passive: false });
      ta.addEventListener('keydown', e => {
        if (e.defaultPrevented) return;        // 系统快捷键（Alt+Tab、Win+Tab……）已处理
        const k = e.key.toLowerCase();
        if (e.ctrlKey && k === 's') { e.preventDefault(); save(e.shiftKey); } else if (e.ctrlKey && k === 'o') { e.preventDefault(); open(); } else if (e.ctrlKey && k === 'n') { e.preventDefault(); e.shiftKey ? sys.launch('notepad', {}) : newDoc(); }
        else if (e.ctrlKey && k === 'f') { e.preventDefault(); showFind(); } else if (e.key === 'F5') { e.preventDefault(); ins(new Date().toLocaleString('zh-CN')); } else if (e.key === 'Tab') { e.preventDefault(); ins('\t'); }
        else if (e.ctrlKey && (k === '=' || k === '+')) { e.preventDefault(); zoom = Math.min(500, zoom + 10); style(); } else if (e.ctrlKey && k === '-') { e.preventDefault(); zoom = Math.max(50, zoom - 10); style(); }
      });
      api.win.opts.onClose = () => { if (!dirty) return true; guard().then(ok => { if (ok) { dirty = false; api.win.close(true); } }); return false; };
      style(); if (api.args.path) load(api.args.path); else title();
      setTimeout(() => ta.focus(), 50);
    }
  });
})();
