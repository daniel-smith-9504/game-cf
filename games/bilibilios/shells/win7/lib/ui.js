/* ===========================================================
   Win7 · 界面组件：右键菜单 / 菜单栏 / 提示 / 消息框 / 输入框 / 文件对话框
   const ui = NS.createUI(sys)   —— 每次 mount 创建，状态在闭包里
   菜单项：{ label, icon, key, action, disabled, checked, radio, bold, sub:[...] } 或 '-'
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc } = OSSim.u;

  /* 消息框图标（自绘） */
  const DLG_ICONS = {
    info: '<svg viewBox="0 0 32 32" width="32" height="32"><defs><radialGradient id="a" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#9fd8ff"/><stop offset=".55" stop-color="#2a7fd6"/><stop offset="1" stop-color="#0b3f8c"/></radialGradient></defs><circle cx="16" cy="16" r="14.5" fill="url(#a)" stroke="#0a3772"/><circle cx="16" cy="9" r="2.3" fill="#fff"/><path d="M13 13.5h4.6v9.5h2v2.5h-7.4v-2.5h1.9v-7h-1.1z" fill="#fff"/><ellipse cx="16" cy="9" rx="11" ry="6" fill="#fff" opacity=".18"/></svg>',
    question: '<svg viewBox="0 0 32 32" width="32" height="32"><defs><radialGradient id="a" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#9fd8ff"/><stop offset=".55" stop-color="#2a7fd6"/><stop offset="1" stop-color="#0b3f8c"/></radialGradient></defs><circle cx="16" cy="16" r="14.5" fill="url(#a)" stroke="#0a3772"/><path d="M11.5 12.2q0-4.4 4.7-4.4 4.6 0 4.6 4 0 2.6-2.8 4-1.2.6-1.2 2.4v.7h-2.6v-1q0-2.7 2.1-3.8 1.6-.9 1.6-2.1 0-1.7-1.8-1.7-1.9 0-1.9 1.9z" fill="#fff"/><circle cx="15.6" cy="23" r="1.9" fill="#fff"/></svg>',
    warn: '<svg viewBox="0 0 32 32" width="32" height="32"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#f4b400"/></linearGradient></defs><path d="M16 2.5 30.5 28.5H1.5z" fill="url(#a)" stroke="#9a6a00" stroke-linejoin="round"/><path d="M14.4 10.5h3.2l-.6 10h-2z" fill="#222"/><circle cx="16" cy="24" r="1.8" fill="#222"/></svg>',
    error: '<svg viewBox="0 0 32 32" width="32" height="32"><defs><radialGradient id="a" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a8a"/><stop offset=".55" stop-color="#e2321c"/><stop offset="1" stop-color="#8a1206"/></radialGradient></defs><circle cx="16" cy="16" r="14.5" fill="url(#a)" stroke="#6a0e04"/><path d="M10.5 10.5l11 11m0-11-11 11" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 32 32" width="32" height="32"><path d="M16 2 28 6v9q0 10-12 15Q4 25 4 15V6z" fill="#1b7fd8" stroke="#0b3f8c"/><path d="M16 2v13H4V6zM16 15h12q0 10-12 15z" fill="#fdbb13"/></svg>'
  };

  NS.createUI = function (sys) {
    const root = sys.root;
    const layer = sys.overlay;
    const scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
    function local(cx, cy) { const r = root.getBoundingClientRect(), s = scale(); return { x: (cx - r.left) / s, y: (cy - r.top) / s }; }
    function rectOf(el) { const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(), s = scale(); return { x: (r.left - rr.left) / s, y: (r.top - rr.top) / s, w: r.width / s, h: r.height / s }; }
    function place(el, x, y, o) {
      o = o || {};
      el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden';
      (o.container || layer).appendChild(el);
      const W = root.clientWidth, H = root.clientHeight, w = el.offsetWidth, hh = el.offsetHeight;
      if (x + w > W) x = o.flipX != null ? o.flipX - w : W - w;
      if (y + hh > H) y = o.flipY != null ? o.flipY - hh : H - hh;
      el.style.left = Math.round(Math.max(0, x)) + 'px'; el.style.top = Math.round(Math.max(0, y)) + 'px'; el.style.visibility = '';
    }

    /* ================= 菜单 ================= */
    let stack = [];      // [{ el, items, hot, sub, timer, opts }]
    let gl = null;
    function closeMenus() {
      const top = stack[0];
      stack.splice(0).forEach(m => { clearTimeout(m.timer); m.el.remove(); });
      if (gl) { gl(); gl = null; }
      if (top && top.opts.onClose) top.opts.onClose();
    }
    function closeFrom(level) {
      stack.splice(level).forEach(m => { clearTimeout(m.timer); m.el.remove(); });
    }
    function norm(items) { return (typeof items === 'function' ? items() : items || []).filter(x => x != null && x !== false); }
    function buildMenu(items, level, opts) {
      const el = h('<div class="w7-menu" tabindex="-1"></div>');
      items.forEach((it, i) => {
        if (it === '-') { el.appendChild(h('<div class="ms"></div>')); return; }
        if (it.header) { el.appendChild(h('<div class="mh">' + esc(it.header) + '</div>')); return; }
        const cls = ['mi'];
        if (it.disabled) cls.push('dis'); if (it.sub) cls.push('sub'); if (it.bold) cls.push('bold');
        if (it.checked && it.radio) cls.push('rad'); else if (it.checked) cls.push('chk');
        const mi = h('<div class="' + cls.join(' ') + '" data-i="' + i + '"><span class="mic">' + (it.icon || '') + '</span><span class="ml">' + esc(it.label) + '</span>' + (it.key ? '<span class="mk">' + esc(it.key) + '</span>' : '') + '</div>');
        el.appendChild(mi);
      });
      const m = { el, items, hot: -1, level, timer: null, opts };
      el.addEventListener('pointerover', e => {
        const mi = e.target.closest('.mi'); if (!mi) return;
        const i = +mi.getAttribute('data-i'); setHot(m, i);
        clearTimeout(m.timer);
        m.timer = setTimeout(() => { const it = items[i]; if (it.sub && !it.disabled) openSub(m, i); else closeFrom(level + 1); }, 280);
      });
      el.addEventListener('pointerdown', e => e.preventDefault());
      el.addEventListener('click', e => { const mi = e.target.closest('.mi'); if (!mi) return; activate(m, +mi.getAttribute('data-i')); });
      el.addEventListener('contextmenu', e => e.preventDefault());
      return m;
    }
    function setHot(m, i) {
      m.hot = i;
      m.el.querySelectorAll('.mi').forEach(x => x.classList.toggle('hot', +x.getAttribute('data-i') === i));
    }
    function openSub(m, i) {
      const it = m.items[i]; if (!it.sub) return;
      if (stack[m.level + 1] && stack[m.level + 1].parentIdx === i) return;
      closeFrom(m.level + 1);
      const items = norm(it.sub);
      const sm = buildMenu(items, m.level + 1, m.opts); sm.parentIdx = i;
      const mi = m.el.querySelector('.mi[data-i="' + i + '"]');
      const r = rectOf(mi), pr = rectOf(m.el);
      place(sm.el, pr.x + pr.w - 3, r.y - 3, { flipX: pr.x + 3 });
      stack.push(sm);
      return sm;
    }
    function activate(m, i) {
      const it = m.items[i]; if (!it || it.disabled) return;
      if (it.sub) { const sm = openSub(m, i); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); return; }
      closeMenus();
      if (it.action) setTimeout(() => it.action(), 0);
    }
    function firstEnabled(items, from, dir) {
      for (let k = 0, i = from; k < items.length; k++, i = (i + dir + items.length) % items.length) {
        const it = items[i]; if (it !== '-' && !it.header && !it.disabled) return i;
      }
      return -1;
    }
    function menu(items, pos, opts) {
      closeMenus();
      opts = opts || {};
      items = norm(items);
      if (!items.length) return closeMenus;
      const m = buildMenu(items, 0, opts);
      const ct = pos.container;   // 登录/安全屏等盖在 overlay 之上的画面：菜单挂到该画面里
      if (pos.anchor) {
        const r = rectOf(pos.anchor);
        if (pos.side === 'right') place(m.el, r.x + r.w, r.y, { flipX: r.x, container: ct });
        else if (pos.side === 'top') place(m.el, r.x, r.y - 9999, { container: ct }), (m.el.style.top = Math.max(0, r.y - m.el.offsetHeight) + 'px');
        else place(m.el, r.x, r.y + r.h, { flipY: r.y, container: ct });
      } else place(m.el, pos.x, pos.y, { flipX: pos.x, flipY: pos.y, container: ct });
      stack.push(m);
      if (opts.keyboard) setHot(m, firstEnabled(items, 0, 1));
      const down = e => { if (!stack.some(s => s.el.contains(e.target)) && !(opts.keep && opts.keep.contains(e.target))) closeMenus(); };
      const key = e => {
        if (!stack.length) return;
        const top = stack[stack.length - 1];
        const k = e.key;
        if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (stack.length > 1) closeFrom(stack.length - 1); else closeMenus(); }
        else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const d = k === 'ArrowDown' ? 1 : -1; setHot(top, firstEnabled(top.items, top.hot < 0 ? (d > 0 ? 0 : top.items.length - 1) : (top.hot + d + top.items.length) % top.items.length, d)); }
        else if (k === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (top.hot >= 0 && top.items[top.hot].sub) { const sm = openSub(top, top.hot); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); } else if (opts.onRight) opts.onRight(); }
        else if (k === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (stack.length > 1) closeFrom(stack.length - 1); else if (opts.onLeft) opts.onLeft(); }
        else if (k === 'Enter') { e.preventDefault(); e.stopPropagation(); if (top.hot >= 0) activate(top, top.hot); }
        else if (k.length === 1) {
          // 访问键：(V) 之类
          const up = k.toUpperCase();
          const idx = top.items.findIndex(it => it !== '-' && it.label && it.label.indexOf('(' + up + ')') >= 0 && !it.disabled);
          if (idx >= 0) { e.preventDefault(); e.stopPropagation(); activate(top, idx); }
        }
      };
      const ctxm = e => { if (!stack.some(s => s.el.contains(e.target))) closeMenus(); };
      setTimeout(() => {
        document.addEventListener('pointerdown', down, true);
        document.addEventListener('keydown', key, true);
        window.addEventListener('blur', closeMenus);
      }, 0);
      gl = () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key, true); window.removeEventListener('blur', closeMenus); };
      void ctxm;
      return closeMenus;
    }
    const menuOpen = () => stack.length > 0;

    /* ================= 菜单栏 ================= */
    function menubar(container, spec) {
      const bar = h('<div class="w7-menubar"></div>');
      let open = -1;
      spec.forEach((s, i) => { const b = h('<div class="mb" data-i="' + i + '">' + esc(s.label) + '</div>'); bar.appendChild(b); });
      container.appendChild(bar);
      function show(i) {
        const b = bar.querySelector('.mb[data-i="' + i + '"]');
        bar.querySelectorAll('.mb').forEach(x => x.classList.remove('open'));
        b.classList.add('open'); open = i;
        menu(spec[i].items, { anchor: b, side: 'bottom' }, {
          keep: bar,
          onClose: () => { if (open === i) { open = -1; b.classList.remove('open'); } },
          onRight: () => { show((i + 1) % spec.length); }, onLeft: () => { show((i - 1 + spec.length) % spec.length); }
        });
        // menu() 内部会先 closeMenus()，onClose 可能把 open 改掉，这里补回
        open = i; b.classList.add('open');
      }
      bar.addEventListener('pointerdown', e => {
        const b = e.target.closest('.mb'); if (!b) return; e.preventDefault();
        const i = +b.getAttribute('data-i');
        if (open === i) { closeMenus(); open = -1; return; }
        show(i);
      });
      bar.addEventListener('pointerover', e => {
        const b = e.target.closest('.mb'); if (!b || open < 0) return;
        const i = +b.getAttribute('data-i'); if (i !== open) show(i);
      });
      return { el: bar, show, setSpec(s) { spec = s; } };
    }

    /* ================= 提示（data-tip） ================= */
    let tipEl = null, tipT = null, tipFor = null;
    function hideTip() { clearTimeout(tipT); tipT = null; if (tipEl) { tipEl.remove(); tipEl = null; } tipFor = null; }
    function showTipAt(text, x, y) {
      hideTip();
      tipEl = h('<div class="w7-tip"></div>'); tipEl.textContent = text;
      place(tipEl, x, y, { flipY: y - 40 });
    }
    sys.ctx.listen(root, 'pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t === tipFor) return;
      hideTip();
      if (!t || !root.contains(t)) return;
      tipFor = t;
      const p = local(e.clientX, e.clientY);
      tipT = setTimeout(() => { if (tipFor === t && document.contains(t)) { const txt = t.getAttribute('data-tip'); if (txt) showTipAt(txt, p.x + 2, p.y + 22); tipFor = t; } }, 650);
    });
    sys.ctx.listen(root, 'pointerdown', hideTip, true);
    sys.ctx.listen(root, 'pointerleave', hideTip);

    /* ================= 对话框基础 ================= */
    function dialog(o) {
      // o: { title, icon, w, h, owner, render(body, win, done), resizable }
      return new Promise(resolve => {
        let result = null, closed = false;
        const done = v => { if (closed) return; closed = true; result = v; win.close(true); resolve(result); };
        const win = sys.wm.open({
          app: o.app || '_dialog', title: o.title || '', icon: o.icon || '', w: o.w || 380, h: o.h || 170,
          resizable: !!o.resizable, minimizable: false, maximizable: !!o.resizable, owner: o.owner || null, modal: !!o.owner,
          cls: 'w7-dialog' + (o.cls ? ' ' + o.cls : ''), center: !o.owner, dialog: true, noTask: !o.task,
          render(body, w) { o.render(body, w, done); },
          onClose() { if (!closed) { closed = true; resolve(o.cancelValue === undefined ? null : o.cancelValue); } }
        });
        if (o.autoHeight !== false) fit(win);
      });
    }
    function fit(win) {
      const dlg = win.body.firstElementChild; if (!dlg) return;
      dlg.style.height = 'auto';
      const need = dlg.offsetHeight + 30 + 8 + 4;
      dlg.style.height = '';
      const r = win.getRect();
      const b = sys.wm.bounds ? sys.wm.bounds() : { x: 0, y: 0, w: root.clientWidth, h: root.clientHeight - 40 };
      const y = win.owner ? r.y : Math.max(b.y, b.y + (b.h - need) / 2.6);
      win.setRect({ h: need, y });
    }

    /* 消息框：msgbox({ title, text, inst, icon, buttons, def, owner, check }) → Promise<按钮文字|null> */
    function msgbox(o) {
      if (typeof o === 'string') o = { text: o };
      const btns = o.buttons || ['确定'];
      return dialog({
        title: o.title || 'Windows', owner: o.owner, w: o.w || Math.min(520, Math.max(340, 140 + Math.min(380, (o.text || '').length * 7))),
        cancelValue: btns.indexOf('取消') >= 0 ? '取消' : (btns.length === 1 ? btns[0] : null),
        render(body, win, done) {
          body.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main">' + (o.icon && DLG_ICONS[o.icon] ? '<div class="di">' + DLG_ICONS[o.icon] + '</div>' : '') +
            '<div class="dt">' + (o.inst ? '<span class="inst">' + esc(o.inst) + '</span>' : '') + (o.html || esc(o.text || '')) + '</div></div>' +
            '<div class="w7-dlg-btns">' + (o.check ? '<label class="chk"><input type="checkbox">' + esc(o.check) + '</label>' : '') +
            btns.map((b, i) => '<button data-b="' + i + '"' + (i === (o.def || 0) ? ' class="default"' : '') + '>' + esc(b) + '</button>').join('') + '</div></div>';
          body.querySelectorAll('button[data-b]').forEach(b => b.addEventListener('click', () => {
            const cb = body.querySelector('.chk input');
            if (cb && o.onCheck) o.onCheck(cb.checked);
            done(btns[+b.getAttribute('data-b')]);
          }));
          setTimeout(() => { const d = body.querySelector('button.default'); d && d.focus(); }, 30);
          body.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); win.close(); } });
        }
      });
    }
    /* 输入框 */
    function prompt(o) {
      return dialog({
        title: o.title || '', owner: o.owner, w: o.w || 380,
        render(body, win, done) {
          body.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:8px;padding:16px 18px"><div>' + esc(o.text || '') + '</div>' +
            '<input type="text" style="width:100%"></div><div class="w7-dlg-btns"><button class="default" data-ok>确定</button><button data-no>取消</button></div></div>';
          const inp = body.querySelector('input'); inp.value = o.value || '';
          body.querySelector('[data-ok]').onclick = () => done(inp.value);
          body.querySelector('[data-no]').onclick = () => done(null);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); });
          setTimeout(() => { inp.focus(); inp.select(); }, 30);
        }
      });
    }

    /* ================= 文件对话框 ================= */
    function fileDialog(o) {
      o = o || {};
      const fs = sys.fs, F = NS.files;
      const save = o.mode === 'save';
      let dir = o.dir && fs.isDir(o.dir) ? fs.norm(o.dir) : F.P.docs;
      const filters = o.filters || [{ name: '所有文件 (*.*)', ext: [] }];
      let filter = 0;
      return dialog({
        title: o.title || (save ? '另存为' : '打开'), owner: o.owner, w: 700, h: 470, resizable: true, autoHeight: false, cls: 'w7-filedlg',
        render(body, win, done) {
          win.el.classList.add('w7-glassapp');
          body.innerHTML =
            '<div class="fd">' +
            '<div class="fd-top"><button class="fd-up" data-tip="向上">⬆</button><div class="fd-addr"><span class="fd-ai"></span><input class="fd-path"></div><div class="fd-search"><input placeholder="搜索"></div></div>' +
            '<div class="fd-main w7-cl">' +
            '<div class="fd-cmd"><span class="fd-cb" data-act="newdir">新建文件夹</span></div>' +
            '<div class="fd-split"><div class="fd-nav"></div><div class="fd-list"><div class="fd-hd"><span>名称</span><span>修改日期</span><span>类型</span><span>大小</span></div><div class="fd-rows"></div></div></div>' +
            '<div class="fd-bottom w7ui"><label>文件名(<u>N</u>):</label><input class="fd-name" type="text"><label>' + (save ? '保存类型(<u>T</u>):' : '文件类型:') + '</label><select class="fd-type">' +
            filters.map((f, i) => '<option value="' + i + '">' + esc(f.name) + '</option>').join('') + '</select>' +
            '<div class="fd-btns"><button class="default fd-ok">' + (save ? '保存(S)' : '打开(O)') + '</button><button class="fd-no">取消</button></div></div>' +
            '</div></div>';
          const q = s => body.querySelector(s);
          const nameIn = q('.fd-name'), rows = q('.fd-rows'), pathIn = q('.fd-path');
          if (o.name) nameIn.value = o.name;
          const nav = [['收藏夹', null], ['桌面', F.P.desktop, 'desktop-folder'], ['下载', F.P.downloads, 'downloads'], ['库', null], ['文档', F.P.docs, 'lib-docs'], ['图片', F.P.pics, 'lib-pics'], ['音乐', F.P.music, 'lib-music'], ['视频', F.P.videos, 'lib-videos'], ['计算机', null], ['本地磁盘 (C:)', 'C:', 'drive-c']];
          q('.fd-nav').innerHTML = nav.map(n => n[1] ? '<div class="fd-ni" data-p="' + esc(n[1]) + '">' + NS.icon(n[2], 16) + '<span>' + esc(n[0]) + '</span></div>' : '<div class="fd-ng">' + esc(n[0]) + '</div>').join('');
          let sel = null;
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
            rows.innerHTML = items.map(s => '<div class="fd-row" data-n="' + esc(s.name) + '" data-d="' + (s.isDir ? 1 : 0) + '">' +
              '<span>' + NS.icon(F.iconOf(s, fs), 16) + esc(F.shownName(s, true)) + '</span><span>' + F.fmtDate(s.mtime) + '</span><span>' + esc(F.typeOf(s).name) + '</span><span>' + (s.isDir ? '' : F.fmtSizeKB(s.size)) + '</span></div>').join('') ||
              '<div class="fd-empty">没有与搜索条件匹配的项。</div>';
            q('.fd-nav').querySelectorAll('.fd-ni').forEach(n => n.classList.toggle('sel', fs.norm(n.getAttribute('data-p')).toLowerCase() === dir.toLowerCase()));
          }
          function go(p) { if (fs.isDir(p)) { dir = fs.norm(p); sel = null; render(); } }
          function confirm() {
            let n = nameIn.value.trim(); if (!n) return;
            let p = /^[a-z]:/i.test(n) ? fs.norm(n) : fs.norm(n, dir);
            if (fs.isDir(p)) { go(p); nameIn.value = ''; return; }
            if (save) {
              const f = filters[filter];
              if (f.ext && f.ext.length && !/\.[^\\.]+$/.test(n)) { p += '.' + f.ext[0]; }
              if (fs.exists(p)) {
                msgbox({ title: '确认另存为', icon: 'warn', text: fs.basename(p) + ' 已存在。\n要替换它吗？', buttons: ['是(Y)', '否(N)'], def: 1, owner: win }).then(r => { if (r === '是(Y)') done(p); });
                return;
              }
              if (!fs.isDir(fs.dirname(p))) { msgbox({ title: o.title || '另存为', icon: 'error', text: '路径不存在。\n请检查路径，然后重试。', owner: win }); return; }
              done(p);
            } else {
              if (!fs.isFile(p)) { msgbox({ title: '打开', icon: 'warn', text: fs.basename(p) + '\n找不到文件。\n请检查文件名是否正确，然后重试。', owner: win }); return; }
              done(p);
            }
          }
          rows.addEventListener('click', e => {
            const r = e.target.closest('.fd-row'); if (!r) return;
            rows.querySelectorAll('.fd-row').forEach(x => x.classList.toggle('sel', x === r));
            sel = r.getAttribute('data-n');
            if (r.getAttribute('data-d') !== '1') nameIn.value = sel;
          });
          rows.addEventListener('dblclick', e => {
            const r = e.target.closest('.fd-row'); if (!r) return;
            const p = fs.norm(r.getAttribute('data-n'), dir);
            if (r.getAttribute('data-d') === '1') go(p); else { nameIn.value = r.getAttribute('data-n'); confirm(); }
          });
          q('.fd-nav').addEventListener('click', e => { const n = e.target.closest('.fd-ni'); if (n) go(n.getAttribute('data-p')); });
          q('.fd-up').onclick = () => { const p = fs.dirname(dir); if (p && p !== dir) go(p); };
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

    /* ================= 玻璃弹出层（托盘、缩略图） ================= */
    function glassPop(html, anchorRect, o) {
      o = o || {};
      const el = h('<div class="w7-glasspop ' + (o.cls || '') + '">' + html + '</div>');
      place(el, 0, 0);
      const w = el.offsetWidth, hh = el.offsetHeight, W = root.clientWidth;
      let x = o.align === 'right' ? anchorRect.x + anchorRect.w - w : anchorRect.x + anchorRect.w / 2 - w / 2;
      x = Math.max(4, Math.min(W - w - 4, x));
      const y = anchorRect.y - hh - (o.gap == null ? 6 : o.gap);
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(Math.max(0, y)) + 'px';
      return el;
    }

    return { menu, closeMenus, menuOpen, menubar, msgbox, prompt, dialog, fit, fileDialog, glassPop, place, rectOf, local, hideTip, showTipAt, icons: DLG_ICONS };
  };
  NS.DLG_ICONS = DLG_ICONS;
})();
