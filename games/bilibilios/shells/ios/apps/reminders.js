/* ===========================================================
   iOS · 提醒事项（一）：数据、首页（智能列表卡片 + 我的列表）、底部工具栏、新建/编辑列表
   存储：api.store 'lists' = [{ id, name, color, showDone }]、'items' = [{ id, list, title, notes, url, due, hasTime, flag, prio, done, doneAt, created }]
   本文件由多个独立 IIFE 块组成，靠 NS.remParts 互相引用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const RP = NS.remParts = NS.remParts || {};
  const sf = (n, o) => NS.sf(n, o);

  RP.COLORS = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#5ac8fa', '#007aff', '#5856d6', '#ff2d55', '#af52de', '#a2845e', '#8e8e93', '#e5a39b'];
  RP.SMART = [
    { id: 'today', name: '今天', color: '#007aff' }, { id: 'scheduled', name: '计划', color: '#ff3b30' },
    { id: 'all', name: '全部', color: '#5a5a5f' }, { id: 'flagged', name: '旗标', color: '#ff9500' }, { id: 'completed', name: '已完成', color: '#8e8e93' }
  ];
  RP.PRIO = [[0, '无'], [1, '低'], [2, '中'], [3, '高']];
  NS.sfDefine('rm-tray-fill', 'e:M5.6 4.5h12.8l3 9v5.5a1.5 1.5 0 0 1-1.5 1.5H4.1a1.5 1.5 0 0 1-1.5-1.5v-5.5zM4.8 13.5h4.7a2.5 2.5 0 0 0 5 0h4.7L17 6.3H7z');
  NS.sfDefine('rm-cal-fill', 'R:3.5,4.5,17,16,3.2|k:M3.5 9.6h17|K:8,13.5,1.1|K:12,13.5,1.1|K:16,13.5,1.1|K:8,17,1.1|K:12,17,1.1');

  const d0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  RP.d0 = d0;
  RP.dueInfo = function (it) {
    if (!it.due) return null;
    const d = new Date(it.due), t0 = d0(new Date()).getTime(), dd = d0(d).getTime(), diff = Math.round((dd - t0) / 864e5);
    let txt = diff === 0 ? '今天' : diff === 1 ? '明天' : diff === -1 ? '昨天' : (d.getFullYear() === new Date().getFullYear() ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate());
    if (it.hasTime) txt += ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    const overdue = !it.done && (it.hasTime ? it.due < Date.now() : dd < t0);
    return { txt, overdue, diff };
  };
  RP.seed = function () {
    const t = d0(new Date()).getTime(), H = (day, h, m) => t + day * 864e5 + (h || 0) * 36e5 + (m || 0) * 6e4;
    const lists = [{ id: 'r', name: '提醒事项', color: '#007aff' }, { id: 'work', name: '工作', color: '#ff9500' }, { id: 'shop', name: '购物清单', color: '#34c759' }, { id: 'study', name: '学习', color: '#af52de' }];
    let n = 0;
    const it = (list, title, o) => Object.assign({ id: 'i' + (++n), list, title, notes: '', url: '', due: null, hasTime: false, flag: false, prio: 0, done: false, doneAt: null, created: t - (200 - n) * 6e4 }, o || {});
    const items = [
      it('r', '交水电费', { due: H(0, 18), hasTime: true, flag: true, notes: '线上缴费，记得保存回执' }),
      it('work', '回复王经理的邮件', { due: H(0, 10), hasTime: true, prio: 2 }),
      it('work', '准备周会材料', { due: H(1, 9), hasTime: true, notes: '汇总上周数据和下周计划' }),
      it('work', '修改简历', { flag: true }),
      it('r', '预约体检', { due: H(3) }),
      it('r', '给妈妈买生日礼物', { due: H(4), flag: true, prio: 3, notes: '她说想要一条丝巾' }),
      it('r', '续交物业费', { due: H(-1) }),
      it('shop', '牛奶'), it('shop', '鸡蛋', { notes: '一盒 12 个' }), it('shop', '全麦面包'), it('shop', '苹果', { notes: '要红富士' }), it('shop', '洗衣液'),
      it('study', '读完《三体》第二部', { due: H(6) }), it('study', '背 30 个单词', { due: H(0, 21, 30), hasTime: true }), it('study', '整理读书笔记'),
      it('r', '取快递', { done: true, doneAt: t - 5 * 36e5 }), it('r', '洗车', { done: true, doneAt: t - 30 * 36e5 }), it('work', '提交报销单', { done: true, doneAt: t - 50 * 36e5 })
    ];
    return { lists, items };
  };
  /* 智能列表筛选 */
  RP.inSmart = function (sid, it) {
    const tEnd = d0(new Date()).getTime() + 864e5;
    if (sid === 'completed') return it.done;
    if (it.done) return false;
    if (sid === 'today') return !!it.due && it.due < tEnd;
    if (sid === 'scheduled') return !!it.due;
    if (sid === 'flagged') return !!it.flag;
    return true;
  };

  NS.defineApp({
    id: 'reminders', name: '提醒事项', icon: 'reminders', category: 'productivity', statusBar: 'auto',
    shortcuts: [{ title: '新提醒事项', icon: 'plus-circle-fill', action: 'new' }, { title: '今天', icon: 'calendar', action: 'today' }],
    render(view, api) {
      const seed = RP.seed();
      const R = { api, lists: api.store.get('lists', null) || seed.lists, items: api.store.get('items', null) || seed.items, edit: false };
      R.save = () => { api.store.set('lists', R.lists); api.store.set('items', R.items); };
      R.list = id => R.lists.find(l => l.id === id);
      R.uid = () => 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
      R.count = id => { const sm = RP.SMART.find(s => s.id === id); return R.items.filter(it => sm ? RP.inSmart(id, it) : it.list === id && !it.done).length; };
      const root = U.h('<div class="rm"><div class="rm-navhost"></div><div class="rm-tb"><button class="ios-btn rm-tb-new">' + sf('plus-circle-fill', { size: 23 }) + '<span>新提醒事项</span></button><button class="ios-btn rm-tb-add">添加列表</button></div></div>');
      view.appendChild(root);
      R.root = root;
      const tb = U.q('.rm-tb', root);
      R.setToolbar = (mode) => { tb.className = 'rm-tb' + (mode ? ' tb-' + mode : ''); };

      /* ---------- 首页 ---------- */
      function todayIcon() {
        const day = new Date().getDate();
        return '<svg width="19" height="19" viewBox="0 0 24 24"><rect x="3.5" y="4" width="17" height="16.5" rx="3.4" fill="#fff"/><text x="12" y="17.6" font-size="10.5" font-weight="800" text-anchor="middle" fill="#007aff" font-family="-apple-system,\'OSSim Inter\',sans-serif">' + day + '</text></svg>';
      }
      const smartIcon = id => id === 'today' ? todayIcon() : sf({ scheduled: 'rm-cal-fill', all: 'rm-tray-fill', flagged: 'flag-fill', completed: 'checkmark' }[id], { size: id === 'completed' ? 17 : 19, color: '#fff', weight: id === 'completed' ? 3.2 : 2, knock: RP.SMART.find(s => s.id === id).color });
      R.smartIcon = smartIcon;
      function paintRoot(el) {
        el.innerHTML = '';
        const q = R.query || '';
        if (q) { el.appendChild(RP.searchResults(R, q)); return; }
        el.appendChild(U.h('<div class="rm-cards' + (R.edit ? ' editing' : '') + '">' + RP.SMART.map(s => '<button class="rm-card" data-s="' + s.id + '"><div class="rm-card-top"><span class="rm-ic" style="background:' + s.color + '">' + smartIcon(s.id) + '</span>' +
          '<b>' + R.count(s.id) + '</b></div><span class="rm-card-t">' + s.name + '</span></button>').join('') + '</div>'));
        el.appendChild(U.h('<div class="rm-sec-h">我的列表</div>'));
        el.appendChild(U.h('<div class="rm-lists' + (R.edit ? ' editing' : '') + '">' + R.lists.map(l => '<div class="rm-lrow ios-pressable" data-l="' + l.id + '">' +
          '<button class="rm-ldel">' + sf('minus-circle-fill', { size: 22, color: 'var(--ios-red)', knock: '#fff' }) + '</button>' +
          '<span class="rm-lic" style="background:' + l.color + '">' + sf('list-bullet', { size: 17, color: '#fff', weight: 2.6 }) + '</span>' +
          '<div class="rm-lmain"><span class="rm-ln">' + U.esc(l.name) + '</span><span class="rm-lc">' + R.count(l.id) + '</span>' +
          '<span class="rm-chev">' + sf(R.edit ? 'info-circle' : 'chevron-right', { size: R.edit ? 22 : 14, weight: R.edit ? 1.6 : 3 }) + '</span></div></div>').join('') + '</div>'));
        if (!R.lists.length) el.appendChild(U.h('<div class="rm-empty-lists">轻点“添加列表”来创建第一个列表。</div>'));
      }
      R.refresh = function () {
        if (R.rootPage) paintRoot(R.rootPage.content);
        const top = R.nav && R.nav.top;
        if (top && top !== R.rootPage && top.spec.repaint) top.spec.repaint();
      };
      const rootSpec = {
        title: '', backLabel: '列表', bg: 'grouped', cls: 'rm-root',
        search: { placeholder: '搜索', onInput: q => { R.query = q; paintRoot(R.rootPage.content); }, onCancel: () => { R.query = ''; paintRoot(R.rootPage.content); } },
        right: [{ text: '编辑', onTap: () => toggleEdit() }],
        render(el, page) {
          R.rootPage = page;
          paintRoot(el);
          U.on(el, 'click', '.rm-card', (e, c) => { if (!R.edit) R.openList(c.getAttribute('data-s')); });
          U.on(el, 'click', '.rm-lrow', (e, r) => {
            const id = r.getAttribute('data-l');
            if (e.target.closest('.rm-ldel')) { deleteList(id); return; }
            if (R.edit) { listSheet(R.list(id)); return; }
            R.openList(id);
          });
        },
        onShow() { R.setToolbar(''); paintRoot(R.rootPage.content); }
      };
      function toggleEdit() {
        R.edit = !R.edit;
        R.rootPage.setRight([{ text: R.edit ? '完成' : '编辑', bold: R.edit, onTap: () => toggleEdit() }]);
        root.classList.toggle('rm-editing', R.edit);
        paintRoot(R.rootPage.content);
      }
      function deleteList(id) {
        const l = R.list(id), n = R.items.filter(i => i.list === id).length;
        api.alert({ title: '删除“' + l.name + '”？', message: n ? '这将删除此列表中的全部 ' + n + ' 个提醒事项。' : '此列表中没有提醒事项。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
          R.lists = R.lists.filter(x => x.id !== id); R.items = R.items.filter(i => i.list !== id); R.save(); R.refresh();
          if (R.nav.top !== R.rootPage) R.nav.popToRoot();
        } }] });
      }
      R.deleteList = deleteList;

      /* ---------- 新建/编辑列表 ---------- */
      function listSheet(l) {
        const isNew = !l;
        const D = { name: l ? l.name : '', color: l ? l.color : RP.COLORS[5] };
        let sh = null, el = null;
        const sync = () => {
          if (!el) return;
          U.q('.rm-ls-ic', el).style.background = D.color;
          U.q('.rm-ls-name', el).style.color = D.color;
          U.qa('.rm-ls-c', el).forEach(c => c.classList.toggle('on', c.getAttribute('data-c') === D.color));
          if (sh) { const b = U.q('.nb-right .ios-btn', sh.wrap); if (b) b.disabled = !D.name.trim(); }
        };
        sh = api.ui.sheet({
          title: isNew ? '新建列表' : '列表信息', cls: 'grouped rm-lsheet', left: [{ text: '取消' }],
          right: [{ text: '完成', bold: true, onTap: (e, b, s) => {
            const name = D.name.trim(); if (!name) return;
            if (isNew) R.lists.push({ id: 'l' + Date.now().toString(36), name, color: D.color });
            else { l.name = name; l.color = D.color; }
            R.save(); R.refresh(); s.close();
          } }],
          render(el0) {
            el = el0;
            el.innerHTML = '<div class="rm-ls"><div class="rm-ls-card"><span class="rm-ls-ic">' + sf('list-bullet', { size: 46, color: '#fff', weight: 2.6 }) + '</span>' +
              '<input class="rm-ls-name" placeholder="列表名称" maxlength="40" autocomplete="off"></div>' +
              '<div class="rm-ls-colors">' + RP.COLORS.map(c => '<button class="rm-ls-c" data-c="' + c + '" style="--c:' + c + '"></button>').join('') + '</div></div>';
            const inp = U.q('.rm-ls-name', el);
            inp.value = D.name;
            inp.addEventListener('input', () => { D.name = inp.value; sync(); });
            U.on(el, 'click', '.rm-ls-c', (e, c) => { D.color = c.getAttribute('data-c'); sync(); });
            if (isNew) setTimeout(() => inp.focus(), 500);
          }
        });
        sync();
      }
      R.listSheet = listSheet;

      /* ---------- 工具栏 ---------- */
      U.q('.rm-tb-add', tb).addEventListener('click', () => listSheet(null));
      U.q('.rm-tb-new', tb).addEventListener('click', () => {
        const top = R.nav.top;
        if (top && top.spec.addNew) top.spec.addNew(); else R.detailSheet(null, { list: (R.lists[0] || {}).id });
      });

      RP.listParts(R);
      RP.detailParts(R);
      R.nav = api.ui.nav(U.q('.rm-navhost', root), rootSpec, { onPop: p => { if (p === R.rootPage) { R.setToolbar(''); paintRoot(R.rootPage.content); } } });
      R.setToolbar('');
      return {
        onShow() { R.refresh(); },
        onAction(a) {
          if (a === 'new') { if (R.nav.stack.length > 1) R.nav.popToRoot(); R.detailSheet(null, { list: (R.lists[0] || {}).id }); }
          if (a === 'today') { if (R.nav.stack.length > 1) R.nav.popToRoot(); setTimeout(() => R.openList('today'), 450); }
        }
      };
    }
  });
})();

