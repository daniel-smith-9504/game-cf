/* OSSim · Ubuntu —— 截图（GNOME 46 截图界面）
   NS.screenshot(S, mode, win)：mode = 'ui'（选区/屏幕/窗口 界面） | 'screen'（直接截全屏） | 'window'（直接截当前窗口）
   画面由 NS.capture 从 DOM 真实绘制；结果保存为 ~/图片/截图/截图 YYYY-MM-DD HH-MM-SS.png，并尽量写入剪贴板 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa } = OSSim.u;
  const ui = NS.ui;
  const CURSOR = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M4 2l15 12h-7.4l4.2 7.6-2.7 1.4-4.2-7.7L4 20z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  function skip(el) { return el.classList && (el.classList.contains('ub-shot-ui') || el.classList.contains('ub-filters') || el.classList.contains('ub-dock-tip') || el.classList.contains('ub-flash')); }

  async function grab(S) {
    ui.closeMenus();
    S.panel && S.panel.closePop();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return NS.capture(S.root, { skip });
  }
  async function save(S, full, rect, withPointer) {
    const k = full.width / S.ctx.screen.w;
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(rect.w * k)); out.height = Math.max(1, Math.round(rect.h * k));
    const c = out.getContext('2d');
    c.drawImage(full, rect.x * k, rect.y * k, rect.w * k, rect.h * k, 0, 0, out.width, out.height);
    if (withPointer && S._ptr) {
      const img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = OSSim.u.svgUrl(CURSOR); });
      if (img) c.drawImage(img, (S._ptr.x - rect.x) * k, (S._ptr.y - rect.y) * k, 24 * k, 24 * k);
    }
    const url = out.toDataURL('image/png');
    const fs = S.fs, dir = NS.HOME + '/图片/截图';
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    const name = '截图 ' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD HH-mm-ss') + '.png';
    fs.write(dir + '/' + name, url, { mime: 'image/png' });
    try { out.toBlob(b => { if (b && navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).catch(() => {}); }); } catch (e) {}
    const flash = h('<div class="ub-flash"></div>');
    S.root.appendChild(flash);
    requestAnimationFrame(() => flash.classList.add('go'));
    setTimeout(() => flash.remove(), 500);
    setTimeout(() => S.notify({ app: '截图', icon: 'png:screenshot', title: '已截图', body: '您可以将图像粘贴到应用中，或在“图片/截图”文件夹中查看。', action: () => S.openFile(dir + '/' + name) }), 300);
    return dir + '/' + name;
  }

  NS.screenshot = async function (S, mode, win) {
    if (!S.el.session || S._shooting) return;
    S._shooting = true;
    try {
      const full = await grab(S);
      const W = S.ctx.screen.w, H = S.ctx.screen.h;
      if (mode === 'screen') { await save(S, full, { x: 0, y: 0, w: W, h: H }); return; }
      if (mode === 'window') {
        const w = win || S.wm.active();
        if (!w) { await save(S, full, { x: 0, y: 0, w: W, h: H }); return; }
        const r = w.rect; await save(S, full, { x: Math.max(0, r.x), y: Math.max(0, r.y), w: Math.min(W, r.x + r.w) - Math.max(0, r.x), h: Math.min(H, r.y + r.h) - Math.max(0, r.y) });
        return;
      }
      await openUI(S, full);
    } finally { S._shooting = false; }
  };

  function openUI(S, full) {
    return new Promise(done => {
      const W = S.ctx.screen.w, H = S.ctx.screen.h;
      let mode = S._shotMode || 'area', pointer = !!S._shotPtr;
      let sel = S._shotArea || { x: Math.round(W * .25), y: Math.round(H * .22), w: Math.round(W * .5), h: Math.round(H * .5) };
      const wins = S.wm.list().filter(w => w.state !== 'min' && !w.el.classList.contains('ub-offws')).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex));
      let pickWin = wins[0] || null;
      const el = h('<div class="ub-shot-ui"><div class="ub-shot-shade"></div><div class="ub-shot-sel"><i data-h="nw"></i><i data-h="n"></i><i data-h="ne"></i><i data-h="e"></i><i data-h="se"></i><i data-h="s"></i><i data-h="sw"></i><i data-h="w"></i><span class="dim"></span></div><div class="ub-shot-wins"></div>' +
        '<div class="ub-shot-panel"><button class="ub-shot-x" title="关闭">' + ui.ic('window-close') + '</button>' +
          '<div class="ub-shot-modes"><button data-m="area">' + ui.ic('edit-select') + '<span>选区</span></button><button data-m="screen">' + ui.ic('video-display') + '<span>屏幕</span></button><button data-m="window">' + ui.ic('window-new') + '<span>窗口</span></button></div>' +
          '<div class="ub-shot-row"><span class="ub-shot-kind">' + ui.ic('camera-photo') + '<span>截图</span></span><button class="ub-shot-go" title="截图（Enter）"><i></i></button><button class="ub-shot-ptr" title="显示指针">' + ui.ic('input-mouse') + '<span>显示指针</span></button></div></div></div>');
      const bgc = document.createElement('canvas'); bgc.className = 'ub-shot-bg'; bgc.width = full.width; bgc.height = full.height; bgc.getContext('2d').drawImage(full, 0, 0);
      el.insertBefore(bgc, el.firstChild);
      S.root.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      const selEl = q('.ub-shot-sel', el), winsEl = q('.ub-shot-wins', el);
      function paint() {
        el.setAttribute('data-mode', mode);
        qa('[data-m]', el).forEach(b => b.classList.toggle('on', b.getAttribute('data-m') === mode));
        q('.ub-shot-ptr', el).classList.toggle('on', pointer);
        if (mode === 'area') {
          Object.assign(selEl.style, { left: sel.x + 'px', top: sel.y + 'px', width: sel.w + 'px', height: sel.h + 'px' });
          q('.dim', selEl).textContent = Math.round(sel.w) + ' × ' + Math.round(sel.h);
        }
        winsEl.innerHTML = mode === 'window' ? wins.map((w, i) => '<div class="ub-shot-win' + (w === pickWin ? ' on' : '') + '" data-i="' + i + '" style="left:' + w.rect.x + 'px;top:' + w.rect.y + 'px;width:' + w.rect.w + 'px;height:' + w.rect.h + 'px"></div>').join('') : '';
      }
      paint();
      const pt = e => NS.ptIn(S, e);
      el.addEventListener('pointerdown', e => {
        if (e.target.closest('.ub-shot-panel')) return;
        if (mode === 'window') { const wd = e.target.closest('.ub-shot-win'); if (wd) { pickWin = wins[+wd.getAttribute('data-i')]; paint(); } return; }
        if (mode !== 'area') return;
        e.preventDefault();
        const p0 = pt(e), s0 = Object.assign({}, sel), hd = e.target.getAttribute && e.target.getAttribute('data-h');
        const inside = e.target.closest('.ub-shot-sel') && !hd;
        const mv = ev => {
          const p = pt(ev), dx = p.x - p0.x, dy = p.y - p0.y;
          if (hd) {
            let { x, y, w, h: hh } = s0;
            if (/e/.test(hd)) w = s0.w + dx; if (/s/.test(hd)) hh = s0.h + dy;
            if (/w/.test(hd)) { x = s0.x + dx; w = s0.w - dx; } if (/n/.test(hd)) { y = s0.y + dy; hh = s0.h - dy; }
            if (w < 0) { x += w; w = -w; } if (hh < 0) { y += hh; hh = -hh; }
            sel = { x, y, w: Math.max(8, w), h: Math.max(8, hh) };
          } else if (inside) sel = { x: Math.max(0, Math.min(W - s0.w, s0.x + dx)), y: Math.max(0, Math.min(H - s0.h, s0.y + dy)), w: s0.w, h: s0.h };
          else sel = { x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w: Math.max(8, Math.abs(dx)), h: Math.max(8, Math.abs(dy)) };
          sel.x = Math.max(0, sel.x); sel.y = Math.max(0, sel.y); sel.w = Math.min(W - sel.x, sel.w); sel.h = Math.min(H - sel.y, sel.h);
          paint();
        };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      el.addEventListener('click', e => {
        const m = e.target.closest('[data-m]'); if (m) { mode = m.getAttribute('data-m'); paint(); return; }
        if (e.target.closest('.ub-shot-ptr')) { pointer = !pointer; paint(); return; }
        if (e.target.closest('.ub-shot-x')) return close();
        if (e.target.closest('.ub-shot-go')) return shoot();
        if (mode === 'window' && e.target.closest('.ub-shot-win') && e.detail === 2) shoot();
      });
      const key = e => {
        e.stopPropagation();
        const k = e.key.toLowerCase();
        if (k === 'escape') { e.preventDefault(); close(); }
        else if (k === 'enter' || k === ' ' || k === 'printscreen' || k === 'print') { e.preventDefault(); shoot(); }
        else if (k === 's') { mode = 'area'; paint(); } else if (k === 'c') { mode = 'screen'; paint(); } else if (k === 'w') { mode = 'window'; paint(); } else if (k === 'p') { pointer = !pointer; paint(); }
      };
      document.addEventListener('keydown', key, true);
      function close() { document.removeEventListener('keydown', key, true); S._shotMode = mode; S._shotPtr = pointer; el.classList.remove('show'); setTimeout(() => el.remove(), 200); done(); }
      async function shoot() {
        let r = { x: 0, y: 0, w: W, h: H };
        if (mode === 'area') { r = sel; S._shotArea = Object.assign({}, sel); }
        else if (mode === 'window' && pickWin) { const wr = pickWin.rect; r = { x: Math.max(0, wr.x), y: Math.max(0, wr.y), w: Math.min(W, wr.x + wr.w) - Math.max(0, wr.x), h: Math.min(H, wr.y + wr.h) - Math.max(0, wr.y) }; }
        close();
        await save(S, full, r, pointer);
      }
    });
  }
})();
