/* ===========================================================
   Win7 · Windows 帮助和支持（离线主题 + 搜索）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const TOPICS = {
    home: { t: '从这里开始', body: null },
    start: { t: '如何开始使用您的计算机', body: '<p>欢迎使用 Windows 7。以下内容可以帮助您快速上手：</p><ul><li>单击屏幕左下角的「开始」按钮打开「开始」菜单，可以启动程序、搜索文件。</li><li>双击桌面上的「计算机」浏览磁盘与文件。</li><li>在桌面上右键单击 → 「个性化」可以更换主题和桌面背景。</li><li>通过「控制面板」调整计算机设置。</li></ul><p>相关主题：<a data-t="aero">使用 Aero 功能</a> · <a data-t="keys">键盘快捷方式</a></p>' },
    basics: { t: '了解有关 Windows 基本常识', body: '<p><b>桌面</b>是登录后看到的主屏幕区域。<b>任务栏</b>位于屏幕底部，显示正在运行的程序，并可以固定常用程序。</p><p><b>窗口</b>可以通过标题栏拖动、通过边框调整大小。单击右上角的按钮可以最小化、最大化或关闭窗口。</p><p><b>库</b>把分散在不同位置的文件集中显示，例如「文档」库包含「我的文档」和「公用文档」。</p>' },
    aero: { t: '使用 Aero 功能', body: '<h3>Aero Snap</h3><p>将窗口拖到屏幕顶部可最大化，拖到左边缘或右边缘可占据半个屏幕，此时会出现玻璃预览框。</p><h3>Aero Peek</h3><p>将鼠标指向任务栏按钮查看窗口缩略图；指向缩略图时，其他窗口会变为透明，只显示该窗口。指向任务栏右端的「显示桌面」按钮可透视桌面。</p><h3>Aero 玻璃</h3><p>窗口边框、任务栏和「开始」菜单采用半透明玻璃效果，可在「个性化 → 窗口颜色」中调整颜色和浓度。</p>' },
    keys: { t: '键盘快捷方式', body: '<table class="hp-tbl"><tr><td>Win+D</td><td>显示桌面</td></tr><tr><td>Win+E</td><td>打开「计算机」</td></tr><tr><td>Win+R</td><td>打开「运行」对话框</td></tr><tr><td>Win+L</td><td>锁定计算机</td></tr><tr><td>Win+↑ / ↓ / ← / →</td><td>最大化 / 还原或最小化 / 靠左 / 靠右</td></tr><tr><td>Alt+` 或 Alt+Tab</td><td>在窗口之间切换（浏览器会拦截真正的 Alt+Tab）</td></tr><tr><td>Ctrl+Win+Tab</td><td>Flip 3D</td></tr><tr><td>Ctrl+Shift+Esc</td><td>任务管理器</td></tr><tr><td>Ctrl+Esc</td><td>打开「开始」菜单</td></tr><tr><td>Alt+F4</td><td>关闭活动窗口</td></tr><tr><td>F2</td><td>重命名所选项目</td></tr></table>' },
    explorer: { t: '使用 Windows 资源管理器', body: '<p>Windows 资源管理器用于浏览文件和文件夹。使用顶部的<b>地址栏</b>（单击箭头可快速跳转到同级文件夹），右上角的<b>搜索框</b>在当前位置搜索。</p><p>命令栏中的「组织」可以剪切、复制、粘贴、删除、重命名，以及切换菜单栏、细节窗格、预览窗格和导航窗格。右侧的视图按钮可在大图标、列表、详细信息等视图之间切换。</p>' },
    notepad: { t: '使用记事本', body: '<p>记事本是一个基本的文本编辑程序。在「格式」菜单中可设置自动换行和字体；「编辑」菜单提供查找、替换、转到和插入时间/日期（F5）。</p><p>如果文件第一行是 <code>.LOG</code>，每次打开时都会在末尾自动添加当前时间。</p>' },
    calc: { t: '使用计算器', body: '<p>计算器有标准型、科学型和程序员三种模式，可在「查看」菜单或按 Alt+1/2/3 切换。标准型按输入顺序计算，科学型遵循运算优先级。</p>' },
    mines: { t: '扫雷游戏规则', body: '<p>目标是找出所有地雷而不触发它们。单击方块翻开，数字表示周围 8 个方块中的地雷数；右键单击标记旗帜。数字周围的旗帜数正确时，双击（或左右键同时按下）可快速翻开周围方块。</p>' },
    homegroup: { t: '家庭组', body: '<p>家庭组可以在家庭网络中的计算机之间共享文件和打印机。若要创建或加入家庭组，此计算机所在的网络位置必须是“家庭网络”，并且网络上需要有其他运行 Windows 7 的计算机。当前网络上没有检测到其他计算机。</p>' },
    about: { t: '关于本复刻', body: '<p>本程序是 Windows 7 旗舰版的界面复刻学习作品（BiliBiliOS），与 Microsoft 公司无关，不包含任何 Microsoft 原版文件、图片、字体、代码或声音。</p>' }
  };
  function render(body, api) {
    const { sys, win } = api;
    const hist = [];
    let cur = null;
    body.innerHTML = '<div class="hp"><div class="hp-top" data-drag><div class="ex-nb"><button class="ex-orb ex-back" data-tip="后退"></button><button class="ex-orb ex-fwd" disabled></button></div>' +
      '<div class="hp-search"><input placeholder="搜索帮助"><span>' + NS.SEARCH_SVG + '</span></div><div class="hp-btns"><span class="hp-b" data-t="home" data-tip="帮助和支持主页">' + NS.icon('help', 20) + '</span><span class="hp-b" data-a="print" data-tip="打印">' + NS.icon('devices', 20) + '</span><span class="hp-b" data-t="basics" data-tip="浏览帮助">' + NS.icon('lib-docs', 20) + '</span><span class="hp-b" data-a="ask">提问</span><span class="hp-b" data-a="opt">选项 ▾</span></div></div>' +
      '<div class="hp-main w7-cl"><div class="hp-page"></div><div class="hp-sb"><span>联机帮助 ▾</span></div></div></div>';
    const q = s => body.querySelector(s), page = q('.hp-page');
    api.drag(q('.hp-top'));
    function show(t, push) {
      if (push !== false && cur) hist.push(cur);
      cur = t;
      const T = TOPICS[t] || TOPICS.home;
      if (t === 'home') {
        page.innerHTML = '<div class="hp-home"><div class="hp-hero">' + NS.icon('help', 64) + '<div><h1>从这里开始</h1><p>Windows 帮助和支持</p></div></div>' +
          '<div class="hp-tiles">' + [['start', '如何开始使用您的计算机', 'getting-started'], ['basics', '了解有关 Windows 基本常识', 'lib-docs'], ['aero', '使用 Aero 功能', 'personalize']].map(x => '<a class="hp-tile" data-t="' + x[0] + '">' + NS.icon(x[2], 32) + '<span>' + x[1] + '</span></a>').join('') + '</div>' +
          '<h2>浏览帮助主题</h2><ul class="hp-list">' + Object.keys(TOPICS).filter(k => k !== 'home').map(k => '<li><a data-t="' + k + '">' + TOPICS[k].t + '</a></li>').join('') + '</ul></div>';
      } else if (t.indexOf('search:') === 0) {
        const kw = t.slice(7).toLowerCase();
        const hits = Object.keys(TOPICS).filter(k => k !== 'home' && (TOPICS[k].t + TOPICS[k].body).toLowerCase().indexOf(kw) >= 0);
        page.innerHTML = '<div class="hp-art"><h1>“' + esc(t.slice(7)) + '”的搜索结果</h1>' + (hits.length ? '<ol class="hp-list">' + hits.map(k => '<li><a data-t="' + k + '">' + TOPICS[k].t + '</a></li>').join('') + '</ol>' : '<p>未找到结果。请尝试其他关键字。</p>') + '</div>';
      } else page.innerHTML = '<div class="hp-art"><h1>' + T.t + '</h1>' + T.body + '<p class="hp-more"><a data-t="home">返回主页</a></p></div>';
      page.scrollTop = 0;
      q('.ex-back').disabled = !hist.length;
      win.setTitle('Windows 帮助和支持');
    }
    body.addEventListener('click', e => {
      const a = e.target.closest('[data-t]'); if (a) { show(a.getAttribute('data-t')); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const k = b.getAttribute('data-a');
      if (k === 'print') api.msg({ icon: 'warn', title: '打印', text: '未安装打印机。' });
      if (k === 'ask') show('about');
      if (k === 'opt') sys.ui.menu([{ label: '打印(P)...' }, { label: '浏览帮助(B)', action: () => show('basics') }, '-', { label: '文字大小(T)', sub: [{ label: '较大' }, { label: '中', radio: true, checked: true }, { label: '较小' }] }], { anchor: b });
    });
    q('.ex-back').onclick = () => { if (hist.length) show(hist.pop(), false); };
    const inp = q('.hp-search input');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) show('search:' + inp.value.trim()); });
    q('.hp-search span').onclick = () => { if (inp.value.trim()) show('search:' + inp.value.trim()); };
    show(api.args.topic && TOPICS[api.args.topic] ? api.args.topic : 'home', false);
    win.helpShow = show;
  }
  NS.defineApp({ id: 'help', name: '帮助和支持', icon: 'help', exe: 'winhlp32', menu: '维护', keywords: 'help 帮助 支持', w: 720, h: 560, glass: true, single: true, render, title: 'Windows 帮助和支持',
    reuse(win, a) { if (win.helpShow && a.topic) win.helpShow(a.topic); } });
})();
