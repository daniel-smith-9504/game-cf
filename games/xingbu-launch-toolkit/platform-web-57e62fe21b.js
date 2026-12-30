'use strict';

window.launchStore = {
  label: '本浏览器',
  read: async function (key) { return window.localStorage.getItem(key); },
  write: async function (key, data) { window.localStorage.setItem(key, data); },
  copyText: async function (text) {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return false;
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      return false;
    }
  }
};
