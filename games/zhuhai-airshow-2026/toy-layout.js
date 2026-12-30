(() => {
  'use strict';

  const root = document.documentElement;
  const deck = document.getElementById('flight-deck');
  const sticks = ['flight-stick','flight-stick-right'].map(id => ({
    element: document.getElementById(id), pointer: null, x: 0, y: 0
  }));
  const mode = document.getElementById('touch-mode');
  const pitchMode = document.getElementById('touch-pitch');
  const stickLift = () => pitchMode.value === 'push' ? '上推' : '下拉';
  const stickSensitivity = document.getElementById('stick-sensitivity');
  const layout = document.getElementById('ui-layout');
  const automaticLayout = layout.options[0];
  const joystick = { pitch: 0, yaw: 0, roll: 0, rudder: 0 };
  const sides = ['top', 'right', 'bottom', 'left'];
  const coarse = matchMedia('(pointer: coarse)');
  const isEmbeddedOrPreview = window.top !== window || location.pathname.startsWith('/toy/preview/');
  const platform = navigator.userAgentData?.platform || navigator.platform || '';
  const touchPoints = navigator.maxTouchPoints || Number(root.dataset.airshowNativeTouchPoints) || 0;
  const mobileBrowser = /Android|HarmonyOS|OpenHarmony|iPhone|iPod|iPad/i.test(navigator.userAgent)
    || Boolean(navigator.userAgentData?.mobile)
    // iPad 的桌面网页模式会使用 Macintosh UA。
    || (/^Mac/i.test(platform) && touchPoints > 1);
  const scrollPanels = '.home-left, .preferences-pane, .touch-guide-content, .aircraft-list, .flight-body, #flight-options, #preset-list, #category-list, .encyclopedia-scroll, .community-scroll, .replay-console, .pause-menu, #mobile-select-options, #report-dialog, [data-prep="route"] .route-sidebar';

  let container = null;
  let signature = '';
  let rotated = false;
  let mobile = false;
  let compact = false;
  let resizePending = false;
  let scrollTouch = null;

  function updateLayout() {
    const screenWidth = root.clientWidth || innerWidth;
    const visual = window.visualViewport;
    const screenHeight = visual?.scale === 1 && visual.height ? Math.round(visual.height) : innerHeight;
    const viewportPortrait = screenHeight > screenWidth;
    const device = container?.deviceType;
    // 桌面的手机预览可能沿用鼠标指针，只有内嵌或预览页才用手机尺寸补充识别。
    const phonePreview = isEmbeddedOrPreview && Math.min(screenWidth, screenHeight) <= 500
      && Math.max(screenWidth, screenHeight) <= 1000;
    const detectedTouch = phonePreview || device === 'phone' || device === 'tablet'
      || (device !== 'desktop' && (mobileBrowser || coarse.matches && touchPoints > 0));
    const wasMobile = mobile;
    mobile = layout.value === 'touch' || (layout.value === 'auto' && detectedTouch);
    const automaticLabel = detectedTouch ? '自动识别 · 触控' : '自动识别 · 桌面';
    if (automaticLayout.textContent !== automaticLabel) automaticLayout.textContent = automaticLabel;
    const reportedWidth = Number(container?.viewport?.width);
    const reportedHeight = Number(container?.viewport?.height);
    // 启动和旋转期间，容器可能暂时报出占位尺寸或上一方向的尺寸。
    // 两轴至少覆盖当前网页的一半才用于裁切，否则沿用浏览器的可见范围。
    const hasContainerSize = reportedWidth >= screenWidth * .5 && reportedHeight >= screenHeight * .5
      && (reportedHeight > reportedWidth) === viewportPortrait;
    const width = mobile && hasContainerSize ? Math.min(screenWidth, reportedWidth) : screenWidth;
    const height = mobile && hasContainerSize ? Math.min(screenHeight, reportedHeight) : screenHeight;
    // 手机、平板和触控布局使用横屏舞台，竖屏时只旋转游戏页面。
    rotated = (mobile || detectedTouch) && viewportPortrait;
    const stageWidth = rotated ? height : width;
    const stageHeight = rotated ? width : height;
    compact = stageWidth <= 750;
    const short = stageHeight <= 500;

    root.dataset.airshowMobile = String(mobile);
    root.dataset.airshowTouchDevice = String(detectedTouch);
    root.dataset.airshowRotated = String(rotated);
    root.dataset.toyApp = String(Boolean(container));
    deck.dataset.device = mobile ? 'mobile' : 'desktop';
    deck.dataset.rotated = String(rotated);
    deck.dataset.short = String(mobile && short);
    root.style.setProperty('--airshow-stage-width', stageWidth + 'px');
    root.style.setProperty('--airshow-stage-height', stageHeight + 'px');
    // 安全区只接受边距。收到屏幕边界坐标或过期值时，不能把菜单可见高度挤到零。
    // 异常轴回退到 CSS 的系统安全区，另一轴仍保留容器提供的边距。
    const inset = {};
    for (const side of sides) inset[side] = Math.max(0, Number(container?.safeArea?.[side]) || 0);
    if (inset.left + inset.right > width * .5) inset.left = inset.right = 0;
    if (inset.top + inset.bottom > height * .5) inset.top = inset.bottom = 0;
    for (const side of sides) root.style.setProperty('--toy-raw-' + side, inset[side] + 'px');

    // 地址栏收放只改变可用高度，不中断正在操纵的触点。
    const next = [mobile, rotated, Boolean(container)].join('|');
    if (next === signature) return;
    signature = next;
    scrollTouch = null;
    resetFlightControls();
    window.dispatchEvent(new CustomEvent('airshow-devicechange', { detail: { layoutChanged: wasMobile !== mobile } }));
  }

  function queueLayout() {
    if (resizePending) return;
    resizePending = true;
    requestAnimationFrame(() => {
      resizePending = false;
      updateLayout();
    });
  }

  function toLocalPoint(clientX, clientY, element = deck) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    // 舞台顺时针旋转，命中区域由浏览器处理，手算坐标走逆变换。
    return rotated ? {
      x: (clientY - rect.top) * width / rect.height,
      y: (rect.right - clientX) * height / rect.width
    } : {
      x: (clientX - rect.left) * width / rect.width,
      y: (clientY - rect.top) * height / rect.height
    };
  }

  // 竖持时舞台和顶层设置框由 CSS 横置。按列表自身的纵轴滚动，横屏交还给浏览器。
  document.addEventListener('touchstart', event => {
    if (!rotated || scrollTouch || event.touches.length !== 1 || event.target.closest('input[type="range"], textarea')) return;
    let panel = event.target.closest(scrollPanels);
    while (panel && panel.scrollHeight <= panel.clientHeight + 1) panel = panel.parentElement.closest(scrollPanels);
    if (!panel) return;
    const touch = event.changedTouches[0];
    const { x, y } = toLocalPoint(touch.clientX, touch.clientY, panel);
    scrollTouch = { panel, id: touch.identifier, x, y, top: panel.scrollTop, dragging: false };
  }, { passive: true });
  document.addEventListener('touchmove', event => {
    if (!scrollTouch) return;
    const touch = Array.from(event.changedTouches).find(item => item.identifier === scrollTouch.id);
    if (!touch) return;
    const { panel } = scrollTouch;
    const { x, y } = toLocalPoint(touch.clientX, touch.clientY, panel);
    const delta = scrollTouch.y - y;
    if (!scrollTouch.dragging && (Math.abs(delta) < 7 || Math.abs(delta) < Math.abs(x - scrollTouch.x))) return;
    scrollTouch.dragging = true;
    if (event.cancelable) event.preventDefault();
    panel.scrollTop = scrollTouch.top + delta;
  }, { passive: false });
  function finishScrollTouch(event) {
    if (scrollTouch && Array.from(event.changedTouches).some(touch => touch.identifier === scrollTouch.id)) scrollTouch = null;
  }
  document.addEventListener('touchend', finishScrollTouch);
  document.addEventListener('touchcancel', finishScrollTouch);

  function setStick(stick, x, y) {
    const { element } = stick;
    const reach = element.offsetWidth * .26;
    stick.x = x;
    stick.y = y;
    element.style.setProperty('--stick-x', (x * reach) + 'px');
    element.style.setProperty('--stick-y', (y * reach) + 'px');
    const [left, right] = sticks;
    const advanced = mode.value === 'advanced';
    // 合并两杆后只反转俯仰，摇杆图形始终跟随手指，左杆打满时优先。
    const pitch = advanced ? left.y + right.y * .35 * (1 - Math.abs(left.y)) : left.y;
    joystick.pitch = pitchMode.value === 'push' ? -pitch : pitch;
    joystick.yaw = left.x;
    // 单杆在转弯时适当压坡，高级模式用右杆独立滚转。
    joystick.roll = advanced ? right.x : left.x * .32;
  }

  function handleStick(stick, event) {
    const { element } = stick;
    const point = toLocalPoint(event.clientX, event.clientY, element);
    const x = point.x / element.offsetWidth * 2 - 1;
    const y = point.y / element.offsetHeight * 2 - 1;
    const length = Math.hypot(x, y);
    // 仅改变死区和满舵之间的响应曲线。两轴共用径向增益，斜拉方向保持不变。
    const travel = Math.min(1, Math.max(0, (length - .09) / .63));
    const gain = travel ? Math.pow(travel, 100 / Number(stickSensitivity.value)) / length : 0;
    setStick(stick, x * gain, y * gain);
  }

  function resetStick(stick) {
    const { element, pointer } = stick;
    stick.pointer = null;
    if (pointer !== null && element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
    element.classList.remove('is-held');
    setStick(stick, 0, 0);
  }

  function resetFlightControls() {
    sticks.forEach(resetStick);
  }

  // 每支摇杆独立占用一个触点，松开一只手不会取消另一支摇杆输入。
  for (const stick of sticks) {
    const { element } = stick;
    element.addEventListener('pointerdown', event => {
      if (!mobile || event.button !== 0 || stick.pointer !== null || element.closest('[hidden]')) return;
      stick.pointer = event.pointerId;
      element.setPointerCapture(event.pointerId);
      element.classList.add('is-held');
      handleStick(stick, event);
      event.preventDefault();
    });
    element.addEventListener('pointermove', event => {
      if (stick.pointer === event.pointerId) handleStick(stick, event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      element.addEventListener(type, event => {
        if (stick.pointer === event.pointerId) resetStick(stick);
      });
    }
  }

  function updateMode() {
    const advanced = mode.value === 'advanced';
    deck.dataset.touchMode = advanced ? 'advanced' : 'coordinated';
    sticks[1].element.parentElement.hidden = !advanced;
    document.getElementById('guide-stick-lift').textContent = stickLift();
    const directions = pitchMode.value === 'push' ? '上推抬头、下拉低头' : '下拉抬头、上推低头';
    for (const label of document.querySelectorAll('[data-stick-pitch]')) label.textContent = directions;
    resetFlightControls();
  }

  try {
    if (localStorage.getItem('airshow-touch-mode') === 'advanced') mode.value = 'advanced';
    if (localStorage.getItem('airshow-touch-pitch') === 'push') pitchMode.value = 'push';
    const savedLayout = localStorage.getItem('airshow-ui-layout');
    if (savedLayout === 'desktop' || savedLayout === 'touch') layout.value = savedLayout;
  } catch { /* 内嵌页面可能禁用本地存储。 */ }
  for (const select of [mode, pitchMode]) select.addEventListener('change', () => {
    updateMode();
    try { localStorage.setItem('airshow-' + select.id, select.value); } catch { /* 仍对本次演习生效。 */ }
  });
  layout.addEventListener('change', () => {
    try { localStorage.setItem('airshow-ui-layout', layout.value); } catch { /* 仍对当前页面生效。 */ }
    updateLayout();
  });
  updateMode();

  window.AirshowDevice = Object.freeze({
    isMobile: () => mobile,
    isCompact: () => compact,
    isRotated: () => rotated,
    toLocalPoint,
    getFlightControls: () => joystick,
    stickLift,
    resetFlightControls
  });
  updateLayout();
  if (coarse.addEventListener) coarse.addEventListener('change', queueLayout);
  else coarse.addListener?.(queueLayout);
  window.addEventListener('resize', queueLayout);
  window.addEventListener('orientationchange', queueLayout);
  window.visualViewport?.addEventListener('resize', queueLayout);

  let sdkConnected = false;
  // 只读取 B 站容器状态，让外层保持原生界面。
  async function connectSDK() {
    const sdk = window.toy;
    if (sdkConnected || !sdk?.getContainerState) return;
    sdkConnected = true;
    let receivedPush = false;
    const accept = state => {
      if (!state?.safeArea || !state.viewport) return;
      receivedPush = true;
      container = state;
      updateLayout();
    };
    try {
      // 先订阅变化，初始读取和 App 推送冲突时保留较新的推送。
      if (sdk.onContainerChange && (!sdk.isSupport || await sdk.isSupport('onContainerChange'))) {
        const off = sdk.onContainerChange(accept);
        if (typeof off === 'function') window.addEventListener('pagehide', event => {
          if (!event.persisted) off();
        });
      }
    } catch { /* 普通浏览器仍使用网页布局。 */ }
    try {
      if (!receivedPush && (!sdk.isSupport || await sdk.isSupport('getContainerState'))) {
        const state = await sdk.getContainerState();
        if (!receivedPush) accept(state);
      }
    } catch { /* 不支持容器能力时保留浏览器识别。 */ }
  }

  document.getElementById('toy-sdk').addEventListener('load', connectSDK, { once: true });
  connectSDK();
})();
