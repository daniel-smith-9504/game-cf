(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const viewport = by('viewport');
  const stage = by('stage'), canvas = by('canvas'), stick = by('stick'), knob = stick.querySelector('i');
  // 可触摸的笔记本默认使用主指针布局，触摸屏幕时再开启摇杆。
  const primaryTouch = matchMedia('(pointer: coarse)');
  let input = null, stickID = null, lookID = null, lastX = 0, lastY = 0;
  let stickType = '', stickTouchID = null, stickRect = null;
  let thirdPerson = false, aiming = false, mouseDrag = false, heldLock = false;
  const playing = () => stage.dataset.screen === 'play';
  const layout = window.createGardenTouchLayout(stage, (saved, text) => input?.('touch_layout',saved,text));
  let rightStick = false;
  function fitTouchControls() {
    layout.apply();
    stickRect = null;
    rightStick = layout.custom && stick.offsetLeft + stick.offsetWidth/2 > by('touch-controls').clientWidth/2;
  }
  const embedded = window.self !== window.top;
  const toyGated = !!toyHost() || typeof window.toy?.getAuthorRelation === 'function';
  let container = null;
  // A phone preview on the creator page inherits the desktop's mouse and UA.
  // Measure the frame itself, never the monitor or the parent page.
  const phonePreview = () => (embedded || (toyGated && innerHeight > innerWidth)) &&
    Math.min(innerWidth, innerHeight) <= 540 && Math.max(innerWidth, innerHeight) <= 1100 &&
    Math.max(innerWidth, innerHeight) >= Math.min(innerWidth, innerHeight) * 1.35;
  const mobileDevice = () => container?.deviceType === 'phone' || container?.deviceType === 'tablet' ||
    primaryTouch.matches || navigator.userAgentData?.mobile === true ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const mobile = () => phonePreview() || mobileDevice();
  // A narrow embedded PC window can use compact HUD dimensions. Its input
  // preferences still belong to the keyboard, regardless of window size.
  const editTouch = () => !['pc','desktop'].includes(container?.deviceType) && mobileDevice();
  let touchInput = false;
  const touch = () => mobile() || touchInput;
  window.addEventListener('pointerdown', event => {
    // A new primary touch starts a new gesture, even after an interrupted WebView.
    if (stickType === 'touch' && event.pointerType === 'touch' && event.isPrimary) releaseStick();
    if (mobile() || stage.hasAttribute('data-edit-touch') || event.pointerType === 'pen') return;
    const next = event.pointerType === 'touch';
    if (next !== touchInput) {
      touchInput = next;
      resize();
    }
  }, true);
  let rotated = false;
  let safeArea = {left:0, top:0, right:0, bottom:0};
  // Decide locally while the game downloads. Don't allocate another GL context,
  // run a synthetic benchmark or count a slow download as a slow device.
  let retryLight = false;
  const retryKey = 'garden.lightBoot';
  try {
    retryLight = sessionStorage.getItem(retryKey) === '1';
    sessionStorage.removeItem(retryKey);
  } catch (_) {} // Storage is optional in an embedded Toy.
  const memory = Number(navigator.deviceMemory) || 0;
  const cores = Number(navigator.hardwareConcurrency) || 0;
  const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const shortSide = Math.min(screen.width, screen.height);
  const longSide = Math.max(screen.width, screen.height);
  function initialPhoneQuality() {
    if (retryLight || memory && memory <= 2) return 0;
    // WebKit can report very few cores even on a recent iPhone.
    if (appleTouch) {
      if (longSide <= 667 && cores && cores <= 2) return 0;
      if (longSide <= 736 || shortSide <= 375 && cores && cores <= 4) return 1;
      return 2;
    }
    if (cores && cores <= 2 || cores && cores <= 4 && memory && memory <= 4) return 0;
    if (memory && memory <= 4 || cores && cores <= 6) return 1;
    return 2;
  }
  let phoneQuality = initialPhoneQuality();
  let quality = mobile() ? phoneQuality : 1;
  // Sample visible frames only, during work that would have happened anyway.
  // Ignore isolated stalls and changes of foreground / background.
  const samples = [];
  let lastSample = 0;
  function sampleBoot(now) {
    if (input || stage.dataset.screen !== 'loading' || !phoneQuality) return;
    const interval = now - lastSample;
    if (lastSample && !document.hidden && interval > 0 && interval < 200) samples.push(interval);
    lastSample = document.hidden ? 0 : now;
    if (samples.length < 24) {
      requestAnimationFrame(sampleBoot);
      return;
    }
    const median = samples.sort((a,b) => a-b)[12];
    const limit = median >= 70 ? 0 : median >= 42 ? 1 : 2;
    if (limit < phoneQuality) {
      phoneQuality = limit;
      if (mobile()) {
        quality = phoneQuality;
        resize();
      }
    }
  }
  if (mobile()) requestAnimationFrame(sampleBoot);
  const mobilePixels = [335000, 470000, 1650000];
  const desktopPixels = [1100000, 1800000, 3200000];
  function canvasMode(name) {
    if (name === 'result' || name === 'paused') return 'overlay';
    return ['loading', 'menu', 'wardrobe', 'settings'].includes(name) ? 'menu' : 'game';
  }
  // Inverse of the stage's clockwise quarter turn. Use the same axes for the
  // Godot canvas, the DOM joystick and relative camera movement.
  function axes(x, y) {
    return rotated ? [y, -x] : [x, y];
  }
  function rotatedCanvasPosition(event, rect) {
    const [x, y] = axes(event.clientX - rect.right, event.clientY - rect.top);
    return [x * canvas.width / rect.height, y * canvas.height / rect.width];
  }
  function resize() {
    stickRect = null;
    const portrait = innerHeight > innerWidth;
    // Safe areas are in the host's physical axes, before our CSS quarter turn.
    // Ignore stale portrait insets while the native view rotates.
    const current = !container?.orientation || container.orientation === (portrait ? 'portrait' : 'landscape');
    const safe = current && container?.safeArea;
    // The desktop preview can draw simulated system bars inside the frame.
    const reserve = portrait && embedded && phonePreview() && !mobileDevice() && toyGated && !safe
      ? Math.min(96, innerHeight * .11) : 0;
    const style = document.documentElement.style;
    for (const side of ['top','right','bottom','left']) {
      // A reported zero is meaningful in non-immersive mode. The host may
      // already have removed system bars from the viewport.
      const value = safe?.[side] ?? (reserve && (side === 'top' || side === 'bottom') ? reserve : null);
      if (value == null) style.removeProperty('--toy-' + side);
      else style.setProperty('--toy-' + side, Math.max(0, Number(value) || 0) + 'px');
    }
    const width = viewport.clientWidth, height = viewport.clientHeight;
    if (!width || !height) return;
    const turn = height > width && mobile();
    if (turn !== rotated) {
      stopControls();
      rotated = turn;
      viewport.toggleAttribute('data-rotated', rotated);
      canvas.gardenInputPosition = rotated ? rotatedCanvasPosition : null;
    }
    const w = rotated ? height : width, h = rotated ? width : height;
    // In a clockwise stage its logical left edge is the phone's physical top.
    // Use CSS pixels for the DOM and fractions for Godot's scaled canvas.
    const css = getComputedStyle(viewport);
    const physical = [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(parseFloat);
    const [left, top, right, bottom] = rotated ? physical : [physical[3], ...physical.slice(0,3)];
    safeArea = {left:left/w, top:top/h, right:right/w, bottom:bottom/h};
    stage.style.setProperty('--ui-insets', [top,right,bottom,left].map(n => n + 'px').join(' '));
    stage.style.setProperty('--ui-top', top + 'px');
    stage.style.setProperty('--ui-right', right + 'px');
    stage.style.width = rotated ? w + 'px' : '';
    stage.style.height = rotated ? h + 'px' : '';
    stage.dataset.touch = String(touch());
    if (!editTouch() && layout.cancel()) input?.('touch_layout',false,'');
    // The arena stays visible behind the pause and result cards. Keep their
    // text sharper than gameplay without redrawing the scene at full menu size.
    const mode = canvasMode(stage.dataset.screen);
    const menu = mode !== 'game';
    const phone = touch();
    const overlay = mode === 'overlay' && phone && quality < 2;
    // Limit the first drawing buffer too. A smaller gameplay canvas alone
    // doesn't help if the phone runs out of memory before the first menu.
    const uiTier = phoneQuality;
    const maxPixels = overlay ? 720000 : menu ? (phone ? [530000,920000,1680000][uiTier] : 1800000) :
      (phone ? mobilePixels : desktopPixels)[quality];
    const cap = overlay ? 1.4 : menu ? (phone ? [1.25,1.65,2][uiTier] : 1.5) : (phone ? [.92, 1.16, 2] : [.85, 1.5, 2])[quality];
    stage.toggleAttribute('data-light-boot',phone && phoneQuality < 2);
    const screenDpr = !menu && quality === 2 ? Math.max(1.25,devicePixelRatio || 1) : devicePixelRatio || 1;
    const density = Math.min(screenDpr, cap, Math.sqrt(maxPixels / (w*h)));
    const px = Math.max(1,Math.round(w*density)), py = Math.max(1,Math.round(h*density));
    if (canvas.width !== px) canvas.width = px;
    if (canvas.height !== py) canvas.height = py;
    window.GardenWebHud?.resize(w, h);
    fitTouchControls();
    if (input) input('layout');
  }
  function releaseStick() {
    stickID = null;
    stickType = '';
    stickTouchID = stickRect = null;
    stick.classList.remove('held','moving');
    stick.style.removeProperty('--heading');
    knob.style.transform = '';
    if (input) input('move',0,0);
  }
  function focusAim(active) {
    if (active === aiming) return;
    aiming = active;
    by('aim').querySelector('span').textContent = active ? '取消' : '瞄准';
    by('aim').setAttribute('aria-pressed', String(active));
    if (thirdPerson && input) input('focus', active);
  }
  function stopControls() {
    releaseStick();
    by('plant').classList.remove('held');
    lookID = null;
    mouseDrag = false;
    focusAim(false);
  }
  function pauseGame() { stopControls(); if (input && (playing() || stage.dataset.screen === 'outro')) input('pause'); }
  function captureMouse() {
    if (document.pointerLockElement || !canvas.requestPointerLock) return;
    // Toy 跨域嵌入时 frameElement 为空，仍可在点击时由浏览器判断锁定权限。
    const frame = window.frameElement;
    if (frame?.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')) return;
    try { canvas.requestPointerLock()?.catch?.(()=>{}); } catch (_) {}
  }
  function releaseMouse() {
    // 主动释放时不要把异步到达的 pointerlockchange 当成玩家按 Esc。
    heldLock = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  let sdkScript;
  function toyHost() {
    // Published games run on bilibilitoy.com inside a no-referrer iframe.
    const bili = /(^|\.)(bilibilitoy\.com|bilibili\.com|bilivideo\.com|hdslb\.com)$/i;
    return bili.test(location.hostname) || (document.referrer && bili.test(new URL(document.referrer).hostname));
  }
  function loadToySdk() {
    if (sdkScript) return;
    sdkScript = document.createElement('script');
    sdkScript.src = '_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
    sdkScript.async = true;
    sdkScript.onload = () => {
      useToyContainer();
      window.dispatchEvent(new Event('toy-sdk-ready'));
    };
    sdkScript.onerror = () => { sdkScript.remove(); sdkScript = null; window.dispatchEvent(new Event('toy-sdk-ready')); };
    document.head.appendChild(sdkScript);
  }
  async function getToySdk() {
    if (!window.toy && toyHost()) {
      loadToySdk();
      await new Promise(resolve => {
        const ready = () => { clearTimeout(timer); window.removeEventListener('toy-sdk-ready', ready); resolve(); };
        const timer = setTimeout(ready, 2500);
        window.addEventListener('toy-sdk-ready', ready, { once: true });
      });
    }
    return window.toy;
  }
  function useToyContainer() {
    const sdk = window.toy;
    if (!sdk) return;
    let requested = false;
    async function requestLandscape() {
      if (requested || !mobile() || !sdk.setContainerMode) return;
      requested = true;
      try {
        if (sdk.isSupport && !await sdk.isSupport('setContainerMode')) return;
        // Phones need both settings in one request. Only resize / container
        // notifications determine the actual layout, never this promise.
        await sdk.setContainerMode({orientation:'landscape', immersive:true});
      } catch { /* Older containers keep the rotated canvas. */ }
    }
    const update = state => {
      if (!state) return;
      container = state;
      resize();
      requestLandscape();
    };
    // Preview and older hosts can expose the SDK but reject native operations.
    // Layout and touch mapping follow actual viewport size even if the request fails.
    try { sdk.onContainerChange?.(update); } catch {}
    if (sdk.getContainerState) {
      Promise.resolve().then(() => sdk.getContainerState()).then(state => {
        if (!container) update(state);
      }).catch(() => {});
    }
    requestLandscape();
  }
  const access = toyGated && window.createGardenAccess?.(getToySdk, (...args) => input?.('toy_access', ...args));
  const wardrobeKey = 'token_garden_wardrobe_v1';
  const wardrobeDeadline = 8000;
  let wardrobeWrite = null;
  let wardrobeSdk = null;
  let wardrobeRetryAfter = 0;
  function withWardrobeDeadline(work) {
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Wardrobe sync timeout')), wardrobeDeadline);
    });
    return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
  }
  async function wardrobeCloudRequest(operation, payload, callback) {
    await Promise.resolve();
    let status = 'error', value = '';
    try {
      const hostedOnBili = toyHost();
      // The SDK script is asynchronous. Keep local HTTP previews independent of the CDN.
      const sdk = await getToySdk();
      if (typeof sdk?.getCloudStorage !== 'function' || typeof sdk?.setCloudStorage !== 'function' || typeof sdk?.isSupport !== 'function') {
        status = !sdk && hostedOnBili ? 'error' : 'local';
      } else if (Date.now() < wardrobeRetryAfter) {
        status = 'limited';
      } else {
        if (sdk !== wardrobeSdk) {
          const supported = await withWardrobeDeadline(Promise.all([
            sdk.isSupport('getCloudStorage'), sdk.isSupport('setCloudStorage')
          ]));
          if (supported.every(Boolean)) wardrobeSdk = sdk;
        }
        if (sdk !== wardrobeSdk) status = 'local';
        else if (operation === 'read') {
          const storage = await withWardrobeDeadline(sdk.getCloudStorage([wardrobeKey]));
          if (!storage || typeof storage !== 'object' || Array.isArray(storage)) throw new Error('Invalid cloud storage response');
          if (Object.prototype.hasOwnProperty.call(storage, wardrobeKey)) {
            if (typeof storage[wardrobeKey] !== 'string') throw new Error('Invalid wardrobe value');
            value = storage[wardrobeKey];
            status = 'ok';
          } else status = 'empty';
        } else if (operation === 'write' && !wardrobeWrite && new TextEncoder().encode(payload).length <= 1024) {
          wardrobeWrite = Promise.resolve().then(() => sdk.setCloudStorage({ [wardrobeKey]: payload }))
            .finally(() => { wardrobeWrite = null; });
          await withWardrobeDeadline(wardrobeWrite);
          status = 'ok';
        }
      }
    } catch (error) {
      if (Number(error?.code) === 307044) {
        wardrobeRetryAfter = Date.now() + 5000;
        status = 'limited';
      } else if (Number(error?.code) === -101 || ['unauthorized', 'not_login', 'not_logged_in', 'login_required'].includes(error?.type)
        || /未登录|请先登录/.test(error?.message ?? '')) status = 'guest';
    }
    callback(status, value);
  }
  // Album tracks are local files in the same Toy release. Keep the lobby
  // playing on a slow connection and never hold up entering a match.
  async function loadMusic(track, callback) {
    const asset = gameConfig.gardenTracks?.[track];
    let data = null;
    for (let attempt = 0; asset && attempt < 2; ++attempt) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);
      try {
        const response = await fetch(asset.url, {
          signal: controller.signal, cache: attempt ? 'reload' : 'default'
        });
        if (!response.ok) continue;
        const bytes = await response.arrayBuffer();
        // A CDN error page or a truncated response is not an Ogg stream.
        if (bytes.byteLength === asset.bytes && new DataView(bytes).getUint32(0) === 0x4f676753) {
          data = bytes;
          break;
        }
      } catch (_) {
        // Retry once. The next match can request the song again on failure.
      } finally {
        clearTimeout(timeout);
      }
    }
    if (input) callback(track, data);
  }
  window.TokenGardenHost = {
    loadMusic,
    get hud() { return window.GardenWebHud || null; },
    hudReady() { input?.('hud_ready'); },
    wardrobeCloudRequest,
    toyGated,
    onlineRooms: location.origin === 'https://www.bilibilitoy.com',
    showUnlock(target) {
      if (access) access.show(target);
      else window.open('https://space.bilibili.com/508370718', '_blank', 'noopener,noreferrer');
    },
    copyRoomNumber(number) {
      if (!/^\d{6}$/.test(number)) return false;
      const field = document.createElement('textarea');
      field.value = number;
      field.readOnly = true;
      field.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(field);
      try {
        field.select();
        return document.execCommand('copy');
      } catch {
        return false;
      } finally {
        field.remove();
        canvas.focus({preventScroll:true});
      }
    },
    setQuality(level) {
      if (![0,1,2].includes(level) || quality === level) return;
      quality = level;
      if (canvasMode(stage.dataset.screen) !== 'menu') requestAnimationFrame(resize);
    },
    get sharedRound() { return new URLSearchParams(location.search).get('round') || ''; },
    async shareRound(round, text) {
      // Limit the share to this Toy. No login, inventory or access data travels
      // in a link, and the receiving game only uses the fields for display.
      const path = 'index.html?round=' + encodeURIComponent(round);
      const url = 'https://www.bilibili.com/toy/AiPoptang/' + path;
      const done = status => input?.('share', round, status);
      const sdk = window.toy;
      try {
        if (sdk?.share && await sdk.isSupport?.('share')) {
          await sdk.share({path});
          return done('opened');
        }
      } catch (e) {
        if (e?.type !== 'unsupported' && e?.type !== 'invalid_param') {
          return done(/cancel|abort/i.test(e?.type || e?.name) ? 'cancel' : 'error');
        }
      }
      if (navigator.share) {
        try {
          await navigator.share({title:document.title, text, url});
          return done('opened');
        } catch (e) {
          if (e?.name === 'AbortError') return done('cancel');
        }
      }
      try {
        await navigator.clipboard.writeText(text + '\n' + url);
        done('copied');
      } catch {
        // Non-secure previews and embedded browsers can block Clipboard API.
        window.prompt('复制战绩链接发给好友', url);
        done('manual');
      }
    },
    get touch() { return touch(); },
    get safeArea() { return safeArea; },
    restoreTouchLayout(text) { layout.restore(text); },
    get touchLayoutAvailable() { return editTouch(); },
    openTouchLayout() { return editTouch() && layout.open(); },
    cancelTouchLayout() { return layout.cancel(); },
    // Read the actual play controls only when entering or resizing the board.
    // Layout offsets stay in landscape coordinates even in a rotated Toy frame.
    get boardControls() {
      const view = by('view-mode'), controls = by('touch-controls'), plant = by('plant');
      if (!view.offsetWidth || !stage.clientWidth || !stage.clientHeight) return null;
      const w = stage.clientWidth;
      if (layout.custom) {
        // Handle either thumb on either side. A deliberately central control
        // must not collapse the playable board or turn it into a narrow strip.
        const h = stage.clientHeight, space = controls.clientWidth;
        let left = 0, right = space, actions = w*(1-safeArea.right), header = h*safeArea.top;
        for (const el of [stick,plant]) {
          const x = el.offsetLeft, end = x + el.offsetWidth;
          if (x+end < space) left = Math.max(left,Math.min(end,space*.29));
          else right = Math.min(right,Math.max(x,space*.71));
        }
        for (const el of [view,by('pause')]) {
          if (el.offsetTop > h*.22 || el.offsetLeft < w*.55) continue;
          actions = Math.min(actions,el.offsetLeft);
          header = Math.max(header,Math.min(el.offsetTop+el.offsetHeight,h*.26));
        }
        return {left:(controls.offsetLeft+left)/w, right:(controls.offsetLeft+right)/w,
          actions:actions/w, header:header/h};
      }
      return {
        left: stick.offsetWidth ? (controls.offsetLeft + stick.offsetLeft + stick.offsetWidth) / w : safeArea.left,
        right: plant.offsetWidth ? (controls.offsetLeft + plant.offsetLeft) / w : 1 - safeArea.right,
        actions: view.offsetLeft / w,
        header: (view.offsetTop + view.offsetHeight) / stage.clientHeight
      };
    },
    get headerLeftRatio() {
      if (!toyGated || !mobile() || !stage.clientWidth) return 0;
      // Toy's close control overlaps the first 44 CSS pixels. The physical
      // top inset already contributes to the left edge after a clockwise turn.
      const width = stage.clientWidth;
      const usable = width * (1 - safeArea.left - safeArea.right);
      return usable > 0 ? Math.max(0, 56 - width * safeArea.left) / usable : 0;
    },
    get mobileRendering() { return mobile(); },
    get defaultQuality() { return mobile() ? phoneQuality : 1; },
    get dragLook() { return document.pointerLockElement!==canvas; },
    attach(handler, behind) {
      input = handler; thirdPerson = !!behind;
      stage.dataset.view = thirdPerson ? 'third' : 'first';
    },
    setShortcuts(label, view, pause, place, aim) {
      by('view-mode').querySelector('kbd').textContent = label;
      for (const [id, keys] of [['view-mode',view], ['pause',pause], ['plant',place], ['aim',aim]]) {
        if (keys) by(id).setAttribute('aria-keyshortcuts', keys);
        else by(id).removeAttribute('aria-keyshortcuts');
      }
    },
    // 只在引擎完成切换后更新操作区，教学期间保留指定的越肩操作。
    setView(view, lesson) {
      thirdPerson = view === 'third';
      aiming = mouseDrag = false;
      lookID = null;
      by('aim').setAttribute('aria-pressed', 'false');
      by('aim').querySelector('span').textContent = '瞄准';
      stage.dataset.view = view;
      const name = { third:'第三人称', first:'第一人称', flat:'经典平面' }[view];
      const button = by('view-mode');
      button.hidden = lesson;
      button.querySelector('span').textContent = name;
      button.setAttribute('aria-label', name + '，切换视角');
      by('announcement').textContent = name;
      if (view === 'flat') releaseMouse();
      fitTouchControls();
    },
    detach() { input = null; layout.cancel(); stopControls(); releaseMouse(); },
    setLessonCue(control) { stage.dataset.lesson = control; },
    prepareLesson(step, total) {
      if (stage.dataset.screen === 'error') return;
      if (!step) {
        stopControls();
        stage.dataset.screen = 'practice';
        by('boot').hidden = false;
        by('retry').hidden = true;
        by('load-text').textContent = '正在准备练习花园…';
        requestAnimationFrame(resize);
      }
      by('progress').value = Math.round(step * 100 / total);
    },
    setScreen(name,text) {
      if (stage.dataset.screen === 'error') return;
      if (name !== 'settings') layout.cancel();
      delete stage.dataset.lesson;
      const previous = stage.dataset.screen;
      stage.dataset.screen = name;
      // Wait until Godot has finished the screen-change callback before layout.
      if (canvasMode(previous) !== canvasMode(name)) requestAnimationFrame(resize);
      if (access && name === 'menu' && previous !== name) access.refresh();
      by('announcement').textContent = text;
      by('boot').hidden = true;
      stopControls();
      fitTouchControls();
      // Leave the HUD clickable until the player next engages the playfield.
      if (name === 'play' || name === 'paused' || name === 'result') canvas.focus({preventScroll:true});
      if (name !== 'play') releaseMouse();
    },
    fail(text) {
      layout.cancel();
      stage.dataset.screen = 'error'; stopControls(); releaseMouse();
      by('boot').hidden = false; by('load-text').textContent = text;
      by('progress').hidden = true; by('retry').hidden = false;
    }
  };
  by('retry').onclick = () => {
    if (mobile()) {
      try { sessionStorage.setItem(retryKey, '1'); } catch (_) {}
    }
    location.reload();
  };
  new ResizeObserver(resize).observe(viewport);

  if (primaryTouch.addEventListener) primaryTouch.addEventListener('change',resize);
  else primaryTouch.addListener(resize);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',() => { if (document.hidden) pauseGame(); });
  window.addEventListener('blur',pauseGame);
  window.addEventListener('pagehide',stopControls);
  resize();
  if (window.toy) useToyContainer();
  else if (toyGated) loadToySdk();
  function moveStick(event) {
    if (!stickRect) stickRect = stick.getBoundingClientRect();
    const r = stickRect, radius = r.width*.37;
    if (!radius) return releaseStick();
    let [x, y] = axes((event.clientX-r.left-r.width/2)/radius, (event.clientY-r.top-r.height/2)/radius);
    const raw = Math.hypot(x,y), d = Math.max(1,raw);
    stick.classList.toggle('moving', raw > .12);
    if (raw > .12) stick.style.setProperty('--heading', Math.atan2(x,-y) + 'rad');
    x /= d; y /= d;
    knob.style.transform = 'translate(' + x*radius*.83 + 'px,' + y*radius*.83 + 'px)';
    const strength = raw < .001 ? 0 : Math.max(0, (Math.min(1, raw)-.12)/.88) / Math.min(1,raw);
    if (input) input('move',x*strength,y*strength);
  }
  stick.addEventListener('pointerdown',event => {
    if (stickID !== null || !playing()) return;
    event.preventDefault();
    stickID = event.pointerId;
    stickType = event.pointerType;
    stick.classList.add('held');
    // Global listeners below also work when a host takes over pointer capture.
    try { stick.setPointerCapture(stickID); } catch (_) {}
    moveStick(event);
  });
  window.addEventListener('pointermove',event => {
    if (event.pointerId !== stickID) return;
    if (event.pointerType === 'mouse' && !event.buttons) releaseStick();
    else moveStick(event);
  }, true);
  // Touch.identifier and PointerEvent.pointerId are separate namespaces.
  // Track only the finger that started on the stick. Some WebViews lose the
  // pointerup/capture pair when the other thumb taps a button at the same time.
  function reconcileStick(event) {
    if (stickType !== 'touch') return;
    for (let i = 0; i < event.touches.length; ++i) {
      const point = event.touches[i];
      if (stickTouchID === null && stick.contains(point.target)) stickTouchID = point.identifier;
      if (point.identifier === stickTouchID) return;
    }
    releaseStick();
  }
  for (const type of ['touchstart','touchmove','touchend','touchcancel']) {
    window.addEventListener(type, reconcileStick, {capture:true, passive:true});
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    window.addEventListener(type,event => {
      if (event.pointerId===stickID) releaseStick();
      if (event.pointerId===lookID) lookID = null;
      if (type==='pointercancel' && event.pointerType==='mouse') {
        mouseDrag = false;
        focusAim(false);
      }
    }, true);
  }
  by('pause').addEventListener('click',pauseGame);
  function cycleView() {
    if (!input || !playing() || by('view-mode').hidden) return;
    input('view');
    canvas.focus({preventScroll:true});
  }
  by('view-mode').addEventListener('click', cycleView);
  by('plant').addEventListener('pointerdown',event => {
    if (!input || !playing()) return;
    event.preventDefault();
    const button = event.currentTarget;
    button.setPointerCapture(event.pointerId);
    button.classList.add('held');
    input('place');
  });
  by('plant').addEventListener('lostpointercapture',event => event.currentTarget.classList.remove('held'));
  by('plant').addEventListener('click',event => { if (!event.detail && input && playing()) input('place'); });
  function toggleAim() {
    if (input && thirdPerson && playing()) focusAim(!aiming);
  }
  // A secondary touch often produces no click. Handle the press once and
  // leave click for keyboard and accessibility activation.
  by('aim').addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    toggleAim();
  });
  by('aim').addEventListener('click', event => {
    if (!window.PointerEvent || (!event.detail && !event.pointerType)) toggleAim();
  });
  canvas.addEventListener('contextmenu', event => { if (playing()) event.preventDefault(); });
  canvas.addEventListener('pointerdown', event => {
    if (!playing() || !input || stage.dataset.view === 'flat') return;
    if (event.pointerType === 'mouse') {
      if (!document.pointerLockElement && (event.button===0 || event.button===2)) canvas.setPointerCapture(event.pointerId);
      return;
    }
    const rect = stage.getBoundingClientRect();
    const [x] = axes(event.clientX - rect.left, event.clientY - rect.top);
    if (lookID !== null || (rightStick ? x > stage.clientWidth*.66 : x < stage.clientWidth*.34)) return;
    event.preventDefault();
    lookID = event.pointerId;
    lastX = event.clientX; lastY = event.clientY;
    canvas.setPointerCapture(lookID);
  });
  canvas.addEventListener('pointermove', event => {
    if (!playing() || !input || event.pointerId!==lookID) return;
    const gain = 2.7 / Math.max(240, Math.min(stage.clientHeight,stage.clientWidth));
    const [dx, dy] = axes(event.clientX-lastX, event.clientY-lastY);
    input('look', dx*gain, dy*gain);
    lastX = event.clientX; lastY = event.clientY;
  });

  // Mouse events report each button of a chord. A pointerdown only reports the first.
  canvas.addEventListener('mousedown', event => {
    if (!input || !playing() || stage.dataset.view === 'flat' || event.button!==0 && event.button!==2) return;
    if (event.sourceCapabilities?.firesTouchEvents) return;
    event.preventDefault();
    canvas.focus({preventScroll:true});
    mouseDrag = true;
    if (thirdPerson && event.button===2) focusAim(true);
    // 第一人称首次点击取得鼠标，之后左键按准星放置。
    if (event.button===0 && (thirdPerson ? aiming : document.pointerLockElement===canvas)) input('place');
    else if (event.button===0 && thirdPerson) input('primary'); // Godot also tracks the optional aim key.
    captureMouse();
  });
  document.addEventListener('mousemove', event => {
    if (!input || !playing()) return;
    const [dx, dy] = axes(event.movementX, event.movementY);
    if (document.pointerLockElement===canvas) {
      input('look',dx*.0026,dy*.0026);
    } else if (mouseDrag && (event.buttons & 3)) {
      const gain = 2*Math.PI / Math.max(500, stage.clientWidth);
      input('look',dx*gain,dy*gain);
    }
  });
  document.addEventListener('mouseup', event => {
    if (event.button===2 && thirdPerson) focusAim(false);
    mouseDrag = Boolean(event.buttons & 3);
  });
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement===canvas;
    if (now && (!input || !playing() || stage.dataset.view === 'flat')) { releaseMouse(); return; }
    if (!now && heldLock && playing()) pauseGame();
    heldLock = now;
    if (input) input('layout');
  });
})();


