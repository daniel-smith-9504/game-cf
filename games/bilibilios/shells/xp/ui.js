/* ===========================================================
   OSSim · Windows XP —— 通用界面部件
   NS.makeUI(S) → ui：菜单 / 菜单栏 / 消息框 / 对话框 / 文件对话框 / 提示 / 选项卡
   S = 外壳状态（root、wm、fs、ctx …）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const { h, esc } = OSSim.u;

  /* '打开(&O)' → '打开(<u>O</u>)' */
  NS.mn = function (s) {
    s = String(s == null ? '' : s);
    const i = s.indexOf('&');
    if (i < 0 || i === s.length - 1) return esc(s);
    return esc(s.slice(0, i)) + '<u class="mn">' + esc(s[i + 1]) + '</u>' + esc(s.slice(i + 2));
  };
  NS.mnKey = function (s) { const i = String(s || '').indexOf('&'); return i >= 0 ? s[i + 1].toLowerCase() : ''; };
  NS.plain = s => String(s == null ? '' : s).replace(/&/g, '');

  /* 选项卡（纯 DOM，不依赖外壳实例） */
  NS.tabs = function (container, names, onSel) {
    const el = h('<div class="xp-tabs"><div class="xp-tabbar">' + names.map((n, i) => '<button class="xp-tab' + (i === 0 ? ' sel' : '') + '" data-t="' + i + '">' + NS.mn(n) + '</button>').join('') + '</div><div class="xp-tabpanel"></div></div>');
    container.appendChild(el);
    const panel = el.querySelector('.xp-tabpanel');
    function sel(i) { el.querySelectorAll('.xp-tab').forEach(t => t.classList.toggle('sel', +t.getAttribute('data-t') === i)); panel.innerHTML = ''; onSel(i, panel); }
    el.querySelector('.xp-tabbar').addEventListener('click', e => { const t = e.target.closest('.xp-tab'); if (t) sel(+t.getAttribute('data-t')); });
    sel(0);
    return { el, panel, sel };
  };

  NS.makeUI = function (S) {
    const root = S.root;
    const scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
    /* client 坐标 → root 逻辑坐标 */
    function toRoot(cx, cy) { const r = root.getBoundingClientRect(), s = scale(); return { x: (cx - r.left) / s, y: (cy - r.top) / s }; }
    function rectIn(el) { const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(), s = scale(); return { x: (r.left - rr.left) / s, y: (r.top - rr.top) / s, w: r.width / s, h: r.height / s }; }
    const W = () => root.clientWidth, H = () => root.clientHeight;

    /* ================= 菜单 ================= */
    let chain = []; // 当前打开的菜单层级 [{el, items, hot, sub, parent}]
    let onChainClose = null;
    function closeAll() {
      if (!chain.length) return;
      chain.forEach(m => m.el.remove());
      chain = [];
      const f = onChainClose; onChainClose = null;
      if (f) f();
    }
    function closeFrom(level) {
      while (chain.length > level) { const m = chain.pop(); m.el.remove(); }
    }
    function resolveItems(items) { return typeof items === 'function' ? items() : (items || []); }
    function renderMenu(items, opts) {
      const el = h('<div class="xp-menu' + (opts.cls ? ' ' + opts.cls : '') + '"></div>');
      if (!items.length) el.appendChild(h('<div class="empty">(空)</div>'));
      items.forEach((it, i) => {
        if (it === '-' || (it && it.sep)) { el.appendChild(h('<div class="sep"></div>')); return; }
        if (!it || it.hidden) return;
        const ic = it.checked ? '<span class="ck"></span>' : it.radio ? '<span class="rd"></span>' : it.icon ? NS.ico(it.icon, opts.iconSize || 16) : '';
        const mi = h('<div class="mi' + (it.disabled ? ' dis' : '') + (it.bold ? ' b' : '') + '" data-i="' + i + '">' +
          '<span class="ic">' + ic + '</span><span class="l">' + NS.mn(it.label) + '</span>' +
          (it.key ? '<span class="k">' + esc(it.key) + '</span>' : '') + (it.sub ? '<span class="sa"></span>' : '') + '</div>');
        if (opts.iconSize > 16) mi.querySelector('.ic').style.cssText = 'width:' + (opts.iconSize + 10) + 'px;flex-basis:' + (opts.iconSize + 10) + 'px';
        el.appendChild(mi);
      });
      return el;
    }
    function place(el, pos) {
      el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden';
      root.appendChild(el);
      const w = el.offsetWidth, hh = el.offsetHeight;
      let x, y;
      if (pos.anchor) {
        const a = rectIn(pos.anchor);
        if (pos.side === 'right') {
          x = a.x + a.w - 2; y = a.y - 3;
          if (x + w > W()) x = a.x - w + 2;
          if (pos.alignBottom) y = a.y + a.h - hh + 2;
          if (y + hh > H() - (pos.bottomGap || 0)) y = Math.max(0, H() - (pos.bottomGap || 0) - hh);
        } else if (pos.side === 'top') {
          x = a.x; y = a.y - hh;
        } else {
          x = a.x; y = a.y + a.h;
          if (y + hh > H()) y = a.y - hh;
          if (x + w > W()) x = W() - w;
        }
      } else {
        x = pos.x; y = pos.y;
        if (x + w > W()) x = Math.max(0, x - w);
        if (y + hh > H()) y = Math.max(0, y - hh);
      }
      el.style.left = Math.round(Math.max(0, x)) + 'px'; el.style.top = Math.round(Math.max(0, y)) + 'px';
      el.style.visibility = '';
    }
    function openLevel(items, pos, opts, level) {
      closeFrom(level);
      items = resolveItems(items);
      const el = renderMenu(items, opts);
      const m = { el, items, hot: -1, timer: null, opts };
      chain.push(m);
      place(el, pos);
      el.style.zIndex = 7000 + level;
      el.addEventListener('pointerdown', e => e.stopPropagation());
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('pointermove', e => {
        const mi = e.target.closest('.mi'); if (!mi) return;
        const i = +mi.getAttribute('data-i');
        if (m.hot === i) return;
        setHot(level, i);
        clearTimeout(m.timer);
        const it = items[i];
        if (it.sub && !it.disabled) m.timer = setTimeout(() => openSub(level, i), opts.subDelay != null ? opts.subDelay : 280);
        else m.timer = setTimeout(() => closeFrom(level + 1), 280);
      });
      el.addEventListener('click', e => {
        const mi = e.target.closest('.mi'); if (!mi) return;
        const it = items[+mi.getAttribute('data-i')];
        if (!it || it.disabled) return;
        if (it.sub) { openSub(level, +mi.getAttribute('data-i')); return; }
        closeAll();
        if (it.action) setTimeout(() => it.action(), 0);
      });
      return m;
    }
    function setHot(level, i) {
      const m = chain[level]; if (!m) return;
      m.hot = i;
      m.el.querySelectorAll('.mi').forEach(x => x.classList.toggle('hot', +x.getAttribute('data-i') === i));
    }
    function openSub(level, i) {
      const m = chain[level]; if (!m) return;
      const it = m.items[i];
      if (chain[level + 1] && chain[level + 1].from === i) return;
      const mi = m.el.querySelector('.mi[data-i="' + i + '"]');
      const sm = openLevel(it.sub, { anchor: mi, side: 'right', bottomGap: m.opts.bottomGap }, Object.assign({}, m.opts, { cls: it.subCls || m.opts.subCls || m.opts.cls }), level + 1);
      sm.from = i;
    }
    function menu(items, pos, opts) {
      opts = opts || {};
      closeAll();
      onChainClose = opts.onClose || null;
      openLevel(items, pos, opts, 0);
      return { close: closeAll };
    }
    // 外部点击 / 键盘
    S.ctx.listen(document, 'pointerdown', e => {
      if (!chain.length) return;
      if (chain.some(m => m.el.contains(e.target))) return;
      if (S.menuKeep && S.menuKeep(e)) return;
      closeAll();
    }, true);
    S.ctx.listen(document, 'keydown', e => {
      if (!chain.length) return;
      const lv = chain.length - 1, m = chain[lv];
      const idx = m.items.map((it, i) => (it && it !== '-' && !it.sep && !it.hidden) ? i : -1).filter(i => i >= 0);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (lv === 0) closeAll(); else closeFrom(lv); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation();
        let p = idx.indexOf(m.hot);
        p = e.key === 'ArrowDown' ? (p + 1) % idx.length : (p - 1 + idx.length) % idx.length;
        setHot(lv, idx[p]); return;
      }
      if (e.key === 'ArrowRight') { const it = m.items[m.hot]; if (it && it.sub) { e.preventDefault(); openSub(lv, m.hot); setHot(lv + 1, chain[lv + 1].items.findIndex(x => x && x !== '-' && !x.sep)); } else if (S.menubarStep) S.menubarStep(1); return; }
      if (e.key === 'ArrowLeft') { if (lv > 0) { e.preventDefault(); closeFrom(lv); } else if (S.menubarStep) S.menubarStep(-1); return; }
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        const it = m.items[m.hot]; if (!it || it.disabled) return;
        if (it.sub) { openSub(lv, m.hot); return; }
        closeAll(); if (it.action) setTimeout(() => it.action(), 0);
        return;
      }
      if (e.key.length === 1) {
        const k = e.key.toLowerCase();
        const i = m.items.findIndex(it => it && it.label && NS.mnKey(it.label) === k && !it.disabled);
        if (i >= 0) { e.preventDefault(); e.stopPropagation(); const it = m.items[i]; if (it.sub) { setHot(lv, i); openSub(lv, i); } else { closeAll(); if (it.action) setTimeout(() => it.action(), 0); } }
      }
    }, true);

    /* ================= 菜单栏 ================= */
    function menubar(container, spec, opts) {
      opts = opts || {};
      const bar = h('<div class="xp-menubar"></div>');
      spec.forEach((s, i) => bar.appendChild(h('<div class="mt" data-i="' + i + '">' + NS.mn(s.label) + '</div>')));
      if (opts.brand) bar.appendChild(h('<div class="brand">' + NS.flagSvg() + '</div>'));
      container.insertBefore(bar, container.firstChild);
      let openI = -1;
      function show(i) {
        openI = i;
        bar.querySelectorAll('.mt').forEach(x => x.classList.toggle('hot', +x.getAttribute('data-i') === i));
        const t = bar.querySelector('.mt[data-i="' + i + '"]');
        menu(spec[i].items, { anchor: t }, { onClose: () => { if (openI === i) { openI = -1; bar.querySelectorAll('.mt').forEach(x => x.classList.remove('hot')); S.menubarStep = null; } } });
        S.menubarStep = d => show((i + d + spec.length) % spec.length);
      }
      bar.addEventListener('pointerdown', e => {
        const t = e.target.closest('.mt'); if (!t) return;
        e.stopPropagation();
        const i = +t.getAttribute('data-i');
        if (openI === i) { closeAll(); return; }
        show(i);
      });
      bar.addEventListener('pointerover', e => {
        const t = e.target.closest('.mt'); if (!t || openI < 0) return;
        const i = +t.getAttribute('data-i'); if (i !== openI) show(i);
      });
      bar.openByKey = k => { const i = spec.findIndex(s => NS.mnKey(s.label) === k); if (i >= 0) { show(i); return true; } return false; };
      return bar;
    }

    /* ================= 对话框 ================= */
    function dialog(o) {
      const win = S.wm.open({
        app: o.app || 'dialog', title: o.title || '', icon: o.icon ? NS.ico(o.icon, 16) : '', w: o.w || 360, h: o.h || 160,
        resizable: !!o.resizable, maximizable: false, minimizable: !!o.minimizable, modal: !!o.owner, owner: o.owner || null,
        cls: 'wm-dialog' + (o.cls ? ' ' + o.cls : ''), center: true, data: { noTask: !!o.owner || o.noTask, help: o.help, dialog: true },
        x: o.x, y: o.y,
        render(body, w) { body.classList.add('xpui'); if (o.html) body.innerHTML = o.html; if (o.render) o.render(body, w); },
        onClose: o.onClose
      });
      // 回车 = 默认按钮，Esc = 取消
      win.el.addEventListener('keydown', e => {
        if (e.key === 'Escape') { const c = win.body.querySelector('[data-cancel]'); if (c) { e.preventDefault(); c.click(); } else if (!o.noEsc) win.close(); }
        else if (e.key === 'Enter' && !e.target.matches('textarea,button,select')) { const d = win.body.querySelector('.xp-btn.def'); if (d) { e.preventDefault(); d.click(); } }
      });
      return win;
    }
    function msgbox(o) {
      return new Promise(res => {
        const btns = o.buttons || ['确定'];
        const def = o.def || 0;
        const win = dialog({
          title: o.title || 'Windows', owner: o.owner, w: o.w || 0, h: 10, noTask: !o.owner && false,
          html: '<div class="xp-msg"><div class="mrow">' + (o.icon ? NS.ico(o.icon, 32) : '') + '<div class="mtx">' + (o.html || esc(o.text || '')) + '</div></div>' +
            '<div class="xp-dlg-btns">' + btns.map((b, i) => '<button class="xp-btn' + (i === def ? ' def' : '') + '" data-b="' + i + '"' + (i === btns.length - 1 && btns.length > 1 ? ' data-cancel' : '') + '>' + NS.mn(b) + '</button>').join('') + '</div></div>',
          onClose: () => { if (!done) { done = true; res(o.cancelValue != null ? o.cancelValue : btns.length - 1); } }
        });
        let done = false;
        // 自动尺寸
        const box = win.body.querySelector('.xp-msg');
        box.style.position = 'absolute'; box.style.width = 'max-content';
        const bw = Math.max(o.minW || 200, Math.min(480, box.offsetWidth + 6)), bh = box.offsetHeight + 33;
        box.style.position = ''; box.style.width = '';
        win.setRect({ w: bw, h: bh });
        win.center();
        win.body.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => { done = true; win.close(true); res(+b.getAttribute('data-b')); }));
        const d = win.body.querySelector('.xp-btn.def'); if (d) setTimeout(() => d.focus(), 30);
        if (o.sound !== false) S.beep && S.beep(o.icon);
      });
    }
    function prompt(o) {
      return new Promise(res => {
        let done = false;
        const win = dialog({
          title: o.title, owner: o.owner, w: o.w || 340, h: o.h || 140,
          html: '<div class="xp-dlg"><div>' + esc(o.label || '') + '</div><input type="text" class="pi" style="width:100%"><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>',
          onClose: () => { if (!done) { done = true; res(null); } }
        });
        const inp = win.body.querySelector('.pi'); inp.value = o.value || '';
        setTimeout(() => { inp.focus(); inp.select(); }, 30);
        win.body.querySelector('[data-ok]').addEventListener('click', () => { done = true; win.close(true); res(inp.value); });
        win.body.querySelector('[data-cancel]').addEventListener('click', () => { done = true; win.close(true); res(null); });
      });
    }

    /* ================= 文件对话框（打开 / 另存为） ================= */
    function fileDialog(o) {
      o = Object.assign({ mode: 'open', filters: [{ label: '所有文件 (*.*)', ext: ['*'] }] }, o);
      const fs = S.fs;
      return new Promise(res => {
        let done = false, dir = o.dir && fs.isDir(o.dir) ? fs.norm(o.dir) : S.paths.docs;
        let filter = 0, sel = null, view = 'list';
        const places = [
          { k: 'recent', name: '我最近的文档', icon: 'recent', path: S.paths.recent },
          { k: 'desktop', name: '桌面', icon: 'desktop', path: S.paths.desktop },
          { k: 'docs', name: '我的文档', icon: 'mydocs', path: S.paths.docs },
          { k: 'pc', name: '我的电脑', icon: 'mycomputer', path: '::mycomputer' },
          { k: 'net', name: '网上邻居', icon: 'network', path: '::network' }
        ];
        const win = dialog({
          title: o.title || (o.mode === 'save' ? '另存为' : '打开'), owner: o.owner, w: 563, h: 452, help: true, cls: 'xp-filedlg',
          html: '<div class="fd">' +
            '<div class="fd-top"><label class="fd-l">' + (o.mode === 'save' ? '保存在(<u>I</u>):' : '查找范围(<u>I</u>):') + '</label><select class="fd-dir"></select>' +
            '<button class="xp-tbtn fd-up" title="向上一级">' + NS.ico('folder-up', 16) + '</button><button class="xp-tbtn fd-new" title="创建新文件夹">' + NS.ico('newfolder', 16) + '</button><button class="xp-tbtn fd-view" title="“查看”菜单">' + NS.ico('views', 16) + '<span class="dd"></span></button></div>' +
            '<div class="fd-mid"><div class="fd-places">' + places.map(p => '<div class="fd-place" data-k="' + p.k + '">' + NS.ico(p.icon, 32) + '<span>' + esc(p.name) + '</span></div>').join('') + '</div>' +
            '<div class="fd-files xp-sunken"></div></div>' +
            '<div class="fd-bot"><label>文件名(<u>N</u>):</label><input type="text" class="fd-name"><button class="xp-btn def fd-ok">' + (o.mode === 'save' ? '保存(<u>S</u>)' : '打开(<u>O</u>)') + '</button>' +
            '<label>' + (o.mode === 'save' ? '保存类型(<u>T</u>):' : '文件类型(<u>T</u>):') + '</label><select class="fd-type">' + o.filters.map((f, i) => '<option value="' + i + '">' + esc(f.label) + '</option>').join('') + '</select><button class="xp-btn fd-cancel" data-cancel>取消</button>' +
            (o.encoding ? '<label>编码(<u>E</u>):</label><select class="fd-enc"><option>ANSI</option><option>Unicode</option><option>Unicode big endian</option><option>UTF-8</option></select><span></span>' : '') +
            '</div></div>',
          onClose: () => { if (!done) { done = true; res(null); } }
        });
        const b = win.body, $ = s => b.querySelector(s);
        const nameI = $('.fd-name'); nameI.value = o.name || '';
        const filesEl = $('.fd-files');
        function matches(st) {
          if (st.isDir) return true;
          const exts = o.filters[filter].ext;
          return exts.includes('*') || exts.includes(st.ext);
        }
        function dirLabel(p) { return p === '::mycomputer' ? '我的电脑' : p === '::network' ? '网上邻居' : S.displayName(p); }
        function fillDirs() {
          const sel = $('.fd-dir'); const opts = [];
          opts.push(['::desktop', '桌面', 'desktop', 0]);
          opts.push([S.paths.docs, '我的文档', 'mydocs', 1]);
          opts.push(['::mycomputer', '我的电脑', 'mycomputer', 1]);
          ['C:', 'D:'].forEach(d => opts.push([d, S.driveLabel(d), 'harddrive', 2]));
          if (dir.indexOf(':') === 1) {
            const parts = fs.split(dir);
            for (let i = 2; i <= parts.length; i++) { const p = fs.join(parts.slice(0, i)); opts.push([p, parts[i - 1], 'folder', i + 1]); }
          }
          sel.innerHTML = opts.map(o2 => '<option value="' + esc(o2[0]) + '"' + (o2[0] === dir ? ' selected' : '') + '>' + '　'.repeat(o2[3]) + esc(o2[1]) + '</option>').join('');
          if (!opts.some(o2 => o2[0] === dir)) sel.insertAdjacentHTML('beforeend', '<option selected value="' + esc(dir) + '">' + esc(dirLabel(dir)) + '</option>');
        }
        function list() {
          fillDirs();
          b.querySelectorAll('.fd-place').forEach(p => p.classList.toggle('sel', places.find(x => x.k === p.getAttribute('data-k')).path === dir));
          let items = [];
          if (dir === '::mycomputer') items = ['C:', 'D:'].map(d => ({ name: S.driveLabel(d), path: d, isDir: true, icon: 'harddrive' }));
          else if (dir === '::network') items = [];
          else if (dir === '::desktop') items = [{ name: '我的文档', path: S.paths.docs, isDir: true, icon: 'mydocs' }, { name: '我的电脑', path: '::mycomputer', isDir: true, icon: 'mycomputer' }].concat(safeList(S.paths.desktop));
          else items = safeList(dir);
          filesEl.className = 'fd-files xp-sunken v-' + view;
          filesEl.innerHTML = items.length ? items.map((it, i) => '<div class="fd-it" data-i="' + i + '">' + NS.ico(it.icon || S.iconFor(it), view === 'icons' ? 32 : 16) + '<span>' + esc(it.label || it.name) + '</span></div>').join('') : '';
          filesEl._items = items;
          $('.fd-up').classList.toggle('dis', dir.indexOf('::') === 0);
        }
        function safeList(p) {
          try { return fs.list(p).filter(st => !S.isHiddenPath(st.path) && matches(st)).map(st => Object.assign({}, st, { label: S.displayName(st.path, st) })); } catch (e) { return []; }
        }
        function go(p) { if (p === '::network') { msgbox({ owner: win, title: '网上邻居', icon: 'info', text: '找不到网络上的其它计算机。' }); return; } dir = p; sel = null; list(); }
        $('.fd-dir').addEventListener('change', e => go(e.target.value === '::desktop' ? '::desktop' : e.target.value));
        $('.fd-up').addEventListener('click', () => { if (dir.indexOf('::') === 0) return; const parts = fs.split(dir); go(parts.length <= 1 ? '::mycomputer' : fs.join(parts.slice(0, -1))); });
        $('.fd-new').addEventListener('click', () => { if (dir.indexOf('::') === 0) return; const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.join(fs.split(dir).concat(n))); list(); });
        $('.fd-view').addEventListener('click', e => menu([
          { label: '缩略图(&H)', radio: view === 'thumbs', action: () => { view = 'icons'; list(); } },
          { label: '平铺(&S)', radio: view === 'tiles', action: () => { view = 'icons'; list(); } },
          { label: '图标(&N)', radio: view === 'icons', action: () => { view = 'icons'; list(); } },
          { label: '列表(&L)', radio: view === 'list', action: () => { view = 'list'; list(); } },
          { label: '详细信息(&D)', radio: view === 'details', action: () => { view = 'list'; list(); } }
        ], { anchor: e.currentTarget }));
        $('.fd-type').addEventListener('change', e => { filter = +e.target.value; list(); });
        b.querySelectorAll('.fd-place').forEach(p => p.addEventListener('click', () => go(places.find(x => x.k === p.getAttribute('data-k')).path)));
        filesEl.addEventListener('click', e => {
          const it = e.target.closest('.fd-it'); filesEl.querySelectorAll('.fd-it').forEach(x => x.classList.toggle('sel', x === it));
          if (!it) return; const st = filesEl._items[+it.getAttribute('data-i')]; sel = st;
          if (!st.isDir) nameI.value = st.name;
        });
        filesEl.addEventListener('dblclick', e => {
          const it = e.target.closest('.fd-it'); if (!it) return; const st = filesEl._items[+it.getAttribute('data-i')];
          if (st.isDir) go(st.path); else finish(st.path);
        });
        async function finish(path) {
          if (o.mode === 'save') {
            if (fs.exists(path)) {
              const r = await msgbox({ owner: win, title: o.title || '另存为', icon: 'warning', text: path + ' 已经存在。\n要替换它吗?', buttons: ['是(&Y)', '否(&N)'], def: 1 });
              if (r !== 0) return;
            }
          } else if (!fs.isFile(path)) {
            msgbox({ owner: win, title: o.title || '打开', icon: 'warning', text: path + '\n找不到文件。\n请检查文件名，然后再试一次。' }); return;
          }
          done = true; win.close(true); res(path);
        }
        $('.fd-ok').addEventListener('click', () => {
          let n = nameI.value.trim();
          if (!n) { if (sel && sel.isDir) go(sel.path); return; }
          if (dir.indexOf('::') === 0 && !/^[a-z]:/i.test(n)) { if (sel && sel.isDir) go(sel.path); return; }
          const base = dir === '::desktop' ? S.paths.desktop : dir;
          let p = fs.norm(n, base);
          if (fs.isDir(p)) { go(p); nameI.value = ''; return; }
          if (o.mode === 'save' && !/\.[^.\\]+$/.test(n)) { const ex = o.filters[filter].ext[0]; if (ex && ex !== '*') p += '.' + ex; }
          if (/[\\/:*?"<>|]/.test(fs.basename(p))) { msgbox({ owner: win, title: '另存为', icon: 'error', text: '文件名无效。' }); return; }
          finish(p);
        });
        $('.fd-cancel').addEventListener('click', () => { done = true; win.close(true); res(null); });
        list();
        setTimeout(() => { nameI.focus(); nameI.select(); }, 30);
      });
    }

    /* ================= 提示 ================= */
    let tipEl = null, tipT = null;
    function tip(el, text) {
      el.addEventListener('pointerenter', e => {
        clearTimeout(tipT);
        tipT = setTimeout(() => {
          const t = typeof text === 'function' ? text() : text; if (!t) return;
          hideTip(); tipEl = h('<div class="xp-tip"></div>'); tipEl.textContent = t; root.appendChild(tipEl);
          const p = toRoot(e.clientX, e.clientY);
          let x = p.x, y = p.y + 20;
          if (x + tipEl.offsetWidth > W()) x = W() - tipEl.offsetWidth - 2;
          if (y + tipEl.offsetHeight > H()) y = p.y - tipEl.offsetHeight - 4;
          tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
        }, 600);
      });
      el.addEventListener('pointerleave', () => { clearTimeout(tipT); hideTip(); });
      el.addEventListener('pointerdown', () => { clearTimeout(tipT); hideTip(); });
    }
    function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }

    return { menu, closeMenus: closeAll, menuOpen: () => chain.length > 0, menubar, dialog, msgbox, prompt, fileDialog, tip, hideTip, tabs: NS.tabs, toRoot, rectIn };
  };
})();
