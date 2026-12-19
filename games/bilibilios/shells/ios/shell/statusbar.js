/* ===========================================================
   iOS · shell/statusbar.js —— 状态栏 + 灵动岛
   sys.statusbar.setStyle('light'|'dark') / setMode('normal'|'lock'|'cc') / hide(bool)
   sys.island.set(id, { priority, lead, trail, wide, expanded(el) → cleanup, app, onTap })
            .clear(id) / flash({ lead, trail, ms, wide }) / collapse()
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.statusbar = function (sys) {
    const { ctx, settings } = sys;
    const el = sys.layer('status', 'ios-statusbar', '<div class="sb-left"><span class="sb-time"></span><span class="sb-focus"></span></div><div class="sb-right"></div>');
    const timeEl = U.q('.sb-time', el), focusEl = U.q('.sb-focus', el), right = U.q('.sb-right', el);
    let style = 'light', mode = 'normal';

    function paint() {
      const d = new Date();
      if (mode === 'lock') timeEl.textContent = settings.airplane ? '' : settings.carrier;
      else if (mode === 'cc') timeEl.innerHTML = '<span class="sb-cc-l">' + (settings.airplane ? NS.sf('airplane', { size: 14, color: 'currentColor' }) : U.esc(settings.carrier) + ' ' + NS.sbGlyph('cellular', { level: settings.cellular ? 4 : 1 })) + (settings.wifi ? NS.sbGlyph('wifi', { level: 3 }) : '') + '</span>';
      else timeEl.textContent = NS.fmtTime(d);
      el.classList.toggle('sb-lockmode', mode === 'lock');
      const c = 'currentColor';
      let r = '';
      if (settings.airplane) r += '<span class="sb-ic sb-air">' + NS.sf('airplane', { size: 15, color: c }) + '</span>';
      else r += '<span class="sb-ic">' + NS.sbGlyph('cellular', { level: settings.cellular ? 4 : 1, color: c }) + '</span>';
      if (settings.wifi) r += '<span class="sb-ic">' + NS.sbGlyph('wifi', { level: 3, color: c }) + '</span>';
      else if (!settings.airplane && settings.cellular) r += '<span class="sb-ic sb-5g">5G</span>';
      if (settings.hotspot) r = '<span class="sb-ic">' + NS.sf('link', { size: 14, color: c, weight: 2.2 }) + '</span>' + r;
      if (mode === 'cc') r = (settings.focus ? '<span class="sb-ic">' + NS.sf('moon-fill', { size: 14, color: c }) + '</span>' : '') + (sys.clock && sys.clock.alarms.some(a => a.on) ? '<span class="sb-ic">' + NS.sf('alarm-fill', { size: 15, color: c, knock: 'transparent' }) + '</span>' : '');
      r += '<span class="sb-ic sb-bat">' + NS.sbGlyph('battery', { level: sys.battery.level, charging: sys.battery.charging, percent: settings.batteryPct, lowPower: settings.lowPower, color: c, knock: style === 'light' ? '#000' : '#fff' }) + '</span>';
      right.innerHTML = r;
      focusEl.innerHTML = settings.focus && mode !== 'lock' ? NS.sf('moon-fill', { size: 14, color: c }) : '';
    }
    paint();
    sys.on('minute', paint);
    sys.on('settings', paint);
    sys.on('battery', paint);

    sys.statusbar = {
      el,
      setStyle(s) { style = s === 'dark' ? 'dark' : 'light'; el.classList.toggle('sb-dark', style === 'dark'); paint(); },
      setMode(m) { mode = m; el.classList.toggle('sb-ccmode', m === 'cc'); paint(); },
      hide(b) { el.classList.toggle('sb-hidden', !!b); },
      get style() { return style; }
    };
  };

  /* ===================== 灵动岛 ===================== */
  NS.island = function (sys) {
    const { ctx } = sys;
    const el = sys.layer('island', 'ios-island-layer',
      '<div class="ios-island"><div class="isl-compact"><div class="isl-lead"></div><div class="isl-trail"></div></div><div class="isl-expanded"></div></div>');
    const pill = U.q('.ios-island', el), lead = U.q('.isl-lead', el), trail = U.q('.isl-trail', el), exp = U.q('.isl-expanded', el);
    const acts = new Map(); // id → activity
    let shown = null, expanded = false, expCleanup = null, flashT = null, flashing = null;

    function top() {
      let best = null;
      // 应用在前台时，不在灵动岛里显示它自己的实时活动（iOS 也是这样）
      const fg = sys.state.mode === 'app' && sys.apps && sys.apps.current ? sys.apps.current.def.id : null;
      acts.forEach(a => { if (!a.hidden && !(fg && a.app === fg) && (!best || (a.priority || 0) >= (best.priority || 0))) best = a; });
      return best;
    }
    function render() {
      const a = flashing || top();
      pill.classList.toggle('isl-active', !!a && !expanded);
      pill.classList.toggle('isl-wide', !!a && !!a.wide && !expanded);
      pill.classList.toggle('isl-expanded-on', expanded);
      if (!expanded) {
        if (a !== shown || (a && a.dirty)) {
          lead.innerHTML = a ? (typeof a.lead === 'function' ? a.lead() : a.lead || '') : '';
          trail.innerHTML = a ? (typeof a.trail === 'function' ? a.trail() : a.trail || '') : '';
          if (a) a.dirty = false;
        }
      }
      shown = a;
      const wpx = expanded ? 126 : a ? (a.wide ? 232 : 204) : 126;
      sys.root.style.setProperty('--ios-isl-w', wpx + 'px');
    }
    function expand() {
      const a = top();
      if (!a || !a.expanded) { if (a && a.app) sys.openApp && sys.openApp(a.app); return; }
      expanded = true;
      exp.innerHTML = '';
      expCleanup = a.expanded(exp, collapse) || null;
      render();
    }
    function collapse() {
      if (!expanded) return;
      expanded = false;
      if (typeof expCleanup === 'function') expCleanup();
      expCleanup = null;
      setTimeout(() => { if (!expanded) exp.innerHTML = ''; }, 350);
      shown = null; render();
    }
    pill.addEventListener('click', e => {
      if (expanded) {
        if (e.target.closest('button, [data-act]')) return;
        const a = top(); collapse();
        if (a && a.app && sys.openApp) sys.openApp(a.app);
        return;
      }
      if (shown && shown.onTap) return shown.onTap();
      if (top()) expand();
    });
    ctx.listen(sys.device, 'pointerdown', e => { if (expanded && !pill.contains(e.target)) collapse(); }, true);
    ['app-open', 'app-close', 'mode'].forEach(t => sys.on(t, () => { if (!expanded) { shown = null; render(); } }));

    sys.island = {
      el: pill,
      set(id, a) {
        const old = acts.get(id);
        a.id = id; a.dirty = true;
        acts.set(id, a);
        if (expanded && old && old.expanded !== a.expanded) collapse();
        render();
      },
      update(id, patch) { const a = acts.get(id); if (!a) return; Object.assign(a, patch); a.dirty = true; if (!expanded) render(); },
      clear(id) { if (!acts.has(id)) return; acts.delete(id); if (expanded) collapse(); shown = null; render(); },
      has: id => acts.has(id),
      flash(o) {
        clearTimeout(flashT);
        flashing = Object.assign({ dirty: true }, o); shown = null; render();
        flashT = setTimeout(() => { flashing = null; shown = null; render(); }, o.ms || 1800);
      },
      collapse, expand,
      get expanded() { return expanded; }
    };
    ctx.cleanup(() => clearTimeout(flashT));
  };
})();
