/* iPadOS · 邮件：邮箱栏 + 邮件列表 + 阅读窗格；撰写/回复/转发/发送、删除、旗标、未读、归档、垃圾邮件、搜索、发送后自动回信
   数据：'app.mail.items' = [{id,box,from,addr,to,subject,body,date,read,flag}]，box = inbox|sent|drafts|trash|junk|archive */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const H = 3600e3, D = 864e5;
  const BOXES = [
    { id: 'inbox', name: '收件箱', icon: 'tray', color: '#007aff' },
    { id: 'flag', name: '旗标', icon: 'flag-fill', color: '#ff9500' },
    { id: 'drafts', name: '草稿', icon: 'doc-text', color: '#007aff' },
    { id: 'sent', name: '已发送', icon: 'arrow-up-circle-fill', color: '#007aff' },
    { id: 'junk', name: '垃圾邮件', icon: 'exclamation-circle-fill', color: '#007aff' },
    { id: 'trash', name: '废纸篓', icon: 'trash-fill', color: '#007aff' },
    { id: 'archive', name: '归档', icon: 'folder-fill', color: '#007aff' }
  ];
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function seed() {
    const n = Date.now();
    const m = (from, addr, subject, body, ago, o) => Object.assign({ id: uid(), box: 'inbox', from, addr, to: 'me@icloud.example', subject, body, date: n - ago, read: false, flag: false }, o);
    return [
      m('林晓雨', 'xiaoyu@mail.example', '周末露营的安排', '嗨，\n\n这周六的露营我已经订好了营地，早上九点在小区门口集合。帐篷和炉具我来带，你负责带饮料和零食就好。\n\n天气预报说周六晴，夜里有点凉，记得带件外套。\n\n晓雨', 0.6 * H),
      m('Orchard 团队', 'no-reply@orchard.example', '你的云存储即将用完', '你好，\n\n你的云存储已使用 4.8 GB（共 5 GB）。为避免备份中断，建议清理不需要的文件，或升级到更大的存储空间。\n\n你可以在“设置 > 云端”中管理存储空间。\n\nOrchard 团队', 3 * H),
      m('张经理', 'zhang@corp.example', '下周一的项目评审', '你好，\n\n下周一上午 10:00 在三号会议室进行项目评审，请提前准备好进度汇报（10 分钟以内）和风险清单。\n\n如有冲突请今天内回复我。\n\n张', 7 * H, { flag: true }),
      m('快递通知', 'express@post.example', '您的包裹已到达小区驿站', '您的包裹（取件码 5-2-1837）已放入小区南门驿站，请于 3 日内凭取件码领取。营业时间 8:00-21:00。', 20 * H, { read: true }),
      m('读书会', 'club@books.example', '本月共读书目投票', '各位书友：\n\n本月共读书目候选如下，请在周五前回复序号投票：\n1. 《城市与它不确定的墙》\n2. 《小径分岔的花园》\n3. 《雪国》\n\n期待你的选择！', 1.2 * D, { read: true }),
      m('爸爸', 'dad@mail.example', '回家吃饭', '这周末回来吗？你妈妈想包饺子，让我问问你，要不要带朋友一起。', 1.6 * D),
      m('李想', 'lixiang@mail.example', 'Re: 旅行照片', '照片我已经整理好了，共 126 张，放在共享相簿里了。挑了几张最好的，你看看喜不喜欢。\n\n下次我们去海边吧。', 2.3 * D, { read: true }),
      m('银行服务', 'service@bank.example', '本月电子对账单已生成', '尊敬的客户：\n\n您的本月电子对账单已生成，请登录网上银行查看。提醒：银行不会通过邮件索要您的密码或验证码。', 3 * D, { read: true }),
      m('设计周刊', 'weekly@design.example', '本周精选：极简界面的十个细节', '本期内容：\n• 间距比颜色更重要\n• 为什么圆角要连续\n• 动效的 300 毫秒法则\n• 深色模式不是简单反色\n\n阅读全文请访问我们的网站。', 4 * D, { read: true }),
      m('抽奖中心', 'win@promo-now.example', '恭喜您中奖！！立即领取', '点击链接领取您的奖品，限时 5 分钟！', 5 * D, { box: 'junk' }),
      m('我', 'me@icloud.example', '读书笔记', '本周读完两章，主要收获：先做能做的，再想不能做的。', 6 * D, { box: 'sent', read: true, to: 'club@books.example' }),
      m('陈老师', 'chen@school.example', '实验报告提交提醒', '同学你好，实验报告的截止时间是本周日 23:59，请通过课程平台提交 PDF 文件。', 8 * D, { box: 'archive', read: true })
    ];
  }
  function fdate(t, full) {
    const d = new Date(t), n = new Date(), sod = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const hm = d.getHours() + ':' + U.pad(d.getMinutes(), 2), dd = Math.round((sod(n) - sod(d)) / D);
    if (full) return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm;
    if (dd === 0) return hm; if (dd === 1) return '昨天';
    if (dd < 7) return U.WD_L[d.getDay()];
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }
  NS.defineApp({
    id: 'mail', name: '邮件', icon: 'mail', category: '效率', statusBar: 'auto',
    shortcuts: [{ title: '撰写邮件', icon: 'plus-circle-fill', action: 'compose' }],
    render(view, api) {
      const ui = api.ui, sys = api.sys;
      let items = api.store.get('items', null);
      if (!items) { items = seed(); api.store.set('items', items); }
      const save = () => { api.store.set('items', items); badge(); };
      let box = 'inbox', sel = null, q = '';
      const inBox = (m, b) => b === 'flag' ? m.flag && m.box !== 'trash' : m.box === b;
      const unread = b => items.filter(m => inBox(m, b) && !m.read).length;
      const badge = () => { api.badge(unread('inbox')); const c = U.q('.ml-ub', view); };
      view.innerHTML = '<div class="ml-root"></div>';
      const cols = ui.columns(U.q('.ml-root', view), [{ id: 'box', width: 290 }, { id: 'list', width: 380 }, { id: 'read' }], { compactAt: 760, minMain: 380, backTitles: { list: '邮箱', read: '收件箱' } });
      const boxEl = cols.col('box'), listEl = cols.col('list'), readEl = cols.col('read');
      boxEl.innerHTML = '<div class="ml-pane"><div class="ml-bar"><span></span><button class="pd-btn ml-edit">编辑</button></div><h1 class="ml-h1">邮箱</h1><div class="ml-bx pd-scroll"></div></div>';
      listEl.innerHTML = '<div class="ml-pane"><div class="ml-bar"><button class="pd-btn ml-back"></button><span class="ml-bar-r"><button class="pd-btn ml-sort" title="筛选">' + NS.sf('line-3-decrease', { size: 22 }) + '</button><button class="pd-btn ml-new" title="撰写">' + NS.sf('plus-circle-fill', { size: 24 }) + '</button></span></div><h1 class="ml-h1 ml-lt"></h1><div class="ml-sb"></div><div class="ml-ls pd-scroll"></div></div>';
      readEl.innerHTML = '<div class="ml-pane"><div class="ml-bar ml-rbar"><button class="pd-btn ml-back2"></button><span class="ml-bar-r"></span></div><div class="ml-rd pd-scroll"></div></div>';
      const bxList = U.q('.ml-bx', boxEl), lt = U.q('.ml-lt', listEl), ls = U.q('.ml-ls', listEl), rd = U.q('.ml-rd', readEl), rbtn = U.q('.ml-bar-r', readEl);
      let onlyUnread = false;
      const sb = ui.searchBar({ placeholder: '搜索', onInput: v => { q = v.trim().toLowerCase(); paintList(); } });
      U.q('.ml-sb', listEl).appendChild(sb.el);
      const sfi = (n, s, c) => NS.sf(n, { size: s || 20, color: c });

      function paintBoxes() {
        bxList.innerHTML = '<div class="ml-grp">' + BOXES.map(b => { const u = unread(b.id), c = b.id === 'inbox' || b.id === 'flag' ? 0 : 0;
          return '<div class="ml-brow' + (b.id === box ? ' on' : '') + '" data-b="' + b.id + '"><span class="ml-bi" style="color:' + b.color + '">' + sfi(b.icon, 22, 'currentColor') + '</span><span class="ml-bn">' + b.name + '</span><span class="ml-bc">' + (u || '') + '</span></div>'; }).join('') + '</div>';
      }
      function cur() { return items.filter(m => inBox(m, box) && (!onlyUnread || !m.read) && (!q || (m.from + m.subject + m.body + m.addr).toLowerCase().indexOf(q) >= 0)).sort((a, b) => b.date - a.date); }
      function paintList() {
        const b = BOXES.find(x => x.id === box), l = cur();
        lt.textContent = b.name;
        U.q('.ml-back', listEl).innerHTML = cols.isCompact() ? sfi('chevron-left', 20) + '<span>邮箱</span>' : '';
        U.q('.ml-sort', listEl).classList.toggle('on', onlyUnread);
        if (!l.length) { ls.innerHTML = ui.empty('tray', q ? '无结果' : '无邮件', q ? '请尝试其他搜索词。' : ''); return; }
        ls.innerHTML = (onlyUnread ? '<div class="ml-filter">筛选条件：未读邮件</div>' : '') + l.map(m => {
          const who = box === 'sent' || box === 'drafts' ? '收件人：' + (m.to || '').split('@')[0] : m.from;
          return '<div class="ml-row' + (m.id === sel ? ' on' : '') + '" data-id="' + m.id + '"><i class="ml-dot' + (m.read ? '' : ' un') + '"></i><div class="ml-rc"><div class="ml-r1"><b>' + esc(who) + '</b>' + (m.flag ? '<span class="ml-fl">' + sfi('flag-fill', 13, '#ff9500') + '</span>' : '') + '<span class="ml-dt">' + fdate(m.date) + '</span></div><div class="ml-r2">' + esc(m.subject || '（无主题）') + '</div><div class="ml-r3">' + esc(m.body.replace(/\n+/g, ' ')) + '</div></div></div>';
        }).join('');
      }
      function paintRead() {
        const m = items.find(x => x.id === sel);
        U.q('.ml-back2', readEl).innerHTML = cols.isCompact() ? sfi('chevron-left', 20) + '<span>' + BOXES.find(b => b.id === box).name + '</span>' : '';
        if (!m) { rbtn.innerHTML = ''; rd.innerHTML = ui.empty('envelope-fill', '未选择邮件', '从列表中选择一封邮件来阅读。'); return; }
        const bt = (a, ic, t) => '<button class="pd-btn" data-a="' + a + '" title="' + t + '">' + sfi(ic, 22) + '</button>';
        rbtn.innerHTML = bt('flag', 'flag-fill', m.flag ? '取消旗标' : '旗标') + bt('trash', m.box === 'trash' ? 'arrow-clockwise' : 'trash-fill', m.box === 'trash' ? '恢复' : '删除') + bt('archive', 'folder-fill', '归档') + bt('reply', 'arrow-left-right', '回复') + bt('more', 'ellipsis-circle', '更多');
        U.q('[data-a=flag]', rbtn).style.color = m.flag ? '#ff9500' : '';
        rd.innerHTML = '<div class="ml-msg"><div class="ml-mh">' + NS.avatarHTML(m.from, 46) + '<div class="ml-mhc"><b>' + esc(m.from) + '</b><small>收件人：' + esc(m.to) + '</small></div><span class="ml-mdt">' + fdate(m.date, true) + '</span></div><h2>' + esc(m.subject || '（无主题）') + '</h2><div class="ml-body">' + esc(m.body).replace(/\n/g, '<br>') + '</div></div>';
      }
      function open(id) {
        sel = id; const m = items.find(x => x.id === id);
        if (m && m.box === 'drafts') { compose({ draft: m }); return; }
        if (m && !m.read) { m.read = true; save(); paintBoxes(); }
        paintList(); paintRead(); cols.show('read');
      }
      function removeMail(m) {
        if (m.box === 'trash') { items.splice(items.indexOf(m), 1); api.toast('邮件已永久删除'); } else { m.prevBox = m.box; m.box = 'trash'; api.toast('已移到废纸篓'); }
        sel = null; save(); refresh(); cols.show('list');
      }
      function refresh() { paintBoxes(); paintList(); paintRead(); }
      U.on(bxList, 'click', '.ml-brow', (e, r) => { box = r.getAttribute('data-b'); sel = null; q = ''; sb.clear && sb.clear(); onlyUnread = false; refresh(); cols.show('list'); });
      U.on(ls, 'click', '.ml-row', (e, r) => open(r.getAttribute('data-id')));
      U.q('.ml-back', listEl).addEventListener('click', () => cols.back());
      U.q('.ml-back2', readEl).addEventListener('click', () => cols.back());
      U.q('.ml-new', listEl).addEventListener('click', () => compose({}));
      U.q('.ml-sort', listEl).addEventListener('click', () => { onlyUnread = !onlyUnread; paintList(); });
      U.q('.ml-edit', boxEl).addEventListener('click', e => api.menu(e.currentTarget, [{ title: '全部标为已读', icon: 'checkmark-circle', onTap() { items.forEach(m => { if (m.box === 'inbox') m.read = true; }); save(); refresh(); } }, { title: '清空废纸篓', icon: 'trash-fill', danger: true, onTap() { items = items.filter(m => m.box !== 'trash'); save(); sel = null; refresh(); } }]));
      cols.on(() => { paintList(); paintRead(); });
      U.on(rbtn, 'click', '[data-a]', (e, b) => {
        const m = items.find(x => x.id === sel); if (!m) return; const a = b.getAttribute('data-a');
        if (a === 'flag') { m.flag = !m.flag; save(); refresh(); }
        else if (a === 'trash') { if (m.box === 'trash') { m.box = m.prevBox || 'inbox'; sel = null; save(); refresh(); cols.show('list'); api.toast('已恢复邮件'); } else removeMail(m); }
        else if (a === 'archive') { m.box = 'archive'; sel = null; save(); refresh(); cols.show('list'); api.toast('已归档'); }
        else if (a === 'reply') api.menu(b, [{ title: '回复', icon: 'arrow-left-right', onTap: () => compose({ mode: 're', m }) }, { title: '转发', icon: 'arrow-up-right', onTap: () => compose({ mode: 'fw', m }) }]);
        else if (a === 'more') api.menu(b, [{ title: '标为未读', icon: 'circle-fill', onTap() { m.read = false; save(); sel = null; refresh(); cols.show('list'); } }, { title: m.box === 'junk' ? '不是垃圾邮件' : '移到垃圾邮件', icon: 'exclamation-circle-fill', onTap() { m.box = m.box === 'junk' ? 'inbox' : 'junk'; sel = null; save(); refresh(); cols.show('list'); } }, '-', { title: '拷贝邮件内容', icon: 'doc-text', onTap() { try { navigator.clipboard.writeText(m.body); } catch (x) {} api.toast('已拷贝'); } }]);
      });

      function compose(o) {
        const m = o.m, dr = o.draft;
        let to = dr ? dr.to : m ? (o.mode === 're' ? m.addr : '') : (o.to || ''), subj = dr ? dr.subject : m ? (o.mode === 're' ? 'Re: ' : 'Fwd: ') + m.subject.replace(/^(Re|Fwd): /, '') : '';
        let body = dr ? dr.body : m ? '\n\n\n' + fdate(m.date, true) + '，' + m.from + ' 写道：\n> ' + m.body.replace(/\n/g, '\n> ') : '';
        let done = false, busy = false;
        ui.sheet({
          title: '新邮件', width: 700, height: 680, cls: 'ml-comp',
          left: [{ text: '取消', onTap(e, el, sh) {
            if (!to && !subj && !body.trim()) { if (dr) { items.splice(items.indexOf(dr), 1); save(); refresh(); } sh.close(); return; }
            api.alert({ title: '', message: '', buttons: [{ text: '存储草稿', onTap() { const d = dr || { id: uid(), read: true, flag: false, from: '我', addr: 'me@icloud.example' };
              Object.assign(d, { box: 'drafts', to, subject: subj, body, date: Date.now() }); if (!dr) items.push(d); save(); refresh(); sh.close(); } },
              { text: '删除草稿', style: 'destructive', onTap() { if (dr) items.splice(items.indexOf(dr), 1); save(); refresh(); sh.close(); } }, { text: '取消', style: 'cancel' }] });
          } }],
          right: [{ icon: 'arrow-up-circle-fill', size: 30, color: '#007aff', title: '发送', onTap(e, el, sh) {
            if (!/^\S+@\S+\.\S+$/.test(to.trim().split(/[,;，；\s]+/)[0] || '')) { api.alert({ title: '收件人地址无效', message: '请输入有效的邮箱地址，例如 name@example.com。', buttons: [{ text: '好' }] }); return; }
            if (busy) return;
            // 发出去之前过内容安全检查（core/safety.js；引用的原邮件"> …"不算）：查的时候发送键变灰；不通过 →「无法发送邮件」警告框，撰写页和内容都留着改
            const t = to.trim(), s = subj, b = body;
            busy = true; el.style.opacity = '.35';
            OSSim.safety.check(s + '\n' + b.replace(/^>.*$/gm, ''), 'mail').then(r => {
              busy = false; el.style.opacity = '';
              if (!r.ok) { api.alert({ title: '无法发送邮件', message: r.reason + '。请修改后再试。', buttons: [{ text: '好' }] }); return; }
              if (dr) items.splice(items.indexOf(dr), 1);
              items.push({ id: uid(), box: 'sent', from: '我', addr: 'me@icloud.example', to: t, subject: s, body: b, date: Date.now(), read: true, flag: false });
              save(); sys.beep && sys.beep('sent'); done = true; sh.close(); refresh(); api.toast('邮件已发送', { icon: 'checkmark-circle-fill' });
              autoReply(t, s, b);
            });
          } }],
          render(el) {
            el.innerHTML = '<div class="ml-cf"><label><span>收件人：</span><input class="ml-to" type="text" spellcheck="false" placeholder="name@example.com"></label><label><span>主题：</span><input class="ml-sj" type="text"></label><label class="ml-from"><span>发件人：</span><b>me@icloud.example</b></label><textarea class="ml-tx" spellcheck="false"></textarea></div>';
            const a = U.q('.ml-to', el), b = U.q('.ml-sj', el), c = U.q('.ml-tx', el);
            a.value = to; b.value = subj; c.value = body;
            a.oninput = () => to = a.value; b.oninput = () => subj = b.value; c.oninput = () => body = c.value;
            setTimeout(() => (to ? c : a).focus(), 350);
          }
        });
      }
      function autoReply(t, subj, text) {
        api.timeout(() => {
          const known = items.find(x => x.addr === t);
          const nm = known ? known.from : t.split('@')[0];
          const m = { id: uid(), box: 'inbox', from: nm, addr: t, to: 'me@icloud.example', subject: 'Re: ' + subj.replace(/^Re: /, ''), body: '收到你的邮件啦，我看完马上回复你。\n\n—— 自动回复', date: Date.now(), read: false, flag: false };
          items.push(m); save(); refresh();
          api.notify({ title: nm, body: m.subject });
        }, 6000);
      }
      refresh(); badge();
      return {
        onShow(p) { if (p && p.compose || p && p.action === 'compose') compose({}); if (p && p.open) open(p.open); },
        onAction(a) { if (a === 'compose') compose({}); }
      };
    }
  });
})();
