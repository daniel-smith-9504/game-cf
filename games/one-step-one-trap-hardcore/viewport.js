(function (root) {
  'use strict';
  var latest = null, nativeInfo = null, nativeVersion = 0, request = 0;
  function timeout(promise) {
    return new Promise(function (resolve) {
      var timer = setTimeout(function () { resolve(null); }, 1200);
      Promise.resolve(promise).then(function (value) { clearTimeout(timer); resolve(value); }, function () { clearTimeout(timer); resolve(null); });
    });
  }
  function refreshNative() {
    return root.RageToy.refreshViewport(function (state) {
      if (!state || !state.viewport || !state.safeArea || !(state.viewport.width > 0 && state.viewport.height > 0)) return false;
      var safe = state.safeArea;
      if (!['top','right','bottom','left'].every(function (side) { return Number.isFinite(safe[side]) && safe[side] >= 0; })) return false;
      var next = { width: state.viewport.width, height: state.viewport.height, safe: safe };
      var changed = JSON.stringify(next) !== JSON.stringify(nativeInfo);
      nativeInfo = next;
      return changed;
    });
  }
  function measure(mode, width, height, safe) {
    width = Math.max(1, width); height = Math.max(1, height);
    safe = safe || { top: 0, right: 0, bottom: 0, left: 0 };
    var nativeWide = width > height, wide = mode === 'landscape' || (mode !== 'portrait' && nativeWide);
    var angle = wide === nativeWide ? 0 : wide ? 90 : -90;
    var mapped = angle === 90 ? { top: safe.right, right: safe.bottom, bottom: safe.left, left: safe.top } : angle === -90 ? { top: safe.left, right: safe.top, bottom: safe.right, left: safe.bottom } : safe;
    var layoutWidth = angle ? height : width, layoutHeight = angle ? width : height;
    return { mode: mode, width: layoutWidth, height: layoutHeight, rawWidth: width, rawHeight: height, wide: wide, angle: angle,
      safe: mapped, scale: Math.max(.62, Math.min(1.05, Math.min(width, height) / 460)) };
  }
  function readSafe() {
    var probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;';
    ['top', 'right', 'bottom', 'left'].forEach(function (side) {
      probe.style.setProperty('padding-' + side, 'var(--safe-area-inset-' + side + ', env(safe-area-inset-' + side + ', 0px))');
    });
    document.body.appendChild(probe);
    var style = root.getComputedStyle(probe), out = {};
    ['top', 'right', 'bottom', 'left'].forEach(function (side) { out[side] = parseFloat(style.getPropertyValue('padding-' + side)) || 0; });
    document.body.removeChild(probe);
    if (nativeInfo && Math.abs(nativeInfo.width - root.innerWidth) < 3 && Math.abs(nativeInfo.height - root.innerHeight) < 3) {
      ['top', 'right', 'bottom', 'left'].forEach(function (side) { out[side] = Math.max(out[side], nativeInfo.safe[side]); });
    }
    return out;
  }
  function apply(app, mode) {
    var width = root.innerWidth || document.documentElement.clientWidth, height = root.innerHeight || document.documentElement.clientHeight;
    latest = measure(mode, width, height, readSafe());
    app.classList.toggle('virtual-viewport', latest.angle !== 0);
    app.classList.toggle('landscape-layout', latest.wide);
    app.classList.toggle('wide-layout', latest.wide && latest.height <= 700);
    app.classList.toggle('portrait-layout', !latest.wide);
    app.classList.toggle('compact-portrait', !latest.wide && latest.height <= 680);
    app.classList.toggle('small-wide', latest.wide && latest.height <= 350);
    app.style.width = latest.angle ? latest.width + 'px' : '';
    app.style.height = latest.angle ? latest.height + 'px' : '100%';
    app.style.transform = latest.angle === 90 ? 'translate(' + width + 'px, 0px) rotate(90deg)' : latest.angle === -90 ? 'translate(0px, ' + height + 'px) rotate(-90deg)' : '';
    ['top', 'right', 'bottom', 'left'].forEach(function (side) { app.style.setProperty('--safe-area-inset-' + side, latest.safe[side] + 'px'); });
    return latest;
  }
  root.RageViewport = { measure: measure, apply: apply, refreshNative: refreshNative, inspect: function () { return latest ? JSON.parse(JSON.stringify(latest)) : null; } };
}(typeof window !== 'undefined' ? window : globalThis));
