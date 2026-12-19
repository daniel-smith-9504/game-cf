/* ===========================================================
   Win10 · 对话框：dialog / msgbox / prompt / fileDialog / cdialog（UWP 内容对话框）
   NS.uiDialogs(sys, ui) 把这些方法挂到 ui 上
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  NS.uiDialogs = function (sys, ui) {
    const DLG_ICONS = NS.DLG_ICONS;

    /* 通用 Win32 对话框窗口：o = { title, w, h, owner, render(body, win, done), resizable, cancelValue, cls, autoHeight } */
    function dialog(o) {
      return new Promise(resolve => {
        let closed = false;
        const done = v => { if (closed) return; closed = true; win.close(true); resolve(v); };
        const win = sys.wm.open({
          app: o.app || '_dialog', title: o.title || '', icon: o.icon || '', w: o.w || 380, h: o.h || 170,
          resizable: !!o.resizable, minimizable: false, maximizable: !!o.resizable, owner: o.owner || null, modal: !!o.owner,
          cls: 'w10-dialog' + (o.cls ? ' ' + o.cls : ''), center: !o.owner, dialog: true, noTask: !o.task,
          render(body, w) { o.render(body, w, done); },
          onClose() { if (!closed) { closed = true; resolve(o.cancelValue === undefined ? null : o.cancelValue); } }
        });
        if (o.autoHeight !== false) fit(win);
      });
    }
    function fit(win) {
      const dlg = win.body.firstElementChild; if (!dlg) return;
      dlg.style.height = 'auto';
      const need = dlg.offsetHeight + 31 + 2;
      dlg.style.height = '';
      const r = win.getRect(), b = sys.wm.bounds();
      win.setRect({ h: need, y: win.owner ? r.y : Math.max(b.y, b.y + (b.h - need) / 2.4) });
    }
    /* 消息框：msgbox({ title, text, inst, icon, buttons, def, owner, check }) → Promise<按钮文字|null> */
    function msgbox(o) {
      if (typeof o === 'string') o = { text: o };
      const btns = o.buttons || ['确定'];
      return dialog({
        title: o.title || 'Windows', owner: o.owner, w: o.w || Math.min(520, Math.max(360, 150 + Math.min(370, (o.text || '').length * 7))),
        cancelValue: btns.indexOf('取消') >= 0 ? '取消' : (btns.length === 1 ? btns[0] : null),
        render(body, win, done) {
          body.innerHTML = '<div class="w10-dlg"><div class="w10-dlg-main">' + (o.icon && DLG_ICONS[o.icon] ? '<div class="di">' + DLG_ICONS[o.icon] + '</div>' : '') +
            '<div class="dt">' + (o.inst ? '<div class="inst">' + esc(o.inst) + '</div>' : '') + (o.html || esc(o.text || '')) + '</div></div>' +
            '<div class="w10-dlg-btns">' + (o.check ? '<label class="chk"><input type="checkbox">' + esc(o.check) + '</label>' : '') +
            btns.map((b, i) => '<button class="w10-btn' + (i === (o.def || 0) ? ' default' : '') + '" data-b="' + i + '">' + esc(b) + '</button>').join('') + '</div></div>';
          body.querySelectorAll('button[data-b]').forEach(b => b.addEventListener('click', () => {
            const cb = body.querySelector('.chk input'); if (cb && o.onCheck) o.onCheck(cb.checked);
            done(btns[+b.getAttribute('data-b')]);
          }));
          setTimeout(() => { const d = body.querySelector('button.default'); d && d.focus(); }, 30);
          body.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); win.close(); } });
        }
      });
    }
    function prompt(o) {
      return dialog({
        title: o.title || '', owner: o.owner, w: o.w || 400,
        render(body, win, done) {
          body.innerHTML = '<div class="w10-dlg"><div class="w10-dlg-main col"><div>' + esc(o.text || '') + '</div><input type="' + (o.password ? 'password' : 'text') + '" class="w10-input"></div>' +
            '<div class="w10-dlg-btns"><button class="w10-btn default" data-ok>确定</button><button class="w10-btn" data-no>取消</button></div></div>';
          const inp = body.querySelector('input'); inp.value = o.value || '';
          body.querySelector('[data-ok]').onclick = () => done(inp.value);
          body.querySelector('[data-no]').onclick = () => done(null);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); });
          setTimeout(() => { inp.focus(); inp.select(); }, 30);
        }
      });
    }

    /* UWP 内容对话框（盖在某个容器上，默认整个屏幕）：cdialog({ title, html, text, primary, secondary, close, container, onOpen(el) }) → Promise<'primary'|'secondary'|'close'> */
    function cdialog(o) {
      return new Promise(resolve => {
        const cont = o.container || sys.overlay;
        const dark = o.dark != null ? o.dark : sys.appDark();
        const el = h('<div class="w10-cdlg-bg' + (dark ? ' dark' : '') + '"><div class="w10-cdlg"><div class="cd-t">' + esc(o.title || '') + '</div><div class="cd-c">' + (o.html || esc(o.text || '')) + '</div>' +
          '<div class="cd-b">' + (o.primary ? '<button class="w10-btn accent" data-r="primary">' + esc(o.primary) + '</button>' : '') +
          (o.secondary ? '<button class="w10-btn" data-r="secondary">' + esc(o.secondary) + '</button>' : '') +
          (o.close ? '<button class="w10-btn" data-r="close">' + esc(o.close) + '</button>' : '') + '</div></div></div>');
        cont.appendChild(el);
        const fin = r => {
          if (r === 'primary' && o.validate && o.validate(el) === false) return;
          el.remove(); resolve(r);
        };
        el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) fin(b.getAttribute('data-r')); });
        el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fin('close'); } if (e.key === 'Enter' && o.primary && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); fin('primary'); } });
        if (o.onOpen) o.onOpen(el.querySelector('.w10-cdlg'));
        setTimeout(() => { const f = el.querySelector('input,select,textarea,.w10-btn.accent,.w10-btn'); f && f.focus(); }, 30);
      });
    }

    /* ================= 文件对话框（打开 / 另存为） ================= */
    function fileDialog(o) {
      o = o || {};
      const fs = sys.fs, F = NS.files;
      const save = o.mode === 'save';
      let dir = o.dir && fs.isDir(o.dir) ? fs.norm(o.dir) : F.P.docs;
      const filters = o.filters || [{ name: '所有文件 (*.*)', ext: [] }];
      let filter = 0;
      const hist = [];
      return dialog({
        title: o.title || (save ? '另存为' : '打开'), owner: o.owner, w: 760, h: 500, resizable: true, autoHeight: false, cls: 'w10-filedlg',
        render(body, win, done) {
          body.innerHTML = '<div class="fd">' +
            '<div class="fd-top"><button class="fd-nb fd-back" data-tip="返回">' + NS.g('back', 14) + '</button><button class="fd-nb fd-up" data-tip="上移到上一级">' + NS.g('up', 14) + '</button>' +
            '<div class="fd-addr"><span class="fd-ai"></span><input class="fd-path"></div><div class="fd-search">' + NS.g('search', 13) + '<input placeholder="搜索"></div></div>' +
            '<div class="fd-cmd"><span class="fd-cb" data-act="newdir">新建文件夹</span></div>' +
            '<div class="fd-split"><div class="fd-nav"></div><div class="fd-list"><div class="fd-hd"><span>名称</span><span>修改日期</span><span>类型</span><span>大小</span></div><div class="fd-rows"></div></div></div>' +
            '<div class="fd-bottom"><label>文件名(N):</label><input class="fd-name w10-input" type="text"><select class="fd-type w10-select">' +
            filters.map((f, i) => '<option value="' + i + '">' + esc(f.name) + '</option>').join('') + '</select>' +
            '<div class="fd-btns"><button class="w10-btn default fd-ok">' + (save ? '保存(S)' : '打开(O)') + '</button><button class="w10-btn fd-no">取消</button></div></div></div>';
          const q = s => body.querySelector(s);
          const nameIn = q('.fd-name'), rows = q('.fd-rows'), pathIn = q('.fd-path');
          if (o.name) nameIn.value = o.name;
          const nav = [['快速访问', null, 'quick'], ['桌面', F.P.desktop, 'folder-desktop'], ['下载', F.P.downloads, 'folder-downloads'], ['文档', F.P.docs, 'folder-docs'], ['图片', F.P.pics, 'folder-pics'],
            ['此电脑', null, 'thispc'], ['3D 对象', F.P.objects, 'folder-3d'], ['视频', F.P.videos, 'folder-videos'], ['音乐', F.P.music, 'folder-music'], ['本地磁盘 (C:)', 'C:', 'drive-c'], ['新加卷 (D:)', 'D:', 'drive']];
          q('.fd-nav').innerHTML = nav.map(n => n[1] ? '<div class="fd-ni" data-p="' + esc(n[1]) + '">' + NS.icon(n[2], 16) + '<span>' + esc(n[0]) + '</span></div>' : '<div class="fd-ng">' + NS.icon(n[2], 16) + '<span>' + esc(n[0]) + '</span></div>').join('');
          function matches(st) {
            if (st.isDir) return true;
            const f = filters[filter]; if (!f.ext || !f.ext.length) return true;
            return f.ext.indexOf(st.ext) >= 0;
          }
          function render() {
            pathIn.value = fs.display(dir);
            q('.fd-ai').innerHTML = NS.icon(F.folderIcon(dir), 16);
            let items = [];
            try { items = fs.list(dir).filter(s => s.name !== '$Recycle.Bin' && matches(s)); } catch (e) {}
            const kw = q('.fd-search input').value.trim().toLowerCase();
            if (kw) items = items.filter(s => s.name.toLowerCase().indexOf(kw) >= 0);
            rows.innerHTML = items.map(s => '<div class="fd-row" data-n="' + esc(s.name) + '" data-d="' + (s.isDir ? 1 : 0) + '"><span>' + NS.icon(F.iconOf(s, fs), 16) + esc(F.shownName(s, sys.showExt())) + '</span>' +
              '<span>' + F.fmtDate(s.mtime) + '</span><span>' + esc(F.typeOf(s).name) + '</span><span>' + (s.isDir ? '' : F.fmtSizeKB(s.size)) + '</span></div>').join('') || '<div class="fd-empty">没有与搜索条件匹配的项。</div>';
            q('.fd-nav').querySelectorAll('.fd-ni').forEach(n => n.classList.toggle('sel', fs.norm(n.getAttribute('data-p')).toLowerCase() === dir.toLowerCase()));
          }
          function go(p, noHist) { if (fs.isDir(p)) { if (!noHist) hist.push(dir); dir = fs.norm(p); render(); } }
          function confirm() {
            const n = nameIn.value.trim(); if (!n) return;
            let p = /^[a-z]:/i.test(n) ? fs.norm(n) : fs.norm(n, dir);
            if (fs.isDir(p)) { go(p); nameIn.value = ''; return; }
            if (save) {
              const f = filters[filter];
              if (f.ext && f.ext.length && !/\.[^\\.]+$/.test(n)) p += '.' + f.ext[0];
              if (!fs.isDir(fs.dirname(p))) { msgbox({ title: o.title || '另存为', icon: 'error', text: '路径不存在。\n请检查路径，然后重试。', owner: win }); return; }
              if (fs.exists(p)) { msgbox({ title: '确认另存为', icon: 'warn', text: fs.basename(p) + ' 已存在。\n要替换它吗?', buttons: ['是(Y)', '否(N)'], def: 1, owner: win }).then(r => { if (r === '是(Y)') done(p); }); return; }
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
            if (r.getAttribute('data-d') === '1') go(fs.norm(r.getAttribute('data-n'), dir)); else { nameIn.value = r.getAttribute('data-n'); confirm(); }
          });
          q('.fd-nav').addEventListener('click', e => { const n = e.target.closest('.fd-ni'); if (n) go(n.getAttribute('data-p')); });
          q('.fd-up').onclick = () => { const p = fs.dirname(dir); if (p && p.toLowerCase() !== dir.toLowerCase()) go(p); };
          q('.fd-back').onclick = () => { const p = hist.pop(); if (p) go(p, true); };
          pathIn.addEventListener('keydown', e => { if (e.key === 'Enter') { if (fs.isDir(pathIn.value)) go(pathIn.value); else msgbox({ title: o.title || '打开', icon: 'error', text: 'Windows 找不到“' + pathIn.value + '”。请检查拼写并重试。', owner: win }); } });
          q('.fd-search input').addEventListener('input', render);
          q('.fd-type').onchange = e => { filter = +e.target.value; render(); };
          q('.fd-ok').onclick = confirm;
          q('.fd-no').onclick = () => done(null);
          nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') confirm(); if (e.key === 'Escape') done(null); });
          q('[data-act="newdir"]').onclick = () => { const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.norm(n, dir)); render(); };
          render();
          setTimeout(() => { nameIn.focus(); const v = nameIn.value, d = v.lastIndexOf('.'); nameIn.setSelectionRange(0, d > 0 ? d : v.length); }, 40);
        }
      });
    }

    Object.assign(ui, { dialog, fit, msgbox, prompt, cdialog, fileDialog });
  };
})();
