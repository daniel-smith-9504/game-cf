/* ===========================================================
   apps2.js —— 主要 UWP 应用（邮件 / 日历 / 天气 / 地图 / 音乐 /
                影视 / Xbox / Office 套件 / 联系人 / 相机 / 便笺 等）
   =========================================================== */

/* 通用 UWP 框架 */
function uwpFrame(cfg) {
  const c = cfg.dark ? '#fff' : '#1a1a1a';
  const nav = (cfg.nav || []).map(g => {
    if (g.g) return '<div class="nav-group">' + g.g + '</div>';
    return '<div class="nav-item' + (g.on ? ' on' : '') + '"><span class="ni">' + mdl2(g.i, 18, cfg.dark ? '#fff' : '#1a1a1a') + '</span>' + g.t + '</div>';
  }).join('');
  return '<div class="uwp' + (cfg.dark ? ' dark' : '') + '">' +
    '<div class="uwp-head"><button class="uwp-ham">' + mdl2('global-nav-button', 16, c) + '</button>' +
    '<span class="uwp-title">' + cfg.title + '</span>' + (cfg.head || '') + '</div>' +
    '<div class="uwp-body">' +
    (nav ? '<div class="uwp-nav' + (cfg.wide ? ' wide' : '') + '">' + nav + '</div>' : '') +
    '<div class="uwp-content" style="' + (cfg.pad || '') + '">' + cfg.content + '</div>' +
    '</div></div>';
}
window.uwpFrame = uwpFrame;
function uwpNavBind(body) {
  on(body, 'click', '.nav-item', (e, el) => {
    const box = el.closest('.uwp-nav');
    qa('.nav-item', box).forEach(x => x.classList.toggle('on', x === el));
  });
}
window.uwpNavBind = uwpNavBind;

/* 天气图标（Fluent UI System Icons 官方图标库） */
function wxIcon(kind, size) {
  size = size || 48;
  var M = {
    sun: ['sunny', '#ffb900'], partly: ['partly', '#f2a900'],
    cloud: ['cloudy', '#8f9aa3'], rain: ['rain', '#2b88d8'],
    snow: ['snow', '#4ea0e0'], storm: ['storm', '#7b68ee']
  };
  var m = M[kind] || M.partly;
  return uiIcon(m[0], size, m[1]);
}
window.wxIcon = wxIcon;

/* ===========================================================
   通用工具：定时器 / 媒体流 / 文件
   =========================================================== */
function liveTick(body, ms, fn) {
  const iv = setInterval(() => { if (!document.body.contains(body)) { clearInterval(iv); return; } fn(); }, ms);
  return iv;
}
function onBodyClose(el, fn) {
  let done = false;
  WM.on('change', () => { if (done || document.body.contains(el)) return; done = true; try { fn(); } catch (e) {} });
}
function stopStream(s) {
  if (!s) return;
  if (window.toy && typeof toy.stopMedia === 'function') { try { toy.stopMedia(s); } catch (e) {} }
  try { if (s.getTracks) s.getTracks().forEach(t => t.stop()); } catch (e) {}
}
async function getCameraStream(facing) {
  if (window.toy && typeof toy.requestCamera === 'function') {
    try { const r = await toy.requestCamera({ facingMode: facing || 'user' }); const s = (r && r.getTracks) ? r : (r && r.stream ? r.stream : r); if (s && s.getTracks) return s; } catch (e) {}
  }
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) return navigator.mediaDevices.getUserMedia({ video: { facingMode: facing || 'user' }, audio: false });
  throw new Error('media-unavailable');
}
async function getMicStream() {
  if (window.toy && typeof toy.requestMicrophone === 'function') {
    try { const r = await toy.requestMicrophone(); const s = (r && r.getTracks) ? r : (r && r.stream ? r.stream : r); if (s && s.getTracks) return s; } catch (e) {}
  }
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) return navigator.mediaDevices.getUserMedia({ audio: true });
  throw new Error('media-unavailable');
}
/* 向文件夹追加文件节点（占位内容，绝不写入大体积 base64） */
function addFileTo(folder, name, ext, content, sizeLabel) {
  folder.children = folder.children || [];
  const nm = uniqueName(folder.children, name, ext);
  const f = FILE(nm, ext, sizeLabel || '1 KB', nowStr(), content || '');
  folder.children.push(f);
  if (window.VFS) VFS.touch();
  return f;
}
function downloadUrl(url, filename) {
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
}
function pad2(n) { return String(n).padStart(2, '0'); }
function hhmm(d) { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
function isoDate(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function mmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + pad2(s % 60); }
/* 播放/暂停图标（Segoe MDL2 官方图标字体） */
function pauseGlyph(size, color, extra) {
  return mdl2('pause', size || 16, color || 'currentColor', extra || '');
}
window.pauseGlyph = pauseGlyph;
/* 轻量合成音：用于音乐 / 影视 / 游戏等应用的“真实发声” */
function audioCtx() {
  if (!audioCtx._ac) { try { audioCtx._ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx._ac = null; } }
  return audioCtx._ac;
}
function tone(freq, gain, dur, type) {
  const a = audioCtx(); if (!a) return;
  try {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    o.connect(g); g.connect(a.destination);
    const t = a.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.35));
    o.start(t); o.stop(t + (dur || 0.35) + 0.05);
  } catch (e) {}
}
window.audioCtx = audioCtx; window.tone = tone;

/* ===========================================================
   邮件
   =========================================================== */
APPS.mail = {
  title: '邮件', ic: 'mail', w: 1040, h: 680, single: true,
  render(body, api) {
    const DEFAULTS = [
      { f: 'Microsoft 帐户团队', s: '欢迎使用 Windows 10 邮件', p: '你的帐户已准备就绪。现在可以开始收发邮件了。', t: '09:24', unread: true, star: false, folder: 'inbox', body: '你好 Student：\n\n欢迎使用 Windows 10 自带的邮件应用。你的 Microsoft 帐户已成功登录，可以开始收发邮件、管理联系人和日历了。\n\n此致\nMicrosoft 帐户团队' },
      { f: 'Visual Studio 团队', s: '你的每周开发摘要', p: '本周你完成了 12 次提交，合并了 3 个拉取请求。', t: '08:10', unread: true, star: false, folder: 'inbox', body: '本周摘要：\n\n· 提交次数：12\n· 合并的拉取请求：3\n· 解决的议题：5\n\n继续保持！' },
      { f: 'TraeCode', s: '产品更新通知', p: '新版本已发布，包含性能改进与界面优化。', t: '昨天', unread: false, star: false, folder: 'inbox', body: '尊敬的用户：\n\nTraeCode 新版本现已发布。本次更新包含窗口渲染性能优化、界面细节调整以及若干问题修复。\n\n感谢你的支持。' },
      { f: '会议通知', s: '周三 14:00 项目评审', p: '地点：3 号会议室；请提前准备演示材料。', t: '周一', unread: false, star: true, folder: 'meeting', body: '各位好：\n\n本周三 14:00 将在 3 号会议室进行项目评审，请提前准备演示材料并于会前发送至邮箱。\n\n谢谢。' },
      { f: 'Bing 每日壁纸', s: '今日精选：秋日山谷', p: '查看今天的 Bing 每日壁纸。', t: '10/14', unread: false, star: false, folder: 'inbox', body: '今日 Bing 壁纸：秋日山谷。\n\n每日一张精选图片，让桌面焕然一新。' }
    ];
    const store = loadAppData('mail', null);
    let mails = (store && Array.isArray(store.mails) && store.mails.length) ? store.mails : DEFAULTS.map(m => Object.assign({}, m));
    mails.forEach((m, i) => { m.id = m.id || ('m' + i + Math.random().toString(36).slice(2, 5)); m.folder = m.folder || 'inbox'; m.star = !!m.star; m.unread = !!m.unread; });
    let folder = 'inbox', term = '', curId = mails[0] ? mails[0].id : 0;

    const NAV = [
      { k: 'inbox', t: '收件箱', i: 'mail' }, { k: 'star', t: '已加星标', i: 'favorite-star' },
      { k: 'sent', t: '已发送', i: 'send' }, { k: 'draft', t: '草稿', i: 'file-a-s-p-x' },
      { k: 'deleted', t: '已删除邮件', i: 'delete' }, { k: 'junk', t: '垃圾邮件', i: 'warning' },
      { g: '文件夹' }, { k: 'meeting', t: '会议记录', i: 'folder' }, { k: 'project', t: '项目资料', i: 'folder' }
    ];
    body.innerHTML = uwpFrame({
      title: '邮件',
      head: '<div class="st-search" style="max-width:320px;margin-left:20px">' + mdl2('search', 14, '#5f6368') + '<input class="ml-search" placeholder="搜索邮件"></div>' +
        '<button class="btn acc" data-act="newmail" style="margin-left:10px">' + mdl2('add', 14, '#fff') + '新建邮件</button>',
      nav: NAV,
      content: '<div class="ml-body"><div class="ml-list"></div><div class="ml-read"></div></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const list = q('.ml-list', body), read = q('.ml-read', body), search = q('.ml-search', body);
    const NAV_FOLDERS = NAV.filter(x => x.k);
    const navEls = qa('.uwp-nav .nav-item', body);

    function persist() {
      const small = mails.slice(0, 16).map(m => ({ id: m.id, f: m.f, s: m.s, p: String(m.p || '').slice(0, 80), t: m.t, unread: !!m.unread, star: !!m.star, folder: m.folder, body: String(m.body || '').slice(0, 240) }));
      saveAppData('mail', { mails: small });
    }
    function count(k) {
      if (k === 'inbox') return mails.filter(m => m.folder === 'inbox' && m.unread).length;
      if (k === 'star') return mails.filter(m => m.star && m.folder !== 'deleted').length;
      return mails.filter(m => m.folder === k).length;
    }
    function folderTitle() { const d = NAV_FOLDERS.find(x => x.k === folder); return (d && d.t) || '邮件'; }
    function findM(id) { return mails.find(m => m.id === id); }
    function paintNav() {
      navEls.forEach((el, i) => {
        const d = NAV_FOLDERS[i]; if (!d) return;
        el.dataset.folder = d.k;
        el.classList.toggle('on', d.k === folder);
        const c = count(d.k);
        el.innerHTML = '<span class="ni">' + mdl2(d.i, 18, '#1a1a1a') + '</span>' + d.t +
          (c ? '<span style="margin-left:auto;font-size:11px;color:#6a737b">' + c + '</span>' : '');
      });
      api.setTitle(folderTitle() + ' - 邮件');
    }
    function filtered() {
      let arr = mails.filter(m => folder === 'star' ? (m.star && m.folder !== 'deleted') : m.folder === folder);
      if (term) { const t = term.toLowerCase(); arr = arr.filter(m => (m.f + ' ' + m.s + ' ' + m.p + ' ' + (m.body || '')).toLowerCase().indexOf(t) >= 0); }
      return arr;
    }
    function renderList() {
      const arr = filtered();
      list.innerHTML = arr.length ? arr.map(m =>
        '<div class="ml-item" data-id="' + m.id + '"><div class="f">' +
        (m.star ? '<span style="margin-right:4px">' + mdl2('favorite-star', 12, '#e0a800') + '</span>' : '') +
        esc(m.f) + '<span class="tm">' + esc(m.t) + '</span></div>' +
        '<div class="s"' + (m.unread ? ' style="font-weight:600;color:#1a1a1a"' : '') + '>' + esc(m.s) + '</div>' +
        '<div class="p">' + esc(m.p) + '</div></div>').join('')
        : '<div style="padding:20px;color:#8a9099;font-size:12.5px">此文件夹为空</div>';
      paintNav();
      if (!arr.some(m => m.id === curId)) curId = arr.length ? arr[0].id : 0;
      qa('.ml-item', list).forEach(el => el.classList.toggle('on', el.dataset.id === String(curId)));
      showRead();
    }
    function showRead() {
      const m = findM(curId);
      if (!m) { read.innerHTML = '<div style="padding:30px;color:#8a9099">选择一封邮件以阅读</div>'; return; }
      read.innerHTML = '<h2>' + esc(m.s) + '</h2>' +
        '<div class="meta"><b>' + esc(m.f) + '</b> &lt;' + esc(m.f.replace(/\s/g, '').toLowerCase()) + '@example.com&gt;　' + esc(m.t) + '　收件人：我</div>' +
        String(m.body || '').split('\n').map(p => '<p>' + esc(p || ' ') + '</p>').join('') +
        '<div style="margin-top:18px;display:flex;gap:8px">' +
        '<button class="btn acc" data-act="reply">回复</button>' +
        '<button class="btn" data-act="fwd">转发</button>' +
        '<button class="btn" data-act="star">' + (m.star ? '取消星标' : '加星标') + '</button>' +
        '<button class="btn ghost" data-act="del">删除</button></div>';
    }
    function composeBox(mode, base) {
      const to = base ? base.f.replace(/\s/g, '').toLowerCase() + '@example.com' : '';
      const subj = base ? (mode === 'fwd' ? '转发：' : '回复：') + base.s : '';
      const bodyTxt = base ? (mode === 'fwd' ? '\n\n---------- 转发的邮件 ----------\n' + (base.body || '') : '\n\n> ' + (base.body || '').split('\n').join('\n> ')) : '';
      read.innerHTML = '<h2>新邮件</h2>' +
        '<div style="display:flex;flex-direction:column;gap:8px;max-width:640px">' +
        '<div style="display:flex;gap:8px;align-items:center"><span style="width:52px;font-size:12px;color:#6a737b">收件人</span>' +
        '<input class="ml-to" value="' + esc(to) + '" style="flex:1;height:30px;border:1px solid #d0d0d0;padding:0 8px;font-size:12.5px"></div>' +
        '<div style="display:flex;gap:8px;align-items:center"><span style="width:52px;font-size:12px;color:#6a737b">主题</span>' +
        '<input class="ml-subj" value="' + esc(subj) + '" style="flex:1;height:30px;border:1px solid #d0d0d0;padding:0 8px;font-size:12.5px"></div>' +
        '<textarea class="ml-text" style="height:220px;border:1px solid #d0d0d0;padding:8px;font-size:13px;font-family:inherit;resize:vertical">' + esc(bodyTxt) + '</textarea>' +
        '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn acc" data-act="send">发送</button>' +
        '<button class="btn" data-act="draft">存草稿</button><button class="btn ghost" data-act="cancel">取消</button></div></div>';
      const ta = q('.ml-text', read); if (ta) ta.focus();
    }
    function sendMail(asDraft) {
      const to = (q('.ml-to', read) || {}).value || '';
      const subj = (q('.ml-subj', read) || {}).value || '';
      const txt = (q('.ml-text', read) || {}).value || '';
      if (!asDraft && !to.trim()) { Shell.toast('邮件', '请填写收件人。', 'mail'); return; }
      const m = { id: 'm' + Math.random().toString(36).slice(2, 8), f: '我', s: subj || '(无主题)',
        p: (txt.split('\n')[0] || '').slice(0, 60), t: hhmm(), unread: false, star: false,
        folder: asDraft ? 'draft' : 'sent', body: txt.slice(0, 1200) };
      mails.unshift(m);
      if (mails.length > 16) mails.length = 16;
      curId = m.id;
      folder = asDraft ? 'draft' : 'sent';
      persist();
      Shell.toast('邮件', asDraft ? '已保存到草稿。' : '邮件已发送至 ' + esc(to) + '。', 'send');
      renderList();
    }
    function deleteMail(m) {
      if (m.folder === 'deleted') mails.splice(mails.indexOf(m), 1);
      else m.folder = 'deleted';
      m.unread = false;
      persist();
      Shell.toast('邮件', '邮件已删除。', 'delete');
      renderList();
    }
    on(list, 'click', '.ml-item', (e, el) => {
      curId = el.dataset.id;
      const m = findM(curId); if (m && m.unread) { m.unread = false; persist(); }
      renderList();
    });
    on(read, 'click', '[data-act]', (e, el) => {
      const act = el.dataset.act;
      if (act === 'send') return sendMail(false);
      if (act === 'draft') return sendMail(true);
      if (act === 'cancel') return showRead();
      const m = findM(curId); if (!m) return;
      if (act === 'reply') composeBox('reply', m);
      else if (act === 'fwd') composeBox('fwd', m);
      else if (act === 'star') { m.star = !m.star; persist(); renderList(); }
      else if (act === 'del') deleteMail(m);
    });
    on(body, 'click', '[data-act="newmail"]', () => composeBox('new'));
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => {
      if (!el.dataset.folder) return;
      folder = el.dataset.folder; term = ''; if (search) search.value = '';
      renderList();
    });
    if (search) { search.addEventListener('input', e => { term = e.target.value.trim(); renderList(); }); search.addEventListener('keydown', e => e.stopPropagation()); }
    renderList();
  }
};

/* ===========================================================
   日历
   =========================================================== */
APPS.calendar = {
  title: '日历', ic: 'calendar', w: 1000, h: 660, single: true,
  render(body, api) {
    const PAL = ['#0078d7', '#c0392b', '#107c10', '#8e44ad', '#e67e22', '#0a7c8a'];
    const todayKey = isoDate();
    const t = new Date();
    const DEF = {};
    DEF[isoDate(t)] = [{ t: '团队站会', c: '#0078d7' }];
    const d2 = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 2);
    const d5 = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 5);
    DEF[isoDate(d2)] = [{ t: '项目评审', c: '#c0392b' }, { t: '客户沟通', c: '#107c10' }];
    DEF[isoDate(d5)] = [{ t: '产品发布', c: '#8e44ad' }];
    const store = loadAppData('calendar', null);
    let events = (store && store.events && Object.keys(store.events).length) ? store.events : DEF;
    let vy = t.getFullYear(), vm = t.getMonth(), sel = todayKey, view = 'month';

    body.innerHTML = uwpFrame({
      title: '日历', wide: true,
      head: '<div style="margin-left:20px;display:flex;gap:8px;align-items:center">' +
        '<button class="btn" data-cv="today">今天</button>' +
        '<button class="btn acc" data-cv="new">新建事件</button>' +
        '<span style="width:12px"></span>' +
        '<button class="btn" data-view="month">月</button><button class="btn" data-view="week">周</button>' +
        '<button class="btn" data-view="day">日</button><button class="btn" data-view="agenda">日程</button></div>',
      nav: [
        { i: 'calendar', t: '日历', on: true }, { i: 'calendar-day', t: '日程' },
        { i: 'people', t: '生日日历' }, { g: '我的日历' },
        { i: 'checkbox', t: '个人', on: false }, { i: 'checkbox', t: '工作' }, { i: 'checkbox', t: '节假日' }
      ],
      content: '<div class="cal-body"><div class="cal-side"></div><div class="cal-month"></div></div>',
      pad: 'padding:0'
    });
    uwpNavBind(body);
    const side = q('.cal-side', body), monthEl = q('.cal-month', body);
    function persist() { saveAppData('calendar', { events: events }); }
    function dkey(y, m, day) { return y + '-' + pad2(m + 1) + '-' + pad2(day); }

    function sideHtml() {
      const first = new Date(vy, vm, 1).getDay(), days = new Date(vy, vm + 1, 0).getDate();
      let mini = '<div class="mini-cal"><div class="wd">日</div><div class="wd">一</div><div class="wd">二</div><div class="wd">三</div><div class="wd">四</div><div class="wd">五</div><div class="wd">六</div>';
      for (let i = 0; i < first; i++) mini += '<div class="d"></div>';
      for (let i = 1; i <= days; i++) {
        const k = dkey(vy, vm, i);
        const hk = (k === todayKey ? ' today' : '') + (k === sel ? ' sel' : '');
        const extra = (k === sel && k !== todayKey) ? 'background:#cce8ff;' : '';
        mini += '<div class="d' + hk + '" data-date="' + k + '" style="cursor:pointer;' + extra + '">' + i + '</div>';
      }
      mini += '</div>';
      return '<div class="cal-mhead"><span class="t" style="font-size:14px">' + vy + ' 年 ' + (vm + 1) + ' 月</span></div>' + mini +
        '<div class="uwp-h2" style="font-size:14px;margin:14px 0 8px">我的日历</div>' +
        ['#0078d7|个人', '#c0392b|工作', '#107c10|节假日'].map(s => { const a = s.split('|'); return '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;padding:4px 0"><span style="width:12px;height:12px;background:' + a[0] + '"></span>' + a[1] + '</div>'; }).join('');
    }
    function monthHtml() {
      const first = new Date(vy, vm, 1).getDay(), days = new Date(vy, vm + 1, 0).getDate();
      let mg = '';
      for (let i = 0; i < first; i++) mg += '<div class="cal-cell other"></div>';
      for (let i = 1; i <= days; i++) {
        const k = dkey(vy, vm, i), ev = events[k] || [];
        const shown = ev.slice(0, 3).map(e => '<div class="cal-ev" style="background:' + e.c + '">' + esc(e.t) + '</div>').join('');
        const more = ev.length > 3 ? '<div style="font-size:10.5px;color:#6a737b;margin-top:2px">+' + (ev.length - 3) + ' 项</div>' : '';
        mg += '<div class="cal-cell' + (k === todayKey ? ' today' : '') + (k === sel ? ' sel' : '') + '" data-date="' + k + '" style="cursor:pointer">' +
          '<div class="n">' + i + '</div>' + shown + more + '</div>';
      }
      const tail = (7 - ((first + days) % 7)) % 7;
      for (let i = 1; i <= tail; i++) mg += '<div class="cal-cell other"><div class="n">' + i + '</div></div>';
      return '<div class="cal-mg">' + ['日', '一', '二', '三', '四', '五', '六'].map(w => '<div class="cal-cell" style="min-height:0;background:#fafafa;font-weight:600">' + w + '</div>').join('') + mg + '</div>';
    }
    function dayHtml() {
      const arr = events[sel] || [];
      return '<div style="font-size:15px;font-weight:600;margin:4px 0 10px">' + sel + ' 的日程</div>' +
        (arr.length ? arr.map((ev, i) => '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #ececec;border-left:4px solid ' + ev.c + ';margin-bottom:6px">' +
          '<div style="flex:1"><div style="font-size:13px">' + esc(ev.t) + '</div><div style="font-size:11px;color:#8a9099">全天事件</div></div>' +
          '<button class="btn" data-edit="' + i + '">编辑</button><button class="btn ghost" data-del="' + i + '">删除</button></div>').join('')
          : '<div style="color:#8a9099;font-size:12.5px">当天暂无事件</div>') +
        '<button class="btn acc" data-add="' + sel + '" style="margin-top:10px">' + mdl2('add', 14, '#fff') + '新建事件</button>';
    }
    function weekHtml() {
      const base = new Date(sel.replace(/-/g, '/'));
      const start = new Date(base); start.setDate(base.getDate() - base.getDay());
      let h = '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">';
      for (let i = 0; i < 7; i++) {
        const day = new Date(start); day.setDate(start.getDate() + i);
        const k = isoDate(day), arr = events[k] || [];
        h += '<div class="cal-cell' + (k === todayKey ? ' today' : '') + '" data-date="' + k + '" style="cursor:pointer;min-height:130px">' +
          '<div class="n">' + '日一二三四五六'[i] + ' ' + (day.getMonth() + 1) + '/' + day.getDate() + '</div>' +
          arr.map(ev => '<div class="cal-ev" style="background:' + ev.c + '">' + esc(ev.t) + '</div>').join('') + '</div>';
      }
      return h + '</div>';
    }
    function agendaHtml() {
      const ks = Object.keys(events).filter(k => (events[k] || []).length).sort();
      if (!ks.length) return '<div style="color:#8a9099;font-size:12.5px">暂无事件</div>';
      return ks.map(k => '<div style="margin-bottom:14px"><div style="font-size:12.5px;font-weight:600;color:#0078d7">' + k + '</div>' +
        events[k].map(ev => '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;padding:3px 0"><span style="width:10px;height:10px;background:' + ev.c + '"></span>' + esc(ev.t) + '</div>').join('') + '</div>').join('');
    }
    function render() {
      side.innerHTML = sideHtml();
      const titles = { month: vy + ' 年 ' + (vm + 1) + ' 月', week: '周视图 · ' + sel, day: sel, agenda: '日程' };
      monthEl.innerHTML = '<div class="cal-mhead"><span class="t">' + titles[view] + '</span>' +
        '<span style="display:flex;gap:10px;align-items:center">' +
        '<span data-cv="today" style="cursor:pointer;font-size:12px;color:#0078d7">今天</span>' +
        '<span data-month="prev" style="cursor:pointer">' + mdl2('chevron-left', 14) + '</span>' +
        '<span data-month="next" style="cursor:pointer">' + mdl2('chevron-right', 14) + '</span></span></div>' +
        (view === 'month' ? monthHtml() : view === 'week' ? weekHtml() : view === 'day' ? dayHtml() : agendaHtml());
      qa('[data-view]', body).forEach(b => b.classList.toggle('acc', b.dataset.view === view));
      api.setTitle(titles[view] + ' - 日历');
    }
    function addEvent(k) {
      const title = prompt('事件标题', '新事件');
      if (!title) return;
      const c = PAL[(events[k] || []).length % PAL.length];
      (events[k] = events[k] || []).push({ t: title.slice(0, 40), c: c });
      persist(); view = 'day'; sel = k; render();
    }
    on(body, 'click', '[data-view]', (e, el) => { view = el.dataset.view; render(); });
    on(body, 'click', '[data-month]', (e, el) => {
      if (el.dataset.month === 'prev') { if (--vm < 0) { vm = 11; vy--; } } else { if (++vm > 11) { vm = 0; vy++; } }
      render();
    });
    on(body, 'click', '[data-cv]', (e, el) => {
      if (el.dataset.cv === 'new') return addEvent(sel);
      vy = t.getFullYear(); vm = t.getMonth(); sel = todayKey; render();
    });
    on(body, 'click', '[data-add]', (e, el) => addEvent(el.dataset.add));
    on(body, 'click', '[data-date]', (e, el) => { sel = el.dataset.date; const p = sel.split('-'); vy = +p[0]; vm = +p[1] - 1; render(); });
    on(body, 'click', '[data-del]', (e, el) => {
      const arr = events[sel] || []; arr.splice(+el.dataset.del, 1); persist(); render();
    });
    on(body, 'click', '[data-edit]', (e, el) => {
      const arr = events[sel] || []; const ev = arr[+el.dataset.edit]; if (!ev) return;
      const nt = prompt('修改事件标题', ev.t); if (nt == null) return;
      ev.t = nt.slice(0, 40); persist(); render();
    });
    render();
  }
};

/* ===========================================================
   天气
   =========================================================== */
APPS.weather = {
  title: '天气', ic: 'weather', w: 960, h: 660, single: true,
  render(body, api) {
    const CATALOG = [
      { n: '北京', c: '中国', t: 21, d: '晴', ic: 'sun', h: [22, 23, 23, 21, 19, 17], lo: 11, hi: 24, days: [['今天', 'sun', 11, 24], ['明天', 'partly', 13, 25], ['周三', 'cloud', 14, 23], ['周四', 'rain', 12, 19], ['周五', 'storm', 11, 18], ['周六', 'partly', 12, 22], ['周日', 'sun', 13, 24]] },
      { n: '上海', c: '中国', t: 24, d: '多云', ic: 'partly', h: [25, 26, 25, 24, 22, 21], lo: 18, hi: 27, days: [['今天', 'partly', 18, 27], ['明天', 'rain', 19, 25], ['周三', 'rain', 20, 24], ['周四', 'cloud', 19, 26], ['周五', 'sun', 20, 28], ['周六', 'sun', 21, 29], ['周日', 'partly', 20, 27]] },
      { n: '广州', c: '中国', t: 28, d: '雷阵雨', ic: 'storm', h: [29, 29, 28, 27, 26, 25], lo: 23, hi: 31, days: [['今天', 'storm', 23, 31], ['明天', 'storm', 24, 30], ['周三', 'rain', 24, 29], ['周四', 'cloud', 23, 31], ['周五', 'partly', 24, 32], ['周六', 'sun', 25, 33], ['周日', 'sun', 25, 33]] },
      { n: '深圳', c: '中国', t: 27, d: '多云', ic: 'partly', h: [28, 28, 27, 26, 25, 24], lo: 22, hi: 30, days: [['今天', 'partly', 22, 30], ['明天', 'rain', 23, 29], ['周三', 'cloud', 23, 30], ['周四', 'sun', 24, 31], ['周五', 'sun', 24, 32], ['周六', 'partly', 23, 31], ['周日', 'rain', 22, 28]] },
      { n: '成都', c: '中国', t: 18, d: '阴', ic: 'cloud', h: [19, 19, 18, 18, 17, 16], lo: 13, hi: 21, days: [['今天', 'cloud', 13, 21], ['明天', 'rain', 13, 20], ['周三', 'cloud', 12, 21], ['周四', 'partly', 13, 23], ['周五', 'sun', 14, 24], ['周六', 'cloud', 13, 22], ['周日', 'rain', 12, 19]] },
      { n: '杭州', c: '中国', t: 23, d: '小雨', ic: 'rain', h: [24, 24, 23, 22, 21, 20], lo: 17, hi: 26, days: [['今天', 'rain', 17, 26], ['明天', 'rain', 18, 24], ['周三', 'cloud', 18, 25], ['周四', 'partly', 17, 27], ['周五', 'sun', 18, 28], ['周六', 'sun', 19, 29], ['周日', 'cloud', 18, 26]] },
      { n: '西安', c: '中国', t: 19, d: '晴', ic: 'sun', h: [20, 21, 21, 19, 17, 15], lo: 9, hi: 23, days: [['今天', 'sun', 9, 23], ['明天', 'sun', 10, 24], ['周三', 'partly', 11, 22], ['周四', 'cloud', 10, 20], ['周五', 'rain', 9, 17], ['周六', 'cloud', 9, 19], ['周日', 'sun', 10, 22]] },
      { n: '香港', c: '中国', t: 29, d: '雷阵雨', ic: 'storm', h: [30, 30, 29, 28, 27, 26], lo: 24, hi: 32, days: [['今天', 'storm', 24, 32], ['明天', 'rain', 25, 31], ['周三', 'rain', 25, 30], ['周四', 'partly', 24, 32], ['周五', 'sun', 25, 33], ['周六', 'sun', 25, 33], ['周日', 'partly', 24, 31]] },
      { n: '伦敦', c: '英国', t: 12, d: '小雨', ic: 'rain', h: [12, 12, 11, 11, 10, 9], lo: 7, hi: 14, days: [['今天', 'rain', 7, 14], ['明天', 'cloud', 8, 15], ['周三', 'cloud', 8, 14], ['周四', 'rain', 7, 13], ['周五', 'partly', 7, 15], ['周六', 'sun', 8, 16], ['周日', 'cloud', 8, 15]] }
    ];
    const store = loadAppData('weather', null) || {};
    let shown = store.shown && store.shown.length ? store.shown.slice() : ['北京', '上海', '广州'];
    let unit = store.unit === 'F' ? 'F' : 'C';
    let view = store.view === 'daily' ? 'daily' : 'hourly';
    let favs = Array.isArray(store.favs) ? store.favs.slice() : [];
    let cur = Math.max(0, shown.indexOf(store.city || shown[0]));
    const cityOf = n => CATALOG.find(c => c.n === n);
    function persist() { saveAppData('weather', { shown: shown, unit: unit, view: view, favs: favs, city: shown[cur] }); }
    function T(v) { return unit === 'F' ? Math.round(v * 9 / 5 + 32) : v; }

    body.innerHTML = uwpFrame({
      title: '天气', dark: false,
      head: '<span class="spacer" style="flex:1"></span>' +
        '<button class="btn" data-w="unit">切换单位（当前 °' + unit + '）</button>' +
        '<button class="btn" data-w="hourly" style="margin-left:8px">每小时</button>' +
        '<button class="btn" data-w="daily" style="margin-left:6px">未来 7 天</button>',
      content: '<div class="wt-body"></div>',
      pad: 'padding:0'
    });
    const wt = q('.wt-body', body);
    function render() {
      const c = cityOf(shown[cur]) || CATALOG[0];
      const side = shown.map((n, i) => {
        const cc = cityOf(n); if (!cc) return '';
        const fav = favs.indexOf(n) >= 0;
        return '<div class="wt-city' + (i === cur ? ' on' : '') + '" data-i="' + i + '" style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
          '<div style="flex:1;min-width:0"><div class="n">' + esc(cc.n) + '</div><div class="c">' + esc(cc.c) + '　' + T(cc.t) + '°　' + esc(cc.d) + '</div></div>' +
          '<span data-fav="' + i + '" title="收藏" style="cursor:pointer">' + mdl2('favorite-star', 15, fav ? '#ffd45e' : 'rgba(255,255,255,.45)') + '</span></div>';
      }).join('') + '<div class="wt-city" data-w="add" style="opacity:.85;cursor:pointer">+ 添加城市</div>';
      const hourly = ['现在', '11时', '12时', '13时', '14时', '15时'].map((h, i) =>
        '<div class="wt-h"><div class="h">' + h + '</div>' + wxIcon(c.ic, 30) + '<div class="t">' + T(c.h[i]) + '°</div></div>').join('');
      const dayList = c.days.map(dd =>
        '<div class="wt-d"><span class="dd">' + dd[0] + '</span>' + wxIcon(dd[1], 26) +
        '<span style="width:40px;text-align:right">' + T(dd[2]) + '°</span><span class="bar"></span><span style="width:40px">' + T(dd[3]) + '°</span></div>').join('');
      wt.innerHTML = '<div class="wt-side">' + side + '</div>' +
        '<div class="wt-main"><div class="wt-now">' + wxIcon(c.ic, 84) +
        '<div><div class="wt-temp">' + T(c.t) + '°</div><div class="wt-desc">' + esc(c.d) + '　体感 ' + T(c.t + 1) + '°</div>' +
        '<div style="font-size:12.5px;opacity:.85;margin-top:6px">' + esc(c.n) + '　最高 ' + T(c.hi) + '° / 最低 ' + T(c.lo) + '°' + (favs.indexOf(c.n) >= 0 ? '　★ 已收藏' : '') + '</div></div></div>' +
        (view === 'hourly' ? '<div class="wt-hourly">' + hourly + '</div>'
          : '<div style="font-size:13px;margin-bottom:8px">未来 7 天</div><div class="wt-days">' + dayList + '</div>') +
        '<div style="margin-top:18px;font-size:11.5px;opacity:.7">数据城市数：' + shown.length + '　单位：°' + unit + '</div></div>';
      api.setTitle(c.n + ' - 天气');
    }
    on(wt, 'click', '[data-i]', (e, el) => { if (e.target.closest('[data-fav]')) return; cur = +el.dataset.i; persist(); render(); });
    on(wt, 'click', '[data-fav]', (e, el) => {
      const n = shown[+el.dataset.fav]; const i = favs.indexOf(n);
      if (i >= 0) favs.splice(i, 1); else favs.push(n);
      persist(); render();
    });
    on(wt, 'click', '[data-w="add"]', () => {
      const next = CATALOG.find(c => shown.indexOf(c.n) < 0);
      if (!next) { Shell.toast('天气', '没有更多可添加的城市了。', 'weather'); return; }
      shown.push(next.n); cur = shown.length - 1; persist(); render();
      Shell.toast('天气', '已添加城市：' + next.n, 'weather');
    });
    on(body, 'click', '[data-w="unit"]', () => { unit = unit === 'C' ? 'F' : 'C'; persist(); render(); renderHead(); });
    on(body, 'click', '[data-w="hourly"]', () => { view = 'hourly'; persist(); render(); });
    on(body, 'click', '[data-w="daily"]', () => { view = 'daily'; persist(); render(); });
    function renderHead() {
      const b = q('[data-w="unit"]', body); if (b) b.textContent = '切换单位（当前 °' + unit + '）';
      qa('[data-w="hourly"]', body).forEach(x => x.classList.toggle('acc', view === 'hourly'));
      qa('[data-w="daily"]', body).forEach(x => x.classList.toggle('acc', view === 'daily'));
    }
    render(); renderHead();
  }
};

