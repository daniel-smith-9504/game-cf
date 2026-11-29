/* ===========================================================
   iOS · 钱包（iOS 18）
   ① 卡片数据与卡面（全部自绘：防伪底纹、芯片、闪付标、城市剪影、登机牌、二维码、条形码）
   ② 应用：卡片堆叠（只露顶部）→ 点卡上移展开、其余收到底部成摞、下方显示交易；下拉散开 / 下拉收回
   卡片与银行均为虚构，不使用任何真实品牌
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const WL = NS.walletParts = NS.walletParts || {};
  const esc = U.esc;

  /* ---------- 交易记录 ---------- */
  const T = (n, sub, amt, ic, c, when) => ({ n, sub, amt, ic, c, when });
  WL.CARDS = [
    { id: 'cash', kind: 'cash', name: '现金卡', bal: 268.5,
      tx: [T('陈一鸣', '已收到', 120, 'person-fill', '#34c759', '今天'), T('苏小禾', '已发送 · 奶茶', -36, 'person-fill', '#ff9500', '昨天'), T('妈妈', '已收到 · 生活费', 500, 'person-fill', '#34c759', '星期一'), T('转到银行卡', 'BiliBiliOS 银行 •••• 4821', -300, 'arrow-up-right', '#8e8e93', '11月14日')] },
    { id: 'debit', kind: 'debit', name: 'BiliBiliOS 银行', type: '借记卡', last4: '4821',
      tx: [T('街角便利店', '徐汇区 · 非接触式', -23.5, 'cart', '#ff9500', '今天 08:12'), T('山茶咖啡', '静安区 · 非接触式', -32, 'cup', '#a2845e', '今天 07:46'), T('鲜果超市', '长宁区', -186.4, 'cart', '#34c759', '昨天'),
      T('城市交通卡充值', '钱包', -50, 'tram', '#30b0c7', '星期二'), T('工资', '转入', 8600, 'arrow-down-left', '#5856d6', '11月10日'), T('电影院', '购票 2 张', -96, 'film', '#ff2d55', '11月8日')] },
    { id: 'credit', kind: 'credit', name: '云杉银行', type: '白金信用卡', last4: '0917',
      tx: [T('书店', '图书 3 本', -158, 'book', '#af52de', '昨天'), T('云海航空', '机票', -1280, 'airplane', '#007aff', '11月12日'), T('火锅店', '4 人用餐', -426, 'fork', '#ff3b30', '11月9日'), T('还款', '谢谢', 3200, 'checkmark', '#34c759', '11月5日')] },
    { id: 'metro', kind: 'transit', name: '城市交通卡', bal: 36.8, no: '3104 2026 1119 0086',
      tx: [T('地铁 2 号线', '人民广场 → 静安寺', -3, 'tram', '#30b0c7', '今天 08:31'), T('公交 71 路', '延安东路外滩', -2, 'bus', '#34c759', '昨天'), T('地铁 9 号线', '徐家汇 → 陆家嘴', -5, 'tram', '#30b0c7', '昨天'), T('充值', 'BiliBiliOS 银行 •••• 4821', 50, 'plus', '#007aff', '星期二')] },
    { id: 'board', kind: 'board', name: '云海航空', pass: true },
    { id: 'coffee', kind: 'member', name: '山茶咖啡', pass: true }
  ];
  /* 额外的小图标 */
  NS.sfDefine('cup', 's:M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16|s:M8 3.5c-.6 1 .6 1.6 0 2.6M11 3.5c-.6 1 .6 1.6 0 2.6');
  NS.sfDefine('tram', 'r:6,3,12,14,3|s:M6 10h12|C:9,13.5,1.1|C:15,13.5,1.1|s:M8 21l2-4M16 21l-2-4');
  NS.sfDefine('bus', 'r:5,3,14,15,3|s:M5 10h14|C:8.5,14,1.1|C:15.5,14,1.1|s:M7.5 18v2.5M16.5 18v2.5');
  NS.sfDefine('film', 'r:3.5,5,17,14,2.5|s:M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4');
  NS.sfDefine('fork', 's:M7 3v6a2 2 0 0 0 4 0V3M9 11v10M16 3c-2 1-3 4-3 7h3v11');
  NS.sfDefine('arrow-down-left', 's:M17 7 7 17M15.5 17H7V8.5');
  NS.sfDefine('wl-contactless', 's:M7 8.5a5.5 5.5 0 0 1 0 7M10.5 6.5a9 9 0 0 1 0 11M14 4.5a12.5 12.5 0 0 1 0 15');

  /* ---------- 卡面零件 ---------- */
  function guilloche(color, n, amp) {
    let s = '<svg class="wl-tex" viewBox="0 0 360 228" preserveAspectRatio="none">';
    for (let k = 0; k < n; k++) {
      let d = 'M0 ' + (20 + k * 9);
      for (let x = 0; x <= 360; x += 12) d += ' L' + x + ' ' + (20 + k * 9 + Math.sin(x / 34 + k * 0.45) * amp + Math.sin(x / 11 + k) * 2).toFixed(1);
      s += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width=".7"/>';
    }
    return s + '</svg>';
  }
  const chip = '<span class="wl-chip"><i></i><i></i><i></i><i></i></span>';
  const ctless = NS.sf('wl-contactless', { size: 22, weight: 2, color: 'rgba(255,255,255,.85)' });
  const netMark = '<span class="wl-net"><i></i><i></i><i></i><b>OSPAY</b></span>';
  function qr(seed, n) {
    const r = U.rng(NS.hash(seed)); n = n || 25;
    let s = '<svg class="wl-qr" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><rect width="' + n + '" height="' + n + '" fill="#fff"/>';
    const finder = (x, y) => '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#000"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#000"/>';
    const inF = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inF(x, y) && r() > 0.52) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#000"/>';
    return s + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }
  function barcode(seed) {
    const r = U.rng(NS.hash(seed)); let x = 0, s = '';
    while (x < 196) { const w = 1 + Math.floor(r() * 3); if (r() > 0.42) s += '<rect x="' + x + '" y="0" width="' + w + '" height="50" fill="#111"/>'; x += w + (r() > 0.5 ? 1 : 2); }
    return '<svg class="wl-bar" viewBox="0 0 200 50" preserveAspectRatio="none">' + s + '</svg>';
  }
  const skyline = (function () {
    const r = U.rng(42); let s = '<svg class="wl-sky" viewBox="0 0 360 90" preserveAspectRatio="none"><path fill="rgba(255,255,255,.18)" d="M0 90';
    let x = 0; while (x < 360) { const w = 10 + r() * 24, h = 20 + r() * 52; s += ' L' + x.toFixed(0) + ' ' + (90 - h).toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + (90 - h).toFixed(0); x += w; }
    s += ' L360 90Z"/><path d="M200 90 L214 18 L228 90Z" fill="rgba(255,255,255,.22)"/><circle cx="214" cy="40" r="7" fill="rgba(255,255,255,.3)"/><path d="M0 76 Q90 62 180 74 T360 70" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/></svg>';
    return s;
  })();
  const fmt = v => (v < 0 ? '-' : '') + '¥' + Math.abs(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  WL.fmt = fmt;

  /* ---------- 卡面 ---------- */
  WL.face = function (cd, user) {
    switch (cd.kind) {
      case 'cash':
        return '<div class="wl-face wl-cash"><div class="wl-sheen"></div><div class="wl-top"><span class="wl-cash-logo">' + NS.sf('creditcard', { size: 18, color: '#fff' }) + '现金</span><span class="wl-dim">余额</span></div>' +
          '<div class="wl-cash-bal">' + fmt(cd.bal) + '</div><div class="wl-cash-name">' + esc(user) + '</div></div>';
      case 'debit':
        return '<div class="wl-face wl-debit">' + guilloche('rgba(255,255,255,.07)', 22, 10) + '<div class="wl-top"><span class="wl-bank"><i class="wl-bank-mark"></i>BiliBiliOS 银行</span><span class="wl-dim">' + cd.type + '</span></div>' +
          '<div class="wl-mid">' + chip + ctless + '</div><div class="wl-bot"><span class="wl-num">•••• ' + cd.last4 + '</span>' + netMark + '</div></div>';
      case 'credit':
        return '<div class="wl-face wl-credit">' + guilloche('rgba(255,236,170,.08)', 18, 14) + '<div class="wl-top"><span class="wl-bank"><i class="wl-bank-mark wl-leaf"></i>云杉银行</span><span class="wl-gold">PLATINUM</span></div>' +
          '<div class="wl-mid">' + chip + ctless + '</div><div class="wl-bot"><span class="wl-num">•••• ' + cd.last4 + '</span>' + netMark + '</div></div>';
      case 'transit':
        return '<div class="wl-face wl-transit">' + skyline + '<div class="wl-top"><span class="wl-bank">' + NS.sf('tram', { size: 18, color: '#fff' }) + esc(cd.name || '城市交通卡') + '</span><span class="wl-tbal"><small>余额</small>' + fmt(cd.bal) + '</span></div>' +
          '<div class="wl-bot wl-tno"><span>' + cd.no + '</span><span class="wl-express">快捷交通卡</span></div></div>';
      case 'board':
        return '<div class="wl-face wl-pass wl-board"><div class="wl-top"><span class="wl-bank"><i class="wl-air"></i>云海航空</span><span class="wl-pf"><small>登机口</small>B12</span></div>' +
          '<div class="wl-route"><div><small>北京首都</small><b>PEK</b></div>' + NS.sf('airplane', { size: 26, color: '#fff' }) + '<div class="r"><small>上海虹桥</small><b>SHA</b></div></div>' +
          '<div class="wl-fields"><div><small>旅客</small><b>' + esc(user) + '</b></div><div><small>航班</small><b>YH 1234</b></div><div><small>座位</small><b>32A</b></div></div>' +
          '<div class="wl-fields"><div><small>日期</small><b>11月21日</b></div><div><small>登机</small><b>08:20</b></div><div><small>舱位</small><b>经济舱</b></div></div>' +
          '<div class="wl-code">' + qr('YH1234' + user) + '<span>电子登机牌 · 请在登机口出示</span></div></div>';
      case 'member':
        return '<div class="wl-face wl-pass wl-member"><div class="wl-beans"></div><div class="wl-top"><span class="wl-bank"><i class="wl-cup">' + NS.sf('cup', { size: 16, color: '#78350f', weight: 2.2 }) + '</i>山茶咖啡</span><span class="wl-pf"><small>积分</small>1,280</span></div>' +
          '<div class="wl-mtitle">金卡会员</div><div class="wl-fields"><div><small>会员</small><b>' + esc(user) + '</b></div><div><small>有效期至</small><b>2027/11</b></div><div><small>下一杯</small><b>第 9 杯免费</b></div></div>' +
          '<div class="wl-code wl-code-bar">' + barcode('coffee' + user) + '<span>8 6 2 0 1 1 1 9 0 4 2 7</span></div></div>';
    }
    return '';
  };

  /* ---------- 卡片详情（卡片下方） ---------- */
  WL.detail = function (cd) {
    const txRows = list => '<div class="wl-tx">' + list.map(t => '<div class="wl-tx-r"><span class="wl-tx-ic" style="background:' + t.c + '">' + NS.sf(t.ic, { size: 17, color: '#fff', weight: 2 }) + '</span>' +
      '<div class="wl-tx-m"><div class="wl-tx-t"><b>' + esc(t.n) + '</b><span>' + esc(t.sub) + '</span><em>' + esc(t.when) + '</em></div><div class="wl-tx-a' + (t.amt > 0 ? ' plus' : '') + '">' + (t.amt > 0 ? '+' : '') + fmt(t.amt) + '</div>' + NS.sf('chevron-right', { size: 13, weight: 2.8 }) + '</div></div>').join('') + '</div>';
    if (cd.kind === 'cash') return '<div class="wl-acts"><button data-wa="send">' + NS.sf('arrow-up-right', { size: 20, weight: 2.2 }) + '发送</button><button data-wa="request">' + NS.sf('arrow-down-left', { size: 20, weight: 2.2 }) + '请求</button><button data-wa="topup">' + NS.sf('plus', { size: 20, weight: 2.2 }) + '充值</button></div>' +
      '<div class="wl-h">最新交易</div>' + txRows(cd.tx);
    if (cd.kind === 'transit') return '<div class="wl-acts"><button data-wa="topup">' + NS.sf('plus', { size: 20, weight: 2.2 }) + '充值</button><button data-wa="express">' + NS.sf('wl-contactless', { size: 20, weight: 2.2 }) + '快捷交通卡</button></div>' +
      '<div class="wl-h">行程</div>' + txRows(cd.tx);
    if (cd.kind === 'board') return '<div class="wl-note">' + NS.sf('clock', { size: 18 }) + '<span>登机口将于 07:50 开放，请提前到达。<br>航班状态：<b>准点</b></span></div>';
    if (cd.kind === 'member') return '<div class="wl-note">' + NS.sf('star-fill', { size: 18 }) + '<span>再消费 1 杯即可升级为黑金会员。<br>本月已为你节省 <b>¥42.00</b></span></div>';
    return '<div class="wl-h">最新交易</div>' + txRows(cd.tx) + '<div class="wl-card-info"><div><span>卡号</span><b>•••• ' + cd.last4 + '</b></div><div><span>卡片类型</span><b>' + esc(cd.type) + '</b></div><div><span>发卡行</span><b>' + esc(cd.name) + '（虚构）</b></div></div>';
  };
})();

