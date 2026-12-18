/* ===========================================================
   iOS · extras —— 一组"轻量但像样"的系统应用（界面复刻学习作品，与 Apple 无关）
   邮件 mail · 健康 health · 股市 stocks · 翻译 translate · 语音备忘录 voice-memos · 提示 tips
   图书 books · 播客 podcasts · TV tv · 家庭 home · 查找 find-my · 快捷指令 shortcuts · 无边记 freeform · 密码 passwords
   一个 IIFE 一个应用；共享小工具挂在 NS.xtras（X）上。样式类名前缀：xt-（共享） x??-（各应用）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const X = NS.xtras = NS.xtras || {};
  const D = NS.sfDefine;

  /* ---------- 补充图标（24×24，SF Symbols 风格自绘） ---------- */
  D('paperplane', 's:M20.5 3.5 3.5 10.6l6.8 3 3 6.9zM20.5 3.5 10.3 13.6');
  D('xmark-bin', 'r:3,4,18,4,1.2|s:M4.6 8v10.4a2 2 0 0 0 2 2h10.8a2 2 0 0 0 2-2V8|s:M9.6 11.2l4.8 4.8M14.4 11.2l-4.8 4.8');
  D('archivebox', 'r:3,4,18,4,1.2|s:M4.6 8v10.4a2 2 0 0 0 2 2h10.8a2 2 0 0 0 2-2V8|s:M9.8 12.2h4.4');
  D('reply', 's:M9.8 5.2 3.6 10.6l6.2 5.4V12.8c4.6 0 8 1.4 10.6 5.4-.5-5.3-3.6-9.1-10.6-9.3z');
  D('cart-fill', 'f:M2 3.6h2.6c.5 0 .9.3 1 .8l.4 1.8h14.6c.6 0 1.1.6.9 1.2l-1.6 6.4c-.1.5-.5.8-1 .8H8l.4 1.6h10.4v1.8H7.6c-.5 0-.9-.3-1-.8L4 5.4H2z|C:8.6,19.8,1.6|C:17.2,19.8,1.6');
  D('megaphone-fill', 'f:M3.5 9.5c0-.8.7-1.5 1.5-1.5h3.5L17 3.5v16.5l-8.5-4.5H5c-.8 0-1.5-.7-1.5-1.5z|f:M7.6 15.8h2.6l1.4 4.4c.2.6-.3 1.3-1 1.3H9.4c-.5 0-.9-.3-1-.7z|s:M19.6 9.4a3.4 3.4 0 0 1 0 4.8');
  D('tray-fill', 'e:M6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5zM5.4 12.4h3.9a2.7 2.7 0 0 0 5.4 0h3.9L16.9 7H7.1z');
  D('line-3-decrease-circle', 'c:12,12,9.5|s:M7.4 9h9.2M9 12.2h6M10.6 15.4h2.8');
  D('line-3-decrease-circle-fill', 'C:12,12,10.5|k:M7.4 9h9.2M9 12.2h6M10.6 15.4h2.8');
  D('flame-fill', 'f:M12.2 2.4c.4 3.4 6 5.6 6 11.4a6.2 6.2 0 0 1-12.4 0c0-2.7 1.4-4.6 2.7-5.9.1 1.7.8 2.9 2 3.4.2-3.5 1.2-6.4 1.7-8.9z');
  D('bed-fill', 'f:M2.4 6h1.9v7.4h16.4c.5 0 .9.4.9.9V19h-1.9v-1.9H4.3V19H2.4z|C:7.6,10.4,2.1|f:M10.8 8.4h7.4a2.6 2.6 0 0 1 2.6 2.6v1.4H10.8z');
  D('figure-arms', 'C:12,4.3,2|s:M5 8.6l7 1.6 7-1.6M12 10.2v4.6M12 14.8l-2.6 6.2M12 14.8l2.6 6.2');
  D('ear', 's:M7.2 9.2a5.3 5.3 0 0 1 10.6 0c0 3.6-3.6 4.4-3.6 7.6a3.1 3.1 0 0 1-5.8 1.4|s:M10 9.6a2.2 2.2 0 0 1 4.3-.6');
  D('face-smiling', 'c:12,12,9.5|C:9,10,1.2|C:15,10,1.2|s:M8.4 14.2a4.6 4.6 0 0 0 7.2 0');
  D('leaf-fill', 'f:M20.5 3.5c-9.5-.5-16 3.5-16 10.5 0 1.6.4 3 1.2 4.1C7 13.6 10 10.6 14.6 8.6 11 11 8 14.4 6.5 19c1.3 1 3 1.5 4.9 1.5 6.6 0 9.6-6.6 9.1-17z');
  D('lungs-fill', 'f:M10.6 4v7l-1.7-1.2c-.6-.4-1.3-.4-1.9-.1C4.4 11.4 3 15.1 3 18.6c0 1.2.9 1.9 2 1.6l4.3-1.3c.9-.3 1.4-1 1.4-1.9v-5zM13.4 4v7l1.7-1.2c.6-.4 1.3-.4 1.9-.1 2.6 1.7 4 5.4 4 8.9 0 1.2-.9 1.9-2 1.6l-4.3-1.3c-.9-.3-1.4-1-1.4-1.9v-5z|s:M12 2.8v7.6');
  D('pills-fill', 'f:M8.4 3.8a4.4 4.4 0 0 1 6.2 6.2l-4.6 4.6a4.4 4.4 0 0 1-6.2-6.2z|k:M6.2 6.4l4.8 4.8|C:17.2,17.2,4.2');
  D('waveform', 's:M3.5 10.2v3.6M7 7.4v9.2M10.5 4v16M14 7.8v8.4M17.5 5.8v12.4M21 10.2v3.6');
  D('gobackward-15', 's:M12 3.6a8.4 8.4 0 1 1-8.4 8.4|f:M12.6 1.1v5L9 3.6z|t:12.2,15.6,7.6,700,15');
  D('goforward-15', 's:M12 3.6a8.4 8.4 0 1 0 8.4 8.4|f:M11.4 1.1v5L15 3.6z|t:11.8,15.6,7.6,700,15');
  D('slider-horizontal-3', 's:M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1|c:15,6.5,2|c:9,12,2|c:17,17.5,2');
  D('lightbulb', 's:M9.3 17.6h5.4M10.2 20.8h3.6M12 2.8a6.2 6.2 0 0 0-3.7 11.2c.6.5.9 1.1.9 1.9v1.7h5.6v-1.7c0-.8.3-1.4.9-1.9A6.2 6.2 0 0 0 12 2.8z');
  D('lightbulb-fill', 'f:M12 2.4a6.4 6.4 0 0 0-3.9 11.5c.6.5 1 1.1 1 1.9v.9h5.8v-.9c0-.8.4-1.4 1-1.9A6.4 6.4 0 0 0 12 2.4z|R:9.1,17.8,5.8,1.9,.95|R:10.1,20.5,3.8,1.7,.85');
  D('books-vertical', 'r:3.4,4.2,4.2,16,1|r:8.6,4.2,4.2,16,1|s:M14.2 5.4l3.9-1.1 3.6 14.6-3.9 1.1z');
  D('bag', 's:M5.2 8h13.6l-.9 12.4c-.1.9-.8 1.6-1.7 1.6H7.8c-.9 0-1.6-.7-1.7-1.6zM8.8 10.4V6.6a3.2 3.2 0 0 1 6.4 0v3.8');
  D('headphones', 's:M4 15.5V12a8 8 0 0 1 16 0v3.5|R:3.2,13.2,4.6,7.6,2|R:16.2,13.2,4.6,7.6,2');
  D('antenna-radiowaves', 'C:12,10.6,2|s:M12 12.6V21M8.6 7.2a4.8 4.8 0 0 0 0 6.8M15.4 7.2a4.8 4.8 0 0 1 0 6.8M5.8 4.4a8.8 8.8 0 0 0 0 12.4M18.2 4.4a8.8 8.8 0 0 1 0 12.4');
  D('square-stack-fill', 'R:3.5,7.6,17,13,3|s:M6 5h12M8.5 2.6h7');
  D('tv', 'r:2.4,4.4,19.2,13.2,2.4|s:M8 20.6h8');
  D('play-rectangle-fill', 'e:M5.4 4.4h13.2a3 3 0 0 1 3 3v9.2a3 3 0 0 1-3 3H5.4a3 3 0 0 1-3-3V7.4a3 3 0 0 1 3-3zM10.2 9v6l5-3z');
  D('thermometer', 's:M9.8 4.6a2.2 2.2 0 0 1 4.4 0v9.1a4.2 4.2 0 1 1-4.4 0z|C:12,16.9,1.9|s:M12 9v7.5');
  D('fan-fill', 'C:12,12,1.7|f:M11.2 10.3C10.6 7.6 11 4 13.6 3.4c2.4-.5 3.3 2.4 1.5 4.3-1 1.1-2.4 2-3.9 2.6zM13.7 11.2c2.7-.6 6.3-.2 6.9 2.4.5 2.4-2.4 3.3-4.3 1.5-1.1-1-2-2.4-2.6-3.9zM12.8 13.7c.6 2.7.2 6.3-2.4 6.9-2.4.5-3.3-2.4-1.5-4.3 1-1.1 2.4-2 3.9-2.6zM10.3 12.8c-2.7.6-6.3.2-6.9-2.4-.5-2.4 2.4-3.3 4.3-1.5 1.1 1 2 2.4 2.6 3.9z');
  D('snowflake', 's:M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.6 4.4 12 6.2l2.4-1.8M9.6 19.6 12 17.8l2.4 1.8');
  D('blinds', 'r:4,3.5,16,17,1.6|s:M4 7.6h16M4 11.4h16M4 15.2h16M12 15.2v3.4');
  D('poweroutlet', 'r:4.5,4.5,15,15,4|s:M9.6 9.2v2.8M14.4 9.2v2.8M10.6 15.2h2.8');
  D('hifispeaker-fill', 'R:6.2,2.4,11.6,19.2,3.2|K:12,15.2,2.8|K:12,7.4,1.4');
  D('drop-fill', 'f:M12 2.8c3.2 4.2 6.2 7.8 6.2 11.6a6.2 6.2 0 0 1-12.4 0c0-3.8 3-7.4 6.2-11.6z');
  D('iphone', 'r:6.4,2.4,11.2,19.2,2.6|s:M10.6 5.1h2.8');
  D('ipad', 'r:4,2.6,16,18.8,2.2|C:12,18.9,.7');
  D('laptop', 'r:4.6,5,14.8,10,1.4|s:M2.4 18.2h19.2');
  D('applewatch', 'r:6.4,6.2,11.2,11.6,3|s:M8.6 6.2 9 2.8h6l.4 3.4M8.6 17.8l.4 3.4h6l.4-3.4');
  D('airtag', 'c:12,12,8.4|c:12,12,4.4');
  D('person-2', 'c:9,7.6,3.3|s:M3 19.6c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6M16.4 4.6a3 3 0 0 1 0 5.9M17.6 14.2c2.2.5 3.6 2.4 3.6 5');
  D('circle-grid-fill', 'C:7.4,7.4,3.4|C:16.6,7.4,3.4|C:7.4,16.6,3.4|C:16.6,16.6,3.4');
  D('devices', 'r:2.4,5,12.4,8.6,1.2|s:M1.4 16.6h11|r:16.2,7.4,5.6,12,1.6');
  D('note-text', 'r:4,4,16,16,2.2|s:M8 9.2h8M8 12.8h8M8 16.4h4.6');
  D('shapes', 'c:9,9,5|r:11.2,11.2,9.2,9.2,1.6');
  D('arrow-uturn-left', 's:M8.6 4.6 4 9.2l4.6 4.6M4 9.2h10.4a5.4 5.4 0 0 1 0 10.8H11');
  D('key-fill', 'C:7.6,12,4.8|K:6.2,12,1.5|f:M11 10.5h9.2l1.4 1.5-1.4 1.5h-1.6l-1.2 1.2-1.3-1.2-1.3 1.2-1.3-1.2H11z');
  D('passkey', 'C:9,7.4,3.6|f:M2.4 19.2c0-3.3 2.9-5.6 6.6-5.6 1.4 0 2.6.3 3.7.9v5.4H3.1c-.4 0-.7-.3-.7-.7z|c:17.6,11.6,2.3|s:M17.6 13.9v7.2M17.6 18.4h1.9');
  D('lock-clock', 'R:3.2,10.2,12.6,10,2.4|s:M6.3 10.2V7.9a3.2 3.2 0 0 1 6.4 0v2.3|C:17.4,16.4,4.8|k:M17.4 14v2.6l1.6 1');
  D('shield-exclaim', 'f:M12 2.4 4.2 5.4v6.1c0 5 3.3 8.8 7.8 10.1 4.5-1.3 7.8-5.1 7.8-10.1V5.4z|k:M12 7.6v5.6|K:12,16.4,1.25');
  D('bubbles-2', 's:M3.6 5.6a2.2 2.2 0 0 1 2.2-2.2h7.8a2.2 2.2 0 0 1 2.2 2.2v4.8a2.2 2.2 0 0 1-2.2 2.2H9.2l-3.4 2.6v-2.6a2.2 2.2 0 0 1-2.2-2.2z|s:M18.4 8.2h.2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-.4v2.6L15 17h-3.6a2 2 0 0 1-2-2v-.4');
  D('doc-on-doc', 'r:8.2,6.8,11.6,14.4,2|s:M15.8 6.8V4.9a2 2 0 0 0-2-2H6.2a2 2 0 0 0-2 2v10.2a2 2 0 0 0 2 2h2');
  D('expand', 's:M4.4 9.6V4.4h5.2M4.4 4.4l5.8 5.8M19.6 14.4v5.2h-5.2M19.6 19.6l-5.8-5.8');
  D('chart-line', 's:M3.5 18.5l5.5-6 4 3.5 7.5-9');
  D('car-side', 's:M3 15.5v-3.2l2.2-4.6c.3-.6.9-1 1.6-1h10.4c.7 0 1.3.4 1.6 1l2.2 4.6v3.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3.4 12h17.2|C:7.4,16.6,1.8|C:16.6,16.6,1.8');
  D('nosign', 'c:12,12,9|s:M5.6 5.6l12.8 12.8');

  /* ---------- 小工具 ---------- */
  X.rng = seed => U.rng(NS.hash(seed));
  X.fmt = (n, d) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  X.ago = min => Date.now() - min * 60000;
  /* 头像：人名用灰色渐变 + 末字；机构用彩色底 + 首字 */
  X.av = function (name, size, color) {
    if (!color) return NS.avatarHTML(name, size);
    const ch = String(name || '?').trim()[0];
    return '<div class="ios-avatar" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.44) + 'px;background:' + color + '">' + U.esc(ch) + '</div>';
  };
  /* 折线：返回 { d, area, pts, min, max, y(v) } */
  X.line = function (vals, w, h, o) {
    o = o || {};
    const pt = o.padT || 0, pb = o.padB || 0;
    let min = o.min != null ? o.min : Math.min.apply(null, vals), max = o.max != null ? o.max : Math.max.apply(null, vals);
    if (max - min < 1e-9) { max += 1; min -= 1; }
    const n = o.n || vals.length;
    const y = v => pt + (1 - (v - min) / (max - min)) * (h - pt - pb);
    const pts = vals.map((v, i) => [n > 1 ? i / (n - 1) * w : 0, y(v)]);
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    const last = pts[pts.length - 1];
    return { d, area: d + 'L' + last[0].toFixed(1) + ' ' + h + 'L0 ' + h + 'Z', pts, min, max, y };
  };
  /* 活动三环 */
  X.RING_C = [['#fa114f', '#ff5c8a'], ['#92e82a', '#c5ff4a'], ['#1eeaef', '#8afcff']];
  X.rings = function (vals, size, o) {
    o = o || {};
    const sw = size * (o.sw || 0.118), gap = size * 0.014;
    let s = '';
    vals.forEach((v, i) => {
      const r = size / 2 - sw / 2 - i * (sw + gap), C = 2 * Math.PI * r, col = X.RING_C[i];
      const f = Math.max(0.001, Math.min(0.999, v));
      s += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r.toFixed(2) + '" fill="none" stroke="' + col[0] + '" stroke-opacity="' + (o.track || 0.22) + '" stroke-width="' + sw.toFixed(2) + '"/>' +
        '<circle class="xt-ring-arc" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r.toFixed(2) + '" fill="none" stroke="' + col[0] + '" stroke-width="' + sw.toFixed(2) + '" stroke-linecap="round" stroke-dasharray="' + (C * f).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>';
    });
    return '<svg class="xt-rings" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' + s + '</svg>';
  };
  /* 自绘封面（图书/播客/TV）：o = { t, a, c:[色1, 色2], k: 样式 0-5, fg, shape:'book'|'sq'|'wide'|'poster' } */
  X.cover = function (o) {
    const k = (o.k || 0) % 6;
    const deco = [
      '<i class="xt-cv-sun"></i>',
      '<i class="xt-cv-stripes"></i>',
      '<svg class="xt-cv-mtn" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 60V42l20-22 14 15 22-25 20 22 24-14v42z" fill="currentColor" opacity=".55"/><path d="M0 60V50l26-16 18 12 24-18 32 20v12z" fill="currentColor"/></svg>',
      '<i class="xt-cv-frame"></i>',
      '<svg class="xt-cv-wave" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 14c12-8 25-8 37 0s25 8 37 0 19-6 26-4V40H0z" fill="currentColor" opacity=".45"/><path d="M0 26c14-8 28-8 42 0s28 8 42 0c6-3 11-4 16-3V40H0z" fill="currentColor"/></svg>',
      '<i class="xt-cv-dots"></i>'
    ][k];
    const st = '--ios-xc1:' + o.c[0] + ';--ios-xc2:' + (o.c[1] || o.c[0]) + ';--ios-xfg:' + (o.fg || '#fff');
    return '<div class="xt-cv xt-cv-' + (o.shape || 'book') + ' xt-cv-k' + k + '" style="' + st + '">' + deco +
      '<div class="xt-cv-txt"><b>' + U.esc(o.t) + '</b>' + (o.a ? '<span>' + U.esc(o.a) + '</span>' : '') + '</div></div>';
  };
  /* 大标题右侧附件（头像等） */
  X.ltAcc = function (page, html) {
    const lt = U.q('.ios-large-title', page.el);
    if (!lt) return null;
    lt.classList.add('xt-lt');
    const a = U.h('<span class="xt-lt-acc">' + html + '</span>');
    lt.appendChild(a);
    return a;
  };
  /* 无动画压栈（外壳的 push({animated:false}) 不会隐藏下面那页，导航栏会透上来） */
  X.pushNow = function (nav, spec) {
    const prev = nav.top, p = nav.push(spec, { animated: false });
    if (prev) prev.el.classList.add('pg-hidden');
    return p;
  };
  /* 卡片式模态（外壳已负责状态栏变白） */
  X.sheet = (api, o) => api.ui.sheet(o);
  /* 底部工具栏 */
  X.toolbar = function (page, html) {
    page.el.classList.add('xt-has-tb');
    const tb = U.h('<div class="xt-tb"><div class="xt-tb-bg"></div><div class="xt-tb-in">' + html + '</div></div>');
    page.el.appendChild(tb);
    return tb;
  };
  X.tbBtn = (icon, id, o) => '<button class="ios-btn xt-tb-btn" data-act="' + id + '">' + NS.sf(icon, Object.assign({ size: 25, weight: 1.8 }, o || {})) + '</button>';
  /* 面容 ID 验证（模拟约 1 秒） */
  X.faceid = function (api) {
    return new Promise(res => {
      const host = api.sys.apps.get(api.id);
      const el = U.h('<div class="xt-fid"><div class="xt-fid-box"><span class="xt-fid-face">' + NS.sf('faceid', { size: 64, weight: 1.5 }) + '</span>' +
        '<span class="xt-fid-ok">' + NS.sf('checkmark-circle', { size: 64, weight: 1.5 }) + '</span><b>面容 ID</b></div></div>');
      (host ? host.el : api.sys.device).appendChild(el);
      api.timeout(() => el.classList.add('ok'), 720);
      api.timeout(() => { el.classList.add('out'); api.timeout(() => el.remove(), 260); res(true); }, 1120);
    });
  };
  /* 列表行左右滑动操作：row 里需要有 .xt-sw-c（内容层）
     o = { right:[{ text, icon, color, onTap }], left:[…], group:{}, fullRight, fullLeft } */
  X.swipe = function (api, row, o) {
    const c = U.q('.xt-sw-c', row);
    const R = o.right || [], L = o.left || [];
    const btn = (b, i, s) => '<button class="xt-sw-b" data-s="' + s + '" data-i="' + i + '" style="background:' + b.color + '">' +
      (b.icon ? NS.sf(b.icon, { size: 21, color: '#fff', weight: 2 }) : '') + '<span>' + U.esc(b.text) + '</span></button>';
    row.classList.add('xt-sw');
    row.insertAdjacentHTML('afterbegin', '<div class="xt-sw-r">' + R.map((b, i) => btn(b, i, 'r')).join('') + '</div><div class="xt-sw-l">' + L.map((b, i) => btn(b, i, 'l')).join('') + '</div>');
    const rEl = U.q('.xt-sw-r', row), lEl = U.q('.xt-sw-l', row);
    const BW = 74, RW = R.length * BW, LW = L.length * BW;
    const g = o.group || {};
    let x = 0, anim = null;
    function set(nx) {
      x = nx; c.style.transform = nx ? 'translate3d(' + nx + 'px,0,0)' : '';
      rEl.style.width = Math.max(0, -nx) + 'px'; lEl.style.width = Math.max(0, nx) + 'px';
    }
    const ctl = { close: () => to(0), get open() { return x !== 0; } };
    function to(nx, v) {
      if (anim) anim.stop();
      anim = NS.spring({ from: x, to: nx, velocity: v || 0, response: 0.36, damping: 1, onUpdate: set });
      if (nx) g.cur = ctl; else if (g.cur === ctl) g.cur = null;
    }
    function fire(s, i) { const b = (s === 'r' ? R : L)[i]; if (b && b.onTap) b.onTap(); }
    api.pan(row, {
      axis: 'x',
      filter: (e, p) => p.sx > 26,
      start() { if (g.cur && g.cur !== ctl) g.cur.close(); if (anim) anim.stop(); this.x0 = x; },
      move(p) {
        let nx = this.x0 + p.dx;
        if (!LW) nx = Math.min(0, nx);
        if (!RW) nx = Math.max(0, nx);
        set(nx);
      },
      end(p) {
        const W = row.offsetWidth;
        if (x < 0) {
          if (o.fullRight && x < -W * 0.6) { to(0); fire('r', R.length - 1); return; }
          to(x < -RW / 2 || p.vx < -500 ? -RW : 0, p.vx);
        } else if (x > 0) {
          if (o.fullLeft && x > W * 0.5) { to(0); fire('l', 0); return; }
          to(x > LW / 2 || p.vx > 500 ? LW : 0, p.vx);
        }
      }
    });
    row.addEventListener('click', e => {
      const b = e.target.closest('.xt-sw-b');
      if (b) { e.stopPropagation(); set(0); if (g.cur === ctl) g.cur = null; fire(b.getAttribute('data-s'), +b.getAttribute('data-i')); return; }
      if (x !== 0) { e.stopPropagation(); e.preventDefault(); to(0); }
    }, true);
    return ctl;
  };
})();

