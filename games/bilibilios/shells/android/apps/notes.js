/* ===========================================================
   Android · 笔记（瀑布流卡片 / 固定 / 颜色 / 清单 / 搜索 / 自动保存）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc } = OSSim.u;
  const COLORS = ['', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'];

  NS.defineApp({
    id: 'notes', name: '笔记', py: 'biji', icon: 'notes', small: 'sticky_note_2.f',
    shortcuts: [{ label: '新建笔记', icon: 'edit', args: { create: 'text' } }, { label: '新建清单', icon: 'checklist', args: { create: 'list' } }],
    render(view, api, args) {
      const { sys, ui, ic } = api;
      const now = Date.now();
      let notes = api.store.get('notes', null) || [
        { id: 'n1', title: '购物清单', list: [{ t: '牛奶', d: true }, { t: '鸡蛋', d: false }, { t: '番茄 × 4', d: false }, { t: '咖啡豆', d: false }], color: 'yellow', pinned: true, t: now - 3600e3 },
        { id: 'n2', title: '周末计划', text: '周六：和小林爬山，8 点地铁站集合\n周日：回家吃饭 🍲', color: 'green', pinned: true, t: now - 5 * 3600e3 },
        { id: 'n3', title: 'Wi-Fi 密码', text: '家里：BiliBiliOS-5G\n（示例，不是真的密码）', color: '', t: now - 2 * 864e5 },
        { id: 'n4', title: '', text: '“我们无法阻止时间流逝，但可以决定如何度过。”', color: 'purple', t: now - 3 * 864e5 },
        { id: 'n5', title: '读书清单', list: [{ t: '《人月神话》', d: true }, { t: '《设计心理学》', d: false }, { t: '《三体》', d: true }], color: 'blue', t: now - 5 * 864e5 },
        { id: 'n6', title: '灵感', text: '给天气应用做一个“下雨提醒”小组件；锁屏时钟换成两行大号字体。', color: 'orange', t: now - 6 * 864e5 }
      ];
      const save = () => api.store.set('notes', notes);
      let filter = '', layout = api.store.get('layout', 'grid');
      const st = api.stack(view);
      const home = ui.page({ title: '笔记', back: false, bar: false, cls: 'nt-home' });
      home.content.innerHTML = '<div class="nt-top"><div class="m-search">' + '<button class="m-icbtn rp" data-x="menu">' + ic('menu') + '</button><input placeholder="搜索笔记" spellcheck="false"><button class="m-icbtn rp" data-x="layout"></button><div class="st-me">' + ic('account_circle.f', 's32') + '</div></div></div><div class="nt-list"></div><div style="height:120px"></div>';
      home.appendChild(h('<div class="nt-bar"><button class="m-icbtn rp" data-n="list" title="新建清单">' + ic('check_box') + '</button><button class="m-icbtn rp" data-n="draw" title="绘图">' + ic('brush') + '</button><button class="m-icbtn rp" data-n="voice" title="语音">' + ic('mic') + '</button><button class="m-icbtn rp" data-n="img" title="图片">' + ic('image') + '</button><span></span><button class="m-fab rp nt-fab" data-n="text" title="新建笔记">' + ic('add', 's28') + '</button></div>'));
      const list = q('.nt-list', home), inp = q('.nt-top input', home);
      function card(n) {
        const body = n.list ? '<div class="nc-l">' + n.list.slice(0, 6).map(i => '<div class="' + (i.d ? 'd' : '') + '">' + ic(i.d ? 'check_box' : 'check_box_outline_blank', 's18') + '<span>' + esc(i.t) + '</span></div>').join('') + (n.list.length > 6 ? '<div class="more">+ ' + (n.list.length - 6) + ' 项</div>' : '') + '</div>' : '<div class="nc-b">' + esc(n.text || '') + '</div>';
        return '<div class="nc rp nc-' + (n.color || 'none') + '" data-id="' + n.id + '">' + (n.title ? '<div class="nc-t">' + esc(n.title) + '</div>' : '') + body + '</div>';
      }
      function draw() {
        q('[data-x="layout"]', home).innerHTML = ic(layout === 'grid' ? 'view_agenda' : 'grid_view');
        list.className = 'nt-list ' + layout;
        const f = filter.trim();
        const ns = notes.filter(n => !f || (n.title + ' ' + (n.text || '') + ' ' + (n.list || []).map(i => i.t).join(' ')).includes(f)).sort((a, b) => b.t - a.t);
        const pin = ns.filter(n => n.pinned), other = ns.filter(n => !n.pinned);
        list.innerHTML = (pin.length ? '<div class="nt-h">已固定</div><div class="nt-cols">' + pin.map(card).join('') + '</div>' : '') +
          (other.length ? (pin.length ? '<div class="nt-h">其他</div>' : '') + '<div class="nt-cols">' + other.map(card).join('') + '</div>' : '') +
          (!ns.length ? '<div class="st-empty">' + ic('sticky_note_2', 's48') + '<div>' + (f ? '没有匹配的笔记' : '您添加的笔记会显示在这里') + '</div></div>' : '');
      }
      inp.addEventListener('input', () => { filter = inp.value; draw(); });
      home.addEventListener('click', e => {
        const c = e.target.closest('.nc'); if (c) { st.push(editor(notes.find(n => n.id === c.dataset.id))); return; }
        const n = e.target.closest('[data-n]'); if (n) { const k = n.dataset.n; if (k === 'draw' || k === 'voice' || k === 'img') api.toast(({ draw: '绘图', voice: '语音笔记', img: '添加图片' })[k] + '（模拟）'); st.push(editor(null, k === 'list' ? 'list' : 'text')); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'layout') { layout = layout === 'grid' ? 'list' : 'grid'; api.store.set('layout', layout); draw(); }
        else if (x.dataset.x === 'menu') api.sheet(h('<div class="cal-menu"><div class="ch-h">笔记</div>' + [['sticky_note_2', '笔记'], ['notifications', '提醒'], ['label', '修改标签'], ['archive', '归档'], ['delete', '回收站'], ['settings', '设置']].map((m, i) => '<div class="m-li rp' + (i ? '' : ' on') + '"><div class="lead ic">' + ic(m[0]) + '</div><div class="txt"><div class="hd">' + m[1] + '</div></div></div>').join('') + '</div>'));
      });
      st.push(home);
      draw();

      function editor(n, type) {
        const isNew = !n;
        n = n || { id: 'n' + Date.now(), title: '', text: type === 'list' ? undefined : '', list: type === 'list' ? [{ t: '', d: false }] : undefined, color: '', t: Date.now() };
        const p = ui.page({ title: '', cls: 'nt-ed nc-' + (n.color || 'none'), actions: [{ id: 'pin', icon: n.pinned ? 'keep.f' : 'keep', title: '固定' }, { id: 'remind', icon: 'notifications', title: '提醒' }, { id: 'archive', icon: 'archive', title: '归档' }],
          onAction: (a, el) => {
            if (a === 'pin') { n.pinned = !n.pinned; el.innerHTML = ic(n.pinned ? 'keep.f' : 'keep'); commit(); }
            else if (a === 'remind') api.toast('已设置提醒：明天 08:00');
            else { notes = notes.filter(x => x !== n); save(); st.pop(); draw(); api.snack('已归档笔记', { action: '撤消', onAction: () => { notes.push(n); save(); draw(); } }); }
          } });
        p.content.innerHTML = '<input class="ne-t" placeholder="标题" value="' + esc(n.title) + '">' + (n.list ? '<div class="ne-l"></div><button class="ne-add rp">' + ic('add', 's20') + '列表项</button>' : '<textarea class="ne-b" placeholder="笔记">' + esc(n.text || '') + '</textarea>');
        p.appendChild(h('<div class="ne-bar"><button class="m-icbtn rp" data-e="color">' + ic('palette') + '</button><span class="ne-time"></span><button class="m-icbtn rp" data-e="more">' + ic('more_vert') + '</button></div>'));
        const tIn = q('.ne-t', p), bIn = q('.ne-b', p), lBox = q('.ne-l', p);
        function stamp() { q('.ne-time', p).textContent = '修改时间：' + OSSim.u.fmtDate(new Date(n.t), 'HH:mm'); }
        function commit() {
          n.title = tIn.value; if (bIn) n.text = bIn.value;
          if (n.list) n.list = qa('.ne-li', lBox).map(r => ({ t: q('input[type=text]', r).value, d: r.classList.contains('d') }));
          n.t = Date.now();
          if (!notes.includes(n) && (n.title.trim() || (n.text || '').trim() || (n.list || []).some(i => i.t.trim()))) notes.push(n);
          save(); stamp();
        }
        function drawList() {
          lBox.innerHTML = n.list.map((i, k) => '<div class="ne-li' + (i.d ? ' d' : '') + '"><button class="ne-ck">' + ic(i.d ? 'check_box' : 'check_box_outline_blank') + '</button><input type="text" value="' + esc(i.t) + '" placeholder="列表项"><button class="m-icbtn ne-rm">' + ic('close', 's20') + '</button></div>').join('');
        }
        if (lBox) {
          drawList();
          lBox.addEventListener('click', e => {
            const r = e.target.closest('.ne-li'); if (!r) return;
            if (e.target.closest('.ne-ck')) { r.classList.toggle('d'); q('.ne-ck', r).innerHTML = ic(r.classList.contains('d') ? 'check_box' : 'check_box_outline_blank'); commit(); }
            if (e.target.closest('.ne-rm')) { r.remove(); commit(); }
          });
          lBox.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); commit(); n.list.push({ t: '', d: false }); drawList(); qa('input[type=text]', lBox).pop().focus(); } });
          q('.ne-add', p).addEventListener('click', () => { commit(); n.list.push({ t: '', d: false }); drawList(); qa('input[type=text]', lBox).pop().focus(); });
        }
        p.addEventListener('input', () => commit());
        p.addEventListener('click', e => {
          const x = e.target.closest('[data-e]'); if (!x) return;
          if (x.dataset.e === 'color') {
            const box = h('<div class="ne-colors"><div class="ch-h">颜色</div><div class="nec">' + COLORS.map(c => '<button class="ncb nc-' + (c || 'none') + (n.color === c ? ' on' : '') + '" data-c="' + c + '">' + (n.color === c ? ic('check', 's20') : '') + '</button>').join('') + '</div></div>');
            const sh = api.sheet(box);
            box.addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (!b) return; n.color = b.dataset.c; p.className = 'm-page nt-ed nc-' + (n.color || 'none'); commit(); sh.close(); });
          } else api.menu(x, [{ label: '删除', icon: 'delete' }, { label: '复制', icon: 'content_copy' }, { label: '分享', icon: 'share' }], { below: false }).then(it => {
            if (!it) return;
            if (it.label === '删除') { notes = notes.filter(y => y !== n); save(); st.pop(); draw(); api.snack('已将笔记移至回收站', { action: '撤消', onAction: () => { notes.push(n); save(); draw(); } }); }
            else if (it.label === '复制') { const c = JSON.parse(JSON.stringify(n)); c.id = 'n' + Date.now(); c.t = Date.now(); notes.push(c); save(); api.toast('已创建副本'); }
            else api.toast('分享（模拟）');
          });
        });
        p._onPop = () => { commit(); draw(); };
        stamp();
        if (isNew) setTimeout(() => (bIn || q('input[type=text]', lBox) || tIn).focus(), 420);
        return p;
      }
      function handle(a) { if (a && a.create) { st.reset(); st.push(editor(null, a.create)); } }
      handle(args); api.on('args', handle);
    }
  });
})();
