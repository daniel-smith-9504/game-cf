/* ===========================================================
   apps3.js —— 其余预装应用与系统工具
   Outlook / Teams / Skype / OneDrive / 你的手机 / Connect /
   Windows 安全中心 / Windows 更新 / 控制面板 / 写字板 /
   Windows Media Player / Internet Explorer / 截图工具 /
   字符映射表 / 设备管理器 / 注册表编辑器 / 事件查看器 /
   磁盘碎片整理 / 远程桌面连接 / 放大镜 / 入门 / 获取帮助 /
   Windows 反馈 / Cortana / Bing
   =========================================================== */

/* ---------- 通用小工具 ---------- */
function cpHead(title, sub, extra) {
  return '<div class="uwp-h1">' + esc(title) + '</div>' +
    (sub ? '<div class="uwp-sub">' + esc(sub) + '</div>' : '') + (extra || '');
}
function statTile(t, s, color, glyph) {
  return '<div class="card" style="border-left:4px solid ' + (color || '#0078d7') + '">' +
    '<span style="width:30px;height:30px">' + mdl2(glyph || 'info', 28, color || '#0078d7') + '</span>' +
    '<div><div style="font-size:13px;font-weight:600">' + esc(t) + '</div>' +
    '<div style="font-size:11.5px;color:#6a737b;margin-top:3px">' + esc(s) + '</div></div></div>';
}
function menuBar(items) {
  return '<div class="np-menu">' + items.map(i => '<span>' + i + '</span>').join('') + '</div>';
}
function statusBar(left, right) {
  return '<div class="ex-status" style="background:#f0f0f0;border-top:1px solid #dcdcdc">' +
    '<span>' + left + '</span><span class="spacer"></span><span>' + right + '</span></div>';
}

/* 复制文本到剪贴板（带回退） */
function copyText(t) {
  t = String(t == null ? '' : t);
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); return true; } } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    return true;
  } catch (e) { return false; }
}
/* 窗口关闭即自动清理的定时器 */
function frameLoop(api, ms, fn) {
  const id = setInterval(() => {
    if (!api || !api.el || !document.contains(api.el)) { clearInterval(id); return; }
    try { fn(); } catch (e) {}
  }, ms);
  return id;
}
function frameOnce(api, ms, fn) {
  const id = setTimeout(() => {
    if (!api || !api.el || !document.contains(api.el)) return;
    try { fn(); } catch (e) {}
  }, ms);
  return id;
}
/* 运行 0→100 的进度，结束触发 done */
function runProgress(api, step, interval, progress, done) {
  let p = 0;
  const id = frameLoop(api, interval, () => {
    p = Math.min(100, p + step);
    progress(p);
    if (p >= 100) { clearInterval(id); if (done) done(); }
  });
  return id;
}
function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }
function todayCn() { const d = new Date(); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; }

/* ===========================================================
   Outlook（邮件 + 日历 + 联系人）
   =========================================================== */
const OUTLOOK_DEF = () => ({
  mails: [
    { id: 'm1', f: 'Microsoft Outlook 团队', s: '欢迎使用全新 Outlook', p: '你的邮件与日历已整合在一个应用中。', t: '10:02', unread: true,
      b: '你好 Student：\n\n欢迎使用 Windows 10 内置的 Outlook。你可以在同一处收发邮件、管理日历和联系人。\n\n祝你使用愉快。\nOutlook 团队' },
    { id: 'm2', f: '人力资源部', s: '年度体检安排通知', p: '下周二起开放预约，请到内网登记。', t: '09:31', unread: true,
      b: '各位同事：\n\n本年度体检将于下周二开始开放预约，请登录内网人事系统选择时间段。\n\n人力资源部' },
    { id: 'm3', f: 'Azure 团队', s: '你的月度账单已生成', p: '本月消费 ￥286.40，点击查看明细。', t: '昨天',
      b: '本月云资源消费明细：\n\n· 计算：￥182.00\n· 存储：￥64.40\n· 带宽：￥40.00\n\n合计：￥286.40' },
    { id: 'm4', f: '技术支持', s: '工单 #4821 已解决', p: '你的问题已处理完毕，如仍有疑问请回复本邮件。', t: '周一',
      b: '你的工单 #4821（打印机无法连接）已标记为“已解决”。\n\n解决方案：重新安装驱动并重启打印后台服务。' },
    { id: 'm5', f: 'Bing 资讯', s: '今日头条速览', p: '为你精选 5 条科技要闻。', t: '10/14',
      b: '今日精选：\n\n1. 新一代桌面处理器发布\n2. 操作系统更新推送\n3. 云服务价格调整\n4. 开源社区年度报告\n5. 网络安全周报' }
  ],
  sent: [], deleted: [], draft: null, star: {}, read: {}, folder: 'inbox'
});
APPS.outlook = {
  title: 'Outlook', ic: 'outlook', w: 1060, h: 690, single: true,
  render(body, api) {
    const junk = [
      { id: 'j1', f: '优惠信息', s: '限时特惠，点击领取', p: '（垃圾邮件）', t: '10/13', b: '这是一封示例垃圾邮件。' },
      { id: 'j2', f: '未知发件人', s: '账户异常提醒', p: '（垃圾邮件）', t: '10/12', b: '请勿点击陌生链接。' }
    ];
    let data = loadAppData('outlook', null);
    if (!data || !data.mails) data = OUTLOOK_DEF();
    data.sent = data.sent || []; data.deleted = data.deleted || [];
    data.star = data.star || {}; data.read = data.read || {};
    function persist() { saveAppData('outlook', data); }
    function unread() { return data.mails.filter(m => m.unread && !data.read[m.id]).length; }

    body.innerHTML = uwpFrame({
      title: 'Outlook',
      head: '<div class="st-search" style="max-width:360px;margin-left:20px">' + mdl2('search', 14, '#5f6368') + '<input placeholder="搜索邮件和人员"></div>',
      nav: [
        { i: 'mail', t: '收件箱', on: true }, { i: 'favorite-star', t: '已加星标' },
        { i: 'send', t: '已发送' }, { i: 'file-a-s-p-x', t: '草稿' },
        { i: 'delete', t: '已删除邮件' }, { i: 'warning', t: '垃圾邮件' },
        { g: '文件夹' }, { i: 'folder', t: '客户往来' }, { i: 'folder', t: '内部通知' },
        { g: '视图' }, { i: 'calendar', t: '日历' }, { i: 'contact', t: '联系人' }
      ],
      content: '<div class="uwp-view-host"></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const host = q('.uwp-view-host', body);
    const folderOfNav = { '收件箱': 'inbox', '已加星标': 'starred', '已发送': 'sent', '草稿': 'draft', '已删除邮件': 'deleted', '垃圾邮件': 'junk', '日历': 'calendar', '联系人': 'contacts', '客户往来': 'inbox', '内部通知': 'inbox' };

    function save() { persist(); if (window.Cloud && Cloud.saveNow) Cloud.saveNow(); }

    /* ----- 邮件视图 ----- */
    function renderMail(folder) {
      host.innerHTML = '<div class="ml-body"><div class="ml-list"></div><div class="ml-read"></div></div>';
      const list = q('.ml-list', host), read = q('.ml-read', host);
      const titles = { inbox: '收件箱', starred: '已加星标', sent: '已发送', draft: '草稿', deleted: '已删除邮件', junk: '垃圾邮件' };
      function items() {
        if (folder === 'starred') { const all = data.mails.concat(data.sent, junk); return all.filter(m => data.star[m.id]); }
        if (folder === 'sent') return data.sent;
        if (folder === 'deleted') return data.deleted;
        if (folder === 'draft') return data.draft ? [data.draft] : [];
        if (folder === 'junk') return junk;
        return data.mails;
      }
      function renderList() {
        const arr = items();
        list.innerHTML = '<div style="padding:12px 14px;font-size:15px;font-weight:600;border-bottom:1px solid #eee">' + titles[folder] +
          (folder === 'inbox' ? ' <span class="ol-unread" style="font-size:11.5px;font-weight:400;color:#0078d7">' + unread() + ' 封未读</span>' : '') + '</div>' +
          (arr.length ? arr.map((m, i) =>
            '<div class="ml-item" data-i="' + i + '" style="' + (data.read[m.id] ? '' : 'font-weight:600') + '"><div class="f">' +
            (data.star[m.id] ? '<span style="color:#e0a800;margin-right:4px">' + mdl2('favorite-star-fill', 12, '#e0a800') + '</span>' : '') +
            esc(m.f) + '<span class="tm">' + esc(m.t) + '</span></div><div class="s">' + esc(m.s) + '</div><div class="p">' + esc(m.p) + '</div></div>').join('')
            : '<div style="padding:24px;color:#8a9099;font-size:12.5px;text-align:center">此文件夹为空</div>');
      }
      function show(i) {
        const arr = items(); const m = arr[i]; if (!m) return;
        data.read[m.id] = true; m.unread = false; save();
        renderList();
        read.innerHTML = '<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">' +
            '<button class="btn acc" data-a="reply">' + mdl2('reply', 14) + '回复</button>' +
            '<button class="btn" data-a="all">全部回复</button>' +
            '<button class="btn ghost" data-a="fwd">转发</button>' +
            '<span class="spacer" style="flex:1"></span>' +
            '<button class="btn ghost" data-a="star">' + mdl2('favorite-star-fill', 14, data.star[m.id] ? '#e0a800' : '#888') + (data.star[m.id] ? '取消星标' : '加星标') + '</button>' +
            '<button class="btn ghost" data-a="del">' + mdl2('delete', 14) + '删除</button></div>' +
          '<h2>' + esc(m.s) + '</h2>' +
          '<div class="meta"><b>' + esc(m.f) + '</b>　' + esc(m.t) + '　收件人：我</div>' +
          String(m.b || '').split('\n').map(p => '<p>' + esc(p || ' ') + '</p>').join('');
        on(read, 'click', '[data-a]', (e, el) => {
          const a = el.dataset.a;
          if (a === 'star') { data.star[m.id] = !data.star[m.id]; save(); renderList(); show(i); }
          else if (a === 'del') { arr.splice(i, 1); const idx = data.mails.indexOf(m); if (idx >= 0) data.mails.splice(idx, 1); data.deleted.unshift(m); save(); renderList(); read.innerHTML = '<div style="padding:40px;color:#8a9099">邮件已移到“已删除邮件”。</div>'; }
          else compose(a, m);
        });
      }
      on(list, 'click', '.ml-item', (e, el) => show(+el.dataset.i));
      renderList();
      if (folder === 'draft' && !items().length) read.innerHTML = '<div style="padding:40px;color:#8a9099">没有草稿。</div>';
      else if (items().length) show(0);
      else read.innerHTML = '<div style="padding:40px;color:#8a9099">此文件夹为空。</div>';
      api.setTitle(titles[folder] + ' - Outlook');
    }

    /* ----- 撰写 / 回复 / 转发 ----- */
    function compose(mode, src) {
      const pre = mode === 'reply' || mode === 'all' ? 'Re: ' : mode === 'fwd' ? 'Fwd: ' : '';
      const to = mode === 'reply' || mode === 'all' ? (src ? src.f : '') : '';
      const quote = src ? '\n\n------------------\n原邮件：' + src.s + '\n' + src.b : '';
      const host2 = q('.ml-body', host) || host;
      host2.innerHTML = '<div class="ml-read" style="padding:22px 26px">' +
        '<div style="font-size:16px;font-weight:600;margin-bottom:14px">' + (mode === 'new' ? '新邮件' : mode === 'fwd' ? '转发邮件' : '回复邮件') + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><label style="width:60px;font-size:12.5px">收件人：</label>' +
        '<input class="ol-to" style="flex:1;height:28px;border:1px solid #c9c9c9;padding:0 8px" value="' + esc(to) + '" placeholder="收件人邮箱"></div>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><label style="width:60px;font-size:12.5px">主题：</label>' +
        '<input class="ol-sub" style="flex:1;height:28px;border:1px solid #c9c9c9;padding:0 8px" value="' + esc(pre + (src ? src.s : '')) + '"></div>' +
        '<textarea class="ol-body" style="width:100%;height:280px;border:1px solid #c9c9c9;padding:10px;font-size:13px;resize:vertical"></textarea>' +
        '<div style="margin-top:14px;display:flex;gap:8px"><button class="btn acc" data-a="send">发送</button>' +
        '<button class="btn" data-a="draft">保存草稿</button><button class="btn ghost" data-a="cancel">丢弃</button></div></div>';
      q('.ol-body', host2).value = quote.trim();
      on(host2, 'click', '[data-a]', (e, el) => {
        const a = el.dataset.a;
        const sub = q('.ol-sub', host2).value, to2 = q('.ol-to', host2).value, bd = q('.ol-body', host2).value;
        if (a === 'send') {
          data.sent.unshift({ id: 's' + Date.now(), f: '我', s: sub, p: bd.replace(/\n/g, ' ').slice(0, 40), t: hhmm(), b: bd });
          if (data.sent.length > 8) data.sent.length = 8;
          save(); Shell.toast('Outlook', '邮件已发送。', 'outlook'); renderMail('sent');
        } else if (a === 'draft') {
          data.draft = { id: 'd' + Date.now(), f: '我', s: sub, p: bd.slice(0, 40), t: hhmm(), b: bd };
          save(); Shell.toast('Outlook', '已保存到草稿。', 'outlook'); renderMail('draft');
        } else renderMail(data.folder || 'inbox');
      });
      api.setTitle('新邮件 - Outlook');
    }

    /* ----- 日历视图 ----- */
    function renderCalendar() {
      const d = new Date(), y = d.getFullYear(), m = d.getMonth(), tday = d.getDate();
      const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      const events = { [tday]: [{ t: '团队站会', c: '#0078d7' }], 17: [{ t: '项目评审', c: '#c0392b' }], 20: [{ t: '产品发布', c: '#8e44ad' }] };
      let grid = ['日', '一', '二', '三', '四', '五', '六'].map(w => '<div style="text-align:center;font-size:12px;color:#6a737b;padding:6px 0">' + w + '</div>').join('');
      for (let i = 0; i < first; i++) grid += '<div></div>';
      for (let i = 1; i <= days; i++) {
        grid += '<div style="min-height:70px;border:1px solid #eee;padding:4px;font-size:12px;' + (i === tday ? 'background:#e8f3fc' : '') + '">' +
          '<div style="font-weight:600;color:' + (i === tday ? '#0078d7' : '#444') + '">' + i + '</div>' +
          (events[i] || []).map(ev => '<div style="margin-top:3px;padding:2px 4px;background:' + ev.c + ';color:#fff;border-radius:2px;font-size:11px">' + esc(ev.t) + '</div>').join('') + '</div>';
      }
      host.innerHTML = '<div style="padding:18px 24px"><div class="uwp-h1" style="font-size:22px">' + y + '年' + (m + 1) + '月</div>' +
        '<div class="uwp-sub">今天的日程：' + ((events[tday] || [])[0] || { t: '无安排' }).t + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0;border-top:1px solid #eee">' + grid + '</div></div>';
      api.setTitle('日历 - Outlook');
    }

    /* ----- 联系人视图 ----- */
    function renderContacts() {
      const cs = [['李明', '产品经理', 'liming@example.com', '138 0000 1234'], ['王芳', '交互设计', 'wangfang@example.com', '139 0000 5678'],
        ['张伟', '前端开发', 'zhangwei@example.com', '137 0000 4321'], ['客户支持', 'support', 'support@example.com', '400 000 0000']];
      host.innerHTML = '<div style="padding:18px 24px"><div class="uwp-h1" style="font-size:22px">联系人</div>' +
        '<div class="uwp-sub">共 ' + cs.length + ' 位联系人</div><div style="display:grid;gap:8px;max-width:640px">' +
        cs.map(c => '<div class="card"><span style="width:34px;height:34px;border-radius:50%;background:#0078d7;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600">' + esc(c[0][0]) + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(c[0]) + ' · ' + esc(c[1]) + '</div>' +
          '<div style="font-size:11.5px;color:#6a737b;margin-top:2px">' + esc(c[2]) + ' · ' + esc(c[3]) + '</div></div>' +
          '<button class="btn" data-mail="' + esc(c[2]) + '">发邮件</button></div>').join('') + '</div></div>';
      on(host, 'click', '[data-mail]', (e, el) => compose('new', { f: el.dataset.mail, s: '', b: '' }));
      api.setTitle('联系人 - Outlook');
    }

    function openFolder(folder) {
      data.folder = folder; save();
      if (folder === 'calendar') renderCalendar();
      else if (folder === 'contacts') renderContacts();
      else renderMail(folder);
    }
    on(body, 'click', '.nav-item', (e, el) => { const f = folderOfNav[el.textContent.trim()]; if (f) openFolder(f); });
    /* 顶部搜索框：搜索邮件 */
    const hs = q('.st-search input', body);
    if (hs) hs.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        const kw = hs.value.trim();
        if (!kw) return;
        const hit = data.mails.filter(m => (m.s + m.f + m.b).indexOf(kw) >= 0);
        host.innerHTML = '<div style="padding:18px 24px"><div class="uwp-h1" style="font-size:22px">搜索“' + esc(kw) + '”</div>' +
          (hit.length ? '<div style="display:grid;gap:8px;max-width:700px">' + hit.map(m => '<div class="card"><div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(m.s) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(m.f) + ' · ' + esc(m.t) + '</div></div></div>').join('') + '</div>'
            : '<div class="uwp-sub">没有找到匹配的邮件。</div>') + '</div>';
      }
    });
    openFolder('inbox');
  }
};

/* ===========================================================
   Microsoft Teams
   =========================================================== */
const TEAMS_DEF = () => ({
  active: 0,
  chats: [
    { n: '项目组 · 桌面复刻', u: 2, t: '10:24', msgs: [
      { me: false, n: '李明', t: '10:18', x: '大家好，今天我们把任务栏和开始菜单的对齐再核对一遍吧。' },
      { me: true, n: '我', t: '10:20', x: '好的，我这边已经按原版尺寸调整了图标间距。' },
      { me: false, n: '李明', t: '10:24', x: '界面细节已经对上原版了 👍 接下来看窗口动画。' }] },
    { n: '设计评审', u: 1, t: '09:58', msgs: [
      { me: false, n: '王芳', t: '09:55', x: '色彩规范已更新到最新版，大家看一下。' },
      { me: true, n: '我', t: '09:58', x: '收到，主色调用 #0078d7 没问题。' }] },
    { n: '张伟', t: '昨天', msgs: [
      { me: false, n: '张伟', t: '昨天', x: '好的，我下午把矢量图标发你。' }] },
    { n: '技术支持', t: '周一', msgs: [
      { me: false, n: '技术支持', t: '周一', x: '你的工单已关闭，感谢反馈。' }] }
  ]
});
APPS.teams = {
  title: 'Microsoft Teams', ic: 'teams', w: 1080, h: 700, single: true,
  render(body, api) {
    let data = loadAppData('teams', null);
    if (!data || !data.chats) data = TEAMS_DEF();
    function save() { saveAppData('teams', data); }
    let section = 'chat';

    body.innerHTML =
      '<div class="uwp teams-shell" style="flex-direction:row">' +
        '<div class="teams-rail">' +
          ['chat-solid', 'people', 'calendar', 'video', 'folder'].map((g, i) =>
            '<div class="teams-railbtn' + (i === 0 ? ' on' : '') + '" data-sec="' + ['chat', 'people', 'calendar', 'video', 'files'][i] + '" title="' + ['聊天', '联系人', '日历', '通话', '文件'][i] + '">' + mdl2(g, 20, '#fff') + '</div>').join('') +
        '</div>' +
        '<div class="tm-left"></div>' +
        '<div class="tm-right"></div>' +
      '</div>';

    const left = q('.tm-left', body), right = q('.tm-right', body);

    function railHeader(t) { return '<div style="padding:12px 14px;font-size:16px;font-weight:600;background:#fff;border-bottom:1px solid #eee">' + esc(t) + '</div>'; }

    function renderLeft() {
      if (section === 'chat') {
        left.innerHTML = '<div class="ml-list" style="width:100%">' + railHeader('聊天') +
          data.chats.map((c, i) => '<div class="teams-chat' + (i === data.active ? ' on' : '') + '" data-c="' + i + '" style="cursor:pointer;' + (i === data.active ? 'background:#eef1fb' : '') + '">' +
            '<div class="av">' + esc(c.n[0]) + '</div><div style="flex:1;min-width:0"><div class="f">' + esc(c.n) + '<span class="tm">' + esc(c.t || '') + '</span></div>' +
            '<div class="p">' + esc((c.msgs[c.msgs.length - 1] || {}).x || '') + '</div></div>' +
            (c.u ? '<span class="badge">' + c.u + '</span>' : '') + '</div>').join('') + '</div>';
      } else if (section === 'people') {
        const ps = [['李明', 'pm@example.com', '在线'], ['王芳', 'design@example.com', '忙碌'], ['张伟', 'dev@example.com', '离线'], ['客户支持', 'support@example.com', '在线']];
        left.innerHTML = '<div class="ml-list" style="width:100%">' + railHeader('联系人') +
          ps.map(p => '<div class="teams-chat" style="cursor:pointer"><div class="av">' + esc(p[0][0]) + '</div>' +
            '<div style="flex:1;min-width:0"><div class="f">' + esc(p[0]) + '</div><div class="p">' + esc(p[1]) + '</div></div>' +
            '<span style="font-size:11px;color:#6a737b">' + esc(p[2]) + '</span></div>').join('') + '</div>';
      } else if (section === 'calendar') {
        const ev = [['今天 10:00', '团队站会'], ['今天 14:00', '设计评审'], ['周三 09:30', '周报同步'], ['周四 15:00', '客户演示']];
        left.innerHTML = '<div class="ml-list" style="width:100%">' + railHeader('日历') +
          ev.map(e => '<div class="teams-chat" style="cursor:pointer"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('calendar', 18, '#6264a7') + '</span>' +
            '<div style="flex:1"><div class="f">' + esc(e[1]) + '</div><div class="p">' + esc(e[0]) + '</div></div></div>').join('') + '</div>';
      } else if (section === 'video') {
        const ms = [['全员例会', '20 人 · 进行中'], ['设计评审会', '8 人 · 10:00'], ['一对一沟通', '2 人 · 预约']];
        left.innerHTML = '<div class="ml-list" style="width:100%">' + railHeader('通话') +
          ms.map((m, i) => '<div class="teams-chat"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('video', 18, '#6264a7') + '</span>' +
            '<div style="flex:1"><div class="f">' + esc(m[0]) + '</div><div class="p">' + esc(m[1]) + '</div></div>' +
            '<button class="btn acc" data-join="' + i + '" style="padding:3px 10px">加入</button></div>').join('') + '</div>';
      } else {
        const fs = ['产品路线图.pptx', '设计规范.pdf', '预算表.xlsx', '图标库.zip'];
        left.innerHTML = '<div class="ml-list" style="width:100%">' + railHeader('文件') +
          fs.map(f => '<div class="teams-chat" style="cursor:pointer"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('text-document', 16, '#6264a7') + '</span>' +
            '<div style="flex:1"><div class="f">' + esc(f) + '</div></div></div>').join('') + '</div>';
      }
    }

    function renderRight() {
      if (section === 'chat') {
        const c = data.chats[data.active];
        right.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;background:#f5f6f8';
        right.innerHTML =
          '<div class="uwp-head" style="height:52px;border-bottom:1px solid #e4e8eb;background:#fff">' +
            '<span class="uwp-title">' + esc(c.n) + '</span><span class="spacer" style="flex:1"></span>' +
            [['video', '视频'], ['people-add', '邀请'], ['search', '搜索'], ['more', '更多']].map(b =>
              '<span style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer" title="' + b[1] + '">' + mdl2(b[0], 17, '#4b5560') + '</span>').join('') +
          '</div>' +
          '<div class="teams-msgs">' + c.msgs.map(m =>
            '<div class="teams-msg' + (m.me ? ' me' : '') + '"><div class="av">' + esc(m.n[0]) + '</div>' +
            '<div><div class="mn">' + esc(m.n) + ' <span class="mt">' + esc(m.t) + '</span></div>' +
            '<div class="mb">' + esc(m.x) + '</div></div></div>').join('') + '</div>' +
          '<div class="teams-input">' + mdl2('text-document-edit', 17, '#4b5560') +
            '<input placeholder="输入新消息" spellcheck="false">' +
            '<span class="tm-send" style="width:30px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer" title="发送">' + mdl2('send', 16, '#0078d7') + '</span></div>';
        const msgs = q('.teams-msgs', right); msgs.scrollTop = msgs.scrollHeight;
        const inp = q('.teams-input input', right);
        function send() {
          const x = inp.value.trim(); if (!x) return;
          c.msgs.push({ me: true, n: '我', t: hhmm(), x });
          c.t = hhmm(); c.u = 0; save();
          renderLeft(); renderRight();
        }
        on(q('.tm-send', right), 'click', send);
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(); });
      } else if (section === 'people') {
        right.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;background:#f5f6f8;padding:24px';
        right.innerHTML = '<div class="uwp-h1" style="font-size:22px">联系人</div><div class="uwp-sub">选择左侧联系人查看资料</div>' +
          '<div style="display:grid;gap:8px;max-width:520px">' + [['李明', '产品经理'], ['王芳', '交互设计'], ['张伟', '前端开发']].map(p =>
            '<div class="card"><span style="width:34px;height:34px;border-radius:50%;background:#6264a7;color:#fff;display:flex;align-items:center;justify-content:center">' + esc(p[0][0]) + '</span>' +
            '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(p[0]) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(p[1]) + '</div></div>' +
            '<button class="btn">聊天</button></div>').join('') + '</div>';
      } else if (section === 'calendar') {
        right.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;background:#fff;padding:24px';
        right.innerHTML = '<div class="uwp-h1" style="font-size:22px">' + todayCn() + '</div><div class="uwp-sub">今天的会议安排</div>' +
          '<div style="display:grid;gap:10px;max-width:560px">' + [['10:00', '团队站会', '20 分钟'], ['14:00', '设计评审', '1 小时'], ['16:30', '周报同步', '30 分钟']].map(e =>
            '<div class="card"><span style="width:46px;font-weight:600;color:#6264a7">' + e[0] + '</span>' +
            '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(e[1]) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(e[2]) + '</div></div>' +
            '<button class="btn">加入</button></div>').join('') + '</div>';
      } else if (section === 'video') {
        right.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;background:#1b1b1b;color:#fff;align-items:center;justify-content:center;gap:16px';
        right.innerHTML = '<span style="width:84px;height:84px;display:block">' + mdl2('video', 72, '#fff') + '</span>' +
          '<div style="font-size:18px;font-weight:600">选择左侧会议加入</div><div style="font-size:12.5px;opacity:.8">会议将在此显示视频画面</div>' +
          '<button class="btn acc big">发起新会议</button>';
      } else {
        right.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;background:#f5f6f8;padding:24px';
        right.innerHTML = '<div class="uwp-h1" style="font-size:22px">共享文件</div><div class="uwp-sub">团队的共享文档</div>' +
          '<div style="display:grid;gap:8px;max-width:560px">' + ['产品路线图.pptx', '设计规范.pdf', '预算表.xlsx', '图标库.zip'].map(f =>
            '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('text-document', 22, '#6264a7') + '</span>' +
            '<div style="flex:1;font-size:12.5px">' + esc(f) + '</div><button class="btn">打开</button></div>').join('') + '</div>';
      }
    }

    on(body, 'click', '.teams-railbtn', (e, el) => {
      qa('.teams-railbtn', body).forEach(x => x.classList.toggle('on', x === el));
      section = el.dataset.sec; renderLeft(); renderRight();
    });
    on(left, 'click', '[data-c]', (e, el) => { data.active = +el.dataset.c; data.chats[data.active].u = 0; save(); renderLeft(); renderRight(); });
    on(left, 'click', '[data-join]', (e, el) => { Shell.toast('Teams', '已加入会议。', 'video'); });

    renderLeft(); renderRight();
    api.setTitle(section === 'chat' ? '聊天 - Microsoft Teams' : 'Microsoft Teams');
  }
};

/* ===========================================================
   Skype
   =========================================================== */
const SKYPE_DEF = () => ({
  active: 0,
  contacts: [
    { id: 's1', n: '李明', s: '在线', m: '我们视频聊一下？', t: '10:20', msgs: [
      { me: false, x: '我们视频聊一下？', t: '10:20' }, { me: true, x: '好的，我马上打给你。', t: '10:21' }] },
    { id: 's2', n: '王芳', s: '离开', m: '原型已经发你邮箱了', t: '09:12', msgs: [
      { me: false, x: '原型已经发你邮箱了', t: '09:12' }, { me: true, x: '收到，谢谢！', t: '09:20' }] },
    { id: 's3', n: '张伟', s: '在线', m: '收到，谢谢', t: '昨天', msgs: [{ me: false, x: '收到，谢谢', t: '昨天' }] },
    { id: 's4', n: '客户支持', s: '离线', m: '工单已受理', t: '周一', msgs: [{ me: false, x: '工单已受理', t: '周一' }] },
    { id: 's5', n: '家庭群', s: '3 位成员', m: '周末一起吃饭？', t: '周日', msgs: [{ me: false, x: '周末一起吃饭？', t: '周日' }] }
  ],
  calls: [['李明', '视频通话', '今天 10:20', '2:31'], ['王芳', '语音通话', '昨天 16:04', '0:48']]
});
APPS.skype = {
  title: 'Skype', ic: 'skype', w: 1000, h: 660, single: true,
  render(body, api) {
    let data = loadAppData('skype', null);
    if (!data || !data.contacts) data = SKYPE_DEF();
    function save() { saveAppData('skype', data); }
    let section = 'contacts';
    body.innerHTML = uwpFrame({
      title: 'Skype',
      nav: [{ i: 'people', t: '联系人', on: true }, { i: 'chat', t: '最近' }, { i: 'people-add', t: '添加联系人' },
            { i: 'video', t: '通话' }, { g: 'Skype' }, { i: 'settings', t: '设置' }],
      content: '<div class="sk-host"></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const host = q('.sk-host', body);
    let callTimer = null, callSec = 0;

    function endCall() {
      if (callTimer) { clearInterval(callTimer); callTimer = null; }
      const ov = q('.sk-call', host); if (ov) ov.remove();
      Shell.toast('Skype', '通话已结束。', 'skype');
    }
    function callOverlay(c, kind) {
      const ov = h('<div class="sk-call" style="position:absolute;inset:0;background:rgba(20,26,33,.94);z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff">' +
        '<div style="width:96px;height:96px;border-radius:50%;background:#0078d7;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:600">' + esc(c.n[0]) + '</div>' +
        '<div style="font-size:20px;font-weight:600;margin-top:16px">' + esc(c.n) + '</div>' +
        '<div class="sk-state" style="font-size:13px;opacity:.85;margin-top:6px">正在' + kind + '…</div>' +
        '<div class="sk-time" style="font-size:30px;font-variant-numeric:tabular-nums;margin-top:10px">00:00</div>' +
        '<div style="display:flex;gap:16px;margin-top:26px">' +
          '<span style="width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center">' + mdl2('microphone', 22, '#fff') + '</span>' +
          '<span style="width:52px;height:52px;border-radius:50%;background:#c0392b;display:flex;align-items:center;justify-content:center;cursor:pointer" class="sk-end">' + mdl2('video-light-off', 22, '#fff') + '</span>' +
          '<span style="width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center">' + mdl2('video', 22, '#fff') + '</span>' +
        '</div></div>');
      host.appendChild(ov);
      callSec = 0;
      const st = q('.sk-state', ov), tm = q('.sk-time', ov);
      frameOnce(api, 900, () => { st.textContent = '通话中'; });
      callTimer = frameLoop(api, 1000, () => {
        callSec++;
        tm.textContent = pad2(Math.floor(callSec / 60)) + ':' + pad2(callSec % 60);
      });
      on(ov, 'click', '.sk-end', endCall);
      data.calls.unshift([c.n, kind, '今天 ' + hhmm(), '进行中']); save();
    }

    function renderContacts() {
      host.innerHTML = '<div class="ml-body"><div class="ml-list" style="width:280px"></div><div class="ml-read"></div></div>';
      const list = q('.ml-list', host), read = q('.ml-read', host);
      list.innerHTML = data.contacts.map((p, i) =>
        '<div class="ml-item' + (i === data.active ? ' on' : '') + '" data-i="' + i + '"><div class="f">' + esc(p.n) +
        '<span class="tm">' + esc(p.t) + '</span></div><div class="p">' + esc(p.m) + '</div>' +
        '<div class="s" style="font-size:11px">' + esc(p.s) + '</div></div>').join('');
      function show(i) {
        data.active = i; save();
        qa('.ml-item', list).forEach((x, k) => x.classList.toggle('on', k === i));
        const p = data.contacts[i];
        read.innerHTML = '<h2>' + esc(p.n) + '</h2><div class="meta">' + esc(p.s) + ' · Skype 通话免费</div>' +
          '<div class="sk-msgs">' + p.msgs.map(m => '<div style="display:flex;' + (m.me ? 'justify-content:flex-end' : '') + ';margin-bottom:10px">' +
            '<div style="max-width:70%;background:' + (m.me ? '#0078d7;color:#fff' : '#f0f0f0') + ';padding:8px 12px;border-radius:10px;font-size:13px">' +
            esc(m.x) + '<div style="font-size:10.5px;opacity:.7;margin-top:3px">' + esc(m.t) + '</div></div></div>').join('') + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn acc" data-call="视频通话">' + mdl2('video', 14) + '视频通话</button>' +
          '<button class="btn" data-call="语音通话">' + mdl2('microphone', 14) + '语音通话</button></div>' +
          '<div style="display:flex;gap:8px;margin-top:12px"><input class="sk-in" style="flex:1;height:32px;border:1px solid #d0d0d0;padding:0 10px" placeholder="输入消息">' +
          '<button class="btn acc" data-send="1">发送</button></div>';
        const inp = q('.sk-in', read);
        function send() {
          const x = inp.value.trim(); if (!x) return;
          p.msgs.push({ me: true, x, t: hhmm() }); p.m = x; p.t = hhmm(); save(); show(i);
        }
        on(read, 'click', '[data-send]', send);
        on(read, 'click', '[data-call]', (e, el) => callOverlay(p, el.dataset.call));
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(); });
      }
      on(list, 'click', '.ml-item', (e, el) => show(+el.dataset.i));
      show(data.active);
    }
    function renderRecent() {
      const recent = data.contacts.slice().sort((a, b) => 0);
      host.innerHTML = '<div class="ml-body"><div class="ml-list" style="width:280px">' +
        '<div style="padding:12px 14px;font-size:15px;font-weight:600;border-bottom:1px solid #eee">最近</div>' +
        recent.map(c => { const last = c.msgs[c.msgs.length - 1] || {}; return '<div class="ml-item" data-i="' + c.id + '"><div class="f">' + esc(c.n) + '<span class="tm">' + esc(last.t || '') + '</span></div><div class="p">' + esc(last.x || '') + '</div></div>'; }).join('') + '</div>' +
        '<div class="ml-read"><h2>最近对话</h2><div class="meta">点击左侧联系人继续聊天</div></div></div>';
      on(host, 'click', '.ml-item', (e, el) => { const id = el.dataset.i; const idx = data.contacts.findIndex(c => c.id === id); if (idx >= 0) { data.active = idx; section = 'contacts'; renderContacts(); } });
    }
    function renderCalls() {
      host.innerHTML = '<div class="sy-page" style="padding:20px 24px">' + cpHead('通话记录', '最近的 Skype 通话') +
        '<div style="display:grid;gap:8px;max-width:620px;margin-top:14px">' + data.calls.map(c =>
          '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('video', 20, '#0078d7') + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(c[0]) + ' · ' + esc(c[1]) + '</div>' +
          '<div style="font-size:11.5px;color:#6a737b">' + esc(c[2]) + ' · 时长 ' + esc(c[3]) + '</div></div>' +
          '<button class="btn" data-call2="' + esc(c[0]) + '">' + mdl2('video', 13) + '回拨</button></div>').join('') + '</div></div>';
      on(host, 'click', '[data-call2]', (e, el) => { const c = data.contacts.find(x => x.n === el.dataset.call2) || { n: el.dataset.call2 }; callOverlay(c, '视频通话'); });
    }
    function renderAdd() {
      host.innerHTML = '<div class="sy-page" style="padding:20px 24px">' + cpHead('添加联系人', '输入 Skype 名称或电子邮件地址') +
        '<div style="display:flex;gap:8px;margin:14px 0;max-width:520px"><input class="sk-add" style="flex:1;height:30px;border:1px solid #c9c9c9;padding:0 10px" placeholder="Skype 名称 / 邮箱">' +
        '<button class="btn acc" data-add="1">添加</button></div>' +
        '<div class="sy-added" style="display:grid;gap:8px;max-width:520px"></div></div>';
      on(host, 'click', '[data-add]', () => {
        const inp = q('.sk-add', host); const n = inp.value.trim(); if (!n) { Shell.toast('Skype', '请输入要添加的名称或邮箱。', 'skype'); return; }
        data.contacts.push({ id: 's' + Date.now(), n, s: '在线', m: '刚刚添加', t: hhmm(), msgs: [] }); save();
        q('.sy-added', host).insertAdjacentHTML('afterbegin', '<div class="card"><span style="width:28px;height:28px;border-radius:50%;background:#0078d7;color:#fff;display:flex;align-items:center;justify-content:center">' + esc(n[0]) + '</span><div style="flex:1">已添加 ' + esc(n) + '</div></div>');
        inp.value = ''; Shell.toast('Skype', '已添加联系人“' + n + '”。', 'skype');
      });
    }
    function renderSettings() {
      const st = loadAppData('skype_settings', { autoAnswer: false, presence: true });
      host.innerHTML = '<div class="sy-page" style="padding:20px 24px">' + cpHead('设置', 'Skype 首选设置') +
        '<div style="max-width:560px;margin-top:10px">' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1">自动接听来电</div><span class="toggle' + (st.autoAnswer ? ' on' : '') + '" data-t="aa"></span></div>' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1">显示在线状态</div><span class="toggle' + (st.presence ? ' on' : '') + '" data-t="pr"></span></div></div></div>';
      on(host, 'click', '[data-t]', (e, el) => {
        el.classList.toggle('on');
        st.autoAnswer = q('[data-t="aa"]', host).classList.contains('on');
        st.presence = q('[data-t="pr"]', host).classList.contains('on');
        saveAppData('skype_settings', st);
      });
    }

    const navTo = { '联系人': 'contacts', '最近': 'recent', '添加联系人': 'add', '通话': 'calls', '设置': 'settings' };
    on(body, 'click', '.nav-item', (e, el) => { const s = navTo[el.textContent.trim()]; if (!s) return; section = s; ({ contacts: renderContacts, recent: renderRecent, add: renderAdd, calls: renderCalls, settings: renderSettings })[s](); });
    renderContacts();
  }
};

