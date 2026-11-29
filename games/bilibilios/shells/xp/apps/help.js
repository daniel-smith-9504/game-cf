/* ===========================================================
   OSSim · Windows XP —— 帮助和支持中心（原创帮助内容，介绍本复刻作品的用法）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, qa, esc } = OSSim.u;

  const TOPICS = {
    basics: { t: 'Windows 基础知识', ic: 'mycomputer', body: '<p>桌面是您登录后看到的主屏幕区域。双击桌面上的图标可以打开程序或文件夹；在空白处单击右键可以新建文件夹、排列图标或更改显示属性。</p><h3>「开始」菜单</h3><p>单击屏幕左下角的绿色“开始”按钮。左侧是常用程序，右侧是“我的文档”“我的电脑”“控制面板”等常用位置。指向“所有程序”可以看到全部程序。</p><h3>任务栏</h3><p>每个打开的窗口在任务栏上都有一个按钮。单击按钮可以在窗口之间切换；再次单击当前窗口的按钮可以把它最小化。打开的窗口太多时，同一程序的窗口会自动分组。</p><h3>键盘快捷方式</h3><ul><li><b>Ctrl+Esc</b>：打开「开始」菜单</li><li><b>Ctrl+Shift+Esc</b>：打开任务管理器</li><li><b>F2</b>：重命名选定的项目</li><li><b>Delete</b>：把选定项目移到回收站（Shift+Delete 永久删除）</li><li><b>Ctrl+C / Ctrl+X / Ctrl+V</b>：复制 / 剪切 / 粘贴文件</li><li><b>Alt+左箭头</b>：在资源管理器中后退</li></ul>' },
    files: { t: '使用文件和文件夹', ic: 'folder', body: '<p>“我的电脑”显示本机的磁盘驱动器。双击“本地磁盘 (C:)”可以浏览系统文件。文件保存在浏览器本地，刷新页面后仍然保留。</p><h3>任务窗格</h3><p>资源管理器窗口左侧的蓝色区域会根据选定的项目显示常用任务，例如“重命名这个文件”“复制这个文件”“删除这个文件”。</p><h3>回收站</h3><p>删除的文件先进入回收站。打开回收站，选中项目后单击“还原此项目”即可恢复；“清空回收站”会永久删除。</p><h3>视图</h3><p>单击工具栏上的“查看”按钮，可以在缩略图、平铺、图标、列表和详细信息之间切换。在“详细信息”视图中单击列标题可以排序。</p>' },
    media: { t: '音乐、视频和照片', ic: 'wmp', body: '<p>打开“我的文档 → 我的音乐 → 示例音乐”，双击任意曲目即可用 Windows Media Player 播放。这些曲目是由合成器实时演奏的公有领域旋律。</p><p>在播放器中单击可视化效果名称两侧的箭头，可以切换“条形”“示波器”“漩涡”“色彩分离”等效果。</p><p>“图片收藏”中的示例图片可以用“Windows 图片和传真查看器”浏览，也可以用“画图”编辑并另存为 BMP、PNG 或 JPEG。</p>' },
    custom: { t: '自定义您的计算机', ic: 'appearance', body: '<p>在桌面空白处单击右键，选择“属性”打开“显示 属性”：</p><ul><li><b>桌面</b>：选择背景图片（蓝天草地、草原暮色、晴空、碧波，或“图片收藏”中的图片）。</li><li><b>屏幕保护程序</b>：Windows XP、变幻线、星空模拟、字幕等；可设置等待时间。</li><li><b>外观</b>：色彩方案可选“默认(蓝)”“橄榄绿”“银色”。</li></ul><p>在“控制面板 → 用户帐户”中可以更改用户名、头像和登录密码。</p>' },
    games: { t: '游戏', ic: 'solitaire', body: '<h3>扫雷</h3><p>目标是找出雷区中所有的地雷。单击方块将其翻开；数字表示周围八个方块中的地雷数。右键单击可标记旗子或问号。在已翻开的数字上同时按下左右键（或中键），如果周围旗子数量等于数字，会自动翻开其它方块。按 F2 开始新游戏。</p><h3>纸牌</h3><p>把所有牌按花色从 A 到 K 移到右上角的四个“回收区”。在下方七列中，牌必须按红黑交替、从大到小排列；只有 K 可以放到空列。单击左上角的牌堆发牌，双击一张牌可以自动把它送到回收区。</p>' },
    tools: { t: '附件和系统工具', ic: 'calc', body: '<ul><li><b>记事本</b>：编辑纯文本，支持查找、替换、转到、字体、自动换行。</li><li><b>写字板</b>：带格式的文字处理。</li><li><b>画图</b>：16 种绘图工具、颜料盒、撤消、翻转/旋转、设置为墙纸。</li><li><b>计算器</b>：“查看”菜单可在标准型和科学型之间切换，科学型支持十六进制、八进制、二进制和三角函数。</li><li><b>命令提示符</b>：支持 dir、cd、type、copy、del、md、tree、ipconfig、ping、tasklist、systeminfo、start 等命令；输入 notepad、calc 等可以打开对应程序。</li><li><b>任务管理器</b>：查看正在运行的程序、进程和性能图表。</li></ul>' },
    net: { t: '网络和 Web', ic: 'internet', body: '<p>本复刻作品不会访问真实的网络。Internet Explorer 中的网页都是内置的离线模拟页面，例如“BiliBiliOS 网址导航”、搜索结果页和“小明的个人主页”。访问其它地址会显示经典的“该页无法显示”页面。</p><p>可以把网页添加到收藏夹，或通过“查看 → 源文件”在记事本中查看页面代码。</p>' },
    remote: { t: '远程协助', ic: 'users', body: '<p>远程协助可以让朋友通过 Internet 连接到您的计算机帮助您解决问题。此复刻版本处于离线状态，无法发送邀请。</p>' },
    dialogs: { t: '对话框帮助', ic: 'question', body: '<p>大多数对话框标题栏上有一个“?”按钮。在真实的 Windows XP 中，单击它再单击对话框中的项目可以显示该项的说明。本复刻版本中，单击“?”会打开帮助和支持中心。</p>' },
    vpc: { t: '虚拟机', ic: 'vpc', body: '<p>“虚拟机”可以在一个窗口里运行另一台电脑。双击桌面上的“虚拟机”图标（或单击「开始」→ 虚拟机），在“选择要启动的系统”里单击一个系统，它就会马上在窗口里开机，不用填任何设置。</p><h3>运行时的工具栏</h3><ul><li><b>返回</b>：关掉虚拟机，回到系统列表。</li><li><b>重新启动</b>：相当于按下虚拟机的重启按钮。</li><li><b>关机</b>：直接关闭虚拟机电源，回到系统列表。</li><li><b>全屏 / 退出全屏</b>：让虚拟机铺满整个屏幕，工具栏仍然保留在顶部。</li><li><b>第 N 层</b>：虚拟机所在的层数。虚拟机里还可以再打开虚拟机，一层套一层。</li></ul><p>手机和平板系统会按设备的比例显示在窗口中间，窗口变大变小时自动适应。每台虚拟机都是一台独立的新电脑，它的文件与本机互不影响；在左侧“清除虚拟机里的数据”里可以让某个系统恢复为全新状态。</p>' },
    store: { t: '下载和安装软件', ic: 'setup', body: '<p>打开 Internet Explorer，在主页上单击“软件下载”，进入 BiliBiliOS 软件下载站。</p><ol><li>单击软件旁边的“立即下载”。</li><li>在“文件下载”对话框里单击“保存”（保存到桌面或“我的文档”）或“打开”（下载后直接运行）。</li><li>双击下载得到的 setup.exe，按安装向导完成安装。</li><li>安装完成后，在桌面或「开始」→ 所有程序 中运行该软件。</li></ol><p>要卸载软件，请打开“控制面板 → 添加或删除程序”，选中软件后单击“删除”。</p>' },
    about: { t: '关于本作品', ic: 'info', body: '<p><b>BiliBiliOS · Windows XP</b> 是一个纯前端的界面复刻<b>学习作品</b>，与 Microsoft 公司无关。</p><p>所有图标、壁纸、图片、头像与声音都是原创绘制或程序化生成的，没有使用任何原版图片、图标、壁纸、字体或声音文件。滚动条、下拉框等控件的部分图形来自 MIT 许可的 XP.css。</p><p>界面字体使用您系统中已有的宋体与 Tahoma；在没有这些字体的系统上会自动回落。</p>' }
  };
  TOPICS.notepad = TOPICS.calc = TOPICS.paint = TOPICS.tools;
  TOPICS.winmine = TOPICS.sol = TOPICS.games;
  TOPICS.wmp = TOPICS.media; TOPICS.ie = TOPICS.net;
  const HOME_LEFT = ['basics', 'files', 'net', 'store', 'media', 'custom', 'games', 'tools', 'vpc', 'about'];

  NS.apps.help = {
    id: 'help', name: '帮助和支持中心', icon: 'help', exe: 'helpctr.exe', mem: 9, w: 820, h: 580, minW: 520, minH: 360, single: true,
    render(body, api) {
      const S = api.S;
      let page = api.args.topic || 'home', hist = [], fwd = [], favs = api.store.get('favs', []);
      body.innerHTML = '<div class="hc"><div class="hc-nav">' +
        [['back', '后退', 'back'], ['fwd', '', 'forward'], ['home', '主页', 'home'], ['index', '索引', 'library'], ['fav', '收藏夹', 'star'], ['hist', '历史', 'history'], ['sup', '支持', 'users'], ['opt', '选项', 'control']]
          .map(b => '<span class="hc-b" data-b="' + b[0] + '">' + NS.ico(b[2], 24) + (b[1] ? '<span>' + b[1] + '</span>' : '') + '</span>').join('') +
        '<div class="hc-brand">' + NS.flagSvg({ w: 34 }) + '<div><b>帮助和支持中心</b><br>Windows XP Professional</div></div></div>' +
        '<div class="hc-search"><span>搜索</span><input type="text" class="hc-q"><span class="hc-go">' + NS.ico('go', 18) + '</span><a>设置搜索选项</a></div>' +
        '<div class="hc-page"></div></div>';
      const pg = q('.hc-page', body);
      function go(p, noHist) { if (!noHist && p !== page) { hist.push(page); fwd = []; } page = p; render(); }
      function render() {
        pg.scrollTop = 0;
        qa('.hc-b[data-b=back],.hc-b[data-b=fwd]', body).forEach(b => b.classList.toggle('dis', b.getAttribute('data-b') === 'back' ? !hist.length : !fwd.length));
        if (page === 'home') {
          pg.innerHTML = '<div class="hc-home"><div class="hc-col"><div class="hc-h">选择一个帮助主题</div>' + HOME_LEFT.map(k => '<div class="hc-ti" data-t="' + k + '">' + NS.ico(TOPICS[k].ic, 24) + '<a>' + TOPICS[k].t + '</a></div>').join('') + '</div>' +
            '<div class="hc-col r"><div class="hc-h">请求帮助</div><div class="hc-ti" data-t="remote">' + NS.ico('users', 24) + '<a>使用远程协助邀请您的朋友连接到您的计算机</a></div><div class="hc-ti" data-x="newsgroup">' + NS.ico('internet', 24) + '<a>从 Windows XP 新闻组获得最新信息</a></div>' +
            '<div class="hc-h">选择一个任务</div><div class="hc-ti" data-x="wu">' + NS.ico('internet', 24) + '<a>使用 Windows Update 使您的计算机保持最新</a></div><div class="hc-ti" data-x="sysprops">' + NS.ico('system', 24) + '<a>使用工具查看您的计算机信息并诊断问题</a></div><div class="hc-ti" data-x="taskmgr">' + NS.ico('taskmgr', 24) + '<a>查看正在运行的程序和性能</a></div>' +
            '<div class="hc-dyk"><div class="hc-dh">您知道吗?</div><ul><li>在桌面上右键单击 → 属性，可以更换配色方案为“橄榄绿”或“银色”。</li><li>在命令提示符中输入 <b>tree</b> 可以显示文件夹结构。</li><li>画图中的“文件 → 设置为墙纸”可以把您的作品放到桌面上。</li></ul></div></div></div>';
        } else if (page === 'index') {
          const all = Object.keys(TOPICS).filter((k, i, a) => a.findIndex(x => TOPICS[x] === TOPICS[k]) === i);
          pg.innerHTML = '<div class="hc-art"><h1>索引</h1><p>键入要查找的关键字，或从列表中选择:</p><div class="xp-list" style="height:300px;max-width:360px">' + all.map(k => '<div class="row" data-t="' + k + '">' + esc(TOPICS[k].t) + '</div>').join('') + '</div></div>';
        } else if (page === 'fav') {
          pg.innerHTML = '<div class="hc-art"><h1>收藏夹</h1>' + (favs.length ? favs.map(k => '<div class="hc-ti" data-t="' + k + '">' + NS.ico(TOPICS[k].ic, 24) + '<a>' + TOPICS[k].t + '</a></div>').join('') : '<p>您还没有收藏任何帮助页。打开一个帮助主题，然后单击“添加到收藏夹”。</p>') + '</div>';
        } else if (page === 'hist') {
          pg.innerHTML = '<div class="hc-art"><h1>历史</h1>' + hist.filter(k => TOPICS[k]).map(k => '<div class="hc-ti" data-t="' + k + '">' + NS.ico(TOPICS[k].ic, 24) + '<a>' + TOPICS[k].t + '</a></div>').join('') + '</div>';
        } else if (page.indexOf('search:') === 0) {
          const kw = page.slice(7);
          const hits = Object.keys(TOPICS).filter((k, i, a) => a.findIndex(x => TOPICS[x] === TOPICS[k]) === i && (TOPICS[k].t + TOPICS[k].body).indexOf(kw) >= 0);
          pg.innerHTML = '<div class="hc-art"><h1>搜索结果</h1><p>“' + esc(kw) + '”的搜索结果: ' + hits.length + ' 个</p>' + hits.map(k => '<div class="hc-ti" data-t="' + k + '">' + NS.ico(TOPICS[k].ic, 24) + '<a>' + TOPICS[k].t + '</a></div>').join('') + '</div>';
        } else if (page === 'sup' || page === 'opt') {
          pg.innerHTML = '<div class="hc-art"><h1>' + (page === 'sup' ? '支持' : '选项') + '</h1><p>' + (page === 'sup' ? '此复刻版本处于离线状态，无法联系 Microsoft 支持人员或访问新闻组。' : '更改帮助和支持中心的选项: 字体大小（中）、显示收藏夹和历史按钮。') + '</p></div>';
        } else {
          const t = TOPICS[page] || TOPICS.about;
          pg.innerHTML = '<div class="hc-art"><div class="hc-bc"><a data-t="home">主页</a> › ' + esc(t.t) + '<span class="hc-add" data-add>☆ 添加到收藏夹</span></div><h1>' + NS.ico(t.ic, 32) + esc(t.t) + '</h1>' + t.body + '</div>';
        }
      }
      pg.addEventListener('click', e => {
        if (e.target.closest('[data-add]')) { if (!favs.includes(page)) { favs.push(page); api.store.set('favs', favs); } api.msgbox({ title: '帮助和支持中心', icon: 'info', text: '已将此页添加到帮助收藏夹。' }); return; }
        const t = e.target.closest('[data-t]'); if (t) { go(t.getAttribute('data-t')); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        const k = x.getAttribute('data-x');
        if (k === 'wu') S.launch('iexplore', { url: 'http://windowsupdate.example/' }); else if (k === 'sysprops') S.launch('sysprops'); else if (k === 'taskmgr') S.launch('taskmgr'); else api.msgbox({ icon: 'info', text: '无法连接到新闻组（离线模拟）。' });
      });
      qa('.hc-b', body).forEach(b => b.addEventListener('click', () => {
        const k = b.getAttribute('data-b');
        if (k === 'back') { if (hist.length) { fwd.push(page); go(hist.pop(), true); } }
        else if (k === 'fwd') { if (fwd.length) { hist.push(page); go(fwd.pop(), true); } }
        else go(k);
      }));
      const qi = q('.hc-q', body);
      const search = () => { if (qi.value.trim()) go('search:' + qi.value.trim()); };
      q('.hc-go', body).addEventListener('click', search);
      qi.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
      api.win.data.reuse = a => { if (a.topic) go(a.topic); };
      render();
    }
  };
})();
