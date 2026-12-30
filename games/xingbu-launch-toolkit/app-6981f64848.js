'use strict';

(function () {
  const data = window.launchToolkit;
  const store = window.launchStore;
  const main = document.querySelector('#main');
  const overlay = document.querySelector('#overlay');
  const startTime = Date.parse(data.launchAt);
  const saveKey = 'planet_launch_toolkit_collection_v1';
  const groups = Object.keys(data.categories);
  const rows = window.launchCatalog;
  const recipeRows = window.launchRecipes;
  const friendRows = Object.keys(data.neighborDetails).map(name => ({ name, group: 'friends', id: 'friends/' + data.neighborDetails[name].id }));
  const allRows = rows.concat(recipeRows, friendRows);
  const rowById = new Map(allRows.map(row => [row.id, row]));
  const tabs = { home: '开服', guide: '攻略', dex: '图鉴', recipes: '食谱', friends: '友邻', mine: '收集', events: '福利' };
  const giftsByName = new Map(data.neighborGifts.map(gift => [gift.name, gift]));
  const catalog = { group: 'all', area: 'all', time: 'all', habitat: 'all', weather: 'all', quality: 'all', grade: 'all', collected: 'all' };
  const recipeFilters = { kitchen: 'all', kind: 'all', friend: 'all', collected: 'all', query: '', selected: '' };
  const collectionOptions = { group: 'all', collected: 'yes' };
  const categories = groups.map(group => [group, data.categories[group].title]);
  const collectionCategories = categories.concat([['recipes', '食谱'], ['friends', '友邻']]);
  const friendBySlug = new Map(friendRows.map(row => [data.neighborDetails[row.name].id, row.name]));
  friendBySlug.set('nerina', '纳蕾娜');
  const recipeFriendNames = Array.from(new Set([].concat.apply([], recipeRows.map(recipeFriends))));
  const tracked = new Set();
  const changesDuringRead = new Map();
  let view = 'home';
  let guideTopic = 'start';
  let neighborName = '';
  const pageSize = 24;
  let visibleRows = pageSize;
  let query = '';
  let selectedRecord = '';
  let focusBeforeModal = null;
  let openRecordId = null;
  let canSave = false;
  let readComplete = false;
  let authorGuideSeen = false;
  let saving = false;
  let pendingSave = false;
  let saveNote = '正在读取收集记录…';
  let showCollectionThanks = false;

  function e(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }
  function sourceButton(id, label) {
    return '<button type="button" class="source-link" data-source="' + e(id) + '">' + e(label || '资料来源') + '</button>';
  }
  function guideButton(id, label) {
    return '<button type="button" class="text-button guide-shortcut" data-guide-article="' + e(id) + '">' + e(label) + '</button>';
  }
  function authorInvitation(message) {
    return `<aside class="author-invitation"><p>${e(message)}</p><button class="text-button" type="button" data-action="follow">关注作者</button></aside>`;
  }
  function specimenImage(row) {
    const tile = row.image && window.launchAtlas[row.image];
    if (!tile) return '<span class="no-specimen">来源未刊图</span>';
    const [sheet, column, line] = tile;
    return '<span class="specimen-clip"><img class="specimen" alt="' + e(row.name) + '" src="./assets/atlas/' + e(sheet) +
      '" loading="lazy" decoding="async" style="--tile-x:' + (-column * 100) + '%;--tile-y:' + (-line * 100) + '%"></span>';
  }
  function specimenFacts(row) {
    if (row.group === 'recipes') return [['厨具', row.kitchen], ['菜品分类', row.kind], ['记录配料', row.ingredients], ['体力恢复', row.energy]];
    if (row.group === 'crops') return [['分类','作物'], ['收获等级',row.grade.join('、')], ['记录版本',row.version]];
    const facts = [['栖息地',row.habitat], ['区域',row.area], ['时间',row.time]];
    if (row.weather) facts.push(['天气',row.weather]);
    return facts.concat([['品质',row.quality], ['记录尺寸',row.size], ['最高记录售价',row.price ? row.price + ' 碎钱' : ''], ['记录版本',row.version]]);
  }
  function factMarkup(row, css) {
    return '<dl class="' + css + '">' + specimenFacts(row).map(([label, value]) =>
      '<div><dt>' + e(label) + '</dt><dd>' + e(value || '未记录') + '</dd></div>').join('') + '</dl>';
  }
  function meter(count, total) {
    return '<span class="meter-rail" aria-hidden="true"><span class="meter-fill" style="width:' + (Math.round(count / total * 100) || 0) + '%"></span></span>';
  }
  function knownCount() { return allRows.filter(row => tracked.has(row.id)).length; }
  function counters() {
    return collectionCategories.map(([key, label]) => {
      const members = allRows.filter(row => row.group === key);
      const found = members.filter(row => tracked.has(row.id)).length;
      const body = `<span>${label}</span><strong>${found}<small>/${members.length}</small></strong>${meter(found, members.length)}`;
      return view === 'mine'
        ? `<button class="mini-progress" type="button" data-filter="group" data-value="${key}" aria-label="筛选${label}收集进度" aria-pressed="${collectionOptions.group === key}">${body}</button>`
        : `<div class="mini-progress">${body}</div>`;
    }).join('');
  }

  function recipeFriends(row) { return row.likedBy.concat(row.avoidedBy).map(id => friendBySlug.get(id)).filter(Boolean); }
  function residentId(id) { return 'residents/' + id.slice('friends/'.length); }
  function friendState(id) { return tracked.has(residentId(id)) ? 'resident' : tracked.has(id) ? 'met' : 'new'; }
  const friendStates = { new: '未结识', met: '已结识', resident: '已入住' };
  function relatedButtons(title, values, attribute) {
    if (!values.length) return '';
    return `<div class="related-row"><p>${title}</p><div class="guide-actions">${values.map(([id, label]) =>
      `<button class="text-button guide-shortcut" type="button" ${attribute}="${e(id)}">${e(label)}</button>`).join('')}</div></div>`;
  }
  function recipeLinks(row) {
    const people = slugs => slugs.map(slug => friendBySlug.get(slug)).filter(Boolean).map(name => [name, name]);
    const crops = row.crops.map(id => rowById.get(id)).filter(Boolean).map(crop => [crop.id, crop.name]);
    return relatedButtons('喜爱的友邻', people(row.likedBy), 'data-neighbor') +
      relatedButtons('不喜欢的友邻', people(row.avoidedBy), 'data-neighbor') +
      relatedButtons('使用作物', crops, 'data-record');
  }

  function home() {
    return `
      <section class="hero" aria-labelledby="launch-day">
        <div class="hero-copy">
          <span class="hero-label" id="timer-label">距离公测开服</span>
          <h2 id="launch-day">12.04 <span>09:00</span></h2>
          <p>北京时间 · PC / iOS / Android</p>
          <div class="countdown" id="countdown" aria-label="开服倒计时"></div>
        </div>
      </section>
      <section class="panel intro-panel" aria-labelledby="intro-title">
        <div class="section-heading"><h2 id="intro-title">开服须知</h2>${sourceButton('launch', '官方答疑')}</div>
        <p>《星布谷地》是米哈游的星球生活模拟游戏。种田、钓鱼、捕虫、赶海，和友邻一起建设星球。</p>
        <div class="brief"><span id="download-state">已开放预下载</span><span>测试玩家先卸载旧包</span></div>
        <button class="guide-entry" type="button" data-view="guide">
          <span><strong>开服攻略</strong><small>选星系、赚钱、每日事项和星海探索</small></span><span aria-hidden="true">查看</span>
        </button>
      </section>
      <section class="panel quick-codes" aria-labelledby="quick-codes-title">
        <div class="section-heading"><h2 id="quick-codes-title">国服兑换码</h2><button class="text-button" type="button" data-view="events">全部福利</button></div>
        ${data.codes.filter(item => item.region === 'cn' && !item.channel).map(item => codeRow(item, true)).join('')}
        <p class="copy-notice" data-copy-notice role="status" hidden></p>
      </section>
      ${authorInvitation('攻略和图鉴还会继续整理，关注作者一起等更新。')}
      <section class="panel summary-panel" aria-labelledby="summary-title">
        <div class="section-heading"><h2 id="summary-title">我的收集</h2><span class="count"><b>${knownCount()}</b> / ${allRows.length}</span></div>
        <div class="mini-grid">${counters()}</div>
        <button class="primary full" type="button" data-view="dex">打开图鉴</button>
      </section>`;
  }

  function guide() {
    return `
      <div class="page-title"><h2>开服攻略</h2><p>${data.guide.length} 篇攻略，可离线阅读</p></div>
      <div class="guide-topics" role="group" aria-label="攻略主题">${Object.keys(data.guideTopics).map(key => {
        const [label, description] = data.guideTopics[key];
        return `<button type="button" data-topic="${e(key)}" aria-pressed="${guideTopic === key}" aria-controls="guide-results"><strong>${e(label)}</strong><small>${e(description)}</small></button>`;
      }).join('')}</div>
      <div id="guide-results" aria-live="polite">${guideArticles()}</div>
      ${authorInvitation('这份攻略有帮到你吗？关注作者，后续更新不迷路。')}`;
  }

  function guideArticles() {
    return `<h3 class="result-heading">${e(data.guideTopics[guideTopic][0])}</h3>
      ${data.guide.filter(step => step.topic === guideTopic).map(step => `<section class="panel guide-stage">
          <h4${step.id ? ' id="guide-' + e(step.id) + '" tabindex="-1"' : ''}>${e(step.title)}</h4>
          ${step.tag ? '<span class="tag">' + e(step.tag) + '</span>' : ''}
          <ul>${step.points.map(point => '<li>' + e(point) + '</li>').join('')}</ul>
          ${step.source || step.extraSource || step.action ? `<div class="guide-actions">
            ${step.source ? sourceButton(step.source, '参考资料') : ''}
            ${step.extraSource ? sourceButton(step.extraSource[0], step.extraSource[1]) : ''}
            ${step.action ? '<button type="button" class="text-button guide-shortcut" data-view="' + e(step.action[0]) + '">' + e(step.action[1]) + '</button>' : ''}
          </div>` : ''}</section>`).join('')}`;
  }

  function friendCards() {
    const names = neighborName ? [neighborName] : Object.keys(data.neighborRoles);
    return names.map(name => {
      const profile = data.neighborDetails[name];
      const gift = giftsByName.get(name);
      const id = 'friends/' + profile.id;
      return `<section class="gift-card">
        <button class="neighbor-open" type="button" data-neighbor="${e(name)}" aria-label="查看${e(name)}档案">
          <img class="neighbor-portrait" src="./assets/neighbors/${e(profile.id)}.webp" alt="" loading="lazy" decoding="async">
          <strong>${e(name)}</strong><span>${e(data.neighborRoles[name])}</span>
        </button>
        <span class="tag friend-card-state" data-friend-progress="${e(id)}">${friendStates[friendState(id)]}</span>
        ${gift ? `<dl><div><dt>喜欢</dt><dd>${e(gift.likes)}</dd></div><div><dt>避开</dt><dd>${e(gift.avoids)}</dd></div>
          ${gift.example ? '<div><dt>例子</dt><dd>' + e(gift.example) + '</dd></div>' : ''}</dl>` : '<p class="gift-missing">暂缺赠礼记录</p>'}
      </section>`;
    }).join('');
  }

  function neighborRecord(name) {
    if (!Object.prototype.hasOwnProperty.call(data.neighborDetails, name)) return;
    const profile = data.neighborDetails[name];
    const id = 'friends/' + profile.id;
    const gift = giftsByName.get(name);
    const recipesFor = key => recipeRows.filter(row => row[key].some(slug => friendBySlug.get(slug) === name)).map(row => [row.id, row.name]);
    const facts = [['身份', data.neighborRoles[name]], ['英文名', profile.english],
      ['生日', profile.birthday], ['星系', profile.galaxy], ['日语配音', profile.voice]];
    const profileUrl = gift ? 'https://petitplanet101.com/zh-cn/neighbors/' + profile.id + '/' : data.sources.neighborProfiles[1];
    openRecordId = id;
    dialog(name, `
      <div class="neighbor-record">
        <img class="neighbor-portrait" src="./assets/neighbors/${e(profile.id)}.webp" alt="${e(name)}角色图">
        <dl class="neighbor-facts">${facts.filter(([, value]) => value).map(([label, value]) =>
          '<div><dt>' + e(label) + '</dt><dd>' + e(value) + '</dd></div>').join('')}</dl>
      </div>
      ${profile.description ? '<p class="neighbor-description">' + e(profile.description) + '</p>' : ''}
      ${profile.birthday || profile.galaxy ? '<p class="tiny">生日与星系为社区历史记录。</p>' : ''}
      <div class="segment" role="group" aria-label="友邻收集状态">${Object.keys(friendStates).map(state =>
        `<button class="pill" type="button" data-friend-state="${state}" aria-pressed="${friendState(id) === state}">${friendStates[state]}</button>`).join('')}</div>
      <section class="neighbor-gifts"><h3>送礼参考</h3>
        ${gift ? `<dl class="neighbor-facts">
          <div><dt>喜欢</dt><dd>${e(gift.likes)}</dd></div>
          <div><dt>避开</dt><dd>${e(gift.avoids)}</dd></div>
          ${gift.example ? '<div><dt>礼物例子</dt><dd>' + e(gift.example) + '</dd></div>' : ''}
          </dl><p class="tiny">连接测试记录，赠送前请核对游戏内的标签。</p>` : '<p>暂缺赠礼记录。</p>'}
      </section>
      ${relatedButtons('喜欢的料理', recipesFor('likedBy'), 'data-record')}
      ${relatedButtons('不喜欢的料理', recipesFor('avoidedBy'), 'data-record')}
      <div class="guide-actions">
        ${guideButton('meet-neighbors', '如何结识友邻')}
        ${gift ? guideButton('cooking-ingredients', '烹饪攻略') : ''}
        ${profile.birthday || profile.galaxy ? sourceButton('neighborFacts', '生日与星系出处') : ''}
      </div>
      <p class="tiny">角色图 © 米哈游 · 档案来源</p>
      <p class="reference selectable">${e(profileUrl)}</p>
      ${authorInvitation('想看更多友邻资料？关注作者等更新。')}`);
  }

  function friends() {
    const names = Object.keys(data.neighborRoles);
    return `<div class="page-title"><h2>友邻图鉴</h2><p>${names.length} 位角色 · ${data.neighborGifts.length} 位有送礼资料</p></div>
      ${dexSections()}
      <div class="panel gift-guide">
        <label class="filter"><span>按名字查找</span><select id="neighbor-name"><option value="">全部角色</option>${names.map(name => '<option' + (name === neighborName ? ' selected' : '') + '>' + e(name) + '</option>').join('')}</select></label>
        <p>送礼偏好来自连接测试，赠送前请核对游戏内的标签。</p>
        <div class="gift-list" id="neighbor-list" aria-live="polite">${friendCards()}</div>
        <div class="guide-actions">${guideButton('meet-neighbors', '如何结识友邻')}${guideButton('give-gifts', '送礼攻略')}${sourceButton('neighborProfiles', '角色资料')}</div>
      </div>`;
  }
  function dexSections() {
    return `<div class="segment" role="group" aria-label="图鉴分区">
      <button class="pill" type="button" data-view="dex" aria-pressed="${view === 'dex'}">生物与作物</button>
      <button class="pill" type="button" data-view="recipes" aria-pressed="${view === 'recipes'}">食谱</button>
      <button class="pill" type="button" data-view="friends" aria-pressed="${view === 'friends'}">友邻</button>
    </div>`;
  }

  function choices(items, current, filter) {
    return `<div class="segment" role="group" aria-label="${filter === 'group' ? '图鉴分类' : '收集状态'}">
      ${items.map(([key, label]) => `<button class="pill" type="button" data-filter="${filter}" data-value="${key}" aria-pressed="${current === key}">${e(label)}</button>`).join('')}
    </div>`;
  }
  function distinct(items, key) {
    const values = new Set();
    items.forEach(row => [].concat(row[key]).filter(Boolean).forEach(value => values.add(value)));
    return Array.from(values);
  }
  function dropdown(name, label, options, current) {
    return `<label class="filter"><span>${label}</span><select data-select="${name}">
      <option value="all">不限</option>${options.map(option => {
        const [value, text] = Array.isArray(option) ? option : [option, option];
        return `<option value="${e(value)}"${value === current ? ' selected' : ''}>${e(text)}</option>`;
      }).join('')}
    </select></label>`;
  }
  function subset(group) { return group === 'all' ? rows : rows.filter(row => row.group === group); }
  function filtered() {
    if (view === 'recipes') {
      const filters = recipeFilters;
      return recipeRows.filter(row =>
        (filters.kitchen === 'all' || row.kitchen === filters.kitchen) &&
        (filters.kind === 'all' || row.kind === filters.kind) &&
        (filters.friend === 'all' || recipeFriends(row).includes(filters.friend)) &&
        (filters.collected === 'all' || tracked.has(row.id) === (filters.collected === 'yes')) &&
        (!filters.selected || row.id === filters.selected) &&
        (!filters.query || [row.name, row.original, row.ingredients].concat(recipeFriends(row)).join(' ').toLowerCase().includes(filters.query)));
    }
    if (view === 'mine') {
      const { group, collected } = collectionOptions;
      return allRows.filter(row => (group === 'all' || group === row.group) &&
        (collected === 'resident' ? row.group === 'friends' && friendState(row.id) === 'resident' :
          tracked.has(row.id) === (collected === 'yes')));
    }
    const filters = catalog;
    return subset(filters.group).filter(row => {
      if (filters.collected !== 'all' && tracked.has(row.id) !== (filters.collected === 'yes')) return false;
      if (selectedRecord && row.id !== selectedRecord) return false;
      if (query && !(row.name + ' ' + row.original).toLowerCase().includes(query)) return false;
      const matchArea = catalog.area === 'all' || row.area === '所有区域' || row.area === catalog.area ||
        row.area.startsWith(catalog.area + ' ');
      const matchTime = catalog.time === 'all' || row.time === '全天' || row.time === catalog.time;
      const matchWeather = catalog.weather === 'all' || row.weather === '所有天气' || row.weather === catalog.weather;
      const matchGrade = catalog.grade === 'all' || row.grade.includes(catalog.grade);
      const matchQuality = catalog.quality === 'all' || row.quality === catalog.quality;
      return matchArea && matchTime && matchWeather && matchGrade && matchQuality && (catalog.habitat === 'all' || row.habitat === catalog.habitat);
    });
  }
  function catalogSearch(available) {
    const isRecipe = view === 'recipes';
    if (!store.fixedCatalogSearch) {
      return '<label class="search"><input id="catalog-search" type="search" aria-label="' + (isRecipe ? '搜索食谱' : '搜索图鉴名称') +
        '" placeholder="' + (isRecipe ? '搜索菜名、食材或友邻' : '搜索中文或原名') + '" value="' + e(isRecipe ? recipeFilters.query : query) + '" autocomplete="off"></label>';
    }
    const items = available.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    return `<label class="filter search"><span>图鉴名称</span><select id="catalog-name" aria-label="按名称选条目">
      <option value="">全部名称</option>
      ${items.map(row => '<option value="' + e(row.id) + '"' + (row.id === (isRecipe ? recipeFilters.selected : selectedRecord) ? ' selected' : '') + '>' + e(row.name) + '</option>').join('')}
    </select></label>`;
  }
  function rowMarkup(row) {
    if (row.group === 'friends') {
      const profile = data.neighborDetails[row.name];
      return `<article class="creature-card"><button class="row-open" type="button" data-neighbor="${e(row.name)}" aria-label="查看 ${e(row.name)}">
        <img class="neighbor-portrait" src="./assets/neighbors/${e(profile.id)}.webp" alt="" loading="lazy"><strong>${e(row.name)}</strong></button>
        <p>${e(data.neighborRoles[row.name])}</p><div class="card-end"><span class="tag">${friendStates[friendState(row.id)]}</span></div></article>`;
    }
    const checked = tracked.has(row.id);
    const recipe = row.group === 'recipes';
    const toggleLabel = recipe ? (checked ? '取消做过' : '标记做过') : (checked ? '取消收集' : '标记收集');
    return `<article class="creature-card">
      <button class="row-open" type="button" data-record="${e(row.id)}" aria-label="查看 ${e(row.name)}">
        <span class="specimen-frame">${specimenImage(row)}</span><strong>${e(row.name)}</strong></button>
      ${factMarkup(row, 'card-facts')}
      ${recipe ? recipeLinks(row) : ''}
      <div class="card-end"><button class="check ${checked ? 'checked' : ''}" type="button" data-toggle="${e(row.id)}"
        aria-pressed="${checked}" aria-label="${toggleLabel} ${e(row.name)}">${checked ? (recipe ? '已做过' : '已收集') : toggleLabel}</button></div>
    </article>`;
  }
  function listRows() {
    const items = filtered();
    const results = document.querySelector('#results');
    const count = document.querySelector('#results-count');
    if (!results || !count) return;
    count.textContent = items.length + ' 条记录';
    results.innerHTML = items.length ? items.slice(0, visibleRows).map(rowMarkup).join('') +
      (items.length > visibleRows ? '<button class="text-button more" type="button" data-action="more">显示更多（' + visibleRows + ' / ' + items.length + '）</button>' : '') :
      `<div class="empty"><strong>${view === 'mine' && collectionOptions.collected === 'yes' && !knownCount() ? '还没有已收集记录' : '没有符合条件的条目'}</strong>
      <p>${view !== 'mine' ? '试试修改关键词或筛选条件。' : '在图鉴标记食谱和发现，或打开档案记录友邻状态。'}</p>
      ${view !== 'mine' ? '<button type="button" class="text-button" data-action="reset">清除筛选</button>' : '<button type="button" class="text-button" data-view="dex">去图鉴</button>'}</div>`;
  }
  function dex() {
    const available = subset(catalog.group);
    return `
      <div class="page-title"><h2>星布谷地图鉴</h2><p>查鱼、虫、赶海生物与作物，记录收集进度。</p></div>
      ${dexSections()}
      ${choices([['all','全部']].concat(categories), catalog.group, 'group')}
      ${catalogSearch(available)}
      <div class="filters">
        ${catalog.group === 'crops' ? dropdown('grade','收获等级', distinct(available, 'grade'), catalog.grade) :
          dropdown('area','星系 / 区域', distinct(available, 'area').filter(value => value !== '所有区域'), catalog.area) +
          dropdown('time','出没时段', ['白天','夜晚'], catalog.time) +
          dropdown('habitat','生境', distinct(available, 'habitat'), catalog.habitat) +
          dropdown('weather','天气', distinct(available, 'weather').filter(value => value !== '所有天气'), catalog.weather) +
          dropdown('quality','品质', distinct(available, 'quality'), catalog.quality)}
        ${dropdown('collected','收集状态', [['yes','已收集'],['no','未收集']], catalog.collected)}
      </div>
      <div class="callout">公开历史资料，版本见条目详情。缺失条件按未记录显示。</div>
      ${storageMessage()}
      <div id="collection-follow"${showCollectionThanks ? '' : ' hidden'}>${authorInvitation('关注作者，看看更多星球小工具。')}</div>
      <div class="result-head"><span id="results-count" aria-live="polite"></span><button type="button" class="text-button" data-action="reset">清除筛选</button></div>
      <div id="results" class="results"></div>
      ${authorInvitation('图鉴慢慢集齐，关注作者看看还有哪些好用的小工具。')}`;
  }
  function mine() {
    return `
      <div class="page-title"><h2>我的收集清单</h2><p>记录生物、作物、做过的菜和结识的友邻。</p></div>
      <section class="panel summary-panel">
        <div class="section-heading"><h2>收集进度</h2><span class="count"><b>${knownCount()}</b> / ${allRows.length}</span></div>
        <div class="mini-grid">${counters()}</div>
        <p class="neighbor-progress">友邻已入住 <b>${friendRows.filter(row => friendState(row.id) === 'resident').length}</b> / ${friendRows.length}</p>
        ${storageMessage()}
      </section>
      ${authorInvitation('收集路上别走丢，关注作者蹲后续图鉴和实用工具。')}
      ${choices([['yes','已收集'],['no','待收集']].concat(collectionOptions.group === 'friends' || collectionOptions.group === 'all' ? [['resident','已入住']] : []), collectionOptions.collected, 'collected')}
      ${choices([['all','全部']].concat(collectionCategories), collectionOptions.group, 'group')}
      <div class="result-head"><span id="results-count" aria-live="polite"></span></div>
      <div id="results" class="results"></div>`;
  }
  function recipes() {
    return `<div class="page-title"><h2>食谱图鉴</h2><p>菜名为参考译名。配料与数值属于历史记录。</p></div>${dexSections()}
      ${catalogSearch(recipeRows)}
      <div class="filters">
        ${dropdown('kitchen', '厨具', distinct(recipeRows, 'kitchen'), recipeFilters.kitchen)}
        ${dropdown('kind', '菜品分类', distinct(recipeRows, 'kind'), recipeFilters.kind)}
        ${dropdown('friend', '相关友邻', recipeFriendNames, recipeFilters.friend)}
        ${dropdown('collected', '收集状态', [['yes','已收集'],['no','未收集']], recipeFilters.collected)}
      </div>${storageMessage()}
      <div id="collection-follow"${showCollectionThanks ? '' : ' hidden'}>${authorInvitation('关注作者，之后一起收集更多食谱。')}</div>
      <div class="result-head"><span id="results-count" aria-live="polite"></span><button class="text-button" type="button" data-action="reset">清除筛选</button></div>
      <div id="results" class="results"></div>
      ${authorInvitation('食谱和友邻资料持续整理中，关注作者获取更新。')}`;
  }
  function storageMessage() {
    return `<p class="store-label" id="save-note" role="status"></p>
      <button class="text-button retry" id="retry-save" type="button" data-action="retry-save" hidden>重试保存</button>`;
  }
  function codeRow(item, compact) {
    return `<article class="code-card${compact ? ' code-compact' : ''}">
      <div class="code-main">
        <div class="code-label"><span class="tag">${e(item.label)}</span><span class="code-status" data-code-state="${e(item.code)}"></span></div>
        <code class="selectable">${e(item.code)}</code>
        <p>${e(item.reward)}${compact ? '' : ' · ' + e(item.deadline)}</p>
      </div>
      <button class="copy-button" type="button" data-copy-code="${e(item.code)}" aria-label="复制 ${e(item.code)}">复制</button>
      ${compact ? '' : '<div class="code-source">' + sourceButton(item.source, '出处') + '</div>'}
    </article>`;
  }
  function events() {
    return `
      <div class="page-title"><h2>公测福利</h2><p>兑换码、渠道礼包和活动资讯</p></div>
      <section class="panel info"><div class="section-heading"><h2>兑换码</h2>${sourceButton('redemption', '兑换说明')}</div>
        <p>游戏内「设置 → 账号 → 兑换码」，随后检查飞件箱。</p>
        ${data.codes.filter(item => !item.channel).map(item => codeRow(item, false)).join('')}
        <p class="copy-notice" data-copy-notice role="status" hidden></p>
      </section>
      <section class="panel info channel-codes"><div class="section-heading"><h2>渠道头像码</h2></div>
        <p>社区汇总。适用客户端、账号条件和有效期请以各渠道规则与游戏兑换结果为准。</p>
        ${data.codes.filter(item => item.channel).map(item => codeRow(item, false)).join('')}
        <p class="copy-notice" data-copy-notice role="status" hidden></p>
      </section>
      <section class="panel info"><div class="section-heading"><h2>活动资讯</h2></div>
        ${data.events.map(item => `<article class="event-row"><span class="tag">${e(item.tag)}</span><h3>${e(item.title)}</h3><p>${e(item.text)}</p>${sourceButton(item.source, '出处')}</article>`).join('')}
      </section>
      ${authorInvitation('兑换码和活动会继续留意，关注作者一起蹲新福利。')}`;
  }
  function refreshClock() {
    if (document.hidden) return;
    const now = Date.now();
    const display = document.querySelector('#countdown');
    if (display) {
      const remaining = Math.max(0, Math.ceil((startTime - now) / 1000));
      const label = document.querySelector('#timer-label');
      label.textContent = remaining ? '距离公测开服' : '公测已到开服时间';
      document.querySelector('#download-state').textContent = remaining ? '已开放预下载' : '查看公测客户端';
      const parts = [[Math.floor(remaining / 86400), '天'], [Math.floor(remaining / 3600) % 24, '时'], [Math.floor(remaining / 60) % 60, '分'], [remaining % 60, '秒']];
      display.innerHTML = remaining ? parts.map(([value, unit]) => '<span><b>' + String(value).padStart(2, '0') + '</b>' + unit + '</span>').join('') : '<span class="launch-ready">可在游戏内查看服务器状态</span>';
    }
    data.codes.forEach(item => {
      const badge = document.querySelector('[data-code-state="' + item.code + '"]');
      if (!badge) return;
      badge.textContent = item.channel ? '待实测' : item.end && now >= Date.parse(item.end) ? '已过公告期限' : now < startTime ? '待开服' : '以游戏兑换为准';
    });
  }
  function render() {
    document.querySelector('.shell').classList.toggle('catalog-wide', view === 'dex' || view === 'recipes' || view === 'mine');
    document.querySelectorAll('.dock [data-view]').forEach(button => {
      if (button.dataset.view === (view === 'friends' || view === 'recipes' ? 'dex' : view)) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    main.innerHTML = ({ home, guide, friends, dex, recipes, mine, events }[view])();
    if (view === 'dex' || view === 'recipes' || view === 'mine') listRows();
    main.querySelectorAll('[data-friend-progress]').forEach(badge => { badge.textContent = friendStates[friendState(badge.dataset.friendProgress)]; });
    updateSaveNote();
    refreshClock();
  }
  function route(next) {
    if (!Object.prototype.hasOwnProperty.call(tabs, next)) return;
    view = next;
    visibleRows = pageSize;
    render();
    window.scrollTo(0, 0);
    main.focus();
    if (next === 'dex') maybeShowAuthorGuide();
  }
  function openGuideArticle(id) {
    const article = data.guide.find(step => step.id === id);
    if (!article) return;
    if (!overlay.hidden) close();
    guideTopic = article.topic;
    route('guide');
    const heading = document.getElementById('guide-' + article.id);
    heading.scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
  }

  function maybeShowAuthorGuide() {
    if (!readComplete || authorGuideSeen || view !== 'dex' || !overlay.hidden) return;
    authorGuideSeen = true;
    showAuthorGuide(true);
    pendingSave = true;
    void flush();
  }
  function showAuthorGuide(fromCatalog) {
    openRecordId = null;
    const authorHelp = store.authorHelp
      ? e(store.authorHelp) : '在小红书里点右上角「···」，再点作者旁边的<strong>「关注」</strong>。';
    const canOpen = typeof store.canOpenAuthor === 'function' && store.canOpenAuthor();
    dialog('关注作者', `
      <p>喜欢这个工具箱？关注作者，来看攻略更新和《星布谷地星球人格测试》。</p>
      <div class="author-actions">
        <button class="primary full" type="button" data-action="author-space" aria-controls="author-steps" aria-expanded="false">去关注作者</button>
        <p class="author-steps" id="author-steps" tabindex="-1" hidden>${authorHelp}</p>
        <button class="text-button author-done" type="button" data-action="close">${fromCatalog ? '继续看图鉴' : '知道了'}</button>
      </div>`);
  }
  function showAuthorSteps(button) {
    const steps = overlay.querySelector('#author-steps');
    if (!button.isConnected || !steps) return;
    steps.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    steps.focus();
  }
  async function openAuthorSpace(button) {
    if (typeof store.canOpenAuthor !== 'function' || !store.canOpenAuthor()) {
      showAuthorSteps(button);
      return;
    }
    button.disabled = true;
    try {
      await store.openAuthor();
    } catch (error) {
      showAuthorSteps(button);
    } finally {
      button.disabled = false;
    }
  }
  function updateSaveNote() {
    const note = document.querySelector('#save-note');
    if (note) {
      note.textContent = saveNote;
      note.hidden = (view === 'dex' || view === 'recipes') && canSave && !saving && !pendingSave;
    }
    const retry = document.querySelector('#retry-save');
    if (retry) retry.hidden = !(canSave && !saving && pendingSave);
  }
  async function flush() {
    if (saving || !pendingSave || !canSave) return;
    saving = true;
    saveNote = '正在保存收集记录…';
    updateSaveNote();
    try {
      while (pendingSave) {
        pendingSave = false;
        await store.write(saveKey, JSON.stringify({ version: 1, ids: Array.from(tracked).sort(), authorGuideSeen }));
      }
      saveNote = '收集进度已保存至' + store.label;
    } catch (error) {
      pendingSave = true;
      saveNote = '保存暂未确认，可以重试。';
    } finally {
      saving = false;
      updateSaveNote();
    }
  }
  async function hydrate() {
    try {
      const raw = await store.read(saveKey);
      const saved = raw ? JSON.parse(raw) : { version: 1, ids: [] };
      if (!saved || saved.version !== 1 || !Array.isArray(saved.ids) || saved.ids.some(id => typeof id !== 'string')) throw new Error('收集记录无效');
      authorGuideSeen = saved.authorGuideSeen === true;
      saved.ids.forEach(id => { tracked.add(id); });
      changesDuringRead.forEach((checked, id) => {
        if (checked) tracked.add(id); else tracked.delete(id);
      });
      canSave = true;
      saveNote = '收集进度保存至' + store.label;
    } catch (error) {
      saveNote = '存储暂不可用，本次记录仅保留在当前页面。';
    }
    readComplete = true;
    changesDuringRead.clear();
    refreshProgress();
    maybeShowAuthorGuide();
    void flush();
  }
  function refreshProgress() {
    // Keep controls and focus in place while async storage updates the record list.
    const summary = main.querySelector('.summary-panel');
    if (summary) {
      summary.querySelector('.count b').textContent = knownCount();
      summary.querySelector('.mini-grid').innerHTML = counters();
      const residents = summary.querySelector('.neighbor-progress b');
      if (residents) residents.textContent = friendRows.filter(row => friendState(row.id) === 'resident').length;
    }
    if (view === 'dex' || view === 'recipes' || view === 'mine') listRows();
    if (openRecordId) {
      const button = overlay.querySelector('[data-dialog-toggle]');
      if (button) {
        const recipe = rowById.get(openRecordId).group === 'recipes';
        button.textContent = tracked.has(openRecordId) ? (recipe ? '取消已做过' : '取消已收集') : (recipe ? '标记已做过' : '标记已收集');
        button.setAttribute('aria-pressed', String(tracked.has(openRecordId)));
      }
      overlay.querySelectorAll('[data-friend-state]').forEach(control => {
        control.setAttribute('aria-pressed', String(control.dataset.friendState === friendState(openRecordId)));
      });
    }
    updateSaveNote();
  }
  function setTracked(id, checked) {
    if (checked) tracked.add(id); else tracked.delete(id);
    if (!readComplete) changesDuringRead.set(id, checked);
  }
  function markFriend(state) {
    const row = rowById.get(openRecordId);
    if (!row || row.group !== 'friends' || !Object.prototype.hasOwnProperty.call(friendStates, state)) return;
    setTracked(row.id, state !== 'new');
    setTracked(residentId(row.id), state === 'resident');
    pendingSave = true;
    refreshProgress();
    void flush();
  }
  function toggle(id, fromModal) {
    const row = rowById.get(id);
    if (!row || row.group === 'friends') return;
    setTracked(id, !tracked.has(id));
    if (tracked.has(id) && !showCollectionThanks) {
      showCollectionThanks = true;
      const note = main.querySelector('#collection-follow');
      if (note) note.hidden = false;
    }
    pendingSave = true;
    refreshProgress();
    if (!fromModal) {
      const candidate = main.querySelector('[data-toggle="' + id + '"]') || main.querySelector('#results-count');
      if (candidate && candidate === main.querySelector('#results-count')) candidate.tabIndex = -1;
      if (candidate) candidate.focus();
    }
    void flush();
  }

  function dialog(title, markup) {
    if (overlay.hidden) focusBeforeModal = document.activeElement;
    overlay.innerHTML = `<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div class="section-heading"><h2 id="dialog-title">${e(title)}</h2>
      <button class="close" type="button" data-action="close">关闭</button></div>${markup}</section>`;
    overlay.hidden = false;
    document.body.classList.add('has-dialog');
    overlay.querySelector('.close').focus();
  }
  function close() {
    overlay.hidden = true;
    overlay.innerHTML = '';
    openRecordId = null;
    document.body.classList.remove('has-dialog');
    if (focusBeforeModal && focusBeforeModal.isConnected) focusBeforeModal.focus();
    else main.focus();
  }
  async function copyCode(button) {
    const item = data.codes.find(code => code.code === button.dataset.copyCode);
    if (!item) return;
    const notice = button.closest('.panel').querySelector('[data-copy-notice]');
    const copied = typeof store.copyText === 'function' && await store.copyText(item.code);
    if (!button.isConnected || !overlay.hidden) return;
    if (copied) {
      if (notice) {
        notice.textContent = '已复制 ' + item.code;
        notice.hidden = false;
      }
      return;
    }
    dialog('复制兑换码', `
      <p>长按下方兑换码，在系统菜单里点「复制」。</p>
      <code class="copy-value selectable" tabindex="-1">${e(item.code)}</code>
      <p class="tiny">${e(item.label)} · 游戏内「设置 → 账号 → 兑换码」</p>`);
    const code = overlay.querySelector('.copy-value');
    code.addEventListener('click', () => selectCode(code));
    selectCode(code);
  }
  function selectCode(code) {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  function record(id) {
    const row = rowById.get(id);
    if (!row) return;
    if (row.group === 'friends') { neighborRecord(row.name); return; }
    openRecordId = id;
    const recipe = row.group === 'recipes';
    const checked = tracked.has(id);
    dialog(row.name, `
      <div class="record-intro"><span class="specimen-frame">${specimenImage(row)}</span>
        <p><small>${row.image ? '图鉴配图来源见下方 · ' : ''}中文名称为参考译名</small></p></div>
      ${factMarkup(row, 'record-details')}
      ${recipe ? `<p class="tiny">记录版本 · ${e(row.version || '来源未注明版本')}</p>${recipeLinks(row)}` : ''}
      <p class="callout">公测条件请以游戏内为准。</p>
      <p class="tiny">出处 · ${e(data.sources[row.group][0])}</p>
      <button type="button" class="primary full dialog-toggle" data-dialog-toggle="${e(id)}" aria-pressed="${checked}">${checked ? (recipe ? '取消已做过' : '取消已收集') : (recipe ? '标记已做过' : '标记已收集')}</button>
      ${authorInvitation(recipe ? '这道菜帮到你了？关注作者，继续找好吃的。' : '查到了想找的条目？关注作者，继续补图鉴。')}`);
  }
  function sources(id) {
    const items = id && data.sources[id] ? [data.sources[id]] : Object.keys(data.sources).map(key => data.sources[key]);
    openRecordId = null;
    dialog('资料来源', `
      ${items.some(([, url]) => url) ? '<p class="tiny">可以长按选中网址，复制到浏览器查看原文。</p>' : ''}
      ${items.map(([title, url]) => '<div class="source-row"><strong>' + e(title) + '</strong>' +
        (url ? '<p class="reference selectable">' + e(url) + '</p>' : '') + '</div>').join('')}
      ${id ? '' : '<p class="tiny">历史记录来自 Petit Planet DB 与 The Petit Planet Wiki。中文名称为本工具整理的参考译名，条目配图保留来源记录。游戏素材权利归原权利人。</p>'}`);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (event.target === overlay) close();
    if (!button || (!overlay.hidden && !overlay.contains(button))) return;
    const target = button.dataset;
    if (target.guideArticle) { openGuideArticle(target.guideArticle); return; }
    if (target.view) route(target.view);
    if (target.copyCode) void copyCode(button);
    if (target.source) sources(target.source);
    if (view === 'guide' && Object.prototype.hasOwnProperty.call(data.guideTopics, target.topic)) {
      guideTopic = target.topic;
      main.querySelectorAll('[data-topic]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      main.querySelector('#guide-results').innerHTML = guideArticles();
    }
    if (target.record) record(target.record);
    if (target.neighbor) neighborRecord(target.neighbor);
    if (target.friendState) markFriend(target.friendState);
    if (target.toggle) toggle(target.toggle, false);
    if (target.dialogToggle) toggle(target.dialogToggle, true);
    if (target.filter) {
      const filters = view === 'mine' ? collectionOptions : catalog;
      filters[target.filter] = target.value;
      if (view === 'mine' && !['all', 'friends'].includes(filters.group) && filters.collected === 'resident') filters.collected = 'yes';
      if (view === 'dex') ['area','time','habitat','weather','quality','grade'].forEach(key => { catalog[key] = 'all'; });
      if (view === 'dex') selectedRecord = '';
      visibleRows = pageSize;
      render();
      const current = main.querySelector('[data-filter="' + target.filter + '"][aria-pressed="true"]');
      if (current) current.focus();
    }
    if (target.action === 'close') close();
    if (target.action === 'sources') sources();
    if (target.action === 'follow') showAuthorGuide(false);
    if (target.action === 'author-space') void openAuthorSpace(button);
    if (target.action === 'reset') {
      if (view === 'recipes') Object.assign(recipeFilters, { kitchen: 'all', kind: 'all', friend: 'all', collected: 'all', query: '', selected: '' });
      else {
        Object.keys(catalog).forEach(key => { catalog[key] = 'all'; });
        query = '';
        selectedRecord = '';
      }
      visibleRows = pageSize;
      render();
    }
    if (target.action === 'more') {
      const previousCount = visibleRows;
      visibleRows += pageSize;
      listRows();
      const firstNew = main.querySelectorAll('.row-open')[previousCount];
      if (firstNew) firstNew.focus();
    }
    if (target.action === 'retry-save') void flush();
  });
  main.addEventListener('change', event => {
    const select = event.target;
    if (select.id === 'neighbor-name' && view === 'friends') {
      neighborName = select.value;
      main.querySelector('#neighbor-list').innerHTML = friendCards();
      return;
    }
    if (select.id === 'catalog-name' && (view === 'dex' || view === 'recipes')) {
      if (view === 'recipes') recipeFilters.selected = select.value;
      else selectedRecord = select.value;
      visibleRows = pageSize;
      listRows();
      return;
    }
    if (!select.dataset.select || (view !== 'dex' && view !== 'recipes')) return;
    const filters = view === 'recipes' ? recipeFilters : catalog;
    filters[select.dataset.select] = select.value;
    visibleRows = pageSize;
    listRows();
  });
  main.addEventListener('input', event => {
    if (event.target.id !== 'catalog-search') return;
    const value = event.target.value.trim().toLowerCase();
    if (view === 'recipes') recipeFilters.query = value;
    else query = value;
    visibleRows = pageSize;
    listRows();
  });
  document.addEventListener('keydown', event => {
    if (overlay.hidden) return;
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    const buttons = overlay.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('visibilitychange', refreshClock);
  setInterval(refreshClock, 1000);
  render();
  void hydrate();
}());
