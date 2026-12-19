/* iPadOS · 提醒事项：智能列表 + 自建列表、勾选动画、日期时间/优先级/旗标/重复/子任务、搜索、到期通知
   数据：'app.reminders.items' = [{id,title,notes,done,list,due,hasTime,flag,priority,repeat,sub:[{id,title,done}],created,doneAt,notified}]
        'app.reminders.lists' = [{id,name,color,icon}] */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const DAY = 864e5;
  const COLORS = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#30b0c7', '#007aff', '#5856d6', '#af52de', '#ff2d55', '#a2845e', '#8e8e93', '#64d2ff'];
  const ICONS = ['list-bullet', 'house-fill', 'briefcase', 'cart', 'book', 'star-fill', 'heart-fill', 'person-fill', 'car-fill', 'gamecontroller', 'music-note', 'camera-fill', 'bell-fill', 'globe', 'flower', 'sun-max-fill'];
  const SMART = [
    { id: 's:today', name: '今天', icon: 'calendar-today', color: '#007aff' },
    { id: 's:plan', name: '计划', icon: 'calendar', color: '#ff3b30' },
    { id: 's:all', name: '全部', icon: 'tray', color: '#5a5a5f' },
    { id: 's:flag', name: '旗标', icon: 'flag-fill', color: '#ff9500' },
    { id: 's:done', name: '已完成', icon: 'checkmark', color: '#8e8e93' }
  ];
  const PRI = ['无', '低', '中', '高'];
  const REPEAT = [['', '永不'], ['day', '每天'], ['week', '每周'], ['month', '每月'], ['year', '每年']];
  const sod = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const p2 = n => String(n).padStart(2, '0');
  const uid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const dueAt = r => r.due ? (r.hasTime ? r.due : sod(r.due) + 9 * 3600e3) : null;
  function dayWord(t, now) {
    const d = Math.round((sod(t) - sod(now)) / DAY), dt = new Date(t);
    if (d === 0) return '今天'; if (d === 1) return '明天'; if (d === -1) return '昨天';
    if (d > 1 && d < 7) return U.WD_L ? U.WD_L[dt.getDay()] : '周' + '日一二三四五六'[dt.getDay()];
    return (dt.getFullYear() !== new Date(now).getFullYear() ? dt.getFullYear() + '年' : '') + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
  }
  function dueText(r, now) {
    if (!r.due) return '';
    const dt = new Date(r.due);
    return dayWord(r.due, now) + (r.hasTime ? ' ' + dt.getHours() + ':' + p2(dt.getMinutes()) : '');
  }
  function nextDue(r) {
    const d = new Date(r.due); const k = r.repeat;
    if (k === 'day') d.setDate(d.getDate() + 1); else if (k === 'week') d.setDate(d.getDate() + 7);
    else if (k === 'month') d.setMonth(d.getMonth() + 1); else if (k === 'year') d.setFullYear(d.getFullYear() + 1);
    return d.getTime();
  }
  function seedLists() {
    return [
      { id: 'l-def', name: '提醒', color: '#ff9500', icon: 'list-bullet' },
      { id: 'l-home', name: '家庭', color: '#34c759', icon: 'house-fill' },
      { id: 'l-work', name: '工作', color: '#007aff', icon: 'briefcase' },
      { id: 'l-shop', name: '购物清单', color: '#ff3b30', icon: 'cart' },
      { id: 'l-read', name: '读书计划', color: '#af52de', icon: 'book' }
    ];
  }
  function seedItems() {
    const now = Date.now(), t0 = sod(now), at = (d, h, m) => t0 + d * DAY + h * 3600e3 + (m || 0) * 60e3;
    const mk = (title, list, o) => Object.assign({ id: uid(), title, notes: '', done: false, list, due: null, hasTime: false, flag: false, priority: 0, repeat: '', sub: [], created: now - Math.random() * 5 * DAY, notified: false }, o);
    const L = [
      mk('给妈妈打电话', 'l-home', { due: at(0, 19, 30), hasTime: true, notes: '问问周末回家吃饭的事' }),
      mk('交水电燃气费', 'l-home', { due: at(0, 0), flag: true, priority: 2, notes: '支付宝生活缴费，户号在冰箱贴上' }),
      mk('倒垃圾', 'l-home', { due: at(1, 20, 0), hasTime: true, repeat: 'day' }),
      mk('给绿萝浇水', 'l-home', { due: at(2, 9, 0), hasTime: true, repeat: 'week' }),
      mk('预约牙医洗牙', 'l-home', { due: at(5, 0), notes: '社区口腔门诊，需提前三天预约' }),
      mk('提交周报', 'l-work', { due: at(0, 17, 0), hasTime: true, priority: 3, flag: true, sub: [{ id: uid(), title: '整理本周完成事项', done: true }, { id: uid(), title: '更新项目进度表', done: false }, { id: uid(), title: '发给组长', done: false }] }),
      mk('和设计确认首页改版稿', 'l-work', { due: at(1, 10, 30), hasTime: true, priority: 2 }),
      mk('报销出差发票', 'l-work', { due: at(-2, 0), priority: 1, notes: '12 月 5 日前提交，否则算下个月', notified: true }),
      mk('整理季度 OKR 复盘', 'l-work', { due: at(7, 0) }),
      mk('牛奶', 'l-shop', {}), mk('鸡蛋', 'l-shop', {}), mk('洗衣液', 'l-shop', { flag: true }), mk('西红柿 2 斤', 'l-shop', {}), mk('猫粮', 'l-shop', { done: true }),
      mk('读完《置身事内》第四章', 'l-read', { due: at(3, 21, 0), hasTime: true, notes: '做好读书笔记，发到备忘录里' }),
      mk('借阅《三体》电子书', 'l-read', { done: true, notes: '' }),
      mk('备份手机照片', 'l-def', { priority: 1 }),
      mk('续订视频会员', 'l-def', { due: at(4, 0), repeat: 'month' })
    ];
    L.forEach(r => { if (r.done) r.doneAt = now - DAY; });
    return L;
  }

  NS.defineApp({
    id: 'reminders', name: '提醒事项', category: '效率与财务', statusBar: 'auto', bg: 'var(--ipados-gbg)',
    render(view, api) {
      const sys = api.sys, ui = api.ui;
      let lists = api.store.get('lists', null), items = sys.store.get('app.reminders.items', null);
      if (!Array.isArray(lists) || !Array.isArray(items)) { lists = Array.isArray(lists) ? lists : seedLists(); items = Array.isArray(items) ? items : seedItems(); }
      let cur = api.store.get('cur', 's:today'), q = '', showDone = !!api.store.get('showDone', false);
      if (!SMART.some(s => s.id === cur) && !lists.some(l => l.id === cur)) cur = 's:today';
      const save = () => { api.store.set('lists', lists); sys.store.set('app.reminders.items', items); api.store.set('cur', cur); api.store.set('showDone', showDone); };
      save();
      view.innerHTML = '<div class="rm-root"></div>';
      const root = U.q('.rm-root', view);
      const cols = ui.columns(root, [{ id: 'side', width: 340 }, { id: 'main' }], { compactAt: 640, minMain: 380, backTitles: { main: '列表' } });
      const sideEl = cols.col('side'), mainEl = cols.col('main');
      sideEl.innerHTML = '<div class="rm-side"><div class="rm-search"><label>' + NS.sf('magnifyingglass', { size: 16, weight: 2.2 }) + '<input type="search" placeholder="搜索"></label></div>' +
        '<div class="rm-sscroll pd-scroll"><div class="rm-tiles"></div><div class="rm-lh">我的列表</div><div class="rm-lists"></div></div>' +
        '<div class="rm-sbar"><button class="rm-newbtn">' + NS.sf('plus-circle-fill', { size: 26 }) + '<span>新提醒事项</span></button><button class="rm-addlist">添加列表</button></div></div>';
      mainEl.innerHTML = '<div class="rm-main"><div class="rm-bar"><div class="rm-bl"></div><div class="rm-br"></div></div><div class="rm-mscroll pd-scroll"><div class="rm-head"></div><div class="rm-body"></div></div></div>';
      const tilesEl = U.q('.rm-tiles', sideEl), listsEl = U.q('.rm-lists', sideEl), searchIn = U.q('.rm-search input', sideEl);
      const barL = U.q('.rm-bl', mainEl), barR = U.q('.rm-br', mainEl), headEl = U.q('.rm-head', mainEl), bodyEl = U.q('.rm-body', mainEl), mscroll = U.q('.rm-mscroll', mainEl);

      const listOf = id => lists.find(l => l.id === id);
      const defList = () => (listOf('l-def') || lists[0] || {}).id;
      const smartDef = id => SMART.find(s => s.id === id);
      function match(sid, r, now) {
        const end = sod(now) + DAY;
        switch (sid) {
          case 's:today': return !r.done && r.due && dueAt(r) < end;
          case 's:plan': return !r.done && !!r.due;
          case 's:all': return !r.done;
          case 's:flag': return !r.done && r.flag;
          case 's:done': return r.done;
        }
        return r.list === sid && (showDone || !r.done);
      }
      const count = sid => { const now = Date.now(); return items.filter(r => sid.indexOf('s:') === 0 ? match(sid, r, now) : r.list === sid && !r.done).length; };
      const info = () => cur === 's:search' ? { name: '搜索', color: 'var(--ipados-tint)' } : (smartDef(cur) || listOf(cur) || SMART[0]);

      function renderSide() {
        tilesEl.innerHTML = SMART.map(s => '<button class="rm-tile' + (cur === s.id && !q ? ' on' : '') + '" data-id="' + s.id + '"><span class="rm-tic" style="background:' + s.color + '">' + NS.sf(s.icon, { size: 19, color: '#fff', weight: 2.2 }) + '</span><b>' + count(s.id) + '</b><span class="rm-tn">' + s.name + '</span></button>').join('');
        listsEl.innerHTML = lists.map(l => '<div class="rm-lrow' + (cur === l.id && !q ? ' on' : '') + '" data-id="' + l.id + '"><span class="rm-lic" style="background:' + l.color + '">' + NS.sf(l.icon, { size: 16, color: '#fff', weight: 2.2 }) + '</span><span class="rm-ln">' + esc(l.name) + '</span><span class="rm-lc">' + count(l.id) + '</span><button class="rm-li" title="列表信息">' + NS.sf('info-circle', { size: 20, weight: 1.6 }) + '</button></div>').join('');
        api.badge(items.filter(r => match('s:today', r, Date.now())).length);
      }
      U.on(tilesEl, 'click', '.rm-tile', (e, b) => openList(b.getAttribute('data-id')));
      U.on(listsEl, 'click', '.rm-lrow', (e, b) => {
        const id = b.getAttribute('data-id');
        if (e.target.closest('.rm-li')) { editList(listOf(id)); return; }
        openList(id);
      });
      U.on(listsEl, 'contextmenu', '.rm-lrow', (e, b) => {
        e.preventDefault(); const l = listOf(b.getAttribute('data-id')), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        ui.menu({ x: e.clientX / sc, y: e.clientY / sc, w: 0, h: 0 }, [
          { title: '显示列表信息', icon: 'info-circle', onTap: () => editList(l) }, { title: '删除列表', icon: 'trash', danger: true, onTap: () => delList(l) }]);
      });
      function openList(id) { cur = id; q = ''; searchIn.value = ''; save(); refresh(); cols.show('main'); mscroll.scrollTop = 0; }
      searchIn.addEventListener('input', () => { q = searchIn.value.trim(); cur = q ? 's:search' : api.store.get('cur', 's:today'); refresh(); });
      searchIn.addEventListener('keydown', e => { if (e.key === 'Enter') { searchIn.blur(); if (q) cols.show('main'); } });
      U.q('.rm-newbtn', sideEl).addEventListener('click', () => { cols.show('main'); newItem(); });
      U.q('.rm-addlist', sideEl).addEventListener('click', () => editList(null));

      /* ---------- 主区域 ---------- */
      function rowHTML(r, now) {
        const l = listOf(r.list) || {}, od = r.due && !r.done && dueAt(r) < now;
        const subs = r.sub && r.sub.length ? r.sub.filter(s => s.done).length + '/' + r.sub.length + ' 子任务' : '';
        const meta = [r.due ? '<span class="' + (od ? 'rm-od' : '') + '">' + esc(dueText(r, now)) + (r.repeat ? ' ' + NS.sf('arrow-clockwise', { size: 11, weight: 2.4 }) : '') + '</span>' : '', subs ? '<span>' + subs + '</span>' : ''].filter(Boolean).join(' · ');
        const showList = (cur === 's:today' || cur === 's:plan' || cur === 's:done' || cur === 's:search') && l.name;
        return '<div class="rm-row' + (r.done ? ' is-done' : '') + '" data-id="' + r.id + '"><button class="rm-chk" style="--c:' + (l.color || '#8e8e93') + '"><i>' + NS.sf('checkmark', { size: 13, color: '#fff', weight: 3.2 }) + '</i></button>' +
          '<div class="rm-rb"><div class="rm-t">' + (r.priority ? '<em>' + '!'.repeat(r.priority) + '</em> ' : '') + esc(r.title) + '</div>' + (r.notes ? '<div class="rm-n">' + esc(r.notes) + '</div>' : '') +
          (meta || showList ? '<div class="rm-m">' + meta + (showList ? (meta ? ' · ' : '') + '<span style="color:' + l.color + '">' + esc(l.name) + '</span>' : '') + '</div>' : '') + '</div>' +
          (r.flag ? '<span class="rm-fl">' + NS.sf('flag-fill', { size: 15, color: '#ff9500' }) + '</span>' : '') + '</div>';
      }
      function sections(now) {
        let arr;
        if (cur === 's:search') { const k = q.toLowerCase(); arr = items.filter(r => (r.title + ' ' + (r.notes || '') + ' ' + (r.sub || []).map(s => s.title).join(' ')).toLowerCase().indexOf(k) >= 0); }
        else arr = items.filter(r => match(cur, r, now));
        const byDue = (a, b) => (dueAt(a) || 9e15) - (dueAt(b) || 9e15);
        if (cur === 's:today' || cur === 's:plan') {
          arr.sort(byDue); const t0 = sod(now), g = [['已逾期', []], ['今天', []], ['明天', []], ['未来 7 天', []], ['更晚', []]];
          arr.forEach(r => { const d = Math.floor((sod(r.due) - t0) / DAY), od = dueAt(r) < now && (r.hasTime || d < 0); g[od ? 0 : d <= 0 ? 1 : d === 1 ? 2 : d < 8 ? 3 : 4][1].push(r); });
          return g.filter(x => x[1].length).map(x => ({ title: x[0], red: x[0] === '已逾期', rows: x[1] }));
        }
        if (cur === 's:all' || cur === 's:flag' || cur === 's:search') {
          return lists.map(l => ({ title: l.name, color: l.color, rows: arr.filter(r => r.list === l.id).sort((a, b) => a.done - b.done || byDue(a, b)) })).filter(x => x.rows.length);
        }
        if (cur === 's:done') return [{ title: '', rows: arr.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)) }];
        return [{ title: '', rows: arr.sort((a, b) => a.done - b.done) }];
      }
      function renderMain() {
        const inf = info(), now = Date.now(), isSmart = cur.indexOf('s:') === 0;
        mainEl.style.setProperty('--rm-c', inf.color);
        const doneN = isSmart ? 0 : items.filter(r => r.list === cur && r.done).length;
        headEl.innerHTML = '<h1>' + (cur === 's:search' ? '搜索“' + esc(q) + '”' : esc(inf.name)) + '</h1>' +
          (cur === 's:done' ? '<div class="rm-sub">' + items.filter(r => r.done).length + ' 项已完成 · <button class="rm-clear">清除</button></div>' : !isSmart && doneN ? '<div class="rm-sub">' + doneN + ' 项已完成 · <button class="rm-clear">清除</button></div>' : cur === 's:search' ? '' : '<div class="rm-big">' + count(cur) + '</div>');
        const secs = sections(now);
        let h = '';
        secs.forEach(s => { h += '<div class="rm-sec">' + (s.title ? '<div class="rm-sh' + (s.red ? ' red' : '') + '"' + (s.color ? ' style="color:' + s.color + '"' : '') + '>' + esc(s.title) + '</div>' : '') + s.rows.map(r => rowHTML(r, now)).join('') + '</div>'; });
        const canAdd = cur !== 's:done' && cur !== 's:search';
        if (!secs.length) h += '<div class="rm-empty">' + (cur === 's:search' ? '没有找到“' + esc(q) + '”' : cur === 's:done' ? '没有已完成的提醒事项' : '没有提醒事项') + '</div>';
        if (canAdd) h += '<div class="rm-quick"><span class="rm-qc"></span><input placeholder="新提醒事项" enterkeyhint="done"></div>';
        bodyEl.innerHTML = h;
        barL.innerHTML = '';
        const bk = cols.backBtn('main', '列表');
        const b0 = bk ? U.h('<button class="pd-btn pd-back">' + NS.sf('chevron-left', { size: 23, weight: 2.6 }) + '<span>' + esc(bk.title) + '</span></button>') : U.h('<button class="pd-btn pd-bar-btn is-icon" title="侧边栏">' + NS.sf('line-3-horizontal', { size: 23 }) + '</button>');
        b0.addEventListener('click', () => bk ? bk.onTap() : cols.sidebar());
        barL.appendChild(b0);
        const nb = [];
        if (canAdd) nb.push({ icon: 'plus', title: '新提醒事项', onTap: () => newItem() });
        nb.push({ icon: 'ellipsis-circle', title: '更多', onTap: (e, el) => moreMenu(el) });
        NS.UI.bindBtns(barR, nb);
      }
      function refresh() { renderSide(); renderMain(); }
      mscroll.addEventListener('scroll', () => mainEl.classList.toggle('rm-scrolled', mscroll.scrollTop > 30), { passive: true });

      /* ---------- 数据操作 ---------- */
      const byId = id => items.find(r => r.id === id);
      function toggleDone(r, rowEl) {
        const finish = () => {
          if (!r.done && r.repeat && r.due) { r.due = nextDue(r); r.notified = false; if (r.sub) r.sub.forEach(s => s.done = false); api.toast('已设为下次重复：' + dueText(r, Date.now()), { icon: 'arrow-clockwise' }); }
          else { r.done = !r.done; r.doneAt = r.done ? Date.now() : null; }
          save(); refresh();
        };
        if (rowEl && !r.done) {
          rowEl.classList.add('rm-doing'); NS.haptic(8);
          api.timeout(() => { rowEl.classList.add('rm-out'); api.timeout(finish, 240); }, 520);
        } else finish();
      }
      const isSmartCur = () => cur.indexOf('s:') === 0;
      function addItem(title, o) {
        const now = Date.now();
        const r = Object.assign({ id: uid(), title, notes: '', done: false, list: defList(), due: null, hasTime: false, flag: false, priority: 0, repeat: '', sub: [], created: now, notified: false }, o || {});
        if (!isSmartCur()) r.list = cur;
        if (cur === 's:today' && !r.due) r.due = sod(now);
        if (cur === 's:flag') r.flag = true;
        items.push(r); save(); return r;
      }
      function newItem() {
        if (cur === 's:done' || cur === 's:search') { cur = 's:all'; q = ''; searchIn.value = ''; refresh(); }
        const inp = U.q('.rm-quick input', bodyEl);
        if (inp) { inp.focus(); mscroll.scrollTop = mscroll.scrollHeight; }
      }
      U.on(bodyEl, 'keydown', '.rm-quick input', (e, inp) => {
        if (e.key !== 'Enter') return;
        const t = inp.value.trim();
        if (!t) { inp.blur(); return; }
        addItem(t); refresh();
        const n = U.q('.rm-quick input', bodyEl); if (n) { n.focus(); mscroll.scrollTop = mscroll.scrollHeight; }
      });
      U.on(bodyEl, 'click', '.rm-clear', () => {
        const n = items.filter(r => r.done && (cur === 's:done' || r.list === cur)).length;
        api.alert({ title: '清除 ' + n + ' 项已完成的提醒事项？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '清除', style: 'destructive', onTap: () => { items = items.filter(r => !(r.done && (cur === 's:done' || r.list === cur))); save(); refresh(); } }] });
      });
      U.on(bodyEl, 'click', '.rm-row', (e, row) => {
        const r = byId(row.getAttribute('data-id')); if (!r) return;
        if (e.target.closest('.rm-chk')) toggleDone(r, row); else editItem(r);
      });
      U.on(bodyEl, 'contextmenu', '.rm-row', (e, row) => {
        e.preventDefault(); const r = byId(row.getAttribute('data-id')), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        ui.menu({ x: e.clientX / sc, y: e.clientY / sc, w: 0, h: 0 }, [
          { title: '详细信息', icon: 'info-circle', onTap: () => editItem(r) },
          { title: r.flag ? '取消旗标' : '旗标', icon: 'flag', onTap: () => { r.flag = !r.flag; save(); refresh(); } },
          { title: '今天提醒', icon: 'calendar-today', onTap: () => { r.due = sod(Date.now()) + (r.hasTime ? r.due - sod(r.due) : 0); r.notified = false; save(); refresh(); } },
          { title: '明天提醒', icon: 'calendar', onTap: () => { r.due = sod(Date.now()) + DAY + (r.hasTime ? r.due - sod(r.due) : 0); r.notified = false; save(); refresh(); } },
          '-', { title: '删除', icon: 'trash', danger: true, onTap: () => { items = items.filter(x => x !== r); save(); refresh(); } }]);
      });
      function moreMenu(el) {
        const l = listOf(cur), n = [];
        if (l) n.push({ title: '显示列表信息', icon: 'info-circle', onTap: () => editList(l) });
        if (l) n.push({ title: showDone ? '隐藏已完成项目' : '显示已完成项目', icon: 'eye', checked: showDone, onTap: () => { showDone = !showDone; save(); refresh(); } });
        n.push({ title: '添加列表', icon: 'plus', onTap: () => editList(null) });
        if (l) n.push('-', { title: '删除列表', icon: 'trash', danger: true, onTap: () => delList(l) });
        if (!l) n.push({ title: '清除全部已完成', icon: 'trash', danger: true, disabled: !items.some(r => r.done), onTap: () => api.alert({ title: '清除全部已完成项目？', buttons: [{ text: '取消', style: 'cancel' }, { text: '清除', style: 'destructive', onTap: () => { items = items.filter(r => !r.done); save(); refresh(); } }] }) });
        ui.menu(el, n, { align: 'end' });
      }

      /* ---------- 详细信息 ---------- */
      function editItem(r) {
        const d = JSON.parse(JSON.stringify(r));
        const dd = () => new Date(d.due || Date.now());
        const dval = () => { const x = dd(); return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()); };
        const tval = () => { const x = dd(); return d.hasTime ? p2(x.getHours()) + ':' + p2(x.getMinutes()) : '09:00'; };
        ui.sheet({
          title: '详细信息', grouped: true, width: 520, height: 700,
          left: [{ text: '取消' }],
          right: [{ text: '完成', bold: true, onTap: (e, el, sh) => {
            d.title = d.title.trim() || r.title;
            if (JSON.stringify(d) !== JSON.stringify(r)) { if (d.due !== r.due || d.hasTime !== r.hasTime) d.notified = false; Object.assign(r, d); save(); refresh(); }
            sh.close();
          } }],
          render(el, sh) {
            const draw = () => {
              el.innerHTML = '<div class="rm-form">' +
                '<div class="rm-card"><input class="rf-title" placeholder="标题" value="' + esc(d.title) + '"><textarea class="rf-notes" placeholder="备注" rows="3">' + esc(d.notes || '') + '</textarea></div>' +
                '<div class="rm-card"><div class="rf-row"><span class="rf-ic" style="background:#ff3b30">' + NS.sf('calendar', { size: 16, color: '#fff' }) + '</span><span class="rf-l">日期</span><span class="rf-r" data-t="date"></span></div>' +
                (d.due ? '<div class="rf-row sub"><span class="rf-l"></span><input type="date" class="rf-date" value="' + dval() + '"></div>' : '') +
                '<div class="rf-row"><span class="rf-ic" style="background:#007aff">' + NS.sf('clock', { size: 16, color: '#fff' }) + '</span><span class="rf-l">时间</span><span class="rf-r" data-t="time"></span></div>' +
                (d.due && d.hasTime ? '<div class="rf-row sub"><span class="rf-l"></span><input type="time" class="rf-time" value="' + tval() + '"></div>' : '') +
                '<div class="rf-row"><span class="rf-ic" style="background:#8e8e93">' + NS.sf('arrow-clockwise', { size: 16, color: '#fff', weight: 2.4 }) + '</span><span class="rf-l">重复</span><select class="rf-rep">' + REPEAT.map(x => '<option value="' + x[0] + '"' + (d.repeat === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div></div>' +
                '<div class="rm-card"><div class="rf-row"><span class="rf-ic" style="background:#ff9500">' + NS.sf('flag-fill', { size: 16, color: '#fff' }) + '</span><span class="rf-l">旗标</span><span class="rf-r" data-t="flag"></span></div>' +
                '<div class="rf-row"><span class="rf-ic" style="background:#ff3b30">' + NS.sf('exclamation-circle-fill', { size: 16, color: '#fff' }) + '</span><span class="rf-l">优先级</span><span class="rf-r" data-t="pri"></span></div>' +
                '<div class="rf-row"><span class="rf-ic" style="background:' + ((listOf(d.list) || {}).color || '#8e8e93') + '">' + NS.sf('list-bullet', { size: 16, color: '#fff' }) + '</span><span class="rf-l">列表</span><select class="rf-list">' + lists.map(l => '<option value="' + l.id + '"' + (d.list === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('') + '</select></div></div>' +
                '<div class="rm-card rf-subs"><div class="rf-subh">子任务</div>' + (d.sub || []).map((s, i) => '<div class="rf-sub" data-i="' + i + '"><button class="rm-chk' + (s.done ? ' on' : '') + '"><i>' + NS.sf('checkmark', { size: 13, color: '#fff', weight: 3.2 }) + '</i></button><input value="' + esc(s.title) + '"><button class="rf-subx">' + NS.sf('minus-circle-fill', { size: 20, color: '#ff3b30' }) + '</button></div>').join('') +
                '<div class="rf-sub add"><span class="rm-qc"></span><input class="rf-subnew" placeholder="添加子任务"></div></div>' +
                '<div class="rm-card"><button class="rf-del">删除提醒事项</button></div></div>';
              const mount = (t, comp) => { const h = U.q('[data-t="' + t + '"]', el); if (h) h.appendChild(comp.el); };
              mount('date', ui.toggle(!!d.due, v => { if (v) d.due = sod(Date.now()); else { d.due = null; d.hasTime = false; } draw(); }));
              mount('time', ui.toggle(!!d.hasTime, v => { if (v) { if (!d.due) d.due = sod(Date.now()); d.due = sod(d.due) + (new Date().getHours() + 1) % 24 * 3600e3; d.hasTime = true; } else { d.hasTime = false; if (d.due) d.due = sod(d.due); } draw(); }));
              mount('flag', ui.toggle(!!d.flag, v => { d.flag = v; }));
              mount('pri', ui.segmented(PRI, d.priority || 0, i => { d.priority = i; }));
              const setDue = () => {
                const dv = U.q('.rf-date', el), tv = U.q('.rf-time', el); if (!dv || !dv.value) return;
                const p = dv.value.split('-').map(Number), t = tv && tv.value ? tv.value.split(':').map(Number) : [0, 0];
                d.due = d.hasTime ? new Date(p[0], p[1] - 1, p[2], t[0], t[1]).getTime() : new Date(p[0], p[1] - 1, p[2]).getTime();
              };
              U.qa('.rf-date,.rf-time', el).forEach(i => i.addEventListener('change', setDue));
              U.q('.rf-title', el).addEventListener('input', e => { d.title = e.target.value; });
              U.q('.rf-notes', el).addEventListener('input', e => { d.notes = e.target.value; });
              U.q('.rf-rep', el).addEventListener('change', e => { d.repeat = e.target.value; });
              U.q('.rf-list', el).addEventListener('change', e => { d.list = e.target.value; draw(); });
              U.qa('.rf-sub[data-i]', el).forEach(row => {
                const i = +row.getAttribute('data-i');
                U.q('.rm-chk', row).addEventListener('click', () => { d.sub[i].done = !d.sub[i].done; draw(); });
                U.q('input', row).addEventListener('input', e => { d.sub[i].title = e.target.value; });
                U.q('.rf-subx', row).addEventListener('click', () => { d.sub.splice(i, 1); draw(); });
              });
              U.q('.rf-subnew', el).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) { d.sub = d.sub || []; d.sub.push({ id: uid(), title: e.target.value.trim(), done: false }); draw(); const n = U.q('.rf-subnew', el); n && n.focus(); } });
              U.q('.rf-del', el).addEventListener('click', () => { sh.close(); items = items.filter(x => x !== r); save(); refresh(); api.toast('已删除提醒事项', { icon: 'trash' }); });
            };
            draw();
          }
        });
      }

      /* ---------- 列表编辑 ---------- */
      function editList(l) {
        const d = l ? Object.assign({}, l) : { id: 'l' + uid(), name: '', color: COLORS[5], icon: 'list-bullet' };
        ui.sheet({
          title: l ? '列表信息' : '新建列表', grouped: true, width: 460, height: 620,
          left: [{ text: '取消' }],
          right: [{ text: l ? '完成' : '添加', bold: true, onTap: (e, el, sh) => {
            d.name = d.name.trim(); if (!d.name) { api.toast('请输入列表名称'); return; }
            if (l) Object.assign(l, d); else { lists.push(d); cur = d.id; q = ''; searchIn.value = ''; }
            save(); refresh(); if (!l) cols.show('main'); sh.close();
          } }],
          render(el) {
            const draw = () => {
              el.innerHTML = '<div class="rm-form"><div class="rm-card rl-top"><span class="rl-big" style="background:' + d.color + '">' + NS.sf(d.icon, { size: 44, color: '#fff', weight: 2 }) + '</span><input class="rl-name" placeholder="列表名称" value="' + esc(d.name) + '" style="color:' + d.color + '"></div>' +
                '<div class="rm-card rl-grid">' + COLORS.map(c => '<button class="rl-sw' + (c === d.color ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div>' +
                '<div class="rm-card rl-grid">' + ICONS.map(i => '<button class="rl-ib' + (i === d.icon ? ' on' : '') + '" data-i="' + i + '">' + NS.sf(i, { size: 22, weight: 1.9 }) + '</button>').join('') + '</div>' +
                (l ? '<div class="rm-card"><button class="rf-del">删除列表</button></div>' : '') + '</div>';
              const nm = U.q('.rl-name', el); nm.addEventListener('input', () => { d.name = nm.value; });
              U.qa('.rl-sw', el).forEach(b => b.addEventListener('click', () => { d.color = b.getAttribute('data-c'); draw(); }));
              U.qa('.rl-ib', el).forEach(b => b.addEventListener('click', () => { d.icon = b.getAttribute('data-i'); draw(); }));
              const del = U.q('.rf-del', el); if (del) del.addEventListener('click', () => delList(l, true));
            };
            draw();
          }
        });
      }
      function delList(l, closeSheets) {
        if (lists.length <= 1) { api.alert({ title: '无法删除', message: '至少需要保留一个列表。' }); return; }
        const n = items.filter(r => r.list === l.id).length;
        api.alert({ title: '删除“' + l.name + '”？', message: '该列表中的 ' + n + ' 项提醒事项也会被删除。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
          lists = lists.filter(x => x !== l); items = items.filter(r => r.list !== l.id);
          if (cur === l.id) cur = 's:today';
          save(); refresh();
          if (closeSheets) U.qa('.pd-sheet-wrap', api.el).forEach(w => w.remove());
          cols.show('side');
        } }] });
      }

      /* ---------- 到期提醒（实例常驻，每 15 秒检查） ---------- */
      function check() {
        const now = Date.now(); let ch = false;
        items.forEach(r => {
          if (r.done || !r.due || r.notified) return;
          if (dueAt(r) <= now) {
            r.notified = true; ch = true;
            api.notify({ title: '提醒事项 · ' + ((listOf(r.list) || {}).name || ''), body: r.title + (r.notes ? '\n' + r.notes : ''), params: { item: r.id }, sound: true });
          }
        });
        if (ch) { save(); refresh(); }
      }
      api.interval(check, 15000);
      api.timeout(check, 1200);
      api.interval(renderSide, 60000);
      refresh();
      cols.on(() => renderMain());

      return {
        onShow(params) {
          params = params || {};
          if (params.item) { const r = byId(params.item); if (r) { cur = r.list; q = ''; searchIn.value = ''; refresh(); cols.show('main'); api.timeout(() => editItem(r), 350); } }
          else if (params.list && (listOf(params.list) || smartDef(params.list))) openList(params.list);
          check();
        },
        onTerminate() { save(); }
      };
    }
  });
})();