/* ===========================================================
   OneDrive
   =========================================================== */
APPS.onedrive = {
  title: 'OneDrive', ic: 'onedrive', w: 1020, h: 660, single: true,
  render(body, api) {
    let path = [FS_ONEDRIVE];
    function cur() { return path[path.length - 1]; }
    body.innerHTML = uwpFrame({
      title: 'OneDrive',
      head: '<div class="st-search" style="max-width:320px;margin-left:16px">' + mdl2('search', 14, '#5f6368') + '<input placeholder="搜索 OneDrive"></div>' +
        '<span class="spacer" style="flex:1"></span><button class="btn acc" id="od-up">上传</button><button class="btn" id="od-new">新建</button>',
      nav: [
        { i: 'folder', t: '我的文件', on: true }, { i: 'photo-2', t: '图片' },
        { i: 'share', t: '共享' }, { i: 'recent', t: '最近' },
        { g: '存储' }, { i: 'cloudy', t: '云存储' }
      ],
      content: '<div class="od-store" id="od-store"></div><div class="od-wrap"></div>', pad: 'padding:0'
    });
    uwpNavBind(body);
    const wrap = q('.od-wrap', body);

    /* ---------- 云存储容量 / 清除 / 自动备份 ---------- */
    function fmtBytes(n) {
      n = Number(n) || 0;
      if (n < 1024) return n + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
      return (n / 1048576).toFixed(2) + ' MB';
    }
    function fmtTime(ts) {
      if (!ts) return '从未';
      const d = new Date(ts), p = x => String(x).padStart(2, '0');
      return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    let lastStats = null;
    function isZeroSize(s) { return /^\s*0\s*(B|KB|字节)?\s*$/i.test(String(s || '')) || String(s || '').trim() === ''; }
    function cloudFiles() {
      const out = [];
      (function walk(node, prefix) {
        (node.children || []).forEach(f => {
          if (f.type === 'folder') walk(f, prefix + f.name + '/');
          else out.push({ f: f, parent: node, path: prefix + f.name });
        });
      })(FS_ONEDRIVE, '');
      return out;
    }
    function renderStore(st) {
      const el = q('#od-store', body); if (!el || !st) return;
      lastStats = st;
      const locked = !!(window.Cloud && Cloud.locked && Cloud.locked());
      const files = cloudFiles();
      const zeros = files.filter(x => isZeroSize(x.f.size)).length;
      /* 刚切换授权状态时 stats 可能还是上一份（远端统计较慢），文案按当前授权判断 */
      const backendLabel = locked ? '本机暂存（云存档未解锁）'
        : (st.locked ? '正在连接云存储…' : st.backendLabel);
      const warn = (st.percent >= 90 || st.keys >= st.maxKeys - 8)
        ? '<div class="od-warn">' + mdl2('warning', 15, '#a4262c') + '<span>云存储空间即将用尽：已使用 ' + Math.round(st.percent) + '%（' + st.keys + '/' + st.maxKeys + ' 个存储键），请删除不需要的文件或清除云存储。</span></div>'
        : '';
      const lockBar = locked
        ? '<div class="od-lock">' + mdl2('lock', 19, '#8a6d00') +
          '<div class="od-lock-tx"><b>云存档需要支持作者</b>' +
          '<span>支持作者后即可自动备份到云端并在其他设备恢复。当前更改只暂存在本机，支持后会自动补传。</span></div>' +
          '<button class="btn acc" id="od-activate">支持作者</button></div>'
        : '';
      const footActions = locked
        ? '<span class="od-store-actions"><span class="od-lock-hint">' + mdl2('lock', 13, '#8a6d00') + '支持后可使用自动备份</span>' +
          '<button class="btn od-danger" id="od-clear">清除本机暂存</button></span>'
        : '<span class="od-store-actions">' +
          '<label class="od-auto"><input type="checkbox" id="od-auto"' + (st.auto.enabled ? ' checked' : '') + '>自动备份</label>' +
          '<select id="od-interval" class="od-sel">' + [5, 10, 30, 60].map(m =>
            '<option value="' + m + '"' + (st.auto.minutes === m ? ' selected' : '') + '>每 ' + m + ' 分钟</option>').join('') + '</select>' +
          '<button class="btn" id="od-backup">立即备份</button>' +
          '<button class="btn od-danger" id="od-clear">清除云存储</button>' +
          '</span>';
      el.innerHTML =
        '<div class="od-store-top"><span class="od-store-ic">' + APPICON.onedrive + '</span>' +
        '<div class="od-store-meta"><b>OneDrive 云存储</b><span>' + esc(backendLabel) + ' · ' + (locked ? '专业版功能' : '备份后同步') + ' · ' + st.keys + ' / ' + st.maxKeys + ' 个存储键</span></div>' +
        (locked
          ? '<div class="od-store-cap"><b>' + fmtBytes(st.used) + '</b><span>本机暂存，尚未上传</span></div>'
          : '<div class="od-store-cap"><b>' + fmtBytes(st.remaining) + '</b><span>剩余空间，共 ' + fmtBytes(st.quota) + '</span></div>') +
        '</div>' +
        lockBar +
        '<div class="od-store-bar"><i style="width:' + (st.used ? Math.max(2, st.percent) : 0) + '%"></i></div>' +
        warn +
        '<div class="od-store-foot"><span>已用 ' + fmtBytes(st.used) + ' / ' + fmtBytes(st.quota) + '（' + Math.round(st.percent) + '%）· 上次备份：' + fmtTime(st.last) + (locked ? ' · 仅本机' : '') + '</span>' +
        footActions + '</div>' +
        '<div class="od-files"><div class="od-files-head"><b>' + (locked ? '暂存文件（未上传）' : '云端文件') + '</b><span>' + files.length + ' 个文件</span>' +
        '<span class="spacer" style="flex:1"></span>' +
        '<button class="btn" id="od-emptyclean"' + (zeros ? '' : ' disabled') + '>清理 0 KB 空文件' + (zeros ? '（' + zeros + '）' : '') + '</button></div>' +
        (files.length ? '<div class="od-filelist">' + files.map((x, i) =>
          '<div class="od-frow"><span class="ci">' + fileIcon(x.f) + '</span><span class="nm" title="' + esc(x.path) + '">' + esc(x.path) + '</span>' +
          '<span class="sz">' + esc(x.f.size || '—') + '</span>' +
          '<button class="btn od-fdel" data-fi="' + i + '">删除</button></div>').join('') + '</div>'
          : '<div class="od-files-empty">' + (locked ? '还没有暂存的文件。支持作者后，这里的文件会同步到云端。' : '云端还没有文件。备份后文件会显示在这里。') + '</div>') +
        '</div>';
    }
    /* 锁定态拦截：云存档相关操作统一提示支持作者 */
    function needPro(what) {
      if (window.Cloud && Cloud.locked && Cloud.locked()) {
        if (window.Activation) Activation.requirePro(what || '云存档');
        return true;
      }
      return false;
    }
    function refreshStore() {
      if (!window.Cloud || !Cloud.stats) return;
      /* 先用上一份数据重绘：支持/取消支持时锁定横幅能立刻出现或消失，不必等云端统计 */
      if (lastStats) renderStore(lastStats);
      Cloud.stats().then(renderStore).catch(() => {});
    }
    on(body, 'click', '#od-activate', () => { if (window.Activation) Activation.openSettings('支持作者'); });
    on(body, 'change', '#od-auto', (e, el) => {
      if (needPro('OneDrive 自动备份')) { el.checked = !el.checked; return; }
      const s = Cloud.setAutoBackup(el.checked, lastStats ? lastStats.auto.minutes : 10);
      Shell.toast('OneDrive', s.enabled ? '已开启自动备份。' : '已关闭自动备份，文件将仅保留在本次会话中。', 'onedrive');
      refreshStore();
    });
    on(body, 'change', '#od-interval', (e, el) => {
      if (needPro('OneDrive 自动备份')) { refreshStore(); return; }
      Cloud.setAutoBackup(true, +el.value);
      Shell.toast('OneDrive', '已设置为每 ' + el.value + ' 分钟自动备份。', 'onedrive');
      refreshStore();
    });
    on(body, 'click', '#od-backup', () => {
      if (needPro('云存档备份')) return;
      Shell.toast('OneDrive', '正在把当前文件与应用设置备份到云存储…', 'sync');
      Promise.resolve(Cloud.backupNow()).then(() => {
        refreshStore();
        Shell.toast('OneDrive', '备份完成，已同步云存储占用。', 'sync');
      }).catch(() => { refreshStore(); });
    });
    on(body, 'click', '#od-clear', () => {
      const lockedNow = !!(window.Cloud && Cloud.locked && Cloud.locked());
      Shell.dialog(lockedNow ? '清除本机暂存' : '清除云存储',
        (lockedNow
          ? '将删除暂存在本机的文件与应用设置备份。云存档尚未解锁，云端没有本作品的存档。\n当前桌面与已打开的文件不会立即消失，但下次修改会重新写入本机暂存。\n是否继续？'
          : '将删除云端保存的全部文件与设置备份，释放云存储空间。\n本机桌面上当前打开的文件不会立即消失，但下次保存会重新写入云端。\n是否继续？'), {
        icon: 'delete', iconColor: '#c42b1c',
        buttons: [
          { label: '取消' },
          { label: '清除', act: () => { Cloud.clearAll().then(n => { Shell.toast('OneDrive', (lockedNow ? '本机暂存已清除（' : '云存储已清除（删除 ') + n + ' 个存储键）。', 'delete'); refreshStore(); }); } }
        ]
      });
    });
    /* 删除单个云端文件 */
    on(body, 'click', '.od-fdel', (e, el) => {
      e.stopPropagation();
      const it = cloudFiles()[+el.dataset.fi]; if (!it) return;
      const i = (it.parent.children || []).indexOf(it.f);
      if (i >= 0) it.parent.children.splice(i, 1);
      if (window.VFS) VFS.touch();
      render(); refreshStore();
      Shell.toast('OneDrive', '已从云端删除“' + it.f.name + '”。', 'onedrive');
    });
    /* 一键清理 0 KB 空文件 */
    on(body, 'click', '#od-emptyclean', () => {
      const zeros = cloudFiles().filter(x => isZeroSize(x.f.size));
      if (!zeros.length) { Shell.toast('OneDrive', '没有 0 KB 的空文件。', 'onedrive'); return; }
      zeros.forEach(x => { const i = (x.parent.children || []).indexOf(x.f); if (i >= 0) x.parent.children.splice(i, 1); });
      if (window.VFS) VFS.touch();
      render(); refreshStore();
      Shell.toast('OneDrive', '已清理 ' + zeros.length + ' 个 0 KB 空文件。', 'delete');
    });

    function crumb() {
      return '<div class="od-path">' + path.map((n, i) =>
        (i ? '<span>' + mdl2('chevron-right', 11, '#8a9099') + '</span>' : '') +
        '<b class="od-crumb" data-i="' + i + '" style="cursor:pointer">' + (i === 0 ? 'OneDrive' : esc(n.name)) + '</b>').join('') + '</div>';
    }
    function render() {
      const c = cur(); const items = c.children || [];
      wrap.innerHTML = crumb() +
        '<div class="ex-cols" style="border-bottom:1px solid #e4e8eb"><div style="flex:1">名称</div><div style="width:120px">状态</div><div style="width:110px">大小</div><div style="width:180px">修改日期</div></div>' +
        (items.length ? items.map((f, i) =>
          '<div class="ex-lrow od-row" data-i="' + i + '" style="height:30px;cursor:pointer"><div style="flex:1;gap:10px">' +
          '<span class="ci">' + fileIcon(f) + '</span>' + esc(f.name) + '</div>' +
          '<div style="width:120px;color:#6a737b;font-size:11.5px">' + (f.type === 'folder' ? '仅自己' : '已同步') + '</div>' +
          '<div style="width:110px;color:#6a737b">' + esc(f.size || '—') + '</div>' +
          '<div style="width:180px;color:#6a737b">' + esc(f.date || '—') + '</div></div>').join('')
          : '<div style="padding:26px;color:#8a9099;font-size:12.5px;text-align:center">此文件夹为空</div>');
      api.setTitle((cur() === FS_ONEDRIVE ? 'OneDrive' : cur().name) + ' - OneDrive');
    }
    on(wrap, 'click', '.od-crumb', (e, el) => { path = path.slice(0, +el.dataset.i + 1); render(); });
    on(wrap, 'click', '.od-row', (e, el) => { qa('.od-row', wrap).forEach(x => x.classList.toggle('sel', x === el)); });
    on(wrap, 'dblclick', '.od-row', (e, el) => {
      const f = (cur().children || [])[+el.dataset.i]; if (!f) return;
      if (f.type === 'folder') { path.push(f); render(); }
      else if (!openFile(f, api)) Shell.dialog('打开方式', '暂不支持打开 “' + f.name + '”。');
    });
    on(wrap, 'contextmenu', '.od-row', (e, el) => {
      e.preventDefault(); e.stopPropagation();
      const f = (cur().children || [])[+el.dataset.i]; if (!f) return;
      Shell.menu(e.clientX, e.clientY, [
        { label: '打开', icon: 'open-file', act: () => { if (f.type === 'folder') { path.push(f); render(); } else if (!openFile(f, api)) Shell.dialog('打开方式', '暂不支持打开。'); } },
        { sep: true },
        { label: '重命名', icon: 'edit', act: () => { const n = prompt('重命名', f.name); if (n && n.trim()) { f.name = n.trim(); VFS.touch(); render(); } } },
        { label: '删除', icon: 'delete', act: () => { cur().children.splice(+el.dataset.i, 1); VFS.touch(); render(); Shell.toast('OneDrive', '已删除“' + f.name + '”。', 'onedrive'); } }
      ]);
    });
    function newMenu() {
      const bt = q('#od-new', body).getBoundingClientRect();
      Shell.menu(bt.left, bt.bottom + 2, [
        { label: '文件夹', icon: 'folder', act: () => addNode('folder') },
        { label: '文本文档', icon: 'text-document', act: () => addNode('txt') },
        { label: 'Word 文档', icon: 'text-document', act: () => addNode('docx') },
        { sep: true },
        { label: 'Excel 工作表', icon: 'text-document', act: () => addNode('xlsx') }
      ]);
    }
    function addNode(kind) {
      cur().children = cur().children || [];
      const stamp = nowStr();
      let f;
      if (kind === 'folder') f = FOLDER(uniqueName(cur().children, '新建文件夹', ''), [], 'folder');
      else if (kind === 'txt') f = FILE(uniqueName(cur().children, '新建文本文档', 'txt'), 'txt', '0 KB', stamp, '');
      else if (kind === 'docx') f = FILE(uniqueName(cur().children, '新建文档', 'docx'), 'docx', '0 KB', stamp, '');
      else f = FILE(uniqueName(cur().children, '新建工作簿', 'xlsx'), 'xlsx', '0 KB', stamp, '');
      cur().children.push(f); VFS.touch(); render();
    }
    on(q('#od-new', body), 'click', newMenu);
    on(q('#od-up', body), 'click', () => {
      cur().children = cur().children || [];
      const f = FILE(uniqueName(cur().children, '上传的文件', 'txt'), 'txt', '3 KB', nowStr(), '从本地上传的示例文件。');
      cur().children.push(f); VFS.touch(); render();
      Shell.toast('OneDrive', '已上传“' + f.name + '”并同步到云端。', 'onedrive');
    });
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === '我的文件') { path = [FS_ONEDRIVE]; render(); }
      else if (t === '图片') { const im = (FS_ONEDRIVE.children || []).find(c => c.type === 'folder' && c.name === '图片'); path = im ? [FS_ONEDRIVE, im] : [FS_ONEDRIVE]; render(); }
      else if (t === '共享') { q('.od-wrap', body).innerHTML = crumb() + '<div style="padding:20px 22px"><div class="uwp-h2" style="margin-top:0">共享给我的</div><div style="display:grid;gap:8px;max-width:640px">' + [['产品路线图.pptx', '李明 · 可编辑'], ['设计规范.pdf', '王芳 · 可查看']].map(s => '<div class="card"><span style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('share', 20, '#0078d7') + '</span><div style="flex:1"><div style="font-size:12.5px;font-weight:600">' + s[0] + '</div><div style="font-size:11.5px;color:#6a737b">' + s[1] + '</div></div></div>').join('') + '</div></div>'; }
      else if (t === '最近') { q('.od-wrap', body).innerHTML = crumb() + '<div style="padding:20px 22px"><div class="uwp-h2" style="margin-top:0">最近使用</div><div style="display:grid;gap:8px;max-width:640px">' + [['预算表.xlsx', '今天 10:02'], ['矢量图标库', '昨天 21:30'], ['窗花.png', '10/11 16:33']].map(s => '<div class="card"><span style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('recent', 20, '#0078d7') + '</span><div style="flex:1"><div style="font-size:12.5px">' + s[0] + '</div><div style="font-size:11.5px;color:#6a737b">' + s[1] + '</div></div></div>').join('') + '</div></div>'; }
      else if (t.indexOf('云存储') === 0) { const s = q('.od-store', body); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    const ss = q('.st-search input', body);
    if (ss) ss.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') Shell.toast('OneDrive', '搜索“' + ss.value.trim() + '”。', 'onedrive'); });
    render();
    refreshStore();
    /* 不做定时轮询（B站 Toy 有请求频率限制）：仅在每次备份完成后同步占用 */
    const unsub = st => { if (st === 'saved' || st === 'loaded' || st === 'fallback' || st === 'error' || st === 'unlocked' || st === 'locked') refreshStore(); };
    if (window.Cloud && Cloud.onStatus) Cloud.onStatus(unsub);
    /* 支持状态变化后立即刷新：锁定横幅出现 / 消失，按钮恢复可用 */
    if (window.Activation && Activation.onChange) Activation.onChange(() => refreshStore());
  }
};

/* ===========================================================
   你的手机
   =========================================================== */
const PHONE_DEF = () => ({
  active: 0,
  threads: [
    { id: 'p1', n: '李明', msgs: [{ me: false, x: '今晚几点开会？', t: '10:02' }, { me: true, x: '八点，会议链接我发群里了。', t: '10:03' }, { me: false, x: '收到，谢谢！', t: '10:04' }] },
    { id: 'p2', n: '家庭群', msgs: [{ me: false, x: '周末一起吃饭？', t: '昨天' }, { me: true, x: '好啊，我来订位。', t: '昨天' }] },
    { id: 'p3', n: '王芳', msgs: [{ me: false, x: '照片收到啦', t: '周一' }] }
  ]
});
APPS.yourphone = {
  title: '你的手机', ic: 'yourphone', w: 960, h: 640, single: true,
  render(body, api) {
    let data = loadAppData('yourphone', null);
    if (!data || !data.threads) data = PHONE_DEF();
    function save() { saveAppData('yourphone', data); }
    body.innerHTML = uwpFrame({
      title: '你的手机',
      nav: [{ i: 'chat', t: '消息', on: true }, { i: 'photo-2', t: '照片' }, { i: 'people', t: '联系人' },
            { g: '设备' }, { i: 'contact-card', t: 'HUAWEI Mate 40' }],
      content: '<div class="ph-host"></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const host = q('.ph-host', body);
    function renderMessages() {
      host.innerHTML = '<div class="ml-body"><div class="ml-list" style="width:280px"></div><div class="ml-read"></div></div>';
      const list = q('.ml-list', host), read = q('.ml-read', host);
      function renderList() {
        list.innerHTML = data.threads.map((t, i) => { const last = t.msgs[t.msgs.length - 1] || {}; return '<div class="ml-item' + (i === data.active ? ' on' : '') + '" data-i="' + i + '"><div class="f">' + esc(t.n) + '<span class="tm">' + esc(last.t || '') + '</span></div><div class="p">' + esc(last.x || '') + '</div></div>'; }).join('');
      }
      function show() {
        const t = data.threads[data.active];
        qa('.ml-item', list).forEach((x, k) => x.classList.toggle('on', k === data.active));
        read.innerHTML = '<h2>' + esc(t.n) + '</h2><div class="meta">短信 · 通过手机连接</div>' +
          '<div class="ph-msgs">' + t.msgs.map(m => '<div style="display:flex;' + (m.me ? 'justify-content:flex-end' : '') + ';margin-bottom:10px">' +
            '<div style="max-width:70%;background:' + (m.me ? '#0078d7;color:#fff' : '#f0f0f0') + ';padding:8px 12px;border-radius:12px;font-size:13px">' +
            esc(m.x) + '<div style="font-size:10.5px;opacity:.7;margin-top:3px">' + esc(m.t) + '</div></div></div>').join('') + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:12px"><input class="ph-in" style="flex:1;height:32px;border:1px solid #d0d0d0;padding:0 10px" placeholder="发送消息">' +
          '<button class="btn acc" data-send="1">发送</button></div>';
        const inp = q('.ph-in', read);
        function send() { const x = inp.value.trim(); if (!x) return; t.msgs.push({ me: true, x, t: hhmm() }); save(); renderList(); show(); }
        on(read, 'click', '[data-send]', send);
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(); });
      }
      on(list, 'click', '.ml-item', (e, el) => { data.active = +el.dataset.i; save(); show(); });
      renderList(); show();
    }
    function renderPhotos() {
      host.innerHTML = '<div style="padding:18px 24px">' + cpHead('照片', '最近从手机同步的照片') +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:12px">' +
        ['海边.jpg', '合影.jpg', '晚餐.jpg', '城市夜景.jpg', '宠物.jpg', '旅行.jpg'].map((n, i) =>
          '<div class="card" style="flex-direction:column;align-items:flex-start"><div style="width:100%;height:100px;background:linear-gradient(120deg,#0a4f8a,#1e8fd8);display:flex;align-items:center;justify-content:center">' + mdl2('photo-2', 34, '#fff') + '</div>' +
          '<div style="font-size:12px;margin-top:6px">' + esc(n) + '</div></div>').join('') + '</div></div>';
    }
    function renderContacts() {
      const cs = [['李明', '138 0000 1234'], ['王芳', '139 0000 5678'], ['张伟', '137 0000 4321']];
      host.innerHTML = '<div style="padding:18px 24px">' + cpHead('联系人', '手机中的联系人') +
        '<div style="display:grid;gap:8px;max-width:560px;margin-top:12px">' + cs.map(c =>
          '<div class="card"><span style="width:32px;height:32px;border-radius:50%;background:#0078d7;color:#fff;display:flex;align-items:center;justify-content:center">' + esc(c[0][0]) + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(c[0]) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(c[1]) + '</div></div></div>').join('') + '</div></div>';
    }
    const navTo = { '消息': renderMessages, '照片': renderPhotos, '联系人': renderContacts };
    on(body, 'click', '.nav-item', (e, el) => { const t = el.textContent.trim(); if (navTo[t]) navTo[t](); else if (t.indexOf('HUAWEI') >= 0) Shell.toast('你的手机', 'HUAWEI Mate 40 · 已连接。', 'yourphone'); });
    renderMessages();
  }
};

/* ===========================================================
   Connect（无线显示）
   =========================================================== */
APPS.connect = {
  title: 'Connect', ic: 'connect', w: 620, h: 480, single: true,
  render(body, api) {
    const devices = [
      { n: '客厅显示器（Miracast）', s: '可用 · 1080p', ok: true },
      { n: '书房电视（Miracast）', s: '可用 · 4K', ok: true },
      { n: '会议室投影仪（Miracast）', s: '需要配对', ok: false }
    ];
    let state = loadAppData('connect', { connected: null, mode: '复制' });
    body.innerHTML = '<div class="info-page" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;position:relative">' +
      '<span style="width:72px;height:72px;display:block">' + mdl2('screen-cast', 64, '#0078d7') + '</span>' +
      '<div class="h" style="margin-top:14px">连接到无线显示器</div>' +
      '<div class="s">请确保你的显示器支持 Miracast，并且已打开无线网络。</div>' +
      '<div style="display:flex;gap:10px"><button class="btn acc" id="cx-scan">扫描显示器</button><button class="btn" id="cx-proj">投影设置</button></div>' +
      '<div class="cx-list" style="width:100%;margin-top:20px"></div>' +
      '<div class="cx-opt" style="width:100%;margin-top:14px"></div></div>';
    const list = q('.cx-list', body), opt = q('.cx-opt', body);
    function renderConnected() {
      if (!state.connected) { list.innerHTML = ''; return; }
      list.innerHTML = '<div class="card" style="border-left:4px solid #107c10"><span style="width:26px;height:26px">' + mdl2('screen-cast', 24, '#107c10') + '</span>' +
        '<div style="flex:1;text-align:left"><div style="font-size:13px">' + esc(state.connected) + '</div>' +
        '<div style="font-size:11.5px;color:#107c10">已连接 · 模式：' + esc(state.mode) + '</div></div>' +
        '<button class="btn" id="cx-disc">断开</button></div>';
      on(q('#cx-disc', body), 'click', () => { state.connected = null; saveAppData('connect', state); Shell.toast('Connect', '已断开连接。', 'connect'); list.innerHTML = ''; });
    }
    function doScan() {
      list.innerHTML = '<div class="card"><span style="width:22px;height:22px">' + mdl2('search', 20, '#0078d7') + '</span><span style="flex:1;text-align:left;font-size:12.5px">正在扫描可用显示器…</span></div>';
      let n = 0;
      const found = [];
      const id = frameLoop(api, 520, () => {
        if (n < devices.length) { found.push(devices[n]); n++; renderFound(found, true); }
        else { clearInterval(id); renderFound(devices, false); Shell.toast('Connect', '扫描完成，找到 ' + devices.length + ' 台设备。', 'connect'); }
      });
      function renderFound(arr, scanning) {
        list.innerHTML = arr.map((d, i) => '<div class="card" style="text-align:left"><span style="width:26px;height:26px">' + mdl2('screen-cast', 24, d.ok ? '#0078d7' : '#8a9099') + '</span>' +
          '<div style="flex:1"><div style="font-size:13px">' + esc(d.n) + '</div><div style="font-size:11.5px;color:' + (d.ok ? '#107c10' : '#e0a800') + '">' + esc(d.s) + '</div></div>' +
          (scanning ? '' : '<button class="btn acc" data-conn="' + i + '">连接</button>') + '</div>').join('') +
          (scanning ? '<div style="font-size:12px;color:#6a737b;margin-top:6px">扫描中…</div>' : '');
      }
      on(list, 'click', '[data-conn]', (e, el) => {
        const d = devices[+el.dataset.conn];
        if (!d.ok) { Shell.dialog('Connect', '“' + d.n + '”需要先在设备上完成配对。', { icon: 'connect' }); return; }
        ['正在连接…', '正在建立安全连接…', '正在投屏…'].forEach((t, i) => frameOnce(api, i * 600, () => Shell.toast('Connect', t, 'screen-cast')));
        frameOnce(api, 1900, () => { state.connected = d.n; saveAppData('connect', state); renderConnected(); Shell.toast('Connect', '已连接到“' + d.n + '”。', 'connect'); });
      });
    }
    on(q('#cx-scan', body), 'click', doScan);
    on(q('#cx-proj', body), 'click', () => {
      opt.innerHTML = '<div class="card" style="flex-direction:column;align-items:stretch;text-align:left;gap:8px">' +
        '<div style="font-size:13px;font-weight:600">投影设置</div>' +
        ['复制', '扩展', '仅第二屏幕'].map(m => '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px"><input type="radio" name="cxm" value="' + m + '"' + (state.mode === m ? ' checked' : '') + '> ' + m + '</label>').join('') +
        '<div style="display:flex;gap:8px;margin-top:4px"><button class="btn acc" id="cx-apply">应用</button><button class="btn ghost" id="cx-cancel">取消</button></div></div>';
      on(q('#cx-apply', body), 'click', () => { const r = q('input[name="cxm"]:checked', body); state.mode = r ? r.value : state.mode; saveAppData('connect', state); opt.innerHTML = ''; Shell.toast('Connect', '投影模式已设置为“' + state.mode + '”。', 'screen-cast'); if (state.connected) renderConnected(); });
      on(q('#cx-cancel', body), 'click', () => { opt.innerHTML = ''; });
    });
    renderConnected();
  }
};

/* ===========================================================
   Windows 安全中心
   =========================================================== */
const DEF_PROT = [
  { id: 'virus', t: '病毒和威胁防护', i: 'mark-as-protected', d: 'Windows Defender 防病毒实时保护' },
  { id: 'firewall', t: '防火墙和网络保护', i: 'globe', d: '阻止未经授权的网络访问' },
  { id: 'apps', t: '应用和浏览器控制', i: 'code', d: '检查应用和网页的安全性' },
  { id: 'device', t: '设备安全性', i: 'lock', d: '核心隔离与安全启动' },
  { id: 'account', t: '账户保护', i: 'contact', d: '登录选项与账户安全' },
  { id: 'health', t: '设备性能和运行状况', i: 'health', d: '存储、电池与系统性能' }
];
APPS.defender = {
  title: 'Windows 安全中心', ic: 'defender', w: 980, h: 660, single: true,
  render(body, api) {
    let st = loadAppData('defender', null);
    if (!st) st = { prot: { virus: true, firewall: true, apps: true, device: true, account: true, health: true }, lastScan: '今天 08:12', lastDef: '今天 08:12', threats: 0 };
    st.prot = st.prot || {};
    function save() { saveAppData('defender', st); }
    body.innerHTML = uwpFrame({
      title: 'Windows 安全中心',
      nav: [{ i: 'mark-as-protected', t: '安全概览', on: true },
            { group: '保护区域' },
            { i: 'mark-as-protected', t: '病毒和威胁防护' }, { i: 'globe', t: '防火墙和网络保护' },
            { i: 'code', t: '应用和浏览器控制' }, { i: 'lock', t: '设备安全性' },
            { i: 'contact', t: '账户保护' },
            { group: '性能' }, { i: 'health', t: '设备性能和运行状况' },
            { group: '家庭' }, { i: 'people', t: '家庭选项' }],
      content: '<div class="df-host"></div>'
    });
    uwpNavBind(body);
    const host = q('.df-host', body);
    function toggleRow(p) {
      return '<div class="card" style="margin-bottom:8px"><span style="width:28px;height:28px">' +
        mdl2(p.i, 26, st.prot[p.id] === false ? '#c0392b' : '#107c10') + '</span>' +
        '<div style="flex:1"><div style="font-size:13px">' + p.t + '</div>' +
        '<div style="font-size:11.5px;color:' + (st.prot[p.id] === false ? '#c0392b' : '#107c10') + '">' + (st.prot[p.id] === false ? '已关闭' : '已启用') + '</div></div>' +
        '<span class="toggle' + (st.prot[p.id] === false ? '' : ' on') + '" data-prot="' + p.id + '"></span></div>';
    }
    function overview() {
      const bad = DEF_PROT.filter(p => st.prot[p.id] === false).length;
      host.innerHTML = cpHead('安全概览', 'Windows Defender 防病毒 · 更新于 ' + st.lastDef) +
        '<div class="set-banner" style="background:' + (bad ? '#c0392b' : '#107c10') + ';margin:0 0 18px;border-radius:2px">' +
          '<span style="width:44px;height:44px">' + mdl2(bad ? 'warning' : 'mark-as-protected', 40, '#fff') + '</span>' +
          '<div><div style="font-size:16px;font-weight:600">' + (bad ? '部分保护已关闭' : '你的设备受到保护') + '</div>' +
          '<div style="font-size:12px;opacity:.9;margin-top:3px">上次扫描：' + st.lastScan + ' · ' + (st.threats ? st.threats + ' 个威胁' : '无威胁') + '</div></div></div>' +
        DEF_PROT.map(toggleRow).join('') +
        '<div style="margin-top:16px;display:flex;gap:8px"><button class="btn acc" id="df-scan">快速扫描</button>' +
        '<button class="btn" id="df-opts">扫描选项</button> <button class="btn" id="df-upd">更新定义</button></div>' +
        '<div class="df-prog" style="margin-top:14px"></div>';
      bindOverview();
    }
    function bindOverview() {
      on(host, 'click', '[data-prot]', (e, el) => { st.prot[el.dataset.prot] = !st.prot[el.dataset.prot]; save(); overview(); });
      on(q('#df-scan', body), 'click', () => {
        const box = q('.df-prog', host);
        box.innerHTML = '<div style="font-size:12.5px">正在扫描… <b class="p">0%</b></div><div class="df-bar" style="height:8px;background:#ececec;margin-top:6px"><i style="display:block;height:100%;width:0;background:#0078d7"></i></div>';
        runProgress(api, 6, 90, p => { q('.p', box).textContent = p + '%'; q('.df-bar i', box).style.width = p + '%'; },
          () => { st.lastScan = '今天 ' + hhmm(); st.threats = 0; save(); box.innerHTML = '<div style="color:#107c10;font-size:12.5px">扫描完成 · 未发现威胁（' + st.lastScan + '）</div>'; Shell.toast('Windows 安全中心', '快速扫描完成，未发现威胁。', 'defender'); });
      });
      on(q('#df-opts', body), 'click', () => Shell.dialog('扫描选项', '可选择“快速扫描 / 完全扫描 / 自定义扫描”。', { icon: 'defender' }));
      on(q('#df-upd', body), 'click', () => {
        const box = q('.df-prog', host);
        box.innerHTML = '<div style="font-size:12.5px">正在更新病毒和威胁定义…</div>';
        runProgress(api, 12, 120, () => {}, () => { st.lastDef = '今天 ' + hhmm(); save(); box.innerHTML = '<div style="color:#107c10;font-size:12.5px">定义已更新至最新版本。</div>'; Shell.toast('Windows 安全中心', '病毒定义已更新。', 'defender'); });
      });
    }
    function section(id) {
      const p = DEF_PROT.find(x => x.id === id) || { t: '家庭选项', i: 'people', d: '家庭安全与屏幕时间' };
      host.innerHTML = cpHead(p.t, p.d) + toggleRow(p) +
        '<div class="uwp-h2">相关设置</div>' +
        '<div style="display:grid;gap:8px;max-width:640px">' +
        [['实时监控状态', st.prot[p.id] === false ? '已关闭' : '正在运行'], ['最近检查', st.lastScan], ['建议操作', st.prot[p.id] === false ? '建议重新开启此保护' : '无需操作']].map(r =>
          '<div class="card"><div style="flex:1"><div style="font-size:12.5px;font-weight:600">' + esc(r[0]) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(r[1]) + '</div></div></div>').join('') + '</div>';
      on(host, 'click', '[data-prot]', (e, el) => { st.prot[el.dataset.prot] = !st.prot[el.dataset.prot]; save(); section(id); });
    }
    const navTo = { '安全概览': overview, '病毒和威胁防护': () => section('virus'), '防火墙和网络保护': () => section('firewall'),
      '应用和浏览器控制': () => section('apps'), '设备安全性': () => section('device'), '账户保护': () => section('account'),
      '设备性能和运行状况': () => section('health'), '家庭选项': () => section(null) };
    on(body, 'click', '.nav-item', (e, el) => { const t = el.textContent.trim(); if (navTo[t]) navTo[t](); });
    overview();
  }
};

/* ===========================================================
   Windows 更新
   =========================================================== */
APPS.updates = {
  title: 'Windows 更新', ic: 'updates', w: 960, h: 640, single: true,
  render(body, api) {
    let st = loadAppData('updates', null);
    if (!st) st = { paused: false, restart: false, available: null, lastCheck: '今天 09:40',
      history: [['2026-10 适用于 Windows 10 的累积更新 (KB5030300)', '已成功安装', '2026/10/15'],
        ['Windows Defender 定义更新', '已成功安装', '2026/10/14'],
        ['服务堆栈更新', '已成功安装', '2026/10/09'],
        ['.NET Framework 更新', '已成功安装', '2026/10/02']] };
    function save() { saveAppData('updates', st); }
    body.innerHTML = uwpFrame({
      title: 'Windows 更新',
      nav: [{ i: 'sync', t: 'Windows 更新', on: true }, { i: 'clock', t: '查看更新历史记录' },
            { i: 'pause', t: '暂停更新 7 天' }, { i: 'list', t: '高级选项' },
            { i: 'history', t: '传递优化' }, { group: '相关' }, { i: 'info', t: '获取帮助' }],
      content: '<div class="up-host"></div>'
    });
    uwpNavBind(body);
    const host = q('.up-host', body);
    function banner() {
      let bg = '#0078d7', ic = 'status-circle-checkmark', t = '你的设备已是最新状态', s = '上次检查更新：' + st.lastCheck;
      if (st.restart) { bg = '#c0392b'; ic = 'power-button'; t = '需要重新启动以完成安装'; s = '更新已安装，重启后生效'; }
      else if (st.available) { bg = '#0078d7'; ic = 'download'; t = '发现可用更新'; s = st.available.title; }
      else if (st.paused) { bg = '#e0a800'; ic = 'pause'; t = '更新已暂停'; s = '已暂停 7 天'; }
      return '<div class="set-banner" style="background:' + bg + ';margin:0 0 18px">' +
        '<span style="width:44px;height:44px">' + mdl2(ic, 40, '#fff') + '</span>' +
        '<div><div style="font-size:16px;font-weight:600">' + t + '</div>' +
        '<div style="font-size:12px;opacity:.9;margin-top:3px">' + esc(s) + '</div></div></div>';
    }
    function renderMain() {
      host.innerHTML = cpHead('Windows 更新', '上次检查更新：' + st.lastCheck) + banner() +
        '<div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap">' +
          (st.restart ? '<button class="btn acc" id="up-reboot">立即重新启动</button>'
            : st.available ? '<button class="btn acc" id="up-install">下载并安装</button><button class="btn">查看更新历史记录</button>'
            : '<button class="btn acc" id="up-check">检查更新</button>') +
          (st.paused ? '<button class="btn" id="up-resume">恢复更新</button>' : '<button class="btn" id="up-pause">暂停更新 7 天</button>') +
          '<button class="btn" id="up-hist2">查看更新历史记录</button>' +
        '</div><div class="up-prog" style="margin-bottom:16px"></div>' +
        '<div class="uwp-h2">更新历史记录</div>' +
        (st.history.length ? st.history.map(u => '<div class="card" style="margin-bottom:8px"><span style="width:26px;height:26px">' + mdl2('sync', 24, '#107c10') + '</span>' +
          '<div style="flex:1"><div style="font-size:12.5px">' + esc(u[0]) + '</div>' +
          '<div style="font-size:11.5px;color:#107c10;margin-top:3px">' + esc(u[1]) + ' · ' + esc(u[2]) + '</div></div></div>').join('')
          : '<div class="uwp-sub">没有更新历史记录。</div>');
      bindMain();
    }
    function bindMain() {
      const box = () => q('.up-prog', host);
      const bnd = (sel, fn) => { const el = q(sel, body); if (el) on(el, 'click', fn); };
      bnd('#up-check', () => {
        const b = q('#up-check', body); b.disabled = true; b.textContent = '正在检查更新…';
        box().innerHTML = '<div style="font-size:12.5px">正在检查更新…</div>';
        runProgress(api, 10, 120, () => {}, () => {
          st.lastCheck = '今天 ' + hhmm(); st.available = { title: '2026-10 适用于 Windows 10 的累积更新 (KB5031234)' , kb: 'KB5031234' }; save();
          Shell.toast('Windows 更新', '发现 1 个可用更新。', 'updates'); renderMain();
        });
      });
      bnd('#up-install', () => {
        const box2 = box();
        box2.innerHTML = '<div style="font-size:12.5px">正在下载… <b class="dp">0%</b></div><div class="df-bar" style="height:8px;background:#ececec;margin-top:6px"><i style="display:block;height:100%;width:0;background:#0078d7"></i></div>';
        runProgress(api, 5, 90, p => { q('.dp', box2).textContent = p + '%'; q('.df-bar i', box2).style.width = p + '%'; }, () => {
          box2.innerHTML = '<div style="font-size:12.5px">正在安装…</div>';
          runProgress(api, 12, 160, () => {}, () => {
            st.history.unshift([st.available.title, '已安装 · 需要重启', nowStr()]); if (st.history.length > 8) st.history.length = 8;
            st.restart = true; st.available = null; save(); Shell.toast('Windows 更新', '更新已安装，需要重启。', 'updates'); renderMain();
          });
        });
      });
      bnd('#up-reboot', () => { st.restart = false; st.lastCheck = '今天 ' + hhmm(); save(); Shell.toast('Windows 更新', '已重新启动，更新已生效。', 'updates'); renderMain(); });
      bnd('#up-pause', () => { st.paused = true; save(); Shell.toast('Windows 更新', '更新已暂停 7 天。', 'updates'); renderMain(); });
      bnd('#up-resume', () => { st.paused = false; save(); Shell.toast('Windows 更新', '已恢复更新。', 'updates'); renderMain(); });
      bnd('#up-hist2', () => { q('.uwp-h2', host).scrollIntoView({ block: 'start' }); });
    }
    function renderHistory() {
      host.innerHTML = cpHead('更新历史记录', '已安装的更新') +
        '[【' .replace('[【', '') +
        (st.history.map(u => '<div class="card" style="margin-bottom:8px"><span style="width:26px;height:26px">' + mdl2('sync', 24, '#107c10') + '</span>' +
          '<div style="flex:1"><div style="font-size:12.5px">' + esc(u[0]) + '</div><div style="font-size:11.5px;color:#107c10;margin-top:3px">' + esc(u[1]) + ' · ' + esc(u[2]) + '</div></div></div>').join('')) +
        '<div style="margin-top:14px"><button class="btn" id="up-back">返回更新主界面</button></div>';
      on(q('#up-back', body), 'click', renderMain);
    }
    function renderAdvanced() {
      let adv = loadAppData('updates_adv', { metered: false, other: true, restart: true });
      host.innerHTML = cpHead('高级选项', '更新的下载与安装方式') +
        '<div style="max-width:640px">' +
        [['metered', '按流量计费的连接下载更新'], ['other', '当更新可用时接收其他 Microsoft 产品更新'], ['restart', '在重启设备前通知我']].map(r =>
          '<div class="card" style="margin-bottom:8px"><div style="flex:1;font-size:12.5px">' + r[1] + '</div><span class="toggle' + (adv[r[0]] ? ' on' : '') + '" data-adv="' + r[0] + '"></span></div>').join('') +
        '<div style="margin-top:14px"><button class="btn" id="up-back">返回更新主界面</button></div></div>';
      on(host, 'click', '[data-adv]', (e, el) => { adv[el.dataset.adv] = !adv[el.dataset.adv]; el.classList.toggle('on'); saveAppData('updates_adv', adv); });
      on(q('#up-back', body), 'click', renderMain);
    }
    function renderDelivery() {
      let d = loadAppData('updates_do', { on: true, limit: 45 });
      host.innerHTML = cpHead('传递优化', '允许从其他设备下载更新或向其他设备提供更新') +
        '<div style="max-width:640px"><div class="card" style="margin-bottom:8px"><div style="flex:1;font-size:12.5px">允许从其他设备下载</div><span class="toggle' + (d.on ? ' on' : '') + '" data-do="1"></span></div>' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1;font-size:12.5px">下载/上传带宽上限：<b class="dval">' + d.limit + '%</b></div></div>' +
        '<input type="range" min="5" max="100" value="' + d.limit + '" class="do-range" style="width:100%">' +
        '<div style="margin-top:14px"><button class="btn" id="up-back">返回更新主界面</button></div></div>';
      on(host, 'change', '.do-range', (e, el) => { d.limit = +el.value; q('.dval', host).textContent = d.limit + '%'; saveAppData('updates_do', d); });
      on(host, 'click', '[data-do]', (e, el) => { d.on = !d.on; el.classList.toggle('on'); saveAppData('updates_do', d); });
      on(q('#up-back', body), 'click', renderMain);
    }
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === 'Windows 更新') renderMain();
      else if (t === '查看更新历史记录') renderHistory();
      else if (t === '暂停更新 7 天') { st.paused = true; save(); Shell.toast('Windows 更新', '更新已暂停 7 天。', 'updates'); renderMain(); }
      else if (t === '高级选项') renderAdvanced();
      else if (t === '传递优化') renderDelivery();
      else if (t === '获取帮助') Shell.launch('gethelp');
    });
    renderMain();
  }
};

/* ===========================================================
   控制面板
   =========================================================== */
const CP_CATS = {
  '系统和安全': [['info', '查看你的计算机状态'], ['mark-as-protected', '安全和维护'], ['folder', '备份和还原 (Windows 7)'],
    ['settings', '系统'], ['hard-drive', '管理工具'], ['lock', 'Windows Defender 防火墙']],
  '网络和 Internet': [['globe', '查看网络状态和任务'], ['people', '家庭组'], ['contact-card', '网络和共享中心'],
    ['hard-drive', 'Internet 选项'], ['share', '远程访问']],
  '硬件和声音': [['devices-2', '设备和打印机'], ['volume-2', '声音'], ['power-button', '电源选项'],
    ['hard-drive', '存储空间'], ['sync', '自动播放']],
  '程序': [['all-apps', '卸载程序'], ['settings', '启用或关闭 Windows 功能'], ['folder', '默认程序'],
    ['info', '程序和功能'], ['hard-drive', '管理工具']],
  '用户帐户': [['contact', '更改帐户类型'], ['folder', '更改我的环境变量'], ['keyboard-classic', '凭据管理器'],
    ['people', '用户帐户']],
  '外观和个性化': [['photo-2', '个性化'], ['color', '更改主题'], ['desktop-screenshot', '显示'],
    ['mail', '字体设置'], ['text-box', '任务栏和导航']],
  '时钟和区域': [['date-time', '日期和时间'], ['world', '区域'], ['clock', '添加不同时区的时钟']],
  '轻松使用': [['zoom-in', '轻松访问中心'], ['globe', '讲述人'], ['keyboard-classic', '键盘'], ['scroll-up-down', '鼠标']],
  '设备和打印机': [['devices-2', '添加设备'], ['print', '添加打印机'], ['camera', '设备和打印机']]
};
APPS.controlpanel = {
  title: '控制面板', ic: 'controlpanel', w: 1000, h: 660, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let cp = loadAppData('controlpanel', { scale: 100, power: '平衡', tz: '(UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐',
      autoTime: true, sticky: false, filter: false, mouseSpeed: 50, mousePrec: true, programs: ['Windows 照片查看器', '经典计算器', '示例媒体播放器'] });
    function save() { saveAppData('controlpanel', cp); }
    let history = []; let hIndex = -1;

    body.innerHTML =
      menuBar(['文件', '编辑', '查看', '工具', '帮助']) +
      '<div class="ex-addr" style="background:#f0f0f0;height:36px">' +
        '<button class="ex-navbtn dis" data-nav="back" style="width:30px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('back', 15) + '</button>' +
        '<button class="ex-navbtn dis" data-nav="fwd" style="width:30px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('forward', 15) + '</button>' +
        '<button class="ex-navbtn" data-nav="up" style="width:30px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('up', 15) + '</button>' +
        '<div class="ex-crumb"><span class="cb">' + mdl2('controlpanel', 15) + '控制面板</span>' +
        '<span class="cp"><span class="cb cur" id="cp-crumb"></span></span></div>' +
        '<div class="ex-search">' + mdl2('search', 13, '#5f6368') + '<input placeholder="搜索控制面板"></div></div>' +
      '<div class="cp-body"><div class="cp-nav"></div><div class="cp-main"></div></div>' +
      statusBar('<span id="cp-status">9 个项目</span>', '控制面板');
    const nav = q('.cp-nav', body), main = q('.cp-main', body);
    const cats = ['系统、安全和 Internet', '系统和安全', '网络和 Internet', '硬件和声音', '程序', '用户帐户',
      '外观和个性化', '时钟和区域', '轻松使用', '设备和打印机'];
    nav.innerHTML = cats.map((c, i) => '<div class="n' + (i === 1 ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</div>').join('');

    function go(cat, push) {
      if (push !== false) { history = history.slice(0, hIndex + 1); history.push({ type: 'cat', cat }); hIndex = history.length - 1; }
      q('#cp-crumb', body).textContent = cat;
      q('#cp-status', body).textContent = (CP_CATS[cat] || []).length + ' 个项目';
      main.innerHTML = '<div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid #e6e6e6;padding-bottom:14px;margin-bottom:14px">' +
        '<span style="width:38px;height:38px">' + mdl2('controlpanel', 34, '#0078d7') + '</span>' +
        '<div><div style="font-size:17px;font-weight:600">调整计算机的设置</div>' +
        '<div style="font-size:12px;color:#6a737b">' + esc(cat) + '</div></div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr">' +
        (CP_CATS[cat] || []).map(it =>
          '<div class="cp-row" data-t="' + esc(it[1]) + '"><span class="ic">' + mdl2(it[0], 24, '#0078d7') + '</span>' +
          '<div><div>' + esc(it[1]) + '</div><div class="s">打开即可调整相关设置</div></div></div>').join('') + '</div>';
    }
    function page(title, icon, inner, bind) {
      history = history.slice(0, hIndex + 1); history.push({ type: 'page', title, icon, cat: history[hIndex] && history[hIndex].type === 'cat' ? history[hIndex].cat : '系统和安全' });
      hIndex = history.length - 1;
      q('#cp-crumb', body).textContent = title;
      q('#cp-status', body).textContent = title;
      main.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">' +
        '<span style="width:34px;height:34px">' + mdl2(icon, 30, '#0078d7') + '</span>' +
        '<div><div style="font-size:16px;font-weight:600">' + esc(title) + '</div>' +
        '<div style="font-size:11.5px;color:#6a737b">控制面板 › ' + esc(title) + '</div></div>' +
        '<span class="spacer" style="flex:1"></span><button class="btn" data-back="1">' + mdl2('back', 13) + '返回</button></div>' + inner;
      on(main, 'click', '[data-back]', () => { if (hIndex > 0) { hIndex--; goto(history[hIndex]); } else go('系统和安全', false); });
      if (bind) bind(main);
    }
    function goto(st) {
      if (!st) return;
      if (st.type === 'cat') go(st.cat, false);
      else page(st.title, st.icon, buildersFor(st.title).inner, buildersFor(st.title).bind);
    }
    function rowToggle(key, inner, bind) {
      return '<div class="card" style="margin-bottom:8px"><div style="flex:1">' + inner + '</div><span class="toggle' + (cp[key] ? ' on' : '') + '" data-k="' + key + '"></span></div>';
    }
    function buildersFor(title) {
      const M = {};
      M['显示'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">亮度和颜色</div>' +
        '<div style="font-size:12.5px;margin-bottom:6px">更改亮度：<b class="bv">' + OS.get('brightness') + '%</b></div>' +
        '<input type="range" class="br" min="10" max="100" value="' + OS.get('brightness') + '" style="width:100%">' +
        '<div class="uwp-h2">缩放和布局</div>' +
        '<div style="font-size:12.5px;margin-bottom:6px">更改文本、应用等项目的大小：<b class="sv">' + cp.scale + '%</b></div>' +
        '<input type="range" class="sc" min="100" max="200" step="25" value="' + cp.scale + '" style="width:100%">' +
        '<div class="uwp-sub" style="margin-top:8px">提示：缩放会应用到桌面图标（实时生效）。</div></div>',
        bind: m => {
          on(m, 'input', '.br', (e, el) => { OS.set('brightness', +el.value); q('.bv', m).textContent = el.value + '%'; });
          on(m, 'input', '.sc', (e, el) => {
            cp.scale = +el.value; save(); q('.sv', m).textContent = cp.scale + '%';
            const di = document.getElementById('desktop-icons'); if (di) di.style.zoom = (cp.scale / 100);
          });
        } };
      M['声音'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">输出音量</div>' +
        '<div style="font-size:12.5px;margin-bottom:6px">主音量：<b class="vv">' + OS.get('volume') + '</b></div>' +
        '<input type="range" class="vol" min="0" max="100" value="' + OS.get('volume') + '" style="width:100%">' +
        '<div class="card" style="margin-top:12px"><div style="flex:1">静音</div><span class="toggle' + (OS.get('muted') ? ' on' : '') + '" data-k="mute"></span></div>' +
        '<div class="uwp-h2">扬声器</div><div class="uwp-sub">Realtek High Definition Audio（默认设备）</div></div>',
        bind: m => {
          on(m, 'input', '.vol', (e, el) => { OS.set('volume', +el.value); q('.vv', m).textContent = el.value; });
          on(m, 'click', '[data-k="mute"]', (e, el) => { const v = !OS.get('muted'); OS.set('muted', v); el.classList.toggle('on', v); });
        } };
      M['电源选项'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">选择电源计划</div>' +
        ['平衡', '节能', '高性能'].map(p => '<label class="card" style="margin-bottom:8px;cursor:pointer"><input type="radio" name="pw" value="' + p + '"' + (cp.power === p ? ' checked' : '') + ' style="margin-right:10px">' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + p + '</div><div style="font-size:11.5px;color:#6a737b">' + ({ '平衡': '自动平衡性能与能耗', '节能': '降低性能以减少耗电', '高性能': '优先提供最高性能' })[p] + '</div></div></label>').join('') +
        '<div class="uwp-sub">当前计划：<b class="pwv">' + cp.power + '</b></div></div>',
        bind: m => { on(m, 'change', 'input[name="pw"]', (e, el) => { cp.power = el.value; save(); q('.pwv', m).textContent = cp.power; Shell.toast('控制面板', '电源计划已设置为“' + cp.power + '”。', 'power-button'); }); } };
      M['日期和时间'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">当前时间</div>' +
        '<div class="card" style="margin-bottom:12px"><span style="width:28px;height:28px">' + mdl2('clock', 26, '#0078d7') + '</span>' +
        '<div style="flex:1"><div style="font-size:20px;font-weight:600" class="clk">' + hhmm() + '</div><div style="font-size:11.5px;color:#6a737b" class="clkd">' + todayCn() + '</div></div></div>' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1">自动设置时间和日期</div><span class="toggle' + (cp.autoTime ? ' on' : '') + '" data-k="autoTime"></span></div>' +
        '<div class="uwp-h2">时区</div><select class="tzs" style="width:100%;height:30px;border:1px solid #c9c9c9">' +
        ['(UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐', '(UTC+09:00) 大阪，札幌，东京', '(UTC+00:00) 都柏林，爱丁堡，里斯本，伦敦', '(UTC-05:00) 东部时间 (美国和加拿大)'].map(z => '<option' + (cp.tz === z ? ' selected' : '') + '>' + z + '</option>').join('') + '</select></div>',
        bind: m => {
          frameLoop(api, 1000, () => { const c = q('.clk', m); if (c) c.textContent = hhmm(); const d = q('.clkd', m); if (d) d.textContent = todayCn(); });
          on(m, 'click', '[data-k="autoTime"]', (e, el) => { cp.autoTime = !cp.autoTime; save(); el.classList.toggle('on', cp.autoTime); });
          on(m, 'change', '.tzs', (e, el) => { cp.tz = el.value; save(); Shell.toast('控制面板', '时区已更新。', 'date-time'); });
        } };
      M['键盘'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">使键盘更易于使用</div>' +
        rowToggle('sticky', '启用粘滞键（连按 5 次 Shift 启动）') + rowToggle('filter', '启用筛选键（忽略快速重复按键）') +
        '<div class="uwp-sub">状态：粘滞键' + (cp.sticky ? '已开启' : '已关闭') + '，筛选键' + (cp.filter ? '已开启' : '已关闭') + '</div></div>',
        bind: m => { on(m, 'click', '[data-k]', (e, el) => { const k = el.dataset.k; cp[k] = !cp[k]; save(); el.classList.toggle('on', cp[k]); q('.uwp-sub', m).textContent = '状态：粘滞键' + (cp.sticky ? '已开启' : '已关闭') + '，筛选键' + (cp.filter ? '已开启' : '已关闭'); }); } };
      M['鼠标'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">鼠标指针速度</div>' +
        '<div style="font-size:12.5px;margin-bottom:6px">速度：<b class="mv">' + cp.mouseSpeed + '</b></div>' +
        '<input type="range" class="ms" min="1" max="100" value="' + cp.mouseSpeed + '" style="width:100%">' +
        rowToggle('mousePrec', '提高指针精确度') + '</div>',
        bind: m => { on(m, 'input', '.ms', (e, el) => { cp.mouseSpeed = +el.value; save(); q('.mv', m).textContent = cp.mouseSpeed; }); on(m, 'click', '[data-k="mousePrec"]', (e, el) => { cp.mousePrec = !cp.mousePrec; save(); el.classList.toggle('on', cp.mousePrec); }); } };
      M['卸载程序'] = { inner:
        '<div style="max-width:680px"><div class="uwp-h2" style="margin-top:0">已安装的程序</div><div class="prg-list"></div></div>',
        bind: m => { renderPrograms(m); } };
      M['更改主题'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">强调色</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' + ['#0078d7', '#e81123', '#107c10', '#8e44ad', '#c34113', '#009688'].map(c =>
          '<span class="accent-sw" data-c="' + c + '" style="width:34px;height:34px;border-radius:4px;background:' + c + ';cursor:pointer;border:2px solid ' + (OS.get('accent') === c ? '#444' : 'transparent') + '"></span>').join('') + '</div>' +
        '<div class="uwp-sub" style="margin-top:8px">当前强调色：' + OS.get('accent') + '</div></div>',
        bind: m => { on(m, 'click', '.accent-sw', (e, el) => { if (window.Activation && !Activation.isActive()) { Activation.require('强调色'); return; } OS.set('accent', el.dataset.c); qa('.accent-sw', m).forEach(s => s.style.borderColor = 'transparent'); el.style.borderColor = '#444'; q('.uwp-sub', m).textContent = '当前强调色：' + el.dataset.c; }); } };
      M['个性化'] = M['更改主题'];
      M['Internet 选项'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">Internet 选项</div>' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1">启动时显示主页</div><span class="toggle on"></span></div>' +
        '<div class="card" style="margin-bottom:8px"><div style="flex:1">启用受保护模式</div><span class="toggle on"></span></div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:6px">主页：http://www.msn.com/zh-cn</div></div>',
        bind: m => { on(m, 'click', '.toggle', (e, el) => el.classList.toggle('on')); } };
      M['讲述人'] = { inner:
        '<div style="max-width:620px"><div class="uwp-h2" style="margin-top:0">讲述人</div>' + rowToggle('narrator', '启动讲述人') +
        '<div class="uwp-sub">讲述人可朗读屏幕上的文本。当前：' + (cp.narrator ? '已开启' : '已关闭') + '</div></div>',
        bind: m => { on(m, 'click', '[data-k]', (e, el) => { cp.narrator = !cp.narrator; save(); el.classList.toggle('on', cp.narrator); q('.uwp-sub', m).textContent = '讲述人可朗读屏幕上的文本。当前：' + (cp.narrator ? '已开启' : '已关闭'); }); } };
      function generic(title, icon) {
        return { inner:
          '<div style="max-width:640px"><div class="uwp-h2" style="margin-top:0">' + esc(title) + '</div>' +
          '<div class="card" style="margin-bottom:8px"><div style="flex:1">启用此功能</div><span class="toggle' + (cp['g_' + title] ? ' on' : '') + '" data-g="1"></span></div>' +
          '<div class="uwp-h2">选项</div>' +
          '<select class="gsel" style="width:100%;height:30px;border:1px solid #c9c9c9"><option' + (cp['gs_' + title] === '默认' ? ' selected' : '') + '>默认</option><option' + (cp['gs_' + title] === '推荐' ? ' selected' : '') + '>推荐</option><option' + (cp['gs_' + title] === '自定义' ? ' selected' : '') + '>自定义</option></select>' +
          '<div style="margin-top:12px"><button class="btn acc" data-apply="1">应用</button></div>' +
          '<div class="uwp-sub gst" style="margin-top:8px">当前状态：' + (cp['g_' + title] ? '已启用' : '已禁用') + ' · ' + esc(cp['gs_' + title] || '默认') + '</div></div>',
          bind: m => {
            on(m, 'click', '[data-g]', (e, el) => { cp['g_' + title] = !cp['g_' + title]; save(); el.classList.toggle('on', cp['g_' + title]); q('.gst', m).textContent = '当前状态：' + (cp['g_' + title] ? '已启用' : '已禁用') + ' · ' + (cp['gs_' + title] || '默认'); });
            on(m, 'change', '.gsel', (e, el) => { cp['gs_' + title] = el.value; save(); q('.gst', m).textContent = '当前状态：' + (cp['g_' + title] ? '已启用' : '已禁用') + ' · ' + el.value; });
            on(m, 'click', '[data-apply]', () => Shell.toast('控制面板', '“' + title + '”设置已应用。', icon));
          } };
      }
      return M[title] || generic(title, 'controlpanel');
    }
    function renderPrograms(m) {
      const list = q('.prg-list', m);
      list.innerHTML = cp.programs.length ? cp.programs.map((p, i) =>
        '<div class="card" style="margin-bottom:8px"><span style="width:28px;height:28px">' + mdl2('all-apps', 24, '#0078d7') + '</span>' +
        '<div style="flex:1"><div style="font-size:12.5px;font-weight:600">' + esc(p) + '</div><div style="font-size:11.5px;color:#6a737b">Microsoft Corporation</div></div>' +
        '<button class="btn" data-un="' + i + '">卸载</button></div>').join('')
        : '<div class="uwp-sub">没有可卸载的程序。</div>';
      on(list, 'click', '[data-un]', (e, el) => {
        const i = +el.dataset.un; const name = cp.programs[i];
        Shell.dialog('卸载 ' + name, '确定要卸载“' + name + '”吗？', { icon: 'all-apps', buttons: [{ label: '卸载', act: () => { cp.programs.splice(i, 1); save(); renderPrograms(m); Shell.toast('控制面板', '已卸载“' + name + '”。', 'all-apps'); } }, { label: '取消' }] });
      });
    }

    on(main, 'click', '.cp-row', (e, el) => {
      const t = el.dataset.t; const b = buildersFor(t);
      page(t, 'controlpanel', b.inner, b.bind);
    });
    on(nav, 'click', '.n', (e, el) => {
      qa('.n', nav).forEach(x => x.classList.toggle('on', x === el));
      go(el.dataset.cat);
    });
    function navBtn(dir) {
      if (dir === 'back') { if (hIndex > 0) { hIndex--; goto(history[hIndex]); } }
      else if (dir === 'fwd') { if (hIndex < history.length - 1) { hIndex++; goto(history[hIndex]); } }
      else go('系统和安全', false);
    }
    on(body, 'click', '[data-nav]', (e, el) => navBtn(el.dataset.nav));
    on(body, 'click', '.cb', (e, el) => { if (el.id !== 'cp-crumb') go('系统和安全', false); });
    const cps = q('.ex-search input', body);
    if (cps) cps.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') Shell.toast('控制面板', '搜索“' + cps.value.trim() + '”。', 'controlpanel'); });
    go('系统和安全');
    api.setTitle('控制面板');
  }
};

/* ===========================================================
   写字板
   =========================================================== */
APPS.wordpad = {
  title: '写字板', ic: 'wordpad', w: 920, h: 640, single: true, barBg: '#f0f0f0',
  render(body, api, args) {
    let file = (args && args.file) || null;
    const saved0 = loadAppData('wordpad', null);
    const initHtml = (file && esc(String(file.content)).replace(/\r?\n/g, '<br>')) ||
      (saved0 && saved0.html) || '在此处输入内容。<br><br>写字板支持设置文本的字体、颜色与段落格式。';
    body.innerHTML =
      '<div class="wp-ribbon">' +
        '<div class="wp-row">' +
          [['save', '保存', 'save'], ['open-file', '打开', 'open'], ['print', '打印', 'print'], ['file-a-s-p-x', '新建', 'new']].map(b =>
            '<span class="wp-btn" data-cmd="' + b[2] + '" style="cursor:pointer">' + mdl2(b[0], 20, '#444') + '<label>' + b[1] + '</label></span>').join('') +
        '</div>' +
        '<div class="wp-row">' +
          '<select class="wp-font"><option>Segoe UI</option><option>Calibri</option><option>宋体</option><option>微软雅黑</option><option>Consolas</option></select>' +
          '<select class="wp-size"><option>11</option><option selected>12</option><option>14</option><option>16</option><option>20</option></select>' +
          '<span class="wp-sep"></span>' +
          '<span class="wp-tool" data-fmt="bold" title="加粗">' + mdl2('brush', 17, '#444') + '</span>' +
          '<span class="wp-tool" data-fmt="italic" title="斜体">' + mdl2('edit', 17, '#444') + '</span>' +
          '<span class="wp-tool" data-fmt="underline" title="下划线">' + mdl2('text-document-edit', 17, '#444') + '</span>' +
          '<span class="wp-tool" data-fmt="highlight" title="高亮">' + mdl2('highlight', 17, '#444') + '</span>' +
          '<input type="color" class="wp-color" value="#c0392b" title="字体颜色" style="width:28px;height:26px;border:1px solid #d0d0d0;background:#fff">' +
          '<span class="wp-sep"></span>' +
          '<span class="wp-tool" data-fmt="left" title="左对齐">' + mdl2('sort-lines-ascending', 17, '#444') + '</span>' +
          '<span class="wp-tool" data-fmt="center" title="居中">' + mdl2('sort-lines', 17, '#444') + '</span>' +
          '<span class="wp-tool" data-fmt="right" title="右对齐">' + mdl2('sort-lines-descending', 17, '#444') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="wp-area" contenteditable="true" spellcheck="false">' + initHtml + '</div>' +
      '<div class="wp-status"><span id="wp-word"></span><span class="spacer"></span><span class="wp-file"></span><span>100%</span></div>';
    const area = q('.wp-area', body);
    function wordCount() { return (area.innerText || '').replace(/\s/g, '').length; }
    function updWord() { q('#wp-word', body).textContent = wordCount() + ' 个字'; }
    function title() { api.setTitle((file ? file.name : '无标题') + ' - 写字板'); q('.wp-file', body).textContent = file ? file.name : '无标题'; }
    updWord(); title();

    /* 选区记忆：确保格式按钮作用在选中的文字上 */
    let savedRange = null;
    document.addEventListener('selectionchange', () => {
      if (!document.contains(area)) return;
      const s = window.getSelection(); if (s.rangeCount && area.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange();
    });
    function restore() { area.focus(); if (savedRange) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(savedRange); } }
    function exec(cmd, val) { restore(); try { document.execCommand('styleWithCSS', false, false); } catch (e) {} document.execCommand(cmd, false, val); updWord(); persistLocal(); }
    function persistLocal() { saveAppData('wordpad', { html: area.innerHTML, saved: false }); }

    const sizeMap = { '11': '2', '12': '3', '14': '4', '16': '5', '20': '6' };
    on(body, 'change', '.wp-font', (e, el) => exec('fontName', el.value));
    on(body, 'change', '.wp-size', (e, el) => exec('fontSize', sizeMap[el.value] || '3'));
    on(body, 'input', '.wp-color', (e, el) => exec('foreColor', el.value));
    on(body, 'mousedown', '.wp-tool', (e, el) => {
      e.preventDefault();
      const f = el.dataset.fmt;
      if (f === 'bold') { exec('bold'); el.classList.toggle('on'); }
      else if (f === 'italic') { exec('italic'); el.classList.toggle('on'); }
      else if (f === 'underline') { exec('underline'); el.classList.toggle('on'); }
      else if (f === 'highlight') { exec('hiliteColor', '#fff176'); }
      else if (f === 'left') exec('justifyLeft');
      else if (f === 'center') exec('justifyCenter');
      else if (f === 'right') exec('justifyRight');
    });
    area.addEventListener('input', () => { updWord(); title(); });
    area.addEventListener('keydown', e => e.stopPropagation());

    function saveToVFS(as) {
      const text = area.innerText;
      if (!file || as) {
        const nm = prompt(as ? '另存为' : '保存文件名', file ? file.name : '写字板文档.rtf');
        if (!nm) return;
        const name = nm.indexOf('.') >= 0 ? nm : nm + '.rtf';
        const ext = extOf(name) || 'rtf';
        const uniq = uniqueName(FS_DOCS.children, name.replace(/\.[^.]+$/, ''), ext);
        FS_DOCS.children = FS_DOCS.children || [];
        file = FILE(uniq, ext, '0 KB', nowStr(), text);
        FS_DOCS.children.push(file); saveFileContent(file, text);
      } else saveFileContent(file, text);
      saveAppData('wordpad', { html: area.innerHTML, file: file.name });
      title(); Shell.toast('写字板', '已保存“' + file.name + '”到“文档”。', 'wordpad');
    }
    function openDoc() {
      const rf = q('.wp-week', body);
      const items = (FS_DOCS.children || []).filter(c => c.type === 'file').concat((FS_DOCS.children || []).filter(c => c.type === 'folder'));
      const bt = q('.wp-btn[data-cmd="open"]', body).getBoundingClientRect();
      if (!items.length) { Shell.toast('写字板', '文档文件夹为空。', 'wordpad'); return; }
      Shell.menu(bt.left, bt.bottom + 2, items.map(f => ({ label: f.name, icon: f.type === 'folder' ? 'folder' : 'text-document', act: () => {
        if (f.type === 'folder') { Shell.toast('写字板', '请选择文件夹内的文件。', 'folder'); return; }
        file = f; area.innerHTML = esc(String(f.content || '')).replace(/\r?\n/g, '<br>'); updWord(); title(); Shell.toast('写字板', '已打开“' + f.name + '”。', 'wordpad');
      } })));
    }
    on(body, 'click', '[data-cmd]', (e, el) => {
      const c = el.dataset.cmd;
      if (c === 'save') saveToVFS(false);
      else if (c === 'open') openDoc();
      else if (c === 'print') Shell.dialog('打印', '正在准备打印文档…', { icon: 'print' });
      else if (c === 'new') { file = null; area.innerHTML = ''; updWord(); title(); }
    });
    saveAppData('wordpad', { html: area.innerHTML });
  }
};

/* ===========================================================
   Windows Media Player
   =========================================================== */
function wmpScanTracks() {
  const out = [];
  (function walk(folder, label) {
    (folder.children || []).forEach(f => {
      if (f.type === 'folder') walk(f, f.name);
      else if (['mp3', 'm4a', 'wav'].indexOf(f.ext) >= 0) out.push({ n: f.name.replace(/\.[^.]+$/, ''), a: label || '音乐', d: f.size || '3:30' });
    });
  })(FS_MUSIC, '音乐');
  return out;
}
function wmpDefTracks() {
  return wmpScanTracks().concat([
    { n: 'Night Drive', a: 'Neon City', d: '3:28' },
    { n: 'Forest', a: 'Nature Sounds', d: '5:01' },
    { n: 'Hero', a: 'Windows Sessions', d: '3:12' },
    { n: 'Focus', a: 'Deep Work', d: '4:20' },
    { n: 'Retro', a: 'Synthwave', d: '3:40' },
    { n: 'Calm', a: 'Piano Solo', d: '4:55' }
  ]);
}
function durSec(d) { const m = /(\d+):(\d+)/.exec(d || ''); return m ? (+m[1]) * 60 + (+m[2]) : 210; }
APPS.wmplayer = {
  title: 'Windows Media Player', ic: 'wmplayer', w: 1010, h: 640, single: true, barBg: '#1b1b1b', barFg: '#fff',
  render(body, api) {
    let data = loadAppData('wmplayer', null);
    if (!data || !data.tracks || !data.tracks.length) data = { tracks: wmpDefTracks(), cur: 0, vol: 70, shuffle: false, repeat: false, playlists: [] };
    data.playlists = data.playlists || []; data.playing = false;
    function save() { saveAppData('wmplayer', data); }
    let pos = 0, tick = null, view = 'library';

    body.innerHTML = uwpFrame({
      dark: true, title: 'Windows Media Player',
      head: '<span class="spacer" style="flex:1"></span><button class="btn acc" id="wmp-scan">' + mdl2('refresh', 13) + '重新扫描媒体库</button>',
      nav: [
        { i: 'library', t: '媒体库', on: true }, { i: 'play', t: '正在播放' },
        { i: 'music-note', t: '音乐' }, { i: 'video', t: '视频' },
        { i: 'list', t: '播放列表' }
      ],
      content: '<div class="wmp-view" style="display:flex;flex-direction:column;height:100%"></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const host = q('.wmp-view', body);

    function curT() { return data.tracks[data.cur] || { n: '未选择曲目', a: '', d: '0:00' }; }
    function total() { return durSec(curT().d); }
    function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + pad2(s % 60); }

    function start() {
      if (!data.tracks.length) return;
      data.playing = true;
      if (tick) return;
      tick = frameLoop(api, 1000, () => {
        pos++;
        if (pos >= total()) { if (data.repeat) { pos = 0; } else { next(); return; } }
        paintPos();
      });
      paintAll();
    }
    function stop() { data.playing = false; if (tick) { clearInterval(tick); tick = null; } paintAll(); }
    function toggle() { data.playing ? stop() : start(); }
    function next() {
      if (!data.tracks.length) return;
      data.cur = data.shuffle ? Math.floor(Math.random() * data.tracks.length) : (data.cur + 1) % data.tracks.length;
      pos = 0; save(); paintAll();
    }
    function prev() {
      if (!data.tracks.length) return;
      if (pos > 3) { pos = 0; paintPos(); return; }
      data.cur = (data.cur - 1 + data.tracks.length) % data.tracks.length; pos = 0; save(); paintAll();
    }
    function playAt(i) { data.cur = i; pos = 0; if (view === 'playing') render(); start(); }

    function listHtml() {
      return '<div style="flex:1;overflow:hidden;display:flex;flex-direction:column">' +
        '<div style="flex:none;padding:14px 20px 6px;font-size:15px;font-weight:600">媒体库 <span style="font-size:12px;font-weight:400;opacity:.65">· ' + data.tracks.length + ' 首曲目</span></div>' +
        '<div class="wmp-list">' + data.tracks.map((t, i) =>
          '<div class="wmp-row' + (i === data.cur ? ' on' : '') + '" data-i="' + i + '" style="cursor:pointer">' +
          mdl2('music-note', 16, i === data.cur ? '#f5911e' : '#c8c8c8') +
          '<span class="n">' + esc(t.n) + '</span><span class="a">' + esc(t.a || '—') + '</span><span class="d">' + esc(t.d || '') + '</span></div>').join('') + '</div></div>';
    }
    function nowPlayingHtml() {
      const c = curT();
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(circle at 50% 30%,#3a2a10,#1b1b1b)">' +
        '<div style="width:170px;height:170px;background:linear-gradient(120deg,#f5911e,#c85a05);display:flex;align-items:center;justify-content:center;box-shadow:0 10px 40px rgba(0,0,0,.5)">' + mdl2('music-note', 70, '#fff') + '</div>' +
        '<div style="text-align:center"><div class="np-big" style="font-size:22px;font-weight:600">' + esc(c.n) + '</div>' +
        '<div style="font-size:13px;opacity:.7;margin-top:4px">' + esc(c.a || '—') + '</div></div></div>';
    }
    function videoHtml() {
      const vs = [];
      (FS_VIDEO.children || []).forEach(f => { if (f.type === 'folder') (f.children || []).forEach(g => vs.push(g)); else vs.push(f); });
      return '<div style="flex:1;overflow:auto;padding:16px 22px">' + cpHead('视频', '双击在“电影和电视”中播放') +
        '<div style="display:grid;gap:8px;max-width:640px">' + vs.map(v =>
          '<div class="card" data-vid="' + esc(v.name) + '" style="cursor:pointer"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('video', 22, '#f5911e') + '</span>' +
          '<div style="flex:1"><div style="font-size:12.5px">' + esc(v.name) + '</div><div style="font-size:11.5px;opacity:.6">' + esc(v.size || '') + ' · ' + esc(v.date || '') + '</div></div>' +
          '<button class="btn acc" data-vid="' + esc(v.name) + '">播放</button></div>').join('') + '</div></div>';
    }
    function playlistsHtml() {
      return '<div style="flex:1;overflow:auto;padding:16px 22px">' + cpHead('播放列表', '共 ' + data.playlists.length + ' 个列表') +
        '<div style="margin-bottom:12px"><button class="btn acc" id="wmp-newpl">' + mdl2('add', 13) + '新建播放列表</button></div>' +
        (data.playlists.length ? '<div style="display:grid;gap:8px;max-width:640px">' + data.playlists.map((p, i) =>
          '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('list', 20, '#f5911e') + '</span>' +
          '<div style="flex:1"><div style="font-size:12.5px">' + esc(p.n) + '</div><div style="font-size:11.5px;opacity:.6">' + p.tracks.length + ' 首曲目</div></div>' +
          '<button class="btn acc" data-plplay="' + i + '">播放</button><button class="btn ghost" data-pldel="' + i + '">删除</button></div>').join('') + '</div>'
          : '<div style="opacity:.65;font-size:12.5px">还没有播放列表。</div>') + '</div>';
    }
    function transportHtml() {
      const c = curT();
      return '<div class="wmp-bottom" style="flex:none;display:flex;align-items:center;gap:14px;padding:10px 18px;background:#262626;border-top:1px solid #000">' +
        '<div style="width:44px;height:44px;flex:none;background:linear-gradient(120deg,#f5911e,#c85a05);display:flex;align-items:center;justify-content:center">' + mdl2('music-note', 22, '#fff') + '</div>' +
        '<div style="width:170px;min-width:0"><div class="np-n" style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.n) + '</div><div class="np-a" style="font-size:11px;opacity:.7">' + esc(c.a || '—') + '</div></div>' +
        '<div style="display:flex;align-items:center;gap:16px">' +
          '<span class="wm-ctl" data-c="prev" title="上一曲" style="cursor:pointer;opacity:.9">' + mdl2('previous', 18, '#fff') + '</span>' +
          '<span class="wm-ctl" data-c="play" title="播放/暂停" style="cursor:pointer">' + (data.playing ? mdl2('pause', 22, '#fff') : mdl2('play', 22, '#fff')) + '</span>' +
          '<span class="wm-ctl" data-c="next" title="下一曲" style="cursor:pointer;opacity:.9">' + mdl2('next', 18, '#fff') + '</span>' +
          '<span class="wm-ctl" data-c="shuffle" title="随机播放" style="cursor:pointer;opacity:' + (data.shuffle ? '1' : '.5') + '">' + mdl2('switch', 16, '#fff') + '</span>' +
          '<span class="wm-ctl" data-c="repeat" title="重复播放" style="cursor:pointer;opacity:' + (data.repeat ? '1' : '.5') + '">' + mdl2('sync', 16, '#fff') + '</span>' +
        '</div>' +
        '<div style="flex:1;display:flex;align-items:center;gap:10px;min-width:0">' +
          '<span class="np-t" style="font-size:11px;width:38px;text-align:right;opacity:.8">' + fmt(pos) + '</span>' +
          '<div class="wm-seek" style="flex:1;height:4px;background:rgba(255,255,255,.22);border-radius:2px;cursor:pointer;position:relative"><i style="position:absolute;left:0;top:0;height:100%;width:' + (total() ? pos / total() * 100 : 0) + '%;background:#f5911e;border-radius:2px"></i></div>' +
          '<span class="np-d" style="font-size:11px;width:38px;opacity:.8">' + fmt(total()) + '</span>' +
        '</div>' +
        '<span style="display:flex;align-items:center;gap:6px">' + mdl2('volume-2', 16, '#fff') + '<input type="range" class="wm-vol" min="0" max="100" value="' + data.vol + '" style="width:84px"></span>' +
      '</div>';
    }
    function paintPos() {
      const bar = q('.wmp-bottom', host); if (!bar) return;
      const t = q('.np-t', bar); if (t) t.textContent = fmt(pos);
      const i = q('.wm-seek i', bar); if (i) i.style.width = (total() ? clampNum(pos / total() * 100, 0, 100) : 0) + '%';
    }
    function paintAll() {
      const bar = q('.wmp-bottom', host);
      if (bar) {
        const c = curT();
        const npn = q('.np-n', bar); if (npn) npn.textContent = c.n;
        const npa = q('.np-a', bar); if (npa) npa.textContent = c.a || '—';
        const pb = q('.wm-ctl[data-c="play"]', bar); if (pb) pb.innerHTML = data.playing ? mdl2('pause', 22, '#fff') : mdl2('play', 22, '#fff');
        const sh = q('.wm-ctl[data-c="shuffle"]', bar); if (sh) sh.style.opacity = data.shuffle ? '1' : '.5';
        const rp = q('.wm-ctl[data-c="repeat"]', bar); if (rp) rp.style.opacity = data.repeat ? '1' : '.5';
        const vol = q('.wm-vol', bar); if (vol) vol.value = data.vol;
        const dt = q('.np-d', bar); if (dt) dt.textContent = fmt(total());
      }
      const npb = q('.np-big', host); if (npb) npb.textContent = curT().n;
      qa('.wmp-row', host).forEach((r, i) => r.classList.toggle('on', i === data.cur));
      paintPos();
    }
    function render() {
      if (view === 'playing') host.innerHTML = nowPlayingHtml();
      else if (view === 'video') host.innerHTML = videoHtml();
      else if (view === 'playlists') host.innerHTML = playlistsHtml();
      else host.innerHTML = listHtml();
      host.insertAdjacentHTML('beforeend', transportHtml());
      bindBottom();
      paintAll();
    }
    function bindBottom() {
      on(host, 'click', '.wmp-row', (e, el) => { data.cur = +el.dataset.i; pos = 0; save(); paintAll(); });
      on(host, 'dblclick', '.wmp-row', (e, el) => { playAt(+el.dataset.i); render(); });
      on(host, 'click', '.wm-ctl', (e, el) => {
        const c = el.dataset.c;
        if (c === 'play') toggle();
        else if (c === 'prev') prev();
        else if (c === 'next') next();
        else if (c === 'shuffle') { data.shuffle = !data.shuffle; save(); paintAll(); }
        else if (c === 'repeat') { data.repeat = !data.repeat; save(); paintAll(); }
      });
      on(host, 'click', '.wm-seek', (e, el) => {
        const r = el.getBoundingClientRect();
        pos = Math.round(clampNum((e.clientX - r.left) / r.width, 0, 1) * total()); paintPos();
      });
      on(host, 'input', '.wm-vol', (e, el) => { data.vol = +el.value; save(); });
      on(host, 'click', '[data-vid]', (e, el) => { Shell.launch('movies'); Shell.toast('Windows Media Player', '正在使用“电影和电视”播放“' + el.dataset.vid + '”。', 'wmplayer'); });
      on(host, 'click', '#wmp-newpl', () => {
        const n = prompt('新建播放列表', '我的播放列表 ' + (data.playlists.length + 1));
        if (n && n.trim()) { data.playlists.push({ n: n.trim(), tracks: [data.cur] }); save(); Shell.toast('Windows Media Player', '已创建播放列表“' + n.trim() + '”。', 'wmplayer'); render(); }
      });
      on(host, 'click', '[data-plplay]', (e, el) => { const p = data.playlists[+el.dataset.plplay]; if (p && p.tracks.length) playAt(p.tracks[0]); else Shell.toast('Windows Media Player', '该播放列表为空。', 'wmplayer'); });
      on(host, 'click', '[data-pldel]', (e, el) => { const p = data.playlists[+el.dataset.pldel]; data.playlists.splice(+el.dataset.pldel, 1); save(); Shell.toast('Windows Media Player', '已删除播放列表“' + p.n + '”。', 'wmplayer'); render(); });
      on(q('#wmp-scan', body), 'click', () => {
        const add = wmpScanTracks().filter(s => !data.tracks.some(x => x.n === s.n && x.a === s.a));
        data.tracks = data.tracks.concat(add); save();
        Shell.toast('Windows Media Player', add.length ? '已添加 ' + add.length + ' 首曲目到媒体库。' : '媒体库已是最新。', 'wmplayer'); render();
      });
    }
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === '媒体库' || t === '音乐') view = 'library';
      else if (t === '正在播放') view = 'playing';
      else if (t === '视频') view = 'video';
      else if (t === '播放列表') view = 'playlists';
      else return;
      render();
    });
    render();
    api.setTitle('Windows Media Player');
  }
};

/* ===========================================================
   Internet Explorer
   =========================================================== */
function ieHost(u) { const m = /^https?:\/\/([^\/]+)/i.exec(u || ''); return m ? m[1].toLowerCase() : ''; }
function ieResults(q, host) {
  return [
    { t: q + ' - Windows 10 帮助与教程', u: 'https://support.microsoft.com', d: '了解与“' + q + '”相关的操作方法、常见问题与社区解答。' },
    { t: q + ' 官方网站', u: 'https://' + (host || 'www.microsoft.com'), d: '访问“' + q + '”的官方网站获取最新信息。' },
    { t: '维基百科：' + q, u: 'https://www.msn.com/zh-cn', d: '来自百科的“' + q + '”条目摘要与参考资料。' },
    { t: q + ' 相关新闻', u: 'https://www.msn.com/zh-cn', d: '汇总近期关于“' + q + '”的新闻报道。' },
    { t: q + ' 图片与视频', u: 'https://www.bing.com/images', d: '在 Bing 图片中查看与“' + q + '”相关的图像。' }
  ];
}
APPS.ie = {
  title: 'Internet Explorer', ic: 'ie', w: 1020, h: 660, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('ie', null);
    if (!st) st = { hist: ['home'], idx: 0, favs: [{ n: 'MSN 首页', u: 'https://www.msn.com/zh-cn' }, { n: 'Bing', u: 'https://www.bing.com' }, { n: 'Microsoft', u: 'https://www.microsoft.com' }] };
    st.hist = st.hist || ['home']; st.favs = st.favs || []; st.idx = st.idx || 0;
    function save() { saveAppData('ie', st); }
    function curUrl() { return st.hist[st.idx] || 'home'; }

    body.innerHTML =
      '<div class="ie-bar">' +
        '<span class="ie-nav" data-n="back" title="后退">' + mdl2('back', 14) + '</span>' +
        '<span class="ie-nav" data-n="fwd" title="前进">' + mdl2('forward', 14) + '</span>' +
        '<span class="ie-nav" data-n="stop" title="停止">' + mdl2('cancel', 12) + '</span>' +
        '<span class="ie-nav" data-n="reload" title="刷新">' + mdl2('refresh', 14) + '</span>' +
        '<span class="ie-nav" data-n="home" title="主页">' + mdl2('home', 14) + '</span>' +
        '<div class="ie-url">' + mdl2('page', 13, '#5f6368') + '<input class="ie-in" placeholder="输入网址或搜索内容" spellcheck="false"><span class="ie-go" data-n="go" title="转到">' + mdl2('forward', 13, '#0078d7') + '</span></div>' +
        '<span class="ie-nav" data-n="star" title="添加到收藏夹">' + mdl2('favorite-star', 14) + '</span>' +
        '<span class="ie-nav" data-n="menu" title="工具">' + mdl2('settings', 14) + '</span>' +
      '</div>' +
      '<div class="ie-favbar" style="flex:none;display:flex;align-items:center;gap:4px;padding:3px 10px;border-bottom:1px solid #e4e8eb;background:#fff;overflow-x:auto"></div>' +
      '<div class="ie-page"></div>' +
      statusBar('<span class="ie-status">完成</span><span class="spacer"></span>', 'Internet Explorer');
    const page = q('.ie-page', body), input = q('.ie-in', body);

    function homePage() {
      return '<div class="ie-hero"><div class="ie-hlogo">' + mdl2('globe', 30, '#fff') + '</div>' +
        '<div><div style="font-size:22px;font-weight:600">Internet Explorer 11</div>' +
        '<div style="font-size:12.5px;opacity:.85;margin-top:4px">为 Windows 10 优化的浏览器</div></div></div>' +
        '<div class="ie-search">' + mdl2('search', 15, '#5f6368') + '<input class="ie-hsearch" placeholder="使用 Bing 搜索网页"><button class="btn acc" data-hsearch="1">搜索</button></div>' +
        '<div class="uwp-h2">常用网站</div>' +
        '<div class="info-list">' + st.favs.map(f => '<div class="info-card" data-url="' + esc(f.u) + '" style="cursor:pointer"><span class="ic">' + mdl2('globe', 20, '#0078d7') + '</span><div><div class="t">' + esc(f.n) + '</div><div class="d">' + esc(f.u) + '</div></div></div>').join('') + '</div>' +
        '<div class="uwp-h2">今日热点</div>' +
        '<div class="info-list">' + ['Windows 10 十月累积更新说明', '如何更高效地使用任务视图', 'Bing 每日一图背后的故事'].map(n =>
          '<div class="info-card" data-url="search:' + esc(n) + '" style="cursor:pointer"><span class="ic">' + mdl2('info', 20, '#0078d7') + '</span><div><div class="t">' + n + '</div><div class="d">来自 MSN 资讯</div></div></div>').join('') + '</div>';
    }
    function searchHero(q2) {
      return '<div class="ie-search" style="margin-top:16px">' + mdl2('search', 15, '#5f6368') + '<input class="ie-hsearch" value="' + esc(q2) + '" placeholder="使用 Bing 搜索网页"><button class="btn acc" data-hsearch="1">搜索</button></div>';
    }
    function resultsHtml(q2) {
      const rs = ieResults(q2);
      return '<div style="padding:16px 34px 0;font-size:12.5px;color:#6a737b">Bing 找到约 ' + (1200 + rs.length * 137) + ' 条结果</div>' +
        '<div class="info-list" style="padding-top:12px">' + rs.map(r =>
          '<div class="info-card" data-url="' + esc(r.u) + '" style="cursor:pointer;display:block"><div class="t" style="color:#1a0dab;font-size:15px">' + esc(r.t) + '</div>' +
          '<div class="d" style="color:#0b7a0b">' + esc(r.u) + '</div><div class="d">' + esc(r.d) + '</div></div>').join('') + '</div>';
    }
    function sitePage(u) {
      const h = ieHost(u);
      if (h.indexOf('bing') >= 0) {
        return '<div class="ie-hero" style="background:linear-gradient(120deg,#0a4f8a,#1e8fd8)"><div class="ie-hlogo">' + mdl2('search', 30, '#fff') + '</div>' +
          '<div><div style="font-size:22px;font-weight:600">Bing</div><div style="font-size:12.5px;opacity:.85">全球搜索</div></div></div>' +
          '<div class="ie-search">' + mdl2('search', 15, '#5f6368') + '<input class="ie-bsearch" placeholder="搜索网页"><button class="btn acc" data-bsearch="1">搜索</button></div>' +
          '<div class="uwp-h2">热门搜索</div><div class="info-list">' + ['Windows 10', 'Microsoft Office', 'Bing 每日一图', 'Surface 设备'].map(x =>
            '<div class="info-card" data-url="search:' + esc(x) + '" style="cursor:pointer"><span class="ic">' + mdl2('search', 18, '#0078d7') + '</span><div><div class="t">' + x + '</div><div class="d">点击搜索</div></div></div>').join('') + '</div>';
      }
      if (h.indexOf('msn') >= 0) {
        return '<div class="ie-hero"><div class="ie-hlogo">' + mdl2('globe', 30, '#fff') + '</div>' +
          '<div><div style="font-size:22px;font-weight:600">MSN 中文首页</div><div style="font-size:12.5px;opacity:.85">资讯 · 财经 · 体育 · 娱乐</div></div></div>' +
          '<div class="uwp-h2">今日头条</div><div class="info-list">' + ['Windows 10 迎来新一轮功能更新', '全球科技股走高', '本周天气转凉请注意保暖', '秋季旅行热门目的地推荐'].map(n =>
            '<div class="info-card" data-url="search:' + esc(n) + '" style="cursor:pointer"><span class="ic">' + mdl2('info', 20, '#0078d7') + '</span><div><div class="t">' + n + '</div><div class="d">MSN 资讯</div></div></div>').join('') + '</div>';
      }
      if (h.indexOf('microsoft') >= 0) {
        return '<div class="ie-hero" style="background:linear-gradient(120deg,#0a4f8a,#1e8fd8)"><div class="ie-hlogo">' + winFlag('#ffffff', 30) + '</div>' +
          '<div><div style="font-size:22px;font-weight:600">Microsoft 官方网站</div><div style="font-size:12.5px;opacity:.85">产品 · 下载 · 支持</div></div></div>' +
          '<div class="uwp-h2">热门产品</div><div class="info-list">' + ['Windows 10 家庭版', 'Microsoft Office 办公套件', 'Microsoft Edge 浏览器', 'Surface 系列设备'].map(n =>
            '<div class="info-card" data-url="search:' + esc(n) + '" style="cursor:pointer"><span class="ic">' + mdl2('all-apps', 20, '#0078d7') + '</span><div><div class="t">' + n + '</div><div class="d">了解详情</div></div></div>').join('') + '</div>';
      }
      return '<div style="padding:50px 34px;text-align:center">' + mdl2('warning', 42, '#e0a800') +
        '<div style="font-size:18px;margin-top:12px">无法显示此页</div>' +
        '<div style="font-size:12.5px;color:#6a737b;margin-top:6px">Internet Explorer 无法打开 ' + esc(u) + '</div>' +
        '<div style="margin-top:16px"><button class="btn acc" data-home="1">转到主页</button></div></div>';
    }
    function bindPage() {
      const hs = q('.ie-hsearch', page);
      if (hs) hs.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && hs.value.trim()) push('search:' + hs.value.trim()); });
      const bs = q('.ie-bsearch', page);
      if (bs) bs.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && bs.value.trim()) push('search:' + bs.value.trim()); });
      const hb = q('[data-hsearch]', page);
      if (hb) hb.addEventListener('click', () => { const v = q('.ie-hsearch', page).value.trim(); if (v) push('search:' + v); });
      const bb = q('[data-bsearch]', page);
      if (bb) bb.addEventListener('click', () => { const v = q('.ie-bsearch', page).value.trim(); if (v) push('search:' + v); });
      const hm = q('[data-home]', page);
      if (hm) hm.addEventListener('click', () => push('home'));
    }
    function renderPage() {
      const u = curUrl();
      if (u === 'home') page.innerHTML = homePage();
      else if (u.indexOf('search:') === 0) { const q2 = u.slice(7); page.innerHTML = searchHero(q2) + resultsHtml(q2); }
      else page.innerHTML = sitePage(u);
      input.value = u === 'home' ? '' : u.replace(/^search:/, '');
      bindPage();
      const stt = q('.ie-status', body); stt.textContent = u === 'home' ? '完成' : '正在加载…';
      frameOnce(api, 260, () => { stt.textContent = '完成'; });
      api.setTitle((u === 'home' ? 'Microsoft Internet Explorer' : ieHost(u) || u) + ' - Internet Explorer');
    }
    function renderFavbar() {
      q('.ie-favbar', body).innerHTML = st.favs.map(f => '<span class="ie-fav" data-url="' + esc(f.u) + '" style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;font-size:12px;cursor:pointer;white-space:nowrap">' + mdl2('favorite-star', 12, '#e0a800') + esc(f.n) + '</span>').join('');
    }
    function push(url) {
      st.hist = st.hist.slice(0, st.idx + 1); st.hist.push(url); st.idx = st.hist.length - 1;
      if (st.hist.length > 50) { st.hist.shift(); st.idx--; }
      save(); renderPage();
    }
    function go(v) {
      v = v.trim(); if (!v) return;
      if (/^https?:\/\//i.test(v)) push(v);
      else if (v.indexOf('.') >= 0 && v.indexOf(' ') < 0) push('https://' + v);
      else push('search:' + v);
    }
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(input.value); });
    on(body, 'click', '.ie-go', () => go(input.value));
    on(body, 'click', '.ie-nav', (e, el) => {
      const n = el.dataset.n;
      if (n === 'back') { if (st.idx > 0) { st.idx--; save(); renderPage(); } }
      else if (n === 'fwd') { if (st.idx < st.hist.length - 1) { st.idx++; save(); renderPage(); } }
      else if (n === 'stop') q('.ie-status', body).textContent = '已停止';
      else if (n === 'reload') renderPage();
      else if (n === 'home') push('home');
      else if (n === 'star') {
        const u = curUrl();
        if (u !== 'home' && !st.favs.some(f => f.u === u)) { st.favs.push({ n: ieHost(u) || u, u }); save(); renderFavbar(); Shell.toast('Internet Explorer', '已添加到收藏夹。', 'ie'); }
        else Shell.toast('Internet Explorer', '该页面无法收藏或已在收藏夹中。', 'ie');
      } else if (n === 'menu') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.bottom + 2, [
          { label: '主页', icon: 'home', act: () => push('home') },
          { label: '添加到收藏夹', icon: 'favorite-star', act: () => { const u = curUrl(); if (u !== 'home' && !st.favs.some(f => f.u === u)) { st.favs.push({ n: ieHost(u) || u, u }); save(); renderFavbar(); } } },
          { label: '查看下载', icon: 'download', act: () => Shell.toast('Internet Explorer', '没有正在进行的下载。', 'ie') },
          { sep: true },
          { label: '清除浏览历史记录', icon: 'delete', act: () => { st.hist = ['home']; st.idx = 0; save(); renderPage(); Shell.toast('Internet Explorer', '已清除浏览历史。', 'ie'); } },
          { label: '关于 Internet Explorer', icon: 'info', act: () => Shell.dialog('关于 Internet Explorer', 'Internet Explorer 11\n版本：11.0.22621\n支持网页浏览、收藏夹与历史记录。', { icon: 'ie' }) }
        ]);
      }
    });
    on(body, 'click', '.ie-fav', (e, el) => push(el.dataset.url));
    on(page, 'click', '[data-url]', (e, el) => push(el.dataset.url));
    renderFavbar(); renderPage();
  }
};