/* ===========================================================
   邮件 mail（iOS 18.2：分类收件箱、阅读页、撰写卡片、左右滑动操作）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const ME = { name: '林小满', em: 'xiaoman.lin@icloud.example' };
  const SIG = '\n\n从我的 iPhone 发送';
  const CATS = [
    { id: 'primary', t: '主要', ic: 'person-fill', c: '#0a84ff' },
    { id: 'trans', t: '交易', ic: 'cart-fill', c: '#30b94d' },
    { id: 'updates', t: '更新', ic: 'message-fill', c: '#5e5ce6' },
    { id: 'promo', t: '推广', ic: 'megaphone-fill', c: '#ff2d55' },
    { id: 'all', t: '全部邮件', ic: 'tray-fill', c: '#8e8e93' }
  ];
  const BOX = { all: '所有收件箱', inbox: '收件箱', vip: 'VIP', flagged: '已标记', unread: '未读', today: '今天', drafts: '草稿', sent: '已发送', junk: '垃圾邮件', trash: '废纸篓', archive: '归档' };
  const BOX_IC = { all: 'tray', inbox: 'tray', vip: 'star', flagged: 'flag', unread: 'envelope', today: 'calendar', drafts: 'doc', sent: 'paperplane', junk: 'xmark-bin', trash: 'trash', archive: 'archivebox' };
  const H = 60, DAY = 1440;
  // [id, 文件夹, 分类, 对方, 邮箱, 机构底色, VIP, 主题, 正文段落, 几分钟前, 未读, 旗标]
  const SEED = [
    ['p1', 'inbox', 'primary', '周以宁', 'yining.zhou@mail.example', '', 1, '周六去西山吗？', ['小满：', '这周六天气预报是大晴天，我们几个打算去西山走一走，早上 8 点在地铁站 B 口集合，中午在山顶野餐。', '你要是来的话记得带水和防晒，我多准备了一副登山杖可以借你。周四之前回我一下就好～', '以宁'], 18, 1, 0],
    ['t1', 'inbox', 'trans', '青柠超市', 'service@qingning.example', '#2fb36b', 0, '您的订单已发货', ['尊敬的会员 林小满：', '您的订单 2026111804 已由顺达快递发出，运单号 SD7712 0938 5521，预计 11 月 20 日送达。', '商品清单：有机牛奶 ×2、全麦面包 ×1、草莓 500g ×1。', '如有疑问，请在 App 内联系在线客服。感谢您的支持！'], 42, 1, 0],
    ['p2', 'inbox', 'primary', '陈默', 'mo.chen@work.example', '', 0, '周报模板更新（下周起执行）', ['各位好，', '从下周一开始，周报统一改用新模板。新模板把“本周进展”“下周计划”“风险与求助”分成了三栏，请大家重点填写第三栏，方便尽早协调资源。', '模板已经放在共享文件夹“团队资料 / 模板”里，有问题随时找我。', '谢谢！', '陈默'], 95, 1, 0],
    ['u1', 'inbox', 'updates', '云笔记', 'hello@yunbiji.example', '#f5a623', 0, '你的每周回顾已生成', ['嗨，林小满：', '过去 7 天你一共创建了 12 篇笔记、完成了 9 项待办，比上周多了 3 项，继续保持！', '本周最常用的标签是 #读书 和 #旅行。点按查看完整回顾，或在设置中关闭每周提醒。'], 3 * H, 1, 0],
    ['r1', 'inbox', 'promo', '果然咖啡', 'news@guoran.example', '#8b5a3c', 0, '本周限定：第二杯半价 ☕', ['天气转凉，来一杯热拿铁吧！', '11 月 18 日至 24 日，全国门店第二杯半价，会员下单再送一份黄油曲奇。', '新品“桂花燕麦拿铁”同步上市，限时供应，售完即止。'], 5 * H, 1, 0],
    ['p3', 'inbox', 'primary', '妈妈', 'mama@home.example', '', 1, '照片收到了吗', ['满满：', '国庆拍的全家福我都发到你邮箱了，一共 36 张，你挑几张好的发给你小姨。', '这周末回家吃饭吗？你爸说想吃你上次做的番茄牛腩，我把菜都买好了。', '天冷了，记得多穿点。', '妈妈'], DAY + 2 * H, 0, 0],
    ['t2', 'inbox', 'trans', '远行旅行', 'trip@yuanxing.example', '#0a84ff', 0, '行程确认：上海 → 成都 11 月 28 日', ['林小满 您好，您的机票已出票：', '11 月 28 日（周五）上海虹桥 T2 08:35 → 成都天府 T1 11:40，经济舱 32C。', '请于起飞前 45 分钟完成值机，携带有效身份证件。祝您旅途愉快！'], DAY + 6 * H, 0, 0],
    ['u2', 'inbox', 'updates', '栖木社区', 'notice@qimu.example', '#6b8e5a', 0, '你的帖子有 3 条新回复', ['你在“周末去哪儿”版块发布的《城市周边徒步路线整理》收到了 3 条新回复和 12 个赞。', '最新回复：“西山那条线秋天真的很美，补充一个停车点……”'], DAY + 9 * H, 0, 0],
    ['p4', 'inbox', 'primary', '林知夏', 'zhixia.lin@mail.example', '', 0, '读书会 · 十一月书单', ['大家好！', '十一月的读书会定在 11 月 29 日（周六）下午三点，地点还是老地方——街角那家有猫的咖啡馆。', '这个月我们读《云上的灯塔》，篇幅不长，两个周末就能读完。读完可以想一想：主人公为什么最后选择留下？', '到时见～', '知夏'], 2 * DAY + 5 * H, 0, 0],
    ['r2', 'inbox', 'promo', '漫步运动', 'club@manbu.example', '#ff6b35', 0, '冬季跑鞋上新，会员享 8 折', ['新一季缓震跑鞋到店，轻至 220 克。', '会员专享 8 折，满 499 元包邮，支持 30 天无理由退换。'], 2 * DAY + 8 * H, 0, 0],
    ['t3', 'inbox', 'trans', '星河银行', 'bill@xinghe.example', '#c8102e', 0, '您的 10 月电子账单已出', ['尊敬的林小满：', '您尾号 6721 的信用卡 10 月账单已生成，本期应还金额 ¥2,316.40，最后还款日 11 月 25 日。', '温馨提示：本邮件由系统自动发送，请勿直接回复。'], 3 * DAY + 2 * H, 0, 0],
    ['p5', 'inbox', 'primary', '唐果', 'guo.tang@mail.example', '', 0, '毕业照修好了！', ['小满，毕业照终于修好了，原图和精修版都打包放在网盘里了，提取码 8m2k。', '你那张跳起来的抓拍我特别喜欢，已经设成我的桌面了哈哈。', '有空一起吃饭呀！'], 4 * DAY, 0, 1],
    ['u3', 'inbox', 'updates', '小鹿课堂', 'class@xiaolu.example', '#af52de', 0, '第 8 讲《用数据讲故事》已上线', ['你订阅的课程《写给所有人的数据分析》更新了第 8 讲。', '本讲时长 24 分钟，配套练习已同步到学习页。'], 5 * DAY, 0, 0],
    ['r3', 'inbox', 'promo', '拾光书店', 'vip@shiguang.example', '#d4a017', 0, '会员日 · 满 100 减 30', ['每月 20 日是拾光会员日。', '全场图书满 100 减 30，文创满 200 减 50，可与积分抵扣同享。'], 6 * DAY, 0, 0],
    ['j1', 'junk', 'primary', '幸运大转盘', 'prize@lucky.example', '#ff9500', 0, '恭喜！您已被选中领取免费大奖', ['尊敬的用户，您的邮箱在本月抽奖中被系统选中！', '请在 24 小时内点击链接并填写银行卡信息以领取奖品。'], DAY + 4 * H, 1, 0],
    ['j2', 'junk', 'primary', '财务部', 'hr-notice@caiwu.example', '#8e8e93', 0, '关于发放年终补贴的通知（请尽快填写）', ['各位员工：', '请于今日下班前打开附件填写个人账户与密码，逾期视为自动放弃。'], 3 * DAY, 1, 0],
    ['s1', 'sent', 'primary', '陈默', 'mo.chen@work.example', '', 0, 'Re: 项目排期', ['好的，我这边周三前把接口文档整理完发你。', '小满'], DAY + 3 * H, 0, 0],
    ['s2', 'sent', 'primary', '妈妈', 'mama@home.example', '', 0, '周末回家', ['妈，我周六中午到，想吃红烧排骨～'], 3 * DAY + 4 * H, 0, 0],
    ['a1', 'archive', 'primary', '物业服务中心', 'wuye@garden.example', '#5ac8fa', 0, '11 月 12 日停水通知', ['因管道检修，11 月 12 日 9:00–15:00 小区 3 号楼停水，请提前储水。'], 8 * DAY, 0, 0],
    ['x1', 'trash', 'promo', '优选外卖', 'promo@youxuan.example', '#ffcc00', 0, '你有一张 15 元红包即将过期', ['红包将于今晚 24:00 过期，快去下单吧。'], 9 * DAY, 0, 0]
  ];
  const isOut = m => m.fo === 'sent' || m.fo === 'drafts';
  const isToday = ts => new Date(ts).toDateString() === new Date().toDateString();
  const inBox = (m, b) => b === 'unread' ? m.fo === 'inbox' && m.u : b === 'today' ? m.fo === 'inbox' && isToday(m.ts) : b === 'all' || b === 'inbox' ? m.fo === 'inbox' : b === 'vip' ? m.fo === 'inbox' && m.vip : b === 'flagged' ? m.f && m.fo !== 'trash' : m.fo === b;
  const preview = m => m.body.join(' ').replace(/\s+/g, ' ').slice(0, 140);
  function when(ts, full) {
    const r = NS.relTime(ts), d = new Date(ts), hm = U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    if (!full) return r;
    return r === hm ? '今天 ' + hm : r + ' ' + hm;
  }
  function rowHTML(m, avatars) {
    const out = isOut(m), who = m.from || '无收件人';
    return '<div class="xml-row' + (m.u ? ' unread' : '') + (avatars ? ' has-av' : '') + '" data-id="' + m.id + '"><div class="xt-sw-c xml-rc">' +
      '<span class="xml-dot"></span>' + (avatars ? '<div class="xml-av">' + X.av(who, 40, out ? '' : m.col) + '</div>' : '') +
      '<div class="xml-main"><div class="xml-l1">' + (m.vip && !out ? '<span class="xml-vip">' + NS.sf('star-fill', { size: 13 }) + '</span>' : '') +
      '<b>' + U.esc(who) + '</b>' + (m.f ? '<span class="xml-flag">' + NS.sf('flag-fill', { size: 13 }) + '</span>' : '') +
      '<span class="xml-time">' + when(m.ts) + '</span><span class="xml-chev">' + NS.sf('chevron-right', { size: 12, weight: 2.8 }) + '</span></div>' +
      '<div class="xml-sub">' + (m.fo === 'drafts' ? '<em>草稿</em> ' : '') + U.esc(m.sub || '（无主题）') + '</div><div class="xml-prev">' + U.esc(preview(m) || '此邮件没有内容。') + '</div></div></div></div>';
  }

  NS.defineApp({
    id: 'mail', name: '邮件', icon: 'mail', category: 'productivity',
    shortcuts: [{ title: '新邮件', icon: 'compose', action: 'compose' }, { title: '搜索', icon: 'magnifyingglass', action: 'search' }, { title: 'VIP', icon: 'star', action: 'vip' }],
    render(view, api) {
      const ui = api.ui;
      const st0 = api.store.get('st', {});
      let msgs = SEED.map(a => ({ id: a[0], fo: a[1], cat: a[2], from: a[3], em: a[4], col: a[5], vip: !!a[6], sub: a[7], body: a[8], ts: X.ago(a[9]), u: !!a[10], f: !!a[11] }))
        .concat(api.store.get('extra', []));
      msgs.forEach(m => { if (!m.mine && st0[m.id]) Object.assign(m, st0[m.id]); });
      let showAv = api.store.get('avatars', true), showCats = api.store.get('cats', true);
      let sending = false;
      const bars = [];
      function persist() {
        const st = {};
        msgs.forEach(m => { if (!m.mine) st[m.id] = { u: m.u, f: m.f, fo: m.fo }; });
        api.store.set('st', st);
        api.store.set('extra', msgs.filter(m => m.mine));
      }
      const byId = id => msgs.find(m => m.id === id);
      const unread = b => msgs.filter(m => inBox(m, b) && m.u).length;
      const count = b => (b === 'drafts' || b === 'flagged') ? msgs.filter(m => inBox(m, b)).length : b === 'sent' || b === 'archive' || b === 'trash' ? 0 : unread(b);
      function paintBars() {
        bars.forEach(b => {
          if (!b.el.isConnected) return;
          const st = U.q('.xml-st', b.el), n = unread(b.box || 'inbox');
          if (sending) st.innerHTML = '<b>正在发送…</b><i class="xml-prog"><i></i></i>';
          else if (b.filter && b.filter()) st.innerHTML = '<b>过滤条件：</b><span class="xml-tint">未读</span>';
          else st.innerHTML = '<b>刚刚更新</b>' + (n ? '<span>' + n + ' 封未读邮件</span>' : '');
        });
      }
      function repaint() { const t = nav.top; if (t && t.repaint) t.repaint(); paintBars(); }
      function move(m, fo) { m.fo = fo; if (fo === 'trash' || fo === 'archive') m.u = false; persist(); }
      function bindTb(tb, box, filter) {
        bars.push({ el: tb, box, filter });
        U.on(tb, 'click', '[data-act=compose]', () => compose());
        paintBars();
      }

      /* ---------- 邮箱列表 ---------- */
      function rootSpec() {
        let editing = false;
        return {
          title: '邮箱', large: true, bg: 'grouped', cls: 'xml-root',
          right: [{ text: '编辑', onTap: (e, el) => { editing = !editing; el.textContent = editing ? '完成' : '编辑'; el.classList.toggle('is-bold', editing); nav.stack[0].repaint(); } }],
          render(el, page) {
            page.repaint = () => {
              el.innerHTML = '';
              const r = (b, t) => ({ title: t || BOX[b], icon: { sf: BOX_IC[b], weight: 1.7 }, iconSize: 30, value: count(b) ? String(count(b)) : '', chevron: true, cls: 'xml-mb', onTap: () => { if (!editing) nav.push(boxSpec(b)); } });
              const SMART = ['all', 'inbox', 'vip', 'flagged', 'unread', 'today'];
              let shown = api.store.get('smart', ['all', 'inbox', 'vip', 'flagged']);
              const smartRow = b => {
                const row = r(b, b === 'inbox' ? 'iCloud' : null);
                if (b === 'vip' && !editing) row.info = vipInfo;
                if (!editing) return row;
                const on = shown.includes(b);
                return { title: row.title, icon: { html: '<span class="xml-chk' + (on ? ' on' : '') + '">' + NS.sf(on ? 'checkmark-circle-fill' : 'circle', { size: 24, weight: 1.4 }) + '</span>' }, iconSize: 26,
                  onTap: () => { shown = on ? shown.filter(x => x !== b) : SMART.filter(x => x === b || shown.includes(x)); api.store.set('smart', shown); page.repaint(); } };
              };
              const vipInfo = () => api.alert({ title: 'VIP', message: msgs.filter(m => m.vip).map(m => m.from).filter((v, i, a) => a.indexOf(v) === i).join('、') + '\n来自 VIP 的邮件会显示在 VIP 邮箱中。' });
              ui.list(el, [
                { rows: (editing ? SMART : SMART.filter(b => shown.includes(b))).map(smartRow), footer: editing ? '选择要显示在“邮箱”列表中的智能邮箱。' : '' },
                { header: '<span class="xml-sec">iCloud' + NS.sf('chevron-down', { size: 15, weight: 2.6 }) + '</span>', headerHTML: true, rows: ['inbox', 'drafts', 'sent', 'junk', 'trash', 'archive'].map(b => r(b)) }
              ]);
            };
            page.repaint();
            bindTb(X.toolbar(page, '<span class="xt-tb-sp"></span><div class="xml-st"></div>' + X.tbBtn('compose', 'compose')), 'inbox');
          },
          onShow(page) { if (page.repaint) page.repaint(); paintBars(); }
        };
      }

      /* ---------- 邮件列表（收件箱等） ---------- */
      function boxSpec(box) {
        const catBox = box === 'inbox' || box === 'all';
        let cat = 'primary', onlyUnread = false, q = '';
        const hasCats = () => showCats && catBox;
        const group = {};
        let listEl = null, catsEl = null;
        function visible() {
          let a = msgs.filter(m => inBox(m, box));
          if (hasCats() && cat !== 'all') a = a.filter(m => m.cat === cat);
          if (onlyUnread) a = a.filter(m => m.u);
          if (q) { const k = q.toLowerCase(); a = a.filter(m => (m.from + m.sub + m.body.join('')).toLowerCase().includes(k)); }
          return a.sort((x, y) => y.ts - x.ts);
        }
        function paint() {
          if (!listEl) return;
          catsEl.style.display = hasCats() ? '' : 'none';
          catsEl.firstElementChild.innerHTML = CATS.map(c => '<button class="xml-cat' + (c.id === cat ? ' on' : '') + '" data-c="' + c.id + '" style="--ios-xcc:' + c.c + '">' +
            NS.sf(c.ic, { size: 18 }) + '<span>' + c.t + '</span></button>').join('');
          const a = visible();
          listEl.innerHTML = a.length ? a.map(m => rowHTML(m, showAv)).join('') :
            '<div class="xml-empty">' + (q ? '无结果' : onlyUnread ? '没有未读邮件' : '无邮件') + '</div>';
          U.qa('.xml-row', listEl).forEach(r => {
            const m = byId(r.getAttribute('data-id'));
            const del = box !== 'inbox' && box !== 'all' && box !== 'vip' && box !== 'flagged';
            X.swipe(api, r, {
              group, fullRight: true, fullLeft: true,
              left: [{ text: m.u ? '已读' : '未读', icon: m.u ? 'envelope' : 'envelope-fill', color: '#0a84ff', onTap: () => { m.u = !m.u; persist(); paint(); } }],
              right: [
                { text: '更多', icon: 'ellipsis-circle', color: '#8e8e93', onTap: () => more(m, paint) },
                { text: m.f ? '取消旗标' : '旗标', icon: 'flag-fill', color: '#ff9500', onTap: () => { m.f = !m.f; persist(); paint(); } },
                del ? { text: '废纸篓', icon: 'trash-fill', color: '#ff3b30', onTap: () => { if (box === 'trash') msgs = msgs.filter(x => x !== m); else move(m, 'trash'); persist(); paint(); } }
                  : { text: '归档', icon: 'archivebox', color: '#af52de', onTap: () => { move(m, 'archive'); paint(); } }
              ]
            });
          });
          paintBars();
        }
        return {
          title: BOX[box], large: true, bg: 'plain', cls: 'xml-box',
          search: { placeholder: '搜索', onInput: v => { q = v; paint(); } },
          right: [{ icon: 'ellipsis-circle', onTap: (e, el) => api.sheet({ menu: true, anchor: el, items: [
            catBox ? { text: '类别', icon: 'square-grid-2x2', checked: showCats, onTap: () => { showCats = true; api.store.set('cats', true); paint(); } } : null,
            catBox ? { text: '列表视图', icon: 'list-bullet', checked: !showCats, onTap: () => { showCats = false; api.store.set('cats', false); paint(); } } : null,
            { text: '显示联系人照片', icon: 'person-circle', checked: showAv, sep: catBox, onTap: () => { showAv = !showAv; api.store.set('avatars', showAv); paint(); } },
            { text: '全部标为已读', icon: 'envelope', sep: true, onTap: () => { visible().forEach(m => { m.u = false; }); persist(); paint(); } }
          ].filter(Boolean) }) }],
          render(el, page) {
            el.innerHTML = '<div class="xml-cats ios-hscroll"><div class="xml-cats-in"></div></div><div class="xml-list"></div>';
            catsEl = U.q('.xml-cats', el); listEl = U.q('.xml-list', el);
            U.on(catsEl, 'click', '.xml-cat', (e, b) => { cat = b.getAttribute('data-c'); paint(); page.scroll.scrollTop = 0; NS.haptic(4); });
            listEl.addEventListener('click', e => {
              const r = e.target.closest('.xml-row');
              if (r && !e.target.closest('.xt-sw-b')) openMsg(byId(r.getAttribute('data-id')), visible());
            });
            const tb = X.toolbar(page, X.tbBtn('line-3-decrease-circle', 'filter') + '<div class="xml-st"></div>' + X.tbBtn('compose', 'compose'));
            U.on(tb, 'click', '[data-act=filter]', (e, b) => {
              onlyUnread = !onlyUnread;
              b.innerHTML = NS.sf(onlyUnread ? 'line-3-decrease-circle-fill' : 'line-3-decrease-circle', { size: 25, weight: 1.8, knock: 'var(--ios-bg)' });
              b.classList.toggle('xml-fon', onlyUnread);
              paint();
            });
            bindTb(tb, box === 'all' ? 'inbox' : box, () => onlyUnread);
            page.repaint = paint;
            page.focusSearch = () => page.searchBar && page.searchBar.input.focus();
            paint();
          },
          onShow() { paint(); }
        };
      }
      function more(m, after) {
        const done = () => { if (after) after(); paintBars(); };
        api.sheet({ title: m.sub, items: [
          { text: '回复', onTap: () => reply(m) },
          { text: '转发', onTap: () => reply(m, true) },
          { text: m.u ? '标记为已读' : '标记为未读', onTap: () => { m.u = !m.u; persist(); done(); } },
          { text: '移到垃圾邮件', onTap: () => { move(m, 'junk'); done(); } },
          { text: '移到废纸篓', style: 'destructive', onTap: () => { move(m, 'trash'); done(); } }
        ] });
      }

      /* ---------- 阅读 ---------- */
      function openMsg(m, list) {
        if (!m) return;
        if (m.fo === 'drafts') { compose({ draft: m }); return; }
        nav.push(readSpec(m, list));
      }
      function readSpec(m0, list) {
        let m = m0, page = null, tb = null, det = false;
        function paint() {
          if (m.u) { m.u = false; persist(); }
          const out = isOut(m), fromN = out ? ME.name : m.from, toN = out ? m.from : ME.name;
          page.content.innerHTML = '<div class="xml-msg"><div class="xml-hdr">' + X.av(fromN, 44, out ? '' : m.col) +
            '<div class="xml-hm"><div class="xml-h1"><b>' + U.esc(fromN) + '</b><span>' + when(m.ts, true) + '</span></div>' +
            '<div class="xml-h2">收件人：<a>' + U.esc(toN) + '</a>' + NS.sf(det ? 'chevron-down' : 'chevron-right', { size: 11, weight: 2.8 }) + '</div>' +
            (det ? '<div class="xml-hdet"><p>发件人：' + U.esc(fromN) + ' &lt;' + U.esc(out ? ME.em : m.em) + '&gt;</p><p>收件人：' + U.esc(toN) + ' &lt;' + U.esc(out ? m.em : ME.em) + '&gt;</p><p>日期：' + U.fmtDate(new Date(m.ts), 'YYYY年M月D日 dddd HH:mm') + '</p></div>' : '') + '</div></div>' +
            '<div class="xml-subject">' + (m.f ? '<span class="xml-flag">' + NS.sf('flag-fill', { size: 16 }) + '</span>' : '') + U.esc(m.sub || '（无主题）') + '</div>' +
            '<div class="xml-body">' + m.body.map(p => '<p>' + U.esc(p).replace(/\n/g, '<br>') + '</p>').join('') + '</div></div>';
          const i = list.indexOf(m);
          page.setRight([{ icon: 'chevron-down', disabled: i < 0 || i >= list.length - 1, onTap: () => step(1) }, { icon: 'chevron-up', disabled: i <= 0, onTap: () => step(-1) }]);
          if (tb) U.q('[data-act=flag]', tb).innerHTML = NS.sf(m.f ? 'flag-fill' : 'flag', { size: 25, weight: 1.8, color: m.f ? 'var(--ios-orange)' : 'currentColor' });
          page.scroll.scrollTop = 0;
        }
        function step(d) { const i = list.indexOf(m); if (list[i + d]) { m = list[i + d]; paint(); } }
        function gone() { const i = list.indexOf(m); list.splice(i, 1); if (list[i]) { m = list[i]; paint(); } else nav.pop(); }
        return {
          title: '', bg: 'plain', cls: 'xml-read',
          render(el, pg) {
            page = pg;
            pg.content.addEventListener('click', e => { if (e.target.closest('.xml-h2')) { det = !det; const y = pg.scroll.scrollTop; paint(); pg.scroll.scrollTop = y; } });
            tb = X.toolbar(pg, X.tbBtn('flag', 'flag') + X.tbBtn('folder', 'folder') + X.tbBtn('archivebox', 'archive') + X.tbBtn('reply', 'reply') + X.tbBtn('compose', 'compose'));
            U.on(tb, 'click', '[data-act]', (e, b) => {
              const a = b.getAttribute('data-act');
              if (a === 'flag') { m.f = !m.f; persist(); paint(); }
              else if (a === 'folder') api.sheet({ title: '移到其他邮箱', items: ['inbox', 'archive', 'junk', 'trash'].filter(f => f !== m.fo).map(f => ({ text: BOX[f], onTap: () => { move(m, f); gone(); } })) });
              else if (a === 'archive') { move(m, m.fo === 'archive' ? 'inbox' : 'archive'); gone(); }
              else if (a === 'reply') api.sheet({ items: [
                { text: '回复', onTap: () => reply(m) }, { text: '转发', onTap: () => reply(m, true) },
                { text: '标记为未读', onTap: () => { m.u = true; persist(); nav.pop(); } },
                { text: '移到废纸篓', style: 'destructive', onTap: () => { move(m, 'trash'); gone(); } }] });
              else if (a === 'compose') compose();
            });
            paint();
          }
        };
      }

      /* ---------- 撰写 ---------- */
      function reply(m, fwd) {
        const q = '\n\n在 ' + U.fmtDate(new Date(m.ts), 'YYYY年M月D日 HH:mm') + '，' + m.from + ' <' + m.em + '> 写道：\n\n' + m.body.map(p => '> ' + p).join('\n');
        compose({ to: fwd ? '' : m.from, sub: (fwd ? '转发：' : '回复：') + m.sub.replace(/^(回复|转发|Re|Fwd)[:：]\s*/i, ''), quote: q });
      }
      function compose(o) {
        o = o || {};
        const d = o.draft;
        let toIn, subIn, bodyIn, sendBtn, titleEl;
        const sheet = X.sheet(api, {
          title: (d && d.sub) || o.sub || '新邮件', cls: 'xml-cmp',
          left: [{ text: '取消', onTap: (e, el, s) => cancel(s) }],
          right: [{ icon: 'arrow-up-circle-fill', size: 32, id: 'send', onTap: (e, el, s) => send(s) }],
          render(c, s) {
            c.innerHTML = '<div class="xml-f"><label>收件人：</label><input class="xml-to" autocomplete="off"><button class="ios-btn xml-add">' + NS.sf('plus-circle-fill', { size: 24, weight: 1.6, knock: 'var(--ios-bg)' }) + '</button></div>' +
              '<div class="xml-f"><label>抄送/密送，发件人：</label><span class="xml-from">' + ME.em + '</span></div>' +
              '<div class="xml-f"><label>主题：</label><input class="xml-subin" autocomplete="off"></div>' +
              '<textarea class="xml-bodyin" spellcheck="false"></textarea>';
            toIn = U.q('.xml-to', c); subIn = U.q('.xml-subin', c); bodyIn = U.q('.xml-bodyin', c);
            sendBtn = U.q('[data-id=send]', s.wrap); titleEl = U.q('.sh-title', s.wrap);
            toIn.value = d ? d.from : (o.to || '');
            subIn.value = d ? d.sub : (o.sub || '');
            bodyIn.value = d ? d.body.join('\n\n') : SIG + (o.quote || '');
            const upd = () => { sendBtn.classList.toggle('xml-off', !toIn.value.trim()); titleEl.textContent = subIn.value.trim() || '新邮件'; };
            toIn.addEventListener('input', upd); subIn.addEventListener('input', upd);
            U.q('.xml-add', c).addEventListener('click', () => api.sheet({ title: '添加收件人', items: ['周以宁', '陈默', '妈妈', '林知夏', '唐果'].map(n => ({ text: n, onTap: () => { toIn.value = toIn.value.trim() ? toIn.value.trim() + '、' + n : n; upd(); } })) }));
            upd();
            api.timeout(() => { const f = toIn.value ? bodyIn : toIn; f.focus(); if (f === bodyIn) bodyIn.setSelectionRange(0, 0); }, 480);
          }
        });
        function grab() { return { to: toIn.value.trim(), sub: subIn.value.trim(), body: bodyIn.value.split(/\n{2,}/).map(t => t.trim()).filter(Boolean) }; }
        function dropDraft() { if (d) msgs = msgs.filter(x => x !== d); }
        let busy = false;
        function send(s) {
          const v = grab();
          if (!v.to || busy) return;
          // 发出去之前过内容安全检查（core/safety.js）：查的时候发送键转圈；不通过 →「无法发送邮件」警告框，撰写页和内容都留着改
          const go = () => {
            const own = bodyIn.value.replace(SIG, '').replace(o.quote || '', '');
            const icon = sendBtn.innerHTML, ins = [toIn, subIn, bodyIn];
            busy = true; ins.forEach(x => { x.readOnly = true; });
            OSSim.safety.busy(v.sub + '\n' + own, 'mail', on => { sendBtn.innerHTML = on ? NS.spinnerHTML(22) : icon; }).then(r => {
              busy = false; ins.forEach(x => { x.readOnly = false; });
              if (!r.ok) api.alert({ title: '无法发送邮件', message: r.reason + '。请修改后再试。' });
              else deliver();
            });
          };
          const deliver = () => {
            dropDraft();
            msgs.push({ id: 'm' + Date.now().toString(36), mine: true, fo: 'sent', cat: 'primary', from: v.to, em: v.to, col: '', vip: false, sub: v.sub, body: v.body, ts: Date.now(), u: false, f: false });
            persist(); s.close();
            sending = true; paintBars();
            api.timeout(() => { sending = false; repaint(); }, 1600);
          };
          if (!v.sub) api.alert({ title: '此邮件没有主题', message: '要发送此邮件吗？', buttons: [{ text: '取消', style: 'cancel' }, { text: '发送', onTap: go }] });
          else go();
        }
        function cancel(s) {
          const v = grab();
          const dirty = v.to || v.sub || bodyIn.value.replace(SIG, '').replace(o.quote || '', '').trim();
          if (!dirty) { s.close(); return; }
          api.sheet({ items: [
            { text: '删除草稿', style: 'destructive', onTap: () => { dropDraft(); persist(); s.close(); repaint(); } },
            { text: '存储草稿', onTap: () => {
              dropDraft();
              msgs.push({ id: 'd' + Date.now().toString(36), mine: true, fo: 'drafts', cat: 'primary', from: v.to, em: v.to, col: '', vip: false, sub: v.sub, body: v.body, ts: Date.now(), u: false, f: false });
              persist(); s.close(); repaint();
            } }
          ] });
        }
        return sheet;
      }

      const nav = ui.nav(view, rootSpec());
      X.pushNow(nav, boxSpec('inbox'));
      function openTop(box) {
        while (nav.stack.length > 1) { const p = nav.stack.pop(); p.el.remove(); }
        nav.top.el.classList.remove('pg-hidden'); nav.top.el.style.transform = '';
        return X.pushNow(nav, boxSpec(box));
      }
      return {
        onAction(a) {
          if (a === 'compose') compose();
          else if (a === 'vip') openTop('vip');
          else if (a === 'search') { const p = openTop('inbox'); api.timeout(() => p.focusSearch && p.focusSearch(), 400); }
        },
        onShow(p) { if (p && p.compose) compose(p.compose); }
      };
    }
  });
})();

