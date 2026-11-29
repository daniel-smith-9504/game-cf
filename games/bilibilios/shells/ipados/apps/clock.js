/* iPadOS · 时钟：世界时钟 / 闹钟 / 秒表 / 计时器（响铃由 shell/services.js 引擎负责） */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const CITIES = [
    ['北京', 'Asia/Shanghai', '中国'], ['上海', 'Asia/Shanghai', '中国'], ['香港', 'Asia/Hong_Kong', '中国'], ['台北', 'Asia/Taipei', '中国'],
    ['东京', 'Asia/Tokyo', '日本'], ['首尔', 'Asia/Seoul', '韩国'], ['新加坡', 'Asia/Singapore', '新加坡'], ['曼谷', 'Asia/Bangkok', '泰国'],
    ['雅加达', 'Asia/Jakarta', '印度尼西亚'], ['新德里', 'Asia/Kolkata', '印度'], ['迪拜', 'Asia/Dubai', '阿联酋'], ['德黑兰', 'Asia/Tehran', '伊朗'],
    ['莫斯科', 'Europe/Moscow', '俄罗斯'], ['伊斯坦布尔', 'Europe/Istanbul', '土耳其'], ['开罗', 'Africa/Cairo', '埃及'], ['内罗毕', 'Africa/Nairobi', '肯尼亚'],
    ['约翰内斯堡', 'Africa/Johannesburg', '南非'], ['拉各斯', 'Africa/Lagos', '尼日利亚'], ['巴黎', 'Europe/Paris', '法国'], ['柏林', 'Europe/Berlin', '德国'],
    ['罗马', 'Europe/Rome', '意大利'], ['马德里', 'Europe/Madrid', '西班牙'], ['伦敦', 'Europe/London', '英国'], ['都柏林', 'Europe/Dublin', '爱尔兰'],
    ['雷克雅未克', 'Atlantic/Reykjavik', '冰岛'], ['纽约', 'America/New_York', '美国'], ['芝加哥', 'America/Chicago', '美国'], ['丹佛', 'America/Denver', '美国'],
    ['洛杉矶', 'America/Los_Angeles', '美国'], ['安克雷奇', 'America/Anchorage', '美国'], ['檀香山', 'Pacific/Honolulu', '美国'], ['多伦多', 'America/Toronto', '加拿大'],
    ['墨西哥城', 'America/Mexico_City', '墨西哥'], ['圣保罗', 'America/Sao_Paulo', '巴西'], ['布宜诺斯艾利斯', 'America/Argentina/Buenos_Aires', '阿根廷'],
    ['悉尼', 'Australia/Sydney', '澳大利亚'], ['奥克兰', 'Pacific/Auckland', '新西兰'], ['珀斯', 'Australia/Perth', '澳大利亚']
  ];
  const DEF_CITIES = ['北京', '东京', '伦敦', '纽约', '洛杉矶', '悉尼'];
  const fmtCache = {};
  function parts(tz, t) {
    let f = fmtCache[tz];
    if (!f) {
      try { f = fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); }
      catch (e) { f = fmtCache[tz] = new Intl.DateTimeFormat('en-US', { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); }
    }
    const o = {};
    f.formatToParts(new Date(t)).forEach(p => { o[p.type] = +p.value; });
    return { y: o.year, mo: o.month, d: o.day, h: o.hour % 24, m: o.minute, s: o.second };
  }
  function offsetMin(tz, t) { const p = parts(tz, t); return Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.m, p.s) - Math.floor(t / 1000) * 1000) / 60000); }
  function relLabel(tz, t) {
    const p = parts(tz, t), l = new Date(t);
    const dd = Math.round((Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(l.getFullYear(), l.getMonth(), l.getDate())) / 864e5);
    const diff = (offsetMin(tz, t) + l.getTimezoneOffset()) / 60;
    const a = Math.abs(diff);
    const ds = diff === 0 ? '与本地相同' : (diff > 0 ? '比本地快 ' : '比本地慢 ') + (a % 1 ? a.toFixed(1) : a) + ' 小时';
    return (dd === 0 ? '今天' : dd > 0 ? '明天' : '昨天') + '，' + ds;
  }
  const gmtLabel = (tz, t) => { const o = offsetMin(tz, t), a = Math.abs(o); return 'GMT' + (o >= 0 ? '+' : '-') + Math.floor(a / 60) + (a % 60 ? ':' + U.pad(a % 60) : ''); };
  const isNight = h => h < 6 || h >= 18;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const wdText = r => !r || !r.length ? '永不' : r.length === 7 ? '每天' : (r.length === 2 && r.indexOf(0) >= 0 && r.indexOf(6) >= 0) ? '周末' : r.slice().sort().join() === '1,2,3,4,5' ? '工作日' : r.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => '周' + WD[d]).join(' ');

  /* 模拟时钟面 SVG */
  function face(size, p, dark) {
    const c = size / 2, hAng = ((p.h % 12) + p.m / 60) * 30, mAng = (p.m + p.s / 60) * 6, sAng = p.s * 6;
    let ticks = '', nums = '';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0, a = i * 6 * Math.PI / 180, r1 = c - 2, r2 = c - (big ? 8 : 5);
      ticks += '<line x1="' + (c + Math.sin(a) * r1).toFixed(1) + '" y1="' + (c - Math.cos(a) * r1).toFixed(1) + '" x2="' + (c + Math.sin(a) * r2).toFixed(1) + '" y2="' + (c - Math.cos(a) * r2).toFixed(1) + '" stroke="' + (big ? 'currentColor' : 'rgba(128,128,128,.6)') + '" stroke-width="' + (big ? 1.6 : 0.8) + '"/>';
    }
    for (let i = 1; i <= 12; i++) {
      const a = i * 30 * Math.PI / 180, r = c - 17;
      nums += '<text x="' + (c + Math.sin(a) * r).toFixed(1) + '" y="' + (c - Math.cos(a) * r + size * 0.04).toFixed(1) + '" text-anchor="middle" font-size="' + (size * 0.115).toFixed(1) + '" font-weight="500" fill="currentColor">' + i + '</text>';
    }
    const hand = (ang, len, w, col, tail) => '<line x1="' + c + '" y1="' + (c + (tail || 0)) + '" x2="' + c + '" y2="' + (c - len) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" transform="rotate(' + ang.toFixed(1) + ' ' + c + ' ' + c + ')"/>';
    return '<svg class="ck-face" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + c + '" cy="' + c + '" r="' + (c - 1) + '" fill="' + (dark ? '#1c1c1e' : '#fff') + '" stroke="rgba(128,128,128,.35)"/>' + ticks + nums +
      hand(hAng, c * 0.5, 3.4, 'currentColor') + hand(mAng, c * 0.74, 2.4, 'currentColor') + hand(sAng, c * 0.82, 1.2, '#ff9f0a', 14) + '<circle cx="' + c + '" cy="' + c + '" r="3" fill="#ff9f0a"/></svg>';
  }
  NS.clockTabs = NS.clockTabs || {};

  NS.defineApp({
    id: 'clock', name: '时钟', category: '实用工具', statusBar: 'auto', bg: '#000',
    render(view, api) {
      const sys = api.sys, ui = api.ui;
      view.innerHTML = '<div class="ck-root"></div>';
      const root = U.q('.ck-root', view);
      const tick = [];
      const mod = { api, sys, ui, U, NS, tick, parts, offsetMin, relLabel, gmtLabel, isNight, face, CITIES, DEF_CITIES, wdText, WD };
      const tabs = ui.tabs(root, [
        { id: 'world', title: '世界时钟', icon: 'globe', render: el => NS.clockTabs.world(el, mod) },
        { id: 'alarm', title: '闹钟', icon: 'alarm-fill', render: el => NS.clockTabs.alarm(el, mod) },
        { id: 'sw', title: '秒表', icon: 'stopwatch', render: el => NS.clockTabs.stopwatch(el, mod) },
        { id: 'timer', title: '计时器', icon: 'timer-fill', render: el => NS.clockTabs.timer(el, mod) }
      ], { persist: true });
      mod.tabs = tabs;
      api.interval(() => { if (api.isActive()) tick.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }, 1000);
      return {
        onShow(p) { if (p && p.tab) tabs.select(p.tab); tick.forEach(f => f()); if (mod.onShow) mod.onShow(); },
        onTheme() { tick.forEach(f => f()); }
      };
    }
  });
})();

