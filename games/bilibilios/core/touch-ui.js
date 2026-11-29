/* ===========================================================
   OSSim 内核 · touch-ui.js —— 触屏模式的界面（ToDesk 风格）
   · 悬浮球（可拖、松手吸边）→ 面板：键盘 / 快捷键 / 右键（下一次点按为右键）/ 适应屏幕 / 手势说明 / 收起
   · 快捷键面板（按系统区分，粘滞修饰键）、手势说明（首次自动弹出一次）、"横过来更好用"提示
   · 长按圆环、点按涟漪、缩放比例提示、下拉框兜底选择器
   全部放在 body 下的 .ossim-tui 层里（在 #ossim 外面，不随桌面缩放，也不被手势拦截器处理）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const T = OSSim.touch = OSSim.touch || {};
  const U = T.ui = {};
  const LS_GUIDE = 'ossim-touch:guide', LS_ROTATE = 'ossim-touch:rotate', LS_BALL = 'ossim-touch:ball';
  const BALL = 48;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function mk(cls, html, parent) {
    const el = document.createElement('div');
    el.className = cls;
    if (html) el.innerHTML = html;
    (parent || layer()).appendChild(el);
    return el;
  }
  let L = null;
  function layer() {
    if (L && L.isConnected) return L;
    L = document.createElement('div');
    L.className = 'ossim-tui';
    document.body.appendChild(L);
    // 点界面上的东西不要把焦点从应用的输入框抢走，也不要出浏览器自己的菜单
    L.addEventListener('mousedown', e => e.preventDefault());
    L.addEventListener('contextmenu', e => e.preventDefault());
    return L;
  }
  /* 轻点：触摸在 touchend 里触发（用户手势，能弹输入法），鼠标走 click */
  function tap(el, fn) {
    let t0 = null;
    el.addEventListener('touchstart', e => { const t = e.changedTouches[0]; t0 = { x: t.clientX, y: t.clientY, id: t.identifier }; el.classList.add('down'); }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!t0) return;
      const t = Array.from(e.changedTouches).find(x => x.identifier === t0.id);
      if (t && Math.hypot(t.clientX - t0.x, t.clientY - t0.y) > 10) { t0 = null; el.classList.remove('down'); }
    }, { passive: true });
    el.addEventListener('touchend', e => {
      el.classList.remove('down');
      if (!t0) return;
      t0 = null;
      if (e.cancelable) e.preventDefault();
      fn(e);
    }, { passive: false });
    el.addEventListener('touchcancel', () => { t0 = null; el.classList.remove('down'); });
    el.addEventListener('click', e => { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; fn(e); });
  }
  U.tap = tap;

  /* ---------- 手势反馈 ---------- */
  U.ring = function (x, y) {
    const el = mk('tui-ring', '<svg viewBox="0 0 48 48"><circle class="bg" cx="24" cy="24" r="19"/><circle class="fg" cx="24" cy="24" r="19"/></svg>');
    el.style.left = (x - 24) + 'px'; el.style.top = (y - 24) + 'px';
    const t = setTimeout(() => el.classList.add('run'), 110);
    return {
      done() { clearTimeout(t); el.classList.add('run', 'done'); setTimeout(() => el.remove(), 320); },
      cancel() { clearTimeout(t); el.remove(); }
    };
  };
  U.ripple = function (x, y, two) {
    const el = mk('tui-ripple' + (two ? ' two' : ''));
    el.style.left = (x - 20) + 'px'; el.style.top = (y - 20) + 'px';
    setTimeout(() => el.remove(), 420);
  };
  let zl = null, zlT = 0;
  U.zoomLabel = function (z) {
    if (!zl || !zl.isConnected) zl = mk('tui-zoom');
    zl.textContent = Math.round(z * 100) + '%';
    zl.classList.add('show');
    clearTimeout(zlT);
    zlT = setTimeout(() => zl && zl.classList.remove('show'), 900);
    if (panel) paintPanel();
  };

  /* ---------- 图标 ---------- */
  const I = {
    ball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
    kb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 9.5h1M9.5 9.5h1M13 9.5h1M16.5 9.5h1M6 12.5h1M9.5 12.5h1M13 12.5h1M16.5 12.5h1M8 15.3h8"/></svg>',
    keys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="2.5" y="4" width="8.5" height="7" rx="1.5"/><rect x="13" y="4" width="8.5" height="7" rx="1.5"/><rect x="2.5" y="13" width="19" height="7" rx="1.5"/><path d="M5 7.5h3.5M15.5 7.5h3.5M8 16.5h8" stroke-linecap="round"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2.8a6.2 6.2 0 0 1 6.2 6.2v6a6.2 6.2 0 0 1-12.4 0V9A6.2 6.2 0 0 1 12 2.8z"/><path d="M12 2.8V10H18.2V9A6.2 6.2 0 0 0 12 2.8z" fill="currentColor"/><path d="M5.8 10H18.2"/></svg>',
    fit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.9" r=".6" fill="currentColor"/></svg>',
    hide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l6 6-6 6"/><path d="M4 12h15"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  I.full = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  I.unfull = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
  I.rot = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="14" height="10" rx="2"/><path d="M13 3.5a7 7 0 0 1 7 6.5"/><path d="M20 10l1.8-2.4M20 10l-2.6-1.4"/></svg>';
  U.icons = I;
  /* 全屏 / 横屏开关：core/entry.js 的 OSSim.landscape（本页在横屏舞台 iframe 里时用顶层那一份） */
  function landCtl() {
    try { const p = window.parent; if (OSSim.rot && p !== window && p.OSSim && p.OSSim.landscape && p.OSSim.landscape.active) return p.OSSim.landscape; } catch (e) {}
    return OSSim.landscape || null;
  }

  /* ---------- 悬浮球 ---------- */
  let ball = null, panel = null, sheet = null, rightOnce = false, idleT = 0, cleanups = [];
  const pos = { side: 'r', y: 0.4, tuck: false };
  /* 位置记在全局键里；没记过时默认贴右边，macOS（桌面图标在右边）默认贴左边 */
  function loadPos() {
    try { const v = JSON.parse(ls.get(LS_BALL) || 'null'); if (v && (v.side === 'l' || v.side === 'r')) return Object.assign(pos, { side: v.side, y: clamp(+v.y || 0.4, 0, 1), tuck: !!v.tuck }); } catch (e) {}
    const os = OSSim.runtime && OSSim.runtime.current && OSSim.runtime.current.id;
    return Object.assign(pos, { side: os === 'macos' ? 'l' : 'r', y: 0.4, tuck: false });
  }
  function vw() { return window.innerWidth; }
  function vh() { return window.innerHeight; }
  function placeBall(anim) {
    if (!ball) return;
    ball.classList.toggle('anim', !!anim);
    ball.classList.toggle('tucked', pos.tuck);
    ball.classList.toggle('left', pos.side === 'l');
    const x = pos.side === 'r' ? vw() - BALL - 6 : 6;
    const y = clamp(pos.y * vh() - BALL / 2, 8, Math.max(8, vh() - BALL - 8));
    ball.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    ball._x = x; ball._y = y;
  }
  function wake() {
    if (!ball) return;
    ball.classList.remove('idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (ball && !panel) ball.classList.add('idle'); }, 3000);
  }
  function makeBall() {
    ball = mk('tui-ball', I.ball + '<span class="tui-badge">右</span>');
    ball.setAttribute('role', 'button');
    ball.setAttribute('aria-label', '触屏工具');
    placeBall(false);
    wake();
    let st = null;
    ball.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    ball.addEventListener('pointerdown', e => {
      if (e.button) return;
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: ball._x, by: ball._y, drag: false };
      wake();
    });
    const move = e => {
      if (!st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.drag && Math.hypot(dx, dy) < 8) return;
      if (!st.drag) { st.drag = true; closePanel(); ball.classList.remove('anim', 'tucked'); }
      ball._x = clamp(st.bx + dx, 0, vw() - BALL); ball._y = clamp(st.by + dy, 0, vh() - BALL);
      ball.style.transform = 'translate(' + ball._x + 'px,' + ball._y + 'px)';
    };
    const up = e => {
      if (!st || e.pointerId !== st.id) return;
      const s = st; st = null;
      if (s.drag) {
        pos.side = ball._x + BALL / 2 < vw() / 2 ? 'l' : 'r';
        pos.y = clamp((ball._y + BALL / 2) / vh(), 0, 1);
        pos.tuck = false;
        ls.set(LS_BALL, JSON.stringify(pos));
        placeBall(true);
      } else if (e.type === 'pointerup') {
        if (pos.tuck) { pos.tuck = false; ls.set(LS_BALL, JSON.stringify(pos)); placeBall(true); }
        else if (panel) closePanel(); else openPanel();
      }
      wake();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    cleanups.push(() => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); });
  }

  /* ---------- 面板 ---------- */
  function paintPanel() {
    if (!panel) return;
    const z = T.view ? T.view.zoom : 1;
    panel.querySelector('.tui-ph b').textContent = Math.round(z * 100) + '%';
    panel.querySelector('[data-k=right]').classList.toggle('on', rightOnce);
    panel.querySelector('[data-k=kb]').classList.toggle('on', !!(T.keys && T.keys.isOpen && T.keys.isOpen()));
  }
  function openPanel() {
    closeSheet();
    const items = [['kb', I.kb, '键盘'], ['keys', I.keys, '快捷键'], ['right', I.right, '下一次点按为右键'], ['fit', I.fit, '适应屏幕'], ['help', I.help, '手势说明'], ['hide', I.hide, '收起']];
    const lc = landCtl();
    if (lc && lc.active) items.splice(4, 0, ['rot', I.rot, lc.forced ? '竖屏显示' : '横屏显示']);
    if (lc && lc.canFull()) items.splice(4, 0, lc.isFull() ? ['full', I.unfull, '退出全屏'] : ['full', I.full, '全屏']);
    panel = mk('tui-panel', '<div class="tui-ph">触屏模式<b></b></div><div class="tui-grid">' +
      items.map(it => '<div class="tui-it" data-k="' + it[0] + '">' + it[1] + '<span>' + esc(it[2]) + '</span></div>').join('') + '</div>');
    panel.querySelectorAll('.tui-it').forEach(el => tap(el, () => act(el.getAttribute('data-k'))));
    paintPanel();
    const r = panel.getBoundingClientRect();
    const x = pos.side === 'r' ? ball._x - r.width - 10 : ball._x + BALL + 10;
    const y = clamp(ball._y + BALL / 2 - r.height / 2, 8, Math.max(8, vh() - r.height - 8));
    panel.style.left = clamp(x, 8, Math.max(8, vw() - r.width - 8)) + 'px';
    panel.style.top = y + 'px';
    requestAnimationFrame(() => panel && panel.classList.add('show'));
    ball.classList.add('open');
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  }
  function outside(e) { if (panel && !panel.contains(e.target) && !ball.contains(e.target)) closePanel(); }
  function closePanel() {
    document.removeEventListener('pointerdown', outside, true);
    if (!panel) return;
    const p = panel; panel = null;
    p.classList.remove('show');
    setTimeout(() => p.remove(), 160);
    if (ball) ball.classList.remove('open');
    wake();
  }
  function act(k) {
    if (k === 'kb') { closePanel(); T.keys && T.keys.toggle(); }
    else if (k === 'keys') { closePanel(); openSheet(); }
    else if (k === 'right') { U.setRightOnce(!rightOnce); closePanel(); }
    else if (k === 'fit') { closePanel(); T.view && T.view.reset(true); }
    else if (k === 'help') { closePanel(); U.guide(); }
    else if (k === 'hide') { closePanel(); pos.tuck = true; ls.set(LS_BALL, JSON.stringify(pos)); placeBall(true); }
    else if (k === 'full') { closePanel(); const lc = landCtl(); if (lc) lc.toggleFull(); }
    else if (k === 'rot') { closePanel(); const lc = landCtl(); if (lc) lc.setForced(!lc.forced); }
  }
  U.setRightOnce = function (v) {
    rightOnce = !!v;
    if (ball) ball.classList.toggle('right', rightOnce);
    if (panel) paintPanel();
  };
  U.takeRightOnce = function () { if (!rightOnce) return false; U.setRightOnce(false); return true; };
  U.openPanel = () => { if (ball && !panel) openPanel(); };
  U.closePanel = closePanel;

  /* ---------- 快捷键面板 ---------- */
  function placeSheet() {
    if (!sheet) return;
    const vv = window.visualViewport;
    const bottom = vv ? Math.max(0, vh() - (vv.offsetTop + vv.height)) : 0;
    sheet.style.bottom = bottom + 'px';
  }
  function paintSticky() {
    const s = T.keys ? T.keys.sticky() : {};
    const any = Object.keys(s).some(k => s[k]);
    if (ball) ball.classList.toggle('mods', any);
    if (sheet) sheet.querySelectorAll('[data-mod]').forEach(el => el.classList.toggle('on', !!s[el.getAttribute('data-mod')]));
  }
  function openSheet() {
    closeSheet();
    const os = (OSSim.runtime && OSSim.runtime.current && OSSim.runtime.current.id) || 'win11';
    const lay = T.keys.layout(os);
    sheet = mk('tui-sheet', '<div class="tui-sh-hd"><span class="tui-sh-t">快捷键</span><div class="tui-mods">' +
      lay.mods.map(m => '<div class="tui-key mod" data-mod="' + m[0] + '">' + esc(m[1]) + '</div>').join('') +
      '</div><div class="tui-x" aria-label="关闭">' + I.close + '</div></div><div class="tui-sh-body">' +
      lay.groups.map(g => '<div class="tui-grp"><div class="tui-gn">' + esc(g.name) + '</div><div class="tui-keys">' +
        g.keys.map(k => '<div class="tui-key" data-combo="' + esc(k[0]) + '">' + esc(k[1]) + (k[2] ? '<small>' + esc(k[2]) + '</small>' : '') + '</div>').join('') +
        '</div></div>').join('') +
      '</div><div class="tui-sh-tip">先点亮修饰键，再点其他键或直接点桌面，就是组合操作（例如 Ctrl + 点击 = 多选）</div>');
    sheet.querySelectorAll('[data-combo]').forEach(el => tap(el, () => T.keys.press(el.getAttribute('data-combo'))));
    sheet.querySelectorAll('[data-mod]').forEach(el => tap(el, () => T.keys.toggleSticky(el.getAttribute('data-mod'))));
    tap(sheet.querySelector('.tui-x'), closeSheet);
    paintSticky(); placeSheet();
    requestAnimationFrame(() => sheet && sheet.classList.add('show'));
  }
  function closeSheet() {
    if (!sheet) return;
    const s = sheet; sheet = null;
    s.classList.remove('show');
    setTimeout(() => s.remove(), 200);
  }
  U.openSheet = openSheet;
  U.closeSheet = closeSheet;

  /* ---------- 手势说明 ---------- */
  const dot = (x, y) => '<circle class="f" cx="' + x + '" cy="' + y + '" r="6.5"/>';
  const wave = (x, y) => '<path class="w" d="M' + (x - 11) + ' ' + (y - 9) + 'a14 14 0 0 1 22 0M' + (x - 15) + ' ' + (y - 14) + 'a20 20 0 0 1 30 0"/>';
  function arrow(x1, y1, x2, y2) {
    const a = Math.atan2(y2 - y1, x2 - x1), hd = 6, p = d => (x2 - hd * Math.cos(a + d)).toFixed(1) + ' ' + (y2 - hd * Math.sin(a + d)).toFixed(1);
    return '<path class="a" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + p(0.55) + 'L' + x2 + ' ' + y2 + 'L' + p(-0.55) + '"/>';
  }
  const GESTURES = [
    ['单指轻点', '鼠标左键单击', wave(32, 38) + dot(32, 38)],
    ['单指快速点两下', '左键双击（打开图标、文件）', wave(28, 38) + dot(28, 38) + '<text x="44" y="30">×2</text>'],
    ['单指长按', '右键菜单（出现圆环并轻微震动）', '<circle class="r" cx="32" cy="36" r="15"/>' + dot(32, 36)],
    ['单指按住拖动', '按住左键拖动：窗口、图标、框选、滑块', '<circle class="f ghost" cx="14" cy="38" r="6.5"/>' + arrow(22, 38, 46, 38) + dot(52, 38)],
    ['双指捏合 / 张开', '缩小 / 放大画面；捏合时移动手指可平移', dot(26, 38) + dot(40, 24) + arrow(22, 42, 11, 53) + arrow(44, 20, 55, 9)],
    ['双指上下左右滑动', '滚动（鼠标滚轮）', dot(24, 44) + dot(40, 44) + arrow(32, 34, 32, 12)],
    ['双指轻点', '鼠标右键', wave(32, 40) + dot(25, 40) + dot(39, 40)],
    ['放大后拖到边缘', '画面自动跟着平移', '<rect class="fr" x="8" y="12" width="48" height="40" rx="4"/>' + arrow(30, 32, 50, 32) + dot(52, 32)],
    ['悬浮球', '键盘、快捷键、下一次点按为右键、适应屏幕', '<g transform="translate(14 14) scale(1.5)" class="b">' + I.ball.replace(/<\/?svg[^>]*>/g, '') + '</g>']
  ];
  let guide = null, rot = null;
  function closeGuide() { if (!guide) return; const g = guide; guide = null; g.classList.remove('show'); setTimeout(() => g.remove(), 200); }
  U.guide = function (first) {
    closeGuide(); closePanel(); closeSheet();
    guide = mk('tui-guide', '<div class="tui-gcard"><div class="tui-ghd"><div class="tui-gt">触屏操作说明</div><div class="tui-gs">用手指像用鼠标一样操作电脑系统（触屏模式，参照 ToDesk）</div></div><div class="tui-glist">' +
      GESTURES.map(g => '<div class="tui-g"><svg viewBox="0 0 64 64">' + g[2] + '</svg><div><b>' + esc(g[0]) + '</b><span>' + esc(g[1]) + '</span></div></div>').join('') +
      '</div><div class="tui-gbtn">知道了</div></div>');
    tap(guide.querySelector('.tui-gbtn'), () => { ls.set(LS_GUIDE, '1'); closeGuide(); if (first) setTimeout(rotateTip, 250); });
    requestAnimationFrame(() => guide && guide.classList.add('show'));
  };
  U.guideOpen = () => !!guide;
  function closeRot() { if (!rot) return; const r = rot; rot = null; r.classList.remove('show'); setTimeout(() => r.remove(), 200); }
  function rotateTip() {
    if (rot || ls.get(LS_ROTATE) || vw() >= vh()) return;
    rot = mk('tui-rotate', '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="6" width="16" height="28" rx="3"/><rect x="10" y="30" width="28" height="14" rx="3" opacity=".55"/><path d="M38 12a12 12 0 0 1 4 9"/><path d="M42 21l-3.5-1.5M42 21l1.6-3.6"/></svg>' +
      '<div class="tui-rt"><b>横过来更好用</b><span>横屏时桌面显示得更大、更清楚</span></div><div class="tui-rbtn">知道了</div>');
    tap(rot.querySelector('.tui-rbtn'), () => { ls.set(LS_ROTATE, '1'); closeRot(); });
    requestAnimationFrame(() => rot && rot.classList.add('show'));
  }

  /* ---------- 下拉框兜底选择器（浏览器不支持 select.showPicker() 时） ---------- */
  U.selectPicker = function (sel) {
    const W = sel.ownerDocument.defaultView || window;
    const opts = Array.from(sel.options);
    const ov = mk('tui-pick', '<div class="tui-pcard"><div class="tui-plist">' + opts.map((o, i) =>
      '<div class="tui-po' + (o.disabled ? ' dis' : '') + (i === sel.selectedIndex ? ' on' : '') + '" data-i="' + i + '">' + esc(o.label || o.text) + '</div>').join('') + '</div></div>');
    const close = () => ov.remove();
    ov.querySelectorAll('.tui-po').forEach(el => tap(el, () => {
      if (el.classList.contains('dis')) return;
      const i = +el.getAttribute('data-i');
      close();
      if (i === sel.selectedIndex) return;
      sel.selectedIndex = i;
      sel.dispatchEvent(new W.Event('input', { bubbles: true }));
      sel.dispatchEvent(new W.Event('change', { bubbles: true }));
    }));
    tap(ov, e => { if (e.target === ov) close(); });
    const on = ov.querySelector('.tui-po.on');
    if (on) on.scrollIntoView({ block: 'center' });
  };

  /* ---------- 安装 / 卸载 ---------- */
  U.install = function () {
    layer();
    // 等 runtime 把当前系统登记好（mount 紧接着布局之后）再放悬浮球，才能按系统选默认位置
    const t0 = setTimeout(() => { if (L && !ball) { loadPos(); makeBall(); } }, 0);
    cleanups.push(() => clearTimeout(t0));
    if (T.keys) cleanups.push(T.keys.on('sticky', paintSticky), T.keys.on('kb', () => { if (panel) paintPanel(); }));
    const vv = window.visualViewport;
    if (vv) { const f = () => placeSheet(); vv.addEventListener('resize', f); vv.addEventListener('scroll', f); cleanups.push(() => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); }); }
    const t = setTimeout(() => { if (!ls.get(LS_GUIDE)) U.guide(true); else rotateTip(); }, 700);
    cleanups.push(() => clearTimeout(t));
  };
  U.uninstall = function () {
    closePanel(); closeSheet(); closeGuide(); closeRot();
    cleanups.splice(0).forEach(f => { try { f(); } catch (e) {} });
    clearTimeout(idleT);
    rightOnce = false;
    if (ball) { ball.remove(); ball = null; }
    if (L) { L.remove(); L = null; }
  };
  U.relayout = function () {
    placeBall(false);
    placeSheet();
    if (panel) closePanel();
    if (rot && vw() > vh()) { ls.set(LS_ROTATE, '1'); closeRot(); }
  };
})();
