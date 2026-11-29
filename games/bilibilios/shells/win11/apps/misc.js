/* Win11 · 杂项：关于 Windows（winver）/ 媒体播放器 / 别名（control、snip） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;

  NS.defineApp({ id: 'control', name: '控制面板', icon: 'control', start: false, launch: (sys, a) => sys.launch('settings', a) });
  NS.defineApp({ id: 'snip', name: '截图工具', icon: 'snip', start: false, launch: (sys, a) => sys.launch('paint', a) });

  NS.defineApp({
    id: 'about', name: '关于 Windows', icon: 'winlogo', start: false, launch(sys) {
      return sys.dlg.dialog({
        title: '关于 Windows', w: 480, h: 360, task: true, app: 'about',
        render(b, w, done) {
          b.innerHTML = '<div class="w11-dlg"><div class="dm col" style="align-items:flex-start"><div style="display:flex;gap:14px;align-items:center">' + NS.icon('winlogo', 56) + '<b style="font-size:24px;font-weight:600">Windows 11</b></div>' +
            '<div style="line-height:22px">Microsoft Windows<br>版本 24H2（OS 内部版本 26100.2033）<br>此界面为复刻学习作品，与微软公司无关。<br><br>本产品的使用权属于：<b>' + esc(sys.userName()) + '</b></div></div><div class="db"><button class="w11-btn accent" data-ok>确定</button></div></div>';
          b.querySelector('[data-ok]').onclick = () => done(true);
        }
      });
    }
  });

  NS.defineApp({
    id: 'media', name: '媒体播放器', icon: 'media', w: 760, h: 480, minW: 400, minH: 240, start: false,
    title: a => (a.path ? a.path.split('\\').pop() : '媒体播放器'),
    render(body, api) {
      const sys = api.sys, p = api.args.path; let d = '';
      try { d = sys.fs.read(p); } catch (e) {}
      const isVid = /\.(mp4|webm|mkv|avi|wmv)$/i.test(p || '');
      if (!/^data:/.test(d)) { body.innerHTML = '<div class="md"><div class="md-n">此文件不包含可播放的媒体数据。</div></div>'; return; }
      /* 自绘控制条（不用原生 controls：触屏模式下原生进度条拖不动）；拖进度时直接改 currentTime，松手才恢复播放 */
      const st = api.store, fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
      body.innerHTML = '<div class="md md-p">' + (isVid ? '<video autoplay></video>' : '<div class="md-art">' + NS.gl('music', 64) + '<b>' + esc(p.split('\\').pop()) + '</b></div><audio autoplay></audio>') +
        '<div class="md-bar"><input type="range" class="w11-range md-seek" min="0" max="1000" value="0"><div class="md-row"><span class="md-t">0:00</span><button class="w11-ib md-play" data-tip="暂停 (空格)">' + NS.gl('pause', 18) + '</button><span class="md-d">0:00</span>' +
        '<span class="md-sp"></span><button class="w11-ib md-mute" data-tip="静音">' + NS.gl('vol-3', 16) + '</button><input type="range" class="w11-range md-vol" min="0" max="100" value="' + st.get('vol', 100) + '"></div></div></div>';
      const m = body.querySelector('video,audio'), seek = body.querySelector('.md-seek'), vol = body.querySelector('.md-vol'), play = body.querySelector('.md-play');
      m.src = d; m.volume = st.get('vol', 100) / 100;
      try { const out = sys.audio(); out.createMediaElementSource(m).connect(sys.audioOut()); } catch (e) { /* 已连接 */ }
      let scrub = false, wasPlaying = false;
      const icon = () => { play.innerHTML = NS.gl(m.paused ? 'play' : 'pause', 18); play.dataset.tip = m.paused ? '播放 (空格)' : '暂停 (空格)'; };
      const paint = () => { if (scrub || !m.duration) return; seek.value = Math.round(m.currentTime / m.duration * 1000); seek.style.setProperty('--p', seek.value / 10 + '%'); body.querySelector('.md-t').textContent = fmt(m.currentTime); };
      m.addEventListener('loadedmetadata', () => { body.querySelector('.md-d').textContent = fmt(m.duration); paint(); });
      m.addEventListener('timeupdate', paint); m.addEventListener('play', icon); m.addEventListener('pause', icon); m.addEventListener('ended', icon);
      play.onclick = () => { if (m.paused) m.play().catch(() => {}); else m.pause(); };
      seek.addEventListener('pointerdown', () => { scrub = true; wasPlaying = !m.paused; });
      seek.addEventListener('input', () => { scrub = true; if (m.duration) { m.currentTime = seek.value / 1000 * m.duration; body.querySelector('.md-t').textContent = fmt(m.currentTime); } });
      seek.addEventListener('change', () => { scrub = false; if (wasPlaying && m.paused) m.play().catch(() => {}); paint(); });
      vol.addEventListener('input', () => { m.volume = vol.value / 100; m.muted = false; });          // 拖动中只改音量
      vol.addEventListener('change', () => st.set('vol', +vol.value));                                // 松手再存
      body.querySelector('.md-mute').onclick = e => { m.muted = !m.muted; e.currentTarget.innerHTML = NS.gl(m.muted ? 'mute' : 'vol-3', 16); };
      api.win.el.addEventListener('keydown', e => { if (e.key === ' ' && e.target.tagName !== 'INPUT') { e.preventDefault(); play.click(); } });
      api.onClose(() => { try { m.pause(); m.removeAttribute('src'); m.load(); } catch (e) {} });
    }
  });
})();
