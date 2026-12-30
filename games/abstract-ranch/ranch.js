(function () {
  "use strict";

  var WIDTH = 1536;
  var HEIGHT = 1120;
  var SAVE_KEY = "abstract-ranch:play:v1";
  var AUTO_REST_STEPS = 3;
  var zones = [
    {
      name: "入口草场", label: "草场", center: [610, 744], view: [528, 755], duet: ["big-bark", "drog"],
      takeField: "take", invite: "先点大狗，再点刀盾狗，听它接哪句话。",
      scenes: [
        { id: "last-laugh", title: "这就躺了？", pair: ["laughing-dragon","opossum"] },
        { id: "dog-shield", title: "狗叫，盾答", pair: ["big-bark","drog"] },
        { id: "shield-dog", title: "这盾招狗", pair: ["drog","big-bark"] }
      ],
      skit: {
        id: "shield-faint", title: "刀盾一响，负鼠先躺了", caption: "负鼠先躺为敬",
        cast: ["big-bark","drog","opossum"], reaction: ["opossum","faint"],
        stinger: ["laughing-dragon",780,0.55,"哈哈哈哈！"]
      },
      residents: [
        ["big-bark", 495, 875, 170, 0], ["drog", 646, 820, 144, 4],
        ["laughing-dragon", 828, 899, 152, 23], ["opossum", 735, 740, 135, 62]
      ]
    },
    {
      name: "左边果园", label: "果园", center: [265, 444], view: [260, 455], duet: ["luna", "crazy-pigeon"],
      takeField: "orchardTake", invite: "点疯狂鸽子，果园住客一起摇摆。",
      skit: {
        id: "orchard-rice", title: "都在跳舞，大肥鱼开饭了", caption: "大肥鱼吃上了",
        cast: ["luna","crazy-pigeon","deepseek-fish"], reaction: ["crazy-pigeon","double-take"],
        stinger: ["banana-cat",720,0.65,"呜……饭呢？"], shortLead: "crazy-pigeon"
      },
      scenes: [
        { id: "cry-purr", title: "哭着哭着呼噜了", pair: ["banana-cat","luna"] },
        { id: "pigeon-cry", title: "跳得猫都哭了", pair: ["crazy-pigeon","banana-cat"] },
        { id: "purr-pigeon", title: "呼噜一响，鸽子上场", pair: ["luna","crazy-pigeon"] }
      ],
      residents: [
        ["banana-cat", 170, 486, 132, 0], ["luna", 285, 501, 126, 200],
        ["crazy-pigeon", 332, 540, 122, 410], ["deepseek-fish", 138, 553, 135, 430]
      ]
    },
    {
      name: "中央草甸", label: "草甸", center: [736, 460], view: [741, 474], duet: ["cowlai", "kangaroo"],
      takeField: "centralTake", invite: "连点牛来、袋鼠、同桌狗，看看谁先溜走。",
      scenes: [
        { id: "mama-scolding", title: "喊妈妈把袋鼠喊来了", pair: ["cowlai","kangaroo"] },
        { id: "desk-glance", title: "同桌默默挪了椅子", pair: ["kangaroo","classmate-dog"] },
        { id: "cow-answer", title: "草地牛答应了", pair: ["cowlai","grass-cow"] }
      ],
      skit: {
        id: "desk-escape", title: "同桌连椅子都挪走了", caption: "同桌狗溜了",
        cast: ["cowlai","kangaroo","classmate-dog"],
        stinger: ["cowlai",1020,0.32,"……妈妈！"], chair: true
      },
      residents: [
        ["cowlai", 586, 545, 157, 0], ["grass-cow", 727, 537, 149, 520],
        ["kangaroo", 878, 585, 137, 910], ["classmate-dog", 703, 603, 120, 1210]
      ]
    },
    {
      name: "池塘与木桥", label: "池塘", center: [1276, 724], view: [1248, 704], duet: ["milk-frog", "cicada-seal"],
      takeField: "pondTake", invite: "点快乐的小跳蛙，看它跟着副歌蹦四下。",
      skit: {
        id: "frog-steals-finale", title: "夜师傅压轴，奶蛙抢麦", caption: "奶蛙抢麦",
        cast: ["happy-frog","cicada-seal","night-heron"], reaction: ["night-heron","duck"],
        stinger: ["milk-frog",810,1,"呱、呱！","jump"]
      },
      scenes: [
        { id: "frog-seal", title: "蛙叫一回，海豹回三声", pair: ["milk-frog","cicada-seal"] },
        { id: "seal-heron", title: "夜师傅探头了", pair: ["cicada-seal","night-heron"] },
        { id: "heron-frog", title: "夜师傅喊来一声蛙鸣", pair: ["night-heron","milk-frog"] }
      ],
      residents: [
        ["milk-frog", 1074, 699, 126, 0], ["cicada-seal", 1310, 835, 145, 1020],
        ["night-heron", 1465, 764, 124, 1650], ["happy-frog", 1110, 765, 114, 1180]
      ]
    },
    {
      name: "山顶谷仓", label: "谷仓", center: [1288, 424], view: [1296, 424], duet: ["administrator-penguin", "bugles-cat"],
      takeField: "barnTake", invite: "让咕咕嘎嘎开场，再点高雅人士企鹅走台步。",
      skit: {
        id: "barn-cut", title: "走秀走一半，管理员喊停", caption: "管理员叫停",
        cast: ["elegant-penguin","bugles-cat","crying-horse"], reaction: ["elegant-penguin","bow"],
        stinger: ["administrator-penguin",1050,0.8,"咕咕嘎嘎！散场！"]
      },
      scenes: [
        { id: "penguin-ball", title: "企鹅双人舞", pair: ["administrator-penguin","elegant-penguin"] },
        { id: "crunch-march", title: "台步走到一半开始吃", pair: ["elegant-penguin","bugles-cat"] },
        { id: "horse-finale", title: "最后一拍突然委屈", pair: ["bugles-cat","crying-horse"] }
      ],
      residents: [
        ["administrator-penguin", 1083, 432, 119, 0], ["elegant-penguin", 1202, 475, 118, 2600],
        ["bugles-cat", 1370, 488, 128, 3200], ["crying-horse", 1455, 422, 114, 3650]
      ]
    }
  ];
  var residents = new Map();
  var clips = new Map(window.RANCH_ROSTER.map(row => [row.slug, row]));
  var get = id => document.getElementById(id);
  var stage = get("stage");
  var world = get("world");
  var animalLayer = get("residents");
  var habitats = get("habitats");
  var audio = new window.RanchAudio();
  var voiceTools = window.RanchVoices;
  var voiceLibrary = new voiceTools.VoiceLibrary();
  var voiceView = null;
  var bookPage = 0;
  var incomeReady = false;
  var economy = window.RanchEconomy;
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  var state = readSave();
  var camera = { x: 0, y: 0, scale: 1 };
  var activeZone = state.area;
  var panelMode = "";
  var panelZone = activeZone;
  var panelOwner = null;
  var mainAction = null;
  var taskTarget = null;
  var areaNameTimer = 0;
  var guestNameTimer = 0;
  var namedGuest = null;
  var queuedDuet = null;
  var lastIncomeCheck = 0;
  var started = false;
  var starting = null;
  var nextAuto = 16;
  var lastCalled = new Array(zones.length).fill(null);
  var lastSongAt = new Map();
  var enteredAt = 0;
  var gesture = null;
  var current = null;
  var cueTimer = 0;
  var noticeTimer = 0;
  var lastFrame = 0;
  var darkSince = 0;
  var passageButtons = [];
  var crossing = null;
  var actors;
  var stages = [];
  var show;
  var pen;
  var showEnabled = true;

  function atShow() { return !!stages[activeZone] && activeZone <= state.openedThrough && showEnabled; }
  function selectShow(index) {
    var session = stages[index] || stages[0];
    actors = session.actors;
    pen = session.pen;
    show = session.show;
    showEnabled = state.showModes[index];
  }
  function lastTake(index) {
    return state[zones[index].takeField].filter(note => state.levels[note.key] > 0);
  }

  var castLabels = { "big-bark": "大狗", "drog": "刀盾狗", "laughing-dragon": "奶娃", "opossum": "负鼠", "banana-cat":"香蕉猫", luna:"Luna", "crazy-pigeon":"疯狂鸽子", "happy-frog":"小跳蛙", "deepseek-fish":"大肥鱼" };
  function updateShowStrip() {
    var strip = get("show-strip");
    var isReplay = show.phase === "replay";
    var meeting = show.meeting;
    strip.hidden = !atShow() || !!panelMode || (!meeting && !isReplay && show.phase !== "live");
    if (strip.hidden) return;
    get("show-state").textContent = show.skitEnding?.reacted ? show.skit.caption : meeting ? "碰头大合奏" : isReplay ? "合拍重演" : "即兴中";
    var notes = isReplay ? show.saved : show.notes;
    var order = (meeting ? meeting.keys : notes.map(note => note.key)).map(key => castLabels[key] || clips.get(key).name).join(" › ");
    if (get("show-order").textContent !== order) get("show-order").textContent = order;
    var beat = Math.floor(audio.stepAt(performance.now()) / 2) % 4;
    Array.from(get("show-beats").children).forEach((dot, i) => dot.classList.toggle("active", i === beat));
  }

  function setupShow(index, placements) {
    const cast = new Map();
    const performers = new Map();
    for (var [rank, [x, y, size]] of placements.entries()) {
      const key = zones[index].residents[rank][0];
      var pet = { row: clips.get(key), x, y, size };
      makeResident(pet);
      delete pet.el.dataset.slug;
      pet.el.dataset.guest = key;
      pet.el.dataset.castArea = index;
      if (["luna", "happy-frog", "deepseek-fish"].includes(key)) pet.el.querySelector(".name").textContent = castLabels[key];
      pet.el.setAttribute("aria-label", pet.row.name + "，加入合奏");
      pet.stars.hidden = true;
      pet.line = document.createElement("span");
      pet.line.className = "show-line";
      pet.line.hidden = true;
      pet.el.appendChild(pet.line);
      performers.set(key, pet);
    }
    const director = new window.GrassShow(audio, cast, lastTake(index), notes => {
      state[zones[index].takeField] = notes;
      var found = zones[index].scenes.find(scene => !state.scenes[scene.id] && notes.some((note, i) =>
        i && notes[i - 1].key === scene.pair[0] && note.key === scene.pair[1]));
      var reward = 0;
      if (found) {
        state.scenes[found.id] = notes.slice();
        reward = economy.award(state, economy.SCENE_REWARD[index]);
      }
      save();
      status(found ? "收录《" + found.title + "》 · +" + reward + " 金币" : "刚才那段，合拍再来一遍");
      updateHUD();
      return found ? clips.get("bakayarou") : null;
    }, receiveSong, zones[index].skit, (take, live) => {
      const skit = zones[index].skit;
      if (live) state[zones[index].takeField] = take;
      if (!state.scenes[skit.id]) {
        state.scenes[skit.id] = take;
        const reward = economy.award(state, economy.SCENE_REWARD[index]);
        status("收录《" + skit.title + "》 · +" + reward + " 金币");
      }
      save();
      updateHUD();
    });
    stages[index] = { actors:cast, performers, show:director, pen:new window.MeadowPen(cast, Math.random, window.RanchPlots[index].points) };
  }

  function switchShow(enabled) {
    if (showEnabled !== enabled) {
      showEnabled = enabled;
      state.showModes[activeZone] = enabled;
      save();
      show.stop();
      stopCue();
      queuedDuet = null;
      nextAuto = audio.stepAt(performance.now()) + 16;
    }
    updateResidents();
    updateHUD();
    updateShowStrip();
  }

  function replayShow(notes = lastTake(activeZone), outro = null) {
    notes = notes.filter(note => actors.has(note.key));
    if (!notes.length) return status("先点两下，录一段合奏");
    start().then(() => {
      if (!atShow() || panelMode) return;
      show.saved = notes;
      show.beginReplay(audio.stepAt(performance.now()) + 1, outro);
      status("重演上次合奏");
    });
  }

  for (var i = 0; i < zones.length; i++) {
    zones[i].residents.forEach((item, rank) => {
      var [key, x, y, size, cost] = item;
      residents.set(key, { row: clips.get(key), x, y, size, cost, rank, zone: i });
    });
  }

  function readSave() {
    var saved;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); } catch (error) {}
    return economy.restore(saved, zones, Date.now());
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) {}
  }

  function status(message) {
    clearTimeout(noticeTimer);
    var sceneNotice = get("notice");
    var panelNotice = get("panel-notice");
    sceneNotice.textContent = panelMode ? "" : message;
    panelNotice.textContent = panelMode ? message : "";
    if (message) noticeTimer = setTimeout(() => {
      sceneNotice.textContent = "";
      panelNotice.textContent = "";
    }, 2700);
  }

  var landscapeWind = null;
  function renderScenery() {
    const origin = "images/hillside-ranch/";
    const canvas = get("scenery");
    window.RanchLandscape.mount(canvas, origin, "assets/landmarks.png").then(wind => {
      landscapeWind = wind;
      stage.dataset.scenery = "ready";
    }).catch(() => {
      const backdrop = new Image();
      backdrop.onload = () => {
        canvas.getContext("2d").drawImage(backdrop, 0, 0, WIDTH, HEIGHT);
        stage.dataset.baked = "true";
        stage.dataset.scenery = "ready";
      };
      backdrop.onerror = () => status("牧场图片未载入，请检查素材目录。");
      backdrop.src = origin + "pastures-overview.webp";
    });
  }

  function makeResident(pet) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "resident";
    button.dataset.slug = pet.row.slug;
    if (pet.zone !== undefined) button.dataset.residentZone = pet.zone;
    button.style.left = pet.x + "px";
    button.style.top = pet.y + "px";
    button.style.width = pet.size + "px";
    button.style.height = pet.size + "px";
    button.style.zIndex = Math.round(pet.y);
    button.style.setProperty("--idle", pet.row.idle.durationMs + "ms");
    button.style.setProperty("--phase", -pet.row.idle.phaseMs + "ms");
    var shadow = document.createElement("span");
    shadow.className = "shadow";
    var art = document.createElement("span");
    art.className = "resident-art";
    var img = new Image();
    img.alt = "";
    img.draggable = false;
    img.src = pet.row.frames[0];
    art.appendChild(img);
    var face = window.PaperFace.create(pet.row.idleFace);
    if (face) art.appendChild(face.svg);
    var label = document.createElement("span");
    label.className = "name";
    label.textContent = pet.row.name;
    var stars = document.createElement("span");
    stars.className = "level-tag";
    button.append(shadow, art, label, stars);
    animalLayer.appendChild(button);
    pet.el = button;
    pet.art = art;
    pet.img = img;
    pet.face = face;
    pet.pose = 0;
    pet.stars = stars;
  }

  function isOwned(pet) { return petLevel(pet) > 0; }
  function petLevel(pet) { return economy.level(state, pet); }

  function updateResidents() {
    pen.lastTime = null;
    stages.forEach((session,index) => session.performers.forEach((pet, key) => {
      const available = index <= state.openedThrough && state.levels[key] > 0;
      if (available) pet.walkMultiplier = economy.walkMultiplier(petLevel(pet));
      if (available && !session.actors.has(key)) {
        session.actors.set(key, pet);
        session.pen.add(key, pet);
        if (pet.row.musicClip) session.show.hasMusicLead = true;
      }
      pet.el.hidden = !available || index !== activeZone || !atShow();
      pet.el.toggleAttribute("data-current-area", index === activeZone);
    }));
    residents.forEach(pet => {
      var visible = pet.zone <= state.openedThrough && isOwned(pet);
      if (!visible && !pet.el) return;
      if (!pet.el) makeResident(pet);
      pet.el.hidden = !visible || (pet.zone === activeZone && atShow());
      pet.el.toggleAttribute("data-current-area", pet.zone === activeZone);
      pet.el.setAttribute("aria-label", "听" + pet.row.name);
      pet.stars.textContent = "★" + petLevel(pet);
    });
    habitats.replaceChildren();
    zones.forEach((zone, index) => {
      if (index <= state.openedThrough) return;
      var sign = document.createElement("span");
      sign.className = "habitat";
      sign.dataset.zone = index;
      sign.textContent = zone.name + " · 待开放";
      sign.style.left = zone.center[0] + "px";
      sign.style.top = zone.center[1] + "px";
      habitats.appendChild(sign);
    });
  }

  function updateHUD() {
    for (const {button, end, destination} of passageButtons) {
      button.hidden = !started || activeZone !== end.plot;
      button.toggleAttribute("data-closed", destination > state.openedThrough);
    }
    get("coins").textContent = state.coins;
    get("income").textContent = "+" + economy.incomePerMinute(state, zones) + " / 分钟";
    get("collected").textContent = state.counts.reduce((a, b) => a + b, 0) + "/" + residents.size;
    for (var sign of habitats.children) sign.hidden = Number(sign.dataset.zone) !== activeZone;
    var zone = zones[activeZone];
    get("area-art").dataset.landmark = activeZone;
    get("area-label").textContent = zone.name + (activeZone <= state.openedThrough ? "" : " · 待扩建");
    updateTaskCard();
    for (var button of document.querySelectorAll("button[data-price]")) {
      button.setAttribute("aria-disabled", String(state.coins < Number(button.dataset.price)));
    }
    var toggle = get("show-switch");
    toggle.hidden = !stages[activeZone] || activeZone > state.openedThrough;
    toggle.textContent = atShow() ? "看入住住客" : "玩" + zone.label + "合奏";
    get("show-replay").hidden = !started || !atShow() || !lastTake(activeZone).length;
    if (!started) {
      get("start-card").querySelector("strong").textContent = atShow() ? zone.name + "开演了" : "牧场开门了";
      get("start-card").querySelector("p").textContent = atShow()
        ? zone.invite
        : "点住客听原声，拖动地图逛牧场。";
    }
  }

  function updateTaskCard() {
    var action = started ? progression(activeZone) : null;
    var card = get("task-card");
    card.hidden = !action;
    mainAction = action?.run || null;
    var target = action?.target;
    if (taskTarget !== target) {
      taskTarget?.removeAttribute("data-task-target");
      target?.setAttribute("data-task-target", "");
      taskTarget = target;
    }
    if (!action) return;
    var title = get("region-name");
    if (title.textContent !== action.title) title.textContent = action.title;
    var remaining = Math.max(0, (action.cost || 0) - state.coins);
    var hint = get("guide");
    hint.textContent = remaining ? "还差 " + remaining + " 金币" : "";
    hint.hidden = !hint.textContent;
    var button = get("recruit");
    button.textContent = action.name + (action.cost ? " · " + action.cost : "");
    button.dataset.price = action.cost || 0;
  }

  function progression(index) {
    if (state.counts.every((count, area) => count === zones[area].residents.length)) return null;
    var frontier = state.openedThrough;
    if (index > state.openedThrough) {
      return { title: zones[index].label + "待开放", name: "查看条件",
        run: () => { focusZone(frontier); openPanel("manage", get("recruit")); } };
    }
    if (index === 0 && frontier === 0 && !state.firstCoin) {
      var dog = atShow() ? actors.get("big-bark") : residents.get("big-bark");
      return { title: "听一句，领 1 金币", name: "点大狗", target: dog.el, run: () => activateButton(dog.el) };
    }
    var gate = economy.gate(state, zones, index);
    if (gate && !gate.trained) {
      var first = residents.get(zones[index].residents[0][0]);
      return { title: "给" + first.row.name + "升星", name: "升 ★2", cost: economy.upgradeCost(first, 1), run: () => upgrade(first) };
    }
    if (gate && gate.ready) {
      return { title: "下一站 · " + zones[index + 1].label, name: "扩建" + zones[index + 1].label, cost: gate.cost, run: () => expand(index) };
    }
    return { title: "继续扩建", name: zones[frontier].label, run: () => focusZone(frontier) };
  }

  function revealAreaNames() {
    clearTimeout(areaNameTimer);
    clearTimeout(guestNameTimer);
    namedGuest?.removeAttribute("data-name-peek");
    namedGuest = null;
    stage.dataset.names = "visible";
    if (started) areaNameTimer = setTimeout(() => { delete stage.dataset.names; }, 10000);
  }

  function revealGuestName(button) {
    clearTimeout(guestNameTimer);
    namedGuest?.removeAttribute("data-name-peek");
    namedGuest = button;
    button.setAttribute("data-name-peek", "");
    guestNameTimer = setTimeout(() => {
      button.removeAttribute("data-name-peek");
      namedGuest = null;
    }, 2400);
  }

  function setArea(index) {
    if (index === activeZone) return;
    if (atShow()) show.stop();
    activeZone = index;
    selectShow(index);
    revealAreaNames();
    state.area = index;
    updateShowStrip();
    queuedDuet = null;
    if (current && (current.automatic || atShow())) stopCue();
    nextAuto = audio.stepAt(performance.now()) + 16;
    updateResidents();
    updateHUD();
  }

  function clamp(value, min, max) { return Math.min(Math.max(value, min), max); }

  function moveCamera(x, y, findZone) {
    var halfW = stage.clientWidth / camera.scale / 2;
    var halfH = stage.clientHeight / camera.scale / 2;
    camera.x = clamp(x, halfW, WIDTH - halfW);
    camera.y = clamp(y, halfH, HEIGHT - halfH);
    var left = stage.clientWidth / 2 - camera.x * camera.scale;
    var top = stage.clientHeight / 2 - camera.y * camera.scale;
    world.style.transform = "translate(" + left + "px," + top + "px) scale(" + camera.scale + ")";
    if (!findZone) return;
    var closest = activeZone;
    var distance = (zone) => Math.hypot(camera.x - zone.center[0], (camera.y - zone.center[1]) * 0.82);
    zones.forEach((zone, index) => {
      if (distance(zone) + 28 < distance(zones[closest])) closest = index;
    });
    setArea(closest);
  }

  function focusZone(index) {
    crossing = null;
    setArea(index);
    moveCamera(zones[index].view[0], zones[index].view[1], false);
    if (started) save();
  }

  function setupPassages() {
    for (const passage of window.RanchPassages) {
      passage.ends.forEach((end, side) => {
        const destination = passage.ends[1 - side];
        const button = actionButton("", () => {
          if (!started || crossing || activeZone !== end.plot) return;
          if (destination.plot > state.openedThrough) {
            status("扩建" + zones[destination.plot].name + "后可以通行。");
            return;
          }
          const trail = side === 0 ? passage.trail : passage.trail.slice().reverse();
          const points = [[camera.x, camera.y], ...trail, zones[destination.plot].view];
          const distances = [0];
          for (let i = 1; i < points.length; i++) {
            distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
          }
          const now = performance.now();
          const begin = Math.max(now, atShow() ? show.busyUntil : 0, current?.end || 0);
          crossing = { points, distances, begin, destination: destination.plot };
          if (reduceMotion.matches && begin === now) return followPassage(now);
          if (begin > now + 100) status("等这一句说完就出发。");
        }, "trail-sign");
        button.setAttribute("aria-label", "通往" + zones[destination.plot].name);
        button.appendChild(landmark(destination.plot));
        button.dataset.passage = end.plot + "-" + destination.plot;
        button.style.left = end.sign[0] + "px";
        button.style.top = end.sign[1] + "px";
        passageButtons.push({ button, end, destination: destination.plot });
        world.appendChild(button);
      });
    }
  }

  function followPassage(now) {
    const {points, distances, begin, destination} = crossing;
    if (now < begin) return;
    const length = distances[distances.length - 1];
    const progress = Math.min(1, (now - begin) / Math.min(1850, 480 + length * 0.88));
    if (progress === 1 || reduceMotion.matches) {
      focusZone(destination);
      if (state.voices) playCue(clips.get("bibili"), now, "full");
      return;
    }
    const distance = length * progress * progress * (3 - 2 * progress);
    const index = distances.findIndex(end => end > distance);
    const t = (distance - distances[index - 1]) / (distances[index] - distances[index - 1]);
    const [x, y] = points[index - 1];
    const [xx, yy] = points[index];
    moveCamera(x + (xx - x) * t, y + (yy - y) * t, false);
  }

  function fit() {
    var viewWidth = stage.clientWidth;
    var viewHeight = stage.clientHeight;
    camera.scale = Math.max(viewWidth / WIDTH, viewHeight / HEIGHT, Math.min(1.02, viewHeight / 735));
    world.style.setProperty("--map-control-scale", 1 / camera.scale);
    if (!camera.x) focusZone(activeZone);
    else moveCamera(camera.x, camera.y, false);
  }

  function inView(pet) {
    var dx = (pet.x - camera.x) * camera.scale;
    var dy = (pet.y - pet.size * 0.32 - camera.y) * camera.scale;
    return Math.abs(dx) < stage.clientWidth / 2 + 16 && Math.abs(dy) < stage.clientHeight / 2 + 16;
  }

  function popCoin(pet, value) {
    var pop = document.createElement("span");
    pop.className = "coin-pop";
    pop.style.left = pet.x + "px";
    pop.style.top = (pet.y - pet.size * 0.76) + "px";
    pop.textContent = "+" + value + " 金币";
    get("effects").appendChild(pop);
    setTimeout(() => pop.remove(), 820);
  }

  function earn(pet, value) {
    var amount = economy.award(state, value);
    save();
    updateHUD();
    if (pet && amount) popCoin(pet, amount);
  }

  function receiveSong(pet, time) {
    const level = petLevel(pet);
    if (!level) return;
    lastSongAt.set(pet.row.slug, time);
    if (pet.row.slug === "big-bark") state.firstCoin = true;
    earn(pet, economy.performanceCoins(level));
  }

  function readyToSing(pet, time) {
    return time - (lastSongAt.get(pet.row.slug) ?? enteredAt) >= economy.songInterval(petLevel(pet));
  }

  function settleIncome(show) {
    if (!incomeReady) return 0;
    var previous = state.incomeAt;
    var amount = economy.accrue(state, zones, Date.now());
    if (previous === state.incomeAt) return amount;
    save();
    updateHUD();
    if (show && amount && get("book-panel").hidden) {
      var pop = document.createElement("span");
      pop.className = "income-pop";
      pop.textContent = "+" + amount;
      get("coins").parentElement.appendChild(pop);
      setTimeout(() => pop.remove(), 790);
    }
    return amount;
  }

  function restorePose(pet) {
    if (!pet || !pet.el) return;
    pet.el.classList.remove("playing");
    pet.pose = 0;
    pet.img.src = pet.row.frames[0];
    pet.img.style.transform = "";
    window.PaperFace.cueMotion(pet);
  }

  function stopCue(cutSound = true) {
    clearTimeout(cueTimer);
    if (current?.pet?.zone >= 2) {
      zones[current.pet.zone].residents.forEach(([key]) => window.PaperFace.respondToLead(residents.get(key)));
    }
    if (current?.row.slug === "crazy-pigeon") {
      stage.style.removeProperty("--orchard-tilt");
      stage.style.removeProperty("--orchard-lift");
    }
    if (current) restorePose(current.pet);
    current = null;
    if (cutSound) audio.cut();
  }

  function playCue(row, time, mode, duetZone = -1) {
    stopCue(false);
    var timing = audio.play(row, time, mode);
    var pet = residents.get(row.slug);
    var automatic = mode === "auto";
    var cue = { row, time, pet, automatic, timing, end: time + timing.duration, begun: false };
    current = cue;
    function announce() {
      if (current !== cue || document.hidden) return;
      cue.begun = true;
      if (pet && pet.el) {
        pet.el.classList.add("playing");
        if (pet.face) pet.face.render(0);
        if (!panelMode && timing.duration > 0 && (automatic || mode === "tap")) receiveSong(pet, time);
      }
      if (duetZone >= 0 && !state.echoes[duetZone]) {
        state.echoes[duetZone] = true;
        var award = 3 + 4 * duetZone;
        earn(pet, award);
        status("合奏首演 · +" + award + " 金币");
      }
    }
    if (automatic) cueTimer = setTimeout(announce, Math.max(0, time - performance.now()));
    else announce();
  }

  function maybeAuto(step, time) {
    if (!get("book-panel").hidden) return;
    if (current && current.end + 35 > time) return;
    if (step < nextAuto || activeZone > state.openedThrough) return;
    var available = zones[activeZone].residents
      .filter(([key]) => state.levels[key])
      .map(entry => residents.get(entry[0]))
      .filter(pet => inView(pet) && readyToSing(pet, time));
    if (!available.length) return;
    var previous = available.findIndex(pet => pet.row.slug === lastCalled[activeZone]);
    var pet = available[(previous + 1) % available.length];
    lastCalled[activeZone] = pet.row.slug;
    nextAuto = step + AUTO_REST_STEPS;
    playCue(pet.row, time, "auto");
  }

  function onStep(step, time) {
    if (crossing) return;
    if (atShow() && !panelMode) {
      if (current && current.end > time) return;
      show.tick(step, time, pet => readyToSing(pet, time), AUTO_REST_STEPS);
      updateShowStrip();
      return;
    }
    if (queuedDuet) {
      if (step < queuedDuet.step || (current && current.end + 35 >= time)) return;
      var call = queuedDuet;
      queuedDuet = null;
      if (activeZone === call.zone && get("book-panel").hidden) playCue(call.pet.row, time, "auto", call.zone);
      return;
    }
    maybeAuto(step, time);
  }

  function start() {
    if (started) {
      if (audio.ctx && audio.ctx.state === "suspended") audio.ctx.resume().catch(() => {});
      return Promise.resolve();
    }
    if (!starting) {
      var button = get("start");
      button.disabled = true;
      button.textContent = "住客就位中…";
      starting = audio.prepare(window.RANCH_ROSTER).then(async soundReady => {
        await voiceLibrary.ready;
        if (audio.ctx) {
          await Promise.all(Array.from(voiceLibrary.entries.values(), async entry => {
            if (!residents.has(entry.slug)) return;
            try {
              var buffer = await voiceTools.decode(audio.ctx, entry.blob);
              var clip = voiceTools.profile(buffer);
              if (clip) audio.customVoices.set(entry.slug, { ...clip, buffer });
            } catch (error) {}
          }));
        }
        started = true;
        enteredAt = performance.now();
        revealAreaNames();
        stage.dataset.started = "true";
        stage.dataset.audio = soundReady ? "ready" : "partial";
        get("start-card").hidden = true;
        audio.setMusic(state.music);
        audio.setVoice(state.voices);
        audio.resetClock(performance.now());
        nextAuto = 16;
        lastIncomeCheck = 0;
        updateHUD();
        save();
        if (!soundReady) status("部分声音未加载，仍可探索和招募。");
      });
    }
    return starting;
  }

  function hear(pet, playDuet = false) {
    if (!isOwned(pet)) return;
    var now = performance.now();
    if (current?.end > now) return;
    queuedDuet = null;
    playCue(pet.row, now, "tap");
    var [lead, answer] = zones[pet.zone].duet;
    var partner = residents.get(answer);
    if (activeZone === pet.zone && pet.row.slug === lead && isOwned(partner) && (playDuet || inView(partner))) {
      if (playDuet || !state.echoes[pet.zone]) {
        queuedDuet = { zone: pet.zone, pet: partner, step: audio.stepAt(current.end + 75) + 1 };
      }
    }
  }

  function changed() {
    save();
    updateResidents();
    updateHUD();
    if (panelMode) renderPanel();
  }

  function upgrade(pet) {
    settleIncome(false);
    if (!economy.upgrade(state, pet)) {
      var price = economy.upgradeCost(pet, petLevel(pet));
      if (price > state.coins) status("还差 " + (price - state.coins) + " 枚金币");
      return;
    }
    changed();
    status(pet.row.name + "升到 ★" + petLevel(pet) + " · 唱得更勤，走得更快");
  }

  function expand(from) {
    settleIncome(false);
    var gate = economy.gate(state, zones, from);
    if (!gate) return;
    if (!gate.ready) {
      status("先让一位住客升到 ★2");
      return;
    }
    if (from === 2 && window.RanchToySupport && !state.supportVerified) {
      openPanel("support", get("recruit"));
      return;
    }
    if (!economy.expand(state, zones, from)) {
      status("还差 " + (gate.cost - state.coins) + " 枚金币");
      return;
    }
    if (panelMode) closeBook();
    focusZone(from + 1);
    changed();
    if (from === 1 && window.RanchToySupport && !state.supportVerified) openPanel("support", get("recruit"));
    var pet = residents.get(zones[from + 1].residents[0][0]);
    status(zones[from + 1].name + "开放 · " + zones[from + 1].residents.length + " 位住客一起入住");
    playCue(pet.row, performance.now(), "full");
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - lastFrame < 26) return;
    lastFrame = now;
    if (crossing) followPassage(now);
    if (landscapeWind && !panelMode) {
      const hw=stage.clientWidth/(2*camera.scale), hh=stage.clientHeight/(2*camera.scale);
      landscapeWind(now,{left:camera.x-hw,right:camera.x+hw,top:camera.y-hh,bottom:camera.y+hh},reduceMotion.matches);
    }
    if (atShow() && !panelMode) {
      if (started) {
        const held = key => show.phase === "live" || show.phase === "replay" || !!show.skitEnding ||
          (show.meeting && show.meeting.keys.includes(key)) ||
          show.meetings.some(group => group.keys.includes(key)) ||
          (gesture && gesture.button === actors.get(key).el) ||
          !!actors.get(key).motion;
        const groups = pen.update(now, held, reduceMotion.matches);
        for (const group of groups) show.meet(group, now);
        if (groups.length) updateShowStrip();
      }
      show.draw(now, reduceMotion.matches);
    }
    if (current && current.begun) {
      if (now >= current.end + 20) stopCue(false);
      else if (current.pet && current.pet.el) {
        var pet = current.pet;
        var elapsed = (now - current.time) * current.timing.rate;
        var audioPosition = current.timing.offset + elapsed;
        var ranges = current.timing.ranges || [];
        var actionRange = ranges.findIndex(([from, to]) => audioPosition >= from && audioPosition < to);
        if (pet.zone >= 2 && !panelMode) {
          for (const [key] of zones[pet.zone].residents) {
            const partner = residents.get(key);
            if (isOwned(partner)) window.PaperFace.respondToLead(partner,
              reduceMotion.matches ? null : pet.row.slug, ranges, audioPosition);
          }
        }
        if (current.row.slug === "crazy-pigeon") {
          var [tilt, lift] = window.PaperFace.flockSway(reduceMotion.matches ? [] : ranges, audioPosition);
          stage.style.setProperty("--orchard-tilt", tilt + "deg");
          stage.style.setProperty("--orchard-lift", lift + "px");
        }
        window.PaperFace.cueMotion(pet, reduceMotion.matches ? null : ranges[actionRange], audioPosition);
        var pose = actionRange >= 0 ? 1 : 0;
        if (pose !== pet.pose) {
          pet.pose = pose;
          pet.img.src = pet.row.frames[pose];
          if (pet.row.move === "beats" && !reduceMotion.matches) {
            pet.img.style.transform = pose ? "rotate(" + (actionRange % 2 ? 4 : -6) + "deg)" : "";
          }
        }
      }
    }
    if (reduceMotion.matches) return;
    residents.forEach(pet => {
      if (!pet.el || !pet.face || (current && current.pet === pet) || !isOwned(pet)) return;
      pet.face.render(inView(pet) ? window.PaperFace.sample(pet.row.idleFace, now) : 0);
    });
  }

  function closeBook() {
    leaveVoiceView();
    get("book-panel").hidden = true;
    document.querySelector(".ranch").inert = false;
    panelMode = "";
    if (panelOwner) panelOwner.focus();
    nextAuto = audio.stepAt(performance.now()) + 12;
  }

  function actionButton(label, handler, kind = "paper-button", price) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = kind;
    button.textContent = label;
    if (price !== undefined) button.dataset.price = price;
    button.onclick = handler;
    return button;
  }

  function landmark(index) {
    var element = document.createElement("i");
    element.className = "landmark";
    element.dataset.landmark = index;
    element.setAttribute("aria-hidden", "true");
    return element;
  }

  function openPanel(mode, owner) {
    leaveVoiceView();
    crossing = null;
    if (atShow()) show.stop();
    panelMode = mode;
    updateShowStrip();
    panelZone = activeZone;
    if (mode === "book") bookPage = activeZone;
    panelOwner = owner;
    status("");
    if (current && current.automatic) stopCue();
    queuedDuet = null;
    get("book-panel").hidden = false;
    get("book-body").scrollTop = 0;
    document.querySelector(".ranch").inert = true;
    renderPanel();
    get("book-close").focus();
  }

  function renderPanel() {
    var body = get("book-body");
    var offset = body.scrollTop;
    body.replaceChildren();
    get("book-panel").dataset.view = panelMode;
    get("book-title").textContent = { manage: "牧场经营", map: "牧场地图", book: "住客簿", sound: "声音设置", voice: "住客簿", support: "解锁池塘" }[panelMode];
    if (panelMode === "manage") renderManagement(body);
    else if (panelMode === "map") renderMap(body);
    else if (panelMode === "book") renderBook(body);
    else if (panelMode === "sound") renderSound(body);
    else if (panelMode === "voice") renderVoice(body, voiceView);
    else if (panelMode === "support") window.RanchToySupport.show(body, () => {
      state.supportVerified = true;
      save();
    }, closeBook);
    body.scrollTop = offset;
    updateHUD();
  }

  function renderManagement(body) {
    var tabs = document.createElement("nav");
    tabs.className = "district-select";
    tabs.setAttribute("aria-label", "经营区域");
    zones.forEach((zone, index) => {
      var tab = actionButton(zone.label, () => {
        panelZone = index;
        get("book-body").scrollTop = 0;
        renderPanel();
        get("book-body").querySelector('[aria-current="true"]').focus();
      });
      tab.dataset.manageArea = index;
      tab.setAttribute("aria-current", String(panelZone === index));
      tabs.appendChild(tab);
    });
    body.appendChild(tabs);
    var zone = zones[panelZone];
    var count = state.counts[panelZone];
    var title = document.createElement("h3");
    title.className = "management-house";
    title.textContent = zone.name + " · " + count + "/" + zone.residents.length + " 位住客";
    body.appendChild(title);
    if (panelZone > state.openedThrough) {
      var frontier = state.openedThrough;
      body.appendChild(actionButton("去" + zones[frontier].name + "查看扩建条件", () => {
        panelZone = frontier;
        renderPanel();
      }));
      return;
    }
    var board = document.createElement("div");
    board.className = "management-board";
    zone.residents.forEach(entry => {
      var pet = residents.get(entry[0]);
      var ownedLevel = petLevel(pet);
      var card = document.createElement("article");
      card.className = "resident-card" + (ownedLevel ? "" : " unowned");
      var art = new Image();
      art.alt = "";
      art.src = pet.row.frames[0];
      var caption = document.createElement("div");
      var name = document.createElement("strong");
      name.textContent = pet.row.name + " ";
      var details = document.createElement("p");
      var button;
      if (ownedLevel) {
        var stars = document.createElement("span");
        stars.className = "stars";
        stars.textContent = "★" + ownedLevel;
        name.appendChild(stars);
        var currentInterval = (economy.songInterval(ownedLevel) / 1000).toFixed(1);
        var currentPace = Math.round(economy.walkMultiplier(ownedLevel) * 100);
        if (ownedLevel < economy.LEVEL_MAX) {
          var cost = economy.upgradeCost(pet, ownedLevel);
          var nextInterval = (economy.songInterval(ownedLevel + 1) / 1000).toFixed(1);
          var nextPace = Math.round(economy.walkMultiplier(ownedLevel + 1) * 100);
          details.textContent = "轮唱 " + currentInterval + " → " + nextInterval + " 秒 · 步速 " + currentPace + " → " + nextPace + "%";
          button = actionButton("升星 · " + cost, () => start().then(() => upgrade(pet)), "solid-button", cost);
          button.dataset.upgrade = pet.row.slug;
        } else {
          details.textContent = "轮唱 " + currentInterval + " 秒 · 步速 " + currentPace + "%";
          button = actionButton("试听", () => start().then(() => playCue(pet.row, performance.now(), "tap")));
        }
      } else {
        details.textContent = "开放草场后入住";
        button = actionButton("待收养", null);
        button.disabled = true;
      }
      caption.append(name, details);
      card.append(art, caption, button);
      board.appendChild(card);
    });
    body.appendChild(board);
    var entry = economy.gate(state, zones, panelZone);
    if (entry) {
      var expansion = document.createElement("div");
      expansion.className = "gate-card";
      var caption = document.createElement("div");
      var heading = document.createElement("strong");
      heading.textContent = "扩建" + zones[panelZone + 1].name;
      var conditions = document.createElement("p");
      var needsSupport = panelZone === 2 && window.RanchToySupport && !state.supportVerified;
      conditions.textContent = "★2 住客 " + (entry.trained ? 1 : 0) + "/1 · 全员入住"
        + (needsSupport ? " · 关注＋三连" : "");
      caption.append(heading, conditions);
      var from = panelZone;
      var build = actionButton("扩建 · " + entry.cost, () => start().then(() => expand(from)), "solid-button", entry.cost);
      build.dataset.expand = from;
      expansion.append(landmark(from + 1), caption, build);
      body.appendChild(expansion);
    }
    var lead = residents.get(zone.duet[0]);
    var partner = residents.get(zone.duet[1]);
    if (isOwned(lead) && isOwned(partner)) {
      var duet = actionButton("听合奏 · " + lead.row.name + " ＋ " + partner.row.name, () => {
        closeBook();
        focusZone(lead.zone);
        if (stages[lead.zone]) switchShow(false);
        start().then(() => hear(lead, true));
      });
      duet.classList.add("duet-button");
      body.appendChild(duet);
    }
  }

  function renderMap(body) {
    var plot = document.createElement("div");
    plot.className = "map-plot";
    var art = new Image();
    art.alt = "丘陵牧场全图";
    art.src = "images/hillside-ranch/pastures-overview.webp";
    plot.appendChild(art);
    zones.forEach((zone, index) => {
      var pin = actionButton(zone.label, () => {
        closeBook();
        focusZone(index);
      }, "map-pin");
      pin.dataset.area = index;
      pin.dataset.locked = String(index > state.openedThrough);
      pin.setAttribute("aria-current", String(index === activeZone));
      pin.setAttribute("aria-label", zone.name + "，" + (index <= state.openedThrough ? state.counts[index] + " 位住客" : "待扩建"));
      pin.style.left = (zone.center[0] / WIDTH * 100) + "%";
      pin.style.top = (zone.center[1] / HEIGHT * 100) + "%";
      pin.prepend(landmark(index));
      plot.appendChild(pin);
    });
    var hint = document.createElement("p");
    hint.className = "map-legend";
    hint.textContent = "点地标跳转。浅棕色区域待扩建。";
    body.append(plot, hint);
  }

  function renderSound(body) {
    var controls = document.createElement("div");
    controls.className = "sound-controls";
    function soundSwitch(id, title, key, setter) {
      var button = actionButton("", () => {
        state[key] = !state[key];
        setter(state[key]);
        sync();
        save();
      });
      button.id = id;
      function sync() {
        button.textContent = title + (state[key] ? " · 开" : " · 关");
        button.setAttribute("aria-pressed", String(state[key]));
      }
      sync();
      return button;
    }
    controls.append(
      soundSwitch("music", "牧场配乐", "music", on => audio.setMusic(on)),
      soundSwitch("voices", "住客语音", "voices", on => audio.setVoice(on))
    );
    body.appendChild(controls);
  }

  function renderBook(body) {
    var index = bookPage;
    var zone = zones[index];
    var pages = document.createElement("nav");
    pages.className = "guest-pages";
    pages.setAttribute("aria-label", "住客簿分页");
    zones.map(item => item.label).concat("音效").forEach((label, page) => {
      var tab = actionButton(label, () => {
        if (bookPage === page) return;
        stopCue();
        status("");
        bookPage = page;
        body.scrollTop = 0;
        renderPanel();
        body.querySelector('[aria-current="page"]').focus();
      }, "guest-page-tab");
      if (index === page) tab.setAttribute("aria-current", "page");
      pages.appendChild(tab);
    });

    var heading = document.createElement("div");
    heading.className = "guest-page-heading";
    var title = document.createElement("h3");
    title.textContent = zone ? zone.name : "转场音效";
    heading.appendChild(title);
    if (zone) {
      var count = document.createElement("span");
      count.textContent = state.counts[index] + " / " + zone.residents.length;
      count.setAttribute("aria-label", "已入住 " + state.counts[index] + " 位，共 " + zone.residents.length + " 位");
      heading.appendChild(count);
    }

    var grid = document.createElement("div");
    grid.className = "guest-grid";
    grid.dataset.bookPage = index;
    var rows = zone ? zone.residents.map(([key]) => clips.get(key)) : window.RANCH_ROSTER.filter(row => row.audio);
    rows.forEach(row => {
      var pet = residents.get(row.slug);
      var stars = pet ? economy.level(state, pet) : 0;
      var locked = pet && (!stars || pet.zone > state.openedThrough);
      var recorded = pet && !locked && voiceLibrary.entries.has(row.slug);
      var source = recorded ? "玩家自录" : "系统声音";
      var bonus = recorded && state.voiceBonuses.get(row.slug);
      var bonusLabel = bonus && voiceBonusLabel(bonus);
      var button = actionButton("", () => {
        if (!pet) {
          start().then(() => playCue(row, performance.now(), "full"));
          return;
        }
        stopCue();
        audio.cutAccent();
        audio.clearMotif();
        body.scrollTop = 0;
        panelMode = "voice";
        voiceView = { row, draft: null, recording: null, saving: false };
        status("");
        renderPanel();
        get("voice-back").focus();
      }, "guest-card");
      button.disabled = Boolean(locked);
      if (pet && !locked) button.dataset.voice = row.slug;
      if (pet) button.dataset.voiceSource = recorded ? "player" : "system";
      var description = locked ? "待招募" : pet ? stars + " 星" : "播放";
      button.setAttribute("aria-label", [row.name, description, pet && source, bonusLabel].filter(Boolean).join("，"));

      var art = document.createElement("span");
      art.className = "guest-art";
      if (pet) {
        var img = document.createElement("img");
        img.alt = "";
        img.src = row.frames[0];
        img.decoding = "async";
        art.appendChild(img);
      } else {
        var icon = document.createElement("i");
        icon.className = "ui-sticker";
        icon.dataset.icon = "sound";
        icon.setAttribute("aria-hidden", "true");
        art.appendChild(icon);
      }
      var name = document.createElement("span");
      name.className = "guest-name";
      name.textContent = row.name;
      button.append(art, name);
      if (pet) {
        var voice = document.createElement("span");
        voice.className = "guest-voice";
        var tag = document.createElement("span");
        tag.className = "guest-voice-source";
        tag.textContent = source;
        voice.appendChild(tag);
        if (bonus) {
          var reward = document.createElement("span");
          reward.className = "guest-voice-bonus";
          reward.textContent = bonusLabel;
          voice.appendChild(reward);
        }
        var badge = document.createElement("span");
        badge.className = locked ? "guest-lock" : "guest-stars";
        if (stars) badge.textContent = "★" + stars;
        badge.setAttribute("aria-hidden", "true");
        button.append(voice, badge);
      }
      grid.appendChild(button);
    });
    body.append(pages, heading, grid);

    if (!zone || index > state.openedThrough) return;
    var take = lastTake(index);
    var replays = [...zone.scenes, zone.skit].filter(scene => state.scenes[scene.id]?.every(note => state.levels[note.key] > 0));
    if (!take.length && !replays.length) return;

    function bookReplay(notes, outro) {
      closeBook();
      focusZone(index);
      switchShow(true);
      replayShow(notes, outro);
    }
    var history = document.createElement("details");
    history.className = "guest-replays";
    var summary = document.createElement("summary");
    summary.textContent = "合奏回放";
    history.appendChild(summary);
    if (take.length) history.appendChild(actionButton("上次合奏", () => bookReplay(take)));
    replays.forEach(scene => history.appendChild(actionButton(scene.title,
      () => bookReplay(state.scenes[scene.id], scene === zone.skit ? null : clips.get("bakayarou")))));
    body.appendChild(history);
  }

  function leaveVoiceView() {
    if (!voiceView) return;
    voiceView.recording?.abort();
    voiceView = null;
    audio.cut();
    audio.setMusic(state.music);
  }

  function updateVoiceBonus(slug, entry) {
    var bonus = voiceTools.bonusForScore(entry?.score);
    if (bonus) state.voiceBonuses.set(slug, bonus);
    else state.voiceBonuses.delete(slug);
  }

  function voiceBonusLabel(bonus) {
    return "收益 +" + bonus + "%";
  }

  function renderVoiceComparison(original, take) {
    var figure = document.createElement("figure");
    figure.className = "voice-comparison";
    var legend = document.createElement("figcaption");
    var chart = document.createElement("canvas");
    chart.width = 640;
    chart.height = 112;
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", take ? "按各自时长对齐的原声与录音起伏" : "原声起伏");
    var ctx = chart.getContext("2d");
    var left = 8, right = chart.width - 8, baseline = 104;
    ctx.strokeStyle = "#dfd5b8";
    ctx.lineWidth = 2;
    for (const y of [26, 65, baseline]) {
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    }
    draw(original, "原声", "original", "#697331", "#a2b24b32");
    draw(take, "我的录音", "take", "#7f52ad", "#a97ade38");
    var rule = document.createElement("small");
    rule.textContent = "时长也计分 · " + voiceTools.BONUS_TIERS.slice().reverse()
      .map(tier => tier.score + "% 起 +" + tier.bonus + "%").join(" · ");
    figure.append(legend, chart, rule);
    return figure;

    function draw(clip, label, kind, stroke, fill) {
      if (!clip) return;
      var key = document.createElement("span");
      key.dataset.track = kind;
      key.textContent = label + " " + clip.duration.toFixed(2).replace(/0$/, "") + " 秒";
      legend.appendChild(key);
      ctx.beginPath();
      clip.shape.forEach((height, index) => {
        var x = left + index * (right - left) / (clip.shape.length - 1);
        var y = baseline - height * 87;
        if (index) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.strokeStyle = stroke;
      ctx.lineWidth = kind === "original" ? 5 : 3;
      ctx.lineJoin = "round";
      ctx.setLineDash(kind === "take" ? [9, 5] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineTo(right, baseline);
      ctx.lineTo(left, baseline);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  function renderVoice(body, view) {
    var row = view.row;
    var entry = voiceLibrary.entries.get(row.slug);
    var back = actionButton("‹ 返回", () => {
      leaveVoiceView();
      panelMode = "book";
      status("");
      renderPanel();
      Array.from(body.querySelectorAll("[data-voice]")).find(button => button.dataset.voice === row.slug)?.focus();
    });
    back.id = "voice-back";
    var card = document.createElement("section");
    card.className = "voice-card";
    var profile = document.createElement("div");
    profile.className = "voice-profile";
    var art = document.createElement("img");
    art.alt = "";
    art.src = row.frames[0];
    var info = document.createElement("div");
    var title = document.createElement("h3");
    title.textContent = row.name;
    var hint = document.createElement("p");
    hint.textContent = "最长 10 秒 · 仅本机保存";
    var original = audio.buffers.get(row.slug);
    var originalProfile = original && voiceTools.profile(original, row.clip[0], row.clip[1]);
    var savedClip = audio.customVoices.get(row.slug);
    var take = view.draft || entry;
    var takeClip = view.draft?.clip || savedClip;
    var result = document.createElement("div");
    result.className = "voice-result";
    result.setAttribute("role", "status");
    var match = document.createElement("span");
    match.textContent = take ? (view.draft ? "新录音" : "已保存") + " · " +
      (Number.isFinite(take.score) ? "相似度 " + take.score + "%" : "可试听") : "正在使用原声";
    result.appendChild(match);
    var bonus = voiceTools.bonusForScore(take?.score);
    if (bonus) {
      var bonusTag = document.createElement("strong");
      bonusTag.textContent = voiceBonusLabel(bonus) + (view.draft ? " · 待保存" : "");
      result.appendChild(bonusTag);
    }
    var controls = document.createElement("div");
    controls.className = "voice-controls";
    var reference = actionButton("听原声", () => audio.play(row, performance.now(), "preview"));
    reference.disabled = !audio.buffers.has(row.slug);
    var preview = actionButton(view.draft ? "试听新录音" : "试听配音", () => {
      audio.play(row, performance.now(), "preview", view.draft?.clip || savedClip);
    });
    preview.hidden = !view.draft && !savedClip;
    var record = actionButton("开始录音", startRecording, "solid-button");
    var saveVoice = actionButton("保存配音", () => changeVoice(view.draft), "solid-button");
    saveVoice.hidden = !view.draft;
    var restore = actionButton("恢复原声", () => changeVoice(null));
    if (!entry) restore.hidden = true;
    var canRecord = Boolean(window.MediaRecorder && audio.ctx && voiceLibrary.db &&
      (window.toy?.requestMicrophone || navigator.mediaDevices?.getUserMedia));
    record.disabled = !canRecord;
    if (!canRecord) hint.textContent = "此处暂无法录音";
    controls.append(reference, preview, record, saveVoice, restore);
    info.append(title, hint);
    profile.append(art, info);
    card.appendChild(profile);
    if (originalProfile || takeClip) card.appendChild(renderVoiceComparison(originalProfile, takeClip));
    card.append(result, controls);
    body.append(back, card);

    function lockControls() {
      for (const button of controls.children) button.disabled = true;
    }

    async function startRecording() {
      var controller = new AbortController();
      view.recording = controller;
      audio.cut();
      audio.setMusic(false);
      lockControls();
      record.textContent = "等待麦克风…";
      status("");
      try {
        var blob = await voiceTools.record(controller.signal, stop => {
          record.textContent = "停止录音";
          record.disabled = false;
          result.textContent = "录音中 · 最长 10 秒";
          record.onclick = () => {
            record.disabled = true;
            stop();
          };
        });
        if (controller.signal.aborted) return;
        if (!blob?.size) {
          status("没录到声音，再试一次吧。");
          return;
        }
        var buffer = await voiceTools.decode(audio.ctx, blob);
        if (controller.signal.aborted) return;
        var clip = voiceTools.profile(buffer);
        if (!clip) {
          status("录音太短或声音太小，再试一次吧。");
          return;
        }
        view.draft = { slug: row.slug, blob, score: voiceTools.similarity(originalProfile, clip), clip: { ...clip, buffer } };
        status("");
      } catch (error) {
        if (!controller.signal.aborted) status("录音未完成，请检查麦克风权限后重试。");
      } finally {
        if (view.recording === controller) {
          view.recording = null;
          if (voiceView === view) {
            audio.setMusic(state.music);
            renderPanel();
          }
        }
      }
    }

    async function changeVoice(draft) {
      if (view.saving) return;
      view.saving = true;
      audio.cut();
      lockControls();
      var saved = draft && { slug: row.slug, blob: draft.blob, score: draft.score };
      var message;
      try {
        await voiceLibrary.write(row.slug, saved);
        settleIncome(false);
        if (draft) audio.customVoices.set(row.slug, draft.clip);
        else audio.customVoices.delete(row.slug);
        updateVoiceBonus(row.slug, saved);
        view.draft = null;
        updateHUD();
        message = draft ? "配音已保存在本机" : "已恢复原声";
      } catch (error) {
        message = "本地存档写入失败，请重试。";
      } finally {
        view.saving = false;
        if (voiceView === view) {
          renderPanel();
          status(message);
        } else if (panelMode === "book") renderPanel();
      }
    }
  }

  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0 || gesture || event.target.closest(".return-button, .start-card, .show-tools, .trail-sign")) return;
    crossing = null;
    gesture = {
      id: event.pointerId, sx: event.clientX, sy: event.clientY, x: camera.x, y: camera.y,
      button: event.target.closest(".resident"), moved: false
    };
  });
  stage.addEventListener("pointermove", event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    var dx = event.clientX - gesture.sx;
    var dy = event.clientY - gesture.sy;
    if (!gesture.moved && Math.hypot(dx, dy) > 7) {
      gesture.moved = true;
      stage.setPointerCapture(event.pointerId);
    }
    if (gesture.moved) moveCamera(gesture.x - dx / camera.scale, gesture.y - dy / camera.scale, true);
  });
  stage.addEventListener("pointerup", event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    var tap = !gesture.moved && gesture.button;
    if (gesture.moved && started) save();
    gesture = null;
    if (tap) {
      const rect = tap.getBoundingClientRect();
      const tier = clamp(2 - Math.floor(3 * (event.clientY - rect.top) / rect.height), 0, 2);
      activateButton(tap, tier);
    }
  });
  stage.addEventListener("pointercancel", event => {
    if (gesture && gesture.id === event.pointerId) gesture = null;
  });
  stage.addEventListener("click", event => {
    var button = event.target.closest(".resident");
    if (event.detail === 0 && button) activateButton(button);
  });
  function activateButton(button, tier = 1) {
    function activate() {
      if (button.hidden || panelMode) return;
      crossing = null;
      revealGuestName(button);
      if (!button.dataset.guest) return hear(residents.get(button.dataset.slug));
      var key = button.dataset.guest;
      if (current) stopCue();
      show.tap(key, performance.now(), tier);
      updateShowStrip();
    }
    if (started) activate();
    else start().then(activate);
  }
  window.addEventListener("blur", () => { gesture = null; });
  window.addEventListener("resize", fit);

  get("start").onclick = start;
  get("show-switch").onclick = () => switchShow(!showEnabled);
  get("show-replay").onclick = () => replayShow();
  for (var [id, mode] of [["manage", "manage"], ["map", "map"], ["book", "book"], ["settings", "sound"]]) {
    let opener = get(id);
    let view = mode;
    opener.onclick = () => openPanel(view, opener);
  }
  get("book-close").onclick = closeBook;
  get("book-panel").addEventListener("click", event => {
    if (event.target === get("book-panel")) closeBook();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !get("book-panel").hidden) closeBook();
  });
  get("return").onclick = () => focusZone(activeZone);
  get("recruit").onclick = () => {
    var action = mainAction;
    if (action) start().then(action);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      voiceView?.recording?.abort();
      crossing = null;
      if (atShow()) show.stop();
      darkSince = performance.now();
      gesture = null;
      stopCue();
      if (audio.ctx) audio.ctx.suspend().catch(() => {});
    } else if (darkSince) {
      if (started) {
        if (audio.ctx) audio.ctx.resume().catch(() => {});
        audio.resetClock(performance.now());
        nextAuto = 16;
      }
      queuedDuet = null;
      darkSince = 0;
      var amount = settleIncome(false);
      if (amount) status("离开期间收入 · +" + amount + " 金币");
    }
  });

  setupShow(0, [[452,746,132],[593,749,147],[476,888,131],[614,888,131]]);
  setupShow(1, [[163,469,110],[310,461,110],[254,550,116],[136,551,120]]);
  setupShow(2, [[630,510,128],[815,494,126],[720,590,122],[879,577,115]]);
  setupShow(3, [[1144,778,112],[1239,821,136],[1390,790,116],[1098,751,108]]);
  setupShow(4, [[1160,438,114],[1321,421,119],[1240,494,113],[1413,486,121]]);
  selectShow(activeZone);
  setupPassages();
  updateResidents();
  updateHUD();
  renderScenery();
  fit();
  voiceLibrary.ready.then(() => {
    for (const [slug, entry] of voiceLibrary.entries) updateVoiceBonus(slug, entry);
    incomeReady = true;
    var away = settleIncome(false);
    if (away) status("离开期间收入 · +" + away + " 金币");
    if (panelMode === "book") renderPanel();
    else updateHUD();
  });
  requestAnimationFrame(frame);
  setInterval(() => {
    if (!started || document.hidden) return;
    var now = performance.now();
    audio.advance(now, onStep);
    if (now - lastIncomeCheck > 240) {
      lastIncomeCheck = now;
      settleIncome(true);
    }
  }, 25);
}());
