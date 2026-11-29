/* iPadOS · 音乐：侧栏（现在听/歌曲/专辑/艺人/喜欢/歌单/搜索）+ 内容区 + 迷你播放器 + 全屏播放器；播放引擎在 musicengine.js（控制中心联动）
   数据：'app.music.lists' = [{id,name,ids:[trackId]}]；喜欢列表在 sys.store 'music.favs' */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  NS.defineApp({
    id: 'music', name: '音乐', icon: 'music', category: '娱乐', statusBar: 'auto',
    render(view, api) {
      const M = NS.music, ui = api.ui, sys = api.sys, sf = (n, s, c) => NS.sf(n, { size: s || 20, color: c });
      M.init(sys);
      let lists = api.store.get('lists', null);
      if (!lists) { lists = [{ id: 'p1', name: '我的最爱', ids: M.tracks.slice(0, 5).map(t => t.id) }, { id: 'p2', name: '夜晚驾车', ids: [3, 4, 6, 9].map(i => M.tracks[i].id) }]; api.store.set('lists', lists); }
      const saveL = () => api.store.set('lists', lists);
      let page = { k: 'listen' };
      view.innerHTML = '<div class="mu-root"></div>';
      const cols = ui.columns(U.q('.mu-root', view), [{ id: 'side', width: 290 }, { id: 'main' }], { compactAt: 700, minMain: 380, backTitles: { main: '音乐' } });
      const sideEl = cols.col('side'), mainEl = cols.col('main');
      sideEl.innerHTML = '<div class="mu-pane mu-sidep"><div class="mu-sbar"><h1>音乐</h1></div><div class="mu-sb"></div><div class="mu-nav pd-scroll"></div></div>';
      mainEl.innerHTML = '<div class="mu-pane"><div class="mu-top"><button class="pd-btn mu-back"></button><span class="mu-ttl"></span><span class="mu-act"></span></div><div class="mu-body pd-scroll"></div></div><div class="mu-mini"></div>';
      const nav = U.q('.mu-nav', sideEl), body = U.q('.mu-body', mainEl), ttl = U.q('.mu-ttl', mainEl), act = U.q('.mu-act', mainEl), mini = U.q('.mu-mini', mainEl);
      const sb = ui.searchBar({ placeholder: '搜索', onInput: v => { if (v.trim()) go({ k: 'search', q: v.trim() }, true); else if (page.k === 'search') go({ k: 'listen' }, true); } });
      U.q('.mu-sb', sideEl).appendChild(sb.el);
      const SIDE = [['listen', '现在听', 'play-circle-fill'], ['songs', '歌曲', 'music-note'], ['albums', '专辑', 'square-stack'], ['artists', '艺人', 'person-circle'], ['favs', '喜欢的歌曲', 'heart-fill']];
      function paintNav() {
        nav.innerHTML = '<div class="mu-ng">' + SIDE.map(s => '<div class="mu-nr' + (page.k === s[0] ? ' on' : '') + '" data-k="' + s[0] + '">' + sf(s[2], 22, 'currentColor') + '<span>' + s[1] + '</span></div>').join('') + '</div>' +
          '<div class="mu-nh">歌单<button class="pd-btn mu-addl" title="新建歌单">' + sf('plus-circle-fill', 22) + '</button></div><div class="mu-ng">' +
          (lists.length ? lists.map(l => '<div class="mu-nr' + (page.k === 'list' && page.id === l.id ? ' on' : '') + '" data-k="list" data-id="' + l.id + '">' + sf('music-note-list', 22, 'currentColor') + '<span>' + esc(l.name) + '</span><small>' + l.ids.length + '</small></div>').join('') : '<div class="mu-nr none">无歌单</div>') + '</div>';
      }
      const row = (t, i, q) => '<div class="mu-tr' + (M.cur === t ? ' now' : '') + '" data-id="' + t.id + '" data-q="' + q + '"><span class="mu-ti">' + (M.cur === t && M.playing ? sf('wave-3-right', 16, 'var(--ipados-tint)') : i + 1) + '</span>' + M.cover(t, 44, 6) + '<div class="mu-tn"><b>' + esc(t.title) + '</b><small>' + esc(t.artist) + ' · ' + esc(t.album) + '</small></div><span class="mu-td">' + M.fmt(t.dur) + '</span><button class="pd-btn mu-more" title="更多">' + sf('ellipsis-circle', 22) + '</button></div>';
      const tlist = (l, q) => '<div class="mu-tl" data-qid="' + q + '">' + l.map((t, i) => row(t, i, q)).join('') + '</div>';
      const queues = {};
      const reg = l => { const k = 'q' + Object.keys(queues).length; queues[k] = l; return k; };
      const albumCard = a => '<div class="mu-ac" data-k="album" data-n="' + esc(a.name) + '" data-a="' + esc(a.artist) + '">' + M.cover(a.tracks[0], 160, 10) + '<b>' + esc(a.name) + '</b><small>' + esc(a.artist) + '</small></div>';
      const playAll = (l, label) => '<div class="mu-pa"><button class="mu-pb" data-q="' + reg(l) + '" data-s="0">' + sf('play-fill', 18, '#fff') + ' 播放</button><button class="mu-pb sh" data-q="' + reg(l) + '" data-s="1">' + sf('arrow-left-right', 18, 'var(--ipados-tint)') + ' 随机播放</button></div>';
      function head(t, back) { ttl.textContent = t; U.q('.mu-back', mainEl).innerHTML = back ? sf('chevron-left', 20) + '<span>' + esc(back) + '</span>' : cols.isCompact() ? sf('chevron-left', 20) + '<span>音乐</span>' : ''; }
      function render() {
        queues.length = 0; Object.keys(queues).forEach(k => delete queues[k]);
        const p = page; let h = '', back = '';
        act.innerHTML = '';
        if (p.k === 'listen') {
          const al = M.albums(), tr = M.tracks;
          head('现在听');
          h = '<h2 class="mu-h">为你推荐</h2><div class="mu-hs">' + al.slice(0, 6).map(albumCard).join('') + '</div><h2 class="mu-h">最近播放</h2>' + tlist(tr.slice(0, 5), reg(tr)) + '<h2 class="mu-h">更多专辑</h2><div class="mu-hs">' + al.slice(6).map(albumCard).join('') + '</div>';
        } else if (p.k === 'songs') { head('歌曲'); h = playAll(M.tracks) + tlist(M.tracks, reg(M.tracks)); }
        else if (p.k === 'albums') { head('专辑'); h = '<div class="mu-grid">' + M.albums().map(albumCard).join('') + '</div>'; }
        else if (p.k === 'artists') {
          head('艺人'); h = '<div class="mu-grid">' + M.artists().map(a => '<div class="mu-ac rd" data-k="artist" data-n="' + esc(a.name) + '">' + M.cover(a.tracks[0], 160, 80) + '<b>' + esc(a.name) + '</b><small>' + a.tracks.length + ' 首歌曲</small></div>').join('') + '</div>';
        } else if (p.k === 'favs') { const l = M.favs().map(M.byId).filter(Boolean); head('喜欢的歌曲'); h = l.length ? playAll(l) + tlist(l, reg(l)) : ui.empty('heart-fill', '没有喜欢的歌曲', '在播放器中点按心形即可添加。'); }
        else if (p.k === 'list') { const l = lists.find(x => x.id === p.id); if (!l) { page = { k: 'listen' }; return render(); } const t = l.ids.map(M.byId).filter(Boolean); head(l.name);
          act.innerHTML = '<button class="pd-btn mu-lm">' + sf('ellipsis-circle', 24) + '</button>'; h = (t.length ? playAll(t) + tlist(t, reg(t)) : ui.empty('music-note-list', '歌单是空的', '在歌曲的“更多”菜单里选择“添加到歌单”。')); }
        else if (p.k === 'album') { const a = M.albums().find(x => x.name === p.n && x.artist === p.a); head(a.name, p.from || '专辑');
          h = '<div class="mu-ah">' + M.cover(a.tracks[0], 200, 12) + '<div><h2>' + esc(a.name) + '</h2><p>' + esc(a.artist) + '</p><small>' + a.tracks.length + ' 首歌曲 · ' + Math.round(a.tracks.reduce((s, t) => s + t.dur, 0) / 60) + ' 分钟</small></div></div>' + playAll(a.tracks) + tlist(a.tracks, reg(a.tracks)); }
        else if (p.k === 'artist') { const a = M.artists().find(x => x.name === p.n); head(a.name, '艺人');
          h = '<h2 class="mu-h">热门歌曲</h2>' + tlist(a.tracks, reg(a.tracks)) + '<h2 class="mu-h">专辑</h2><div class="mu-hs">' + M.albums().filter(x => x.artist === a.name).map(albumCard).join('') + '</div>'; }
        else if (p.k === 'search') { const q = p.q.toLowerCase(), l = M.tracks.filter(t => (t.title + t.artist + t.album).toLowerCase().indexOf(q) >= 0); head('搜索结果');
          h = l.length ? tlist(l, reg(l)) : ui.empty('magnifyingglass', '未找到“' + p.q + '”', '请检查拼写或尝试其他搜索词。'); }
        const y = body.scrollTop; body.innerHTML = h + '<div class="mu-pad"></div>'; if (p.keep) body.scrollTop = y; paintNav();
      }
      function go(p, fromSearch) { page = p; if (!fromSearch && sb.clear) sb.clear(); render(); if (!fromSearch) { body.scrollTop = 0; cols.show('main'); } }
      U.on(nav, 'click', '.mu-nr[data-k]', (e, r) => go({ k: r.getAttribute('data-k'), id: r.getAttribute('data-id') }));
      U.on(nav, 'click', '.mu-addl', e => { e.stopPropagation(); api.alert({ title: '新建歌单', message: '为歌单输入名称。', input: { placeholder: '歌单名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '创建', onTap(v) { v = (v == null ? '' : String(v)).trim(); if (!v) return; const l = { id: 'p' + Date.now().toString(36), name: v, ids: [] }; lists.push(l); saveL(); go({ k: 'list', id: l.id }); } }] }); });
      U.q('.mu-back', mainEl).addEventListener('click', () => { if (['album', 'artist'].indexOf(page.k) >= 0) go(page.k === 'album' && page.from === '艺人' ? { k: 'artist', n: page.a } : { k: page.k + 's' }); else cols.back(); });
      U.on(body, 'click', '.mu-ac', (e, c) => go({ k: c.getAttribute('data-k'), n: c.getAttribute('data-n'), a: c.getAttribute('data-a'), from: page.k === 'artist' ? '艺人' : '' }));
      U.on(body, 'click', '.mu-pb', (e, b) => { const l = queues[b.getAttribute('data-q')]; M.shuffle = b.getAttribute('data-s') === '1'; M.play((M.shuffle ? l[Math.floor(Math.random() * l.length)] : l[0]).id, l); });
      U.on(body, 'click', '.mu-tr', (e, r) => { if (e.target.closest('.mu-more')) return; const l = queues[r.getAttribute('data-q')]; M.play(r.getAttribute('data-id'), l); });
      U.on(body, 'click', '.mu-more', (e, b) => { e.stopPropagation(); const t = M.byId(b.closest('.mu-tr').getAttribute('data-id')); trackMenu(b, t); });
      function trackMenu(el, t) {
        const items = [{ title: M.favs().indexOf(t.id) >= 0 ? '取消喜欢' : '喜欢', icon: 'heart-fill', onTap() { M.fav(t.id); } },
          { title: '下一首播放', icon: 'forward-fill', onTap() { const q = M.queue, i = q.indexOf(M.cur); const j = q.indexOf(t); if (j >= 0) q.splice(j, 1); q.splice(M.cur ? q.indexOf(M.cur) + 1 : 0, 0, t); api.toast('将下一首播放'); } },
          { title: '前往专辑', icon: 'square-stack', onTap() { go({ k: 'album', n: t.album, a: t.artist }); } }, '-'];
        lists.forEach(l => items.push({ title: '添加到“' + l.name + '”', icon: 'music-note-list', checked: l.ids.indexOf(t.id) >= 0, onTap() { const i = l.ids.indexOf(t.id); if (i >= 0) l.ids.splice(i, 1); else l.ids.push(t.id); saveL(); render(); } }));
        if (page.k === 'list') items.push('-', { title: '从此歌单移除', icon: 'trash-fill', danger: true, onTap() { const l = lists.find(x => x.id === page.id); l.ids.splice(l.ids.indexOf(t.id), 1); saveL(); render(); } });
        api.menu(el, items);
      }
      U.on(mainEl, 'click', '.mu-lm', (e, b) => { const l = lists.find(x => x.id === page.id);
        api.menu(b, [{ title: '重命名', icon: 'doc-text', onTap() { api.alert({ title: '重命名歌单', input: { value: l.name }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap(v) { v = (v == null ? '' : String(v)).trim(); if (v) { l.name = v; saveL(); render(); } } }] }); } },
          { title: '删除歌单', icon: 'trash-fill', danger: true, onTap() { lists.splice(lists.indexOf(l), 1); saveL(); go({ k: 'listen' }); } }]); });

      /* ---------- 迷你播放器 ---------- */
      function paintMini() {
        const t = M.cur;
        mini.classList.toggle('on', !!t);
        if (!t) { mini.innerHTML = ''; return; }
        mini.innerHTML = M.cover(t, 44, 8) + '<div class="mu-mt"><b>' + esc(t.title) + '</b><small>' + esc(t.artist) + '</small></div><button class="pd-btn" data-m="play">' + sf(M.playing ? 'pause-fill' : 'play-fill', 26) + '</button><button class="pd-btn" data-m="next">' + sf('forward-fill', 24) + '</button><i class="mu-mp"><b style="width:' + (M.pos / t.dur * 100) + '%"></b></i>';
      }
      U.on(mini, 'click', '[data-m]', (e, b) => { e.stopPropagation(); b.getAttribute('data-m') === 'play' ? M.toggle() : M.next(); });
      mini.addEventListener('click', () => fullPlayer());
      /* ---------- 全屏播放器 ---------- */
      let fp = null;
      function fullPlayer() {
        if (fp || !M.cur) return;
        ui.sheet({ title: '正在播放', width: 520, height: 740, right: [{ text: '完成', bold: true }], cls: 'mu-fps',
          onClose() { fp = null; },
          render(el) {
            fp = el;
            el.innerHTML = '<div class="mu-fp"><div class="mu-big"></div><div class="mu-fi"><div class="mu-ft"><b></b><small></small></div><button class="pd-btn mu-fh" title="喜欢"></button></div><div class="mu-sk"><input type="range" min="0" max="1000" value="0" class="mu-seek"><div class="mu-tm"><span>0:00</span><span>-0:00</span></div></div><div class="mu-ctl"><button class="pd-btn" data-c="shuffle" title="随机播放"></button><button class="pd-btn" data-c="prev"></button><button class="pd-btn mu-bigp" data-c="play"></button><button class="pd-btn" data-c="next"></button><button class="pd-btn" data-c="repeat" title="循环"></button></div><div class="mu-vl">' + sf('speaker-fill', 16, 'var(--ipados-label2)') + '<input type="range" min="0" max="100" class="mu-vol">' + sf('speaker-wave-fill', 18, 'var(--ipados-label2)') + '</div></div>';
            const seek = U.q('.mu-seek', el), vol = U.q('.mu-vol', el); let drag = false;
            vol.value = Math.round(sys.get('volume') * 100);
            vol.oninput = () => sys.setLive ? sys.setLive('volume', vol.value / 100) : sys.set('volume', vol.value / 100);   // 拖动中只改内存
            vol.onchange = () => { if (sys.commit) sys.commit(); };
            seek.addEventListener('pointerdown', () => drag = true); seek.addEventListener('change', () => { M.seek(seek.value / 1000 * M.cur.dur); drag = false; });
            ['pointerup', 'pointercancel'].forEach(t => seek.addEventListener(t, () => setTimeout(() => { drag = false; }, 0)));   // 只点不拖时 change 不触发，也要恢复进度刷新
            seek.addEventListener('input', () => { const t = M.cur; U.qa('.mu-tm span', el)[0].textContent = M.fmt(seek.value / 1000 * t.dur); });
            U.on(el, 'click', '[data-c]', (e, b) => { const c = b.getAttribute('data-c'); if (c === 'play') M.toggle(); else if (c === 'next') M.next(); else if (c === 'prev') M.prev(); else if (c === 'shuffle') { M.shuffle = !M.shuffle; paintFp(); } else { M.repeat = (M.repeat + 1) % 3; paintFp(); } });
            U.q('.mu-fh', el).addEventListener('click', () => M.fav(M.cur.id));
            el._tick = () => { if (!el.isConnected || drag) return; const t = M.cur; if (!t) return; seek.value = M.pos / t.dur * 1000; const sp = U.qa('.mu-tm span', el); sp[0].textContent = M.fmt(M.pos); sp[1].textContent = '-' + M.fmt(t.dur - M.pos); };
            paintFp();
          } });
      }
      function paintFp() {
        if (!fp || !fp.isConnected) return; const t = M.cur; if (!t) return;
        const big = U.q('.mu-big', fp); big.classList.toggle('pl', M.playing); big.innerHTML = M.cover(t, 340, 16);
        U.q('.mu-ft b', fp).textContent = t.title; U.q('.mu-ft small', fp).textContent = t.artist + ' — ' + t.album;
        const fav = M.favs().indexOf(t.id) >= 0; U.q('.mu-fh', fp).innerHTML = sf('heart-fill', 26, fav ? '#ff2d55' : 'var(--ipados-label3)');
        U.q('[data-c=play]', fp).innerHTML = sf(M.playing ? 'pause-fill' : 'play-fill', 44);
        U.q('[data-c=shuffle]', fp).innerHTML = sf('arrow-left-right', 24, M.shuffle ? 'var(--ipados-tint)' : 'var(--ipados-label2)');
        U.q('[data-c=prev]', fp).innerHTML = sf('backward-fill', 32); U.q('[data-c=next]', fp).innerHTML = sf('forward-fill', 32);
        U.q('[data-c=repeat]', fp).innerHTML = sf('arrow-clockwise', 24, M.repeat ? 'var(--ipados-tint)' : 'var(--ipados-label2)') + (M.repeat === 2 ? '<sup class="mu-r1">1</sup>' : '');
      }
      const off = M.on(k => { paintMini(); paintFp(); if (k !== 'seek') { const y = body.scrollTop; if (['listen', 'songs', 'favs', 'list', 'album', 'artist', 'search'].indexOf(page.k) >= 0) { render(); body.scrollTop = y; } } });
      api.cleanup(off);
      api.interval(() => { const t = M.cur; if (!t) return; if (fp && fp._tick) fp._tick(); const b = U.q('.mu-mp b', mini); if (b) b.style.width = (M.pos / t.dur * 100) + '%'; }, 500);
      cols.on(() => render());
      render(); paintMini();
      return { onShow(p) { if (p && p.play) M.play(p.play, M.tracks); } };
    }
  });
})();