/* ===========================================================
   地图
   =========================================================== */
/* ===========================================================
   APPS.maps —— 离线地图（Leaflet + 本地矢量边界，零外部网络请求）
   双击后渲染中国地图，可缩放/拖动、搜索内置地点、收藏、点击定位。
   所有数据与库均随项目本地打包，不访问任何外部域名。
   =========================================================== */
APPS.maps = {
  title: '地图', ic: 'maps', w: 1080, h: 720, single: true,
  render(body, api) {
    /* 内置地点（WGS84 经纬度），完全离线 */
    const POI = [
      { n: '天安门广场', d: '北京市东城区', lng: 116.3975, lat: 39.9087 },
      { n: '故宫博物院', d: '北京市东城区', lng: 116.3972, lat: 39.9163 },
      { n: '中关村', d: '北京市海淀区', lng: 116.3164, lat: 39.9824 },
      { n: '国贸 CBD', d: '北京市朝阳区', lng: 116.4604, lat: 39.9087 },
      { n: '北京南站', d: '北京市丰台区', lng: 116.3786, lat: 39.8654 },
      { n: '三里屯太古里', d: '北京市朝阳区', lng: 116.4550, lat: 39.9366 },
      { n: '奥林匹克公园', d: '北京市朝阳区', lng: 116.3905, lat: 40.0170 },
      { n: '颐和园', d: '北京市海淀区', lng: 116.2755, lat: 39.9999 },
      { n: '北京大学', d: '北京市海淀区', lng: 116.3103, lat: 40.0124 },
      { n: '王府井大街', d: '北京市东城区', lng: 116.4108, lat: 39.9148 },
      { n: '上海外滩', d: '上海市黄浦区', lng: 121.4903, lat: 31.2404 },
      { n: '广州塔', d: '广东省广州市', lng: 113.3245, lat: 23.1066 }
    ];
    const poiOf = n => POI.find(p => p.n === n);
    const store = loadAppData('maps', null) || {};
    let favs = (Array.isArray(store.favs) && store.favs.length) ? store.favs.slice() : ['天安门广场', '故宫博物院', '中关村'];
    let focus = poiOf(store.focus) ? store.focus : '天安门广场';
    let term = '';
    function persist() { saveAppData('maps', { favs: favs.slice(0, 12), focus: focus }); }
    function matches() { const t = term.toLowerCase(); return POI.filter(p => p.n.toLowerCase().indexOf(t) >= 0 || p.d.toLowerCase().indexOf(t) >= 0); }

    body.innerHTML = uwpFrame({
      title: '地图',
      head: '<div class="st-search" style="max-width:380px;margin-left:20px">' + mdl2('search', 14, '#5f6368') + '<input class="mp-input" placeholder="搜索内置地点（离线）"></div>',
      content: '<div class="mp-body">' +
        '<div class="mp-canvas"></div>' +
        '<div class="mp-search"></div>' +
        '<div class="mp-ctrl">' +
        [['refresh', 'reload', '复位视图'], ['target', 'locate', '定位到当前地点'], ['map-pin-solid', 'fav', '收藏/取消收藏当前地点']].map(g =>
          '<div class="c" data-act="' + g[1] + '" title="' + g[2] + '">' + mdl2(g[0], 16) + '</div>').join('') +
        '</div>' +
        '<div class="mp-zoom">' +
        '<div class="c" data-act="zin" title="放大">+</div>' +
        '<div class="c" data-act="zout" title="缩小">−</div>' +
        '</div>' +
        '<div class="mp-attrib">离线地图 · 边界数据：阿里云 DataV · 无需联网</div>' +
        '</div>',
      pad: 'padding:0;display:flex;flex-direction:column;overflow:hidden;'
    });
    const panel = q('.mp-search', body), input = q('.mp-input', body), mapEl = q('.mp-canvas', body);
    const warned = { no: false };
    function ensureLeaflet() { return !!(window.L && window.CHINA_GEOJSON); }
    if (!ensureLeaflet()) {
      mapEl.innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8a9099;font-size:13px">离线地图数据加载失败，请刷新重试。</div>';
    }

    /* ---- 初始化 Leaflet 地图（本地矢量，无瓦片/无外部请求）---- */
    let map = null, markerLayer = null, markers = {};
    if (ensureLeaflet()) {
      map = L.map(mapEl, {
        center: [35.8, 104.2], zoom: 4, minZoom: 3, maxZoom: 12,
        zoomControl: false, attributionControl: false, preferCanvas: true
      });
      L.tileLayer = function () { return { addTo() { return this; } }; }; // 双保险：禁用任何瓦片请求
      const geo = L.geoJSON(window.CHINA_GEOJSON, {
        style: () => ({ color: '#3b7ec4', weight: 1.1, opacity: 0.9, fillColor: '#dfeaf5', fillOpacity: 0.9 }),
        onEachFeature: (feature, layer) => {
          const name = feature.properties && feature.properties.name;
          if (name) layer.bindTooltip(name, { sticky: true, direction: 'top', className: 'mp-tip' });
        }
      }).addTo(map);
      markerLayer = L.layerGroup().addTo(map);
      POI.forEach(p => {
        const m = L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: 'mp-marker', html: '<span class="mp-dot"></span><span class="mp-lb">' + esc(p.n) + '</span>', iconSize: [10, 10], iconAnchor: [5, 5] })
        });
        m.bindTooltip('<b>' + esc(p.n) + '</b><br><span style="color:#8a9099;font-size:11px">' + esc(p.d) + '</span>', { direction: 'top', className: 'mp-tip' });
        m.on('click', () => { focus = p.n; persist(); paint(); });
        markers[p.n] = m;
        markerLayer.addLayer(m);
      });
      try { map.fitBounds(geo.getBounds(), { padding: [30, 30] }); } catch (e) {}
      setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 80);
    }

    function rowHtml(p, attr) {
      return '<div class="r" ' + attr + '="' + esc(p.n) + '" style="cursor:pointer"><span style="color:#0078d7">' + mdl2('map-pin-solid', 16, '#0078d7') + '</span><span style="flex:1">' + esc(p.n) + '</span><span style="font-size:11px;color:#8a9099">' + esc(p.d) + '</span><span style="color:' + (favs.indexOf(p.n) >= 0 ? '#e8a800' : '#ccc') + '">★</span></div>';
    }
    function paint() {
      let html;
      if (term) {
        const arr = matches();
        html = '<div class="r" style="font-size:13px;font-weight:600;background:#f5f5f5">搜索结果（' + arr.length + '）· 回车定位首个</div>' +
          (arr.length ? arr.map(p => rowHtml(p, 'data-res')).join('') : '<div class="r" style="color:#8a9099">未找到匹配的地点（共内置 ' + POI.length + ' 个地点）</div>');
      } else {
        html = '<div class="r" style="font-size:13px;font-weight:600;background:#f5f5f5">收藏地点（' + favs.length + '）</div>' +
          (favs.length ? favs.map(n => poiOf(n)).filter(Boolean).map(p => rowHtml(p, 'data-fav')).join('') : '<div class="r" style="color:#8a9099">暂无收藏</div>') +
          '<div class="r" style="color:#8a9099;font-size:11px">当前：' + esc(focus) + ' · 离线地图，无需联网</div>';
      }
      panel.innerHTML = html;
      panel.style.maxHeight = 'calc(100% - 24px)';
      panel.style.overflowY = 'auto';
      api.setTitle(focus + ' - 地图');
    }
    function locate(n) {
      const p = poiOf(n); if (!p || !map) return;
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 10), { duration: 0.6 });
      if (markers[n]) setTimeout(() => markers[n].openTooltip(), 650);
    }
    function go(n, msg) {
      const p = poiOf(n); if (!p) return;
      focus = n; term = ''; if (input) input.value = '';
      persist(); paint(); locate(n);
      if (msg) Shell.toast('地图', msg, 'map-pin');
    }
    function searchWeb(q) {
      q = (q || '').trim(); if (!q) return;
      Shell.toast('地图', '离线地图未收录“' + q + '”，可在搜索结果中查看内置地点。', 'search');
    }
    on(panel, 'click', '[data-fav]', (e, el) => go(el.dataset.fav, '已定位到' + el.dataset.fav));
    on(panel, 'click', '[data-res]', (e, el) => go(el.dataset.res, '已定位到' + el.dataset.res));
    on(body, 'click', '[data-act]', (e, el) => {
      const a = el.dataset.act;
      if (a === 'reload') { if (map) { try { map.fitBounds(L.geoJSON(window.CHINA_GEOJSON).getBounds(), { padding: [30, 30] }); } catch (e) {} } Shell.toast('地图', '视图已复位到全国。', 'refresh'); }
      else if (a === 'locate') { locate(focus); Shell.toast('地图', '已定位到：' + focus, 'map-pin'); }
      else if (a === 'fav') {
        const i = favs.indexOf(focus);
        if (i >= 0) { favs.splice(i, 1); Shell.toast('地图', '已取消收藏：' + focus, 'delete'); }
        else { favs.unshift(focus); favs = favs.slice(0, 12); Shell.toast('地图', '已收藏：' + focus, 'favorite'); }
        persist(); paint();
      }
      else if (a === 'zin') { if (map) map.zoomIn(); }
      else if (a === 'zout') { if (map) map.zoomOut(); }
    });
    if (input) {
      input.addEventListener('input', e => { term = e.target.value.trim(); paint(); });
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { const arr = matches(); if (arr.length) go(arr[0].n, '已定位到' + arr[0].n); else searchWeb(term); }
      });
    }
    paint();
    if (map) locate(focus);
  }
};

/* ===========================================================
   Groove 音乐
   =========================================================== */
function coverArt(a, b, glyph) {
  const id = 'cv' + Math.random().toString(36).slice(2, 7);
  return '<svg viewBox="0 0 200 200"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs>' +
    '<rect width="200" height="200" fill="url(#' + id + ')"/>' +
    '<g transform="translate(68 68)" fill="#fff" opacity=".92"><g transform="scale(' + (64 / 2048) + ')">' +
    ((window.MDL2.icons[glyph] || { body: '' }).body) + '</g></g></svg>';
}
window.coverArt = coverArt;

APPS.groove = {
  title: 'Groove 音乐', ic: 'music', w: 1020, h: 680, cls: 'app-groove', barBg: '#1b1b1b', barFg: '#fff', single: true,
  render(body, api) {
    const ALBUMS = [
      { t: 'Sunrise', a: 'Ambient Works', c1: '#ff9a3c', c2: '#e8447a', g: 'brightness', tracks: [['Sunrise', 225], ['Dawn', 252], ['Morning Light', 188]] },
      { t: 'Blue Sky', a: 'The Clouds', c1: '#4aa3e8', c2: '#1e5fa8', g: 'world', tracks: [['Blue Sky', 208], ['High Pressure', 231], ['Clear Air', 199]] },
      { t: 'Night Drive', a: 'Neon City', c1: '#5b2c9c', c2: '#c0396b', g: 'clock', tracks: [['Night Drive', 244], ['Neon Lights', 219], ['Midnight', 268]] },
      { t: 'Forest', a: 'Nature Sounds', c1: '#2e9e5b', c2: '#1f6b3a', g: 'globe', tracks: [['Forest', 236], ['River', 241], ['Birdsong', 187]] },
      { t: 'Hero', a: 'Windows Sessions', c1: '#0a86e0', c2: '#0a4f8a', g: 'flag', tracks: [['Hero', 231], ['Journey', 262], ['Victory', 205]] },
      { t: 'Focus', a: 'Deep Work', c1: '#e0a800', c2: '#c0392b', g: 'lightbulb', tracks: [['Focus', 300], ['Flow', 285], ['Deep Work', 244]] },
      { t: 'Retro', a: 'Synthwave', c1: '#d94f4f', c2: '#3a1f5c', g: 'headset', tracks: [['Retro', 214], ['Arcade', 226], ['Vapor', 250]] },
      { t: 'Calm', a: 'Piano Solo', c1: '#7a8fa6', c2: '#3a4a58', g: 'music-note', tracks: [['Calm', 279], ['Quiet Room', 301], ['Lullaby', 246]] }
    ];
    const VIEWS = [['home', '为你推荐'], ['music-note', '我的音乐'], ['favorite-star', '收藏夹'], ['library', '播放列表'], ['download', '已购买'], ['search', '电台']];
    const MEL = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const store = loadAppData('groove', null) || {};
    let view = store.view || '为你推荐';
    let cur = (typeof store.cur === 'number') ? Math.min(ALBUMS.length - 1, Math.max(0, store.cur)) : 0;
    let ti = (typeof store.ti === 'number') ? store.ti : 0;
    let playing = false, pos = 0, beat = -1;
    let vol = (typeof store.vol === 'number') ? store.vol : 0.6, muted = !!store.muted;
    let favs = Array.isArray(store.favs) ? store.favs.slice() : ['Sunrise', 'Calm'];
    const alb = () => ALBUMS[cur];
    const trk = () => alb().tracks[Math.min(ti, alb().tracks.length - 1)];
    const dur = () => trk()[1];
    function persist() { saveAppData('groove', { view: view, cur: cur, ti: ti, vol: vol, muted: muted, favs: favs.slice(0, 12) }); }
    function volIcon() { if (muted || vol <= 0) return 'volume-0'; if (vol < 0.35) return 'volume-1'; if (vol < 0.7) return 'volume-2'; return 'volume-3'; }
    function playSound() { if (muted || vol <= 0) return; tone(MEL[(beat + cur * 3 + ti) % MEL.length], 0.04 + vol * 0.09, 0.32, 'sine'); }

    body.innerHTML =
      '<div class="uwp dark" style="background:#1b1b1b">' +
        '<div class="uwp-head">' + mdl2('global-nav-button', 16, '#fff') + '<span class="uwp-title">Groove 音乐</span>' +
        '<span class="spacer" style="flex:1"></span>' + mdl2('search', 16, '#fff') + '</div>' +
        '<div class="uwp-body"><div class="uwp-nav">' +
        VIEWS.map((n, i) => '<div class="nav-item' + (i === 0 ? ' on' : '') + '" data-view="' + n[1] + '"><span class="ni">' + mdl2(n[0], 18, '#fff') + '</span>' + n[1] + '</div>').join('') +
        '</div><div class="uwp-content" style="padding:0"><div class="gv-view"></div></div></div>' +
        '<div class="gv-bar"></div>' +
      '</div>';
    uwpNavBind(body);
    const viewEl = q('.gv-view', body), barEl = q('.gv-bar', body), navEls = qa('.uwp-nav .nav-item', body);

    function cardHtml(a, i, showFav) {
      return '<div class="gv-card" data-album="' + i + '"><div class="cv">' + coverArt(a.c1, a.c2, a.g) + '</div>' +
        '<div class="n">' + esc(a.t) + '</div><div class="a">' + esc(a.a) +
        (showFav ? '　<span data-favalb="' + i + '" title="收藏" style="cursor:pointer">' + mdl2('favorite-star', 12, favs.indexOf(a.t) >= 0 ? '#ffd45e' : 'rgba(255,255,255,.4)') + '</span>' : '') + '</div></div>';
    }
    function renderView() {
      if (view === '为你推荐') {
        viewEl.innerHTML =
          '<div class="gv-hero"><div class="cov">' + coverArt(alb().c1, alb().c2, alb().g) + '</div>' +
          '<div><div class="t">Windows 10 精选歌单</div><div class="s">为你精心挑选的 ' + ALBUMS.length + ' 张专辑 · 共 ' + ALBUMS.reduce((n, a) => n + a.tracks.length, 0) + ' 首</div>' +
          '<button class="btn acc" data-playall="1" style="margin-top:12px">' + mdl2('play', 14, '#fff') + '播放全部</button></div></div>' +
          '<div class="uwp-h2" style="padding:0 26px;margin-top:0">专辑</div>' +
          '<div class="gv-grid">' + ALBUMS.map((a, i) => cardHtml(a, i, true)).join('') + '</div>';
      } else if (view === '我的音乐') {
        viewEl.innerHTML = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">我的音乐（全部曲目）</div>' +
          '<div class="gv-grid">' + ALBUMS.map((a, ai) => a.tracks.map((t, k) =>
            '<div class="gv-card" data-track="' + ai + ':' + k + '"><div class="cv">' + coverArt(a.c1, a.c2, a.g) + '</div>' +
            '<div class="n">' + esc(t[0]) + '</div><div class="a">' + esc(a.t) + '　' + mmss(t[1]) + '</div></div>').join('')).join('') + '</div>';
      } else if (view === '收藏夹') {
        const al = ALBUMS.filter(a => favs.indexOf(a.t) >= 0);
        viewEl.innerHTML = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">收藏夹（' + al.length + ' 张专辑）</div>' +
          (al.length ? '<div class="gv-grid">' + al.map(a => cardHtml(a, ALBUMS.indexOf(a), true)).join('') + '</div>'
                     : '<div style="padding:0 26px;color:#b6c0c8;font-size:12.5px">还没有收藏专辑，点击专辑下方的星标即可收藏。</div>');
      } else if (view === '播放列表') {
        const PL = [['晨间唤醒', 0], ['工作专注', 5], ['夜间驾驶', 2], ['放松时刻', 7], ['运动能量', 6]];
        viewEl.innerHTML = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">播放列表</div><div class="gv-grid">' +
          PL.map(p => '<div class="gv-card" data-pl="' + p[1] + '"><div class="cv">' + coverArt(ALBUMS[p[1]].c1, ALBUMS[p[1]].c2, ALBUMS[p[1]].g) + '</div>' +
          '<div class="n">' + p[0] + '</div><div class="a">' + ALBUMS[p[1]].tracks.length + ' 首 · 点击播放</div></div>').join('') + '</div>';
      } else if (view === '已购买') {
        const idx = [4, 0, 7, 1];
        viewEl.innerHTML = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">已购买</div><div class="gv-grid">' +
          idx.map(i => cardHtml(ALBUMS[i], i, false)).join('') + '</div>';
      } else {
        const RD = [['都市摇滚电台', 'Rock'], ['深夜爵士', 'Jazz'], ['电子脉搏', 'Electronic'], ['古典花园', 'Classical'], ['乡村之路', 'Country']];
        viewEl.innerHTML = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">电台</div><div class="gv-grid">' +
          RD.map((r, i) => '<div class="gv-card" data-radio="' + i + '"><div class="cv">' + coverArt(['#c0392b', '#0a86e0', '#8e44ad', '#107c10', '#e67e22'][i % 5], '#1b1b1b', 'world') + '</div>' +
          '<div class="n">' + r[0] + '</div><div class="a">' + r[1] + ' · 直播</div></div>').join('') + '</div>';
      }
      navEls.forEach(el => el.classList.toggle('on', el.dataset.view === view));
    }
    function renderBar() {
      const a = alb(), t = trk();
      barEl.innerHTML = '<div class="art">' + coverArt(a.c1, a.c2, a.g) + '</div>' +
        '<div class="pn">' + esc(t[0]) + '<div class="s">' + esc(a.a) + '</div></div>' +
        '<div class="ctrl"><div class="c" data-md="prev" title="上一首">' + mdl2('previous', 16, '#fff') + '</div>' +
        '<div class="c play" data-md="toggle" title="播放/暂停">' + (playing ? pauseGlyph(16, '#1b1b1b') : mdl2('play', 16, '#1b1b1b')) + '</div>' +
        '<div class="c" data-md="next" title="下一首">' + mdl2('next', 16, '#fff') + '</div></div>' +
        '<div class="gv-prog"><span class="tcur">' + mmss(pos) + '</span>' +
        '<div class="bar" data-seek="1" title="拖动/点击跳转" style="cursor:pointer"><i style="width:' + Math.min(100, pos / dur() * 100) + '%"></i></div>' +
        '<span class="ttot">' + mmss(dur()) + '</span>' +
        '<span data-mute="1" title="静音" style="cursor:pointer">' + mdl2(volIcon(), 16, '#fff') + '</span>' +
        '<input class="gv-vol" type="range" min="0" max="100" value="' + Math.round(vol * 100) + '" title="音量" style="width:66px"></div>';
    }
    function tick() {
      if (playing) {
        pos += 0.25;
        if (pos >= dur()) { nextTrack(); return; }
        const b = Math.floor(pos / 0.75);
        if (b !== beat) { beat = b; playSound(); }
      }
      const fi = q('.gv-prog .bar i', barEl); if (fi) fi.style.width = Math.min(100, pos / dur() * 100) + '%';
      const tc = q('.gv-prog .tcur', barEl); if (tc) tc.textContent = mmss(pos);
      const tt = q('.gv-prog .ttot', barEl); if (tt) tt.textContent = mmss(dur());
    }
    function togglePlay() { playing = !playing; if (playing) { audioCtx(); beat = -1; } renderBar(); }
    function nextTrack() { const list = alb().tracks; ti = (ti + 1) % list.length; if (ti === 0) cur = (cur + 1) % ALBUMS.length; pos = 0; beat = -1; persist(); renderBar(); renderView(); }
    function prevTrack() { const list = alb().tracks; if (pos > 3) { pos = 0; beat = -1; } else { ti = (ti - 1 + list.length) % list.length; if (ti === list.length - 1) cur = (cur - 1 + ALBUMS.length) % ALBUMS.length; pos = 0; beat = -1; } persist(); renderBar(); renderView(); }
    function playAlbum(i, p) { cur = i; ti = 0; pos = 0; beat = -1; playing = p !== false; if (playing) audioCtx(); persist(); renderBar(); renderView(); }
    function playTrack(ai, k) { cur = ai; ti = k; pos = 0; beat = -1; playing = true; audioCtx(); persist(); renderBar(); renderView(); Shell.toast('Groove 音乐', '正在播放：' + alb().tracks[ti][0], 'music-note'); }

    on(viewEl, 'click', '[data-favalb]', (e, el) => {
      e.stopPropagation();
      const a = ALBUMS[+el.dataset.favalb]; const i = favs.indexOf(a.t);
      if (i >= 0) favs.splice(i, 1); else favs.push(a.t);
      persist(); renderView();
    });
    on(viewEl, 'click', '[data-album]', (e, el) => {
      if (e.target.closest('[data-favalb]')) return;
      const i = +el.dataset.album; playAlbum(i, true);
      Shell.toast('Groove 音乐', '正在播放专辑：' + ALBUMS[i].t, 'music-note');
    });
    on(viewEl, 'click', '[data-track]', (e, el) => { const p = el.dataset.track.split(':'); playTrack(+p[0], +p[1]); });
    on(viewEl, 'click', '[data-pl]', (e, el) => { playAlbum(+el.dataset.pl, true); Shell.toast('Groove 音乐', '播放列表开始播放。', 'music-note'); });
    on(viewEl, 'click', '[data-radio]', (e, el) => { cur = (+el.dataset.radio) % ALBUMS.length; ti = 0; pos = 0; beat = -1; playing = true; audioCtx(); persist(); renderBar(); renderView(); Shell.toast('Groove 音乐', '已切换到电台并开始播放。', 'world'); });
    on(viewEl, 'click', '[data-playall]', () => { playAlbum(0, true); Shell.toast('Groove 音乐', '开始播放全部曲目。', 'music-note'); });
    on(barEl, 'click', '[data-md]', (e, el) => { const m = el.dataset.md; if (m === 'toggle') togglePlay(); else if (m === 'next') nextTrack(); else if (m === 'prev') prevTrack(); });
    on(barEl, 'click', '[data-seek]', (e, el) => { const r = el.getBoundingClientRect(); const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); pos = ratio * dur(); beat = -1; tick(); });
    on(barEl, 'click', '[data-mute]', () => { muted = !muted; persist(); renderBar(); Shell.toast('Groove 音乐', muted ? '已静音。' : '已取消静音。', volIcon()); });
    on(barEl, 'input', '.gv-vol', (e, el) => {
      vol = +el.value / 100; if (vol > 0) muted = false; persist();
      const vv = q('[data-mute]', barEl); if (vv) vv.innerHTML = mdl2(volIcon(), 16, '#fff');
    });
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => { if (!el.dataset.view) return; view = el.dataset.view; persist(); renderView(); });

    renderBar(); renderView();
    liveTick(body, 250, tick);
    api.setTitle('Groove 音乐');
  }
};

/* ===========================================================
   电影和电视
   =========================================================== */