/* ===========================================================
   健康 health（摘要 / 共享 / 浏览；固定卡片、活动三环、日/周/月/6个月/年 图表）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const C_ACT = '#ff6a2b', C_HEART = '#ff2d55', C_SLEEP = '#2fb5c5';
  const HW = [.002, .001, 0, 0, 0, .002, .012, .05, .085, .055, .045, .05, .085, .06, .045, .05, .06, .075, .1, .08, .05, .03, .012, .004];
  const SEG = ['日', '周', '月', '6个月', '年'];
  const WD1 = ['日', '一', '二', '三', '四', '五', '六'];
  const mem = {};
  const memo = (k, f) => (k in mem ? mem[k] : (mem[k] = f()));
  const r1 = k => X.rng('hl' + k)();
  const dayDate = i => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i); return d; };
  const nowH = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const refDay = () => (new Date().getHours() < 8 ? 1 : 0);   // 早上数据太少时卡片显示昨天
  function dayBase(i) { const wd = dayDate(i).getDay(); return 5600 + r1('b' + i) * 6200 + (wd === 0 || wd === 6 ? 2200 : 0); }
  function stepsH(i, h) { if (i === 0 && h > nowH()) return 0; return memo('sh' + i + '_' + h, () => Math.round(dayBase(i) * HW[h] * (0.55 + r1('h' + i + '_' + h) * 0.9))); }
  const steps = i => memo('s' + i, () => { let s = 0; for (let h = 0; h < 24; h++) s += stepsH(i, h); return s; });
  function hrH(i, h) {
    if (i === 0 && h > nowH()) return null;
    const night = h < 7 || h >= 23, r = r1('r' + i + '_' + h), ex = h === 18 && r1('ex' + i) > 0.35 ? 38 : 0;
    const lo = Math.round((night ? 52 : 64) + r * 7);
    return [lo, Math.round(lo + 8 + r1('q' + i + '_' + h) * (night ? 8 : 26) + ex)];
  }
  function hrDay(i) { let lo = 999, hi = 0; for (let h = 0; h < 24; h++) { const v = hrH(i, h); if (v) { lo = Math.min(lo, v[0]); hi = Math.max(hi, v[1]); } } return lo < 999 ? [lo, hi] : null; }
  const sleep = i => 6.15 + r1('sl' + i) * 2.05;
  const moveH = (i, h) => (i === 0 && h > nowH()) ? 0 : Math.round(stepsH(i, h) * 0.034 + (h >= 7 && h <= 22 ? 5 : 1.5));
  const exH = (i, h) => stepsH(i, h) > 520 ? Math.round(stepsH(i, h) / 95) : 0;
  const standH = (i, h) => stepsH(i, h) > 220 ? 1 : 0;
  const sumH = (f, i) => { let s = 0; for (let h = 0; h < 24; h++) s += f(i, h); return s; };
  const ACT_GOAL = [450, 30, 12];
  const act = i => [sumH(moveH, i), Math.min(90, sumH(exH, i)), sumH(standH, i)];
  const MET = {
    steps: { t: '步数', c: C_ACT, ic: 'flame-fill', unit: '步', dec: 0, hour: stepsH, day: steps,
      about: '步数是你一天中走路的步数。计步器和健身记录器通常会记录步数。iPhone 和 Apple Watch 都可以自动统计你的步数。' },
    dist: { t: '步行 + 跑步距离', c: C_ACT, ic: 'flame-fill', unit: '公里', dec: 1, hour: (i, h) => stepsH(i, h) * 0.00071, day: i => steps(i) * 0.00071,
      about: '这是你一天中步行和跑步的总距离，由 iPhone 根据步数和步长估算。' },
    hr: { t: '心率', c: C_HEART, ic: 'heart-fill', unit: '次/分', kind: 'range', hour: hrH, day: hrDay,
      about: '心率是心脏每分钟跳动的次数。成年人的静息心率通常在每分钟 60 到 100 次之间。' },
    sleep: { t: '睡眠', c: C_SLEEP, ic: 'bed-fill', unit: '小时', kind: 'sleep', dec: 1, day: sleep,
      about: '睡眠分析会显示你在床上和睡着的时间。规律的睡眠时间表有助于提升睡眠质量。' }
  };
  const niceStep = raw => { const m = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };
  const md = d => (d.getMonth() + 1) + '月' + d.getDate() + '日';

  /* 某指标在某时间范围的序列：{ vals, labels:[{i,t}], pts:[说明], sum, agg } */
  function series(M, mode, actF) {
    const ref = refDay(), vals = [], labels = [], pts = [];
    const day = actF || M.day;
    if (mode === 0 && !M.hour) mode = 1;   // 睡眠等没有逐小时数据的指标："日"视图按最近 7 天显示，避免 M.hour 不存在报错
    const avgOf = list => {
      if (M.kind === 'range') { const a = list.filter(Boolean); return a.length ? [Math.min.apply(null, a.map(v => v[0])), Math.max.apply(null, a.map(v => v[1]))] : null; }
      return list.reduce((s, v) => s + v, 0) / (list.length || 1);
    };
    if (mode === 0) {
      for (let h = 0; h < 24; h++) { vals.push(M.hour(ref, h)); pts.push(h + ':00–' + (h + 1) + ':00'); }
      [0, 6, 12, 18].forEach(h => labels.push({ i: h, t: h + '时' }));
    } else if (mode === 1 || mode === 2) {
      const n = mode === 1 ? 7 : 30;
      for (let k = n - 1; k >= 0; k--) {
        const i = ref + k, d = dayDate(i);
        vals.push(day(i)); pts.push(md(d));
        const j = n - 1 - k;
        if (mode === 1) labels.push({ i: j, t: WD1[d.getDay()] });
        else if (j % 7 === 2) labels.push({ i: j, t: d.getDate() + '日' });
      }
    } else if (mode === 3) {
      for (let w = 25; w >= 0; w--) {
        const list = []; for (let k = 6; k >= 0; k--) list.push(day(ref + w * 7 + k));
        const d0 = dayDate(ref + w * 7 + 6);
        vals.push(avgOf(list)); pts.push(md(d0) + '起一周');
        if (d0.getDate() <= 7) labels.push({ i: 25 - w, t: (d0.getMonth() + 1) + '月' });
      }
    } else {
      const now = dayDate(ref);
      for (let m = 11; m >= 0; m--) {
        const first = new Date(now.getFullYear(), now.getMonth() - m, 1), list = [];
        for (let i = 0; i < 400; i++) { const d = dayDate(ref + i); if (d < first) break; if (d.getMonth() === first.getMonth() && d.getFullYear() === first.getFullYear()) list.push(day(ref + i)); }
        vals.push(avgOf(list)); pts.push(first.getFullYear() + '年' + (first.getMonth() + 1) + '月');
        labels.push({ i: 11 - m, t: String(first.getMonth() + 1) });
      }
    }
    const isSum = mode === 0 && !M.kind;
    return { vals, labels, pts, agg: isSum ? vals.reduce((s, v) => s + v, 0) : avgOf(vals.filter(v => v != null && (M.kind || v > 0 || mode > 0))), isSum };
  }
  function periodText(mode) {
    const ref = refDay(), d = dayDate(ref);
    if (mode === 0) return ref ? '昨天' : '今天';
    if (mode === 1) return md(dayDate(ref + 6)) + '至' + md(d);
    if (mode === 2) return md(dayDate(ref + 29)) + '至' + md(d);
    if (mode === 3) { const a = dayDate(ref + 181); return a.getFullYear() + '年' + (a.getMonth() + 1) + '月至' + (d.getMonth() + 1) + '月'; }
    const a = new Date(d.getFullYear(), d.getMonth() - 11, 1);
    return a.getFullYear() + '年' + (a.getMonth() + 1) + '月至' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月';
  }
  function valHTML(M, v) {
    if (v == null) return '<b>--</b>';
    if (M.kind === 'range') return '<b>' + v[0] + '–' + v[1] + '</b><small>' + M.unit + '</small>';
    if (M.kind === 'sleep') { const hh = Math.floor(v), mm = Math.round((v - hh) * 60); return '<b>' + hh + '</b><small>小时</small><b>' + mm + '</b><small>分钟</small>'; }
    return '<b>' + X.fmt(v, M.dec) + '</b><small>' + M.unit + '</small>';
  }
  /* 柱状 / 区间图（SVG） */
  function chartSVG(s, M, W, Hh, color) {
    const AX = 34, BT = 22, TP = 8, cw = W - AX, ch = Hh - BT - TP, n = s.vals.length;
    let lo = 0, hi, step;
    if (M.kind === 'range') {
      const a = s.vals.filter(Boolean);
      lo = Math.floor(Math.min.apply(null, a.map(v => v[0])) / 20) * 20; hi = Math.ceil(Math.max.apply(null, a.map(v => v[1])) / 20) * 20;
      step = hi - lo > 80 ? 40 : 20;
    } else {
      let mx = Math.max.apply(null, s.vals.map(v => v || 0)); if (!(mx > 0)) mx = 3;
      step = niceStep(mx / 3); hi = step * Math.ceil(mx / step);
    }
    const y = v => TP + (1 - (v - lo) / (hi - lo)) * ch;
    let g = '';
    for (let v = lo; v <= hi + 1e-9; v += step) {
      g += '<line x1="0" x2="' + cw + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" class="xhl-gl"/>' +
        '<text x="' + (cw + 6) + '" y="' + (y(v) + 4).toFixed(1) + '" class="xhl-ax">' + (M.dec && step < 1 ? v.toFixed(1) : X.fmt(v)) + '</text>';
    }
    s.labels.forEach(l => {
      const x = l.i * cw / n;
      g += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + TP + '" y2="' + (TP + ch) + '" class="xhl-vl"/><text x="' + (x + 3).toFixed(1) + '" y="' + (Hh - 5) + '" class="xhl-ax">' + l.t + '</text>';
    });
    const bw = Math.max(2.5, Math.min(24, cw / n * 0.62));
    s.vals.forEach((v, i) => {
      if (v == null || v === 0) return;
      const cx = (i + 0.5) * cw / n;
      let y1, y2;
      if (M.kind === 'range') { y1 = y(v[1]); y2 = y(v[0]); if (y2 - y1 < bw) { const m = (y1 + y2) / 2; y1 = m - bw / 2; y2 = m + bw / 2; } }
      else { y1 = Math.min(y(v), TP + ch - 2); y2 = TP + ch; }
      const rx = M.kind === 'range' ? bw / 2 : Math.min(3, bw / 2);
      g += '<rect class="xhl-b" data-i="' + i + '" x="' + (cx - bw / 2).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (y2 - y1).toFixed(1) + '" rx="' + rx.toFixed(1) + '" fill="' + color + '"/>';
    });
    g += '<line class="xhl-rule" x1="0" x2="0" y1="' + TP + '" y2="' + (TP + ch) + '"/>';
    return '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" data-cw="' + cw + '" data-n="' + n + '">' + g + '</svg>';
  }
  /* 睡眠阶段图（日视图） */
  const STAGES = [['清醒', '#ff8a5c'], ['快速动眼', '#5ac8fa'], ['核心', '#2f7cf6'], ['深度', '#3d3aa6']];
  function hypnoSVG(W, Hh) {
    const ref = refDay(), tot = sleep(ref), start = 23 + r1('bt' + ref) * 0.8 - 24;   // 相对午夜（负数 = 前一天晚上）
    const span0 = -2, span1 = 9, AX = 58, cw = W - AX, rowH = (Hh - 26) / 4;
    const x = t => (t - span0) / (span1 - span0) * cw;
    const seq = [2, 3, 2, 1, 2, 3, 2, 1, 0, 2, 1, 2, 1, 0, 2, 1];
    let t = start, g = '', k = 0;
    while (t < start + tot && k < 60) {
      const st = seq[k % seq.length], dur = (st === 0 ? 0.08 : st === 3 ? 0.35 : 0.42) * (0.6 + r1('d' + ref + '_' + k) * 0.9);
      const e = Math.min(start + tot, t + dur);
      g += '<rect x="' + x(t).toFixed(1) + '" y="' + (st * rowH + 4).toFixed(1) + '" width="' + Math.max(2, x(e) - x(t)).toFixed(1) + '" height="' + (rowH - 8).toFixed(1) + '" rx="3" fill="' + STAGES[st][1] + '"/>';
      t = e; k++;
    }
    STAGES.forEach((s, i) => { g = '<line x1="0" x2="' + cw + '" y1="' + ((i + 1) * rowH).toFixed(1) + '" y2="' + ((i + 1) * rowH).toFixed(1) + '" class="xhl-gl"/><text x="' + (cw + 6) + '" y="' + (i * rowH + rowH / 2 + 4).toFixed(1) + '" class="xhl-ax">' + s[0] + '</text>' + g; });
    [-2, 1, 4, 7].forEach(h => { const xx = x(h); g = '<line x1="' + xx + '" x2="' + xx + '" y1="0" y2="' + (rowH * 4) + '" class="xhl-vl"/><text x="' + (xx + 3) + '" y="' + (Hh - 5) + '" class="xhl-ax">' + ((h + 24) % 24) + '时</text>' + g; });
    return '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '">' + g + '</svg>';
  }
  function mini(vals, color, w, h) {
    const mx = Math.max.apply(null, vals.map(v => (Array.isArray(v) ? v[1] : v) || 0)) || 1, n = vals.length, bw = w / n * 0.62;
    const mn = Array.isArray(vals.find(Boolean)) ? Math.min.apply(null, vals.filter(Boolean).map(v => v[0])) - 6 : 0;
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + vals.map((v, i) => {
      if (!v) return '';
      const a = Array.isArray(v) ? v : [mn, v], y1 = h - (a[1] - mn) / (mx - mn) * h, y2 = h - (a[0] - mn) / (mx - mn) * h;
      return '<rect x="' + (i * w / n).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(bw, y2 - y1).toFixed(1) + '" rx="' + (Array.isArray(v) ? bw / 2 : 1).toFixed(1) + '" fill="' + color + '" opacity="' + (i === n - 1 ? 1 : 0.38) + '"/>';
    }).join('') + '</svg>';
  }
  NS.xtras.health = { MET, series, chartSVG, hypnoSVG, mini, valHTML, periodText, act, ACT_GOAL, refDay, moveH, exH, standH, SEG, sleep, hrH, stepsH, STAGES };
})();
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras, HL = X.health, MET = HL.MET;
  const CARDS = { act: '活动', steps: '步数', dist: '步行 + 跑步距离', sleep: '睡眠', hr: '心率' };
  const CATS = [['活动', 'flame-fill', '#ff6a2b', ['steps', 'dist'], [['活动能量', '312 千卡'], ['已爬楼层', '6 层']]],
    ['身体测量', 'figure-arms', '#af52de', [], [['身高', '165 厘米'], ['体重', '52.4 公斤'], ['身体质量指数', '19.2'], ['腰围', '66 厘米']]],
    ['心脏', 'heart-fill', '#ff2d55', ['hr'], [['静息心率', '61 次/分'], ['步行平均心率', '96 次/分'], ['心率变异性', '48 毫秒']]],
    ['呼吸', 'lungs-fill', '#5ac8fa', [], [['血氧', '98%'], ['呼吸频率', '14 次/分']]],
    ['睡眠', 'bed-fill', '#2fb5c5', ['sleep'], [['就寝时间', '23:20'], ['起床时间', '07:05']]],
    ['生命体征', 'waveform', '#ff3b30', [], [['体温', '36.6 °C'], ['血压', '112/74 毫米汞柱']]]];
  const UNITS = ['千卡', '分钟', '小时'], RN = ['消耗', '锻炼', '站立'];
  const chev = () => NS.sf('chevron-right', { size: 12, weight: 2.8 });

  NS.defineApp({
    id: 'health', name: '健康', icon: 'health', category: 'health', bg: 'var(--ios-gbg)',
    shortcuts: [{ title: '步数', icon: 'flame-fill', action: 'steps' }, { title: '睡眠', icon: 'bed-fill', action: 'sleep' }],
    render(view, api) {
      const ui = api.ui;
      let pins = api.store.get('pins', ['act', 'steps', 'dist', 'sleep', 'hr']);
      const cardTime = k => {
        const ref = HL.refDay();
        if (k === 'sleep') return ref ? '昨天' : '今天';
        if (ref) return '昨天';
        const d = new Date(Date.now() - 4 * 60000); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
      };
      function cardHTML(k) {
        const ref = HL.refDay();
        if (k === 'act') {
          const a = HL.act(ref), g = HL.ACT_GOAL;
          return '<div class="xhl-card ios-pressable" data-k="act"><div class="xhl-ch" style="color:#fa3c2a">' + NS.sf('flame-fill', { size: 17 }) + '<b>活动</b><span class="xhl-ct">' + cardTime() + chev() + '</span></div>' +
            '<div class="xhl-act"><div class="xhl-act-l">' + RN.map((t, i) => '<div><small>' + t + '</small><b class="xhl-c' + i + '">' + a[i] + '/' + g[i] + '<em>' + UNITS[i] + '</em></b></div>').join('') + '</div>' +
            X.rings(a.map((v, i) => v / g[i]), 108) + '</div></div>';
        }
        const M = MET[k];
        let v, mini;
        if (k === 'sleep') { v = HL.sleep(ref); mini = HL.mini(HL.series(M, 1).vals, M.c, 92, 38); }
        else if (k === 'hr') { const s = HL.series(M, 0), last = s.vals.filter(Boolean).pop(); v = last ? Math.round((last[0] + last[1]) / 2) : null; mini = HL.mini(s.vals.slice(0, Math.max(8, s.vals.filter(Boolean).length)).slice(-12), M.c, 92, 38); }
        else { v = HL.series(M, 0).agg; mini = HL.mini(HL.series(M, 1).vals, M.c, 92, 38); }
        const vh = k === 'hr' ? (v ? '<b>' + v + '</b><small>次/分</small>' : '<b>--</b>') : HL.valHTML(M, v);
        return '<div class="xhl-card ios-pressable" data-k="' + k + '"><div class="xhl-ch" style="color:' + M.c + '">' + NS.sf(M.ic, { size: 17 }) + '<b>' + M.t + '</b><span class="xhl-ct">' + cardTime(k) + chev() + '</span></div>' +
          '<div class="xhl-cb"><div class="xhl-v">' + (k === 'hr' ? '<small class="xhl-lat">最新</small>' : '') + vh + '</div><div class="xhl-mini">' + mini + '</div></div></div>';
      }
      function highlights() {
        const ref = HL.refDay(), today = MET.steps.day(ref);
        let avg = 0; for (let i = 1; i <= 7; i++) avg += MET.steps.day(ref + i); avg = Math.round(avg / 7);
        const mx = Math.max(today, avg) * 1.08;
        const sv = HL.series(MET.sleep, 1).vals, sa = sv.reduce((s, x) => s + x, 0) / sv.length, hh = Math.floor(sa), mm = Math.round((sa - hh) * 60);
        return '<div class="xhl-card ios-pressable" data-k="steps"><div class="xhl-ch" style="color:' + MET.steps.c + '">' + NS.sf('flame-fill', { size: 17 }) + '<b>步数</b><span class="xhl-ct">' + chev() + '</span></div>' +
          '<p class="xhl-hlt">' + (today >= avg ? '你' + (ref ? '昨天' : '今天') + '的步数多于平时。' : '你' + (ref ? '昨天' : '今天') + '走的步数比平时少一些，出去走走吧。') + '</p>' +
          '<div class="xhl-cmp"><div><span><b>' + X.fmt(today) + '</b> 步</span><i style="width:' + (today / mx * 100).toFixed(1) + '%;background:' + MET.steps.c + '"></i><small>' + (ref ? '昨天' : '今天') + '</small></div>' +
          '<div><span><b>' + X.fmt(avg) + '</b> 步</span><i style="width:' + (avg / mx * 100).toFixed(1) + '%"></i><small>日均</small></div></div></div>' +
          '<div class="xhl-card ios-pressable" data-k="sleep"><div class="xhl-ch" style="color:' + MET.sleep.c + '">' + NS.sf('bed-fill', { size: 17 }) + '<b>睡眠</b><span class="xhl-ct">' + chev() + '</span></div>' +
          '<p class="xhl-hlt">在过去 7 天里，你平均每晚睡眠 ' + hh + ' 小时 ' + mm + ' 分钟。</p><div class="xhl-hlc">' + HL.mini(sv, MET.sleep.c, 150, 46) + '<div class="xhl-v"><b>' + hh + '</b><small>小时</small><b>' + mm + '</b><small>分钟</small></div></div></div>';
      }
      const open = (nav, k) => nav.push(k === 'act' ? actSpec() : detailSpec(k));

      function sumSpec() {
        return {
          title: '摘要', large: true, bg: 'grouped', cls: 'xhl-sum',
          render(el, page) {
            X.ltAcc(page, '<button class="xhl-me">' + NS.avatarHTML('林小满', 34, { color: '#a3adbd' }) + '</button>');
            page.repaint = () => {
              el.innerHTML = '<div class="xhl-sec"><b>固定</b><button class="ios-btn xhl-edit">编辑</button></div>' + pins.map(cardHTML).join('') +
                '<button class="xhl-allbtn ios-pressable"><span>显示所有健康数据</span>' + chev() + '</button>' +
                '<div class="xhl-sec"><b>亮点</b></div>' + highlights() +
                '<div class="xhl-sec"><b>开始使用健康 App</b></div><div class="xhl-art ios-pressable"><div class="xhl-art-pic">' + NS.sf('heart-fill', { size: 54, color: '#fff' }) + '</div><div class="xhl-art-t"><small>健康小知识</small><b>了解你的心率</b><span>心率能反映身体的很多信息，看看哪些因素会影响它。</span></div></div>';
            };
            page.repaint();
            U.on(el, 'click', '.xhl-card', (e, c) => open(page.nav, c.getAttribute('data-k')));
            U.on(el, 'click', '.xhl-edit', () => editPins(page));
            U.on(el, 'click', '.xhl-allbtn', () => page.nav.push(allSpec()));
            U.on(el, 'click', '.xhl-art', () => open(page.nav, 'hr'));
            U.q('.xhl-me', page.el).addEventListener('click', profile);
          }
        };
      }
      function allSpec() {
        return { title: '所有健康数据', bg: 'grouped', render(el, page) {
          const ref = HL.refDay();
          ui.list(el, [{ rows: [{ title: '活动', icon: { sf: 'flame-fill', color: '#ff6a2b' }, value: HL.act(ref)[0] + ' 千卡', chevron: true, onTap: () => open(page.nav, 'act') }]
            .concat(['steps', 'dist', 'hr', 'sleep'].map(k => ({ title: MET[k].t, icon: { sf: MET[k].ic, color: MET[k].c }, chevron: true, onTap: () => open(page.nav, k),
              value: k === 'sleep' ? Math.floor(HL.sleep(ref)) + ' 小时' : k === 'hr' ? HL.series(MET.hr, 0).agg.join('–') + ' 次/分' : X.fmt(MET[k].day(ref), MET[k].dec) + ' ' + MET[k].unit }))) }]);
        } };
      }
      function editPins(page) {
        X.sheet(api, {
          title: '编辑个人收藏', cls: 'grouped', right: [{ text: '完成', bold: true }],
          onClose() { api.store.set('pins', pins); page.repaint(); },
          render(c) {
            const paint = () => {
              c.innerHTML = '';
              ui.list(c, [{ header: '所有健康数据', footer: '轻点星形以添加或移除摘要中显示的数据。', rows: Object.keys(CARDS).map(k => ({
                title: CARDS[k], icon: { sf: k === 'act' ? 'flame-fill' : MET[k].ic, color: k === 'act' ? '#ff6a2b' : MET[k].c },
                html: '<span class="xhl-star' + (pins.includes(k) ? ' on' : '') + '">' + NS.sf(pins.includes(k) ? 'star-fill' : 'star', { size: 22 }) + '</span>',
                onTap: () => { pins = pins.includes(k) ? pins.filter(x => x !== k) : pins.concat(k); paint(); }
              })) }]);
              c.firstChild.style.marginTop = '8px';
            };
            paint();
          }
        });
      }
      function profile() {
        X.sheet(api, { cls: 'grouped', right: [{ text: '完成', bold: true }], title: '', render(c) {
          c.innerHTML = '<div class="xhl-prof">' + NS.avatarHTML('林小满', 84, { color: '#a3adbd' }) + '<b>林小满</b></div>';
          ui.list(c, [{ header: '健康详细信息', rows: [['姓名', '林小满'], ['出生日期', '1998年6月12日'], ['性别', '女'], ['血型', 'O 型'], ['身高', '165 厘米'], ['体重', '52.4 公斤']].map(x => ({ title: x[0], value: x[1] })) },
            { header: '设备', rows: [{ title: '林小满的 iPhone', value: 'iPhone' }] }]);
        } });
      }

      /* ---------- 指标详情 ---------- */
      function detailSpec(k) {
        const M = MET[k];
        let mode = 0, s = null, sumEl, chartEl;
        const selLabel = () => M.kind === 'range' ? '范围' : M.kind === 'sleep' ? (mode >= 3 ? '平均睡眠时间' : '睡眠时间') : mode >= 3 ? '日均' : '总计';
        function summary(i) {
          const sel = i != null;
          const lab = sel ? selLabel() : M.kind === 'range' ? '范围' : M.kind === 'sleep' ? (mode ? '平均睡眠时间' : '睡眠时间') : s.isSum ? '总计' : '日均';
          const v = sel ? s.vals[i] : (M.kind === 'sleep' && mode === 0 ? HL.sleep(HL.refDay()) : s.agg);
          sumEl.innerHTML = '<small>' + lab + '</small><div class="xhl-big">' + HL.valHTML(M, v) + '</div><span>' + (sel ? s.pts[i] : HL.periodText(mode)) + '</span>';
        }
        function paint() {
          s = HL.series(M, mode);
          summary();
          const W = chartEl.clientWidth || api.screen.w - 32;
          chartEl.innerHTML = M.kind === 'sleep' && mode === 0 ? HL.hypnoSVG(W, 220) : HL.chartSVG(s, M, W, 220, M.c);
          chartEl.classList.remove('sel');
        }
        function pick(cx) {
          const svg = U.q('svg', chartEl);
          if (!svg || !svg.getAttribute('data-n')) return;
          const r = svg.getBoundingClientRect(), cw = +svg.getAttribute('data-cw'), n = +svg.getAttribute('data-n');
          const i = U.clamp(Math.floor((cx - r.left) / r.width * svg.viewBox.baseVal.width / cw * n), 0, n - 1);
          if (!s.vals[i]) return;
          chartEl.classList.add('sel');
          U.qa('.xhl-b', svg).forEach(b => b.classList.toggle('on', +b.getAttribute('data-i') === i));
          const x = ((i + 0.5) * cw / n).toFixed(1), rule = U.q('.xhl-rule', svg);
          rule.setAttribute('x1', x); rule.setAttribute('x2', x);
          summary(i);
        }
        const unpick = () => { chartEl.classList.remove('sel'); summary(); };
        return {
          title: M.t, bg: 'grouped', cls: 'xhl-det', 
          render(el, page) {
            el.innerHTML = '<div class="xhl-segw"></div><div class="xhl-panel"><div class="xhl-sumv"></div><div class="xhl-chart"></div></div>' +
              '<div class="xhl-sec"><b>亮点</b></div><div class="xhl-card"><div class="xhl-ch" style="color:' + M.c + '">' + NS.sf(M.ic, { size: 17 }) + '<b>' + M.t + '</b></div><p class="xhl-hlt">' +
              (k === 'hr' ? '你的心率范围在白天大多处于正常水平，傍晚运动时会明显升高。' : k === 'sleep' ? '最近一周你的入睡时间比较规律，大多在 23:00 到 23:45 之间。' : '最近 7 天你平均每天走了 ' + X.fmt(HL.series(M, 1).agg, M.dec) + ' ' + M.unit + '。') + '</p></div>' +
              '<div class="xhl-sec"><b>关于' + M.t + '</b></div><div class="xhl-about">' + M.about + '</div>';
            sumEl = U.q('.xhl-sumv', el); chartEl = U.q('.xhl-chart', el);
            U.q('.xhl-segw', el).appendChild(ui.segmented(HL.SEG, 0, i => { mode = i; paint(); }).el);
            const pinned = () => pins.includes(k);
            const g = ui.group({ rows: [
              { title: pinned() ? '从个人收藏中移除' : '添加到个人收藏', tint: true, onTap: (e, row) => { pins = pinned() ? pins.filter(x => x !== k) : pins.concat(k); api.store.set('pins', pins); U.q('.row-title', row).textContent = pinned() ? '从个人收藏中移除' : '添加到个人收藏'; } },
              { title: '显示所有数据', chevron: true, onTap: () => page.nav.push(dataSpec(M)) },
              { title: '单位', value: M.unit }] });
            g.style.marginTop = '24px';
            el.appendChild(g);
            api.pan(chartEl, { axis: 'x', threshold: 3, start(p, e) { pick(e.clientX); }, move(p, e) { pick(e.clientX); }, end: unpick, cancel: unpick, tap(p, e) { pick(e.clientX); api.timeout(unpick, 1400); } });
            paint();
          }
        };
      }
      function dataSpec(M) {
        return { title: '所有记录数据', bg: 'grouped', render(el) {
          const s = HL.series(M, 2);
          ui.list(el, [{ header: M.t, rows: s.vals.map((v, i) => ({ title: s.pts[i], value: M.kind === 'range' ? (v ? v.join('–') + ' 次/分' : '--') : M.kind === 'sleep' ? Math.floor(v) + ' 小时 ' + Math.round((v % 1) * 60) + ' 分钟' : X.fmt(v, M.dec) + ' ' + M.unit })).reverse() }]);
        } };
      }
      function actSpec() {
        return { title: '活动', bg: 'grouped', cls: 'xhl-det', render(el) {
          const ref = HL.refDay(), a = HL.act(ref), g = HL.ACT_GOAL, F = [HL.moveH, HL.exH, HL.standH];
          el.innerHTML = '<div class="xhl-actday">' + (ref ? '昨天' : '今天') + '</div><div class="xhl-actbig">' + X.rings(a.map((v, i) => v / g[i]), 196, { sw: 0.125 }) + '</div>' +
            '<div class="xhl-actstats">' + RN.map((t, i) => '<div><small>' + t + '</small><b class="xhl-c' + i + '">' + a[i] + '/' + g[i] + '<em>' + UNITS[i] + '</em></b></div>').join('') + '</div>' +
            RN.map((t, i) => '<div class="xhl-card"><div class="xhl-ch xhl-c' + i + '"><b>' + t + '</b><span class="xhl-ct">' + Math.round(a[i] / g[i] * 100) + '%</span></div><div class="xhl-chart xhl-ac" data-i="' + i + '"></div></div>').join('');
          U.qa('.xhl-ac', el).forEach(c => {
            const i = +c.getAttribute('data-i'), vals = [];
            for (let h = 0; h < 24; h++) vals.push(F[i](ref, h));
            c.innerHTML = HL.chartSVG({ vals, labels: [0, 6, 12, 18].map(h => ({ i: h, t: h + '时' })) }, {}, c.clientWidth || api.screen.w - 64, 120, X.RING_C[i][0]);
          });
        } };
      }

      /* ---------- 共享 / 浏览 ---------- */
      function shareSpec() {
        let sharing = api.store.get('sharing', []);
        return { title: '共享', large: true, bg: 'grouped', render(el, page) {
          const paint = () => {
            el.innerHTML = '<div class="xhl-share"><div class="xhl-share-art"><span>' + NS.avatarHTML('林小满', 64, { color: '#a3adbd' }) + '</span><i>' + NS.sf('heart-fill', { size: 26, color: '#fff' }) + '</i><span>' + NS.avatarHTML('妈妈', 64, { color: '#c7a98a' }) + '</span></div>' +
              '<b>与他人共享健康数据</b><p>你可以安全地与家人和朋友共享健康数据，让他们了解你的状况。共享的数据经过加密，你可以随时停止共享。</p><button class="xhl-btn">与他人共享</button></div>';
            U.q('.xhl-btn', el).addEventListener('click', () => api.sheet({ title: '选择联系人', items: ['妈妈', '周以宁', '林知夏', '唐果'].filter(n => !sharing.includes(n)).map(n => ({ text: n, onTap: () => { sharing.push(n); api.store.set('sharing', sharing); paint(); } })) }));
            ui.list(el, [sharing.length ? { header: '你正在共享给', footer: '对方可以看到你的步数、睡眠和心率。轻点联系人可停止共享。', rows: sharing.map(n => ({ title: n, subtitle: '步数、睡眠、心率', icon: { html: NS.avatarHTML(n, 36) }, iconSize: 36,
              onTap: () => api.sheet({ title: n, items: [{ text: '停止共享', style: 'destructive', onTap: () => { sharing = sharing.filter(x => x !== n); api.store.set('sharing', sharing); paint(); } }] }) })) } : null,
              { header: '与你共享', rows: [{ title: '妈妈', subtitle: '步数、睡眠、心率', icon: { html: NS.avatarHTML('妈妈', 36, { color: '#c7a98a' }) }, iconSize: 36, chevron: true, onTap: () => page.nav.push(momSpec()) }] }]);
          };
          paint();
        } };
      }
      function momSpec() {
        return { title: '妈妈', bg: 'grouped', render(el) {
          el.innerHTML = '<div class="xhl-prof">' + NS.avatarHTML('妈妈', 72, { color: '#c7a98a' }) + '<b>妈妈</b></div>';
          ui.list(el, [{ header: '今天', rows: [['步数', '8,214 步', 'flame-fill', '#ff6a2b'], ['步行 + 跑步距离', '5.6 公里', 'flame-fill', '#ff6a2b'], ['睡眠', '7 小时 40 分钟', 'bed-fill', '#2fb5c5'], ['静息心率', '66 次/分', 'heart-fill', '#ff2d55']]
            .map(x => ({ title: x[0], value: x[1], icon: { sf: x[2], color: x[3] } })) }, { footer: '妈妈正在与你共享以上健康数据。' }]);
        } };
      }
      function browseSpec() {
        let listEl;
        const paint = q => {
          listEl.innerHTML = '';
          const rows = CATS.filter(c => !q || c[0].includes(q)).map(c => ({ title: c[0], icon: { sf: c[1], color: c[2] }, chevron: true, onTap: () => listEl.navRef.push(catSpec(c)) }));
          ui.list(listEl, [{ header: '健康类别', rows: rows.length ? rows : [{ title: '无结果' }] }]);
        };
        return { title: '浏览', large: true, bg: 'grouped', search: { placeholder: '搜索', onInput: v => paint(v) },
          render(el, page) { listEl = el; el.navRef = page.nav; paint(''); } };
      }
      function catSpec(c) {
        return { title: c[0], bg: 'grouped', render(el, page) {
          const ref = HL.refDay();
          ui.list(el, [{ rows: c[3].map(k => ({ title: MET[k].t, icon: { sf: MET[k].ic, color: c[2] }, chevron: true, onTap: () => open(page.nav, k),
            value: k === 'sleep' ? Math.floor(HL.sleep(ref)) + ' 小时' : k === 'hr' ? HL.series(MET.hr, 0).agg.join('–') : X.fmt(MET[k].day(ref), MET[k].dec) + ' ' + MET[k].unit })).concat(c[4].map(x => ({ title: x[0], value: x[1], icon: { sf: c[1], color: c[2] } }))) }]);
        } };
      }

      const tabs = ui.tabs(view, [
        { id: 'sum', title: '摘要', icon: 'heart-fill', render: el => ui.nav(el, sumSpec()) },
        { id: 'share', title: '共享', icon: 'person-2-fill', render: el => ui.nav(el, shareSpec()) },
        { id: 'browse', title: '浏览', icon: 'square-grid-2x2-fill', render: el => ui.nav(el, browseSpec()) }
      ]);
      return {
        onAction(a) { tabs.select('sum'); const nav = tabs.nav('sum'); if (nav.stack.length > 1) nav.popToRoot(); setTimeout(() => open(nav, a), 60); },
        onShow() { const n = tabs.nav('sum'); if (n && n.stack[0].repaint && n.stack.length === 1) n.stack[0].repaint(); }
      };
    }
  });
})();

