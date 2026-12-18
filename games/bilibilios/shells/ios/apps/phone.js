/* ===========================================================
   iOS · 电话 / 通讯录 / FaceTime 通话（iOS 18）
   本文件由几段独立 IIFE 组成：
     (1) 联系人数据与工具：NS.contactsData（种子）/ NS.contactsOf(sys) 持久化仓库 / NS.contactAvatar / NS.fmtPhone / NS.callLogOf(sys)
     (2) NS.ContactsUI：通讯录列表（我的名片、字母分组、右侧索引条）、联系人详情、编辑页 —— 电话、通讯录、信息共用
     (3) 电话 App：个人收藏 / 最近通话 / 通讯录 / 拨号键盘 / 语音留言
     (4) 通话界面（NS.PhoneCall）、通讯录 App、FaceTime 通话 App
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* ---------- 头像插画（无五官的扁平人像，SVG） ---------- */
  const HAIR = {
    short: 'M33.5 44.5c-2.6-14.4 5.4-24.8 17.6-24.8 11.4 0 19.2 8.4 16.4 23.2-3-6.6-8.6-10.6-16.4-10.4-7.6.2-13.6 4.4-17.6 12z',
    side: 'M33.6 45c-2.8-15.2 6-25.6 18-25.4 10.6.2 18 8.8 15.6 22.4-6-1-13.2-4.6-17.4-10.8-3.6 6.6-9 11.2-16.2 13.8z',
    bob: 'M31.8 47c-.8-16.4 7.8-26.6 19.2-26.6s19.2 9.4 18 24.6c-7.2-1.4-12.6-5.2-15.6-11-3.4 6.8-11.2 11.6-21.6 13z',
    bun: 'M33.6 45c-2.4-14.4 5.6-24.4 17.4-24.4 11.2 0 19 8.6 16.4 22.4-6.8-.6-12.8-3.6-16.4-9-3.6 5.6-9.6 9.6-17.4 11z'
  };
  const BACK = {
    bob: 'M30.5 48c-1-17 8-27.6 20-27.6s20.8 10.4 19.6 27.4l-.6 15.6c-6.2 2-12.6 2.8-19.4 2.8s-13.2-.8-19-2.6z',
    long: 'M29.6 48c-.6-17.4 8.6-28.2 20.8-28.2s21 10.6 20 28.2l1.4 30c-7.2 3-14.4 4.4-21.6 4.4s-14.4-1.4-21.4-4.4z'
  };
  const artCache = {};
  function portrait(p) {
    const key = JSON.stringify(p);
    if (artCache[key]) return artCache[key];
    const front = p.style === 'long' ? 'bob' : p.style;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>' +
      '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.bg[0] + '"/><stop offset="1" stop-color="' + p.bg[1] + '"/></linearGradient>' +
      '<radialGradient id="g" cx=".32" cy=".18" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.shirt + '"/><stop offset="1" stop-color="' + (p.shirt2 || p.shirt) + '"/></linearGradient></defs>' +
      (p.nobg ? '' : '<rect width="100" height="100" fill="url(#b)"/>');
    if (BACK[p.style]) s += '<path d="' + BACK[p.style] + '" fill="' + p.hair + '"/>';
    s += '<path d="M12 102c1.6-19.6 16.6-30.4 38-30.4S86.4 82.4 88 102z" fill="url(#s)"/>' +
      '<path d="M43.2 58h13.6v12.6c0 4.2-3 6.6-6.8 6.6s-6.8-2.4-6.8-6.6z" fill="' + (p.shade || '#dcae8c') + '"/>' +
      '<ellipse cx="34.6" cy="47.6" rx="3.4" ry="4.8" fill="' + (p.shade || '#dcae8c') + '"/><ellipse cx="65.4" cy="47.6" rx="3.4" ry="4.8" fill="' + (p.shade || '#dcae8c') + '"/>' +
      '<ellipse cx="50" cy="45.4" rx="15.8" ry="19" fill="' + (p.skin || '#f2d0b4') + '"/>' +
      '<path d="' + HAIR[front] + '" fill="' + p.hair + '"/>';
    if (p.style === 'bun') s += '<circle cx="50.6" cy="18.6" r="8.4" fill="' + p.hair + '"/>';
    if (p.collar) s += '<path d="M41 74.6 50 84l9-9.4" fill="none" stroke="' + p.collar + '" stroke-width="2.4" stroke-linejoin="round"/>';
    s += (p.nobg ? '' : '<rect width="100" height="100" fill="url(#g)"/>') + '</svg>';
    return (artCache[key] = U.svgUrl(s));
  }
  NS.portraitURL = portrait;
  /* 视频通话里的"人物"：有照片用照片的造型，没有就按名字生成一个 */
  NS.figureOf = function (c) {
    if (c && c.photo) return c.photo;
    const h = NS.hash((c && c.name) || 'x');
    const shirts = [['#4a6fa5', '#3a5a8c'], ['#6b8e6b', '#557a55'], ['#b5651d', '#97521a'], ['#5d5d6e', '#4a4a59'], ['#a05c7b', '#874a66']];
    const sh = shirts[h % shirts.length];
    return { style: ['short', 'side', 'bob', 'short'][h % 4], hair: ['#1f1a17', '#2b2220', '#3b2a22'][h % 3], shirt: sh[0], shirt2: sh[1], bg: ['#c9d6df', '#8fa3b5'], skin: '#f0cdb0' };
  };

  /* ---------- 联系人种子数据（py = 拼音，用于排序/分组/T9） ---------- */
  NS.contactsData = [
    { id: 'mom', name: '妈妈', py: 'mama', phones: [{ l: '手机', n: '13805712233' }, { l: '住宅', n: '057188216630' }], email: 'meihua.lin@163.example', fav: true, birthday: '3月12日',
      note: '喜欢百合花，不爱吃香菜。', photo: { style: 'bob', hair: '#2b211d', shirt: '#e05a6d', shirt2: '#c9405a', bg: ['#ffd3a5', '#fd8c87'], skin: '#f4d3b8' } },
    { id: 'dad', name: '爸爸', py: 'baba', phones: [{ l: '手机', n: '13905716688' }], fav: true, birthday: '8月26日' },
    { id: 'sister', name: '姐姐', py: 'jiejie', phones: [{ l: '手机', n: '15057180921' }], email: 'xiaoyu.lin@icloud.example', fav: true,
      photo: { style: 'long', hair: '#33261f', shirt: '#5aa9f0', shirt2: '#3d8fe0', bg: ['#a8edea', '#7cb8ff'], skin: '#f5d6bd' } },
    { id: 'zhou', name: '周子轩', py: 'zhouzixuan', phones: [{ l: '手机', n: '18667125530' }], email: 'zixuan.zhou@outlook.example', company: '自由摄影师', fav: true,
      photo: { style: 'short', hair: '#1f1a17', shirt: '#3e5c8a', shirt2: '#2d4670', bg: ['#a1c4fd', '#c2e9fb'], skin: '#efc8a6', shade: '#d9a983', collar: '#e8eef8' } },
    { id: 'wang', name: '王建国', py: 'wangjianguo', phones: [{ l: '工作', n: '13757106601' }, { l: '公司', n: '057186701200' }], company: '星河科技 · 产品部经理', email: 'jianguo.wang@xinghe.example',
      photo: { style: 'side', hair: '#4a4a4a', shirt: '#2f3e52', shirt2: '#1f2a3a', bg: ['#e0c3fc', '#8ec5fc'], skin: '#eec5a2', shade: '#d6a682', collar: '#ffffff' } },
    { id: 'lina', name: '李娜', py: 'lina', phones: [{ l: '手机', n: '15168309927' }], company: '星河科技 · 设计', email: 'na.li@xinghe.example',
      photo: { style: 'long', hair: '#4a2c21', shirt: '#f3efe8', shirt2: '#e2dcd2', bg: ['#d4fc79', '#96e6a1'], skin: '#f5d4ba' } },
    { id: 'chenhao', name: '陈浩', py: 'chenhao', phones: [{ l: '手机', n: '17706521184' }], company: '星河科技 · 前端开发' },
    { id: 'chenyt', name: '陈雨桐', py: 'chenyutong', phones: [{ l: '手机', n: '18867053312' }], email: 'yutong@qq.example', birthday: '11月23日',
      photo: { style: 'bun', hair: '#3a2a22', shirt: '#9b87d6', shirt2: '#7e69c2', bg: ['#fbc2eb', '#a6c1ee'], skin: '#f6d8c0' } },
    { id: 'zhangls', name: '张老师', py: 'zhanglaoshi', phones: [{ l: '手机', n: '13606528870' }], company: '瑜伽馆 · 私教', note: '周二、周四 19:00 上课' },
    { id: 'zhaomin', name: '赵敏', py: 'zhaomin', phones: [{ l: '手机', n: '13958013746' }],
      photo: { style: 'bob', hair: '#5a3825', shirt: '#ff9a76', shirt2: '#f47c5a', bg: ['#fdfcfb', '#e2d1c3'], skin: '#f3d1b5' } },
    { id: 'anqi', name: '安琪', py: 'anqi', phones: [{ l: '手机', n: '18758127705' }] },
    { id: 'bailu', name: '白露', py: 'bailu', phones: [{ l: '手机', n: '15925610038' }] },
    { id: 'dengkai', name: '邓凯', py: 'dengkai', phones: [{ l: '手机', n: '13675893321' }], company: '置业顾问' },
    { id: 'emily', name: 'Emily Chen', py: 'emily chen', first: 'Emily', last: 'Chen', phones: [{ l: '手机', n: '+14155550142' }], email: 'emily.chen@mail.example', company: 'Design Lab' },
    { id: 'fangqing', name: '方晴', py: 'fangqing', phones: [{ l: '手机', n: '18072659901' }] },
    { id: 'hewei', name: '何伟', py: 'hewei', phones: [{ l: '手机', n: '13588026417' }], note: '大学室友' },
    { id: 'liuyang', name: '刘洋', py: 'liuyang', phones: [{ l: '手机', n: '15700083326' }] },
    { id: 'sunyue', name: '孙悦', py: 'sunyue', phones: [{ l: '手机', n: '18969127753' }] },
    { id: 'tangning', name: '唐宁', py: 'tangning', phones: [{ l: '手机', n: '13429103385' }] },
    { id: 'wuye', name: '物业服务中心', py: 'wuyefuwuzhongxin', mono: '物业', phones: [{ l: '公司', n: '057187331100' }], company: '翠苑小区' },
    { id: 'wuhao', name: '吴昊', py: 'wuhao', phones: [{ l: '手机', n: '15267188842' }] },
    { id: 'xujing', name: '徐静', py: 'xujing', phones: [{ l: '手机', n: '13868076629' }] },
    { id: 'yangfan', name: '杨帆', py: 'yangfan', phones: [{ l: '手机', n: '18157112094' }] },
    { id: 'kefu', name: '中国移动', py: 'zhongguoyidong', mono: '移动', phones: [{ l: '客服', n: '10086' }] }
  ];
  NS.meCard = function (sys) {
    const name = (sys && sys.settings.userName) || '林小满';
    return { id: 'me', name, py: 'linxiaoman', phones: [{ l: '手机', n: '18612345678' }], email: (sys && sys.settings.appleId) || '', me: true,
      photo: { style: 'bob', hair: '#2a2220', shirt: '#ffb547', shirt2: '#f59b23', bg: ['#ffecd2', '#fcb69f'], skin: '#f5d6bd' } };
  };

  /* ---------- 头像 ---------- */
  NS.monogram = function (c) {
    if (c.mono) return c.mono;
    const n = String(c.name || '').trim();
    if (!n) return '';
    if (/[一-龥]/.test(n)) return n.length <= 2 ? n : n.slice(-2);
    return n.split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
  };
  NS.contactAvatar = function (c, size, extra) {
    size = size || 40;
    const st = 'width:' + size + 'px;height:' + size + 'px';
    if (!c) return '<div class="ios-avatar ct-av ct-av-mono' + (extra ? ' ' + extra : '') + '" style="' + st + '">' + NS.sf('person-fill', { size: Math.round(size * 0.6), color: '#fff' }) + '</div>';
    if (c.photo) return '<div class="ios-avatar ct-av' + (extra ? ' ' + extra : '') + '" style="' + st + ';background:center/cover url(\'' + portrait(c.photo) + '\')"></div>';
    const t = NS.monogram(c);
    const fs = Math.round(size * (t.length > 1 ? (/[一-龥]/.test(t) ? 0.34 : 0.4) : 0.44));
    return '<div class="ios-avatar ct-av ct-av-mono' + (extra ? ' ' + extra : '') + '" style="' + st + ';font-size:' + fs + 'px">' + U.esc(t) + '</div>';
  };
  /* 群组头像：最多 3 个成员头像错落叠放 */
  NS.groupAvatar = function (members, size) {
    const m = members.filter(Boolean).slice(0, 3);
    const pos = m.length >= 3 ? [[0.04, 0.1, 0.5], [0.47, 0.02, 0.45], [0.3, 0.5, 0.48]] : [[0.02, 0.06, 0.6], [0.4, 0.36, 0.58]];
    return '<div class="ct-gav" style="width:' + size + 'px;height:' + size + 'px">' + m.map((c, i) => {
      const p = pos[i], s = Math.round(size * p[2]);
      return '<span style="left:' + Math.round(size * p[0]) + 'px;top:' + Math.round(size * p[1]) + 'px">' + NS.contactAvatar(c, s) + '</span>';
    }).join('') + '</div>';
  };
  NS.contactColor = function (c) { return c && c.photo ? c.photo.bg : ['#9aa0ad', '#6d7280']; };

  /* ---------- 号码格式化（中国大陆习惯：138 0571 2233 / 0571 8821 6630 / 400 820 8820） ---------- */
  NS.fmtPhone = function (s) {
    let d = String(s == null ? '' : s).replace(/[^\d+*#]/g, '');
    let pre = '';
    if (d.indexOf('+86') === 0) { pre = '+86 '; d = d.slice(3); }
    else if (d.indexOf('+1') === 0 && d.length > 2) { const r = d.slice(2); return '+1 ' + (r.length > 3 ? '(' + r.slice(0, 3) + ') ' + r.slice(3, 6) + (r.length > 6 ? '-' + r.slice(6) : '') : r); }
    if (/[*#+]/.test(d)) return pre + d;
    const g = (str, sizes) => { const out = []; let i = 0; sizes.forEach(n => { if (i < str.length) { out.push(str.slice(i, i + n)); i += n; } }); if (i < str.length) out.push(str.slice(i)); return out.join(' '); };
    if (/^1/.test(d) && d.length >= 6 && d.length <= 11 && !/^1(0|2)\d{3}$/.test(d)) return pre + g(d, [3, 4, 4]);
    if (/^0/.test(d) && d.length > 3) return pre + (/^0[12]/.test(d) ? g(d, [3, 4, 4]) : g(d, [4, 4, 4]));
    if (/^[48]00/.test(d) && d.length > 3) return pre + g(d, [3, 3, 4]);
    if (d.length >= 7 && d.length <= 8) return pre + g(d, [4, 4]);
    return pre + d;
  };
  NS.digits = s => String(s || '').replace(/[^\d*#+]/g, '').replace(/^\+86/, '');
  const AREA = { '010': '北京', '021': '上海', '020': '广东广州', '0755': '广东深圳', '0571': '浙江杭州', '0574': '浙江宁波', '025': '江苏南京', '028': '四川成都', '027': '湖北武汉', '029': '陕西西安' };
  NS.phoneLocation = function (num) {
    const d = NS.digits(num);
    if (/^0/.test(d)) return AREA[d.slice(0, 3)] || AREA[d.slice(0, 4)] || '中国';
    if (/^1[3-9]\d{9}$/.test(d)) return ['浙江杭州', '浙江杭州', '上海', '江苏苏州', '浙江宁波', '北京', '广东深圳'][NS.hash(d) % 7];
    if (/^[48]00/.test(d)) return '全国';
    return '';
  };
  /* T9：键盘数字 ↔ 字母 */
  const T9 = { a: 2, b: 2, c: 2, d: 3, e: 3, f: 3, g: 4, h: 4, i: 4, j: 5, k: 5, l: 5, m: 6, n: 6, o: 6, p: 7, q: 7, r: 7, s: 7, t: 8, u: 8, v: 8, w: 9, x: 9, y: 9, z: 9 };
  NS.t9 = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '').split('').map(ch => T9[ch]).join('');

  /* ---------- 联系人仓库（按系统实例持久化在 sys.store 的 'contacts'；变化时发 'contacts' 事件） ---------- */
  const repoCache = new WeakMap();
  NS.contactsOf = function (sys) {
    if (repoCache.has(sys)) return repoCache.get(sys);
    let list = sys.store.get('contacts', null);
    if (!Array.isArray(list)) list = JSON.parse(JSON.stringify(NS.contactsData));
    const save = () => { sys.store.set('contacts', list); sys.emit('contacts', list); };
    const repo = {
      all: () => list.slice(),
      get: id => id === 'me' ? NS.meCard(sys) : list.find(c => c.id === id) || null,
      me: () => NS.meCard(sys),
      byNumber(num) {
        const d = NS.digits(num);
        if (!d) return null;
        return list.find(c => (c.phones || []).some(p => NS.digits(p.n) === d)) || null;
      },
      favs: () => list.filter(c => c.fav),
      setFav(id, on) { const c = list.find(x => x.id === id); if (c) { c.fav = !!on; save(); } },
      save(c) {
        if (!c.id) c.id = U.uid('c');
        const i = list.findIndex(x => x.id === c.id);
        if (i >= 0) list[i] = c; else list.push(c);
        save(); return c;
      },
      remove(id) { list = list.filter(c => c.id !== id); save(); },
      search(q) {
        q = String(q || '').trim().toLowerCase();
        if (!q) return list.slice();
        const qd = q.replace(/\s/g, '');
        return list.filter(c => c.name.toLowerCase().indexOf(q) >= 0 || (c.py || '').replace(/\s/g, '').indexOf(qd) === 0 ||
          (c.company || '').toLowerCase().indexOf(q) >= 0 || (/^\d+$/.test(qd) && (c.phones || []).some(p => NS.digits(p.n).indexOf(qd) >= 0)));
      },
      /* 拨号键盘的智能匹配（号码包含 / 拼音全拼或首字母的 T9） */
      t9(dg) {
        if (!dg || dg.length < 2) return [];
        const res = [];
        list.forEach(c => {
          const num = (c.phones || []).find(p => NS.digits(p.n).indexOf(dg) >= 0);
          if (num) { res.push({ c, p: num, score: NS.digits(num.n).indexOf(dg) === 0 ? 0 : 2 }); return; }
          const py = (c.py || '').split(/\s+/);
          const full = NS.t9(py.join('')), init = NS.t9(py.map(s => s[0]).join(''));
          if (full.indexOf(dg) === 0 || init.indexOf(dg) === 0) res.push({ c, p: c.phones && c.phones[0], score: 1 });
        });
        return res.filter(r => r.p).sort((a, b) => a.score - b.score);
      }
    };
    repoCache.set(sys, repo);
    return repo;
  };
  /* 分组首字母（# 为数字/其他） */
  NS.contactLetter = function (c) {
    const ch = ((c.last || c.py || c.name || '#')[0] || '#').toUpperCase();
    return /[A-Z]/.test(ch) ? ch : '#';
  };
  NS.sortContacts = function (list) {
    return list.slice().sort((a, b) => {
      const la = NS.contactLetter(a), lb = NS.contactLetter(b);
      if (la !== lb) return la === '#' ? 1 : lb === '#' ? -1 : la < lb ? -1 : 1;
      return (a.last || a.py || a.name).localeCompare(b.last || b.py || b.name);
    });
  };

  /* ---------- 通话记录（电话"最近通话"与 FaceTime 共用） ---------- */
  const logCache = new WeakMap();
  NS.callLogOf = function (sys) {
    if (logCache.has(sys)) return logCache.get(sys);
    let log = sys.store.get('calllog', null);
    if (!Array.isArray(log)) {
      const now = Date.now(), m = 60e3, h = 3600e3, d = 864e5;
      const day = (n, hh, mm) => { const x = new Date(now - n * d); x.setHours(hh, mm, 0, 0); return x.getTime(); };
      log = [
        { id: 'l1', cid: 'mom', num: '13805712233', dir: 'out', kind: 'audio', t: now - 26 * m, dur: 312 },
        { id: 'l2', num: '02158880000', dir: 'missed', kind: 'audio', t: now - 2.3 * h, dur: 0 },
        { id: 'l3', cid: 'zhou', num: '18667125530', dir: 'in', kind: 'audio', t: day(1, 21, 7), dur: 95 },
        { id: 'l4', cid: 'wang', num: '13757106601', dir: 'out', kind: 'audio', t: day(1, 10, 32), dur: 640 },
        { id: 'l5', cid: 'lina', num: '15168309927', dir: 'in', kind: 'video', t: day(2, 20, 15), dur: 1220 },
        { id: 'l6', cid: 'dad', num: '13905716688', dir: 'missed', kind: 'audio', t: day(3, 12, 4), dur: 0, count: 2 },
        { id: 'l7', cid: 'chenyt', num: '18867053312', dir: 'out', kind: 'video', t: day(4, 22, 41), dur: 1830 },
        { id: 'l8', num: '4008203688', dir: 'missed', kind: 'audio', t: day(5, 15, 20), dur: 0 },
        { id: 'l9', cid: 'sister', num: '15057180921', dir: 'in', kind: 'audio', t: day(6, 19, 2), dur: 428 },
        { id: 'l10', cid: 'zhangls', num: '13606528870', dir: 'out', kind: 'audio', t: day(8, 18, 10), dur: 63 },
        { id: 'l11', cid: 'wuye', num: '057187331100', dir: 'in', kind: 'audio', t: day(10, 9, 45), dur: 151 },
        { id: 'l12', cid: 'emily', num: '+14155550142', dir: 'in', kind: 'video', t: day(12, 8, 30), dur: 905 }
      ];
    }
    const save = () => { sys.store.set('calllog', log.slice(0, 80)); sys.emit('calllog', log); };
    const api = {
      list: () => log.slice().sort((a, b) => b.t - a.t),
      add(e) {
        e = Object.assign({ id: U.uid('l'), t: Date.now(), dur: 0, kind: 'audio' }, e);
        const top = api.list()[0];
        // 同一号码连续未接合并成一条（显示 "(2)"）
        if (top && top.num === e.num && top.dir === e.dir && top.kind === e.kind && e.dir === 'missed') { top.count = (top.count || 1) + 1; top.t = e.t; }
        else log.unshift(e);
        save(); return e;
      },
      remove(id) { log = log.filter(x => x.id !== id); save(); },
      clear(kind) { log = kind ? log.filter(x => x.kind !== kind) : []; save(); },
      forContact(cid, num) { return api.list().filter(x => (cid && x.cid === cid) || (num && NS.digits(x.num) === NS.digits(num))); }
    };
    logCache.set(sys, api);
    return api;
  };
  NS.fmtCallDur = function (s) {
    if (!s) return '';
    if (s < 60) return s + ' 秒';
    const m = Math.floor(s / 60), h = Math.floor(m / 60);
    return h ? h + ' 小时 ' + (m % 60) + ' 分钟' : m + ' 分钟';
  };

  /* ---------- 本文件和信息 App 需要、sf.js 里没有的图标 ---------- */
  const def = (n, s) => { if (NS.sfNames.indexOf(n) < 0) NS.sfDefine(n, s); };
  def('delete-left', 's:M9 5h10.5A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H9L2.6 12z|s:M11.6 9.2l5.6 5.6M17.2 9.2l-5.6 5.6');
  def('delete-left-fill', 'f:M9 5h10.5A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H9L2.6 12z|k:M11.6 9.2l5.6 5.6M17.2 9.2l-5.6 5.6');
  def('video', 'r:2.3,6.3,13.4,11.4,2.6|s:M17.2 10.4l4.5-3v9.2l-4.5-3z');
  def('mic-slash-fill', 'R:9,2.8,6,11.6,3|s:M5.8 11a6.2 6.2 0 0 0 12.4 0M12 17.2v3.6|s:M4 3.5l16 17');
  def('speaker-wave-3-fill', 'f:M2.8 9.3v5.4c0 .5.4.9.9.9h2.8l3.9 3.5c.6.5 1.5.1 1.5-.7V5.6c0-.8-.9-1.2-1.5-.7L6.5 8.4H3.7c-.5 0-.9.4-.9.9z|s:M14.6 9.2a3.9 3.9 0 0 1 0 5.6|s:M17 7a7 7 0 0 1 0 10|s:M19.4 4.8a10.2 10.2 0 0 1 0 14.4');
  def('person-badge-plus', 'c:9.5,8,3.8|s:M2.8 20c.8-3.6 3.4-5.6 6.7-5.6 1.6 0 3 .5 4.1 1.3|s:M18.5 13v7M15 16.5h7');
  def('person-crop-circle', 'c:12,12,9.5|c:12,9.8,3.4|s:M5.9 18.4c1.4-2.4 3.6-3.6 6.1-3.6s4.7 1.2 6.1 3.6');
  def('waveform', 's:M3.5 10.5v3M7 7.5v9M10.5 4.5v15M14 8v8M17.5 6v12M21 10.5v3');
  def('shareplay', 'C:12,9,2.6|s:M7.6 13.6a6 6 0 1 1 8.8 0|s:M4.6 16.6a10 10 0 1 1 14.8 0|f:M8.5 21l3.5-5 3.5 5z');
  def('face-smiling', 'c:12,12,9.5|C:9,10,1.2|C:15,10,1.2|s:M8.2 14.2a4.6 4.6 0 0 0 7.6 0');
  def('phone-arrow-up-right', 'f:M6.7 5.2l1.9-.4a1.1 1.1 0 0 1 1.2.6l1 2.5a1.1 1.1 0 0 1-.3 1.2L9.2 10.3a10 10 0 0 0 4.5 4.5l1.3-1.4a1.1 1.1 0 0 1 1.2-.3l2.5 1a1.1 1.1 0 0 1 .6 1.2l-.4 1.9a1.4 1.4 0 0 1-1.4 1.1C10.7 18.3 6.5 13.9 5.6 6.6a1.4 1.4 0 0 1 1.1-1.4z|s:M14.5 3.5h6v6M20.5 3.5l-6.5 6.5');
  def('pin-fill', 'f:M14.6 2.8l6.6 6.6-1.6 1.2-1.4-.4-3.4 3.4.3 3.6-1.5 1.5-3.6-3.6-4.8 4.8-1.2.3.3-1.2 4.8-4.8-3.6-3.6 1.5-1.5 3.6.3 3.4-3.4-.4-1.4z');
  def('bell-slash-fill', 'f:M12 2.8a1.3 1.3 0 0 0-1.3 1.3v.6A6.1 6.1 0 0 0 5.9 10.6v4.1l-1.6 2.4a.8.8 0 0 0 .7 1.2h14a.8.8 0 0 0 .7-1.2l-1.6-2.4v-4.1a6.1 6.1 0 0 0-4.8-5.9v-.6A1.3 1.3 0 0 0 12 2.8zM9.5 19.5a2.6 2.6 0 0 0 5 0z|s:M3.5 3l17 18');
  def('message-unread', 'f:M12 3.3c-5.1 0-9.2 3.4-9.2 7.6 0 2.5 1.4 4.6 3.5 6-.2 1.3-.9 2.6-1.9 3.5 2 0 3.9-.7 5.2-1.9.8.2 1.6.3 2.4.3 5.1 0 9.2-3.4 9.2-7.6s-4.1-7.9-9.2-7.9z|K:17.6,5.6,3.6|C:17.6,5.6,2.4');
  def('person-2', 'c:9,7.8,3.4|s:M2.8 19.6c.4-3.4 3-5.6 6.2-5.6s5.8 2.2 6.2 5.6|c:16.6,8.6,2.7|s:M16.8 13.6c2.6.2 4.4 1.9 4.6 4.6');
  def('plus-circle', 'c:12,12,9.5|s:M12 7.5v9M7.5 12h9');
  def('square-and-pencil', 's:M11 4.5H6.3a2 2 0 0 0-2 2v11.2a2 2 0 0 0 2 2h11.2a2 2 0 0 0 2-2V13|s:M17.7 3.8a1.8 1.8 0 0 1 2.5 2.5l-8.1 8.1-3.4.9.9-3.4z');
})();

/* ===================== (2) 通讯录界面：列表 / 详情 / 编辑（电话、通讯录 App 共用） ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');
  const CUI = NS.ContactsUI = {};
  /* 选择联系人的卡片页：CUI.pick(api, title, cb(contact)) */
  CUI.pick = function (api, title, cb) {
    const repo = NS.contactsOf(api.sys);
    return api.ui.sheet({
      title, right: [{ text: '取消' }], cls: 'ph-pick',
      render(el, s) {
        const sb = api.ui.searchBar({ placeholder: '搜索', onInput: q => paint(q) });
        const box = U.h('<div class="ph-pick-list"></div>');
        el.appendChild(U.h('<div class="ph-pick-search"></div>')).appendChild(sb.el);
        el.appendChild(box);
        const paint = q => { box.innerHTML = NS.sortContacts(repo.search(q)).map(c => '<div class="ct-row ios-pressable" data-id="' + U.esc(c.id) + '"><span>' + CUI.nameHTML(c) + '</span></div>').join(''); };
        paint('');
        U.on(box, 'click', '.ct-row', (e, r) => { const c = repo.get(r.getAttribute('data-id')); s.close(); if (c) cb(c); });
      }
    });
  };

  function nameHTML(c) {
    if (c.first || c.last) return U.esc(c.first || '') + (c.first && c.last ? ' ' : '') + '<b>' + U.esc(c.last || '') + '</b>';
    return U.esc(c.name);
  }
  CUI.nameHTML = nameHTML;

  /* 默认的四个操作（不同 App 可以覆盖） */
  CUI.actions = function (api, o) {
    o = o || {};
    return {
      message: o.message || (c => api.open('messages', { contact: c.id })),
      call: o.call || ((c, p) => api.open('phone', { call: c.id, num: p ? p.n : null })),
      video: o.video || (c => api.open('facetime', { call: c.id })),
      mail: o.mail || (c => { if (NS.app('mail')) api.open('mail', { to: c.email }); else api.toast('未设置"邮件"帐户'); })
    };
  };

  /* ---------- 列表页 ---------- */
  CUI.listSpec = function (api, o) {
    o = o || {};
    const repo = NS.contactsOf(api.sys);
    let query = '', page = null;
    const open = c => (o.onOpen ? o.onOpen(c, page) : page.nav.push(CUI.detailSpec(api, c, { actions: o.actions, backTitle: o.title || '通讯录' })));
    function paint() {
      if (!page) return;
      const el = page.content;
      const all = query ? repo.search(query) : repo.all();
      const list = NS.sortContacts(all);
      let html = '<div class="ct-list">';
      if (!query) {
        const me = repo.me();
        html += '<div class="ct-me ios-pressable" data-id="me">' + NS.contactAvatar(me, 60) + '<div class="ct-me-t"><b>' + U.esc(me.name) + '</b><span>我的名片</span></div></div>';
      }
      if (query && !list.length) html += '<div class="ct-noresult">无结果</div>';
      const groups = {};
      list.forEach(c => { const l = query ? '' : NS.contactLetter(c); (groups[l] = groups[l] || []).push(c); });
      Object.keys(groups).sort((a, b) => a === '#' ? 1 : b === '#' ? -1 : a < b ? -1 : 1).forEach(l => {
        html += '<div class="ct-sec" data-l="' + l + '">' + (l ? '<div class="ct-sec-h">' + l + '</div>' : '') +
          groups[l].map(c => '<div class="ct-row ios-pressable" data-id="' + U.esc(c.id) + '"><span>' + nameHTML(c) + '</span></div>').join('') + '</div>';
      });
      if (!query) html += '<div class="ct-count">' + list.length + ' 位联系人</div>';
      el.innerHTML = html + '</div>';
      const idx = U.q('.ct-index', page.el);
      if (idx) idx.style.display = query ? 'none' : '';
    }
    function jump(l) {
      const secs = U.qa('.ct-sec', page.content);
      let target = null;
      for (let i = LETTERS.indexOf(l); i >= 0 && !target; i--) target = secs.find(s => s.getAttribute('data-l') === LETTERS[i]);
      if (!target) target = secs[0];
      if (!target) return;
      const sc = page.scroll, scale = (OSSim.screen && OSSim.screen.scale) || 1;
      const top = (target.getBoundingClientRect().top - sc.getBoundingClientRect().top) / scale;
      sc.scrollTop = Math.max(0, sc.scrollTop + top - (api.screen.sat + 44));
      NS.haptic(4);
    }
    return {
      title: o.title || '通讯录', large: true, cls: 'ct-list-page' + (o.tabbed ? ' ct-tabbed' : ''), backLabel: o.title || '通讯录',
      left: o.left, right: [{ icon: 'plus', size: 22, weight: 2.2, onTap: () => CUI.editSheet(api, null, c => c && open(c)) }],
      search: { placeholder: '搜索', onInput: q => { query = q; paint(); }, onCancel: () => { query = ''; paint(); } },
      render(el, pg) {
        page = pg;
        paint();
        U.on(el, 'click', '[data-id]', (e, r) => { const c = repo.get(r.getAttribute('data-id')); if (c) open(c); });
        const idx = U.h('<div class="ct-index ios-noscrolldrag">' + LETTERS.map(l => '<i data-l="' + l + '">' + l + '</i>').join('') + '</div>');
        pg.el.appendChild(idx);
        const pick = ev => {
          const r = idx.getBoundingClientRect();
          const i = U.clamp(Math.floor((ev.clientY - r.top) / r.height * LETTERS.length), 0, LETTERS.length - 1);
          if (idx._last !== i) { idx._last = i; jump(LETTERS[i]); }
        };
        idx.addEventListener('pointerdown', ev => {
          ev.preventDefault(); ev.stopPropagation(); idx._last = -1; pick(ev); idx.classList.add('on');
          const mv = e2 => pick(e2), up = () => { idx.classList.remove('on'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        });
        api.on('contacts', () => { if (pg.el.isConnected) paint(); });
        api.on('settings', ch => { if ('userName' in ch) paint(); });
        o.onRender && o.onRender(pg);
      }
    };
  };

  /* ---------- 详情页 ---------- */
  CUI.detailSpec = function (api, c0, o) {
    o = o || {};
    const repo = NS.contactsOf(api.sys);
    const acts = o.actions || CUI.actions(api);
    let c = c0, page = null, unknown = !!c0.unknown;
    function paint() {
      const el = page.content;
      const col = NS.contactColor(unknown ? null : c);
      const phone = (c.phones || [])[0];
      const tiles = [['message', 'message-fill', '信息', !!phone], ['call', 'phone-fill', '呼叫', !!phone], ['video', 'video-fill', '视频', !!phone], ['mail', 'envelope-fill', '邮件', !!c.email]];
      el.innerHTML = '<div class="ct-hero' + (c.photo && !unknown ? ' has-photo' : '') + '" style="--ios-ct-c0:' + col[0] + ';--ios-ct-c1:' + col[1] + '"><div class="ct-hero-bg"></div>' +
        '<div class="ct-hero-av">' + NS.contactAvatar(unknown ? null : c, 96) + '</div>' +
        '<div class="ct-hero-name">' + (unknown ? U.esc(NS.fmtPhone(phone.n)) : U.esc(c.name)) + '</div>' +
        (c.company ? '<div class="ct-hero-sub">' + U.esc(c.company) + '</div>' : unknown && c.loc ? '<div class="ct-hero-sub">' + U.esc(c.loc) + '</div>' : '') +
        '<div class="ct-acts">' + tiles.map(t => '<button class="ct-act' + (t[3] ? '' : ' off') + '" data-act="' + t[0] + '">' + NS.sf(t[1], { size: 21 }) + '<span>' + t[2] + '</span></button>').join('') + '</div></div>';
      const body = U.h('<div class="ct-detail-body"></div>');
      el.appendChild(body);
      const groups = [];
      if (o.calls && o.calls.length) {
        const d0 = new Date(o.calls[0].t);
        const today = new Date().toDateString() === d0.toDateString();
        groups.push({ cls: 'ct-calls', rows: [{ titleHTML: '<b class="ct-calls-day">' + (today ? '今天' : NS.relTime(o.calls[0].t)) + '</b>' }].concat(o.calls.slice(0, 5).map(x => ({
          titleHTML: '<span class="ct-call-t">' + NS.fmtTime(new Date(x.t)) + '</span><span class="ct-call-k' + (x.dir === 'missed' ? ' missed' : '') + '">' +
            ({ out: '呼出', in: '呼入', missed: '未接' }[x.dir]) + (x.kind === 'video' ? ' FaceTime 视频' : '电话') + (x.count > 1 ? '（' + x.count + '）' : '') + '</span><span class="ct-call-d">' + NS.fmtCallDur(x.dur) + '</span>'
        }))) });
      }
      if ((c.phones || []).length) groups.push({ cls: 'ct-fields', rows: c.phones.map(p => ({ cls: 'ct-field', titleHTML: '<span class="ct-f-l">' + U.esc(p.l || '电话') + '</span><span class="ct-f-v tint">' + U.esc(NS.fmtPhone(p.n)) + '</span>', onTap: () => acts.call(c, p) })) });
      if (c.email) groups.push({ cls: 'ct-fields', rows: [{ cls: 'ct-field', titleHTML: '<span class="ct-f-l">电子邮件</span><span class="ct-f-v tint">' + U.esc(c.email) + '</span>', onTap: () => acts.mail(c) }] });
      if (c.birthday) groups.push({ cls: 'ct-fields', rows: [{ cls: 'ct-field', titleHTML: '<span class="ct-f-l">生日</span><span class="ct-f-v">' + U.esc(c.birthday) + '</span>' }] });
      if (!unknown) groups.push({ cls: 'ct-fields', rows: [{ cls: 'ct-field ct-note', titleHTML: '<span class="ct-f-l">备注</span><span class="ct-f-v">' + U.esc(c.note || '') + '</span>' }] });
      if (unknown) {
        groups.push({ rows: [
          { title: '创建新联系人', tint: true, onTap: () => CUI.editSheet(api, { name: '', phones: [{ l: '手机', n: phone.n }] }, nc => { if (nc) { c = nc; unknown = false; page.setRight([]); paint(); } }) },
          { title: '添加到现有联系人', tint: true, onTap: () => CUI.pick(api, '添加到现有联系人', t => { t.phones = (t.phones || []).concat([{ l: '手机', n: phone.n }]); repo.save(t); c = repo.get(t.id) || t; unknown = false; page.setRight([]); paint(); api.toast('已添加到“' + t.name + '”'); }) }
        ] });
      } else if (!c.me) {
        groups.push({ rows: [
          { title: '发送信息', tint: true, onTap: () => acts.message(c) },
          { title: '共享联系人', tint: true, onTap: () => api.sheet({ items: [{ text: '信息', onTap: () => acts.message(c) }, { text: '拷贝联系人信息', onTap: () => NS.copyText(c.name + ' ' + ((c.phones && c.phones[0] && c.phones[0].n) || ''), '已拷贝联系人信息', api.sys) }] }) },
          { title: c.fav ? '从个人收藏中移除' : '添加到个人收藏', tint: true, onTap: () => { repo.setFav(c.id, !c.fav); c = repo.get(c.id) || c; paint(); api.toast(c.fav ? '已添加到个人收藏' : '已从个人收藏中移除'); } }
        ] });
      }
      if (!c.me) {
        // 屏蔽：号码存在系统存储 blocked 里（来电/信息据此拦截），再点一次取消屏蔽
        const nums = (c.phones || []).map(x => NS.digits(x.n)).filter(Boolean);
        const bl = api.sys.store.get('blocked', []);
        const isBl = nums.length && nums.every(n => bl.indexOf(n) >= 0);
        groups.push({ rows: [isBl
          ? { title: '取消屏蔽此来电号码', tint: true, onTap: () => { api.sys.store.set('blocked', api.sys.store.get('blocked', []).filter(n => nums.indexOf(n) < 0)); paint(); api.toast('已取消屏蔽'); } }
          : { title: '屏蔽此来电号码', danger: true, onTap: () => api.sheet({ message: '你将不会收到来自此列表中联系人的电话、信息或 FaceTime 通话。', items: [{ text: '屏蔽联系人', style: 'destructive', onTap: () => { const b = api.sys.store.get('blocked', []); api.sys.store.set('blocked', b.concat(nums.filter(n => b.indexOf(n) < 0))); paint(); api.toast('已屏蔽'); } }] }) }] });
      }
      api.ui.list(body, groups);
    }
    return {
      title: '', large: false, bg: 'grouped', cls: 'ct-detail-page', backTitle: o.backTitle,
      right: unknown ? [] : [{ text: '编辑', onTap: () => CUI.editSheet(api, c, nc => { if (!nc) { page.nav.pop(); return; } c = nc; paint(); }) }],
      render(el, pg) {
        page = pg; paint();
        U.on(el, 'click', '.ct-act', (e, b) => {
          if (b.classList.contains('off')) return;
          const a = b.getAttribute('data-act');
          if (a === 'call' && (c.phones || []).length > 1) {
            api.sheet({ menu: true, anchor: b, items: c.phones.map(p => ({ text: p.l, sub: NS.fmtPhone(p.n), onTap: () => acts.call(c, p) })) });
            return;
          }
          acts[a](c, (c.phones || [])[0]);
        });
        api.on('contacts', () => { if (pg.el.isConnected && !unknown) { const n = repo.get(c.id); if (n) { c = n; paint(); } } });
      },
      onScroll(y, pg) { const t = y > 150 ? (unknown ? NS.fmtPhone(c.phones[0].n) : c.name) : ''; if (pg.spec.title !== t) pg.setTitle(t); }
    };
  };

  /* ---------- 新建 / 编辑联系人（卡片式模态） ---------- */
  CUI.editSheet = function (api, c, onDone) {
    const repo = NS.contactsOf(api.sys);
    const isNew = !c || !c.id;
    const d = JSON.parse(JSON.stringify(c || { name: '', phones: [] }));
    const cjk = /[一-龥]/.test(d.name || '');
    let last = d.last || '', first = d.first || '';
    if (!d.first && !d.last) { if (cjk && d.name.length <= 3 && !d.mono) { last = d.name.slice(0, 1); first = d.name.slice(1); } else first = d.name || ''; }
    const phones = (d.phones || []).map(p => Object.assign({}, p));
    if (!phones.length) phones.push({ l: '手机', n: '' });
    let sh = null;
    function save() {
      const v = k => { const i = U.q('[data-k="' + k + '"]', sh.content); return i ? i.value.trim() : ''; };
      const ln = v('last'), fn = v('first'), co = v('company');
      const latin = !/[一-龥]/.test(ln + fn);
      const name = latin ? [fn, ln].filter(Boolean).join(' ') : ln + fn;
      const ps = phones.filter(p => String(p.n || '').trim()).map(p => ({ l: p.l, n: NS.digits(p.n) }));
      if (!name && !ps.length && !co) return null;
      const out = Object.assign({}, isNew ? {} : d, { name: name || co || NS.fmtPhone(ps[0].n), email: v('email'), note: v('note'), phones: ps });
      if (co) out.company = co; else delete out.company;
      if (latin && name) { out.first = fn; out.last = ln; out.py = (ln || fn).toLowerCase(); }
      else { delete out.first; delete out.last; if (isNew || name !== c.name) out.py = ''; }
      return repo.save(out);
    }
    sh = api.ui.sheet({
      cls: 'grouped ct-edit', title: isNew ? '新建联系人' : '',
      left: [{ text: '取消' }],
      right: [{ text: '完成', bold: true, onTap: (e, b, s) => { const r = save(); s.close(); if (r) onDone && onDone(r); } }],
      render(el) {
        el.innerHTML = '<div class="ct-ed-top">' + NS.contactAvatar(isNew ? null : c, 120) + '<button class="ios-btn ct-ed-photo">' + (isNew ? '添加照片' : '编辑') + '</button></div>' +
          '<div class="ios-group"><div class="grp-body">' +
          '<label class="ct-ed-in"><input data-k="last" placeholder="姓氏" value="' + U.esc(last) + '"></label>' +
          '<label class="ct-ed-in"><input data-k="first" placeholder="名字" value="' + U.esc(first) + '"></label>' +
          '<label class="ct-ed-in"><input data-k="company" placeholder="公司" value="' + U.esc(d.company || '') + '"></label></div></div>' +
          '<div class="ios-group"><div class="grp-body ct-ed-phones"></div></div>' +
          '<div class="ios-group"><div class="grp-body"><label class="ct-ed-in ct-ed-lab"><span>电子邮件</span><input data-k="email" type="email" placeholder="添加电子邮件" value="' + U.esc(d.email || '') + '"></label></div></div>' +
          '<div class="ios-group"><div class="grp-body"><label class="ct-ed-in ct-ed-note"><span>备注</span><textarea data-k="note" rows="3">' + U.esc(d.note || '') + '</textarea></label></div></div>' +
          (isNew ? '' : '<div class="ios-group"><div class="grp-body"><button class="ct-ed-del">删除联系人</button></div></div>');
        const ph = U.q('.ct-ed-phones', el);
        const paintPhones = () => {
          ph.innerHTML = phones.map((p, i) => '<div class="ct-ed-in ct-ed-ph"><button class="ct-ed-minus" data-i="' + i + '">' + NS.sf('minus-circle-fill', { size: 22, color: '#ff3b30' }) + '</button>' +
            '<button class="ct-ed-pl" data-i="' + i + '">' + U.esc(p.l) + NS.sf('chevron-right', { size: 11, weight: 3 }) + '</button><input type="tel" data-i="' + i + '" placeholder="电话" value="' + U.esc(p.n ? NS.fmtPhone(p.n) : '') + '"></div>').join('') +
            '<button class="ct-ed-in ct-ed-add">' + NS.sf('plus-circle-fill', { size: 22, color: '#34c759' }) + '<span>添加电话</span></button>';
        };
        paintPhones();
        U.on(ph, 'input', 'input', (e, inp) => { phones[+inp.getAttribute('data-i')].n = inp.value; });
        U.on(ph, 'click', '.ct-ed-minus', (e, b) => { phones.splice(+b.getAttribute('data-i'), 1); paintPhones(); });
        U.on(ph, 'click', '.ct-ed-add', () => { phones.push({ l: phones.length ? '工作' : '手机', n: '' }); paintPhones(); const ins = U.qa('input', ph); ins[ins.length - 1].focus(); });
        U.on(ph, 'click', '.ct-ed-pl', (e, b) => {
          const i = +b.getAttribute('data-i');
          api.sheet({ menu: true, anchor: b, items: ['手机', '住宅', '工作', '学校', 'iPhone', '主要', '其他'].map(t => ({ text: t, checked: phones[i].l === t, onTap: () => { phones[i].l = t; paintPhones(); } })) });
        });
        U.q('.ct-ed-photo', el).style.display = 'none';
        const del = U.q('.ct-ed-del', el);
        if (del) del.addEventListener('click', () => api.sheet({ items: [{ text: '删除联系人', style: 'destructive', onTap: () => { repo.remove(c.id); sh.close(); onDone && onDone(null); } }] }));
      }
    });
    return sh;
  };
})();

/* ===================== (3) 电话 App ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* ---------- 列表行左右滑出操作（信息 App 也用）----------
     NS.swipeRow(api, wrapEl, { right:[{ text, icon, color, onTap }], left:[...], full:true })
     wrapEl 里需要有 .sw-front（前景）；按钮层由这里生成 */
  NS.swipeRow = function (api, wrap, o) {
    const front = U.q('.sw-front', wrap);
    const mk = (list, side) => {
      if (!list || !list.length) return null;
      const el = U.h('<div class="sw-acts sw-' + side + '">' + list.map((a, i) => '<button class="sw-btn" data-i="' + i + '" style="background:' + a.color + '">' +
        (a.icon ? NS.sf(a.icon, { size: 22, color: '#fff' }) : '') + (a.text ? '<span>' + U.esc(a.text) + '</span>' : '') + '</button>').join('') + '</div>');
      wrap.insertBefore(el, front);
      U.on(el, 'click', '.sw-btn', (e, b) => { e.stopPropagation(); close(); list[+b.getAttribute('data-i')].onTap(); });
      return el;
    };
    const R = mk(o.right, 'r'), L = mk(o.left, 'l');
    const BW = o.btnWidth || 74;
    let x = 0, anim = null;
    const host = wrap.parentNode;
    function set(v) {
      x = v;
      front.style.transform = v ? 'translate3d(' + v + 'px,0,0)' : '';
      [[R, o.right, -1], [L, o.left, 1]].forEach(([el, list, sg]) => {
        if (!el) return;
        const w = Math.max(0, v * sg);
        el.style.width = w + 'px';
        el.style.visibility = w > 0 ? 'visible' : 'hidden';
        const btns = el.children, n = btns.length;
        for (let i = 0; i < n; i++) {
          // 外侧按钮在全滑时撑满
          const full = o.full && w > wrap.offsetWidth * 0.6;
          btns[i].style.width = (full ? (i === 0 ? w : 0) : w / n) + 'px';
          btns[i].style.transform = '';
        }
      });
      wrap.classList.toggle('sw-open', !!v);
    }
    function go(to, v0) { if (anim) anim.stop(); anim = NS.spring({ from: x, to, velocity: v0 || 0, response: 0.36, damping: 1, onUpdate: set }); }
    function close() { if (x) go(0); if (host && host._swOpen === api_) host._swOpen = null; }
    const api_ = { close, wrap };
    api.pan(wrap, {
      axis: 'x', threshold: 8,
      filter: (e, p) => p.sx > 30 && !wrap.closest('.editing'),
      start(p) {
        if (host && host._swOpen && host._swOpen !== api_) host._swOpen.close();
        if (anim) anim.stop();
        this.x0 = x;
        if ((p.dx < 0 && !R && x >= 0) || (p.dx > 0 && !L && x <= 0)) return false;
      },
      move(p) {
        let v = this.x0 + p.dx;
        if (!R) v = Math.max(0, v);
        if (!L) v = Math.min(0, v);
        const W = wrap.offsetWidth;
        const maxR = (o.right || []).length * BW, maxL = (o.left || []).length * BW;
        if (!o.full) v = NS.rubberBand(v, -maxR, maxL, 120);
        set(U.clamp(v, -W, W));
      },
      end(p) {
        const W = wrap.offsetWidth;
        const maxR = (o.right || []).length * BW, maxL = (o.left || []).length * BW;
        if (o.full && R && x < -W * 0.6) { go(-W); setTimeout(() => o.right[0].onTap(), 180); return; }
        if (o.full && L && x > W * 0.6) { go(0); setTimeout(() => o.left[0].onTap(), 120); return; }
        if (x < 0) { if (x < -maxR / 2 || p.vx < -400) { go(-maxR, p.vx); if (host) host._swOpen = api_; } else go(0, p.vx); }
        else if (x > 0) { if (x > maxL / 2 || p.vx > 400) { go(maxL, p.vx); if (host) host._swOpen = api_; } else go(0, p.vx); }
      }
    });
    front.addEventListener('click', e => { if (x) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
    return api_;
  };

  const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
  NS.PHONE_KEYS = KEYS;
  NS.keyFace = function (k) {
    if (k[0] === '*') return '<b class="kp-star">*</b>';
    if (k[0] === '#') return '<b class="kp-hash">#</b>';
    return '<b>' + k[0] + '</b>' + (k[1] ? '<small>' + k[1] + '</small>' : '<small class="kp-blank">&nbsp;</small>');
  };

  NS.defineApp({
    id: 'phone', name: '电话', icon: 'phone', category: 'social', statusBar: 'auto',
    shortcuts: [{ title: '新建联系人', icon: 'person-badge-plus', action: 'new-contact' }, { title: '最近通话', icon: 'clock-fill', action: 'recents' }, { title: '拨号键盘', icon: 'keypad', action: 'keypad' }],
    render(view, api) {
      const sys = api.sys, ui = api.ui, repo = NS.contactsOf(sys), log = NS.callLogOf(sys);
      const root = U.h('<div class="ph-app"></div>');
      view.appendChild(root);
      const call = NS.PhoneCall(api, root);
      const acts = NS.ContactsUI.actions(api, { call: (c, p) => call.start(c, p ? p.n : null) });
      let tabs = null;
      const nameOf = e => { const c = e.cid ? repo.get(e.cid) : repo.byNumber(e.num); return c ? c.name : NS.fmtPhone(e.num); };

      /* ===== 个人收藏 ===== */
      function favorites(el) {
        let editing = false, page = null;
        const paint = () => {
          const favs = repo.favs();
          page.content.innerHTML = favs.length ? '<div class="ph-list' + (editing ? ' editing' : '') + '">' + favs.map(c => '<div class="ph-fav ios-pressable" data-id="' + U.esc(c.id) + '">' +
            '<button class="ph-minus">' + NS.sf('minus-circle-fill', { size: 22, color: '#ff3b30' }) + '</button>' + NS.contactAvatar(c, 40) +
            '<div class="ph-fav-main"><div class="ph-fav-t"><b>' + U.esc(c.name) + '</b><span>' + NS.sf('phone-fill', { size: 12 }) + U.esc((c.phones[0] || {}).l || '手机') + '</span></div>' +
            '<button class="ph-info ios-btn">' + NS.sf('info-circle', { size: 22, weight: 1.6 }) + '</button></div></div>').join('') + '</div>'
            : '<div class="ph-empty"><b>无个人收藏</b><span>将经常联系的人添加到"个人收藏"，即可快速拨打电话。</span></div>';
        };
        const nav = ui.nav(el, {
          title: '个人收藏', large: true, cls: 'ph-favs',
          left: [{ icon: 'plus', size: 22, weight: 2.2, onTap: () => pickContact('添加到个人收藏', c => { repo.setFav(c.id, true); }) }],
          right: [{ text: '编辑', onTap: () => { editing = !editing; page.setRight([{ text: editing ? '完成' : '编辑', bold: editing, onTap: page.spec.right[0].onTap }]); paint(); } }],
          render(c, pg) {
            page = pg; paint();
            U.on(c, 'click', '.ph-fav', (e, r) => {
              const ct = repo.get(r.getAttribute('data-id'));
              if (!ct) return;
              if (e.target.closest('.ph-minus')) { repo.setFav(ct.id, false); return; }
              if (e.target.closest('.ph-info')) { pg.nav.push(NS.ContactsUI.detailSpec(api, ct, { actions: acts, backTitle: '个人收藏' })); return; }
              if (!editing) call.start(ct);
            });
            api.on('contacts', () => paint());
          }
        });
        return nav;
      }
      /* 选择联系人的模态页（添加个人收藏用） */
      function pickContact(title, cb) {
        const sh = ui.sheet({
          title, right: [{ text: '取消' }], cls: 'ph-pick',
          render(el, s) {
            const sb = ui.searchBar({ placeholder: '搜索', onInput: q => paint(q) });
            const box = U.h('<div class="ph-pick-list"></div>');
            el.appendChild(U.h('<div class="ph-pick-search"></div>')).appendChild(sb.el);
            el.appendChild(box);
            const paint = q => {
              box.innerHTML = NS.sortContacts(repo.search(q)).map(c => '<div class="ct-row ios-pressable" data-id="' + U.esc(c.id) + '"><span>' + NS.ContactsUI.nameHTML(c) + '</span></div>').join('');
            };
            paint('');
            U.on(box, 'click', '.ct-row', (e, r) => { const c = repo.get(r.getAttribute('data-id')); s.close(); if (c) cb(c); });
          }
        });
        return sh;
      }

      /* ===== 最近通话 ===== */
      let rcSeen = api.store.get('missedSeen', null);
      if (rcSeen == null) { rcSeen = Date.now() - 3 * 3600e3; api.store.set('missedSeen', rcSeen); }
      function missedBadge() {
        const n = log.list().filter(e => e.dir === 'missed' && e.t > rcSeen).reduce((s, e) => s + (e.count || 1), 0);
        tabs && tabs.badge('recents', n || 0);
        if (api.sys.home && api.sys.home.setBadge) api.sys.home.setBadge('phone', n || 0);
      }
      function recents(el) {
        let filter = 0, editing = false, page = null;
        const seg = ui.segmented(['全部', '未接来电'], 0, i => { filter = i; paint(); }, { cls: 'ph-rc-seg' });
        const paint = () => {
          const list = log.list().filter(e => !filter || e.dir === 'missed');
          const box = page.content;
          box.innerHTML = '';
          if (!list.length) { box.innerHTML = '<div class="ph-empty"><b>' + (filter ? '无未接来电' : '无最近通话') + '</b></div>'; return; }
          const wrap = U.h('<div class="ph-list ph-rc' + (editing ? ' editing' : '') + '"></div>');
          list.forEach(e => {
            const c = e.cid ? repo.get(e.cid) : repo.byNumber(e.num);
            const sub = e.kind === 'video' ? NS.sf('video-fill', { size: 13 }) + 'FaceTime 视频' : c ? (((c.phones || []).find(p => NS.digits(p.n) === NS.digits(e.num)) || {}).l || '手机') : (NS.phoneLocation(e.num) || '未知');
            const row = U.h('<div class="sw-wrap"><div class="sw-front ph-rc-row ios-pressable" data-id="' + e.id + '">' +
              '<button class="ph-minus">' + NS.sf('minus-circle-fill', { size: 22, color: '#ff3b30' }) + '</button>' +
              '<span class="ph-rc-ic">' + (e.dir === 'out' ? NS.sf('phone-arrow-up-right', { size: 15 }) : '') + '</span>' +
              '<div class="ph-rc-main"><div class="ph-rc-t"><b class="' + (e.dir === 'missed' ? 'missed' : '') + '">' + U.esc(nameOf(e)) + (e.count > 1 ? ' (' + e.count + ')' : '') + '</b>' +
              '<span>' + sub + '</span></div><span class="ph-rc-time">' + NS.relTime(e.t) + '</span>' +
              '<button class="ph-info ios-btn">' + NS.sf('info-circle', { size: 22, weight: 1.6 }) + '</button></div></div></div>');
            wrap.appendChild(row);
            NS.swipeRow(api, row, { right: [{ text: '删除', color: '#ff3b30', onTap: () => log.remove(e.id) }], full: true });
          });
          box.appendChild(wrap);
        };
        const nav = ui.nav(el, {
          title: '最近通话', large: true, cls: 'ph-recents', titleView: seg.el,
          right: [{ text: '编辑', onTap: () => toggleEdit() }],
          render(c, pg) {
            page = pg; paint();
            U.on(c, 'click', '.ph-rc-row', (ev, r) => {
              const e = log.list().find(x => x.id === r.getAttribute('data-id'));
              if (!e) return;
              const ct = e.cid ? repo.get(e.cid) : repo.byNumber(e.num);
              if (ev.target.closest('.ph-minus')) { log.remove(e.id); return; }
              if (ev.target.closest('.ph-info')) {
                const spec = NS.ContactsUI.detailSpec(api, ct || { unknown: true, name: NS.fmtPhone(e.num), phones: [{ l: '电话', n: e.num }], loc: NS.phoneLocation(e.num) },
                  { actions: acts, backTitle: '最近通话', calls: log.forContact(ct && ct.id, e.num).filter(x => new Date(x.t).toDateString() === new Date(e.t).toDateString()) });
                pg.nav.push(spec); return;
              }
              if (editing) return;
              if (e.kind === 'video') api.open('facetime', { call: ct ? ct.id : null, num: e.num });
              else call.start(ct, e.num);
            });
            api.on('calllog', () => { paint(); missedBadge(); });
            api.on('contacts', () => paint());
          }
        });
        function toggleEdit() {
          editing = !editing;
          page.setRight([{ text: editing ? '完成' : '编辑', bold: editing, onTap: toggleEdit }]);
          page.setLeft(editing ? [{ text: '清除', onTap: () => api.sheet({ items: [{ text: '清除所有最近通话', style: 'destructive', onTap: () => { log.clear(); toggleEdit(); } }] }) }] : []);
          paint();
        }
        return nav;
      }

      /* ===== 拨号键盘 ===== */
      let kp = null;
      function keypad(el) {
        let num = '';
        const box = U.h('<div class="kp"><div class="kp-top"><div class="kp-num"></div><div class="kp-sub"></div></div>' +
          '<div class="kp-grid">' + KEYS.map(k => '<button class="kp-key" data-k="' + k[0] + '">' + NS.keyFace(k) + '</button>').join('') + '</div>' +
          '<div class="kp-bottom"><span></span><button class="kp-call">' + NS.sf('phone-fill', { size: 36, color: '#fff' }) + '</button><button class="kp-del">' + NS.sf('delete-left-fill', { size: 27 }) + '</button></div></div>');
        el.appendChild(box);
        const numEl = U.q('.kp-num', box), sub = U.q('.kp-sub', box);
        function layout() {
          const m = api.screen;
          const avail = m.h - m.sat - (49 + m.sab);
          const top = m.h < 760 ? 104 : 150;
          const k = Math.floor(U.clamp((avail - top - 30) / 5.75, 56, 78));
          box.style.setProperty('--ios-kp-k', k + 'px');
          box.style.setProperty('--ios-kp-gap', Math.round(k * 0.19) + 'px');
          box.style.setProperty('--ios-kp-col', Math.round(Math.min(28, (m.w - 3 * k) / 7)) + 'px');
        }
        function paint() {
          const f = NS.fmtPhone(num);
          numEl.textContent = f;
          numEl.style.fontSize = (f.length > 15 ? 28 : f.length > 12 ? 34 : 40) + 'px';
          box.classList.toggle('has-num', !!num);
          const m = repo.t9(NS.digits(num))[0];
          const exact = repo.byNumber(num);
          if (!num) sub.innerHTML = '';
          else if (exact) sub.innerHTML = '<button class="kp-match">' + U.esc(exact.name) + '</button>';
          else if (m) sub.innerHTML = '<button class="kp-match kp-sugg" data-id="' + U.esc(m.c.id) + '">' + NS.contactAvatar(m.c, 30) + '<span><b>' + U.esc(m.c.name) + '</b><i>' + U.esc(NS.fmtPhone(m.p.n)) + '</i></span></button>';
          else sub.innerHTML = '<button class="kp-add ios-btn">添加号码</button>';
        }
        function press(k) {
          if (num.length >= 24) return;
          num += k; paint(); NS.haptic(5);
        }
        function del() { num = num.slice(0, -1); paint(); }
        U.qa('.kp-key', box).forEach(b => {
          const k = b.getAttribute('data-k');
          let lp = null, fired = false;
          b.addEventListener('pointerdown', () => { fired = false; b.classList.add('down'); if (k === '0') lp = setTimeout(() => { fired = true; press('+'); }, 550); });
          const up = () => { b.classList.remove('down'); clearTimeout(lp); };
          b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
          b.addEventListener('click', () => { if (!fired) press(k); });
        });
        const delBtn = U.q('.kp-del', box);
        let delT = null, delI = null;
        delBtn.addEventListener('pointerdown', () => { delT = setTimeout(() => { delI = setInterval(() => { del(); if (!num) clearInterval(delI); }, 90); }, 450); });
        const stopDel = () => { clearTimeout(delT); clearInterval(delI); };
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => delBtn.addEventListener(t, stopDel));
        delBtn.addEventListener('click', del);
        U.q('.kp-call', box).addEventListener('click', () => {
          if (!num) { const last = log.list().find(e => e.dir === 'out' && e.kind === 'audio'); if (last) { num = NS.digits(last.num); paint(); } return; }
          const n = num; call.start(repo.byNumber(n), n);
          api.timeout(() => { num = ''; paint(); }, 600);
        });
        U.on(sub, 'click', '.kp-add', () => api.sheet({ items: [{ text: '创建新联系人', onTap: () => NS.ContactsUI.editSheet(api, { name: '', phones: [{ l: '手机', n: num }] }, () => paint()) }, { text: '添加到现有联系人', onTap: () => { const n = num; pickContact('添加到现有联系人', c => { c.phones = (c.phones || []).concat([{ l: '手机', n }]); repo.save(c); api.toast('已添加到“' + c.name + '”'); paint(); }); } }] }));
        U.on(sub, 'click', '.kp-sugg', (e, b) => { const c = repo.get(b.getAttribute('data-id')); if (c) { num = NS.digits(c.phones[0].n); paint(); } });
        layout(); paint();
        api.on('resize', layout);
        kp = { press, del, get num() { return num; }, set(n) { num = n; paint(); } };
        return null;
      }
      api.listen(document, 'keydown', e => {
        if (!kp || !api.isActive() || tabs.selected !== 'keypad' || call.visible) return;
        if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
        if (/^[0-9*#+]$/.test(e.key)) { kp.press(e.key); e.preventDefault(); }
        else if (e.key === 'Backspace') { kp.del(); e.preventDefault(); }
        else if (e.key === 'Enter' && kp.num) { U.q('.ph-app .kp-call', view).click(); }
      });

      /* ===== 语音留言 ===== */
      function voicemail(el) {
        return ui.nav(el, {
          title: '语音留言', large: true, cls: 'ph-vm',
          left: [{ text: '问候语', onTap: () => api.sheet({ title: '问候语', items: [{ text: '默认' }, { text: '自定' }] }) }],
          render(c) {
            c.innerHTML = '<div class="ph-vm-empty">' + NS.sf('voicemail', { size: 64, weight: 1.5 }) + '<b>无语音留言</b><span>你收到的语音留言会显示在这里。</span></div>';
          }
        });
      }

      tabs = ui.tabs(root, [
        { id: 'favorites', title: '个人收藏', icon: 'star-fill', render: el => favorites(el) },
        { id: 'recents', title: '最近通话', icon: 'clock-fill', render: el => recents(el) },
        { id: 'contacts', title: '通讯录', icon: 'person-crop-circle-fill', render: el => ui.nav(el, NS.ContactsUI.listSpec(api, { title: '通讯录', tabbed: true, actions: acts })) },
        { id: 'keypad', title: '拨号键盘', icon: 'keypad', iconSize: 25, render: el => keypad(el) },
        { id: 'voicemail', title: '语音留言', icon: 'voicemail', render: el => voicemail(el) }
      ], {
        selected: 'keypad', persist: true,
        onChange: id => { if (id === 'recents') { rcSeen = Date.now(); api.store.set('missedSeen', rcSeen); } missedBadge(); }
      });
      missedBadge();

      return {
        onShow(params) {
          params = params || {};
          if (params.tab) tabs.select(params.tab);
          if (params.call || params.num) {
            const c = params.call ? repo.get(params.call) : repo.byNumber(params.num);
            call.start(c, params.num || null);
          } else if (sys.call.state()) call.show();
        },
        onAction(a) {
          if (a === 'recents' || a === 'keypad') tabs.select(a);
          if (a === 'new-contact') { tabs.select('contacts'); NS.ContactsUI.editSheet(api, null, () => {}); }
        },
        onTerminate() { call.destroy(); }
      };
    }
  });
})();

/* ===================== (4) 通话界面 NS.PhoneCall(api, host) ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const mmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return U.pad(Math.floor(t / 60)) + ':' + U.pad(t % 60); };
  NS.mmss = mmss;

  NS.PhoneCall = function (api, host) {
    const sys = api.sys, repo = NS.contactsOf(sys), log = NS.callLogOf(sys);
    let el = null, iv = null, st = {};
    const ctl = { get visible() { return !!el; }, start, show, end, destroy };

    function label() {
      const c = st.c;
      if (!c) return NS.phoneLocation(st.num) || '';
      const p = (c.phones || []).find(x => NS.digits(x.n) === NS.digits(st.num));
      return p ? p.l : '';
    }
    function start(c, num) {
      num = num || (c && c.phones && c.phones[0] ? c.phones[0].n : '');
      if (!num) return;
      const cur = sys.call.state();
      if (cur) { show(); if (NS.digits(cur.number) !== NS.digits(num)) api.toast('请先结束当前通话'); return; }
      st = { c: c || repo.byNumber(num), num };
      sys.call.start(st.c ? st.c.name : NS.fmtPhone(num), num);
      show(true);
    }
    function build() {
      const c = st.c;
      const col = NS.contactColor(c);
      el = U.h('<div class="pc"><div class="pc-bg" style="--ios-c0:' + col[0] + ';--ios-c1:' + col[1] + '">' + (c && c.photo ? '<i class="pc-photo" style="background-image:url(\'' + NS.portraitURL(c.photo) + '\')"></i>' : '') + '<i class="pc-blob a"></i><i class="pc-blob b"></i><i class="pc-shade"></i></div>' +
        '<button class="pc-rec" title="通话录音">' + NS.sf('waveform', { size: 18, color: '#fff', weight: 2.2 }) + '</button>' +
        '<div class="pc-head"><div class="pc-status"></div><div class="pc-name">' + U.esc(c ? c.name : NS.fmtPhone(st.num)) + '</div><div class="pc-dtmf"></div></div>' +
        '<div class="pc-pad">' + NS.PHONE_KEYS.map(k => '<button class="pc-k" data-k="' + k[0] + '">' + NS.keyFace(k) + '</button>').join('') + '</div>' +
        '<div class="pc-grid">' +
        btn('speaker', 'speaker-wave-3-fill', '扬声器') + btn('facetime', 'video-fill', 'FaceTime') + btn('mute', 'mic-slash-fill', '静音') +
        btn('more', 'ellipsis', '更多') + '<button class="pc-b pc-end" data-a="end"><i>' + NS.sf('phone-down-fill', { size: 38, color: '#fff' }) + '</i><span>结束</span></button>' + btn('keypad', 'keypad', '拨号键盘') +
        '</div><button class="pc-hide ios-btn">隐藏</button></div>');
      host.appendChild(el);
      U.on(el, 'click', '.pc-b', (e, b) => act(b.getAttribute('data-a'), b));
      U.on(el, 'click', '.pc-k', (e, b) => { st.dtmf = (st.dtmf || '') + b.getAttribute('data-k'); paint(); NS.haptic(5); });
      U.q('.pc-hide', el).addEventListener('click', () => { st.keypad = false; paint(); });
      U.q('.pc-rec', el).addEventListener('click', () => {
        st.rec = !st.rec; st.recT0 = Date.now();
        if (st.rec) api.toast('通话录音已开始，对方会听到提示');
        else { // 录音结束：在"备忘录"里真的存一条通话录音记录
          const who = st.c ? st.c.name : (st.num || '未知号码'), d = new Date();
          try { const fs = api.fs; const dirp = '/var/mobile/Library/Notes'; fs.write(dirp + '/' + fs.uniqueName(dirp, '通话录音 ' + who, '.txt'), '通话录音 · ' + who + '\n' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + NS.fmtTime(d) + '\n时长 ' + NS.fmtDur(Date.now() - (st.recT0 || Date.now())), { parents: true }); api.toast('录音已存储到"备忘录"'); } catch (e) { api.toast('录音存储失败'); }
        }
        paint();
      });
    }
    function btn(a, icon, t) { return '<button class="pc-b" data-a="' + a + '"><i>' + NS.sf(icon, { size: a === 'more' ? 30 : 30 }) + '</i><span>' + t + '</span></button>'; }
    function act(a, b) {
      if (a === 'end') return end();
      if (a === 'speaker') st.speaker = !st.speaker;
      else if (a === 'mute') st.mute = !st.mute;
      else if (a === 'keypad') st.keypad = true;
      else if (a === 'facetime') {
        if (!st.c) { api.toast('此号码无法使用 FaceTime 通话'); return; }
        const id = st.c.id; end(true); api.timeout(() => api.open('facetime', { call: id }), 350); return;
      } else if (a === 'more') {
        api.sheet({ menu: true, anchor: b, items: [
          { text: '发送信息', icon: 'message', onTap: () => st.c && api.open('messages', { contact: st.c.id }) },
          { text: '保持通话', icon: 'pause-fill', onTap: () => { st.hold = !st.hold; paint(); } }
        ] });
        return;
      }
      paint();
    }
    function paint() {
      if (!el) return;
      const s = sys.call.state();
      const now = Date.now();
      let txt;
      if (st.ending) txt = '通话结束';
      else if (!s) txt = '';
      else if (now < s.t0) txt = '正在呼叫' + (label() ? ' ' + label() : '') + '…';
      else txt = (st.hold ? '保持 · ' : '') + mmss(now - s.t0);
      U.q('.pc-status', el).textContent = txt;
      U.q('.pc-dtmf', el).textContent = st.dtmf || '';
      el.classList.toggle('kpd', !!st.keypad);
      el.classList.toggle('has-dtmf', !!st.keypad && !!st.dtmf);
      el.classList.toggle('ending', !!st.ending);
      el.classList.toggle('rec', !!st.rec);
      U.q('[data-a=speaker]', el).classList.toggle('on', !!st.speaker);
      U.q('[data-a=mute]', el).classList.toggle('on', !!st.mute);
    }
    function show(anim) {
      const s = sys.call.state();
      if (!s) return;
      if (!st.num || NS.digits(st.num) !== NS.digits(s.number)) st = { c: repo.byNumber(s.number), num: s.number };
      if (!el) { build(); anim = true; }
      api.setStatusBar('light');
      if (anim) { el.classList.add('pc-in'); requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.remove('pc-in'))); }
      paint();
      if (!iv) iv = api.interval(paint, 500);
    }
    function end(silent) {
      if (st.ending || !el) { if (!el && sys.call.state()) sys.call.end(); return; }
      const s = sys.call.state();
      st.ending = true;
      if (s) {
        const dur = Date.now() > s.t0 ? Math.round((Date.now() - s.t0) / 1000) : 0;
        log.add({ cid: st.c ? st.c.id : undefined, num: s.number, dir: 'out', kind: 'audio', dur });
        sys.call.end();
      }
      paint();
      api.timeout(hide, silent ? 200 : 1100);
    }
    function hide() {
      if (!el) return;
      const e = el;
      el = null; st = {};
      clearInterval(iv); iv = null;
      e.classList.add('pc-out');
      api.setStatusBar(null);
      setTimeout(() => e.remove(), 380);
    }
    function destroy() { clearInterval(iv); iv = null; if (el) el.remove(); el = null; }
    api.on('call', s => { if (!s && el && !st.ending) { st.ending = true; paint(); api.timeout(hide, 900); } });
    return ctl;
  };
})();

/* ===================== (4b) 通讯录 App ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  NS.defineApp({
    id: 'contacts', name: '通讯录', icon: 'contacts', category: 'util', statusBar: 'auto',
    shortcuts: [{ title: '新建联系人', icon: 'person-badge-plus', action: 'new' }],
    render(view, api) {
      const root = U.h('<div class="ctapp"></div>');
      view.appendChild(root);
      const nav = api.ui.nav(root, NS.ContactsUI.listSpec(api, { title: '通讯录' }));
      return {
        onShow(params) {
          if (params && params.id) { const c = NS.contactsOf(api.sys).get(params.id); if (c) { nav.popToRoot(); setTimeout(() => nav.push(NS.ContactsUI.detailSpec(api, c, { backTitle: '通讯录' })), 30); } }
        },
        onAction(a) { if (a === 'new') NS.ContactsUI.editSheet(api, null, () => {}); }
      };
    }
  });
})();

/* ===================== (4c) FaceTime 通话 App ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.defineApp({
    id: 'facetime', name: 'FaceTime 通话', icon: 'facetime', category: 'social', statusBar: 'auto',
    shortcuts: [{ title: '新建 FaceTime 通话', icon: 'video-fill', action: 'new' }, { title: '创建链接', icon: 'link', action: 'link' }],
    render(view, api) {
      const sys = api.sys, ui = api.ui, repo = NS.contactsOf(sys), log = NS.callLogOf(sys);
      const root = U.h('<div class="ftapp"></div>');
      view.appendChild(root);
      let page = null, editing = false;
      const acts = NS.ContactsUI.actions(api, { video: c => startCall(c) });

      /* ---------- 首页 ---------- */
      function paint() {
        if (!page) return;
        const list = log.list().filter(e => e.kind === 'video');
        page.content.innerHTML = '<div class="ft-btns"><button class="ft-link">' + NS.sf('link', { size: 20, weight: 2.2 }) + '<span>创建链接</span></button>' +
          '<button class="ft-new">' + NS.sf('video-fill', { size: 21, color: '#fff' }) + '<span>新建 FaceTime 通话</span></button></div>' +
          (list.length ? '<div class="ft-h">近期</div>' : '<div class="ph-empty"><b>无最近通话</b><span>你拨打或接听的 FaceTime 通话会显示在这里。</span></div>');
        const wrap = U.h('<div class="ph-list ft-list' + (editing ? ' editing' : '') + '"></div>');
        list.forEach(e => {
          const c = e.cid ? repo.get(e.cid) : repo.byNumber(e.num);
          const row = U.h('<div class="sw-wrap"><div class="sw-front ft-row ios-pressable" data-id="' + e.id + '">' +
            '<button class="ph-minus">' + NS.sf('minus-circle-fill', { size: 22, color: '#ff3b30' }) + '</button>' + NS.contactAvatar(c, 44) +
            '<div class="ft-row-main"><div class="ft-row-t"><b class="' + (e.dir === 'missed' ? 'missed' : '') + '">' + U.esc(c ? c.name : NS.fmtPhone(e.num)) + '</b>' +
            '<span>' + NS.sf('video-fill', { size: 13 }) + (e.dir === 'missed' ? '未接 · ' : e.dir === 'out' ? '呼出 · ' : '') + 'FaceTime 视频</span></div>' +
            '<span class="ph-rc-time">' + NS.relTime(e.t) + '</span><button class="ph-info ios-btn">' + NS.sf('info-circle', { size: 22, weight: 1.6 }) + '</button></div></div></div>');
          wrap.appendChild(row);
          NS.swipeRow(api, row, { right: [{ text: '删除', color: '#ff3b30', onTap: () => log.remove(e.id) }], full: true });
        });
        page.content.appendChild(wrap);
      }
      function toggleEdit() {
        editing = !editing;
        page.setLeft([{ text: editing ? '完成' : '编辑', bold: editing, onTap: toggleEdit }]);
        paint();
      }
      const nav = ui.nav(root, {
        title: 'FaceTime 通话', large: true, cls: 'ft-home',
        left: [{ text: '编辑', onTap: () => toggleEdit() }],
        render(c, pg) {
          page = pg; paint();
          U.on(c, 'click', '.ft-new', () => newCall());
          U.on(c, 'click', '.ft-link', () => makeLink());
          U.on(c, 'click', '.ft-row', (ev, r) => {
            const e = log.list().find(x => x.id === r.getAttribute('data-id'));
            if (!e) return;
            const ct = e.cid ? repo.get(e.cid) : repo.byNumber(e.num);
            if (ev.target.closest('.ph-minus')) { log.remove(e.id); return; }
            if (ev.target.closest('.ph-info')) {
              pg.nav.push(NS.ContactsUI.detailSpec(api, ct || { unknown: true, name: NS.fmtPhone(e.num), phones: [{ l: '电话', n: e.num }] }, { actions: acts, backTitle: 'FaceTime', calls: log.forContact(ct && ct.id, e.num).filter(x => x.kind === 'video') }));
              return;
            }
            if (!editing) startCall(ct || { name: NS.fmtPhone(e.num), phones: [{ l: '电话', n: e.num }] });
          });
          api.on('calllog', paint);
          api.on('contacts', paint);
        }
      });

      function makeLink() {
        const link = 'https://facetime.example/join#' + Math.random().toString(36).slice(2, 10);
        api.sheet({ title: 'FaceTime 链接', message: link, items: [
          { text: '拷贝链接', onTap: () => { try { navigator.clipboard && navigator.clipboard.writeText(link); } catch (e) {} api.toast('已拷贝'); } },
          { text: '通过"信息"发送', onTap: () => api.open('messages', { compose: true, text: '加入我的 FaceTime 通话：' + link }) }
        ] });
      }

      /* ---------- 新建 FaceTime 通话（收件人 + 建议） ---------- */
      function newCall() {
        let sel = null;
        ui.sheet({
          title: '新建 FaceTime 通话', left: [{ text: '取消' }], cls: 'ft-new-sheet',
          render(el, s) {
            el.innerHTML = '<div class="ft-to"><span class="ft-to-l">收件人：</span><span class="ft-token"></span><input type="text" autocomplete="off"><button class="ft-to-add">' + NS.sf('plus-circle-fill', { size: 24 }) + '</button></div>' +
              '<div class="ft-sugg-h">建议</div><div class="ft-sugg"></div>';
            const bar = U.h('<div class="ft-nbar"><button class="ft-nb-a" disabled>' + NS.sf('phone-fill', { size: 22, color: '#fff' }) + '</button><button class="ft-nb-v" disabled>' + NS.sf('video-fill', { size: 22, color: '#fff' }) + '<span>FaceTime 通话</span></button></div>');
            s.el.appendChild(bar);
            const input = U.q('input', el), token = U.q('.ft-token', el), sugg = U.q('.ft-sugg', el);
            const base = () => { const ids = []; repo.favs().concat(log.list().filter(e => e.cid).map(e => repo.get(e.cid))).forEach(c => { if (c && ids.indexOf(c.id) < 0) ids.push(c.id); }); return ids.map(id => repo.get(id)).slice(0, 8); };
            const paintS = () => {
              const q = input.value.trim();
              const list = q ? repo.search(q).slice(0, 12) : base();
              U.q('.ft-sugg-h', el).style.display = list.length ? '' : 'none';
              sugg.innerHTML = list.map(c => '<div class="ft-sg ios-pressable" data-id="' + U.esc(c.id) + '">' + NS.contactAvatar(c, 40) + '<div><b>' + U.esc(c.name) + '</b><span>' + U.esc(NS.fmtPhone((c.phones[0] || {}).n || '')) + '</span></div></div>').join('');
            };
            const choose = c => {
              sel = c; input.value = '';
              token.textContent = c ? c.name + '、' : '';
              token.classList.toggle('on', !!c);
              U.qa('button', bar).forEach(b => { b.disabled = !c; });
              paintS();
            };
            input.addEventListener('input', paintS);
            input.addEventListener('keydown', e => {
              if (e.key === 'Backspace' && !input.value && sel) choose(null);
              if (e.key === 'Enter' && input.value.trim()) {
                const v = input.value.trim(), d = NS.digits(v);
                const hit = repo.search(v)[0] || repo.byNumber(d);
                if (hit) choose(hit); else if (d.length >= 5) choose({ name: NS.fmtPhone(d), phones: [{ l: '电话', n: d }] });
              }
            });
            U.on(sugg, 'click', '.ft-sg', (e, r) => choose(repo.get(r.getAttribute('data-id'))));
            U.q('.ft-to-add', el).addEventListener('click', () => { const inp = U.q('input', el); inp.focus(); inp.dispatchEvent(new Event('input')); });
            U.q('.ft-nb-v', bar).addEventListener('click', () => { if (!sel) return; const c = sel; s.close(); setTimeout(() => startCall(c), 260); });
            U.q('.ft-nb-a', bar).addEventListener('click', () => { if (!sel) return; const c = sel; s.close(); setTimeout(() => api.open('phone', { call: c.id, num: c.id ? null : c.phones[0].n }), 260); });
            paintS();
            setTimeout(() => input.focus(), 400);
          }
        });
      }

      /* ---------- 视频通话界面 ---------- */
      let call = null; // { c, el, t0, live, iv, mic, cam, spk }
      function scene(c, cls) {
        const col = NS.contactColor(c && c.photo ? c : null);
        const fig = Object.assign({}, NS.figureOf(c), { nobg: true });
        return '<div class="' + cls + '" style="--ios-c0:' + col[0] + ';--ios-c1:' + col[1] + '"><i class="ftc-room"></i><i class="ftc-lamp"></i><i class="ftc-fig" style="background-image:url(\'' + NS.portraitURL(fig) + '\')"></i><i class="ftc-torso" style="background:' + (fig.shirt2 || fig.shirt) + '"></i><i class="ftc-vig"></i></div>';
      }
      function startCall(c) {
        if (!c) return;
        if (call) { api.toast('正在 FaceTime 通话中'); return; }
        const me = NS.meCard(sys);
        const el = U.h('<div class="ftc ftc-in">' + scene(c, 'ftc-remote') +
          '<div class="ftc-self">' + scene(me, 'ftc-cam') + '<div class="ftc-camoff">' + NS.sf('video-fill', { size: 28, color: '#fff' }) + '</div><button class="ftc-flip">' + NS.sf('camera-rotate', { size: 20, color: '#fff' }) + '</button></div>' +
          '<div class="ftc-panel"><div class="ftc-p-head">' + NS.contactAvatar(c.unknown || !c.id ? null : c, 36) + '<div class="ftc-p-t"><b>' + U.esc(c.name) + NS.sf('chevron-right', { size: 11, weight: 3, color: 'rgba(255,255,255,.6)' }) + '</b><span class="ftc-sub">FaceTime 视频…</span></div></div>' +
          '<div class="ftc-btns">' +
          '<button data-a="msg">' + NS.sf('message-fill', { size: 24, color: '#fff' }) + '</button>' +
          '<button data-a="spk">' + NS.sf('speaker-wave-3-fill', { size: 24, color: '#fff' }) + '</button>' +
          '<button data-a="mic">' + NS.sf('mic-fill', { size: 24, color: '#fff' }) + '</button>' +
          '<button data-a="cam">' + NS.sf('video-fill', { size: 24, color: '#fff' }) + '</button>' +

          '<button data-a="end" class="ftc-end">' + NS.sf('phone-down-fill', { size: 28, color: '#fff' }) + '</button></div></div>' +
          '<div class="ftc-wait">正在等待' + U.esc(c.name) + '…</div></div>');
        root.appendChild(el);
        call = { c, el, t0: Date.now() + 3600, live: false, mic: true, cam: true, spk: true };
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('ftc-in')));
        api.setStatusBar('light');
        sys.island.set('facetime', {
          priority: 3, app: 'facetime',
          lead: '<span class="isl-call-ic">' + NS.sf('video-fill', { size: 17, color: '#30d158' }) + '</span>',
          trail: () => '<span class="isl-call-t">' + (call && call.live ? NS.mmss(Date.now() - call.t0) : '呼叫中') + '</span>'
        });
        U.on(el, 'click', '.ftc-btns button', (e, b) => {
          const a = b.getAttribute('data-a');
          if (a === 'end') return endCall();
          if (a === 'msg') { if (c.id) api.open('messages', { contact: c.id }); return; }

          if (a === 'mic') { call.mic = !call.mic; b.innerHTML = NS.sf(call.mic ? 'mic-fill' : 'mic-slash-fill', { size: 24, color: call.mic ? '#fff' : '#000' }); }
          if (a === 'cam') { call.cam = !call.cam; b.innerHTML = NS.sf('video-fill', { size: 24, color: call.cam ? '#fff' : '#000' }); el.classList.toggle('cam-off', !call.cam); }
          if (a === 'spk') call.spk = !call.spk;
          b.classList.toggle('on', a === 'mic' ? !call.mic : a === 'cam' ? !call.cam : !call.spk);
        });
        U.q('.ftc-flip', el).addEventListener('click', e => { e.stopPropagation(); el.classList.toggle('flipped'); });
        // 点画面：显示/隐藏控制面板
        el.addEventListener('click', e => { if (call && call.live && !e.target.closest('.ftc-panel, .ftc-self')) el.classList.toggle('chrome-off'); });
        call.iv = api.interval(tickCall, 500);
        tickCall();
      }
      function tickCall() {
        if (!call) return;
        const now = Date.now();
        if (!call.live && now >= call.t0) { call.live = true; call.el.classList.add('live'); NS.haptic(10); }
        U.q('.ftc-sub', call.el).textContent = call.live ? 'FaceTime 视频 · ' + NS.mmss(now - call.t0) : 'FaceTime 视频…';
        sys.island.update('facetime', {});
      }
      function endCall() {
        if (!call) return;
        const k = call;
        call = null;
        clearInterval(k.iv);
        const dur = k.live ? Math.round((Date.now() - k.t0) / 1000) : 0;
        log.add({ cid: k.c.id || undefined, num: (k.c.phones && k.c.phones[0] ? k.c.phones[0].n : ''), dir: 'out', kind: 'video', dur });
        sys.island.clear('facetime');
        U.q('.ftc-sub', k.el).textContent = '通话结束';
        k.el.classList.add('ftc-out');
        api.setStatusBar(null);
        setTimeout(() => k.el.remove(), 420);
      }

      return {
        onShow(params) {
          params = params || {};
          if (params.call || params.num) {
            const c = params.call ? repo.get(params.call) : repo.byNumber(params.num) || { name: NS.fmtPhone(params.num), phones: [{ l: '电话', n: params.num }] };
            if (nav.stack.length > 1) nav.popToRoot();
            setTimeout(() => startCall(c), 60);
          }
          if (call) api.setStatusBar('light');
        },
        onAction(a) { if (a === 'new') newCall(); if (a === 'link') makeLink(); },
        onTerminate() { if (call) { clearInterval(call.iv); call = null; } sys.island.clear('facetime'); }
      };
    }
  });
})();
