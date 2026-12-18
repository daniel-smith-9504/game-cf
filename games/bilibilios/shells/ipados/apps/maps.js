/* iPadOS · 地图：自绘矢量地图（画布）—— 平移/双指缩放/滚轮缩放、标准/卫星/交通图层、搜索地点与分类、地点卡、收藏、路线（驾车/步行/骑行）、模拟导航
   世界数据与路线算法在 mapsworld.js；收藏/最近搜索：'app.maps.favs' / 'app.maps.recents' */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const CATC = { 餐厅: '#ff9500', 咖啡: '#a2845e', 公园: '#34c759', 医院: '#ff3b30', 学校: '#5856d6', 地铁站: '#007aff', 商场: '#af52de', 酒店: '#30b0c7', 加油站: '#ff2d55', 图书馆: '#5856d6', 运动: '#34c759', 影院: '#af52de' };
  const CATI = { 餐厅: 'cart', 咖啡: 'star-fill', 公园: 'sun-max-fill', 医院: 'plus-circle-fill', 学校: 'doc-text', 地铁站: 'location-fill', 商场: 'cart', 酒店: 'house-fill', 加油站: 'car-fill', 图书馆: 'doc-text', 运动: 'heart-fill', 影院: 'video-fill' };
  const fd = m => m >= 1000 ? (m / 1000).toFixed(1) + ' 公里' : Math.round(m / 10) * 10 + ' 米';
  const ftm = s => { const m = Math.max(1, Math.round(s / 60)); return m >= 60 ? Math.floor(m / 60) + ' 小时 ' + (m % 60) + ' 分钟' : m + ' 分钟'; };
  NS.defineApp({
    id: 'maps', name: '地图', icon: 'maps', category: '导航', statusBar: 'auto',
    render(view, api) {
      const W = NS.mapWorld, sf = (n, s, c) => NS.sf(n, { size: s || 20, color: c });
      let favs = api.store.get('favs', []), recents = api.store.get('recents', []);
      let st = { v: 'home', q: '', res: [], poi: null, route: null, mode: 'drive', layer: 'std', nav: null };
      let S = 0.22, cx = W.home.x, cy = W.home.y, dark = false;
      view.innerHTML = '<div class="mp-root"><canvas class="mp-cv"></canvas><div class="mp-card"><div class="mp-sbox"><span>' + sf('magnifyingglass', 18, 'var(--ipados-label2)') + '</span><input type="search" placeholder="搜索地图" spellcheck="false"><button class="mp-x" hidden>' + sf('xmark-circle-fill', 18, 'var(--ipados-label3)') + '</button></div><div class="mp-cb pd-scroll"></div></div>' +
        '<div class="mp-ctl"><button data-c="layer" title="图层">' + sf('map', 22) + '</button><button data-c="loc" title="定位">' + sf('location-fill', 22) + '</button><button data-c="in" title="放大">+</button><button data-c="out" title="缩小">−</button></div><div class="mp-nb"></div></div>';
      const root = U.q('.mp-root', view), cv = U.q('.mp-cv', root), g = cv.getContext('2d'), card = U.q('.mp-card', root), cb = U.q('.mp-cb', root), inp = U.q('input', root), nbEl = U.q('.mp-nb', root), xb = U.q('.mp-x', root);
      let w = 0, h = 0, dpr = 1, raf = 0;
      const sx = x => (x - cx) * S + w / 2, sy = y => (y - cy) * S + h / 2;
      const wx = x => (x - w / 2) / S + cx, wy = y => (y - h / 2) / S + cy;
      function size() { const r = root.getBoundingClientRect(), k = root.offsetWidth ? r.width / root.offsetWidth : 1; w = root.offsetWidth; h = root.offsetHeight; dpr = Math.min(2, (window.devicePixelRatio || 1)); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; root.classList.toggle('mp-narrow', w < 700); draw(); }
      const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
      function poly(pts, inset) { const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length, my = pts.reduce((s, p) => s + p.y, 0) / pts.length; pts.forEach((p, i) => { const x = sx(p.x + (mx - p.x) * inset), y = sy(p.y + (my - p.y) * inset); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
      function draw() {
        if (!w) return;
        const sat = st.layer === 'sat', pal = sat ? { bg: '#2b3b2a', blk: '#4a5440', park: '#2f5a2d', wat: '#1d4f73', road: '#8a8a82', cas: '#3a3a36', arr: '#b8b8ae', lab: '#fff' } : { bg: '#f3f0ea', blk: '#e9e5dc', park: '#cfe8b8', wat: '#a8d3ee', road: '#fff', cas: '#d5d0c6', arr: '#ffe9a8', lab: '#555' };
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = dark && !sat ? '#242424' : pal.bg; g.fillRect(0, 0, w, h);
        const vx0 = wx(-50), vx1 = wx(w + 50), vy0 = wy(-50), vy1 = wy(h + 50);
        g.fillStyle = dark && !sat ? '#2e2d2a' : pal.blk;
        W.blocks.forEach(b => { if (b.cx < vx0 - 500 || b.cx > vx1 + 500 || b.cy < vy0 - 500 || b.cy > vy1 + 500) return; g.beginPath(); poly(b.pts, 0.1); g.fill(); });
        g.fillStyle = dark && !sat ? '#27422a' : pal.park; W.parks.forEach(b => { g.beginPath(); poly(b.pts, 0.04); g.fill(); });
        if (S > 0.3) { g.fillStyle = sat ? '#6d7566' : dark ? '#3a3935' : '#dcd7cb'; W.blocks.forEach(b => { const r = U.rng(Math.floor(b.cx * 7 + b.cy)); for (let k = 0; k < 3 + b.h % 3; k++) { const bx = b.cx + (r() - .5) * 260, by = b.cy + (r() - .5) * 260, bw = 50 + r() * 60; g.fillRect(sx(bx), sy(by), bw * S, bw * S * .8); } }); }
        g.lineCap = g.lineJoin = 'round'; g.strokeStyle = dark && !sat ? '#2a4a63' : pal.wat; g.lineWidth = W.riverW * S; g.beginPath(); W.river.forEach((p, i) => i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1]))); g.stroke();
        [[true, 0], [false, 1]].forEach(([casing]) => { [1, 2].forEach(cls => { const wd = (cls === 2 ? 30 : 17) * S;
          if (!casing && st.layer === 'traffic') { [[0, '#34c759'], [0.5, '#ff9500'], [0.8, '#ff3b30']].forEach(([thr, col], ti, arr) => { g.strokeStyle = col; g.lineWidth = Math.max(1.6, wd - 2); g.beginPath(); W.edges.forEach(e => { if (e.cls !== cls || e.jam < thr || (arr[ti + 1] && e.jam >= arr[ti + 1][0])) return; const a = W.nodes[e.a], b = W.nodes[e.b]; g.moveTo(sx(a.x), sy(a.y)); g.lineTo(sx(b.x), sy(b.y)); }); g.stroke(); }); return; }
          g.strokeStyle = casing ? pal.cas : (cls === 2 ? pal.arr : pal.road); g.lineWidth = Math.max(casing ? 2.4 : 1.4, wd + (casing ? 3 : -1)); g.beginPath();
          W.edges.forEach(e => { if (e.cls !== cls) return; const a = W.nodes[e.a], b = W.nodes[e.b]; if ((a.x < vx0 && b.x < vx0) || (a.x > vx1 && b.x > vx1) || (a.y < vy0 && b.y < vy0) || (a.y > vy1 && b.y > vy1)) return; g.moveTo(sx(a.x), sy(a.y)); g.lineTo(sx(b.x), sy(b.y)); }); g.stroke(); }); });
        if (S > 0.28) { g.font = '600 ' + (S > 0.6 ? 12 : 10) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const seen = {};
          W.edges.forEach(e => { if (e.cls < 2 && S < 0.65) return; const a = W.nodes[e.a], b = W.nodes[e.b], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (mx < vx0 || mx > vx1 || my < vy0 || my > vy1 || seen[e.name + Math.round(mx / 900) + Math.round(my / 900)]) return; seen[e.name + Math.round(mx / 900) + Math.round(my / 900)] = 1;
            let ang = Math.atan2(b.y - a.y, b.x - a.x); if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI; g.save(); g.translate(sx(mx), sy(my)); g.rotate(ang); g.fillStyle = sat ? '#fff' : dark ? '#bbb' : '#6b6b6b'; g.fillText(e.name, 0, 0); g.restore(); }); }
        if (st.route) { const pts = st.route.pts; g.lineWidth = 11; g.strokeStyle = '#fff'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1]))); g.stroke(); g.lineWidth = 7; g.strokeStyle = st.mode === 'drive' ? '#2f7cf6' : '#2f7cf6'; if (st.mode !== 'drive') g.setLineDash([1, 12]); g.stroke(); g.setLineDash([]); }
        const hot = st.poi ? [st.poi] : st.v === 'results' ? st.res : S > 0.16 ? W.pois : [];
        hot.forEach(p => { const x = sx(p.x), y = sy(p.y); if (x < -30 || x > w + 30 || y < -30 || y > h + 30) return; const on = st.poi === p;
          g.fillStyle = CATC[p.cat] || '#ff3b30'; g.beginPath(); g.arc(x, y, on ? 14 : 10, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
          g.fillStyle = '#fff'; g.font = '700 ' + (on ? 14 : 11) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.cat[0], x, y + 1);
          if (S > 0.2 || on) { g.font = '600 12px sans-serif'; g.textAlign = 'left'; g.lineWidth = 3.5; g.strokeStyle = sat ? 'rgba(0,0,0,.7)' : 'rgba(255,255,255,.9)'; g.strokeText(p.name, x + 16, y); g.fillStyle = sat ? '#fff' : '#333'; g.fillText(p.name, x + 16, y); } });
        const ux = sx(st.nav ? st.nav.x : W.home.x), uy = sy(st.nav ? st.nav.y : W.home.y);
        g.fillStyle = 'rgba(0,122,255,.2)'; g.beginPath(); g.arc(ux, uy, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ux, uy, 9, 0, 7); g.fill(); g.fillStyle = '#007aff'; g.beginPath(); g.arc(ux, uy, 6.5, 0, 7); g.fill();
        if (st.route) { const e = st.route.pts[st.route.pts.length - 1]; g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(sx(e[0]), sy(e[1]), 9, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
      }
      /* ---------- 手势 ---------- */
      const ptrs = new Map(); let moved = 0, pd0 = 0;
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = 0; pd0 = ptrs.size === 2 ? Math.hypot(...[...ptrs.values()].reduce((a, p) => [a[0] - p.x, a[1] - p.y], [0, 0]).map((v, i, a) => a[i])) : 0; });
      cv.addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId); if (!p) return;
        if (ptrs.size === 1) { cx -= (e.offsetX - p.x) / S; cy -= (e.offsetY - p.y) / S; moved += Math.abs(e.offsetX - p.x) + Math.abs(e.offsetY - p.y); }
        else if (ptrs.size === 2) { const o = [...ptrs.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.offsetX - o.x, e.offsetY - o.y); zoomAt((e.offsetX + o.x) / 2, (e.offsetY + o.y) / 2, d1 / d0); moved += 10; }
        p.x = e.offsetX; p.y = e.offsetY; req(); });
      cv.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (moved < 5 && !ptrs.size) tap(e.offsetX, e.offsetY); });
      cv.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
      cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); req(); }, { passive: false });
      cv.addEventListener('dblclick', e => { zoomAt(e.offsetX, e.offsetY, 1.8); req(); });
      function zoomAt(px, py, k) { const ns = U.clamp(S * k, 0.07, 2.2), wx0 = wx(px), wy0 = wy(py); S = ns; cx = wx0 - (px - w / 2) / S; cy = wy0 - (py - h / 2) / S; }
      function zoomBy(k) { zoomAt(w / 2, h / 2, k); animTo(); }
      function animTo() { req(); }
      function tap(x, y) { const wxp = wx(x), wyp = wy(y); let best = null, bd = 28 / S; (st.v === 'results' ? st.res : W.pois).forEach(p => { const d = Math.hypot(p.x - wxp, p.y - wyp); if (d < bd) { bd = d; best = p; } }); if (best) showPlace(best); }
      function flyTo(x, y, s) { const x0 = cx, y0 = cy, s0 = S; NS.tween({ from: 0, to: 1, duration: 450, ease: 'inout', onUpdate: p => { cx = x0 + (x - x0) * p; cy = y0 + (y - y0) * p; if (s) S = s0 + (s - s0) * p; draw(); } }); }
      /* ---------- 卡片 ---------- */
      const poiRow = p => '<div class="mp-pr" data-id="' + p.id + '"><i style="background:' + CATC[p.cat] + '">' + sf(CATI[p.cat] || 'location-fill', 18, '#fff') + '</i><div><b>' + esc(p.name) + '</b><small>' + esc(p.cat) + ' · ' + fd(Math.hypot(p.x - W.home.x, p.y - W.home.y)) + '</small></div></div>';
      function paint() {
        xb.hidden = !inp.value; card.classList.toggle('big', st.v !== 'home');
        if (st.v === 'home') {
          const fl = favs.map(id => W.pois.find(p => p.id === id)).filter(Boolean);
          cb.innerHTML = '<div class="mp-cats">' + W.cats.map(c => '<button data-cat="' + c + '"><i style="background:' + CATC[c] + '">' + sf(CATI[c], 22, '#fff') + '</i>' + c + '</button>').join('') + '</div>' +
            (fl.length ? '<h3>收藏</h3><div class="mp-list">' + fl.map(poiRow).join('') + '</div>' : '') +
            (recents.length ? '<h3>最近 <a class="mp-clr">清除</a></h3><div class="mp-list">' + recents.map(r => '<div class="mp-pr rc" data-q="' + esc(r) + '"><i class="g">' + sf('clock-fill', 16, '#fff') + '</i><div><b>' + esc(r) + '</b></div></div>').join('') + '</div>' : '') +
            '<h3>附近</h3><div class="mp-list">' + W.pois.slice().sort((a, b) => Math.hypot(a.x - W.home.x, a.y - W.home.y) - Math.hypot(b.x - W.home.x, b.y - W.home.y)).slice(0, 5).map(poiRow).join('') + '</div>';
        } else if (st.v === 'results') {
          cb.innerHTML = st.res.length ? '<div class="mp-list">' + st.res.map(poiRow).join('') + '</div>' : '<div class="mp-none">' + sf('magnifyingglass', 44, 'var(--ipados-label3)') + '<b>无结果</b><p>请检查拼写或尝试其他关键词。</p></div>';
        } else if (st.v === 'place') {
          const p = st.poi, fv = favs.indexOf(p.id) >= 0;
          cb.innerHTML = '<div class="mp-pl"><button class="mp-close" data-a="close">' + sf('xmark-circle-fill', 26, 'var(--ipados-label3)') + '</button><h2>' + esc(p.name) + '</h2><small>' + esc(p.cat) + ' · ' + fd(Math.hypot(p.x - W.home.x, p.y - W.home.y)) + '</small>' +
            '<div class="mp-bt"><button class="pri" data-a="route">' + sf('arrow-up-right', 20, '#fff') + '<span>路线</span></button><button data-a="fav">' + sf('star-fill', 20, fv ? '#ff9500' : 'var(--ipados-tint)') + '<span>' + (fv ? '已收藏' : '收藏') + '</span></button><button data-a="share">' + sf('share', 20) + '<span>分享</span></button><button data-a="call">' + sf('phone-fill', 20) + '<span>致电</span></button></div>' +
            '<div class="mp-info"><div><small>地址</small><span>澄湾市 ' + esc(p.addr) + '</span></div><div><small>营业时间</small><span>' + p.hours + '</span></div><div><small>电话</small><span>' + p.phone + '</span></div></div></div>';
        } else if (st.v === 'route') {
          const r = st.route, p = st.poi;
          cb.innerHTML = '<div class="mp-rt"><div class="mp-rh"><button class="mp-close" data-a="close">' + sf('xmark-circle-fill', 26, 'var(--ipados-label3)') + '</button><div class="mp-seg">' + [['drive', '驾车'], ['walk', '步行'], ['bike', '骑行']].map(m => '<button data-mode="' + m[0] + '" class="' + (st.mode === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') + '</div></div>' +
            '<div class="mp-ft"><span>' + sf('location-fill', 14, '#007aff') + ' 我的位置</span><span>' + sf('location-fill', 14, '#ff3b30') + ' ' + esc(p.name) + '</span></div>' +
            (r ? '<div class="mp-sum"><b>' + ftm(r.time) + '</b><small>' + fd(r.dist) + (st.mode === 'drive' ? ' · 路况良好' : '') + '</small><button class="mp-go" data-a="go">开始</button></div><div class="mp-steps">' + r.steps.map(s => '<div class="mp-st"><span style="display:flex;transform:rotate(' + (s.rot || 0) + 'deg)">' + sf(s.icon, 20, 'var(--ipados-tint)') + '</span><div>' + esc(s.text) + (s.dist ? '<small>' + fd(s.dist) + '</small>' : '') + '</div></div>').join('') + '</div>' : '<div class="mp-none"><b>无法规划路线</b></div>') + '</div>';
        }
      }
      function showPlace(p) { st.poi = p; st.v = 'place'; st.route = null; paint(); flyTo(p.x + (root.classList.contains('mp-narrow') ? 0 : -w * 0.12 / S), p.y + (root.classList.contains('mp-narrow') ? h * .15 / S : 0), Math.max(S, 0.4)); }
      function doSearch(q) { st.q = q; st.res = W.search(q); st.v = 'results'; st.poi = null; st.route = null; if (q && recents[0] !== q) { recents = [q].concat(recents.filter(x => x !== q)).slice(0, 5); api.store.set('recents', recents); } paint(); req(); if (st.res.length) fitPts(st.res.map(p => [p.x, p.y])); }
      function fitPts(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const lo = root.classList.contains('mp-narrow') ? 0 : 380; const s = U.clamp(Math.min((w - lo - 80) / Math.max(200, x1 - x0), (h - 120) / Math.max(200, y1 - y0)), 0.1, 0.8); flyTo((x0 + x1) / 2 - lo / 2 / s, (y0 + y1) / 2, s); }
      function plan() { const p = st.poi; st.route = W.route(W.homeNode, p.node, st.mode === 'bike' ? 'bike' : st.mode); st.v = 'route'; paint(); req(); if (st.route) fitPts(st.route.pts); }
      inp.addEventListener('input', () => { if (inp.value.trim()) { st.v = 'results'; st.res = W.search(inp.value); st.poi = null; st.route = null; paint(); req(); } else { st.v = 'home'; st.poi = st.route = null; paint(); req(); } });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) doSearch(inp.value.trim()); });
      xb.addEventListener('click', () => { inp.value = ''; st.v = 'home'; st.poi = st.route = null; paint(); req(); });
      U.on(cb, 'click', '.mp-pr[data-id]', (e, r) => showPlace(W.pois.find(p => p.id === r.getAttribute('data-id'))));
      U.on(cb, 'click', '.mp-pr.rc', (e, r) => { inp.value = r.getAttribute('data-q'); doSearch(inp.value); });
      U.on(cb, 'click', '[data-cat]', (e, b) => { inp.value = b.getAttribute('data-cat'); doSearch(inp.value); });
      U.on(cb, 'click', '.mp-clr', () => { recents = []; api.store.set('recents', recents); paint(); });
      U.on(cb, 'click', '[data-mode]', (e, b) => { st.mode = b.getAttribute('data-mode'); plan(); });
      U.on(cb, 'click', '[data-a]', (e, b) => { const a = b.getAttribute('data-a'), p = st.poi;
        if (a === 'close') { if (st.nav) stopNav(); st.v = inp.value.trim() ? 'results' : 'home'; st.poi = st.route = null; if (st.v === 'results') st.res = W.search(inp.value); paint(); req(); }
        else if (a === 'route') plan();
        else if (a === 'fav') { const i = favs.indexOf(p.id); if (i >= 0) favs.splice(i, 1); else favs.push(p.id); api.store.set('favs', favs); api.toast(i >= 0 ? '已取消收藏' : '已添加到收藏', { icon: 'star-fill' }); paint(); }
        else if (a === 'share') { try { navigator.clipboard.writeText(p.name + ' · 澄湾市' + p.addr); } catch (x) {} api.toast('位置已拷贝'); }
        else if (a === 'call') api.alert({ title: '致电 ' + p.name, message: p.phone, buttons: [{ text: '取消', style: 'cancel' }, { text: '呼叫', onTap() { api.toast('正在呼叫…'); } }] });
        else if (a === 'go') startNav(); });
      /* ---------- 模拟导航 ---------- */
      let navT = 0;
      function startNav() {
        const r = st.route; if (!r) return; let k = 0, f = 0; const pts = r.pts; st.nav = { x: pts[0][0], y: pts[0][1] };
        const speed = r.mode === 'drive' ? 260 : 80; root.classList.add('navi');
        navT = setInterval(() => { let rem = speed * 0.1; while (rem > 0 && k < pts.length - 1) { const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), left = L * (1 - f); if (rem >= left) { rem -= left; k++; f = 0; } else { f += rem / L; rem = 0; } }
          if (k >= pts.length - 1) { st.nav = null; stopNav(); api.toast('已到达目的地', { icon: 'checkmark-circle-fill' }); return; }
          const a = pts[k], b = pts[k + 1]; st.nav = { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f }; cx = st.nav.x; cy = st.nav.y; S = 0.5;
          const si = Math.min(r.steps.length - 1, Math.floor(k / Math.max(1, pts.length - 1) * (r.steps.length - 1)));
          nbEl.innerHTML = '<div class="mp-nbi">' + sf(r.steps[si].icon, 30, '#fff') + '<div><b>' + esc(r.steps[si].text) + '</b><small>剩余 ' + ftm(r.time * (1 - k / (pts.length - 1))) + '</small></div><button class="mp-end">结束</button></div>'; draw(); }, 100);
        api.cleanup(() => clearInterval(navT));
      }
      function stopNav() { clearInterval(navT); st.nav = null; root.classList.remove('navi'); nbEl.innerHTML = ''; req(); }
      U.on(nbEl, 'click', '.mp-end', stopNav);
      U.on(root, 'click', '.mp-ctl button', (e, b) => { const c = b.getAttribute('data-c');
        if (c === 'in') zoomBy(1.6); else if (c === 'out') zoomBy(1 / 1.6); else if (c === 'loc') flyTo(W.home.x, W.home.y, 0.45);
        else api.menu(b, [['std', '标准'], ['traffic', '交通'], ['sat', '卫星']].map(l => ({ title: l[1], checked: st.layer === l[0], onTap() { st.layer = l[0]; req(); } }))); });
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(size); ro.observe(root); api.cleanup(() => ro.disconnect()); }
      dark = api.isDark(); api.on('theme', d => { dark = d; card.classList.toggle('dk', d); req(); });
      size(); paint();
      return { onShow(p) { dark = api.isDark(); size(); if (p && p.q) { inp.value = p.q; doSearch(p.q); } } };
    }
  });
})();
