/* ===========================================================
   macOS 应用 · 查找（Sequoia 风格）
   左侧：分段 联系人 / 设备 / 物品 + 列表；右侧：自绘 SVG 城市地图（拖动平移、滚轮/按钮缩放、标注点击选中）
   选中后弹出卡片：电量、位置、更新时间；播放声音（WebAudio 提示音 + 通知）、路线（打开"地图"）、
   通知开关、标记为丢失（分步表单）、抹掉此设备（等待抹掉）、移除；联系人可共享/停止共享我的位置
   状态全部存在 app store 的 data 里
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp, uid } = OSSim.u;

  /* ---------------- 地图（世界坐标 3200 × 2200，1 单位 ≈ 4 米） ---------------- */
  const MW = 3200, MH = 2200, M_PER = 4;
  const riverY = x => 1450 - x * .1 + 90 * Math.sin(x / 420);
  const LAKE = { x: 2650, y: 520, rx: 260, ry: 170 };
  const PARKS = [[700, 1040, 420, 190, '滨江公园'], [1420, 300, 320, 230, '中央公园'], [2380, 1700, 380, 260, '森林公园'], [200, 120, 260, 200, '']];
  const MAJ_X = [[800, '解放路'], [1600, '中山路'], [2400, '东环路']], MAJ_Y = [[560, '北京路'], [980, '人民大道'], [1900, '南京路']];
  const DISTRICTS = [['老城区', 520, 330], ['中心区', 1300, 760], ['新区', 2050, 1250], ['滨江', 1180, 1620], ['湖滨', 2650, 760], ['大学城', 300, 1900]];
  const POIS = [['火车站', 2750, 1880, '#007aff'], ['星河大厦', 1900, 680, '#5856d6'], ['市图书馆', 1150, 600, '#a2845e'], ['人民医院', 1960, 1140, '#ff3b30'], ['美术馆', 520, 760, '#ff2d55'], ['滨江大学', 330, 1780, '#5856d6']];
  function mapSvg() {
    let s = '<rect class="fm-land" x="-2000" y="-2000" width="' + (MW + 4000) + '" height="' + (MH + 4000) + '"/>';
    const GX = 160, GY = 140, rnd = OSSim.u.rng(7);
    for (let x = 0; x < MW; x += GX) for (let y = 0; y < MH; y += GY) {
      s += '<rect class="fm-blk" x="' + (x + 9) + '" y="' + (y + 9) + '" width="' + (GX - 18) + '" height="' + (GY - 18) + '" rx="4"/>';
      if (rnd() > .55) s += '<rect class="fm-bld" x="' + (x + 16 + rnd() * 30 | 0) + '" y="' + (y + 16 + rnd() * 30 | 0) + '" width="' + (40 + rnd() * 50 | 0) + '" height="' + (30 + rnd() * 40 | 0) + '" rx="2"/>';
    }
    PARKS.forEach(p => { s += '<rect class="fm-park" x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" rx="26"/>'; });
    let st = '';
    for (let x = 0; x <= MW; x += GX) st += 'M' + x + ' -200V' + (MH + 200);
    for (let y = 0; y <= MH; y += GY) st += 'M-200 ' + y + 'H' + (MW + 200);
    s += '<path class="fm-st" d="' + st + '"/>';
    let top = '', bot = '';
    for (let x = -200; x <= MW + 200; x += 50) { top += (x === -200 ? 'M' : 'L') + x + ' ' + (riverY(x) - 58).toFixed(0); bot = 'L' + x + ' ' + (riverY(x) + 58).toFixed(0) + bot; }
    s += '<path class="fm-water" d="' + top + bot + 'Z"/><ellipse class="fm-water" cx="' + LAKE.x + '" cy="' + LAKE.y + '" rx="' + LAKE.rx + '" ry="' + LAKE.ry + '"/>';
    let mj = '';
    MAJ_X.forEach(m => { mj += 'M' + m[0] + ' -200V' + (MH + 200); });
    MAJ_Y.forEach(m => { mj += 'M-200 ' + m[0] + 'H' + (MW + 200); });
    return s + '<path class="fm-rdc" d="' + mj + '"/><path class="fm-rd" d="' + mj + '"/>';
  }
  function labelsHtml() {
    const lb = (cls, x, y, t) => '<span class="fm-lb ' + cls + '" data-x="' + x + '" data-y="' + y + '">' + t + '</span>';
    return DISTRICTS.map(d => lb('fm-lb-d', d[1], d[2], d[0])).join('') +
      PARKS.filter(p => p[4]).map(p => lb('fm-lb-p', p[0] + p[2] / 2, p[1] + p[3] / 2, p[4])).join('') +
      MAJ_X.map(m => lb('fm-lb-r fm-lb-v', m[0], 1240, m[1])).join('') + MAJ_Y.map(m => lb('fm-lb-r', 1200, m[0], m[1])).join('') +
      lb('fm-lb-w', 300, riverY(300).toFixed(0), '青江') + lb('fm-lb-w', LAKE.x, LAKE.y, '月湖') +
      POIS.map(p => lb('fm-lb-poi', p[1], p[2], '<i style="background:' + p[3] + '"></i>' + p[0])).join('');
  }

  /* ---------------- 图标 ---------------- */
  const L = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const F = d => '<path d="' + d + '" fill="currentColor"/>';
  const GL = {
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M2 18.6h20', 1.9),
    phone: '<rect x="7" y="2.6" width="10" height="18.8" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M10.6 5h2.8', 1.5),
    tablet: '<rect x="4.4" y="2.6" width="15.2" height="18.8" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="18.6" r=".9" fill="currentColor"/>',
    watch: '<rect x="6.6" y="6" width="10.8" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M8.6 6 9.4 2.6h5.2l.8 3.4M8.6 18l.8 3.4h5.2l.8-3.4', 1.5),
    buds: F('M7 4.2a3 3 0 0 1 3 3v2.2c0 1-.6 1.6-1.4 1.8v7.6a1.4 1.4 0 0 1-2.8 0v-8A3 3 0 0 1 7 4.2ZM17 4.2a3 3 0 0 0-3 3v2.2c0 1 .6 1.6 1.4 1.8v7.6a1.4 1.4 0 0 0 2.8 0v-8A3 3 0 0 0 17 4.2Z'),
    key: '<circle cx="8" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.9"/>' + L('M12.2 12H21M17.4 12v3.2M20 12v2.4', 1.9),
    bag: L('M6 8.4h12l-.4 11.2a1.6 1.6 0 0 1-1.6 1.6H8a1.6 1.6 0 0 1-1.6-1.6ZM9 8.4V6.6a3 3 0 0 1 6 0v1.8M9 13h6', 1.7),
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M15 11h6v4h-6a2 2 0 0 1 0-4ZM5 6l9-2.6 1 2.6', 1.6),
    suitcase: '<rect x="4" y="7" width="16" height="12.6" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/>' + L('M9 7V4.6h6V7M9 7v12.6M15 7v12.6', 1.6),
    umbrella: L('M3 12a9 9 0 0 1 18 0ZM12 12v6.4a2 2 0 0 1-4 0M12 3v-.6', 1.7),
    bike: '<circle cx="6" cy="15.6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="15.6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' + L('M6 15.6 9.6 8.4h6L18 15.6M9.6 8.4l2.6 7.2h-6M14.6 5.6h2', 1.6),
    speaker: L('M4 9.6h3.2L12 5.6v12.8l-4.8-4H4ZM15.4 9a4 4 0 0 1 0 6M18 6.6a7.4 7.4 0 0 1 0 10.8', 1.7),
    route: L('M6.4 18.2 12 3.6l5.6 14.6L12 15Z', 1.7),
    bell: L('M6 16.6V11a6 6 0 0 1 12 0v5.6l1.6 1.6H4.4ZM10 20.4a2.2 2.2 0 0 0 4 0', 1.7),
    lock: '<rect x="5.4" y="10.6" width="13.2" height="10" rx="2.2" fill="currentColor"/>' + L('M8.4 10.8V8a3.6 3.6 0 0 1 7.2 0v2.8', 1.9),
    erase: L('M4 7h16M9.6 7V4.8h4.8V7M6.4 7l.8 12.4a1.6 1.6 0 0 0 1.6 1.4h6.4a1.6 1.6 0 0 0 1.6-1.4L17.6 7M10 11v6M14 11v6', 1.6),
    minus: L('M5.4 12h13.2', 2),
    share: L('M12 3.4v11M8 7.2 12 3.4l4 3.8M6.4 11.2H5.6a1.6 1.6 0 0 0-1.6 1.6v6.4a1.6 1.6 0 0 0 1.6 1.6h12.8a1.6 1.6 0 0 0 1.6-1.6v-6.4a1.6 1.6 0 0 0-1.6-1.6h-.8', 1.6),
    loc: F('M20.4 3.6 3.6 10.8l7.2 2.4 2.4 7.2Z'),
    plus: L('M12 5v14M5 12h14', 2.1),
    contact: '<rect x="4" y="3" width="16" height="18" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/>' + L('M7.6 17.2a4.6 4.6 0 0 1 8.8 0', 1.7)
  };
  const g = (n, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24">' + (GL[n] || '') + '</svg>';
  const ITEM_TYPES = [['key', '钥匙'], ['bag', '背包'], ['wallet', '钱包'], ['suitcase', '行李箱'], ['umbrella', '雨伞'], ['bike', '自行车']];

  /* ---------------- 初始数据 ---------------- */
  const ME = { x: 1240, y: 1040, addr: '中心区 · 滨江路 18 号', place: '家' };
  function seed(S) {
    const u = S.settings.userName || '用户', now = Date.now(), min = 60e3;
    const dev = (id, name, type, model, o) => Object.assign({ id, name, type, model, x: ME.x, y: ME.y, addr: ME.addr, place: ME.place, t: now, bat: 80, notify: false, lost: null, erase: false }, o);
    const item = (id, name, type, o) => Object.assign({ id, name, type, x: ME.x, y: ME.y, addr: ME.addr, place: ME.place, t: now, notify: false, lost: null }, o);
    return {
      v: 1, share: true,
      people: [
        { id: 'p1', name: '妈妈', col: 1, x: 520, y: 470, addr: '老城区 · 平江路 88 号', place: '妈妈家', t: now - 3 * min, theyShare: true, mine: true, notify: [] },
        { id: 'p2', name: '王小明', col: 2, x: 1905, y: 702, addr: '中心区 · 中山路 188 号', place: '星河大厦', t: now - 12 * min, theyShare: true, mine: true, notify: [] },
        { id: 'p3', name: '李华', col: 3, x: 860, y: 1080, addr: '滨江 · 滨江公园', place: '滨江公园', t: now - min, theyShare: true, mine: false, notify: [], jog: 0 },
        { id: 'p4', name: '陈静', col: 1, x: 0, y: 0, addr: '', place: '', t: 0, theyShare: false, mine: true, notify: [] }
      ],
      devices: [
        dev('d1', S.settings.computerName || (u + '的MacBook Air'), 'laptop', 'MacBook Air', { bat: 82, thisMac: true }),
        dev('d2', u + '的iPhone', 'phone', 'iPhone 16 Pro', { x: ME.x + 6, y: ME.y + 5, t: now - min, bat: 64 }),
        dev('d3', u + '的iPad', 'tablet', 'iPad Air', { x: 1912, y: 690, addr: '中心区 · 中山路 188 号', place: '星河大厦', t: now - 25 * min, bat: 38 }),
        dev('d4', u + '的Apple Watch', 'watch', 'Apple Watch Series 10', { x: ME.x + 4, y: ME.y + 8, t: now - 2 * min, bat: 71 }),
        dev('d5', u + '的AirPods Pro', 'buds', 'AirPods Pro', { x: ME.x - 5, y: ME.y + 3, t: now - 40 * min, bat: 45 }),
        dev('d6', '妈妈的iPhone', 'phone', 'iPhone 15', { x: 524, y: 466, addr: '老城区 · 平江路 88 号', place: '妈妈家', t: now - 3 * min, bat: 90, family: '妈妈' })
      ],
      items: [
        item('i1', '钥匙', 'key', { x: ME.x + 3, y: ME.y - 6, t: now - 4 * min, notify: true }),
        item('i2', '背包', 'bag', { x: 1896, y: 714, addr: '中心区 · 中山路 188 号', place: '星河大厦', t: now - 31 * min }),
        item('i3', '钱包', 'wallet', { x: ME.x - 7, y: ME.y - 2, t: now - 6 * min, notify: true }),
        item('i4', '行李箱', 'suitcase', { x: 2752, y: 1878, addr: '新区 · 南京路 500 号', place: '火车站', t: now - 2.4 * 36e5 })
      ]
    };
  }
  const JOG = [[760, 1080], [1080, 1080], [1080, 1200], [760, 1200]];   // 李华在滨江公园里慢跑
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * M_PER;
  function distText(o) {
    const m = dist(o, ME);
    if (m < 40) return '和你在一起';
    return m < 1000 ? Math.round(m / 10) * 10 + ' 米' : (m / 1000).toFixed(1) + ' 公里';
  }
  function ago(t) {
    const d = (Date.now() - t) / 60e3;
    if (d < 1) return '现在';
    if (d < 60) return Math.floor(d) + ' 分钟前';
    if (d < 1440) return Math.floor(d / 60) + ' 小时前';
    return Math.floor(d / 1440) + ' 天前';
  }
  const fmtTime = t => { const d = new Date(t); return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* 提示音：上扬的三连"啾啾"，重复几组（WebAudio 合成，不用原版声音） */
  let audio = null;
  function chirp(rounds) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      audio = audio || new AC(); if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime + .03;
      for (let r = 0; r < (rounds || 3); r++) [0, .12, .24].forEach((o, i) => {
        const os = audio.createOscillator(), gn = audio.createGain(), t = t0 + r * .9 + o;
        os.type = 'triangle'; os.frequency.setValueAtTime(1320 + i * 220, t); os.frequency.exponentialRampToValueAtTime(1760 + i * 260, t + .1);
        gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.22, t + .012); gn.gain.exponentialRampToValueAtTime(.001, t + .11);
        os.connect(gn); gn.connect(audio.destination); os.start(t); os.stop(t + .12);
      });
      return true;
    } catch (e) { return false; }
  }
  function editMenu(S) {
    const m = S.stdEditMenu();
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }
  const SEGS = [['people', '联系人'], ['devices', '设备'], ['items', '物品']];
  const NOTI = [['arrive', n => '当' + n + '到达时通知我'], ['leave', n => '当' + n + '离开时通知我']];

  NS.defineApp({
    id: 'findmy', name: '查找', icon: 'find-my', bundle: '查找.app', procName: 'FindMy', keywords: 'find my 查找 定位 丢失 airtag 设备 位置 共享',
    titlebar: 'toolbar', sidebar: 290, w: 1080, h: 680, minW: 780, minH: 460, single: true, cls: 'fm-win',
    about: { version: '4.0', build: '398.2' },
    menus(api, S) {
      const Fm = api.fm, has = !!(Fm && api.win);
      return [
        { title: '文件', items: [
          { label: '添加物品…', disabled: !has, action: () => Fm.addItem() },
          { label: '共享我的位置…', disabled: !has, action: () => Fm.addPerson() }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: SEGS.map((s, i) => ({ label: s[1], key: '⌘' + (i + 1), checked: has && Fm.seg === s[0], disabled: !has, action: () => Fm.setSeg(s[0]) })).concat(['-',
          { label: '放大', key: '⌘=', disabled: !has, action: () => Fm.zoom(1) },
          { label: '缩小', key: '⌘-', disabled: !has, action: () => Fm.zoom(-1) },
          { label: '显示我的位置', key: '⌘L', disabled: !has, action: () => Fm.locate() }, '-',
          { label: '显示信息', key: '⌘I', disabled: !has || !Fm.sel, action: () => Fm.showCard() }]) }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, ui = NS.ui, h = OSSim.u.h;
      let D = store.get('data', null); if (!D || D.v !== 1) D = seed(S);
      const save = () => store.set('data', D);
      const Fm = api.fm = { seg: store.get('seg', 'devices'), sel: null };
      const view = { cx: ME.x, cy: ME.y, z: 1 };
      let cardOpen = false;

      api.toolbar.innerHTML = '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="info" title="显示信息">' + NS.sym('info') + '</button><button class="mx-tbtn" data-a="loc" title="显示我的位置">' + g('loc', 16) + '</button>';
      body.innerHTML = '<div class="mx-sidebar fm-sb"><div class="fm-segw">' + ui.segHtml(SEGS.map(s => ({ v: s[0], label: s[1] })), Fm.seg, 'data-k="seg"') + '</div><div class="fm-list"></div></div>' +
        '<div class="mx-main fm-main"><div class="fm-map"><svg class="fm-svg" xmlns="http://www.w3.org/2000/svg"><g>' + mapSvg() + '</g></svg><div class="fm-labels">' + labelsHtml() + '</div>' +
        '<div class="fm-pins"></div><div class="fm-cardl"></div><div class="fm-ctrls"><button data-z="1" title="放大">' + g('plus', 14) + '</button><button data-z="-1" title="缩小">' + g('minus', 14) + '</button></div>' +
        '<div class="fm-scale"><i></i><span></span></div></div></div>';
      const list = body.querySelector('.fm-list'), map = body.querySelector('.fm-map'), svg = map.querySelector('.fm-svg'), pinsEl = map.querySelector('.fm-pins'), cardL = map.querySelector('.fm-cardl');
      const labels = [...map.querySelectorAll('.fm-lb')];

      /* ---------- 数据访问 ---------- */
      const coll = k => k === 'people' ? D.people : k === 'devices' ? D.devices : D.items;
      const find = (k, id) => k === 'me' ? null : coll(k).find(x => x.id === id);
      const located = o => !!o && (o.theyShare !== false);
      const selObj = () => Fm.sel ? find(Fm.sel.k, Fm.sel.id) : null;
      const avatar = (p, s) => NS.monogram ? NS.monogram(p.name, s, p.col) : '<span class="fm-mono">' + esc(p.name[0]) + '</span>';
      const iconOf = (k, o) => k === 'people' ? avatar(o, 34) : '<span class="fm-dic">' + g(o.type, 19) + '</span>';
      function statusOf(k, o) {
        if (k === 'people') return located(o) ? o.place + ' · ' + ago(o.t) : (o.mine ? '你正在共享位置 · 对方未共享' : '对方没有与你共享位置');
        if (o.erase) return '<em class="fm-red">等待抹掉</em>';
        if (o.lost) return '<em class="fm-red">' + (k === 'items' ? '丢失模式' : '已标记为丢失') + '</em> · ' + ago(o.t);
        return (dist(o, ME) < 40 ? '和你在一起' : o.place) + ' · ' + ago(o.t);
      }

      /* ---------- 侧栏列表 ---------- */
      function row(k, o) {
        const sel = Fm.sel && Fm.sel.k === k && Fm.sel.id === o.id;
        return '<div class="fm-ri' + (sel ? ' mx-sel' : '') + '" data-k="' + k + '" data-id="' + o.id + '"><span class="fm-ric">' + iconOf(k, o) + '</span><div class="fm-rt"><b>' + esc(o.name) + (o.thisMac ? '<small>此 Mac</small>' : '') + '</b><span>' + statusOf(k, o) + '</span></div>' +
          (located(o) ? '<span class="fm-rdist">' + (dist(o, ME) < 40 ? '' : distText(o)) + '</span>' : '') + '</div>';
      }
      function renderList() {
        let html = '';
        if (Fm.seg === 'people') {
          const meSel = Fm.sel && Fm.sel.k === 'me';
          html += '<div class="fm-ri' + (meSel ? ' mx-sel' : '') + '" data-k="me" data-id="me"><span class="fm-ric"><span class="fm-medot"></span></span><div class="fm-rt"><b>我</b><span>' + (D.share ? '正在共享位置 · ' + ME.place : '未共享位置') + '</span></div></div>';
          html += D.people.map(p => row('people', p)).join('');
          html += '<button class="fm-addbtn" data-a="addp">' + g('share', 14) + ' 共享我的位置…</button>';
        } else if (Fm.seg === 'devices') {
          const mine = D.devices.filter(d => !d.family), fam = D.devices.filter(d => d.family);
          html += '<div class="mx-sb-head">我的设备</div>' + mine.map(d => row('devices', d)).join('');
          [...new Set(fam.map(d => d.family))].forEach(f => { html += '<div class="mx-sb-head">' + esc(f) + '的设备</div>' + fam.filter(d => d.family === f).map(d => row('devices', d)).join(''); });
          if (!D.devices.length) html += '<div class="fm-empty">没有设备</div>';
        } else {
          html += D.items.map(i => row('items', i)).join('') || '<div class="fm-empty">没有物品</div>';
          html += '<button class="fm-addbtn" data-a="addi">' + g('plus', 14) + ' 添加物品…</button>';
        }
        list.innerHTML = html;
      }

      /* ---------- 地图 ---------- */
      const mw = () => map.clientWidth || 600, mh = () => map.clientHeight || 400;
      const proj = (x, y) => [(x - view.cx) * view.z + mw() / 2, (y - view.cy) * view.z + mh() / 2];
      function layout() {
        const w = mw(), hh = mh(), z = view.z;
        svg.setAttribute('viewBox', (view.cx - w / 2 / z).toFixed(1) + ' ' + (view.cy - hh / 2 / z).toFixed(1) + ' ' + (w / z).toFixed(1) + ' ' + (hh / z).toFixed(1));
        labels.forEach(l => {
          const p = proj(+l.dataset.x, +l.dataset.y), c = l.classList;
          const show = c.contains('fm-lb-d') ? z < 2.2 : c.contains('fm-lb-w') ? true : z >= .65;
          l.style.display = show ? '' : 'none';
          if (show) l.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-50%)';
        });
        // 标注：位置太近的展开成一圈，保证都能点到
        const pins = [...pinsEl.children].map(el => { const p = proj(+el.dataset.x, +el.dataset.y); return { el, x: p[0], y: p[1] }; });
        const used = new Set();
        pins.forEach((a, i) => {
          if (used.has(i)) return;
          const grp = [a]; used.add(i);
          pins.forEach((b, j) => { if (!used.has(j) && Math.hypot(a.x - b.x, a.y - b.y) < 30) { grp.push(b); used.add(j); } });
          if (grp.length > 1) {
            const cx = grp.reduce((s, q) => s + q.x, 0) / grp.length, cy = grp.reduce((s, q) => s + q.y, 0) / grp.length, r = 16 + grp.length * 5;
            grp.forEach((q, n) => { const an = -Math.PI / 2 + n * Math.PI * 2 / grp.length; q.x = cx + Math.cos(an) * r; q.y = cy + Math.sin(an) * r; });
          }
        });
        pins.forEach(q => { q.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)'; q.el._sx = q.x; q.el._sy = q.y; });
        // 比例尺
        const m = 100 / z * M_PER, nice = [50, 100, 200, 500, 1000, 2000, 5000].find(v => v >= m * .6) || 5000;
        map.querySelector('.fm-scale i').style.width = (nice / M_PER * z).toFixed(0) + 'px';
        map.querySelector('.fm-scale span').textContent = nice >= 1000 ? nice / 1000 + ' 公里' : nice + ' 米';
        placeCard();
      }
      function pinHtml(k, o) {
        const sel = Fm.sel && Fm.sel.k === k && Fm.sel.id === o.id;
        const badge = o.erase ? '<i class="fm-badge fm-badge-r">' + g('erase', 10) + '</i>' : o.lost ? '<i class="fm-badge fm-badge-r">' + g('lock', 10) + '</i>' : '';
        return '<div class="fm-pin fm-pin-' + (k === 'people' ? 'p' : 'd') + (sel ? ' sel' : '') + '" data-k="' + k + '" data-id="' + o.id + '" data-x="' + o.x + '" data-y="' + o.y + '" title="' + esc(o.name) + '"><span class="fm-pin-in">' + iconOf(k, o) + '</span>' + badge + (sel ? '<b class="fm-pin-name">' + esc(o.name) + '</b>' : '') + '</div>';
      }
      function renderPins() {
        let html = '<div class="fm-pin fm-pin-me' + (Fm.sel && Fm.sel.k === 'me' ? ' sel' : '') + '" data-k="me" data-id="me" data-x="' + ME.x + '" data-y="' + ME.y + '" title="我的位置"><i></i></div>';
        coll(Fm.seg).filter(located).forEach(o => { html += pinHtml(Fm.seg, o); });
        pinsEl.innerHTML = html;
        layout();
      }
      let anim = 0;
      function flyTo(x, y, z) {
        cancelAnimationFrame(anim);
        const s = { x: view.cx, y: view.cy, z: view.z }, e = { x, y, z: z || view.z }, t0 = performance.now();
        const step = now => {
          const t = Math.min(1, (now - t0) / 320), k = 1 - Math.pow(1 - t, 3);
          view.cx = s.x + (e.x - s.x) * k; view.cy = s.y + (e.y - s.y) * k; view.z = s.z + (e.z - s.z) * k;
          layout(); if (t < 1) anim = requestAnimationFrame(step);
        };
        anim = requestAnimationFrame(step);
      }
      Fm.zoom = d => flyTo(view.cx, view.cy, clamp(view.z * (d > 0 ? 1.6 : 1 / 1.6), .22, 3));
      Fm.locate = () => { flyTo(ME.x, ME.y, Math.max(view.z, .9)); };
      /* 缩放到能看见当前分段里所有标注 */
      function fitAll(instant) {
        const pts = coll(Fm.seg).filter(located).concat([ME]);
        const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const z = clamp(Math.min((mw() - 340) / Math.max(1, x1 - x0), (mh() - 200) / Math.max(1, y1 - y0)), .22, 1);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 20 / z;
        if (instant) { view.cx = cx; view.cy = cy; view.z = z; layout(); } else flyTo(cx, cy, z);
      }
      Fm.fitAll = fitAll;

      /* ---------- 信息卡片 ---------- */
      const batHtml = b => '<span class="fm-bat' + (b <= 20 ? ' low' : '') + '">' + S.A.glyph('battery', { size: 22, level: b }) + '<em>' + b + '%</em></span>';
      const actBtn = (a, icn, label, dis) => '<button class="fm-act" data-act="' + a + '"' + (dis ? ' disabled' : '') + '><span>' + g(icn, 18) + '</span><b>' + label + '</b></button>';
      function cardHtml() {
        const s = Fm.sel; if (!s) return '';
        if (s.k === 'me') {
          return '<div class="fm-card-h"><span class="fm-card-av"><span class="fm-medot"></span></span><div class="fm-card-t"><b>我</b><span>' + ME.addr + '</span><span>通过“此 Mac”定位</span></div><button class="fm-x" data-act="close" title="关闭">' + NS.symSvg('xmark', 10) + '</button></div>' +
            '<div class="fm-sec"><div class="fm-line"><span>共享我的位置</span>' + ui.switchHtml(D.share, 'data-act="share"') + '</div><p class="fm-note">' + (D.share ? '正在与 ' + D.people.filter(p => p.mine).length + ' 位联系人共享你的位置。' : '你的家人和朋友将看不到你的位置。') + '</p></div>';
        }
        const o = selObj(); if (!o) return '';
        const k = s.k;
        let html = '<div class="fm-card-h"><span class="fm-card-av">' + iconOf(k, o) + '</span><div class="fm-card-t"><b>' + esc(o.name) + '</b>';
        if (k === 'people') {
          html += located(o) ? '<span>' + esc(o.addr) + '</span><span>' + ago(o.t) + ' · ' + distText(o) + '</span>' : '<span>' + esc(o.name) + '没有与你共享位置</span>';
          html += '</div><button class="fm-x" data-act="close" title="关闭">' + NS.symSvg('xmark', 10) + '</button></div>';
          html += '<div class="fm-acts">' + actBtn('contact', 'contact', '联系人') + (located(o) ? actBtn('route', 'route', '路线') : actBtn('ask', 'bell', o.asked ? '已请求' : '请求位置', o.asked)) + '</div>';
          if (located(o)) html += '<div class="fm-sec"><div class="fm-line"><span>通知</span><button class="mx-btn mx-small" data-act="pnotify">添加…</button></div>' +
            (o.notify.length ? o.notify.map(n => '<div class="fm-line fm-sub"><span>' + (NOTI.find(x => x[0] === n) || ['', () => ''])[1](o.name) + '</span><button class="fm-mini" data-act="unnotify" data-n="' + n + '">移除</button></div>').join('') : '<p class="fm-note">' + esc(o.name) + '到达或离开某个位置时，你可以收到通知。</p>') + '</div>';
          html += '<div class="fm-sec"><button class="fm-link" data-act="mine">' + (o.mine ? '停止共享我的位置' : '共享我的位置') + '</button>' + (o.mine && o.until ? '<p class="fm-note">共享到 ' + fmtTime(o.until) + '</p>' : '') +
            '<button class="fm-link fm-red" data-act="removep">移除' + esc(o.name) + '</button></div>';
          return html;
        }
        html += '<span>' + esc(o.addr) + '</span><span>' + ago(o.t) + ' · ' + distText(o) + '</span></div>' + (k === 'devices' ? batHtml(o.bat) : '') + '<button class="fm-x" data-act="close" title="关闭">' + NS.symSvg('xmark', 10) + '</button></div>';
        if (o.erase) html += '<div class="fm-banner fm-banner-r"><b>等待抹掉</b><span>这台设备下次连接网络时会被抹掉。</span><button class="mx-btn mx-small" data-act="unerase">取消抹掉</button></div>';
        else if (o.lost) html += '<div class="fm-banner"><b>' + (k === 'items' ? '丢失模式已开启' : '已标记为丢失') + '</b><span>启用于 ' + fmtTime(o.lost.at) + (o.lost.phone ? ' · 联系电话 ' + esc(o.lost.phone) : '') + '</span>' + (o.lost.msg ? '<span>“' + esc(o.lost.msg) + '”</span>' : '') + '</div>';
        html += '<div class="fm-acts">' + actBtn('sound', 'speaker', '播放声音', !!o.erase) + actBtn('route', 'route', '路线', dist(o, ME) < 40) + '</div>';
        html += '<div class="fm-sec"><div class="fm-line"><span>' + (k === 'items' ? '被遗留时通知' : '找到时通知') + '</span>' + ui.switchHtml(o.notify, 'data-act="notify"') + '</div><p class="fm-note">' +
          (k === 'items' ? '离开“' + esc(o.name) + '”时，你会在设备上收到通知。' : '下次找到这台设备的位置时，你会收到通知。') + '</p></div>';
        html += '<div class="fm-sec"><div class="fm-line"><span>' + (k === 'items' ? '丢失模式' : '标记为丢失') + '</span>' + (o.lost ? '<button class="mx-btn mx-small" data-act="unlost">关闭</button>' : '<button class="mx-btn mx-small" data-act="lost"' + (o.erase ? ' disabled' : '') + '>启用</button>') + '</div></div>';
        if (k === 'devices' && !o.thisMac) html += '<div class="fm-sec">' + (o.type !== 'buds' && !o.erase ? '<button class="fm-link fm-red" data-act="erase">抹掉此设备</button>' : '') + '<button class="fm-link fm-red" data-act="remove">移除此设备</button></div>';
        if (k === 'items') html += '<div class="fm-sec"><button class="fm-link" data-act="rename">重命名物品…</button><button class="fm-link fm-red" data-act="remove">移除物品</button></div>';
        return html;
      }
      function renderCard() {
        if (!cardOpen || !Fm.sel) { cardL.innerHTML = ''; return; }
        cardL.innerHTML = '<div class="fm-card">' + cardHtml() + '</div>';
        placeCard();
      }
      function placeCard() {
        const c = cardL.firstChild; if (!c) return;
        const pin = Fm.sel && pinsEl.querySelector('[data-k="' + Fm.sel.k + '"][data-id="' + Fm.sel.id + '"]');
        const w = mw(), hh = mh(), cw = c.offsetWidth, ch = c.offsetHeight;
        let x = w - cw - 14, y = 62;
        if (pin && pin._sx != null) { x = pin._sx + 30; y = pin._sy - 60; if (x + cw > w - 10) x = pin._sx - cw - 30; }
        c.style.left = clamp(x, 10, Math.max(10, w - cw - 10)) + 'px';
        c.style.top = clamp(y, 58, Math.max(58, hh - ch - 10)) + 'px';
      }
      function refresh() { renderList(); renderPins(); renderCard(); api.refreshMenus(); }
      function commit() { save(); refresh(); }
      Fm.select = function (k, id, fly) {
        Fm.sel = { k, id }; cardOpen = true;
        const o = k === 'me' ? ME : find(k, id);
        refresh();
        if (fly !== false && o && (k === 'me' || located(o))) flyTo(o.x, o.y, Math.max(view.z, .75));
      };
      Fm.showCard = () => { if (Fm.sel) { cardOpen = true; renderCard(); } };
      Fm.setSeg = s => {
        Fm.seg = s; store.set('seg', s);
        body.querySelectorAll('.fm-segw .mx-seg button').forEach(b => b.classList.toggle('mx-on', b.dataset.v === s));
        if (Fm.sel && Fm.sel.k !== s && !(s === 'people' && Fm.sel.k === 'me')) { Fm.sel = null; cardOpen = false; }
        refresh();
        if (!Fm.sel) fitAll();
      };
      const deselect = () => { if (!Fm.sel) return; Fm.sel = null; cardOpen = false; refresh(); };

      /* ---------- 动作 ---------- */
      const confirm = (title, message, label) => api.alert({ title, message, buttons: [{ label, danger: true }, { label: '取消', cancel: true }] }).then(r => r.index === 0);
      function playSound(k, o) {
        chirp(k === 'items' ? 4 : 3);
        const pin = pinsEl.querySelector('[data-k="' + k + '"][data-id="' + o.id + '"]');
        if (pin) { pin.classList.remove('fm-ring'); void pin.offsetWidth; pin.classList.add('fm-ring'); }
        api.notify({ title: '已播放声音', body: '已在“' + o.name + '”上播放声音。' });
      }
      function lostFlow(k, o) {
        const item = k === 'items', name = o.name;
        const steps = [
          '<div class="fm-lf-ic">' + g('lock', 30) + '</div><h3>' + (item ? '开启丢失模式' : '将“' + esc(name) + '”标记为丢失') + '</h3><p>' + (item
            ? '开启丢失模式后，别人用手机靠近“' + esc(name) + '”时可以看到你的联系方式；它被找到时你会收到通知。'
            : '“' + esc(name) + '”会被远程锁定，屏幕上显示你留下的电话号码和信息，Apple Pay 中的卡片会被暂停。找到设备时你会收到通知。') + '</p>',
          '<h3>输入电话号码</h3><p>输入一个可以联系到你的电话号码，它会显示在' + (item ? '物品信息里' : '设备的锁定屏幕上') + '。</p><input class="mx-field fm-lf-in" data-f="phone" placeholder="电话号码（可选）" maxlength="20">',
          '<h3>输入信息</h3><p>这段信息会和电话号码一起显示。</p><textarea class="mx-field fm-lf-in" data-f="msg" rows="3" maxlength="80">' + (item ? '这是我丢失的' + esc(name) + '，请联系我，谢谢！' : '这台设备已丢失。请与我联系。') + '</textarea>'
        ];
        const sh = api.sheet('<div class="mx-sheet-pad fm-lf"></div><div class="mx-sheet-btns"><button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="next"></button></div>', { width: 380 });
        let i = 0; const val = { phone: '', msg: '' };
        const pad = sh.el.querySelector('.fm-lf'), next = sh.el.querySelector('[data-a=next]');
        const show = () => {
          pad.innerHTML = steps[i] + '<div class="fm-lf-dots">' + steps.map((_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div>';
          next.textContent = i === steps.length - 1 ? '启用' : '继续';
          const inp = pad.querySelector('.fm-lf-in');
          if (inp) { if (val[inp.dataset.f]) inp.value = val[inp.dataset.f]; inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') sh.close(); if (e.key === 'Enter' && inp.tagName === 'INPUT') go(); }); setTimeout(() => inp.focus(), 60); }
        };
        const go = () => {
          const inp = pad.querySelector('.fm-lf-in'); if (inp) val[inp.dataset.f] = inp.value.trim();
          if (i < steps.length - 1) { i++; show(); return; }
          const x = find(k, o.id); if (x) { x.lost = { at: Date.now(), phone: val.phone, msg: val.msg }; x.notify = true; commit(); }
          sh.close();
          api.notify({ title: item ? '丢失模式已开启' : '已标记为丢失', body: '“' + name + '”' + (item ? '已进入丢失模式。' : '已锁定，找到时会通知你。') });
        };
        sh.el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'cancel') sh.close(); else go(); });
        show();
      }
      function act(a, btn) {
        const s = Fm.sel; if (!s) return;
        const o = s.k === 'me' ? null : find(s.k, s.id);
        if (a === 'close') { cardOpen = false; renderCard(); return; }
        if (a === 'share') { D.share = !D.share; commit(); api.notify({ title: '查找', body: D.share ? '已开始共享你的位置。' : '已停止共享你的位置。' }); return; }
        if (!o) return;
        if (a === 'contact') S.openApp('contacts');
        else if (a === 'route') api.openApp('maps');
        else if (a === 'sound') playSound(s.k, o);
        else if (a === 'notify') { o.notify = !o.notify; save(); renderCard(); }
        else if (a === 'lost') lostFlow(s.k, o);
        else if (a === 'unlost') confirm('要关闭' + (s.k === 'items' ? '丢失模式' : '“标记为丢失”') + '吗？', '“' + o.name + '”将不再显示你的联系信息。', '关闭').then(ok => { if (ok) { o.lost = null; commit(); } });
        else if (a === 'erase') confirm('要抹掉“' + o.name + '”吗？', '这台设备上的所有内容和设置都会被删除，之后将无法再定位它。如果设备现在离线，会在下次联网时抹掉。', '抹掉').then(ok => {
          if (!ok) return; o.erase = 'pending'; commit(); api.notify({ title: '等待抹掉', body: '“' + o.name + '”会在下次联网时被抹掉。' });
        });
        else if (a === 'unerase') { o.erase = false; commit(); }
        else if (a === 'remove') confirm('要移除“' + o.name + '”吗？', s.k === 'items' ? '移除后，这个物品可以被别人的 Apple 账户配对。' : '设备会从你的 Apple 账户中移除，“查找”将无法再定位它。', '移除').then(ok => {
          if (!ok) return; const c = coll(s.k); c.splice(c.indexOf(o), 1); Fm.sel = null; cardOpen = false; commit();
        });
        else if (a === 'rename') api.alert({ title: '重命名物品', input: { value: o.name }, buttons: [{ label: '重命名' }, { label: '取消', cancel: true }] }).then(r => { const n = (r.value || '').trim(); if (r.index === 0 && n) { o.name = n; commit(); } });
        else if (a === 'pnotify') api.menu(NOTI.map(n => ({ label: n[1](o.name), checked: o.notify.includes(n[0]), action: () => { const i = o.notify.indexOf(n[0]); if (i >= 0) o.notify.splice(i, 1); else o.notify.push(n[0]); commit(); } })), { anchor: btn, side: 'bottom', align: 'end', gap: 2 });
        else if (a === 'unnotify') { o.notify = o.notify.filter(n => n !== btn.dataset.n); commit(); }
        else if (a === 'mine') {
          if (o.mine) confirm('要停止与' + o.name + '共享位置吗？', o.name + '将无法再看到你的位置。', '停止共享').then(ok => { if (ok) { o.mine = false; o.until = 0; commit(); } });
          else api.menu(durMenu(d => { o.mine = true; o.until = d; commit(); api.notify({ title: '查找', body: '已开始与' + o.name + '共享你的位置。' }); }), { anchor: btn, side: 'bottom', align: 'start', gap: 2 });
        } else if (a === 'removep') confirm('要移除' + o.name + '吗？', '你将停止与' + o.name + '共享位置，也不会再看到对方的位置。', '移除').then(ok => {
          if (!ok) return; D.people = D.people.filter(x => x !== o); Fm.sel = null; cardOpen = false; commit();
        });
        else if (a === 'ask') {
          o.asked = true; commit();
          api.notify({ title: '已发送请求', body: '已请求' + o.name + '与你共享位置。' });
          api.timeout(() => {
            const p = find('people', o.id); if (!p || p.theyShare) return;
            Object.assign(p, { theyShare: true, asked: false, x: 2210, y: 1470, addr: '新区 · 东环路 66 号', place: '转角咖啡', t: Date.now() });
            commit(); api.notify({ title: '查找', body: p.name + '现在与你共享位置。' });
            if (Fm.sel && Fm.sel.id === p.id) flyTo(p.x, p.y, Math.max(view.z, .75));
          }, 6000);
        }
      }
      function durMenu(fn) {
        const eod = new Date(); eod.setHours(23, 59, 0, 0);
        return [{ label: '共享一小时', action: () => fn(Date.now() + 36e5) }, { label: '共享到今天结束', action: () => fn(eod.getTime()) }, { label: '始终共享', action: () => fn(0) }];
      }
      function form(title, inner, okLabel, onOk) {
        const sh = api.sheet('<div class="mx-sheet-pad fm-form"><h3>' + title + '</h3>' + inner + '</div><div class="mx-sheet-btns"><button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="ok">' + okLabel + '</button></div>', { width: 380 });
        const f = {};
        ui.bindControls(sh.el, (k, v) => { f[k] = v; });
        const ok = () => { if (onOk(f, sh.el) !== false) sh.close(); };
        sh.el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { if (b.dataset.a === 'ok') ok(); else sh.close(); } });
        sh.el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') sh.close(); }));
        setTimeout(() => { const i = sh.el.querySelector('input'); if (i) i.focus(); }, 280);
        return sh;
      }
      Fm.addItem = () => {
        let type = 'key';
        const sh = form('添加物品', '<p>把 AirTag 放在 Mac 旁边，为它选取一个名称和图标。</p><div class="fm-types">' + ITEM_TYPES.map((t, i) => '<button data-t="' + t[0] + '" class="' + (i ? '' : 'on') + '">' + g(t[0], 22) + '<span>' + t[1] + '</span></button>').join('') + '</div>' +
          '<label class="fm-fr"><span>名称</span><input class="mx-field" data-f="n" placeholder="钥匙" maxlength="16"></label>', '添加', (f, el) => {
          const n = el.querySelector('[data-f=n]').value.trim() || ITEM_TYPES.find(t => t[0] === type)[1];
          const it = { id: uid('i'), name: n, type, x: ME.x + (Math.random() * 10 - 5), y: ME.y + (Math.random() * 10 - 5), addr: ME.addr, place: ME.place, t: Date.now(), notify: true, lost: null };
          D.items.push(it); save();
          if (Fm.seg !== 'items') Fm.setSeg('items');
          Fm.select('items', it.id);
          api.notify({ title: '已添加物品', body: '“' + n + '”已添加到“查找”。' });
        });
        sh.el.addEventListener('click', e => {
          const b = e.target.closest('[data-t]'); if (!b) return;
          type = b.dataset.t; sh.el.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b));
          const inp = sh.el.querySelector('[data-f=n]'); inp.placeholder = ITEM_TYPES.find(t => t[0] === type)[1];
        });
      };
      Fm.addPerson = () => {
        const have = new Set(D.people.map(p => p.name));
        const cands = (NS.people ? NS.people(S).all() : []).filter(c => !have.has(c.name));
        if (!cands.length) { api.alert({ title: '没有可添加的联系人', message: '“通讯录”里的所有联系人都已经在列表中。' }); return; }
        form('共享我的位置', '<p>选取要与之共享位置的联系人。对方也可以选择与你共享位置。</p><label class="fm-fr"><span>联系人</span>' + ui.popupHtml(cands.map(c => ({ v: c.id, label: c.name })), cands[0].id, 'data-k="c"') + '</label>' +
          '<label class="fm-fr"><span>时长</span>' + ui.popupHtml([{ v: 'h', label: '共享一小时' }, { v: 'd', label: '共享到今天结束' }, { v: 'f', label: '始终共享' }], 'f', 'data-k="d"') + '</label>', '发送', f => {
          const c = cands.find(x => x.id === (f.c || cands[0].id)), d = f.d || 'f';
          const eod = new Date(); eod.setHours(23, 59, 0, 0);
          const p = { id: uid('p'), name: c.name, col: c.color || 0, x: 0, y: 0, addr: '', place: '', t: 0, theyShare: false, mine: true, until: d === 'h' ? Date.now() + 36e5 : d === 'd' ? eod.getTime() : 0, notify: [] };
          D.people.push(p); save();
          if (Fm.seg !== 'people') Fm.setSeg('people');
          Fm.select('people', p.id, false);
          api.notify({ title: '查找', body: '已开始与' + c.name + '共享你的位置。' });
        });
      };

      /* ---------- 事件 ---------- */
      ui.bindControls(body.querySelector('.fm-segw'), (k, v) => { if (k === 'seg') Fm.setSeg(v); });
      list.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (b) { if (b.dataset.a === 'addp') Fm.addPerson(); else Fm.addItem(); return; }
        const r = e.target.closest('.fm-ri'); if (r) Fm.select(r.dataset.k, r.dataset.id);
      });
      function rowMenu(k, id) {
        if (k === 'me') return [{ label: '显示信息', action: () => Fm.select('me', 'me') }, { label: D.share ? '停止共享我的位置' : '共享我的位置', action: () => { Fm.sel = { k: 'me', id: 'me' }; act('share'); } }];
        const o = find(k, id); if (!o) return [];
        const run = a => () => { Fm.select(k, id, false); act(a); };
        return [{ label: '显示信息', action: () => Fm.select(k, id) },
          k !== 'people' ? { label: '播放声音', disabled: !!o.erase, action: run('sound') } : null,
          located(o) ? { label: '路线', action: () => api.openApp('maps') } : null, '-',
          k === 'people' ? { label: o.mine ? '停止共享我的位置' : '共享我的位置…', action: run('mine') } : { label: o.lost ? (k === 'items' ? '关闭丢失模式' : '关闭“标记为丢失”') : (k === 'items' ? '开启丢失模式…' : '标记为丢失…'), disabled: !!o.erase, action: run(o.lost ? 'unlost' : 'lost') },
          k === 'people' ? { label: '移除' + o.name + '…', action: run('removep') } : o.thisMac ? null : { label: k === 'items' ? '移除物品…' : '移除此设备…', action: run('remove') }];
      }
      list.addEventListener('contextmenu', e => { e.preventDefault(); const r = e.target.closest('.fm-ri'); if (r) api.menu(rowMenu(r.dataset.k, r.dataset.id), S.evPos(e)); });
      pinsEl.addEventListener('click', e => { const p = e.target.closest('.fm-pin'); if (p) Fm.select(p.dataset.k, p.dataset.id); });
      pinsEl.addEventListener('contextmenu', e => { e.preventDefault(); const p = e.target.closest('.fm-pin'); if (p) api.menu(rowMenu(p.dataset.k, p.dataset.id), S.evPos(e)); });
      cardL.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.dataset.act, b); });
      map.querySelector('.fm-ctrls').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) Fm.zoom(+b.dataset.z); });
      let start = null;
      map.addEventListener('pointerdown', e => { if (!e.target.closest('.fm-pin,.fm-card,.fm-ctrls')) { try { map.setPointerCapture(e.pointerId); } catch (err) { /* 合成事件 */ } } });
      OSSim.u.drag(map, {
        threshold: 4,
        filter: e => !e.target.closest('.fm-pin,.fm-card,.fm-ctrls'),
        start: () => { cancelAnimationFrame(anim); start = { x: view.cx, y: view.cy }; map.classList.add('fm-dragging'); },
        move: (e, p) => { view.cx = clamp(start.x - p.dx / view.z, -400, MW + 400); view.cy = clamp(start.y - p.dy / view.z, -400, MH + 400); layout(); },
        end: () => map.classList.remove('fm-dragging'),
        tap: () => { if (cardOpen) { cardOpen = false; renderCard(); } }
      });
      map.addEventListener('wheel', e => {
        if (e.target.closest('.fm-card')) return;
        e.preventDefault();
        const r = map.getBoundingClientRect(), k = r.width / mw();
        const mx = (e.clientX - r.left) / k, my = (e.clientY - r.top) / k;
        const wx = view.cx + (mx - mw() / 2) / view.z, wy = view.cy + (my - mh() / 2) / view.z;
        cancelAnimationFrame(anim);
        view.z = clamp(view.z * Math.exp(-e.deltaY * .0016), .22, 3);
        view.cx = wx - (mx - mw() / 2) / view.z; view.cy = wy - (my - mh() / 2) / view.z;
        layout();
      }, { passive: false });
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'loc') Fm.locate();
        else if (Fm.sel) Fm.showCard(); else { if (Fm.seg !== 'people') Fm.setSeg('people'); Fm.select('me', 'me'); }
      });
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => layout()); ro.observe(map); api.cleanup(() => ro.disconnect()); }

      /* 李华在公园里慢跑；共享到期自动停止；相对时间刷新 */
      let tickN = 0;
      api.interval(() => {
        const p = D.people.find(x => x.jog != null && x.theyShare);
        let ch = false;
        if (p) {
          const seg = Math.floor(p.jog) % JOG.length, f = p.jog - Math.floor(p.jog), a = JOG[seg], b = JOG[(seg + 1) % JOG.length];
          p.x = a[0] + (b[0] - a[0]) * f; p.y = a[1] + (b[1] - a[1]) * f; p.t = Date.now();
          p.jog = (p.jog + .06) % JOG.length; ch = true;
        }
        D.people.forEach(x => { if (x.mine && x.until && Date.now() > x.until) { x.mine = false; x.until = 0; ch = true; api.notify({ title: '查找', body: '已停止与' + x.name + '共享你的位置（共享时间已到）。' }); } });
        if (ch) save();
        if (Fm.seg === 'people' && p) { const pin = pinsEl.querySelector('[data-id="' + p.id + '"]'); if (pin) { pin.dataset.x = p.x; pin.dataset.y = p.y; layout(); } }
        if (++tickN % 8 === 0 || (Fm.seg === 'people')) { const top = list.scrollTop; renderList(); list.scrollTop = top; if (cardOpen && Fm.sel && Fm.sel.k !== 'me' && !cardL.contains(document.activeElement)) { cardL.firstChild && (cardL.firstChild.innerHTML = cardHtml()); } }
      }, 4000);

      view.z = .5;
      renderList(); renderPins();
      requestAnimationFrame(() => fitAll(true));
    }
  });
})();
