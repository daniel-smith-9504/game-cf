/* OSSim · Ubuntu —— 视频（Totem 风格）
   视频库 = ~/视频 下的视频文件；每个文件按内容生成一段可播放的程序化影片（Canvas 画面 + WebAudio 配乐）：
   播放/暂停、拖动进度、快进快退、音量、全屏、自动隐藏控制条 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  /* ---------- 程序化画面 ---------- */
  function drawScene(c, W, H, seed, t, title, noCard) {
    const r = OSSim.u.rng(seed), kind = /日落|海|sea|sun/i.test(title || '') ? 0 : /星|夜空|star/i.test(title || '') ? 1 : /城市|夜景|city/i.test(title || '') ? 2 : /极光|aurora/i.test(title || '') ? 3 : seed % 4;
    const g = c.createLinearGradient(0, 0, 0, H);
    if (kind === 0) { g.addColorStop(0, '#1d2b64'); g.addColorStop(.55, '#f8a170'); g.addColorStop(1, '#f9d77e'); }
    else if (kind === 1) { g.addColorStop(0, '#02030f'); g.addColorStop(1, '#1b2350'); }
    else if (kind === 2) { g.addColorStop(0, '#0f0c29'); g.addColorStop(1, '#302b63'); }
    else { g.addColorStop(0, '#000814'); g.addColorStop(1, '#0a2a2a'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (kind === 0) {           // 海浪日落
      c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(W * .5, H * (.52 + .04 * Math.sin(t / 30)), H * .09, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 6; k++) {
        c.beginPath(); c.moveTo(0, H);
        const y0 = H * (.58 + k * .07), amp = 6 + k * 3, sp = .6 + k * .25;
        for (let x = 0; x <= W; x += 8) c.lineTo(x, y0 + Math.sin(x / (60 + k * 20) + t * sp + k) * amp);
        c.lineTo(W, H); c.closePath();
        c.fillStyle = 'hsla(' + (215 - k * 6) + ',55%,' + (38 - k * 4) + '%,.85)'; c.fill();
      }
    } else if (kind === 1) {    // 星空延时
      c.save(); c.translate(W * .5, H * 1.1); c.rotate(t * .02);
      for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, d = r() * Math.max(W, H) * 1.2; c.fillStyle = 'rgba(255,255,255,' + (.3 + r() * .7) + ')'; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.6, 1.6); }
      c.restore();
      c.fillStyle = '#05060e'; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, H * .82 - Math.abs(Math.sin(x / 90 + seed)) * H * .12);
      c.lineTo(W, H); c.fill();
    } else if (kind === 2) {    // 城市夜景
      let x = 0; const rr = OSSim.u.rng(seed + 7);
      while (x < W) {
        const bw = 30 + rr() * 60, bh = H * (.25 + rr() * .45);
        c.fillStyle = '#14122b'; c.fillRect(x, H - bh, bw - 4, bh);
        for (let wy = H - bh + 8; wy < H - 10; wy += 14) for (let wx = x + 5; wx < x + bw - 10; wx += 10) {
          const on = Math.sin(wx * 13.1 + wy * 7.7 + Math.floor(t / 2)) > .2;
          if (on) { c.fillStyle = 'rgba(255,214,120,.8)'; c.fillRect(wx, wy, 5, 7); }
        }
        x += bw;
      }
      for (let i = 0; i < 8; i++) { const cx = ((t * (60 + i * 15) + i * 200) % (W + 100)) - 50; c.fillStyle = i % 2 ? 'rgba(255,80,80,.9)' : 'rgba(255,250,220,.95)'; c.fillRect(i % 2 ? W - cx : cx, H - 12 - (i % 3) * 3, 10, 3); }
    } else {                    // 极光
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        for (let x = 0; x <= W; x += 10) { const y = H * (.3 + k * .06) + Math.sin(x / 120 + t * (.3 + k * .1) + k) * 40; x ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.strokeStyle = 'hsla(' + (140 + k * 25) + ',80%,60%,.35)'; c.lineWidth = 30 - k * 5; c.shadowColor = 'hsla(150,90%,60%,.8)'; c.shadowBlur = 30; c.stroke();
      }
      c.shadowBlur = 0;
      c.fillStyle = '#021013'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 30) c.lineTo(x, H * .86 - (x * 7 % 37)); c.lineTo(W, H); c.fill();
    }
    if (t < 4 && title && !noCard) {       // 片头字幕
      c.fillStyle = 'rgba(255,255,255,' + Math.min(1, (4 - t) / 1.5) + ')';
      c.font = '700 ' + Math.round(H / 14) + 'px "OSSim Ubuntu Sans", sans-serif'; c.textAlign = 'center';
      c.fillText(title, W / 2, H * .42);
    }
  }

  NS.defineApp({
    id: 'videos', name: '视频', icon: 'videos', desc: '播放影片', keywords: ['video', 'movie', 'player', 'totem', 'mp4', '视频', '影片', 'shipin'],
    w: 900, h: 600, minW: 480, minH: 320, single: true, winCls: 'ub-vd-win',
    render(body, api, opts) {
      const S = api.S, fs = api.fs;
      opts = opts || {};
      let vids = [], cur = null, player = null, raf = 0, hideT = 0, vol = (S.set.vdVol != null ? S.set.vdVol : .8), filter = '';
      body.innerHTML = '<div class="ub-vd-lib ub-page"></div><div class="ub-vd-player"><canvas></canvas><div class="ub-vd-osd"><button class="ub-vd-b" data-a="play">' + ui.ic('media-playback-start') + '</button><span class="tm a">0:00</span>' + ui.sliderHtml(0, 'ub-vd-seek') + '<span class="tm b">0:00</span><button class="ub-vd-b" data-a="vol">' + ui.ic('audio-volume-high') + '</button><button class="ub-vd-b" data-a="full">' + ui.ic('view-fullscreen') + '</button></div></div>';
      const lib = q('.ub-vd-lib', body), pl = q('.ub-vd-player', body), cv = q('canvas', pl);
      /* 拖进度条：画面和时间跟着手指预览（每帧最多画一次），松手才真正跳转声音（避免每次移动都重启音频） */
      let scrubT = null, scrubRaf = 0;
      const seek = ui.slider(q('.ub-vd-seek', pl), {
        value: 0,
        onInput: v => {
          if (!player) return;
          scrubT = v * player.duration;
          if (!scrubRaf) scrubRaf = requestAnimationFrame(() => { scrubRaf = 0; if (!cur || !player || scrubT == null) return; drawScene(cv.getContext('2d'), cv.width, cv.height, cur.seed, scrubT, cur.name); q('.tm.a', pl).textContent = NS.audio.fmt(scrubT); });
        },
        onChange: v => { cancelAnimationFrame(scrubRaf); scrubRaf = 0; scrubT = null; if (player) { player.seek(v * player.duration); frame(); } }
      });

      function scan() {
        const out = [];
        try { fs.walk(NS.HOME + '/视频', st => { if (st.hidden) return false; if (!st.isDir && /^video\//.test(st.mime)) out.push(st); }); } catch (e) {}
        vids = out.map(vidFor);
      }
      function vidFor(st) { const seed = NS.audio.hash(st.path); return { path: st.path, name: st.name.replace(/\.[^.]+$/, ''), seed, duration: NS.audio.song(seed, { kind: 'ambient' }).duration }; }
      function thumb(v) {
        const c = document.createElement('canvas'); c.width = 320; c.height = 180;
        drawScene(c.getContext('2d'), 320, 180, v.seed, v.duration * .3, v.name, true);
        return c.toDataURL('image/jpeg', .8);
      }
      function header() {
        if (cur) {
          api.setTitle(cur.name);
          api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="back" title="返回">' + ui.ic('go-previous') + '</button>';
          api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="pmenu" title="菜单">' + ui.ic('open-menu') + '</button>';
        } else {
          api.setTitle('视频');
          api.hb.start.innerHTML = '';
          api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="search" title="搜索">' + ui.ic('edit-find') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
        }
        api.win.el.classList.toggle('ub-vd-playing', !!cur);
      }
      function paintLib() {
        header();
        const l = vids.filter(v => !filter || v.name.toLowerCase().indexOf(filter.toLowerCase()) >= 0);
        lib.innerHTML = (body.classList.contains('searching') ? '<div class="ub-vd-search"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索视频" value="' + esc(filter) + '"></div></div>' : '') +
          (l.length ? '<div class="ub-vd-grid">' + l.map(v => '<button class="ub-vd-card" data-p="' + esc(v.path) + '"><span class="th" style="background-image:url(' + thumb(v) + ')"><span class="du">' + NS.audio.fmt(v.duration) + '</span><span class="pb">' + ui.ic('media-playback-start') + '</span></span><span class="nm">' + esc(v.name) + '</span></button>').join('') + '</div>'
            : '<div class="ub-status-page">' + ui.ic('video-x-generic', 'ub-sp-sym') + '<div class="ub-sp-title">' + (filter ? '没有结果' : '没有视频') + '</div><div class="ub-sp-desc dim">' + (filter ? '' : '把视频文件放到“视频”文件夹中，它们会显示在这里。') + '</div>' + (filter ? '' : '<button class="ub-btn pill" data-a="open" style="margin-top:14px">打开文件…</button>') + '</div>');
        const si = q('.ub-vd-search input', lib);
        if (si) { si.addEventListener('input', () => { filter = si.value; const pos = si.selectionStart; paintLib(); const n = q('.ub-vd-search input', lib); n.focus(); n.setSelectionRange(pos, pos); }); }
      }
      function size() {
        const r = pl.getBoundingClientRect(), sc = OSSim.screen.scale, d = Math.min(2, window.devicePixelRatio || 1);
        const W = Math.max(16, r.width / sc), H = Math.max(16, r.height / sc);
        const vw = Math.min(W, H * 16 / 9), vh = vw * 9 / 16;
        cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
        if (cv.width !== Math.round(vw * d)) { cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); }
      }
      function frame() {
        if (!cur || !player) return;
        const c = cv.getContext('2d');
        drawScene(c, cv.width, cv.height, cur.seed, player.time, cur.name);
        q('.tm.a', pl).textContent = NS.audio.fmt(player.time);
        q('.tm.b', pl).textContent = NS.audio.fmt(player.duration);
        if (!q('.ub-vd-seek.dragging', pl)) seek.set(player.time / player.duration);
        q('[data-a="play"]', pl).innerHTML = ui.ic(player.playing ? 'media-playback-pause' : 'media-playback-start');
      }
      function loop() { frame(); if (player && player.playing) raf = requestAnimationFrame(loop); }
      function play(v) {
        stop();
        cur = v;
        player = NS.audio.song(v.seed, { kind: 'ambient', volume: vol });
        player.onend = () => { frame(); showOsd(); };
        body.classList.add('playing');
        header();
        requestAnimationFrame(() => { size(); player.play(0); loop(); showOsd(); });
        api.addRecent(v.path);
      }
      function toggle() { if (!player) return; if (player.playing) { player.pause(); cancelAnimationFrame(raf); frame(); } else { player.play(); loop(); } showOsd(); }
      function stop() { cancelAnimationFrame(raf); if (player) player.destroy(); player = null; }
      function back() { stop(); cur = null; exitFull(); body.classList.remove('playing'); paintLib(); }
      function showOsd() { pl.classList.add('osd'); clearTimeout(hideT); hideT = setTimeout(() => { if (player && player.playing) pl.classList.remove('osd'); }, 2200); }
      function goFull() { api.win.el.classList.add('ub-vd-full'); if (api.win.state !== 'max') { api.win._vdMax = true; api.win.maximize(); } if (pl.requestFullscreen) pl.requestFullscreen().catch(() => {}); setTimeout(size, 300); }
      function exitFull() { if (!api.win.el.classList.contains('ub-vd-full')) return; api.win.el.classList.remove('ub-vd-full'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (api.win._vdMax) { api.win._vdMax = false; api.win.unmaximize(); } setTimeout(size, 300); }
      api.listen(document, 'fullscreenchange', () => { if (!document.fullscreenElement) exitFull(); setTimeout(size, 100); });
      function openDlg() { NS.fileChooser(api, { mode: 'open', title: '打开视频', dir: NS.HOME + '/视频', accept: s => /^video\//.test(s.mime) }).then(p => { if (p) { const st = fs.stat(p); if (st) play(vidFor(st)); } }); }
      lib.addEventListener('click', e => { const c = e.target.closest('.ub-vd-card'); if (c) { const v = vids.find(x => x.path === c.getAttribute('data-p')); v && play(v); return; } if (e.target.closest('[data-a="open"]')) openDlg(); });
      pl.addEventListener('pointermove', showOsd);
      pl.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (b) {
          const a = b.getAttribute('data-a');
          if (a === 'play') toggle();
          else if (a === 'full') api.win.el.classList.contains('ub-vd-full') ? exitFull() : goFull();
          else if (a === 'vol') api.menu([{ html: '<div class="ub-rb-vol">' + ui.ic('audio-volume-low') + ui.sliderHtml(vol) + ui.ic('audio-volume-high') + '</div>', mount: x => ui.slider(q('.ub-scale', x), { value: vol, onInput: v => { vol = v; player && player.setVolume(v); }, onChange: () => S.setOpt('vdVol', vol) }) }], { anchor: b, side: 'top', align: 'center', gap: 6 });
          return;
        }
        if (e.target === cv) toggle();
      });
      pl.addEventListener('dblclick', e => { if (e.target === cv) api.win.el.classList.contains('ub-vd-full') ? exitFull() : goFull(); });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'back') back();
        else if (a === 'search') { body.classList.toggle('searching'); filter = ''; paintLib(); const si = q('.ub-vd-search input', lib); si && si.focus(); }
        else if (a === 'menu') api.menu([{ label: '打开…', accel: 'Ctrl+O', action: openDlg }, { label: '在文件中打开“视频”文件夹', action: () => api.openFolder(NS.HOME + '/视频') }, { sep: true }, { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: '空格  播放 / 暂停\n← / →  后退 / 前进 10 秒\nF / 双击  全屏\nEsc  退出全屏 / 返回' }) }, { label: '关于 视频', action: () => api.alert({ title: '视频', body: '46.0（BiliBiliOS 复刻）\n影片画面与配乐根据文件内容实时生成。\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
        else if (a === 'pmenu') api.menu([{ label: '在文件中显示', action: () => api.launch('files', { path: fs.dirname(cur.path), select: cur.path }) }, { label: '属性', action: () => api.alert({ title: cur.name, body: '时长：' + NS.audio.fmt(cur.duration) + '\n分辨率：1920 × 1080\n帧率：60 fps\n位置：' + cur.path.replace(NS.HOME, '~') }) }, { sep: true }, { label: '全屏', accel: 'F', action: goFull }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.tabIndex = 0;
      body.addEventListener('keydown', e => {
        if (e.target.closest('input') || !cur) { if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); openDlg(); } return; }
        if (e.key === ' ') { e.preventDefault(); toggle(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { player.seek(player.time + (e.key === 'ArrowRight' ? 10 : -10)); frame(); showOsd(); }
        else if (e.key === 'f' || e.key === 'F11') api.win.el.classList.contains('ub-vd-full') ? exitFull() : goFull();
        else if (e.key === 'Escape') { if (api.win.el.classList.contains('ub-vd-full')) exitFull(); else back(); }
      });
      api.win.on('resize', () => { if (cur) { size(); frame(); } });
      api.onFs(OSSim.u.debounce(() => { if (!cur) { scan(); paintLib(); } }, 150));
      api.cleanup(stop);
      api.win.reopen = o => { if (o && o.path) { const st = fs.stat(o.path); if (st) play(vidFor(st)); } };
      scan(); paintLib();
      if (opts.path) { const st = fs.stat(opts.path); if (st) play(vidFor(st)); }
      setTimeout(() => body.focus({ preventScroll: true }), 60);
    }
  });
})();
