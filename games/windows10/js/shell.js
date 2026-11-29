/* ===========================================================
   shell.js —— Windows 10 外壳交互
   开机 → 锁屏 → 登录 → 桌面
   桌面图标 / 任务栏 / 开始菜单 / 搜索 / 操作中心 / 任务视图
   通知气泡 / 托盘浮出面板 / 右键菜单 / 消息对话框
   =========================================================== */
const Shell = (function () {
  const $ = id => document.getElementById(id);

  /* ==========================================================
     0. 通用小图标（矢量）
     ========================================================== */
  const SVG = {
    wifi: c => uiIcon('wifi', 17, c || '#fff'),
    battery: () => uiIcon('battery', 22, '#fff'),
    speaker: () => mdl2('volume-2', 17, '#fff'),
    ethernet: () => mdl2('network-tower', 17, '#fff')
  };

  /* ==========================================================
     1. 应用目录（开始菜单磁贴 / 所有应用 / 搜索）
     ========================================================== */
  const CATALOG = [
    { n: '哔哩哔哩', a: 'bilibili' }, { n: 'KARDS', a: 'kards' },
    { n: 'AI 股东', a: 'shareholder' }, { n: '同舟共济', a: 'tongzhou' },
    { n: 'Microsoft Edge', a: 'edge' }, { n: 'Microsoft Store', a: 'store' },
    { n: '文件资源管理器', a: 'explorer' }, { n: '设置', a: 'settings' },
    { n: '邮件', a: 'mail' }, { n: '日历', a: 'calendar' },
    { n: '天气', a: 'weather' }, { n: '地图', a: 'maps' },
    { n: 'Groove 音乐', a: 'groove' }, { n: '电影和电视', a: 'movies' },
    { n: 'Xbox', a: 'xbox' }, { n: '照片', a: 'photos' },
    { n: '计算器', a: 'calculator' }, { n: '记事本', a: 'notepad' },
    { n: '画图', a: 'paint' }, { n: '画图 3D', a: 'paint3d' },
    { n: '便笺', a: 'stickynotes' }, { n: '闹钟和时钟', a: 'alarms' },
    { n: '相机', a: 'camera' }, { n: '录音机', a: 'voicerecorder' },
    { n: '资讯', a: 'news' }, { n: '财经', a: 'money' },
    { n: '纸牌', a: 'solitaire' }, { n: '扫雷', a: 'minesweeper' },
    { n: 'Lingux 终端', a: 'linux' },
    { n: 'Windows 10', a: 'win10nest' },
    { n: '炒股', a: 'stock' },
    { n: 'OneNote', a: 'onenote' },
    { n: 'Word', a: 'word' }, { n: 'Excel', a: 'excel' },
    { n: 'PowerPoint', a: 'powerpoint' }, { n: 'Outlook', a: 'outlook' },
    { n: '团队', a: 'teams' }, { n: 'Skype', a: 'skype' },
    { n: 'OneDrive', a: 'onedrive' }, { n: '你的手机', a: 'yourphone' },
    { n: 'Connect', a: 'connect' }, { n: 'Windows 安全中心', a: 'defender' },
    { n: 'Windows 更新', a: 'updates' }, { n: '任务管理器', a: 'taskmgr' },
    { n: '命令提示符', a: 'cmd' }, { n: 'Windows PowerShell', a: 'powershell' },
    { n: '控制面板', a: 'controlpanel' }, { n: '写字板', a: 'wordpad' },
    { n: 'Windows Media Player', a: 'wmplayer' }, { n: 'Internet Explorer', a: 'ie' },
    { n: '截图工具', a: 'snipping' }, { n: '字符映射表', a: 'charmap' },
    { n: '设备管理器', a: 'devmgr' }, { n: '注册表编辑器', a: 'regedit' },
    { n: '事件查看器', a: 'eventviewer' }, { n: '磁盘碎片整理', a: 'defrag' },
    { n: '远程桌面连接', a: 'remote' }, { n: '放大镜', a: 'magnifier' },
    { n: '入门', a: 'getstarted' }, { n: '获取帮助', a: 'gethelp' },
    { n: 'Windows 反馈', a: 'feedback' }, { n: 'Cortana', a: 'cortana' },
    { n: 'Bing', a: 'bing' }, { n: '联系人', a: 'people' }
  ];
  /* 去重 */
  const seenApp = {};
  const CAT = CATALOG.filter(x => { if (seenApp[x.a]) return false; seenApp[x.a] = 1; return true; });
  const appOf = id => (window.APPS && APPS[id]) || {};
  const iconOf = id => { const ap = appOf(id); return (window.APPICON && APPICON[ap.ic]) || (ap.ic ? mdl2(ap.ic, 20) : APPICON.folder); };
  const nameOf = id => appOf(id).title || id;

  function launch(id, args) {
    if (!window.APPS || !APPS[id]) {
      toast('无法启动', '“' + id + '”在此复刻环境中不可用。', 'warning');
      return;
    }
    WM.open(id, args ? { args } : undefined);
    closeFlyouts();
  }

  /* ==========================================================
     2. 开机 / 锁屏 / 登录
     ========================================================== */
  /* 开机动画不会被任何存档状态跳过：每次进入都完整播放 BOOT_MS */
  const BOOT_MS = 2600;
  /* false = 已完成首次设置就直接进锁屏（OOBE 不重复出现）
     true  = 每次开机都重走一遍 OOBE（含支持作者步骤） */
  const FORCE_OOBE_EVERY_BOOT = false;

  /* 套娃模式：URL 带 ?nest=1 时跳过开机动画/OOBE/锁屏，直接进入桌面 */
  function isNestMode() {
    try { return new URLSearchParams(location.search).get('nest') === '1'; }
    catch (e) { return /[?&]nest=1(?:&|$)/.test(location.search); }
  }
  function bootSequence() {
    $('boot-logo').innerHTML = winFlag('#ffffff', 112);
    $('login-avatar').innerHTML = AVATAR;
    $('lock-net').innerHTML = SVG.wifi();
    $('lock-bat').innerHTML = SVG.battery();
    $('login-ease').innerHTML = mdl2('help', 18, '#fff');
    $('login-power').innerHTML = mdl2('power-button', 18, '#fff');
    tickClock();
    if (!window.__clockTimer) window.__clockTimer = setInterval(tickClock, 1000);
    if ($('oobe-flag')) $('oobe-flag').innerHTML = winFlag('#ffffff', 26);
    applyProfile();
    syncBiliProfile();
    if (isNestMode()) {
      hide('boot'); hide('oobe'); hide('lock'); hide('login');
      toDesktop();
      return;
    }
    setTimeout(() => {
      if (FORCE_OOBE_EVERY_BOOT || !oobeFinished()) showOOBE(); else toLock();
    }, BOOT_MS);
  }
  function show(id) { const e = $(id); if (e) e.classList.remove('hide'); }
  function hide(id) { const e = $(id); if (e) e.classList.add('hide'); }

  /* ==========================================================
     2.1 首次设置 (OOBE)
     ========================================================== */
  const OOBE_KEY = 'win10_oobe_done';
  const USER_KEY = 'win10_user_name';
  const AVATAR_KEY = 'win10_user_avatar';
  const OOBE_PROFILE = 'win10_oobe_profile';
  let oobeStep = 1;
  let oobeTimer = null;
  let biliBusy = false;
  const oobeData = {
    region: 'CN', keyboard: '微软拼音', keyboard2: '不添加', user: 'Student', avatar: '', biliLoggedIn: false,
    activation: 'pending',
    privacy: { location: true, findmy: true, diagnostic: true, ink: true, customize: true, ads: true, cloudBackup: true }
  };
  const OOBE_LAST = 10;  /* 10 = 正在准备（最后一屏） */
  const OOBE_ACC = 6;    /* 6 = 谁将使用这台电脑 */
  const OOBE_NEXT_LABEL = { 1: '是', 2: '是', 3: '是', 4: '连接', 5: '接受', 6: '下一步', 7: '下一步', 8: '接受', 9: '接受' };
  const OOBE_AVATAR_SVG = '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.5"><circle cx="32" cy="22" r="8.5"/><path d="M15 54c0-9.2 7.6-14.5 17-14.5S49 44.8 49 54"/></svg>';
  const OOBE_ACT = 7;    /* 7 = 支持作者 */
  function oobeFinished() { try { return localStorage.getItem(OOBE_KEY) === '1'; } catch (e) { return false; } }
  function savedUserName() { try { return localStorage.getItem(USER_KEY) || 'Student'; } catch (e) { return 'Student'; } }
  function savedAvatar() { try { return localStorage.getItem(AVATAR_KEY) || ''; } catch (e) { return ''; } }
  function paintAvatar(host, url, name, fallback) {
    if (!host) return;
    if (url) host.innerHTML = '<img class="avatar-img" src="' + esc(url) + '" alt="">';
    else if (fallback) host.innerHTML = fallback;
    else host.textContent = String(name || '?').slice(0, 1).toUpperCase();
  }
  function applyUserName(n) {
    const el = q('.login-name'); if (el) el.textContent = n || 'Student';
  }
  function applyProfile() {
    const n = savedUserName(), av = savedAvatar();
    applyUserName(n);
    paintAvatar($('login-avatar'), av, n, window.AVATAR || '');
  }
  function avatarHTML() {
    const av = savedAvatar();
    return av ? '<img class="avatar-img" src="' + esc(av) + '" alt="">' : (window.AVATAR || '');
  }
  /* 每次进入都从 Toy SDK 同步哔哩哔哩昵称与头像（已授权时静默生效，不使用系统默认值） */
  async function syncBiliProfile() {
    if (window.self === window.top) return;
    if (!window.toy || typeof toy.getUserProfile !== 'function') return;
    try {
      const p = await toy.getUserProfile();
      if (!p || !p.nickname) return;
      localStorage.setItem(USER_KEY, p.nickname);
      if (p.avatar) localStorage.setItem(AVATAR_KEY, p.avatar);
      applyProfile();
    } catch (e) { /* 未授权或非 Toy 环境：保留已有资料 */ }
  }
  /* OOBE 不还原上一次的步骤：每次都从第 1 步开始 */
  function showOOBE() {
    hide('boot'); show('oobe'); oobeStep = 1; oobeData.activation = 'pending';
    /* 首次设置阶段不应残留桌面通知（重置后尤其明显） */
    const th = $('toasts'); if (th) th.innerHTML = '';
    /* 本机已有账户资料时（例如再次进入 OOBE），账户步骤直接沿用，不必重新登录 */
    const nmSaved = savedUserName(), avSaved = savedAvatar();
    const accName = $('oobe-acc-name'), biliBtn = $('oobe-bili'), tip = $('oobe-acc-tip'), avHost = $('oobe-avatar');
    if (avSaved || (nmSaved && nmSaved !== 'Student')) {
      oobeData.user = nmSaved; oobeData.avatar = avSaved; oobeData.biliLoggedIn = true;
      if (accName) accName.value = nmSaved;
      paintAvatar(avHost, avSaved, nmSaved);
      if (biliBtn) { biliBtn.disabled = true; biliBtn.textContent = '已登录'; }
      if (tip) { tip.textContent = '已沿用本机保存的哔哩哔哩账户，头像与昵称不可修改'; tip.style.color = ''; }
    } else {
      oobeData.user = ''; oobeData.avatar = ''; oobeData.biliLoggedIn = false;
      if (accName) accName.value = '';
      if (avHost) avHost.innerHTML = OOBE_AVATAR_SVG;
      if (biliBtn) { biliBtn.disabled = false; biliBtn.textContent = '登录'; }
      if (tip) { tip.textContent = '使用哔哩哔哩账号继续'; tip.style.color = ''; }
    }
    renderOOBE();
  }
  function renderOOBE() {
    qa('#oobe .oobe-step').forEach(s => { s.hidden = +s.getAttribute('data-step') !== oobeStep; });
    const back = $('oobe-back'), next = $('oobe-next');
    if (back) back.hidden = oobeStep === 1;
    if (next) { next.hidden = oobeStep === OOBE_LAST; next.textContent = OOBE_NEXT_LABEL[oobeStep] || '下一步'; }
    const tip = $('oobe-acc-tip');
    if (tip && oobeStep === OOBE_ACC) tip.style.color = '';
    /* 竖屏：切到新步骤时回到顶部，避免停留在上一屏的滚动位置 */
    const panel = q('#oobe .oobe-panel');
    if (panel) panel.scrollTop = 0;
    if (oobeStep === OOBE_ACT) renderActStep();
    if (oobeStep === OOBE_LAST) runOOBEPrepare();
  }

  /* ---------- OOBE 第 5 步：支持作者 ---------- */
  let actBusy = false;
  function setActStatus(text, cls) {
    const el = $('oobe-act-status');
    if (!el) return;
    el.className = 'oobe-act-status' + (cls ? ' ' + cls : '');
    const icon = cls === 'ok' ? mdl2('check-mark', 14, '#9ef0a8')
      : cls === 'bad' ? mdl2('warning', 14, '#ffb8b8')
        : cls === 'busy' ? mdl2('sync', 14, '#ffffff') : '';
    el.innerHTML = (icon ? '<span class="as-ic">' + icon + '</span>' : '') + '<span>' + esc(text) + '</span>';
  }
  function renderActStep() {
    if (!window.Activation) return;
    const run = $('oobe-act-run'), skip = $('oobe-act-skip'), note = $('oobe-act-note');
    if (Activation.isActive()) {
      const self = typeof Activation.isAuthorSelf === 'function' && Activation.isAuthorSelf();
      setActStatus(self ? '已识别作者本人，全部功能已直接解锁' : '已支持作者，云存档、模拟器与个性化设置已解锁', 'ok');
      if (run) { run.disabled = true; run.classList.add('done'); run.innerHTML = mdl2('check-mark', 16, '#fff') + (self ? '作者本人' : '已支持'); }
      if (skip) skip.hidden = true;
      if (note) note.textContent = self
        ? '已识别作者身份，无需关注，云存档、模拟器与个性化设置已全部解锁。点击“下一步”继续。'
        : '支持已生效，云存档、模拟器与个性化设置已解锁。点击“下一步”继续完成剩余的设置。';
      oobeData.activation = 'active';
    } else {
      setActStatus('尚未支持', '');
      if (run) { run.disabled = false; run.classList.remove('done'); run.textContent = '验证支持'; }
      if (skip) skip.hidden = false;
      if (note) note.textContent = '未支持作者时：云存档（OneDrive 自动备份）与个性化设置均不可用。你可以稍后在“设置 → 支持作者”中完成支持。';
    }
    /* 作者资料（拿不到就保留静态文案） */
    (async function () {
      const a = await Activation.author();
      if (!a) return;
      const nm = $('oobe-up-name'), av = $('oobe-up-av');
      if (nm && a.nickname) nm.textContent = a.nickname;
      if (av && a.avatar) {
        av.classList.add('photo');
        av.innerHTML = '<img src="' + esc(a.avatar) + '" alt="" onerror="this.onerror=null;this.src=\'assets/brand/ling-up.jpg?v=20261117l\'">';
      }
    })();
  }
  function fmtCount(n) {
    n = Number(n) || 0;
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + ' 亿';
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + ' 万';
    return String(n);
  }
  /* 点击「验证支持」：SDK 校验作者关系 → 通过则解锁 */
  async function oobeActivate() {
    if (!window.Activation || actBusy || Activation.isActive()) return;
    actBusy = true;
    const run = $('oobe-act-run'), open = $('oobe-act-open');
    if (run) run.disabled = true;
    if (open) open.hidden = true;
    setActStatus('正在验证…', 'busy');
    const r = await Activation.activate();
    actBusy = false;
    if (r.ok) {
      oobeData.activation = 'active';
      setActStatus('已支持作者，云存档、模拟器与个性化设置已解锁', 'ok');
      if (run) { run.classList.add('done'); run.innerHTML = mdl2('check-mark', 16, '#fff') + '已支持'; }
      const skip = $('oobe-act-skip'), note = $('oobe-act-note');
      if (skip) skip.hidden = true;
      if (note) note.textContent = '支持已生效，云存档、模拟器与个性化设置已解锁。点击“下一步”继续完成剩余的设置。';
    } else {
      if (run) run.disabled = false;
      setActStatus(r.text, 'bad');
      if (open) open.hidden = !(r.reason === 'not-following');
    }
  }
  function oobeActSkip() {
    if (!window.Activation) return;
    Activation.skip();
    oobeData.activation = 'skipped';
    oobeStep++;
    renderOOBE();
  }
  function collectOOBE() {
    const reg = q('#oobe-regions .oobe-row.sel'); if (reg) oobeData.region = reg.getAttribute('data-region');
    const kb = q('#oobe-keyboards .oobe-row.sel'); if (kb) oobeData.keyboard = kb.getAttribute('data-kb');
    const kb2 = q('#oobe-keyboards2 .oobe-row.sel'); if (kb2) oobeData.keyboard2 = kb2.getAttribute('data-kb2');
    const pv = {};
    qa('#oobe-privacy .oobe-switch').forEach(el => {
      const k = el.getAttribute('data-k') || String(el.id || '').replace('oobe-', '');
      if (k) pv[k] = !!el.checked;
    });
    oobeData.privacy = Object.assign({ location: true, findmy: true, diagnostic: true, ink: true, customize: true, ads: true, cloudBackup: true }, pv);
  }
  /* 哔哩哔哩登录：头像与昵称由 Toy SDK 获取，用户不能修改 */
  async function biliLogin() {
    if (biliBusy || oobeData.biliLoggedIn) return;
    biliBusy = true;
    const btn = $('oobe-bili'), tip = $('oobe-acc-tip');
    const setTip = (t, bad) => { if (tip) { tip.textContent = t; tip.style.color = bad ? '#ffd0d0' : ''; } };
    if (btn) btn.disabled = true;
    setTip('正在获取哔哩哔哩账号信息…');
    const ok = (nickname, avatar) => {
      oobeData.user = nickname;
      oobeData.avatar = avatar || '';
      oobeData.biliLoggedIn = true;
      const nm = $('oobe-acc-name'); if (nm) nm.value = nickname;
      paintAvatar($('oobe-avatar'), oobeData.avatar, nickname);
      if (btn) { btn.disabled = true; btn.textContent = '已登录'; }
    };
    try {
      const inToy = window.self !== window.top;
      if (!inToy || !window.toy || typeof toy.getUserProfile !== 'function') throw new Error('no-sdk');
      const p = await toy.getUserProfile();
      const nickname = (p && p.nickname) || '';
      if (!nickname) throw new Error('no-profile');
      ok(nickname, (p && p.avatar) || '');
      setTip('已通过哔哩哔哩登录，头像与昵称不可修改');
    } catch (e) {
      if (e && e.message === 'no-sdk') {
        ok('Student', '');
        setTip('本地预览：已使用演示账号（正式环境读取 B站头像与昵称）');
      } else {
        if (btn) btn.disabled = false;
        setTip('获取失败' + (e && e.message ? '：' + e.message : '') + '，请重试', true);
      }
    } finally { biliBusy = false; }
  }
  let oobeBusy = false;
  function runOOBEPrepare() {
    if (oobeBusy) return;
    oobeBusy = true;
    collectOOBE();
    const bar = $('oobe-bar'), st = $('oobe-status');
    if (bar) bar.style.width = '8%';
    const texts = ['正在应用你的设置…', '正在连接 OneDrive 云存储…', '正在准备桌面与应用…', '即将完成…'];
    let pct = 8, i = 0;
    oobeTimer = setInterval(() => {
      pct += 22; if (pct > 100) pct = 100;
      if (bar) bar.style.width = pct + '%';
      if (st && pct > 30 && i < texts.length) { st.textContent = texts[i++]; }
      if (pct >= 100) { clearInterval(oobeTimer); oobeTimer = null; setTimeout(finishOOBE, 500); }
    }, 480);
  }
  function stopOOBEPrepare() {
    if (oobeTimer) clearInterval(oobeTimer);
    oobeTimer = null; oobeBusy = false;
  }
  function finishOOBE() {
    try {
      localStorage.setItem(OOBE_KEY, '1');
      localStorage.setItem(USER_KEY, oobeData.user);
      localStorage.setItem(AVATAR_KEY, oobeData.avatar || '');
      localStorage.setItem(OOBE_PROFILE, JSON.stringify(oobeData));
    } catch (e) {}
    if (window.Cloud && Cloud.setAutoBackup) {
      try { Cloud.setAutoBackup(oobeData.privacy.cloudBackup, 10); } catch (e) {}
    }
    applyProfile();
    oobeBusy = false;
    hide('oobe');
    toLock();
  }
  function oobeNext() {
    if (oobeStep === OOBE_LAST) return;
    collectOOBE();
    if (oobeStep === OOBE_ACC && !oobeData.biliLoggedIn) {
      const tip = $('oobe-acc-tip');
      if (tip) { tip.textContent = '请先点击「登录」创建账户'; tip.style.color = '#ffd0d0'; }
      return;
    }
    /* 第 5 步直接点“下一步”等于选择暂时不支持 */
    if (oobeStep === OOBE_ACT && window.Activation) {
      oobeData.activation = Activation.isActive() ? 'active' : 'skipped';
      if (!Activation.isActive()) Activation.skip();
    }
    actBusy = false;
    oobeStep++;
    renderOOBE();
  }
  /* OOBE 行列表：点整行即选中（真机没有单选圆点，选中行是整块高亮） */
  function bindOobeRows() {
    [['oobe-regions', 'data-region'], ['oobe-keyboards', 'data-kb'], ['oobe-keyboards2', 'data-kb2'], ['oobe-wifi', 'data-wifi']].forEach(function (pair) {
      const host = $(pair[0]); if (!host) return;
      host.addEventListener('click', function (e) {
        const row = e.target.closest('.oobe-row');
        if (!row || !row.hasAttribute(pair[1])) return;
        qa('.oobe-row', host).forEach(function (r) { r.classList.remove('sel'); });
        row.classList.add('sel');
      });
    });
  }
  function oobeBack() {
    if (oobeStep === OOBE_LAST) { stopOOBEPrepare(); oobeStep = OOBE_LAST - 1; renderOOBE(); return; }
    if (oobeStep > 1) { actBusy = false; oobeStep--; renderOOBE(); }
  }

  function toLock() {
    hide('boot'); show('lock');
    afterUnlock = toLogin;
  }
  let afterUnlock = null;
  function toLogin() { hide('lock'); show('login'); setTimeout(() => $('login-pw').focus(), 120); }
  function toDesktop() {
    hide('login'); show('desktop'); show('taskbar');
    if (!desktopBuilt) { buildDesktop(); desktopBuilt = true; }
    /* 未支持作者：一次支持提醒 */
    if (window.Activation) {
      Activation.applyUI();
      if (!Activation.isActive()) {
        setTimeout(() => toast('支持作者',
          'Windows 10 专业版功能尚未解锁，云存档、模拟器与个性化设置不可用。关注作者后会自动解锁。',
          'unlock', { duration: 9000, onClick: () => Activation.openSettings('支持作者') }), 2600);
      }
    }
    WM.emit('change', { type: 'ready' });
    setTimeout(() => toast('Windows 安全中心', '你的设备受到保护，未发现威胁。', 'defender'), 1400);
    setTimeout(() => toast('网络', '已连接到你所在区域的 Wi-Fi 网络。', 'wifi-ethernet'), 4200);
  }
  let desktopBuilt = false;

  function tickClock() {
    const d = new Date();
    const wd = '日一二三四五六'[d.getDay()];
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const t = hh + ':' + mm;
    const lockT = $('lock-time'), lockD = $('lock-date');
    if (lockT) lockT.textContent = t;
    if (lockD) lockD.textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + wd;
    const ct = $('clock-time'), cd = $('clock-date');
    if (ct) ct.textContent = t;
    if (cd) cd.textContent = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    const calT = document.querySelector('.cal-big .t');
    if (calT) {
      const s = String(d.getSeconds()).padStart(2, '0');
      calT.textContent = t + ':' + s;
      const calD = document.querySelector('.cal-big .d');
      if (calD) calD.textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + wd;
    }
  }

  /* ==========================================================
     3. 桌面图标
     ========================================================== */
  const RECYCLE = { name: '回收站', type: 'folder', icon: 'recycle', children: [
    FILE('旧截图.png', 'png', '640 KB', '2026/10/05 12:00'),
    FILE('草稿.txt', 'txt', '2 KB', '2026/10/03 09:20', '这是一份已删除的草稿内容。')
  ] };

  function buildDesktopIcons() {
    const host = $('desktop-icons');
    const items = [
      { n: '此电脑', ic: 'thispc', run: () => launch('explorer', { node: FS_PC }) },
      { n: '回收站', ic: 'recycle', run: () => launch('explorer', { node: RECYCLE }) },
      { n: 'Microsoft Edge', ic: 'edge', run: () => launch('edge') },
      { n: '哔哩哔哩', ic: 'bilibili', run: () => launch('bilibili') },
      { n: 'KARDS', ic: 'kards', run: () => launch('kards') },
      { n: 'AI 股东', ic: 'shareholder', run: () => launch('shareholder') },
      { n: '同舟共济', ic: 'tongzhou', run: () => launch('tongzhou') },
      { n: '文件资源管理器', ic: 'explorer', run: () => launch('explorer') },
      { n: 'Microsoft Store', ic: 'store', run: () => launch('store') },
      { n: 'OneDrive', ic: 'onedrive', run: () => launch('onedrive') },
      { n: 'Word', ic: 'word', run: () => launch('word') },
      { n: 'Excel', ic: 'excel', run: () => launch('excel') },
      { n: 'PowerPoint', ic: 'powerpoint', run: () => launch('powerpoint') },
      { n: '画图', ic: 'paint', run: () => launch('paint') },
      { n: '计算器', ic: 'calculator', run: () => launch('calculator') },
      { n: '记事本', ic: 'notepad', run: () => launch('notepad') },
      { n: '扫雷', ic: 'minesweeper', run: () => launch('minesweeper') },
      { n: 'Lingux 终端', ic: 'code', run: () => launch('linux') },
      { n: 'Windows 10', ic: 'win10nest', run: () => launch('win10nest') },
      { n: '炒股', ic: 'stock', run: () => launch('stock') },
    ];
    (FS_DESKTOP.children || []).forEach(f => items.push({
      n: f.name, ic: null, file: f, run: () => { if (!openFile(f)) dialog('打开方式', '暂不支持打开 “' + f.name + '”。'); }
    }));
    host.innerHTML = items.map((it, i) =>
      '<div class="d-icon" data-i="' + i + '"><div class="ic">' +
      (it.ic ? ((window.APPICON && APPICON[it.ic]) || mdl2(it.ic, 44)) : fileIcon(it.file)) +
      '</div><div class="lb">' + esc(it.n) + '</div></div>').join('');

    ITEMS = items;
  }
  /* 文件树变化后重绘桌面图标（保持节点引用，仅同步外观） */
  function refreshDesktop() { if (desktopBuilt) buildDesktopIcons(); }

  function buildDesktop() {
    const host = $('desktop-icons');
    buildDesktopIcons();
    host.addEventListener('click', e => {
      const el = e.target.closest('.d-icon');
      qa('.d-icon', host).forEach(x => x.classList.toggle('sel', x === el));
      if (el) e.stopPropagation();
    });
    host.addEventListener('dblclick', e => {
      const el = e.target.closest('.d-icon'); if (!el) return;
      ITEMS[+el.dataset.i].run();
    });
    host.addEventListener('contextmenu', e => {
      const el = e.target.closest('.d-icon'); e.preventDefault(); e.stopPropagation();
      if (!el) { desktopMenu(e.clientX, e.clientY); return; }
      qa('.d-icon', host).forEach(x => x.classList.toggle('sel', x === el));
      const it = ITEMS[+el.dataset.i];
      menu(e.clientX, e.clientY, [
        { label: '打开', icon: 'open-file', act: it.run },
        { sep: true },
        { label: '固定到“开始”屏幕', icon: 'pin', act: () => toast('已固定', '已将“' + it.n + '”固定到开始屏幕。', 'pin') },
        { label: '固定到任务栏', icon: 'pinned', act: () => toast('任务栏', '已将“' + it.n + '”固定到任务栏。', 'pinned') },
        { sep: true },
        { label: '重命名', icon: 'edit', act: () => renameIcon(el, it) },
        { label: '删除', icon: 'delete', act: () => {
            if (!confirm('确定要删除“' + it.n + '”吗？')) return;
            if (it.file && FS_DESKTOP.children) {
              const i = FS_DESKTOP.children.indexOf(it.file);
              if (i >= 0) FS_DESKTOP.children.splice(i, 1);
              if (window.VFS) VFS.touch();
            }
            el.remove();
          } },
        { label: '属性', icon: 'info', act: () => dialog('属性', it.n + '\n类型：' + (it.file ? fileTypeName(it.file) : '应用程序快捷方式') + '\n位置：C:\\Users\\Student\\Desktop') }
      ]);
    });
  }
  let ITEMS = [];

  function renameIcon(el, it) {
    const lb = el.querySelector('.lb');
    const old = lb.textContent;
    lb.innerHTML = '<input class="lb-input" value="' + esc(old) + '">';
    const inp = lb.querySelector('input'); inp.focus(); inp.select();
    const done = () => {
      const v = inp.value || old;
      lb.textContent = v;
      if (it && it.file) { it.file.name = v; if (window.VFS) VFS.touch(); }
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') done(); if (e.key === 'Escape') lb.textContent = old; });
    inp.addEventListener('blur', done);
    inp.addEventListener('click', e => e.stopPropagation());
    inp.addEventListener('dblclick', e => e.stopPropagation());
  }

  function desktopMenu(x, y) {
    menu(x, y, [
      { label: '查看', icon: 'view', sub: [['大图标', 'grid-view-large'], ['中等图标', 'grid-view-medium'], ['小图标', 'grid-view-small'], ['-'], ['显示桌面图标', 'checkbox']] },
      { label: '排序方式', icon: 'sort', sub: [['名称', 'sort-lines-ascending'], ['大小', 'sort-lines'], ['项目类型', 'list'], ['修改日期', 'date-time']] },
      { label: '刷新', icon: 'refresh', act: () => { const h = $('desktop-icons'); h.style.opacity = '.4'; setTimeout(() => h.style.opacity = '', 160); } },
      { sep: true },
      { label: '粘贴', icon: 'paste', dis: true },
      { sep: true },
      { label: '新建', icon: 'add', sub: [['文件夹', 'folder-fill'], ['快捷方式', 'link'], ['-'], ['文本文档', 'text-document'], ['位图图像', 'photo-2']] },
      { sep: true },
      { label: '显示设置', icon: 'desktop-screenshot', act: () => launch('settings', { page: '显示' }) },
      { label: '个性化', icon: 'color', act: () => launch('settings', { page: '背景' }) }
    ]);
  }

  /* ==========================================================
     4. 任务栏
     ========================================================== */
  const PINNED = ['edge', 'explorer', 'store'];
  let taskbarReady = false;

  function buildTaskbar() {
    $('ico-start').innerHTML = winFlag('#ffffff', 20);
    $('ico-taskview').innerHTML = mdl2('task-group', 19, '#fff');
    $('tb-search-ic').innerHTML = mdl2('search', 13, '#666');
    $('tray-bell').innerHTML = mdl2('ringer', 16, '#fff');
    $('tray-net').innerHTML = SVG.wifi();
    $('tray-vol').innerHTML = SVG.speaker();
    $('tray-bat').innerHTML = SVG.battery();
    $('tray-chevron').innerHTML = mdl2('chevron-up', 10, '#fff');
    if (taskbarReady) return;
    taskbarReady = true;

    /* 开始按钮 */
    on($('taskbar'), 'click', '[data-act="start"]', () => toggleStart());
    on($('taskbar'), 'click', '[data-act="search"]', () => toggleSearch());
    on($('taskbar'), 'click', '[data-act="taskview"]', () => toggleTaskView());
    /* 任务视图：监听只绑定一次（renderTV 会重建卡片 DOM，使用事件委托） */
    on($('taskview'), 'click', '.tv-card', (e, el) => {
      const id = el.dataset.app;
      if (!id) return;
      const ws = WM.byId(id);
      if (ws.length) { const first = ws.find(w => !w.min) || ws[0]; WM.focus(first.el); }
      toggleTaskView(false);
    });
    on($('taskview'), 'click', '.tv-bg', () => { toast('任务视图', '已创建新的虚拟桌面。（演示）', 'task-group'); toggleTaskView(false); });
    $('taskview').addEventListener('click', e => { if (e.target === $('taskview') || e.target.classList.contains('tv-wrap')) toggleTaskView(false); });

    $('tray-main').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('netfly'); });
    $('tray-net').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('netfly'); });
    $('tray-vol').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('volfly'); });
    $('tray-bat').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('batfly'); });
    $('tray-clock').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('calfly'); });
    $('tray-chevron').addEventListener('click', e => { e.stopPropagation(); toggleFlyout('hiddenfly'); });
    $('tray-bell').addEventListener('click', e => { e.stopPropagation(); toggleActionCenter(); });
    $('show-desktop').addEventListener('click', () => WM.all().forEach(w => { if (!w.min) WM.minimize(w.el); }));

    on($('tb-tasks'), 'click', '.tb-task', (e, el) => taskClick(el.dataset.app));
    on($('tb-tasks'), 'contextmenu', '.tb-task', (e, el) => {
      e.preventDefault();
      const id = el.dataset.app;
      const wins = WM.byId(id);
      const its = [{ label: nameOf(id), icon: 'all-apps', act: () => taskClick(id) }, { sep: true }];
      wins.forEach(w => its.push({ label: (w.title || nameOf(id)), icon: 'page', act: () => WM.focus(w.el) }));
      if (wins.length) its.push({ sep: true }, { label: '关闭窗口', icon: 'chrome-close', act: () => wins.forEach(w => WM.close(w.el)) });
      if (!PINNED.includes(id)) its.push({ label: '固定到任务栏', icon: 'pin', act: () => { PINNED.push(id); WM.emit('change', { type: 'pin' }); } });
      else its.push({ label: '从任务栏取消固定', icon: 'unpin', act: () => { PINNED.splice(PINNED.indexOf(id), 1); WM.emit('change', { type: 'pin' }); } });
      menu(e.clientX, e.clientY, its);
    });

    WM.on('change', renderTasks);
    renderTasks();
  }

  function renderTasks() {
    const host = $('tb-tasks'); if (!host) return;
    /* 应用关闭后，同步关闭其任务栏预览图，避免停留在“使用中”状态 */
    if (thumbApp && !WM.byId(thumbApp).some(w => !w.closing)) hideThumb();
    const wins = WM.all().filter(w => !w.closing);
    const order = [];
    const groups = {};
    PINNED.forEach(id => { if (!groups[id]) { groups[id] = []; order.push(id); } });
    wins.forEach(w => { if (!groups[w.appId]) { groups[w.appId] = []; order.push(w.appId); } groups[w.appId].push(w); });

    host.innerHTML = order.map(id => {
      const ws = groups[id] || [];
      const focused = WM.focused() && ws.some(w => w.el === WM.focused());
      const cls = 'tb-task' + (ws.length ? ' haswin' : '') + (focused ? ' active' : '') + (ws.length > 1 ? ' group2' : '');
      return '<div class="' + cls + '" data-app="' + id + '" title="' + esc(nameOf(id)) + '">' +
        '<span class="ti">' + iconOf(id) + '</span><span class="ind"></span></div>';
    }).join('');
    renderThumbs();
  }

  function taskClick(id) {
    const ws = WM.byId(id);
    if (!ws.length) { launch(id); return; }
    const vis = ws.filter(w => !w.min);
    if (!vis.length) { ws.forEach(w => WM.restore(w.el)); return; }
    if (vis.length > 1 && WM.focused() && vis.some(w => w.el === WM.focused())) {
      const cur = vis.findIndex(w => w.el === WM.focused());
      WM.focus(vis[(cur + 1) % vis.length].el);
    } else if (WM.focused() && vis.length === 1 && vis[0].el === WM.focused()) {
      WM.minimize(vis[0].el);
    } else {
      WM.focus(vis[vis.length - 1].el);
    }
  }

  /* 任务栏缩略图 */
  let thumbEl = null, thumbTimer = null, thumbApp = null;
  function renderThumbs() {
    const host = $('tb-tasks'); if (!host) return;
    qa('.tb-task', host).forEach(btn => {
      btn.addEventListener('mouseenter', () => showThumb(btn));
      btn.addEventListener('mouseleave', () => { clearTimeout(thumbTimer); thumbTimer = setTimeout(hideThumb, 220); });
    });
  }
  function showThumb(btn) {
    clearTimeout(thumbTimer);
    const id = btn.dataset.app;
    const ws = WM.byId(id); if (!ws.length) return;
    hideThumb();
    const w = ws[0];
    thumbApp = id;
    const W = w.el.offsetWidth || 800, H = w.el.offsetHeight || 500;
    const s = Math.min(200 / W, 124 / H);
    const clone = w.el.cloneNode(true);
    clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    thumbEl = h('<div class="tb-thumb">' +
      '<div class="tt-top">' + esc(w.title || nameOf(id)) + (ws.length > 1 ? ' （' + ws.length + '）' : '') + '</div>' +
      '<div class="tt-shot"><div class="tt-in" style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + s + ')">' + clone.innerHTML + '</div></div></div>');
    document.getElementById('screen').appendChild(thumbEl);
    const r = btn.getBoundingClientRect();
    thumbEl.style.display = 'block';
    let left = r.left + r.width / 2 - 110;
    left = Math.max(6, Math.min(left, window.innerWidth - 226));
    thumbEl.style.left = left + 'px';
    thumbEl.addEventListener('mouseenter', () => clearTimeout(thumbTimer));
    thumbEl.addEventListener('mouseleave', () => hideThumb());
  }
  function hideThumb() { if (thumbEl) { thumbEl.remove(); thumbEl = null; } thumbApp = null; clearTimeout(thumbTimer); thumbTimer = null; }

  function taskbarButtonCenter(appId) {
    const b = document.querySelector('.tb-task[data-app="' + appId + '"]');
    if (b) { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    return null;
  }

  /* ==========================================================
     5. 开始菜单
     ========================================================== */
  const TILES = [
    { n: 'Microsoft Edge', a: 'edge', cls: 'w2 h2 big', bg: 'linear-gradient(135deg,#0a86e0,#0a4f8a)' },
    { n: '邮件', a: 'mail', bg: '#0a72c8' },
    { n: '日历', a: 'calendar', bg: '#0a72c8' },
    { n: '天气', a: 'weather', bg: '#0a72c8' },
    { n: '地图', a: 'maps', bg: '#107c10' },
    { n: 'Lingux 终端', a: 'linux', bg: '#1a1a1a' },
    { n: 'Groove 音乐', a: 'groove', bg: 'linear-gradient(135deg,#ff9a3c,#e8447a)' },
    { n: '电影和电视', a: 'movies', bg: '#2c3e50' },
    { n: 'Xbox', a: 'xbox', bg: '#107c10' },
    { n: '照片', a: 'photos', bg: 'linear-gradient(135deg,#1fb6d6,#1e5fa8)' },
    { n: '设置', a: 'settings', bg: '#5b6670' },
    { n: '计算器', a: 'calculator', bg: '#3a4a58' },
    { n: '记事本', a: 'notepad', bg: '#3f8fd4' },
    { n: '画图', a: 'paint', bg: '#2b7bd6' },
    { n: 'Microsoft Store', a: 'store', cls: 'w2', bg: '#0a72c8' },
    { n: 'Word', a: 'word', bg: '#2b579a' },
    { n: 'Excel', a: 'excel', bg: '#217346' },
    { n: 'PowerPoint', a: 'powerpoint', bg: '#c43e1c' },
    { n: 'OneNote', a: 'onenote', bg: '#7719aa' },
    { n: '任务管理器', a: 'taskmgr', bg: '#3f8fd4' },
    { n: '哔哩哔哩', a: 'bilibili', bg: '#fb7299' },
    { n: 'KARDS', a: 'kards', bg: '#1a1917' },
    { n: 'AI 股东', a: 'shareholder', bg: '#4a6fa5' },
    { n: '同舟共济', a: 'tongzhou', bg: '#5c3a2e' },
    { n: '命令提示符', a: 'cmd', bg: '#0c0c0c' },
    { n: '控制面板', a: 'controlpanel', bg: '#2b7bd6' },
    { n: '便笺', a: 'stickynotes', bg: '#e0a800' },
    { n: '资讯', a: 'news', bg: '#0a72c8' },
    { n: '财经', a: 'money', bg: '#107c10' },
    { n: '纸牌', a: 'solitaire', bg: '#1a7a3c' },
    { n: '扫雷', a: 'minesweeper', bg: '#4a5058' },
    { n: 'Windows 10', a: 'win10nest', bg: '#0078d7' },
    { n: '炒股', a: 'stock', bg: '#c0392b' },
    { n: '相机', a: 'camera', bg: '#4b5661' }
  ];

  function buildStart() {
    const sm = $('startmenu');
    const rail = [
      { i: 'contact', t: savedUserName() }, { i: 'bell', t: '通知' },
      { i: 'folder', t: '文件' }, { i: 'settings', t: '设置' }
    ];
    sm.innerHTML =
      '<div class="sm-rail">' +
        '<div class="rail-avatar">' + avatarHTML() + '</div>' +
        rail.map(r => '<div class="rail-ic" title="' + r.t + '" data-rail="' + r.t + '">' + mdl2(r.i, 20, '#fff') + '</div>').join('') +
        '<div class="spacer"></div>' +
        '<div class="rail-ic" title="设置" data-rail="设置">' + mdl2('settings', 20, '#fff') + '</div>' +
        '<div class="rail-ic" title="电源" data-rail="电源">' + mdl2('power-button', 20, '#fff') + '</div>' +
      '</div>' +
      '<div class="sm-main">' +
        '<div class="sm-tiles">' +
          '<div class="sm-grp-title">最近添加</div>' +
          '<div class="tilegrid">' + TILES.slice(0, 6).map(tileHtml).join('') + '</div>' +
          '<div class="sm-grp-title">常用应用</div>' +
          '<div class="tilegrid">' + TILES.slice(6).map(tileHtml).join('') + '</div>' +
        '</div>' +
        '<div class="sm-applist">' + appListHtml() + '</div>' +
        '<div class="sm-bottom">' +
          '<div class="sm-allapps" data-act="allapps">' + mdl2('all-apps', 16, '#fff') + '<span>所有应用</span><span class="spacer"></span><span class="chev" style="display:none">' + mdl2('back', 14, '#fff') + '</span></div>' +
          '<div class="sm-power" data-act="power">' + mdl2('power-button', 16, '#fff') + '</div>' +
        '</div>' +
      '</div>';

    on(sm, 'click', '.tile', (e, el) => launch(el.dataset.app));
    on(sm, 'click', '.sm-app', (e, el) => launch(el.dataset.app));
    on(sm, 'click', '.rail-ic', (e, el) => {
      const r = el.dataset.rail;
      if (r === '设置') launch('settings');
      else if (r === '电源') powerMenu(el);
      else if (r === '通知') toggleActionCenter();
      else if (r === '文件') launch('explorer');
      else toast('用户', '当前账户：' + savedUserName() + '。', 'contact');
    });
    on(sm, 'click', '[data-act="allapps"]', () => {
      const list = q('.sm-applist', sm), tiles = q('.sm-tiles', sm), btn = q('.sm-allapps', sm);
      const on2 = list.classList.toggle('on');
      tiles.style.display = on2 ? 'none' : '';
      q('.chev', btn).style.display = on2 ? 'block' : 'none';
      q('.sm-allapps span', btn).textContent = on2 ? '返回' : '所有应用';
      if (on2) q('.sm-applist', sm).scrollTop = 0;
    });
    on(sm, 'click', '[data-act="power"]', (e, el) => powerMenu(el));
    sm.addEventListener('contextmenu', e => e.preventDefault());
  }

  function tileHtml(t) {
    const ap = appOf(t.a);
    const ic = (window.APPICON && APPICON[ap.ic]) || (ap.ic ? mdl2(ap.ic, 40, '#fff') : APPICON.folder);
    return '<div class="tile ' + (t.cls || '') + '" data-app="' + t.a + '" title="' + esc(t.n) + '"' +
      ' style="background:' + t.bg + '"><span class="tile-ic">' + ic + '</span>' +
      '<span class="tile-name">' + esc(t.n) + '</span></div>';
  }
  function appListHtml() {
    const sorted = CAT.slice().sort((a, b) => a.n.localeCompare(b.n, 'zh-Hans-CN'));
    let last = '', out = '';
    sorted.forEach(x => {
      const L = x.n[0].toUpperCase();
      if (L !== last) { last = L; out += '<div class="sm-letter">' + L + '</div>'; }
      out += '<div class="sm-app" data-app="' + x.a + '"><span class="si">' + iconOf(x.a) + '</span>' + esc(x.n) + '</div>';
    });
    return out;
  }
  function powerMenu(anchor) {
    const r = anchor.getBoundingClientRect();
    menu(r.left - 60, r.top - 150, [
      { label: '睡眠', icon: 'power-button', act: () => sleepScreen() },
      { label: '关机', icon: 'power-button', act: () => shutDown() },
      { label: '重启', icon: 'refresh', act: () => restart() }
    ]);
  }
  function sleepScreen() {
    closeAll();
    const dim = dimmer(); dim.classList.add('on');
    setTimeout(() => {
      dim.classList.remove('on');
      /* 睡眠后应只停在锁屏：先隐藏登录/初始/OOBE/桌面，避免与锁屏层叠加出现 */
      hide('login'); hide('oobe'); hide('desktop'); hide('taskbar');
      toLock();  /* 复用开机锁屏逻辑：隐藏 boot、显示 lock、设置解锁后进入登录 */
      setTimeout(() => dim.remove(), 320);
    }, 700);
  }
  function shutDown() {
    closeAll();
    const dim = dimmer(); dim.classList.add('on');
    setTimeout(() => {
      const scr = $('screen');
      scr.innerHTML = '<div id="poweroff"><div class="po-t">正在关机…</div><div class="po-h">点击屏幕开机（重新完整播放开机动画）</div></div>';
      scr.addEventListener('click', () => location.reload());
    }, 700);
  }
  function restart() { closeAll(); const dim = dimmer(); dim.classList.add('on'); setTimeout(() => location.reload(), 600); }
  function dimmer() { let d = document.querySelector('.dim'); if (!d) { d = h('<div class="dim"></div>'); $('screen').appendChild(d); } return d; }

  let startOpen = false;
  function toggleStart(force) {
    const open = force == null ? !startOpen : force;
    if (open) { buildStart(); closeFlyouts('start'); $('startmenu').style.display = 'flex'; q('.tb-start').classList.add('on'); }
    else { $('startmenu').style.display = 'none'; q('.tb-start').classList.remove('on'); }
    startOpen = open;
  }

  /* ==========================================================
     6. 搜索浮出面板
     ========================================================== */
  let searchOpen = false;
  function buildSearch() {
    const ss = $('start-search');
    ss.innerHTML =
      '<div class="ss-input">' + mdl2('search', 16, '#fff') + '<input placeholder="在此处键入搜索" spellcheck="false"></div>' +
      '<div class="ss-res"></div>';
    const inp = q('input', ss);
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { const on2 = q('.ss-row.on', ss); if (on2) launch(on2.dataset.app); }
    });
    inp.addEventListener('input', () => doSearch(inp.value));
    on(ss, 'click', '.ss-row', (e, el) => launch(el.dataset.app));
    doSearch('');
  }
  function doSearch(v) {
    const ss = $('start-search');
    const res = q('.ss-res', ss);
    v = (v || '').trim().toLowerCase();
    const list = CAT.filter(x => !v || x.n.toLowerCase().includes(v) || x.a.includes(v));
    let out = '';
    if (!v) {
      out += '<div class="ss-sec">最近使用的应用</div>';
      out += ['edge', 'settings', 'explorer', 'notepad', 'store', 'calculator'].map(a =>
        '<div class="ss-row" data-app="' + a + '">' + iconOf(a) + '<span>' + esc(nameOf(a)) + '</span></div>').join('');
    } else {
      out += '<div class="ss-sec">最佳匹配</div>';
      if (!list.length) out += '<div class="ss-row" style="opacity:.7">未找到相关结果</div>';
      out += list.map(x => '<div class="ss-row" data-app="' + x.a + '">' + iconOf(x.a) + '<span>' + esc(x.n) + '</span><span class="spacer" style="flex:1"></span><span style="opacity:.6;font-size:11px">应用</span></div>').join('');
    }
    res.innerHTML = out;
    const first = q('.ss-row', res); if (first && first.dataset.app) first.classList.add('on');
    on(res, 'mouseover', '.ss-row', (e, el) => { qa('.ss-row', res).forEach(x => x.classList.remove('on')); el.classList.add('on'); });
  }
  function toggleSearch(force) {
    const open = force == null ? !searchOpen : force;
    if (open) { buildSearch(); closeFlyouts('search'); $('start-search').style.display = 'block'; q('.tb-search').style.background = 'rgba(255,255,255,.92)'; setTimeout(() => { const i = q('#start-search input'); i && i.focus(); }, 40); }
    else { $('start-search').style.display = 'none'; q('.tb-search').style.background = ''; }
    searchOpen = open;
  }

  /* ==========================================================
     7. 操作中心 + 通知
     ========================================================== */
  const NOTIFS = [];
  const QUICK = [
    { l: '平板模式', g: 'tablet' }, { l: '网络', g: 'globe', on: true },
    { l: '夜间模式', g: 'brightness' }, { l: '蓝牙', g: 'devices-2' },
    { l: '投影', g: 'screen-cast' }, { l: '飞行模式', g: 'airplane' },
    { l: '免打扰', g: 'ringer-off' }, { l: '定位', g: 'location', on: true }
  ];
  let acOpen = false;
  function toggleActionCenter(force) {
    const open = force == null ? !acOpen : force;
    const ac = $('actioncenter');
    if (open) { closeFlyouts('ac'); renderAC(); ac.style.display = 'flex'; }
    else { ac.style.display = 'none'; }
    acOpen = open;
    updateBell();
  }
  function renderAC() {
    const ac = $('actioncenter');
    const notifs = NOTIFS.slice().reverse();
    ac.innerHTML =
      '<div class="ac-notifs">' + (notifs.length ? notifs.map(n =>
        '<div class="ac-notif" data-id="' + n.id + '"><span class="ni">' + iconOf(n.icon || 'info') + '</span>' +
        '<div style="flex:1;min-width:0"><div class="nt">' + esc(n.title) + '</div><div class="nb">' + esc(n.body) + '</div>' +
        '<div class="nc"><button class="ac-btn" data-act="dismiss">关闭</button></div></div></div>').join('')
        : '<div class="ac-empty">当前没有新通知</div>') + '</div>' +
      '<div style="display:flex;justify-content:flex-end;padding:4px 8px 2px" class="' + (notifs.length ? '' : 'hidden') + '">' +
      '<button class="ac-btn" data-act="clearall">全部清除</button></div>' +
      '<div class="qa-grid">' + QUICK.map((q, i) =>
        '<div class="qa' + (q.on ? ' on' : '') + '" data-qi="' + i + '"><span class="qi">' + mdl2(q.g, 20, '#fff') + '</span><span class="ql">' + q.l + '</span></div>').join('') + '</div>' +
      '<div class="ac-foot" data-act="collapse">' + mdl2('chevron-down', 14, '#fff') + '</div>';
    on(ac, 'click', '.qa', (e, el) => { el.classList.toggle('on'); QUICK[+el.dataset.qi].on = el.classList.contains('on'); });
    on(ac, 'click', '[data-act="dismiss"]', (e, el) => {
      const id = el.closest('.ac-notif').dataset.id;
      const i = NOTIFS.findIndex(n => n.id == id); if (i >= 0) NOTIFS.splice(i, 1);
      toggleActionCenter(false); setTimeout(() => toggleActionCenter(true), 0);
    });
    on(ac, 'click', '[data-act="clearall"]', () => { NOTIFS.length = 0; toggleActionCenter(false); setTimeout(() => toggleActionCenter(true), 0); });
    on(ac, 'click', '[data-act="collapse"]', () => toggleActionCenter(false));
  }
  function updateBell() {
    const b = $('tray-bell'); if (!b) return;
    b.innerHTML = mdl2(NOTIFS.length ? 'ringer-solid' : 'ringer', 16, '#fff');
    b.classList.toggle('has', NOTIFS.length > 0);
  }

  /* 通知气泡 */
  let toastId = 0;
  function toast(title, body, icon, opts) {
    opts = opts || {};
    const n = { id: ++toastId, title, body, icon, time: Date.now() };
    NOTIFS.push(n);
    if (NOTIFS.length > 24) NOTIFS.shift();
    updateBell();
    if (acOpen) renderAC();
    const host = $('toasts');
    const el = h('<div class="toast"><span class="ii">' + iconOf(icon || 'info') + '</span>' +
      '<div style="flex:1;min-width:0"><div class="tt">' + esc(title) + '</div><div class="tb">' + esc(body) + '</div></div>' +
      '<span class="tx">' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + '</span></div>');
    host.appendChild(el);
    const kill = () => { if (!el.parentNode) return; el.classList.add('out'); setTimeout(() => el.remove(), 240); NOTIFS.splice(NOTIFS.findIndex(x => x.id === n.id), 1); updateBell(); };
    el.addEventListener('click', () => { if (opts.onClick) opts.onClick(); kill(); });
    setTimeout(kill, opts.duration || 6400);
  }

  /* ==========================================================
     8. 托盘浮出面板
     ========================================================== */
  const TRAYH = 40;
  function flyout(name, html, w, right) {
    let el = document.getElementById('fly-' + name);
    if (!el) { el = h('<div class="tray-fly" id="fly-' + name + '" data-fly="' + name + '"></div>'); $('flyout-host').appendChild(el); }
    el.innerHTML = html;
    el.style.width = w + 'px';
    el.style.right = (right != null ? right : 8) + 'px';
    el.style.left = 'auto';
    return el;
  }
  const flyBuilders = {
    netfly: buildNetFly, volfly: buildVolFly, calfly: buildCalFly,
    batfly: buildBatFly, hiddenfly: buildHiddenFly
  };
  let openFly = null;
  function toggleFlyout(name) {
    if (openFly === name) { closeFlyouts(); return; }
    closeFlyouts();
    const el = flyBuilders[name]();
    el.style.display = 'block';
    openFly = name;
  }

  function buildNetFly() {
    const el = flyout('netfly',
      '<div class="fly-title">网络</div>' +
      '<div class="wifi-row" data-act="wifitoggle"><span class="wr-ic">' + mdl2('globe', 18, '#fff') + '</span>Wi-Fi<span class="spacer" style="flex:1"></span>' +
      '<span class="chk on" id="wifi-chk" style="border-color:#0078d7"></span></div>' +
      '<div class="wifi-row" data-act="airplane"><span class="wr-ic">' + mdl2('airplane', 18, '#fff') + '</span>飞行模式<span class="spacer" style="flex:1"></span><span class="chk" id="air-chk"></span></div>' +
      '<div class="sep" style="background:rgba(255,255,255,.12);margin:6px 0"></div>' +
      ['HomeWiFi-5G（已连接）', 'Guest-Network', 'TP-LINK_8F2C', 'CMCC-Free'].map((n, i) =>
        '<div class="wifi-row" style="padding-left:12px">' + mdl2(i === 0 ? 'check-mark' : (i ? 'wifi-ethernet' : 'globe'), 16, '#fff') + '<span>' + n + '</span>' +
        (i > 0 ? '<span class="wr-free">' + ['', '开放', '需登录', '开放'][i] + '</span>' : '<span class="spacer" style="flex:1"></span><span class="wr-free">已连接</span>') + '</div>').join('') +
      '<div class="wifi-row" data-act="netsettings" style="color:#9fd0f0">网络和 Internet 设置</div>', 320, 8);
    on(el, 'click', '[data-act="wifitoggle"]', () => { q('#wifi-chk', el).classList.toggle('on'); });
    on(el, 'click', '[data-act="airplane"]', () => { q('#air-chk', el).classList.toggle('on'); toast('飞行模式', '飞行模式已切换。', 'airplane'); });
    on(el, 'click', '[data-act="netsettings"]', () => { closeFlyouts(); launch('settings'); });
    return el;
  }

  const state = { volume: 62 };
  function buildVolFly() {
    const el = flyout('volfly',
      '<div class="fly-title">扬声器（Realtek HD Audio）</div>' +
      '<div class="vol-glyph">' + mdl2('volume-2', 30, '#fff') + '</div>' +
      '<div class="slider" id="vol-slider"><div class="fill" style="width:' + state.volume + '%"></div><div class="knob" style="left:' + state.volume + '%"></div></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:11.5px;opacity:.85"><span>0</span><span id="vol-val">' + state.volume + '</span><span>100</span></div>' +
      '<div class="wifi-row" data-act="mute" style="margin-top:8px">' + mdl2('volume-disabled', 18, '#fff') + '<span>静音</span></div>' +
      '<div class="wifi-row" data-act="volsettings" style="color:#9fd0f0">声音设置</div>', 300, 8);
    setupSlider(el, 'vol-slider', v => { state.volume = v; q('#vol-val', el).textContent = v; $('tray-vol').innerHTML = mdl2(v === 0 ? 'volume-0' : v < 34 ? 'volume-1' : v < 67 ? 'volume-2' : 'volume-3', 17, '#fff'); });
    on(el, 'click', '[data-act="mute"]', () => { state.volume = state.volume ? 0 : 62; toggleFlyout('volfly'); toggleFlyout('volfly'); });
    on(el, 'click', '[data-act="volsettings"]', () => { closeFlyouts(); launch('settings'); });
    return el;
  }
  function setupSlider(root, id, onChange) {
    const s = q('#' + id, root);
    const set = clientX => {
      const r = s.getBoundingClientRect();
      const v = Math.max(0, Math.min(100, Math.round((clientX - r.left) / r.width * 100)));
      q('.fill', s).style.width = v + '%';
      q('.knob', s).style.left = v + '%';
      onChange(v);
    };
    const down = e => { set(e.clientX); const mv = ev => set(ev.clientX); const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); }; document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); };
    s.addEventListener('mousedown', down);
  }

  function buildBatFly() {
    const el = flyout('batfly',
      '<div class="fly-title">电源</div>' +
      '<div class="vol-glyph">' + SVG.battery() + '</div>' +
      '<div style="text-align:center;font-size:13px;margin-bottom:10px">剩余 82%（约 4 小时 12 分钟）</div>' +
      '<div class="wifi-row"><span class="wr-ic">' + mdl2('power-button', 18, '#fff') + '</span>电源模式：平衡</div>' +
      '<div class="wifi-row" data-act="powsettings" style="color:#9fd0f0">电源和睡眠设置</div>', 300, 8);
    on(el, 'click', '[data-act="powsettings"]', () => { closeFlyouts(); launch('settings'); });
    return el;
  }

  function buildHiddenFly() {
    const items = [['defender', 'Windows 安全中心'], ['onedrive', 'OneDrive'], ['teams', 'Teams'], ['skype', 'Skype'], ['store', 'Microsoft Store'], ['yourphone', '你的手机']];
    const el = flyout('hiddenfly', items.map(it =>
      '<div class="wifi-row" data-app="' + it[0] + '" style="gap:12px"><span class="wr-ic">' + iconOf(it[0]) + '</span><span>' + it[1] + '</span></div>').join(''), 220, 8);
    on(el, 'click', '[data-app]', (e, t) => { closeFlyouts(); launch(t.dataset.app); });
    return el;
  }

  function buildCalFly() {
    const d = new Date();
    const y = d.getFullYear(), m = d.getMonth(), today = d.getDate();
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const wd = '日一二三四五六'[d.getDay()];
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<div class="cal-d other">' + (prevDays - first + i + 1) + '</div>';
    for (let i = 1; i <= days; i++) cells += '<div class="cal-d' + (i === today ? ' today' : '') + '">' + i + '</div>';
    const tail = (7 - ((first + days) % 7)) % 7;
    for (let i = 1; i <= tail; i++) cells += '<div class="cal-d other">' + i + '</div>';
    const el = flyout('calfly',
      '<div class="cal-big"><div class="t">' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0') + '</div>' +
      '<div class="d">' + y + '年' + (m + 1) + '月' + today + '日 星期' + wd + '</div></div>' +
      '<div class="cal-head"><span class="m">' + y + '年 ' + (m + 1) + '月</span><span class="cal-nav">' +
      mdl2('chevron-up', 13, '#fff') + mdl2('chevron-down', 13, '#fff') + '</span></div>' +
      '<div class="cal-grid"><div class="cal-wd">日</div><div class="cal-wd">一</div><div class="cal-wd">二</div><div class="cal-wd">三</div><div class="cal-wd">四</div><div class="cal-wd">五</div><div class="cal-wd">六</div>' + cells + '</div>' +
      '<div class="wifi-row" data-act="calevent" style="margin-top:10px;color:#9fd0f0;border-top:1px solid rgba(255,255,255,.12)">' + mdl2('calendar', 16, '#fff') + '查看日程（今天 2 个事件）</div>', 344, 8);
    on(el, 'click', '[data-act="calevent"]', () => { closeFlyouts(); launch('calendar'); });
    return el;
  }

  /* ==========================================================
     9. 任务视图
     ========================================================== */
  let tvOpen = false;
  function toggleTaskView(force) {
    const open = force == null ? !tvOpen : force;
    const tv = $('taskview');
    if (open) { closeFlyouts(); renderTV(); tv.classList.add('on'); }
    else tv.classList.remove('on');
    tvOpen = open;
  }
  function renderTV() {
    const tv = $('taskview');
    const wins = WM.all().filter(w => !w.closing);
    const cards = wins.map(w => {
      const W = w.el.offsetWidth || 900, H = w.el.offsetHeight || 600;
      const s = Math.min(300 / W, 178 / H);
      const clone = w.el.cloneNode(true);
      clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      return '<div class="tv-card" data-app="' + w.appId + '"><div class="tv-thumb"><div class="tv-inner" style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + s + ')">' + clone.innerHTML + '</div></div>' +
        '<div class="tv-label"><span>' + iconOf(w.appId) + '</span><span>' + esc(w.title || nameOf(w.appId)) + '</span></div></div>';
    }).join('');
    tv.innerHTML = '<div class="tv-wrap">' + cards +
      (wins.length ? '' : '<div style="color:#fff;opacity:.7;font-size:12.5px;padding:20px">暂无打开的窗口</div>') +
      '<div class="tv-card"><div class="tv-bg" data-new="1"></div><div class="tv-label"><span>' + mdl2('add', 15, '#fff') + '</span><span>新建桌面</span></div></div>' +
      '</div><div class="tv-foot">桌面 1</div>';
  }

  /* ==========================================================
     10. 右键菜单
     ========================================================== */
  const ctx = () => $('ctxmenu');
  let ctxDocHandler = null;
  function menu(x, y, items) {
    const m = ctx();
    m.innerHTML = items.map((it, i) => {
      if (it.sep) return '<div class="ctx-sep"></div>';
      const dis = it.dis ? ' dis' : '';
      return '<div class="ctx-row' + dis + '" data-i="' + i + '">' +
        '<span class="ci">' + (it.icon ? mdl2(it.icon, 16) : '') + '</span>' +
        '<span>' + esc(it.label) + '</span>' +
        (it.sub && it.sub.length ? '<span class="sub-arrow">' + mdl2('chevron-right', 10) + '</span>' : '') + '</div>';
    }).join('');
    m.style.display = 'block';
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.min(x, window.innerWidth - w - 4) + 'px';
    m.style.top = Math.min(y, window.innerHeight - h - 4) + 'px';
    m._items = items;

    qa('.ctx-row', m).forEach(row => {
      const it = items[+row.dataset.i];
      row.addEventListener('mouseenter', () => {
        qa('.ctx-sub').forEach(s => s.remove());
        if (it.sub && it.sub.length && !it.dis) showSub(row, it.sub);
      });
      row.addEventListener('click', e => {
        if (it.dis) return;
        if (it.sub) return;
        e.stopPropagation(); closeCtx();
        if (it.act) it.act();
      });
    });
    if (ctxDocHandler) document.removeEventListener('mousedown', ctxDocHandler, true);
    ctxDocHandler = e => { if (!m.contains(e.target)) closeCtx(); };
    setTimeout(() => document.addEventListener('mousedown', ctxDocHandler, true), 0);
  }
  function showSub(row, sub) {
    const r = row.getBoundingClientRect();
    const s = h('<div class="ctx-sub">' + sub.map(x => x === '-' ? '<div class="ctx-sep"></div>' :
      '<div class="ctx-row" data-l="' + esc(x[0]) + '"><span class="ci">' + mdl2(x[1], 16) + '</span><span>' + esc(x[0]) + '</span></div>').join('') + '</div>');
    document.body.appendChild(s);
    const mh = s.offsetHeight, mw = s.offsetWidth;
    s.style.left = Math.min(r.right + 2, window.innerWidth - mw - 4) + 'px';
    s.style.top = Math.min(r.top, window.innerHeight - mh - 4) + 'px';
    on(s, 'click', '.ctx-row', (e, el) => { closeCtx(); toast('资源管理器', '“' + el.dataset.l + '”为界面演示操作。', 'folder'); });
  }
  function closeCtx() { const m = ctx(); m.style.display = 'none'; qa('.ctx-sub').forEach(s => s.remove()); }

  function windowMenu(rec, x, y) {
    menu(x, y, [
      { label: '还原', icon: 'chrome-restore', dis: !rec.max, act: () => WM.toggleMax(rec.el) },
      { label: '最大化', icon: 'chrome-full-screen', dis: rec.max, act: () => WM.toggleMax(rec.el) },
      { label: '最小化', icon: 'chrome-minimize', act: () => WM.minimize(rec.el) },
      { sep: true },
      { label: '移动', icon: 'move' },
      { label: '大小', icon: 'scroll-up-down', dis: true },
      { sep: true },
      { label: '关闭', icon: 'chrome-close', act: () => WM.close(rec.el) }
    ]);
  }
  function fileMenu(f, cur, x, y, done) {
    menu(x, y, [
      { label: '打开', icon: 'open-file', act: () => { if (f.type === 'folder') { launch('explorer', { node: f }); } else openFile(f); }, bold: true },
      { label: '打开方式', icon: 'open-in-new-window', dis: true },
      { sep: true },
      { label: '固定到“快速访问”', icon: 'pin', act: () => toast('快速访问', '已固定“' + f.name + '”。', 'pin') },
      { sep: true },
      { label: '剪切', icon: 'cut', act: () => toast('剪贴板', '已剪切“' + f.name + '”。', 'cut') },
      { label: '复制', icon: 'copy', act: () => toast('剪贴板', '已复制“' + f.name + '”。', 'copy') },
      { label: '复制路径', icon: 'movers', act: () => toast('剪贴板', '路径已复制。', 'movers') },
      { sep: true },
      { label: '重命名', icon: 'edit', act: () => { const n = prompt('重命名', f.name); if (n) { f.name = n; if (window.VFS) VFS.touch(); done && done(); } } },
      { label: '删除', icon: 'delete', act: () => { cur.children.splice(cur.children.indexOf(f), 1); if (window.VFS) VFS.touch(); done && done(); } },
      { sep: true },
      { label: '属性', icon: 'info', act: () => dialog('属性 - ' + f.name, '类型：' + fileTypeName(f) + '\n大小：' + (f.size || '—') + '\n位置：' + (cur.name || '') + '\n修改日期：' + (f.date || '2026/10/17 09:12')) }
    ]);
  }

  /* ==========================================================
     11. 消息对话框
     ========================================================== */
  function dialog(title, text, opts) {
    opts = opts || {};
    const dim = h('<div class="modal-dim"><div class="modal">' +
      '<div class="mh"><span class="mi">' + mdl2(opts.icon || 'info', 32, opts.iconColor || '#0078d7') + '</span><span class="mt">' + esc(title) + '</span></div>' +
      '<div class="mb">' + esc(text).replace(/\n/g, '<br>') + '</div>' +
      '<div class="mf">' + (opts.buttons || [{ label: '确定' }]).map((b, i) =>
        '<button class="btn' + (i === 0 ? ' acc' : '') + '" data-b="' + i + '">' + b.label + '</button>').join('') + '</div></div></div>');
    $('screen').appendChild(dim);
    on(dim, 'click', '.btn', (e, el) => {
      const b = (opts.buttons || [{ label: '确定' }])[+el.dataset.b];
      dim.remove(); if (b && b.act) b.act();
    });
    dim.addEventListener('mousedown', e => { if (e.target === dim) { if (opts.dismissable) dim.remove(); } });
    dim.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { const b = (opts.buttons || [{}])[0]; dim.remove(); if (b.act) b.act(); } });
    const btn = q('.btn', dim); if (btn) btn.focus();
    return dim;
  }


  /* =====
     12. 浮层统一关闭
     ========================================================== */
  function closeFlyouts(except) {
    if (except !== 'start') { startOpen = false; $('startmenu').style.display = 'none'; const s = q('.tb-start'); if (s) s.classList.remove('on'); }
    if (except !== 'search') { searchOpen = false; if ($('start-search')) $('start-search').style.display = 'none'; const sb = q('.tb-search'); if (sb) sb.style.background = ''; }
    if (except !== 'ac') { acOpen = false; $('actioncenter').style.display = 'none'; }
    if (except !== 'tv') { tvOpen = false; $('taskview').classList.remove('on'); }
    if (except !== 'fly') { openFly = null; qa('#flyout-host > *').forEach(f => f.style.display = 'none'); }
    closeCtx();
  }
  function closeAll() { closeFlyouts(); WM.all().forEach(w => WM.close(w.el)); }

  /* ==========================================================
     12.1 重置此电脑
     ========================================================== */
  function resetSystem() {
    dialog('重置此电脑', '这将删除本机保存的账户、应用、个性化设置与支持状态，并重新启动到首次设置界面。\n\n重置完成后可以重新完成支持。', {
      icon: 'warning', iconColor: '#c42b1c',
      buttons: [{ label: '重置', act: runReset }, { label: '取消' }]
    });
  }
  function runReset() {
    closeAll();
    if (window.OS && OS.DEF) { try { OS.patch(OS.DEF); } catch (e) {} }
    if (window.Activation) Activation.reset();
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf('win10_') === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    ['desktop', 'taskbar', 'login', 'lock', 'oobe'].forEach(hide);
    const toastHost = $('toasts'); if (toastHost) toastHost.innerHTML = '';
    const veil = h('<div class="reset-veil"><div class="rv-spin"></div><div class="rv-t">正在重置此电脑</div><div class="rv-p">0%</div></div>');
    $('screen').appendChild(veil);
    const pctEl = q('.rv-p', veil);
    let p = 0;
    const iv = setInterval(function () {
      p = Math.min(100, p + 6 + Math.round(Math.random() * 9));
      if (pctEl) pctEl.textContent = p + '%';
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(function () { veil.remove(); show('boot'); bootSequence(); }, 900);
      }
    }, 240);
  }

  /* 全局事件 */
  document.addEventListener('mousedown', e => {
    /* 点击任意位置（含任务栏预览图本身）都关闭任务栏悬停预览 */
    if (thumbEl) hideThumb();
    if (e.target.closest('#startmenu,#start-search,#actioncenter,#taskbar,#flyout-host,#ctxmenu,#taskview,#login,#lock,.modal')) return;
    if (startOpen || searchOpen || acOpen || tvOpen || openFly) closeFlyouts();
    const di = e.target.closest('#desktop-icons');
    if (!di) qa('.d-icon').forEach(x => x.classList.remove('sel'));
  });
  document.addEventListener('contextmenu', e => {
    if (e.target.closest('#desktop') && !e.target.closest('.window') && !e.target.closest('.d-icon')) {
      e.preventDefault(); desktopMenu(e.clientX, e.clientY);
    }
  });
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape') { if (thumbEl) hideThumb(); if (ctx().style.display === 'block') return closeCtx(); closeFlyouts(); }
    /* 锁屏：任意按键解锁（与 Windows 10 行为一致） */
    if (afterUnlock && !$('lock').classList.contains('hide')) {
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].indexOf(e.key) < 0) {
        const f = afterUnlock; afterUnlock = null; f(); return;
      }
    }
    if (e.altKey && e.key === 'F4') { const f = WM.focused(); if (f) { e.preventDefault(); WM.close(f); } }
    if (e.key === 'F5' && tag !== 'textarea' && tag !== 'input') e.preventDefault();
  });

  /* ==========================================================
     13. 启动
     ========================================================== */
  let inited = false;
  /* 窄屏：UWP 侧栏改为抽屉。点汉堡展开，点条目或内容区收起 */
  function bindCompactNav() {
    document.addEventListener('click', function (e) {
      const ham = e.target.closest('.uwp-ham');
      if (ham && window.innerWidth <= 720) {
        const uwp = ham.closest('.uwp');
        if (uwp) { uwp.classList.toggle('nav-open'); return; }
      }
      const item = e.target.closest('.nav-item');
      if (item) { const uwp = item.closest('.uwp'); if (uwp) uwp.classList.remove('nav-open'); }
    }, true);
    document.addEventListener('pointerdown', function (e) {
      const uwp = e.target.closest('.uwp.nav-open');
      if (!uwp) return;
      if (e.target.closest('.uwp-nav') || e.target.closest('.uwp-ham')) return;
      uwp.classList.remove('nav-open');
    }, true);
    window.addEventListener('resize', function () {
      if (window.innerWidth > 720) qa('.uwp.nav-open').forEach(function (u) { u.classList.remove('nav-open'); });
    });
  }

  function init() {
    if (inited) return; inited = true;
    buildTaskbar();
    bootSequence();
    bindCompactNav();
    /* 启动时从云存储（不可用时回退本机）还原文件树 */
    if (window.VFS && VFS.boot) VFS.boot();
    $('lock').addEventListener('click', () => { if (afterUnlock) { const f = afterUnlock; afterUnlock = null; f(); } });
    $('lock').addEventListener('contextmenu', e => e.preventDefault());
    const go = () => { if (!$('login').classList.contains('hide')) toDesktop(); };
    $('login-go').addEventListener('click', go);
    $('login-pw').addEventListener('keydown', e => { if (e.key === 'Enter') go(); e.stopPropagation(); });
    $('login-ease').addEventListener('click', () => toast('轻松访问', '轻松访问中心。（演示）', 'help'));
    $('login-power').addEventListener('click', () => powerMenu($('login-power')));
    $('login').addEventListener('contextmenu', e => e.preventDefault());
    if ($('oobe-next')) $('oobe-next').addEventListener('click', oobeNext);
    if ($('oobe-back')) $('oobe-back').addEventListener('click', oobeBack);
    if ($('oobe-bili')) $('oobe-bili').addEventListener('click', biliLogin);
    bindOobeRows();
    if ($('oobe-skip-net')) $('oobe-skip-net').addEventListener('click', oobeNext);
    if ($('oobe-cortana-later')) $('oobe-cortana-later').addEventListener('click', oobeNext);
    if ($('oobe-act-run')) $('oobe-act-run').addEventListener('click', oobeActivate);
    if ($('oobe-act-skip')) $('oobe-act-skip').addEventListener('click', oobeActSkip);
    if ($('oobe-act-open')) $('oobe-act-open').addEventListener('click', () => { if (window.Activation) Activation.openUp(); });
    if (window.Activation) {
      Activation.applyUI();
      /* 作者本人检测是异步的：命中后若正处于激活步骤，立即刷新 OOBE 状态 */
      Activation.onChange(() => { if (!$('oobe').classList.contains('hide') && oobeStep === OOBE_ACT) renderActStep(); });
    }
    updateBell();
    /* 桌面壁纸：优先恢复用户导入 / 已保存的壁纸，否则用默认 */
    if (window.applyWallpaperCss) {
      const isCustom = window.isCustomWallpaper ? window.isCustomWallpaper() : false;
      if (isCustom) window.applyWallpaperCss('custom');
      else {
        /* OS 可能尚未 load；直接从 VFS 读取已持久化的壁纸值 */
        let saved = '';
        try { const d = window.loadAppData ? loadAppData('os', null) : null; if (d && d.wallpaper) saved = d.wallpaper; } catch (e) {}
        if (saved && saved !== 'custom') window.applyWallpaperCss(saved);
        else $('wallpaper').style.backgroundImage = 'url("assets/win10-hero.jpg")';
      }
    } else {
      $('wallpaper').style.backgroundImage = 'url("assets/win10-hero.jpg")';
    }
  }

  return { init, launch, toast, dialog, menu, windowMenu, fileMenu, refreshDesktop,
           taskbarButtonCenter, closeFlyouts, toggleStart, toggleSearch,
           toggleActionCenter, toggleTaskView, CAT, resetSystem };
})();
window.Shell = Shell;

document.addEventListener('DOMContentLoaded', () => Shell.init());
if (document.readyState !== 'loading') Shell.init();
