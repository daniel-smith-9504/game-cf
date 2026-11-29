/* OSSim · Ubuntu —— 虚拟机（GNOME Boxes 风格；app id 仍是 'boxes'，兼容旧存档）
   打开就是"选择要启动的系统"：10 张系统卡片，点一下立即在窗口里开机（OSSim.vm.create），没有新建向导。
   运行中头栏就是工具栏：返回（关掉虚拟机回到列表）· 标题"虚拟机 - Windows 11"、副标题"第 N 层" · 重启 · 关机 · 全屏。
   客户机自己关机 → 回到列表；客户机回选择页 → 留在虚拟机里显示它的系统选择页。
   主菜单：快速启动（跳过开机画面和登录）、抹掉某个系统的虚拟硬盘、关于。 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, esc } = OSSim.u;
  const ui = NS.ui;

  /* 应用图标（Yaru 风格原创绘制）：浅灰显示器 + 深色屏幕，屏幕里套一个窗口，窗口里再套一台显示器（套娃） */
  const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>' +
    '<linearGradient id="vmb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafafa"/><stop offset="1" stop-color="#d9d8d5"/></linearGradient>' +
    '<linearGradient id="vms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4458"/><stop offset="1" stop-color="#2a2534"/></linearGradient>' +
    '<linearGradient id="vmo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f77f4a"/><stop offset="1" stop-color="#dc4614"/></linearGradient></defs>' +
    '<rect x="44" y="96" width="40" height="14" fill="#bdbcb8"/><rect x="30" y="106" width="68" height="10" rx="5" fill="#000" opacity=".16"/><rect x="30" y="104" width="68" height="10" rx="5" fill="url(#vmb)"/>' +
    '<rect x="8" y="17" width="112" height="84" rx="12" fill="#000" opacity=".18"/><rect x="8" y="14" width="112" height="84" rx="12" fill="url(#vmb)"/>' +
    '<rect x="16" y="22" width="96" height="66" rx="5" fill="url(#vms)"/>' +
    '<rect x="29" y="32" width="70" height="48" rx="5" fill="#000" opacity=".25"/><rect x="29" y="30" width="70" height="48" rx="5" fill="#f6f5f4"/>' +
    '<path d="M34 30h60a5 5 0 0 1 5 5v4H29v-4a5 5 0 0 1 5-5z" fill="url(#vmo)"/><circle cx="92" cy="34.6" r="2" fill="#fff" opacity=".9"/>' +
    '<rect x="45" y="45" width="38" height="25" rx="3" fill="url(#vms)"/><rect x="52" y="50" width="24" height="15" rx="2" fill="url(#vmo)"/><rect x="58" y="70" width="12" height="4" fill="#c0bfbc"/></svg>';

  /* ---------- 各系统标志（原创几何重绘，100×100；不含任何厂商原图） ---------- */
  let lgSeq = 0;
  const APPLE = 'M50 35.5c-4.6-3.6-10.3-4.9-16-3.3C24 35 19.4 44.5 20.6 55.6 21.8 67 28.6 80.5 37.4 84.3c4.3 1.9 7.4-.6 12.6-.6s8.3 2.5 12.6.6c5.4-2.3 10-8.4 13.1-15.4-6.3-2.9-10-9-9.6-15.9.3-5.4 3.2-9.9 7.5-12.6-3.6-4.8-8.7-7.3-14.4-7.4-3.3-.1-6.6 1.1-9.2 2.5zM50.6 31.6c-.3-7.7 5.4-14.9 13-15.8.7 7.9-5.4 15.1-13 15.8z';
  function logo(os, size) {
    const u = 'ubvl' + (++lgSeq), s = size || 64;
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
  NS.vmLogo = logo;

  const TINT = { xp: '#2463c9', win7: '#1a5aa8', win10: '#0078d4', win11: '#0067c0', ubuntu: '#e95420', chromeos: '#1a73e8', macos: '#77767b', ios: '#5a7bff', ipados: '#ff6fa8', android: '#2ea866' };
  const FORM = { desktop: '电脑', phone: '手机', tablet: '平板' };
  const FORM_IC = { desktop: 'computer', phone: 'phone', tablet: 'video-display' };
  const short = s => String(s.name || s.id).replace(/^Microsoft\s+/, '');

  NS.defineApp({
    id: 'boxes', name: '虚拟机', icon: 'svg:' + ICON, desc: '点一下就能在窗口里运行另一个系统',
    keywords: ['虚拟机', 'xuniji', 'vm', 'virtual', 'machine', 'boxes', 'gnome boxes', '盒子', 'hezi', '套娃', '模拟器', 'qemu', 'virtualbox', 'hyper-v'],
    w: 1024, h: 720, minW: 600, minH: 420, single: true, winCls: 'ub-vm-win',
    render(body, api) {
      const S = api.S, VM = OSSim.vm, st = S.ctx.store;
      const systems = () => VM.list();
      const layer = () => VM.depth + 1;
      let cur = null;      // { os, meta, vm, state:'on'|'menu' }
      let full = 0;        // 0 = 窗口；1 = 浏览器全屏；2 = 不支持全屏时退回最大化
      let poll = null;
      body.innerHTML = '<div class="ub-vm-pick"></div><div class="ub-vm-run"></div>';
      const pick = q('.ub-vm-pick', body), run = q('.ub-vm-run', body);

      /* ---------- 系统列表 ---------- */
      function order() {
        const l = systems(), last = st.get('vmLast', null), i = l.findIndex(s => s.id === last);
        if (i > 0) l.unshift(l.splice(i, 1)[0]);
        return l;
      }
      function paintPick() {
        const last = st.get('vmLast', null), fast = !!st.get('vmFast', false);
        pick.innerHTML = '<div class="ub-vm-inner"><div class="ub-vm-head"><h1>选择要启动的系统</h1>' +
          '<p>点一下就开机。虚拟机是一台全新的电脑，里面的文件和设置与这台电脑互不影响。</p>' +
          '<div class="ub-vm-chips"><span class="ub-vm-chip">' + ui.ic('view-dual') + '开机后在第 ' + layer() + ' 层</span>' +
          (fast ? '<span class="ub-vm-chip">' + ui.ic('media-skip-forward') + '快速启动</span>' : '') + '</div></div>' +
          '<div class="ub-vm-grid">' + order().map(s => '<button class="ub-vm-card" data-os="' + esc(s.id) + '" style="--vm-tint:' + (TINT[s.id] || '#77767b') + '">' +
            '<span class="thumb">' + logo(s.id, 72) + (s.id === last ? '<span class="last">上次使用</span>' : '') + '</span>' +
            '<span class="nm">' + esc(short(s)) + '</span>' +
            '<span class="st">' + ui.ic(FORM_IC[s.form] || 'computer') + (FORM[s.form] || '电脑') + (s.sub ? ' · ' + esc(s.sub) : '') + '</span></button>').join('') +
          '</div></div>';
      }

      /* ---------- 头栏（运行中就是工具栏） ---------- */
      const tb = (a, icon, t, title) => '<button class="ub-btn flat ub-vm-tb" data-a="' + a + '" title="' + (title || t) + '">' + ui.ic(icon) + '<span>' + t + '</span></button>';
      const menuBtn = '<button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      function header() {
        if (!cur) {
          api.setTitle('虚拟机');
          api.hb.start.innerHTML = '';
          api.hb.end.innerHTML = menuBtn;
          return;
        }
        api.setTitle('虚拟机 - ' + (cur.state === 'menu' ? '选择系统' : short(cur.meta)), '第 ' + layer() + ' 层 · 正在运行');
        api.hb.start.innerHTML = '<button class="ub-btn ub-vm-tb" data-a="back" title="关掉虚拟机，回到系统列表">' + ui.ic('go-previous') + '<span>返回</span></button>';
        api.hb.end.innerHTML = tb('restart', 'system-reboot', '重启') + tb('off', 'system-shutdown', '关机') +
          tb('full', full ? 'window-restore' : 'view-fullscreen', full ? '退出全屏' : '全屏') + menuBtn;
      }

      /* ---------- 开机 / 关机 ---------- */
      function boot(os) {
        const meta = systems().find(s => s.id === os); if (!meta) return;
        if (!VM.canNest()) { api.alert({ title: '无法启动虚拟机', body: '这台电脑的资源不够再启动一台虚拟机了。' }); return; }
        stop();
        st.set('vmLast', os);
        run.innerHTML = '<div class="ub-vm-screen"></div>';
        const me = cur = { os, meta, state: 'on' };
        me.vm = VM.create(q('.ub-vm-screen', run), {
          os, fast: !!st.get('vmFast', false), autostart: false,
          onDenied() { if (cur === me) stop(); },   // 关注验证没通过（core/gate.js）：回到系统列表
          onPower(a) {
            if (cur !== me) return;
            if (a === 'off') { stop(); api.toast('“' + short(me.meta) + '”已关机'); }
            else if (a === 'menu') { me.state = 'menu'; header(); watch(); }
          }
        });
        body.classList.add('running');
        shape(meta);
        me.vm.start(os);
        header();
        setTimeout(() => { if (cur === me) me.vm.focus(); }, 300);
      }
      /* 手机/平板按设备比例居中：手机由客户机自己画外框；平板在触屏电脑上会铺满，所以这里先把屏幕框成设备比例 */
      function shape(meta) {
        body.classList.toggle('ub-vm-device', meta.form !== 'desktop');
        const scr = q('.ub-vm-screen', run); if (!scr) return;
        const sc = ((OSSim.SHELLS || []).find(s => s.id === meta.id) || {}).screen || { w: 1180, h: 820 };
        scr.classList.toggle('ub-vm-tab', meta.form === 'tablet');
        scr.style.setProperty('--vm-ar', (sc.w / sc.h).toFixed(4));
      }
      function stop() {
        clearInterval(poll);
        if (full) exitFull();
        if (cur) { const c = cur; cur = null; try { c.vm.destroy(); } catch (e) {} }
        run.innerHTML = '';
        body.classList.remove('running', 'ub-vm-device');
        paintPick();
        header();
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
          header();
          clearInterval(poll);
        }, 800);
      }
      function restart() {
        if (!cur) return;
        clearInterval(poll);
        cur.os = cur.vm.os; cur.meta = systems().find(s => s.id === cur.os) || cur.meta; cur.state = 'on';
        shape(cur.meta);
        cur.vm.restart();
        header();
        api.toast('正在重启“' + short(cur.meta) + '”');
        setTimeout(() => cur && cur.vm.focus(), 300);
      }

      /* ---------- 全屏：优先浏览器全屏（整个窗口连同头栏），不支持时退回最大化 ---------- */
      function enterFull() {
        const el = api.win.el;
        const fallback = () => { full = 2; api.win._vmMax = api.win.state !== 'max'; if (api.win._vmMax) api.win.maximize(); el.classList.add('ub-vm-full'); header(); };
        if (el.requestFullscreen) el.requestFullscreen().then(() => { full = 1; el.classList.add('ub-vm-full'); header(); }).catch(fallback);
        else fallback();
        setTimeout(() => cur && cur.vm.focus(), 250);
      }
      function exitFull() {
        const el = api.win.el;
        if (full === 1 && document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
        if (full === 2 && api.win._vmMax) { api.win._vmMax = false; api.win.unmaximize(); }
        full = 0;
        el.classList.remove('ub-vm-full');
        header();
      }
      api.listen(document, 'fullscreenchange', () => { if (full === 1 && document.fullscreenElement !== api.win.el) { full = 0; api.win.el.classList.remove('ub-vm-full'); header(); } });

      /* ---------- 主菜单：快速启动 / 抹掉虚拟硬盘 / 关于 ---------- */
      function wipe(s) {
        if (cur && cur.os === s.id) { api.toast('请先关掉正在运行的“' + short(s) + '”'); return; }
        api.alert({ title: '抹掉“' + short(s) + '”的虚拟硬盘？', body: '虚拟机里这个系统的所有文件和设置都会被删除，下次开机就像一台新电脑。\n这台电脑本身的数据不受影响。', buttons: [{ id: 'c', label: '取消' }, { id: 'w', label: '抹掉', style: 'destructive' }] })
          .then(r => { if (r === 'w') VM.wipe(s.id).then(() => api.toast('已抹掉“' + short(s) + '”的虚拟硬盘')); });
      }
      function about() {
        api.alert({ title: '虚拟机', body: '在窗口里运行另一个系统：点一下系统卡片就开机。\n虚拟机里还能再开虚拟机，一层套一层，不限层数；每一层的数据都单独保存，互不影响。\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。', buttons: [{ id: 'ok', label: '好', style: 'suggested' }] });
      }
      function mainMenu(anchor) {
        const fast = !!st.get('vmFast', false);
        api.menu([
          { label: '快速启动（跳过开机画面和登录）', checked: fast, action: () => { st.set('vmFast', !fast); if (!cur) paintPick(); api.toast(fast ? '已关闭快速启动' : '已开启快速启动，下次开机生效'); } },
          { sep: true },
          { label: '抹掉虚拟硬盘', submenu: systems().map(s => ({ label: short(s), disabled: !!cur && cur.os === s.id, action: () => wipe(s) })) },
          { sep: true },
          { label: '关于 虚拟机', action: about }
        ], { anchor, side: 'bottom', align: 'end', gap: 4 }, { inlineSub: true });
      }

      /* ---------- 事件 ---------- */
      pick.addEventListener('click', e => { const c = e.target.closest('.ub-vm-card'); if (c) boot(c.getAttribute('data-os')); });
      pick.addEventListener('contextmenu', e => {
        const c = e.target.closest('.ub-vm-card'); if (!c) return;
        e.preventDefault();
        const s = systems().find(x => x.id === c.getAttribute('data-os'));
        api.menu([{ label: '开机', action: () => boot(s.id) }, { sep: true }, { label: '抹掉虚拟硬盘…', action: () => wipe(s) }], api.point(e));
      });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'menu') mainMenu(b);
        else if (a === 'back') stop();
        else if (a === 'restart') restart();
        else if (a === 'off') { if (cur) cur.vm.powerOff(); }
        else if (a === 'full') { if (full) exitFull(); else enterFull(); }
      });
      // 点进虚拟机（iframe）时外层收不到 pointerdown：借 window blur 把这个窗口切到前台
      api.listen(window, 'blur', () => setTimeout(() => { if (cur && document.activeElement === cur.vm.el && !api.win.isActive) api.win.focus(); }, 0));
      api.win.on('focus', () => { if (cur) setTimeout(() => cur && cur.vm.focus(), 0); });
      api.cleanup(() => {
        clearInterval(poll);
        if (full === 1 && document.fullscreenElement === api.win.el) document.exitFullscreen().catch(() => {});
        if (cur) { try { cur.vm.destroy(); } catch (e) {} cur = null; }
      });
      paintPick();
      header();
    }
  });
})();