/* ===========================================================
   股市 stocks（自选列表 + 迷你走势、涨跌幅胶囊、个股详情卡片 + 可触摸走势图、热门新闻）
   数据全部虚构；涨跌颜色默认"红涨绿跌"（中国大陆地区习惯），可在菜单里切换
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const ALL = [
    ['000001.SS', '上证指数', 3368.07, 3347.36, 1], ['399001.SZ', '深证成指', 10862.15, 10903.88, 1], ['HSI', '恒生指数', 20385.41, 20172.66, 1],
    ['XHKJ', '星河科技', 186.42, 181.20], ['YSDZ', '远山电子', 42.18, 43.05], ['YFQC', '云帆汽车', 97.60, 94.81], ['QHSP', '青禾食品', 23.37, 23.52],
    ['JLNY', '鲸落能源', 15.82, 15.21], ['CGYY', '晨光医药', 61.05, 62.40], ['BCBD', '北辰半导体', 128.90, 120.33],
    ['HOWL', '海鸥物流', 33.61, 33.12], ['MSYL', '木森园林', 8.77, 8.95], ['TXHK', '天行航空', 12.46, 12.30]
  ];
  const DEF = ['000001.SS', '399001.SZ', 'HSI', 'XHKJ', 'YSDZ', 'YFQC', 'QHSP', 'JLNY', 'CGYY', 'BCBD'];
  const RANGES = ['1天', '1周', '1个月', '3个月', '6个月', '年初至今', '1年'];
  const NEWS = [
    ['晨星财经', '星河科技发布新一代 AI 芯片，盘中股价一度涨超 4%', 38, ['#1d3557', '#457b9d']],
    ['南方财讯', '新能源车 11 月销量预期上调，云帆汽车获多家机构增持', 95, ['#2a9d8f', '#264653']],
    ['第一经济', '半导体板块持续走强，北辰半导体股价创年内新高', 160, ['#6d597a', '#355070']],
    ['蓝鲸科技', '消费复苏信号显现，食品饮料板块走势分化', 260, ['#e76f51', '#f4a261']],
    ['晨星财经', '三大指数集体收涨，沪市成交额重回五千亿元上方', 420, ['#bc4749', '#6a994e']]
  ];
  const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const md = d => (d.getMonth() + 1) + '月' + d.getDate() + '日';

  function marketState() {
    const d = new Date(), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    const trading = wd > 0 && wd < 6;
    const open = trading && ((m >= 570 && m < 690) || (m >= 780 && m < 900));
    let pts = 48;
    if (trading && m >= 570 && m < 900) pts = Math.max(2, m < 690 ? Math.floor((m - 570) / 5) + 1 : m < 780 ? 24 : 24 + Math.floor((m - 780) / 5) + 1);
    return { open, pts: Math.min(48, pts) };
  }
  /* 交易日（倒推，跳过周末） */
  function tradingDays(n) {
    const out = [], d = new Date(); d.setHours(15, 0, 0, 0);
    if (d.getDay() === 0) d.setDate(d.getDate() - 2); else if (d.getDay() === 6) d.setDate(d.getDate() - 1);
    while (out.length < n) { if (d.getDay() > 0 && d.getDay() < 6) out.unshift(new Date(d)); d.setDate(d.getDate() - 1); }
    return out;
  }
  function walk(seed, n, start, end, vol) {
    const r = X.rng(seed), w = [0];
    for (let i = 1; i < n; i++) w.push(w[i - 1] + (r() + r() + r() - 1.5) * vol);
    return w.map((x, i) => { const t = n > 1 ? i / (n - 1) : 1; return start + (end - start) * t + (x - w[n - 1] * t) * end; });
  }
  /* 生成某只股票某个时间范围的走势 */
  function series(st, rk) {
    const ms = marketState();
    if (rk === 0) {
      const vals = walk(st.s + 'd' + new Date().toDateString(), ms.pts, st.pc, st.p, 0.0028);
      const tm = i => { const m = i < 24 ? 570 + i * 5 : 780 + (i - 24) * 5; return Math.floor(m / 60) + ':' + U.pad(m % 60); };
      return { vals, n: 48, base: st.pc, labels: [[6, '10时'], [18, '11时'], [24, '13时'], [36, '14时']], at: tm };
    }
    const cfg = [null, [5, 16], [22, 1], [64, 1], [125, 1], [0, 1], [245, 1]][rk];
    let days = cfg[0];
    if (rk === 5) { const j = new Date(new Date().getFullYear(), 0, 1); days = Math.max(5, Math.round((Date.now() - j) / 864e5 * 0.69)); }
    const ds = tradingDays(days), n = days * cfg[1];
    const r = X.rng(st.s + 'r' + rk)();
    const start = st.p / (1 + (r - 0.42) * 0.09 * Math.sqrt(days / 5));
    const vals = walk(st.s + 'w' + rk, n, start, st.p, rk === 1 ? 0.004 : 0.011);
    const labels = [];
    let lastM = -1;
    ds.forEach((d, i) => {
      const k = i * cfg[1];
      if (rk === 1) labels.push([k, WD[d.getDay()]]);
      else if (rk === 2) { if (i % 5 === 1) labels.push([k, d.getDate() + '日']); }
      else if (d.getMonth() !== lastM && i > 0) { lastM = d.getMonth(); if (rk !== 6 || d.getMonth() % 2 === 0) labels.push([k, (d.getMonth() + 1) + '月']); }
      if (i === 0) lastM = d.getMonth();
    });
    return { vals, n, base: vals[0], labels, at: i => { const d = ds[Math.min(ds.length - 1, Math.floor(i / cfg[1]))]; return rk === 1 ? md(d) + ' ' + WD[d.getDay()] : d.getFullYear() + '年' + md(d); } };
  }
  function spark(st) {
    const s = series(st, 0), w = 62, h = 34;
    const lo = Math.min(st.pc, Math.min.apply(null, s.vals)), hi = Math.max(st.pc, Math.max.apply(null, s.vals));
    const L = X.line(s.vals, w * (s.vals.length - 1) / 47, h, { min: lo - (hi - lo) * 0.08, max: hi + (hi - lo) * 0.08, n: s.vals.length });
    const by = L.y(st.pc).toFixed(1);
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><line x1="0" x2="' + w + '" y1="' + by + '" y2="' + by + '" class="xsk-base"/><path d="' + L.d + '" class="xsk-ln ' + (st.p >= st.pc ? 'up' : 'dn') + '"/></svg>';
  }
  const fp = (v, idx) => X.fmt(v, 2);
  function chg(st, mode) {
    const d = st.p - st.pc, pct = d / st.pc * 100, sg = d >= 0 ? '+' : '';
    if (mode === 1) return sg + X.fmt(d, 2);
    if (mode === 2) return st.idx ? sg + pct.toFixed(2) + '%' : (st.cap || '—');
    return sg + pct.toFixed(2) + '%';
  }
  NS.xtras.stocks = { ALL, DEF, RANGES, NEWS, series, spark, chg, fp, marketState, md };
})();
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras, SK = X.stocks;
  const niceStep = raw => { const m = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };
  function lastClose() {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (m < 900) d.setDate(d.getDate() - 1);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
    return SK.md(d) + ' 15:00';
  }
  const big = v => v >= 1e8 ? (v / 1e8).toFixed(2) + '亿' : Math.round(v / 1e4) + '万';
  const ago = m => m < 60 ? m + ' 分钟前' : Math.floor(m / 60) + ' 小时前';
  let gid = 0;
  function newsArt(c, seed) {
    const r = X.rng(seed); let y = 60, d = 'M0 ' + y;
    for (let x = 8; x <= 200; x += 8) { y = Math.max(14, Math.min(96, y + (r() - 0.52) * 22)); d += 'L' + x + ' ' + y.toFixed(1); }
    return '<div class="xsk-nimg" style="background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')"><svg viewBox="0 0 200 110" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2.4"/><path d="' + d + 'L200 110L0 110Z" fill="rgba(255,255,255,.14)"/></svg></div>';
  }

  NS.defineApp({
    id: 'stocks', name: '股市', icon: 'stocks', category: 'finance',
    shortcuts: [{ title: '搜索', icon: 'magnifyingglass', action: 'search' }],
    render(view, api) {
      const ui = api.ui;
      const stocks = SK.ALL.map(a => {
        const r = X.rng('cap' + a[0]), dv = X.rng(a[0] + new Date().toDateString());
        const st = { s: a[0], n: a[1], idx: !!a[4], p: +(a[2] * (1 + (dv() - 0.5) * 0.012)).toFixed(2), pc: +(a[3] * (1 + (dv() - 0.5) * 0.008)).toFixed(2) };
        if (!st.idx) { st.shares = (8 + r() * 140) * 1e8; st.pe = (12 + r() * 40).toFixed(2); st.div = (r() * 2.2).toFixed(2) + '%'; }
        st.cap = st.idx ? '' : X.fmt(st.p * st.shares / 1e8, 0) + '亿';
        st.vol = (st.idx ? 3.2e10 : st.shares * 0.011) * (0.6 + r());
        return st;
      });
      const by = s => stocks.find(x => x.s === s);
      let list = api.store.get('list', SK.DEF.slice()), mode = api.store.get('mode', 0), cn = api.store.get('cn', true);
      const appEl = view.parentNode;
      appEl.classList.add('xsk-app'); appEl.classList.toggle('xsk-cn', cn);
      let listEl = null, q = '', detailUpd = null, mainPage = null;

      function rowHTML(st, add) {
        return '<div class="xsk-row" data-s="' + st.s + '"><div class="xsk-nm"><b>' + U.esc(st.s) + '</b><span>' + U.esc(st.n) + '</span></div>' +
          '<div class="xsk-sp">' + SK.spark(st) + '</div><div class="xsk-pr"><b>' + X.fmt(st.p, 2) + '</b>' +
          (add ? '<button class="xsk-add ios-btn" data-s="' + st.s + '">' + NS.sf('plus-circle-fill', { size: 26 }) + '</button>'
            : '<button class="xsk-pill ' + (st.p >= st.pc ? 'up' : 'dn') + '">' + SK.chg(st, mode) + '</button>') + '</div></div>';
      }
      function paint() {
        if (!listEl) return;
        const items = q ? stocks.filter(st => (st.s + st.n).toLowerCase().includes(q.toLowerCase())) : list.map(by).filter(Boolean);
        listEl.innerHTML = (q ? '<div class="xsk-h">' + (items.length ? '代码与名称' : '无结果') + '</div>' : '<div class="xsk-h">我的自选<span class="xsk-sort">' + NS.sf('chevron-up-down', { size: 13, weight: 2.4 }) + '</span></div>') +
          items.map(st => rowHTML(st, q && !list.includes(st.s))).join('');
      }
      function paintLive() {
        U.qa('.xsk-row', listEl || view).forEach(r => {
          const st = by(r.getAttribute('data-s')), pill = U.q('.xsk-pill', r);
          U.q('.xsk-pr b', r).textContent = X.fmt(st.p, 2);
          if (pill) { pill.textContent = SK.chg(st, mode); pill.className = 'xsk-pill ' + (st.p >= st.pc ? 'up' : 'dn'); }
        });
      }
      function menu(el) {
        const setMode = m => { mode = m; api.store.set('mode', m); paintLive(); };
        const setCn = v => { cn = v; api.store.set('cn', v); appEl.classList.toggle('xsk-cn', v); };
        api.sheet({ menu: true, anchor: el, items: [
          { text: '编辑自选股', icon: 'list-bullet', onTap: editList },
          { text: '显示涨跌幅', checked: mode === 0, sep: true, onTap: () => setMode(0) },
          { text: '显示价格变化', checked: mode === 1, onTap: () => setMode(1) },
          { text: '显示市值', checked: mode === 2, onTap: () => setMode(2) },
          { text: '红涨绿跌', checked: cn, sep: true, onTap: () => setCn(true) },
          { text: '绿涨红跌', checked: !cn, onTap: () => setCn(false) }
        ] });
      }
      function sortMenu(el) {
        const sortBy = f => { list = list.slice().sort((a, b) => f(by(a), by(b))); api.store.set('list', list); paint(); };
        api.sheet({ menu: true, anchor: el, items: [
          { text: '按名称排序', icon: 'textformat', onTap: () => sortBy((a, b) => a.n.localeCompare(b.n, 'zh')) },
          { text: '按涨跌幅排序', icon: 'chart-line', onTap: () => sortBy((a, b) => (b.p - b.pc) / b.pc - (a.p - a.pc) / a.pc) },
          { text: '按价格排序', icon: 'arrow-down', onTap: () => sortBy((a, b) => b.p - a.p) },
          { text: '恢复默认顺序', icon: 'arrow-clockwise', sep: true, onTap: () => { list = SK.DEF.filter(x => list.includes(x)).concat(list.filter(x => !SK.DEF.includes(x))); api.store.set('list', list); paint(); } }
        ] });
      }
      function editList() {
        X.sheet(api, { title: '我的自选', cls: 'grouped', right: [{ text: '完成', bold: true }], onClose: paint, render(c) {
          const draw = () => {
            c.innerHTML = '';
            ui.list(c, [{ footer: '轻点红色按钮从自选股中移除。在搜索栏中可以添加新的股票。', rows: list.map(s => ({ title: s, subtitle: by(s).n,
              icon: { html: '<span class="xsk-minus">' + NS.sf('minus-circle-fill', { size: 23, color: 'var(--ios-red)' }) + '</span>' }, iconSize: 26,
              onTap: () => { list = list.filter(x => x !== s); api.store.set('list', list); draw(); } })) }]);
            c.firstChild.style.marginTop = '8px';
          };
          draw();
        } });
      }
      function news(el) {
        el.innerHTML = '<div class="xsk-nh"><b>热门新闻</b><span>财经资讯</span></div>' + SK.NEWS.map((n, i) => i === 0
          ? '<div class="xsk-nbig" data-i="0">' + newsArt(n[3], 'n0') + '<div class="xsk-nt"><small>' + n[0] + '</small><b>' + n[1] + '</b><span>' + ago(n[2]) + '</span></div></div>'
          : '<div class="xsk-nrow" data-i="' + i + '"><div class="xsk-nt"><small>' + n[0] + '</small><b>' + n[1] + '</b><span>' + ago(n[2]) + '</span></div>' + newsArt(n[3], 'n' + i) + '</div>').join('');
        U.on(el, 'click', '[data-i]', (e, b) => article(SK.NEWS[+b.getAttribute('data-i')]));
      }
      function article(n) {
        X.sheet(api, { right: [{ icon: 'xmark', size: 20 }], title: '', render(c) {
          c.innerHTML = '<div class="xsk-art">' + newsArt(n[3], n[1]) + '<small>' + n[0] + ' · ' + ago(n[2]) + '</small><h1>' + n[1] + '</h1>' +
            '<p>本报讯　受多重利好因素推动，相关板块今日表现活跃。分析人士指出，行业基本面持续改善，叠加政策面支持，市场情绪明显回暖。</p>' +
            '<p>从资金面看，北向资金今日净流入超过 40 亿元，主要集中在科技与新能源领域。多家机构在最新发布的研究报告中上调了相关公司的盈利预测。</p>' +
            '<p>不过也有观点提醒，短期涨幅较大的个股存在回调风险，投资者应注意控制仓位，理性看待市场波动。</p><p class="xsk-disc">以上内容为虚构示例，不构成任何投资建议。</p></div>';
        } });
      }

      /* ---------- 个股详情（卡片式） ---------- */
      function openDetail(st) {
        let rk = 0, cur = null, L = null, cw = 0, chartEl, dp;
        X.sheet(api, { cls: 'xsk-sheet', onClose() { detailUpd = null; }, render(c, sh) {
          c.innerHTML = '<div class="xsk-d"><div class="xsk-dh"><div class="xsk-dt"><b>' + U.esc(st.s) + '</b><span>' + U.esc(st.n) + '</span></div>' +
            '<button class="xsk-x">' + NS.sf('xmark', { size: 14, weight: 2.8 }) + '</button></div><div class="xsk-dp"></div>' +
            '<div class="xsk-rng ios-hscroll"><div class="xsk-rng-in">' + SK.RANGES.map((t, i) => '<button data-i="' + i + '"' + (i ? '' : ' class="on"') + '>' + t + '</button>').join('') + '</div></div>' +
            '<div class="xsk-chart"></div><div class="xsk-stats"></div><div class="xsk-nh"><b>相关新闻</b></div><div class="xsk-dnews"></div></div>';
          dp = U.q('.xsk-dp', c); chartEl = U.q('.xsk-chart', c);
          U.q('.xsk-x', c).addEventListener('click', () => sh.close());
          U.on(c, 'click', '.xsk-rng button', (e, b) => { rk = +b.getAttribute('data-i'); U.qa('.xsk-rng button', c).forEach(x => x.classList.toggle('on', x === b)); draw(); });
          const rel = SK.NEWS.filter(n => n[1].includes(st.n));
          U.q('.xsk-dnews', c).innerHTML = (rel.length ? rel : SK.NEWS.slice(-2)).map(n => '<div class="xsk-nrow"><div class="xsk-nt"><small>' + n[0] + '</small><b>' + n[1] + '</b><span>' + ago(n[2]) + '</span></div>' + newsArt(n[3], n[1]) + '</div>').join('');
          stats(U.q('.xsk-stats', c));
          api.pan(chartEl, { axis: 'x', threshold: 2, start(p, e) { pick(e.clientX); }, move(p, e) { pick(e.clientX); }, end: unpick, cancel: unpick, tap(p, e) { pick(e.clientX); api.timeout(unpick, 1500); } });
          detailUpd = () => { if (!chartEl.classList.contains('sel')) head(); };
          requestAnimationFrame(draw);
        } });
        function head(i) {
          const base = rk === 0 ? st.pc : cur.vals[0], price = i != null ? cur.vals[i] : st.p, d = price - base, up = d >= 0, ms = SK.marketState();
          dp.innerHTML = '<b>' + X.fmt(price, 2) + '</b><span class="xsk-dc ' + (up ? 'up' : 'dn') + '">' + (up ? '+' : '') + X.fmt(d, 2) + '（' + (up ? '+' : '') + (d / base * 100).toFixed(2) + '%）</span>' +
            '<small>' + (i != null ? cur.at(i) : rk === 0 ? (ms.open ? '交易中 · 实时' : '收盘 · ' + lastClose()) : SK.RANGES[rk] + ' 涨跌') + '</small>';
        }
        function draw() {
          cur = SK.series(st, rk);
          const W = chartEl.clientWidth || api.screen.w - 32, H = 224, AX = 48, TOP = 10, BOT = 24, ch = H - TOP - BOT;
          cw = W - AX;
          const all = cur.vals.concat(rk === 0 ? [st.pc] : []);
          let lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
          const pad = (hi - lo) * 0.12 || hi * 0.01; lo -= pad; hi += pad;
          L = X.line(cur.vals, cw * (cur.vals.length - 1) / (cur.n - 1), ch, { min: lo, max: hi, n: cur.vals.length });
          const up = cur.vals[cur.vals.length - 1] >= (rk === 0 ? st.pc : cur.vals[0]), cls = up ? 'up' : 'dn', id = 'xskg' + (++gid);
          let step = niceStep((hi - lo) / 4); if (Math.floor(hi / step) - Math.ceil(lo / step) < 2) step /= 2;
          let g = '';
          for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
            const y = L.y(v).toFixed(1);
            g += '<line x1="0" x2="' + cw + '" y1="' + y + '" y2="' + y + '" class="xsk-gl"/><text x="' + (cw + 6) + '" y="' + (+y + 4) + '" class="xsk-ax">' + X.fmt(v, step < 1 ? 2 : 0) + '</text>';
          }
          cur.labels.forEach(l => { const x = (l[0] / (cur.n - 1) * cw).toFixed(1); g += '<line x1="' + x + '" x2="' + x + '" y1="0" y2="' + ch + '" class="xsk-vl"/><text x="' + (+x + 3) + '" y="' + (ch + 17) + '" class="xsk-ax">' + l[1] + '</text>'; });
          if (rk === 0) { const y = L.y(st.pc).toFixed(1); g += '<line x1="0" x2="' + cw + '" y1="' + y + '" y2="' + y + '" class="xsk-base"/>'; }
          g += '<path d="' + L.area.replace(/L0 [\d.]+Z$/, 'L0 ' + ch + 'Z') + '" fill="url(#' + id + ')"/><path d="' + L.d + '" class="xsk-ln ' + cls + '"/>' +
            '<line class="xsk-rule" x1="0" x2="0" y1="0" y2="' + ch + '"/><circle class="xsk-dot ' + cls + '" r="5.5" cx="0" cy="0"/>';
          chartEl.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" class="xsk-gs ' + cls + '" stop-opacity=".3"/><stop offset="1" class="xsk-gs ' + cls + '" stop-opacity="0"/></linearGradient></defs><g transform="translate(0,' + TOP + ')">' + g + '</g></svg>';
          chartEl.classList.remove('sel');
          head();
        }
        function pick(cx) {
          const svg = U.q('svg', chartEl); if (!svg || !L) return;
          const r = svg.getBoundingClientRect(), x = (cx - r.left) * svg.viewBox.baseVal.width / r.width;
          const i = U.clamp(Math.round(x / cw * (cur.n - 1)), 0, cur.vals.length - 1), pt = L.pts[i];
          const rule = U.q('.xsk-rule', svg), dot = U.q('.xsk-dot', svg);
          rule.setAttribute('x1', pt[0]); rule.setAttribute('x2', pt[0]); dot.setAttribute('cx', pt[0]); dot.setAttribute('cy', pt[1]);
          chartEl.classList.add('sel'); head(i);
        }
        function unpick() { chartEl.classList.remove('sel'); head(); }
        function stats(el) {
          const d1 = SK.series(st, 0).vals, yr = SK.series(st, 6).vals, mx = a => Math.max.apply(null, a), mn = a => Math.min.apply(null, a);
          const it = [['开盘', X.fmt(d1[0], 2)], ['最高', X.fmt(mx(d1), 2)], ['最低', X.fmt(mn(d1), 2)], ['成交量', big(st.vol)], ['市盈率', st.idx ? '—' : st.pe],
            ['市值', st.idx ? '—' : st.cap], ['52周最高', X.fmt(Math.max(mx(yr), mx(d1)), 2)], ['52周最低', X.fmt(Math.min(mn(yr), mn(d1)), 2)], ['平均成交量', big(st.vol * 0.92)], ['收益率', st.idx ? '—' : st.div]];
          el.innerHTML = [0, 1].map(col => '<div>' + it.filter((x, i) => i % 2 === col).map(x => '<p><span>' + x[0] + '</span><b>' + x[1] + '</b></p>').join('') + '</div>').join('');
        }
      }

      const nav = ui.nav(view, {
        title: '股市', large: true, bg: 'plain', cls: 'xsk-main',
        search: { placeholder: '搜索', onInput: v => { q = v; paint(); } },
        right: [{ icon: 'ellipsis-circle', onTap: (e, el) => menu(el) }],
        render(el, page) {
          mainPage = page;
          U.q('.ios-large-title', page.el).insertAdjacentHTML('afterend', '<div class="xsk-date">' + SK.md(new Date()) + '</div>');
          el.innerHTML = '<div class="xsk-list"></div><div class="xsk-news"></div>';
          listEl = U.q('.xsk-list', el);
          paint(); news(U.q('.xsk-news', el));
          listEl.addEventListener('click', e => {
            const add = e.target.closest('.xsk-add');
            if (add) { e.stopPropagation(); list.push(add.getAttribute('data-s')); api.store.set('list', list); api.toast('已添加到“我的自选”'); paint(); return; }
            const so = e.target.closest('.xsk-sort');
            if (so) { sortMenu(so); return; }
            if (e.target.closest('.xsk-pill')) { mode = (mode + 1) % 3; api.store.set('mode', mode); paintLive(); return; }
            const r = e.target.closest('.xsk-row'); if (r) openDetail(by(r.getAttribute('data-s')));
          });
        }
      });
      api.interval(() => {
        if (!api.isActive() || !SK.marketState().open) return;
        stocks.forEach(st => { st.p = +(st.p * (1 + (Math.random() - 0.5) * 0.0011)).toFixed(2); if (!st.idx) st.cap = X.fmt(st.p * st.shares / 1e8, 0) + '亿'; });
        paintLive(); if (detailUpd) detailUpd();
      }, 3000);
      return {
        onAction(a) { if (a === 'search' && mainPage && mainPage.searchBar) setTimeout(() => mainPage.searchBar.input.focus(), 300); },
        onShow() { const t = U.q('.xsk-date', view); if (t) t.textContent = SK.md(new Date()); }
      };
    }
  });
})();

/* ===========================================================
   翻译 translate（离线短语表 + 逐词词典；翻译 / 相机 / 对话 / 收藏）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const PH = [
    ['你好', 'Hello'], ['您好', 'Hello'], ['谢谢', 'Thank you'], ['谢谢你', 'Thank you'], ['非常感谢', 'Thank you very much'], ['不客气', 'You\'re welcome'],
    ['早上好', 'Good morning'], ['下午好', 'Good afternoon'], ['晚上好', 'Good evening'], ['晚安', 'Good night'], ['再见', 'Goodbye'],
    ['对不起', 'I\'m sorry'], ['没关系', 'It\'s okay'], ['请问洗手间在哪里', 'Excuse me, where is the restroom?'], ['洗手间在哪里', 'Where is the restroom?'],
    ['多少钱', 'How much is it?'], ['这个多少钱', 'How much is this?'], ['我想要一杯咖啡', 'I\'d like a cup of coffee'], ['请给我一杯水', 'Could I have a glass of water, please?'],
    ['今天天气怎么样', 'How\'s the weather today?'], ['今天天气很好', 'The weather is nice today'], ['我不明白', 'I don\'t understand'], ['我听不懂', 'I don\'t understand'],
    ['你会说中文吗', 'Do you speak Chinese?'], ['你会说英语吗', 'Do you speak English?'], ['请再说一遍', 'Could you say that again?'], ['请说慢一点', 'Please speak more slowly'],
    ['我迷路了', 'I\'m lost'], ['地铁站怎么走', 'How do I get to the subway station?'], ['最近的地铁站在哪里', 'Where is the nearest subway station?'],
    ['可以帮我拍张照吗', 'Could you take a photo for me?'], ['我对花生过敏', 'I\'m allergic to peanuts'], ['请结账', 'Check, please'], ['买单', 'Check, please'],
    ['这个怎么用', 'How do I use this?'], ['很高兴认识你', 'Nice to meet you'], ['我叫林小满', 'My name is Lin Xiaoman'], ['我来自中国', 'I\'m from China'],
    ['生日快乐', 'Happy birthday'], ['新年快乐', 'Happy New Year'], ['好久不见', 'Long time no see'], ['你吃饭了吗', 'Have you eaten yet?'],
    ['现在几点了', 'What time is it now?'], ['附近有餐厅吗', 'Is there a restaurant nearby?'], ['我需要帮助', 'I need help'], ['请叫救护车', 'Please call an ambulance'],
    ['我要去机场', 'I need to go to the airport'], ['可以刷卡吗', 'Can I pay by card?'], ['有无线网络吗', 'Is there Wi-Fi here?'], ['无线网络密码是多少', 'What\'s the Wi-Fi password?'],
    ['我想退房', 'I\'d like to check out'], ['我预订了房间', 'I have a reservation'], ['太贵了', 'It\'s too expensive'], ['可以便宜一点吗', 'Can you give me a discount?'],
    ['很好吃', 'It\'s delicious'], ['我爱你', 'I love you'], ['你叫什么名字', 'What\'s your name?'], ['你好吗', 'How are you?'], ['我很好', 'I\'m fine'],
    ['祝你好运', 'Good luck'], ['周末愉快', 'Have a nice weekend'], ['一路平安', 'Have a safe trip'], ['欢迎', 'Welcome'], ['欢迎光临', 'Welcome'],
    ['出口', 'Exit'], ['入口', 'Entrance'], ['禁止吸烟', 'No smoking'], ['小心地滑', 'Caution: wet floor'], ['营业中', 'Open'], ['今日推荐', 'Today\'s specials'],
    ['拿铁', 'Latte'], ['美式咖啡', 'Americano'], ['抹茶蛋糕', 'Matcha cake'], ['有的，步行大约五分钟', 'Yes, it\'s about a five-minute walk'],
    ['请问附近有地铁站吗', 'Excuse me, is there a subway station nearby?'], ['往前走，然后左转', 'Go straight ahead, then turn left'],
    ['非常感谢你的帮助', 'Thank you so much for your help'], ['祝你玩得开心', 'Have fun'], ['我们一起吃午饭吧', 'Let\'s have lunch together']
  ];
  const WZ = ('我 I|你 you|您 you|他 he|她 she|它 it|我们 we|你们 you|他们 they|是 is|不 not|没有 don\'t have|有 have|的 |很 very|非常 very|好 good|喜欢 like|爱 love|想 want to|要 want|去 go to|来 come|' +
    '吃 eat|喝 drink|看 look at|听 listen to|说 speak|买 buy|卖 sell|做 do|学习 study|工作 work|睡觉 sleep|跑步 run|走 walk|玩 play|写 write|读 read|知道 know|认识 know|觉得 think|帮助 help|等 wait|' +
    '今天 today|明天 tomorrow|昨天 yesterday|现在 now|早上 morning|晚上 evening|周末 weekend|时间 time|天气 weather|朋友 friend|家 home|家人 family|妈妈 mom|爸爸 dad|学校 school|公司 company|' +
    '医院 hospital|商店 store|超市 supermarket|公园 park|机场 airport|酒店 hotel|餐厅 restaurant|咖啡 coffee|茶 tea|水 water|米饭 rice|面条 noodles|苹果 apple|书 book|电影 movie|音乐 music|' +
    '手机 phone|电脑 computer|照片 photo|猫 cat|狗 dog|车 car|地铁 subway|票 ticket|钱 money|大 big|小 small|多 many|少 few|新 new|旧 old|热 hot|冷 cold|快 fast|慢 slow|漂亮 beautiful|' +
    '开心 happy|累 tired|饿 hungry|贵 expensive|便宜 cheap|一起 together|和 and|在 at|哪里 where|什么 what|谁 who|为什么 why|怎么 how|吗 |了 |呢 |吧 |个 |一 one|二 two|两 two|三 three|四 four|' +
    '五 five|六 six|七 seven|八 eight|九 nine|十 ten|杯 cup of|天 day|年 year|月 month|中国 China|中文 Chinese|英语 English|上海 Shanghai|北京 Beijing|成都 Chengdu|下雨 rain|雨 rain|雪 snow|' +
    '太阳 sun|山 mountain|海 sea|花 flower|树 tree|这 this|那 that|这个 this|那个 that|也 also|还 still|都 all|已经 already|可以 can|会 can|能 can|应该 should|请 please|再 again|最 most|真 really|太 too|' +
    '城市 city|路 road|火车 train|房间 room|午饭 lunch|晚饭 dinner|早饭 breakfast|蛋糕 cake|好吃 delicious|聊天 chat|旅行 travel|散步 take a walk|下午 afternoon|上班 go to work|回家 go home').split('|');
  const WE = ('i 我|you 你|he 他|she 她|it 它|we 我们|they 他们|am 是|is 是|are 是|was 是|were 是|be 是|not 不|have 有|has 有|like 喜欢|love 爱|want 想要|go 去|going 去|went 去了|come 来|eat 吃|' +
    'drink 喝|see 看见|look 看|watch 看|listen 听|speak 说|say 说|buy 买|do 做|study 学习|learn 学习|work 工作|sleep 睡觉|run 跑步|walk 散步|play 玩|read 读|write 写|know 知道|think 认为|help 帮助|need 需要|' +
    'today 今天|tomorrow 明天|yesterday 昨天|now 现在|morning 早上|evening 晚上|night 夜晚|weekend 周末|time 时间|weather 天气|friend 朋友|friends 朋友们|home 家|family 家人|school 学校|company 公司|' +
    'hospital 医院|store 商店|shop 商店|park 公园|airport 机场|hotel 酒店|restaurant 餐厅|coffee 咖啡|tea 茶|water 水|rice 米饭|apple 苹果|book 书|books 书|movie 电影|music 音乐|phone 手机|' +
    'computer 电脑|photo 照片|cat 猫|dog 狗|car 汽车|subway 地铁|ticket 票|money 钱|big 大|small 小|new 新|old 旧|hot 热|cold 冷|fast 快|slow 慢|beautiful 美丽|happy 开心|tired 累|hungry 饿|' +
    'good 好|great 很棒|nice 不错|bad 坏|very 很|and 和|with 和|in 在|at 在|on 在|to 到|from 从|of 的|the |a 一个|an 一个|this 这个|that 那个|where 哪里|what 什么|who 谁|why 为什么|how 怎么|' +
    'please 请|thank 谢谢|thanks 谢谢|yes 是的|no 不|can 可以|will 会|my 我的|your 你的|me 我|us 我们|our 我们的|sun 太阳|rain 雨|snow 雪|mountain 山|sea 大海|flower 花|tree 树|city 城市|' +
    'street 街道|train 火车|bus 公交车|station 车站|room 房间|day 天|year 年|one 一|two 二|three 三|hello 你好|hi 嗨|bye 再见|sorry 对不起|welcome 欢迎|china 中国|chinese 中文|english 英语|' +
    "it's 这是|i'm 我是|don't 不|food 食物|delicious 好吃|cheap 便宜|expensive 贵|open 开|close 关|lost 迷路|much 多|many 许多|all 所有|together 一起|also 也|again 再|here 这里|there 那里|" +
    'lunch 午饭|dinner 晚饭|breakfast 早饭|cake 蛋糕|travel 旅行|today\'s 今天的|let\'s 我们一起|let 让|nearby 附近|near 附近|walk 步行|minutes 分钟|left 左|right 右|straight 直').split('|');
  const P_ZH = {}, P_EN = {}, W_ZH = {}, W_EN = {};
  const nz = s => s.replace(/[\s，。！？、,.!?；;：:“”"'‘’]/g, '');
  const ne = s => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  PH.forEach(p => { P_ZH[nz(p[0])] = p[1]; if (!P_EN[ne(p[1])]) P_EN[ne(p[1])] = p[0]; });
  WZ.forEach(w => { const i = w.indexOf(' '); W_ZH[w.slice(0, i)] = w.slice(i + 1); });
  WE.forEach(w => { const i = w.indexOf(' '); W_EN[w.slice(0, i)] = w.slice(i + 1); });
  const isZh = s => /[一-鿿]/.test(s);
  const PZ = { '，': ', ', '。': '. ', '！': '! ', '？': '? ', '、': ', ', '；': '; ', '：': ': ' };
  const PE = { ',': '，', '.': '。', '!': '！', '?': '？', ';': '；', ':': '：' };

  function zh2en(t) {
    if (P_ZH[nz(t)]) return { out: P_ZH[nz(t)], partial: false };
    let partial = false;
    const parts = t.split(/([，。！？、；：,.!?\n])/).map(seg => {
      if (PZ[seg] || /^[,.!?\n]$/.test(seg)) return PZ[seg] || (seg === '\n' ? '\n' : seg + ' ');
      if (!seg.trim()) return '';
      if (P_ZH[nz(seg)]) return P_ZH[nz(seg)].replace(/[.?!]$/, '');
      const out = [];
      let unk = -1;
      for (let i = 0; i < seg.length;) {
        let hit = 0;
        for (let L = 4; L >= 1; L--) { const w = seg.substr(i, L); if (w.length === L && W_ZH[w] != null) { if (W_ZH[w]) out.push(W_ZH[w]); hit = L; break; } }
        if (hit) { i += hit; continue; }
        const ch = seg[i];
        if (/[a-zA-Z0-9]/.test(ch)) { let j = i; while (j < seg.length && /[a-zA-Z0-9.]/.test(seg[j])) j++; out.push(seg.slice(i, j)); i = j; continue; }
        if (/\s/.test(ch)) { i++; continue; }
        if (unk === out.length && out.length) out[out.length - 1] += ch; else out.push(ch);
        unk = out.length; partial = true; i++;
      }
      return out.join(' ');
    });
    let s = parts.join('').replace(/\s+([,.!?;:])/g, '$1').replace(/ +/g, ' ').trim();
    s = s.replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase());
    return { out: s, partial };
  }
  function en2zh(t) {
    if (P_EN[ne(t)]) return { out: P_EN[ne(t)], partial: false };
    let partial = false;
    const toks = t.match(/[A-Za-z']+|\d+(?:\.\d+)?|[^\sA-Za-z\d]/g) || [];
    const out = toks.map(w => {
      const k = w.toLowerCase();
      if (W_EN[k] != null) return W_EN[k];
      if (/^\d/.test(w)) return w;
      if (PE[w]) return PE[w];
      if (k.endsWith('s') && W_EN[k.slice(0, -1)]) return W_EN[k.slice(0, -1)];
      if (/[A-Za-z]/.test(w)) { partial = true; return w; }
      return w;
    });
    let res = '';
    out.forEach(w => { if (/[A-Za-z0-9]$/.test(res) && /^[A-Za-z0-9]/.test(w)) res += ' '; res += w; });
    return { out: res, partial };
  }
  function translate(text) {
    const t = String(text || '').trim();
    if (!t) return { out: '', from: null, partial: false };
    const from = isZh(t) ? 'zh' : 'en';
    return Object.assign({ from }, from === 'zh' ? zh2en(t) : en2zh(t));
  }
  NS.xtras.translate = { translate, PH, isZh };
})();
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras, TR = X.translate;
  const LN = { zh: '中文（普通话）', en: '英语（美国）' };
  const CAM = [['今日推荐', 'Today\'s specials', 'h'], ['拿铁　　28', 'Latte　28'], ['美式咖啡　22', 'Americano　22'], ['抹茶蛋糕　32', 'Matcha cake　32'], ['营业中', 'Open', 's']];
  const CONV = [['zh', '请问附近有地铁站吗？'], ['en', 'Yes, it\'s about a five-minute walk.'], ['en', 'Go straight ahead, then turn left.'], ['zh', '非常感谢你的帮助！'], ['en', 'Have fun!'], ['zh', '周末愉快']];

  NS.defineApp({
    id: 'translate', name: '翻译', icon: 'translate', category: 'util', bg: 'var(--ios-gbg)',
    shortcuts: [{ title: '新翻译', icon: 'translate', action: 'new' }, { title: '对话', icon: 'bubbles-2', action: 'conv' }],
    render(view, api) {
      const ui = api.ui;
      let src = api.store.get('src', 'zh');
      const dst = () => (src === 'zh' ? 'en' : 'zh');
      let recent = api.store.get('recent', [{ s: '请问洗手间在哪里？', t: 'Excuse me, where is the restroom?' }, { s: 'Have a nice weekend', t: '周末愉快' }, { s: '我想要一杯咖啡', t: 'I\'d like a cup of coffee' }]);
      let favs = api.store.get('favs', [{ s: '很高兴认识你', t: 'Nice to meet you' }]);
      let tabsRef = null, favPage = null, trApi = null;
      const save = () => { api.store.set('recent', recent.slice(0, 20)); api.store.set('favs', favs); };
      const isFav = r => r && favs.some(f => f.s === r.s);
      function speak(text, lang, btn) {
        if (btn) { btn.classList.add('xtr-playing'); api.timeout(() => btn.classList.remove('xtr-playing'), 1600); }
        try { const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'zh' ? 'zh-CN' : 'en-US'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
      }
      function langMenu(anchor) {
        api.sheet({ menu: true, anchor, items: [
          { text: LN.zh, checked: anchor.getAttribute('data-k') === 'src' ? src === 'zh' : dst() === 'zh', onTap: () => setSrc(anchor.getAttribute('data-k') === 'src' ? 'zh' : 'en') },
          { text: LN.en, checked: anchor.getAttribute('data-k') === 'src' ? src === 'en' : dst() === 'en', onTap: () => setSrc(anchor.getAttribute('data-k') === 'src' ? 'en' : 'zh') }
        ] });
      }
      function setSrc(l) { src = l; api.store.set('src', l); if (trApi) trApi.langs(); }

      /* ---------- 翻译 ---------- */
      function trTab(el) {
        el.innerHTML = '<div class="xtr-tr"><div class="xtr-top"><div class="xtr-langs"><button class="xtr-lang" data-k="src"></button><button class="xtr-swap">' + NS.sf('arrow-left-right', { size: 17, weight: 2.1 }) + '</button><button class="xtr-lang" data-k="dst"></button></div></div>' +
          '<div class="xtr-body ios-scroll"><div class="xtr-in">' +
          '<div class="xtr-card xtr-src"><div class="xtr-ll"></div><textarea rows="1" placeholder="输入文本" spellcheck="false"></textarea><button class="xtr-clr">' + NS.sf('xmark-circle-fill', { size: 22 }) + '</button>' +
          '<div class="xtr-listen"><i></i><i></i><i></i><i></i><i></i><span>正在聆听…</span></div></div>' +
          '<div class="xtr-card xtr-res"><div class="xtr-ll"></div><div class="xtr-out"></div><div class="xtr-note"></div><div class="xtr-acts">' +
          [['star', 'fav'], ['speaker-wave-fill', 'play'], ['expand', 'full'], ['doc-on-doc', 'copy']].map(a => '<button class="ios-btn" data-a="' + a[1] + '">' + NS.sf(a[0], { size: 22 }) + '</button>').join('') + '</div></div>' +
          '<div class="xtr-recent"></div></div></div><button class="xtr-mic">' + NS.sf('mic-fill', { size: 28 }) + '</button></div>';
        const root = U.q('.xtr-tr', el), ta = U.q('textarea', el), res = U.q('.xtr-res', el), out = U.q('.xtr-out', el), note = U.q('.xtr-note', el), rec = U.q('.xtr-recent', el), srcCard = U.q('.xtr-src', el);
        let cur = null, dt = 0;
        function langs() {
          U.q('[data-k=src]', el).textContent = LN[src]; U.q('[data-k=dst]', el).textContent = LN[dst()];
          U.q('.xtr-src .xtr-ll', el).textContent = LN[src]; U.q('.xtr-res .xtr-ll', el).textContent = LN[dst()];
        }
        function fit() { ta.style.height = 'auto'; ta.style.height = Math.max(40, ta.scrollHeight) + 'px'; }
        function paintStar() { U.q('[data-a=fav]', el).innerHTML = NS.sf(isFav(cur) ? 'star-fill' : 'star', { size: 22 }); }
        function run(commit) {
          const v = ta.value;
          root.classList.toggle('has-text', !!v.trim());
          fit();
          if (!v.trim()) { cur = null; res.classList.remove('on'); paintRecent(); return; }
          const r = TR.translate(v);
          if (r.from !== src) { src = r.from; api.store.set('src', src); langs(); }
          cur = { s: v.trim(), t: r.out };
          out.textContent = r.out;
          note.textContent = r.partial ? '离线翻译未收录部分词语，结果为逐词翻译，仅供参考。' : '';
          res.classList.add('on'); paintStar(); paintRecent();
          if (commit) { recent = [cur].concat(recent.filter(x => x.s !== cur.s)); save(); }
        }
        function paintRecent() {
          rec.innerHTML = !cur && recent.length ? '<div class="xtr-rh"><b>最近</b><button class="ios-btn">清除</button></div>' +
            recent.slice(0, 8).map((r, i) => '<div class="xtr-ri" data-i="' + i + '"><span>' + U.esc(r.s) + '</span><b>' + U.esc(r.t) + '</b></div>').join('') : '';
        }
        ta.addEventListener('input', () => { clearTimeout(dt); fit(); root.classList.toggle('has-text', !!ta.value.trim()); dt = setTimeout(() => run(false), 220); });
        ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(true); ta.blur(); } });
        ta.addEventListener('blur', () => { if (cur) run(true); });
        U.q('.xtr-clr', el).addEventListener('click', () => { ta.value = ''; run(false); ta.focus(); });
        U.q('.xtr-swap', el).addEventListener('click', () => { const t = cur ? cur.t : ''; setSrc(dst()); if (t) { ta.value = t; run(true); } });
        U.on(el, 'click', '.xtr-lang', (e, b) => langMenu(b));
        U.on(rec, 'click', '.xtr-rh button', () => { recent = []; save(); paintRecent(); });
        U.on(rec, 'click', '.xtr-ri', (e, r) => { ta.value = recent[+r.getAttribute('data-i')].s; run(true); });
        U.on(res, 'click', '[data-a]', (e, b) => {
          const a = b.getAttribute('data-a');
          if (!cur) return;
          if (a === 'fav') { favs = isFav(cur) ? favs.filter(f => f.s !== cur.s) : [cur].concat(favs); save(); paintStar(); }
          else if (a === 'play') speak(cur.t, dst(), b);
          else if (a === 'copy') { try { navigator.clipboard.writeText(cur.t); } catch (err) {} api.toast('已拷贝', { icon: 'doc-on-doc' }); }
          else if (a === 'full') {
            const f = U.h('<div class="xtr-full"><b>' + U.esc(cur.t) + '</b><span>轻点以关闭</span></div>');
            view.parentNode.appendChild(f); f.addEventListener('click', () => { f.classList.add('out'); setTimeout(() => f.remove(), 250); });
          }
        });
        U.q('.xtr-mic', el).addEventListener('click', () => listen());
        function listen() {
          if (srcCard.classList.contains('listening')) return;
          ta.value = ''; run(false); srcCard.classList.add('listening'); root.classList.add('has-text');
          api.timeout(() => {
            srcCard.classList.remove('listening');
            const p = TR.PH[Math.floor(Math.random() * 60)];
            ta.value = src === 'zh' ? p[0] : p[1]; run(true);
            speak(cur.t, dst(), U.q('[data-a=play]', el));
          }, 1700);
        }
        langs(); paintRecent();
        trApi = { langs, set(t) { ta.value = t; run(true); }, focus() { ta.focus(); }, listen };
      }

      /* ---------- 相机 ---------- */
      function camTab(el) {
        el.innerHTML = '<div class="xtr-cam"><div class="xtr-scene"><i class="xtr-bk1"></i><i class="xtr-bk2"></i><i class="xtr-bk3"></i><div class="xtr-board">' +
          CAM.map(c => '<div class="xtr-bl' + (c[2] ? ' xtr-bl-' + c[2] : '') + '"><span>' + c[0] + '<em>' + c[1] + '</em></span></div>').join('') + '</div><div class="xtr-cup"><i></i></div><div class="xtr-plant"><i></i><i></i><i></i></div></div>' +
          '<div class="xtr-camtop">' + LN.zh + ' → ' + LN.en + '</div><div class="xtr-hint">将相机对准文本</div><div class="xtr-cambar"><button class="xtr-shutter"></button></div><div class="xtr-flash"></div></div>';
        const cam = U.q('.xtr-cam', el), hint = U.q('.xtr-hint', el);
        U.q('.xtr-shutter', el).addEventListener('click', () => {
          const on = !cam.classList.contains('frozen');
          cam.classList.toggle('frozen', on);
          hint.textContent = on ? '已翻译 5 段文本 · 轻点快门继续' : '将相机对准文本';
          if (on) { cam.classList.remove('flash'); void cam.offsetWidth; cam.classList.add('flash'); }
        });
      }

      /* ---------- 对话 ---------- */
      function convTab(el) {
        let k = 0, busy = false;
        el.innerHTML = '<div class="xtr-conv"><div class="xtr-convh"><b>对话</b></div><div class="xtr-cl ios-scroll"><div class="xtr-cl-in"><div class="xtr-cempty">' + NS.sf('bubbles-2', { size: 46, weight: 1.4 }) +
          '<b>开始对话</b><span>轻点麦克风按钮后开始说话。系统会自动识别所说的语言，并把内容翻译给对方。</span></div></div></div>' +
          '<div class="xtr-cb"><span>' + LN.zh + '</span><button class="xtr-mic">' + NS.sf('mic-fill', { size: 28 }) + '</button><span>' + LN.en + '</span></div></div>';
        const list = U.q('.xtr-cl-in', el), sc = U.q('.xtr-cl', el), mic = U.q('.xtr-mic', el);
        mic.addEventListener('click', () => {
          if (busy) return; busy = true; mic.classList.add('on');
          const line = CONV[k++ % CONV.length], r = TR.translate(line[1]);
          const empty = U.q('.xtr-cempty', list); if (empty) empty.remove();
          const b = U.h('<div class="xtr-bub ' + line[0] + ' typing"><span class="xtr-dots"><i></i><i></i><i></i></span></div>');
          list.appendChild(b); sc.scrollTop = sc.scrollHeight;
          api.timeout(() => {
            busy = false; mic.classList.remove('on'); b.classList.remove('typing');
            b.innerHTML = '<span>' + U.esc(line[1]) + '</span><b>' + U.esc(r.out) + '</b>';
            sc.scrollTop = sc.scrollHeight; speak(r.out, line[0] === 'zh' ? 'en' : 'zh');
          }, 1300);
        });
      }

      /* ---------- 收藏 ---------- */
      function favSpec() {
        return { title: '收藏', large: true, bg: 'grouped', render(el, page) {
          favPage = page;
          const row = (r, list) => ({ title: r.t, subtitle: r.s, chevron: false, onTap: () => { tabsRef.select('tr'); if (trApi) trApi.set(r.s); } });
          if (!favs.length && !recent.length) { el.innerHTML = ui.empty('star', '没有收藏', '轻点翻译结果下方的星形，即可把常用翻译保存在这里。'); return; }
          ui.list(el, [favs.length ? { header: '收藏', rows: favs.map(r => row(r, 'f')), footer: '轻点翻译结果下方的星形可以添加或移除收藏。' } : null,
            recent.length ? { header: '最近', rows: recent.slice(0, 12).map(r => row(r)) } : null]);
        } };
      }

      tabsRef = ui.tabs(view, [
        { id: 'tr', title: '翻译', icon: 'translate', render: el => trTab(el) },
        { id: 'cam', title: '相机', icon: 'camera', iconSel: 'camera-fill', render: el => camTab(el) },
        { id: 'conv', title: '对话', icon: 'bubbles-2', render: el => convTab(el) },
        { id: 'fav', title: '收藏', icon: 'star', iconSel: 'star-fill', render: el => ui.nav(el, favSpec()) }
      ], { onChange: id => {
        api.setStatusBar(id === 'cam' ? 'light' : null);
        if (tabsRef) tabsRef.el.classList.toggle('xtr-darktb', id === 'cam');
        if (id === 'fav' && favPage) favPage.refresh();
      } });
      return {
        onAction(a) {
          if (a === 'conv') tabsRef.select('conv');
          else { tabsRef.select('tr'); if (trApi) { trApi.set(''); setTimeout(() => trApi.focus(), 350); } }
        }
      };
    }
  });
})();

