(function (root) {
  'use strict';
  var initial = null, caps = {};
  function sdk() { return root.toy || null; }
  function ready() {
    if (sdk()) return Promise.resolve(sdk());
    if (!initial) initial = new Promise(function (resolve) {
      var done = false;
      function finish() { if (!done) { done = true; resolve(sdk()); } }
      if (document.readyState !== 'loading') finish();
      else document.addEventListener('DOMContentLoaded', finish, { once: true });
      setTimeout(finish, 1800);
    });
    return initial.then(function () { return sdk(); });
  }
  function limited(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject({ type: 'timeout', message: 'Toy response timeout' }); }, ms || 3500);
      Promise.resolve(promise).then(function (v) { clearTimeout(timer); resolve(v); }, function (e) { clearTimeout(timer); reject(e); });
    });
  }
  async function support(name) {
    var api = await ready();
    if (!api || typeof api[name] !== 'function' || typeof api.isSupport !== 'function') return false;
    try { return caps[name] = (await limited(api.isSupport(name))) === true; } catch (ignore) { return false; }
  }
  root.RageToy = { ready: ready, sdk: sdk, support: support, limited: limited, known: function (name) { return caps[name] === true; } };
}(window));
