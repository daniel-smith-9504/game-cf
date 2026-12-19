/* ===========================================================
   macOS 应用 · 信息（会话列表 + 置顶、气泡带尾巴、时间分隔、已送达/已读、正在输入、自动回复、表情、新建会话）
   联系人来自 NS.people(S)，会话持久化在 app store
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid, fmtDate, pad } = OSSim.u;
  const MIN = 60e3, HOUR = 36e5, DAY = 864e5;
  const EMOJI = '😀😂🥹😊😍🥰😘😎🤔😴😭😡👍👏🙏💪🎉❤️🔥✨🌟☀️🌧️🍜🍰☕️🍺🎂🎁📷✈️🚗🏠📚💻⚽️🐱🐶🌸🍀👌🙌😅🤣😇🤗🤩😢'.match(/\p{Extended_Pictographic}️?/gu);
  const REPLIES = {
    q: ['可以呀 👌', '没问题！', '我看一下，稍后回复你', '嗯嗯，好的', '应该可以，我确认一下'],
    hi: ['在的～', '哈喽！', '你好呀 😊', '怎么啦？'],
    thx: ['不客气 😊', '小事一桩', '应该的！'],
    any: ['好的', '收到 👍', '哈哈哈哈', '真的吗？', '太好了！', '明白了', '嗯嗯', '那就这么定了', '我晚点打给你', '👍']
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function replyFor(text) {
    if (/谢|thank/i.test(text)) return pick(REPLIES.thx);
    if (/^(在吗|你好|hi|hello|哈喽|嗨)/i.test(text)) return pick(REPLIES.hi);
    if (/[?？吗呢]$|能不能|可以|要不要/.test(text)) return pick(REPLIES.q);
    return pick(REPLIES.any);
  }
  function seed(P) {
    const now = Date.now(), all = P.all(), by = n => (all.find(c => c.name === n) || all[0]).id;
    const m = (me, text, ago) => ({ me, text, t: now - ago, read: true });
    return [
      { id: uid('v'), cid: by('妈妈'), pinned: true, unread: 1, msgs: [m(false, '周末回家吃饭吗？', 26 * HOUR), m(true, '回的，周六中午到', 25.8 * HOUR), m(false, '好，给你做红烧肉 😋', 25.7 * HOUR), m(false, '天冷了记得多穿点', 40 * MIN)] },
      { id: uid('v'), cid: by('王小明'), unread: 2, msgs: [m(true, '设计稿我看了，整体不错', 3 * HOUR), m(false, '好的，那我周五前出切图', 2.9 * HOUR), m(false, '下午的会改到 3 点了', 12 * MIN), m(false, '别忘了带电脑', 11 * MIN)] },
      { id: uid('v'), cid: by('李华'), msgs: [m(false, '晚上一起吃火锅？', 27 * HOUR), m(true, '好啊！几点？', 26.9 * HOUR), m(false, '7 点，老地方', 26.8 * HOUR), m(true, '👌', 26.7 * HOUR)] },
      { id: uid('v'), cid: by('陈静'), msgs: [m(false, '照片发你了，看看哪张好看', 3 * DAY), m(true, '第二张！光线最好', 3 * DAY - 10 * MIN)] },
      { id: uid('v'), cid: by('Emma Wilson'), msgs: [m(false, 'Are we still on for the call tomorrow?', 5 * DAY), m(true, 'Yes! 10am works for me.', 5 * DAY - 20 * MIN), m(false, 'Great, talk then 🙂', 5 * DAY - 18 * MIN)] },
      { id: uid('v'), cid: by('孙悦'), msgs: [m(false, '本周读书会读《置身事内》第 3 章', 9 * DAY), m(true, '收到，周日见', 9 * DAY - HOUR)] }
    ];
  }
  function timeLabel(t, long) {
    const d = new Date(t), s = new Date(); s.setHours(0, 0, 0, 0);
    if (t >= s.getTime()) return long ? '今天 ' + fmtDate(d, 'HH:mm') : fmtDate(d, 'HH:mm');
    if (t >= s.getTime() - DAY) return long ? '昨天 ' + fmtDate(d, 'HH:mm') : '昨天';
    if (t >= s.getTime() - 6 * DAY) return OSSim.u.WD_L[d.getDay()] + (long ? ' ' + fmtDate(d, 'HH:mm') : '');
    return fmtDate(d, long ? 'YYYY年M月D日 HH:mm' : 'YYYY/M/D');
  }

  NS.defineApp({
    id: 'messages', name: '信息', icon: 'messages', bundle: '信息.app', procName: 'Messages', keywords: 'messages imessage 短信 聊天 信息',
    titlebar: 'toolbar', sidebar: 290, w: 920, h: 620, minW: 640, minH: 380, single: true, cls: 'ms-win',
    about: { version: '14.0', build: '1300.40.4' },
    menus(api, S) {
      const M = api.ms, has = !!(M && api.win);
      return [
        { title: '文件', items: [{ label: '新建信息', key: '⌘N', disabled: !has, action: () => M.compose() }, { label: '打开', key: '⌘O', disabled: true }, '-', { label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }, '-', { label: '删除对话…', disabled: !has || !M.cur, action: () => M.delConv() }] },
        S.stdEditMenu(),
        { title: '显示', items: [{ label: '显示所有对话', checked: true }, { label: '显示已知发件人', disabled: true }, { label: '显示未知发件人', disabled: true }, '-', { label: '显示最近删除', disabled: true }] },
        { title: '对话', items: [{ label: '置顶', disabled: !has || !M.cur, action: () => M.pin() }, { label: '标记为已读', disabled: !has || !M.cur, action: () => M.markRead() }, '-', { label: '详细信息', key: '⌘I', disabled: !has || !M.cur, action: () => M.info() }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, P = NS.people(S);
      let convs = store.get('convs', null); if (!convs) { convs = seed(P); store.set('convs', convs); }
      const M = api.ms = { cur: null, q: '', composing: false };
      const save = () => store.set('convs', convs);
      const conv = id => convs.find(c => c.id === id);
      const nameOf = c => { const p = P.get(c.cid); return p ? p.name : (c.name || '未知'); };
      api.toolbar.innerHTML = '<div class="ms-tb-to"><span class="ms-to-label">收件人：</span><input class="ms-to-in" placeholder=""><span class="ms-to-name"></span></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="video" title="FaceTime 通话">' + S.A.glyph('video', { size: 18 }) + '</button><button class="mx-tbtn" data-a="info" title="详细信息">' + NS.sym('info') + '</button>';
      body.innerHTML = '<div class="mx-sidebar ms-sb"><div class="ms-sb-top"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div><button class="mx-tbtn ms-compose" title="新建信息">' + NS.sym('compose') + '</button></div><div class="ms-pins"></div><div class="ms-list"></div></div>' +
        '<div class="mx-main ms-main"><div class="ms-chat"></div><div class="ms-sugg"></div><div class="ms-input"><button class="ms-app" title="App">' + NS.symSvg('plus', 14) + '</button><div class="ms-field"><div class="ms-ed" contenteditable="true" data-ph="iMessage 信息"></div><button class="ms-emo" title="表情">😊</button></div></div></div>';
      const pins = body.querySelector('.ms-pins'), list = body.querySelector('.ms-list'), chat = body.querySelector('.ms-chat'), ed = body.querySelector('.ms-ed'), sugg = body.querySelector('.ms-sugg');
      const toIn = api.toolbar.querySelector('.ms-to-in'), toName = api.toolbar.querySelector('.ms-to-name');
      const typing = {};   // convId → true

      function renderList() {
        const arr = convs.slice().sort((a, b) => last(b).t - last(a).t).filter(c => !M.q || (nameOf(c) + c.msgs.map(m => m.text).join(' ')).indexOf(M.q) >= 0);
        const pinned = M.q ? [] : arr.filter(c => c.pinned), rest = M.q ? arr : arr.filter(c => !c.pinned);
        pins.innerHTML = pinned.map(c => '<div class="ms-pin' + (c.id === M.cur ? ' mx-sel' : '') + '" data-v="' + c.id + '">' + P.avatar(P.get(c.cid), 56) + (c.unread ? '<i class="ms-dot"></i>' : '') + '<span>' + esc(nameOf(c)) + '</span></div>').join('');
        list.innerHTML = (M.composing ? '<div class="ms-row mx-sel ms-new"><div class="ms-av">' + NS.monogram('?', 40) + '</div><div class="ms-rt"><b>新信息</b></div></div>' : '') +
          rest.map(c => { const l = last(c); return '<div class="ms-row' + (c.id === M.cur && !M.composing ? ' mx-sel' : '') + '" data-v="' + c.id + '">' + (c.unread ? '<i class="ms-dot"></i>' : '') + '<div class="ms-av">' + P.avatar(P.get(c.cid), 40) + '</div><div class="ms-rt"><div class="ms-rt1"><b>' + esc(nameOf(c)) + '</b><span>' + timeLabel(l.t) + '</span></div><p>' + esc((l.me ? '' : '') + l.text) + '</p></div></div>'; }).join('');
      }
      const last = c => c.msgs[c.msgs.length - 1] || { t: 0, text: '' };
      function renderChat() {
        const c = conv(M.cur);
        body.querySelector('.ms-main').classList.toggle('ms-composing', M.composing);
        if (M.composing) { chat.innerHTML = ''; toIn.value = ''; setTimeout(() => toIn.focus(), 20); return; }
        if (!c) { chat.innerHTML = '<div class="ms-empty">没有对话</div>'; toName.textContent = ''; return; }
        toName.innerHTML = esc(nameOf(c));
        let html = '<div class="ms-head">' + P.avatar(P.get(c.cid), 52) + '<b>' + esc(nameOf(c)) + '</b><span>iMessage 信息</span></div>', prevT = 0;
        c.msgs.forEach((m, i) => {
          if (m.t - prevT > HOUR) html += '<div class="ms-time">' + timeLabel(m.t, true) + '</div>';
          prevT = m.t;
          const next = c.msgs[i + 1], tail = !next || next.me !== m.me || next.t - m.t > HOUR;
          const emojiOnly = /^(\p{Extended_Pictographic}️?){1,3}$/u.test(m.text.trim());
          html += '<div class="ms-b ' + (m.me ? 'ms-me' : 'ms-them') + (tail ? ' ms-tail' : '') + (emojiOnly ? ' ms-emoji' : '') + '"><span>' + esc(m.text) + '</span></div>';
        });
        const lm = [...c.msgs].reverse().find(m => m.me);
        if (lm && last(c).me) html += '<div class="ms-status">' + (lm.read ? '已读 ' + fmtDate(new Date(lm.readT || lm.t), 'HH:mm') : '已送达') + '</div>';
        if (typing[c.id]) html += '<div class="ms-b ms-them ms-tail ms-typing"><span><i></i><i></i><i></i></span></div>';
        chat.innerHTML = html;
        chat.scrollTop = chat.scrollHeight;
      }
      function render() { renderList(); renderChat(); api.refreshMenus(); }
      M.open = id => { M.composing = false; M.cur = id; const c = conv(id); if (c && c.unread) { c.unread = 0; save(); } render(); setTimeout(() => ed.focus(), 20); };
      M.compose = () => { M.composing = true; M.cur = null; render(); };
      M.forContact = cid => { let c = convs.find(x => x.cid === cid); if (!c) { c = { id: uid('v'), cid, msgs: [] }; convs.push(c); save(); } M.open(c.id); };
      M.pin = () => { const c = conv(M.cur); if (c) { c.pinned = !c.pinned; save(); renderList(); } };
      M.markRead = () => { const c = conv(M.cur); if (c) { c.unread = 0; save(); renderList(); } };
      M.delConv = async () => {
        const c = conv(M.cur); if (!c) return;
        const r = await api.alert({ icon: S.icon('messages', 64), title: '你确定要删除这个对话吗？', message: '此对话将从所有设备上删除。', buttons: [{ label: '删除', primary: true }, { label: '取消', cancel: true }] });
        if (r.index === 0) { convs = convs.filter(x => x !== c); save(); M.cur = null; render(); }
      };
      M.info = () => { const c = conv(M.cur); if (c) S.openApp('contacts', { select: c.cid }); };

      // 发出去之前过内容安全检查（core/safety.js）：查的时候输入框只读、右侧转圈；不通过 →「无法发送信息。」提示框，文字留着改
      const field = body.querySelector('.ms-field');
      let busy = false;
      function send() {
        const text = ed.innerText.replace(/\n+$/, '').trim();
        if (!text || busy) return;
        const c = conv(M.cur); if (!c) return;
        busy = true; ed.contentEditable = 'false';
        OSSim.safety.busy(text, 'chat', on => field.classList.toggle('ms-checking', on)).then(r => {
          busy = false; ed.contentEditable = 'true';
          if (!r.ok) {
            Promise.resolve(api.alert({ icon: S.icon('messages', 64), title: '无法发送信息。', message: r.reason + '。请修改后再试。', buttons: ['好'] })).then(() => ed.focus());
            return;
          }
          deliver(c, text);
        });
      }
      function deliver(c, text) {
        c.msgs.push({ me: true, text, t: Date.now(), read: false });
        ed.textContent = ''; save(); render();
        const cid = c.id;
        api.timeout(() => { const m = [...c.msgs].reverse().find(x => x.me); if (m) { m.read = true; m.readT = Date.now(); } typing[cid] = true; if (M.cur === cid) renderChat(); }, 900 + Math.random() * 600);
        api.timeout(() => {
          typing[cid] = false;
          const reply = replyFor(text);
          c.msgs.push({ me: false, text: reply, t: Date.now(), read: true });
          if (M.cur !== cid || !api.isActive()) { c.unread = (c.unread || 0) + 1; S.notify({ app: 'messages', title: nameOf(c), body: reply, action: () => { S.openApp('messages'); M.open(cid); } }); }
          save(); render();
        }, 2400 + Math.random() * 1800);
      }
      ed.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
      });
      ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text')); });
      if (OSSim.web && OSSim.web.guardEditable) OSSim.web.guardEditable(ed, { plain: true, paste: false });   // 拖入网页内容也只插文字
      body.querySelector('.ms-emo').addEventListener('click', e => {
        const pop = h('<div class="ms-emopop">' + EMOJI.map(x => '<span>' + x + '</span>').join('') + '</div>');
        S.el.pop.appendChild(pop);
        const r = NS.ui.localRect(e.currentTarget, S.el.pop);
        pop.style.left = Math.max(8, r.x + r.w - 300) + 'px'; pop.style.top = (r.y - pop.offsetHeight - 8) + 'px';
        const out = ev => { if (!pop.contains(ev.target)) close(); };
        setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
        function close() { document.removeEventListener('pointerdown', out, true); pop.remove(); }
        pop.addEventListener('click', ev => { const s = ev.target.closest('span'); if (!s) return; ed.focus(); document.execCommand('insertText', false, s.textContent); close(); });
      });
      body.querySelector('.ms-app').addEventListener('click', e => api.menu([{ label: '照片', icon: NS.iconSvg('photos', { size: 16 }), disabled: true }, { label: '贴纸', disabled: true }, { label: '#images', disabled: true }, { label: 'Memoji 贴纸', disabled: true }], { anchor: e.currentTarget, side: 'top', align: 'start', gap: 6 }));
      // 新建：收件人输入
      toIn.addEventListener('input', () => {
        const res = P.find(toIn.value);
        sugg.innerHTML = res.slice(0, 6).map(p => '<div class="ms-sg" data-c="' + p.id + '">' + P.avatar(p, 28) + '<div><b>' + esc(p.name) + '</b><span>' + esc((p.phones[0] || [, ''])[1] || (p.emails[0] || [, ''])[1]) + '</span></div></div>').join('');
      });
      toIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const f = sugg.querySelector('[data-c]'); if (f) { sugg.innerHTML = ''; M.forContact(f.dataset.c); } } if (e.key === 'Escape') { M.composing = false; sugg.innerHTML = ''; M.cur = convs[0] && convs[0].id; render(); } });
      sugg.addEventListener('click', e => { const f = e.target.closest('[data-c]'); if (f) { sugg.innerHTML = ''; M.forContact(f.dataset.c); } });
      body.addEventListener('click', e => { const r = e.target.closest('[data-v]'); if (r) M.open(r.dataset.v); });
      body.addEventListener('contextmenu', e => {
        const r = e.target.closest('[data-v]'); if (!r) return; e.preventDefault();
        M.cur = r.dataset.v; const c = conv(M.cur);
        api.menu([{ label: c.pinned ? '取消置顶' : '置顶', action: M.pin }, { label: '标记为已读', disabled: !c.unread, action: M.markRead }, '-', { label: '显示详细信息', action: M.info }, '-', { label: '删除…', action: M.delConv }], S.evPos(e));
      });
      body.querySelector('.ms-compose').addEventListener('click', M.compose);
      const si = body.querySelector('.ms-sb input');
      si.addEventListener('input', () => { M.q = si.value.trim(); renderList(); });
      si.addEventListener('keydown', e => e.stopPropagation());
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const c = conv(M.cur); if (!c) return;
        if (b.dataset.a === 'video') S.openApp('facetime', { call: c.cid }); else M.info();
      });
      api.sub('people', renderList);
      api.onArgs(a => { if (a && a.contact) M.forContact(a.contact); });
      if (api.args && api.args.contact) M.forContact(api.args.contact);
      else { const first = convs.slice().sort((a, b) => (b.pinned ? 0 : last(b).t) - (a.pinned ? 0 : last(a).t))[0]; M.open(first ? first.id : null); }
    }
  });
})();
