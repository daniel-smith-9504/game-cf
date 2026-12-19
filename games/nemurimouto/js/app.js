/* ============================================================
 * Nemurimouto · 离线典藏版 — app.js
 * Pure static offline app (no network requests).
 * ============================================================ */
(() => {
  'use strict';

  /* ---------------- helpers ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtTime = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60), x = Math.floor(s % 60);
    return m + ':' + String(x).padStart(2, '0');
  };
  const els = {
    gate: $('#gate'), gateEnter: $('#gateEnter'), gateLeave: $('#gateLeave'),
    nav: $('#nav'), tabs: $$('.tab'),
    stage: $('#stage'), stageLoading: $('#stageLoading'), stageInfo: $('#stageInfo'),
    modelGrid: $('#modelGrid'), exprChips: $('#exprChips'),
    tglFollow: $('#tglFollow'), tglSway: $('#tglSway'), tglBreath: $('#tglBreath'),
    zoomSlider: $('#zoomSlider'), zoomVal: $('#zoomVal'), resetView: $('#resetView'),
    cgGrid: $('#cgGrid'), cgCount: $('#cgCount'), cgBlur: $('#cgBlur'),
    bgGrid: $('#bgGrid'), bgCount: $('#bgCount'),
    audioTabs: $('#audioTabs'), audioList: $('#audioList'), audioSearch: $('#audioSearch'),
    audioCount: $('#audioCount'), cntBgm: $('#cntBgm'), cntVoice: $('#cntVoice'), cntSfx: $('#cntSfx'),
    player: $('#player'), disc: $('#disc'), pTitle: $('#pTitle'), pSub: $('#pSub'),
    btnPrev: $('#btnPrev'), btnPlay: $('#btnPlay'), btnNext: $('#btnNext'),
    seek: $('#seek'), tCur: $('#tCur'), tDur: $('#tDur'), vol: $('#vol'), btnLoop: $('#btnLoop'),
    lightbox: $('#lightbox'), lbImg: $('#lbImg'), lbTitle: $('#lbTitle'), lbMeta: $('#lbMeta'),
    lbClose: $('#lbClose'), lbPrev: $('#lbPrev'), lbNext: $('#lbNext')
  };

  /* ============================================================
   * 1. Gate + Tabs
   * ============================================================ */
  els.gateLeave.addEventListener('click', () => {
    document.body.innerHTML = '<div style="height:100vh;display:grid;place-items:center;color:#a999b3;font-size:15px">已离开 · 请直接关闭此页面</div>';
  });

  function activateTab(name) {
    $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    els.tabs.forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    if (name === 'live2d' && window.__l2dResize) window.__l2dResize();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  els.nav.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (b) activateTab(b.dataset.tab);
  });

  let booted = false;
  let bootResolve = null;
  const bootPromise = new Promise(r => { bootResolve = r; });
  function boot() {
    els.gateEnter.addEventListener('click', () => {
      els.gate.classList.add('hide');
      document.body.classList.remove('locked');
      if (!booted) { booted = true; bootResolve(); }
    }, { once: true });
  }

  /* ============================================================
   * 2. Live2D viewer
   * ============================================================ */
  const MODELS = [
    { id: 'modellwd_flt_cutba31da9e', name: '床边坐姿', code: 'lwd_flt_cut', tag: '日常' },
    { id: 'modellwd_cut2ac8635e', name: '被窝睡眠', code: 'lwd_cut', tag: '睡眠' },
    { id: 'modellwd_couchca3666fd', name: '沙发躺姿', code: 'lwd_couch', tag: '客厅' },
    { id: 'modellwd_bck611b7851', name: '书桌背影', code: 'lwd_bck', tag: '书桌' },
    { id: 'modellwd_pzr_cute288d0f4', name: '地板躺姿', code: 'lwd_pzr_cut', tag: '地板' },
    { id: 'modellwd_bob_cut65524a04', name: '侧身', code: 'lwd_bob_cut', tag: '日常' },
    { id: 'modellwd_nkbkn6a3566e4', name: '猫娘装', code: 'lwd_nkbkn', tag: '装扮' },
    { id: 'modellwd_exhbtonsmc4c42793', name: '近景特写', code: 'lwd_exhbtonsm', tag: '特写' },
    { id: 'modellwd_toilet55638c62', name: '卫生间', code: 'lwd_toilet', tag: '日常' },
    { id: 'modelbcc_cuta42ea8a7', name: '粉发少女', code: 'bcc_cut', tag: '回忆' },
    { id: 'modelchibi_outside_cutdb509d1c', name: 'Q 版背影', code: 'chibi_outside', tag: 'Q 版' }
  ];

  const EXPR = {
    natural: {},
    smile: { ParamEyeLSmile: 1, ParamEyeRSmile: 1, ParamEyeLOpen: .85, ParamEyeROpen: .85, ParamMouthForm: .8, ParamMouthOpenY: .22, ParamCheek: .45 },
    shy: { ParamCheek: 1, ParamEyeLOpen: .72, ParamEyeROpen: .72, ParamEyeLSmile: .35, ParamEyeRSmile: .35, ParamMouthForm: .32, ParamBrowLY: -.35, ParamBrowRY: -.35, ParamEyeBallX: 0, ParamEyeBallY: -.15 },
    surprise: { ParamEyeLOpen: 1, ParamEyeROpen: 1, ParamEyeLSmile: 0, ParamEyeRSmile: 0, ParamMouthOpenY: .92, ParamMouthForm: .1, ParamBrowLY: .9, ParamBrowRY: .9, ParamBrowLAngle: .35, ParamBrowRAngle: .35 },
    angry: { ParamBrowLAngle: -.9, ParamBrowRAngle: -.9, ParamBrowLY: -.5, ParamBrowRY: -.5, ParamEyeLSmile: 0, ParamEyeRSmile: 0, ParamMouthForm: -.9, ParamMouthOpenY: .1, ParamCheek: .5 },
    sleepy: { ParamEyeLOpen: .12, ParamEyeROpen: .12, ParamEyeLSmile: 0, ParamEyeRSmile: 0, ParamMouthOpenY: .18, ParamMouthForm: .1, ParamBrowLY: -.1, ParamBrowRY: -.1 },
    wink: { ParamEyeLOpen: .95, ParamEyeROpen: .05, ParamEyeRSmile: 1, ParamEyeLSmile: .6, ParamMouthForm: .7, ParamMouthOpenY: .3, ParamCheek: .6 },
    closed: { ParamEyeLOpen: 0, ParamEyeROpen: 0, ParamEyeLSmile: 0, ParamEyeRSmile: 0 }
  };
  const EXPR_LABEL = { natural: '自然', smile: '微笑', shy: '害羞', surprise: '惊讶', angry: '生气', sleepy: '困倦', wink: '眨眼', closed: '闭眼' };
  const EXPR_IDS = Array.from(new Set(Object.values(EXPR).flatMap(o => Object.keys(o)).concat(['ParamBodyAngleX'])));

  const L = {
    app: null, model: null, baseW: 0, baseH: 0, baseScale: 1,
    zoom: 1, panX: 0, panY: 0, dragging: false, dragStart: null,
    expr: 'natural', follow: true, sway: false, breath: true,
    defaults: {}, lastT: performance.now(), token: 0, current: null, ready: false
  };

  function initPixi() {
    const canvas = $('#live-canvas');
    L.app = new PIXI.Application({
      view: canvas, resizeTo: els.stage, backgroundAlpha: 0, antialias: true,
      autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: 'high-performance'
    });
    window.__l2dResize = () => {
      requestAnimationFrame(() => {
        try {
          L.app.resize();
          if (L.model) applyTransform(true);
        } catch (e) {}
      });
    };
    // interactions
    let pd = null;
    els.stage.addEventListener('pointerdown', (e) => {
      if (!L.model) return;
      L.dragging = true; pd = { x: e.clientX, y: e.clientY, px: L.panX, py: L.panY };
      els.stage.classList.add('dragging');
      els.stage.setPointerCapture && els.stage.setPointerCapture(e.pointerId);
    });
    els.stage.addEventListener('pointermove', (e) => {
      if (!L.model) return;
      if (L.dragging && pd) {
        L.panX = pd.px + (e.clientX - pd.x);
        L.panY = pd.py + (e.clientY - pd.y);
        applyTransform(false);
      } else if (L.follow) {
        const r = els.stage.getBoundingClientRect();
        const nx = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1);
        const ny = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1);
        focusTo(nx * .85, -ny * .85);
      }
    });
    const endDrag = () => { L.dragging = false; pd = null; els.stage.classList.remove('dragging'); };
    els.stage.addEventListener('pointerup', endDrag);
    els.stage.addEventListener('pointercancel', endDrag);
    els.stage.addEventListener('pointerleave', () => { if (!L.dragging && L.follow) focusTo(0, 0); });
    els.stage.addEventListener('wheel', (e) => {
      if (!L.model) return;
      e.preventDefault();
      L.zoom = clamp(L.zoom * Math.exp(-e.deltaY * 0.0012), 0.4, 2.8);
      els.zoomSlider.value = Math.round(L.zoom * 100);
      els.zoomVal.textContent = Math.round(L.zoom * 100) + '%';
      applyTransform(false);
    }, { passive: false });

    // per-frame parameter overlay
    L.app.ticker.add(() => {
      if (!L.model || !L.ready) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - L.lastT) / 1000); L.lastT = now;
      try {
        const cm = L.model.internalModel.coreModel;
        const preset = EXPR[L.expr] || {};
        const a = 1 - Math.exp(-dt * 6.5);
        for (const id of EXPR_IDS) {
          const idx = cm.getParameterIndex(id);
          if (idx < 0) continue;
          const target = (id in preset) ? preset[id] : (L.defaults[id] !== undefined ? L.defaults[id] : 0);
          const cur = cm.getParameterValueByIndex(idx);
          cm.setParameterValueByIndex(idx, cur + (target - cur) * a);
        }
        if (!L.breath) {
          const bi = cm.getParameterIndex('ParamBreath');
          if (bi >= 0) cm.setParameterValueByIndex(bi, 0.5);
        }
        if (L.sway) {
          const t = now / 1000;
          try { cm.addParameterValueById('ParamAngleZ', Math.sin(t * 1.05) * 5.5); } catch (e) {}
          try { cm.addParameterValueById('ParamBodyAngleX', Math.sin(t * 0.72) * 3.2); } catch (e) {}
          try { cm.addParameterValueById('ParamAngleX', Math.sin(t * 0.55) * 5); } catch (e) {}
        }
      } catch (e) {}
    });
  }

  function focusTo(x, y) {
    if (!L.model) return;
    try {
      if (typeof L.model.focus === 'function') L.model.focus(x, y);
      else L.model.internalModel.focusController.focus(x, y);
    } catch (e) {}
  }

  function applyTransform(refit) {
    if (!L.model) return;
    const W = L.app.screen.width, H = L.app.screen.height;
    if (refit) {
      L.baseScale = Math.min(W / L.baseW, H / L.baseH) * 0.95;
    }
    const s = L.baseScale * L.zoom;
    L.model.scale.set(s);
    const cw = L.baseW * s, ch = L.baseH * s;
    L.model.x = (W - cw) / 2 + L.panX;
    L.model.y = (H - ch) / 2 + L.panY;
  }

  async function loadModel(id) {
    if (!L.app) initPixi();
    const info = MODELS.find(m => m.id === id) || MODELS[0];
    const my = ++L.token;
    els.stageLoading.classList.add('show');
    L.current = info;
    try {
      if (L.model) {
        try { L.app.stage.removeChild(L.model); } catch (e) {}
        try { L.model.destroy(); } catch (e) {}
        L.model = null; L.ready = false;
      }
      const model = await PIXI.live2d.Live2DModel.from('assets/live2d/models/' + info.id + '/model3.json', { autoInteract: false });
      if (my !== L.token) { try { model.destroy(); } catch (e) {} return; }
      L.model = model; L.ready = true;
      L.baseW = model.width; L.baseH = model.height;
      L.zoom = 1; L.panX = 0; L.panY = 0;
      els.zoomSlider.value = 100; els.zoomVal.textContent = '100%';
      L.expr = 'natural'; syncExprChips();
      L.defaults = {};
      try {
        const cm = model.internalModel.coreModel;
        for (const pid of EXPR_IDS) {
          if (cm.getParameterIndex(pid) >= 0) L.defaults[pid] = cm.getParameterValueByIndex(cm.getParameterIndex(pid));
        }
      } catch (e) {}
      model.anchor && model.anchor.set && model.anchor.set(0, 0);
      L.app.stage.addChild(model);
      L.lastT = performance.now();
      applyTransform(true);
      focusTo(0, 0);
      let draws = 0, params = 0;
      try { draws = model.internalModel.coreModel.getDrawableCount(); params = model.internalModel.coreModel.getParameterCount(); } catch (e) {}
      els.stageInfo.innerHTML = '<b>' + info.name + ' · ' + info.tag + '</b><span>' + info.code + '　|　' + Math.round(L.baseW) + '×' + Math.round(L.baseH) + ' px　|　' + draws + ' drawables · ' + params + ' params</span>';
      $$('.model-card').forEach(c => c.classList.toggle('active', c.dataset.id === info.id));
    } catch (err) {
      console.error('Live2D load failed:', err);
      els.stageInfo.innerHTML = '<b>模型加载失败</b><span>' + (err && err.message || err) + '</span>';
    } finally {
      if (my === L.token) els.stageLoading.classList.remove('show');
    }
  }

  function buildModelGrid() {
    els.modelGrid.innerHTML = '';
    MODELS.forEach(m => {
      const b = document.createElement('button');
      b.className = 'model-card'; b.dataset.id = m.id; b.title = m.name + ' · ' + m.code;
      b.innerHTML = '<img loading="lazy" src="assets/live2d/thumbs/' + m.id + '.jpg" alt="' + m.name + '"><span>' + m.name + '</span>';
      b.addEventListener('click', () => loadModel(m.id));
      els.modelGrid.appendChild(b);
    });
  }
  function buildExprChips() {
    els.exprChips.innerHTML = '';
    Object.keys(EXPR).forEach(k => {
      const b = document.createElement('button');
      b.className = 'chip' + (k === L.expr ? ' active' : ''); b.dataset.expr = k; b.textContent = EXPR_LABEL[k];
      b.addEventListener('click', () => { L.expr = k; syncExprChips(); });
      els.exprChips.appendChild(b);
    });
  }
  function syncExprChips() { $$('#exprChips .chip').forEach(c => c.classList.toggle('active', c.dataset.expr === L.expr)); }

  function bindL2DControls() {
    els.tglFollow.addEventListener('click', () => { L.follow = !L.follow; els.tglFollow.classList.toggle('on', L.follow); if (!L.follow) focusTo(0, 0); });
    els.tglSway.addEventListener('click', () => { L.sway = !L.sway; els.tglSway.classList.toggle('on', L.sway); });
    els.tglBreath.addEventListener('click', () => { L.breath = !L.breath; els.tglBreath.classList.toggle('on', L.breath); });
    els.zoomSlider.addEventListener('input', () => { L.zoom = Number(els.zoomSlider.value) / 100; els.zoomVal.textContent = els.zoomSlider.value + '%'; applyTransform(false); });
    els.resetView.addEventListener('click', () => { L.zoom = 1; L.panX = 0; L.panY = 0; els.zoomSlider.value = 100; els.zoomVal.textContent = '100%'; applyTransform(true); focusTo(0, 0); });
    window.addEventListener('resize', () => { if (L.model) applyTransform(true); });
  }

  /* ============================================================
   * 3. Galleries + Lightbox
   * ============================================================ */
  const LB = { list: [], idx: 0 };

  function openLightbox(list, idx) {
    LB.list = list; LB.idx = idx;
    showLb();
    els.lightbox.classList.add('show');
  }
  function showLb() {
    const it = LB.list[LB.idx]; if (!it) return;
    els.lbImg.src = it.file;
    els.lbTitle.textContent = it.title;
    els.lbMeta.textContent = (it.sub || it.orig || '') + ' · ' + it.w + ' × ' + it.h;
  }
  function stepLb(d) { if (!LB.list.length) return; LB.idx = (LB.idx + d + LB.list.length) % LB.list.length; showLb(); }
  function closeLb() { els.lightbox.classList.remove('show'); }
  els.lbClose.addEventListener('click', closeLb);
  els.lbPrev.addEventListener('click', (e) => { e.stopPropagation(); stepLb(-1); });
  els.lbNext.addEventListener('click', (e) => { e.stopPropagation(); stepLb(1); });
  els.lightbox.addEventListener('click', (e) => { if (e.target === els.lightbox) closeLb(); });
  window.addEventListener('keydown', (e) => {
    if (!els.lightbox.classList.contains('show')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') stepLb(-1);
    else if (e.key === 'ArrowRight') stepLb(1);
  });

  function cardEl(item, onOpen) {
    const b = document.createElement('button');
    b.className = 'g-card'; b.type = 'button';
    b.innerHTML = '<div class="dim">' + item.w + ' × ' + item.h + '</div><img loading="lazy" src="' + item.file + '" alt=""><div class="cap"><b>' + item.title + '</b><i>' + (item.sub || item.orig || '') + '</i></div>';
    b.addEventListener('click', onOpen);
    return b;
  }

  async function initCG() {
    const list = await fetch('assets/cg/index.json').then(r => r.json());
    els.cgCount.textContent = list.length + ' 张';
    els.cgGrid.innerHTML = '';
    list.forEach((it, i) => els.cgGrid.appendChild(cardEl(it, () => openLightbox(list, i))));
    els.cgBlur.addEventListener('change', () => els.cgGrid.classList.toggle('blur-preview', els.cgBlur.checked));
  }
  async function initBG() {
    const list = await fetch('assets/bg/index.json').then(r => r.json());
    els.bgCount.textContent = list.length + ' 张';
    els.bgGrid.innerHTML = '';
    list.forEach((it, i) => els.bgGrid.appendChild(cardEl(it, () => openLightbox(list, i))));
  }

  /* ============================================================
   * 4. Audio player
   * ============================================================ */
  const A = { tracks: [], cat: 'bgm', q: '', visible: [], cur: -1, loop: true };
  const audio = new Audio();
  audio.preload = 'none';
  audio.volume = 0.9;

  const VOICE_GROUPS = {
    defaultvoice: '日常语音', event_desire_01: 'Desire 事件 01', event_desire_02: 'Desire 事件 02', event_desire_03: 'Desire 事件 03',
    event_love_01: 'Love 事件 01', event_love_02: 'Love 事件 02', prologue_01: '序章 01', prologue_02: '序章 02'
  };
  function groupLabel(t) {
    if (t.cat === 'voice') return VOICE_GROUPS[t.group] || t.group;
    if (t.cat === 'bgm') return 'BGM';
    return t.group;
  }
  const niceName = (n) => n.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

  async function initAudio() {
    const list = await fetch('assets/audio/index.json').then(r => r.json());
    // normalize & sort
    list.forEach((t, i) => { t._i = i; t._g = groupLabel(t); t._n = niceName(t.name) || t.name; });
    A.tracks = list;
    els.cntBgm.textContent = list.filter(t => t.cat === 'bgm').length;
    els.cntVoice.textContent = list.filter(t => t.cat === 'voice').length;
    els.cntSfx.textContent = list.filter(t => t.cat === 'sfx').length;
    els.audioCount.textContent = list.length + ' 段';
    renderAudioList();
  }

  function renderAudioList() {
    const q = A.q.trim().toLowerCase();
    let vis = A.tracks.filter(t => t.cat === A.cat);
    if (q) vis = vis.filter(t => (t.name + ' ' + t._n + ' ' + t._g + ' ' + t.group).toLowerCase().includes(q));
    if (A.cat !== 'bgm') {
      const order = A.cat === 'voice' ? Object.keys(VOICE_GROUPS) : Array.from(new Set(vis.map(t => t.group)));
      vis = vis.slice().sort((a, b) => {
        const ga = order.indexOf(a.group), gb = order.indexOf(b.group);
        return (ga - gb) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      });
    }
    A.visible = vis;
    const frag = document.createDocumentFragment();
    let lastG = null;
    vis.forEach((t, i) => {
      if (A.cat !== 'bgm' && t.group !== lastG) {
        lastG = t.group;
        const gh = document.createElement('div'); gh.className = 'group-head'; gh.textContent = t._g; frag.appendChild(gh);
      }
      const row = document.createElement('button');
      row.className = 'arow' + (t._i === A.cur ? ' active' : '');
      row.dataset.idx = t._i;
      row.innerHTML = '<span class="idx">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="nm" title="' + t.name + '">' + t._n + '</span>' +
        '<span class="grp">' + t._g + '</span>' +
        '<span class="dur">' + fmtTime(t.dur) + '</span>' +
        '<span class="pl">' + (t._i === A.cur && !audio.paused ? '♫' : '▶') + '</span>';
      row.addEventListener('click', () => playTrack(t._i));
      frag.appendChild(row);
    });
    els.audioList.innerHTML = '';
    els.audioList.appendChild(frag);
    if (!vis.length) els.audioList.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted-2);font-size:13px">没有找到匹配的音频</div>';
  }

  function markActive() {
    $$('#audioList .arow').forEach(r => {
      const on = Number(r.dataset.idx) === A.cur;
      r.classList.toggle('active', on);
      const pl = r.querySelector('.pl'); if (pl) pl.textContent = on && !audio.paused ? '♫' : '▶';
    });
  }

  function playTrack(i) {
    const t = A.tracks.find(x => x._i === i); if (!t) return;
    A.cur = i;
    audio.src = 'assets/audio/' + t.file;
    audio.loop = A.loop;
    audio.play().catch(() => {});
    els.pTitle.textContent = t._n;
    els.pSub.textContent = t._g + ' · ' + ({ bgm: 'BGM', voice: '语音', sfx: '音效' }[t.cat]);
    els.tDur.textContent = fmtTime(t.dur);
    els.disc.classList.add('spin');
    els.btnPlay.textContent = '❚❚';
    markActive();
  }
  function stepTrack(d) {
    if (!A.visible.length) return;
    let pos = A.visible.findIndex(t => t._i === A.cur);
    if (pos < 0) pos = 0; else pos = (pos + d + A.visible.length) % A.visible.length;
    playTrack(A.visible[pos]._i);
  }

  els.btnPlay.addEventListener('click', () => {
    if (A.cur < 0) { if (A.visible.length) playTrack(A.visible[0]._i); return; }
    if (audio.paused) { audio.play().catch(() => {}); } else { audio.pause(); }
  });
  els.btnPrev.addEventListener('click', () => stepTrack(-1));
  els.btnNext.addEventListener('click', () => stepTrack(1));
  audio.addEventListener('play', () => { els.btnPlay.textContent = '❚❚'; els.disc.classList.add('spin'); markActive(); });
  audio.addEventListener('pause', () => { els.btnPlay.textContent = '▶'; els.disc.classList.remove('spin'); markActive(); });
  audio.addEventListener('ended', () => { if (!audio.loop) stepTrack(1); });
  audio.addEventListener('loadedmetadata', () => { els.tDur.textContent = fmtTime(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    els.tCur.textContent = fmtTime(audio.currentTime);
    if (audio.duration) els.seek.value = Math.round(audio.currentTime / audio.duration * 1000);
  });
  els.seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = Number(els.seek.value) / 1000 * audio.duration; });
  els.vol.addEventListener('input', () => { audio.volume = Number(els.vol.value) / 100; });
  els.btnLoop.addEventListener('click', () => { A.loop = !A.loop; els.btnLoop.classList.toggle('on', A.loop); audio.loop = A.loop; });
  els.audioTabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cat]'); if (!b) return;
    A.cat = b.dataset.cat;
    $$('#audioTabs button').forEach(x => x.classList.toggle('active', x === b));
    renderAudioList();
    els.audioList.scrollTop = 0;
  });
  els.audioSearch.addEventListener('input', () => { A.q = els.audioSearch.value; renderAudioList(); });

  /* ============================================================
   * 5. Boot
   * ============================================================ */
  boot();

  Promise.resolve().then(async () => {
    await bootPromise;
    try { buildModelGrid(); buildExprChips(); bindL2DControls(); } catch (e) { console.error(e); }
    // lazy init other sections in parallel with model load
    initCG().catch(e => console.error('CG init', e));
    initBG().catch(e => console.error('BG init', e));
    initAudio().catch(e => console.error('audio init', e));
    loadModel(MODELS[0].id);
    // debug / test hooks
    window.__app = { L, A, MODELS, loadModel, playTrack, activateTab };
  });
})();