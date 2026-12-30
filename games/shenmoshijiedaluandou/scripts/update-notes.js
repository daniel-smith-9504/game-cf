(() => {
  'use strict';

  const openButton = document.getElementById('mainMenuUpdateNotesButton');
  const overlay = document.getElementById('updateNotesOverlay');
  const panel = overlay?.querySelector('.update-notes-panel');
  const closeButton = document.getElementById('updateNotesCloseButton');
  const list = document.getElementById('updateNotesList');
  const mainMenuOverlay = document.getElementById('mainMenuOverlay');
  if (!openButton || !overlay || !panel || !closeButton || !list) return;

  let isOpen = false;

  function createTextElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = String(text ?? '');
    return element;
  }

  function formatEntryForClipboard(entry) {
    const lines = [entry.title || entry.date || '更新内容'];
    if (entry.intro) lines.push('', entry.intro);
    const sections = Array.isArray(entry.sections) ? entry.sections : [];
    sections.forEach(section => {
      lines.push('', section.title || '');
      const items = Array.isArray(section.items) ? section.items : [];
      items.forEach(item => lines.push(`· ${item}`));
    });
    const items = Array.isArray(entry.items) ? entry.items : [];
    if (items.length) {
      lines.push('');
      items.forEach(item => lines.push(`· ${item}`));
    }
    const footer = Array.isArray(entry.footer) ? entry.footer : [];
    if (footer.length) lines.push('', ...footer);
    return lines.join('\n').trim();
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.setAttribute('aria-hidden', 'true');
    field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(field);
    field.select();
    field.setSelectionRange(0, field.value.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    field.remove();
    return copied;
  }

  function createCopyButton(entry) {
    const button = createTextElement('button', 'main-menu-button update-notes-copy', '复制');
    button.type = 'button';
    button.setAttribute('aria-label', `复制${entry.title || entry.date || '本页更新公告'}`);
    button.addEventListener('click', async event => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) return;
      button.disabled = true;
      const copied = await copyText(formatEntryForClipboard(entry));
      button.textContent = copied ? '已复制' : '复制失败';
      window.setTimeout(() => {
        button.textContent = '复制';
        button.disabled = false;
      }, 1400);
    });
    return button;
  }

  function renderApprovedEntries() {
    list.replaceChildren();
    const entries = Array.isArray(window.QSD_UPDATE_NOTES) ? window.QSD_UPDATE_NOTES : [];
    if (!entries.length) {
      const empty = document.createElement('section');
      empty.className = 'update-notes-empty';
      empty.append(
        createTextElement('strong', 'update-notes-empty-title', '暂无已公开更新内容'),
        createTextElement('p', 'update-notes-empty-copy', '后续由制作组确认公开的更新内容会显示在这里。'),
      );
      list.append(empty);
      return;
    }

    entries.forEach((entry, index) => {
      const article = document.createElement('article');
      article.className = 'update-notes-entry';
      if (index === 0) article.classList.add('is-latest');

      const header = document.createElement('header');
      header.className = 'update-notes-entry-header';
      const heading = document.createElement('div');
      heading.append(
        createTextElement('time', 'update-notes-date', entry.date || ''),
        createTextElement('h3', 'update-notes-entry-title', entry.title || '更新内容'),
      );
      header.append(heading);
      if (entry.version) header.append(createTextElement('span', 'update-notes-version', entry.version));
      header.append(createCopyButton(entry));
      article.append(header);

      if (entry.intro) article.append(createTextElement('p', 'update-notes-intro', entry.intro));

      const sections = Array.isArray(entry.sections) ? entry.sections : [];
      sections.forEach(section => {
        const sectionElement = document.createElement('section');
        sectionElement.className = 'update-notes-section';
        sectionElement.append(createTextElement('h4', 'update-notes-section-title', section.title || ''));
        const sectionItems = Array.isArray(section.items) ? section.items : [];
        if (sectionItems.length) {
          const sectionList = document.createElement('ul');
          sectionList.className = 'update-notes-items';
          sectionItems.forEach(item => sectionList.append(createTextElement('li', '', item)));
          sectionElement.append(sectionList);
        }
        article.append(sectionElement);
      });

      const items = Array.isArray(entry.items) ? entry.items : [];
      if (items.length) {
        const itemList = document.createElement('ul');
        itemList.className = 'update-notes-items';
        items.forEach(item => itemList.append(createTextElement('li', '', item)));
        article.append(itemList);
      }
      const footer = Array.isArray(entry.footer) ? entry.footer : [];
      if (footer.length) {
        const footerElement = document.createElement('footer');
        footerElement.className = 'update-notes-entry-footer';
        footer.forEach(line => footerElement.append(createTextElement('p', '', line)));
        article.append(footerElement);
      }
      list.append(article);
    });
  }

  function openUpdateNotes() {
    if (isOpen) return;
    renderApprovedEntries();
    isOpen = true;
    overlay.classList.add('visible');
    overlay.setAttribute('aria-hidden', 'false');
    mainMenuOverlay?.classList.add('update-notes-active');
    requestAnimationFrame(() => closeButton.focus({ preventScroll: true }));
  }

  function closeUpdateNotes() {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('visible');
    overlay.setAttribute('aria-hidden', 'true');
    mainMenuOverlay?.classList.remove('update-notes-active');
    openButton.focus({ preventScroll: true });
  }

  openButton.addEventListener('click', openUpdateNotes);
  closeButton.addEventListener('click', closeUpdateNotes);
  panel.addEventListener('pointerdown', event => event.stopPropagation());
  overlay.addEventListener('pointerdown', event => {
    if (event.target === overlay) closeUpdateNotes();
  });
  document.addEventListener('keydown', event => {
    if (!isOpen) return;
    if (event.code === 'Escape' && !event.repeat) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeUpdateNotes();
    }
  }, true);
})();
