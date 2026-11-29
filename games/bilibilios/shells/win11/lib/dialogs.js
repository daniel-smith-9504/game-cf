/* ===========================================================
   Win11 · 界面组件（二）：对话框
   NS.createDialogs(sys) → { dialog, msgbox, prompt, fileDialog }
   msgbox({ title, text, inst, icon:'info|warn|error|question|shield', buttons, def, owner, check }) → Promise<按钮文字|null>
   fileDialog({ mode:'open'|'save', title, dir, name, filters:[{ name, ext:[...] }], owner }) → Promise<路径|null>
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const DLG_ICON = {
    info: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="14" fill="#0f6cbd"/><circle cx="16" cy="9.5" r="2" fill="#fff"/><rect x="14.4" y="13" width="3.2" height="11" rx="1.6" fill="#fff"/></svg>',
    question: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="14" fill="#0f6cbd"/><path d="M11.8 12.4a4.2 4.2 0 1 1 6 3.8c-1.2.6-1.8 1.4-1.8 2.7v.8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="16" cy="23.6" r="1.8" fill="#fff"/></svg>',
    warn: '<svg viewBox="0 0 32 32" width="32" height="32"><path d="M14.2 4.2a2 2 0 0 1 3.6 0l11.6 22a2 2 0 0 1-1.8 2.9H4.4a2 2 0 0 1-1.8-2.9z" fill="#f7c600"/><rect x="14.5" y="11" width="3" height="9.5" rx="1.5" fill="#1b1b1b"/><circle cx="16" cy="24.3" r="1.8" fill="#1b1b1b"/></svg>',
    error: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="14" fill="#c42b1c"/><path d="M11 11l10 10M21 11L11 21" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 32 32" width="32" height="32"><path d="M16 3l11 4v8c0 7-4.6 11.6-11 14-6.4-2.4-11-7-11-14V7z" fill="#0f6cbd"/><path d="M16 3v26c6.4-2.4 11-7 11-14V7z" fill="#f7c600"/></svg>'
  };
  NS.DLG_ICON = DLG_ICON;

  NS.createDialogs = function (sys) {
    function dialog(o) {
      return new Promise(resolve => {
        let closed = false;
        const done = v => { if (closed) return; closed = true; win.close(true); resolve(v); };
        const win = sys.wm.open({
          app: o.app || '_dialog', title: o.title || '', icon: '', w: o.w || 420, h: o.h || 200,
          resizable: !!o.resizable, minimizable: false, maximizable: !!o.resizable, owner: o.owner || null, modal: !!o.owner,
          cls: 'w11-win w11-dialog' + (o.cls ? ' ' + o.cls : ''), center: true, noTask: !o.task, dialog: true,
          render(body, w) { body.classList.add('w11-solid'); o.render(body, w, done); },
          onClose() { if (!closed) { closed = true; resolve(o.cancelValue === undefined ? null : o.cancelValue); } }
        });
        if (o.autoHeight !== false) fit(win);
      });
    }
    function fit(win) {
      const dlg = win.body.firstElementChild; if (!dlg) return;
      dlg.style.height = 'auto';
      const need = dlg.offsetHeight + 32;
      dlg.style.height = '';
      const b = sys.wm.bounds(), r = win.getRect();
      win.setRect({ h: need, y: win.owner ? win.owner.rect.y + Math.max(30, (win.owner.rect.h - need) / 3) : Math.max(b.y, b.y + (b.h - need) / 2.4), x: win.owner ? win.owner.rect.x + (win.owner.rect.w - r.w) / 2 : r.x });
    }
    function msgbox(o) {
      if (typeof o === 'string') o = { text: o };
      const btns = o.buttons || ['确定'];
      return dialog({
        title: o.title || 'Windows', owner: o.owner, w: o.w || Math.min(560, Math.max(380, 160 + Math.min(380, (o.text || '').length * 7))),
        cancelValue: btns.indexOf('取消') >= 0 ? '取消' : (btns.length === 1 ? btns[0] : null),
        render(body, win, done) {
          body.innerHTML = '<div class="w11-dlg"><div class="dm">' + (o.icon && DLG_ICON[o.icon] ? '<div class="di">' + DLG_ICON[o.icon] + '</div>' : '') +
            '<div class="dt">' + (o.inst ? '<div class="inst">' + esc(o.inst) + '</div>' : '') + '<div class="dtx">' + (o.html || esc(o.text || '')) + '</div></div></div>' +
            '<div class="db">' + (o.check ? '<label class="w11-check"><input type="checkbox"><i></i>' + esc(o.check) + '</label>' : '') +
            btns.map((b, i) => '<button class="w11-btn' + (i === (o.def || 0) ? ' accent' : '') + '" data-b="' + i + '">' + esc(b) + '</button>').join('') + '</div></div>';
          body.querySelectorAll('button[data-b]').forEach(b => b.addEventListener('click', () => {
            const cb = body.querySelector('.w11-check input');
            if (cb && o.onCheck) o.onCheck(cb.checked);
            done(btns[+b.getAttribute('data-b')]);
          }));
          setTimeout(() => { const d = body.querySelector('button.accent'); d && d.focus(); }, 30);
          body.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); win.close(); } });
        }
      });
    }
    function prompt(o) {
      return dialog({
        title: o.title || '', owner: o.owner, w: o.w || 400,
        render(body, win, done) {
          body.innerHTML = '<div class="w11-dlg"><div class="dm col"><div class="dtx">' + esc(o.text || '') + '</div><input class="w11-input" type="' + (o.password ? 'password' : 'text') + '" placeholder="' + esc(o.placeholder || '') + '"></div>' +
            '<div class="db"><button class="w11-btn accent" data-ok>' + esc(o.ok || '确定') + '</button><button class="w11-btn" data-no>取消</button></div></div>';
          const inp = body.querySelector('input'); inp.value = o.value || '';
          body.querySelector('[data-ok]').onclick = () => done(inp.value);
          body.querySelector('[data-no]').onclick = () => done(null);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); });
          setTimeout(() => { inp.focus(); inp.select(); }, 30);
        }
      });
    }

    /* ---------------- 打开 / 另存为 ---------------- */
    function fileDialog(o) {
      o = o || {};
      const fs = sys.fs, F = NS.files;
      const save = o.mode === 'save';
      let dir = o.dir && fs.isDir(o.dir) ? fs.norm(o.dir) : F.P.docs;
      const filters = o.filters || [{ name: '所有文件 (*.*)', ext: [] }];
      let filter = 0;
      return dialog({
        title: o.title || (save ? '另存为' : '打开'), owner: o.owner, w: 820, h: 520, resizable: true, autoHeight: false, cls: 'w11-filedlg',
        render(body, win, done) {
          body.innerHTML =
            '<div class="fd"><div class="fd-top"><button class="w11-ib fd-back" data-tip="后退">' + NS.gl('back') + '</button><button class="w11-ib fd-up" data-tip="上移一级">' + NS.gl('up') + '</button>' +
            '<div class="fd-addr"><span class="fd-ai"></span><input class="fd-path"></div><div class="fd-search">' + NS.gl('search', 14) + '<input placeholder="搜索"></div></div>' +
            '<div class="fd-cmd"><button class="w11-cb" data-act="newdir">' + NS.gl('new-folder') + '新建文件夹</button></div>' +
            '<div class="fd-split"><div class="fd-nav"></div><div class="fd-list"><div class="fd-hd"><span>名称</span><span>修改日期</span><span>类型</span><span>大小</span></div><div class="fd-rows"></div></div></div>' +
            '<div class="fd-bottom"><label>文件名(N):</label><input class="w11-input fd-name" type="text"><select class="w11-select fd-type">' +
            filters.map((f, i) => '<option value="' + i + '">' + esc(f.name) + '</option>').join('') + '</select>' +
            '<div class="fd-btns"><button class="w11-btn accent fd-ok">' + (save ? '保存(S)' : '打开(O)') + '</button><button class="w11-btn fd-no">取消</button></div></div></div>';
          const q = s => body.querySelector(s);
          const nameIn = q('.fd-name'), rows = q('.fd-rows'), pathIn = q('.fd-path');
          if (o.name) nameIn.value = o.name;
          const nav = [['主页', '::home', 'home'], ['桌面', F.P.desktop, 'desktop-folder'], ['下载', F.P.downloads, 'downloads'], ['文档', F.P.docs, 'docs'], ['图片', F.P.pics, 'pics'], ['音乐', F.P.music, 'music'], ['视频', F.P.videos, 'videos'], ['本地磁盘 (C:)', 'C:', 'drive-c']];
          q('.fd-nav').innerHTML = nav.map(n => '<div class="fd-ni" data-p="' + esc(n[1]) + '">' + NS.icon(n[2], 16) + '<span>' + esc(n[0]) + '</span></div>').join('');
          const hist = [];
          function matches(st) { if (st.isDir) return true; const f = filters[filter]; return !f.ext || !f.ext.length || f.ext.indexOf(st.ext) >= 0; }
          function render() {
            pathIn.value = fs.display(dir);
            q('.fd-ai').innerHTML = NS.icon(F.folderIcon(dir), 16);
            let items = [];
            try { items = fs.list(dir).filter(s => s.name !== '$Recycle.Bin' && matches(s)); } catch (e) {}
            const kw = q('.fd-search input').value.trim().toLowerCase();
            if (kw) items = items.filter(s => s.name.toLowerCase().indexOf(kw) >= 0);
            rows.innerHTML = items.map(s => '<div class="fd-row" data-n="' + esc(s.name) + '" data-d="' + (s.isDir ? 1 : 0) + '"><span>' + NS.icon(F.iconOf(s, fs), 16) + esc(F.shownName(s, sys.prefs().showExt)) + '</span><span>' + F.fmtDate(s.mtime) + '</span><span>' + esc(F.typeOf(s).name) + '</span><span>' + (s.isDir ? '' : F.fmtSizeKB(s.size)) + '</span></div>').join('') ||
              '<div class="fd-empty">此文件夹为空。</div>';
            q('.fd-nav').querySelectorAll('.fd-ni').forEach(n => n.classList.toggle('sel', n.getAttribute('data-p') !== '::home' && fs.norm(n.getAttribute('data-p')).toLowerCase() === dir.toLowerCase()));
            q('.fd-back').disabled = !hist.length;
          }
          function go(p, noHist) { if (p === '::home') p = F.HOME; if (fs.isDir(p)) { if (!noHist) hist.push(dir); dir = fs.norm(p); render(); } }
          function confirm() {
            const n = nameIn.value.trim(); if (!n) return;
            let p = /^[a-z]:/i.test(n) ? fs.norm(n) : fs.norm(n, dir);
            if (fs.isDir(p)) { go(p); nameIn.value = ''; return; }
            if (save) {
              const f = filters[filter];
              if (f.ext && f.ext.length && !/\.[^\\.]+$/.test(n)) p += '.' + f.ext[0];
              if (!fs.isDir(fs.dirname(p))) { msgbox({ title: o.title || '另存为', icon: 'error', text: '路径不存在。\n请检查路径，然后重试。', owner: win }); return; }
              if (fs.exists(p)) { msgbox({ title: '确认另存为', icon: 'warn', text: fs.basename(p) + ' 已存在。\n要替换它吗？', buttons: ['是(Y)', '否(N)'], def: 1, owner: win }).then(r => { if (r === '是(Y)') done(p); }); return; }
              done(p);
            } else {
              if (!fs.isFile(p)) { msgbox({ title: '打开', icon: 'warn', text: fs.basename(p) + '\n找不到文件。\n请检查文件名是否正确，然后重试。', owner: win }); return; }
              done(p);
            }
          }
          rows.addEventListener('click', e => {
            const r = e.target.closest('.fd-row'); if (!r) return;
            rows.querySelectorAll('.fd-row').forEach(x => x.classList.toggle('sel', x === r));
            if (r.getAttribute('data-d') !== '1') nameIn.value = r.getAttribute('data-n');
          });
          rows.addEventListener('dblclick', e => {
            const r = e.target.closest('.fd-row'); if (!r) return;
            const p = fs.norm(r.getAttribute('data-n'), dir);
            if (r.getAttribute('data-d') === '1') go(p); else { nameIn.value = r.getAttribute('data-n'); confirm(); }
          });
          q('.fd-nav').addEventListener('click', e => { const n = e.target.closest('.fd-ni'); if (n) go(n.getAttribute('data-p')); });
          q('.fd-up').onclick = () => { const p = fs.dirname(dir); if (p && p.toLowerCase() !== dir.toLowerCase()) go(p); };
          q('.fd-back').onclick = () => { if (hist.length) go(hist.pop(), true); };
          pathIn.addEventListener('keydown', e => { if (e.key === 'Enter') { if (fs.isDir(pathIn.value)) go(pathIn.value); else msgbox({ title: o.title || '打开', icon: 'error', text: 'Windows 找不到“' + pathIn.value + '”。请检查拼写并重试。', owner: win }); } });
          q('.fd-search input').addEventListener('input', render);
          q('.fd-type').onchange = e => { filter = +e.target.value; render(); };
          q('.fd-ok').onclick = confirm;
          q('.fd-no').onclick = () => done(null);
          nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') confirm(); if (e.key === 'Escape') done(null); });
          q('[data-act="newdir"]').onclick = () => { const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.norm(n, dir)); render(); };
          render();
          setTimeout(() => { nameIn.focus(); const v = nameIn.value; const d = v.lastIndexOf('.'); nameIn.setSelectionRange(0, d > 0 ? d : v.length); }, 40);
        }
      });
    }
    return { dialog, fit, msgbox, prompt, fileDialog, icons: DLG_ICON };
  };
})();
