/* ===========================================================
   macOS 应用 · 关于本机（Sequoia 样式小窗：MacBook 图示、芯片、内存、序列号）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;

  /* 自绘 MacBook Air 正面图（屏幕里放当前墙纸） */
  NS.macbookSvg = function (wp, w) {
    w = w || 200;
    const id = 'mb' + Math.random().toString(36).slice(2, 7);
    return '<svg class="mx-ab-mac" width="' + w + '" height="' + Math.round(w * .62) + '" viewBox="0 0 200 124">' +
      '<defs><linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e4e8"/><stop offset=".55" stop-color="#c9cbd1"/><stop offset="1" stop-color="#9a9da5"/></linearGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7d9de"/><stop offset="1" stop-color="#bfc2c8"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><rect x="21" y="7" width="158" height="99" rx="2.5"/></clipPath></defs>' +
      '<rect x="17" y="2" width="166" height="109" rx="7" fill="url(#' + id + 'l)"/>' +
      '<rect x="18.2" y="3.2" width="163.6" height="106.6" rx="6" fill="#0c0c0e"/>' +
      '<image href="' + esc(wp) + '" x="21" y="7" width="158" height="99" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + id + 'c)"/>' +
      '<rect x="88" y="3.2" width="24" height="4.6" rx="2" fill="#0c0c0e"/>' +
      '<path d="M2 111.5h196l-1.2 4.4c-.6 2.2-2.6 3.6-4.9 3.6H8.1c-2.3 0-4.3-1.4-4.9-3.6Z" fill="url(#' + id + 'b)"/>' +
      '<path d="M84 111.5h32c0 1.6-1.3 2.6-3 2.6H87c-1.7 0-3-1-3-2.6Z" fill="#a4a7ae"/>' +
      '<path d="M2 111.5h196" stroke="#f4f5f7" stroke-width=".6"/></svg>';
  };

  NS.defineApp({
    id: 'about', name: '关于本机', icon: 'finder', system: true, launchpad: false, noDock: true, single: true, quitOnClose: true,
    titlebar: 'none', w: 280, h: 448, resizable: false, maximizable: false, minimizable: false, noFullscreen: true, center: true,
    menus: (api, S) => [{ title: '文件', items: [{ label: '关闭', key: '⌘W', action: () => api.close() }] }, S.stdEditMenu()],
    render(body, api) {
      const S = api.shell;
      const wp = S.wallpaperUrl(S.currentWallpaperId(), 480, 300);
      body.innerHTML = '<div class="mx-ab">' + NS.macbookSvg(wp, 196) +
        '<div class="mx-ab-name">MacBook Air</div><div class="mx-ab-sub">13 英寸，M3，2024</div>' +
        '<div class="mx-ab-rows">' +
          '<div><span>芯片</span><b>Apple M3</b></div>' +
          '<div><span>内存</span><b>16 GB</b></div>' +
          '<div><span>启动磁盘</span><b>Macintosh HD</b></div>' +
          '<div><span>序列号</span><b class="mx-selectable">BILIBILIOS2024M3</b></div>' +
          '<div><span>macOS</span><b>Sequoia 15.1</b></div>' +
        '</div>' +
        '<button class="mx-btn" data-act="more">更多信息…</button>' +
        '<div class="mx-ab-foot"><a data-act="legal">监管认证</a><br>界面复刻学习作品 · 与 Apple Inc. 无关<br>不含任何 Apple 原版图片、字体或代码</div></div>';
      body.addEventListener('click', e => {
        const a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'more') S.openApp('settings', { pane: 'about' });
        else S.alert({ icon: S.icon('finder', 64), title: '监管认证', message: '这是 BiliBiliOS 的界面复刻，不对应任何真实硬件，因此没有监管认证信息。' });
      });
      api.sub('wallpaper', () => { const im = body.querySelector('image'); if (im) im.setAttribute('href', S.wallpaperUrl(S.currentWallpaperId(), 480, 300)); });
    }
  });
})();