/* ===========================================================
   语音备忘录 voice-memos（录音列表、展开播放条、底部红色录音键 → 上滑录音面板 + 实时波形；录音为模拟）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const DAY = 864e5;
  const SEED = [['r5', '新录音 3', DAY * 1 + 3.2e6, 42000], ['r4', '新录音 2', DAY * 3 + 2e7, 135000], ['r3', '周会记录', DAY * 9 + 1.1e7, 1117000],
    ['r2', '钢琴练习', DAY * 17 + 4e7, 188000], ['r1', '新录音', DAY * 22 + 9e6, 9000]];
  const fd = ms => NS.fmtDur(ms);
  function sampleAmp(t, seed) {
    const r = X.rng(seed + ':' + Math.floor(t / 50))();
    const env = 0.5 + 0.5 * Math.sin(t / 900 + Math.sin(t / 2300) * 2);
    const gap = Math.sin(t / 1700) > 0.82 ? 0.1 : 1;
    return Math.max(0.04, Math.min(1, (0.2 + r * 0.8) * (0.35 + 0.65 * env) * gap));
  }

  NS.defineApp({
    id: 'voice-memos', name: '语音备忘录', icon: 'voice-memos', category: 'util',
    shortcuts: [{ title: '新录音', icon: 'mic-fill', action: 'record' }],
    render(view, api) {
      const ui = api.ui;
      let recs = api.store.get('recs', null) || SEED.map(a => ({ id: a[0], t: a[1], ts: Date.now() - a[2], d: a[3] }));
      let deleted = api.store.get('deleted', []);
      let openId = recs[0] ? recs[0].id : null, play = null, speed = 1, rec = null, q = '', editing = false;
      let listEl = null, panel = null, allPage = null;
      const save = () => { api.store.set('recs', recs); api.store.set('deleted', deleted); };
      const byId = id => recs.find(r => r.id === id);

      /* ---------- 列表 ---------- */
      function rowHTML(r) {
        const open = r.id === openId, pos = play && play.id === r.id ? play.pos : 0;
        return '<div class="xvm-row' + (open ? ' open' : '') + '" data-id="' + r.id + '"><button class="xvm-minus">' + NS.sf('minus-circle-fill', { size: 22 }) + '</button><div class="xvm-rm">' +
          '<div class="xvm-r1"><b>' + U.esc(r.t) + '</b>' + (open ? '<button class="xvm-more ios-btn">' + NS.sf('ellipsis-circle', { size: 24 }) + '</button>' : '') + '</div>' +
          '<div class="xvm-r2"><span>' + NS.relTime(r.ts) + '</span>' + (open ? '' : '<span>' + fd(r.d) + '</span>') + '</div>' +
          (open ? '<div class="xvm-exp"><div class="xvm-scrub"><div class="xvm-track"><i style="width:' + (pos / r.d * 100) + '%"></i><b style="left:' + (pos / r.d * 100) + '%"></b></div>' +
            '<div class="xvm-times"><span>' + fd(pos) + '</span><span>-' + fd(r.d - pos) + '</span></div></div>' +
            '<div class="xvm-ctl"><button class="ios-btn" data-a="opt">' + NS.sf('slider-horizontal-3', { size: 24 }) + '</button><div class="xvm-mid">' +
            '<button data-a="back">' + NS.sf('gobackward-15', { size: 30, weight: 1.7 }) + '</button><button data-a="play">' + NS.sf(play && play.id === r.id && play.on ? 'pause-fill' : 'play-fill', { size: 36 }) + '</button>' +
            '<button data-a="fwd">' + NS.sf('goforward-15', { size: 30, weight: 1.7 }) + '</button></div><button class="ios-btn" data-a="del">' + NS.sf('trash', { size: 24 }) + '</button></div></div>' : '') +
          '</div></div>';
      }
      function paint() {
        if (!listEl) return;
        const items = recs.filter(r => !q || r.t.includes(q)).sort((a, b) => b.ts - a.ts);
        listEl.innerHTML = items.length ? items.map(rowHTML).join('') : '<div class="xvm-empty">' + (q ? '无结果' : '没有录音') + '</div>';
      }
      function paintPlay() {
        const r = play && byId(play.id), row = r && U.q('.xvm-row.open[data-id="' + r.id + '"]', listEl);
        if (!row) return;
        const f = play.pos / r.d * 100;
        U.q('.xvm-track i', row).style.width = f + '%'; U.q('.xvm-track b', row).style.left = f + '%';
        const t = U.qa('.xvm-times span', row); t[0].textContent = fd(play.pos); t[1].textContent = '-' + fd(r.d - play.pos);
        const pb = U.q('[data-a=play]', row); if (pb.__on !== play.on) { pb.__on = play.on; pb.innerHTML = NS.sf(play.on ? 'pause-fill' : 'play-fill', { size: 36 }); }
      }
      function act(a, r, btn) {
        if (a === 'play') {
          if (!play || play.id !== r.id) play = { id: r.id, pos: 0, on: true };
          else { play.on = !play.on; if (play.on && play.pos >= r.d) play.pos = 0; }
          paintPlay();
        } else if (a === 'back' || a === 'fwd') {
          if (!play || play.id !== r.id) play = { id: r.id, pos: 0, on: false };
          play.pos = U.clamp(play.pos + (a === 'fwd' ? 15000 : -15000), 0, r.d); paintPlay();
        } else if (a === 'del') remove(r);
        else if (a === 'opt') options();
      }
      function remove(r) {
        recs = recs.filter(x => x !== r); deleted.unshift(Object.assign({}, r, { del: Date.now() }));
        if (play && play.id === r.id) play = null;
        if (openId === r.id) openId = null;
        save(); paint();
      }
      function more(r) {
        api.sheet({ title: r.t, items: [
          { text: '重新命名', onTap: () => api.alert({ title: '重新命名', input: { value: r.t }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => { if (v && v.trim()) { r.t = v.trim(); save(); paint(); } } }] }) },
          { text: '复制', onTap: () => { recs.push(Object.assign({}, r, { id: 'r' + Date.now().toString(36), t: r.t + ' 副本', ts: Date.now() })); save(); paint(); } },
          { text: '删除', style: 'destructive', onTap: () => remove(r) }
        ] });
      }
      function options() {
        X.sheet(api, { title: '选项', cls: 'grouped', right: [{ text: '完成', bold: true }], height: '52%', render(c) {
          const sl = ui.slider({ value: (speed - 0.5) / 1.5, onInput: v => { speed = Math.round((0.5 + v * 1.5) * 4) / 4; lab.textContent = speed + '×'; } });
          const lab = U.h('<span class="xvm-spd">' + speed + '×</span>');
          ui.list(c, [{ header: '播放速度', rows: [{ title: '', cls: 'xvm-slrow', mount: row => { const m = U.q('.row-main', row); m.innerHTML = ''; m.appendChild(sl.el); m.appendChild(lab); } }], footer: '调整所有录音的播放速度（0.5×–2×）。' }]);
          c.firstChild.style.marginTop = '8px';
        } });
      }

      /* ---------- 录音面板 ---------- */
      function makePanel(page) {
        panel = U.h('<div class="xvm-rec"><div class="xvm-grab"></div><div class="xvm-recinfo"><b class="xvm-rt"></b><span class="xvm-rd"></span><div class="xvm-wave"><canvas></canvas></div><div class="xvm-timer">00:00.00</div></div>' +
          '<div class="xvm-btnwrap"><button class="xvm-recbtn"><i></i></button></div></div>');
        page.el.appendChild(panel);
        U.q('.xvm-recbtn', panel).addEventListener('click', () => (rec ? stop() : start()));
      }
      function nextName() { let n = 1; recs.concat(deleted).forEach(r => { const m = /^新录音(?: (\d+))?$/.exec(r.t); if (m) n = Math.max(n, (+m[1] || 1) + 1); }); return n > 1 ? '新录音 ' + n : '新录音'; }
      function start() {
        if (play) play.on = false;
        rec = { t0: performance.now(), amps: [], seed: 'rec' + Date.now(), name: nextName() };
        U.q('.xvm-rt', panel).textContent = rec.name;
        U.q('.xvm-rd', panel).textContent = U.fmtDate(new Date(), 'YYYY年M月D日 HH:mm');
        panel.classList.add('on'); NS.haptic(10);
      }
      function stop() {
        const d = Math.max(1000, performance.now() - rec.t0);
        const r = { id: 'r' + Date.now().toString(36), t: rec.name, ts: Date.now(), d: Math.round(d) };
        rec = null; panel.classList.remove('on');
        recs.push(r); openId = r.id; play = null; save(); paint();
        if (allPage) allPage.scroll.scrollTop = 0;
      }
      function drawWave() {
        const cv = U.q('canvas', panel), bx = cv.parentNode, dpr = window.devicePixelRatio || 1;
        const cwid = Math.round(bx.clientWidth * dpr), chei = Math.round(bx.clientHeight * dpr);
        if (!cwid || !chei) return;
        if (cv.width !== cwid || cv.height !== chei) { cv.width = cwid; cv.height = chei; }
        const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
        const el = performance.now() - rec.t0, n = rec.amps.length, step = 5 * dpr, playX = Math.min(W * 0.55, n * step);
        ctx.clearRect(0, 0, W, H);
        const dark = api.isDark();
        ctx.fillStyle = dark ? 'rgba(235,235,245,.35)' : 'rgba(60,60,67,.35)';
        ctx.font = (10 * dpr) + 'px -apple-system, sans-serif';
        const pxPerMs = step / 50, s0 = el - playX / pxPerMs;
        for (let s = Math.ceil(s0 / 1000) * 1000; s < el + 4000; s += 1000) {
          const x = playX + (s - el) * pxPerMs; if (x < 0 || x > W) continue;
          ctx.fillRect(x, 0, 1 * dpr, 7 * dpr); ctx.fillText('00:' + U.pad(Math.floor(s / 1000) % 60), x + 3 * dpr, 9 * dpr);
          for (let k = 1; k < 4; k++) ctx.fillRect(x + k * 250 * pxPerMs, 0, 1 * dpr, 3 * dpr);
        }
        const mid = H * 0.58, maxH = H * 0.36;
        ctx.fillStyle = dark ? '#ffffff' : '#1c1c1e';
        for (let i = Math.max(0, n - Math.ceil(playX / step) - 1); i < n; i++) {
          const x = playX - (n - i) * step, h = Math.max(2 * dpr, rec.amps[i] * maxH);
          ctx.fillRect(x, mid - h, 2.4 * dpr, h * 2);
        }
        ctx.fillStyle = dark ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.12)';
        for (let x = playX + step; x < W; x += step) ctx.fillRect(x, mid - 1 * dpr, 2.4 * dpr, 2 * dpr);
        ctx.fillStyle = '#ff3b30';
        ctx.fillRect(playX, 14 * dpr, 1.6 * dpr, H - 14 * dpr);
        ctx.beginPath(); ctx.arc(playX + 0.8 * dpr, 14 * dpr, 4 * dpr, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(playX + 0.8 * dpr, H - 4 * dpr, 4 * dpr, 0, 7); ctx.fill();
      }
      api.interval(() => {
        if (rec) {
          const el = performance.now() - rec.t0;
          while (rec.amps.length * 50 < el) rec.amps.push(sampleAmp(rec.amps.length * 50, rec.seed));
          U.q('.xvm-timer', panel).textContent = NS.fmtDur(el, 'cs');
          drawWave();
        }
        if (play && play.on) {
          const r = byId(play.id);
          if (!r) { play = null; return; }
          play.pos += 50 * speed;
          if (play.pos >= r.d) { play.pos = r.d; play.on = false; }
          paintPlay();
        }
      }, 50);

      function allSpec() {
        return {
          title: '所有录音', large: true, bg: 'plain', cls: 'xvm-all', backLabel: '语音备忘录',
          search: { placeholder: '搜索', onInput: v => { q = v; paint(); } },
          right: [{ text: '编辑', onTap: (e, el) => { editing = !editing; el.textContent = editing ? '完成' : '编辑'; el.classList.toggle('is-bold', editing); allPage.el.classList.toggle('xvm-editing', editing); } }],
          render(el, page) {
            allPage = page;
            el.innerHTML = '<div class="xvm-list"></div>';
            listEl = U.q('.xvm-list', el);
            listEl.addEventListener('click', e => {
              const row = e.target.closest('.xvm-row'); if (!row) return;
              const r = byId(row.getAttribute('data-id'));
              if (e.target.closest('.xvm-minus')) { remove(r); return; }
              if (e.target.closest('.xvm-more')) { more(r); return; }
              const b = e.target.closest('[data-a]');
              if (b) { act(b.getAttribute('data-a'), r, b); return; }
              if (e.target.closest('.xvm-exp')) return;
              if (openId !== r.id) { openId = r.id; if (play && play.id !== r.id) play = null; paint(); }
            });
            api.pan(listEl, { axis: 'x', threshold: 2, filter: e => !!e.target.closest('.xvm-track'),
              start(p, e) { this.tr = e.target.closest('.xvm-track'); this.b = this.tr.getBoundingClientRect(); seek(this.tr, e.clientX, this.b); }, move(p, e) { seek(this.tr, e.clientX, this.b); } });
            makePanel(page);
            paint();
          },
          onShow() { paint(); }
        };
      }
      function seek(tr, cx, b0) {
        const row = tr.closest('.xvm-row'), r = byId(row.getAttribute('data-id')), b = b0 || tr.getBoundingClientRect();
        if (!play || play.id !== r.id) play = { id: r.id, pos: 0, on: false };
        play.pos = U.clamp((cx - b.left) / b.width, 0, 1) * r.d; paintPlay();
      }
      function delSpec() {
        return { title: '最近删除', bg: 'plain', render(el, page) {
          const draw = () => {
            el.innerHTML = '';
            if (!deleted.length) { el.innerHTML = ui.empty('trash', '没有录音', '删除的录音会在这里保留 30 天。'); return; }
            ui.list(el, [{ plain: true, footer: '录音将在删除 30 天后永久删除。', rows: deleted.map((r, i) => ({ title: r.t, subtitle: NS.relTime(r.ts) + '　' + fd(r.d), value: (30 - Math.floor((Date.now() - r.del) / DAY)) + ' 天',
              onTap: () => api.sheet({ title: r.t, items: [
                { text: '恢复', onTap: () => { deleted.splice(i, 1); delete r.del; recs.push(r); save(); draw(); } },
                { text: '永久删除', style: 'destructive', onTap: () => { deleted.splice(i, 1); save(); draw(); } }] }) })) }]);
          };
          draw();
        } };
      }
      const nav = ui.nav(view, { title: '语音备忘录', large: true, bg: 'grouped', render(el, page) {
        page.refresh2 = () => {
          el.innerHTML = '';
          ui.list(el, [{ rows: [{ title: '所有录音', icon: { sf: 'waveform', weight: 2 }, value: String(recs.length), chevron: true, onTap: () => page.nav.push(allSpec()) },
            { title: '最近删除', icon: 'trash', value: String(deleted.length), chevron: true, onTap: () => page.nav.push(delSpec()) }] }]);
        };
        page.refresh2();
      }, onShow(page) { if (page.refresh2) page.refresh2(); } });
      X.pushNow(nav, allSpec());
      return {
        onAction(a) { if (a === 'record') { while (nav.stack.length > 2) nav.pop({ animated: false }); if (!rec && panel) start(); } },
        onHide() { if (play) play.on = false; },
        onTerminate() { if (rec) stop(); }
      };
    }
  });
})();

