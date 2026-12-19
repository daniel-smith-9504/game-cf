/* ===========================================================
   OSSim 内核 · entry.js —— 入口选择页（设备陈列）+ 手机横屏启动器
   OSSim.entry.show(app)   显示选择页（首次打开、不带 os 参数、最外层时由 runtime.start 调用）：
                           每个系统画成一台迷你真机（shared/art/osminis.js），点一下屏幕放大铺满再开机
   OSSim.entry.launch(id)  启动一个系统：电脑上直接 runtime.boot；触屏设备上先请求全屏 + 锁方向，
                           桌面系统和 iPadOS 再放进"横屏舞台"（OSSim.landscape.run）
                           选择页里点设备时拆成两步：prepare(id) 在手势里同步请求全屏，过渡动画播完再真正开机
   OSSim.landscape         横屏舞台：顶层只放一个 iframe（index.html?os=<id>&rot=1，与顶层同一套存储），
                           视口是竖屏且"强制横屏"开着时把 iframe 宽高互换并旋转 90°；视口变横就直接铺满（不重载）
     .active .forced .rotated  .setForced(v)  .canFull() .isFull() .toggleFull()  .run(id)
   内层（rot=1）关机/回选择页时发 { ossim:'rot-exit', action } 给顶层：顶层拆掉舞台，在竖屏下显示关机屏/入口选择页
   预下载（OSSim.runtime.prefetch，只进 HTTP 缓存不执行）：入口页画完后空闲时预下载"上次使用"的系统；
     手指按下 / 鼠标停在设备卡片上 0.1 秒时预下载那一个；点下去开机时直接复用
   页脚右侧「汇报 Bug」按钮 + 弹窗在 core/bugreport.js（OSSim.bug），这里只放按钮、转交点击
   作品名（用户看到的）= BiliBiliOS；代码里的命名空间 OSSim、存储键、文件名不变
   =========================================================== */
