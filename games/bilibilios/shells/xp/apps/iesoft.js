/* ===========================================================
   OSSim · Windows XP —— IE 里的离线“软件下载”站（应用来自 OSSim.storeApps 共享目录）
   页面：ossim://soft[?cat=分类]   ossim://soft/app?id=xxx
   下载链接：ossim://download?id=xxx（由 iexplore 拦截，弹出“文件下载”对话框）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const { esc } = OSSim.u;
  const SA = () => OSSim.storeApps;

  const CSS = 'body{margin:0;font:12px "宋体",SimSun,Tahoma,sans-serif;background:#eef3e6;color:#222}a{color:#0645ad}' +
    '.top{background:linear-gradient(#4a9a2a,#2f7a14);color:#fff;padding:10px 0 0}.w{width:760px;margin:0 auto}.logo{font:bold 26px Arial,"黑体",sans-serif;letter-spacing:-1px}.logo span{color:#ffe14a}.logo small{font:12px "宋体";color:#dfffcf;margin-left:8px;letter-spacing:0}' +
    '.nav{display:flex;gap:2px;margin-top:10px}.nav a{color:#fff;text-decoration:none;padding:6px 14px;background:rgba(0,0,0,.18);border-radius:4px 4px 0 0;font-size:13px}.nav a.on{background:#eef3e6;color:#2f7a14;font-weight:bold}' +
    '.main{display:flex;gap:10px;padding:10px 0 20px}.l{flex:1}.r{width:210px}.box{background:#fff;border:1px solid #b9d3a6;margin-bottom:10px}.bt{background:linear-gradient(#f6fbef,#dfeecf);border-bottom:1px solid #b9d3a6;padding:5px 10px;font-weight:bold;color:#2f7a14}' +
    '.it{display:flex;gap:12px;padding:10px;border-bottom:1px dashed #d6e6c6;align-items:flex-start}.it:last-child{border-bottom:0}.it .ic{width:48px;height:48px;flex:0 0 48px}.it .tx{flex:1;line-height:1.7}.it .nm{font-size:14px;font-weight:bold}.it .meta{color:#777}.it .ds{color:#333}' +
    '.st{color:#f39a13;letter-spacing:1px}.dl{display:inline-block;padding:4px 14px;background:linear-gradient(#ffb44a,#f07c00);color:#fff !important;text-decoration:none;border:1px solid #c45f00;border-radius:3px;font-weight:bold;white-space:nowrap}.dl:hover{background:linear-gradient(#ffc56a,#f39a13)}' +
    '.ok{color:#2f7a14;font-weight:bold}.rk{padding:6px 10px}.rk div{padding:3px 0;border-bottom:1px dotted #ddd}.rk b{display:inline-block;width:18px;height:16px;background:#f07c00;color:#fff;text-align:center;margin-right:6px;font:bold 11px/16px Arial}' +
    '.tip{padding:8px 10px;line-height:1.7;color:#555}.det{padding:14px;display:flex;gap:16px}.det .ic{width:96px;height:96px}.det h2{margin:0 0 6px;font:bold 20px "黑体",sans-serif}.det table{border-collapse:collapse;margin:8px 0}.det td{padding:3px 12px 3px 0}.ft{text-align:center;color:#888;padding:10px 0 24px;line-height:1.8}';

  function stars(r) { const n = Math.round(r); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
  function head(cat) {
    const cats = ['全部'].concat([...new Set(SA().list().map(a => a.category))]);
    return '<div class="top"><div class="w"><div class="logo">BiliBiliOS<span>软件</span>下载站<small>soft.bilibilios.example · 绿色 · 安全 · 无插件</small></div><div class="nav">' +
      cats.map(c => '<a href="ossim://soft' + (c === '全部' ? '' : '?cat=' + encodeURIComponent(c)) + '" class="' + ((cat || '全部') === c ? 'on' : '') + '">' + esc(c) + '</a>').join('') + '</div></div></div>';
  }
  function side(S) {
    const top = SA().list().slice().sort((a, b) => b.ratings - a.ratings).slice(0, 8);
    const mine = SA().installed('xp');
    return '<div class="r"><div class="box"><div class="bt">下载排行</div><div class="rk">' + top.map((a, i) => '<div><b>' + (i + 1) + '</b><a href="ossim://soft/app?id=' + a.id + '">' + esc(a.name) + '</a></div>').join('') + '</div></div>' +
      '<div class="box"><div class="bt">本机已安装</div><div class="tip">' + (mine.length ? mine.map(id => esc(SA().get(id).name)).join('<br>') : '还没有安装本站软件。') + '</div></div>' +
      '<div class="box"><div class="bt">安装说明</div><div class="tip">1. 单击“立即下载”，选择“保存”或“打开”。<br>2. 双击下载得到的 setup.exe，按向导完成安装。<br>3. 在桌面或「开始」→“所有程序”中运行。<br>4. 卸载：控制面板 → 添加或删除程序。</div></div></div>';
  }
  function row(S, a) {
    const inst = SA().isInstalled('xp', a.id);
    return '<div class="it"><div class="ic">' + SA().icon(a.id, { size: 48, style: 'xp' }) + '</div><div class="tx"><div class="nm"><a href="ossim://soft/app?id=' + a.id + '">' + esc(a.name) + '</a> <span style="font-weight:normal;color:#888">v' + esc(a.version) + '</span></div>' +
      '<div class="meta">分类: ' + esc(a.category) + ' | 大小: ' + esc(a.size) + ' | 开发者: ' + esc(a.developer) + ' | 评分: <span class="st">' + stars(a.rating) + '</span> ' + a.rating + '</div><div class="ds">' + esc(a.desc) + '</div></div>' +
      '<div>' + (inst ? '<div class="ok">✔ 已安装</div><br>' : '') + '<a class="dl" href="ossim://download?id=' + a.id + '">立即下载</a></div></div>';
  }
  function list(u, S) {
    const cat = decodeURIComponent((/[?&]cat=([^&]*)/.exec(u) || [])[1] || '');
    const apps = SA().list().filter(a => !cat || a.category === cat);
    return {
      url: u, title: (cat ? cat + ' - ' : '') + 'BiliBiliOS 软件下载站', css: CSS,
      html: head(cat) + '<div class="w main"><div class="l"><div class="box"><div class="bt">' + esc(cat || '全部软件') + '（' + apps.length + ' 款）</div>' + apps.map(a => row(S, a)).join('') + '</div></div>' + side(S) + '</div>' +
        '<div class="ft">本站所有软件均来自 BiliBiliOS 共享应用库，安装后可以真正运行。<br>© BiliBiliOS 软件下载站 · 离线镜像</div>'
    };
  }
  function detail(u, S) {
    const id = decodeURIComponent((/[?&]id=([^&]*)/.exec(u) || [])[1] || '');
    const a = SA().get(id);
    if (!a) return null;
    return {
      url: u, title: a.name + ' ' + a.version + ' 下载 - BiliBiliOS 软件下载站', css: CSS,
      html: head(a.category) + '<div class="w main"><div class="l"><div class="box"><div class="det"><div class="ic">' + SA().icon(a.id, { size: 96, style: 'xp' }) + '</div><div style="flex:1"><h2>' + esc(a.name) + '</h2>' +
        '<table><tr><td>软件版本:</td><td>' + esc(a.version) + '</td></tr><tr><td>软件大小:</td><td>' + esc(a.size) + '</td></tr><tr><td>软件类别:</td><td>' + esc(a.category) + '</td></tr><tr><td>开发者:</td><td>' + esc(a.developer) + '</td></tr><tr><td>用户评分:</td><td><span class="st">' + stars(a.rating) + '</span> ' + a.rating + '（' + a.ratings.toLocaleString('en-US') + ' 人）</td></tr><tr><td>运行环境:</td><td>Windows XP / 2000</td></tr></table>' +
        '<p style="line-height:1.8">' + esc(a.longDesc || a.desc) + '</p><a class="dl" href="ossim://download?id=' + a.id + '">立即下载</a>' + (SA().isInstalled('xp', a.id) ? ' <span class="ok">✔ 本机已安装</span>' : '') + '</div></div></div></div>' + side(S) + '</div>'
    };
  }
  NS.iePageHooks = NS.iePageHooks || [];
  NS.iePageHooks.push((u, S) => {
    if (!SA()) return null;
    if (/^ossim:\/\/soft\/app\?/.test(u)) return detail(u, S);
    if (/^ossim:\/\/soft\/?(\?|$)/.test(u)) return list(u, S);
    return null;
  });
})();
