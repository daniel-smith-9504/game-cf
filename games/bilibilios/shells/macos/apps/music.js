/* ===========================================================
   macOS 应用 · 音乐（虚构曲库 + 自绘封面；工具栏走带 + LCD 正在播放；专辑/歌曲/艺人/播放列表）
   不播放真实音频，进度条按时间走；控制中心"正在播放"通过 S.nowPlaying / S.musicControl 联动
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;

  const ALBUMS = [
    { id: 'a1', t: '夏日海岸线', ar: '蓝色信号', y: 2024, g: '流行', c: ['#ff9a8b', '#ff6a88', '#ff99ac'], shape: 'sun' },
    { id: 'a2', t: '城市夜行', ar: '霓虹港', y: 2023, g: '电子', c: ['#3a1c71', '#d76d77', '#ffaf7b'], shape: 'grid' },
    { id: 'a3', t: '山间来信', ar: '林小森', y: 2022, g: '民谣', c: ['#134e5e', '#71b280', '#c7e9b4'], shape: 'mount' },
    { id: 'a4', t: '慢速旋转', ar: 'The Paper Planes', y: 2024, g: '另类', c: ['#2b5876', '#4e4376', '#8e9eab'], shape: 'ring' },
    { id: 'a5', t: '晨光练习曲', ar: '周晓钢琴', y: 2021, g: '古典', c: ['#f6d365', '#fda085', '#fff1d0'], shape: 'keys' },
    { id: 'a6', t: '宇宙电台', ar: '星际漫游者', y: 2025, g: '电子', c: ['#0f0c29', '#302b63', '#24243e'], shape: 'star' }
  ];
  const SONGS = [['a1', '海风', 213], ['a1', '橘子汽水', 189], ['a1', '浪花与你', 241], ['a2', '霓虹', 226], ['a2', '末班地铁', 254], ['a2', '凌晨三点', 198], ['a3', '松林', 232], ['a3', '溪水长', 267],
    ['a3', '寄往山下', 205], ['a4', 'Slow Spin', 238], ['a4', 'Paper Moon', 211], ['a5', '晨光', 184], ['a5', '雨后', 202], ['a6', '信号塔', 249], ['a6', '轨道之外', 276], ['a6', '回到地球', 231]]
    .map(([al, t, d], i) => ({ id: 's' + i, al, t, d, plays: (i * 7 + 3) % 40 }));
  const albumOf = s => ALBUMS.find(a => a.id === s.al);
  NS.musicArt = function (al, size) {
    const id = 'ma' + al.id, c = al.c;
    const shape = { sun: '<circle cx="50" cy="58" r="22" fill="#fff" opacity=".85"/><rect y="70" width="100" height="30" fill="' + c[1] + '" opacity=".6"/>',
      grid: Array.from({ length: 6 }, (_, i) => '<line x1="0" y1="' + (60 + i * 8) + '" x2="100" y2="' + (60 + i * 8) + '" stroke="#ff7ad9" stroke-width=".8" opacity=".7"/>').join('') + '<circle cx="50" cy="48" r="18" fill="#ffd36e"/>',
      mount: '<path d="M0 80 30 45 50 65 70 35 100 75 100 100 0 100Z" fill="#0b3b2e" opacity=".75"/>',
      ring: '<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/><circle cx="50" cy="50" r="6" fill="#fff"/>',
      keys: Array.from({ length: 7 }, (_, i) => '<rect x="' + (12 + i * 11) + '" y="56" width="9" height="30" rx="1.5" fill="#fff"/>').join(''),
      star: Array.from({ length: 30 }, (_, i) => '<circle cx="' + ((i * 37) % 100) + '" cy="' + ((i * 53) % 100) + '" r="' + (i % 3 ? .6 : 1.2) + '" fill="#fff"/>').join('') + '<circle cx="62" cy="40" r="14" fill="#7fd3ff" opacity=".9"/>' }[al.shape];
    return '<svg viewBox="0 0 100 100" width="' + (size || 100) + '" height="' + (size || 100) + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".6" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs><rect width="100" height="100" fill="url(#' + id + ')"/>' + shape + '</svg>';
  };
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  NS.defineApp({
    id: 'music', name: '音乐', icon: 'music', bundle: '音乐.app', procName: 'Music', keywords: 'music 音乐 itunes 歌曲',
    titlebar: 'toolbar', sidebar: 210, w: 1040, h: 640, minW: 700, minH: 380, single: true,
    about: { version: '1.5.1', build: '1.5.1.37' },
    init(S) {
      S.nowPlaying = () => S._music ? S._music.np() : null;
      S.musicControl = cmd => { if (!S._music) { S.openApp('music'); setTimeout(() => S._music && S._music.ctl(cmd), 600); } else S._music.ctl(cmd); };
    },
    menus(api, S) {
      const M = api.mu, has = !!(M && api.win);
      return [
        { title: '文件', items: [{ label: '新建播放列表', key: '⌘N', disabled: true }, { label: '导入…', key: '⌘O', disabled: true }, '-', { label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }] },
        S.stdEditMenu(),
        { title: '歌曲', items: [{ label: '显示简介', key: '⌘I', disabled: true }, { label: '喜爱', disabled: !has }, { label: '在资料库中显示', disabled: true }] },
        { title: '显示', items: [{ label: '显示歌词', key: '⌘U', disabled: true }, { label: '显示播放列表', disabled: true }, '-', { label: '迷你播放器', key: '⇧⌘M', disabled: true }] },
        { title: '控制', items: [
          { label: has && M.st.playing ? '暂停' : '播放', key: '空格', disabled: !has, action: () => M.ctl('play') },
          { label: '停止', key: '⌘.', disabled: !has, action: () => M.ctl('stop') },
          { label: '下一首', key: '⌘→', disabled: !has, action: () => M.ctl('next') }, { label: '上一首', key: '⌘←', disabled: !has, action: () => M.ctl('prev') }, '-',
          { label: '随机播放', checked: has && M.st.shuffle, disabled: !has, action: () => { M.st.shuffle = !M.st.shuffle; } },
          { label: '重复', checked: has && M.st.repeat, disabled: !has, action: () => { M.st.repeat = !M.st.repeat; } }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell;
      const st = { view: 'albums', q: [], i: -1, pos: 0, playing: false, shuffle: false, repeat: false, album: null };
      const M = api.mu = { st };
      S._music = M;
      api.cleanup(() => { if (S._music === M) S._music = null; S.emit('nowplaying'); });
      api.toolbar.innerHTML = '<div class="mu-tr"><button class="mx-tbtn" data-a="shuffle">' + NS.sym('shuffle') + '</button><button class="mx-tbtn" data-a="prev">' + NS.sym('prev') + '</button><button class="mx-tbtn mu-play" data-a="play">' + NS.sym('play') + '</button><button class="mx-tbtn" data-a="next">' + NS.sym('next') + '</button><button class="mx-tbtn" data-a="repeat">' + NS.sym('repeat') + '</button></div>' +
        '<span class="mx-spacer"></span><div class="mu-lcd" data-wm-nodrag><div class="mu-lcd-art"></div><div class="mu-lcd-t"><b></b><span></span><div class="mu-lcd-bar"><i></i></div></div></div><span class="mx-spacer"></span>' +
        '<div class="mu-vol">' + NS.sym('speaker') + '<div class="mu-vs"></div></div><button class="mx-tbtn" data-a="lyrics">' + NS.sym('quote') + '</button><button class="mx-tbtn" data-a="queue">' + NS.sym('queue') + '</button>';
      body.innerHTML = '<div class="mx-sidebar mu-sb"><div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>' +
        '<div class="mx-sb-head">Apple Music</div>' + [['home', '主页', 'house'], ['new', '新发现', 'sparkle'], ['radio', '广播', 'airplay']].map(r => '<div class="mx-sb-item" data-v="' + r[0] + '">' + NS.sym(r[2]) + '<span class="mx-sb-label">' + r[1] + '</span></div>').join('') +
        '<div class="mx-sb-head">资料库</div>' + [['recent', '最近添加', 'clock'], ['artists', '艺人', 'person'], ['albums', '专辑', 'square-on-square'], ['songs', '歌曲', 'music']].map(r => '<div class="mx-sb-item" data-v="' + r[0] + '">' + NS.sym(r[2]) + '<span class="mx-sb-label">' + r[1] + '</span></div>').join('') +
        '<div class="mx-sb-head">播放列表</div>' + [['pl1', '我的最爱'], ['pl2', '运动'], ['pl3', '学习专注']].map(r => '<div class="mx-sb-item" data-v="' + r[0] + '">' + NS.sym('list-bullet') + '<span class="mx-sb-label">' + r[1] + '</span></div>').join('') +
        '</div><div class="mx-main mu-main"></div>';
      const main = body.querySelector('.mu-main'), sb = body.querySelector('.mu-sb');
      NS.ui.slider(api.toolbar.querySelector('.mu-vs'), { value: S.settings.volume, onInput: v => { S.settings.volume = v; }, onChange: v => S.set('volume', v) });

      function songRows(list) {
        return '<table class="mx-table mu-table"><colgroup><col style="width:34px"><col style="width:36%"><col style="width:60px"><col><col><col style="width:70px"></colgroup><thead><tr><th></th><th>名称</th><th>时间</th><th>艺人</th><th>专辑</th><th>播放次数</th></tr></thead><tbody>' +
          list.map((s, i) => { const al = albumOf(s), cur = st.q[st.i] === s; return '<tr class="mu-row' + (cur ? ' mu-cur' : '') + '" data-s="' + s.id + '"><td class="mu-num">' + (cur ? NS.symSvg(st.playing ? 'speaker' : 'pause', 11) : i + 1) + '</td><td><span class="mu-mini">' + NS.musicArt(al, 22) + '</span>' + esc(s.t) + '</td><td>' + fmt(s.d) + '</td><td>' + esc(al.ar) + '</td><td>' + esc(al.t) + '</td><td>' + s.plays + '</td></tr>'; }).join('') + '</tbody></table>';
      }
      function render() {
        sb.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('mx-sel', x.dataset.v === st.view));
        let html = '';
        const v = st.view;
        if (st.album) {
          const al = ALBUMS.find(a => a.id === st.album), list = SONGS.filter(s => s.al === al.id);
          html = '<div class="mu-album"><div class="mu-album-art">' + NS.musicArt(al, 220) + '</div><div class="mu-album-i"><b>' + esc(al.t) + '</b><span class="mu-ar">' + esc(al.ar) + '</span><span>' + al.g + ' · ' + al.y + '</span>' +
            '<div class="mu-btns"><button class="mu-pbtn" data-play="' + al.id + '">' + NS.symSvg('play', 12) + ' 播放</button><button class="mu-pbtn" data-shuf="' + al.id + '">' + NS.symSvg('shuffle', 12) + ' 随机播放</button></div></div></div>' + songRows(list) +
            '<div class="mu-foot">' + list.length + ' 首歌曲，' + Math.round(list.reduce((a, s) => a + s.d, 0) / 60) + ' 分钟</div>';
        } else if (v === 'songs' || /^pl/.test(v)) {
          const list = v === 'songs' ? SONGS : SONGS.filter((s, i) => i % (v === 'pl1' ? 2 : v === 'pl2' ? 3 : 4) === 0);
          html = '<h1 class="mu-h">' + ({ songs: '歌曲', pl1: '我的最爱', pl2: '运动', pl3: '学习专注' }[v]) + '</h1>' + songRows(list);
        } else if (v === 'artists') {
          html = '<h1 class="mu-h">艺人</h1><div class="mu-grid mu-artists">' + ALBUMS.map(a => '<div class="mu-card" data-al="' + a.id + '"><div class="mu-art mu-round">' + NS.musicArt(a, 160) + '</div><b>' + esc(a.ar) + '</b></div>').join('') + '</div>';
        } else if (v === 'home' || v === 'new' || v === 'radio') {
          html = '<h1 class="mu-h">' + ({ home: '主页', new: '新发现', radio: '广播' }[v]) + '</h1><div class="mu-hero">' + ALBUMS.slice(0, 2).map(a => '<div class="mu-hcard" data-al="' + a.id + '" style="background:linear-gradient(135deg,' + a.c[0] + ',' + a.c[1] + ')"><span>为你推荐</span><b>' + esc(a.t) + '</b><em>' + esc(a.ar) + '</em></div>').join('') + '</div>' +
            '<h2 class="mu-h2">最近播放</h2><div class="mu-grid">' + ALBUMS.slice().reverse().map(card).join('') + '</div><div class="mu-note">Apple Music 在线内容在离线复刻中不可用。</div>';
        } else {
          html = '<h1 class="mu-h">' + (v === 'recent' ? '最近添加' : '专辑') + '</h1><div class="mu-grid">' + ALBUMS.map(card).join('') + '</div>';
        }
        main.innerHTML = '<div class="mu-scroll">' + html + '</div>';
      }
      function card(a) { return '<div class="mu-card" data-al="' + a.id + '"><div class="mu-art">' + NS.musicArt(a, 180) + '<button class="mu-hover-play" data-play="' + a.id + '">' + NS.symSvg('play', 14) + '</button></div><b>' + esc(a.t) + '</b><span>' + esc(a.ar) + '</span></div>'; }

      function paintLcd() {
        const s = st.q[st.i];
        const lcd = api.toolbar.querySelector('.mu-lcd');
        lcd.classList.toggle('mu-idle', !s);
        api.toolbar.querySelector('.mu-lcd-art').innerHTML = s ? NS.musicArt(albumOf(s), 40) : '<span class="mu-note-ic">' + NS.symSvg('music', 18) + '</span>';
        api.toolbar.querySelector('.mu-lcd-t b').textContent = s ? s.t : '';
        api.toolbar.querySelector('.mu-lcd-t span').textContent = s ? albumOf(s).ar + ' — ' + albumOf(s).t : '';
        api.toolbar.querySelector('.mu-lcd-bar i').style.width = s ? (st.pos / s.d * 100) + '%' : '0';
        api.toolbar.querySelector('.mu-play').innerHTML = NS.sym(st.playing ? 'pause' : 'play');
        api.toolbar.querySelector('[data-a="shuffle"]').classList.toggle('mx-on', st.shuffle);
        api.toolbar.querySelector('[data-a="repeat"]').classList.toggle('mx-on', st.repeat);
      }
      function playList(list, i) { st.q = list.slice(); st.i = i || 0; st.pos = 0; st.playing = true; changed(); }
      function changed() { paintLcd(); render(); S.emit('nowplaying'); api.refreshMenus(); }
      M.ctl = function (cmd) {
        if (cmd === 'play') { if (st.i < 0) playList(SONGS, 0); else { st.playing = !st.playing; changed(); } }
        else if (cmd === 'stop') { st.playing = false; st.pos = 0; changed(); }
        else if (cmd === 'next') { if (st.i < 0) return; st.i = st.shuffle ? Math.floor(Math.random() * st.q.length) : (st.i + 1) % st.q.length; st.pos = 0; changed(); }
        else if (cmd === 'prev') { if (st.i < 0) return; if (st.pos > 3) st.pos = 0; else st.i = (st.i - 1 + st.q.length) % st.q.length; st.pos = 0; changed(); }
      };
      M.np = () => { const s = st.q[st.i]; return s ? { title: s.t, artist: albumOf(s).ar, playing: st.playing, art: NS.musicArt(albumOf(s), 40) } : null; };
      api.interval(() => {
        if (!st.playing) return;
        const s = st.q[st.i]; if (!s) return;
        st.pos += 1;
        if (st.pos >= s.d) { if (st.repeat) st.pos = 0; else M.ctl('next'); return; }
        api.toolbar.querySelector('.mu-lcd-bar i').style.width = (st.pos / s.d * 100) + '%';
      }, 1000);

      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'shuffle') { st.shuffle = !st.shuffle; paintLcd(); }
        else if (a === 'repeat') { st.repeat = !st.repeat; paintLcd(); }
        else if (a === 'lyrics' || a === 'queue') api.menu(a === 'queue' ? (st.q.length ? [{ header: '接下来播放' }].concat(st.q.slice(st.i + 1, st.i + 8).map(s => ({ label: s.t + ' — ' + albumOf(s).ar, action: () => { st.i = st.q.indexOf(s); st.pos = 0; st.playing = true; changed(); } }))) : [{ label: '没有接下来播放的歌曲', disabled: true }]) : [{ label: '此歌曲没有可用的歌词', disabled: true }], { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        else M.ctl(a);
      });
      /* 进度条：点按或按住拖动（拖动中只改进度条宽度，不重绘整块 LCD） */
      const muBar = api.toolbar.querySelector('.mu-lcd-bar'), muFill = muBar.querySelector('i');
      let muR = null;
      const muSeek = e => { const s = st.q[st.i]; if (!s) return; st.pos = Math.floor(OSSim.u.clamp((e.clientX - muR.left) / muR.width, 0, .999) * s.d); muFill.style.width = (st.pos / s.d * 100) + '%'; };
      OSSim.u.drag(muBar, {
        start: e => { if (!st.q[st.i]) return false; e.stopPropagation(); muR = muBar.getBoundingClientRect(); try { muBar.setPointerCapture(e.pointerId); } catch (er) {} muBar.classList.add('mu-drag'); muSeek(e); },
        move: e => muSeek(e),
        end: () => { muBar.classList.remove('mu-drag'); muR = null; paintLcd(); }
      });
      sb.addEventListener('click', e => { const it = e.target.closest('[data-v]'); if (!it) return; st.view = it.dataset.v; st.album = null; render(); });
      sb.querySelector('input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { st.view = 'songs'; st.album = null; render(); } });
      main.addEventListener('click', e => {
        const p = e.target.closest('[data-play]'); if (p) { e.stopPropagation(); playList(SONGS.filter(s => s.al === p.dataset.play), 0); return; }
        const sh = e.target.closest('[data-shuf]'); if (sh) { st.shuffle = true; const l = SONGS.filter(s => s.al === sh.dataset.shuf); playList(l, Math.floor(Math.random() * l.length)); return; }
        const c = e.target.closest('[data-al]'); if (c) { st.album = c.dataset.al; render(); return; }
        const r = e.target.closest('.mu-row'); if (r) { main.querySelectorAll('.mu-row').forEach(x => x.classList.toggle('mx-sel', x === r)); }
      });
      main.addEventListener('dblclick', e => {
        const r = e.target.closest('.mu-row'); if (!r) return;
        const rows = [...main.querySelectorAll('.mu-row')].map(x => SONGS.find(s => s.id === x.dataset.s));
        playList(rows, rows.findIndex(s => s.id === r.dataset.s));
      });
      api.listen(document, 'keydown', e => { if (api.isActive() && e.key === ' ' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); M.ctl('play'); } });
      render(); paintLcd();
    }
  });
})();
