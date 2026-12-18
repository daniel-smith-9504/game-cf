/* macOS 应用 · 提示（占位，由子任务实现） */
(function () {
  'use strict';
  const NS = window.OSSim.ns.macos;
  NS.defineApp({ id: 'tips', name: '提示', icon: 'tips', titlebar: 'toolbar', w: 720, h: 480,
    render(body) { body.innerHTML = '<div style="padding:60px;text-align:center;color:var(--mx-text-2)">提示</div>'; } });
})();
