/* ===========================================================
   Android · 录音机（Pixel 录音机风格：实时波形、模拟转写、保存到 Recordings、回放）
   不调用麦克风：波形为模拟数据
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, pad, fmtDate } = OSSim.u;
  const LINES = ['大家好，今天我们简单回顾一下这周的进度。', '主屏幕和通知栏已经基本完成了。', '接下来要做最近任务界面和返回手势的动画。', '深色主题下有几个颜色对比度需要再调整。', '下周三之前把应用都过一遍。', '好的，那今天就先到这里，谢谢大家。'];
  const fmt = s => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));

  NS.defineApp({
    id: 'recorder', name: '录音机', py: 'luyinji', icon: 'recorder', small: 'graphic_eq',
    render(view, api) {
      const { sys, ui, ic } = api;
      let recs = api.store.get('recs', null) || [
        { id: 'r1', name: '周会', t: Date.now() - 864e5 * 2, dur: 184, loc: '上海市', words: LINES.slice(0, 5) },
        { id: 'r2', name: '吉他练习', t: Date.now() - 864e5 * 6, dur: 75, loc: '家', words: ['（音乐）'] }
      ];
      const save = () => api.store.set('recs', recs);
      const st = api.stack(view);
      const home = ui.page({ title: '录音机', back: false, cls: 'rc-home', actions: [{ id: 'search', icon: 'search' }, { id: 'more', icon: 'more_vert' }], onAction: (a, el) => { if (a === 'more') api.menu(el, [{ label: '设置' }, { label: '帮助' }]); else api.toast('按名称或转写内容搜索'); } });
      home.content.innerHTML = '<div class="rc-list"></div><div style="height:140px"></div>';
      home.appendChild(h('<div class="rc-bot"><button class="rc-big rp" title="录音"><i></i></button></div>'));
      const list = q('.rc-list', home);
      function wave(seed, n) { const r = OSSim.u.rng(seed); return Array.from({ length: n }, () => '<i style="height:' + (12 + r() * 88) + '%"></i>').join(''); }
      function draw() {
        list.innerHTML = recs.length ? recs.sort((a, b) => b.t - a.t).map(r => '<div class="rc-item rp" data-id="' + r.id + '"><div class="ri-t"><b>' + esc(r.name) + '</b><span>' + fmtDate(new Date(r.t), 'M月D日 HH:mm') + ' · ' + esc(r.loc || '') + '</span></div><div class="ri-w">' + wave(r.t % 997, 40) + '</div><span class="ri-d tnum">' + fmt(r.dur) + '</span></div>').join('') : '<div class="st-empty">' + ic('mic', 's48') + '<div>点按下方按钮开始录音</div></div>';
      }
      draw();
      list.addEventListener('click', e => { const it = e.target.closest('.rc-item'); if (it) st.push(player(recs.find(r => r.id === it.dataset.id))); });
      q('.rc-big', home).addEventListener('click', () => st.push(recorder()));
      st.push(home);

      function recorder() {
        const p = ui.page({ title: '', cls: 'rc-rec' });
        p.content.innerHTML = '<div class="rr-tabs"><button class="on" data-v="a">音频</button><button data-v="t">转写</button></div><div class="rr-time tnum">00:00</div><div class="rr-loc">' + ic('location', 's16') + '上海市</div>' +
          '<div class="rr-wave"><div class="rr-bars"></div><div class="rr-line"></div></div><div class="rr-tr"></div>';
        p.appendChild(h('<div class="rr-ctl"><button class="m-btn text rp" data-c="del">删除</button><button class="rc-big on rp" data-c="pause"><i></i></button><button class="m-btn tonal rp" data-c="save">保存</button></div>'));
        api.task.keepAwake = true;
        let sec = 0, running = true, words = [], wi = 0, li = 0;
        const bars = q('.rr-bars', p), tr = q('.rr-tr', p);
        sys.recording = true; sys.renderSB();
        const nid = sys.notify({ key: 'rec-on', app: 'recorder', title: '正在录音', text: '点按即可返回录音机', ongoing: true, silent: true });
        const it = setInterval(() => {
          if (!running) return;
          sec += .1;
          q('.rr-time', p).textContent = fmt(sec);
          const amp = Math.max(.06, Math.abs(Math.sin(sec * 3.1) * .6 + Math.sin(sec * 7.3) * .3 + (Math.random() - .5) * .5));
          const b = document.createElement('i'); b.style.height = Math.min(100, amp * 100) + '%'; bars.appendChild(b);
          if (bars.children.length > 160) bars.firstChild.remove();
          // 模拟转写：逐字出现
          if (Math.round(sec * 10) % 3 === 0 && li < LINES.length) {
            const line = LINES[li];
            if (!words[li]) words[li] = '';
            words[li] = line.slice(0, words[li].length + 1);
            if (words[li].length >= line.length) li++;
            tr.innerHTML = words.map(w => '<p>' + esc(w) + '</p>').join('');
          }
        }, 100);
        function stop() { clearInterval(it); sys.recording = false; sys.renderSB(); sys.unnotify('rec-on'); api.task.keepAwake = false; }
        p.addEventListener('click', e => {
          const t = e.target.closest('.rr-tabs button'); if (t) { qa('.rr-tabs button', p).forEach(x => x.classList.toggle('on', x === t)); p.classList.toggle('show-tr', t.dataset.v === 't'); return; }
          const c = e.target.closest('[data-c]'); if (!c) return;
          if (c.dataset.c === 'pause') { running = !running; c.classList.toggle('on', running); q('.rr-time', p).classList.toggle('blink', !running); }
          else if (c.dataset.c === 'del') api.dialog({ title: '要删除此录音吗？', actions: [{ label: '取消' }, { label: '删除', value: 1 }] }).then(v => { if (v) { stop(); st.pop(); } });
          else {
            running = false;
            const n = recs.length + 1;
            api.dialog({ title: '保存录音', html: '<label class="m-field"><input value="录音 ' + n + '" placeholder=" "><label>名称</label></label>', actions: [{ label: '取消', value: null }, { label: '保存', value: 'ok', onClick: d => { p._name = q('input', d).value.trim() || ('录音 ' + n); } }] }).then(v => {
              if (v !== 'ok') { running = true; return; }
              stop();
              const r = { id: 'r' + Date.now(), name: p._name, t: Date.now(), dur: Math.max(1, Math.round(sec)), loc: '上海市', words: words.slice() };
              recs.push(r); save();
              try { sys.fs.write('/storage/emulated/0/Recordings/' + r.name.replace(/[\\/:*?"<>|]/g, '_') + '.m4a', '', { parents: true, mime: 'audio/mp4' }); } catch (er) {}
              draw(); st.pop(); api.snack('已保存“' + r.name + '”');
            });
          }
        });
        p._onPop = () => { if (sys.recording) stop(); };
        api.on('destroy', stop);
        return p;
      }
      function player(r) {
        const p = ui.page({ title: r.name, cls: 'rc-play', actions: [{ id: 'share', icon: 'share' }, { id: 'del', icon: 'delete' }],
          onAction: a => { if (a === 'share') api.toast('分享音频/转写（模拟）'); else api.dialog({ title: '要删除“' + r.name + '”吗？', actions: [{ label: '取消' }, { label: '删除', value: 1 }] }).then(v => { if (v) { recs = recs.filter(x => x !== r); save(); draw(); st.pop(); } }); } });
        p.content.innerHTML = '<div class="rp-meta">' + fmtDate(new Date(r.t), 'YYYY年M月D日 HH:mm') + ' · ' + esc(r.loc || '') + '</div><div class="rp-wave">' + wave(r.t % 997, 70) + '<div class="rp-head"></div></div>' +
          '<div class="rp-time tnum"><span class="cur">00:00</span><span>' + fmt(r.dur) + '</span></div><div class="rp-tr">' + (r.words && r.words.length ? r.words.map(w => '<p>' + esc(w) + '</p>').join('') : '<p class="muted">没有转写内容</p>') + '</div>';
        p.appendChild(h('<div class="rr-ctl"><button class="m-icbtn rp" data-c="b10">' + ic('replay_10') + '</button><button class="rc-play-b rp" data-c="play">' + ic('play_arrow', 's36') + '</button><button class="m-icbtn rp" data-c="f10">' + ic('forward_10') + '</button></div>'));
        let pos = 0, playing = false, it = null;
        const upd = () => { q('.rp-head', p).style.left = (pos / r.dur * 100) + '%'; q('.rp-time .cur', p).textContent = fmt(pos); qa('.rp-wave i', p).forEach((b, i) => b.classList.toggle('on', i / 70 <= pos / r.dur)); };
        function toggle() {
          playing = !playing; q('[data-c="play"]', p).innerHTML = ic(playing ? 'pause' : 'play_arrow', 's36');
          clearInterval(it);
          if (playing) it = setInterval(() => { pos += .1; if (pos >= r.dur) { pos = r.dur; toggle(); } upd(); }, 100);
        }
        p.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (!c) return; if (c.dataset.c === 'play') toggle(); else { pos = Math.max(0, Math.min(r.dur, pos + (c.dataset.c === 'f10' ? 10 : -10))); upd(); } });
        p._onPop = () => clearInterval(it);
        api.on('destroy', () => clearInterval(it));
        upd();
        return p;
      }
    }
  });
})();
