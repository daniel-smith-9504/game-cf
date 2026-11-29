/* ===========================================================
   macOS 应用 · 密码（Sequoia 新应用）
   打开先锁定：输入本机登录密码（未设置登录密码时任意非空密码）或点"使用触控 ID"解锁；闲置 5 分钟自动锁定
   侧栏：搜索 + 分类卡片（全部、通行密钥、验证码、无线局域网、安全、已删除，带数量）
   中栏列表 + 右侧详情：显示/隐藏、拷贝（navigator.clipboard，失败也提示）、编辑、新建（可生成强密码）、
   删除 → 已删除（可恢复/永久删除）、验证码每 30 秒刷新 + 倒计时环、安全建议（弱密码/重复密码，"更改密码"进编辑）
   数据存在 app store 的 data 里
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, uid } = OSSim.u;

  const SEED = [
    ['青柠超市', 'qingning.example', 'xiaoman.lin@icloud.example', 'Qn#7v2Lk9pW', '#2fb36b'], ['星河银行', 'xinghe-bank.example', 'linxiaoman', 'Xh8!rT3mZq', '#c8102e', 'pk', 'otp'],
    ['云笔记', 'yunbiji.example', 'xiaoman.lin@icloud.example', 'yunbiji2024', '#f5a623', '', 'otp'], ['栖木社区', 'qimu.example', 'xiaoman_lin', 'qimu2024', '#6b8e5a'],
    ['远行旅行', 'yuanxing.example', '138****5521', 'Yx-48pLm!sd', '#0a84ff', 'pk'], ['小鹿课堂', 'xiaolu.example', 'xiaoman.lin@icloud.example', 'qimu2024', '#af52de'],
    ['果然咖啡', 'guoran.example', '138****5521', 'Gr@6152kfe', '#8b5a3c'], ['漫步运动', 'manbu.example', 'xiaoman', '12345678', '#ff6b35'],
    ['拾光书店', 'shiguang.example', 'xiaoman.lin@icloud.example', 'Sg$93nVb2!', '#d4a017'], ['顺达快递', 'shunda.example', '138****5521', 'Sd7712#qa', '#e0a800'],
    ['鲸鱼音乐', 'jingyu-music.example', 'xiaoman.lin', 'Jy*5tq8Wn', '#0b6e99', '', 'otp'], ['优选外卖', 'youxuan.example', '138****5521', 'Yx!72hdP0', '#ff9500'],
    ['码云代码托管', 'mayun-code.example', 'xmlin-dev', 'Mz9#kQ2!vLp', '#c71d23', 'pk', 'otp'], ['晴天天气', 'qingtian.example', 'xiaoman.lin@icloud.example', 'sunny123', '#5ac8fa']
  ];
  const WIFI = [['BiliBiliOS-5G', 'sim2026wifi', 'WPA3 个人级'], ['林家客厅', 'linjia8888', 'WPA2/WPA3 个人级'], ['咖啡馆访客', 'coffee2024', 'WPA2 个人级'], ['公司访客网络', 'Guest@2026', 'WPA2 企业级']];
  const COLS = ['#0a84ff', '#30b94d', '#ff9500', '#af52de', '#ff2d55', '#5ac8fa', '#a2845e', '#5856d6'];
  const CATS = [['all', '全部', 'key', '#0a84ff'], ['pk', '通行密钥', 'passkey', '#30b94d'], ['otp', '验证码', 'otp', '#ffb000'], ['wifi', '无线局域网', 'wifi', '#32ade6'], ['sec', '安全', 'shield', '#ff3b30'], ['del', '已删除', 'trash', '#8e8e93']];
  const IDLE_MS = 5 * 60e3;

  /* ---------------- 图标 ---------------- */
  const L = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const F = d => '<path d="' + d + '" fill="currentColor"/>';
  const GL = {
    key: '<circle cx="8" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="2.2"/>' + L('M12.6 12h8.6M18 12v3.4M21 12v2.4', 2.2),
    passkey: '<circle cx="9" cy="7.4" r="3.8" fill="currentColor"/>' + F('M2.6 20.4a6.4 6.4 0 0 1 10.6-4.8V20.4Z') + '<circle cx="17.4" cy="11.6" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/>' + L('M17.4 14.2v6.4M17.4 18h2', 2),
    otp: '<rect x="5" y="10.4" width="14" height="10.4" rx="2.4" fill="currentColor"/>' + L('M8.2 10.6V7.6a3.8 3.8 0 0 1 7.6 0v3', 2.2),
    wifi: L('M2.8 9.4a13.2 13.2 0 0 1 18.4 0M5.8 12.6a8.8 8.8 0 0 1 12.4 0M8.8 15.8a4.4 4.4 0 0 1 6.4 0', 2.2) + '<circle cx="12" cy="19" r="1.6" fill="currentColor"/>',
    shield: F('M12 2.4 4.4 5.4v5.8c0 4.8 3.2 8.8 7.6 10.4 4.4-1.6 7.6-5.6 7.6-10.4V5.4Z') + '<path d="M12 7.4v5.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="15.8" r="1.3" fill="#fff"/>',
    trash: L('M4.4 6.6h15.2M9.6 6.6V4.6h4.8v2M6.4 6.6l.9 12.6a1.6 1.6 0 0 0 1.6 1.4h6.2a1.6 1.6 0 0 0 1.6-1.4l.9-12.6', 2),
    eye: L('M2.6 12s3.4-6.4 9.4-6.4 9.4 6.4 9.4 6.4-3.4 6.4-9.4 6.4S2.6 12 2.6 12Z', 1.7) + '<circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
    eyeoff: L('M2.6 12s3.4-6.4 9.4-6.4 9.4 6.4 9.4 6.4-3.4 6.4-9.4 6.4S2.6 12 2.6 12ZM4 4l16 16', 1.7),
    copy: '<rect x="8" y="8" width="12" height="12.4" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M16 5.6V5a1.6 1.6 0 0 0-1.6-1.6H5.6A1.6 1.6 0 0 0 4 5v8.8A1.6 1.6 0 0 0 5.6 15.4H6', 1.7),
    lock: '<rect x="5" y="10.4" width="14" height="10.4" rx="2.4" fill="currentColor"/>' + L('M8.2 10.6V7.6a3.8 3.8 0 0 1 7.6 0v3', 2),
    plus: L('M12 5v14M5 12h14', 2),
    warn: F('M12 3.2 22 20.4H2Z') + '<path d="M12 9.6v5" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.2" fill="#fff"/>',
    check: L('M5 12.4 9.8 17 19 7.4', 2.4),
    globe: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M3.4 9h17.2M3.4 15h17.2', 1.5),
    finger: L('M7.4 19.6c1.6-2.4 2-4.8 2-7.6a2.6 2.6 0 0 1 5.2 0c0 3.6-.8 6.6-2.4 9M4.6 15.6c.4-1.2.6-2.4.6-3.6a6.8 6.8 0 0 1 12-4.4M18.6 10.4c.3 2.8 0 5.8-1 8.6M6.8 4.4A9.2 9.2 0 0 1 20 7.2M12 12c0 3-.6 5.8-2 8.2M16.2 13.6c-.2 2.4-.8 4.6-1.8 6.6', 1.5)
  };
  const g = (n, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24">' + (GL[n] || '') + '</svg>';

  /* ---------------- 工具 ---------------- */
  const weak = p => p.length < 8 || /^\d+$/.test(p) || /^[a-z]+\d{3,4}$/i.test(p) || /^(.)\1+$/.test(p);
  function strong() {
    const Lw = 'abcdefghijkmnopqrstuvwxyz', D = '23456789'; const out = [];
    for (let k = 0; k < 3; k++) { let s = ''; for (let i = 0; i < 6; i++) s += Lw[Math.floor(Math.random() * Lw.length)]; out.push(s); }
    const a = Math.floor(Math.random() * 3), k = Math.floor(Math.random() * 6);
    out[a] = out[a].slice(0, k) + D[Math.floor(Math.random() * D.length)] + out[a].slice(k + 1);
    out[(a + 1) % 3] = out[(a + 1) % 3][0].toUpperCase() + out[(a + 1) % 3].slice(1);
    return out.join('-');
  }
  function hash(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  const otpCode = (seed, slot) => String(hash(seed + ':' + slot) % 1000000).padStart(6, '0');
  const siteIc = (a, s) => '<span class="pw-site" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * .46) + 'px;border-radius:' + Math.round(s * .24) + 'px;background:' + (a.col || '#8e8e93') + '">' + esc((a.n || '?')[0]) + '</span>';
  const fmtD = t => { const d = new Date(t); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
  function seedData() {
    const now = Date.now();
    return {
      v: 1,
      accs: SEED.map((s, i) => ({ id: 'p' + i, n: s[0], site: s[1], u: s[2], p: s[3], col: s[4], pk: s[5] === 'pk', otp: s[6] === 'otp' || s[5] === 'otp', note: '', t: now - (i + 3) * 864e5 * 7, del: 0 })),
      wifi: WIFI.map((w, i) => ({ id: 'w' + i, n: w[0], p: w[1], sec: w[2] }))
    };
  }
  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  NS.defineApp({
    id: 'passwords', name: '密码', icon: 'passwords', bundle: '密码.app', procName: 'Passwords', keywords: 'passwords 密码 钥匙串 keychain 通行密钥 验证码 wifi 无线局域网',
    titlebar: 'toolbar', sidebar: 250, w: 980, h: 640, minW: 760, minH: 440, single: true, cls: 'pw-win',
    about: { version: '1.0', build: '137.1' },
    menus(api, S) {
      const P = api.pw, has = !!(P && api.win), open = has && !P.locked;
      const a = open ? P.selAcc() : null;
      return [
        { title: '文件', items: [
          { label: '新建密码', key: '⌘N', disabled: !open, action: () => P.add() }, '-',
          { label: '锁定“密码”', key: '⌘L', disabled: !open, action: () => P.lock() }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S, ['-',
          { label: '拷贝用户名', key: '⇧⌘C', disabled: !a || !a.u, action: () => P.copy(a.u, '用户名') },
          { label: '拷贝密码', key: '⌥⌘C', disabled: !a, action: () => P.copy(a.p, '密码') }, '-',
          { label: '编辑', key: '⌘E', disabled: !a || !!a.del, action: () => P.edit(true) },
          { label: '删除…', key: '⌘⌫', disabled: !a, action: () => P.remove(a) }]),
        { title: '显示', items: CATS.map((c, i) => ({ label: c[1], key: '⌘' + (i + 1), checked: open && P.cat === c[0] && !P.q, disabled: !open, action: () => P.go(c[0]) })) }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, ui = NS.ui;
      let D = store.get('data', null); if (!D || D.v !== 1) D = seedData();
      const save = () => store.set('data', D);
      const P = api.pw = { locked: true, cat: 'all', sel: null, q: '', editing: false, reveal: false };
      let lastAct = Date.now();

      api.toolbar.innerHTML = '<span class="mx-tb-title pw-title"></span><span class="mx-spacer"></span><button class="mx-tbtn" data-a="new" title="新建密码">' + NS.sym('plus') + '</button><button class="mx-tbtn" data-a="lock" title="锁定“密码”">' + g('lock', 15) + '</button>';
      body.innerHTML = '<div class="mx-sidebar pw-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索" spellcheck="false"></div><div class="pw-cats"></div></div>' +
        '<div class="mx-main pw-main"><div class="pw-list"></div><div class="pw-detail"></div></div><div class="pw-lock"></div><div class="pw-toast"></div>';
      const cats = body.querySelector('.pw-cats'), list = body.querySelector('.pw-list'), det = body.querySelector('.pw-detail'), lockEl = body.querySelector('.pw-lock'), toastEl = body.querySelector('.pw-toast');
      const search = body.querySelector('.pw-sb input'), title = api.toolbar.querySelector('.pw-title');

      /* ---------- 数据 ---------- */
      const byName = (a, b) => a.n.localeCompare(b.n, 'zh');
      const live = () => D.accs.filter(a => !a.del).sort(byName);
      const reused = a => !a.del && D.accs.some(b => b !== a && !b.del && b.p === a.p);
      const issue = a => weak(a.p) ? '此密码容易被猜到' : reused(a) ? '此密码已在 ' + D.accs.filter(b => !b.del && b.p === a.p).length + ' 个网站上使用' : '';
      const issues = () => live().filter(a => issue(a));
      function items(cat, noSearch) {
        if (P.q && !noSearch) { const q = P.q.toLowerCase(); return live().filter(a => (a.n + ' ' + a.site + ' ' + a.u).toLowerCase().includes(q)).concat(D.wifi.filter(w => w.n.toLowerCase().includes(q))); }
        if (cat === 'all') return live();
        if (cat === 'pk') return live().filter(a => a.pk);
        if (cat === 'otp') return live().filter(a => a.otp);
        if (cat === 'wifi') return D.wifi.slice().sort(byName);
        if (cat === 'sec') return issues();
        return D.accs.filter(a => a.del).sort((a, b) => b.del - a.del);
      }
      const count = c => items(c, true).length;
      const isWifi = x => x && /^w/.test(x.id) && x.sec != null;
      P.selAcc = () => { const x = P.sel && (D.accs.find(a => a.id === P.sel) || D.wifi.find(w => w.id === P.sel)); return x && !isWifi(x) ? x : null; };
      const selItem = () => P.sel && (D.accs.find(a => a.id === P.sel) || D.wifi.find(w => w.id === P.sel)) || null;

      /* ---------- 拷贝与提示 ---------- */
      let toastT = 0;
      function toast(t) {
        toastEl.innerHTML = g('check', 16) + '<span>' + esc(t) + '</span>';
        toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
        clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1500);
      }
      P.copy = (text, what) => {
        if (S.setTextClip) S.setTextClip(text);
        else { try { navigator.clipboard.writeText(text).catch(() => {}); } catch (e) { /* 剪贴板不可用也照样提示 */ } }
        toast('已拷贝' + what);
      };

      /* ---------- 锁定 ---------- */
      function renderLock() {
        const pw = !!S.settings.password;
        lockEl.innerHTML = '<div class="pw-lock-in"><span class="pw-lock-ic">' + S.icon('passwords', 84) + '</span><h2>“密码”已锁定</h2><p>使用触控 ID 或输入' + (pw ? '你的登录' : '') + '密码来解锁。</p>' +
          '<div class="pw-lock-field"><input type="password" placeholder="输入密码" autocomplete="off"><button class="pw-lock-go" title="解锁">' + NS.symSvg('nav-fwd', 12) + '</button></div><div class="pw-lock-hint"></div>' +
          '<button class="pw-tid">' + g('finger', 18) + '<span>使用触控 ID</span></button></div>';
        const inp = lockEl.querySelector('input'), field = lockEl.querySelector('.pw-lock-field');
        const submit = () => {
          const want = S.settings.password || '';
          if (!inp.value || (want && inp.value !== want)) {
            field.classList.remove('mx-shake'); void field.offsetWidth; field.classList.add('mx-shake');
            lockEl.querySelector('.pw-lock-hint').textContent = inp.value ? '密码不正确，请再试一次。' : '请输入密码。';
            inp.select(); return;
          }
          unlock();
        };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') submit(); });
        inp.addEventListener('input', () => { lockEl.querySelector('.pw-lock-hint').textContent = ''; field.classList.toggle('has', !!inp.value); });
        lockEl.querySelector('.pw-lock-go').addEventListener('click', submit);
        lockEl.querySelector('.pw-tid').addEventListener('click', touchId);
        setTimeout(() => { if (P.locked && api.isActive()) inp.focus(); }, 300);
      }
      function touchId() {
        if (lockEl.querySelector('.pw-tidp')) return;
        const pop = OSSim.u.h('<div class="pw-tidp"><div class="pw-tidc"><span class="pw-fp">' + g('finger', 46) + '</span><b>“密码”正在尝试解锁。</b><p>触碰触控 ID 以允许此操作。</p><div class="pw-tidb"><button class="mx-btn" data-a="cancel">取消</button></div></div></div>');
        lockEl.appendChild(pop);
        const t = setTimeout(() => {
          pop.querySelector('.pw-fp').classList.add('ok'); pop.querySelector('.pw-fp').innerHTML = g('check', 40);
          setTimeout(() => { pop.remove(); unlock(); }, 520);
        }, 1300);
        pop.addEventListener('click', e => { if (e.target.closest('[data-a=cancel]')) { clearTimeout(t); pop.remove(); } });
      }
      function unlock() { P.locked = false; lastAct = Date.now(); paintLock(); paint(); }
      P.lock = () => { P.locked = true; P.editing = false; P.reveal = false; paintLock(); api.refreshMenus(); };
      function paintLock() {
        body.classList.toggle('pw-locked', P.locked);
        api.el.classList.toggle('pw-win-locked', P.locked);
        if (P.locked) { renderLock(); search.value = ''; P.q = ''; } else lockEl.innerHTML = '';
        api.refreshMenus();
      }

      /* ---------- 侧栏 / 列表 ---------- */
      const ring = left => '<svg class="pw-ring" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle class="pw-ring-v" cx="10" cy="10" r="8" style="stroke-dashoffset:' + (50.27 * (1 - left / 30)).toFixed(2) + '"/></svg>';
      const slot = () => Math.floor(Date.now() / 30000), left = () => 30 - Math.floor(Date.now() / 1000) % 30;
      const fmtOtp = c => c.slice(0, 3) + ' ' + c.slice(3);
      function renderCats() {
        cats.innerHTML = CATS.map(c => '<button class="pw-cat' + (!P.q && P.cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '"><span class="pw-cat-ic" style="background:' + c[3] + '">' + g(c[2], 15) + '</span><b>' + count(c[0]) + '</b><span class="pw-cat-n">' + c[1] + '</span></button>').join('');
      }
      function rowHtml(x) {
        const sel = x.id === P.sel ? ' mx-sel' : '';
        if (isWifi(x)) return '<div class="pw-row' + sel + '" data-id="' + x.id + '"><span class="pw-site pw-wifi" style="width:30px;height:30px;border-radius:7px">' + g('wifi', 17) + '</span><div class="pw-rt"><b>' + esc(x.n) + '</b><span>' + esc(x.sec) + '</span></div></div>';
        let right = '';
        if (P.cat === 'otp' && !P.q) right = '<span class="pw-rotp" data-otp="' + x.id + '"><em>' + fmtOtp(otpCode(x.id, slot())) + '</em>' + ring(left()) + '</span>';
        else if (P.cat === 'sec' && !P.q) right = '<span class="pw-rwarn">' + g('warn', 14) + '</span>';
        const sub = P.cat === 'sec' && !P.q ? issue(x) : x.del ? '删除于 ' + fmtD(x.del) : x.u;
        return '<div class="pw-row' + sel + '" data-id="' + x.id + '">' + siteIc(x, 30) + '<div class="pw-rt"><b>' + esc(x.n) + '</b><span>' + esc(sub) + '</span></div>' + right + '</div>';
      }
      function renderList() {
        const arr = items(P.cat);
        const c = CATS.find(x => x[0] === P.cat);
        title.textContent = P.q ? '搜索结果' : c[1];
        let html = '';
        if (P.cat === 'del' && !P.q && arr.length) html += '<div class="pw-lnote">删除的项目会在这里保留 30 天，之后永久删除。</div>';
        if (P.cat === 'sec' && !P.q && arr.length) html += '<div class="pw-lnote">' + arr.length + ' 条安全建议：重复使用或容易被猜到的密码会让账户更容易被盗。</div>';
        html += arr.map(rowHtml).join('');
        if (!arr.length) html += '<div class="pw-lempty">' + (P.q ? '没有找到“' + esc(P.q) + '”' : P.cat === 'sec' ? '没有安全建议' : P.cat === 'del' ? '没有已删除的项目' : '没有项目') + '</div>';
        list.innerHTML = html;
      }

      /* ---------- 详情 ---------- */
      const row = (label, val, extra, cls) => '<div class="mx-row pw-frow' + (cls ? ' ' + cls : '') + '"><span class="pw-fl">' + label + '</span><span class="pw-fv">' + val + '</span>' + (extra || '') + '</div>';
      const btnI = (a, icn, t) => '<button class="pw-ib" data-a="' + a + '" title="' + t + '">' + g(icn, 15) + '</button>';
      function renderDetail() {
        const x = selItem();
        if (!x) {
          const c = CATS.find(y => y[0] === P.cat);
          det.innerHTML = '<div class="pw-dempty"><span class="pw-cat-ic big" style="background:' + c[3] + '">' + g(c[2], 30) + '</span><b>' + (items(P.cat).length ? '选择一个项目' : c[1]) + '</b><span>' +
            ({ all: '你的密码和通行密钥会在所有登录了同一 Apple 账户的设备上同步。', pk: '通行密钥使用触控 ID 登录，比密码更安全，也不会被钓鱼网站窃取。', otp: '在这里查看双重认证的验证码。验证码每 30 秒更新一次。', wifi: '这台 Mac 加入过的无线局域网都会显示在这里。', sec: issues().length ? '轻点某个项目查看安全建议。' : '你的所有密码都足够安全，也没有重复使用。', del: '删除的项目会保留 30 天。' })[P.cat] + '</span></div>';
          return;
        }
        if (isWifi(x)) {
          det.innerHTML = '<div class="pw-dh"><span class="pw-site pw-wifi" style="width:56px;height:56px;border-radius:13px">' + g('wifi', 30) + '</span><div class="pw-dt"><h2>' + esc(x.n) + '</h2><span>无线局域网</span></div></div>' +
            '<div class="mx-group pw-grp">' + row('网络名称', esc(x.n), btnI('copyn', 'copy', '拷贝网络名称')) +
            row('密码', P.reveal ? '<code>' + esc(x.p) + '</code>' : '<span class="pw-dots">••••••••••</span>', btnI('reveal', P.reveal ? 'eyeoff' : 'eye', P.reveal ? '隐藏密码' : '显示密码') + btnI('copyp', 'copy', '拷贝密码')) +
            row('安全性', esc(x.sec)) + '</div><div class="pw-dfoot"><button class="mx-btn mx-danger" data-a="forget">忽略此网络…</button></div>';
          return;
        }
        if (P.editing && !x.del) { renderEdit(x); return; }
        const iss = issue(x);
        let html = '<div class="pw-dh">' + siteIc(x, 56) + '<div class="pw-dt"><h2>' + esc(x.n) + '</h2><span>上次修改：' + fmtD(x.t) + '</span></div>' + (x.del ? '' : '<button class="mx-btn" data-a="edit">编辑</button>') + '</div>';
        if (x.del) html += '<div class="pw-banner"><b>此项目已删除</b><span>将于 ' + fmtD(x.del + 30 * 864e5) + '永久删除。</span><div><button class="mx-btn" data-a="restore">恢复</button><button class="mx-btn mx-danger" data-a="purge">永久删除…</button></div></div>';
        else if (iss) html += '<div class="pw-banner pw-banner-w">' + g('warn', 18) + '<div><b>' + iss + '</b><span>' + (weak(x.p) ? '容易被猜到的密码会让账户更容易被盗。' : '重复使用密码会让多个账户同时面临风险。') + '建议改成一个强密码。</span></div><button class="mx-btn" data-a="change">更改密码</button></div>';
        html += '<div class="mx-group pw-grp">' + row('用户名', esc(x.u || '—'), x.u ? btnI('copyu', 'copy', '拷贝用户名') : '') +
          row('密码', P.reveal ? '<code>' + esc(x.p) + '</code>' : '<span class="pw-dots">••••••••••</span>', btnI('reveal', P.reveal ? 'eyeoff' : 'eye', P.reveal ? '隐藏密码' : '显示密码') + btnI('copyp', 'copy', '拷贝密码'));
        if (x.otp) html += row('验证码', '<span class="pw-otp" data-otp="' + x.id + '"><em>' + fmtOtp(otpCode(x.id, slot())) + '</em>' + ring(left()) + '<small>' + left() + ' 秒</small></span>', btnI('copyo', 'copy', '拷贝验证码'));
        if (x.pk) html += row('通行密钥', '已于 ' + fmtD(x.t) + ' 创建', '', 'pw-pk');
        html += '</div><div class="mx-group pw-grp">' + row('网站', '<span class="pw-site-t">' + g('globe', 13) + esc(x.site || '—') + '</span>', x.site ? btnI('copys', 'copy', '拷贝网站') : '') + '</div>' +
          '<div class="mx-group pw-grp">' + row('备注', x.note ? esc(x.note).replace(/\n/g, '<br>') : '<span class="pw-ph">' + (x.del ? '无备注' : '添加备注…') + '</span>', '', 'pw-note' + (x.del ? '' : ' pw-click')) + '</div>';
        if (!x.del) html += '<div class="pw-dfoot"><button class="mx-btn mx-danger" data-a="del">删除</button></div>';
        det.innerHTML = html;
      }
      function renderEdit(x) {
        det.innerHTML = '<div class="pw-dh">' + siteIc(x, 56) + '<div class="pw-dt"><input class="mx-field pw-ename" data-f="n" value="' + esc(x.n) + '" maxlength="30"><span>正在编辑</span></div><button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="save">存储</button></div>' +
          '<div class="mx-group pw-grp">' + row('用户名', '<input class="mx-field" data-f="u" value="' + esc(x.u) + '" spellcheck="false">') +
          row('密码', '<input class="mx-field pw-mono" data-f="p" value="' + esc(x.p) + '" spellcheck="false">', '<button class="mx-btn mx-small" data-a="gen">生成强密码</button>') + '<div class="pw-strength"></div></div>' +
          '<div class="mx-group pw-grp">' + row('网站', '<input class="mx-field" data-f="site" value="' + esc(x.site) + '" spellcheck="false">') + '</div>' +
          '<div class="mx-group pw-grp">' + row('备注', '<textarea class="mx-field" data-f="note" rows="3">' + esc(x.note || '') + '</textarea>') + '</div>';
        const pin = det.querySelector('[data-f=p]');
        const sp = () => { const v = pin.value, s = det.querySelector('.pw-strength'); s.className = 'pw-strength ' + (weak(v) ? 'bad' : v.length >= 12 ? 'good' : 'mid'); s.textContent = weak(v) ? '弱密码：容易被猜到' : v.length >= 12 ? '强密码' : '中等强度'; };
        pin.addEventListener('input', sp); sp();
        det.querySelectorAll('input,textarea').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { P.editing = false; renderDetail(); } else if (e.key === 'Enter' && i.tagName === 'INPUT') saveEdit(); }));
        setTimeout(() => { const f = det.querySelector(P.focusPw ? '[data-f=p]' : '[data-f=n]'); if (f) { f.focus(); f.select(); } P.focusPw = false; }, 30);
      }
      function saveEdit() {
        const x = P.selAcc(); if (!x) return;
        const v = k => det.querySelector('[data-f=' + k + ']').value;
        const n = v('n').trim();
        if (!n) { det.querySelector('[data-f=n]').focus(); return; }
        if (!v('p')) { det.querySelector('[data-f=p]').focus(); return; }
        Object.assign(x, { n, u: v('u').trim(), p: v('p'), site: v('site').trim(), note: v('note').trim(), t: Date.now() });
        P.editing = false; save(); paint(); toast('已存储更改');
      }
      function paint() {
        if (P.locked) return;
        renderCats(); renderList(); renderDetail(); api.refreshMenus();
      }

      /* ---------- 动作 ---------- */
      P.go = c => { P.cat = c; P.q = ''; search.value = ''; P.sel = (items(c)[0] || {}).id || null; P.editing = false; P.reveal = false; paint(); };
      function select(id) { if (P.sel !== id) { P.sel = id; P.reveal = false; } P.editing = false; renderList(); renderDetail(); api.refreshMenus(); }
      P.edit = (pw) => { if (!P.selAcc()) return; P.editing = true; P.focusPw = !!pw; renderDetail(); };
      P.remove = x => {
        if (!x) return;
        if (isWifi(x)) {
          api.alert({ title: '要忽略“' + x.n + '”吗？', message: '这台 Mac 将不再自动加入这个无线局域网，密码也会被移除。', buttons: [{ label: '忽略', danger: true }, { label: '取消', cancel: true }] }).then(r => {
            if (r.index !== 0) return; D.wifi = D.wifi.filter(w => w !== x); P.sel = null; save(); paint();
          });
          return;
        }
        if (x.del) { purge(x); return; }
        api.alert({ title: '要删除“' + x.n + '”吗？', message: '删除后，这个项目会移到“已删除”，30 天内可以恢复。', buttons: [{ label: '删除', danger: true }, { label: '取消', cancel: true }] }).then(r => {
          if (r.index !== 0) return;
          x.del = Date.now(); P.editing = false;
          const arr = items(P.cat); P.sel = arr.length ? arr[0].id : null;
          save(); paint(); toast('已移到“已删除”');
        });
      };
      function purge(x) {
        api.alert({ title: '要永久删除“' + x.n + '”吗？', message: '此操作无法撤销。', buttons: [{ label: '永久删除', danger: true }, { label: '取消', cancel: true }] }).then(r => {
          if (r.index !== 0) return;
          D.accs = D.accs.filter(a => a !== x); P.sel = (items(P.cat)[0] || {}).id || null; save(); paint();
        });
      }
      function restore(x) { x.del = 0; x.t = Date.now(); save(); P.sel = (items(P.cat)[0] || {}).id || null; paint(); toast('已恢复“' + x.n + '”'); }
      P.add = () => {
        if (P.locked) return;
        const pw0 = strong();
        const sh = api.sheet('<div class="mx-sheet-pad pw-form"><h3>新建密码</h3><p>输入网站和账户信息。“密码”会在这台 Mac 和你的其他设备上为你记住它。</p>' +
          '<label class="pw-fr"><span>网站或标签</span><input class="mx-field" data-f="site" placeholder="example.com" spellcheck="false"></label>' +
          '<label class="pw-fr"><span>用户名</span><input class="mx-field" data-f="u" placeholder="电子邮件或用户名" spellcheck="false"></label>' +
          '<label class="pw-fr"><span>密码</span><input class="mx-field pw-mono" data-f="p" value="' + pw0 + '" spellcheck="false"><button class="mx-btn mx-small" data-a="gen">生成</button></label>' +
          '<p class="pw-hint">已为你建议一个强密码，也可以输入自己的密码。</p>' +
          '<label class="pw-fr pw-fr-top"><span>备注</span><textarea class="mx-field" data-f="note" rows="2"></textarea></label></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="ok">存储</button></div>', { width: 420 });
        const el = sh.el, v = k => el.querySelector('[data-f=' + k + ']').value.trim();
        const ok = () => {
          const site = v('site');
          if (!site) { el.querySelector('[data-f=site]').focus(); return; }
          if (!el.querySelector('[data-f=p]').value) { el.querySelector('[data-f=p]').focus(); return; }
          const name = site.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/.]/)[0] || site;
          const a = { id: uid('p'), n: name, site: site.replace(/^https?:\/\//, ''), u: v('u'), p: el.querySelector('[data-f=p]').value, col: COLS[D.accs.length % COLS.length], pk: false, otp: false, note: v('note'), t: Date.now(), del: 0 };
          D.accs.push(a); save(); sh.close();
          P.cat = 'all'; P.q = ''; search.value = ''; P.sel = a.id; P.reveal = false; paint(); toast('已存储密码');
        };
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b) return;
          if (b.dataset.a === 'ok') ok(); else if (b.dataset.a === 'cancel') sh.close(); else if (b.dataset.a === 'gen') el.querySelector('[data-f=p]').value = strong();
        });
        el.querySelectorAll('input,textarea').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') sh.close(); else if (e.key === 'Enter' && i.tagName === 'INPUT') ok(); }));
        setTimeout(() => el.querySelector('[data-f=site]').focus(), 280);
      };
      function rowMenu(x) {
        if (isWifi(x)) return [{ label: '拷贝网络名称', action: () => P.copy(x.n, '网络名称') }, { label: '拷贝密码', action: () => P.copy(x.p, '密码') }, '-', { label: '忽略此网络…', action: () => P.remove(x) }];
        if (x.del) return [{ label: '恢复', action: () => restore(x) }, '-', { label: '永久删除…', action: () => purge(x) }];
        return [{ label: '拷贝用户名', disabled: !x.u, action: () => P.copy(x.u, '用户名') }, { label: '拷贝密码', action: () => P.copy(x.p, '密码') },
          x.otp ? { label: '拷贝验证码', action: () => P.copy(otpCode(x.id, slot()), '验证码') } : null, { label: '拷贝网站', disabled: !x.site, action: () => P.copy(x.site, '网站') }, '-',
          { label: '编辑', action: () => { select(x.id); P.edit(); } }, { label: '删除…', action: () => P.remove(x) }];
      }

      /* ---------- 事件 ---------- */
      api.toolbar.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || P.locked) return; if (b.dataset.a === 'new') P.add(); else P.lock(); });
      cats.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) P.go(b.dataset.c); });
      search.addEventListener('input', () => { P.q = search.value.trim(); P.sel = (items(P.cat)[0] || {}).id || null; P.editing = false; renderCats(); renderList(); renderDetail(); });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; P.q = ''; paint(); } });
      list.addEventListener('click', e => { const r = e.target.closest('.pw-row'); if (r) select(r.dataset.id); });
      list.addEventListener('contextmenu', e => { e.preventDefault(); const r = e.target.closest('.pw-row'); if (!r) return; select(r.dataset.id); const x = selItem(); if (x) api.menu(rowMenu(x), S.evPos(e)); });
      det.addEventListener('click', e => {
        const x = selItem(); if (!x) return;
        const b = e.target.closest('[data-a]');
        if (!b) { if (e.target.closest('.pw-note.pw-click')) P.edit(); return; }
        const a = b.dataset.a;
        if (a === 'reveal') { P.reveal = !P.reveal; renderDetail(); }
        else if (a === 'copyp') P.copy(x.p, '密码');
        else if (a === 'copyu') P.copy(x.u, '用户名');
        else if (a === 'copyn') P.copy(x.n, '网络名称');
        else if (a === 'copys') P.copy(x.site, '网站');
        else if (a === 'copyo') P.copy(otpCode(x.id, slot()), '验证码');
        else if (a === 'edit') P.edit();
        else if (a === 'change') { P.editing = true; P.focusPw = true; renderDetail(); const f = det.querySelector('[data-f=p]'); f.value = strong(); f.dispatchEvent(new Event('input')); }
        else if (a === 'gen') { const f = det.querySelector('[data-f=p]'); f.value = strong(); f.dispatchEvent(new Event('input')); }
        else if (a === 'save') saveEdit();
        else if (a === 'cancel') { P.editing = false; renderDetail(); }
        else if (a === 'del' || a === 'forget') P.remove(x);
        else if (a === 'restore') restore(x);
        else if (a === 'purge') purge(x);
      });
      det.addEventListener('dblclick', e => { const v = e.target.closest('.pw-fv code, .pw-otp em'); if (v) P.copy(v.textContent.replace(/\s/g, ''), v.tagName === 'EM' ? '验证码' : '密码'); });

      /* 验证码倒计时；闲置自动锁定 */
      ['pointerdown', 'keydown', 'wheel'].forEach(t => api.el.addEventListener(t, () => { lastAct = Date.now(); }, true));
      api.interval(() => {
        if (P.locked) return;
        if (Date.now() - lastAct > IDLE_MS) { P.lock(); return; }
        const s = slot(), l = left();
        body.querySelectorAll('[data-otp]').forEach(el => {
          el.querySelector('em').textContent = fmtOtp(otpCode(el.dataset.otp, s));
          el.querySelector('.pw-ring-v').style.strokeDashoffset = (50.27 * (1 - l / 30)).toFixed(2);
          el.classList.toggle('pw-soon', l <= 5);
          const sm = el.querySelector('small'); if (sm) sm.textContent = l + ' 秒';
        });
      }, 1000);

      P.sel = (items(P.cat)[0] || {}).id || null;
      paintLock();
    }
  });
})();