/* ===========================================================
   提示 tips（合集大卡片 → 全屏图文页；插画全部用 SVG 自绘的手机示意图）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const R = (x, y, w, h, rx, f, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : '') + '/>';
  const ICC = ['#34c759', '#007aff', '#ff9500', '#ff2d55', '#5856d6', '#ffcc00', '#5ac8fa', '#af52de', '#ff3b30', '#30b0c7', '#a2845e', '#8e8e93'];
  /* 手机示意图：kind 决定屏幕内容，a = 强调色 */
  let pid = 0;
  function phone(kind, a) {
    const k = ++pid;
    let s = '', bg = '#f2f2f7';
    const grid = (tint, dark) => {
      let g = '';
      for (let i = 0; i < 20; i++) { const x = 53 + (i % 4) * 25, y = 48 + Math.floor(i / 4) * 30; g += R(x, y, 19, 19, 5, tint ? (dark ? '#2c2c2e' : a) : ICC[i % 12], tint && !dark ? 0.35 + (i % 3) * 0.2 : null) + (tint && dark ? R(x + 5, y + 5, 9, 9, 2.5, a, 0.9) : ''); }
      return g + R(50, 222, 100, 30, 12, dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.55)') + [0, 1, 2, 3].map(i => R(55 + i * 24, 227, 19, 19, 5, tint ? (dark ? '#2c2c2e' : a) : ICC[(i + 3) % 12], tint && !dark ? 0.6 : null)).join('');
    };
    if (kind === 'home') { bg = 'url(#xtpw)'; s = grid(false); }
    else if (kind === 'tint') { bg = '#1c1c1e'; s = grid(true, true); }
    else if (kind === 'control') {
      bg = '#3a3a4a';
      s = R(52, 44, 46, 46, 14, 'rgba(255,255,255,.22)') + [0, 1, 2, 3].map(i => '<circle cx="' + (64 + (i % 2) * 22) + '" cy="' + (56 + Math.floor(i / 2) * 22) + '" r="8" fill="' + (i < 2 ? a : 'rgba(255,255,255,.5)') + '"/>').join('') +
        R(102, 44, 46, 46, 14, 'rgba(255,255,255,.22)') + R(52, 96, 21, 21, 7, a) + R(77, 96, 21, 21, 7, 'rgba(255,255,255,.3)') + R(102, 96, 21, 46, 10, 'rgba(255,255,255,.3)') + R(102, 118, 21, 24, 10, '#fff') +
        R(127, 96, 21, 46, 10, 'rgba(255,255,255,.3)') + R(127, 124, 21, 18, 10, '#fff') + R(52, 122, 46, 20, 7, 'rgba(255,255,255,.3)') + R(52, 148, 96, 46, 14, 'rgba(255,255,255,.22)') + R(60, 158, 26, 26, 6, a, 0.9);
    } else if (kind === 'lock') {
      bg = 'url(#xtpw)';
      s = '<text x="100" y="64" text-anchor="middle" font-size="9" fill="#fff" font-weight="600">11月19日 星期三</text><text x="100" y="98" text-anchor="middle" font-size="36" fill="#fff" font-weight="700">9:41</text>' +
        R(64, 150, 72, 72, 18, 'rgba(255,255,255,.85)') + R(88, 182, 24, 20, 4, a) + '<path d="M93 182v-6a7 7 0 0 1 14 0v6" fill="none" stroke="' + a + '" stroke-width="3.5"/>';
    } else if (kind === 'photos') {
      for (let i = 0; i < 18; i++) s += R(48 + (i % 3) * 35, 44 + Math.floor(i / 3) * 35, 33, 33, 1, ['#f6d365', '#fda085', '#84fab0', '#8fd3f4', '#a18cd1', '#fbc2eb', '#ffecd2', '#a1c4fd', '#c2e9fb'][i % 9]);
      s += R(48, 44, 103, 70, 1, 'url(#xtpw)');
    } else if (kind === 'message') {
      s = R(52, 50, 64, 22, 11, '#e5e5ea') + R(84, 80, 64, 22, 11, a) + R(52, 110, 76, 34, 12, '#e5e5ea') + R(96, 152, 52, 22, 11, a) + R(52, 232, 96, 18, 9, '#fff') +
        '<circle cx="139" cy="241" r="6" fill="' + a + '"/><circle cx="140" cy="200" r="11" fill="#fff" stroke="' + a + '" stroke-width="2"/><path d="M140 194v6l4 3" stroke="' + a + '" stroke-width="2" fill="none"/>';
    } else if (kind === 'island') {
      bg = 'url(#xtpw)'; s = R(56, 24, 88, 30, 15, '#000') + '<circle cx="70" cy="39" r="8" fill="' + a + '"/><text x="132" y="43" text-anchor="end" font-size="11" font-weight="700" fill="' + a + '">12:08</text>' + grid(false).replace(/<rect x="5[03]" y="4[48]"[^>]*\/>/, '');
    } else if (kind === 'switch') {
      bg = '#8e8e93'; s = R(58, 70, 70, 140, 12, '#fff', 0.55) + R(66, 64, 70, 140, 12, '#fff', 0.8) + R(74, 58, 70, 140, 12, '#fff') + R(80, 70, 58, 10, 3, a) + R(80, 86, 40, 6, 3, '#d1d1d6') + R(80, 98, 50, 6, 3, '#d1d1d6');
    } else if (kind === 'shot') {
      bg = 'url(#xtpw)'; s = grid(false) + R(50, 168, 44, 76, 6, '#fff') + R(53, 171, 38, 70, 4, a, 0.6);
    } else if (kind === 'camera' || kind === 'night') {
      const n = kind === 'night';
      bg = n ? '#0b1026' : '#000';
      s = R(46, 50, 108, 150, 0, n ? '#1b2346' : 'url(#xtpc)') + (n ? '<circle cx="118" cy="86" r="14" fill="#ffe9a8"/><circle cx="124" cy="81" r="13" fill="#1b2346"/>' + [[62, 70], [80, 110], [140, 140], [70, 160]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.4" fill="#fff"/>').join('') :
        '<circle cx="100" cy="120" r="26" fill="#ffd8b0"/><path d="M74 200a26 30 0 0 1 52 0z" fill="' + a + '"/>') +
        '<rect x="80" y="100" width="40" height="40" fill="none" stroke="#ffcc00" stroke-width="1.5"/><circle cx="100" cy="232" r="13" fill="#fff"/><circle cx="100" cy="232" r="16" fill="none" stroke="#fff" stroke-width="2"/>' +
        (n ? R(62, 214, 26, 12, 6, '#ffcc00') : '<text x="100" y="212" text-anchor="middle" font-size="8" font-weight="700" fill="#ffcc00">人像</text>');
    } else if (kind === 'privacy') {
      s = '<path d="M100 70 66 84v28c0 24 15 42 34 48 19-6 34-24 34-48V84z" fill="' + a + '"/><path d="M86 116l10 10 20-22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        R(56, 190, 88, 12, 6, '#d1d1d6') + R(66, 210, 68, 10, 5, '#e5e5ea');
    } else if (kind === 'health') {
      bg = '#000'; s = X.rings([0.82, 0.64, 0.9], 96).replace('<svg ', '<svg x="52" y="70" ') + R(56, 190, 88, 12, 6, '#2c2c2e') + R(56, 210, 60, 10, 5, '#2c2c2e');
    } else if (kind === 'keyboard') {
      s = R(52, 50, 96, 8, 4, '#d1d1d6') + R(52, 64, 70, 8, 4, '#d1d1d6') + R(52, 78, 84, 8, 4, '#d1d1d6') + R(46, 150, 108, 110, 0, '#d1d4db');
      for (let i = 0; i < 27; i++) s += R(49 + (i % 10) * 10.4, 158 + Math.floor(i / 10) * 18, 8.5, 14, 2.5, '#fff');
      s += R(70, 214, 60, 14, 3, '#fff') + '<circle cx="100" cy="190" r="22" fill="' + a + '" opacity=".25"/>';
    }
    return ('<svg class="xtp-ph" viewBox="0 0 200 280" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="xtpw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="#ffb199"/></linearGradient>' +
      '<linearGradient id="xtpc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd1f2"/><stop offset="1" stop-color="#5f9e6e"/></linearGradient></defs>' +
      R(38, 12, 124, 258, 24, '#1c1c1e') + R(42, 16, 116, 250, 21, '#3a3a3c') + '<g><clipPath id="xtpcl"><rect x="45" y="19" width="110" height="244" rx="18"/></clipPath><g clip-path="url(#xtpcl)">' + R(45, 19, 110, 244, 0, bg) + s + '</g></g>' +
      (kind === 'island' ? '' : R(84, 24, 32, 10, 5, '#000')) + R(80, 255, 40, 3, 1.5, kind === 'tint' || kind === 'health' || kind === 'night' || kind === 'camera' ? '#fff' : '#000', 0.6) + '</svg>').replace(/xtp(w|c|cl)/g, 'xtp$1' + k);
  }
  X.tipsPhone = phone;
})();
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const COLS = [
    { t: 'iOS 18 新功能', s: '用更多方式让 iPhone 成为你的专属设备', c: ['#4f7cff', '#b06cf5'], a: '#6b6bff', art: 'tint', tips: [
      ['自定主屏幕颜色', '现在你可以将 App 图标和小组件设为深色，或染成你喜欢的任何颜色。长按主屏幕空白处，轻点左上角的“编辑”，然后选取“自定”。', 'tint'],
      ['全新的控制中心', '控制中心现在有多个页面。轻点左上角的加号，可以添加更多控制，并按照自己的习惯调整它们的大小和位置。', 'control'],
      ['锁定和隐藏 App', '长按 App 图标并选取“需要面容 ID”，就能给 App 上锁；你也可以把 App 隐藏到 App 资源库中的“隐藏”文件夹里。', 'lock'],
      ['焕然一新的照片 App', '图库和精选合集现在显示在同一个视图中。向下轻扫，即可浏览回忆、旅行和人物与宠物。', 'photos'],
      ['稍后发送信息', '在“信息”中轻点加号按钮，选取“稍后发送”，然后设定时间，信息就会在指定时间自动送达。', 'message']] },
    { t: 'iPhone 使用入门', s: '掌握这些基本操作，用起来更顺手', c: ['#ff9f43', '#ff5e62'], a: '#ff7a45', art: 'island', tips: [
      ['认识灵动岛', '灵动岛会显示音乐播放、计时器和导航等正在进行的活动。轻点即可打开对应的 App，长按可以展开更多控制。', 'island'],
      ['在 App 之间切换', '从屏幕底部边缘向上轻扫并稍作停顿，即可打开 App 切换器；沿底部边缘左右轻扫，可以快速切换到上一个 App。', 'switch'],
      ['截屏', '同时按下侧边按钮和调高音量按钮，然后快速松开。轻点左下角的缩略图可以立即标记或共享。', 'shot']] },
    { t: '拍出好照片', s: '相机里的实用小技巧', c: ['#0ba360', '#3cba92'], a: '#16a37a', art: 'camera', tips: [
      ['人像模式', '在相机中轻扫至“人像”，与拍摄对象保持 0.5 到 2.5 米的距离，背景会自然虚化，让主体更突出。', 'camera'],
      ['夜间模式', '光线较暗时，夜间模式会自动开启。拍摄时尽量保持 iPhone 稳定，直到拍摄完成。', 'night']] },
    { t: '保护你的隐私', s: '内置的隐私与安全功能', c: ['#283c86', '#45a247'], a: '#2f6f9f', art: 'privacy', tips: [
      ['App 隐私报告', '前往“设置”>“隐私与安全性”>“App 隐私报告”，查看 App 访问你的位置、照片、相机和麦克风的频率。', 'privacy'],
      ['面容 ID 与密码', '为 iPhone 设置一个更强的密码，并开启“失窃设备保护”，即使有人知道了密码也无法更改关键设置。', 'lock']] },
    { t: '关注健康', s: '在健康 App 中了解自己', c: ['#ff416c', '#ff4b2b'], a: '#ff3b5c', art: 'health', tips: [
      ['合上三个圆环', '活动圆环会记录你每天的消耗、锻炼和站立情况。每天都合上圆环，养成好习惯。', 'health'],
      ['固定常看的数据', '在“摘要”中轻点“编辑”，就能把步数、睡眠、心率等常看的数据固定在最上方。', 'home']] },
    { t: '隐藏的小技巧', s: '让操作再快一点', c: ['#654ea3', '#eaafc8'], a: '#8a5cc2', art: 'keyboard', tips: [
      ['把键盘变成触控板', '在键盘上长按空格键，键盘会变成触控板，拖移手指即可精确移动光标。', 'keyboard'],
      ['摇动以撤销', '输入文字时摇动 iPhone，可以撤销刚才的输入；也可以用三指向左轻扫来撤销。', 'message']] }
  ];

  NS.defineApp({
    id: 'tips', name: '提示', icon: 'tips', category: 'util',
    render(view, api) {
      const ui = api.ui;
      const card = (c, i, big) => '<div class="xtp-card' + (big ? ' big' : '') + '" data-i="' + i + '" style="background:linear-gradient(160deg,' + c.c[0] + ',' + c.c[1] + ')">' +
        '<div class="xtp-ct"><small>' + (big ? '新功能' : c.tips.length + ' 条提示') + '</small><b>' + c.t + '</b>' + (big ? '<span>' + c.s + '</span>' : '') + '</div><div class="xtp-art">' + X.tipsPhone(c.art, c.a) + '</div></div>';
      function homeSpec() {
        return { title: '提示', large: true, bg: 'grouped', cls: 'xtp-home', render(el, page) {
          el.innerHTML = card(COLS[0], 0, true) + '<div class="xtp-sec"><b>全部合集</b></div><div class="xtp-grid">' + COLS.slice(1).map((c, i) => card(c, i + 1)).join('') + '</div>';
          U.on(el, 'click', '.xtp-card', (e, c) => page.nav.push(colSpec(COLS[+c.getAttribute('data-i')])));
        } };
      }
      function colSpec(c) {
        let solid = false;
        return {
          title: c.t, bg: 'grouped', cls: 'xtp-col', right: [{ icon: 'doc-on-doc', onTap: () => X.copy(api, c.t + '：' + c.tips.map(t => t[0]).join('、')) }],
          render(el, page) {
            el.innerHTML = '<div class="xtp-hero" style="background:linear-gradient(165deg,' + c.c[0] + ',' + c.c[1] + ')"><div class="xtp-ht"><small>' + c.tips.length + ' 条提示</small><b>' + c.t + '</b><span>' + c.s + '</span></div>' +
              '<div class="xtp-hart">' + X.tipsPhone(c.art, c.a) + '</div></div>' +
              c.tips.map((t, i) => '<div class="xtp-tip"><div class="xtp-tart" style="--ios-xtpa:' + c.a + '">' + X.tipsPhone(t[2], c.a) + '</div><b>' + t[0] + '</b><p>' + t[1] + '</p>' +
                (i === 0 ? '<button class="xtp-try ios-btn">' + NS.sf('sparkles', { size: 16 }) + '试一试</button>' : '') + '</div>').join('') +
              '<div class="xtp-end">' + NS.sf('lightbulb', { size: 30 }) + '<b>你已看完这个合集</b><span>回到“提示”查看更多合集。</span></div>';
            const tr = U.q('.xtp-try', el);
            if (tr) tr.addEventListener('click', () => api.open('settings'));
          },
          onScroll(y, page) {
            const s = y > 250;
            if (s !== solid) { solid = s; page.el.classList.toggle('xtp-solid', s); api.setStatusBar(s ? null : 'light'); }
          },
          onShow() { if (!solid) api.setStatusBar('light'); },
          onHide() { api.setStatusBar(null); }
        };
      }
      const nav = ui.nav(view, homeSpec());
      return { onHide() { api.setStatusBar(null); }, onShow() { const t = nav.top; if (t && t.spec.cls === 'xtp-col' && !t.el.classList.contains('xtp-solid')) api.setStatusBar('light'); } };
    }
  });
})();

/* ===========================================================
   图书 books（主页 / 书库 / 图书商店 / 有声书 / 搜索；封面自绘，书名虚构）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  /* 横向书架（共享给图书/播客/TV） */
  X.shelf = function (title, items, html, o) {
    o = o || {};
    return '<div class="xt-shelf"><div class="xt-shelf-h"><b>' + title + '</b>' + (o.more ? '<span>' + NS.sf('chevron-right', { size: 15, weight: 2.6 }) + '</span>' : '') + '</div>' +
      '<div class="xt-shelf-s ios-hscroll"><div class="xt-shelf-in" style="--ios-xsw:' + (o.w || 110) + 'px">' + items.map(html).join('') + '</div></div></div>';
  };
  /* 透明导航栏的大图页：滚过头图后才出现材质背景；light = 头图深色时状态栏/按钮变白 */
  X.clearNav = function (api, spec, light, th) {
    let solid = false;
    spec.cls = (spec.cls || '') + ' xt-clear' + (light ? ' xt-light' : '');
    spec.onScroll = (y, page) => { const s = y > (th || 220); if (s !== solid) { solid = s; page.el.classList.toggle('xt-solid', s); if (light) api.setStatusBar(s ? null : 'light'); } };
    if (light) { spec.onShow = () => { if (!solid) api.setStatusBar('light'); }; spec.onHide = () => api.setStatusBar(null); }
    return spec;
  };
  X.copy = (api, t) => { try { navigator.clipboard.writeText(t); } catch (e) {} api.toast('已拷贝', { icon: 'doc-on-doc' }); };
  const BOOKS = [
    ['云上的灯塔', '江屿', ['#1d4e89', '#7fb7e6'], 2, '小说', 286, '一座海岛上的灯塔守护人，在灯塔退役前的最后一个冬天，等来了一位不速之客。两个陌生人之间缓慢展开的友谊，让孤岛重新亮起了灯。'],
    ['南方以南', '苏木', ['#e76f51', '#f4a261'], 0, '散文', 214, '作者在南方小城生活的十年里写下的四十篇随笔：骑楼、凉茶铺、台风天和永远晒不干的衣服。'],
    ['时间的褶皱', '林深', ['#2b2d42', '#8d99ae'], 3, '科普', 352, '从日晷到原子钟，从相对论到宇宙膨胀，一本写给所有人的时间简史。'],
    ['夏夜十七度', '白鹭', ['#ff6b6b', '#ffd166'], 4, '小说', 198, '高考结束后的那个夏天，四个少年骑车穿过半座城市，去看一场据说永远不会落幕的烟火。'],
    ['鲸鱼与星辰', '陈安', ['#073b4c', '#118ab2'], 5, '童话', 120, '一头想去看星星的小鲸鱼，和一颗想去看大海的星星。适合睡前读给孩子听的温柔故事。'],
    ['山中来信', '何溪', ['#606c38', '#dda15e'], 2, '散文', 240, '辞职后搬进山里的第三年，她开始给城里的朋友写信，记录四季、农事和遇见的每一个人。'],
    ['数学的诗意', '周衡', ['#3d405b', '#e07a5f'], 3, '科普', 310, '数学不只有公式。本书用二十个小故事，带你看见数字和图形里的美。'],
    ['小城故事集', '叶青', ['#f2cc8f', '#e07a5f'], 1, '短篇', 260, '十二个发生在同一条街上的故事，修鞋匠、花店老板、补习班老师和一只总在屋顶散步的猫。', '#3d2b1f'],
    ['第七个房间', '沈墨', ['#111111', '#6d2e46'], 0, '悬疑', 402, '一栋只有六个房间的老宅，却在设计图上出现了第七个。暴雨夜，被困在宅子里的七个人开始一个接一个地消失……'],
    ['去海边的列车', '秦朗', ['#48cae4', '#0077b6'], 4, '小说', 230, '一列每天只开一班的绿皮火车，载着形形色色的人去往同一片海。']
  ];
  const cv = (b, i) => X.cover({ t: b[0], a: b[1], c: b[2], k: b[3], fg: b[7], shape: 'book' });
  const prog = [12, 47, 83];

  NS.defineApp({
    id: 'books', name: '图书', icon: 'books', category: 'books',
    render(view, api) {
      const ui = api.ui;
      let want = api.store.get('want', [3, 4, 9]);
      const item = (i, sub) => '<div class="xbk-it" data-b="' + i + '">' + cv(BOOKS[i], i) + '<b>' + BOOKS[i][0] + '</b><span>' + (sub || BOOKS[i][1]) + '</span></div>';
      const bind = (el, nav) => U.on(el, 'click', '[data-b]', (e, n) => nav.push(detail(+n.getAttribute('data-b'))));
      function detail(i) {
        const b = BOOKS[i];
        return X.clearNav(api, { title: b[0], bg: 'plain', cls: 'xbk-det', right: [{ icon: 'ellipsis-circle', onTap: (e, el) => api.sheet({ menu: true, anchor: el, items: [{ text: want.includes(i) ? '从“想读”中移除' : '添加到“想读”', icon: 'bookmark', onTap: () => { want = want.includes(i) ? want.filter(x => x !== i) : want.concat(i); api.store.set('want', want); api.toast(want.includes(i) ? '已添加到“想读”' : '已从“想读”中移除'); } }, { text: '拷贝书名', icon: 'doc-on-doc', onTap: () => X.copy(api, '《' + b[0] + '》' + b[1]) }] }) }],
          render(el) {
            el.innerHTML = '<div class="xbk-hero" style="--ios-xc1:' + b[2][0] + '"><div class="xbk-hcv">' + cv(b, i) + '</div><b>' + b[0] + '</b><a>' + b[1] + '</a>' +
              '<div class="xbk-rate">' + NS.sf('star-fill', { size: 13 }) + ' ' + (4 + X.rng(b[0])() * 0.9).toFixed(1) + ' · ' + X.fmt(200 + X.rng(b[1])() * 3000) + ' 个评分</div>' +
              '<div class="xbk-btns"><button class="xbk-get">' + (prog[i] ? '继续阅读' : '获取') + '</button><button class="xbk-try">试读</button></div></div>' +
              '<div class="xbk-sec"><b>出版方简介</b><p>' + b[6] + '</p></div><div class="xbk-info">' +
              [['类型', b[4]], ['页数', b[5] + ' 页'], ['语言', '简体中文'], ['出版', '2025 年'], ['出版方', '云帆文化']].map(x => '<div><small>' + x[0] + '</small><b>' + x[1] + '</b></div>').join('') + '</div>' +
              X.shelf('读过这本书的人也读', BOOKS.map((x, k) => k).filter(k => k !== i).slice(0, 6), k => item(k));
            U.q('.xbk-get', el).addEventListener('click', e => { e.target.textContent = '阅读'; reader(i); });
            U.q('.xbk-try', el).addEventListener('click', () => reader(i));
          }
        }, false, 240);
      }
      function reader(i) {
        const b = BOOKS[i];
        X.sheet(api, { cls: 'xbk-reader', left: [{ icon: 'xmark', size: 20 }], title: b[0], render(c) {
          c.innerHTML = '<div class="xbk-page"><h2>第一章</h2>' + [b[6], '天色一点点暗下来，远处的海面上浮着一层薄雾。风从窗缝里钻进来，带着潮湿的咸味。', '“你也是来找人的吗？”有人在身后问。', '他回过头，看见一盏昏黄的灯，和灯下一张陌生却又有些熟悉的脸。', '很多年以后，他仍然记得那个晚上。记得那盏灯，记得那句话，也记得自己是怎样鬼使神差地点了点头。'].map(p => '<p>' + p + '</p>').join('') + '<div class="xbk-pn">1 / ' + b[5] + '</div></div>';
        } });
      }
      function home() {
        return { title: '主页', large: true, bg: 'plain', render(el, page) {
          X.ltAcc(page, NS.avatarHTML('林小满', 34, { color: '#a3adbd' }));
          el.innerHTML = '<div class="xbk-cont ios-hscroll"><div class="xbk-cont-in">' + [0, 1, 2].map(i => '<div class="xbk-cc" data-b="' + i + '" style="--ios-xc1:' + BOOKS[i][2][0] + '"><div class="xbk-ccv">' + cv(BOOKS[i], i) + '</div><div class="xbk-cct"><small>继续阅读</small><b>' + BOOKS[i][0] + '</b><span>' + BOOKS[i][1] + '</span><em><i style="width:' + prog[i] + '%"></i></em><span>' + prog[i] + '%</span></div></div>').join('') + '</div></div>' +
            X.shelf('想读', want, k => item(k)) + X.shelf('为你推荐', [5, 6, 7, 8, 9, 4], k => item(k)) +
            X.shelf('畅销榜 · 小说', [8, 0, 3, 9, 1], (k, n) => '<div class="xbk-it xbk-rank" data-b="' + k + '">' + cv(BOOKS[k], k) + '<b><em>' + (n + 1) + '</em>' + BOOKS[k][0] + '</b><span>' + BOOKS[k][1] + '</span></div>');
          bind(el, page.nav);
        } };
      }
      function lib() {
        return { title: '书库', large: true, bg: 'plain', render(el, page) {
          el.innerHTML = '<div class="xbk-libh">合集 ' + NS.sf('chevron-down', { size: 13, weight: 2.6 }) + '<span>最近</span></div><div class="xbk-grid">' + BOOKS.map((b, i) => item(i, prog[i] ? prog[i] + '%' : want.includes(i) ? '想读' : '新')).join('') + '</div>';
          bind(el, page.nav);
        } };
      }
      function store() {
        return { title: '图书商店', large: true, bg: 'plain', render(el, page) {
          el.innerHTML = '<div class="xbk-ban" data-b="8"><div class="xbk-bant"><small>本周推荐</small><b>第七个房间</b><span>暴雨夜，老宅里多出了一个房间。年度悬疑新作。</span></div><div class="xbk-bancv">' + cv(BOOKS[8], 8) + '</div></div>' +
            X.shelf('新书上架', [3, 9, 6, 1, 5], k => item(k, '¥ ' + (18 + k * 3) + '.00')) + X.shelf('免费试读', [4, 7, 0, 2], k => item(k, '免费'));
          bind(el, page.nav);
        } };
      }
      function audio() {
        return { title: '有声书', large: true, bg: 'plain', render(el, page) {
          el.innerHTML = X.shelf('热门有声书', [0, 4, 8, 1, 6], k => '<div class="xbk-it xbk-sq" data-b="' + k + '">' + X.cover({ t: BOOKS[k][0], a: '有声书 · ' + BOOKS[k][1], c: BOOKS[k][2], k: BOOKS[k][3], shape: 'sq', fg: BOOKS[k][7] }) + '<b>' + BOOKS[k][0] + '</b><span>' + (4 + k) + ' 小时 ' + (10 + k * 7) + ' 分钟</span></div>', { w: 150 }) +
            X.shelf('适合通勤路上听', [9, 3, 5, 7], k => '<div class="xbk-it xbk-sq" data-b="' + k + '">' + X.cover({ t: BOOKS[k][0], c: BOOKS[k][2], k: BOOKS[k][3], shape: 'sq', fg: BOOKS[k][7] }) + '<b>' + BOOKS[k][0] + '</b><span>' + BOOKS[k][1] + ' 朗读</span></div>', { w: 130 });
          bind(el, page.nav);
        } };
      }
      function search() {
        let res;
        return { title: '搜索', large: true, bg: 'plain', search: { placeholder: '图书、作者', onInput: q => paint(q) }, render(el, page) {
          el.innerHTML = '<div class="xbk-res"></div>'; res = U.q('.xbk-res', el); paint(''); bind(el, page.nav);
          U.on(el, 'click', '.xbk-chip', (e, c) => { page.searchBar.input.value = c.textContent; paint(c.textContent); });
        } };
        function paint(q) {
          if (!q) { res.innerHTML = '<div class="xbk-sh">热门搜索</div><div class="xbk-chips">' + ['悬疑', '散文', '江屿', '科普', '童话', '夏天'].map(t => '<button class="xbk-chip">' + t + '</button>').join('') + '</div>'; return; }
          const hits = BOOKS.map((b, i) => i).filter(i => (BOOKS[i][0] + BOOKS[i][1] + BOOKS[i][4] + BOOKS[i][6]).includes(q));
          res.innerHTML = hits.length ? '<div class="xbk-list">' + hits.map(i => '<div class="xbk-li" data-b="' + i + '"><div class="xbk-licv">' + cv(BOOKS[i], i) + '</div><div><b>' + BOOKS[i][0] + '</b><span>' + BOOKS[i][1] + ' · ' + BOOKS[i][4] + '</span></div></div>').join('') + '</div>' : '<div class="xbk-sh">无结果</div>';
        }
      }
      ui.tabs(view, [
        { id: 'home', title: '主页', icon: 'house', iconSel: 'house-fill', render: el => ui.nav(el, home()) },
        { id: 'lib', title: '书库', icon: 'books-vertical', render: el => ui.nav(el, lib()) },
        { id: 'store', title: '图书商店', icon: 'bag', render: el => ui.nav(el, store()) },
        { id: 'audio', title: '有声书', icon: 'headphones', render: el => ui.nav(el, audio()) },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: el => ui.nav(el, search()) }
      ]);
      view.parentNode.classList.add('xbk-app');
      return {};
    }
  });
})();

