/* ===========================================================
   ChromeOS · apps/explore.js —— 探索（使用技巧 + 键盘快捷键，真实反映外壳支持的快捷键）与“屏幕截图”入口应用
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const KEYS = [['Alt + Tab / Alt + `', '切换窗口'], ['F3 / F5', '打开或关闭概览'], ['Ctrl + Shift + S / PrintScreen', '屏幕截图'], ['Ctrl + Alt + T', '打开终端（crosh）'], ['Ctrl + Alt + L / Ctrl + Shift + L', '锁定屏幕'], ['Ctrl + Shift + Q', '退出登录'],
    ['Alt + [  /  Alt + ]', '把窗口贴靠到左 / 右半屏'], ['Alt + =  /  Alt + -', '最大化 / 最小化窗口'], ['Alt + Shift + F', '浮动窗口'], ['Win + [  /  Win + ]', '切换虚拟桌面'], ['Win（单按）', '打开启动器'], ['Alt + Shift + S', '打开快速设置'], ['Alt + Shift + N', '打开通知和日历'], ['Ctrl + Shift + Esc', '打开应用管理'], ['Ctrl + T / W / L', '浏览器：新标签页 / 关闭 / 地址栏']];
  const TIPS = [['search', '用启动器搜索一切', '点击左下角圆形按钮，直接输入即可搜索应用、文件、设置和网页。'], ['view_carousel', '虚拟桌面', '在概览中点“新建桌面”，把不同任务的窗口分开放；也可以把窗口拖到别的桌面。'], ['splitscreen_left', '拆分与浮动窗口', '悬停在窗口的最大化按钮上，选择拆分、部分、全屏或浮动。'], ['storefront', 'Play 商店', '商店里的应用真的可以安装、卸载，装好后会出现在启动器，可固定到文件架。'], ['terminal', 'Linux 开发环境', '在设置中开启后，终端会成为 penguin 容器，试试 sudo apt install cowsay。'], ['palette', '个性化', '右键点击桌面选择“设置壁纸和样式”，可更换壁纸，系统配色会随壁纸变化。']];

  NS.defineApp({
    id: 'explore', name: '探索', w: 860, h: 600, minW: 480, minH: 360, single: true, keywords: ['explore', 'tips', '帮助', '技巧', '快捷键', 'help'],
    reuse(win, o) { if (o.page && win.api.scroll) win.api.scroll(o.page); },
    render(body, api) {
      body.classList.add('cr-explore');
      body.innerHTML = '<div class="ex-h">使用技巧</div><div class="ex-grid">' + TIPS.map(t => '<div class="ex-c">' + ic(t[0]) + '<div><b>' + t[1] + '</b><span>' + t[2] + '</span></div></div>').join('') + '</div><div class="ex-h" id="keys" style="margin-top:28px">键盘快捷键</div><div class="ex-k">' + KEYS.map(k => '<kbd>' + esc(k[0]) + '</kbd><span>' + esc(k[1]) + '</span>').join('') + '</div>';
      api.scroll = p => { const el = q('#keys', body); if (p === 'keys' && el) body.scrollTop = el.offsetTop - 10; };
      if (api.opts.page) setTimeout(() => api.scroll(api.opts.page), 30);
    }
  });
  NS.defineApp({ id: 'capture', name: '屏幕截图', hidden: false, keywords: ['screenshot', 'capture', '截图', '截屏', '录屏'], launch(S) { setTimeout(() => S.capture.start(), 120); return null; }, render() {} });
})();
