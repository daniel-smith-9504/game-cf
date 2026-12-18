/* ===========================================================
   macOS 应用 · iPhone 镜像（macOS 15 新功能：窗口里直接用一台 iOS；用 OSSim.vm 嵌套 iOS，无外框、按比例缩放）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const PW = 393, PH = 852;
  NS.customIcons = NS.customIcons || {};
  NS.customIcons['mirroring-app'] = s => '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 100 100"><defs><linearGradient id="mrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfdfd"/><stop offset="1" stop-color="#e3e4e8"/></linearGradient><linearGradient id="mrs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4facfe"/><stop offset="1" stop-color="#7f5af0"/></linearGradient></defs>' +
    '<g style="filter:drop-shadow(0 1.2px 1.6px rgba(0,0,0,.28))"><rect x="9.8" y="9.8" width="80.4" height="80.4" rx="18" fill="url(#mrg)"/><rect x="34" y="18" width="32" height="64" rx="8" fill="#1d1d1f"/><rect x="36.2" y="20.2" width="27.6" height="59.6" rx="6" fill="url(#mrs)"/><rect x="45" y="22.5" width="10" height="3" rx="1.5" fill="#1d1d1f"/>' +
    '<g fill="#fff" opacity=".85"><rect x="39.5" y="31" width="6" height="6" rx="1.6"/><rect x="47" y="31" width="6" height="6" rx="1.6"/><rect x="54.5" y="31" width="6" height="6" rx="1.6"/><rect x="39.5" y="39" width="6" height="6" rx="1.6"/><rect x="47" y="39" width="6" height="6" rx="1.6"/><rect x="54.5" y="39" width="6" height="6" rx="1.6"/></g></g></svg>';

  NS.defineApp({
    id: 'mirroring', name: 'iPhone 镜像', icon: 'mirroring-app', bundle: 'iPhone 镜像.app', procName: 'iPhone Mirroring', keywords: 'iphone mirroring 镜像 手机 ios',
    titlebar: 'none', w: 340, h: 737, minW: 220, minH: 470, single: true, maximizable: false, noFullscreen: true, cls: 'mr-win',
    about: { version: '1.0', build: 'BiliBiliOS', copyright: '使用 BiliBiliOS 虚拟机嵌套运行 iOS · 界面复刻学习作品' },
    menus: (api, S) => [{ title: '文件', items: [{ label: '关闭', key: '⌘W', disabled: !api.win, action: () => api.close() }] }, S.stdEditMenu(),
      { title: '显示', items: [{ label: '重新连接', key: '⌘R', disabled: !api.mr, action: () => api.mr.connect() }, { label: '实际大小', key: '⌘0', disabled: !api.win, action: () => api.mr.size(1) }, { label: '放大', key: '⌘+', disabled: !api.win, action: () => api.mr.size(1.1) }, { label: '缩小', key: '⌘-', disabled: !api.win, action: () => api.mr.size(.9) }] }],
    render(body, api) {
      const S = api.shell;
      body.innerHTML = '<div class="mr"><div class="mr-phone"><div class="mr-screen"></div></div><div class="mr-msg"></div></div>';
      const phone = body.querySelector('.mr-phone'), screen = body.querySelector('.mr-screen'), msg = body.querySelector('.mr-msg');
      const M = api.mr = { vm: null };
      function fit() {
        const sc = Math.min(body.clientWidth / PW, body.clientHeight / PH);
        phone.style.transform = 'scale(' + sc + ')';
        phone.style.left = ((body.clientWidth - PW * sc) / 2) + 'px'; phone.style.top = ((body.clientHeight - PH * sc) / 2) + 'px';
      }
      M.connect = function () {
        if (!OSSim.vm.canNest()) { body.classList.add('mr-fail'); msg.innerHTML = NS.ui.icon('mirroring-app', 72) + '<b>无法连接到 iPhone</b><span>这台电脑已经在第 ' + OSSim.vm.depth + ' 层虚拟机里，达到嵌套上限。</span>'; return; }
        body.classList.remove('mr-fail', 'mr-off');
        if (M.vm) M.vm.destroy();
        M.vm = OSSim.vm.create(screen, { os: 'ios', autostart: false, onPower(a) { if (a === 'off') { body.classList.add('mr-off'); msg.innerHTML = NS.ui.icon('mirroring-app', 72) + '<b>iPhone 已关机</b><span>点按"重新连接"再次使用。</span><button class="mx-btn mx-primary" data-a="re">重新连接</button>'; } } });
        // iPhone 镜像也是一台"虚拟机"：先过关注验证（core/gate.js），没通过就停在可重试的提示上
        const vm = M.vm;
        Promise.resolve(OSSim.gate && OSSim.gate.vm ? OSSim.gate.vm() : true).then(ok => {
          if (M.vm !== vm) return;
          if (!ok) { body.classList.add('mr-off'); msg.innerHTML = NS.ui.icon('mirroring-app', 72) + '<b>未连接 iPhone</b><span>关注 UP 主 土豆味小哲 后即可使用 iPhone 镜像。</span><button class="mx-btn mx-primary" data-a="re">重新连接</button>'; return; }
          vm.el.src = OSSim.url('index.html') + '?os=ios&fast=1&frame=0&nest=' + (OSSim.vm.depth + 1);
          vm.running = true;
        });
      };
      M.size = f => { const r = api.win.rect, w = f === 1 ? PW * .86 : r.w * f, hh = f === 1 ? PH * .86 : r.h * f; api.win.setRect({ w, h: hh }); setTimeout(fit, 20); };
      body.addEventListener('click', e => { if (e.target.closest('[data-a="re"]')) M.connect(); });
      api.on('resize', () => setTimeout(fit, 10));
      api.on('focus', () => M.vm && M.vm.focus());
      api.cleanup(() => M.vm && M.vm.destroy());
      M.connect();
      setTimeout(fit, 20);
    }
  });
})();
