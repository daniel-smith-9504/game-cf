/* 「本次更新」提示卡：老玩家第一次打开新版时弹一次，看过就不再弹（记在本机 TS.local.wn）。
   全新玩家（还没玩过、没收藏）不弹，直接记成已看过。开发日志不公开，这里只列玩家看得见的新功能。
   以后再出大更新：改 WN_ID 和 ITEMS 即可。 */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});
  const WN_ID = 'u1128';
  const ITEMS = [
    ['🎴', '抽卡机', '顶栏绿色「抽卡」：一次转出三个Toy。可以自定义抽卡机噢~'],
    ['🧭', '推荐由你养成', '推荐算法全部公开、可调：口味、风格、参数都能调整。还有五套小号可养成。养成你的推荐机器吧，由你掌握！'],
    ['📚', '库手感优化', '添加排序、筛选、置顶等功能。作品更新会标注出来。手机上可以切换列表和海报模式。'],
    ['🏆', '18个新成就', '抽卡、推荐、库藏着新成就，等你发现喽！'],
  ];
  const $ = (s) => document.querySelector(s);
  const ready = () => $('#login') && $('#login').hidden && (!$('#loading') || $('#loading').classList.contains('out')) && !document.body.classList.contains('playing') && document.visibilityState === 'visible';
  function isNewPlayer() { const s = TS.state; return !Object.keys(s.recent || {}).length && !Object.keys(s.fav || {}).length; }

  function show() {
    if (document.getElementById('wnbox')) return; // 已经开着一张就别再叠
    const box = document.createElement('div');
    box.id = 'wnbox';
    box.innerHTML = `<div class="wn-mask"></div><div class="wn-card" role="dialog" aria-label="本次更新">
      <div class="wn-h"><span class="logo-svg"></span><div><b>ToyToy 更新了</b><small>这次加了这些</small></div></div>
      <div class="wn-body">${ITEMS.map((x) => `<div class="wn-it"><i>${x[0]}</i><div><b>${x[1]}</b><p>${x[2]}</p></div></div>`).join('')}</div>
      <div class="wn-foot"><button class="btn-gray" data-wn="ok">知道了</button><button class="btn-green" data-wn="draw">去抽卡试试</button></div></div>`;
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add('in'));
    const close = (go) => {
      TS.local.wn = WN_ID; TS.saveLocal();
      box.classList.remove('in'); setTimeout(() => box.remove(), 220);
      if (go) location.hash = '#/draw';
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-wn]');
      if (b) close(b.dataset.wn === 'draw');
      else if (e.target.classList.contains('wn-mask')) close(false);
    });
  }

  // 等开机动画和登录页都过去、不在游玩中，再弹
  const t = setInterval(() => {
    if (!TS.state || !TS.local) return;
    if (TS.local.wn === WN_ID) { clearInterval(t); return; }
    if (!ready()) return; // 登录（和云存档合并）之后再判断是不是老玩家
    clearInterval(t);
    if (isNewPlayer()) { TS.local.wn = WN_ID; TS.saveLocal && TS.saveLocal(); return; }
    setTimeout(show, 600);
  }, 800);
  TS.whatsNew = { show };
})();
