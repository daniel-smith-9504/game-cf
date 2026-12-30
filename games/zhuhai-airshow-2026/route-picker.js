(() => {
  window.createAirshowSelectPicker = function createAirshowSelectPicker(select, picker, onOpen) {
    const trigger = picker.querySelector('button');
    const value = trigger.querySelector('[data-picker-value]');
    const list = picker.querySelector('[role="listbox"]');
    const items = [...select.options].filter(option => option.value).map(option => {
      const item = document.createElement('div');
      item.dataset.value = option.value;
      item.setAttribute('role', 'option');
      item.tabIndex = -1;
      item.textContent = option.label;
      list.append(item);
      return item;
    });

    function close(returnFocus = false) {
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus && !trigger.disabled) trigger.focus();
    }

    function sync() {
      value.textContent = select.selectedOptions[0]?.label || select.options[0]?.label || '';
      trigger.disabled = select.disabled;
      for (const item of items) item.setAttribute('aria-selected', String(item.dataset.value === select.value));
      if (select.disabled && !list.hidden) close();
    }

    function focusItem(item) {
      if (!item) return;
      item.focus({ preventScroll: true });
      if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
      const bottom = item.offsetTop + item.offsetHeight;
      if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    }

    function open() {
      if (select.disabled) return;
      onOpen?.();
      sync();
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      focusItem(items.find(item => item.dataset.value === select.value) || items[0]);
    }

    function choose(item) {
      close(true);
      if (select.value === item.dataset.value) return;
      select.value = item.dataset.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    }

    trigger.addEventListener('click', () => list.hidden ? open() : close(true));
    list.addEventListener('click', event => {
      const item = event.target.closest('[role="option"]');
      if (item) choose(item);
    });
    picker.addEventListener('keydown', event => {
      const { key, target } = event;
      if (list.hidden) {
        if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
        open();
      } else {
        const index = items.indexOf(target);
        if (key === 'Escape') close(true);
        else if ((key === 'Enter' || key === ' ') && index >= 0) choose(target);
        else if (key === 'ArrowDown') focusItem(items[Math.min(index + 1, items.length - 1)]);
        else if (key === 'ArrowUp') focusItem(items[Math.max(index - 1, 0)]);
        else if (key === 'Home') focusItem(items[0]);
        else if (key === 'End') focusItem(items.at(-1));
        else return;
      }
      event.preventDefault();
      event.stopPropagation();
    });
    picker.addEventListener('focusout', event => {
      if (!list.hidden && !picker.contains(event.relatedTarget)) close();
    });
    document.addEventListener('pointerdown', event => {
      if (!list.hidden && !picker.contains(event.target)) close();
    }, true);
    // 选项、禁用状态和 change 事件仍由原有下拉框统一处理。
    sync();
    select.hidden = true;
    picker.hidden = false;
    return { close, sync, trigger };
  };

  window.createAirshowMobileSelects = function createAirshowMobileSelects(device) {
    const dialog = document.getElementById('mobile-select-dialog');
    const title = document.getElementById('mobile-select-title');
    const list = document.getElementById('mobile-select-options');
    const selects = [...document.querySelectorAll('select')].filter(select => !select.hidden);
    const controls = new Map();
    let current = null;

    function open(select, trigger, label) {
      if (select.disabled || dialog.open) return;
      current = select;
      title.textContent = label;
      trigger.setAttribute('aria-expanded', 'true');
      list.replaceChildren(...Array.from(select.options, (option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.index = index;
        button.setAttribute('aria-pressed', String(option.selected));
        button.disabled = option.disabled || Boolean(option.closest('optgroup')?.disabled);
        button.textContent = option.label;
        button.autofocus = option.selected;
        return button;
      }).filter((_, index) => !select.options[index].hidden));
      dialog.showModal();
    }

    list.addEventListener('click', event => {
      const button = event.target.closest('button[data-index]');
      if (!button || !current) return;
      const select = current;
      dialog.close();
      const index = Number(button.dataset.index);
      if (select.selectedIndex === index) return;
      select.selectedIndex = index;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    dialog.addEventListener('close', () => {
      controls.get(current)?.trigger.setAttribute('aria-expanded', 'false');
      current = null;
    });
    document.addEventListener('click', event => {
      // 点击关联标签时，阻止浏览器转发到原生下拉框。
      if (controls.has(event.target)) {
        event.preventDefault();
        event.stopPropagation();
        controls.get(event.target).trigger.click();
      }
    }, true);

    function syncLayout() {
      for (const select of selects) {
        const control = controls.get(select);
        if (!device.isMobile() && !device.isRotated()) {
          if (!control) continue;
          if (dialog.open && current === select) dialog.close();
          control.shell.before(select);
          control.shell.remove();
          select.removeAttribute('aria-hidden');
          if (control.tabIndex === null) select.removeAttribute('tabindex');
          else select.setAttribute('tabindex', control.tabIndex);
          controls.delete(select);
          continue;
        }
        if (control) continue;
        const caption = select.labels[0];
        const name = () => select.getAttribute('aria-label') ||
          (caption?.querySelector(':scope > span') || caption)?.firstChild?.textContent.trim() ||
          select.selectedOptions[0]?.label || '选择选项';
        const shell = document.createElement('span');
        shell.className = 'mobile-select-control';
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.setAttribute('aria-label', name());
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-controls', dialog.id);
        trigger.setAttribute('aria-expanded', 'false');
        trigger.addEventListener('click', event => {
          event.preventDefault();
          open(select, trigger, name());
        });
        controls.set(select, { shell, trigger, tabIndex: select.getAttribute('tabindex') });
        select.before(shell);
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');
        shell.append(select, trigger);
      }
    }
    syncLayout();
    window.addEventListener('airshow-devicechange', syncLayout);
  };
})();