APPS.movies = {
  title: '电影和电视', ic: 'movies', w: 1040, h: 680, cls: 'app-movies', barBg: '#1b1b1b', barFg: '#fff', single: true,
  render(body, api) {
    const FILMS = [
      { t: '星际旅程', g: '科幻', sec: 7680, c1: '#1a2a6c', c2: '#2b5876', gl: 'world', year: 2024, rating: 8.6, desc: '一支探险队穿越虫洞，寻找人类的新家园。' },
      { t: '深海奇缘', g: '冒险', sec: 6360, c1: '#0a4f8a', c2: '#1fb6d6', gl: 'compass-n-w', year: 2023, rating: 7.9, desc: '深潜器在马里亚纳海沟发现了意想不到的生机。' },
      { t: '城市之光', g: '剧情', sec: 6720, c1: '#3a1f5c', c2: '#c0396b', gl: 'map-pin-solid', year: 2022, rating: 8.1, desc: '一位夜班出租车司机与乘客们的都市故事。' },
      { t: '荒野之心', g: '纪录', sec: 5400, c1: '#2e7d32', c2: '#8bc34a', gl: 'map-directions', year: 2025, rating: 9.0, desc: '穿越国家公园，记录野生动物的四季迁徙。' },
      { t: '时空旅人', g: '悬疑', sec: 8100, c1: '#5b2c9c', c2: '#3a1f5c', gl: 'clock', year: 2024, rating: 8.3, desc: '物理学家在时间循环中寻找破解困局的关键。' },
      { t: '音乐之声', g: '音乐', sec: 7080, c1: '#e0a800', c2: '#d94f4f', gl: 'music-note', year: 2021, rating: 7.7, desc: '一支素人乐队登上城市舞台的追梦历程。' },
      { t: '英雄归来', g: '动作', sec: 8520, c1: '#0a86e0', c2: '#0a4f8a', gl: 'flag', year: 2025, rating: 7.5, desc: '退役特工被迫重返战场，守护最后的家园。' },
      { t: '静夜思', g: '文艺', sec: 6000, c1: '#4b5560', c2: '#1f2b38', gl: 'photo-2', year: 2023, rating: 8.8, desc: '小镇画家在夜色中追寻记忆与远方。' }
    ];
    const NAV = [['video', '影片'], ['play', '继续观看'], ['library', '我的影片'], ['download', '已下载'], ['favorite-star', '收藏']];
    const store = loadAppData('movies', null) || {};
    let view = store.view || '影片';
    let cur = (typeof store.cur === 'number') ? Math.min(FILMS.length - 1, Math.max(0, store.cur)) : 0;
    let favs = Array.isArray(store.favs) ? store.favs.slice() : [0, 4];
    let prog = (store.prog && typeof store.prog === 'object') ? store.prog : {};
    let term = '', playerOpen = false, playing = false, pos = 0, mark = 0;
    function persist() { saveAppData('movies', { view: view, cur: cur, favs: favs.slice(0, 12), prog: prog }); }
    function dTxt(sec) { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return (h ? h + 'h ' : '') + m + 'm'; }
    const durs = FILMS.map(f => dTxt(f.sec));

    body.innerHTML =
      '<div class="uwp dark" style="background:#1b1b1b">' +
        '<div class="uwp-head">' + mdl2('global-nav-button', 16, '#fff') + '<span class="uwp-title">电影和电视</span>' +
        '<div class="st-search" style="max-width:260px;margin-left:16px;background:rgba(255,255,255,.13)">' + mdl2('search', 14, '#cfd8e0') + '<input class="mv-input" placeholder="搜索影片" style="color:#fff"></div>' +
        '<span class="spacer" style="flex:1"></span>' + mdl2('more', 16, '#fff') + '</div>' +
        '<div class="uwp-body"><div class="uwp-nav">' +
        NAV.map((n, i) => '<div class="nav-item' + (i === 0 ? ' on' : '') + '" data-view="' + n[1] + '"><span class="ni">' + mdl2(n[0], 18, '#fff') + '</span>' + n[1] + '</div>').join('') +
        '</div><div class="uwp-content" style="padding:0"><div class="mv-view"></div></div></div></div>';
    uwpNavBind(body);
    const viewEl = q('.mv-view', body), input = q('.mv-input', body), navEls = qa('.uwp-nav .nav-item', body);

    function listFor() {
      const t = term.toLowerCase();
      let arr = FILMS.map((f, i) => ({ f: f, i: i }));
      if (view === '继续观看') arr = arr.filter(x => (prog[x.i] || 0) > 0 && (prog[x.i] || 0) < x.f.sec - 5);
      else if (view === '我的影片') arr = arr.filter(x => [0, 1, 2, 3, 5, 6, 7].indexOf(x.i) >= 0);
      else if (view === '已下载') arr = arr.filter(x => [0, 3, 5].indexOf(x.i) >= 0);
      else if (view === '收藏') arr = arr.filter(x => favs.indexOf(x.i) >= 0);
      if (t) arr = arr.filter(x => (x.f.t + ' ' + x.f.g).toLowerCase().indexOf(t) >= 0);
      return arr;
    }
    function cardHtml(i) {
      const f = FILMS[i], p = prog[i] || 0, fav = favs.indexOf(i) >= 0;
      return '<div class="mv-card" data-film="' + i + '" style="cursor:pointer"><div class="pv">' + coverArt(f.c1, f.c2, f.gl) + '</div>' +
        '<div class="t">' + esc(f.t) + '</div><div class="s">' + f.g + ' · ' + durs[i] + (p ? '　已看 ' + Math.round(p / f.sec * 100) + '%' : '') + '</div>' +
        '<div style="font-size:11px;margin-top:2px;cursor:pointer" data-fav="' + i + '">' + mdl2('favorite-star', 12, fav ? '#ffd45e' : 'rgba(255,255,255,.4)') + '</div></div>';
    }
    function heroHtml() {
      const f = FILMS[cur], fav = favs.indexOf(cur) >= 0;
      return '<div class="gv-hero" style="background:linear-gradient(120deg,' + f.c2 + ',' + f.c1 + ')">' +
        '<div class="cov" style="width:140px;height:200px">' + coverArt(f.c1, f.c2, f.gl) + '</div>' +
        '<div><div class="t">' + esc(f.t) + '</div><div class="s">' + f.g + ' · ' + durs[cur] + ' · 4K UHD　评分 ' + f.rating + '</div>' +
        '<div style="font-size:12.5px;opacity:.8;margin-top:8px;max-width:420px">' + esc(f.desc) + '</div>' +
        '<div style="margin-top:12px;display:flex;gap:8px">' +
        '<button class="btn acc" data-act="play">' + mdl2('play', 14, '#fff') + '播放</button>' +
        '<button class="btn" data-act="pick">' + mdl2('favorite-star', 14) + (fav ? '取消收藏' : '加入收藏') + '</button></div></div></div>';
    }
    function playerHtml() {
      const f = FILMS[cur];
      const btn = playing ? pauseGlyph(18, '#fff') : mdl2('play', 18, '#fff');
      return '<div style="padding:18px 26px">' +
        '<div style="display:flex;gap:16px;align-items:flex-start">' +
        '<div style="width:132px;height:196px;flex:none">' + coverArt(f.c1, f.c2, f.gl) + '</div>' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:600">' + esc(f.t) + '</div>' +
        '<div style="font-size:12.5px;opacity:.8;margin:6px 0">' + f.g + ' · ' + durs[cur] + ' · ' + f.year + ' · 评分 ' + f.rating + '</div>' +
        '<div style="font-size:12.5px;opacity:.75;max-width:520px">' + esc(f.desc) + '</div></div></div>' +
        '<div style="margin-top:16px;height:240px;background:#000;border:1px solid #333;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden">' +
        '<div style="position:absolute;inset:0;opacity:.45">' + coverArt(f.c1, f.c2, f.gl) + '</div>' +
        '<div style="position:relative;text-align:center">' +
        '<button class="btn acc" data-pact="toggle" style="border-radius:50%;width:56px;height:56px;justify-content:center;padding:0;font-size:0">' + btn + '</button>' +
        '<div style="font-size:11.5px;opacity:.85;margin-top:10px">' + (playing ? '正在播放' : '已暂停') + ' · 模拟高清播放</div></div></div>' +
        '<div class="gv-prog" style="margin-top:12px;font-size:11.5px">' +
        '<span class="mp-tcur">' + mmss(pos) + '</span>' +
        '<div class="bar" data-pseek="1" style="flex:1;height:6px;background:rgba(255,255,255,.22);cursor:pointer"><i style="display:block;height:100%;width:' + (pos / f.sec * 100) + '%;background:#fff"></i></div>' +
        '<span>' + mmss(f.sec) + '</span></div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
        '<button class="btn" data-pact="back">' + mdl2('back', 14) + '返回</button>' +
        '<button class="btn" data-pact="restart">' + mdl2('rewind', 14) + '重新开始</button>' +
        '<button class="btn ghost" data-pact="next">' + mdl2('next', 14) + '下一部</button></div></div>';
    }
    function renderView() {
      navEls.forEach(el => el.classList.toggle('on', el.dataset.view === view));
      if (playerOpen) { viewEl.innerHTML = playerHtml(); api.setTitle(FILMS[cur].t + ' - 电影和电视'); return; }
      const arr = listFor();
      let html = heroHtml();
      if (view === '继续观看') html += '<div class="uwp-h2" style="padding:0 26px">继续观看（' + arr.length + '）</div>';
      else html += '<div class="uwp-h2" style="padding:0 26px">' + view + '（' + arr.length + '）</div>';
      html += arr.length ? '<div class="mv-grid">' + arr.map(x => cardHtml(x.i)).join('') + '</div>'
                         : '<div style="padding:0 26px 26px;color:#b6c0c8;font-size:12.5px">此分类下暂无影片。</div>';
      viewEl.innerHTML = html;
      api.setTitle(FILMS[cur].t + ' - 电影和电视');
    }
    function tick() {
      if (!playerOpen || !playing) return;
      const f = FILMS[cur];
      pos += 4;
      if (pos >= f.sec) { pos = f.sec; playing = false; prog[cur] = 0; persist(); renderView(); Shell.toast('电影和电视', '播放结束：' + f.t, 'video'); return; }
      prog[cur] = pos;
      const fi = q('.gv-prog .bar i', viewEl); if (fi) fi.style.width = (pos / f.sec * 100) + '%';
      const tc = q('.mp-tcur', viewEl); if (tc) tc.textContent = mmss(pos);
      if (Math.floor(pos / 60) !== mark) { mark = Math.floor(pos / 60); tone(300 + (mark % 6) * 70, 0.03, 0.22, 'triangle'); }
    }
    function openPlayer() { playerOpen = true; playing = true; pos = Math.min(prog[cur] || 0, FILMS[cur].sec - 1); mark = Math.floor(pos / 60); audioCtx(); persist(); renderView(); }

    on(viewEl, 'click', '[data-film]', (e, el) => {
      if (e.target.closest('[data-fav]')) return;
      cur = +el.dataset.film; playerOpen = false; persist(); renderView();
      Shell.toast('电影和电视', '已选择：' + FILMS[cur].t, 'video');
    });
    on(viewEl, 'click', '[data-fav]', (e, el) => {
      e.stopPropagation();
      const i = +el.dataset.fav, k = favs.indexOf(i);
      if (k >= 0) favs.splice(k, 1); else favs.push(i);
      persist(); renderView();
    });
    on(viewEl, 'click', '[data-act="play"]', () => openPlayer());
    on(viewEl, 'click', '[data-act="pick"]', () => {
      const k = favs.indexOf(cur); if (k >= 0) favs.splice(k, 1); else favs.push(cur);
      persist(); renderView(); Shell.toast('电影和电视', k >= 0 ? '已取消收藏。' : '已加入收藏。', 'favorite-star');
    });
    on(viewEl, 'click', '[data-pact]', (e, el) => {
      const a = el.dataset.pact;
      if (a === 'back') { playerOpen = false; playing = false; persist(); renderView(); }
      else if (a === 'toggle') { playing = !playing; if (playing) audioCtx(); renderView(); }
      else if (a === 'restart') { pos = 0; mark = 0; playing = true; audioCtx(); renderView(); }
      else if (a === 'next') { cur = (cur + 1) % FILMS.length; openPlayer(); }
    });
    on(viewEl, 'click', '[data-pseek]', (e, el) => {
      const r = el.getBoundingClientRect(); const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      pos = ratio * FILMS[cur].sec; mark = Math.floor(pos / 60); persist();
      const fi = q('.gv-prog .bar i', viewEl); if (fi) fi.style.width = (pos / FILMS[cur].sec * 100) + '%';
      const tc = q('.mp-tcur', viewEl); if (tc) tc.textContent = mmss(pos);
    });
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => { if (!el.dataset.view) return; view = el.dataset.view; playerOpen = false; playing = false; persist(); renderView(); });
    if (input) {
      input.addEventListener('input', e => { term = e.target.value.trim(); renderView(); });
      input.addEventListener('keydown', e => e.stopPropagation());
    }
    renderView();
    liveTick(body, 250, tick);
    onBodyClose(body, () => { persist(); });
    api.setTitle('电影和电视');
  }
};

/* ===========================================================
   Xbox
   =========================================================== */
APPS.xbox = {
  title: 'Xbox', ic: 'xbox', w: 1040, h: 680, cls: 'app-xbox', barBg: '#0e3d0e', barFg: '#fff', single: true,
  render(body, api) {
    const GAMES = [
      { t: 'Forza Horizon 5', g: '赛车', inst: true, c1: '#0a6b2e', c2: '#8bc34a', gl: 'map-directions', ach: 42, price: '', size: '68 GB' },
      { t: 'Halo Infinite', g: '射击', inst: false, c1: '#123a5c', c2: '#2b7bd6', gl: 'circle-fill', ach: 8, price: '¥ 199', size: '52 GB' },
      { t: 'Sea of Thieves', g: '冒险', inst: false, c1: '#0a4f8a', c2: '#1fb6d6', gl: 'compass-n-w', ach: 12, price: '¥ 149', size: '46 GB' },
      { t: 'Gears 5', g: '动作', inst: false, c1: '#7a2b2b', c2: '#c0392b', gl: 'shield', ach: 5, price: '¥ 129', size: '60 GB' },
      { t: 'Flight Simulator', g: '模拟', inst: true, c1: '#1a5a8a', c2: '#8fd6ff', gl: 'airplane-solid', ach: 18, price: '', size: '72 GB' },
      { t: 'Age of Empires', g: '策略', inst: true, c1: '#5b3a1f', c2: '#c8a26b', gl: 'globe-2', ach: 24, price: '', size: '32 GB' },
      { t: 'Ori and the Will', g: '平台', inst: true, c1: '#2b3a4a', c2: '#8aeafb', gl: 'lightbulb', ach: 21, price: '', size: '10 GB' }
    ];
    const NAV = [['home', '主页'], ['library', '我的游戏'], ['xbox-controller', '游戏通行证'], ['people', '社交'], ['giftbox', '商店'], ['settings', '设置']];
    const FRIENDS = [['Alex Chen', '在线', '在线'], ['Sam Lee', '离开', '离开'], ['Jordan Wu', '离线', '离线'], ['Riley Sun', '游戏中', '游戏中']];
    const store = loadAppData('xbox', null) || {};
    let view = store.view || '主页';
    let cur = (typeof store.cur === 'number') ? Math.min(GAMES.length - 1, Math.max(0, store.cur)) : 0;
    let inst = Array.isArray(store.inst) && store.inst.length === GAMES.length ? store.inst.slice() : GAMES.map(g => g.inst);
    let playtime = (store.playtime && typeof store.playtime === 'object') ? store.playtime : {};
    let fr = Array.isArray(store.fr) && store.fr.length === FRIENDS.length ? store.fr.slice() : FRIENDS.map((f, i) => i < 2);
    let set = (store.set && typeof store.set === 'object') ? Object.assign({ notify: true, online: true, autoUpdate: true }, store.set) : { notify: true, online: true, autoUpdate: true };
    let session = -1, launching = false, sec = 0;
    function persist() { saveAppData('xbox', { view: view, cur: cur, inst: inst, playtime: playtime, fr: fr, set: set }); }
    function spin(size) { return '<svg viewBox="0 0 32 32" style="width:' + (size || 18) + 'px;height:' + (size || 18) + 'px;display:inline-block;vertical-align:middle"><g><animateTransform attributeName="transform" type="rotate" from="0 16 16" to="360 16 16" dur="0.9s" repeatCount="indefinite"/><circle cx="16" cy="16" r="12" fill="none" stroke="#8bd88b" stroke-width="4" stroke-dasharray="18 56" stroke-linecap="round"/></g></svg>'; }

    body.innerHTML =
      '<div class="uwp dark" style="background:#0e3d0e">' +
        '<div class="uwp-head">' + mdl2('xbox-controller', 18, '#fff') + '<span class="uwp-title">Xbox</span>' +
        '<span class="spacer" style="flex:1"></span>' + mdl2('headset', 16, '#fff') + mdl2('contact', 16, '#fff') + '</div>' +
        '<div class="uwp-body"><div class="uwp-nav">' +
        NAV.map((n, i) => '<div class="nav-item' + (i === 0 ? ' on' : '') + '" data-view="' + n[1] + '"><span class="ni">' + mdl2(n[0], 18, '#fff') + '</span>' + n[1] + '</div>').join('') +
        '</div><div class="uwp-content" style="padding:0"><div class="xb-view"></div></div></div></div>';
    uwpNavBind(body);
    const viewEl = q('.xb-view', body), navEls = qa('.uwp-nav .nav-item', body);

    function cardHtml(i, showBtn) {
      const g = GAMES[i];
      return '<div class="gv-card" data-game="' + i + '" style="cursor:pointer"><div class="cv">' + coverArt(g.c1, g.c2, g.gl) + '</div>' +
        '<div class="n">' + esc(g.t) + '</div><div class="a">' + g.g + ' · ' + (inst[i] ? '已安装' : '未安装') + ' · 成就 ' + g.ach + '/50</div>' +
        (showBtn ? '<div style="margin-top:6px"><button class="btn" data-install="' + i + '" style="background:#107c10;border-color:#107c10;color:#fff;padding:3px 10px;font-size:11px">' + (inst[i] ? '卸载' : '安装') + '</button></div>' : '') +
        '</div>';
    }
    function heroHtml() {
      const g = GAMES[cur];
      return '<div class="gv-hero" style="background:linear-gradient(120deg,#0e3d0e,#107c10)">' +
        '<div class="cov" style="width:140px;height:180px">' + coverArt(g.c1, g.c2, g.gl) + '</div>' +
        '<div><div class="t">' + esc(g.t) + '</div><div class="s">' + g.g + ' · ' + (inst[cur] ? '已安装 · ' : '未安装 · ') + '成就 ' + g.ach + '/50</div>' +
        '<div style="font-size:12.5px;opacity:.82;margin-top:8px">累计游戏时长：' + mmss(playtime[cur] || 0) + '</div>' +
        '<button class="btn acc" data-gact="launch" style="background:#107c10;border-color:#107c10;margin-top:12px">' + mdl2('play', 14, '#fff') + (inst[cur] ? '继续游戏' : '安装并启动') + '</button></div></div>';
    }
    function sessionHtml() {
      const g = GAMES[session];
      const prog = Math.min(100, Math.round((playtime[session] || 0) / 3600 * 100));
      return '<div style="padding:24px 26px">' +
        '<div style="display:flex;gap:18px;align-items:center">' +
        '<div style="width:120px;height:160px;flex:none">' + coverArt(g.c1, g.c2, g.gl) + '</div>' +
        '<div><div style="font-size:24px;font-weight:600">' + esc(g.t) + '</div>' +
        '<div style="font-size:12.5px;opacity:.8;margin-top:6px">' + g.g + ' · ' + g.size + '</div></div></div>' +
        '<div style="margin-top:18px;padding:20px;background:#0b2a0b;border:1px solid #1c5c1c;text-align:center">' +
        (launching ? '<div>' + spin(20) + ' <span style="font-size:13px">正在启动游戏…</span></div>'
                   : '<div style="font-size:13px">正在运行</div><div class="xa-time" style="font-size:34px;font-weight:300;font-variant-numeric:tabular-nums;margin:6px 0">' + mmss(sec) + '</div>' +
                     '<div style="font-size:12px;opacity:.8">本次游戏时长 · 累计 ' + mmss(playtime[session] || 0) + '　成就进度 ' + prog + '%</div>') +
        '<div style="margin-top:14px;display:flex;gap:8px;justify-content:center">' +
        '<button class="btn" data-gact="exit">' + mdl2('sign-out', 14) + '退出游戏</button>' +
        '<button class="btn" data-gact="ach" style="display:' + (launching ? 'none' : 'inline-flex') + '">' + mdl2('favorite-star', 14) + '解锁成就</button></div></div>' +
        '<div style="margin-top:16px;font-size:12.5px;opacity:.8;line-height:2">' +
        '· 已解锁成就：' + g.ach + ' / 50<br>· 已游玩时长：' + mmss(playtime[session] || 0) + '<br>· 玩家：' + esc(userName()) + '（在线）</div></div>';
    }
    function renderView() {
      navEls.forEach(el => el.classList.toggle('on', el.dataset.view === view));
      if (session >= 0) { viewEl.innerHTML = sessionHtml(); api.setTitle(GAMES[session].t + ' - Xbox'); return; }
      let html = '';
      if (view === '主页') {
        html = heroHtml() + '<div class="uwp-h2" style="padding:0 26px">最近游玩</div><div class="gv-grid">' +
          GAMES.map((g, i) => i).filter(i => inst[i]).map(i => cardHtml(i, false)).join('') + '</div>';
      } else if (view === '我的游戏') {
        html = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">我的游戏（' + inst.filter(Boolean).length + ' 款已安装）</div><div class="gv-grid">' +
          GAMES.map((g, i) => cardHtml(i, true)).join('') + '</div>';
      } else if (view === '游戏通行证') {
        html = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">游戏通行证 · 可免费畅玩</div><div class="gv-grid">' +
          [2, 3, 5, 6].map(i => '<div class="gv-card" data-game="' + i + '" style="cursor:pointer"><div class="cv">' + coverArt(GAMES[i].c1, GAMES[i].c2, GAMES[i].gl) + '</div>' +
            '<div class="n">' + esc(GAMES[i].t) + '</div><div class="a">' + GAMES[i].g + ' · ' + GAMES[i].size + '</div>' +
            '<div style="margin-top:6px"><button class="btn acc" data-install="' + i + '" style="background:#107c10;border-color:#107c10;padding:3px 10px;font-size:11px">' + (inst[i] ? '已拥有' : '获取') + '</button></div></div>').join('') + '</div>';
      } else if (view === '社交') {
        html = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">好友（' + fr.filter(Boolean).length + ' 位在线）</div>' +
          '<div class="cl-list" style="padding:0 26px">' + FRIENDS.map((f, i) =>
            '<div class="cl-row" style="border-color:rgba(255,255,255,.14)"><div style="width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font-size:13px">' + esc(f[0][0]) + '</div>' +
            '<div style="flex:1"><div style="font-size:13px">' + esc(f[0]) + '</div><div class="n" style="color:#9fb89f">' + (fr[i] ? (i === 3 ? '游戏中' : '在线') : '离线') + '</div></div>' +
            '<span class="toggle' + (fr[i] ? ' on' : '') + '" data-fr="' + i + '"></span></div>').join('') + '</div>';
      } else if (view === '商店') {
        html = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">商店 · 热销游戏</div><div class="gv-grid">' +
          [3, 4, 2].map(i => '<div class="gv-card"><div class="cv">' + coverArt(GAMES[i].c1, GAMES[i].c2, GAMES[i].gl) + '</div>' +
            '<div class="n">' + esc(GAMES[i].t) + '</div><div class="a">' + GAMES[i].price + ' · ' + GAMES[i].size + '</div>' +
            '<div style="margin-top:6px"><button class="btn acc" data-buy="' + i + '" style="background:#107c10;border-color:#107c10;padding:3px 10px;font-size:11px">' + (inst[i] ? '已购买' : '购买') + '</button></div></div>').join('') + '</div>';
      } else {
        html = '<div class="uwp-h2" style="padding:0 26px;margin-top:14px">设置</div><div style="padding:0 26px;max-width:520px">' +
          [['notify', '游戏通知'], ['online', '显示在线状态'], ['autoUpdate', '自动更新游戏']].map(s =>
            '<div class="cl-row" style="border-color:rgba(255,255,255,.14)"><div style="flex:1;font-size:13px">' + s[1] + '</div>' +
            '<span class="toggle' + (set[s[0]] ? ' on' : '') + '" data-set="' + s[0] + '"></span></div>').join('') +
          '<div style="margin-top:16px;font-size:12px;opacity:.75">玩家代号：' + esc(userName()) + '　玩家分数：' + (playtime[0] || 0) + ' G</div></div>';
      }
      viewEl.innerHTML = html;
      api.setTitle('Xbox');
    }
    function launch() {
      if (!inst[cur]) { inst[cur] = true; persist(); Shell.toast('Xbox', '正在下载并安装“' + GAMES[cur].t + '”…', 'download'); }
      session = cur; launching = true; sec = 0; renderView(); audioCtx();
      setTimeout(() => { if (session < 0) return; launching = false; renderView(); Shell.toast('Xbox', '游戏已启动：' + GAMES[session].t, 'xbox-controller'); }, 1500);
    }
    function exitSession() {
      if (session >= 0) { playtime[session] = (playtime[session] || 0) + sec; persist(); Shell.toast('Xbox', '已退出游戏，本次时长 ' + mmss(sec) + '。', 'sign-out'); }
      session = -1; launching = false; renderView();
    }

    on(viewEl, 'click', '[data-install]', (e, el) => {
      e.stopPropagation();
      const i = +el.dataset.install; inst[i] = !inst[i]; persist(); renderView();
      Shell.toast('Xbox', (inst[i] ? '已安装：' : '已卸载：') + GAMES[i].t, inst[i] ? 'download' : 'delete');
    });
    on(viewEl, 'click', '[data-buy]', (e, el) => {
      e.stopPropagation();
      const i = +el.dataset.buy; inst[i] = true; persist(); renderView();
      Shell.toast('Xbox', '已购买并添加“' + GAMES[i].t + '”到我的游戏。', 'giftbox');
    });
    on(viewEl, 'click', '[data-game]', (e, el) => {
      if (e.target.closest('[data-install],[data-buy]')) return;
      cur = +el.dataset.game; persist(); renderView();
    });
    on(viewEl, 'click', '[data-gact="launch"]', () => launch());
    on(viewEl, 'click', '[data-gact="exit"]', () => exitSession());
    on(viewEl, 'click', '[data-gact="ach"]', () => {
      if (session < 0) return;
      const g = GAMES[session];
      g.ach = Math.min(50, g.ach + 1);
      Shell.toast('Xbox', '成就已解锁：' + (g.ach) + '/50', 'favorite-star');
      const el = q('.xa-ach', viewEl);
    });
    on(viewEl, 'click', '[data-fr]', (e, el) => { const i = +el.dataset.fr; fr[i] = !fr[i]; persist(); renderView(); });
    on(viewEl, 'click', '[data-set]', (e, el) => { const k = el.dataset.set; set[k] = !set[k]; persist(); renderView(); });
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => { if (!el.dataset.view) return; view = el.dataset.view; session = -1; launching = false; persist(); renderView(); });

    renderView();
    liveTick(body, 1000, () => { if (session >= 0 && !launching) { sec++; playtime[session] = (playtime[session] || 0) + 1; const el = q('.xa-time', viewEl); if (el) el.textContent = mmss(sec); } });
    onBodyClose(body, () => { if (session >= 0) { persist(); } else persist(); });
    api.setTitle('Xbox');
  }
};

/* ===========================================================
   Office：Word
   =========================================================== */
const OF_RIBBON = {
  '文件': [
    { t: '文件', b: [['text-document', '新建'], ['open-file', '打开'], ['save', '保存'], ['save', '另存为']] }
  ],
  '开始': [
    { t: '剪贴板', b: [['paste', '粘贴'], ['cut', '剪切'], ['copy', '复制']] },
    { t: '字体', b: [['text-document', '加粗'], ['edit', '斜体'], ['highlight', '下划线'], ['color', '颜色']] },
    { t: '段落', b: [['list', '项目符号'], ['sort-lines', '编号'], ['grid-view-large', '对齐']] },
    { t: '样式', b: [['text-document-edit', '标题'], ['text-document', '正文']] }
  ],
  '插入': [
    { t: '表格', b: [['grid-view-large', '表格']] },
    { t: '插图', b: [['photo-2', '图片'], ['shapes', '形状'], ['chart', '图表']] },
    { t: '页', b: [['page', '分页符'], ['text-box', '文本框']] }
  ],
  '布局': [{ t: '页面设置', b: [['view', '页边距'], ['tablet', '方向'], ['list', '纸张大小']] }],
  '引用': [{ t: '目录', b: [['list', '目录'], ['file-comment', '脚注']] }],
  '审阅': [{ t: '批注', b: [['file-comment', '新建批注'], ['chat', '修订']] }],
  '视图': [{ t: '视图', b: [['list', '阅读模式'], ['page', '页面视图'], ['view', 'Web 版式']] }]
};
function officeRibbon(active) {
  return '<div class="of-ribbon"><div class="of-tabs">' +
    Object.keys(OF_RIBBON).map(t => '<span class="of-tab' + (t === active ? ' on' : '') + '" data-tab="' + t + '">' + t + '</span>').join('') +
    '</div><div class="of-grp"></div></div>';
}
window.officeRibbon = officeRibbon;
function officeRibbonBind(body, handlers) {
  handlers = handlers || {};
  function draw(tab) {
    const groups = OF_RIBBON[tab] || [];
    q('.of-grp', body).innerHTML = groups.map(g =>
      '<div class="of-g"><div class="of-g-items">' + g.b.map(b =>
        '<div class="of-b">' + mdl2(b[0], 18) + '<span>' + b[1] + '</span></div>').join('') +
      '</div><div class="of-g-t">' + g.t + '</div></div>').join('');
    qa('.of-tab', body).forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  }
  on(body, 'click', '.of-tab', (e, el) => draw(el.dataset.tab));
  on(body, 'click', '.of-b', (e, el) => {
    const label = el.textContent.trim();
    if (handlers[label]) handlers[label]();
    else Shell.toast('Office', '“' + label + '”仅为界面演示。', 'word');
  });
  draw('开始');
}
window.officeRibbonBind = officeRibbonBind;

/* 编辑器内容回写 + 云端落盘的通用工具 */
function editorPersist(file, content) {
  if (file) saveFileContent(file, content);
}
function editorSaveAs(api, fileRef, ext, content, title) {
  const def = (fileRef.file ? fileRef.file.name : '新建文档.' + ext);
  const input = prompt('另存为', def);
  if (!input) return fileRef.file;
  const name = input.indexOf('.') >= 0 ? input : input + '.' + ext;
  const e2 = extOf(name) || ext;
  const nm = uniqueName(FS_DOCS.children, name.replace(/\.[^.]+$/, ''), e2);
  FS_DOCS.children = FS_DOCS.children || [];
  FS_DOCS.children.push(FILE(nm, e2, '0 KB', nowStr(), content));
  fileRef.file = FS_DOCS.children[FS_DOCS.children.length - 1];
  saveFileContent(fileRef.file, content);
  api.setTitle(fileRef.file.name + ' - ' + title);
  Shell.toast(title, '已另存为“' + fileRef.file.name + '”。', title.toLowerCase());
  return fileRef.file;
}

