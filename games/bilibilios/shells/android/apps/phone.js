/* ===========================================================
   Android · 电话（收藏 / 最近 / 通讯录 / 拨号盘 / 通话界面 / 模拟来电）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, pad, fmtDate } = OSSim.u;
  const LETTERS = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' };

  /* 通讯录列表（电话和通讯录共用） */
  NS.contactList = function (sys, ui, filter) {
    const D = NS.data;
    const cs = D.contacts(sys).filter(c => !filter || c.name.includes(filter) || c.phone.replace(/\s/g, '').includes(filter.replace(/\s/g, ''))).sort(D.cmpName);
    let last = '', html = '';
    cs.forEach(c => {
      const L = D.initial(c.name);
      html += '<div class="ct-row rp" data-c="' + c.id + '">' + '<span class="ct-l">' + (L !== last ? L : '') + '</span>' + ui.avatar(c.name) + '<span class="ct-n">' + esc(c.name) + '</span></div>';
      last = L;
    });
    return html || '<div class="st-hint">没有联系人</div>';
  };

  NS.defineApp({
    id: 'phone', name: '电话', py: 'dianhua', icon: 'phone', small: 'call.f',
    shortcuts: [{ label: '拨号键盘', icon: 'dialpad', args: { dial: '' } }, { label: '妈妈', icon: 'person', args: { call: '138 0000 1234', name: '妈妈' } }],
    render(view, api, args) {
      const { sys, ui, ic } = api;
      const D = NS.data;
      let tab = api.store.get('tab', 'recents');
      const TABS = [{ id: 'fav', label: '收藏', icon: 'star', iconF: 'star.f' }, { id: 'recents', label: '最近', icon: 'schedule', iconF: 'schedule.f' }, { id: 'contacts', label: '通讯录', icon: 'group', iconF: 'group.f' }];
      view.innerHTML = '<div class="m-page ph with-navbar"><div class="ph-top"><div class="m-search ph-sb rp">' + ic('search') + '<span class="ph">搜索联系人和地点</span><button class="m-icbtn rp" data-x="more">' + ic('more_vert') + '</button></div></div>' +
        '<div class="m-body scroll ph-body"></div><button class="m-fab rp ph-fab" title="拨号键盘">' + ic('dialpad') + '</button>' + ui.navbar(TABS, tab) + '</div>';
      const body = q('.ph-body', view);
      ui.bindNav(view, id => { tab = id; api.store.set('tab', id); draw(); });
      const offs = [sys.on('calls', () => draw()), sys.on('contacts', () => draw())];
      api.on('destroy', () => offs.forEach(f => f()));

      function nameOf(num) { const c = D.byPhone(sys, num); return c ? c.name : null; }
      function draw() {
        if (tab === 'fav') {
          const fs = D.contacts(sys).filter(c => c.fav);
          body.innerHTML = '<div class="ph-favs">' + fs.map(c => '<div class="pf rp" data-call="' + esc(c.phone) + '" data-name="' + esc(c.name) + '">' + ui.avatar(c.name, 72) + '<span>' + esc(c.name) + '</span></div>').join('') + '</div>' +
            '<div class="m-sub flat">常用联系人</div>' + D.contacts(sys).filter(c => !c.fav).slice(0, 4).map(c => ui.li({ title: c.name, sub: '手机', avatar: ui.avatar(c.name), trail: '<button class="m-icbtn rp" data-call="' + esc(c.phone) + '" data-name="' + esc(c.name) + '">' + ic('call') + '</button>' })).join('');
        } else if (tab === 'recents') {
          const l = D.calls(sys); let grp = '', html = '';
          const today = new Date().toDateString(), yd = new Date(Date.now() - 864e5).toDateString();
          l.forEach((c, i) => {
            const d = new Date(c.t), g = d.toDateString() === today ? '今天' : d.toDateString() === yd ? '昨天' : '更早';
            if (g !== grp) { html += '<div class="m-sub flat">' + g + '</div>'; grp = g; }
            const nm = nameOf(c.num);
            html += '<div class="m-li rp ph-rc' + (c.type === 'missed' ? ' miss' : '') + '" data-i="' + i + '"><div class="lead">' + (nm ? ui.avatar(nm) : '<div class="avatar" style="background:var(--android-secondary-container);color:var(--android-on-secondary-container)">' + ic('person') + '</div>') + '</div>' +
              '<div class="txt"><div class="hd">' + esc(nm || c.num) + '</div><div class="sp rc-sub">' + ic(c.type === 'in' ? 'call_received' : c.type === 'out' ? 'call_made' : 'call_missed', 's16') + '<span>' + (nm ? '手机 · ' : '') + ui.ago(c.t) + (c.dur ? ' · ' + Math.floor(c.dur / 60) + '分' + (c.dur % 60) + '秒' : '') + '</span></div></div>' +
              '<div class="tr"><button class="m-icbtn rp" data-call="' + esc(c.num) + '" data-name="' + esc(nm || '') + '">' + ic('call') + '</button></div></div>';
          });
          body.innerHTML = html || '<div class="st-empty">' + ic('schedule', 's48') + '<div>没有通话记录</div></div>';
        } else {
          body.innerHTML = '<div class="ct-new rp" data-x="newc">' + ic('person_add') + '<span>新建联系人</span></div>' + NS.contactList(sys, ui);
        }
      }
      body.addEventListener('click', e => {
        const c = e.target.closest('[data-call]'); if (c) { call(c.dataset.call, c.dataset.name || null); return; }
        const r = e.target.closest('.ph-rc'); if (r) { const cl = D.calls(sys)[+r.dataset.i]; api.menu({ x: 120, y: sys.pt(e).y }, [{ label: '回电', icon: 'call' }, { label: '发短信', icon: 'chat' }, { label: '复制号码', icon: 'content_copy' }]).then(it => { if (!it) return; if (it.label === '回电') call(cl.num, nameOf(cl.num)); else if (it.label === '发短信') sys.openApp('messages', { args: { to: cl.num, name: nameOf(cl.num) }, from: null }); else api.toast('已复制到剪贴板'); }); return; }
        const ct = e.target.closest('[data-c]'); if (ct) { sys.openApp('contacts', { args: { show: ct.dataset.c }, from: null }); return; }
        if (e.target.closest('[data-x="newc"]')) sys.openApp('contacts', { args: { create: 1 }, from: null });
      });
      q('[data-x="more"]', view).addEventListener('click', e => { e.stopPropagation(); api.menu(e.currentTarget, [{ label: '模拟来电' }, { label: '通话记录' }, { label: '设置' }]).then(it => { if (!it) return; if (it.label === '模拟来电') { api.toast('10 秒内会收到一个来电'); setTimeout(() => incoming('小林', '139 1234 5678'), 3000); } else if (it.label === '通话记录') { tab = 'recents'; qa('.m-nav-it', view).forEach(x => x.classList.toggle('on', x.dataset.nav === tab)); draw(); } else api.toast('设置'); }); });
      q('.ph-sb', view).addEventListener('click', e => { if (!e.target.closest('[data-x]')) searchMode(); });
      q('.ph-fab', view).addEventListener('click', () => dialpad(''));

      function searchMode() {
        const p = ui.page({ title: '', bar: false, cls: 'ph-search' });
        p.content.innerHTML = '<div class="st-sbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><input placeholder="搜索联系人" spellcheck="false"></div><div class="ph-sres"></div>';
        view.appendChild(p); p.classList.add('enter');
        const inp = q('input', p), res = q('.ph-sres', p);
        const un = api.onBack(close);
        function close() { un(); p.classList.add('leave'); setTimeout(() => p.remove(), 380); }
        const drawR = () => { res.innerHTML = NS.contactList(sys, ui, inp.value.trim()); };
        drawR(); inp.addEventListener('input', drawR); setTimeout(() => inp.focus(), 300);
        p.addEventListener('click', e => { if (e.target.closest('[data-x="back"]')) close(); const ct = e.target.closest('[data-c]'); if (ct) { const c = D.contacts(sys).find(x => x.id === ct.dataset.c); close(); call(c.phone, c.name); } });
      }

      /* ---------- 拨号盘 ---------- */
      let dp = null;
      function dialpad(num) {
        if (dp) return;
        dp = h('<div class="ph-dp"><div class="dp-num"><input class="tnum" readonly value="' + esc(num || '') + '"><button class="m-icbtn rp" data-k="del">' + ic('backspace') + '</button></div><div class="dp-match"></div>' +
          '<div class="dp-keys">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(k => '<button class="dpk rp" data-k="' + k + '"><b>' + k + '</b><small>' + (k === '1' ? '<span class="vm">' + ic('voicemail', 's16') + '</span>' : (LETTERS[k] || '')) + '</small></button>').join('') + '</div>' +
          '<div class="dp-bot"><span></span><button class="dp-call rp" data-k="call">' + ic('call.f') + '</button><button class="m-icbtn rp" data-k="hide">' + ic('keyboard_arrow_down') + '</button></div></div>');
        view.appendChild(dp);
        const inp = q('input', dp), match = q('.dp-match', dp);
        const un = api.onBack(hide);
        function hide() { if (!dp) return; un(); const el = dp; dp = null; el.classList.add('out'); setTimeout(() => el.remove(), 260); }
        function upd() {
          const v = inp.value; inp.style.fontSize = (v.length > 12 ? 28 : 36) + 'px';
          const c = v.length >= 3 ? D.contacts(sys).find(x => x.phone.replace(/\D/g, '').includes(v.replace(/\D/g, ''))) : null;
          match.innerHTML = c ? '<div class="dm rp" data-num="' + esc(c.phone) + '" data-name="' + esc(c.name) + '">' + ui.avatar(c.name, 32) + '<span>' + esc(c.name) + '</span><small>' + esc(c.phone) + '</small></div>' : (v ? '<div class="dm rp" data-x="addc">' + ic('person_add', 's20') + '<span>新建联系人</span></div>' : '');
        }
        upd();
        dp.addEventListener('click', e => {
          const m = e.target.closest('.dm'); if (m) { if (m.dataset.num) { inp.value = m.dataset.num; upd(); } else sys.openApp('contacts', { args: { create: 1, phone: inp.value }, from: null }); return; }
          const k = e.target.closest('[data-k]'); if (!k) return;
          const key = k.dataset.k;
          if (key === 'del') inp.value = inp.value.slice(0, -1);
          else if (key === 'hide') return hide();
          else if (key === 'call') { if (!inp.value) { const l = D.calls(sys).find(c => c.type === 'out'); if (l) inp.value = l.num; upd(); return; } const v = inp.value; hide(); call(v, nameOf(v)); return; }
          else if (inp.value.length < 20) inp.value += key;
          upd();
        });
        OSSim.u.longPress(q('[data-k="0"]', dp), 450, () => { inp.value = inp.value.replace(/0$/, '') + '+'; upd(); });
        OSSim.u.longPress(q('[data-k="del"]', dp), 450, () => { inp.value = ''; upd(); });
      }

      /* ---------- 通话界面 ---------- */
      function callUi(num, name, incomingCall) {
        const el = h('<div class="ph-call' + (incomingCall ? ' ring' : '') + '"><div class="pc-top"><div class="pc-st">' + (incomingCall ? '来电' : '正在拨号…') + '</div><div class="pc-n">' + esc(name || num) + '</div><div class="pc-num">' + esc(name ? '手机 ' + num : '中国') + '</div></div>' +
          '<div class="pc-av">' + (name ? ui.avatar(name, 128) : '<div class="avatar" style="width:128px;height:128px;background:var(--android-secondary-container);color:var(--android-on-secondary-container)">' + ic('person.f', 's48') + '</div>') + '</div>' +
          '<div class="pc-grid">' + [['mic_off', '静音', 'mute'], ['dialpad', '拨号键盘', 'kp'], ['volume_up', '扬声器', 'spk'], ['add', '添加通话', 'add'], ['videocam', '视频通话', 'vid'], ['pause', '保持', 'hold']].map(b => '<button class="pc-b rp" data-b="' + b[2] + '"><span>' + ic(b[0]) + '</span><small>' + b[1] + '</small></button>').join('') + '</div>' +
          '<div class="pc-bot">' + (incomingCall ? '<button class="pc-end rp" data-b="end">' + ic('call_end') + '</button><button class="pc-ans rp" data-b="ans">' + ic('call.f') + '</button>' : '<button class="pc-end rp" data-b="end">' + ic('call_end') + '</button>') + '</div></div>');
        view.appendChild(el);
        api.task.keepAwake = true;
        let t0 = 0, timer = null, connected = false;
        const st = q('.pc-st', el);
        function connect() {
          connected = true; t0 = Date.now(); el.classList.remove('ring'); el.classList.add('live');
          q('.pc-bot', el).innerHTML = '<button class="pc-end rp" data-b="end">' + ic('call_end') + '</button>';
          timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); st.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }, 500);
          sys.notify({ key: 'call', app: 'phone', title: name || num, text: '正在通话', ongoing: true, silent: true, onClick: () => sys.openApp('phone', { from: null }) });
        }
        if (!incomingCall) setTimeout(() => { if (el.isConnected) connect(); }, 2200);
        const un = api.onBack(() => { if (!connected && incomingCall) end(); else api.toast('通话仍在进行，点按红色按钮挂断'); });
        function end() {
          un(); clearInterval(timer); api.task.keepAwake = false; sys.unnotify('call');
          st.textContent = '通话结束'; el.classList.add('ended');
          D.addCall(sys, { num, type: incomingCall ? (connected ? 'in' : 'missed') : 'out', t: Date.now(), dur: connected ? Math.floor((Date.now() - t0) / 1000) : 0 });
          setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 700);
        }
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-b]'); if (!b) return;
          const k = b.dataset.b;
          if (k === 'end') end();
          else if (k === 'ans') connect();
          else if (k === 'kp') { dialpad(''); }
          else if (k === 'vid' || k === 'add') api.toast(k === 'vid' ? '对方不支持视频通话' : '添加通话（模拟）');
          else b.classList.toggle('on');
        });
      }
      function call(num, name) { callUi(num, name || nameOf(num), false); }
      function incoming(name, num) {
        if (sys.state !== 'app' || sys.cur() !== api.task) sys.openApp('phone', { from: null });
        setTimeout(() => callUi(num, name, true), 300);
      }

      draw();
      function handle(a) {
        if (!a) return;
        if (a.call) call(a.call, a.name);
        else if (a.dial != null) dialpad(a.dial);
      }
      handle(args);
      api.on('args', handle);
    }
  });
})();
