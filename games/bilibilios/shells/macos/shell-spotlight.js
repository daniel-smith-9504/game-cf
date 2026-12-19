/* ===========================================================
   macOS · 聚焦搜索（应用/文件/设置/算式）、启动台（分页网格 + 搜索）、调度中心（窗口平铺）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp } = OSSim.u;

  /* 安全的四则运算（不用 eval） */
  function calc(src) {
    let s = String(src).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/（/g, '(').replace(/）/g, ')').replace(/\^/g, '**');
    if (!/^[0-9+\-*/().%*]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%^]/.test(src)) return null;
    let i = 0;
    const peek = () => s[i];
    function num() { const m = /^\d*\.?\d+(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function atom() {
      if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw 0; i++; return v; }
      if (peek() === '-') { i++; return -atom(); }
      if (peek() === '+') { i++; return atom(); }
      let v = num(); if (peek() === '%') { i++; v /= 100; } return v;
    }
    function pow() { let v = atom(); if (s.slice(i, i + 2) === '**') { i += 2; v = Math.pow(v, pow()); } return v; }
    function term() { let v = pow(); for (;;) { const c = peek(); if (c === '*' && s[i + 1] !== '*') { i++; v *= pow(); } else if (c === '/') { i++; v /= pow(); } else return v; } }
    function expr() { let v = term(); for (;;) { const c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; } }
    try { const v = expr(); if (i !== s.length || !isFinite(v)) return null; return Math.round(v * 1e10) / 1e10; } catch (e) { return null; }
  }
  NS.calc = calc;

  const PANES = [['wifi', 'Wi-Fi'], ['bluetooth', '蓝牙'], ['network', '网络'], ['notifications', '通知'], ['sound', '声音'], ['focus', '专注模式'],
    ['screentime', '屏幕使用时间'], ['general', '通用'], ['appearance', '外观'], ['controlcenter', '控制中心'], ['dock', '桌面与程序坞'], ['displays', '显示器'],
    ['wallpaper', '墙纸'], ['screensaver', '屏幕保护程序'], ['battery', '电池'], ['lockscreen', '锁定屏幕'], ['touchid', '触控 ID 与密码'], ['users', '用户与群组'],
    ['keyboard', '键盘'], ['mouse', '鼠标'], ['trackpad', '触控板'], ['about', '关于本机']];

  NS.mod.spotlight = function (S) {
    const ctx = S.ctx, A = S.A, fs = S.fs;
    let sp = null;

    /* ================= 聚焦搜索 ================= */
    function search(qs) {
      const q = qs.trim().toLowerCase();
      if (!q) return [];
      const out = [];
      const v = calc(qs);
      if (v != null) out.push({ group: '计算器', icon: 'calculator', title: String(v), sub: qs.trim() + ' =', best: true, act: () => { S.setTextClip(String(v)); S.notify({ app: 'calculator', title: '已拷贝结果', body: qs.trim() + ' = ' + v }); }, preview: () => '<div class="mx-sp-calc"><div>' + esc(qs.trim()) + ' =</div><b>' + esc(String(v)) + '</b></div>' });
      NS.appList.forEach(id => {
        const d = NS.apps[id];
        if (d.launchpad === false && id !== 'forcequit') return;
        const hay = (d.name + ' ' + (d.keywords || '') + ' ' + id).toLowerCase();
        if (hay.indexOf(q) >= 0) out.push({ group: '应用程序', icon: d.icon, title: d.name, sub: '应用程序', score: d.name.toLowerCase().indexOf(q) === 0 ? 2 : 1, act: () => S.openApp(id), preview: () => '<div class="mx-sp-big">' + S.icon(d.icon, 128) + '<b>' + esc(d.name) + '</b><span>应用程序 · 版本 15.1</span></div>' });
      });
      PANES.forEach(([k, n]) => { if (n.toLowerCase().indexOf(q) >= 0) out.push({ group: '系统设置', icon: 'settings', title: n, sub: '系统设置', act: () => S.openApp('settings', { pane: k }), preview: () => '<div class="mx-sp-big">' + S.icon('settings', 96) + '<b>' + esc(n) + '</b><span>系统设置</span></div>' }); });
      let n = 0;
      fs.walk('/Users/user', st => {
        if (n > 40) return false;
        if (st.hidden && st.path !== '/Users/user') return false;
        if (st.path.indexOf('/Users/user/Library') === 0) return false;
        if (st.name.toLowerCase().indexOf(q) >= 0 && st.path !== '/Users/user') {
          n++;
          out.push({ group: st.isDir ? '文件夹' : (/^image/.test(st.mime) ? '图像' : '文稿'), icon: NS.fileIcon(st, st.path), title: NS.displayName(st.path, st.name), sub: st.path.replace('/Users/user', '~'), path: st.path,
            act: () => st.isDir ? S.openWindow('finder', { path: st.path }) : S.openFile(st.path), preview: () => filePreview(st) });
        }
      });
      out.push({ group: '其他', icon: 'safari', title: '在网页上搜索"' + qs.trim() + '"', sub: 'Safari 浏览器', act: () => S.openApp('safari', { search: qs.trim() }), preview: () => '<div class="mx-sp-big">' + S.icon('safari', 96) + '<b>搜索网页</b><span>' + esc(qs.trim()) + '</span></div>' });
      // 最佳匹配：算式 > 名称开头匹配的应用 > 第一个结果
      const best = out.find(r => r.best) || out.filter(r => r.group === '应用程序').sort((a, b) => b.score - a.score)[0] || out[0];
      best.best = true;
      const order = ['应用程序', '系统设置', '文稿', '图像', '文件夹', '计算器', '其他'];
      const rest = out.filter(r => r !== best).sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
      return [Object.assign({}, best, { group: '最佳匹配' })].concat(rest);
    }
    function filePreview(st) {
      let body = '';
      if (/^image\//.test(st.mime)) { const d = fs.read(st.path); body = '<img src="' + (/^data:/.test(d) ? d : OSSim.u.svgUrl(d)) + '">'; }
      else if (!st.isDir && st.size < 20000 && /^text|json|csv|md|py|rtf/.test(st.mime + st.ext)) body = '<pre>' + esc(fs.read(st.path).slice(0, 900)) + '</pre>';
      else body = S.icon(NS.fileIcon(st, st.path), 128);
      return '<div class="mx-sp-file"><div class="mx-sp-file-p">' + body + '</div><b>' + esc(st.name) + '</b><div class="mx-sp-meta"><span>种类</span>' + esc(NS.kindOf(st)) + '<span>大小</span>' + esc(NS.sizeText(st, fs)) + '<span>修改日期</span>' + esc(NS.dateText(st.mtime)) + '</div></div>';
    }

    S.toggleSpotlight = function () { if (sp) closeSp(); else openSp(); };
    function openSp() {
      S.closeCC && S.closeCC(); S.closeNC && S.closeNC(); NS.ui.closeMenus(true);
      sp = h('<div class="mx-sp"><div class="mx-sp-bar">' + NS.sym('search', { cls: 'mx-sp-mag' }) + '<input class="mx-sp-in" placeholder="聚焦搜索" spellcheck="false" autocomplete="off"><span class="mx-sp-hint"></span></div><div class="mx-sp-res"><div class="mx-sp-list"></div><div class="mx-sp-prev"></div></div></div>');
      S.el.pop.appendChild(sp);
      const input = sp.querySelector('input'), list = sp.querySelector('.mx-sp-list'), prev = sp.querySelector('.mx-sp-prev');
      let res = [], idx = 0;
      function paint() {
        sp.classList.toggle('mx-has', res.length > 0);
        let g = '';
        list.innerHTML = res.map((r, i) => {
          let s = '';
          if (r.group !== g) { g = r.group; s += '<div class="mx-sp-g">' + esc(g) + '</div>'; }
          return s + '<div class="mx-sp-r' + (i === idx ? ' mx-sel' : '') + '" data-i="' + i + '">' + S.icon(r.icon, r.group === '最佳匹配' ? 32 : 20) + '<span class="mx-sp-t">' + esc(r.title) + '</span>' + (i === idx && r.sub ? '<span class="mx-sp-s">— ' + esc(r.sub) + '</span>' : '') + '</div>';
        }).join('');
        prev.innerHTML = res[idx] ? res[idx].preview() : '';
        const el = list.querySelector('.mx-sel'); if (el) el.scrollIntoView({ block: 'nearest' });
        const hint = sp.querySelector('.mx-sp-hint');
        hint.textContent = res[0] && input.value && res[0].title.toLowerCase().indexOf(input.value.toLowerCase()) === 0 && res[0].group === '最佳匹配' && res[0].icon !== 'calculator' ? ' — ' + res[0].title : '';
      }
      input.addEventListener('input', () => { res = search(input.value).slice(0, 40); idx = 0; paint(); });
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') { if (input.value) { input.value = ''; res = []; paint(); } else closeSp(); e.preventDefault(); }
        else if (e.key === 'ArrowDown') { idx = Math.min(res.length - 1, idx + 1); paint(); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); paint(); e.preventDefault(); }
        else if (e.key === 'Enter') { const r = res[idx]; if (r) { closeSp(); (e.metaKey || e.ctrlKey) && r.path ? S.reveal(r.path) : r.act(); } e.preventDefault(); }
        else if ((e.metaKey || e.ctrlKey) && (e.code === 'Space')) { closeSp(); e.preventDefault(); }
      });
      list.addEventListener('pointermove', e => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== idx) { idx = +r.dataset.i; paint(); } });
      list.addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (r) { const x = res[+r.dataset.i]; closeSp(); x.act(); } });
      sp._off = (() => { const f = e => { if (sp && !sp.contains(e.target)) closeSp(); }; setTimeout(() => document.addEventListener('pointerdown', f, true), 0); return () => document.removeEventListener('pointerdown', f, true); })();
      requestAnimationFrame(() => { if (sp) { sp.classList.add('mx-in'); input.focus(); } });
    }
    function closeSp() { if (!sp) return; const el = sp; sp = null; el._off(); el.classList.remove('mx-in'); setTimeout(() => el.remove(), 150); }

    /* ================= 启动台 ================= */
    let lp = null;
    S.toggleLaunchpad = function () { if (lp) closeLp(); else openLp(); };
    function lpApps() {
      const ids = NS.LAUNCHPAD_ORDER.filter(id => NS.apps[id] && NS.apps[id].launchpad !== false);
      NS.appList.forEach(id => { if (!ids.includes(id) && NS.apps[id].launchpad !== false && !NS.apps[id].system) ids.push(id); });
      const saved = ctx.store.get('lpOrder', null);
      if (saved) ids.sort((a, b) => (saved.indexOf(a) + 1 || 999) - (saved.indexOf(b) + 1 || 999));
      return ids;
    }
    function openLp() {
      S.closeCC && S.closeCC(); S.closeNC && S.closeNC(); NS.ui.closeMenus(true);
      if (sp) closeSp();
      const W = S.screenW(), H = S.screenH();
      const cols = W >= 1300 ? 7 : W >= 1100 ? 6 : 5, rows = H >= 820 ? 5 : 4;
      const per = cols * rows;
      lp = h('<div class="mx-lp"><div class="mx-lp-bg"></div><div class="mx-lp-search"><span class="mx-sym">' + NS.symSvg('search', 13) + '</span><input placeholder="搜索"></div><div class="mx-lp-pages"></div><div class="mx-lp-dots"></div></div>');
      S.el.overlay.appendChild(lp);
      S.root.classList.add('mx-lp-open');
      const pagesEl = lp.querySelector('.mx-lp-pages'), dots = lp.querySelector('.mx-lp-dots'), input = lp.querySelector('input');
      let page = 0, all = lpApps(), shown = all;
      const isz = clamp(Math.round(Math.min((W - 200) / cols, (H - 200) / rows) * .62), 56, 104);
      lp.style.setProperty('--lp-icon', isz + 'px');
      /* 页面只在应用列表变化时重建；翻页只改 transform（带过渡），拖动时跟手 */
      let npages = 1, strip = null;
      function goPage(p, anim) {
        page = clamp(p, 0, npages - 1);
        if (strip) { strip.style.transition = anim === false ? 'none' : ''; strip.style.transform = 'translateX(' + (-page * 100) + '%)'; }
        dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('mx-on', i === page));
      }
      function paint() {
        const pages = [];
        for (let i = 0; i < shown.length; i += per) pages.push(shown.slice(i, i + per));
        if (!pages.length) pages.push([]);
        npages = pages.length;
        page = clamp(page, 0, pages.length - 1);
        pagesEl.innerHTML = '<div class="mx-lp-strip" style="transform:translateX(' + (-page * 100) + '%)">' + pages.map(p => '<div class="mx-lp-page" style="grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)">' +
          p.map(id => '<div class="mx-lp-app" data-id="' + id + '"><div class="mx-lp-ic">' + (NS.apps[id].store ? '<i class="mx-lp-del" data-del="' + id + '">' + NS.symSvg('xmark', 10) + '</i>' : '') + NS.iconSvg(NS.apps[id].icon, { size: isz, date: new Date() }) + '</div><span>' + esc(NS.apps[id].name) + '</span></div>').join('') + '</div>').join('') + '</div>';
        dots.innerHTML = pages.length > 1 ? pages.map((_, i) => '<i class="' + (i === page ? 'mx-on' : '') + '" data-p="' + i + '"></i>').join('') : '';
        strip = pagesEl.firstChild;
      }
      paint();
      input.addEventListener('input', () => { const q = input.value.trim().toLowerCase(); shown = q ? all.filter(id => (NS.apps[id].name + id + (NS.apps[id].keywords || '')).toLowerCase().indexOf(q) >= 0) : all; page = 0; paint(); });
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') { if (jiggle) setJiggle(false); else if (input.value) { input.value = ''; shown = all; paint(); } else closeLp(); }
        if (e.key === 'Enter' && shown[0]) { const id = shown[0]; closeLp(); S.openApp(id); }
        if (e.key === 'ArrowRight' && !input.value) goPage(page + 1);
        if (e.key === 'ArrowLeft' && !input.value) goPage(page - 1);
      });
      /* 长按图标进入"抖动"模式，商店安装的应用左上角出现删除按钮 */
      let jiggle = false, swallow = false, lpTimer = null;
      function setJiggle(on) { jiggle = on; lp.classList.toggle('mx-lp-jiggle', on); }
      lp.addEventListener('pointerdown', e => {
        const a = e.target.closest('.mx-lp-app'); if (!a || jiggle || e.button !== 0) return;
        const x0 = e.clientX, y0 = e.clientY;
        lpTimer = setTimeout(() => { setJiggle(true); swallow = true; }, 650);
        const cancel = ev => {
          if (ev.type === 'pointermove' && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
          clearTimeout(lpTimer); window.removeEventListener('pointermove', cancel); window.removeEventListener('pointerup', cancel);
        };
        window.addEventListener('pointermove', cancel); window.addEventListener('pointerup', cancel);
      });
      /* 按住左右拖动翻页（鼠标拖、触屏单指拖）：页面跟着指针走，松手按距离/速度吸附到相邻页 */
      let pd = null, dragSwallow = false;
      lp.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('.mx-lp-search, .mx-lp-dots, [data-del]') || !strip) return;
        pd = { x: e.clientX, y: e.clientY, t: performance.now(), on: false, id: e.pointerId };
      });
      const pdMove = e => {
        if (!pd) return;
        const sc = ctx.screen.scale || 1, dx = (e.clientX - pd.x) / sc, dy = (e.clientY - pd.y) / sc;
        if (!pd.on) {
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
          pd.on = true; pd.w = pagesEl.clientWidth || S.screenW(); clearTimeout(lpTimer);
          try { lp.setPointerCapture(pd.id); } catch (er) {}
          strip.style.transition = 'none';
        }
        const edge = (page === 0 && dx > 0) || (page === npages - 1 && dx < 0);
        pd.dx = edge ? dx / 3 : dx; pd.vx = dx / Math.max(1, performance.now() - pd.t);
        strip.style.transform = 'translateX(calc(' + (-page * 100) + '% + ' + pd.dx + 'px))';
      };
      const pdUp = () => {
        if (!pd) return;
        const d = pd; pd = null;
        if (!d.on) return;
        const far = Math.abs(d.dx) > d.w * .18 || Math.abs(d.vx) > .5;
        goPage(far ? page + (d.dx < 0 ? 1 : -1) : page);
        dragSwallow = true; setTimeout(() => { dragSwallow = false; }, 0);
      };
      lp.addEventListener('pointermove', pdMove);
      lp.addEventListener('pointerup', pdUp);
      lp.addEventListener('pointercancel', pdUp);
      lp.addEventListener('click', e => {
        if (dragSwallow) { dragSwallow = false; e.stopPropagation(); return; }
        const a = e.target.closest('.mx-lp-app'), d = e.target.closest('[data-p]');
        if (d) { goPage(+d.dataset.p); return; }
        const del = e.target.closest('[data-del]'); if (del) { S.storeUninstall(NS.apps[del.dataset.del].icon.slice(3), true).then(ok => { if (ok) { all = lpApps(); shown = all; paint(); } }); return; }
        if (swallow) { swallow = false; return; }
        if (jiggle) { if (!a) setJiggle(false); return; }
        if (a) { const id = a.dataset.id; closeLp(); S.openApp(id); return; }
        if (!e.target.closest('.mx-lp-search')) closeLp();
      });
      let wheelLock = 0;
      lp.addEventListener('wheel', e => {
        const now = Date.now(); if (now < wheelLock) return;
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(d) < 8) return;
        goPage(page + (d > 0 ? 1 : -1)); wheelLock = now + 450;
      }, { passive: true });
      requestAnimationFrame(() => requestAnimationFrame(() => { if (lp) { lp.classList.add('mx-in'); input.focus(); } }));
    }
    function closeLp() {
      if (!lp) return;
      const el = lp; lp = null;
      S.root.classList.remove('mx-lp-open');
      el.classList.remove('mx-in'); el.classList.add('mx-out'); setTimeout(() => el.remove(), 260);
    }
    S.closeLaunchpad = closeLp;

    /* ================= 调度中心 ================= */
    let mc = null;
    S.missionControl = function (appId) {
      if (mc) { exitMc(); return; }
      if (sp) closeSp(); if (lp) closeLp();
      const wins = S.wm.list().filter(w => w.state !== 'min' && !w.el.classList.contains('mx-app-hidden') && (!appId || w.app === appId));
      const W = S.screenW(), H = S.screenH();
      mc = { wins, appId };
      S.root.classList.add('mx-mc-on');
      const bar = h('<div class="mx-mc-bar"><div class="mx-mc-space mx-on"><div class="mx-mc-thumb" style="background-image:url(&quot;' + S.wallpaperUrl(S.currentWallpaperId(), 320, 200) + '&quot;)"></div><span>桌面</span></div></div>');
      const shade = h('<div class="mx-mc-shade"></div>');
      S.el.stage.insertBefore(shade, S.el.winlayer);
      S.el.overlay.appendChild(bar);
      mc.bar = bar; mc.shade = shade;
      // 布局：网格，尽量保持比例
      const top = appId ? 70 : 150, area = { x: 40, y: top, w: W - 80, h: H - top - 110 };
      const n = wins.length;
      if (n) {
        const cols = Math.ceil(Math.sqrt(n * area.w / area.h / 1.4)), rws = Math.ceil(n / cols);
        const cw = area.w / cols, ch = area.h / rws;
        wins.forEach((w, i) => {
          const r = w.rect, c = i % cols, rr = Math.floor(i / cols);
          const rowCount = rr === rws - 1 ? n - rr * cols : cols, off = (cols - rowCount) * cw / 2;
          const sc = Math.min((cw - 30) / r.w, (ch - 40) / r.h, .8);
          const cx = area.x + off + c * cw + cw / 2, cy = area.y + rr * ch + ch / 2;
          const tx = cx - (r.x + r.w / 2), ty = cy - (r.y + r.h / 2);
          w.el.classList.add('mx-mc-win');
          w.el.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')';
          w._mcLabel = h('<div class="mx-mc-label">' + S.icon(NS.apps[w.app] ? NS.apps[w.app].icon : 'app-generic', 22) + '<span>' + esc(w.title || (NS.apps[w.app] || {}).name || '') + '</span></div>');
          w._mcLabel.style.left = cx + 'px'; w._mcLabel.style.top = (cy + r.h * sc / 2 + 10) + 'px';
          S.el.overlay.appendChild(w._mcLabel);
        });
      }
      requestAnimationFrame(() => { if (mc) { shade.classList.add('mx-in'); bar.classList.add('mx-in'); } });
      mc.click = e => {
        if (!mc) return;
        const we = e.target.closest('.wm-win');
        if (we && mc.wins.some(w => w.el === we)) { e.stopPropagation(); e.preventDefault(); const w = mc.wins.find(x => x.el === we); exitMc(); w.focus(); S.refocus(w); return; }
        if (e.target.closest('.mx-mc-space')) { exitMc(); return; }
        if (e.target.closest('.mx-dock-bg, .mx-dk-item, .mx-menubar')) return;
        exitMc();
      };
      document.addEventListener('pointerdown', mc.click, true);
    };
    function exitMc() {
      if (!mc) return;
      const m = mc; mc = null;
      document.removeEventListener('pointerdown', m.click, true);
      S.root.classList.remove('mx-mc-on');
      m.wins.forEach(w => { w.el.style.transform = ''; if (w._mcLabel) w._mcLabel.remove(); setTimeout(() => w.el.classList.remove('mx-mc-win'), 400); });
      m.shade.classList.remove('mx-in'); m.bar.classList.remove('mx-in');
      setTimeout(() => { m.shade.remove(); m.bar.remove(); }, 400);
    }
    S.exitMissionControl = exitMc;

    S.keyHandlers = S.keyHandlers || [];
    S.keyHandlers.push(e => {
      if (e.key === 'Escape' && mc) { exitMc(); return true; }
      if (e.key === 'Escape' && lp) { closeLp(); return true; }
      return false;
    });
  };
})();