/* ===========================================================
   iOS · 提醒事项（二）：列表页（自定义列表 + 五个智能列表）——勾选动画、行内编辑、底部"新提醒事项"行、左滑操作、⋯ 菜单
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const RP = NS.remParts;
  const sf = (n, o) => NS.sf(n, o);
  const ACT_W = 74;

  RP.rowHTML = function (R, it, o) {
    o = o || {};
    const l = R.list(it.list) || { color: '#007aff', name: '' };
    const di = RP.dueInfo(it);
    const meta = [];
    if (di) meta.push('<span class="' + (di.overdue ? 'od' : '') + '">' + di.txt + '</span>');
    if (o.showList) meta.push('<span class="rm-rl" style="color:' + l.color + '">' + U.esc(l.name) + '</span>');
    const done = it.done || o.checked;
    return '<div class="rm-row' + (it.done ? ' is-done' : '') + '" data-id="' + it.id + '"><div class="rm-acts"><button data-a="info">详细信息</button><button data-a="flag">' + (it.flag ? '取消旗标' : '旗标') + '</button><button data-a="del">删除</button></div>' +
      '<div class="rm-swipe"><button class="rm-ck' + (done ? ' on' : '') + '" style="--lc:' + l.color + '"><i></i></button>' +
      '<div class="rm-rmain"><div class="rm-rt">' + (it.prio ? '<em style="color:' + l.color + '">' + '!'.repeat(it.prio) + '</em> ' : '') + '<span class="rm-tt">' + U.esc(it.title) + '</span></div>' +
      (it.notes ? '<div class="rm-rn">' + U.esc(it.notes) + '</div>' : '') + (meta.length ? '<div class="rm-rd">' + meta.join('<i>·</i>') + '</div>' : '') +
      (it.url ? '<div class="rm-ru">' + U.esc(it.url) + '</div>' : '') + '</div>' +
      (it.flag ? '<span class="rm-flag">' + sf('flag-fill', { size: 16, color: '#ff9500' }) + '</span>' : '') +
      '<button class="rm-info">' + sf('info-circle', { size: 22, weight: 1.6 }) + '</button></div></div>';
  };

  RP.listParts = function (R) {
    const { api } = R;
    R.openList = function (id) {
      const sm = RP.SMART.find(s => s.id === id), l = sm ? null : R.list(id);
      if (!sm && !l) return;
      const color = sm ? sm.color : l.color;
      const pending = {}; // 刚勾选、等待淡出的条目
      let page = null, box = null, newIn = null, editing = null;
      function sections() {
        const now = Date.now(), t0 = RP.d0(new Date()).getTime();
        const vis = it => (l ? it.list === id && (!it.done || l.showDone) : RP.inSmart(id, it)) || pending[it.id];
        const arr = R.items.filter(vis);
        const byCreated = (a, b) => (a.done - b.done) || (a.created - b.created);
        const byDue = (a, b) => (a.due - b.due) || (a.created - b.created);
        if (l) return [{ items: arr.sort(byCreated) }];
        if (id === 'today') {
          const S = [['已过期', it => RP.d0(it.due).getTime() < t0], ['全天', it => !it.hasTime], ['上午', it => new Date(it.due).getHours() < 12], ['下午', it => new Date(it.due).getHours() < 18], ['今晚', () => true]];
          const used = new Set();
          return S.map(s => { const items = arr.filter(it => !used.has(it.id) && s[1](it)).sort(byDue); items.forEach(it => used.add(it.id)); return { head: s[0], items, red: s[0] === '已过期' }; }).filter(s => s.items.length);
        }
        if (id === 'scheduled') {
          const g = new Map();
          arr.sort(byDue).forEach(it => {
            const dd = RP.d0(it.due).getTime(), diff = Math.round((dd - t0) / 864e5);
            const k = diff < 0 ? '已过期' : diff === 0 ? '今天' : diff === 1 ? '明天' : (new Date(dd).getMonth() + 1) + '月' + new Date(dd).getDate() + '日 ' + U.WD_L[new Date(dd).getDay()];
            if (!g.has(k)) g.set(k, []); g.get(k).push(it);
          });
          return Array.from(g, ([head, items]) => ({ head, items, red: head === '已过期' }));
        }
        if (id === 'all' || id === 'completed') {
          return R.lists.map(x => ({ head: x.name, color: x.color, items: arr.filter(it => it.list === x.id).sort(id === 'completed' ? (a, b) => (b.doneAt || 0) - (a.doneAt || 0) : byCreated) })).filter(s => s.items.length);
        }
        return [{ items: arr.sort(byCreated) }];
      }
      function paint() {
        if (!box) return;
        const secs = sections(), showList = !l && id !== 'all' && id !== 'completed';
        const total = secs.reduce((n, s) => n + s.items.length, 0);
        box.innerHTML = secs.map(s => (s.head ? '<div class="rm-sh' + (s.red ? ' red' : '') + '"' + (s.color ? ' style="color:' + s.color + '"' : '') + '>' + U.esc(s.head) + '</div>' : '') +
          '<div class="rm-items">' + s.items.map(it => RP.rowHTML(R, it, { showList, checked: pending[it.id] === 'on' })).join('') + '</div>').join('') +
          (total ? '' : '<div class="rm-empty">' + (id === 'completed' ? '没有已完成的提醒事项' : sm ? '没有提醒事项' : '没有提醒事项') + '</div>');
        if (l && l.showDone === undefined) l.showDone = false;
      }
      function newDefaults() {
        const d = { list: l ? l.id : (R.lists[0] || {}).id };
        if (id === 'today' || id === 'scheduled') d.due = RP.d0(new Date()).getTime();
        if (id === 'flagged') d.flag = true;
        return d;
      }
      function addItem(title, after) {
        const d = newDefaults();
        if (!d.list) { api.alert({ title: '没有列表', message: '请先添加一个列表。' }); return null; }
        const it = Object.assign({ id: R.uid(), list: d.list, title, notes: '', url: '', due: d.due || null, hasTime: false, flag: !!d.flag, prio: 0, done: false, doneAt: null, created: Date.now() }, {});
        if (after) { const i = R.items.indexOf(after); it.created = after.created + 1; R.items.splice(i + 1, 0, it); } else R.items.push(it);
        R.save();
        return it;
      }
      const spec = {
        title: sm ? sm.name : l.name, large: true, bg: 'plain', cls: 'rm-lpage',
        right: rightBtns(),
        render(el, pg) {
          page = pg;
          const lt = U.q('.ios-large-title', pg.el); if (lt) lt.style.color = color;
          U.q('.nb-title', pg.el).style.color = color;
          el.innerHTML = '<div class="rm-box"></div>' + (id === 'completed' ? '' : '<div class="rm-newrow"><span class="rm-ck ghost" style="--lc:' + color + '"><i></i></span><input class="rm-newin" placeholder="新提醒事项" enterkeyhint="next" autocomplete="off"></div>');
          box = U.q('.rm-box', el); newIn = U.q('.rm-newin', el);
          paint();
          bind(el);
        },
        onShow() { R.setToolbar(id === 'completed' ? 'none' : 'list'); },
        repaint: () => paint(),
        addNew() { if (newIn) { newIn.scrollIntoView({ block: 'center' }); newIn.focus(); } }
      };
      function rightBtns() {
        if (editing) return [{ text: '完成', bold: true, onTap: () => { const t = editing && editing.querySelector('.rm-tt'); t && t.blur(); } }];
        if (l) return [{ icon: 'ellipsis-circle', size: 25, onTap: (e, el) => listMenu(el) }];
        if (id === 'completed') return [{ text: '清除', onTap: () => clearDone() }];
        return [];
      }
      function listMenu(anchor) {
        api.sheet({ menu: true, anchor, items: [
          { text: '显示列表信息', icon: 'info-circle', onTap: () => R.listSheet(l) },
          { text: l.showDone ? '隐藏已完成' : '显示已完成', icon: l.showDone ? 'eye-slash' : 'eye', onTap: () => { l.showDone = !l.showDone; R.save(); paint(); } },
          { text: '删除列表', icon: 'trash', style: 'destructive', sep: true, onTap: () => R.deleteList(l.id) }
        ] });
      }
      function clearDone() {
        const n = R.items.filter(it => it.done).length;
        if (!n) { api.alert({ title: '没有已完成的提醒事项' }); return; }
        api.sheet({ message: '将删除全部 ' + n + ' 个已完成的提醒事项，此操作无法撤销。', items: [{ text: '删除 ' + n + ' 个已完成的提醒事项', style: 'destructive', onTap: () => { R.items = R.items.filter(it => !it.done); R.save(); R.refresh(); } }] });
      }
      R.curListRepaint = paint;

      function bind(el) {
        const find = n => { const r = n.closest('.rm-row'); return r ? { r, it: R.items.find(x => x.id === r.getAttribute('data-id')) } : {}; };
        /* 勾选 */
        U.on(el, 'click', '.rm-ck:not(.ghost)', (e, b) => {
          const { r, it } = find(b); if (!it) return;
          NS.haptic(8);
          if (it.done) { it.done = false; it.doneAt = null; R.save(); paint(); return; }
          if (pending[it.id]) { clearTimeout(pending[it.id + ':t']); delete pending[it.id]; delete pending[it.id + ':t']; b.classList.remove('on'); return; }
          pending[it.id] = 'on'; b.classList.add('on');
          pending[it.id + ':t'] = setTimeout(() => {
            it.done = true; it.doneAt = Date.now(); R.save();
            const stays = l ? l.showDone : id === 'completed';
            const row = box.querySelector('.rm-row[data-id="' + it.id + '"]');
            const fin = () => { delete pending[it.id]; delete pending[it.id + ':t']; paint(); };
            if (row && !stays) { row.style.height = row.offsetHeight + 'px'; row.classList.add('rm-out'); requestAnimationFrame(() => { row.style.height = '0px'; }); setTimeout(fin, 380); } else fin();
          }, 1000);
        });
        /* 行内编辑标题 */
        U.on(el, 'click', '.rm-tt', (e, t) => {
          if (swiped) { closeSwipe(); return; }
          const { r, it } = find(t); if (!it || it.done) return;
          startEdit(r, it, t);
        });
        U.on(el, 'click', '.rm-rmain', (e, m) => { if (e.target.closest('.rm-tt')) return; if (swiped) { closeSwipe(); return; } const { r, it } = find(m); if (it && !it.done) startEdit(r, it, m.querySelector('.rm-tt')); });
        U.on(el, 'click', '.rm-info', (e, b) => { const { it } = find(b); if (it) { const t = editing && editing.querySelector('.rm-tt'); t && t.blur(); R.detailSheet(it); } });
        /* 左滑按钮 */
        U.on(el, 'click', '.rm-acts button', (e, b) => {
          const { it } = find(b); if (!it) return;
          const a = b.getAttribute('data-a');
          closeSwipe(true);
          if (a === 'info') R.detailSheet(it);
          if (a === 'flag') { it.flag = !it.flag; R.save(); paint(); }
          if (a === 'del') removeItem(it);
        });
        /* 底部新提醒事项行 */
        if (newIn) {
          const commit = keep => { const v = newIn.value.trim(); if (!v) return; addItem(v); newIn.value = ''; paint(); if (keep) newIn.focus(); };
          newIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(true); } });
          newIn.addEventListener('blur', () => commit(false));
          newIn.addEventListener('focus', () => closeSwipe());
        }
        /* 左滑 */
        let swiped = null;
        function closeSwipe(instant) { if (!swiped) return; const s = swiped.querySelector('.rm-swipe'); s.style.transition = instant ? 'none' : ''; s.style.transform = ''; swiped.classList.remove('open'); swiped = null; }
        api.pan(el, {
          axis: 'x',
          filter: e => !!e.target.closest('.rm-row') && !e.target.closest('[contenteditable="true"]'),
          start(p, e) { this.row = e.target.closest('.rm-row'); if (swiped && swiped !== this.row) closeSwipe(); this.base = this.row.classList.contains('open') ? -ACT_W * 3 : 0; this.sw = this.row.querySelector('.rm-swipe'); this.sw.style.transition = 'none'; this.row.classList.add('swiping'); },
          move(p) { let x = Math.min(0, this.base + p.dx); const W = this.row.offsetWidth; if (x < -ACT_W * 3) x = -ACT_W * 3 + NS.rubberBand(x + ACT_W * 3, 0, 0, W) * 1; this.sw.style.transform = 'translateX(' + Math.max(-W, x) + 'px)'; this.x = x; },
          end(p) {
            const W = this.row.offsetWidth, x = this.x || 0, row = this.row;
            this.sw.style.transition = '';
            setTimeout(() => row.classList.remove('swiping'), 340);
            if (x < -W * 0.62) { const { it } = find(this.row); this.sw.style.transform = 'translateX(' + (-W) + 'px)'; setTimeout(() => removeItem(it), 200); swiped = null; return; }
            if (x < -60 || p.vx < -400) { this.sw.style.transform = 'translateX(' + (-ACT_W * 3) + 'px)'; this.row.classList.add('open'); swiped = this.row; }
            else { this.sw.style.transform = ''; this.row.classList.remove('open'); if (swiped === this.row) swiped = null; }
          }
        });
      }
      function removeItem(it) {
        if (!it) return;
        R.items = R.items.filter(x => x.id !== it.id); R.save();
        const row = box.querySelector('.rm-row[data-id="' + it.id + '"]');
        if (row) { row.style.height = row.offsetHeight + 'px'; row.classList.add('rm-out'); requestAnimationFrame(() => { row.style.height = '0px'; }); setTimeout(paint, 330); } else paint();
      }
      function startEdit(row, it, t) {
        if (editing === row) return;
        t.contentEditable = 'true'; t.spellcheck = false;
        if (!t._guard && OSSim.web && OSSim.web.guardEditable) t._guard = OSSim.web.guardEditable(t, { plain: true });   // 粘贴/拖入只插纯文字（不带远程图片）
        row.classList.add('editing'); editing = row;
        page.setRight(rightBtns());
        t.focus();
        const sel = window.getSelection(); sel.selectAllChildren(t); sel.collapseToEnd();
        const finish = () => {
          t.removeEventListener('blur', finish); t.removeEventListener('keydown', key);
          t.contentEditable = 'false'; setTimeout(() => row.classList.remove('editing'), 260); editing = null; page.setRight(rightBtns());
          const v = t.textContent.trim();
          if (!v) { removeItem(it); return; }
          if (v !== it.title) { it.title = v; R.save(); }
        };
        const key = e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const v = t.textContent.trim(); finish();
            if (v && id !== 'completed') { const n = addItem('', it); n.title = ''; paint(); const nr = box.querySelector('.rm-row[data-id="' + n.id + '"]'); if (nr) startEdit(nr, n, nr.querySelector('.rm-tt')); }
          }
        };
        t.addEventListener('blur', finish); t.addEventListener('keydown', key);
      }
      R.nav.push(spec);
      R.setToolbar(id === 'completed' ? 'none' : 'list');
    };
  };
})();

