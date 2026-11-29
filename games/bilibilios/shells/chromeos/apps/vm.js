/* ===========================================================
   ChromeOS · apps/vm.js —— 虚拟机（Material You）
   打开就是"选择要启动的系统"：10 张系统卡片，点一下立即在窗口里开机（OSSim.vm.create），没有新建向导。
   运行中顶部一条工具栏：返回（关掉虚拟机回到列表）、系统名 + "第 N 层"、重启、关机、全屏/退出全屏；窗口标题"虚拟机 - Windows 11"。
   客户机自己关机 → 回到列表；客户机回选择页 → 留在虚拟机里显示它的系统选择页。
   "快速启动"是列表上方的筛选条（跳过开机画面和登录）；⋮ 菜单：抹掉某个系统的虚拟硬盘、关于。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { q, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  /* ---------- 各系统标志（原创几何重绘，100×100；不含任何厂商原图） ---------- */
  let lgSeq = 0;
  const APPLE = 'M50 35.5c-4.6-3.6-10.3-4.9-16-3.3C24 35 19.4 44.5 20.6 55.6 21.8 67 28.6 80.5 37.4 84.3c4.3 1.9 7.4-.6 12.6-.6s8.3 2.5 12.6.6c5.4-2.3 10-8.4 13.1-15.4-6.3-2.9-10-9-9.6-15.9.3-5.4 3.2-9.9 7.5-12.6-3.6-4.8-8.7-7.3-14.4-7.4-3.3-.1-6.6 1.1-9.2 2.5zM50.6 31.6c-.3-7.7 5.4-14.9 13-15.8.7 7.9-5.4 15.1-13 15.8z';
  function logo(os, size) {
    const u = 'crvl' + (++lgSeq), s = size || 64;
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
  const FORM_IC = { desktop: 'computer', phone: 'mobile', tablet: 'devices_other' };
  const short = s => String(s.name || s.id).replace(/^Microsoft\s+/, '');

  NS.defineApp({
    id: 'vm', name: '虚拟机', w: 1024, h: 720, minW: 600, minH: 420, single: true,
    keywords: ['虚拟机', 'xuniji', 'vm', 'virtual', 'machine', '模拟器', '系统', '套娃', 'linux', 'crostini', 'parallels', 'hyper-v', 'boxes'],
    render(body, api) {
      const S = api.S, VM = OSSim.vm;
      const systems = () => VM.list();
      const layer = () => VM.depth + 1;
      const get = (k, d) => { const v = S.store.get(k, d); return v == null ? d : v; };
      let cur = null;      // { os, meta, vm, state:'on'|'menu' }
      let full = 0;        // 0 = 窗口；1 = 浏览器全屏；2 = 不支持全屏时退回最大化
      let poll = null;
      body.classList.add('cr-vmx');
      body.innerHTML = '<div class="vmx-pick"></div><div class="vmx-run"><div class="vmx-bar"></div><div class="vmx-stage"></div></div>';
      const pick = q('.vmx-pick', body), bar = q('.vmx-bar', body), stage = q('.vmx-stage', body);

      /* ---------- 系统列表 ---------- */
      function order() {
        const l = systems(), last = get('vmLast', null), i = l.findIndex(s => s.id === last);
        if (i > 0) l.unshift(l.splice(i, 1)[0]);
        return l;
      }
      function paintPick() {
        const last = get('vmLast', null), fast = !!get('vmFast', false);
        pick.innerHTML = '<div class="vmx-in"><div class="vmx-top"><div class="vmx-h"><h1>选择要启动的系统</h1>' +
          '<p>点一下就开机。虚拟机是一台全新的电脑，里面的文件和设置与这台 Chromebook 互不影响。</p></div>' +
          '<button class="cr-ib" data-a="more" title="更多">' + ic('more_vert') + '</button></div>' +
          '<div class="vmx-chips"><span class="vmx-chip info">' + ic('filter_none') + '开机后在第 ' + layer() + ' 层</span>' +
          '<button class="vmx-chip' + (fast ? ' on' : '') + '" data-a="fast" title="跳过开机画面和登录，直接进桌面">' + ic(fast ? 'check' : 'bolt') + '快速启动</button></div>' +
          '<div class="vmx-grid">' + order().map(s => '<button class="vmx-card" data-os="' + esc(s.id) + '" style="--vm-tint:' + (TINT[s.id] || '#8e8e93') + '">' +
            (s.id === last ? '<span class="vmx-last">上次使用</span>' : '') +
            '<span class="vmx-logo">' + logo(s.id, 56) + '</span><span class="vmx-nm">' + esc(short(s)) + '</span>' +
            '<span class="vmx-st">' + ic(FORM_IC[s.form] || 'computer', 'sm') + (FORM[s.form] || '电脑') + (s.sub ? ' · ' + esc(s.sub) : '') + '</span></button>').join('') +
          '</div></div>';
      }

      /* ---------- 运行中的工具栏 ---------- */
      const tb = (a, icon, t) => '<button class="cr-btn tonal vmx-tb" data-a="' + a + '" title="' + t + '">' + ic(icon) + '<span>' + t + '</span></button>';
      function paintBar() {
        if (!cur) { api.setTitle('虚拟机'); return; }
        const name = cur.state === 'menu' ? '选择系统' : short(cur.meta);
        api.setTitle('虚拟机 - ' + name);
        bar.innerHTML = '<button class="cr-btn text vmx-back" data-a="back" title="关掉虚拟机，回到系统列表">' + ic('arrow_back') + '<span>返回</span></button>' +
          '<div class="vmx-t"><b>' + esc(name) + '</b><span class="vmx-layer">' + ic('filter_none', 'sm') + '第 ' + layer() + ' 层</span></div><span class="vmx-sp"></span>' +
          tb('restart', 'restart_alt', '重启') + tb('off', 'power_settings_new', '关机') + tb('full', full ? 'fullscreen_exit' : 'fullscreen', full ? '退出全屏' : '全屏') +
          '<button class="cr-ib" data-a="more" title="更多">' + ic('more_vert') + '</button>';
      }

      /* ---------- 开机 / 关机 ---------- */
      function boot(os) {
        const meta = systems().find(s => s.id === os); if (!meta) return;
        if (!VM.canNest()) { NS.ui.alert('无法开机', '这台电脑的资源不够再启动一台虚拟机了。'); return; }
        stop();
        S.store.set('vmLast', os);
        const me = cur = { os, meta, state: 'on' };
        stage.innerHTML = '<div class="vmx-scr"></div>';
        me.vm = VM.create(q('.vmx-scr', stage), {
          os, fast: !!get('vmFast', false), autostart: false,
          onDenied() { if (cur === me) stop(); },   // 关注验证没通过（core/gate.js）：回到系统列表
          onPower(a) {
            if (cur !== me) return;
            if (a === 'off') { stop(); S.toast('“' + short(me.meta) + '”已关机', { icon: 'power_settings_new' }); }
            else if (a === 'menu') { me.state = 'menu'; paintBar(); watch(); }
          }
        });
        body.classList.add('running');
        shape(meta);
        me.vm.start(os);
        paintBar();
        setTimeout(() => { if (cur === me) me.vm.focus(); }, 300);
      }
      /* 手机/平板按设备比例居中：手机由客户机自己画外框；平板在触屏电脑上会铺满，所以这里先把屏幕框成设备比例 */
      function shape(meta) {
        body.classList.toggle('device', meta.form !== 'desktop');
        const scr = q('.vmx-scr', stage); if (!scr) return;
        const sc = ((OSSim.SHELLS || []).find(s => s.id === meta.id) || {}).screen || { w: 1180, h: 820 };
        scr.classList.toggle('tab', meta.form === 'tablet');
        scr.style.setProperty('--vm-ar', (sc.w / sc.h).toFixed(4));
      }
      function stop() {
        clearInterval(poll);
        if (full) exitFull();
        if (cur) { const c = cur; cur = null; try { c.vm.destroy(); } catch (e) {} }
        stage.innerHTML = '';
        body.classList.remove('running', 'device');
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
        S.toast('正在重启“' + short(cur.meta) + '”', { icon: 'restart_alt' });
        setTimeout(() => cur && cur.vm.focus(), 300);
      }

      /* ---------- 全屏：优先浏览器全屏（工具栏 + 屏幕），不支持时退回最大化 ---------- */
      function enterFull() {
        const fallback = () => { full = 2; api.win._vmMax = api.win.state !== 'max'; if (api.win._vmMax) api.win.maximize(); paintBar(); };
        if (body.requestFullscreen) body.requestFullscreen().then(() => { full = 1; paintBar(); }).catch(fallback);
        else fallback();
        setTimeout(() => cur && cur.vm.focus(), 250);
      }
      function exitFull() {
        if (full === 1 && document.fullscreenElement === body) document.exitFullscreen().catch(() => {});
        if (full === 2 && api.win._vmMax) { api.win._vmMax = false; api.win.unmaximize(); }
        full = 0;
        paintBar();
      }
      const onFs = () => { if (full === 1 && document.fullscreenElement !== body) { full = 0; paintBar(); } };
      document.addEventListener('fullscreenchange', onFs);

      /* ---------- 抹掉虚拟硬盘 / 关于 ---------- */
      function wipe(pre) {
        const list = systems();
        let sel = pre || (list.find(s => !cur || cur.os !== s.id) || list[0]).id;
        const d = NS.ui.dialog({
          title: '抹掉虚拟硬盘', width: 440,
          body: '<div class="dl-text">选一个系统，抹掉它在虚拟机里的所有文件和设置；下次开机就像一台新电脑。这台 Chromebook 本身的数据不受影响。</div>' +
            '<div class="vmx-wl">' + list.map(s => '<button class="vmx-wi' + (s.id === sel ? ' on' : '') + '" data-os="' + esc(s.id) + '"' + (cur && cur.os === s.id ? ' disabled' : '') + '>' +
              logo(s.id, 28) + '<span>' + esc(short(s)) + (cur && cur.os === s.id ? '（正在运行）' : '') + '</span>' + ic('check', 'chk') + '</button>').join('') + '</div>',
          buttons: [{ label: '取消', kind: 'text', value: null }, { label: '抹掉', kind: 'danger', value: 'ok' }]
        });
        d.body.addEventListener('click', e => {
          const b = e.target.closest('.vmx-wi'); if (!b || b.disabled) return;
          sel = b.getAttribute('data-os');
          d.body.querySelectorAll('.vmx-wi').forEach(x => x.classList.toggle('on', x === b));
        });
        d.promise.then(v => {
          if (v !== 'ok' || !sel) return;
          const s = list.find(x => x.id === sel);
          VM.wipe(sel).then(() => S.toast('已抹掉“' + short(s) + '”的虚拟硬盘', { icon: 'delete' }));
        });
      }
      function about() {
        NS.ui.alert('虚拟机', '在窗口里运行另一个系统：点一下系统卡片就开机。\n虚拟机里还能再开虚拟机，一层套一层，不限层数；每一层的数据都单独保存，互不影响。\n\n界面复刻学习作品，与 Google 无关。');
      }
      function more(anchor) {
        const fast = !!get('vmFast', false);
        NS.ui.menu([
          { label: '快速启动（跳过开机画面和登录）', checked: fast, action: toggleFast },
          { sep: true },
          { label: '抹掉虚拟硬盘…', icon: 'delete', action: () => wipe() },
          { label: '关于虚拟机', icon: 'info', action: about }
        ], { anchor, side: 'bottom', align: 'end' });
      }
      function toggleFast() {
        const v = !get('vmFast', false);
        S.store.set('vmFast', v);
        if (!cur) paintPick();
        S.toast(v ? '已开启快速启动，下次开机生效' : '已关闭快速启动', { icon: 'bolt' });
      }

      /* ---------- 事件 ---------- */
      body.addEventListener('click', e => {
        const c = e.target.closest('.vmx-card'); if (c) { boot(c.getAttribute('data-os')); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'more') more(b);
        else if (a === 'fast') toggleFast();
        else if (a === 'back') stop();
        else if (a === 'restart') restart();
        else if (a === 'off') { if (cur) cur.vm.powerOff(); }
        else if (a === 'full') { if (full) exitFull(); else enterFull(); }
      });
      pick.addEventListener('contextmenu', e => {
        const c = e.target.closest('.vmx-card'); if (!c) return;
        e.preventDefault();
        const id = c.getAttribute('data-os');
        NS.ui.menu([{ label: '开机', icon: 'power_settings_new', action: () => boot(id) }, { label: '抹掉虚拟硬盘…', icon: 'delete', action: () => wipe(id) }], NS.ui.point(e));
      });
      // 点进虚拟机（iframe）时外层收不到 pointerdown：借 window blur 把这个窗口切到前台
      const onBlur = () => setTimeout(() => { if (cur && document.activeElement === cur.vm.el && !api.win.isActive) api.win.focus(); }, 0);
      window.addEventListener('blur', onBlur);
      api.onClose(() => {
        clearInterval(poll);
        document.removeEventListener('fullscreenchange', onFs);
        window.removeEventListener('blur', onBlur);
        if (full === 1 && document.fullscreenElement === body) document.exitFullscreen().catch(() => {});
        if (cur) { try { cur.vm.destroy(); } catch (e) {} cur = null; }
      });
      paintPick();
      paintBar();
    }
  });
})();
