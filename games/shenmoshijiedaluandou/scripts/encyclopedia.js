(() => {
  'use strict';

  const launcher = document.getElementById('mainMenuEncyclopediaButton');
  const overlay = document.getElementById('encyclopediaOverlay');
  const panel = overlay?.querySelector('.encyclopedia-panel');
  const closeButton = document.getElementById('encyclopediaCloseButton');
  const filterTabs = document.getElementById('encyclopediaFilterTabs');
  const content = document.getElementById('encyclopediaContent');
  const grid = document.getElementById('encyclopediaGrid');
  const detail = document.getElementById('encyclopediaDetail');
  const detailBody = document.getElementById('encyclopediaDetailBody');
  const detailBackButton = document.getElementById('encyclopediaDetailBackButton');
  const summaryTitle = document.getElementById('encyclopediaSummaryTitle');
  const summaryText = document.getElementById('encyclopediaSummaryText');
  const sectionTabs = [...document.querySelectorAll('[data-encyclopedia-section]')];
  if (!launcher || !overlay || !panel || !closeButton || !filterTabs || !content || !grid || !detail || !detailBody || !detailBackButton) return;

  const state = { section: 'enemies', worldId: 'meme-world', cardType: 'mechanism', selectedKey: '', data: null, entries: [], detailFactory: null };
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const VALUE_TOKEN = /-?\d+(?:\.\d+)?(?:\s*(?:%|px\/s|px|秒|分钟|点|颗|枚|个|层|倍|级))?/g;

  const create = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== '') node.textContent = String(text);
    return node;
  };
  const formatNumber = value => number.format(Number(value) || 0);
  const formatPercent = value => `${formatNumber((Number(value) || 0) * 100)}%`;
  const appendText = (parent, tag, className, text) => {
    const node = create(tag, className, text);
    parent.append(node);
    return node;
  };

  function getData() {
    try {
      return typeof window.QSDEncyclopediaDataProvider === 'function' ? window.QSDEncyclopediaDataProvider() : null;
    } catch (error) {
      console.error('图鉴数据读取失败', error);
      return null;
    }
  }

  function makeArtwork(source, fallback, alt) {
    const wrap = create('div', 'encyclopedia-artwork');
    if (source) {
      const image = create('img');
      image.src = source;
      image.alt = alt;
      image.decoding = 'async';
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        appendText(wrap, 'span', 'encyclopedia-artwork-fallback', fallback || '?');
      }, { once: true });
      wrap.append(image);
    } else appendText(wrap, 'span', 'encyclopedia-artwork-fallback', fallback || '?');
    return wrap;
  }

  function addBadge(container, text, tone = '') {
    container.append(create('span', `encyclopedia-badge${tone ? ` ${tone}` : ''}`, text));
  }

  function enemyBadges(enemy) {
    const badges = create('div', 'encyclopedia-badges');
    if (enemy.isBoss) addBadge(badges, '领主', 'danger');
    else if (enemy.special) addBadge(badges, '特殊敌人', 'special');
    else addBadge(badges, '普通敌人');
    if (enemy.summonedOnly) addBadge(badges, '召唤单位', 'summon');
    if (enemy.scaleWithWave) addBadge(badges, '参与波次成长', 'growth');
    return badges;
  }

  function itemRequirement(def) {
    const labels = [];
    if (def.requiresProjectileWeapon) labels.push('仅弹丸武器');
    if (def.requiresDamageType) labels.push(`需要${def.requiresDamageType === 'lightning' ? '闪电' : def.requiresDamageType}伤害`);
    if (def.requiresResourceType) labels.push(`仅${def.requiresResourceType === 'charge' ? '充能' : '法力'}角色`);
    return labels;
  }

  function formatEffects(effects) {
    return (effects || []).map(pair => {
      try { return state.data.formatItemEffect(pair); } catch (_) { return `${pair[0]} ${pair[1]}`; }
    }).join('，');
  }

  function splitEffect(effect) {
    const source = String(effect || '');
    const tokens = [];
    const parts = [];
    let cursor = 0;
    source.replace(VALUE_TOKEN, (token, offset) => {
      parts.push(source.slice(cursor, offset));
      tokens.push(token.replace(/\s+/g, ''));
      cursor = offset + token.length;
      return token;
    });
    parts.push(source.slice(cursor));
    return { tokens, parts };
  }

  function compactLevelEffects(levels) {
    const effects = (levels || []).filter(Boolean).map(String);
    if (!effects.length) return '暂无效果说明。';
    if (effects.length === 1) return effects[0];
    const parsed = effects.map(splitEffect);
    const template = parsed[0];
    const sameShape = parsed.every(entry => entry.tokens.length === template.tokens.length && entry.parts.length === template.parts.length && entry.parts.every((part, index) => part === template.parts[index]));
    if (!sameShape || !template.tokens.length) return effects.map((effect, index) => `Lv.${index + 1}：${effect}`).join(' ／ ');
    let result = template.parts[0];
    for (let tokenIndex = 0; tokenIndex < template.tokens.length; tokenIndex += 1) {
      const values = parsed.map(entry => entry.tokens[tokenIndex]);
      result += new Set(values).size === 1 ? values[0] : values.join('\\');
      result += template.parts[tokenIndex + 1];
    }
    return result;
  }

  function identityHeader(source, fallback, name, badges) {
    const top = create('div', 'encyclopedia-detail-top');
    top.append(makeArtwork(source, fallback, name));
    const identity = create('div', 'encyclopedia-entry-identity');
    appendText(identity, 'h3', '', name);
    identity.append(badges);
    top.append(identity);
    return top;
  }

  function enemyRules(enemy) {
    const rules = [];
    const ability = enemy.ability || 'none';
    if (enemy.summonedOnly) rules.push('仅由其他敌人召唤，不进入常规波次刷新池。');
    if (enemy.mode === 'C' || ability === 'shoot') rules.push(`远程锁定玩家；射程 ${formatNumber(enemy.shootRange)}px，弹速 ${formatNumber(enemy.bulletSpeed)}px/s，每轮 ${formatNumber(enemy.burstCount || 1)} 发。`);
    else if (enemy.mode === 'D') rules.push('以随机游走和前向偏移接近玩家，移动路线比普通追踪单位更飘忽。');
    else if (enemy.mode === 'E') rules.push('围绕玩家侧后方机动并持续加速，达到触发条件后进入自爆。');
    else rules.push('持续追踪玩家，接触玩家后按身体伤害间隔造成物理伤害。');
    if (ability === 'explode') rules.push(`接近至 ${formatNumber(enemy.explosionTriggerRange)}px 时引爆，爆炸半径 ${formatNumber(enemy.explosionRadius)}px，预警 ${formatNumber(enemy.explosionDuration)} 秒。`);
    if (ability === 'dash') rules.push(`距离进入 ${formatNumber(enemy.dashTriggerRange)}px 后蓄力 ${formatNumber(enemy.dashChargeTime)} 秒并突进；突进速度 ${formatNumber(enemy.dashSpeed)}px/s，冷却 ${formatNumber(enemy.dashCooldownMin)}～${formatNumber(enemy.dashCooldownMax)} 秒。`);
    if (ability === 'nestSpawn') rules.push(`每 ${formatNumber(enemy.offspringInterval)} 秒召唤 ${formatNumber(enemy.offspringMin)}～${formatNumber(enemy.offspringMax)} 个子体。`);
    if (ability === 'accelerate') rules.push(`追击时持续加速，最高达到基础速度的 ${formatNumber(enemy.accelerationMax)} 倍。`);
    if (ability === 'maodieBomb') rules.push(`生成满 ${formatNumber(enemy.maodieAutoExplodeTime)} 秒后主动自爆；爆炸半径 ${formatNumber(enemy.explosionRadius)}px，造成 ${formatNumber(enemy.explosionDamage)} 点基础伤害。`);
    if (ability === 'milkDragon') rules.push(`生命降至 ${formatPercent(enemy.milkDragonPhase2HpRatio)} 后进入第二阶段；“狂笑之龙”在 ${formatNumber(enemy.milkDragonBarrageDuration)} 秒内发射 ${formatNumber(enemy.milkDragonBarrageCount)} 枚随机弹幕，冷却 ${formatNumber(enemy.milkDragonBarrageCooldown)} 秒。`);
    if (ability === 'maodieGod') rules.push(`最终领主，拥有召唤、触手、螺旋弹幕与二阶段神罚；小耄耋召唤持续 ${formatNumber(enemy.maodieSummonSkillDuration)} 秒，技能冷却 ${formatNumber(enemy.maodieSummonSkillCooldown)} 秒。`);
    if (ability === 'muscleDog') rules.push(`领主技能包含狗之突击、领域与二阶段狗之怒；突击预警 ${formatNumber(enemy.muscleRedEyeChargeTime)} 秒，位移过程 ${formatNumber(enemy.muscleRedEyeDashDuration)} 秒。`);
    if (ability === 'dogRoar') rules.push(`“大狗叫”蓄力 ${formatNumber(enemy.roarChargeTime)} 秒后释放长距离吼叫；“大狗嚼嚼嚼”在 ${formatNumber(enemy.chewTriggerRange)}px 内触发，冷却 ${formatNumber(enemy.chewCooldown)} 秒。`);
    return rules;
  }

  function enemyDetail(enemy) {
    const sheet = create('article', 'encyclopedia-detail-sheet enemy');
    sheet.append(identityHeader(enemy.imageSource, enemy.name?.slice(0, 1), enemy.name || enemy.key, enemyBadges(enemy)));
    const statList = create('dl', 'encyclopedia-stat-grid');
    const stats = [['基础生命值', enemy.hp], ['基础攻击', enemy.attackDamage], ['基础移速', `${formatNumber(enemy.speed)} px/s`], ['防御减伤', formatPercent(enemy.defense || 0)], ['击退抗性', formatPercent(enemy.resist || 0)], ['韧性', formatPercent(enemy.tenacity || 0)], ['碰撞体积', `${formatNumber(enemy.hitW)} × ${formatNumber(enemy.hitH)}`]];
    for (const [label, value] of stats) {
      appendText(statList, 'dt', '', label);
      appendText(statList, 'dd', '', value);
    }
    sheet.append(statList);
    const rules = create('div', 'encyclopedia-rules');
    appendText(rules, 'h4', '', '运行规则');
    const list = create('ul');
    for (const rule of enemyRules(enemy)) appendText(list, 'li', '', rule);
    rules.append(list);
    sheet.append(rules);
    return sheet;
  }

  function mechanismBadges(cardDef) {
    const badges = create('div', 'encyclopedia-badges');
    addBadge(badges, '机制卡', 'mechanism');
    addBadge(badges, cardDef.oneShot ? '单次获取' : `${cardDef.levels?.length || 0}级`);
    return badges;
  }

  function mechanismDetail(cardDef) {
    const sheet = create('article', 'encyclopedia-detail-sheet mechanism');
    sheet.append(identityHeader(cardDef.iconSource, cardDef.icon, cardDef.name, mechanismBadges(cardDef)));
    const levelBlock = create('section', 'encyclopedia-compact-levels');
    const count = cardDef.levels?.length || 0;
    appendText(levelBlock, 'div', 'encyclopedia-level-caption', cardDef.oneShot ? '效果' : Array.from({ length: count }, (_, index) => `LV${index + 1}`).join('\\'));
    appendText(levelBlock, 'p', '', compactLevelEffects(cardDef.levels));
    sheet.append(levelBlock);
    if (cardDef.max) {
      const evolve = create('div', 'encyclopedia-evolution');
      appendText(evolve, 'strong', '', '质变');
      appendText(evolve, 'p', '', cardDef.max);
      sheet.append(evolve);
    }
    return sheet;
  }

  function attributeBadges(def) {
    const badges = create('div', 'encyclopedia-badges');
    addBadge(badges, '属性卡', 'attribute');
    for (const label of itemRequirement(def)) addBadge(badges, label, 'requirement');
    return badges;
  }

  function attributeDetail(def) {
    const sheet = create('article', 'encyclopedia-detail-sheet attribute');
    sheet.append(identityHeader(def.iconSource, def.icon, def.name, attributeBadges(def)));
    const chain = create('ol', 'encyclopedia-level-chain item-chain');
    for (const [label, effects] of [['普通', def.normal], ['特殊', def.special], ['特级', def.premium]]) {
      const row = create('li');
      appendText(row, 'span', `encyclopedia-level-label ${label === '特级' ? 'premium' : ''}`, label);
      appendText(row, 'p', '', formatEffects(effects));
      chain.append(row);
    }
    sheet.append(chain);
    return sheet;
  }

  function entryButton(entry, key, kind) {
    const button = create('button', `encyclopedia-entry encyclopedia-${kind}-entry`);
    button.type = 'button';
    button.dataset.entryKey = key;
    button.setAttribute('aria-pressed', String(key === state.selectedKey));
    button.append(makeArtwork(entry.imageSource || entry.iconSource, entry.icon || entry.name?.slice(0, 1), entry.name));
    const copy = create('span', 'encyclopedia-entry-copy');
    appendText(copy, 'strong', '', entry.name || entry.key);
    if (kind === 'enemy') {
      copy.append(enemyBadges(entry));
      appendText(copy, 'small', '', `生命 ${formatNumber(entry.hp)} · 攻击 ${formatNumber(entry.attackDamage)} · 移速 ${formatNumber(entry.speed)}`);
    } else if (kind === 'mechanism') {
      copy.append(mechanismBadges(entry));
      appendText(copy, 'small', '', compactLevelEffects(entry.levels));
    } else {
      copy.append(attributeBadges(entry));
      appendText(copy, 'small', '', formatEffects(entry.normal));
    }
    button.append(copy);
    button.addEventListener('click', () => selectEntry(key, true));
    return button;
  }

  const entryKey = (entry, kind) => `${kind}:${entry.key ?? entry.id ?? entry.name}`;

  function renderDetail(entry, revealOnCompact = false) {
    detailBody.replaceChildren(entry && state.detailFactory ? state.detailFactory(entry) : create('div', 'encyclopedia-empty', '暂无详细资料'));
    detail.scrollTop = 0;
    if (revealOnCompact) content.classList.add('detail-open');
  }

  function selectEntry(key, revealOnCompact = false) {
    const selected = state.entries.find(item => item.key === key) || state.entries[0];
    if (!selected) return;
    state.selectedKey = selected.key;
    grid.querySelectorAll('[data-entry-key]').forEach(button => {
      const active = button.dataset.entryKey === state.selectedKey;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderDetail(selected.entry, revealOnCompact);
  }

  function renderEntries(entries, kind, detailFactory) {
    state.detailFactory = detailFactory;
    state.entries = entries.map(entry => ({ entry, key: entryKey(entry, kind) }));
    if (!state.entries.some(item => item.key === state.selectedKey)) state.selectedKey = state.entries[0]?.key || '';
    grid.replaceChildren();
    grid.classList.toggle('is-empty', !state.entries.length);
    content.classList.remove('detail-open');
    if (!state.entries.length) {
      const empty = create('div', 'encyclopedia-empty');
      appendText(empty, 'strong', '', '该分类的资料尚未收录');
      appendText(empty, 'span', '', '内容配置后会自动出现在这里。');
      grid.append(empty);
      detailBody.replaceChildren(create('div', 'encyclopedia-empty', '暂无详细资料'));
      return;
    }
    const fragment = document.createDocumentFragment();
    state.entries.forEach(item => fragment.append(entryButton(item.entry, item.key, kind)));
    grid.append(fragment);
    selectEntry(state.selectedKey, false);
  }

  function setFilterButtons(items, activeValue, onSelect) {
    filterTabs.replaceChildren();
    for (const item of items) {
      const button = create('button', `encyclopedia-filter${item.value === activeValue ? ' selected' : ''}`, item.label);
      button.type = 'button';
      button.role = 'tab';
      button.setAttribute('aria-selected', String(item.value === activeValue));
      button.addEventListener('click', () => onSelect(item.value));
      filterTabs.append(button);
    }
  }

  function renderEnemies() {
    const maps = state.data.maps || [];
    if (!maps.some(map => map.id === state.worldId)) state.worldId = maps[0]?.id || '';
    setFilterButtons(maps.map(map => ({ value: map.id, label: map.name })), state.worldId, value => {
      state.worldId = value;
      state.selectedKey = '';
      render();
    });
    const map = maps.find(item => item.id === state.worldId) || maps[0];
    const enemyMap = new Map((state.data.enemies || []).map(enemy => [enemy.key, enemy]));
    const entries = (map?.enemyKeys || []).map(key => enemyMap.get(key)).filter(Boolean);
    summaryTitle.textContent = map?.name || '敌人图鉴';
    summaryText.textContent = entries.length ? `共 ${entries.length} 种敌人 · 显示基础数值，不计算波次、精英或难度修正` : '该世界尚未配置正式敌人';
    renderEntries(entries, 'enemy', enemyDetail);
  }

  function renderCards() {
    setFilterButtons([{ value: 'mechanism', label: '机制卡' }, { value: 'attribute', label: '属性卡' }], state.cardType, value => {
      state.cardType = value;
      state.selectedKey = '';
      render();
    });
    const entries = state.cardType === 'mechanism' ? (state.data.cards || []) : (state.data.items || []);
    summaryTitle.textContent = state.cardType === 'mechanism' ? '机制卡' : '属性卡';
    summaryText.textContent = state.cardType === 'mechanism' ? `共 ${entries.length} 张 · 点击卡片查看合并等级链与质变效果` : `共 ${entries.length} 张 · 点击卡片查看普通、特殊与特级数值`;
    renderEntries(entries, state.cardType, state.cardType === 'mechanism' ? mechanismDetail : attributeDetail);
  }

  function render() {
    if (!state.data) return;
    sectionTabs.forEach(button => {
      const selected = button.dataset.encyclopediaSection === state.section;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-selected', String(selected));
    });
    grid.scrollTop = 0;
    if (state.section === 'enemies') renderEnemies();
    else renderCards();
  }

  function open() {
    state.data = getData();
    overlay.classList.add('visible');
    overlay.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('encyclopedia-open');
    if (!state.data) {
      grid.replaceChildren(create('div', 'encyclopedia-empty', '正在读取当前版本图鉴数据…'));
      setTimeout(() => {
        if (overlay.classList.contains('visible')) {
          state.data = getData();
          if (state.data) render();
        }
      }, 120);
    } else render();
    requestAnimationFrame(() => closeButton.focus({ preventScroll: true }));
  }

  function close() {
    overlay.classList.remove('visible');
    overlay.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('encyclopedia-open');
    content.classList.remove('detail-open');
    launcher.focus({ preventScroll: true });
  }

  launcher.addEventListener('click', open);
  closeButton.addEventListener('click', close);
  detailBackButton.addEventListener('click', () => {
    content.classList.remove('detail-open');
    grid.focus({ preventScroll: true });
  });
  sectionTabs.forEach(button => button.addEventListener('click', () => {
    state.section = button.dataset.encyclopediaSection;
    state.selectedKey = '';
    render();
  }));
  addEventListener('keydown', event => {
    if (!overlay.classList.contains('visible') || event.key !== 'Escape') return;
    event.preventDefault();
    if (content.classList.contains('detail-open')) content.classList.remove('detail-open');
    else close();
  });

  for (const scrollArea of [grid, detail]) {
    for (const type of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) scrollArea.addEventListener(type, event => event.stopPropagation(), { passive: true });
  }
})();
