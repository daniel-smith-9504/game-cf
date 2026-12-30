(function () {
  'use strict';
  var cards = window.TarotCards;
  var topics = window.TarotTopics;
  var daoist = window.TarotDaoist;
  var rules = window.TarotDaily;
  var platform = window.TarotPlatform;
  var effects = window.DestinyRevealEffects;
  var sound = window.TarotSound;
  var $ = function (id) { return document.getElementById(id); };
  var burst = effects.create($('effects'));

  var state = rules.fresh();
  var mode = 'loading';
  var shopPhase = 'door';
  var entryTimer = 0;

  /* Ritual & UI State */
  var pickedMatter = null;     /* User chooses a matter before each reading */
  var ritualStarted = false;   /* True once player confirms matter and shuffles onto the table */
  var viewMode = 'summary';    /* 'summary' | 0 | 1 | 2 */
  var directorSlot = -1;
  var directorTimer = 0;
  var focusFrom = null;
  var followRound = null;
  var followTimer = 0;
  var shuffling = false;
  var shuffleTimer = 0;
  var dealing = false;
  var deckTimer = 0;
  var fanTimer = 0;
  var flipping = false;
  var landing = false;
  var revealTimer = 0;
  var sparkleTimer = 0;
  var exchanging = false;
  var exchangeTimer = 0;
  var shakeTimers = [];
  var pendingDeck = [];
  var activeFlipSlot = 1;
  var revision = 0;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var positions = ['过去', '现在', '未来'];
  var posDesc = ['溯源 · 前因', '破局 · 当下', '显化 · 走向'];
  var starQuestions = [
    '星星啊，请照亮这件事的来路。',
    '星星啊，此刻有什么被忽略了？',
    '星星啊，接下来的路，哪盏灯会先亮？'
  ];
  var meteorTones = ['gold', 'cyan', 'violet'];
  var gradeNames = ['上上签', '上签', '下签', '下下签'];
  var gradeAdvice = ['顺风。把手头最想推进的一件事做起来。', '总体顺利。先核对一个容易漏掉的小细节。',
    '有些阻力。先做能回头的小决定，留一条备选路。', '今天先稳一稳。把难题拆小，别让一件事拖住全局。'];
  var materials = ['prism','gold','aurora','gold','silver','gold','aurora','crystal','gold','silver','prism',
    'silver','crystal','prism','crystal','aurora','prism','crystal','aurora','gold','gold','prism'];
  var sparkColors = {
    silver: ['#f4faff', '#a4d5fb'], gold: ['#fff0a6', '#ffad5f'],
    aurora: ['#d397ff', '#a0fbee'], crystal: ['#b4f5ff', '#529eff'],
    prism: ['#f8b3fb', '#88eff4', '#ffde93']
  };
  var hint = '娱乐解读 · 可多次占星';

  function node(tag, name, text) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function artwork(id) { return 'cards/' + ('0' + id).slice(-2) + '.webp'; }

  function status() {
    var messages = {
      'session': '娱乐解读 · 本次会话保留抽牌和图鉴',
      'read-failed': '存档读取失败 · 当前会话可继续游玩',
      'write-failed': '保存暂未确认 · 当前会话可继续游玩'
    };
    $('status').textContent = messages[mode] || hint;
  }

  function save() {
    var ticket = ++revision;
    if (mode !== 'local' && mode !== 'write-failed') return;
    platform.save(state).then(function (ok) {
      if (ticket !== revision) return;
      mode = ok ? 'local' : 'write-failed';
      status();
    });
  }

  function chosenTopic() {
    var pull = state.latest;
    if (pull && Number.isInteger(pull.topic) && pull.topic >= 0 && pull.topic < topics.length) {
      return pull.topic;
    }
    return pickedMatter === null ? 0 : pickedMatter;
  }

  function cardMeta(pull) {
    var card = cards[pull.id];
    return pull.reversed ? card.reversed : card.upright;
  }

  function cardLabel(pull) {
    return cards[pull.id].name + ' · ' + (pull.reversed ? '逆位' : '正位');
  }

  function paintCard(target, pull) {
    var image = target.querySelector('img');
    var path = artwork(pull.id);
    if (image.getAttribute('src') !== path) image.src = path;
    image.alt = cards[pull.id].name;
    image.classList.toggle('inverted', pull.reversed);
    target.dataset.material = materials[pull.id];
  }

  function fortuneFace() {
    var face = node('span', 'fortune-face');
    face.setAttribute('aria-hidden', 'true');
    face.appendChild(node('span', 'fortune-paper', '上上签'));
    return face;
  }

  function finishEntry() {
    if (shopPhase !== 'walking') return;
    clearTimeout(entryTimer);
    shopPhase = 'consult';
    render();
    $('consult-dialog').focus({ preventScroll: true });
  }

  function enterShop() {
    if (mode === 'loading' || shopPhase !== 'door') return;
    shopPhase = 'walking';
    sound.enter();
    render();
    if (reduced.matches) finishEntry();
    else entryTimer = setTimeout(finishEntry, 1640);
  }

  function buildDeck() {
    pendingDeck = rules.deck(state, Math.random);
    var area = $('deck');
    var stage = $('stage');
    var cameraMove = stage.classList.contains('room-wide');
    area.textContent = '';
    pendingDeck.forEach(function (_, i) {
      var card = node('button', 'deck-card');
      card.type = 'button';
      card.dataset.pick = i;
      card.setAttribute('aria-label', '抽取牌堆第 ' + (i + 1) + ' 张');
      var angle = (i + .5) / pendingDeck.length * Math.PI * 2;
      var depth = -Math.cos(angle);
      card.style.setProperty('--orbit-x', (50 + 39 * Math.sin(angle)) + '%');
      card.style.setProperty('--orbit-y', (49 + 36 * depth) + '%');
      card.style.setProperty('--orbit-angle', Math.sin(angle) * 26 + 'deg');
      card.style.setProperty('--layer', Math.round((depth + 1) * 10));
      card.style.setProperty('--stack-gap', (i * -.28) + 'px');
      card.style.setProperty('--stack-turn', (i % 7 - 3) * 2 + 'deg');
      card.style.setProperty('--delay', (i * 19) + 'ms');
      card.style.setProperty('--fan-delay', (i * 12) + 'ms');
      card.style.setProperty('--origin-x', (((i % 7) - 3) * 44) + 'px');
      card.style.setProperty('--origin-y', (-88 - (i % 4) * 30) + 'px');
      card.style.setProperty('--origin-turn', (((i % 7) - 3) * 19) + 'deg');
      area.appendChild(card);
    });
    dealing = !reduced.matches;
    area.classList.remove('ring-opening', 'camera-stack');
    area.classList.toggle('dealing', dealing);
    clearTimeout(deckTimer);
    clearTimeout(fanTimer);
    if (dealing) {
      var stacked = 485 + (pendingDeck.length - 1) * 19;
      var cameraTime = cameraMove ? 650 : 0;
      function openRing() {
        area.classList.remove('camera-stack');
        area.classList.add('ring-opening');
      }
      fanTimer = setTimeout(function () {
        if (!cameraMove) { openRing(); return; }
        stage.classList.remove('room-wide');
        stage.classList.add('camera-push');
        area.classList.add('camera-stack');
        fanTimer = setTimeout(openRing, cameraTime);
      }, stacked);
      deckTimer = setTimeout(finishDeal, stacked + cameraTime + 560 + (pendingDeck.length - 1) * 12);
    }
  }

  function finishDeal() {
    if (!dealing) return;
    clearTimeout(deckTimer);
    clearTimeout(fanTimer);
    dealing = false;
    $('deck').classList.remove('dealing', 'ring-opening', 'camera-stack');
    $('stage').classList.remove('room-wide', 'camera-push');
    render();
  }

  function finishShuffle() {
    if (!shuffling) return;
    clearTimeout(shuffleTimer);
    shuffling = false;
    $('ritual-veil').hidden = true;
    buildDeck();
    render();
  }

  function startRitual(isReshuffle) {
    if (mode === 'loading' || shuffling || flipping || exchanging) return;
    if (pickedMatter === null) {
      var grid = $('matter-grid');
      grid.classList.remove('nudge');
      void grid.offsetWidth;
      grid.classList.add('nudge');
      $('altar-mantra').textContent = '先点选上面四张事项卡之一，牌阵才能为你锁定频率哦！';
      return;
    }
    ritualStarted = true;
    shopPhase = 'table';
    var info = topics[pickedMatter];
    document.documentElement.style.setProperty('--aura', info.aura);
    sound.shuffle();
    platform.haptic('medium');
    if (reduced.matches) {
      buildDeck();
      render();
      return;
    }
    shuffling = true;
    $('stage').classList.toggle('room-wide', !isReshuffle);
    $('veil-title').textContent = isReshuffle ? '重新净场洗牌…' : '把手放在桌边，听牌声。';
    $('veil-sub').textContent = '请默念你的【' + info.name + '】之问，让直觉接管指尖';
    $('ritual-veil').hidden = false;
    render();
    burst.swirl(info.aura);
    clearTimeout(shuffleTimer);
    shuffleTimer = setTimeout(finishShuffle, isReshuffle ? 850 : 480);
  }

  function refreshDate() {
    $('date').textContent = rules.day(Date.now()).replace(/-/g, ' · ');
  }

  function returnToDoor() {
    if (!state.latest || rules.nextSlot(state) >= 0 || flipping || exchanging) return;
    cancelFollowTimer();
    followRound = null;
    state.latest = null;
    pickedMatter = null;
    ritualStarted = false;
    shopPhase = 'door';
    viewMode = 'summary';
    pendingDeck = [];
    $('deck').textContent = '';
    document.documentElement.style.removeProperty('--aura');
    burst.clear();
    save();
    render();
    window.scrollTo(0, 0);
    $('enter-shop').focus({ preventScroll: true });
  }

  function finishDirectorCue() {
    clearTimeout(directorTimer);
    $('director').classList.remove('awaiting-words');
    $('director-next').disabled = false;
    $('director-dialog').scrollTop = 0;
  }

  function flyDirectorCard() {
    var dialog = $('director');
    dialog.dataset.shot = 'card';
    $('director-question').textContent = '星光落在了这张牌上。';
    var card = $('director-card');
    var from = $('spread').querySelector('[data-card="' + directorSlot + '"] .card-scene').getBoundingClientRect();
    var to = card.getBoundingClientRect();
    card.style.setProperty('--director-x', (from.left + from.width / 2 - to.left - to.width / 2) + 'px');
    card.style.setProperty('--director-y', (from.top + from.height / 2 - to.top - to.height / 2) + 'px');
    card.style.setProperty('--director-scale', from.width / to.width);
    card.classList.add('arriving');
    dialog.classList.add('is-revealed');
    sound.reveal(directorSlot);
    if (reduced.matches) finishDirectorCue();
    else directorTimer = setTimeout(finishDirectorCue, 620);
  }

  function showDirectorSky() {
    var director = $('director');
    director.dataset.meteorTone = meteorTones[directorSlot];
    director.dataset.shot = 'sky';
    $('director-question').textContent = '看，流星来了。星空回应了。';
    sound.meteor();
    directorTimer = setTimeout(flyDirectorCard, reduced.matches ? 1150 : 1480);
  }

  function showDirector(slot) {
    if (directorSlot === slot) return;
    clearTimeout(directorTimer);
    directorSlot = slot;
    var dialog = $('director');
    dialog.hidden = slot < 0;
    if (slot < 0) return;
    dialog.scrollTop = 0;
    dialog.classList.remove('is-revealed');
    dialog.classList.add('awaiting-words');
    $('director-card').classList.remove('arriving');
    var card = state.latest.spread[slot];
    var meta = cardMeta(card);
    var lead = slot === 0 ? meta.past : slot === 1 ? meta.vibe : meta.future;
    paintCard($('director-card'), card);
    $('director-progress').textContent = topics[chosenTopic()].name + ' · ' + (slot + 1) + '/3';
    $('director-question').textContent = starQuestions[slot];
    $('director-title').textContent = positions[slot] + ' · ' + cardLabel(card);
    $('director-text').textContent = lead + ' ' + meta.topics[chosenTopic()];
    $('director-title').hidden = false;
    $('director-text').hidden = false;
    $('director-next').textContent = slot === 2 ? '揭晓综合签级' : '听下一张';
    $('director-next').disabled = true;
    dialog.dataset.shot = document.hidden ? 'paused' : 'reader';
    if (document.hidden) return;
    sound.ask();
    directorTimer = setTimeout(showDirectorSky, 1550);
  }

  function makeAlmanac(doText, dontText, charmText, isDaoist) {
    var box = node('div', 'almanac');
    var items = [
      { cls: 'is-do', label: '今日宜', val: doText },
      { cls: 'is-dont', label: '今日忌', val: dontText },
      { cls: 'is-charm', label: isDaoist ? '道长护身符' : '开运小玄学', val: charmText }
    ];
    items.forEach(function (item) {
      var cell = node('div', 'alm-cell ' + item.cls);
      cell.appendChild(node('b', '', item.label));
      cell.appendChild(node('span', '', item.val));
      box.appendChild(cell);
    });
    return box;
  }

  function renderReadingBody(spread, signed) {
    var body = $('reading-body');
    body.textContent = '';
    var topic = chosenTopic();
    var topicInfo = topics[topic];
    var revCount = rules.reversedCount(spread);

    if (signed) {
      var dt = daoist.topics[topic];
      if (viewMode === 'summary') {
        var head = node('div', 'reading-head');
        head.appendChild(node('h2', '', '☯ ' + dt.headline));
        head.appendChild(node('span', 'pill-badge is-gold', gradeNames[revCount] + ' → 上上签'));
        body.appendChild(head);

        var slayBox = node('div', 'lead-box');
        var originalNames = spread.map(function (c) { return '【' + cardLabel(c) + '】'; }).join('、');
        slayBox.textContent = '【斩牌通报】' + daoist.summaryByReversed[revCount] + ' 原抽三牌 ' + originalNames + ' 已全部留档进图鉴，桌面运势正式改写为红金上上签！';
        body.appendChild(slayBox);

        var tl = node('div', 'timeline');
        for (var i = 0; i < 3; i += 1) {
          var row = node('div', 'tl-item');
          var top = node('div', 'tl-top');
          top.appendChild(node('span', 'tl-slot', positions[i] + ' · ' + daoist.slotTitles[i]));
          top.appendChild(node('span', 'tl-tag', '原 ' + cards[spread[i].id].name + ' 已超度'));
          row.appendChild(top);
          row.appendChild(node('p', 'tl-text', dt.sticks[i]));
          tl.appendChild(row);
        }
        body.appendChild(tl);

        var decree = node('div', 'oracle-box');
        decree.textContent = '【道长总批 · ' + topicInfo.name + '】' + dt.decree + ' ' + daoist.scienceNote;
        body.appendChild(decree);
        body.appendChild(makeAlmanac(dt.do, dt.dont, dt.charm, true));
      } else {
        var idx = Number(viewMode);
        var orig = spread[idx];
        var dHead = node('div', 'reading-head');
        dHead.appendChild(node('h2', '', positions[idx] + ' · ' + daoist.slotTitles[idx]));
        dHead.appendChild(node('span', 'pill-badge is-gold', '红金上上签'));
        body.appendChild(dHead);

        body.appendChild(node('span', 'persona-line', '原牌【' + cardLabel(orig) + '】→ 剑气改命完成'));

        var sLead = node('div', 'lead-box');
        sLead.textContent = daoist.slotSlayText(idx, cards[orig.id].name, orig.reversed);
        body.appendChild(sLead);

        body.appendChild(node('p', 'block-label', '☯ ' + topicInfo.name + ' · 道长签文详解'));
        body.appendChild(node('p', 'detail-p', dt.sticks[idx]));

        var sNote = node('div', 'oracle-box');
        sNote.textContent = daoist.scienceNote;
        body.appendChild(sNote);
        body.appendChild(makeAlmanac(dt.do, dt.dont, dt.charm, true));

        var backBtn = node('button', 'back-summary', '← 返回道长完整改命批文');
        backBtn.type = 'button';
        backBtn.addEventListener('click', function () { viewMode = 'summary'; render(); });
        body.appendChild(backBtn);
      }
      return;
    }

    /* Normal Tarot Reading (before Daoist slash) */
    if (viewMode === 'summary') {
      var grade = node('div', 'grade-panel' + (revCount >= 2 ? ' is-low' : ''));
      grade.appendChild(node('h2', 'grade-title', gradeNames[revCount]));
      grade.appendChild(node('p', 'lead-box', gradeAdvice[revCount]));
      if (revCount >= 2) grade.appendChild(node('p', 'detail-p', '这签要是看着不顺眼，门口那位道爷正好带了剑。'));
      body.appendChild(grade);
      var nowMeta = cardMeta(spread[1]);
      var futMeta = cardMeta(spread[2]);
      body.appendChild(makeAlmanac(nowMeta.do, cardMeta(spread[0]).dont, futMeta.charm, false));
    } else {
      var slotIdx = Number(viewMode);
      var sel = spread[slotIdx];
      var selCard = cards[sel.id];
      var selMeta = cardMeta(sel);

      var cHead = node('div', 'reading-head');
      cHead.appendChild(node('h2', '', positions[slotIdx] + ' · ' + selCard.name));
      cHead.appendChild(node('span', 'pill-badge' + (sel.reversed ? ' is-rev' : ''), sel.reversed ? '逆位' : '正位'));
      body.appendChild(cHead);

      body.appendChild(node('span', 'persona-line', '人设标签：' + selMeta.tag + ' · 关键词「' + selCard.theme + '」'));

      var cLead = node('div', 'lead-box');
      cLead.textContent = '【牌面白话】' + selMeta.vibe;
      body.appendChild(cLead);

      body.appendChild(node('p', 'block-label', '✦ ' + posDesc[slotIdx]));
      body.appendChild(node('p', 'detail-p', slotIdx === 0 ? selMeta.past : slotIdx === 2 ? selMeta.future : '这张牌正坐在你今天的核心牌位，直接决定你此刻最该怎么出招。'));

      body.appendChild(node('p', 'block-label', topicInfo.icon + ' ' + topicInfo.name + ' · 专属直断'));
      body.appendChild(node('p', 'detail-p', selMeta.topics[topic]));

      body.appendChild(makeAlmanac(selMeta.do, selMeta.dont, selMeta.charm, false));

      var retBtn = node('button', 'back-summary', '← 返回综合签级');
      retBtn.type = 'button';
      retBtn.addEventListener('click', function () { viewMode = 'summary'; render(); });
      body.appendChild(retBtn);
    }
  }

  function render() {
    var pull = state.latest;
    var waiting = mode === 'loading';
    var next = rules.nextSlot(state);
    var drawnCount = pull ? pull.spread.filter(Boolean).length : 0;
    var done = Boolean(pull) && next < 0;
    var signed = done && pull.sign && !exchanging;
    var directing = done && !flipping && !pull.sign && (pull.readStep || 0) < 3;
    var canSummon = done && !directing && (signed || rules.reversedCount(pull.spread) >= 2);

    /* A saved spread resumes directly at the table. */
    if (!waiting && drawnCount > 0 && !ritualStarted) {
      ritualStarted = true;
      shopPhase = 'table';
      pickedMatter = chosenTopic();
    }

    var inSelect = !waiting && shopPhase === 'consult' && !ritualStarted;
    var atDoor = shopPhase === 'door' || shopPhase === 'walking';
    var inDraw = !waiting && ritualStarted && !done;
    if (inDraw && !shuffling && pendingDeck.length === 0) buildDeck();

    var canDraw = inDraw && !shuffling && !dealing && !flipping && next >= 0;
    var spread = pull ? pull.spread : [null, null, null];
    var activeMatter = topics[chosenTopic()];

    $('app').classList.toggle('spread-complete', done && (!flipping || landing));
    $('app').classList.toggle('spread-signed', signed);
    $('app').classList.toggle('scene-table', inDraw || flipping);
    $('app').classList.toggle('scene-reading', done && !flipping);
    $('app').classList.toggle('scene-door', atDoor);
    $('app').classList.toggle('scene-directing', directing);
    $('shop-entry').hidden = !atDoor;
    $('shop-entry').classList.toggle('walking', shopPhase === 'walking');
    $('enter-shop').disabled = waiting || shopPhase !== 'door';
    $('consultation').hidden = !inSelect;
    $('table-intro').hidden = atDoor || inSelect || directing;
    $('stage').hidden = atDoor || inSelect;
    $('count').textContent = state.album.filter(Boolean).length + '/22';

    /* Sound icon */
    $('sound-toggle').textContent = sound.isMuted() ? '🔇' : '🔊';
    $('sound-toggle').setAttribute('aria-label', sound.isMuted() ? '开启音效' : '关闭音效');

    /* Title & Subtitle */
    if (waiting) {
      $('title').textContent = '正在唤醒牌桌';
      $('subtitle').textContent = '读取你的赛博塔罗记录…';
    } else if (inSelect) {
      $('title').textContent = '先定今日所问';
      $('subtitle').textContent = '选一件今天最想算的事，再起阵洗牌。';
    } else if (shuffling) {
      $('title').textContent = '凝神洗牌中';
      $('subtitle').textContent = '默念你的【' + activeMatter.name + '】之问…';
    } else if (inDraw) {
      $('title').textContent = '启开你的三张牌';
      $('subtitle').textContent = flipping ? '占星师正在翻牌…' : '从桌上的一圈牌里挑一张，看看「' + positions[next] + '」。';
    } else if (exchanging) {
      $('title').textContent = '道长正在出剑';
      $('subtitle').textContent = '三道红金剑气已至，西洋逆位退散！';
    } else if (signed) {
      $('title').textContent = '道长的上上签';
      $('subtitle').textContent = '三剑改命完毕！可点签细看，或切换方向查看签文。';
    } else {
      $('title').textContent = '你的今日牌阵';
      $('subtitle').textContent = '占星师已经读完。点任一张牌，听这张怎么说。';
    }

    /* Act 1: Intent Altar */
    $('intent-altar').hidden = !inSelect;
    Array.from($('matter-grid').querySelectorAll('.matter-card')).forEach(function (btn) {
      var m = Number(btn.dataset.matter);
      btn.setAttribute('aria-pressed', String(pickedMatter === m));
    });
    if (inSelect) {
      if (pickedMatter !== null) {
        $('consult-line').textContent = '好，我们就问「' + topics[pickedMatter].name + '」。';
        $('altar-mantra').textContent = '已锁定【' + topics[pickedMatter].name + '】· ' + topics[pickedMatter].mantra;
        $('altar-mantra').classList.add('is-armed');
      } else {
        $('consult-line').textContent = '请坐。你今天最想看清哪件事？';
        $('altar-mantra').textContent = '点选上方一项，锁定今日占卜频率。';
        $('altar-mantra').classList.remove('is-armed');
      }
    }

    /* Ritual Bar (shown while shuffling / drawing) */
    $('ritual-bar').hidden = !(inDraw || shuffling);
    if (inDraw || shuffling) {
      $('ritual-topic').textContent = '今日所问 · ' + activeMatter.icon + ' ' + activeMatter.name;
      var canModify = drawnCount === 0 && !shuffling && !flipping;
      $('change-matter').hidden = !canModify;
      $('reshuffle').hidden = !canModify;
      $('ritual-step').hidden = canModify;
      $('ritual-step').textContent = '已启 ' + drawnCount + '/3 张';
    }

    $('result-topic').hidden = !done || flipping || directing;
    $('result-topic').textContent = '所问 · ' + activeMatter.icon + ' ' + activeMatter.name;

    /* Deck & Spread */
    $('deck').hidden = waiting || inSelect || shuffling || (done && (!flipping || landing));
    $('spread').hidden = waiting || inSelect || shuffling;
    $('reading').hidden = !done || flipping || directing;
    $('call').hidden = atDoor || (done && !flipping) || shuffling;

    /* Primary CTA button */
    if (waiting) {
      $('draw').disabled = true;
      $('draw').textContent = '正在读取图鉴…';
    } else if (inSelect) {
      $('draw').disabled = pickedMatter === null;
      $('draw').textContent = pickedMatter === null ? '先选想问的事' : '请占星师开牌';
    } else if (dealing) {
      $('draw').disabled = true;
      $('draw').textContent = '正在布置环形牌阵…';
    } else if (flipping) {
      $('draw').disabled = true;
      $('draw').textContent = '星芒正在揭晓牌面…';
    } else if (canDraw) {
      $('draw').disabled = false;
      $('draw').textContent = '随缘启开【' + positions[next] + '】牌';
    } else {
      $('draw').disabled = true;
      $('draw').textContent = '牌阵已读完';
    }

    $('album').disabled = waiting || flipping || exchanging || shuffling || directing;
    $('author').disabled = exchanging || directing;
    $('priest').disabled = exchanging;
    $('priest').hidden = !canSummon;
    $('return-door').disabled = exchanging;
    $('toy-support').disabled = exchanging;
    $('return-door-text').textContent = signed ? '感谢道爷，返回大门' : '返回大门';

    Array.from($('deck').children).forEach(function (button, i) {
      button.disabled = !canDraw;
      button.hidden = pendingDeck[i] === null;
    });

    Array.from($('spread').querySelectorAll('button')).forEach(function (button, i) {
      var card = spread[i];
      var faceUp = Boolean(card) && (!flipping || i !== activeFlipSlot);
      var isNextSlot = canDraw && i === next;
      button.disabled = !done || flipping || exchanging || directing;
      button.classList.toggle('face-up', faceUp);
      button.classList.toggle('has-fortune', signed);
      button.classList.toggle('is-next', isNextSlot);
      button.setAttribute('aria-pressed', String(done && viewMode === i));
      button.setAttribute('aria-label', positions[i] + (signed ? '，上上签' : faceUp ? '，' + cardLabel(card) : '牌'));
      button.querySelector('.card-caption').textContent = signed ? '上上签' : faceUp ? cards[card.id].name : (isNextSlot ? '请启牌' : '待启');
      button.querySelector('.rotor').setAttribute('aria-hidden', String(signed));
      if (faceUp && !signed) paintCard(button, card);
    });

    showDirector(directing ? pull.readStep || 0 : -1);
    if (done && !directing) {
      $('reading').classList.toggle('is-daoist', signed);
      $('reading-speaker').textContent = signed ? '道爷' : '面具占星师';
      var tabLabels = signed ? ['☯ 改命批文', '过去签', '现在签', '未来签'] : ['综合签级', '过去', '现在', '未来'];
      Array.from($('reading-tabs').querySelectorAll('.rtab')).forEach(function (tab, idx) {
        tab.textContent = tabLabels[idx];
        var val = tab.dataset.view === 'summary' ? 'summary' : Number(tab.dataset.view);
        tab.setAttribute('aria-pressed', String(viewMode === val));
        tab.disabled = exchanging;
      });
      renderReadingBody(spread, signed);
      if (signed) {
        $('priest-text').textContent = '回看道长改命符诏与上上签';
      } else {
        $('priest-text').textContent = '请道爷出剑改签';
      }
    }
    status();
    scheduleFollowCard();
  }

  function finishFlip() {
    if (!flipping) return;
    clearTimeout(revealTimer);
    clearTimeout(sparkleTimer);
    flipping = false;
    landing = false;
    $('spotlight').hidden = true;
    $('spotlight').classList.remove('opening', 'landing');
    if (rules.nextSlot(state) < 0) {
      viewMode = 'summary';
    }
    render();
  }

  function landCard(slot) {
    landing = true;
    render();
    var spotlight = $('spotlight');
    var scene = spotlight.querySelector('.card-scene').getBoundingClientRect();
    var target = $('spread').querySelector('[data-card="' + slot + '"] .card-scene').getBoundingClientRect();
    spotlight.style.setProperty('--land-dx', (target.left + (target.width - scene.width) / 2 - scene.left) + 'px');
    spotlight.style.setProperty('--land-dy', (target.top + (target.height - scene.height) / 2 - scene.top) + 'px');
    spotlight.style.setProperty('--land-scale', target.width / scene.width);
    spotlight.classList.remove('opening');
    spotlight.classList.add('landing');
    revealTimer = setTimeout(finishFlip, 390);
  }

  function draw(index) {
    if (mode === 'loading' || shuffling || dealing || flipping || !ritualStarted || rules.nextSlot(state) < 0) return;
    if (index === undefined) {
      var available = [];
      pendingDeck.forEach(function (id, idx) { if (id !== null) available.push(idx); });
      if (!available.length) return;
      index = available[Math.floor(Math.random() * available.length)];
    }
    var source = $('deck').children[index];
    if (!source || pendingDeck[index] === null) return;
    var origin = source.getBoundingClientRect();
    var slot = rules.draw(state, rules.day(Date.now()), pendingDeck[index], Math.random, chosenTopic());
    if (slot === null) return;
    pendingDeck[index] = null;
    activeFlipSlot = slot;
    save();
    sound.reveal(slot);
    platform.haptic('light');

    var spotlight = $('spotlight');
    var card = state.latest.spread[slot];
    var meta = cardMeta(card);
    paintCard(spotlight, card);
    spotlight.querySelector('.spotlight-title').textContent = positions[slot] + ' · ' + cardLabel(card);
    spotlight.querySelector('.spotlight-tag').textContent = '「' + meta.tag + '」';
    spotlight.hidden = false;
    var destination = spotlight.querySelector('.card-scene').getBoundingClientRect();
    spotlight.style.setProperty('--pick-dx', (origin.left + origin.width / 2 - destination.left - destination.width / 2) + 'px');
    spotlight.style.setProperty('--pick-dy', (origin.top + origin.height / 2 - destination.top - destination.height / 2) + 'px');
    spotlight.classList.add('opening');
    flipping = true;
    render();
    var look = effects.recipe(slot + 1, true);
    look.colors = sparkColors[materials[card.id]];
    if (!reduced.matches) sparkleTimer = setTimeout(function () { burst.play(slot + 1, true, look); }, 420);
    revealTimer = reduced.matches ? setTimeout(finishFlip, 70) : setTimeout(function () { landCard(slot); }, 1500);
  }

  function open(title) {
    cancelFollowTimer();
    if ($('overlay').hidden) focusFrom = document.activeElement;
    $('panel-title').textContent = title;
    $('panel-body').textContent = '';
    $('overlay').hidden = false;
    $('app').setAttribute('aria-hidden', 'true');
    $('close').focus();
    return $('panel-body');
  }

  function close() {
    $('overlay').hidden = true;
    $('overlay').classList.remove('farewell-overlay', 'follow-overlay');
    $('app').removeAttribute('aria-hidden');
    if (focusFrom && document.contains(focusFrom)) focusFrom.focus();
    focusFrom = null;
    scheduleFollowCard();
  }

  function leaveReading() {
    if (!state.latest || exchanging) return;
    if (!state.latest.sign) {
      returnToDoor();
      return;
    }

    var body = open('道爷回话');
    $('overlay').classList.add('farewell-overlay');
    var panel = node('div', 'farewell-panel');
    var portrait = node('div', 'farewell-portrait');
    var art = node('img');
    art.src = 'cards/priest.webp';
    art.alt = '笑着的道爷';
    portrait.appendChild(art);
    var speech = node('p', 'farewell-bubble', '不用谢，年轻人，');
    speech.appendChild(node('strong', '', '记得相信科学！'));
    panel.appendChild(portrait);
    panel.appendChild(speech);
    body.appendChild(panel);

    var back = node('button', 'secondary farewell-return', '回到大门');
    back.type = 'button';
    back.addEventListener('click', function () {
      close();
      returnToDoor();
    });
    body.appendChild(back);
  }

  function viewCard(card, mark) {
    var body = open(card.name + ' · 图鉴档案');
    var image = node('img', 'album-detail');
    image.src = artwork(card.id);
    image.alt = card.name;
    body.appendChild(image);
    body.appendChild(node('p', 'dim', '关键词：' + card.theme + ' · ' + (mark === 3 ? '正位与逆位均已收藏' : mark === 2 ? '已收藏逆位' : '已收藏正位')));
    if (mark & 1) body.appendChild(node('p', 'dim', '正位「' + card.upright.tag + '」：' + card.upright.vibe));
    if (mark & 2) body.appendChild(node('p', 'dim', '逆位「' + card.reversed.tag + '」：' + card.reversed.vibe));
    var back = node('button', 'secondary', '返回图鉴');
    back.type = 'button';
    back.addEventListener('click', album);
    body.appendChild(back);
  }

  function album() {
    if (mode === 'loading') return;
    var count = state.album.filter(Boolean).length;
    var body = open('塔罗图鉴 · ' + count + '/22');
    var grid = node('div', 'grid');
    cards.forEach(function (card) {
      var mark = state.album[card.id];
      var tile = node(mark ? 'button' : 'div', 'collection-card');
      var image = node('img');
      image.src = mark ? artwork(card.id) : 'cards/back.webp';
      image.loading = 'lazy';
      image.alt = '';
      tile.appendChild(image);
      tile.appendChild(node('b', '', card.name));
      tile.appendChild(node('small', '', mark === 3 ? '正位 · 逆位' : mark === 2 ? '已收逆位' : mark === 1 ? '已收正位' : '待发现'));
      if (mark) {
        tile.type = 'button';
        tile.addEventListener('click', function () { viewCard(card, mark); });
      } else tile.classList.add('locked');
      grid.appendChild(tile);
    });
    body.appendChild(grid);
  }

  function clearShakeTimers() {
    shakeTimers.forEach(function (t) { clearTimeout(t); });
    shakeTimers = [];
    $('stage').classList.remove('shaking');
  }

  function finishExchange() {
    if (!exchanging) return;
    clearTimeout(exchangeTimer);
    clearShakeTimers();
    exchanging = false;
    Array.from($('spread').querySelectorAll('.struck')).forEach(function (button) {
      var strike = button.querySelector('.fortune-strike');
      if (strike) strike.remove();
      button.classList.remove('struck');
    });
    viewMode = 'summary';
    render();
    $('stage').scrollIntoView({ block: 'start' });
  }

  function acceptFortune() {
    close();
    if (!rules.exchange(state)) return;
    save();
    viewMode = 'summary';
    if (reduced.matches) {
      render();
      $('stage').scrollIntoView({ block: 'start' });
      return;
    }
    exchanging = true;
    render();
    $('stage').scrollIntoView({ block: 'nearest' });
    var stagger = 335;
    clearShakeTimers();
    Array.from($('spread').querySelectorAll('.spread-card')).forEach(function (button, index) {
      var scene = button.querySelector('.card-scene');
      var rect = scene.getBoundingClientRect();
      var strike = node('span', 'fortune-strike');
      strike.setAttribute('aria-hidden', 'true');
      button.style.setProperty('--strike-delay', (index * stagger) + 'ms');
      strike.style.setProperty('--strike-length', (Math.hypot(rect.width, rect.height) * 1.54) + 'px');
      strike.style.setProperty('--strike-angle', Math.atan2(rect.height, rect.width) + 'rad');
      var original = scene.querySelector('.face');
      ['upper', 'lower'].forEach(function (half) {
        var fragment = node('span', 'cut-half ' + half);
        fragment.appendChild(original.cloneNode(true));
        strike.appendChild(fragment);
      });
      strike.appendChild(node('span', 'strike-line'));
      strike.appendChild(node('span', 'strike-flare'));
      for (var i = 0; i < 8; i += 1) {
        var spark = node('i', 'strike-spark');
        var angle = i * Math.PI / 4 + index * .31;
        spark.style.setProperty('--dx', Math.cos(angle) * (27 + i * 5) + 'px');
        spark.style.setProperty('--dy', Math.sin(angle) * (27 + i * 5) + 'px');
        strike.appendChild(spark);
      }
      scene.appendChild(strike);
      button.classList.add('struck');
      sound.slash(index * stagger);
      shakeTimers.push(setTimeout(function () {
        var st = $('stage');
        st.classList.remove('shaking');
        void st.offsetWidth;
        st.classList.add('shaking');
        platform.haptic('heavy');
      }, index * stagger + 170));
    });
    sound.gong(stagger * 2 + 420);
    shakeTimers.push(setTimeout(function () { burst.swordBurst(); }, stagger * 2 + 200));
    exchangeTimer = setTimeout(finishExchange, stagger * 2 + 860);
  }

  function priest() {
    var pull = state.latest;
    if (!pull || flipping || exchanging || $('priest').hidden) return;
    var body = open(pull.sign ? '道长改命符诏' : '道长给你换个说法');
    var art = node('img', pull.sign ? 'sign-art' : 'sign-art arriving');
    art.src = 'cards/priest.webp';
    art.alt = '蓝袍道长伸手递出一支朱红签';
    body.appendChild(art);
    body.appendChild(node('strong', 'sign-stamp', '上上签'));
    body.appendChild(node('p', 'sign-line', daoist.quote));

    var spread = pull.spread;
    var revCount = spread.filter(function (c) { return c.reversed; }).length;
    var cardList = spread.map(function (c) { return '【' + cardLabel(c) + '】'; }).join('、');
    var preview = node('p', 'sign-preview');
    if (pull.sign) {
      preview.textContent = '三道剑气已超度 ' + cardList + '，红金上上签与改命总批均已生效！';
    } else {
      preview.textContent = '已锁定 ' + cardList + '（含 ' + revCount + ' 逆位）！三道剑气当场劈碎晦气，改封红金上上签。';
    }
    body.appendChild(preview);

    var back = node('button', 'secondary', pull.sign ? '回到上上签批文' : '收下上上签，请道长出剑');
    back.type = 'button';
    back.addEventListener('click', pull.sign ? close : acceptFortune);
    body.appendChild(back);
  }

  function cancelFollowTimer() {
    clearTimeout(followTimer);
    followTimer = 0;
  }

  function canShowFollowCard() {
    return platform.isHost && window.TarotToySupport.mayInvite() && followRound && followRound === state.latest && !state.followPromptSeen &&
      !document.hidden && !exchanging && !$('reading').hidden && $('overlay').hidden;
  }

  function scheduleFollowCard() {
    if (followTimer || !canShowFollowCard()) return;
    followTimer = setTimeout(function () {
      followTimer = 0;
      if (canShowFollowCard()) showFollowCard(true);
    }, 3200);
  }

  function showFollowCard(afterReading) {
    if (followRound && !state.followPromptSeen) {
      followRound = null;
      state.followPromptSeen = true;
      save();
    }
    var body = open('关注UP主');
    $('overlay').classList.add('follow-overlay');
    window.TarotToySupport.present(body, afterReading, close);
  }

  /* Event Bindings */
  $('enter-shop').addEventListener('click', enterShop);
  $('matter-grid').addEventListener('click', function (event) {
    var target = event.target.closest('button[data-matter]');
    if (!target || mode === 'loading' || ritualStarted) return;
    pickedMatter = Number(target.dataset.matter);
    document.documentElement.style.setProperty('--aura', topics[pickedMatter].aura);
    sound.select();
    platform.haptic('light');
    render();
  });

  $('change-matter').addEventListener('click', function () {
    var pull = state.latest;
    if (shuffling || flipping || (pull && pull.spread.some(Boolean))) return;
    ritualStarted = false;
    shopPhase = 'consult';
    dealing = false;
    clearTimeout(deckTimer);
    clearTimeout(fanTimer);
    render();
  });

  $('reshuffle').addEventListener('click', function () {
    var pull = state.latest;
    if (shuffling || flipping || (pull && pull.spread.some(Boolean))) return;
    startRitual(true);
  });

  $('director-next').addEventListener('click', function () {
    if (this.disabled || !rules.advanceReading(state)) return;
    save();
    if (state.latest.readStep === 3) {
      if (!state.followPromptSeen) followRound = state.latest;
      sound.complete();
      platform.haptic('medium');
      window.scrollTo(0, 0);
    }
    sound.select();
    render();
  });

  $('reading-tabs').addEventListener('click', function (event) {
    var target = event.target.closest('button[data-view]');
    if (!target || exchanging) return;
    viewMode = target.dataset.view === 'summary' ? 'summary' : Number(target.dataset.view);
    render();
  });

  $('deck').addEventListener('click', function (event) {
    var target = event.target.closest('button[data-pick]');
    if (!target && event.detail && !dealing && !flipping) {
      var reach = 32;
      Array.from($('deck').querySelectorAll('button:not([hidden]):not(:disabled)')).forEach(function (card) {
        var rect = card.getBoundingClientRect();
        var gap = Math.hypot(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
        if (gap < reach) { target = card; reach = gap; }
      });
    }
    if (target) draw(Number(target.dataset.pick));
  });

  $('spread').addEventListener('click', function (event) {
    var target = event.target.closest('button[data-card]');
    if (!target || flipping || exchanging || rules.nextSlot(state) >= 0) return;
    viewMode = Number(target.dataset.card);
    sound.select();
    render();
  });

  $('spread').addEventListener('animationstart', function (event) {
    if (event.animationName !== 'drop-fortune') return;
    var button = event.target.closest('.struck');
    if (button) button.querySelector('.card-caption').textContent = '上上签';
  });

  $('draw').addEventListener('click', function () {
    if (!ritualStarted) startRitual(false);
    else draw();
  });

  $('sound-toggle').addEventListener('click', function () {
    sound.toggleMute();
    render();
  });

  $('album').addEventListener('click', album);
  $('priest').addEventListener('click', priest);
  $('return-door').addEventListener('click', leaveReading);
  $('author').addEventListener('click', function () { showFollowCard(false); });
  $('toy-support').addEventListener('click', function () { showFollowCard(true); });
  window.TarotToySupport.prepare(scheduleFollowCard);
  $('close').addEventListener('click', close);
  $('overlay').addEventListener('click', function (event) { if (event.target === $('overlay')) close(); });

  window.addEventListener('keydown', function (event) {
    if ($('overlay').hidden) return;
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    var buttons = $('overlay').querySelectorAll('button:not([disabled])');
    if (!buttons.length) return;
    var first = buttons[0];
    var last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  function wake() {
    refreshDate();
    platform.geometry();
    if (directorSlot >= 0 && $('director').dataset.shot === 'paused') {
      var slot = directorSlot;
      directorSlot = -1;
      showDirector(slot);
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      cancelFollowTimer();
      followRound = null;
      if (directorSlot >= 0 && $('director-next').disabled) {
        clearTimeout(directorTimer);
        $('director').dataset.shot = 'paused';
      }
      burst.clear();
      finishEntry();
      finishShuffle();
      finishFlip();
      finishDeal();
      finishExchange();
    } else wake();
  });
  window.addEventListener('pageshow', wake);
  window.addEventListener('resize', platform.geometry);
  setInterval(function () { if (!document.hidden) refreshDate(); }, 30000);

  Array.from($('spread').querySelectorAll('.card-scene')).forEach(function (scene) { scene.appendChild(fortuneFace()); });
  wake();
  render();
  platform.load().then(function (result) {
    mode = result.mode;
    state = result.raw ? rules.restore(result.raw) : rules.fresh();
    render();
  });
})();