APPS.word = {
  title: '文档1 - Word', ic: 'word', w: 1000, h: 700, cls: 'app-word', barBg: '#2b579a', barFg: '#fff',
  render(body, api, args) {
    const ref = { file: (args && args.file) || null };
    const TPL = '<h1>Windows 10 桌面复刻项目说明</h1>' +
      '<p>本文档用于说明使用 HTML / CSS / JavaScript 复刻 Windows 10 桌面环境的范围与目标。</p>' +
      '<h2>一、项目目标</h2>' +
      '<p>在浏览器中尽可能还原 Windows 10 的界面外观与交互行为，包括开机、锁屏、登录、桌面、任务栏、开始菜单、操作中心、任务视图以及全部预装应用。</p>' +
      '<h2>二、实现要点</h2><ul>' +
      '<li>窗口管理器：拖动、八向缩放、最大化 / 最小化 / 还原、贴边吸附</li>' +
      '<li>图标系统：官方 Segoe MDL2 字形与真实 Windows 应用图标</li>' +
      '<li>预装应用：文件资源管理器、Edge、设置、计算器、记事本、画图、照片、商店、邮件、日历、天气、地图、音乐、影视、Office 套件等</li>' +
      '</ul><h2>三、交付标准</h2>' +
      '<p>每个页面均可正常打开，所有资源不错位，交互与原版保持一致。</p>';
    const initial = (ref.file && ref.file.content) ? ref.file.content : TPL;
    body.innerHTML = officeRibbon('开始') +
      '<div class="of-tools">' +
      '<button class="of-tb of-primary" id="w-save" title="保存">保存</button>' +
      '<button class="of-tb" id="w-open" title="打开">打开</button>' +
      '<span class="of-sep"></span>' +
      '<select class="of-select" id="w-font" title="字体">' +
      ['微软雅黑', '宋体', '黑体', '楷体', 'Arial', 'Times New Roman', 'Consolas'].map(f => '<option>' + f + '</option>').join('') +
      '</select>' +
      '<select class="of-select" id="w-size" title="字号">' +
      [11, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48].map(n => '<option value="' + n + '"' + (n === 14 ? ' selected' : '') + '>' + n + '</option>').join('') +
      '</select>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" data-cmd="bold" title="加粗"><b>B</b></button>' +
      '<button class="of-tb" data-cmd="italic" title="斜体"><i>I</i></button>' +
      '<button class="of-tb" data-cmd="underline" title="下划线"><u>U</u></button>' +
      '<button class="of-tb" data-cmd="strikeThrough" title="删除线"><s>S</s></button>' +
      '<input type="color" class="of-color" id="w-color" value="#1f1f1f" title="字体颜色">' +
      '<button class="of-tb" id="w-hl" title="突出显示">▮</button>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" data-cmd="justifyLeft" title="左对齐">左</button>' +
      '<button class="of-tb" data-cmd="justifyCenter" title="居中">中</button>' +
      '<button class="of-tb" data-cmd="justifyRight" title="右对齐">右</button>' +
      '<button class="of-tb" data-cmd="justifyFull" title="两端对齐">両</button>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" data-cmd="insertUnorderedList" title="项目符号">•</button>' +
      '<button class="of-tb" data-cmd="insertOrderedList" title="编号">1.</button>' +
      '<button class="of-tb" id="w-table" title="插入表格">▦</button>' +
      '<button class="of-tb" data-cmd="removeFormat" title="清除格式">清</button>' +
      '</div>' +
      '<div class="of-doc-wrap"><div class="of-page" contenteditable="true" spellcheck="false">' + initial + '</div></div>' +
      '<div class="of-status"><span>第 1 页，共 1 页</span><span id="w-count">字数 0</span><span>中文（中国）</span>' +
      '<span class="spacer"></span><span id="w-savestate">未修改</span></div>';
    const page = q('.of-page', body);
    let saved = page.innerHTML;
    try { document.execCommand('styleWithCSS', false, true); } catch (e) {}
    function title() { api.setTitle((ref.file ? ref.file.name : '文档1') + (page.innerHTML !== saved ? '*' : '') + ' - Word'); }
    function updateCount() {
      const text = (page.innerText || '').replace(/\s+/g, '');
      const el = q('#w-count', body); if (el) el.textContent = '字数 ' + text.length;
      const sv = q('#w-savestate', body); if (sv) sv.textContent = (page.innerHTML !== saved) ? '有未保存的更改' : (window.Cloud && Cloud.isCloud() ? '已同步到 OneDrive' : (window.Cloud && Cloud.locked && Cloud.locked() ? '已保存到本机 · 云存档未支持作者' : '已保存'));
      page.style.fontFamily = page.style.fontFamily || '';
    }
    function ensureFile() {
      if (ref.file) return ref.file;
      const nm = uniqueName(FS_DOCS.children, '新建 Word 文档', 'docx');
      FS_DOCS.children = FS_DOCS.children || [];
      FS_DOCS.children.push(FILE(nm, 'docx', '0 KB', nowStr(), ''));
      ref.file = FS_DOCS.children[FS_DOCS.children.length - 1];
      return ref.file;
    }
    function exec(cmd, val) {
      page.focus();
      try { document.execCommand(cmd, false, val == null ? null : val); } catch (e) {}
      onEdit();
    }
    function onEdit() {
      title(); updateCount();
      clearTimeout(t);
      t = setTimeout(() => { if (ref.file) { saveFileContent(ref.file, page.innerHTML); saved = page.innerHTML; title(); updateCount(); } }, 700);
    }
    let t = null;
    page.addEventListener('input', onEdit);
    page.addEventListener('keyup', updateCount);
    page.addEventListener('mouseup', updateCount);
    on(body, 'click', '[data-cmd]', (e, el) => exec(el.dataset.cmd));
    on(body, 'change', '#w-font', (e, el) => exec('fontName', el.value));
    on(body, 'change', '#w-size', (e, el) => {
      const map = { 11: '1', 12: '2', 14: '3', 16: '4', 18: '4', 20: '5', 24: '5', 28: '6', 32: '6', 40: '7', 48: '7' };
      exec('fontSize', map[+el.value] || '3');
    });
    on(body, 'input', '#w-color', (e, el) => exec('foreColor', el.value));
    on(body, 'click', '#w-hl', () => exec('hiliteColor', '#ffe08a'));
    on(body, 'click', '#w-save', () => save());
    on(body, 'click', '#w-open', () => pickFile(f => { ref.file = f; page.innerHTML = f.content || ''; saved = page.innerHTML; title(); updateCount(); }));
    body.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } });
    on(body, 'click', '#w-table', () => exec('insertHTML',
      '<table class="of-table"><tbody>' +
      '<tr><td>标题 1</td><td>标题 2</td><td>标题 3</td></tr>' +
      '<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>' +
      '<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>' +
      '</tbody></table><p><br></p>'));

    function pickFile(cb) {
      const files = (FS_DOCS.children || []).filter(f => f.type === 'file' && ['doc', 'docx', 'txt', 'rtf', 'odt'].indexOf((f.ext || '').toLowerCase()) >= 0);
      if (!files.length) { Shell.dialog('打开文档', '文档文件夹中还没有可打开的文档，请先新建并保存一个文档。'); return; }
      const dim = h('<div class="modal-dim"><div class="modal" style="width:470px">' +
        '<div class="mh"><span class="mi">' + mdl2('open-file', 32, '#2b579a') + '</span><span class="mt">打开文档</span></div>' +
        '<div class="mb"><div class="of-filelist">' + files.map((f, i) =>
          '<div class="of-frow" data-i="' + i + '"><span class="fi">' + fileIcon(f) + '</span><span class="fn">' + esc(f.name) + '</span><em>' + esc(f.size || '—') + '</em></div>').join('') + '</div></div>' +
        '<div class="mf"><button class="btn" data-x="1">取消</button></div></div></div>');
      body.appendChild(dim);
      dim.addEventListener('click', e => {
        if (e.target === dim) { dim.remove(); return; }
        const row = e.target.closest('.of-frow');
        if (row) { cb(files[+row.dataset.i]); dim.remove(); return; }
        if (e.target.closest('[data-x]')) dim.remove();
      });
    }
    function save() {
      ensureFile(); saveFileContent(ref.file, page.innerHTML); saved = page.innerHTML; title(); updateCount();
      if (window.Cloud) Cloud.saveNow();
      Shell.toast('Word', '已保存“' + ref.file.name + '”。', 'word');
    }
    officeRibbonBind(body, {
      '保存': save,
      '另存为': () => { ensureFile(); editorSaveAs(api, ref, 'docx', page.innerHTML, 'Word'); saved = page.innerHTML; updateCount(); },
      '新建': () => { ref.file = null; page.innerHTML = TPL; saved = page.innerHTML; title(); updateCount(); },
      '打开': () => pickFile(f => { ref.file = f; page.innerHTML = f.content || ''; saved = page.innerHTML; title(); updateCount(); }),
      '粘贴': () => exec('paste'), '剪切': () => exec('cut'), '复制': () => exec('copy'),
      '加粗': () => exec('bold'), '斜体': () => exec('italic'), '下划线': () => exec('underline'),
      '颜色': () => q('#w-color', body).click(),
      '项目符号': () => exec('insertUnorderedList'), '编号': () => exec('insertOrderedList'),
      '对齐': () => exec('justifyCenter'),
      '标题': () => exec('formatBlock', '<h1>'), '正文': () => exec('formatBlock', '<p>'),
      '表格': () => exec('insertHTML', '<table class="of-table"><tbody><tr><td>标题 1</td><td>标题 2</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p><br></p>'),
      '分页符': () => exec('insertHTML', '<hr class="of-pagebreak">'),
      '文本框': () => exec('insertHTML', '<p style="border:1px solid #bbb;padding:8px">文本框内容</p>')
    });
    title(); updateCount();
  }
};

/* ===========================================================
   Office：Excel（含公式计算）
   =========================================================== */
APPS.excel = {
  title: '工作簿1 - Excel', ic: 'excel', w: 1040, h: 700, cls: 'app-excel', barBg: '#217346', barFg: '#fff',
  render(body, api, args) {
    const ref = { file: (args && args.file) || null };
    const COLS = 20, ROWS = 60;
    const TPL = [
      ['部门', '一月', '二月', '三月', '季度合计'],
      ['市场部', '128000', '145000', '162000', '=SUM(B2:D2)'],
      ['销售部', '210000', '198000', '235000', '=SUM(B3:D3)'],
      ['研发部', '96000', '102000', '118000', '=SUM(B4:D4)'],
      ['客服部', '64000', '70000', '81000', '=SUM(B5:D5)'],
      ['合计', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)', '=SUM(E2:E5)'],
      ['平均', '=AVERAGE(B2:B5)', '=AVERAGE(C2:C5)', '=AVERAGE(D2:D5)', '=AVERAGE(E2:E5)']
    ];
    let data = [], styles = {};
    function loadData() {
      data = []; styles = {};
      let src = null;
      if (ref.file && ref.file.content) {
        try { src = JSON.parse(ref.file.content); } catch (e) {}
      }
      let arr = TPL;
      if (src && !Array.isArray(src) && Array.isArray(src.data)) { arr = src.data; styles = src.styles || {}; }
      else if (Array.isArray(src) && src.length) arr = src;
      arr.forEach(row => data.push(Array.isArray(row) ? row.map(x => String(x == null ? '' : x)) : []));
      while (data.length < ROWS) data.push([]);
      data.forEach(r => { while (r.length < COLS) r.push(''); });
    }
    loadData();

    const colName = c => { let s = '', n = c + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
    const colIndex = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
    const refToRC = ref0 => {
      const m = /^([A-Z]+)(\d+)$/.exec(String(ref0).toUpperCase());
      if (!m) return null;
      const c = colIndex(m[1]), r = parseInt(m[2], 10) - 1;
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
      return { r: r, c: c };
    };
    function numeric(v) {
      if (typeof v === 'number') return isFinite(v) ? v : null;
      const s = String(v == null ? '' : v).replace(/,/g, '').replace(/[¥￥%]/g, '').trim();
      if (!s) return null;
      const n = Number(s);
      return isFinite(n) ? n : null;
    }
    function evalAt(r, c, stack) {
      stack = stack || {};
      const key = r + ',' + c;
      if (stack[key]) return '#循环!';
      const raw = String((data[r] && data[r][c]) || '');
      if (!raw.trim()) return '';
      if (raw.charAt(0) !== '=') return raw;
      stack[key] = 1;
      let out;
      try { out = evalFormula(raw.slice(1), stack); } catch (e) { out = '#值错误!'; }
      delete stack[key];
      return out;
    }
    function rangeValues(a, b, stack) {
      const p1 = refToRC(a), p2 = refToRC(b);
      if (!p1 || !p2) return [];
      const out = [];
      const r1 = Math.min(p1.r, p2.r), r2 = Math.max(p1.r, p2.r);
      const c1 = Math.min(p1.c, p2.c), c2 = Math.max(p1.c, p2.c);
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push(evalAt(r, c, stack));
      return out;
    }
    function evalFormula(src, stack) {
      let expr = String(src);
      expr = expr.replace(/(SUM|AVERAGE|AVG|COUNT|MIN|MAX|PRODUCT)\s*\(\s*([A-Za-z]+\d+)\s*:\s*([A-Za-z]+\d+)\s*\)/g, (m, fn, a, b) => {
        const vals = rangeValues(a, b, stack);
        const nums = vals.map(numeric).filter(v => v !== null);
        const F = fn.toUpperCase();
        if (F === 'COUNT') return String(nums.length);
        if (!nums.length) return '0';
        if (F === 'SUM') return String(nums.reduce((x, y) => x + y, 0));
        if (F === 'AVERAGE' || F === 'AVG') return String(nums.reduce((x, y) => x + y, 0) / nums.length);
        if (F === 'MIN') return String(Math.min.apply(null, nums));
        if (F === 'MAX') return String(Math.max.apply(null, nums));
        if (F === 'PRODUCT') return String(nums.reduce((x, y) => x * y, 1));
        return '0';
      });
      expr = expr.replace(/\b([A-Za-z]+)(\d+)\b/g, (m, a, b) => {
        const p = refToRC(a + b); if (!p) return '0';
        const v = evalAt(p.r, p.c, stack);
        const n = numeric(v);
        return n === null ? '0' : String(n);
      });
      if (!/^[0-9+\-*/().,%\s]+$/.test(expr)) throw new Error('bad');
      /* eslint-disable no-new-func */
      const val = new Function('return (' + expr.replace(/%/g, '/100') + ');')();
      if (!isFinite(val)) throw new Error('bad');
      return Math.round(val * 1e6) / 1e6;
    }
    function displayAt(r, c) {
      const v = evalAt(r, c);
      if (typeof v === 'number') {
        const st = styles[r + ':' + c] || {};
        if (st.money) return '¥' + v.toFixed(2);
        if (st.pct) return (v * 100).toFixed(2).replace(/\.00$/, '') + '%';
        return Number.isInteger(v) ? String(v) : String(v);
      }
      return String(v == null ? '' : v);
    }
    function tdHtml(r, c) {
      const st = styles[r + ':' + c] || {};
      const cls = (st.b ? ' b' : '') + (st.ctr ? ' ctr' : '') + (st.money || st.pct ? ' num' : '');
      return '<td class="xl-cell' + cls + '" data-r="' + r + '" data-c="' + c + '">' + esc(displayAt(r, c)) + '</td>';
    }
    let active = { r: 0, c: 0 };
    const sel = {};
    function scrollContent() {
      let html = '<table class="xl-grid"><thead><tr><th class="xl-corner"></th>';
      for (let c = 0; c < COLS; c++) html += '<th class="xl-col-h' + (active && active.c === c ? ' on' : '') + '" data-col="' + c + '">' + colName(c) + '</th>';
      html += '</tr></thead><tbody>';
      for (let r = 0; r < ROWS; r++) {
        html += '<tr><th class="xl-row-h' + (active && active.r === r ? ' on' : '') + '">' + (r + 1) + '</th>';
        for (let c = 0; c < COLS; c++) html += tdHtml(r, c);
        html += '</tr>';
      }
      return html + '</tbody></table>';
    }
    body.innerHTML = officeRibbon('开始') +
      '<div class="of-tools">' +
      '<button class="of-tb of-primary" id="xl-save" title="保存">保存</button>' +
      '<button class="of-tb" id="xl-open" title="打开">打开</button>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" id="xl-bold" title="加粗"><b>B</b></button>' +
      '<button class="of-tb" id="xl-center" title="居中">中</button>' +
      '<button class="of-tb" id="xl-money" title="货币格式">¥</button>' +
      '<button class="of-tb" id="xl-pct" title="百分比格式">%</button>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" id="xl-sum" title="自动求和">Σ</button>' +
      '<button class="of-tb" id="xl-insrow" title="插入行">+行</button>' +
      '<button class="of-tb" id="xl-inscol" title="插入列">+列</button>' +
      '<button class="of-tb" id="xl-delrow" title="删除行">−行</button>' +
      '<button class="of-tb" id="xl-delcol" title="删除列">−列</button>' +
      '<span class="of-sep"></span>' +
      '<span class="of-hint">支持 =SUM / AVERAGE / COUNT / MIN / MAX / PRODUCT 与单元格引用</span>' +
      '</div>' +
      '<div class="of-formula"><span class="c" id="xl-name">A1</span><span class="fx">fx</span><input id="xl-input" spellcheck="false"></div>' +
      '<div class="xl-sheet" style="flex:1;overflow:auto;background:#fff">' + scrollContent() + '</div>' +
      '<div class="of-status"><span id="xl-stat">就绪</span><span id="xl-calc"></span><span class="spacer"></span><span id="xl-cloud">' + (window.Cloud && Cloud.isCloud() ? '已连接到 OneDrive' : (window.Cloud && Cloud.locked && Cloud.locked() ? '云存档未支持作者 · 仅本机保存' : '本机保存')) + '</span></div>' +
      '<div style="flex:none;display:flex;border-top:1px solid #e1dfdd;font-size:12px;background:#f3f3f3">' +
      ['Sheet1', 'Sheet2', 'Sheet3'].map((s0, i) => '<div style="padding:4px 16px;background:' + (i === 0 ? '#fff' : '#f3f3f3') + ';border-right:1px solid #e1dfdd">' + s0 + '</div>').join('') + '</div>';
    const sheet = q('.xl-sheet', body);
    const input = q('#xl-input', body);
    function updateFormula() {
      const nameEl = q('#xl-name', body); if (nameEl) nameEl.textContent = colName(active.c) + (active.r + 1);
      if (input) input.value = String((data[active.r] && data[active.r][active.c]) || '');
      const stat = q('#xl-stat', body);
      if (stat) stat.textContent = '单元格 ' + colName(active.c) + (active.r + 1) + '：' + (displayAt(active.r, active.c) || '空');
    }
    function markSel(r, c) {
      qa('.xl-cell.sel', sheet).forEach(x => x.classList.remove('sel'));
      Object.keys(sel).forEach(k => delete sel[k]);
      const td = q('.xl-cell[data-r="' + r + '"][data-c="' + c + '"]', sheet);
      if (td) td.classList.add('sel');
      sel[r + ':' + c] = 1;
      active = { r: r, c: c };
      updateFormula();
    }
    function commit(r, c, raw) {
      data[r][c] = String(raw == null ? '' : raw);
      dirtyNow();
      renderAll();
      markSel(r, c);
      if (window.Cloud) Cloud.touch();
    }
    function renderAll() {
      const sc = sheet.scrollTop, sl = sheet.scrollLeft;
      sheet.innerHTML = scrollContent();
      sheet.scrollTop = sc; sheet.scrollLeft = sl;
    }
    function dirtyNow() {
      const sv = q('#xl-cloud', body); if (sv) sv.textContent = '有未保存的更改';
    }
    let t = null;
    function autosave() {
      clearTimeout(t);
      t = setTimeout(() => {
        if (ref.file) { saveFileContent(ref.file, serialize()); if (window.Cloud) Cloud.touch(); }
      }, 900);
    }
    function serialize() {
      const rows = data.map(r => r.map(x => x === '' ? '' : x));
      while (rows.length && rows[rows.length - 1].every(x => !String(x).trim())) rows.pop();
      const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
      rows.forEach(r => { while (r.length < width) r.push(''); });
      return JSON.stringify({ v: 2, data: rows, styles: styles });
    }
    on(sheet, 'click', '.xl-cell', (e, td) => { markSel(+td.dataset.r, +td.dataset.c); });
    on(sheet, 'dblclick', '.xl-cell', (e, td) => startEdit(+td.dataset.r, +td.dataset.c));
    function startEdit(r, c) {
      const td = q('.xl-cell[data-r="' + r + '"][data-c="' + c + '"]', sheet);
      if (!td) return;
      const raw = String((data[r] && data[r][c]) || '');
      td.textContent = raw;
      td.contentEditable = 'true';
      td.classList.add('editing');
      td.focus();
      try {
        const rg = document.createRange(); rg.selectNodeContents(td);
        const s2 = window.getSelection(); s2.removeAllRanges(); s2.addRange(rg);
      } catch (e) {}
      let finished = false;
      const done = () => {
        if (finished) return; finished = true;
        const v = td.textContent;
        td.contentEditable = 'false';
        commit(r, c, v);
      };
      td.onblur = done;
      td.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); done(); }
        else if (e.key === 'Escape') { finished = true; td.contentEditable = 'false'; renderAll(); }
        else if (e.key === 'Tab') { e.preventDefault(); done(); markSel(r, Math.min(COLS - 1, c + 1)); }
      };
    }
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { commit(active.r, active.c, input.value); markSel(Math.min(ROWS - 1, active.r + 1), active.c); renderAll(); }
      else if (e.key === 'Escape') { updateFormula(); }
    });
    sheet.addEventListener('keydown', e => {
      if (e.target !== sheet && e.target.classList && e.target.classList.contains('editing')) return;
      if (e.key === 'Enter') { commit(active.r, active.c, input.value); markSel(Math.min(ROWS - 1, active.r + 1), active.c); renderAll(); }
    });
    input.addEventListener('change', () => { /* 输入后回车提交 */ });
    function applyStyle(patch) {
      const key = active.r + ':' + active.c;
      const st = styles[key] || {};
      Object.keys(patch).forEach(k => { if (st[k]) delete st[k]; else st[k] = patch[k]; });
      if (!Object.keys(st).length) delete styles[key]; else styles[key] = st;
      renderAll(); markSel(active.r, active.c); autosave(); dirtyNow();
    }
    on(body, 'click', '#xl-save', () => save());
    on(body, 'click', '#xl-open', () => pickFile(f => { ref.file = f; loadData(); renderAll(); markSel(0, 0); saved = serialize(); title(); }));
    body.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } });
    on(body, 'click', '#xl-bold', () => applyStyle({ b: 1 }));
    on(body, 'click', '#xl-center', () => applyStyle({ ctr: 1 }));
    on(body, 'click', '#xl-money', () => applyStyle({ money: 1 }));
    on(body, 'click', '#xl-pct', () => applyStyle({ pct: 1 }));
    on(body, 'click', '#xl-sum', () => {
      let r = active.r - 1; const refs = [];
      while (r >= 0 && numeric(displayAt(r, active.c)) !== null) { refs.push(colName(active.c) + (r + 1)); r--; }
      if (!refs.length) { Shell.toast('Excel', '当前单元格上方没有可求和的数据。', 'excel'); return; }
      commit(active.r, active.c, '=SUM(' + refs[refs.length - 1] + ':' + refs[0] + ')');
    });
    on(body, 'click', '#xl-insrow', () => { data.splice(active.r, 0, []); while (data[active.r].length < COLS) data[active.r].push(''); data.pop(); renderAll(); markSel(active.r, active.c); autosave(); });
    on(body, 'click', '#xl-inscol', () => { data.forEach(r => r.splice(active.c, 0, '')); renderAll(); markSel(active.r, active.c); autosave(); });
    on(body, 'click', '#xl-delrow', () => { data.splice(active.r, 1); data.push([]); while (data[data.length - 1].length < COLS) data[data.length - 1].push(''); renderAll(); markSel(active.r, active.c); autosave(); });
    on(body, 'click', '#xl-delcol', () => { data.forEach(r => r.splice(active.c, 1, '')); renderAll(); markSel(active.r, active.c); autosave(); });

    function ensureFile() {
      if (ref.file) return ref.file;
      FS_DOCS.children = FS_DOCS.children || [];
      const nm = uniqueName(FS_DOCS.children, '新建 Excel 工作表', 'xlsx');
      FS_DOCS.children.push(FILE(nm, 'xlsx', '0 KB', nowStr(), ''));
      ref.file = FS_DOCS.children[FS_DOCS.children.length - 1];
      return ref.file;
    }
    let saved = serialize();
    function title() { api.setTitle((ref.file ? ref.file.name : '工作簿1') + (serialize() !== saved ? '*' : '') + ' - Excel'); }
    function save() {
      ensureFile(); saved = serialize(); saveFileContent(ref.file, saved); title();
      if (window.Cloud) Cloud.saveNow();
      Shell.toast('Excel', '已保存“' + ref.file.name + '”。', 'excel');
    }
    function pickFile(cb) {
      const files = (FS_DOCS.children || []).filter(f => f.type === 'file' && ['xls', 'xlsx', 'csv'].indexOf((f.ext || '').toLowerCase()) >= 0);
      if (!files.length) { Shell.dialog('打开工作簿', '文档文件夹中还没有可打开的工作簿。'); return; }
      const dim = h('<div class="modal-dim"><div class="modal" style="width:470px"><div class="mh"><span class="mi">' + mdl2('open-file', 32, '#217346') + '</span><span class="mt">打开工作簿</span></div>' +
        '<div class="mb"><div class="of-filelist">' + files.map((f, i) => '<div class="of-frow" data-i="' + i + '"><span class="fi">' + fileIcon(f) + '</span><span class="fn">' + esc(f.name) + '</span><em>' + esc(f.size || '—') + '</em></div>').join('') + '</div></div>' +
        '<div class="mf"><button class="btn" data-x="1">取消</button></div></div></div>');
      body.appendChild(dim);
      dim.addEventListener('click', e => {
        if (e.target === dim) return dim.remove();
        const row = e.target.closest('.of-frow');
        if (row) { cb(files[+row.dataset.i]); dim.remove(); return; }
        if (e.target.closest('[data-x]')) dim.remove();
      });
    }
    officeRibbonBind(body, {
      '保存': save,
      '另存为': () => { ensureFile(); editorSaveAs(api, ref, 'xlsx', serialize(), 'Excel'); saved = serialize(); title(); },
      '新建': () => { ref.file = null; styles = {}; loadData(); renderAll(); markSel(0, 0); saved = serialize(); title(); },
      '打开': () => pickFile(f => { ref.file = f; loadData(); renderAll(); markSel(0, 0); saved = serialize(); title(); }),
      '表格': () => { /* Excel 的网格本身就是表格 */ },
      '图片': () => Shell.toast('Excel', '表格已处于编辑状态，可直接输入公式。', 'excel')
    });
    markSel(0, 0);
    title();
  }
};

/* ===========================================================
   Office：PowerPoint
   =========================================================== */
APPS.powerpoint = {
  title: '演示文稿1 - PowerPoint', ic: 'powerpoint', w: 1040, h: 700, cls: 'app-ppt', barBg: '#c43e1c', barFg: '#fff',
  render(body, api, args) {
    const ref = { file: (args && args.file) || null };
    const THEMES = [
      { bg: '#ffffff', fg: '#1f1f1f', ac: '#c43e1c' },
      { bg: '#f6f2ea', fg: '#3b332b', ac: '#b8860b' },
      { bg: '#0f2f4a', fg: '#ffffff', ac: '#4fc3f7' },
      { bg: '#1f1f1f', fg: '#ffffff', ac: '#ff8a65' }
    ];
    const TPL = [
      { t: 'Windows 10 桌面复刻', b: ['使用 HTML / CSS / JavaScript 构建', '像素级还原界面与交互'], th: 0 },
      { t: '窗口管理', b: ['拖动 · 八向缩放 · 吸附', '最大化 / 最小化 / 还原'], th: 0 },
      { t: '图标系统', b: ['官方 Segoe MDL2 字形', '真实 Windows 应用图标，任意尺寸清晰'], th: 0 },
      { t: '全部预装应用', b: ['资源管理器 / Edge / 设置 / 计算器', '记事本 / 画图 / 照片 / 商店 / Office'], th: 0 }
    ];
    let slides = TPL.map(x => ({ t: x.t, b: x.b.slice(), th: x.th })), idx = 0;
    if (ref.file && ref.file.content) {
      try {
        const p = JSON.parse(ref.file.content);
        if (Array.isArray(p) && p.length) slides = p.map(x => ({ t: x.t || '', b: (x.b || []).slice(), th: x.th || 0 }));
      } catch (e) {}
    }
    body.innerHTML = officeRibbon('开始') +
      '<div class="of-tools">' +
      '<button class="of-tb of-primary" id="pp-save" title="保存">保存</button>' +
      '<button class="of-tb" id="pp-open" title="打开">打开</button>' +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" id="pp-add" title="新建幻灯片">+ 幻灯片</button>' +
      '<button class="of-tb" id="pp-del" title="删除幻灯片">删除</button>' +
      '<span class="of-sep"></span>' +
      '<span class="of-hint">主题</span>' +
      THEMES.map((th, i) => '<button class="of-theme" data-th="' + i + '" style="background:' + th.bg + ';border-color:' + th.ac + '"><i style="background:' + th.ac + '"></i></button>').join('') +
      '<span class="of-sep"></span>' +
      '<button class="of-tb" data-ppsize="28">A-</button>' +
      '<button class="of-tb" data-ppsize="40">A</button>' +
      '<button class="of-tb" data-ppsize="54">A+</button>' +
      '<button class="of-tb" id="pp-present" title="从头开始放映">▶ 放映</button>' +
      '</div>' +
      '<div class="pp-slide-wrap"><div class="pp-thumbs"></div><div class="pp-canvas"></div></div>' +
      '<div class="of-status"><span id="pp-status">第 1 张，共 ' + slides.length + ' 张</span><span class="spacer"></span><span id="pp-cloud">' + (window.Cloud && Cloud.isCloud() ? '已连接到 OneDrive' : (window.Cloud && Cloud.locked && Cloud.locked() ? '云存档未支持作者 · 仅本机保存' : '本机保存')) + '</span></div>';
    const thumbsEl = q('.pp-thumbs', body), canvasEl = q('.pp-canvas', body);
    let saved = JSON.stringify(slides);
    let edited = false;
    let t = null;
    let presenting = false;
    function title() { api.setTitle((ref.file ? ref.file.name : '演示文稿1') + (edited ? '*' : '') + ' - PowerPoint'); }
    function themeOf(s) { return THEMES[(s && s.th) || 0] || THEMES[0]; }
    function drawThumbs() {
      thumbsEl.innerHTML = slides.map((s, i) => {
        const th = themeOf(s);
        return '<div class="pp-thumb' + (i === idx ? ' on' : '') + '" data-i="' + i + '" style="background:' + th.bg + ';color:' + th.fg + '"><b style="color:' + th.ac + '">' + esc(s.t) + '</b>' +
          '<div style="font-size:7px;opacity:.75;margin-top:3px">' + esc((s.b && s.b[0]) || '') + '</div></div>';
      }).join('') + '<div class="pp-thumb" data-add="1" style="text-align:center;color:#666;font-size:11px">+ 新建幻灯片</div>';
    }
    function drawCanvas() {
      const s = slides[idx] || { t: '', b: [], th: 0 };
      const th = themeOf(s);
      canvasEl.innerHTML = '<div class="pp-slide" style="background:' + th.bg + '"><h1 contenteditable="true" spellcheck="false" style="color:' + th.ac + '">' + esc(s.t) + '</h1>' +
        (s.b || []).map(x => '<p contenteditable="true" spellcheck="false" style="color:' + th.fg + '">· ' + esc(x) + '</p>').join('') + '</div>' +
        '<div style="color:#ddd;font-size:12px">第 ' + (idx + 1) + ' 张，共 ' + slides.length + ' 张（标题与正文均可直接编辑）</div>';
      const st = q('#pp-status', body); if (st) st.textContent = '第 ' + (idx + 1) + ' 张，共 ' + slides.length + ' 张';
    }
    function draw() { drawThumbs(); drawCanvas(); title(); }
    function readSlide() {
      const s = slides[idx]; if (!s) return;
      const h1 = q('.pp-slide h1', canvasEl); if (h1) s.t = h1.textContent;
      s.b = qa('.pp-slide p', canvasEl).map(p => p.textContent.replace(/^·\s?/, ''));
    }
    function persist() {
      readSlide();
      saved = JSON.stringify(slides);
      if (ref.file) saveFileContent(ref.file, saved);
      edited = false;
      drawThumbs(); drawCanvas(); title();
    }
    function ensureFile() {
      if (ref.file) return ref.file;
      FS_DOCS.children = FS_DOCS.children || [];
      const nm = uniqueName(FS_DOCS.children, '新建 PowerPoint 演示文稿', 'pptx');
      FS_DOCS.children.push(FILE(nm, 'pptx', '0 KB', nowStr(), ''));
      ref.file = FS_DOCS.children[FS_DOCS.children.length - 1];
      return ref.file;
    }
    on(body, 'click', '.pp-thumb', (e, el) => {
      if (el.dataset.add) { readSlide(); slides.push({ t: '新幻灯片', b: ['点击编辑内容'], th: slides[idx] ? slides[idx].th : 0 }); idx = slides.length - 1; persist(); draw(); return; }
      readSlide(); idx = +el.dataset.i; draw();
    });
    on(body, 'click', '.of-theme', (e, el) => { readSlide(); slides[idx].th = +el.dataset.th; edited = true; draw(); persist(); });
    on(body, 'click', '#pp-add', () => { readSlide(); slides.push({ t: '新幻灯片', b: ['点击编辑内容'], th: slides[idx] ? slides[idx].th : 0 }); idx = slides.length - 1; persist(); draw(); });
    on(body, 'click', '#pp-del', () => {
      if (slides.length <= 1) { Shell.toast('PowerPoint', '演示文稿至少需要保留一张幻灯片。', 'powerpoint'); return; }
      Shell.dialog('删除幻灯片', '确定删除第 ' + (idx + 1) + ' 张幻灯片吗？', {
        icon: 'delete', iconColor: '#c43e1c',
        buttons: [{ label: '取消' }, { label: '删除', act: () => { slides.splice(idx, 1); idx = Math.max(0, idx - 1); persist(); draw(); Shell.toast('PowerPoint', '已删除幻灯片。', 'powerpoint'); } }]
      });
    });
    on(body, 'click', '[data-ppsize]', (e, el) => {
      const px = +el.dataset.ppsize;
      const h1 = q('.pp-slide h1', canvasEl); if (h1) { h1.style.fontSize = px + 'px'; readSlide(); edited = true; title(); }
    });
    let showEl = null;
    function present(start) {
      let i = start || 0; presenting = true;
      showEl = h('<div class="pp-show"><div class="pp-show-stage"></div><div class="pp-show-bar"><span class="pp-show-n"></span><button class="btn" data-pnav="-1">上一张</button><button class="btn" data-pnav="1">下一张</button><button class="btn" data-pexit="1">结束放映</button></div></div>');
      body.appendChild(showEl);
      const stage = q('.pp-show-stage', showEl);
      function frame() {
        const s = slides[i] || { t: '', b: [], th: 0 };
        const th = themeOf(s);
        stage.innerHTML = '<div class="pp-show-slide" style="background:' + th.bg + ';color:' + th.fg + '"><h1 style="color:' + th.ac + '">' + esc(s.t) + '</h1>' +
          (s.b || []).map(x => '<p>' + esc(x) + '</p>').join('') + '</div>';
        const n = q('.pp-show-n', showEl); if (n) n.textContent = (i + 1) + ' / ' + slides.length;
      }
      on(showEl, 'click', '[data-pnav]', (e, el) => { i += +el.dataset.pnav; if (i < 0) i = 0; if (i >= slides.length) i = slides.length - 1; frame(); });
      on(showEl, 'click', '[data-pexit]', () => exitPresent());
      function key(e) {
        if (!presenting) return;
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); i = Math.min(slides.length - 1, i + 1); frame(); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); i = Math.max(0, i - 1); frame(); }
        else if (e.key === 'Escape') exitPresent();
      }
      document.addEventListener('keydown', key);
      showEl._key = key;
      frame();
    }
    function exitPresent() {
      presenting = false;
      if (showEl && showEl._key) document.removeEventListener('keydown', showEl._key);
      if (showEl) { showEl.remove(); showEl = null; }
    }
    on(body, 'click', '#pp-save', () => save());
    on(body, 'click', '#pp-open', () => pickFile());
    body.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } });
    on(body, 'click', '#pp-present', () => present(0));
    canvasEl.addEventListener('input', () => { edited = true; title(); clearTimeout(t); t = setTimeout(() => { readSlide(); persist(); }, 700); });
    function save() {
      readSlide(); ensureFile(); saved = JSON.stringify(slides); saveFileContent(ref.file, saved); edited = false; title();
      if (window.Cloud) Cloud.saveNow();
      Shell.toast('PowerPoint', '已保存“' + ref.file.name + '”。', 'powerpoint');
    }
    function pickFile(cb) {
      const files = (FS_DOCS.children || []).filter(f => f.type === 'file' && ['ppt', 'pptx'].indexOf((f.ext || '').toLowerCase()) >= 0);
      if (!files.length) { Shell.dialog('打开演示文稿', '文档文件夹中还没有可打开的演示文稿。'); return; }
      const dim = h('<div class="modal-dim"><div class="modal" style="width:470px"><div class="mh"><span class="mi">' + mdl2('open-file', 32, '#c43e1c') + '</span><span class="mt">打开演示文稿</span></div>' +
        '<div class="mb"><div class="of-filelist">' + files.map((f, i) => '<div class="of-frow" data-i="' + i + '"><span class="fi">' + fileIcon(f) + '</span><span class="fn">' + esc(f.name) + '</span><em>' + esc(f.size || '—') + '</em></div>').join('') + '</div></div>' +
        '<div class="mf"><button class="btn" data-x="1">取消</button></div></div></div>');
      body.appendChild(dim);
      dim.addEventListener('click', e => {
        if (e.target === dim) return dim.remove();
        const row = e.target.closest('.of-frow');
        if (row) {
          const f = files[+row.dataset.i];
          try { const p = JSON.parse(f.content); if (Array.isArray(p) && p.length) { slides = p.map(x => ({ t: x.t || '', b: (x.b || []).slice(), th: x.th || 0 })); idx = 0; ref.file = f; saved = JSON.stringify(slides); edited = false; draw(); } } catch (e2) { Shell.dialog('打开失败', '“' + f.name + '”不是有效的演示文稿。'); }
          dim.remove();
        }
        if (e.target.closest('[data-x]')) dim.remove();
      });
    }
    officeRibbonBind(body, {
      '保存': save,
      '另存为': () => { readSlide(); ensureFile(); editorSaveAs(api, ref, 'pptx', JSON.stringify(slides), 'PowerPoint'); saved = JSON.stringify(slides); },
      '新建': () => { ref.file = null; slides = TPL.map(x => ({ t: x.t, b: x.b.slice(), th: x.th })); idx = 0; saved = JSON.stringify(slides); edited = false; draw(); },
      '打开': () => pickFile(),
      '图片': () => Shell.toast('PowerPoint', '可在幻灯片中直接编辑标题与正文。', 'powerpoint')
    });
    draw();
    onBodyClose(body, exitPresent);
  }
};

