/* ===========================================================
   Win7 · 桌面小工具（时钟 / 日历 / 天气 / CPU 仪表盘 / 幻灯片放映）+ 小工具库
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { h, esc, pad } = OSSim.u;

  function gauge(v, label, size) {
    const a = -135 + v * 2.7;
    let ticks = '';
    for (let i = 0; i <= 10; i++) ticks += '<rect x="49" y="10" width="2" height="' + (i % 5 ? 4 : 7) + '" fill="#cfd8e2" transform="rotate(' + (-135 + i * 27) + ' 50 50)"/>';
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '"><defs><radialGradient id="gf" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#3a4452"/><stop offset="1" stop-color="#0d1117"/></radialGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f5f8"/><stop offset="1" stop-color="#6a7686"/></linearGradient></defs>' +
      '<circle cx="50" cy="50" r="48" fill="url(#gr)"/><circle cx="50" cy="50" r="43" fill="url(#gf)"/>' + ticks +
      '<path d="M50 50 L48 18 L50 14 L52 18 Z" fill="#e8352a" transform="rotate(' + a + ' 50 50)"/><circle cx="50" cy="50" r="5" fill="#cfd8e2"/>' +
      '<text x="50" y="76" text-anchor="middle" font-size="13" fill="#fff" font-family="Segoe UI,Arial">' + Math.round(v) + '%</text><text x="50" y="90" text-anchor="middle" font-size="7" fill="#9aa8b8" font-family="Microsoft YaHei">' + label + '</text>' +
      '<ellipse cx="50" cy="32" rx="34" ry="18" fill="#fff" opacity=".08"/></svg>';
  }
  const TYPES = {
    clock: { name: '时钟', icon: 'cp-clock', w: 130, h: 130, desc: '显示当前时间',
      render(el) { const upd = () => { el.innerHTML = NS.clockSvg(new Date(), 130, { dark: true }); }; upd(); return setInterval(upd, 1000); } },
    calendar: { name: '日历', icon: 'getting-started', w: 130, h: 136, desc: '显示日历',
      render(el) {
        const upd = () => { const d = new Date(); el.innerHTML = '<div class="gd-cal"><div class="m">' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月</div><div class="d">' + d.getDate() + '</div><div class="w">' + OSSim.u.WD_L[d.getDay()] + '</div></div>'; };
        upd(); return setInterval(upd, 60000);
      } },
    weather: { name: '天气', icon: 'gadgets', w: 132, h: 80, desc: '显示天气（离线示例）',
      render(el) { el.innerHTML = '<div class="gd-wx"><div class="sun"></div><div class="t">14°</div><div class="c">北京，中国</div><div class="s">晴</div></div>'; return 0; } },
    cpu: { name: 'CPU 仪表盘', icon: 'taskmgr', w: 150, h: 104, desc: '显示 CPU 和内存使用率', sys: true,
      render(el, sys) { const upd = () => { const mem = 30 + Math.min(40, sys.wm.list().length * 2.5); el.innerHTML = '<div class="gd-cpu">' + gauge(sys.cpu, 'CPU', 92) + gauge(mem, '内存', 62) + '</div>'; }; upd(); return setInterval(upd, 1000); } },
    slides: { name: '幻灯片放映', icon: 'photos', w: 140, h: 110, desc: '放映图片文件夹中的照片', sys: true,
      render(el, sys) {
        let files = []; try { sys.fs.walk(sys.F.P.pubPics, s => { if (/^(jpg|jpeg|png)$/.test(s.ext)) files.push(s.path); }); } catch (e) {}
        let i = 0;
        const upd = () => { if (!files.length) { el.innerHTML = '<div class="gd-sl"><span>没有图片</span></div>'; return; } let d = ''; try { d = sys.fs.read(files[i % files.length]); } catch (e) {} el.innerHTML = '<div class="gd-sl"><img src="' + d + '"></div>'; i++; };
        upd(); return setInterval(upd, 6000);
      } }
  };
  NS.GADGETS = TYPES;

  NS.mkGadgets = function (sys) {
    const host = sys.gadgetsEl, live = [];
    const list = () => sys.store.get('gadgets', null);
    if (list() === null) sys.store.set('gadgets', []);
    function save() { sys.store.set('gadgets', live.map(g => ({ id: g.id, type: g.type, x: g.x, y: g.y }))); }
    function add(type, x, y, noSave) {
      const T = TYPES[type]; if (!T) return;
      const W = host.clientWidth || sys.ctx.screen.w;
      const g = { id: 'g' + Math.random().toString(36).slice(2, 8), type, x: x != null ? x : W - T.w - 40, y: y != null ? y : 20 + live.reduce((a, q) => a + TYPES[q.type].h + 14, 0) };
      const el = h('<div class="w7-gadget gd-' + type + '" style="width:' + T.w + 'px;height:' + T.h + 'px"><div class="gd-in"></div><div class="gt"><i class="x" data-tip="关闭">×</i><i class="o" data-tip="选项">⚙</i><i class="drag" data-tip="拖动小工具">⋮</i></div></div>');
      el.style.left = g.x + 'px'; el.style.top = g.y + 'px';
      host.appendChild(el);
      g.el = el; g.timer = T.render(el.querySelector('.gd-in'), sys);
      live.push(g);
      el.querySelector('.x').onclick = () => remove(g);
      el.querySelector('.o').onclick = () => sys.ui.msgbox({ title: T.name, icon: 'info', text: T.desc + '。' });
      OSSim.u.drag(el, {
        threshold: 3, filter: e => !e.target.closest('.x,.o'),
        start: () => { g.sx = g.x; g.sy = g.y; el.classList.add('moving'); },
        move: (e, p) => { g.x = Math.max(0, Math.min(host.clientWidth - 40, g.sx + p.dx)); g.y = Math.max(0, Math.min(host.clientHeight - 40, g.sy + p.dy)); el.style.left = g.x + 'px'; el.style.top = g.y + 'px'; },
        end: () => { el.classList.remove('moving'); save(); }
      });
      if (!noSave) save();
      return g;
    }
    function remove(g) { clearInterval(g.timer); g.el.remove(); live.splice(live.indexOf(g), 1); save(); }
    (list() || []).forEach(g => add(g.type, g.x, g.y, true));
    sys.ctx.cleanup(() => live.forEach(g => clearInterval(g.timer)));
    return { add, remove, list: () => live.slice() };
  };

  /* ---------- 小工具库窗口 ---------- */
  function render(body, api) {
    const { sys, win } = api;
    body.innerHTML = '<div class="gg"><div class="gg-top"><span class="gg-pg">页 1 / 1</span><div class="gg-s"><input placeholder="搜索小工具"><span>' + NS.SEARCH_SVG + '</span></div></div><div class="gg-grid"></div>' +
      '<div class="gg-det"><span class="gg-dt">▸ 显示详细信息</span><a class="w7-link gg-more">联机获取更多小工具</a></div></div>';
    const grid = body.querySelector('.gg-grid'), inp = body.querySelector('input');
    const draw = () => {
      const k = inp.value.trim();
      grid.innerHTML = Object.keys(TYPES).filter(t => !k || TYPES[t].name.indexOf(k) >= 0).map(t => '<div class="gg-it" data-t="' + t + '" data-tip="' + esc(TYPES[t].desc) + '"><div class="gg-ic">' + gadgetPreview(t) + '</div><span>' + TYPES[t].name + '</span></div>').join('');
    };
    function gadgetPreview(t) {
      if (t === 'clock') return NS.clockSvg(new Date(2009, 9, 22, 10, 9, 30), 60, { dark: true, noSec: true });
      if (t === 'cpu') return gauge(35, 'CPU', 60);
      if (t === 'calendar') return '<div class="gd-cal sm"><div class="m">十月</div><div class="d">22</div></div>';
      if (t === 'weather') return '<div class="gd-wx sm"><div class="sun"></div><div class="t">14°</div></div>';
      return NS.icon(TYPES[t].icon, 56);
    }
    inp.addEventListener('input', draw);
    grid.addEventListener('dblclick', e => { const it = e.target.closest('.gg-it'); if (it) { sys.gadgets.add(it.getAttribute('data-t')); sys.store.patch('desk', { gadgets: true }); sys.desktop.render(); } });
    grid.addEventListener('click', e => { const it = e.target.closest('.gg-it'); grid.querySelectorAll('.gg-it').forEach(x => x.classList.toggle('sel', x === it)); });
    grid.addEventListener('contextmenu', e => { e.preventDefault(); const it = e.target.closest('.gg-it'); if (!it) return; const p = sys.ui.local(e.clientX, e.clientY); sys.ui.menu([{ label: '添加(A)', bold: true, action: () => sys.gadgets.add(it.getAttribute('data-t')) }, { label: '卸载(U)', disabled: true }], { x: p.x, y: p.y }); });
    body.querySelector('.gg-more').onclick = () => sys.launch('ie', { url: 'http://ossim.local/suggest' });
    draw();
  }
  NS.defineApp({ id: 'gadgets', name: '桌面小工具库', icon: 'gadgets', exe: 'sidebar', keywords: 'gadgets 小工具 时钟 天气 日历', w: 560, h: 330, single: true, maximizable: false, render, title: '小工具' });
})();
