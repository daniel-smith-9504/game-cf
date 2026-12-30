(() => {
  const tablist = document.querySelector('#settings-dialog [role="tablist"]');
  if (!tablist) return;

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const layout = tablist.parentElement;
  const dialog = tablist.closest('dialog');
  const help = dialog.querySelector('#setting-help');
  const scrollbar = layout.querySelector('.preferences-scrollbar');
  const scrollThumb = scrollbar.firstElementChild;
  let activePanel = panels[0];
  let thumbGrab = 0;
  let scrollPointer = null;
  let helpRow = null;
  let hoverExit = 0;
  let press = null;
  let heldRow = null;

  // 在飞行控制器初始化前恢复偏好，切换布局或重置单项时保留其余设置。
  for (const row of dialog.querySelectorAll('.sensitivity-setting')) {
    const input = row.querySelector('input');
    const output = row.querySelector('output');
    const reset = row.querySelector('button');
    const key = 'airshow-' + input.id;
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved >= Number(input.min) && saved <= Number(input.max)) input.value = String(saved);
    } catch { /* 离线环境可能禁用本地存储。 */ }
    function display() {
      output.textContent = input.value + '%';
      input.setAttribute('aria-valuetext', output.textContent);
      reset.disabled = input.value === input.defaultValue;
    }
    display();
    input.addEventListener('input', () => {
      display();
      try { localStorage.setItem(key, input.value); } catch { /* 当前页仍生效。 */ }
    });
    reset.addEventListener('click', () => {
      input.value = input.defaultValue;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // 竖持时原生滑杆仍沿屏幕横轴响应，改按横置面板的局部坐标取值。
    function dragRange(event) {
      const { x } = window.AirshowDevice.toLocalPoint(event.clientX, event.clientY, input);
      const previous = input.value;
      input.value = String(Number(input.min) + (input.max - input.min) * x / input.offsetWidth);
      if (input.value !== previous) input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    input.addEventListener('pointerdown', event => {
      if (!window.AirshowDevice.isRotated() || event.button !== 0) return;
      event.preventDefault();
      input.setPointerCapture(event.pointerId);
      dragRange(event);
    });
    input.addEventListener('pointermove', event => {
      if (window.AirshowDevice.isRotated() && input.hasPointerCapture(event.pointerId)) dragRange(event);
    });
    // 同时停用原生触摸拖拽，避免松手后第一次点击被浏览器吞掉。
    input.addEventListener('touchstart', event => {
      if (window.AirshowDevice.isRotated() && event.cancelable) event.preventDefault();
    }, { passive: false });
  }

  function hideHelp() {
    clearTimeout(hoverExit);
    help.hidden = true;
    helpRow = null;
  }

  function cancelPress() {
    clearTimeout(press?.timer);
    press = null;
  }

  function dismissHelp() {
    cancelPress();
    hideHelp();
  }

  function positionHelp(row) {
    // 用对话框的逻辑坐标定位，手机竖持时提示会随设置面板一起旋转。
    const rect = row.getBoundingClientRect();
    const { toLocalPoint } = window.AirshowDevice;
    const a = toLocalPoint(rect.left, rect.top, dialog);
    const b = toLocalPoint(rect.right, rect.bottom, dialog);
    const left = Math.min(a.x, b.x);
    const right = Math.max(a.x, b.x);
    const top = Math.min(a.y, b.y);
    const bottom = Math.max(a.y, b.y);
    const gap = 8;
    const maxLeft = dialog.clientWidth - help.offsetWidth - gap;
    const maxTop = dialog.clientHeight - help.offsetHeight - gap;
    const beside = right + gap <= maxLeft;
    const above = top - help.offsetHeight - gap;
    const x = beside ? right + gap : left;
    const y = beside ? (top + bottom - help.offsetHeight) / 2 : (above >= gap ? above : bottom + gap);
    help.style.left = Math.max(gap, Math.min(x, maxLeft)) + 'px';
    help.style.top = Math.max(gap, Math.min(y, maxTop)) + 'px';
  }

  function showHelp(row, source) {
    clearTimeout(hoverExit);
    helpRow = row;
    help.dataset.source = source;
    help.textContent = row.querySelector('[aria-description]').getAttribute('aria-description');
    help.hidden = false;
    positionHelp(row);
  }

  function leaveHover() {
    clearTimeout(hoverExit);
    hoverExit = setTimeout(hideHelp, 140);
  }

  for (const row of dialog.querySelectorAll('.setting-row')) {
    row.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && event.buttons === 0) showHelp(row, 'mouse');
    });
    row.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && helpRow === row && help.dataset.source === 'mouse') leaveHover();
    });
    row.addEventListener('focusin', event => {
      const keyboard = CSS.supports('selector(:focus-visible)')
        ? event.target.matches(':focus-visible') : !window.AirshowDevice.isMobile();
      if (keyboard) showHelp(row, 'keyboard');
    });
    row.addEventListener('focusout', () => {
      if (helpRow === row && help.dataset.source === 'keyboard') hideHelp();
    });
  }
  help.addEventListener('pointerenter', () => clearTimeout(hoverExit));
  help.addEventListener('pointerleave', leaveHover);

  dialog.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    dismissHelp();
    heldRow = null;
    // 长按说明使用选项名称所在的区域，原生下拉框、开关和滑块直接操作。
    if (event.pointerType !== 'touch' || event.target.closest('input,select,button')) return;
    const row = event.target.closest('.setting-row');
    if (!row) return;
    const { pointerId, clientX, clientY } = event;
    const timer = setTimeout(() => {
      heldRow = row;
      showHelp(row, 'touch');
    }, 500);
    press = { row, pointerId, clientX, clientY, timer };
  });
  dialog.addEventListener('pointermove', event => {
    if (press?.pointerId === event.pointerId
      && Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 10) dismissHelp();
  });
  dialog.addEventListener('pointerup', event => {
    if (press?.pointerId === event.pointerId) cancelPress();
  });
  dialog.addEventListener('pointercancel', event => {
    if (press?.pointerId === event.pointerId) dismissHelp();
  });
  dialog.addEventListener('contextmenu', event => {
    if (press?.row.contains(event.target) || heldRow?.contains(event.target)) event.preventDefault();
  });
  dialog.addEventListener('click', event => {
    // 已显示说明的长按松手后，不再让标签点击切换控件。
    if (event.detail && heldRow?.contains(event.target)) {
      event.preventDefault();
      heldRow = null;
    }
  }, true);
  dialog.addEventListener('cancel', event => {
    if (help.hidden) return;
    event.preventDefault();
    dismissHelp();
  });
  dialog.addEventListener('close', dismissHelp);
  layout.addEventListener('scroll', () => {
    syncScrollbar();
    if (helpRow && help.dataset.source === 'keyboard') positionHelp(helpRow);
    else dismissHelp();
  }, { capture: true, passive: true });
  layout.addEventListener('toggle', syncScrollbar, true);
  layout.addEventListener('change', () => requestAnimationFrame(syncScrollbar));
  window.addEventListener('resize', dismissHelp);
  window.addEventListener('airshow-devicechange', dismissHelp);

  function syncScrollbar() {
    const { clientHeight, scrollHeight, scrollTop } = activePanel;
    const range = scrollHeight - clientHeight;
    scrollbar.hidden = !clientHeight || range <= 1;
    if (scrollbar.hidden) return;
    const track = scrollbar.clientHeight;
    const length = Math.min(track, Math.max(18, track * clientHeight / scrollHeight));
    const progress = Math.max(0, Math.min(1, scrollTop / range));
    scrollbar.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    scrollThumb.style.height = length + 'px';
    scrollThumb.style.transform = `translateY(${(track - length) * progress}px)`;
  }

  function scrollbarY(event) {
    return window.AirshowDevice.toLocalPoint(event.clientX, event.clientY, scrollbar).y;
  }

  function dragScrollbar(event) {
    const travel = scrollbar.clientHeight - scrollThumb.offsetHeight;
    if (travel <= 0) return;
    activePanel.scrollTop = (scrollbarY(event) - thumbGrab) / travel * (activePanel.scrollHeight - activePanel.clientHeight);
  }

  function thumbOffset(event) {
    const { scrollTop, scrollHeight, clientHeight } = activePanel;
    const travel = scrollbar.clientHeight - scrollThumb.offsetHeight;
    return scrollbarY(event) - travel * scrollTop / (scrollHeight - clientHeight);
  }

  scrollbar.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const offset = thumbOffset(event);
    if (offset < 0 || offset > scrollThumb.offsetHeight) return;
    thumbGrab = offset;
    scrollPointer = event.pointerId;
    scrollbar.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  scrollbar.addEventListener('pointermove', event => {
    if (event.pointerId === scrollPointer) dragScrollbar(event);
  });
  scrollbar.addEventListener('lostpointercapture', event => {
    if (event.pointerId === scrollPointer) scrollPointer = null;
  });
  scrollbar.addEventListener('click', event => {
    const offset = thumbOffset(event);
    if (!event.detail || (offset >= 0 && offset <= scrollThumb.offsetHeight)) return;
    thumbGrab = scrollThumb.offsetHeight / 2;
    dragScrollbar(event);
  });
  scrollbar.addEventListener('keydown', event => {
    const { clientHeight, scrollHeight } = activePanel;
    const distance = { ArrowUp: -40, ArrowDown: 40, PageUp: -clientHeight, PageDown: clientHeight,
      Home: -scrollHeight, End: scrollHeight };
    if (!Object.hasOwn(distance, event.key)) return;
    activePanel.scrollTop += distance[event.key];
    event.preventDefault();
  });

  function setTab(index) {
    dismissHelp();
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.toggleAttribute('autofocus', selected);
      panels[position].hidden = !selected;
    });
    activePanel = panels[index];
    scrollbar.setAttribute('aria-controls', activePanel.id);
    syncScrollbar();
  }

  function syncOrientation() {
    // 读取舞台逻辑宽度对应的布局方向，适配手机页面旋转。
    const orientation = getComputedStyle(layout).getPropertyValue('--tab-direction').trim() || 'vertical';
    tablist.setAttribute('aria-orientation', orientation);
  }

  // 两种布局共用同一组控件，切换时保留选项值、触控下拉和已绑定的事件。
  const commonOptions = [document.getElementById('settings-weather').closest('.setting-row'),
    document.getElementById('quality-level').closest('.setting-row'), document.getElementById('quality-note')];
  const controlsHint = panels[0].querySelector('.setting-help-hint');
  const eventsRow = document.getElementById('events-enabled').closest('.setting-row');
  function placeCommonOptions() {
    const touch = window.AirshowDevice.isMobile();
    const before = touch ? controlsHint : eventsRow;
    if (commonOptions[0].parentElement === before.parentElement) return;
    for (const option of commonOptions) before.parentElement.insertBefore(option, before);
    tabs[0].textContent = touch ? '常用设置' : '操纵与绘制';
    syncScrollbar();
  }
  placeCommonOptions();
  window.addEventListener('airshow-devicechange', placeCommonOptions);

  setTab(0);
  const syncLayout = () => {
    syncOrientation();
    syncScrollbar();
  };
  new MutationObserver(syncLayout).observe(dialog, { attributeFilter: ['open'] });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(syncLayout);
    observer.observe(tablist);
    panels.forEach(panel => observer.observe(panel));
  } else {
    window.addEventListener('resize', syncLayout);
    window.addEventListener('airshow-devicechange', syncLayout);
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => {
    setTab(index);
    tab.focus({ preventScroll: true });
  }));
  tablist.addEventListener('keydown', event => {
    syncOrientation();
    const index = tabs.indexOf(document.activeElement);
    const horizontal = tablist.getAttribute('aria-orientation') === 'horizontal';
    const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    const previousKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    let next;
    if (event.key === nextKey) next = (index + 1) % tabs.length;
    else if (event.key === previousKey) next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    setTab(next);
    tabs[next].focus();
  });
})();
