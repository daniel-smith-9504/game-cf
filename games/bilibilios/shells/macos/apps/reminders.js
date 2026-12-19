/* ===========================================================
   macOS 应用 · 提醒事项（智能列表方块 + 我的列表；勾选完成、新建、旗标、到期日；持久化）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid, fmtDate } = OSSim.u;
  const DAY = 864e5;
  const sod = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  function seed() {
    const t = sod();
    const r = (title, list, o) => Object.assign({ id: uid('r'), title, list, done: false, flag: false, due: null, note: '' }, o || {});
    return {
      lists: [{ id: 'rem', name: '提醒事项', c: '#007aff', ic: 'list-bullet' }, { id: 'work', name: '工作', c: '#ff9500', ic: 'doc' }, { id: 'home', name: '家庭', c: '#34c759', ic: 'house' }],
      items: [r('给妈妈打电话', 'rem', { due: t + 19 * 36e5 }), r('买牛奶', 'home', { due: t + 18 * 36e5, note: '全脂 2 盒' }), r('提交报销单', 'work', { due: t - DAY + 17 * 36e5, flag: true }),
        r('准备季度总结 PPT', 'work', { due: t + 4 * DAY }), r('预约体检', 'rem', { flag: true }), r('交水电费', 'home', { due: t + 2 * DAY }), r('还图书馆的书', 'rem', { due: t + 6 * DAY }),
        r('整理衣柜', 'home'), r('回复设计稿反馈', 'work', { done: true }), r('订周末火车票', 'rem', { done: true })]
    };
  }

  NS.defineApp({
    id: 'reminders', name: '提醒事项', icon: 'reminders', bundle: '提醒事项.app', procName: 'Reminders', keywords: 'reminders 提醒 待办 todo',
    titlebar: 'toolbar', sidebar: 236, w: 820, h: 560, minW: 560, minH: 340, single: true,
    about: { version: '7.0', build: '2219' },
    init(S) {
      const st = S.appStore('reminders');
      S.remindersOpen = () => { const d = st.get('data', null) || seed(); return d.items.filter(x => !x.done).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)).map(x => x.title); };
    },
    menus(api, S) {
      const R = api.rm, has = !!(R && api.win);
      return [
        { title: '文件', items: [{ label: '新建提醒事项', key: '⌘N', disabled: !has, action: () => R.add() }, { label: '新建列表', key: '⇧⌘N', disabled: !has, action: () => R.newList() }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        S.stdEditMenu(['-', { label: '删除', disabled: !has || !R.sel, action: () => R.del() }]),
        { title: '显示', items: [{ label: has && R.showDone ? '隐藏已完成' : '显示已完成', key: '⇧⌘H', disabled: !has, action: () => R.toggleDone() }, '-', { label: '今天', disabled: !has, action: () => R.go('today') }, { label: '计划', disabled: !has, action: () => R.go('sched') }, { label: '全部', disabled: !has, action: () => R.go('all') }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let data = store.get('data', null); if (!data) { data = seed(); store.set('data', data); }
      const R = api.rm = { view: 'rem', sel: null, showDone: false };
      const save = () => store.set('data', data);
      const SMART = [['today', '今天', 'calendar-today', '#007aff'], ['sched', '计划', 'calendar', '#ff3b30'], ['all', '全部', 'inbox', '#5b5b60'], ['flag', '旗标', 'flag-fill', '#ff9500'], ['done', '已完成', 'check', '#8e8e93']];
      api.toolbar.innerHTML = '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button><button class="mx-tbtn" data-a="done" title="显示已完成">' + NS.sym('ellipsis-circle') + '</button><button class="mx-tbtn" data-a="add" title="新建提醒事项">' + NS.sym('plus') + '</button>';
      body.innerHTML = '<div class="mx-sidebar rm-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div><div class="rm-tiles"></div><div class="mx-sb-head">我的列表</div><div class="rm-lists"></div><div class="rm-addl">' + NS.sym('plus') + ' 添加列表</div></div>' +
        '<div class="mx-main rm-main"><div class="rm-head"><h1></h1><span class="rm-count"></span></div><div class="rm-items"></div></div>';
      const tiles = body.querySelector('.rm-tiles'), lists = body.querySelector('.rm-lists'), items = body.querySelector('.rm-items'), head = body.querySelector('.rm-head h1'), cnt = body.querySelector('.rm-count');
      const search = body.querySelector('.rm-sb input');
      const t0 = sod();
      const match = {
        today: x => !x.done && x.due && x.due < t0 + DAY, sched: x => !x.done && x.due, all: x => !x.done, flag: x => !x.done && x.flag, done: x => x.done
      };
      const listOf = x => data.lists.find(l => l.id === x.list) || data.lists[0];
      function filtered() {
        let arr;
        if (R.q) arr = data.items.filter(x => x.title.indexOf(R.q) >= 0);
        else if (match[R.view]) arr = data.items.filter(match[R.view]).concat(R.showDone && R.view !== 'done' ? data.items.filter(x => x.done && (R.view === 'all' || match[R.view](Object.assign({}, x, { done: false })))) : []);
        else arr = data.items.filter(x => x.list === R.view && (!x.done || R.showDone));
        return arr.sort((a, b) => (a.done - b.done) || (a.due || 9e15) - (b.due || 9e15));
      }
      function render() {
        tiles.innerHTML = SMART.map(([k, n, ic, c]) => '<div class="rm-tile' + (R.view === k ? ' mx-sel' : '') + '" data-v="' + k + '"><span class="rm-ti" style="background:' + c + '">' + NS.symSvg(ic, 15) + '</span><b>' + (k === 'done' ? '' : data.items.filter(match[k]).length) + '</b><span class="rm-tn">' + n + '</span></div>').join('');
        lists.innerHTML = data.lists.map(l => '<div class="mx-sb-item rm-l' + (R.view === l.id ? ' mx-sel' : '') + '" data-v="' + l.id + '"><span class="rm-li" style="background:' + l.c + '">' + NS.symSvg(l.ic, 12) + '</span><span class="mx-sb-label">' + esc(l.name) + '</span><span class="mx-sb-count">' + data.items.filter(x => x.list === l.id && !x.done).length + '</span></div>').join('');
        const sm = SMART.find(s => s[0] === R.view), l = data.lists.find(x => x.id === R.view);
        const color = R.q ? 'var(--mx-text)' : sm ? sm[3] : l.c;
        head.textContent = R.q ? '"' + R.q + '"的结果' : sm ? sm[1] : l.name; head.style.color = color;
        const arr = filtered();
        cnt.textContent = R.view === 'done' ? '' : arr.filter(x => !x.done).length; cnt.style.color = color;
        items.innerHTML = arr.map(x => {
          const lc = listOf(x).c, over = x.due && !x.done && x.due < Date.now();
          return '<div class="rm-it' + (x.done ? ' rm-done' : '') + (R.sel === x.id ? ' mx-sel' : '') + '" data-i="' + x.id + '" style="--c:' + lc + '"><span class="rm-cb"></span><div class="rm-body"><input class="rm-t" value="' + esc(x.title) + '">' +
            (x.note ? '<div class="rm-note">' + esc(x.note) + '</div>' : '') + (x.due ? '<div class="rm-due' + (over ? ' rm-over' : '') + '">' + dueText(x.due) + '</div>' : '') + (match[R.view] && R.view !== 'today' && R.view !== 'flag' ? '' : '') +
            '</div>' + (x.flag ? '<span class="rm-flag">' + NS.symSvg('flag-fill', 12) + '</span>' : '') + '<button class="rm-info" data-info="' + x.id + '">' + NS.symSvg('info', 15) + '</button></div>';
        }).join('') + (R.view !== 'done' ? '<div class="rm-new" data-new="1"><span class="rm-cb"></span><span class="rm-ph">新提醒事项</span></div>' : '') + (arr.length ? '' : '<div class="rm-emp">' + (R.view === 'done' ? '没有已完成的提醒事项' : '没有提醒事项') + '</div>');
        api.refreshMenus();
      }
      function dueText(t) {
        const d = new Date(t), s = sod();
        const day = t >= s && t < s + DAY ? '今天' : t >= s + DAY && t < s + 2 * DAY ? '明天' : t >= s - DAY && t < s ? '昨天' : fmtDate(d, 'YYYY/M/D');
        return day + (d.getHours() || d.getMinutes() ? ' ' + fmtDate(d, 'HH:mm') : '');
      }
      R.go = v => { R.view = v; R.q = ''; search.value = ''; R.sel = null; render(); };
      R.toggleDone = () => { R.showDone = !R.showDone; render(); };
      R.add = function () {
        const list = data.lists.find(l => l.id === R.view) ? R.view : 'rem';
        const x = { id: uid('r'), title: '', list, done: false, flag: R.view === 'flag', due: R.view === 'today' ? sod() + 20 * 36e5 : null, note: '' };
        data.items.push(x); R.sel = x.id; render();
        const inp = items.querySelector('[data-i="' + x.id + '"] .rm-t'); if (inp) inp.focus();
      };
      R.del = () => { data.items = data.items.filter(x => x.id !== R.sel); R.sel = null; save(); render(); };
      R.newList = async () => {
        const r = await api.alert({ icon: S.icon('reminders', 64), title: '新建列表', input: { value: '新列表' }, buttons: ['好', { label: '取消', cancel: true }] });
        if (r.index !== 0 || !r.value) return;
        const cs = ['#af52de', '#ff2d55', '#5ac8fa', '#a2845e', '#ffcc00'];
        const l = { id: uid('l'), name: r.value.trim(), c: cs[data.lists.length % cs.length], ic: 'list-bullet' }; data.lists.push(l); save(); R.go(l.id);
      };
      body.addEventListener('click', e => {
        const v = e.target.closest('[data-v]'); if (v) { R.go(v.dataset.v); return; }
        if (e.target.closest('.rm-addl')) { R.newList(); return; }
        if (e.target.closest('[data-new]') || (e.target === items)) { R.add(); return; }
        const it = e.target.closest('[data-i]'); if (!it) return;
        const x = data.items.find(q => q.id === it.dataset.i);
        if (e.target.closest('.rm-cb')) {
          x.done = !x.done; save();
          it.classList.toggle('rm-done', x.done);
          setTimeout(render, x.done ? 700 : 0);
          return;
        }
        if (e.target.closest('[data-info]')) { detail(x); return; }
        R.sel = x.id; items.querySelectorAll('[data-i]').forEach(q => q.classList.toggle('mx-sel', q === it)); api.refreshMenus();
      });
      items.addEventListener('keydown', e => {
        const inp = e.target.closest('.rm-t'); if (!inp) return;
        e.stopPropagation();
        if (e.key === 'Enter') { inp.blur(); if (inp.value.trim()) R.add(); }
        if (e.key === 'Escape') inp.blur();
      });
      items.addEventListener('focusout', e => {
        const inp = e.target.closest('.rm-t'); if (!inp) return;
        const x = data.items.find(q => q.id === inp.closest('[data-i]').dataset.i); if (!x) return;
        if (!inp.value.trim()) { data.items = data.items.filter(q => q !== x); save(); setTimeout(render, 0); return; }
        if (x.title !== inp.value.trim()) { x.title = inp.value.trim(); save(); render(); }
        else save();
      });
      function detail(x) {
        const sh = api.sheet('<div class="mx-sheet-pad rm-detail"><input class="mx-field rm-d-t" value="' + esc(x.title) + '"><textarea class="mx-field rm-d-n" rows="2" placeholder="备注">' + esc(x.note || '') + '</textarea>' +
          '<div class="mx-group"><div class="mx-row"><div class="mx-lbl">日期</div>' + NS.ui.switchHtml(!!x.due, 'data-due') + '</div><div class="mx-row"><div class="mx-lbl">旗标</div>' + NS.ui.switchHtml(x.flag, 'data-flag') + '</div>' +
          '<div class="mx-row"><div class="mx-lbl">列表</div>' + NS.ui.popupHtml(data.lists.map(l => ({ v: l.id, label: l.name })), x.list, 'data-list') + '</div><div class="mx-row"><div class="mx-lbl">优先级</div>' + NS.ui.popupHtml([{ v: 0, label: '无' }, { v: 1, label: '低' }, { v: 2, label: '中' }, { v: 3, label: '高' }], x.pri || 0, 'data-pri') + '</div></div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn mx-primary" data-x="1">完成</button></div>', { width: 360 });
        sh.el.querySelectorAll('input,textarea').forEach(i => i.addEventListener('keydown', ev => ev.stopPropagation()));
        NS.ui.bindControls(sh.el, () => {});
        sh.el.addEventListener('click', ev => {
          const b = ev.target.closest('[data-x]'); if (!b) return;
          if (b.dataset.x === '1') {
            x.title = sh.el.querySelector('.rm-d-t').value.trim() || x.title; x.note = sh.el.querySelector('.rm-d-n').value;
            const dOn = sh.el.querySelector('[data-due]').classList.contains('mx-on');
            x.due = dOn ? (x.due || sod() + DAY + 9 * 36e5) : null; x.flag = sh.el.querySelector('[data-flag]').classList.contains('mx-on');
            x.list = sh.el.querySelector('[data-list] select').value; x.pri = +sh.el.querySelector('[data-pri] select').value;
            save(); render();
          }
          sh.close();
        });
      }
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'add') R.add(); else if (b.dataset.a === 'done') api.menu([{ label: R.showDone ? '隐藏已完成' : '显示已完成', action: R.toggleDone }, '-', { label: '排序方式', sub: [{ label: '手动', checked: false }, { label: '到期日期', checked: true }, { label: '创建日期' }, { label: '优先级' }, { label: '标题' }] }, { label: '打印…', disabled: true }], { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        else S.shareSheet && S.shareSheet(['/Users/user/Documents'], b);
      });
      search.addEventListener('input', () => { R.q = search.value.trim(); render(); });
      search.addEventListener('keydown', e => e.stopPropagation());
      api.listen(document, 'keydown', e => { if (api.isActive() && R.sel && (e.key === 'Backspace' || e.key === 'Delete') && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) R.del(); });
      render();
    }
  });
})();
