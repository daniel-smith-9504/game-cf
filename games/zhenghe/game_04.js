
/* ══════════ v159/v161 · 移动端竖屏 UI 模块（依赖主 script 的 window.__zhMobile 桥 + 全局函数） ══════════ */
(function(){
  'use strict';
  const M = window.__zhMobile;
  const $ = id => document.getElementById(id);
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  /* —— v161 · 激活判定 ——
     Toy 的移动端容器（WebView/预览 iframe）不一定上报 touch 事件，v159 的
     「≤760px + 触摸 + 竖屏」三条件会在那种环境里永远不激活，玩家看到的就是
     PC 布局被压扁。因此触摸不再是必要条件：
       主判：窄屏(≤820px) + 竖屏；兜底：移动 UA；
       强制：?ui=mobile / ?ui=pc，或 window.__zhSetUI('mobile'|'pc'|'auto')。
     触摸标志 isTouch 仍保留，只用于长按/捏合等手势是否可用的语义。 */
  let UI_FORCE = window.__zhUI_FORCE || '';
  try{
    const qm = /[?&]ui=(mobile|pc)/.exec(location.search);
    if(qm) UI_FORCE = qm[1];
  }catch(e){}
  let ROTATE_IGNORED = false;   /* 点了「仍用竖屏」即锁定，不再自动切端 */
  /* v165 · 端型判定：PC 布局是基准。
       移动横屏 → mobile-landscape（紧凑横屏 + 操控栏，UI 与 PC 一致）；
       移动竖屏 → mobile-rotate（强制提示旋转）；
       mobile-ui 竖屏压缩布局只作「仍用竖屏」兜底。
       横屏手机宽可到 844~926，旧 ≤820 阈值会漏判 → 加 max-height:560 判定矮屏。 */
  function detectMobile(){
    if(UI_FORCE === 'mobile') return true;
    if(UI_FORCE === 'pc') return false;
    const narrow = matchMedia('(max-width:900px)').matches;
    const short  = matchMedia('(max-height:560px)').matches;
    const portrait = matchMedia('(orientation:portrait)').matches;
    const uaMobile = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|MicroMessenger/i.test(navigator.userAgent);
    /* v259 · 平板并入手机端 UI：iPadOS 13+ Safari 默认上报桌面 UA（Macintosh + 多点触摸），
       而平板横屏宽>900、高>560，旧三条件全不命中 → 被判 PC，玩家看不到控制器。
       补两条：Macintosh UA + 多点触摸 = iPad；主指针 coarse（触屏为主输入）兜底
       HarmonyOS/OpenHarmony 等平板 UA 变体。Windows 触屏笔记本主指针是鼠标(fine)，不受影响。 */
    const coarse = matchMedia('(pointer:coarse)').matches;
    const padUA  = /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    return uaMobile || padUA || coarse || short || (narrow && portrait);
  }
  /* v167 · 横屏等比缩放：以 1180px 设计宽为基准，限幅 0.60~1。
     PC 排版原样保留，只整体缩小 → 文字、画框、侧栏宽度比例与 PC 完全一致 */
  function applyZoom(){
    const land = document.body.classList.contains('mobile-landscape');
    const iz = land ? Math.max(0.60, Math.min(1, window.innerWidth / 1180)) : 1;
    const de = document.documentElement;
    de.style.setProperty('--izoom', iz.toFixed(3));
    de.style.setProperty('--izinv', (1 / iz).toFixed(3));
    return iz;
  }
  window.__zhZoom = () => parseFloat(getComputedStyle(document.body).zoom) || 1;
  function activate(){
    if(!M || ROTATE_IGNORED) return;
    const b = document.body;
    const mobile = detectMobile();
    const portrait = matchMedia('(orientation:portrait)').matches;
    const rotate = mobile && portrait && UI_FORCE !== 'mobile';
    const land   = mobile && !rotate;
    const was = b.classList.contains('mobile-landscape') || b.classList.contains('mobile-ui');
    const prevZ = parseFloat(document.documentElement.style.getPropertyValue('--izoom')) || 0;
    b.classList.remove('mobile-ui');                 /* v165 · 竖屏压缩布局停用 */
    b.classList.toggle('mobile-rotate', rotate);
    b.classList.toggle('mobile-landscape', land);
    const iz = applyZoom();                           /* 先定缩放，再量画布尺寸 */
    /* 端型或缩放比变了都必须重量画布（缩放后 shell 的 CSS 尺寸随之变化） */
    if((was !== land || Math.abs(iz - prevZ) > 0.001) && typeof resize === 'function') resize();
    requestAnimationFrame(syncDeckH);   /* v223 · 竖屏底栏含安全区也要量，否则 --m-deck-h 停在 0 */
    /* v226 · 端型变了：政令徽章该搬回钟里或搬到 body；安全区的 zoom 补偿也要重算 */
    try{ if(typeof placePolicyHud === 'function') placePolicyHud(); }catch(e){}
    try{ if(typeof applyToySafeArea === 'function') applyToySafeArea(); }catch(e){}
  }
  /* 控制台/容器可强制端型：__zhSetUI('mobile') / ('pc') / ('auto') */
  window.__zhUIIsMobile = () => document.body.classList.contains('mobile-landscape')
    || document.body.classList.contains('mobile-ui') || document.body.classList.contains('mobile-rotate');
  window.__zhSetUI = function(v){ UI_FORCE = (v === 'mobile' || v === 'pc') ? v : ''; ROTATE_IGNORED = false; activate(); return window.__zhUIIsMobile(); };
  function syncDeckH(){
    const ctrl = $('mCtrl');
    if(ctrl && getComputedStyle(ctrl).display !== 'none'){   /* v165 · fixed 元素 offsetParent 恒为 null，不能用它判可见 */
      const h = Math.ceil(ctrl.getBoundingClientRect().height);
      if(h > 0) document.documentElement.style.setProperty('--mc-h', h + 'px');
    } else {
      document.documentElement.style.setProperty('--mc-h', '0px');   /* v171 · 横屏无底栏，气泡不再抬让 */
    }
    const bar = document.querySelector('.m-deck-bar');
    if(bar) document.documentElement.style.setProperty('--m-deck-h', Math.ceil(bar.getBoundingClientRect().height) + 'px');
  }
  window.__syncDeckH = syncDeckH;   /* v223 · 安全区改变底栏高度后要重量一次 */
  window.addEventListener('resize', activate);
  window.addEventListener('orientationchange', () => setTimeout(activate, 150));
  const later = $('mRotateLater');
  if(later) later.addEventListener('click', () => {
    ROTATE_IGNORED = true;
    document.body.classList.remove('mobile-rotate','mobile-landscape');
    document.body.classList.add('mobile-ui');       /* 旧竖屏布局兜底，不把玩家锁死 */
    if(typeof resize === 'function') resize();
    requestAnimationFrame(syncDeckH);   /* v223 · 切到竖屏后底栏才显示，这时才量得到高度 */
  });
  activate();

  /* ══════════ v211 · 输入框聚焦「整页放大」兜底 ══════════
     主修是 CSS：移动端输入框一律 ≥16px（iOS 只在 <16px 时自动 zoom）。
     但老版 iOS / 部分安卓 WebView 仍可能放大，且 meta 的 user-scalable=no
     让玩家捏不回去 —— 这里在失焦后把缩放与滚动位置复位，并保证输入框始终在视野内。 */
  (function inputZoomGuard(){
    const vv = window.visualViewport;
    if(!vv) return;
    const isMobile = () => document.body.classList.contains('mobile-landscape')
      || document.body.classList.contains('mobile-ui') || document.body.classList.contains('mobile-rotate');
    const isField = el => !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName)
      && !/^(range|checkbox|radio|button|submit|file)$/i.test(el.type || '');
    const zoomed = () => vv.scale > 1.02;
    /* 重设 viewport 让 iOS 重新解析缩放（业界通行的「强制复位」手法），再回滚原值 */
    let resetting = false;
    function resetScale(){
      if(resetting) return;
      const m = document.querySelector('meta[name="viewport"]');
      if(!m) return;
      const old = m.getAttribute('content') || '';
      resetting = true;
      m.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
      setTimeout(() => { m.setAttribute('content', old); resetting = false; }, 60);
    }
    let focusedByUser = false;
    document.addEventListener('focusin', e => {
      if(!isMobile() || !isField(e.target)) return;
      focusedByUser = true;
      const el = e.target;
      /* 键盘弹起后再量一次：面板内部滚动到输入行，别让它埋在键盘底下 */
      setTimeout(() => {
        try{ el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }catch(_){ }
        if(zoomed()) window.scrollTo(0, 0);
      }, 320);
    });
    document.addEventListener('focusout', e => {
      if(!isField(e.target)) return;
      focusedByUser = false;
      setTimeout(() => {
        if(!focusedByUser && zoomed()){ resetScale(); window.scrollTo(0, 0); }
      }, 260);
    });
    /* 兜底：真被放大了又点不到输入框时，任一轻触都能把页面拉回原位 */
    vv.addEventListener('resize', () => { if(!focusedByUser && zoomed()) window.scrollTo(0, 0); });
  })();

  /* —— 抽屉开关 —— */
  const drawer = document.querySelector('.side');
  const drawerBtn = $('mzhDrawerToggle');
  if(drawer && drawerBtn){
    drawerBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      drawerBtn.textContent = open ? '▼ 收起' : '▲ 船况 · 设置';
      syncDeckH();
      if(typeof resize === 'function') resize();
    });
  }

  /* —— 舵台：暂停 / 泊航 / 跟随 / 缩放 / 速度 / 流速 / 甲板 —— */
  const SPEEDS = [1, 1.5, 2.5], TIMES = [6, 12, 24, 48];
  const SPEED_NAME = { 1:'缓', 1.5:'常', 2.5:'急' };
  if(M){
    $('mzhPause').addEventListener('click', () => setPaused(!M.paused));
    $('mzhAnchor').addEventListener('click', () => toggleAnchor());
    $('mzhFollow').addEventListener('click', () => setCamFollow(!M.follow));
    $('mzhZoomIn').addEventListener('click', () => zoomStep(1));
    $('mzhZoomOut').addEventListener('click', () => zoomStep(-1));
    $('mzhSpeed').addEventListener('click', () => {
      const i = SPEEDS.indexOf(M.baseSpeed);
      M.baseSpeed = SPEEDS[(i + 1 + SPEEDS.length) % SPEEDS.length];
    });
    $('mzhTime').addEventListener('click', () => {
      const i = TIMES.indexOf(M.timeScale);
      M.timeScale = TIMES[(i + 1 + TIMES.length) % TIMES.length];
    });
    const mDeckBtn = $('mzhDeckBtn');
    if(mDeckBtn) mDeckBtn.addEventListener('click', () => { if(typeof enterDeck === 'function') enterDeck(); });
  }

  /* —— 长按连转舵（±15°/160ms，抬手即停） ——
     v162 · 原实现只绑按钮自身 pointerup/pointercancel/pointerleave：
       Toy 移动容器里抬手事件常丢失（iframe 边界、手势被浏览器吃掉、down 重复派发
       建出多个 interval 只清掉最后一个）→「按一下就无限旋转」。
     改法：① start 先 stop，保证任意时刻只有一个定时器；
           ② setPointerCapture，让抬手回到本按钮；
           ③ 抬手兜底绑到 window/document（不管在哪松手、失焦、切后台都停）；
           ④ 4s 硬保险 —— 即使所有事件全丢也不会永远转。 */
  function holdTurn(btn, d, onStep){
    if(!btn) return;
    let t = null, t0 = 0;
    const step = () => { if(typeof turn === 'function') turn(d); if(onStep) onStep(d); };
    const stop = () => { if(t){ clearInterval(t); t = null; } t0 = 0; };
    const start = e => {
      e.preventDefault();
      stop();                                   /* 幂等：先清旧定时器 */
      if(typeof turn !== 'function') return;
      try{ btn.setPointerCapture && btn.setPointerCapture(e.pointerId); }catch(err){}
      step();                                    /* 轻点一下 = 只转一格（+摇摆反馈） */
      t0 = Date.now();
      t = setInterval(() => {
        if(Date.now() - t0 > 4000){ stop(); return; }   /* 硬保险 */
        step();
      }, 160);
    };
    btn.addEventListener('pointerdown', start);
    /* 按钮自身：正常抬手 */
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => btn.addEventListener(ev, stop));
    /* 全局兜底：任意位置抬手 / 触摸结束 / 窗口失焦 / 切后台，一律停 */
    ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur'].forEach(ev =>
      window.addEventListener(ev, stop, { passive: true }));
    document.addEventListener('visibilitychange', () => { if(document.hidden) stop(); });
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }
  holdTurn($('mzhLeft'), -15);
  holdTurn($('mzhRight'), 15);

  /* —— v165/v167 · 横屏操控栏：左转 / 右转按钮 + 常用操控 —— */
  holdTurn($('mcTurnL'), -15);
  holdTurn($('mcTurnR'),  15);
  const ACTS = {
    pause:   () => setPaused(!M.paused),
    anchor:  () => toggleAnchor(),
    speed:   () => { const i = SPEEDS.indexOf(M.baseSpeed); M.baseSpeed = SPEEDS[(i + 1 + SPEEDS.length) % SPEEDS.length]; },
    time:    () => { const i = TIMES.indexOf(M.timeScale);  M.timeScale  = TIMES[(i + 1 + TIMES.length) % TIMES.length]; },
    zoomin:  () => zoomStep(1),
    zoomout: () => zoomStep(-1),
    follow:  () => setCamFollow(!M.follow),
    deck:    () => { if(typeof enterDeck === 'function') enterDeck(); }
  };
  const ctrl = $('mCtrl');
  if(ctrl && M){
    ctrl.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if(!b) return;
      const f = ACTS[b.dataset.act]; if(f) f();
    });
  }
  /* v171 · 右侧按钮组（地图全屏主体时唯一入口）复用同一组 ACTS */
  const mside = $('mSide');
  if(mside && M){
    mside.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if(!b) return;
      const f = ACTS[b.dataset.act]; if(f) f();
    });
  }

  /* —— 双指捏合缩放（锚点=两指中点；与单指拖拽互斥） —— */
  const cv = document.getElementById('mapCanvas');
  let pinch = null;
  const twoDist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  if(M && cv){
    cv.addEventListener('touchstart', e => {
      const _bc = document.body.classList;
      if(!_bc.contains('mobile-ui') && !_bc.contains('mobile-landscape')) return;   /* v171 · 横屏全屏地图也要双指缩放 */
      if(e.touches.length === 2 && M.cancelDrag){
        const rect = cv.getBoundingClientRect();
        M.cancelDrag();
        pinch = {
          d: twoDist(e),
          lv: M.zoomLv,
          ax: (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left,
          ay: (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top
        };
        e.preventDefault();
      }
    }, { passive: false });
    cv.addEventListener('touchmove', e => {
      if(!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      M.pinchTo(pinch.lv * twoDist(e) / pinch.d, pinch.ax, pinch.ay);
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach(ev => cv.addEventListener(ev, e => {
      if(pinch && e.touches.length < 2){ M.pinchDone(); pinch = null; }
    }));
  }

  /* —— 状态回显（500ms 轻同步）：mini 条 + 按钮文案 —— */
  const pairs = [['mmSupply', 'supplyFill'], ['mmHull', 'hullFill'], ['mmFatigue', 'fatigueFill'], ['mmHomesick', 'homesickFill']];
  setInterval(() => {
    if(!M) return;
    const ui   = document.body.classList.contains('mobile-ui');
    const land = document.body.classList.contains('mobile-landscape');
    if(!ui && !land) return;
    if(ui){
      for(const [m, s] of pairs){
        const src = document.getElementById(s), dst = document.getElementById(m);
        if(src && dst) dst.style.width = src.style.width || getComputedStyle(src).width;
      }
      const p = $('mzhPause');   if(p) p.innerHTML = M.paused ? '<b>▶</b>继续' : '<b>⏸</b>暂停';
      const a = $('mzhAnchor');  if(a) a.innerHTML = M.anchored ? '<b>⚓</b>启航' : '<b>⚓</b>停泊';
      const f = $('mzhFollow');  if(f) f.classList.toggle('on', !!M.follow);
      const sp = $('mzhSpeed');  if(sp) sp.innerHTML = '<b>🚣</b>' + (SPEED_NAME[M.baseSpeed] || M.baseSpeed);
      const tm = $('mzhTime');   if(tm) tm.innerHTML = '<b>🕐</b>' + M.timeScale + '×';
    }
    if(land){
      const set = (act, html, on) => {
        const b = ctrl && ctrl.querySelector('[data-act="' + act + '"]'); if(!b) return;
        b.innerHTML = html;
        if(on !== undefined) b.classList.toggle('on', !!on);
      };
      set('pause',  M.paused ? '<b>▶</b><i>继续</i>' : '<b>⏸</b><i>暂停</i>');
      set('anchor', M.anchored ? '<b>⚓</b><i>启航</i>' : '<b>⚓</b><i>停泊</i>');
      set('follow', '<b>🎯</b><i>跟随</i>', !!M.follow);
      set('speed',  '<b>🚣</b><i>' + (SPEED_NAME[M.baseSpeed] || M.baseSpeed) + '</i>');
      set('time',   '<b>🕐</b><i>' + M.timeScale + '×</i>');
      /* v171 · 右侧按钮组同步（v180 · 只切类与文案，SVG 图标不再被 innerHTML 覆盖） */
      const ms = $('mSide');
      if(ms){
        const q = a => ms.querySelector('[data-act="' + a + '"]');
        const p2 = q('pause');
        if(p2){
          p2.classList.toggle('paused', !!M.paused);
          const lb = p2.querySelector('i'); if(lb) lb.textContent = M.paused ? '继续' : '暂停';
        }
        const f2 = q('follow'); if(f2) f2.classList.toggle('on', !!M.follow);
      }
    }
  }, 500);
})();
/* v223 · Toy 容器安全区：拿一次状态、并订阅变化（非 Toy 环境 toySdkReady 不会回调） */
try{ placePolicyHud(); }catch(e){}
try{ initToyContainer(); }catch(e){}
try{ if(window.rogueCourtBind) window.rogueCourtBind(); }catch(e){}   /* v239 · 宫廷界面绑定 */
/* v248 · 背景音乐开关按钮：绑定 + 初始外观（点钮只切总体状态，不改动场景/暂停） */
(function(){
  const b = document.getElementById('bgmToggle'); if(!b) return;
  b.addEventListener('click', e => { e.stopPropagation(); bgmSet(!BGM_ON); });
  bgmSync();
  if(!BGM_ON){ try{ MENU_BGM.pause(); }catch(e){} try{ GAME_BGM.pause(); }catch(e){} }
})();
