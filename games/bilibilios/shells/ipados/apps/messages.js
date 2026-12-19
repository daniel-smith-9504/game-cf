/* iPadOS · 信息：会话列表 + 聊天窗格；发送后对方“正在输入…”并自动回复；新建会话、搜索、删除会话/单条信息、置顶、未读角标
   数据：'app.messages.convs' = [{id,name,pinned,unread,msgs:[{id,me,text,t}]}] */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const H = 3600e3, D = 864e5;
  const COLORS = ['#a5abb8', '#f5a25d', '#6bc5a0', '#8e9be0', '#e58aa8', '#79b6e8'];
  const REPLIES = {
    '林晓雨': ['好呀，我这就去准备！', '哈哈哈，笑死我了', '周六见，不见不散~', '收到，我晚点再跟你说'],
    '妈妈': ['吃饭了没？', '天冷了多穿点衣服', '好的，路上注意安全', '周末回家吃饭吧'],
    '李想': ['哈哈行啊', '我看看时间再回你', '等我下班就过去', '没问题！'],
    '张经理': ['好的，收到。', '请在下班前发我一下。', '稍后开会讨论。', '辛苦了。']
  };
  const GENERIC = ['好的', '收到！', '哈哈，好呀', '我想想，晚点回你', '嗯嗯', '可以的'];
  const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function seed() {
    const n = Date.now(), m = (me, text, ago) => ({ id: uid(), me, text, t: n - ago });
    return [
      { id: 'c1', name: '林晓雨', pinned: true, unread: 1, msgs: [m(0, '周六的露营你来吗？', 5 * H), m(1, '来！我带饮料', 4.5 * H), m(0, '太好了，早上九点小区门口集合', 4 * H), m(1, '好的，需要带帐篷吗', 3.8 * H), m(0, '帐篷我来带，你带件外套就行', 20 * 60e3)] },
      { id: 'c2', name: '妈妈', pinned: true, unread: 1, msgs: [m(0, '最近天气变凉了，记得加衣服', 1 * D), m(1, '知道啦，您也注意身体', 23 * H), m(0, '这周末回来吃饭吗？', 2 * H)] },
      { id: 'c3', name: '李想', pinned: false, unread: 0, msgs: [m(1, '照片整理好了吗？', 2 * D), m(0, '整理好了，发你共享相簿了', 2 * D - H), m(1, '收到，拍得真好', 2 * D - 2 * H)] },
      { id: 'c4', name: '张经理', pinned: false, unread: 0, msgs: [m(0, '下周一的评审材料准备得怎么样了？', 3 * D), m(1, '基本完成了，今晚再检查一遍', 3 * D - H)] },
      { id: 'c5', name: '验证码服务', pinned: false, unread: 0, msgs: [m(0, '【Orchard】您的验证码是 482915，10 分钟内有效，请勿告知他人。', 6 * D)] }
    ];
  }
  function ft(t, full) {
    const d = new Date(t), n = new Date(), sod = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const hm = d.getHours() + ':' + U.pad(d.getMinutes(), 2), dd = Math.round((sod(n) - sod(d)) / D);
    if (dd === 0) return full ? '今天 ' + hm : hm;
    if (dd === 1) return full ? '昨天 ' + hm : '昨天';
    if (dd < 7) return full ? U.WD_L[d.getDay()] + ' ' + hm : U.WD_L[d.getDay()];
    return full ? (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm : d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }
  NS.defineApp({
    id: 'messages', name: '信息', icon: 'messages', category: '社交', statusBar: 'auto',
    render(view, api) {
      const ui = api.ui, sys = api.sys, sf = (n, s, c) => NS.sf(n, { size: s || 20, color: c });
      let convs = api.store.get('convs', null);
      if (!convs) { convs = seed(); api.store.set('convs', convs); }
      const save = () => { api.store.set('convs', convs); api.badge(convs.reduce((s, c) => s + (c.unread || 0), 0)); };
      let sel = null, q = '';
      view.innerHTML = '<div class="ms-root"></div>';
      const cols = ui.columns(U.q('.ms-root', view), [{ id: 'list', width: 390 }, { id: 'chat' }], { compactAt: 700, minMain: 360, backTitles: { chat: '信息' } });
      const listEl = cols.col('list'), chatEl = cols.col('chat');
      listEl.innerHTML = '<div class="ms-pane"><div class="ms-bar"><button class="pd-btn ms-edit">编辑</button><button class="pd-btn ms-new" title="新信息">' + sf('plus-circle-fill', 26) + '</button></div><h1>信息</h1><div class="ms-sb"></div><div class="ms-ls pd-scroll"></div></div>';
      chatEl.innerHTML = '<div class="ms-pane ms-chat"><div class="ms-head"><button class="pd-btn ms-back"></button><div class="ms-who"></div><button class="pd-btn ms-info" title="详细信息">' + sf('info-circle', 24) + '</button></div><div class="ms-msgs pd-scroll"></div><div class="ms-in"><button class="pd-btn ms-plus" title="表情">' + sf('plus-circle-fill', 28) + '</button><div class="ms-field"><textarea rows="1" placeholder="信息"></textarea><button class="ms-send" title="发送">' + sf('arrow-up', 18, '#fff') + '</button></div></div><div class="ms-none">' + ui.empty('message-fill', '未选择信息', '选择一个对话，或点右上角新建信息。') + '</div></div>';
      const ls = U.q('.ms-ls', listEl), msgs = U.q('.ms-msgs', chatEl), ta = U.q('textarea', chatEl), who = U.q('.ms-who', chatEl);
      const sb = ui.searchBar({ placeholder: '搜索', onInput: v => { q = v.trim().toLowerCase(); paintList(); } });
      U.q('.ms-sb', listEl).appendChild(sb.el);
      const find = id => convs.find(c => c.id === id);
      const last = c => c.msgs[c.msgs.length - 1];
      const colorOf = c => COLORS[NS.hash(c.name) % COLORS.length];

      function paintList() {
        const l = convs.filter(c => !q || (c.name + c.msgs.map(m => m.text).join(' ')).toLowerCase().indexOf(q) >= 0)
          .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (last(b) ? last(b).t : 0) - (last(a) ? last(a).t : 0));
        if (!l.length) { ls.innerHTML = ui.empty('message-fill', q ? '无结果' : '没有对话', q ? '' : '点右上角新建信息。'); return; }
        ls.innerHTML = l.map(c => { const m = last(c);
          return '<div class="ms-row' + (c.id === sel ? ' on' : '') + '" data-id="' + c.id + '"><i class="ms-dot' + (c.unread ? ' un' : '') + '"></i>' + NS.avatarHTML(c.name, 48, { color: colorOf(c) }) +
            '<div class="ms-rc"><div class="ms-r1"><b>' + esc(c.name) + '</b>' + (c.pinned ? '<span>' + sf('star-fill', 11, '#ff9500') + '</span>' : '') + '<span class="ms-t">' + (m ? ft(m.t) : '') + '</span></div><div class="ms-r2">' + esc(m ? m.text : '') + '</div></div></div>'; }).join('');
      }
      function paintChat() {
        const c = find(sel);
        chatEl.querySelector('.ms-chat').classList.toggle('empty', !c);
        U.q('.ms-back', chatEl).innerHTML = cols.isCompact() ? sf('chevron-left', 20) + '<span>信息</span>' : '';
        if (!c) { who.innerHTML = ''; msgs.innerHTML = ''; return; }
        who.innerHTML = NS.avatarHTML(c.name, 38, { color: colorOf(c) }) + '<b>' + esc(c.name) + '</b>';
        let h = '', prev = 0;
        c.msgs.forEach((m, i) => {
          if (m.t - prev > 30 * 60e3) h += '<div class="ms-ts">' + ft(m.t, true) + '</div>';
          prev = m.t;
          const nx = c.msgs[i + 1], tail = !nx || nx.me !== m.me;
          h += '<div class="ms-b ' + (m.me ? 'me' : 'th') + (tail ? ' tail' : '') + '" data-id="' + m.id + '"><span>' + esc(m.text).replace(/\n/g, '<br>') + '</span></div>';
        });
        if (c.typing) h += '<div class="ms-b th tail"><span class="ms-typing"><i></i><i></i><i></i></span></div>';
        else if (c.msgs.length && last(c).me) h += '<div class="ms-st">' + (last(c).read ? '已读' : '已送达') + '</div>';
        msgs.innerHTML = h;
        msgs.scrollTop = msgs.scrollHeight;
      }
      function open(id) {
        sel = id; const c = find(id);
        if (c && c.unread) { c.unread = 0; save(); }
        paintList(); paintChat(); cols.show('chat');
      }
      function send(text, cid) {
        text = (text || '').trim(); const c = find(cid || sel); if (!text || !c) return;
        const msg = { id: uid(), me: 1, text, t: Date.now() };
        c.msgs.push(msg); save(); sys.beep && sys.beep('sent');
        if (c.id === sel) { ta.value = ''; fit(); }
        paintList(); paintChat();
        const pool = REPLIES[c.name] || GENERIC;
        api.timeout(() => { msg.read = true; c.typing = true; if (c.id === sel) paintChat(); }, 900);
        api.timeout(() => {
          c.typing = false; const r = { id: uid(), me: 0, text: pool[Math.floor(Math.random() * pool.length)], t: Date.now() };
          c.msgs.push(r);
          const watching = api.isActive() && sel === c.id;
          if (!watching) { c.unread = (c.unread || 0) + 1; api.notify({ title: c.name, body: r.text, params: { open: c.id } }); }
          else sys.beep && sys.beep('sent');
          save(); paintList(); if (c.id === sel) paintChat();
        }, 2600 + Math.random() * 1800);
      }
      function fit() { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; U.q('.ms-send', chatEl).classList.toggle('on', !!ta.value.trim()); }
      // 发出去之前过内容安全检查（core/safety.js）：查的时候发送键转圈、输入框只读；不通过 → 发送键变成红色感叹号 +「无法发送信息」警告框，文字留着改
      const sendB = U.q('.ms-send', chatEl), ARROW = sendB.innerHTML;
      const spin = n => '<span class="pd-spinner" style="width:' + n + 'px;height:' + n + 'px;color:var(--ipados-label2)">' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<i style="transform:rotate(' + i * 45 + 'deg);animation-delay:' + (-1 + i / 8).toFixed(3) + 's"></i>').join('') + '</span>';
      const blockedAlert = r => api.alert({ title: '无法发送信息', message: r.reason + '。请修改后再试。', buttons: [{ text: '好', style: 'cancel' }] });
      let busy = false;
      function submit() {
        const v = ta.value.trim(), cid = sel;
        if (!v || !cid || busy) return;
        busy = true; ta.readOnly = true;
        OSSim.safety.busy(v, 'chat', on => { sendB.classList.toggle('busy', on); sendB.innerHTML = on ? spin(18) : ARROW; }).then(r => {
          busy = false; ta.readOnly = false;
          if (!r.ok) { sendB.classList.add('blocked'); sendB.innerHTML = '<b>!</b>'; blockedAlert(r); return; }
          send(v, cid);
        });
      }
      ta.addEventListener('input', () => { if (sendB.classList.contains('blocked')) { sendB.classList.remove('blocked'); sendB.innerHTML = ARROW; } fit(); });
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
      sendB.addEventListener('click', submit);
      U.q('.ms-back', chatEl).addEventListener('click', () => cols.back());
      U.on(ls, 'click', '.ms-row', (e, r) => open(r.getAttribute('data-id')));
      U.on(ls, 'contextmenu', '.ms-row', (e, r) => { e.preventDefault(); rowMenu(r, find(r.getAttribute('data-id'))); });
      U.on(ls, 'pointerdown', '.ms-row', (e, r) => { const t = setTimeout(() => rowMenu(r, find(r.getAttribute('data-id'))), 650); const k = () => clearTimeout(t); r.addEventListener('pointerup', k, { once: true }); r.addEventListener('pointermove', k, { once: true }); });
      function rowMenu(el, c) {
        if (!c) return;
        api.menu(el, [{ title: c.pinned ? '取消置顶' : '置顶', icon: 'star-fill', onTap() { c.pinned = !c.pinned; save(); paintList(); } },
          { title: c.unread ? '标为已读' : '标为未读', icon: 'circle-fill', onTap() { c.unread = c.unread ? 0 : 1; save(); paintList(); } }, '-',
          { title: '删除', icon: 'trash-fill', danger: true, onTap: () => del(c) }]);
      }
      function del(c) {
        api.alert({ title: '删除与“' + c.name + '”的对话？', message: '对话中的所有信息都会被删除。', buttons: [{ text: '删除', style: 'destructive', onTap() { convs.splice(convs.indexOf(c), 1); if (sel === c.id) { sel = null; cols.show('list'); } save(); paintList(); paintChat(); } }, { text: '取消', style: 'cancel' }] });
      }
      U.q('.ms-info', chatEl).addEventListener('click', e => { const c = find(sel); if (!c) return;
        api.menu(e.currentTarget, [{ title: c.pinned ? '取消置顶' : '置顶对话', icon: 'star-fill', onTap() { c.pinned = !c.pinned; save(); paintList(); } }, { title: '清除聊天记录', icon: 'xmark-circle-fill', onTap() { c.msgs = []; save(); paintList(); paintChat(); } }, { title: '删除对话', icon: 'trash-fill', danger: true, onTap: () => del(c) }]); });
      U.q('.ms-edit', listEl).addEventListener('click', e => api.menu(e.currentTarget, [{ title: '全部标为已读', icon: 'checkmark-circle', onTap() { convs.forEach(c => c.unread = 0); save(); paintList(); } }, { title: '删除全部对话', icon: 'trash-fill', danger: true, onTap() { convs.length = 0; sel = null; save(); paintList(); paintChat(); } }]));
      U.q('.ms-plus', chatEl).addEventListener('click', e => { const em = ['\u{1F600}', '\u{1F602}', '\u{1F60D}', '\u{1F44D}', '\u{1F389}', '\u{2764}\u{FE0F}', '\u{1F64F}', '\u{1F62D}'];
        api.menu(e.currentTarget, em.map(x => ({ title: x, onTap() { ta.value += x; fit(); ta.focus(); } }))); });
      U.on(msgs, 'contextmenu', '.ms-b', (e, b) => { e.preventDefault(); const c = find(sel), m = c.msgs.find(x => x.id === b.getAttribute('data-id'));
        api.menu(b, [{ title: '拷贝', icon: 'doc-text', onTap() { try { navigator.clipboard.writeText(m.text); } catch (x) {} } }, { title: '删除', icon: 'trash-fill', danger: true, onTap() { c.msgs.splice(c.msgs.indexOf(m), 1); save(); paintList(); paintChat(); } }]); });
      U.q('.ms-new', listEl).addEventListener('click', newMsg);
      function newMsg() {
        let to = '', body = '', nbBusy = false;
        const names = ['林晓雨', '妈妈', '李想', '张经理', '爸爸', '陈老师'];
        ui.sheet({ title: '新信息', width: 560, height: 420, left: [{ text: '取消' }],
          right: [{ text: '发送', bold: true, onTap(e, el, sh) { if (!to.trim() || !body.trim()) { api.toast('请填写收件人和内容'); return; }
            if (nbBusy) return;
            // 内容安全检查（同上）：查的时候"发送"变灰；不通过 → 警告框，新信息卡片和内容都留着
            const text = body, name = to.trim();
            nbBusy = true; el.style.opacity = '.4';
            OSSim.safety.check(text, 'chat').then(r => {
              nbBusy = false; el.style.opacity = '';
              if (!r.ok) { blockedAlert(r); return; }
              let c = convs.find(x => x.name === name); if (!c) { c = { id: uid(), name, pinned: false, unread: 0, msgs: [] }; convs.push(c); }
              sh.close(); open(c.id); send(text, c.id);
            });
          } }],
          render(el) {
            el.innerHTML = '<div class="ms-nf"><label><span>收件人：</span><input class="ms-to" placeholder="姓名或号码"></label><div class="ms-sug">' + names.map(n => '<button data-n="' + n + '">' + n + '</button>').join('') + '</div><textarea class="ms-nb" placeholder="信息"></textarea></div>';
            const a = U.q('.ms-to', el), b = U.q('.ms-nb', el);
            a.oninput = () => to = a.value; b.oninput = () => body = b.value;
            U.on(el, 'click', '[data-n]', (e, x) => { a.value = to = x.getAttribute('data-n'); b.focus(); });
            setTimeout(() => a.focus(), 350);
          } });
      }
      cols.on(() => { paintList(); paintChat(); });
      paintList(); paintChat(); save();
      return { onShow(p) { if (p && p.open && find(p.open)) open(p.open); }, onAction(a) { if (a === 'new') newMsg(); } };
    }
  });
})();
