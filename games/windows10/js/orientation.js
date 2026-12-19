/* ===========================================================
   orientation.js —— 进入后自动请求横屏（哔哩哔哩 Toy SDK）
   · 进入即通过 SDK 请求横屏
   · 用 getContainerState / onContainerChange 判断是否真的横屏成功
   · 失败则弹窗提示「横屏游玩效果更好」，可选择继续游玩或重试横屏
   =========================================================== */
(function () {
  function sdk() {
    return window.toy && typeof toy.setContainerMode === 'function' &&
      typeof toy.getContainerState === 'function' ? toy : null;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function waitSDK(timeout) {
    return new Promise(function (resolve) {
      if (sdk()) return resolve(sdk());
      var t0 = Date.now();
      var iv = setInterval(function () {
        var s = sdk();
        if (s || Date.now() - t0 > (timeout || 6000)) { clearInterval(iv); resolve(s); }
      }, 120);
    });
  }
  function withTimeout(p, ms) {
    return Promise.race([
      Promise.resolve(p),
      new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })
    ]);
  }
  function isLandscape(state) {
    return !!state && state.orientation === 'landscape';
  }

  var started = false;      // 是否已发起过自动横屏
  var desktopReady = false; // 用户是否已进入桌面
  var achieved = false;     // 是否已经处于横屏
  var evaluated = false;    // 是否已经做过失败判定
  var userChoseContinue = false;
  var promptEl = null;

  function dismissPrompt() {
    if (promptEl && promptEl.parentNode) promptEl.parentNode.removeChild(promptEl);
    promptEl = null;
  }

  function showPrompt() {
    if (evaluated || userChoseContinue || achieved) return;
    evaluated = true;
    if (!window.Shell || typeof Shell.dialog !== 'function') return;
    promptEl = Shell.dialog('建议横屏游玩',
      '横屏游玩效果更好，可以获得更宽阔的桌面和更完整的窗口体验。\n当前未能自动切换到横屏，你可以继续以竖屏游玩，或再试一次。', {
        icon: 'rotate', iconColor: '#0078d7', dismissable: true,
        buttons: [
          { label: '继续游玩', act: function () { userChoseContinue = true; dismissPrompt(); } },
          { label: '重试横屏', act: function () { retry(); } }
        ]
      });
  }

  function evaluate() {
    if (evaluated || userChoseContinue || achieved) return;
    var s = sdk();
    if (!s) return;
    withTimeout(s.getContainerState(), 3000).then(function (state) {
      if (isLandscape(state)) { achieved = true; dismissPrompt(); }
      else { showPrompt(); }
    }).catch(function () {
      /* 读不到状态时保守处理：只有明确失败才提示，避免误报 */
    });
  }

  function requestLandscape() {
    var s = sdk();
    if (!s) return Promise.resolve(false);
    return withTimeout(s.setContainerMode({ orientation: 'landscape' }), 3500)
      .then(function () { return true; })
      .catch(function () { return false; });
  }

  function retry() {
    dismissPrompt();
    requestLandscape().then(function () {
      return sleep(700);
    }).then(function () {
      return sdk() ? withTimeout(sdk().getContainerState(), 3000) : null;
    }).then(function (state) {
      if (isLandscape(state)) { achieved = true; }
      else if (window.Shell) {
        Shell.toast('仍是竖屏', '当前环境未允许横屏，你依然可以继续游玩。', 'rotate');
        userChoseContinue = true;
      }
    }).catch(function () {
      if (window.Shell) Shell.toast('横屏失败', '当前环境未允许横屏，你可以继续游玩。', 'warning');
    });
  }

  function start() {
    if (started) return;
    started = true;
    waitSDK(6000).then(function (s) {
      if (!s) return; // 非 Toy 环境（如本地浏览器）不打扰
      // 监听容器方向变化：一旦横屏成功就撤掉提示
      try {
        if (typeof s.onContainerChange === 'function') {
          s.onContainerChange(function (state) {
            if (isLandscape(state)) { achieved = true; dismissPrompt(); }
          });
        }
      } catch (e) {}
      /* 进入即请求横屏；失败判定推迟到用户进入桌面后进行，避免遮挡开机/登录 */
      requestLandscape().then(function () {
        if (desktopReady) setTimeout(evaluate, 900);
      });
    });
  }

  /* 用户真正进入桌面后才判定横屏是否成功 */
  function onReady() {
    desktopReady = true;
    if (started) setTimeout(evaluate, 1200);
  }

  window.OrientationGuide = { start: start, retry: retry };

  if (window.WM && typeof WM.on === 'function') WM.on('change', function (e) {
    if (e && e.type === 'ready') onReady();
  });
  document.addEventListener('DOMContentLoaded', start);
  if (document.readyState !== 'loading') start();
})();
