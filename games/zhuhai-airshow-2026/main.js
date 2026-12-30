(async () => {
  const $ = id => document.getElementById(id);
  const { aircraft, categories, event } = window.AirshowCatalog;
  const { presets, buildRoute, createFlight, prepareRoute, withTakeoff, worldMeters } = window.AirshowFlight;
  const experience = window.AirshowExperience;
  const reportTools = window.AirshowReport;
  const community = window.AirshowCommunity;
  const instruments = window.AirshowInstruments;
  const catalog = new Map(aircraft.map(item => [item.id, item]));
  const fmt = (number, digits = 0) => Number(number).toFixed(digits);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const device = window.AirshowDevice;
  const graffiti = [
    { key: 'heart', name: '爱心', route: 'heart' }, { key: 'star', name: '五角星', route: 'star' },
    { key: 'smile', name: '笑脸', route: 'smile' }, { key: 'circle', name: '圆形', route: 'circle' },
    { key: 'spiral', name: '螺旋', route: 'spiral' }, { key: 'free', name: '自由图案' }
  ];
  const challenges = [
    { key: 'loop', name: '运输机大回环', route: 'loop', aircraft: 'y20b', description: '使用运-20B 完成大回环。减速有助于保住机翼。' },
    { key: 'fighter-loop', name: '隐身战机大回环', route: 'loop', aircraft: 'j20a', description: '使用歼-20A 沿参考路线完成大回环。', maxG: 8, throttle: 0 },
    { key: 'rolls', name: '勇士连续滚转', route: 'rolls', aircraft: 'su35s', description: '驾驶苏-35S 通过航门，并完成三次滚转。', rolls: 3 },
    { key: 'heart', name: '爱心彩烟', route: 'heart', aircraft: 'j10c', description: '用歼-10C 的彩烟画出爱心，控制过载。', maxG: 8.5, throttle: 0, requiresSmoke: true },
    { key: 'precision', name: '空中预警精确航线', route: 'precise', aircraft: 'kj600', description: '驾驶空警-600 沿精确航线通场，最大过载不超过 5 G。', maxG: 5 },
    { key: 'formation', name: '骑士三机彩烟', route: 'formation', aircraft: 'l15e', description: '用三架 L-15E 沿参考航线完成彩烟表演。', formation: 3, requiresSmoke: true },
    { key: 'amphibian', name: 'AG600 低速通场', route: 'pass', aircraft: 'ag600', description: '使用 AG600 完成平稳通场，最大过载不超过 3 G。', maxG: 3 },
    { key: 'heli', name: '旋翼低速走廊', route: 'precise', aircraft: 'z20j', description: '使用直-20J 完成低速精确航线，最大过载不超过 3 G。', maxG: 3 }
  ];
  const stage = $('flight-deck');
  const graphicsMessage = $('graphics-message');
  const startupStatus = $('startup-status');
  const transitionStatus = $('transition-status');
  let preparingScene = false;
  let transitionStartedAt = 0;

  function finishLoading(overlay, startedAt, onDone) {
    if (overlay.dataset.loadState) return;
    overlay.dataset.loadStep = '4';
    overlay.dataset.loadState = 'ready';
    if (reducedMotion.matches || document.hidden) {
      onDone();
      return;
    }
    // 首帧已绘制才填满进度条。快速载入时先让飞机落位，再飞出画面。
    setTimeout(() => {
      if (overlay.hidden || overlay.dataset.loadState !== 'ready') return;
      overlay.dataset.loadState = 'leaving';
      setTimeout(() => {
        if (!overlay.hidden && overlay.dataset.loadState === 'leaving') onDone();
      }, 245);
    }, Math.max(145, 330 - (performance.now() - startedAt)));
  }

  function afterPaint(run) {
    // 先交出一帧，让浏览器有机会绘制提示，再开始准备场景或预览图。
    requestAnimationFrame(() => requestAnimationFrame(run));
  }

  function loadScene(label, prepare, recover) {
    if (!transitionStatus.hidden) return;
    $('transition-label').textContent = label;
    delete transitionStatus.dataset.loadState;
    transitionStatus.dataset.loadStep = '1';
    transitionStartedAt = performance.now();
    transitionStatus.hidden = false;
    preparingScene = true;
    afterPaint(() => {
      try {
        transitionStatus.dataset.loadStep = '2';
        prepare();
        transitionStatus.dataset.loadStep = '3';
        lastFrame = performance.now();
        nextDraw = 0;
      } catch (error) {
        transitionStatus.hidden = true;
        console.error('场景载入失败', error);
        recover?.();
        statusMessage('画面载入失败，请重试。');
      } finally {
        preparingScene = false;
      }
    });
  }

  function showStartupError(message) {
    stage.dataset.startup = 'error';
    graphicsMessage.textContent = message;
    graphicsMessage.hidden = false;
  }

  let scene;
  try {
    $('startup-label').textContent = '正在加载地景贴图…';
    const textures = await window.loadAirshowTextures();
    startupStatus.dataset.loadStep = '3';
    $('startup-label').textContent = '正在准备飞行场景…';
    await new Promise(afterPaint);
    scene = window.createAirshowScene($('world'), textures);
  } catch (error) {
    showStartupError(startupStatus.dataset.loadStep === '3'
      ? '无法启动三维场景，请检查浏览器的 WebGL 支持后重试。'
      : '地景贴图加载失败，请重新加载。');
    console.error(error);
    return;
  }

  const canvas = scene.renderer.domElement;
  const loadedRenderTier = window.AirshowQuality.renderTier;
  const canvasPoint = event => device.toLocalPoint(event.clientX, event.clientY, canvas);
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '三维航展空域。启用绘制航线后在画面上拖动。');
  const state = {
    mode: 'sandbox', selected: catalog.get('j10c'), category: 'airforce', points: [], route: null,
    target: null, objective: null, name: '', preset: '', drawing: false, touchDrawing: false, history: [],
    phase: 'idle', flight: null, session: null, report: null, view: 'plan', depth: 0, sound: false, inspecting: true,
    gear: 0, exhibitGear: true, previewSurfaces: false, home: false, weather: 'clear'
  };
  const statusMessage = (message = '') => { $('notice').textContent = message; };

  async function startWelcome() {
    await community.showMobileAppGuide();
    const guideKey = 'airshow-touch-guide-seen';
    let seen = false;
    try { seen = localStorage.getItem(guideKey) === '1'; } catch { /* 存储不可用时仍显示入门提示。 */ }
    if (!device.isMobile() || seen || active() || document.querySelector('dialog[open]')) {
      community.start();
      return;
    }
    const guide = $('touch-guide-dialog');
    // 入门提示关闭后再进入原有互动奖励流程，避免叠出两个弹窗。
    guide.addEventListener('close', () => {
      try { localStorage.setItem(guideKey, '1'); } catch { /* 本页只弹出一次。 */ }
      community.start();
    }, { once: true });
    guide.showModal();
  }

  const active = () => ['flying', 'paused', 'ending', 'replay'].includes(state.phase);
  // 手机即使选了桌面布局，也使用触屏绘制流程。
  const usesTouchDrawing = () => state.touchDrawing || device.isMobile()
    || document.documentElement.dataset.airshowTouchDevice === 'true';
  let replay = null;
  let assistEnabled = true;
  let soundEnabled = true;
  const desktopControls = $('desktop-flight-controls');
  const invertWS = $('invert-ws');
  const mouseView = $('mouse-view-enabled');
  let customSmoke = '';
  try {
    assistEnabled = localStorage.getItem('airshow-pattern-assist') !== 'false';
    soundEnabled = localStorage.getItem('airshow-audio') !== 'false';
    desktopControls.value = localStorage.getItem('airshow-desktop-flight-controls') === 'mouse' ? 'mouse' : 'keyboard';
    invertWS.checked = localStorage.getItem('airshow-invert-ws') !== 'false';
    mouseView.checked = localStorage.getItem('airshow-mouse-view') !== 'false';
    const savedSmoke = localStorage.getItem('airshow-custom-smoke') || '';
    if (/^#[0-9a-f]{6}$/i.test(savedSmoke)) customSmoke = savedSmoke;
  } catch {}
  // 尚未解锁音频时也显示已保存的偏好，起飞前可以一键静音。
  $('audio').setAttribute('aria-pressed', String(soundEnabled));
  const gearSupported = () => Boolean(scene.hasLandingGear?.(state.selected.id));
  const flyable = () => state.selected.playable && !community.lockFor(state.selected.id);
  const canStartPlannedFlight = () => !state.home && !state.inspecting && !state.drawing && Boolean(state.route) &&
    flyable() && (community.follows() || !state.preset && state.mode !== 'challenge');
  function checkAircraftAccess() {
    const lock = community.lockFor(state.selected.id);
    if (lock) community.open(state.selected.name + ' 需要' + lock + '。');
    return !lock && state.selected.playable;
  }
  function checkFollowAccess(feature) {
    if (community.follows()) return true;
    community.open('关注本作作者后，可打开' + feature + '。关注后返回，点击「领取奖励」。');
    return false;
  }
  let menuThumbnailPending = true;
  const steeringKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e', 'z', 'x', 'shift', 'b']);
  const heldKeys = new Set();
  const combatInput = { pointer: null, fire: false, missile: false };
  const inCombat = () => state.phase === 'flying' && state.session?.solo?.fighting;
  const boostButton = $('touch-boost');
  let touchBoost = false;
  const brakeButton = $('touch-brake');
  let brakePointer = null;
  let touchEnabledOverridden = false;
  const cockpitAim = { yaw: 0, pitch: 0, pointer: null };
  const mouseSteering = { x: 0, y: 0 };
  let pointerLockRequest = null;
  let pointerLockError = '';
  // 嵌在平台 iframe 里时浏览器常不给指针锁定（缺少 allow="pointer-lock"）。
  // 这种情况下不再拦住演习，改用光标位置直接操纵。
  let pointerLockFallback = false;
  let unlockedAt = -Infinity;
  let lockedLook = false;
  const menuButtons = Array.from($('home-nav').querySelectorAll('button'));
  // 检查遮罩下方实际可点击的入口，包含手机竖屏旋转和父容器裁切。
  function menuEntryReady(button) {
    const rect = button.getBoundingClientRect();
    if (!rect.width || !rect.height || button.disabled) return false;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    if (!document.elementsFromPoint) return x >= 0 && x < innerWidth && y >= 0 && y < innerHeight;
    const hit = document.elementsFromPoint(x, y).find(node => !startupStatus.contains(node));
    return button.contains(hit);
  }

  function revealStartup() {
    if (state.home) {
      if (startupStatus.dataset.loadStep !== 'menu') {
        startupStatus.dataset.loadStep = 'menu';
        $('startup-label').textContent = '正在准备主菜单…';
      }
      if (!menuEntryReady($('menu-play')) || !menuEntryReady($('menu-free-flight'))) {
        // 矮窗口中菜单可能被标题挤出可见区域，保留可滚动的入口。
        if ($('home-nav').offsetWidth) $('home-screen').toggleAttribute('data-compact-menu', true);
        return;
      }
    }
    // 在同一帧移交画面和点击，不等淡出定时器。分享航线直接进入准备界面。
    delete stage.dataset.startup;
    graphicsMessage.hidden = true;
    scene.loadSceneryDetail();
    startWelcome();
  }
  const compassMarks = Array.from(document.querySelectorAll('[data-heading-offset]'));
  const compassLabels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const menuBriefs = {
    play: '选择机体并绘制自己的航线。关注作者可解锁预设航线。',
    freeFlight: '选择地图自由飞行，或参加战斗试验，挑战虚拟靶机。',
    hangar: '查看历届影像可核对的参展机型、涂装及展出状态。',
    challenges: '选择演习科目，完成指定动作、过载或编队目标。',
    rewards: '查看关注、点赞、投币和收藏各自解锁的内容。',
    rankings: '查看五条固定航线的玩家排名、使用机型和得分。',
    encyclopedia: '查阅参展机型的机体特征、公开参数和资料来源。',
    settings: '调整画面、操纵方式和公开数据校准。'
  };
  let menuChoice = 0;
  let nextMenuUpdate = 0;
  let categoryPicker;
  let routePicker;
  const flightToolbar = $('flight-toolbar');
  const morePanel = $('flight-more-panel');
  function showFlightMore(open) {
    morePanel.hidden = !open;
    $('flight-more').setAttribute('aria-expanded', String(open));
  }
  const toolbarHome = flightToolbar.parentElement;
  const flightOptions = $('flight-options');
  const planningControls = flightOptions.nextElementSibling;
  const flightEnvironment = $('flight-environment');
  const environmentDisclosure = flightEnvironment.parentElement;
  function syncToolbarHeight() {
    stage.style.setProperty('--flight-toolbar-height', flightToolbar.offsetHeight + 'px');
  }
  if (window.ResizeObserver) new ResizeObserver(syncToolbarHeight).observe(flightToolbar);
  else window.addEventListener('resize', syncToolbarHeight);
  const hudWindows = {
    hangar: ['hangar', 'hangar-toggle'], pfd: ['flight-panel', 'pfd-toggle'], options: ['flight-options', 'options-toggle']
  };

  function updateSafeArea() {
    const extent = id => $(id).hidden ? 0 : $(id).offsetWidth + 20;
    const compact = device.isCompact();
    scene.setSafeArea?.({ left: compact ? 0 : extent('hangar'), right: compact ? 0 : extent('flight-panel') });
    syncNavigationClearance();
  }

  function openHUD(key, open) {
    if (key === 'options' && !flightToolbar.hidden) return;
    const [id, toggle] = hudWindows[key];
    const target = $(id);
    target.hidden = !open;
    if (key === 'hangar' && !open) categoryPicker?.close();
    $(toggle).setAttribute('aria-expanded', String(open));
    if (open && device.isCompact() && key !== 'options') {
      const other = key === 'hangar' ? 'pfd' : 'hangar';
      if (!$(hudWindows[other][0]).hidden) openHUD(other, false);
    }
    updateSafeArea();
  }

  function toggleHUD(key) {
    openHUD(key, $(hudWindows[key][0]).hidden);
  }

  function syncFlightToolbar() {
    const show = !device.isMobile() && (state.phase === 'flying' || state.phase === 'paused');
    const start = $('start');
    if (!show) {
      const startSlot = active() ? $('options-toggle').parentElement : $('route-launch');
      if (start.parentElement !== startSlot) startSlot.append(start);
    }
    if (show === !flightToolbar.hidden) return;
    showFlightMore(false);
    flightToolbar.hidden = !show;
    $('flight-deck').dataset.flightToolbar = String(show);
    // 搬动原有控件以沿用其状态和事件，退出桌面飞行后归回原来的菜单。
    if (show) {
      flightToolbar.prepend(start, $('quick-view'), $('gear-toggle'));
      morePanel.append(flightOptions, flightEnvironment);
      flightOptions.hidden = false;
      if ($('pause-dialog').open) $('pause-dialog').append(flightToolbar);
    } else {
      toolbarHome.append(flightToolbar);
      $('pfd-toggle').before($('quick-view'), $('gear-toggle'));
      planningControls.before(flightOptions);
      environmentDisclosure.append(flightEnvironment);
      openHUD('options', false);
    }
    if (!window.ResizeObserver) syncToolbarHeight();
  }

  function highlightMenu(index) {
    menuChoice = (index + menuButtons.length) % menuButtons.length;
    menuButtons.forEach((button, number) => button.classList.toggle('menu-choice', number === menuChoice));
    $('menu-brief').textContent = menuBriefs[menuButtons[menuChoice].dataset.menuAction];
  }

  function updateMenuExhibit() {
    const item = state.selected;
    $('menu-aircraft-name').textContent = item.name;
    $('menu-aircraft-status').textContent = item.status;
    $('menu-thumb').hidden = true;
    menuThumbnailPending = true;
  }

  function showHome(open, focus = true) {
    if (state.home === open || open && active()) return;
    if (open) {
      resetFinished();
      setDrawing(false);
      Object.keys(hudWindows).forEach(key => openHUD(key, false));
      updateMenuExhibit();
      nextMenuUpdate = 0;
    }
    state.home = open;
    $('flight-deck').dataset.screen = open ? 'home' : 'flight';
    $('home-screen').hidden = !open;
    $('deck-controls').hidden = open;
    scene.setMenuScreen?.(open);
    if (open) {
      highlightMenu(menuChoice);
      if (focus) menuButtons[menuChoice].focus({ preventScroll: true });
    } else if (focus) $('menu-return').focus({ preventScroll: true });
  }

  function updateMenuInstruments(now) {
    if (now < nextMenuUpdate || stage.dataset.short === 'true') return;
    // 等首页首帧呈现后，只给实际可见的当前展机生成图片。机库列表只显示名称。
    if (nextMenuUpdate && menuThumbnailPending && !stage.dataset.startup && !document.hidden &&
        $('menu-aircraft').offsetWidth && !document.querySelector('dialog[open]')) {
      menuThumbnailPending = false;
      try {
        const preview = scene.thumbnail(state.selected.id);
        if (preview) {
          $('menu-thumb').src = preview;
          $('menu-thumb').hidden = false;
        }
      } catch { /* 设备无法创建预览画布时仍显示机型名称。 */ }
    }
    nextMenuUpdate = now + 105;
    const t = scene.menuTelemetry?.();
    $('home-flight-display').hidden = !t;
    if (!t) return;
    $('home-speed').textContent = fmt(t.speed / 1.852).padStart(3, '0');
    $('home-alt').textContent = fmt(t.altitude * 3.28084).padStart(4, '0');
    $('home-heading').textContent = String((Math.round(t.heading) + 360) % 360).padStart(3, '0');
    for (const mark of compassMarks) {
      const direction = Math.round((t.heading + Number(mark.dataset.headingOffset)) / 45);
      mark.textContent = compassLabels[(direction + 8) % 8];
    }
  }

  const isManual = () => Boolean(active() && !replay && state.session?.controlManual);
  const canSwitchPilot = () => !state.session?.freeFlight && ['flying', 'paused'].includes(state.phase) && state.flight?.telemetry.state === 'flying';
  const usesExternalViews = () => state.selected.role === 'drone';
  const isDesktopManual = () => isManual() && !device.isMobile();
  const usesMouseSteering = () => !device.isMobile() && desktopControls.value === 'mouse';
  const isMouseFlight = () => isManual() && usesMouseSteering();
  const standardPitch = { push: 'S', pull: 'W' };
  const reversedPitch = { push: 'W', pull: 'S' };
  const pitchKeys = () => invertWS.checked ? reversedPitch : standardPitch;

  function pitchCaption() {
    const { push, pull } = pitchKeys();
    return `${push} 压杆 · ${pull} 拉杆`;
  }

  function syncPitchGuide() {
    const { push, pull } = pitchKeys();
    $('guide-pitch-down').textContent = push;
    $('guide-pitch-up').textContent = pull;
    $('hud-pitch-down').textContent = push;
    $('hud-pitch-up').textContent = pull;
  }

  function syncControlGuide() {
    const guide = $('hud-control-guide');
    guide.hidden = state.phase !== 'flying' || !isDesktopManual() || inCombat();
    if (guide.hidden) return;
    // 鼠标主操纵时，方向键和 WASD 只有微调幅度，右键观察跟随设置。
    const mouse = usesMouseSteering() && state.view !== 'free';
    $('hud-control-mouse').hidden = !mouse;
    $('hud-pitch-down-label').textContent = mouse ? '低头微调' : '压杆低头';
    $('hud-pitch-up-label').textContent = mouse ? '抬头微调' : '拉杆抬头';
    $('hud-steer-label').textContent = mouse ? '转向微调' : '左右转向';
    $('hud-control-gear').hidden = !gearSupported();
    $('hud-control-look').hidden = state.view !== 'cockpit' || !mouseView.checked;
  }

  function clearCombatInput() {
    heldKeys.delete('j');
    combatInput.pointer = null;
    combatInput.fire = combatInput.missile = false;
    $('touch-fire').setAttribute('aria-pressed', 'false');
  }

  function clearSteering() {
    heldKeys.clear();
    clearCombatInput();
    device.resetFlightControls();
    touchBoost = false;
    brakePointer = null;
    brakeButton.setAttribute('aria-pressed', 'false');
    updateBoostButton();
    clearMouseSteering();
    if (state.flight?.input) {
      Object.assign(state.flight.input, { pitch: 0, yaw: 0, roll: 0, rudder: 0 });
      state.flight.boost = false;
      state.flight.brake = false;
    }
  }

  function updateBoostButton() {
    boostButton.setAttribute('aria-pressed', String(touchBoost));
    boostButton.classList.toggle('is-held', touchBoost);
  }

  function stepSteering() {
    if (!state.flight) return;
    const arcade = state.session.freeFlight && state.session.solo?.mode !== 'quiet';
    if (state.session.freeFlight) state.flight.arcade = arcade;
    if (device.isMobile()) {
      Object.assign(state.flight.input, device.getFlightControls());
      if (arcade) {
        state.flight.independentRoll = stage.dataset.touchMode === 'advanced';
        if (!state.flight.independentRoll) state.flight.input.roll = 0;
      }
      state.flight.brake = brakePointer !== null;
      state.flight.boost = touchBoost;
      return;
    }
    if (arcade) state.flight.independentRoll = false;
    const pressed = (...keys) => Number(keys.some(key => heldKeys.has(key)));
    const axis = value => Math.sign(value) * Math.pow(Math.max(0, (Math.abs(value) - .07) / .93), 1.25);
    // 自由视角把鼠标留给镜头。反转设置只切换 W/S，方向键保留各自方向。
    const mouseFlight = usesMouseSteering() && state.view !== 'free';
    const mouseYaw = mouseFlight ? axis(mouseSteering.x) : 0;
    const mousePitch = mouseFlight ? axis(-mouseSteering.y) : 0;
    const keyGain = mouseFlight ? .28 : 1;
    const { push, pull } = pitchKeys();
    const keyPitch = pressed(pull.toLowerCase(), 'arrowup') - pressed(push.toLowerCase(), 'arrowdown');
    state.flight.input.pitch = clamp(mousePitch + keyGain * keyPitch, -1, 1);
    state.flight.input.yaw = clamp(mouseYaw + keyGain * (pressed('d', 'arrowright') - pressed('a', 'arrowleft')), -1, 1);
    state.flight.input.roll = pressed('e') - pressed('q');
    state.flight.input.rudder = pressed('x') - pressed('z');
    state.flight.brake = Boolean(pressed('b'));
    state.flight.boost = !state.flight.brake && Boolean(pressed('shift'));
    if (mouseFlight && mouseView.checked && !cockpitAim.pointer && !lockedLook) {
      scene.setCockpitLook?.(mouseYaw * .22, mousePitch * .14);
      scene.setFlightMouseLook?.(mouseYaw * .22, mousePitch * .14);
    }
  }

  const surfaceInputs = { pitch: 0, yaw: 0, roll: 0 };

  function actuate(telemetry) {
    Object.assign(surfaceInputs, window.AirshowFlightVisuals.controlInputs(telemetry.assistedControls || state.flight.input));
    telemetry.controls = surfaceInputs;
    if (state.session.route.takeoff && !state.session.gearReleased) {
      const oldGear = state.gear;
      state.gear = telemetry.gearTarget ?? 1;
      state.session.gearReleased = telemetry.groundSurface != null || !telemetry.groundRoll && state.gear === 0;
      if (oldGear !== state.gear) sync();
    }
    telemetry.gearTarget = state.gear;
  }

  const iconPaths = {
    brake: 'M5 5l7 6 7-6M5 11l7 6 7-6M4 21h16',
    boost: 'M4 15.5l8-12 8 12-8-4.5zM7.5 17l4.5-2.5 4.5 2.5M9.5 20.5L12 19l2.5 1.5',
    optics: 'M2 11.8s3.8-6.3 10-6.3 10 6.3 10 6.3-3.8 6.3-10 6.3-10-6.3-10-6.3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    gear: 'M5 4h13M9 4v5l4 5v2M9 9l6-5M17 18a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
    bank: 'M3 16l7-3 2-4 2 2 7-3M7 5a9 9 0 0 1 12 1m-1-4 1 4-4 1',
    pause: 'M7 5h2v14H7zM15 5h2v14h-2z',
    play: 'M6 3.5 20 12 6 20.5Z',
    burst: 'M1 13 8 6l3-1-1 3-7 7zm4 4 11-11 5-2-2 5L8 20zm7 4 6-6 4-1-1 3-6 6z',
    comet: 'M21.8 2.2 20 8l-7 7-.6 4-3 3-.6-5-3.6-3.6-4.2-.5 3-3 4-.5 8-6zM3 21l4-4M2 18l2-2M6 22l2-2',
    saucer: 'M6 11a6 6 0 0 1 12 0M3 12q9-4 18 0l1 2-6 3H8l-6-3zM6 13h.5m5 0h1m5 0h.5M9 19l-1 2m7-2 1 2',
    scope: 'M2 9V4h5m10 0h5v5m0 6v5h-5M7 20H2v-5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 10v4m-2-2h4',
    camera: 'M2 8h4l2-3h7l2 3h5v12H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    pfd: 'M3 5h18v14H3zM3 12h18m-13-2 4-3 4 3m-4 2v3m-5 1h2m6 0h2',
    sound: 'M4 9h4l4-4v14l-4-4H4zM15 9a5 5 0 0 1 0 6m2-8a8 8 0 0 1 0 10',
    full: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    settings: 'm10 3-.5 2-2 1-2-.5L4 8l1.5 1.5v3L4 14l1.5 2.5 2-.5 2 1 .5 2h4l.5-2 2-1 2 .5L20 14l-1.5-1.5v-3L20 8l-1.5-2.5-2 .5-2-1-.5-2zM12 8a3 3 0 1 0 .01 0',
    plane: 'M12 2l1.7 2.8v5l7.3 4.7v2l-7.3-2v4l2 1.4v1.3l-3.7-1-3.7 1v-1.3l2-1.4v-4l-7.3 2v-2l7.3-4.7v-5z',
    options: 'M3 6h18M3 12h18M3 18h18M8 4v4m8 2v4m-5 2v4',
    reset: 'M3 5v5h5M4 10a8 8 0 1 1 1 8m7-9v6m-3-3h6'
  };
  const iconGraphic = key => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + iconPaths[key] + '"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(icon => { icon.innerHTML = iconGraphic(icon.dataset.icon); });

  function option(value, label) {
    return new Option(label, value);
  }

  function renderCards() {
    const options = aircraft.filter(item => item.groups.includes(state.category));
    $('aircraft-list').replaceChildren(...options.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'aircraft-card';
      button.dataset.aircraft = item.id;
      button.setAttribute('aria-pressed', String(item.id === state.selected.id));
      button.disabled = active();
      const details = document.createElement('span');
      const name = document.createElement('strong');
      const type = document.createElement('small');
      const specs = document.createElement('span');
      specs.className = 'card-spec';
      specs.textContent = item.playable ? item.stats.speed + ' km/h · ' + item.stats.g + ' G' : item.status;
      name.textContent = item.name;
      type.textContent = item.type;
      details.append(name, type, specs);
      button.append(details);
      const lock = community.lockFor(item.id);
      if (lock) {
        const hint = document.createElement('span');
        hint.className = 'aircraft-unlock';
        hint.textContent = lock;
        button.append(hint);
      }
      return button;
    }));
    $('catalog-summary').textContent = options.length + ' 架 · ' + categories.find(item => item.id === state.category).label;
  }

  function selectAircraft(id, syncCategory = false) {
    const item = catalog.get(id);
    if (!item || active()) return;
    const wasChanged = state.selected.id !== item.id;
    state.selected = item;
    if (wasChanged) {
      state.previewSurfaces = false;
      scene.previewControls?.(false);
    }
    if (syncCategory && !item.groups.includes(state.category)) {
      state.category = item.groups[0];
      $('category').value = state.category;
      renderCards();
    }
    if (wasChanged || state.phase === 'finished') {
      if (state.phase === 'finished') {
        state.phase = 'idle';
        state.flight = null;
        scene.end();
      }
      if (wasChanged) statusMessage();
    }
    scene.select(item.id);
    scene.setInspectionGear?.(state.exhibitGear);
    scene.setRoute(state.inspecting ? null : state.route, state.inspecting ? [] : state.points, state.drawing);
    profile(item);
    if (usesExternalViews() && state.view === 'cockpit') setView('follow');
    else if (wasChanged) syncViewHUD();
    sync();
    if (!state.flight) renderHUD(null);
  }

  function profile(item) {
    $('view-code').textContent = item.code;
    $('view-type').textContent = item.type;
    $('mission-aircraft').textContent = item.name;
    $('featured-name').textContent = item.name;
    showLiveries($('hangar-livery'), item);
    $('featured-affiliation').textContent = item.country + ' · ' + item.affiliation;
    $('featured-status').textContent = item.status;
    $('featured-status').classList.toggle('is-static', item.status === '静态展示');
    $('profile-text').textContent = item.detail;
    $('profile-moves').textContent = item.moves.length ? '推荐动作 · ' + item.moves.join(' / ') : '展厅收藏 · 可旋转查看';
    $('pilot-label').textContent = item.role === 'drone' ? '飞控系统' : '飞行员';
    const physical = item.physical;
    const physicalPanel = $('aircraft-physical');
    physicalPanel.replaceChildren();
    if (physical?.sourceLabel) {
      const measures = [['机长', physical.length], [physical.spanBasis === 'rotor' ? '旋翼直径' : '翼展', physical.span], ['机高', physical.height]];
      const dimensions = measures.filter(([, value]) => value > 0).map(([label, value]) => label + ' ' + value + ' m');
      const speed = physical.cruise || physical.lowAltitudeMaxSpeed || physical.maxSpeed;
      const speedLabel = physical.cruise ? '公开巡航 ' : physical.lowAltitudeMaxSpeed ? '近地最高 ' : '公开最高 ';
      if (speed) dimensions.push(speedLabel + speed + ' km/h');
      const caption = document.createElement('span');
      caption.className = 'source-note';
      caption.textContent = dimensions.join(' · ') || (physical.note || '公开性能资料');
      const source = document.createElement('span');
      source.className = 'source-reference';
      source.textContent = physical.sourceLabel;
      if (physical.note) source.title = physical.note;
      physicalPanel.append(caption, source);
    } else {
      physicalPanel.textContent = '该版本的精确尺寸或性能资料待核实。';
    }
    renderAircraftStats($('aircraft-bars'), item);
    const references = item.sources.map(({ label }) => {
      const citation = document.createElement('span');
      citation.className = 'source-reference';
      citation.textContent = label;
      return citation;
    });
    if (item.statusNote) {
      const note = document.createElement('span');
      note.className = 'source-note';
      note.textContent = item.statusNote;
      references.unshift(note);
    }
    $('aircraft-source').replaceChildren(...references);
  }

  function renderAircraftStats(container, item, labels) {
    const readings = [
      ['速度', item.stats.speed, 1700, ' km/h'], ['加速', item.stats.acceleration, 100, ''],
      ['转向', item.stats.agility, 100, ''], ['过载限制', item.stats.g, 10, ' G'],
      ['稳定性', item.stats.stability, 100, ''], ['结构', item.stats.structure, 100, ''],
      ['高度', item.stats.altitude, 100, ''], ['特技', item.stats.aerobatics, 100, '']
    ];
    const visibleReadings = labels ? readings.filter(([label]) => labels.includes(label)) : readings;
    container.replaceChildren(...visibleReadings.map(([label, data, limit, unit]) => {
      const spec = document.createElement('div');
      spec.className = 'spec';
      const name = document.createElement('span');
      name.textContent = label;
      const bar = document.createElement('i');
      bar.style.setProperty('--level', clamp(data / limit, 0, 1));
      const value = document.createElement('b');
      value.textContent = data + unit;
      spec.append(name, bar, value);
      return spec;
    }));
  }

  let encyclopediaPreviewRequest = 0;

  function renderEncyclopedia(item) {
    const index = $('encyclopedia-index');
    for (const button of index.children) button.setAttribute('aria-pressed', String(button.dataset.aircraft === item.id));
    $('encyclopedia-code').textContent = item.code;
    $('encyclopedia-code').hidden = item.code === item.name;
    $('encyclopedia-name').textContent = item.name;
    $('encyclopedia-type').textContent = item.type;
    $('encyclopedia-intro').textContent = item.detail;
    $('encyclopedia-affiliation').textContent = item.country + ' · ' + item.affiliation;
    $('encyclopedia-status').textContent = item.status;
    $('encyclopedia-status-note').textContent = item.statusNote || '';
    $('encyclopedia-status-note').hidden = !item.statusNote;
    $('encyclopedia-playable').textContent = community.lockFor(item.id) || (item.playable ? '可参加飞行演习' : '可在机库查看');
    $('encyclopedia-handling').textContent = item.handling.feel;
    $('encyclopedia-moves').textContent = item.moves.join(' / ');
    $('encyclopedia-moves-row').hidden = !item.moves.length;
    renderAircraftStats($('encyclopedia-specs'), item);

    const physical = item.physical;
    const parameters = [
      ['机长', physical.length, 'm'], [physical.spanBasis === 'rotor' ? '旋翼直径' : '翼展', physical.span, 'm'], ['机高', physical.height, 'm'],
      ['巡航速度', physical.cruise, 'km/h'], ['最高速度', physical.maxSpeed, 'km/h'],
      ['近地最高速度', physical.lowAltitudeMaxSpeed, 'km/h']
    ].filter(([, value]) => Number.isFinite(value) && value > 0);
    const facts = $('encyclopedia-physical');
    facts.hidden = !parameters.length;
    facts.replaceChildren(...parameters.map(([label, value, unit]) => {
      const row = document.createElement('div');
      const name = document.createElement('dt');
      const reading = document.createElement('dd');
      name.textContent = label;
      reading.textContent = value + ' ' + unit;
      row.append(name, reading);
      return row;
    }));
    const note = $('encyclopedia-physical-note');
    note.textContent = physical.note || '';
    note.hidden = !physical.note;
    const sources = [...new Set([physical.sourceLabel, ...item.sources.map(source => source.label)].filter(Boolean))];
    $('encyclopedia-sources').replaceChildren(...sources.map(source => {
      const entry = document.createElement('li');
      entry.textContent = source;
      return entry;
    }));

    const request = ++encyclopediaPreviewRequest;
    const previewPanel = $('encyclopedia-preview');
    const loading = $('encyclopedia-loading');
    const image = $('encyclopedia-image');
    image.hidden = true;
    image.removeAttribute('src');
    previewPanel.hidden = loading.hidden = false;
    afterPaint(() => {
      // 弹窗关闭或改选其他机型时，跳过已过期的预览渲染。
      if (request !== encyclopediaPreviewRequest || !$('encyclopedia-dialog').open) return;
      try {
        const preview = scene.thumbnail(item.id, { large: true });
        if (preview) {
          image.alt = item.name + ' 的机体模型';
          image.src = preview;
          image.hidden = false;
        }
      } catch { /* 容器不支持机体预览时仍显示文字资料。 */ }
      loading.hidden = true;
      previewPanel.hidden = image.hidden;
    });
    $('encyclopedia-details').scrollTop = 0;
  }

  function openEncyclopedia(event) {
    const index = $('encyclopedia-index');
    if (!index.childElementCount) {
      index.replaceChildren(...aircraft.map(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'preferences-action';
        button.dataset.aircraft = item.id;
        const name = document.createElement('span');
        name.textContent = item.name;
        button.append(name);
        return button;
      }));
    }
    const dialog = $('encyclopedia-dialog');
    const trigger = event.currentTarget;
    renderEncyclopedia(state.selected);
    dialog.showModal();
    dialog.addEventListener('close', () => {
      // 等主界面从弹窗的隐藏样式恢复后再交还键盘焦点。
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!dialog.open && document.activeElement === document.body) trigger.focus({ preventScroll: true });
      }));
    }, { once: true });
    index.querySelector('[aria-pressed="true"]')?.focus();
  }

  function routeForFlight(speedMode, calibrated, training = false) {
    return prepareRoute(state.route, state.selected, speedMode, {
      calibrated, takeoff: state.selected.role !== 'heli', targetDuration: training ? 14 : undefined
    });
  }

  // 规划预计时长和实飞共用同一巡航设定，低速挑战仍沿用原任务预设。
  function cruiseMode() {
    return state.mode === 'challenge' ? state.objective?.throttle ?? 1 : 1;
  }

  function routeMetrics() {
    const speedMode = cruiseMode();
    const calibrated = $('physical-enabled').checked;
    const session = (active() || state.phase === 'finished') && state.session;
    const route = session ? session.route : routeForFlight(speedMode, calibrated);
    if (state.phase === 'idle' && state.view === 'overview' && !state.drawing) scene.setOverviewRoute(route, true);
    const meters = route?.metersPerUnit || worldMeters;
    const duration = !route ? '—' : route.quick ? '≤ 30 秒' : '约 ' + fmt(route.plannedTotalSeconds) + ' 秒';
    $('route-length').textContent = route ? fmt(route.length * meters / 1000, 2) + ' km' : '—';
    $('route-time').textContent = duration;
    $('route-alt').textContent = route ? fmt(route.maxY * meters) + ' m' : '—';
    $('route-curve').textContent = route ? fmt(route.maxCurvature / meters, 3) + ' m⁻¹' : '—';
    $('route-risk').textContent = route ? route.risks.length + ' 处' : '—';
  }

  function syncDrawingUI() {
    const touchDrawing = state.drawing && usesTouchDrawing();
    stage.classList.toggle('mobile-drawing', touchDrawing);
    $('mobile-draw-controls').hidden = !touchDrawing || routeEditor.isDragging();
  }

  function sync() {
    const isActive = active();
    const routeReady = canStartPlannedFlight();
    const flightUI = state.phase !== 'idle' || !state.inspecting;
    document.querySelectorAll('button[data-aircraft]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.aircraft === state.selected.id));
      button.disabled = isActive;
    });
    document.querySelectorAll('[data-mode]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
      button.disabled = isActive;
    });
    const manual = isManual();
    const flyingStatus = state.session?.freeFlight ? '自由飞行' : manual ? '手动跟飞' : state.session?.pilotChanged ? '自动跟飞' : '自动预演';
    const status = { flying: flyingStatus, paused: state.session?.freeFlight ? '自由飞行已暂停' : '演习已暂停',
      ending: '演习结算', finished: '演习完成', replay: '演习回放' };
    $('stage-state').textContent = status[state.phase] || (state.drawing ? '绘制模式' : flightUI ? '航线规划' : '展机巡览');
    $('deck-brief-text').textContent = state.drawing ? '沿画面拖动绘制航线。'
      : routeReady ? state.name + '已就绪，可在右下角开始演习。'
      : state.mode === 'challenge' ? '选择表演科目，完成规定的动作和航线。'
      : state.mode === 'graffiti' ? '选择涂鸦图案，沿空域中的示意路线绘制。'
      : state.inspecting ? '选择展机并进入航线规划。' : '点「绘制航线」，在画面上拖出飞行路线。';
    $('live-label').textContent = ({ idle: '待机', flying: '实时', paused: '暂停', ending: '结算', finished: '完成', replay: '回放' })[state.phase];
    $('exhibit-foot').hidden = flightUI;
    $('route-foot').hidden = !flightUI || isActive;
    document.querySelector('.view-brand').hidden = flightUI;
    syncViewHUD();
    $('flight-deck').dataset.phase = replay ? 'paused' : state.phase;
    $('flight-deck').dataset.manual = String(manual);
    $('flight-deck').dataset.prep = isActive ? 'active' : state.inspecting ? 'hangar' : 'route';
    const aircraftLock = community.lockFor(state.selected.id);
    $('pick').disabled = !state.selected.playable || isActive;
    $('pick').textContent = aircraftLock || (flyable() ? '选择飞机 ↗' : '仅展厅收藏');
    $('draw').setAttribute('aria-pressed', String(state.drawing));
    $('draw').disabled = isActive || !flyable();
    $('draw').innerHTML = state.drawing ? '<span aria-hidden="true">✓</span> 完成绘制' : '<span aria-hidden="true">✎</span> 绘制航线';
    $('world').classList.toggle('is-drawing', state.drawing);
    syncDrawingUI();
    $('category').disabled = isActive;
    categoryPicker?.sync();
    $('hangar-toggle').disabled = isActive;
    $('menu-return').disabled = isActive;
    const presetsUnlocked = community.follows();
    $('preset-selection').hidden = !presetsUnlocked;
    $('preset-unlock').hidden = presetsUnlocked;
    $('preset-unlock').disabled = isActive;
    $('preset').disabled = !presetsUnlocked || isActive || !flyable();
    routePicker?.sync();
    $('undo').disabled = isActive || !state.history.length;
    $('clear').disabled = isActive || (!state.points.length && !state.drawing);
    $('undo').hidden = isActive || !state.history.length || !state.drawing && Boolean(state.preset);
    $('clear').hidden = isActive || !state.points.length || !state.drawing && Boolean(state.preset);
    $('route-files').disabled = isActive;
    $('objective').disabled = isActive;
    $('formation').disabled = isActive;
    $('smoke').disabled = isActive;
    $('pilot-mode').disabled = isActive;
    $('pilot-toggle').hidden = !canSwitchPilot();
    $('pilot-toggle').setAttribute('aria-pressed', String(canSwitchPilot() && !manual));
    $('quick-view').hidden = !isActive;
    const gearAvailable = gearSupported();
    const movableControls = Boolean(scene.hasFlightControls?.(state.selected.id));
    $('airframe-demo').hidden = !gearAvailable && !movableControls;
    $('gear-preview').hidden = !gearAvailable;
    $('gear-preview').setAttribute('aria-pressed', String(state.exhibitGear));
    $('gear-preview').textContent = state.exhibitGear ? '收起落架' : '放下起落架';
    $('surface-preview').hidden = !movableControls;
    $('surface-preview').setAttribute('aria-pressed', String(state.previewSurfaces));
    $('surface-preview').textContent = state.previewSurfaces ? '舵面归中' : '舵面检查';
    $('gear-toggle').hidden = !isActive || !gearAvailable || Boolean(replay);
    $('gear-toggle').disabled = state.phase === 'ending' || Boolean(state.flight?.telemetry.groundRoll)
      || Boolean(state.session?.route.takeoff && !state.session.gearReleased);
    $('gear-toggle').setAttribute('aria-pressed', String(Boolean(state.gear)));
    $('gear-toggle-label').textContent = state.gear ? '收起落架' : '放下起落架';
    $('touch-gear').hidden = !device.isMobile() || !manual || $('gear-toggle').hidden || $('gear-toggle').disabled;
    $('touch-gear').setAttribute('aria-pressed', String(Boolean(state.gear)));
    $('touch-gear').setAttribute('aria-label', $('gear-toggle').textContent);
    syncFlightPads();
    const showTouchPause = device.isMobile() && state.phase === 'flying';
    $('touch-pause').hidden = !showTouchPause;
    if (!canReturn(state.flight?.telemetry)) returnButton.hidden = true;
    stage.dataset.routeReady = String(routeReady);
    $('start').hidden = showTouchPause || (!isActive && !routeReady);
    $('start').disabled = state.phase === 'ending' || (!isActive && !routeReady);
    const compactFlightAction = device.isMobile() && manual;
    if (replay || state.phase === 'flying' || state.phase === 'paused') {
      const resume = replay ? replay.paused : state.phase === 'paused';
      const subject = replay ? '回放' : compactFlightAction ? '' : state.session.freeFlight ? '飞行' : '演习';
      const key = resume ? 'play' : 'pause';
      $('start').innerHTML = '<span data-icon="' + key + '">' + iconGraphic(key) + '</span>' + (resume ? '继续' : '暂停') + subject;
    } else $('start').textContent = aircraftLock || '开始演习';
    $('stop').hidden = !isActive || state.phase === 'ending';
    $('stop').title = replay ? '退出回放' : state.session?.freeFlight ? '结束自由飞行' : '紧急结束演习';
    $('stop').textContent = replay || state.session?.freeFlight ? $('stop').title : '结束演习';
    $('stop').setAttribute('aria-label', $('stop').title);
    $('touch-training').disabled = isActive;
    $('mobile-training').hidden = !device.isMobile() || state.phase !== 'idle' || state.drawing;
    $('flight-replay').hidden = !replay;
    $('mode-row').hidden = state.mode === 'sandbox' || isActive;
    syncFlightToolbar();
    routeMetrics();
    routeEditor.sync();
  }

  function setView(view) {
    // 无人机各入口共用第三人称限制，旧视角选项也会回到追尾。
    if (view === 'cockpit' && usesExternalViews()) view = 'follow';
    if (state.view !== view && (state.view === 'cockpit' || view === 'cockpit')) {
      lockedLook = false;
      resetCockpitLook(true);
    } else if (state.view !== view && view === 'free') {
      clearMouseSteering();
    }
    state.view = view;
    $('camera').value = view;
    scene.setView(view);
    syncViewHUD();
    if (view === 'overview' && state.phase === 'idle') routeMetrics();
  }

  function syncViewPresentation() {
    const seat = scene.viewTransitionSeat;
    const view = seat === null ? state.view : seat < .82 ? 'follow' : 'cockpit';
    const changed = stage.dataset.view !== view;
    if (changed) stage.dataset.view = view;
    // 推拉接近座舱时再切换 HUD 排版，同步淡化移动中的刻度。
    const hud = $('pilot-hud');
    if (seat !== null) {
      const opacity = .28 + .72 * THREE.MathUtils.smoothstep(Math.abs(seat - .82), 0, .12);
      hud.style.opacity = opacity < 1 ? opacity.toFixed(3) : '';
    } else if (hud.style.opacity) hud.style.opacity = '';
    return changed;
  }

  function syncViewHUD() {
    const showingFlight = active() && state.phase !== 'ending';
    const inCockpit = showingFlight && state.view === 'cockpit';
    const cockpit3D = inCockpit && scene.hasPilotCockpit();
    const externalOnly = usesExternalViews();
    const deck = $('flight-deck');
    deck.dataset.airframeRole = state.selected.role;
    if (!inCockpit) deck.dataset.bore = 'visible';
    $('cockpit-interior').hidden = !inCockpit || cockpit3D;
    $('pilot-hud').hidden = !showingFlight || !['cockpit', 'follow'].includes(state.view) || !$('flight-hud-toggle').checked;
    syncViewPresentation();
    syncControlGuide();
    syncNavigationClearance();
    const freeFlight = Boolean(state.session?.freeFlight);
    $('manual-readout').hidden = freeFlight || !isManual() || !$('flight-hud-toggle').checked;
    $('flight-deck').classList.toggle('free-flight-active', freeFlight);
    $('look-controls').hidden = externalOnly || (device.isMobile() ? !inCockpit : !isManual());
    $('look-center').disabled = $('look-controls').hidden;
    syncMouseLock();
    if (!canMouseSteer() && !canLook()) releaseCockpitPointer();
    for (const id of ['camera', 'replay-camera']) {
      const cockpitOption = $(id).querySelector('option[value="cockpit"]');
      cockpitOption.hidden = cockpitOption.disabled = externalOnly;
    }
    const nextViewLabel = externalOnly ? (state.view === 'follow' ? '全景' : '追尾') : inCockpit ? '追尾' : '座舱';
    $('touch-camera').setAttribute('aria-label', '切换' + nextViewLabel + '视角');
    $('touch-camera').setAttribute('aria-pressed', String(externalOnly ? state.view === 'overview' : inCockpit));
    $('quick-view').setAttribute('aria-label', '切换' + nextViewLabel + '视角');
    $('side-title').textContent = state.inspecting ? '机型资料' : inCockpit ? '飞行资料' : '主飞行显示';
    $('pfd-toggle').title = inCockpit ? '飞行资料 [T]' : '仪表 [T]';
    $('reticle').hidden = true;
    $('quick-view-label').textContent = nextViewLabel;
    const viewName = {
      cockpit: '第一人称 · 座舱', follow: '第三人称 · 追尾',
      overview: replay ? '全景回放' : '全场视角', free: '自由视角', plan: '航线视角', cinematic: '电影回放'
    };
    $('view-indicator').textContent = showingFlight ? viewName[state.view] : '珠海 · 数字表演空域';
    if (replay) {
      $('replay-camera').value = state.view;
      showReplayStatus();
    }
    instruments.mount(inCockpit && !cockpit3D);
    syncFlightPads();
  }

  function canLook() {
    return state.phase === 'flying' && state.view === 'cockpit' && !document.querySelector('dialog[open]');
  }

  function canMouseSteer() {
    return isMouseFlight() && state.flight && ['flying', 'paused'].includes(state.phase)
      && (flightOptions.hidden || !flightToolbar.hidden) && !document.querySelector('dialog[open]');
  }

  function setMouseSteering(x, y) {
    mouseSteering.x = clamp(x, -1, 1);
    mouseSteering.y = clamp(y, -1, 1);
  }

  function clearMouseSteering() {
    setMouseSteering(0, 0);
    scene.setCockpitLook?.(0, 0);
    scene.setFlightMouseLook?.(0, 0);
  }

  function moveMouseSteering(x, y) {
    const sensitivity = Number($('mouse-sensitivity').value) / 100;
    const dx = x / Math.max(1, canvas.clientWidth * .33) * sensitivity;
    const dy = y / Math.max(1, canvas.clientHeight * .33) * sensitivity;
    setMouseSteering(mouseSteering.x + dx, mouseSteering.y + dy);
  }

  function releaseCockpitPointer() {
    const pointer = cockpitAim.pointer;
    cockpitAim.pointer = null;
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    if (lockedLook) {
      lockedLook = false;
      resetCockpitLook();
    }
    if (pointerLockRequest) clearTimeout(pointerLockRequest.timer);
    pointerLockRequest = null;
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }

  function resetCockpitLook(instant = false) {
    cockpitAim.yaw = cockpitAim.pitch = 0;
    clearMouseSteering();
    scene.setCockpitLook?.(0, 0, instant);
  }

  function moveCockpitLook(x, y) {
    const sensitivity = Number($('view-sensitivity').value) * .000028;
    cockpitAim.yaw = clamp(cockpitAim.yaw + x * sensitivity, -1.2, 1.2);
    cockpitAim.pitch = clamp(cockpitAim.pitch - y * sensitivity, -.7, .7);
    scene.setCockpitLook?.(cockpitAim.yaw, cockpitAim.pitch);
  }

  function updateCockpitBoresight() {
    if (state.view !== 'cockpit' || $('pilot-hud').hidden) return;
    const bore = scene.cockpitBoresight?.();
    if (!bore) return;
    const deck = $('flight-deck');
    deck.dataset.bore = bore.visible ? 'visible' : 'away';
    deck.style.setProperty('--boresight-x', (bore.x * 100).toFixed(2) + '%');
    deck.style.setProperty('--boresight-y', (bore.y * 100).toFixed(2) + '%');
  }

  const returnButton = $('space-return');
  function canReturn(t) {
    return state.phase === 'flying' && state.session?.freeFlight && t?.state === 'flying' && (t.returning || t.altitude >= 10000);
  }

  function toggleReturn() {
    if (!canReturn(state.flight?.telemetry)) return;
    clearSteering();
    state.flight.toggleReturn();
  }

  function updateFlightPath(t) {
    const show = Boolean(canReturn(t));
    if (returnButton.hidden === show) returnButton.hidden = !show;
    if (!show && $('pilot-hud').hidden) return;
    const deck = $('flight-deck');
    const point = scene.flightPathHUD();
    if (show) {
      const pointer = $('earth-pointer');
      const angle = point?.earthAngle;
      const trend = t.verticalSpeed > 5 ? '爬升' : t.verticalSpeed < -5 ? '下降' : '平飞';
      const action = t.returning ? '手动接管' : '自动返航';
      const label = t.returning ? '返航 · ' + (t.altitude < 10000 ? '改平' : t.verticalSpeed < -5 ? '下降' : '转向')
        : '地球 · ' + trend;
      if ($('earth-trend').textContent !== label) $('earth-trend').textContent = label;
      if ($('return-action').textContent !== action) $('return-action').textContent = action;
      if (returnButton.getAttribute('aria-pressed') !== String(t.returning)) returnButton.setAttribute('aria-pressed', String(t.returning));
      pointer.style.display = angle == null ? 'none' : '';
      if (angle != null) pointer.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ')');
    }
    if ($('pilot-hud').hidden) return;
    const visible = point?.visible && Number.isFinite(point.x) && Number.isFinite(point.y);
    deck.dataset.flightPath = visible ? 'visible' : 'away';
    if (!visible) return;
    deck.style.setProperty('--flight-path-x', (point.x * 100).toFixed(2) + '%');
    deck.style.setProperty('--flight-path-y', (point.y * 100).toFixed(2) + '%');
  }

  function setWeather(mode) {
    const settings = $('settings-weather');
    const choice = Array.from(settings.options).find(option => option.value === mode) || settings.options[0];
    state.weather = choice.value;
    settings.value = choice.value;
    $('flight-weather').value = choice.value;
    $('deck-weather-caption').textContent = '天气 · ' + choice.textContent;
    if (!replay) scene.setWeather(choice.value);
    try { localStorage.setItem('airshow-weather', choice.value); } catch { /* 离线环境可能禁用本地存储。 */ }
  }

  function syncFlightPads() {
    const show = device.isMobile() && isManual() && state.phase === 'flying' && $('touch-enabled').checked;
    if (!show && !$('touch-flight').hidden) clearSteering();
    $('touch-flight').hidden = !show;
  }

  const guide = $('gate-guide');
  const guideLabel = $('gate-guide-label');
  const guideDistance = $('gate-guide-distance');
  const gateFeedback = $('gate-feedback');
  const gatePassSweep = $('gate-pass-sweep');
  let gatePassAnimation;
  const compass = $('osd-heading-band').parentElement;
  const gateViewport = new THREE.Vector2();
  let compassBottom = 0;
  function syncNavigationClearance() {
    const visible = !$('pilot-hud').hidden;
    compassBottom = visible ? compass.offsetTop + compass.offsetHeight : 0;
    scene.setNavigationClearance(visible ? compassBottom + 6 : 0);
  }

  function gateSequence(index, total) {
    return String(index).padStart(2, '0') + '/' + String(total).padStart(2, '0');
  }

  function noteGateCrossing(t, previousIndex, previousVisits, wasRolling, now) {
    const crossed = (t.nextGateIndex ?? 0) - previousIndex;
    const passed = (t.gatesVisited ?? 0) - previousVisits;
    if (crossed <= 0 || t.groundRoll || (wasRolling && !passed)) return false;
    // 推进导航序号也可能是漏门，仅实际通过时播放确认音。
    const missed = crossed - passed;
    gateFeedback.dataset.result = passed ? 'pass' : 'miss';
    if (crossed === 1) {
      gateFeedback.textContent = `${passed ? '通过航门' : '错过航门'} ${gateSequence(t.nextGateIndex, t.gatesTotal)}`;
    } else {
      const results = [];
      if (passed) results.push(`通过 ${passed} 道航门`);
      if (missed) results.push(`错过 ${missed} 道航门`);
      gateFeedback.textContent = results.join(' · ');
    }
    state.session.gateFeedbackUntil = now + (missed ? 1500 : 1200);
    if (passed && !reducedMotion.matches) {
      scene.playGatePass(t.lastPassedGate, t.gateRadius, now);
      // 高速越过航门后，沿着座舱或跟随镜头的两侧继续扫出视野。
      if (state.view === 'cockpit' || state.view === 'follow') {
        gatePassAnimation?.cancel();
        gatePassAnimation = gatePassSweep.animate([
          { opacity: .15, transform: 'scale(.76)' },
          { opacity: state.view === 'cockpit' ? .92 : .58, transform: 'scale(.91)', offset: .19 },
          { opacity: 0, transform: 'scale(1.19)' }
        ], { duration: 460, easing: 'ease-out' });
      }
    }
    if (passed && t.state === 'flying') beep([880, 1320]);
    return passed > 0;
  }

  function updateGateGuide(now) {
    const showFeedback = $('flight-hud-toggle').checked && state.phase === 'flying' && now < (state.session?.gateFeedbackUntil ?? 0);
    if (gateFeedback.hidden === showFeedback) gateFeedback.hidden = !showFeedback;
    const projection = $('flight-hud-toggle').checked && active() && !replay && state.phase !== 'ending' && scene.navigationHUD?.();
    const show = Boolean(projection && Number.isFinite(projection.x) && Number.isFinite(projection.y));
    if (guide.hidden === show) guide.hidden = !show;
    // 顶部持续显示真实航门序号与米制距离，目标移出视野时仍能读到导航状态。
    const navigation = $('osd-nav-gate').parentElement;
    navigation.dataset.outside = String(Boolean(projection?.outside));
    const t = replay?.telemetry || state.flight?.telemetry;
    const navigationReadings = {
      'osd-nav-label': show ? projection.behind ? '转向' : 'NEXT' : replay ? 'REPLAY' : 'NAV',
      'osd-nav-gate': show ? gateSequence(projection.index, projection.total)
        : t?.flightStage === 'landing' ? '着陆滑行' : t?.groundRoll ? '等待起飞' : isManual() ? '建立航线' : '航线跟飞',
      'osd-nav-distance': show ? fmt(projection.distance) + ' m' : t?.groundRoll || isManual() ? '—' : fmt((t?.progress || 0) * 100) + '%'
    };
    for (const [id, text] of Object.entries(navigationReadings)) if ($(id).textContent !== text) $(id).textContent = text;
    if (!show) return;
    const near = projection.distance < 165;
    const size = clamp((projection.radius || 34) * 2 + 18, 60, 204);
    // 靠近顶部的航门仍留在真实投影位置，只有标签移到圆环下方。
    // 读取渲染器保存的逻辑高度，避免更新 HUD 后再要求浏览器同步计算布局。
    const aboveCompass = Math.abs(projection.x - .5) < .25 &&
      projection.y * scene.renderer.getSize(gateViewport).y - size * .5 - 28 < compassBottom;
    guide.dataset.outside = String(projection.outside);
    guide.dataset.near = String(near);
    guide.dataset.left = String(projection.x < .24);
    guide.dataset.top = String(projection.y < .2 || aboveCompass);
    guide.style.setProperty('--gate-x', (projection.x * 100).toFixed(2) + '%');
    guide.style.setProperty('--gate-y', (projection.y * 100).toFixed(2) + '%');
    guide.style.setProperty('--gate-size', size + 'px');
    const gateName = projection.startGate ? '起点' : projection.index === projection.total ? '终点' : '航门';
    const label = projection.outside ? (projection.behind ? '航门在后方' : '转向航门') : gateName;
    guide.classList.toggle('tracking-aircraft', Boolean(t?.drill && t.drill.mode !== 'race'));
    const labelText = label + ' ' + gateSequence(projection.index, projection.total);
    const distanceText = fmt(projection.distance) + ' m';
    if (guideLabel.textContent !== labelText) guideLabel.textContent = labelText;
    if (guideDistance.textContent !== distanceText) guideDistance.textContent = distanceText;
  }

  function setDrawing(enabled, fromTouch = false) {
    const wasDrawing = state.drawing;
    state.drawing = enabled;
    state.touchDrawing = enabled && fromTouch;
    if (enabled) {
      state.inspecting = false;
      setView('plan');
      scene.setRoute(state.route, state.points, enabled);
    } else if (wasDrawing) {
      routeEditor.cancel();
      scene.setRoute(state.route, state.points, false);
    }
    scene.setDrawing(enabled);
    sync();
  }

  function remember() {
    state.history.push({ points: state.points, name: state.name, preset: state.preset });
    if (state.history.length > 24) state.history.shift();
  }

  function resetFinished() {
    if (state.phase !== 'finished') return;
    scene.end();
    state.phase = 'idle';
    state.flight = null;
    scene.setRoute(state.route, state.points, state.drawing);
    scene.setTarget(state.target);
    openHUD('options', false);
    renderHUD(null);
  }

  function usePoints(points, { name = '自绘航线', preset = '', undo = true, plan = true } = {}) {
    if (undo) remember();
    resetFinished();
    state.inspecting = false;
    state.points = points.map(point => point.clone());
    state.name = name;
    state.preset = preset;
    state.route = buildRoute(state.points, preset);
    $('preset').value = preset;
    if (plan) setView('plan');
    scene.setRoute(state.route, state.points, state.drawing);
    sync();
  }

  function usePreset(id, undo = true) {
    const preset = presets[id];
    if (!preset || active() || !checkFollowAccess('预设航线')) return;
    setDrawing(false);
    usePoints(preset.points, { name: preset.label, preset: id, undo });
    statusMessage('');
  }

  function openRoutePlanning() {
    usePoints(state.points, { name: state.name, preset: state.preset, undo: false });
    statusMessage();
    $(canStartPlannedFlight() ? 'start' : 'draw').focus({ preventScroll: true });
  }

  function applyObjective() {
    const options = state.mode === 'graffiti' ? graffiti : challenges;
    state.objective = options.find(item => item.key === $('objective').value) || null;
    const goal = state.objective;
    state.target = goal?.route ? buildRoute(presets[goal.route].points, goal.route) : null;
    scene.setTarget(state.target);
    if (state.mode === 'challenge' && goal) {
      selectAircraft(goal.aircraft, true);
      $('formation').value = String(goal.formation || 1);
      if (goal.requiresSmoke && $('smoke').value === 'off') $('smoke').value = 'team';
      usePreset(goal.route);
      $('objective-description').textContent = goal.description + ' 游戏虚构任务。';
    } else {
      $('objective-description').textContent = goal?.route ? '沿参考图案绘制，关注作者后也可载入预设。' : '自由设计图案，评分基于观赏性及飞行表现。';
      if (state.target && !state.route) setDrawing(true);
      else if (state.target && state.inspecting) {
        state.inspecting = false;
        setView('plan');
        scene.setRoute(state.route, state.points, state.drawing);
      }
    }
    sync();
  }

  function setMode(mode) {
    if (active() || (mode === 'challenge' && !checkFollowAccess('航展挑战'))) return false;
    resetFinished();
    state.mode = mode;
    $('mode-row').hidden = mode === 'sandbox';
    if (mode === 'sandbox') {
      state.target = null;
      state.objective = null;
      scene.setTarget(null);
      if (state.selected.id === 'l15e') $('formation').value = '1';
      statusMessage();
    } else {
      const options = mode === 'graffiti' ? graffiti : challenges;
      $('mode-label').textContent = mode === 'graffiti' ? '涂鸦目标' : '导演挑战';
      $('objective').replaceChildren(...options.map(item => option(item.key, item.name)));
      if (mode === 'graffiti' && !flyable()) selectAircraft('j10c', true);
      applyObjective();
    }
    sync();
    return true;
  }

  const routeEditor = window.createAirshowRouteEditor({ canvas, scene, device, state, buildRoute, usePoints, statusMessage });

  canvas.addEventListener('pointerdown', event => {
    if (event.button === 0 && event.pointerType === 'mouse' && state.view !== 'free' &&
        state.phase === 'paused' && canMouseSteer()) {
      requestMouseLock();
      event.preventDefault();
      return;
    }
    const freeLook = device.isMobile()
      ? event.button === 0 || event.button === 2
      : mouseView.checked && event.pointerType === 'mouse' && event.button === 2;
    if (freeLook && canLook() && document.pointerLockElement === canvas) {
      lockedLook = true;
      resetCockpitLook();
      event.preventDefault();
      return;
    }
    if (freeLook && canLook() && !cockpitAim.pointer) {
      cockpitAim.pointer = { id: event.pointerId, ...canvasPoint(event) };
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }
    if (state.drawing && !active() && routeEditor.pointerDown(event, usesTouchDrawing())) syncDrawingUI();
  });

  canvas.addEventListener('pointermove', event => {
    const pointer = cockpitAim.pointer;
    if (pointer?.id === event.pointerId && canLook()) {
      const { x, y } = canvasPoint(event);
      moveCockpitLook(x - pointer.x, y - pointer.y);
      Object.assign(pointer, { x, y });
    } else if (state.drawing && !active()) routeEditor.pointerMove(event);
  });

  function finishPointer(event, canceled = false) {
    if (lockedLook && (event.button === 2 || canceled && event.pointerType === 'mouse')) {
      lockedLook = false;
      resetCockpitLook();
      return;
    }
    if (cockpitAim.pointer?.id === event.pointerId) {
      cockpitAim.pointer = null;
      if (!device.isMobile()) resetCockpitLook();
    } else {
      const result = routeEditor.finish(event, canceled);
      // 有效手绘松手就完成，逐个编辑航点时继续留在编辑模式。
      if (result && (result.completedSketch || usesTouchDrawing())) setDrawing(false);
    }
  }

  canvas.addEventListener('pointerup', event => finishPointer(event));
  canvas.addEventListener('pointercancel', event => finishPointer(event, true));
  canvas.addEventListener('lostpointercapture', event => finishPointer(event, true));

  let audioContext;
  let engineGain;
  let engine;
  let engineFilter;
  let fanFilter;
  let fanGain;
  let jetFilter;
  let jetGain;
  let bladeDepth;
  let wind;
  let windGain;
  let windFilter;
  let wheelGain;
  let wheelOscillator;
  let breathGain;
  let breathSource;
  let lastWarn = -5;
  function enableAudio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    if (!audioContext) {
      try { audioContext = new Context(); } catch { return false; }
      engine = audioContext.createOscillator();
      engine.type = 'sawtooth';
      engineFilter = audioContext.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 160;
      engineGain = audioContext.createGain();
      engineGain.gain.value = 0;
      engine.connect(engineFilter).connect(engineGain).connect(audioContext.destination);
      engine.start();

      // 本地生成循环风声，移动端无需额外下载音频。
      const loop = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
      const samples = loop.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      wind = audioContext.createBufferSource();
      wind.buffer = loop;
      wind.loop = true;
      windFilter = audioContext.createBiquadFilter();
      windFilter.type = 'lowpass';
      windGain = audioContext.createGain();
      windGain.gain.value = 0;
      wind.connect(windFilter).connect(windGain).connect(audioContext.destination);

      // 同一股噪声分出涡轮啸声或桨叶切风。复用发动机的周期调制气流，不为每片桨叶增加声源。
      fanFilter = audioContext.createBiquadFilter();
      fanFilter.type = 'bandpass';
      fanGain = audioContext.createGain();
      fanGain.gain.value = 0;
      const blades = audioContext.createGain();
      bladeDepth = audioContext.createGain();
      bladeDepth.gain.value = 0;
      engine.connect(bladeDepth).connect(blades.gain);
      wind.connect(fanFilter).connect(blades).connect(fanGain).connect(audioContext.destination);

      // 喷流底声取自同一股宽带气流，避免持续加力时锯齿波盖过风压和爆音。
      jetFilter = audioContext.createBiquadFilter();
      jetFilter.type = 'bandpass';
      jetFilter.Q.value = .82;
      jetGain = audioContext.createGain();
      jetGain.gain.value = 0;
      wind.connect(jetFilter).connect(jetGain).connect(audioContext.destination);

      // 滑跑声用同一个噪声源，离地时淡出。接缝节奏随空速加快。
      const wheelFilter = audioContext.createBiquadFilter();
      wheelFilter.type = 'bandpass';
      wheelFilter.frequency.value = 190;
      wheelGain = audioContext.createGain();
      wheelGain.gain.value = 0;
      const wheelPulse = audioContext.createGain();
      wheelPulse.gain.value = .72;
      wheelOscillator = audioContext.createOscillator();
      const pulseDepth = audioContext.createGain();
      pulseDepth.gain.value = .26;
      wheelOscillator.connect(pulseDepth).connect(wheelPulse.gain);
      wheelOscillator.start();
      wind.connect(wheelFilter).connect(wheelGain).connect(wheelPulse).connect(audioContext.destination);
      wind.start();

      // 真实喘息裁片随包加载，直接从本地打开时也无需跨域请求。
      const breath = window.AirshowFatigueBreath;
      if (breath?.base64) {
        breathGain = audioContext.createGain();
        breathGain.gain.value = 0;
        const breathFilter = audioContext.createBiquadFilter();
        breathFilter.type = 'lowpass';
        breathFilter.frequency.value = 3200;
        breathFilter.connect(breathGain).connect(audioContext.destination);
        const bytes = Uint8Array.from(atob(breath.base64), character => character.charCodeAt(0));
        audioContext.decodeAudioData(bytes.buffer, buffer => {
          breathSource = audioContext.createBufferSource();
          breathSource.buffer = buffer;
          breathSource.loop = true;
          breathSource.connect(breathFilter);
          breathSource.start();
        }, error => console.warn('喘息音效解码失败', error));
      }
    }
    audioContext.resume().catch(() => {});
    return true;
  }

  function beep(notes) {
    if (!state.sound || !audioContext) return;
    const now = audioContext.currentTime;
    notes.forEach((frequency, i) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const start = now + i * .15;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(.09, start + .025);
      gain.gain.exponentialRampToValueAtTime(.001, start + .155);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + .17);
    });
  }

  function soundTick(telemetry) {
    if (engineGain) {
      const speed = telemetry?.speed || 0;
      const playing = Boolean(telemetry && state.sound && !document.hidden
        && (state.phase === 'flying' || replay && !replay.paused));
      const fx = window.AirshowFreeFeedback.sound(audioContext, playing && !replay ? telemetry : null);
      const roll = telemetry?.groundRoll;
      const groundSpeed = telemetry?.groundSpeed ?? speed;
      const low = 1 - clamp((telemetry?.altitude - 20 || 0) / 300, 0, 1);
      const rush = clamp(speed / 920, 0, 1);
      const groundRush = clamp(groundSpeed / 1180, 0, 1);
      const airflow = rush + (groundRush - rush) * low * .65;
      const boost = window.AirshowFlightVisuals.chaseTarget(telemetry);
      const thrust = clamp(telemetry?.throttle ?? .47, 0, 1);
      const now = audioContext.currentTime;
      const aircraft = state.session?.aircraft;
      const rotor = aircraft?.role === 'heli';
      const prop = aircraft?.id === 'kj600' || aircraft?.id === 'kj500a' || aircraft?.id === 'ag600';
      const cockpit = state.view === 'cockpit';
      const time = telemetry?.time || 0;
      // 轻微不规则气流随飞行时钟变化。转弯和拉杆只加强切风，不抬高发动机转速。
      const gust = .6 * Math.sin(time * 3.9) + .4 * Math.sin(time * 8.3 + Math.sin(time * 1.7));
      const load = Math.max(Math.abs((telemetry?.normalG ?? 1) - 1) / 5, Math.abs(telemetry?.turnRate || 0) * 1.4);
      const pressure = roll ? 0 : airflow * clamp(load, 0, 1);
      // 音爆前沿让出动态余量，尾声结束后平滑回到当前速度的底噪。
      const sinceBoom = time - (fx.crossing ?? -Infinity);
      const mix = playing ? 1 - .54 * Math.exp(-Math.max(0, sinceBoom) * 3.9) : 0;
      const pitch = rotor ? 15 + thrust * 6 : prop ? 48 + thrust * 31 : 42 + thrust * 32 + rush * 20 + boost * 17;
      const jet = !rotor && !prop;
      const power = jet ? .005 + thrust * .009 + boost * .004 : (rotor ? .081 : .061) + thrust * .017;
      engineGain.gain.setTargetAtTime(mix * (power + fx.thrust * .52) * (cockpit ? .76 : 1), now, playing ? .11 : .026);
      engine.frequency.setTargetAtTime(pitch * (1 + gust * .009), now, rotor ? .36 : .18);
      engineFilter.frequency.setTargetAtTime((175 + thrust * 245 + boost * 335) * (cockpit ? .58 : 1), now, .16);
      // 推力控制喷口轰鸣，空速控制切风。收油时两层不同步消失，保留滑翔感。
      const drive = clamp((telemetry?.acceleration || 0) / 40, 0, 1);
      const roar = .09 + .26 * thrust + .29 * boost + .13 * drive;
      jetFilter.frequency.setTargetAtTime((87 + thrust * 57 + drive * 36 + pressure * 21) * (1 + .13 * gust), now, .14);
      jetGain.gain.setTargetAtTime(jet ? mix * roar * (1 + gust * .17) * (cockpit ? .67 : 1) : 0, now, playing ? .085 : .026);
      const fanHz = rotor ? 380 : prop ? 520 : 570 + thrust * 1020 + boost * 410 + 320 * clamp(speed / 1700, 0, 1);
      fanFilter.frequency.setTargetAtTime(fanHz * (1 + gust * .025), now, .22);
      fanFilter.Q.setTargetAtTime(rotor || prop ? .85 : 5.5, now, .15);
      bladeDepth.gain.setTargetAtTime(rotor ? .92 : prop ? .55 : 0, now, .1);
      fanGain.gain.setTargetAtTime(mix * (.082 + thrust * .14 + boost * .08) * (jet ? .66 : 1) * (cockpit ? .48 : 1), now, playing ? .12 : .026);
      // 着水用风噪层模拟水花，轮胎触地时短促加重滚动声。
      const impact = roll && Number.isFinite(telemetry.touchdownTime)
        ? Math.exp(-Math.max(0, telemetry.time - telemetry.touchdownTime) * 6) * clamp(telemetry.sinkRate / 6, .32, 1) : 0;
      const spray = telemetry?.afloat ? .09 * clamp(speed / 165, 0, 1) + impact * .22 : 0;
      const wash = .076 * airflow + boost * (.022 + airflow * .047) + fx.dive + pressure * .093;
      wind.playbackRate.setTargetAtTime(.77 + airflow * .36 + gust * .055, now, .1);
      windGain.gain.setTargetAtTime(mix * (roll ? spray : wash * (1 + gust * (.085 + pressure * .14))), now, playing && !roll ? .11 : .035);
      windFilter.frequency.setTargetAtTime((510 + airflow * 1980 + boost * 510 + pressure * 1150) * (cockpit ? .46 : 1), now, .13);
      wheelGain.gain.setTargetAtTime(playing && roll && !telemetry.afloat ? clamp(groundSpeed / 190, 0, 1) * (.15 + impact * .24 + (telemetry.braking ? .07 : 0)) : 0, now, .04);
      wheelOscillator.frequency.setTargetAtTime(.6 + groundSpeed / 51, now, .1);
      if (breathGain) {
        const positiveG = Math.max(0, (telemetry?.signedG ?? telemetry?.normalG ?? telemetry?.g ?? 1) - window.AirshowFlight.visionRules.positive);
        const strain = clamp(positiveG / 5, 0, 1);
        const fatigue = clamp(Math.max(telemetry?.visionGrey || 0, telemetry?.visionBlack || 0), 0, 1);
        const effort = Math.max(strain * .36, fatigue, fx.effort);
        const breathing = playing && !roll && state.view !== 'cinematic' && telemetry?.pilot !== '无人';
        // 拉杆时逐渐喘重，松载后随疲劳恢复，暂停与静音时快速淡出。
        breathGain.gain.setTargetAtTime(breathing ? effort * .23 : 0, now, breathing ? .40 : .045);
        breathSource?.playbackRate.setTargetAtTime(1 + effort * .26, now, .55);
      }
    }
    if (state.phase === 'flying' && (telemetry?.overspeed || telemetry?.loadWarning || telemetry?.risk > .53) && telemetry.time - lastWarn > 2.1) {
      lastWarn = telemetry.time;
      beep(telemetry.structure < 76 ? [440, 340, 240] : telemetry.overspeed ? [680, 680] : [840, 620]);
    }
  }

  function renderHUD(telemetry) {
    const t = telemetry || { speed: 0, altitude: 0, g: 1, time: 0, progress: 0, pilot: state.selected.role === 'drone' ? '无人' : '正常', structure: 100, attitude: '待机' };
    const read = (id, string) => { if ($(id).textContent !== string) $(id).textContent = string; };
    // HUD 指令条：{SHIFT} 这类占位符渲染成键帽，玩家不用去角落找提示。
    const hudAlert = $('hud-alert');
    const renderHudAlert = (template, attention) => {
      if (!hudAlert) return;
      const text = template || '';
      if (!text) {
        if (!hudAlert.hidden) { hudAlert.hidden = true; hudAlert.replaceChildren(); }
        delete hudAlert.dataset.text;
        return;
      }
      if (hudAlert.dataset.text !== text) {
        const parts = text.split(/\{([^}]+)\}/g);
        hudAlert.replaceChildren(...parts.map((part, index) => index % 2
          ? Object.assign(document.createElement('kbd'), { textContent: part })
          : document.createTextNode(part)));
        hudAlert.dataset.text = text;
      }
      hudAlert.hidden = false;
      hudAlert.classList.toggle('is-attention', Boolean(attention));
    };
    instruments.update(t, {
      phase: state.phase, gearExtension: replay ? t.gearExtension : scene.gearExtension(),
      gearTarget: t.gearTarget ?? state.gear
    });
    const vision = window.AirshowFlight.visionRules;
    const signedG = t.signedG ?? t.g;
    const tone = t.g >= state.selected.stats.g ? 'danger' : t.g >= state.selected.stats.g * .82 ? 'high'
      : t.loadWarning || signedG > vision.positive || signedG < vision.negative ? 'warn' : 'ok';
    $('hud-g').dataset.tone = tone;
    $('hud-g').style.setProperty('--meter-color', 'var(--color-' + ({ danger: 'danger', high: 'orange', warn: 'warn', ok: 'ok' })[tone] + ')');
    const seconds = Math.floor(t.time);
    const elapsed = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    read('hud-time', elapsed);
    read('osd-time', elapsed);
    const solo = state.phase === 'flying' && state.session?.solo;
    if (!solo) read('osd-sortie-mode', state.session?.freeFlight ? '自由飞行' : state.session?.training ? '起飞训练'
      : { sandbox: '航线演习', graffiti: '天空涂鸦', challenge: '航展挑战' }[state.mode]);
    const manual = isManual();
    const landing = t.flightStage === 'landing';
    const grading = landing && t.time - t.touchdownTime < 2.4;
    const grade = grading && (t.landingGrade === '重着陆' ? t.landingGrade : t.landingGrade + (t.afloat ? '着水' : '着陆'));
    const landingLabel = grading ? `${grade} · 下沉 ${t.sinkRate.toFixed(1)} m/s` : t.afloat ? (t.speed > 0 ? '水面滑行' : '水面停泊') : t.speed > 0 ? '着陆滑行' : '已停稳';
    if (!solo || solo.mode === 'quiet') read('osd-flight-state', replay ? '飞行回放' : state.phase === 'paused' ? $('stage-state').textContent
      : landing ? landingLabel : t.groundRoll ? (manual ? '地面滑跑' : '自动滑跑') : state.session?.training && !t.nextGateIndex ? '起飞爬升'
        : t.returning ? '自动返航' : manual ? '手动飞行' : state.session?.pilotChanged ? '自动飞行' : '航线跟飞');
    read('hud-progress', fmt(t.progress * 100) + '%');
    read('hud-structure', fmt(t.structure) + '%');
    read('hud-pilot', t.pilot);
    read('hud-attitude', t.attitude);
    $('mission-progress').value = t.progress * 100;
    $('meter-g').style.setProperty('--level', clamp(t.g / 12, 0, 1) * 100 + '%');
    $('blackout').classList.toggle('is-active', Boolean(t.visionGrey === undefined && t.vision > .48 && state.phase !== 'finished'));
    if (manual) {
      const meters = t.metersPerUnit || worldMeters;
      read('gates-readout', (t.gatesVisited || 0) + '/' + (t.gatesTotal || 0));
      read('deviation-readout', fmt((t.deviation || 0) * meters) + ' m');
      read('next-gate-readout', t.nextGate && Number.isFinite(t.gateDistance) ? fmt(t.gateDistance * meters) + ' m' : '—');
      $('manual-readout').dataset.risk = t.deviation > 4 ? 'high' : '';
    }
    const warnings = [];
    if (t.overWater && !t.groundRoll && t.direction.y < 0) {
      warnings.push(t.gearTarget || scene.gearExtension() > .05 ? '水上降落 · 收起起落架' : '水上降落 · 放平机翼，缓慢下降');
    }
    if (t.overspeed) warnings.push('超速 · 收油');
    if (t.loadWarning) warnings.push(t.loadWarning === 'positive' ? '高 G · 松杆' : '负 G · 放缓压杆');
    const takeoffTarget = t.rotationSpeed;
    const speedNow = Math.round(t.speed || 0);
    const takeoffHint = landing && !Number.isFinite(takeoffTarget) ? '切换至手动操纵后可再次起飞'
      : !manual ? `自动起飞 · ${speedNow} / ${takeoffTarget} KM/H` : device.isMobile()
      ? (t.speed < takeoffTarget
        ? (touchBoost ? `加速中 · ${speedNow} / ${takeoffTarget} KM/H` : `点按「加力」加速 · ${speedNow} / ${takeoffTarget} KM/H`)
        : `${touchBoost ? '保持加力' : '点按「加力」'} · ${device.stickLift()}摇杆抬轮`)
      : (t.speed < takeoffTarget
        ? `按住 {SHIFT} 推满油门 · ${speedNow} / ${takeoffTarget} KM/H`
        : usesMouseSteering() && state.view !== 'free'
          ? '保持 {SHIFT} · 向上移动鼠标抬轮'
          : `保持 {SHIFT} · 按 {${pitchKeys().pull}} 拉杆抬轮`);
    const alert = state.phase === 'flying' && t.groundRoll ? (grading ? landingLabel : landing ? `${landingLabel} · ${takeoffHint}` : takeoffHint) : warnings.join(' / ') || t.event || (
      signedG > vision.positive && t.visionBlur > .04 ? '持续过载，请减小转向或松开加力'
      : signedG < vision.negative && t.visionRed > .04 ? '持续负过载，请放缓压杆'
      : t.risk > .48 ? t.status : '');
    read('throttle-label', t.heldSpeed && !t.braking ? '保速' : t.braking ? '减速' : '推力');
    const alertText = t.afloat ? String(alert ?? '').replace('抬轮', '抬头离水') : String(alert ?? '');
    $('flight-alert').hidden = !alertText;
    read('flight-alert', alertText.replace(/[{}]/g, ''));
    renderHudAlert(alertText, state.phase === 'flying' && t.groundRoll && !grading);
    if (solo) solo.render(t, read);
  }

  function manualFlightNotice(telemetry) {
    const touch = device.isMobile();
    const mouse = usesMouseSteering() && state.view !== 'free';
    if (telemetry.groundRoll) {
      const speed = telemetry.rotationSpeed;
      const action = telemetry.afloat ? '抬头离水' : '抬轮';
      if (touch) return `点按「加力」，到 ${speed} km/h 后${device.stickLift()}摇杆${action}。`;
      const lift = mouse ? '向上移动鼠标' : `按 ${pitchKeys().pull} 拉杆`;
      return `按住 Shift 加速，到 ${speed} km/h 后${lift}${action}。`;
    }
    if (touch) return '摇杆俯仰和转向 · 点按「加力」切换';
    if (mouse) return '移动鼠标操纵 · WASD 微调 · Q/E 滚转 · Shift 加力';
    return `${pitchCaption()} · A/D 转向 · Q/E 滚转 · Shift 加力`;
  }

  let soloChoice = 'roam';
  let soloMap = 'airport';
  function begin({ training = false, freeFlight = false } = {}) {
    if (!transitionStatus.hidden || active() || (!freeFlight && !canStartPlannedFlight()) || !checkAircraftAccess()) return;
    if (soundEnabled && navigator.userActivation?.isActive !== false) {
      state.sound = enableAudio();
      soundEnabled = state.sound;
      $('audio').setAttribute('aria-pressed', String(state.sound));
    }
    setDrawing(false);
    state.inspecting = false;
    openHUD('hangar', false);
    openHUD('options', false);
    openHUD('pfd', false);
    state.report = null;
    const manual = freeFlight || training || $('pilot-mode').value === 'manual';
    const calibrated = $('physical-enabled').checked;
    const speedMode = training || freeFlight ? 1 : cruiseMode();
    // 两个点只指定出生位置和航向，自由飞行不使用规划航线。
    const route = freeFlight ? buildRoute([new THREE.Vector3(-38, 18, -5), new THREE.Vector3(38, 18, -5)])
      : routeForFlight(speedMode, calibrated, training);
    const points = freeFlight ? [] : state.points.map(point => route.toWorld ? route.toWorld(point) : point.clone());
    const config = {
      mode: state.mode, objective: state.objective, target: state.target, aircraft: state.selected,
      route, points, name: freeFlight ? '自由飞行' : state.name, formation: training || freeFlight ? 1 : Number($('formation').value),
      smoke: training ? 'off' : customSmoke || $('smoke').value,
      manual, controlManual: manual, calibrated, training, freeFlight, weather: state.weather,
      map: freeFlight ? soloMap : 'airport',
      events: !freeFlight && !training && $('events-enabled').checked,
      landingGear: gearSupported() ? { height: scene.takeoffHeight, extension: scene.gearExtension,
        waterSurface: scene.waterSurface, floatHeight: scene.floatHeight } : null,
      routeAssist: manual && !training && state.mode === 'graffiti' && assistEnabled,
      frames: [], sampleAt: -1, peak: { speed: 0, altitude: 0, g: 1, deviation: 0, blackout: false }
    };
    const flightView = state.view === 'plan' || config.manual && state.phase === 'finished';
    state.session = config;
    pointerLockError = '';
    state.phase = 'paused';
    const controller = config.manual ? window.AirshowManual.createFlight : createFlight;
    try {
      state.flight = controller(route, config.aircraft, {
        roll: presets[state.preset]?.roll || 0, events: config.events, calibrated, speedMode, routeAssist: config.routeAssist,
        landingGear: config.landingGear, freeFlight, map: config.map
      });
    } catch (error) {
      if (!freeFlight) throw error;
      console.error('自由飞行初始化失败', error);
      showFreeFlightResult('未能开始自由飞行', '飞行器未能载入，可以重试。');
      return;
    }
    state.flight.speedMode = speedMode;
    loadScene(freeFlight ? '正在准备自由飞行…' : training ? '正在准备起飞训练…' : '正在准备演习…', () => {
      if (!isMouseFlight() || pointerLockFallback || (!pointerLockRequest && document.pointerLockElement === canvas)) {
        state.phase = 'flying';
      }
      prepareFlightScene(config, flightView);
    }, () => {
      if (freeFlight) {
        showFreeFlightResult('未能开始自由飞行', '飞行画面载入失败，可以重试。');
        return;
      }
      releaseFlightInputs();
      state.phase = 'finished';
      resetFinished();
      state.session = null;
      sync();
    });
    // 仍在开始按钮的点击回调内申请锁定，等三维场景准备好再起飞。
    if (isMouseFlight() && !pointerLockFallback) requestMouseLock();
  }

  function prepareFlightScene(config, flightView) {
    const { route, points } = config;
    scene.setRoute(config.freeFlight ? null : route, points, false);
    scene.setTarget(config.freeFlight ? null : state.target && route.toWorld ? {
      ...state.target, curve: {
        getPoints: n => state.target.curve.getPoints(n).map(route.toWorld),
        getSpacedPoints: n => state.target.curve.getSpacedPoints(n).map(route.toWorld)
      }
    } : state.target);
    scene.begin(config.aircraft.id, config.formation, config.smoke, { manual: !config.freeFlight, freeFlight: config.freeFlight, map: config.map });
    state.flight = withTakeoff(state.flight, route, config.aircraft, { groundHeight: scene.takeoffHeight() });
    config.trackMotion = experience.trackMotion(state.flight.telemetry, config.aircraft);
    state.flight.telemetry.gearTarget = state.gear = route.takeoff ? 1 : 0;
    $('free-channel').hidden = true;
    $('free-call').hidden = true;
    if (config.freeFlight) {
      config.solo = window.AirshowFreeFlight.create(scene, config.aircraft, beep,
        () => state.sound && !document.hidden && state.phase === 'flying' ? audioContext : null);
      config.solo.select(soloChoice, state.flight.telemetry);
    }
    resetCockpitLook(true);
    clearSteering();
    if (config.freeFlight || usesExternalViews()) setView('follow');
    else if (flightView) setView(config.manual ? 'cockpit' : 'follow');
    updateFlightSmoke(state.flight.telemetry);
    record(state.flight.telemetry, true);
    instruments.loadRoute(config.freeFlight ? null : route);
    lastWarn = -5;
    statusMessage(config.manual ? manualFlightNotice(state.flight.telemetry) : '自动预演会按航门实飞，可随时接管。');
    beep([520, 720, 950]);
    sync();
    if (isDesktopManual() && state.phase === 'flying') canvas.focus({ preventScroll: true });
  }

  function togglePilot() {
    if (!canSwitchPilot()) return;
    const session = state.session;
    const manual = !isManual();
    const wasFlying = state.phase === 'flying';
    session.controlManual = manual;
    session.pilotChanged = true;
    clearSteering();
    if (!manual) releaseCockpitPointer();
    state.flight.automatic = !manual;
    if (device.isMobile()) openHUD('options', false);
    if (manual && wasFlying && usesMouseSteering() && !pointerLockFallback && document.pointerLockElement !== canvas) {
      state.phase = 'paused';
      requestMouseLock();
    }
    sync();
    statusMessage(manual ? '已切换至手动飞行。' : '自动飞行已接管，沿本局航线跟飞。');
  }

  function showPauseMenu() {
    if (state.phase !== 'paused' || replay || document.querySelector('dialog[open]')) return;
    showFlightMore(false);
    $('pause-aircraft').textContent = state.session.aircraft.name;
    const solo = state.session.solo?.snapshot();
    $('pause-title').textContent = solo ? '自由飞行已暂停' : '演习已暂停';
    $('pause-resume').firstChild.textContent = solo ? '继续飞行 ' : '继续演习 ';
    $('pause-route').textContent = solo ? window.AirshowFreeFlight.maps[state.session.map] + ' · ' + window.AirshowFreeFlight.names[solo.mode] : state.session.name;
    $('pause-solo').hidden = !solo;
    $('pause-finish').textContent = solo ? '结束飞行并查看结算' : '结束并查看成绩';
    const dialog = $('pause-dialog');
    if (!flightToolbar.hidden) dialog.append(flightToolbar);
    dialog.showModal();
  }

  function closePauseMenu() {
    const dialog = $('pause-dialog');
    if (!dialog.open) return;
    dialog.close();
    if (flightToolbar.parentElement === dialog) toolbarHome.append(flightToolbar);
  }

  function pauseOrStart(showMenu = true) {
    if (graphicsLost && (state.phase === 'paused' || replay?.paused)) return;
    showFlightMore(false);
    let paused = false;
    if (replay) {
      if (replay.paused && replay.time >= replay.duration) seekReplay(0);
      replay.paused = !replay.paused;
      showReplayStatus();
    }
    else if (state.phase === 'flying') {
      state.phase = 'paused';
      // 先冻结实飞，再释放指针锁，避免解锁事件额外打开暂停菜单。
      releaseFlightInputs();
      paused = showMenu;
    } else if (state.phase === 'paused') {
      closePauseMenu();
      openHUD('options', false);
      if (isMouseFlight() && !pointerLockFallback) {
        requestMouseLock();
        return;
      }
      state.phase = 'flying';
      if (isDesktopManual()) canvas.focus({ preventScroll: true });
    } else return begin();
    if (state.sound && !document.hidden && (state.phase === 'flying' || replay && !replay.paused) && audioContext?.state !== 'running') {
      audioContext?.resume?.()?.catch?.(() => {});
    }
    soundTick(replay?.telemetry || state.flight?.telemetry);
    sync();
    if (paused) showPauseMenu();
  }

  function showFreeFlightResult(title, reason) {
    closePauseMenu();
    state.phase = 'finished';
    releaseFlightInputs();
    soundTick(null);
    $('free-channel').hidden = true;
    $('free-call').hidden = true;
    $('free-summary').hidden = true;
    const session = state.session;
    if (session.solo && state.flight) {
      record(state.flight.telemetry, true);
      session.frames = session.solo.finish();
    }
    $('free-highlight').hidden = session.frames.length < 2;
    // 保留飞行器和最后一帧，只在主动重飞或返回时清理场景。
    $('free-flight-result-title').textContent = title;
    $('free-flight-result-reason').textContent = reason;
    const result = $('free-flight-result');
    if (!result.open) result.showModal();
    sync();
  }

  const signalLoss = $('signal-loss');
  let starPassStart = 0;
  function showSignalLoss(done, swallowed = false) {
    soundTick(null);
    signalLoss.hidden = false;
    if (swallowed) {
      // 暂停飞行模拟后只绘制星隧，随后复用原来的失联及重飞流程。
      signalLoss.dataset.transit = 'true';
      starPassStart = performance.now();
      if (!reducedMotion.matches) beep([220, 146, 73]);
      setTimeout(() => {
        delete signalLoss.dataset.transit;
        showSignalLoss(done);
      }, reducedMotion.matches ? 850 : 3400);
      return;
    }
    setTimeout(() => {
      signalLoss.hidden = true;
      done();
    }, reducedMotion.matches ? 650 : 1600);

    // 复用风声的白噪声，短促的电流声随后切断。
    if (windGain && state.sound && !document.hidden) {
      const now = audioContext.currentTime;
      windFilter.frequency.setValueAtTime(4200, now);
      windGain.gain.setValueAtTime(.065, now);
      windGain.gain.exponentialRampToValueAtTime(.001, now + .24);
      windGain.gain.setValueAtTime(0, now + .25);
    }
    if (reducedMotion.matches) return;
    // 每次失联只生成一次雪花，位移交给样式动画。
    const noise = signalLoss.querySelector('canvas');
    const ctx = noise.getContext('2d');
    const frame = ctx.createImageData(noise.width, noise.height);
    for (let i = 0; i < frame.data.length; i += 4) {
      frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = Math.random() * 255;
      frame.data[i + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
  }

  function end(telemetry, passedGate = false) {
    const session = state.session;
    if (session.freeFlight && !telemetry.crashed) {
      if (telemetry.structure <= 0) showFreeFlightResult('模拟失败', telemetry.reason);
      else if (telemetry.state === 'complete') showFreeFlightResult('安全着陆', '飞机已在道面停稳。');
      else showFreeFlightResult('自由飞行已结束', telemetry.reason || '本次飞行已结束。');
      return;
    }
    closePauseMenu();
    clearSteering();
    state.phase = 'ending';
    releaseCockpitPointer();
    if (state.view === 'cockpit' && telemetry.structure <= 0) setView('follow');
    sync();
    if (session.freeFlight) return showSignalLoss(() => showFreeFlightResult('自由飞行已结束', telemetry.reason), telemetry.swallowed);
    if (!telemetry.crashed) beep(telemetry.state === 'incident' ? [720, 460, 320] : [590, 790, 1050]);
    record(telemetry, true);
    // 报告复用回放保存的位置，长局抽样时两者始终沿用同一条航迹。
    const flown = session.frames.filter(frame => !frame.groundRoll && !frame.startGatePending).map(frame => frame.position);
    state.report = reportTools.evaluate({ ...session, flown, telemetry });
    window.AirshowRankings.finish(state.report.ranking);
    const showReport = () => {
      state.phase = 'finished';
      setView('overview');
      renderHUD(telemetry);
      $('report-title').textContent = state.session.manual ? '航线跟飞报告' : '航展预演报告';
      reportTools.render(state.report);
      if (!$('report-dialog').open) $('report-dialog').showModal();
      statusMessage('报告已生成。可回放本局。');
      sync();
    };
    // 报告停在实飞终点，任何电影镜头只消费已记录的帧。
    if (telemetry.crashed) return showSignalLoss(showReport);
    const transition = telemetry.state === 'incident' ? 850 : passedGate ? 500 : 0;
    if (transition && !reducedMotion.matches) setTimeout(showReport, transition);
    else showReport();
  }

  function updateFlightSmoke(t) {
    const session = state.session;
    t.startGatePending = Boolean(session.route.startGate && !t.nextGateIndex);
    t.smokeActive = session.smoke !== 'off' && !t.startGatePending && !t.groundRoll && t.state === 'flying';
  }

  function record(t, force = false) {
    const session = state.session;
    if (session.freeFlight && !force && t.time < session.sampleAt) return;
    const last = session.frames.at(-1);
    if (force || t.time >= session.sampleAt || last?.smokeActive !== t.smokeActive || last?.nextGateIndex !== t.nextGateIndex) {
      const frame = experience.capture(t);
      frame.weather = state.weather;
      frame.gearExtension = t.time === 0 ? t.gearTarget : scene.gearExtension() ?? t.gearTarget;
      if (session.freeFlight) {
        if (t.freeFX) frame.freeFX = { pull: t.freeFX.pull, cloud: t.freeFX.cloud, wave: t.freeFX.wave, skim: t.freeFX.skim };
        session.solo.save(frame);
        session.sampleAt = t.time + .08;
        return;
      }
      if (last?.time === t.time) session.frames.pop();
      if (session.frames.length >= 10000) {
        session.frames = session.frames.filter((_, i) => i % 2 === 0);
        session.recordInterval = (session.recordInterval || .08) * 2;
      }
      session.frames.push(frame);
      session.sampleAt = t.time + (session.recordInterval || .08);
    }
    session.peak.speed = Math.max(session.peak.speed, t.speed);
    session.peak.altitude = Math.max(session.peak.altitude, t.altitude);
    session.peak.g = Math.max(session.peak.g, t.g);
    session.peak.deviation = Math.max(session.peak.deviation, t.deviation);
    session.peak.blackout ||= /黑视/.test(t.pilot);
  }

  const replayRates = [0.5, 1, 2];
  // 自由飞行精彩片段播放时收起面板，点按画面或移动鼠标随时唤回。
  function revealReplay() {
    if (!replay || !state.session.freeFlight) return;
    replay.showUntil = performance.now() + 1750;
    $('flight-replay').classList.remove('clean-replay');
  }
  for (const type of ['pointermove', 'pointerdown', 'keydown']) {
    document.addEventListener(type, revealReplay, true);
  }
  const replayTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

  function showReplayStatus() {
    const clean = state.session.freeFlight && !replay.paused && !replay.scrubbing && performance.now() > replay.showUntil;
    $('flight-replay').classList.toggle('clean-replay', clean);
    const time = replayTime(replay.time) + ' / ' + replayTime(replay.duration);
    $('replay-rate-value').textContent = replayRates[replay.rate] + '×';
    $('replay-time').textContent = time;
    const seek = $('replay-seek');
    if (!replay.scrubbing || device.isRotated()) seek.value = String(replay.time);
    seek.style.setProperty('--replay-progress', Number(seek.value) / replay.duration * 100 + '%');
    seek.setAttribute('aria-valuetext', time);
    const play = $('replay-play');
    const ended = replay.time >= replay.duration;
    play.textContent = ended ? '重播' : replay.paused ? '播放' : '暂停';
    play.dataset.playing = String(!ended && !replay.paused);
    $('replay-exit').textContent = state.session.freeFlight ? '返回结算' : replay.returnToReport ? '返回成绩' : '结束回放';
    const shot = state.view === 'cinematic' ? scene.cinematicReplayShot?.() : null;
    $('replay-shot').textContent = shot?.label || (state.view === 'cinematic' ? '电影回放' : $('view-indicator').textContent);
  }

  function startReplay() {
    const session = state.session;
    if (!transitionStatus.hidden || state.phase !== 'finished' || !session || session.frames.length < 2) return;
    const returnToReport = $('report-dialog').open;
    if (returnToReport) $('report-dialog').close();
    if (session.freeFlight) $('free-flight-result').close();
    loadScene('正在准备回放…', () => {
      resetCockpitLook(true);
      clearSteering();
      replay = { time: 0, duration: session.frames.at(-1).time, rate: 1, paused: false, returnToReport };
      state.phase = 'replay';
      revealReplay();
      scene.begin(session.aircraft.id, session.formation, session.smoke, { manual: session.manual, replay: true,
        freeFlight: session.freeFlight, map: session.map, replayFrames: session.frames });
      $('replay-seek').max = String(replay.duration);
      // 日冕在原航向前方，侧向运镜可能只拍到地球。
      const solarReplay = session.freeFlight && session.frames.some(f => f.sun?.burstAt != null && f.sun.burstAt >= 0);
      setView(solarReplay ? 'follow' : 'cinematic');
      seekReplay(0);
      sync();
      $('replay-play').focus({ preventScroll: true });
    }, () => {
      replay = null;
      state.phase = 'finished';
      scene.end();
      setView('overview');
      sync();
      if (returnToReport) $('report-dialog').showModal();
      if (session.freeFlight) $('free-flight-result').showModal();
    });
  }

  function seekReplay(time) {
    const target = clamp(time, 0, replay.duration);
    replay.time = replay.duration - target < 1e-6 ? replay.duration : target;
    const frames = state.session.frames;
    sampleReplay(frames);
    scene.seekReplay(frames, replay.time);
    renderHUD(replay.telemetry);
    showReplayStatus();
  }

  function sampleReplay(frames) {
    replay.telemetry = experience.replaySample(frames, replay.time, state.session.freeFlight ? scene.freeDrills.showReplay : null);
    const weather = replay.telemetry.weather;
    if (weather !== replay.weather) {
      scene.setWeather(weather);
      replay.weather = weather;
    }
  }

  function stopReplay() {
    const { returnToReport } = replay;
    const session = state.session;
    const last = session.frames.at(-1);
    replay = null;
    scene.setWeather(state.weather);
    state.phase = 'finished';
    if (session.freeFlight) {
      scene.begin(session.aircraft.id, session.formation, session.smoke, { freeFlight: true, map: session.map });
      setView('follow');
      $('free-flight-result').showModal();
      sync();
      return;
    }
    scene.begin(session.aircraft.id, session.formation, session.smoke, { manual: session.manual, replay: true, replayFrames: session.frames });
    scene.seekReplay(session.frames, last.time);
    setView('overview');
    scene.frame(0, last, true);
    renderHUD(state.flight.telemetry);
    statusMessage('报告已生成。可回放本局。');
    if (returnToReport) $('report-dialog').showModal();
    sync();
  }

  let lastFrame = performance.now();
  let lastHud = 0;
  let nextDraw = 0;
  let drawElapsed = 0;
  let lastReplayStatus = 0;
  let lastLoopError = 0;
  // WebView 可能在内存紧张或切后台时回收绘图上下文。保留本局，等首帧真正绘出再撤下提示。
  const recovery = $('render-recovery');
  let graphicsLost = false, recoveryTimer;
  recovery.addEventListener('cancel', event => event.preventDefault());
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    graphicsLost = true;
    if (state.phase === 'flying' || replay && !replay.paused) pauseOrStart(false);
    releaseFlightInputs();
    $('render-recovery-note').textContent = '正在恢复画面…';
    $('render-retry').hidden = true;
    // 恢复提示必须位于玩家已打开的暂停或设置窗口之上。
    if (!recovery.open) recovery.showModal();
    clearTimeout(recoveryTimer);
    recoveryTimer = setTimeout(() => {
      $('render-recovery-note').textContent = '画面仍未恢复。可继续等待，或重新载入并结束本局。';
      $('render-retry').hidden = false;
    }, 8000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    graphicsLost = false;
    drawElapsed = nextDraw = 0;
    lastFrame = performance.now();
  });
  $('render-retry').addEventListener('click', () => location.reload());
  function animate(now) {
    try {
      if (preparingScene || graphicsLost || document.hidden) return;
      const frameTime = clamp((now - lastFrame) / 1000, 0, .25);
      lastFrame = now;
      routeEditor.frame();
      let t = state.flight?.telemetry;
      if (state.phase === 'flying' && transitionStatus.hidden) {
        // 启动中途失败时不能让主循环一直对着空飞行器跑，直接退回准备状态。
        if (!state.flight) {
          if (state.session?.freeFlight) showFreeFlightResult('未能开始自由飞行', '飞行器未能载入，可以重试。');
          else {
            state.phase = 'idle';
            statusMessage('演习未能启动，请重新选择科目。');
            sync();
          }
        } else {
          if (isManual()) stepSteering();
          else if (frameTime > 0) state.session.automaticUsed = true;
          const rolling = t.groundRoll;
          const wasLanding = t.flightStage === 'landing';
          const previousGate = t.nextGateIndex ?? 0;
          const previousVisits = t.gatesVisited ?? 0;
          // 手飞和自动飞行都分步积分，低帧率时也要推进完整游戏时间。
          state.flight.step(frameTime);
          const passedGate = noteGateCrossing(t, previousGate, previousVisits, rolling, now);
          if (Boolean(rolling) !== Boolean(t.groundRoll)) {
            const landingNotice = isManual() ? '已触地。可以直接加力复飞，也可以停稳后再次起飞。' : '已触地，自动飞行正在尝试复飞。';
            statusMessage(t.afloat ? '已着水。按住减速可停泊，加力拉杆可离水起飞。' : t.groundRoll ? landingNotice : wasLanding ? '已重新起飞。' : '');
            sync();
          }
          state.session.trackMotion(t);
          const wasFighting = inCombat();
          if (wasFighting) {
            combatInput.fire ||= heldKeys.has('j') || combatInput.pointer !== null;
            state.session.solo.update(t, now, combatInput);
            combatInput.fire = combatInput.missile = false;
          } else state.session.solo?.update(t, now);
          if (wasFighting !== inCombat()) {
            clearCombatInput();
            syncControlGuide();
          }
          updateFlightSmoke(t);
          actuate(t);
          record(t);
          if (t.state !== 'flying') end(t, passedGate);
        }
      } else if (replay) {
        if (replay.pendingTime !== undefined) {
          const time = replay.pendingTime;
          delete replay.pendingTime;
          seekReplay(time);
        } else if (transitionStatus.hidden && !replay.paused && !replay.scrubbing) {
          replay.time = Math.min(replay.duration, replay.time + frameTime * replayRates[replay.rate]);
          sampleReplay(state.session.frames);
          if (replay.time >= replay.duration) {
            replay.paused = true;
            sync();
          }
        }
        t = replay.telemetry;
      } else if (state.phase === 'finished' && !state.session.freeFlight) {
        t = state.session.frames.at(-1) || t;
      }
      // 保留失联前最后一帧，避免追尾镜头继续穿入地面，也不必回读 WebGL 画面。
      if (state.phase === 'ending' && !signalLoss.hidden) {
        if (signalLoss.dataset.transit) {
          scene.drawStarPass(reducedMotion.matches ? 2 : Math.max(0, now - starPassStart) / 1000);
        }
        return;
      }
      if (t && (now - lastHud > 32 || t.state !== 'flying' && state.phase === 'ending')) {
        lastHud = now;
        renderHUD(t);
        soundTick(t);
      }
      // 限帧只约束三维绘制，摇杆、键盘、物理和回放仍在每次浏览器回调时更新。
      const tier = window.AirshowQuality.tier;
      const resting = state.home || state.phase === 'paused' || state.phase === 'finished' || replay?.paused;
      const mobileLimit = device.isMobile() && (tier === 'low' || tier === 'ultralow') ? (resting ? 30 : 60) : 0;
      const frameRateLimit = scene.frameRateCap || mobileLimit;
      const drawInterval = frameRateLimit ? 1000 / frameRateLimit : 0;
      drawElapsed += frameTime;
      if (!drawInterval || now + 1 >= nextDraw) {
        if (now - nextDraw > drawInterval) nextDraw = now;
        nextDraw = drawInterval ? nextDraw + drawInterval : 0;
        scene.frame(drawElapsed, t, state.phase === 'paused' || state.phase === 'finished' || Boolean(replay?.paused), now);
        if (recovery.open && scene.renderer.info.render.calls > 0) {
          clearTimeout(recoveryTimer);
          recovery.close();
          if (state.phase === 'paused') showPauseMenu();
        }
        if (inCombat() && !$('pilot-hud').hidden) state.session.solo.renderMarks(t);
        drawElapsed = 0;
        if (!transitionStatus.hidden && !transitionStatus.dataset.loadState) {
          $('transition-label').textContent = '场景已就绪';
          finishLoading(transitionStatus, transitionStartedAt, () => { transitionStatus.hidden = true; });
        }
        if (stage.dataset.startup === 'loading' && scene.renderer.info.render.calls > 0) revealStartup();
        if (syncViewPresentation()) syncNavigationClearance();
        updateGateGuide(now);
        updateCockpitBoresight();
        updateFlightPath(t);
      }
      if (replay && now - lastReplayStatus > 80) {
        showReplayStatus();
        lastReplayStatus = now;
      }
      if (state.home) updateMenuInstruments(now);
    } catch (error) {
      if (stage.dataset.startup === 'loading') showStartupError('航展画面载入失败，请刷新后重试。');
      if (!transitionStatus.hidden) {
        transitionStatus.hidden = true;
        delete transitionStatus.dataset.loadState;
        if (state.session?.freeFlight && active()) showFreeFlightResult('未能开始自由飞行', '飞行画面载入失败，可以重试。');
        else statusMessage('画面载入失败，请重试。');
      }
      // 单帧异常不能让主循环停下，否则整个游戏会静默卡死；下一帧照常继续。
      if (now - lastLoopError > 3000) {
        lastLoopError = now;
        console.error('主循环异常', error);
      }
    } finally {
      requestAnimationFrame(animate);
    }
  }

  function exportFile(href, name) {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.click();
  }

  function encodeRoute() {
    if (!state.route) return null;
    return { version: 1, aircraft: state.selected.id, preset: state.preset, points: state.points.map(p => p.toArray().map(n => Number(n.toFixed(2)))) };
  }

  function importRoute(data) {
    if (data?.version !== 1 || !Array.isArray(data.points) || data.points.length < 2 || data.points.length > 620
      || data.points.some(point => !Array.isArray(point) || point.length !== 3 || point.some(n => !Number.isFinite(n)))) {
      throw new Error('航线文件格式无效。');
    }
    const points = data.points.map(([x, y, z]) => new THREE.Vector3(clamp(x, -48, 48), clamp(y, 0, 43), clamp(z, -28, 28)));
    if (!buildRoute(points)) throw new Error('航线长度不足。');
    const item = catalog.get(data.aircraft);
    if (item?.playable) selectAircraft(item.id, true);
    else if (!flyable()) selectAircraft('j10c', true);
    const preset = reportTools.matchingPreset(points);
    usePoints(points, { name: preset ? presets[preset].label : '载入航线', preset });
    statusMessage('航线已载入。');
  }

  const bind = (id, type, handler) => $(id).addEventListener(type, handler);
  menuButtons.forEach((button, index) => {
    button.addEventListener('pointerenter', () => highlightMenu(index));
    button.addEventListener('focus', () => highlightMenu(index));
  });
  const aircraftPicker = $('free-flight-picker');
  const aircraftPickerList = $('free-flight-aircraft');
  let aircraftChoice = null;
  let aircraftPickerMode = 'exercise';
  let aircraftPreviewTimer;
  let aircraftRosters;

  function updatePickerAccess() {
    const combat = aircraftPickerMode === 'freeFlight' && window.AirshowFreeCombat.isBattle(soloChoice);
    const kit = combat && window.AirshowFreeCombat.loadout(aircraftChoice);
    // 训练时把能参训的机体放在前面，键盘上下键与列表顺序一致。
    const roster = combat ? aircraftRosters.training : aircraftRosters.all;
    if (roster.some((button, i) => button !== aircraftPickerList.children[i])) {
      aircraftPickerList.replaceChildren(...roster);
      if (aircraftPicker.open) aircraftPickerList.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest' });
    }
    let available = 0;
    for (const button of roster) {
      const id = button.dataset.freeAircraft;
      // 仍可预览和切换玩法，避免把机型限制误写成可用互动奖励解锁。
      const requirement = combat && button.hasAttribute('data-flight-only') ? '仅飞行' : community.lockFor(id);
      button.setAttribute('aria-pressed', String(id === aircraftChoice.id));
      button.lastElementChild.textContent = requirement;
      if (!requirement) available++;
    }
    $('free-flight-count').textContent = combat ? aircraftRosters.eligible + ' 参训 · ' + available + ' 可用'
      : available + ' / ' + roster.length + ' 可用';
    const lock = community.lockFor(aircraftChoice.id);
    const blocked = combat && !kit;
    $('free-flight-access').textContent = blocked ? '仅飞行，请换机或换玩法' : lock ? '需要' + lock
      : aircraftPickerMode === 'exercise' ? '下一步选择或绘制航线' : window.AirshowFreeFlight.maps[soloMap] + ' · 空中出发';
    $('free-flight-start').disabled = blocked || Boolean(lock);
    $('free-flight-handling').hidden = Boolean(kit);
    $('free-flight-kit').hidden = !kit;
    if (kit) {
      $('free-kit-primary').textContent = kit.primaryName;
      $('free-kit-special').textContent = kit.specialName;
      $('free-kit-reason').textContent = kit.reason;
    }
  }

  function showLiveries(holder, item) {
    const options = scene.liveries(item.id);
    holder.hidden = options.length < 2;
    holder.replaceChildren();
    if (holder.hidden) return;
    const title = document.createElement('span');
    title.setAttribute('aria-live', 'polite');
    holder.append(title);
    function syncPaint() {
      const current = scene.liveryId(item.id);
      for (const button of holder.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.livery === current));
        if (button.dataset.livery === current) title.textContent = '涂装 · ' + button.title;
      }
    }
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = option.name;
      button.dataset.livery = option.id;
      button.setAttribute('aria-label', option.name);
      // 色卡沿用模型自己的分区色，小屏也可以一键切换。
      const swatch = document.createElement('i');
      for (const color of option.colors) {
        const bar = document.createElement('b');
        bar.style.backgroundColor = color;
        swatch.append(bar);
      }
      button.append(swatch);
      button.onclick = () => {
        if (scene.liveryId(item.id) === option.id) return;
        scene.setLivery(item.id, option.id);
        syncPaint();
        if (holder === $('picker-livery')) {
          previewAircraft(item);
          if (state.selected === item) {
            updateMenuExhibit();
            showLiveries($('hangar-livery'), item);
          }
        }
      };
      holder.append(button);
    }
    syncPaint();
  }

  function choosePickerAircraft(item) {
    aircraftChoice = item;
    $('free-flight-aircraft-name').textContent = item.name;
    $('free-flight-aircraft-type').textContent = item.type + (item.role === 'drone' ? ' · 仅机外视角' : '');
    $('free-flight-code').textContent = item.code;
    showLiveries($('picker-livery'), item);
    $('free-flight-code').hidden = !item.code || item.code === item.name;
    $('free-flight-handling').textContent = item.handling.feel;
    renderAircraftStats($('free-flight-stats'), item, ['加速', '转向', '稳定性']);
    updatePickerAccess();
    previewAircraft(item);
  }

  function previewAircraft(item) {
    const image = $('free-flight-image');
    const status = $('free-flight-preview-status');
    image.hidden = true;
    image.removeAttribute('src');
    status.textContent = '正在载入机体…';
    clearTimeout(aircraftPreviewTimer);
    // 连续切换时合并预览请求，避免为每个经过的机型立即生成缩略图。
    aircraftPreviewTimer = setTimeout(() => {
      if (!aircraftPicker.open || item !== aircraftChoice) return;
      try {
        const preview = scene.thumbnail(item.id, { large: true });
        if (preview) {
          image.src = preview;
          image.hidden = false;
        }
      } catch { /* 无法生成预览时仍可选机和起飞。 */ }
      status.textContent = image.hidden ? '机体预览暂不可用' : '';
    }, 100);
  }

  function openAircraftPicker(mode, previous) {
    if (aircraftPicker.open || active() || !transitionStatus.hidden) return;
    aircraftPickerMode = mode;
    $('free-solo').hidden = mode !== 'freeFlight';
    $('free-solo-name').textContent = window.AirshowFreeFlight.names[soloChoice];
    $('aircraft-picker-mode').textContent = mode === 'exercise' ? '进入演习' : '自由飞行';
    $('free-flight-start').textContent = mode === 'exercise' ? '进入航线规划' : '开始自由飞行';
    if (!aircraftRosters) {
      const choices = aircraft.filter(item => item.playable).sort((a, b) =>
        Number(b.id === 'j10c') - Number(a.id === 'j10c') || Number(Boolean(community.lockFor(a.id))) - Number(Boolean(community.lockFor(b.id))));
      const training = [], flightOnly = [];
      const all = choices.map(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.freeAircraft = item.id;
        if (window.AirshowFreeCombat.loadout(item)) training.push(button);
        else {
          button.dataset.flightOnly = '';
          flightOnly.push(button);
        }
        const name = document.createElement('span');
        name.textContent = item.name;
        button.append(name, document.createElement('small'));
        return button;
      });
      aircraftRosters = { all, training: training.concat(flightOnly), eligible: training.length };
    }
    choosePickerAircraft(previous || (flyable() ? state.selected : catalog.get('j10c')));
    aircraftPicker.returnValue = '';
    aircraftPicker.showModal();
    stage.classList.add('free-flight-picker-open');
    aircraftPickerList.querySelector('[aria-pressed="true"]').focus();
  }
  function pickFreeFlight(previous) {
    // 从选机返回时原焦点已随弹窗关闭，先指定退出地图后应回到的入口。
    if (!aircraftPicker.open) $('menu-free-flight').focus({ preventScroll: true });
    window.AirshowFreeFlight.pick(soloChoice, null, (mode, map) => {
      soloChoice = mode;
      soloMap = map;
      // 从首页进入时先选地图和玩法，选机页改选则保留当前预览和焦点。
      if (!aircraftPicker.open) return openAircraftPicker('freeFlight', previous);
      $('free-solo-name').textContent = window.AirshowFreeFlight.names[mode];
      updatePickerAccess();
    }, soloMap, scene);
  }
  bind('menu-play', 'click', () => openAircraftPicker('exercise'));
  bind('menu-free-flight', 'click', () => pickFreeFlight());
  bind('free-solo', 'click', () => pickFreeFlight());
  bind('pause-solo', 'click', () => {
    const solo = state.session.solo;
    window.AirshowFreeFlight.pick(solo.snapshot().mode, state.session.aircraft, mode => {
      soloChoice = mode;
      solo.select(mode, state.flight.telemetry);
      pauseOrStart();
    }, null, scene);
  });
  bind('free-highlight', 'click', startReplay);
  aircraftPickerList.addEventListener('click', event => {
    const button = event.target.closest('button[data-free-aircraft]');
    if (button && button.dataset.freeAircraft !== aircraftChoice.id) choosePickerAircraft(catalog.get(button.dataset.freeAircraft));
  });
  aircraftPickerList.addEventListener('keydown', event => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const entries = Array.from(aircraftPickerList.children);
    const current = entries.indexOf(event.target.closest('button[data-free-aircraft]'));
    if (current < 0) return;
    event.preventDefault();
    const next = entries[clamp(current + step, 0, entries.length - 1)];
    if (next === entries[current]) return;
    next.focus();
    choosePickerAircraft(catalog.get(next.dataset.freeAircraft));
  });
  aircraftPicker.addEventListener('close', () => {
    if (aircraftPicker.open) return;
    stage.classList.remove('free-flight-picker-open');
    clearTimeout(aircraftPreviewTimer);
    if (aircraftPickerMode === 'freeFlight' && aircraftPicker.returnValue !== 'start' && state.home && transitionStatus.hidden) {
      pickFreeFlight(aircraftChoice);
      return;
    }
    if (state.home && transitionStatus.hidden) requestAnimationFrame(() => {
      if (state.home && !aircraftPicker.open && transitionStatus.hidden) {
        $(aircraftPickerMode === 'exercise' ? 'menu-play' : 'menu-free-flight').focus({ preventScroll: true });
      }
    });
  });
  window.addEventListener('airshow-rewards-change', () => {
    if (aircraftPicker.open) updatePickerAccess();
  });
  bind('free-flight-start', 'click', () => {
    if (!aircraftPicker.open || $('free-flight-start').disabled || !aircraftChoice?.playable || community.lockFor(aircraftChoice.id)) return;
    const item = aircraftChoice;
    aircraftPicker.close('start');
    if (aircraftPickerMode === 'exercise') {
      loadScene('正在准备航线…', () => {
        showHome(false);
        if (state.mode !== 'sandbox') setMode('sandbox');
        if (state.selected !== item) selectAircraft(item.id, true);
        openRoutePlanning();
      });
      return;
    }
    if (state.selected !== item) selectAircraft(item.id, true);
    if (state.mode !== 'sandbox') setMode('sandbox');
    showHome(false);
    begin({ freeFlight: true });
  });
  function focusHangarCategory() {
    (categoryPicker?.trigger || $('category')).focus({ preventScroll: true });
  }
  function enterHangar() {
    loadScene('正在打开机库…', () => {
      showHome(false);
      setDrawing(false);
      openHUD('options', false);
      state.inspecting = true;
      setView('plan');
      selectAircraft(state.selected.id);
      openHUD('hangar', true);
      focusHangarCategory();
    });
  }
  bind('menu-hangar', 'click', enterHangar);
  bind('menu-aircraft', 'click', enterHangar);
  bind('menu-challenges', 'click', () => {
    if (!checkFollowAccess('航展挑战')) return;
    loadScene('正在准备航展挑战…', () => {
      if (!setMode('challenge')) return;
      showHome(false);
      $('objective').focus({ preventScroll: true });
    });
  });
  bind('menu-rewards', 'click', () => community.open());
  bind('menu-rankings', 'click', () => {
    if (checkFollowAccess('航展排行榜')) window.AirshowRankings.open(state.preset);
  });
  window.addEventListener('airshow-rewards-change', () => {
    const articleId = $('encyclopedia-dialog').open && $('encyclopedia-index').querySelector('[aria-pressed="true"]')?.dataset.aircraft;
    renderCards();
    sync();
    if (articleId) renderEncyclopedia(catalog.get(articleId));
  });
  bind('menu-encyclopedia', 'click', openEncyclopedia);
  bind('route-encyclopedia', 'click', openEncyclopedia);
  bind('encyclopedia-index', 'click', event => {
    const button = event.target.closest('button[data-aircraft]');
    if (button) renderEncyclopedia(catalog.get(button.dataset.aircraft));
  });
  function openSettings() {
    if (state.phase === 'flying') pauseOrStart(false);
    closePauseMenu();
    if (pointerLockRequest) {
      releaseCockpitPointer();
      syncMouseLock();
    }
    $('settings-dialog').showModal();
  }
  bind('menu-settings', 'click', openSettings);
  bind('menu-return', 'click', () => showHome(true));
  bind('hangar-toggle', 'click', () => {
    if ($('hangar').hidden) enterHangar();
    else openHUD('hangar', false);
  });
  bind('pfd-toggle', 'click', () => {
    if (!flightToolbar.hidden) closePauseMenu();
    toggleHUD('pfd');
  });
  bind('options-toggle', 'click', event => {
    const opening = $('flight-options').hidden;
    if (opening && isDesktopManual() && state.phase === 'flying') pauseOrStart(false);
    openHUD('options', opening);
    if (opening) {
      clearMouseSteering();
      releaseCockpitPointer();
      syncMouseLock();
    }
    if (event.detail === 0 && !$('flight-options').hidden) {
      const target = active() ? ($('quick-view').hidden ? $('camera') : $('quick-view'))
        : $('flight-options').querySelector('[data-mode][aria-pressed="true"]');
      target?.focus({ preventScroll: true });
    }
  });
  bind('hangar-close', 'click', () => { openHUD('hangar', false); $('hangar-toggle').focus(); });
  bind('pfd-close', 'click', () => {
    openHUD('pfd', false);
    const target = active() ? ($('flight-options').hidden ? 'options-toggle' : 'pfd-toggle')
      : state.inspecting ? 'airframe-profile' : 'settings';
    $(target).focus({ preventScroll: true });
  });
  bind('airframe-profile', 'click', () => {
    openHUD('pfd', true);
    $('profile-label').scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  async function toggleFullscreen() {
    if (device.isMobile()) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      statusMessage('浏览器未允许进入全屏。');
    }
  }
  bind('fullscreen', 'click', toggleFullscreen);
  const quickView = () => setView(usesExternalViews()
    ? (state.view === 'follow' ? 'overview' : 'follow')
    : (state.view === 'cockpit' ? 'follow' : 'cockpit'));
  bind('quick-view', 'click', quickView);
  bindFlightButton('touch-camera', quickView);
  bind('look-center', 'click', () => resetCockpitLook(state.phase === 'paused'));
  function syncMouseLock() {
    const locked = document.pointerLockElement === canvas;
    const button = $('look-lock');
    const mouseFlight = isMouseFlight();
    const deck = $('flight-deck');
    deck.dataset.mouseFlight = String(mouseFlight);
    deck.dataset.mouseLocked = String(locked);
    button.hidden = !mouseFlight;
    button.disabled = !mouseFlight || !['paused', 'flying'].includes(state.phase) || Boolean(pointerLockRequest && !pointerLockRequest.slow);
    button.setAttribute('aria-pressed', String(locked));
    button.textContent = locked ? '解除锁定' : '锁定鼠标';
    $('look-hint').textContent = state.view === 'free' ? '左键拖动环绕 · 滚轮缩放'
      : device.isMobile() ? '拖动观察'
      : !mouseFlight ? `${pitchCaption()} · A/D 转向 · Esc 暂停菜单`
      : locked ? 'Esc 暂停菜单 · 空格原地暂停'
      : pointerLockFallback ? '移动光标操纵 · 回到画面中心回正'
      : pointerLockError ? '点击继续演习重试鼠标锁定' : '点击继续演习锁定鼠标';
    if (state.phase === 'paused' && isDesktopManual()) {
      let hint = '演习已暂停';
      if (mouseFlight) {
        if (pointerLockRequest) hint = pointerLockRequest.slow ? '等待鼠标锁定 · 点击继续演习重试' : '正在锁定鼠标…';
        else if (pointerLockFallback) hint = '当前环境不能锁定鼠标 · 用光标操纵';
        else if (pointerLockError) hint = '鼠标未锁定 · 点击继续演习重试';
      }
      $('stage-state').textContent = hint;
    }
  }

  function failMouseLock(request, error) {
    if (pointerLockRequest !== request) return;
    clearTimeout(request.timer);
    pointerLockRequest = null;
    pointerLockError = error?.name || 'PointerLockError';
    console.warn('鼠标锁定请求失败', pointerLockError, error?.message || '浏览器未允许锁定鼠标');
    // 平台内嵌页面拿不到锁定时改用光标操纵，不再把演习卡在暂停态。
    pointerLockFallback = true;
    if (state.phase === 'paused' && canMouseSteer()) {
      statusMessage('当前环境不能锁定鼠标，已切换为光标操纵。');
      resumeMouseFlight();
    } else $('start').focus({ preventScroll: true });
    syncMouseLock();
  }

  function requestMouseLock() {
    if (state.phase !== 'paused' || !canMouseSteer() || pointerLockRequest && !pointerLockRequest.slow || document.pointerLockElement) return;
    if (pointerLockRequest) clearTimeout(pointerLockRequest.timer);
    canvas.focus({ preventScroll: true });
    // 等待提示不撤销请求，浏览器稍晚授予锁定时仍可进入飞行。
    const request = { slow: false, timer: setTimeout(() => {
      if (pointerLockRequest !== request) return;
      request.slow = true;
      syncMouseLock();
      // 再等 3 秒仍拿不到锁定，就按环境不支持处理，避免演习一直停在暂停态。
      request.timer = setTimeout(() => {
        if (pointerLockRequest !== request) return;
        failMouseLock(request, { name: 'TimeoutError' });
      }, 3000);
    }, 5000) };
    pointerLockRequest = request;
    syncMouseLock();
    try {
      if (!canvas.requestPointerLock) return failMouseLock(request);
      request.promise = canvas.requestPointerLock();
      request.promise?.catch(error => failMouseLock(request, error));
    } catch (error) {
      failMouseLock(request, error);
    }
  }

  function resumeMouseFlight() {
    if (preparingScene) return;
    clearSteering();
    state.phase = 'flying';
    canvas.focus({ preventScroll: true });
    sync();
  }

  function pauseMouseFlight() {
    pauseOrStart();
    if (!$('pause-dialog').open) $('start').focus({ preventScroll: true });
  }

  bind('look-lock', 'click', () => {
    openHUD('options', false);
    if (document.pointerLockElement === canvas) pauseOrStart();
    else {
      closePauseMenu();
      requestMouseLock();
    }
  });
  bind('desktop-flight-controls', 'change', () => {
    releaseFlightInputs();
    resetCockpitLook(true);
    pointerLockError = '';
    pointerLockFallback = false;
    try { localStorage.setItem('airshow-desktop-flight-controls', desktopControls.value); } catch { /* 存储不可用时保留当前页的设置。 */ }
    syncViewHUD();
  });
  bind('invert-ws', 'change', () => {
    heldKeys.delete('w');
    heldKeys.delete('s');
    try { localStorage.setItem('airshow-invert-ws', String(invertWS.checked)); } catch { /* 存储不可用时保留当前页的设置。 */ }
    syncPitchGuide();
    syncMouseLock();
    if (isDesktopManual() && state.flight) statusMessage(manualFlightNotice(state.flight.telemetry));
  });
  syncPitchGuide();
  bind('mouse-view-enabled', 'change', () => {
    if (!mouseView.checked) {
      lockedLook = false;
      resetCockpitLook(true);
    }
    try { localStorage.setItem('airshow-mouse-view', String(mouseView.checked)); } catch { /* 存储不可用时保留当前页的设置。 */ }
    syncControlGuide();
  });
  function syncViewSensitivity() {
    scene.setViewSensitivity(Number($('view-sensitivity').value) / 100);
  }
  bind('view-sensitivity', 'input', syncViewSensitivity);
  syncViewSensitivity();
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      const request = pointerLockRequest;
      if (!request || state.phase !== 'paused' || !canMouseSteer() || document.hidden) {
        document.exitPointerLock?.();
      } else {
        clearTimeout(request.timer);
        pointerLockRequest = null;
        pointerLockError = '';
        pointerLockFallback = false;
        resumeMouseFlight();
      }
    } else if (state.phase === 'flying' && isMouseFlight() && !pointerLockFallback) {
      unlockedAt = performance.now();
      pauseMouseFlight();
    }
    syncMouseLock();
  });
  document.addEventListener('pointerlockerror', () => {
    if (pointerLockRequest && !pointerLockRequest.promise) failMouseLock(pointerLockRequest);
  });
  document.addEventListener('mousemove', event => {
    if (state.phase !== 'flying' || state.view === 'free' || !canMouseSteer()) return;
    if (document.pointerLockElement === canvas) {
      if (lockedLook) moveCockpitLook(event.movementX, event.movementY);
      else moveMouseSteering(event.movementX, event.movementY);
      return;
    }
    if (!pointerLockFallback || event.target !== canvas || cockpitAim.pointer) return;
    // 光标操纵：以画布中心为杆位原点，光标离中心的方向和距离就是压杆方向与幅度。
    const rect = canvas.getBoundingClientRect();
    const sensitivity = Number($('mouse-sensitivity').value) / 100;
    setMouseSteering(
      (event.clientX - rect.left - rect.width * .5) / Math.max(1, rect.width * .34) * sensitivity,
      (event.clientY - rect.top - rect.height * .5) / Math.max(1, rect.height * .34) * sensitivity);
  });
  canvas.addEventListener('mouseleave', () => { if (pointerLockFallback) setMouseSteering(0, 0); });
  // 只阻止浏览器的默认菜单和拖图，不拦截按住连发、摇杆捕获或设置长按说明。
  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.('button, #touch-flight, #pilot-hud, [role="slider"]') ||
        (event.target === canvas && (device.isMobile() || canLook()))) event.preventDefault();
  });
  document.addEventListener('dragstart', event => {
    if (event.target.closest?.('button, #touch-flight, #pilot-hud')) event.preventDefault();
  });
  function toggleGear() {
    if ($('gear-toggle').disabled || $('gear-toggle').hidden) return;
    state.gear = state.gear ? 0 : 1;
    state.flight.telemetry.gearTarget = state.gear;
    sync();
  }
  bind('gear-toggle', 'click', toggleGear);
  bindFlightButton('touch-gear', toggleGear);
  bind('gear-preview', 'click', () => {
    state.exhibitGear = !state.exhibitGear;
    scene.setInspectionGear?.(state.exhibitGear);
    sync();
  });
  bind('surface-preview', 'click', () => {
    state.previewSurfaces = !state.previewSurfaces;
    scene.previewControls?.(state.previewSurfaces);
    sync();
  });
  document.addEventListener('fullscreenchange', () => $('fullscreen').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement))));
  function bindFlightButton(id, action) {
    const button = $(id);
    let touch = null;
    // 次要触点也独立接收抬起事件，摇杆按住时仍可操作按钮。
    button.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || touch !== null || button.disabled) return;
      touch = event.pointerId;
      button.setPointerCapture(touch);
      event.preventDefault();
    });
    button.addEventListener('pointerup', event => {
      if (event.pointerId !== touch) return;
      touch = null;
      const rect = button.getBoundingClientRect();
      if (!button.disabled &&
          event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom) action();
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => { if (event.pointerId === touch) touch = null; });
    }
    button.addEventListener('click', event => {
      if (event.detail === 0 || (event.pointerType !== 'touch' && !event.sourceCapabilities?.firesTouchEvents)) action();
    });
  }

  bindFlightButton('touch-missile', () => { if (inCombat()) combatInput.missile = true; });
  // 独立记录开火触点，右手松开时不打断左手操纵。保留两帧之间的短按。
  const fireButton = $('touch-fire');
  function holdFire(event) {
    if (!inCombat() || !morePanel.hidden || event.button !== 0 || combatInput.pointer !== null) return;
    if (event.currentTarget === canvas && (event.pointerType !== 'mouse' || state.view === 'free')) return;
    event.preventDefault();
    combatInput.pointer = event.pointerId;
    combatInput.fire = true;
    if (event.currentTarget === fireButton) {
      fireButton.setPointerCapture(event.pointerId);
      fireButton.setAttribute('aria-pressed', 'true');
    }
  }
  function releaseFire(event) {
    if (event.pointerId !== combatInput.pointer) return;
    combatInput.pointer = null;
    fireButton.setAttribute('aria-pressed', 'false');
  }
  canvas.addEventListener('pointerdown', holdFire);
  fireButton.addEventListener('pointerdown', holdFire);
  fireButton.addEventListener('lostpointercapture', releaseFire);
  fireButton.addEventListener('click', event => { if (!event.detail && inCombat()) combatInput.fire = true; });
  window.addEventListener('pointerup', releaseFire);
  window.addEventListener('pointercancel', releaseFire);
  // 减速独占自己的触点，松手后不恢复之前锁定的加力。
  brakeButton.addEventListener('pointerdown', event => {
    if (event.button !== 0 || brakePointer !== null || !isManual() || state.phase !== 'flying') return;
    event.preventDefault();
    brakePointer = event.pointerId;
    brakeButton.setPointerCapture(brakePointer);
    brakeButton.setAttribute('aria-pressed', 'true');
    touchBoost = false;
    updateBoostButton();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    brakeButton.addEventListener(type, event => {
      if (event.pointerId !== brakePointer) return;
      brakePointer = null;
      brakeButton.setAttribute('aria-pressed', 'false');
    });
  }
  bindFlightButton('touch-boost', () => {
    if (brakePointer !== null) return;
    if (!device.isMobile() || !isManual() || state.phase !== 'flying') return;
    touchBoost = !touchBoost;
    updateBoostButton();
  });
  bindFlightButton('space-return', toggleReturn);
  bindFlightButton('touch-pause', () => {
    if (device.isMobile() && state.phase === 'flying') pauseOrStart();
  });

  function startTraining() {
    if (active()) return;
    if ($('settings-dialog').open) $('settings-dialog').close();
    if ($('report-dialog').open) $('report-dialog').close();
    showHome(false);
    setMode('sandbox');
    selectAircraft(community.lockFor('j20a') ? 'j10c' : 'j20a', true);
    setDrawing(false);
    const points = [-35, 0, 35].map(x => new THREE.Vector3(x, 16, 0));
    usePoints(points, { name: '起飞训练 · 三道航门' });
    setView('cockpit');
    begin({ training: true });
    canvas.focus({ preventScroll: true });
  }

  const smokePicker = document.createElement('input');
  smokePicker.type = 'color';
  smokePicker.hidden = true;
  $('flight-options').append(smokePicker);
  smokePicker.addEventListener('input', () => {
    customSmoke = smokePicker.value;
    try { localStorage.setItem('airshow-custom-smoke', customSmoke); } catch {}
    statusMessage('自定义彩烟 ' + customSmoke + ' 已选用。更改原下拉选项可恢复预设烟色。');
  });
  bind('smoke', 'change', () => {
    customSmoke = '';
    try { localStorage.removeItem('airshow-custom-smoke'); } catch {}
    focusFlightControls();
  });
  $('smoke').title = '彩烟颜色 · Shift+Y 自定义';
  $('menu-play').title = '进入演习 · Shift+T 或右键起飞训练';
  bind('menu-play', 'contextmenu', event => {
    event.preventDefault();
    // 手机长按也会发送 contextmenu，只有鼠标右键才进入训练。
    if (event.button === 2 && (event.pointerType ? event.pointerType === 'mouse' : !device.isMobile())
        && !event.sourceCapabilities?.firesTouchEvents) startTraining();
  });
  $('settings-title').title = 'Shift+T 起飞训练';
  $('report-plot').title = '按 R 或双击航迹图回放上一局';
  bind('touch-training', 'click', startTraining);
  bind('mobile-training', 'click', startTraining);
  bind('touch-replay', 'click', startReplay);
  bind('replay-play', 'click', () => { if (replay) pauseOrStart(); });
  function seekAtPointer(event) {
    const slider = event.currentTarget;
    const { x } = device.toLocalPoint(event.clientX, event.clientY, slider);
    replay.pendingTime = clamp(x / Math.max(1, slider.offsetWidth), 0, 1) * replay.duration;
  }
  bind('replay-seek', 'pointerdown', event => {
    if (!replay || event.button !== 0 || replay.scrubbing) return;
    replay.scrubbing = true;
    replay.seekPointer = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (device.isRotated()) {
      event.preventDefault();
      event.currentTarget.focus({ preventScroll: true });
      seekAtPointer(event);
    }
  });
  bind('replay-seek', 'pointermove', event => {
    if (device.isRotated() && replay?.seekPointer === event.pointerId) seekAtPointer(event);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    bind('replay-seek', event, pointer => {
      if (replay?.seekPointer !== pointer.pointerId) return;
      if (device.isRotated() && event === 'pointerup') seekAtPointer(pointer);
      replay.scrubbing = false;
      replay.seekPointer = null;
    });
  }
  bind('replay-seek', 'input', event => {
    // 拖动滑杆时一帧只重建一次已有尾烟，避免触点事件堆积。
    if (replay && !(device.isRotated() && replay.scrubbing)) replay.pendingTime = Number(event.currentTarget.value);
  });
  bind('replay-camera', 'change', event => { if (replay) setView(event.currentTarget.value); });
  bind('replay-exit', 'click', () => { if (replay) stopReplay(); });
  bind('replay-back', 'click', () => { if (replay) seekReplay(replay.time - 5); });
  bind('replay-forward', 'click', () => { if (replay) seekReplay(replay.time + 5); });
  bind('replay-rate', 'click', () => {
    if (!replay) return;
    replay.rate = (replay.rate + 1) % replayRates.length;
    showReplayStatus();
  });
  bind('report-plot', 'dblclick', startReplay);

  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!transitionStatus.hidden || !signalLoss.hidden) {
      if (event.key !== 'Escape') event.preventDefault();
      return;
    }
    const key = event.key.toLowerCase();
    const dialog = document.querySelector('dialog[open]');
    if (!event.repeat && key === 'r' && state.phase === 'finished' && (!dialog || dialog.id === 'report-dialog' || dialog.id === 'free-flight-result')) {
      startReplay();
      event.preventDefault();
      return;
    }
    if (!event.repeat && event.shiftKey && key === 't' && !active() && (!dialog || dialog.id === 'settings-dialog')) {
      startTraining();
      event.preventDefault();
      return;
    }
    if (dialog) return;
    // 展开的原生下拉菜单先关闭自己的列表，下一次 Esc 再返回上一级。
    if (key === 'escape' && CSS.supports('selector(select:open)') && event.target.closest?.('select:open')) return;
    if (replay && key === 'escape' && !$('flight-replay').hidden) {
      stopReplay();
      event.preventDefault();
      return;
    }
    if (!event.repeat && event.shiftKey && key === 'y' && !active() && !state.home && smokePicker.showPicker) {
      smokePicker.value = customSmoke || '#e5f0f2';
      smokePicker.showPicker();
      event.preventDefault();
      return;
    }
    // 表单聚焦时保留控件的输入键，Esc 仍交给当前界面的返回逻辑。
    if (key !== 'escape' && event.target.matches?.('input,select,textarea,[contenteditable]')) return;
    if (!event.repeat && event.shiftKey && key === 'g' && !active()) {
      assistEnabled = !assistEnabled;
      try { localStorage.setItem('airshow-pattern-assist', String(assistEnabled)); } catch {}
      statusMessage('涂鸦图案辅助：' + (assistEnabled ? '开启' : '关闭'));
      event.preventDefault();
      return;
    }
    // 浏览器先解锁时由解锁事件暂停，宿主转发 Escape 时页面也能主动暂停。
    if (key === 'escape' && document.pointerLockElement === canvas) {
      unlockedAt = performance.now();
      if (state.phase === 'flying') pauseMouseFlight();
      event.preventDefault();
      return;
    }
    if (key === 'escape' && performance.now() - unlockedAt < 200) return;
    if (key === 'escape' && flightToolbar.hidden && !flightOptions.hidden && document.pointerLockElement !== canvas && !cockpitAim.pointer) {
      openHUD('options', false);
      $('options-toggle').focus({ preventScroll: true });
      event.preventDefault();
      return;
    }
    if (key === ' ' && (state.phase === 'flying' || state.phase === 'paused')) {
      // 工具栏按钮也可能持有焦点，统一由飞行快捷键处理空格。
      event.preventDefault();
      if (!event.repeat) pauseOrStart(false);
      return;
    }
    if (key === ' ' && event.target.closest?.('button,summary')) return;
    if (replay) {
      if (key === 'arrowleft' || key === 'arrowright') seekReplay(replay.time + (key === 'arrowleft' ? -5 : 5));
      else if (event.repeat) return;
      else if (key === ' ') pauseOrStart();
      else if (key === 'r') stopReplay();
      else if (key === 'c') quickView();
      else if (key === 'o') setView('overview');
      else if (key === 'm') setView('cinematic');
      else if (key === '[' || key === ']') {
        replay.rate = clamp(replay.rate + (key === '[' ? -1 : 1), 0, replayRates.length - 1);
        showReplayStatus();
      } else return;
      event.preventDefault();
      return;
    }
    if (state.home) {
      const focused = event.target.closest?.('button,a');
      if (key === 'arrowup' || key === 'arrowdown') {
        highlightMenu(menuChoice + (key === 'arrowup' ? -1 : 1));
        menuButtons[menuChoice].focus();
      } else if (key === 'enter' && (!focused || menuButtons.includes(focused))) menuButtons[menuChoice].click();
      else if (key === 'f' && !event.repeat) toggleFullscreen();
      else return;
      event.preventDefault();
      return;
    }
    if (inCombat() && (key === 'j' || key === 'k')) {
      if (!event.repeat) {
        if (key === 'j') { heldKeys.add(key); combatInput.fire = true; }
        else combatInput.missile = true;
      }
      event.preventDefault();
      return;
    }
    if (!device.isMobile() && state.phase === 'flying' && isManual() && steeringKeys.has(key)) {
      // 开启返航时仍按住的旧按键，等松开再按才作为接管输入。
      event.preventDefault();
      if (state.flight.telemetry.returning) {
        if (event.repeat) return;
        state.flight.toggleReturn();
      }
      heldKeys.add(key);
      return;
    }
    if (event.repeat) return;
    if (key === 'r' && canReturn(state.flight?.telemetry)) toggleReturn();
    else if (canSwitchPilot() && key === 'p') togglePilot();
    else if (active() && key === 'c') quickView();
    else if (active() && key === 'g') toggleGear();
    else if (active() && key === 'v') resetCockpitLook(state.phase === 'paused');
    else if (key === 'h' && !active()) $('hangar-toggle').click();
    else if (key === 't') toggleHUD('pfd');
    else if (key === 'f') toggleFullscreen();
    else if (key === 'd' && !$('draw').disabled) $('draw').click();
    else if (key === 'escape') {
      const hadOverlay = Object.values(hudWindows).some(([id]) => !$(id).hidden);
      Object.keys(hudWindows).forEach(menu => openHUD(menu, false));
      if (state.drawing) setDrawing(false);
      else if (state.phase === 'flying') pauseOrStart();
      else if (state.phase === 'paused') showPauseMenu();
      else if (!active() && !hadOverlay) showHome(true);
    } else return;
    event.preventDefault();
  });
  document.addEventListener('keyup', event => {
    heldKeys.delete(event.key.toLowerCase());
  });
  function releaseFlightInputs() { clearSteering(); releaseCockpitPointer(); }
  window.addEventListener('blur', () => {
    if (state.phase === 'flying' && isDesktopManual()) pauseOrStart();
    else if (pointerLockRequest) clearSteering();
    else {
      releaseFlightInputs();
      syncMouseLock();
    }
  });
  function pauseInBackground() {
    releaseFlightInputs();
    if (state.phase === 'flying' || replay && !replay.paused) pauseOrStart();
    soundTick(replay?.telemetry || state.flight?.telemetry);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseInBackground();
    else lastFrame = performance.now();
  });
  window.addEventListener('pagehide', pauseInBackground);
  window.addEventListener('airshow-devicechange', event => {
    // 输入方式切换时暂停手飞，清除原布局的触点、加力和鼠标锁定。
    if (state.phase === 'flying' && isManual() && event.detail?.layoutChanged) pauseOrStart();
    else releaseFlightInputs();
    if (event.detail?.layoutChanged) resetCockpitLook(true);
    routeEditor.cancel();
    if (!touchEnabledOverridden) $('touch-enabled').checked = device.isMobile();
    updateSafeArea();
    sync();
  });
  bind('touch-enabled', 'change', () => { touchEnabledOverridden = true; sync(); });
  function focusFlightControls() {
    if (state.phase === 'flying') canvas.focus({ preventScroll: true });
  }
  bind('flight-weather', 'change', event => { setWeather(event.target.value); focusFlightControls(); });
  bind('settings-weather', 'change', event => setWeather(event.target.value));
  window.addEventListener('resize', updateSafeArea);
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
    if (!setMode(button.dataset.mode)) return;
    openHUD('options', false);
    if (state.mode === 'graffiti' && state.preset === 'pass') setDrawing(true);
    $(state.mode === 'sandbox' ? (canStartPlannedFlight() ? 'start' : 'draw') : 'objective').focus({ preventScroll: true });
  }));
  bind('category', 'change', () => { state.category = $('category').value; renderCards(); sync(); });
  bind('aircraft-list', 'click', event => {
    const button = event.target.closest('button[data-aircraft]');
    if (!button) return;
    setDrawing(false);
    state.inspecting = true;
    setView('plan');
    selectAircraft(button.dataset.aircraft);
    if (device.isCompact()) openHUD('hangar', false);
    if (state.route && flyable()) statusMessage('已切换展台。可沿现有航线开始演习。');
  });
  bind('pick', 'click', () => {
    if (!checkAircraftAccess()) return;
    loadScene('正在准备航线…', () => {
      openHUD('hangar', false);
      openRoutePlanning();
    });
  });
  bind('mobile-draw-cancel', 'click', () => setDrawing(false));
  bind('draw', 'click', event => {
    openHUD('hangar', false);
    if (device.isMobile()) openHUD('options', false);
    resetFinished();
    const fromTouch = event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents === true;
    setDrawing(!state.drawing, fromTouch);
    statusMessage('');
  });
  bind('preset-unlock', 'click', () => checkFollowAccess('预设航线'));
  bind('preset', 'change', event => {
    const id = event.target.value;
    event.target.value = state.preset;
    if (id && !event.target.disabled) usePreset(id);
  });
  bind('clear', 'click', () => {
    if (!state.drawing) setDrawing(true);
    usePoints([], { name: '' });
    statusMessage('航线已清空。拖动即可重画。');
  });
  bind('undo', 'click', () => {
    const saved = state.history.pop();
    if (saved) {
      if (saved.preset) setDrawing(false);
      else if (!saved.points.length) setDrawing(true);
      usePoints(saved.points, { name: saved.name, preset: saved.preset, undo: false });
    }
  });
  bind('objective', 'change', applyObjective);
  bind('camera', 'change', () => {
    if (state.drawing && $('camera').value !== 'plan') setDrawing(false);
    setView($('camera').value);
    focusFlightControls();
  });
  bind('reset-view', 'click', () => scene.resetCamera());
  bind('formation', 'change', sync);
  bind('pilot-toggle', 'click', togglePilot);
  bind('flight-hud-toggle', 'change', syncViewHUD);
  function finishFlight() {
    if (replay) return stopReplay();
    if (state.session?.freeFlight) {
      if (active()) showFreeFlightResult('自由飞行已结束', '已结束本次飞行。');
      return;
    }
    closePauseMenu();
    state.flight.stop();
    if (state.phase === 'paused') end(state.flight.telemetry);
  }
  bind('start', 'click', () => pauseOrStart());
  bind('stop', 'click', finishFlight);
  bind('pause-resume', 'click', () => pauseOrStart());
  bind('pause-camera', 'click', () => {
    closePauseMenu();
    openHUD('options', true);
    $('camera').focus({ preventScroll: true });
  });
  function openFlightSettings(event) {
    const trigger = event.currentTarget;
    const restorePause = $('pause-dialog').open;
    openSettings();
    if (!restorePause) return;
    // 关闭设置后恢复暂停菜单，并把焦点交还给设置按钮。
    $('settings-dialog').addEventListener('close', () => {
      showPauseMenu();
      if ($('pause-dialog').open) trigger.focus({ preventScroll: true });
    }, { once: true });
  }
  bind('pause-settings', 'click', openFlightSettings);
  bind('flight-settings', 'click', openFlightSettings);
  bind('flight-more', 'click', () => showFlightMore(morePanel.hidden));
  document.addEventListener('pointerdown', event => {
    if (!morePanel.hidden && !morePanel.contains(event.target) && !$('flight-more').contains(event.target)) showFlightMore(false);
  });
  // 暂停弹窗内也要先收起浮层，再把下一次 Esc 交给暂停菜单。
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || morePanel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    showFlightMore(false);
    $('flight-more').focus({ preventScroll: true });
  }, true);
  bind('pause-finish', 'click', finishFlight);
  function returnToMainMenu() {
    closePauseMenu();
    state.session?.solo?.hideBattle();
    if ($('free-flight-result').open) $('free-flight-result').close();
    if ($('report-dialog').open) $('report-dialog').close();
    releaseFlightInputs();
    state.phase = 'finished';
    resetFinished();
    state.session = null;
    state.report = null;
    setView('plan');
    showHome(true);
    sync();
    soundTick(null);
  }
  bind('pause-home', 'click', returnToMainMenu);
  bind('report-home', 'click', returnToMainMenu);
  bind('free-flight-home', 'click', returnToMainMenu);
  bind('free-flight-retry', 'click', () => {
    if (!$('free-flight-result').open || !state.session?.freeFlight) return;
    $('free-flight-result').close();
    resetFinished();
    begin({ freeFlight: true });
  });
  bind('free-flight-result', 'cancel', event => event.preventDefault());
  // 浏览器解锁用的同一次 Esc 不能穿透关闭刚出现的暂停菜单。
  bind('pause-dialog', 'cancel', event => event.preventDefault());
  bind('audio', 'click', () => {
    state.sound = !soundEnabled && enableAudio();
    soundEnabled = state.sound;
    try { localStorage.setItem('airshow-audio', String(soundEnabled)); } catch { /* 保留当前页的音效设置。 */ }
    $('audio').setAttribute('aria-pressed', String(state.sound));
    soundTick(replay?.telemetry || state.flight?.telemetry);
    statusMessage(state.sound ? '已开启音效。' : '已关闭音效。');
    if (state.sound) beep([670]);
  });
  bind('settings', 'click', openSettings);
  function updatePhysical() {
    scene.setPhysical?.($('physical-enabled').checked);
    routeMetrics();
  }
  bind('physical-enabled', 'change', updatePhysical);
  bind('depth', 'input', () => {
    state.depth = Number($('depth').value);
    $('depth-value').textContent = String(state.depth);
  });
  function updateRotation() {
    scene.setRotation?.($('rotation-enabled').checked && !reducedMotion.matches);
    scene.setMotionBlur?.($('blur-enabled').checked && !reducedMotion.matches);
  }
  bind('rotation-enabled', 'change', updateRotation);
  bind('blur-enabled', 'change', updateRotation);
  reducedMotion.addEventListener('change', updateRotation);
  function updateRetro() {
    const enabled = $('retro-enabled').checked;
    scene.setRetro(enabled);
    try { localStorage.setItem('airshow-retro-filter', String(enabled)); } catch { /* 仅应用于当前页面。 */ }
  }
  bind('retro-enabled', 'change', () => {
    updateRetro();
    updateMenuExhibit();
  });
  function syncQualityNote() {
    const quality = window.AirshowQuality;
    const note = $('quality-note');
    const label = quality.levels[quality.tier].label;
    const automatic = quality.auto ? '自动采用「' + label + '」画质。飞行持续掉帧时先缩短远景，再调整三维分辨率；必要时以 30 帧绘制，负载降低后逐步恢复。' : '';
    const pending = quality.renderTier !== loadedRenderTier
      ? '三维分辨率、视距、阴影和后期已切换。重新打开游戏后应用贴图、抗锯齿和完整的地景细节。' : '';
    const map = quality.tier === 'ultrahigh' ? '极高档按视野逐区加载机场、城区和海岸细节。' : '';
    note.textContent = automatic + map + pending;
    note.hidden = !note.textContent;
  }
  function updateQuality() {
    const level = window.AirshowQuality.set($('quality-level').value);
    scene.setQuality?.(level);
    syncQualityNote();
  }
  bind('quality-level', 'change', updateQuality);
  bind('route-files', 'click', () => {
    $('file-notice').textContent = '';
    $('save-route').disabled = $('share-route').disabled = !state.route;
    $('file-dialog').showModal();
  });
  bind('save-route', 'click', () => {
    const blob = new Blob([JSON.stringify(encodeRoute(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    exportFile(url, 'airshow-route.json');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('file-notice').textContent = '已导出航线。';
  });
  bind('load-route', 'click', () => $('route-input').click());
  bind('route-input', 'change', async () => {
    const file = $('route-input').files[0];
    $('route-input').value = '';
    if (!file) return;
    try {
      if (file.size > 100000) throw new Error('航线文件过大。');
      importRoute(JSON.parse(await file.text()));
      $('file-dialog').close();
      if (state.home) showHome(false);
    } catch (error) {
      $('file-notice').textContent = error instanceof SyntaxError ? '请选择有效的航线 JSON 文件。' : error.message;
    }
  });
  bind('share-route', 'click', async () => {
    const link = new URL(location.href);
    link.hash = 'route=' + btoa(JSON.stringify(encodeRoute()));
    try {
      await navigator.clipboard.writeText(link.href);
      $('file-notice').textContent = location.protocol === 'file:' ? '已复制航线链接。同一目录打开时可使用，也可分享 JSON 文件。' : '已复制航线链接。';
    } catch {
      $('file-notice').textContent = '浏览器未开放剪贴板，请使用保存 JSON 分享。';
    }
  });
  const closeReport = () => $('report-dialog').close();
  bind('retry', 'click', () => { closeReport(); begin({ training: state.session.training }); });
  bind('edit-report-route', 'click', () => { closeReport(); resetFinished(); setDrawing(true); });
  bind('change-report-plane', 'click', () => {
    closeReport();
    resetFinished();
    setDrawing(false);
    state.inspecting = true;
    setView('plan');
    selectAircraft(state.selected.id);
    openHUD('hangar', true);
    focusHangarCategory();
  });
  bind('return-sandbox', 'click', () => {
    closeReport();
    setMode('sandbox');
    setView('plan');
  });
  bind('capture-report', 'click', () => {
    if (state.report) exportFile(reportTools.image(state.report, canvas).toDataURL('image/png'), 'airshow-flight-report.png');
  });

  $('category').replaceChildren(...categories.map(item => option(item.id, item.label)));
  categoryPicker = window.createAirshowSelectPicker?.($('category'), $('category-picker'));
  $('catalog-count').textContent = aircraft.length + ' 型';
  $('checked').textContent = event.checked;
  $('checked').dateTime = event.checked;
  $('touch-enabled').checked = device.isMobile();
  for (const [id, preset] of Object.entries(presets)) $('preset').append(option(id, preset.label));
  routePicker = window.createAirshowSelectPicker?.($('preset'), $('route-picker'), () => {
    // 预设航线和飞行选项共用侧栏旁的位置。
    if (!$('flight-options').hidden) openHUD('options', false);
  });
  window.createAirshowMobileSelects(device);
  renderCards();
  selectAircraft(state.selected.id);
  updateRotation();
  try { $('retro-enabled').checked = localStorage.getItem('airshow-retro-filter') !== 'false'; } catch {}
  updateRetro();
  $('quality-level').value = window.AirshowQuality.level;
  scene.setQuality?.(window.AirshowQuality.level);
  syncQualityNote();
  updatePhysical();
  try { setWeather(localStorage.getItem('airshow-weather')); } catch { setWeather('clear'); }
  updateSafeArea();
  statusMessage('选择展机，或开始规划表演航线。');
  if (location.hash.startsWith('#route=')) {
    try {
      if (location.hash.length > 90000) throw new Error('链接过长');
      importRoute(JSON.parse(atob(location.hash.slice(7))));
    } catch {
      statusMessage('链接中的航线无法载入。');
    }
  } else showHome(true, false);
  requestAnimationFrame(animate);
  window.airshowGame = {
    stats() { return scene.renderStats?.() || []; },
    snapshot() {      const t = replay?.telemetry || state.flight?.telemetry;
      return {
        phase: state.phase, screen: state.home ? 'home' : 'flight', aircraft: state.selected.id, mode: state.session?.freeFlight ? 'freeFlight' : state.mode, view: state.view, drawing: state.drawing, manual: state.session?.controlManual, weather: state.weather,
        cockpitLook: scene.cockpitLook?.() || null,
        points: state.points.length, length: state.route?.length || 0, formation: state.session?.formation || 1,
        telemetry: t ? { speed: t.speed, g: t.g, altitude: t.altitude, progress: t.progress, time: t.time,
          returning: !!t.returning,
          blackHole: t.blackHole ? { center: t.blackHole.center.toArray(), radius: t.blackHole.radius, distance: t.holeDistance,
            gravity: t.gravity, swallowed: !!t.swallowed } : null,
          pilot: t.pilot, structure: t.structure, vision: t.vision, reason: t.reason, position: t.position.toArray(),
          afloat: Boolean(t.afloat), overWater: Boolean(t.overWater), heldSpeed: t.heldSpeed || 0,
          landingGrade: t.landingGrade, sinkRate: t.sinkRate,
          direction: t.direction.toArray(), quaternion: t.quaternion.toArray(), gatesVisited: t.gatesVisited,
          gatesTotal: t.gatesTotal, nextGateIndex: t.nextGateIndex, pathError: t.pathError, flightStage: t.flightStage, afterburner: t.afterburner,
          routeAssist: t.routeAssist, signedG: t.signedG, smokeActive: t.smokeActive,
          load: t.bodyG ? { longitudinal: -t.bodyG.z, lateral: t.bodyG.x, normal: t.bodyG.y, total: t.bodyG.length() } : null,
          visionGrey: t.visionGrey, visionRed: t.visionRed, visionBlack: t.visionBlack, overspeed: t.overspeed,
          overspeedLimit: t.overspeedLimit, speedLimit: t.speedLimit, buffet: t.buffet, loadWarning: t.loadWarning,
          acceleration: t.acceleration, verticalSpeed: t.verticalSpeed, groundSpeed: t.groundSpeed,
          groundDistance: t.groundDistance, flightPathDirection: t.flightPathDirection?.toArray() } : null,
        device: { layout: $('ui-layout').value, mobile: device.isMobile(), rotated: $('flight-deck').dataset.rotated === 'true',
          touchMode: $('flight-deck').dataset.touchMode, touchControls: !$('touch-flight').hidden },
        training: state.session?.training || false,
        solo: state.session?.solo?.snapshot() || null,
        map: state.session?.freeFlight ? state.session.map : null,
        controls: isManual() ? { ...state.flight?.input, boost: Boolean(state.flight?.boost), brake: Boolean(state.flight?.brake) } : null,
        replay: replay ? { time: replay.time, duration: replay.duration, rate: replayRates[replay.rate], paused: replay.paused,
          shot: state.view === 'cinematic' ? scene.cinematicReplayShot?.() || null : null } : null,
        report: state.report ? { grade: state.report.grade, stars: state.report.stars, points: state.report.points, best: state.report.best } : null,
        airframe: scene.airframeState?.(state.selected.id) || null,
        drawCalls: scene.renderer.info.render.calls,
        render: { triangles: scene.renderer.info.render.triangles, textures: scene.renderer.info.memory.textures,
          geometries: scene.renderer.info.memory.geometries, programs: scene.renderer.info.programs?.length || 0,
          shadows: scene.renderer.shadowMap.enabled },
        pace: scene.pace?.() || null
      };
    }
  };
})();

