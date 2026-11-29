/* ===========================================================
   iPadOS · shell/spotlight.js —— 聚焦搜索：主屏幕下拉 / Ctrl+空格 / 资源库搜索共用
   搜索：App、备忘录、提醒事项、日历、文件、设置项、计算式、网页搜索
   sys.spotlight = { isOpen, open(q), close(), drag:{start,move,end} }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const SETTINGS = [['Wi-Fi', 'wifi'], ['蓝牙', 'bt'], ['通知', 'notif'], ['声音', 'sound'], ['专注模式', 'focus'], ['显示与亮度', 'display'], ['墙纸', 'wallpaper'], ['主屏幕与程序坞', 'homescreen'], ['多任务', 'multitask'], ['控制中心', 'cc'], ['通用', 'general'], ['电池', 'battery'], ['隐私与安全性', 'privacy'], ['辅助功能', 'access']];

  NS.spotlight = function (sys) {
    const el = sys.layer('cc', 'pd-spot');
    el.style.zIndex = NS.Z.cc + 2;
    el.innerHTML = '<div class="sp-shade"></div><div class="sp-box"><div class="sp-field">' + NS.sf('magnifyingglass', { size: 18, color: '#8e8e93' }) +
      '<input placeholder="搜索" spellcheck="false"><span class="sp-x" style="display:none">' + NS.sf('xmark-circle-fill', { size: 18 }) + '</span></div><div class="sp-res"></div></div>';
    const shade = U.q('.sp-shade', el), box = U.q('.sp-box', el), inp = U.q('input', el), res = U.q('.sp-res', el), clr = U.q('.sp-x', el);
    let open = false, prog = 0, anim = null, items = [], sel = 0;

    const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    function calc(q) {
      if (!/^[\d\s+\-*/().%^x×÷]+$/.test(q) || !/[+\-*/x×÷^]/.test(q)) return null;
      try {
        const s = q.replace(/x|×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
        const v = Function('"use strict";return (' + s + ')')();
        return typeof v === 'number' && isFinite(v) ? +v.toPrecision(12) : null;
      } catch (e) { return null; }
    }
    function search(q) {
      const k = q.trim().toLowerCase(), out = [];
      if (!k) return out;
      const has = s => String(s || '').toLowerCase().indexOf(k) >= 0;
      const c = calc(q.trim());
      if (c != null) out.push({ sec: '计算器', ic: NS.sf('calculator', { size: 26 }), t: String(c), s: q.trim() + ' =', run() { sys.openApp('calculator'); } });
      NS.apps.filter(a => has(a.name) || has(a.short) || has(a.id) || has(a.keywords)).slice(0, 8).forEach(a => out.push({ sec: '应用程序', ic: NS.iconHTML(a.icon || a.id, 36), t: a.name, s: '应用程序', run() { sys.openApp(a.id); } }));
      SETTINGS.filter(x => has(x[0])).forEach(x => out.push({ sec: '设置', ic: NS.iconHTML('settings', 36), t: x[0], s: '设置', run() { sys.openApp('settings', { params: { page: x[1] } }); } }));
      (sys.store.get('app.notes.items', []) || []).filter(n => has(n.title) || has(strip(n.body))).slice(0, 4).forEach(n => out.push({ sec: '备忘录', ic: NS.iconHTML('notes', 36), t: n.title || '新建备忘录', s: strip(n.body).slice(0, 50), run() { sys.openApp('notes', { params: { note: n.id } }); } }));
      (sys.store.get('app.reminders.items', []) || []).filter(r => has(r.title)).slice(0, 3).forEach(r => out.push({ sec: '提醒事项', ic: NS.iconHTML('reminders', 36), t: r.title, s: r.done ? '已完成' : '提醒事项', run() { sys.openApp('reminders'); } }));
      (sys.store.get('app.calendar.events', null) || (NS.calSeed ? NS.calSeed() : [])).filter(e => has(e.title)).slice(0, 3).forEach(e => out.push({ sec: '日历', ic: NS.iconHTML('calendar', 36), t: e.title, s: new Date(e.start).toLocaleString('zh-CN'), run() { sys.openApp('calendar', { params: { date: e.start } }); } }));
      if (sys.fs) {
        try {
          let n = 0;
          sys.fs.walk('/var/mobile', st => { if (n < 5 && !st.isDir && has(st.name)) { n++; const p = st.path; out.push({ sec: '文件', ic: NS.iconHTML('files', 36), t: st.name, s: p, run() { sys.openApp('files', { params: { path: p } }); } }); } });
        } catch (e) {}
      }
      out.push({ sec: '网页搜索', ic: NS.sf('magnifyingglass', { size: 24, color: '#8e8e93' }), t: '搜索“' + q.trim() + '”', s: '在哔哩哔哩搜索', run() { sys.openApp('safari', { params: { q: q.trim() } }); } });
      return out;
    }
    function paintRes() {
      const q = inp.value;
      clr.style.display = q ? '' : 'none';
      items = search(q); sel = 0;
      let last = '', h = '';
      items.forEach((it, i) => {
        if (it.sec !== last) { last = it.sec; h += '<div class="sp-sec">' + it.sec + '</div>'; }
        h += '<div class="sp-row' + (i === 0 ? ' sel' : '') + '" data-i="' + i + '"><span class="sp-ic">' + it.ic + '</span><span class="sp-t"><b>' + U.esc(it.t) + '</b><small>' + U.esc(it.s || '') + '</small></span></div>';
      });
      res.innerHTML = h;
    }
    function choose(i) { const it = items[i]; if (!it) return; close(); setTimeout(() => it.run(), 60); }
    inp.addEventListener('input', paintRes);
    clr.addEventListener('click', () => { inp.value = ''; paintRes(); inp.focus(); });
    U.on(res, 'click', '.sp-row', (e, r) => choose(+r.getAttribute('data-i')));
    inp.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter') choose(sel);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); sel = U.clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1);
        U.qa('.sp-row', res).forEach(r => r.classList.toggle('sel', +r.getAttribute('data-i') === sel));
        const r = U.q('.sp-row.sel', res); r && r.scrollIntoView({ block: 'nearest' });
      }
    });
    shade.addEventListener('click', close);
    sys.ctx.listen(window, 'keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'Space' && !sys.state.locked && sys.state.mode !== 'boot') { e.preventDefault(); open ? close() : openIt(''); }
    });

    function place(p) {
      prog = p;
      el.style.display = p > 0.001 || open ? 'block' : 'none';
      shade.style.opacity = String(Math.min(1, p));
      box.style.opacity = String(U.clamp(p * 1.4, 0, 1));
      box.style.transform = 'translateY(' + ((p - 1) * 16) + 'px) scale(' + (0.96 + 0.04 * Math.min(1, p)) + ')';
      el.style.pointerEvents = p > 0.05 ? 'auto' : 'none';
    }
    function go(to, v) {
      if (anim) anim.stop();
      if (to) open = true;
      anim = NS.spring({ from: prog, to, velocity: v || 0, response: 0.36, damping: 0.9, onUpdate: place, onDone: () => { open = !!to; place(to); if (to) inp.focus(); else inp.blur(); } });
    }
    function openIt(q) { if (sys.state.locked || sys.state.screenOff) return; inp.value = q || ''; paintRes(); go(1); setTimeout(() => inp.focus(), 80); }
    function close() { if (!open && prog < 0.01) return; open = false; inp.blur(); go(0); }
    sys.spotlight = {
      el, get isOpen() { return open || prog > 0.02; }, open: openIt, close,
      drag: {
        start() { if (anim) anim.stop(); inp.value = ''; paintRes(); open = false; return true; },
        move(p) { place(U.clamp(p.dy / 200, 0, 1)); },
        end(p) { if (p.dy > 70 || p.vy > 300) { open = true; go(1, p.vy / 200); } else go(0); }
      }
    };
  };
})();
