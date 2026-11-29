/* ===========================================================
   ChromeOS · apps/editor.js —— 文本（Text）：新建/打开/保存/另存为、自动换行、字号、查找、状态栏、未保存提示
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.defineApp({
    id: 'editor', name: '文本', w: 760, h: 540, minW: 420, minH: 300, keywords: ['text', 'editor', '记事本', 'wenben', 'txt'],
    reuse(win, opts) { if (opts.path && win.api && win.api.openPath) win.api.openPath(opts.path); },
    render(body, api) {
      const S = api.S, fs = S.fs;
      let path = null, dirty = false, wrap = true, size = 15;
      body.classList.add('cr-editor');
      body.innerHTML = '<div class="ed-bar"><button class="cr-ib" data-a="new" title="新建">' + ic('note_add') + '</button><button class="cr-ib" data-a="open" title="打开">' + ic('folder_open') + '</button>' +
        '<button class="cr-ib" data-a="save" title="保存 (Ctrl+S)">' + ic('save') + '</button><button class="cr-btn text sm" data-a="saveas">另存为</button><i></i>' +
        '<button class="cr-ib" data-a="find" title="查找 (Ctrl+F)">' + ic('search') + '</button><button class="cr-ib on" data-a="wrap" title="自动换行">' + ic('text_fields') + '</button>' +
        '<button class="cr-ib" data-a="smaller" title="缩小字号">' + ic('zoom_out') + '</button><button class="cr-ib" data-a="bigger" title="放大字号">' + ic('zoom_in') + '</button></div>' +
        '<div class="ed-find" style="display:none"><input class="cr-input" placeholder="查找"><button class="cr-btn tonal sm" data-a="next">下一个</button><button class="cr-ib" data-a="fx" title="关闭">' + ic('close') + '</button></div>' +
        '<textarea class="ed-ta" spellcheck="false" placeholder="在此输入文字…"></textarea><div class="ed-st"><span class="pos">行 1，列 1</span><span class="sp"></span><span class="cnt">0 个字符</span></div>';
      const ta = q('.ed-ta', body), pos = q('.pos', body), cnt = q('.cnt', body), find = q('.ed-find', body);
      const name = () => path ? fs.basename(path) : '未命名.txt';
      const title = () => api.setTitle((dirty ? '● ' : '') + name() + ' - 文本');
      function stat() {
        const v = ta.value.slice(0, ta.selectionStart), ln = v.split('\n').length;
        pos.textContent = '行 ' + ln + '，列 ' + (v.length - v.lastIndexOf('\n'));
        cnt.textContent = ta.value.length + ' 个字符';
      }
      function load(p) { try { ta.value = String(fs.read(p)); path = p; dirty = false; title(); stat(); } catch (e) { NS.ui.alert('无法打开', '文件无法读取。'); } }
      api.openPath = p => confirmDiscard().then(ok => { if (ok) load(p); });
      function confirmDiscard() { if (!dirty) return Promise.resolve(true); return NS.ui.confirm('放弃未保存的更改？', '“' + name() + '”有尚未保存的更改。', '放弃'); }
      async function saveAs() {
        const p = await NS.ui.chooser(S, { mode: 'save', name: name(), start: path ? fs.dirname(path) : S.paths.docs });
        if (!p) return false; fs.write(p, ta.value, { mime: 'text/plain' }); path = p; dirty = false; title(); S.toast('已保存', { icon: 'check' }); return true;
      }
      async function save() { if (!path) return saveAs(); fs.write(path, ta.value, { mime: fs.stat(path).mime || 'text/plain' }); dirty = false; title(); S.toast('已保存', { icon: 'check' }); return true; }
      async function open() { if (!await confirmDiscard()) return; const p = await NS.ui.chooser(S, { mode: 'open', start: S.paths.docs }); if (p) load(p); }
      function findNext() { const t = q('input', find).value; if (!t) return; let i = ta.value.indexOf(t, ta.selectionEnd); if (i < 0) i = ta.value.indexOf(t); if (i < 0) { S.toast('找不到“' + t + '”'); return; } ta.focus(); ta.setSelectionRange(i, i + t.length); }
      function setSize(n) { size = Math.max(10, Math.min(40, n)); ta.style.fontSize = size + 'px'; }
      body.addEventListener('click', async e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a');
        if (a === 'new') { if (await confirmDiscard()) { ta.value = ''; path = null; dirty = false; title(); stat(); } }
        else if (a === 'open') open(); else if (a === 'save') save(); else if (a === 'saveas') saveAs();
        else if (a === 'find') { find.style.display = ''; q('input', find).focus(); }
        else if (a === 'fx') find.style.display = 'none'; else if (a === 'next') findNext();
        else if (a === 'wrap') { wrap = !wrap; ta.style.whiteSpace = wrap ? 'pre-wrap' : 'pre'; ta.wrap = wrap ? 'soft' : 'off'; b.classList.toggle('on', wrap); }
        else if (a === 'bigger') setSize(size + 2); else if (a === 'smaller') setSize(size - 2);
      });
      q('input', find).addEventListener('keydown', e => { if (e.key === 'Enter') findNext(); if (e.key === 'Escape') find.style.display = 'none'; });
      ta.addEventListener('input', () => { if (!dirty) { dirty = true; title(); } stat(); });
      ['keyup', 'click', 'select'].forEach(ev => ta.addEventListener(ev, stat));
      ta.addEventListener('keydown', e => {
        if (e.ctrlKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); save(); }
        else if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); find.style.display = ''; q('input', find).focus(); }
        else if (e.ctrlKey && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); open(); }
        else if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '    '); }
      });
      api.guard(() => { if (!dirty) return; NS.ui.dialog({ title: '要保存更改吗？', body: '“' + name() + '”有尚未保存的更改。', buttons: [{ label: '取消', kind: 'text', value: 'c' }, { label: '不保存', kind: 'text', value: 'n' }, { label: '保存', kind: 'primary', value: 's' }] }).promise.then(async v => {
        if (v === 'n') { dirty = false; api.close(); } else if (v === 's') { if (await save()) api.close(); }
      }); return false; });
      if (api.opts.path) load(api.opts.path); else title();
      setTimeout(() => ta.focus(), 50);
    }
  });
})();
