/* Live2D stage manager for the remake (PIXI + pixi-live2d-display) */
(() => {
  'use strict';
  const L = { app: null, model: null, baseW: 0, baseH: 0, baseScale: 1, zoom: 1, panX: 0, panY: 0, dragging: false, pd: null, token: 0, token2: 0, curId: null, ready: false, defaults: {}, mood: 'natural', lastT: performance.now(), stage: null };
  const EXPR = {
    natural: { ParamEyeLSmile: .25, ParamEyeRSmile: .25, ParamMouthForm: .25, ParamEyeLOpen: .9, ParamEyeROpen: .9 },
    smile: { ParamEyeLSmile: 1, ParamEyeRSmile: 1, ParamEyeLOpen: .85, ParamEyeROpen: .85, ParamMouthForm: .8, ParamMouthOpenY: .22, ParamCheek: .45 },
    shy: { ParamCheek: 1, ParamEyeLOpen: .72, ParamEyeROpen: .72, ParamEyeLSmile: .35, ParamEyeRSmile: .35, ParamMouthForm: .32, ParamBrowLY: -.35, ParamBrowRY: -.35, ParamEyeBallY: -.15 },
    sad: { ParamEyeLSmile: 0, ParamEyeRSmile: 0, ParamMouthForm: -.55, ParamBrowLY: -.5, ParamBrowRY: -.5, ParamBrowLAngle: .4, ParamBrowRAngle: .4, ParamEyeLOpen: .78, ParamEyeROpen: .78 },
    sleepy: { ParamEyeLOpen: .12, ParamEyeROpen: .12, ParamEyeLSmile: 0, ParamEyeRSmile: 0, ParamMouthOpenY: .18, ParamMouthForm: .1, ParamBrowLY: -.1, ParamBrowRY: -.1 }
  };
  const EXPR_IDS = Array.from(new Set(Object.values(EXPR).flatMap(o => Object.keys(o))));
  const FIT = { modellwd_bob_cut65524a04: 0.66, modellwd_nkbkn6a3566e4: 0.82 };

  function init(stageEl, canvasEl) {
    L.stage = stageEl;
    L.app = new PIXI.Application({ view: canvasEl, resizeTo: stageEl, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2), powerPreference: 'high-performance' });
    window.__l2dResize = () => { requestAnimationFrame(() => { try { L.app.resize(); if (L.model) apply(true); } catch (e) {} }); };
    window.addEventListener('resize', window.__l2dResize);

    stageEl.addEventListener('pointerdown', (e) => {
      if (!L.model) return;
      L.dragging = true; L.pd = { x: e.clientX, y: e.clientY, px: L.panX, py: L.panY };
      stageEl.classList.add('dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!L.model) return;
      if (L.dragging && L.pd) {
        L.panX = L.pd.px + (e.clientX - L.pd.x); L.panY = L.pd.py + (e.clientY - L.pd.y); apply(false);
      } else {
        const r = stageEl.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        const nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2)));
        focusTo(nx * .85, -ny * .85);
      }
    });
    const end = () => { L.dragging = false; L.pd = null; stageEl.classList.remove('dragging'); };
    window.addEventListener('pointerup', end);
    stageEl.addEventListener('pointercancel', end);
    stageEl.addEventListener('pointerleave', () => { if (!L.dragging) focusTo(0, 0); });
    stageEl.addEventListener('wheel', (e) => {
      if (!L.model) return; e.preventDefault();
      L.zoom = Math.max(.4, Math.min(2.8, L.zoom * Math.exp(-e.deltaY * .0012))); apply(false);
    }, { passive: false });

    L.app.ticker.add(() => {
      if (!L.model || !L.ready) return;
      const now = performance.now(); const dt = Math.min(.05, (now - L.lastT) / 1000); L.lastT = now;
      try {
        const cm = L.model.internalModel.coreModel; const preset = EXPR[L.mood] || EXPR.natural; const a = 1 - Math.exp(-dt * 5);
        for (const id of EXPR_IDS) {
          const idx = cm.getParameterIndex(id); if (idx < 0) continue;
          const target = (id in preset) ? preset[id] : (L.defaults[id] !== undefined ? L.defaults[id] : 0);
          const cur = cm.getParameterValueByIndex(idx); cm.setParameterValueByIndex(idx, cur + (target - cur) * a);
        }
      } catch (e) {}
    });
  }

  function focusTo(x, y) { if (!L.model) return; try { if (typeof L.model.focus === 'function') L.model.focus(x, y); } catch (e) {} }
  function apply(refit) {
    if (!L.model) return;
    const W = L.app.screen.width, H = L.app.screen.height;
    if (refit) L.baseScale = Math.min(W / L.baseW, H / L.baseH) * (FIT[L.curId] || 0.95);
    const s = L.baseScale * L.zoom; L.model.scale.set(s);
    L.model.x = (W - L.baseW * s) / 2 + L.panX; L.model.y = (H - L.baseH * s) / 2 + L.panY;
  }

  async function setModel(id) {
    if (!L.app) return;
    if (L.curId === id && L.model) return;
    const my = ++L.token; L.curId = id;
    const loading = document.getElementById('stageLoading'); if (loading) loading.classList.add('show');
    try {
      if (L.model) { try { L.app.stage.removeChild(L.model); } catch (e) {} try { L.model.destroy(); } catch (e) {} L.model = null; L.ready = false; }
      const m = await PIXI.live2d.Live2DModel.from('assets/live2d/models/' + id + '/model3.json', { autoInteract: false });
      if (my !== L.token) { try { m.destroy(); } catch (e) {} return; }
      L.model = m; L.ready = true; L.baseW = m.width; L.baseH = m.height; L.zoom = 1; L.panX = 0; L.panY = 0;
      L.defaults = {};
      try { const cm = m.internalModel.coreModel; for (const pid of EXPR_IDS) { const i = cm.getParameterIndex(pid); if (i >= 0) L.defaults[pid] = cm.getParameterValueByIndex(i); } } catch (e) {}
      if (m.anchor && m.anchor.set) m.anchor.set(0, 0);
      L.app.stage.addChild(m); L.lastT = performance.now(); apply(true); focusTo(0, 0);
    } catch (err) { console.error('Live2D load failed', err); }
    finally { if (my === L.token && loading) loading.classList.remove('show'); }
  }

  function setMood(m) { L.mood = m || 'natural'; }

  window.L2D = { init, setModel, setMood, L };
})();