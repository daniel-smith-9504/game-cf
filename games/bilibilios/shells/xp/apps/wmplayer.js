/* ===========================================================
   OSSim · Windows Media Player（9 风格）：合成器曲目播放（WebAudio）+ 可视化效果 + 媒体库
   曲目文件是 JSON 乐谱（ossimSynth），旋律为公有领域作品
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, pad } = OSSim.u;

  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(n) { const m = /^([A-G][#b]?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }
  function parseSong(spec) {
    const beat = 60 / (spec.bpm || 120);
    let dur = 0;
    const voices = (spec.voices || []).map((v, vi) => {
      let t = 0; const notes = [];
      v.trim().split(/\s+/).forEach(tok => { const [n, d] = tok.split(':'); const len = (d ? +d : 1) * beat; if (n !== 'R') notes.push({ f: freq(n), t, len, v: vi }); t += len; });
      dur = Math.max(dur, t); return notes;
    });
    return { notes: [].concat(...voices).sort((a, b) => a.t - b.t), dur: dur + 0.6, wave: spec.wave || 'triangle' };
  }
  const VIS = [['条形与波浪: 条形', 'bars'], ['条形与波浪: 示波器', 'scope'], ['环境: 漩涡', 'swirl'], ['电池: 色彩分离', 'battery']];
  const fmtT = s => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));

  NS.apps.wmplayer = {
    id: 'wmplayer', name: 'Windows Media Player', icon: 'wmp', exe: 'wmplayer.exe', mem: 18, w: 760, h: 540, minW: 520, minH: 380, single: true,
    title: () => 'Windows Media Player',
    render(body, api) {
      const S = api.S, fs = api.fs;
      let list = [], idx = -1, song = null, actx = null, master = null, analyser = null, playing = false, startAt = 0, offset = 0, nodes = [], seekPrev = null;
      let vis = api.store.get('vis', 0), vol = api.store.get('vol', 80), muted = false, tab = 'now', shuffle = false, repeat = false;
      body.innerHTML = '<div class="mp"><div class="mp-nav">' + [['now', '正在<br>播放'], ['guide', '媒体<br>指南'], ['rip', '从 CD<br>翻录'], ['lib', '媒体库'], ['radio', '收音机<br>调谐器'], ['burn', '复制到 CD<br>或设备'], ['svc', '高级<br>服务']].map(t => '<div class="mp-tab" data-t="' + t[0] + '">' + t[1] + '</div>').join('') + '<div class="mp-logo">' + NS.ico('wmp', 32) + '</div></div>' +
        '<div class="mp-main"><div class="mp-top"><span class="mp-title">Windows Media Player</span><span class="mp-visn"><b class="vp">◀</b><span></span><b class="vn">▶</b></span></div>' +
        '<div class="mp-body"><div class="mp-stage"><canvas class="mp-cv"></canvas><div class="mp-pane"></div></div><div class="mp-pl"><div class="mp-plh"><span>正在播放列表</span><b class="mp-pls">▼</b></div><div class="mp-pll"></div><div class="mp-plt"></div></div></div>' +
        '<div class="mp-ctl"><div class="mp-seek"><div class="mp-sf"></div><div class="mp-sk"></div></div><div class="mp-row">' +
        '<button class="mp-b big play" title="播放"></button><button class="mp-b stop" title="停止"></button><button class="mp-b prev" title="上一个"></button><button class="mp-b next" title="下一个"></button>' +
        '<button class="mp-b mute" title="静音"></button><div class="mp-vol"><div class="mp-vf"></div><div class="mp-vk"></div></div>' +
        '<div class="mp-info"><span class="mp-st">已停止</span><span class="mp-time">00:00</span></div></div></div></div></div>';
      const $ = s => q(s, body);
      const cv = $('.mp-cv'), g = cv.getContext('2d');
      api.menubar([
        { label: '文件(&F)', items: [{ label: '打开(&O)...', key: 'Ctrl+O', action: openFile }, { label: '打开 URL(&U)...', disabled: true }, '-', { label: '关闭(&C)', action: () => api.close() }] },
        { label: '查看(&V)', items: () => [{ label: '完整模式(&F)', radio: true }, { label: '外观模式(&S)', disabled: true }, '-', { label: '正在播放(&N)', action: () => setTab('now') }, { label: '媒体库(&L)', action: () => setTab('lib') }, '-', { label: '可视化效果(&V)', sub: VIS.map((v, i) => ({ label: v[0], radio: vis === i, action: () => { vis = i; api.store.set('vis', i); paintVisName(); } })) }] },
        { label: '播放(&P)', items: () => [{ label: playing ? '暂停(&P)' : '播放(&P)', key: 'Ctrl+P', action: toggle }, { label: '停止(&S)', key: 'Ctrl+S', action: stop }, '-', { label: '上一个(&V)', key: 'Ctrl+B', action: prev }, { label: '下一个(&N)', key: 'Ctrl+F', action: next }, '-', { label: '无序播放(&H)', checked: shuffle, action: () => { shuffle = !shuffle; } }, { label: '重复(&R)', checked: repeat, action: () => { repeat = !repeat; } }, '-', { label: '音量(&O)', sub: [{ label: '增大(&U)', action: () => setVol(vol + 10) }, { label: '减小(&D)', action: () => setVol(vol - 10) }, { label: '静音(&M)', checked: muted, action: toggleMute }] }] },
        { label: '工具(&T)', items: [{ label: '搜索媒体文件(&F)...', action: () => { scanLibrary(); setTab('lib'); } }, '-', { label: '选项(&O)...', action: () => api.msgbox({ icon: 'info', text: '播放机设置: 自动检查更新 —— 离线\n隐私: 不向 Internet 发送任何信息' }) }] },
        { label: '帮助(&H)', items: [{ label: 'Windows Media Player 帮助(&H)', action: () => S.launch('help', { topic: 'wmp' }) }, '-', { label: '关于 Windows Media Player(&A)', action: () => api.about({ app: 'Windows Media Player', icon: 'wmp' }) }] }
      ]);
      /* ---------- 曲目 ---------- */
      function load(p) {
        try {
          const d = fs.read(p); const spec = JSON.parse(d);
          if (!spec.ossimSynth) throw 0;
          return { path: p, title: spec.title || fs.basename(p), artist: spec.artist || '未知艺术家', album: spec.album || '未知唱片集', spec, parsed: parseSong(spec) };
        } catch (e) { return { path: p, title: S.displayName(p), artist: '', album: '', bad: true, parsed: { dur: 0 } }; }
      }
      function scanLibrary() { const out = []; fs.walk(S.paths.music, st => { if (!st.isDir && /^(wma|mp3|wav|mid)$/.test(st.ext)) out.push(st.path); }); try { fs.walk(S.paths.shared, st => { if (!st.isDir && /^(wma|mp3|wav)$/.test(st.ext)) out.push(st.path); }); } catch (e) {} return out; }
      function setList(paths, start) { list = paths.map(load); paintList(); if (list.length) playIdx(start || 0); }
      function paintList() {
        $('.mp-pll').innerHTML = list.map((s, i) => '<div class="mp-it' + (i === idx ? ' cur' : '') + '" data-i="' + i + '"><span>' + esc(s.title) + '</span><b>' + (s.bad ? '' : fmtT(s.parsed.dur)) + '</b></div>').join('');
        $('.mp-plt').textContent = '总时间: ' + fmtT(list.reduce((a, s) => a + s.parsed.dur, 0));
      }
      $('.mp-pll').addEventListener('dblclick', e => { const it = e.target.closest('.mp-it'); if (it) playIdx(+it.getAttribute('data-i')); });
      $('.mp-pll').addEventListener('click', e => { const it = e.target.closest('.mp-it'); qa('.mp-it', body).forEach(x => x.classList.toggle('sel', x === it)); });
      $('.mp-pls').addEventListener('click', e => api.menu([{ label: '示例音乐', action: () => setList(scanLibrary()) }, '-', { label: '无序播放', checked: shuffle, action: () => { shuffle = !shuffle; } }, { label: '重复', checked: repeat, action: () => { repeat = !repeat; } }, '-', { label: '清除列表', action: () => { stop(); list = []; idx = -1; paintList(); } }], { anchor: e.currentTarget }));
      /* ---------- 音频 ---------- */
      function ensureCtx() {
        if (actx) return actx;
        try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
        master = actx.createGain(); analyser = actx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.75;
        master.connect(analyser); analyser.connect(actx.destination);
        applyVol();
        return actx;
      }
      function applyVol() { if (master) master.gain.value = muted ? 0 : (vol / 100) * S.vol() * 0.5; }
      function schedule(from) {
        const a = ensureCtx(); if (!a || !song) return;
        killNodes();
        const t0 = a.currentTime + 0.05;
        startAt = t0 - from;
        song.parsed.notes.forEach(n => {
          if (n.t + n.len < from || !n.f) return;
          const st = Math.max(0, n.t - from) + t0;
          const o = a.createOscillator(), gn = a.createGain();
          o.type = n.v ? 'sine' : song.parsed.wave; o.frequency.value = n.f;
          const pk = n.v ? 0.22 : 0.32, d = Math.min(n.len * 0.95, n.len - 0.01);
          gn.gain.setValueAtTime(0, st); gn.gain.linearRampToValueAtTime(pk, st + 0.015); gn.gain.exponentialRampToValueAtTime(pk * 0.4, st + Math.max(0.03, d * 0.6)); gn.gain.linearRampToValueAtTime(0.0001, st + d);
          o.connect(gn); gn.connect(master); o.start(st); o.stop(st + d + 0.05);
          nodes.push(o);
        });
      }
      function killNodes() { nodes.forEach(o => { try { o.stop(); } catch (e) {} }); nodes = []; }
      function pos() { return playing && actx ? Math.max(0, actx.currentTime - startAt) : offset; }
      function playIdx(i) {
        if (i < 0 || i >= list.length) return;
        idx = i; song = list[i]; offset = 0;
        paintList();
        if (song.bad) { stop(); api.msgbox({ icon: 'error', text: 'Windows Media Player 无法播放该文件。\n\n播放机可能不支持该文件类型，或者不支持用于压缩该文件的编解码器。' }); return; }
        play();
      }
      function play() {
        if (!song) { if (list.length) playIdx(0); return; }
        const a = ensureCtx(); if (!a) return;
        if (a.state === 'suspended') a.resume();
        schedule(offset); playing = true; paintCtl();
      }
      function pause() { offset = pos(); killNodes(); playing = false; paintCtl(); }
      function stop() { killNodes(); playing = false; offset = 0; paintCtl(); }
      function toggle() { playing ? pause() : play(); }
      function next() { if (!list.length) return; playIdx(shuffle ? Math.floor(Math.random() * list.length) : (idx + 1) % list.length); }
      function prev() { if (!list.length) return; if (pos() > 3) { offset = 0; if (playing) schedule(0); return; } playIdx((idx - 1 + list.length) % list.length); }
      function setVol(v, live) { vol = Math.max(0, Math.min(100, v)); if (!live) api.store.set('vol', vol); applyVol(); paintCtl(); }
      function toggleMute() { muted = !muted; applyVol(); paintCtl(); }
      function paintCtl() {
        $('.mp-b.play').classList.toggle('pause', playing);
        $('.mp-b.mute').classList.toggle('on', muted);
        $('.mp-vf').style.width = vol + '%'; $('.mp-vk').style.left = vol + '%';
        $('.mp-title').textContent = song ? song.title + (song.artist ? ' - ' + song.artist : '') : 'Windows Media Player';
        $('.mp-st').textContent = playing ? '正在播放: ' + (song ? song.title : '') : song && offset > 0 ? '已暂停' : '已停止';
        api.setTitle(song && playing ? song.title + ' - Windows Media Player' : 'Windows Media Player');
      }
      /* 进度/音量拖动 */
      /* 拖动中只改显示（进度预览 / 增益），松手才重新排音符、写存储——每次 pointermove 都重排几百个振荡器会卡 */
      function slider(el, fn, end) {
        el.style.touchAction = 'none';
        el.addEventListener('pointerdown', e => {
          if (e.button) return;
          const at = ev => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); };
          let last = at(e); fn(last);
          try { el.setPointerCapture(e.pointerId); } catch (x) {}
          const mv = ev => { last = at(ev); fn(last); };
          const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (end) end(last); };
          el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
          e.preventDefault();
        });
      }
      slider($('.mp-seek'), f => { if (!song || song.bad) return; seekPrev = f * song.parsed.dur; }, f => { if (seekPrev == null) return; seekPrev = null; offset = f * song.parsed.dur; if (playing) schedule(offset); });
      slider($('.mp-vol'), f => setVol(Math.round(f * 100), true), () => api.store.set('vol', vol));
      $('.mp-b.play').addEventListener('click', toggle); $('.mp-b.stop').addEventListener('click', stop);
      $('.mp-b.next').addEventListener('click', next); $('.mp-b.prev').addEventListener('click', prev); $('.mp-b.mute').addEventListener('click', toggleMute);
      async function openFile() { const p = await api.fileDialog({ title: '打开', dir: S.paths.music, filters: [{ label: '媒体文件(所有类型)', ext: ['wma', 'mp3', 'wav', 'mid', 'wmv', 'avi'] }, { label: '所有文件 (*.*)', ext: ['*'] }] }); if (p) setList([p]); }
      /* ---------- 页面（媒体库等） ---------- */
      function setTab(t) {
        tab = t;
        qa('.mp-tab', body).forEach(x => x.classList.toggle('sel', x.getAttribute('data-t') === t));
        const pane = $('.mp-pane');
        pane.style.display = t === 'now' ? 'none' : '';
        cv.style.display = t === 'now' ? '' : 'none';
        if (t === 'lib') {
          const songs = scanLibrary().map(load);
          pane.innerHTML = '<div class="mp-libh">媒体库 · 所有音乐</div><div class="mp-lib"><div class="r h"><span>标题</span><span>艺术家</span><span>唱片集</span><span>长度</span></div>' +
            songs.map((s, i) => '<div class="r" data-i="' + i + '"><span>' + esc(s.title) + '</span><span>' + esc(s.artist) + '</span><span>' + esc(s.album) + '</span><span>' + fmtT(s.parsed.dur) + '</span></div>').join('') + '</div>';
          q('.mp-lib', pane).addEventListener('dblclick', e => { const r = e.target.closest('.r[data-i]'); if (!r) return; setList(songs.map(s => s.path), +r.getAttribute('data-i')); setTab('now'); });
        } else if (t === 'guide') pane.innerHTML = '<div class="mp-msg"><h2>媒体指南</h2>无法连接到 WindowsMedia.com。<br>此计算机处于离线模拟状态。<br><br><a data-g>在 Internet Explorer 中打开内置的媒体指南</a></div>';
        else if (t === 'rip') pane.innerHTML = '<div class="mp-msg"><h2>从 CD 翻录</h2>' + NS.ico('cddrive', 48) + '<br><br>请在 DVD 驱动器 (E:) 中插入音频 CD。</div>';
        else if (t === 'radio') pane.innerHTML = '<div class="mp-msg"><h2>收音机调谐器</h2>无法载入电台列表（离线）。</div>';
        else if (t === 'burn') pane.innerHTML = '<div class="mp-msg"><h2>复制到 CD 或设备</h2>没有找到可写入的 CD 驱动器或便携设备。</div>';
        else if (t === 'svc') pane.innerHTML = '<div class="mp-msg"><h2>高级服务</h2>没有可用的服务。</div>';
        const gl = q('[data-g]', pane); if (gl) gl.addEventListener('click', () => S.launch('iexplore', { url: 'ossim://media' }));
      }
      qa('.mp-tab', body).forEach(t => t.addEventListener('click', () => setTab(t.getAttribute('data-t'))));
      function paintVisName() { q('.mp-visn span', body).textContent = VIS[vis][0]; }
      $('.vp').addEventListener('click', () => { vis = (vis + VIS.length - 1) % VIS.length; api.store.set('vis', vis); paintVisName(); });
      $('.vn').addEventListener('click', () => { vis = (vis + 1) % VIS.length; api.store.set('vis', vis); paintVisName(); });
      /* ---------- 可视化 ---------- */
      const fbuf = new Uint8Array(256), wbuf = new Uint8Array(512), peaks = new Float32Array(64);
      let raf = 0, ph = 0;
      function frame() {
        raf = requestAnimationFrame(frame);
        if (!body.isConnected) return;
        const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        ph += 0.016;
        if (analyser && playing) { analyser.getByteFrequencyData(fbuf); analyser.getByteTimeDomainData(wbuf); }
        else { for (let i = 0; i < 256; i++) fbuf[i] = Math.max(0, (Math.sin(ph * 2 + i * 0.15) * 0.5 + 0.5) * 60 * Math.exp(-i / 60)); for (let i = 0; i < 512; i++) wbuf[i] = 128 + Math.sin(ph * 4 + i * 0.05) * 6; }
        const kind = VIS[vis][1];
        if (kind === 'bars') {
          g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
          const n = 48, bw = W / n;
          for (let i = 0; i < n; i++) {
            const v = fbuf[Math.floor(i * 2.2)] / 255, bh = v * H * 0.9;
            const grd = g.createLinearGradient(0, H, 0, H - H * 0.9); grd.addColorStop(0, '#1a6cff'); grd.addColorStop(0.6, '#38e0ff'); grd.addColorStop(1, '#ffffff');
            g.fillStyle = grd; g.fillRect(i * bw + 1, H - bh, bw - 2, bh);
            peaks[i] = Math.max(peaks[i] - H * 0.006, bh);
            g.fillStyle = '#ffd040'; g.fillRect(i * bw + 1, H - peaks[i] - 3, bw - 2, 2);
          }
        } else if (kind === 'scope') {
          g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H);
          g.strokeStyle = '#40ff60'; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i < 512; i++) { const x = i / 511 * W, y = H / 2 + (wbuf[i] - 128) / 128 * H * 0.45; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        } else if (kind === 'swirl') {
          g.fillStyle = 'rgba(0,0,10,.12)'; g.fillRect(0, 0, W, H);
          let e = 0; for (let i = 0; i < 64; i++) e += fbuf[i]; e /= 64 * 255;
          for (let k = 0; k < 6; k++) {
            const a = ph * (1.2 + k * 0.3) + k, r = (0.15 + e * 0.6) * Math.min(W, H) * (0.4 + k * 0.1);
            const x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a * 1.3) * r * 0.7;
            const grd = g.createRadialGradient(x, y, 0, x, y, 30 + e * 60);
            grd.addColorStop(0, 'hsla(' + ((ph * 40 + k * 60) % 360) + ',100%,65%,.9)'); grd.addColorStop(1, 'hsla(0,0%,0%,0)');
            g.fillStyle = grd; g.beginPath(); g.arc(x, y, 30 + e * 60, 0, Math.PI * 2); g.fill();
          }
        } else {
          g.save(); g.globalAlpha = 0.92; g.translate(W / 2, H / 2); g.rotate(0.02); g.scale(1.03, 1.03); g.drawImage(cv, -W / 2, -H / 2); g.restore();
          g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, W, H);
          g.strokeStyle = 'hsl(' + ((ph * 60) % 360) + ',100%,60%)'; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i < 128; i++) { const a = i / 128 * Math.PI * 2, r = Math.min(W, H) * 0.15 + (wbuf[i * 4] - 128) / 128 * 60; const x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.closePath(); g.stroke();
        }
        // 进度
        if (song && !song.bad) {
          const p = Math.min(seekPrev != null ? seekPrev : pos(), song.parsed.dur), f = p / song.parsed.dur;
          $('.mp-sf').style.width = f * 100 + '%'; $('.mp-sk').style.left = f * 100 + '%';
          $('.mp-time').textContent = fmtT(p) + ' / ' + fmtT(song.parsed.dur);
          if (playing && seekPrev == null && p >= song.parsed.dur - 0.05) { playing = false; offset = 0; if (repeat || idx < list.length - 1) next(); else { stop(); } }
        }
      }
      raf = requestAnimationFrame(frame);
      api.cleanup(() => { cancelAnimationFrame(raf); killNodes(); if (actx) actx.close().catch(() => {}); });
      const offS = S.em.on('settings', k => { if (k === 'volume' || k === 'muted') applyVol(); }); api.cleanup(offS);
      api.win.data.reuse = a => { if (a.path) setList([a.path]); else if (a.playlist) setList(a.playlist); };
      paintVisName(); setTab('now'); paintCtl();
      const a = api.args;
      if (a.path) setList([a.path]); else if (a.playlist && a.playlist.length) setList(a.playlist);
      else { list = scanLibrary().map(load); paintList(); }
    }
  };
})();