/* ===================== ② 应用：堆叠 ⇄ 展开 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const WL = NS.walletParts;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.defineApp({
    id: 'wallet', name: '钱包', icon: 'wallet', category: 'util', bg: 'var(--ios-bg)',
    shortcuts: [{ title: '城市交通卡', icon: 'tram', action: 'metro' }, { title: '现金卡', icon: 'creditcard', action: 'cash' }, { title: '登机牌', icon: 'airplane', action: 'board' }],
    render(view, api) {
      const user = api.sys.settings.userName;
      // 卡片（余额、交易、增删）存在应用存储里，重开钱包还在
      const cards = JSON.parse(JSON.stringify(api.store.get('cards', null) || WL.CARDS));
      const save = () => api.store.set('cards', cards);
      const T2 = (n, sub, amt, ic, c) => ({ n, sub, amt, ic, c, when: '刚刚' });
      const root = U.h('<div class="wl"><div class="wl-sc ios-scroll" data-norubber><div class="wl-in"><div class="wl-head"><b>钱包</b><div class="wl-hb">' +
        '<button class="wl-cb" data-h="add">' + NS.sf('plus', { size: 17, weight: 2.4 }) + '</button><button class="wl-cb" data-h="more">' + NS.sf('ellipsis', { size: 17 }) + '</button></div></div></div></div>' +
        '<div class="wl-dbar"><button class="wl-cb" data-h="cmore">' + NS.sf('ellipsis', { size: 17 }) + '</button><button class="ios-btn wl-done" data-h="done">完成</button></div>' +
        '<div class="wl-det ios-scroll"><div class="wl-det-in"></div></div></div>');
      view.appendChild(root);
      const sc = U.q('.wl-sc', root), inner = U.q('.wl-in', root), det = U.q('.wl-det', root), detIn = U.q('.wl-det-in', root), dbar = U.q('.wl-dbar', root);
      let els = [];
      function buildEls() {
        els.forEach(e => e.remove());
        els = cards.map((cd, i) => { const e = U.h('<div class="wl-card wl-k-' + cd.kind + '" data-i="' + i + '">' + WL.face(cd, user) + '</div>'); inner.appendChild(e); return e; });
      }
      buildEls();
      const repaintSel = () => { if (sel < 0) return; els[sel].innerHTML = WL.face(cards[sel], user); detIn.innerHTML = WL.detail(cards[sel]); };
      let sel = -1, p = 0, anim = null, spread = 0, M = {};
      if (NS.safariParts && NS.safariParts.wrapSheets) NS.safariParts.wrapSheets(api, () => api.setStatusBar(null));

      function metrics() {
        const s = api.screen, W = s.w, cw = W - 32, ch = Math.round(cw / 1.586);
        const hOf = cd => cd.kind === 'board' ? Math.round(ch * 1.92) : cd.kind === 'member' ? Math.round(ch * 1.72) : ch;
        const y0 = s.sat + 60, peek = s.h < 760 ? 56 : 62;
        M = { W, cw, ch, hOf, y0, peek, sat: s.sat, sab: s.sab, H: s.h };
        els.forEach((e, i) => { e.style.width = cw + 'px'; e.style.height = hOf(cards[i]) + 'px'; });
        inner.style.height = (y0 + (cards.length - 1) * peek + hOf(cards[cards.length - 1]) + s.sab + 40) + 'px';
      }
      const stackY = i => M.y0 + i * M.peek + spread * (0.3 + i * 0.22);
      function detY(i) {
        if (i === sel) return { y: M.sat + 50 + sc.scrollTop, s: 1 };
        const others = cards.map((c, k) => k).filter(k => k !== sel), k = others.indexOf(i), m = others.length;
        return { y: M.H - M.sab - 58 + k * 8 + sc.scrollTop, s: 0.94 - (m - 1 - k) * 0.012 };
      }
      function layout() {
        els.forEach((e, i) => {
          let y = stackY(i), s = 1;
          if (sel >= 0) { const d = detY(i); y = lerp(stackY(i), d.y, p); s = lerp(1, d.s, p); }
          e.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
          e.style.zIndex = i === sel ? 50 : i + 1;
        });
        root.style.setProperty('--wl-p', p.toFixed(3));
        root.classList.toggle('wl-detail', sel >= 0 && p > 0.5);
        if (sel >= 0) { const h = M.hOf(cards[sel]); det.style.top = Math.min(M.sat + 50 + h + 14, M.H - 200) + 'px'; det.style.bottom = (M.sab + 74) + 'px'; }
      }
      function go(to, v0, done) {
        if (anim) anim.stop();
        anim = NS.spring({ from: p, to, velocity: v0 || 0, response: to ? 0.5 : 0.45, damping: to ? 0.8 : 0.86, onUpdate: x => { p = x; layout(); }, onDone: () => { anim = null; done && done(); } });
      }
      function select(i) {
        if (anim && sel >= 0 && sel !== i) return;
        sel = i;
        detIn.innerHTML = WL.detail(cards[i]);
        det.scrollTop = 0;
        sc.classList.add('wl-lock');
        NS.haptic(6);
        go(1);
      }
      function deselect(v0) {
        if (sel < 0) return;
        go(0, v0, () => { sel = -1; sc.classList.remove('wl-lock'); layout(); });
      }

      /* ---------- 点击 ---------- */
      U.on(root, 'click', '.wl-card', (e, n) => {
        const i = +n.getAttribute('data-i');
        if (sel < 0) select(i); else deselect();
      });
      U.on(root, 'click', '[data-h]', (e, b) => {
        const h = b.getAttribute('data-h');
        if (h === 'done') deselect();
        else if (h === 'add') addSheet();
        else if (h === 'more') api.sheet({ menu: true, anchor: b, items: [{ text: '订单', icon: 'doc-text', onTap: () => emptySheet('订单', 'doc-text', '没有订单', '用钱包付款的网上订单会显示在这里。') }, { text: '已过期的卡片', icon: 'clock', onTap: () => emptySheet('已过期的卡片', 'clock', '没有已过期的卡片', '过期的票证和卡片会移到这里。') }, { text: '钱包设置', icon: 'gear-outline', sep: true, onTap: () => api.open('settings') }] });
        else if (h === 'cmore') {
          const cd = cards[sel];
          api.sheet({ menu: true, anchor: b, items: [{ text: cd.pass ? '票证详情' : '卡片详情', icon: 'info-circle', onTap: () => infoSheet(cd) }, { text: '交易通知', icon: 'bell', checked: cd.notif !== false, onTap: () => { cd.notif = cd.notif === false; save(); api.toast(cd.notif ? '已打开交易通知' : '已关闭交易通知'); } },
            { text: cd.pass ? '移除票证' : '移除此卡', icon: 'trash', style: 'destructive', sep: true, onTap: () => api.alert({ title: '移除"' + cd.name + '"？', message: '移除后，可以在"添加到钱包 › 之前添加过的卡片"里重新添加。', buttons: [{ text: '取消', style: 'cancel' }, { text: '移除', style: 'destructive', onTap: () => removeCard(sel) }] }) }] });
        }
      });
      U.on(det, 'click', '[data-wa]', (e, b) => {
        const a = b.getAttribute('data-wa'), cd = cards[sel];
        if (a === 'topup') api.alert({ title: '为"' + cd.name + '"充值', message: '从 BiliBiliOS 银行 •••• 4821 扣款', input: { placeholder: '金额', type: 'number', value: '50' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '充值', onTap: v => {
          const n = Math.max(0, Math.min(5000, parseFloat(v) || 0)); if (!n) return;
          cd.bal = Math.round(((cd.bal || 0) + n) * 100) / 100;
          cd.tx.unshift({ n: '充值', sub: 'BiliBiliOS 银行 •••• 4821', amt: n, ic: 'plus', c: '#007aff', when: '刚刚' });
          save(); repaintSel(); api.toast('已充值 ' + WL.fmt(n), { icon: 'checkmark' });
        } }] });
        else if (a === 'express') { cd.express = !cd.express; save(); api.toast(cd.express ? '已设为快捷交通卡，无需解锁即可刷卡' : '已取消快捷交通卡'); }
        else if (a === 'send' || a === 'request') {
          const send = a === 'send';
          NS.ContactsUI.pick(api, send ? '发送给' : '向谁请求', ct => api.alert({ title: (send ? '发送给' : '向') + ct.name + (send ? '' : '请求'), message: send ? '现金卡余额 ' + WL.fmt(cd.bal) : '对方确认后款项会存入现金卡', input: { placeholder: '金额', type: 'number', value: '20' }, buttons: [{ text: '取消', style: 'cancel' }, { text: send ? '发送' : '请求', onTap: v => {
            const n = Math.round(Math.max(0, Math.min(5000, parseFloat(v) || 0)) * 100) / 100; if (!n) return;
            if (send && n > cd.bal) { api.alert({ title: '余额不足', message: '现金卡余额为 ' + WL.fmt(cd.bal) + '，请先充值。' }); return; }
            if (send) { cd.bal = Math.round((cd.bal - n) * 100) / 100; cd.tx.unshift(T2(ct.name, '已发送', -n, 'person-fill', '#ff9500')); }
            else cd.tx.unshift(T2(ct.name, '已请求 · 等待付款', n, 'person-fill', '#8e8e93'));
            save(); repaintSel(); api.toast(send ? '已发送 ' + WL.fmt(n) : '已向' + ct.name + '请求 ' + WL.fmt(n), { icon: 'checkmark' });
          } }] }));
        }
      });
      U.on(det, 'click', '.wl-tx-r', (e, r) => api.toast(U.q('b', r).textContent + ' · ' + U.q('.wl-tx-a', r).textContent));
      function emptySheet(title, icon, t, sub) { api.ui.sheet({ title, right: [{ text: '完成', bold: true }], render(el) { el.innerHTML = api.ui.empty(icon, t, sub); } }); }
      function infoSheet(cd) {
        api.ui.sheet({ title: cd.name, cls: 'grouped', right: [{ text: '完成', bold: true }], render(el) {
          const rows = [{ title: '名称', value: cd.name }];
          if (cd.type) rows.push({ title: '类型', value: cd.type });
          if (cd.last4) rows.push({ title: '卡号', value: '•••• ' + cd.last4 });
          if (cd.no) rows.push({ title: '卡号', value: cd.no });
          if (cd.bal != null) rows.push({ title: '余额', value: WL.fmt(cd.bal) });
          if (cd.kind === 'transit') rows.push({ title: '快捷交通卡', toggle: { on: !!cd.express, onChange: v => { cd.express = v; save(); } } });
          if (!cd.pass) rows.push({ title: '交易通知', toggle: { on: cd.notif !== false, onChange: v => { cd.notif = v; save(); } } });
          api.ui.list(el, [{ rows }, { footer: '卡片与银行均为虚构，不会产生真实交易。' }]);
        } });
      }
      function removeCard(i) {
        const cd = cards[i]; if (!cd) return;
        const prev = api.store.get('removed', []); prev.unshift(cd); api.store.set('removed', prev.slice(0, 10));
        go(0, 0, () => { sel = -1; sc.classList.remove('wl-lock'); cards.splice(i, 1); save(); buildEls(); metrics(); layout(); api.toast('已移除"' + cd.name + '"'); });
      }
      function addCard(cd) { const k = cards.findIndex(x => x.pass); if (k >= 0 && !cd.pass) cards.splice(k, 0, cd); else cards.push(cd); save(); buildEls(); metrics(); layout(); api.toast('已添加"' + cd.name + '"', { icon: 'checkmark' }); }
      const rnd4 = () => String(1000 + Math.floor(Math.random() * 9000));
      function addKind(k) {
        if (k === 'bank') api.alert({ title: '添加借记卡或信用卡', message: '输入发卡银行的名称（卡片为虚构，不需要真实卡号）', input: { placeholder: '例如：星河银行' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '添加', onTap: v => {
          v = (v || '').trim(); if (!v) return; addCard({ id: 'c' + Date.now().toString(36), kind: 'debit', name: v.slice(0, 10), type: '借记卡', last4: rnd4(), tx: [] }); } }] });
        else if (k === 'transit') api.sheet({ title: '选择交通卡', items: ['北京交通卡', '广州交通卡', '深圳交通卡', '杭州交通卡'].map(n => ({ text: n, onTap: () => addCard({ id: 'c' + Date.now().toString(36), kind: 'transit', name: n, bal: 0, no: '3104 ' + rnd4() + ' ' + rnd4() + ' ' + rnd4(), tx: [] }) })) });
        else {
          const prev = api.store.get('removed', []);
          if (!prev.length) { emptySheet('之前添加过的卡片', 'clock', '没有可添加的卡片', '移除过的卡片会出现在这里，可以重新添加。'); return; }
          api.sheet({ title: '之前添加过的卡片', items: prev.map((cd, i) => ({ text: cd.name, onTap: () => { const l = api.store.get('removed', []); l.splice(i, 1); api.store.set('removed', l); addCard(cd); } })) });
        }
      }
      function addSheet() {
        api.ui.sheet({
          title: '添加到钱包', cls: 'grouped', right: [{ text: '取消' }],
          render(el, sh) {
            el.innerHTML = '<div class="wl-add-hero">' + NS.iconHTML('wallet', 64) + '<p>在钱包中添加卡片，安全、快捷地付款和出行。</p></div>';
            api.ui.list(el, [{ header: '可添加的卡片', rows: [['借记卡或信用卡', 'creditcard', '#007aff', 'bank'], ['交通卡', 'tram', '#30b0c7', 'transit'], ['之前添加过的卡片', 'clock', '#8e8e93', 'prev']].map(r => ({ title: r[0], icon: { sf: r[1], bg: r[2] }, chevron: true, onTap: () => { sh.close(); setTimeout(() => addKind(r[3]), 320); } })) },
              { footer: '所有卡片与银行均为虚构；界面复刻学习作品，与原厂无关。' }]);
          }
        });
      }

      /* ---------- 手势：堆叠时下拉散开；展开时下拉收回 ---------- */
      api.pan(root, {
        axis: 'y', dir: 'down',
        filter(e) { if (e.target.closest('.wl-det, .wl-dbar, .wl-head button')) return false; return sel < 0 ? sc.scrollTop <= 0 : !!e.target.closest('.wl-card[data-i="' + sel + '"]'); },
        start() { if (anim) anim.stop(); },
        move(q) {
          if (sel < 0) { spread = NS.rubberBand(q.dy, 0, 0, 260); spread = Math.max(0, spread); layout(); }
          else { p = U.clamp(1 - q.dy / 380, 0, 1); layout(); }
        },
        end(q) {
          if (sel < 0) { const s0 = spread; NS.spring({ from: s0, to: 0, response: 0.42, damping: 0.72, onUpdate: x => { spread = x; layout(); } }); }
          else if (q.dy > 90 || q.vy > 500) deselect(-q.vy / 380);
          else go(1);
        }
      });
      sc.addEventListener('scroll', () => root.classList.toggle('wl-scrolled', sc.scrollTop > 30), { passive: true });
      api.on('resize', () => { metrics(); layout(); });
      metrics(); layout();
      const pick = id => { const i = cards.findIndex(c => c.id === id); if (i < 0) return; if (sel >= 0) { sel = -1; p = 0; sc.classList.remove('wl-lock'); layout(); } setTimeout(() => select(i), 60); };
      return {
        onShow(params) { if (params && params.card) pick(params.card); },
        onAction(a) { pick(a); }
      };
    }
  });
})();
