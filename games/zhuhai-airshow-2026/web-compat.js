(function () {
  'use strict';

  var deck = document.getElementById('flight-deck');
  var resources = document.getElementById('airshow-resources');
  var root = document.documentElement;
  var compat = 'assets/compat/';
  var vendor = 'vendor/compat/';

  // 重新加载当前页，保留分享航线和容器传入的参数。
  document.getElementById('startup-retry').addEventListener('click', function (event) {
    event.preventDefault();
    location.reload();
  });

  function fail(message) {
    if (deck.getAttribute('data-startup') !== 'loading') return;
    var alert = document.getElementById('graphics-message');
    deck.setAttribute('data-startup', 'error');
    alert.textContent = message;
    alert.hidden = false;
  }

  if (!resources.content || !window.Promise || !window.Map || !window.Set ||
      !window.CSS || !CSS.supports || !CSS.supports('--airshow', '0')) {
    fail('此浏览器内核过旧，无法加载航展。请更新浏览器或系统 WebView 后重试。');
    return;
  }

  function script(src) {
    return new Promise(function (resolve, reject) {
      var tag = document.createElement('script');
      tag.async = false;
      tag.onload = resolve;
      tag.onerror = reject;
      tag.src = src;
      document.head.appendChild(tag);
    });
  }

  function stylesheet(href) {
    return new Promise(function (resolve, reject) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.onload = resolve;
      link.onerror = reject;
      link.href = href;
      document.head.appendChild(link);
    });
  }

  var nativeDialog = typeof document.createElement('dialog').showModal === 'function';
  var legacy = !CSS.supports('selector(:has(*))') ||
    !CSS.supports('color', 'color-mix(in srgb, white, black)') ||
    !CSS.supports('color', 'oklch(50% .1 150)') || !nativeDialog ||
    !window.PointerEvent || !Element.prototype.setPointerCapture || !Object.hasOwn || !Array.prototype.at;
  var dependencies = [];

  if (legacy) {
    root.setAttribute('data-airshow-compat', 'true');
    dependencies.push(stylesheet(compat + 'airshow.css'), script(vendor + 'dom.js'), script(vendor + 'three.js'));
    if (!nativeDialog) {
      dependencies.push(script(vendor + 'dialog.js').then(function () {
        var dialogs = document.querySelectorAll('dialog');
        for (var i = 0; i < dialogs.length; i++) window.dialogPolyfill.registerDialog(dialogs[i]);
      }));
    }
    if (!window.PointerEvent) {
      root.setAttribute('data-airshow-touch-fallback', 'true');
      // Pointer Events 补丁会覆盖原生触点数，提前保存供 iPad 桌面模式识别。
      root.setAttribute('data-airshow-native-touch-points', navigator.maxTouchPoints || navigator.msMaxTouchPoints || 0);
      var touchTargets = document.querySelectorAll('.flight-joystick, .touch-flight-actions button, #combat-buttons button, #touch-pause, #replay-seek, .preferences-scrollbar');
      for (var j = 0; j < touchTargets.length; j++) touchTargets[j].setAttribute('touch-action', 'none');
      // 设置名称需要收到长按事件，移动手指时仍允许滚动面板。
      var helpTargets = document.querySelectorAll('#settings-dialog .setting-row > span, #settings-dialog .setting-row > label');
      for (var k = 0; k < helpTargets.length; k++) helpTargets[k].setAttribute('touch-action', 'auto');
      dependencies.push(script(vendor + 'pointer.js'));
    }
  } else {
    var sheets = resources.content.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < sheets.length; i++) dependencies.push(stylesheet(sheets[i].getAttribute('href')));
  }

  Promise.all(dependencies).then(function () {
    if (deck.getAttribute('data-startup') === 'loading') {
      document.getElementById('startup-status').setAttribute('data-load-step', '2');
      document.getElementById('startup-label').textContent = '正在读取飞行资源…';
    }
    if (legacy) {
      window.cssHasPseudo(document, { forcePolyfill: true });
      return script(compat + 'airshow.js');
    }
    // 动态脚本按插入顺序执行，同时获取文件，保留现有源码入口与依赖顺序。
    var sources = resources.content.querySelectorAll('script[src]');
    var scripts = [];
    var loaded = 0;
    function reportScript() {
      loaded++;
      if (loaded < sources.length && deck.getAttribute('data-startup') === 'loading') {
        document.getElementById('startup-label').textContent = '正在读取飞行资源… ' + loaded + ' / ' + sources.length;
      }
    }
    for (var i = 0; i < sources.length; i++) scripts.push(script(sources[i].getAttribute('src')).then(reportScript));
    return Promise.all(scripts);
  }).catch(function () {
    fail('航展资源加载失败，请检查网络后重试。');
  });

  window.addEventListener('error', function (event) {
    if (event.filename && (location.protocol === 'file:' ? event.filename.indexOf('file:') === 0
      : event.filename.indexOf(location.origin + '/') === 0)) {
      fail('航展启动失败。请刷新，或更新浏览器后重试。');
    }
  });
  window.addEventListener('unhandledrejection', function () {
    fail('航展启动失败。请刷新，或更新浏览器后重试。');
  });
})();
