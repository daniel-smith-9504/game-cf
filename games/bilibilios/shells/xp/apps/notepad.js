/* ===========================================================
   OSSim · Windows XP —— 记事本
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, esc, fmtDate } = OSSim.u;

  const FONTS = ['宋体', '新宋体', '黑体', '楷体_GB2312', '仿宋_GB2312', 'Arial', 'Courier New', 'Fixedsys', 'Lucida Console', 'Tahoma', 'Times New Roman', 'Verdana'];
  const STACK = { '宋体': '"宋体", SimSun, serif', '新宋体': '"新宋体", NSimSun, monospace', '黑体': '"黑体", SimHei, sans-serif', '楷体_GB2312': '"楷体", KaiTi, "楷体_GB2312", serif', '仿宋_GB2312': '"仿宋", FangSong, "仿宋_GB2312", serif', 'Fixedsys': '"Fixedsys", "新宋体", NSimSun, monospace' };

  NS.apps.notepad = {
    id: 'notepad', name: '记事本', icon: 'notepad', exe: 'notepad.exe', mem: 3, w: 620, h: 440, minW: 200, minH: 120,
    title: (a, S) => (a.path ? S.fs.basename(a.path) : '无标题') + ' - 记事本',
    render(body, api) {
      const S = api.S, fs = api.fs;
      const st = Object.assign({ font: '宋体', size: 13, bold: false, italic: false, wrap: false, status: false }, api.store.get('prefs', {}));
      let path = api.args.path || null, dirty = false, findState = { text: '', mc: false, down: true };
      body.innerHTML = '<div class="np-wrap"><textarea class="np-ta" spellcheck="false"></textarea></div><div class="xp-status np-st"><div></div><div class="fx np-pos" style="width:150px"></div></div>';
      const ta = q('.np-ta', body), stEl = q('.np-st', body);
      function applyPrefs() {
        ta.style.fontFamily = STACK[st.font] || ('"' + st.font + '", ' + '"宋体", SimSun, sans-serif');
        ta.style.fontSize = st.size + 'px'; ta.style.fontWeight = st.bold ? 'bold' : 'normal'; ta.style.fontStyle = st.italic ? 'italic' : 'normal';
        ta.wrap = st.wrap ? 'soft' : 'off'; ta.style.whiteSpace = st.wrap ? 'pre-wrap' : 'pre';
        stEl.style.display = st.status && !st.wrap ? '' : 'none';
        api.store.set('prefs', st);
      }
      function title() { api.setTitle((path ? fs.basename(path) : '无标题') + ' - 记事本'); }
      function load(p) {
        try {
          let t = fs.read(p);
          if (/^data:/.test(t)) t = '（二进制数据）\n' + t.slice(0, 2000);
          ta.value = t.replace(/\r\n/g, '\n'); path = fs.norm(p); dirty = false; title(); S.addRecent(path);
        } catch (e) { api.msgbox({ icon: 'warning', text: '找不到文件 ' + p + '。' }); }
      }
      async function saveAs() {
        const p = await api.fileDialog({ mode: 'save', title: '另存为', dir: path ? fs.dirname(path) : S.paths.docs, name: path ? fs.basename(path) : '*.txt', encoding: true, filters: [{ label: '文本文档(*.txt)', ext: ['txt'] }, { label: '所有文件', ext: ['*'] }] });
        if (!p) return false;
        return writeTo(p);
      }
      function writeTo(p) {
        try { fs.write(p, ta.value.replace(/\n/g, '\r\n'), { mime: 'text/plain' }); path = fs.norm(p); dirty = false; title(); return true; }
        catch (e) { api.msgbox({ icon: 'error', text: '无法保存文件: ' + e.message }); return false; }
      }
      async function save() { return path ? writeTo(path) : saveAs(); }
      async function confirmDiscard() {
        if (!dirty) return true;
        const r = await api.msgbox({ icon: 'warning', text: '文件 ' + (path || '无标题') + ' 的文字已经改变。\n\n想保存文件吗?', buttons: ['是(&Y)', '否(&N)', '取消'] });
        if (r === 0) return await save();
        return r === 1;
      }
      api.onClose(() => {
        if (!dirty) return true;
        confirmDiscard().then(ok => { if (ok) api.close(true); });
        return false;
      });
      async function openDlg() { if (!(await confirmDiscard())) return; const p = await api.fileDialog({ mode: 'open', title: '打开', dir: path ? fs.dirname(path) : S.paths.docs, filters: [{ label: '文本文档(*.txt)', ext: ['txt'] }, { label: '所有文件', ext: ['*'] }], encoding: true }); if (p) load(p); }
      function insert(s) { ta.focus(); document.execCommand('insertText', false, s); }
      function find(dir) {
        const t = findState.text; if (!t) return findDlg();
        const val = findState.mc ? ta.value : ta.value.toLowerCase(), needle = findState.mc ? t : t.toLowerCase();
        const down = dir == null ? findState.down : dir;
        let i = down ? val.indexOf(needle, ta.selectionEnd) : val.lastIndexOf(needle, Math.max(0, ta.selectionStart - 1));
        if (i < 0) { api.msgbox({ icon: 'info', text: '找不到“' + t + '”' }); return false; }
        ta.focus(); ta.setSelectionRange(i, i + t.length);
        const lines = ta.value.slice(0, i).split('\n').length; ta.scrollTop = Math.max(0, (lines - 5) * st.size * 1.25);
        return true;
      }
      function findDlg(replace) {
        const w = api.dialog({
          title: replace ? '替换' : '查找', w: replace ? 370 : 370, h: replace ? 190 : 140, noTask: true,
          html: '<div class="np-find"><div class="l"><div class="r"><label>查找内容(<u>N</u>):</label><input type="text" class="f1"></div>' + (replace ? '<div class="r"><label>替换为(<u>P</u>):</label><input type="text" class="f2"></div>' : '') +
            '<div class="r2"><label><input type="checkbox" class="mc">区分大小写(<u>C</u>)</label>' + (replace ? '' : '<fieldset><legend>方向</legend><label><input type="radio" name="dir" value="up">向上(<u>U</u>)</label> <label><input type="radio" name="dir" value="down" checked>向下(<u>D</u>)</label></fieldset>') + '</div></div>' +
            '<div class="b"><button class="xp-btn def" data-n>查找下一个(<u>F</u>)</button>' + (replace ? '<button class="xp-btn" data-r>替换(<u>R</u>)</button><button class="xp-btn" data-ra>全部替换(<u>A</u>)</button>' : '') + '<button class="xp-btn" data-cancel>取消</button></div></div>'
        });
        const f1 = q('.f1', w.body), mc = q('.mc', w.body);
        f1.value = ta.value.slice(ta.selectionStart, ta.selectionEnd) || findState.text; mc.checked = findState.mc;
        const sync = () => { findState.text = f1.value; findState.mc = mc.checked; const d = w.body.querySelector('[name=dir]:checked'); if (d) findState.down = d.value === 'down'; };
        q('[data-n]', w.body).addEventListener('click', () => { sync(); find(); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
        if (replace) {
          const f2 = q('.f2', w.body);
          q('[data-r]', w.body).addEventListener('click', () => {
            sync(); const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
            if (sel && (findState.mc ? sel === findState.text : sel.toLowerCase() === findState.text.toLowerCase())) insert(f2.value);
            find(true);
          });
          q('[data-ra]', w.body).addEventListener('click', () => {
            sync(); if (!findState.text) return;
            const re = new RegExp(findState.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), findState.mc ? 'g' : 'gi');
            ta.focus(); ta.select(); document.execCommand('insertText', false, ta.value.replace(re, f2.value)); dirty = true;
          });
        }
        setTimeout(() => { f1.focus(); f1.select(); }, 20);
      }
      function gotoDlg() {
        api.prompt({ title: '转到下一行', label: '行号(L):', value: String(ta.value.slice(0, ta.selectionStart).split('\n').length) }).then(v => {
          if (v == null) return; const n = parseInt(v, 10); const lines = ta.value.split('\n');
          if (!(n >= 1 && n <= lines.length)) { api.msgbox({ title: '记事本 - 跳行', icon: 'info', text: '行数超过了总行数' }); return; }
          const pos = lines.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(pos, pos);
        });
      }
      function fontDlg() {
        let f = st.font, sz = st.size, sty = st.bold ? (st.italic ? 3 : 1) : (st.italic ? 2 : 0);
        const STY = ['常规', '粗体', '倾斜', '粗偏斜体'];
        const SIZES = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 36];
        const w = api.dialog({
          title: '字体', w: 430, h: 340,
          html: '<div class="np-font"><div class="c"><label>字体(<u>F</u>):</label><input type="text" class="if" readonly><div class="xp-list lf"></div></div>' +
            '<div class="c"><label>字形(<u>Y</u>):</label><input type="text" class="iy" readonly><div class="xp-list ly"></div></div>' +
            '<div class="c s"><label>大小(<u>S</u>):</label><input type="text" class="is" readonly><div class="xp-list ls"></div></div>' +
            '<div class="b"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div>' +
            '<fieldset class="smp"><legend>示例</legend><div class="sm">中文 AaBbYyZz</div></fieldset><div class="sc">字符集(<u>R</u>):<select><option>CHINESE_GB2312</option><option>西方</option></select></div></div>'
        });
        const b = w.body;
        function paint() {
          q('.lf', b).innerHTML = FONTS.map(x => '<div class="row' + (x === f ? ' sel' : '') + '" data-v="' + esc(x) + '">' + esc(x) + '</div>').join('');
          q('.ly', b).innerHTML = STY.map((x, i) => '<div class="row' + (i === sty ? ' sel' : '') + '" data-v="' + i + '">' + x + '</div>').join('');
          q('.ls', b).innerHTML = SIZES.map(x => '<div class="row' + (x === sz ? ' sel' : '') + '" data-v="' + x + '">' + x + '</div>').join('');
          q('.if', b).value = f; q('.iy', b).value = STY[sty]; q('.is', b).value = sz;
          const smp = q('.sm', b); smp.style.fontFamily = STACK[f] || '"' + f + '"'; smp.style.fontSize = sz + 'px'; smp.style.fontWeight = sty & 1 ? 'bold' : 'normal'; smp.style.fontStyle = sty & 2 ? 'italic' : 'normal';
        }
        paint();
        q('.lf', b).addEventListener('click', e => { const r = e.target.closest('.row'); if (r) { f = r.getAttribute('data-v'); paint(); } });
        q('.ly', b).addEventListener('click', e => { const r = e.target.closest('.row'); if (r) { sty = +r.getAttribute('data-v'); paint(); } });
        q('.ls', b).addEventListener('click', e => { const r = e.target.closest('.row'); if (r) { sz = +r.getAttribute('data-v'); paint(); } });
        q('[data-ok]', b).addEventListener('click', () => { st.font = f; st.size = sz; st.bold = !!(sty & 1); st.italic = !!(sty & 2); applyPrefs(); w.close(true); });
        q('[data-cancel]', b).addEventListener('click', () => w.close(true));
      }
      function pos() {
        const before = ta.value.slice(0, ta.selectionStart).split('\n');
        q('.np-pos', body).textContent = '   第 ' + before.length + ' 行，第 ' + (before[before.length - 1].length + 1) + ' 列';
      }
      const bar = api.menubar([
        { label: '文件(&F)', items: [
          { label: '新建(&N)', key: 'Ctrl+N', action: async () => { if (await confirmDiscard()) { ta.value = ''; path = null; dirty = false; title(); } } },
          { label: '打开(&O)...', key: 'Ctrl+O', action: openDlg },
          { label: '保存(&S)', key: 'Ctrl+S', action: save },
          { label: '另存为(&A)...', action: saveAs }, '-',
          { label: '页面设置(&U)...', action: () => api.msgbox({ icon: 'warning', text: '在您可以执行与打印有关的任务（如页面设置或打印文档）之前，您需要安装打印机。' }) },
          { label: '打印(&P)...', key: 'Ctrl+P', action: () => api.msgbox({ icon: 'warning', text: '在您可以执行与打印有关的任务（如页面设置或打印文档）之前，您需要安装打印机。' }) }, '-',
          { label: '退出(&X)', action: () => api.close() }] },
        { label: '编辑(&E)', items: () => {
          const has = ta.selectionStart !== ta.selectionEnd;
          return [
            { label: '撤消(&U)', key: 'Ctrl+Z', action: () => { ta.focus(); document.execCommand('undo'); } }, '-',
            { label: '剪切(&T)', key: 'Ctrl+X', disabled: !has, action: () => { ta.focus(); document.execCommand('cut'); } },
            { label: '复制(&C)', key: 'Ctrl+C', disabled: !has, action: () => { ta.focus(); document.execCommand('copy'); } },
            { label: '粘贴(&P)', key: 'Ctrl+V', action: async () => { try { const t = await navigator.clipboard.readText(); insert(t); } catch (e) { ta.focus(); document.execCommand('paste'); } } },
            { label: '删除(&L)', key: 'Del', disabled: !has, action: () => { ta.focus(); document.execCommand('delete'); } }, '-',
            { label: '查找(&F)...', key: 'Ctrl+F', action: () => findDlg() },
            { label: '查找下一个(&N)', key: 'F3', disabled: !findState.text, action: () => find() },
            { label: '替换(&R)...', key: 'Ctrl+H', action: () => findDlg(true) },
            { label: '转到(&G)...', key: 'Ctrl+G', disabled: st.wrap, action: gotoDlg }, '-',
            { label: '全选(&A)', key: 'Ctrl+A', action: () => { ta.focus(); ta.select(); } },
            { label: '时间/日期(&D)', key: 'F5', action: () => insert(fmtDate(new Date(), 'H:mm YYYY-M-D')) }];
        } },
        { label: '格式(&O)', items: () => [
          { label: '自动换行(&W)', checked: st.wrap, action: () => { st.wrap = !st.wrap; applyPrefs(); } },
          { label: '字体(&F)...', action: fontDlg }] },
        { label: '查看(&V)', items: () => [{ label: '状态栏(&S)', checked: st.status && !st.wrap, disabled: st.wrap, action: () => { st.status = !st.status; applyPrefs(); pos(); } }] },
        { label: '帮助(&H)', items: [
          { label: '帮助主题(&H)', action: () => S.launch('help', { topic: 'notepad' }) }, '-',
          { label: '关于记事本(&A)', action: () => api.about({ app: '记事本', icon: 'notepad' }) }] }
      ]);
      ta.addEventListener('input', () => { if (!dirty) { dirty = true; } pos(); });
      ['keyup', 'click', 'select'].forEach(t => ta.addEventListener(t, pos));
      ta.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (e.ctrlKey && k === 's') { e.preventDefault(); save(); }
        else if (e.ctrlKey && k === 'o') { e.preventDefault(); openDlg(); }
        else if (e.ctrlKey && k === 'n') { e.preventDefault(); confirmDiscard().then(ok => { if (ok) { ta.value = ''; path = null; dirty = false; title(); } }); }
        else if (e.ctrlKey && k === 'f') { e.preventDefault(); findDlg(); }
        else if (e.ctrlKey && k === 'h') { e.preventDefault(); findDlg(true); }
        else if (e.ctrlKey && k === 'g') { e.preventDefault(); if (!st.wrap) gotoDlg(); }
        else if (e.key === 'F3') { e.preventDefault(); find(); }
        else if (e.key === 'F5') { e.preventDefault(); insert(fmtDate(new Date(), 'H:mm YYYY-M-D')); }
        else if (e.key === 'Tab') { e.preventDefault(); insert('\t'); }
        else if (e.altKey && k.length === 1 && bar.openByKey(k)) e.preventDefault();
      });
      ta.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation();
        const p = S.ui.toRoot(e.clientX, e.clientY); const has = ta.selectionStart !== ta.selectionEnd;
        api.menu([{ label: '撤消(&U)', action: () => document.execCommand('undo') }, '-', { label: '剪切(&T)', disabled: !has, action: () => document.execCommand('cut') }, { label: '复制(&C)', disabled: !has, action: () => document.execCommand('copy') },
          { label: '粘贴(&P)', action: async () => { try { insert(await navigator.clipboard.readText()); } catch (er) {} } }, { label: '删除(&D)', disabled: !has, action: () => document.execCommand('delete') }, '-', { label: '全选(&A)', action: () => ta.select() }], p);
      });
      api.win.on('focus', () => setTimeout(() => ta.focus({ preventScroll: true }), 0));
      applyPrefs();
      if (path) load(path); else title();
      pos();
      setTimeout(() => ta.focus(), 0);
    }
  };
})();
