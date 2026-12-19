/* ===========================================================
   macOS · 界面库 NS.ui（无状态；所有浮层放进调用方给的 container）
   menu(items, pos, opts)      菜单（子菜单、快捷键提示、勾选、禁用、分隔线、键盘导航）
     item = { label, key:'⇧⌘N', action(), disabled, checked, sub:[...] | () => [...], sep:true, header:'标题', icon:svgHtml, tags:true }
     pos  = { x, y } | { anchor:el, side:'bottom'|'right', align:'start'|'end'|'center', dx, dy }
     opts = { container, onClose, minWidth, noIndent, onKey(e) → true 表示已处理, className }
   alert(opts) → Promise<{ index, value, checked }>   提醒弹窗（系统级居中 / 依附窗口）
   sheet(winEl, html|el, { width }) → { el, close() }    从标题栏下滑出的表单
   matchKey(e, '⇧⌘N')  快捷键匹配（PC 上 Ctrl 等同 ⌘）
   icon(id, size)、switchHtml、segHtml、popupHtml、slider(el, o)
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.macos = OSSim.ns.macos || {};
  const { h, esc, clamp } = OSSim.u;
  const ui = NS.ui = {};
  const open = new Set();          // 打开中的菜单链（根菜单）

  const scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
  function localRect(el, cont) {
    const r = el.getBoundingClientRect(), c = cont.getBoundingClientRect(), s = scale();
    return { x: (r.left - c.left) / s, y: (r.top - c.top) / s, w: r.width / s, h: r.height / s };
  }
  function defaultLayer() { return document.querySelector('.os-macos .mx-poplayer') || document.querySelector('.os-macos') || document.body; }

  /* ---------------- 快捷键 ---------------- */
  const KEYNAME = { '↩': 'Enter', '⎋': 'Escape', '⌫': 'Backspace', '⌦': 'Delete', '→': 'ArrowRight', '←': 'ArrowLeft', '↑': 'ArrowUp', '↓': 'ArrowDown', '⇥': 'Tab', '空格': ' ', 'Space': ' ', 'Esc': 'Escape' };
  function parseKey(k) {
    if (!k) return null;
    const o = { meta: false, shift: false, alt: false, ctrl: false, key: '' };
    let s = String(k);
    for (;;) {
      const c = s[0];
      if (c === '⌘') o.meta = true; else if (c === '⇧') o.shift = true; else if (c === '⌥') o.alt = true; else if (c === '⌃') o.ctrl = true; else break;
      s = s.slice(1);
    }
    o.key = KEYNAME[s] || s;
    return o;
  }
  ui.parseKey = parseKey;
  ui.matchKey = function (e, k) {
    const p = typeof k === 'string' ? parseKey(k) : k;
    if (!p || !p.key) return false;
    const cmd = e.metaKey || e.ctrlKey;
    if (p.meta !== cmd) return false;
    if (p.ctrl && !e.ctrlKey) return false;
    if (!!p.shift !== e.shiftKey) {
      // ⇧ 产生的符号键（如 ? : +）不严格要求
      if (!(p.key.length === 1 && !/[a-z0-9]/i.test(p.key))) return false;
    }
    if (!!p.alt !== e.altKey) return false;
    let key = e.key;
    if (key && key.length === 1) key = key.toLowerCase();
    let want = p.key.length === 1 ? p.key.toLowerCase() : p.key;
    if (e.code && /^Key[A-Z]$/.test(e.code) && want.length === 1 && /[a-z]/.test(want)) return e.code.slice(3).toLowerCase() === want;
    if (e.code && /^Digit\d$/.test(e.code) && /\d/.test(want)) return e.code.slice(5) === want;
    if (want === ',' && e.code === 'Comma') return true;
    if (want === '.' && e.code === 'Period') return true;
    return key === want;
  };

  /* ---------------- 菜单 ---------------- */
  function normItems(items) {
    const arr = (typeof items === 'function' ? items() : items) || [];
    const out = [];
    arr.forEach(it => {
      if (!it) return;
      if (it === '-' || it.sep) { if (out.length && !out[out.length - 1].sep) out.push({ sep: true }); return; }
      if (it.hidden) return;
      out.push(it);
    });
    while (out.length && out[out.length - 1].sep) out.pop();
    return out;
  }
  const CHECK = '<svg class="mx-mi-check" viewBox="0 0 12 12"><path d="M2 6.5 4.8 9.3 10 2.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SUBARROW = '<svg class="mx-mi-sub" viewBox="0 0 8 10"><path d="M2 1.2 6 5 2 8.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const TAGCOLORS = ['#ff453a', '#ff9f0a', '#ffd60a', '#32d74b', '#0a84ff', '#bf5af2', '#98989d'];
  ui.TAGCOLORS = TAGCOLORS;

  function buildMenu(items, opts) {
    const list = normItems(items);
    const el = h('<div class="mx-menu' + (opts.noIndent ? ' mx-noindent' : '') + (opts.className ? ' ' + opts.className : '') + '" tabindex="-1"></div>');
    if (opts.minWidth) el.style.minWidth = opts.minWidth + 'px';
    const rows = [];
    list.forEach((it, i) => {
      if (it.sep) { el.appendChild(h('<div class="mx-msep"></div>')); return; }
      if (it.tags) {
        const t = h('<div class="mx-mi-tags">' + TAGCOLORS.map((c, j) => '<i data-tag="' + j + '" style="background:' + c + '"></i>').join('') + '</div>');
        el.appendChild(t);
        t.addEventListener('click', e => { const g = e.target.closest('[data-tag]'); if (g && it.action) { closeChain(); it.action(+g.dataset.tag); } });
        return;
      }
      const dis = typeof it.disabled === 'function' ? it.disabled() : !!it.disabled;
      const chk = typeof it.checked === 'function' ? it.checked() : it.checked;
      const r = h('<div class="mx-mi' + (it.header ? ' mx-header' : '') + (dis ? ' mx-disabled' : '') + (it.tall ? ' mx-tall' : '') + '">' +
        (chk ? (chk === '-' ? '<span class="mx-mi-check" style="font-weight:700;top:3px">–</span>' : CHECK) : '') +
        (it.icon ? '<span class="mx-mi-icon">' + it.icon + '</span>' : '') +
        '<span class="mx-mi-label">' + (it.html || esc(it.header || it.label)) + '</span>' +
        (it.key ? '<span class="mx-mi-key">' + esc(it.key) + '</span>' : '') +
        (it.sub ? SUBARROW : '') + '</div>');
      r._it = it; r._dis = dis || !!it.header;
      rows.push(r);
      el.appendChild(r);
    });
    return { el, rows, list };
  }

  let chainRoot = null;
  function closeChain(instant) { if (chainRoot) chainRoot.close(instant); }
  ui.closeMenus = closeChain;
  ui.menuOpen = () => !!chainRoot;

  ui.menu = function (items, pos, opts) {
    opts = opts || {};
    if (!opts._child) closeChain(true);
    const cont = opts.container || defaultLayer();
    const m = buildMenu(items, opts);
    const el = m.el;
    if (!m.rows.length && !m.list.length) el.appendChild(h('<div class="mx-mi mx-disabled"><span class="mx-mi-label">无</span></div>'));
    el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden';
    cont.appendChild(el);
    const cw = cont.clientWidth, ch = cont.clientHeight;
    const w = el.offsetWidth, hh0 = el.offsetHeight;
    let x, y;
    if (pos.anchor) {
      const a = localRect(pos.anchor, cont);
      if (pos.side === 'right') {
        x = a.x + a.w + 2; y = a.y - 5;
        if (x + w > cw - 4) x = a.x - w - 2;
      } else {
        x = pos.align === 'end' ? a.x + a.w - w : pos.align === 'center' ? a.x + a.w / 2 - w / 2 : a.x;
        y = pos.side === 'top' ? a.y - hh0 - (pos.gap || 0) : a.y + a.h + (pos.gap == null ? 0 : pos.gap);
      }
    } else {
      x = pos.x; y = pos.y;
      if (x + w > cw - 4) x = Math.max(4, x - w);
      if (y + hh0 > ch - 4) y = Math.max(28, ch - hh0 - 6);
    }
    x += pos.dx || 0; y += pos.dy || 0;
    if (hh0 > ch - 30) { el.style.maxHeight = (ch - 34) + 'px'; el.classList.add('mx-menu-scroll'); y = 28; }
    el.style.left = Math.round(clamp(x, 4, Math.max(4, cw - w - 4))) + 'px';
    el.style.top = Math.round(Math.max(pos.anchor && pos.side !== 'right' ? 0 : 4, Math.min(y, ch - el.offsetHeight - 4))) + 'px';
    el.style.visibility = '';

    let hl = -1, child = null, subTimer = null, closed = false;
    const api = { el, close, parent: opts._parent || null, opts };
    function setHl(i) {
      if (hl >= 0 && m.rows[hl]) m.rows[hl].classList.remove('mx-hl');
      hl = i;
      if (hl >= 0 && m.rows[hl]) m.rows[hl].classList.add('mx-hl');
    }
    function openSub(i, focusFirst) {
      const r = m.rows[i]; if (!r || !r._it.sub || r._dis) return;
      if (child && child._row === r) return;
      if (child) child.close(true);
      child = ui.menu(r._it.sub, { anchor: r, side: 'right' }, { container: cont, _child: true, _parent: api, minWidth: r._it.subWidth });
      child._row = r;
      if (focusFirst) child.moveHl(1);
    }
    api.moveHl = function (d) {
      const n = m.rows.length; if (!n) return;
      let i = hl;
      for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (i < 0) i = n - 1; if (!m.rows[i]._dis) { setHl(i); return; } }
    };
    function activate(r) {
      const it = r._it;
      if (r._dis) return;
      if (it.sub) { openSub(m.rows.indexOf(r), true); return; }
      // 选中闪烁一下再关闭（macOS 习惯）
      r.classList.remove('mx-hl');
      setTimeout(() => r.classList.add('mx-hl'), 60);
      setTimeout(() => {
        const root = rootOf(api); root.close(false);
        if (it.action) try { it.action(); } catch (e) { console.error(e); }
      }, 130);
    }
    function rootOf(a) { while (a.parent) a = a.parent; return a; }
    el.addEventListener('pointermove', e => {
      const r = e.target.closest('.mx-mi');
      if (!r || !el.contains(r)) return;
      const i = m.rows.indexOf(r);
      if (i < 0 || i === hl) return;
      setHl(r._dis && !r._it.sub ? -1 : i);
      clearTimeout(subTimer);
      if (r._it.sub && !r._dis) subTimer = setTimeout(() => openSub(i), 110);
      else if (child) subTimer = setTimeout(() => { if (child) { child.close(true); child = null; } }, 160);
    });
    el.addEventListener('pointerleave', () => { if (!child) setHl(-1); });
    el.addEventListener('pointerup', e => {
      const r = e.target.closest('.mx-mi');
      if (r && el.contains(r)) { e.stopPropagation(); activate(r); }
    });
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('contextmenu', e => e.preventDefault());

    function onKey(e) {
      if (closed) return;
      if (child) return; // 子菜单优先
      if (opts.onKey && opts.onKey(e, api)) { e.preventDefault(); e.stopPropagation(); return; }
      const k = e.key;
      if (k === 'ArrowDown') api.moveHl(1);
      else if (k === 'ArrowUp') api.moveHl(-1);
      else if (k === 'ArrowRight') { if (hl >= 0 && m.rows[hl]._it.sub) openSub(hl, true); else if (rootOf(api).opts.onNav) rootOf(api).opts.onNav(1); else return; }
      else if (k === 'ArrowLeft') { if (api.parent) { api.parent._clearChild(); close(true); } else if (opts.onNav) opts.onNav(-1); else return; }
      else if (k === 'Enter' || k === ' ') { if (hl >= 0) activate(m.rows[hl]); else return; }
      else if (k === 'Escape') { if (api.parent) { api.parent._clearChild(); close(true); } else close(false); }
      else return;
      e.preventDefault(); e.stopPropagation();
    }
    api._clearChild = () => { child = null; };
    document.addEventListener('keydown', onKey, true);
    let outside = null;
    if (!opts._child) {
      outside = e => {
        let a = api; const inside = (function chk(x) { return x && (x.el.contains(e.target) || (x._childRef && chk(x._childRef()))); })(api);
        if (inside) return;
        if (opts.ignore && opts.ignore(e)) return;
        close(true);
      };
      setTimeout(() => { if (!closed) document.addEventListener('pointerdown', outside, true); }, 0);
      chainRoot = api;
    }
    api._childRef = () => child;
    function close(instant) {
      if (closed) return; closed = true;
      clearTimeout(subTimer);
      if (child) { child.close(instant); child = null; }
      document.removeEventListener('keydown', onKey, true);
      if (outside) document.removeEventListener('pointerdown', outside, true);
      if (chainRoot === api) chainRoot = null;
      if (instant) el.remove();
      else { el.classList.add('mx-closing'); setTimeout(() => el.remove(), 180); }
      if (opts.onClose) opts.onClose();
    }
    if (opts.selectFirst) api.moveHl(1);
    return api;
  };

  /* 应用图标统一入口：'sa:<id>' = 共享商店应用（加 macOS 图标的留白和投影），其余交给美术包 */
  NS.iconSvg = function (id, o) {
    o = o || {};
    if (NS.customIcons && NS.customIcons[id]) return NS.customIcons[id](o.size || 64);
    if (String(id).indexOf('sa:') === 0 && OSSim.storeApps) {
      const s = o.size || 64;
      const inner = OSSim.storeApps.icon(id.slice(3), { size: 100, style: 'apple' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 100 100"><g style="filter:drop-shadow(0 1.2px 1.6px rgba(0,0,0,.28))"><svg x="9.8" y="9.8" width="80.4" height="80.4" viewBox="0 0 100 100">' + inner + '</svg></g></svg>';
    }
    return OSSim.art.apple.icon(id, o);
  };
  /* ---------------- 图标 / 控件 HTML ---------------- */
  ui.icon = function (id, size, extra) {
    const A = OSSim.art.apple;
    const s = size || 32;
    let svg = NS.iconSvg(id, { size: s, mode: 'mac', date: new Date() });
    return '<span class="mx-icon-img"' + (extra ? ' ' + extra : '') + ' style="width:' + s + 'px;height:' + s + 'px">' + svg + '</span>';
  };
  /* attrs 里带 class="…" 时并进基础类名（否则会出现两个 class 属性，后一个被浏览器丢掉） */
  const withCls = (base, attrs) => { attrs = attrs || ''; const m = attrs.match(/(^|\s)class="([^"]*)"/); return m ? 'class="' + base + ' ' + m[2] + '" ' + attrs.replace(m[0], ' ') : 'class="' + base + '" ' + attrs; };
  ui.switchHtml = (on, attrs) => '<button ' + withCls('mx-switch' + (on ? ' mx-on' : ''), attrs) + '></button>';
  ui.segHtml = (opts, val, attrs) => '<div ' + withCls('mx-seg', attrs) + '>' + opts.map(o => '<button data-v="' + esc(o.v) + '" class="' + (String(o.v) === String(val) ? 'mx-on' : '') + '"' + (o.title ? ' title="' + esc(o.title) + '"' : '') + '>' + (o.html || esc(o.label)) + '</button>').join('') + '</div>';
  ui.popupHtml = (opts, val, attrs) => {
    const cur = opts.find(o => String(o.v) === String(val)) || opts[0] || { label: '' };
    return '<label ' + withCls('mx-popup', attrs) + '><span class="mx-pv">' + esc(cur.label) + '</span><select>' +
      opts.map(o => '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select></label>';
  };
  /* 绑定 root 下所有 .mx-switch / .mx-seg / .mx-popup / .mx-check：fn(key, value, el)，key 取 data-k */
  ui.bindControls = function (root, fn) {
    root.addEventListener('click', e => {
      const sw = e.target.closest('.mx-switch');
      if (sw && root.contains(sw)) { sw.classList.toggle('mx-on'); fn(sw.dataset.k, sw.classList.contains('mx-on'), sw); return; }
      const sb = e.target.closest('.mx-seg > button');
      if (sb && root.contains(sb)) {
        const seg = sb.parentNode; seg.querySelectorAll('button').forEach(b => b.classList.toggle('mx-on', b === sb));
        fn(seg.dataset.k, sb.dataset.v, seg); return;
      }
      const ck = e.target.closest('.mx-check, .mx-radio');
      if (ck && root.contains(ck)) {
        if (ck.classList.contains('mx-radio')) {
          const g = ck.dataset.k; root.querySelectorAll('.mx-radio[data-k="' + g + '"]').forEach(x => x.classList.toggle('mx-on', x === ck));
          fn(g, ck.dataset.v, ck);
        } else { ck.classList.toggle('mx-on'); fn(ck.dataset.k, ck.classList.contains('mx-on'), ck); }
      }
    });
    root.addEventListener('change', e => {
      const sel = e.target.closest('.mx-popup select');
      if (sel && root.contains(sel)) {
        const p = sel.closest('.mx-popup');
        p.querySelector('.mx-pv').textContent = sel.options[sel.selectedIndex].text;
        fn(p.dataset.k, sel.value, p);
      }
    });
  };
  /* 滑块：el 为空容器；o = { value 0..1, onInput(v), onChange(v), ticks } */
  ui.slider = function (el, o) {
    el.classList.add('mx-slider');
    el.setAttribute('data-wm-nodrag', '');   // 放在工具栏（窗口拖拽区）里时，拖滑块不带着窗口走
    if (o.ticks) el.classList.add('mx-ticks');
    el.innerHTML = '<div class="mx-track"><div class="mx-fillbar"></div></div>' +
      (o.ticks ? Array.from({ length: o.ticks }, (_, i) => '<i class="mx-tick" style="left:' + (5 + i * (100 - 10 / 1) / (o.ticks - 1)) + '%"></i>').join('') : '') + '<div class="mx-knob"></div>';
    const fill = el.querySelector('.mx-fillbar'), knob = el.querySelector('.mx-knob');
    let v = clamp(o.value || 0, 0, 1);
    let dr = null;   // 拖动中缓存的 { r: 视口矩形, W: 逻辑宽度 }，避免每次移动都强制布局
    function paint() {
      const W = (dr && dr.W) || el.clientWidth || 100, pad = o.ticks ? 5 : 10;
      const px = pad + v * (W - pad * 2);
      knob.style.left = px + 'px'; fill.style.width = px + 'px';
      if (o.ticks) fill.style.display = 'none';
    }
    function at(e) {
      const r = dr ? dr.r : el.getBoundingClientRect(), s = scale(), pad = o.ticks ? 5 : 10;
      let nv = clamp(((e.clientX - r.left) / s - pad) / (r.width / s - pad * 2), 0, 1);
      if (o.ticks) nv = Math.round(nv * (o.ticks - 1)) / (o.ticks - 1);
      return nv;
    }
    /* 跟手：按下时量一次尺寸、捕获指针；拖动中只改样式（无过渡），值没变就不回调 */
    OSSim.u.drag(el, {
      start: e => { dr = { r: el.getBoundingClientRect(), W: el.clientWidth }; try { el.setPointerCapture(e.pointerId); } catch (er) {} v = at(e); paint(); o.onInput && o.onInput(v); },
      move: e => { const nv = at(e); if (nv === v) return; v = nv; paint(); o.onInput && o.onInput(v); },
      end: () => { dr = null; o.onChange && o.onChange(v); }
    });
    requestAnimationFrame(paint);
    return { set(nv) { v = clamp(nv, 0, 1); paint(); }, get: () => v, paint };
  };

  /* ---------------- 提醒弹窗 ----------------
     o = { container, icon: html, title, message, buttons:['好'] | [{label, primary, danger, cancel}], input:{value, placeholder, type},
           checkbox:'不再询问', countdown:{ seconds, format: n => '…', onEnd: index }, attachTo: winEl }   */
  ui.alert = function (o) {
    return new Promise(resolve => {
      const cont = o.attachTo || o.container || defaultLayer();
      const btns = (o.buttons || ['好']).map(b => typeof b === 'string' ? { label: b } : b);
      if (!btns.some(b => b.primary)) btns[0].primary = true;
      const wrap = h('<div class="mx-alert-wrap' + (o.attachTo ? ' mx-alert-attached' : '') + '"><div class="mx-alert" role="dialog">' +
        '<div class="mx-alert-icon">' + (o.icon || '') + '</div>' +
        '<div class="mx-alert-title">' + esc(o.title || '') + '</div>' +
        (o.message || o.countdown ? '<div class="mx-alert-msg">' + (o.message ? (o.html ? o.message : esc(o.message)) : '') + '</div>' : '') +
        (o.input ? '<input class="mx-field mx-alert-input" type="' + (o.input.type || 'text') + '" placeholder="' + esc(o.input.placeholder || '') + '" value="' + esc(o.input.value || '') + '">' : '') +
        (o.checkbox ? '<div class="mx-check mx-alert-check"><span class="mx-box"></span><span>' + esc(o.checkbox) + '</span></div>' : '') +
        '<div class="mx-alert-btns' + (btns.length > 2 ? ' mx-stack' : '') + '">' +
        btns.map((b, i) => '<button class="mx-btn' + (b.primary ? ' mx-primary' : '') + (b.danger ? ' mx-danger' : '') + '" data-i="' + i + '">' + esc(b.label) + '</button>').join('') +
        '</div></div></div>');
      cont.appendChild(wrap);
      const card = wrap.querySelector('.mx-alert');
      const input = wrap.querySelector('.mx-alert-input');
      const ck = wrap.querySelector('.mx-alert-check');
      if (ck) ck.addEventListener('click', () => ck.classList.toggle('mx-on'));
      let timer = null, done = false;
      const msgEl = wrap.querySelector('.mx-alert-msg');
      if (o.countdown) {
        let n = o.countdown.seconds;
        const paint = () => { if (msgEl) msgEl.textContent = o.countdown.format(n); };
        paint();
        timer = setInterval(() => { n--; paint(); if (n <= 0) finish(o.countdown.onEnd == null ? btns.findIndex(b => b.primary) : o.countdown.onEnd); }, 1000);
      }
      function finish(i) {
        if (done) return; done = true;
        clearInterval(timer);
        document.removeEventListener('keydown', key, true);
        wrap.classList.add('mx-closing');
        setTimeout(() => wrap.remove(), 160);
        resolve({ index: i, value: input ? input.value : undefined, checked: ck ? ck.classList.contains('mx-on') : false, cancelled: !!(btns[i] && btns[i].cancel) });
      }
      function key(e) {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(btns.findIndex(b => b.primary)); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const c = btns.findIndex(b => b.cancel); finish(c >= 0 ? c : btns.length - 1); }
      }
      document.addEventListener('keydown', key, true);
      wrap.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) finish(+b.dataset.i); });
      wrap.addEventListener('pointerdown', e => { if (e.target === wrap) { e.stopPropagation(); card.classList.remove('mx-shake'); void card.offsetWidth; card.classList.add('mx-shake'); } });
      if (input) setTimeout(() => { input.focus(); input.select(); }, 50);
      ui._lastAlert = { close: () => finish(btns.length - 1) };
    });
  };

  /* ---------------- sheet ---------------- */
  ui.sheet = function (winEl, content, o) {
    o = o || {};
    const host = winEl.querySelector('.mx-win-inner') || winEl;
    const wrap = h('<div class="mx-sheet-wrap"><div class="mx-sheet"></div></div>');
    const card = wrap.firstChild;
    if (o.width) card.style.width = o.width + 'px';
    if (typeof content === 'string') card.innerHTML = content; else card.appendChild(content);
    host.appendChild(wrap);
    winEl.classList.add('mx-has-sheet');
    requestAnimationFrame(() => wrap.classList.add('mx-in'));
    let closed = false;
    const api = {
      el: card,
      close() {
        if (closed) return; closed = true;
        wrap.classList.remove('mx-in'); wrap.classList.add('mx-out');
        winEl.classList.remove('mx-has-sheet');
        setTimeout(() => wrap.remove(), 260);
        o.onClose && o.onClose();
      }
    };
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); api.close(); } });
    return api;
  };

  /* 简单的 tooltip（悬停 700ms 出现） */
  ui.tooltip = function (cont, anchor, text) {
    const t = h('<div class="mx-tooltip">' + esc(text) + '</div>');
    cont.appendChild(t);
    const a = localRect(anchor, cont);
    t.style.left = Math.round(clamp(a.x + a.w / 2 - t.offsetWidth / 2, 4, cont.clientWidth - t.offsetWidth - 4)) + 'px';
    t.style.top = Math.round(a.y + a.h + 6) + 'px';
    return () => t.remove();
  };
  ui.localRect = localRect;
})();
