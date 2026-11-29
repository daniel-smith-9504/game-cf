/* OSSim · Ubuntu —— 帮助（Yelp）：Ubuntu 桌面指南（原创撰写的简短中文帮助） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  const PAGES = {
    index: { title: 'Ubuntu 桌面指南', sections: [
      ['桌面', ['overview', 'dock', 'workspaces', 'shortcuts']],
      ['网络、网页和电子邮件', ['wifi', 'firefox']],
      ['文件、文件夹和搜索', ['files', 'trash', 'search']],
      ['用户和系统设置', ['appearance', 'ubuntudesktop', 'power', 'about']],
      ['应用与软件', ['appcenter', 'terminal', 'editor']],
      ['提示和技巧', ['tips', 'ossim']]
    ] },
    overview: { title: '活动概览', icon: 'view-grid', body: '<p>按 <kbd>Super</kbd> 键（也可用 <kbd>Alt</kbd>+<kbd>F1</kbd>）或点击屏幕左上角的<b>工作区指示器</b>，即可打开活动概览。</p><p>在概览中，所有窗口会平铺显示，点击某个窗口即可切换过去。顶部的搜索框可以搜索应用、设置和文件——直接开始输入即可。</p><p>把鼠标移到左上角（热角）也能打开概览，可在 <b>设置 → 多任务</b> 中关闭。</p>' },
    dock: { title: '使用程序坞', icon: 'preferences-ubuntu-panel', body: '<p>程序坞位于屏幕左侧，显示收藏的应用和正在运行的应用。运行中的应用旁会有一个小圆点。</p><ul><li>右键单击图标可以<b>固定到程序坞</b>或<b>取消固定</b>，也可以打开新窗口或退出应用。</li><li>拖动收藏的图标可以调整顺序。</li><li>点击底部的 <b>显示应用</b> 按钮打开应用网格。</li></ul><p>在 <b>设置 → Ubuntu 桌面</b> 中可以调整程序坞的位置、图标大小和自动隐藏。</p>' },
    workspaces: { title: '工作区', icon: 'multitasking', body: '<p>工作区可以把窗口分组。Ubuntu 默认使用<b>动态工作区</b>：最后一个工作区始终为空，放入窗口后会自动新增一个。</p><p>切换工作区：<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>←</kbd>/<kbd>→</kbd>，或在概览中点击顶部的工作区缩略图。在概览中把窗口拖到缩略图上即可移动它。</p>' },
    shortcuts: { title: '常用键盘快捷键', icon: 'input-keyboard', body: '<table><tr><td><kbd>Super</kbd></td><td>打开/关闭活动概览</td></tr><tr><td><kbd>Super</kbd>+<kbd>A</kbd></td><td>显示应用</td></tr><tr><td><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd></td><td>打开终端</td></tr><tr><td><kbd>Super</kbd>+<kbd>L</kbd></td><td>锁定屏幕</td></tr><tr><td><kbd>Print</kbd></td><td>截图</td></tr><tr><td><kbd>Alt</kbd>+<kbd>F4</kbd></td><td>关闭窗口</td></tr><tr><td><kbd>Super</kbd>+<kbd>↑</kbd></td><td>最大化窗口</td></tr><tr><td><kbd>Super</kbd>+<kbd>D</kbd></td><td>显示桌面</td></tr></table><p class="note">提示：在浏览器中，部分 Super 组合键可能被宿主系统占用，可改用 <kbd>Alt</kbd>+<kbd>F1</kbd>、<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd>。</p>' },
    wifi: { title: '连接到无线网络', icon: 'network-wireless-signal-excellent', body: '<p>点击顶栏右侧的状态区打开<b>快速设置</b>，点击 Wi-Fi 按钮右侧的箭头，选择要连接的网络并输入密码。</p><p>也可以在 <b>设置 → Wi-Fi</b> 中管理网络和飞行模式。</p>' },
    firefox: { title: '浏览网页', icon: 'globe', body: '<p>Ubuntu 默认的网页浏览器是 Firefox。在 BiliBiliOS 中它是<b>离线模拟</b>的：可以打开新标签页、设置页，以及用 <code>file://</code> 地址浏览本地文件；访问外部网站会显示无法连接的提示页。</p>' },
    files: { title: '浏览文件和文件夹', icon: 'folder', body: '<p>使用<b>文件</b>应用浏览和整理文件。左侧边栏可快速访问常用位置；顶部的路径栏显示当前位置，点击它可以直接输入路径（<kbd>Ctrl</kbd>+<kbd>L</kbd>）。</p><ul><li>右键单击文件可以复制、重命名、移到回收站、加星标。</li><li>可以把文件拖到侧边栏的文件夹上来移动它们，按住 <kbd>Ctrl</kbd> 则为复制。</li><li>右上角按钮可在网格和列表视图之间切换。</li></ul>' },
    trash: { title: '删除文件', icon: 'user-trash', body: '<p>删除的文件会先移到<b>回收站</b>，可以随时恢复。在回收站中选择“清空…”会永久删除其中的文件。</p><p>删除文件后，窗口底部会出现“撤销”提示，可以立即恢复。</p>' },
    search: { title: '搜索', icon: 'system-search', body: '<p>在活动概览中直接输入即可搜索应用、设置和主目录中的文件。在“文件”应用中按 <kbd>Ctrl</kbd>+<kbd>F</kbd> 可以在当前文件夹中搜索。</p>' },
    appearance: { title: '更改外观', icon: 'preferences-desktop-appearance', body: '<p>在 <b>设置 → 外观</b> 中可以选择<b>默认</b>或<b>深色</b>样式、十种强调色，以及桌面背景。也可以在桌面上右键选择“更换背景…”。</p><p>快速设置中的“深色风格”按钮可以一键切换深浅色。</p>' },
    ubuntudesktop: { title: 'Ubuntu 桌面设置', icon: 'preferences-ubuntu-panel', body: '<p><b>设置 → Ubuntu 桌面</b> 中可以：</p><ul><li>显示或隐藏桌面上的个人文件夹和回收站；</li><li>设置程序坞的自动隐藏、面板模式、图标大小（16–64）；</li><li>把程序坞放到屏幕的左侧、底部或右侧。</li></ul>' },
    power: { title: '关机、重启与注销', icon: 'system-shutdown', body: '<p>打开快速设置，点击右上角的电源按钮，可以选择挂起、重启、关机或注销。关机和重启会弹出 60 秒倒计时的确认对话框。</p><p>点击锁形按钮或按 <kbd>Super</kbd>+<kbd>L</kbd> 可以锁定屏幕。</p>' },
    about: { title: '查看系统信息', icon: 'help-about', body: '<p>在 <b>设置 → 系统 → 关于</b> 中可以查看设备名称、操作系统版本、处理器和内存等信息，也可以修改设备名称。</p>' },
    appcenter: { title: '安装应用', icon: 'software-store', body: '<p>打开<b>应用中心</b>，浏览或搜索应用，点击“安装”。安装完成后可以在应用网格中找到它。“管理”页面可以检查并安装更新。</p><p>在 BiliBiliOS 中，应用中心的安装是模拟的：已安装的应用会出现在应用网格中，但其界面没有实现。</p>' },
    terminal: { title: '使用终端', icon: 'terminal-app', body: '<p>按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd> 打开终端。可以试试：</p><pre>ls -la\nneofetch\nsudo apt update\nsudo apt install htop\nsnap list\nlsb_release -a\nsystemctl status ssh</pre><p><code>sudo</code> 需要输入密码，在 BiliBiliOS 中任意密码均可。</p>' },
    editor: { title: '编辑文本文件', icon: 'accessories-text-editor', body: '<p><b>文本编辑器</b>可以打开和编辑纯文本文件。按 <kbd>Ctrl</kbd>+<kbd>S</kbd> 保存，<kbd>Ctrl</kbd>+<kbd>F</kbd> 查找，<kbd>Ctrl</kbd>+<kbd>H</kbd> 替换。右上角的菜单中可以切换配色和缩放。</p>' },
    tips: { title: '提示和技巧', icon: 'starred', body: '<ul><li>双击窗口标题栏可以最大化或还原窗口；把窗口拖到屏幕顶部也能最大化，拖到左右边缘则会占据半个屏幕。</li><li>右键单击窗口标题栏会弹出窗口菜单，可以置顶或移到其他工作区。</li><li>点击顶栏的时间可以查看日历、通知、世界时钟和天气。</li><li>夜灯可以让屏幕颜色更暖，在快速设置中开启。</li></ul>' },
    ossim: { title: '关于 BiliBiliOS 中的 Ubuntu', icon: 'dialog-information', body: '<p>这是一个运行在浏览器中的 Ubuntu 24.04 LTS（GNOME 46）界面复刻学习作品，与 Canonical Ltd. 及 GNOME 基金会无关，不包含任何真实系统文件。</p><p>应用与文件图标来自 Yaru 图标主题（CC BY-SA 4.0）；壁纸、标志与 Firefox 风格图标为原创矢量绘制。</p>' }
  };
  const ALIAS = { files: 'files', terminal: 'terminal', editor: 'editor' };

  NS.defineApp({
    id: 'help', name: '帮助', icon: 'help', desc: 'Ubuntu 桌面指南', keywords: ['help', 'yelp', 'guide', 'manual', '帮助', '指南', 'bangzhu'],
    w: 820, h: 620, minW: 420, minH: 320, single: true, winCls: 'ub-help-win',
    render(body, api, opts) {
      opts = opts || {};
      const hist = [], fwd = [];
      let cur = 'index';
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="back">' + ui.ic('go-previous') + '</button><button class="ub-btn flat ub-hb-btn" data-a="fwd">' + ui.ic('go-next') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="search">' + ui.ic('edit-find') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-help-search"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索帮助"></div></div><div class="ub-page ub-help"></div>';
      const page = q('.ub-help', body), sIn = q('.ub-help-search input', body);
      function go(id, nohist) {
        if (!PAGES[id]) id = 'index';
        if (!nohist && id !== cur) { hist.push(cur); fwd.length = 0; }
        cur = id; render(); page.scrollTop = 0;
      }
      function link(id) { const p = PAGES[id]; return '<a class="ub-help-link" data-go="' + id + '">' + (p.icon ? ui.ic(p.icon) : '') + '<span>' + esc(p.title) + '</span></a>'; }
      function render(results) {
        q('[data-a="back"]', api.hb.start).disabled = !hist.length;
        q('[data-a="fwd"]', api.hb.start).disabled = !fwd.length;
        const p = PAGES[cur];
        api.setTitle(results ? '搜索结果' : p.title);
        if (results) { page.innerHTML = '<div class="ub-help-doc"><h1>搜索结果</h1>' + (results.length ? '<div class="ub-help-links">' + results.map(link).join('') + '</div>' : '<p class="dim">没有找到相关主题。</p>') + '</div>'; return; }
        if (cur === 'index') {
          page.innerHTML = '<div class="ub-help-doc"><div class="ub-help-hero"><span class="cof">' + NS.art.cof({ color: '#E95420' }) + '</span><div><h1>Ubuntu 桌面指南</h1><div class="dim">Ubuntu 24.04 LTS</div></div></div>' +
            p.sections.map(s => '<h2>' + esc(s[0]) + '</h2><div class="ub-help-links">' + s[1].map(link).join('') + '</div>').join('') + '</div>';
        } else {
          const parent = PAGES.index.sections.find(s => s[1].includes(cur));
          page.innerHTML = '<div class="ub-help-doc"><div class="crumb"><a data-go="index">Ubuntu 桌面指南</a>' + (parent ? ' › ' + esc(parent[0]) : '') + '</div><h1>' + esc(p.title) + '</h1>' + p.body +
            (parent ? '<div class="more"><h3>更多信息</h3><div class="ub-help-links">' + parent[1].filter(x => x !== cur).map(link).join('') + '</div></div>' : '') + '</div>';
        }
      }
      page.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) go(a.getAttribute('data-go')); });
      sIn.addEventListener('input', () => {
        const v = sIn.value.trim().toLowerCase();
        if (!v) return render();
        render(Object.keys(PAGES).filter(k => k !== 'index' && (PAGES[k].title + PAGES[k].body.replace(/<[^>]+>/g, '')).toLowerCase().indexOf(v) >= 0));
      });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'back' && hist.length) { fwd.push(cur); go(hist.pop(), true); }
        else if (a === 'fwd' && fwd.length) { hist.push(cur); go(fwd.pop(), true); }
        else if (a === 'search') { body.classList.toggle('searching'); b.classList.toggle('checked'); if (body.classList.contains('searching')) sIn.focus(); else { sIn.value = ''; render(); } }
        else if (a === 'menu') api.menu([{ label: '所有帮助', action: () => go('index') }, { label: '打印…', action: () => api.toast('没有可用的打印机') }, { sep: true }, { label: '关于 帮助', action: () => api.alert({ title: '帮助', body: '42.1（BiliBiliOS 复刻）\n\n帮助内容为 BiliBiliOS 原创撰写。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.addEventListener('keydown', e => { if (e.altKey && e.key === 'ArrowLeft') q('[data-a="back"]', api.hb.start).click(); });
      api.win.reopen = o => { if (o && o.page) go(ALIAS[o.page] || o.page); };
      go(ALIAS[opts.page] || opts.page || 'index', true);
    }
  });
})();
