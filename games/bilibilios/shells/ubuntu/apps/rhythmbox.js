/* OSSim · Ubuntu —— Rhythmbox（音乐播放器）
   曲库 = ~/音乐 下的音频文件；用 WebAudio 程序化合成真实可听的乐曲：播放/暂停/上一首/下一首/跳转/音量/随机/循环、我的最爱、导入 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const ARTISTS = ['BiliBiliOS 乐团', '林间合奏团', '夜行乐队', '海风四重奏', '晨星电子'], ALBUMS = ['城市与海', '晨光', '旅途', '夜色温柔'], GENRES = ['轻音乐', '民谣', '电子', '爵士', '流行'];

  function cover(seed, size) {
    const r = OSSim.u.rng(seed), h1 = Math.floor(r() * 360), h2 = (h1 + 60 + Math.floor(r() * 120)) % 360;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '"><defs><linearGradient id="cv' + seed + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h1 + ',65%,55%)"/><stop offset="1" stop-color="hsl(' + h2 + ',60%,35%)"/></linearGradient></defs><rect width="100" height="100" fill="url(#cv' + seed + ')"/>';
    for (let i = 0; i < 5; i++) s += '<circle cx="' + (r() * 100).toFixed(0) + '" cy="' + (r() * 100).toFixed(0) + '" r="' + (8 + r() * 26).toFixed(0) + '" fill="#fff" opacity="' + (.08 + r() * .15).toFixed(2) + '"/>';
    return s + '<path d="M44 30v30a8 8 0 1 0 4 7V42l14-4v16a8 8 0 1 0 4 7V26z" fill="#fff" opacity=".85"/></svg>';
  }

  NS.defineApp({
    id: 'rhythmbox', name: 'Rhythmbox', icon: 'rhythmbox', desc: '播放并整理所有音乐', keywords: ['music', 'audio', 'player', 'mp3', '音乐', '播放器', 'yinyue'],
    w: 960, h: 600, minW: 620, minH: 380, single: true, winCls: 'ub-rb-win',
    render(body, api, opts) {
      const S = api.S, fs = api.fs;
      opts = opts || {};
      const pref = Object.assign({ vol: .8, shuffle: false, repeat: false, fav: [] }, S.set.rbPrefs || {});
      const savePref = () => S.setOpt('rbPrefs', pref);
      let tracks = [], view = 'lib', sel = null, cur = null, player = null, filter = '', order = null, plays = S.ctx.store.get('rbPlays', {});
      api.hb.start.innerHTML = '<div class="ub-linked"><button class="ub-btn flat ub-hb-btn" data-a="prev" title="上一首">' + ui.ic('media-skip-backward') + '</button><button class="ub-btn flat ub-hb-btn ub-rb-play" data-a="play" title="播放">' + ui.ic('media-playback-start') + '</button><button class="ub-btn flat ub-hb-btn" data-a="next" title="下一首">' + ui.ic('media-skip-forward') + '</button></div>';
      api.hb.center.innerHTML = '<div class="ub-rb-now"><div class="ub-rb-np"><b class="t">未在播放</b><span class="ar"></span></div><div class="ub-rb-seek"><span class="a">0:00</span>' + ui.sliderHtml(0, 'ub-rb-pos') + '<span class="b">0:00</span></div></div>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="repeat" title="循环">' + ui.ic('media-playlist-repeat') + '</button><button class="ub-btn flat ub-hb-btn" data-a="shuffle" title="随机播放">' + ui.ic('media-playlist-shuffle') + '</button><button class="ub-btn flat ub-hb-btn" data-a="vol" title="音量">' + ui.ic('audio-volume-high') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-split"><div class="ub-sidebar ub-rb-side"><div class="ub-side-title">库</div><div class="ub-side-list" data-l="lib"></div><div class="ub-side-title">播放列表</div><div class="ub-side-list" data-l="pl"></div><div class="flex"></div><div class="ub-rb-art"></div></div>' +
        '<div class="ub-rb-main"><div class="ub-rb-bar"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索全部字段"></div></div><div class="ub-rb-list"></div><div class="ub-rb-status"></div></div></div>';
      api.setSidebar(0);
      const listEl = q('.ub-rb-list', body), status = q('.ub-rb-status', body), artEl = q('.ub-rb-art', body);
      /* 拖进度条：时间标签跟着走，松手才跳转 */
      const posSl = ui.slider(q('.ub-rb-pos', api.hb.center), { value: 0, onInput: v => { if (player) q('.ub-rb-seek .a', api.hb.center).textContent = NS.audio.fmt(v * player.duration); }, onChange: v => { if (player) { player.seek(v * player.duration); tickUi(); } } });

      function scan() {
        const out = [];
        try { fs.walk(NS.HOME + '/音乐', st => { if (st.hidden) return false; if (!st.isDir && /^audio\//.test(st.mime)) out.push(st); }); } catch (e) {}
        tracks = out.map((st, i) => {
          const seed = NS.audio.hash(st.path);
          const r = OSSim.u.rng(seed);
          const t = { path: st.path, seed, title: st.name.replace(/\.[^.]+$/, ''), artist: ARTISTS[Math.floor(r() * ARTISTS.length)], album: ALBUMS[Math.floor(r() * ALBUMS.length)], genre: GENRES[Math.floor(r() * GENRES.length)], size: st.size, no: i + 1 };
          t.duration = NS.audio.song(seed).duration;
          return t;
        });
      }
      function trackFor(p) {
        let t = tracks.find(x => x.path === p);
        if (t) return t;
        const st = fs.stat(p); if (!st) return null;
        const seed = NS.audio.hash(p), r = OSSim.u.rng(seed);
        t = { path: p, seed, title: st.name.replace(/\.[^.]+$/, ''), artist: ARTISTS[Math.floor(r() * ARTISTS.length)], album: ALBUMS[Math.floor(r() * ALBUMS.length)], genre: GENRES[Math.floor(r() * GENRES.length)], size: st.size, no: tracks.length + 1 };
        t.duration = NS.audio.song(seed).duration;
        tracks.push(t);
        return t;
      }
      function visible() {
        let l = view === 'fav' ? tracks.filter(t => pref.fav.includes(t.path)) : view === 'recent' ? tracks.filter(t => plays[t.path]).sort((a, b) => plays[b.path].last - plays[a.path].last) : tracks;
        if (filter) l = l.filter(t => (t.title + t.artist + t.album + t.genre).toLowerCase().indexOf(filter.toLowerCase()) >= 0);
        return l;
      }
      function paintSide() {
        q('[data-l="lib"]', body).innerHTML = '<button class="ub-side-item' + (view === 'lib' ? ' on' : '') + '" data-v="lib">' + ui.ic('audio-x-generic') + '<span>音乐</span></button>';
        q('[data-l="pl"]', body).innerHTML = '<button class="ub-side-item' + (view === 'fav' ? ' on' : '') + '" data-v="fav">' + ui.ic('starred') + '<span>我的最爱</span></button><button class="ub-side-item' + (view === 'recent' ? ' on' : '') + '" data-v="recent">' + ui.ic('document-open-recent') + '<span>最近播放</span></button>';
        artEl.innerHTML = cur ? cover(cur.seed, 200) : '<div class="none">' + ui.ic('audio-x-generic') + '</div>';
      }
      function paintList() {
        const l = visible();
        listEl.innerHTML = '<table><thead><tr><th class="ic"></th><th class="no">曲目</th><th>标题</th><th>风格</th><th>艺术家</th><th>专辑</th><th class="r">时长</th><th class="r">播放次数</th></tr></thead><tbody>' +
          l.map(t => '<tr data-p="' + esc(t.path) + '" class="' + (sel === t.path ? 'sel' : '') + (cur && cur.path === t.path ? ' cur' : '') + '"><td class="ic">' + (cur && cur.path === t.path ? ui.ic(player && player.playing ? 'audio-volume-high' : 'media-playback-pause') : pref.fav.includes(t.path) ? ui.ic('starred', 'fav') : '') + '</td><td class="no">' + t.no + '</td><td>' + esc(t.title) + '</td><td>' + esc(t.genre) + '</td><td>' + esc(t.artist) + '</td><td>' + esc(t.album) + '</td><td class="r">' + NS.audio.fmt(t.duration) + '</td><td class="r">' + ((plays[t.path] || {}).n || '') + '</td></tr>').join('') + '</tbody></table>' +
          (l.length ? '' : '<div class="ub-rb-empty">' + (view === 'fav' ? '还没有我的最爱。右键单击歌曲可添加。' : view === 'recent' ? '还没有播放过歌曲。' : filter ? '没有匹配的歌曲。' : '曲库是空的。使用菜单中的“导入”添加音乐。') + '</div>');
        const tot = l.reduce((a, t) => a + t.duration, 0);
        status.textContent = l.length + ' 首歌曲，' + Math.round(tot / 60) + ' 分钟，' + ui.fmtSize(l.reduce((a, t) => a + t.size, 0) * 1000);
      }
      function tickUi() {
        const pl = q('[data-a="play"]', api.hb.start);
        pl.innerHTML = ui.ic(player && player.playing ? 'media-playback-pause' : 'media-playback-start');
        pl.title = player && player.playing ? '暂停' : '播放';
        q('[data-a="repeat"]', api.hb.end).classList.toggle('checked', pref.repeat);
        q('[data-a="shuffle"]', api.hb.end).classList.toggle('checked', pref.shuffle);
        if (cur && player) {
          q('.ub-rb-np .t', api.hb.center).textContent = cur.title;
          q('.ub-rb-np .ar', api.hb.center).textContent = '由 ' + cur.artist + ' 演唱，来自《' + cur.album + '》';
          q('.ub-rb-seek .a', api.hb.center).textContent = NS.audio.fmt(player.time);
          q('.ub-rb-seek .b', api.hb.center).textContent = NS.audio.fmt(player.duration);
          if (!q('.ub-rb-pos.dragging', api.hb.center)) posSl.set(player.time / player.duration);
        }
      }
      function publish() {
        S.media = cur && player ? { app: 'rhythmbox', title: cur.title, artist: cur.artist, art: cover(cur.seed, 64), playing: player.playing, toggle: () => toggle(), next: () => next(1), prev: () => next(-1) } : null;
        S.emit('media');
      }
      function playTrack(t, at) {
        if (player) player.destroy();
        cur = t;
        player = NS.audio.song(t.seed, { volume: pref.vol });
        player.onend = () => next(1, true);
        if (!player.play(at || 0)) api.toast('此浏览器不支持音频播放');
        const pr = plays[t.path] || { n: 0 }; pr.n++; pr.last = Date.now(); plays[t.path] = pr; S.ctx.store.set('rbPlays', plays);
        api.win.setTitle(t.title + ' — ' + t.artist);
        paintSide(); paintList(); tickUi(); publish();
      }
      function toggle() {
        if (!player) { const l = visible(); const t = l.find(x => x.path === sel) || l[0]; if (t) playTrack(t); return; }
        if (player.playing) player.pause(); else player.play();
        paintList(); tickUi(); publish();
      }
      function next(d, auto) {
        const l = visible().length ? visible() : tracks;
        if (!l.length) return;
        if (player && d < 0 && player.time > 3) { player.seek(0); tickUi(); return; }
        let i = cur ? l.findIndex(t => t.path === cur.path) : -1;
        if (pref.shuffle && l.length > 1) { let j; do { j = Math.floor(Math.random() * l.length); } while (j === i); i = j; }
        else i += d;
        if (i >= l.length) { if (auto && !pref.repeat) { player.pause(); player.seek(0); tickUi(); publish(); paintList(); return; } i = 0; }
        if (i < 0) i = l.length - 1;
        playTrack(l[i]);
      }
      function importDlg() {
        NS.fileChooser(api, { mode: 'open', title: '导入音乐', dir: NS.HOME + '/下载', accept: s => /^audio\//.test(s.mime) }).then(p => {
          if (!p) return;
          if (p.indexOf(NS.HOME + '/音乐/') === 0) { api.toast('该文件已在曲库中'); return; }
          const nm = fs.uniqueName(NS.HOME + '/音乐', fs.basename(p).replace(/\.[^.]+$/, ''), (fs.basename(p).match(/\.[^.]+$/) || [''])[0]);
          fs.cp(p, NS.HOME + '/音乐/' + nm);
          api.toast('已导入“' + nm + '”');
        });
      }
      function props(t) {
        api.alert({ title: t.title, html: '<div class="ub-rb-props">' + cover(t.seed, 96) + '</div><div class="ub-list" style="text-align:left;margin-top:12px">' + [['艺术家', t.artist], ['专辑', t.album], ['风格', t.genre], ['时长', NS.audio.fmt(t.duration)], ['播放次数', String((plays[t.path] || {}).n || 0)], ['位置', t.path.replace(NS.HOME, '~')]].map(x => '<div class="ub-row property"><div class="ub-row-text"><div class="ub-row-title">' + x[0] + '</div><div class="ub-row-sub">' + esc(x[1]) + '</div></div></div>').join('') + '</div>', buttons: [{ id: 'ok', label: '关闭', style: 'suggested' }] });
      }
      listEl.addEventListener('click', e => { const tr = e.target.closest('tr[data-p]'); if (!tr) return; sel = tr.getAttribute('data-p'); qa('tr.sel', listEl).forEach(x => x.classList.remove('sel')); tr.classList.add('sel'); });
      listEl.addEventListener('dblclick', e => { const tr = e.target.closest('tr[data-p]'); if (tr) playTrack(tracks.find(t => t.path === tr.getAttribute('data-p'))); });
      listEl.addEventListener('contextmenu', e => {
        const tr = e.target.closest('tr[data-p]'); if (!tr) return;
        e.preventDefault();
        const t = tracks.find(x => x.path === tr.getAttribute('data-p')); sel = t.path; paintList();
        const fav = pref.fav.includes(t.path);
        api.menu([
          { label: '播放', action: () => playTrack(t) },
          { label: fav ? '从我的最爱中移除' : '添加到我的最爱', action: () => { pref.fav = fav ? pref.fav.filter(x => x !== t.path) : pref.fav.concat(t.path); savePref(); paintList(); } },
          { sep: true },
          { label: '在文件中显示', action: () => api.launch('files', { path: fs.dirname(t.path), select: t.path }) },
          { label: '移到回收站', action: () => { if (cur && cur.path === t.path) { player.destroy(); player = null; cur = null; publish(); } S.trash([t.path]); S.emit('trash'); } },
          { sep: true },
          { label: '属性', action: () => props(t) }
        ], api.point(e));
      });
      body.addEventListener('click', e => { const v = e.target.closest('[data-v]'); if (v) { view = v.getAttribute('data-v'); paintSide(); paintList(); } });
      q('.ub-rb-bar input', body).addEventListener('input', e => { filter = e.target.value.trim(); paintList(); });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'play') toggle();
        else if (a === 'next') next(1);
        else if (a === 'prev') next(-1);
        else if (a === 'repeat') { pref.repeat = !pref.repeat; savePref(); tickUi(); }
        else if (a === 'shuffle') { pref.shuffle = !pref.shuffle; savePref(); tickUi(); }
        else if (a === 'vol') api.menu([{ html: '<div class="ub-rb-vol">' + ui.ic('audio-volume-low') + ui.sliderHtml(pref.vol) + ui.ic('audio-volume-high') + '</div>', mount: x => ui.slider(q('.ub-scale', x), { value: pref.vol, onInput: v => { pref.vol = v; player && player.setVolume(v); }, onChange: savePref }) }], { anchor: b, side: 'bottom', align: 'center', gap: 4 });
        else if (a === 'menu') api.menu([
          { label: '导入…', accel: 'Ctrl+O', action: importDlg },
          { label: '在文件中打开音乐文件夹', action: () => api.openFolder(NS.HOME + '/音乐') },
          { sep: true },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: '空格  播放 / 暂停\nAlt+→ / Alt+←  下一首 / 上一首\nCtrl+O  导入\nCtrl+F  搜索' }) },
          { label: '关于 Rhythmbox', action: () => api.alert({ title: 'Rhythmbox', body: '3.4.7（BiliBiliOS 复刻）\n音乐由 WebAudio 根据文件内容实时合成。\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) },
          { label: '退出', accel: 'Ctrl+Q', action: () => api.close() }
        ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.tabIndex = 0;
      body.addEventListener('keydown', e => {
        if (e.target.closest('input')) return;
        if (e.key === ' ') { e.preventDefault(); toggle(); }
        else if (e.altKey && e.key === 'ArrowRight') next(1);
        else if (e.altKey && e.key === 'ArrowLeft') next(-1);
        else if (e.key === 'Enter' && sel) playTrack(tracks.find(t => t.path === sel));
        else if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); importDlg(); }
        else if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); q('.ub-rb-bar input', body).focus(); }
      });
      api.interval(() => { if (player && player.playing) tickUi(); }, 400);
      const rescan = OSSim.u.debounce(() => { scan(); paintSide(); paintList(); }, 120);
      api.onFs(ev => { if ((ev.path || '').indexOf(NS.HOME + '/音乐') === 0 || (ev.path2 || '').indexOf(NS.HOME + '/音乐') === 0) rescan(); });
      api.cleanup(() => { if (player) player.destroy(); if (S.media && S.media.app === 'rhythmbox') { S.media = null; S.emit('media'); } });
      api.win.reopen = o => { if (o && o.path) { scan(); const t = trackFor(o.path); if (t) playTrack(t); } };
      scan(); paintSide(); paintList(); tickUi();
      if (opts.path) { const t = trackFor(opts.path); if (t) playTrack(t); }
    }
  });
})();
