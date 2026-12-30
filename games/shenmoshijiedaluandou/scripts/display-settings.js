(function initDisplaySettings(root) {
  'use strict';

  const platform = root.QSDPlatform?.adapter;
  const app = platform?.app;
  const isDesktop = platform?.kind === 'steam';
  document.documentElement.dataset.platformKind = platform?.kind || 'web';
  let current = {
    mode: isDesktop ? 'borderless' : 'windowed',
    resolution: { width: root.innerWidth, height: root.innerHeight },
    availableResolutions: [{ width: root.innerWidth, height: root.innerHeight }],
    desktopResolution: { width: root.screen?.width || root.innerWidth, height: root.screen?.height || root.innerHeight },
    canResize: false,
  };

  function createDisplaySettingsBlock(scope) {
    const block = document.createElement('div');
    block.className = 'display-settings-block';
    block.dataset.displaySettings = scope;
    block.innerHTML = `
      <div class="display-settings-heading">显示</div>
      <div class="pause-setting-row display-setting-row">
        <span>显示模式</span>
        <div class="game-select" data-display-selector="mode">
          <button class="game-select-trigger" type="button" data-display-mode data-display-control aria-label="显示模式" aria-haspopup="listbox" aria-expanded="false">
            <span data-display-value>无边框全屏</span><span class="game-select-chevron" aria-hidden="true"></span>
          </button>
          <div class="game-select-options" data-display-options role="listbox" aria-label="显示模式选项" hidden></div>
        </div>
      </div>
      <div class="pause-setting-row display-setting-row">
        <span>分辨率</span>
        <div class="game-select" data-display-selector="resolution">
          <button class="game-select-trigger" type="button" data-display-resolution data-display-control aria-label="窗口分辨率" aria-haspopup="listbox" aria-expanded="false">
            <span data-display-value>1280 × 720</span><span class="game-select-chevron" aria-hidden="true"></span>
          </button>
          <div class="game-select-options" data-display-options role="listbox" aria-label="窗口分辨率选项" hidden></div>
        </div>
      </div>`;
    return block;
  }

  const mounts = [
    {
      group: document.querySelector('#mainMenuSettingsPanel .main-menu-setting-group'),
      before: document.getElementById('mainMenuMobileControlsSettingsButton'),
      scope: 'main-menu',
    },
    {
      group: document.querySelector('#pauseOverlay .pause-setting-group'),
      before: document.getElementById('pauseMobileControlsSettingsButton'),
      scope: 'pause',
    },
  ];
  const blocks = mounts.flatMap(({ group, before, scope }) => {
    if (!group) return [];
    const block = createDisplaySettingsBlock(scope);
    group.insertBefore(block, before || null);
    return [block];
  });

  function resolutionKey(value) {
    return `${Math.max(1, Math.floor(Number(value?.width) || 0))}x${Math.max(1, Math.floor(Number(value?.height) || 0))}`;
  }

  function readResolutionKey(value) {
    const [width, height] = String(value || '').split('x').map(Number);
    return Number.isFinite(width) && Number.isFinite(height)
      ? { width, height }
      : { ...current.resolution };
  }

  const modeOptions = [
    { value: 'borderless', label: '无边框全屏' },
    { value: 'windowed', label: '窗口显示' },
  ];

  function closeSelector(selector, restoreFocus = false) {
    if (!selector) return;
    const trigger = selector.querySelector('.game-select-trigger');
    const options = selector.querySelector('[data-display-options]');
    selector.classList.remove('open', 'opens-up');
    trigger?.setAttribute('aria-expanded', 'false');
    if (options) options.hidden = true;
    if (restoreFocus && trigger && !trigger.disabled) trigger.focus({ preventScroll: true });
  }

  function closeAllSelectors(except = null) {
    for (const selector of document.querySelectorAll('[data-display-selector]')) if (selector !== except) closeSelector(selector);
  }

  function getSelectorOptions(selector) {
    return [...selector.querySelectorAll('.game-select-option')];
  }

  function openSelector(selector, edge = 0) {
    if (!selector) return;
    const trigger = selector.querySelector('.game-select-trigger');
    const options = selector.querySelector('[data-display-options]');
    if (!trigger || trigger.disabled || !options?.children.length) return;
    closeAllSelectors(selector);
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(190, options.children.length * 35 + 10);
    selector.classList.toggle('opens-up', innerHeight - rect.bottom < estimatedHeight && rect.top > innerHeight - rect.bottom);
    selector.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
    options.hidden = false;
    const entries = getSelectorOptions(selector);
    const selectedIndex = Math.max(0, entries.findIndex(option => option.getAttribute('aria-selected') === 'true'));
    const index = edge < 0 ? entries.length - 1 : edge > 0 ? 0 : selectedIndex;
    entries[index]?.focus({ preventScroll: true });
  }

  function renderSelector(selector, options, selectedValue, disabled) {
    const trigger = selector.querySelector('.game-select-trigger');
    const valueNode = trigger.querySelector('[data-display-value]');
    const list = selector.querySelector('[data-display-options]');
    const selected = options.find(option => option.value === selectedValue) || options[0];
    trigger.dataset.value = selected?.value || '';
    trigger.disabled = Boolean(disabled);
    valueNode.textContent = selected?.label || '不可用';
    trigger.style.setProperty('color', '#f1f6fa', 'important');
    valueNode.style.setProperty('color', '#f1f6fa', 'important');
    trigger.title = selected?.label || '';
    list.replaceChildren(...options.map(option => {
      const button = document.createElement('button');
      button.className = 'game-select-option';
      button.type = 'button';
      button.role = 'option';
      button.tabIndex = -1;
      button.dataset.value = option.value;
      button.setAttribute('aria-selected', String(option.value === selected?.value));
      button.textContent = option.label;
      button.style.setProperty('color', option.value === selected?.value ? '#101407' : '#cfd9e2', 'important');
      return button;
    }));
    closeSelector(selector);
  }

  function setBusy(busy) {
    for (const control of document.querySelectorAll('[data-display-control]')) control.disabled = Boolean(busy);
    document.documentElement.classList.toggle('display-settings-busy', Boolean(busy));
  }

  function normalizeSnapshot(value) {
    const available = Array.isArray(value?.availableResolutions) && value.availableResolutions.length
      ? value.availableResolutions
      : current.availableResolutions;
    const resolution = value?.resolution || available[0] || current.resolution;
    return {
      mode: value?.mode === 'windowed' ? 'windowed' : 'borderless',
      resolution: { width: Number(resolution.width) || 1280, height: Number(resolution.height) || 720 },
      availableResolutions: available.map(option => ({ width: Number(option.width), height: Number(option.height) })).filter(option => option.width > 0 && option.height > 0),
      desktopResolution: value?.desktopResolution || current.desktopResolution,
      canResize: value?.canResize === true,
    };
  }

  function syncControls(value) {
    current = normalizeSnapshot(value);
    const selectedKey = resolutionKey(current.resolution);
    for (const block of blocks) {
      renderSelector(block.querySelector('[data-display-selector="mode"]'), modeOptions, current.mode, false);
      renderSelector(
        block.querySelector('[data-display-selector="resolution"]'),
        current.availableResolutions.map(option => ({ value: resolutionKey(option), label: `${option.width} × ${option.height}` })),
        selectedKey,
        !current.canResize || current.mode === 'borderless',
      );
    }
    document.documentElement.dataset.displayMode = current.mode;
  }

  async function applyChoice(block, type, value) {
    if (!app?.applyDisplaySettings) return;
    const mode = type === 'mode' ? value : current.mode;
    const resolution = type === 'resolution' ? readResolutionKey(value) : { ...current.resolution };
    closeAllSelectors();
    setBusy(true);
    try {
      const next = await app.applyDisplaySettings({ mode, resolution });
      syncControls(next);
    } catch (error) {
      console.error('[QSD] Unable to apply display settings.', error);
      syncControls(current);
    } finally {
      setBusy(false);
      syncControls(current);
    }
  }

  for (const selector of document.querySelectorAll('[data-display-selector]')) {
    const trigger = selector.querySelector('.game-select-trigger');
    const type = selector.dataset.displaySelector;
    trigger.addEventListener('click', () => {
      if (selector.classList.contains('open')) closeSelector(selector, true);
      else openSelector(selector);
    });
    trigger.addEventListener('keydown', event => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'Space', 'Escape'].includes(event.code)) return;
      event.stopPropagation();
      if (event.code === 'Escape') { closeSelector(selector, true); return; }
      event.preventDefault();
      if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') {
        if (selector.classList.contains('open')) closeSelector(selector, true); else openSelector(selector);
        return;
      }
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') { openSelector(selector, event.code === 'ArrowUp' ? -1 : 1); return; }
      const options = getSelectorOptions(selector);
      const currentIndex = Math.max(0, options.findIndex(option => option.dataset.value === trigger.dataset.value));
      const next = options[(currentIndex + (event.code === 'ArrowLeft' ? -1 : 1) + options.length) % options.length];
      if (next) void applyChoice(selector.closest('[data-display-settings]'), type, next.dataset.value);
    });
    selector.querySelector('[data-display-options]').addEventListener('click', event => {
      const option = event.target.closest('.game-select-option');
      if (option) void applyChoice(selector.closest('[data-display-settings]'), type, option.dataset.value);
    });
    selector.querySelector('[data-display-options]').addEventListener('keydown', event => {
      const options = getSelectorOptions(selector);
      const index = options.indexOf(event.target);
      if (index < 0) return;
      event.stopPropagation();
      if (event.code === 'Escape') { event.preventDefault(); closeSelector(selector, true); return; }
      if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') { event.preventDefault(); event.target.click(); return; }
      if (event.code === 'ArrowDown' || event.code === 'ArrowUp' || event.code === 'Home' || event.code === 'End') {
        event.preventDefault();
        const nextIndex = event.code === 'Home' ? 0 : event.code === 'End' ? options.length - 1 : (index + (event.code === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options[nextIndex]?.focus({ preventScroll: true });
      }
    });
  }
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('[data-display-selector]')) closeAllSelectors();
  });

  syncControls(current);
  setBusy(true);
  const ready = (async () => {
    try {
      if (app?.getDisplaySettings) syncControls(await app.getDisplaySettings());
      else syncControls(current);
    } catch (error) {
      console.error('[QSD] Unable to read display settings.', error);
      syncControls(current);
    } finally {
      setBusy(false);
      syncControls(current);
    }
    return current;
  })();

  const stopListening = app?.onDisplaySettingsChanged?.(value => syncControls(value));
  root.addEventListener('beforeunload', () => stopListening?.(), { once: true });
  root.QSDDisplaySettings = { ready, get current() { return { ...current, resolution: { ...current.resolution } }; } };
})(window);
