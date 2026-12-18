/* ===========================================================
   Win10 · 设置：框架（首页 + 左侧导航 + 页面）与"个性化"页面
   页面注册：NS.settingsPages[id] = { group, title, icon, render(box, S) }；S 提供 row/toggle/select/slider 构造器
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;
  NS.settingsPages = NS.settingsPages || {};
  const GROUPS = [['system', '系统', 'display', '显示、声音、通知、电源'], ['devices', '设备', 'devices', '蓝牙、打印机、鼠标'], ['network', '网络和 Internet', 'globe', 'WLAN、飞行模式、热点'],
    ['personal', '个性化', 'personalize', '背景、锁屏、颜色'], ['apps', '应用', 'apps', '卸载、默认应用、可选功能'], ['accounts', '帐户', 'user', '你的帐户、登录选项'], ['time', '时间和语言', 'timelang', '语音、区域、日期'], ['update', '更新和安全', 'update', 'Windows 更新、恢复']];
  const PAGE_OF = { about: 'about', display: 'display', background: 'background', accounts: 'accounts', netstatus: 'netstatus', taskbar: 'taskbar', datetime: 'datetime', devices: 'devices', apps: 'apps', sound: 'sound', language: 'language', update: 'update', colors: 'colors', lockscreen: 'lock', start: 'start', notifications: 'notify' };

  NS.defineApp({
    id: 'settings', name: '设置', icon: 'settings', chrome: 'uwp', keywords: 'settings 设置 个性化 显示 about', w: 1000, h: 640, minW: 640, minH: 420, single: true, title: '设置',
    reuse: (win, a) => win.api && win.api.go && win.api.go(a.page),
    render(body, api) {
      const { sys } = api;
      let cur = null;
      body.innerHTML = '<div class="st10"><div class="st-nav"></div><div class="st-pg"></div></div>';
      const nav = body.querySelector('.st-nav'), pg = body.querySelector('.st-pg');
      const S = {
        sys, esc,
        head: t => '<h1>' + esc(t) + '</h1>',
        sec: t => '<h2>' + esc(t) + '</h2>',
        row: (name, desc, ctl, id) => '<div class="sr"' + (id ? ' data-id="' + id + '"' : '') + '><div class="sr-t"><div>' + esc(name) + '</div>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</div><div class="sr-c">' + (ctl || '') + '</div></div>',
        toggle: (key, on) => '<label class="swt"><input type="checkbox" data-k="' + key + '"' + (on ? ' checked' : '') + '><i></i><span>' + (on ? '开' : '关') + '</span></label>',
        select: (key, opts, val) => '<select class="w10-select" data-k="' + key + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>',
        slider: (key, min, max, val) => '<input type="range" class="sl" data-k="' + key + '" min="' + min + '" max="' + max + '" value="' + val + '"><b class="slv">' + val + '</b>'
      };
      /* 通用事件：data-k 直接写入配置 */
      pg.addEventListener('change', e => {
        const t = e.target, k = t.dataset && t.dataset.k; if (!k) return;
        let v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
        if (t.tagName === 'SELECT' && /^\d+$/.test(v)) v = +v;
        if (t.type === 'checkbox') t.nextElementSibling.nextElementSibling.textContent = v ? '开' : '关';
        if (k.indexOf('.') > 0) { const [a, b] = k.split('.'); sys.set({ [a]: Object.assign({}, sys.cfg()[a], { [b]: v }) }); } else sys.set({ [k]: v }, t.type === 'range' ? { live: true } : undefined);   // 滑块松手由 theme.js 统一提交
        if (S.after) S.after(k, v);
      });
      pg.addEventListener('input', e => { const t = e.target; if (t.type === 'range') { t.nextElementSibling.textContent = t.value; if (t.dataset.k) sys.set({ [t.dataset.k]: +t.value }, { live: true }); } });
      function go(id) {
        id = PAGE_OF[id] || id; const P = NS.settingsPages[id];
        S.after = null;
        if (!P) { cur = null; home(); return; }
        cur = id; draw(P);
      }
      function draw(P) {
        const g = GROUPS.find(x => x[0] === P.group);
        nav.innerHTML = '<div class="sn-h" data-h>' + NS.g('home', 16) + '<span>主页</span></div><div class="sn-g">' + esc(g ? g[1] : '') + '</div>' +
          Object.keys(NS.settingsPages).filter(k => NS.settingsPages[k].group === P.group).map(k => '<div class="sn-i' + (k === cur ? ' on' : '') + '" data-p="' + k + '">' + NS.g(NS.settingsPages[k].icon || 'gear', 16) + '<span>' + esc(NS.settingsPages[k].title) + '</span></div>').join('');
        nav.style.display = '';
        pg.innerHTML = '<div class="sp-in">' + S.head(P.title) + '</div>';
        const box = pg.firstChild; box.insertAdjacentHTML('beforeend', '<div class="sp-body"></div>');
        P.render(box.querySelector('.sp-body'), S, () => draw(P));
        pg.scrollTop = 0;
      }
      function home() {
        nav.style.display = 'none';
        pg.innerHTML = '<div class="sh"><div class="sh-s"><input placeholder="查找设置"></div><div class="sh-g">' + GROUPS.map(g => '<div class="sh-c" data-g="' + g[0] + '">' + NS.g(g[2], 34) + '<div><b>' + g[1] + '</b><small>' + g[3] + '</small></div></div>').join('') + '</div></div>';
        pg.querySelector('.sh-s input').addEventListener('input', e => {
          const v = e.target.value.trim().toLowerCase(), box = pg.querySelector('.sh-g');
          if (!v) { home(); return; }
          box.innerHTML = Object.keys(NS.settingsPages).filter(k => (NS.settingsPages[k].title + k).toLowerCase().indexOf(v) >= 0).map(k => '<div class="sh-c" data-p="' + k + '">' + NS.g(NS.settingsPages[k].icon || 'gear', 28) + '<div><b>' + esc(NS.settingsPages[k].title) + '</b></div></div>').join('') || '<div class="sh-n">找不到相关设置</div>';
          box.classList.add('res');
        });
      }
      body.addEventListener('click', e => {
        const p = e.target.closest('[data-p]'), g = e.target.closest('[data-g]'), h = e.target.closest('[data-h]');
        if (p) go(p.dataset.p); else if (h) { cur = null; home(); } else if (g) { const first = Object.keys(NS.settingsPages).find(k => NS.settingsPages[k].group === g.dataset.g); first ? go(first) : home(); }
      });
      api.go = go;
      api.on('theme', () => { if (cur && NS.settingsPages[cur].live) draw(NS.settingsPages[cur]); });
      if (api.args.page) go(api.args.page); else home();
    }
  });

  /* ---------- 个性化 ---------- */
  const P = NS.settingsPages;
  P.background = { group: 'personal', title: '背景', icon: 'pic', render(box, S) {
    const sys = S.sys, c = sys.cfg(), W = NS.walls.list;
    box.innerHTML = '<div class="pv"><div class="pv-s" style="background-image:' + (sys.wallEl.style.backgroundImage || 'none') + '"><div class="pv-t"></div></div></div>' +
      S.row('背景', '', S.select('wallType', [['pic', '图片'], ['color', '纯色'], ['slide', '幻灯片放映']], c.wallType)) +
      '<h2>选择图片</h2><div class="wl">' + W.map(w => '<div class="wi' + (c.wall === w.id ? ' on' : '') + '" data-w="' + w.id + '" data-tip="' + esc(w.name) + '"></div>').join('') + '</div>' +
      S.row('选择契合度', '', S.select('wallFit', [['fill', '填充'], ['fit', '适应'], ['stretch', '拉伸'], ['tile', '平铺'], ['center', '居中']], c.wallFit)) +
      S.row('纯色背景', '', '<input type="color" data-k="wallColor" value="' + c.wallColor + '">') +
      S.row('浏览图片文件', '从“图片”文件夹选择一张图片作为背景', '<button class="w10-btn" data-br>浏览</button>');
    W.forEach((w, i) => NS.walls.url(w.id, 160, 100).then(u => { const el = box.querySelector('[data-w="' + w.id + '"]'); if (el) el.style.backgroundImage = 'url("' + u + '")'; }));
    box.addEventListener('click', async e => {
      const w = e.target.closest('[data-w]');
      if (w) { sys.set({ wallType: c.wallType === 'color' ? 'pic' : c.wallType, wall: w.dataset.w, wallPath: null }); box.querySelectorAll('.wi').forEach(x => x.classList.toggle('on', x === w)); box.querySelector('.pv-s').style.backgroundImage = sys.wallEl.style.backgroundImage; setTimeout(() => { box.querySelector('.pv-s').style.backgroundImage = sys.wallEl.style.backgroundImage; }, 300); }
      if (e.target.closest('[data-br]')) { const p = await sys.ui.fileDialog({ title: '打开', dir: sys.F.P.pics, filters: [{ name: '图片文件', ext: ['png', 'jpg', 'jpeg', 'bmp', 'gif', 'svg', 'webp'] }] }); if (p) { sys.set({ wallType: 'pic', wallPath: p }); setTimeout(() => { box.querySelector('.pv-s').style.backgroundImage = sys.wallEl.style.backgroundImage; }, 300); } }
    });
    S.after = (k) => { if (k === 'wallColor') sys.set({ wallType: 'color' }); setTimeout(() => { const p = box.querySelector('.pv-s'); if (p) p.style.backgroundImage = sys.wallEl.style.backgroundImage; }, 300); };
  } };
  P.colors = { group: 'personal', title: '颜色', icon: 'personalize', render(box, S) {
    const sys = S.sys, c = sys.cfg();
    box.innerHTML = S.row('选择颜色', '', S.select('mode', [['light', '浅色'], ['dark', '深色'], ['custom', '自定义']], c.mode)) +
      (c.mode === 'custom' ? S.row('选择默认 Windows 模式', '', S.select('winDark', [['true', '深色'], ['false', '浅色']], String(c.winDark))) + S.row('选择默认应用模式', '', S.select('appDark', [['true', '深色'], ['false', '浅色']], String(c.appDark))) : '') +
      S.row('透明效果', '', S.toggle('transparency', c.transparency)) + S.row('自动从我的背景中选取一种主题色', '', S.toggle('autoAccent', c.autoAccent)) +
      '<h2>Windows 颜色</h2><div class="ac">' + NS.ACCENTS.map(a => '<i class="' + (a.toLowerCase() === c.accent.toLowerCase() ? 'on' : '') + '" style="background:' + a + '" data-a="' + a + '"></i>').join('') + '</div>' +
      S.row('自定义颜色', '', '<input type="color" data-k="accent" value="' + c.accent + '">') +
      '<h2>在以下区域显示主题色</h2>' + S.row('“开始”菜单、任务栏和操作中心', '', S.toggle('accentShell', c.accentShell)) + S.row('标题栏和窗口边框', '', S.toggle('accentTitle', c.accentTitle));
    box.querySelectorAll('select[data-k]').forEach(s => { if (s.dataset.k === 'winDark' || s.dataset.k === 'appDark') s.addEventListener('change', e => { e.stopPropagation(); sys.set({ [s.dataset.k]: s.value === 'true' }); }, true); });
    box.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) { sys.set({ accent: a.dataset.a, autoAccent: false }); box.querySelectorAll('.ac i').forEach(x => x.classList.toggle('on', x === a)); } });
    S.after = k => { if (k === 'mode') P.colors.render(box, S); };
  } };
  P.lock = { group: 'personal', title: '锁屏界面', icon: 'lock', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('背景', '', S.select('lockWall', NS.walls.list.map(w => [w.id, w.name]), c.lockWall)) + S.row('在登录屏幕上显示锁屏界面背景图片', '', S.toggle('lockOnLogin', c.lockOnLogin)) + S.row('在锁屏界面上显示通知', '', S.toggle('notifyLock', c.notifyLock)) +
      S.row('锁定屏幕', '立即锁定', '<button class="w10-btn" data-lock>锁定</button>');
    box.querySelector('[data-lock]').onclick = () => S.sys.session.lock();
  } };
  P.start = { group: 'personal', title: '开始', icon: 'apps', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('显示应用列表', '', S.toggle('startList', c.startList)) + S.row('显示最常用的应用', '', S.toggle('startMostUsed', c.startMostUsed)) + S.row('使用全屏“开始”屏幕', '', S.toggle('startFull', c.startFull));
  } };
  P.taskbar = { group: 'personal', title: '任务栏', icon: 'dock', render(box, S) {
    const c = S.sys.cfg();
    box.innerHTML = S.row('在桌面模式下自动隐藏任务栏', '', S.toggle('tbAutohide', c.tbAutohide)) + S.row('使用小任务栏按钮', '', S.toggle('tbSmall', c.tbSmall)) + S.row('将鼠标移动到任务栏末端的“显示桌面”按钮时，使用“速览”预览桌面', '', S.toggle('tbPeek', c.tbPeek)) +
      S.row('显示“任务视图”按钮', '', S.toggle('tbTaskview', c.tbTaskview)) + S.row('搜索', '', S.select('tbSearch', [['box', '显示搜索框'], ['icon', '显示搜索图标'], ['hidden', '隐藏']], c.tbSearch)) +
      S.row('合并任务栏按钮', '', S.select('tbCombine', [['always', '始终合并按钮'], ['full', '任务栏已满时'], ['never', '从不']], c.tbCombine)) +
      '<h2>通知区域</h2>' + [['clock', '时钟'], ['volume', '音量'], ['network', '网络'], ['power', '电源'], ['ime', '输入指示'], ['action', '操作中心']].map(t => S.row(t[1], '', S.toggle('tray.' + t[0], c.tray[t[0]] !== false))).join('');
  } };
})();
