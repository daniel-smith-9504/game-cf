/* ===========================================================
   ChromeOS · calendar.js —— 日期胶囊气泡（通知中心 + 月历）与通知弹出卡片
   通知卡片可左右滑走清除；"全部清除"；勿扰快捷开关
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const FEST = { '1-1': '元旦', '2-14': '情人节', '3-8': '妇女节', '4-5': '清明节', '5-1': '劳动节', '5-4': '青年节', '6-1': '儿童节', '7-1': '建党节', '8-1': '建军节', '9-10': '教师节', '10-1': '国庆节', '11-11': '光棍节', '12-24': '平安夜', '12-25': '圣诞节', '12-31': '跨年夜' };

  NS.calendar = { init(S) {
    const el = h('<div class="cr-bubble cr-cal"></div>');
    S.layer.appendChild(el);
    let view = new Date(), sel = new Date();
    S.registerBubble('calendar', { el, open: () => { view = new Date(); sel = new Date(); render(); S.placeBubble(el, 'right'); el.classList.add('on'); }, close: () => el.classList.remove('on'), anchor: () => q('.sh-date', S.shelfEl) });

    const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? '刚刚' : s < 3600 ? Math.floor(s / 60) + ' 分钟前' : s < 86400 ? Math.floor(s / 3600) + ' 小时前' : OSSim.u.fmtDate(new Date(t), 'M月D日'); };
    function card(n, pop) {
      return '<div class="nt-card' + (pop ? ' pop' : '') + '" data-n="' + n.id + '"><div class="nt-h">' + (n.iconUrl ? '<img src="' + esc(n.iconUrl) + '">' : '<span class="nt-ic">' + ic(n.icon) + '</span>') +
        '<span class="nt-app">' + esc(n.app) + ' · ' + ago(n.time) + '</span><span class="sp"></span><button class="nt-x" title="关闭">' + ic('close') + '</button></div>' +
        '<div class="nt-b"><div class="nt-tx"><b>' + esc(n.title) + '</b>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') + '</div>' + (n.image ? '<img class="nt-img" src="' + esc(n.image) + '">' : '') + '</div>' +
        (n.actions && n.actions.length ? '<div class="nt-acts">' + n.actions.map((a, i) => '<button class="cr-btn text" data-act="' + i + '">' + esc(a.label) + '</button>').join('') + '</div>' : '') + '</div>';
    }
    function monthHtml() {
      const y = view.getFullYear(), m = view.getMonth(), first = new Date(y, m, 1), start = first.getDay(), days = new Date(y, m + 1, 0).getDate();
      const today = new Date(); let cells = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(y, m, 1 - start + i), cur = d.getMonth() === m;
        if (i >= 35 && start + days <= 35) break;
        const isT = d.toDateString() === today.toDateString(), isS = d.toDateString() === sel.toDateString();
        const f = FEST[(d.getMonth() + 1) + '-' + d.getDate()];
        cells += '<button class="cl-d' + (cur ? '' : ' out') + (isT ? ' today' : '') + (isS ? ' sel' : '') + (f ? ' fest' : '') + '" data-d="' + d.getTime() + '">' + d.getDate() + '</button>';
      }
      const f = FEST[(sel.getMonth() + 1) + '-' + sel.getDate()];
      return '<div class="cl-head"><b>' + y + '年' + (m + 1) + '月</b><span class="sp"></span><button class="cr-btn tonal sm" data-a="today">今天</button><button class="qs-ib" data-a="prev" title="上个月">' + ic('keyboard_arrow_up') + '</button><button class="qs-ib" data-a="next" title="下个月">' + ic('keyboard_arrow_down') + '</button></div>' +
        '<div class="cl-wk">' + '日一二三四五六'.split('').map(c => '<span>' + c + '</span>').join('') + '</div><div class="cl-grid">' + cells + '</div>' +
        '<div class="cl-ev"><div class="cl-evd">' + OSSim.u.fmtDate(sel, 'M月D日 dddd') + '</div>' + (f ? '<div class="cl-evi">' + ic('celebration') + esc(f) + '</div>' : '<div class="cl-evi none">没有活动</div>') + '</div>';
    }
    function render() {
      const ns = S.notifs;
      el.innerHTML = '<div class="nc"><div class="nc-h"><b>通知</b><span class="sp"></span>' +
        '<button class="qs-ib" data-a="dnd" title="' + (S.set.dnd ? '关闭勿扰模式' : '开启勿扰模式') + '">' + ic(S.set.dnd ? 'notifications_off' : 'notifications') + '</button>' +
        (ns.length ? '<button class="cr-btn text sm" data-a="clear">全部清除</button>' : '') + '</div>' +
        '<div class="nc-list">' + (ns.length ? ns.map(n => card(n)).join('') : '<div class="nc-empty">' + ic('notifications') + '<span>没有通知</span></div>') + '</div></div>' +
        '<div class="cl">' + monthHtml() + '</div>';
      bindSwipe(el);
    }
    S.on('notifs', () => { if (el.classList.contains('on')) render(); });
    S.on('set:dnd', () => { if (el.classList.contains('on')) render(); });
    el.addEventListener('click', e => {
      const d = e.target.closest('.cl-d'); if (d) { sel = new Date(+d.getAttribute('data-d')); if (sel.getMonth() !== view.getMonth()) view = new Date(sel); render(); return; }
      const b = e.target.closest('[data-a]');
      if (b) {
        const a = b.getAttribute('data-a');
        if (a === 'prev') view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
        else if (a === 'next') view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
        else if (a === 'today') { view = new Date(); sel = new Date(); }
        else if (a === 'dnd') S.setKey('dnd', !S.set.dnd);
        else if (a === 'clear') { qa('.nt-card', el).forEach((c, i) => setTimeout(() => c.classList.add('gone'), i * 40)); setTimeout(() => S.clearNotifs(), 260); return; }
        render(); return;
      }
      cardClick(e);
    });

    function cardClick(e) {
      const c = e.target.closest('.nt-card'); if (!c) return;
      const n = S.notifs.find(x => x.id === c.getAttribute('data-n'));
      if (e.target.closest('.nt-x')) { c.classList.add('gone'); setTimeout(() => S.dismiss(c.getAttribute('data-n')), 200); return; }
      if (!n) return;
      const act = e.target.closest('[data-act]');
      if (act) { n.actions[+act.getAttribute('data-act')].fn(); if (!n.persistent) S.dismiss(n.id); S.closeBubbles(); hidePop(c); return; }
      if (n.onClick) { n.onClick(); if (!n.persistent) S.dismiss(n.id); S.closeBubbles(); hidePop(c); }
    }
    /* 左右滑动清除 */
    function bindSwipe(host) {
      qa('.nt-card', host).forEach(c => {
        if (c._sw) return; c._sw = true;
        OSSim.u.drag(c, {
          threshold: 6, filter: e => !e.target.closest('button'), prevent: false,
          move: (e, p) => { c.style.transition = 'none'; c.style.transform = 'translateX(' + p.dx + 'px)'; c.style.opacity = String(Math.max(0.2, 1 - Math.abs(p.dx) / 300)); },
          end: (e, p) => {
            c.style.transition = '';
            if (Math.abs(p.dx) > 110) { c.style.transform = 'translateX(' + (p.dx > 0 ? 420 : -420) + 'px)'; c.style.opacity = '0'; setTimeout(() => { S.dismiss(c.getAttribute('data-n')); c.remove(); }, 200); }
            else { c.style.transform = ''; c.style.opacity = ''; }
          }
        });
      });
    }

    /* ---------- 弹出通知（右下角） ---------- */
    const pops = q('.cr-popups', S.root);
    function hidePop(c) { const p = c && c.closest('.cr-popups') ? c : null; if (p) { p.classList.add('gone'); setTimeout(() => p.remove(), 220); } }
    S.on('notif-pop', n => {
      if (S.bubbleOpen() === 'calendar' || S.locked) return;
      const c = h(card(n, true)); pops.prepend(c);
      while (pops.children.length > 3) pops.lastChild.remove();
      bindSwipe(pops);
      requestAnimationFrame(() => c.classList.add('in'));
      let t = setTimeout(() => hidePop(c), n.persistent ? 9000 : 6500);
      c.addEventListener('pointerenter', () => clearTimeout(t));
      c.addEventListener('pointerleave', () => { t = setTimeout(() => hidePop(c), 3000); });
    });
    pops.addEventListener('click', e => {
      const c = e.target.closest('.nt-card'); if (!c) return;
      if (e.target.closest('.nt-x')) { hidePop(c); return; }   // 弹窗上的 × 只收起，通知仍留在通知中心
      cardClick(e); if (!e.target.closest('[data-act]')) hidePop(c);
    });
    S.on('bubble', b => { if (b === 'calendar') pops.innerHTML = ''; });
    S.on('session', () => { pops.innerHTML = ''; });
  } };
})();
