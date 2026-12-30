'use strict';

(function () {
  const browser = window.launchStore;
  let api;
  let canNavigate = false;
  function applyInsets(state) {
    const safe = state && state.safeArea;
    if (!safe) return;
    ['top','bottom','left','right'].forEach(edge => {
      const amount = safe[edge];
      document.documentElement.style.setProperty('--safe-area-inset-' + edge,
        (typeof amount === 'number' && Number.isFinite(amount) ? Math.max(0, amount) : 0) + 'px');
    });
  }
  function connect() {
    const next = window.toy;
    if (!next || next === api || typeof next.isSupport !== 'function') return;
    api = next;
    ['navigate', 'getContainerState', 'onContainerChange'].forEach(method => {
      if (typeof next[method] !== 'function') return;
      Promise.resolve().then(() => next.isSupport(method)).then(supported => {
        if (supported !== true) return;
        if (method === 'navigate') canNavigate = true;
        else if (method === 'getContainerState') return Promise.resolve(next.getContainerState()).then(applyInsets);
        else next.onContainerChange(applyInsets);
      }).catch(() => {});
    });
  }
  window.launchStore = {
    label: '当前浏览器或设备',
    fixedCatalogSearch: true,
    authorHelp: '在哔哩哔哩搜索「AI编程大狮子」，进入 UP 主主页后点「关注」。',
    canOpenAuthor: () => canNavigate,
    openAuthor: () => api.navigate({ type: 'space', id: '3706971379206933' }),
    read: key => browser.read('bilibili_toy_' + key),
    write: (key, value) => browser.write('bilibili_toy_' + key, value),
    copyText: browser.copyText
  };
  connect();
  document.querySelector('#toy-sdk').addEventListener('load', connect, { once: true });
}());
