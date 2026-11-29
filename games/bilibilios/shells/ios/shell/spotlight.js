/* ===========================================================
   iOS · shell/spotlight.js —— 聚焦搜索：主屏幕中间下拉（跟手）或点"搜索"胶囊
   搜索 App、设置项、通讯录、备忘录，"在网页上搜索"跳 Safari
   sys.spotlight = { open(), close(), isOpen }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.spotlight = function (sys) {
    const { G } = sys;
    const el = U.h('<div class="ios-spot"><div class="sp-bg"></div><div class="sp-panel">' +
      '<div class="sp-bar"><label class="sp-field">' + NS.sf('magnifyingglass', { size: 17, weight: 2.2 }) + '<input type="search" placeholder="搜索" enterkeyhint="search" autocomplete="off"><button class="sp-clear">' + NS.sf('xmark-circle-fill', { size: 17, knock: '#555' }) + '</button></label><button class="sp-cancel">取消</button></div>' +
      '<div class="sp-body ios-scroll"><div class="sp-in"></div></div></div></div>');
    sys.home.el.appendChild(el);
    const input = U.q('input', el), body = U.q('.sp-in', el), bg = U.q('.sp-bg', el), panel = U.q('.sp-panel', el);
    let p = 0, anim = null, isOpen = false;

    function setP(v) {
      p = v;
      const q = U.clamp(v, 0, 1);
      el.style.visibility = q > 0.001 ? 'visible' : 'hidden';
      bg.style.opacity = String(q);
      panel.style.opacity = String(U.clamp(q * 1.5 - 0.3, 0, 1));
      panel.style.transform = 'translate3d(0,' + ((1 - q) * -40) + 'px,0)';
      const grid = sys.home.track;
      grid.style.opacity = String(1 - q * 0.9);
      grid.style.filter = q > 0.01 ? 'blur(' + (q * 8).toFixed(1) + 'px)' : '';
      const dock = U.q('.hs-dock', sys.home.el), sr = U.q('.hs-search', sys.home.el);
      dock.style.opacity = sr.style.opacity = String(1 - q);
    }
    setP(0);
    function animateTo(t, v0) {
      if (anim) anim.stop();
      return (anim = NS.spring({ from: p, to: t, velocity: v0 || 0, response: 0.4, damping: 1, onUpdate: setP })).promise;
    }
    function open(v0) {
      isOpen = true; el.classList.add('on'); paint('');
      animateTo(1, v0);
      setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 120);
    }
    function close(v0) {
      isOpen = false; el.classList.remove('on');
      input.blur(); input.value = ''; el.classList.remove('has-text');
      return animateTo(0, v0);
    }

    /* ---------- 结果 ---------- */
    function appBtn(a) { return '<button class="sp-app" data-app="' + a.id + '">' + NS.iconHTML(a.icon || a.id, sys.metrics.icon) + '<span>' + U.esc(a.short || a.name) + '</span></button>'; }
    function section(title, html, more) { return '<div class="sp-sec"><div class="sp-sec-h"><b>' + title + '</b>' + (more ? '<span>' + more + '</span>' : '') + '</div>' + html + '</div>'; }
    function row(icon, title, sub, attrs) { return '<button class="sp-row" ' + attrs + '><span class="sp-row-ic">' + icon + '</span><span class="sp-row-t"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + NS.sf('chevron-right', { size: 13, weight: 3 }) + '</button>'; }
    function hl(text, q) { const i = text.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return U.esc(text); return U.esc(text.slice(0, i)) + '<em>' + U.esc(text.slice(i, i + q.length)) + '</em>' + U.esc(text.slice(i + q.length)); }
    function paint(q) {
      el.classList.toggle('has-text', !!q);
      if (!q) {
        const rec = (sys.apps.order || []).concat(['camera', 'messages', 'settings', 'photos', 'safari', 'music', 'notes', 'maps']).filter((x, i, a) => NS.app(x) && a.indexOf(x) === i).slice(0, 8);
        body.innerHTML = section('Siri 建议', '<div class="sp-apps">' + rec.map(id => appBtn(NS.app(id))).join('') + '</div>') +
          section('Siri 建议', '<div class="sp-card">' + row('<span class="sp-bub" style="background:#34c759">' + NS.sf('message-fill', { size: 16, color: '#fff' }) + '</span>', '给妈妈发信息', '信息', 'data-app="messages" data-params=\'{"chat":"mom"}\'') +
            row('<span class="sp-bub" style="background:#ff9500">' + NS.sf('alarm-fill', { size: 16, color: '#fff', knock: '#ff9500' }) + '</span>', '新建闹钟', '时钟', 'data-app="clock" data-params=\'{"tab":"alarm"}\'') +
            row('<span class="sp-bub" style="background:#007aff">' + NS.sf('location-fill', { size: 15, color: '#fff' }) + '</span>', '导航回家', '地图', 'data-app="maps"') + '</div>');
        return;
      }
      const ql = q.toLowerCase();
      const apps = NS.apps.filter(a => a.name.toLowerCase().includes(ql) || a.id.includes(ql) || (a.short || '').toLowerCase().includes(ql) || (a.keywords || '').toLowerCase().includes(ql)).slice(0, 8);
      let html = '';
      if (apps.length) html += '<div class="sp-top">' + section('最佳搜索结果', '<div class="sp-apps">' + apps.map(appBtn).join('') + '</div>') + '</div>';
      const sets = (NS.settingsIndex || []).filter(s => s[0].toLowerCase().includes(ql)).slice(0, 4);
      if (sets.length) html += section('设置', '<div class="sp-card">' + sets.map(s => row(NS.iconHTML('settings', 30), hl(s[0], q), '设置', 'data-app="settings" data-params=\'' + JSON.stringify({ page: s[1] === 'root' ? null : s[1] }).replace(/'/g, '&#39;') + '\'')).join('') + '</div>');
      const people = (NS.contactsData || []).filter(c => (c.name || '').includes(q)).slice(0, 3);
      if (people.length) html += section('通讯录', '<div class="sp-card">' + people.map(c => row(NS.avatarHTML(c.name, 30), hl(c.name, q), c.phone || '', 'data-app="contacts" data-params=\'' + JSON.stringify({ contact: c.id || c.name }).replace(/'/g, '&#39;') + '\'')).join('') + '</div>');
      let notes = [];
      try { if (sys.fs) notes = sys.fs.list('/var/mobile/Library/Notes').filter(n => !n.isDir).map(n => ({ n, t: sys.fs.read(n.path) })).filter(x => x.t.toLowerCase().includes(ql)).slice(0, 3); } catch (e) {}
      if (notes.length) html += section('备忘录', '<div class="sp-card">' + notes.map(x => row(NS.iconHTML('notes', 30), hl(x.t.split('\n')[0].slice(0, 30), q), U.esc(x.t.split('\n').slice(1).join(' ').slice(0, 40)), 'data-app="notes" data-params=\'' + JSON.stringify({ path: x.n.path }).replace(/'/g, '&#39;') + '\'')).join('') + '</div>');
      html += section('网页', '<div class="sp-card">' + row('<span class="sp-bub" style="background:#8e8e93">' + NS.sf('magnifyingglass', { size: 15, color: '#fff', weight: 2.4 }) + '</span>', '在网页上搜索"' + U.esc(q) + '"', 'Safari 浏览器', 'data-app="safari" data-params=\'' + JSON.stringify({ q }).replace(/'/g, '&#39;') + '\'') +
        row('<span class="sp-bub" style="background:#007aff">' + NS.sf('globe', { size: 16, color: '#fff' }) + '</span>', U.esc(q), '搜索建议', 'data-app="safari" data-params=\'' + JSON.stringify({ q }).replace(/'/g, '&#39;') + '\'') + '</div>');
      body.innerHTML = html;
    }
    input.addEventListener('input', () => paint(input.value.trim()));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = U.q('.sp-app, .sp-row', body); if (f) f.click(); } if (e.key === 'Escape') close(); });
    U.q('.sp-clear', el).addEventListener('click', e => { e.preventDefault(); input.value = ''; paint(''); input.focus(); });
    U.q('.sp-cancel', el).addEventListener('click', () => close());
    bg.addEventListener('click', () => close());
    U.on(body, 'click', '[data-app]', (e, b) => {
      const id = b.getAttribute('data-app');
      let params = null; try { params = JSON.parse(b.getAttribute('data-params') || 'null'); } catch (err) {}
      const ic = U.q('.ios-icon', b);
      close(); sys.openApp(id, { fromEl: ic && b.classList.contains('sp-app') ? ic : null, params });
    });

    /* ---------- 主屏幕下拉手势 ---------- */
    G.pan(sys.home.el, {
      axis: 'y', dir: 'down',
      filter: (e, pp) => sys.state.mode === 'home' && !isOpen && !sys.home.el.classList.contains('hs-editing') && pp.sy > sys.metrics.sat + 10 &&
        sys.home.page > 0 && sys.home.page < sys.home.pages.length - 1 && !e.target.closest('.hs-dock, .ios-spot'),
      start() { if (anim) anim.stop(); el.classList.add('on'); paint(''); },
      move(pp) { setP(Math.max(0, pp.dy / 160)); },
      end(pp) { if (pp.dy > 70 || pp.vy > 400) open(pp.vy / 300); else close(); }
    });
    G.pan(el, { axis: 'y', dir: 'up', filter: e => isOpen && !e.target.closest('input'), start() { if (anim) anim.stop(); input.blur(); }, move(pp) { setP(U.clamp(1 + pp.dy / 220, 0, 1)); }, end(pp) { if (pp.dy < -50 || pp.vy < -300) close(); else animateTo(1); } });

    sys.spotlight = { open, close, get isOpen() { return isOpen; } };
    const prev = sys.closeOverlays;
    sys.closeOverlays = function () { if (isOpen) close(); if (prev) prev(); };
  };
})();