/* ===========================================================
   iOS · 提醒事项（三）：详细信息/新提醒事项卡片（日期、时间、旗标、优先级、列表）、搜索结果
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const RP = NS.remParts;
  const sf = (n, o) => NS.sf(n, o);
  const IH = 34;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];

  RP.detailParts = function (R) {
    const { api } = R;
    R.detailSheet = function (it, defs) {
      const isNew = !it;
      defs = defs || {};
      const D = it ? Object.assign({}, it) : { title: '', notes: '', url: '', due: defs.due || null, hasTime: false, flag: !!defs.flag, prio: 0, list: defs.list || (R.lists[0] || {}).id };
      let open = null, el = null, sh = null;
      const ic = (name, bg) => '<span class="rd-ic" style="background:' + bg + '">' + sf(name, { size: 17, color: '#fff', weight: 2.2, knock: bg }) + '</span>';
      sh = api.ui.sheet({
        title: isNew ? '新提醒事项' : '详细信息', cls: 'grouped rm-dsheet', left: [{ text: '取消' }],
        right: [{ text: isNew ? '添加' : '完成', bold: true, onTap: (e, b, s) => { if (!D.title.trim()) return; save(); s.close(); } }],
        render(el0) {
          el = el0;
          el.innerHTML = '<div class="rd">' +
            '<div class="rd-g"><input class="rd-in rd-title" data-f="title" placeholder="标题" autocomplete="off"><textarea class="rd-in rd-notes" data-f="notes" placeholder="备注"></textarea><input class="rd-in" data-f="url" placeholder="URL" autocomplete="off"></div>' +
            '<div class="rd-g"><div class="rd-r" data-r="date">' + ic('rm-cal-fill', '#ff3b30') + '<div class="rd-m"><b>日期</b><small></small></div><span class="rd-tg" data-t="date"></span></div><div class="rd-pick" data-p="date"></div>' +
            '<div class="rd-r" data-r="time">' + ic('clock-fill', '#007aff') + '<div class="rd-m"><b>时间</b><small></small></div><span class="rd-tg" data-t="time"></span></div><div class="rd-pick" data-p="time"></div></div>' +
            '<div class="rd-g"><div class="rd-r">' + ic('flag-fill', '#ff9500') + '<div class="rd-m"><b>旗标</b></div><span class="rd-tg" data-t="flag"></span></div></div>' +
            '<div class="rd-g"><div class="rd-r rd-tap" data-m="prio">' + '<span class="rd-ic" style="background:#ff3b30"><b class="rd-bang">!</b></span>' + '<div class="rd-m"><b>优先级</b></div><em></em>' + sf('chevron-up-down', { size: 14, weight: 2.2 }) + '</div>' +
            '<div class="rd-r rd-tap" data-m="list"><span class="rd-ic rd-lic"></span><div class="rd-m"><b>列表</b></div><em></em>' + sf('chevron-up-down', { size: 14, weight: 2.2 }) + '</div></div>' +
            (isNew ? '' : '<div class="rd-g"><button class="rd-del">删除提醒事项</button></div>') + '</div>';
          U.qa('[data-f]', el).forEach(i => { i.value = D[i.getAttribute('data-f')] || ''; i.addEventListener('input', () => { D[i.getAttribute('data-f')] = i.value; sync(); }); });
          const tgs = {
            date: api.ui.toggle(!!D.due, v => { if (v) { D.due = D.due || RP.d0(new Date()).getTime(); open = 'date'; } else { D.due = null; D.hasTime = false; open = null; } paint(); }),
            time: api.ui.toggle(!!D.hasTime, v => {
              if (v) { if (!D.due) D.due = RP.d0(new Date()).getTime(); const x = new Date(D.due); if (!D.hasTime) x.setHours(new Date().getHours() + 1, 0, 0, 0); D.due = x.getTime(); D.hasTime = true; open = 'time'; }
              else { D.hasTime = false; D.due = D.due ? RP.d0(D.due).getTime() : null; if (open === 'time') open = null; }
              paint();
            }),
            flag: api.ui.toggle(!!D.flag, v => { D.flag = v; })
          };
          Object.keys(tgs).forEach(k => U.q('[data-t=' + k + ']', el).appendChild(tgs[k].el));
          el._tgs = tgs;
          U.on(el, 'click', '.rd-r[data-r]', (e, r) => { if (e.target.closest('.ios-switch')) return; const k = r.getAttribute('data-r'); if ((k === 'date' && D.due) || (k === 'time' && D.hasTime)) { open = open === k ? null : k; paint(); } });
          U.on(el, 'click', '.rd-tap', (e, r) => menu(r.getAttribute('data-m'), r));
          U.on(el, 'click', '.rd-del', () => api.sheet({ items: [{ text: '删除提醒事项', style: 'destructive', onTap: () => { R.items = R.items.filter(x => x.id !== it.id); R.save(); R.refresh(); sh.close(); } }] }));
          paint();
          if (isNew) setTimeout(() => { const t = U.q('.rd-title', el); t && t.focus(); }, 500);
        }
      });
      sync();
      function sync() { if (!sh) return; const b = U.q('.nb-right .ios-btn', sh.wrap); if (b) b.disabled = !String(D.title || '').trim(); }
      function paint() {
        if (!el) return;
        const di = D.due ? RP.dueInfo({ due: D.due, hasTime: false, done: true }) : null;
        U.q('[data-r=date] small', el).textContent = di ? (di.diff === 0 ? '今天 · ' : di.diff === 1 ? '明天 · ' : di.diff === -1 ? '昨天 · ' : '') + new Date(D.due).getFullYear() + '年' + (new Date(D.due).getMonth() + 1) + '月' + new Date(D.due).getDate() + '日' : '';
        U.q('[data-r=time] small', el).textContent = D.hasTime ? U.pad(new Date(D.due).getHours()) + ':' + U.pad(new Date(D.due).getMinutes()) : '';
        U.q('[data-r=date]', el).classList.toggle('has', !!D.due); U.q('[data-r=time]', el).classList.toggle('has', !!D.hasTime);
        if (el._tgs) { el._tgs.date.set(!!D.due); el._tgs.time.set(!!D.hasTime); }
        U.q('[data-m=prio] em', el).textContent = RP.PRIO.find(p => p[0] === (D.prio || 0))[1];
        const l = R.list(D.list) || { name: '—', color: '#8e8e93' };
        U.q('[data-m=list] em', el).textContent = l.name;
        const lic = U.q('.rd-lic', el); lic.style.background = l.color; lic.innerHTML = sf('list-bullet', { size: 16, color: '#fff', weight: 2.6 });
        U.qa('.rd-pick', el).forEach(pk => {
          const k = pk.getAttribute('data-p'), want = open === k && (k === 'date' ? !!D.due : D.hasTime);
          if (!!pk._on === want) { if (want && k === 'date') datePick(pk); return; }
          pk._on = want; pk.classList.toggle('on', want); pk.innerHTML = '';
          if (want) (k === 'date' ? datePick : timePick)(pk);
        });
        sync();
      }
      function datePick(pk) {
        const cur = new Date(D.due);
        if (!pk._vm) pk._vm = new Date(cur.getFullYear(), cur.getMonth(), 1);
        const vm = pk._vm, y = vm.getFullYear(), m = vm.getMonth(), off = vm.getDay(), n = new Date(y, m + 1, 0).getDate(), today = new Date();
        let h = '<div class="dp-h"><b>' + y + '年' + (m + 1) + '月</b><span><button class="ios-btn" data-mv="-1">' + sf('chevron-left', { size: 18, weight: 2.6 }) + '</button><button class="ios-btn" data-mv="1">' + sf('chevron-right', { size: 18, weight: 2.6 }) + '</button></span></div>' +
          '<div class="dp-wk">' + WD.map(w => '<i>' + w + '</i>').join('') + '</div><div class="dp-g">';
        for (let i = 0; i < off; i++) h += '<i></i>';
        const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        for (let d = 1; d <= n; d++) { const dd = new Date(y, m, d); h += '<button class="dp-d' + (same(dd, cur) ? ' sel' : '') + (same(dd, today) ? ' td' : '') + '" data-d="' + d + '">' + d + '</button>'; }
        pk.innerHTML = h + '</div>';
        if (!pk._bound) {
          pk._bound = true;
          U.on(pk, 'click', '[data-mv]', (e, b) => { pk._vm = new Date(pk._vm.getFullYear(), pk._vm.getMonth() + +b.getAttribute('data-mv'), 1); datePick(pk); });
          U.on(pk, 'click', '.dp-d', (e, b) => { const x = new Date(D.due); x.setFullYear(pk._vm.getFullYear(), pk._vm.getMonth(), +b.getAttribute('data-d')); D.due = x.getTime(); paint(); });
        }
      }
      function timePick(pk) {
        const t = new Date(D.due);
        const col = (c, n, step) => { let h = '<div class="tp-col ios-scroll" data-c="' + c + '" data-snap="y"><div class="tp-list">'; for (let i = 0; i < n; i += step) h += '<div class="tp-it">' + U.pad(i) + '</div>'; return h + '</div></div>'; };
        pk.innerHTML = '<div class="tp"><div class="tp-band"></div>' + col('h', 24, 1) + '<div class="tp-sep">:</div>' + col('m', 60, 5) + '</div>';
        const cols = U.qa('.tp-col', pk);
        requestAnimationFrame(() => { cols[0].scrollTop = t.getHours() * IH; cols[1].scrollTop = Math.round(t.getMinutes() / 5) % 12 * IH; });
        cols.forEach(c => {
          let tm = 0;
          c.addEventListener('scroll', () => {
            clearTimeout(tm);
            tm = setTimeout(() => {
              const idx = Math.round(c.scrollTop / IH), x = new Date(D.due);
              if (c.getAttribute('data-c') === 'h') x.setHours(U.clamp(idx, 0, 23)); else x.setMinutes(U.clamp(idx, 0, 11) * 5);
              D.due = x.getTime();
              U.q('[data-r=time] small', el).textContent = U.pad(x.getHours()) + ':' + U.pad(x.getMinutes());
            }, 140);
          }, { passive: true });
          U.on(c, 'click', '.tp-it', (e, itEl) => c.scrollTo({ top: Array.from(itEl.parentNode.children).indexOf(itEl) * IH, behavior: 'smooth' }));
        });
      }
      function menu(m, row) {
        const items = m === 'prio' ? RP.PRIO.map(p => ({ text: p[1], checked: (D.prio || 0) === p[0], onTap: () => { D.prio = p[0]; paint(); } }))
          : R.lists.map(l => ({ text: l.name, checked: D.list === l.id, onTap: () => { D.list = l.id; paint(); } }));
        api.sheet({ menu: true, anchor: U.q('em', row), items });
      }
      function save() {
        const o = { title: D.title.trim(), notes: (D.notes || '').trim(), url: (D.url || '').trim(), due: D.due || null, hasTime: !!(D.due && D.hasTime), flag: !!D.flag, prio: D.prio || 0, list: D.list };
        if (isNew) {
          if (!o.list) { api.alert({ title: '没有列表', message: '请先添加一个列表。' }); return; }
          R.items.push(Object.assign({ id: R.uid(), done: false, doneAt: null, created: Date.now() }, o));
        } else Object.assign(it, o);
        R.save(); R.refresh();
      }
    };

    /* ---------- 搜索结果 ---------- */
    RP.searchResults = function (R2, q) {
      const wrap = U.h('<div class="rm-search"></div>');
      const hits = R.items.filter(it => [it.title, it.notes].some(s => s && s.indexOf(q) >= 0));
      if (!hits.length) { wrap.innerHTML = '<div class="rm-empty">没有找到“' + U.esc(q) + '”</div>'; return wrap; }
      wrap.innerHTML = R.lists.map(l => {
        const arr = hits.filter(it => it.list === l.id).sort((a, b) => (a.done - b.done) || (a.created - b.created));
        return arr.length ? '<div class="rm-sh" style="color:' + l.color + '">' + U.esc(l.name) + '</div><div class="rm-items rm-card-list">' + arr.map(it => RP.rowHTML(R, it)).join('') + '</div>' : '';
      }).join('');
      U.on(wrap, 'click', '.rm-row', (e, r) => {
        const it = R.items.find(x => x.id === r.getAttribute('data-id')); if (!it) return;
        if (e.target.closest('.rm-ck')) { it.done = !it.done; it.doneAt = it.done ? Date.now() : null; R.save(); r.querySelector('.rm-ck').classList.toggle('on', it.done); r.classList.toggle('is-done', it.done); return; }
        R.detailSheet(it);
      });
      return wrap;
    };
  };
})();
