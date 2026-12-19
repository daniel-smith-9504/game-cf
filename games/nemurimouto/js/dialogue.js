/* Ink dialogue runtime + dialogue UI for the remake */
(() => {
  'use strict';
  const D = { story: null, loc: null, active: false, write: true, title: '', voiceFolder: '', resolve: null, lastTags: [], typingTimer: null };
  const $ = (s) => document.querySelector(s);

  const EXT = { extraSlot: 3, sprite: 2, sayA: 1, face: 2, bg: 2, fadeOut: 1, processAward: 3, fadeIn: 1, say: 1, setCompleted: 0, cg: 2, cgProfile: 1, pauseBGMTimer: 1, fadeColor: 2, setTrigger: 2, extra: 2, cgBehavior: 1, blur: 1, playBGM: 2, spriteN: 2, pauseBGM: 1, preloadVoice: 1, faceP: 2, resumeBGM: 1, setIntTrigger: 2, faceSlot: 3, playSFX: 1, grantGiftEffect: 2, browP: 2, bgmFade: 2, forceSwitchBGM: 1, fade: 1, bgFade: 2, prologuePos: 0, prologueZoom: 0, showBob: 0, steam: 0 };

  function setVar(k, v) { try { D.story.variablesState[k] = v; } catch (e) {} }

  function bindFunctions() {
    const S = Game.state;
    const bind = (name, arity, fn) => { try { D.story.BindExternalFunction(name, fn, false); } catch (e) { /* console.warn('bind', name, e) */ } };
    bind('processAward', 3, (love, lust, health) => { if (D.write) { S._award.love += Number(love) || 0; S._award.lust += Number(lust) || 0; S._award.health += Number(health) || 0; } });
    bind('setCompleted', 0, () => { if (D.write) S._award.completed = true; });
    bind('setTrigger', 2, (k, v) => { setVar(k, v); if (D.write) Game.setTrigger(k, !!v); });
    bind('setIntTrigger', 2, (k, v) => { setVar(k, v); if (D.write) Game.setIntTrigger(k, v | 0); });
    bind('bg', 2, (name, sp) => { Game.dialogueBg(name); });
    bind('playBGM', 2, (name) => { Game.playBGM(name); });
    bind('playSFX', 1, (name) => { Game.playSFX(name); });
    bind('say', 1, (clip) => { Game.playVoice(clip, null); });
    bind('sayA', 1, (clip) => { Game.playVoice(clip, D.voiceFolder); });
    bind('preloadVoice', 1, (folder) => { D.voiceFolder = String(folder || ''); });
    bind('pauseBGM', 1, () => { Game.bgmVolume(0.15); });
    bind('resumeBGM', 1, () => { Game.bgmVolume(0.5); });
    bind('bgmFade', 2, (v) => { Game.bgmVolume(Number(v) || 0.5); });
    bind('grantGiftEffect', 2, (id, src) => { });
    // presentation-only no-ops
    for (const name of ['extraSlot', 'sprite', 'face', 'fadeOut', 'fadeIn', 'cg', 'cgProfile', 'pauseBGMTimer', 'fadeColor', 'extra', 'cgBehavior', 'blur', 'spriteN', 'faceP', 'faceSlot', 'browP', 'forceSwitchBGM', 'fade', 'bgFade', 'prologuePos', 'prologueZoom', 'showBob', 'steam']) {
      bind(name, EXT[name] || 0, () => { });
    }
  }

  function applyVars() {
    const S = Game.state;
    const set = (k, v) => setVar(k, v);
    set('playerName', S.playerName || '(You)');
    set('love', S.love); set('lust', S.lust); set('health', S.health);
    const bools = { isBotched: false, isFullyCon: false, isNotRelated: false, isChristian: false, treasured: false, caughtOutside: false, hasKissedBefore: false, hasKissedMayu: false, hasKissedCheek: false, touchedOutside: false, dating: false, married: false, aware: false, prologueGrope: false, pantiesShown: false, pantiesShownOutsideInt: false, cameInsideSleeping: false };
    for (const k in bools) set(k, !!S.triggers[k]);
    for (const k in S.triggers) set(k, !!S.triggers[k]);
    for (const k in S.intTriggers) set(k, S.intTriggers[k] | 0);
    set('pantsuShownCount', S.intTriggers.pantsuShownCount || 0);
    set('masSneakingInt', S.intTriggers.masSneakingInt || 0);
    set('masWalkedInInt', S.intTriggers.masWalkedInInt || 0);
    set('cameInsideSleepingCounter', S.intTriggers.cameInsideSleepingCounter || 0);
  }

  async function start(opts) {
    if (D.active) return Promise.resolve(null);
    D.title = opts.title || '剧情';
    D.write = opts.write !== false;
    D.voiceFolder = '';
    const S = Game.state;
    S._award = { love: 0, lust: 0, health: 0, completed: false, completedInk: opts.ink };
    let json;
    try { json = await fetch('assets/game/ink/' + opts.ink + '.json').then(r => r.text()); }
    catch (e) { console.error('ink load failed', opts.ink, e); return null; }
    D.story = new inkjs.Story(json);
    bindFunctions();
    applyVars();
    D.active = true;
    const dlg = $('#dlg'); dlg.classList.add('show');
    $('#dlgTitle').textContent = D.title;
    $('#dlgName').textContent = ''; $('#dlgText').textContent = ''; $('#dlgChoices').innerHTML = ''; $('#dlgChoices').classList.remove('show');
    const bgEl = $('#dlgBg'); bgEl.classList.remove('show');
    return new Promise((resolve) => {
      D.resolve = resolve;
      // first advance may hit blank lines / only function calls
      setTimeout(() => advance(), 30);
    });
  }

  function advance() {
    const story = D.story; if (!story) return;
    for (let guard = 0; guard < 200; guard++) {
      if (story.canContinue) {
        let text = story.Continue();
        const tags = (story.currentTags || []).slice();
        text = (text || '').replace(/\n/g, '').trim();
        if (!text || text === 'init') continue; // skip blank / function-only / dev placeholder lines
        showLine(text, tags);
        return;
      }
      if (story.currentChoices && story.currentChoices.length) { showChoices(); return; }
      finish(); return;
    }
    finish();
  }

  function showLine(raw, tags) {
    D.lastTags = tags;
    let name = '';
    const tag = tags.length ? tags[0] : '';
    if (tag === 'm') name = Game.tr('name/mayu') || 'Mayu';
    else if (tag === 'n' || tag === 'name') name = Game.state.playerName || '(You)';
    else if (tag === '-' || tag === '') name = '';
    else name = Game.tr(tag) || tag;
    let text = Game.tr(raw);
    text = text.replace(/<[^>]+>/g, '').replace(/\{NAME\}/g, Game.state.playerName || '(You)');
    const nameEl = $('#dlgName'), textEl = $('#dlgText'), nextEl = $('#dlgNext');
    nameEl.textContent = name;
    nameEl.className = 'dlg-name' + (tag === 'm' ? ' mayu' : (tag === 'n' || tag === 'name' ? ' me' : ''));
    $('#dlgChoices').classList.remove('show'); $('#dlgChoices').innerHTML = '';
    nextEl.classList.remove('show');
    // typewriter
    if (D.typingTimer) clearInterval(D.typingTimer);
    let i = 0; textEl.textContent = '';
    const full = text; textEl.dataset.full = full;
    D.typingTimer = setInterval(() => {
      i += 2;
      if (i >= full.length) { clearInterval(D.typingTimer); D.typingTimer = null; textEl.textContent = full; nextEl.classList.add('show'); }
      else textEl.textContent = full.slice(0, i);
    }, 24);
    if (!full.length) { nextEl.classList.add('show'); }
  }

  function showChoices() {
    const story = D.story; const box = $('#dlgChoices');
    box.innerHTML = ''; box.classList.add('show'); $('#dlgNext').classList.remove('show');
    story.currentChoices.forEach((c, idx) => {
      const b = document.createElement('button');
      let t = Game.tr(c.text || ''); t = t.replace(/<[^>]+>/g, '');
      b.textContent = t || '…';
      b.addEventListener('click', (e) => { e.stopPropagation(); box.classList.remove('show'); box.innerHTML = ''; story.ChooseChoiceIndex(idx); advance(); });
      box.appendChild(b);
    });
  }

  function skipTyping() {
    if (D.typingTimer) {
      clearInterval(D.typingTimer); D.typingTimer = null;
      const t = $('#dlgText'); // finish immediately by re-reading full: stored text in closure unavailable; simply trigger a one-shot fill
      return true;
    }
    return false;
  }

  function onBoxClick(e) {
    if (!D.active) return;
    if ($('#dlgChoices').classList.contains('show')) return;
    if (D.typingTimer) { // finish typing instantly: advance only after typing done; so shorten by clearing and forcing full text stored in dataset
      clearInterval(D.typingTimer); D.typingTimer = null;
      const el = $('#dlgText'); if (el.dataset.full !== undefined) el.textContent = el.dataset.full;
      $('#dlgNext').classList.add('show');
      return;
    }
    advance();
  }

  function finish(early) {
    if (!D.active) return;
    D.active = false;
    if (D.typingTimer) { clearInterval(D.typingTimer); D.typingTimer = null; }
    $('#dlg').classList.remove('show'); $('#dlgChoices').classList.remove('show'); $('#dlgChoices').innerHTML = '';
    const award = Game.state._award || { love: 0, lust: 0, health: 0, completed: false };
    const resolve = D.resolve; D.resolve = null; D.story = null;
    Game.endDialogue(award, !!early);
    if (resolve) resolve(award);
  }

  function init() {
    const box = $('#dlgBox');
    box.addEventListener('click', onBoxClick);
    $('#dlgClose').addEventListener('click', (e) => { e.stopPropagation(); finish(true); });
  }

  window.Dialogue = { start, init, finish, active: () => D.active };
})();