/* ===========================================================
   截图工具
   =========================================================== */
APPS.snipping = {
  title: '截图工具', ic: 'snipping', w: 900, h: 620, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('snipping', { mode: '矩形', delay: 0, copyAfter: true, addBorder: true, pen: false, marks: [] });
    function save() { saveAppData('snipping', st); }
    let shot = false;

    body.innerHTML =
      '<div class="snip-bar">' +
        '<button class="btn acc" data-a="new">' + mdl2('crop', 14) + '新建</button>' +
        '<span class="snip-sep"></span>' +
        '<select class="snip-mode" style="height:26px;border:1px solid #c9c9c9;background:#fff;font-size:12px;padding:0 4px">' +
          ['矩形', '窗口', '全屏', '自由格式'].map(m => '<option' + (st.mode === m ? ' selected' : '') + '>' + m + '</option>').join('') + '</select>' +
        '<select class="snip-delay" style="height:26px;border:1px solid #c9c9c9;background:#fff;font-size:12px;padding:0 4px">' +
          [0, 1, 3, 5].map(d => '<option value="' + d + '"' + (st.delay === d ? ' selected' : '') + '>延迟 ' + (d ? d + ' 秒' : '无') + '</option>').join('') + '</select>' +
        '<span class="snip-sep"></span>' +
        '<span class="snip-tool" data-a="copy" title="复制">' + mdl2('copy', 16, '#444') + '</span>' +
        '<span class="snip-tool" data-a="save" title="保存">' + mdl2('save', 16, '#444') + '</span>' +
        '<span class="snip-tool" data-a="pen" title="笔">' + mdl2('brush', 16, '#444') + '</span>' +
        '<span class="snip-tool" data-a="erase" title="橡皮">' + mdl2('cancel', 16, '#444') + '</span>' +
        '<span class="snip-sep"></span>' +
        '<span class="snip-tool" data-a="opts" title="选项">' + mdl2('settings', 16, '#444') + '</span>' +
        '<span class="spacer"></span>' +
        '<button class="btn ghost" data-a="cancel">取消</button>' +
      '</div>' +
      '<div class="snip-stage" style="position:relative"></div>' +
      '<div class="snip-status"><span class="sn-state">就绪</span></div>';
    const stage = q('.snip-stage', body);

    function emptyStage() {
      stage.innerHTML = '<div class="snip-empty">' + mdl2('crop', 42, '#e8e8e8') + '<div style="margin-top:10px">点击“新建”开始截图</div>' +
        '<div style="font-size:11.5px;opacity:.8;margin-top:4px">当前模式：' + esc(st.mode) + (st.delay ? ' · 延迟 ' + st.delay + ' 秒' : '') + '</div></div>';
    }
    function shotHtml() {
      const border = st.addBorder ? 'outline:1px solid #d0d0d0;' : '';
      return '<div class="snip-shot" style="position:relative;' + border + '">' +
        '<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%">' +
        '<defs><linearGradient id="snbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a4f8a"/><stop offset="1" stop-color="#1e8fd8"/></linearGradient></defs>' +
        '<rect width="800" height="480" fill="url(#snbg)"/>' +
        '<rect x="64" y="52" width="360" height="250" rx="4" fill="#ffffff" opacity=".95"/>' +
        '<rect x="64" y="52" width="360" height="26" rx="4" fill="#f0f0f0"/>' +
        '<rect x="440" y="120" width="300" height="200" rx="4" fill="#ffffff" opacity=".9"/>' +
        '<circle cx="700" cy="72" r="30" fill="#f5911e" opacity=".9"/>' +
        '<rect x="0" y="440" width="800" height="40" fill="#1b1b1b"/>' +
        '</svg>' +
        st.marks.map(m => '<span style="position:absolute;left:' + m.x + 'px;top:' + m.y + 'px;width:10px;height:10px;background:#e81123;border-radius:50%;transform:translate(-50%,-50%)"></span>').join('') +
        '</div>';
    }
    function paintShot() { if (shot) { stage.innerHTML = shotHtml(); } }
    function capture() {
      stage.innerHTML = shotHtml();
      shot = true;
      q('.sn-state', body).textContent = '已截取' + st.mode + '截图 · ' + nowStr();
      Shell.toast('截图工具', '已截取一张' + st.mode + '截图。', 'snipping');
      if (st.copyAfter) copyText('[截图 ' + nowStr() + ']');
    }
    function startCapture() {
      if (st.delay > 0) {
        let left = st.delay;
        q('.sn-state', body).textContent = '将在 ' + left + ' 秒后截图…';
        const iv = frameLoop(api, 1000, () => {
          left--;
          if (left <= 0) { clearInterval(iv); capture(); }
          else q('.sn-state', body).textContent = '将在 ' + left + ' 秒后截图…';
        });
      } else capture();
    }
    function showOptions() {
      stage.innerHTML = '<div style="background:#fff;border:1px solid #d0d0d0;padding:18px 20px;max-width:440px;color:#333;box-shadow:0 4px 20px rgba(0,0,0,.3)">' +
        '<div style="font-size:14px;font-weight:600;margin-bottom:12px">截图工具选项</div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:8px"><input type="checkbox" class="op-copy"' + (st.copyAfter ? ' checked' : '') + '> 截图后复制到剪贴板</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:12px"><input type="checkbox" class="op-border"' + (st.addBorder ? ' checked' : '') + '> 为截图添加边框</label>' +
        '<div style="text-align:right"><button class="btn acc" data-a="op-ok">确定</button></div></div>';
    }

    on(body, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'new') startCapture();
      else if (a === 'copy') { if (!shot) { Shell.toast('截图工具', '请先截取一张截图。', 'snipping'); return; } copyText('[截图 ' + nowStr() + ']'); Shell.toast('截图工具', '截图已复制到剪贴板。', 'copy'); }
      else if (a === 'save') {
        if (!shot) { Shell.toast('截图工具', '请先截取一张截图。', 'snipping'); return; }
        const folder = (FS_PICS.children || []).find(c => c.type === 'folder' && c.name === '屏幕截图') || FS_PICS;
        const f = addFileTo(folder, '截图 ' + nowStr().replace(/[\/:\s]/g, '-'), 'png', '[图像数据]', '740 KB');
        Shell.toast('截图工具', '已保存到“图片\\屏幕截图\\' + f.name + '”。', 'snipping');
      }
      else if (a === 'pen') { st.pen = !st.pen; save(); el.classList.toggle('on', st.pen); Shell.toast('截图工具', st.pen ? '画笔已开启，点击图片可标记。' : '画笔已关闭。', 'brush'); }
      else if (a === 'erase') { st.marks = []; save(); paintShot(); Shell.toast('截图工具', '已清除标记。', 'snipping'); }
      else if (a === 'opts') showOptions();
      else if (a === 'op-ok') {
        st.copyAfter = q('.op-copy', stage).checked; st.addBorder = q('.op-border', stage).checked; save();
        paintShot(); Shell.toast('截图工具', '选项已保存。', 'settings');
      }
      else if (a === 'cancel') {
        shot = false; st.marks = []; save(); shot = false; emptyStage(); q('.sn-state', body).textContent = '就绪';
      }
    });
    on(stage, 'click', (e) => {
      if (!st.pen || !shot) return;
      if (e.target.closest('.snip-shot') === null && !e.target.closest('svg')) return;
      const box = q('.snip-shot', stage); if (!box) return;
      const r = box.getBoundingClientRect();
      st.marks.push({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }); save(); paintShot();
    });
    on(body, 'change', '.snip-mode', (e, el) => { st.mode = el.value; save(); emptyStage(); });
    on(body, 'change', '.snip-delay', (e, el) => { st.delay = +el.value; save(); emptyStage(); });
    emptyStage();
  }
};

