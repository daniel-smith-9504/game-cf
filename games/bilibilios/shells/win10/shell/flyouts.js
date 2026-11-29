/* ===========================================================
   Win10 · 任务栏弹出框：日历（含日程）、音量、网络、电池、隐藏图标
   sys.flyouts.open(name, anchor) / toggle / close
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc, fmtDate } = OSSim.u;

  NS.mkFlyouts = function (sys) {
    const host = sys.overlay;
    let el = null, cur = null, timer = null;
    const rail = () => sys.taskbarEl.getBoundingClientRect();
    function close() { clearInterval(timer); if (el) { el.remove(); el = null; cur = null; } }
    function place(anchor, w) {
      const r = sys.ui.rectOf(anchor);
      el.style.bottom = sys.tbH() + 'px';
      el.style.left = Math.max(0, Math.min(sys.root.clientWidth - w, r.x + r.w / 2 - w / 2)) + 'px';
      if (r.x + r.w > sys.root.clientWidth - 20) el.style.left = 'auto', el.style.right = '0px';
    }
    const slider = (id, v, ic) => '<div class="fy-sl"><i>' + NS.g(ic, 18) + '</i><input type="range" min="0" max="100" value="' + v + '" data-s="' + id + '"><b>' + v + '</b></div>';

    function calendar(box) {
      let ym = sys.now(); ym = new Date(ym.getFullYear(), ym.getMonth(), 1);
      const ev = () => sys.store.get('events', {});
      box.innerHTML = '<div class="fy-cl"><div class="fy-time"></div><div class="fy-date"></div><div class="fy-cal"></div></div>';
      const tick = () => { const d = sys.now(); box.querySelector('.fy-time').textContent = fmtDate(d, 'H:mm:ss'); box.querySelector('.fy-date').textContent = fmtDate(d, 'YYYY年M月D日 dddd'); };
      tick(); timer = setInterval(tick, 1000);
      function grid() {
        const now = sys.now(), fd = sys.cfg().firstDay, y = ym.getFullYear(), m = ym.getMonth();
        const first = (new Date(y, m, 1).getDay() - fd + 7) % 7, start = new Date(y, m, 1 - first), names = ['日', '一', '二', '三', '四', '五', '六'];
        let s = '<div class="cal-h"><span>' + y + '年' + (m + 1) + '月</span><i data-n="-1">' + NS.g('chevup', 12) + '</i><i data-n="1" class="dn">' + NS.g('chevup', 12) + '</i></div><div class="cal-g">';
        for (let i = 0; i < 7; i++) s += '<b>' + names[(i + fd) % 7] + '</b>';
        for (let i = 0; i < 42; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
          s += '<span class="' + (d.getMonth() !== m ? 'o ' : '') + (d.toDateString() === now.toDateString() ? 'today ' : '') + (ev()[k] ? 'ev' : '') + '" data-k="' + k + '">' + d.getDate() + '</span>';
        }
        box.querySelector('.fy-cal').innerHTML = s + '</div><div class="cal-ev"><input placeholder="添加提醒..." class="cev"><div class="cev-l"></div></div>';
        showEv(sel);
      }
      let sel = (() => { const n = sys.now(); return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); })();
      function showEv(k) {
        sel = k; const l = ev()[k] || [], c = box.querySelector('.cev-l'); if (!c) return;
        box.querySelectorAll('.cal-g span').forEach(x => x.classList.toggle('sel', x.dataset.k === k));
        c.innerHTML = l.length ? l.map((t, i) => '<div class="cv"><span>' + esc(t) + '</span><i data-d="' + i + '">' + NS.g('close', 10) + '</i></div>').join('') : '<div class="cv none">' + k.replace(/-/g, '/') + ' 没有日程</div>';
      }
      box.addEventListener('click', e => {
        const n = e.target.closest('[data-n]'), d = e.target.closest('.cal-g span'), x = e.target.closest('[data-d]');
        if (n) { ym = new Date(ym.getFullYear(), ym.getMonth() + +n.dataset.n, 1); grid(); }
        else if (d) showEv(d.dataset.k);
        else if (x) { const o = ev(), l = o[sel]; l.splice(+x.dataset.d, 1); if (!l.length) delete o[sel]; sys.store.set('events', o); grid(); }
      });
      box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('cev') && e.target.value.trim()) { const o = ev(); (o[sel] = o[sel] || []).push(e.target.value.trim()); sys.store.set('events', o); grid(); } });
      grid();
    }
    function volume(box) {
      const c = sys.cfg();
      box.innerHTML = '<div class="fy-vol"><div class="fy-t">扬声器 (BiliBiliOS Audio)</div>' + slider('volume', c.muted ? 0 : c.volume, c.muted ? 'mute' : 'vol2') + '</div>';
      const inp = box.querySelector('input'), b = box.querySelector('b'), ic = box.querySelector('i');
      inp.oninput = () => { b.textContent = inp.value; sys.set({ volume: +inp.value, muted: +inp.value === 0 }, { live: true }); ic.innerHTML = NS.g(+inp.value === 0 ? 'mute' : 'vol2', 18); };
      ic.onclick = () => { const m = !sys.cfg().muted; sys.set({ muted: m }); inp.value = m ? 0 : sys.cfg().volume; b.textContent = inp.value; ic.innerHTML = NS.g(m ? 'mute' : 'vol2', 18); };
    }
    function network(box) {
      const nets = ['BiliBiliOS-5G', 'BiliBiliOS-Guest', 'ChinaNet-A1B2', 'Home-WiFi'];
      const render = () => {
        const c = sys.cfg();
        box.innerHTML = '<div class="fy-net"><div class="fy-t">网络</div>' + (c.airplane ? '<div class="fy-d">飞行模式已开启</div>' : !c.wifi ? '<div class="fy-d">WLAN 已关闭</div>' : nets.map(n => '<div class="nw' + (n === c.wifiNet ? ' on' : '') + '" data-n="' + n + '">' + NS.g('wifi', 18) + '<div><b>' + n + '</b>' + (n === c.wifiNet ? '<small>已连接，安全</small>' : '') + '</div>' + (n === c.wifiNet ? '<button>断开连接</button>' : '') + '</div>').join('')) +
          '<div class="fy-btns"><div class="qb' + (c.wifi && !c.airplane ? ' on' : '') + '" data-q="wifi">' + NS.g('wifi', 20) + '<span>WLAN</span></div><div class="qb' + (c.airplane ? ' on' : '') + '" data-q="air">' + NS.g('airplane', 20) + '<span>飞行模式</span></div><div class="qb' + (c.hotspot ? ' on' : '') + '" data-q="hot">' + NS.g('connect', 20) + '<span>移动热点</span></div></div><div class="fy-link" data-q="set">网络和 Internet 设置</div></div>';
      };
      box.addEventListener('click', e => {
        const q = e.target.closest('[data-q]'), n = e.target.closest('.nw'), c = sys.cfg();
        if (q) { const k = q.dataset.q; if (k === 'wifi') sys.set({ wifi: !c.wifi, airplane: false }); else if (k === 'air') sys.set({ airplane: !c.airplane }); else if (k === 'hot') sys.set({ hotspot: !c.hotspot }); else { close(); sys.launch('settings', { page: 'netstatus' }); return; } render(); }
        else if (n) { if (n.classList.contains('on')) sys.set({ wifi: false }); else sys.set({ wifiNet: n.dataset.n }); render(); }
      });
      render();
    }
    function battery(box) {
      const c = sys.cfg();
      box.innerHTML = '<div class="fy-bat"><div class="fy-t">87%  可用（已接通电源）</div><div class="fy-d">电源模式</div><input type="range" min="0" max="2" value="' + ['saver', 'balanced', 'perf'].indexOf(c.powerPlan === 'saver' || c.powerPlan === 'perf' ? c.powerPlan : 'balanced') + '"><div class="bat-l"><span>最佳电池使用时间</span><span>建议</span><span>最佳性能</span></div></div>';
      box.querySelector('input').oninput = e => sys.set({ powerPlan: ['saver', 'balanced', 'perf'][+e.target.value] }, { live: true });
    }
    function hidden(box) {
      const c = sys.cfg();
      box.innerHTML = '<div class="fy-hid"><div class="qb' + (c.bt ? ' on' : '') + '" data-q="bt" data-tip="蓝牙设备">' + NS.g('bluetooth', 18) + '</div><div class="qb' + (c.location ? ' on' : '') + '" data-q="loc" data-tip="位置服务">' + NS.g('location', 18) + '</div><div class="qb" data-q="sec" data-tip="Windows 安全中心">' + NS.g('shield', 18) + '</div></div><div class="fy-link" data-q="cust">自定义...</div>';
      box.addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (!q) return; const k = q.dataset.q; if (k === 'bt') sys.set({ bt: !sys.cfg().bt }); else if (k === 'loc') sys.set({ location: !sys.cfg().location }); else if (k === 'cust') { close(); sys.launch('settings', { page: 'taskbar' }); return; } else { close(); sys.launch('settings', { page: 'update' }); return; } hidden(box); });
    }
    const W = { calendar: 360, volume: 300, network: 320, battery: 300, hidden: 150 };
    function open(name, anchor) {
      close(); sys.ui.closeMenus(); if (sys.start.isOpen()) sys.start.close(); sys.action && sys.action.close();
      if (!W[name]) return;
      cur = name; el = h('<div class="w10-fly ' + name + (sys.shellDark() ? '' : ' light') + '" style="width:' + W[name] + 'px"></div>'); host.appendChild(el);
      ({ calendar, volume, network, battery, hidden })[name](el);
      place(anchor, W[name]);
    }
    sys.ctx.listen(document, 'pointerdown', e => { if (el && !e.target.closest('.w10-fly') && !e.target.closest('.tr-b')) close(); }, true);
    sys.ctx.listen(document, 'keydown', e => { if (e.key === 'Escape') close(); });
    return { open, close, toggle: (n, a) => cur === n ? close() : open(n, a) };
  };
})();
