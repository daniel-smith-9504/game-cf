/* ===========================================================
   macOS 应用 · 邮件（邮箱侧栏 + 邮件列表 + 阅读区；写邮件为单独窗口，可发送/存草稿；回复/转发/删除/旗标；持久化）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid, fmtDate } = OSSim.u;
  const HOUR = 36e5, DAY = 864e5;
  const BOXES = [['inbox', '收件箱', 'inbox'], ['flagged', '旗标', 'flag'], ['drafts', '草稿', 'doc'], ['sent', '已发送', 'share'], ['junk', '垃圾邮件', 'xmark'], ['trash', '废纸篓', 'trash'], ['archive', '归档', 'folder']];
  const ME = { name: '用户', email: 'user@example.com' };
  const SEND_SVG = '<svg width="18" height="18" viewBox="0 0 16 16"><path d="M14.5 1.5 1.8 6.9l5 1.4 1.4 5Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="m6.8 8.3 3.2-3.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  const REPLY_SVG = '<svg width="18" height="18" viewBox="0 0 16 16"><path d="M6 3.5 2 7.5l4 4M2.4 7.5h7a4.5 4.5 0 0 1 4.5 4.5v.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const REPLYALL_SVG = '<svg width="20" height="18" viewBox="0 0 18 16"><path d="M8 3.5 4 7.5l4 4M5 3.5 1 7.5l4 4M4.4 7.5h7a4.5 4.5 0 0 1 4.5 4.5v.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FWD_SVG = '<svg width="18" height="18" viewBox="0 0 16 16"><path d="m10 3.5 4 4-4 4M13.6 7.5h-7A4.5 4.5 0 0 0 2 12v.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function seed(P) {
    const now = Date.now(), all = P.all(), c = n => all.find(x => x.name === n);
    const from = n => { const p = c(n); return p ? { name: p.name, email: p.emails[0] ? p.emails[0][1] : n + '@example.com' } : { name: n, email: 'noreply@example.com' }; };
    const m = (box, f, subject, body, ago, o) => Object.assign({ id: uid('m'), box, from: f, to: [ME], subject, body, t: now - ago, read: true, flag: false }, o || {});
    return [
      m('inbox', from('王小明'), '新版首页设计稿评审', '你好，\n\n新版首页的设计稿已经上传到共享文件夹，评审会安排在周四下午 3 点，地点是 3 楼会议室。\n\n需要提前看的内容：\n1. 首页信息架构调整\n2. 深色模式配色\n3. 新的插画风格\n\n有问题随时找我。\n\n小明', 40 * 60e3, { read: false }),
      m('inbox', { name: '示例银行', email: 'service@bank.example.com' }, '您的 11 月信用卡账单已出', '尊敬的客户：\n\n您本期账单金额为 ¥2,345.67，到期还款日为 12 月 8 日。\n\n（这是一封示例邮件。）', 3 * HOUR, { read: false }),
      m('inbox', from('Emma Wilson'), 'Re: Project timeline', 'Hi,\n\nThanks for the update! The new timeline looks good to me. Let\'s sync again next Tuesday.\n\nBest,\nEmma', 6 * HOUR, { flag: true }),
      m('inbox', from('孙悦'), '本周读书会：《置身事内》第三章', '各位书友：\n\n本周日下午 2 点在图书馆二楼活动室，我们一起读《置身事内》第三章。欢迎带朋友来！\n\n孙悦', 26 * HOUR),
      m('inbox', { name: 'BiliBiliOS 团队', email: 'hello@bilibilios.example.com' }, '欢迎使用 BiliBiliOS 的 macOS 复刻', '你好！\n\n这是一个用网页技术复刻的 macOS Sequoia 界面。邮件应用可以写邮件、回复、转发、存草稿，联系人回信会自动出现在收件箱里。\n\n本作品与 Apple 无关。\n\n—— BiliBiliOS 团队', 2 * DAY),
      m('inbox', from('杨帆'), '服务器维护通知', '大家好，本周六凌晨 2:00–4:00 进行服务器维护，期间测试环境不可用。', 3 * DAY),
      m('inbox', { name: '云盘', email: 'notice@cloud.example.com' }, '你的存储空间即将用完', '你的云盘已使用 92%。清理不需要的文件或升级存储方案。', 5 * DAY),
      m('inbox', from('陈静'), '周末拍的照片', '照片都整理好了，挑了几张最满意的发给你～', 8 * DAY),
      m('sent', ME, '季度总结 PPT 初稿', '小明你好，\n\n附件是季度总结的初稿，麻烦帮忙看看结构是否合理。\n\n谢谢！', 2 * DAY, { to: [from('王小明')] }),
      m('drafts', ME, '旅行计划', '大理 → 丽江 → 泸沽湖，大概 7 天……', 4 * DAY, { to: [from('李华')] }),
      m('junk', { name: '中奖通知', email: 'win@spam.example.com' }, '恭喜您获得大奖！！！', '点击领取……（垃圾邮件示例）', 4 * HOUR)
    ];
  }
  const timeLabel = t => { const d = new Date(t), s = new Date(); s.setHours(0, 0, 0, 0); return t >= s.getTime() ? fmtDate(d, 'HH:mm') : t >= s.getTime() - DAY ? '昨天' : t >= s.getTime() - 6 * DAY ? OSSim.u.WD_L[d.getDay()] : fmtDate(d, 'YYYY/M/D'); };

  function data(S) {
    if (S._mail) return S._mail;
    const st = S.appStore('mail'), P = NS.people(S);
    let mails = st.get('mails', null); if (!mails) { mails = seed(P); st.set('mails', mails); }
    return S._mail = {
      all: () => mails,
      get: id => mails.find(m => m.id === id),
      put(m) { const i = mails.findIndex(x => x.id === m.id); if (i >= 0) mails[i] = m; else mails.push(m); this.save(); },
      remove(id) { mails = mails.filter(m => m.id !== id); this.save(); },
      save() { st.set('mails', mails); S.emit('mail'); }
    };
  }

  /* ---------------- 写邮件窗口 ---------------- */
  function compose(S, o) {
    o = o || {};
    const D = data(S), P = NS.people(S);
    const w = S.openWindow('mail', { composeWin: true }, {
      def: { titlebar: 'toolbar', sidebar: 0, w: 640, h: 520, minW: 420, minH: 300, single: false, cls: 'ml-cwin' }, title: o.subject || '新邮件',
      render(body, api) {
        const draftId = o.draftId || null;
        api.toolbar.innerHTML = '<button class="mx-tbtn ml-send" data-a="send" title="发送">' + SEND_SVG + '</button><span class="mx-spacer"></span>' +
          '<button class="mx-tbtn" data-a="fmt" title="格式">' + NS.sym('textformat') + '</button><button class="mx-tbtn" data-a="attach" title="附件">' + NS.sym('square-on-square') + '</button><button class="mx-tbtn" data-a="photo" title="照片">' + NS.sym('photo') + '</button>';
        body.innerHTML = '<div class="ml-cmp"><label><span>收件人：</span><input data-f="to" value="' + esc(o.to || '') + '"></label><label><span>抄送：</span><input data-f="cc"></label>' +
          '<label><span>主题：</span><input data-f="subject" value="' + esc(o.subject || '') + '"></label><label class="ml-from"><span>发件人：</span>' + NS.ui.popupHtml([{ v: 'me', label: S.settings.userName + ' – ' + ME.email }], 'me', 'class="mx-popup mx-plain"') + '</label>' +
          '<textarea class="ml-body" spellcheck="false"></textarea><div class="ml-sugg"></div></div>';
        const f = k => body.querySelector('[data-f="' + k + '"]'), ta = body.querySelector('.ml-body'), sugg = body.querySelector('.ml-sugg');
        ta.value = o.body || '';
        let dirty = false;
        body.querySelectorAll('input,textarea').forEach(i => { i.addEventListener('keydown', e => e.stopPropagation()); i.addEventListener('input', () => { dirty = true; api.setEdited(true); if (i === f('subject')) api.setTitle(i.value || '新邮件'); }); });
        f('to').addEventListener('input', () => {
          const q = f('to').value.split(/[,，;]/).pop().trim();
          const res = q ? P.find(q).filter(p => p.emails.length) : [];
          sugg.innerHTML = res.slice(0, 5).map(p => '<div data-e="' + esc(p.emails[0][1]) + '">' + P.avatar(p, 22) + '<b>' + esc(p.name) + '</b><span>' + esc(p.emails[0][1]) + '</span></div>').join('');
        });
        sugg.addEventListener('pointerdown', e => {
          const it = e.target.closest('[data-e]'); if (!it) return; e.preventDefault();
          const parts = f('to').value.split(/[,，;]/); parts.pop(); parts.push(it.dataset.e); f('to').value = parts.map(s => s.trim()).filter(Boolean).join(', ') + ', '; sugg.innerHTML = '';
        });
        f('to').addEventListener('blur', () => setTimeout(() => { sugg.innerHTML = ''; }, 150));
        function recips() { return f('to').value.split(/[,，;]/).map(s => s.trim()).filter(Boolean).map(s => { const p = P.byEmail(s) || P.all().find(x => x.name === s); return p ? { name: p.name, email: p.emails[0] ? p.emails[0][1] : s } : { name: s.split('@')[0], email: s }; }); }
        function saveDraft() {
          D.put({ id: draftId || uid('m'), box: 'drafts', from: ME, to: recips(), subject: f('subject').value, body: ta.value, t: Date.now(), read: true, flag: false });
        }
        let busy = false;
        async function send() {
          if (busy) return;
          const to = recips();
          if (!to.length) { api.alert({ icon: S.icon('mail', 64), title: '此邮件没有收件人。', message: '请在"收件人"栏中至少输入一个收件人。', buttons: ['好'] }); return; }
          if (!f('subject').value.trim()) { const r = await api.alert({ icon: S.icon('mail', 64), title: '此邮件没有主题。', message: '你确定要发送不带主题的邮件吗？', buttons: [{ label: '发送', primary: true }, { label: '不发送', cancel: true }] }); if (r.index !== 0) return; }
          // 发出去之前过内容安全检查（core/safety.js；引用的原邮件"> …"不算）：查的时候"发送"按钮转圈、各栏只读；不通过 →「无法发送邮件。」提示框，窗口和内容都留着改
          if (busy) return;
          const subject = f('subject').value, text = ta.value, sb = api.toolbar.querySelector('.ml-send'), ins = body.querySelectorAll('input,textarea');
          busy = true; ins.forEach(i => { i.readOnly = true; });
          const r = await OSSim.safety.busy(subject + '\n' + text.replace(/^>.*$/gm, ''), 'mail', on => { sb.innerHTML = on ? '<span class="mx-spinner"></span>' : SEND_SVG; sb.disabled = on; });
          busy = false; ins.forEach(i => { i.readOnly = false; });
          if (!r.ok) { api.alert({ icon: S.icon('mail', 64), title: '无法发送邮件。', message: r.reason + '。请修改后再试。', buttons: ['好'] }); return; }
          if (draftId) D.remove(draftId);
          const m = { id: uid('m'), box: 'sent', from: ME, to, subject: subject || '（无主题）', body: text, t: Date.now(), read: true, flag: false };
          D.put(m);
          dirty = false; api.closeNow();
          const p = to.map(r => P.byEmail(r.email)).find(Boolean);
          if (p) setTimeout(() => {
            D.put({ id: uid('m'), box: 'inbox', from: { name: p.name, email: p.emails[0][1] }, to: [ME], subject: 'Re: ' + m.subject, body: '收到，谢谢！我看完回复你。\n\n' + p.name + '\n\n> ' + m.body.split('\n').slice(0, 3).join('\n> '), t: Date.now(), read: false, flag: false });
            S.notify({ app: 'mail', title: p.name, subtitle: 'Re: ' + m.subject, body: '收到，谢谢！我看完回复你。' });
          }, 4500);
        }
        api.toolbar.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b) return;
          if (b.dataset.a === 'send') send();
          else api.notify({ title: '邮件', body: b.dataset.a === 'fmt' ? '格式栏在复刻中未提供。' : '添加附件在复刻中未提供。' });
        });
        api.compose = { send, saveDraft };
        api.onClose(() => {
          if (!dirty || api._force) return;
          api.alert({ icon: S.icon('mail', 64), title: '要将此邮件存储为草稿吗？', message: '你可以稍后在"草稿"邮箱中继续编辑。', buttons: [{ label: '存储', primary: true }, { label: '取消', cancel: true }, '不存储'] }).then(r => {
            if (r.index === 0) { saveDraft(); api._force = true; api.closeNow(); } else if (r.index === 2) { api._force = true; api.closeNow(); }
          });
          return false;
        });
        setTimeout(() => (o.to ? (o.subject ? ta : f('subject')) : f('to')).focus(), 60);
      }
    });
    return w;
  }

  NS.defineApp({
    id: 'mail', name: '邮件', icon: 'mail', bundle: '邮件.app', procName: 'Mail', keywords: 'mail 邮件 电子邮件 email',
    titlebar: 'toolbar', sidebar: 200, w: 1040, h: 640, minW: 760, minH: 380, cls: 'ml-win',
    about: { version: '16.0', build: '3826.200.121' },
    launch(args, S) { if (args && args.compose) { compose(S, args.compose); return true; } },
    menus(api, S) {
      const L = api.ml, has = !!(L && api.win), sel = has && L.cur();
      if (api.compose) return [{ title: '文件', items: [{ label: '新建邮件', key: '⌘N', action: () => compose(S) }, '-', { label: '关闭', key: '⌘W', action: () => api.close() }, { label: '存储', key: '⌘S', action: () => api.compose.saveDraft() }] }, S.stdEditMenu(), { title: '邮件', items: [{ label: '发送', key: '⇧⌘D', action: () => api.compose.send() }] }];
      return [
        { title: '文件', items: [{ label: '新建邮件', key: '⌘N', action: () => compose(S) }, { label: '新建查看器窗口', key: '⌥⌘N', disabled: true }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }, '-', { label: '打印…', key: '⌘P', disabled: true }] },
        S.stdEditMenu(['-', { label: '删除', key: '⌘⌫', disabled: !sel, action: () => L.del() }]),
        { title: '显示', items: [{ label: '按日期排序', checked: true }, { label: '显示邮箱列表', key: '⇧⌘M', checked: true }] },
        { title: '邮箱', items: [{ label: '收取所有新邮件', key: '⇧⌘N', disabled: !has, action: () => L.fetch() }, '-', ...BOXES.map(([k, n]) => ({ label: n, disabled: !has, action: () => L.go(k) }))] },
        { title: '邮件', items: [
          { label: '回复', key: '⌘R', disabled: !sel, action: () => L.reply() }, { label: '全部回复', key: '⇧⌘R', disabled: !sel, action: () => L.reply(true) }, { label: '转发', key: '⇧⌘F', disabled: !sel, action: () => L.fwd() }, '-',
          { label: sel && !sel.read ? '标记为已读' : '标记为未读', key: '⇧⌘U', disabled: !sel, action: () => L.toggleRead() }, { label: sel && sel.flag ? '取消旗标' : '旗标', key: '⇧⌘L', disabled: !sel, action: () => L.flag() }, '-',
          { label: '移到"归档"', key: '⌃⌘A', disabled: !sel, action: () => L.move('archive') }, { label: '移到"垃圾邮件"', key: '⇧⌘J', disabled: !sel, action: () => L.move('junk') }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, D = data(S), P = NS.people(S);
      const L = api.ml = { box: 'inbox', sel: null, q: '' };
      api.toolbar.innerHTML = '<div class="ml-tb-l"><div class="ml-title"><b></b><span></span></div><span class="mx-spacer"></span><button class="mx-tbtn" data-a="filter" title="过滤">' + NS.sym('filter') + '</button><button class="mx-tbtn" data-a="new" title="写邮件">' + NS.sym('compose') + '</button></div>' +
        '<div class="ml-tb-r"><button class="mx-tbtn" data-a="reply" title="回复">' + REPLY_SVG + '</button><button class="mx-tbtn" data-a="replyall" title="全部回复">' + REPLYALL_SVG + '</button><button class="mx-tbtn" data-a="fwd" title="转发">' + FWD_SVG + '</button>' +
        '<button class="mx-tbtn" data-a="archive" title="归档">' + NS.sym('inbox') + '</button><button class="mx-tbtn" data-a="del" title="删除">' + NS.sym('trash') + '</button><button class="mx-tbtn" data-a="junk" title="垃圾邮件">' + NS.sym('xmark') + '</button><button class="mx-tbtn" data-a="flag" title="旗标">' + NS.sym('flag') + '</button>' +
        '<span class="mx-spacer"></span><div class="mx-search ml-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div></div>';
      body.innerHTML = '<div class="mx-sidebar ml-sb"></div><div class="mx-main ml-main"><div class="ml-list"></div><div class="ml-read"></div></div>';
      const sb = body.querySelector('.ml-sb'), list = body.querySelector('.ml-list'), read = body.querySelector('.ml-read');
      const inBox = (m, b) => b === 'flagged' ? m.flag && m.box !== 'trash' : m.box === b;
      function mails() { return D.all().filter(m => inBox(m, L.box) && (!L.q || (m.subject + m.body + m.from.name).indexOf(L.q) >= 0)).sort((a, b) => b.t - a.t); }
      L.cur = () => D.get(L.sel);
      function renderSb() {
        sb.innerHTML = '<div class="mx-sb-head">个人收藏</div>' + BOXES.slice(0, 4).map(row).join('') + '<div class="mx-sb-head">iCloud</div>' + BOXES.slice(4).map(row).join('');
        function row([k, n, ic]) { const un = D.all().filter(m => inBox(m, k) && !m.read).length, cnt = k === 'drafts' ? D.all().filter(m => m.box === 'drafts').length : un; return '<div class="mx-sb-item' + (L.box === k ? ' mx-sel' : '') + '" data-b="' + k + '">' + NS.sym(ic) + '<span class="mx-sb-label">' + n + '</span>' + (cnt ? '<span class="mx-sb-count">' + cnt + '</span>' : '') + '</div>'; }
      }
      function renderList() {
        const arr = mails(), box = BOXES.find(b => b[0] === L.box);
        api.toolbar.querySelector('.ml-title b').textContent = box[1];
        const un = arr.filter(m => !m.read).length;
        api.toolbar.querySelector('.ml-title span').textContent = arr.length + ' 封邮件' + (un ? '，' + un + ' 封未读' : '');
        if (L.sel && !arr.some(m => m.id === L.sel)) L.sel = null;
        list.innerHTML = arr.map(m => { const who = L.box === 'sent' || L.box === 'drafts' ? (m.to.map(t => t.name).join('、') || '无收件人') : m.from.name;
          return '<div class="ml-row' + (m.id === L.sel ? ' mx-sel' : '') + (m.read ? '' : ' ml-unread') + '" data-m="' + m.id + '">' + (m.read ? '' : '<i class="ml-dot"></i>') + (m.flag ? '<i class="ml-flag">' + NS.symSvg('flag-fill', 10) + '</i>' : '') +
            '<div class="ml-r1"><b>' + esc(who) + '</b><span>' + timeLabel(m.t) + '</span></div><div class="ml-subj">' + esc(m.subject || '（无主题）') + '</div><p>' + esc(m.body.replace(/\s+/g, ' ').slice(0, 120)) + '</p></div>'; }).join('') || '<div class="ml-none">没有邮件</div>';
      }
      function renderRead() {
        const m = L.cur();
        if (!m) { read.innerHTML = '<div class="ml-none">未选择邮件</div>'; return; }
        const p = P.byEmail(m.from.email);
        read.innerHTML = '<div class="ml-rh">' + (p ? P.avatar(p, 40) : NS.monogram(m.from.name, 40)) + '<div class="ml-rh-t"><div class="ml-rh-1"><b>' + esc(m.from.name) + '</b><span>' + fmtDate(new Date(m.t), 'YYYY年M月D日 HH:mm') + '</span></div><div class="ml-rh-s">' + esc(m.subject || '（无主题）') + '</div><div class="ml-rh-to">收件人：' + esc(m.to.map(t => t.name === ME.name ? S.settings.userName : t.name).join('、')) + '</div></div>' + (m.flag ? '<i class="ml-flag">' + NS.symSvg('flag-fill', 12) + '</i>' : '') + '</div>' +
          (m.box === 'drafts' ? '<div class="ml-draftbar">这是一封草稿。<button class="mx-btn mx-small" data-a="editdraft">继续编辑</button></div>' : '') +
          '<div class="ml-rb mx-selectable">' + esc(m.body).replace(/\n/g, '<br>') + '</div>';
      }
      function render() { renderSb(); renderList(); renderRead(); api.refreshMenus(); }
      L.go = b => { L.box = b; L.sel = null; render(); };
      L.select = id => { L.sel = id; const m = L.cur(); if (m && !m.read) { m.read = true; D.save(); } else { renderList(); renderRead(); } api.refreshMenus(); };
      const quote = m => '\n\n' + fmtDate(new Date(m.t), 'YYYY年M月D日 HH:mm') + '，' + m.from.name + ' <' + m.from.email + '> 写道：\n\n> ' + m.body.split('\n').join('\n> ');
      L.reply = all => { const m = L.cur(); if (!m) return; const to = [m.from.email].concat(all ? m.to.filter(t => t.email !== ME.email).map(t => t.email) : []); compose(S, { to: to.join(', '), subject: /^Re:/.test(m.subject) ? m.subject : 'Re: ' + m.subject, body: quote(m) }); };
      L.fwd = () => { const m = L.cur(); if (!m) return; compose(S, { subject: 'Fwd: ' + m.subject, body: '\n\n开始转发的邮件：\n发件人：' + m.from.name + ' <' + m.from.email + '>\n主题：' + m.subject + '\n\n' + m.body }); };
      L.del = () => { const m = L.cur(); if (!m) return; if (m.box === 'trash') D.remove(m.id); else { m.box = 'trash'; D.save(); } L.sel = null; render(); };
      L.move = b => { const m = L.cur(); if (!m) return; m.box = b; L.sel = null; D.save(); };
      L.flag = () => { const m = L.cur(); if (m) { m.flag = !m.flag; D.save(); } };
      L.toggleRead = () => { const m = L.cur(); if (m) { m.read = !m.read; D.save(); } };
      L.fetch = () => { const b = api.toolbar.querySelector('.ml-title span'); b.textContent = '正在检查新邮件…'; setTimeout(render, 900); };
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        ({ new: () => compose(S), reply: () => L.reply(), replyall: () => L.reply(true), fwd: L.fwd, del: L.del, flag: L.flag, archive: () => L.move('archive'), junk: () => L.move('junk'),
          filter: () => api.menu([{ label: '未读', action: () => { L.q = ''; list.querySelectorAll('.ml-row:not(.ml-unread)').forEach(x => x.style.display = 'none'); } }, { label: '旗标', action: () => L.go('flagged') }, '-', { label: '显示全部', action: renderList }], { anchor: b, side: 'bottom', align: 'start', gap: 2 }) }[b.dataset.a] || (() => {}))();
      });
      body.addEventListener('click', e => {
        const bx = e.target.closest('[data-b]'); if (bx) { L.go(bx.dataset.b); return; }
        const r = e.target.closest('[data-m]'); if (r) { L.select(r.dataset.m); return; }
        if (e.target.closest('[data-a="editdraft"]')) { const m = L.cur(); compose(S, { to: m.to.map(t => t.email).join(', '), subject: m.subject, body: m.body, draftId: m.id }); }
      });
      body.addEventListener('dblclick', e => { const r = e.target.closest('[data-m]'); if (r && L.box === 'drafts') { const m = D.get(r.dataset.m); compose(S, { to: m.to.map(t => t.email).join(', '), subject: m.subject, body: m.body, draftId: m.id }); } });
      body.addEventListener('contextmenu', e => {
        const r = e.target.closest('[data-m]'); if (!r) return; e.preventDefault(); L.select(r.dataset.m); const m = L.cur();
        api.menu([{ label: '回复', action: () => L.reply() }, { label: '全部回复', action: () => L.reply(true) }, { label: '转发', action: L.fwd }, '-', { label: m.read ? '标记为未读' : '标记为已读', action: L.toggleRead }, { label: m.flag ? '取消旗标' : '旗标', action: L.flag }, '-', { label: '移到"归档"', action: () => L.move('archive') }, { label: '删除', action: L.del }], S.evPos(e));
      });
      const si = api.toolbar.querySelector('.ml-search input');
      si.addEventListener('input', () => { L.q = si.value.trim(); renderList(); });
      si.addEventListener('keydown', e => e.stopPropagation());
      api.listen(document, 'keydown', e => { if (api.isActive() && (e.key === 'Backspace' || e.key === 'Delete') && L.sel && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) L.del(); });
      api.sub('mail', render);
      const first = mails()[0]; if (first) L.sel = first.id;
      render();
    }
  });
  NS.mailCompose = compose;
})();
