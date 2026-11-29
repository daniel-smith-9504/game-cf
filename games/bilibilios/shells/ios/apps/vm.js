/* ===========================================================
   iOS · 虚拟机（系统套娃：在 iPhone 里运行任意 OSSim 系统，可以一层套一层）
   · 一打开就是"选择要启动的系统"：10 个系统的大卡片（两列），轻点一下立即开机；上次用过的排第一并带标记
   · 运行中：顶部工具栏（返回 = 关掉虚拟机回到列表、重启、关机、横屏显示、全屏）+ "第 N 层"
   · 手机/平板系统按设备比例居中；电脑系统铺满，竖屏时提示"横过来更好用"，
     "横屏显示"把画面转 90° 铺满屏幕（iframe 用 CSS 旋转，点按坐标由浏览器换算）
   · 全屏（沉浸）：隐藏工具栏和状态栏，顶部留一个小把手，轻点或下拉把手叫出工具栏
   · 客户机自己关机后回到系统列表；"更多"里有快速开机、抹掉虚拟硬盘
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* ---------- 应用图标：显示器里套一个窗口（原创） ---------- */
  NS.customIcons = NS.customIcons || {};
  NS.customIcons.vm = () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="vmA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7774ff"/><stop offset="1" stop-color="#3a2fc0"/></linearGradient>' +
    '<linearGradient id="vmB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ac8fa"/><stop offset="1" stop-color="#30c48d"/></linearGradient></defs><rect width="100" height="100" fill="url(#vmA)"/>' +
    '<rect x="15" y="21" width="70" height="48" rx="7" fill="#fff"/><rect x="20" y="26" width="60" height="38" rx="3.5" fill="#1b1850"/>' +
    '<rect x="29" y="32" width="42" height="27" rx="3.5" fill="url(#vmB)"/><path d="M29 35.5a3.5 3.5 0 0 1 3.5-3.5h35a3.5 3.5 0 0 1 3.5 3.5V39H29z" fill="#fff"/>' +
    '<circle cx="34" cy="35.6" r="1.5" fill="#ff5f57"/><circle cx="38.6" cy="35.6" r="1.5" fill="#febc2e"/><circle cx="43.2" cy="35.6" r="1.5" fill="#28c840"/>' +
    '<rect x="35" y="45" width="30" height="3.2" rx="1.6" fill="#fff" opacity=".9"/><rect x="35" y="51" width="19" height="3.2" rx="1.6" fill="#fff" opacity=".65"/>' +
    '<path d="M44 69h12l1.6 8H42.4z" fill="#d9d8ff"/><rect x="33" y="76.5" width="34" height="4.5" rx="2.25" fill="#fff"/></svg>';

  NS.sfDefine('vm-land', 'r:2.5,8.5,19,11,2.4|s:M6.5 5.6c2.9-2.3 8.1-2.3 11 0|s:M15.6 3.6l2 2-2.4 1.2');
  NS.sfDefine('vm-full', 's:M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  NS.sfDefine('vm-unfull', 's:M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5');
  NS.sfDefine('vm-desk', 'r:2.5,4,19,12.5,2|s:M9 20.5h6M12 16.5v4');
  NS.sfDefine('vm-phone', 'r:7,2.5,10,19,2.4|s:M10.6 5h2.8');
  NS.sfDefine('vm-tablet', 'r:4,3,16,18,2.4|C:12,18.3,.9');
  NS.sfDefine('vm-bolt', 'f:M13.4 2.5 5 13.6h6.2l-1 7.9 8.4-11.2h-6.2z');
  NS.sfDefine('vm-layers', 's:M12 3.5 3 8l9 4.5L21 8zM3 12.2l9 4.5 9-4.5M3 16.2l9 4.5 9-4.5');

  /* ---------- 系统标志（自绘，不是厂商原图） ---------- */
  const APPLE = 'M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.7 2.4 2.9 2.4 1.2 0 1.6-.8 3-.8s1.8.8 3 .8 2-1.2 2.8-2.3c.9-1.3 1.2-2.6 1.3-2.7-.1 0-2.6-1-2.6-4zM14.2 5.6c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z';
  const flag = (a, b, c, d) => '<path d="M24 32q12-6 24-1v19q-12-5-24 1z" fill="' + a + '"/><path d="M52 31q12 5 24-1v19q-12 6-24 1z" fill="' + b + '"/>' +
    '<path d="M24 55q12-6 24-1v19q-12-5-24 1z" fill="' + c + '"/><path d="M52 54q12 5 24-1v19q-12 6-24 1z" fill="' + d + '"/>';
  const n18 = '<text x="50" y="66" text-anchor="middle" font-size="44" font-weight="700" letter-spacing="-2" fill="#fff" font-family="-apple-system,system-ui,sans-serif">18</text>';
  const LOGO = {
    xp: ['#6cb2f5', '#3f8f34', flag('#f25022', '#7fba00', '#00a4ef', '#ffb900')],
    win7: ['#2a6fbf', '#0a1d3a', '<circle cx="50" cy="52" r="33" fill="#7cc4ff" opacity=".28"/>' + flag('#f65314', '#7cbb00', '#00a1f1', '#ffbb00')],
    win10: ['#1786db', '#004f9f', '<path d="M24 31l22-3.2V48H24zM50 27.3l27-3.8V48H50zM24 52h22v20.2L24 69zM50 52h27v24.5l-27-3.8z" fill="#fff"/>'],
    win11: ['#f4f8fd', '#d3e3f6', '<rect x="25" y="25" width="23.5" height="23.5" rx="2" fill="#0b6fd7"/><rect x="51.5" y="25" width="23.5" height="23.5" rx="2" fill="#1a87ea"/><rect x="25" y="51.5" width="23.5" height="23.5" rx="2" fill="#1a87ea"/><rect x="51.5" y="51.5" width="23.5" height="23.5" rx="2" fill="#38a2f5"/>'],
    ubuntu: ['#f26b32', '#c9421b', '<circle cx="50" cy="50" r="19" fill="none" stroke="#fff" stroke-width="6.5"/>' +
      [[75, 50], [37.5, 71.7], [37.5, 28.3]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="10.5" fill="#de5726"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#fff"/>').join('')],
    chromeos: ['#ffffff', '#e6ebf2', '<path d="M50 50 26.6 36.5a27 27 0 0 1 46.8 0z" fill="#ea4335"/><path d="M50 50 73.4 36.5A27 27 0 0 1 50 77z" fill="#fbbc04"/><path d="M50 50V77a27 27 0 0 1-23.4-40.5z" fill="#34a853"/><circle cx="50" cy="50" r="13" fill="#fff"/><circle cx="50" cy="50" r="10" fill="#4285f4"/>'],
    macos: ['#7c78ff', '#2c56d6', '<path transform="translate(21 19.5) scale(2.5)" d="' + APPLE + '" fill="#fff"/>'],
    ios: ['#ff6a8a', '#ff9d3b', n18],
    ipados: ['#4d8cff', '#9a5af5', n18],
    android: ['#ecf8ef', '#cbeed5', '<path d="M27 65a23 23 0 0 1 46 0z" fill="#3ddc84"/><path d="M36 45.5 30.5 37M64 45.5 69.5 37" stroke="#3ddc84" stroke-width="3.6" stroke-linecap="round"/><circle cx="39.5" cy="55" r="3.3" fill="#ecf8ef"/><circle cx="60.5" cy="55" r="3.3" fill="#ecf8ef"/>']
  };
  let logoN = 0;
  function logo(os, size) {
    const L = LOGO[os] || ['#8e8e93', '#48484a', ''];
    const id = 'vmlg' + (++logoN);
    return '<svg class="vm-logo" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + L[0] + '"/><stop offset="1" stop-color="' + L[1] + '"/></linearGradient></defs>' +
      '<rect width="100" height="100" rx="23" fill="url(#' + id + ')"/>' + L[2] + '</svg>';
  }
  const TITLE = { xp: 'Windows XP', win7: 'Windows 7', win10: 'Windows 10', win11: 'Windows 11', ubuntu: 'Ubuntu 24.04', chromeos: 'ChromeOS', macos: 'macOS Sequoia', ios: 'iOS 18', ipados: 'iPadOS 18', android: 'Android 15' };
  const FORM = { desktop: ['电脑', 'vm-desk'], phone: ['手机', 'vm-phone'], tablet: ['平板', 'vm-tablet'] };
  const titleOf = s => TITLE[s.id] || s.label || s.name;
  const subOf = s => FORM[s.form] ? FORM[s.form][0] + (/^(win|xp)/.test(s.id) && s.sub ? ' · ' + s.sub : '') : '';

  NS.defineApp({
    id: 'vm', name: '虚拟机', icon: 'vm', category: 'util', bg: 'var(--ios-gbg)',
    keywords: '模拟器 虚拟电脑 套娃 emulator virtual machine vm utm hyper-v virtual pc boxes 盒子',
    shortcuts: [{ title: '启动上次使用的系统', icon: 'play-fill', action: 'last' }],
    render(view, api) {
      const { ui, sys } = api;
      const sf = (n, s, w) => NS.sf(n, { size: s || 22, weight: w || 2 });
      const depth = OSSim.vm.depth + 1;                          // 在这里启动的系统运行在第几层
      const outerFast = new URLSearchParams(location.search).get('fast') === '1';
      let last = api.store.get('last', null), fast = !!api.store.get('fast', false);
      let cur = null, listEl = null, hintT = 0, peekT = 0;

      /* ================= 系统列表 ================= */
      ui.nav(view, {
        title: '虚拟机', large: true, bg: 'grouped', cls: 'vm-home',
        right: [{ icon: 'ellipsis-circle', onTap: (e, b) => more(b) }],
        render(el) { listEl = el; paint(); }
      });
      function systems() {
        const l = OSSim.vm.list();
        const i = l.findIndex(s => s.id === last);
        if (i > 0) l.unshift(l.splice(i, 1)[0]);
        return l;
      }
      function paint() {
        if (!listEl) return;
        listEl.innerHTML = '<div class="vm-lead"><b>选择要启动的系统</b><span>轻点一下就开机。每个系统都有自己的虚拟硬盘，和这台 iPhone 互不影响。</span></div>' +
          '<div class="vm-grid">' + systems().map(s => '<button class="vm-card" data-os="' + s.id + '">' + logo(s.id, 58) +
            (s.id === last ? '<span class="vm-tag">上次使用</span>' : '') +
            '<b>' + U.esc(titleOf(s)) + '</b><span class="vm-sub">' + NS.sf(FORM[s.form] ? FORM[s.form][1] : 'vm-desk', { size: 15, weight: 1.9 }) + U.esc(subOf(s)) + '</span></button>').join('') + '</div>' +
          '<div class="vm-foot">' + NS.sf('vm-layers', { size: 17, weight: 1.8 }) + '<span>' + (depth > 1 ? '这台 iPhone 本身就在第 ' + (depth - 1) + ' 层虚拟机里。' : '这是最外层的 iPhone。') +
          '在这里启动的系统运行在第 ' + depth + ' 层，进去以后还能再打开它自己的虚拟机。</span></div>';
      }
      U.on(view, 'click', '.vm-card', (e, c) => start(c.getAttribute('data-os')));

      function more(anchor) {
        api.sheet({ menu: true, anchor, items: [
          { text: '快速开机', sub: '跳过开机动画和登录', icon: 'vm-bolt', checked: fast, onTap: () => { fast = !fast; api.store.set('fast', fast); api.toast(fast ? '已打开快速开机' : '已关闭快速开机'); } },
          { text: '抹掉虚拟硬盘…', icon: 'trash', style: 'destructive', onTap: () => setTimeout(wipeMenu, 250) }
        ] });
      }
      function wipeMenu() {
        api.sheet({ title: '抹掉哪个系统的虚拟硬盘？', message: '会删除这个系统在虚拟机里保存的设置和文件，下次开机就像一台新电脑。',
          items: OSSim.vm.list().map(s => ({ text: titleOf(s), style: 'destructive', onTap: () => setTimeout(() => api.alert({
            title: '抹掉"' + titleOf(s) + '"？', message: '这个操作不能撤销。' + (cur && cur.os === s.id ? '正在运行的虚拟机会先关机。' : ''),
            buttons: [{ text: '取消', style: 'cancel' }, { text: '抹掉', style: 'destructive', onTap: async () => {
              if (cur && cur.os === s.id) close();
              await OSSim.vm.wipe(s.id); api.toast('已抹掉 ' + titleOf(s) + ' 的虚拟硬盘');
            } }] }), 250) })) });
      }

      /* ================= 运行中 ================= */
      // .vm-rot 是整块运行界面（工具栏 + 画面）；"横屏显示"时整块转 90°，工具栏也跟着横过来
      const run = U.h('<div class="vm-run"><div class="vm-rot">' +
        '<div class="vm-bar"><button class="ios-btn vm-back" data-k="back" aria-label="返回系统列表">' + sf('chevron-left', 23, 2.6) + '<span>系统</span></button>' +
          '<div class="vm-title"><b></b><small></small></div>' +
          '<div class="vm-tools"><button class="ios-btn" data-k="restart" aria-label="重启">' + sf('arrow-clockwise', 21, 2.1) + '</button>' +
          '<button class="ios-btn" data-k="off" aria-label="关机">' + sf('power', 21, 2.2) + '</button>' +
          '<button class="ios-btn vm-b-land" data-k="land" aria-label="横屏显示">' + sf('vm-land', 22, 1.9) + '</button>' +
          '<button class="ios-btn vm-b-full" data-k="full" aria-label="全屏">' + sf('vm-full', 20, 2.2) + '</button></div></div>' +
        '<div class="vm-stage"><div class="vm-box"></div>' +
          '<div class="vm-hint"><span class="vm-hint-ic">' + sf('vm-land', 22, 1.9) + '</span><span class="vm-hint-t">横过来更好用</span><button class="vm-hint-go" data-k="land">横屏显示</button><button class="vm-hint-x" data-k="hint-x" aria-label="关闭提示">' + sf('xmark', 13, 2.6) + '</button></div></div>' +
        '<button class="vm-grab" data-k="grab" aria-label="显示工具栏"><i></i></button></div></div>');
      view.appendChild(run);
      const stage = U.q('.vm-stage', run), box = U.q('.vm-box', run);

      function start(os) {
        const meta = OSSim.SHELLS.find(s => s.id === os);
        if (!meta) return;
        if (cur) close(true);
        last = os; api.store.set('last', os);
        const s = OSSim.vm.list().find(x => x.id === os) || meta;
        cur = { os, meta, land: false, full: false };
        run.className = 'vm-run on is-' + meta.form + (sys.metrics.w < 370 ? ' narrow' : '');
        U.q('.vm-title b', run).textContent = titleOf(s);
        U.q('.vm-title small', run).textContent = '第 ' + depth + ' 层 · ' + (FORM[meta.form] || ['电脑'])[0];
        box.innerHTML = '';
        cur.vm = OSSim.vm.create(box, {
          os, fast: fast || outerFast,
          onPower(a) { if (a === 'off') close(); },
          onReady() { if (cur) cur.vm.focus(); }
        });
        api.setStatusBar('light');
        fit(); paint();
        clearTimeout(hintT);
        if (meta.form === 'desktop') { run.classList.add('hint'); hintT = setTimeout(() => run.classList.remove('hint'), 8000); }
        setTimeout(() => cur && cur.vm.focus(), 350);
      }
      function close(quiet) {
        if (!cur) return;
        cur.land = false; setFull(false);
        try { cur.vm.destroy(); } catch (e) {}
        cur = null; box.innerHTML = '';
        run.className = 'vm-run';
        clearTimeout(hintT); clearTimeout(peekT);
        if (!quiet) { api.setStatusBar(null); paint(); }
      }
      /* 画面尺寸：手机/平板按设备比例居中，电脑铺满（stage 的布局尺寸不受外层旋转影响） */
      function fit() {
        if (!cur) return;
        const W = stage.clientWidth, H = stage.clientHeight;
        if (!W || !H) return;
        let w = W, h = H;
        const scr = cur.meta.screen;
        if (cur.meta.form !== 'desktop' && scr) { const r = scr.w / scr.h; if (W / H > r) w = Math.round(H * r); else h = Math.round(W / r); }
        box.style.width = w + 'px'; box.style.height = h + 'px';
      }
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => fit()); ro.observe(stage); }
      else api.listen(window, 'resize', fit);
      // 全屏或横屏时隐藏状态栏（横屏的 iPhone 本来就不显示状态栏）
      const bars = () => { if (sys.statusbar) sys.statusbar.hide(!!(cur && (cur.full || cur.land))); };

      function setLand(on) {
        if (!cur) return;
        cur.land = on; run.classList.toggle('land', on); run.classList.remove('hint', 'peek');
        U.q('.vm-b-land', run).setAttribute('aria-label', on ? '竖屏显示' : '横屏显示');
        bars(); fit();
        cur.vm.focus();
      }
      function setFull(on) {
        if (!cur) return;
        cur.full = on;
        run.classList.toggle('full', on); run.classList.remove('peek');
        const b = U.q('.vm-b-full', run);
        b.innerHTML = sf(on ? 'vm-unfull' : 'vm-full', 20, 2.2);
        b.setAttribute('aria-label', on ? '退出全屏' : '全屏');
        bars(); fit();
      }
      function peek() {
        run.classList.add('peek');
        clearTimeout(peekT);
        peekT = setTimeout(() => run.classList.remove('peek'), 4000);
      }
      U.on(run, 'click', '[data-k]', (e, b) => {
        const k = b.getAttribute('data-k');
        if (k === 'back') close();
        else if (k === 'restart') { if (cur) { cur.vm.restart(); api.toast('正在重启 ' + U.q('.vm-title b', run).textContent); } }
        else if (k === 'off') { if (cur) cur.vm.powerOff(); }
        else if (k === 'land') setLand(!(cur && cur.land));
        else if (k === 'full') setFull(!(cur && cur.full));
        else if (k === 'grab') { if (run.classList.contains('peek')) run.classList.remove('peek'); else peek(); }
        else if (k === 'hint-x') { run.classList.remove('hint'); clearTimeout(hintT); }
        if (run.classList.contains('peek') && k !== 'grab') peek();
      });
      // 把手往下拉也能叫出工具栏
      const grab = U.q('.vm-grab', run);
      let gy = null;
      grab.addEventListener('pointerdown', e => { gy = e.clientY; });
      grab.addEventListener('pointermove', e => { if (gy != null && e.clientY - gy > 12) { gy = null; peek(); } });
      ['pointerup', 'pointercancel'].forEach(t => grab.addEventListener(t, () => { gy = null; }));

      return {
        onShow() { if (cur) { api.setStatusBar('light'); bars(); setTimeout(() => cur && cur.vm.focus(), 300); } },
        onHide() { if (cur && (cur.full || cur.land)) sys.statusbar.hide(false); },
        onAction(a) { if (a === 'last') start(last || 'win11'); },
        onTerminate() {
          if (ro) ro.disconnect();
          if (cur) { if (cur.full || cur.land) sys.statusbar.hide(false); try { cur.vm.destroy(); } catch (e) {} cur = null; }
        }
      };
    }
  });
})();
