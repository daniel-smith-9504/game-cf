(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const choices = [...$('solo-options').querySelectorAll('[data-solo]')];
  const hints = new Map(choices.map(button => [button, button.querySelector('span').textContent]));
  const names = Object.fromEntries(choices.map(button => [button.dataset.solo, button.querySelector('strong').textContent]));
  const mapButtons = [...$('solo-maps').querySelectorAll('[data-map]')];
  const maps = Object.fromEntries(mapButtons.map(button => [button.dataset.map, button.textContent.trim()]));
  const marks = [...$('combat-marks').children];
  const alienNames = { saucer: '飞碟', cruiser: '星舰', sentinel: '星环哨卫' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // 自由探索和纯飞行始终开放，首页选项与飞行中换项共用同一判定。
  const challenges = new Set(['combat', 'chase', 'race', 'formation', 'escape', 'ace']);
  const locked = mode => challenges.has(mode) ? (!window.AirshowCommunity.follows() ? '关注' : '')
    : window.AirshowCommunity.videoLock(mode);
  function refreshAccess() {
    for (const button of choices) {
      const mode = button.dataset.solo;
      const gated = !button.disabled && locked(mode);
      button.toggleAttribute('data-locked', gated);
      button.querySelector('strong').dataset.lock = gated ? gated + '解锁' : '';
      if (gated) button.setAttribute('aria-label', names[mode] + '，' + gated + '解锁，' + button.querySelector('span').textContent);
      else button.removeAttribute('aria-label');
    }
  }
  window.addEventListener('airshow-rewards-change', refreshAccess);

  // 与演习队位一致，红烟在右、蓝烟在左。只在确认后替换上次选择。
  let wingmen = ['j10c', 'j10c'];
  function pickWingmen(scene, accept) {
    const dialog = $('formation-picker');
    const roster = window.AirshowCatalog.aircraft.filter(item => item.playable && !window.AirshowCommunity.lockFor(item.id));
    const draft = wingmen.slice();
    $('wing-slots').replaceChildren();
    for (const slot of [1, 0]) {
      const label = slot ? '左僚机' : '右僚机';
      const card = $('wing-card').content.firstElementChild.cloneNode(true);
      const select = card.querySelector('select');
      const image = card.querySelector('img');
      card.querySelector('strong').textContent = label;
      select.setAttribute('aria-label', label);
      select.replaceChildren(...roster.map(item => new Option(item.name, item.id)));
      select.value = roster.some(item => item.id === draft[slot]) ? draft[slot] : 'j10c';
      let timer;
      select.onchange = () => {
        draft[slot] = select.value;
        image.hidden = true;
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (!dialog.open || !card.isConnected) return;
          try {
            const src = scene.thumbnail(select.value, { large: true });
            if (src) { image.src = src; image.hidden = false; }
          } catch { /* 单上下文设备仍可通过名称选机。 */ }
        }, 100);
      };
      card.querySelectorAll('button').forEach((button, index) => {
        button.setAttribute('aria-label', label + (index ? '下一架' : '上一架'));
        button.onclick = () => {
          select.selectedIndex = (select.selectedIndex + (index ? 1 : -1) + roster.length) % roster.length;
          select.onchange();
        };
      });
      $('wing-slots').append(card);
      select.onchange();
    }
    $('formation-confirm').onclick = () => {
      dialog.close();
      if (locked('formation') || draft.some(id => window.AirshowCommunity.lockFor(id))) return refreshAccess();
      wingmen = draft;
      accept();
    };
    dialog.showModal();
  }

  function pick(mode, flyingAircraft, choose, map, scene) {
    const dialog = $('solo-picker');
    const inFlight = Boolean(flyingAircraft);
    $('solo-tip').textContent = inFlight ? '原地切换，重新计时' : '先选地图，再选玩法';
    $('solo-maps').hidden = inFlight;
    function selectMap(id) {
      map = id;
      for (const button of mapButtons) button.setAttribute('aria-pressed', String(button.dataset.map === map));
    }
    if (!inFlight) {
      selectMap(map);
      for (const button of mapButtons) button.onclick = () => selectMap(button.dataset.map);
    }
    for (const button of choices) {
      if (window.AirshowFreeCombat.isBattle(button.dataset.solo)) {
        button.disabled = inFlight && !window.AirshowFreeCombat.loadout(flyingAircraft);
        button.querySelector('span').textContent = button.disabled ? '当前机体仅飞行，请返回选机' : hints.get(button);
      }
      button.setAttribute('aria-pressed', String(button.dataset.solo === mode));
      button.onclick = () => {
        const action = locked(button.dataset.solo);
        if (action) {
          const requirement = action === '关注' ? '关注作者' : '在新视频完成' + action;
          window.AirshowCommunity.open('「' + names[button.dataset.solo] + '」需' + requirement + '，返回后点击「领取奖励」。');
          return;
        }
        const accept = () => {
          dialog.close();
          choose(button.dataset.solo, map);
        };
        if (button.dataset.solo === 'formation') pickWingmen(scene, accept);
        else accept();
      };
    }
    refreshAccess();
    dialog.showModal();
    dialog.querySelector(inFlight ? '[data-solo][aria-pressed="true"]' : '[data-map][aria-pressed="true"]').focus();
  }

  function create(scene, aircraft, beep, getAudio) {
    const drills = scene.freeDrills;
    const kit = window.AirshowFreeCombat.loadout(aircraft);
    const stunts = window.AirshowFreeStunts.create();
    const rival = window.AirshowFreeRival.create();
    let evades = 0, interrupts = 0, damageAt = -Infinity;
    let mode, task, attempt = 0, wins = 0, lastResult = '';
    let fighting = false, spaceVisit = false, zone = 0, returning = false;
    let passStarted = null;
    let warnedAt = -Infinity, halfway, traffic, call = '', callUntil = 0;
    let bonus = 0, best, candidate, kills = 0, bestChain = 0, hitUntil = 0;
    const recent = [];

    function notice(t, text, hold = 2.35) {
      call = text;
      callUntil = t.time + hold;
    }

    function showBattle(show) {
      $('combat-loadout').hidden = $('combat-guide').hidden = $('combat-marks').hidden = $('combat-buttons').hidden = !show;
      $('free-clock').hidden = show;
      $('flight-deck').classList.toggle('combat-active', show);
      $('flight-deck').classList.remove('combat-damaged', 'droplet-pass');
      damageAt = -Infinity;
      if (show) {
        $('combat-primary').textContent = $('touch-fire-label').textContent = kit.primaryName;
        $('combat-special').textContent = $('touch-missile-label').textContent = kit.specialName;
        $('touch-fire').setAttribute('aria-label', '按住连发' + kit.primaryName);
        $('touch-missile').setAttribute('aria-label', '释放' + kit.specialName);
      }
      if (!show) $('flight-deck').classList.remove('alien-active');
      $('combat-points').hidden = $('combat-impact').hidden = true;
    }

    function syncBattle() {
      fighting = passStarted === null && (window.AirshowFreeCombat.isBattle(mode) || (spaceVisit && !!kit));
      showBattle(fighting);
    }

    function select(next, t) {
      if (mode === 'quiet') stunts.resume(t);
      if (task) bonus += task.score;
      mode = locked(next) || (window.AirshowFreeCombat.isBattle(next) && !kit) ? 'roam' : next;
      if (mode !== 'roam') t.sun = null;
      task = t.drill = null;
      if (t.freeFX) t.freeFX.burst = t.freeFX.impact = null;
      call = '';
      halfway = traffic = false;
      // 自由探索中的异星编队对所有展机可见，只有参训机型开启双方对抗。
      spaceVisit = mode === 'roam' && t.altitude >= window.AirshowFreeCombat.alienAltitude;
      passStarted = null;
      t.dropletPass = false;
      syncBattle();
      hitUntil = 0;
      for (const mark of marks) mark.hidden = true;
      if (mode === 'quiet') drills.clear();
      else drills.start(spaceVisit ? 'combat' : mode, t, aircraft,
        mode === 'formation' ? wingmen.map(id => window.AirshowCommunity.lockFor(id) ? 'j10c' : id) : undefined);
      $('free-channel').hidden = true;
      $('free-call').hidden = true;
    }

    function highlight(t, label, weight) {
      if (weight >= (best?.weight || 0) && weight >= (candidate?.weight || 0)) {
        candidate = { time: t.time, label, weight };
      }
    }

    function update(t, now, inputs) {
      const sonic = window.AirshowFreeFeedback.update(t);
      if (returning && !t.returning) {
        stunts.resume(t);
        notice(t, t.returned ? '已改平 · 恢复手飞' : '已接管 · 手动飞行');
      } else if (!returning && t.returning) notice(t, '操纵即可接管');
      returning = t.returning;
      if (mode === 'quiet') return;
      const event = returning ? null : stunts.update(t);
      if (t.state === 'flying') {
        // 自由探索升入深空时临时开启遭遇，返航后恢复编队通场。
        const alien = t.altitude >= window.AirshowFreeCombat.alienAltitude;
        if (mode === 'roam' && spaceVisit !== alien) select(mode, t);
        const nextZone = t.blackHole ? 4 : t.altitude >= 28000 ? 3 : alien ? 2 : t.altitude >= 10000 ? 1 : 0;
        if (nextZone > zone && (nextZone !== 2 || fighting || spaceVisit)) {
          notice(t, ['', '穿越云顶 · 银河', fighting ? '发现异星舰队' : '异星舰队 · 和平相遇', '飞离银河系', '发现黑洞 · 避开暗核'][nextZone]);
          if (nextZone === 4) beep([440, 330]);
        }
        zone = nextZone;
        // 以首次穿越大气层的朝向固定太阳，之后转动机头不会带动它。
        if (!t.spaceFrame) t.sun = null;
        else if (mode === 'roam' && !t.sun) {
          const axis = new THREE.Vector3(.235, -.045, -1).normalize().applyQuaternion(t.spaceFrame.clone().invert());
          t.sun = { axis, hits: 0, hitAt: -100, burstAt: null };
        }
        task = drills.update(t, inputs);
        if (t.dropletPass && passStarted === null) {
          passStarted = t.time;
          syncBattle();
          if (t.freeFX) t.freeFX.burst = t.freeFX.impact = null;
          $('flight-deck').classList.toggle('droplet-pass', true);
          notice(t, '静默掠过 · 双方停火', 3.2);
        } else if (!t.dropletPass && passStarted !== null) {
          passStarted = null;
          syncBattle();
        }
        // 把转折点放在回放末尾前两秒，保留完整的入场和离场。
        if (passStarted !== null && t.time - passStarted >= 4.35 && best?.label !== '水滴舰队') {
          highlight(t, '水滴舰队', 450);
        }
        t.drill = t.dropletPass ? null : task;
        if (fighting) {
          const before = t.structure;
          rival.update(t, task);
          if (task.solarAim && (task.launched || task.fired)) {
            // 命中时替换记录，让已经保存的回放帧保留当时的日面。
            const hits = task.launched ? 6 : t.sun.hits + 1;
            t.sun = { ...t.sun, hits, hitAt: t.time, burstAt: hits >= 6 ? t.time : null };
            if (hits >= 6) {
              notice(t, '日冕爆发 · 冲击波', 2.8);
              highlight(t, '日冕爆发', 700);
              beep([196, 294, 392, 784]);
            }
          }
          if (task.defense === 'damage') {
            damageAt = t.time;
            notice(t, '机体受损  −' + (before - t.structure) + '%', 1.35);
          } else if (task.defense === 'evade') {
            evades++;
            notice(t, '干扰已避开', 1);
          } else if (task.defense === 'interrupt') interrupts++;
          if (task.hit || task.launched || task.fired || task.warning || task.defense) {
            window.AirshowFreeFeedback.combat(getAudio(), task);
          }
          if (t.freeFX.burst && task.alien !== t.freeFX.burst.alien) t.freeFX.burst = null;
          // 飞行时钟驱动准星反馈，暂停时停在当前帧，恢复后不重播。
          if (task.hit) {
            hitUntil = t.time + .24;
            t.freeFX.impact = { time: t.time, heavy: task.heavy, shattered: !!task.kill, target: task.contact, alien: task.alien };
          } else if (t.freeFX.impact && (t.time - t.freeFX.impact.time > .42 || task.alien !== t.freeFX.impact.alien)) {
            t.freeFX.impact = null;
          }
          if (task.kill) {
            t.freeFX.burst = { ...task.kill, time: t.time };
            kills++;
            bestChain = Math.max(bestChain, task.kill.combo);
            const label = task.kill.alien ? '击落' + alienNames[task.kill.kind]
              : task.kill.elite ? '击落王牌' : task.kill.combo > 1 ? '连续击落 ×' + task.kill.combo : '击落靶机';
            const result = task.supply ? (t.structure > before ? '清队 · 已修复' : '清队 · 已补给')
              : task.defense === 'interrupt' ? '干扰已打断' : label;
            notice(t, result + '  +' + task.kill.points, task.supply ? 2.2 : 1.35);
            highlight(t, label, 500 + task.kill.combo * 100);
          }
          // 干扰命中与击碎另一架投影可能同帧发生，先记完本帧的击落和高光。
          if (t.structure <= 0) {
            t.state = 'incident';
            t.reason = '机体完整度归零。转向、翻滚或击碎红标投影可避开干扰。';
            return;
          }
        }
        if (task?.escortHit) notice(t, '运输机受损 · 剩余 ' + task.integrity + '%', 1.4);
        if (task?.passed) {
          scene.playGatePass(task.passed, task.radius, now);
          beep([880, 1320]);
          highlight(t, '低空穿门', 150);
        }
        if (task?.done) {
          const result = task;
          attempt++;
          if (result.success) wins++;
          lastResult = names[mode] + (result.success ? '达标' : '未达标') +
            (result.mode === 'race' && result.missed ? ' · 漏过第' + result.missed + '门' : '') + '  +' + result.score;
          if (result.success) highlight(t, names[mode], 500);
          select('roam', t);
          notice(t, lastResult + '  ·  恢复自由探索', 4);
        } else if (mode === 'roam' && !fighting && !t.dropletPass) {
          if (task && !traffic) {
            notice(t, task.hint);
            highlight(t, '彩烟交汇', 60);
          }
          traffic = Boolean(task);
        } else if (task?.active && task.progress >= .5 && !halfway) {
          halfway = true;
          highlight(t, names[mode], 180);
        }
        if (sonic) {
          if (t.time >= callUntil) notice(t, '突破音速');
          highlight(t, '突破音速', 350);
        }
        if ((t.clearance ?? t.altitude) < 135 && t.verticalSpeed < -36 && !t.gearTarget && t.time - warnedAt > 15) {
          notice(t, '注意高度');
          warnedAt = t.time;
        }
      }
      if (event) {
        highlight(t, event.label, event.points);
        beep([660 + event.combo * 85, 990 + event.combo * 85]);
        notice(t, event.label + '   +' + event.points + (event.combo > 1 ? '   连击 ×' + event.combo : ''));
      }
    }

    // 长时间漫游也只保存最近几秒与本局权重最高的一个片段，不录制视频流。
    function save(frame) {
      frame.traffic = drills.capture();
      if (recent.at(-1)?.time === frame.time) return;
      recent.push(frame);
      while (recent[0].time < frame.time - 6.5) recent.shift();
      if (candidate) {
        best = { ...candidate, frames: recent.slice() };
        candidate = null;
      } else if (best && frame.time <= best.time + 2) best.frames.push(frame);
    }

    function snapshot() {
      const info = stunts.snapshot();
      const points = bonus + (task?.score || 0);
      return { mode, alien: spaceVisit || Boolean(task?.alien), ...info, points, score: info.total + points, wins, attempt,
        evades, interrupts, threat: task?.threat?.label, primary: task?.primary, special: task?.special,
        kills, bestChain, wave: task?.wave, roundKills: task?.kills, missileCooldown: task?.missileCooldown,
        ammo: task?.ammo, missiles: task?.missiles, reload: task?.reload, cleared: task?.cleared,
        squad: passStarted !== null ? '水滴舰队' : task?.squad, dropletPass: passStarted !== null,
        wingmen: task?.wingmen, remaining: task?.remaining, progress: task?.progress, active: task?.active, lastResult };
    }

    function renderMarks(t) {
      const burst = t.freeFX?.burst;
      const hit = t.freeFX?.impact;
      const cross = $('combat-impact');
      const focus = hit?.shattered ? burst : hit?.target;
      const age = hit ? (t.time - hit.time) / (hit.shattered ? .35 : hit.heavy ? .26 : .17) : 1;
      cross.hidden = age >= 1 || !focus?.visible || focus.below;
      if (!cross.hidden) {
        cross.style.left = (focus.x * 100).toFixed(2) + '%';
        cross.style.top = (focus.y * 100).toFixed(2) + '%';
        cross.classList.toggle('shattered', hit.shattered);
        cross.classList.toggle('heavy', hit.heavy);
        cross.style.opacity = String(Math.min(1, (1 - age) * 2.3));
        const snap = reduced.matches ? 1 : .86 + .52 * Math.exp(-age * 12) + (hit.shattered ? age * .85 : 0);
        cross.style.transform = 'translate(-50%,-50%) scale(' + snap + ')';
      }
      const badge = $('combat-points');
      const visible = burst?.visible && t.time - burst.time < .88;
      if (badge.hidden === Boolean(visible)) badge.hidden = !visible;
      if (visible) {
        const u = (t.time - burst.time) / .88;
        badge.style.left = (burst.x * 100).toFixed(2) + '%';
        badge.style.top = (burst.y * 100).toFixed(2) + '%';
        badge.style.opacity = String(Math.min(1, (1 - u) * 4));
        const pop = reduced.matches ? 1 : 1 + .36 * Math.exp(-u * 12);
        badge.style.transform = 'translate(-50%,-' + (196 + (reduced.matches ? 0 : 69 * u)) + '%) scale(' + pop + ')';
        const text = '+' + burst.points + (burst.combo > 1 ? '  连击 ×' + burst.combo : '');
        if (badge.textContent !== text) badge.textContent = text;
      }
      for (let i = 0; i < marks.length; i++) {
        const mark = marks[i], target = task?.targets[i];
        if (mark.hidden === Boolean(target?.visible)) mark.hidden = !target?.visible;
        if (mark.hidden) continue;
        mark.style.opacity = String(target.reveal);
        mark.style.left = (target.x * 100).toFixed(2) + '%';
        mark.style.top = target.below ? '55%' : (target.y * 100).toFixed(2) + '%';
        mark.classList.toggle('below', target.below);
        mark.style.width = target.width + 'px';
        mark.style.height = Math.round(target.width * (target.kind === 'sentinel' ? .87 : .44)) + 'px';
        mark.classList.toggle('ready', target.ready);
        mark.classList.toggle('selected', target.selected);
        mark.classList.toggle('elite', target.elite);
        mark.classList.toggle('charging', target.id === task.threat?.id);
        mark.classList.toggle('struck', target === focus && age < .7);
        const ratio = String(target.hp / target.maxHp);
        if (mark.style.getPropertyValue('--health') !== ratio) mark.style.setProperty('--health', ratio);
        if (target.selected) {
          const range = Math.round(target.position.distanceTo(t.position) * t.metersPerUnit / 10) * 10;
          const lock = task.objective && target.locked ? '锁定 ' : '';
          const caption = lock + (target.alien ? alienNames[target.kind] + ' ' : target.elite ? '王牌 ' : '') + range + ' m';
          if (mark.dataset.range !== caption) mark.dataset.range = caption;
        }
      }
    }

    function renderAmmo(t, read, outside) {
      const seconds = value => (Math.ceil(value * 10) / 10).toFixed(1) + 's';
      const wait = task.missileCooldown > 0 ? seconds(task.missileCooldown) : '';
      read('combat-ammo', String(task.ammo).padStart(2, '0'));
      read('combat-missiles', String(task.missiles).padStart(2, '0'));
      read('combat-reload', task.reload > 0 ? seconds(task.reload) : '/ ' + task.ammoMax);
      read('combat-cooldown', wait || (task.refill > 0 ? '+' + seconds(task.refill) : '/ ' + task.missileMax));
      read('touch-missile-label', wait || task.specialName);
      const health = $('combat-health');
      read('combat-integrity', Math.round(t.structure) + '%');
      health.style.setProperty('--integrity', t.structure + '%');
      health.classList.toggle('critical', t.structure <= 35);
      $('flight-deck').classList.toggle('combat-damaged', t.time - damageAt < .32);
      const active = Math.max(task.guardedUntil, task.surgeUntil, task.frozenUntil) - t.time;
      $('combat-guide').classList.toggle('mission-objective', Boolean(task.objective));
      read('combat-guide', task.objective || (task.solarAim ? '日核 · 命中 ' + t.sun.hits + '/6'
        : t.groundRoll ? '升空后继续试验' : active > 0 ? task.specialName + '  ' + seconds(active)
        : task.threat ? (outside ? '转向或滚转可避开' : '击碎红标可打断干扰') : !task.targets.length ? '继续巡航'
        : task.targets.every(target => target.arriving) ? '编队接近 · 准备接敌'
        : t.time < hitUntil ? '命中' : task.reload > 0 ? '能量补充中' : task.active ? '可连发' : '自由追击'));
      for (const [id, count, max] of [['combat-pulse', task.ammo, task.ammoMax], ['combat-arc', task.missiles, task.missileMax]]) {
        const meter = $(id);
        const ratio = String(count / max);
        if (meter.style.getPropertyValue('--stock') !== ratio) {
          meter.style.setProperty('--stock', ratio);
          meter.classList.toggle('low', count <= max * .25);
        }
      }
    }

    function render(t, read) {
      const info = snapshot();
      read('osd-sortie-mode', t.dropletPass ? '水滴舰队' : task?.alien ? task.label : names[mode]);
      if (fighting) $('flight-deck').classList.toggle('alien-active', info.alien);
      if (mode !== 'quiet') read('osd-flight-state', info.score + ' 分' + (info.combo > 1 ? '  ×' + info.combo : ''));
      const hint = mode !== 'roam' || fighting ? task?.hint || '' : '';
      const danger = t.blackHole && t.gravity > .04;
      const message = danger ? (t.gravity > .8 ? '强引力 · 立即转向加力' : '引力增强 · 加力脱离') : t.time < callUntil ? call : '';
      const alert = task?.threat;
      const outside = alert && !task.targets.some(unit => unit.id === alert.id && unit.visible && !unit.below);
      if ($('free-channel').hidden === Boolean(hint)) $('free-channel').hidden = !hint;
      if ($('free-call').hidden === Boolean(message)) $('free-call').hidden = !message;
      if (hint) {
        if (!fighting) read('free-clock', Math.ceil(task.remaining) + 's');
        const channel = $('free-channel');
        channel.classList.toggle('urgent', !!alert || (!fighting && task.remaining <= 5));
        channel.classList.toggle('metered', !!alert || !fighting);
        const progress = alert ? alert.progress : task.progress;
        channel.style.setProperty('--completion', Math.round(progress * 100) + '%');
        read('free-hint', alert ? (outside ? '视野外' : alert.label) + ' ' + (Math.ceil(alert.remaining * 10) / 10).toFixed(1) +
          's · ' + (t.time < task.frozenUntil ? '凝时中' : '转向闪避') : hint);
        $('free-task').classList.toggle('on-target', Boolean(task.active));
      }
      if (fighting && task) renderAmmo(t, read, outside);
      if (message) read('free-call', message);
    }

    function finish() {
      showBattle(false);
      const info = snapshot();
      const summary = [info.score + ' 分', '特技 ' + info.count + ' 次'];
      if (info.bestCombo > 1) summary.push('最高连击 ×' + info.bestCombo);
      if (kills) summary.push('击落 ' + kills + ' 架' + (bestChain > 1 ? ' · 连击 ×' + bestChain : ''));
      if (evades || interrupts) summary.push('闪避 ' + evades + ' · 打断 ' + interrupts);
      if (attempt) summary.push('试验达标 ' + wins + '/' + attempt);
      $('free-summary').hidden = mode === 'quiet' && !info.score && !attempt;
      $('free-summary').textContent = summary.join('  ·  ');
      $('free-highlight-name').textContent = best?.label || '最后片段';
      const clip = best?.frames || recent;
      if (!clip.length) return [];
      const start = clip[0].time;
      return clip.map(frame => ({ ...frame, time: frame.time - start,
        sun: frame.sun && { ...frame.sun, hitAt: frame.sun.hitAt - start,
          burstAt: frame.sun.burstAt === null ? null : frame.sun.burstAt - start } }));
    }

    return { select, update, save, render, renderMarks, finish, snapshot, hideBattle: () => showBattle(false),
      get mode() { return mode; }, get fighting() { return fighting; } };
  }

  window.AirshowFreeFlight = { create, pick, names, maps };
})();