/* ===========================================================
   字符映射表
   =========================================================== */
const CM_SETS = {
  '基本拉丁字母': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  '标点与符号': '　！＂＃＄％＆＇（）＊＋，－．／：；＜＝＞？＠［＼］＾＿｀｛｜｝～',
  '常用汉字': '的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学么之都好看起发当没成只如事把还用第样道想作种开美总从无情己面最女但现前些所同日手又行意动方期它头经长儿回位分爱老因很给名法间斯知世什两次使身者被高已亲其进此话常与活正感',
  '希腊字母': 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω',
  '箭头与几何': '←↑→↓↔↕↖↗↘↙■□▲▼◆◇○●★☆✓✗☀☂☁☺☻♥♦♣♠'
};
APPS.charmap = {
  title: '字符映射表', ic: 'charmap', w: 900, h: 620, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('charmap', { font: 'Segoe UI', set: '常用汉字', seq: '' });
    function save() { saveAppData('charmap', st); }
    function codeOf(ch) { return 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'); }

    body.innerHTML =
      '<div class="cm-bar">' +
        '<span>字体：</span><select class="cm-font" style="height:24px;border:1px solid #c9c9c9;background:#fff;font-size:12px">' +
          ['Segoe UI', 'Arial', '宋体', '微软雅黑', 'Consolas', 'Segoe UI Symbol'].map(f => '<option' + (st.font === f ? ' selected' : '') + '>' + f + '</option>').join('') + '</select>' +
        '<span>字符集：</span><select class="cm-set" style="height:24px;border:1px solid #c9c9c9;background:#fff;font-size:12px">' +
          Object.keys(CM_SETS).map(s => '<option' + (st.set === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>' +
        '<span class="spacer"></span>' +
        '<button class="btn" data-a="select">选择</button>' +
        '<button class="btn" data-a="copy">复制</button>' +
        '<button class="btn" data-a="clear">清除</button>' +
      '</div>' +
      '<div class="cm-main"><div class="cm-grid"></div>' +
        '<div class="cm-side">' +
          '<div class="cm-field"><label>复制字符</label><div class="cm-out"></div></div>' +
          '<div class="cm-field"><label>字符代码</label><div class="cm-code">—</div></div>' +
          '<div class="cm-field"><label>当前字体</label><div style="font-size:12px" class="cm-fnow"></div></div>' +
          '<div style="font-size:11.5px;color:#6a737b;line-height:1.6" class="cm-hint">单击网格中的字符将其加入“复制字符”，可连续选择多个字符。</div>' +
        '</div>' +
      '</div>';
    const grid = q('.cm-grid', body);

    function paintGrid() {
      const chars = Array.from(CM_SETS[st.set] || '');
      grid.innerHTML = chars.map(c => '<div class="cm-cell" data-c="' + esc(c) + '" style="font-family:' + esc(st.font) + '">' + esc(c) + '</div>').join('');
    }
    function paintSide() {
      q('.cm-out', body).textContent = st.seq || '';
      q('.cm-out', body).style.fontFamily = st.font;
      q('.cm-fnow', body).textContent = st.font;
      const last = st.seq ? Array.from(st.seq)[Array.from(st.seq).length - 1] : '';
      q('.cm-code', body).textContent = last ? codeOf(last) : '—';
      qa('.cm-cell', grid).forEach(c => c.classList.toggle('on', c.dataset.c === last));
    }
    on(grid, 'click', '.cm-cell', (e, el) => { st.seq += el.dataset.c; save(); paintSide(); });
    on(body, 'change', '.cm-font', (e, el) => { st.font = el.value; save(); paintGrid(); paintSide(); });
    on(body, 'change', '.cm-set', (e, el) => { st.set = el.value; save(); paintGrid(); paintSide(); });
    on(body, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'clear') { st.seq = ''; save(); paintSide(); }
      else if (a === 'copy') { if (!st.seq) { Shell.toast('字符映射表', '“复制字符”为空。', 'charmap'); return; } copyText(st.seq); Shell.toast('字符映射表', '已复制 ' + Array.from(st.seq).length + ' 个字符。', 'paste'); }
      else if (a === 'select') {
        const out = q('.cm-out', body);
        const r = document.createRange(); r.selectNodeContents(out);
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        Shell.toast('字符映射表', '已选择“复制字符”中的文本。', 'charmap');
      }
    });
    paintGrid(); paintSide();
  }
};

