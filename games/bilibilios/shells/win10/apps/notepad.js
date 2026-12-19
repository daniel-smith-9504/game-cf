/* Win10 · 记事本：打开/保存/另存为、查找替换、自动换行、字体缩放、状态栏、未保存提示 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  NS.defineApp({
    id: 'notepad', name: '记事本', icon: 'notepad', keywords: 'notepad txt 文本 记事本', title: a => (a.path ? NS.files.dispName(a.path) : '无标题') + ' - 记事本', w: 760, h: 500, minW: 300, minH: 200,
    reuse: null,
    render(body, api) {
      const { sys, fs, ui, win } = api;
      let path = null, dirty = false, wrap = true, size = 15, status = true, name = '无标题';
      body.innerHTML = '<div class="np"><div class="np-mb"></div><textarea class="np-t" spellcheck="false"></textarea><div class="np-st"><span class="np-pos">第 1 行，第 1 列</span><span class="np-z">100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div></div>';
      const ta = body.querySelector('.np-t'), st = body.querySelector('.np-st');
      const title = () => api.setTitle((dirty ? '*' : '') + name + ' - 记事本');
      const upd = () => { const v = ta.value.slice(0, ta.selectionStart).split('\n'); body.querySelector('.np-pos').textContent = '第 ' + v.length + ' 行，第 ' + (v[v.length - 1].length + 1) + ' 列'; };
      ta.addEventListener('input', () => { if (!dirty) { dirty = true; title(); } upd(); });
      ['keyup', 'click', 'select'].forEach(t => ta.addEventListener(t, upd));
      function load(p) { try { ta.value = String(fs.read(p) || '').replace(/\r\n/g, '\n'); path = fs.norm(p); name = fs.basename(path); dirty = false; title(); } catch (e) { api.msg({ icon: 'error', text: '找不到文件“' + p + '”。' }); } }
      function writeTo(p) { try { fs.write(p, ta.value.replace(/\n/g, '\r\n')); path = fs.norm(p); name = fs.basename(path); dirty = false; title(); return true; } catch (e) { api.msg({ icon: 'error', text: String(e.message || e) }); return false; } }
      const FILT = [{ name: '文本文档(*.txt)', ext: ['txt'] }, { name: '所有文件(*.*)', ext: [] }];
      async function saveAs() { const p = await ui.fileDialog({ mode: 'save', owner: win, title: '另存为', name: name === '无标题' ? '*.txt' : name, dir: path ? fs.dirname(path) : sys.F.P.docs, filters: FILT }); return p ? writeTo(p) : false; }
      const save = async () => path ? writeTo(path) : saveAs();
      async function guard() {
        if (!dirty) return true;
        const r = await ui.msgbox({ title: '记事本', owner: win, text: '是否将更改保存到 ' + name + '?', buttons: ['保存(S)', '不保存(N)', '取消'] });
        if (r === '保存(S)') return save(); return r === '不保存(N)';
      }
      async function openF() { if (!await guard()) return; const p = await ui.fileDialog({ owner: win, title: '打开', dir: path ? fs.dirname(path) : sys.F.P.docs, filters: FILT }); if (p) load(p); }
      async function newF() { if (!await guard()) return; ta.value = ''; path = null; name = '无标题'; dirty = false; title(); }
      win.opts.onClose = w => { if (!dirty) return true; guard().then(ok => { if (ok) { dirty = false; w.close(true); } }); return false; };
      function find(rep) {
        ui.dialog({ title: rep ? '替换' : '查找', owner: win, w: 400, render(b, w, done) {
          b.innerHTML = '<div class="w10-dlg"><div class="w10-dlg-main col"><label>查找内容(N): <input class="w10-input f1"></label>' + (rep ? '<label>替换为(P): <input class="w10-input f2"></label>' : '') + '<label><input type="checkbox" class="fc"> 区分大小写(C)</label></div><div class="w10-dlg-btns"><button class="w10-btn default fn">查找下一个(F)</button>' + (rep ? '<button class="w10-btn fr">替换(R)</button><button class="w10-btn fa">全部替换(A)</button>' : '') + '<button class="w10-btn fx">取消</button></div></div>';
          const q = s => b.querySelector(s), key = () => q('.f1').value, cs = () => q('.fc').checked, hay = () => cs() ? ta.value : ta.value.toLowerCase(), nd = () => cs() ? key() : key().toLowerCase();
          q('.fn').onclick = () => { const i = hay().indexOf(nd(), ta.selectionEnd); const j = i < 0 ? hay().indexOf(nd()) : i; if (j < 0) { api.msg({ text: '找不到“' + key() + '”' }); return; } ta.focus(); ta.setSelectionRange(j, j + key().length); upd(); };
          if (rep) {
            q('.fr').onclick = () => { if (ta.value.slice(ta.selectionStart, ta.selectionEnd).toLowerCase() === key().toLowerCase() && key()) { ta.setRangeText(q('.f2').value, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } q('.fn').click(); };
            q('.fa').onclick = () => { if (!key()) return; ta.value = ta.value.split(new RegExp(key().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs() ? 'g' : 'gi')).join(q('.f2').value); ta.dispatchEvent(new Event('input')); };
          }
          q('.fx').onclick = () => done(); setTimeout(() => { q('.f1').value = ta.value.slice(ta.selectionStart, ta.selectionEnd); q('.f1').focus(); }, 40);
        } });
      }
      function applyView() { ta.style.whiteSpace = wrap ? 'pre-wrap' : 'pre'; ta.style.overflowX = wrap ? 'hidden' : 'auto'; ta.style.fontSize = size + 'px'; st.style.display = status ? '' : 'none'; body.querySelector('.np-z').textContent = Math.round(size / 15 * 100) + '%'; }
      const ins = s => { ta.setRangeText(s, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); ta.focus(); };
      const exec = c => { ta.focus(); document.execCommand(c); };
      api.menubar([
        { label: '文件(F)', items: [{ label: '新建(N)', key: 'Ctrl+N', action: newF }, { label: '新窗口(W)', key: 'Ctrl+Shift+N', action: () => sys.launch('notepad', {}) }, { label: '打开(O)...', key: 'Ctrl+O', action: openF }, { label: '保存(S)', key: 'Ctrl+S', action: save }, { label: '另存为(A)...', key: 'Ctrl+Shift+S', action: saveAs }, '-', { label: '退出(X)', action: () => win.close() }] },
        { label: '编辑(E)', items: [{ label: '撤消(U)', key: 'Ctrl+Z', action: () => exec('undo') }, '-', { label: '剪切(T)', key: 'Ctrl+X', action: () => exec('cut') }, { label: '复制(C)', key: 'Ctrl+C', action: () => { navigator.clipboard && navigator.clipboard.writeText(ta.value.slice(ta.selectionStart, ta.selectionEnd)).catch(() => {}); } }, { label: '粘贴(P)', key: 'Ctrl+V', action: () => { navigator.clipboard && navigator.clipboard.readText().then(ins).catch(() => {}); } }, { label: '删除(L)', key: 'Del', action: () => ins('') }, '-', { label: '查找(F)...', key: 'Ctrl+F', action: () => find(false) }, { label: '替换(R)...', key: 'Ctrl+H', action: () => find(true) }, '-', { label: '全选(A)', key: 'Ctrl+A', action: () => { ta.focus(); ta.select(); } }, { label: '时间/日期(D)', key: 'F5', action: () => ins(OSSim.u.fmtDate(sys.now(), 'H:mm YYYY/M/D')) }] },
        { label: '格式(O)', items: [{ label: '自动换行(W)', checked: wrap, action: () => { wrap = !wrap; applyView(); } }, { label: '字体增大', action: () => { size = Math.min(40, size + 2); applyView(); } }, { label: '字体减小', action: () => { size = Math.max(9, size - 2); applyView(); } }, { label: '恢复默认字号', action: () => { size = 15; applyView(); } }] },
        { label: '查看(V)', items: [{ label: '状态栏(S)', checked: status, action: () => { status = !status; applyView(); } }] },
        { label: '帮助(H)', items: [{ label: '关于记事本(A)', action: () => api.msg({ title: '关于“记事本”', icon: 'info', text: 'Windows 10 记事本（界面复刻学习作品，与 Microsoft 无关）' }) }] }
      ], body.querySelector('.np-mb'));
      ta.addEventListener('keydown', e => {
        const c = e.ctrlKey && !e.altKey, k = e.key.toLowerCase();
        if (c && k === 's') { e.preventDefault(); e.shiftKey ? saveAs() : save(); } else if (c && k === 'o') { e.preventDefault(); openF(); } else if (c && k === 'f') { e.preventDefault(); find(false); } else if (c && k === 'h') { e.preventDefault(); find(true); }
        else if (c && k === 'n') { e.preventDefault(); e.shiftKey ? sys.launch('notepad', {}) : newF(); } else if (e.key === 'F5') { e.preventDefault(); ins(OSSim.u.fmtDate(sys.now(), 'H:mm YYYY/M/D')); }
        else if (c && e.key === '+') { size = Math.min(40, size + 2); applyView(); } else if (c && e.key === '-') { size = Math.max(9, size - 2); applyView(); }
      });
      ta.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); size = Math.max(9, Math.min(40, size + (e.deltaY < 0 ? 2 : -2))); applyView(); } }, { passive: false });
      if (api.args.path) load(api.args.path);
      applyView(); title(); setTimeout(() => ta.focus(), 50);
    }
  });
})();
