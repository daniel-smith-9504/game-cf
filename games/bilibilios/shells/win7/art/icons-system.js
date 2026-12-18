/* ===========================================================
   Win7 · 图标：计算机、网络、回收站、驱动器、盾牌、设备与控制面板类别
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7, K = NS.iconKit;
  const { lg, rg, shadow, gloss, monitor, MDEF, globe, GDEF, person, PHDEF, star, flagMini, windowFrame, WFDEF, page, PDEF } = K;

  /* ---------- 计算机：蓝屏显示器在前，黑色机箱在右后 ---------- */
  const TDEF = lg('tf', 0, 0, 0, 1, [[0, '#4a5058'], [0.08, '#2a2e34'], [1, '#121418']], true) + lg('ts', 0, 0, 1, 0, [[0, '#1a1d21'], [1, '#07080a']], true) + lg('tsl', 0, 0, 0, 1, [[0, '#e9edf1'], [1, '#8b939c']], true);
  const tower = '<path d="M28.5 5.5L37.5 4.6V41.2L28.5 40.4Z" fill="url(#tf)" stroke="#050607" stroke-width=".8"/><path d="M37.5 4.6L43.4 7.2V38.9L37.5 41.2Z" fill="url(#ts)" stroke="#050607" stroke-width=".8"/>' +
    '<path d="M29.6 6.6L36.4 5.9V7.3L29.6 7.9Z" fill="url(#tsl)" opacity=".7"/><rect x="30" y="10" width="6" height="1.6" fill="#5b636c"/><rect x="30" y="13" width="6" height="1.6" fill="#5b636c"/>' +
    '<circle cx="33" cy="35.5" r="1.4" fill="#5fc0ff"/><circle cx="33" cy="35.5" r="2.6" fill="#5fc0ff" opacity=".25"/><path d="M37.5 4.6L43.4 7.2" stroke="#7b838c" stroke-width=".6"/>';
  const screenArt = '<path d="M4.5 30Q13 22 30 25.5V33.4L4.5 34Z" fill="#7fe1ff" opacity=".32"/><path d="M4.5 27Q15 19.5 30 23" stroke="#e8fbff" stroke-width=".8" fill="none" opacity=".75"/>' + flagMini(13.5, 18.5, 9);
  K.def('computer', '#4aa3ef', () => ({ defs: MDEF + TDEF, body: shadow(25, 43.2, 21, 3) + tower + monitor(2.5, 13, 28.5, 23, { skew: 1.2, content: screenArt }) }),
    () => ({ defs: MDEF, body: '<path d="M10.5 1.5H14.5V14H10.5Z" fill="#23272c" stroke="#08090b"/><circle cx="12.5" cy="11.5" r=".8" fill="#5fc0ff"/>' +
      '<rect x="0.5" y="3.5" width="11" height="8.5" rx=".8" fill="#1d2126" stroke="#06080a"/><rect x="1.6" y="4.6" width="8.8" height="6" fill="url(#ms)"/><path d="M4.5 12.5h3l.6 2h-4.2z" fill="#3a3f45"/><path d="M3 14.5h6" stroke="#2a2e33"/>' }));

  /* ---------- 网络：地球 + 显示器 + 绿色连接管 ---------- */
  const pipe = d => '<path d="' + d + '" stroke="#2f7a1a" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="#6fd04a" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="#c8f5a8" stroke-width=".6" fill="none" opacity=".8"/>';
  K.def('network', '#4aa3ef', () => ({ defs: MDEF + GDEF, body: shadow(25, 43.5, 20, 2.8) + globe(29.5, 17.5, 14) + pipe('M14 38.5H34V30') + monitor(2.5, 21, 21, 15, { skew: 1, stand: false }) + '<rect x="10.5" y="35.5" width="5" height="3" fill="#3a3f45"/>' }),
    () => ({ defs: MDEF + GDEF, body: globe(10, 6, 5.2) + '<path d="M5 14.5H11V11" stroke="#3ea32a" stroke-width="1.4" fill="none"/>' + '<rect x="0.5" y="7.5" width="8" height="6" rx=".5" fill="#1d2126" stroke="#06080a"/><rect x="1.5" y="8.5" width="6" height="4" fill="url(#ms)"/>' }));

  /* ---------- 回收站：浅蓝玻璃网格桶 + 回收标志 ---------- */
  function recyc(cx, cy, r) {
    const P = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    let s = '';
    for (let i = 0; i < 3; i++) {
      const A = P[i], B = P[(i + 1) % 3];
      const L = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      const s0 = L(0.16), s1 = L(0.62), tip = L(0.86);
      const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, hw = r * 0.34;
      const head = 'M' + tip[0].toFixed(2) + ' ' + tip[1].toFixed(2) + 'L' + (s1[0] + nx * hw).toFixed(2) + ' ' + (s1[1] + ny * hw).toFixed(2) + 'L' + (s1[0] - nx * hw).toFixed(2) + ' ' + (s1[1] - ny * hw).toFixed(2) + 'Z';
      const shaft = 'M' + s0[0].toFixed(2) + ' ' + s0[1].toFixed(2) + 'L' + s1[0].toFixed(2) + ' ' + s1[1].toFixed(2);
      s += '<path d="' + shaft + '" stroke="#fff" stroke-width="' + (r * 0.46) + '" stroke-linecap="round"/><path d="' + head + '" fill="#fff" stroke="#fff" stroke-width="' + (r * 0.16) + '" stroke-linejoin="round"/>' +
        '<path d="' + shaft + '" stroke="url(#rc)" stroke-width="' + (r * 0.26) + '" stroke-linecap="round"/><path d="' + head + '" fill="url(#rc)"/>';
    }
    return s;
  }
  function bin(full) {
    let slots = '';
    for (let row = 0; row < 3; row++) for (let c = 0; c < 6; c++) {
      const y0 = 15.5 + row * 8.6, t = (y0 + 3.5 - 12.5) / 31, half = 14.6 - t * 3.6, x = 24 - half + 3 + c * (half * 2 - 6) / 5;
      slots += '<rect x="' + (x - 0.9).toFixed(2) + '" y="' + y0 + '" width="1.8" height="6.6" rx=".9" fill="#5d7f9f" opacity=".2"/><rect x="' + (x + 0.9).toFixed(2) + '" y="' + (y0 + 0.5) + '" width=".6" height="5.6" fill="#fff" opacity=".4"/>';
    }
    const papers = full ? '<path d="M13 13.5L15.5 6L22 7.8L21 13.5Z" fill="#fbfbf7" stroke="#9aa3ab" stroke-width=".6"/><path d="M16 9.5L20.5 10.6" stroke="#b8bfc6" stroke-width=".5"/>' +
      '<path d="M20.5 13.5L23.5 3.8L32.5 6.6L30.5 13.5Z" fill="#f7f3e0" stroke="#a9a38a" stroke-width=".6"/><path d="M25 7.4L30.5 9.2M24.4 9.6L29.8 11.3" stroke="#bdb79c" stroke-width=".5"/>' +
      '<path d="M28.5 13.2Q30.5 7.6 36.8 9.4L35.4 13.5Z" fill="#e6eef6" stroke="#8b9aa8" stroke-width=".6"/><path d="M10.6 13Q12 8.6 16.4 9.6L17 13.4Z" fill="#f2f2f2" stroke="#9aa3ab" stroke-width=".6"/>' : '';
    return {
      defs: lg('bb', 9, 0, 39, 0, [[0, '#a9c3d9', 0.92], [0.28, '#f4f9ff', 0.94], [0.55, '#e2eef8', 0.86], [1, '#8eaec8', 0.95]]) + lg('br', 0, 8.5, 0, 16, [[0, '#ffffff'], [1, '#9fb8cd']]) +
        lg('rc', 0, 22, 0, 37, [[0, '#4fb0f2'], [1, '#155fb0']]) + rg('bo', 0.5, 0.35, 0.6, [[0, '#4f6d88'], [1, '#86a1b8']], true),
      body: shadow(24, 44, 16.5, 2.4) +
        '<path d="M9.4 12.6H38.6L35.4 41.7Q35.1 44 32.7 44H15.3Q12.9 44 12.6 41.7Z" fill="url(#bb)" stroke="#5f7d97" stroke-width=".85"/>' + slots +
        '<path d="M12.6 41.7Q12.9 44 15.3 44H32.7Q35.1 44 35.4 41.7" stroke="#fff" stroke-width=".6" fill="none" opacity=".7"/>' + '<ellipse cx="24" cy="29.5" rx="9.5" ry="8.5" fill="#fff" opacity=".45"/>' + recyc(24, 29.8, 6.8) +
        '<ellipse cx="24" cy="12.6" rx="15" ry="3.6" fill="url(#br)" stroke="#5f7d97" stroke-width=".85"/><ellipse cx="24" cy="12.7" rx="12.8" ry="2.3" fill="url(#bo)"/>' + papers +
        (full ? '<path d="M9 12.6A15 3.6 0 0 0 39 12.6" stroke="#5f7d97" stroke-width=".85" fill="none"/><path d="M11 13.6A13 2.6 0 0 0 37 13.6" stroke="#fff" stroke-width=".7" fill="none" opacity=".8"/>' : '')
    };
  }
  function bin16(full) {
    return { defs: lg('bb6', 3, 0, 13, 0, [[0, '#a9c3d9'], [0.35, '#f4f9ff'], [1, '#8eaec8']]),
      body: '<path d="M2.5 4.5H13.5L12.2 14.2Q12 15.5 10.8 15.5H5.2Q4 15.5 3.8 14.2Z" fill="url(#bb6)" stroke="#5f7d97"/><path d="M5.5 6.5V13.5M8 6.5V13.5M10.5 6.5V13.5" stroke="#6f8faa" stroke-width=".8" opacity=".7"/>' +
        '<ellipse cx="8" cy="4.5" rx="5.8" ry="1.6" fill="#eef5fb" stroke="#5f7d97" stroke-width=".9"/>' + (full ? '<path d="M4.5 4.2L6 0.8L9.5 1.6L9 4.4Z" fill="#fff" stroke="#8b939c" stroke-width=".7"/><path d="M8.5 4.3Q9.8 1.5 12.2 2.4L11.6 4.6Z" fill="#f2efe0" stroke="#9a9580" stroke-width=".7"/>' : '') };
  }
  K.def('recycle-empty', '#9ec3e0', () => bin(false), () => bin16(false));
  K.def('recycle-full', '#9ec3e0', () => bin(true), () => bin16(true));

  /* ---------- 驱动器：金属顶面 + 深灰前面板 ---------- */
  const DDEF = lg('dt', 0, 19, 0, 29, [[0, '#fbfcfd'], [0.5, '#dfe4e9'], [1, '#b6bec6']]) + lg('df', 0, 28, 0, 37, [[0, '#7a828c'], [0.15, '#5a616a'], [1, '#262a2f']]);
  function drive(extra, top) {
    return { defs: DDEF + (extra.defs || ''), body: shadow(24, 40.2, 21, 2.4) + (extra.under || '') + '<path d="M7.5 19.5H40.5L45 28.3H3Z" fill="url(#dt)" stroke="#78818a" stroke-width=".8" stroke-linejoin="round"/>' +
      '<path d="M8 20.4H40" stroke="#fff" stroke-width=".8"/><path d="M3 28.3H45V35.6Q45 37 43.6 37H4.4Q3 37 3 35.6Z" fill="url(#df)" stroke="#16191c" stroke-width=".8"/>' +
      '<path d="M3.6 29H44.4" stroke="#a7aeb6" stroke-width=".7" opacity=".7"/>' + (top || '') + '<path d="M6.5 31.5h14M6.5 33.5h10" stroke="#8a929b" stroke-width=".8"/><circle cx="40.5" cy="32.6" r="1.1" fill="#79f25c"/><circle cx="40.5" cy="32.6" r="2.4" fill="#79f25c" opacity=".25"/>' + (extra.body || '') };
  }
  const drive16 = top => ({ defs: lg('dt6', 0, 6, 0, 9.5, [[0, '#f6f8fa'], [1, '#bcc4cc']]) + lg('df6', 0, 9, 0, 13, [[0, '#6a727b'], [1, '#2a2e33']]),
    body: '<path d="M2.5 6.5H13.5L15.2 9.5H0.8Z" fill="url(#dt6)" stroke="#78818a" stroke-width=".9" stroke-linejoin="round"/><path d="M0.8 9.5H15.2V12.2Q15.2 13 14.4 13H1.6Q0.8 13 0.8 12.2Z" fill="url(#df6)" stroke="#16191c" stroke-width=".9"/><rect x="12.5" y="10.6" width="1.3" height="1" fill="#79f25c"/>' + (top || '') });
  K.def('drive', '#9aa2ab', () => drive({}), () => drive16());
  K.def('drive-c', '#9aa2ab', () => drive({}, flagMini(10, 8.5, 15)), () => drive16(flagMini(1.5, 0.5, 6)));
  K.def('drive-dvd', '#9aa2ab', () => drive({ defs: rg('dv', 0.5, 0.5, 0.5, [[0, '#fff'], [0.25, '#e9eef3'], [0.45, '#cfe6f8'], [0.6, '#f4d2f2'], [0.78, '#d3f2cd'], [1, '#aeb8c1']], true),
    body: '<rect x="6.5" y="30.5" width="26" height="1.2" fill="#1a1d20"/><rect x="34.5" y="30.4" width="3" height="1.6" rx=".5" fill="#9aa2ab"/>' },
    '<ellipse cx="24" cy="16.5" rx="13.5" ry="9.5" fill="url(#dv)" stroke="#7d8790" stroke-width=".6"/><ellipse cx="24" cy="16.5" rx="3.4" ry="2.4" fill="#fff" stroke="#7d8790" stroke-width=".6"/><text x="38.5" y="10.5" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="700" font-size="5" fill="#2b2f36">DVD</text>'),
    () => drive16('<ellipse cx="8" cy="4.6" rx="5" ry="3.4" fill="#e3ecf4" stroke="#7d8790" stroke-width=".7"/><ellipse cx="8" cy="4.6" rx="1.2" ry=".8" fill="#fff"/>'));
  K.def('drive-net', '#9aa2ab', () => drive({ under: '<path d="M16 37.5V42H32V37.5" stroke="#3a8a2a" stroke-width="2" fill="none"/>' }), () => drive16('<path d="M5 13v2.5h6V13" stroke="#3a8a2a" stroke-width="1.2" fill="none"/>'));

  /* ---------- 盾牌（UAC 四格）、搜索、锁 ---------- */
  const shield = s => '<g transform="scale(' + s + ')"><defs>' + lg('sb', 0, 0, 1, 1, [[0, '#7ec4ff'], [1, '#1259b8']], true) + lg('sy', 0, 0, 1, 1, [[0, '#ffe680'], [1, '#e8a600']], true) + '</defs>' +
    '<path d="M24 3.5L41.5 8.6V21.5Q41.5 36 24 44.5Q6.5 36 6.5 21.5V8.6Z" fill="#fff" stroke="#3a4048" stroke-width="1.2"/>' +
    '<path d="M24 5.6L8.6 10.2V22.4H24Z" fill="url(#sb)"/><path d="M24 5.6L39.4 10.2V22.4H24Z" fill="url(#sy)"/><path d="M8.6 24.4H24V42.2Q10.4 35 8.6 24.4Z" fill="url(#sy)"/><path d="M24 24.4H39.4Q37.6 35 24 42.2Z" fill="url(#sb)"/>' +
    '<path d="M9 10.5L24 6V19Q16 16 9 19Z" fill="#fff" opacity=".25"/></g>';
  K.def('shield', '#3a8be0', () => ({ body: shield(1) }), () => ({ body: shield(1 / 3) }));
  K.def('search', '#3a8be0', () => ({ body: '<circle cx="19.5" cy="19.5" r="12" fill="#e2f1ff" fill-opacity=".75" stroke="#2f6fb5" stroke-width="4"/><path d="M15 13.5Q18 10.5 23 11.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M28.5 28.5L41.5 41.5" stroke="#3b4048" stroke-width="7" stroke-linecap="round"/>' }),
    () => ({ body: '<circle cx="6.5" cy="6.5" r="4.3" fill="#e2f1ff" stroke="#2f6fb5" stroke-width="1.6"/><path d="M9.6 9.6L14 14" stroke="#3b4048" stroke-width="2.6" stroke-linecap="round"/>' }));
  K.def('magnifier', '#3a8be0', () => K.get('search').fn(), () => K.get('search').fn16());
  K.def('lock', '#f6c21c', () => ({ defs: lg('lk', 0, 20, 0, 44, [[0, '#ffe27a'], [1, '#d08a0a']]), body: shadow(24, 44.5, 14, 2) + '<path d="M15 22V15Q15 6 24 6Q33 6 33 15V22" stroke="#8d969f" stroke-width="4.4" fill="none"/><path d="M15 22V15Q15 6 24 6Q33 6 33 15V22" stroke="#d9dee3" stroke-width="1.6" fill="none"/><rect x="10" y="21" width="28" height="22" rx="3" fill="url(#lk)" stroke="#8a5a00" stroke-width=".9"/><circle cx="24" cy="30" r="2.6" fill="#5a3a00"/><rect x="23" y="31" width="2" height="6" fill="#5a3a00"/>' + gloss('M11 22h26v8q-13-3-26 0z', 0.5) }));

  /* ---------- 设备、游戏、默认程序、入门 ---------- */
  K.def('devices', '#7d8a99', () => ({ defs: PDEF + lg('pr', 0, 17, 0, 37, [[0, '#f0f3f6'], [0.5, '#c7ced6'], [1, '#8a949f']]), body: shadow(24, 43.5, 20, 2.4) + page(14, 4, 20, 16, { fold: 0 }) + K.lines(17, 8, 14, 3, 2.6, '#9aa4ae') +
    '<path d="M5 17.5H43Q45 17.5 45 19.5V34Q45 36 43 36H5Q3 36 3 34V19.5Q3 17.5 5 17.5Z" fill="url(#pr)" stroke="#4d5660" stroke-width=".85"/><rect x="6" y="20" width="36" height="1.5" fill="#fff" opacity=".7"/>' +
    '<path d="M12 30H36V41.5H12Z" fill="#fff" stroke="#9aa3ad" stroke-width=".7"/>' + K.lines(15, 33, 18, 3, 2.4, '#b4bcc4') + '<circle cx="39" cy="23.5" r="1.3" fill="#5ee05a"/><rect x="31" y="22.5" width="5" height="2" rx=".6" fill="#6b7480"/>' }));
  K.def('games', '#3a3f47', () => ({ defs: lg('gp', 0, 14, 0, 40, [[0, '#6f7680'], [0.5, '#2e3238'], [1, '#14171b']]), body: shadow(24, 43.5, 20, 2.4) +
    '<path d="M8 22Q8 15 15 15H33Q40 15 40 22L42.5 34Q43.5 40 38.5 40Q35.5 40 33 35H15Q12.5 40 9.5 40Q4.5 40 5.5 34Z" fill="url(#gp)" stroke="#05070a" stroke-width=".85"/>' +
    '<circle cx="32" cy="22" r="2" fill="#e8352a"/><circle cx="36" cy="25.5" r="2" fill="#3fbf3a"/><circle cx="28.5" cy="25.5" r="2" fill="#2a7fe0"/><circle cx="32" cy="29" r="2" fill="#f6c21c"/>' +
    '<rect x="12" y="23.6" width="9" height="3" rx=".6" fill="#c9ced4"/><rect x="15" y="20.6" width="3" height="9" rx=".6" fill="#c9ced4"/>' + gloss('M9 18Q24 13 39 18Q24 19 9 22z', 0.45) }));
  K.def('defaults', '#3fae3a', () => ({ defs: WFDEF, body: shadow(24, 42, 18, 2) + windowFrame(4, 6, 36, 32, { content: K.lines(15, 16, 21, 5, 4, '#9aa4ae') }) + '<path d="M8 15.5l2 2l3.5-4M8 23.5l2 2l3.5-4M8 31.5l2 2l3.5-4" stroke="#2a9a1c" stroke-width="1.7" fill="none"/>' }));
  K.def('getting-started', '#3a8be0', () => ({ defs: PDEF + lg('ga', 0, 20, 0, 44, [[0, '#8fe36a'], [1, '#2a8f1c']]), body: shadow(24, 44.5, 14, 1.8) + page(9, 4, 28, 38) + flagMini(14, 10, 16) + '<path d="M22 32h10v-5l10 8.5l-10 8.5v-5h-10z" fill="url(#ga)" stroke="#1d6b12" stroke-width=".8" stroke-linejoin="round"/>' }));
  K.def('winver', '#4aa3ef', () => ({ defs: WFDEF, body: shadow(24, 42, 18, 2) + windowFrame(4, 6, 40, 32, { content: flagMini(16, 15, 16) }) }));

  /* ---------- 控制面板类别 ---------- */
  K.def('cp-system', '#3a8be0', () => ({ defs: MDEF, body: shadow(24, 44, 20, 2.4) + monitor(2, 8, 30, 22, { content: flagMini(11, 13, 10) }) + '<g transform="translate(22 14) scale(.6)">' + shield(1) + '</g>' }));
  K.def('cp-network', '#3a8be0', () => ({ defs: GDEF + MDEF, body: shadow(24, 44, 20, 2.4) + globe(27, 19, 16) + monitor(3, 26, 18, 13, { stand: false, skew: 1 }) }));
  K.def('cp-hardware', '#7d8a99', () => { const d = K.get('devices').fn(); return { defs: d.defs + lg('sp', 0, 0, 0, 48, [[0, '#6f7680'], [1, '#1d2025']]), body: '<g transform="translate(-4 -4) scale(.85)">' + d.body + '</g><rect x="32" y="20" width="13" height="24" rx="2" fill="url(#sp)" stroke="#000" stroke-width=".6"/><circle cx="38.5" cy="36" r="4.2" fill="#2b2f36" stroke="#888" stroke-width=".6"/><circle cx="38.5" cy="26" r="2.4" fill="#2b2f36" stroke="#888" stroke-width=".5"/>' }; });
  K.def('cp-programs', '#3a8be0', () => ({ defs: WFDEF + rg('dv', 0.5, 0.5, 0.5, [[0, '#fff'], [0.3, '#cfe6f8'], [0.55, '#f4d2f2'], [0.75, '#d3f2cd'], [1, '#b7c0c8']], true),
    body: shadow(24, 44, 20, 2.4) + windowFrame(3, 5, 32, 26, { fill: '#eef3f8' }) + '<circle cx="32" cy="31" r="13" fill="url(#dv)" stroke="#7d8790" stroke-width=".6"/><circle cx="32" cy="31" r="3.2" fill="#fff" stroke="#7d8790" stroke-width=".6"/>' }));
  K.def('cp-users', '#3a8be0', () => ({ defs: PHDEF, body: shadow(24, 44, 20, 2.4) + person(31, 22, 1.05, 'url(#pgn)') + person(18, 27, 1.15) }),
    () => ({ defs: PHDEF, body: person(10.5, 8, 0.4, 'url(#pgn)') + person(6, 10, 0.45) }));
  K.def('cp-clock', '#3a8be0', () => ({ defs: GDEF + rg('cf', 0.4, 0.35, 0.7, [[0, '#fff'], [1, '#c9d3dd']], true),
    body: shadow(24, 44, 20, 2.4) + globe(31, 28, 13) + '<circle cx="18" cy="18" r="13" fill="url(#cf)" stroke="#3c4650" stroke-width="1.4"/>' +
      Array.from({ length: 12 }, (_, i) => '<rect x="17.5" y="6.6" width="1" height="2.2" fill="#444" transform="rotate(' + i * 30 + ' 18 18)"/>').join('') + '<path d="M18 18V9.5M18 18L23.5 21" stroke="#222" stroke-width="1.5" stroke-linecap="round"/>' }));
  K.def('cp-ease', '#3a8be0', () => ({ defs: rg('eb', 0.4, 0.35, 0.75, [[0, '#8fd8ff'], [0.5, '#2585dc'], [1, '#0b3f8c']], true),
    body: shadow(24, 45, 15, 2) + '<circle cx="24" cy="24" r="19" fill="url(#eb)" stroke="#0a3772" stroke-width=".7"/><circle cx="24" cy="12.5" r="3" fill="#fff"/><path d="M12 17.5L36 17.5L36 20.5L28 21.5L28 27L32 37L29 38L24 29L19 38L16 37L20 27L20 21.5L12 20.5Z" fill="#fff"/>' + gloss('M8 22Q9 7 24 6Q39 7 40 22Q24 14 8 22Z', 0.6) }));
  K.def('cp-appearance', '#4aa3ef', () => K.get('personalize').fn());
  NS.shieldSvg = shield;
  void star;
})();
