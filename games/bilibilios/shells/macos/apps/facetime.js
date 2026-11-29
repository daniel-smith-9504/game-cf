/* ===========================================================
   macOS 应用 · FaceTime 通话（起始：新建 FaceTime / 创建链接、最近通话；右侧本机摄像头预览；
   通话界面：对方自绘头像 + 渐变"画面"、本机小窗（getUserMedia，失败用占位）、静音/摄像头/结束）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid, fmtDate, pad } = OSSim.u;
  const DAY = 864e5;
  const GRAD = [['#f7797d', '#fbd786'], ['#6dd5ed', '#2193b0'], ['#a18cd1', '#fbc2eb'], ['#43cea2', '#185a9d'], ['#ff9a8b', '#ff6a88'], ['#5ee7df', '#b490ca']];

  function seed(P) {
    const now = Date.now(), all = P.all(), by = n => (all.find(c => c.name === n) || all[0]).id;
    return [{ id: uid('f'), cid: by('妈妈'), video: true, out: false, t: now - 3 * 3600e3, dur: 754 }, { id: uid('f'), cid: by('王小明'), video: false, out: true, t: now - DAY - 2 * 3600e3, dur: 128 },
      { id: uid('f'), cid: by('陈静'), video: true, out: true, t: now - 2 * DAY, dur: 0, missed: true }, { id: uid('f'), cid: by('Emma Wilson'), video: true, out: false, t: now - 4 * DAY, dur: 1802 }];
  }
  const when = t => { const s = new Date(); s.setHours(0, 0, 0, 0); return t >= s.getTime() ? fmtDate(new Date(t), 'HH:mm') : t >= s.getTime() - DAY ? '昨天' : t >= s.getTime() - 6 * DAY ? OSSim.u.WD_L[new Date(t).getDay()] : fmtDate(new Date(t), 'YYYY/M/D'); };

  NS.defineApp({
    id: 'facetime', name: 'FaceTime 通话', icon: 'facetime', bundle: 'FaceTime 通话.app', procName: 'FaceTime', keywords: 'facetime 视频通话 电话',
    titlebar: 'toolbar', sidebar: 320, w: 980, h: 640, minW: 700, minH: 440, single: true, cls: 'ft-win',
    about: { version: '5.0', build: '2030.200.3' },
    menus(api, S) {
      const F = api.ft, has = !!(F && api.win);
      return [{ title: '文件', items: [{ label: '新建 FaceTime 通话', key: '⌘N', disabled: !has, action: () => F.newCall() }, { label: '创建链接', disabled: !has, action: () => F.link() }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] }, S.stdEditMenu(),
        { title: '视频', items: [{ label: '静音', key: '⇧⌘M', checked: has && F.muted, disabled: !has || !F.call, action: () => F.toggle('mute') }, { label: '关闭摄像头', checked: has && F.camOff, disabled: !has, action: () => F.toggle('cam') }, '-', { label: '结束通话', key: '⌘W', disabled: !has || !F.call, action: () => F.end() }] }];
    },
    render(body, api) {
      const S = api.shell, P = NS.people(S), store = api.store;
      let recents = store.get('recents', null); if (!recents) { recents = seed(P); store.set('recents', recents); }
      const F = api.ft = { call: null, muted: false, camOff: false, stream: null };
      api.toolbar.innerHTML = '<span class="mx-spacer"></span>';
      body.innerHTML = '<div class="mx-sidebar ft-sb"><div class="ft-actions"><button class="ft-link" data-a="link">' + S.A.glyph('share', { size: 16 }) + '创建链接</button><button class="ft-new" data-a="new">' + S.A.glyph('video', { size: 16 }) + '新建 FaceTime</button></div><div class="ft-rec"></div></div>' +
        '<div class="mx-main ft-main"><video class="ft-self-big" autoplay muted playsinline></video><div class="ft-ph"><div class="ft-ph-av"></div><span>摄像头已关闭</span><button class="mx-btn" data-a="cam">打开摄像头</button></div></div>' +
        '<div class="ft-callwrap"></div>';
      const rec = body.querySelector('.ft-rec'), wrap = body.querySelector('.ft-callwrap'), bigVid = body.querySelector('.ft-self-big'), ph = body.querySelector('.ft-ph');
      ph.querySelector('.ft-ph-av').innerHTML = S.A.avatar({ size: 120, name: S.settings.userName });

      function renderRec() {
        rec.innerHTML = '<div class="ft-sec">最近通话</div>' + recents.slice().sort((a, b) => b.t - a.t).map(r => { const c = P.get(r.cid);
          return '<div class="ft-r' + (r.missed ? ' ft-missed' : '') + '" data-r="' + r.id + '">' + P.avatar(c, 40) + '<div class="ft-rt"><b>' + esc(c ? c.name : '未知') + '</b><span>' + S.A.glyph(r.video ? 'video' : 'phone', { size: 11 }) + ' FaceTime ' + (r.video ? '视频' : '音频') + (r.out ? ' · 呼出' : r.missed ? ' · 未接' : ' · 呼入') + '</span></div><em>' + when(r.t) + '</em><button class="ft-info" data-info="' + r.cid + '">' + NS.symSvg('info', 16) + '</button></div>'; }).join('');
      }
      /* 本机摄像头 */
      async function cam(on) {
        if (!on) { if (F.stream) { F.stream.getTracks().forEach(t => t.stop()); F.stream = null; } bigVid.srcObject = null; return false; }
        if (F.stream) return true;
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no media');
          F.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 400 }, audio: false });
          bigVid.srcObject = F.stream; return true;
        } catch (e) { F.camErr = true; return false; }
      }
      async function preview() {
        const ok = !F.camOff && await cam(true);
        body.querySelector('.ft-main').classList.toggle('ft-live', !!ok);
        ph.querySelector('span').textContent = F.camErr ? '无法使用摄像头（未授权或没有设备）' : '摄像头已关闭';
      }
      api.cleanup(() => cam(false));

      /* 通话 */
      F.start = async function (cid, audio) {
        const c = P.get(cid); if (!c) return;
        const gi = (c.color || 0) % GRAD.length;
        F.call = { cid, t0: 0, audio: !!audio };
        wrap.innerHTML = '<div class="ft-call' + (audio ? ' ft-audio' : '') + '" style="--g1:' + GRAD[gi][0] + ';--g2:' + GRAD[gi][1] + '"><div class="ft-remote"><div class="ft-blob ft-b1"></div><div class="ft-blob ft-b2"></div><div class="ft-rav">' + P.avatar(c, 150) + '</div></div>' +
          '<div class="ft-top"><b>' + esc(c.name) + '</b><span class="ft-state">正在呼叫…</span></div>' +
          '<div class="ft-pip"><video autoplay muted playsinline></video><div class="ft-pip-ph">' + S.A.avatar({ size: 54, name: S.settings.userName }) + '</div></div>' +
          '<div class="ft-bar"><button data-c="sb" title="边栏">' + NS.symSvg('sidebar-left', 18) + '</button><button data-c="mute" title="静音">' + S.A.glyph('mic', { size: 18 }) + '</button><button data-c="cam" title="摄像头">' + S.A.glyph('video', { size: 18 }) + '</button><button data-c="share" title="共享屏幕">' + S.A.glyph('screen-mirroring', { size: 18 }) + '</button><button class="ft-end" data-c="end" title="结束">' + S.A.glyph('xmark', { size: 18 }) + '</button></div></div>';
        body.classList.add('ft-in-call');
        const ok = !F.camOff && await cam(true);
        const pv = wrap.querySelector('.ft-pip video');
        if (ok) { pv.srcObject = F.stream; wrap.querySelector('.ft-pip').classList.add('ft-live'); }
        api.refreshMenus();
        F.timer1 = setTimeout(() => {
          if (!F.call) return;
          F.call.t0 = Date.now();
          wrap.querySelector('.ft-call').classList.add('ft-connected');
          tick();
        }, 2200);
      };
      function tick() {
        if (!F.call || !F.call.t0) return;
        const s = Math.floor((Date.now() - F.call.t0) / 1000), st = wrap.querySelector('.ft-state');
        if (st) st.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
      }
      api.interval(tick, 1000);
      F.end = function () {
        if (!F.call) return;
        clearTimeout(F.timer1);
        const dur = F.call.t0 ? Math.floor((Date.now() - F.call.t0) / 1000) : 0;
        recents.push({ id: uid('f'), cid: F.call.cid, video: !F.call.audio, out: true, t: Date.now(), dur, missed: !dur });
        store.set('recents', recents);
        F.call = null;
        const el = wrap.querySelector('.ft-call'); if (el) { el.classList.add('ft-ending'); setTimeout(() => { wrap.innerHTML = ''; }, 300); }
        body.classList.remove('ft-in-call');
        renderRec(); preview(); api.refreshMenus();
      };
      F.toggle = function (k) {
        if (k === 'mute') { F.muted = !F.muted; const b = wrap.querySelector('[data-c="mute"]'); if (b) { b.classList.toggle('ft-on', F.muted); b.innerHTML = S.A.glyph(F.muted ? 'speaker-mute' : 'mic', { size: 18 }); } }
        if (k === 'cam') {
          F.camOff = !F.camOff;
          const b = wrap.querySelector('[data-c="cam"]'); if (b) b.classList.toggle('ft-on', F.camOff);
          const pip = wrap.querySelector('.ft-pip');
          if (F.camOff) { cam(false); if (pip) pip.classList.remove('ft-live'); preview(); }
          else cam(true).then(ok => { const v = wrap.querySelector('.ft-pip video'); if (ok && v) { v.srcObject = F.stream; pip.classList.add('ft-live'); } preview(); });
        }
        api.refreshMenus();
      };
      F.newCall = function () {
        const sh = api.sheet('<div class="mx-sheet-pad ft-newcall"><b>新建 FaceTime 通话</b><input class="mx-field" placeholder="输入姓名、电子邮件或号码"><div class="ft-sugg"></div></div><div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button><button class="mx-btn" data-x="audio">' + S.A.glyph('phone', { size: 13 }) + ' 音频</button><button class="mx-btn mx-primary" data-x="video">' + S.A.glyph('video', { size: 13 }) + ' FaceTime</button></div>', { width: 420 });
        const inp = sh.el.querySelector('input'), sugg = sh.el.querySelector('.ft-sugg');
        let chosen = null;
        const paint = () => { const r = inp.value.trim() ? P.find(inp.value) : P.all().slice(0, 5); sugg.innerHTML = r.slice(0, 6).map(c => '<div class="' + (chosen === c.id ? 'mx-sel' : '') + '" data-c="' + c.id + '">' + P.avatar(c, 28) + '<b>' + esc(c.name) + '</b><span>' + esc((c.phones[0] || [, ''])[1]) + '</span></div>').join(''); };
        inp.addEventListener('input', () => { chosen = null; paint(); });
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go('video'); });
        sugg.addEventListener('click', e => { const it = e.target.closest('[data-c]'); if (it) { chosen = it.dataset.c; inp.value = P.get(chosen).name; paint(); } });
        sh.el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === '0') sh.close(); else go(b.dataset.x); });
        function go(kind) { const id = chosen || (P.find(inp.value)[0] || {}).id; if (!id) { inp.focus(); return; } sh.close(); F.start(id, kind === 'audio'); }
        paint(); setTimeout(() => inp.focus(), 250);
      };
      F.link = () => { const l = 'https://facetime.example.com/join#v=1&p=' + Math.random().toString(36).slice(2, 12); S.setTextClip(l); S.notify({ app: 'facetime', title: '已拷贝链接', body: '可以把链接分享给任何人加入通话（复刻中仅演示）。' }); };

      body.addEventListener('click', e => {
        const a = e.target.closest('[data-a]');
        if (a) { if (a.dataset.a === 'new') F.newCall(); else if (a.dataset.a === 'link') F.link(); else if (a.dataset.a === 'cam') { F.camOff = false; F.camErr = false; preview(); } return; }
        const inf = e.target.closest('[data-info]'); if (inf) { S.openApp('contacts', { select: inf.dataset.info }); return; }
        const r = e.target.closest('[data-r]'); if (r) { const x = recents.find(q => q.id === r.dataset.r); if (x && !F.call) F.start(x.cid, !x.video); return; }
        const c = e.target.closest('[data-c]');
        if (c && c.closest('.ft-bar')) { const k = c.dataset.c; if (k === 'end') F.end(); else if (k === 'sb') body.classList.toggle('ft-sb-show'); else if (k === 'share') S.notify({ app: 'facetime', title: 'FaceTime 通话', body: '屏幕共享在复刻中不可用。' }); else F.toggle(k); }
      });
      body.addEventListener('contextmenu', e => {
        const r = e.target.closest('[data-r]'); if (!r) return; e.preventDefault();
        api.menu([{ label: '从"最近通话"中移除', action: () => { recents = recents.filter(q => q.id !== r.dataset.r); store.set('recents', recents); renderRec(); } }], S.evPos(e));
      });
      api.onClose(() => { if (F.call) F.end(); });
      api.onArgs(a => { if (a && a.call) F.start(a.call, a.audio); });
      api.sub('people', renderRec);
      renderRec();
      if (api.args && api.args.call) F.start(api.args.call, api.args.audio); else preview();
    }
  });
})();
