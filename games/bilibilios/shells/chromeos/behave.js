/* ===========================================================
   ChromeOS · behave.js —— 让设置里的几个开关真正生效（原来只存了值、没有效果）：
     设备 > 自然滚动          滚轮方向反转（应用自己处理了滚轮的不动，比如图库缩放）
     设备 > 启用自动重复      关闭后，按住按键不再重复输入
     无障碍 > ChromeVox       点按/聚焦时朗读控件文字 + 橙色焦点框（只用本机语音，在线语音会联网，不用）
     隐私 > 唤醒时显示锁屏    快速设置电源菜单里的“睡眠”：黑屏，按任意键/点按唤醒；开着这个开关就先锁屏
     系统 > 登录后恢复应用    退出登录/关机/重启时记下打开的应用，下次登录按“每次询问/始终恢复/不恢复”处理
   在 shell.js 的子模块之后通过 NS.inits 初始化。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h } = OSSim.u;

  (NS.inits = NS.inits || []).push(function (S) {
    const ctx = S.ctx;

    /* ---------- 自然滚动 ---------- */
    ctx.listen(S.root, 'wheel', e => {
      if (!S.set.naturalScroll || e.defaultPrevented || e.ctrlKey || !S.session) return;
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      let el = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
      for (; el && el !== S.root; el = el.parentElement) {
        const cs = getComputedStyle(el);
        const canY = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
        const canX = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
        if ((e.deltaY && canY) || (e.deltaX && canX)) break;
      }
      if (!el || el === S.root) return;
      e.preventDefault();
      el.scrollBy(-e.deltaX * k, -e.deltaY * k);
    }, { passive: false });

    /* ---------- 按键自动重复 ---------- */
    ctx.listen(window, 'keydown', e => {
      if (e.repeat && S.session && S.set.keyRepeat === false) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);

    /* ---------- ChromeVox ---------- */
    let voxOn = false, ringEl = null, ringOld = '';
    const synth = window.speechSynthesis || null;
    const localVoice = () => { if (!synth) return null; const vs = synth.getVoices().filter(v => v.localService); return vs.find(v => /^zh/i.test(v.lang)) || vs[0] || null; };
    function say(t) {
      t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!t || !synth) return;
      const v = localVoice(); if (!v) return;
      try { synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.volume = Math.max(0.05, S.vol()); synth.speak(u); } catch (e) {}
    }
    function unring() { if (ringEl) { ringEl.style.outline = ringOld; ringEl.style.outlineOffset = ''; ringEl = null; } }
    function ring(el) { unring(); ringEl = el; ringOld = el.style.outline; el.style.outline = '3px solid #f29900'; el.style.outlineOffset = '2px'; }
    function labelOf(t) {
      const row = t.closest('.st-row,.qs-row');   // 设置/快速设置的一行：读标题 + 开关状态，框住整行
      if (row && !t.closest('button,select,.cr-slider')) {
        const s = row.querySelector('.cr-switch input'), b = row.querySelector('.st-tx b,.l b');
        return { el: row, text: (b || row).textContent + (s ? (s.checked ? '，已开启' : '，已关闭') : '') };
      }
      const el =t.closest('button,a,input,select,textarea,[role=menuitem],[role=dialog] .dl-t,.sh-app,.qs-tile,.cr-menu-item,.se-n,.fl-it,.fl-sd,.br-tab,.ln-app,[data-tip],[title]') || t;
      const v = el.getAttribute('aria-label') || el.getAttribute('data-tip') || el.getAttribute('title') ||
        (/^(INPUT|TEXTAREA)$/.test(el.tagName) ? (el.value || el.placeholder || '') + (el.tagName === 'INPUT' && el.type === 'checkbox' ? (el.checked ? '，已开启' : '，已关闭') : '，编辑框') : '') ||
        (el.tagName === 'SELECT' ? (el.options[el.selectedIndex] || {}).text + '，下拉列表' : '') || el.textContent;
      return { el, text: v };
    }
    const onAct = e => {
      if (!voxOn || !S.root.contains(e.target) || e.target === S.root) return;
      const r = labelOf(e.target); if (!r.text || !r.text.trim()) return;
      ring(r.el); say(r.text);
    };
    ctx.listen(S.root, 'focusin', onAct, true);
    ctx.listen(S.root, 'click', onAct, true);
    function syncVox(first) {
      const on = !!(S.set.a11y && S.set.a11y.vox);
      if (on === voxOn) return; voxOn = on;
      if (!on) { unring(); if (synth) synth.cancel(); if (!first) S.toast('ChromeVox 已关闭'); return; }
      if (!first) {
        const go = () => { if (localVoice()) say('ChromeVox 已开启。点按或用 Tab 键移动焦点，即可朗读。'); else S.toast('这台设备没有本机语音，ChromeVox 只显示焦点框', { icon: 'record_voice_over' }); };
        if (synth && !synth.getVoices().length && synth.addEventListener) { let done = false; const f = () => { if (done) return; done = true; go(); }; synth.addEventListener('voiceschanged', f, { once: true }); setTimeout(f, 800); } else go();
      }
    }
    S.on('set', k => { if (k === 'a11y') syncVox(); });
    S.on('session', on => { if (on) { voxOn = false; syncVox(true); } else { unring(); if (synth) synth.cancel(); } });
    ctx.cleanup && ctx.cleanup(() => { if (synth) synth.cancel(); });

    /* ---------- 睡眠 ---------- */
    let sleepEl = null;
    S.sleep = function () {
      if (!S.session || sleepEl) return;
      S.closeBubbles && S.closeBubbles(); S.overviewClose && S.overviewClose(true);
      if (S.set.lockOnSleep) S.lock();
      if (synth) synth.cancel();
      sleepEl = h('<div class="cr-sleep" style="position:absolute;inset:0;z-index:30000;background:#000;opacity:0;transition:opacity .35s;cursor:none"></div>');
      S.root.appendChild(sleepEl);
      requestAnimationFrame(() => { if (sleepEl) sleepEl.style.opacity = '1'; });
      const t0 = Date.now();
      const wake = e => {
        if (Date.now() - t0 < 700) return;   // 刚按下"睡眠"时的那次点按不算唤醒
        if (e && e.type === 'keydown') e.preventDefault();
        window.removeEventListener('keydown', wake, true); window.removeEventListener('pointerdown', wake, true);
        const el = sleepEl; sleepEl = null; if (!el) return;
        el.style.opacity = '0'; setTimeout(() => el.remove(), 360);
      };
      window.addEventListener('keydown', wake, true); window.addEventListener('pointerdown', wake, true);
      ctx.cleanup && ctx.cleanup(() => { window.removeEventListener('keydown', wake, true); window.removeEventListener('pointerdown', wake, true); });
    };

    /* ---------- 登录后恢复应用 ---------- */
    const KEY = 'lastApps';
    const openIds = () => S.wm.list().map(w => w.app).filter((id, i, a) => id && a.indexOf(id) === i && S.appDef(id));
    const remember = () => { if (S.session && !S.guest) { try { S.store.set(KEY, openIds()); } catch (e) {} } };
    const power0 = S.power, end0 = S.endSession, start0 = S.startSession;
    S.power = function (kind) { remember(); return power0.apply(this, arguments); };
    S.endSession = function () { remember(); return end0.apply(this, arguments); };
    S.startSession = function (guest) {
      const r = start0.apply(this, arguments);
      Promise.resolve(r).then(() => { if (!guest) setTimeout(offerRestore, 400); });
      return r;
    };
    function offerRestore() {
      if (!S.session || S.guest) return;
      const ids = (S.store.get(KEY, []) || []).filter(id => S.appDef(id) && !S.windowsOf(id).length);
      S.store.set(KEY, []);
      if (!ids.length || S.set.restoreApps === 'never') return;
      const run = () => ids.forEach((id, i) => setTimeout(() => S.launch(id), i * 120));
      if (S.set.restoreApps === 'always') { run(); return; }
      S.notify({ tag: 'restore', app: '系统', icon: 'history', title: '要恢复应用吗？', body: '上次退出时打开了：' + ids.map(id => S.appName(id)).join('、'),
        persistent: false, actions: [{ label: '恢复', fn: run }, { label: '设置', fn: () => S.launch('settings', { page: 'system' }) }] });
    }
  });
})();
