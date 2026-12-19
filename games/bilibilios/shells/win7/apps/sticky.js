/* ===========================================================
   Win7 · 便笺（每张便笺一个无边框小窗口；6 种颜色；内容自动保存）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const COLORS = [['yellow', '黄色'], ['blue', '蓝色'], ['green', '绿色'], ['pink', '粉红'], ['purple', '紫色'], ['white', '白色']];

  function openNote(sys, note) {
    const save = () => { const all = sys.store.get('notes', []); const i = all.findIndex(n => n.id === note.id); if (i >= 0) all[i] = note; else all.push(note); sys.store.set('notes', all); };
    const w = sys.wm.open({
      app: 'sticky', title: '便笺', icon: NS.icon('sticky', 16), w: note.w || 200, h: note.h || 190, x: note.x, y: note.y, minW: 150, minH: 90, maximizable: false,
      cls: 'w7-sticky sk-' + (note.color || 'yellow'),
      frame: () => '<div class="sk-bar" data-wm-drag><i class="sk-add" data-tip="新建便笺">+</i><i class="sk-del" data-tip="删除便笺">×</i></div><div class="sk-body" data-wm-body></div>',
      render(body, win) {
        body.innerHTML = '<textarea class="sk-ta" spellcheck="false"></textarea>';
        const ta = body.querySelector('textarea'); ta.value = note.text || '';
        ta.addEventListener('input', OSSim.u.debounce(() => { note.text = ta.value; save(); }, 300));
        win.el.querySelector('.sk-add').onclick = () => { const r = win.getRect(); NS.newNote(sys, { x: r.x + 24, y: r.y + 24 }); };
        win.el.querySelector('.sk-del').onclick = () => {
          const del = () => { const all = sys.store.get('notes', []).filter(n => n.id !== note.id); sys.store.set('notes', all); win.close(true); };
          if (sys.store.get('notes.noAsk', false)) return del();
          sys.ui.msgbox({ title: '便笺', icon: 'warn', text: '确实要删除此便笺吗?', buttons: ['是(Y)', '否(N)'], check: '不再显示此消息', onCheck: v => sys.store.set('notes.noAsk', v), owner: win }).then(r => { if (r === '是(Y)') del(); });
        };
        ta.addEventListener('contextmenu', e => {
          e.preventDefault();
          const p = sys.ui.local(e.clientX, e.clientY);
          sys.ui.menu([
            { label: '剪切(T)', action: () => { ta.focus(); document.execCommand('cut'); } }, { label: '复制(C)', action: () => { ta.focus(); document.execCommand('copy'); } },
            { label: '粘贴(P)', action: async () => { try { const t = await navigator.clipboard.readText(); ta.focus(); document.execCommand('insertText', false, t); } catch (er) {} } }, '-',
            { label: '全选(A)', action: () => { ta.focus(); ta.select(); } }, '-'
          ].concat(COLORS.map(c => ({ label: c[1], radio: true, checked: (note.color || 'yellow') === c[0], action: () => { win.el.classList.remove('sk-' + (note.color || 'yellow')); note.color = c[0]; win.el.classList.add('sk-' + c[0]); save(); } }))), { x: p.x, y: p.y });
        });
        ta.addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 'n') { e.preventDefault(); win.el.querySelector('.sk-add').click(); } if (e.ctrlKey && e.key.toLowerCase() === 'd') { e.preventDefault(); win.el.querySelector('.sk-del').click(); } });
        win.on('focus', () => setTimeout(() => ta.focus(), 0));
        const persist = OSSim.u.debounce(() => { const r = win.getRect(); Object.assign(note, { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }); save(); }, 300);
        win.on('resize', persist);
        const off = sys.wm.on('move', ww => { if (ww === win) persist(); });
        win.on('close', off);
        setTimeout(() => ta.focus(), 40);
      }
    });
    save();
    return w;
  }
  NS.newNote = function (sys, at) {
    const b = sys.bounds();
    const n = { id: 'n' + Date.now().toString(36), text: '', color: 'yellow', x: at ? at.x : b.w - 260 - Math.random() * 60, y: at ? at.y : 40 + Math.random() * 60, w: 200, h: 190 };
    return openNote(sys, n);
  };
  NS.defineApp({
    id: 'sticky', name: '便笺', icon: 'sticky', exe: 'stikynot', menu: '附件', keywords: 'sticky notes 便笺 便签',
    launch(sys) {
      const open = sys.wm.findAll('sticky');
      if (open.length) { open.forEach(w => { if (w.state === 'min') w.restore(); w.focus(); }); return open[0]; }
      const notes = sys.store.get('notes', []);
      if (!notes.length) return NS.newNote(sys);
      let last = null; notes.forEach(n => { last = openNote(sys, n); });
      return last;
    },
    render() {}
  });
})();