/* ===========================================================
   设备管理器
   =========================================================== */
const HW_DM = window.HW || {
  cpu: 'Intel(R) Core(TM) i5-10400 CPU @ 2.90GHz', gpu: 'Intel(R) UHD Graphics 630',
  diskDev: 'Samsung SSD 980 512GB', nicDev: 'Realtek PCIe GbE Family Controller'
};
const DM_TREE = [
  { g: '显示适配器', i: 'devices-3', items: [HW_DM.gpu] },
  { g: '网络适配器', i: 'network-tower', items: [HW_DM.nicDev, 'Intel(R) Dual Band Wireless-AC 8265'] },
  { g: '声音、视频和游戏控制器', i: 'volume-2', items: ['Realtek High Definition Audio', 'Intel(R) 显示器音频'] },
  { g: '磁盘驱动器', i: 'hard-drive', items: [HW_DM.diskDev] },
  { g: '键盘', i: 'keyboard-classic', items: ['标准 PS/2 键盘'] },
  { g: '鼠标和其他指针设备', i: 'move', items: ['HID-compliant mouse'] },
  { g: '通用串行总线控制器', i: 'devices-2', items: ['Intel(R) USB 3.0 可扩展主机控制器', 'USB 复合设备'] },
  { g: '处理器', i: 'code', items: [HW_DM.cpu] }
];
APPS.devmgr = {
  title: '设备管理器', ic: 'devmgr', w: 1000, h: 660, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('devmgr', { disabled: {}, open: null, root: true });
    st.disabled = st.disabled || {}; st.open = st.open || {}; if (st.root === undefined) st.root = true;
    /* 真实 Win10 设备管理器默认按类型展开全部类别；仅首次初始化时自动展开 */
    if (!st.openInit) { DM_TREE.forEach(c => st.open[c.g] = true); st.openInit = true; }
    function save() { saveAppData('devmgr', st); }
    let sel = null;
    let PC = HW_DM.name || 'DESKTOP-REPLICA10';
    try { const sd = loadAppData('settings', null); if (sd && sd.deviceName) PC = sd.deviceName; } catch (e) {}
    const totalDev = DM_TREE.reduce((a, c) => a + c.items.length, 0);
    function devKey(g, n) { return g + '::' + n; }
    function catIcon(g) { const c = DM_TREE.find(x => x.g === g); return c ? c.i : 'devices-2'; }

    /* 真实 Win10 设备管理器：菜单栏 + 工具栏 + 树(计算机根节点) + 详情窗格 + 状态栏 */
    body.innerHTML = menuBar(['文件', '操作', '查看', '帮助']) +
      '<div class="dm-toolbar">' +
        '<button class="dmtb" data-tb="scan" title="扫描检测硬件改动">' + mdl2('refresh', 17, '#333') + '</button>' +
        '<button class="dmtb" data-tb="view" title="查看">' + mdl2('list', 17, '#333') + '</button>' +
        '<button class="dmtb" data-tb="help" title="帮助">' + mdl2('help', 17, '#333') + '</button>' +
      '</div>' +
      '<div class="dm-body">' +
        '<div class="dm-tree"></div>' +
        '<div class="dm-right"></div>' +
      '</div>' +
      statusBar('<span class="dm-status">就绪</span>', totalDev + ' 个设备');
    const tree = q('.dm-tree', body), right = q('.dm-right', body);

    function paintTree() {
      const rootOpen = st.root;
      let html = '<div class="dm-root" data-roottoggle="1">' +
        mdl2(rootOpen ? 'chevron-down' : 'chevron-right', 11, '#5f6368') +
        mdl2('desktop-tower', 16, '#0078d7') + '<b>' + esc(PC) + '</b></div>';
      if (rootOpen) html += DM_TREE.map(cat => {
        const open = st.open[cat.g];
        return '<div class="dm-grp">' +
          '<div class="dm-cat" data-toggle="' + esc(cat.g) + '">' +
          mdl2(open ? 'chevron-down' : 'chevron-right', 11, '#5f6368') + mdl2(cat.i, 16, '#0078d7') + '<span>' + esc(cat.g) + '</span></div>' +
          (open ? cat.items.map(n => {
            const dis = st.disabled[devKey(cat.g, n)];
            return '<div class="dm-dev' + (sel === devKey(cat.g, n) ? ' sel' : '') + '" data-g="' + esc(cat.g) + '" data-n="' + esc(n) + '">' +
              (dis ? mdl2('warning', 13, '#e0a800') : mdl2(cat.i, 14, '#5f6368')) + '<span>' + esc(n) + '</span></div>';
          }).join('') : '') + '</div>';
      }).join('');
      tree.innerHTML = html;
    }

    function devInfo(g, n) {
      const dis = st.disabled[devKey(g, n)];
      return {
        dis, g, n,
        maker: /Intel/i.test(n) ? 'Intel Corporation' : (/Realtek/i.test(n) ? 'Realtek' : (/Samsung/i.test(n) ? 'Samsung Electronics' : '（标准系统设备）')),
        loc: 'PCI 总线 ' + (1 + g.length % 6) + '，设备 ' + (g.length % 9),
        ver: '10.0.' + (19000 + n.length * 37) + '.1',
        date: '2026/09/30',
        status: dis ? '此设备已被禁用（代码 22）。' : '此设备工作正常。'
      };
    }
    function paintRight() {
      if (!sel) {
        right.innerHTML = '<div class="dm-empty">' + mdl2('devices-2', 40, '#c8cdd2') +
          '<div>选择左侧的设备以查看其属性。</div></div>';
        q('.dm-status', body).textContent = '就绪'; return;
      }
      const parts = sel.split('::'), g = parts[0], n = parts[1], d = devInfo(g, n);
      right.innerHTML = '<div class="dm-detail">' +
        '<div class="dm-detail-h">' + mdl2(catIcon(g), 26, '#0078d7') +
          '<div><div class="dn">' + esc(n) + '</div><div class="dc">' + esc(g) + '</div></div>' +
          '<span class="lv' + (d.dis ? ' warn' : ' ok') + '">' + (d.dis ? '已禁用' : '正在运行') + '</span></div>' +
        '<div class="dm-detail-sec"><div class="ds-t">属性</div>' +
          '<div class="dev-row"><span>制造商</span><div>' + esc(d.maker) + '</div></div>' +
          '<div class="dev-row"><span>位置</span><div>' + esc(d.loc) + '</div></div>' +
          '<div class="dev-row"><span>状态</span><div>' + esc(d.status) + '</div></div></div>' +
        '<div class="dm-detail-btns"><button class="btn" data-act="props">属性</button>' +
          '<button class="btn ghost" data-act="driver">更新驱动程序</button>' +
          '<button class="btn ghost ' + (d.dis ? 'acc' : '') + '" data-act="toggle">' + (d.dis ? '启用设备' : '禁用设备') + '</button></div>' +
        '</div>';
      q('.dm-status', body).textContent = '已选择：' + n;
    }

    /* 多标签属性对话框（参考真实 Win10 设备属性） */
    function openProps() {
      if (!sel) return;
      const parts = sel.split('::'), g = parts[0], n = parts[1], d = devInfo(g, n);
      const TABS = ['常规', '驱动程序', '详细信息', '事件', '兼容性'];
      const dim = h('<div class="dm-modal-dim"><div class="dm-modal">' +
        '<div class="dm-modal-h">' + mdl2(catIcon(g), 18, '#0078d7') + '<span>' + esc(n) + ' 属性</span>' +
        '<button class="dm-x" title="关闭">' + mdl2('chrome-close', 14, '#666') + '</button></div>' +
        '<div class="dm-modal-tabs">' + TABS.map((t, i) => '<span class="' + (i === 0 ? 'on' : '') + '" data-pt="' + i + '">' + t + '</span>').join('') + '</div>' +
        '<div class="dm-modal-b"></div>' +
        '<div class="dm-modal-f"><button class="btn acc" data-pclose>确定</button>' +
        '<button class="btn" data-pclose>取消</button>' +
        '<button class="btn" data-act="apply">应用</button></div>' +
        '</div></div>');
      body.appendChild(dim);
      const pbody = q('.dm-modal-b', dim);
      function paintPT(i) {
        qa('.dm-modal-tabs span', dim).forEach(x => x.classList.toggle('on', +x.dataset.pt === i));
        if (i === 0) {
          pbody.innerHTML = '<div class="pt-gen">' +
            '<div class="pt-gen-top">' + mdl2(catIcon(g), 40, '#0078d7') + '<div><b>' + esc(n) + '</b><div class="muted">' + esc(g) + '</div></div></div>' +
            '<div class="pt-tbl">' +
              '<div><span>制造商</span><div>' + esc(d.maker) + '</div></div>' +
              '<div><span>位置</span><div>' + esc(d.loc) + '</div></div>' +
              '<div><span>状态</span><div>' + esc(d.status) + '</div></div>' +
            '</div></div>';
        } else if (i === 1) {
          pbody.innerHTML = '<div class="pt-sec-t">驱动程序</div>' +
            '<div class="pt-tbl"><div><span>驱动程序版本</span><div>' + d.ver + '</div></div>' +
            '<div><span>驱动程序日期</span><div>' + d.date + '</div></div>' +
            '<div><span>驱动程序提供程序</span><div>' + esc(d.maker) + '</div></div>' +
            '<div><span>驱动程序类</span><div>' + esc(g) + '</div></div></div>' +
            '<div class="pt-btns"><button class="btn" data-act="driver">更新驱动程序</button>' +
            '<button class="btn ghost" data-act="rollback">回退驱动程序</button></div>';
        } else if (i === 2) {
          const props = [['设备实例路径', 'PCI\\VEN_8086&DEV_' + (1000 + n.length) + '\\' + (d.loc.replace(/\D/g, '').slice(0, 6))],
            ['硬件 ID', 'PCI\\VEN_8086&DEV_' + (1000 + n.length)], ['兼容 ID', 'PCI\\VEN_8086&DEV_' + (1000 + n.length)],
            ['位置信息', d.loc], ['服务', devKey(g, n).length % 2 ? 'pci' : 'usbxhci']];
          pbody.innerHTML = '<div class="pt-sec-t">属性</div><div class="pt-sel"><span>属性(P):</span><select>' +
            props.map(p => '<option>' + p[0] + '</option>').join('') + '</select></div>' +
            '<div class="pt-val">' + props[0][1] + '</div><div class="muted" style="font-size:11px;margin-top:8px">值(V)</div>';
        } else if (i === 3) {
          pbody.innerHTML = '<div class="pt-sec-t">事件</div><div class="pt-tbl">' +
            '<div><span>设备</span><div>' + esc(n) + '</div></div>' +
            '<div><span>最近事件</span><div>设备已安装（2026/09/30 10:12）</div></div>' +
            '<div><span>事件 ID</span><div>20001</div></div></div>';
        } else {
          pbody.innerHTML = '<div class="pt-sec-t">兼容性</div><div class="muted" style="font-size:12px;line-height:1.9">' +
            '兼容模式：不对此设备使用兼容模式<br>更改设置仅影响当前设备。<br><br>此设备为复刻环境中的模拟设备，无需兼容模式设置。</div>';
        }
      }
      paintPT(0);
      on(q('.dm-modal-tabs', dim), 'click', '[data-pt]', (e, el) => paintPT(+el.dataset.pt));
      on(dim, 'click', '[data-pclose], .dm-x', () => dim.remove());
      on(dim, 'click', '[data-act]', (e, el) => {
        const a = el.dataset.act;
        if (a === 'driver') { el.disabled = true; el.textContent = '正在搜索…'; frameOnce(api, 800, () => { el.disabled = false; el.textContent = '更新驱动程序'; Shell.toast('设备管理器', '已安装最新的驱动程序。', 'devmgr'); }); }
        else if (a === 'rollback') Shell.toast('设备管理器', '没有可用于回退的驱动程序。', 'devmgr');
        else if (a === 'apply') Shell.toast('设备管理器', '设置已应用。', 'devmgr');
      });
      dim.addEventListener('mousedown', e => { if (e.target === dim) dim.remove(); });
      const f = q('.dm-x', dim); if (f) f.focus();
    }

    on(tree, 'click', '[data-roottoggle]', () => { st.root = !st.root; save(); paintTree(); });
    on(tree, 'click', '[data-toggle]', (e, el) => { const g = el.dataset.toggle; st.open[g] = !st.open[g]; save(); paintTree(); });
    on(tree, 'click', '.dm-dev', (e, el) => { sel = devKey(el.dataset.g, el.dataset.n); paintTree(); paintRight(); });
    on(tree, 'dblclick', '.dm-dev', (e, el) => { sel = devKey(el.dataset.g, el.dataset.n); paintTree(); paintRight(); openProps(); });
    on(right, 'click', '[data-act]', (e, el) => {
      const a = el.dataset.act;
      if (!sel) return;
      if (a === 'props') openProps();
      else if (a === 'toggle') {
        st.disabled[sel] = !st.disabled[sel]; save(); paintTree(); paintRight();
        Shell.toast('设备管理器', (st.disabled[sel] ? '已禁用：' : '已启用：') + sel.split('::')[1], 'devmgr');
      } else if (a === 'driver') {
        const box = el;
        box.disabled = true; box.textContent = '正在搜索…';
        frameOnce(api, 900, () => { box.disabled = false; box.textContent = '更新驱动程序'; Shell.dialog('更新驱动程序', '已安装最新的驱动程序。\n\n设备：' + sel.split('::')[1] + '\n驱动日期：2026/09/30', { icon: 'devmgr' }); });
      }
    });
    on(body, 'click', '.dmtb', (e, el) => {
      const a = el.dataset.tb;
      if (a === 'scan') { q('.dm-status', body).textContent = '正在扫描硬件改动…'; frameOnce(api, 900, () => { q('.dm-status', body).textContent = '扫描完成，未发现硬件更改。'; }); }
      else if (a === 'view') { const r = el.getBoundingClientRect(); Shell.menu(r.left, r.bottom + 2, [
        { label: '按类型列出设备', icon: 'list', act: () => { st.open = {}; DM_TREE.forEach(c => st.open[c.g] = true); save(); paintTree(); } },
        { label: '折叠全部', icon: 'chevron-up', act: () => { st.open = {}; save(); paintTree(); } }]); }
      else if (a === 'help') Shell.launch('gethelp');
    });
    on(body, 'click', '.np-menu > span', (e, el) => {
      const t = el.textContent.trim();
      if (t === '操作') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.bottom + 2, [
          { label: sel ? '属性' : '属性（请先选择设备）', icon: 'info', act: () => openProps() },
          { label: '扫描硬件改动', icon: 'refresh', act: () => { q('.dm-status', body).textContent = '正在扫描硬件改动…'; frameOnce(api, 900, () => { q('.dm-status', body).textContent = '扫描完成。'; }); } },
          { label: '添加过时硬件', icon: 'add', act: () => Shell.toast('设备管理器', '添加过时硬件向导已打开。', 'devmgr') },
          { sep: true },
          { label: sel && st.disabled[sel] ? '启用设备' : '禁用设备', icon: 'power-button', act: () => { if (sel) { st.disabled[sel] = !st.disabled[sel]; save(); paintTree(); paintRight(); } } }
        ]);
      } else if (t === '查看') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.bottom + 2, [
          { label: '按类型列出设备', icon: 'list', act: () => { st.open = {}; DM_TREE.forEach(c => st.open[c.g] = true); save(); paintTree(); } },
          { label: '折叠全部', icon: 'chevron-up', act: () => { st.open = {}; save(); paintTree(); } }
        ]);
      } else if (t === '文件') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.bottom + 2, [{ label: '退出', icon: 'power-button', act: () => api.close() }]);
      } else if (t === '帮助') Shell.launch('gethelp');
    });
    st.open['显示适配器'] = st.open['显示适配器'] || true;
    paintTree(); paintRight();
  }
};

/* ===========================================================
   注册表编辑器
   =========================================================== */
function regDef() {
  return { name: '计算机', children: [
    { name: 'HKEY_CLASSES_ROOT', children: [ { name: '.txt', values: [{ n: '(默认)', t: 'REG_SZ', d: 'txtfile' }] }, { name: 'txtfile', children: [ { name: 'shell', children: [ { name: 'open', values: [{ n: '(默认)', t: 'REG_SZ', d: 'notepad.exe %1' }] } ] } ] } ] },
    { name: 'HKEY_CURRENT_USER', children: [
      { name: 'Control Panel', children: [ { name: 'Desktop', values: [{ n: 'Wallpaper', t: 'REG_SZ', d: 'C:\\Windows\\Web\\Wallpaper\\Windows\\img0.jpg' }, { n: 'WallpaperStyle', t: 'REG_SZ', d: '10' }] } ] },
      { name: 'Software', children: [ { name: 'Microsoft', children: [ { name: 'Windows', children: [ { name: 'CurrentVersion', values: [{ n: 'CurrentBuild', t: 'REG_SZ', d: '19045' }] } ] } ] } ] }
    ] },
    { name: 'HKEY_LOCAL_MACHINE', children: [
      { name: 'SOFTWARE', children: [ { name: 'Microsoft', values: [{ n: '(默认)', t: 'REG_SZ', d: '(数值未设置)' }] } ] },
      { name: 'SYSTEM', children: [ { name: 'CurrentControlSet', children: [ { name: 'Services', values: [{ n: 'Start', t: 'REG_DWORD', d: '0x00000003' }] } ] } ] }
    ] },
    { name: 'HKEY_USERS', children: [] },
    { name: 'HKEY_CURRENT_CONFIG', values: [{ n: '(默认)', t: 'REG_SZ', d: '(数值未设置)' }] }
  ] };
}
APPS.regedit = {
  title: '注册表编辑器', ic: 'regedit', w: 1000, h: 640, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let tree = loadAppData('regedit', null) || regDef();
    function save() { saveAppData('regedit', tree); }
    let selNode = tree, selType = '';

    body.innerHTML = menuBar(['文件', '编辑', '查看', '收藏夹', '帮助']) +
      '<div class="rg-body">' +
        '<div class="rg-tree"></div>' +
        '<div class="rg-vals"></div>' +
      '</div>' +
      statusBar('<span class="rg-status">就绪</span><span class="spacer"></span>', '注册表编辑器');
    const treeBox = q('.rg-tree', body), vals = q('.rg-vals', body);

    function nodePath(node) {
      const p = []; let cur = node;
      while (cur) { p.unshift(cur.name); cur = cur.parent; }
      return p.join('\\');
    }
    function markParents(node, parent) { node.parent = parent; (node.children || []).forEach(c => markParents(c, node)); if (node.children) node.open = node.open || false; }
    function paintTree() {
      markParents(tree, null); tree.open = true;
      const rows = [];
      (function walk(node, depth) {
        rows.push('<div class="rg-key" data-uid="' + (node.__uid || (node.__uid = 'k' + Math.random().toString(36).slice(2, 8))) + '" style="display:flex;align-items:center;gap:5px;padding:4px 8px 4px ' + (10 + depth * 15) + 'px;cursor:pointer;font-size:12.5px' + (node === selNode ? ';background:#cce8ff' : '') + '">' +
          (node.children && node.children.length ? '<span data-exp="' + node.__uid + '" style="display:flex">' + mdl2(node.open ? 'chevron-down' : 'chevron-right', 10, '#5f6368') + '</span>' : '<span style="width:10px;display:inline-block"></span>') +
          mdl2('folder-list', 14, '#0078d7') + esc(node.name) + '</div>');
        if (node.open && node.children) node.children.forEach(c => walk(c, depth + 1));
      })(tree, 0);
      treeBox.innerHTML = rows.join('') || '';
    }
    function findUid(node, uid) { if (node.__uid === uid) return node; for (const c of (node.children || [])) { const r = findUid(c, uid); if (r) return r; } return null; }
    function paintVals() {
      const vs = selNode.values || [];
      vals.innerHTML = '<div class="rg-head"><div style="flex:1">名称</div><div style="width:120px">类型</div><div style="flex:2">数据</div></div>' +
        vs.map((v, i) => '<div class="rg-row" data-v="' + i + '"><div style="flex:1">' + mdl2('text-box', 13, '#0078d7') + esc(v.n) + '</div>' +
          '<div style="width:120px">' + esc(v.t) + '</div><div style="flex:2">' + esc(String(v.d).slice(0, 80)) + '</div></div>').join('') +
        (!vs.length ? '<div style="padding:20px;color:#8a9099;font-size:12px">（此键没有值）</div>' : '');
      q('.rg-status', body).textContent = nodePath(selNode) + ' · ' + vs.length + ' 个值';
    }
    on(treeBox, 'click', '[data-exp]', (e, el) => { e.stopPropagation(); const nd = findUid(tree, el.dataset.exp); if (nd) { nd.open = !nd.open; paintTree(); } });
    on(treeBox, 'click', '.rg-key', (e, el) => { if (e.target.closest('[data-exp]')) return; const nd = findUid(tree, el.dataset.uid); if (nd) { selNode = nd; paintTree(); paintVals(); } });
    on(vals, 'click', '.rg-row', (e, el) => { qa('.rg-row', vals).forEach((r, i) => r.classList.toggle('on', r === el)); selType = +el.dataset.v; });
    on(vals, 'dblclick', '.rg-row', (e, el) => { const v = (selNode.values || [])[+el.dataset.v]; if (!v) return; const nv = prompt('编辑 ' + v.t, v.d); if (nv != null) { v.d = nv; save(); paintVals(); Shell.toast('注册表编辑器', '已修改值“' + v.n + '”。', 'regedit'); } });
    on(vals, 'contextmenu', '.rg-row', (e, el) => {
      e.preventDefault(); e.stopPropagation();
      const idx = +el.dataset.v; const v = (selNode.values || [])[idx]; if (!v) return;
      Shell.menu(e.clientX, e.clientY, [
        { label: '修改', icon: 'edit', act: () => { const nv = prompt('编辑 ' + v.t, v.d); if (nv != null) { v.d = nv; save(); paintVals(); } } },
        { label: '重命名', icon: 'rename', act: () => { const nn = prompt('重命名值', v.n); if (nn && nn.trim()) { v.n = nn.trim(); save(); paintVals(); } } },
        { sep: true },
        { label: '删除', icon: 'delete', act: () => { selNode.values.splice(idx, 1); save(); paintVals(); Shell.toast('注册表编辑器', '已删除该值。', 'regedit'); } }
      ]);
    });
    on(treeBox, 'contextmenu', '.rg-key', (e, el) => {
      e.preventDefault(); e.stopPropagation();
      const nd = findUid(tree, el.dataset.uid); if (!nd) return;
      Shell.menu(e.clientX, e.clientY, [
        { label: '新建字符串值', icon: 'add', act: () => { (nd.values = nd.values || []).push({ n: '新值 #' + ((nd.values || []).length + 1), t: 'REG_SZ', d: '' }); save(); selNode = nd; paintVals(); } },
        { label: '新建 DWORD 值', icon: 'add', act: () => { (nd.values = nd.values || []).push({ n: '新值 #' + ((nd.values || []).length + 1), t: 'REG_DWORD', d: '0x00000001' }); save(); selNode = nd; paintVals(); } },
        { sep: true },
        { label: '重命名', icon: 'rename', act: () => { const nn = prompt('重命名键', nd.name); if (nn && nn.trim()) { nd.name = nn.trim(); save(); paintTree(); paintVals(); } } }
      ]);
    });
    on(body, 'click', '.np-menu > span', (e, el) => {
      const t = el.textContent.trim(); const r = el.getBoundingClientRect();
      if (t === '编辑') Shell.menu(r.left, r.bottom + 2, [
        { label: '新建字符串值', icon: 'add', act: () => { (selNode.values = selNode.values || []).push({ n: '新值 #' + ((selNode.values || []).length + 1), t: 'REG_SZ', d: '' }); save(); paintVals(); } },
        { label: '删除', icon: 'delete', act: () => { if (selNode.values && selNode.values.length) { selNode.values.pop(); save(); paintVals(); } } }
      ]);
      else if (t === '查看') Shell.menu(r.left, r.bottom + 2, [{ label: '刷新', icon: 'refresh', act: () => { paintTree(); paintVals(); } }]);
      else if (t === '文件') Shell.menu(r.left, r.bottom + 2, [
        { label: '导出…', icon: 'save-as', act: () => { const f = addFileTo(FS_DOCS, '注册表导出', 'reg', JSON.stringify(tree, null, 2), '2 KB'); Shell.toast('注册表编辑器', '已导出到“文档\\' + f.name + '”。', 'regedit'); } },
        { label: '退出', icon: 'power-button', act: () => api.close() }
      ]);
      else if (t === '帮助') Shell.launch('gethelp');
    });
    paintTree(); paintVals();
  }
};

/* ===========================================================
   事件查看器
   =========================================================== */
