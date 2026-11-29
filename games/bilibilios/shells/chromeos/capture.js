/* ===========================================================
   ChromeOS · capture.js —— 屏幕截图：全屏 / 区域 / 窗口。用 Canvas 把壁纸、窗口外框与文件架重绘成 PNG，
   保存到“下载”，并在通知里提供“查看”。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.capture = { init(S) {
    let bar = null;
    const cssv = n => getComputedStyle(S.root).getPropertyValue(n).trim();
    function rr(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    const loadImg = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });

    async function render() {
      const W = S.ctx.screen.w, H = S.ctx.screen.h;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      const wall = await loadImg(S.wallUrl());
      if (wall) { const k = Math.max(W / wall.width, H / wall.height); g.drawImage(wall, (W - wall.width * k) / 2, (H - wall.height * k) / 2, wall.width * k, wall.height * k); } else { g.fillStyle = '#6f86d8'; g.fillRect(0, 0, W, H); }
      const wins = S.deskWins().filter(w => w.state !== 'min').sort((a, b) => a.el.style.zIndex - b.el.style.zIndex);
      for (const w of wins) {
        const r = w.rect, max = w.state === 'max', rad = max ? 0 : 12;
        g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = cssv('--cr-app-base') || '#fff'; rr(g, r.x, r.y, r.w, r.h, rad); g.fill(); g.restore();
        g.save(); rr(g, r.x, r.y, r.w, r.h, rad); g.clip();
        g.fillStyle = cssv('--cr-header') || '#eef'; g.fillRect(r.x, r.y, r.w, 40);
        const icon = await loadImg(S.iconUrl(w.app)); if (icon) g.drawImage(icon, r.x + 12, r.y + 10, 20, 20);
        g.fillStyle = cssv('--cr-on-surface') || '#000'; g.font = '500 13px sans-serif'; g.textBaseline = 'middle'; g.fillText(w.title, r.x + 40, r.y + 20);
        g.fillStyle = cssv('--cr-on-surface-variant') || '#555'; ['—', '□', '✕'].forEach((t, i) => g.fillText(t, r.x + r.w - 90 + i * 30, r.y + 20));
        // 窗口内容：把可见的文字块按位置画出来（近似）
        g.fillStyle = cssv('--cr-on-surface') || '#000'; g.font = '13px sans-serif'; g.textBaseline = 'top';
        const bb = w.body.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        const walker = document.createTreeWalker(w.body, NodeFilter.SHOW_TEXT); let n, cnt = 0;
        while ((n = walker.nextNode()) && cnt < 400) {
          const t = n.nodeValue.trim(); if (!t) continue;
          const rg = document.createRange(); rg.selectNodeContents(n); const rc = rg.getBoundingClientRect();
          if (!rc.width || !rc.height) continue;
          const x = r.x + 0 + (rc.left - bb.left) / sc, y = r.y + 40 + (rc.top - bb.top) / sc;
          if (y > r.y + r.h || x > r.x + r.w) continue;
          g.fillText(t.slice(0, 80), x, y + 2); cnt++;
        }
        g.restore();
      }
      if (!S.set.shelfAuto) {
        const p = S.set.shelfPos; g.fillStyle = 'rgba(' + cssv('--cr-shelf-rgb') + ',.9)';
        if (p === 'bottom') g.fillRect(0, H - 48, W, 48); else if (p === 'left') g.fillRect(0, 0, 48, H); else g.fillRect(W - 48, 0, 48, H);
        const ids = S.set.pins; for (let i = 0; i < ids.length; i++) { const im = await loadImg(S.iconUrl(ids[i])); if (im && p === 'bottom') g.drawImage(im, W / 2 - ids.length * 22 + i * 44, H - 40, 32, 32); }
      }
      return cv;
    }
    async function save(cv, rect) {
      let out = cv;
      if (rect) { out = document.createElement('canvas'); out.width = Math.max(1, Math.round(rect.w)); out.height = Math.max(1, Math.round(rect.h)); out.getContext('2d').drawImage(cv, rect.x, rect.y, rect.w, rect.h, 0, 0, out.width, out.height); }
      const url = out.toDataURL('image/png');
      const name = '屏幕截图 ' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD HH.mm.ss') + '.png';
      const dir = S.fs.isDir(S.paths.dl) ? S.paths.dl : S.paths.my;
      const path = S.fs.join(S.fs.split(dir).concat(name));
      S.fs.write(path, url, { mime: 'image/png' });
      const fl = q('.cr-fx-flash', S.root); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
      S.sound('shutter');
      S.notify({ app: '屏幕截图', icon: 'screenshot_monitor', title: '已截取屏幕', body: name, image: url, onClick: () => S.openFile(path), actions: [{ label: '查看', fn: () => S.openFile(path) }, { label: '打开文件夹', fn: () => S.launch('files', { path: dir }) }] });
    }
    function stop() { if (bar) { bar.remove(); bar = null; } }
    S.capture = {
      start(mode) {
        if (bar) { stop(); return; }
        S.closeBubbles();
        bar = h('<div class="cr-cap-ui"><div class="cp-bar"><button data-m="full" class="on">' + ic('screenshot_monitor') + '<span>全屏</span></button><button data-m="region">' + ic('screenshot_region') + '<span>区域</span></button><button data-m="win">' + ic('web_asset') + '<span>窗口</span></button><i></i><button data-m="x" title="关闭">' + ic('close') + '</button></div><div class="cp-area"></div><div class="cp-hint">点击屏幕截取整个屏幕</div></div>');
        S.desktop.appendChild(bar);
        let m = mode || 'full';
        const area = q('.cp-area', bar), hint = q('.cp-hint', bar);
        const setM = x => { m = x; qa('.cp-bar button', bar).forEach(b => b.classList.toggle('on', b.getAttribute('data-m') === x)); hint.textContent = { full: '点击屏幕截取整个屏幕', region: '拖动鼠标选择要截取的区域', win: '点击要截取的窗口' }[x]; area.style.display = 'none'; };
        setM(m);
        q('.cp-bar', bar).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = b.getAttribute('data-m'); if (x === 'x') stop(); else setM(x); });
        const shot = async rect => { stop(); await new Promise(r => setTimeout(r, 40)); save(await render(), rect); };
        const pt = e => NS.ui.point(e, S.desktop);
        let p0 = null;
        bar.addEventListener('pointerdown', e => {
          if (e.target.closest('.cp-bar')) return;
          const p = pt(e);
          if (m === 'full') { shot(null); return; }
          if (m === 'win') {
            const w = S.deskWins().filter(w => w.state !== 'min' && p.x >= w.rect.x && p.x <= w.rect.x + w.rect.w && p.y >= w.rect.y && p.y <= w.rect.y + w.rect.h).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
            if (w) shot(Object.assign({}, w.rect)); else S.toast('请点击一个窗口'); return;
          }
          p0 = p; area.style.display = ''; Object.assign(area.style, { left: p.x + 'px', top: p.y + 'px', width: '0px', height: '0px' });
          try { bar.setPointerCapture(e.pointerId); } catch (er) {}
        });
        bar.addEventListener('pointermove', e => {
          if (m === 'win') { const p = pt(e); const w = S.deskWins().filter(w => w.state !== 'min' && p.x >= w.rect.x && p.x <= w.rect.x + w.rect.w && p.y >= w.rect.y && p.y <= w.rect.y + w.rect.h).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; if (w) { area.style.display = ''; Object.assign(area.style, { left: w.rect.x + 'px', top: w.rect.y + 'px', width: w.rect.w + 'px', height: w.rect.h + 'px' }); } else area.style.display = 'none'; return; }
          if (!p0) return; const p = pt(e);
          Object.assign(area.style, { left: Math.min(p.x, p0.x) + 'px', top: Math.min(p.y, p0.y) + 'px', width: Math.abs(p.x - p0.x) + 'px', height: Math.abs(p.y - p0.y) + 'px' });
        });
        bar.addEventListener('pointerup', e => {
          if (!p0) return; const p = pt(e), r = { x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; p0 = null;
          if (r.w < 6 || r.h < 6) { area.style.display = 'none'; return; }
          shot(r);
        });
        const key = e => { if (e.key === 'Escape') { stop(); window.removeEventListener('keydown', key, true); } };
        window.addEventListener('keydown', key, true);
        S.ctx.cleanup(() => window.removeEventListener('keydown', key, true));
      },
      full: async () => save(await render(), null)
    };
  } };
})();
