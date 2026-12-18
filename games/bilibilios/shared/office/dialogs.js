/* ===========================================================
   OSSim 共享办公引擎 · 对话框（都画在应用根元素里，外观随皮肤）
   app.dlg = { alert, ask, prompt, form, saveFile, openFile, toast, popover, close }
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;
  const esc = U.esc;

  O.dialogs = {
    attach(app) {
      const root = app.el;
      let stack = [];
      function modal(title, bodyHtml, buttons, opts) {
        opts = opts || {};
        return new Promise(resolve => {
          const dim = U.h('<div class="ofx-dim"><div class="ofx-dlg' + (opts.wide ? ' ofx-dlg-wide' : '') + '" role="dialog">' +
            '<div class="ofx-dlg-h"><span>' + esc(title) + '</span><button class="ofx-dlg-x" data-x title="关闭">' + O.glyph('close', 14) + '</button></div>' +
            '<div class="ofx-dlg-b">' + bodyHtml + '</div>' +
            '<div class="ofx-dlg-f">' + buttons.map((b, i) => '<button class="ofx-btn' + (i === 0 ? ' ofx-primary' : '') + '" data-i="' + i + '">' + esc(b) + '</button>').join('') + '</div></div></div>');
          root.appendChild(dim);
          const dlg = dim.firstChild;
          let done = false;
          const finish = (i) => {
            if (done) return; done = true;
            let val = i;
            if (opts.collect) val = i === (opts.okIndex || 0) ? opts.collect(dlg) : null;
            if (opts.validate && val != null) { const err = opts.validate(val, dlg); if (err) { done = false; showErr(err); return; } }
            dim.remove(); stack = stack.filter(s => s !== finish); resolve(val);
          };
          function showErr(t) { let e = dlg.querySelector('.ofx-dlg-err'); if (!e) { e = U.h('<div class="ofx-dlg-err"></div>'); dlg.querySelector('.ofx-dlg-b').appendChild(e); } e.textContent = t; }
          stack.push(finish);
          dlg.addEventListener('click', e => {
            const b = e.target.closest('[data-i]'); if (b && b.parentNode.classList.contains('ofx-dlg-f')) finish(+b.dataset.i);
            if (e.target.closest('[data-x]')) finish(opts.cancelIndex != null ? opts.cancelIndex : buttons.length - 1);
          });
          dlg.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Escape') finish(opts.cancelIndex != null ? opts.cancelIndex : buttons.length - 1);
            else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { e.preventDefault(); finish(opts.okIndex || 0); }
          });
          opts.init && opts.init(dlg, finish);
          // 先找 [autofocus]：选择器列表按文档顺序返回，写在一个 querySelector 里会先选中另存为框的路径栏而不是文件名
          setTimeout(() => { const f = dlg.querySelector('[autofocus]') || dlg.querySelector('input,select,textarea') || dlg.querySelector('.ofx-primary'); f && f.focus(); if (f && f.select && f.type === 'text') f.select(); }, 30);
        });
      }
      const dlg = app.dlg = {
        modal,
        alert: (msg, title) => modal(title || app.opts.appName || '提示', '<div class="ofx-dlg-msg">' + esc(msg).replace(/\n/g, '<br>') + '</div>', ['确定']),
        ask: (msg, buttons, title) => modal(title || app.opts.appName || '提示', '<div class="ofx-dlg-msg">' + esc(msg).replace(/\n/g, '<br>') + '</div>', buttons || ['确定', '取消']),
        prompt: (msg, def, title) => modal(title || app.opts.appName || '输入', '<label class="ofx-fl">' + esc(msg) + '<input type="text" class="ofx-in" value="' + esc(def || '') + '"></label>', ['确定', '取消'],
          { collect: d => d.querySelector('input').value, cancelIndex: 1 }),
        /* fields: [{ k, label, type:'text'|'number'|'select'|'color'|'check'|'textarea', value, options:[[v,label]], min, max, step }] */
        form(title, fields, opts) {
          opts = opts || {};
          const html = fields.map(f => {
            const v = f.value == null ? '' : f.value;
            if (f.type === 'select') return '<label class="ofx-fl">' + esc(f.label) + '<select class="ofx-in" data-k="' + f.k + '">' + f.options.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
            if (f.type === 'check') return '<label class="ofx-fl ofx-fl-c"><input type="checkbox" data-k="' + f.k + '"' + (v ? ' checked' : '') + '>' + esc(f.label) + '</label>';
            if (f.type === 'textarea') return '<label class="ofx-fl">' + esc(f.label) + '<textarea class="ofx-in" rows="' + (f.rows || 4) + '" data-k="' + f.k + '">' + esc(v) + '</textarea></label>';
            if (f.type === 'note') return '<div class="ofx-note">' + f.html + '</div>';
            return '<label class="ofx-fl">' + esc(f.label) + '<input class="ofx-in" type="' + (f.type || 'text') + '" data-k="' + f.k + '" value="' + esc(v) + '"' +
              (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.step != null ? ' step="' + f.step + '"' : '') + '></label>';
          }).join('');
          return modal(title, '<div class="ofx-form' + (opts.cols ? ' ofx-form-2' : '') + '">' + html + '</div>', opts.buttons || ['确定', '取消'], {
            cancelIndex: (opts.buttons || [0, 1]).length - 1, wide: opts.wide, init: opts.init, validate: opts.validate,
            collect: d => { const o = {}; d.querySelectorAll('[data-k]').forEach(el => { o[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value; }); return o; }
          });
        },
        saveFile: (o) => browse(Object.assign({ mode: 'save' }, o)),
        openFile: (o) => browse(Object.assign({ mode: 'open' }, o)),
        toast(msg) {
          const t = U.h('<div class="ofx-toast">' + esc(msg) + '</div>');
          root.appendChild(t);
          setTimeout(() => t.classList.add('ofx-out'), 1800);
          setTimeout(() => t.remove(), 2300);
        },
        /* 小浮层：锚在某个元素下面；返回 close() */
        popover(anchor, html, opts) {
          opts = opts || {};
          const pop = U.h('<div class="ofx-pop">' + html + '</div>');
          root.appendChild(pop);
          const rr = root.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
          const k = root.offsetWidth ? rr.width / root.offsetWidth : 1;
          let x = (ar.left - rr.left) / k, y = (ar.bottom - rr.top) / k + 2;
          const pw = pop.offsetWidth, ph = pop.offsetHeight;
          if (x + pw > root.offsetWidth - 4) x = Math.max(4, root.offsetWidth - pw - 4);
          if (y + ph > root.offsetHeight - 4) y = Math.max(4, (ar.top - rr.top) / k - ph - 2);
          if (opts.at) { x = opts.at.x; y = opts.at.y; if (x + pw > root.offsetWidth) x = Math.max(0, x - pw); if (y + ph > root.offsetHeight) y = Math.max(0, y - ph); }
          pop.style.left = x + 'px'; pop.style.top = y + 'px';
          let closed = false;
          const close = () => { if (closed) return; closed = true; pop.remove(); root.removeEventListener('pointerdown', outside, true); opts.onClose && opts.onClose(); };
          const outside = e => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); };
          setTimeout(() => root.addEventListener('pointerdown', outside, true), 0);
          pop.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
          pop.close = close;
          return pop;
        },
        closeAll() { stack.slice().forEach(f => f(-1)); root.querySelectorAll('.ofx-pop').forEach(p => p.close ? p.close() : p.remove()); }
      };

      /* ---------- 打开 / 保存 文件浏览框（读 VFS） ---------- */
      function browse(o) {
        const fs = app.fs;
        let dir = o.dir && fs.isDir(o.dir) ? o.dir : (fs.home && fs.isDir(fs.home) ? fs.home : fs.style === 'win' ? 'C:\\' : '/');
        const exts = o.exts || (o.ext ? [o.ext] : null);
        const body = '<div class="ofx-br"><div class="ofx-br-bar"><button class="ofx-btn ofx-br-up" title="上一级">↑</button><input class="ofx-in ofx-br-path"></div>' +
          '<div class="ofx-br-list"></div>' +
          (o.mode === 'save' ? '<label class="ofx-fl ofx-br-name">文件名<input type="text" class="ofx-in" autofocus value="' + esc(o.name || '') + '"></label>' : '') +
          '<div class="ofx-br-types">' + (exts ? '文件类型：' + exts.map(e => '*.' + e).join('; ') : '') + '</div></div>';
        let picked = null;
        return modal(o.title || (o.mode === 'save' ? '另存为' : '打开'), body, [o.mode === 'save' ? '保存' : '打开', '取消'], {
          wide: true, cancelIndex: 1,
          init(d, finish) {
            const list = d.querySelector('.ofx-br-list'), pathIn = d.querySelector('.ofx-br-path');
            const nameIn = d.querySelector('.ofx-br-name input');
            function render() {
              pathIn.value = fs.display ? fs.display(dir) : dir;
              let items = [];
              try { items = fs.list(dir); } catch (e) { items = []; }
              items = items.filter(s => s.isDir || !exts || exts.indexOf(s.ext) >= 0);
              list.innerHTML = items.length ? items.map(s => '<div class="ofx-br-it" data-n="' + esc(s.name) + '" data-d="' + (s.isDir ? 1 : 0) + '">' +
                (s.isDir ? '<span class="ofx-br-fd"></span>' : '<span class="ofx-br-fi">' + (O.fileIcon ? O.fileIcon(O.kindOfExt(s.ext) || app.kind, app.opts.skin, 18) : '') + '</span>') +
                '<span class="ofx-br-nm">' + esc(s.name) + '</span><em>' + (s.isDir ? '文件夹' : U.fmtBytes(s.size || 0)) + '</em></div>').join('')
                : '<div class="ofx-br-empty">此文件夹为空</div>';
            }
            render();
            d.querySelector('.ofx-br-up').addEventListener('click', () => { const p = fs.dirname(dir); if (p && p !== dir) { dir = p; render(); } });
            pathIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (fs.isDir(pathIn.value)) { dir = fs.norm(pathIn.value); render(); } } });
            list.addEventListener('click', e => {
              const it = e.target.closest('.ofx-br-it'); if (!it) return;
              list.querySelectorAll('.ofx-sel').forEach(x => x.classList.remove('ofx-sel')); it.classList.add('ofx-sel');
              if (it.dataset.d === '1') { if (it.dataset.clicked) { dir = fs.norm(it.dataset.n, dir); render(); } else { it.dataset.clicked = 1; setTimeout(() => { delete it.dataset.clicked; }, 450); } return; }
              picked = fs.norm(it.dataset.n, dir);
              if (nameIn) nameIn.value = it.dataset.n;
              if (it.dataset.clicked) finish(0); else { it.dataset.clicked = 1; setTimeout(() => { delete it.dataset.clicked; }, 450); }
            });
          },
          collect(d) {
            if (o.mode === 'open') return picked;
            let n = d.querySelector('.ofx-br-name input').value.trim();
            if (!n) return '';
            if (o.ext && !new RegExp('\\.' + o.ext + '$', 'i').test(n)) n += '.' + o.ext;
            return fs.norm(n, dir);
          },
          validate(v) {
            if (!v) return o.mode === 'open' ? '请选择一个文件。' : '请输入文件名。';
            if (/[\\/:*?"<>|]/.test(fs.basename(v))) return '文件名不能包含 \\ / : * ? " < > |';
            return null;
          }
        }).then(async p => {
          if (p && o.mode === 'save' && fs.exists(p) && p !== app.path) {
            const r = await dlg.ask(fs.basename(p) + ' 已存在。\n要替换它吗？', ['是', '否']);
            if (r !== 0) return browse(o);
          }
          return p;
        });
      }
    }
  };
})();