/* ===========================================================
   Office：OneNote
   =========================================================== */
APPS.onenote = {
  title: 'OneNote', ic: 'onenote', w: 1000, h: 680,
  render(body, api) {
    function chkRow(on, text) {
      return '<div style="display:flex;gap:10px;align-items:flex-start;margin-bottom:8px"><span class="chk' + (on ? ' on' : '') + '" data-chk="1"></span><span>' + text + '</span></div>';
    }
    const DEF = [
      { n: '个人笔记本', sec: [
        { n: '快速笔记', pages: [
          { t: '本周计划', h: '<div>完成桌面复刻项目的窗口管理器</div><div>整理全部矢量图标资源</div>' + chkRow(true, '补齐全部预装应用的界面') + chkRow(false, '逐页验证打开与资源对齐') + '<div style="margin-top:14px;color:#6a737b">提示：点击左侧笔记本与分区可切换页面。</div>' },
          { t: '读书笔记', h: '<div>矢量图标在任何尺寸下都保持清晰。</div><div>—— 摘自设计规范</div>' }
        ] },
        { n: '待办事项', pages: [
          { t: '今天要做', h: chkRow(false, '回复邮件') + chkRow(true, '提交周报') + chkRow(false, '准备评审材料') }
        ] },
        { n: '灵感收集', pages: [
          { t: '灵感', h: '<div>用 HTML / CSS / JavaScript 构建一套完整的桌面系统外壳。</div>' }
        ] }
      ] },
      { n: '工作笔记', sec: [
        { n: '会议记录', pages: [
          { t: '项目评审', h: '<div>时间：周三 14:00</div><div>地点：3 号会议室</div><div>议题：界面细节对齐原始系统</div>' }
        ] }
      ] },
      { n: '会议记录', sec: [
        { n: '周会', pages: [ { t: '周会纪要', h: '<div>确定本周任务分工。</div>' } ] }
      ] }
    ];
    const store = loadAppData('onenote', null) || {};
    let books = (Array.isArray(store.books) && store.books.length) ? store.books : DEF;
    let bi = typeof store.bi === 'number' ? store.bi : 0;
    let si = typeof store.si === 'number' ? store.si : 0;
    let pi = typeof store.pi === 'number' ? store.pi : 0;
    let term = '', searchOpen = false, dirty = false;
    const cl = (v, n) => Math.max(0, Math.min(v, Math.max(0, n - 1)));
    function book() { return books[cl(bi, books.length)]; }
    function sec() { const b = book(); return (b.sec || [])[cl(si, (b.sec || []).length)] || { n: '', pages: [] }; }
    function page() { const s = sec(); return (s.pages || [])[cl(pi, (s.pages || []).length)]; }
    function normalize() { bi = cl(bi, books.length); si = cl(si, (book().sec || []).length); pi = cl(pi, (sec().pages || []).length); }
    function persist() {
      const slim = books.slice(0, 3).map(b => ({ n: String(b.n).slice(0, 30), sec: (b.sec || []).slice(0, 3).map(s => ({
        n: String(s.n).slice(0, 30), pages: (s.pages || []).slice(0, 6).map(p => ({ t: String(p.t || '').slice(0, 40), h: String(p.h || '').slice(0, 900) }))
      })) }));
      saveAppData('onenote', { books: slim, bi: bi, si: si, pi: pi });
    }
    function cleanChk(html) { const d = h('<div>' + (html || '') + '</div>'); qa('.chk', d).forEach(c => { c.innerHTML = ''; }); return d.innerHTML; }
    function decorate(root) { qa('.chk', root).forEach(c => { c.innerHTML = c.classList.contains('on') ? mdl2('check-mark', 11, '#fff') : ''; }); }
    function pgText(p) { return esc(String(p.h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 36)) || '空白页面'; }

    body.innerHTML =
      '<div class="uwp"><div class="uwp-head" style="background:#7719aa;color:#fff">' +
      mdl2('global-nav-button', 16, '#fff') + '<span class="uwp-title">OneNote</span>' +
      '<span class="spacer" style="flex:1"></span>' +
      '<button class="btn ghost" data-on="search" title="搜索" style="padding:4px">' + mdl2('search', 16, '#fff') + '</button>' +
      '<button class="btn ghost" data-on="share" title="共享" style="padding:4px">' + mdl2('share', 16, '#fff') + '</button>' +
      '<button class="btn ghost" data-on="addpage" title="新建页面" style="padding:4px">' + mdl2('page-add', 16, '#fff') + '</button></div>' +
      '<div class="uwp-body"><div class="uwp-nav" id="on-nav"></div>' +
      '<div class="on-mid" style="width:220px;flex:none;border-right:1px solid #ececec;display:flex;flex-direction:column;background:#fafafa"><div class="on-mid-h"></div><div class="on-mid-list" style="flex:1;overflow-y:auto"></div></div>' +
      '<div class="uwp-content" style="padding:0;background:#fff;display:flex;flex-direction:column">' +
      '<div class="on-tools" style="flex:none;display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid #ececec;align-items:center">' +
      '<button class="btn ghost" data-tool="todo" title="插入待办">' + mdl2('checkbox', 16) + '</button>' +
      '<button class="btn ghost" data-tool="bold" title="加粗">' + mdl2('text-document-edit', 16) + '</button>' +
      '<button class="btn ghost" data-tool="ul" title="项目符号">' + mdl2('list', 16) + '</button>' +
      '<span style="flex:1"></span>' +
      '<button class="btn ghost" data-tool="del" title="删除页面">' + mdl2('delete', 16) + '</button>' +
      '<button class="btn ghost" data-tool="save" title="保存">' + mdl2('save', 16) + '</button>' +
      '</div>' +
      '<input class="on-title" spellcheck="false" style="flex:none;border:0;outline:0;font-size:22px;font-weight:600;padding:14px 30px 6px;color:#333">' +
      '<div class="on-body" contenteditable="true" spellcheck="false" style="flex:1;overflow-y:auto;padding:6px 30px 26px;font-size:13px;line-height:1.9;color:#333"></div>' +
      '</div></div></div>';
    const navEl = q('#on-nav', body), midH = q('.on-mid-h', body), midList = q('.on-mid-list', body),
          edTitle = q('.on-title', body), edBody = q('.on-body', body), tools = q('.on-tools', body);

    function renderNav() {
      navEl.innerHTML = '<div class="nav-group">笔记本</div>' +
        books.map((b, i) => '<div class="nav-item' + (i === bi ? ' on' : '') + '" data-book="' + i + '"><span class="ni">' + mdl2('folder', 18) + '</span>' + esc(b.n) + '</div>').join('') +
        '<div class="nav-group">分区</div>' +
        (book().sec || []).map((s, i) => '<div class="nav-item' + (i === si ? ' on' : '') + '" data-sec="' + i + '" style="padding-left:30px"><span class="ni">' + mdl2('page', 16) + '</span>' + esc(s.n) + '</div>').join('');
    }
    function filteredPages() {
      if (!term) return (sec().pages || []).map((p, i) => ({ si: si, pi: i, page: p }));
      const out = [];
      (book().sec || []).forEach((s, ix) => (s.pages || []).forEach((p, k) => {
        if (((p.t || '') + ' ' + (p.h || '')).toLowerCase().indexOf(term.toLowerCase()) >= 0) out.push({ si: ix, pi: k, page: p });
      }));
      return out;
    }
    function renderMidHeader() {
      if (searchOpen) {
        midH.innerHTML = '<input class="on-search" placeholder="搜索全部页面" value="' + esc(term) + '" style="width:100%;border:0;outline:0;padding:9px 12px;font-size:12.5px;box-sizing:border-box">';
        const inp = q('.on-search', midH);
        inp.addEventListener('input', () => { term = inp.value.trim(); renderMidList(); });
        inp.addEventListener('keydown', e => e.stopPropagation());
        inp.focus();
      } else {
        midH.innerHTML = '<div style="font-size:12px;color:#6a737b;padding:9px 12px">' + (term ? '搜索结果 ' + filteredPages().length + ' 项' : '页面 ' + (sec().pages || []).length + ' 项') + '</div>';
      }
    }
    function renderMidList() {
      const list = filteredPages();
      midList.innerHTML = list.length ? list.map(x => {
        const on = x.si === si && x.pi === pi;
        return '<div class="on-page" data-si="' + x.si + '" data-pi="' + x.pi + '" style="padding:8px 12px;border-bottom:1px solid #f2f2f2;cursor:pointer' + (on ? ';background:#ede3f5' : '') + '"><div style="font-size:12.5px;font-weight:600">' + esc(x.page.t || '无标题') + '</div><div style="font-size:11px;color:#8a9099;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + pgText(x.page) + '</div></div>';
      }).join('') : '<div style="padding:12px;color:#8a9099;font-size:12px">没有匹配的页面</div>';
    }
    function renderEditor() {
      const p = page();
      edTitle.value = p ? (p.t || '') : '';
      edBody.innerHTML = p ? (p.h || '') : '';
      decorate(edBody);
      dirty = false;
      api.setTitle('OneNote · ' + (p ? (p.t || '无标题') : '无标题'));
    }
    function renderAll() { normalize(); renderNav(); renderMidHeader(); renderMidList(); renderEditor(); }

    on(navEl, 'click', '[data-book]', (e, el) => { bi = +el.dataset.book; si = 0; pi = 0; persist(); renderAll(); });
    on(navEl, 'click', '[data-sec]', (e, el) => { si = +el.dataset.sec; pi = 0; persist(); renderAll(); });
    on(midList, 'click', '.on-page', (e, el) => { si = +el.dataset.si; pi = +el.dataset.pi; term = ''; searchOpen = false; persist(); renderAll(); });
    let t = null;
    edTitle.addEventListener('input', () => { const p = page(); if (p) p.t = edTitle.value; dirty = true; api.setTitle('OneNote · ' + edTitle.value + '*'); clearTimeout(t); t = setTimeout(() => { persist(); renderMidList(); renderNav(); }, 600); });
    edTitle.addEventListener('keydown', e => e.stopPropagation());
    edBody.addEventListener('input', () => { const p = page(); if (p) p.h = cleanChk(edBody.innerHTML); dirty = true; clearTimeout(t); t = setTimeout(() => { persist(); renderMidList(); }, 600); });
    edBody.addEventListener('click', e => {
      const c = e.target.closest('.chk'); if (!c) return;
      c.classList.toggle('on'); c.innerHTML = c.classList.contains('on') ? mdl2('check-mark', 11, '#fff') : '';
      const p = page(); if (p) p.h = cleanChk(edBody.innerHTML); persist();
    });
    edBody.addEventListener('keydown', e => e.stopPropagation());
    function addPage() { const s = sec(); s.pages = s.pages || []; s.pages.push({ t: '新页面', h: '' }); pi = s.pages.length - 1; persist(); renderAll(); q('.on-title', body).focus(); }
    on(tools, 'mousedown', '.btn', e => e.preventDefault());
    on(tools, 'click', '[data-tool]', (e, el) => {
      const k = el.dataset.tool;
      if (k === 'save') { const p = page(); if (p) p.h = cleanChk(edBody.innerHTML); persist(); dirty = false; Shell.toast('OneNote', '已保存“' + (page() ? page().t : '') + '”。', 'onenote'); return; }
      if (k === 'del') { const s = sec(); if (s.pages && s.pages.length) { s.pages.splice(pi, 1); if (!s.pages.length) s.pages.push({ t: '无标题页面', h: '' }); persist(); renderAll(); Shell.toast('OneNote', '已删除该页面。', 'delete'); } return; }
      edBody.focus();
      if (k === 'bold') try { document.execCommand('bold'); } catch (er) {}
      else if (k === 'ul') try { document.execCommand('insertUnorderedList'); } catch (er) {}
      else if (k === 'todo') try { document.execCommand('insertHTML', false, chkRow(false, '待办事项')); } catch (er) {}
      const p = page(); if (p) p.h = cleanChk(edBody.innerHTML); decorate(edBody); persist(); renderMidList();
    });
    on(body, 'click', '[data-on]', (e, el) => {
      const k = el.dataset.on;
      if (k === 'search') { searchOpen = !searchOpen; if (!searchOpen) term = ''; renderMidHeader(); renderMidList(); }
      else if (k === 'addpage') addPage();
      else if (k === 'share') {
        const b = book(), s = sec(), p = page();
        const link = 'https://onenote.local/' + encodeURIComponent(b.n) + '/' + encodeURIComponent(s.n) + '/' + encodeURIComponent(p ? p.t : '');
        const ok = (typeof copyText === 'function') && copyText(link);
        Shell.toast('OneNote', ok ? '共享链接已复制到剪贴板。' : '共享链接：' + link, 'share');
      }
    });

    renderAll();
    onBodyClose(body, () => { persist(); });
  }
};

/* ===========================================================
   联系人 / 相机 / 录音机
   =========================================================== */
APPS.people = {
  title: '邮件和日历', ic: 'people', w: 960, h: 640, single: true,
  render(body, api) {
    const DEF = [
      { n: '张伟', e: 'zhangwei@example.com', p: '138 0000 0001', c: '#0078d7', grp: '同事', fav: true },
      { n: '李娜', e: 'lina@example.com', p: '138 0000 0002', c: '#c0392b', grp: '同事', fav: false },
      { n: '王芳', e: 'wangfang@example.com', p: '138 0000 0003', c: '#107c10', grp: '朋友', fav: true },
      { n: '刘洋', e: 'liuyang@example.com', p: '138 0000 0004', c: '#8e44ad', grp: '家人', fav: false },
      { n: '陈静', e: 'chenjing@example.com', p: '138 0000 0005', c: '#e67e22', grp: '朋友', fav: false },
      { n: '赵磊', e: 'zhaolei@example.com', p: '138 0000 0006', c: '#16a085', grp: '同事', fav: false },
      { n: '孙丽', e: 'sunli@example.com', p: '138 0000 0007', c: '#2c3e50', grp: '家人', fav: true },
      { n: '周强', e: 'zhouqiang@example.com', p: '138 0000 0008', c: '#d35400', grp: '朋友', fav: false }
    ];
    const store = loadAppData('people', null) || {};
    let ppl = (Array.isArray(store.ppl) && store.ppl.length) ? store.ppl : DEF;
    const VIEWS = ['联系人', '收藏', '组'];
    let view = (store.view && VIEWS.indexOf(store.view) >= 0) ? store.view : '联系人';
    let term = '', sel = typeof store.sel === 'number' ? store.sel : 0;
    function persist() { saveAppData('people', { ppl: ppl.slice(0, 40).map(x => ({ n: x.n, e: x.e, p: x.p, c: x.c, grp: x.grp, fav: !!x.fav })), view: view, sel: sel }); }
    function cur() { return ppl[sel]; }
    function listFor() {
      let arr = view === '收藏' ? ppl.filter(p => p.fav) : ppl.slice();
      if (term) { const t = term.toLowerCase(); arr = arr.filter(p => (p.n + ' ' + p.e + ' ' + (p.p || '') + ' ' + (p.grp || '')).toLowerCase().indexOf(t) >= 0); }
      return arr;
    }

    body.innerHTML = uwpFrame({
      title: '邮件和日历', wide: true, pad: 'padding:0',
      head: '<span class="spacer" style="flex:1"></span><div class="st-search" style="max-width:220px;margin-right:8px">' + mdl2('search', 14, '#5f6368') + '<input class="pc-search" placeholder="搜索联系人"></div>' +
        '<button class="btn acc" data-pact="add">' + mdl2('people-add', 14, '#fff') + '新建联系人</button>',
      nav: [{ i: 'contact', t: '联系人', on: view === '联系人' }, { i: 'favorite-star', t: '收藏', on: view === '收藏' }, { i: 'people', t: '组', on: view === '组' }],
      content: '<div style="display:flex;height:100%;min-height:0"><div class="info-page" style="flex:1"><div class="h pc-title"></div><div class="s pc-sub"></div><div class="pc-list"></div></div>' +
        '<div class="pc-detail" style="width:270px;flex:none;border-left:1px solid #ececec;padding:18px;overflow-y:auto;background:#fafafa;box-sizing:border-box"></div></div>'
    });
    const navEls = qa('.uwp-nav .nav-item', body);
    const listEl = q('.pc-list', body), detailEl = q('.pc-detail', body),
          titleEl = q('.pc-title', body), subEl = q('.pc-sub', body), search = q('.pc-search', body);

    function personCard(p, i) {
      return '<div class="person" data-i="' + i + '" style="cursor:pointer;position:relative">' +
        (p.fav ? '<span style="position:absolute;top:0;right:6px">' + mdl2('favorite-star-fill', 12, '#e8b007') + '</span>' : '') +
        '<div class="av" style="background:' + p.c + '">' + esc(p.n.charAt(0)) + '</div>' +
        '<div class="nm">' + esc(p.n) + '</div><div class="em">' + esc(p.e) + '</div></div>';
    }
    function renderList() {
      navEls.forEach((el, i) => el.classList.toggle('on', VIEWS[i] === view));
      const arr = listFor();
      titleEl.textContent = view;
      subEl.textContent = view === '组' ? ('按分组显示 · 共 ' + ppl.length + ' 位联系人') : ('共 ' + arr.length + ' 位联系人');
      if (view === '组' && !term) {
        const groups = {};
        arr.forEach(p => { const g = p.grp || '其他'; (groups[g] = groups[g] || []).push(p); });
        listEl.innerHTML = Object.keys(groups).map(g =>
          '<div style="font-size:13px;font-weight:600;margin:14px 0 8px">' + esc(g) + '（' + groups[g].length + '）</div>' +
          '<div class="people-grid">' + groups[g].map(p => personCard(p, ppl.indexOf(p))).join('') + '</div>').join('') ||
          '<div style="color:#8a9099;font-size:12.5px">暂无联系人</div>';
      } else {
        listEl.innerHTML = arr.length ? '<div class="people-grid">' + arr.map(p => personCard(p, ppl.indexOf(p))).join('') + '</div>'
          : '<div style="color:#8a9099;font-size:12.5px">没有匹配的联系人</div>';
      }
      renderDetail();
    }
    function renderDetail() {
      const p = cur();
      if (!p) { detailEl.innerHTML = '<div style="color:#8a9099;font-size:12.5px">选择一个联系人查看详情</div>'; return; }
      detailEl.innerHTML =
        '<div style="width:84px;height:84px;border-radius:50%;background:' + p.c + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:32px;margin:10px auto 12px">' + esc(p.n.charAt(0)) + '</div>' +
        '<div style="text-align:center;font-size:16px;font-weight:600">' + esc(p.n) + '</div>' +
        '<div style="text-align:center;font-size:11.5px;color:#7a7a7a;margin-top:2px">' + esc(p.grp || '未分组') + '</div>' +
        '<div style="margin-top:16px;font-size:12.5px;line-height:2">' +
        '<div><b>邮箱</b><br>' + esc(p.e) + '</div><div style="margin-top:6px"><b>电话</b><br>' + esc(p.p || '—') + '</div></div>' +
        '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
        '<button class="btn" data-dact="fav">' + (p.fav ? '取消收藏' : '加入收藏') + '</button>' +
        '<button class="btn acc" data-dact="mail">发邮件</button>' +
        '<button class="btn" data-dact="call">通话</button>' +
        '<button class="btn ghost" data-dact="del">删除</button></div>';
    }

    on(listEl, 'click', '.person', (e, el) => { sel = +el.dataset.i; persist(); renderList(); });
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => {
      const i = navEls.indexOf(el); if (i < 0) return; view = VIEWS[i]; persist(); renderList();
    });
    on(detailEl, 'click', '[data-dact]', (e, el) => {
      const p = cur(); if (!p) return; const k = el.dataset.dact;
      if (k === 'fav') { p.fav = !p.fav; persist(); renderList(); Shell.toast('邮件和日历', p.fav ? '已加入收藏。' : '已取消收藏。', 'favorite-star'); }
      else if (k === 'mail') { Shell.toast('邮件和日历', '正在为 ' + p.n + ' 撰写邮件…', 'mail'); if (window.WM) WM.open('mail'); }
      else if (k === 'call') { Shell.toast('邮件和日历', '正在呼叫 ' + p.n + '（' + (p.p || '无号码') + '）…', 'contact-card'); }
      else if (k === 'del') Shell.dialog('删除联系人', '确定要删除“' + p.n + '”吗？', {
        buttons: [{ label: '删除', act: () => { ppl.splice(sel, 1); if (sel >= ppl.length) sel = Math.max(0, ppl.length - 1); persist(); renderList(); Shell.toast('邮件和日历', '已删除联系人。', 'delete'); } }, { label: '取消' }]
      });
    });
    on(body, 'click', '[data-pact="add"]', () => {
      const n = prompt('联系人姓名', '新联系人'); if (!n) return;
      const e = prompt('电子邮件', 'user@example.com') || '';
      const ph = prompt('电话号码（可留空）', '') || '';
      const colors = ['#0078d7', '#c0392b', '#107c10', '#8e44ad', '#e67e22', '#16a085'];
      ppl.push({ n: n, e: e, p: ph, c: colors[ppl.length % colors.length], grp: '其他', fav: false });
      sel = ppl.length - 1; persist(); renderList(); Shell.toast('邮件和日历', '已添加联系人“' + n + '”。', 'people-add');
    });
    if (search) {
      search.addEventListener('input', e => { term = e.target.value.trim(); renderList(); });
      search.addEventListener('keydown', e => e.stopPropagation());
    }
    if (sel >= ppl.length) sel = 0;
    renderList();
    api.setTitle('邮件和日历');
  }
};

