/* ===========================================================
   Android · 信息（会话列表、聊天气泡、发送 + 自动回复、通知回复）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, fmtDate } = OSSim.u;

  function timeLabel(t) {
    const d = new Date(t), now = new Date();
    if (d.toDateString() === now.toDateString()) return fmtDate(d, 'HH:mm');
    const y = new Date(now.getTime() - 864e5);
    if (d.toDateString() === y.toDateString()) return '昨天';
    if (now - d < 6 * 864e5) return OSSim.u.WD_S[d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  /* 收到新短信（系统级：写入会话 + 发通知） */
  function incoming(sys, name, text, opt) {
    opt = opt || {};
    const D = NS.data, l = D.threads(sys);
    let t = l.find(x => x.name === name);
    if (!t) { const c = D.contacts(sys).find(x => x.name === name); t = { id: 't' + Date.now(), name, num: c ? c.phone : name, unread: 0, msgs: [] }; l.unshift(t); }
    t.msgs.push({ me: 0, text, t: Date.now() });
    const cur = sys.cur && sys.cur();
    const viewing = cur && cur.app.id === 'messages' && cur.api.active && cur.api.openThread === t.id;
    if (!viewing) t.unread = (t.unread || 0) + 1;
    l.splice(l.indexOf(t), 1); l.unshift(t);
    D.saveThreads(sys, l);
    if (!viewing && !opt.silent) sys.notify({
      key: 'msg-' + t.id, app: 'messages', person: name, title: name, text, args: { thread: t.id },
      actions: [{ label: '回复', onClick: () => sys.openApp('messages', { args: { thread: t.id, focus: 1 }, from: null }), dismiss: true },
        { label: '标记为已读', onClick: () => { const l2 = D.threads(sys); const t2 = l2.find(x => x.id === t.id); if (t2) { t2.unread = 0; D.saveThreads(sys, l2); } }, close: false }]
    });
  }

  NS.defineApp({
    id: 'messages', name: '信息', py: 'xinxi', icon: 'messages', small: 'chat.f',
    shortcuts: [{ label: '发起聊天', icon: 'add', args: { compose: 1 } }, { label: '小林', icon: 'person', args: { thread: 't2' } }],
    demo(sys) { incoming(sys, '小林', '今晚有空吗？一起去吃火锅 🍲'); },
    render(view, api, args) {
      const { sys, ui, ic } = api;
      const D = NS.data;
      const st = api.stack(view);
      api.openThread = null;

      /* ---------- 会话列表 ---------- */
      const home = ui.page({ title: '信息', back: false, cls: 'ms-home', actions: [{ id: 'search', icon: 'search', title: '搜索' }, { id: 'me', icon: 'account_circle', title: '帐号' }], onAction: id => { if (id === 'search') st.push(searchPage()); else api.toast('帐号：user@example.com'); } });
      home.content.innerHTML = '<div class="ms-list"></div><div style="height:96px"></div>';
      home.appendChild(h('<button class="m-fab ext rp ms-fab">' + ic('chat') + '<span>发起聊天</span></button>'));
      const list = q('.ms-list', home), fab = q('.ms-fab', home);
      function drawList() {
        const l = D.threads(sys);
        list.innerHTML = l.map(t => { const m = t.msgs[t.msgs.length - 1] || { text: '', t: Date.now() };
          return '<div class="ms-row rp' + (t.unread ? ' unread' : '') + '" data-id="' + t.id + '">' + ui.avatar(t.name, 48) + '<div class="mr-m"><div class="mr-n">' + esc(t.name) + '</div><div class="mr-s">' + (m.me ? '您：' : '') + esc(m.text) + '</div></div>' +
            '<div class="mr-r"><div class="mr-t">' + timeLabel(m.t) + '</div>' + (t.unread ? '<div class="mr-u">' + t.unread + '</div>' : '') + '</div></div>'; }).join('');
      }
      drawList();
      const off = sys.on('threads', () => { drawList(); if (cur) cur.redraw(); });
      api.on('destroy', off);
      home.body.addEventListener('scroll', () => fab.classList.toggle('shrink', home.body.scrollTop > 20), { passive: true });
      fab.addEventListener('click', () => st.push(composePage()));
      list.addEventListener('click', e => { const r = e.target.closest('.ms-row'); if (r) openThread(r.dataset.id); });
      OSSim.u.longPress(list, 520, e => {
        const r = e.target.closest && e.target.closest('.ms-row'); if (!r) return;
        api.menu({ x: sys.pt(e).x - 40, y: sys.pt(e).y }, [{ label: '标记为已读', icon: 'mark_chat_unread' }, { label: '归档', icon: 'archive' }, { label: '删除', icon: 'delete' }]).then(it => {
          if (!it) return;
          const l = D.threads(sys), t = l.find(x => x.id === r.dataset.id); if (!t) return;
          if (it.label === '标记为已读') { t.unread = 0; D.saveThreads(sys, l); }
          else { D.saveThreads(sys, l.filter(x => x !== t)); api.snack(it.label === '归档' ? '已归档 1 个对话' : '已删除 1 个对话', { action: '撤消', onAction: () => D.saveThreads(sys, l) }); }
        });
      });
      st.push(home);

      /* ---------- 聊天页 ---------- */
      let cur = null;
      function openThread(id, focus) {
        const l = D.threads(sys), t = l.find(x => x.id === id); if (!t) return;
        if (t.unread) { t.unread = 0; D.saveThreads(sys, l); sys.unnotify('msg-' + id); }
        if (cur && cur.id === id) return;
        const p = ui.page({ title: '', cls: 'ms-conv', scroll: true, actions: [{ id: 'call', icon: 'call', title: '语音通话' }, { id: 'video', icon: 'videocam', title: '视频通话' }, { id: 'more', icon: 'more_vert' }],
          onAction: (a, el) => {
            if (a === 'call') sys.openApp('phone', { args: { call: t.num, name: t.name }, from: null });
            else if (a === 'video') api.toast('视频通话需要对方也使用支持的设备');
            else api.menu(el, [{ label: '详细信息' }, { label: '搜索' }, { label: '删除' }]).then(it => { if (it && it.label === '删除') { D.saveThreads(sys, D.threads(sys).filter(x => x.id !== id)); st.pop(); } else if (it) api.toast(it.label); });
          } });
        const title = q('.m-title', p); title.innerHTML = ui.avatar(t.name, 32) + '<span>' + esc(t.name) + '</span>';
        p.content.innerHTML = '<div class="ms-thread"></div>';
        p.appendChild(h('<div class="ms-input"><button class="m-icbtn rp" data-x="add">' + ic('add_circle') + '</button><div class="mi-f"><button class="mi-b rp" data-x="emoji">' + ic('mood', 's20') + '</button><input placeholder="短信" spellcheck="false"><button class="mi-b rp" data-x="img">' + ic('image', 's20') + '</button></div>' +
          '<button class="mi-send rp" data-x="send">' + ic('mic') + '</button></div>'));
        const box = q('.ms-thread', p), inp = q('.ms-input input', p), sendB = q('.mi-send', p);
        let typing = false;
        function redraw() {
          const tt = D.threads(sys).find(x => x.id === id); if (!tt) return;
          let html = '', lastT = 0;
          tt.msgs.forEach((m, i) => {
            if (m.t - lastT > 30 * 60e3) html += '<div class="mt-time">' + timeLabel(m.t) + (new Date(m.t).toDateString() !== new Date().toDateString() ? ' ' + fmtDate(new Date(m.t), 'HH:mm') : '') + '</div>';
            lastT = m.t;
            const prev = tt.msgs[i - 1], next = tt.msgs[i + 1];
            const first = !prev || prev.me !== m.me || m.t - prev.t > 30 * 60e3, last = !next || next.me !== m.me || next.t - m.t > 30 * 60e3;
            html += '<div class="mb-row ' + (m.me ? 'me' : 'them') + '">' + (!m.me ? (last ? ui.avatar(tt.name, 28) : '<span class="mb-sp"></span>') : '') +
              '<div class="mb' + (first ? ' f' : '') + (last ? ' l' : '') + '">' + esc(m.text) + '</div></div>';
          });
          const lm = tt.msgs[tt.msgs.length - 1];
          if (lm && lm.me) html += '<div class="mt-stat">' + (lm.read ? '已读' : '已发送') + '</div>';
          if (typing) html += '<div class="mb-row them">' + ui.avatar(tt.name, 28) + '<div class="mb f l typing"><i></i><i></i><i></i></div></div>';
          box.innerHTML = html;
          p.body.scrollTop = p.body.scrollHeight;
        }
        // 发出去之前过内容安全检查（core/safety.js）：查的时候发送键转圈、输入框只读；不通过 → 发送键变成红色感叹号 +「无法发送」对话框，文字留着改
        let busy = false, blocked = false;
        function send() {
          const v = inp.value.trim(); if (!v || busy) return;
          busy = true; inp.readOnly = true;
          OSSim.safety.busy(v, 'chat', on => { sendB.classList.toggle('busy', on); if (on) sendB.innerHTML = '<svg class="m-spin" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/></svg>'; else sync(); }).then(r => {
            busy = false; inp.readOnly = false;
            if (!r.ok) {
              blocked = true; sync();
              api.dialog({ title: '无法发送', text: r.reason + '。请修改后再试。', actions: [{ label: '确定' }] });
              return;
            }
            deliver(v);
          });
        }
        function deliver(v) {
          inp.value = ''; sync();
          const l2 = D.threads(sys), tt = l2.find(x => x.id === id);
          tt.msgs.push({ me: 1, text: v, t: Date.now() });
          l2.splice(l2.indexOf(tt), 1); l2.unshift(tt);
          D.saveThreads(sys, l2);
          if (/^\d{3,6}$/.test(tt.num.replace(/\s/g, ''))) return; // 服务号不回复
          api.timeout(() => { const l3 = D.threads(sys), t3 = l3.find(x => x.id === id); if (t3) { t3.msgs[t3.msgs.length - 1].read = true; D.saveThreads(sys, l3); } typing = true; if (cur && cur.id === id) redraw(); }, 900);
          api.timeout(() => { typing = false; incoming(sys, tt.name, D.reply(v)); }, 2400 + Math.random() * 1200);
        }
        function sync() { const has = !!inp.value.trim(); sendB.classList.toggle('on', has); sendB.classList.toggle('blocked', has && blocked); sendB.innerHTML = ic(has && blocked ? 'error' : has ? 'send' : 'mic'); }
        inp.addEventListener('input', () => { blocked = false; sync(); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
        p.addEventListener('click', e => {
          const x = e.target.closest('[data-x]'); if (!x) return;
          if (x.dataset.x === 'send') { if (inp.value.trim()) send(); else api.toast('按住即可录制语音消息'); }
          else if (x.dataset.x === 'emoji') { if (busy) return; blocked = false; inp.value += ['😀', '👍', '🎉', '😂', '❤️', '🙏'][Math.floor(Math.random() * 6)]; sync(); inp.focus(); }
          else if (x.dataset.x === 'img') api.toast('从相册选择图片（模拟）');
          else if (x.dataset.x === 'add') api.toast('附件：照片、位置、联系人、文件');
        });
        cur = { id, redraw };
        api.openThread = id;
        p._onPop = () => { cur = null; api.openThread = null; };
        st.push(p);
        redraw();
        if (focus) setTimeout(() => inp.focus(), 450);
      }

      /* ---------- 新对话 ---------- */
      function composePage() {
        const p = ui.page({ title: '新对话' });
        p.content.innerHTML = '<div class="ms-to"><span>收件人：</span><input placeholder="输入姓名、电话号码或电子邮件" spellcheck="false"></div><div class="m-sub flat">常用联系人</div><div class="ms-cl"></div>';
        const inp = q('input', p), cl = q('.ms-cl', p);
        const draw = () => {
          const v = inp.value.trim();
          const cs = D.contacts(sys).filter(c => !v || c.name.includes(v) || c.phone.replace(/\s/g, '').includes(v.replace(/\s/g, ''))).sort(D.cmpName);
          cl.innerHTML = cs.map(c => ui.li({ title: c.name, sub: c.phone, avatar: ui.avatar(c.name), attrs: ' data-n="' + esc(c.name) + '"' })).join('') +
            (/^[\d+\s]{3,}$/.test(v) ? ui.li({ title: '发送至 ' + v, icon: 'send', attrs: ' data-n="' + esc(v) + '"' }) : '');
        };
        draw(); inp.addEventListener('input', draw);
        setTimeout(() => inp.focus(), 400);
        cl.addEventListener('click', e => {
          const r = e.target.closest('[data-n]'); if (!r) return;
          const name = r.dataset.n, l = D.threads(sys);
          let t = l.find(x => x.name === name);
          if (!t) { const c = D.contacts(sys).find(x => x.name === name); t = { id: 't' + Date.now(), name, num: c ? c.phone : name, unread: 0, msgs: [] }; l.unshift(t); D.saveThreads(sys, l); }
          st.pop(false); openThread(t.id, true);
        });
        return p;
      }

      /* ---------- 搜索 ---------- */
      function searchPage() {
        const p = ui.page({ title: '', bar: false });
        p.content.innerHTML = '<div class="st-sbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><input placeholder="搜索对话" spellcheck="false"></div><div class="ms-res"></div>';
        const inp = q('input', p), res = q('.ms-res', p);
        const draw = () => {
          const v = inp.value.trim(); if (!v) { res.innerHTML = '<div class="st-hint">' + ic('search', 's20') + '<span>按姓名或短信内容搜索</span></div>'; return; }
          const hits = []; D.threads(sys).forEach(t => t.msgs.forEach(m => { if (m.text.includes(v) || t.name.includes(v)) hits.push({ t, m }); }));
          res.innerHTML = hits.slice(0, 30).map(x => ui.li({ title: x.t.name, sub: x.m.text, avatar: ui.avatar(x.t.name), attrs: ' data-id="' + x.t.id + '"' })).join('') || '<div class="st-hint">没有结果</div>';
        };
        draw(); inp.addEventListener('input', draw); setTimeout(() => inp.focus(), 400);
        q('[data-x="back"]', p).addEventListener('click', () => st.pop());
        res.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) { st.pop(false); openThread(r.dataset.id); } });
        return p;
      }

      function handle(a, first) {
        if (!a) return;
        if (a.thread) { st.reset(); openThread(a.thread, a.focus); }
        else if (a.to) {
          const l = D.threads(sys); let t = l.find(x => x.num.replace(/\s/g, '') === String(a.to).replace(/\s/g, '') || x.name === a.name);
          if (!t) { t = { id: 't' + Date.now(), name: a.name || a.to, num: a.to, unread: 0, msgs: [] }; l.unshift(t); D.saveThreads(sys, l); }
          st.reset(); openThread(t.id, true);
        } else if (a.compose) { st.reset(); st.push(composePage()); }
      }
      handle(args, true);
      api.on('args', a => handle(a));
    }
  });
  NS.msgIncoming = incoming;
})();
