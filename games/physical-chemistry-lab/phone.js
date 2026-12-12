(() => {
  const byId = id => document.getElementById(id);
  const compact = matchMedia('(max-width:740px),(max-width:1000px) and (max-height:550px)');
  const header = document.querySelector('body > header');
  const menu = byId('phoneMore');
  function setMenu(open) {
    header.classList.toggle('tools-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  const chem = document.querySelector('.chem-grid');
  const panels = byId('phonePanels');
  function setPanel(name) {
    chem.dataset.panel = name;
    for (const b of panels.querySelectorAll('[data-panel]')) b.setAttribute('aria-pressed', String(b.dataset.panel === name));
  }
  panels.addEventListener('click', e => {
    if (e.target.dataset.panel) setPanel(e.target.dataset.panel);
  });
  const summary = byId('phoneLatest');
  const observations = byId('observation');
  function updateSummary() {
    const reaction = observations.querySelector('.rx-obs') || observations.querySelector('.rx-name');
    summary.hidden = !reaction;
    if (reaction) summary.textContent = reaction.textContent.trim() + ' · 查看记录 ›';
  }
  new MutationObserver(updateSummary).observe(observations, {childList:true,subtree:true,characterData:true});
  summary.addEventListener('click', () => {
    setPanel('notes');
    panels.querySelector('[data-panel=notes]').focus({preventScroll:true});
    panels.scrollIntoView({block:'nearest'});
  });
  const search = byId('reagentSearch');
  search.enterKeyHint = 'done';
  search.addEventListener('keydown', e => {
    if (compact.matches && e.key === 'Enter' && !e.isComposing) search.blur();
  });
  const stock = byId('stockDialog');
  const openStock = byId('findReagent');
  const shelf = byId('chemShelfPanel');
  const group = byId('reagentGroup');
  const categoryField = byId('categoryField');
  const cards = byId('reagents');
  const empty = byId('noReagents');
  const help = shelf.querySelector('.shelf-help');
  const status = byId('shelfCount');
  const heading = status.parentElement;
  let railPosition = [0, 0];
  let openingCategory = '';
  function updateDialogSpace() {
    const view = window.visualViewport;
    stock.style.setProperty('--visible-height', (view?.height || innerHeight) + 'px');
    stock.style.setProperty('--visible-top', (view?.offsetTop || 0) + 'px');
  }
  window.visualViewport?.addEventListener('resize', updateDialogSpace);
  window.visualViewport?.addEventListener('scroll', () => { if (stock.open) updateDialogSpace(); });
  function restoreStock() {
    if (!stock.contains(cards)) return;
    search.blur();
    search.value = '';
    search.dispatchEvent(new Event('input'));
    heading.append(status);
    help.before(categoryField, search, cards, empty);
    cards.scrollLeft = group.value === openingCategory ? railPosition[0] : 0;
    cards.scrollTop = group.value === openingCategory ? railPosition[1] : 0;
  }
  function closeStock() {
    if (stock.open) stock.close();
    restoreStock();
  }
  openStock.addEventListener('click', () => {
    setPanel('reagents');
    railPosition = [cards.scrollLeft, cards.scrollTop];
    openingCategory = group.value;
    byId('stockFilters').append(search, categoryField, status);
    byId('stockList').append(cards, empty);
    updateDialogSpace();
    stock.showModal();
    byId('stockList').scrollTop = 0;
  });
  stock.addEventListener('close', () => { if (!stock.open) restoreStock(); });
  byId('closeStock').addEventListener('click', closeStock);
  stock.addEventListener('click', e => {
    if (e.target === stock && (e.clientY < stock.getBoundingClientRect().top || e.clientY > stock.getBoundingClientRect().bottom)) closeStock();
  });
  for (const field of [search, group]) field.addEventListener(field === search ? 'input' : 'change', () => {
    byId('stockList').scrollTop = 0;
  });
  function revealFlask() {
    const scene = chem.querySelector('.canvas-wrap');
    const rect = scene.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > (window.visualViewport?.height || innerHeight)) {
      scene.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  window.preparePhoneAddition = () => {
    if (!compact.matches) return;
    closeStock();
    revealFlask();
  };
  window.returnToPhoneBench = () => {
    if (!compact.matches) return;
    setPanel('reagents');
    revealFlask();
  };
  const reset = byId('resetDialog');
  let pendingReset;
  window.confirmPhoneReset = (name, action) => {
    if (!compact.matches) return false;
    pendingReset = action;
    byId('resetTitle').textContent = name ? '换做「' + name + '」？' : '清空当前烧瓶？';
    byId('resetPrompt').textContent = '将移走瓶中的试剂并停止当前操作，已写入的日志会保留。';
    byId('replaceFlask').textContent = name ? '换做此实验' : '清空烧瓶';
    reset.showModal();
    return true;
  };
  byId('keepFlask').addEventListener('click', () => { pendingReset = null; reset.close(); });
  byId('replaceFlask').addEventListener('click', () => {
    const action = pendingReset;
    pendingReset = null;
    reset.close();
    action?.();
  });
  reset.addEventListener('cancel', () => {pendingReset = null;});
  const choice = byId('phonePhysChoice');
  const experiments = [...byId('physTabs').querySelectorAll('button')];
  for (const b of experiments) choice.add(new Option(b.textContent.slice(b.textContent.indexOf(' ') + 1), b.dataset.exp));
  const syncChoice = () => {choice.value = experiments.find(b => b.classList.contains('active')).dataset.exp;};
  byId('physTabs').addEventListener('click', syncChoice);
  choice.addEventListener('change', () => experiments.find(b => b.dataset.exp === choice.value).click());
  for (const b of document.querySelectorAll('[data-jump]')) b.addEventListener('click', () => {
    const target = byId(b.dataset.jump);
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });
  function syncLayout() {
    if (!compact.matches) { closeStock(); if (reset.open) {pendingReset = null; reset.close();} }
    const parent = compact.matches ? byId('phoneViewSlot') : chem.querySelector('.toolbar');
    parent.append(byId('toggleChemView'));
    syncChoice();
    setMenu(false);
  }
  compact.addEventListener('change', syncLayout);
  syncLayout();
})();
