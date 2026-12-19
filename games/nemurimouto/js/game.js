/* ============================================================
 * Nemurimouto · 离线网页复刻版 — game.js
 * Core state machine, HUD, actions, shop, work, endings.
 * ============================================================ */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const THRESH = [90, 200, 330, 480, 660, 910, 1250, 1710, 2380, 5680];
  const MAXTOTAL = 5680;
  const SLOTS = 5;
  const TOD = ['早晨', '上午', '午后', '傍晚', '夜晚'];
  const SAVE_KEY = 'nemuri_remake_save_v1';

  const LOC = {
    2: { name: '我的房间', en: "Mayu's Room", bg: 'assets/bg/bedroom_night.jpg', model: 'modellwd_flt_cutba31da9e' },
    1: { name: '客厅', en: 'Living Room', bg: 'assets/bg/livingroom-dusk.jpg', model: 'modellwd_couchca3666fd' },
    3: { name: '厨房', en: 'Kitchen', bg: 'assets/bg/dining_room_day.jpg', model: 'modellwd_bck611b7851' },
    4: { name: '浴室', en: 'Bath', bg: 'assets/bg/bg018a.jpg', model: 'modellwd_exhbtonsmc4c42793' },
    5: { name: '街道', en: 'Street', bg: 'assets/bg/street dust.jpg', model: 'modellwd_bob_cut65524a04' }
  };
  const RANK_UNLOCK = { C: 0, B: 60, A: 150, S: 300 };
  const RANK_REP = { C: 1, B: 2, A: 3, S: 4 };

  function defaultState(name) {
    return {
      ver: 1, playerName: (name || '(You)').slice(0, 16), day: 1, slot: 0, loc: 2,
      love: 0, lust: 0, health: 1000, money: 200,
      items: {}, triggers: {}, intTriggers: {}, readChats: [],
      work: { motivation: 100, proficiency: 10, efficiency: 0, reputation: 0, activeJob: null, progress: 0, offerDay: -1, offers: [], offersTraining: [] },
      shopBought: {}, shopTotal: {}, temp: {}, lang: 'zh', endless: false, endingDone: false
    };
  }

  const Game = {
    S: null, _checkLock: false, loc: {}, chats: [], items: [], jobs: [], audioIdx: [], hasSave: false, modal: null, _modalKind: null, _hudBound: false, _busy: false,

    /* ---------------- boot & data ---------------- */
    async boot() {
      try {
        [this.loc, this.chats, this.items, this.jobs, this.audioIdx] = await Promise.all([
          fetch('assets/game/loc.json').then(r => r.json()),
          fetch('assets/game/chats.json').then(r => r.json()),
          fetch('assets/game/items.json').then(r => r.json()),
          fetch('assets/game/work_jobs.json').then(r => r.json()),
          fetch('assets/audio/index.json').then(r => r.json())
        ]);
      } catch (e) { console.error('data load failed', e); }
      this.chats.sort((a, b) => a.name < b.name ? -1 : 1);
      Dialogue.init();
      this.bindShell();
      this.refreshTitle();
    },

    bindShell() {
      if (this._shellBound) return; this._shellBound = true;
      $('#gateLeave').addEventListener('click', () => { document.body.innerHTML = '<div style="height:100vh;display:grid;place-items:center;color:#a999b3;font-size:15px">已离开 · 请直接关闭此页面</div>'; });
      $('#gateEnter').addEventListener('click', () => { $('#gate').classList.add('hide'); $('#title').classList.remove('hidden'); document.body.classList.remove('locked'); });
      $('#btnContinue').addEventListener('click', () => { this.load(); this.enterGame(); });
      $('#btnNew').addEventListener('click', () => { if (this.hasSave) { if (!confirm('已有存档，开始新游戏会覆盖它。继续？')) return; } this.askName(); });
      $('#btnTitleAbout').addEventListener('click', () => this.openAbout());
      $('#btnWork').addEventListener('click', () => this.openWork());
      $('#btnShop').addEventListener('click', () => this.openShop());
      $('#btnBag').addEventListener('click', () => this.openBag(false));
      $('#btnMenu').addEventListener('click', () => this.openMenu());
      $('#modalClose').addEventListener('click', () => this.closeModal());
      $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') this.closeModal(); });
      $('#locTabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-loc]'); if (b) { this.changeLoc(Number(b.dataset.loc), true); } });
      $('#endingEndless').addEventListener('click', () => { this.S.endless = true; this.S.endingDone = true; $('#ending').classList.remove('show'); this.renderAll(); this.save(); });
      $('#endingRestart').addEventListener('click', () => { $('#ending').classList.remove('show'); this.S = defaultState(this.S.playerName); this.S.lang = this._langBackup || 'zh'; $('#game').classList.add('hidden'); $('#title').classList.remove('hidden'); this.refreshTitle(); this.save(); });
    },

    refreshTitle() {
      this.hasSave = !!localStorage.getItem(SAVE_KEY);
      $('#btnContinue').classList.toggle('hidden', !this.hasSave);
    },

    askName() {
      this.openModal('你的名字', `<p class="m-desc">输入主角的名字（Mayu 会这样称呼你）。留空则使用 “(You)”。</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><input id="nameInput" maxlength="16" placeholder="(You)" style="flex:1;min-width:180px;padding:10px 14px;border-radius:12px;border:1px solid var(--line-2);background:rgba(255,255,255,.06);color:#fff;outline:none">
        <button id="nameOk" class="btn primary">开始</button></div>`, null);
      $('#nameOk').addEventListener('click', () => {
        const v = ($('#nameInput').value || '').trim() || '(You)';
        this.closeModal();
        this.S = defaultState(v);
        this.enterGame();
        this.runInk('Prologue', { title: '序章', consumeSlot: false, opening: true });
      });
      setTimeout(() => $('#nameInput') && $('#nameInput').focus(), 50);
    },

    enterGame() {
      $('#title').classList.add('hidden'); $('#game').classList.remove('hidden');
      if (!window.L2D.L.app) { L2D.init($('#stage'), $('#live-canvas')); }
      if (!this._actionsBound) { this._actionsBound = true; $('#actionList').addEventListener('click', (e) => { const b = e.target.closest('button.act'); if (b && !b.disabled) { const a = this.actions().find(x => x.id === b.dataset.id); if (a) a.fn(); } }); }
      this.changeLoc(this.S.loc, false);
      this.renderAll(); this.save();
      setTimeout(() => window.__l2dResize && window.__l2dResize(), 60);
      this.checkEvents();
    },

    /* ---------------- state persistence ---------------- */
    save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); this.hasSave = true; } catch (e) {} },
    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY); if (!raw) { this.S = defaultState(); return; }
        const s = JSON.parse(raw); const d = defaultState(s.playerName);
        this.S = Object.assign(d, s); this.S.work = Object.assign(d.work, s.work || {}); this.S.temp = s.temp || {};
      } catch (e) { this.S = defaultState(); }
    },

    /* ---------------- helpers ---------------- */
    tr(key) {
      if (!key) return '';
      if (key === 'name/mayu') return 'Mayu';
      const e = this.loc[key];
      if (e) { if (this.S && this.S.lang === 'zh' && e[1]) return e[1]; return e[0] || key; }
      return key;
    },
    lang() { return (this.S && this.S.lang) || 'zh'; },
    mood() { return this.S.health / 10; },
    moodLabel() { const m = this.mood(); return m < 50 ? 'BAD' : (m < 70 ? 'POOR' : 'CALM'); },
    gain(amount) { if (amount <= 0) return amount; const m = this.mood(); const p = m < 50 ? 30 : (m < 70 ? 15 : 0); return amount * (1 - p / 100); },
    progress(total) {
      let level = 1, prev = 0;
      for (let i = 0; i < THRESH.length; i++) { if (total >= THRESH[i]) { level = i + 2; prev = THRESH[i]; } else break; }
      const isMax = level >= THRESH.length + 1;
      const next = isMax ? null : THRESH[level - 1];
      const fraction = isMax ? 1 : clamp((total - prev) / (next - prev), 0, 1);
      const reqValue = isMax ? THRESH.length * 100 : Math.min((level - 1) * 100 + fraction * 100, level * 100 - 0.01);
      return { level, prev, next, fraction, isMax, reqValue };
    },
    speed(eff) { const n = clamp(eff, 0, 300); return 1 + 6 * n / (600 + n); },
    progressPerTurn() { return Math.round(100 * this.speed(this.S.work.efficiency)); },

    toast(html, ms = 2600) {
      const el = $('#toast');
      const d = document.createElement('div'); d.className = 't'; d.innerHTML = html; el.innerHTML = ''; el.appendChild(d); el.classList.add('show');
      clearTimeout(this._toastT); this._toastT = setTimeout(() => el.classList.remove('show'), ms);
    },

    /* ---------------- background & location ---------------- */
    dialogueBg(name) {
      let url = this.mapBg(name); const el = $('#dlgBg');
      if (!url) { const li = LOC[this.S.loc] || LOC[2]; url = li.bg; }
      el.style.backgroundImage = 'url("' + encodeURI(url) + '")'; el.classList.add('show');
    },
    mapBg(name) {
      const n = String(name || '').toLowerCase();
      if (/living|couch|sofa/.test(n)) return 'assets/bg/livingroom-dusk.jpg';
      if (/kitchen|dining|table/.test(n)) return 'assets/bg/dining_room_day.jpg';
      if (/bath|shower/.test(n)) return 'assets/bg/bg018a.jpg';
      if (/toilet|restroom|wc/.test(n)) return 'assets/bg/bg018c.jpg';
      if (/park/.test(n)) return 'assets/bg/park-day.jpg';
      if (/shop|store/.test(n)) return 'assets/bg/shop-day.jpg';
      if (/street|outside|city|road|dust|alley/.test(n)) return 'assets/bg/street dust.jpg';
      if (/room|bed|lamp|night/.test(n)) return 'assets/bg/bedroom_night.jpg';
      if (/house|out/.test(n)) return 'assets/bg/houseNight.jpg';
      return null;
    },
    changeLoc(loc, announce) {
      const S = this.S; if (!LOC[loc]) loc = 2;
      const info = LOC[loc]; S.loc = loc;
      const a = $('#bgA'), b = $('#bgB');
      const curShown = a.classList.contains('show') ? a : b; const other = curShown === a ? b : a;
      other.style.backgroundImage = 'url("' + encodeURI(info.bg) + '")';
      other.classList.add('show'); curShown.classList.remove('show');
      $('#stageLoc').innerHTML = info.name + ' <i>' + info.en + '</i>';
      if (announce) this.toast('来到了 <b>' + info.name + '</b>', 1600);
      L2D.setModel(info.model);
      this.renderAll();
      if (announce) this.save();
    },

    /* ---------------- HUD ---------------- */
    renderAll() {
      const S = this.S; if (!S) return;
      $('#hudDay').textContent = S.day;
      let sl = ''; for (let i = 0; i < SLOTS; i++) sl += (i === S.slot ? '<span style="color:#ff8fb3">■</span>' : '<span style="opacity:.45">□</span>');
      $('#hudSlots').innerHTML = sl;
      $('#hudTod').textContent = TOD[clamp(S.slot, 0, SLOTS - 1)];
      const mood = this.mood(); const ml = this.moodLabel();
      const mEl = $('#hudMood'); mEl.textContent = ml; mEl.className = 'mood ' + ml.toLowerCase();
      const pl = this.progress(S.love), pu = this.progress(S.lust);
      $('#statLove label b').textContent = 'Lv.' + pl.level;
      $('#statLove label span').textContent = pl.isMax ? Math.floor(S.love) + ' · MAX' : Math.floor(S.love) + ' / ' + pl.next;
      $('#statLove .bar i').style.width = (pl.fraction * 100).toFixed(1) + '%';
      $('#statLust label b').textContent = 'Lv.' + pu.level;
      $('#statLust label span').textContent = pu.isMax ? Math.floor(S.lust) + ' · MAX' : Math.floor(S.lust) + ' / ' + pu.next;
      $('#statLust .bar i').style.width = (pu.fraction * 100).toFixed(1) + '%';
      $('#hudMoney').textContent = '¥' + S.money.toLocaleString();
      // mood expression
      L2D.setMood(mood >= 70 ? (pl.level >= 3 ? 'smile' : 'natural') : (mood >= 50 ? 'natural' : 'sleepy'));
      // tabs
      $$('#locTabs button').forEach(b => b.classList.toggle('active', Number(b.dataset.loc) === S.loc));
      $('#panelSlot').textContent = '第 ' + S.day + ' 天 · ' + TOD[clamp(S.slot, 0, SLOTS - 1)];
      // status
      const w = S.work;
      $('#statusGrid').innerHTML = [
        ['心情', Math.round(mood) + ' <small>/ 100</small>', ml], ['动力', w.motivation + ' <small>/ 100</small>', ''],
        ['专业', w.proficiency + ' <small>/ 300</small>', ''], ['效率', w.efficiency + ' <small>/ 300</small>', Math.round(this.speed(w.efficiency) * 100) + '% 速度'],
        ['人脉', w.reputation + ' <small>/ 300</small>', ''], ['爱意 / 欲望事件', this.countDone('Love') + ' / 4 · ' + this.countDone('Desire') + ' / 8', '']
      ].map(x => `<div class="st-cell"><label>${x[0]}</label><b>${x[1]}${x[2] ? ' <small>' + x[2] + '</small>' : ''}</b></div>`).join('');
      this.renderActions();
    },
    countDone(kind) { let n = 0; for (let i = 1; i <= 8; i++) { const k = 'event' + kind + String(i).padStart(2, '0') + 'Done'; if (this.S.triggers[k]) n++; } return n; },

    /* ---------------- actions ---------------- */
    actions() {
      const S = this.S; const loc = S.loc; const acts = [];
      const roomish = loc === 2 || loc === 1 || loc === 3;
      if (roomish) {
        acts.push({ id: 'chat', ico: '💬', title: '聊天', desc: '从当前可聊的话题中选一个（原版 Ink 剧本）', cost: '1 时段', cls: 'accent', fn: () => this.openChats() });
        acts.push({ id: 'gift', ico: '🎁', title: '送礼', desc: '从背包选一件礼物送给她', cost: '1 时段', fn: () => this.openBag(true) });
        if (S.triggers.hasKissedCheek) acts.push({ id: 'kiss', ico: '💋', title: '亲亲', desc: '气氛不错的话，亲她一下吧', cost: '1 时段', fn: () => this.runInk('KissInteraction', { title: '亲亲', consumeSlot: true }) });
        if (S.love >= 990) acts.push({ id: 'loved', ico: '💗', title: '温存时刻', desc: '和她腻在一起（原版 Loved 剧本）', cost: '1 时段', fn: () => this.runInk('Loved', { title: '温存时刻', consumeSlot: true }) });
        if (S.lust >= 990) acts.push({ id: 'naked', ico: '🔥', title: '亲密时光', desc: '更亲密的互动（原版 Naked 剧本）', cost: '1 时段', fn: () => this.runInk('Naked', { title: '亲密时光', consumeSlot: true }) });
        acts.push({ id: 'rest', ico: '☕', title: '休息一下', desc: '一个人待会儿：动力 +15，心情 +2', cost: '1 时段', fn: () => this.rest(15, 20, '歇了一会儿，感觉好些了') });
        if (loc !== 2) acts.push({ id: 'backroom', ico: '🚪', title: '回房间', desc: '回到自己的房间', cost: '不耗时', fn: () => this.changeLoc(2, true) });
      }
      if (loc === 4) {
        acts.push({ id: 'bath', ico: '🛁', title: '泡澡放松', desc: '洗去疲惫：动力 +25，心情 +4', cost: '1 时段', cls: 'accent', fn: () => this.rest(25, 40, '泡了个澡，整个人都轻快了') });
        acts.push({ id: 'backroom', ico: '🚪', title: '回房间', desc: '回到自己的房间', cost: '不耗时', fn: () => this.changeLoc(2, true) });
      }
      if (loc === 5) {
        acts.push({ id: 'stroll', ico: '🚶', title: '散步', desc: '和她一起在街上走走（原版剧本）', cost: '1 时段', cls: 'accent', fn: () => this.runInk('Stroll', { title: '散步', consumeSlot: true }) });
        if (S.triggers.touchedOutside) acts.push({ id: 'park', ico: '🌳', title: '去公园', desc: '带她到公园坐坐（原版剧本）', cost: '1 时段', fn: () => this.runInk('Park', { title: '公园', consumeSlot: true }) });
        acts.push({ id: 'home', ico: '🏠', title: '回家', desc: '回到自己的房间', cost: '不耗时', fn: () => this.changeLoc(2, true) });
      }
      acts.push({ id: 'sleep', ico: '🌙', title: '睡觉', desc: '直接结束今天，进入下一天', cost: '结束今天', fn: () => this.sleep() });
      return acts;
    },
    renderActions() {
      const list = $('#actionList'); if (!list) return;
      list.innerHTML = this.actions().map(a => `<button class="act ${a.cls || ''}" data-id="${a.id}"><span class="ico">${a.ico}</span><span class="tx"><b>${a.title}</b><i>${a.desc}</i></span><span class="cost">${a.cost}</span></button>`).join('');
    },

    rest(mot, hp, msg) { const S = this.S; S.work.motivation = clamp(S.work.motivation + mot, 0, 100); S.health = clamp(S.health + hp, 0, 1000); this.toast(msg + '　动力 +' + mot + ' · 心情 +' + (hp / 10), 2000); this.spendSlot(); },
    sleep() { if (Dialogue.active()) return; this.nextDay(); },
    spendSlot() { const S = this.S; S.slot++; if (S.slot >= SLOTS) { this.nextDay(); } else { this.renderAll(); this.save(); } if (!Dialogue.active()) this.checkEvents(); },
    nextDay() {
      const S = this.S; S.day++; S.slot = 0; S.shopBought = {}; S.work.motivation = clamp(S.work.motivation + 20, 0, 100); S.work.offerDay = -1;
      if (S.lang === 'zh') this.toast('— 第 ' + S.day + ' 天 —', 1800);
      this.renderAll(); this.save();
      if (S.day > 30 && !S.endless && !S.endingDone) { this.showEnding(); return; }
      this.checkEvents();
    },

    /* ---------------- ink runner ---------------- */
    endDialogue(award, early) { this._lastAward = { award, early }; },
    async runInk(ink, opts = {}) {
      if (Dialogue.active() || this._busy) return;
      const title = opts.title || ink;
      const award = await Dialogue.start({ ink, title, write: true });
      if (!award) { this.toast('剧本加载失败：' + ink); return; }
      this.applyAward(award);
      if (opts.consumeSlot) { this.spendSlot(); } else { this.renderAll(); }
      if (opts.onDone) opts.onDone(award);
      this.save();
      if (!opts.isEvent) this.checkEvents();
    },
    applyAward(a) {
      if (!a) return; const S = this.S; const parts = [];
      if (a.love) { const g = this.gain(a.love); S.love = clamp(S.love + g, 0, MAXTOTAL); if (Math.abs(g) >= 0.5) parts.push('爱意 ' + (g > 0 ? '+' : '') + Math.round(g)); }
      if (a.lust) { const g = this.gain(a.lust); S.lust = clamp(S.lust + g, 0, MAXTOTAL); if (Math.abs(g) >= 0.5) parts.push('欲望 ' + (g > 0 ? '+' : '') + Math.round(g)); }
      if (a.health) { const before = S.health; S.health = clamp(S.health + a.health, 0, 1000); const dm = Math.round((S.health - before) / 10); if (dm) parts.push('心情 ' + (dm > 0 ? '+' : '') + dm); }
      if (parts.length) this.toast(parts.join(' · '), 3000);
    },
    setTrigger(k, v) { if (v) this.S.triggers[k] = true; else delete this.S.triggers[k]; },
    setIntTrigger(k, v) { this.S.intTriggers[k] = v; },

    /* ---------------- chats ---------------- */
    eligibleChats() {
      const S = this.S; const pl = this.progress(S.love).reqValue, pu = this.progress(S.lust).reqValue, mood = this.mood();
      return this.chats.filter(c => c.evNo === 0 && !['City_Stroll', 'City_StrollPark', 'Naked', 'Loved'].includes(c.name))
        .filter(c => !(c.once && S.readChats.includes(c.name)))
        .filter(c => c.loc === 0 || c.loc === S.loc)
        .filter(c => c.reqLove <= 0 || pl >= c.reqLove - 1e-6)
        .filter(c => c.reqLust <= 0 || pu >= c.reqLust - 1e-6)
        .filter(c => mood >= c.moodMin - 1e-6 && mood <= c.moodMax + 1e-6)
        .filter(c => (c.reqTriggers || []).every(k => !!S.triggers[k]))
        .filter(c => Object.keys(c.reqInt || {}).every(k => (S.intTriggers[k] || 0) >= c.reqInt[k]));
    },
    chatTitle(c) { if (c.name === 'CheekKissInteraction') return this.S.lang === 'zh' ? '亲一下脸颊' : 'Cheek Kiss'; return c.name.replace(/_/g, ' '); },
    openChats() {
      const list = this.eligibleChats();
      const body = list.length ? `<p class="m-desc">当前地点和状态下可以聊的话题共 <b>${list.length}</b> 个（已按原版条件过滤）。选一个开始，消耗 1 个时段。</p><div class="m-grid">` +
        list.map((c, i) => `<button class="m-card" data-i="${i}"><div class="top"><b>${this.chatTitle(c)}</b><span class="tag">${c.loc === 0 ? '任意地点' : (LOC[c.loc] ? LOC[c.loc].name : '地点 ' + c.loc)}</span></div>${c.preview ? `<div class="d" style="color:var(--muted);font-style:italic">“${c.preview}”</div>` : ''}<div class="meta"><span>爱意要求 <b>${c.reqLove || 0}</b></span><span>欲望要求 <b>${c.reqLust || 0}</b></span><span>${c.once ? '仅一次' : '可重复'}</span></div></button>`).join('') + '</div>'
        : '<div class="m-empty">现在还没有合适的话题…<br>提升爱意 / 欲望等级、调整心情，或者换个地点再试试。</div>';
      this.openModal('找她聊天', body);
      $$('#modalBody .m-card').forEach(b => b.addEventListener('click', () => { const c = list[Number(b.dataset.i)]; this.closeModal(); this.startChat(c); }));
    },
    startChat(c) {
      this.runInk(c.ink, { title: '聊天 · ' + this.chatTitle(c), consumeSlot: true, onDone: () => { if (!this.S.readChats.includes(c.name)) this.S.readChats.push(c.name); this.save(); } });
    },

    /* ---------------- bag & gifts ---------------- */
    effectChips(e) {
      const arr = [];
      if (e.affection) arr.push('<span class="good">爱意 +' + e.affection + '</span>');
      if (e.heat) arr.push('<span class="good">欲望 +' + e.heat + '</span>');
      if (e.mood) arr.push('<span class="good">心情 +' + e.mood + '</span>');
      if (e.motivation) arr.push('<span>动力 +' + e.motivation + '</span>');
      if (e.proficiency) arr.push('<span>专业 +' + e.proficiency + '</span>');
      if (e.efficiency) arr.push('<span>效率 +' + e.efficiency + '</span>');
      if (e.reputation) arr.push('<span>人脉 +' + e.reputation + '</span>');
      if (e.permanentAffectionPercent) arr.push('<span class="good">爱意收益永久 +' + e.permanentAffectionPercent + '%</span>');
      if (e.permanentHeatPercent) arr.push('<span class="good">欲望收益永久 +' + e.permanentHeatPercent + '%</span>');
      if (e.ink) arr.push('<span class="good">特殊剧情 · 需要欲望 Lv.' + (e.requiredHeatLevel || 1) + '</span>');
      if (e.talentExperience) arr.push('<span>天赋经验 +' + e.talentExperience + '</span>');
      if (e.temporaryEffectId && !e.ink) arr.push('<span>临时效果 ' + (e.temporaryEffectTurns || 1) + ' 回合</span>');
      if (e.resetCharges) arr.push('<span>可重置天赋</span>');
      return arr.join('');
    },
    inventoryList() { const S = this.S; return Object.keys(S.items).filter(k => S.items[k] > 0).map(k => ({ item: this.items.find(i => i.name === k), count: S.items[k] })).filter(x => x.item); },
    itemName(it) { return (this.S.lang === 'zh' && it.nameZh) ? it.nameZh : it.itemName; },
    itemDesc(it) { return (this.S.lang === 'zh' && it.descZh) ? it.descZh : (it.desc || ''); },
    openBag(giftMode) {
      const inv = this.inventoryList();
      const body = inv.length ? `<p class="m-desc">${giftMode ? '选一件礼物送给她——会立即结算效果并消耗 1 个时段。' : '背包里现在有这些东西。送礼请点「送礼」按钮。'}</p><div class="m-grid">` +
        inv.map((x, i) => `<button class="m-card" data-i="${i}"><div class="top"><b>${this.itemName(x.item)}</b><span class="tag">×${x.count}</span></div><div class="d">${this.itemDesc(x.item)}</div><div class="eff">${x.item.effects.map(e => this.effectChips(e)).join('')}</div></button>`).join('') + '</div>'
        : '<div class="m-empty">背包是空的。去「商店」买点东西吧。</div>';
      this.openModal(giftMode ? '送礼' : '背包', body);
      $$('#modalBody .m-card').forEach(b => b.addEventListener('click', () => { const x = inv[Number(b.dataset.i)]; if (giftMode) { this.closeModal(); this.giveItem(x.item.name); } else { this.toast('<b>' + this.itemName(x.item) + '</b>：' + this.itemDesc(x.item), 2600); } }));
    },
    giveItem(name) {
      const S = this.S; const item = this.items.find(i => i.name === name); if (!item || !(S.items[name] > 0)) return;
      const eff = item.effects[0];
      if (!eff) { this.toast('这个好像没什么效果…'); return; }
      if (eff.cls === 'EffectStartDialogueSO') {
        const needLv = eff.requiredHeatLevel || 0; const heatLv = this.progress(S.lust).level;
        if (needLv && heatLv < needLv) { this.toast('她好像还不太能接受这个…（需要欲望 Lv.' + needLv + '，当前 Lv.' + heatLv + '）', 2800); return; }
        this.consumeItem(name);
        this.runInk(eff.ink, { title: this.itemName(item), consumeSlot: true });
        return;
      }
      // supply effect
      const parts = [];
      if (eff.affection) { const g = this.gain(eff.affection * (1 + (S.permanentAffectionPercent || 0) / 100)); S.love = clamp(S.love + g, 0, MAXTOTAL); parts.push('爱意 +' + Math.round(g)); }
      if (eff.heat) { const g = this.gain(eff.heat * (1 + (S.permanentHeatPercent || 0) / 100)); S.lust = clamp(S.lust + g, 0, MAXTOTAL); parts.push('欲望 +' + Math.round(g)); }
      if (eff.mood) { S.health = clamp(S.health + eff.mood * 10, 0, 1000); parts.push('心情 +' + eff.mood); }
      if (eff.motivation) { S.work.motivation = clamp(S.work.motivation + eff.motivation, 0, 100); parts.push('动力 +' + eff.motivation); }
      if (eff.proficiency) { S.work.proficiency = clamp(S.work.proficiency + eff.proficiency, 0, 300); parts.push('专业 +' + eff.proficiency); }
      if (eff.efficiency) { S.work.efficiency = clamp(S.work.efficiency + eff.efficiency, 0, 300); parts.push('效率 +' + eff.efficiency); }
      if (eff.reputation) { S.work.reputation = clamp(S.work.reputation + eff.reputation, 0, 300); parts.push('人脉 +' + eff.reputation); }
      if (eff.permanentAffectionPercent) { S.permanentAffectionPercent = (S.permanentAffectionPercent || 0) + eff.permanentAffectionPercent; parts.push('爱意收益永久 +' + eff.permanentAffectionPercent + '%'); }
      if (eff.permanentHeatPercent) { S.permanentHeatPercent = (S.permanentHeatPercent || 0) + eff.permanentHeatPercent; parts.push('欲望收益永久 +' + eff.permanentHeatPercent + '%'); }
      this.consumeItem(name);
      this.toast('<b>' + this.itemName(item) + '</b>　' + (parts.join(' · ') || '用掉了'), 3000);
      this.spendSlot(); this.save();
    },
    consumeItem(name) { const S = this.S; S.items[name] = (S.items[name] || 0) - 1; if (S.items[name] <= 0) delete S.items[name]; },

    /* ---------------- shop ---------------- */
    openShop() {
      const S = this.S; const body = `<p class="m-desc">今日零花钱 <b style="color:#ffe08a">¥${S.money}</b>　·　每件商品每天有限购，隔天补货；标「唯一」的商品只能拥有一件。</p>` + this.items.map((it, i) => {
        const bought = S.shopBought[it.name] || 0; const total = S.shopTotal[it.name] || 0;
        let stockLeft, soldOut = false, note = '';
        if (it.unique) { if (S.items[it.name] > 0 || total > 0) { soldOut = true; stockLeft = 0; note = '已拥有'; } else stockLeft = 1; }
        else if (it.lifetimeLimit > 0) { if (total >= it.lifetimeLimit) { soldOut = true; stockLeft = 0; note = '已达限购'; } else stockLeft = Math.max(0, Math.min(it.dailyStock, it.lifetimeLimit - total) - bought); }
        else stockLeft = Math.max(0, it.dailyStock - bought);
        const can = !soldOut && stockLeft > 0 && S.money >= it.price;
        return `<div class="m-row"><div class="grow"><b>${this.itemName(it)}</b> <span class="tag" style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.08);color:var(--muted)">${it.unique ? '唯一' : '库存 ' + stockLeft + '/' + it.dailyStock}${note ? ' · ' + note : ''}</span><span class="sub">${this.itemDesc(it)}</span><div class="eff">${it.effects.map(e => this.effectChips(e)).join('')}</div></div><div class="m-price">¥${it.price}</div><button class="btn small ${can ? 'primary' : ''}" data-buy="${i}" ${can ? '' : 'disabled'}>购买</button></div>`;
      }).join('');
      this.openModal('商店', body);
      $$('#modalBody button[data-buy]').forEach(b => b.addEventListener('click', () => { this.buyItem(this.items[Number(b.dataset.buy)]); this.openShop(); }));
    },
    buyItem(it) {
      const S = this.S; if (S.money < it.price) return;
      S.money -= it.price; S.items[it.name] = (S.items[it.name] || 0) + 1; S.shopBought[it.name] = (S.shopBought[it.name] || 0) + 1; S.shopTotal[it.name] = (S.shopTotal[it.name] || 0) + 1;
      this.toast('买到了 <b>' + this.itemName(it) + '</b>　-¥' + it.price, 2000); this.renderAll(); this.save();
    },

    /* ---------------- work ---------------- */
    rankOk(rank) { return this.S.work.reputation >= (RANK_UNLOCK[rank] || 0); },
    ensureOffers() {
      const w = this.S.work, S = this.S;
      if (w.offerDay === S.day && w.offers && w.offers.length) return;
      const pool = this.jobs.filter(j => !j.training && this.rankOk(j.rank) && j.reqProf <= w.proficiency);
      const training = this.jobs.filter(j => j.training && this.rankOk(j.rank));
      // deterministic daily rotation
      const off = (S.day * 3) % Math.max(1, pool.length); const offers = [];
      for (let i = 0; i < Math.min(5, pool.length); i++) offers.push(pool[(off + i) % pool.length].id);
      const toff = (S.day * 2) % Math.max(1, training.length); const tr = [];
      for (let i = 0; i < Math.min(3, training.length); i++) tr.push(training[(toff + i) % training.length].id);
      w.offers = offers; w.offersTraining = tr; w.offerDay = S.day;
    },
    jobCard(j, mode) {
      const w = this.S.work; const per = this.progressPerTurn();
      const active = w.activeJob === j.id;
      if (j.training) {
        const tname = { Proficiency: '专业', Efficiency: '效率', Networking: '人脉' }[j.training] || j.training;
        return `<div class="m-row"><div class="grow"><b>${j.title}</b> <span class="tag r-${j.rank}" style="font-size:10px;padding:2px 7px;border-radius:999px">${j.rank} 级培训</span><span class="sub">${j.desc}</span><div class="meta" style="font-size:11px;color:var(--muted-2);margin-top:4px"><span>${tname} +${j.gmin}~${j.gmax}</span><span> · 消耗动力 ${j.cost}</span><span> · 1 回合完成</span></div></div><button class="btn small primary" data-take="${j.id}">开始培训</button></div>`;
      }
      return `<div class="m-row" ${active ? 'style="border-color:rgba(255,143,179,.5)"' : ''}><div class="grow"><b>${j.title}</b> <span class="tag r-${j.rank}" style="font-size:10px;padding:2px 7px;border-radius:999px">${j.rank} 级</span><span class="sub">${j.desc}</span><div class="meta" style="font-size:11px;color:var(--muted-2);margin-top:4px"><span>工作量 <b>${j.units}</b></span><span> · 每回合 <b>${per}</b></span><span> · 报酬 <b style="color:#ffe08a">¥${j.reward}</b></span><span> · 动力 -${j.cost}</span><span> · 要求专业 ${j.reqProf}</span></div></div>${active ? '<span class="tag" style="font-size:11px">进行中</span>' : `<button class="btn small" data-take="${j.id}">接取</button>`}</div>`;
    },
    openWork() {
      this.ensureOffers(); const w = this.S.work;
      let html = `<p class="m-desc">动力 <b>${w.motivation}</b>/100 · 专业 <b>${w.proficiency}</b> · 效率 <b>${w.efficiency}</b>（每回合 ${this.progressPerTurn()} 进度）· 人脉 <b>${w.reputation}</b></p>`;
      if (w.activeJob) {
        const j = this.jobs.find(x => x.id === w.activeJob);
        if (j && !j.training) {
          const pct = clamp(w.progress / j.units * 100, 0, 100);
          html += `<div class="m-row" style="border-color:rgba(255,143,179,.5);background:rgba(255,143,179,.07)"><div class="grow"><b>进行中的委托：${j.title}</b><span class="sub">${j.desc}</span><div class="m-bar"><i style="width:${pct.toFixed(1)}%"></i></div><span class="sub">进度 ${w.progress} / ${j.units}（每回合 +${this.progressPerTurn()}，消耗动力 ${j.cost}，完成报酬 ¥${j.reward}）</span></div><div class="m-btns"><button class="btn small primary" data-work="1">推进一回合（1 时段）</button><button class="btn small ghost" data-abandon="1">放弃</button></div></div>`;
        }
      }
      html += `<p class="m-desc" style="margin-top:14px">今日委托（每天刷新；完成委托提升人脉，人脉 60 / 150 / 300 解锁 B / A / S 级）</p>` + w.offers.map(id => this.jobs.find(j => j.id === id)).filter(Boolean).map(j => this.jobCard(j)).join('');
      if (w.offersTraining.length) { html += `<p class="m-desc" style="margin-top:14px">培训课程（提升工作技能）</p>` + w.offersTraining.map(id => this.jobs.find(j => j.id === id)).filter(Boolean).map(j => this.jobCard(j)).join(''); }
      this.openModal('工作 · 自由职业', html);
      $$('#modalBody button[data-take]').forEach(b => b.addEventListener('click', () => { this.takeJob(b.dataset.take); }));
      const wb = $('#modalBody button[data-work]'); if (wb) wb.addEventListener('click', () => { this.doWorkTurn(); });
      const ab = $('#modalBody button[data-abandon]'); if (ab) ab.addEventListener('click', () => { if (confirm('放弃当前委托会扣除 5 点人脉，确定？')) { w.activeJob = null; w.progress = 0; w.reputation = Math.max(0, w.reputation - 5); this.openWork(); this.renderAll(); this.save(); } });
    },
    takeJob(id) {
      const w = this.S.work; const j = this.jobs.find(x => x.id === id); if (!j) return;
      if (j.training) {
        if (w.motivation < j.cost) { this.toast('动力不足，先休息一下吧'); return; }
        w.motivation -= j.cost; const g = j.gmin + Math.floor(Math.random() * (j.gmax - j.gmin + 1));
        let tname = '';
        if (j.training === 'Proficiency') { w.proficiency = clamp(w.proficiency + g, 0, 300); tname = '专业'; }
        else if (j.training === 'Efficiency') { w.efficiency = clamp(w.efficiency + g, 0, 300); tname = '效率'; }
        else { w.reputation = clamp(w.reputation + g, 0, 300); tname = '人脉'; }
        this.toast(`完成培训 <b>${j.title}</b>：${tname} +${g}`, 2800);
        this.closeModal(); this.spendSlot(); this.save(); return;
      }
      if (w.activeJob && w.activeJob !== id && w.progress > 0) { if (!confirm('当前还有未完成的委托，接取新委托会放弃它（不扣人脉）。继续？')) return; }
      w.activeJob = id; w.progress = 0; w.runningProf = undefined;
      this.openWork(); this.renderAll(); this.save();
    },
    doWorkTurn() {
      const w = this.S.work; const at = w.activeJob; if (!at) return;
      const j = this.jobs.find(x => x.id === at); if (!j) return;
      if (w.motivation < j.cost) { this.toast('动力不足（需要 ' + j.cost + '），先去休息或吃点东西吧'); return; }
      w.motivation -= j.cost;
      const per = this.progressPerTurn(); w.progress += per;
      if (w.progress >= j.units) {
        const rep = RANK_REP[j.rank] || 1;
        this.S.money += j.reward; w.reputation = clamp(w.reputation + rep, 0, 300); w.proficiency = clamp(w.proficiency + 2, 0, 300); w.efficiency = clamp(w.efficiency + 1, 0, 300);
        this.toast(`委托完成 <b>${j.title}</b>　报酬 +¥${j.reward} · 人脉 +${rep} · 专业 +2 · 效率 +1`, 3200);
        w.activeJob = null; w.progress = 0;
        this.closeModal(); this.spendSlot(); this.save(); return;
      }
      this.toast(`工作进度 +${per}（${w.progress}/${j.units}）`, 1600);
      this.openWork(); this.spendSlot(); this.save();
    },
    openWorkAfter() { this.openWork(); },

    /* ---------------- events ---------------- */
    checkEvents() {
      if (Dialogue.active() || this._busy || this._checkLock) return;
      const S = this.S; if (!S || S.endingDone || S.endless) return;
      // love events
      for (const stat of [1, 2]) {
        const prefix = stat === 1 ? 'eventLove' : 'eventDesire';
        const key = stat === 1 ? 'love' : 'lust';
        const evs = this.chats.filter(c => c.evNo > 0 && c.stat === stat).sort((a, b) => a.evNo - b.evNo);
        for (const ev of evs) {
          if (stat === 1 && ev.evNo > 4) continue;
          const flag = prefix + String(ev.evNo).padStart(2, '0') + 'Done';
          if (S.triggers[flag]) continue;
          const req = stat === 1 ? ev.reqLove : ev.reqLust;
          if (S[key] >= req) { this._checkLock = true; this.runEvent(ev, flag).catch(e => console.error(e)).then(() => { this._checkLock = false; }); return; }
          break;
        }
      }
    },
    async runEvent(ev, flag) {
      const S = this.S; S.triggers[flag] = true; this.save();
      const nice = ev.name.replace(/_/g, ' ');
      await this.runInk(ev.ink, { title: '剧情事件 · ' + nice, consumeSlot: false, isEvent: true });
      this.renderAll(); this.save();
    },

    /* ---------------- ending ---------------- */
    showEnding() {
      const S = this.S; const pl = this.progress(S.love), pu = this.progress(S.lust);
      let title, desc;
      if (pl.level >= 8 && pu.level >= 6) { title = '彼此的唯一'; desc = '三十天过去，你们之间已经不再需要多余的言语。她把头轻轻靠在你肩上——“明天、后天、以后……都要一直在一起哦。”'; }
      else if (pl.level >= 6) { title = '心意相通'; desc = '从拘谨的日常到自然的牵手，她看向你的眼神越来越温柔。这段关系，已经悄悄越过了“家人”的边界。'; }
      else if (pl.level >= 4) { title = '悄悄靠近'; desc = '一起聊天、散步、分享零食的日子让你们熟悉了许多。也许再努力一点，就能听见她真正的心意。'; }
      else if (pl.level >= 2) { title = '渐渐熟络'; desc = '虽然还有些生疏，但这个家已经比从前热闹了不少。下次，试着多陪陪她吧。'; }
      else { title = '仍在原地'; desc = '三十天过去，你们还是各过各的日子。不过没关系——故事可以重新开始。'; }
      $('#endingTitle').textContent = title;
      $('#endingBody').innerHTML = `<p>${desc}</p><div class="e-stats"><div><span>爱意</span><b>Lv.${pl.level} · ${Math.floor(S.love)}</b></div><div><span>欲望</span><b>Lv.${pu.level} · ${Math.floor(S.lust)}</b></div><div><span>心情</span><b>${Math.round(this.mood())} / 100</b></div><div><span>零花钱</span><b>¥${S.money}</b></div><div><span>专业 / 效率 / 人脉</span><b>${S.work.proficiency} / ${S.work.efficiency} / ${S.work.reputation}</b></div><div><span>已完成事件</span><b>Love ${this.countDone('Love')}/4 · Desire ${this.countDone('Desire')}/8</b></div></div><p style="color:var(--muted-2);font-size:12px">本结算为网页复刻版的精简结局；原版 Day 30 后的完整结局演出未移植。进入无尽模式后可以继续日常与剧情事件。</p>`;
      $('#endingEndless').style.display = '';
      $('#ending').classList.add('show'); S.endingDone = true; this.save();
    },

    /* ---------------- modal ---------------- */
    openModal(title, html) { this.modal = true; $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; $('#modalBody').scrollTop = 0; $('#modal').classList.add('show'); },
    closeModal() { $('#modal').classList.remove('show'); this.modal = null; this.renderAll(); },

    openMenu() {
      const S = this.S; const lang = S.lang || 'zh';
      const body = `<p class="m-desc">存档会自动保存在本机浏览器（localStorage）。</p>
        <div class="m-row"><div class="grow"><b>语言 / Language</b><span class="sub">中文词条覆盖约 56% 的原文术语，其余自动回退英文原文。</span></div><div class="m-btns"><button class="btn small ${lang === 'zh' ? 'primary' : ''}" data-lang="zh">中文（回退英文）</button><button class="btn small ${lang === 'en' ? 'primary' : ''}" data-lang="en">English</button></div></div>
        <div class="m-row"><div class="grow"><b>存档</b><span class="sub">第 ${S.day} 天 · 爱意 Lv.${this.progress(S.love).level} · 欲望 Lv.${this.progress(S.lust).level}</span></div><div class="m-btns"><button class="btn small" id="btnSaveNow">立即保存</button><button class="btn small ghost" id="btnToTitle">返回标题画面</button><button class="btn small ghost" id="btnWipe">删除存档</button></div></div>
        <div class="m-row"><div class="grow"><b>关于本复刻</b><span class="sub">素材来源、已实现 / 未实现内容与声明。</span></div><div class="m-btns"><button class="btn small" id="btnMenuAbout">查看</button></div></div>`;
      this.openModal('菜单', body);
      $$('#modalBody button[data-lang]').forEach(b => b.addEventListener('click', () => { S.lang = b.dataset.lang; this.renderAll(); this.openMenu(); this.save(); }));
      $('#btnSaveNow').addEventListener('click', () => { this.save(); this.toast('已保存'); });
      $('#btnToTitle').addEventListener('click', () => { this.save(); this.closeModal(); $('#game').classList.add('hidden'); $('#title').classList.remove('hidden'); this.refreshTitle(); });
      $('#btnWipe').addEventListener('click', () => { if (confirm('确定删除本地存档？')) { localStorage.removeItem(SAVE_KEY); this.hasSave = false; this.closeModal(); $('#game').classList.add('hidden'); $('#title').classList.remove('hidden'); this.refreshTitle(); } });
      $('#btnMenuAbout').addEventListener('click', () => this.openAbout());
    },
    openAbout() {
      this.openModal('关于本复刻', `<div class="kv">
        <b>这是什么</b><span>用你本地的 Windows 版（win_c.zip）与 Android APK 两套文件配合逆向、重写而成的「可玩」离线网页复刻版，不是官方 HTML5/WebGL 构建。</span>
        <b>已实现</b><span>30 天日程循环（每天 5 时段）· 原版 49 个聊天/事件 Ink 剧本（inkjs 运行时直接执行，共 76 个 Ink 文件随包附带）· 原版 1558 条术语的本地化表（英/中）· Live2D 实时渲染（11 个模型，按地点切换）· 26 件道具与效果 · 原版数值规则（阈值 90/200/…/5680）· 30 个工作委托（WorkCatalog 原数据）· 商店每日限购 · 自动存档 · 精简结局。</span>
        <b>未实现</b><span>H 场景的触摸互动小游戏、CG 演出、Live2D 表情/动作轨道、天赋树（Talents）、限时效果、原版结局演出与结局 CG、原版 UI 动效。</span>
        <b>素材来源</b><span>Windows 版：Assembly-CSharp.dll（ilspycmd 反编译，仅用于阅读逻辑）、Addressables 资源包（definitions / storydefinitions）；APK：同版本资源清单交叉核对。</span>
        <b>技术栈</b><span>Live2D Cubism Core 5.0.0 · pixi.js 6.5.10 · pixi-live2d-display 0.4.0 · inkjs 2.3.0 · 纯静态 HTML/CSS/JS，无任何联网请求。</span>
        <b>声明</b><span>仅供个人学习与离线收藏；所有角色、美术、音乐、剧本版权归原作者 pachipoi 所有，请勿二次分发素材。喜欢本作请前往 itch.io 支持作者。</span>
      </div>`, true);
    },

    /* ---------------- audio ---------------- */
    findAudio(cat, name) {
      if (!name) return null; const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
      const n = norm(name); if (!n) return null;
      const list = this.audioIdx.filter(a => a.cat === cat);
      let hit = list.find(a => norm(a.name) === n); if (hit) return hit;
      hit = list.find(a => norm(a.name).includes(n) || n.includes(norm(a.name))); if (hit) return hit;
      return null;
    },
    playVoice(clip, folder) {
      const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
      let list = this.audioIdx.filter(a => a.cat === 'voice');
      if (folder) { const f = norm(folder); const sub = list.filter(a => norm(a.group).includes(f) || f.includes(norm(a.group))); if (sub.length) list = sub; }
      const n = norm(clip); if (!n) return; let hit = list.find(a => norm(a.name) === n) || list.find(a => norm(a.name).includes(n) || n.includes(norm(a.name)));
      if (!hit) hit = this.findAudio('voice', clip); if (!hit) return;
      this._voiceAudio = this._voiceAudio || new Audio(); this._voiceAudio.src = 'assets/audio/' + encodeURI(hit.file); this._voiceAudio.volume = 0.95; this._voiceAudio.play().catch(() => {});
    },
    playSFX(name) { const hit = this.findAudio('sfx', name); if (!hit) return; const a = new Audio('assets/audio/' + encodeURI(hit.file)); a.volume = 0.6; a.play().catch(() => {}); },
    playBGM(name) {
      const hit = this.findAudio('bgm', name); if (!hit) return;
      this._bgm = this._bgm || new Audio(); this._bgm.loop = true; this._bgm.src = 'assets/audio/' + encodeURI(hit.file); this._bgm.volume = 0.45; this._bgm.play().catch(() => {});
    },
    bgmVolume(v) { if (this._bgm) this._bgm.volume = clamp(v, 0, 1) * 0.9; }
  };

  Object.defineProperty(Game, 'state', { get() { return Game.S; }, set(v) { Game.S = v; } });
  window.Game = Game;
  window.addEventListener('DOMContentLoaded', () => { Game.boot(); });
})();