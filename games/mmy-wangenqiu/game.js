(() => {
  "use strict";
  let W = 720, H = 720, WALL = 18;
  const STEP = 1 / 120;
  const balls = window.BALL_CATALOG || [];
  const freeBalls = new Set(["feidudu", "naiwa", "laomushi"]);
  const lockLabels = new Map();
  const rules = window.GAME_RULES || {};
  const onlineEnabled = window.ONLINE_CONFIG?.enabled === true;
  const $ = id => document.getElementById(id);
  const canvas = $("arena"), ctx = canvas.getContext("2d");
  const ui = {
    leftSelect: $("leftBall"), rightSelect: $("rightBall"), start: $("startButton"),
    pause: $("pauseButton"), reset: $("resetButton"), sound: $("soundButton"), overlay: $("overlay"),
    timer: $("timer"), round: $("roundLabel"), status: $("status"), log: $("battleLog"),
    modes: { auto: $("autoMode"), story: $("storyMode"), online: $("onlineMode") },
    onlinePanel: $("onlinePanel"), onlineStatus: $("onlineStatus"), onlineAddress: $("onlineAddress"),
    createRoom: $("createRoomButton"), joinRoom: $("joinRoomButton"), roomCode: $("roomCodeInput"),
    roomCodeDisplay: $("roomCodeDisplay"), roomCodeOutput: $("roomCodeOutput"), match: $("matchButton"), cancelMatch: $("cancelMatchButton"),
    rightWrap: $("rightSelectWrap"), versus: $("versusLabel"), leftLabel: $("leftSelectLabel"), touch: $("touchControls"), joystick: $("joystick"), stick: $("stick"),
    tripleStatus: $("tripleStatus"), checkTriple: $("checkTriple"), videoLink: $("videoLink"),
    groupUnlock: $("groupUnlock"), groupStatus: $("groupStatus"), groupVideo: $("groupVideo"), checkGroup: $("checkGroup"),
    rankButton: $("rankButton"), smallRankButton: $("smallRankButton"), rankStatus: $("rankStatus"), rankList: $("rankList"),
    mapSize: $("mapSize"), format: $("fightFormat"), extra: [$("left2"), $("left3"), $("right2"), $("right3")]
  };
  const images = new Map();
  let state = "idle", fighters = [];
  let elapsed = 0, round = 1, accumulator = 0, previousFrame = 0;
  let audioContext = null, soundEnabled = true;
  let mode = "auto", stage = 1, storyWon = false, tripleUnlocked = false, onlineRole = null, onlineSelfSide = 0;
  let groupUnlocked = false;
  let onlineHostBall = "", onlineGuestBall = "", onlineOtherTriple = false, onlineSendClock = 0, remoteInput = { x: 0, y: 0 };
  let onlinePending = false, onlineRequestId = 0;
  let remoteVisuals = null;
  const keys = new Set(), joystickInput = { x: 0, y: 0 };
  const online = window.createOnlineClient(handleOnlineMessage);
  let rankRequestId = 0, rankOpenBoard = 0;

  const random = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const norm = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
  const effects = window.createBattleEffects({ sound: kind => sound(kind) });
  const seconds = () => Math.max(0, Math.ceil((rules.roundSeconds || 90) - elapsed));
  function preload(path) {
    if (!path || images.has(path)) return;
    const img = new Image();
    images.set(path, img);
    img.src = path;
  }
  balls.forEach(item => { preload(item.image); preload(item.ability?.summonImage); });

  function sound(kind, voiceText) {
    if (!soundEnabled) return;
    if (kind === "voice" && voiceText && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(voiceText);
        utterance.lang = "zh-CN"; utterance.rate = 1.12; utterance.volume = .45;
        window.speechSynthesis.speak(utterance);
      } catch (_) { /* 语音不可用时保留合成音效。 */ }
    }
    effects.play(kind, audioContext);
  }
  function heal(f, amount) { const before = f.hp; f.hp = Math.min(f.type.hp, f.hp + amount); const actual = f.hp - before; if (actual > 0) effects.heal(f, actual); return actual; }
  let abilities = createAbilitySystem();
  function createAbilitySystem() {
    return window.createAbilitySystem({ W, H, WALL, scale: 1, random, clamp, log, burst, damage, heal, sound, castEffect: effects.cast, drawPortrait: coverImage, now: () => elapsed });
  }

  function log(message) {
    const li = document.createElement("li");
    li.textContent = message;
    ui.log.prepend(li);
    while (ui.log.children.length > 7) ui.log.lastChild.remove();
    if (mode === "online" && onlineRole === "host") online.send({ type: "event", text: message });
  }
  function fighterFrom(id, side) {
    const base = balls.find(x => x.id === id) || balls[0];
    const type = window.ballForArena ? window.ballForArena(base, W) : base;
    if (!type) return null;
    const direction = side === 0 ? 1 : -1;
    const heading = Math.atan2(.6, .8) + random(-.48, .48);
    return {
      type, side, x: W * (side === 0 ? 172 / 720 : 548 / 720), y: H * (side === 0 ? 285 / 720 : 435 / 720) + random(-H * .035, H * .035),
      vx: direction * type.speed * Math.cos(heading), vy: direction * type.speed * Math.sin(heading),
      hp: type.hp, attackUntil: 0, attackMultiplier: 1, speedUntil: 0, speedMultiplier: 1, shieldUntil: 0, shieldHits: 0,
      nextHit: 0, contactHits: new Map(), flash: 0, trail: []
    };
  }
  const isGroup = () => mode === "auto" && ui.format.value !== "duel";
  const selectedIds = () => ui.format.value === "boss" ? [ui.leftSelect.value, ui.rightSelect.value, ui.extra[2].value, ui.extra[3].value] : ui.format.value === "team" ? [ui.leftSelect.value, ui.extra[0].value, ui.extra[1].value, ui.rightSelect.value, ui.extra[2].value, ui.extra[3].value] : [ui.leftSelect.value, ui.rightSelect.value];
  function updateHud() {
    if (isGroup()) {
      for (const [side,name] of [[0,"left"],[1,"right"]]) { const team=fighters.filter(f=>f.side===side), hp=team.reduce((v,f)=>v+Math.max(0,f.hp),0), max=team.reduce((v,f)=>v+f.type.hp,0); $(name+"Name").textContent=side===0 && ui.format.value==="boss" ? "BOSS · "+team[0].type.name : side===0 ? "左队" : ui.format.value==="boss" ? "挑战联盟" : "右队"; $(name+"HpText").textContent=`${Math.ceil(hp)} / ${Math.ceil(max)}`; $(name+"HpBar").style.width=`${100*hp/max}%`; $(name+"Buff").textContent=team.map(f=>`${f.type.name} ${Math.ceil(Math.max(0,f.hp))}`).join(" · "); }
      ui.timer.textContent=seconds(); ui.round.textContent=ui.format.value==="boss"?"BOSS 战":"小队战"; return;
    }
    for (const [index, side] of ["left", "right"].entries()) {
      const f = fighters[index];
      if (!f) continue;
      $(side + "Name").textContent = f.type.name;
      $(side + "HpText").textContent = `${Math.ceil(f.hp)} / ${f.type.hp}`;
      $(side + "HpBar").style.width = `${100 * clamp(f.hp / f.type.hp, 0, 1)}%`;
      const buffs = [];
      if (f.attackUntil > elapsed) buffs.push("强化中");
      if (f.speedUntil > elapsed) buffs.push("加速中");
      if (f.shieldHits && f.shieldUntil > elapsed) buffs.push(`护盾 ${f.shieldHits}`);
      if (f.stunnedUntil > elapsed) buffs.push("被定身");
      if (f.poisonUntil > elapsed) buffs.push("中毒");
      if (f.slowUntil > elapsed) buffs.push(`冰霜减速 ${Math.round((1 - f.slowFactor) * 100)}%`);
      if (f.type.ability?.kind === "frost") buffs.push(`冰霜命中 ${f.frostHits}/3`);
      if (f.invincibleUntil > elapsed) buffs.push("无敌运球");
      if (f.type.ability?.kind === "stances") buffs.push(`${f.weaponForm === 1 ? "刀形态 · 范围伤害" : "盾形态 · 减伤 40% · 反伤 25%"} · ${Math.max(0, Math.ceil(f.abilityReadyAt - elapsed))}秒后切换`);
      else if (f.type.ability) buffs.push(f.abilityReadyAt <= elapsed ? "技能就绪" : `技能 ${Math.ceil(f.abilityReadyAt - elapsed)}秒`);
      $(side + "Buff").textContent = buffs.join(" · ") || "普通状态";
    }
    ui.timer.textContent = seconds();
    ui.round.textContent = mode === "story" ? `第 ${stage} 关` : mode === "online" ? "联机" : `第 ${round} 局`;
  }
  function setOverlay(kicker, title, detail) {
    ui.overlay.innerHTML = "";
    for (const [tag, value, className] of [["span", kicker, "overlay-kicker"], ["strong", title, ""], ["small", detail, ""]]) {
      const node = document.createElement(tag);
      node.textContent = value;
      if (className) node.className = className;
      ui.overlay.appendChild(node);
    }
    ui.overlay.classList.remove("hidden");
  }
  function fresh() {
    let left = ui.leftSelect.value, right = ui.rightSelect.value;
    if (mode === "story") {
      const index = balls.findIndex(ball => ball.id === left);
      right = balls[(index + stage) % balls.length]?.id || right;
    } else if (mode === "online") { left = onlineHostBall; right = onlineGuestBall; }
    fighters = [fighterFrom(left, 0), fighterFrom(right, 1)];
    if (isGroup()) {
      const ids=selectedIds(), boss=ui.format.value==="boss";
      fighters=ids.map((id,i)=>fighterFrom(id,boss ? (i===0?0:1) : (i<3?0:1)));
      for(const [i,f] of fighters.entries()) { const index=boss ? i-1 : i%3; f.x=W*(f.side===0?.23:.77); f.y=H*(boss && f.side===0?.5:.2+index*.3); }
      if(boss) { const f=fighters[0]; f.type={...f.type,hp:f.type.hp*3}; f.hp=f.type.hp; f.bossSkillMultiplier=3; }
    }
    if (mode === "story" && fighters[1]) {
      const enemy = fighters[1], level = stage - 1;
      enemy.type = { ...enemy.type, hp: Math.round(enemy.type.hp * (1 + level * .11)), attack: enemy.type.attack * (1 + level * .055),
        speed: Math.min(408, enemy.type.speed * (1 + level * .025)) };
      enemy.hp = enemy.type.hp;
      enemy.cooldownFactor = Math.max(.62, 1 - level * .03);
    }
    if (mode === "story" && fighters[0]) fighters[0].cooldownFactor = tripleUnlocked ? .5 : 1;
    if (mode === "online") {
      if (fighters[onlineSelfSide]) fighters[onlineSelfSide].cooldownFactor = tripleUnlocked ? .5 : 1;
      if (fighters[1 - onlineSelfSide]) fighters[1 - onlineSelfSide].cooldownFactor = onlineOtherTriple ? .5 : 1;
    }
    effects.reset(); elapsed = 0; accumulator = 0;
    abilities.reset(fighters);
    updateHud();
  }
  async function start() {
    if (mode === "online") return;
    const requestedMode = mode;
    const requestedFormat = ui.format.value;
    const selected = mode === "auto" ? selectedIds() : [ui.leftSelect.value];
    if (isGroup() && ui.format.value === "boss" && new Set(selected).size !== 4) { ui.status.textContent="BOSS 和三名挑战者请选择不同角色"; return; }
    if (isGroup()) {
      await refreshGroupTriple();
      if (mode !== requestedMode || ui.format.value !== requestedFormat) return;
      if (!groupUnlocked) {
        ui.status.textContent = "BOSS 和小队模式尚未解锁";
        setOverlay("LOCKED", "BOSS 和小队模式尚未解锁", "请给模式指定视频点赞、投 2 枚硬币并收藏");
        return;
      }
    }
    const lockedChoice = selected.find(id => !freeBalls.has(id));
    if (soundEnabled && !audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) audioContext = new AudioCtor();
    }
    audioContext?.resume();
    if (mode === "story" || lockedChoice) await refreshTriple();
    if (mode !== requestedMode || ui.format.value !== requestedFormat || selected.some((id, i) => id !== (mode === "auto" ? selectedIds() : [ui.leftSelect.value])[i])) return;
    if (lockedChoice && !tripleUnlocked) {
      ui.status.textContent = "进阶角色尚未解锁";
      setOverlay("LOCKED", "进阶角色尚未解锁", "请关注作者，给指定视频点赞、投 2 枚硬币并收藏");
      return;
    }
    if (balls.length < 2) { log("请先在 balls.js 中配置至少两颗小球。 "); return; }
    if (mode === "story" && state === "finished" && storyWon) stage++;
    if (mode === "auto" && state === "finished") round++;
    fresh();
    state = "running";
    ui.overlay.classList.add("hidden");
    ui.status.textContent = "对战进行中";
    ui.pause.disabled = false; ui.pause.textContent = "暂停";
    ui.start.textContent = mode === "story" ? "重试本关" : "重新开局";
    ui.leftSelect.disabled = ui.rightSelect.disabled = true;
    ui.format.disabled = true; ui.extra.forEach(s=>s.disabled=true);
    ui.log.replaceChildren();
    log(isGroup() ? `${ui.format.value === "boss" ? "BOSS 战" : "小队战"}开战！` : `${fighters[0].type.name} VS ${fighters[1].type.name}，${mode === "story" ? `第 ${stage} 关` : "开战"}！`);
    sound("start");
  }
  function onlineConfigured() {
    return Boolean(ui.onlineAddress.value.trim() || window.ONLINE_CONFIG.serverUrl) || ["localhost", "127.0.0.1"].includes(location.hostname);
  }
  function updateOnlineButtons() {
    const busy = onlinePending || (mode === "online" && state === "running");
    const canStart = onlineEnabled && onlineConfigured() && !busy;
    ui.createRoom.disabled = ui.joinRoom.disabled = ui.match.disabled = !canStart;
    ui.cancelMatch.disabled = !onlineEnabled || !busy;
    ui.onlineAddress.disabled = ui.roomCode.disabled = !onlineEnabled || busy;
  }
  async function beginOnline(matchMode) {
    if (!onlineEnabled || mode !== "online" || onlinePending || state === "running") return;
    if (!onlineConfigured()) { ui.onlineStatus.textContent = "请先填写 WSS 房间地址"; return; }
    const roomCode = ui.roomCode.value.trim().toUpperCase();
    if (matchMode === "invite_join" && !/^[A-Z2-9]{6}$/.test(roomCode)) {
      ui.onlineStatus.textContent = "请输入好友提供的 6 位房间码"; return;
    }
    const requestId = ++onlineRequestId;
    online.close(); onlineRole = null; state = "idle"; onlinePending = true;
    ui.roomCodeDisplay.hidden = true;
    updateOnlineButtons();
    ui.onlineStatus.textContent = matchMode === "random" ? "正在进入随机匹配…" : matchMode === "invite_create" ? "正在创建邀请房间…" : "正在加入好友房间…";
    if (soundEnabled && !audioContext) { const AudioCtor = window.AudioContext || window.webkitAudioContext; if (AudioCtor) audioContext = new AudioCtor(); }
    audioContext?.resume();
    try {
      await refreshTriple();
      if (mode !== "online" || requestId !== onlineRequestId) return;
      if (!freeBalls.has(ui.leftSelect.value) && !tripleUnlocked) {
        onlinePending = false; updateOnlineButtons(); ui.onlineStatus.textContent = "请先关注作者并完成指定视频两币三连"; return;
      }
      online.match(ui.leftSelect.value, tripleUnlocked, ui.onlineAddress.value, matchMode, roomCode);
    } catch (error) {
      if (requestId !== onlineRequestId) return;
      onlinePending = false; updateOnlineButtons(); ui.onlineStatus.textContent = error.message;
    }
  }
  function reset() {
    if (mode === "online") {
      onlineRequestId++; onlinePending = false; online.close(); onlineRole = null; ui.roomCodeDisplay.hidden = true;
      ui.onlineStatus.textContent = onlineConfigured() ? "邀请好友或随机匹配。" : "请先填写 WSS 房间地址";
    }
    state = "idle"; round = 1; stage = 1; storyWon = false; fresh();
    if (mode === "online") updateOnlineButtons();
    ui.pause.disabled = true; ui.pause.textContent = "暂停";
    ui.start.textContent = mode === "story" ? "开始闯关" : "开始对战";
    ui.leftSelect.disabled = ui.rightSelect.disabled = false;
    ui.format.disabled = false; ui.extra.forEach(s=>s.disabled=false);
    ui.status.textContent = "等待开局";
    ui.log.replaceChildren();
    setOverlay("READY?", mode === "story" ? "选择主角后闯关" : mode === "online" ? "选择主角后联机" : "选择小球后开始",
      mode === "story" ? "操控主角走位，逐关挑战更强的对手" : mode === "online" ? "邀请好友或进入随机匹配" : "它们会自动碰撞，并按冷却释放角色技能");
  }
  function finish(reason) {
    if (state !== "running") return;
    state = "finished";
    const [a, b] = fighters;
    let title;
    if (isGroup()) {
      const sums=[0,1].map(side=>fighters.filter(f=>f.side===side).reduce((n,f)=>n+Math.max(0,f.hp),0));
      title=Math.abs(sums[0]-sums[1])<.01 ? "平局" : (sums[0]>sums[1] ? (ui.format.value==="boss"?"BOSS 获胜！":"左队获胜！") : (ui.format.value==="boss"?"挑战联盟获胜！":"右队获胜！"));
    } else if (mode === "story") {
      storyWon = a.hp > b.hp;
      title = storyWon ? `第 ${stage} 关通过！` : `第 ${stage} 关失败`;
      ui.start.textContent = storyWon ? "下一关" : "重试本关";
      if (storyWon) {
        const board = W === 360 ? 2 : 1;
        const boardName = board === 2 ? "小地图榜" : "标准地图榜";
        if (window.ToyBridge.isHost()) window.ToyBridge.submitStage(stage, board).then(score => {
          ui.rankStatus.textContent = `已记录到${boardName}：最高通过第 ${score} 关`;
        }).catch(error => { ui.rankStatus.textContent = error.message; });
        else ui.rankStatus.textContent = "本地试玩成绩不会进入 B站排行榜";
      }
    } else if (Math.abs(a.hp - b.hp) < .01) title = "平局";
    else title = `${(a.hp > b.hp ? a : b).type.name}获胜！`;
    setOverlay("GAME OVER", title, reason);
    effects.finish(isGroup() ? fighters.find(f=>f.hp>0) : a.hp === b.hp ? null : a.hp > b.hp ? a : b);
    log(`${title} ${reason}`);
    ui.status.textContent = title;
    ui.pause.disabled = true;
    ui.leftSelect.disabled = ui.rightSelect.disabled = false;
    ui.format.disabled = false; ui.extra.forEach(s=>s.disabled=false);
    if (mode === "online") {
      ui.onlineStatus.textContent = "本局结束，可再次匹配";
      if (onlineRole === "host") sendOnlineState();
      updateOnlineButtons();
    }
    updateHud();
  }
  function burst(x, y, color, count = 11) {
    effects.burst(x, y, color, count);
  }
  function damage(f, amount, source = null, allowReflect = true, skillDamage = true) {
    if (skillDamage && allowReflect && source) amount *= (source.owner || source).bossSkillMultiplier || 1;
    if (amount <= 0 || f.hp <= 0 || f.invincibleUntil > elapsed) return 0;
    const sourceKind = (source?.owner || source)?.type.ability?.kind;
    if (f.type.areaReduction && ["voice", "frost", "stances", "train"].includes(sourceKind)) amount *= 1 - f.type.areaReduction;
    if (f.shieldHits > 0 && f.shieldUntil > elapsed) {
      f.shieldHits--;
      burst(f.x, f.y, "#c0a7ff", 10);
      effects.guard(f);
      return 0;
    }
    const guarding = f.type.ability?.kind === "stances" && f.weaponForm === 0;
    const reduction = guarding ? f.type.ability.reduction : 0;
    const actual = Math.min(f.hp, amount * (1 - reduction));
    f.hp -= actual;
    f.flash = .16;
    effects.impact(f, actual, source);
    if (actual > 0 && guarding && allowReflect && source && source !== f) {
      damage(source, amount * (f.type.ability.reflectFraction || .25), f, false);
    }
    return actual;
  }
  function localInput() {
    let x = Number(keys.has("ArrowRight") || keys.has("KeyD")) - Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    let y = Number(keys.has("ArrowDown") || keys.has("KeyS")) - Number(keys.has("ArrowUp") || keys.has("KeyW"));
    if (!x && !y) { x = joystickInput.x; y = joystickInput.y; }
    const length = Math.hypot(x, y);
    return length > 1 ? { x: x / length, y: y / length } : { x, y };
  }
  function controlledInput(side) {
    if (mode === "story") return side === 0 ? localInput() : null;
    if (mode === "online") return side === onlineSelfSide ? localInput() : remoteInput;
    return null;
  }
  function collide() {
    for(let i=0;i<fighters.length;i++) for(let j=i+1;j<fighters.length;j++) {
    const a=fighters[i], b=fighters[j]; if(a.hp<=0 || b.hp<=0) continue;
    const dx = b.x - a.x, dy = b.y - a.y, minDist = a.type.radius + b.type.radius;
    const dist = Math.hypot(dx, dy);
    if (dist >= minDist) continue;
    if (abilities.isDraining(a, b)) continue;
    const n = dist > .001 ? { x: dx / dist, y: dy / dist } : { x: 1, y: 0 };
    const overlap = (minDist - dist) / 2 + .2;
    a.x -= n.x * overlap; a.y -= n.y * overlap;
    b.x += n.x * overlap; b.y += n.y * overlap;
    const relative = (b.vx - a.vx) * n.x + (b.vy - a.vy) * n.y;
    if (relative < 0) {
      const ma = a.type.mass || 1, mb = b.type.mass || 1;
      const impulse = -(1.8 * relative) / (1 / ma + 1 / mb);
      a.vx -= impulse * n.x / ma; a.vy -= impulse * n.y / ma;
      b.vx += impulse * n.x / mb; b.vy += impulse * n.y / mb;
    }
    if(a.side===b.side) continue;
    abilities.onCollision(a, b, elapsed);
    if (isGroup() ? elapsed < (a.contactHits.get(b) || 0) : elapsed < a.nextHit || elapsed < b.nextHit) continue;
    const hitA = damage(a, b.dribble ? 0 : b.type.attack * (b.attackUntil > elapsed ? b.attackMultiplier : 1), b, true, false);
    const hitB = damage(b, a.dribble ? 0 : a.type.attack * (a.attackUntil > elapsed ? a.attackMultiplier : 1), a, true, false);
    if (isGroup()) { a.contactHits.set(b,elapsed+(rules.hitCooldownSeconds || .5)); b.contactHits.set(a,elapsed+(rules.hitCooldownSeconds || .5)); }
    else a.nextHit = b.nextHit = elapsed + (rules.hitCooldownSeconds || .5);
    burst((a.x + b.x) / 2, (a.y + b.y) / 2, "#fff1b2", 15);
    if (hitA > 0 || hitB > 0) log(`碰撞！${a.type.name} -${Math.ceil(hitA)}，${b.type.name} -${Math.ceil(hitB)}`);
    sound("hit");
    updateHud();
    }
  }
  function update(dt) {
    elapsed += dt;
    abilities.beforeMove(dt, elapsed);
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i], other = fighters.filter(x=>x.side!==f.side && x.hp>0).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];
      if(f.hp<=0 || !other) continue;
      if (f.shieldUntil <= elapsed) f.shieldHits = 0;
      f.flash = Math.max(0, f.flash - dt);
      const forced = abilities.movementFor(f, dt, elapsed);
      if (f.stunnedUntil > elapsed && !forced) continue;
      const input = controlledInput(i);
      const moveFactor = (f.speedUntil > elapsed ? f.speedMultiplier : 1) * (f.slowUntil > elapsed ? f.slowFactor : 1);
      if (forced) {
        f.vx = forced.x; f.vy = forced.y;
      } else if (input) {
        const speed = f.type.speed * moveFactor;
        f.vx = input.x * speed; f.vy = input.y * speed;
      } else {
        const aim = abilities.movementTarget(f, other);
        const toward = norm(aim.x - f.x, aim.y - f.y);
        const chase = rules.chaseStrength ?? .19;
        f.vx += toward.x * f.type.speed * chase * dt;
        f.vy += toward.y * f.type.speed * chase * dt;
        const target = f.type.speed * moveFactor;
        const velocity = norm(f.vx, f.vy);
        const current = Math.hypot(f.vx, f.vy);
        const nextSpeed = f.slowUntil > elapsed ? target : current + (target - current) * Math.min(1, dt * 3);
        f.vx = velocity.x * nextSpeed; f.vy = velocity.y * nextSpeed;
      }
      f.x += f.vx * dt; f.y += f.vy * dt;
      const r = f.type.radius;
      let wallHit = false;
      if (f.x < WALL + r) { f.x = WALL + r; f.vx = Math.abs(f.vx); wallHit = true; }
      if (f.x > W - WALL - r) { f.x = W - WALL - r; f.vx = -Math.abs(f.vx); wallHit = true; }
      if (f.y < WALL + r) { f.y = WALL + r; f.vy = Math.abs(f.vy); wallHit = true; }
      if (f.y > H - WALL - r) { f.y = H - WALL - r; f.vy = -Math.abs(f.vy); wallHit = true; }
      if (wallHit) { abilities.onWallHit(f, elapsed); effects.wall(f.x, f.y, f.type.color); }
      if (!f.trail.length || Math.hypot(f.x - f.trail[0].x, f.y - f.trail[0].y) > 10) f.trail.unshift({ x: f.x, y: f.y });
      f.trail.length = Math.min(f.trail.length, 7);
    }
    collide();
    if (state !== "running") { updateHud(); return; }
    abilities.update(dt, elapsed);
    for (const f of fighters) {
      const r = f.type.radius;
      if (f.x < WALL + r) { f.x = WALL + r; f.vx = Math.abs(f.vx); }
      if (f.x > W - WALL - r) { f.x = W - WALL - r; f.vx = -Math.abs(f.vx); }
      if (f.y < WALL + r) { f.y = WALL + r; f.vy = Math.abs(f.vy); }
      if (f.y > H - WALL - r) { f.y = H - WALL - r; f.vy = -Math.abs(f.vy); }
    }
    if ([0,1].some(side => !fighters.some(f => f.side===side && f.hp>0))) finish("一方全部倒下");
    else if (elapsed >= (rules.roundSeconds || 90)) finish("时间到，按剩余生命值判定");
    if (Math.floor(elapsed * 10) !== Math.floor((elapsed - dt) * 10)) updateHud();
  }
  function circle(x, y, radius, fill) {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  }
  function coverImage(path, x, y, r) {
    const img = images.get(path);
    if (!img || !img.complete || !img.naturalWidth) return false;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img, sx, sy, side, side, x - r, y - r, r * 2, r * 2);
    ctx.restore(); return true;
  }
  function drawArena() {
    const scale = W / 720;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1c2b3e"); bg.addColorStop(1, "#132033");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#ffffff0c"; ctx.lineWidth = 1;
    for (let x = 48 * scale; x < W; x += 48 * scale) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 48 * scale; y < H; y += 48 * scale) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = "#88a5ca3d"; ctx.lineWidth = 3 * scale; ctx.strokeRect(WALL, WALL, W - WALL * 2, H - WALL * 2);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 76 * scale, 0, Math.PI * 2); ctx.strokeStyle = "#ffffff12"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2, WALL); ctx.lineTo(W / 2, H - WALL); ctx.stroke();
  }
  function drawFighter(f) {
    const r = f.type.radius;
    f.trail.forEach((p, i) => circle(p.x, p.y, r * (.58 - i * .05), f.type.color + "18"));
    ctx.save();
    if (f.flash > 0) { const scale = 1 + Math.sin(f.flash / .16 * Math.PI) * .07; ctx.translate(f.x, f.y); ctx.scale(scale, scale); ctx.translate(-f.x, -f.y); }
    ctx.shadowColor = f.type.color; ctx.shadowBlur = 24;
    circle(f.x, f.y, r + 5, f.flash ? "#ffffff" : f.type.color);
    ctx.shadowBlur = 0;
    const grad = ctx.createRadialGradient(f.x - r * .4, f.y - r * .5, 2, f.x, f.y, r);
    grad.addColorStop(0, "#ffffff"); grad.addColorStop(.13, f.type.color); grad.addColorStop(1, "#27354c");
    circle(f.x, f.y, r, grad);
    if (f.type.appearance === "fatfish") {
      ctx.fillStyle = "#55b9c7"; ctx.beginPath(); ctx.moveTo(f.x - r * .55, f.y); ctx.lineTo(f.x - r * 1.08, f.y - r * .48); ctx.lineTo(f.x - r * 1.08, f.y + r * .48); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#9ce5e5"; ctx.beginPath(); ctx.ellipse(f.x, f.y, r * .9, r * .8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e4f8e8"; ctx.beginPath(); ctx.ellipse(f.x + r * .07, f.y + r * .28, r * .65, r * .4, 0, 0, Math.PI * 2); ctx.fill();
      circle(f.x + r * .38, f.y - r * .22, r * .16, "#fff"); circle(f.x + r * .42, f.y - r * .2, r * .08, "#163747");
      ctx.strokeStyle = "#3c8397"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x + r * .54, f.y + r * .05, r * .15, .2, Math.PI * .8); ctx.stroke();
    } else if (f.type.appearance === "stances") {
      circle(f.x, f.y, r - 2, f.weaponForm === 1 ? "#704b35" : "#314e68");
      ctx.fillStyle = f.weaponForm === 1 ? "#ffe2a4" : "#b8e6ff"; ctx.font = "bold 25px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(f.weaponForm === 1 ? "刀" : "盾", f.x, f.y + 9);
      if (f.weaponForm === 0) {
        ctx.strokeStyle = "#9cd9ff"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(f.x, f.y - r - 9); ctx.lineTo(f.x + r + 9, f.y - r * .6); ctx.lineTo(f.x + r + 6, f.y + r * .35);
        ctx.quadraticCurveTo(f.x + r, f.y + r, f.x, f.y + r + 13); ctx.quadraticCurveTo(f.x - r, f.y + r, f.x - r - 6, f.y + r * .35);
        ctx.lineTo(f.x - r - 9, f.y - r * .6); ctx.closePath(); ctx.stroke();
      }
    } else if (f.type.appearance === "ice") {
      circle(f.x, f.y, r - 2, "#bdefff");
      ctx.strokeStyle = "#65bfec"; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(f.x, f.y - r * .52); ctx.lineTo(f.x + Math.cos(a) * r * .25, f.y - r * .52 + Math.sin(a) * r * .25); ctx.stroke(); }
      circle(f.x - r * .3, f.y, r * .1, "#194766"); circle(f.x + r * .3, f.y, r * .1, "#194766");
      circle(f.x - r * .5, f.y + r * .22, r * .13, "#7bcfe9"); circle(f.x + r * .5, f.y + r * .22, r * .13, "#7bcfe9");
      ctx.strokeStyle = "#194766"; ctx.beginPath(); ctx.arc(f.x, f.y + r * .18, r * .19, 0, Math.PI); ctx.stroke();
    } else if (!coverImage(f.type.image, f.x, f.y, r - 2)) {
      circle(f.x - r * .28, f.y - r * .16, r * .09, "#142033");
      circle(f.x + r * .28, f.y - r * .16, r * .09, "#142033");
    }
    if (f.flash > 0) { ctx.globalAlpha = f.flash * 1.8; circle(f.x, f.y, r - 2, "#fff"); ctx.globalAlpha = 1; }
    if (f.type.ability) {
      const full = window.Combat.skillDelay(f, f.type.ability.cooldown);
      const progress = clamp(1 - (f.abilityReadyAt - elapsed) / full, 0, 1);
      ctx.strokeStyle = f.type.color + "99"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 8, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2); ctx.stroke();
    }
    if (f.type.ability?.kind === "stances" && f.weaponForm === 0) {
      ctx.strokeStyle = "#a8dfff"; ctx.lineWidth = 3; ctx.setLineDash([12, 7]);
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 12, elapsed, elapsed + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (f.shieldHits && f.shieldUntil > elapsed) {
      ctx.strokeStyle = "#c0a7ff"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 10, 0, Math.PI * 2); ctx.stroke();
    }
    if (f.stunnedUntil > elapsed) {
      ctx.strokeStyle = "#ffb3d4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 9, -.4, Math.PI + .8); ctx.stroke();
    }
    if (f.invincibleUntil > elapsed || f.poisonUntil > elapsed) {
      ctx.strokeStyle = f.invincibleUntil > elapsed ? "#ffdf87" : "#b4e76a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(f.x, f.y, r + 12, 0, Math.PI * 2); ctx.stroke();
    }
    if (f.slowUntil > elapsed) {
      ctx.strokeStyle = "#99eaff"; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + elapsed * .25; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * (r + 6), f.y + Math.sin(a) * (r + 6)); ctx.lineTo(f.x + Math.cos(a) * (r + 15), f.y + Math.sin(a) * (r + 15)); ctx.stroke(); }
    }
    ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f8fbff";
    ctx.fillText(f.type.name, f.x, f.y - r - 15);
    ctx.restore();
  }
  function render() {
    ctx.fillStyle = "#132033"; ctx.fillRect(0, 0, W, H);
    ctx.save(); const offset = effects.offset(); ctx.translate(offset.x, offset.y);
    drawArena();
    if (mode === "online" && onlineRole === "guest") drawRemoteVisuals("behind");
    else abilities.draw(ctx, elapsed, "behind");
    fighters.filter(f=>f.hp>0).forEach(f=>{ drawFighter(f); if(isGroup()){ const r=f.type.radius; ctx.fillStyle="#101827";ctx.fillRect(f.x-r,f.y-r-12,2*r,5);ctx.fillStyle=f.side===0?"#ff9a85":"#80bdff";ctx.fillRect(f.x-r,f.y-r-12,2*r*clamp(f.hp/f.type.hp,0,1),5); } });
    if (mode === "online" && onlineRole === "guest") drawRemoteVisuals("front");
    else abilities.draw(ctx, elapsed, "front");
    effects.draw(ctx); ctx.restore();
  }
  function drawRemoteVisuals(layer) {
    const v = remoteVisuals;
    if (!v) return;
    ctx.save();
    if (layer === "behind") {
      for (const t of v.tracks || []) {
        if (!Array.isArray(t.points) || t.points.length < 2) continue;
        ctx.beginPath(); t.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.strokeStyle = "#91b9df"; ctx.lineWidth = 13; ctx.stroke();
      }
      for (const b of v.blocks || []) {
        ctx.fillStyle = ["#453c64", "#514660", "#334c5e"][b.style] || "#453c64";
        ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = "#d0bdf6"; ctx.lineWidth = 4; ctx.strokeRect(b.x, b.y, b.w, b.h);
        if (b.hitsLeft === 1) {
          ctx.strokeStyle = "#ffd8a8"; ctx.lineWidth = 3; ctx.beginPath();
          ctx.moveTo(b.x + b.w * .62, b.y + 3); ctx.lineTo(b.x + b.w * .46, b.y + b.h * .42);
          ctx.lineTo(b.x + b.w * .57, b.y + b.h * .6); ctx.lineTo(b.x + b.w * .36, b.y + b.h - 3); ctx.stroke();
        }
      }
    } else {
      window.drawSpecialEffects(ctx, v, coverImage);
      for (const p of v.foods || []) circle(p.x, p.y, 9, "#ffd374");
      for (const p of v.riders || []) { circle(p.x, p.y, 16, "#ffad60"); ctx.fillStyle = "#4a322e"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.fillText("骑", p.x, p.y + 5); }
      for (const p of v.milks || []) circle(p.x, p.y, [20, 12, 7][p.level] || 7, "#e5fff7");
      for (const p of v.trains || []) circle(p.x, p.y, 21, "#6aa7e8");
      for (const p of v.voices || []) { ctx.strokeStyle = "#ff9bc5"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0, p.radius), 0, Math.PI * 2); ctx.stroke(); }
      for (const p of v.drains || []) { ctx.strokeStyle = "#ec6f92"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.tx, p.ty); ctx.stroke(); }
    }
    ctx.restore();
  }
  function frame(time) {
    if (!previousFrame) previousFrame = time;
    const dt = Math.min((time - previousFrame) / 1000, .05);
    previousFrame = time;
    effects.update(state === "paused" ? 0 : dt);
    if (state === "finished") for (const f of fighters) f.flash = Math.max(0, (f.flash || 0) - dt);
    if (state === "running") {
      if (!(mode === "online" && onlineRole === "guest")) {
        accumulator += dt - effects.consumeHitstop(dt);
        while (accumulator >= STEP && state === "running") { update(STEP); accumulator -= STEP; }
      }
      if (mode === "online") {
        onlineSendClock += dt;
        if (onlineSendClock >= .05) {
          onlineSendClock = 0;
          if (onlineRole === "guest") online.send({ type: "input", ...localInput() });
          else if (onlineRole === "host") sendOnlineState();
        }
      }
    }
    render(); requestAnimationFrame(frame);
  }
  function sendOnlineState() {
    online.send({ type: "state", phase: state, elapsed, title: ui.status.textContent,
      fighters: fighters.map(f => ({ x: f.x, y: f.y, vx: f.vx, vy: f.vy, hp: f.hp, abilityReadyAt: f.abilityReadyAt, stunnedUntil: f.stunnedUntil,
        invincibleUntil: f.invincibleUntil, poisonUntil: f.poisonUntil, slowUntil: f.slowUntil, slowFactor: f.slowFactor, frostHits: f.frostHits, weaponForm: f.weaponForm })),
      visuals: abilities.snapshot() });
  }
  function handleOnlineMessage(message) {
    if (mode !== "online") return;
    if (message.type === "waiting") { ui.onlineStatus.textContent = "随机匹配中，正在寻找另一位玩家…"; return; }
    if (message.type === "room_created") {
      if (!/^[A-Z2-9]{6}$/.test(message.roomCode || "")) return;
      ui.roomCodeOutput.textContent = message.roomCode;
      ui.roomCodeDisplay.hidden = false;
      ui.onlineStatus.textContent = "邀请房间已创建，等待好友加入…";
      return;
    }
    if (message.type === "room_error") {
      onlineRequestId++; onlinePending = false; online.close(); updateOnlineButtons();
      ui.onlineStatus.textContent = String(message.message || "无法加入房间");
      return;
    }
    if (message.type === "matched") {
      if (!["host", "guest"].includes(message.role)) return;
      onlinePending = false;
      onlineRole = message.role; onlineSelfSide = onlineRole === "host" ? 0 : 1;
      onlineHostBall = onlineRole === "host" ? message.selfBall : message.otherBall;
      onlineGuestBall = onlineRole === "guest" ? message.selfBall : message.otherBall;
      onlineOtherTriple = message.otherTriple === true;
      remoteInput = { x: 0, y: 0 }; onlineSendClock = 0;
      fresh(); state = "running";
      ui.overlay.classList.add("hidden"); ui.leftSelect.disabled = true;
      updateOnlineButtons(); ui.pause.disabled = true;
      ui.onlineStatus.textContent = onlineRole === "host" ? "匹配成功：你是房主，操控左侧球" : "匹配成功：你操控右侧球";
      ui.status.textContent = "联机对战进行中";
      ui.log.replaceChildren(); log("已匹配对手，开始联机对战！");
      sound("start"); return;
    }
    if (message.type === "input" && onlineRole === "host") {
      const x = Number(message.x), y = Number(message.y);
      if (Number.isFinite(x) && Number.isFinite(y)) remoteInput = { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
      return;
    }
    if (message.type === "bonus" && onlineRole === "host") {
      applyCooldownFactor(fighters[1], message.verified === true ? .5 : 1);
      return;
    }
    if (message.type === "state" && onlineRole === "guest" && Array.isArray(message.fighters) && message.fighters.length === 2) {
      elapsed = Number.isFinite(message.elapsed) ? clamp(message.elapsed, 0, rules.roundSeconds || 90) : elapsed;
      for (let i = 0; i < 2; i++) {
        const source = message.fighters[i], target = fighters[i];
        if (!target || !source) continue;
        for (const key of ["x", "y", "vx", "vy", "hp", "abilityReadyAt", "stunnedUntil", "invincibleUntil", "poisonUntil", "slowUntil", "slowFactor", "frostHits", "weaponForm"])
          if (Number.isFinite(source[key])) target[key] = source[key];
      }
      remoteVisuals = message.visuals && typeof message.visuals === "object" ? message.visuals : null;
      updateHud();
      if (message.phase === "finished" && state !== "finished") {
        state = "finished"; ui.status.textContent = String(message.title || "对战结束");
        setOverlay("GAME OVER", ui.status.textContent, "联机对战结束");
        ui.onlineStatus.textContent = "本局结束，可再次匹配"; updateOnlineButtons();
      }
      return;
    }
    if (message.type === "event" && onlineRole === "guest") { log(String(message.text || "").slice(0, 100)); return; }
    if (message.type === "opponent_left") {
      state = "idle"; ui.status.textContent = "对手已离开"; ui.onlineStatus.textContent = "对手已离开，可以重新匹配";
      setOverlay("DISCONNECTED", "对手已离开", "可邀请好友或随机匹配");
      onlinePending = false; onlineRole = null; updateOnlineButtons();
      return;
    }
    if (message.type === "error" || message.type === "closed") {
      if (!onlinePending && !onlineRole) return;
      onlineRequestId++; onlinePending = false; onlineRole = null; online.close();
      if (state === "running") { state = "idle"; setOverlay("DISCONNECTED", "连接已断开", "可重新联机"); }
      updateOnlineButtons();
      ui.onlineStatus.textContent = message.type === "error" ? message.message || "联机出错" : "房间连接已断开，请重新尝试";
    }
  }
  function updateCharacterLocks() {
    for (const select of [ui.leftSelect, ui.rightSelect, ...ui.extra]) for (const option of select.children) {
      const type = balls.find(ball => ball.id === option.value);
      if (!type) continue;
      const locked = !freeBalls.has(type.id) && !tripleUnlocked;
      option.disabled = locked;
      option.textContent = locked ? `${type.name} 🔒` : type.name;
    }
    for (const [id, badge] of lockLabels) badge.hidden = freeBalls.has(id) || tripleUnlocked;
  }
  async function refreshTriple() {
    const video = window.ToyBridge.bvid();
    ui.videoLink.hidden = !/^BV[0-9A-Za-z]{10}$/.test(video);
    ui.tripleStatus.textContent = "正在核验关注与两币三连…";
    const result = await window.ToyBridge.checkTriple();
    tripleUnlocked = result.unlocked === true;
    ui.tripleStatus.textContent = result.message;
    updateCharacterLocks();
    if (!tripleUnlocked && ["running", "paused"].includes(state) &&
      (mode === "auto" ? fighters.some(f => f && !freeBalls.has(f.type.id)) :
        mode === "story" && fighters[0] && !freeBalls.has(fighters[0].type.id))) {
      state = "idle";
      ui.pause.disabled = true;
      ui.leftSelect.disabled = ui.rightSelect.disabled = false;
    ui.format.disabled = false; ui.extra.forEach(s=>s.disabled=false);
      ui.status.textContent = "进阶角色尚未解锁";
      setOverlay("LOCKED", "进阶角色尚未解锁", "请关注作者，给指定视频点赞、投 2 枚硬币并收藏");
    }
    if (state === "running" && mode === "story") applyCooldownFactor(fighters[0], tripleUnlocked ? .5 : 1);
    if (state === "running" && mode === "online") {
      applyCooldownFactor(fighters[onlineSelfSide], tripleUnlocked ? .5 : 1);
      if (onlineRole === "guest") online.send({ type: "bonus", verified: tripleUnlocked });
    }
    return tripleUnlocked;
  }
  async function refreshGroupTriple() {
    ui.groupStatus.textContent = "正在核验模式视频两币三连…";
    const result = await window.ToyBridge.checkGroupTriple();
    groupUnlocked = result.unlocked === true;
    ui.groupStatus.textContent = result.message;
    if (!groupUnlocked && isGroup() && ["running", "paused"].includes(state)) {
      state = "idle";
      ui.pause.disabled = true;
      ui.leftSelect.disabled = ui.rightSelect.disabled = ui.format.disabled = false;
      ui.extra.forEach(s => s.disabled = false);
      ui.status.textContent = "BOSS 和小队模式尚未解锁";
      setOverlay("LOCKED", "BOSS 和小队模式尚未解锁", "请给模式指定视频点赞、投 2 枚硬币并收藏");
    }
    return groupUnlocked;
  }
  function applyCooldownFactor(f, factor) {
    if (!f) return;
    const oldFactor = f.cooldownFactor || 1;
    if (oldFactor === factor) return;
    if (f.abilityReadyAt > elapsed) f.abilityReadyAt = elapsed + (f.abilityReadyAt - elapsed) * factor / oldFactor;
    f.cooldownFactor = factor;
    updateHud();
  }
  function updateRankButtons() {
    for (const [board, button, openLabel] of [
      [1, ui.rankButton, "打开标准地图榜"], [2, ui.smallRankButton, "打开小地图榜"]
    ]) {
      const open = rankOpenBoard === board;
      button.textContent = open ? `收起${board === 2 ? "小地图榜" : "标准地图榜"}` : openLabel;
      button.setAttribute("aria-expanded", String(open));
    }
  }
  async function showRank(board) {
    if (rankOpenBoard === board) {
      ui.rankList.hidden = true;
      rankOpenBoard = 0;
      rankRequestId++;
      updateRankButtons();
      return;
    }
    const requestId = ++rankRequestId;
    rankOpenBoard = board;
    ui.rankList.hidden = false;
    updateRankButtons();
    ui.rankStatus.textContent = `正在读取${board === 2 ? "小地图榜" : "标准地图榜"}…`;
    ui.rankList.replaceChildren();
    try {
      const rows = await window.ToyBridge.loadRank(board);
      if (requestId !== rankRequestId || ui.rankList.hidden || rankOpenBoard !== board) return;
      for (const row of rows) {
        const li = document.createElement("li");
        li.textContent = `#${row.rank} ${row.nickname} · 第 ${row.stage} 关`;
        ui.rankList.appendChild(li);
      }
      ui.rankStatus.textContent = rows.length ? "按最高通过关卡排序" : "还没有上榜玩家";
    } catch (error) { if (requestId === rankRequestId && !ui.rankList.hidden && rankOpenBoard === board) ui.rankStatus.textContent = error.message; }
  }
  function changeMapSize(size) {
    const next = size === "small" ? 360 : 720;
    if (next === W) return;
    if (state === "running" || state === "paused") {
      ui.mapSize.value = W === 360 ? "small" : "large";
      ui.status.textContent = "请先结束或重置对局，再切换地图尺寸";
      return;
    }
    W = H = next;
    WALL = next / 40;
    canvas.width = W; canvas.height = H;
    abilities = createAbilitySystem();
    effects.reset();
    reset();
  }
  function setMode(next) {
    if (next === "online" && !onlineEnabled) return;
    if (mode === "online") { onlineRequestId++; onlinePending = false; online.close(); onlineRole = null; }
    mode = next;
    for (const [name, button] of Object.entries(ui.modes)) button.classList.toggle("active", name === next);
    ui.rightWrap.hidden = next !== "auto";
    $("formatWrap").hidden=next!=="auto"; updateFormat();
    ui.versus.hidden = next !== "auto";
    updateFormat();
    ui.start.hidden = next === "online";
    ui.pause.hidden = next === "online";
    ui.onlinePanel.hidden = next !== "online";
    ui.touch.hidden = next === "auto";
    reset();
  }
  function updateFormat() {
    const group=mode==="auto" && ui.format.value!=="duel";
    ui.groupUnlock.hidden = !group;
    for(const [i,id] of ["left2Wrap","left3Wrap","right2Wrap","right3Wrap"].entries()) $(id).hidden=!group || (i<2 && ui.format.value==="boss");
    ui.leftLabel.textContent=group && ui.format.value==="boss"?"BOSS":mode==="auto"?"左侧小球":"我的主角";
  }
  function init() {
    ui.modes.online.disabled = !onlineEnabled;
    ui.modes.online.setAttribute("aria-disabled", String(!onlineEnabled));
    ui.modes.online.querySelector("small").textContent = onlineEnabled ? "邀请好友或随机匹配" : "以后开放";
    updateOnlineButtons();
    for (const [i, type] of balls.entries()) {
      for (const select of [ui.leftSelect, ui.rightSelect, ...ui.extra]) {
        const option = document.createElement("option"); option.value = type.id; option.textContent = type.name;
        select.appendChild(option);
      }
    }
    if (balls.length > 1) ui.rightSelect.selectedIndex = 1;
    ui.extra.forEach((s,i)=>s.selectedIndex=[1,2,2,3][i]);
    ui.format.addEventListener("change",()=>{updateFormat(); reset();});
    ui.extra.forEach(s=>s.addEventListener("change",()=>{if(state==="idle")fresh();}));
    updateFormat();
    for (const type of balls) {
      const chip = document.createElement("span"); chip.className = "skill-chip";
      const dot = document.createElement("i"); dot.className = "skill-dot"; dot.style.setProperty("--skill", type.color || "#fff");
      const badge = document.createElement("small"); badge.className = "skill-lock"; badge.textContent = "🔒";
      badge.title = "关注作者，给指定视频点赞、投 2 枚硬币并收藏后解锁";
      lockLabels.set(type.id, badge);
      chip.append(dot, document.createTextNode(`${type.name}：${type.ability?.name || "无"}`), badge); $("skillLegend").appendChild(chip);
    }
    updateCharacterLocks();
    ui.start.addEventListener("click", start);
    ui.reset.addEventListener("click", reset);
    for (const [name, button] of Object.entries(ui.modes)) button.addEventListener("click", () => setMode(name));
    ui.checkTriple.addEventListener("click", refreshTriple);
    ui.checkGroup.addEventListener("click", refreshGroupTriple);
    ui.groupVideo.addEventListener("click", () => {
      Promise.resolve(window.ToyBridge.navigateToVideo(window.ToyBridge.groupBvid())).catch(error => { ui.groupStatus.textContent = error?.message || "站内跳转失败，请稍后重试"; });
    });
    ui.videoLink.addEventListener("click", () => {
      Promise.resolve(window.ToyBridge.navigateToVideo()).catch(error => { ui.tripleStatus.textContent = error?.message || "站内跳转失败，请稍后重试"; });
    });
    ui.rankButton.addEventListener("click", () => showRank(1));
    ui.smallRankButton.addEventListener("click", () => showRank(2));
    ui.mapSize.addEventListener("change", () => changeMapSize(ui.mapSize.value));
    ui.onlineAddress.addEventListener("input", () => {
      if (mode !== "online" || onlinePending || state === "running") return;
      updateOnlineButtons();
      ui.onlineStatus.textContent = onlineConfigured() ? "邀请好友或随机匹配。" : "请先填写 WSS 房间地址";
    });
    ui.roomCode.addEventListener("input", () => { ui.roomCode.value = ui.roomCode.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); });
    ui.createRoom.addEventListener("click", () => beginOnline("invite_create"));
    ui.joinRoom.addEventListener("click", () => beginOnline("invite_join"));
    ui.match.addEventListener("click", () => beginOnline("random"));
    ui.cancelMatch.addEventListener("click", () => {
      onlineRequestId++; onlinePending = false; online.close(); onlineRole = null; state = "idle";
      ui.roomCodeDisplay.hidden = true; updateOnlineButtons(); ui.onlineStatus.textContent = "已取消联机";
      setOverlay("READY?", "联机待开始", "邀请好友或进入随机匹配");
    });
    ui.sound.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      ui.sound.textContent = soundEnabled ? "音效：开" : "音效：关";
      ui.sound.setAttribute("aria-pressed", String(soundEnabled));
      if (!soundEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
      if (soundEnabled) { audioContext?.resume(); sound("start"); }
    });
    ui.pause.addEventListener("click", () => {
      if (state === "running") {
        state = "paused"; ui.pause.textContent = "继续"; ui.status.textContent = "已暂停";
        setOverlay("PAUSED", "战斗暂停", "点击继续按钮返回对战");
      } else if (state === "paused") {
        state = "running"; ui.pause.textContent = "暂停"; ui.status.textContent = "对战进行中";
        ui.overlay.classList.add("hidden");
      }
    });
    ui.leftSelect.addEventListener("change", () => { if (state === "idle") fresh(); });
    ui.rightSelect.addEventListener("change", () => { if (state === "idle") fresh(); });
    document.addEventListener("keydown", event => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) return;
      if (mode !== "auto" && state === "running") event.preventDefault();
      keys.add(event.code);
    });
    document.addEventListener("keyup", event => keys.delete(event.code));
    window.addEventListener("blur", () => keys.clear());
    function moveStick(event) {
      const rect = ui.joystick.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy), scale = length > 32 ? 32 / length : 1;
      joystickInput.x = dx * scale / 32; joystickInput.y = dy * scale / 32;
      ui.stick.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
    }
    ui.joystick.addEventListener("pointerdown", event => { ui.joystick.setPointerCapture(event.pointerId); moveStick(event); });
    ui.joystick.addEventListener("pointermove", event => { if (ui.joystick.hasPointerCapture(event.pointerId)) moveStick(event); });
    const releaseStick = () => { joystickInput.x = joystickInput.y = 0; ui.stick.style.transform = ""; };
    ui.joystick.addEventListener("pointerup", releaseStick);
    ui.joystick.addEventListener("pointercancel", releaseStick);
    let lastReturnCheck = 0;
    const checkOnReturn = () => { if (document.hidden || Date.now() - lastReturnCheck < 1500) return; lastReturnCheck = Date.now(); refreshTriple(); refreshGroupTriple(); };
    window.addEventListener("load", checkOnReturn);
    window.addEventListener("focus", checkOnReturn);
    document.addEventListener("visibilitychange", checkOnReturn);
    reset(); requestAnimationFrame(frame);
  }
  init();
})();
