/* ===========================================================
   macOS 应用 · 语音备忘录
   侧栏：所有录音 / 个人收藏 / 最近删除；中栏：搜索 + 录音列表 + 大红录音键；右栏：波形（以播放头为中心滚动）、进度条、播放控制
   录音：getUserMedia + MediaRecorder 真录音（解码后统一转成 22.05kHz 单声道 WAV，便于拖动定位和裁剪）；
         拿不到麦克风时用合成的人声（共振峰合成）作为录音内容，流程完全一样，不报错
   存储：元数据在 api.store；音频 WAV 以 data URL 存在 OSSim.kv（异步大数据）；种子示例录音按需实时合成
   拖动控件（波形、进度条、裁剪把手）：setPointerCapture + touch-action:none，拖动中只改画面，松手才写入
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp, fmtDate } = OSSim.u;
  const RATE = 22050, PPS = 20;            // 采样率；波形每秒 20 个峰值
  const DAY = 864e5;
  const KV = id => 'macos:voicememos:' + id;

  /* ---------------- 时间格式 ---------------- */
  const pad2 = n => String(n).padStart(2, '0');
  function dur(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + pad2(m) : m) + ':' + pad2(s); }
  function fine(sec) { sec = Math.max(0, sec); const m = Math.floor(sec / 60), s = Math.floor(sec % 60), cs = Math.floor(sec * 100 % 100); return pad2(m) + ':' + pad2(s) + '.' + pad2(cs); }
  function when(ts) {
    const d = new Date(ts), now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (ts >= sod) return fmtDate(d, 'HH:mm');
    if (ts >= sod - DAY) return '昨天';
    if (ts >= sod - 6 * DAY) return '星期' + '日一二三四五六'[d.getDay()];
    return d.getFullYear() === now.getFullYear() ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : fmtDate(d, 'YYYY/M/D');
  }
  const longDate = ts => fmtDate(new Date(ts), 'YYYY年M月D日 HH:mm');

  /* ---------------- 合成音频（种子示例 + 没有麦克风时的录音内容） ---------------- */
  const rng = seed => OSSim.u.rng(seed);
  /* 共振峰人声：音节包络 × 声门脉冲 → 两个共振峰滤波器；speakers 交替说话 */
  function synthVoice(sec, seed, speakers) {
    const n = Math.floor(sec * RATE), out = new Float32Array(n), R = rng(seed);
    const VOW = [[800, 1200], [500, 1800], [320, 2300], [520, 900], [360, 800], [650, 1500]];
    const sp = speakers || [[115, 165]], segs = [];
    let t = .25, who = 0;
    while (t < sec - .3) {
      const phrase = 1.2 + R() * 2.4, f = sp[who];
      let u = t;
      while (u < Math.min(sec - .2, t + phrase)) { const l = .12 + R() * .2; segs.push({ a: u, b: u + l, v: VOW[Math.floor(R() * VOW.length)], f0: f[0] + R() * (f[1] - f[0]), loud: .55 + R() * .45 }); u += l + .02 + R() * .07; }
      t = u + .35 + R() * .7;
      if (sp.length > 1 && R() > .45) who = (who + 1) % sp.length;
    }
    const fl = [{ y1: 0, y2: 0 }, { y1: 0, y2: 0 }];
    let ph = 0, si = 0, noise = 0;
    for (let i = 0; i < n; i++) {
      const tt = i / RATE;
      while (si < segs.length - 1 && tt > segs[si].b + .05) si++;
      const s = segs[si];
      let env = 0;
      if (s && tt >= s.a && tt <= s.b + .05) env = Math.sin(Math.PI * Math.min(1, (tt - s.a) / (s.b - s.a + .05))) * s.loud;
      const f0 = s ? s.f0 * (1 + .06 * Math.sin(tt * 3.1) - .08 * clamp((tt - s.a) / (s.b - s.a + .05), 0, 1)) : 120;
      ph += f0 / RATE; if (ph >= 1) ph -= 1;
      const src = (ph < .4 ? Math.sin(ph / .4 * Math.PI) : 0) - .25;
      let y = 0;
      for (let k = 0; k < 2; k++) {
        const F = s ? s.v[k] : 500, r = Math.exp(-Math.PI * (k ? 120 : 80) / RATE), a1 = 2 * r * Math.cos(2 * Math.PI * F / RATE), a2 = -r * r;
        const yk = (1 - r) * src * (k ? .6 : 1) + a1 * fl[k].y1 + a2 * fl[k].y2;
        fl[k].y2 = fl[k].y1; fl[k].y1 = yk; y += yk;
      }
      noise = noise * .97 + (Math.random() * 2 - 1) * .03;
      out[i] = y * env * .36 + noise * .012;      // 共振峰增益很高，乘 .36 让峰值约 0.7，不削波
    }
    return out;
  }
  /* 钢琴练习：五声音阶上随机生成的原创旋律，每个音 = 衰减的泛音叠加 */
  function synthPiano(sec, seed) {
    const n = Math.floor(sec * RATE), out = new Float32Array(n), R = rng(seed);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], notes = [];
    let t = .4, deg = 4;
    while (t < sec - 1) {
      deg = clamp(deg + Math.round((R() - .5) * 4), 0, scale.length - 1);
      const midi = 60 + scale[deg];
      notes.push([t, midi, .6]);
      if (R() > .7) notes.push([t, midi - 12, .35]);
      if (R() > .85) notes.push([t, 60 + scale[clamp(deg - 2, 0, 9)], .3]);
      t += (R() > .8 ? .9 : .45) + (R() > .9 ? .5 : 0);
    }
    notes.forEach(([st, m, v]) => {
      const fq = 440 * Math.pow(2, (m - 69) / 12), i0 = Math.floor(st * RATE), L = Math.min(n - i0, Math.floor(2.4 * RATE));
      for (let i = 0; i < L; i++) {
        const tt = i / RATE, att = Math.min(1, tt / .005);
        let s = 0;
        for (let k = 1; k <= 6; k++) s += Math.sin(2 * Math.PI * fq * k * tt) / Math.pow(k, 1.3) * Math.exp(-tt * (1.4 + k * .9));
        out[i0 + i] += s * v * att * .32;
      }
    });
    for (let i = 0; i < n; i++) out[i] += (Math.random() * 2 - 1) * .004;
    return out;
  }
  /* 公园鸟鸣：风声底噪 + 频率滑动的啁啾 */
  function synthBirds(sec, seed) {
    const n = Math.floor(sec * RATE), out = new Float32Array(n), R = rng(seed);
    let lp = 0;
    for (let i = 0; i < n; i++) { lp = lp * .985 + (Math.random() * 2 - 1) * .015; out[i] = lp * (.5 + .3 * Math.sin(i / RATE * .7)); }
    let t = .3;
    while (t < sec - .5) {
      const cnt = 2 + Math.floor(R() * 4), base = 2600 + R() * 2400, up = R() > .5;
      for (let c = 0; c < cnt; c++) {
        const st = t + c * (.09 + R() * .06), L = Math.floor((.05 + R() * .07) * RATE), i0 = Math.floor(st * RATE);
        let ph = 0;
        for (let i = 0; i < L && i0 + i < n; i++) {
          const x = i / L, fq = base * (up ? 1 + x * .45 : 1.4 - x * .45);
          ph += 2 * Math.PI * fq / RATE;
          out[i0 + i] += Math.sin(ph) * Math.sin(Math.PI * x) * .32;
        }
      }
      t += .5 + R() * 1.6;
    }
    return out;
  }
  const SEEDS = [
    { id: 'seed-meet', name: '周会记录', age: 2 * DAY + 3.6e6 * 5, sec: 46, gen: () => synthVoice(46, 902, [[105, 150], [190, 260]]) },
    { id: 'seed-piano', name: '钢琴练习', age: 6 * DAY + 3.6e6 * 2, sec: 30, gen: () => synthPiano(30, 4411) },
    { id: 'seed-birds', name: '公园鸟鸣', age: 15 * DAY + 3.6e6 * 7, sec: 21, gen: () => synthBirds(21, 77) }
  ];
  const seedOf = src => SEEDS.find(s => 'seed:' + s.id === src) || null;

  /* ---------------- WAV 编解码 / 峰值 / 重采样 ---------------- */
  function wavBytes(pcm) {
    const n = pcm.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, clamp(pcm[i], -1, 1) * 32767, true);
    return new Uint8Array(buf);
  }
  function toDataUrl(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return 'data:audio/wav;base64,' + btoa(s);
  }
  function fromDataUrl(url) {
    const b = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    const v = new DataView(bytes.buffer), n = Math.max(0, (bytes.length - 44) >> 1), pcm = new Float32Array(n);
    for (let i = 0; i < n; i++) pcm[i] = v.getInt16(44 + i * 2, true) / 32768;
    return pcm;
  }
  function peaksOf(pcm) {
    const step = Math.floor(RATE / PPS), m = Math.ceil(pcm.length / step), p = new Array(m);
    let top = .02;
    for (let i = 0; i < m; i++) { let mx = 0; for (let j = i * step, e = Math.min(pcm.length, j + step); j < e; j++) { const a = Math.abs(pcm[j]); if (a > mx) mx = a; } p[i] = mx; if (mx > top) top = mx; }
    return p.map(x => Math.round(Math.min(1, Math.sqrt(x / top)) * 100));
  }
  /* 任意采样率、声道数的 AudioBuffer → 22.05kHz 单声道（线性插值） */
  function resample(ab) {
    const len = ab.length, ratio = ab.sampleRate / RATE, n = Math.floor(len / ratio), out = new Float32Array(n);
    const chs = Array.from({ length: ab.numberOfChannels }, (_, c) => ab.getChannelData(c));
    for (let i = 0; i < n; i++) {
      const x = i * ratio, k = Math.floor(x), f = x - k, k2 = Math.min(len - 1, k + 1);
      let s = 0; chs.forEach(c => { s += c[k] * (1 - f) + c[k2] * f; });
      out[i] = s / chs.length;
    }
    return out;
  }

  /* ---------------- 小图标 ---------------- */
  const sv = (d, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 16 16">' + d + '</svg>';
  const ln = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const IC = {
    wave: ln('M2 7v2M4.5 5v6M7 3v10M9.5 5.5v5M12 4v8M14.5 7v2', 1.4),
    b15: ln('M8 2.6a5.6 5.6 0 1 1-5.4 4.1', 1.25) + ln('M8.4 .9 6.6 2.6l1.8 1.7', 1.25) + '<text x="8" y="10.9" font-size="5.2" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">15</text>',
    f15: ln('M8 2.6a5.6 5.6 0 1 0 5.4 4.1', 1.25) + ln('M7.6 .9l1.8 1.7-1.8 1.7', 1.25) + '<text x="8" y="10.9" font-size="5.2" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">15</text>',
    play: '<path d="M4.5 2.6v10.8L13.2 8Z" fill="currentColor"/>',
    pause: '<rect x="4" y="2.8" width="2.8" height="10.4" rx=".8" fill="currentColor"/><rect x="9.2" y="2.8" width="2.8" height="10.4" rx=".8" fill="currentColor"/>',
    sliders: ln('M2 4.5h12M2 11.5h12') + '<circle cx="5.5" cy="4.5" r="1.8" fill="var(--mx-content)" stroke="currentColor" stroke-width="1.3"/><circle cx="10.5" cy="11.5" r="1.8" fill="var(--mx-content)" stroke="currentColor" stroke-width="1.3"/>',
    trim: ln('M4 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5H15M1 4h9.5A1.5 1.5 0 0 1 12 5.5V15'),
    restore: ln('M3 6.5h7a3.5 3.5 0 0 1 0 7H6') + ln('M5.5 4 3 6.5 5.5 9')
  };
  const ic = (n, s) => IC[n] ? sv(IC[n], s) : NS.symSvg(n, s);
  const SPEEDS = [.5, .75, 1, 1.25, 1.5, 1.75, 2];
  const spd = v => (v === 1 ? '1' : String(v)) + '×';
  const VIEWS = [['all', '所有录音'], ['fav', '个人收藏'], ['del', '最近删除']];
  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  NS.defineApp({
    id: 'voicememos', name: '语音备忘录', icon: 'voice-memos', bundle: '语音备忘录.app', procName: 'VoiceMemos', keywords: 'voice memos 录音 语音 备忘录 麦克风 lyy',
    titlebar: 'toolbar', sidebar: 200, w: 1000, h: 620, minW: 720, minH: 420, single: true, cls: 'vm-win',
    about: { version: '3.1', build: '3.1.0.42' },
    menus(api, S) {
      const V = api.vm, has = !!(V && api.win), cur = has ? V.cur() : null, recing = has && !!V.rec, free = cur && !recing && !V.edit;
      const shareSub = [{ label: '存储到“下载”文件夹', action: () => V.share(cur, '/Users/user/Downloads') }, { label: '存储到“桌面”', action: () => V.share(cur, '/Users/user/Desktop') }];
      return [
        { title: '文件', items: [
          { label: recing ? '完成录音' : '新录音', key: '⌘N', disabled: !has || !!V.edit, action: () => recing ? V.stopRec() : V.startRec() },
          { label: '复制', key: '⌘D', disabled: !free, action: () => V.duplicate(cur) },
          { label: '共享', disabled: !free, sub: shareSub }, '-',
          { label: cur && cur.del ? '永久删除…' : '删除', key: '⌘⌫', disabled: !free, action: () => cur.del ? V.purge(cur) : V.del(cur) },
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S, ['-', { label: '重命名', disabled: !free, action: () => V.renameDetail() },
          { label: '编辑录音', key: '⌘E', disabled: !free || !!cur.del, action: () => V.startEdit(cur) },
          { label: cur && cur.fav ? '从个人收藏中移除' : '添加到个人收藏', disabled: !cur || recing, action: () => V.toggleFav(cur) }]),
        { title: '显示', items: [{ label: '显示边栏', key: '⌃⌘S', checked: has && V.D.sb, disabled: !has, action: () => V.toggleSb() }, '-']
          .concat(VIEWS.map(([k, n], i) => ({ label: n, key: '⌘' + (i + 1), checked: has && V.view === k, disabled: !has || recing, action: () => V.go(k) }))) },
        { title: '控制', items: [
          { label: has && V.playing ? '暂停' : '播放', key: '空格', disabled: !cur || recing, action: () => V.toggle() },
          { label: '后退 15 秒', key: '⌘←', disabled: !cur || recing, action: () => V.skip(-15) },
          { label: '前进 15 秒', key: '⌘→', disabled: !cur || recing, action: () => V.skip(15) }, '-',
          { label: '播放速度', disabled: !has, sub: SPEEDS.map(v => ({ label: spd(v), checked: has && V.D.speed === v, action: () => V.setSpeed(v) })) },
          { label: '跳过静音', checked: has && V.D.skip, disabled: !has, action: () => V.setSkip(!V.D.skip) }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      let D = store.get('data', null);
      if (!D) D = { recs: SEEDS.map(s => ({ id: s.id, name: s.name, ts: Date.now() - s.age, sec: s.sec, src: 'seed:' + s.id, fav: s.id === 'seed-piano' })), n: 0, speed: 1, skip: false, sb: true };
      D.recs = D.recs.filter(r => !(r.del && Date.now() - r.del > 30 * DAY));
      const save = () => store.set('data', D);
      const V = api.vm = { D, view: 'all', q: '', sel: null, playing: false, pos: 0, rec: null, edit: null };
      const cache = new Map();
      const audio = new Audio();
      audio.preservesPitch = true;
      let actx = null;
      const ac = () => { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; };
      api.cleanup(() => { audio.pause(); audio.removeAttribute('src'); cache.forEach(c => URL.revokeObjectURL(c.url)); if (actx) actx.close().catch(() => {}); });

      api.toolbar.innerHTML = '<button class="mx-tbtn" data-a="sb" title="显示或隐藏边栏">' + NS.sym('sidebar-left') + '</button><span class="mx-tb-title vm-tbtitle"></span><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn vm-tb-txt" data-a="edit" title="编辑录音">' + ic('trim', 15) + '<span>编辑</span></button>' +
        '<button class="mx-tbtn" data-a="share" title="共享">' + NS.sym('share') + '</button><button class="mx-tbtn" data-a="del" title="删除">' + NS.sym('trash') + '</button>' +
        '<button class="mx-tbtn" data-a="opts" title="播放设置">' + ic('sliders', 17) + '</button>';
      body.innerHTML = '<div class="mx-sidebar vm-sb">' + VIEWS.map(([k, n]) => '<div class="mx-sb-item" data-v="' + k + '"><span class="mx-sym">' + (k === 'all' ? ic('wave') : k === 'fav' ? NS.symSvg('heart') : NS.symSvg('trash')) + '</span><span class="mx-sb-label">' + n + '</span><span class="mx-sb-count"></span></div>').join('') + '</div>' +
        '<div class="mx-main vm-main"><div class="vm-col"><div class="mx-search mx-small vm-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div><div class="vm-rows"></div><div class="vm-foot"></div></div><div class="vm-detail"></div></div>';
      const $ = s => body.querySelector(s);
      const sb = $('.vm-sb'), rows = $('.vm-rows'), foot = $('.vm-foot'), detail = $('.vm-detail'), search = $('.vm-search input'), tb = api.toolbar;
      const byId = id => D.recs.find(r => r.id === id) || null;
      V.cur = () => byId(V.sel);
      function list() {
        const q = V.q.toLowerCase();
        return D.recs.filter(r => (V.view === 'del' ? !!r.del : !r.del && (V.view !== 'fav' || r.fav)) && (!q || r.name.toLowerCase().indexOf(q) >= 0)).sort((a, b) => b.ts - a.ts);
      }
      V.list = list;

      /* ---------- 侧栏 / 列表 ---------- */
      function applySb() {
        api.el.style.setProperty('--mx-sb-w', D.sb ? '200px' : '0px');
        api.el.classList.toggle('vm-nosb', !D.sb);
      }
      V.toggleSb = () => { D.sb = !D.sb; save(); applySb(); api.refreshMenus(); };
      function renderList() {
        sb.querySelectorAll('[data-v]').forEach(x => {
          x.classList.toggle('mx-sel', x.dataset.v === V.view);
          const k = x.dataset.v, c = D.recs.filter(r => k === 'del' ? r.del : !r.del && (k !== 'fav' || r.fav)).length;
          x.querySelector('.mx-sb-count').textContent = c || '';
        });
        tb.querySelector('.vm-tbtitle').textContent = VIEWS.find(v => v[0] === V.view)[1];
        const l = list();
        let html = '';
        if (V.rec && V.view !== 'del') html += '<div class="vm-row vm-recrow mx-sel"><div class="vm-r1"><b>' + esc(V.rec.name) + '</b><i class="vm-dot"></i></div><div class="vm-r2"><span>' + when(V.rec.start) + '</span><span class="vm-rt">' + dur(V.rec.elapsed) + '</span></div></div>';
        html += l.map(r => '<div class="vm-row' + (r.id === V.sel && !V.rec ? ' mx-sel' : '') + '" data-id="' + r.id + '"><div class="vm-r1"><b class="vm-name">' + esc(r.name) + '</b>' + (r.fav && V.view !== 'fav' ? '<span class="vm-fav">' + NS.symSvg('heart-fill', 10) + '</span>' : '') + '</div>' +
          '<div class="vm-r2"><span>' + (r.del ? Math.max(1, 30 - Math.floor((Date.now() - r.del) / DAY)) + ' 天后删除' : when(r.ts)) + '</span><span>' + dur(r.sec) + '</span></div></div>').join('');
        if (!html) html = '<div class="vm-empty">' + (V.q ? '没有结果' : V.view === 'del' ? '没有最近删除的录音' : V.view === 'fav' ? '没有个人收藏' : '没有录音') + '</div>';
        rows.innerHTML = html;
        foot.innerHTML = V.view === 'del'
          ? '<button class="mx-btn" data-a="restoreAll"' + (l.length ? '' : ' disabled') + '>全部恢复</button><button class="mx-btn" data-a="purgeAll"' + (l.length ? '' : ' disabled') + '>全部删除</button>'
          : '<button class="vm-recbtn' + (V.rec ? ' vm-on' : '') + '" title="' + (V.rec ? '完成录音' : '开始录音') + '"' + (V.edit ? ' disabled' : '') + '><i></i></button>';
        const cur = V.cur(), free = cur && !V.rec && !V.edit;
        tb.querySelector('[data-a="edit"]').disabled = !free || !!cur.del;
        tb.querySelector('[data-a="share"]').disabled = !free;
        tb.querySelector('[data-a="del"]').disabled = !free;
        tb.querySelector('[data-a="del"]').title = cur && cur.del ? '永久删除' : '删除';
        api.refreshMenus();
      }

      /* ---------- 音频数据 ---------- */
      async function load(r) {
        if (cache.has(r.id)) return cache.get(r.id);
        let pcm = null;
        if (/^seed:/.test(r.src)) { const s = seedOf(r.src); pcm = s ? s.gen() : null; }
        else { try { const u = await OSSim.kv.get(KV(r.id)); if (u) pcm = fromDataUrl(u); } catch (e) {} }
        if (!pcm || !pcm.length) pcm = new Float32Array(Math.max(1, Math.round((r.sec || 1) * RATE)));
        return setCache(r.id, pcm);
      }
      function setCache(id, pcm) {
        const old = cache.get(id); if (old) URL.revokeObjectURL(old.url);
        const c = { pcm, peaks: peaksOf(pcm), url: URL.createObjectURL(new Blob([wavBytes(pcm)], { type: 'audio/wav' })) };
        cache.set(id, c);
        if (audio.dataset.id === id) { audio.dataset.id = ''; }
        return c;
      }
      const peaksFor = id => (cache.get(id) || {}).peaks || [];
      const recLen = () => { const r = V.cur(); return V.edit ? V.edit.pcm.length / RATE : r ? r.sec : 0; };

      /* ---------- 波形 ---------- */
      const scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
      function prepCanvas(cv) {
        const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
        const k = (window.devicePixelRatio || 1) * scale();
        const bw = Math.round(W * k), bh = Math.round(H * k);
        if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
        const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
        return { c, W, H };
      }
      function colors() {
        const dark = S.isDark(), accent = getComputedStyle(api.el).getPropertyValue('--mx-accent').trim() || '#007aff';
        return { on: dark ? '#f2f2f7' : '#3a3a3c', off: dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.24)', txt: dark ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.42)', line: dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)', accent, rec: '#ff453a' };
      }
      /* 播放/录音：播放头固定在中间，波形滚动（每秒 60px） */
      function drawScroll(cv, peaks, pos, rec) {
        const p = prepCanvas(cv); if (!p) return;
        const { c, W, H } = p, col = colors(), pps = PPS * 3, top = 22, mid = top + (H - top) / 2, amp = (H - top) / 2 - 8;
        c.font = '10px -apple-system, "OSSim Inter", "Microsoft YaHei", sans-serif'; c.textAlign = 'center';
        const s0 = Math.floor((pos - W / 2 / pps) * 4) / 4, s1 = pos + W / 2 / pps;
        for (let s = Math.max(0, s0); s <= s1; s += .25) {
          const x = W / 2 + (s - pos) * pps, major = Math.abs(s - Math.round(s)) < .01;
          c.fillStyle = col.txt; c.fillRect(Math.round(x), major ? 12 : 16, 1, major ? 8 : 4);
          if (major) c.fillText(dur(s), x, 9);
        }
        c.fillStyle = col.line; c.fillRect(0, top, W, 1); c.fillRect(0, Math.round(mid), W, 1);
        const i0 = Math.max(0, Math.floor((pos - W / 2 / pps) * PPS)), i1 = Math.min(peaks.length - 1, Math.ceil((pos + W / 2 / pps) * PPS));
        for (let i = i0; i <= i1; i++) {
          const x = W / 2 + (i / PPS - pos) * pps, hh = Math.max(1, peaks[i] / 100 * amp);
          c.fillStyle = rec ? col.rec : (i / PPS <= pos ? col.on : col.off);
          c.fillRect(x, mid - hh, 2, hh * 2);
        }
        c.fillStyle = rec ? col.rec : col.accent;
        c.fillRect(W / 2 - 1, top - 2, 2, H - top + 2);
        c.beginPath(); c.arc(W / 2, top - 2, 4, 0, 7); c.fill();
        c.beginPath(); c.arc(W / 2, H - 3, 3, 0, 7); c.fill();
      }
      /* 编辑：整段缩放到画布宽度，黄色把手框出选区 */
      function drawEdit(cv) {
        const p = prepCanvas(cv); if (!p || !V.edit) return;
        const { c, W, H } = p, col = colors(), E = V.edit, total = E.pcm.length / RATE || 1, k = W / total, mid = H / 2, amp = H / 2 - 10;
        const step = Math.max(1, Math.floor(E.peaks.length / W * 1.5)), bw = Math.max(1, k / PPS * step * .6);
        for (let i = 0; i < E.peaks.length; i += step) {
          let mx = 0; for (let j = i; j < i + step && j < E.peaks.length; j++) mx = Math.max(mx, E.peaks[j]);
          const t = i / PPS, hh = Math.max(1, mx / 100 * amp);
          c.fillStyle = t >= E.a && t <= E.b ? col.on : col.off;
          c.fillRect(t * k, mid - hh, bw, hh * 2);
        }
        const xa = E.a * k, xb = E.b * k;
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, xa, H); c.fillRect(xb, 0, W - xb, H);
        c.strokeStyle = '#ffcc00'; c.lineWidth = 3; c.strokeRect(xa + 1.5, 1.5, Math.max(0, xb - xa - 3), H - 3);
        c.fillStyle = '#ffcc00'; c.fillRect(xa, 0, 9, H); c.fillRect(xb - 9, 0, 9, H);
        c.fillStyle = 'rgba(0,0,0,.45)'; [xa + 3, xa + 5, xb - 6, xb - 4].forEach(x => c.fillRect(x, mid - 8, 1, 16));
        c.fillStyle = col.accent; c.fillRect(V.pos * k - 1, 0, 2, H);
      }

      /* ---------- 详情 ---------- */
      function renderDetail() {
        const r = V.cur();
        if (V.rec) {
          const R = V.rec;
          detail.innerHTML = '<div class="vm-d vm-d-rec"><div class="vm-dh"><div class="vm-title vm-ts">' + esc(R.name) + '</div><div class="vm-meta"><i class="vm-dot"></i><span class="vm-rstate">' + (R.paused ? '已暂停' : '正在录音') + '</span> · ' + longDate(R.start) + ' · 输入：' + (R.mode === 'mic' ? esc(R.dev || '内建麦克风') : 'BiliBiliOS 合成人声') + '</div></div>' +
            '<div class="vm-wavebox"><canvas class="vm-wave"></canvas></div><div class="vm-big">00:00.00</div>' +
            '<div class="vm-ctrls vm-ctrls-rec"><button class="mx-btn mx-large" data-a="rpause">' + (R.paused ? '继续' : '暂停') + '</button><button class="mx-btn mx-large mx-primary" data-a="rdone">完成</button></div></div>';
        } else if (V.edit) {
          detail.innerHTML = '<div class="vm-d vm-d-edit"><div class="vm-dh"><div class="vm-title vm-ts">编辑“' + esc(r ? r.name : '') + '”</div><div class="vm-meta">拖动两侧的黄色把手选择范围，然后选取“修剪”保留所选部分，或选取“删除”去掉所选部分。</div></div>' +
            '<div class="vm-wavebox vm-wb-edit"><canvas class="vm-wave"></canvas></div><div class="vm-big vm-sel-t"></div>' +
            '<div class="vm-ctrls vm-ctrls-edit"><button class="vm-cbtn vm-play" data-a="play" title="试听所选部分">' + ic('play', 22) + '</button><span class="vm-gap"></span>' +
            '<button class="mx-btn mx-large" data-a="trim">修剪</button><button class="mx-btn mx-large" data-a="cut">删除</button><span class="vm-grow"></span>' +
            '<button class="mx-btn mx-large" data-a="ecancel">取消</button><button class="mx-btn mx-large mx-primary" data-a="esave"' + (V.edit.dirty ? '' : ' disabled') + '>存储</button></div></div>';
        } else if (!r) {
          detail.innerHTML = '<div class="vm-none">' + S.A.glyph('mic', { size: 44 }) + '<b>' + (V.view === 'del' ? '没有选择录音' : '点按红色录音按钮开始录音') + '</b><span>' + (V.view === 'del' ? '已删除的录音会在这里保留 30 天。' : '录音会自动存储到“所有录音”中。') + '</span></div>';
        } else {
          const left = r.del ? Math.max(1, 30 - Math.floor((Date.now() - r.del) / DAY)) : 0;
          detail.innerHTML = '<div class="vm-d">' + (r.del ? '<div class="vm-banner"><span>此录音将在 ' + left + ' 天后永久删除。</span><button class="mx-btn" data-a="restore">恢复</button><button class="mx-btn" data-a="purge">永久删除…</button></div>' : '') +
            '<div class="vm-dh"><input class="vm-title" value="' + esc(r.name) + '" spellcheck="false"' + (r.del ? ' readonly' : '') + '><div class="vm-meta">' + longDate(r.ts) + '</div></div>' +
            '<div class="vm-wavebox"><canvas class="vm-wave"></canvas></div><div class="vm-big">00:00.00</div>' +
            '<div class="vm-scrub"><div class="vm-track"><i></i><b></b></div><div class="vm-times"><span></span><span></span></div></div>' +
            '<div class="vm-ctrls"><button class="vm-spd" data-a="spd" title="播放速度"></button><div class="vm-tr"><button class="vm-cbtn" data-a="b15" title="后退 15 秒">' + ic('b15', 24) + '</button>' +
            '<button class="vm-cbtn vm-play" data-a="play" title="播放"></button><button class="vm-cbtn" data-a="f15" title="前进 15 秒">' + ic('f15', 24) + '</button></div>' +
            '<button class="vm-cbtn vm-favbtn' + (r.fav ? ' vm-on' : '') + '" data-a="fav" title="' + (r.fav ? '从个人收藏中移除' : '添加到个人收藏') + '">' + NS.symSvg(r.fav ? 'heart-fill' : 'heart', 17) + '</button></div></div>';
          const ti = detail.querySelector('.vm-title');
          ti.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ti.blur(); else if (e.key === 'Escape') { ti.value = r.name; ti.blur(); } });
          ti.addEventListener('change', () => V.rename(r, ti.value));
          bindDrag();
        }
        if (V.edit) bindEditDrag();
        paintPos();
      }
      function paintPos() {
        const cv = detail.querySelector('.vm-wave');
        if (V.rec) {
          const R = V.rec;
          if (cv) drawScroll(cv, R.peaks, R.elapsed, true);
          const b = detail.querySelector('.vm-big'); if (b) b.textContent = fine(R.elapsed);
          const rt = rows.querySelector('.vm-rt'); if (rt) rt.textContent = dur(R.elapsed);
          return;
        }
        if (V.edit) {
          if (cv) drawEdit(cv);
          const E = V.edit, t = detail.querySelector('.vm-sel-t');
          if (t) t.textContent = fine(E.a) + ' – ' + fine(E.b) + '（' + (E.b - E.a).toFixed(2) + ' 秒）';
          const pl = detail.querySelector('.vm-play'); if (pl) pl.innerHTML = ic(V.playing ? 'pause' : 'play', 22);
          return;
        }
        const r = V.cur(); if (!r) return;
        const total = r.sec || 0;
        if (cv) drawScroll(cv, peaksFor(r.id), V.pos, false);
        const b = detail.querySelector('.vm-big'); if (b) b.textContent = fine(V.pos);
        const tr = detail.querySelector('.vm-track');
        if (tr) { const pc = total ? clamp(V.pos / total, 0, 1) * 100 + '%' : '0%'; tr.querySelector('i').style.width = pc; tr.querySelector('b').style.left = pc; }
        const ts = detail.querySelectorAll('.vm-times span');
        if (ts.length) { ts[0].textContent = dur(V.pos); ts[1].textContent = '-' + dur(Math.max(0, total - V.pos)); }
        const pl = detail.querySelector('.vm-play'); if (pl) { pl.innerHTML = ic(V.playing ? 'pause' : 'play', 26); pl.title = V.playing ? '暂停' : '播放'; }
        const sp = detail.querySelector('.vm-spd'); if (sp) { sp.textContent = spd(D.speed); sp.classList.toggle('vm-on', D.speed !== 1); }
      }

      /* ---------- 播放 ---------- */
      let raf = 0;
      function tick() {
        raf = 0;
        if (V.playing) {
          V.pos = audio.currentTime;
          if (V.edit) { if (V.pos >= V.edit.b) { audio.pause(); V.playing = false; V.pos = V.edit.b; api.refreshMenus(); } }
          else if (D.skip) skipSilence();
        }
        paintPos();
        if (V.playing || V.rec) raf = requestAnimationFrame(tick);
      }
      const loop = () => { if (!raf) raf = requestAnimationFrame(tick); };
      api.cleanup(() => cancelAnimationFrame(raf));
      function skipSilence() {
        const pk = peaksFor(V.sel), i = Math.floor(V.pos * PPS);
        if (i >= pk.length || pk[i] > 18) return;
        let j = i; while (j < pk.length && pk[j] <= 18) j++;
        if (j - i >= 6 && j < pk.length) { V.pos = j / PPS; audio.currentTime = V.pos; }
      }
      const ready = () => audio.readyState >= 1 ? Promise.resolve() : new Promise(res => { audio.addEventListener('loadedmetadata', res, { once: true }); setTimeout(res, 1500); });
      function useSrc(key, url) { if (audio.dataset.id !== key) { audio.src = url; audio.dataset.id = key; } audio.defaultPlaybackRate = D.speed; audio.playbackRate = D.speed; }
      async function play() {
        if (V.rec) return;
        if (V.edit) { const E = V.edit; useSrc('edit:' + E.v, E.url); if (V.pos < E.a || V.pos >= E.b - .05) V.pos = E.a; }
        else {
          const r = V.cur(); if (!r) return;
          const c = await load(r); if (V.cur() !== r || V.edit) return;
          useSrc(r.id, c.url); if (V.pos >= r.sec - .05) V.pos = 0;
        }
        await ready();
        try { audio.currentTime = V.pos; } catch (e) {}
        V.playing = true;
        try { await audio.play(); } catch (e) { V.playing = false; }
        paintPos(); loop(); api.refreshMenus();
      }
      function pause() { audio.pause(); V.playing = false; paintPos(); api.refreshMenus(); }
      V.toggle = () => V.playing ? pause() : play();
      V.skip = d => { V.pos = clamp(V.pos + d, 0, recLen()); try { audio.currentTime = V.pos; } catch (e) {} paintPos(); };
      audio.addEventListener('ended', () => { V.playing = false; V.pos = V.edit ? V.edit.b : recLen(); paintPos(); api.refreshMenus(); });
      V.setSpeed = v => { D.speed = v; save(); audio.defaultPlaybackRate = v; audio.playbackRate = v; paintPos(); api.refreshMenus(); };
      V.setSkip = b => { D.skip = b; save(); api.refreshMenus(); };
      V.select = async function (id) {
        if (V.rec || V.edit) return;
        if (V.sel === id && detail.querySelector('.vm-d')) return;     // 已选中：不重建 DOM（保证双击能命中同一行）
        if (V.sel !== id) { if (V.playing) pause(); V.pos = 0; }
        V.sel = id; renderList(); renderDetail();
        const r = byId(id); if (!r) return;
        const c = await load(r); if (V.sel !== id) return;
        const s = c.pcm.length / RATE;
        if (Math.abs(s - r.sec) > .05) { r.sec = s; save(); renderList(); }
        paintPos();
      };

      /* ---------- 拖动（跟手：拖动中只重画，松手才定位/写入） ---------- */
      function bindDrag() {
        const cv = detail.querySelector('.vm-wave'), tr = detail.querySelector('.vm-track'), r = V.cur();
        if (!cv || !tr || !r) return;
        let st = null;
        function begin(el, e, f) {
          if (e.button) return;
          e.preventDefault();
          try { el.setPointerCapture(e.pointerId); } catch (x) {}
          st = { el, f, x: e.clientX, pos: V.pos, was: V.playing };
          if (V.playing) { audio.pause(); V.playing = false; }
          el.classList.add('vm-drag'); f(e);
        }
        cv.addEventListener('pointerdown', e => begin(cv, e, ev => { const k = cv.getBoundingClientRect().width / (cv.clientWidth || 1); V.pos = clamp(st.pos - (ev.clientX - st.x) / k / (PPS * 3), 0, r.sec); paintPos(); }));
        tr.addEventListener('pointerdown', e => begin(tr, e, ev => { const b = tr.getBoundingClientRect(); V.pos = clamp((ev.clientX - b.left) / (b.width || 1), 0, 1) * r.sec; paintPos(); }));
        [cv, tr].forEach(el => {
          el.addEventListener('pointermove', e => { if (st && st.el === el) st.f(e); });
          const end = () => {
            if (!st || st.el !== el) return;
            const was = st.was; st = null; el.classList.remove('vm-drag');
            try { audio.currentTime = V.pos; } catch (x) {}
            if (was) play(); else api.refreshMenus();
          };
          el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
        });
      }
      function bindEditDrag() {
        const cv = detail.querySelector('.vm-wave'); if (!cv) return;
        let st = null;
        const total = () => V.edit.pcm.length / RATE;
        const tAt = e => { const b = cv.getBoundingClientRect(); return clamp((e.clientX - b.left) / (b.width || 1), 0, 1) * total(); };
        function move(e) {
          if (!st || !V.edit) return;
          const E = V.edit, t = tAt(e), minLen = Math.min(.2, total());
          if (st === 'a') { E.a = clamp(t, 0, E.b - minLen); V.pos = E.a; }
          else if (st === 'b') { E.b = clamp(t, E.a + minLen, total()); V.pos = clamp(V.pos, E.a, E.b); }
          else V.pos = t;
          paintPos();
        }
        cv.addEventListener('pointerdown', e => {
          if (e.button || !V.edit) return;
          e.preventDefault();
          const E = V.edit, b = cv.getBoundingClientRect(), x = e.clientX - b.left, xa = E.a / total() * b.width, xb = E.b / total() * b.width, tol = 16 * b.width / (cv.clientWidth || 1);
          st = Math.abs(x - xa) <= tol && Math.abs(x - xa) <= Math.abs(x - xb) ? 'a' : Math.abs(x - xb) <= tol ? 'b' : 'p';
          try { cv.setPointerCapture(e.pointerId); } catch (x2) {}
          if (V.playing) pause();
          cv.classList.add('vm-drag'); move(e);
        });
        cv.addEventListener('pointermove', move);
        const end = () => { if (!st) return; st = null; cv.classList.remove('vm-drag'); try { audio.currentTime = V.pos; } catch (e) {} };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      }

      /* ---------- 编辑（裁剪） ---------- */
      function editUrl() {
        const E = V.edit; if (E.url) URL.revokeObjectURL(E.url);
        E.v = (E.v || 0) + 1; E.peaks = peaksOf(E.pcm);
        E.url = URL.createObjectURL(new Blob([wavBytes(E.pcm)], { type: 'audio/wav' }));
      }
      V.startEdit = async function (r) {
        if (!r || V.rec || V.edit || r.del) return;
        if (V.playing) pause();
        const c = await load(r);
        V.edit = { id: r.id, pcm: c.pcm.slice(), a: 0, b: c.pcm.length / RATE, dirty: false };
        editUrl(); V.pos = 0; renderList(); renderDetail(); api.refreshMenus();
      };
      V.trim = function (keep) {
        const E = V.edit; if (!E) return;
        if (V.playing) pause();
        const ia = Math.floor(E.a * RATE), ib = Math.min(E.pcm.length, Math.floor(E.b * RATE));
        if (keep) E.pcm = E.pcm.slice(ia, ib);
        else {
          if (ia <= 0 && ib >= E.pcm.length) { api.alert({ title: '不能删除整段录音', message: '请拖动黄色把手只选择要删除的部分。' }); return; }
          const out = new Float32Array(E.pcm.length - (ib - ia)); out.set(E.pcm.subarray(0, ia)); out.set(E.pcm.subarray(ib), ia); E.pcm = out;
        }
        E.dirty = true; E.a = 0; E.b = E.pcm.length / RATE; V.pos = 0; editUrl(); renderDetail();
      };
      V.endEdit = async function (keep) {
        const E = V.edit; if (!E) return;
        if (V.playing) pause();
        audio.dataset.id = '';
        if (keep && E.dirty) {
          const r = byId(E.id);
          if (r) {
            try { await OSSim.kv.set(KV(r.id), toDataUrl(wavBytes(E.pcm))); } catch (e) { api.alert({ title: '无法存储录音', message: '储存空间不足。' }); return; }
            r.src = 'kv'; r.sec = E.pcm.length / RATE; setCache(r.id, E.pcm); save();
          }
        }
        URL.revokeObjectURL(E.url); V.edit = null; V.pos = 0; renderList(); renderDetail(); api.refreshMenus();
      };

      /* ---------- 录音 ---------- */
      function synthBlock(R, b) { if (!R.blocks[b]) R.blocks[b] = synthVoice(10, R.seed + b * 31, [[110, 175]]); return R.blocks[b]; }
      function livePeak(R, i) {
        if (R.mode === 'mic') {
          R.an.getFloatTimeDomainData(R.buf);
          let mx = 0; for (let k = 0; k < R.buf.length; k++) { const a = Math.abs(R.buf[k]); if (a > mx) mx = a; }
          return Math.round(Math.min(1, Math.sqrt(mx * 2.2)) * 100);
        }
        const s0 = Math.floor(i / PPS * RATE), step = Math.floor(RATE / PPS);
        let mx = 0;
        for (let j = s0; j < s0 + step; j++) { const blk = synthBlock(R, Math.floor(j / (10 * RATE))), a = Math.abs(blk[j % (10 * RATE)] || 0); if (a > mx) mx = a; }
        return Math.round(Math.min(1, Math.sqrt(mx / .55)) * 100);
      }
      V.startRec = async function () {
        if (V.rec || V.edit) return;
        if (V.playing) pause();
        if (V.view !== 'all') { V.view = 'all'; V.q = ''; search.value = ''; }
        D.n = (D.n || 0) + 1; save();
        const R = V.rec = { name: D.n === 1 ? '新录音' : '新录音 ' + D.n, start: Date.now(), elapsed: 0, paused: false, peaks: [], mode: 'synth', chunks: [], ready: false };
        V.sel = null; renderList(); renderDetail(); loop(); api.refreshMenus();
        let stream = null;
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
          try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } }); } catch (e) { stream = null; }
        }
        if (V.rec !== R) { if (stream) stream.getTracks().forEach(t => t.stop()); return; }
        if (stream) {
          try {
            const mr = new MediaRecorder(stream);
            mr.ondataavailable = e => { if (e.data && e.data.size) R.chunks.push(e.data); };
            mr.start(250);
            const a = ac(), an = a.createAnalyser(); an.fftSize = 1024; a.createMediaStreamSource(stream).connect(an);
            Object.assign(R, { mode: 'mic', stream, mr, an, buf: new Float32Array(an.fftSize), dev: (stream.getAudioTracks()[0] || {}).label || '' });
          } catch (e) { stream.getTracks().forEach(t => t.stop()); }
        }
        if (R.mode === 'synth') { R.seed = Date.now() % 100000; R.blocks = []; }
        R.ready = true; R.last = performance.now();
        renderDetail(); loop();
      };
      api.interval(() => {
        const R = V.rec; if (!R || !R.ready || R.stopping) return;
        const now = performance.now(), dt = (now - R.last) / 1000; R.last = now;
        if (R.paused) return;
        R.elapsed += dt;
        while (R.peaks.length < Math.floor(R.elapsed * PPS)) R.peaks.push(livePeak(R, R.peaks.length));
      }, 50);
      V.pauseRec = function () {
        const R = V.rec; if (!R || !R.ready) return;
        R.paused = !R.paused; R.last = performance.now();
        if (R.mr) { try { if (R.paused) R.mr.pause(); else R.mr.resume(); } catch (e) {} }
        renderDetail(); loop();
      };
      V.stopRec = async function () {
        const R = V.rec; if (!R || R.stopping) return;
        R.stopping = true;
        let pcm = null;
        if (R.mode === 'mic') {
          await new Promise(res => { R.mr.onstop = res; try { R.mr.stop(); } catch (e) { res(); } });
          R.stream.getTracks().forEach(t => t.stop());
          try {
            const ab = await new Blob(R.chunks, { type: R.mr.mimeType || 'audio/webm' }).arrayBuffer();
            const dc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
            pcm = resample(await dc.decodeAudioData(ab));
          } catch (e) { pcm = null; }
          if (!pcm || !pcm.length) pcm = new Float32Array(Math.max(1, Math.round(R.elapsed * RATE)));
        } else if (R.ready) {
          const n = Math.max(1, Math.round(R.elapsed * RATE)), B = 10 * RATE;
          pcm = new Float32Array(n);
          for (let b = 0; b * B < n; b++) pcm.set(synthBlock(R, b).subarray(0, Math.min(B, n - b * B)), b * B);
        } else pcm = new Float32Array(RATE >> 2);
        const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        try { await OSSim.kv.set(KV(id), toDataUrl(wavBytes(pcm))); } catch (e) {}
        D.recs.push({ id, name: R.name, ts: R.start, sec: pcm.length / RATE, src: 'kv' }); save(); setCache(id, pcm);
        V.rec = null; V.sel = id; V.pos = 0;
        renderList(); renderDetail(); api.refreshMenus();
      };
      api.cleanup(() => { if (V.rec) V.stopRec(); if (V.edit && V.edit.url) URL.revokeObjectURL(V.edit.url); });

      /* ---------- 重命名 / 收藏 / 删除 / 复制 / 共享 ---------- */
      V.rename = (r, name) => { name = String(name || '').trim(); if (r && name && name !== r.name) { r.name = name; save(); } renderList(); };
      V.renameDetail = () => { const t = detail.querySelector('input.vm-title'); if (t) { t.focus(); t.select(); } };
      function inlineRename(row) {
        const r = row && byId(row.dataset.id); if (!r || r.del) return;
        const b = row.querySelector('.vm-name'), inp = document.createElement('input');
        inp.className = 'mx-field vm-rin'; inp.value = r.name; b.replaceWith(inp); inp.focus(); inp.select();
        let done = false;
        const fin = ok => { if (done) return; done = true; if (ok) V.rename(r, inp.value); else renderList(); if (r.id === V.sel) renderDetail(); };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); });
        inp.addEventListener('blur', () => fin(true));
        inp.addEventListener('click', e => e.stopPropagation());
      }
      V.toggleFav = r => { if (!r) return; r.fav = !r.fav; save(); renderList(); if (r.id === V.sel) renderDetail(); };
      V.del = r => {
        if (!r || r.del) return;
        const l = list(), i = l.indexOf(r);
        if (V.sel === r.id) { if (V.playing) pause(); const nx = l[i + 1] || l[i - 1]; V.sel = nx && nx !== r ? nx.id : null; V.pos = 0; }
        r.del = Date.now(); save();
        if (V.sel) V.select(V.sel); else { renderList(); renderDetail(); }
      };
      V.restore = r => { if (!r) return; delete r.del; save(); if (V.view === 'del') { V.sel = null; if (V.playing) pause(); } renderList(); renderDetail(); };
      function dropRec(r) {
        D.recs = D.recs.filter(x => x !== r);
        if (V.sel === r.id) { if (V.playing) pause(); V.sel = null; }
        if (r.src === 'kv') OSSim.kv.del(KV(r.id)).catch(() => {});
        const c = cache.get(r.id); if (c) { URL.revokeObjectURL(c.url); cache.delete(r.id); }
        save();
      }
      const confirmPurge = (title) => api.alert({ title, message: '此操作无法撤销。', buttons: [{ label: '永久删除', primary: true, danger: true }, { label: '取消', cancel: true }] });
      V.purge = async r => { if (!r) return; if ((await confirmPurge('要永久删除“' + r.name + '”吗？')).index !== 0) return; dropRec(r); renderList(); renderDetail(); };
      V.restoreAll = () => { D.recs.forEach(r => { delete r.del; }); save(); V.sel = null; renderList(); renderDetail(); };
      V.purgeAll = async () => {
        const l = D.recs.filter(r => r.del); if (!l.length) return;
        if ((await confirmPurge('要永久删除全部 ' + l.length + ' 个录音吗？')).index !== 0) return;
        l.forEach(dropRec); renderList(); renderDetail();
      };
      V.duplicate = async r => {
        if (!r) return;
        const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        if (r.src === 'kv') { try { const u = await OSSim.kv.get(KV(r.id)); if (u) await OSSim.kv.set(KV(id), u); } catch (e) {} }
        D.recs.push({ id, name: r.name + ' 副本', ts: Date.now(), sec: r.sec, src: r.src, fav: false }); save();
        V.select(id);
      };
      V.share = async (r, dir) => {
        if (!r) return;
        const c = await load(r), fs = S.fs, name = fs.uniqueName(dir, r.name.replace(/\//g, ':'), '.wav');
        fs.write(dir + '/' + name, toDataUrl(wavBytes(c.pcm)), { mime: 'audio/wav', parents: true });
        api.notify({ title: '已导出录音', body: '“' + name + '”已存储到“' + (/Downloads$/.test(dir) ? '下载' : '桌面') + '”。' });
      };
      const shareItems = r => [{ label: '存储到“下载”文件夹', action: () => V.share(r, '/Users/user/Downloads') }, { label: '存储到“桌面”', action: () => V.share(r, '/Users/user/Desktop') }];
      V.go = k => {
        if (V.rec) return;
        if (V.edit) V.endEdit(false);
        if (V.playing) pause();
        V.view = k; V.q = ''; search.value = ''; V.sel = null;
        const l = list();
        if (l[0]) V.select(l[0].id); else { renderList(); renderDetail(); }
      };
      function rowMenu(r) {
        if (r.del) return [{ label: '恢复', action: () => V.restore(r) }, { label: '永久删除…', action: () => V.purge(r) }];
        return [{ label: V.playing && V.sel === r.id ? '暂停' : '播放', action: () => V.toggle() }, '-',
          { label: '重命名', action: () => inlineRename(rows.querySelector('[data-id="' + r.id + '"]')) },
          { label: '编辑录音', action: () => V.startEdit(r) }, { label: '复制', action: () => V.duplicate(r) },
          { label: r.fav ? '从个人收藏中移除' : '添加到个人收藏', action: () => V.toggleFav(r) }, '-',
          { label: '共享', sub: shareItems(r) }, '-', { label: '删除', action: () => V.del(r) }];
      }

      /* ---------- 事件 ---------- */
      sb.addEventListener('click', e => { const it = e.target.closest('[data-v]'); if (it && !V.rec) V.go(it.dataset.v); });
      /* 单击选中；在名称上双击（第二次单击 detail=2）= 原地重命名 */
      rows.addEventListener('click', e => {
        const row = e.target.closest('.vm-row[data-id]'); if (!row || e.target.closest('input')) return;
        V.select(row.dataset.id);
        if (e.detail === 2 && e.target.closest('.vm-name') && !V.rec && !V.edit) inlineRename(rows.querySelector('.vm-row[data-id="' + row.dataset.id + '"]'));
      });
      rows.addEventListener('contextmenu', e => {
        const row = e.target.closest('.vm-row[data-id]'); if (!row || V.rec || V.edit) return;
        e.preventDefault(); const r = byId(row.dataset.id);
        V.select(r.id); api.menu(rowMenu(r), S.evPos(e));
      });
      foot.addEventListener('click', e => {
        if (e.target.closest('.vm-recbtn')) { if (V.rec) V.stopRec(); else V.startRec(); return; }
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'restoreAll') V.restoreAll(); else if (a.dataset.a === 'purgeAll') V.purgeAll();
      });
      detail.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        const k = a.dataset.a, r = V.cur();
        if (k === 'play') V.toggle(); else if (k === 'b15') V.skip(-15); else if (k === 'f15') V.skip(15);
        else if (k === 'spd') api.menu([{ header: '播放速度' }].concat(SPEEDS.map(v => ({ label: spd(v), checked: D.speed === v, action: () => V.setSpeed(v) }))), { anchor: a, side: 'bottom', align: 'start' });
        else if (k === 'fav') V.toggleFav(r); else if (k === 'restore') V.restore(r); else if (k === 'purge') V.purge(r);
        else if (k === 'rpause') V.pauseRec(); else if (k === 'rdone') V.stopRec();
        else if (k === 'trim') V.trim(true); else if (k === 'cut') V.trim(false);
        else if (k === 'ecancel') V.endEdit(false); else if (k === 'esave') V.endEdit(true);
      });
      tb.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const k = b.dataset.a, r = V.cur();
        if (k === 'sb') V.toggleSb();
        else if (k === 'edit') V.startEdit(r);
        else if (k === 'del') { if (r) { if (r.del) V.purge(r); else V.del(r); } }
        else if (k === 'share') { if (r) api.menu(shareItems(r), { anchor: b, side: 'bottom', align: 'end' }); }
        else if (k === 'opts') api.menu([{ header: '播放速度' }].concat(SPEEDS.map(v => ({ label: spd(v), checked: D.speed === v, action: () => V.setSpeed(v) })), ['-', { label: '跳过静音', checked: D.skip, action: () => V.setSkip(!D.skip) }]), { anchor: b, side: 'bottom', align: 'end' });
      });
      search.addEventListener('input', () => { V.q = search.value.trim(); renderList(); });
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; V.q = ''; renderList(); } });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || NS.ui.menuOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || api.el.querySelector('.mx-alert-wrap')) return;
        const l = list(), i = l.findIndex(r => r.id === V.sel);
        if (e.key === ' ') { e.preventDefault(); if (V.rec) V.pauseRec(); else V.toggle(); }
        else if ((e.key === 'Backspace' || e.key === 'Delete') && V.cur() && !V.rec && !V.edit) { e.preventDefault(); const r = V.cur(); if (r.del) V.purge(r); else V.del(r); }
        else if (e.key === 'ArrowDown' && l.length && !V.rec && !V.edit) { e.preventDefault(); V.select(l[Math.min(l.length - 1, i + 1)].id); }
        else if (e.key === 'ArrowUp' && l.length && !V.rec && !V.edit) { e.preventDefault(); V.select(l[Math.max(0, i - 1)].id); }
        else if (e.key === 'Escape' && V.edit) V.endEdit(false);
      });
      api.on('resize', () => paintPos());
      api.sub('theme', () => paintPos());
      applySb(); renderList();
      const first = list()[0];
      if (first) V.select(first.id); else renderDetail();
    }
  });
})();
