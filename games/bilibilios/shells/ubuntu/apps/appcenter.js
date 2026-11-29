/* OSSim · Ubuntu —— 应用中心（App Center）
   可安装应用全部来自共享目录 OSSim.storeApps；安装后进入应用网格、可固定到程序坞，卸载真实生效。
   系统自带的 GNOME 应用也可浏览，但只能打开、不能卸载。 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const BUILTIN = {
    firefox: ['Mozilla', '网络', 4.6, '快速、注重隐私的网页浏览器'], files: ['GNOME', '工具', 4.3, '访问和整理文件'], terminal: ['GNOME', '开发', 4.5, '使用命令行'],
    'text-editor': ['GNOME', '效率', 4.4, '编辑文本文件'], calculator: ['GNOME', '工具', 4.6, '执行算术与科学计算'], 'system-monitor': ['GNOME', '工具', 4.3, '查看当前进程并监视系统状态'],
    'image-viewer': ['GNOME', '创意', 4.4, '查看图像'], mines: ['GNOME', '游戏', 4.5, '清除隐藏的地雷'], clocks: ['GNOME', '工具', 4.4, '世界时钟、闹钟、秒表和计时器'],
    calendar: ['GNOME', '效率', 4.3, '管理日程与事件'], rhythmbox: ['GNOME', '音乐', 4.2, '播放并整理音乐'], videos: ['GNOME', '音乐', 4.1, '播放影片'], boxes: ['GNOME', '开发', 4.4, '管理与运行虚拟机']
  };
  const CAT_ICON = { 游戏: 'applications-games', 效率: 'applications-office', 财务: 'x-office-document', 创意: 'applications-graphics', 工具: 'applications-utilities', 音乐: 'applications-multimedia', 健康: 'starred', 开发: 'applications-development', 网络: 'applications-internet' };
  const FEATURED = ['whiteboard', 'piano', 'game2048', 'markdown'];

  function stars(r) { let s = ''; for (let i = 1; i <= 5; i++) s += '<i class="' + (r >= i - .25 ? 'f' : r >= i - .75 ? 'h' : '') + '">★</i>'; return '<span class="ub-ac-stars">' + s + '</span>'; }

  NS.defineApp({
    id: 'app-center', name: '应用中心', icon: 'app-center', desc: '安装和管理应用', keywords: ['software', 'store', 'snap', 'app center', '软件', '商店', 'yingyong'],
    w: 1080, h: 720, minW: 720, minH: 460, single: true, winCls: 'ub-ac-win',
    render(body, api, opts) {
      const S = api.S, SA = OSSim.storeApps;
      opts = opts || {};
      api.setSidebar(240);
      const st = { page: 'explore', cat: null, app: null, query: '', busy: {} };
      const store = () => SA ? SA.list().map(a => ({ id: 'sa:' + a.id, sid: a.id, name: a.name, icon: NS.storeIcon(a.id), dev: a.developer, cat: a.category, rating: a.rating, ratings: a.ratings, summary: a.desc, long: a.longDesc || a.desc, size: a.size, version: a.version, age: a.age, shots: a.shots || [] })) : [];
      const system = () => Object.keys(BUILTIN).filter(id => NS.apps[id]).map(id => ({ id, name: NS.apps[id].name, icon: NS.apps[id].icon, dev: BUILTIN[id][0], cat: BUILTIN[id][1], rating: BUILTIN[id][2], ratings: 0, summary: BUILTIN[id][3], long: BUILTIN[id][3] + '。随 Ubuntu 预装。', size: '预装', version: '46', age: '3+', builtin: true, shots: [] }));
      const all = () => store().concat(system());
      const isInst = a => a.builtin || NS.storeInstalled().includes(a.id);
      const cats = () => { const c = []; store().forEach(a => { if (!c.includes(a.cat)) c.push(a.cat); }); return c; };
      const updates = () => S.ctx.store.get('acUpdates', null) || ['firefox', 'snapd', 'gnome-42-2204'];
      body.innerHTML = '<div class="ub-split"><div class="ub-sidebar ub-ac-side"><div class="ub-side-list"></div><div class="ub-ac-side-bottom"></div></div><div class="ub-ac-main"><div class="ub-page ub-ac-page"></div></div></div>';
      api.hb.center.innerHTML = '<div class="ub-search-entry ub-ac-search">' + ui.ic('edit-find') + '<input placeholder="搜索应用"></div>';
      const side = q('.ub-side-list', body), sideB = q('.ub-ac-side-bottom', body), page = q('.ub-ac-page', body), sIn = q('.ub-ac-search input', api.hb.center);

      function paintSide() {
        const nav = [['explore', '探索', 'find-location']].concat(cats().map(c => [c, c, CAT_ICON[c] || 'applications-utilities']));
        side.innerHTML = nav.map(n => '<button class="ub-side-item' + (!st.app && !st.query && ((st.page === 'explore' && n[0] === 'explore') || (st.page === 'cat' && st.cat === n[0])) ? ' on' : '') + '" data-nav="' + esc(n[0]) + '">' + ui.ic(n[2]) + '<span>' + esc(n[1]) + '</span></button>').join('');
        const nu = updates().length;
        sideB.innerHTML = '<div class="ub-side-sep"></div><button class="ub-side-item' + (st.page === 'manage' && !st.app && !st.query ? ' on' : '') + '" data-nav="manage">' + ui.ic('software-updates') + '<span>管理</span>' + (nu ? '<b class="ub-ac-badge">' + nu + '</b>' : '') + '</button><button class="ub-side-item' + (st.page === 'about' && !st.app ? ' on' : '') + '" data-nav="about">' + ui.ic('help-about') + '<span>关于</span></button>';
      }
      function card(a) {
        return '<button class="ub-ac-card" data-app="' + esc(a.id) + '"><img src="' + ui.appIconUrl(a.icon) + '"><div class="txt"><div class="nm">' + esc(a.name) + '</div><div class="dev">' + esc(a.dev) + (a.builtin ? ' <span class="ver">✓</span>' : '') + '</div><div class="sum">' + esc(a.summary) + '</div>' +
          '<div class="meta">' + stars(a.rating) + (isInst(a) ? '<span class="inst">' + ui.ic('object-select') + (a.builtin ? '已预装' : '已安装') + '</span>' : '') + '</div></div></button>';
      }
      function render() {
        paintSide();
        api.hb.start.innerHTML = st.app ? '<button class="ub-btn flat ub-hb-btn" data-a="back" title="返回">' + ui.ic('go-previous') + '</button>' : '';
        if (st.app) return renderApp(st.app);
        if (st.query) {
          const qs = st.query.toLowerCase();
          const res = all().filter(a => (a.name + a.summary + a.id + a.dev + a.cat).toLowerCase().indexOf(qs) >= 0);
          page.innerHTML = '<div class="ub-ac-wrap"><h2>“' + esc(st.query) + '”的搜索结果</h2>' + (res.length ? '<div class="ub-ac-grid">' + res.map(card).join('') + '</div>' : '<div class="ub-ac-empty">' + ui.ic('system-search', 'big') + '<div>没有找到应用</div></div>') + '</div>';
          return;
        }
        if (st.page === 'manage') return renderManage();
        if (st.page === 'about') { page.innerHTML = '<div class="ub-ac-wrap ub-ac-about"><img src="' + ui.appIconUrl('app-center') + '"><h1>应用中心</h1><p>版本 1.0.0（BiliBiliOS 复刻）</p><p class="dim">应用来自 BiliBiliOS 共享应用目录，安装后即可在应用网格中打开使用。<br>界面复刻学习作品，与 Canonical 无关。</p></div>'; return; }
        if (st.page === 'cat') {
          page.innerHTML = '<div class="ub-ac-wrap"><h1>' + esc(st.cat) + '</h1><div class="ub-ac-grid">' + all().filter(a => a.cat === st.cat).map(card).join('') + '</div></div>';
          return;
        }
        const list = store();
        const feat = FEATURED.map(id => list.find(a => a.sid === id)).filter(Boolean);
        page.innerHTML = '<div class="ub-ac-wrap">' +
          (feat.length ? '<div class="ub-ac-hero"><div class="slides">' + feat.map((a, i) => '<div class="slide' + (i === 0 ? ' on' : '') + '" data-app="' + esc(a.id) + '" style="--h:' + (i * 67 + 20) + '"><div class="txt"><div class="k">精选</div><div class="t">' + esc(a.name) + '</div><div class="d">' + esc(a.summary) + '</div><span class="btn">查看详情</span></div><img src="' + ui.appIconUrl(a.icon) + '"></div>').join('') + '</div>' +
            '<div class="dots">' + feat.map((a, i) => '<i class="' + (i === 0 ? 'on' : '') + '" data-i="' + i + '"></i>').join('') + '</div></div>' : '') +
          '<div class="ub-ac-sec"><h2>为你推荐</h2><div class="ub-ac-grid">' + list.filter(a => a.cat !== '游戏').map(card).join('') + '</div></div>' +
          '<div class="ub-ac-sec"><h2>热门游戏</h2><div class="ub-ac-grid">' + list.filter(a => a.cat === '游戏').map(card).join('') + '</div></div>' +
          '<div class="ub-ac-sec"><h2>按类别浏览</h2><div class="ub-ac-cats">' + cats().map(c => '<button class="ub-ac-catbtn" data-nav="' + esc(c) + '">' + ui.ic(CAT_ICON[c] || 'applications-utilities') + '<span>' + esc(c) + '</span></button>').join('') + '</div></div></div>';
        startCarousel();
      }
      let carT = null;
      function startCarousel() {
        clearInterval(carT);
        let i = 0;
        const go = n => { const sl = qa('.ub-ac-hero .slide', page), dt = qa('.ub-ac-hero .dots i', page); if (!sl.length) return clearInterval(carT); i = (n + sl.length) % sl.length; sl.forEach((s, k) => s.classList.toggle('on', k === i)); dt.forEach((d, k) => d.classList.toggle('on', k === i)); };
        qa('.ub-ac-hero .dots i', page).forEach(d => d.addEventListener('click', e => { e.stopPropagation(); go(+d.getAttribute('data-i')); }));
        carT = setInterval(() => go(i + 1), 5000);
      }
      api.cleanup(() => clearInterval(carT));
      function renderApp(id) {
        const a = all().find(x => x.id === id);
        if (!a) { st.app = null; render(); return; }
        const busy = st.busy[id];
        let btns;
        if (busy != null) btns = '<div class="ub-ac-prog"><div class="ub-progress" style="--p:' + busy + '"><i></i></div><span>' + (busy < .55 ? '正在下载…' : '正在安装…') + ' ' + Math.round(busy * 100) + '%</span><button class="ub-btn small" data-a="cancel">取消</button></div>';
        else if (isInst(a)) btns = '<button class="ub-btn pill suggested" data-a="open">打开</button>' + (a.builtin ? '' : '<button class="ub-btn pill" data-a="remove">卸载</button>');
        else btns = '<button class="ub-btn pill suggested" data-a="install">安装</button>';
        const shots = a.shots.length ? a.shots.slice(0, 4).map(s => '<div class="shot real"><img src="' + esc(typeof s === 'string' ? s : s.src || '') + '"></div>').join('')
          : [0, 1, 2].map(k => '<div class="shot" style="--h:' + ((a.name.length * 37 + k * 50) % 360) + '"><div class="win"><div class="hb"></div><div class="c"><img src="' + ui.appIconUrl(a.icon) + '"></div></div></div>').join('');
        page.innerHTML = '<div class="ub-ac-wrap ub-ac-detail">' +
          '<div class="ub-ac-dhead"><img src="' + ui.appIconUrl(a.icon) + '"><div class="txt"><h1>' + esc(a.name) + '</h1><div class="dev">' + esc(a.dev) + (a.builtin ? ' <span class="ver">✓ 已验证</span>' : '') + '</div><div class="meta">' + stars(a.rating) + '<span>' + a.rating.toFixed(1) + '</span>' + (a.ratings ? '<span class="dot">·</span><span>' + a.ratings.toLocaleString() + ' 个评分</span>' : '') + '<span class="dot">·</span><span>' + esc(a.cat) + '</span><span class="dot">·</span><span>' + esc(a.size) + '</span></div></div>' +
          '<div class="acts">' + btns + '</div></div>' +
          '<div class="ub-ac-shots">' + shots + '</div>' +
          '<div class="ub-ac-cols"><div class="desc"><h2>描述</h2><p>' + esc(a.long) + '</p></div>' +
          '<div class="info ub-list">' + [['发布者', a.dev], ['版本', a.version], ['大小', a.size], ['年龄分级', a.age], ['频道', a.builtin ? '系统预装' : 'latest/stable'], ['许可证', a.builtin ? 'GPL-3.0+' : '专有（免费）']].map(r => '<div class="ub-row property"><div class="ub-row-text"><div class="ub-row-title">' + r[0] + '</div><div class="ub-row-sub">' + esc(r[1]) + '</div></div></div>').join('') + '</div></div></div>';
      }
      function renderManage() {
        const ups = updates();
        const inst = store().filter(isInst);
        page.innerHTML = '<div class="ub-ac-wrap"><h1>管理</h1>' +
          '<div class="ub-ac-sec"><div class="ub-ac-uphead"><h2>' + (ups.length ? ups.length + ' 个可用更新' : '所有应用都是最新的') + '</h2><span class="flex"></span><button class="ub-btn" data-a="check">' + ui.ic('view-refresh') + '检查更新</button>' + (ups.length ? '<button class="ub-btn suggested" data-a="updall">全部更新</button>' : '') + '</div>' +
          (ups.length ? '<div class="ub-list">' + ups.map(u => '<div class="ub-row"><span class="ub-row-icon"><img class="ub-row-appic" src="' + ui.appIconUrl(u === 'firefox' ? NS.apps.firefox.icon : 'software-updater') + '"></span><div class="ub-row-text"><div class="ub-row-title">' + esc(u === 'firefox' ? 'Firefox' : u) + '</div><div class="ub-row-sub">新版本可用 · ' + (u === 'firefox' ? '133.0-2' : '0+git.' + (u.length * 1234 % 99999)) + '</div></div><button class="ub-btn" data-up="' + esc(u) + '">更新</button></div>').join('') + '</div>' : '') + '</div>' +
          '<div class="ub-ac-sec"><h2>已安装的应用（' + inst.length + '）</h2>' + (inst.length ? '<div class="ub-list">' + inst.map(a => '<div class="ub-row act" data-app="' + esc(a.id) + '"><span class="ub-row-icon"><img class="ub-row-appic" src="' + ui.appIconUrl(a.icon) + '"></span><div class="ub-row-text"><div class="ub-row-title">' + esc(a.name) + '</div><div class="ub-row-sub">' + esc(a.dev) + ' · ' + esc(a.version) + ' · ' + esc(a.size) + '</div></div><button class="ub-btn" data-open="' + esc(a.id) + '">打开</button><button class="ub-btn destructive-flat" data-rm="' + esc(a.id) + '">卸载</button></div>').join('') + '</div>' : '<div class="ub-ac-hint">还没有从应用中心安装应用。去“探索”看看吧。</div>') + '</div>' +
          '<div class="ub-ac-sec"><h2>系统应用</h2><div class="ub-list">' + system().map(a => '<div class="ub-row act" data-app="' + esc(a.id) + '"><span class="ub-row-icon"><img class="ub-row-appic" src="' + ui.appIconUrl(a.icon) + '"></span><div class="ub-row-text"><div class="ub-row-title">' + esc(a.name) + '</div><div class="ub-row-sub">' + esc(a.summary) + '</div></div><button class="ub-btn" data-open="' + esc(a.id) + '">打开</button></div>').join('') + '</div></div></div>';
      }
      function install(id) {
        const a = all().find(x => x.id === id); if (!a || a.builtin) return;
        st.busy[id] = 0;
        render();
        const tick = () => {
          if (st.busy[id] == null) return;
          st.busy[id] = Math.min(1, st.busy[id] + .05 + Math.random() * .07);
          if (st.busy[id] >= 1) {
            delete st.busy[id];
            S.installStoreApp(a.sid).then(() => { if (st.app === id || st.page === 'manage') render(); });
            return;
          }
          if (st.app === id) { const p = q('.ub-ac-prog', page); if (p) { q('.ub-progress', p).style.setProperty('--p', st.busy[id]); q('span', p).textContent = (st.busy[id] < .55 ? '正在下载…' : '正在安装…') + ' ' + Math.round(st.busy[id] * 100) + '%'; } }
          api.timeout(tick, 160);
        };
        api.timeout(tick, 250);
      }
      function remove(id) {
        const a = all().find(x => x.id === id); if (!a || a.builtin) return;
        api.alert({ title: '卸载“' + a.name + '”？', body: '该应用及其数据将从此计算机中移除。', buttons: [{ id: 'c', label: '取消' }, { id: 'r', label: '卸载', style: 'destructive' }] })
          .then(r => { if (r === 'r') { S.uninstallStoreApp(a.sid); api.toast('已卸载“' + a.name + '”'); render(); } });
      }
      function updateAll(list) {
        const left = updates().filter(u => !list.includes(u));
        qa('[data-up], [data-a="updall"]', page).forEach(b => { if (list.includes(b.getAttribute('data-up')) || b.getAttribute('data-a') === 'updall') { b.disabled = true; b.innerHTML = ui.spinner(14) + ' 更新中'; } });
        api.timeout(() => { S.ctx.store.set('acUpdates', left); render(); api.toast(list.length + ' 个软件包已更新'); }, 1800);
      }
      body.addEventListener('click', e => {
        const nav = e.target.closest('[data-nav]');
        if (nav) { const n = nav.getAttribute('data-nav'); st.app = null; st.query = ''; sIn.value = ''; if (n === 'explore' || n === 'manage' || n === 'about') st.page = n; else { st.page = 'cat'; st.cat = n; } render(); page.scrollTop = 0; return; }
        const op = e.target.closest('[data-open]'); if (op) { e.stopPropagation(); S.launch(op.getAttribute('data-open')); return; }
        const rm = e.target.closest('[data-rm]'); if (rm) { e.stopPropagation(); remove(rm.getAttribute('data-rm')); return; }
        const up = e.target.closest('[data-up]'); if (up) { updateAll([up.getAttribute('data-up')]); return; }
        const b = e.target.closest('[data-a]');
        if (b) {
          const a = b.getAttribute('data-a');
          if (a === 'install') install(st.app);
          else if (a === 'cancel') { delete st.busy[st.app]; render(); }
          else if (a === 'open') S.launch(st.app);
          else if (a === 'remove') remove(st.app);
          else if (a === 'check') { b.disabled = true; b.innerHTML = ui.spinner(14) + ' 正在检查…'; api.timeout(() => { renderManage(); api.toast(updates().length ? '发现 ' + updates().length + ' 个更新' : '所有应用都是最新的'); }, 1500); }
          else if (a === 'updall') updateAll(updates());
          return;
        }
        const c = e.target.closest('[data-app]');
        if (c) { st.app = c.getAttribute('data-app'); render(); page.scrollTop = 0; }
      });
      api.hb.el.addEventListener('click', e => { if (e.target.closest('[data-a="back"]')) { st.app = null; render(); } });
      sIn.addEventListener('input', () => { st.query = sIn.value.trim(); st.app = null; render(); });
      api.on('storeapps', () => { if (!Object.keys(st.busy).length) render(); });
      function deep(o) {
        if (!o) return;
        if (o.app) { st.app = NS.apps[o.app] && !BUILTIN[o.app] ? null : o.app; st.query = ''; }
        if (o.page === 'updates') { st.page = 'manage'; st.app = null; }
        render();
      }
      api.win.reopen = deep;
      deep(Object.assign({}, opts, { _: 1 }));
    }
  });
})();
