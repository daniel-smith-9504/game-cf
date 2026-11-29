/* ===========================================================
   OSSim 内核 · touch-keys.js —— 触屏模式：键盘
   · OSSim.touch.keys.press('Control+Alt+Delete')  按组合键（依次按下修饰键 → 主键 → 倒序抬起）
   · keys.typeText('你好 abc')                      输入文字
   · keys.open() / close() / isOpen()               悬浮球的"键盘"：焦点在输入框就直接弹它的输入法，
                                                    否则聚焦隐藏的代理 textarea，把输入法的输入转成合成按键
   · keys.toggleSticky('Control')                   粘滞修饰键：下一次按键/点击带上它
   合成按键的目标 = 当前焦点元素（会穿进同源 iframe，即虚拟机里的系统）；没有被 preventDefault 时
   在 input/textarea/contenteditable 里补上默认行为（插入、退格、删除、回车、方向键、全选、复制粘贴、撤销、Tab 切换焦点）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const T = OSSim.touch = OSSim.touch || {};
  const K = T.keys = {};
  const em = new OSSim.Emitter();
  K.on = (t, f) => em.on(t, f);

  const MOD = { Control: 'ctrlKey', Alt: 'altKey', Shift: 'shiftKey', Meta: 'metaKey' };
  const NAMED = {
    Control: ['ControlLeft', 17, 1], Alt: ['AltLeft', 18, 1], Shift: ['ShiftLeft', 16, 1], Meta: ['MetaLeft', 91, 1],
    Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], Backspace: ['Backspace', 8], Delete: ['Delete', 46], Insert: ['Insert', 45],
    ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40],
    Home: ['Home', 36], End: ['End', 35], PageUp: ['PageUp', 33], PageDown: ['PageDown', 34], ' ': ['Space', 32],
    ContextMenu: ['ContextMenu', 93], PrintScreen: ['PrintScreen', 44]
  };
  for (let i = 1; i <= 12; i++) NAMED['F' + i] = ['F' + i, 111 + i];
  const PUNCT = { '-': ['Minus', 189], '=': ['Equal', 187], '[': ['BracketLeft', 219], ']': ['BracketRight', 221], '\\': ['Backslash', 220], ';': ['Semicolon', 186], "'": ['Quote', 222], ',': ['Comma', 188], '.': ['Period', 190], '/': ['Slash', 191], '`': ['Backquote', 192] };
  const SHIFTED = { '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/', '~': '`' };
  function info(key) {
    if (NAMED[key]) return { key, code: NAMED[key][0], keyCode: NAMED[key][1], location: NAMED[key][2] || 0 };
    if (key.length === 1) {
      if (/[a-z]/i.test(key)) return { key, code: 'Key' + key.toUpperCase(), keyCode: key.toUpperCase().charCodeAt(0), shift: key !== key.toLowerCase() };
      if (/[0-9]/.test(key)) return { key, code: 'Digit' + key, keyCode: 48 + +key };
      const b = SHIFTED[key] || key;
      if (/[0-9]/.test(b)) return { key, code: 'Digit' + b, keyCode: 48 + +b, shift: true };
      if (PUNCT[b]) return { key, code: PUNCT[b][0], keyCode: PUNCT[b][1], shift: !!SHIFTED[key] };
    }
    return { key, code: '', keyCode: 0 };
  }

  /* ---------- 粘滞修饰键 ---------- */
  const sticky = { Control: false, Alt: false, Shift: false, Meta: false };
  K.sticky = () => Object.assign({}, sticky);
  K.toggleSticky = name => { sticky[name] = !sticky[name]; em.emit('sticky', K.sticky()); };
  K.clearSticky = () => { if (Object.keys(sticky).some(k => sticky[k])) { Object.keys(sticky).forEach(k => { sticky[k] = false; }); em.emit('sticky', K.sticky()); } };
  K.mods = () => ({ ctrlKey: sticky.Control, altKey: sticky.Alt, shiftKey: sticky.Shift, metaKey: sticky.Meta });

  /* ---------- 目标 ---------- */
  let proxy = null, pOn = false, pTarget = null, composing = false, preview = null, clip = '';
  const SENT = '​​';     // 代理输入框里的"垫底"字符：有东西可删，退格才会产生输入事件
  function deepActive(doc) {
    let a = doc.activeElement;
    while (a && a.tagName === 'IFRAME') {
      let d = null; try { d = a.contentDocument; } catch (e) {}
      if (!d || !d.activeElement) break;
      a = d.activeElement;
    }
    return a;
  }
  K.target = function () {
    if (pOn && pTarget && pTarget.isConnected) return pTarget;
    const a = deepActive(document);
    return a && a !== proxy ? a : document.body;
  };
  K.setTarget = el => { pTarget = el || null; };
  K.proxyOn = () => pOn;
  // 键盘只开一次：用户在系统里把键盘收起（可视区域高度恢复）就结束键盘模式，之后点屏幕不会再弹，要从悬浮球重新打开
  let baseH = 0, kbSeen = false, openedAt = 0;
  const vvH = () => (window.visualViewport ? window.visualViewport.height : window.innerHeight);
  function onVV() {
    if (!pOn) return;
    if (vvH() < baseH * 0.82) kbSeen = true;
    else if (kbSeen && vvH() >= baseH * 0.9) K.close();
  }
  K.keyboardHidden = () => pOn && performance.now() - openedAt > 700 && vvH() >= baseH * 0.9;
  const isEd = el => !!(T.ev && T.ev.isEditable(el));
  const isField = t => t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
  const winOf = el => (el.ownerDocument && el.ownerDocument.defaultView) || window;

  function kev(el, type, inf, m) {
    const W = winOf(el);
    const cc = type === 'keypress' ? (inf.key === 'Enter' ? 13 : inf.key.length === 1 ? inf.key.charCodeAt(0) : 0) : 0;
    const kc = type === 'keypress' ? cc : inf.keyCode;
    const ev = new W.KeyboardEvent(type, {
      key: inf.key, code: inf.code, location: inf.location || 0, bubbles: true, cancelable: true, composed: true, view: W,
      ctrlKey: !!m.ctrlKey, altKey: !!m.altKey, shiftKey: !!m.shiftKey, metaKey: !!m.metaKey, repeat: false,
      keyCode: kc, charCode: cc, which: kc
    });
    // 旧属性兜底：有的浏览器不认 init 里的 keyCode / charCode / which
    try { if (ev.keyCode !== kc) Object.defineProperty(ev, 'keyCode', { get: () => kc }); if (ev.which !== kc) Object.defineProperty(ev, 'which', { get: () => kc }); if (ev.charCode !== cc) Object.defineProperty(ev, 'charCode', { get: () => cc }); } catch (e) {}
    return el.dispatchEvent(ev);
  }

  /* ---------- 按键 ---------- */
  K.press = function (combo) {
    const parts = combo.length > 1 && combo.slice(-2) === '++' ? combo.slice(0, -2).split('+').concat(['+']) : combo.split('+');
    const key = parts.pop();
    const order = Object.keys(sticky).filter(k => sticky[k] && parts.indexOf(k) < 0 && k !== key).concat(parts);
    const t = K.target();
    const m = { ctrlKey: false, altKey: false, shiftKey: false, metaKey: false };
    order.forEach(mk => { m[MOD[mk]] = true; kev(t, 'keydown', info(mk), m); });
    if (MOD[key]) {                  // 单独按修饰键（Win / ⌘ / Super）
      m[MOD[key]] = true; kev(t, 'keydown', info(key), m);
      m[MOD[key]] = false; kev(t, 'keyup', info(key), m);
    } else {
      const inf = info(key);
      const sh = m.shiftKey; if (inf.shift) m.shiftKey = true;
      let ok = kev(t, 'keydown', inf, m);
      const printable = key.length === 1 && !m.ctrlKey && !m.metaKey && !m.altKey;
      if (ok && (printable || key === 'Enter')) ok = kev(t, 'keypress', inf, m);
      if (ok) defaultKey(t, key, m);
      kev(t, 'keyup', inf, m);
      m.shiftKey = sh;
    }
    order.slice().reverse().forEach(mk => { m[MOD[mk]] = false; kev(t, 'keyup', info(mk), m); });
    K.clearSticky();
  };
  /* 原样转发一个真实按键事件（蓝牙键盘 / 输入法的功能键） */
  function forward(e) {
    const t = K.target();
    const m = { ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey };
    const inf = { key: e.key, code: e.code, keyCode: e.keyCode, location: e.location };
    let ok = kev(t, e.type, inf, m);
    if (e.type !== 'keydown') return;
    const printable = e.key.length === 1 && !m.ctrlKey && !m.metaKey && !m.altKey;
    if (ok && (printable || e.key === 'Enter')) ok = kev(t, 'keypress', inf, m);
    if (ok && !MOD[e.key]) defaultKey(t, e.key, m);
  }
  K.typeText = function (text) {
    if (!text) return;
    const t = K.target();
    if (isEd(t) && /[^\x00-\x7f]/.test(text)) {          // 输入法上屏的文字：一次 Process 键 + 整段插入
      const inf = { key: 'Process', code: '', keyCode: 229 };
      kev(t, 'keydown', inf, {}); insertText(t, text); kev(t, 'keyup', inf, {});
      return;
    }
    for (const ch of text) K.press(ch === '\n' || ch === '\r' ? 'Enter' : ch);
  };

  /* ---------- 编辑类默认行为 ---------- */
  function exec(t, cmd, val) {
    const doc = t.ownerDocument;
    if (!(doc.activeElement === t || (t.isContentEditable && t.contains(doc.activeElement)))) return false;
    try { return doc.execCommand(cmd, false, val); } catch (e) { return false; }
  }
  function fireInput(t, type, data) {
    const W = winOf(t);
    try { t.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: type, data: data == null ? null : data })); }
    catch (e) { t.dispatchEvent(new W.Event('input', { bubbles: true })); }
  }
  function ceRange(t) {
    const doc = t.ownerDocument, sel = doc.getSelection();
    let r = sel.rangeCount ? sel.getRangeAt(0) : null;
    if (!r || !t.contains(r.commonAncestorContainer)) { r = doc.createRange(); r.selectNodeContents(t); r.collapse(false); sel.removeAllRanges(); sel.addRange(r); }
    return r;
  }
  function insertText(t, s) {
    if (exec(t, s === '\n' && t.isContentEditable ? 'insertLineBreak' : 'insertText', s)) return;
    if (isField(t)) {
      if (t.tagName === 'INPUT' && s === '\n') return;
      if (t.selectionStart == null) t.value += s;
      else t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end');
      fireInput(t, 'insertText', s);
    } else if (t.isContentEditable) {
      const doc = t.ownerDocument, r = ceRange(t);
      r.deleteContents();
      const node = s === '\n' ? doc.createElement('br') : doc.createTextNode(s);
      r.insertNode(node); r.setStartAfter(node); r.collapse(true);
      const sel = doc.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      fireInput(t, s === '\n' ? 'insertLineBreak' : 'insertText', s === '\n' ? null : s);
    }
  }
  function del(t, dir, word) {
    if (!word && exec(t, dir < 0 ? 'delete' : 'forwardDelete')) return;
    if (isField(t)) {
      const v = t.value;
      if (t.selectionStart == null) { if (dir < 0 && v) { t.value = v.slice(0, -1); fireInput(t, 'deleteContentBackward'); } return; }
      let a = t.selectionStart, b = t.selectionEnd;
      if (a === b) {
        if (dir < 0) { if (!a) return; a--; if (a && /[\udc00-\udfff]/.test(v[a])) a--; if (word) { while (a > 0 && /\s/.test(v[a - 1])) a--; while (a > 0 && !/\s/.test(v[a - 1])) a--; } }
        else { if (b >= v.length) return; b++; if (/[\udc00-\udfff]/.test(v[b] || '')) b++; }
      }
      t.setRangeText('', a, b, 'end');
      fireInput(t, dir < 0 ? 'deleteContentBackward' : 'deleteContentForward');
    } else if (t.isContentEditable) {
      const sel = t.ownerDocument.getSelection(); ceRange(t);
      if (sel.isCollapsed && sel.modify) sel.modify('extend', dir < 0 ? 'backward' : 'forward', word ? 'word' : 'character');
      if (!sel.rangeCount || sel.isCollapsed) return;
      sel.getRangeAt(0).deleteContents();
      fireInput(t, dir < 0 ? 'deleteContentBackward' : 'deleteContentForward');
    }
  }
  function moveCaret(t, key, shift, word) {
    if (t.isContentEditable) {
      const sel = t.ownerDocument.getSelection(); if (!sel.modify) return; ceRange(t);
      const dir = /Left|Up|Home/.test(key) ? 'backward' : 'forward';
      sel.modify(shift ? 'extend' : 'move', dir, /Up|Down/.test(key) ? 'line' : /Home|End/.test(key) ? 'lineboundary' : word ? 'word' : 'character');
      return;
    }
    if (!isField(t) || t.selectionStart == null) return;
    const v = t.value, a = t.selectionStart, b = t.selectionEnd, back = t.selectionDirection === 'backward';
    const anchor = back ? b : a;
    let pos = back ? a : b;
    if (!shift && a !== b && (key === 'ArrowLeft' || key === 'ArrowRight')) { const p = key === 'ArrowLeft' ? a : b; t.setSelectionRange(p, p); return; }
    const area = t.tagName === 'TEXTAREA';
    if (key === 'ArrowLeft') { pos = Math.max(0, pos - 1); if (word) { while (pos > 0 && /\s/.test(v[pos])) pos--; while (pos > 0 && !/\s/.test(v[pos - 1])) pos--; } }
    else if (key === 'ArrowRight') { pos = Math.min(v.length, pos + 1); if (word) { while (pos < v.length && !/\s/.test(v[pos])) pos++; } }
    else if (key === 'Home') pos = area ? v.lastIndexOf('\n', pos - 1) + 1 : 0;
    else if (key === 'End') { const i = area ? v.indexOf('\n', pos) : -1; pos = i < 0 ? v.length : i; }
    else if (!area) pos = key === 'ArrowUp' ? 0 : v.length;
    else {
      const ls = v.lastIndexOf('\n', pos - 1) + 1, col = pos - ls;
      if (key === 'ArrowUp') { if (!ls) pos = 0; else { const ps = v.lastIndexOf('\n', ls - 2) + 1; pos = Math.min(ps + col, ls - 1); } }
      else { const le = v.indexOf('\n', pos); if (le < 0) pos = v.length; else { const ne = v.indexOf('\n', le + 1); pos = Math.min(le + 1 + col, ne < 0 ? v.length : ne); } }
    }
    if (shift) t.setSelectionRange(Math.min(anchor, pos), Math.max(anchor, pos), pos < anchor ? 'backward' : 'forward');
    else t.setSelectionRange(pos, pos);
  }
  function selText(t) {
    if (isField(t)) return t.selectionStart == null ? '' : t.value.slice(t.selectionStart, t.selectionEnd);
    const sel = t.ownerDocument.getSelection();
    return sel.rangeCount && t.contains(sel.getRangeAt(0).commonAncestorContainer) ? String(sel) : '';
  }
  function copy(t, s) {
    clip = s;
    if (!exec(t, 'copy')) { try { navigator.clipboard && navigator.clipboard.writeText(s).catch(() => {}); } catch (e) {} }
  }
  async function paste(t) {
    let s = '';
    try { if (navigator.clipboard && navigator.clipboard.readText) s = await navigator.clipboard.readText(); } catch (e) {}
    s = s || clip;
    if (!s) return;
    let ok = true;
    try { const W = winOf(t), dt = new W.DataTransfer(); dt.setData('text/plain', s); ok = t.dispatchEvent(new W.ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })); } catch (e) {}
    if (ok && isEd(t)) insertText(t, s);
  }
  function focusNext(t, back) {
    const doc = t.ownerDocument;
    const scope = (t.closest && (t.closest('.wm-win') || t.closest('.ossim-shell-root'))) || doc.body;
    const list = Array.from(scope.querySelectorAll('input:not([type=hidden]),textarea,select,button,a[href],[tabindex],[contenteditable="true"]'))
      .filter(e => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    if (!list.length) return;
    let i = list.indexOf(t);
    i = back ? (i <= 0 ? list.length - 1 : i - 1) : (i + 1) % list.length;
    const n = list[i];
    if (pOn && !isEd(n)) { pTarget = n; return; }
    try { n.focus({ preventScroll: true }); } catch (e) {}
    if (isField(n) && n.select && !/^(button|checkbox|radio|range|color|file)$/i.test(n.type || '')) { try { n.select(); } catch (e) {} }
  }
  function defaultKey(t, key, m) {
    const ctrl = m.ctrlKey || m.metaKey;
    if (key === 'Tab' && !ctrl && !m.altKey) return focusNext(t, m.shiftKey);
    if (!isEd(t)) {
      if (ctrl && /^[cx]$/i.test(key)) { const s = String(t.ownerDocument.getSelection() || ''); if (s) copy(t, s); }
      if ((key === 'Enter' && t.matches('button,[role=button],a[href],summary')) || (key === ' ' && t.matches('button,[role=button],input[type=checkbox],input[type=radio],summary'))) t.click();
      return;
    }
    if (ctrl) {
      const k = key.toLowerCase();
      if (k === 'a') { if (isField(t)) t.select(); else { const r = t.ownerDocument.createRange(); r.selectNodeContents(t); const sel = t.ownerDocument.getSelection(); sel.removeAllRanges(); sel.addRange(r); } }
      else if (k === 'c' || k === 'x') { const s = selText(t); if (s) { copy(t, s); if (k === 'x') del(t, -1); } }
      else if (k === 'v') paste(t);
      else if (k === 'z') exec(t, m.shiftKey ? 'redo' : 'undo');
      else if (k === 'y') exec(t, 'redo');
      else if (key === 'Backspace' || key === 'Delete') del(t, key === 'Backspace' ? -1 : 1, true);
      else if (/^Arrow|Home|End/.test(key)) moveCaret(t, key, m.shiftKey, true);
      return;
    }
    if (m.altKey) return;
    if (key.length === 1) return insertText(t, key);
    if (key === 'Enter') { if (t.tagName === 'TEXTAREA' || t.isContentEditable) insertText(t, '\n'); else if (t.form) { try { t.form.requestSubmit(); } catch (e) {} } }
    else if (key === 'Backspace') del(t, -1);
    else if (key === 'Delete') del(t, 1);
    else if (/^Arrow|^Home$|^End$/.test(key)) moveCaret(t, key, m.shiftKey);
  }
  K.insertText = insertText;

  /* ---------- 悬浮球键盘：隐藏的代理输入框 ---------- */
  function reset() { proxy.value = SENT; try { proxy.setSelectionRange(SENT.length, SENT.length); } catch (e) {} }
  function sync() {
    if (!proxy || composing) return;
    const v = proxy.value;
    if (v === SENT) return;
    let i = 0;
    while (i < SENT.length && i < v.length && v[i] === SENT[i]) i++;
    const removed = SENT.length - i, added = v.slice(i).replace(/​/g, '');
    reset();
    for (let k = 0; k < removed; k++) K.press('Backspace');
    if (added) K.typeText(added);
  }
  function showPreview(s) {
    if (!preview) { preview = document.createElement('div'); preview.className = 'ossim-tui-compose'; document.body.appendChild(preview); }
    preview.textContent = s || '';
    preview.style.display = s ? '' : 'none';
    const vv = window.visualViewport;
    preview.style.top = Math.max(8, (vv ? vv.offsetTop + vv.height : window.innerHeight) - 56) + 'px';
  }
  function mkProxy() {
    if (proxy) return;
    proxy = document.createElement('textarea');
    proxy.className = 'ossim-tui-proxy';
    ['autocapitalize', 'autocomplete', 'autocorrect'].forEach(a => proxy.setAttribute(a, 'off'));
    proxy.spellcheck = false; proxy.tabIndex = -1;
    proxy.setAttribute('aria-hidden', 'true'); proxy.setAttribute('enterkeyhint', 'enter');
    document.body.appendChild(proxy);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onVV);
    const raw = e => {
      if (e.isComposing || composing || e.keyCode === 229 || e.key === 'Unidentified' || e.key === 'Process' || e.key === 'Dead') return;
      e.preventDefault(); forward(e);
    };
    proxy.addEventListener('keydown', raw);
    proxy.addEventListener('keyup', raw);
    proxy.addEventListener('compositionstart', () => { composing = true; });
    proxy.addEventListener('compositionupdate', e => showPreview(e.data));
    proxy.addEventListener('compositionend', () => { composing = false; showPreview(''); setTimeout(sync, 0); });
    proxy.addEventListener('input', e => { if (!e.isComposing && !composing) sync(); });
    proxy.addEventListener('blur', () => { if (!pOn) return; pOn = false; composing = false; showPreview(''); em.emit('kb', false); });
  }
  /* 打开键盘：焦点在本页的输入框 → 重新弹出它自己的输入法；否则用代理输入框（目标 = 当前焦点，可在虚拟机里） */
  K.open = function () {
    const a = deepActive(document);
    if (a && a !== proxy && a.ownerDocument === document && isEd(a)) {
      const vk = navigator.virtualKeyboard;
      if (vk && vk.show) {
        const old = a.getAttribute('virtualkeyboardpolicy');
        a.setAttribute('virtualkeyboardpolicy', 'manual');
        try { vk.show(); } catch (e) {}
        setTimeout(() => { if (old == null) a.removeAttribute('virtualkeyboardpolicy'); else a.setAttribute('virtualkeyboardpolicy', old); }, 400);
      } else { a.blur(); a.focus({ preventScroll: true }); }
      em.emit('kb', true);
      return 'native';
    }
    mkProxy();
    pTarget = a && a !== proxy ? a : null;
    baseH = Math.max(vvH(), window.innerHeight * 0.5); kbSeen = false; openedAt = performance.now();
    pOn = true;
    reset();
    proxy.focus({ preventScroll: true });
    reset();
    em.emit('kb', true);
    return 'proxy';
  };
  K.close = function () {
    kbSeen = false;
    if (pOn) { pOn = false; proxy.blur(); showPreview(''); em.emit('kb', false); return; }
    const a = deepActive(document);
    if (a && isEd(a) && a.blur) a.blur();
    em.emit('kb', false);
  };
  K.isOpen = function () {
    if (pOn) return true;
    if (!isEd(deepActive(document))) return false;
    const vv = window.visualViewport, vk = navigator.virtualKeyboard;
    return !!((vv && vv.height < window.innerHeight * 0.8) || (vk && vk.boundingRect && vk.boundingRect.height > 0));
  };
  K.toggle = () => (K.isOpen() ? K.close() : K.open());

  /* ---------- 快捷键面板的内容（按系统区分；"系统"组只放该系统真正实现了的组合键） ---------- */
  const SYS = {
    xp: [['Meta', 'Win'], ['Alt+Tab', 'Alt+Tab'], ['Control+Alt+Delete', 'Ctrl+Alt+Del'], ['Control+Shift+Escape', '任务管理器'], ['Alt+F4', 'Alt+F4'], ['Meta+d', 'Win+D'], ['Meta+e', 'Win+E'], ['Meta+r', 'Win+R']],
    win7: [['Meta', 'Win'], ['Control+Alt+Delete', 'Ctrl+Alt+Del'], ['Alt+Tab', 'Alt+Tab'], ['Meta+Tab', 'Win+Tab'], ['Alt+F4', 'Alt+F4'], ['Meta+d', 'Win+D'], ['Meta+e', 'Win+E'], ['Meta+r', 'Win+R'], ['Meta+l', 'Win+L'], ['Control+Shift+Escape', '任务管理器']],
    win10: [['Meta', 'Win'], ['Control+Alt+Delete', 'Ctrl+Alt+Del'], ['Alt+Tab', 'Alt+Tab'], ['Meta+Tab', 'Win+Tab'], ['Alt+F4', 'Alt+F4'], ['Meta+d', 'Win+D'], ['Meta+e', 'Win+E'], ['Meta+x', 'Win+X'], ['Control+Meta+d', '新建桌面']],
    win11: [['Meta', 'Win'], ['Control+Alt+Delete', 'Ctrl+Alt+Del'], ['Alt+Tab', 'Alt+Tab'], ['Meta+Tab', 'Win+Tab'], ['Alt+F4', 'Alt+F4'], ['Meta+d', 'Win+D'], ['Meta+e', 'Win+E']],
    ubuntu: [['Meta', 'Super'], ['Meta+a', 'Super+A'], ['Alt+F4', 'Alt+F4'], ['Meta+d', 'Super+D'], ['Control+Alt+t', 'Ctrl+Alt+T'], ['Meta+l', 'Super+L'], ['Control+Alt+Delete', 'Ctrl+Alt+Del'], ['PrintScreen', 'PrtSc']],
    chromeos: [['Meta', '启动器'], ['Alt+Tab', 'Alt+Tab'], ['F5', '概览'], ['Control+Shift+s', '截屏'], ['Control+Alt+t', 'Ctrl+Alt+T'], ['Alt+Shift+s', '快捷设置'], ['Alt+Shift+n', '日历通知'], ['Alt+=', '最大化'], ['Alt+-', '最小化'], ['Control+Shift+l', '锁屏']],
    macos: [['Meta+ ', '⌘空格'], ['Meta+Tab', '⌘Tab'], ['Meta+q', '⌘Q'], ['Meta+w', '⌘W'], ['Meta+n', '⌘N'], ['Alt+Meta+Escape', '⌥⌘Esc'], ['Control+Meta+q', '⌃⌘Q'], ['F3', '调度中心'], ['F4', '启动台'], ['Shift+Meta+3', '⇧⌘3']]
  };
  K.layout = function (os) {
    const mac = os === 'macos', sup = os === 'ubuntu' ? 'Super' : os === 'chromeos' ? '启动器' : 'Win';
    const mods = mac ? [['Meta', '⌘'], ['Alt', '⌥'], ['Control', '⌃'], ['Shift', '⇧']] : [['Control', 'Ctrl'], ['Alt', 'Alt'], ['Shift', 'Shift'], ['Meta', sup]];
    const C = mac ? 'Meta+' : 'Control+', c = mac ? '⌘' : 'Ctrl+';
    const edit = [['c', '复制'], ['v', '粘贴'], ['x', '剪切'], ['z', '撤销'], ['a', '全选'], ['s', '保存']].map(p => [C + p[0], c + p[0].toUpperCase(), p[1]]);
    const keys = [['Escape', mac ? 'esc' : 'Esc'], ['Tab', mac ? 'tab' : 'Tab'], ['Enter', mac ? 'return' : 'Enter'], ['Backspace', mac ? 'delete' : '退格'], ['Delete', mac ? '⌦' : 'Del'],
      ['ArrowLeft', '←'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowRight', '→'], ['Home', 'Home'], ['End', 'End'], ['F2', 'F2'], ['F5', 'F5']];
    return { mods, groups: [{ name: '系统', keys: SYS[os] || SYS.win11 }, { name: '编辑', keys: edit }, { name: '按键', keys }] };
  };

  K.uninstall = function () {
    K.clearSticky();
    if (pOn) K.close();
    if (proxy) { proxy.remove(); proxy = null; if (window.visualViewport) window.visualViewport.removeEventListener('resize', onVV); }
    if (preview) { preview.remove(); preview = null; }
    pTarget = null; composing = false;
  };
})();