function evDef() {
  const mk = (l, s, id, d, t) => ({ l: l, s: s, id: id, d: d, t: t || '2026/10/17 09:12:00' });
  return [
    { name: 'Windows 日志', children: [
      { name: '应用程序', open: true, events: [
        mk('信息', 'Application Error', '1000', '应用程序发生了一个错误。'),
        mk('错误', 'Microsoft-Windows-Search', '1005', 'Windows 搜索服务遇到错误。'),
        mk('信息', 'Outlook', '0', 'Outlook 已成功启动。') ] },
      { name: '安全性', events: [ mk('信息', 'Microsoft-Windows-Security-Auditing', '4624', '已成功登录帐户。'), mk('信息', 'Microsoft-Windows-Security-Auditing', '4634', '已注销帐户。') ] },
      { name: '系统', open: true, events: [
        mk('信息', 'Service Control Manager', '7036', '服务已进入运行状态。'),
        mk('警告', 'Disk', '153', '磁盘的 IO 操作已被重试。'),
        mk('错误', 'Kernel-Power', '41', '系统已从异常关机中恢复。') ] },
      { name: '已转发的事件', events: [] }
    ] }
  ];
}
const EV_LEVELS = { '信息': '#0078d7', '警告': '#e0a800', '错误': '#c0392b' };
APPS.eventviewer = {
  title: '事件查看器', ic: 'eventviewer', w: 1040, h: 660, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('eventviewer', { filter: '全部' });
    function save() { saveAppData('eventviewer', st); }
    let logs = evDef();
    let selLog = logs[0].children[1]; let selEv = null;

    body.innerHTML = menuBar(['文件', '操作', '查看', '帮助']) +
      '<div class="ev-body">' +
        '<div class="ev-tree"></div>' +
        '<div class="ev-mid">' +
          '<div class="ev-head"><div style="width:70px">级别</div><div style="width:150px">日期和时间</div><div style="width:120px">来源</div><div style="width:60px">事件 ID</div><div style="flex:1">任务类别</div></div>' +
          '<div class="ev-list"></div>' +
        '</div>' +
        '<div class="ev-detail"></div>' +
      '</div>' +
      statusBar('<span class="ev-status">就绪</span><span class="spacer"></span>', '事件查看器');
    const treeBox = q('.ev-tree', body), list = q('.ev-list', body), detail = q('.ev-detail', body);

    function paintTree() {
      let html = '';
      logs.forEach(l => {
        html += '<div class="ev-grp" style="display:flex;align-items:center;gap:5px;padding:4px 8px;font-size:12.5px">' + mdl2('folder-list', 14, '#0078d7') + '<b>' + esc(l.name) + '</b></div>';
        l.children.forEach(c => {
          html += '<div class="ev-log" data-log="' + esc(c.name) + '" style="display:flex;align-items:center;gap:5px;padding:4px 8px 4px 22px;cursor:pointer;font-size:12.5px' + (c === selLog ? ';background:#cce8ff' : '') + '">' +
            mdl2('list', 13, '#5f6368') + esc(c.name) + '<span class="spacer" style="flex:1"></span><span style="font-size:11px;color:#8a9099">' + c.events.length + '</span></div>';
        });
      });
      treeBox.innerHTML = html;
    }
    function eventsOf() { return (selLog.events || []).filter(e => st.filter === '全部' || e.l === st.filter); }
    function paintList() {
      const evs = eventsOf();
      list.innerHTML = evs.map((e, i) => '<div class="ev-row' + (selEv === e ? ' on' : '') + '" data-i="' + i + '"><div style="width:70px"><span class="lv" style="background:' + EV_LEVELS[e.l] + '">' + e.l + '</span></div>' +
        '<div style="width:150px">' + e.t + '</div><div style="width:120px">' + esc(e.s) + '</div><div style="width:60px">' + e.id + '</div><div style="flex:1">' + esc(e.d) + '</div></div>').join('') ||
        '<div style="padding:20px;color:#8a9099;font-size:12px">该日志没有符合条件的事件。</div>';
      q('.ev-status', body).textContent = selLog.name + ' · ' + evs.length + ' 个事件 · 筛选：' + st.filter;
    }
    function paintDetail() {
      if (!selEv) { detail.innerHTML = '<div style="padding:20px;color:#6a737b;font-size:12px">选择一个事件以查看详细信息。</div>'; return; }
      const e = selEv;
      detail.innerHTML = cpHead('事件属性', '常规') +
        '<div style="display:grid;gap:6px;font-size:12px">' +
        [['级别', e.l], ['来源', e.s], ['事件 ID', e.id], ['记录时间', e.t], ['任务类别', '无'], ['描述', e.d]].map(r =>
          '<div style="display:flex;gap:8px"><b style="width:66px;color:#5f6368">' + r[0] + '</b><span>' + esc(String(r[1])) + '</span></div>').join('') + '</div>' +
        '<div style="margin-top:16px;display:flex;gap:8px"><button class="btn" data-d="copy">复制</button><button class="btn ghost" data-d="close">关闭</button></div>';
    }
    on(treeBox, 'click', '.ev-log', (e, el) => { selLog = selLog; logs.forEach(l => l.children.forEach(c => { if (c.name === el.dataset.log) selLog = c; })); selEv = null; paintTree(); paintList(); paintDetail(); });
    on(list, 'click', '.ev-row', (e, el) => { const evs = eventsOf(); selEv = evs[+el.dataset.i]; paintList(); paintDetail(); });
    on(detail, 'click', '[data-d]', (e, el) => {
      if (el.dataset.d === 'copy') { copyText('事件 ID ' + selEv.id + ' · ' + selEv.s + '\n' + selEv.d); Shell.toast('事件查看器', '事件详细信息已复制。', 'copy'); }
      else { selEv = null; paintList(); paintDetail(); }
    });
    on(body, 'click', '.np-menu > span', (e, el) => {
      const t = el.textContent.trim(); const r = el.getBoundingClientRect();
      if (t === '操作') Shell.menu(r.left, r.bottom + 2, [
        { label: '刷新', icon: 'refresh', act: () => { selLog.events.unshift({ l: '信息', s: 'Microsoft-Windows-EventLog', id: String(1100 + Math.floor(Math.random() * 90)), d: '日志已刷新，记录了一条新事件。', t: nowStr() + ':00' }); paintList(); Shell.toast('事件查看器', '已刷新日志。', 'refresh'); } },
        { label: '清除日志…', icon: 'delete', act: () => Shell.dialog('清除日志', '清除“' + selLog.name + '”中的所有事件？', { icon: 'eventviewer', buttons: [{ label: '清除', act: () => { selLog.events = []; selEv = null; paintList(); paintDetail(); Shell.toast('事件查看器', '日志已清除。', 'eventviewer'); } }, { label: '取消' }] }) },
        { sep: true },
        { label: '筛选当前日志…', icon: 'filter', act: () => { const nf = prompt('按级别筛选（信息 / 警告 / 错误 / 全部）', st.filter); if (nf && ['信息', '警告', '错误', '全部'].indexOf(nf) >= 0) { st.filter = nf; save(); paintList(); } } }
      ]);
      else if (t === '查看') Shell.menu(r.left, r.bottom + 2, ['全部', '信息', '警告', '错误'].map(l => ({ label: l, icon: 'filter', act: () => { st.filter = l; save(); paintList(); } })));
      else if (t === '文件') Shell.menu(r.left, r.bottom + 2, [{ label: '退出', icon: 'power-button', act: () => api.close() }]);
      else if (t === '帮助') Shell.launch('gethelp');
    });
    paintTree(); paintList(); paintDetail();
  }
};

/* ===========================================================
   磁盘碎片整理
   =========================================================== */
APPS.defrag = {
  title: '磁盘碎片整理', ic: 'defrag', w: 900, h: 620, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('defrag', null);
    if (!st) st = { drives: [{ n: 'C: 系统盘', media: '固态硬盘 (SSD)', size: '500 GB', free: '128 GB', pct: 12 }, { n: 'D: 数据盘', media: '机械硬盘 (HDD)', size: '1 TB', free: '540 GB', pct: 3 }], schedule: { on: true, freq: '每周' }, lastRun: '2026/10/12 08:00' };
    function save() { saveAppData('defrag', st); }
    let busy = false;

    body.innerHTML = '<div class="df-body">' +
      '<div class="df-sum">' + mdl2('defrag', 40, '#0078d7') +
        '<div><div style="font-size:18px;font-weight:600">驱动器碎片整理和优化</div>' +
        '<div style="font-size:12px;color:#6a737b;margin-top:3px">上次优化：' + st.lastRun + '</div></div></div>' +
      '<div class="df-list"></div>' +
      '<div class="df-foot">' +
        '<button class="btn acc" data-a="optimize">优化</button>' +
        '<button class="btn" data-a="analyze">分析</button>' +
        '<span class="spacer" style="flex:1"></span>' +
        '<button class="btn" data-a="schedule">' + mdl2('clock', 14) + '优化计划</button>' +
        '<button class="btn" data-a="change">更改设置</button>' +
      '</div>' +
      '<div class="df-prog" style="margin-top:14px;font-size:12.5px;color:#5f6368"></div></div>';
    const list = q('.df-list', body);

    function paintList() {
      list.innerHTML = st.drives.map((d, i) =>
        '<div class="df-row" data-i="' + i + '"><span style="width:34px;height:34px;display:flex;align-items:center;justify-content:center">' + mdl2('hard-drive', 26, '#5f6368') + '</span>' +
        '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(d.n) + '</div>' +
        '<div style="font-size:11.5px;color:#6a737b">' + esc(d.media) + ' · ' + esc(d.free) + ' 可用，共 ' + esc(d.size) + '</div>' +
        '<div class="df-bar"><i style="width:' + d.pct + '%;background:' + (d.pct > 10 ? '#e0a800' : '#107c10') + '"></i></div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:4px">碎片率：' + d.pct + '%</div></div>' +
        '<div class="df-state" data-state="' + i + '">' + (d.pct > 10 ? '需要优化' : '就绪') + '</div></div>').join('');
    }
    function runOne(i, mode, done) {
      const d = st.drives[i]; const box = q('[data-state="' + i + '"]', body);
      const pb = q('.df-prog', body);
      const start = d.pct;
      pb.innerHTML = '<div>' + mode + ' “' + esc(d.n) + '”… <b class="pp">0%</b></div><div class="df-bar" style="width:100%"><i style="width:0;background:#0078d7"></i></div>';
      runProgress(api, 5, 110, p => { q('.pp', pb).textContent = p + '%'; q('.df-bar i', pb).style.width = p + '%'; box.textContent = p + '%'; }, () => {
        if (mode === '优化') { st.drives[i].pct = Math.max(0, Math.round(start * 0.15)); }
        st.lastRun = nowStr(); save();
        box.textContent = st.drives[i].pct > 10 ? '需要优化' : '就绪';
        paintList();
        pb.innerHTML = '<div style="color:#107c10">“' + esc(d.n) + '”' + mode + '完成，碎片率降为 ' + st.drives[i].pct + '%。</div>';
        if (done) done();
      });
    }
    function selected() {
      const on = qa('.df-row', list).findIndex(r => r.classList.contains('sel'));
      return on >= 0 ? on : 0;
    }
    on(list, 'click', '.df-row', (e, el) => { qa('.df-row', list).forEach(r => r.classList.toggle('sel', r === el)); });
    on(body, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (busy) { Shell.toast('磁盘碎片整理', '已有任务正在进行。', 'defrag'); return; }
      if (a === 'analyze') { busy = true; runOne(selected(), '分析', () => { busy = false; Shell.toast('磁盘碎片整理', '分析完成。', 'defrag'); }); }
      else if (a === 'optimize') { busy = true; runOne(selected(), '优化', () => { busy = false; Shell.toast('磁盘碎片整理', '优化完成。', 'defrag'); }); }
      else if (a === 'schedule') {
        const r = el.getBoundingClientRect();
        Shell.menu(r.left, r.top - 120, [
          { label: st.schedule.on ? '关闭计划优化' : '启用计划优化', icon: st.schedule.on ? 'cancel' : 'check-mark', act: () => { st.schedule.on = !st.schedule.on; save(); Shell.toast('磁盘碎片整理', st.schedule.on ? '已启用自动优化计划。' : '已关闭自动优化计划。', 'defrag'); } },
          { sep: true },
          { label: '每日', icon: 'clock', act: () => setFreq('每日') },
          { label: '每周', icon: 'clock', act: () => setFreq('每周') },
          { label: '每月', icon: 'clock', act: () => setFreq('每月') }
        ]);
      }
      else if (a === 'change') Shell.dialog('优化计划', '当前计划：' + (st.schedule.on ? st.schedule.freq + '自动优化' : '已关闭') + '\n上次运行：' + st.lastRun, { icon: 'defrag' });
    });
    function setFreq(f) { st.schedule.freq = f; st.schedule.on = true; save(); Shell.toast('磁盘碎片整理', '优化计划已设为“' + f + '”。', 'defrag'); }
    paintList();
  }
};

/* ===========================================================
   远程桌面连接
   =========================================================== */
APPS.remote = {
  title: '远程桌面连接', ic: 'remote', w: 760, h: 600, single: true,
  render(body, api) {
    let st = loadAppData('remote', { host: '', user: '', size: '全屏', recent: [], adv: false });
    function save() { saveAppData('remote', st); }
    let tab = 'general', session = false;

    function formHtml() {
      const tabs = [['general', '常规'], ['display', '显示'], ['advanced', '高级']];
      let fields = '';
      if (tab === 'general') {
        fields = '<div class="rd-f"><label>计算机：</label><input class="rd-host" value="' + esc(st.host) + '" placeholder="例如 192.168.1.10 或 主机名"></div>' +
          '<div class="rd-f"><label>用户名：</label><input class="rd-user" value="' + esc(st.user) + '" placeholder="可选"></div>' +
          '<label class="rd-chk"><input type="checkbox" class="rd-ask"> 连接时询问凭据</label>' +
          (st.recent.length ? '<div class="uwp-h2" style="margin-top:12px">最近连接</div><div style="display:grid;gap:6px;max-width:420px">' + st.recent.map(h => '<div class="card" data-recent="' + esc(h) + '" style="cursor:pointer"><span style="width:26px;height:26px;display:flex;align-items:center;justify-content:center">' + mdl2('devices-2', 18, '#0078d7') + '</span><div style="flex:1;font-size:12.5px">' + esc(h) + '</div></div>').join('') + '</div>' : '');
      } else if (tab === 'display') {
        fields = '<div class="rd-f"><label>远程会话大小：</label><select class="rd-size" style="flex:1;height:28px;border:1px solid #bfbfbf;font-size:12.5px">' +
          ['全屏', '1920 × 1080', '1280 × 720', '1024 × 768'].map(s => '<option' + (st.size === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
          '<div class="rd-f"><label>颜色深度：</label><select style="flex:1;height:28px;border:1px solid #bfbfbf;font-size:12.5px"><option>最高质量 (32 位)</option><option>16 位</option></select></div>' +
          '<label class="rd-chk"><input type="checkbox" checked> 在远程会话中使用多显示器</label>';
      } else {
        fields = '<label class="rd-chk"><input type="checkbox" checked> 仅当我能够验证服务器身份时连接</label>' +
          '<div class="rd-f"><label>身份验证：</label><select style="flex:1;height:28px;border:1px solid #bfbfbf;font-size:12.5px"><option>要求网络级别身份验证</option><option>不要求</option></select></div>' +
          '<div class="rd-adv" data-adv="1">' + mdl2('chevron-right', 11) + ' 连接到管理会话</div>' +
          '<div class="rd-adv-body' + (st.adv ? ' on' : '') + '"><label class="rd-chk"><input type="checkbox" class="rd-admin"' + (st.adv ? ' checked' : '') + '> 使用 /admin 连接到控制台会话</label></div>';
      }
      return '<div class="rd-page">' +
        '<div class="rd-top">' + mdl2('devices-2', 30, '#0078d7') +
        '<div><div style="font-size:15px;font-weight:600">远程桌面连接</div><div style="font-size:11.5px;color:#6a737b">连接到远程 Windows 计算机</div></div></div>' +
        '<div style="padding:10px 0 0">' + tabs.map(t => '<span class="rd-tab' + (tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '" style="cursor:pointer;' + (tab === t[0] ? 'border-bottom-color:#0078d7;font-weight:600' : '') + '">' + t[1] + '</span>').join('') + '</div>' +
        '<div class="rd-form">' + fields + '</div>' +
        '<div class="rd-foot"><button class="btn acc" data-a="connect">连接</button><button class="btn" data-a="help">帮助</button>' +
        '<button class="btn ghost" data-a="cancel">取消</button></div></div>';
    }
    function paintForm() { body.innerHTML = formHtml(); }
    function sessionHtml() {
      return '<div style="flex:1;display:flex;flex-direction:column;background:#0c0c0c;color:#fff">' +
        '<div style="flex:none;height:34px;display:flex;align-items:center;gap:10px;padding:0 12px;background:#1b1b1b;font-size:12px">' +
        mdl2('devices-2', 15, '#8fd6ff') + '<span>已连接到 ' + esc(st.host) + '</span><span class="spacer" style="flex:1"></span>' +
        '<span style="opacity:.8">' + esc(st.size) + '</span><span style="cursor:pointer" data-a="sbreak">' + mdl2('cancel', 14, '#fff') + ' 断开连接</span></div>' +
        '<div style="flex:1;position:relative;background:#0a4f8a">' +
        '<svg viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">' +
        '<rect width="1000" height="600" fill="url(#rdbg)"/><defs><linearGradient id="rdbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#063a63"/><stop offset="1" stop-color="#0a72c8"/></linearGradient></defs>' +
        '<rect x="120" y="120" width="420" height="320" rx="6" fill="#ffffff" opacity=".95"/><rect x="120" y="120" width="420" height="30" rx="6" fill="#f0f0f0"/>' +
        '<rect x="580" y="180" width="280" height="220" rx="6" fill="#ffffff" opacity=".9"/>' +
        '<rect x="0" y="560" width="1000" height="40" fill="#1b1b1b"/></svg>' +
        '<div style="position:absolute;left:0;right:0;bottom:60px;text-align:center;font-size:13px;opacity:.9">远程会话画面 · 已建立安全连接</div></div></div>';
    }
    on(body, 'click', '[data-tab]', (e, el) => { tab = el.dataset.tab; paintForm(); });
    on(body, 'click', '.rd-adv[data-adv]', (e, el) => { const b = q('.rd-adv-body', body); if (b) b.classList.toggle('on'); });
    on(body, 'change', '.rd-admin', (e, el) => { st.adv = el.checked; save(); });
    on(body, 'change', '.rd-size', (e, el) => { st.size = el.value; save(); });
    on(body, 'click', '[data-recent]', (e, el) => { st.host = el.dataset.recent; save(); paintForm(); });
    on(body, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'connect') {
        const host = q('.rd-host', body).value.trim(), user = q('.rd-user', body);
        if (!host) { Shell.dialog('远程桌面连接', '请输入要连接的计算机名称或 IP 地址。', { icon: 'remote' }); return; }
        st.host = host; st.user = user ? user.value.trim() : st.user;
        if (st.recent.indexOf(st.host) < 0) { st.recent.unshift(st.host); if (st.recent.length > 4) st.recent.length = 4; }
        save();
        body.innerHTML = '<div class="rd-page" style="align-items:center;justify-content:center;text-align:center">' + mdl2('devices-2', 46, '#0078d7') +
          '<div style="font-size:15px;font-weight:600;margin-top:12px">正在连接到 ' + esc(st.host) + '…</div>' +
          '<div style="margin-top:14px;width:280px"><div class="df-bar" style="width:100%"><i style="width:0;background:#0078d7"></i></div></div>' +
          '<div class="rd-st" style="font-size:12px;color:#6a737b;margin-top:10px">正在建立连接…</div></div>';
        const steps = ['正在验证凭据…', '正在协商加密…', '正在打开远程会话…'];
        runProgress(api, 12, 130, p => { q('.df-bar i', body).style.width = p + '%'; }, () => {
          session = true; body.innerHTML = sessionHtml(); Shell.toast('远程桌面连接', '已连接到 ' + st.host + '。', 'remote');
        });
        let si = 0;
        const iv = frameLoop(api, 400, () => { const s = q('.rd-st', body); if (s && si < steps.length) s.textContent = steps[si++]; });
        frameOnce(api, 1800, () => clearInterval(iv));
      } else if (a === 'cancel') { st.host = ''; save(); paintForm(); Shell.toast('远程桌面连接', '已取消。', 'remote'); }
      else if (a === 'help') Shell.launch('gethelp');
      else if (a === 'sbreak') { session = false; paintForm(); Shell.toast('远程桌面连接', '已断开远程会话。', 'remote'); }
    });
    paintForm();
  }
};

/* ===========================================================
   放大镜
   =========================================================== */
APPS.magnifier = {
  title: '放大镜', ic: 'magnifier', w: 860, h: 600, single: true, barBg: '#f0f0f0',
  render(body, api) {
    let st = loadAppData('magnifier', { zoom: 150, view: '全屏', follow: false, colorpicker: false });
    function save() { saveAppData('magnifier', st); }
    body.innerHTML =
      '<div class="np-menu" style="height:auto;padding:6px 10px;gap:6px;flex-wrap:wrap;align-items:center;display:flex">' +
        '<button class="btn" data-a="minus">' + mdl2('zoom-out', 14) + '缩小</button>' +
        '<button class="btn" data-a="plus">' + mdl2('zoom-in', 14) + '放大</button>' +
        '<button class="btn" data-a="reset">实际大小</button>' +
        '<span class="cm-zoom" style="font-size:12.5px;min-width:56px;text-align:center">' + st.zoom + '%</span>' +
        '<span style="width:1px;height:20px;background:#dcdcdc"></span>' +
        '<span style="font-size:12px">视图：</span>' +
        ['全屏', '透镜', '停靠'].map(v => '<button class="btn' + (st.view === v ? ' acc' : '') + '" data-view="' + v + '">' + v + '</button>').join('') +
        '<span class="spacer" style="flex:1"></span>' +
        '<label style="display:flex;align-items:center;gap:5px;font-size:12px"><input type="checkbox" class="mg-follow"' + (st.follow ? ' checked' : '') + '> 跟随鼠标指针</label>' +
        '<label style="display:flex;align-items:center;gap:5px;font-size:12px"><input type="checkbox" class="mg-cp"' + (st.colorpicker ? ' checked' : '') + '> 启用取色器</label>' +
      '</div>' +
      '<div class="mg-stage" style="flex:1;overflow:hidden;position:relative;background:#030b14;margin:10px;border:2px solid #555;border-radius:4px">' +
        '<div class="mg-content" style="transform-origin:top left;position:absolute;inset:0;width:100%;height:100%;transition:transform .12s">' +
          '<svg viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">' +
          '<defs><linearGradient id="mgbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a4f8a"/><stop offset="1" stop-color="#1e8fd8"/></linearGradient></defs>' +
          '<rect width="900" height="520" fill="url(#mgbg)"/>' +
          '<rect x="60" y="50" width="420" height="300" rx="6" fill="#fff" opacity=".95"/><rect x="60" y="50" width="420" height="30" rx="6" fill="#f0f0f0"/>' +
          '<rect x="90" y="100" width="360" height="14" rx="7" fill="#1a1a1a" opacity=".7"/>' +
          '<rect x="90" y="130" width="300" height="14" rx="7" fill="#1a1a1a" opacity=".5"/>' +
          '<rect x="90" y="160" width="330" height="14" rx="7" fill="#1a1a1a" opacity=".4"/>' +
          '<text x="90" y="220" font-family="Segoe UI" font-size="26" fill="#0a4f8a">放大镜预览文本 · Text</text>' +
          '<rect x="540" y="140" width="300" height="220" rx="6" fill="#fff" opacity=".9"/>' +
          '<rect x="0" y="480" width="900" height="40" fill="#1b1b1b"/></svg>' +
        '</div>' +
        '<div class="mg-cpout" style="position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.65);color:#fff;font-size:11.5px;padding:4px 10px;border-radius:3px;display:none"></div>' +
      '</div>' +
      '<div class="ex-status" style="background:#f0f0f0;border-top:1px solid #dcdcdc"><span class="mg-state">放大镜已启动</span><span class="spacer"></span><span>放大镜</span></div>';
    function paint() {
      q('.cm-zoom', body).textContent = st.zoom + '%';
      q('.mg-content', body).style.transform = 'scale(' + st.zoom / 100 + ')';
      const stage = q('.mg-stage', body);
      if (st.view === '透镜') { stage.style.borderRadius = '50%'; stage.style.width = '60%'; stage.style.height = '60%'; stage.style.margin = 'auto'; }
      else if (st.view === '停靠') { stage.style.borderRadius = '4px'; stage.style.width = 'auto'; stage.style.height = '38%'; stage.style.margin = '10px'; }
      else { stage.style.borderRadius = '4px'; stage.style.width = 'auto'; stage.style.height = 'auto'; stage.style.margin = '10px'; }
      qa('[data-view]', body).forEach(b => { b.classList.toggle('acc', b.dataset.view === st.view); });
      q('.mg-state', body).textContent = '放大 ' + st.zoom + '% · ' + st.view + '视图' + (st.follow ? ' · 跟随鼠标' : '') + (st.colorpicker ? ' · 取色器已启用' : '');
    }
    on(body, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'plus') st.zoom = clampNum(st.zoom + 25, 100, 400);
      else if (a === 'minus') st.zoom = clampNum(st.zoom - 25, 100, 400);
      else if (a === 'reset') st.zoom = 100;
      save(); paint();
    });
    on(body, 'click', '[data-view]', (e, el) => { st.view = el.dataset.view; save(); paint(); Shell.toast('放大镜', '已切换到“' + st.view + '”视图。', 'magnifier'); });
    on(body, 'change', '.mg-follow', (e, el) => { st.follow = el.checked; save(); paint(); });
    on(body, 'change', '.mg-cp', (e, el) => { st.colorpicker = el.checked; save(); const o = q('.mg-cpout', body); o.style.display = el.checked ? 'block' : 'none'; o.textContent = '取色器：点击画面取色'; });
    on(q('.mg-stage', body), 'mousemove', (e) => { if (st.follow) { q('.mg-content', body).style.transformOrigin = clampNum(e.offsetX, 0, 100) + '% ' + clampNum(e.offsetY, 0, 100) + '%'; } });
    on(q('.mg-stage', body), 'click', (e) => {
      if (!st.colorpicker) return;
      const colors = ['#0a4f8a', '#1e8fd8', '#ffffff', '#1b1b1b', '#f5911e'];
      const c = colors[Math.abs(e.offsetX + e.offsetY) % colors.length];
      const o = q('.mg-cpout', body); o.style.display = 'block'; o.textContent = '取色：' + c;
      copyText(c); Shell.toast('放大镜', '已复制颜色 ' + c + '。', 'color');
    });
    on(body, 'keydown', e => { if (e.key === '+' || e.key === '=') { st.zoom = clampNum(st.zoom + 25, 100, 400); save(); paint(); } });
    paint();
    if (st.colorpicker) { const o = q('.mg-cpout', body); o.style.display = 'block'; o.textContent = '取色器：点击画面取色'; }
  }
};

/* ===========================================================
   入门（Get Started）
   =========================================================== */
APPS.getstarted = {
  title: '入门', ic: 'getstarted', w: 940, h: 640, single: true,
  render(body, api) {
    let st = loadAppData('getstarted', { done: {} });
    st.done = st.done || {};
    function save() { saveAppData('getstarted', st); }
    const tips = [
      { id: 'explore', i: 'lightbulb', t: '探索 Windows 10', d: '使用任务视图、虚拟桌面与磁贴来组织你的工作区。', act: () => Shell.dialog('任务视图', '按 Win + Tab 打开任务视图，可创建多个虚拟桌面。', { icon: 'task-group' }) },
      { id: 'update', i: 'sync', t: '保持设备更新', d: '安装最新的安全更新以确保系统稳定、安全。', launch: 'updates' },
      { id: 'store', i: 'download', t: '获取更多应用', d: '从 Microsoft Store 下载应用、游戏与娱乐内容。', launch: 'store' },
      { id: 'cortana', i: 'chat-bot', t: '认识 Cortana', d: '用语音或文字让 Cortana 帮你查找信息、打开应用。', launch: 'cortana' },
      { id: 'onedrive', i: 'cloudy', t: '备份你的文件', d: '使用 OneDrive 将重要文件同步到云端。', launch: 'onedrive' },
      { id: 'shortcut', i: 'keyboard-classic', t: '使用键盘快捷方式', d: 'Win + D 显示桌面，Win + E 打开资源管理器。', act: () => Shell.dialog('常用快捷键', 'Win + D：显示桌面\nWin + E：文件资源管理器\nWin + L：锁定电脑\nAlt + Tab：切换窗口', { icon: 'keyboard-classic' }) }
    ];
    body.innerHTML = uwpFrame({
      title: '入门',
      nav: [{ i: 'home', t: '欢迎', on: true }, { i: 'list', t: '提示与技巧' }, { g: '相关' }, { i: 'help', t: '获取帮助' }],
      content: '<div class="gs-host"></div>'
    });
    uwpNavBind(body);
    const host = q('.gs-host', body);
    function doneCount() { return tips.filter(t => st.done[t.id]).length; }
    function renderWelcome() {
      const p = Math.round(doneCount() / tips.length * 100);
      host.innerHTML = cpHead('欢迎使用 Windows 10', '完成下列提示以充分利用你的设备') +
        '<div class="card" style="margin-bottom:16px;flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between;font-size:12.5px"><span>完成进度</span><b>' + doneCount() + ' / ' + tips.length + '（' + p + '%）</b></div>' +
        '<div class="df-bar" style="width:100%;margin-top:8px"><i style="width:' + p + '%;background:#0078d7"></i></div></div>' +
        '<div style="display:grid;gap:10px;max-width:720px">' + tips.map(t =>
          '<div class="card"><span style="width:34px;height:34px;display:flex;align-items:center;justify-content:center">' + mdl2(t.i, 26, '#0078d7') + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(t.t) + '</div><div style="font-size:11.5px;color:#6a737b;margin-top:2px">' + esc(t.d) + '</div></div>' +
          '<button class="btn' + (st.done[t.id] ? ' ghost' : ' acc') + '" data-do="' + t.id + '">' + (st.done[t.id] ? '已完成' : '完成') + '</button></div>').join('') + '</div>';
    }
    function renderList() {
      host.innerHTML = cpHead('提示与技巧', '点击卡片查看详情或直接打开相关功能') +
        '<div style="display:grid;gap:10px;max-width:720px">' + tips.map(t =>
          '<div class="info-card" data-open="' + t.id + '" style="cursor:pointer"><span class="ic">' + mdl2(t.i, 22, '#0078d7') + '</span>' +
          '<div><div class="t">' + esc(t.t) + '</div><div class="d">' + esc(t.d) + '</div></div></div>').join('') + '</div>';
    }
    on(host, 'click', '[data-do]', (e, el) => {
      const id = el.dataset.do; const tip = tips.find(t => t.id === id);
      st.done[id] = true; save(); renderWelcome();
      if (tip.launch) Shell.launch(tip.launch);
      else if (tip.act) tip.act();
      Shell.toast('入门', '已完成提示“' + tip.t + '”。', 'getstarted');
    });
    on(host, 'click', '[data-open]', (e, el) => {
      const tip = tips.find(t => t.id === el.dataset.open);
      if (tip.launch) Shell.launch(tip.launch); else if (tip.act) tip.act();
      else Shell.dialog(tip.t, tip.d, { icon: 'getstarted' });
    });
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === '欢迎') renderWelcome();
      else if (t === '提示与技巧') renderList();
      else if (t === '获取帮助') Shell.launch('gethelp');
    });
    renderWelcome();
  }
};

/* ===========================================================
   获取帮助（Get Help）
   =========================================================== */
APPS.gethelp = {
  title: '获取帮助', ic: 'gethelp', w: 900, h: 620, single: true,
  render(body, api) {
    let st = loadAppData('gethelp', { recent: [] });
    st.recent = st.recent || [];
    function save() { saveAppData('gethelp', st); }
    const topics = [
      { q: '如何连接无线网络？', a: '点击任务栏右下角的网络图标，选择可用 Wi‑Fi 并输入密码即可连接。' },
      { q: '怎样更新 Windows？', a: '打开“设置 › 更新和安全 › Windows 更新”，点击“检查更新”并安装可用更新。', launch: 'updates' },
      { q: '如何释放磁盘空间？', a: '在“设置 › 系统 › 存储”中查看占用，或使用“磁盘碎片整理”工具优化驱动器。', launch: 'defrag' },
      { q: '我的声音不工作怎么办？', a: '检查音量是否被静音，并在“控制面板 › 声音”中确认默认播放设备。', launch: 'controlpanel' },
      { q: '如何创建新的用户账户？', a: '在“控制面板 › 用户帐户”中添加新账户并选择账户类型。', launch: 'controlpanel' },
      { q: '怎样截图并分享？', a: '使用“截图工具”截取屏幕区域，可保存到“图片 › 屏幕截图”或复制到剪贴板。', launch: 'snipping' }
    ];
    let open = {};
    body.innerHTML = uwpFrame({
      title: '获取帮助',
      head: '<div class="st-search" style="max-width:320px;margin-left:16px">' + mdl2('search', 14, '#5f6368') + '<input class="gh-search" placeholder="搜索帮助主题"></div>',
      nav: [{ i: 'help', t: '帮助主页', on: true }, { i: 'chat', t: '联系支持' }, { i: 'history', t: '最近搜索' }, { g: '常用' }, { i: 'sampling', t: 'Windows 基础操作' }],
      content: '<div class="gh-host"></div>'
    });
    uwpNavBind(body);
    const host = q('.gh-host', body);

    function topicCard(tp, i) {
      return '<div class="card" data-tp="' + i + '" style="cursor:pointer;flex-direction:column;align-items:stretch">' +
        '<div style="display:flex;align-items:center;gap:10px">' + mdl2(open[i] ? 'chevron-down' : 'chevron-right', 12, '#5f6368') + mdl2('help', 20, '#0078d7') +
        '<div style="flex:1;font-size:13px;font-weight:600">' + esc(tp.q) + '</div></div>' +
        (open[i] ? '<div style="margin-top:10px;padding-left:32px;font-size:12.5px;color:#444;line-height:1.7">' + esc(tp.a) +
          (tp.launch ? '<div style="margin-top:8px"><button class="btn acc" data-open="' + tp.launch + '">打开相关设置</button></div>' : '') + '</div>' : '') + '</div>';
    }
    function renderTopics(filter) {
      const list = topics.map((tp, i) => ({ tp, i })).filter(x => !filter || x.tp.q.indexOf(filter) >= 0 || x.tp.a.indexOf(filter) >= 0);
      host.innerHTML = cpHead('帮助你解决问题', filter ? '搜索“' + esc(filter) + '”的结果' : '点击问题查看解答') +
        (list.length ? '<div style="display:grid;gap:10px;max-width:720px">' + list.map(x => topicCard(x.tp, x.i)).join('') + '</div>'
          : '<div class="uwp-sub">没有找到相关主题，试试其他关键词。</div>');
    }
    function renderSupport() {
      host.innerHTML = cpHead('联系支持', '选择一种方式获取帮助') +
        '<div style="display:grid;gap:10px;max-width:640px">' +
        [['chat', '聊天支持', '与支持人员在线交流'], ['contact', '回拨电话', '留下号码，我们将尽快联系你'], ['send', '提交工单', '描述你的问题并提交工单']].map(r =>
          '<div class="card"><span style="width:34px;height:34px;display:flex;align-items:center;justify-content:center">' + mdl2(r[0], 24, '#0078d7') + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + r[1] + '</div><div style="font-size:11.5px;color:#6a737b">' + r[2] + '</div></div>' +
          '<button class="btn acc" data-sup="' + r[1] + '">开始</button></div>').join('') + '</div>';
    }
    function renderRecent() {
      host.innerHTML = cpHead('最近搜索', '你最近的帮助搜索记录') +
        (st.recent.length ? '<div style="display:grid;gap:8px;max-width:640px">' + st.recent.map((r, i) =>
          '<div class="card" data-recent="' + esc(r) + '" style="cursor:pointer"><span style="width:26px;height:26px;display:flex;align-items:center;justify-content:center">' + mdl2('history', 18, '#0078d7') + '</span>' +
          '<div style="flex:1;font-size:12.5px">' + esc(r) + '</div><button class="btn ghost" data-del="' + i + '">删除</button></div>').join('') + '</div>'
          : '<div class="uwp-sub">还没有搜索记录。</div>') +
        '<div style="margin-top:14px"><button class="btn" data-clear="1">清除全部记录</button></div>';
    }
    on(host, 'click', '[data-tp]', (e, el) => { const i = +el.dataset.tp; open[i] = !open[i]; renderTopics(q('.gh-search', body).value.trim()); });
    on(host, 'click', '[data-open]', (e, el) => { e.stopPropagation(); Shell.launch(el.dataset.open); });
    on(host, 'click', '[data-sup]', (e, el) => Shell.toast('获取帮助', '已发起“' + el.dataset.sup + '”，支持人员将尽快与你联系。', 'gethelp'));
    on(host, 'click', '[data-recent]', (e, el) => { const s = q('.gh-search', body); s.value = el.dataset.recent; renderTopics(el.dataset.recent); });
    on(host, 'click', '[data-del]', (e, el) => { st.recent.splice(+el.dataset.del, 1); save(); renderRecent(); });
    on(host, 'click', '[data-clear]', () => { st.recent = []; save(); Shell.toast('获取帮助', '已清除搜索记录。', 'gethelp'); renderRecent(); });
    const search = q('.gh-search', body);
    search.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { const v = search.value.trim(); if (!v) return; st.recent.unshift(v); if (st.recent.length > 8) st.recent.length = 8; save(); renderTopics(v); }
    });
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === '帮助主页') renderTopics('');
      else if (t === '联系支持') renderSupport();
      else if (t === '最近搜索') renderRecent();
      else if (t === 'Windows 基础操作') Shell.dialog('Windows 基础操作', '· 使用任务栏固定常用应用\n· 用任务视图管理多个桌面\n· 通过设置个性化你的设备', { icon: 'gethelp' });
    });
    renderTopics('');
  }
};