APPS.camera = {
  title: '相机', ic: 'camera', w: 900, h: 640, cls: 'app-camera', barBg: '#1f1f1f', barFg: '#fff', single: true,
  render(body, api) {
    let mode = 'photo', facing = 'user', grid = false, mirror = true, timer3 = false;
    let stream = null, fbIv = null, fbCv = null, rec = null, recSim = false, recT0 = 0, recIv = null;
    const photos = [], clips = [];
    const video = h('<video autoplay playsinline muted style="width:100%;height:100%;object-fit:cover"></video>');

    body.innerHTML =
      '<div class="uwp dark" style="background:#1f1f1f"><div class="uwp-head" style="background:#1f1f1f;color:#fff">' +
      mdl2('camera', 16, '#fff') + '<span class="uwp-title">相机</span><span class="spacer" style="flex:1"></span>' +
      '<button class="btn ghost" data-cam="flip" title="切换摄像头" style="padding:4px">' + mdl2('sync', 16, '#fff') + '</button>' +
      '<button class="btn ghost" data-cam="settings" title="设置" style="padding:4px">' + mdl2('settings', 16, '#fff') + '</button></div>' +
      '<div class="uwp-body" style="flex-direction:column;position:relative">' +
      '<div class="cam-stage" style="background-image:none">' +
      '<div class="cam-host" style="position:absolute;inset:0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#000"></div>' +
      '<div class="cam-grid" style="position:absolute;inset:0;display:none;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.35) 1px,transparent 1px);background-size:33.33% 33.33%"></div>' +
      '<div class="cam-status" style="position:absolute;left:12px;top:10px;color:#fff;font-size:12px;background:rgba(0,0,0,.45);padding:3px 10px;border-radius:12px"></div>' +
      '<div class="cam-badge-rec" style="position:absolute;right:12px;top:10px;display:none;color:#fff;font-size:12px;background:rgba(208,52,44,.85);padding:3px 10px;border-radius:12px">● REC 0:00</div>' +
      '<div class="cam-countdown" style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-size:84px;color:#fff;text-shadow:0 0 14px #000"></div></div>' +
      '<div class="cam-bar">' +
      '<div data-cam="gallery" title="相册" style="cursor:pointer;position:relative">' + mdl2('photo-collection', 22, '#fff') +
      '<span class="cam-gcount" style="position:absolute;top:-4px;right:-8px;font-size:10px;background:#0078d7;color:#fff;border-radius:8px;padding:0 5px;display:none">0</span></div>' +
      '<button class="cam-shutter" data-cam="shutter"></button>' +
      '<div data-cam="mode" title="切换到录像" style="cursor:pointer">' + mdl2('video', 24, '#fff') + '</div>' +
      '</div></div></div>';
    const host = q('.cam-host', body), statusEl = q('.cam-status', body), badge = q('.cam-badge-rec', body),
          gridEl = q('.cam-grid', body), cdEl = q('.cam-countdown', body), shutter = q('.cam-shutter', body),
          gcount = q('.cam-gcount', body), modeEl = q('[data-cam="mode"]', body);
    const settings = h('<div class="cam-set" style="position:absolute;right:8px;top:8px;width:220px;background:#2b2b2b;border:1px solid #444;color:#eee;font-size:12.5px;display:none;z-index:5;box-shadow:0 8px 24px rgba(0,0,0,.5)">' +
      '<div class="cs-row" data-s="grid" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #3a3a3a">网格线<span class="toggle"></span></div>' +
      '<div class="cs-row" data-s="mirror" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #3a3a3a">镜像前置<span class="toggle"></span></div>' +
      '<div class="cs-row" data-s="timer" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px">3 秒计时<span class="toggle"></span></div>' +
      '</div>');
    q('.uwp-body', body).appendChild(settings);
    qa('.toggle', settings).forEach((tg, i) => tg.classList.toggle('on', [grid, mirror, timer3][i]));

    function setStatus(t) { statusEl.textContent = t; }
    function applyMirror() { video.style.transform = (mirror && facing === 'user') ? 'scaleX(-1)' : 'none'; }
    function updateGallery() {
      const n = photos.length + clips.length;
      gcount.style.display = n ? 'block' : 'none';
      gcount.textContent = n;
      if (q('.cam-gallery', body)) renderGallery();
    }
    function renderGallery() {
      const panel = q('.cam-gallery', body); if (!panel) return;
      panel.innerHTML = (photos.length || clips.length)
        ? photos.map((t, i) => '<img src="' + t + '" data-photo="' + i + '" style="height:64px;border-radius:4px;cursor:pointer;flex:none">').join('') +
          clips.map(c => '<div style="height:64px;min-width:96px;flex:none;border-radius:4px;background:#333;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px">' + mdl2('video', 18, '#fff') + mmss(c.sec) + '</div>').join('')
        : '<div style="color:#bbb;font-size:12.5px;padding:8px">还没有拍摄内容，点击快门开始拍照或录像。</div>';
    }
    function openGallery() {
      const ex = q('.cam-gallery', body);
      if (ex) { ex.remove(); return; }
      const panel = h('<div class="cam-gallery" style="position:absolute;left:0;right:0;bottom:64px;background:rgba(20,20,20,.92);padding:10px;display:flex;gap:8px;overflow-x:auto"></div>');
      q('.uwp-body', body).appendChild(panel);
      renderGallery();
    }
    function fallback() {
      host.innerHTML = '';
      const cv = document.createElement('canvas'); cv.width = 800; cv.height = 520;
      cv.style.cssText = 'width:100%;height:100%;object-fit:cover';
      host.appendChild(cv); fbCv = cv;
      const g = cv.getContext('2d'); let k = 0;
      fbIv = setInterval(() => {
        k += 0.03;
        const grd = g.createLinearGradient(0, 0, 800, 520);
        grd.addColorStop(0, 'hsl(' + ((k * 30) % 360) + ',45%,22%)');
        grd.addColorStop(1, 'hsl(' + ((k * 30 + 60) % 360) + ',45%,12%)');
        g.fillStyle = grd; g.fillRect(0, 0, 800, 520);
        g.fillStyle = 'rgba(255,255,255,.12)';
        for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(120 + i * 100 + Math.sin(k + i) * 28, 390, 38 + Math.sin(k + i) * 12, 0, 7); g.fill(); }
        g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText('模拟画面（未检测到摄像头）', 24, 42);
        if (timer3) { g.font = '13px sans-serif'; g.fillText('已启用 3 秒计时', 24, 70); }
      }, 90);
      setStatus('未检测到摄像头，已切换到模拟画面');
    }
    async function startCam() {
      try {
        stream = await getCameraStream(facing);
        video.srcObject = stream; applyMirror();
        host.innerHTML = ''; host.appendChild(video);
        await video.play().catch(() => {});
        setStatus('相机已就绪 · ' + (facing === 'user' ? '前置' : '后置'));
      } catch (e) { fallback(); }
    }
    function capture() {
      const src = fbCv || video;
      const cv = document.createElement('canvas');
      let w = 640, hh = 400;
      if (src && src.videoWidth) { w = src.videoWidth; hh = src.videoHeight; }
      else if (src && src.width) { w = src.width; hh = src.height; }
      cv.width = w; cv.height = hh;
      try { cv.getContext('2d').drawImage(src, 0, 0, w, hh); } catch (e) {}
      const tw = 150, thh = Math.round(tw * hh / w);
      const tc = document.createElement('canvas'); tc.width = tw; tc.height = thh;
      tc.getContext('2d').drawImage(cv, 0, 0, tw, thh);
      photos.push(tc.toDataURL('image/jpeg', 0.55));
      const nm = '照片 ' + isoDate() + ' ' + pad2(new Date().getHours()) + pad2(new Date().getMinutes()) + pad2(new Date().getSeconds());
      addFileTo(FS_PICS, nm, 'jpg', '', '1.2 MB');
      const fl = h('<div style="position:absolute;inset:0;background:#fff;opacity:.85;pointer-events:none"></div>');
      q('.cam-stage', body).appendChild(fl); setTimeout(() => fl.remove(), 130);
      updateGallery();
      Shell.toast('相机', '已拍摄照片并保存到“图片”文件夹。', 'photo-2');
    }
    function startRec() {
      recT0 = Date.now(); recSim = !(window.MediaRecorder && stream);
      if (!recSim) { try { rec = new MediaRecorder(stream); rec.ondataavailable = () => {}; rec.start(); } catch (e) { recSim = true; rec = null; } }
      badge.style.display = 'block'; badge.textContent = '● REC 0:00';
      recIv = setInterval(() => { badge.textContent = '● REC ' + mmss(Math.floor((Date.now() - recT0) / 1000)); }, 250);
      setStatus('正在录像…');
    }
    function stopRec() {
      const secs = Math.max(1, Math.round((Date.now() - recT0) / 1000));
      if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
      clearInterval(recIv); recIv = null; badge.style.display = 'none';
      clips.push({ sec: secs });
      const nm = '录像 ' + isoDate() + ' ' + pad2(new Date().getHours()) + pad2(new Date().getMinutes());
      addFileTo(FS_VIDEO, nm, 'mp4', '', Math.max(1, Math.round(secs * 0.9)) + ' MB');
      setStatus('相机已就绪 · ' + (facing === 'user' ? '前置' : '后置'));
      updateGallery();
      Shell.toast('相机', '已录制 ' + mmss(secs) + '，保存到“视频”文件夹。', 'video');
    }
    function shut() {
      if (mode === 'video') { if (rec || recSim) stopRec(); return; }
      if (timer3) {
        let n = 3; cdEl.style.display = 'flex'; cdEl.textContent = n;
        const iv = setInterval(() => { n--; if (n > 0) cdEl.textContent = n; else { clearInterval(iv); cdEl.style.display = 'none'; capture(); } }, 1000);
      } else capture();
    }
    function setMode(m) {
      if (rec || recSim) stopRec();
      mode = m;
      modeEl.innerHTML = mdl2(m === 'photo' ? 'video' : 'photo-2', 24, '#fff');
      modeEl.title = m === 'photo' ? '切换到录像' : '切换到拍照';
      shutter.style.background = m === 'video' ? '#d0342c' : '#fff';
      setStatus('模式：' + (m === 'photo' ? '拍照' : '录像'));
    }
    async function flip() {
      if (rec || recSim) return;
      facing = facing === 'user' ? 'environment' : 'user';
      if (stream) { stopStream(stream); stream = null; }
      if (fbIv) { clearInterval(fbIv); fbIv = null; fbCv = null; }
      host.innerHTML = '';
      await startCam();
    }

    on(body, 'click', '[data-cam]', (e, el) => {
      const k = el.dataset.cam;
      if (k === 'shutter') shut();
      else if (k === 'mode') setMode(mode === 'photo' ? 'video' : 'photo');
      else if (k === 'gallery') openGallery();
      else if (k === 'flip') flip();
      else if (k === 'settings') settings.style.display = settings.style.display === 'block' ? 'none' : 'block';
    });
    on(settings, 'click', '.cs-row', (e, el) => {
      const k = el.dataset.s, tg = q('.toggle', el);
      if (k === 'grid') { grid = !grid; gridEl.style.display = grid ? 'block' : 'none'; }
      else if (k === 'mirror') { mirror = !mirror; applyMirror(); }
      else if (k === 'timer') { timer3 = !timer3; }
      tg.classList.toggle('on', k === 'grid' ? grid : k === 'mirror' ? mirror : timer3);
    });
    on(body, 'click', '[data-photo]', (e, el) => {
      const t = photos[+el.dataset.photo]; if (!t) return;
      const ov = h('<div style="position:absolute;inset:0;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;z-index:20;cursor:zoom-out"><img src="' + t + '" style="max-width:86%;max-height:82%;box-shadow:0 8px 30px #000"></div>');
      ov.addEventListener('click', () => ov.remove());
      q('.uwp-body', body).appendChild(ov);
    });

    shutter.style.background = '#fff';
    startCam();
    onBodyClose(body, () => {
      if (rec) { try { rec.stop(); } catch (e) {} }
      if (recIv) clearInterval(recIv);
      if (fbIv) clearInterval(fbIv);
      if (stream) stopStream(stream);
    });
    api.setTitle('相机');
  }
};

APPS.voicerecorder = {
  title: '录音机', ic: 'voicerecorder', w: 700, h: 520, single: true,
  render(body, api) {
    const DEF = [
      { id: 'r1', n: '会议录音 1', date: '2026/10/13 18:20', sec: 758, fav: false },
      { id: 'r2', n: '备忘 10 月', date: '2026/10/10 09:05', sec: 72, fav: true },
      { id: 'r3', n: '灵感记录', date: '2026/10/06 21:40', sec: 46, fav: false }
    ];
    const store = loadAppData('voicerecorder', null) || {};
    let recs = (Array.isArray(store.recs) && store.recs.length) ? store.recs : DEF;
    let navIdx = typeof store.nav === 'number' ? store.nav : 0;
    const blobs = {};
    let recording = false, recT0 = 0, recObj = null, chunks = [], stream = null,
        analyser = null, dataArr = null, iv = null, playingId = null, playEl = null, playIv = null, playT0 = 0;

    body.innerHTML = uwpFrame({
      title: '录音机',
      nav: [{ i: 'microphone', t: '录音', on: navIdx === 0 }, { i: 'favorite-star', t: '收藏', on: navIdx === 1 }, { i: 'folder', t: '我的录音', on: navIdx === 2 }],
      content: '<div class="vr-body" style="min-height:220px"><div class="vr-wave">' +
        Array.from({ length: 40 }, (_, i) => '<i style="height:' + (12 + Math.abs(Math.sin(i / 2.2)) * 80) + '%"></i>').join('') +
        '</div><div class="vr-timer" style="font-size:34px;font-weight:200;font-variant-numeric:tabular-nums">00:00:00</div>' +
        '<button class="btn acc big vr-rec" data-rec="1" style="border-radius:50%;width:64px;height:64px;justify-content:center">' + mdl2('microphone', 24, '#fff') + '</button>' +
        '<div class="vr-hint" style="font-size:12px;color:#8a9099">点击麦克风开始录音</div></div>' +
        '<div class="vr-list cl-list"></div>',
      pad: 'padding:0 24px 20px'
    });
    uwpNavBind(body);
    const list = q('.vr-list', body), recBtn = q('.vr-rec', body), timerEl = q('.vr-timer', body), hint = q('.vr-hint', body);
    const navEls = qa('.uwp-nav .nav-item', body);

    function persist() { saveAppData('voicerecorder', { recs: recs.slice(0, 30).map(r => ({ id: r.id, n: r.n, date: r.date, sec: r.sec, fav: !!r.fav })), nav: navIdx }); }
    function fmtClock(ms) { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor(s % 3600 / 60)) + ':' + pad2(s % 60); }
    function idleWave() { qa('.vr-wave i', body).forEach((b, i) => { b.style.height = (12 + Math.abs(Math.sin(i / 2.2)) * 80) + '%'; }); }
    function animWave() {
      const bars = qa('.vr-wave i', body);
      if (analyser && dataArr) analyser.getByteFrequencyData(dataArr);
      const t = Date.now() / 200;
      bars.forEach((b, i) => {
        let v;
        if (analyser && dataArr) v = (dataArr[i % dataArr.length] || 0) / 255;
        else v = Math.sin(t + i / 2.2) * 0.5 + 0.5;
        b.style.height = (10 + Math.max(0.05, v) * 88) + '%';
      });
    }
    function renderList() {
      navEls.forEach((el, i) => el.classList.toggle('on', i === navIdx));
      const arr = navIdx === 1 ? recs.filter(r => r.fav) : recs.slice();
      list.innerHTML = arr.length ? arr.map(r =>
        '<div class="cl-row">' +
        '<span data-play="' + r.id + '" style="cursor:pointer">' + mdl2(playingId === r.id ? 'pause' : 'play', 18, '#0078d7') + '</span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:13px">' + esc(r.n) + '</div><div class="n">' + esc(r.date) + '</div>' +
        '<div style="height:4px;background:#eee;margin-top:6px;border-radius:2px;overflow:hidden"><i data-bar="' + r.id + '" style="display:block;height:100%;width:0;background:#0078d7"></i></div></div>' +
        '<span data-time="' + r.id + '" style="font-size:12.5px;font-variant-numeric:tabular-nums">' + mmss(r.sec) + '</span>' +
        '<span data-fav="' + r.id + '" style="cursor:pointer">' + mdl2(r.fav ? 'favorite-star-fill' : 'favorite-star', 16, r.fav ? '#e8b007' : '#8a9099') + '</span>' +
        '<span data-ren="' + r.id + '" style="cursor:pointer">' + mdl2('edit', 15, '#8a9099') + '</span>' +
        '<span data-del="' + r.id + '" style="cursor:pointer">' + mdl2('delete', 15, '#8a9099') + '</span></div>').join('')
        : '<div style="padding:16px;color:#8a9099;font-size:12.5px">' + (navIdx === 1 ? '还没有收藏的录音。' : '还没有录音，点击上方麦克风开始录音。') + '</div>';
    }
    function stopPlay() { if (playEl) { try { playEl.pause(); } catch (e) {} playEl = null; } clearInterval(playIv); playIv = null; playingId = null; renderList(); }
    function togglePlay(id) {
      if (playingId === id) { stopPlay(); return; }
      if (playingId) stopPlay();
      const rec = recs.find(r => r.id === id); if (!rec) return;
      playingId = id;
      const url = blobs[id];
      if (url) { playEl = new Audio(url); playEl.onended = () => stopPlay(); playEl.play().catch(() => {}); }
      else { playEl = null; playT0 = Date.now(); }
      playIv = setInterval(() => {
        const cur = playEl ? playEl.currentTime * 1000 : (Date.now() - playT0);
        const ratio = Math.min(1, cur / (rec.sec * 1000));
        const bar = q('[data-bar="' + id + '"]', list); if (bar) bar.style.width = (ratio * 100) + '%';
        const tm = q('[data-time="' + id + '"]', body);
        if (tm) tm.textContent = mmss(cur / 1000) + ' / ' + mmss(rec.sec);
        if (!playEl && ratio >= 1) stopPlay();
      }, 150);
      renderList();
    }
    async function startRec() {
      recording = true; recT0 = Date.now();
      hint.textContent = '正在录音…再次点击停止并保存';
      recBtn.innerHTML = mdl2('stop-solid', 24, '#fff'); recBtn.style.background = '#d0342c';
      try {
        stream = await getMicStream();
        if (window.MediaRecorder) { try { recObj = new MediaRecorder(stream); chunks = []; recObj.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); }; recObj.start(); } catch (e) { recObj = null; } }
        const a = audioCtx();
        if (a) { const src = a.createMediaStreamSource(stream); analyser = a.createAnalyser(); analyser.fftSize = 64; src.connect(analyser); dataArr = new Uint8Array(analyser.frequencyBinCount); }
      } catch (e) { stream = null; analyser = null; }
      iv = setInterval(() => { timerEl.textContent = fmtClock(Date.now() - recT0); animWave(); }, 100);
    }
    function stopRec() {
      recording = false; clearInterval(iv); iv = null;
      const secs = Math.max(1, Math.round((Date.now() - recT0) / 1000));
      if (recObj) { try { recObj.stop(); } catch (e) {} recObj = null; }
      if (stream) { stopStream(stream); stream = null; }
      analyser = null; dataArr = null;
      timerEl.textContent = fmtClock(secs * 1000);
      recBtn.innerHTML = mdl2('microphone', 24, '#fff'); recBtn.style.background = '';
      hint.textContent = '点击麦克风开始录音';
      idleWave();
      const id = 'r' + Date.now();
      const nm = '录音 ' + isoDate() + ' ' + hhmm();
      if (chunks.length) { try { blobs[id] = URL.createObjectURL(new Blob(chunks, { type: 'audio/webm' })); } catch (e) {} }
      chunks = [];
      recs.unshift({ id: id, n: nm, date: isoDate() + ' ' + hhmm(), sec: secs, fav: false });
      addFileTo(FS_MUSIC, nm, 'm4a', '', Math.max(1, Math.round(secs * 0.12)) + ' KB');
      persist(); renderList();
      Shell.toast('录音机', '已保存录音（' + mmss(secs) + '）。', 'microphone');
    }

    on(body, 'click', '[data-rec]', () => { recording ? stopRec() : startRec(); });
    on(list, 'click', '[data-play]', (e, el) => togglePlay(el.dataset.play));
    on(list, 'click', '[data-fav]', (e, el) => { const r = recs.find(x => x.id === el.dataset.fav); if (r) { r.fav = !r.fav; persist(); renderList(); } });
    on(list, 'click', '[data-ren]', (e, el) => {
      const r = recs.find(x => x.id === el.dataset.ren); if (!r) return;
      const nm = prompt('重命名录音', r.n); if (!nm) return; r.n = nm; persist(); renderList();
    });
    on(list, 'click', '[data-del]', (e, el) => {
      const id = el.dataset.del;
      recs = recs.filter(x => x.id !== id);
      if (blobs[id]) { try { URL.revokeObjectURL(blobs[id]); } catch (er) {} delete blobs[id]; }
      if (playingId === id) stopPlay();
      persist(); renderList(); Shell.toast('录音机', '已删除该录音。', 'delete');
    });
    on(body, 'click', '.uwp-nav .nav-item', (e, el) => { const i = navEls.indexOf(el); if (i < 0) return; navIdx = i; persist(); renderList(); });

    renderList();
    onBodyClose(body, () => {
      clearInterval(iv); clearInterval(playIv);
      if (recObj) { try { recObj.stop(); } catch (e) {} }
      if (stream) stopStream(stream);
      if (playEl) { try { playEl.pause(); } catch (e) {} }
      Object.keys(blobs).forEach(k => { try { URL.revokeObjectURL(blobs[k]); } catch (e) {} });
    });
    api.setTitle('录音机');
  }
};

/* ===========================================================
   闹钟和时钟
 =========================================================== */
APPS.alarms = {
  title: '闹钟和时钟', ic: 'alarms', w: 860, h: 620, single: true,
  render(body, api) {
    const CITY = [['北京', 8], ['上海', 8], ['东京', 9], ['首尔', 9], ['新加坡', 8], ['悉尼', 10], ['新德里', 5.5], ['迪拜', 4], ['莫斯科', 3], ['伦敦', 0], ['巴黎', 1], ['柏林', 1], ['纽约', -5], ['芝加哥', -6], ['洛杉矶', -8], ['圣保罗', -3], ['开罗', 2], ['约翰内斯堡', 2]];
    const store = loadAppData('alarms', null) || {};
    let alarms = (Array.isArray(store.alarms) && store.alarms.length) ? store.alarms : [
      { t: '07:00', l: '工作日 · 周一至周五', on: true }, { t: '08:30', l: '每天', on: true },
      { t: '13:00', l: '午休提醒', on: false }, { t: '22:30', l: '睡眠提醒', on: true }
    ];
    let cities = (Array.isArray(store.cities) && store.cities.length) ? store.cities : ['北京', '伦敦', '纽约', '东京', '洛杉矶'];
    let tab = typeof store.tab === 'number' ? store.tab : 0;
    let timerTotal = typeof store.timerTotal === 'number' ? store.timerTotal : 300, timerLeft = timerTotal, timerRunning = false, timerEnd = 0;
    let swRunning = false, swAccum = 0, swStart = 0, laps = [];
    let firedKey = '';

    function offOf(name) { const c = CITY.find(x => x[0] === name); return c ? c[1] : 0; }
    function persist() { saveAppData('alarms', { alarms: alarms.slice(0, 12).map(a => ({ t: a.t, l: a.l, on: !!a.on })), cities: cities.slice(0, 10), tab: tab, timerTotal: timerTotal }); }
    function now() { return hhmm() + ':' + pad2(new Date().getSeconds()); }
    function tzTime(off) { const d = new Date(Date.now() + off * 3600e3); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
    function fmtHMS(s) { s = Math.max(0, Math.round(s)); return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor(s % 3600 / 60)) + ':' + pad2(s % 60); }
    function fmtSW(ms) { ms = Math.max(0, ms); const cs = Math.floor(ms % 1000 / 10); return pad2(Math.floor(ms / 60000)) + ':' + pad2(Math.floor(ms % 60000 / 1000)) + '.' + pad2(cs); }
    function swElapsed() { return swAccum + (swRunning ? (Date.now() - swStart) : 0); }

    body.innerHTML = uwpFrame({
      title: '闹钟和时钟', nav: null, pad: 'padding:0',
      content: '<div class="cl-wrap"><div class="cl-tabs">' +
        ['闹钟', '世界时钟', '计时器', '秒表'].map((t, i) => '<span class="' + (i === tab ? 'on' : '') + '" data-t="' + i + '">' + t + '</span>').join('') +
        '</div><div class="cl-body"></div></div>'
    });
    const clBody = q('.cl-body', body);

    function render() {
      if (tab === 0) {
        clBody.innerHTML = '<div class="cl-big" data-clock="1">' + now() + '</div><div class="cl-list">' + alarms.map((a, i) =>
          '<div class="cl-row"><div style="flex:1"><div class="t">' + esc(a.t) + '</div><div class="n">' + esc(a.l || '') + '</div></div>' +
          '<span class="toggle' + (a.on ? ' on' : '') + '" data-al="' + i + '"></span>' +
          '<span data-adel="' + i + '" style="cursor:pointer;margin-left:14px">' + mdl2('delete', 16, '#8a9099') + '</span></div>').join('') +
          '</div><div style="margin-top:14px"><button class="btn acc" data-aadd="1">' + mdl2('add', 14, '#fff') + '新建闹钟</button></div>';
      } else if (tab === 1) {
        clBody.innerHTML = '<div class="cl-big" data-clock="1">' + now() + '</div><div class="cl-list">' +
          (cities.length ? cities.map(c => '<div class="cl-row"><div style="flex:1"><div class="n">' + esc(c) + '</div><div style="font-size:11px;color:#8a9099">UTC' + (offOf(c) >= 0 ? '+' : '') + offOf(c) + '</div></div>' +
            '<div class="t" style="font-size:24px" data-tz="' + offOf(c) + '">' + tzTime(offOf(c)) + '</div>' +
            '<span data-crm="' + esc(c) + '" style="cursor:pointer;margin-left:14px">' + mdl2('cancel', 15, '#8a9099') + '</span></div>').join('')
            : '<div style="padding:12px;color:#8a9099;font-size:12.5px">还没有添加城市。</div>') + '</div>' +
          '<div style="margin-top:14px"><button class="btn acc" data-cadd="1">' + mdl2('add', 14, '#fff') + '添加城市</button></div>';
      } else if (tab === 2) {
        clBody.innerHTML = '<div class="cl-big" data-tdisp="1">' + fmtHMS(timerLeft) + '</div>' +
          '<div class="cl-ctrl" style="flex-wrap:wrap;margin-bottom:10px">' +
          [1, 3, 5, 10, 15].map(m => '<button class="btn' + (timerTotal === m * 60 ? ' acc' : '') + '" data-preset="' + (m * 60) + '">' + m + ' 分钟</button>').join('') + '</div>' +
          '<div class="cl-ctrl"><button class="btn' + (timerRunning ? '' : ' acc') + ' big" data-tstart="1">' + (timerRunning ? '暂停' : '开始') + '</button>' +
          '<button class="btn big" data-treset="1">重置</button></div>' +
          '<div style="text-align:center;color:#8a9099;font-size:12px;margin-top:12px">选择预设时长后点击“开始”倒计时，归零时会有提示音。</div>';
      } else {
        clBody.innerHTML = '<div class="cl-big" data-sdisp="1">' + fmtSW(swElapsed()) + '</div>' +
          '<div class="cl-ctrl"><button class="btn' + (swRunning ? '' : ' acc') + ' big" data-sstart="1">' + (swRunning ? '暂停' : '开始') + '</button>' +
          '<button class="btn big" data-slap="1">计次</button><button class="btn big" data-sreset="1">重置</button></div>' +
          '<div class="cl-list" data-laps="1">' + lapsText() + '</div>';
      }
    }
    function lapsText() {
      if (!laps.length) return '<div style="padding:12px;color:#8a9099;font-size:12.5px">点击“计次”记录分段时间。</div>';
      let prev = 0;
      return laps.map((l, i) => {
        const d = l - prev; prev = l;
        return '<div class="cl-row"><div style="flex:1"><div class="n">计次 ' + (i + 1) + '</div></div>' +
          '<div style="font-size:15px;font-variant-numeric:tabular-nums">' + fmtSW(d) + '</div>' +
          '<div style="font-size:12px;color:#8a9099;margin-left:14px;font-variant-numeric:tabular-nums">' + fmtSW(l) + '</div></div>';
      }).reverse().join('');
    }
    function tick() {
      const big = q('[data-clock="1"]', body); if (big) big.textContent = now();
      qa('[data-tz]', body).forEach(el => { el.textContent = tzTime(+el.dataset.tz); });
      if (tab === 2 && timerRunning) {
        const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
        const d = q('[data-tdisp="1"]', body); if (d) d.textContent = fmtHMS(left);
        if (left <= 0) {
          timerRunning = false; timerLeft = 0;
          tone(880, 0.14, 0.5, 'sine'); setTimeout(() => tone(880, 0.14, 0.5, 'sine'), 550); setTimeout(() => tone(1170, 0.14, 0.7, 'sine'), 1100);
          Shell.toast('闹钟和时钟', '计时结束！', 'clock');
          render();
        }
      } else if (tab === 2) { const d = q('[data-tdisp="1"]', body); if (d) d.textContent = fmtHMS(timerLeft); }
      if (tab === 3) { const d = q('[data-sdisp="1"]', body); if (d) d.textContent = fmtSW(swElapsed()); }
      /* 闹钟到点检测 */
      const hm = hhmm();
      if (hm !== firedKey) {
        const hit = alarms.find(a => a.on && a.t === hm);
        if (hit && new Date().getSeconds() < 3) {
          firedKey = hm;
          tone(880, 0.14, 0.6, 'sine'); setTimeout(() => tone(1170, 0.14, 0.8, 'sine'), 600);
          Shell.toast('闹钟和时钟', '闹钟：' + (hit.l || hit.t), 'alarm-clock');
        }
      }
    }

    on(body, 'click', '.cl-tabs span', (e, el) => { tab = +el.dataset.t; qa('.cl-tabs span', body).forEach(x => x.classList.toggle('on', x === el)); persist(); render(); });
    on(clBody, 'click', '[data-al]', (e, el) => { const i = +el.dataset.al; if (alarms[i]) { alarms[i].on = !alarms[i].on; persist(); render(); } });
    on(clBody, 'click', '[data-adel]', (e, el) => { const i = +el.dataset.adel; alarms.splice(i, 1); persist(); render(); Shell.toast('闹钟和时钟', '已删除该闹钟。', 'delete'); });
    on(clBody, 'click', '[data-aadd]', () => {
      const t = prompt('闹钟时间（HH:MM）', '07:00'); if (!t) return;
      if (!/^\d{1,2}:\d{2}$/.test(t)) { Shell.toast('闹钟和时钟', '时间格式无效，请使用 HH:MM。', 'warning'); return; }
      const l = prompt('备注（可留空）', '提醒') || '';
      alarms.push({ t: t.indexOf(':') === 1 ? '0' + t : t, l: l, on: true }); alarms.sort((a, b) => a.t.localeCompare(b.t));
      persist(); render(); Shell.toast('闹钟和时钟', '已添加闹钟 ' + t + '。', 'alarm-clock');
    });
    on(clBody, 'click', '[data-crm]', (e, el) => { cities = cities.filter(c => c !== el.dataset.crm); persist(); render(); });
    on(clBody, 'click', '[data-cadd]', () => {
      const next = CITY.find(c => cities.indexOf(c[0]) < 0);
      if (!next) { Shell.toast('闹钟和时钟', '内置城市已全部添加。', 'info'); return; }
      cities.push(next[0]); persist(); render(); Shell.toast('闹钟和时钟', '已添加城市：' + next[0], 'world');
    });
    on(clBody, 'click', '[data-preset]', (e, el) => { timerTotal = +el.dataset.preset; timerLeft = timerTotal; timerRunning = false; persist(); render(); });
    on(clBody, 'click', '[data-tstart]', () => {
      if (timerRunning) { timerLeft = Math.max(0, Math.round((timerEnd - Date.now()) / 1000)); timerRunning = false; }
      else { timerLeft = timerLeft > 0 ? timerLeft : timerTotal; timerEnd = Date.now() + timerLeft * 1000; timerRunning = true; }
      render();
    });
    on(clBody, 'click', '[data-treset]', () => { timerRunning = false; timerLeft = timerTotal; render(); });
    on(clBody, 'click', '[data-sstart]', () => {
      if (swRunning) { swAccum += Date.now() - swStart; swRunning = false; }
      else { swStart = Date.now(); swRunning = true; }
      render();
    });
    on(clBody, 'click', '[data-slap]', () => { laps.push(swElapsed()); render(); });
    on(clBody, 'click', '[data-sreset]', () => { swRunning = false; swAccum = 0; laps = []; render(); });

    render();
    liveTick(body, 100, tick);
    onBodyClose(body, () => { persist(); });
    api.setTitle('闹钟和时钟');
  }
};

/* ===========================================================
   便笺
 =========================================================== */
APPS.stickynotes = {
  title: '便笺', ic: 'stickynotes', w: 760, h: 560, barBg: '#ffd645',
  render(body, api) {
    const PAL = [['#ffd645', '#f0b500'], ['#cfe881', '#a9d24a'], ['#ffb3c1', '#ef8fa0'], ['#a9d6f5', '#7fb8e8'], ['#e2c9f0', '#c9a3e0']];
    const store = loadAppData('stickynotes', null) || {};
    let notes = (Array.isArray(store.notes) && store.notes.length)
      ? store.notes.map(n => ({ t: String(n.t || ''), c: typeof n.c === 'number' ? n.c : 0 }))
      : [{ t: '待办事项\n\n1. 检查所有页面资源\n2. 对齐图标尺寸\n3. 验证交互', c: 0 }, { t: '灵感\n\n矢量图标在任何尺寸下都保持清晰。', c: 2 }, { t: '提醒\n\n周三 14:00 项目评审', c: 3 }];
    function persist() { saveAppData('stickynotes', { notes: notes.slice(0, 40).map(n => ({ t: String(n.t || '').slice(0, 600), c: n.c })) }); }
    function render() {
      body.innerHTML = '<div class="sn-board">' + notes.map((n, i) => {
        const p = PAL[n.c % PAL.length];
        return '<div class="sn-note" style="background:' + p[0] + '"><div class="nb" data-color="' + i + '" title="点击更换颜色" style="background:' + p[1] + ';cursor:pointer"></div>' +
          '<span class="nx" data-del="' + i + '" title="删除便笺">' + mdl2('chrome-close', 11) + '</span>' +
          '<textarea spellcheck="false" data-ta="' + i + '">' + esc(n.t) + '</textarea></div>';
      }).join('') + '<div class="sn-add">' + mdl2('add', 20) + ' 新建便笺</div></div>';
    }
    let tmr = null;
    on(body, 'click', '.sn-add', () => { notes.push({ t: '', c: 0 }); persist(); render(); const tas = qa('[data-ta]', body); const last = tas[tas.length - 1]; if (last) last.focus(); });
    on(body, 'click', '[data-del]', (e, el) => { notes.splice(+el.dataset.del, 1); persist(); render(); Shell.toast('便笺', '已删除便笺。', 'stickynotes'); });
    on(body, 'click', '[data-color]', (e, el) => { const i = +el.dataset.color; if (notes[i]) { notes[i].c = (notes[i].c + 1) % PAL.length; persist(); render(); } });
    on(body, 'input', '[data-ta]', (e, el) => {
      const i = +el.dataset.ta; if (!notes[i]) return;
      notes[i].t = el.value;
      clearTimeout(tmr); tmr = setTimeout(persist, 500);
    });
    render();
    onBodyClose(body, () => { persist(); });
    api.setTitle('便笺');
  }
};

/* ===========================================================
   资讯 / 财经 / 纸牌 / 画图 3D
 =========================================================== */
