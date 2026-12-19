/* ===========================================================
   OSSim 图片编辑引擎 · ui.js —— 顶栏按钮、保存/另存副本、取消确认、键盘、对比原图、提示、通用滑块
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;

  /* 通用滑块：{ label, icon, min, max, step, value, def, fmt(v), hint:['冷','暖'], onInput(v), onChange(v) } */
  I.slider = function (o) {
    const min = o.min == null ? -100 : o.min, max = o.max == null ? 100 : o.max, def = o.def == null ? 0 : o.def;
    const el = I.h('<div class="oi-sl"><div class="oi-sl-h"><span class="oi-sl-l">' + (o.icon ? I.icon(o.icon, 16) : '') + '<span>' + I.esc(o.label) + '</span></span>' +
      '<span class="oi-sl-v"></span><button class="oi-sl-r" title="重置">' + I.icon('reset', 14) + '</button></div>' +
      '<div class="oi-sl-t">' + (o.hint ? '<i>' + o.hint[0] + '</i>' : '') +
      '<input type="range" min="' + min + '" max="' + max + '" step="' + (o.step || 1) + '" value="' + (o.value == null ? def : o.value) + '" aria-label="' + I.esc(o.label) + '">' +
      (o.hint ? '<i>' + o.hint[1] + '</i>' : '') + '</div></div>');
    const inp = el.querySelector('input'), vEl = el.querySelector('.oi-sl-v'), rb = el.querySelector('.oi-sl-r');
    const pct = v => (v - min) / (max - min) * 100;
    function paint(v) {
      vEl.textContent = o.fmt ? o.fmt(v) : (v > 0 && min < 0 ? '+' + v : String(v));
      const z = min < 0 ? pct(0) : 0, p = pct(v);
      inp.style.setProperty('--oi-a', Math.min(z, p) + '%'); inp.style.setProperty('--oi-b', Math.max(z, p) + '%');
      rb.disabled = Number(v) === def;
    }
    inp.addEventListener('input', () => { paint(+inp.value); o.onInput && o.onInput(+inp.value); });
    inp.addEventListener('change', () => { o.onChange && o.onChange(+inp.value); });
    const reset = () => { inp.value = def; paint(def); o.onInput && o.onInput(def); o.onChange && o.onChange(def); };
    rb.addEventListener('click', reset);
    el.querySelector('.oi-sl-l').addEventListener('dblclick', reset);
    paint(+inp.value);
    return { el, input: inp, set(v) { inp.value = v; paint(+inp.value); }, get: () => +inp.value };
  };

  I.ui = {
    attach(E) {
      const root = E.root, q = E.q, opts = E.opts;
      const menu = q('.oi-menu'), toastEl = q('.oi-toast');
      let busy = false, toastT = 0;

      function toast(msg, ms) {
        toastEl.textContent = msg; toastEl.classList.add('oi-show');
        clearTimeout(toastT);
        toastT = setTimeout(() => toastEl.classList.remove('oi-show'), ms || 1800);
        E.timers.push(toastT);
      }
      E.toast = toast;

      /* 确认框（编辑器内部的模态层，不用 window.confirm） */
      E.confirm = function (title, text, ok, cancel) {
        return new Promise(res => {
          const m = I.h('<div class="oi-modal"><div class="oi-dlg" role="dialog" aria-modal="true"><div class="oi-dlg-t">' + I.esc(title) + '</div>' +
            '<div class="oi-dlg-x">' + I.esc(text) + '</div><div class="oi-dlg-b"><button class="oi-btn" data-v="0">' + I.esc(cancel || '取消') + '</button>' +
            '<button class="oi-btn oi-primary oi-danger" data-v="1">' + I.esc(ok || '确定') + '</button></div></div></div>');
          root.appendChild(m);
          const done = v => { m.remove(); root.focus({ preventScroll: true }); res(v); };
          m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === m) done(false); });
          m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } });
          m.querySelector('[data-v="0"]').focus();
        });
      };

      /* 保存菜单 */
      let docOff = null;
      function closeMenu() { menu.hidden = true; if (docOff) { docOff(); docOff = null; } }
      function openMenu() {
        menu.hidden = false;
        const fn = e => { if (!e.target.closest || !e.target.closest('.oi-save')) closeMenu(); };
        document.addEventListener('pointerdown', fn, true);
        docOff = () => document.removeEventListener('pointerdown', fn, true);
      }
      E.cleanups.push(closeMenu);

      function fmt() {
        if (opts.format) return opts.format;
        if (/\.jpe?g$/i.test(opts.name || '') || /^data:image\/jpe?g/i.test(opts.src || '')) return 'image/jpeg';
        return 'image/png';
      }
      async function save(copy) {
        if (busy) return null;
        E.flushTool();
        busy = true; root.classList.add('oi-busy'); toast(copy ? '正在另存副本…' : '正在保存…', 60000);
        await new Promise(r => setTimeout(r, 30));
        try {
          const url = I.render.exportImage(E.img, E.W, E.H, E.st, fmt());
          if (opts.onSave) await opts.onSave(url, { copy: !!copy });
          if (!copy) E.markSaved();
          toast(copy ? '已另存为副本' : '已保存');
          update();
          return url;
        } catch (err) {
          console.warn('[imaging] 保存失败', err);
          toast('保存失败：' + ((err && err.message) || err), 3000);
          return null;
        } finally { busy = false; root.classList.remove('oi-busy'); }
      }
      async function cancel() {
        E.flushTool();
        if (E.dirty() && !(await E.confirm('放弃更改？', '所做的编辑尚未保存，放弃后将无法恢复。', '放弃更改', '继续编辑'))) return;
        opts.onCancel && opts.onCancel();
      }

      /* 对比原图：按住显示 */
      const orig = q('.oi-orig'), badge = q('.oi-badge');
      function compare(on) {
        if (on && !orig.getAttribute('src')) orig.src = opts.src;
        orig.hidden = badge.hidden = !on;
        E.box.style.visibility = on ? 'hidden' : '';
        root.classList.toggle('oi-comparing', on);
      }
      const cmpBtn = q('[data-a="compare"]');
      cmpBtn.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        try { cmpBtn.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
        compare(true);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cmpBtn.addEventListener(t, () => compare(false)));
      cmpBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); compare(true); } });
      cmpBtn.addEventListener('keyup', () => compare(false));
      cmpBtn.addEventListener('contextmenu', e => e.preventDefault());

      /* 面板里的按钮点完后被禁用（如重置）时焦点会掉到 body：点完统一检查一次 */
      root.addEventListener('click', () => setTimeout(() => {
        const ae = document.activeElement;
        if ((!ae || ae === document.body) && root.isConnected) root.focus({ preventScroll: true });
      }, 0));
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !root.contains(b) || b.disabled) return;
        const a = b.dataset.a;
        if (a === 'undo') E.undo();
        else if (a === 'redo') E.redo();
        else if (a === 'revert') { if (!pristine()) { E.revert(); toast('已还原为原图'); } }
        else if (a === 'menu') { if (menu.hidden) openMenu(); else closeMenu(); }
        else if (a === 'save') { closeMenu(); save(false); }
        else if (a === 'copy') { closeMenu(); save(true); }
        else if (a === 'cancel') cancel();
      });

      /* 键盘：只挂在根元素上 */
      root.addEventListener('keydown', e => {
        const t = e.target;
        if (t.matches && t.matches('textarea, input:not([type=range]):not([type=button]), [contenteditable=""], [contenteditable="true"]')) return;
        const mod = e.ctrlKey || e.metaKey, k = (e.key || '').toLowerCase();
        if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); E.undo(); }
        else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); E.redo(); }
        else if (mod && k === 's') { e.preventDefault(); save(e.shiftKey); }
        else if (k === 'escape' && !menu.hidden) { e.preventDefault(); closeMenu(); }
        else if (E.cur && E.cur.onKey) E.cur.onKey(e);
      });
      /* 点到非输入区域时把焦点拉回根元素，保证快捷键可用 */
      root.addEventListener('pointerdown', e => {
        if (!e.target.closest('input, textarea, button, select, .oi-modal')) root.focus({ preventScroll: true });
      });

      const DEF = JSON.stringify(I.defaults());
      const pristine = () => JSON.stringify(E.st) === DEF;
      function update() {
        q('[data-a="undo"]').disabled = !E.canUndo();
        q('[data-a="redo"]').disabled = !E.canRedo();
        q('[data-a="revert"]').disabled = pristine();
        root.classList.toggle('oi-dirty', E.dirty());
        /* 获得焦点的按钮被禁用后焦点会丢到 body，快捷键就失效了：拉回根元素 */
        const ae = document.activeElement;
        if (ae && ae.disabled && root.contains(ae)) root.focus({ preventScroll: true });
      }
      E.ui = { update, save, cancel, toast };
      update();
    }
  };
})();