/* ---------- 世界时钟 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  NS.clockTabs.world = function (el, m) {
    const { api, U, ui, tick, parts, relLabel, gmtLabel, isNight, face, CITIES } = m;
    let names = api.store.get('cities', null) || m.DEF_CITIES.slice();
    let editing = false;
    el.innerHTML = '<div class="ck-head"><button class="ck-hb ck-edit"></button><b class="ck-title">世界时钟</b><button class="ck-hb ck-add">' + NS.sf('plus', { size: 26, weight: 2 }) + '</button></div><div class="ck-scroll"><div class="ck-local"></div><div class="ck-wlist"></div></div>';
    const list = U.q('.ck-wlist', el), local = U.q('.ck-local', el), editBtn = U.q('.ck-edit', el);
    const save = () => api.store.set('cities', names);
    const find = n => CITIES.find(c => c[0] === n);
    function paint() {
      const t = Date.now(), dark = api.isDark();
      editBtn.textContent = editing ? '完成' : '编辑';
      editBtn.style.visibility = names.length ? '' : 'hidden';
      const lp = parts(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', t);
      local.innerHTML = '<div class="ck-lface">' + face(150, lp, dark) + '</div><div class="ck-ltxt"><div class="ck-lbig">' + U.pad(lp.h) + ':' + U.pad(lp.m) + '<small>:' + U.pad(lp.s) + '</small></div><div class="ck-lsub">本地时间 · ' + lp.mo + '月' + lp.d + '日</div></div>';
      if (!names.length) { list.innerHTML = '<div class="ck-empty">无世界时钟<br><small>点右上角 + 添加城市</small></div>'; return; }
      list.innerHTML = names.map((n, i) => {
        const c = find(n); if (!c) return '';
        const p = parts(c[1], t), night = isNight(p.h);
        return '<div class="ck-wrow' + (editing ? ' editing' : '') + '" data-i="' + i + '">' +
          '<button class="ck-del" data-a="del">' + NS.sf('minus-circle-fill', { size: 24, color: '#ff3b30' }) + '</button>' +
          '<div class="ck-wl"><div class="ck-wrel">' + relLabel(c[1], t) + '</div><div class="ck-wname">' + n + '<span class="ck-dn">' + NS.sf(night ? 'moon-fill' : 'sun-max-fill', { size: 15, color: night ? '#8e8ecf' : '#ff9f0a' }) + '</span></div></div>' +
          '<div class="ck-wface">' + face(54, p, dark) + '</div>' +
          '<div class="ck-wtime">' + U.pad(p.h) + ':' + U.pad(p.m) + '<small>' + gmtLabel(c[1], t) + '</small></div>' +
          '<div class="ck-mv"><button data-a="up"' + (i === 0 ? ' disabled' : '') + '>' + NS.sf('chevron-up', { size: 18, weight: 2.4 }) + '</button><button data-a="dn"' + (i === names.length - 1 ? ' disabled' : '') + '>' + NS.sf('chevron-down', { size: 18, weight: 2.4 }) + '</button></div></div>';
      }).join('');
    }
    // 只刷新时间文字与指针时避免打断点击：简单起见整表重绘（行数很少）
    tick.push(() => { if (m.tabs.selected === 'world') paint(); });
    paint();
    editBtn.addEventListener('click', () => { editing = !editing; paint(); });
    U.on(list, 'click', '[data-a]', (e, b) => {
      const i = +b.closest('.ck-wrow').getAttribute('data-i'), a = b.getAttribute('data-a');
      if (a === 'del') names.splice(i, 1);
      else if (a === 'up' && i > 0) { const x = names[i]; names[i] = names[i - 1]; names[i - 1] = x; }
      else if (a === 'dn' && i < names.length - 1) { const x = names[i]; names[i] = names[i + 1]; names[i + 1] = x; }
      if (!names.length) editing = false;
      save(); paint();
    });
    U.on(list, 'click', '.ck-wrow', (e, r) => { if (editing || e.target.closest('[data-a]')) return; const c = find(names[+r.getAttribute('data-i')]); if (c) api.toast(c[0] + '，' + c[2] + ' · ' + gmtLabel(c[1], Date.now()), { icon: 'globe' }); });
    U.q('.ck-add', el).addEventListener('click', () => {
      ui.sheet({
        title: '选取城市', width: 480, grouped: true,
        left: [{ text: '取消' }],
        render(host, sh) {
          host.innerHTML = '<div class="ck-search"><input type="search" placeholder="搜索城市或国家"></div><div class="ck-clist"></div>';
          const inp = U.q('input', host), cl = U.q('.ck-clist', host);
          const draw = () => {
            const q = inp.value.trim(), t = Date.now();
            const rows = CITIES.filter(c => !q || c[0].indexOf(q) >= 0 || c[2].indexOf(q) >= 0 || c[1].toLowerCase().indexOf(q.toLowerCase()) >= 0);
            cl.innerHTML = rows.length ? rows.map(c => {
              const has = names.indexOf(c[0]) >= 0;
              return '<button class="ck-crow' + (has ? ' has' : '') + '" data-n="' + c[0] + '"><span>' + c[0] + '<small>' + c[2] + '</small></span><i>' + (has ? '已添加' : gmtLabel(c[1], t)) + '</i></button>';
            }).join('') : '<div class="ck-empty">没有匹配的城市</div>';
          };
          inp.addEventListener('input', draw); draw();
          U.on(cl, 'click', '.ck-crow', (e, b) => {
            const n = b.getAttribute('data-n');
            if (names.indexOf(n) >= 0) { api.toast('“' + n + '”已在列表中'); return; }
            names.push(n); save(); paint(); sh.close();
          });
        }
      });
    });
  };
})();

/* ---------- 滚轮选择器 + 闹钟 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const IH = 40;
  /* 自绘 iOS 滚轮：cols=[{n,value,fmt,label}] → { el, get(): [..], set(i,v) } */
  NS.clockWheel = function (cols, onChange) {
    const el = U.h('<div class="ck-wheel"><div class="wh-hl"></div></div>');
    const scs = [];
    cols.forEach((c, ci) => {
      const col = U.h('<div class="wh-col"><div class="wh-sc"></div></div>'), sc = U.q('.wh-sc', col);
      let h = '<div class="wh-pad"></div>';
      for (let i = 0; i < c.n; i++) h += '<div class="wh-it" data-i="' + i + '">' + (c.fmt ? c.fmt(i) : i) + '</div>';
      h += '<div class="wh-pad"></div>';
      sc.innerHTML = h;
      if (c.label) col.appendChild(U.h('<span class="wh-lb">' + c.label + '</span>'));
      el.appendChild(col); scs.push(sc);
      let timer = 0, cur = c.value || 0, drag = null;
      const idx = () => U.clamp(Math.round(sc.scrollTop / IH), 0, c.n - 1);
      const mark = () => { const k = idx(); U.qa('.wh-it', sc).forEach((n, i) => { const d = Math.abs(i - sc.scrollTop / IH); n.style.opacity = d < 0.5 ? 1 : d < 1.5 ? 0.45 : 0.22; n.style.transform = 'scale(' + (d < 0.5 ? 1 : 0.88) + ')'; }); return k; };
      sc.addEventListener('scroll', () => { mark(); clearTimeout(timer); timer = setTimeout(() => { const k = idx(); if (k !== cur) { cur = k; NS.haptic(4); onChange && onChange(scs.map(s => s._v())); } }, 90); });
      sc._v = () => idx();
      sc._set = v => { cur = v; sc.scrollTop = v * IH; mark(); };
      sc.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; drag = { y: e.clientY, t: sc.scrollTop }; sc.style.scrollSnapType = 'none'; sc.setPointerCapture(e.pointerId); });
      sc.addEventListener('pointermove', e => { if (drag) sc.scrollTop = drag.t - (e.clientY - drag.y); });
      const end = () => { if (!drag) return; drag = null; sc.style.scrollSnapType = ''; sc.scrollTo({ top: idx() * IH, behavior: 'smooth' }); };
      sc.addEventListener('pointerup', end); sc.addEventListener('pointercancel', end);
      U.on(sc, 'click', '.wh-it', (e, n) => sc.scrollTo({ top: +n.getAttribute('data-i') * IH, behavior: 'smooth' }));
      requestAnimationFrame(() => sc._set(c.value || 0));
    });
    return { el, get: () => scs.map(s => s._v()), set(i, v) { scs[i]._set(v); } };
  };

  NS.clockTabs.alarm = function (el, m) {
    const { api, sys, U, ui, tick, wdText, WD } = m;
    const seed = () => [{ id: 'a' + Date.now(), h: 7, m: 0, label: '起床', repeat: [1, 2, 3, 4, 5], on: false, snooze: true }, { id: 'b' + Date.now(), h: 8, m: 30, label: '周末睡懒觉', repeat: [0, 6], on: false, snooze: true }];
    let arr = sys.alarms.list();
    if (!arr.length && !api.store.get('seeded', false)) { arr = seed(); sys.alarms.save(arr); api.store.set('seeded', true); }
    let editing = false;
    el.innerHTML = '<div class="ck-head"><button class="ck-hb ck-edit"></button><b class="ck-title">闹钟</b><button class="ck-hb ck-add">' + NS.sf('plus', { size: 26, weight: 2 }) + '</button></div><div class="ck-scroll"><div class="ck-next"></div><div class="ck-alist"></div></div>';
    const list = U.q('.ck-alist', el), nextEl = U.q('.ck-next', el), editBtn = U.q('.ck-edit', el);
    const save = () => sys.alarms.save(arr);
    const sorted = () => arr.slice().sort((a, b) => a.h * 60 + a.m - (b.h * 60 + b.m));
    function nextText() {
      const t = sys.alarms.next();
      if (!t) return '没有已开启的闹钟';
      const d = Math.max(0, Math.ceil((t - Date.now()) / 60000)), dd = Math.floor(d / 1440), hh = Math.floor(d % 1440 / 60), mm = d % 60;
      return '下一个闹钟将在 ' + (dd ? dd + ' 天 ' : '') + (hh ? hh + ' 小时 ' : '') + mm + ' 分钟后响铃';
    }
    function paint() {
      arr = sys.alarms.list();
      editBtn.textContent = editing ? '完成' : '编辑';
      nextEl.textContent = nextText();
      if (!arr.length) { list.innerHTML = '<div class="ck-empty">没有闹钟<br><small>点右上角 + 新建</small></div>'; editBtn.style.visibility = 'hidden'; return; }
      editBtn.style.visibility = '';
      list.innerHTML = sorted().map(a => '<div class="ck-arow-w" data-id="' + a.id + '"><button class="ck-swdel" data-a="del">删除</button><div class="ck-arow' + (a.on ? '' : ' off') + (editing ? ' editing' : '') + '">' +
        '<button class="ck-del" data-a="del">' + NS.sf('minus-circle-fill', { size: 24, color: '#ff3b30' }) + '</button>' +
        '<div class="ck-atxt" data-a="edit"><div class="ck-atime">' + U.pad(a.h) + ':' + U.pad(a.m) + '</div><div class="ck-asub">' + U.esc(a.label || '闹钟') + (a.repeat && a.repeat.length ? '，' + wdText(a.repeat) : '') + '</div></div>' +
        (editing ? '<span class="ck-chev">' + NS.sf('chevron-right', { size: 18, color: 'var(--ipados-label3)', weight: 2.4 }) + '</span>' : '<span class="ck-sw"></span>') + '</div></div>').join('');
      U.qa('.ck-sw', list).forEach(s => {
        const id = s.closest('.ck-arow-w').getAttribute('data-id'), a = arr.find(x => x.id === id);
        const t = ui.toggle(a.on, v => { a.on = v; save(); nextEl.textContent = nextText(); s.closest('.ck-arow').classList.toggle('off', !v); });
        s.appendChild(t.el);
      });
    }
    tick.push(() => { if (m.tabs.selected === 'alarm') nextEl.textContent = nextText(); });
    sys.on('alarms-changed', () => { if (!list.querySelector('.swiped')) paint(); });
    paint();
    editBtn.addEventListener('click', () => { editing = !editing; paint(); });
    U.q('.ck-add', el).addEventListener('click', () => openEditor(null));
    const del = id => { arr = arr.filter(x => x.id !== id); save(); paint(); };
    U.on(list, 'click', '[data-a]', (e, b) => {
      const id = b.closest('.ck-arow-w').getAttribute('data-id'), a = b.getAttribute('data-a');
      if (a === 'del') del(id);
      else if (a === 'edit') { if (b.closest('.swiped')) return; openEditor(arr.find(x => x.id === id)); }
    });
    // 左滑删除
    let sw = null;
    list.addEventListener('pointerdown', e => { const r = e.target.closest('.ck-arow'); if (!r || editing || e.target.closest('.pd-switch')) return; U.qa('.ck-arow.swiped', list).forEach(x => { if (x !== r) { x.classList.remove('swiped'); x.style.transform = ''; } }); sw = { r, x: e.clientX, y: e.clientY, on: r.classList.contains('swiped'), moved: false }; });
    list.addEventListener('pointermove', e => {
      if (!sw) return; const dx = e.clientX - sw.x;
      if (!sw.moved && (Math.abs(dx) < 8 || Math.abs(e.clientY - sw.y) > Math.abs(dx))) return;
      sw.moved = true; sw.r.style.transition = 'none'; sw.r.style.transform = 'translateX(' + U.clamp((sw.on ? -88 : 0) + dx, -140, 0) + 'px)';
    });
    const swEnd = e => { if (!sw) return; const r = sw.r; r.style.transition = ''; if (sw.moved) { const x = e.clientX - sw.x + (sw.on ? -88 : 0); const open = x < -50; r.classList.toggle('swiped', open); r.style.transform = open ? 'translateX(-88px)' : ''; r.addEventListener('click', ev => ev.stopPropagation(), { once: true, capture: true }); } sw = null; };
    list.addEventListener('pointerup', swEnd); list.addEventListener('pointercancel', swEnd);

    function openEditor(a) {
      const isNew = !a;
      const d = a ? JSON.parse(JSON.stringify(a)) : { id: 'al' + Date.now(), h: new Date().getHours(), m: new Date().getMinutes(), label: '闹钟', repeat: [], on: true, snooze: true };
      ui.sheet({
        title: isNew ? '添加闹钟' : '编辑闹钟', width: 460, height: 640, grouped: true,
        left: [{ text: '取消' }],
        right: [{ text: '存储', bold: true, onTap(e, el2, sh) { d.on = true; const i = arr.findIndex(x => x.id === d.id); if (i >= 0) arr[i] = d; else arr.push(d); save(); paint(); sh.close(); api.toast(nextText().replace('下一个闹钟将在', '闹钟将在'), { icon: 'alarm-fill' }); } }],
        render(host) {
          host.innerHTML = '<div class="ck-wheelbox"></div><div class="ck-form"></div>';
          const wh = NS.clockWheel([{ n: 24, value: d.h, fmt: i => U.pad(i) }, { n: 60, value: d.m, fmt: i => U.pad(i) }], v => { d.h = v[0]; d.m = v[1]; });
          U.q('.ck-wheelbox', host).appendChild(wh.el);
          const form = U.q('.ck-form', host);
          let open = false;
          const draw = () => {
            form.innerHTML = '';
            const rows = [
              { title: '重复', value: wdText(d.repeat), chevron: true, onTap() { open = !open; draw(); } },
              { title: '标签', html: '<input class="ck-lbl" value="' + U.esc(d.label || '') + '" placeholder="闹钟">' },
              { title: '稍后提醒', toggle: { on: d.snooze !== false, onChange: v => { d.snooze = v; } } },
              { title: '试听铃声', icon: { sf: 'speaker-wave-fill', bg: '#ff9f0a' }, onTap() { NS.clockBeep(sys); } }
            ];
            form.appendChild(ui.group({ rows }));
            if (open) {
              const c = U.h('<div class="ck-days">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<button class="' + (d.repeat.indexOf(i) >= 0 ? 'on' : '') + '" data-d="' + i + '">周' + WD[i] + '</button>').join('') + '</div>');
              U.on(c, 'click', '[data-d]', (e, b) => { const i = +b.getAttribute('data-d'), k = d.repeat.indexOf(i); if (k >= 0) d.repeat.splice(k, 1); else d.repeat.push(i); draw(); });
              form.appendChild(c);
            }
            const inp = U.q('.ck-lbl', form); if (inp) inp.addEventListener('input', () => { d.label = inp.value; });
            if (!isNew) form.appendChild(ui.group({ rows: [{ title: '删除闹钟', danger: true, onTap() { del(d.id); U.q('.sh-bar .nb-left button', host.closest('.pd-sheet')).click(); } }] }));
          };
          draw();
        }
      });
    }
  };
  NS.clockBeep = function (sys) {
    const a = sys.audio && sys.audio(); if (!a) return; const t = a.currentTime;
    [0, 0.18, 0.36, 0.54].forEach(d => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.3, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.15); o.connect(g); g.connect(a.destination); o.start(t + d); o.stop(t + d + 0.18); });
  };
})();