APPS.news = {
  title: '资讯', ic: 'news', w: 960, h: 660, single: true,
  render(body, api) {
    const CATS = [['home', '首页'], ['globe', '热门'], ['task-list', '科技'], ['flag', '国内'], ['globe-2', '国际'], ['money', '财经'], ['headset', '娱乐'], ['xbox-controller', '体育']];
    const ARTS = [
      { t: 'Windows 10 迎来新版本更新，性能与安全全面提升', cat: '科技', c: '#0a72c8', g: 'globe', hot: true, mins: 4, body: '微软今日面向全球用户推送了 Windows 10 的最新累积更新。本次更新重点在于性能优化与安全补强，覆盖渲染管线、电源管理与网络协议栈。\n\n更新包体积约为 420 MB，安装完成后系统响应速度与窗口动画流畅度均有明显提升。安全方面修补了多个高危漏洞，建议用户尽快安装。\n\n用户可在“设置 - 更新和安全”中查看更新进度。' },
      { t: '矢量图标在跨平台界面中的应用与实践', cat: '科技', c: '#107c10', g: 'shapes', hot: false, mins: 6, body: '相比位图，矢量图标在任何缩放比例下都能保持边缘锐利，因此在跨平台界面设计中被广泛采用。\n\n本文结合实际案例，介绍图标绘制、命名规范、多尺寸导出以及与字体图标体系的配合方式。\n\n合理组织图标资源可以显著降低维护成本，并保证不同平台视觉一致。' },
      { t: '如何用 HTML 构建一套完整的桌面系统外壳', cat: '科技', c: '#c0392b', g: 'code', hot: true, mins: 8, body: '浏览器正在成为越来越强大的运行环境。借助 HTML、CSS 与 JavaScript，完全可以构建一套具有窗口管理、任务栏与开始菜单的桌面外壳。\n\n关键在于统一的窗口管理器：拖动、缩放、最大化、吸附以及焦点层级都需要一套清晰的状态模型。\n\n再配合虚拟文件系统与持久化存储，即可获得接近原生系统的使用体验。' },
      { t: '2026 年最值得关注的十款生产力应用', cat: '科技', c: '#8e44ad', g: 'all-apps', hot: true, mins: 5, body: '生产力工具正从单点功能走向协同工作流。本文盘点十款在协作、笔记、任务与自动化方面表现突出的应用。\n\n它们普遍具备跨设备同步、开放接口与团队共享等能力，能够串联起完整的日常工作链路。' },
      { t: '云同步与本地存储的取舍：一份实用指南', cat: '科技', c: '#0a7c8a', g: 'cloudy', hot: false, mins: 5, body: '云同步带来便利，本地存储保证可控。两者并非对立，而是需要根据数据敏感度与访问频率进行分层。\n\n建议将核心文档云端备份，同时保留本地副本，并为重要数据设置版本历史。' },
      { t: '从零开始设计一套扁平化图标系统', cat: '科技', c: '#e67e22', g: 'color', hot: false, mins: 7, body: '扁平化设计强调简洁的线条、统一的网格与克制的配色。\n\n设计一套图标系统，首先要确立栅格与描边宽度，再统一圆角与端点样式，最后校验整套图标的视觉重量是否均衡。' },
      { t: '国内制造业数字化转型加速，智能制造成为新引擎', cat: '国内', c: '#c0392b', g: 'flag', hot: true, mins: 4, body: '多家制造业企业公布的季度数据显示，产线自动化与数据采集覆盖率显著提高。\n\n智能制造正在从单点试点走向规模化落地，带动上下游产业链协同升级。' },
      { t: '全球气候大会闭幕，多国承诺加速能源转型', cat: '国际', c: '#1b6ca8', g: 'globe-2', hot: true, mins: 3, body: '为期两周的气候大会正式闭幕，与会各方就减排目标与资金支持达成多项共识。\n\n多国表示将加快可再生能源装机进度，并推动传统能源的清洁化改造。' },
      { t: '人工智能板块领涨，科技股迎来新一轮行情', cat: '财经', c: '#107c10', g: 'money', hot: true, mins: 3, body: '受多家公司业绩超预期影响，人工智能相关板块表现活跃，带动科技股整体上行。\n\n分析人士提醒，板块波动加大，投资者应关注基本面与估值匹配度。' },
      { t: '年度音乐节阵容公布，多支乐队确认参演', cat: '娱乐', c: '#8e44ad', g: 'headset', hot: false, mins: 2, body: '主办方公布了今年音乐节的完整阵容，涵盖摇滚、民谣与电子等多种风格。\n\n门票将于下周开放预售，现场还将设置互动体验区。' },
      { t: '联赛揭幕战打响，新赛季看点全解析', cat: '体育', c: '#e67e22', g: 'xbox-controller', hot: false, mins: 3, body: '新赛季首轮比赛即将开打，多支球队在休赛期完成引援补强。\n\n本文从阵容变化、战术趋势与赛程强度三个角度，梳理新赛季的主要看点。' }
    ];
    const store = loadAppData('news', null) || {};
    let cat = (store.cat && CATS.some(c => c[1] === store.cat)) ? store.cat : '首页';
    let favs = Array.isArray(store.favs) ? store.favs.slice() : [];
    let readIds = Array.isArray(store.read) ? store.read.slice() : [];
    let term = '', readId = null;
    function persist() { saveAppData('news', { cat: cat, favs: favs.slice(0, 40), read: readIds.slice(0, 40) }); }
    function listArts() {
      let arr = ARTS.map((a, i) => ({ a: a, id: i }));
      if (term) { const t = term.toLowerCase(); arr = arr.filter(x => (x.a.t + x.a.cat + x.a.body).toLowerCase().indexOf(t) >= 0); }
      else if (cat === '热门') arr = arr.filter(x => x.a.hot);
      else if (cat !== '首页') arr = arr.filter(x => x.a.cat === cat);
      return arr;
    }

    body.innerHTML = uwpFrame({
      title: '资讯', wide: true, pad: 'padding:20px 28px',
      head: '<div class="st-search" style="max-width:340px;margin-left:20px">' + mdl2('search', 14, '#5f6368') + '<input class="ns-search" placeholder="搜索资讯"></div>',
      nav: CATS.map((c, i) => ({ i: c[0], t: c[1], on: c[1] === cat })),
      content: '<div class="news-content"></div>'
    });
    const navEls = qa('.uwp-nav .nav-item', body), contentEl = q('.news-content', body), search = q('.ns-search', body);

    function card(x) {
      const a = x.a, read = readIds.indexOf(x.id) >= 0, fav = favs.indexOf(x.id) >= 0;
      return '<div data-open="' + x.id + '" style="border:1px solid #ececec;cursor:pointer;position:relative">' +
        '<div style="height:118px;background:' + a.c + ';display:flex;align-items:center;justify-content:center">' + mdl2(a.g, 38, '#fff') + '</div>' +
        (fav ? '<span style="position:absolute;top:8px;right:8px">' + mdl2('favorite-star-fill', 16, '#ffd45e') + '</span>' : '') +
        '<div style="padding:12px 14px"><div style="font-size:13px;font-weight:600;line-height:1.5">' + esc(a.t) + '</div>' +
        '<div style="font-size:11.5px;color:#7a8a99;margin-top:8px">' + esc(a.cat) + ' · ' + (read ? '已读 · ' : '') + a.mins + ' 分钟阅读</div></div></div>';
    }
    function renderReader() {
      const a = ARTS[readId]; if (!a) { readId = null; return renderList(); }
      const fav = favs.indexOf(readId) >= 0;
      contentEl.innerHTML = '<div style="max-width:760px;margin:0 auto">' +
        '<button class="btn ghost" data-news="back">' + mdl2('back', 14) + '返回</button>' +
        '<div style="height:180px;background:' + a.c + ';display:flex;align-items:center;justify-content:center;margin:14px 0">' + mdl2(a.g, 56, '#fff') + '</div>' +
        '<div style="font-size:24px;font-weight:600;line-height:1.4">' + esc(a.t) + '</div>' +
        '<div style="font-size:12px;color:#7a8a99;margin:10px 0 18px">' + esc(a.cat) + ' · 2026-10-18 · 阅读约 ' + a.mins + ' 分钟</div>' +
        a.body.split('\n').map(p => '<p style="font-size:13.5px;line-height:1.9;margin-bottom:14px;color:#333">' + esc(p) + '</p>').join('') +
        '<div style="display:flex;gap:8px;margin:20px 0;flex-wrap:wrap"><button class="btn' + (fav ? ' acc' : '') + '" data-news="fav">' + mdl2('favorite-star', 14) + (fav ? '取消收藏' : '收藏') + '</button>' +
        '<button class="btn" data-news="share">' + mdl2('share', 14) + '分享</button></div></div>';
    }
    function renderList() {
      const arr = listArts();
      if (!arr.length) { contentEl.innerHTML = '<div style="color:#8a9099;font-size:12.5px;padding:20px 0">没有找到相关资讯。</div>'; return; }
      const top = arr[0];
      const hero = '<div class="st-hero" style="background:linear-gradient(120deg,' + top.a.c + ', #0a86e0);height:220px">' +
        '<div><div class="t" style="font-size:24px">' + esc(top.a.t) + '</div>' +
        '<div class="s">' + esc(top.a.cat) + ' · 阅读约 ' + top.a.mins + ' 分钟</div>' +
        '<button class="btn acc" data-open="' + top.id + '" style="margin-top:12px">' + mdl2('open-file', 14, '#fff') + '阅读全文</button></div></div>';
      const rest = arr.slice(1);
      contentEl.innerHTML = hero + (rest.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px">' + rest.map(card).join('') + '</div>' : '');
    }
    function render() { navEls.forEach((el, i) => el.classList.toggle('on', CATS[i][1] === cat)); if (readId != null) renderReader(); else renderList(); }

    on(body, 'click', '.uwp-nav .nav-item', (e, el) => { const i = navEls.indexOf(el); if (i < 0) return; cat = CATS[i][1]; term = ''; readId = null; if (search) search.value = ''; persist(); render(); });
    if (search) { search.addEventListener('input', e => { term = e.target.value.trim(); readId = null; render(); }); search.addEventListener('keydown', e => e.stopPropagation()); }
    on(contentEl, 'click', '[data-open]', (e, el) => {
      const id = +el.dataset.open; readId = id;
      if (readIds.indexOf(id) < 0) readIds.push(id);
      persist(); render();
    });
    on(contentEl, 'click', '[data-news]', (e, el) => {
      const k = el.dataset.news;
      if (k === 'back') { readId = null; render(); }
      else if (k === 'fav') { const i = favs.indexOf(readId); if (i >= 0) favs.splice(i, 1); else favs.push(readId); persist(); render(); Shell.toast('资讯', i >= 0 ? '已取消收藏。' : '已加入收藏。', 'favorite-star'); }
      else if (k === 'share') {
        const a = ARTS[readId];
        const link = 'https://news.local/article/' + readId;
        const ok = (typeof copyText === 'function') && copyText(link + (a ? '\n' + a.t : ''));
        Shell.toast('资讯', ok ? '分享链接已复制到剪贴板。' : '分享链接：' + link, 'share');
      }
    });

    render();
    onBodyClose(body, () => { persist(); });
    api.setTitle('资讯');
  }
};

APPS.money = {
  title: '财经', ic: 'money', w: 960, h: 660, single: true,
  render(body, api) {
    const SECTORS = ['全部', '科技', '半导体', '金融', '消费', '汽车', '医药', '电力设备', '材料', '公用事业', '家电'];
    const INST = [
      { s: '600519', n: '贵州茅台', sec: '消费', p: 1680, c: 1.82 },
      { s: '000858', n: '五粮液', sec: '消费', p: 142.5, c: -0.74 },
      { s: '601318', n: '中国平安', sec: '金融', p: 48.6, c: 0.35 },
      { s: '600036', n: '招商银行', sec: '金融', p: 36.2, c: -0.21 },
      { s: '000001', n: '平安银行', sec: '金融', p: 11.3, c: 0.89 },
      { s: '002594', n: '比亚迪', sec: '汽车', p: 242.8, c: 2.15 },
      { s: '601899', n: '紫金矿业', sec: '材料', p: 18.7, c: 1.06 },
      { s: '600276', n: '恒瑞医药', sec: '医药', p: 45.9, c: -1.32 },
      { s: '300750', n: '宁德时代', sec: '电力设备', p: 198.4, c: 1.68 },
      { s: '688981', n: '中芯国际', sec: '半导体', p: 62.3, c: 3.42 },
      { s: '600900', n: '长江电力', sec: '公用事业', p: 28.1, c: 0.12 },
      { s: '601988', n: '中国银行', sec: '金融', p: 4.86, c: 0.41 },
      { s: '000651', n: '格力电器', sec: '家电', p: 39.4, c: -0.58 },
      { s: '600030', n: '中信证券', sec: '金融', p: 21.7, c: 2.06 },
      { s: '002415', n: '海康威视', sec: '科技', p: 31.5, c: -1.15 },
      { s: '601012', n: '隆基绿能', sec: '电力设备', p: 16.8, c: 0.96 }
    ];
    const INDEXES = [
      { n: '上证指数', v: 3142.56, c: 0.62 }, { n: '深证成指', v: 10286.14, c: -0.31 },
      { n: '创业板指', v: 2088.40, c: 1.14 }, { n: '纳斯达克', v: 16884.20, c: 1.04 },
      { n: '道琼斯', v: 39512.80, c: 0.28 }, { n: '恒生指数', v: 18204.55, c: -0.75 }
    ];
    const NAV = [['首页', 'home'], ['行情', 'money'], ['自选', 'favorite-star'], ['筛选器', 'filter'], ['投资组合', 'library']];
    const store = loadAppData('money', null) || {};
    let view = (store.view && NAV.some(x => x[0] === store.view)) ? store.view : '首页';
    let watch = Array.isArray(store.watch) ? store.watch.filter(s => INST.some(x => x.s === s)).slice(0, 30) : ['600519', '300750', '002594', '688981'];
    let pf = Array.isArray(store.pf) ? store.pf.filter(h => h && INST.some(x => x.s === h.s)).slice(0, 30)
      .map(h => ({ s: String(h.s), n: Math.max(1, +h.n || 0), cost: Math.max(0, +h.cost || 0) })) : [];
    let term = '', sort = store.sort || 'chg', fSector = store.fSector || '全部';
    let fMin = (typeof store.fMin === 'number') ? store.fMin : -10;
    let detail = null;
    function persist() { saveAppData('money', { view: view, watch: watch, pf: pf, sort: sort, fSector: fSector, fMin: fMin }); }
    const fmt = n => (+n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const col = c => c >= 0 ? '#107c10' : '#c0392b';
    const sign = c => (c >= 0 ? '+' : '') + (+c).toFixed(2) + '%';
    function instOf(s) { return INST.find(x => x.s === s); }
    function seed(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
    function hist(key, base, n) {
      let s = seed(key) || 7; const arr = []; let v = 100;
      for (let i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; v = Math.max(15, v + ((s / 0x7fffffff) - 0.47) * 3.4); arr.push(v); }
      const k = base / arr[arr.length - 1];
      return arr.map(x => x * k);
    }
    function spark(values, opt) {
      opt = opt || {};
      const w = 600, hh = opt.h || 150, mn = Math.min.apply(null, values), mx = Math.max.apply(null, values);
      const pts = values.map((v, i) => ((i / (values.length - 1)) * w).toFixed(1) + ',' + (hh - 12 - ((v - mn) / (mx - mn || 1)) * (hh - 24)).toFixed(1)).join(' ');
      return '<svg viewBox="0 0 ' + w + ' ' + hh + '" preserveAspectRatio="none" style="width:100%;height:' + hh + 'px;display:block">' +
        '<polyline fill="none" stroke="' + (opt.color || '#107c10') + '" stroke-width="2" points="' + pts + '"/></svg>';
    }
    function headRow() {
      return '<div style="display:flex;gap:12px;padding:8px 12px;border-bottom:1px solid #e4e8eb;font-size:11.5px;color:#7a8a99">' +
        '<div style="width:62px">代码</div><div style="flex:1">名称</div><div style="width:90px;text-align:right">最新价</div>' +
        '<div style="width:74px;text-align:right">涨跌幅</div><div style="width:30px"></div></div>';
    }
    function emptyRow(t) { return '<div style="padding:30px;text-align:center;color:#7a8a99;font-size:12.5px">' + esc(t) + '</div>'; }
    function kpi(t, v, c) { return '<div style="background:#fff;border:1px solid #ececec;padding:14px 16px"><div style="font-size:12px;color:#7a8a99">' + t + '</div><div style="font-size:20px;font-weight:600;margin-top:6px;color:' + c + '">' + v + '</div></div>'; }
    function miniStat(t, v) { return '<div><div style="font-size:11.5px;color:#7a8a99">' + t + '</div><div style="font-size:14px;font-weight:600;margin-top:4px">' + v + '</div></div>'; }
    function row(it) {
      const fav = watch.indexOf(it.s) >= 0;
      return '<div data-sym="' + it.s + '" style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-bottom:1px solid #eef1f3;cursor:pointer">' +
        '<div style="width:62px;font-size:12px;color:#7a8a99;font-family:var(--mono)">' + it.s + '</div>' +
        '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(it.n) + '</div><div style="font-size:11.5px;color:#7a8a99">' + esc(it.sec) + '</div></div>' +
        '<div style="width:90px;text-align:right;font-size:13px;font-weight:600">' + fmt(it.p) + '</div>' +
        '<div style="width:74px;text-align:right;font-size:13px;font-weight:600;color:' + col(it.c) + '">' + sign(it.c) + '</div>' +
        '<button data-star="' + it.s + '" title="加入或移出自选" style="width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:2px;background:none">' +
        mdl2(fav ? 'favorite-star-fill' : 'favorite-star', 16, fav ? '#ffb900' : '#9aa7b2') + '</button></div>';
    }
    function viewHome() {
      const sorted = INST.slice().sort((a, b) => b.c - a.c);
      return '<div class="uwp-h1" style="margin-top:0">市场总览</div>' +
        '<div class="uwp-sub">A 股今日收盘 · 更新于 15:00 · 点击卡片查看走势</div>' +
        '<div class="tile-row">' + INDEXES.map(ix =>
          '<div class="info-card" data-idx="' + esc(ix.n) + '" style="cursor:pointer"><span class="ic">' + mdl2('money', 26, col(ix.c)) + '</span>' +
          '<div style="flex:1"><div class="t">' + esc(ix.n) + '</div><div class="d">' + fmt(ix.v) + '</div></div>' +
          '<div style="font-size:13px;font-weight:600;color:' + col(ix.c) + '">' + sign(ix.c) + '</div></div>').join('') + '</div>' +
        '<div class="uwp-h2">上证指数 · 近 60 个交易日</div>' +
        '<div style="background:#fff;border:1px solid #ececec;padding:10px 16px 16px">' + spark(hist('上证指数', 3142.56, 60), { color: '#107c10', h: 170 }) + '</div>' +
        '<div class="uwp-h2">今日涨幅榜</div><div style="background:#fff;border:1px solid #ececec">' + headRow() + sorted.slice(0, 5).map(row).join('') + '</div>' +
        '<div class="uwp-h2">今日跌幅榜</div><div style="background:#fff;border:1px solid #ececec">' + headRow() + sorted.slice(-5).reverse().map(row).join('') + '</div>';
    }
    function viewMarkets() {
      let arr = INST.slice();
      if (term) { const t = term.toLowerCase(); arr = arr.filter(x => (x.n + x.s + x.sec).toLowerCase().indexOf(t) >= 0); }
      if (sort === 'chg') arr.sort((a, b) => b.c - a.c);
      else if (sort === 'chg2') arr.sort((a, b) => a.c - b.c);
      else if (sort === 'px') arr.sort((a, b) => b.p - a.p);
      else arr.sort((a, b) => String(a.s).localeCompare(String(b.s)));
      return '<div class="uwp-h1" style="margin-top:0">行情</div>' +
        '<div class="uwp-sub">共 ' + INST.length + ' 只标的 · 输入关键词筛选，点击标的查看详情</div>' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px">' +
        '<div style="max-width:300px;display:flex;align-items:center;gap:6px;border:1px solid #d0d0d0;padding:0 8px;height:32px;background:#fff">' +
        mdl2('search', 14, '#5f6368') + '<input class="m-search" placeholder="搜索名称或代码" value="' + esc(term) + '" style="border:0;outline:0;flex:1;font-size:12.5px;height:100%"></div>' +
        '<select class="m-sort" style="height:32px;border:1px solid #d0d0d0;padding:0 6px;font-size:12.5px">' +
        '<option value="chg"' + (sort === 'chg' ? ' selected' : '') + '>涨幅从高到低</option>' +
        '<option value="chg2"' + (sort === 'chg2' ? ' selected' : '') + '>涨幅从低到高</option>' +
        '<option value="px"' + (sort === 'px' ? ' selected' : '') + '>价格从高到低</option>' +
        '<option value="code"' + (sort === 'code' ? ' selected' : '') + '>按代码排序</option></select></div>' +
        '<div style="background:#fff;border:1px solid #ececec">' + headRow() + (arr.length ? arr.map(row).join('') : emptyRow('未找到匹配的标的')) + '</div>';
    }
    function viewWatch() {
      const arr = watch.map(instOf).filter(Boolean);
      return '<div class="uwp-h1" style="margin-top:0">自选</div>' +
        '<div class="uwp-sub">已关注 ' + arr.length + ' 只标的 · 自选列表保存在本地</div>' +
        (arr.length ? '<div style="background:#fff;border:1px solid #ececec">' + headRow() + arr.map(row).join('') + '</div>'
          : '<div style="background:#fff;border:1px solid #ececec;padding:44px;text-align:center;color:#7a8a99">' +
            mdl2('favorite-star', 42, '#c3ccd4') + '<div style="margin:12px 0;font-size:13px">还没有自选标的</div>' +
            '<button class="btn acc" data-go="行情">' + mdl2('money', 14, '#fff') + '前往行情添加</button></div>');
    }
    function viewScreener() {
      const arr = INST.filter(x => (fSector === '全部' || x.sec === fSector) && x.c >= fMin);
      return '<div class="uwp-h1" style="margin-top:0">筛选器</div><div class="uwp-sub">按行业与最小涨幅筛选标的</div>' +
        '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid #ececec;padding:14px;margin-bottom:14px">' +
        '<label style="font-size:12.5px;display:flex;align-items:center;gap:8px">行业 <select class="m-sec" style="height:30px;border:1px solid #d0d0d0;padding:0 6px">' +
        SECTORS.map(s => '<option' + (s === fSector ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
        '<label style="font-size:12.5px;display:flex;align-items:center;gap:8px">最小涨幅 <input class="m-min" type="range" min="-10" max="10" step="0.5" value="' + fMin + '" style="width:160px"> <b class="m-minv" style="width:54px;text-align:right">' + (+fMin).toFixed(1) + '%</b></label>' +
        '<span style="margin-left:auto;font-size:12.5px;color:#7a8a99">匹配 <b>' + arr.length + '</b> 个结果</span></div>' +
        '<div style="background:#fff;border:1px solid #ececec">' + headRow() + (arr.length ? arr.map(row).join('') : emptyRow('没有符合条件的标的')) + '</div>';
    }
    function viewPortfolio() {
      let cost = 0, mval = 0, rows = '';
      pf.forEach((h, i) => {
        const it = instOf(h.s); if (!it) return;
        const c = h.cost * h.n, m = it.p * h.n; cost += c; mval += m;
        const pl = m - c, plp = c ? (pl / c * 100) : 0;
        rows += '<div style="display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #eef1f3">' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + esc(it.n) + '</div><div style="font-size:11.5px;color:#7a8a99;font-family:var(--mono)">' + it.s + '</div></div>' +
          '<div style="width:70px;text-align:right;font-size:12.5px">' + h.n + '</div>' +
          '<div style="width:84px;text-align:right;font-size:12.5px">' + fmt(h.cost) + '</div>' +
          '<div style="width:92px;text-align:right;font-size:12.5px">' + fmt(it.p) + '</div>' +
          '<div style="width:96px;text-align:right;font-size:12.5px;font-weight:600;color:' + col(pl) + '">' + (pl >= 0 ? '+' : '') + fmt(pl) + '</div>' +
          '<div style="width:76px;text-align:right;font-size:12.5px;color:' + col(pl) + '">' + (plp >= 0 ? '+' : '') + plp.toFixed(2) + '%</div>' +
          '<button data-sell="' + i + '" title="移除持仓" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;background:none">' + mdl2('delete', 15, '#c0392b') + '</button></div>';
      });
      const pl = mval - cost, plp = cost ? pl / cost * 100 : 0;
      return '<div class="uwp-h1" style="margin-top:0">投资组合</div><div class="uwp-sub">按当前价计算市值与浮动盈亏</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px">' +
        kpi('持仓成本', fmt(cost), '#1a1a1a') + kpi('当前市值', fmt(mval), '#0a72c8') +
        kpi('浮动盈亏', (pl >= 0 ? '+' : '') + fmt(pl), col(pl)) + kpi('收益率', (plp >= 0 ? '+' : '') + plp.toFixed(2) + '%', col(plp)) + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid #ececec;padding:12px;margin-bottom:14px">' +
        '<select class="pf-sym" style="height:30px;border:1px solid #d0d0d0;padding:0 6px;min-width:180px">' +
        INST.map(it => '<option value="' + it.s + '">' + esc(it.n) + ' (' + it.s + ')</option>').join('') + '</select>' +
        '<input class="pf-n" type="number" min="1" value="100" style="height:30px;border:1px solid #d0d0d0;padding:0 8px;width:90px" placeholder="数量">' +
        '<input class="pf-cost" type="number" min="0" step="0.01" value="' + INST[0].p + '" style="height:30px;border:1px solid #d0d0d0;padding:0 8px;width:110px" placeholder="成本价">' +
        '<button class="btn acc" data-buy="1">' + mdl2('add', 14, '#fff') + '添加持仓</button>' +
        (pf.length ? '<button class="btn" data-clear="1" style="margin-left:auto">' + mdl2('delete', 14) + '全部清空</button>' : '') + '</div>' +
        (pf.length ? '<div style="background:#fff;border:1px solid #ececec">' +
          '<div style="display:flex;gap:10px;padding:8px 12px;border-bottom:1px solid #e4e8eb;font-size:11.5px;color:#7a8a99">' +
          '<div style="flex:1">标的</div><div style="width:70px;text-align:right">数量</div><div style="width:84px;text-align:right">成本价</div>' +
          '<div style="width:92px;text-align:right">现价</div><div style="width:96px;text-align:right">盈亏</div><div style="width:76px;text-align:right">收益率</div><div style="width:28px"></div></div>' +
          rows + '</div>'
          : '<div style="background:#fff;border:1px solid #ececec;padding:44px;text-align:center;color:#7a8a99">' + mdl2('library', 42, '#c3ccd4') + '<div style="margin-top:12px;font-size:13px">还没有持仓记录</div></div>');
    }
    function renderDetail() {
      let info;
      if (detail.kind === 'index') {
        const ix = INDEXES.find(x => x.n === detail.name); if (!ix) { detail = null; return ''; }
        info = { name: ix.n, sym: 'INDEX', price: ix.v, chg: ix.c, sector: '指数' };
      } else {
        const it = instOf(detail.sym); if (!it) { detail = null; return ''; }
        info = { name: it.n, sym: it.s, price: it.p, chg: it.c, sector: it.sec };
      }
      const values = hist(info.sym === 'INDEX' ? info.name : info.sym, info.price, 60);
      const fav = watch.indexOf(info.sym) >= 0;
      const canWatch = info.sym !== 'INDEX';
      const prev = info.price / (1 + info.chg / 100);
      return '<button class="btn ghost" data-back="1">' + mdl2('back', 14) + '返回</button>' +
        '<div class="uwp-h1" style="margin-top:14px">' + esc(info.name) + '</div>' +
        '<div class="uwp-sub">' + esc(info.sector) + (canWatch ? ' · ' + info.sym : '') + ' · 近 60 个交易日</div>' +
        '<div style="display:flex;align-items:flex-end;gap:16px;margin-bottom:14px">' +
        '<div style="font-size:38px;font-weight:600">' + fmt(info.price) + '</div>' +
        '<div style="font-size:16px;font-weight:600;color:' + col(info.chg) + ';padding-bottom:6px">' + sign(info.chg) + '</div></div>' +
        '<div style="background:#fff;border:1px solid #ececec;padding:10px 16px 16px">' + spark(values, { color: col(info.chg), h: 200 }) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
        (canWatch ? '<button class="btn' + (fav ? ' acc' : '') + '" data-star="' + info.sym + '">' + mdl2(fav ? 'favorite-star-fill' : 'favorite-star', 14) + (fav ? '移出自选' : '加入自选') + '</button>' +
          '<button class="btn" data-buyfast="' + info.sym + '">' + mdl2('add', 14) + '买入建仓</button>' : '') +
        '<button class="btn" data-note="' + esc(info.name) + '">' + mdl2('share', 14) + '分享行情</button></div>' +
        '<div class="uwp-h2">价格明细</div>' +
        '<div style="background:#fff;border:1px solid #ececec;padding:14px 16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px">' +
        miniStat('今开', fmt(values[values.length - 30])) + miniStat('昨收', fmt(prev)) +
        miniStat('最高', fmt(Math.max.apply(null, values))) + miniStat('最低', fmt(Math.min.apply(null, values))) +
        miniStat('振幅', (Math.max.apply(null, values) / Math.min.apply(null, values) * 100 - 100).toFixed(2) + '%') +
        miniStat('成交量', (2.4 + (seed(info.name) % 90) / 10).toFixed(1) + ' 亿手') + '</div>';
    }
    function render() {
      qa('.uwp-nav .nav-item', body).forEach((el, i) => el.classList.toggle('on', NAV[i][0] === view));
      cEl.innerHTML = detail ? renderDetail() : (view === '行情' ? viewMarkets() : view === '自选' ? viewWatch() : view === '筛选器' ? viewScreener() : view === '投资组合' ? viewPortfolio() : viewHome());
    }

    body.innerHTML = uwpFrame({
      title: '财经',
      nav: NAV.map(x => ({ i: x[1], t: x[0], on: x[0] === view })),
      content: ''
    });
    const cEl = q('.uwp-content', body);

    on(body, 'click', '.uwp-nav .nav-item', (e, el) => {
      const i = qa('.uwp-nav .nav-item', body).indexOf(el); if (i < 0) return;
      view = NAV[i][0]; detail = null; term = ''; persist(); render();
    });
    on(body, 'click', '.uwp-ham', () => { const n = q('.uwp-nav', body); if (n) n.style.display = n.style.display === 'none' ? '' : 'none'; });
    on(cEl, 'click', '[data-sym]', (e, el) => { if (e.target.closest('[data-star]')) return; detail = { kind: 'stock', sym: el.dataset.sym }; render(); });
    on(cEl, 'click', '[data-idx]', (e, el) => { detail = { kind: 'index', name: el.dataset.idx }; render(); });
    on(cEl, 'click', '[data-back]', () => { detail = null; render(); });
    on(cEl, 'click', '[data-go]', (e, el) => { view = el.dataset.go; detail = null; persist(); render(); });
    on(cEl, 'click', '[data-star]', (e, el) => {
      const s = el.dataset.star; if (s === 'INDEX') return;
      const i = watch.indexOf(s);
      if (i >= 0) watch.splice(i, 1);
      else { if (watch.length >= 30) { Shell.toast('财经', '自选最多 30 个。', 'warning'); return; } watch.push(s); }
      persist(); render();
      const it = instOf(s);
      Shell.toast('财经', (i >= 0 ? '已移出自选：' : '已加入自选：') + (it ? it.n : s), 'favorite-star');
    });
    on(cEl, 'click', '[data-buyfast]', (e, el) => {
      const it = instOf(el.dataset.buyfast); if (!it) return;
      const n = parseInt(prompt('买入数量（股）', '100') || '', 10);
      if (!n || n <= 0) return;
      const c = parseFloat(prompt('买入成本价', String(it.p)) || '');
      if (!c || c <= 0) return;
      pf.push({ s: it.s, n: n, cost: c }); persist();
      Shell.toast('财经', '已添加持仓：' + it.n + ' ' + n + ' 股 @ ' + fmt(c), 'library');
    });
    on(cEl, 'click', '[data-note]', (e, el) => Shell.toast('财经', '已生成「' + el.dataset.note + '」行情分享链接。', 'share'));
    on(cEl, 'click', '[data-buy]', () => {
      const sym = q('.pf-sym', cEl).value;
      const n = parseInt(q('.pf-n', cEl).value, 10);
      const c = parseFloat(q('.pf-cost', cEl).value);
      if (!n || n <= 0) { Shell.toast('财经', '请输入有效的持仓数量。', 'warning'); return; }
      if (!c || c <= 0) { Shell.toast('财经', '请输入有效的成本价。', 'warning'); return; }
      pf.push({ s: sym, n: n, cost: c }); persist(); render();
      Shell.toast('财经', '已添加持仓：' + (instOf(sym) || {}).n, 'library');
    });
    on(cEl, 'click', '[data-sell]', (e, el) => { pf.splice(+el.dataset.sell, 1); persist(); render(); Shell.toast('财经', '已移除该笔持仓。', 'delete'); });
    on(cEl, 'click', '[data-clear]', () => {
      Shell.dialog('清空投资组合', '确定要移除全部 ' + pf.length + ' 笔持仓吗？', {
        buttons: [{ label: '清空', act: () => { pf = []; persist(); render(); Shell.toast('财经', '已清空投资组合。', 'delete'); } }, { label: '取消' }]
      });
    });
    on(cEl, 'change', '.m-sort', (e) => { sort = e.target.value; persist(); render(); });
    on(cEl, 'change', '.m-sec', (e) => { fSector = e.target.value; persist(); render(); });
    on(cEl, 'input', '.m-min', (e) => { const lab = q('.m-minv', cEl); if (lab) lab.textContent = parseFloat(e.target.value).toFixed(1) + '%'; });
    on(cEl, 'change', '.m-min', (e) => { fMin = parseFloat(e.target.value); persist(); render(); });
    on(cEl, 'input', '.m-search', (e) => {
      term = e.target.value.trim(); render();
      const s = q('.m-search', cEl); if (s) { s.focus(); try { s.setSelectionRange(s.value.length, s.value.length); } catch (err) {} }
    });
    on(cEl, 'keydown', '.m-search', (e) => e.stopPropagation());

    render();
    onBodyClose(body, () => persist());
    api.setTitle('财经');
  }
};

APPS.solitaire = {
  title: '纸牌', ic: 'solitaire', w: 1000, h: 680,
  render(body, api) {
    const SUIT = ['♠', '♥', '♦', '♣'];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const store = loadAppData('solitaire', null) || {};
    let games = store.games | 0, wins = store.wins | 0, best = store.best | 0;
    let stock = [], waste = [], found = [[], [], [], []], tab = [[], [], [], [], [], [], []];
    let moves = 0, won = false, sel = null, history = [], t0 = Date.now(), elapsedBase = 0;
    if (store.state && Array.isArray(store.state.tab) && store.state.tab.length === 7 && store.state.tab.every(Array.isArray)) {
      const st = store.state;
      stock = st.stock || []; waste = st.waste || []; found = st.found || [[], [], [], []];
      tab = st.tab; moves = st.moves | 0; won = !!st.won; elapsedBase = st.elapsed | 0;
    } else { deal(); }

    function deal() {
      const deck = [];
      for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) deck.push({ r: r, s: s });
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      tab = [[], [], [], [], [], [], []];
      for (let c = 0; c < 7; c++) for (let i = 0; i <= c; i++) { const cd = deck.pop(); cd.up = (i === c); tab[c].push(cd); }
      stock = deck; waste = []; found = [[], [], [], []];
      moves = 0; won = false; sel = null; history = []; t0 = Date.now(); elapsedBase = 0;
    }
    function elapsed() { return elapsedBase + Math.floor((Date.now() - t0) / 1000); }
    function colorOf(c) { return (c.s === 1 || c.s === 2) ? 'r' : 'b'; }
    function canTab(c, col) {
      const d = tab[col];
      if (!d.length) return c.r === 12;
      const t = d[d.length - 1];
      return !!t.up && t.r === c.r + 1 && colorOf(t) !== colorOf(c);
    }
    function canFound(c, fi) {
      const p = found[fi];
      if (!p.length) return c.r === 0;
      const t = p[p.length - 1];
      return t.s === c.s && c.r === t.r + 1;
    }
    function selCards() {
      if (!sel) return [];
      if (sel.type === 'tab') return tab[sel.col].slice(sel.idx);
      if (sel.type === 'waste') return waste.length ? [waste[waste.length - 1]] : [];
      if (sel.type === 'found') return found[sel.fi].length ? [found[sel.fi][found[sel.fi].length - 1]] : [];
      return [];
    }
    function snapshot() { return JSON.parse(JSON.stringify({ stock: stock, waste: waste, found: found, tab: tab, moves: moves })); }
    function removeSel() {
      if (!sel) return;
      if (sel.type === 'tab') {
        tab[sel.col].splice(sel.idx);
        if (tab[sel.col].length) { const t = tab[sel.col][tab[sel.col].length - 1]; if (!t.up) t.up = true; }
      } else if (sel.type === 'waste') waste.pop();
      else if (sel.type === 'found') found[sel.fi].pop();
      sel = null;
    }
    function afterMove() {
      moves++; sel = null; checkWin(); persist(); render();
      tone(540, 0.05, 0.07, 'triangle');
    }
    function checkWin() {
      const total = found.reduce((a, b) => a + b.length, 0);
      if (total === 52 && !won) {
        won = true; wins++;
        const t = elapsed(); if (!best || t < best) best = t;
        persist();
        Shell.dialog('恭喜通关！', '你已完成本局纸牌。\n用时：' + mmss(t) + '　步数：' + moves + '　最佳：' + mmss(best),
          { icon: 'favorite-star', buttons: [{ label: '再来一局', act: () => startNew(true) }, { label: '关闭' }] });
      }
    }
    function startNew(count) {
      deal(); if (count) games++; persist(); render();
      Shell.toast('纸牌', '已开始新的一局。', 'refresh');
    }
    function draw() {
      if (won) return;
      if (!stock.length && !waste.length) return;
      history.push(snapshot());
      if (stock.length) { const c = stock.pop(); c.up = true; waste.push(c); }
      else { stock = waste.slice().reverse().map(c => ({ r: c.r, s: c.s, up: false })); waste = []; }
      sel = null; moves++; persist(); render();
      tone(430, 0.04, 0.06, 'triangle');
    }
    function undo() {
      if (!history.length) { Shell.toast('纸牌', '没有可撤销的操作。', 'warning'); return; }
      const s = history.pop();
      stock = s.stock; waste = s.waste; found = s.found; tab = s.tab; moves = s.moves;
      sel = null; won = false; persist(); render();
    }
    function tryMoveToTab(col) {
      if (!sel) return;
      if (sel.type === 'tab' && sel.col === col) { sel = null; render(); return; }
      const cards = selCards(); if (!cards.length) { sel = null; render(); return; }
      if (!canTab(cards[0], col)) { Shell.toast('纸牌', '这张牌不能移到该列。', 'warning'); sel = null; render(); return; }
      history.push(snapshot());
      removeSel(); tab[col] = tab[col].concat(cards);
      afterMove();
    }
    function tryMoveToFound(fi) {
      if (!sel) return;
      const cards = selCards();
      if (cards.length !== 1) { Shell.toast('纸牌', '一次只能把一张牌移到基础堆。', 'warning'); sel = null; render(); return; }
      if (!canFound(cards[0], fi)) { sel = null; render(); return; }
      history.push(snapshot());
      removeSel(); found[fi].push(cards[0]);
      afterMove();
    }
    function hint() {
      const cands = [];
      tab.forEach((col, i) => { if (col.length) { const c = col[col.length - 1]; if (c.up) cands.push({ c: c, src: { type: 'tab', col: i, idx: col.length - 1 } }); } });
      if (waste.length) cands.push({ c: waste[waste.length - 1], src: { type: 'waste' } });
      for (const cd of cands) for (let fi = 0; fi < 4; fi++) if (canFound(cd.c, fi)) { sel = cd.src; render(); Shell.toast('纸牌', '提示：可移到基础堆。', 'lightbulb'); return; }
      Shell.toast('纸牌', '暂无提示，先点击翻开牌堆整理下方花色。', 'lightbulb');
    }
    function persist() {
      saveAppData('solitaire', {
        games: games, wins: wins, best: best,
        state: { stock: stock, waste: waste, found: found, tab: tab, moves: moves, won: won, elapsed: elapsed() }
      });
    }
    function cardHtml(c, o) {
      o = o || {};
      const red = (c.s === 1 || c.s === 2), colr = red ? '#d0342c' : '#20232a';
      const base = 'width:74px;height:104px;border-radius:7px;border:1px solid rgba(0,0,0,.35);box-sizing:border-box;position:' +
        (o.pos ? 'absolute;' + o.pos : 'relative;') + 'overflow:hidden;' +
        (o.sel ? 'outline:3px solid #ffd54d;outline-offset:-2px;' : '') +
        (c.up ? 'background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4);cursor:pointer;' :
          'background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 6px,#1e40af 6px,#1e40af 12px);');
      return '<div class="sol-card' + (c.up ? '' : ' back') + '"' + (o.attr ? ' ' + o.attr : '') + ' style="' + base + '">' +
        (c.up ? '<span class="r' + (red ? ' red' : '') + '" style="position:absolute;top:4px;left:6px;font-size:15px;font-weight:700;line-height:1;color:' + colr + '">' + RANKS[c.r] + '</span>' +
          '<span class="s' + (red ? ' red' : '') + '" style="position:absolute;bottom:2px;right:6px;font-size:21px;line-height:1;color:' + colr + '">' + SUIT[c.s] + '</span>' : '') +
        '</div>';
    }
    function slot(attr) {
      return '<div class="sol-slot"' + (attr ? ' ' + attr : '') + ' style="width:74px;height:104px;border-radius:7px;border:2px dashed rgba(255,255,255,.32);box-sizing:border-box;display:flex;align-items:center;justify-content:center">' +
        mdl2('favorite-star', 18, 'rgba(255,255,255,.25)') + '</div>';
    }
    function buildTable() {
      const deck = stock.length
        ? '<div class="sol-deck" data-deck="1" style="position:relative;cursor:pointer">' + cardHtml({ r: 0, s: 0, up: false }) +
          '<span style="position:absolute;bottom:-7px;right:-7px;background:#0a72c8;color:#fff;font-size:11px;padding:1px 6px;border-radius:9px">' + stock.length + '</span></div>'
        : '<div class="sol-deck" data-deck="1" style="width:74px;height:104px;border-radius:7px;border:2px dashed rgba(255,255,255,.32);box-sizing:border-box;display:flex;align-items:center;justify-content:center;cursor:pointer">' + mdl2('refresh', 22, 'rgba(255,255,255,.5)') + '</div>';
      const wasteHtml = waste.length
        ? cardHtml(waste[waste.length - 1], { attr: 'data-waste="1"', sel: sel && sel.type === 'waste' })
        : slot('data-waste="1"');
      const founds = found.map((f, i) => f.length
        ? cardHtml(f[f.length - 1], { attr: 'data-found="' + i + '"', sel: sel && sel.type === 'found' && sel.fi === i })
        : slot('data-found="' + i + '"')).join('');
      const cols = tab.map((col, ci) => {
        let inner = '', y = 0;
        col.forEach((c, idx) => {
          const isSel = sel && sel.type === 'tab' && sel.col === ci && idx >= sel.idx;
          inner += cardHtml(c, { attr: 'data-tabcard="' + ci + ':' + idx + '"', sel: isSel, pos: 'left:0;top:' + y + 'px;' });
          y += c.up ? 28 : 12;
        });
        if (!col.length) inner += '<div class="sol-slot" style="width:74px;height:104px;border-radius:7px;border:2px dashed rgba(255,255,255,.32);box-sizing:border-box;position:absolute;left:0;top:0"></div>';
        return '<div class="sol-col" data-col="' + ci + '" style="position:relative;flex:1 1 0;min-width:74px;min-height:108px;height:' + Math.max(108, y + 100) + 'px;cursor:pointer">' + inner + '</div>';
      }).join('');
      return '<div class="sol-top" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:20px">' +
        deck + wasteHtml + '<span style="flex:0 0 12px"></span>' + founds + '</div>' +
        '<div class="sol-cols" style="display:flex;gap:14px">' + cols + '</div>';
    }
    function render() {
      const mt = q('.sol-moves', body); if (mt) mt.textContent = '步数 ' + moves;
      const wi = q('.sol-wins', body); if (wi) wi.textContent = '已通关 ' + wins + ' / ' + games;
      const te = q('.sol-time', body); if (te) te.textContent = '用时 ' + mmss(elapsed());
      const ub = q('[data-act="undo"]', body); if (ub) ub.style.opacity = history.length ? '1' : '.5';
      const tb = q('.sol-table', body); if (tb) tb.innerHTML = buildTable();
    }

    body.innerHTML =
      '<div style="display:flex;flex-direction:column;height:100%;background:radial-gradient(circle at 50% 0%,#2a8e55,#0a4426 72%);color:#fff">' +
        '<div style="flex:none;display:flex;align-items:center;gap:8px;padding:8px 14px;background:rgba(0,0,0,.24)">' +
          '<button class="btn" data-act="new" style="background:#e8f5e9;color:#0a4426">' + mdl2('add', 14, '#0a4426') + '新游戏</button>' +
          '<button class="btn" data-act="undo" style="background:rgba(255,255,255,.16);color:#fff">' + mdl2('undo', 14, '#fff') + '撤销</button>' +
          '<button class="btn" data-act="hint" style="background:rgba(255,255,255,.16);color:#fff">' + mdl2('lightbulb', 14, '#fff') + '提示</button>' +
          '<span class="spacer" style="flex:1"></span>' +
          '<span class="sol-time" style="font-size:12.5px;opacity:.92">用时 0:00</span>' +
          '<span class="sol-moves" style="font-size:12.5px;opacity:.92">步数 0</span>' +
          '<span class="sol-wins" style="font-size:12.5px;opacity:.92"></span>' +
        '</div>' +
        '<div class="sol-table" style="flex:1;overflow:auto;padding:16px 18px"></div>' +
      '</div>';
    const tableEl = q('.sol-table', body);

    function onClick(e) {
      const deckEl = e.target.closest('[data-deck]');
      const card = e.target.closest('.sol-card');
      const foundEl = e.target.closest('[data-found]');
      const colEl = e.target.closest('[data-col]');
      if (deckEl) { draw(); return; }
      if (foundEl) {
        const fi = +foundEl.dataset.found;
        if (sel) tryMoveToFound(fi);
        else if (found[fi].length) { sel = { type: 'found', fi: fi }; render(); }
        return;
      }
      if (card && card.hasAttribute('data-waste')) {
        if (sel) { sel = null; render(); return; }
        sel = { type: 'waste' }; render(); return;
      }
      if (card && card.hasAttribute('data-tabcard')) {
        const p = card.dataset.tabcard.split(':'), ci = +p[0], idx = +p[1];
        if (!tab[ci][idx] || !tab[ci][idx].up) return;
        if (sel) { tryMoveToTab(ci); return; }
        sel = { type: 'tab', col: ci, idx: idx }; render(); return;
      }
      if (colEl) { if (sel) tryMoveToTab(+colEl.dataset.col); return; }
    }
    on(tableEl, 'click', onClick);
    on(tableEl, 'dblclick', (e) => {
      const card = e.target.closest('.sol-card'); if (!card) return;
      let src = null;
      if (card.hasAttribute('data-waste')) src = { type: 'waste' };
      else if (card.hasAttribute('data-tabcard')) {
        const p = card.dataset.tabcard.split(':'); const ci = +p[0], idx = +p[1];
        if (tab[ci][idx] && idx === tab[ci].length - 1) src = { type: 'tab', col: ci, idx: idx };
      }
      if (!src) return;
      sel = src;
      for (let fi = 0; fi < 4; fi++) { const cs = selCards(); if (cs.length === 1 && canFound(cs[0], fi)) { tryMoveToFound(fi); return; } }
      sel = null; render();
    });
    on(body, 'click', '[data-act]', (e, el) => {
      const k = el.dataset.act;
      if (k === 'new') {
        if (won || moves === 0) { startNew(true); return; }
        Shell.dialog('开始新游戏', '当前进度将被放弃，确定开始新的一局吗？', {
          buttons: [{ label: '开始', act: () => startNew(true) }, { label: '取消' }]
        });
      } else if (k === 'undo') undo();
      else if (k === 'hint') hint();
    });

    render();
    liveTick(body, 1000, () => { const te = q('.sol-time', body); if (te) te.textContent = '用时 ' + mmss(elapsed()); });
    onBodyClose(body, () => persist());
    api.setTitle('纸牌');
  }
};

APPS.paint3d = {
  title: '画图 3D', ic: 'paint3d', w: 900, h: 620, single: true,
  render(body, api) {
    const MODES = [['3D 对象', 'shapes'], ['2D 形状', 'brush'], ['贴纸', 'emoji']];
    const STICKERS = ['😀', '😎', '🎈', '⭐', '🌸', '🍕', '🐱', '🚀', '🌍', '🎨', '❤', '👍'];
    const SWATCHES = ['#000000', '#ffffff', '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#16a085', '#0078d7', '#8e44ad', '#7b3fe4', '#c0392b', '#7f8c8d'];
    const SHAPES = {
      cube: { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
              f: [[4, 5, 6, 7], [0, 3, 2, 1], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]] },
      pyramid: { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [0, 0, 1.3]],
                 f: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] },
      sphere: { sphere: true }
    };
    const store = loadAppData('paint3d', null) || {};
    let mode = MODES.some(m => m[0] === store.mode) ? store.mode : '3D 对象';
    let tool = 'brush', color = store.color || '#0078d7', size = store.size || 8;
    let shape = SHAPES[store.shape] ? store.shape : 'cube';
    let base3d = store.base3d || '#7b3fe4';
    let auto = store.auto !== false, sticker = store.sticker || '😀';
    let rotX = -0.5, rotY = 0.7, dragging = false, lastPoint = null, dragLast = null;
    let drawOn = false, startP = null, snap = null, undoStack = [];
    function persist() { saveAppData('paint3d', { mode: mode, tool: tool, color: color, size: size, shape: shape, base3d: base3d, auto: auto, sticker: sticker }); }

    function tbtn(act, icon, title, active) {
      return '<button data-p3d="' + act + '" title="' + title + '" style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:3px;border:1px solid rgba(255,255,255,.08);background:' + (active ? '#0078d7' : 'rgba(255,255,255,.08)') + '">' + mdl2(icon, 16, '#fff') + '</button>';
    }
    function ribbonHtml() {
      const lbl = t => '<span style="font-size:12px;color:#c7ced6;margin:0 2px">' + t + '</span>';
      const div = '<span style="width:1px;height:26px;background:rgba(255,255,255,.14);margin:0 4px"></span>';
      const sizeSlider = '<input class="p3d-size" type="range" min="1" max="40" value="' + size + '" style="width:110px;vertical-align:middle"> <b class="p3d-sizev" style="font-size:12px;color:#c7ced6;width:46px;display:inline-block">' + size + ' px</b>';
      if (mode === '3D 对象') {
        const S = (id, t, ic) => tbtn('shape:' + id, ic, t, shape === id);
        const sw3 = SWATCHES.map(c => '<button data-p3d="color3:' + c + '" title="' + c + '" style="width:24px;height:24px;border-radius:3px;border:2px solid ' + (base3d === c ? '#fff' : 'rgba(255,255,255,.25)') + ';background:' + c + '"></button>').join('');
        return lbl('形状') + S('cube', '立方体', 'shapes') + S('pyramid', '金字塔', 'rotate') + S('sphere', '球体', 'globe') + div +
          lbl('颜色') + sw3 + div + tbtn('auto', 'sync', '自动旋转', auto) + tbtn('reset', 'refresh', '重置视角', false);
      }
      if (mode === '贴纸') {
        const stk = STICKERS.map(s => '<button data-p3d="sticker:' + s + '" title="点击后在画布上盖章" style="width:32px;height:32px;font-size:20px;line-height:1;border-radius:3px;border:1px solid rgba(255,255,255,.08);background:' + (sticker === s && tool === 'sticker' ? '#0078d7' : 'rgba(255,255,255,.08)') + '">' + s + '</button>').join('');
        return lbl('贴纸') + stk + div + lbl('大小') + sizeSlider + div +
          tbtn('undo', 'undo', '撤销', false) + tbtn('clear', 'refresh', '清空画布', false) + tbtn('save', 'save', '保存到图片文件夹', false) + tbtn('download', 'download', '导出 PNG 文件', false);
      }
      const T = (id, t, ic) => tbtn('tool:' + id, ic, t, tool === id);
      const sw2 = SWATCHES.map(c => '<button data-p3d="color:' + c + '" title="' + c + '" style="width:24px;height:24px;border-radius:3px;border:2px solid ' + (color === c ? '#fff' : 'rgba(255,255,255,.25)') + ';background:' + c + '"></button>').join('');
      return T('brush', '画笔', 'brush') + T('eraser', '橡皮擦', 'delete') + T('line', '直线', 'edit') + T('rect', '矩形', 'crop') + T('ellipse', '椭圆', 'shapes') + div +
        lbl('颜色') + sw2 + div + lbl('粗细') + sizeSlider + div +
        tbtn('undo', 'undo', '撤销', false) + tbtn('clear', 'refresh', '清空画布', false) + tbtn('save', 'save', '保存到图片文件夹', false) + tbtn('download', 'download', '导出 PNG 文件', false);
    }

    body.innerHTML = uwpFrame({
      title: '画图 3D',
      dark: true,
      head: '<span class="spacer" style="flex:1"></span><span style="font-size:12px;color:#cfd6dd;margin-right:8px">本地编辑 · 所见即所得</span>',
      nav: MODES.map(m => ({ i: m[1], t: m[0], on: m[0] === mode })),
      pad: 'padding:0',
      content: '<div style="padding:12px 16px 16px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:10px">' +
        '<div class="p3d-ribbon" style="flex:none;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:rgba(255,255,255,.05);padding:6px 8px;border-radius:4px;min-height:50px"></div>' +
        '<div style="flex:1;min-height:0;display:flex;gap:10px">' +
          '<div class="p3d-3d" style="flex:1;display:flex;align-items:center;justify-content:center;background:#101015;border:1px solid #2a2a30;border-radius:4px;overflow:hidden">' +
            '<canvas class="p3d-c3d" width="620" height="440" style="touch-action:none;cursor:grab;max-width:100%"></canvas></div>' +
          '<div class="p3d-2d" style="display:none;flex:1;overflow:auto;background:#808080;border:1px solid #2a2a30;border-radius:4px;padding:12px">' +
            '<canvas class="p3d-c2d" width="780" height="440" style="background:#fff;display:block;box-shadow:0 0 0 1px #555;cursor:crosshair;touch-action:none"></canvas></div>' +
        '</div></div>'
    });
    const c3d = q('.p3d-c3d', body), ctx3 = c3d.getContext('2d');
    const c2d = q('.p3d-c2d', body), ctx = c2d.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c2d.width, c2d.height);

    /* ---------- 3D 渲染 ---------- */
    function rot(p, rx, ry) {
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      const x1 = p[0] * cy - p[2] * sy, z1 = p[0] * sy + p[2] * cy;
      const y1 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx;
      return [x1, y1, z2];
    }
    function proj(p, cx, cy, sc, d) { const k = d / (d - p[2]); return [cx + p[0] * k * sc, cy - p[1] * k * sc, p[2]]; }
    function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    function shade(hex, f) { const r = hex2rgb(hex); return 'rgb(' + r.map(v => Math.max(0, Math.min(255, Math.round(v * f)))).join(',') + ')'; }
    function draw3d() {
      const w = c3d.width, h = c3d.height, S = SHAPES[shape] || SHAPES.cube;
      const g = ctx3.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#181820'); g.addColorStop(1, '#0a0a0e');
      ctx3.fillStyle = g; ctx3.fillRect(0, 0, w, h);
      if (S.sphere) {
        ctx3.strokeStyle = shade(base3d, 1.25); ctx3.lineWidth = 1.4;
        const curve = (pts) => { ctx3.beginPath(); pts.forEach((p, i) => { const t = proj(rot(p, rotX, rotY), w / 2, h / 2, 95, 4); if (i === 0) ctx3.moveTo(t[0], t[1]); else ctx3.lineTo(t[0], t[1]); }); ctx3.stroke(); };
        for (let lat = -60; lat <= 60; lat += 30) { const phi = lat * Math.PI / 180, pts = []; for (let lon = 0; lon <= 360; lon += 10) { const th = lon * Math.PI / 180; pts.push([Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)]); } curve(pts); }
        for (let lon = 0; lon < 180; lon += 30) { const th = lon * Math.PI / 180, pts = []; for (let lat = -90; lat <= 90; lat += 10) { const phi = lat * Math.PI / 180; pts.push([Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)]); } curve(pts); }
      } else {
        const rv = S.v.map(p => rot(p, rotX, rotY));
        const pv = rv.map(p => proj(p, w / 2, h / 2, 95, 4));
        S.f.map(f => ({ f: f, z: f.reduce((a, i) => a + rv[i][2], 0) / f.length })).sort((a, b) => a.z - b.z).forEach(face => {
          const fac = 0.6 + (face.z + 1.3) / 2.6 * 0.6;
          ctx3.beginPath();
          face.f.forEach((idx, i) => { const p = pv[idx]; if (i === 0) ctx3.moveTo(p[0], p[1]); else ctx3.lineTo(p[0], p[1]); });
          ctx3.closePath();
          ctx3.fillStyle = shade(base3d, fac); ctx3.fill();
          ctx3.strokeStyle = 'rgba(255,255,255,.16)'; ctx3.lineWidth = 1; ctx3.stroke();
        });
      }
      ctx3.fillStyle = 'rgba(255,255,255,.55)'; ctx3.font = '12px sans-serif';
      ctx3.fillText('拖动旋转 · ' + (shape === 'cube' ? '立方体' : shape === 'pyramid' ? '金字塔' : '球体'), 12, h - 12);
    }

    /* ---------- 2D 绘制 ---------- */
    function pos2(e) { const r = c2d.getBoundingClientRect(); return { x: (e.clientX - r.left) * c2d.width / r.width, y: (e.clientY - r.top) * c2d.height / r.height }; }
    function pushUndo() { try { undoStack.push(ctx.getImageData(0, 0, c2d.width, c2d.height)); if (undoStack.length > 12) undoStack.shift(); } catch (e) {} }
    function strokeLine(a, b) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color; ctx.lineWidth = size;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    function shapeAt(a, b) {
      ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.beginPath();
      if (tool === 'line') { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      else if (tool === 'rect') { ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y); }
      else if (tool === 'ellipse') { ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2); }
      ctx.stroke();
    }
    function undraw() { const d = undoStack.pop(); if (!d) { Shell.toast('画图 3D', '没有可撤销的操作。', 'warning'); return; } ctx.putImageData(d, 0, 0); }
    function clearCanvas() { pushUndo(); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c2d.width, c2d.height); Shell.toast('画图 3D', '已清空画布。', 'delete'); }
    function saveToAlbum() {
      try {
        const d = new Date();
        const nm = '画图 3D ' + isoDate(d) + ' ' + pad2(d.getHours()) + pad2(d.getMinutes());
        addFileTo(FS_PICS, nm, 'png', '', Math.max(1, Math.round(c2d.width * c2d.height / 900)) + ' KB');
        Shell.toast('画图 3D', '已保存到「图片」文件夹。', 'save');
      } catch (e) { Shell.toast('画图 3D', '保存失败。', 'warning'); }
    }
    function exportPng() { try { downloadUrl(c2d.toDataURL('image/png'), 'paint3d-' + Date.now() + '.png'); Shell.toast('画图 3D', '已导出 PNG 文件。', 'download'); } catch (e) { Shell.toast('画图 3D', '导出失败。', 'warning'); } }

    function render() {
      qa('.uwp-nav .nav-item', body).forEach((el, i) => el.classList.toggle('on', MODES[i][0] === mode));
      q('.p3d-ribbon', body).innerHTML = ribbonHtml();
      q('.p3d-3d', body).style.display = mode === '3D 对象' ? 'flex' : 'none';
      q('.p3d-2d', body).style.display = mode === '3D 对象' ? 'none' : 'block';
      if (mode === '3D 对象') draw3d();
    }

    on(body, 'click', '.uwp-nav .nav-item', (e, el) => {
      const i = qa('.uwp-nav .nav-item', body).indexOf(el); if (i < 0) return;
      mode = MODES[i][0];
      if (mode === '贴纸') tool = 'sticker';
      else if (mode === '2D 形状' && tool === 'sticker') tool = 'brush';
      persist(); render();
    });
    on(body, 'click', '.uwp-ham', () => { const n = q('.uwp-nav', body); if (n) n.style.display = n.style.display === 'none' ? '' : 'none'; });
    on(body, 'click', '[data-p3d]', (e, el) => {
      const v = el.dataset.p3d;
      if (v.indexOf('tool:') === 0) { tool = v.slice(5); persist(); render(); }
      else if (v.indexOf('sticker:') === 0) { sticker = v.slice(8); tool = 'sticker'; persist(); render(); }
      else if (v.indexOf('color3:') === 0) { base3d = v.slice(7); persist(); render(); }
      else if (v.indexOf('color:') === 0) { color = v.slice(6); persist(); render(); }
      else if (v.indexOf('shape:') === 0) { shape = v.slice(6); persist(); render(); }
      else if (v === 'auto') { auto = !auto; persist(); render(); }
      else if (v === 'reset') { rotX = -0.5; rotY = 0.7; draw3d(); }
      else if (v === 'undo') undraw();
      else if (v === 'clear') clearCanvas();
      else if (v === 'save') saveToAlbum();
      else if (v === 'download') exportPng();
    });
    on(body, 'input', '.p3d-size', (e) => { size = parseInt(e.target.value, 10) || 1; const l = q('.p3d-sizev', body); if (l) l.textContent = size + ' px'; });
    on(body, 'change', '.p3d-size', () => persist());

    c3d.addEventListener('pointerdown', (e) => { dragging = true; dragLast = { x: e.clientX, y: e.clientY }; c3d.style.cursor = 'grabbing'; try { c3d.setPointerCapture(e.pointerId); } catch (err) {} });
    c3d.addEventListener('pointermove', (e) => { if (!dragging) return; rotY += (e.clientX - dragLast.x) * 0.012; rotX += (e.clientY - dragLast.y) * 0.012; dragLast = { x: e.clientX, y: e.clientY }; draw3d(); });
    const endDrag = () => { dragging = false; c3d.style.cursor = 'grab'; };
    c3d.addEventListener('pointerup', endDrag);
    c3d.addEventListener('pointercancel', endDrag);

    c2d.addEventListener('pointerdown', (e) => {
      const p = pos2(e); pushUndo(); drawOn = true; lastPoint = p; startP = p; snap = null;
      try { c2d.setPointerCapture(e.pointerId); } catch (err) {}
      if (tool === 'brush' || tool === 'eraser') strokeLine(p, { x: p.x + 0.01, y: p.y + 0.01 });
      else if (tool === 'sticker') { ctx.font = (size * 4) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sticker, p.x, p.y); drawOn = false; }
      else { try { snap = ctx.getImageData(0, 0, c2d.width, c2d.height); } catch (err) {} }
    });
    c2d.addEventListener('pointermove', (e) => {
      if (!drawOn) return; const p = pos2(e);
      if (tool === 'brush' || tool === 'eraser') { strokeLine(lastPoint, p); lastPoint = p; }
      else if (snap) { ctx.putImageData(snap, 0, 0); shapeAt(startP, p); }
    });
    c2d.addEventListener('pointerup', (e) => {
      if (drawOn && snap && (tool === 'line' || tool === 'rect' || tool === 'ellipse')) { const p = pos2(e); ctx.putImageData(snap, 0, 0); shapeAt(startP, p); }
      drawOn = false; snap = null; lastPoint = null;
    });
    c2d.addEventListener('pointercancel', () => { drawOn = false; snap = null; lastPoint = null; });

    render();
    liveTick(body, 40, () => { if (mode !== '3D 对象' || !auto) return; rotY += 0.02; draw3d(); });
    onBodyClose(body, () => persist());
    api.setTitle('画图 3D');
  }
};
