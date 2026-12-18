/* ===========================================================
   macOS 应用 · 家庭（Sequoia 风格）
   侧栏：家庭 / 自动化 / 分类（空调、灯光、安全、扬声器和电视、水）/ 房间
   主区：自绘渐变墙纸 + 状态胶囊 + 场景 + 摄像头 + 按房间的配件方块
   方块：点图标开关、点卡片打开控制面板（灯：亮度 + 颜色；空调：目标温度 + 模式；窗帘：开合度；门锁；摄像头自绘画面…）
   自动化：开关、立即运行、新建/删除；定时自动化由 init(S) 的计时器真的按时运行（应用没开也会跑）
   全部状态存在 app store 的 state 里
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp, uid } = OSSim.u;

  /* ---------------- 自绘图标（24 视框，实心为主） ---------------- */
  const F = d => '<path d="' + d + '" fill="currentColor"/>';
  const L = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const IC = {
    bulb: F('M12 2.4a6.6 6.6 0 0 0-4 11.9c.6.5 1 1.1 1 1.9v.9h6v-.9c0-.8.4-1.4 1-1.9a6.6 6.6 0 0 0-4-11.9Z') + '<rect x="9" y="18.2" width="6" height="1.9" rx=".95" fill="currentColor"/><rect x="10.1" y="20.8" width="3.8" height="1.6" rx=".8" fill="currentColor"/>',
    snow: L('M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.4 3.9 12 6.2l2.6-2.3M9.4 20.1 12 17.8l2.6 2.3', 1.8),
    flame: F('M12.2 2.2c.5 3.1 4.9 5.3 4.9 10.3a5.1 5.1 0 0 1-10.2 0c0-2.4 1.2-3.9 2.3-5 .2 1.6.8 2.6 1.8 3.1-.4-3.3.3-6.1 1.2-8.4Z'),
    thermo: L('M10 14.2V4.5a2 2 0 0 1 4 0v9.7a4 4 0 1 1-4 0Z', 1.8) + '<circle cx="12" cy="17.4" r="2.1" fill="currentColor"/>' + L('M12 15.3V9', 2),
    fan: F('M12 10.2c.6-3.3-.2-6.9 2.7-7.6 2.6-.6 4.4 2.4 2.6 4.6-1.3 1.6-3.4 2.1-5.3 3ZM13.8 12c3.3.6 6.9-.2 7.6 2.7.6 2.6-2.4 4.4-4.6 2.6-1.6-1.3-2.1-3.4-3-5.3ZM12 13.8c-.6 3.3.2 6.9-2.7 7.6-2.6.6-4.4-2.4-2.6-4.6 1.3-1.6 3.4-2.1 5.3-3ZM10.2 12c-3.3-.6-6.9.2-7.6-2.7-.6-2.6 2.4-4.4 4.6-2.6 1.6 1.3 2.1 3.4 3 5.3Z') + '<circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    drop: F('M12 2.6c3.2 4.2 6.3 7.9 6.3 11.6a6.3 6.3 0 0 1-12.6 0c0-3.7 3.1-7.4 6.3-11.6Z'),
    blinds: '<rect x="3" y="2.6" width="18" height="2.6" rx="1.1" fill="currentColor"/>' + L('M5 8.2h14M5 11.6h14M5 15h14M5 18.4h14', 2.2) + L('M12 5.2v14', 1),
    lock: '<rect x="4.6" y="10.4" width="14.8" height="11" rx="2.6" fill="currentColor"/>' + L('M8 10.6V7.6a4 4 0 0 1 8 0v3', 2.2),
    unlock: '<rect x="4.6" y="10.4" width="14.8" height="11" rx="2.6" fill="currentColor"/>' + L('M8 10.6V7.6a4 4 0 0 1 7.8-1.2', 2.2),
    camera: '<rect x="2.4" y="6.4" width="13.4" height="11.2" rx="2.6" fill="currentColor"/>' + F('M17.2 10.6 21.6 7.8v8.4l-4.4-2.8Z'),
    tv: '<rect x="2.4" y="4" width="19.2" height="12.8" rx="2.2" fill="currentColor"/><rect x="7.5" y="18.6" width="9" height="1.9" rx=".95" fill="currentColor"/>',
    speaker: F('M12 2.8c3.6 0 6 1.2 6 3.4v11.6c0 2.2-2.4 3.4-6 3.4s-6-1.2-6-3.4V6.2c0-2.2 2.4-3.4 6-3.4Z') + '<ellipse cx="12" cy="6.2" rx="4.3" ry="1.5" fill="#fff" opacity=".55"/>',
    outlet: '<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.4" fill="currentColor"/><rect x="8.4" y="8" width="1.8" height="4.4" rx=".9" fill="#fff"/><rect x="13.8" y="8" width="1.8" height="4.4" rx=".9" fill="#fff"/><circle cx="12" cy="16" r="1.4" fill="#fff"/>',
    valve: F('M9 9h6v3.4a3 3 0 0 1-6 0Z') + '<rect x="11" y="3" width="2" height="6.4" fill="currentColor"/><rect x="7.4" y="2.4" width="9.2" height="2.2" rx="1.1" fill="currentColor"/>' + L('M7.2 16.6 6 19.4M12 17.4v3.2M16.8 16.6l1.2 2.8', 1.8),
    leak: F('M12 2.6c2.6 3.4 5 6.2 5 9.2a5 5 0 0 1-10 0c0-3 2.4-5.8 5-9.2Z') + L('M3 19.4c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0', 1.8),
    door: '<rect x="5.4" y="2.6" width="11.6" height="18.8" rx="1.6" fill="currentColor"/><circle cx="14.4" cy="12.4" r="1.2" fill="#fff"/>' + L('M19.4 6v12', 1.8),
    house: F('M12 3.2 2.6 11h2.6v9.4h5.2v-6h3.2v6h5.2V11h2.6Z'),
    walk: '<circle cx="13.6" cy="3.9" r="2" fill="currentColor"/>' + L('M9 10.4l3.2-2.4 3 1 1.4 3.6 2.6 1M12.2 8l-1.6 6.4 3.4 2.8-1 4.6M10.6 14.4 7.6 21', 2.1),
    moon: F('M14.6 2.8a8.8 8.8 0 1 0 6.6 13.6A7.6 7.6 0 0 1 14.6 2.8Z'),
    sun: '<circle cx="12" cy="12" r="4.4" fill="currentColor"/>' + L('M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7', 2),
    sunset: '<circle cx="12" cy="15" r="4.2" fill="currentColor"/>' + L('M2.6 19.6h18.8M12 4v4M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6', 2),
    film: '<path fill="currentColor" fill-rule="evenodd" d="M5.4 3.6h13.2a2.4 2.4 0 0 1 2.4 2.4v12a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 18V6a2.4 2.4 0 0 1 2.4-2.4ZM5 6v2h2V6Zm0 5v2h2v-2Zm0 5v2h2v-2Zm12-10v2h2V6Zm0 5v2h2v-2Zm0 5v2h2v-2Zm-6.6-6.6v5.2L15 12Z"/>',
    sparkle: F('M12 2.4c.7 4.6 2.9 6.9 7.6 7.6-4.7.7-6.9 3-7.6 7.6-.7-4.6-2.9-6.9-7.6-7.6 4.7-.7 6.9-3 7.6-7.6ZM19 14.6c.3 2 1.2 3 3.2 3.3-2 .3-2.9 1.2-3.2 3.2-.3-2-1.2-2.9-3.2-3.2 2-.3 2.9-1.3 3.2-3.3Z'),
    coffee: F('M4 8h12v6.4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z') + L('M16 9.6h1.6a2.6 2.6 0 0 1 0 5.2H16M7.4 2.8c-.8 1 .8 1.8 0 3M11 2.8c-.8 1 .8 1.8 0 3', 1.8),
    clock: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="2.2"/>' + L('M12 7.2V12l3.2 2.1', 2.2),
    power: L('M12 3v8.4M7.2 6.2a7.6 7.6 0 1 0 9.6 0', 2.4),
    plus: L('M12 5v14M5 12h14', 2.2),
    xmark: L('M6.5 6.5l11 11M17.5 6.5l-11 11', 2.2),
    play: F('M8 5.2v13.6L19 12Z'),
    pause: '<rect x="6.6" y="5" width="3.8" height="14" rx="1" fill="currentColor"/><rect x="13.6" y="5" width="3.8" height="14" rx="1" fill="currentColor"/>',
    shield: F('M12 2.4 4.4 5.4v5.8c0 4.8 3.2 8.8 7.6 10.4 4.4-1.6 7.6-5.6 7.6-10.4V5.4Z'),
    minus: L('M5 12h14', 2.4),
    sofa: F('M5 8.6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v1.6a2.6 2.6 0 0 0-2.4 2.6v1H7.4v-1A2.6 2.6 0 0 0 5 10.2Z') + F('M3.6 11.4a1.8 1.8 0 0 1 2 1.8v2.2h12.8v-2.2a1.8 1.8 0 0 1 3.6 0v5.2a1.4 1.4 0 0 1-1.4 1.4h-.8v1.4h-2v-1.4H6.2v1.4h-2v-1.4h-.8A1.4 1.4 0 0 1 2 18.4v-5.2a1.8 1.8 0 0 1 1.6-1.8Z'),
    bed: F('M2.4 5.4h2.2v7.2h15a2.4 2.4 0 0 1 2.4 2.4v4.4h-2.2V17.6H4.6v1.8H2.4Z') + '<circle cx="7.4" cy="9.8" r="2.1" fill="currentColor"/><rect x="10.6" y="8" width="9.4" height="3.8" rx="1.6" fill="currentColor"/>',
    fork: L('M7 2.8v6.4a2.4 2.4 0 0 0 4.8 0V2.8M9.4 2.8v18.4M16.6 21.2V2.8c-2 .8-3.2 3.4-3.2 6.6v3.8h3.2', 2),
    leaf: F('M20.4 3.4C11 3 4.4 7.4 4.4 14.2c0 1.4.4 2.8 1.2 3.9 1-3.4 3.6-6.4 7.4-8.2-3 2.2-5.2 5.2-6.2 8.6 1.2 1 2.8 1.6 4.4 1.6 6.6 0 9.8-6.2 9.2-16.7Z'),
    desk: '<rect x="2.4" y="7" width="19.2" height="2.6" rx="1" fill="currentColor"/>' + L('M4.6 9.6V20M19.4 9.6V20M13 9.6v6.4h6.4', 2)
  };
  const ic = (n, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24">' + (IC[n] || '') + '</svg>';

  /* ---------------- 配件种类 ---------------- */
  // cat：所属分类；c：开启时图标颜色；ro：只读传感器
  const KIND = {
    light: { n: '灯', cat: 'light', c: '#ffb800', ic: 'bulb' },
    ac: { n: '空调', cat: 'climate', c: '#32ade6', ic: 'snow' },
    sensor: { n: '温湿度传感器', cat: 'climate', c: '#30b0c7', ic: 'thermo', ro: true },
    purifier: { n: '空气净化器', cat: 'climate', c: '#34c759', ic: 'fan' },
    humid: { n: '加湿器', cat: 'climate', c: '#32ade6', ic: 'drop' },
    blinds: { n: '窗帘', cat: null, c: '#30b0c7', ic: 'blinds' },
    lock: { n: '门锁', cat: 'security', c: '#30b0c7', ic: 'lock' },
    camera: { n: '摄像头', cat: 'security', c: '#8e8e93', ic: 'camera' },
    contact: { n: '门窗传感器', cat: 'security', c: '#30b0c7', ic: 'door', ro: true },
    tv: { n: '电视', cat: 'media', c: '#5e5ce6', ic: 'tv' },
    speaker: { n: '扬声器', cat: 'media', c: '#ff375f', ic: 'speaker' },
    outlet: { n: '插座', cat: null, c: '#34c759', ic: 'outlet' },
    valve: { n: '洒水器', cat: 'water', c: '#32ade6', ic: 'valve' },
    leak: { n: '漏水传感器', cat: 'water', c: '#32ade6', ic: 'leak', ro: true }
  };
  const CATS = [['climate', '空调', 'snow', '#32ade6'], ['light', '灯光', 'bulb', '#ffb800'], ['security', '安全', 'lock', '#30b0c7'], ['media', '扬声器和电视', 'tv', '#5e5ce6'], ['water', '水', 'drop', '#32ade6']];
  const LCOL = [['暖白', '#ffc46b'], ['自然光', '#ffe2a8'], ['冷白', '#d6e8ff'], ['红色', '#ff5b4f'], ['橙色', '#ff9f2e'], ['黄色', '#ffd84d'], ['绿色', '#4fd16b'], ['青色', '#3fd0e6'], ['蓝色', '#4a8dff'], ['紫色', '#a774ff'], ['粉色', '#ff6fb1']];
  const MODES = [['cool', '制冷'], ['heat', '制热'], ['auto', '自动']];
  const TRACKS = ['晚风 · 林间合唱团', '海边的星期天 · 小满乐队', '慢慢来 · 青柠', '雨夜咖啡馆 · 鲸鱼音乐精选'];
  const WALLS = [['dawn', '晨曦', 'radial-gradient(120% 90% at 85% 10%,#ffd2a1 0%,rgba(255,210,161,0) 55%),radial-gradient(90% 80% at 10% 90%,#c86b9a 0%,rgba(200,107,154,0) 60%),linear-gradient(160deg,#f29c6b,#d9708f 45%,#7d5ba6)'],
    ['bay', '海湾', 'radial-gradient(110% 80% at 80% 0%,#9fe3f0 0%,rgba(159,227,240,0) 55%),radial-gradient(90% 90% at 0% 100%,#1e5aa8 0%,rgba(30,90,168,0) 65%),linear-gradient(170deg,#4fb3c9,#2f7fbf 50%,#24467f)'],
    ['forest', '森林', 'radial-gradient(100% 80% at 90% 10%,#d7eaa0 0%,rgba(215,234,160,0) 50%),radial-gradient(90% 90% at 0% 100%,#1d4d3a 0%,rgba(29,77,58,0) 65%),linear-gradient(165deg,#8cbf6e,#3f8a5c 50%,#204a3f)'],
    ['night', '夜空', 'radial-gradient(80% 60% at 75% 15%,#6b5bd6 0%,rgba(107,91,214,0) 60%),radial-gradient(100% 90% at 10% 100%,#0c1a3d 0%,rgba(12,26,61,0) 60%),linear-gradient(175deg,#3a3f8f,#232861 55%,#11143a)'],
    ['dune', '沙丘', 'radial-gradient(110% 80% at 20% 0%,#fff1cf 0%,rgba(255,241,207,0) 55%),radial-gradient(100% 90% at 100% 100%,#a8643b 0%,rgba(168,100,59,0) 60%),linear-gradient(160deg,#e9c48f,#cf935c 50%,#8c5636)'],
    ['graphite', '石墨', 'radial-gradient(100% 80% at 80% 0%,#8d939d 0%,rgba(141,147,157,0) 55%),linear-gradient(170deg,#5d636d,#3a3e45 55%,#1f2226)']];
  const TRIG = [['time', '特定时间'], ['sunrise', '日出时'], ['sunset', '日落时'], ['arrive', '第一个人到家时'], ['leave', '最后一人离开家时']];
  const SUN = { sunrise: '06:40', sunset: '17:20' };
  const SCENE_IC = ['house', 'walk', 'moon', 'sun', 'film', 'sparkle', 'coffee', 'power'];
  const SCENE_COL = ['#ff9500', '#5e5ce6', '#5856d6', '#ff9f0a', '#ff2d55', '#34c759', '#a2845e', '#8e8e93'];

  /* ---------------- 初始数据 ---------------- */
  function seed() {
    const a = (id, n, k, room, o) => Object.assign({ id, n, k, room, on: false, v: 100 }, o || {});
    return {
      v: 1, wp: 'dawn',
      rooms: ['客厅', '卧室', '厨房', '玄关', '阳台'],
      acc: [
        a('a1', '吸顶灯', 'light', '客厅', { on: true, v: 80, c: 0 }), a('a2', '落地灯', 'light', '客厅', { v: 60, c: 1 }), a('a3', '氛围灯带', 'light', '客厅', { on: true, v: 40, c: 9 }),
        a('a4', '客厅空调', 'ac', '客厅', { on: true, v: 24, mode: 'cool', cur: 26.5 }), a('a5', '温湿度传感器', 'sensor', '客厅', { hum: 48 }), a('a6', '电视', 'tv', '客厅', { v: 30 }),
        a('a7', 'HomePod', 'speaker', '客厅', { on: true, v: 35, track: 0 }), a('a8', '客厅窗帘', 'blinds', '客厅', { on: true, v: 60 }), a('a9', '空气净化器', 'purifier', '客厅', { on: true, v: 40 }),
        a('b1', '床头灯', 'light', '卧室', { on: true, v: 30, c: 0 }), a('b2', '卧室空调', 'ac', '卧室', { v: 26, mode: 'auto', cur: 25 }), a('b3', '加湿器', 'humid', '卧室', { v: 50 }),
        a('b4', '卧室窗帘', 'blinds', '卧室', { v: 0 }),
        a('c1', '餐厅吊灯', 'light', '厨房', { v: 100, c: 1 }), a('c2', '咖啡机', 'outlet', '厨房'), a('c3', '水槽漏水传感器', 'leak', '厨房'),
        a('d1', '智能门锁', 'lock', '玄关', { on: true }), a('d2', '门口摄像头', 'camera', '玄关', { on: true, scene: 'door' }), a('d3', '走廊灯', 'light', '玄关', { v: 70, c: 0 }),
        a('d4', '大门传感器', 'contact', '玄关'),
        a('e1', '阳台灯', 'light', '阳台', { v: 100, c: 2 }), a('e2', '花园洒水器', 'valve', '阳台'), a('e3', '阳台摄像头', 'camera', '阳台', { on: true, scene: 'yard' })
      ],
      scenes: [
        { id: 's1', n: '回家', ic: 'house', c: '#ff9500', set: [['a1', { on: true, v: 80 }], ['d3', { on: true, v: 70 }], ['a8', { v: 100 }], ['a4', { on: true }], ['a7', { on: true }]] },
        { id: 's2', n: '离家', ic: 'walk', c: '#5e5ce6', set: [['k:light', { on: false }], ['k:ac', { on: false }], ['k:tv', { on: false }], ['k:speaker', { on: false }], ['d1', { on: true }]] },
        { id: 's3', n: '晚安', ic: 'moon', c: '#5856d6', set: [['k:light', { on: false }], ['b1', { on: true, v: 10 }], ['k:blinds', { v: 0 }], ['k:tv', { on: false }], ['d1', { on: true }]] },
        { id: 's4', n: '早安', ic: 'sun', c: '#ff9f0a', set: [['b1', { on: true, v: 60 }], ['k:blinds', { v: 100 }], ['c2', { on: true }]] },
        { id: 's5', n: '观影', ic: 'film', c: '#ff2d55', set: [['a1', { on: false }], ['a2', { on: false }], ['a3', { on: true, v: 20, c: 9 }], ['a6', { on: true }], ['a8', { v: 0 }]] }
      ],
      autos: [
        { id: 'u1', trig: 'sunset', at: '', scene: 's1', on: true, last: '' },
        { id: 'u2', trig: 'time', at: '07:00', scene: 's4', on: true, last: '' },
        { id: 'u3', trig: 'leave', at: '', scene: 's2', on: true, last: '' },
        { id: 'u4', trig: 'time', at: '23:30', scene: 's3', on: false, last: '' }
      ]
    };
  }
  function load(store) {
    const s = store.get('state', null);
    return s && s.v === 1 ? s : seed();
  }
  function targets(st, key) { return key.indexOf('k:') === 0 ? st.acc.filter(a => a.k === key.slice(2)) : st.acc.filter(a => a.id === key); }
  function applyScene(st, sc) {
    sc.set.forEach(p => targets(st, p[0]).forEach(a => {
      if (KIND[a.k].ro) return;
      Object.keys(p[1]).forEach(k => { a[k] = p[1][k]; });
      if (a.k === 'blinds') a.on = a.v > 0;
    }));
  }
  /* 场景是否"已生效"：每个目标配件的状态都和场景一致（关掉的灯不比较亮度） */
  function sceneActive(st, sc) {
    const want = new Map();   // 后面的条目覆盖前面的（例如"所有灯关闭"之后"床头灯 10%"）
    sc.set.forEach(p => targets(st, p[0]).forEach(a => { if (!KIND[a.k].ro) want.set(a, Object.assign({}, want.get(a) || {}, p[1])); }));
    if (!want.size) return false;
    for (const [a, w] of want) {
      for (const k in w) {
        if ((k === 'v' || k === 'c' || k === 'mode') && a.k !== 'blinds' && w.on === false) continue;
        if (a[k] !== w[k]) return false;
      }
    }
    return true;
  }
  const trigText = u => u.trig === 'time' ? u.at : (TRIG.find(t => t[0] === u.trig) || ['', ''])[1];
  const trigTime = u => u.trig === 'time' ? u.at : SUN[u.trig] || null;
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');

  /* ---------------- 状态文字 ---------------- */
  function roomTemp(st, room) { const ac = st.acc.find(a => a.room === room && a.k === 'ac'); return ac ? ac.cur : 23.5; }
  function roomHum(st, room) { const s = st.acc.find(a => a.room === room && a.k === 'sensor'); return s ? s.hum : null; }
  const t1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
  function stat(st, a) {
    switch (a.k) {
      case 'light': return a.on ? a.v + '%' : '关闭';
      case 'ac': return a.on ? (MODES.find(m => m[0] === a.mode) || MODES[0])[1] + '至 ' + a.v + '°' : '关闭 · 室温 ' + t1(a.cur) + '°';
      case 'sensor': return t1(roomTemp(st, a.room)) + '° · 湿度 ' + Math.round(a.hum) + '%';
      case 'purifier': return a.on ? '风速 ' + a.v + '%' : '关闭';
      case 'humid': return a.on ? '加湿至 ' + a.v + '%' : '关闭';
      case 'blinds': return a.v >= 100 ? '已打开' : a.v > 0 ? '打开 ' + a.v + '%' : '已关闭';
      case 'lock': return a.on ? '已锁定' : '未锁定';
      case 'camera': return a.on ? '实时' : '已关闭';
      case 'contact': return a.on ? '已打开' : '已关闭';
      case 'tv': return a.on ? '打开' : '关闭';
      case 'speaker': return a.on ? '正在播放' : '已暂停';
      case 'valve': return a.on ? '正在浇水' : '关闭';
      case 'leak': return '未检测到漏水';
      default: return a.on ? '打开' : '关闭';
    }
  }
  const active = a => a.k === 'blinds' ? a.v > 0 : (KIND[a.k].ro ? false : !!a.on);
  const accIcon = a => a.k === 'lock' && !a.on ? 'unlock' : a.k === 'ac' && a.on && a.mode === 'heat' ? 'flame' : KIND[a.k].ic;
  const accColor = a => a.k === 'light' ? (LCOL[a.c || 0] || LCOL[0])[1] : a.k === 'ac' && a.mode === 'heat' ? '#ff9500' : KIND[a.k].c;

  /* ---------------- 摄像头画面（自绘 SVG，CSS 动画 + 时间戳） ---------------- */
  let camN = 0;
  function camSvg(a) {
    const g = 'hmcam' + (++camN), hr = new Date().getHours(), night = hr >= 19 || hr < 6;
    let s = '<svg class="hm-cam-svg' + (night ? ' hm-cam-night' : '') + '" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd2f2"/><stop offset="1" stop-color="#dff1fb"/></linearGradient></defs>';
    if (a.scene === 'yard') {
      s += '<rect width="320" height="180" fill="url(#' + g + 's)"/><g class="hm-cloud"><ellipse cx="60" cy="34" rx="30" ry="9" fill="#fff" opacity=".9"/><ellipse cx="78" cy="28" rx="18" ry="9" fill="#fff" opacity=".9"/></g>' +
        '<path d="M0 104h320v76H0Z" fill="#7cbf5a"/><path d="M0 104c60-10 120 6 180-2s100-8 140 2v10H0Z" fill="#69ad4b"/>' +
        Array.from({ length: 14 }, (_, i) => '<rect x="' + (i * 24 + 4) + '" y="82" width="10" height="34" rx="2" fill="#e9dcc2"/>').join('') + '<rect x="0" y="90" width="320" height="5" fill="#d8c8a8"/>' +
        '<g class="hm-sway" style="transform-origin:250px 120px"><rect x="246" y="72" width="8" height="50" fill="#7a5638"/><circle cx="250" cy="58" r="30" fill="#4e9a3c"/><circle cx="232" cy="70" r="18" fill="#5aa947"/><circle cx="268" cy="68" r="20" fill="#468f35"/></g>' +
        [[40, 140, '#ff6b8a'], [64, 150, '#ffd24d'], [90, 142, '#fff'], [120, 156, '#ff9f43'], [150, 146, '#b78cff']].map(f => '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="5" fill="' + f[2] + '"/><circle cx="' + f[0] + '" cy="' + f[1] + '" r="1.8" fill="#ffcf3a"/>').join('') +
        '<g class="hm-cat"><ellipse cx="0" cy="0" rx="13" ry="6" fill="#3b3b3b"/><circle cx="12" cy="-5" r="5.5" fill="#3b3b3b"/><path d="M9-9l1.5-4 2 3.5M14-9l2-4 1 4.2" fill="#3b3b3b"/><path d="M-12-2c-6-2-8-8-6-12" stroke="#3b3b3b" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
    } else {
      s += '<rect width="320" height="180" fill="#d9cdbb"/><rect y="0" width="320" height="18" fill="#c8b9a3"/>' + Array.from({ length: 9 }, (_, i) => '<rect x="0" y="' + (22 + i * 16) + '" width="320" height="1" fill="#cbbea9"/>').join('') +
        '<rect x="118" y="34" width="84" height="146" rx="3" fill="#6b4a33"/><rect x="126" y="44" width="68" height="56" rx="2" fill="#7c573d"/><rect x="126" y="108" width="68" height="64" rx="2" fill="#7c573d"/><circle cx="186" cy="110" r="3.2" fill="#e8c46a"/>' +
        '<rect x="214" y="70" width="18" height="24" rx="3" fill="#2b2b2b"/><circle cx="223" cy="80" r="4" fill="#4a4a4a"/><circle cx="223" cy="80" r="1.6" fill="#7fd0ff"/>' +
        '<g class="hm-lamp"><rect x="88" y="50" width="16" height="24" rx="4" fill="#3a3a3a"/><rect x="91" y="54" width="10" height="16" rx="3" fill="#ffe7a0"/></g>' +
        '<rect x="100" y="160" width="120" height="20" rx="3" fill="#8a7a5e"/>' +
        '<rect x="34" y="128" width="34" height="40" rx="5" fill="#c06a3c"/><g class="hm-sway" style="transform-origin:51px 128px"><path d="M51 128c-14-10-20-34-8-48 4 18 6 30 8 48ZM51 128c12-12 22-30 12-46-6 16-8 30-12 46ZM51 128c0-18 2-36-4-52" fill="#4e9a3c"/></g>' +
        '<rect x="250" y="132" width="30" height="36" rx="5" fill="#9aa6b0"/><g class="hm-sway" style="transform-origin:265px 132px;animation-delay:-1.5s"><circle cx="265" cy="118" r="17" fill="#5aa947"/><circle cx="256" cy="110" r="9" fill="#6bbd57"/></g>';
    }
    return s + '</svg>';
  }
  const camTs = () => { const d = new Date(); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm(d) + ':' + String(d.getSeconds()).padStart(2, '0'); };

  /* 后台计时：室温/湿度慢慢变化、洒水器到时关闭、定时自动化按时运行 */
  function tick(st, now) {
    let ch = false, ran = [];
    st.acc.forEach(a => {
      if (a.k === 'ac') {
        const goal = a.on ? a.v : 26.5, step = a.on ? .2 : .05;
        if (Math.abs(a.cur - goal) > .05) { a.cur = Math.round((a.cur + Math.sign(goal - a.cur) * Math.min(step, Math.abs(goal - a.cur))) * 100) / 100; ch = true; }
      }
      if (a.k === 'sensor') {
        const hu = st.acc.find(x => x.room === a.room && x.k === 'humid' && x.on), goal = hu ? hu.v : 45;
        if (Math.abs(a.hum - goal) > .2) { a.hum = Math.round((a.hum + Math.sign(goal - a.hum) * .5) * 10) / 10; ch = true; }
      }
      if (a.k === 'valve' && a.on && a.until && now >= a.until) { a.on = false; a.until = 0; ch = true; }
    });
    const key = new Date(now).toDateString(), t = hm(new Date(now));
    st.autos.forEach(u => {
      const at = trigTime(u);
      if (!u.on || !at || at !== t || u.last === key + t) return;
      const sc = st.scenes.find(x => x.id === u.scene); if (!sc) return;
      applyScene(st, sc); u.last = key + t; ch = true; ran.push(sc.n);
    });
    return { ch, ran };
  }
  const roomIc = r => /客厅|起居/.test(r) ? 'sofa' : /卧/.test(r) ? 'bed' : /厨|餐/.test(r) ? 'fork' : /玄关|门|走廊/.test(r) ? 'door' : /阳台|花园|院/.test(r) ? 'leaf' : /书|办公/.test(r) ? 'desk' : 'house';
  const autoIc = u => ({ time: 'clock', sunrise: 'sun', sunset: 'sunset', arrive: 'house', leave: 'walk' })[u.trig] || 'clock';
  function editMenu(S) {
    const m = S.stdEditMenu();
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  NS.defineApp({
    id: 'home', name: '家庭', icon: 'home', bundle: '家庭.app', procName: 'Home', keywords: 'home 家庭 智能家居 homekit 灯 空调 门锁 摄像头 场景 自动化',
    titlebar: 'toolbar', sidebar: 220, w: 1040, h: 680, minW: 780, minH: 480, single: true, cls: 'hm-win',
    about: { version: '9.0', build: '1015.6' },
    init(S) {
      const store = S.appStore('home');
      S.ctx.interval(() => {
        const st = load(store), r = tick(st, Date.now());
        if (!r.ch) return;
        store.set('state', st); S.emit('home:state');
        r.ran.forEach(n => S.notify({ app: 'home', title: '家庭', body: '自动化已运行“' + n + '”场景。' }));
      }, 15000);
    },
    menus(api, S) {
      const H = api.hm, has = !!(H && api.win);
      const view = has ? H.view : '';
      return [
        { title: '文件', items: [
          { label: '添加配件…', key: '⌘N', disabled: !has, action: () => H.addAcc() },
          { label: '添加场景…', key: '⇧⌘N', disabled: !has, action: () => H.addScene() },
          { label: '添加自动化…', disabled: !has, action: () => H.addAuto() },
          { label: '添加房间…', disabled: !has, action: () => H.addRoom() }, '-',
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: [
          { label: '家庭', key: '⌘1', checked: view === 'home', disabled: !has, action: () => H.go('home') },
          { label: '自动化', key: '⌘2', checked: view === 'auto', disabled: !has, action: () => H.go('auto') }, '-']
          .concat(CATS.map((c, i) => ({ label: c[1], key: '⌘' + (i + 3), checked: view === 'cat:' + c[0], disabled: !has, action: () => H.go('cat:' + c[0]) })))
          .concat(['-', { label: '墙纸', disabled: !has, sub: () => WALLS.map(w => ({ label: w[1], checked: H.st().wp === w[0], action: () => H.setWall(w[0]) })) }]) },
        { title: '控制', items: [
          { label: '打开所有灯', disabled: !has, action: () => H.all('light', true) },
          { label: '关闭所有灯', disabled: !has, action: () => H.all('light', false) },
          { label: '锁定所有门锁', disabled: !has, action: () => H.all('lock', true) },
          { label: '关闭所有空调', disabled: !has, action: () => H.all('ac', false) }, '-',
          { label: '运行场景', disabled: !has, sub: () => H.st().scenes.map(sc => ({ label: sc.n, action: () => H.runScene(sc.id) })) }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, ui = NS.ui, h = OSSim.u.h;
      let st = load(store);
      const nav = { view: 'home' };
      const H = api.hm = { st: () => st };
      Object.defineProperty(H, 'view', { get: () => nav.view });
      const save = () => store.set('state', st);
      const byId = id => st.acc.find(a => a.id === id);
      const camCache = new Map();

      api.toolbar.innerHTML = '<span class="hm-tb-title"></span><span class="mx-spacer"></span><button class="mx-tbtn" data-a="add" title="添加">' + NS.sym('plus') + '</button><button class="mx-tbtn" data-a="more" title="家庭设置">' + NS.sym('ellipsis-circle') + '</button>';
      body.innerHTML = '<div class="mx-sidebar hm-sb"></div><div class="mx-main hm-main"><div class="hm-wall"></div><div class="hm-scroll"></div></div>';
      const sb = body.querySelector('.hm-sb'), main = body.querySelector('.hm-main'), wall = body.querySelector('.hm-wall'), scroll = body.querySelector('.hm-scroll');
      const tbTitle = api.toolbar.querySelector('.hm-tb-title');

      /* ---------- 侧栏 ---------- */
      const sbRow = (v, label, icn, col, count) => '<div class="mx-sb-item hm-sbi' + (nav.view === v ? ' mx-sel' : '') + '" data-v="' + esc(v) + '"><span class="hm-sbic" style="color:' + col + '">' + ic(icn, 15) + '</span><span class="mx-sb-label">' + esc(label) + '</span>' + (count != null ? '<span class="mx-sb-count">' + count + '</span>' : '') + '</div>';
      function renderSb() {
        sb.innerHTML = sbRow('home', '家庭', 'house', '#ff9500') + sbRow('auto', '自动化', 'clock', '#30b0c7', st.autos.filter(u => u.on).length || null) +
          '<div class="mx-sb-head">分类</div>' + CATS.map(c => sbRow('cat:' + c[0], c[1], c[2], c[3])).join('') +
          '<div class="mx-sb-head">房间</div>' + st.rooms.map(r => sbRow('room:' + r, r, roomIc(r), 'var(--mx-accent)', st.acc.filter(a => a.room === r).length)).join('');
      }

      /* ---------- 片段 ---------- */
      function chipList(list) {
        const out = [];
        const acs = list.filter(a => a.k === 'ac'), sens = list.filter(a => a.k === 'sensor');
        if (acs.length || sens.length) {
          const on = acs.filter(a => a.on).map(a => a.v);
          const temps = (acs.length ? acs : sens).map(a => a.k === 'ac' ? a.cur : roomTemp(st, a.room));
          out.push(['cat:climate', 'snow', '#32ade6', '空调', on.length ? (Math.min(...on) === Math.max(...on) ? on[0] + '°' : Math.min(...on) + '–' + Math.max(...on) + '°') : '室温 ' + t1(Math.min(...temps)) + (temps.length > 1 && Math.max(...temps) !== Math.min(...temps) ? '–' + t1(Math.max(...temps)) : '') + '°']);
        }
        const lights = list.filter(a => a.k === 'light');
        if (lights.length) { const n = lights.filter(a => a.on).length; out.push(['cat:light', 'bulb', '#ffb800', '灯光', n ? n + ' 盏开着' : '全部关闭']); }
        const locks = list.filter(a => a.k === 'lock'), cams = list.filter(a => a.k === 'camera');
        if (locks.length || cams.length) { const un = locks.filter(a => !a.on).length; out.push(['cat:security', un ? 'unlock' : 'lock', un ? '#ff9500' : '#30b0c7', '安全', un ? un + ' 个门锁未锁定' : locks.length ? '已锁定' : cams.filter(a => a.on).length + ' 个摄像头']); }
        const media = list.filter(a => a.k === 'tv' || a.k === 'speaker');
        if (media.length) { const p = media.filter(a => a.k === 'speaker' && a.on).length, tv = media.filter(a => a.k === 'tv' && a.on).length; out.push(['cat:media', 'tv', '#5e5ce6', '扬声器和电视', p ? p + ' 个正在播放' : tv ? tv + ' 台电视打开' : '全部关闭']); }
        const water = list.filter(a => KIND[a.k].cat === 'water');
        if (water.length) { const w = water.filter(a => a.k === 'valve' && a.on).length; out.push(['cat:water', 'drop', '#32ade6', '水', w ? '正在浇水' : '未检测到漏水']); }
        return out.length ? '<div class="hm-chips">' + out.map(c => '<button class="hm-chip" data-v="' + c[0] + '"><span class="hm-chip-ic" style="color:' + c[2] + '">' + ic(c[1], 18) + '</span><span class="hm-chip-t"><b>' + c[3] + '</b><small>' + c[4] + '</small></span></button>').join('') + '</div>' : '';
      }
      function tile(a) {
        if (a.k === 'camera') return '<div class="hm-camt" data-id="' + a.id + '"><div class="hm-cam-feed" data-cam="' + a.id + '"></div><div class="hm-cam-cap"><b>' + esc(a.n) + '</b>' + (a.on ? '<span class="hm-live">实时</span><span class="hm-cam-ts">' + camTs() + '</span>' : '<span>已关闭</span>') + '</div></div>';
        const ro = KIND[a.k].ro;
        return '<div class="hm-tile' + (active(a) ? ' on' : '') + (ro ? ' ro' : '') + '" data-id="' + a.id + '" style="--c:' + accColor(a) + '"><button class="hm-tic"' + (ro ? ' tabindex="-1"' : ' title="开关"') + '>' + ic(accIcon(a), 20) + '</button><div class="hm-ttx"><b>' + esc(a.n) + '</b><span>' + stat(st, a) + '</span></div></div>';
      }
      const grid = list => '<div class="hm-grid">' + list.map(tile).join('') + '</div>';
      const camGrid = list => list.length ? '<div class="hm-cams">' + list.map(tile).join('') + '</div>' : '';
      const sceneBtns = list => '<div class="hm-scenes">' + list.map(sc => '<button class="hm-scene' + (sceneActive(st, sc) ? ' on' : '') + '" data-sc="' + sc.id + '"><span class="hm-scene-ic" style="background:' + sc.c + '">' + ic(sc.ic, 17) + '</span><b>' + esc(sc.n) + '</b></button>').join('') +
        '<button class="hm-scene hm-scene-add" data-a="addscene"><span class="hm-scene-ic">' + ic('plus', 16) + '</span><b>添加场景</b></button></div>';
      function roomSub(r) { const s = st.acc.find(a => a.room === r && a.k === 'sensor'), ac = st.acc.find(a => a.room === r && a.k === 'ac'); return s ? t1(roomTemp(st, r)) + '° · 湿度 ' + Math.round(s.hum) + '%' : ac ? '室温 ' + t1(ac.cur) + '°' : ''; }
      const secH = (t, sub, room) => '<div class="hm-sec"' + (room ? ' data-room="' + esc(room) + '"' : '') + '><b>' + esc(t) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
      const empty = (icn, t, sub, btn) => '<div class="hm-empty">' + ic(icn, 40) + '<b>' + t + '</b><span>' + sub + '</span>' + (btn ? '<button class="hm-glassbtn" data-a="' + btn[0] + '">' + btn[1] + '</button>' : '') + '</div>';

      /* ---------- 主区 ---------- */
      function viewTitle() {
        if (nav.view === 'home') return '我的家';
        if (nav.view === 'auto') return '自动化';
        if (nav.view.indexOf('cat:') === 0) return CATS.find(c => 'cat:' + c[0] === nav.view)[1];
        return nav.view.slice(5);
      }
      function paint() {
        const w = WALLS.find(x => x[0] === st.wp) || WALLS[0];
        wall.style.background = w[2];
        renderSb();
        tbTitle.textContent = viewTitle();
        let html = '<h1 class="hm-h1">' + esc(viewTitle()) + '</h1>';
        const v = nav.view;
        if (v === 'home') {
          html += chipList(st.acc) + secH('场景') + sceneBtns(st.scenes);
          const cams = st.acc.filter(a => a.k === 'camera');
          if (cams.length) html += secH('摄像头') + camGrid(cams);
          st.rooms.forEach(r => { const list = st.acc.filter(a => a.room === r && a.k !== 'camera'); if (list.length) html += secH(r, roomSub(r), r) + grid(list); });
          if (!st.acc.length) html += empty('house', '还没有配件', '点按工具栏上的“添加”来添加第一个配件。', ['addacc', '添加配件…']);
        } else if (v === 'auto') {
          html += '<p class="hm-lead">自动化会在满足条件时自动运行场景。时间类自动化即使“家庭”没有打开也会按时运行。</p>';
          html += st.autos.length ? '<div class="hm-autos">' + st.autos.map(u => {
            const sc = st.scenes.find(x => x.id === u.scene);
            return '<div class="hm-auto' + (u.on ? '' : ' off') + '" data-u="' + u.id + '"><span class="hm-auto-ic" style="background:' + (sc ? sc.c : '#8e8e93') + '">' + ic(autoIc(u), 18) + '</span>' +
              '<div class="hm-auto-t"><b>' + esc(trigText(u)) + '</b><span>' + (sc ? '运行“' + esc(sc.n) + '”场景' : '场景已被删除') + (u.on ? '' : ' · 已关闭') + '</span></div>' +
              '<button class="hm-glassbtn" data-run="' + u.id + '"' + (sc ? '' : ' disabled') + '>立即运行</button>' + ui.switchHtml(u.on, 'data-usw="' + u.id + '"') +
              '<button class="hm-more" data-umore="' + u.id + '" title="更多">' + NS.symSvg('ellipsis', 16) + '</button></div>';
          }).join('') + '</div>' : empty('clock', '没有自动化', '自动化可以在特定时间或有人到家、离家时运行场景。');
          html += '<button class="hm-glassbtn hm-addauto" data-a="addauto">' + ic('plus', 13) + ' 添加自动化</button>';
        } else if (v.indexOf('cat:') === 0) {
          const cat = v.slice(4), list = st.acc.filter(a => KIND[a.k].cat === cat);
          html += chipList(list);
          if (!list.length) html += empty(CATS.find(c => c[0] === cat)[2], '没有这类配件', '添加配件后，它们会按类别显示在这里。', ['addacc', '添加配件…']);
          if (cat === 'security') html += camGrid(list.filter(a => a.k === 'camera'));
          st.rooms.forEach(r => { const l = list.filter(a => a.room === r && a.k !== 'camera'); if (l.length) html += secH(r, roomSub(r), r) + grid(l); });
        } else {
          const r = v.slice(5), list = st.acc.filter(a => a.room === r);
          const sub = roomSub(r);
          if (sub) html += '<p class="hm-lead">' + esc(sub) + '</p>';
          html += chipList(list);
          const scs = st.scenes.filter(sc => sc.set.some(p => targets(st, p[0]).some(a => a.room === r)));
          if (scs.length) html += secH('场景') + sceneBtns(scs);
          html += camGrid(list.filter(a => a.k === 'camera'));
          const rest = list.filter(a => a.k !== 'camera');
          html += rest.length ? secH('配件') + grid(rest) : list.length ? '' : empty(roomIc(r), '这个房间还没有配件', '添加配件时选取“' + esc(r) + '”，或者在配件控制面板里把它移到这里。', ['addacc', '添加配件…']);
        }
        const top = scroll.scrollTop;
        scroll.innerHTML = html;
        scroll.scrollTop = top;
        scroll.querySelectorAll('[data-cam]').forEach(el => el.appendChild(camNode(byId(el.dataset.cam))));
        if (ctl) ctl.paint();
        api.refreshMenus();
      }
      function camNode(a) {
        const key = a.id + (a.on ? ':on' : ':off');
        let n = camCache.get(key);
        if (!n) {
          n = h(a.on ? camSvg(a) : '<div class="hm-cam-off">' + ic('camera', 30) + '<span>摄像头已关闭</span></div>');
          camCache.set(key, n);
        }
        return n;
      }
      function commit() { save(); paint(); }
      H.go = v => { nav.view = v; closeCtl(); paint(); scroll.scrollTop = 0; };
      H.setWall = id => { st.wp = id; commit(); };

      /* ---------- 动作 ---------- */
      function toggle(a) {
        if (KIND[a.k].ro) return;
        if (a.k === 'blinds') { a.v = a.v > 0 ? 0 : 100; a.on = a.v > 0; }
        else {
          a.on = !a.on;
          if (a.k === 'light' && a.on && !a.v) a.v = 100;
          if (a.k === 'valve') a.until = a.on ? Date.now() + 10 * 60000 : 0;
        }
        commit();
      }
      H.runScene = id => { const sc = st.scenes.find(x => x.id === id); if (!sc) return; applyScene(st, sc); commit(); return sc; };
      H.all = (k, on) => {
        st.acc.filter(a => a.k === k).forEach(a => { a.on = on; if (k === 'light' && on && !a.v) a.v = 100; });
        commit();
        const t = { light: on ? '已打开所有灯' : '已关闭所有灯', lock: '已锁定所有门锁', ac: '已关闭所有空调' }[k];
        if (t) api.notify({ title: '家庭', body: t + '。' });
      };
      /* 拖动中只刷新这一个方块和面板，松手再整体重绘 */
      function quick(id) {
        const a = byId(id); if (!a) return;
        const el = scroll.querySelector('.hm-tile[data-id="' + id + '"]');
        if (el) el.outerHTML = tile(a);
        if (ctl) ctl.paint();
      }

      /* ---------- 控制面板 ---------- */
      let ctl = null;
      function closeCtl(instant) {
        if (!ctl) return;
        const c = ctl; ctl = null;
        if (instant) c.wrap.remove(); else { c.wrap.classList.add('hm-out'); setTimeout(() => c.wrap.remove(), 180); }
      }
      const pwHtml = '<button class="hm-pw" data-a="pw" title="开关">' + ic('power', 22) + '</button>';
      /* 拖动控件：按下即捕获指针，拖动中只改样式（不写存储），松手才保存并整体重绘 */
      const capture = el => el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* 合成事件可能不支持 */ } });
      function vslider(el, id, get, set) {
        const at = e => { const r = el.getBoundingClientRect(); return Math.round(clamp((r.bottom - e.clientY) / r.height, 0, 1) * 100); };
        capture(el);
        OSSim.u.drag(el, { start: e => { set(byId(id), at(e)); quick(id); }, move: e => { set(byId(id), at(e)); quick(id); }, end: () => commit() });
        return () => { const v = get(byId(id)); el.querySelector('.hm-vs-fill').style.height = v + '%'; el.querySelector('em').textContent = v + '%'; };
      }
      function hslider(el, id, key, onv) {
        const s = ui.slider(el, { value: (byId(id)[key] || 0) / 100, onInput: v => { const a = byId(id); a[key] = Math.round(v * 100); if (onv) onv(a); quick(id); }, onChange: () => commit() });
        return () => { const a = byId(id); if (a) s.set((a[key] || 0) / 100); };
      }
      function dialPath(v0, v1) {
        const ang = v => (135 + (v - 16) / 14 * 270) * Math.PI / 180, R = 82, cx = 100, cy = 100;
        const p = v => [cx + R * Math.cos(ang(v)), cy + R * Math.sin(ang(v))];
        const a = p(v0), b = p(v1), large = (v1 - v0) / 14 * 270 > 180 ? 1 : 0;
        return { d: 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1), end: b };
      }
      function openCtl(id) {
        closeCtl(true);
        const a0 = byId(id); if (!a0) return;
        const k = a0.k, A = () => byId(id);
        const wrap = h('<div class="hm-ctl-wrap"><div class="hm-ctl hm-ctl-' + k + '">' +
          '<div class="hm-ctl-h"><span class="hm-ctl-ic"></span><div class="hm-ctl-tt"><b></b><span></span></div><button class="hm-ctl-x" title="关闭">' + ic('xmark', 13) + '</button></div>' +
          '<div class="hm-ctl-b"></div>' +
          '<div class="hm-ctl-f"><label>名称<input class="mx-field hm-ctl-name" maxlength="20" spellcheck="false"></label><label>房间' + ui.popupHtml(st.rooms.map(r => ({ v: r, label: r })), a0.room, 'data-k="room"') + '</label><span class="mx-spacer"></span><button class="mx-btn mx-danger" data-a="remove">移除配件</button></div></div></div>');
        main.appendChild(wrap);
        const b = wrap.querySelector('.hm-ctl-b'), nameIn = wrap.querySelector('.hm-ctl-name'), icEl = wrap.querySelector('.hm-ctl-ic');
        nameIn.value = a0.n;
        const parts = [];
        const c = ctl = { id, wrap, paint() {
          const a = A(); if (!a) { closeCtl(); return; }
          icEl.innerHTML = ic(accIcon(a), 26); icEl.style.setProperty('--c', accColor(a)); icEl.classList.toggle('on', active(a));
          wrap.querySelector('.hm-ctl-tt b').textContent = a.n; wrap.querySelector('.hm-ctl-tt span').textContent = a.room + ' · ' + stat(st, a);
          const pw = b.querySelector('.hm-pw'); if (pw) { pw.classList.toggle('on', !!a.on); pw.style.setProperty('--c', accColor(a)); }
          parts.forEach(f => f(a));
        }, tick() {} };
        if (k === 'light') {
          b.innerHTML = '<div class="hm-ctl-row"><div class="hm-vs" title="拖动调节亮度"><div class="hm-vs-fill"></div><em></em></div><div class="hm-ctl-side"><div class="hm-ctl-lbl">颜色</div><div class="hm-cols">' +
            LCOL.map((cc, i) => '<button class="hm-col" data-col="' + i + '" title="' + cc[0] + '" style="background:' + cc[1] + '"></button>').join('') + '</div><div class="hm-ctl-lbl">电源</div>' + pwHtml + '</div></div>';
          const vs = b.querySelector('.hm-vs');
          parts.push(vslider(vs, id, a => a.on ? a.v : 0, (a, v) => { if (v <= 0) a.on = false; else { a.on = true; a.v = v; } }));
          parts.push(a => { vs.style.setProperty('--c', accColor(a)); b.querySelectorAll('.hm-col').forEach(x => x.classList.toggle('on', +x.dataset.col === (a.c || 0))); });
        } else if (k === 'blinds') {
          b.innerHTML = '<div class="hm-ctl-row"><div class="hm-vs hm-vs-blinds" title="拖动调节开合度"><div class="hm-vs-fill"></div><em></em></div><div class="hm-ctl-side"><div class="hm-ctl-lbl">快速调节</div>' +
            '<div class="hm-qbtns"><button class="mx-btn" data-set="100">全部打开</button><button class="mx-btn" data-set="50">打开一半</button><button class="mx-btn" data-set="0">全部关闭</button></div></div></div>';
          parts.push(vslider(b.querySelector('.hm-vs'), id, a => a.v, (a, v) => { a.v = v; a.on = v > 0; }));
        } else if (k === 'ac') {
          b.innerHTML = '<div class="hm-ctl-row"><div class="hm-dial"><svg viewBox="0 0 200 200"><path class="hm-dial-bg" d="' + dialPath(16, 30).d + '"/><path class="hm-dial-arc"/><circle class="hm-dial-knob" r="9"/></svg>' +
            '<div class="hm-dial-c"><span></span><b></b><em></em></div></div><div class="hm-ctl-side"><div class="hm-ctl-lbl">目标温度</div><div class="hm-pm"><button data-d="-1" title="降低">' + ic('minus', 16) + '</button><button data-d="1" title="升高">' + ic('plus', 16) + '</button></div>' +
            '<div class="hm-ctl-lbl">模式</div>' + ui.segHtml(MODES.map(m => ({ v: m[0], label: m[1] })), a0.mode || 'cool', 'data-k="mode"') + '<div class="hm-ctl-lbl">电源</div>' + pwHtml + '</div></div>';
          const dial = b.querySelector('.hm-dial');
          parts.push(a => {
            const p = dialPath(16, clamp(a.v, 16.05, 30));
            b.querySelector('.hm-dial-arc').setAttribute('d', p.d);
            const kn = b.querySelector('.hm-dial-knob'); kn.setAttribute('cx', p.end[0].toFixed(1)); kn.setAttribute('cy', p.end[1].toFixed(1));
            dial.classList.toggle('off', !a.on); dial.style.setProperty('--c', accColor(a));
            b.querySelector('.hm-dial-c span').textContent = a.on ? (MODES.find(m => m[0] === a.mode) || MODES[0])[1] + '至' : '已关闭';
            b.querySelector('.hm-dial-c b').textContent = a.v + '°';
            b.querySelector('.hm-dial-c em').textContent = '室温 ' + t1(a.cur) + '°';
            b.querySelectorAll('.mx-seg button').forEach(x => x.classList.toggle('mx-on', x.dataset.v === (a.mode || 'cool')));
          });
          const atAng = e => {
            const r = dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
            let deg = Math.atan2(y, x) * 180 / Math.PI; if (deg < 0) deg += 360; let rel = deg - 135; if (rel < 0) rel += 360;
            if (rel > 270) rel = rel > 315 ? 0 : 270;
            return Math.round(16 + rel / 270 * 14);
          };
          capture(dial);
          OSSim.u.drag(dial, { start: e => { const a = A(); a.v = atAng(e); a.on = true; quick(id); }, move: e => { A().v = atAng(e); quick(id); }, end: () => commit() });
        } else if (k === 'purifier' || k === 'humid' || k === 'tv' || k === 'speaker') {
          const lbl = { purifier: '风速', humid: '目标湿度', tv: '音量', speaker: '音量' }[k];
          b.innerHTML = '<div class="hm-ctl-col">' + (k === 'speaker' ? '<div class="hm-np"><span class="hm-np-art">' + NS.symSvg('music', 22) + '</span><div class="hm-np-t"><b></b><span></span></div>' +
            '<button data-a="prev" title="上一首">' + NS.symSvg('prev', 18) + '</button><button data-a="pp" class="hm-np-pp"></button><button data-a="next" title="下一首">' + NS.symSvg('next', 18) + '</button></div>' : '') +
            (k === 'tv' ? '<div class="hm-tvscr"><div class="hm-tvscr-in"><b>客厅电视</b><span></span></div></div>' : '') +
            '<div class="hm-hs"><span>' + lbl + '</span><div class="hm-hs-s"></div><em></em></div>' + (k === 'speaker' ? '' : '<div class="hm-ctl-pwrow">' + pwHtml + '<span class="hm-pwlbl"></span></div>') + '</div>';
          parts.push(hslider(b.querySelector('.hm-hs-s'), id, 'v', a => { if (k === 'purifier' || k === 'humid') a.on = a.v > 0; }));
          parts.push(a => {
            b.querySelector('.hm-hs em').textContent = a.v + '%';
            const pl = b.querySelector('.hm-pwlbl'); if (pl) pl.textContent = a.on ? '轻点以关闭' : '轻点以打开';
            if (k === 'speaker') { b.querySelector('.hm-np-t b').textContent = TRACKS[a.track || 0]; b.querySelector('.hm-np-t span').textContent = a.on ? '正在 ' + a.n + ' 上播放' : '已暂停'; b.querySelector('.hm-np-pp').innerHTML = NS.symSvg(a.on ? 'pause' : 'play', 20); }
            if (k === 'tv') { b.querySelector('.hm-tvscr').classList.toggle('on', !!a.on); b.querySelector('.hm-tvscr-in b').textContent = a.n; b.querySelector('.hm-tvscr-in span').textContent = a.on ? '正在播放 · 音量 ' + a.v : ''; }
          });
        } else if (k === 'lock' || k === 'outlet' || k === 'valve') {
          b.innerHTML = '<div class="hm-big"><button class="hm-bigbtn" data-a="pw"></button><p></p></div>';
          parts.push(a => {
            const bb = b.querySelector('.hm-bigbtn');
            bb.classList.toggle('on', !!a.on); bb.style.setProperty('--c', accColor(a));
            bb.innerHTML = ic(k === 'lock' ? (a.on ? 'lock' : 'unlock') : k === 'valve' ? 'valve' : 'power', 46);
            b.querySelector('.hm-big p').textContent = k === 'lock' ? (a.on ? '已锁定 · 点按以解锁' : '未锁定 · 点按以锁定') : k === 'valve' ? (a.on ? '正在浇水 · 剩余 ' + Math.max(1, Math.ceil((a.until - Date.now()) / 60000)) + ' 分钟，到时自动关闭' : '点按开始浇水 10 分钟') : a.on ? '已打开 · 点按以关闭' : '已关闭 · 点按以打开';
          });
          if (k === 'valve') c.tick = () => c.paint();
        } else if (k === 'camera') {
          b.innerHTML = '<div class="hm-camctl"><div class="hm-cam-big"></div><div class="hm-cam-bar"><span class="hm-live">实时</span><span class="hm-cam-ts"></span><span class="mx-spacer"></span><button class="mx-btn" data-a="snap">拍摄快照</button><button class="mx-btn" data-a="pw"></button></div></div>';
          let shown = null;
          parts.push(a => {
            if (shown !== a.on) { shown = a.on; b.querySelector('.hm-cam-big').innerHTML = a.on ? camSvg(a) : '<div class="hm-cam-off">' + ic('camera', 40) + '<span>摄像头已关闭</span></div>'; }
            b.querySelector('[data-a="pw"]').textContent = a.on ? '关闭摄像头' : '打开摄像头';
            b.querySelector('[data-a="snap"]').disabled = !a.on;
            b.querySelector('.hm-live').style.visibility = a.on ? 'visible' : 'hidden';
            b.querySelector('.hm-cam-ts').textContent = a.on ? camTs() : '';
          });
        } else {
          const hist = () => { const now = hm(new Date()); return [['08:12', '打开'], ['08:13', '关闭'], ['12:05', '打开'], ['12:06', '关闭'], ['18:40', '打开'], ['18:41', '关闭']].filter(x => x[0] <= now).reverse(); };
          b.innerHTML = '<div class="hm-read"></div><div class="hm-hist"></div>';
          parts.push(a => {
            const rd = b.querySelector('.hm-read');
            if (k === 'sensor') rd.innerHTML = '<div><b>' + t1(roomTemp(st, a.room)) + '°</b><span>温度</span></div><div><b>' + Math.round(a.hum) + '%</b><span>相对湿度</span></div><div><b>良</b><span>空气质量</span></div>';
            else if (k === 'leak') rd.innerHTML = '<div><b>正常</b><span>未检测到漏水</span></div><div><b>92%</b><span>电池电量</span></div>';
            else rd.innerHTML = '<div><b>' + (a.on ? '已打开' : '已关闭') + '</b><span>当前状态</span></div><div><b>86%</b><span>电池电量</span></div>';
            const hs = k === 'contact' ? hist() : [];
            b.querySelector('.hm-hist').innerHTML = k === 'contact' ? '<div class="hm-ctl-lbl">今天</div>' + (hs.length ? hs.map(x => '<div class="hm-hrow"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') : '<div class="hm-hrow"><span>今天还没有开关记录</span></div>') :
              '<p class="hm-note">' + (k === 'sensor' ? '读数随房间里的空调和加湿器变化，几秒钟更新一次。' : '检测到漏水时会立即发送通知。') + '</p>';
          });
        }
        c.paint();
        nameIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nameIn.blur(); if (e.key === 'Escape') { nameIn.value = A().n; nameIn.blur(); } });
        nameIn.addEventListener('change', () => { const v = nameIn.value.trim(); if (v) { A().n = v; commit(); } else nameIn.value = A().n; });
        ui.bindControls(wrap, (key, v) => {
          const a = A();
          if (key === 'room') { a.room = v; commit(); }
          else if (key === 'mode') { a.mode = v; a.on = true; commit(); }
        });
        wrap.addEventListener('click', e => {
          const t = e.target, a = A();
          if (t === wrap || t.closest('.hm-ctl-x')) { closeCtl(); return; }
          const col = t.closest('[data-col]'); if (col) { a.c = +col.dataset.col; a.on = true; if (!a.v) a.v = 100; commit(); return; }
          const set = t.closest('[data-set]'); if (set) { a.v = +set.dataset.set; a.on = a.v > 0; commit(); return; }
          const d = t.closest('[data-d]'); if (d) { a.v = clamp(a.v + +d.dataset.d, 16, 30); a.on = true; commit(); return; }
          const ac = t.closest('[data-a]'); if (!ac) return;
          const x = ac.dataset.a;
          if (x === 'pw') { if (k === 'speaker') a.on = !a.on; else toggle(a); if (k === 'speaker') commit(); }
          else if (x === 'pp') { a.on = !a.on; commit(); }
          else if (x === 'next' || x === 'prev') { a.track = ((a.track || 0) + (x === 'next' ? 1 : TRACKS.length - 1)) % TRACKS.length; a.on = true; commit(); }
          else if (x === 'snap') snapshot(a);
          else if (x === 'remove') removeAcc(a);
        });
      }
      function snapshot(a) {
        const dir = '/Users/user/Pictures';
        try {
          if (!S.fs.exists(dir)) S.fs.mkdir(dir, { parents: true });
          const d = new Date(), name = S.fs.uniqueName(dir, a.n + ' ' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + hm(d).replace(':', '.'), '.svg');
          S.fs.write(dir + '/' + name, camSvg(a).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" '), { mime: 'image/svg+xml' });
          api.notify({ title: '已拍摄快照', body: '已存储到“图片”文件夹：' + name, action: () => S.openFile(dir + '/' + name) });
        } catch (e) { api.alert({ title: '无法存储快照', message: String(e.message || e) }); }
      }
      function removeAcc(a) {
        api.alert({ title: '要移除“' + a.n + '”吗？', message: '配件会从这个家庭以及所有场景和自动化中移除。', buttons: [{ label: '移除', danger: true }, { label: '取消', cancel: true }] }).then(r => {
          if (r.index !== 0) return;
          st.acc = st.acc.filter(x => x.id !== a.id);
          st.scenes.forEach(sc => { sc.set = sc.set.filter(p => p[0] !== a.id); });
          closeCtl(); commit();
        });
      }

      /* ---------- 表单（sheet） ---------- */
      function form(title, sub, inner, okLabel, onOk, width) {
        const sh = api.sheet('<div class="mx-sheet-pad hm-form"><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + inner + '</div><div class="mx-sheet-btns"><button class="mx-btn" data-a="cancel">取消</button><button class="mx-btn mx-primary" data-a="ok">' + okLabel + '</button></div>', { width: width || 400 });
        const el = sh.el, f = {};
        ui.bindControls(el, (k, v, ctrl) => { f[k] = v; if (ctrl && ctrl.classList.contains('mx-check')) f[k] = ctrl.classList.contains('mx-on'); el.dispatchEvent(new CustomEvent('hm-change', { detail: k })); });
        const ok = () => { if (onOk(f, el) !== false) sh.close(); };
        el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'ok') ok(); else if (b.dataset.a === 'cancel') sh.close(); });
        el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') sh.close(); }));
        setTimeout(() => { const i = el.querySelector('input[type=text],input:not([type])'); if (i) i.focus(); }, 280);
        return { el, f, sh };
      }
      const roomOpts = () => st.rooms.map(r => ({ v: r, label: r }));
      const curRoom = () => nav.view.indexOf('room:') === 0 ? nav.view.slice(5) : st.rooms[0];
      H.addAcc = () => {
        const kinds = Object.keys(KIND).map(x => ({ v: x, label: KIND[x].n }));
        const fm = form('添加配件', '为配件命名，然后选取它的类型和所在的房间。', '<label class="hm-fr"><span>名称</span><input class="mx-field" data-f="n" placeholder="例如：书房台灯" maxlength="20"></label>' +
          '<label class="hm-fr"><span>类型</span>' + ui.popupHtml(kinds, 'light', 'data-k="k"') + '</label><label class="hm-fr"><span>房间</span>' + ui.popupHtml(roomOpts(), curRoom(), 'data-k="room"') + '</label>', '添加', (f, el) => {
          const k = f.k || 'light', room = f.room || curRoom();
          const n = el.querySelector('[data-f=n]').value.trim() || room + KIND[k].n;
          const def = { light: { on: true, v: 100, c: 0 }, ac: { v: 24, mode: 'cool', cur: 26 }, sensor: { hum: 45 }, blinds: { v: 0 }, lock: { on: true }, camera: { on: true, scene: Math.random() < .5 ? 'door' : 'yard' }, speaker: { v: 30, track: 0 }, tv: { v: 30 }, purifier: { v: 40 }, humid: { v: 50 } }[k] || {};
          const a = Object.assign({ id: uid('h'), n, k, room, on: false, v: 100 }, def);
          st.acc.push(a);
          commit();
          api.notify({ title: '已添加配件', body: '“' + n + '”已添加到' + room + '。' });
        });
        return fm;
      };
      function sceneForm(sc) {
        const sel = new Set(sc ? sc.set.filter(p => p[0].indexOf('k:') !== 0).map(p => p[0]) : []);
        let icn = sc ? sc.ic : 'sparkle';
        const rows = st.rooms.map(r => { const l = st.acc.filter(a => a.room === r && !KIND[a.k].ro); return l.length ? '<div class="hm-fsec">' + esc(r) + '</div>' + l.map(a => '<div class="mx-check hm-fchk' + (sel.has(a.id) ? ' mx-on' : '') + '" data-k="acc:' + a.id + '"><span class="mx-box"></span><span class="hm-fchk-ic" style="color:' + accColor(a) + '">' + ic(accIcon(a), 14) + '</span><span>' + esc(a.n) + '</span><em>' + stat(st, a) + '</em></div>').join('') : ''; }).join('');
        const kindRules = sc ? sc.set.filter(p => p[0].indexOf('k:') === 0) : [];
        const fm = form(sc ? '编辑场景' : '添加场景', sc ? '勾选的配件在运行场景时会恢复到存储的状态；新勾选的配件使用它们现在的状态。' : '勾选要加入场景的配件，它们会以现在的状态存进场景。',
          '<label class="hm-fr"><span>名称</span><input class="mx-field" data-f="n" maxlength="12" placeholder="例如：阅读时间" value="' + esc(sc ? sc.n : '') + '"></label>' +
          '<div class="hm-fr"><span>图标</span><div class="hm-icpick">' + SCENE_IC.map((x, i) => '<button data-ic="' + x + '" class="' + (x === icn ? 'on' : '') + '" style="background:' + SCENE_COL[i] + '">' + ic(x, 15) + '</button>').join('') + '</div></div>' +
          (kindRules.length ? '<p class="hm-fnote">此场景还包含：' + kindRules.map(p => '所有' + KIND[p[0].slice(2)].n + (p[1].on === false ? '关闭' : p[1].on ? '打开' : '调整')).join('、') + '。</p>' : '') +
          '<div class="hm-flist">' + rows + '</div>', sc ? '完成' : '创建', (f, el) => {
          const n = el.querySelector('[data-f=n]').value.trim();
          if (!n) { el.querySelector('[data-f=n]').focus(); return false; }
          el.querySelectorAll('.hm-fchk').forEach(x => { const aid = x.dataset.k.slice(4); if (x.classList.contains('mx-on')) sel.add(aid); else sel.delete(aid); });
          const snap = a => a.k === 'light' ? { on: !!a.on, v: a.v, c: a.c || 0 } : a.k === 'ac' ? { on: !!a.on, v: a.v, mode: a.mode || 'cool' } : a.k === 'blinds' ? { v: a.v } : a.k === 'speaker' || a.k === 'tv' ? { on: !!a.on, v: a.v } : { on: !!a.on };
          const old = sc ? new Map(sc.set.map(p => [p[0], p[1]])) : new Map();
          const set = kindRules.concat([...sel].map(aid => byId(aid)).filter(Boolean).map(a => [a.id, old.get(a.id) || snap(a)]));
          const col = SCENE_COL[SCENE_IC.indexOf(icn)] || '#34c759';
          if (sc) Object.assign(sc, { n, ic: icn, c: col, set }); else st.scenes.push({ id: uid('s'), n, ic: icn, c: col, set });
          commit();
        }, 460);
        fm.el.addEventListener('click', e => { const b = e.target.closest('[data-ic]'); if (b) { icn = b.dataset.ic; fm.el.querySelectorAll('[data-ic]').forEach(x => x.classList.toggle('on', x === b)); } });
      }
      H.addScene = () => sceneForm(null);
      function autoForm(u) {
        const scs = st.scenes.map(s => ({ v: s.id, label: s.n }));
        if (!scs.length) { api.alert({ title: '还没有场景', message: '自动化需要运行一个场景。请先添加场景。' }); return; }
        const fm = form(u ? '编辑自动化' : '添加自动化', '选取自动化在什么时候运行，以及要运行的场景。',
          '<label class="hm-fr"><span>触发条件</span>' + ui.popupHtml(TRIG.map(t => ({ v: t[0], label: t[1] })), u ? u.trig : 'time', 'data-k="trig"') + '</label>' +
          '<label class="hm-fr hm-fr-time"><span>时间</span><input class="mx-field" type="time" data-f="at" value="' + (u && u.at ? u.at : '08:00') + '"></label>' +
          '<label class="hm-fr"><span>运行场景</span>' + ui.popupHtml(scs, u ? u.scene : scs[0].v, 'data-k="scene"') + '</label><p class="hm-fnote hm-trig-note"></p>', u ? '完成' : '创建', (f, el) => {
          const trig = f.trig || (u ? u.trig : 'time'), scene = f.scene || (u ? u.scene : scs[0].v), at = el.querySelector('[data-f=at]').value || '08:00';
          if (u) Object.assign(u, { trig, scene, at: trig === 'time' ? at : '', last: '' }); else st.autos.push({ id: uid('u'), trig, at: trig === 'time' ? at : '', scene, on: true, last: '' });
          commit();
        });
        const sync = () => {
          const t = fm.f.trig || (u ? u.trig : 'time');
          fm.el.querySelector('.hm-fr-time').style.display = t === 'time' ? '' : 'none';
          fm.el.querySelector('.hm-trig-note').textContent = SUN[t] ? '按本地日' + (t === 'sunrise' ? '出' : '落') + '时间（约 ' + SUN[t] + '）运行。' : t === 'arrive' || t === 'leave' ? '在家庭成员的位置变化时运行，也可以随时“立即运行”。' : '';
        };
        fm.el.addEventListener('hm-change', sync); sync();
      }
      H.addAuto = () => autoForm(null);
      H.addRoom = () => {
        api.alert({ title: '添加房间', message: '输入新房间的名称。', input: { placeholder: '例如：书房' }, buttons: [{ label: '添加' }, { label: '取消', cancel: true }] }).then(r => {
          const n = (r.value || '').trim();
          if (r.index !== 0 || !n) return;
          if (st.rooms.includes(n)) { api.alert({ title: '已有名为“' + n + '”的房间', message: '请换一个名称。' }); return; }
          st.rooms.push(n); save(); H.go('room:' + n);
        });
      };
      function renameRoom(r) {
        api.alert({ title: '重命名房间', input: { value: r }, buttons: [{ label: '重命名' }, { label: '取消', cancel: true }] }).then(x => {
          const n = (x.value || '').trim();
          if (x.index !== 0 || !n || n === r) return;
          if (st.rooms.includes(n)) { api.alert({ title: '已有名为“' + n + '”的房间' }); return; }
          st.rooms[st.rooms.indexOf(r)] = n; st.acc.forEach(a => { if (a.room === r) a.room = n; });
          if (nav.view === 'room:' + r) nav.view = 'room:' + n;
          commit();
        });
      }
      function deleteRoom(r) {
        if (st.rooms.length < 2) { api.alert({ title: '无法删除最后一个房间', message: '家庭里至少需要一个房间。' }); return; }
        const n = st.acc.filter(a => a.room === r).length, to = st.rooms.find(x => x !== r);
        api.alert({ title: '要删除“' + r + '”吗？', message: n ? '房间里的 ' + n + ' 个配件会移到“' + to + '”。' : '', buttons: [{ label: '删除', danger: true }, { label: '取消', cancel: true }] }).then(x => {
          if (x.index !== 0) return;
          st.rooms = st.rooms.filter(y => y !== r); st.acc.forEach(a => { if (a.room === r) a.room = to; });
          if (nav.view === 'room:' + r) nav.view = 'home';
          commit();
        });
      }
      function runSceneUi(id) {
        const sc = H.runScene(id); if (!sc) return;
        const b = scroll.querySelector('[data-sc="' + id + '"]'); if (b) b.classList.add('hm-pulse');
        if (nav.view === 'auto') api.notify({ title: '家庭', body: '已运行“' + sc.n + '”场景。' });
      }

      /* ---------- 菜单 ---------- */
      const roomMenu = r => [{ label: '显示“' + r + '”', action: () => H.go('room:' + r) }, '-', { label: '重命名房间…', action: () => renameRoom(r) }, { label: '删除房间…', action: () => deleteRoom(r) }];
      function accMenu(a) {
        const ro = KIND[a.k].ro;
        return [
          ro ? null : { label: a.k === 'lock' ? (a.on ? '解锁' : '锁定') : a.k === 'blinds' ? (a.v > 0 ? '关闭' : '打开') : a.on ? '关闭' : '打开', action: () => toggle(byId(a.id)) },
          { label: '显示控制…', action: () => openCtl(a.id) }, '-',
          { label: '重命名…', action: () => api.alert({ title: '重命名配件', input: { value: a.n }, buttons: [{ label: '重命名' }, { label: '取消', cancel: true }] }).then(r => { const n = (r.value || '').trim(); if (r.index === 0 && n) { byId(a.id).n = n; commit(); } }) },
          { label: '移到', sub: st.rooms.map(r => ({ label: r, checked: a.room === r, action: () => { byId(a.id).room = r; commit(); } })) }, '-',
          { label: '移除配件…', action: () => removeAcc(a) }
        ];
      }
      function sceneMenu(sc) {
        return [{ label: '运行场景', action: () => runSceneUi(sc.id) }, { label: '编辑场景…', action: () => sceneForm(sc) }, '-',
          { label: '删除场景…', action: () => api.alert({ title: '要删除“' + sc.n + '”场景吗？', message: st.autos.some(u => u.scene === sc.id) ? '使用这个场景的自动化将无法运行。' : '', buttons: [{ label: '删除', danger: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) { st.scenes = st.scenes.filter(x => x !== sc); commit(); } }) }];
      }
      function autoMenu(u) {
        const sc = st.scenes.find(x => x.id === u.scene);
        return [{ label: '立即运行', disabled: !sc, action: () => runSceneUi(u.scene) }, { label: '编辑自动化…', action: () => autoForm(u) }, { label: u.on ? '关闭此自动化' : '打开此自动化', action: () => { u.on = !u.on; commit(); } }, '-',
          { label: '删除自动化…', action: () => api.alert({ title: '要删除这个自动化吗？', message: trigText(u) + (sc ? ' · 运行“' + sc.n + '”' : ''), buttons: [{ label: '删除', danger: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) { st.autos = st.autos.filter(x => x !== u); commit(); } }) }];
      }
      const addMenu = () => [{ label: '添加配件…', action: H.addAcc }, { label: '添加场景…', action: H.addScene }, { label: '添加自动化…', action: H.addAuto }, '-', { label: '添加房间…', action: H.addRoom }];
      const moreMenu = () => [{ header: '墙纸' }].concat(WALLS.map(w => ({ label: w[1], checked: st.wp === w[0], action: () => H.setWall(w[0]) })), ['-',
        { label: '打开所有灯', action: () => H.all('light', true) }, { label: '关闭所有灯', action: () => H.all('light', false) }, { label: '锁定所有门锁', action: () => H.all('lock', true) }, '-',
        { label: '恢复默认家庭…', action: () => api.alert({ title: '要恢复默认家庭吗？', message: '所有配件、房间、场景和自动化都会恢复为初始状态。', buttons: [{ label: '恢复', danger: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) { st = seed(); nav.view = 'home'; closeCtl(); commit(); } }) }]);

      /* ---------- 事件 ---------- */
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        api.menu(b.dataset.a === 'add' ? addMenu() : moreMenu(), { anchor: b, side: 'bottom', align: 'end', gap: 2 });
      });
      sb.addEventListener('click', e => { const it = e.target.closest('[data-v]'); if (it) H.go(it.dataset.v); });
      sb.addEventListener('contextmenu', e => {
        e.preventDefault();
        const it = e.target.closest('[data-v]');
        if (it && it.dataset.v.indexOf('room:') === 0) api.menu(roomMenu(it.dataset.v.slice(5)), S.evPos(e));
        else api.menu([{ label: '添加房间…', action: H.addRoom }], S.evPos(e));
      });
      scroll.addEventListener('click', e => {
        const t = e.target;
        const chip = t.closest('.hm-chip'); if (chip) { H.go(chip.dataset.v); return; }
        const sc = t.closest('[data-sc]'); if (sc) { runSceneUi(sc.dataset.sc); return; }
        const run = t.closest('[data-run]'); if (run) { const u = st.autos.find(x => x.id === run.dataset.run); if (u) runSceneUi(u.scene); return; }
        const sw = t.closest('[data-usw]'); if (sw) { const u = st.autos.find(x => x.id === sw.dataset.usw); if (u) { u.on = !u.on; commit(); } return; }
        const um = t.closest('[data-umore]'); if (um) { const u = st.autos.find(x => x.id === um.dataset.umore); if (u) api.menu(autoMenu(u), { anchor: um, side: 'bottom', align: 'end', gap: 2 }); return; }
        const a = t.closest('[data-a]'); if (a) { ({ addscene: H.addScene, addauto: H.addAuto, addacc: H.addAcc })[a.dataset.a](); return; }
        const tl = t.closest('.hm-tile, .hm-camt'); if (tl) { if (t.closest('.hm-tic')) toggle(byId(tl.dataset.id)); else openCtl(tl.dataset.id); return; }
        const au = t.closest('.hm-auto'); if (au) { const u = st.autos.find(x => x.id === au.dataset.u); if (u) autoForm(u); return; }
        const sec = t.closest('.hm-sec[data-room]'); if (sec) H.go('room:' + sec.dataset.room);
      });
      scroll.addEventListener('contextmenu', e => {
        e.preventDefault();
        const t = e.target, p = S.evPos(e);
        const tl = t.closest('.hm-tile, .hm-camt'); if (tl) { api.menu(accMenu(byId(tl.dataset.id)), p); return; }
        const sc = t.closest('[data-sc]'); if (sc) { api.menu(sceneMenu(st.scenes.find(x => x.id === sc.dataset.sc)), p); return; }
        const au = t.closest('.hm-auto'); if (au) { api.menu(autoMenu(st.autos.find(x => x.id === au.dataset.u)), p); return; }
        const sec = t.closest('.hm-sec[data-room]'); if (sec) { api.menu(roomMenu(sec.dataset.room), p); return; }
        api.menu(addMenu().concat(['-', { label: '墙纸', sub: WALLS.map(w => ({ label: w[1], checked: st.wp === w[0], action: () => H.setWall(w[0]) })) }]), p);
      });
      api.listen(document, 'keydown', e => { if (api.isActive() && e.key === 'Escape' && ctl && !NS.ui.menuOpen()) closeCtl(); });
      scroll.addEventListener('scroll', () => tbTitle.classList.toggle('on', scroll.scrollTop > 48));

      api.sub('home:state', () => { st = load(store); paint(); });
      api.interval(() => { const ts = camTs(); scroll.querySelectorAll('.hm-cam-ts').forEach(e => { e.textContent = ts; }); if (ctl) ctl.tick(); }, 1000);
      paint();
    }
  });
})();
