/* ===========================================================
   macOS 应用 · 虚拟机（Sonoma 风格原创界面；用 OSSim.vm 在窗口里启动另一个系统，可层层嵌套）
   打开就是"选择要启动的系统"：10 张系统卡片，点一下立即开机，没有新建向导。
   运行中工具栏：返回（关掉虚拟机回到列表）· 系统名 + "第 N 层" · 重新启动 · 关机 · 全屏幕/退出全屏幕；窗口标题"虚拟机 - Windows 11"。
   客户机自己关机 → 回到列表；客户机回选择页 → 留在虚拟机里显示它的系统选择页。
   工具栏"快速启动"开关（跳过开机画面和登录）；"更多"菜单：抹掉某个系统的虚拟硬盘。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;

  /* ---------- 各系统标志（原创几何重绘，100×100；不含任何厂商原图） ---------- */
  let lgSeq = 0;
  const APPLE = 'M50 35.5c-4.6-3.6-10.3-4.9-16-3.3C24 35 19.4 44.5 20.6 55.6 21.8 67 28.6 80.5 37.4 84.3c4.3 1.9 7.4-.6 12.6-.6s8.3 2.5 12.6.6c5.4-2.3 10-8.4 13.1-15.4-6.3-2.9-10-9-9.6-15.9.3-5.4 3.2-9.9 7.5-12.6-3.6-4.8-8.7-7.3-14.4-7.4-3.3-.1-6.6 1.1-9.2 2.5zM50.6 31.6c-.3-7.7 5.4-14.9 13-15.8.7 7.9-5.4 15.1-13 15.8z';
  function logo(os, size) {
    const u = 'mxvl' + (++lgSeq), s = size || 64;
    let b = '';
    const pane = (x, y, w, hh, a, fill) => '<path d="M' + x + ' ' + y + 'C' + (x + w * .35) + ' ' + (y - a) + ' ' + (x + w * .65) + ' ' + (y + a) + ' ' + (x + w) + ' ' + y + 'V' + (y + hh) + 'C' + (x + w * .65) + ' ' + (y + hh + a) + ' ' + (x + w * .35) + ' ' + (y + hh - a) + ' ' + x + ' ' + (y + hh) + 'Z" fill="' + fill + '"/>';
    const flag = (ox, oy, k) => '<g transform="translate(' + ox + ' ' + oy + ') scale(' + k + ')">' +
      pane(0, 4, 30, 28, 3, '#f35325') + pane(33, 0, 30, 28, 3, '#81bc06') + pane(0, 35, 30, 28, 3, '#05a6f0') + pane(33, 31, 30, 28, 3, '#ffba08') + '</g>';
    if (os === 'xp') b = '<g transform="rotate(-6 50 50)">' + flag(18, 19, 1) + '</g>';
    else if (os === 'win7') b = '<defs><radialGradient id="' + u + 'o" cx=".5" cy=".38" r=".62"><stop offset="0" stop-color="#3f8de0"/><stop offset=".7" stop-color="#11407f"/><stop offset="1" stop-color="#082652"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="44" fill="url(#' + u + 'o)"/><circle cx="50" cy="50" r="43" fill="none" stroke="#9fd0ff" stroke-opacity=".55" stroke-width="2"/>' + flag(29, 30, .66) +
      '<ellipse cx="50" cy="29" rx="31" ry="17" fill="#fff" opacity=".22"/>';
    else if (os === 'win10') b = '<defs><linearGradient id="' + u + 'w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a9bff"/><stop offset="1" stop-color="#0063c4"/></linearGradient></defs><g fill="url(#' + u + 'w)">' +
      '<path d="M14 24 46 18.7V48.5H14Z"/><path d="M50 18 86 12V48.5H50Z"/><path d="M14 51.5H46V81.3L14 76Z"/><path d="M50 51.5H86V88L50 82Z"/></g>';
    else if (os === 'win11') b = '<defs><linearGradient id="' + u + 'w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#62c4ff"/><stop offset="1" stop-color="#0a64d6"/></linearGradient></defs><g fill="url(#' + u + 'w)">' +
      '<rect x="15" y="15" width="33" height="33" rx="2"/><rect x="52" y="15" width="33" height="33" rx="2"/><rect x="15" y="52" width="33" height="33" rx="2"/><rect x="52" y="52" width="33" height="33" rx="2"/></g>';
    else if (os === 'ubuntu') {
      const heads = [180, 60, -60].map(a => [50 + 24.6 * Math.cos(a * Math.PI / 180), 50 - 24.6 * Math.sin(a * Math.PI / 180)]);
      b = '<defs><mask id="' + u + 'm"><rect width="100" height="100" fill="#fff"/>' + heads.map(p => '<circle cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="8.4" fill="#000"/>').join('') + '</mask></defs>' +
        '<circle cx="50" cy="50" r="44" fill="#e95420"/><circle cx="50" cy="50" r="17.6" fill="none" stroke="#fff" stroke-width="5.4" mask="url(#' + u + 'm)"/>' +
        heads.map(p => '<circle cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="5.9" fill="#fff"/>').join('');
    } else if (os === 'chromeos') {
      const P = a => [50 + 42 * Math.cos(a * Math.PI / 180), 50 + 42 * Math.sin(a * Math.PI / 180)].map(v => v.toFixed(2)).join(' ');
      const sec = (a1, a2, c) => '<path d="M50 50L' + P(a1) + 'A42 42 0 0 1 ' + P(a2) + 'Z" fill="' + c + '"/>';
      b = sec(210, 330, '#ea4335') + sec(330, 450, '#fbbc04') + sec(90, 210, '#34a853') + '<circle cx="50" cy="50" r="19" fill="#fff"/><circle cx="50" cy="50" r="14.5" fill="#1a73e8"/>';
    } else if (os === 'macos') b = '<defs><linearGradient id="' + u + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aeaeb2"/><stop offset="1" stop-color="#58585d"/></linearGradient></defs><path d="' + APPLE + '" fill="url(#' + u + 'a)"/>';
    else if (os === 'ios' || os === 'ipados') {
      const tab = os === 'ipados';
      const R = tab ? [14, 22, 72, 56, 8] : [30, 10, 40, 80, 10], I = tab ? [18, 26, 64, 48, 4.5] : [33, 13, 34, 74, 7.5];
      const g = tab ? ['#ffb36b', '#ff6fa8', '#7a6bff'] : ['#5ec8ff', '#5a7bff', '#c45cf0'];
      const apps = [];
      const cols = tab ? 5 : 3, rows = tab ? 3 : 4, aw = tab ? 7 : 6.4, gx = (I[2] - cols * aw) / (cols + 1), gy = tab ? 6 : 6.5, y0 = I[1] + (tab ? 8 : 12);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) apps.push('<rect x="' + (I[0] + gx + c * (aw + gx)).toFixed(2) + '" y="' + (y0 + r * (aw + gy)).toFixed(2) + '" width="' + aw + '" height="' + aw + '" rx="1.8" fill="#fff" opacity=".88"/>');
      b = '<defs><linearGradient id="' + u + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".55" stop-color="' + g[1] + '"/><stop offset="1" stop-color="' + g[2] + '"/></linearGradient></defs>' +
        '<rect x="' + R[0] + '" y="' + R[1] + '" width="' + R[2] + '" height="' + R[3] + '" rx="' + R[4] + '" fill="#2c2c2e"/>' +
        '<rect x="' + I[0] + '" y="' + I[1] + '" width="' + I[2] + '" height="' + I[3] + '" rx="' + I[4] + '" fill="url(#' + u + 's)"/>' + apps.join('') +
        (tab ? '' : '<rect x="44" y="15.5" width="12" height="3.6" rx="1.8" fill="#000"/>');
    } else if (os === 'android') b = '<g stroke="#3ddc84" stroke-width="4" stroke-linecap="round"><path d="M35 34 28 23"/><path d="M65 34 72 23"/></g>' +
      '<path d="M20 70a30 30 0 0 1 60 0Z" fill="#3ddc84"/><circle cx="38" cy="56" r="3.6" fill="#202124"/><circle cx="62" cy="56" r="3.6" fill="#202124"/>';
    else b = '<rect x="14" y="20" width="72" height="50" rx="6" fill="#8e8e93"/><rect x="40" y="74" width="20" height="6" fill="#8e8e93"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + s + '" height="' + s + '">' + b + '</svg>';
  }

  const TINT = { xp: '#2463c9', win7: '#1a5aa8', win10: '#0078d4', win11: '#0067c0', ubuntu: '#e95420', chromeos: '#1a73e8', macos: '#8e8e93', ios: '#5a7bff', ipados: '#ff6fa8', android: '#2ea866' };
  const FORM = { desktop: '电脑', phone: '手机', tablet: '平板' };
  const short = s => String(s.name || s.id).replace(/^Microsoft\s+/, '');
  /* 工具栏小图标（16×16，SF Symbols 风格自绘） */
  const G = {
    power: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.8v5.6"/><path d="M4.7 3.9a5.4 5.4 0 1 0 6.6 0"/></svg>',
    full: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5v-4h4M2.5 2.5 6.6 6.6M13.5 9.5v4h-4M13.5 13.5 9.4 9.4"/></svg>',
    unfull: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 2.5v4h-4M6.5 6.5 2.4 2.4M9.5 13.5v-4h4M9.5 9.5l4.1 4.1"/></svg>',
    layers: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 2 1.8 5.3 8 8.6l6.2-3.3Z"/><path d="m1.8 8.2 6.2 3.3 6.2-3.3M1.8 11l6.2 3.3 6.2-3.3"/></svg>'
  };

  NS.customIcons = NS.customIcons || {};
  NS.customIcons['vm-app'] = s => '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 100 100"><defs><linearGradient id="vmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d3a8c"/><stop offset="1" stop-color="#151b45"/></linearGradient><linearGradient id="vms" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ac8fa"/><stop offset="1" stop-color="#af52de"/></linearGradient></defs>' +
    '<g style="filter:drop-shadow(0 1.2px 1.6px rgba(0,0,0,.3))"><rect x="9.8" y="9.8" width="80.4" height="80.4" rx="18" fill="url(#vmg)"/><rect x="21" y="27" width="58" height="38" rx="4" fill="#0b0f2a" stroke="#8e9bd8" stroke-width="2"/><rect x="25" y="31" width="50" height="30" rx="2" fill="url(#vms)"/>' +
    '<rect x="33" y="37" width="34" height="19" rx="2" fill="#fff" opacity=".9"/><rect x="33" y="37" width="34" height="4" rx="2" fill="#d0d4f0"/><circle cx="35.5" cy="39" r=".9" fill="#ff5f57"/><circle cx="38.3" cy="39" r=".9" fill="#febc2e"/><circle cx="41.1" cy="39" r=".9" fill="#28c840"/>' +
    '<path d="M42 65h16l3 8H39Z" fill="#8e9bd8"/><rect x="34" y="72" width="32" height="3" rx="1.5" fill="#8e9bd8"/></g></svg>';

  NS.defineApp({
    id: 'vm', name: '虚拟机', icon: 'vm-app', bundle: '虚拟机.app', procName: 'Virtual Machine', keywords: 'vm virtual machine 虚拟机 xuniji 套娃 模拟器 utm parallels hyper-v boxes',
    titlebar: 'toolbar', w: 1024, h: 720, minW: 640, minH: 440, single: true, cls: 'vm-win',
    about: { version: '2.0', build: 'BiliBiliOS', copyright: '在窗口里运行另一个系统，不限层数 · 界面复刻学习作品，与 Apple 无关' },
    menus(api, S) {
      const V = api.vm, on = !!(V && V.cur());
      return [
        { title: '文件', items: [{ label: '关闭窗口', key: '⌘W', disabled: !V, action: () => api.close() }] },
        S.stdEditMenu(),
        { title: '虚拟机', items: [
          { label: '返回系统列表', key: '⌘[', disabled: !on, action: () => V.back() },
          { label: '重新启动', key: '⇧⌘R', disabled: !on, action: () => V.restart() },
          { label: '关机', key: '⌘.', disabled: !on, action: () => V.off() },
          { label: V && V.isFull() ? '退出全屏幕' : '进入全屏幕', key: '⌃⌘F', disabled: !V, action: () => V.full() }, '-',
          { label: '快速启动（跳过开机画面和登录）', checked: !!(V && V.fast()), disabled: !V, action: () => V.toggleFast() },
          { label: '抹掉虚拟硬盘…', disabled: !V, action: () => V.wipe() }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, VM = OSSim.vm;
      const systems = () => VM.list();
      const layer = () => VM.depth + 1;
      let cur = null;      // { os, meta, vm, state:'on'|'menu' }
      let poll = null, noteTimer = null;
      body.classList.add('vm-x');
      body.innerHTML = '<div class="vm-pick"></div><div class="vm-stage"></div>';
      const pick = body.querySelector('.vm-pick'), stage = body.querySelector('.vm-stage');
      const fast = () => !!store.get('fast', false);
      const isFull = () => !!api.win.fullscreen;

      /* ---------- 系统列表 ---------- */
      function order() {
        const l = systems(), last = store.get('last', null), i = l.findIndex(s => s.id === last);
        if (i > 0) l.unshift(l.splice(i, 1)[0]);
        return l;
      }
      function paintPick() {
        const last = store.get('last', null);
        pick.innerHTML = '<div class="vm-in"><h1>选择要启动的系统</h1><p class="vm-lead">点一下就开机。虚拟机是一台全新的电脑，里面的文件和设置与这台 Mac 互不影响。</p>' +
          '<div class="vm-meta"><span class="vm-pill">' + G.layers + '开机后在第 ' + layer() + ' 层</span>' + (fast() ? '<span class="vm-pill">' + NS.symSvg('bolt', 12) + '快速启动</span>' : '') + '<span class="vm-note"></span></div>' +
          '<div class="vm-grid">' + order().map(s => '<button class="vm-card" data-os="' + esc(s.id) + '" style="--vm-tint:' + (TINT[s.id] || '#8e8e93') + '">' +
            '<span class="vm-art">' + logo(s.id, 64) + (s.id === last ? '<span class="vm-last">上次使用</span>' : '') + '</span>' +
            '<span class="vm-nm">' + esc(short(s)) + '</span><span class="vm-st">' + (FORM[s.form] || '电脑') + (s.sub ? ' · ' + esc(s.sub) : '') + '</span></button>').join('') +
          '</div></div>';
      }
      function note(t) {
        const n = pick.querySelector('.vm-note'); if (!n) return;
        n.textContent = t; n.classList.add('vm-show');
        clearTimeout(noteTimer); noteTimer = setTimeout(() => n.classList.remove('vm-show'), 4000);
      }

      /* ---------- 工具栏 ---------- */
      const tb = (a, icon, t, title) => '<button class="mx-tbtn vm-tb" data-a="' + a + '" title="' + (title || t) + '">' + icon + '<span>' + t + '</span></button>';
      function paintBar() {
        if (!cur) {
          api.setTitle('虚拟机');
          api.toolbar.innerHTML = '<div class="mx-tb-title">虚拟机<span class="mx-tb-sub">选择要启动的系统</span></div><span class="mx-spacer"></span>' +
            tb('fast', NS.symSvg('bolt', 16), '快速启动', '跳过开机画面和登录，直接进桌面') +
            '<button class="mx-tbtn" data-a="more" title="更多">' + NS.sym('ellipsis-circle') + '</button>';
          api.toolbar.querySelector('[data-a="fast"]').classList.toggle('mx-on', fast());
        } else {
          const name = cur.state === 'menu' ? '选择系统' : short(cur.meta);
          api.setTitle('虚拟机 - ' + name);
          api.toolbar.innerHTML = tb('back', NS.symSvg('nav-back', 16), '返回', '关掉虚拟机，回到系统列表') +
            '<div class="mx-tb-title vm-tbt">' + esc(name) + '<span class="mx-tb-sub">' + G.layers + ' 第 ' + layer() + ' 层 · 正在运行</span></div><span class="mx-spacer"></span>' +
            tb('restart', NS.symSvg('refresh', 16), '重新启动') + tb('off', G.power, '关机') + tb('full', isFull() ? G.unfull : G.full, isFull() ? '退出全屏幕' : '全屏幕') +
            '<button class="mx-tbtn" data-a="more" title="更多">' + NS.sym('ellipsis-circle') + '</button>';
        }
        api.refreshMenus();
      }

      /* ---------- 开机 / 关机 ---------- */
      function boot(os) {
        const meta = systems().find(s => s.id === os); if (!meta) return;
        if (!VM.canNest()) { api.alert({ title: '无法启动"' + short(meta) + '"', message: '这台电脑的资源不够再启动一台虚拟机了。', buttons: ['好'] }); return; }
        stop();
        store.set('last', os);
        const me = cur = { os, meta, state: 'on' };
        stage.innerHTML = '<div class="vm-scr"></div>';
        me.vm = VM.create(stage.firstChild, {
          os, fast: fast(), autostart: false,
          onDenied() { if (cur === me) stop(); },   // 关注验证没通过（core/gate.js）：回到系统列表
          onPower(a) {
            if (cur !== me) return;
            if (a === 'off') { stop(); note('“' + short(me.meta) + '”已关机'); }
            else if (a === 'menu') { me.state = 'menu'; paintBar(); watch(); }
          }
        });
        body.classList.add('vm-running');
        shape(meta);
        me.vm.start(os);
        paintBar();
        setTimeout(() => { if (cur === me) me.vm.focus(); }, 300);
      }
      /* 手机/平板按设备比例居中：手机由客户机自己画外框；平板在触屏电脑上会铺满，所以这里先把屏幕框成设备比例 */
      function shape(meta) {
        body.classList.toggle('vm-device', meta.form !== 'desktop');
        const scr = stage.querySelector('.vm-scr'); if (!scr) return;
        const sc = ((OSSim.SHELLS || []).find(s => s.id === meta.id) || {}).screen || { w: 1180, h: 820 };
        scr.classList.toggle('vm-tab', meta.form === 'tablet');
        scr.style.setProperty('--vm-ar', (sc.w / sc.h).toFixed(4));
      }
      function stop() {
        clearInterval(poll);
        if (cur) { const c = cur; cur = null; try { c.vm.destroy(); } catch (e) {} }
        stage.innerHTML = '';
        body.classList.remove('vm-running', 'vm-device');
        paintPick();
        paintBar();
      }
      /* 客户机回到系统选择页后，等它选好系统再更新标题 */
      function watch() {
        clearInterval(poll);
        const me = cur;
        poll = setInterval(() => {
          if (cur !== me) { clearInterval(poll); return; }
          let id = null;
          try { const R = me.vm.el.contentWindow.OSSim.runtime; id = R && R.current && R.current.id; } catch (e) {}
          if (!id) return;
          const m = systems().find(s => s.id === id);
          if (m) { me.os = id; me.meta = m; }
          me.state = 'on';
          shape(me.meta);
          paintBar();
          clearInterval(poll);
        }, 800);
      }
      function restart() {
        if (!cur) return;
        clearInterval(poll);
        cur.os = cur.vm.os; cur.meta = systems().find(s => s.id === cur.os) || cur.meta; cur.state = 'on';
        shape(cur.meta);
        cur.vm.restart();
        paintBar();
        setTimeout(() => cur && cur.vm.focus(), 300);
      }
      function toggleFast() {
        store.set('fast', !fast());
        if (!cur) paintPick();
        paintBar();
      }

      /* ---------- 抹掉虚拟硬盘（表单） ---------- */
      function wipe(pre) {
        const list = systems();
        let sel = pre || (list.find(s => !cur || cur.os !== s.id) || list[0]).id;
        const sh = api.sheet('<div class="mx-sheet-pad vm-wipe"><b>抹掉虚拟硬盘</b><p>选一个系统，抹掉它在虚拟机里的所有文件和设置；下次开机就像一台新电脑。这台 Mac 本身的数据不受影响。</p><div class="vm-oses">' +
          list.map(s => { const busy = cur && cur.os === s.id; return '<button class="vm-os' + (s.id === sel ? ' mx-sel' : '') + '" data-os="' + esc(s.id) + '"' + (busy ? ' disabled title="正在运行"' : '') + '>' + logo(s.id, 40) + '<span>' + esc(short(s)) + '</span></button>'; }).join('') + '</div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn mx-primary mx-danger" data-x="1">抹掉</button></div>', { width: 560 });
        sh.el.addEventListener('click', e => {
          const o = e.target.closest('[data-os]');
          if (o && !o.disabled) { sel = o.dataset.os; sh.el.querySelectorAll('[data-os]').forEach(x => x.classList.toggle('mx-sel', x === o)); return; }
          const b = e.target.closest('[data-x]'); if (!b) return;
          sh.close();
          if (b.dataset.x === '1' && sel) { const s = list.find(x => x.id === sel); VM.wipe(sel).then(() => { if (!cur) note('已抹掉“' + short(s) + '”的虚拟硬盘'); }); }
        });
      }
      function full() { S.toggleFullscreen(api.win); setTimeout(() => { paintBar(); cur && cur.vm.focus(); }, 50); }

      api.vm = { cur: () => cur, back: stop, restart, off: () => cur && cur.vm.powerOff(), full, isFull, fast, toggleFast, wipe: () => wipe() };

      /* ---------- 事件 ---------- */
      function act(a, el) {
        if (a === 'back') stop();
        else if (a === 'restart') restart();
        else if (a === 'off') { if (cur) cur.vm.powerOff(); }
        else if (a === 'full') full();
        else if (a === 'fast') toggleFast();
        else if (a === 'more') api.menu([
          { label: '快速启动（跳过开机画面和登录）', checked: fast(), action: toggleFast },
          '-',
          { label: '抹掉虚拟硬盘…', action: () => wipe() },
          { label: '关于虚拟机', action: () => S.showAbout('vm') }
        ], { anchor: el, side: 'bottom', align: 'end', gap: 2 });
      }
      api.toolbar.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b); });
      pick.addEventListener('click', e => { const c = e.target.closest('.vm-card'); if (c) boot(c.dataset.os); });
      pick.addEventListener('contextmenu', e => {
        const c = e.target.closest('.vm-card'); if (!c) return;
        e.preventDefault();
        const id = c.dataset.os;
        api.menu([{ label: '开机', action: () => boot(id) }, '-', { label: '抹掉虚拟硬盘…', action: () => wipe(id) }], S.evPos(e));
      });
      api.sub('fullscreen', () => { if (cur) paintBar(); });
      // 点进虚拟机（iframe）时外层收不到 pointerdown：借 window blur 把这个窗口切到前台
      api.listen(window, 'blur', () => setTimeout(() => { if (cur && document.activeElement === cur.vm.el && !api.win.isActive) api.focus(); }, 0));
      api.win.on('focus', () => { if (cur) setTimeout(() => cur && cur.vm.focus(), 0); });
      api.cleanup(() => { clearInterval(poll); clearTimeout(noteTimer); if (cur) { try { cur.vm.destroy(); } catch (e) {} cur = null; } });
      paintPick();
      paintBar();
    }
  });
})();
