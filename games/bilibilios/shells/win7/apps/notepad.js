/* ===========================================================
   Win7 · 记事本
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc, pad } = OSSim.u;

  function render(body, api) {
    const { sys, win, fs, ui } = api;
    const F = sys.F;
    const st = sys.store;
    let path = api.args.path || null, saved = '', wrap = st.get('np.wrap', false), status = st.get('np.status', false);
    let font = st.get('np.font', { family: 'SimSun', size: 14, bold: false, italic: false });
    let lastFind = { text: '', cs: false, down: true };

    body.innerHTML = '<div class="np"><div class="np-mb"></div><textarea class="np-ta" spellcheck="false" wrap="off"></textarea><div class="np-sb"><span class="np-pos">第 1 行，第 1 列</span></div></div>';
    const ta = body.querySelector('.np-ta'), sb = body.querySelector('.np-sb'), pos = body.querySelector('.np-pos');
    const name = () => path ? F.stripExt(fs.basename(path)) : '无标题';
    const title = () => win.setTitle(name() + ' - 记事本');
    const dirty = () => ta.value !== saved;
    function applyFmt() {
      ta.setAttribute('wrap', wrap ? 'soft' : 'off');
      ta.style.whiteSpace = wrap ? 'pre-wrap' : 'pre';
      ta.style.overflowX = wrap ? 'hidden' : 'auto';
      ta.style.fontFamily = '"' + font.family + '", "SimSun", "宋体", "NSimSun", "Songti SC", monospace';
      ta.style.fontSize = font.size + 'px'; ta.style.fontWeight = font.bold ? '700' : '400'; ta.style.fontStyle = font.italic ? 'italic' : 'normal';
      sb.style.display = status && !wrap ? '' : 'none';
    }
    function load(p) {
      try { const d = fs.read(p); ta.value = /^data:/.test(d) ? '' : d.replace(/\r\n/g, '\n'); path = fs.norm(p); saved = ta.value; title(); sys.addRecentFile('notepad', path); }
      catch (e) { api.msg({ icon: 'error', text: '找不到文件 ' + p + '。' }); }
      ta.setSelectionRange(0, 0); ta.scrollTop = 0; updPos();
    }
    function write(p) {
      try { fs.write(p, ta.value.replace(/\n/g, '\r\n')); path = fs.norm(p); saved = ta.value; title(); sys.addRecentFile('notepad', path); return true; }
      catch (e) { api.msg({ icon: 'error', text: '无法保存文件：' + e.message }); return false; }
    }
    function save() { if (path) return Promise.resolve(write(path)); return saveAs(); }
    function saveAs() {
      return ui.fileDialog({ mode: 'save', title: '另存为', owner: win, dir: path ? fs.dirname(path) : F.P.docs, name: path ? fs.basename(path) : '*.txt', filters: [{ name: '文本文档(*.txt)', ext: ['txt'] }, { name: '所有文件', ext: [] }] })
        .then(p => p ? write(p) : false);
    }
    function confirmDiscard() {
      if (!dirty()) return Promise.resolve(true);
      return api.msg({ title: '记事本', text: '是否将更改保存到 ' + (path || '无标题') + '?', buttons: ['保存(S)', '不保存(N)', '取消'] })
        .then(r => r === '保存(S)' ? save() : r === '不保存(N)');
    }
    win.opts.onClose = () => { if (!dirty()) return true; confirmDiscard().then(ok => { if (ok) win.close(true); }); return false; };
    function newDoc() { confirmDiscard().then(ok => { if (!ok) return; path = null; ta.value = ''; saved = ''; title(); updPos(); }); }
    function open() {
      confirmDiscard().then(ok => {
        if (!ok) return;
        ui.fileDialog({ mode: 'open', title: '打开', owner: win, dir: path ? fs.dirname(path) : F.P.docs, filters: [{ name: '文本文档(*.txt)', ext: ['txt'] }, { name: '所有文件 (*.*)', ext: [] }] }).then(p => { if (p) load(p); });
      });
    }
    function updPos() {
      const v = ta.value.slice(0, ta.selectionStart);
      pos.textContent = '第 ' + v.split('\n').length + ' 行，第 ' + (v.length - v.lastIndexOf('\n')) + ' 列';
    }
    ['keyup', 'click', 'input', 'select'].forEach(t => ta.addEventListener(t, updPos));

    async function copy(cut) {
      const s = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (!s) return;
      sys.textClip = s;
      try { await navigator.clipboard.writeText(s); } catch (e) {}
      if (cut) { ta.focus(); document.execCommand('delete'); }
    }
    async function paste() {
      let t = sys.textClip || '';
      try { const r = await navigator.clipboard.readText(); if (r) t = r; } catch (e) {}
      ta.focus(); if (t) document.execCommand('insertText', false, t);
    }
    function insertDate() { const d = new Date(); ta.focus(); document.execCommand('insertText', false, d.getHours() + ':' + pad(d.getMinutes()) + ' ' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate()); }
    function scrollToSel() {
      const lines = ta.value.slice(0, ta.selectionStart).split('\n').length, lh = font.size * 1.25, y = (lines - 1) * lh;
      if (y < ta.scrollTop || y > ta.scrollTop + ta.clientHeight - lh) ta.scrollTop = Math.max(0, y - ta.clientHeight / 2);
    }
    function findNext(o) {
      o = o || lastFind; if (!o.text) { findDlg(false); return false; }
      const hay = o.cs ? ta.value : ta.value.toLowerCase(), needle = o.cs ? o.text : o.text.toLowerCase();
      const i = o.down ? hay.indexOf(needle, ta.selectionEnd) : hay.lastIndexOf(needle, Math.max(0, ta.selectionStart - 1));
      if (i < 0) { api.msg({ icon: 'info', title: '记事本', text: '找不到“' + o.text + '”' }); return false; }
      ta.focus(); ta.setSelectionRange(i, i + o.text.length); scrollToSel(); updPos(); return true;
    }
    let findWin = null;
    function findDlg(replace) {
      if (findWin) { findWin.close(true); findWin = null; }
      ui.dialog({
        title: replace ? '替换' : '查找', owner: win, w: replace ? 410 : 400,
        render(b, w, done) {
          findWin = w;
          const id = w.id;
          b.innerHTML = '<div class="w7-dlg w7ui np-find"><div class="np-fg">' +
            '<label>查找内容(N):</label><input type="text" class="f-t"><button class="f-n default">查找下一个(F)</button>' +
            (replace ? '<label>替换为(P):</label><input type="text" class="f-r"><button class="f-1">替换(R)</button><span></span><span></span><button class="f-a">全部替换(A)</button>' : '') +
            '<span class="np-fo"><input type="checkbox" class="f-cs" id="cs' + id + '"><label for="cs' + id + '">区分大小写(C)</label></span>' +
            (replace ? '<span></span>' : '<fieldset class="np-dir"><legend>方向</legend><input type="radio" name="d' + id + '" id="u' + id + '"><label for="u' + id + '">向上(U)</label> <input type="radio" name="d' + id + '" id="dn' + id + '" checked><label for="dn' + id + '">向下(D)</label></fieldset>') +
            '<button class="f-x">取消</button></div></div>';
          const g = s => b.querySelector(s);
          g('.f-t').value = lastFind.text || ta.value.slice(ta.selectionStart, ta.selectionEnd);
          const opt = () => ({ text: g('.f-t').value, cs: g('.f-cs').checked, down: replace ? true : !g('#u' + id).checked });
          g('.f-n').onclick = () => { lastFind = opt(); findNext(); };
          g('.f-x').onclick = () => done(null);
          if (replace) {
            g('.f-1').onclick = () => {
              lastFind = opt();
              const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
              if (sel && (lastFind.cs ? sel === lastFind.text : sel.toLowerCase() === lastFind.text.toLowerCase())) { ta.focus(); document.execCommand('insertText', false, g('.f-r').value); }
              findNext();
            };
            g('.f-a').onclick = () => {
              lastFind = opt(); if (!lastFind.text) return;
              const re = new RegExp(lastFind.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), lastFind.cs ? 'g' : 'gi');
              ta.focus(); ta.select(); document.execCommand('insertText', false, ta.value.replace(re, g('.f-r').value));
            };
          }
          g('.f-t').addEventListener('keydown', e => { if (e.key === 'Enter') g('.f-n').click(); if (e.key === 'Escape') done(null); });
          setTimeout(() => { g('.f-t').focus(); g('.f-t').select(); }, 30);
        }
      }).then(() => { findWin = null; });
    }
    function gotoDlg() {
      ui.dialog({
        title: '转到指定行', owner: win, w: 280,
        render(b, w, done) {
          const lines = ta.value.split('\n').length;
          b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:6px;padding:14px 16px"><label>行号(L):</label><input type="text" class="g-n" style="width:100%"></div><div class="w7-dlg-btns"><button class="default g-ok">转到</button><button class="g-no">取消</button></div></div>';
          const inp = b.querySelector('.g-n'); inp.value = ta.value.slice(0, ta.selectionStart).split('\n').length;
          const ok = () => {
            const n = parseInt(inp.value, 10);
            if (!(n >= 1 && n <= lines)) { api.msg({ title: '记事本 - 跳行', icon: 'warn', text: '行数超过了总行数' }); return; }
            const idx = ta.value.split('\n').slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0);
            done(true); ta.focus(); ta.setSelectionRange(idx, idx); scrollToSel(); updPos();
          };
          b.querySelector('.g-ok').onclick = ok; b.querySelector('.g-no').onclick = () => done(null);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
          setTimeout(() => { inp.focus(); inp.select(); }, 30);
        }
      });
    }
    function fontDlg() {
      const fams = ['SimSun', 'NSimSun', 'Microsoft YaHei', 'SimHei', 'KaiTi', 'FangSong', 'Consolas', 'Lucida Console', 'Courier New', 'Segoe UI', 'Arial', 'Times New Roman'];
      const names = { SimSun: '宋体', NSimSun: '新宋体', 'Microsoft YaHei': '微软雅黑', SimHei: '黑体', KaiTi: '楷体', FangSong: '仿宋' };
      const sizes = [[12, '小五'], [14, '五号'], [16, '小四'], [18, '四号'], [20, '小三'], [22, '三号'], [24, '小二'], [29, '二号'], [32, '小一'], [35, '一号'], [10, '10'], [11, '11'], [13, '13'], [15, '15'], [17, '17'], [21, '21'], [26, '26'], [28, '28'], [36, '36'], [48, '48'], [72, '72']];
      const f = Object.assign({}, font);
      ui.dialog({
        title: '字体', owner: win, w: 460,
        render(b, w, done) {
          b.innerHTML = '<div class="w7-dlg w7ui"><div class="np-font">' +
            '<div><label>字体(F):</label><select class="ff" size="7">' + fams.map(x => '<option value="' + esc(x) + '">' + esc(names[x] || x) + '</option>').join('') + '</select></div>' +
            '<div><label>字形(Y):</label><select class="fy" size="7"><option value="0">常规</option><option value="1">倾斜</option><option value="2">粗体</option><option value="3">粗偏斜体</option></select></div>' +
            '<div><label>大小(S):</label><select class="fs" size="7">' + sizes.map((s, i) => '<option value="' + i + '">' + s[1] + '</option>').join('') + '</select></div>' +
            '<fieldset class="fsmp"><legend>示例</legend><div class="smp">微软中文软件 AaBbYyZz</div></fieldset></div>' +
            '<div class="w7-dlg-btns"><button class="default f-ok">确定</button><button class="f-no">取消</button></div></div>';
          const g = s => b.querySelector(s);
          g('.ff').value = f.family; g('.fy').value = String((f.italic ? 1 : 0) + (f.bold ? 2 : 0));
          g('.fs').value = String(Math.max(0, sizes.findIndex(s => s[0] === f.size)));
          const upd = () => { const smp = g('.smp'); smp.style.fontFamily = '"' + f.family + '"'; smp.style.fontSize = f.size + 'px'; smp.style.fontWeight = f.bold ? 700 : 400; smp.style.fontStyle = f.italic ? 'italic' : 'normal'; };
          g('.ff').onchange = e => { f.family = e.target.value; upd(); };
          g('.fy').onchange = e => { const v = +e.target.value; f.italic = !!(v & 1); f.bold = !!(v & 2); upd(); };
          g('.fs').onchange = e => { f.size = sizes[+e.target.value][0]; upd(); };
          upd();
          g('.f-ok').onclick = () => { font = f; st.set('np.font', font); applyFmt(); done(true); };
          g('.f-no').onclick = () => done(null);
        }
      });
    }
    const noPrinter = () => api.msg({ title: '打印', icon: 'warn', text: '未安装打印机。\n\n若要安装打印机，请打开「设备和打印机」。' });

    api.menubar([
      { label: '文件(F)', items: () => [
        { label: '新建(N)', key: 'Ctrl+N', action: newDoc },
        { label: '打开(O)...', key: 'Ctrl+O', action: open },
        { label: '保存(S)', key: 'Ctrl+S', action: save },
        { label: '另存为(A)...', action: saveAs },
        '-',
        { label: '页面设置(U)...', action: () => api.msg({ title: '页面设置', icon: 'info', text: '纸张: A4\n方向: 纵向\n页边距: 左 20 右 20 上 25 下 25（毫米）' }) },
        { label: '打印(P)...', key: 'Ctrl+P', action: noPrinter },
        '-',
        { label: '退出(X)', action: () => win.close() }
      ] },
      { label: '编辑(E)', items: () => {
        const hasSel = ta.selectionEnd > ta.selectionStart;
        return [
          { label: '撤消(U)', key: 'Ctrl+Z', action: () => { ta.focus(); document.execCommand('undo'); } },
          '-',
          { label: '剪切(T)', key: 'Ctrl+X', disabled: !hasSel, action: () => copy(true) },
          { label: '复制(C)', key: 'Ctrl+C', disabled: !hasSel, action: () => copy(false) },
          { label: '粘贴(P)', key: 'Ctrl+V', action: paste },
          { label: '删除(L)', key: 'Del', disabled: !hasSel, action: () => { ta.focus(); document.execCommand('delete'); } },
          '-',
          { label: '查找(F)...', key: 'Ctrl+F', disabled: !ta.value, action: () => findDlg(false) },
          { label: '查找下一个(N)', key: 'F3', disabled: !ta.value, action: () => findNext() },
          { label: '替换(R)...', key: 'Ctrl+H', action: () => findDlg(true) },
          { label: '转到(G)...', key: 'Ctrl+G', disabled: wrap, action: gotoDlg },
          '-',
          { label: '全选(A)', key: 'Ctrl+A', action: () => { ta.focus(); ta.select(); } },
          { label: '时间/日期(D)', key: 'F5', action: insertDate }
        ];
      } },
      { label: '格式(O)', items: () => [
        { label: '自动换行(W)', checked: wrap, action: () => { wrap = !wrap; st.set('np.wrap', wrap); applyFmt(); } },
        { label: '字体(F)...', action: fontDlg }
      ] },
      { label: '查看(V)', items: () => [{ label: '状态栏(S)', checked: status && !wrap, disabled: wrap, action: () => { status = !status; st.set('np.status', status); applyFmt(); } }] },
      { label: '帮助(H)', items: () => [
        { label: '查看帮助(H)', action: () => sys.launch('help', { topic: 'notepad' }) },
        '-',
        { label: '关于记事本(A)', action: () => sys.launch('winver', { app: '记事本', owner: win }) }
      ] }
    ], body.querySelector('.np-mb'));

    ta.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (e.ctrlKey && k === 's') { e.preventDefault(); save(); }
      else if (e.ctrlKey && k === 'o') { e.preventDefault(); open(); }
      else if (e.ctrlKey && k === 'n') { e.preventDefault(); newDoc(); }
      else if (e.ctrlKey && k === 'f') { e.preventDefault(); findDlg(false); }
      else if (e.ctrlKey && k === 'h') { e.preventDefault(); findDlg(true); }
      else if (e.ctrlKey && k === 'g') { e.preventDefault(); gotoDlg(); }
      else if (e.ctrlKey && k === 'p') { e.preventDefault(); noPrinter(); }
      else if (e.key === 'F3') { e.preventDefault(); findNext(); }
      else if (e.key === 'F5') { e.preventDefault(); insertDate(); }
      else if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '\t'); }
    });
    applyFmt();
    if (path) load(path); else title();
    if (/^\.LOG/.test(ta.value)) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); document.execCommand('insertText', false, '\n'); insertDate(); document.execCommand('insertText', false, '\n'); }
    win.on('focus', () => setTimeout(() => { if (!body.contains(document.activeElement)) ta.focus({ preventScroll: true }); }, 0));
    setTimeout(() => ta.focus(), 50);
  }

  NS.defineApp({
    id: 'notepad', name: '记事本', icon: 'notepad', exe: 'notepad', menu: '附件', keywords: 'notepad txt 文本 记事本 写字板 wordpad',
    w: 640, h: 440, minW: 220, minH: 150, render,
    title: a => (a.path ? NS.files.stripExt(String(a.path).split('\\').pop()) : '无标题') + ' - 记事本',
    jump(sys) { const r = sys.recentFiles('notepad'); return [{ header: '最近', empty: '（无）', items: r.map(p => ({ label: p.split('\\').pop(), icon: 'file-txt', tip: p, action: () => sys.launch('notepad', { path: p }) })) }]; }
  });
})();