/* ---------- 秒表 + 计时器 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  function fmtSW(ms, big) {
    ms = Math.max(0, ms);
    const cs = Math.floor(ms / 10) % 100, s = Math.floor(ms / 1000) % 60, mi = Math.floor(ms / 60000) % 60, h = Math.floor(ms / 3600000);
    return (h ? h + ':' : '') + U.pad(mi) + ':' + U.pad(s) + '.' + U.pad(cs);
  }
  NS.clockTabs.stopwatch = function (el, m) {
    const { api, sys, tick } = m;
    let st = api.store.get('sw', null) || { running: false, startAt: 0, base: 0, laps: [] };
    const save = () => api.store.set('sw', st);
    const elapsed = () => st.base + (st.running ? Date.now() - st.startAt : 0);
    el.innerHTML = '<div class="ck-head"><b class="ck-title ck-center">秒表</b></div><div class="ck-scroll"><div class="sw-big"></div><div class="sw-btns"><button class="sw-b sw-l"></button><button class="sw-b sw-r"></button></div><div class="sw-laps"></div></div>';
    const big = U.q('.sw-big', el), bl = U.q('.sw-l', el), br = U.q('.sw-r', el), lapsEl = U.q('.sw-laps', el);
    let raf = 0;
    function paintBig() { const e = elapsed(), t = fmtSW(e); big.textContent = t; big.style.fontSize = Math.min(96, Math.max(48, (el.clientWidth - 40) / (t.length * 0.62))) + 'px'; }
    function loop() { raf = 0; paintBig(); paintCurLap(); if (st.running && m.tabs.selected === 'sw' && api.isActive()) raf = requestAnimationFrame(loop); }
    function paintCurLap() { const c = U.q('.sw-cur .sw-lt', lapsEl); if (c) c.textContent = fmtSW(elapsed() - (st.laps.length ? st.laps[st.laps.length - 1] : 0)); }
    function paintLaps() {
      if (!st.laps.length && !st.running && !st.base) { lapsEl.innerHTML = ''; return; }
      const times = st.laps.map((t, i) => t - (i ? st.laps[i - 1] : 0));
      let min = Infinity, max = -1, mi = -1, ma = -1;
      if (times.length >= 2) times.forEach((t, i) => { if (t < min) { min = t; mi = i; } if (t > max) { max = t; ma = i; } });
      let h = '<div class="sw-lap sw-cur"><span>计次 ' + (st.laps.length + 1) + '</span><span class="sw-lt">' + fmtSW(elapsed() - (st.laps.length ? st.laps[st.laps.length - 1] : 0)) + '</span></div>';
      for (let i = times.length - 1; i >= 0; i--) h += '<div class="sw-lap' + (i === mi ? ' fast' : i === ma ? ' slow' : '') + '"><span>计次 ' + (i + 1) + '</span><span>' + fmtSW(times[i]) + '</span></div>';
      lapsEl.innerHTML = h;
    }
    function paint() {
      br.textContent = st.running ? '停止' : '开始'; br.className = 'sw-b sw-r ' + (st.running ? 'stop' : 'go');
      bl.textContent = st.running || !st.base ? '计次' : '复位'; bl.disabled = !st.running && !st.base; bl.className = 'sw-b sw-l' + (bl.disabled ? ' dis' : '');
      paintBig(); paintLaps();
      if (st.running && !raf) raf = requestAnimationFrame(loop);
    }
    br.addEventListener('click', () => {
      if (st.running) { st.base = elapsed(); st.running = false; st.startAt = 0; }
      else { st.startAt = Date.now(); st.running = true; }
      save(); paint(); NS.haptic(8);
    });
    bl.addEventListener('click', () => {
      if (st.running) st.laps.push(elapsed());
      else { st = { running: false, startAt: 0, base: 0, laps: [] }; }
      save(); paint(); NS.haptic(6);
    });
    tick.push(() => { if (m.tabs.selected === 'sw') { if (st.running && !raf) raf = requestAnimationFrame(loop); else paintBig(); } });
    api.cleanup(() => cancelAnimationFrame(raf));
    paint();
  };

  NS.clockTabs.timer = function (el, m) {
    const { api, sys, U, ui, tick } = m;
    const key = 'app.clock.timers';
    const read = () => sys.store.get(key, []) || [];
    const write = a => { sys.store.set(key, a); sys.emit('timers-changed'); };
    const last = api.store.get('lastSet', [0, 5, 0]);
    el.innerHTML = '<div class="ck-head"><b class="ck-title ck-center">计时器</b></div><div class="ck-scroll"><div class="tm-set"><div class="tm-wheel"></div><div class="tm-row"><button class="tm-start">开始</button></div><div class="tm-lblrow"><span>标签</span><input class="tm-lbl" placeholder="计时器"></div></div><div class="tm-list"></div></div>';
    const wh = NS.clockWheel([{ n: 24, value: last[0], label: '小时' }, { n: 60, value: last[1], label: '分钟' }, { n: 60, value: last[2], label: '秒' }]);
    U.q('.tm-wheel', el).appendChild(wh.el);
    const listEl = U.q('.tm-list', el), startBtn = U.q('.tm-start', el), lbl = U.q('.tm-lbl', el);
    const leftOf = t => t.running ? Math.max(0, t.endAt - Date.now()) : t.left;
    const fmt = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60); return (h ? h + ':' + U.pad(mi) : mi) + ':' + U.pad(s % 60); };
    const ring = (frac, color) => { const r = 40, c = 2 * Math.PI * r; return '<svg width="96" height="96" viewBox="0 0 96 96"><circle cx="48" cy="48" r="' + r + '" fill="none" stroke="rgba(128,128,128,.25)" stroke-width="5"/><circle class="tm-arc" cx="48" cy="48" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + ((1 - frac) * c).toFixed(1) + '" transform="rotate(-90 48 48)"/></svg>'; };
    function paintList() {
      const arr = read();
      listEl.innerHTML = arr.length ? '<div class="tm-h">计时器</div>' + arr.map(t => '<div class="tm-item" data-id="' + t.id + '"><div class="tm-ring">' + ring(leftOf(t) / t.total, t.running ? '#ff9f0a' : '#8e8e93') + '<b class="tm-t">' + fmt(leftOf(t)) + '</b></div><div class="tm-info"><div class="tm-name">' + U.esc(t.label || '计时器') + '</div><small>' + fmt(t.total) + ' 计时器</small></div><button class="tm-x" data-a="x">' + NS.sf('xmark', { size: 18, weight: 2.4 }) + '</button><button class="tm-pp ' + (t.running ? 'run' : 'go') + '" data-a="pp">' + NS.sf(t.running ? 'pause-fill' : 'play-fill', { size: 22 }) + '</button></div>').join('') : '';
      startBtn.className = 'tm-start';
    }
    function paintLive() {
      read().forEach(t => {
        const it = U.q('.tm-item[data-id="' + t.id + '"]', listEl); if (!it) return;
        const l = leftOf(t), c = 2 * Math.PI * 40;
        U.q('.tm-t', it).textContent = fmt(l);
        U.q('.tm-arc', it).setAttribute('stroke-dashoffset', ((1 - l / t.total) * c).toFixed(1));
      });
    }
    let sig = '';
    function sync() { const arr = read(), s = arr.map(t => t.id + t.running + t.total + (t.running ? '' : t.left) + (t.label || '')).join('|'); if (s !== sig) { sig = s; paintList(); } else paintLive(); }
    startBtn.addEventListener('click', () => {
      const v = wh.get(), total = ((v[0] * 60 + v[1]) * 60 + v[2]) * 1000;
      if (!total) { api.toast('请先用滚轮设定时间', { icon: 'timer-fill' }); return; }
      api.store.set('lastSet', v);
      const arr = read(); arr.push({ id: 't' + Date.now(), total, left: total, endAt: Date.now() + total, running: true, label: lbl.value.trim() });
      write(arr); lbl.value = ''; sync(); NS.haptic(8);
    });
    U.on(listEl, 'click', '[data-a]', (e, b) => {
      const id = b.closest('.tm-item').getAttribute('data-id'), arr = read(), t = arr.find(x => x.id === id); if (!t) return;
      if (b.getAttribute('data-a') === 'x') arr.splice(arr.indexOf(t), 1);
      else if (t.running) { t.left = Math.max(0, t.endAt - Date.now()); t.running = false; t.endAt = 0; }
      else { if (t.left <= 0) t.left = t.total; t.endAt = Date.now() + t.left; t.running = true; }
      write(arr); sync();
    });
    const t4 = api.interval(() => { if (m.tabs.selected === 'timer' && api.isActive()) sync(); }, 250);
    api.on('timers-changed', sync);
    tick.push(() => { if (m.tabs.selected === 'timer') sync(); });
    sync();
  };
})();