/* ===========================================================
   播客 podcasts（主页 / 新内容 / 资料库 / 搜索；节目页 + 迷你播放条）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const PODS = [
    ['慢慢说', '林知夏', ['#6a4c93', '#c77dff'], 0, '访谈', '每周和一位有意思的普通人聊聊天，聊工作、生活，以及那些慢下来才能想明白的事。'],
    ['城市漫游指南', '漫游电台', ['#2a9d8f', '#e9c46a'], 2, '旅行', '用耳朵逛城市：老街、菜市场、博物馆和地铁末班车。'],
    ['科学夜谈', '小鹿课堂', ['#03045e', '#00b4d8'], 5, '科学', '睡前二十分钟，聊一个有趣的科学问题。'],
    ['一周经济观察', '晨星财经', ['#9d0208', '#f48c06'], 1, '商业', '用最短的时间，读懂一周里最重要的经济新闻。'],
    ['睡前故事铺', '鲸鱼姐姐', ['#3c096c', '#ff9e00'], 4, '儿童', '温柔的声音，温暖的故事，陪孩子安心入睡。'],
    ['代码与咖啡', '陈默', ['#212529', '#06d6a0'], 3, '科技', '两个程序员的闲聊：技术、职业与咖啡。']
  ];
  const EPS = ['为什么我们总是很忙', '在菜市场里认识一座城', '黑洞到底有多黑', '年轻人开始存钱了吗', '月亮上的兔子', '我们是怎么写出 Bug 的', '一个人的旅行', '睡不着的时候想些什么', '从一杯咖啡说起', '下雨天适合做的十件事'];
  function eps(p) { const r = X.rng('ep' + p); return [0, 1, 2, 3, 4, 5].map(k => ({ t: '第 ' + (86 - k * 1) + ' 期 | ' + EPS[(p * 3 + k) % EPS.length], d: Math.round(18 + r() * 52), ago: k * 7 + Math.floor(r() * 3) })); }
  const when = d => d === 0 ? '今天' : d === 1 ? '昨天' : d < 7 ? d + ' 天前' : U.fmtDate(new Date(Date.now() - d * 864e5), 'M月D日');
  const cv = (i, sh) => X.cover({ t: PODS[i][0], a: PODS[i][1], c: PODS[i][2], k: PODS[i][3], shape: sh || 'sq' });

  NS.defineApp({
    id: 'podcasts', name: '播客', icon: 'podcasts', category: 'media',
    render(view, api) {
      const ui = api.ui;
      let follow = api.store.get('follow', [0, 2, 5]), np = null, hist = api.store.get('hist', []);
      const app = view.parentNode;
      app.classList.add('xpc-app');
      const mini = U.h('<div class="xpc-mini"><div class="xpc-mcv"></div><div class="xpc-mt"><b></b><span></span></div><button data-a="pp"></button><button data-a="fw">' + NS.sf('goforward-15', { size: 26, weight: 1.8 }) + '</button><i class="xpc-mp"></i></div>');
      function play(p, k) {
        const e = eps(p)[k];
        np = { p, k, pos: 0, dur: e.d * 60000, on: true, e, rate: 1 };
        hist = [[p, k]].concat(hist.filter(h => h[0] !== p || h[1] !== k)).slice(0, 10); api.store.set('hist', hist);
        if (!mini.isConnected) U.q('.ios-tabs', view).appendChild(mini);
        app.classList.add('xpc-playing');
        U.q('.xpc-mcv', mini).innerHTML = cv(p);
        U.q('.xpc-mt b', mini).textContent = e.t; U.q('.xpc-mt span', mini).textContent = PODS[p][0];
        paintMini();
      }
      function paintMini() { if (!np) return; U.q('[data-a=pp]', mini).innerHTML = NS.sf(np.on ? 'pause-fill' : 'play-fill', { size: 26 }); U.q('.xpc-mp', mini).style.width = (np.pos / np.dur * 100) + '%'; }
      U.on(mini, 'click', '[data-a]', (e, b) => { e.stopPropagation(); if (b.getAttribute('data-a') === 'pp') np.on = !np.on; else np.pos = Math.min(np.dur, np.pos + 15000); paintMini(); });
      mini.addEventListener('click', () => np && nowPlaying());
      api.interval(() => { if (np && np.on) { np.pos = Math.min(np.dur, np.pos + 1000 * (np.rate || 1)); if (np.pos >= np.dur) np.on = false; paintMini(); } }, 1000);

      const epRow = (p, k, e, show) => '<div class="xpc-ep"><small>' + when(e.ago) + '</small><b>' + e.t + '</b>' + (show ? '<em>' + PODS[p][0] + '</em>' : '') +
        '<p>' + PODS[p][5] + '</p><button class="xpc-pl" data-p="' + p + '" data-k="' + k + '">' + NS.sf('play-fill', { size: 12 }) + e.d + ' 分钟</button></div>';
      const bind = (el, nav) => {
        U.on(el, 'click', '.xpc-pl', (e, b) => { e.stopPropagation(); play(+b.getAttribute('data-p'), +b.getAttribute('data-k')); });
        U.on(el, 'click', '[data-s]', (e, n) => nav.push(show(+n.getAttribute('data-s'))));
      };
      const sq = (i, sub) => '<div class="xbk-it xpc-it" data-s="' + i + '">' + cv(i) + '<b>' + PODS[i][0] + '</b><span>' + (sub || PODS[i][1]) + '</span></div>';
      function show(i) {
        const P = PODS[i];
        return X.clearNav(api, { title: P[0], bg: 'plain', cls: 'xpc-show', right: [{ icon: 'doc-on-doc', onTap: () => X.copy(api, P[0] + ' — ' + P[1]) }], render(el, page) {
          el.innerHTML = '<div class="xpc-hero" style="--ios-xc1:' + P[2][0] + ';--ios-xc2:' + P[2][1] + '"><div class="xpc-hcv">' + cv(i) + '</div><b>' + P[0] + '</b><span>' + P[1] + ' · ' + P[4] + ' · 每周更新</span>' +
            '<div class="xpc-hbtn"><button class="xpc-latest">' + NS.sf('play-fill', { size: 15 }) + '最新一集</button><button class="xpc-fol">' + (follow.includes(i) ? '已关注' : '关注') + '</button></div><p>' + P[5] + '</p></div>' +
            '<div class="xpc-eph"><b>剧集</b></div>' + eps(i).map((e, k) => epRow(i, k, e)).join('');
          U.q('.xpc-latest', el).addEventListener('click', () => play(i, 0));
          U.q('.xpc-fol', el).addEventListener('click', e => { follow = follow.includes(i) ? follow.filter(x => x !== i) : follow.concat(i); api.store.set('follow', follow); e.target.textContent = follow.includes(i) ? '已关注' : '关注'; });
          bind(el, page.nav);
        } }, true, 300);
      }
      function home() {
        return { title: '主页', large: true, bg: 'plain', render(el, page) {
          X.ltAcc(page, NS.avatarHTML('林小满', 34, { color: '#a3adbd' }));
          el.innerHTML = X.shelf('最新剧集', follow, (p) => { const e = eps(p)[0]; return '<div class="xpc-up" data-s="' + p + '" style="--ios-xc1:' + PODS[p][2][0] + '"><div class="xpc-upt"><div class="xpc-upcv">' + cv(p) + '</div><small>' + when(e.ago) + '</small></div><b>' + e.t + '</b><span>' + PODS[p][0] + '</span>' +
            '<button class="xpc-pl" data-p="' + p + '" data-k="0">' + NS.sf('play-fill', { size: 12 }) + e.d + ' 分钟</button></div>'; }, { w: 240 }) +
            X.shelf('热门节目', [1, 3, 4, 0, 2, 5], i => sq(i), { w: 140 }) + X.shelf('为你推荐', [5, 2, 4, 1], i => sq(i, PODS[i][4]), { w: 140 });
          bind(el, page.nav);
        } };
      }
      function news() {
        return { title: '新内容', large: true, bg: 'plain', render(el, page) {
          el.innerHTML = '<div class="xpc-feat" data-s="2" style="--ios-xc1:' + PODS[2][2][0] + ';--ios-xc2:' + PODS[2][2][1] + '"><small>编辑推荐</small><b>科学夜谈</b><span>睡前二十分钟，聊一个有趣的科学问题。</span><div class="xpc-fcv">' + cv(2) + '</div></div>' +
            PODS.map((p, i) => epRow(i, 0, eps(i)[0], true)).join('');
          bind(el, page.nav);
        } };
      }
      function lib() {
        return { title: '资料库', large: true, bg: 'plain', render(el, page) {
          page.repaint = () => {
            el.innerHTML = '<div class="xpc-sh">已关注的节目</div>' + (follow.length ? '<div class="xbk-grid xpc-grid">' + follow.map(i => sq(i)).join('') + '</div>' : '<p class="xpc-none">在节目页轻点“关注”，节目就会出现在这里。</p>') +
              '<div class="xpc-sh">最近播放</div>' + (hist.length ? hist.map(h => epRow(h[0], h[1], eps(h[0])[h[1]], true)).join('') : '<p class="xpc-none">播放过的剧集会显示在这里。</p>');
          };
          page.repaint(); bind(el, page.nav);
        }, onShow(page) { if (page.repaint) page.repaint(); } };
      }
      function search() {
        let res;
        const cats = PODS.map((p, i) => [p[4], i]);
        const paint = q => {
          if (!q) { res.innerHTML = '<div class="xpc-sh">浏览类别</div><div class="xpc-cats">' + cats.map(c => '<div class="xpc-cat" data-s="' + c[1] + '" style="background:linear-gradient(135deg,' + PODS[c[1]][2][0] + ',' + PODS[c[1]][2][1] + ')">' + c[0] + '</div>').join('') + '</div>'; return; }
          const shows = PODS.map((p, i) => i).filter(i => (PODS[i][0] + PODS[i][1] + PODS[i][4]).includes(q));
          const hits = []; PODS.forEach((p, i) => eps(i).forEach((e, k) => { if (e.t.includes(q)) hits.push([i, k, e]); }));
          res.innerHTML = (shows.length ? '<div class="xpc-sh">节目</div>' + shows.map(i => '<div class="xbk-li" data-s="' + i + '"><div class="xbk-licv">' + cv(i) + '</div><div><b>' + PODS[i][0] + '</b><span>' + PODS[i][1] + ' · ' + PODS[i][4] + '</span></div></div>').join('') : '') +
            (hits.length ? '<div class="xpc-sh">剧集</div>' + hits.slice(0, 8).map(h => epRow(h[0], h[1], h[2], true)).join('') : '') + (!shows.length && !hits.length ? '<div class="xpc-sh">无结果</div>' : '');
        };
        return { title: '搜索', large: true, bg: 'plain', search: { placeholder: '节目、剧集和更多', onInput: q => paint(q) }, render(el, page) {
          el.innerHTML = '<div class="xpc-res"></div>'; res = U.q('.xpc-res', el); paint(''); bind(el, page.nav);
        } };
      }
      function nowPlaying() {
        let tm = 0;
        X.sheet(api, { cls: 'xpc-np', render(c, sh) {
          c.innerHTML = '<div class="xpc-npw"><div class="xpc-npcv">' + cv(np.p) + '</div><small>' + PODS[np.p][0] + '</small><b>' + np.e.t + '</b>' +
            '<div class="xpc-npbar"><i><b></b></i><div><span></span><span></span></div></div><div class="xpc-npc"><button data-a="b">' + NS.sf('gobackward-15', { size: 38, weight: 1.6 }) + '</button>' +
            '<button data-a="pp"></button><button data-a="f">' + NS.sf('goforward-15', { size: 38, weight: 1.6 }) + '</button></div>' +
            '<div class="xpc-spd"><span>播放速度</span>' + [1, 1.25, 1.5, 2].map(v => '<button data-v="' + v + '">' + v + '×</button>').join('') + '</div></div>';
          const paint = () => {
            U.q('.xpc-npbar b', c).style.width = (np.pos / np.dur * 100) + '%';
            const s = U.qa('.xpc-npbar span', c); s[0].textContent = NS.fmtDur(np.pos); s[1].textContent = '-' + NS.fmtDur(np.dur - np.pos);
            const pp = U.q('[data-a=pp]', c); if (pp.__on !== np.on) { pp.__on = np.on; pp.innerHTML = NS.sf(np.on ? 'pause-fill' : 'play-fill', { size: 52 }); }
            U.qa('[data-v]', c).forEach(b => b.classList.toggle('on', +b.getAttribute('data-v') === (np.rate || 1)));
          };
          // 进度条：按住左右拖动 / 轻点跳转（拖动开始量一次轨道）
          const bar = U.q('.xpc-npbar', c);
          const at = (x, r) => U.clamp((x - r.left) / r.width, 0, 1) * np.dur;
          api.pan(bar, { axis: 'x', threshold: 2,
            start(p, e) { this.r = U.q('i', bar).getBoundingClientRect(); np.pos = at(e.clientX, this.r); paint(); },
            move(p, e) { np.pos = at(e.clientX, this.r); paint(); }, end() { paintMini(); },
            tap(p, e) { np.pos = at(e.clientX, U.q('i', bar).getBoundingClientRect()); paint(); paintMini(); } });
          U.on(c, 'click', '[data-a]', (e, b) => { const a = b.getAttribute('data-a'); if (a === 'pp') np.on = !np.on; else np.pos = U.clamp(np.pos + (a === 'f' ? 15000 : -15000), 0, np.dur); paint(); paintMini(); });
          U.on(c, 'click', '[data-v]', (e, b) => { np.rate = +b.getAttribute('data-v'); paint(); });
          paint(); tm = setInterval(paint, 500);
        }, onClose() { clearInterval(tm); } });
      }
      ui.tabs(view, [
        { id: 'home', title: '主页', icon: 'house', iconSel: 'house-fill', render: el => ui.nav(el, home()) },
        { id: 'new', title: '新内容', icon: 'square-grid-2x2', iconSel: 'square-grid-2x2-fill', render: el => ui.nav(el, news()) },
        { id: 'lib', title: '资料库', icon: 'square-stack', iconSel: 'square-stack-fill', render: el => ui.nav(el, lib()) },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: el => ui.nav(el, search()) }
      ]);
      return {};
    }
  });
})();

/* ===========================================================
   TV tv（主页大图轮播 / 商店 / 资料库 / 搜索；详情页 + 模拟播放器；片名虚构）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const SH = [
    ['雾港往事', '悬疑 · 剧集', ['#0f2027', '#2c5364'], 2, 2025, '一座雾气终年不散的港口小城，一桩二十年前的旧案被重新翻开。新来的女警发现，每个人都在隐瞒些什么。', 1],
    ['第十三站', '科幻 · 剧集', ['#141e30', '#4b6cb7'], 3, 2026, '一列永远不会到站的地铁，十二个互不相识的乘客。第十三站究竟在哪里？', 1],
    ['银杏落时', '剧情 · 电影', ['#b06a4a', '#e8b86d'], 0, 2025, '父亲退休那年秋天，女儿陪他回到了阔别四十年的老家。', 0],
    ['极光之下', '纪录片', ['#000428', '#11998e'], 4, 2024, '跟随摄制组深入北极圈，记录极夜里的动物、人和光。', 1],
    ['星河小厨', '喜剧 · 剧集', ['#f7971e', '#ffd200'], 1, 2026, '一家开在空间站里的小餐馆，和一群永远吃不饱的宇航员。', 1],
    ['逆风少年', '运动 · 电影', ['#cb2d3e', '#ef473a'], 2, 2025, '一支凑不齐人数的县城足球队，一个想要证明自己的少年。', 0],
    ['海边的告别', '爱情 · 电影', ['#2193b0', '#6dd5ed'], 4, 2024, '在一座海边小镇，两个即将分别的人度过了最后的七天。', 0]
  ];
  const art = (i, sh) => X.cover({ t: SH[i][0], a: SH[i][1], c: SH[i][2], k: SH[i][3], shape: sh || 'wide' });

  NS.defineApp({
    id: 'tv', name: 'TV', icon: 'tv', category: 'media',
    render(view, api) {
      const ui = api.ui;
      const prog = { 0: [4, 0.62], 1: [2, 0.3], 4: [7, 0.85] };
      let up = api.store.get('up', [2]);
      const addUp = i => { if (up.includes(i)) { up = up.filter(x => x !== i); api.toast('已从“待播清单”中移除'); } else { up = [i].concat(up); api.toast('已添加到“待播清单”', { icon: 'checkmark' }); } api.store.set('up', up); };
      function player(i) {
        const P = SH[i];
        const el = U.h('<div class="xtv-player"><div class="xtv-pv">' + art(i) + '</div><div class="xtv-pc"><button class="xtv-px">' + NS.sf('xmark', { size: 18, weight: 2.4 }) + '</button>' +
          '<div class="xtv-pt"><b>' + P[0] + '</b><span>' + (P[6] ? '第 1 季 · 第 1 集' : P[1]) + '</span></div><div class="xtv-pm"><button data-a="b">' + NS.sf('gobackward-15', { size: 34, weight: 1.6 }) + '</button>' +
          '<button data-a="p">' + NS.sf('pause-fill', { size: 44 }) + '</button><button data-a="f">' + NS.sf('goforward-15', { size: 34, weight: 1.6 }) + '</button></div>' +
          '<div class="xtv-pbar"><span>0:00</span><i><b></b></i><span>-48:12</span></div></div></div>');
        view.parentNode.appendChild(el); api.setStatusBar('light');
        let pos = 0, on = true; const dur = 48 * 60 + 12;
        const paint = () => { U.q('.xtv-pbar b', el).style.width = (pos / dur * 100) + '%'; const s = U.qa('.xtv-pbar span', el); s[0].textContent = NS.fmtDur(pos * 1000); s[1].textContent = '-' + NS.fmtDur((dur - pos) * 1000); };
        const t = setInterval(() => { if (on) { pos = Math.min(dur, pos + 1); paint(); } }, 1000);
        U.on(el, 'click', '[data-a]', (e, b) => { const a = b.getAttribute('data-a'); if (a === 'p') { on = !on; b.innerHTML = NS.sf(on ? 'pause-fill' : 'play-fill', { size: 44 }); } else pos = U.clamp(pos + (a === 'f' ? 15 : -15), 0, dur); paint(); });
        // 进度条拖动 / 轻点跳转
        const pbar = U.q('.xtv-pbar i', el), atp = (x, r) => Math.round(U.clamp((x - r.left) / r.width, 0, 1) * dur);
        api.pan(U.q('.xtv-pbar', el), { axis: 'x', threshold: 2,
          start(p, e) { this.r = pbar.getBoundingClientRect(); pos = atp(e.clientX, this.r); paint(); },
          move(p, e) { pos = atp(e.clientX, this.r); paint(); },
          tap(p, e) { pos = atp(e.clientX, pbar.getBoundingClientRect()); paint(); } });
        U.q('.xtv-px', el).addEventListener('click', () => { clearInterval(t); el.classList.add('out'); api.setStatusBar(null); setTimeout(() => el.remove(), 250); });
      }
      function detail(i) {
        const P = SH[i];
        return X.clearNav(api, { title: P[0], bg: 'plain', cls: 'xtv-det', right: [{ icon: 'doc-on-doc', onTap: () => X.copy(api, P[0] + '（' + P[1] + '）') }], render(el) {
          el.innerHTML = '<div class="xtv-dh">' + art(i, 'poster') + '<div class="xtv-dhs"></div><div class="xtv-dht"><b>' + P[0] + '</b><span>' + P[1] + ' · ' + P[4] + ' · 12+</span>' +
            '<div class="xtv-dbtn"><button class="xtv-play">' + NS.sf('play-fill', { size: 17 }) + (prog[i] ? '继续播放' : '播放') + '</button><button class="xtv-add xtv-up">' + NS.sf(up.includes(i) ? 'checkmark' : 'plus', { size: 18, weight: 2.4 }) + '</button></div><p>' + P[5] + '</p></div></div>' +
            (P[6] ? X.shelf('第 1 季', [1, 2, 3, 4, 5, 6], k => '<div class="xtv-epc"><div class="xtv-wide" data-play="' + i + '">' + art(i) + '</div><small>第 ' + k + ' 集</small><b>' + ['初雾', '旧照片', '码头的灯', '失踪者', '退潮', '真相'][k - 1] + '</b><span>' + (42 + k * 2) + ' 分钟</span></div>', { w: 220, more: false }) : '') +
            X.shelf('相关推荐', SH.map((x, k) => k).filter(k => k !== i).slice(0, 5), k => '<div class="xtv-po" data-d="' + k + '">' + art(k, 'poster') + '</div>', { w: 120, more: false }) +
            '<div class="xtv-info"><b>信息</b><p>类型：' + P[1].split(' · ')[0] + '　　上映：' + P[4] + ' 年<br>语言：普通话（中文字幕）<br>本作品为虚构内容，仅用于界面演示。</p></div>';
          U.q('.xtv-play', el).addEventListener('click', () => player(i));
          U.q('.xtv-up', el).addEventListener('click', e => { addUp(i); e.currentTarget.innerHTML = NS.sf(up.includes(i) ? 'checkmark' : 'plus', { size: 18, weight: 2.4 }); });
        } }, true, 420);
      }
      const bind = (el, nav) => {
        U.on(el, 'click', '[data-d]', (e, n) => nav.push(detail(+n.getAttribute('data-d'))));
        U.on(el, 'click', '[data-play]', (e, n) => { e.stopPropagation(); player(+n.getAttribute('data-play')); });
      };
      function home() {
        let slide = 0;
        return { title: '主页', bg: 'plain', cls: 'xtv-home xtp-col', render(el, page) {
          const top = [1, 0, 4, 3];
          el.innerHTML = '<div class="xtv-hero"><div class="xtv-hs ios-hscroll" data-snap="1"><div class="xtv-hs-in">' + top.map(i => '<div class="xtv-slide" data-d="' + i + '">' + art(i, 'poster') +
            '<div class="xtv-sg"></div><div class="xtv-st"><small>' + (i === 1 ? '全新剧集' : i === 4 ? '本周更新' : '热门') + '</small><b>' + SH[i][0] + '</b><span>' + SH[i][1] + '</span>' +
            '<div><button class="xtv-sp" data-play="' + i + '">' + NS.sf('play-fill', { size: 15 }) + '播放</button><button class="xtv-add" data-add="' + i + '">' + NS.sf('plus', { size: 18, weight: 2.4 }) + '</button></div></div></div>').join('') + '</div></div>' +
            '<div class="xtv-dots">' + top.map((x, k) => '<i' + (k ? '' : ' class="on"') + '></i>').join('') + '</div></div>' +
            X.shelf('接着看', [0, 1, 4], i => '<div class="xtv-cw" data-d="' + i + '"><div class="xtv-wide">' + art(i) + '<em><i style="width:' + (prog[i][1] * 100) + '%"></i></em></div><b>' + SH[i][0] + '</b><span>第 1 季 · 第 ' + prog[i][0] + ' 集</span></div>', { w: 250 }) +
            X.shelf('热门电影', [2, 5, 6, 2, 5], i => '<div class="xtv-po" data-d="' + i + '">' + art(i, 'poster') + '</div>', { w: 124 }) +
            X.shelf('纪录片与真人秀', [3, 4, 0], i => '<div class="xtv-cw" data-d="' + i + '"><div class="xtv-wide">' + art(i) + '</div><b>' + SH[i][0] + '</b><span>' + SH[i][1] + '</span></div>', { w: 250 });
          const hs = U.q('.xtv-hs', el), dots = U.qa('.xtv-dots i', el);
          hs.addEventListener('scroll', () => { const k = Math.round(hs.scrollLeft / hs.clientWidth); dots.forEach((d, j) => d.classList.toggle('on', j === k)); slide = k; }, { passive: true });
          api.interval(() => { if (!api.isActive() || !hs.isConnected || page.nav.top !== page) return; slide = (slide + 1) % top.length; hs.scrollTo({ left: slide * hs.clientWidth, behavior: 'smooth' }); }, 5000);
          U.on(el, 'click', '.xtv-add', (e, b) => { e.stopPropagation(); addUp(+b.getAttribute('data-add')); });
          bind(el, page.nav);
        }, onShow() { api.setStatusBar('light'); }, onHide() { api.setStatusBar(null); }, onScroll(y, page) { const s = y > 380; page.el.classList.toggle('xtp-solid', s); api.setStatusBar(s ? null : 'light'); } };
      }
      function searchSpec() {
        let res;
        const paint = q => { const hits = SH.map((s, i) => i).filter(i => !q || (SH[i][0] + SH[i][1] + SH[i][5]).includes(q)); res.innerHTML = '<div class="xtv-sh">' + (q ? (hits.length ? '搜索结果' : '无结果') : '热门搜索') + '</div>' + hits.map(i => '<div class="xtv-sr" data-d="' + i + '"><div class="xtv-wide">' + art(i) + '</div><div><b>' + SH[i][0] + '</b><span>' + SH[i][1] + '</span></div></div>').join(''); };
        return { title: '搜索', large: true, bg: 'plain', search: { placeholder: '节目、电影和更多', onInput: q => paint(q) }, render(el, page) { el.innerHTML = '<div></div>'; res = el.firstChild; paint(''); bind(el, page.nav); } };
      }
      function simple(title, html) {
        return { title, large: true, bg: 'plain', render(el, page) { el.innerHTML = html(); if (!el._xb) { el._xb = 1; bind(el, page.nav); } } };
      }
      let tabs = null;
      tabs = ui.tabs(view, [
        { id: 'home', title: '主页', icon: 'house', iconSel: 'house-fill', render: el => ui.nav(el, home()) },
        { id: 'store', title: '商店', icon: 'bag', render: el => ui.nav(el, simple('商店', () => '<div class="xtv-ban" data-d="2">' + art(2) + '<div class="xtv-bant"><small>新片上线</small><b>银杏落时</b><span>租借 ¥15 · 购买 ¥30</span></div></div>' +
          X.shelf('新上架电影', [2, 5, 6], i => '<div class="xtv-po" data-d="' + i + '">' + art(i, 'poster') + '</div>', { w: 124 }) + X.shelf('热门剧集', [0, 1, 4, 3], i => '<div class="xtv-po" data-d="' + i + '">' + art(i, 'poster') + '</div>', { w: 124 }))) },
        { id: 'lib', title: '资料库', icon: 'rectangle-stack-fill', render: el => ui.nav(el, Object.assign(simple('资料库', () => '<div class="xtv-sh">待播清单</div>' + (up.length ? '<div class="xtv-grid">' + up.map(i => '<div class="xtv-po" data-d="' + i + '">' + art(i, 'poster') + '<b>' + SH[i][0] + '</b></div>').join('') + '</div>' : '<p class="xpc-none">轻点节目页上的加号，即可添加到待播清单。</p>') +
          '<div class="xtv-sh">接着看</div>' + Object.keys(prog).map(i => '<div class="xtv-sr" data-d="' + i + '"><div class="xtv-wide">' + art(+i) + '<em><i style="width:' + (prog[i][1] * 100) + '%"></i></em></div><div><b>' + SH[i][0] + '</b><span>第 1 季 · 第 ' + prog[i][0] + ' 集</span></div></div>').join('')), { onShow(p) { p.refresh(); } })) },
        { id: 'search', title: '搜索', icon: 'magnifyingglass', render: el => ui.nav(el, searchSpec()) }
      ], { onChange: id => { if (id !== 'home') api.setStatusBar(null); else { const n = tabs && tabs.nav('home'); if (n && n.stack.length === 1 && !n.top.el.classList.contains('xtp-solid')) api.setStatusBar('light'); } } });
      view.parentNode.classList.add('xtv-app');
      return { onHide() { api.setStatusBar(null); } };
    }
  });
})();

/* ===========================================================
   家庭 home（墙纸 + 状态胶囊 + 场景 + 房间配件；轻点图标开关，轻点卡片打开控制；自动化可开关/立即运行）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const KIND = { light: ['lightbulb-fill', '#ffb800'], ac: ['snowflake', '#32ade6'], tv: ['tv', '#5e5ce6'], blinds: ['blinds', '#30b0c7'], fan: ['fan-fill', '#34c759'],
    humid: ['drop-fill', '#32ade6'], outlet: ['poweroutlet', '#34c759'], lock: ['lock-fill', '#30b0c7'], speaker: ['hifispeaker-fill', '#8e8e93'] };
  const ROOMS = [
    ['客厅', [['a1', '吸顶灯', 'light', 1, 80], ['a2', '落地灯', 'light', 0, 60], ['a3', '空调', 'ac', 1, 24], ['a4', '电视', 'tv', 0], ['a5', '窗帘', 'blinds', 1, 60], ['a6', '空气净化器', 'fan', 1], ['a7', '音箱', 'speaker', 0]]],
    ['卧室', [['b1', '床头灯', 'light', 1, 30], ['b2', '加湿器', 'humid', 0], ['b3', '卧室窗帘', 'blinds', 0, 0]]],
    ['厨房', [['c1', '吊灯', 'light', 0, 100], ['c2', '咖啡机', 'outlet', 0]]],
    ['玄关', [['d1', '智能门锁', 'lock', 1], ['d2', '走廊灯', 'light', 0, 70]]]
  ];
  const SCENES = [['回家', 'house-fill', '#ff9500', { a1: [1, 80], a2: [1, 60], d2: [1, 70], a5: [1, 100], d1: [0] }],
    ['离家', 'figure-walk', '#5e5ce6', { light: [0], a3: [0], a4: [0], a7: [0], d1: [1] }],
    ['晚安', 'moon-fill', '#5856d6', { light: [0], a4: [0], a5: [1, 0], b3: [1, 0], d1: [1] }],
    ['早安', 'sun-max-fill', '#ff9f0a', { b1: [1, 60], b3: [1, 100], a5: [1, 100], c2: [1] }]];
  const AUTOS = [['日落时', '运行“回家”场景', 'sun-max-fill', 0], ['早上 7:00', '运行“早安”场景', 'alarm-fill', 3], ['最后一人离开家时', '运行“离家”场景', 'figure-walk', 1], ['晚上 23:30', '运行“晚安”场景', 'moon-fill', 2]];

  NS.defineApp({
    id: 'home', name: '家庭', icon: 'home', category: 'util', statusBar: 'light',
    render(view, api) {
      const ui = api.ui;
      const saved = api.store.get('acc', {});
      const acc = {};
      ROOMS.forEach(r => r[1].forEach(a => { acc[a[0]] = Object.assign({ id: a[0], n: a[1], k: a[2], room: r[0], on: !!a[3], v: a[4] }, saved[a[0]] || {}); }));
      let autos = api.store.get('autos', [1, 1, 0, 1]);
      let homePage = null;
      const save = () => { const o = {}; Object.keys(acc).forEach(k => { o[k] = { on: acc[k].on, v: acc[k].v }; }); api.store.set('acc', o); };
      const active = a => a.k === 'blinds' ? a.v > 0 : a.on;
      function stat(a) {
        if (a.k === 'light') return a.on ? a.v + '%' : '关闭';
        if (a.k === 'ac') return a.on ? '制冷至 ' + a.v + '°' : '关闭';
        if (a.k === 'blinds') return a.v >= 100 ? '已打开' : a.v > 0 ? '打开 ' + a.v + '%' : '已关闭';
        if (a.k === 'lock') return a.on ? '已锁定' : '未锁定';
        return a.on ? '打开' : '关闭';
      }
      function toggle(a) {
        if (a.k === 'blinds') a.v = a.v > 0 ? 0 : 100;
        else { a.on = !a.on; if (a.k === 'light' && a.on && !a.v) a.v = 100; }
        NS.haptic(6); save(); paint();
      }
      function runScene(s) {
        Object.keys(s[3]).forEach(key => {
          const set = s[3][key], list = key === 'light' ? Object.values(acc).filter(a => a.k === 'light') : [acc[key]];
          list.forEach(a => { if (a.k === 'blinds') a.v = set[1]; else { a.on = !!set[0]; if (set[1] != null) a.v = set[1]; } });
        });
        save(); paint(); api.toast('已运行“' + s[0] + '”', { icon: s[1] });
      }
      const tile = a => '<div class="xhm-tile' + (active(a) ? ' on' : '') + '" data-a="' + a.id + '" style="--ios-xhc:' + KIND[a.k][1] + '"><button class="xhm-ic">' + NS.sf(a.k === 'lock' && !a.on ? 'lock-open-fill' : KIND[a.k][0], { size: 20 }) + '</button>' +
        '<div class="xhm-tt"><b>' + a.n + '</b><span>' + stat(a) + '</span></div></div>';
      function chips() {
        const lights = Object.values(acc).filter(a => a.k === 'light'), on = lights.filter(a => a.on).length, ac = acc.a3, lock = acc.d1, bl = Object.values(acc).filter(a => a.k === 'blinds');
        return [['clim', 'thermometer', '#32ade6', '气候', ac.on ? '24–' + ac.v + '°' : '空调关闭'], ['light', 'lightbulb-fill', '#ffb800', '灯光', on ? on + ' 盏开着' : '全部关闭'],
          ['sec', lock.on ? 'lock-fill' : 'lock-open-fill', '#30b0c7', '安全', lock.on ? '已锁定' : '门锁未锁'], ['blind', 'blinds', '#30b0c7', '窗帘', bl.filter(a => a.v > 0).length + ' 个打开']]
          .map(c => '<button class="xhm-chip" data-c="' + c[0] + '"><i style="color:' + c[2] + '">' + NS.sf(c[1], { size: 18 }) + '</i><span><b>' + c[3] + '</b><small>' + c[4] + '</small></span></button>').join('');
      }
      function paint() {
        if (!homePage) return;
        const el = homePage.content;
        U.q('.xhm-chips-in', el).innerHTML = chips();
        U.q('.xhm-rooms', el).innerHTML = ROOMS.map(r => '<div class="xhm-room">' + r[0] + '</div><div class="xhm-grid">' + r[1].map(a => tile(acc[a[0]])).join('') + '</div>').join('');
        if (ctlPaint) ctlPaint();
      }
      let ctlPaint = null;
      function control(a) {
        X.sheet(api, { cls: 'xhm-ctl', height: '78%', right: [{ icon: 'xmark', size: 20 }], title: '', onClose() { ctlPaint = null; }, render(c) {
          c.innerHTML = '<div class="xhm-ch"><div class="xhm-chi" style="--ios-xhc:' + KIND[a.k][1] + '"></div><div><b>' + a.n + '</b><span></span></div></div><div class="xhm-cb"></div>';
          const body = U.q('.xhm-cb', c), st = U.q('.xhm-ch span', c), ic = U.q('.xhm-chi', c);
          ctlPaint = () => { st.textContent = a.room + ' · ' + stat(a); ic.classList.toggle('on', active(a)); ic.innerHTML = NS.sf(a.k === 'lock' && !a.on ? 'lock-open-fill' : KIND[a.k][0], { size: 22 }); };
          if (a.k === 'light' || a.k === 'blinds') {
            body.innerHTML = '<div class="xhm-vs ios-noscrolldrag' + (a.k === 'light' ? ' lt' : '') + '"><i></i><em></em></div>';
            const box = U.q('.xhm-vs', body), fill = U.q('.xhm-vs i', body), lab = U.q('.xhm-vs em', body);
            const show = () => { const v = a.k === 'light' ? (a.on ? a.v : 0) : a.v; fill.style.height = v + '%'; lab.textContent = v + '%'; };
            // 拖动中只改这一个滑块（量一次轨道），松手才存储并刷新整个"家庭"页
            let geo = null;
            const at2 = cy => { const r = geo || box.getBoundingClientRect(); return Math.round(U.clamp((r.bottom - cy) / r.height, 0, 1) * 100); };
            const set = (cy, done) => { const v = at2(cy); if (a.k === 'light') { a.on = v > 0; if (v > 0) a.v = v; } else a.v = v; show(); if (done) { save(); paint(); } };
            const fin = () => { geo = null; save(); paint(); };
            api.pan(box, { axis: 'y', threshold: 0, start(p, e) { geo = box.getBoundingClientRect(); set(e.clientY); }, move(p, e) { set(e.clientY); }, end: fin, cancel: fin, tap(p, e) { set(e.clientY, true); } });
            show();
          } else if (a.k === 'ac') {
            body.innerHTML = '<div class="xhm-ac"><button data-d="-1">' + NS.sf('minus', { size: 26, weight: 2.4 }) + '</button><b></b><button data-d="1">' + NS.sf('plus', { size: 26, weight: 2.4 }) + '</button></div><button class="xhm-pw"></button>';
            const show = () => { U.q('.xhm-ac b', body).textContent = a.v + '°'; U.q('.xhm-pw', body).textContent = a.on ? '关闭空调' : '打开空调'; U.q('.xhm-ac', body).classList.toggle('off', !a.on); };
            U.on(body, 'click', '[data-d]', (e, b) => { a.v = U.clamp(a.v + +b.getAttribute('data-d'), 16, 30); a.on = true; show(); save(); paint(); });
            U.q('.xhm-pw', body).addEventListener('click', () => { a.on = !a.on; show(); save(); paint(); });
            show();
          } else {
            body.innerHTML = '<button class="xhm-big"></button><p class="xhm-hint"></p>';
            const b = U.q('.xhm-big', body);
            const show = () => { b.classList.toggle('on', a.on); b.style.setProperty('--ios-xhc', KIND[a.k][1]); b.innerHTML = NS.sf(a.k === 'lock' ? (a.on ? 'lock-fill' : 'lock-open-fill') : 'power', { size: 44, weight: 2.2 });
              U.q('.xhm-hint', body).textContent = a.k === 'lock' ? (a.on ? '轻点以解锁' : '轻点以锁定') : (a.on ? '轻点以关闭' : '轻点以打开'); };
            b.addEventListener('click', () => { a.on = !a.on; show(); save(); paint(); NS.haptic(8); });
            show();
          }
          ctlPaint();
        } });
      }
      function homeSpec() {
        return { title: '我的家', large: true, bg: 'transparent', cls: 'xhm-page', render(el, page) {
          homePage = page;
          el.innerHTML = '<div class="xhm-chips ios-hscroll"><div class="xhm-chips-in"></div></div><div class="xhm-room">场景</div><div class="xhm-scenes">' +
            SCENES.map((s, i) => '<button class="xhm-scene" data-s="' + i + '"><i style="background:' + s[2] + '">' + NS.sf(s[1], { size: 18, color: '#fff' }) + '</i><b>' + s[0] + '</b></button>').join('') + '</div><div class="xhm-rooms"></div>';
          paint();
          el.addEventListener('click', e => {
            const t = e.target.closest('.xhm-tile');
            if (t) { const a = acc[t.getAttribute('data-a')]; if (e.target.closest('.xhm-ic')) toggle(a); else control(a); return; }
            const s = e.target.closest('.xhm-scene'); if (s) { runScene(SCENES[+s.getAttribute('data-s')]); return; }
            const c = e.target.closest('.xhm-chip'); if (!c) return;
            const k = c.getAttribute('data-c');
            const all = (kind, f) => { Object.values(acc).filter(a => a.k === kind).forEach(f); save(); paint(); };
            if (k === 'clim') control(acc.a3);
            else if (k === 'sec') { acc.d1.on = !acc.d1.on; save(); paint(); api.toast(acc.d1.on ? '智能门锁已锁定' : '智能门锁已解锁', { icon: acc.d1.on ? 'lock-fill' : 'lock-open-fill' }); }
            else if (k === 'light') api.sheet({ title: '灯光', items: [{ text: '打开所有灯', onTap: () => all('light', a => { a.on = true; if (!a.v) a.v = 100; }) }, { text: '关闭所有灯', onTap: () => all('light', a => { a.on = false; }) }] });
            else if (k === 'blind') api.sheet({ title: '窗帘', items: [{ text: '打开所有窗帘', onTap: () => all('blinds', a => { a.v = 100; }) }, { text: '关闭所有窗帘', onTap: () => all('blinds', a => { a.v = 0; }) }] });
          });
        } };
      }
      function autoSpec() {
        return { title: '自动化', large: true, bg: 'grouped', render(el, page) {
          const draw = () => {
            el.innerHTML = '';
            ui.list(el, [{ header: '我的自动化', footer: '自动化会在条件满足时运行场景。轻点某一项可以立即运行。', rows: AUTOS.map((au, i) => ({
              title: au[0], subtitle: au[1], icon: { sf: au[2], bg: SCENES[au[3]][2] }, toggle: { on: !!autos[i], onChange: v => { autos[i] = v ? 1 : 0; api.store.set('autos', autos); } },
              onTap: (e) => { if (e.target.closest('.ios-switch')) return; api.sheet({ title: au[0] + ' · ' + au[1], items: [{ text: '立即运行', onTap: () => runScene(SCENES[au[3]]) }] }); } })) }]);
          };
          draw();
        } };
      }
      view.innerHTML = '<div class="xhm-wall"></div>';
      view.parentNode.classList.add('xhm-app');
      ui.tabs(view, [
        { id: 'home', title: '家庭', icon: 'house', iconSel: 'house-fill', render: el => ui.nav(el, homeSpec()) },
        { id: 'auto', title: '自动化', icon: 'clock', iconSel: 'clock-fill', render: el => ui.nav(el, autoSpec()) }
      ], { onChange: id => api.setStatusBar(id === 'home' ? 'light' : 'auto') });
      return {};
    }
  });
})();

/* ===========================================================
   快捷指令 shortcuts（彩色卡片网格；轻点运行：进度环 → 对勾 → 结果；可新建/重命名/删除）
   每个动作都有真实效果：切换外观/勿扰、记录喝水、番茄钟倒计时、掷骰子、打开系统 App
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const COLORS = [['#ff6b6b', '#ee3a57'], ['#ffa94d', '#ff7a1a'], ['#ffd43b', '#f5b400'], ['#51cf66', '#2bb24c'], ['#3bc9db', '#1098ad'], ['#4dabf7', '#1c7ed6'],
    ['#748ffc', '#4c5fd5'], ['#9775fa', '#7048e8'], ['#f783ac', '#e64980'], ['#a9a9b3', '#6e6e78']];
  const ACT = {
    dark: ['切换深色模式', 'moon-fill'], focus: ['切换勿扰模式', 'moon'], water: ['记录喝水', 'drop-fill'], pomo: ['番茄钟 25 分钟', 'timer'], dice: ['掷骰子', 'sparkles'],
    maps: ['打开“地图”', 'map-fill', 'maps'], music: ['打开“音乐”', 'music-note', 'music'], weather: ['打开“天气”', 'sun-max-fill', 'weather'], camera: ['打开“相机”', 'camera-fill', 'camera'],
    translate: ['打开“翻译”', 'translate', 'translate'], msg: ['打开“信息”', 'message-fill', 'messages'], notes: ['打开“备忘录”', 'pencil', 'notes'], health: ['打开“健康”', 'heart-fill', 'health']
  };
  const DEF = [['s1', '深色模式', 'dark', 6], ['s2', '记录喝水', 'water', 5], ['s3', '番茄钟', 'pomo', 0], ['s4', '掷骰子', 'dice', 8], ['s5', '回家路线', 'maps', 3],
    ['s6', '听点音乐', 'music', 8], ['s7', '今日天气', 'weather', 1], ['s8', '勿扰模式', 'focus', 7], ['s9', '翻译一下', 'translate', 4], ['s10', '给妈妈发信息', 'msg', 3]];

  NS.defineApp({
    id: 'shortcuts', name: '快捷指令', icon: 'shortcuts', category: 'util',
    render(view, api) {
      const ui = api.ui, sys = api.sys;
      let list = api.store.get('list', null) || DEF.map(d => ({ id: d[0], t: d[1], a: d[2], c: d[3] }));
      const today = () => new Date().toDateString();
      let water = api.store.get('water', { d: today(), n: 0 });
      let pomoEnd = api.store.get('pomo', 0), q = '', grid = null;
      const save = () => api.store.set('list', list);
      const usable = it => !ACT[it.a][2] || !!NS.app(ACT[it.a][2]);
      function sub(it) {
        if (it.a === 'water') return '今天 ' + (water.d === today() ? water.n : 0) + ' 杯';
        if (it.a === 'pomo') return pomoEnd > Date.now() ? '剩余 ' + NS.fmtDur(pomoEnd - Date.now()) : '25 分钟';
        if (it.a === 'dark') return api.isDark() ? '当前：深色' : '当前：浅色';
        if (it.a === 'focus') return sys.settings.focus ? '已打开' : '已关闭';
        return ACT[it.a][2] ? '打开 App' : '1 个动作';
      }
      const card = it => '<div class="xsc-card" data-id="' + it.id + '" style="background:linear-gradient(160deg,' + COLORS[it.c][0] + ',' + COLORS[it.c][1] + ')">' +
        '<span class="xsc-ic"><svg class="xsc-ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16"/></svg>' + NS.sf(ACT[it.a][1], { size: 21, color: '#fff' }) + '<i>' + NS.sf('checkmark', { size: 20, weight: 3, color: '#fff' }) + '</i></span>' +
        '<button class="xsc-more">' + NS.sf('ellipsis', { size: 18, color: '#fff' }) + '</button><b>' + U.esc(it.t) + '</b><small>' + sub(it) + '</small></div>';
      function paint() {
        if (!grid) return;
        const items = list.filter(usable).filter(it => !q || it.t.includes(q));
        grid.innerHTML = items.length ? items.map(card).join('') : '<p class="xsc-none">' + (q ? '没有匹配的快捷指令' : '轻点右上角的加号，创建第一个快捷指令。') + '</p>';
      }
      function result(it) {
        const a = it.a;
        if (a === 'dark') { sys.set('dark', !sys.settings.dark); return sys.settings.dark ? '已切换为深色外观' : '已切换为浅色外观'; }
        if (a === 'focus') { sys.set('focus', sys.settings.focus ? null : 'dnd'); return sys.settings.focus ? '勿扰模式已打开' : '勿扰模式已关闭'; }
        if (a === 'water') { if (water.d !== today()) water = { d: today(), n: 0 }; water.n++; api.store.set('water', water); return '已记录，今天喝了 ' + water.n + ' 杯水'; }
        if (a === 'pomo') {
          if (pomoEnd > Date.now()) { pomoEnd = 0; api.store.set('pomo', 0); return '番茄钟已停止'; }
          pomoEnd = Date.now() + 25 * 60000; api.store.set('pomo', pomoEnd); return '番茄钟已开始，25 分钟后提醒你';
        }
        if (a === 'dice') return '🎲 掷出了 ' + (1 + Math.floor(Math.random() * 6)) + ' 点';
        return null;
      }
      function run(it, el) {
        if (el.classList.contains('run')) return;
        el.classList.add('run'); NS.haptic(8);
        api.timeout(() => {
          el.classList.add('done');
          const msg = result(it);
          api.timeout(() => {
            el.classList.remove('run', 'done'); paint();
            if (ACT[it.a][2]) api.open(ACT[it.a][2]);
            else api.toast('“' + it.t + '”：' + msg, { icon: 'checkmark-circle-fill' });
          }, 520);
        }, 760);
      }
      function edit(it) {
        let name = it ? it.t : '', act = it ? it.a : 'water', col = it ? it.c : 5, nameIn;
        const keys = Object.keys(ACT).filter(k => !ACT[k][2] || NS.app(ACT[k][2]));
        X.sheet(api, { title: it ? '编辑快捷指令' : '新建快捷指令', cls: 'grouped', left: [{ text: '取消' }],
          right: [{ text: '完成', bold: true, onTap: (e, b, s) => {
            name = nameIn.value.trim() || ACT[act][0];
            if (it) Object.assign(it, { t: name, a: act, c: col }); else list.push({ id: 'u' + Date.now().toString(36), t: name, a: act, c: col });
            save(); paint(); s.close();
          } }],
          render(c) {
            const draw = () => {
              c.innerHTML = '<div class="xsc-prev"><div class="xsc-card" style="background:linear-gradient(160deg,' + COLORS[col][0] + ',' + COLORS[col][1] + ')"><span class="xsc-ic">' + NS.sf(ACT[act][1], { size: 21, color: '#fff' }) + '</span><b></b></div></div>' +
                '<div class="xsc-name"><input placeholder="快捷指令名称" maxlength="16"></div><div class="xsc-cols">' + COLORS.map((cc, i) => '<button data-c="' + i + '" class="' + (i === col ? 'on' : '') + '" style="background:' + cc[1] + '"></button>').join('') + '</div>';
              nameIn = U.q('input', c); nameIn.value = name; U.q('.xsc-prev b', c).textContent = name || ACT[act][0];
              nameIn.addEventListener('input', () => { name = nameIn.value; U.q('.xsc-prev b', c).textContent = name || ACT[act][0]; });
              ui.list(c, [{ header: '动作', rows: keys.map(k => ({ title: ACT[k][0], icon: { sf: ACT[k][1], bg: COLORS[col][1] }, check: k === act, onTap: () => { act = k; draw(); } })) }]);
            };
            draw();
            U.on(c, 'click', '.xsc-cols button', (e, b) => { col = +b.getAttribute('data-c'); name = nameIn.value; draw(); });
          } });
      }
      function more(it) {
        api.sheet({ title: it.t, items: [
          { text: '运行', onTap: () => { const el = U.q('[data-id="' + it.id + '"]', grid); if (el) run(it, el); } },
          { text: '编辑', onTap: () => edit(it) },
          { text: '复制', onTap: () => { list.splice(list.indexOf(it) + 1, 0, Object.assign({}, it, { id: 'u' + Date.now().toString(36), t: it.t + ' 2' })); save(); paint(); } },
          { text: '删除', style: 'destructive', onTap: () => api.alert({ title: '要删除“' + it.t + '”吗？', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => { list = list.filter(x => x !== it); save(); paint(); } }] }) }
        ] });
      }
      ui.nav(view, { title: '快捷指令', large: true, bg: 'grouped', search: { placeholder: '搜索', onInput: v => { q = v; paint(); } },
        right: [{ icon: 'plus', onTap: () => edit(null) }],
        render(el) {
          el.innerHTML = '<div class="xsc-grid"></div>';
          grid = U.q('.xsc-grid', el); paint();
          grid.addEventListener('click', e => {
            const c = e.target.closest('.xsc-card'); if (!c) return;
            const it = list.find(x => x.id === c.getAttribute('data-id'));
            if (e.target.closest('.xsc-more')) more(it); else run(it, c);
          });
        } });
      api.interval(() => {
        if (pomoEnd && Date.now() >= pomoEnd) { pomoEnd = 0; api.store.set('pomo', 0); api.notify({ title: '番茄钟', body: '25 分钟到了，休息一下吧！' }); }
        if (pomoEnd && api.isActive()) { const it = list.find(x => x.a === 'pomo'), el = it && grid && U.q('[data-id="' + it.id + '"] small', grid); if (el) el.textContent = sub(it); }
      }, 1000);
      api.on('theme', paint);
      return { onShow: paint };
    }
  });
})();

/* ===========================================================
   密码 passwords（iOS 18 新 App：分类卡片、列表、面容 ID 解锁后查看/拷贝/修改密码、实时验证码、无线局域网、安全建议、最近删除）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const SEED = [
    ['青柠超市', 'qingning.example', 'xiaoman.lin@icloud.example', 'Qn#7v2Lk9pW', '#2fb36b'], ['星河银行', 'xinghe-bank.example', 'linxiaoman', 'Xh8!rT3mZq', '#c8102e', 'pk', 'otp'],
    ['云笔记', 'yunbiji.example', 'xiaoman.lin@icloud.example', 'yunbiji2024', '#f5a623', '', 'otp'], ['栖木社区', 'qimu.example', 'xiaoman_lin', 'qimu2024', '#6b8e5a'],
    ['远行旅行', 'yuanxing.example', '138****5521', 'Yx-48pLm!sd', '#0a84ff', 'pk'], ['小鹿课堂', 'xiaolu.example', 'xiaoman.lin@icloud.example', 'qimu2024', '#af52de'],
    ['果然咖啡', 'guoran.example', '138****5521', 'Gr@6152kfe', '#8b5a3c'], ['漫步运动', 'manbu.example', 'xiaoman', '12345678', '#ff6b35'],
    ['拾光书店', 'shiguang.example', 'xiaoman.lin@icloud.example', 'Sg$93nVb2!', '#d4a017'], ['顺达快递', 'shunda.example', '138****5521', 'Sd7712#qa', '#e0a800'],
    ['鲸鱼音乐', 'jingyu-music.example', 'xiaoman.lin', 'Jy*5tq8Wn', '#0b6e99', '', 'otp'], ['优选外卖', 'youxuan.example', '138****5521', 'Yx!72hdP0', '#ff9500']
  ];
  const WIFI = [['BiliBiliOS-5G', 'sim2026wifi'], ['林家客厅', 'linjia8888'], ['咖啡馆访客', 'coffee2024'], ['公司访客网络', 'Guest@2026']];
  const CATS = [['all', '全部', 'key-fill', '#0a84ff'], ['pk', '通行密钥', 'passkey', '#30b94d'], ['otp', '验证码', 'lock-clock', '#ffb000'], ['wifi', '无线局域网', 'wifi', '#32ade6'],
    ['sec', '安全性', 'shield-exclaim', '#ff3b30'], ['del', '已删除', 'trash-fill', '#8e8e93']];
  const weak = p => p.length < 8 || /^\d+$/.test(p) || /^[a-z]+\d{4}$/.test(p);
  function strong() {
    const L = 'abcdefghijkmnopqrstuvwxyz', D = '23456789'; let out = [];
    for (let g = 0; g < 3; g++) { let s = ''; for (let i = 0; i < 6; i++) s += L[Math.floor(Math.random() * L.length)]; out.push(s); }
    const g = Math.floor(Math.random() * 3), k = Math.floor(Math.random() * 6);
    out[g] = out[g].slice(0, k) + D[Math.floor(Math.random() * D.length)] + out[g].slice(k + 1);
    out[(g + 1) % 3] = out[(g + 1) % 3][0].toUpperCase() + out[(g + 1) % 3].slice(1);
    return out.join('-');
  }
  const otp = (seed, slot) => String(NS.hash(seed + ':' + slot) % 1000000).padStart(6, '0');
  const siteIc = (a, s) => '<span class="xpw-site" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.46) + 'px;background:' + a.col + '">' + U.esc(a.n[0]) + '</span>';

  NS.defineApp({
    id: 'passwords', name: '密码', icon: 'passwords', category: 'util',
    render(view, api) {
      const ui = api.ui;
      let accs = api.store.get('accs', null) || SEED.map((s, i) => ({ id: 'p' + i, n: s[0], site: s[1], u: s[2], p: s[3], col: s[4], pk: s[5] === 'pk', otp: s[6] === 'otp' || s[5] === 'otp', t: Date.now() - (i + 3) * 864e5 * 7 }));
      let unlocked = false, root = null;
      const save = () => api.store.set('accs', accs);
      const live = () => accs.filter(a => !a.del).sort((a, b) => a.n.localeCompare(b.n, 'zh'));
      const reused = a => !a.del && accs.some(b => b !== a && !b.del && b.p === a.p);
      const issues = () => live().filter(a => weak(a.p) || reused(a));
      const count = k => k === 'all' ? live().length : k === 'pk' ? live().filter(a => a.pk).length : k === 'otp' ? live().filter(a => a.otp).length : k === 'wifi' ? WIFI.length : k === 'sec' ? issues().length : accs.filter(a => a.del).length;
      function auth() { if (unlocked) return Promise.resolve(); return X.faceid(api).then(() => { unlocked = true; }); }
      function copy(t, what) { try { navigator.clipboard.writeText(t); } catch (e) {} api.toast('已拷贝' + what, { icon: 'doc-on-doc' }); }
      const accRow = (nav, a) => ({ title: a.n, subtitle: a.u, icon: { html: siteIc(a, 30) }, iconSize: 30, chevron: true, onTap: () => auth().then(() => nav.push(detail(a))) });

      function rootSpec() {
        let res = null, body = null;
        return { title: '密码', large: true, bg: 'grouped', right: [{ icon: 'plus', onTap: () => add() }],
          search: { placeholder: '搜索', onInput: q => { body.style.display = q ? 'none' : ''; res.innerHTML = ''; if (!q) return; const hits = live().filter(a => (a.n + a.site + a.u).toLowerCase().includes(q.toLowerCase()));
            if (!hits.length) { res.innerHTML = '<p class="xpw-none">没有找到“' + U.esc(q) + '”</p>'; return; } ui.list(res, [{ rows: hits.map(a => accRow(root.nav, a)) }]); } },
          render(el, page) {
            root = page;
            el.innerHTML = '<div class="xpw-res"></div><div class="xpw-body"><div class="xpw-tiles"></div><div class="xpw-foot"></div></div>';
            res = U.q('.xpw-res', el); body = U.q('.xpw-body', el);
            page.repaint = () => {
              U.q('.xpw-tiles', el).innerHTML = CATS.map(c => '<button class="xpw-tile" data-k="' + c[0] + '"><i style="background:' + c[3] + '">' + NS.sf(c[2], { size: 19, color: '#fff', knock: c[3] }) + '</i><b>' + count(c[0]) + '</b><span>' + c[1] + '</span></button>').join('');
              const f = U.q('.xpw-foot', el); f.innerHTML = '';
              ui.list(f, [{ header: '共享群组', footer: '与家人共享的密码和通行密钥会同步到每位成员的设备上。', rows: [{ title: '家庭', subtitle: '与妈妈共享 · ' + Math.min(3, live().length) + ' 个密码', icon: { sf: 'person-2-fill', bg: '#0a84ff' }, chevron: true, onTap: () => auth().then(() => page.nav.push(listSpec('fam', '家庭'))) }] }]);
            };
            page.repaint();
            U.on(el, 'click', '.xpw-tile', (e, b) => { const k = b.getAttribute('data-k'); const go = () => page.nav.push(listSpec(k, CATS.find(c => c[0] === k)[1])); if (k === 'wifi' || k === 'otp') auth().then(go); else go(); });
          },
          onShow(page) { if (page.repaint) page.repaint(); } };
      }
      function listSpec(k, title) {
        let tm = 0;
        return { title, bg: 'grouped', render(el, page) {
          page.repaint = () => {
            el.innerHTML = '';
            const nav = page.nav;
            if (k === 'all' || k === 'pk' || k === 'fam') {
              const list = k === 'all' ? live() : k === 'pk' ? live().filter(a => a.pk) : live().slice(0, 3);
              ui.list(el, [{ footer: k === 'pk' ? '通行密钥使用面容 ID 登录，比密码更安全，也不会被钓鱼网站窃取。' : k === 'fam' ? '这些密码与“妈妈”共享。' : list.length + ' 个账户', rows: list.map(a => accRow(nav, a)) }]);
            } else if (k === 'otp') {
              el.innerHTML = '<div class="xpw-otps"></div>';
              const box = U.q('.xpw-otps', el);
              const draw = () => {
                const slot = Math.floor(Date.now() / 30000), left = 30 - Math.floor(Date.now() / 1000) % 30;
                box.innerHTML = live().filter(a => a.otp).map(a => '<div class="xpw-otp" data-id="' + a.id + '">' + siteIc(a, 34) + '<div><b>' + a.n + '</b><span>' + a.u + '</span></div><em>' + otp(a.id, slot).replace(/(\d{3})/, '$1 ') + '</em>' +
                  '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle class="xpw-cd" cx="10" cy="10" r="8" style="stroke-dashoffset:' + (50.3 * (1 - left / 30)).toFixed(1) + '"/></svg></div>').join('') + '<p class="xpw-none">轻点验证码即可拷贝。验证码每 30 秒更新一次。</p>';
              };
              draw(); clearInterval(tm); tm = setInterval(() => { if (box.isConnected) draw(); else clearInterval(tm); }, 1000);
              U.on(box, 'click', '.xpw-otp', (e, r) => copy(otp(r.getAttribute('data-id'), Math.floor(Date.now() / 30000)), '验证码'));
            } else if (k === 'wifi') {
              ui.list(el, [{ footer: '此 iPhone 曾加入过的网络。', rows: WIFI.map(w => ({ title: w[0], icon: { sf: 'wifi', bg: '#32ade6', scale: .6 }, chevron: true, onTap: () => nav.push(wifiSpec(w)) })) }]);
            } else if (k === 'sec') {
              const list = issues();
              if (!list.length) { el.innerHTML = '<div class="xpw-ok">' + NS.sf('checkmark-circle-fill', { size: 56, color: 'var(--ios-green)' }) + '<b>没有安全建议</b><p>你的所有密码都足够安全，也没有重复使用。</p></div>'; return; }
              ui.list(el, [{ header: list.length + ' 条安全建议', footer: '重复使用或容易猜到的密码会让账户更容易被盗。轻点账户以更改密码。', rows: list.map(a => ({ title: a.n, subtitle: weak(a.p) ? '密码容易被猜到' : '密码已在其他网站重复使用', icon: { html: siteIc(a, 30) }, iconSize: 30, chevron: true, onTap: () => auth().then(() => nav.push(detail(a))) })) }]);
            } else if (k === 'del') {
              const list = accs.filter(a => a.del);
              if (!list.length) { el.innerHTML = '<div class="xpw-ok">' + NS.sf('trash', { size: 50, color: 'var(--ios-gray)' }) + '<b>没有已删除的项目</b><p>删除的密码会在这里保留 30 天。</p></div>'; return; }
              ui.list(el, [{ footer: '轻点项目可以恢复或永久删除。', rows: list.map(a => ({ title: a.n, subtitle: a.u, icon: { html: siteIc(a, 30) }, iconSize: 30,
                onTap: () => api.sheet({ title: a.n, items: [{ text: '恢复', onTap: () => { a.del = false; save(); page.repaint(); } },
                  { text: '永久删除', style: 'destructive', onTap: () => { accs = accs.filter(x => x !== a); save(); page.repaint(); } }] }) })) }]);
            }
          };
          page.repaint();
        }, onShow(page) { if (page.repaint) page.repaint(); }, onHide() { clearInterval(tm); } };
      }
      function pwRow(get, label) {
        let shown = false;
        return { title: label, cls: 'xpw-pwrow', html: '<span class="xpw-pw">••••••••••</span>', mount: row => {
          const s = U.q('.xpw-pw', row);
          row.addEventListener('click', () => { shown = !shown; s.textContent = shown ? get() : '••••••••••'; s.classList.toggle('on', shown); if (shown) api.sheet({ menu: true, anchor: s, items: [{ text: '拷贝' + label, icon: 'doc-on-doc', onTap: () => copy(get(), label) }] }); });
        } };
      }
      function detail(a) {
        return { title: a.n, bg: 'grouped', right: [{ text: '编辑', onTap: () => api.alert({ title: '编辑密码', message: a.n + '（' + a.u + '）', input: { value: a.p },
          buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => { if (v) { a.p = v; a.t = Date.now(); save(); nav().top.refresh(); } } }] }) }],
          render(el, page) {
            el.innerHTML = '<div class="xpw-hd">' + siteIc(a, 64) + '<b>' + a.n + '</b><span>上次修改：' + U.fmtDate(new Date(a.t), 'YYYY年M月D日') + '</span></div>';
            const slot = Math.floor(Date.now() / 30000);
            ui.list(el, [{ rows: [{ title: '用户名', value: a.u, onTap: () => copy(a.u, '用户名') }, pwRow(() => a.p, '密码'),
              a.pk ? { title: '通行密钥', value: '已创建', icon: null } : null, a.otp ? { title: '验证码', value: otp(a.id, slot).replace(/(\d{3})/, '$1 '), onTap: () => copy(otp(a.id, Math.floor(Date.now() / 30000)), '验证码') } : null].filter(Boolean),
              footer: '轻点密码可显示，轻点用户名可拷贝。' },
            { header: '网站', rows: [{ title: a.site, tint: true }] },
            (weak(a.p) || reused(a)) ? { header: '安全建议', footer: weak(a.p) ? '这个密码太短或太常见，很容易被猜到。' : '这个密码也用在了其他网站上。', rows: [{ title: '更改为强密码', tint: true, onTap: () => {
              const np = strong(); api.alert({ title: '使用强密码？', message: np, buttons: [{ text: '取消', style: 'cancel' }, { text: '使用', onTap: () => { a.p = np; a.t = Date.now(); save(); page.refresh(); api.toast('已更新为强密码', { icon: 'checkmark' }); } }] }); } }] } : null,
            { rows: [{ title: '删除密码', danger: true, onTap: () => api.sheet({ title: '删除“' + a.n + '”的密码？', message: '删除后可以在“已删除”中恢复。', items: [{ text: '删除密码', style: 'destructive', onTap: () => { a.del = true; save(); page.nav.pop(); } }] }) }] }]);
          } };
      }
      function wifiSpec(w) {
        return { title: w[0], bg: 'grouped', render(el) {
          el.innerHTML = '<div class="xpw-hd"><span class="xpw-site" style="width:64px;height:64px;background:#32ade6">' + NS.sf('wifi', { size: 34, color: '#fff' }) + '</span><b>' + w[0] + '</b><span>无线局域网</span></div>';
          ui.list(el, [{ rows: [{ title: '网络名称', value: w[0], onTap: () => copy(w[0], '网络名称') }, pwRow(() => w[1], '密码'), { title: '安全性', value: 'WPA2/WPA3 个人级' }] }]);
        } };
      }
      function add() {
        let f = {};
        X.sheet(api, { title: '新建密码', cls: 'grouped', left: [{ text: '取消' }], right: [{ text: '存储', bold: true, onTap: (e, b, s) => {
          const site = f.site.value.trim(), u = f.u.value.trim(), p = f.p.value;
          if (!site || !p) { api.alert({ title: '请填写网站和密码' }); return; }
          const name = site.replace(/^https?:\/\//, '').split(/[./]/)[0];
          accs.push({ id: 'p' + Date.now().toString(36), n: name, site, u: u || '—', p, col: ['#0a84ff', '#30b94d', '#ff9500', '#af52de', '#ff2d55'][accs.length % 5], t: Date.now() });
          save(); s.close(); if (root && root.repaint) root.repaint(); api.toast('已存储“' + name + '”', { icon: 'key-fill' });
        } }], render(c) {
          c.innerHTML = '<div class="xpw-form"><label>网站<input data-f="site" placeholder="例如 example.com" autocomplete="off"></label><label>用户名<input data-f="u" placeholder="电子邮件或电话号码" autocomplete="off"></label>' +
            '<label>密码<input data-f="p" placeholder="必填" autocomplete="off"></label></div><button class="xpw-gen">' + NS.sf('key-fill', { size: 16 }) + '生成强密码</button>';
          U.qa('input', c).forEach(i => { f[i.getAttribute('data-f')] = i; });
          U.q('.xpw-gen', c).addEventListener('click', () => { f.p.value = strong(); });
        } });
      }
      const navRef = ui.nav(view, rootSpec());
      const nav = () => navRef;
      return { onHide() { unlocked = false; } };
    }
  });
})();

/* ===========================================================
   无边记 freeform（看板列表 → 无限白板：拖动便签/文本/形状、拖动画布平移、轻点编辑、撤销、重命名/删除看板）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios, U = OSSim.u, X = NS.xtras;
  const NOTE_C = ['#ffe680', '#ffb3c7', '#b8f0b0', '#a8d8ff', '#e0c3ff', '#ffd0a1'];
  const SHAPE_C = ['#0a84ff', '#ff9f0a', '#30d158', '#ff375f', '#bf5af2'];
  const SEED = [
    { id: 'b1', n: '旅行计划', t: Date.now() - 2 * 864e5, items: [
      { id: 'i1', k: 'text', x: 40, y: 30, t: '成都之旅 🐼', c: 0 }, { id: 'i2', k: 'note', x: 34, y: 96, t: '11/28 出发\n上海虹桥 08:35', c: 3 },
      { id: 'i3', k: 'note', x: 196, y: 120, t: '大熊猫基地\n早上去！', c: 1 }, { id: 'i4', k: 'note', x: 60, y: 270, t: '火锅 × 2\n串串 × 1', c: 2 },
      { id: 'i5', k: 'shape', x: 220, y: 300, s: 'circle', c: 1 }, { id: 'i6', k: 'note', x: 120, y: 420, t: '记得带充电宝', c: 0 } ] },
    { id: 'b2', n: '读书会', t: Date.now() - 6 * 864e5, items: [
      { id: 'j1', k: 'text', x: 30, y: 30, t: '《云上的灯塔》', c: 0 }, { id: 'j2', k: 'note', x: 30, y: 100, t: '主人公为什么\n选择留下？', c: 4 },
      { id: 'j3', k: 'note', x: 190, y: 150, t: '灯塔 = 等待', c: 5 }, { id: 'j4', k: 'shape', x: 60, y: 290, s: 'rect', c: 0 } ] }
  ];
  const itemHTML = it => it.k === 'note' ? '<div class="xff-it xff-note" data-id="' + it.id + '" style="left:' + it.x + 'px;top:' + it.y + 'px;background:' + NOTE_C[it.c % NOTE_C.length] + '">' + U.esc(it.t).replace(/\n/g, '<br>') + '</div>'
    : it.k === 'text' ? '<div class="xff-it xff-text" data-id="' + it.id + '" style="left:' + it.x + 'px;top:' + it.y + 'px">' + U.esc(it.t) + '</div>'
    : '<div class="xff-it xff-shape xff-' + it.s + '" data-id="' + it.id + '" style="left:' + it.x + 'px;top:' + it.y + 'px;--ios-xffc:' + SHAPE_C[it.c % SHAPE_C.length] + '"></div>';
  function thumb(b) {
    return '<div class="xff-thumb"><div class="xff-tin">' + b.items.map(itemHTML).join('') + '</div></div>';
  }

  NS.defineApp({
    id: 'freeform', name: '无边记', icon: 'freeform', category: 'productivity',
    render(view, api) {
      const ui = api.ui;
      let boards = api.store.get('boards', null) || JSON.parse(JSON.stringify(SEED));
      const save = () => api.store.set('boards', boards);
      let rootPage = null;
      function paintRoot() {
        if (!rootPage) return;
        const el = rootPage.content;
        el.innerHTML = boards.length ? '<div class="xff-grid">' + boards.slice().sort((a, b) => b.t - a.t).map(b => '<div class="xff-card" data-b="' + b.id + '">' + thumb(b) + '<b>' + U.esc(b.n) + '</b><span>' + NS.relTime(b.t) + '</span></div>').join('') + '</div>'
          : '<p class="xff-none">轻点右上角的按钮，创建第一个看板。</p>';
      }
      function newBoard() {
        const b = { id: 'b' + Date.now().toString(36), n: '未命名看板', t: Date.now(), items: [] };
        boards.push(b); save(); paintRoot(); rootPage.nav.push(boardSpec(b));
      }
      function boardSpec(b) {
        let ox = 0, oy = 0, sel = null, undo = [], layer = null, board = null;
        const snap = () => { undo.push(JSON.stringify(b.items)); if (undo.length > 30) undo.shift(); };
        const touch = () => { b.t = Date.now(); save(); };
        function paint() {
          layer.innerHTML = b.items.map(itemHTML).join('');
          layer.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
          board.style.backgroundPosition = ox + 'px ' + oy + 'px';
          if (sel) { const e = U.q('[data-id="' + sel + '"]', layer); if (e) e.classList.add('sel'); }
          page.setRight([{ icon: 'arrow-uturn-left', disabled: !undo.length, onTap: () => { if (!undo.length) return; b.items = JSON.parse(undo.pop()); sel = null; touch(); paint(); } },
            { icon: 'ellipsis-circle', onTap: (e, el) => menu(el) }]);
        }
        let page = null;
        function add(k, extra) {
          snap();
          const r = board.getBoundingClientRect(), sc = r.width / board.offsetWidth;
          const it = Object.assign({ id: 'n' + Date.now().toString(36), k, x: Math.round(board.offsetWidth / 2 - 70 - ox + (Math.random() - 0.5) * 40), y: Math.round(board.offsetHeight / 2 - 90 - oy + (Math.random() - 0.5) * 40), c: Math.floor(Math.random() * 6) }, extra);
          b.items.push(it); sel = it.id; touch(); paint();
          if (k !== 'shape') api.timeout(() => editText(it), 250);
        }
        function editText(it) {
          api.alert({ title: it.k === 'note' ? '编辑便签' : '编辑文本', input: { value: it.t.replace(/\n/g, ' / ') }, buttons: [{ text: '取消', style: 'cancel' },
            { text: '完成', onTap: v => { if (v == null) return; snap(); it.t = v.split(' / ').join('\n') || ' '; touch(); paint(); } }] });
        }
        function itemMenu(it) {
          const items = [];
          if (it.k !== 'shape') items.push({ text: '编辑文字', onTap: () => editText(it) });
          items.push({ text: '更改颜色', onTap: () => { snap(); it.c = (it.c + 1) % (it.k === 'shape' ? SHAPE_C.length : NOTE_C.length); touch(); paint(); } });
          items.push({ text: '复制', onTap: () => { snap(); const c = Object.assign({}, it, { id: 'n' + Date.now().toString(36), x: it.x + 24, y: it.y + 24 }); b.items.push(c); sel = c.id; touch(); paint(); } });
          items.push({ text: '移到最前', onTap: () => { snap(); b.items = b.items.filter(x => x !== it).concat(it); touch(); paint(); } });
          items.push({ text: '删除', style: 'destructive', onTap: () => { snap(); b.items = b.items.filter(x => x !== it); sel = null; touch(); paint(); } });
          api.sheet({ items });
        }
        function menu(anchor) {
          api.sheet({ menu: true, anchor, items: [
            { text: '重新命名', icon: 'pencil', onTap: () => api.alert({ title: '重新命名看板', input: { value: b.n }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => { if (v && v.trim()) { b.n = v.trim(); page.setTitle(b.n); touch(); } } }] }) },
            { text: '回到中心', icon: 'location', onTap: () => { ox = 0; oy = 0; paint(); } },
            { text: '删除看板', icon: 'trash', style: 'destructive', sep: true, onTap: () => api.alert({ title: '删除“' + b.n + '”？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => { boards = boards.filter(x => x !== b); save(); page.nav.pop(); } }] }) }
          ] });
        }
        return { title: b.n, bg: 'plain', cls: 'xff-page', render(el, pg) {
          page = pg;
          const wrap = U.h('<div class="xff-board ios-noscrolldrag"><div class="xff-layer"></div><div class="xff-tools"><button data-t="note">' + NS.sf('note-text', { size: 24 }) + '</button><button data-t="text">' + NS.sf('textformat', { size: 24 }) + '</button>' +
            '<button data-t="circle">' + NS.sf('circle', { size: 24 }) + '</button><button data-t="rect">' + NS.sf('shapes', { size: 24 }) + '</button></div></div>');
          pg.el.appendChild(wrap);
          board = wrap; layer = U.q('.xff-layer', wrap);
          U.on(wrap, 'click', '.xff-tools button', (e, bt) => { const t = bt.getAttribute('data-t'); if (t === 'note') add('note', { t: '新便签' }); else if (t === 'text') add('text', { t: '文本' }); else add('shape', { s: t }); });
          api.pan(layer, { axis: 'any', threshold: 4, filter: e => !!e.target.closest('.xff-it'),
            start(p, e) { const n = e.target.closest('.xff-it'); this.it = b.items.find(x => x.id === n.getAttribute('data-id')); this.el = n; this.x0 = this.it.x; this.y0 = this.it.y; this.sc = n.getBoundingClientRect().width / n.offsetWidth || 1; snap(); sel = this.it.id; U.qa('.sel', layer).forEach(x => x.classList.remove('sel')); n.classList.add('sel', 'drag'); },
            move(p) { this.it.x = Math.round(this.x0 + p.dx); this.it.y = Math.round(this.y0 + p.dy); this.el.style.left = this.it.x + 'px'; this.el.style.top = this.it.y + 'px'; },
            end() { this.el.classList.remove('drag'); touch(); paint(); },
            tap(p, e) { const n = e.target.closest('.xff-it'), it = b.items.find(x => x.id === n.getAttribute('data-id')); if (sel === it.id) itemMenu(it); else { sel = it.id; paint(); } } });
          api.pan(wrap, { axis: 'any', threshold: 4, filter: e => !e.target.closest('.xff-it, .xff-tools'),
            start() { this.ox = ox; this.oy = oy; }, move(p) { ox = this.ox + p.dx; oy = this.oy + p.dy; layer.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; wrap.style.backgroundPosition = ox + 'px ' + oy + 'px'; },
            tap() { if (sel) { sel = null; paint(); } } });
          paint();
        }, onHide() { paintRoot(); } };
      }
      ui.nav(view, { title: '所有看板', large: true, bg: 'grouped', right: [{ icon: 'compose', onTap: () => newBoard() }], render(el, page) {
        rootPage = page; paintRoot();
        el.addEventListener('click', e => { const c = e.target.closest('.xff-card'); if (c) page.nav.push(boardSpec(boards.find(x => x.id === c.getAttribute('data-b')))); });
      }, onShow() { paintRoot(); } });
      return {};
    }
  });
})();