/* ===========================================================
   Windows 反馈（反馈中心）
   =========================================================== */
APPS.feedback = {
  title: 'Windows 反馈', ic: 'feedback', w: 940, h: 640, single: true,
  render(body, api) {
    let st = loadAppData('feedback', { items: [], draft: { cat: '功能建议', text: '', shot: false } });
    st.items = st.items || []; st.draft = st.draft || { cat: '功能建议', text: '', shot: false };
    function save() { saveAppData('feedback', st); }
    const cats = ['功能建议', '问题报告', '界面改进', '性能问题'];
    body.innerHTML = uwpFrame({
      title: '反馈中心',
      nav: [{ i: 'chat', t: '发送反馈', on: true }, { i: 'favorite-star', t: '我的反馈' }, { i: 'help', t: '帮助' }],
      content: '<div class="fb-host"></div>'
    });
    uwpNavBind(body);
    const host = q('.fb-host', body);
    function renderSend() {
      host.innerHTML = cpHead('发送反馈', '你的反馈将帮助我们把 Windows 做得更好') +
        '<div class="fb-form">' +
        '<label>选择类别</label><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">' +
          cats.map(c => '<span class="fb-pill' + (st.draft.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '" style="cursor:pointer">' + c + '</span>').join('') + '</div>' +
        '<label>详细描述</label><textarea class="fb-area" placeholder="请描述你遇到的问题或建议…">' + esc(st.draft.text) + '</textarea>' +
        '<label>附加信息</label>' +
        '<div class="fb-shot" data-shot="1">' + mdl2('camera', 22, '#8a9099') + '<span class="fbs-text">' + (st.draft.shot ? '已附加屏幕截图' : '点击附加屏幕截图（可选）') + '</span></div>' +
        '<div style="margin-top:16px;display:flex;gap:8px"><button class="btn acc" data-a="submit">提交</button><button class="btn ghost" data-a="clear">清除</button></div>' +
        '</div>';
    }
    function renderMine() {
      host.innerHTML = cpHead('我的反馈', '共提交 ' + st.items.length + ' 条反馈') +
        (st.items.length ? '<div style="display:grid;gap:10px;max-width:720px">' + st.items.map((it, i) =>
          '<div class="card" style="flex-direction:column;align-items:stretch"><div style="display:flex;align-items:center;gap:8px">' +
          '<span class="lv" style="background:#0078d7">' + esc(it.cat) + '</span><span class="spacer" style="flex:1"></span><span style="font-size:11px;color:#8a9099">' + esc(it.time) + '</span></div>' +
          '<div style="font-size:12.5px;margin-top:8px;line-height:1.6">' + esc(it.text) + '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><button class="btn" data-vote="' + i + '">' + mdl2('favorite-star', 13) + ' 赞 (' + it.votes + ')</button>' +
          '<button class="btn ghost" data-del="' + i + '">删除</button></div></div>').join('') + '</div>'
          : '<div class="uwp-sub">你还没有提交过反馈。</div>');
    }
    on(host, 'click', '[data-cat]', (e, el) => { st.draft.cat = el.dataset.cat; save(); renderSend(); });
    on(host, 'click', '[data-shot]', () => { st.draft.shot = !st.draft.shot; save(); renderSend(); });
    on(host, 'input', '.fb-area', (e, el) => { st.draft.text = el.value; });
    on(host, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'clear') { st.draft = { cat: st.draft.cat, text: '', shot: false }; save(); renderSend(); }
      else if (a === 'submit') {
        const txt = q('.fb-area', host).value.trim();
        if (!txt) { Shell.dialog('反馈中心', '请填写详细描述后再提交。', { icon: 'feedback' }); return; }
        st.items.unshift({ cat: st.draft.cat, text: txt, votes: 0, time: nowStr() });
        st.draft = { cat: st.draft.cat, text: '', shot: false }; save();
        Shell.toast('反馈中心', '感谢你的反馈，我们已收到。', 'feedback');
        renderSend();
      }
    });
    on(host, 'click', '[data-vote]', (e, el) => { const it = st.items[+el.dataset.vote]; it.votes++; save(); renderMine(); });
    on(host, 'click', '[data-del]', (e, el) => { st.items.splice(+el.dataset.del, 1); save(); renderMine(); });
    on(body, 'click', '.nav-item', (e, el) => {
      const t = el.textContent.trim();
      if (t === '发送反馈') renderSend();
      else if (t === '我的反馈') renderMine();
      else if (t === '帮助') Shell.launch('gethelp');
    });
    renderSend();
  }
};

/* ===========================================================
   Cortana
   =========================================================== */
APPS.cortana = {
  title: 'Cortana', ic: 'cortana', w: 900, h: 640, single: true, barBg: '#0a72c8', barFg: '#fff',
  render(body, api) {
    let st = loadAppData('cortana', { msgs: [], recent: [], reminders: [], voice: true, loc: false, tips: true });
    st.msgs = st.msgs || []; st.recent = st.recent || []; st.reminders = st.reminders || [];
    function save() { saveAppData('cortana', st); }
    const A = s => esc(s).replace(/"/g, '&quot;');

    const CHIPS = ['今天天气怎么样', '现在几点', '打开设置', '打开计算器', '打开邮件', '打开浏览器搜索 Windows', '创建提醒', '播放音乐'];
    const WEEK = '日一二三四五六';
    let active = 'chat';
    function timeStr() { return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }); }

    function goTab(label) {
      const map = { '与我交谈': 'chat', '提醒': 'reminders', '历史记录': 'history', '笔记本': 'notebook', '设置': 'settings' };
      const el = qa('.nav-item', body).find(x => x.textContent.trim() === label);
      if (el) el.click(); else if (map[label]) { active = map[label]; renderHost(); }
    }

    /* ----- 意图解析（离线命令式对话） ----- */
    function brain(text) {
      const s = (text || '').trim();
      if (!s) return null;
      if (/你好|您好|嗨|哈喽|hello|hi/i.test(s)) return { text: '你好呀！我是 Cortana，可以帮你查信息、打开应用或设置提醒。' };
      if (/谢谢|感谢/.test(s)) return { text: '不客气，随时为你效劳。' };
      if (/天气|气温|下雨/.test(s)) return { text: '今天晴，18°C，微风，空气质量良好。出门记得带件外套。' };
      if (/几点|时间/.test(s)) return { text: '现在是 ' + timeStr() + '。' };
      if (/几号|几日|日期|星期|周几/.test(s)) return { text: '今天是 ' + todayCn() + '，星期' + WEEK[new Date().getDay()] + '。' };
      if (/提醒/.test(s)) { frameOnce(api, 320, () => goTab('提醒')); return { text: '已为你打开提醒面板，填写内容与时间就能创建提醒。' }; }
      const opens = [['设置', 'settings', '设置'], ['计算器', 'calculator', '计算器'], ['邮件', 'mail', '邮件'], ['记事本', 'notepad', '记事本'], ['画图', 'paint', '画图'], ['音乐', 'groove', 'Groove 音乐'], ['照片', 'photos', '照片'], ['地图', 'maps', '地图'], ['商店', 'store', 'Microsoft Store'], ['资源管理器|文件', 'explorer', '文件资源管理器'], ['浏览器|edge', 'edge', 'Microsoft Edge'], ['日历', 'calendar', '日历']];
      if (/打开|启动|运行/.test(s)) {
        for (let i = 0; i < opens.length; i++) {
          if (new RegExp(opens[i][0], 'i').test(s)) {
            const id = opens[i][1], nm = opens[i][2];
            frameOnce(api, 320, () => Shell.launch(id));
            return { text: '好的，正在为你打开“' + nm + '”。' };
          }
        }
      }
      const m = /搜索|搜一下|查一下|查找/.exec(s);
      if (m) {
        const qq = s.slice(m.index + m[0].length).replace(/^[：:\s]+/, '').trim() || s;
        frameOnce(api, 320, () => Shell.launch('bing', { q: qq }));
        return { text: '正在 Bing 中为你搜索“' + qq + '”。' };
      }
      return { text: '我没完全明白。已在 Bing 中为你搜索“' + s + '”。', act: () => Shell.launch('bing', { q: s }) };
    }

    function push(who, text) {
      st.msgs.push({ who, text, t: timeStr() });
      if (st.msgs.length > 60) st.msgs = st.msgs.slice(-60);
    }
    function bubble(m) {
      const me = m.who === 'user';
      const av = '<span style="width:28px;height:28px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;background:' + (me ? '#5f6a75' : '#0a72c8') + '">' + mdl2(me ? 'contact' : 'chat-bot', 15, '#fff') + '</span>';
      return '<div style="display:flex;gap:8px;margin:9px 0;align-items:flex-start;' + (me ? 'flex-direction:row-reverse' : '') + '">' + av +
        '<div style="max-width:76%"><div style="padding:9px 13px;border-radius:12px;font-size:12.8px;line-height:1.6;word-break:break-word;' +
        (me ? 'background:#0a72c8;color:#fff;border-top-right-radius:3px' : 'background:#fff;color:#1a1a1a;border:1px solid #dbe6f0;border-top-left-radius:3px') + '">' + esc(m.text) + '</div>' +
        '<div style="font-size:10.5px;color:#8a9099;margin-top:3px;' + (me ? 'text-align:right' : '') + '">' + esc(m.t || '') + '</div></div></div>';
    }
    function welcome() {
      return '<div style="text-align:center;padding:26px 12px 10px">' +
        '<div style="width:86px;height:86px;margin:0 auto;border-radius:50%;background:radial-gradient(circle at 50% 42%,#39a8f7,#0a72c8);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(10,114,200,.35)">' + mdl2('chat-bot', 42, '#fff') + '</div>' +
        '<div style="font-size:19px;font-weight:600;margin-top:14px">你好，我是 Cortana</div>' +
        '<div style="font-size:12.5px;color:#6a737b;margin-top:6px;line-height:1.8">我可以帮你查天气、报时、打开应用，或创建提醒。<br>试试下面的问题，也可以直接在下方输入。</div></div>';
    }
    function scrollChat() { const c = q('.crt-chat', body); if (c) frameOnce(api, 30, () => { c.scrollTop = c.scrollHeight; }); }

    function renderChat() {
      host.innerHTML =
        '<div class="crt-chat" style="flex:1;min-height:0;overflow-y:auto;padding:14px 18px;background:linear-gradient(180deg,#f4f9fe,#eef4fb)">' +
          (st.msgs.length ? st.msgs.map(bubble).join('') : welcome()) +
        '</div>' +
        (st.tips ? '<div style="flex:none;padding:8px 18px 0;display:flex;gap:6px;flex-wrap:wrap">' +
          CHIPS.map(c => '<span class="crt-chip" data-q="' + A(c) + '" style="cursor:pointer;font-size:11.5px;color:#0a72c8;background:#e8f2fb;border:1px solid #cfe3f6;border-radius:14px;padding:4px 11px">' + esc(c) + '</span>').join('') + '</div>' : '') +
        '<div style="flex:none;display:flex;gap:8px;align-items:center;padding:10px 18px 12px">' +
          '<button class="crt-mic" title="语音输入" style="width:36px;height:36px;flex:none;border-radius:50%;border:1px solid #cfe3f6;background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer">' + mdl2('microphone', 18, '#0a72c8') + '</button>' +
          '<input class="crt-in" placeholder="问我任何问题…" style="flex:1;height:36px;border:1px solid #cfd8e0;border-radius:18px;padding:0 14px;font-size:12.8px;outline:0">' +
          '<button class="btn acc crt-send">发送</button>' +
        '</div>' +
        '<div class="crt-status" style="flex:none;height:18px;padding:0 18px 6px;font-size:11.5px;color:#0a72c8"></div>';
      scrollChat();
    }

    function ask(text) {
      const v = (text || '').trim(); if (!v) return;
      push('user', v);
      st.recent = st.recent.filter(x => x !== v); st.recent.unshift(v); if (st.recent.length > 12) st.recent.length = 12;
      save();
      if (active !== 'chat') goTab('与我交谈'); else renderChat();
      const r = brain(v);
      frameOnce(api, 540, () => {
        if (r) { push('cortana', r.text); if (r.act) r.act(); }
        save();
        if (active === 'chat') renderChat();
      });
    }
    function startVoice() {
      const box = q('.crt-status', body); if (!box) return;
      box.textContent = '正在聆听…请说话';
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          const rec = new SR(); rec.lang = 'zh-CN'; rec.interimResults = false;
          rec.onresult = ev => { const t = ev.results[0][0].transcript; box.textContent = '识别到：' + t; frameOnce(api, 260, () => ask(t)); };
          rec.onerror = () => fake();
          rec.start(); return;
        } catch (e) {}
      }
      fake();
      function fake() {
        const c = CHIPS[Math.floor(Math.random() * CHIPS.length)];
        frameOnce(api, 1500, () => { box.textContent = '识别到：' + c; frameOnce(api, 260, () => ask(c)); });
      }
    }

    /* ----- 提醒 ----- */
    function whenToDue(v) {
      const now = Date.now(), d = new Date();
      if (v === '10') return now + 10 * 60000;
      if (v === '60') return now + 60 * 60000;
      if (v === 'today20') { d.setHours(20, 0, 0, 0); if (d.getTime() <= now) d.setDate(d.getDate() + 1); return d.getTime(); }
      d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime();
    }
    function whenLabel(v) { return { '10': '10 分钟后', '60': '1 小时后', 'today20': '今天 20:00', 'tmr9': '明天 09:00' }[v] || '稍后'; }
    function remRow(r, i) {
      return '<div class="card"><span style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2(r.done ? 'favorite-star' : 'clock', 19, r.done ? '#107c10' : '#0a72c8') + '</span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:12.8px;' + (r.done ? 'text-decoration:line-through;color:#8a9099' : '') + '">' + esc(r.text) + '</div>' +
        '<div style="font-size:11px;color:#8a9099;margin-top:2px">' + esc(r.when) + (r.fired && !r.done ? ' · 已提醒' : '') + '</div></div>' +
        '<button class="btn ghost" data-remdone="' + i + '">' + (r.done ? '恢复' : '完成') + '</button>' +
        '<button class="btn ghost" data-remdel="' + i + '">删除</button></div>';
    }
    function renderReminders() {
      host.innerHTML = '<div style="height:100%;overflow-y:auto;padding:16px 22px">' + cpHead('提醒', '设置后到点会通过通知提醒你') +
        '<div class="card" style="max-width:660px">' +
          '<span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('add', 20, '#0a72c8') + '</span>' +
          '<input class="crt-rem" placeholder="提醒内容，如：给妈妈打电话" style="flex:1;height:32px;border:1px solid #cfd8e0;border-radius:4px;padding:0 10px;font-size:12.5px;outline:0">' +
          '<select class="crt-when" style="height:32px;border:1px solid #cfd8e0;border-radius:4px;font-size:12.5px;background:#fff"><option value="10">10 分钟后</option><option value="60">1 小时后</option><option value="today20">今天 20:00</option><option value="tmr9">明天 09:00</option></select>' +
          '<button class="btn acc crt-remadd">添加</button>' +
        '</div>' +
        '<div style="display:grid;gap:10px;max-width:660px;margin-top:14px">' + (st.reminders.length ? st.reminders.map(remRow).join('') : '<div class="uwp-sub">还没有提醒事项。</div>') + '</div></div>';
    }

    /* ----- 历史记录 ----- */
    function renderHistory() {
      host.innerHTML = '<div style="height:100%;overflow-y:auto;padding:16px 22px">' + cpHead('历史记录', '你最近向 Cortana 提出的问题') +
        (st.recent.length ? '<div style="display:grid;gap:8px;max-width:660px">' + st.recent.map((r, i) =>
          '<div class="card" style="cursor:pointer" data-hq="' + A(r) + '"><span style="width:26px;height:26px;display:flex;align-items:center;justify-content:center">' + mdl2('history', 17, '#0a72c8') + '</span>' +
          '<div style="flex:1;font-size:12.5px">' + esc(r) + '</div><button class="btn ghost" data-hdel="' + i + '">删除</button></div>').join('') + '</div>' +
          '<div style="margin-top:14px"><button class="btn" data-hclear="1">清除全部记录</button></div>'
          : '<div class="uwp-sub">还没有提问记录。</div>') + '</div>';
    }

    /* ----- 笔记本 ----- */
    const NB = [
      { t: '关于我', d: '姓名、称呼与常用联系人', i: 'contact', info: '称呼：' + userName() + '\n常用联系人：Cortana 团队、家人' },
      { t: '常用地点', d: '家、公司与常去的地方', i: 'location', info: '家：北京市朝阳区\n公司：微软大厦\n最近记录：首都机场' },
      { t: '提醒', d: '查看与管理所有提醒', i: 'clock', tab: '提醒' },
      { t: '连接的账户', d: '让信息在各设备间保持同步', i: 'link', info: '已连接：Microsoft 账户\n同步状态：正常' }
    ];
    function renderNotebook() {
      host.innerHTML = '<div style="height:100%;overflow-y:auto;padding:16px 22px">' + cpHead('Cortana 笔记本', '管理 Cortana 为你记录的信息') +
        '<div style="display:grid;gap:10px;max-width:660px">' + NB.map(n =>
          '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2(n.i, 20, '#0a72c8') + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(n.t) + '</div><div style="font-size:11.5px;color:#6a737b">' + esc(n.d) + '</div></div>' +
          '<button class="btn" data-nb="' + A(n.t) + '">查看</button></div>').join('') + '</div></div>';
    }

    /* ----- 设置 ----- */
    function toggleRow(label, key, onv) {
      return '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('settings', 20, '#0a72c8') + '</span>' +
        '<div style="flex:1;font-size:13px">' + esc(label) + '</div><span class="toggle' + (onv ? ' on' : '') + '" data-crtk="' + key + '"></span></div>';
    }
    function renderSettings() {
      host.innerHTML = '<div style="height:100%;overflow-y:auto;padding:16px 22px">' + cpHead('设置', '个性化你的 Cortana 体验') +
        '<div style="display:grid;gap:10px;max-width:660px">' +
          toggleRow('语音响应', 'voice', st.voice) +
          toggleRow('位置访问', 'loc', st.loc) +
          toggleRow('显示快捷建议', 'tips', st.tips) +
          '<div class="card"><span style="width:30px;height:30px;display:flex;align-items:center;justify-content:center">' + mdl2('delete', 20, '#c0392b') + '</span>' +
            '<div style="flex:1"><div style="font-size:13px;font-weight:600">清除数据</div><div style="font-size:11.5px;color:#6a737b">清空对话与历史记录</div></div>' +
            '<button class="btn" data-crtclear="1">清除</button></div>' +
        '</div></div>';
    }

    function renderHost() {
      if (active === 'reminders') renderReminders();
      else if (active === 'history') renderHistory();
      else if (active === 'notebook') renderNotebook();
      else if (active === 'settings') renderSettings();
      else renderChat();
    }

    body.innerHTML = uwpFrame({
      title: 'Cortana',
      nav: [
        { i: 'chat-bot', t: '与我交谈', on: true }, { i: 'clock', t: '提醒' }, { i: 'history', t: '历史记录' },
        { i: 'list', t: '笔记本' }, { i: 'settings', t: '设置' }
      ],
      content: '<div class="crt-host" style="height:100%"></div>',
      pad: 'padding:0;display:flex;flex-direction:column;overflow:hidden'
    });
    uwpNavBind(body);
    const host = q('.crt-host', body);

    on(body, 'click', '.nav-item', (e, el) => {
      const map = { '与我交谈': 'chat', '提醒': 'reminders', '历史记录': 'history', '笔记本': 'notebook', '设置': 'settings' };
      const t = el.textContent.trim();
      if (map[t]) { active = map[t]; renderHost(); }
    });
    on(host, 'click', '.crt-chip', (e, el) => ask(el.dataset.q));
    on(host, 'click', '.crt-send', () => { const i = q('.crt-in', host); if (i) { ask(i.value); i.value = ''; } });
    on(host, 'keydown', '.crt-in', (e, el) => { e.stopPropagation(); if (e.key === 'Enter') { ask(el.value); el.value = ''; } });
    on(host, 'click', '.crt-mic', () => startVoice());
    on(host, 'click', '.crt-remadd', () => {
      const inp = q('.crt-rem', host), v = q('.crt-when', host).value, text = inp.value.trim();
      if (!text) { Shell.dialog('Cortana', '请输入提醒内容后再添加。', { icon: 'cortana' }); return; }
      st.reminders.unshift({ id: 'r' + Date.now(), text, when: whenLabel(v), dueAt: whenToDue(v), done: false, fired: false });
      save(); inp.value = ''; Shell.toast('Cortana', '已创建提醒：' + text + '（' + whenLabel(v) + '）', 'cortana'); renderReminders();
    });
    on(host, 'click', '[data-remdone]', (e, el) => { const r = st.reminders[+el.dataset.remdone]; r.done = !r.done; if (!r.done) r.fired = false; save(); renderReminders(); });
    on(host, 'click', '[data-remdel]', (e, el) => { st.reminders.splice(+el.dataset.remdel, 1); save(); renderReminders(); });
    on(host, 'click', '[data-hq]', (e, el) => { if (e.target.closest('[data-hdel]')) return; ask(el.dataset.hq); });
    on(host, 'click', '[data-hdel]', (e, el) => { e.stopPropagation(); st.recent.splice(+el.dataset.hdel, 1); save(); renderHistory(); });
    on(host, 'click', '[data-hclear]', () => { st.recent = []; save(); Shell.toast('Cortana', '已清除历史记录。', 'cortana'); renderHistory(); });
    on(host, 'click', '[data-nb]', (e, el) => {
      const n = NB.find(x => x.t === el.dataset.nb); if (!n) return;
      if (n.tab) goTab(n.tab); else Shell.dialog(n.t, n.info, { icon: 'cortana' });
    });
    on(host, 'click', '[data-crtk]', (e, el) => {
      const k = el.dataset.crtk;
      if (k === 'voice') st.voice = !st.voice;
      else if (k === 'tips') st.tips = !st.tips;
      else if (k === 'loc') { st.loc = !st.loc; if (window.OS) OS.set('location', st.loc); }
      el.classList.toggle('on'); save();
      if (k === 'tips' && active === 'chat') renderHost();
    });
    on(host, 'click', '[data-crtclear]', () => {
      Shell.dialog('清除数据', '确定要清空当前对话与历史记录吗？', { icon: 'warning', buttons: [
        { label: '清除', act: () => { st.msgs = []; st.recent = []; save(); Shell.toast('Cortana', '已清除对话与历史记录。', 'cortana'); renderHost(); } },
        { label: '取消' }
      ] });
    });

    /* 到点通过通知提醒（窗口关闭自动清理） */
    frameLoop(api, 5000, () => {
      let changed = false;
      st.reminders.forEach(r => { if (!r.done && !r.fired && r.dueAt && r.dueAt <= Date.now()) { r.fired = true; changed = true; Shell.toast('Cortana 提醒', r.text, 'cortana'); } });
      if (changed) { save(); if (active === 'reminders') renderReminders(); }
    });

    renderHost();
  }
};

/* ===========================================================
   Bing（搜索）
   =========================================================== */
