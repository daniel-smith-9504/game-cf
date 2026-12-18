/* ===========================================================
   OSSim · Windows XP —— Internet Explorer 内置页面
   网络策略（shared/web/bilibili.js）：只能打开哔哩哔哩（真实网页）和本机文件；其它任何网址都显示"该页无法显示"
   NS.iePage(url) → { title, html, css } | null（只剩 about:blank）
   NS.ieErrorPage(url) → IE6 经典版式的错误页（带"打开哔哩哔哩"按钮）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const BH = 'https://www.bilibili.com/';

  NS.iePage = function (url) {
    return String(url || '').trim().toLowerCase() === 'about:blank' ? { url: 'about:blank', title: 'about:blank', html: '', css: '' } : null;
  };
  /* "该页无法显示" 错误页（IE6 经典版式） */
  NS.ieErrorPage = function (url) {
    return {
      title: '无法找到网页', url, err: true,
      css: 'body{margin:16px 20px;font:12px "宋体",SimSun,Tahoma,sans-serif;background:#fff;color:#000}table{border-collapse:collapse}h1{font:bold 15px "宋体",SimSun,sans-serif;color:#000;margin:0 0 14px}' +
        '.i{width:32px;height:32px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d6ecff,#3a8ee8 50%,#0b4aa8);color:#fff;font:italic bold 22px Georgia,serif;text-align:center;line-height:32px;margin-right:14px}hr{border:0;border-top:1px solid #c0c0c0;margin:12px 0}ul{margin:6px 0;padding-left:26px;line-height:1.8}li{list-style:disc}.s{color:#555;margin-top:20px}a{color:#00c}' +
        '.btn{display:inline-block;margin:10px 0 0 26px;padding:3px 16px;border:1px solid #003c74;border-radius:3px;background:linear-gradient(#fff,#ece9d8 85%,#d6d0c0);color:#000;text-decoration:none;font:12px Tahoma,"宋体",sans-serif;cursor:default}.btn:hover{box-shadow:inset 0 0 0 1px #f8b330}',
      html: '<table><tr><td valign="top"><div class="i">i</div></td><td><h1>该页无法显示</h1>您要查找的网页当前不可用。网站可能遇到支持问题，或者您需要调整浏览器设置。<hr>' +
        '<b>请尝试以下操作:</b><ul><li>单击 <a href="#refresh">刷新</a> 按钮，或以后再试。</li><li>如果您已经在地址栏中键入了该网页地址，请确认其拼写正确。</li><li>要检查连接设置，请单击<b>工具</b>菜单，然后单击 <b>Internet 选项</b>。在<b>连接</b>选项卡上，单击<b>设置</b>。</li>' +
        '<li>此计算机没有连接到 Internet，只能访问哔哩哔哩。</li><li>单击 <a href="#back">后退</a> 按钮尝试另一个链接。</li></ul>' +
        '<a class="btn" href="' + BH + '">打开哔哩哔哩</a>' +
        '<div class="s">无法找到服务器或 DNS 错误<br>Internet Explorer</div></td></tr></table>'
    };
  };
})();
