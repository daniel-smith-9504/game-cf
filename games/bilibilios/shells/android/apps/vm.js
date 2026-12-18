/* ===========================================================
   Android · 虚拟机（系统套娃：在 Android 里运行任意 OSSim 系统，可以一层套一层）
   · 一打开就是"选择要启动的系统"：10 个系统的 Material You 大卡片（两列），轻点一下立即开机；上次用过的排第一并带标记
   · 运行中：顶部工具栏（返回 = 关掉虚拟机回到列表、重启、关机、横屏显示、全屏）+ "第 N 层"
   · 手机/平板系统按设备比例居中；电脑系统铺满，竖屏时提示"横过来更好用"，
     "横屏显示"把整个运行界面转 90°（iframe 用 CSS 旋转，点按坐标由浏览器换算）
   · 全屏（沉浸）：隐藏工具栏和状态栏，顶部留一个小把手；轻点/下拉把手或按"返回"叫出工具栏
   · 客户机自己关机后回到系统列表；右上角菜单里有快速开机、抹掉虚拟硬盘
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;

  /* ---------- 系统标志（自绘圆形，不是厂商原图） ---------- */
  const APPLE = 'M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.7 2.4 2.9 2.4 1.2 0 1.6-.8 3-.8s1.8.8 3 .8 2-1.2 2.8-2.3c.9-1.3 1.2-2.6 1.3-2.7-.1 0-2.6-1-2.6-4zM14.2 5.6c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z';
  const flag = (a, b, c, d) => '<path d="M27 34q11-5.5 22-1v17q-11-4.5-22 1z" fill="' + a + '"/><path d="M51 33q11 4.5 22-1v17q-11 5.5-22 1z" fill="' + b + '"/>' +
    '<path d="M27 54q11-5.5 22-1v17q-11-4.5-22 1z" fill="' + c + '"/><path d="M51 53q11 4.5 22-1v17q-11 5.5-22 1z" fill="' + d + '"/>';
  const n18 = '<text x="50" y="65" text-anchor="middle" font-size="40" font-weight="700" letter-spacing="-2" fill="#fff" font-family="system-ui,sans-serif">18</text>';
  const LOGO = {
    xp: ['#6cb2f5', '#3f8f34', flag('#f25022', '#7fba00', '#00a4ef', '#ffb900')],
    win7: ['#2a6fbf', '#0a1d3a', '<circle cx="50" cy="52" r="30" fill="#7cc4ff" opacity=".28"/>' + flag('#f65314', '#7cbb00', '#00a1f1', '#ffbb00')],
    win10: ['#1786db', '#004f9f', '<path d="M27 33l20-2.9V49H27zM50 29.7l24-3.4V49H50zM27 52h20v18.6L27 68zM50 52h24v21.9l-24-3.4z" fill="#fff"/>'],
    win11: ['#f4f8fd', '#d3e3f6', '<rect x="28" y="28" width="21" height="21" rx="2" fill="#0b6fd7"/><rect x="51" y="28" width="21" height="21" rx="2" fill="#1a87ea"/><rect x="28" y="51" width="21" height="21" rx="2" fill="#1a87ea"/><rect x="51" y="51" width="21" height="21" rx="2" fill="#38a2f5"/>'],
    ubuntu: ['#f26b32', '#c9421b', '<circle cx="50" cy="50" r="17" fill="none" stroke="#fff" stroke-width="6"/>' +
      [[72.5, 50], [38.75, 69.5], [38.75, 30.5]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9.5" fill="#de5726"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.3" fill="#fff"/>').join('')],
    chromeos: ['#ffffff', '#e6ebf2', '<path d="M50 50 29.2 38a24 24 0 0 1 41.6 0z" fill="#ea4335"/><path d="M50 50 70.8 38A24 24 0 0 1 50 74z" fill="#fbbc04"/><path d="M50 50V74a24 24 0 0 1-20.8-36z" fill="#34a853"/><circle cx="50" cy="50" r="11.5" fill="#fff"/><circle cx="50" cy="50" r="9" fill="#4285f4"/>'],
    macos: ['#7c78ff', '#2c56d6', '<path transform="translate(23.6 22.2) scale(2.28)" d="' + APPLE + '" fill="#fff"/>'],
    ios: ['#ff6a8a', '#ff9d3b', n18],
    ipados: ['#4d8cff', '#9a5af5', n18],
    android: ['#ecf8ef', '#cbeed5', '<path d="M29 64a21 21 0 0 1 42 0z" fill="#3ddc84"/><path d="M37 46 32 38M63 46 68 38" stroke="#3ddc84" stroke-width="3.4" stroke-linecap="round"/><circle cx="40.5" cy="55" r="3" fill="#ecf8ef"/><circle cx="59.5" cy="55" r="3" fill="#ecf8ef"/>']
  };
  let logoN = 0;
  function logo(os, size) {
    const L = LOGO[os] || ['#8e8e93', '#48484a', ''];
    const id = 'avlg' + (++logoN);
    return '<svg class="vm-logo" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + L[0] + '"/><stop offset="1" stop-color="' + L[1] + '"/></linearGradient></defs>' +
      '<circle cx="50" cy="50" r="50" fill="url(#' + id + ')"/>' + L[2] + '</svg>';
  }
  const TITLE = { xp: 'Windows XP', win7: 'Windows 7', win10: 'Windows 10', win11: 'Windows 11', ubuntu: 'Ubuntu 24.04', chromeos: 'ChromeOS', macos: 'macOS Sequoia', ios: 'iOS 18', ipados: 'iPadOS 18', android: 'Android 15' };
  const FORM = { desktop: ['电脑', 'desktop_windows'], phone: ['手机', 'smartphone'], tablet: ['平板', 'tablet_android'] };
  const titleOf = s => TITLE[s.id] || s.label || s.name;
  const subOf = s => FORM[s.form] ? FORM[s.form][0] + (/^(win|xp)/.test(s.id) && s.sub ? ' · ' + s.sub : '') : '';

  NS.defineApp({
    id: 'vm', name: '虚拟机', py: 'xuniji', icon: 'vm', small: 'deployed_code.f',
    kw: '模拟器 虚拟电脑 套娃 emulator virtual machine vm hyper-v virtual pc boxes 盒子 moniqi taowa',
    render(view, api) {
      const { sys, ui, ic } = api;
      const VM = OSSim.vm;
      const depth = VM.depth + 1;                               // 在这里启动的系统运行在第几层
      const outerFast = new URLSearchParams(location.search).get('fast') === '1';
      let last = api.store.get('last', null), fast = !!api.store.get('fast', false);
      let cur = null, hintT = 0, peekT = 0, unback = null;
      const st = api.stack(view);

      /* ================= 系统列表 ================= */
      const home = ui.page({ title: '虚拟机', large: true, back: true, cls: 'vm-home', actions: [{ id: 'more', icon: 'more_vert', title: '更多选项' }], onAction: (id, b) => { if (id === 'more') more(b); } });
      st.push(home);
      function systems() {
        const l = VM.list();
        const i = l.findIndex(s => s.id === last);
        if (i > 0) l.unshift(l.splice(i, 1)[0]);
        return l;
      }
      function draw() {
        home.content.innerHTML = '<div class="vm-lead"><b>选择要启动的系统</b><span>点一下就开机。每个系统都有自己的虚拟硬盘，和这部手机互不影响。</span></div>' +
          '<div class="vm-grid">' + systems().map(s => '<button class="vm-card rp' + (s.id === last ? ' last' : '') + '" data-os="' + s.id + '">' + logo(s.id, 56) +
            (s.id === last ? '<span class="vm-tag">上次使用</span>' : '') +
            '<b>' + esc(titleOf(s)) + '</b><span class="vm-sub">' + ic(FORM[s.form] ? FORM[s.form][1] : 'desktop_windows', 's18') + esc(subOf(s)) + '</span></button>').join('') + '</div>' +
          '<div class="vm-info">' + ic('deployed_code', 's20') + '<span>' + (depth > 1 ? '这部手机本身就在第 ' + (depth - 1) + ' 层虚拟机里。' : '这是最外层的手机。') +
          '在这里启动的系统运行在第 ' + depth + ' 层，进去以后还能再打开它自己的虚拟机。</span></div>';
      }
      home.content.addEventListener('click', e => { const c = e.target.closest('.vm-card'); if (c) start(c.dataset.os); });
      draw();

      function more(anchor) {
        api.menu(anchor, [{ label: fast ? '快速开机：已打开' : '快速开机：已关闭', icon: fast ? 'check' : 'bolt' }, { label: '抹掉虚拟硬盘…', icon: 'delete' }]).then(it => {
          if (!it) return;
          if (it.icon === 'delete') return wipeSheet();
          fast = !fast; api.store.set('fast', fast);
          api.snack(fast ? '已打开快速开机：跳过开机动画和登录' : '已关闭快速开机');
        });
      }
      function wipeSheet() {
        const box = h('<div class="vm-wipe"><div class="ch-h">抹掉虚拟硬盘</div><div class="vw-t">会删除这个系统在虚拟机里保存的设置和文件，下次开机就像一台新电脑。</div><div class="vw-list">' +
          VM.list().map(s => '<button class="vw-o rp" data-os="' + s.id + '">' + logo(s.id, 32) + '<span>' + esc(titleOf(s)) + '</span>' + ic('delete', 's20') + '</button>').join('') + '</div></div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => {
          const o = e.target.closest('.vw-o'); if (!o) return;
          const s = VM.list().find(x => x.id === o.dataset.os);
          sh.close();
          api.dialog({ icon: 'delete', title: '抹掉“' + titleOf(s) + '”？', text: '这个操作不能撤销。' + (cur && cur.os === s.id ? '正在运行的虚拟机会先关机。' : ''), actions: [{ label: '取消' }, { label: '抹掉', value: 1 }] }).then(async ok => {
            if (!ok) return;
            if (cur && cur.os === s.id) close();
            await VM.wipe(s.id); api.snack('已抹掉 ' + titleOf(s) + ' 的虚拟硬盘');
          });
        });
      }

      /* ================= 运行中 ================= */
      // .vm-rot 是整块运行界面（工具栏 + 画面）；"横屏显示"时整块转 90°，工具栏也跟着横过来
      const layer = h('<div class="vm-layer"><div class="vm-rot">' +
        '<div class="m-topbar vm-bar"><button class="m-icbtn rp" data-v="back" title="返回系统列表">' + ic('arrow_back') + '</button><div class="vm-title"><b></b><small></small></div>' +
          '<button class="m-icbtn rp" data-v="restart" title="重启">' + ic('restart_alt') + '</button><button class="m-icbtn rp" data-v="off" title="关机">' + ic('power_settings_new') + '</button>' +
          '<button class="m-icbtn rp vm-b-land" data-v="land" title="横屏显示">' + ic('screen_rotation_alt') + '</button><button class="m-icbtn rp vm-b-full" data-v="full" title="全屏">' + ic('fullscreen') + '</button></div>' +
        '<div class="vm-stage"><div class="vm-box"></div>' +
          '<div class="vm-hint">' + ic('screen_rotation_alt', 's20') + '<span>横过来更好用</span><button class="m-btn text rp" data-v="land">横屏显示</button><button class="m-icbtn rp" data-v="hint-x" title="关闭提示">' + ic('close', 's20') + '</button></div></div>' +
        '<button class="vm-grab" data-v="grab" title="显示工具栏"><i></i></button></div></div>');
      view.appendChild(layer);
      const stage = q('.vm-stage', layer), box = q('.vm-box', layer);

      function start(os) {
        const meta = OSSim.SHELLS.find(s => s.id === os);
        if (!meta) return;
        if (cur) close(true);
        last = os; api.store.set('last', os);
        const s = VM.list().find(x => x.id === os) || meta;
        cur = { os, meta, land: false, full: false };
        layer.className = 'vm-layer on is-' + meta.form + (sys.W() < 370 ? ' narrow' : '');
        q('.vm-title b', layer).textContent = titleOf(s);
        q('.vm-title small', layer).textContent = '第 ' + depth + ' 层 · ' + (FORM[meta.form] || ['电脑'])[0];
        box.innerHTML = '';
        cur.vm = VM.create(box, { os, fast: fast || outerFast, onPower(a) { if (a === 'off') close(); }, onReady() { if (cur) cur.vm.focus(); } });
        layer.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.05,.7,.1,1)' });
        api.statusBar('light');
        if (unback) unback();
        unback = api.onBack(() => { if (cur && cur.full && !layer.classList.contains('peek')) peek(); else if (cur && cur.full) setFull(false); else close(); });
        sizeVars(); fit(); draw();
        clearTimeout(hintT);
        if (meta.form === 'desktop') { layer.classList.add('hint'); hintT = setTimeout(() => layer.classList.remove('hint'), 8000); }
        setTimeout(() => cur && cur.vm.focus(), 350);
      }
      function close(quiet) {
        if (!cur) return;
        cur.land = false; setFull(false);
        try { cur.vm.destroy(); } catch (e) {}
        cur = null; box.innerHTML = '';
        layer.className = 'vm-layer';
        clearTimeout(hintT); clearTimeout(peekT);
        if (unback) { unback(); unback = null; }
        if (!quiet) { api.statusBar('auto'); api.fullscreen(false); draw(); }
      }
      // 旋转用的尺寸：整块界面横过来时宽高互换
      function sizeVars() { layer.style.setProperty('--vm-lw', view.offsetWidth + 'px'); layer.style.setProperty('--vm-lh', view.offsetHeight + 'px'); }
      /* 画面尺寸：手机/平板按设备比例居中，电脑铺满（stage 的布局尺寸不受外层旋转影响） */
      function fit() {
        if (!cur) return;
        const W = stage.clientWidth, H = stage.clientHeight;
        if (!W || !H) return;
        let w = W, hh = H;
        const scr = cur.meta.screen;
        if (cur.meta.form !== 'desktop' && scr) { const r = scr.w / scr.h; if (W / H > r) w = Math.round(H * r); else hh = Math.round(W / r); }
        box.style.width = w + 'px'; box.style.height = hh + 'px';
      }
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => fit()); ro.observe(stage); }
      api.listen(window, 'resize', () => { sizeVars(); fit(); });
      const bars = () => api.fullscreen(!!(cur && (cur.full || cur.land)));   // 全屏或横屏时隐藏状态栏

      function setLand(on) {
        if (!cur) return;
        cur.land = on; sizeVars();
        layer.classList.toggle('land', on); layer.classList.remove('hint', 'peek');
        q('.vm-b-land', layer).title = on ? '竖屏显示' : '横屏显示';
        bars(); fit();
        cur.vm.focus();
      }
      function setFull(on) {
        if (!cur) return;
        cur.full = on;
        layer.classList.toggle('full', on); layer.classList.remove('peek');
        const b = q('.vm-b-full', layer);
        b.innerHTML = ic(on ? 'fullscreen_exit' : 'fullscreen'); b.title = on ? '退出全屏' : '全屏';
        bars(); fit();
      }
      function peek() {
        layer.classList.add('peek');
        clearTimeout(peekT);
        peekT = setTimeout(() => layer.classList.remove('peek'), 4000);
      }
      layer.addEventListener('click', e => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        const k = b.dataset.v;
        if (k === 'back') close();
        else if (k === 'restart') { if (cur) { cur.vm.restart(); api.snack('正在重启 ' + q('.vm-title b', layer).textContent); } }
        else if (k === 'off') { if (cur) cur.vm.powerOff(); }
        else if (k === 'land') setLand(!(cur && cur.land));
        else if (k === 'full') setFull(!(cur && cur.full));
        else if (k === 'grab') { if (layer.classList.contains('peek')) layer.classList.remove('peek'); else peek(); }
        else if (k === 'hint-x') { layer.classList.remove('hint'); clearTimeout(hintT); }
        if (layer.classList.contains('peek') && k !== 'grab') peek();
      });
      const grab = q('.vm-grab', layer);
      let gy = null;
      grab.addEventListener('pointerdown', e => { gy = e.clientY; });
      grab.addEventListener('pointermove', e => { if (gy != null && e.clientY - gy > 12) { gy = null; peek(); } });
      ['pointerup', 'pointercancel'].forEach(t => grab.addEventListener(t, () => { gy = null; }));

      api.on('resume', () => { if (cur) { api.statusBar('light'); bars(); } });
      api.on('destroy', () => { if (ro) ro.disconnect(); if (cur) { try { cur.vm.destroy(); } catch (e) {} cur = null; } });
    }
  });
})();
