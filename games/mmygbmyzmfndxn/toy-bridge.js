(() => {
  'use strict';

  const hosted = /^(https?:)$/.test(location.protocol);
  const get = () => hosted ? window.toy ?? null : null;
  let loading;

  function ready() {
    const api = get();
    if (api || !hosted) return Promise.resolve(api);
    loading ??= new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = '_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
      script.async = true;
      const finish = () => {
        clearTimeout(timer);
        resolve(get());
      };
      const timer = setTimeout(finish, 8000);
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', finish, { once: true });
      document.head.append(script);
    });
    return loading;
  }

  function call(request) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), 12000);
      Promise.resolve().then(request).then(
        (data) => { clearTimeout(timer); resolve(data); },
        (error) => { clearTimeout(timer); reject(error); }
      );
    });
  }

  window.multiplierToy = { get, ready, call };
})();
