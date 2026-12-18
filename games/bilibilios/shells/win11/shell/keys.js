/* ===========================================================
   Win11 · 系统快捷键  NS.mkKeys(sys)
   · Win 单独按下再松开 = 开始菜单（按住 Win 再按别的键算组合键，不弹开始菜单）
   · Alt+Tab 任务切换界面：按住 Alt 连按 Tab（Shift+Tab 反向、←→ 也可）切换，松开 Alt 切过去，Esc 取消，点卡片直接切
   · Alt+F4 关闭当前窗口；没有窗口时弹出"关闭 Windows"对话框
   · Win+D 显示桌面（再按恢复）、Win+E 文件资源管理器、Win+Tab 任务视图
   真实键盘和触屏快捷键面板发来的合成按键（KeyboardEvent，isTrusted=false）走同一套逻辑
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;

  /* 窗口缩略图：克隆窗口 DOM 缩小显示（画布转成图片，iframe 换成占位） */
  NS.thumb = function (win, maxW, maxH) {
    const r = win.rect, s = Math.min(maxW / r.w, maxH / r.h, 1);
    const box = h('<div class="w11-thumb" style="width:' + Math.round(r.w * s) + 'px;height:' + Math.round(r.h * s) + 'px"></div>');
    const c = win.el.cloneNode(true);
    c.classList.remove('wm-min', 'wm-minimizing', 'wm-anim', 'wm-opening', 'wm-closing', 'wm-active');
    c.querySelectorAll('.wm-rs').forEach(x => x.remove());
    c.querySelectorAll('iframe').forEach(f => f.replaceWith(h('<div class="w11-thumb-vm"></div>')));
    const oc = win.el.querySelectorAll('canvas'), cc = c.querySelectorAll('canvas');
    oc.forEach((cv, i) => { try { const im = document.createElement('img'); im.src = cv.toDataURL(); im.style.cssText = cv.style.cssText; im.className = cv.className; cc[i].replaceWith(im); } catch (e) {} });
    Object.assign(c.style, { left: '0px', top: '0px', width: r.w + 'px', height: r.h + 'px', transform: 'scale(' + s + ')', transformOrigin: '0 0', position: 'absolute', zIndex: 0, opacity: 1, pointerEvents: 'none', visibility: 'visible', display: '' });
    box.appendChild(c);
    return box;
  };

  /* 滑块（.w11-range）左侧的强调色填充：CSS 变量 --p 跟着数值走（新建的滑块和拖动时都更新） */
  NS.mkRangeFill = function (sys) {
    const fill = r => { const mn = +r.min || 0, mx = r.max === '' ? 100 : +r.max, v = +r.value; r.style.setProperty('--p', (mx > mn ? (v - mn) / (mx - mn) * 100 : 0) + '%'); };
    const scan = n => { if (n.nodeType !== 1) return; if (n.classList.contains('w11-range')) fill(n); else if (n.firstElementChild) n.querySelectorAll('.w11-range').forEach(fill); };
    sys.ctx.listen(sys.root, 'input', e => { if (e.target.classList && e.target.classList.contains('w11-range')) fill(e.target); }, true);
    sys.ctx.listen(sys.root, 'change', e => { if (e.target.classList && e.target.classList.contains('w11-range')) fill(e.target); }, true);
    const mo = new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(scan)));
    mo.observe(sys.root, { childList: true, subtree: true });
    sys.ctx.cleanup(() => mo.disconnect());
    scan(sys.root);
  };

  NS.mkKeys = function (sys) {
    const { ctx, wm } = sys;
    const ready = () => sys.loggedIn && sys.session && sys.session.stage() === 'desktop';
    const switchable = () => {
      const ws = wm.list().filter(w => !w.opts.noTask && !w.owner && w.app && w.app[0] !== '_');
      const z = w => +w.el.style.zIndex || 0;
      return ws.filter(w => w.state !== 'min').sort((a, b) => z(b) - z(a)).concat(ws.filter(w => w.state === 'min').sort((a, b) => z(b) - z(a)));
    };

    /* ---------- Alt+Tab ---------- */
    let at = null;          // { el, list, i }
    function atRender() {
      at.el.innerHTML = '<div class="at-box w11-acrylic">' + at.list.map((w, i) =>
        '<div class="at-card' + (i === at.i ? ' on' : '') + '" data-i="' + i + '"><div class="at-h"><span class="at-ic">' + (w.icon || '') + '</span><b>' + esc(w.title) + '</b><button class="at-x" data-x="' + i + '" data-tip="关闭">' + NS.gl('close', 10) + '</button></div><div class="at-p"></div></div>').join('') + '</div>';
      at.el.querySelectorAll('.at-p').forEach((p, i) => p.appendChild(NS.thumb(at.list[i], 220, 150)));
    }
    function atMark() { at.el.querySelectorAll('.at-card').forEach((c, i) => c.classList.toggle('on', i === at.i)); }
    function atOpen(back) {
      const list = switchable(); if (!list.length) return false;
      sys.start.close(); sys.flyouts.closeAll(); sys.ui.closeMenus();
      const el = sys.sysScope(h('<div class="w11-alttab"></div>'));
      sys.overlay.appendChild(el);
      at = { el, list, i: list.length < 2 ? 0 : back ? list.length - 1 : 1 };
      atRender();
      el.addEventListener('pointerdown', e => e.stopPropagation());
      el.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'), c = e.target.closest('.at-card');
        if (x) { const w = at.list[+x.dataset.x]; w.close(); setTimeout(() => { if (!at) return; at.list = switchable(); if (!at.list.length) return atClose(false); at.i = Math.min(at.i, at.list.length - 1); atRender(); }, 260); return; }
        if (c) { at.i = +c.dataset.i; atClose(true); } else atClose(false);
      });
      return true;
    }
    function atStep(d) { at.i = (at.i + d + at.list.length) % at.list.length; atMark(); }
    function atClose(go) {
      if (!at) return;
      const w = at.list[at.i]; at.el.remove(); at = null;
      if (go && w && wm.list().indexOf(w) >= 0) { if (w.state === 'min') w.restore(); w.focus(); }
    }

    /* ---------- 关闭 Windows（桌面上按 Alt+F4） ---------- */
    let shutDlg = false;
    const OPTS = [['switch', '切换用户', '在不关闭应用的情况下切换用户。'], ['logoff', '注销', '关闭所有应用并注销。'], ['sleep', '睡眠', '电脑保持开启，但耗电量低。应用保持打开状态，这样在电脑唤醒后，你可以立即回到离开时的状态。'],
      ['shutdown', '关机', '关闭所有应用，然后关闭电脑。'], ['restart', '重启', '关闭所有应用，关闭电脑，然后再重新打开电脑。']];
    function shutdownDialog() {
      if (shutDlg) return; shutDlg = true;
      sys.dlg.dialog({
        title: '关闭 Windows', w: 440, cls: 'w11-shutdlg',
        render(body, win, done) {
          body.innerHTML = '<div class="w11-dlg"><div class="sd-ban">' + NS.icon('winlogo', 40) + '<span>Windows 11</span></div><div class="dm col"><label for="sd-sel">希望计算机做什么(<u>W</u>)?</label>' +
            '<select class="w11-select sd-sel">' + OPTS.map(o => '<option value="' + o[0] + '"' + (o[0] === 'shutdown' ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><div class="sd-desc"></div></div>' +
            '<div class="db"><button class="w11-btn accent" data-b="ok">确定</button><button class="w11-btn" data-b="cancel">取消</button></div></div>';
          const s = body.querySelector('.sd-sel'), d = body.querySelector('.sd-desc');
          const upd = () => { d.textContent = OPTS.find(o => o[0] === s.value)[2]; };
          s.onchange = upd; upd();
          body.querySelector('[data-b=ok]').onclick = () => done(s.value);
          body.querySelector('[data-b=cancel]').onclick = () => done(null);
          body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); done(s.value); } else if (e.key === 'Escape') done(null); });
          setTimeout(() => s.focus(), 40);
        }
      }).then(v => {
        shutDlg = false;
        if (!v) return;
        sys.power(v === 'switch' ? 'lock' : v);
      });
    }
    function altF4() {
      const a = wm.active();
      if (a && a.state !== 'min' && wm.list().indexOf(a) >= 0) { a.close(); return; }
      shutdownDialog();
    }

    /* ---------- 键盘 ---------- */
    let winAlone = false;      // Win 按下后有没有别的键
    ctx.listen(document, 'keydown', e => {
      if (e.key === 'Meta') { if (!e.repeat) winAlone = true; return; }
      if (e.metaKey) winAlone = false;
      if (!ready()) return;
      if (at) {
        if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); atStep(e.shiftKey ? -1 : 1); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); atStep(e.key === 'ArrowRight' ? 1 : -1); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); atClose(false); return; }
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); atClose(true); return; }
        if (e.key === 'Alt' || e.key === 'Shift') return;
        atClose(!!e.altKey);          // 切换界面开着时按了别的键（或 Alt 已松开但没收到 keyup）：先结束切换，再照常处理这个键
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); if (!at) atOpen(e.shiftKey); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'F4') { e.preventDefault(); e.stopPropagation(); altF4(); return; }
      if (e.metaKey && !e.ctrlKey && !e.altKey) {
        const k = (e.key || '').toLowerCase();
        if (k === 'd' || k === 'e' || e.key === 'Tab') e.stopPropagation();
        if (k === 'd') { e.preventDefault(); sys.start.close(); sys.flyouts.closeAll(); wm.toggleDesktop(); }
        else if (k === 'e') { e.preventDefault(); sys.start.close(); sys.flyouts.closeAll(); sys.launch('explorer', {}); }
        else if (e.key === 'Tab') { e.preventDefault(); sys.start.close(); sys.flyouts.toggle('taskview'); }
      }
    }, true);
    ctx.listen(document, 'keyup', e => {
      if (e.key === 'Alt' && at) { e.preventDefault(); atClose(true); return; }
      if (e.key === 'Meta') {
        const alone = winAlone; winAlone = false;
        if (alone && sys.loggedIn && !at) { e.preventDefault(); sys.start.toggle(); }
      }
    }, true);
    ctx.listen(window, 'blur', () => { winAlone = false; if (at) atClose(true); });
    return { altTabOpen: () => !!at, shutdownDialog };
  };
})();