APPS.bing = {
  title: 'Bing', ic: 'bing', w: 1020, h: 680, single: true,
  render(body, api, args) {
    let st = loadAppData('bing', { recent: [] });
    st.recent = st.recent || [];
    function save() { saveAppData('bing', st); }
    const A = s => esc(s).replace(/"/g, '&quot;');
    let q = (args && args.q) || '';
    let tab = 'web';
    let open = null;

    const BING_DB = [
      { k: ['天气', '温度', '预报'], t: '中国天气网 - 全国天气预报', u: 'www.weather.com.cn', s: '提供全国城市未来 7 天天气预报、气温走势、空气质量与生活指数。' },
      { k: ['windows', '微软', '操作系统'], t: 'Microsoft Windows 官方网站', u: 'www.microsoft.com/windows', s: '了解 Windows 10 的新功能、系统更新与下载信息。' },
      { k: ['office', 'word', 'excel', '办公'], t: 'Microsoft Office 官方页面', u: 'www.microsoft.com/office', s: '获取 Word、Excel、PowerPoint 等办公应用的最新版本。' },
      { k: ['新闻', '资讯', '头条'], t: 'Bing 资讯 - 今日要闻', u: 'www.bing.com/news', s: '聚合今日热门新闻，涵盖科技、财经、体育与娱乐等频道。' },
      { k: ['地图', '路线', '导航'], t: 'Bing 地图', u: 'www.bing.com/maps', s: '查看地图、规划路线、搜索附近的地点与商家。' },
      { k: ['翻译'], t: 'Bing 翻译', u: 'www.bing.com/translator', s: '支持 70 多种语言的文本、语音与网页翻译。' },
      { k: ['图片', '壁纸'], t: 'Bing 每日壁纸', u: 'www.bing.com/images', s: '欣赏 Bing 每日精选图片，并可下载为壁纸使用。' },
      { k: ['音乐', '歌曲', '播放'], t: '热门音乐排行榜', u: 'music.example.com', s: '最新热门音乐榜单、歌单推荐与在线试听。' }
    ];
    const HOT = ['天气', 'Windows 10', 'Microsoft Office', 'Bing 翻译', '今日新闻'];
    const PALS = ['#0a4f8a,#1e8fd8', '#7a3fa8,#c07ad8', '#c0392b,#e67e22', '#107c10,#5fbb43', '#0a72c8,#39a8f7', '#8a6d00,#f0c000', '#005a9e,#3aa0e8', '#6a2c91,#b06ad0', '#b34700,#f5911e', '#0b6a5a,#2fc0a0', '#333333,#777777', '#a3004a,#e05588'];

    function countOf(s) { return (1287 + (s.length * 137) % 4200).toLocaleString('zh-CN'); }
    function resultsFor(s) {
      const key = s.toLowerCase();
      const hit = BING_DB.filter(e => e.k.some(k => key.indexOf(k.toLowerCase()) >= 0));
      const gen = [
        { t: s + ' - 官方主页', u: 'www.example.com/' + s, s: '了解关于“' + s + '”的详细介绍、最新资讯与常见问题解答。' },
        { t: '“' + s + '”百科条目', u: 'baike.example.com/item/' + s, s: '“' + s + '”的综合词条，包含定义、背景、相关词条与参考资料。' },
        { t: '“' + s + '”相关新闻与动态', u: 'news.example.com/s?q=' + s, s: '汇集近期关于“' + s + '”的报道、分析与观点。' },
        { t: '“' + s + '”常见问题解答', u: 'faq.example.com/' + s, s: '关于“' + s + '”的高频问答，帮助你快速了解要点。' },
        { t: '“' + s + '”社区讨论与经验', u: 'forum.example.com/t/' + s, s: '网友就“' + s + '”展开的讨论、教程与经验分享。' },
        { t: '“' + s + '”视频与教程', u: 'video.example.com/' + s, s: '与“' + s + '”相关的视频讲解与操作教程。' }
      ];
      return hit.concat(gen).slice(0, 8);
    }
    function videoList() {
      return [
        { t: '“' + q + '”入门介绍', d: '03:24', v: '1.2 万次观看' },
        { t: '“' + q + '”实用技巧合集', d: '08:07', v: '3.4 万次观看' },
        { t: '带你全面了解“' + q + '”', d: '12:45', v: '7.8 千次观看' },
        { t: '“' + q + '”常见问题解析', d: '05:12', v: '5.6 千次观看' },
        { t: '“' + q + '”进阶教程', d: '18:30', v: '2.1 万次观看' }
      ];
    }
    function newsList() {
      return [
        { t: '关于“' + q + '”的最新进展综述', s: '综合媒体', time: '今天 09:20' },
        { t: '“' + q + '”引发广泛讨论', s: '科技日报', time: '今天 08:05' },
        { t: '专家解读“' + q + '”带来的影响', s: '财经观察', time: '昨天 21:40' },
        { t: '“' + q + '”相关数据分析报告发布', s: '数据周刊', time: '昨天 16:12' }
      ];
    }

    function go(qq) {
      qq = (qq || '').trim(); if (!qq) return;
      q = qq; tab = 'web'; open = null;
      st.recent = st.recent.filter(x => x !== qq); st.recent.unshift(qq); if (st.recent.length > 8) st.recent.length = 8;
      save(); paint();
    }

    function resRow(r, i) {
      const dom = r.u.replace(/^www\./, '').split('/')[0];
      return '<div data-res="' + i + '" style="cursor:pointer;padding:12px 0;border-bottom:1px solid #f1f1f1">' +
        '<div style="display:flex;align-items:center;gap:7px"><span style="width:22px;height:22px;border-radius:50%;background:#e8f2fb;display:flex;align-items:center;justify-content:center">' + mdl2('globe', 13, '#0a72c8') + '</span>' +
        '<span style="font-size:11.5px;color:#5f6368">' + esc(dom) + '</span></div>' +
        '<div style="font-size:15px;color:#1a0dab;margin:4px 0 3px">' + esc(r.t) + '</div>' +
        '<div style="font-size:12.5px;color:#444;line-height:1.65">' + esc(r.s) + '</div></div>';
    }
    function renderHome(host) {
      const hints = { web: '输入关键词，搜索整个网络', images: '搜索精彩图片', videos: '搜索并观看视频', news: '搜索最新资讯', maps: '搜索地点与路线' };
      host.innerHTML = '<div class="bg-hero" style="height:200px;border-radius:8px"><div style="font-size:38px;font-weight:300;letter-spacing:2px">Bing</div>' +
        '<div style="font-size:13px;opacity:.92;margin-top:6px">' + esc(hints[tab] || hints.web) + '</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;align-items:center"><span style="font-size:12px;color:#6a737b">热门搜索：</span>' +
          HOT.map(h => '<span data-hot="' + A(h) + '" style="cursor:pointer;font-size:12px;background:#f1f3f4;border-radius:14px;padding:4px 12px">' + esc(h) + '</span>').join('') + '</div>' +
        (st.recent.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center"><span style="font-size:12px;color:#6a737b">最近搜索：</span>' +
          st.recent.map(h => '<span data-hot="' + A(h) + '" style="cursor:pointer;font-size:12px;background:#e8f2fb;color:#0a72c8;border-radius:14px;padding:4px 12px">' + esc(h) + '</span>').join('') + '</div>' : '');
    }
    function renderWeb(host) {
      host.innerHTML = '<div style="font-size:12px;color:#6a737b;padding:10px 0 4px">找到约 ' + countOf(q) + ' 条与“' + esc(q) + '”相关的结果</div>' + resultsFor(q).map(resRow).join('');
    }
    function renderImages(host) {
      let html = '<div style="font-size:12px;color:#6a737b;padding:10px 0">“' + esc(q) + '”的图片（' + PALS.length + ' 张）</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding-bottom:14px">';
      PALS.forEach((p, i) => { html += '<div data-img="' + i + '" style="cursor:pointer;height:120px;border-radius:8px;background:linear-gradient(135deg,' + p + ');display:flex;align-items:flex-end;padding:8px;color:#fff;font-size:12px;overflow:hidden">' + esc(q) + ' ' + (i + 1) + '</div>'; });
      host.innerHTML = html + '</div>';
    }
    function renderVideos(host) {
      host.innerHTML = '<div style="font-size:12px;color:#6a737b;padding:10px 0">“' + esc(q) + '”的视频</div>' + videoList().map((v, i) =>
        '<div data-vid="' + i + '" style="cursor:pointer;display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #f1f1f1">' +
        '<span style="width:132px;height:74px;flex:none;border-radius:6px;background:linear-gradient(135deg,#0a4f8a,#1e8fd8);display:flex;align-items:center;justify-content:center">' + mdl2('play', 26, '#fff') + '</span>' +
        '<div style="flex:1"><div style="font-size:14px;color:#1a0dab">' + esc(v.t) + '</div><div style="font-size:11.5px;color:#6a737b;margin-top:4px">' + esc(v.d) + ' · ' + esc(v.v) + '</div></div></div>').join('');
    }
    function renderNews(host) {
      host.innerHTML = '<div style="font-size:12px;color:#6a737b;padding:10px 0">“' + esc(q) + '”的资讯</div>' + newsList().map((n, i) =>
        '<div data-news="' + i + '" style="cursor:pointer;padding:12px 0;border-bottom:1px solid #f1f1f1"><div style="font-size:14.5px;color:#1a0dab">' + esc(n.t) + '</div>' +
        '<div style="font-size:11.5px;color:#6a737b;margin-top:4px">' + esc(n.s) + ' · ' + esc(n.time) + '</div></div>').join('');
    }
    function renderMaps(host) {
      host.innerHTML = '<div style="font-size:12px;color:#6a737b;padding:10px 0">与“' + esc(q) + '”相关的地点</div>' +
        '<div style="height:280px;border-radius:8px;overflow:hidden;border:1px solid #e0e0e0">' +
          '<svg viewBox="0 0 800 400" style="width:100%;height:100%">' +
            '<rect width="800" height="400" fill="#eaf3e8"/>' +
            '<g stroke="#cfe0cb" stroke-width="2"><path d="M0 90h800M0 190h800M0 300h800M150 0v400M380 0v400M620 0v400"/></g>' +
            '<path d="M0 260 Q200 210 400 250 T800 230" stroke="#9ec5e8" stroke-width="10" fill="none"/>' +
            '<path d="M60 400 L300 60" stroke="#c9c9c9" stroke-width="12" fill="none"/><path d="M400 400 L620 120" stroke="#c9c9c9" stroke-width="12" fill="none"/>' +
            '<circle cx="400" cy="200" r="11" fill="#0a72c8"/><circle cx="400" cy="200" r="4" fill="#fff"/>' +
            '<text x="418" y="196" font-family="Segoe UI" font-size="16" fill="#1a1a1a">' + esc(q) + '</text>' +
          '</svg></div>' +
        '<div style="display:grid;gap:8px;margin-top:12px">' +
          ['“' + q + '”中心', q + ' 地标广场', q + ' 附近商场', q + ' 公园'].map(p =>
            '<div class="card"><span style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">' + mdl2('map-pin', 18, '#0a72c8') + '</span>' +
            '<div style="flex:1;font-size:12.5px">' + esc(p) + '</div>' +
            '<button class="btn acc" data-mapgo="1">在地图中打开</button></div>').join('') + '</div>';
    }
    function renderOpen(host) {
      const back = '<button class="btn ghost" data-back="1" style="margin-bottom:12px">' + mdl2('chevron-left', 13) + '返回搜索结果</button>';
      if (open.kind === 'image') {
        host.innerHTML = back + '<div style="height:300px;border-radius:8px;background:linear-gradient(135deg,' + open.pal + ');display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px">' + esc(open.title) + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn acc" data-link="1">' + mdl2('copy', 13) + '复制链接</button>' +
          '<button class="btn" data-edge="1">' + mdl2('open-in-new-window', 13) + '在 Edge 中打开</button></div>';
      } else if (open.kind === 'video') {
        host.innerHTML = back + '<div style="height:300px;border-radius:8px;background:linear-gradient(135deg,#0a4f8a,#1e8fd8);display:flex;align-items:center;justify-content:center">' + mdl2('play', 54, '#fff') + '</div>' +
          '<div style="font-size:17px;font-weight:600;margin-top:14px">' + esc(open.title) + '</div>' +
          '<div style="font-size:12px;color:#6a737b;margin-top:4px">' + esc(open.d) + ' · ' + esc(open.v) + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn acc" data-playv="1">' + mdl2('play', 13) + '播放</button>' +
          '<button class="btn ghost" data-edge="1">在 Edge 中打开</button></div>';
      } else {
        const paras = [open.s, '关于“' + open.title + '”的更多信息，可以参考官方网站与合作平台提供的资料。', '本页内容由 Bing 为你整合，仅供参考。'];
        host.innerHTML = back + '<div style="max-width:720px">' +
          '<div style="font-size:22px;font-weight:600;color:#1a1a1a;line-height:1.4">' + esc(open.title) + '</div>' +
          '<div style="font-size:12px;color:#0a72c8;margin:6px 0 14px">' + esc(open.url) + '</div>' +
          paras.map(p => '<p style="font-size:13.5px;line-height:1.9;color:#333;margin-bottom:12px">' + esc(p) + '</p>').join('') +
          '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn acc" data-edge="1">' + mdl2('open-in-new-window', 13) + '在 Edge 中打开</button>' +
          '<button class="btn ghost" data-link="1">' + mdl2('copy', 13) + '复制链接</button></div></div>';
      }
    }

    function paint() {
      qa('.bg-tab', body).forEach(t => { const on = t.dataset.tab === tab; t.style.borderBottomColor = on ? '#0a72c8' : 'transparent'; t.style.color = on ? '#0a72c8' : '#5f6368'; t.style.fontWeight = on ? '600' : '400'; });
      const cnt = window.q('.bg-cnt', body); if (cnt) cnt.textContent = q ? '结果约 ' + countOf(q) + ' 条' : '';
      const hin = window.q('.bg-in', body); if (hin) hin.value = q;
      const host = window.q('.bg-host', body);
      if (open) renderOpen(host);
      else if (!q) renderHome(host);
      else if (tab === 'images') renderImages(host);
      else if (tab === 'videos') renderVideos(host);
      else if (tab === 'news') renderNews(host);
      else if (tab === 'maps') renderMaps(host);
      else renderWeb(host);
    }

    body.innerHTML =
      '<div class="bg-head">' +
        '<span style="font-weight:700;color:#0a72c8;font-size:20px;letter-spacing:.5px">Bing</span>' +
        '<div class="bg-search" style="margin-left:6px">' + mdl2('search', 15, '#5f6368') + '<input class="bg-in" placeholder="搜索网页、图片、视频…"><span class="bg-go" style="cursor:pointer">搜索</span></div>' +
        '<span style="flex:1"></span><span class="bg-cnt" style="font-size:12px;color:#6a737b"></span>' +
      '</div>' +
      '<div style="flex:none;display:flex;gap:2px;padding:0 18px;border-bottom:1px solid #ececec;background:#fff">' +
        [['web', '网页'], ['images', '图片'], ['videos', '视频'], ['news', '资讯'], ['maps', '地图']].map(t =>
          '<span class="bg-tab" data-tab="' + t[0] + '" style="padding:10px 14px;font-size:12.7px;cursor:pointer;border-bottom:2px solid transparent">' + t[1] + '</span>').join('') +
      '</div>' +
      '<div class="bg-page"><div class="bg-host"></div></div>';

    on(body, 'keydown', '.bg-in', (e, el) => { e.stopPropagation(); if (e.key === 'Enter') go(el.value); });
    on(body, 'click', '.bg-go', (e, el) => { const inp = window.q('.bg-in', el.closest('.bg-search')); if (inp) go(inp.value); });
    on(body, 'click', '.bg-tab', (e, el) => { tab = el.dataset.tab; open = null; paint(); });
    on(body, 'click', '[data-hot]', (e, el) => go(el.dataset.hot));
    on(body, 'click', '[data-res]', (e, el) => { const r = resultsFor(q)[+el.dataset.res]; if (r) { open = { kind: 'page', title: r.t, url: r.u, s: r.s }; paint(); } });
    on(body, 'click', '[data-img]', (e, el) => { const i = +el.dataset.img; open = { kind: 'image', title: q + ' ' + (i + 1), pal: PALS[i], url: 'https://www.bing.com/images/search?q=' + encodeURIComponent(q) }; paint(); });
    on(body, 'click', '[data-vid]', (e, el) => { const v = videoList()[+el.dataset.vid]; if (v) { open = { kind: 'video', title: v.t, d: v.d, v: v.v }; paint(); } });
    on(body, 'click', '[data-news]', (e, el) => { const n = newsList()[+el.dataset.news]; if (n) { open = { kind: 'page', title: n.t, url: n.s + ' · ' + n.time, s: '来自“' + n.s + '”的报道：关于“' + q + '”的最新动态与解读。' }; paint(); } });
    on(body, 'click', '[data-mapgo]', () => Shell.launch('maps'));
    on(body, 'click', '[data-back]', () => { open = null; paint(); });
    on(body, 'click', '[data-link]', () => { const u = (open && open.url) || 'https://www.bing.com'; if (copyText(u)) Shell.toast('Bing', '链接已复制到剪贴板。', 'copy'); });
    on(body, 'click', '[data-edge]', () => Shell.launch('edge'));
    on(body, 'click', '[data-playv]', () => Shell.toast('Bing', '正在播放“' + (open ? open.title : '') + '”。', 'play'));

    paint();
  }
};

/* ===========================================================
   WineSim —— 两个模拟器应用共享：专业版门禁 + 开源声明/致谢
   合规说明：两者均以 iframe 内嵌官方在线服务，未复制、修改或重新
   分发其源码/二进制，故不构成 MIT 的“副本分发”、不触发 GPL 的
   copyleft；此处主动标注作者与协议，遵守开源署名精神。
   =========================================================== */
var WineSim = (function () {
  var OSS = {
    wineasm: {
      name: 'Wine-Assembly',
      sub: '（berrry-wine 项目）',
      author: 'Vladimir Grichina',
      license: 'MIT License',
      licText: 'Copyright (c) 2026 Vladimir Grichina · MIT License',
      site: 'https://berrry.wine',
      siteLabel: 'berrry.wine',
      repo: 'https://github.com/vgrichina/berrry-wine',
      repoLabel: 'github.com/vgrichina/berrry-wine',
      licUrl: 'https://github.com/vgrichina/berrry-wine/blob/master/LICENSE',
      iconFrom: '项目官网提供的 apple-touch-icon',
      note: '本应用仅通过 iframe 内嵌该项目的官方在线版（wine-assembly.berrry.app），未复制、修改或重新分发其源代码。程序在你的浏览器本地运行，不会上传。'
    }
  };

  function isPro() { return !window.Activation || Activation.isActive(); }

  function lockHtml(app) {
    var up = window.Activation ? Activation.UP : 'LING不道';
    return '<div class="eg-lock">' +
      '<div class="eg-lock-card">' +
        '<div class="eg-lock-ic">' + mdl2('lock', 40, '#c99a2e') + '</div>' +
        '<div class="eg-lock-t">' + esc(app.title) + '需要支持作者</div>' +
        '<div class="eg-lock-s">' + esc(app.desc) + '是专业版功能。关注本作品作者 <b>' + esc(up) + '</b> 即可支持作者，解锁' + esc(app.unlockText || '模拟器、云存档、模拟器与个性化设置') + '。</div>' +
        '<div class="eg-lock-acts">' +
          '<button class="btn acc" data-sim="verify">' + mdl2('unlock', 15, '#fff') + '验证支持</button>' +
          '<button class="btn" data-sim="openup">' + mdl2('open-in-new-window', 15) + '打开作者主页</button>' +
        '</div>' +
        '<div class="eg-lock-status" data-sim="status">' + esc(app.autoText || '支持后模拟器将自动在这里打开，无需重启。') + '</div>' +
      '</div></div>';
  }

  function ossHtml(key) {
    var o = OSS[key];
    return '<div class="ws-oss-card">' +
      '<div class="ws-oss-head">' + mdl2('info', 20, '#fff') + '<b>开源声明与致谢</b>' +
        '<button class="ws-oss-x" data-sim="ossc" title="关闭">' + mdl2('cancel', 16) + '</button></div>' +
      '<div class="ws-oss-body">' +
        '<div class="ws-oss-name">' + esc(o.name) + '</div>' +
        '<div class="ws-oss-sub">' + esc(o.sub) + '</div>' +
        '<div class="ws-oss-grid">' +
          '<div><span>作者 / 版权</span><b>' + esc(o.author) + '</b></div>' +
          '<div><span>开源协议</span><b>' + esc(o.license) + '</b></div>' +
          '<div><span>官方网站</span><a data-sim="link" data-url="' + esc(o.site) + '">' + esc(o.siteLabel) + '</a></div>' +
          '<div><span>源代码仓库</span><a data-sim="link" data-url="' + esc(o.repo) + '">' + esc(o.repoLabel) + '</a></div>' +
          '<div><span>协议文本</span><a data-sim="link" data-url="' + esc(o.licUrl) + '">查看 ' + esc(o.license) + ' 全文</a></div>' +
          '<div><span>图标来源</span><b>' + esc(o.iconFrom) + '</b></div>' +
        '</div>' +
        '<div class="ws-oss-lic">' + esc(o.licText) + '</div>' +
        '<div class="ws-oss-note">' + esc(o.note) + '</div>' +
      '</div></div>';
  }

  function openOss(host, key) {
    var ov = q('.ws-oss', host);
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'ws-oss';
      ov.innerHTML = ossHtml(key);
      host.appendChild(ov);
      on(ov, 'click', '[data-sim="ossc"]', function () { ov.remove(); });
      on(ov, 'click', '[data-sim="link"]', function (e, el) {
        try { window.open(el.getAttribute('data-url'), '_blank', 'noopener,noreferrer'); } catch (err) {}
      });
    } else { ov.hidden = false; }
  }

  function mount(body, key, app, renderReal) {
    var lastPro = null;
    function bindLock() {
      body.innerHTML = lockHtml(app);
      var verify = q('[data-sim="verify"]', body);
      var status = q('[data-sim="status"]', body);
      var openup = q('[data-sim="openup"]', body);
      if (openup) openup.addEventListener('click', function () { if (window.Activation) Activation.openUp(); });
      if (verify) verify.addEventListener('click', async function () {
        if (!window.Activation) return;
        if (status) status.textContent = '正在校验关注状态…';
        verify.disabled = true;
        try {
          var r = await Activation.activate();
          if (r.ok) {
            if (window.Shell) Shell.toast('已支持作者', '关注验证通过，云存档、模拟器与个性化设置已全部解锁。', 'unlock');
            paint();
          } else {
            if (status) status.textContent = r.text || '验证未通过，请先关注作者后重试。';
            verify.disabled = false;
          }
        } catch (e) {
          if (status) status.textContent = '网络异常，请稍后重试。';
          verify.disabled = false;
        }
      });
    }
    function paint() {
      if (!body.isConnected) return;
      lastPro = isPro();
      if (lastPro) renderReal(body, function () { openOss(q('.ra-stage', body) || body, key); });
      else bindLock();
    }
    paint();
    if (window.Activation && typeof Activation.onChange === 'function') {
      Activation.onChange(function () {
        if (!body.isConnected) return;
        if (isPro() !== lastPro) paint();
      });
    }
  }

  return { OSS: OSS, mount: mount, openOss: openOss, isPro: isPro };
})();

/* ===========================================================
   APPS.win10nest —— Windows 10 快捷方式（无限套娃）
   双击打开一个内嵌完整 Windows 10 的窗口；内层带 ?nest=1 参数，
   会跳过开机动画/OOBE/锁屏直接进桌面，里面仍有此快捷方式，可继续套娃。
   =========================================================== */
APPS.win10nest = {
  title: 'Windows 10', ic: 'win10nest', w: 1180, h: 780, cls: 'app-win10nest', single: true,
  render(body, api) {
    /* 构造指向本系统自身、且带 nest=1 的地址；兼容线上/预览/本地，避免参数累积 */
    function nestUrl() {
      let u = location.href.split('#')[0];
      u = u.replace(/([?&])nest=1(?:&|$)/g, (m, p) => (p === '?' ? '?' : '')).replace(/[?&]$/, '');
      return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'nest=1';
    }
    const URL = nestUrl();
    const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
    body.innerHTML =
      '<div class="ra-web">' +
        '<div class="ra-webbar">' +
          '<span class="ra-brand">' + (window.APPICON && APPICON.win10nest ? APPICON.win10nest : mdl2('all-apps', 16, '#0078d7')) +
            '<b>Windows 10</b></span>' +
          '<span class="ra-host">' + mdl2('globe', 13, '#5f6368') + '嵌套系统 · 可在里面再次双击快捷方式继续套娃</span>' +
          '<span class="spacer"></span>' +
          '<button class="ra-btn" data-nest="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
          '<button class="ra-btn" data-nest="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
        '</div>' +
        '<div class="ra-stage">' +
          '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
            'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
        '</div>' +
      '</div>';
    const frame = q('.ra-frame', body);
    on(body, 'click', '[data-nest="reload"]', () => { if (frame) frame.src = URL; });
    on(body, 'click', '[data-nest="open"]', () => {
      try { window.open(URL, '_blank', 'noopener,noreferrer'); }
      catch (e) { if (window.Shell) Shell.toast('Windows 10', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
    });
  }
};

/* ===========================================================
   APPS.stock —— 炒股（哔哩哔哩玩具内嵌 · 专业版功能）
   双击后在独立窗口内嵌固定的官方 toy 页面（网址写死，不可自定义）
   =========================================================== */
APPS.stock = {
  title: '炒股', ic: 'stock', w: 1180, h: 800, cls: 'app-stock', single: true,
  render(body, api) {
    WineSim.mount(body, 'stock',
      {
        title: '炒股',
        desc: '炒股（在线版）',
        unlockText: '炒股、云存档、模拟器与个性化设置',
        autoText: '支持后应用将自动在这里打开，无需重启。'
      },
      function (b) {
        const URL = 'https://b23.tv/WmMswBy';
        const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
        b.innerHTML =
          '<div class="ra-web">' +
            '<div class="ra-webbar">' +
              '<span class="ra-brand">' + (window.APPICON && APPICON.stock ? APPICON.stock : mdl2('chart', 16, '#e83e4e')) +
                '<b>炒股</b></span>' +
              '<span class="ra-host">' + mdl2('globe', 13, '#5f6368') + 'b23.tv/WmMswBy</span>' +
              '<span class="ra-tip">内容由哔哩哔哩提供 · 若无法加载可点右侧在新窗口打开</span>' +
              '<span class="spacer"></span>' +
              '<button class="ra-btn" data-st="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
              '<button class="ra-btn" data-st="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
            '</div>' +
            '<div class="ra-stage">' +
              '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
                'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
            '</div>' +
          '</div>';
        const frame = q('.ra-frame', b);
        on(b, 'click', '[data-st="reload"]', () => { if (frame) frame.src = URL; });
        on(b, 'click', '[data-st="open"]', () => {
          try { window.open(URL, '_blank', 'noopener,noreferrer'); }
          catch (e) { if (window.Shell) Shell.toast('炒股', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
        });
      }
    );
  }
};

/* ===========================================================
   APPS.bilibili —— 哔哩哔哩（固定网址内嵌官方首页）
   网址写死为 https://www.bilibili.com/，地址栏只读，禁止用户修改
   =========================================================== */
APPS.bilibili = {
  title: '哔哩哔哩', ic: 'bilibili', w: 1180, h: 800, cls: 'app-bilibili', single: true,
  render(body, api) {
    const URL = 'https://www.bilibili.com/';
    const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const ico = (window.APPICON && APPICON.bilibili) ? APPICON.bilibili : mdl2('video', 18, '#fb7299');
    body.innerHTML =
      '<div class="ra-web">' +
        '<div class="ra-webbar">' +
          '<span class="ra-brand">' + ico + '<b>哔哩哔哩</b></span>' +
          '<span class="bili-urlbar" title="网址由官方固定，不可修改">' + mdl2('lock', 12, '#8a9099') + '<b>www.bilibili.com</b></span>' +
          '<span class="ra-tip">官方站点 · 网址已固定</span>' +
          '<span class="spacer"></span>' +
          '<button class="ra-btn" data-bl="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
          '<button class="ra-btn" data-bl="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
        '</div>' +
        '<div class="ra-stage">' +
          '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
            'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
        '</div>' +
      '</div>';
    const frame = q('.ra-frame', body);
    on(body, 'click', '[data-bl="reload"]', (e, el) => { if (frame) { frame.src = URL; el.classList.add('spin'); setTimeout(() => el.classList.remove('spin'), 400); } });
    on(body, 'click', '[data-bl="open"]', () => {
      try { window.open(URL, '_blank', 'noopener,noreferrer'); }
      catch (e) { if (window.Shell) Shell.toast('哔哩哔哩', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
    });
    api.setTitle('哔哩哔哩');
  }
};

/* ===========================================================
   APPS.kards —— KARDS（二战卡牌游戏 · 固定网址内嵌）
   双击后在独立窗口内嵌固定的官方内容页（网址写死，不可自定义）
   =========================================================== */
APPS.kards = {
  title: 'KARDS', ic: 'kards', w: 1180, h: 800, cls: 'app-kards', single: true,
  render(body, api) {
    const URL = 'https://b23.tv/EJ8cYWS';
    const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const ico = (window.APPICON && APPICON.kards) ? APPICON.kards : mdl2('favorite-star', 16, '#d9c98f');
    body.innerHTML =
      '<div class="ra-web">' +
        '<div class="ra-webbar">' +
          '<span class="ra-brand">' + ico + '<b>KARDS</b></span>' +
          '<span class="ra-host">' + mdl2('globe', 13, '#5f6368') + 'b23.tv/EJ8cYWS</span>' +
          '<span class="ra-tip">内容由哔哩哔哩提供 · 若无法加载可点右侧在新窗口打开</span>' +
          '<span class="spacer"></span>' +
          '<button class="ra-btn" data-kd="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
          '<button class="ra-btn" data-kd="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
        '</div>' +
        '<div class="ra-stage">' +
          '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
            'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
        '</div>' +
      '</div>';
    const frame = q('.ra-frame', body);
    on(body, 'click', '[data-kd="reload"]', () => { if (frame) frame.src = URL; });
    on(body, 'click', '[data-kd="open"]', () => {
      try { window.open(URL, '_blank', 'noopener,noreferrer'); }
      catch (e) { if (window.Shell) Shell.toast('KARDS', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
    });
    api.setTitle('KARDS');
  }
};

/* ===========================================================
   APPS.shareholder —— AI 股东（固定短链内嵌）
   =========================================================== */
APPS.shareholder = {
  title: 'AI 股东', ic: 'shareholder', w: 1180, h: 800, cls: 'app-shareholder', single: true,
  render(body, api) {
    const URL = 'https://b23.tv/tHebOY2';
    const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const ico = (window.APPICON && APPICON.shareholder) ? APPICON.shareholder : mdl2('people', 16, '#4a6fa5');
    body.innerHTML =
      '<div class="ra-web">' +
        '<div class="ra-webbar">' +
          '<span class="ra-brand">' + ico + '<b>AI 股东</b></span>' +
          '<span class="ra-host">' + mdl2('globe', 13, '#5f6368') + 'b23.tv/tHebOY2</span>' +
          '<span class="ra-tip">内容由哔哩哔哩提供 · 若无法加载可点右侧在新窗口打开</span>' +
          '<span class="spacer"></span>' +
          '<button class="ra-btn" data-sh="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
          '<button class="ra-btn" data-sh="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
        '</div>' +
        '<div class="ra-stage">' +
          '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
            'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
        '</div>' +
      '</div>';
    const frame = q('.ra-frame', body);
    on(body, 'click', '[data-sh="reload"]', () => { if (frame) frame.src = URL; });
    on(body, 'click', '[data-sh="open"]', () => {
      try { window.open(URL, '_blank', 'noopener,noreferrer'); }
      catch (e) { if (window.Shell) Shell.toast('AI 股东', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
    });
    api.setTitle('AI 股东');
  }
};

/* ===========================================================
   APPS.tongzhou —— 同舟共济（固定短链内嵌）
   =========================================================== */
APPS.tongzhou = {
  title: '同舟共济', ic: 'tongzhou', w: 1180, h: 800, cls: 'app-tongzhou', single: true,
  render(body, api) {
    const URL = 'https://b23.tv/x5tBr0i';
    const safe = String(URL).replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const ico = (window.APPICON && APPICON.tongzhou) ? APPICON.tongzhou : mdl2('people', 16, '#8a6a3a');
    body.innerHTML =
      '<div class="ra-web">' +
        '<div class="ra-webbar">' +
          '<span class="ra-brand">' + ico + '<b>同舟共济</b></span>' +
          '<span class="ra-host">' + mdl2('globe', 13, '#5f6368') + 'b23.tv/x5tBr0i</span>' +
          '<span class="ra-tip">内容由哔哩哔哩提供 · 若无法加载可点右侧在新窗口打开</span>' +
          '<span class="spacer"></span>' +
          '<button class="ra-btn" data-tz="reload" title="刷新">' + mdl2('refresh', 15) + '</button>' +
          '<button class="ra-btn" data-tz="open" title="在新窗口打开">' + mdl2('open-in-new-window', 15) + '新窗口打开</button>' +
        '</div>' +
        '<div class="ra-stage">' +
          '<iframe class="ra-frame" src="' + safe + '" referrerpolicy="no-referrer" ' +
            'allow="fullscreen; autoplay; gamepad; microphone; camera"></iframe>' +
        '</div>' +
      '</div>';
    const frame = q('.ra-frame', body);
    on(body, 'click', '[data-tz="reload"]', () => { if (frame) frame.src = URL; });
    on(body, 'click', '[data-tz="open"]', () => {
      try { window.open(URL, '_blank', 'noopener,noreferrer'); }
      catch (e) { if (window.Shell) Shell.toast('同舟共济', '无法打开新窗口，请检查弹窗设置。', 'warning'); }
    });
    api.setTitle('同舟共济');
  }
};

/* ===========================================================
   APPS.minesweeper —— 经典扫雷（纯前端 · 触屏长按插旗）
   三档难度 / 首击必安全 / 洪水展开 / 计时 / 最佳成绩存档
   =========================================================== */
APPS.minesweeper = {
  title: '扫雷', ic: 'minesweeper', w: 620, h: 640, cls: 'app-mines', single: true,
  render(body, api) {
    /* 专业版门禁：关注作者（支持作者）后才可游玩，复用统一锁页与自动解锁 */
    WineSim.mount(body, 'minesweeper',
      {
        title: '扫雷',
        desc: '经典扫雷',
        unlockText: '扫雷、云存档、模拟器与个性化设置',
        autoText: '支持后游戏将自动在这里打开，无需重启。'
      },
      function () {
    const LEVELS = {
      begin:  { name: '初级', cols: 9,  rows: 9,  mines: 10 },
      mid:    { name: '中级', cols: 16, rows: 16, mines: 40 },
      expert: { name: '高级', cols: 30, rows: 16, mines: 99 }
    };
    const store = loadAppData('minesweeper', {}) || {};
    let level = LEVELS[store.level] ? store.level : 'begin';
    let best = store.best && typeof store.best === 'object' ? store.best : {};
    let grid = [], cols = 0, rows = 0, mineCount = 0;
    let revealed = 0, flagged = 0, started = false, over = false, won = false;
    let t0 = 0, elapsed = 0, timer = null, firstClick = null;
    let faceMode = 'idle'; // idle | dead | win | press

    function cfg() { return LEVELS[level]; }
    function seconds() { return started && !over ? elapsed + Math.floor((Date.now() - t0) / 1000) : elapsed; }

    body.innerHTML =
      '<div class="ms-app">' +
        '<div class="ms-menu"><span data-ms="new">游戏(N)</span><span class="ms-sep"></span>' +
          '<span class="ms-lv" data-lv="begin">初级</span><span class="ms-lv" data-lv="mid">中级</span>' +
          '<span class="ms-lv" data-lv="expert">高级</span></div>' +
        '<div class="ms-panel">' +
          '<div class="ms-hud">' +
            '<div class="ms-count" id="ms-count">000</div>' +
            '<button class="ms-face" id="ms-face" title="重新开始">🙂</button>' +
            '<div class="ms-count" id="ms-time">000</div>' +
          '</div>' +
          '<div class="ms-board-wrap"><div class="ms-board" id="ms-board"></div></div>' +
        '</div>' +
        '<div class="ms-status"><span id="ms-msg">左键翻开 · 右键/长按插旗 · 首次点击绝对安全</span>' +
          '<span id="ms-best"></span></div>' +
      '</div>';

    const boardEl = q('#ms-board', body);
    const countEl = q('#ms-count', body);
    const timeEl = q('#ms-time', body);
    const faceEl = q('#ms-face', body);
    const msgEl = q('#ms-msg', body);
    const bestEl = q('#ms-best', body);

    function save() { try { saveAppData('minesweeper', { level: level, best: best }); } catch (e) {} }
    function pad3(n) { n = Math.max(-99, Math.min(999, n)); return (n < 0 ? '-' : '') + String(Math.abs(n)).padStart(3, '0'); }

    function build(r, c, mines) {
      cols = c; rows = r; mineCount = mines;
      grid = [];
      for (let y = 0; y < rows; y++) {
        const row = [];
        for (let x = 0; x < cols; x++) row.push({ mine: false, near: 0, open: false, flag: false, boom: false });
        grid.push(row);
      }
      revealed = 0; flagged = 0; started = false; over = false; won = false;
      elapsed = 0; firstClick = null; stopTimer();
      faceMode = 'idle';
      msgEl.textContent = '左键翻开 · 右键/长按插旗 · 首次点击绝对安全';
      renderBoard(); updateHud(); updateBest();
    }
    function neighbors(x, y) {
      const out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) out.push([nx, ny]);
      }
      return out;
    }
    function placeMines(sx, sy) {
      const banned = new Set();
      banned.add(sx + ',' + sy);
      neighbors(sx, sy).forEach(p => banned.add(p[0] + ',' + p[1]));
      const pool = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!banned.has(x + ',' + y)) pool.push([x, y]);
      }
      // Fisher-Yates
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      let placed = 0;
      for (const [x, y] of pool) { if (placed >= mineCount) break; grid[y][x].mine = true; placed++; }
      // 若雷数过多导致禁用区放不下，补充到非首击格
      if (placed < mineCount) {
        for (let y = 0; y < rows && placed < mineCount; y++) for (let x = 0; x < cols && placed < mineCount; x++) {
          if (!(x === sx && y === sy) && !grid[y][x].mine) { grid[y][x].mine = true; placed++; }
        }
      }
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!grid[y][x].mine) grid[y][x].near = neighbors(x, y).filter(([nx, ny]) => grid[ny][nx].mine).length;
      }
    }
    function startTimer() { stopTimer(); t0 = Date.now(); timer = setInterval(() => updateHud(), 250); }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

    function openCell(x, y) {
      if (over) return;
      const cell = grid[y][x];
      if (cell.open || cell.flag) return;
      if (!started) {
        started = true; firstClick = [x, y];
        placeMines(x, y); startTimer();
      }
      if (cell.mine) { cell.boom = true; lose(); return; }
      flood(x, y);
      checkWin();
      renderBoard(); updateHud();
    }
    function flood(sx, sy) {
      const stack = [[sx, sy]];
      const seen = new Set();
      while (stack.length) {
        const [x, y] = stack.pop();
        const key = x + ',' + y;
        if (seen.has(key)) continue;
        seen.add(key);
        const cell = grid[y][x];
        if (cell.open || cell.flag || cell.mine) continue;
        cell.open = true; revealed++;
        if (cell.near === 0) neighbors(x, y).forEach(p => stack.push(p));
      }
    }
    function toggleFlag(x, y) {
      if (over) return;
      const cell = grid[y][x];
      if (cell.open) return;
      cell.flag = !cell.flag;
      flagged += cell.flag ? 1 : -1;
      renderBoard(); updateHud();
    }
    function chord(x, y) {
      const cell = grid[y][x];
      if (!cell.open || !cell.near) return;
      const nb = neighbors(x, y);
      const flags = nb.filter(([nx, ny]) => grid[ny][nx].flag).length;
      if (flags !== cell.near) return;
      nb.forEach(([nx, ny]) => { const n = grid[ny][nx]; if (!n.open && !n.flag && !n.mine) flood(nx, ny); });
      // 若插旗有误导致踩雷
      for (const [nx, ny] of nb) { const n = grid[ny][nx]; if (!n.flag && n.mine && !n.open) { n.boom = true; lose(); renderBoard(); updateHud(); return; } }
      checkWin(); renderBoard(); updateHud();
    }
    function lose() {
      over = true; won = false; stopTimer();
      elapsed = seconds(); faceMode = 'dead';
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (grid[y][x].mine) grid[y][x].open = true;
      msgEl.textContent = '踩到雷了！点笑脸重新开始。';
    }
    function checkWin() {
      if (revealed === cols * rows - mineCount && !over) {
        over = true; won = true; stopTimer(); elapsed = seconds(); faceMode = 'win';
        // 自动给剩余雷插旗
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const c = grid[y][x]; if (c.mine && !c.flag) { c.flag = true; flagged++; }
        }
        if (!best[level] || elapsed < best[level]) { best[level] = elapsed; save(); }
        msgEl.textContent = '恭喜通关！用时 ' + elapsed + ' 秒' + (best[level] === elapsed ? '（新纪录！）' : '');
        updateBest();
        if (window.Shell) Shell.toast('扫雷', '恭喜通关！用时 ' + elapsed + ' 秒。', 'favorite-star');
      }
    }
    function updateHud() {
      countEl.textContent = pad3(mineCount - flagged);
      timeEl.textContent = pad3(seconds());
      faceEl.innerHTML = faceMode === 'dead' ? '😵' : faceMode === 'win' ? '😎' : '🙂';
    }
    function updateBest() {
      const b = best[level];
      bestEl.textContent = b ? '最佳：' + b + ' 秒' : '暂无纪录';
    }
    function renderBoard() {
      boardEl.style.gridTemplateColumns = 'repeat(' + cols + ', var(--ms-cell))';
      let html = '';
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const c = grid[y][x];
        let cls = 'ms-cell', txt = '';
        if (c.open) {
          cls += ' opened';
          if (c.mine) { cls += ' mine' + (c.boom ? ' boom' : ''); txt = mdl2('xbox-controller', 16, '#fff'); }
          else if (c.near) { cls += ' n' + c.near; txt = c.near; }
        } else if (c.flag) { cls += ' flagged'; txt = mdl2('flag', 15, '#d13438'); }
        html += '<div class="' + cls + '" data-x="' + x + '" data-y="' + y + '">' + txt + '</div>';
      }
      boardEl.innerHTML = html;
      boardEl.classList.toggle('ms-wide', cols >= 16);
    }

    /* 事件：左键点击（含键盘 Enter）/ 右键插旗 */
    boardEl.addEventListener('click', e => {
      const el = e.target.closest('.ms-cell'); if (!el) return;
      const x = +el.dataset.x, y = +el.dataset.y;
      const c = grid[y][x];
      if (c.open) chord(x, y); else openCell(x, y);
    });
    boardEl.addEventListener('contextmenu', e => {
      const el = e.target.closest('.ms-cell'); if (!el) return;
      e.preventDefault();
      toggleFlag(+el.dataset.x, +el.dataset.y);
    });

    /* 触屏长按插旗（480ms），短按仍为翻开 */
    let lpTimer = null, lpStartX = 0, lpStartY = 0, lpMoved = false, lpFired = false;
    boardEl.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      const el = e.target.closest('.ms-cell'); if (!el) return;
      lpStartX = e.clientX; lpStartY = e.clientY; lpMoved = false; lpFired = false;
      const x = +el.dataset.x, y = +el.dataset.y;
      lpTimer = setTimeout(() => {
        if (!lpMoved) { toggleFlag(x, y); lpFired = true; }
        lpTimer = null;
      }, 480);
    });
    boardEl.addEventListener('pointermove', e => {
      if (lpTimer && (Math.abs(e.clientX - lpStartX) > 12 || Math.abs(e.clientY - lpStartY) > 12)) lpMoved = true;
    });
    const cancelLp = () => { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } };
    boardEl.addEventListener('pointerup', cancelLp);
    boardEl.addEventListener('pointercancel', cancelLp);
    /* 长按触发后抑制随后的 click（避免翻开）；捕获阶段先于业务逻辑执行 */
    boardEl.addEventListener('click', e => {
      if (lpFired) { e.stopImmediatePropagation(); e.preventDefault(); lpFired = false; }
    }, true);

    faceEl.addEventListener('click', () => build(cfg().rows, cfg().cols, cfg().mines));
    on(body, 'click', '[data-ms="new"]', () => build(cfg().rows, cfg().cols, cfg().mines));
    on(body, 'click', '.ms-lv', (e, el) => {
      level = el.dataset.lv; save();
      qa('.ms-lv', body).forEach(n => n.classList.toggle('on', n.dataset.lv === level));
      build(cfg().rows, cfg().cols, cfg().mines);
    });
    qa('.ms-lv', body).forEach(n => n.classList.toggle('on', n.dataset.lv === level));

    api.setTitle('扫雷 - ' + cfg().name);
    build(cfg().rows, cfg().cols, cfg().mines);
      }
    );
  }
};