(function () {
  'use strict';
  /* 宣传视频的 BV 号（如 'BV1xx411c7mD'）。填了：入口页「三连+去关注」按钮第一下打开这个视频（三连），再点一下打开 UP 主空间页（关注），之后轮流；
     空字符串：按钮只打开 UP 主空间页 */
  const PROMO_BV = 'BV1H5ytzkEC2';
  const AUTHOR_MID = 1987439458;   // UP 主「土豆味小哲」，与 shared/toy/toy.js 的 AUTHOR_MID 相同（Toy SDK 还没加载完时用）
  let promoVideoDone = false;      // 本次打开页面里已经开过宣传视频：下一次点按钮开空间页
  const OSSim = window.OSSim;
  const { h, esc } = OSSim.u;
  const SHORT = { xp: 'Windows XP', win7: 'Windows 7', win10: 'Windows 10', win11: 'Windows 11', ubuntu: 'Ubuntu', chromeos: 'ChromeOS', macos: 'macOS', ios: 'iOS', ipados: 'iPadOS', android: 'Android' };
  const FORM = { desktop: '电脑', phone: '手机', tablet: '平板' };
  const prefs = () => OSSim.store.ns('_boot');
  const meta = id => (OSSim.SHELLS || []).find(s => s.id === id);
  const label = m => (SHORT[m.id] || m.name) + (m.sub ? ' ' + m.sub : '');
  const params = new URLSearchParams(location.search);
  const isTouch = () => !!(OSSim.touch && OSSim.touch.wanted && OSSim.touch.wanted());

  /* ================= 全屏 / 锁方向（失败一律静默） ================= */
  const D = document.documentElement;
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function canFull() { return !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) && (D.requestFullscreen || D.webkitRequestFullscreen)); }
  function lock(o) { try { const so = window.screen.orientation; if (so && so.lock) so.lock(o).catch(() => {}); } catch (e) {} }
  function unlock() { try { const so = window.screen.orientation; if (so && so.unlock) so.unlock(); } catch (e) {} }
  function enterFull(o) {
    if (isFull()) { if (o) lock(o); return; }
    if (!canFull()) return;
    try {
      const p = D.requestFullscreen ? D.requestFullscreen({ navigationUI: 'hide' }) : D.webkitRequestFullscreen();
      if (p && p.then) p.then(() => o && lock(o), () => {}); else if (o) setTimeout(() => lock(o), 300);
    } catch (e) {}
  }
  function exitFull() {
    try { const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }

  /* ================= 横屏舞台 ================= */
  const LS = OSSim.landscape = {
    active: false, rotated: false, frame: null,
    get forced() { return prefs().get('rotate', true) !== false; },
    canFull, isFull,
    toggleFull() { if (isFull()) exitFull(); else enterFull(LS.active && LS.forced ? 'landscape' : null); },
    setForced(v) {
      prefs().set('rotate', !!v);
      if (isFull()) { if (v) lock('landscape'); else unlock(); }
      layout();
    },
    run
  };
  let host = null, offs = [];
  function layout() {
    const fr = LS.frame;
    if (!fr) return;
    const W = window.innerWidth, H = window.innerHeight, rot = LS.forced && H > W;
    LS.rotated = rot;
    Object.assign(fr.style, rot
      ? { width: H + 'px', height: W + 'px', transform: 'translateX(' + W + 'px) rotate(90deg)' }
      : { width: W + 'px', height: H + 'px', transform: '' });
  }
  function run(id) {
    OSSim.runtime.unmount();
    host = document.getElementById('ossim');
    host.innerHTML = '';
    const u = new URLSearchParams({ os: id, rot: '1' });
    ['touch', 'fast', 'app', 'nocache'].forEach(k => { if (params.get(k)) u.set(k, params.get(k)); });
    const fr = document.createElement('iframe');
    fr.className = 'ossim-rot-frame';
    fr.title = SHORT[id] || id;
    fr.setAttribute('allow', 'fullscreen; autoplay; clipboard-read; clipboard-write; camera; microphone');
    fr.setAttribute('allowfullscreen', '');
    fr.src = location.pathname + '?' + u.toString();
    host.appendChild(fr);
    LS.frame = fr; LS.active = true;
    layout();
    const on = (t, type, fn) => { t.addEventListener(type, fn); offs.push(() => t.removeEventListener(type, fn)); };
    on(window, 'resize', layout);
    if (window.visualViewport) on(window.visualViewport, 'resize', layout);
    on(window, 'orientationchange', () => setTimeout(layout, 120));
    on(window, 'message', e => {
      if (e.source !== fr.contentWindow || !e.data || e.data.ossim !== 'rot-exit') return;
      stop();
      OSSim.runtime.power(e.data.action === 'off' ? 'off' : 'menu');
    });
    fr.addEventListener('load', () => { try { fr.contentWindow.focus(); } catch (e) {} });
  }
  function stop() {
    offs.splice(0).forEach(f => f());
    if (LS.frame) LS.frame.remove();
    LS.frame = null; LS.active = false; LS.rotated = false;
    unlock();
  }

  /* ================= 启动 ================= */
  let leaving = null;
  // 触屏设备上桌面系统和 iPadOS 走横屏舞台
  const staged = m => !!(m && !OSSim.nest && !OSSim.rot && isTouch() && (m.form === 'desktop' || m.form === 'tablet'));
  // 同步部分：必须在用户手势（轻点/回车）的同一调用栈里执行——触屏设备上请求全屏 + 锁方向。返回"真正开机"的函数（可以稍后再调）
  // o 原样交给 runtime.boot（如 { restart: true } → 显示"正在重新启动"）
  function prepare(id, o) {
    const m = meta(id);
    if (!m || OSSim.nest || OSSim.rot || !isTouch()) { prefetch(id); return () => OSSim.runtime.boot(id, o); }
    const land = staged(m);
    enterFull(land ? 'landscape' : 'portrait');           // 只有在用户轻点里调用才可能成功
    prefetch(id);                                         // 横屏舞台里的内层和顶层同源同地址，同样命中这次预下载
    if (!land) return () => OSSim.runtime.boot(id, o);
    return () => { prefs().set('last', id); run(id); };
  }
  // 预下载（只进 HTTP 缓存、不执行）：开机过渡动画期间、手指按下/鼠标停在卡片上时、入口页画完后空闲时。
  // 地址与 runtime.boot 完全相同，开机时直接复用；发布包 = bundle.css/bundle.js，开发时 = 散文件（见 runtime.js"预下载"）
  function prefetch(id) {
    try { const p = OSSim.runtime && OSSim.runtime.prefetch && OSSim.runtime.prefetch(id); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  // 入口页画完之后再开始：等 load（字体、图片都到了），再等浏览器空闲（不支持 requestIdleCallback 的用 1.5 秒）
  function afterPaint(fn) {
    const idle = () => {
      if (window.requestIdleCallback) requestIdleCallback(() => fn(), { timeout: 3000 });
      else setTimeout(fn, 1500);
    };
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
  }
  function launch(id, o) {
    if (leaving) leaving();
    prepare(id, o)();
  }

  /* ================= 入口选择页（设备陈列） ================= */
  const YEAR = { xp: 2001, win7: 2009, win10: 2015, win11: 2021, ubuntu: 2024, chromeos: 2011, macos: 2024, ios: 2024, ipados: 2024, android: 2024 };
  // 屏幕光在台面上的反光颜色
  const GLOW = { xp: '#5aa2f2', win7: '#3d9cf0', win10: '#2f7ff0', win11: '#5aa8ff', ubuntu: '#e9622a', chromeos: '#b8a6f2', macos: '#9d6cf0', ios: '#8a5ce0', ipados: '#f0607a', android: '#6cc39f' };
  const devOf = m => OSSim.art && OSSim.art.osMiniDev ? OSSim.art.osMiniDev(m.id) : ({ phone: 'phone', tablet: 'tablet' }[m.form] || 'monitor');
  /* ---- 标题区：全部自绘 SVG，不用任何字体 ----
     标志 = 窗口里套窗口（套娃）；字标「BiliBiliOS」= 几何单线（笔画 7，字高 40）：B = 竖 + 上小下大两个半圆碗，i = 方点 + 竖（x 高 10.5 起），
     l = 通高竖，O = 圆角方，S = 两个半圆拼；前一个 Bili 的 i 点用粉色、后一个用蓝色作点缀，其余白色。字间距：直对直 7、碗/圆对直 6；
     副标题「多系统模拟器」= 12×12 网格上的几何单线字，字距放宽到和字标一样宽（entry.css 里两者宽度相同） */
  const MARK = '<svg class="oe-mark" viewBox="0 0 56 56" aria-hidden="true">' +
    '<rect x="2" y="5" width="52" height="46" rx="8" fill="#e9eef6"/><circle cx="9" cy="10.5" r="1.9" fill="#10141c" opacity=".55"/><circle cx="15" cy="10.5" r="1.9" fill="#10141c" opacity=".55"/>' +
    '<rect x="6" y="16" width="44" height="31" rx="3.5" fill="#10141c"/><rect x="11" y="20" width="31" height="23" rx="3.5" fill="#6ea3ff"/>' +
    '<rect x="14" y="26" width="25" height="14" rx="2" fill="#10141c"/><rect x="17.5" y="29" width="14" height="8" rx="1.6" fill="#ffb547"/></svg>';
  const PINK = '#fb7299', BLUE = '#23ade5';
  const B = x => '<path d="M' + x + ' 19H' + (x + 12) + 'A8.75 8.75 0 0 1 ' + (x + 12) + ' 36.5H' + x + 'V3.5H' + (x + 11) + 'A7.75 7.75 0 0 1 ' + (x + 11) + ' 19H' + x + '"/>';
  const I = x => '<path d="M' + x + ' 10.5V40"/>', L = x => '<path d="M' + x + ' 0V40"/>';
  const DOT = (x, c) => '<rect x="' + (x - 3.5) + '" y="0" width="7" height="7" fill="' + c + '"/>';
  const WORD = '<svg class="oe-word" viewBox="0 0 220.5 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="7">' +
    B(3.5) + I(37.25) + L(51.25) + I(65.25) + B(79.25) + I(113) + L(127) + I(141) +
    '<rect x="154" y="3.5" width="27" height="33" rx="10"/>' +
    '<path d="M217 3.5H202.25A8.25 8.25 0 0 0 202.25 20H208.75A8.25 8.25 0 0 1 208.75 36.5H194"/>' +
    '</g>' + DOT(37.25, PINK) + DOT(65.25, PINK) + DOT(113, BLUE) + DOT(141, BLUE) + '</svg>';
  const CN = [   // 多 系 统 模 拟 器
    'M6.2 .7L3.6 3.3M5.2 1.7H10.4L5.8 5.2M6 3L7.4 4.2M4.6 5.8L1.2 9.2M3.4 7H11.2L4.4 11.4M5.2 8.4L6.8 9.6',
    'M10.8 .8L3.6 1.9M6.8 1.9L4.4 4.3H7.6M7.8 3.4L3.4 7.8H9.6M8.6 6.6L10.2 8.2M6.6 7.8V11.2H5.2M3.6 9.4L2 11M9.4 9.4L11 11',
    'M3.6 .8L1.3 3.6H3.4M3.8 3L1 7.4H4.4M.9 10.9L4.4 9.4M8.4 .8V2.1M5.6 2.3H11.3M8 2.3L6.2 5.4H10.4M9.3 4L10.7 5.6M7.4 6.6V8.6L5.6 11.2M9.4 6.6V11H11.3V9.6',
    'M.8 3.4H4.6M2.7 .8V11.3M2.7 4.8L.8 8.4M2.9 5.6L4.4 7.4M5.4 1.9H11.3M7.2 .8V2.8M9.6 .8V2.8M6.4 3.9H10.4V7.2H6.4ZM6.4 5.55H10.4M5.4 8.6H11.3M8.4 7.2V8.6L5.6 11.3M8.8 9.2L11.3 11.3',
    'M.8 3.6H4.4M2.7 .8V10.9H1.5M.8 8.8L4.4 6.6M5.9 2V9.3L7.7 8M7.7 3.6L8.7 5.6M10.5 .9V5.2L6.6 11.2M9.7 8.4L11.3 10.6',
    'M1.4 .8H5V3.4H1.4ZM7 .8H10.6V3.4H7ZM.8 5.4H11.2M6 3.9V5.4L3 8M6.6 5.9L9.4 8M8.6 4.2L9.6 5M1.4 8.8H5V11.3H1.4ZM7 8.8H10.6V11.3H7Z'
  ];
  const CN_GAP = 11;   // viewBox 宽 = 6×12 + 5×11 + 2 = 129
  const SUBTITLE = '<svg class="oe-cn" viewBox="-1 -1 ' + (CN.length * 12 + (CN.length - 1) * CN_GAP + 2) + ' 14" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter">' +
    CN.map((d, i) => '<path transform="translate(' + i * (12 + CN_GAP) + ' 0)" d="' + d + '"/>').join('') + '</g></svg>';
  // 虚拟机说明前的小图标：错开叠放的三层窗口
  const VM_IC = '<svg class="oe-vm-ic" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="3" width="21" height="16" rx="3.5" fill="none" stroke="#6ea3ff" stroke-width="2"/>' +
    '<rect x="7" y="9" width="21" height="16" rx="3.5" fill="#151b28" stroke="#a9c6ff" stroke-width="2"/><rect x="12" y="15" width="20" height="16" rx="3.5" fill="#ffb547"/>' +
    '<rect x="15" y="18.5" width="14" height="2" rx="1" fill="#151b28" opacity=".55"/></svg>';
  const DOTS = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5.5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="18.5" cy="12" r="1.9" fill="currentColor"/></svg>';

  // 一张卡片 = 一台"迷你真机"（屏幕里是该系统的缩略画面，shared/art/osminis.js）+ 下方的标志、名称、版本和年份
  function card(m, last) {
    const A = OSSim.art || {}, dev = devOf(m);
    const logo = A.osLogo ? A.osLogo(m.id, 26) : '';
    const sub = (m.sub ? '<span class="oe-ver">' + esc(m.sub) + ' · </span>' : '') + (YEAR[m.id] || '');
    return '<div class="oe-card' + (last ? ' last' : '') + '" data-id="' + m.id + '" data-dev="' + dev + '" style="--oe-glow:' + (GLOW[m.id] || '#7fb0ff') + '">' +
      '<button class="oe-go" type="button" data-id="' + m.id + '" aria-label="启动 ' + esc(label(m)) + '（' + (FORM[m.form] || '电脑') + '）">' +
        '<span class="oe-stage"><span class="oe-floor"></span><span class="oe-dev"><span class="oe-lift">' +
          '<span class="oe-bez"><span class="oe-scr">' + (A.osMini ? A.osMini(m.id) : '') + '</span></span>' +
          (dev === 'monitor' ? '<span class="oe-neck"></span><span class="oe-base"></span>' : dev === 'laptop' ? '<span class="oe-deck"></span>' : '') +
        '</span></span></span>' +
        '<span class="oe-info"><span class="oe-logo">' + logo + '</span>' +
          '<span class="oe-name">' + esc(SHORT[m.id] || m.name) + '</span><span class="oe-sub">' + sub + '</span></span>' +
        (last ? '<span class="oe-last">上次使用</span>' : '') +
      '</button>' +
      '<button class="oe-more" type="button" data-id="' + m.id + '" title="更多" aria-label="更多：' + esc(label(m)) + '" aria-haspopup="menu">' + DOTS + '</button></div>';
  }

  function show(app) {
    app = app || document.getElementById('ossim');
    if (leaving) leaving();
    app.innerHTML = '';
    const list = OSSim.SHELLS || [], last = prefs().get('last', null);
    const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    const ordered = list.filter(m => m.form === 'desktop').concat(list.filter(m => m.form !== 'desktop'));   // 电脑在前，手机平板在后
    // 虚拟机里（nest>0）已经在用虚拟机了，不再显示"怎么解锁虚拟机"
    const root = h('<div class="ossim-entry' + (OSSim.nest ? ' oe-nested' : '') + '"><div class="oe-wrap"><main class="oe-main">' +
      '<header class="oe-head">' +
        '<h1 class="oe-brand"><span class="oe-sr">BiliBiliOS 多系统模拟器</span>' + MARK + '<span class="oe-type">' + WORD + SUBTITLE + '</span></h1>' +
        '<div class="oe-vm">' + VM_IC + '<p><b>每个系统里都有一台「虚拟机」</b>，能在系统里再开系统，<b>无限套娃</b>。<br>' +
          '三连宣传视频并关注 UP 主 <em>土豆味小哲</em> 即可解锁。</p>' +
          '<button class="oe-promo" type="button" aria-label="三连+去关注：' + (PROMO_BV ? '打开宣传视频，再点一下打开' : '打开') + ' UP 主土豆味小哲的 B 站空间">三连+去关注</button></div>' +
      '</header>' +
      '<div class="oe-grid">' + ordered.map(m => card(m, m.id === last)).join('') + '</div></main>' +
      '<footer class="oe-foot' + (OSSim.bug ? ' oe-foot-bug' : '') + '"><p><span class="oe-hint">' + (fine ? '点一下设备开机（方向键 + Enter 也行）· 右键可清空数据' : '轻点设备开机 · 长按可清空数据') + ' · 各系统数据互不影响 · </span>' +
        'BiliBiliOS ' + esc(OSSim.version || '') + ' · 界面复刻学习作品 · 与 Microsoft、Apple、Canonical、Google 无关 · 不含任何真实系统文件</p>' +
        (OSSim.bug ? OSSim.bug.button() : '') + '</footer>' +   // 右下角「汇报 Bug」（core/bugreport.js；虚拟机内层也有）
    '</div></div>');
    app.appendChild(root);
    const gos = Array.from(root.querySelectorAll('.oe-go'));

    /* ---- 一屏放下：按可用宽高选列数、卡片宽度和档位 ----
       卡片高 = (宽 - 2×左右内边距 - 2) × 0.68 + 上内边距 + 下内边距 + 2 + 信息栏高；SZ 与 entry.css 的 l / m / s 档一一对应 */
    const SZ = { l: [8, 4, 8, 38], m: [6, 4, 7, 37], s: [5, 3, 6, 31] };   // [左右内边距, 上, 下, 信息栏高]
    const RATIO = 0.68, MAXW = 300;
    const wrap = root.firstChild, head = wrap.querySelector('.oe-head'), foot = wrap.querySelector('.oe-foot'), grid = wrap.querySelector('.oe-grid');
    const byHeight = (h, k) => { const z = SZ[k]; return (h - z[1] - z[2] - 2 - z[3]) / RATIO + 2 * z[0] + 2; };
    function fit() {
      if (!root.isConnected) return;
      const cs = getComputedStyle(wrap), px = v => parseFloat(v) || 0;
      const W = root.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight) - 1;
      const H = root.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom) - head.offsetHeight - px(getComputedStyle(head).marginBottom) -
        foot.offsetHeight - px(getComputedStyle(foot).marginTop) - 2;
      const opts = [5, 4, 3, 2].map(cols => {
        const rows = Math.ceil(gos.length / cols);
        const gap = Math.max(8, Math.min(16, Math.round(Math.min(MAXW, W / cols) * .06))), rgap = Math.max(10, gap);
        const byW = (W - (cols - 1) * gap) / cols, rowH = (H - (rows - 1) * rgap) / rows;
        // 档位从大到小试：l ≥ 200px、m ≥ 140px，都不够就用 s（信息栏更矮，卡片能再大一点）
        let k = 's', cw = Math.min(MAXW, byW, byHeight(rowH, 's'));
        for (const kk of ['l', 'm']) { const c = Math.min(MAXW, byW, byHeight(rowH, kk)); if (c >= (kk === 'l' ? 200 : 140)) { k = kk; cw = c; break; } }
        return { cols, gap, rgap, k, cw: Math.max(60, Math.floor(cw)) };
      });
      // 尽量多列（行少，横屏放得下）；但列多导致卡片比最好情况小 20% 以上时就少一列
      const top = Math.max.apply(null, opts.map(o => o.cw));
      const best = opts.find(o => o.cw >= top * .8) || opts[0];
      root.dataset.sz = best.k;
      root.style.setProperty('--oe-cw', best.cw + 'px');
      root.style.setProperty('--oe-gap', best.gap + 'px');
      root.style.setProperty('--oe-rgap', best.rgap + 'px');
      grid.style.width = (best.cols * best.cw + (best.cols - 1) * best.gap) + 'px';
    }
    fit();
    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); } catch (e) {}
    let pop = null, lp = null, swallow = 0;

    /* ---- 更多菜单 / 清空确认 ---- */
    function closePop(refocus) {
      if (!pop) return;
      const p = pop; pop = null; p.scrim.remove(); p.el.remove();
      if (refocus) { const b = root.querySelector('.oe-go[data-id="' + p.id + '"]'); if (b) b.focus({ preventScroll: true }); }
    }
    function openPop(id, x, y) {
      if (pop && pop.id === id) return;
      closePop();
      const m = meta(id);
      const scrim = h('<div class="oe-scrim"></div>');
      const el = h('<div class="oe-pop" role="menu"><div class="oe-pop-h">' + esc(label(m)) + '</div>' +
        '<button type="button" role="menuitem" data-act="wipe">清空这个系统的数据</button></div>');
      root.appendChild(scrim); root.appendChild(el);
      pop = { id, el, scrim };
      scrim.addEventListener('click', () => { if (Date.now() >= swallow) closePop(true); });   // 长按松手的那次点击不算
      scrim.addEventListener('contextmenu', e => { e.preventDefault(); closePop(true); });
      const place = () => {
        const r = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
        el.style.left = Math.round(Math.max(12, Math.min(x - r.width + 8, W - r.width - 12))) + 'px';
        el.style.top = Math.round(Math.max(12, y + r.height + 12 > H ? y - r.height - 4 : y + 4)) + 'px';
      };
      place();
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        const act = b.getAttribute('data-act');
        if (act === 'wipe') {
          el.innerHTML = '<div class="oe-pop-h">清空数据</div><p class="oe-pop-t">清空「' + esc(label(m)) + '」的全部设置和文件？清空后无法恢复。</p>' +
            '<div class="oe-pop-btns"><button type="button" data-act="cancel">取消</button><button type="button" class="danger" data-act="confirm">清空</button></div>';
          place(); el.querySelector('[data-act="cancel"]').focus();
        } else if (act === 'cancel') closePop(true);
        else if (act === 'confirm') {
          b.disabled = true;
          await OSSim.store.wipe(id);
          closePop(true);
          toast('已清空 ' + (SHORT[id] || m.name) + ' 的数据');
        }
      });
      const first = el.querySelector('button'); if (first) first.focus({ preventScroll: true });
    }
    function toast(t) {
      const el = h('<div class="oe-toast" role="status"></div>'); el.textContent = t;
      root.appendChild(el); requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2200);
    }

    /* ---- 「三连+去关注」：Toy 里用 OSSim.toy 打开（App 里优先 App 自己的页面，和 gate.js 验证框的"去关注"同一套）；
       不在 Toy 里（本地开发、普通网页）在新标签页打开。填了 PROMO_BV：先开视频（三连），下一次点开空间页（关注），之后轮流 ---- */
    let promoBusy = false;
    function promo() {
      if (promoBusy) return;
      const T = OSSim.toy, video = !!PROMO_BV && !promoVideoDone;
      const url = video ? 'https://www.bilibili.com/video/' + PROMO_BV : 'https://space.bilibili.com/' + ((T && T.AUTHOR_MID) || AUTHOR_MID);
      const done = () => {
        promoVideoDone = video;
        tell(video ? '三连完回来，再点一次去关注' : '关注后在任意系统里打开「虚拟机」就能用');
      };
      // 不在 Toy 里：同步打开（留在点击手势里，免得被当成弹窗拦掉）
      if (!T || (T.mock ? T.mock.env === 'none' : !T.inIframe)) { openTab(url); done(); return; }
      promoBusy = true;   // App 里依次试几种打开方式要几秒，期间别重复打开
      (async () => {
        try {
          if (!(await T.ready())) openTab(url);                                // 在别的网页的 iframe 里，不是 Toy
          else await (video ? T.openVideo(PROMO_BV) : T.openAuthor());
          done();
        } catch (e) { toast(T.explain ? T.explain(e) : '打开失败，请稍后再试'); }
        promoBusy = false;
      })();
    }
    function openTab(url) { try { window.open(url, '_blank', 'noopener'); } catch (e) {} }
    // 提示一句；页面已经被切走（App 里打开了 B 站自己的页面）就等回来再提示
    function tell(msg) {
      if (!document.hidden) return toast(msg);
      const back = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', back);
        if (root.isConnected) setTimeout(() => toast(msg), 300);
      };
      document.addEventListener('visibilitychange', back);
    }

    /* ---- 开机：全屏请求在点按/回车里同步发出，然后屏幕放大铺满，再走原来的开机流程 ---- */
    let busy = false;
    function start(btn) {
      if (busy) return;
      busy = true;
      closePop(); cancelLp();
      const id = btn.getAttribute('data-id');
      const go = prepare(id);                 // 同步：requestFullscreen 必须在用户手势里调用，不能被动画延后
      zoom(btn, id, () => { leave(); go(); });
    }
    // 过渡：新画一份该系统的屏幕，放在铺满视口的位置，用 transform 从卡片里屏幕的位置/大小放大到铺满（只动 transform 和 opacity）
    function zoom(btn, id, done) {
      let fin = false;
      const end = () => { if (fin) return; fin = true; window.removeEventListener('resize', snap); done(); };
      const snap = () => z && z.classList.add('oe-zoom-black');     // 动画中途视口变了（进入全屏/转屏）：直接黑屏
      const scr = btn.querySelector('.oe-scr'), r = scr && scr.getBoundingClientRect();
      let z = null;
      if (!r || !r.width || !OSSim.art || !OSSim.art.osMini) return end();
      root.classList.add('oe-busy');
      const W = window.innerWidth, H = window.innerHeight, card = btn.closest('.oe-card');
      const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const rot = staged(meta(id)) && LS.forced && H > W;           // 竖屏手机开桌面系统：边放大边转成横屏，接上横屏舞台
      const k = rot ? Math.max(H / r.width, W / r.height) : Math.max(W / r.width, H / r.height);
      const fw = r.width * k, fh = r.height * k;
      z = h('<div class="oe-zoom" aria-hidden="true"><b></b><div class="oe-zoom-scr">' + (reduce ? '' : OSSim.art.osMini(id)) + '<i></i></div></div>');
      const bg = z.firstChild, s = z.lastChild, black = s.lastChild;
      const br = getComputedStyle(scr).borderTopLeftRadius;           // 圆角跟着等比放大（百分比圆角本来就等比）
      Object.assign(s.style, { width: fw + 'px', height: fh + 'px', left: (W - fw) / 2 + 'px', top: (H - fh) / 2 + 'px',
        borderRadius: /%/.test(br) ? getComputedStyle(scr).borderRadius : (parseFloat(br) || 0) * k + 'px' });
      if (reduce) s.style.display = 'none';
      root.appendChild(z);
      window.addEventListener('resize', snap);
      if (!z.animate) return end();
      if (reduce) { bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' }).onfinish = end; setTimeout(end, 600); return; }
      if (card) card.classList.add('oe-off');                         // 卡片里那台设备的屏幕"飞走"后变黑
      const T = 420, ease = 'cubic-bezier(.32,.72,.16,1)';
      const from = 'translate(' + (r.left + r.width / 2 - W / 2) + 'px,' + (r.top + r.height / 2 - H / 2) + 'px) rotate(0deg) scale(' + (1 / k) + ')';
      const to = 'translate(0px,0px) rotate(' + (rot ? 90 : 0) + 'deg) scale(1)';
      bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T * .7, easing: 'ease-out', fill: 'forwards' });
      black.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], { duration: T, fill: 'forwards' });
      s.animate([{ transform: from }, { transform: to }], { duration: T, easing: ease, fill: 'forwards' }).onfinish = end;
      setTimeout(end, T + 500);                                        // 后台标签页里动画可能不跑：兜底
    }

    /* ---- 点按 / 右键 / 长按 ---- */
    root.addEventListener('touchstart', () => {}, { passive: true });   // iOS Safari 需要它才显示 :active 按下效果
    root.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t || !root.contains(t) || busy) return;
      if (t.classList.contains('oe-go')) { if (Date.now() < swallow) return; start(t); }
      else if (t.classList.contains('oe-more')) { const r = t.getBoundingClientRect(); openPop(t.getAttribute('data-id'), r.right, r.bottom); }
      else if (t.classList.contains('oe-promo')) promo();
      else if (t.classList.contains('oe-bug') && OSSim.bug) { closePop(); OSSim.bug.open(root); }
    });
    root.addEventListener('contextmenu', e => {
      const c = e.target.closest('.oe-card'); if (!c) return;
      e.preventDefault();
      if (!busy) openPop(c.getAttribute('data-id'), e.clientX + 8, e.clientY);
    });
    root.addEventListener('pointerdown', e => {
      const c = e.target.closest('.oe-card');
      if (!c || busy || e.pointerType === 'mouse' || e.target.closest('.oe-more')) return;
      const x = e.clientX, y = e.clientY;
      lp = { x, y, t: setTimeout(() => { lp = null; swallow = Date.now() + 700; try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(20); } catch (er) {} openPop(c.getAttribute('data-id'), x + 8, y); }, 520) };
    });
    const cancelLp = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
    root.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) cancelLp(); });
    ['pointerup', 'pointercancel', 'scroll'].forEach(t => root.addEventListener(t, cancelLp, true));

    /* ---- 预下载（只进 HTTP 缓存、不执行，不影响首屏）----
       入口页画完后空闲时：预下载"上次使用"的系统（还没用过就只预下载进系统才用的内核）；
       手指按下 / 触屏 pointerenter：立即预下载那一个；鼠标停在卡片上 0.1 秒：预下载那一个（鼠标只是扫过一排卡片不算，免得 10 个系统都下一遍） */
    afterPaint(() => { if (root.isConnected && !busy) prefetch(last); });
    let hoverT = null;
    root.querySelectorAll('.oe-card').forEach(c => {
      const id = c.getAttribute('data-id');
      c.addEventListener('pointerenter', e => {
        clearTimeout(hoverT);
        if (e.pointerType !== 'mouse') { if (!busy) prefetch(id); return; }
        hoverT = setTimeout(() => { if (!busy && root.isConnected) prefetch(id); }, 100);
      });
      c.addEventListener('pointerleave', () => clearTimeout(hoverT));
      c.addEventListener('pointerdown', () => { if (!busy) prefetch(id); });
    });

    /* ---- 键盘 ---- */
    function nav(cur, k) {
      const i = gos.indexOf(cur);
      if (k === 'ArrowLeft') return gos[i - 1];
      if (k === 'ArrowRight') return gos[i + 1];
      const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, down = k === 'ArrowDown';
      const cand = gos.map(b => ({ b, s: b.getBoundingClientRect() })).map(o => ({ b: o.b, dy: down ? o.s.top - r.bottom : r.top - o.s.bottom, dx: Math.abs(o.s.left + o.s.width / 2 - cx) })).filter(o => o.dy > -2);
      if (!cand.length) return null;
      const row = Math.min.apply(null, cand.map(o => o.dy));
      return cand.filter(o => o.dy < row + 12).sort((a, b) => a.dx - b.dx)[0].b;
    }
    const key = e => {
      if (!root.isConnected) return leave();
      if (busy) { e.preventDefault(); return; }
      if (OSSim.bug && OSSim.bug.isOpen()) return;        // 汇报 Bug 弹窗开着：按键归它
      if (pop) { if (e.key === 'Escape') { e.preventDefault(); closePop(true); } return; }
      if (!/^Arrow/.test(e.key)) return;
      const cur = document.activeElement && document.activeElement.closest && document.activeElement.closest('.oe-card');
      const b = cur ? nav(cur.querySelector('.oe-go'), e.key) : (root.querySelector('.oe-card.last .oe-go') || gos[0]);
      if (b) { e.preventDefault(); b.focus(); }
    };
    window.addEventListener('keydown', key);
    function leave() {
      window.removeEventListener('keydown', key); window.removeEventListener('resize', onResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onResize);
      cancelLp(); closePop(); clearTimeout(hoverT); leaving = null;
    }
    leaving = leave;
    if (fine) { const b = root.querySelector('.oe-card.last .oe-go') || gos[0]; if (b) b.focus({ preventScroll: true }); }
    return root;
  }

  OSSim.entry = { show, launch };
})();
