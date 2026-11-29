/* OSSim · Ubuntu —— 外壳主体：会话、主题、窗口、程序坞、工作区、通知、桌面图标、应用 API
   所有运行状态都在 mount() 创建的 S 对象里（可 mount 多次） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ui = NS.ui;

  NS.ACCENTS = {
    orange: { name: '默认', c: '#E95420' }, bark: { name: '树皮', c: '#787859' }, sage: { name: '鼠尾草', c: '#657B69' },
    olive: { name: '橄榄', c: '#4B8501' }, viridian: { name: '铬绿', c: '#03875B' }, prussiangreen: { name: '普鲁士绿', c: '#308280' },
    blue: { name: '蓝色', c: '#0073E5' }, purple: { name: '紫色', c: '#7764D8' }, magenta: { name: '洋红', c: '#B34CB3' }, red: { name: '红色', c: '#DA3450' }
  };
  const DEFAULTS = {
    dark: false, accent: 'orange', wallpaper: 'noble', wallpaperFile: null,
    dockPos: 'left', dockSize: 48, dockAutohide: false, dockPanel: true, dockTrash: true, dockMounts: true,
    desktopIcons: true, desktopIconSize: 'standard', desktopHome: true, desktopTrash: true, iconPos: {},
    dnd: false, notifLock: true, night: false, nightTemp: .55, wifi: true, bt: true, airplane: false, power: 'balanced',
    volume: .62, mute: false, mic: .7, brightness: 1, fav: null, hotCorner: true,
    dynamicWs: true, clockWeekday: false, clockSeconds: false, clockDate: true, h24: true, batteryPct: false,
    animations: true, blankDelay: 300, autoSuspend: false, dimScreen: true, naturalScroll: false, wsCount: 4, eventSounds: true, alertSound: '默认', balance: .5, audioOut: 'spk',
    dockClick: 'focus', dockScroll: 'none', newIconPos: 'tl', iconSort: 'name', searchProv: {}, inputSources: ['zh', 'pinyin'], imeIdx: 0,
    a11yMenu: false, bigScroll: false, weekNum: false, password: null, autoLogin: false, fullName: null, fileHistory: true,
    mouseSpeed: .5, kbdRepeat: true, hostname: 'ubuntu', worldClocks: ['Europe/London', 'America/New_York'], weatherCity: '北京',
    location: false, screenLock: true, lockDelay: 0, starred: [], recent: [], textScale: 1, largeText: false, hiContrast: false,
    sound: { alert: '默认', overamp: false }, appNotif: {}, wifiNet: 'BiliBiliOS-5G', btDevices: { 'WH-1000XM4 耳机': false, 'MX Master 3 鼠标': true }
  };
  NS.DEFAULTS = DEFAULTS;

  NS.mount = async function (root, ctx) {
    const S = { ctx, root, ui, em: new OSSim.Emitter(), el: {} };
    NS._S = S;
    S.on = (t, f) => S.em.on(t, f);
    S.emit = (t, ...a) => S.em.emit(t, ...a);
    NS.shell = S;   // 调试/自测入口（同 macOS 的 OSSim.ns.macos.shell）

    /* ---------- 设置（持久化） ---------- */
    const saved = ctx.store.get('settings', {}) || {};
    S.set = Object.assign({}, JSON.parse(JSON.stringify(DEFAULTS)), saved);
    if (!S.set.fav) S.set.fav = NS.FAVORITES.slice();
    S.save = OSSim.u.debounce(() => ctx.store.set('settings', S.set), 200);
    S.setOpt = function (k, v) {
      if (typeof k === 'object') { Object.assign(S.set, k); Object.keys(k).forEach(x => S.emit('set:' + x, S.set[x])); }
      else { S.set[k] = v; S.emit('set:' + k, v); }
      S.save(); S.emit('settings');
    };
    ctx.cleanup(() => S.save.flush && S.save.flush());
    S.user = { name: NS.USER, full: S.set.fullName || NS.FULLNAME, home: NS.HOME };

    root.innerHTML = '';
    root.classList.add('ub-root');
    // 预载常用符号图标（mask 图首次加载有延迟）
    S._pre = ['window-close', 'window-minimize', 'window-maximize', 'window-restore', 'open-menu', 'view-more', 'pan-down', 'pan-end', 'pan-start', 'go-previous', 'go-next', 'go-up', 'tab-new', 'edit-find', 'system-search', 'view-list', 'view-grid', 'object-select', 'list-add', 'starred', 'non-starred', 'user-home', 'document-open-recent', 'user-desktop', 'folder-documents', 'folder-download', 'folder-music', 'folder-pictures', 'folder-videos', 'user-trash', 'edit-clear', 'emblem-system', 'system-shutdown', 'system-lock-screen', 'camera-photo', 'battery-level-90-charging', 'network-wireless-signal-excellent', 'audio-volume-medium', 'audio-volume-high', 'bluetooth-active', 'display-brightness', 'night-light', 'weather-clear-night', 'airplane-mode', 'power-profile-balanced', 'go-down', 'zoom-in', 'zoom-out'].map(n => { const i = new Image(); i.src = ui.symUrl(n); return i; });
    S.el.popups = h('<div class="ub-popups"></div>');
    ui.layer = S.el.popups;

    /* ---------- 文件系统 ---------- */
    S.fs = await OSSim.VFS.open({ ns: 'ubuntu', style: 'posix', home: NS.HOME, seed: NS.seed });
    S.trashDir = NS.HOME + '/.local/share/Trash/files';
    S.trashInfo = NS.HOME + '/.local/share/Trash/info';
    ['files', 'info'].forEach(d => { if (!S.fs.exists(NS.HOME + '/.local/share/Trash/' + d)) S.fs.mkdir(NS.HOME + '/.local/share/Trash/' + d, { parents: true }); });
    /* 一次性迁移（版本 1）：老存档里也补上"虚拟机"——程序坞固定 + 桌面启动器；用户之后删掉就不再补 */
    if ((S.set.vmShortcuts | 0) < 1) {
      if (!S.set.fav.includes('boxes')) { const f = S.set.fav.slice(), i = f.indexOf('app-center'); f.splice(i >= 0 ? i + 1 : f.length, 0, 'boxes'); S.set.fav = f; }
      try { NS.addDesktopLauncher(S.fs, 'boxes'); } catch (e) { console.warn(e); }
      S.set.vmShortcuts = 1;
      S.save();
    }
    /* 一次性迁移：桌面放上常用应用启动器和示例图片/文稿/文件夹（新老存档都只补一次；不覆盖、不重复；删掉不再补） */
    if ((S.set.deskFill | 0) < 1) {
      try { NS.fillDesktop(S.fs); } catch (e) { console.warn('[ubuntu] 桌面内容', e); }
      S.set.deskFill = 1;
      S.save();
    }

    /* ---------- 主题 ---------- */
    S.applyTheme = function () {
      root.classList.toggle('ub-dark', !!S.set.dark);
      root.classList.toggle('ub-light', !S.set.dark);
      const acc = NS.ACCENTS[S.set.accent] || NS.ACCENTS.orange;
      root.style.setProperty('--ub-accent', acc.c);
      ui.accent = S.set.accent;
      root.classList.toggle('ub-noanim', !S.set.animations);
      root.classList.toggle('ub-large-text', !!S.set.largeText);
      root.classList.toggle('ub-hicontrast', !!S.set.hiContrast);
      root.classList.toggle('ub-bigscroll', !!S.set.bigScroll);
      S.emit('theme');
    };
    /* 壁纸：矢量 SVG 先光栅化成 JPEG Blob（概览动画/缩略图更流畅），未完成前用 SVG */
    const raster = {}, pending = {};
    ctx.cleanup(() => Object.keys(raster).forEach(k => URL.revokeObjectURL(raster[k])));
    function rasterize(key, src) {
      if (pending[key]) return;
      pending[key] = true;
      const img = new Image();
      img.onload = () => {
        try {
          const W = Math.min(2560, Math.max(1920, Math.round(ctx.screen.w * (window.devicePixelRatio || 1)))), H = Math.round(W * 9 / 16);
          const c = document.createElement('canvas'); c.width = W; c.height = H;
          const g = c.getContext('2d');
          const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080, s = Math.max(W / iw, H / ih);
          g.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
          c.toBlob(b => { if (!b) return; raster[key] = URL.createObjectURL(b); S.emit('wallpaper'); }, 'image/jpeg', .92);
        } catch (e) { /* 被污染或失败时继续用 SVG */ }
      };
      img.src = src;
    }
    S.wallpaperUrl = function (dark) {
      if (dark == null) dark = S.set.dark;
      if (S.set.wallpaperFile) {
        try { const src = NS.imageSrc(S.fs.read(S.set.wallpaperFile)); if (src) return src; } catch (e) {}
      }
      const key = S.set.wallpaper + (dark ? ':d' : ':l');
      if (raster[key]) return raster[key];
      const svg = NS.art.wallpaperUrl(S.set.wallpaper, dark);
      rasterize(key, svg);
      return svg;
    };
    S.applyTheme();
    S.on('set:dark', () => { S.applyTheme(); S.emit('wallpaper'); });
    S.on('set:accent', S.applyTheme);
    S.on('set:animations', S.applyTheme);
    S.on('set:largeText', S.applyTheme);
    S.on('set:hiContrast', S.applyTheme);
    S.on('set:bigScroll', S.applyTheme);
    S.on('set:wallpaper', () => S.emit('wallpaper'));
    S.on('set:wallpaperFile', () => S.emit('wallpaper'));

    root.appendChild(S.el.popups);
    S.el.overlay = h('<div class="ub-filters"><div class="ub-night"></div><div class="ub-dim"></div></div>');
    root.appendChild(S.el.overlay);
    const applyFilters = () => {
      q('.ub-night', S.el.overlay).style.opacity = S.set.night ? (.25 + S.set.nightTemp * .45).toFixed(2) : 0;
      q('.ub-dim', S.el.overlay).style.opacity = Math.min(.9, (1 - S.set.brightness) * .75 + (S.set.power === 'power-saver' ? .12 : 0) + (S._idleDim ? .45 : 0)).toFixed(3);
    };
    S.applyFilters = applyFilters;
    applyFilters();
    S.on('set:power', applyFilters);
    S.on('set:night', applyFilters); S.on('set:nightTemp', applyFilters); S.on('set:brightness', applyFilters);

    /* 全局按键 */
    ctx.listen(document, 'keydown', e => onKey(S, e), true);
    ctx.listen(document, 'keyup', e => onKeyUp(S, e), true);
    ctx.listen(root, 'pointermove', e => { S._ptr = NS.ptIn(S, e); });
    ctx.listen(document, 'contextmenu', e => { if (root.contains(e.target) && !e.target.closest('input,textarea,[contenteditable="true"]')) e.preventDefault(); });

    S.startSession = () => startSession(S);
    S.logout = () => endSession(S, 'logout');
    NS.unmount = () => { try { S.save.flush(); S.fs.flush(); } catch (e) {} ui.closeMenus(); };

    if (ctx.fast) { S.startSession(); return; }
    await NS.screens.boot(S);
    if (!S.set.autoLogin) await NS.screens.gdm(S);
    S.startSession();
  };

  /* ================================================================
     会话
     ================================================================ */
  function startSession(S) {
    const { root, ctx } = S;
    const sess = S.el.session = h('<div class="ub-session">' +
      '<div class="ub-bg"></div>' +
      '<div class="ub-desktop"></div>' +
      '<div class="ub-ov"></div>' +
      '<div class="ub-wins"></div>' +
      '<div class="ub-ov-chrome"></div>' +
      '<div class="ub-dock-wrap"><div class="ub-dock"></div></div>' +
      '<div class="ub-panel"></div>' +
      '<div class="ub-notifs"></div>' +
    '</div>');
    root.insertBefore(sess, S.el.popups);
    Object.assign(S.el, {
      bg: q('.ub-bg', sess), desktop: q('.ub-desktop', sess), ov: q('.ub-ov', sess), wins: q('.ub-wins', sess),
      ovChrome: q('.ub-ov-chrome', sess), dockWrap: q('.ub-dock-wrap', sess), dock: q('.ub-dock', sess), panel: q('.ub-panel', sess), notifs: q('.ub-notifs', sess)
    });
    S.sessionOn = [];
    const son = (t, f) => S.sessionOn.push(S.on(t, f));
    S.son = son;
    S.slisten = (t, type, fn, o) => { t.addEventListener(type, fn, o); S.sessionOn.push(() => t.removeEventListener(type, fn, o)); };
    NS.effects(S);

    const paintBg = () => { S.el.bg.style.backgroundImage = 'url("' + S.wallpaperUrl() + '")'; S.emit('bg-painted'); };
    paintBg();
    son('wallpaper', paintBg);

    /* ---------- 工作区 ---------- */
    S.ws = { n: 2, active: 0 };
    S.PANEL_H = 32;
    S.dockThick = () => S.set.dockSize + 16;
    S.workArea = function () {
      const W = ctx.screen.w, H = ctx.screen.h, P = S.PANEL_H;
      const t = S.set.dockAutohide ? 0 : S.dockThick();
      const pos = S.set.dockPos;
      if (pos === 'left') return { x: t, y: P, w: W - t, h: H - P };
      if (pos === 'right') return { x: 0, y: P, w: W - t, h: H - P };
      return { x: 0, y: P, w: W, h: H - P - t };
    };

    /* ---------- 窗口管理 ---------- */
    S.wm = OSSim.WM.create({
      layer: S.el.wins,
      bounds: () => S.workArea(),
      frame: win => frameHtml(win),
      snap: true,
      dblclick: 'max',
      minimizeTarget: win => { const b = dockItemFor(S, win.app); return b ? b.getBoundingClientRect() : null; },
      anim: { open: true, close: true, min: true }
    });
    S.wm.on('open', w => { w.data.ws = w.data.ws == null ? S.ws.active : w.data.ws; syncWs(S); S.emit('windows'); });
    S.wm.on('close', () => { syncWs(S); S.emit('windows'); });
    ['focus', 'state', 'title'].forEach(t => S.wm.on(t, () => S.emit('windows')));
    S.wm.on('focus', w => { if (w && w.term) setTimeout(() => w.term.focus(), 0); });
    S.wm.on('state', w => S.emit('win-state', w));
    son('set:dockPos', () => S.wm.relayout()); son('set:dockSize', () => S.wm.relayout()); son('set:dockAutohide', () => S.wm.relayout());

    /* 头栏右键：窗口菜单；头栏中键/双击已由 WM 处理 */
    S.el.wins.addEventListener('contextmenu', e => {
      const hb = e.target.closest('.ub-hb');
      if (!hb || e.target.closest('button,input,.ub-hb-start > *,.ub-hb-end > *')) return;
      e.preventDefault();
      const wel = hb.closest('.wm-win');
      const win = S.wm.byId(wel.getAttribute('data-wid'));
      if (win) windowMenu(S, win, e);
    });

    /* ---------- 外壳组件 ---------- */
    NS.Panel(S);
    buildDock(S);
    buildDesktop(S);
    S.overview = NS.Overview(S);
    son('windows', () => { renderDock(S); });

    ctx.on('resize', () => { S.wm.relayout(); S.emit('resize'); });
    S.emit('session-start');
    sess.classList.add('ub-entering');
    requestAnimationFrame(() => requestAnimationFrame(() => sess.classList.remove('ub-entering')));

    if (ctx.openApp && !S._openedParam) {
      S._openedParam = true;
      setTimeout(() => S.launch(ctx.openApp), ctx.fast ? 0 : 500);
    }
    if (!ctx.fast && !S._welcomed) {
      S._welcomed = true;
      setTimeout(() => S.notify({ app: '软件更新器', icon: 'png:software-updater', title: '有可用的软件更新', body: '已为此计算机准备好软件更新，点击查看。', action: () => S.launch('app-center', { page: 'updates' }) }), 4200);
    }
  }

  function endSession(S, why) {
    S.overview && S.overview.close(true);
    ui.closeMenus();
    if (S.wm) S.wm.closeAll(true);
    (S.sessionOn || []).forEach(off => off());
    S.sessionOn = [];
    if (S.el.session) S.el.session.remove();
    S.el.session = null;
    S.wm = null;
    S.emit('session-end', why);
  }
  NS.endSession = endSession;

  /* ================================================================
     窗口外框（libadwaita 头栏）
     ================================================================ */
  function frameHtml(win) {
    const o = win.opts;
    return '<div class="ub-frame' + (o.frameCls ? ' ' + o.frameCls : '') + '">' +
      '<div class="ub-hb" data-wm-drag>' +
        '<div class="ub-hb-side"></div>' +
        '<div class="ub-hb-main">' +
          '<div class="ub-hb-start"></div>' +
          '<div class="ub-hb-center"><div class="ub-hb-title" data-wm-title>' + esc(win.title) + '</div><div class="ub-hb-sub"></div></div>' +
          '<div class="ub-hb-right"><div class="ub-hb-end"></div>' +
          '<div class="ub-wc">' +
            (o.minimizable !== false ? '<button class="ub-wc-btn" data-wm-min title="最小化">' + ui.ic('window-minimize') + '</button>' : '') +
            (o.maximizable !== false ? '<button class="ub-wc-btn" data-wm-max title="最大化">' + ui.ic('window-maximize', 'ub-wc-max') + ui.ic('window-restore', 'ub-wc-restore') + '</button>' : '') +
            '<button class="ub-wc-btn" data-wm-close title="关闭">' + ui.ic('window-close') + '</button>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="ub-wbody" data-wm-body></div>' +
    '</div>';
  }

  function windowMenu(S, win, e) {
    const others = S.ws.n;
    ui.menu([
      { label: '截图', action: () => S.screenshot && S.screenshot('window', win) },
      { sep: true },
      { label: '隐藏', action: () => win.minimize(), disabled: win.opts.minimizable === false },
      { label: win.state === 'max' ? '还原' : '最大化', action: () => win.toggleMax(), disabled: win.opts.maximizable === false },
      { sep: true },
      { label: '置顶', checked: !!win.data.onTop, action: () => { win.data.onTop = !win.data.onTop; win.el.classList.toggle('ub-ontop', win.data.onTop); } },
      { label: '总在可见工作区', checked: !!win.data.sticky, action: () => { win.data.sticky = !win.data.sticky; syncWs(S); } },
      { label: '移至左侧工作区', disabled: (win.data.ws || 0) === 0, action: () => moveWinWs(S, win, (win.data.ws || 0) - 1) },
      { label: '移至右侧工作区', disabled: S.set.dynamicWs ? (win.data.ws || 0) >= others - 1 && !winCountOn(S, win.data.ws) : (win.data.ws || 0) >= S.ws.n - 1, action: () => moveWinWs(S, win, (win.data.ws || 0) + 1) },
      { sep: true },
      { label: '关闭', accel: 'Alt+F4', action: () => win.close() }
    ], ptIn(S, e), { shell: true, cls: 'ub-winmenu' });
  }
  function ptIn(S, e) { const r = S.root.getBoundingClientRect(), s = OSSim.screen.scale; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
  NS.ptIn = ptIn;
  function winCountOn(S, i) { return S.wm.list().filter(w => (w.data.ws || 0) === i).length; }

  /* ================================================================
     工作区（动态）
     ================================================================ */
  function syncWs(S) {
    if (!S.wm) return;
    const wins = S.wm.list();
    if (S.set.dynamicWs) {
      // 删除中间的空工作区（当前工作区除外），并保证末尾恰有一个空工作区
      let changed = true;
      while (changed) {
        changed = false;
        for (let i = 0; i < S.ws.n - 1; i++) {
          const used = wins.some(w => (w.data.ws || 0) === i);
          if (!used && i !== S.ws.active && S.ws.n > 1) {
            wins.forEach(w => { if ((w.data.ws || 0) > i) w.data.ws--; });
            if (S.ws.active > i) S.ws.active--;
            S.ws.n--; changed = true; break;
          }
        }
      }
      const lastUsed = wins.some(w => (w.data.ws || 0) === S.ws.n - 1);
      if (lastUsed) S.ws.n++;
      while (S.ws.n > 1 && S.ws.n - 2 > S.ws.active && !wins.some(w => (w.data.ws || 0) === S.ws.n - 2)) S.ws.n--;
    } else {
      // 固定数量：多余工作区上的窗口移到最后一个
      const n = Math.max(1, Math.min(8, S.set.wsCount || 4));
      S.ws.n = n;
      wins.forEach(w => { if ((w.data.ws || 0) >= n) w.data.ws = n - 1; });
      if (S.ws.active >= n) S.ws.active = n - 1;
    }
    wins.forEach(w => w.el.classList.toggle('ub-offws', !w.data.sticky && (w.data.ws || 0) !== S.ws.active));
    S.emit('ws');
  }
  NS.syncWs = syncWs;
  function moveWinWs(S, win, i) {
    if (i < 0 || (!S.set.dynamicWs && i >= S.ws.n)) return;
    win.data.ws = i;
    if (i >= S.ws.n) S.ws.n = i + 1;
    syncWs(S);
    S.emit('windows');
  }
  NS.moveWinWs = moveWinWs;
  NS.switchWs = function (S, i, o) {
    o = o || {};
    if (!S.wm) return;
    i = clamp(i, 0, S.ws.n - 1);
    if (i === S.ws.active) return;
    const dir = i > S.ws.active ? 1 : -1;
    const layer = S.el.wins;
    const old = S.wm.list().filter(w => !w.data.sticky && (w.data.ws || 0) === S.ws.active && w.state !== 'min');
    S.ws.active = i;
    if (!o.instant && S.set.animations && !(S.overview && S.overview.isOpen)) {
      layer.classList.add('ub-ws-slide');
      old.forEach(w => { w.el.classList.remove('ub-offws'); w.el.style.setProperty('--wsx', (-dir * 100) + 'vw'); w.el.classList.add('ub-ws-out'); });
      const neu = S.wm.list().filter(w => (w.data.ws || 0) === i);
      neu.forEach(w => { w.el.classList.remove('ub-offws'); w.el.style.setProperty('--wsx', (dir * 100) + 'vw'); w.el.classList.add('ub-ws-in'); });
      requestAnimationFrame(() => requestAnimationFrame(() => { neu.forEach(w => w.el.classList.remove('ub-ws-in')); }));
      setTimeout(() => {
        old.concat(neu).forEach(w => { w.el.classList.remove('ub-ws-out', 'ub-ws-in'); w.el.style.removeProperty('--wsx'); });
        layer.classList.remove('ub-ws-slide');
        syncWs(S);
      }, 280);
    }
    syncWs(S);
    if (o.instant || !S.set.animations || (S.overview && S.overview.isOpen)) { /* 已同步 */ }
    else { // 动画期间保持 old 可见
      old.forEach(w => w.el.classList.remove('ub-offws'));
      S.wm.list().filter(w => (w.data.ws || 0) === i).forEach(w => w.el.classList.remove('ub-offws'));
    }
    const top = S.wm.list().filter(w => (w.data.sticky || (w.data.ws || 0) === i) && w.state !== 'min').sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
    if (top) top.focus();
    S.emit('ws');
    S.emit('windows');
  };

  /* ================================================================
     启动应用
     ================================================================ */
  NS.launch = function (S, id, opts) {
    opts = opts || {};
    const app = NS.appDef(id);
    if (!app || !S.wm) return null;
    if (app.store && !NS.storeInstalled().includes(id)) return null;
    if (S.overview && S.overview.isOpen) S.overview.close();
    if (app.single || opts.reuse || (app.tabbed && !opts.fresh && opts.path)) {
      const ex = S.wm.list().find(w => w.app === id && (!opts.reuse || true));
      if (ex) {
        if ((ex.data.ws || 0) !== S.ws.active && !ex.data.sticky) NS.switchWs(S, ex.data.ws);
        if (ex.state === 'min') ex.restore();
        ex.focus();
        if (ex.reopen) ex.reopen(opts);
        return ex;
      }
    }
    // 启动反馈：程序坞图标弹跳
    const b = dockItemFor(S, id);
    if (b) { b.classList.remove('ub-launching'); void b.offsetWidth; b.classList.add('ub-launching'); setTimeout(() => b.classList.remove('ub-launching'), 900); }
    const wa = S.workArea();
    let w = Math.min(app.w || 900, wa.w - 40), hh = Math.min(app.h || 620, wa.h - 30);
    const win = S.wm.open({
      app: id, title: opts.title || app.title || app.name, icon: app.icon,
      w, h: hh, minW: app.minW || 360, minH: app.minH || 240,
      resizable: app.resizable !== false, maximizable: app.maximizable !== false, minimizable: true,
      center: app.center !== false, cls: 'ub-win ub-app-' + id + (app.winCls ? ' ' + app.winCls : ''), frameCls: app.frameCls || '',
      state: opts.max || app.max ? 'max' : undefined,
      data: { ws: S.ws.active, opts },
      render(body, win) {
        win.api = makeApi(S, win, app);
        body.classList.add('ub-app', 'ub-appbody-' + id);
        app.render(body, win.api, opts);
      },
      onClose(win) { if (win.api && win.api._onClose) { const r = win.api._onClose(); if (r === false) return false; } }
    });
    win.on('close', () => { if (win.api) win.api._cleanup.splice(0).forEach(f => { try { f(); } catch (e) {} }); });
    return win;
  };

  /* ---------- 应用 API ---------- */
  function makeApi(S, win, app) {
    const hb = q('.ub-hb', win.el);
    const api = {
      S, app, win, fs: S.fs, ctx: S.ctx, ui, NS, user: S.user,
      _cleanup: [], _onClose: null,
      hb: { el: hb, start: q('.ub-hb-start', hb), end: q('.ub-hb-end', hb), side: q('.ub-hb-side', hb), center: q('.ub-hb-center', hb), sub: q('.ub-hb-sub', hb) },
      setTitle(t, sub) { win.setTitle(t); q('.ub-hb-sub', hb).textContent = sub || ''; win.el.classList.toggle('ub-has-sub', !!sub); },
      setSidebar(px) { win.el.style.setProperty('--ub-side', px ? px + 'px' : '0px'); win.el.classList.toggle('ub-has-side', !!px); },
      close: () => win.close(),
      onClose(fn) { api._onClose = fn; },
      cleanup(fn) { api._cleanup.push(fn); },
      listen(t, type, fn, o) { t.addEventListener(type, fn, o); api._cleanup.push(() => t.removeEventListener(type, fn, o)); },
      interval(fn, ms) { const id = setInterval(fn, ms); api._cleanup.push(() => clearInterval(id)); return id; },
      timeout(fn, ms) { const id = setTimeout(fn, ms); api._cleanup.push(() => clearTimeout(id)); return id; },
      on(t, fn) { const off = S.on(t, fn); api._cleanup.push(off); return off; },
      onFs(fn) { const off = S.fs.on('change', fn); api._cleanup.push(off); return off; },
      launch: (id, o) => NS.launch(S, id, o),
      openFile: (p) => S.openFile(p),
      openFolder: (p) => NS.launch(S, 'files', { path: p }),
      notify: o => S.notify(o),
      toast: (t, o) => ui.toast(win.body, t, o),
      menu: (items, pos, o) => ui.menu(items, pos, o),
      alert: o => ui.alert(Object.assign({ parent: win.el }, o)),
      prompt: o => ui.prompt(Object.assign({ parent: win.el }, o)),
      settings: S.set, setOpt: S.setOpt,
      trash: paths => S.trash(paths),
      clip: S.clip || (S.clip = { op: null, paths: [] }),
      addRecent: p => S.addRecent(p),
      point(e) { return ptIn(S, e); },
      isActive: () => win.isActive
    };
    return api;
  }

  /* ---------- 文件：打开 / 回收站 / 最近 ---------- */
  function fileHelpers(S) {
    S.openFile = function (p) {
      const st = S.fs.stat(p);
      if (!st) return;
      if (st.isDir) return NS.launch(S, 'files', { path: st.path });
      const L = NS.launcherInfo(S.fs, st);
      if (L) return NS.launch(S, L.id);
      S.addRecent(st.path);
      const app = NS.appForFile(st);
      if (app) return NS.launch(S, app, { path: st.path });
      ui.alert({ title: '无法打开“' + st.name + '”', body: '没有可用于打开“' + ui.fileKind(st) + '”类型文件的应用。\n（BiliBiliOS 中的模拟文件）', buttons: [{ id: 'ok', label: '确定', style: 'suggested' }] });
    };
    S.addRecent = function (p) {
      if (S.set.fileHistory === false) return;
      const r = (S.set.recent || []).filter(x => x !== p); r.unshift(p);
      S.setOpt('recent', r.slice(0, 30));
    };
    S.trash = function (paths) {
      let n = 0;
      paths.forEach(p => {
        try {
          const st = S.fs.stat(p); if (!st) return;
          const name = S.fs.uniqueName(S.trashDir, st.name.replace(/(\.[^.]+)?$/, ''), st.name.match(/(\.[^.]+)?$/)[0]);
          S.fs.mv(p, S.trashDir + '/' + name);
          S.fs.write(S.trashInfo + '/' + name + '.trashinfo', '[Trash Info]\nPath=' + p + '\nDeletionDate=' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD[T]HH:mm:ss') + '\n');
          n++;
        } catch (e) { console.warn(e); }
      });
      return n;
    };
    S.restoreTrash = function (name) {
      try {
        const info = S.fs.read(S.trashInfo + '/' + name + '.trashinfo');
        const m = /Path=(.*)/.exec(info);
        let dst = m ? m[1] : NS.HOME + '/' + name;
        const dir = S.fs.dirname(dst);
        if (!S.fs.exists(dir)) S.fs.mkdir(dir, { parents: true });
        if (S.fs.exists(dst)) dst = dir + '/' + S.fs.uniqueName(dir, S.fs.basename(dst).replace(/(\.[^.]+)?$/, ''), (S.fs.basename(dst).match(/(\.[^.]+)?$/) || [''])[0]);
        S.fs.mv(S.trashDir + '/' + name, dst);
        S.fs.rm(S.trashInfo + '/' + name + '.trashinfo', { force: true });
        return dst;
      } catch (e) { console.warn(e); return null; }
    };
    S.emptyTrash = function () {
      S.fs.list(S.trashDir, null, { hidden: true }).forEach(s => S.fs.rm(s.path, { recursive: true, force: true }));
      S.fs.list(S.trashInfo, null, { hidden: true }).forEach(s => S.fs.rm(s.path, { force: true }));
    };
    S.trashCount = () => { try { return S.fs.list(S.trashDir, null, { hidden: true }).length; } catch (e) { return 0; } };
  }

  /* ================================================================
     程序坞（Ubuntu Dock）
     ================================================================ */
  function dockItemFor(S, app) { return S.el.dock && q('.ub-dock-item[data-app="' + CSS.escape(app) + '"] .ub-dock-btn', S.el.dock); }
  NS.dockItemFor = dockItemFor;

  function buildDock(S) {
    const wrap = S.el.dockWrap, dock = S.el.dock;
    const applyPos = () => {
      wrap.className = 'ub-dock-wrap pos-' + S.set.dockPos + (S.set.dockPanel ? ' panel' : ' floating') + (S.set.dockAutohide ? ' autohide' : '');
      S.root.style.setProperty('--dock-size', S.set.dockSize + 'px');
      S.root.classList.remove('ub-dockpos-left', 'ub-dockpos-right', 'ub-dockpos-bottom');
      S.root.classList.add('ub-dockpos-' + S.set.dockPos);
      S.root.classList.toggle('ub-dock-autohide', !!S.set.dockAutohide);
      renderDock(S);
    };
    applyPos();
    ['dockPos', 'dockPanel', 'dockAutohide', 'dockSize', 'dockTrash'].forEach(k => S.son('set:' + k, applyPos));
    S.son('set:fav', () => renderDock(S));
    S.son('storeapps', () => renderDock(S));
    S.son('theme', () => renderDock(S));
    S.son('resize', () => renderDock(S));

    // 自动隐藏：贴边显示
    let hideT = null;
    const reveal = () => { clearTimeout(hideT); wrap.classList.add('revealed'); };
    const conceal = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (!wrap.matches(':hover') && !q('.ub-shmenu.ub-dockmenu', S.el.popups)) wrap.classList.remove('revealed'); }, 600); };
    wrap.addEventListener('pointerenter', reveal);
    wrap.addEventListener('pointerleave', conceal);
    S.slisten(S.root, 'pointermove', e => {
      if (!S.set.dockAutohide || !S.el.session) return;
      const r = S.root.getBoundingClientRect(), sc = OSSim.screen.scale;
      const x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc, W = r.width / sc, H = r.height / sc;
      const p = S.set.dockPos;
      if ((p === 'left' && x <= 2) || (p === 'right' && x >= W - 3) || (p === 'bottom' && y >= H - 3)) reveal();
    });

    dock.addEventListener('click', e => {
      const it = e.target.closest('.ub-dock-item');
      if (!it) return;
      const id = it.getAttribute('data-app');
      if (id === '@apps') { S.overview.toggle('apps'); return; }
      if (id === '@trash') { NS.launch(S, 'files', { path: 'trash:///' }); return; }
      const wins = S.wm.list().filter(w => w.app === id);
      if (!wins.length) { NS.launch(S, id); return; }
      // 已运行：聚焦 / 最小化 / 轮换（Ubuntu Dock 默认"聚焦或显示预览"）
      const cur = wins.filter(w => (w.data.ws || 0) === S.ws.active || w.data.sticky);
      const act = S.wm.active();
      const mode = S.set.dockClick || 'focus';
      if (mode === 'previews' && wins.length > 1) { showWinPreviews(S, it, id); return; }
      if (mode === 'minimize' && act && act.app === id && cur.length > 1) { cur.forEach(w => w.minimize()); return; }
      if (act && act.app === id && cur.length <= 1) { act.minimize(); return; }
      if (act && act.app === id && cur.length > 1) { showWinPreviews(S, it, id); return; }
      const target = (cur.length ? cur : wins).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
      if ((target.data.ws || 0) !== S.ws.active && !target.data.sticky) NS.switchWs(S, target.data.ws);
      if (target.state === 'min') target.restore(); else target.focus();
      if (S.overview.isOpen) S.overview.close();
    });
    // 滚动操作：在窗口间循环
    let wheelAt = 0;
    dock.addEventListener('wheel', e => {
      if (S.set.dockScroll !== 'cycle') return;
      const it = e.target.closest('.ub-dock-item'); if (!it) return;
      const ws = S.wm.list().filter(w => w.app === it.getAttribute('data-app'));
      if (!ws.length) return;
      e.preventDefault();
      if (Date.now() - wheelAt < 250) return; wheelAt = Date.now();
      ws.sort((a, b) => a.id < b.id ? -1 : 1);
      const act = S.wm.active(), i = ws.indexOf(act), nx = ws[(i + (e.deltaY > 0 ? 1 : -1) + ws.length) % ws.length];
      if ((nx.data.ws || 0) !== S.ws.active && !nx.data.sticky) NS.switchWs(S, nx.data.ws);
      if (nx.state === 'min') nx.restore(); else nx.focus();
    }, { passive: false });
    dock.addEventListener('auxclick', e => { if (e.button === 1) { const it = e.target.closest('.ub-dock-item'); if (it && it.getAttribute('data-app')[0] !== '@') NS.launch(S, it.getAttribute('data-app'), { fresh: true }); } });
    dock.addEventListener('contextmenu', e => {
      const it = e.target.closest('.ub-dock-item');
      if (!it) return;
      e.preventDefault();
      dockMenu(S, it);
    });
    // 悬停提示
    let tip = null;
    dock.addEventListener('pointerover', e => {
      const it = e.target.closest('.ub-dock-item');
      if (!it || it.contains(e.relatedTarget)) return;
      if (tip) tip.remove();
      tip = h('<div class="ub-dock-tip">' + esc(it.getAttribute('data-name')) + '</div>');
      S.el.popups.appendChild(tip);
      const r = it.getBoundingClientRect(), pr = S.root.getBoundingClientRect(), sc = OSSim.screen.scale;
      const p = S.set.dockPos;
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let x, y;
      if (p === 'left') { x = (r.right - pr.left) / sc + 8; y = (r.top - pr.top) / sc + r.height / sc / 2 - th / 2; }
      else if (p === 'right') { x = (r.left - pr.left) / sc - tw - 8; y = (r.top - pr.top) / sc + r.height / sc / 2 - th / 2; }
      else { x = (r.left - pr.left) / sc + r.width / sc / 2 - tw / 2; y = (r.top - pr.top) / sc - th - 8; }
      tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
      requestAnimationFrame(() => tip && tip.classList.add('show'));
    });
    dock.addEventListener('pointerout', e => { const it = e.target.closest('.ub-dock-item'); if (it && !it.contains(e.relatedTarget) && tip) { tip.remove(); tip = null; } });
    dock.addEventListener('pointerdown', () => { if (tip) { tip.remove(); tip = null; } });
    S.son('session-end', () => { if (tip) tip.remove(); });
    // 拖动收藏图标重新排序
    let dragId = null;
    dock.addEventListener('dragstart', e => { const it = e.target.closest('.ub-dock-item.fav'); if (!it) return e.preventDefault(); dragId = it.getAttribute('data-app'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) {} it.classList.add('dragging'); });
    dock.addEventListener('dragend', () => { dragId = null; qa('.dragging', dock).forEach(x => x.classList.remove('dragging')); });
    dock.addEventListener('dragover', e => { if (dragId) e.preventDefault(); });
    dock.addEventListener('drop', e => {
      if (!dragId) return;
      e.preventDefault();
      const it = e.target.closest('.ub-dock-item.fav');
      if (!it || it.getAttribute('data-app') === dragId) return;
      const fav = S.set.fav.filter(x => x !== dragId);
      fav.splice(fav.indexOf(it.getAttribute('data-app')), 0, dragId);
      S.setOpt('fav', fav);
    });
  }

  function renderDock(S) {
    const dock = S.el.dock;
    if (!dock || !S.wm) return;
    const wins = S.wm.list();
    const act = S.wm.active();
    const running = {};
    wins.forEach(w => { running[w.app] = (running[w.app] || 0) + 1; });
    const favs = S.set.fav.filter(id => NS.apps[id] || (NS.isStoreId(id) && NS.storeInstalled().includes(id)));
    const extra = Object.keys(running).filter(id => !favs.includes(id));
    const item = (id, fav) => {
      const app = NS.appDef(id) || { name: id, icon: '' };
      const n = Math.min(running[id] || 0, 4);
      return '<div class="ub-dock-item' + (fav ? ' fav' : '') + (n ? ' running' : '') + (act && act.app === id ? ' focused' : '') + '" data-app="' + esc(id) + '" data-name="' + esc(app.name) + '"' + (fav ? ' draggable="true"' : '') + '>' +
        '<div class="ub-dock-btn">' + ui.appImg(app.icon) + '</div>' +
        '<div class="ub-dock-dots">' + '<i></i>'.repeat(n) + '</div></div>';
    };
    let html = '<div class="ub-dock-apps">' + favs.map(id => item(id, true)).join('') + extra.map(id => item(id, false)).join('') + '</div>';
    html += '<div class="ub-dock-end">';
    if (S.set.dockTrash) {
      const full = S.trashCount() > 0;
      html += '<div class="ub-dock-sep"></div><div class="ub-dock-item trash" data-app="@trash" data-name="回收站"><div class="ub-dock-btn"><img class="ub-appic" src="' + ui.base + 'places/' + (full ? 'user-trash-full' : 'user-trash') + '.png"></div><div class="ub-dock-dots"></div></div>';
    }
    html += '<div class="ub-dock-item showapps' + (S.overview && S.overview.mode === 'apps' ? ' checked' : '') + '" data-app="@apps" data-name="显示应用"><div class="ub-dock-btn"><span class="ub-showapps-ic"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div><div class="ub-dock-dots"></div></div>';
    html += '</div>';
    dock.innerHTML = html;
    // 图标过多时自动缩小（dash-to-dock 行为）
    const n = dock.querySelectorAll('.ub-dock-item').length + (S.set.dockTrash ? .4 : 0);
    const len = S.set.dockPos === 'bottom' ? S.ctx.screen.w : S.ctx.screen.h - S.PANEL_H;
    const size = S.set.dockSize, need = n * (size + 12) + 24;
    if (need > len) dock.style.setProperty('--dock-icon', Math.max(16, Math.floor((len - 24) / n) - 12) + 'px');
    else dock.style.removeProperty('--dock-icon');
  }
  NS.renderDock = renderDock;

  function dockMenu(S, it) {
    const id = it.getAttribute('data-app');
    const pos = { anchor: it, side: S.set.dockPos === 'left' ? 'right' : S.set.dockPos === 'right' ? 'left' : 'top', align: 'center', gap: 6 };
    if (id === '@apps') return;
    if (id === '@trash') {
      ui.menu([{ label: '打开', action: () => NS.launch(S, 'files', { path: 'trash:///' }) }, { sep: true }, { label: '清空回收站…', disabled: !S.trashCount(), action: () => confirmEmptyTrash(S) }], pos, { shell: true, cls: 'ub-dockmenu', minY: S.PANEL_H + 4 });
      return;
    }
    const app = NS.appDef(id);
    if (!app) return;
    const wins = S.wm.list().filter(w => w.app === id);
    const fav = S.set.fav.includes(id);
    const items = [];
    if (wins.length) {
      items.push({ header: '所有窗口' });
      wins.forEach(w => items.push({ label: w.title || app.name, action: () => { if ((w.data.ws || 0) !== S.ws.active) NS.switchWs(S, w.data.ws); w.state === 'min' ? w.restore() : w.focus(); } }));
      items.push({ sep: true });
    }
    if (!app.single || !wins.length) items.push({ label: '新建窗口', action: () => NS.launch(S, id, { fresh: true }) });
    if (app.actions) app.actions.filter(a => a.label !== '新建窗口').forEach(a => items.push({ label: a.label, action: () => NS.launch(S, id, a.opts) }));
    items.push({ sep: true });
    items.push({ label: fav ? '从程序坞中取消固定' : '固定到程序坞', action: () => S.setOpt('fav', fav ? S.set.fav.filter(x => x !== id) : S.set.fav.concat(id)) });
    items.push({ label: '应用详情', action: () => NS.launch(S, 'app-center', { app: id }) });
    if (wins.length) { items.push({ sep: true }); items.push({ label: wins.length > 1 ? '退出 ' + wins.length + ' 个窗口' : '退出', action: () => wins.forEach(w => w.close()) }); }
    ui.menu(items, pos, { shell: true, cls: 'ub-dockmenu', minY: S.PANEL_H + 4 });
  }

  function showWinPreviews(S, it, id) {
    const wins = S.wm.list().filter(w => w.app === id);
    const pos = { anchor: it, side: S.set.dockPos === 'left' ? 'right' : S.set.dockPos === 'right' ? 'left' : 'top', align: 'center', gap: 6 };
    ui.menu(wins.map(w => ({ label: w.title, icon: ui.appImg((NS.appDef(id) || {}).icon, 'ub-menu-appic'), action: () => { if ((w.data.ws || 0) !== S.ws.active) NS.switchWs(S, w.data.ws); w.state === 'min' ? w.restore() : w.focus(); } })), pos, { shell: true, cls: 'ub-dockmenu', minY: S.PANEL_H + 4 });
  }

  function confirmEmptyTrash(S) {
    return ui.alert({ title: '清空回收站？', body: '回收站中的所有项目将被永久删除。', buttons: [{ id: 'cancel', label: '取消' }, { id: 'empty', label: '清空回收站', style: 'destructive' }] })
      .then(id => { if (id === 'empty') { S.emptyTrash(); S.emit('trash'); } });
  }
  NS.confirmEmptyTrash = confirmEmptyTrash;

  /* ================================================================
     桌面图标（DING 风格）
     ================================================================ */
  function buildDesktop(S) {
    const desk = S.el.desktop;
    const fs = S.fs;
    const deskDir = NS.HOME + '/桌面';
    let sel = new Set();
    const SIZES = { small: 76, standard: 96, large: 116, tiny: 64 };
    function items() {
      const out = [];
      if (S.set.desktopHome) out.push({ key: '@home', name: S.user.name, icon: ui.folderIcon('__home'), open: () => NS.launch(S, 'files', { path: NS.HOME }) });
      if (S.set.desktopTrash) out.push({ key: '@trash', name: '回收站', icon: ui.base + 'places/' + (S.trashCount() ? 'user-trash-full' : 'user-trash') + '.png', open: () => NS.launch(S, 'files', { path: 'trash:///' }) });
      try {
        const srt = S.set.iconSort || 'name';
        // 按名称：文件夹在前，其次应用启动器（按显示名），最后其它文件
        const rows = fs.list(deskDir).map(st => ({ st, L: NS.launcherInfo(fs, st) }));
        const grp = r => r.st.isDir ? 0 : r.L ? 1 : 2, nm = r => r.L ? r.L.name : r.st.name;
        rows.sort((a, b) => srt === 'mtime' ? (b.st.mtime || 0) - (a.st.mtime || 0) : srt === 'size' ? (b.st.size || 0) - (a.st.size || 0) : (grp(a) - grp(b)) || nm(a).localeCompare(nm(b), 'zh-CN')).forEach(({ st, L }) => {
          if (L) { out.push({ key: st.path, name: L.name, icon: ui.appIconUrl(L.app.icon), st, launcher: L, open: () => NS.launch(S, L.id) }); return; }
          let icon = ui.fileIconUrl(st, { home: NS.HOME });
          if (/^image\//.test(st.mime)) { try { icon = NS.imageSrc(fs.read(st.path)) || icon; } catch (e) {} }
          out.push({ key: st.path, name: st.name, icon, st, thumb: /^image\//.test(st.mime), open: () => S.openFile(st.path) });
        });
      } catch (e) {}
      return out;
    }
    function render() {
      if (!S.set.desktopIcons) { desk.innerHTML = ''; return; }
      const wa = S.workArea();
      const cw = SIZES[S.set.desktopIconSize] || 96, ch = cw + 22;
      const rows = Math.max(1, Math.floor((wa.h - 16) / ch)), cols = Math.max(1, Math.floor((wa.w - 16) / cw));
      const corner = S.set.newIconPos || 'tl', right = corner[1] === 'r', bottom = corner[0] === 'b';
      const slot = k => { const cc = Math.floor(k / rows), rr = k % rows; return { c: right ? Math.max(0, cols - 1 - cc) : cc, r: bottom ? rows - 1 - rr : rr }; };
      const used = new Set();
      const pos = S.set.iconPos || {};
      const list = items();
      let html = '';
      let auto = 0;
      list.forEach(it => {
        let p = pos[it.key];
        if (!p || used.has(p.c + ',' + p.r)) {
          while (auto < rows * cols * 2 && used.has(slot(auto).c + ',' + slot(auto).r)) auto++;
          p = slot(auto); auto++;
        }
        used.add(p.c + ',' + p.r);
        const x = wa.x + 8 + p.c * cw, y = wa.y + 8 + p.r * ch;
        html += '<div class="ub-dicon' + (sel.has(it.key) ? ' sel' : '') + '" data-key="' + esc(it.key) + '" style="left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px">' +
          '<div class="ub-dicon-img' + (it.thumb ? ' thumb' : '') + '"><img src="' + it.icon + '" draggable="false"></div><div class="ub-dicon-label">' + esc(it.name) + '</div></div>';
      });
      desk.innerHTML = html + '<div class="ub-rubber"></div>';
      desk.style.setProperty('--dicon', cw + 'px');
      S._deskItems = list;
    }
    render();
    S.renderDesktop = render;
    const reRender = OSSim.u.debounce(render, 60);
    S.son('resize', reRender);
    ['desktopIcons', 'desktopIconSize', 'desktopHome', 'desktopTrash', 'newIconPos', 'iconSort', 'dockPos', 'dockSize', 'dockAutohide', 'accent'].forEach(k => S.son('set:' + k, reRender));
    S.son('trash', reRender);
    const offFs = fs.on('change', ev => { if ((ev.path || '').indexOf(deskDir) === 0 || (ev.path2 || '').indexOf(deskDir) === 0 || (ev.path || '').indexOf(S.trashDir) === 0 || (ev.path2 || '').indexOf(S.trashDir) === 0) { reRender(); renderDock(S); } });
    S.sessionOn.push(offFs);

    const find = key => (S._deskItems || []).find(i => i.key === key);
    const setSel = keys => { sel = new Set(keys); qa('.ub-dicon', desk).forEach(d => d.classList.toggle('sel', sel.has(d.getAttribute('data-key')))); };

    desk.addEventListener('dblclick', e => { const d = e.target.closest('.ub-dicon'); if (d) { const it = find(d.getAttribute('data-key')); it && it.open(); } });
    // 拖动图标 / 框选
    desk.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      ui.closeMenus();
      const d = e.target.closest('.ub-dicon');
      const sc = OSSim.screen.scale, r0 = desk.getBoundingClientRect();
      const px = ev => ({ x: (ev.clientX - r0.left) / sc, y: (ev.clientY - r0.top) / sc });
      const start = px(e);
      if (d) {
        const key = d.getAttribute('data-key');
        if (e.ctrlKey) { sel.has(key) ? sel.delete(key) : sel.add(key); setSel([...sel]); return; }
        if (!sel.has(key)) setSel([key]);
        const els = qa('.ub-dicon.sel', desk).map(x => ({ el: x, x: parseFloat(x.style.left), y: parseFloat(x.style.top) }));
        let moved = false;
        const mv = ev => {
          const p = px(ev), dx = p.x - start.x, dy = p.y - start.y;
          if (!moved && Math.hypot(dx, dy) < 4) return;
          moved = true;
          els.forEach(o => { o.el.style.left = (o.x + dx) + 'px'; o.el.style.top = (o.y + dy) + 'px'; o.el.classList.add('dragging'); });
        };
        const up = () => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          if (!moved) return;
          const wa = S.workArea(), cw = SIZES[S.set.desktopIconSize] || 96, ch = cw + 22;
          const pos = Object.assign({}, S.set.iconPos);
          els.forEach(o => {
            const c = Math.max(0, Math.round((parseFloat(o.el.style.left) - wa.x - 8) / cw));
            const r = Math.max(0, Math.min(Math.floor((wa.h - 16) / ch) - 1, Math.round((parseFloat(o.el.style.top) - wa.y - 8) / ch)));
            pos[o.el.getAttribute('data-key')] = { c, r };
          });
          S.setOpt('iconPos', pos);
          render();
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        return;
      }
      if (e.target !== desk && !e.target.classList.contains('ub-rubber')) return;
      setSel([]);
      const rb = q('.ub-rubber', desk);
      const mv = ev => {
        const p = px(ev);
        const x = Math.min(p.x, start.x), y = Math.min(p.y, start.y), w = Math.abs(p.x - start.x), hh = Math.abs(p.y - start.y);
        Object.assign(rb.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px', display: 'block' });
        const keys = [];
        qa('.ub-dicon', desk).forEach(di => {
          const l = parseFloat(di.style.left), t = parseFloat(di.style.top), dw = di.offsetWidth, dh = di.offsetHeight;
          if (l < x + w && l + dw > x && t < y + hh && t + dh > y) keys.push(di.getAttribute('data-key'));
        });
        setSel(keys);
      };
      const up = () => { rb.style.display = 'none'; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    desk.addEventListener('contextmenu', e => {
      e.preventDefault();
      const d = e.target.closest('.ub-dicon');
      const pos = ptIn(S, e);
      if (d) {
        const key = d.getAttribute('data-key');
        if (!sel.has(key)) setSel([key]);
        const it = find(key);
        if (key === '@home') return ui.menu([{ label: '打开', action: it.open }, { label: '在终端中打开', action: () => NS.launch(S, 'terminal', { cwd: NS.HOME }) }, { sep: true }, { label: '属性', action: () => NS.launch(S, 'files', { path: NS.HOME, props: NS.HOME }) }], pos);
        if (key === '@trash') return ui.menu([{ label: '打开', action: it.open }, { sep: true }, { label: '清空回收站', disabled: !S.trashCount(), action: () => confirmEmptyTrash(S) }], pos);
        const keys = [...sel].filter(k => k[0] !== '@');
        const one = keys.length === 1 ? find(keys[0]) : null;
        const items = [];
        if (one) {
          items.push({ label: '打开', action: one.open });
          if (one.st && !one.st.isDir && (one.launcher || NS.appForFile(one.st) !== 'text-editor')) items.push({ label: '用 文本编辑器 打开', action: () => NS.launch(S, 'text-editor', { path: one.st.path }) });
          if (one.st && one.st.isDir) items.push({ label: '在终端中打开', action: () => NS.launch(S, 'terminal', { cwd: one.st.path }) });
          items.push({ sep: true });
        }
        items.push({ label: '剪切', accel: 'Ctrl+X', action: () => { S.clip = { op: 'cut', paths: keys }; } });
        items.push({ label: '复制', accel: 'Ctrl+C', action: () => { S.clip = { op: 'copy', paths: keys }; } });
        if (one) items.push({ label: '重命名…', accel: 'F2', action: () => renameDesk(S, one.st) });
        items.push({ sep: true });
        items.push({ label: '移到回收站', accel: 'Delete', danger: false, action: () => { S.trash(keys); S.emit('trash'); } });
        if (one && one.st && /^image\//.test(one.st.mime)) { items.push({ sep: true }); items.push({ label: '设为背景', action: () => S.setOpt('wallpaperFile', one.st.path) }); }
        items.push({ sep: true });
        items.push({ label: '在文件中显示', action: () => NS.launch(S, 'files', { path: deskDir, select: keys[0] }) });
        items.push({ label: '属性', action: () => NS.launch(S, 'files', { path: deskDir, props: keys[0] }) });
        ui.menu(items, pos);
        return;
      }
      setSel([]);
      const tpls = (() => { try { return fs.list(NS.HOME + '/模板').filter(s => !s.isDir); } catch (x) { return []; } })();
      ui.menu([
        { label: '新建文件夹', accel: 'Shift+Ctrl+N', action: () => newDeskFolder(S) },
        { label: '新建文档', submenu: tpls.length ? tpls.map(t => ({ label: t.name.replace(/\.[^.]+$/, ''), action: () => { const ext = t.ext ? '.' + t.ext : ''; const nm = fs.uniqueName(deskDir, t.name.replace(/\.[^.]+$/, ''), ext); fs.write(deskDir + '/' + nm, fs.read(t.path)); } })) : [{ label: '没有模板', disabled: true }] },
        { sep: true },
        { label: '粘贴', accel: 'Ctrl+V', disabled: !(S.clip && S.clip.paths && S.clip.paths.length), action: () => pasteInto(S, deskDir) },
        { label: '全选', accel: 'Ctrl+A', action: () => setSel(qa('.ub-dicon', desk).map(x => x.getAttribute('data-key'))) },
        { sep: true },
        { label: '排列图标', action: () => { S.setOpt('iconPos', {}); render(); } },
        { label: '排列方式', submenu: [['name', '按名称'], ['mtime', '按修改时间'], ['size', '按大小']].map(x => ({ label: x[1], radio: (S.set.iconSort || 'name') === x[0], action: () => { S.setOpt({ iconSort: x[0], iconPos: {} }); render(); } })) },
        { sep: true },
        { label: '在文件中显示桌面', action: () => NS.launch(S, 'files', { path: deskDir }) },
        { label: '在终端中打开', action: () => NS.launch(S, 'terminal', { cwd: deskDir }) },
        { sep: true },
        { label: '更换背景…', action: () => NS.launch(S, 'settings', { page: 'appearance' }) },
        { label: '桌面图标设置', action: () => NS.launch(S, 'settings', { page: 'ubuntu-desktop' }) },
        { label: '显示设置', action: () => NS.launch(S, 'settings', { page: 'display' }) }
      ], pos, { inlineSub: false });
    });
    S.slisten(document, 'keydown', e => {
      if (!S.el.session || S.wm.active() || document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (S.overview && S.overview.isOpen) return;
      const keys = [...sel].filter(k => k[0] !== '@');
      if (e.key === 'Delete' && keys.length) { S.trash(keys); S.emit('trash'); setSel([]); }
      else if (e.key === 'F2' && keys.length === 1) { const it = find(keys[0]); it && it.st && renameDesk(S, it.st); }
      else if (e.key === 'Enter' && sel.size === 1) { const it = find([...sel][0]); it && it.open(); }
      else if (e.ctrlKey && e.key.toLowerCase() === 'a') { e.preventDefault(); setSel(qa('.ub-dicon', desk).map(x => x.getAttribute('data-key'))); }
      else if (e.ctrlKey && e.key.toLowerCase() === 'c' && keys.length) S.clip = { op: 'copy', paths: keys };
      else if (e.ctrlKey && e.key.toLowerCase() === 'x' && keys.length) S.clip = { op: 'cut', paths: keys };
      else if (e.ctrlKey && e.key.toLowerCase() === 'v') pasteInto(S, deskDir);
    });
  }
  function newDeskFolder(S) {
    const dir = NS.HOME + '/桌面';
    ui.prompt({ title: '新建文件夹', value: S.fs.uniqueName(dir, '未命名文件夹'), okLabel: '创建' }).then(name => {
      if (!name) return;
      try { S.fs.mkdir(dir + '/' + name); } catch (e) { ui.alert({ title: '无法创建文件夹', body: e.code === 'EEXIST' ? '已存在同名的文件夹。' : e.message }); }
    });
  }
  function renameDesk(S, st) {
    const L = NS.launcherInfo(S.fs, st);
    if (L) {   // 启动器：改的是显示名称（Name=），文件名不变
      ui.prompt({ title: '重命名', value: L.name, okLabel: '重命名' }).then(name => {
        name = (name || '').trim();
        if (!name || name === L.name) return;
        const txt = String(S.fs.read(st.path));
        S.fs.write(st.path, /^Name=.*$/m.test(txt) ? txt.replace(/^Name=.*$/m, 'Name=' + name) : txt.replace(/^\[Desktop Entry\]$/m, '[Desktop Entry]\nName=' + name));
      });
      return;
    }
    ui.prompt({ title: st.isDir ? '重命名文件夹' : '重命名文件', value: st.name, okLabel: '重命名', selectBase: !st.isDir }).then(name => {
      if (!name || name === st.name) return;
      try { S.fs.mv(st.path, S.fs.dirname(st.path) + '/' + name); } catch (e) { ui.alert({ title: '无法重命名', body: e.code === 'EEXIST' ? '已存在名为“' + name + '”的文件。' : e.message }); }
    });
  }
  function pasteInto(S, dir) {
    const c = S.clip;
    if (!c || !c.paths || !c.paths.length) return;
    c.paths.forEach(p => {
      try {
        const st = S.fs.stat(p); if (!st) return;
        let name = st.name;
        if (S.fs.exists(dir + '/' + name)) {
          if (c.op === 'cut' && S.fs.dirname(p) === dir) return;
          const ext = st.isDir ? '' : (name.match(/(\.[^.]+)?$/) || [''])[0];
          name = S.fs.uniqueName(dir, name.slice(0, name.length - ext.length) + (c.op === 'copy' ? '（副本）' : ''), ext);
        }
        if (c.op === 'cut') S.fs.mv(p, dir + '/' + name); else S.fs.cp(p, dir + '/' + name, { recursive: true });
      } catch (e) { console.warn(e); }
    });
    if (c.op === 'cut') S.clip = { op: null, paths: [] };
  }
  NS.pasteInto = pasteInto;

  /* ================================================================
     通知
     ================================================================ */
  function notifyImpl(S, o) {
    S.notifs = S.notifs || [];
    const n = Object.assign({ id: Date.now() + Math.random(), time: Date.now() }, o);
    const aid = n.appId || (Object.values(NS.apps).find(a => a.name === n.app) || {}).id;
    if (aid && S.set.appNotif && S.set.appNotif[aid] === false) return n;
    S.notifs.unshift(n);
    S.emit('notifs');
    if (S.set.dnd || !S.el.session) return n;
    NS.audio && NS.audio.event('notify');
    const box = S.el.notifs;
    const icon = n.icon && n.icon.indexOf('png:') === 0 ? ui.appImg(n.icon.slice(4), 'ub-nt-icon') : n.icon ? '<span class="ub-nt-icon sym">' + ui.ic(n.icon) + '</span>' : ui.appImg('settings', 'ub-nt-icon');
    const el = h('<div class="ub-banner">' +
      '<div class="ub-nt-head">' + icon + '<span class="ub-nt-app">' + esc(n.app || '系统') + '</span><span class="ub-nt-time">现在</span>' +
      '<button class="ub-nt-x">' + ui.ic('window-close') + '</button></div>' +
      '<div class="ub-nt-title">' + esc(n.title || '') + '</div>' + (n.body ? '<div class="ub-nt-body">' + esc(n.body) + '</div>' : '') + '</div>');
    box.innerHTML = '';
    box.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    let t = setTimeout(hide, n.timeout || 5000);
    function hide() { clearTimeout(t); el.classList.remove('show'); el.classList.add('hide'); setTimeout(() => el.remove(), 300); }
    el.addEventListener('pointerenter', () => clearTimeout(t));
    el.addEventListener('pointerleave', () => { t = setTimeout(hide, 2000); });
    q('.ub-nt-x', el).addEventListener('click', e => { e.stopPropagation(); hide(); S.notifs = S.notifs.filter(x => x !== n); S.emit('notifs'); });
    el.addEventListener('click', () => { hide(); if (n.action) n.action(); S.notifs = S.notifs.filter(x => x !== n); S.emit('notifs'); });
    return n;
  }

  /* ================================================================
     按键
     ================================================================ */
  function onKey(S, e) {
    if (ui.onKey(e)) return;
    if (!S.el.session || S.locked) return;
    const k = e.key;
    S.kb = S.kb || {};
    if (k === 'Meta' || k === 'OS') { S.kb.down = true; S.kb.other = false; return; }
    if (S.kb.down) S.kb.other = true;
    const inField = e.target && (e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]'));
    if ((e.altKey && k === 'F1') || (e.metaKey && k.toLowerCase() === 's')) { e.preventDefault(); S.overview.toggle('windows'); return; }
    if (e.metaKey && k.toLowerCase() === 'a') { e.preventDefault(); S.overview.toggle('apps'); return; }
    if (e.ctrlKey && e.altKey && k.toLowerCase() === 't') { e.preventDefault(); NS.launch(S, 'terminal', { fresh: true }); return; }
    if ((e.metaKey && k.toLowerCase() === 'l') || (e.ctrlKey && e.altKey && k.toLowerCase() === 'l')) { e.preventDefault(); NS.screens.lock(S); return; }
    if (e.ctrlKey && e.altKey && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); NS.switchWs(S, S.ws.active + (k === 'ArrowLeft' ? -1 : 1)); return; }
    if (e.metaKey && (k === 'PageUp' || k === 'PageDown')) { e.preventDefault(); NS.switchWs(S, S.ws.active + (k === 'PageUp' ? -1 : 1)); return; }
    if (e.metaKey && k.toLowerCase() === 'd') { e.preventDefault(); S.wm.toggleDesktop(); return; }
    if (k === 'PrintScreen' || k === 'Print') { e.preventDefault(); S.screenshot(e.altKey ? 'window' : e.shiftKey ? 'screen' : 'ui'); return; }
    if (e.ctrlKey && e.altKey && (k === 'Delete' || k === 'Del')) { e.preventDefault(); NS.screens.endSessionDialog(S, 'logout'); return; }
    if (e.altKey && k === 'F4') { const w = S.wm.active(); if (w) { e.preventDefault(); w.close(); } return; }
    if (e.metaKey && k === 'ArrowUp') { const w = S.wm.active(); if (w) { e.preventDefault(); w.maximize(); } return; }
    if (e.metaKey && k === 'ArrowDown') { const w = S.wm.active(); if (w) { e.preventDefault(); w.state === 'max' ? w.unmaximize() : w.minimize(); } return; }
    if (e.metaKey && k.toLowerCase() === 'v') { e.preventDefault(); S.panel && S.panel.openCalendar(); return; }
    if (S.overview.isOpen) { S.overview.key(e, inField); return; }
  }
  function onKeyUp(S, e) {
    if (e.key === 'Meta' || e.key === 'OS') {
      if (S.kb && S.kb.down && !S.kb.other && S.el.session && !S.locked) S.overview.toggle('windows');
      if (S.kb) S.kb.down = false;
    }
  }

  /* 商店应用：安装 / 卸载（应用中心与终端 snap/apt 共用） */
  function storeHelpers(S) {
    const SA = OSSim.storeApps;
    if (!SA) return;
    const off = SA.on('change', e => { if (e.os !== NS.OS_ID) return; if (!e.installed) { const id = 'sa:' + e.id; if (S.wm) S.wm.findAll(id).forEach(w => w.close(true)); if (S.set.fav.includes(id)) S.setOpt('fav', S.set.fav.filter(x => x !== id)); } S.emit('storeapps', e); });
    S.ctx.cleanup(off);
    S.installStoreApp = function (sid, o) {
      o = o || {};
      const a = SA.get(sid); if (!a) return Promise.reject(new Error('未知应用'));
      return Promise.resolve(SA.install(NS.OS_ID, sid)).then(() => {
        if (!o.quiet) S.notify({ app: '应用中心', icon: 'png:app-center', appId: 'app-center', title: '已安装“' + a.name + '”', body: '可以在应用网格中找到它。', action: () => S.launch('sa:' + sid) });
      });
    };
    S.uninstallStoreApp = function (sid) { SA.uninstall(NS.OS_ID, sid); };
  }

  /* 把实现挂到 S（在 mount 中调用） */
  const _mount = NS.mount;
  NS.mount = async function (root, ctx) {
    const p = _mount(root, ctx);
    const S = NS._S;
    S.launch = (id, o) => NS.launch(S, id, o);
    S.notify = o => notifyImpl(S, o);
    S.screenshot = (m, w) => NS.screenshot(S, m || 'ui', w);
    S.switchWs = (i, o) => NS.switchWs(S, i, o);
    fileHelpers(S);
    storeHelpers(S);
    NS.audio.init(S);
    return p;
  };
})();
