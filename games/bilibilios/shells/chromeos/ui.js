/* ===========================================================
   ChromeOS · ui.js —— Material 3 / ChromeOS 组件助手（无状态）
   menu / dialog / prompt / confirm / toast / switch / slider / spinner / ring / chooser
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const ui = NS.ui = {};

  ui.rootOf = el => (el && el.closest && el.closest('.os-chromeos')) || (OSSim.screen.root && OSSim.screen.root.querySelector('.os-chromeos'));
  ui.scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
  /* 元素相对系统根的矩形（逻辑像素） */
  ui.rel = function (el, host) {
    host = host || ui.rootOf(el);
    const s = ui.scale(), a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
    return { x: (a.left - b.left) / s, y: (a.top - b.top) / s, w: a.width / s, h: a.height / s };
  };
  ui.point = function (e, host) {
    const b = (host || ui.rootOf(e.target)).getBoundingClientRect(), s = ui.scale();
    return { x: (e.clientX - b.left) / s, y: (e.clientY - b.top) / s };
  };

  /* ---------- 右键/下拉菜单 ----------
     items: [{ label, icon, accel, action, disabled, checked, danger, sep, sub:[...] , html }]
     pos: { x, y } 或 { anchor, side, align, gap } */
  ui.menu = function (items, pos, opts) {
    opts = opts || {};
    const el = h('<div class="cr-menu' + (opts.cls ? ' ' + opts.cls : '') + '" role="menu"></div>');
    let closeFn = null, subClose = null;
    const anyIcon = items.some(it => it && (it.icon || it.checked != null));
    items.forEach(it => {
      if (!it) return;
      if (it.sep) { el.appendChild(h('<div class="cr-menu-sep"></div>')); return; }
      if (it.header) { el.appendChild(h('<div class="cr-menu-head">' + esc(it.header) + '</div>')); return; }
      const row = h('<div class="cr-menu-item' + (it.disabled ? ' dis' : '') + (it.danger ? ' danger' : '') + '" role="menuitem">' +
        (anyIcon ? '<span class="mi-ic">' + (it.checked != null ? (it.checked ? ic('check') : '') : it.icon ? ic(it.icon) : '') + '</span>' : '') +
        '<span class="mi-l">' + (it.html || esc(it.label)) + '</span>' +
        (it.accel ? '<span class="mi-a">' + esc(it.accel) + '</span>' : '') + (it.sub ? '<span class="mi-s">' + ic('chevron_right') + '</span>' : '') + '</div>');
      if (it.sub) {
        row.addEventListener('pointerenter', () => {
          if (subClose) subClose();
          subClose = ui.menu(it.sub, { anchor: row, side: 'right', align: 'start', gap: 2 }, { cls: opts.cls, parentClose: () => closeFn && closeFn(), noOutside: true });
        });
      } else row.addEventListener('pointerenter', () => { if (subClose) { subClose(); subClose = null; } });
      row.addEventListener('click', e => {
        e.stopPropagation();
        if (it.disabled || it.sub) return;
        const top = opts.parentClose || closeFn;
        if (closeFn) closeFn();
        if (opts.parentClose) opts.parentClose();
        if (it.action) setTimeout(() => it.action(), 0);
        void top;
      });
      el.appendChild(row);
    });
    el.addEventListener('contextmenu', e => e.preventDefault());
    closeFn = OSSim.u.popup(el, pos, { closeOnOutside: !opts.noOutside, onClose: () => { if (subClose) subClose(); opts.onClose && opts.onClose(); }, maxY: opts.maxY });
    if (!opts.noOutside) {
      const key = e => { if (e.key === 'Escape') { closeFn(); } };
      window.addEventListener('keydown', key, true);
      const c0 = closeFn; closeFn = () => { window.removeEventListener('keydown', key, true); c0(); };
    }
    return closeFn;
  };

  /* ---------- 对话框（系统模态） ----------
     dialog({ title, icon, body: html|Element, buttons:[{label, kind:'primary'|'text'|'danger', value, action}], width, host, onClose })
     返回 { el, close(value), promise } */
  ui.dialog = function (o) {
    const host = o.host || ui.rootOf(null);
    const scrim = h('<div class="cr-scrim' + (o.host ? ' local' : '') + '"><div class="cr-dialog" role="dialog" style="' + (o.width ? 'width:' + o.width + 'px' : '') + '">' +
      (o.icon ? '<div class="dl-ic">' + ic(o.icon) + '</div>' : '') +
      (o.title ? '<div class="dl-t">' + esc(o.title) + '</div>' : '') + '<div class="dl-b"></div>' +
      '<div class="dl-btns">' + (o.buttons || [{ label: '确定', kind: 'primary' }]).map((b, i) => '<button class="cr-btn ' + (b.kind || 'text') + '" data-i="' + i + '">' + esc(b.label) + '</button>').join('') + '</div></div></div>');
    const body = q('.dl-b', scrim);
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    host.appendChild(scrim);
    let done = false, resolve;
    const promise = new Promise(r => { resolve = r; });
    const close = v => {
      if (done) return; done = true;
      window.removeEventListener('keydown', key, true);
      scrim.classList.add('out');
      setTimeout(() => scrim.remove(), 150);
      o.onClose && o.onClose(v);
      resolve(v);
    };
    const key = e => {
      if (!scrim.isConnected) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(null); }
      else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) {
        const pi = (o.buttons || []).findIndex(b => b.kind === 'primary');
        if (pi >= 0) { e.preventDefault(); e.stopPropagation(); q('[data-i="' + pi + '"]', scrim).click(); }
      }
    };
    window.addEventListener('keydown', key, true);
    scrim.addEventListener('click', e => {
      const b = e.target.closest('.dl-btns [data-i]');
      if (b) {
        const bt = (o.buttons || [{}])[+b.getAttribute('data-i')] || {};
        if (bt.action && bt.action(body) === false) return;
        close(bt.value !== undefined ? bt.value : bt.label);
      } else if (e.target === scrim && o.dismiss !== false) close(null);
    });
    requestAnimationFrame(() => { const f = q('input,textarea,select', body); if (f) { f.focus(); f.select && f.select(); } });
    return { el: scrim, body, close, promise };
  };
  ui.alert = (title, text, o) => ui.dialog(Object.assign({ title, body: '<div class="dl-text">' + esc(text).replace(/\n/g, '<br>') + '</div>', buttons: [{ label: '确定', kind: 'primary', value: true }] }, o || {})).promise;
  ui.confirm = (title, text, ok, o) => ui.dialog(Object.assign({ title, body: '<div class="dl-text">' + esc(text).replace(/\n/g, '<br>') + '</div>',
    buttons: [{ label: '取消', kind: 'text', value: false }, { label: ok || '确定', kind: (o && o.danger) ? 'danger' : 'primary', value: true }] }, o || {})).promise.then(v => !!v);
  ui.prompt = function (title, label, value, o) {
    o = o || {};
    const d = ui.dialog(Object.assign({}, o, {
      title, body: '<label class="cr-field"><span class="fl">' + esc(label || '') + '</span><input class="cr-input" type="' + (o.type || 'text') + '" value="' + esc(value || '') + '" spellcheck="false"></label>' + (o.hint ? '<div class="dl-hint">' + esc(o.hint) + '</div>' : ''),
      buttons: [{ label: '取消', kind: 'text', value: null }, { label: o.ok || '确定', kind: 'primary', action: b => { d._v = q('input', b).value; if (o.validate) { const err = o.validate(d._v); if (err) { let hn = q('.dl-err', b); if (!hn) { hn = h('<div class="dl-err"></div>'); b.appendChild(hn); } hn.textContent = err; return false; } } }, value: '__v' }]
    }));
    return d.promise.then(v => v === '__v' ? d._v : null);
  };

  /* ---------- Toast（文件架上方居中） ---------- */
  ui.toast = function (host, text, o) {
    o = o || {};
    const layer = host.querySelector('.cr-toasts') || host;
    const el = h('<div class="cr-toast">' + (o.icon ? ic(o.icon) : '') + '<span>' + esc(text) + '</span>' + (o.action ? '<button class="cr-btn text inv">' + esc(o.action.label) + '</button>' : '') + '</div>');
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 220); };
    if (o.action) q('button', el).addEventListener('click', () => { close(); o.action.fn(); });
    setTimeout(close, o.ms || 4200);
    return close;
  };

  /* ---------- 开关 / 复选框 / 单选 ---------- */
  ui.sw = (on, attrs) => '<label class="cr-switch" ' + (attrs || '') + '><input type="checkbox"' + (on ? ' checked' : '') + '><span class="tr"><span class="th"></span></span></label>';
  ui.radio = (on, name, val) => '<input type="radio" class="cr-radio" name="' + esc(name) + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + '>';

  /* ---------- 滑块（M3 粗滑块，可带图标） ---------- */
  ui.slider = function (el, o) {
    o = o || {};
    const min = o.min || 0, max = o.max == null ? 100 : o.max, step = o.step || 1;
    let v = o.value == null ? min : o.value;
    if (!el.querySelector('.sl-track')) el.insertAdjacentHTML('beforeend', '<span class="sl-track"><span class="sl-fill"></span></span><span class="sl-thumb"></span>');
    function set(nv, fire) {
      nv = clamp(nv, min, max); if (step) nv = Math.round((nv - min) / step) * step + min;
      const ch = nv !== v; v = nv;
      el.style.setProperty('--v', (v - min) / (max - min || 1));
      el.setAttribute('aria-valuenow', v);
      if (fire && ch && o.onInput) o.onInput(v);
    }
    set(v);
    const pos = e => { const r = el.getBoundingClientRect(); return (e.clientX - r.left) / Math.max(1, r.width); };
    /* 按在滑块里的图标按钮上（快速设置的静音）：不动 = 点按（交给按钮切换静音，不改音量）；拖动超过 5px 才开始调节。
       原来一按图标音量就跳到图标所在位置，再顺带静音；触屏从图标开始拖也拖不动。移动/松手监听挂在 window 上，没捕获时也收得到 */
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      const btn = e.target.closest && e.target.closest('button,[role=button]'), onBtn = !!(btn && el.contains(btn));
      e.stopPropagation(); if (!onBtn) e.preventDefault();
      const rt = ui.rootOf(el), x0 = e.clientX, id = e.pointerId;
      let active = false;
      const begin = () => { active = true; try { el.setPointerCapture(id); } catch (er) {} el.classList.add('drag'); if (rt) rt.classList.add('cr-sliding'); };   // 拖动中：亮度/夜灯遮罩去掉过渡（shell.css）
      if (!onBtn) { begin(); set(min + pos(e) * (max - min), true); }
      const mv = ev => { if (ev.pointerId !== id) return; if (!active) { if (Math.abs(ev.clientX - x0) < 5) return; begin(); } set(min + pos(ev) * (max - min), true); };
      const up = ev => {
        if (ev.pointerId !== id) return;
        window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
        if (!active) return;
        el.classList.remove('drag'); if (rt) rt.classList.remove('cr-sliding'); o.onChange && o.onChange(v);
        if (onBtn) { const kill = ce => { ce.stopPropagation(); ce.preventDefault(); }; window.addEventListener('click', kill, true); setTimeout(() => window.removeEventListener('click', kill, true), 0); }
      };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    });
    el.tabIndex = 0;
    el.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target !== el && e.target.matches && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(v + step * (o.kstep || 5), true); o.onChange && o.onChange(v); e.preventDefault(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(v - step * (o.kstep || 5), true); o.onChange && o.onChange(v); e.preventDefault(); }
    });
    return { set: nv => set(nv, false), get: () => v, el };
  };

  ui.spinner = s => '<svg class="cr-spin" width="' + (s || 24) + '" height="' + (s || 24) + '" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="none" stroke-width="5" stroke-linecap="round"/></svg>';
  /* 圆环进度（0..1） */
  ui.ring = (p, s) => { const r = 21, c = 2 * Math.PI * r; return '<svg class="cr-ring" width="' + (s || 48) + '" height="' + (s || 48) + '" viewBox="0 0 48 48"><circle cx="24" cy="24" r="' + r + '" fill="none" stroke-width="3" class="bg"/><circle cx="24" cy="24" r="' + r + '" fill="none" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - clamp(p, 0, 1)) + '" transform="rotate(-90 24 24)" class="fg"/></svg>'; };

  /* ---------- 文件类型图标 ---------- */
  ui.fileIcon = function (st) {
    if (!st) return 'draft';
    if (st.isDir) return 'folder.f';
    const m = st.mime || '';
    if (/^image\//.test(m)) return 'image.f';
    if (/^video\//.test(m)) return 'movie.f';
    if (/^audio\//.test(m)) return 'audio_file.f';
    if (/pdf/.test(m)) return 'picture_as_pdf';
    if (/zip/.test(m)) return 'folder_zip';
    if (/html|javascript|json|css|x-python|x-sh|x-c/.test(m)) return 'code';
    if (/^text\//.test(m)) return 'description.f';
    return 'draft.f';
  };
  ui.fileColor = function (st) {
    if (!st) return 'gray';
    if (st.isDir) return 'folder';
    const m = st.mime || '';
    if (/^image\//.test(m)) return 'red';
    if (/^video\//.test(m)) return 'red';
    if (/^audio\//.test(m)) return 'red';
    if (/pdf/.test(m)) return 'red';
    if (/html|javascript|json|css/.test(m)) return 'green';
    if (/^text\//.test(m)) return 'blue';
    return 'gray';
  };
  ui.fmtTime = function (t) {
    const d = new Date(t), now = new Date();
    if (d.toDateString() === now.toDateString()) return '今天 ' + OSSim.u.fmtDate(d, 'HH:mm');
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return '昨天 ' + OSSim.u.fmtDate(d, 'HH:mm');
    return OSSim.u.fmtDate(d, d.getFullYear() === now.getFullYear() ? 'M月D日 HH:mm' : 'YYYY年M月D日');
  };

  /* ---------- 文件选择器（打开 / 另存为） ----------
     ui.chooser(S, { mode:'open'|'save'|'folder', title, name, filter: st => bool, start }) → Promise<path|null> */
  ui.chooser = function (S, o) {
    o = o || {};
    const fs = S.fs;
    const roots = [{ p: S.paths.my, n: '我的文件', i: 'computer' }, { p: S.paths.dl, n: '下载', i: 'download' }];
    if (S.linuxOn()) roots.push({ p: S.paths.linux, n: 'Linux 文件', i: 'terminal' });
    roots.push({ p: S.paths.drive, n: 'Google 云端硬盘', i: 'cloud' });
    let cur = o.start && fs.isDir(o.start) ? o.start : S.paths.dl, sel = null;
    const el = h('<div class="cr-chooser"><div class="ch-side">' + roots.map(r => '<div class="ch-root" data-p="' + esc(r.p) + '">' + ic(r.i) + '<span>' + esc(r.n) + '</span></div>').join('') + '</div>' +
      '<div class="ch-main"><div class="ch-path"></div><div class="ch-list"></div>' +
      (o.mode === 'save' ? '<label class="cr-field ch-name"><span class="fl">文件名</span><input class="cr-input" spellcheck="false" value="' + esc(o.name || '') + '"></label>' : '') + '</div></div>');
    const list = q('.ch-list', el), path = q('.ch-path', el);
    function label(p) { const r = roots.slice().sort((a, b) => b.p.length - a.p.length).find(r => p === r.p || p.indexOf(r.p + '/') === 0); if (!r) return [p]; const rest = p.slice(r.p.length).split('/').filter(Boolean); return [r.n].concat(rest); }
    function paint() {
      qa('.ch-root', el).forEach(x => x.classList.toggle('on', cur === x.getAttribute('data-p') || cur.indexOf(x.getAttribute('data-p') + '/') === 0));
      const parts = label(cur);
      path.innerHTML = parts.map((n, i) => '<span class="crumb" data-up="' + (parts.length - 1 - i) + '">' + esc(n) + '</span>').join(ic('chevron_right'));
      let items = [];
      try { items = fs.list(cur); } catch (e) {}
      if (o.mode === 'folder') items = items.filter(s => s.isDir);
      else if (o.filter) items = items.filter(s => s.isDir || o.filter(s));
      list.innerHTML = items.length ? items.map(s => '<div class="ch-it' + (sel === s.path ? ' on' : '') + '" data-p="' + esc(s.path) + '" data-d="' + (s.isDir ? 1 : 0) + '">' + ic(ui.fileIcon(s), 'fc-' + ui.fileColor(s)) + '<span class="n">' + esc(s.name) + '</span><span class="m">' + (s.isDir ? '文件夹' : OSSim.u.fmtBytes(s.size)) + '</span><span class="m">' + esc(ui.fmtTime(s.mtime)) + '</span></div>').join('') : '<div class="ch-empty">此文件夹为空</div>';
    }
    el.addEventListener('click', e => {
      const r = e.target.closest('.ch-root'); if (r) { cur = r.getAttribute('data-p'); sel = null; paint(); return; }
      const c = e.target.closest('.crumb'); if (c) { let n = +c.getAttribute('data-up'); while (n-- > 0) cur = fs.dirname(cur); sel = null; paint(); return; }
      const it = e.target.closest('.ch-it'); if (!it) return;
      if (it.getAttribute('data-d') === '1' && o.mode === 'folder') { sel = it.getAttribute('data-p'); paint(); return; }
      if (it.getAttribute('data-d') === '1') return;
      sel = it.getAttribute('data-p');
      if (o.mode === 'save') q('.ch-name input', el).value = fs.basename(sel);
      paint();
    });
    el.addEventListener('dblclick', e => {
      const it = e.target.closest('.ch-it'); if (!it) return;
      if (it.getAttribute('data-d') === '1') { cur = it.getAttribute('data-p'); sel = null; paint(); }
      else if (o.mode !== 'save') { sel = it.getAttribute('data-p'); q('.cr-btn.primary', d.el).click(); }
    });
    paint();
    const d = ui.dialog({
      title: o.title || (o.mode === 'save' ? '另存为' : o.mode === 'folder' ? '选择文件夹' : '打开文件'), body: el, width: 720,
      buttons: [{ label: '取消', kind: 'text', value: null }, { label: o.mode === 'save' ? '保存' : o.mode === 'folder' ? '选择' : '打开', kind: 'primary', value: '__ok', action: () => {
        if (o.mode === 'save') { const n = q('.ch-name input', el).value.trim(); if (!n || /[\/]/.test(n)) return false; d._v = fs.join(fs.split(cur).concat(n)); return; }
        if (o.mode === 'folder') { d._v = sel || cur; return; }
        if (!sel) return false; d._v = sel;
      } }]
    });
    return d.promise.then(v => v === '__ok' ? d._v : null);
  };
})();
