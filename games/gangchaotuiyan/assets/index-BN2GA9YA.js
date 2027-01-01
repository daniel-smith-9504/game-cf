(function () {
  'use strict';

  const win = window;
  // The Bilibili page embeds the game on a separate origin. These are the two
  // production frame origins accepted by the platform's toy-host.js.
  const toyFrames = ['www.bilibilitoy.com', 'www.bebox.net'];
  const onToy = () => location.protocol === 'https:' && ((!location.port && toyFrames.includes(location.hostname)) ||
      ['bilibili.com', 'bilibili.net', 'hdslb.com'].some(domain => location.hostname === domain || location.hostname.endsWith('.' + domain)));
  let loading;
  let sdkReady;
  function loadToy() {
      if (win.toy || !onToy())
          return Promise.resolve();
      if (loading)
          return loading;
      // Startup and a quick first tap share one download. A failed download can
      // be retried by the next check without refreshing the player's game.
      loading = new Promise(resolve => {
          const script = document.createElement('script');
          const finish = () => {
              clearTimeout(timer);
              script.onload = script.onerror = null;
              if (!win.toy)
                  script.remove();
              resolve();
          };
          const timer = window.setTimeout(finish, 6000);
          try {
              script.referrerPolicy = 'no-referrer';
              script.src = '../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
              script.async = true;
              script.onload = script.onerror = finish;
              document.head.append(script);
          }
          catch {
              finish();
          }
      }).then(() => {
          loading = undefined;
          if (win.toy)
              sdkReady === null || sdkReady === void 0 ? void 0 : sdkReady();
      });
      return loading;
  }
  function connect(resize) {
      var _a;
      let safe;
      let viewport, timer = 0, frame = 0, revision = 0;
      function apply(s) {
          if (s === null || s === void 0 ? void 0 : s.safeArea)
              safe = s.safeArea;
          if (s === null || s === void 0 ? void 0 : s.viewport)
              viewport = s.viewport;
          const root = document.documentElement;
          const embedded = !!win.toy || onToy() || window.top !== window;
          const size = (k, fallback) => {
              const v = viewport === null || viewport === void 0 ? void 0 : viewport[k];
              // Ignore transient 1px placeholders, stale rotation sizes and non-CSS units.
              return v && Number.isFinite(v) && v >= 160 ? Math.min(fallback, v) : fallback;
          };
          const h = size('height', innerHeight), w = size('width', innerWidth);
          root.classList.toggle('embedded', embedded);
          // Some hosts initially send zeros while the player chrome is already visible.
          const reserve = embedded && h > 575 && h > w ? Math.min(104, Math.round(h * .123)) : 0;
          root.style.setProperty('--cover', reserve + 'px');
          for (const k of ['top', 'bottom', 'left', 'right']) {
              const v = safe === null || safe === void 0 ? void 0 : safe[k];
              root.style.setProperty('--' + k, 'max(' + Math.min((k === 'top' || k === 'bottom' ? h : w) * .28, Math.max(0, Number.isFinite(v) ? v : 0)) + 'px, env(safe-area-inset-' + k + ',0px))');
          }
          for (const k of ['height', 'width']) {
              const v = k === 'height' ? h : w;
              if ((viewport === null || viewport === void 0 ? void 0 : viewport[k]) && v >= 160)
                  root.style.setProperty('--host-' + k, v + 'px');
              else
                  root.style.removeProperty('--host-' + k);
          }
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(resize);
      }
      let running = false, readable = false;
      async function refresh() {
          if (!readable)
              return;
          const before = ++revision;
          try {
              const s = await win.toy.getContainerState();
              if (before === revision)
                  apply(s);
          }
          catch { }
      }
      function resized() {
          apply();
          clearTimeout(timer);
          timer = window.setTimeout(refresh, 140);
      }
      async function listen() {
          const toy = win.toy;
          if (!toy || running)
              return;
          running = true;
          try {
              if (await toy.isSupport('onContainerChange'))
                  toy.onContainerChange(s => { revision++; clearTimeout(timer); apply(s); });
          }
          catch { }
          try {
              readable = await toy.isSupport('getContainerState');
              await refresh();
          }
          catch { }
      }
      window.addEventListener('resize', resized);
      (_a = window.visualViewport) === null || _a === void 0 ? void 0 : _a.addEventListener('resize', resized);
      window.addEventListener('pageshow', () => { resized(); void listen(); });
      apply();
      sdkReady = listen;
      if (win.toy)
          void listen();
      else
          void loadToy();
  }

  const authorName = '大肥猫瑞瑞';
  const author = '420282553';
  const bvid = 'BV1GD2jzKEtM';
  const unsupported = '当前客户端不支持互动查询，请在新版哔哩哔哩 App 或电脑端打开本作。';
  const unknown = '部分互动状态未能读取，请稍后重新检测。';
  const timeout = '检测超时，请检查网络后重新检测。';
  const missing = (message) => ({ ok: false, message });
  const sdk = () => onToy() ? window.toy : undefined;
  const canVisit = () => { var _a; return typeof ((_a = sdk()) === null || _a === void 0 ? void 0 : _a.navigate) === 'function'; };
  async function visit(type) {
      const toy = sdk();
      if (!(toy === null || toy === void 0 ? void 0 : toy.navigate))
          return false;
      try {
          // navigate requires user activation. Keep this on the original click.
          await toy.navigate({ type, id: type === 'space' ? author : bvid });
          return true;
      }
      catch {
          return false;
      }
  }
  // Only a deliberate submit of a typed label uses this endpoint. Never send
  // the roster, previous saves, predefined labels or partially typed strings.
  async function validateLabel(text) {
      const toy = sdk(), failure = '暂时无法检测，请稍后重试或使用预设番号';
      if (!(toy === null || toy === void 0 ? void 0 : toy.checkInputSafety) || !toy.isSupport)
          return failure;
      let timer = 0;
      try {
          const check = async () => {
              if (await toy.isSupport('checkInputSafety') !== true)
                  return failure;
              const result = await toy.checkInputSafety({ text, scene: 'unit_name' });
              if ((result === null || result === void 0 ? void 0 : result.status) === 'ok' && result.passed === true)
                  return '';
              return (result === null || result === void 0 ? void 0 : result.status) === 'rejected' ? '请换一个番号或使用预设' : failure;
          };
          return await Promise.race([check(), new Promise(resolve => {
                  timer = window.setTimeout(() => resolve(failure), 7000);
              })]);
      }
      catch (error) {
          return (error === null || error === void 0 ? void 0 : error.code) === 307044 ? '检测较频繁，请稍后重试或使用预设番号' : failure;
      }
      finally {
          clearTimeout(timer);
      }
  }
  function problem(status) {
      switch (status) {
          case 'unauthorized':
          case 'not_logged_in':
          case 'not_login': return '尚未登录或登录已失效，请登录 B 站后重新检测。';
          case 'unsupported': return unsupported;
          case 'toy_context_unavailable': return '未能连接到当前 Toy，请从 B 站重新打开《钢潮推演》。';
          case 'author_mismatch': return '指定视频与本作作者不匹配，请反馈给作者。';
          case 'video_not_found':
          case 'video_invisible': return '指定视频不存在或当前账号不可见，请检查视频页面。';
          case 'denied':
          case 'no_permission': return '未获准读取互动状态，请检查 B 站授权后重试。';
          case 'unavailable': return 'B 站互动服务暂时不可用，请稍后重新检测。';
          case 'timeout': return timeout;
          default: return unknown;
      }
  }
  // The platform scopes the relationship query to this Toy's publisher.
  // Do not infer eligibility from navigation, local saves or cached account data.
  async function read() {
      var _a, _b, _c;
      await loadToy();
      const toy = sdk();
      if (!toy)
          return missing('B 站互动组件未加载成功，请检查网络后点「重新检测」。');
      if (!toy.isSupport || !toy.getAuthorRelation || !toy.getVideoUserActions)
          return missing(unsupported);
      const supported = await Promise.all(['getAuthorRelation', 'getVideoUserActions'].map(name => toy.isSupport(name)));
      if (!supported.every(v => v === true))
          return missing(unsupported);
      const [relation, actions] = await Promise.all([toy.getAuthorRelation(), toy.getVideoUserActions({ videos: [{ bvid }] })]);
      const following = (relation === null || relation === void 0 ? void 0 : relation.status) === 'ok' ? (_a = relation.data) === null || _a === void 0 ? void 0 : _a.isFollowing : undefined;
      const row = Array.isArray(actions === null || actions === void 0 ? void 0 : actions.items) && actions.items.length === 1 ? actions.items[0] : undefined;
      const item = ((actions === null || actions === void 0 ? void 0 : actions.status) === undefined || actions.status === 'ok') && (row === null || row === void 0 ? void 0 : row.status) === 'ok' && row.bvid === bvid &&
          (row.ref === undefined || ((_b = row.ref) === null || _b === void 0 ? void 0 : _b.bvid) === bvid) ? row : undefined;
      const flag = (v) => typeof v === 'boolean' ? v : undefined;
      const coins = item === null || item === void 0 ? void 0 : item.coinCount;
      const steps = [flag(following), flag(item === null || item === void 0 ? void 0 : item.liked), typeof coins === 'number' && Number.isSafeInteger(coins) && coins >= 0 ? coins >= 1 : undefined, flag(item === null || item === void 0 ? void 0 : item.favorited)];
      const ok = steps.every(v => v === true);
      const failure = [relation === null || relation === void 0 ? void 0 : relation.status, actions === null || actions === void 0 ? void 0 : actions.status, row === null || row === void 0 ? void 0 : row.status].find(s => s && s !== 'ok' && s !== 'partial');
      const message = ok ? '四项均已确认' : steps.includes(undefined) ? problem(failure) :
          !following && ((_c = relation.data) === null || _c === void 0 ? void 0 : _c.isAuthor) ? '作者账号无法关注自己，请使用观众账号检测。' : '完成互动后，回到游戏点「重新检测」。';
      return { ok, steps, message };
  }
  async function verifySupport() {
      if (!onToy())
          return missing('当前环境无法验证。请在 B 站打开《钢潮推演》后检测。');
      let timer = 0;
      try {
          return await Promise.race([read(), new Promise(resolve => {
                  timer = window.setTimeout(() => resolve(missing(timeout)), 7000);
              })]);
      }
      catch (error) {
          const e = error;
          if ((e === null || e === void 0 ? void 0 : e.code) === 307044)
              return missing('检测过于频繁，请稍后重试。');
          return missing(problem((e === null || e === void 0 ? void 0 : e.code) === -101 ? 'unauthorized' : e === null || e === void 0 ? void 0 : e.type));
      }
      finally {
          clearTimeout(timer);
      }
  }

  const rows = [
      ['龙国', '#cf4939', '动员充足 · 战略纵深大', '航空力量有限', 'industry', 72, 150, 106, 82, 2, [38, 7, 12, 6, 4, 4]],
      ['鹰国', '#427aa9', '工业雄厚 · 远洋优势', '陆军规模较小', 'navy', 94, 90, 122, 91, 3, [19, 8, 6, 6, 9, 13]],
      ['熊国', '#557c98', '资源丰富 · 装甲强劲', '补给线较长', 'industry', 76, 132, 125, 68, 2, [30, 13, 9, 6, 6, 3]],
      ['铁鹰国', '#677292', '装甲精锐 · 机动迅速', '资源储备有限', 'rush', 83, 86, 64, 94, 3, [22, 13, 9, 10, 8, 2]],
      ['狮国', '#855977', '远洋舰队 · 空中优势', '可用人力有限', 'navy', 75, 62, 95, 95, 3, [18, 5, 7, 4, 10, 14]],
      ['雄鸡国', '#357c97', '稳固防线 · 工业均衡', '机动部队偏少', 'guard', 74, 85, 98, 90, 2, [29, 7, 11, 3, 7, 6]],
      ['樱国', '#997759', '舰队强大 · 空中优势', '本土资源稀少', 'navy', 72, 85, 62, 88, 3, [23, 5, 6, 5, 10, 12]],
      ['象国', '#638553', '预备队充裕 · 资源丰富', '军工起步较慢', 'guard', 53, 148, 117, 72, 1, [35, 5, 9, 3, 4, 4]],
      ['灰狼国', '#57907f', '舰炮支援 · 补给通畅', '工业规模有限', 'navy', 59, 75, 82, 85, 2, [24, 5, 8, 4, 5, 8]],
      ['斗牛国', '#a67145', '山地防线 · 火炮充足', '制空力量偏弱', 'guard', 55, 78, 84, 80, 2, [26, 5, 11, 4, 3, 5]],
      ['峡湾联邦', '#577e82', '海运发达 · 物资充裕', '本土人力稀少', 'navy', 65, 56, 112, 92, 2, [18, 5, 7, 6, 6, 9]],
      ['白鹰联邦', '#8e645e', '步兵密集 · 火炮强劲', '多线防御承压', 'guard', 63, 111, 83, 80, 2, [30, 6, 11, 4, 4, 2]],
      ['沙海联邦', '#ad8152', '战略资源丰富 · 机动灵活', '工业基础薄弱', 'industry', 48, 85, 125, 73, 1, [25, 6, 5, 7, 4, 3]],
      ['稻穗联邦', '#348676', '丛林纵深 · 人力充足', '装甲部队偏少', 'rush', 52, 114, 91, 75, 2, [31, 3, 8, 5, 6, 4]],
      ['千岛联邦', '#4b739a', '群岛防线 · 海军强劲', '陆地进攻较弱', 'navy', 56, 90, 107, 82, 2, [20, 3, 7, 4, 6, 10]],
      ['袋鼠国', '#9f6058', '后勤发达 · 资源丰富', '补员潜力较低', 'guard', 65, 58, 118, 96, 2, [18, 6, 6, 6, 7, 9]],
      ['枫国', '#477f79', '资源充沛 · 工业均衡', '陆军兵力有限', 'industry', 69, 62, 121, 84, 2, [19, 6, 8, 6, 6, 6]],
      ['仙掌国', '#a17e49', '机动灵活 · 地形险要', '制空力量有限', 'rush', 59, 88, 92, 82, 2, [24, 7, 6, 9, 4, 4]],
      ['雨林联邦', '#4a8363', '人力充裕 · 原料丰富', '补给线较长', 'industry', 61, 119, 120, 71, 2, [29, 6, 7, 5, 6, 5]],
      ['神鹰联邦', '#805f88', '山地防线 · 空军精锐', '工业规模有限', 'guard', 51, 81, 95, 79, 2, [25, 5, 9, 4, 8, 3]],
      ['金字塔联邦', '#9c7048', '机动作战 · 火力密集', '后勤负担重', 'rush', 54, 84, 97, 70, 2, [22, 7, 9, 7, 5, 3]],
      ['金岸联邦', '#637e4d', '人力充沛 · 资源丰富', '科技起步较慢', 'industry', 46, 127, 114, 73, 1, [30, 4, 8, 4, 4, 3]],
      ['裂谷联邦', '#94645e', '山地纵深 · 灵活穿插', '重型火力较少', 'rush', 50, 104, 89, 75, 1, [27, 5, 5, 7, 5, 4]],
      ['跳羚国', '#427b8c', '矿产富集 · 铁路完善', '人力储备有限', 'industry', 65, 70, 121, 88, 2, [21, 8, 8, 6, 6, 5]]
  ];
  const nations = rows.map(([name, color, trait, weakness, ai, industry, manpower, resources, supply, tech, troops]) => ({ name, color, trait, weakness, ai, industry, manpower, resources, supply, tech, troops }));

  const SPRINT_DAYS = 100;
  const units = ['步兵', '装甲', '炮兵', '机械化', '航空兵', '海军'];
  const policies = ['工业建设', '资源开发', '军事动员', '后勤建设', '军事科研'];
  const plans = ['稳步推进', '集中突破', '侧翼迂回', '防御整补'];
  const terrain = ['平原', '林地', '山地', '城市'];

  // Only explicitly ordered expeditions may connect two unlinked ports.
  // The normal graph, AI route selection and classic challenge remain unchanged.
  function distance(world, a, b) {
      const s = world.cells[a], d = world.cells[b], dx = Math.abs(s.x - d.x);
      return Math.hypot(Math.min(dx, 3600 - dx), s.y - d.y);
  }
  function fleetNeed(world, a, b) {
      return world.cells[a].sea.includes(b) ? 1 : Math.max(1, Math.ceil(distance(world, a, b) / 500));
  }
  function validTask(world, g, i, t) {
      var _a, _b;
      const [a, b] = t.path;
      if (g.sprint || ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) || !((_b = g.countries[i]) === null || _b === void 0 ? void 0 : _b.alive) || !world.cells[a] || !world.cells[b] ||
          g.owner[a] !== g.player || t.path.length < 2 || t.path.length > world.cells.length || new Set(t.path).size !== t.path.length)
          return false;
      if (t.sea && (!world.cells[a].port || !world.cells[b].port || t.plan === 3))
          return false;
      return t.path.slice(1).every((id, k) => g.owner[id] === i && ((!k && t.sea) || world.cells[t.path[k]].adj.includes(id)));
  }
  const hasFleetTask = (g, a, b) => { var _a, _b, _c; return !!((a === g.player || b === g.player) && ((_c = (_b = (_a = g.orders) === null || _a === void 0 ? void 0 : _a[a === g.player ? b : a]) === null || _b === void 0 ? void 0 : _b.tasks) === null || _c === void 0 ? void 0 : _c.some(t => t.sea))); };
  function routes(world, g, i, sea) {
      const list = [], src = world.cells.filter(c => g.owner[c.id] === g.player && (!sea || c.port));
      if (sea) {
          for (const target of world.cells)
              if (target.port && g.owner[target.id] === i && src.length) {
                  const b = target.id;
                  const score = (a) => fleetNeed(world, a, b) * 5000 + distance(world, a, b);
                  const from = src.reduce((a, c) => score(c.id) < score(a) ? c.id : a, src[0].id);
                  list.push({ path: [from, b], plan: 1, sea });
              }
          list.sort((a, b) => distance(world, a.path[0], a.path[1]) - distance(world, b.path[0], b.path[1]));
      }
      else {
          for (const c of src)
              for (const id of c.adj)
                  if (g.owner[id] === i)
                      list.push({ path: [c.id, id], plan: 1, sea });
      }
      return list;
  }
  function checkTasks(world, g, i, o) {
      const items = (o === null || o === void 0 ? void 0 : o.tasks) || [];
      if (!items.length)
          return '';
      let fleet = 0;
      const used = new Set();
      if (items.length > 3)
          return '最多三条独立任务';
      for (const t of items) {
          if (!validTask(world, g, i, t) || !Number.isInteger(t.plan) || t.plan < 0 || t.plan > 3)
              return '任务边界已变化，请重新规划';
          if (used.has(t.path[1]))
              return '请为各路选不同的目标区';
          used.add(t.path[1]);
          if (t.sea)
              fleet += fleetNeed(world, t.path[0], t.path[1]);
      }
      if (fleet > g.countries[g.player].troops[5])
          return '所选登陆任务共需 ' + fleet + ' 支舰队';
      return '';
  }
  function missionBoard(world, g, i, o, sea, plan, page) {
      const items = o.tasks || [], list = routes(world, g, i, sea), team = g.countries[g.player];
      const btn = (act, v, cls = '', disabled = false) => '<button class="' + cls + '" data-act="' + act + '" ' + (disabled ? 'disabled' : '') + '>' + v + '</button>';
      const tab = (act, v, on) => btn(act, v, on ? 'on' : '');
      const name = (n) => '第 ' + (n + 1) + ' 区';
      const path = (t) => name(t.path[0]) + ' → ' + name(t.path[t.path.length - 1]);
      const rows = items.map((t, k) => '<div class="taskEntry"><b>' + (k + 1) + ' · ' + (t.sea ? '登陆 · ' : '') + plans[t.plan] + '</b><small>' + path(t) + ' · ' + (t.path.length - 1) + ' 段</small><div>' +
          (t.plan === 3 ? '' : btn('taskEdit:' + k, t.sea ? '选港 / 路线' : '改路线')) + btn('taskDrop:' + k, '撤下') + '</div></div>').join('');
      const start = page * 8;
      return '<p>主线照常执行，另可分派 3 路。各路分用现有兵力。指定目标后可在地图上延长路线，抵达终点或失去通路即撤销任务。</p>' +
          rows + '<div class="quality">' + tab('taskType:0', '陆地任务', !sea) + tab('taskType:1', '海军登陆', sea) + '</div>' +
          '<div class="orders">' + plans.map((v, n) => sea && n === 3 ? '' : tab('taskPlan:' + n, v, plan === n)).join('') + '</div>' +
          (sea ? '<p>现有海军 ' + team.troops[5] + ' 支。先选一条航线，再点「选港 / 路线」可在地图上改选登陆港。远航需要更多舰队，实际出动受海防和其他战线分兵影响。登陆后转为陆地推进。</p>' :
              '<p>' + (plan === 3 ? '指定边界就地布防，不向该方向主动推进。' : '先选接敌位置，再按需修改目标或增加途经点。') + '</p>') +
          (list.length ? list.slice(start, start + 8).map((t, j) => {
              const [a, b] = t.path, cell = world.cells[b], need = sea ? fleetNeed(world, a, b) : 0;
              const reason = checkTasks(world, g, i, { ...o, tasks: [...items, { ...t, plan }] });
              return btn('taskAdd:' + (start + j), '<div><b>' + path(t) + (cell.capital ? ' · 首都' : '') + '</b><small>' + terrain[cell.terrain] + (sea ? ' · 需 ' + need + ' 支舰队' : '') + ' · ' + (reason || '添加' + plans[plan]) + '</small></div>', 'row choice', !!reason);
          }).join('') : '<p>' + (sea ? '双方都需有实际控制的港口。' : '尚无陆地接壤。') + '</p>') +
          (list.length > 8 ? '<div class="quality">' + btn('taskPage:' + (page - 1), '上一页', '', !page) + btn('taskPage:' + (page + 1), '下一页', '', start + 8 >= list.length) + '</div>' : '') +
          btn('taskBack', '返回作战计划 · 待确认', 'primary');
  }
  const victoryLines = [
      '第一份捷报，写下了你的将星之路。',
      '战图几经改写，最后一笔由你落下。',
      '调千军于方寸，定胜负于一念。',
      '烽火尽处，万里山河听你一声令下。',
      '末日已过，你为世界赢回了明天。'
  ];

  const scopeNames = ['防御全部边境线', '防御敌对边境线', '防御敌对与中立国边境线'];
  const tactics$1 = [
      ['自动配合', '按当前作战方针推进，保持常规消耗。'],
      ['炮火准备', '本区有炮兵时，攻城与山地战力 +24%，其余 +10%。每条开火战线每日耗资源 1，按开战顺序分配。'],
      ['装甲穿插', '本区有装甲或机械化时，平原战力 +25%，山地或泥泞中战力 −12%。'],
      ['步炮协同', '步兵配炮兵，林地和山地战力 +19%，其余 +6%。协同区推进速度 −10%，有步炮配合时全线进攻战损概率 −22%。'],
      ['空地协同', '本区航空兵多于对面时，晴天战力 +20%，阴雨或泥泞 +9%，大雾中无加成。']
  ];
  const tacticMultiplier = (id, t, a, b, weather, funded) => {
      switch (id) {
          case 1: return a[2] && funded ? t > 1 ? 1.24 : 1.1 : 1;
          case 2: return a[1] + a[3] ? t === 2 || weather === '泥泞' ? .88 : t === 0 ? 1.25 : 1 : 1;
          case 3: return a[0] && a[2] ? t === 1 || t === 2 ? 1.19 : 1.06 : 1;
          case 4: return a[4] > b[4] ? weather === '晴朗' ? 1.2 : weather === '大雾' ? 1 : 1.09 : 1;
          default: return 1;
      }
  };
  const freshGuard = () => ({ scope: 0, coast: true });
  const atWar$1 = (g, id, rival) => g.wars.some(w => w.a === id && w.b === rival || w.b === id && w.a === rival);
  const live = (g, id) => { var _a; return id !== g.player && ((_a = g.countries[id]) === null || _a === void 0 ? void 0 : _a.alive); };
  function treaty(g, i) {
      var _a, _b;
      return (_b = (_a = g.treaties) === null || _a === void 0 ? void 0 : _a[i]) !== null && _b !== void 0 ? _b : { trust: nations[g.player].ai === nations[i].ai ? 55 : nations[i].ai === 'rush' ? 40 : 45 };
  }
  function relation(g, i) {
      var _a, _b, _c;
      if (i === g.player)
          return '我方';
      if (!((_a = g.countries[i]) === null || _a === void 0 ? void 0 : _a.alive))
          return '已退出';
      if (atWar$1(g, g.player, i))
          return '交战';
      if (((_b = g.countries[i].subject) === null || _b === void 0 ? void 0 : _b.lord) === g.player)
          return '傀儡国';
      if (g.countries[i].subject)
          return '附属国';
      const t = treaty(g, i);
      return t.ally ? '同盟' : ((_c = t.pact) !== null && _c !== void 0 ? _c : 0) > g.day ? '互不侵犯' : t.trust < 30 ? '敌对' : '中立';
  }
  // Relations are normally indexed relative to the player. Keep the original
  // parties of a contract when the player moves to another country.
  function inactive(g, a, b) {
      var _a;
      return (_a = g.inactiveTreaties) === null || _a === void 0 ? void 0 : _a.find(x => x.a === a && x.b === b || x.a === b && x.b === a);
  }
  function contractTrust(g, a, b) {
      var _a, _b, _c;
      var _d;
      if (a === g.player || b === g.player) {
          const id = a === g.player ? b : a;
          return (_b = (_d = ((_a = g.treaties) !== null && _a !== void 0 ? _a : (g.treaties = {})))[id]) !== null && _b !== void 0 ? _b : (_d[id] = treaty(g, id));
      }
      const prior = inactive(g, a, b);
      if (prior)
          return prior.t;
      const t = { trust: nations[a].ai === nations[b].ai ? 55 : nations[b].ai === 'rush' ? 40 : 45 };
      ((_c = g.inactiveTreaties) !== null && _c !== void 0 ? _c : (g.inactiveTreaties = [])).push({ a, b, t });
      return t;
  }
  function refocusTreaties(g, next) {
      var _a, _b;
      const pairs = (_a = g.inactiveTreaties) !== null && _a !== void 0 ? _a : [];
      for (const [key, t] of Object.entries((_b = g.treaties) !== null && _b !== void 0 ? _b : {})) {
          const b = Number(key);
          if (g.player !== b && g.countries[b].alive)
              pairs.push({ a: g.player, b, t });
      }
      const active = {};
      g.inactiveTreaties = pairs.filter(({ a, b, t }) => {
          if (a !== next && b !== next)
              return true;
          if (b === next && t.trade)
              t.trade.mode = t.trade.mode === 0 ? 1 : 0;
          active[a === next ? b : a] = t;
          return false;
      });
      g.treaties = active;
  }
  function protectedPair(g, a, b) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
      if (((_b = (_a = g.countries[a].subject) === null || _a === void 0 ? void 0 : _a.lord) !== null && _b !== void 0 ? _b : a) === ((_d = (_c = g.countries[b].subject) === null || _c === void 0 ? void 0 : _c.lord) !== null && _d !== void 0 ? _d : b))
          return true;
      if (a !== g.player && b !== g.player && ((_f = (_e = g.treaties) === null || _e === void 0 ? void 0 : _e[a]) === null || _f === void 0 ? void 0 : _f.ally) && ((_h = (_g = g.treaties) === null || _g === void 0 ? void 0 : _g[b]) === null || _h === void 0 ? void 0 : _h.ally))
          return true;
      const t = a !== g.player && b !== g.player ? (_j = inactive(g, a, b)) === null || _j === void 0 ? void 0 : _j.t : (_k = g.treaties) === null || _k === void 0 ? void 0 : _k[a === g.player ? b : a];
      return !!(t === null || t === void 0 ? void 0 : t.ally) || ((_l = t === null || t === void 0 ? void 0 : t.pact) !== null && _l !== void 0 ? _l : 0) > g.day;
  }
  function allies(g) { var _a; return Object.keys((_a = g.treaties) !== null && _a !== void 0 ? _a : {}).map(Number).filter(i => live(g, i) && g.treaties[i].ally); }
  function allianceCount(g, id) {
      var _a, _b;
      if (id === g.player)
          return allies(g).length;
      let count = Number(!!((_b = (_a = g.treaties) === null || _a === void 0 ? void 0 : _a[id]) === null || _b === void 0 ? void 0 : _b.ally));
      if (g.inactiveTreaties)
          for (const x of g.inactiveTreaties)
              if ((x.a === id || x.b === id) && x.t.ally)
                  count++;
      return count;
  }
  function alliedHelp(g, id) {
      return 1 + .06 * allianceCount(g, id);
  }
  function report(g, text) {
      g.log.unshift({ text, day: g.day });
      if (g.log.length > 80)
          g.log.length = 80;
  }
  function warRelations(g, a, b) {
      var _a, _b;
      if (a !== g.player && b !== g.player) {
          const pair = inactive(g, a, b);
          if (pair)
              pair.t = { trust: 10 };
          return;
      }
      const other = a === g.player ? b : a;
      const state = (_a = g.treaties) !== null && _a !== void 0 ? _a : (g.treaties = {});
      if ((_b = state[other]) === null || _b === void 0 ? void 0 : _b.trade)
          report(g, '战事爆发，与' + nations[other].name + '的贸易中止');
      state[other] = { trust: 10 };
  }
  function diplomacyStatus(g, i, act) {
      var _a, _b, _c;
      if (g.end || !live(g, i))
          return '对方已退出';
      const t = treaty(g, i), c = g.countries[g.player], r = g.countries[i];
      const war = atWar$1(g, g.player, i);
      const trades = Object.values((_a = g.treaties) !== null && _a !== void 0 ? _a : {}).filter(v => v.trade).length;
      const deals = Object.values((_b = g.treaties) !== null && _b !== void 0 ? _b : {}).filter(v => { var _a; return ((_a = v.pact) !== null && _a !== void 0 ? _a : 0) > g.day; }).length;
      if (war)
          return '交战时无法签约';
      const wait = (n = 0) => n > g.day ? '再等 ' + (n - g.day) + ' 日' : '';
      switch (act) {
          case 'contact': return wait(t.contact) || (t.trust >= 100 ? '关系已满' : c.resources < 8 ? '需资源 8' : '');
          case 'buy':
          case 'sell': {
              if (t.trade)
                  return '已有贸易协定';
              if (t.trust < 30 && !((_c = g.pacts) === null || _c === void 0 ? void 0 : _c.some(x => x.kind === 'trade' && x.from === i && x.to === g.player && x.until > g.day)))
                  return '需关系 30';
              if (trades >= 3)
                  return '最多同时 3 份贸易协定';
              const from = act === 'buy' ? c : r, to = act === 'buy' ? r : c;
              return from.manpower < 6 ? (from === c ? '我方' : '对方') + '人力不足' : to.resources < 12 ? (to === c ? '我方' : '对方') + '资源不足' :
                  from.resources > 987 || to.manpower > 993 ? '库存空间不足' : '';
          }
          case 'cancel': return !t.trade ? '无贸易协定' : '';
          case 'pact': return t.ally || wait(t.pact) ? '已有条约' : t.trust < 55 ? '需关系 55' : deals >= 3 ? '最多同时 3 份互不侵犯条约' : '';
          case 'ally':
              if (r.subject)
                  return '附属国不能另立防御同盟';
              return t.ally ? '已结盟' : t.trust < 70 ? '需关系 70' : allies(g).length >= 2 ? '同盟已满' : allianceCount(g, i) >= 2 ? '对方同盟已满' :
                  allies(g).some(j => atWar$1(g, i, j)) ? '对方正与盟友交战' : '';
          case 'aid': return !t.ally ? '需要同盟' : wait(t.aid) || (r.resources < 12 ? '对方资源不足' : c.resources > 987 ? '我方库存已满' : '');
          case 'leave': return !t.ally ? '无同盟关系' : '';
          default: return '无此行动';
      }
  }
  function shipment(g, i, t, partner = g.player) {
      var _a, _b;
      const deal = t.trade;
      const importer = deal.mode === 0 ? partner : i, exporter = deal.mode === 0 ? i : partner;
      const a = g.countries[importer], b = g.countries[exporter];
      if (a.manpower < 6 || b.resources < 12 || a.resources > 987 || b.manpower > 993) {
          delete t.trade;
          return '库存不足或已满，剩余贸易中止';
      }
      const rights = !!((_a = g.pacts) === null || _a === void 0 ? void 0 : _a.some(x => x.kind === 'trade' && (x.from === i && x.to === partner || x.from === partner && x.to === i) && x.until > g.day));
      const amount = Math.min(999 - a.resources, b.resources, 12 + Number(rights) * 2 + Number(((_b = a.agenda) === null || _b === void 0 ? void 0 : _b.effect) === 'trade') * 2);
      a.manpower -= 6;
      a.resources += amount;
      b.manpower += 6;
      b.resources -= amount;
      t.trust = Math.min(100, t.trust + 5);
      const result = deal.mode === 0 ? '人力 −6，资源 +' + amount : '资源 −' + amount + '，人力 +6';
      if (--deal.left === 0) {
          delete t.trade;
          return result + '，贸易完成';
      }
      deal.next = g.day + 10;
      return result + '，剩余 ' + deal.left + ' 批';
  }
  function negotiate(g, i, act) {
      var _a, _b;
      const error = diplomacyStatus(g, i, act);
      if (error)
          return { error };
      const c = g.countries[g.player], r = g.countries[i], t = treaty(g, i);
      ((_a = g.treaties) !== null && _a !== void 0 ? _a : (g.treaties = {}))[i] = t;
      let message = '';
      switch (act) {
          case 'contact':
              c.resources -= 8;
              t.trust = Math.min(100, t.trust + 15);
              t.contact = g.day + 8;
              message = '代表团抵达，关系提升至 ' + t.trust;
              break;
          case 'buy':
          case 'sell':
              t.trade = { mode: act === 'buy' ? 0 : 1, left: 3, next: g.day };
              message = shipment(g, i, t);
              break;
          case 'cancel':
              delete t.trade;
              t.trust = Math.max(0, t.trust - 5);
              message = '贸易终止，关系 −5';
              break;
          case 'pact':
              t.pact = g.day + 45;
              t.trust = Math.min(100, t.trust + 5);
              message = '签署互不侵犯条约，有效 45 日';
              break;
          case 'ally':
              t.ally = true;
              delete t.pact;
              message = '缔结防御同盟，双方防守战力 +6%';
              break;
          case 'aid':
              t.aid = g.day + 24;
              r.resources -= 12;
              c.resources += 12;
              t.trust = Math.max(0, t.trust - 6);
              message = '收到盟友援助，资源 +12';
              break;
          case 'leave':
              delete t.ally;
              t.trust = Math.max(0, t.trust - 35);
              delete t.trade;
              ((_b = g.truces) !== null && _b !== void 0 ? _b : (g.truces = [])).push({ a: g.player, b: i, until: g.day + 10 });
              message = '解除同盟和贸易，双方休整 10 日';
              break;
      }
      const text = nations[i].name + ' · ' + message;
      report(g, text);
      return { text };
  }
  function diplomacyDay(g) {
      var _a;
      for (const { a, b, t } of (_a = g.inactiveTreaties) !== null && _a !== void 0 ? _a : []) {
          if (t.pact != null && t.pact <= g.day)
              delete t.pact;
          if (t.trade && t.trade.next <= g.day)
              shipment(g, b, t, a);
      }
      if (!g.treaties)
          return;
      for (const [key, t] of Object.entries(g.treaties)) {
          const i = Number(key), name = nations[i].name;
          if (!live(g, i)) {
              delete g.treaties[i];
              continue;
          }
          if (t.pact != null && t.pact <= g.day) {
              delete t.pact;
              report(g, name + '的互不侵犯条约到期');
          }
          if (t.trade && t.trade.next <= g.day)
              report(g, name + ' · ' + shipment(g, i, t));
      }
  }
  function neighbors(world, g, id = g.player) {
      const land = new Set(), sea = new Set();
      for (const c of world.cells)
          if (g.owner[c.id] === id) {
              for (const k of c.adj)
                  if (g.owner[k] !== id)
                      land.add(g.owner[k]);
              for (const k of c.sea)
                  if (g.owner[k] !== id)
                      sea.add(g.owner[k]);
          }
      return { land: Array.from(land).sort((a, b) => a - b), sea: Array.from(sea).sort((a, b) => a - b) };
  }
  function guardTargets(g, id, edges, order) {
      const land = edges.land.filter(r => {
          if (order.scope === 0)
              return true;
          const enemy = atWar$1(g, id, r) || (id === g.player && relation(g, r) === '敌对');
          if (order.scope === 1)
              return enemy;
          return !protectedPair(g, id, r);
      });
      return { land, sea: order.coast ? edges.sea : [] };
  }
  const guardShare = (n, u, coast) => coast ? Math.round(n * (u === 5 ? .25 : .03)) : u === 5 ? 0 : Math.round(n * .09);
  // The order is a standing request. Without a matching border it stays in
  // reserve, editable here, while guardCounts only includes active postings.
  function guardPreset(army, order, coast, other) {
      const request = coast ? order.coastUnits : order.landUnits;
      return army.map((n, u) => { var _a; return !coast && u === 5 ? 0 : Math.min(n - other[u], (_a = request === null || request === void 0 ? void 0 : request[u]) !== null && _a !== void 0 ? _a : guardShare(n, u, coast)); });
  }
  function guardCounts(g, id, order, edges) {
      const army = g.countries[id].troops, targets = guardTargets(g, id, edges, order);
      const land = army.map((n, u) => { var _a, _b; return !targets.land.length || u === 5 ? 0 : Math.min(n, (_b = (_a = order.landUnits) === null || _a === void 0 ? void 0 : _a[u]) !== null && _b !== void 0 ? _b : guardShare(n, u, false)); });
      const sea = army.map((n, u) => { var _a, _b; return !targets.sea.length ? 0 : Math.min(n - land[u], (_b = (_a = order.coastUnits) === null || _a === void 0 ? void 0 : _a[u]) !== null && _b !== void 0 ? _b : guardShare(n, u, true)); });
      const free = army.map((k, u) => k - land[u] - sea[u]);
      return { land, sea, free, targets };
  }
  function post(g, id, edges, order) {
      const counts = guardCounts(g, id, order, edges);
      const split = (list, troops) => {
          const result = {};
          const weights = list.map(i => atWar$1(g, id, i) ? 4 : 1);
          const n = weights.reduce((a, b) => a + b, 0);
          let at = 0;
          for (let k = 0; k < list.length; k++) {
              result[list[k]] = troops.map((num, u) => {
                  const offset = u * 7 % n;
                  return Math.floor(((at + weights[k]) * num + offset) / n) - Math.floor((at * num + offset) / n);
              });
              at += weights[k];
          }
          return result;
      };
      return { free: counts.free, land: split(counts.targets.land, counts.land), sea: split(counts.targets.sea, counts.sea) };
  }
  // Multi-source breadth-first search. Only the first step may cross a shipping
  // lane. Further waypoints must be connected through the opponent's territory.
  function routeTo(world, g, i, points, origin, entryCell) {
      var _a;
      const cells = world.cells, p = g.player;
      if (i === p || !((_a = g.countries[i]) === null || _a === void 0 ? void 0 : _a.alive) || !points.length || points.length > 6 || points.some(c => g.owner[c] !== i) || new Set(points).size !== points.length)
          return [];
      const land = [], sea = [];
      for (const c of cells)
          if (g.owner[c.id] === p) {
              for (const j of c.adj)
                  if (g.owner[j] === i)
                      land.push([c.id, j]);
              if (g.countries[p].troops[5])
                  for (const j of c.sea)
                      if (g.owner[j] === i)
                          sea.push([c.id, j]);
          }
      let entry = entryCell != null && origin != null && g.owner[origin] === p && g.owner[entryCell] === i ? [[origin, entryCell]] : land.length ? land : sea;
      if (origin != null)
          entry = entry.filter(r => r[0] === origin);
      if (!entry.length)
          return [];
      const route = [];
      const seen = new Set();
      for (const end of points) {
          const parent = new Int32Array(cells.length).fill(-1), q = [];
          if (route.length) {
              const id = route[route.length - 1];
              q.push(id);
              parent[id] = id;
          }
          else
              for (const [src, dst] of entry)
                  if (parent[dst] < 0 && (!points.includes(dst) || dst === end)) {
                      parent[dst] = src;
                      q.push(dst);
                  }
          for (let k = 0; k < q.length && parent[end] < 0; k++) {
              const cur = q[k];
              for (const j of cells[cur].adj)
                  if (parent[j] < 0 && g.owner[j] === i && !seen.has(j) && (!points.includes(j) || j === end)) {
                      parent[j] = cur;
                      q.push(j);
                  }
          }
          if (parent[end] < 0)
              return [];
          const part = [end];
          let at = end;
          while (parent[at] !== at && parent[at] >= 0) {
              at = parent[at];
              part.push(at);
          }
          if (route.length)
              part.pop();
          for (const c of part.reverse()) {
              route.push(c);
              seen.add(c);
          }
      }
      return route;
  }
  function currentRoute(world, g, i, order) {
      if (!(order === null || order === void 0 ? void 0 : order.points.length))
          return [];
      const remaining = order.points.filter(k => g.owner[k] === i);
      const path = routeTo(world, g, i, remaining, order.origin);
      return path.length || order.origin == null ? path : routeTo(world, g, i, remaining);
  }
  function updateOrders(world, g) {
      var _a;
      if (!g.orders)
          return;
      for (const key of Object.keys(g.orders)) {
          const i = Number(key), order = g.orders[i];
          if (!atWar$1(g, g.player, i)) {
              delete g.orders[i];
              continue;
          }
          if ((_a = order.tasks) === null || _a === void 0 ? void 0 : _a.length) {
              const used = new Set();
              order.tasks = order.tasks.filter(t => {
                  if (g.owner[t.path[1]] === g.player) {
                      t.path.shift();
                      t.sea = false;
                  }
                  const ok = validTask(world, g, i, t) && !used.has(t.path[1]);
                  if (ok)
                      used.add(t.path[1]);
                  else
                      report(g, nations[i].name + (t.path.length < 2 ? ' · 任务目标已控制，兵力回归主线' : ' · 接敌位置改变，撤销该路任务'));
                  return ok;
              });
              if (!order.tasks.length)
                  delete order.tasks;
          }
          if (!order.points.length)
              continue;
          const dest = order.points[order.points.length - 1];
          order.points = order.points.filter(c => g.owner[c] === i);
          if (order.origin != null && !routeTo(world, g, i, order.points, order.origin).length)
              delete order.origin;
          if (g.owner[dest] !== i || !currentRoute(world, g, i, order).length) {
              order.points = [];
              delete order.origin;
              report(g, nations[i].name + (g.owner[dest] === g.player ? ' · 进路目标已控制，转为自动推进' : ' · 进路中断，恢复自动规划'));
          }
      }
  }

  const outcomes = {
      line: ['夜行专列', '沿线建起接力站，补给每 4 日额外恢复 1 点。'],
      replace: ['轮训营', '伤员和新兵在后方合训，补员间隔由 4 日缩短为 3 日。'],
      shield: ['城上哨网', '预警哨接通了工厂警铃，每次空袭减少 2 点工业损伤。'],
      strike: ['重型机翼', '远程机组完成换装，每次突破拦截多造成 2 点工业损伤。'],
      landing: ['深水码头', '运输线延伸至滩头，跨海进攻战力提高 12%。'],
      port: ['岸防灯塔', '夜哨覆盖沿海港口，抵御登陆时防守战力提高 15%。'],
      draft: ['分区征训', '各区分担新兵操练，步兵与炮兵训练缩短 1 日。'],
      repair: ['流动工坊', '铁路检修车开进厂区，每日额外修复 1 点工业损伤。'],
      home: ['归途路标', '守军重新标明旧路，收复本土时进攻战力提高 12%。'],
      armor: ['重装先锋', '先锋旅装配履带车，有装甲参战的战区进攻战力提高 9%。'],
      recycle: ['旧车回炉', '拆解零件送回车间，每支部队补员少花 1 点资源。'],
      spear: ['集中指挥', '各路火力统一调度，集中突破时进攻战力提高 10%。'],
      flank: ['侧翼侦察', '前哨连通脊线，侧翼迂回时进攻战力提高 10%。'],
      save: ['标准工件', '各厂采用同一规格，每支新部队训练少花 1 点资源。'],
      multi: ['分区转运', '各线独立配给，多线额外补给损耗减半。'],
      escort: ['空海联络', '护航机进驻前沿，跨海进攻及防御战力提高 7%。'],
      air: ['高空巡逻', '轮值机组进驻机场，航空占优时进攻战力提高 10%。'],
      fuel: ['轻载航线', '机组改用接力补油，每次工业轰炸少花 1 点资源。'],
      city: ['街垒工事', '旧街改造为纵深工事，城市和首都防守战力提高 15%。'],
      counter: ['前沿预备队', '小队守住出发阵地，反击战力提高 14%。'],
      mech: ['车队学校', '学员在运输线上实训，机械化和装甲训练缩短 1 日。'],
      recruits: ['后备名册', '退役技工重返岗位，每 4 日增加 1 点人力。'],
      trade: ['商港协定', '港务局减免装卸费，每批贸易收货可多得 2 点资源。'],
      ocean: ['沿岸仓储', '各港共享储备，有跨海战线时每 3 日补回 1 点资源。'],
      training: ['流水作业', '训练场分批接收新员，所有训练缩短 1 日。'],
      reserve: ['地方供给', '驻军就地补给，作战时每 3 日恢复 1 点补给。'],
      forest: ['林中哨所', '哨所之间铺设隐蔽小径，林地防守战力提高 18%。'],
      mountain: ['山口驮队', '驮队越过险道，山地进攻与防守战力提高 12%。'],
      ore: ['矿区支线', '第一列矿车到站，每 4 日增加 2 点资源。'],
      works: ['联合钢厂', '冶炼车间并轨，每 16 日增加 1 点基础工业。']
  };
  const chapters = [
      ['山河动脉', '第一车钢材停在岔路口。向西铺设新轨，还是向东扩建机场？',
          ['贯通西线', '隧道打通，首批夜车该运粮秣还是运新兵？', 'line', 'replace'],
          ['振翼长空', '工厂上空出现敌机。留守工业带，还是主动压制敌方产线？', 'shield', 'strike']],
      ['两洋之间', '两岸同时发来造船订单，内陆各州也要求扩建军工厂。',
          ['远洋舰队', '船坞夜间不停工，选择远征运输或本土警戒。', 'landing', 'port'],
          ['内陆动员', '闲置机棚可以改成训练营，也能容纳抢修车间。', 'draft', 'repair']],
      ['雪线以北', '雪季将至，重车和货列争用最后一批燃料。',
          ['冻土铁路', '北线清雪完毕，列车可以接济远方，也能载回反攻部队。', 'line', 'home'],
          ['钢铁洪流', '冰原试车结束，改进重装还是优先回收零件？', 'armor', 'recycle']],
      ['窄门计划', '参谋部在狭长边境推演，快速突进与持久战需要不同的铁路表。',
          ['机动走廊', '山口一线展开，两支先遣队分别请求正面火力和侧翼侦察。', 'spear', 'flank'],
          ['统筹配给', '有限的原料要先保工厂，还是保多条战线？', 'save', 'multi']],
      ['潮汐会议', '港口熄灯，舰队和飞行队同时要求增设观测站。',
          ['环海屏障', '商船等待编队出港，沿岸城镇也需要警戒。', 'escort', 'port'],
          ['争夺天空', '飞行队可拦截来袭机群，或为远程轰炸节省燃料。', 'shield', 'fuel']],
      ['河谷防线', '桥梁后是城市，城外是平原。选择固守据点或建设机动力量。',
          ['纵深防御', '工程兵备好了石料，步兵则请求留出反击通道。', 'city', 'counter'],
          ['机动防御', '军校可培养车组，也能为地方预备队培训骨干。', 'mech', 'recruits']],
      ['潮门初开', '十一座港口在晨雾里亮灯。护送船队和寻找原料同样紧迫。',
          ['联合舰队', '舰桥收到两份请求，护航运输，或让航空队先行。', 'escort', 'air'],
          ['海上商路', '商会提出减免港费，船主希望沿岸增设仓库。', 'trade', 'ocean']],
      ['百川汇流', '征募站排起长队，兵工厂的订单也堆到了门外。',
          ['军工新城', '一座新厂落成，扩建训练场或设立抢修队。', 'training', 'repair'],
          ['地方动员', '各区报来名册，扩充后备人力或向各线输送物资。', 'recruits', 'reserve']],
      ['灰帆归港', '巡洋舰护送最后一批商船返港。', ['海岸警戒', '驻防灯塔或护送船队。', 'port', 'escort'], ['沿海工坊', '扩修船厂或开辟仓储。', 'repair', 'ocean']],
      ['高原火线', '山地炮队在垭口等候调令。', ['山地攻势', '开通山道或集中火力。', 'mountain', 'spear'], ['内线准备', '修复工厂或征集新兵。', 'repair', 'draft']],
      ['冰湾长夜', '漫长极夜中，渔港成了北方补给点。', ['峡湾舰队', '守港或护航。', 'port', 'escort'], ['北方航道', '接通铁路或海仓。', 'line', 'ocean']],
      ['平原烽火', '三个方向同时传来边防急报。', ['轮换防区', '强调分区转运或地方供给。', 'multi', 'reserve'], ['城镇自卫', '修筑工事或准备反击。', 'city', 'counter']],
      ['沙岸新井', '驼队沿着新矿脉抵达海边。', ['矿道', '铺设矿轨或扩建钢厂。', 'ore', 'works'], ['绿洲驿站', '训练机动部队或保障补给。', 'mech', 'line']],
      ['季雨来信', '第一场季雨封住山口，林间村镇和机动部队都在等待调令。',
          ['山林固守', '哨兵发现一条隐蔽小路，守住密林还是抢通山道？', 'forest', 'mountain'],
          ['机动反击', '公路恢复通行，集结预备队或优先夺回失地。', 'counter', 'home']],
      ['群岛回声', '各岛用信号灯传来巡航请求。', ['外岛防务', '扩建码头或加固岸防。', 'landing', 'port'], ['群岛补给', '沿岸设仓或补贴贸易。', 'ocean', 'trade']],
      ['荒原列车', '穿越内陆的列车迎来首批旅客。', ['内陆新镇', '开通货运或扩建钢厂。', 'line', 'works'], ['海岸预备', '征募后备或编组护航。', 'recruits', 'escort']],
      ['林场换季', '冰河解冻，林场恢复运输。', ['大陆公路', '保卫林场或扩建铁路。', 'forest', 'line'], ['工厂改造', '回收旧车或简化零件。', 'recycle', 'save']],
      ['山道商队', '商队发现翻越边境的近路。', ['崎岖前线', '山口驮运或派出侦察。', 'mountain', 'flank'], ['小城工场', '压低成本或组织抢修。', 'save', 'repair']],
      ['大河涨水', '雨季迫使仓库迁至高地。', ['林间营地', '林地守备或地方补给。', 'forest', 'reserve'], ['河运协作', '积累原料或增加人手。', 'ore', 'recruits']],
      ['云上哨兵', '山巅机场刚刚铺完跑道。', ['山脊机场', '空中巡逻或保卫工业。', 'air', 'shield'], ['悬崖小道', '巩固山道或迂回前进。', 'mountain', 'flank']],
      ['两岸车队', '新桥接通两岸的运输线。', ['沙地车队', '组建重装先锋或车队学校。', 'armor', 'mech'], ['河口要塞', '保卫首都或发起反击。', 'city', 'counter']],
      ['金岸码头', '码头工人请愿修建铁路。', ['出口航道', '港口贸易或护航。', 'trade', 'escort'], ['内陆建设', '冶炼钢材或运输矿石。', 'works', 'ore']],
      ['裂谷晨光', '谷口传来前哨骑队的消息。', ['河谷穿插', '迂回或迅速反击。', 'flank', 'counter'], ['故园联防', '收复故土或分区征训。', 'home', 'draft']],
      ['南境矿灯', '矿井夜班的灯光连成一线。', ['矿山联合', '开辟矿道或降低装配成本。', 'ore', 'save'], ['南线调度', '接力补给或培训后备。', 'line', 'replace']]
  ];
  // The four epilogues of a major power are indexed by its two decisions.
  // Saves store only the decisions. No story strings need to be migrated.
  const finales = {
      0: [
          ['末班车不熄灯', '西线通车那一夜，老站长划掉了时刻表上最后一条停运通知。山口积雪时，粮秣仍能由隧道运进来。'],
          ['新兵的回程票', '军列到达西站，换防的队伍第一次在站台交接。老兵留下标着井口和哨所的手绘地图，坐原车回营休整。'],
          ['烟囱下的哨声', '东郊车间把厂笛接进预警网。下一次警报响起，值班员已把重要机床转进山腹。'],
          ['驶向云外', '旧跑道延长了三百步。首批重型机组带着工人手写的试飞记录升空，工业带外的航线从此向远方延伸。']
      ],
      1: [
          ['退潮以前', '两洋船坞采用同一份码头图纸。第一批远征船抵达浅湾，潮水退去前已卸完最后一辆牵引车。'],
          ['海角值夜人', '沿岸城市把空置的灯塔交给守军。首份联合值班表上，东西两岸的水手第一次轮在同一班。'],
          ['机棚里的操场', '旧机棚里画出炮位与街巷。校官把合练移到室内，暴雨天也能照常结业。'],
          ['移动的车间', '内陆各州把备件装上检修列车。机修队从一座工厂驶向下一座，给每条停转的产线留下检修图。']
      ],
      2: [
          ['冰原邮路', '清雪车推开最后一段积冰，穿过冻土的列车除了家信还带来了粮食和冬装。沿线小站成了固定补给点。'],
          ['回到北站', '旧站牌被搬上军列。守军照着牌背的岔路图认出故乡的渡口，给重返本土的队伍引路。'],
          ['雪地履带', '新履带第一次碾过冰河。拖救车没有派上用场，试车队把牵引绳留给了后续部队。'],
          ['第三次出厂', '废车场的拆解工为每件旧零件刻上编号。那台曾两次趴在雪沟里的发动机，又回到了车队。']
      ],
      3: [
          ['清晨一刻', '军部把几套彼此冲突的时刻表拼在一起。火炮转移完毕时，先遣队恰好抵达狭道入口。'],
          ['另一道山脊', '侦察队送回一双磨破的靴子和一张新图。车队照图绕过谷口，在山脊另一侧发现了平坦的旧驿道。'],
          ['同一把扳手', '标准工件送达前线，车组把一箱专用工具换成了一把通用扳手。省下的钢材回到装配线。'],
          ['分开的货单', '总站拆成两处调度所。北线桥梁临时封闭，南线当天的补给车仍按表驶离仓库。']
      ],
      4: [
          ['灯火编队', '商船在领航舰灯火的引导下穿过海峡。岸基飞行队换班接力，让远洋护航一路延续到港。'],
          ['海堤上的钟', '海岸的钟塔重新报时。每到整点，灯塔守望员都要与相邻海湾交换一次船影记录。'],
          ['夜空的耳朵', '码头巡夜人戴上了监听耳机。第一次演习时，工厂在机群抵达海岸前就拉响了警报。'],
          ['海峡短航', '炼油厂把旧仓库改成中转站。沿途轮换补给之后，机组不再为了加油折返主港。']
      ],
      5: [
          ['石桥还在', '工程兵用剩下的石料加固河岸。桥头的面包铺照常开张，门外多了一道能随时合拢的街垒。'],
          ['桥下回声', '河谷守军在桥下保留了一条通道。清晨雾散之前，预备队已经从城外重新集结。'],
          ['葡萄园车校', '车校把绕过葡萄园的窄路列入考试。合格的车组能在河谷掉头，也能在狭路互相拖救。'],
          ['家乡名册', '军校派出第一批地方教员。各镇在集市旁开设轮训班，受训者农忙后依次报到。']
      ],
      6: [
          ['雾中信号', '十一座港口改用相同的灯号。归航船队穿过浓雾时，最后一艘商船也能看清护航舰的位置。'],
          ['海天接班', '航空队把晨间巡逻提前到船队离港之前。舰桥收到新航图，甲板指挥员随即升起通航旗。'],
          ['第一批免税货', '商会撤下重重收费牌。第一份新货单送到港口，腾出的舱位已装满工厂等候的原料。'],
          ['沿岸接力', '渔村旧仓改作海运中转站。远航舰队依次靠岸，每一站都留有通向下一座港口的给养。']
      ],
      7: [
          ['双班汽笛', '新城两次鸣笛，第一班学员交出器材，第二班已经列队进场。工厂和训练场共用一张轮班表。'],
          ['河畔修理厂', '第一批技师带着备用机床乘船出发。沿河工厂只需挂出白色信旗，就有检修船靠岸。'],
          ['千村点名', '征募站把名册分送各村。第一支完成轮训的后备队带回教案，邻村随即开班。'],
          ['河网粮船', '渡口把往来小船编成补给队。主河道停航后，支流上的浅底船仍把粮袋送到了驻地。']
      ],
      13: [
          ['林间密语', '雨声淹没山口的电话，村镇间约好的竹梆声却穿透林子。最远的哨所也能提前听到消息。'],
          ['雾岭开道', '赶驮队的人在山壁刻下路标。雨停时，最后一匹驮马已经越过地图上那片空白。'],
          ['雨歇时分', '预备队在高脚屋下等了一夜。道路刚露出水面，分散的队伍就按约定在旧桥边会合。'],
          ['稻田路标', '撤离的村民留下标着田埂和渡口的信。重返故乡的队伍沿着熟悉的小路绕开了冲毁的公路。']
      ]
  };
  function epilogue(id, route, choice) {
      var _a;
      return (_a = finales[id]) === null || _a === void 0 ? void 0 : _a[route * 2 + choice];
  }
  const major = (id) => !!finales[id];
  const has = (c, k) => { var _a; return ((_a = c.agenda) === null || _a === void 0 ? void 0 : _a.effect) === k; };
  function choose(g, id, pick) {
      var _a, _b;
      const c = g.countries[id], a = c === null || c === void 0 ? void 0 : c.agenda;
      if (g.sprint || g.end || !(c === null || c === void 0 ? void 0 : c.alive) || ((_a = c.program) === null || _a === void 0 ? void 0 : _a.active) || (a === null || a === void 0 ? void 0 : a.choice) != null || ![0, 1].includes(pick))
          return false;
      const chapter = chapters[id];
      let title;
      if (!a) {
          c.agenda = { route: pick, since: g.day };
          title = chapter[pick ? 3 : 2][0];
      }
      else {
          if (g.day < a.since + 12)
              return false;
          const branch = chapter[a.route ? 3 : 2];
          a.choice = pick;
          a.effect = branch[pick ? 3 : 2];
          title = ((_b = epilogue(id, a.route, pick)) === null || _b === void 0 ? void 0 : _b[0]) || outcomes[branch[pick ? 3 : 2]][0];
      }
      if (id === g.player) {
          g.log.unshift({ day: g.day, text: nations[id].name + '国策 · ' + title });
          if (g.log.length > 80)
              g.log.pop();
      }
      return true;
  }
  function autoPolicy(g, id) {
      var _a;
      const c = g.countries[id];
      if (g.day >= 8 + id % 7 && ((_a = c.agenda) === null || _a === void 0 ? void 0 : _a.choice) == null) {
          const route = id + g.day + Number(c.resources < 45) + Number(c.supply < 60);
          choose(g, id, route % 2);
      }
  }

  const nameOf = (i) => nations[i].name;
  const inWar = (w, i) => w.a === i || w.b === i;
  const rival = (w, i) => w.a === i ? w.b : w.a;
  const findWar = (g, a, b) => g.wars.find(w => inWar(w, a) && inWar(w, b));
  const industry = (c) => Math.max(0, c.industry - (c.damage || 0));
  const lord = (g, id) => { var _a; return (_a = g.countries[id].subject) === null || _a === void 0 ? void 0 : _a.lord; };
  const pauseUntil = (g, a, b) => (g.truces || []).reduce((v, t) => ((t.a === a && t.b === b) || (t.a === b && t.b === a)) ? Math.max(v, t.until) : v, 0);
  const own = (g, i) => g.owner.reduce((n, k) => n + Number(i === k), 0);
  const subjects = (g, id = g.player) => g.countries.flatMap((c, i) => { var _a; return c.alive && ((_a = c.subject) === null || _a === void 0 ? void 0 : _a.lord) === id ? [i] : []; });
  function log(g, text) {
      g.log.unshift({ text, day: g.day });
      if (g.log.length > 80)
          g.log.length = 80;
  }
  const warName = (g, w) => { var _a; return (w === null || w === void 0 ? void 0 : w.tag) == null ? '' : ((_a = g.names) === null || _a === void 0 ? void 0 : _a[w.tag]) || ''; };
  function cleanName(text) {
      return Array.from(text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>&"']/g, '').trim()).slice(0, 16).join('');
  }
  function setName(g, id, text) {
      var _a;
      const names = (_a = g.names) !== null && _a !== void 0 ? _a : (g.names = []);
      const clean = cleanName(text);
      if (!clean || id < 0 || id >= 48 || id > names.length || names.some((v, i) => i !== id && v === clean))
          return '请输入不重复的番号，最多 16 字';
      const old = names[id];
      names[id] = clean;
      log(g, (old ? old + ' 更名为 ' : '设立番号 · ') + clean);
      return '';
  }
  function assignName(g, enemy, tag) {
      var _a;
      const w = findWar(g, g.player, enemy);
      if (!w || tag !== -1 && (!((_a = g.names) === null || _a === void 0 ? void 0 : _a[tag]) || g.wars.some(t => t !== w && t.tag === tag)))
          return false;
      if (tag >= 0)
          w.tag = tag;
      else
          delete w.tag;
      log(g, (warName(g, w) || '自动番号') + ' · 调往对' + nameOf(enemy) + '战线');
      return true;
  }
  function transfer(src, dst, n) {
      const amount = Math.max(0, Math.min(n, src.resources, 999 - dst.resources));
      src.resources -= amount;
      dst.resources += amount;
      return amount;
  }
  const prisonerKey = (holder, from) => holder * nations.length + from;
  const prisoners = (g, holder, from) => { var _a, _b, _c; return (_c = (_b = (_a = g.prisoners) === null || _a === void 0 ? void 0 : _a[prisonerKey(holder, from)]) === null || _b === void 0 ? void 0 : _b.reduce((n, k) => n + k, 0)) !== null && _c !== void 0 ? _c : 0; };
  function release(g, holder, from, count) {
      var _a;
      const k = prisonerKey(holder, from), entry = (_a = g.prisoners) === null || _a === void 0 ? void 0 : _a[k];
      if (!entry)
          return;
      for (let u = 0; u < 6 && count > 0; u++) {
          const n = Math.min(count, entry[u]);
          count -= n;
          entry[u] -= n;
          if (g.countries[from].alive)
              g.countries[from].replacements[u] += n;
      }
      if (!entry.some(Boolean))
          delete g.prisoners[k];
  }
  function returnPOW(g, i, swap) {
      const p = g.player, n = prisoners(g, p, i), count = swap ? Math.min(n, prisoners(g, i, p)) : n;
      if (!count || g.sprint || g.end)
          return false;
      release(g, p, i, count);
      if (swap)
          release(g, i, p, count);
      log(g, nameOf(i) + (swap ? ' · 等量交换战俘，各 ' : ' · 遣返战俘 ') + count + ' 支');
      return true;
  }
  function redeem(g, i) {
      const p = g.player, n = prisoners(g, i, p), cost = 2 * n;
      if (!n || g.sprint || g.end || g.countries[p].resources < cost || g.countries[i].resources + cost > 999)
          return false;
      transfer(g.countries[p], g.countries[i], cost);
      release(g, i, p, n);
      log(g, '从' + nameOf(i) + '赎回 ' + n + ' 支部队，支付 ' + cost + ' 资源');
      return true;
  }
  function capture(g, holder, from, u) {
      var _a, _b;
      var _c;
      const k = prisonerKey(holder, from);
      const row = (_b = (_c = ((_a = g.prisoners) !== null && _a !== void 0 ? _a : (g.prisoners = {})))[k]) !== null && _b !== void 0 ? _b : (_c[k] = [0, 0, 0, 0, 0, 0]);
      row[u]++;
      if (holder === g.player || from === g.player)
          log(g, nameOf(holder) + '俘获' + nameOf(from) + '部队 1 支');
  }
  function stopRaid(g, i) {
      const c = g.countries[i];
      delete c.raid;
      delete c.sortie;
  }
  function closeFront(g, w, rest = 0) {
      var _a;
      if (!g.wars.includes(w))
          return;
      const { a, b } = w;
      g.wars = g.wars.filter(x => x !== w);
      for (const child of g.wars.filter(x => x.calledBy != null && inWar(w, x.calledBy) && inWar(x, rival(w, x.calledBy))))
          closeFront(g, child, rest);
      g.battles = g.battles.filter(x => !inWar(w, x.attacker) || !inWar(w, x.defender));
      for (const i of [a, b]) {
          const c = g.countries[i];
          if (c.priority === rival(w, i))
              c.priority = -1;
          if (c.raid === rival(w, i))
              stopRaid(g, i);
      }
      if (inWar(w, g.player)) {
          if (g.orders)
              delete g.orders[rival(w, g.player)];
          if (warName(g, w))
              log(g, warName(g, w) + ' · 结束对' + nameOf(rival(w, g.player)) + '任务，番号待命');
      }
      if (rest && g.countries[a].alive && g.countries[b].alive)
          ((_a = g.truces) !== null && _a !== void 0 ? _a : (g.truces = [])).push({ a, b, until: g.day + rest });
  }
  function clearSubject(g, i) {
      if (!g.countries[i].subject)
          return;
      delete g.countries[i].subject;
      for (const w of g.wars)
          if (w.calledBy != null && w.a === i)
              delete w.calledBy;
  }
  function endPact(g, p) {
      const a = g.countries[p.from];
      if (p.kind === 'builders' && a.alive)
          a.manpower = Math.min(999, a.manpower + p.amount);
  }
  function dropPacts(g, a, b) {
      if (g.pacts)
          g.pacts = g.pacts.filter(x => {
              if ((x.from === a || x.to === a) && (b == null || x.from === b || x.to === b)) {
                  endPact(g, x);
                  return false;
              }
              return true;
          });
  }
  function retire(g, i) {
      const c = g.countries[i];
      c.alive = false;
      c.queue = [];
      stopRaid(g, i);
      if (c.program)
          delete c.program.active;
      clearSubject(g, i);
      for (const s of subjects(g, i)) {
          clearSubject(g, s);
          log(g, nameOf(s) + '恢复独立');
      }
      for (const w of [...g.wars])
          if (inWar(w, i))
              closeFront(g, w);
      if (g.treaties)
          delete g.treaties[i];
      if (g.inactiveTreaties)
          g.inactiveTreaties = g.inactiveTreaties.filter(x => x.a !== i && x.b !== i);
      if (g.truces)
          g.truces = g.truces.filter(x => x.a !== i && x.b !== i);
      dropPacts(g, i);
      if (g.prisoners)
          for (let n = 0; n < g.countries.length; n++) {
              release(g, i, n, Infinity);
              release(g, n, i, Infinity);
          }
  }
  function integrationBlock(g, p, i) {
      const s = g.countries[i].subject;
      if (g.end || !s || s.lord !== p || !g.countries[i].alive)
          return '没有附属关系';
      if (g.day < s.since + 30)
          return '第 ' + (s.since + 30) + ' 日可整合';
      if (g.wars.some(w => inWar(w, i)))
          return '请先结束该国战事';
      return '';
  }
  function integrate(g, p, i) {
      if (integrationBlock(g, p, i))
          return false;
      for (let k = 0; k < g.owner.length; k++)
          if (g.owner[k] === i)
              g.owner[k] = p;
      if (p === g.player && g.campaign)
          g.campaign.foreign = true;
      retire(g, i);
      log(g, nameOf(p) + '和平整合' + nameOf(i) + '，现有控制区转为直辖');
      return true;
  }
  const terms = ['协议停战', '傀儡国 · 归还首都', '傀儡国 · 归还全部本土'];
  function pressure(world, g, p, i) {
      const c = g.countries[i], mine = g.countries[p];
      let lost = 0, total = 0;
      const cap = world.cells.find(x => x.capital && x.home === i);
      for (const t of world.cells)
          if (t.home === i) {
              total++;
              if (g.owner[t.id] !== i)
                  lost++;
          }
      const occupation = g.owner[cap.id] === p || lord(g, g.owner[cap.id]) === p;
      const ring = cap.adj.filter(k => g.owner[k] === p || lord(g, g.owner[k]) === p).length / Math.max(1, cap.adj.length);
      const army = (c) => c.troops.reduce((n, k) => n + k, 0);
      const advantage = Math.max(-12, Math.min(16, 12 * (army(mine) / Math.max(1, army(c)) - 1)));
      const score = Math.max(0, Math.min(100, Math.round(lost * 60 / total + (occupation ? 46 : ring * 42) + advantage + (100 - c.org) * .12)));
      return { score, lost, total, advantage: Math.round(advantage), ring: Math.round(ring * 100), occupation };
  }
  // One calculation drives both the preview and the final transaction.
  function conference(world, g, p, i, mode, demand) {
      var _a, _b;
      const w = findWar(g, p, i), s = pressure(world, g, p, i);
      const src = g.countries[demand >= 0 ? i : p], dst = g.countries[demand >= 0 ? p : i];
      const cost = Math.abs(demand);
      const needed = Math.max(0, (mode === 1 ? 78 : mode === 2 ? 64 : Math.max(0, 25 - Math.floor((g.day - ((_a = w === null || w === void 0 ? void 0 : w.since) !== null && _a !== void 0 ? _a : g.day)) / 3))) + Math.round(demand * .8));
      const party = (id, main, enemy) => { var _a; return id === main || ((_a = findWar(g, id, enemy)) === null || _a === void 0 ? void 0 : _a.calledBy) === main; };
      const give = [], back = [];
      let otherCapital = '', isolated = false;
      for (const cell of world.cells) {
          if (cell.home !== p && cell.home !== i)
              continue;
          const h = g.owner[cell.id];
          if (h === cell.home)
              continue;
          if (cell.capital) {
              if (party(h, cell.home === p ? i : p, cell.home))
                  (cell.home === p ? back : give).push(cell.id);
              else
                  otherCapital = nameOf(cell.home) + '首都仍由' + nameOf(h) + '控制';
          }
          else if (mode === 2 && cell.home === i && h === p)
              give.push(cell.id);
      }
      for (const k of give)
          if (world.cells[k].capital && !world.cells[k].adj.some(j => g.owner[j] === i || give.includes(j)))
              isolated = true;
      let error = '';
      if (!w || g.sprint || g.end || !terms[mode] || !Number.isInteger(demand) || cost > 30)
          error = '当前无法签约';
      else if (mode && (i === g.player || g.countries[p].subject || g.countries[i].subject || ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly) && p === g.player))
          error = '不能建立该附属关系';
      else if (mode && otherCapital)
          error = '请先收复第三国占领的首都';
      else if (mode && subjects(g, p).some(k => { var _a; return atWar$1(g, i, k) && ((_a = findWar(g, i, k)) === null || _a === void 0 ? void 0 : _a.calledBy) !== p; }))
          error = '请先与同阵营成员停战';
      else if (cost > src.resources || dst.resources + cost > 999)
          error = '付款方资源或收款方仓位不足';
      else if (s.score < needed)
          error = '对方拒绝 · 压力尚差 ' + (needed - s.score);
      return { ...s, needed, give, back, otherCapital, isolated, error };
  }
  function settleTreaty(world, g, p, i, mode, demand) {
      const v = conference(world, g, p, i, mode, demand);
      if (v.error)
          return v.error;
      const w = findWar(g, p, i);
      for (const k of v.give)
          g.owner[k] = i;
      for (const k of v.back)
          g.owner[k] = p;
      if (demand)
          transfer(g.countries[demand > 0 ? i : p], g.countries[demand > 0 ? p : i], Math.abs(demand));
      closeFront(g, w, 30);
      if (mode) {
          for (const k of subjects(g, i))
              clearSubject(g, k);
          if (g.treaties)
              delete g.treaties[i];
          if (g.inactiveTreaties)
              g.inactiveTreaties = g.inactiveTreaties.filter(x => x.a !== i && x.b !== i);
          g.countries[i].subject = { lord: p, since: g.day };
      }
      for (const id of [p, i]) {
          let held = 0, total = 0, capital = false;
          for (const c of world.cells)
              if (c.home === id) {
                  total++;
                  if (g.owner[c.id] === id) {
                      held++;
                      if (c.capital)
                          capital = true;
                  }
              }
          if (capital || held * 2 >= total)
              g.countries[id].defeat = 0;
      }
      log(g, nameOf(p) + '与' + nameOf(i) + ' · ' + terms[mode] + (demand ? '，' + nameOf(demand > 0 ? i : p) + '支付 ' + Math.abs(demand) + ' 资源' : ''));
      return '';
  }
  const pactLabels = { subsidy: '战争补贴', builders: '租借建设队', trade: '贸易权', reparation: '赔付' };
  function pactBlock(g, i, k, value = 4) {
      var _a, _b, _c;
      if (g.sprint || g.end || atWar$1(g, g.player, i) || !g.countries[i].alive || i === g.player)
          return '无法签约';
      const t = treaty(g, i);
      if (((_b = (_a = g.pacts) === null || _a === void 0 ? void 0 : _a.length) !== null && _b !== void 0 ? _b : 0) >= 96 || ((_c = g.pacts) === null || _c === void 0 ? void 0 : _c.some(x => x.kind === k && (x.from === i && x.to === g.player || x.to === i && x.from === g.player))))
          return '协议执行中';
      if (k !== 'subsidy' && lord(g, i) !== g.player && t.trust < 50)
          return '关系需达 50';
      if (k === 'builders' && g.countries[i].manpower < 12)
          return '对方人力不足';
      if (k === 'subsidy' && (value > 8 || value < 1 || g.countries[g.player].resources < value))
          return '本国资源不足';
      if (k === 'trade' && g.countries[i].resources > 993)
          return '对方库存空间不足';
      if (k === 'builders' && builders(g, g.player) >= 2)
          return '最多同时租借两支建设队';
      if (k === 'trade' && g.countries[g.player].resources < 6)
          return '需要 6 资源';
      return '';
  }
  function signPact(g, i, k, value = 4, duration = 30) {
      var _a;
      if (pactBlock(g, i, k, value) || ![20, 30, 60].includes(duration))
          return false;
      const out = k === 'subsidy', from = out ? g.player : i, to = out ? i : g.player;
      if (k === 'builders')
          g.countries[i].manpower -= 12;
      if (k === 'trade')
          transfer(g.countries[g.player], g.countries[i], 6);
      ((_a = g.pacts) !== null && _a !== void 0 ? _a : (g.pacts = [])).push({ kind: k, from, to, amount: k === 'builders' ? 12 : k === 'trade' ? 6 : value, next: g.day + 10, until: g.day + duration });
      log(g, nameOf(i) + ' · ' + pactLabels[k] + '至第 ' + (g.day + duration) + ' 日');
      return true;
  }
  function builders(g, id) { var _a; return Math.min(2, ((_a = g.pacts) === null || _a === void 0 ? void 0 : _a.filter(t => t.kind === 'builders' && t.to === id).length) || 0); }
  function contracts(g) {
      if (g.pacts)
          g.pacts = g.pacts.filter(x => {
              if (x.kind === 'subsidy' && x.next <= g.day) {
                  const amount = transfer(g.countries[x.from], g.countries[x.to], x.amount);
                  const t = contractTrust(g, x.from, x.to);
                  t.trust = Math.min(100, t.trust + Math.ceil(amount / 2));
                  log(g, nameOf(x.to) + '收到战争补贴 ' + amount);
                  x.next += 10;
              }
              if (x.until > g.day)
                  return true;
              endPact(g, x);
              log(g, pactLabels[x.kind] + '已到期');
              return false;
          });
      for (const [i, c] of g.countries.entries())
          if (c.alive) {
              const s = c.subject;
              if (s && g.day > s.since && (g.day - s.since) % 10 === 0) {
                  const n = transfer(c, g.countries[s.lord], Math.min(6, Math.floor((c.resources - 24) / 10)));
                  if (n && s.lord === g.player)
                      log(g, nameOf(i) + '进贡资源 ' + n);
              }
              const crews = builders(g, i);
              if (crews && g.day % 10 === 0)
                  c.industry = Math.min(180, c.industry + crews);
          }
  }
  function readyAir(world, g, id) {
      const c = g.countries[id];
      if (id === g.player && g.guard) {
          return guardCounts(g, id, g.guard, neighbors(world, g, id)).free[4];
      }
      const n = c.troops[4];
      return n - Math.round(n * .09) - Math.round(n * .03);
  }
  function raidBlock(g, i) {
      var _a;
      const c = g.countries[i];
      if (c.raid == null || !atWar$1(g, i, c.raid))
          return '尚未指定交战目标';
      if (i === g.player && ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly))
          return '守土止步已开启';
      if (g.weather === '大雾')
          return '大雾停飞';
      if (!c.troops[4])
          return '没有航空兵';
      if (c.resources < (has(c, 'fuel') ? 1 : 2))
          return '资源不足';
      return '';
  }
  function airDay(world, g) {
      const hit = new Set();
      for (const [i, c] of g.countries.entries()) {
          delete c.sortie;
          if (c.raid == null || raidBlock(g, i))
              continue;
          const target = c.raid, t = g.countries[target];
          const count = Math.min(8, Math.ceil(c.troops[4] / 2), readyAir(world, g, i));
          if (!count)
              continue;
          c.resources -= has(c, 'fuel') ? 1 : 2;
          const intercept = Math.floor(t.troops[4] / 5) + (has(t, 'shield') ? 2 : 0);
          const attack = Math.ceil(count * (g.weather === '晴朗' ? 1 : .65));
          const hits = Math.max(0, Math.min(attack + (has(c, 'strike') && attack > intercept ? 2 : 0) - intercept, Math.floor(t.industry * .55) - (t.damage || 0)));
          c.sortie = { target, count, hits, day: g.day };
          if (hits) {
              t.damage = (t.damage || 0) + hits;
              hit.add(target);
          }
          if ((i === g.player || target === g.player) && (g.day % 6 === 0 || g.day === findWar(g, i, target).since + 1))
              log(g, nameOf(i) + '出击 ' + count + ' 支航空兵，' + nameOf(target) + (hits ? '工业受损 ' + hits : '未受新增损伤'));
      }
      for (const [i, c] of g.countries.entries())
          if (c.damage && !hit.has(i)) {
              c.damage = Math.max(0, c.damage - 1 - builders(g, i) - Number(has(c, 'repair')));
          }
  }

  // Keep nation ids and historical records stable. A map title reflects the
  // allegiance at the displayed date, including country 0 as a valid lord.
  function allegiance(g) {
      var _a, _b;
      return (_b = (_a = g === null || g === void 0 ? void 0 : g.countries) === null || _a === void 0 ? void 0 : _a.map(c => { var _a, _b; return c.alive ? (_b = (_a = c.subject) === null || _a === void 0 ? void 0 : _a.lord) !== null && _b !== void 0 ? _b : -1 : -1; })) !== null && _b !== void 0 ? _b : [];
  }
  function realmName(i, master) {
      const name = nations[i].name;
      return master != null && master >= 0 && nations[master] ?
          nations[master].name.replace(/(国|联邦)$/, '') + '属' + name : name;
  }
  function mapTitle(g, i) {
      var _a;
      return realmName(i, (_a = g.countries[i].subject) === null || _a === void 0 ? void 0 : _a.lord);
  }

  const groups = ['国家路线', '工业建设', '军备改革'];
  const followups = {
      0: ['隧道复线', '军列换防', '地下车间', '远航机场', '山海联运'],
      1: ['跨洋船团', '双岸哨所', '州立兵校', '机库分厂', '两洋工委'],
      2: ['雪原驿站', '冻土归乡', '履带厂区', '冰河熔炉', '北地联合'],
      3: ['走廊突击', '山脊电台', '通用底盘', '分流车站', '铁道总署'],
      4: ['航路护旗', '海峡堡垒', '离岛雷达', '海上油库', '灯塔议会'],
      5: ['桥头驻军', '河谷预备', '山城车队', '乡镇军校', '河谷同盟'],
      6: ['雾港灯号', '甲板勤务', '群港免税', '远岛仓群', '群岛调度'],
      7: ['轮班工厂', '河畔船坞', '乡村名册', '粮船编队', '百川议会'],
      13: ['密林信标', '雨季栈道', '谷口轮防', '故土向导', '山河联络']
  };
  const special = ['supply', 'people', 'industry', 'ore'];
  const symbols = {
      line: 'supply', replace: 'units', shield: 'shield', strike: 'radar', landing: 'anchor', port: 'marker', draft: 'people', repair: 'industry',
      home: 'home', armor: 'war', recycle: 'ore', spear: 'war', flank: 'route', save: 'industry', multi: 'supply', escort: 'anchor', air: 'radar',
      fuel: 'ore', city: 'home', counter: 'war', mech: 'supply', recruits: 'people', trade: 'diplomacy', ocean: 'anchor', training: 'units',
      reserve: 'supply', forest: 'shield', mountain: 'route', ore: 'ore', works: 'industry'
  };
  const cache = new Map();
  function nodes(id) {
      const existing = cache.get(id);
      if (existing)
          return existing;
      const list = [];
      const add = (id, name, days, icon, detail, effect, parents = [], excludes, reward) => list.push({ id, name, days, icon, detail, effect, parents, excludes, reward });
      const book = chapters[id];
      for (const r of [0, 1]) {
          const path = book[r ? 3 : 2];
          add(r, path[0], 12, r ? 'radar' : 'route', book[1], '完成后在「' + outcomes[path[2]][0] + '」与「' + outcomes[path[3]][0] + '」中选择一项长期国策。', [], 1 - r);
          for (const k of [0, 1]) {
              const n = 2 * r + k, entry = outcomes[path[k ? 3 : 2]], story = epilogue(id, r, k);
              add(2 + n, entry[0], 0, symbols[path[k ? 3 : 2]] || 'flag', path[1], entry[1], [r], 2 + (n ^ 1));
              if (story) {
                  const benefits = ['立即获得 15 补给和 12 资源。', '立即获得 24 人力和 10 组织度。', '基础工业提升 4 点。', '立即获得 32 资源。'];
                  const grants = [[0, 0, 12, 15, 0], [0, 24, 0, 0, 10], [4, 0, 0, 0, 0], [0, 0, 32, 0, 0]];
                  add(6 + n, followups[id][n], 18, special[n], story[0] + ' · ' + story[1], benefits[n], [2 + n], undefined, grants[n]);
              }
          }
      }
      if (major(id))
          add(10, followups[id][4], 24, 'crown', '各地代表带来首批工程的记录，把临时办法写入常设制度。', '长期效果 · 每 6 日额外恢复 1 点组织度。', [6, 7, 8, 9]);
      add(11, '全国普查', 14, 'industry', '从矿井到小作坊，重新登记各地设备和闲置厂房。', '基础工业提升 3 点。', [], undefined, [3, 0, 0, 0, 0]);
      add(12, '开拓矿区', 18, 'ore', '工务局将新建铁路优先接入矿区，把第一批矿石送往仓库。', '立即获得 28 资源。', [11], 13, [0, 0, 28, 0, 0]);
      add(13, '扩建城镇', 18, 'home', '在工厂周围新建住宅，让外地工人和家属安顿下来。', '立即获得 30 人力。', [11], 12, [0, 30, 0, 0, 0]);
      add(14, '矿运专线', 20, 'route', '在干线上增设列车会让站，保证运矿列车按时进厂。', '长期效果 · 每 12 日额外获得 1 资源。', [12]);
      add(15, '技校联办', 20, 'people', '车间向学徒开放，各城镇合办常设技校。', '长期效果 · 每 12 日额外获得 1 人力。', [13]);
      add(16, '工业联合体', 26, 'tech', '统一设备接口和检验办法，分散的小厂也能为大厂供货。', '长期效果 · 每 45 日基础工业提升 1 点。', [14, 15]);
      add(20, '参谋学堂', 14, 'book', '招收前线军官，汇编陆海军协同作战经验。', '立即恢复 8 补给。完成后可分别推进两项准备工作。', [], undefined, [0, 0, 0, 8, 0]);
      add(21, '联合演训', 16, 'war', '海军与航空兵在同一天组织调动演练。', '立即恢复 6 组织度和 8 补给。与「地方军械所」可先后完成。', [20], undefined, [0, 0, 0, 8, 6]);
      add(22, '地方军械所', 16, 'industry', '把修理车间下放到各地驻防部队附近。', '基础工业提升 2 点，立即获得 15 资源。与「联合演训」可先后完成。', [20], undefined, [2, 0, 15, 0, 0]);
      add(23, '海空协同', 24, 'anchor', '教官共享训练场与通信教材，集中培养航海和飞行骨干。', '长期效果 · 新训海军和航空兵缩短 1 日，最短 2 日。', [21], 24);
      add(24, '本土要塞', 24, 'shield', '把防御工事联成勤务网，预先标出物资接收地点。', '长期效果 · 在本国原属地区防守时战力提高 6%。', [22], 23);
      add(25, '联勤总部', 26, 'supply', '以统一的货运表协调前线和后方，减少积压。', '长期效果 · 每 8 日额外恢复 1 补给。', [23, 24]);
      cache.set(id, list);
      return list;
  }
  const enacted = (c, id) => { var _a, _b; return (_b = (_a = c.program) === null || _a === void 0 ? void 0 : _a.done.includes(id)) !== null && _b !== void 0 ? _b : false; };
  function complete(c, day, id) {
      const a = c.agenda;
      if (id < 2)
          return (a === null || a === void 0 ? void 0 : a.route) === id && day >= a.since + 12;
      if (id < 6)
          return (a === null || a === void 0 ? void 0 : a.choice) != null && 2 + 2 * a.route + a.choice === id;
      return enacted(c, id);
  }
  function current(c, day) {
      var _a;
      if (c.agenda && day < c.agenda.since + 12)
          return { id: c.agenda.route, since: c.agenda.since };
      return (_a = c.program) === null || _a === void 0 ? void 0 : _a.active;
  }
  function status$1(c, day, all, v) {
      var _a;
      if (complete(c, day, v.id))
          return 'done';
      const active = (_a = current(c, day)) === null || _a === void 0 ? void 0 : _a.id;
      if (active === v.id)
          return 'running';
      if (v.excludes != null && (complete(c, day, v.excludes) || active === v.excludes))
          return 'closed';
      if (!v.parents.length || v.parents.some(n => complete(c, day, n)))
          return 'ready';
      return v.parents.every(n => status$1(c, day, all, all.find(k => k.id === n)) === 'closed') ? 'closed' : 'wait';
  }
  function openNode(g, ids) {
      var _a, _b, _c, _d;
      const c = g.countries[g.player], all = nodes(g.player), running = current(c, g.day);
      if (running && (!ids || ids.includes(running.id)))
          return running.id;
      const items = ids ? ids.map(j => all.find(v => v.id === j)) : all;
      return (_d = (_b = (_a = items.find(v => status$1(c, g.day, all, v) === 'ready')) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : (_c = items.slice().reverse().find(v => complete(c, g.day, v.id))) === null || _c === void 0 ? void 0 : _c.id) !== null && _d !== void 0 ? _d : items[0].id;
  }
  function record$2(g, text) {
      g.log.unshift({ day: g.day, text: '国策 · ' + text });
      if (g.log.length > 80)
          g.log.pop();
  }
  function adopt(g, id) {
      var _a;
      const p = g.player, c = g.countries[p], all = nodes(p), v = all.find(n => n.id === id);
      if (!v || g.end || g.watching || g.sprint || !c.alive || current(c, g.day) || status$1(c, g.day, all, v) !== 'ready')
          return false;
      if (id < 6)
          return choose(g, p, id < 2 ? id : id % 2);
      ((_a = c.program) !== null && _a !== void 0 ? _a : (c.program = { done: [] })).active = { id, since: g.day };
      record$2(g, '推行「' + v.name + '」，第 ' + (g.day + v.days) + ' 日完成');
      return true;
  }
  function advanceProgram(g, id = g.player) {
      var _a, _b;
      const c = g.countries[id];
      if (g.watching || g.sprint || !c.alive)
          return;
      const a = (_a = c.program) === null || _a === void 0 ? void 0 : _a.active;
      if (a) {
          const v = nodes(id).find(n => n.id === a.id);
          if (g.day >= a.since + v.days) {
              c.program.done.push(a.id);
              delete c.program.active;
              if (v.reward) {
                  const [ind, people, resources, supply, org] = v.reward;
                  c.industry = Math.min(180, c.industry + ind);
                  c.manpower = Math.min(999, c.manpower + people);
                  c.resources = Math.min(999, c.resources + resources);
                  c.supply = Math.min(100, c.supply + supply);
                  c.org = Math.min(100, c.org + org);
              }
              if (id === g.player)
                  record$2(g, '「' + v.name + '」已完成');
          }
      }
      else if (id === g.player && ((_b = c.agenda) === null || _b === void 0 ? void 0 : _b.since) === g.day - 12 && c.agenda.choice == null)
          record$2(g, '国家路线已就绪，请选择长期国策');
      if (enacted(c, 10) && g.day % 6 === 0)
          c.org = Math.min(100, c.org + 1);
      if (enacted(c, 14) && g.day % 12 === 0)
          c.resources = Math.min(999, c.resources + 1);
      if (enacted(c, 15) && g.day % 12 === 0)
          c.manpower = Math.min(999, c.manpower + 1);
      if (enacted(c, 16) && g.day % 45 === 0)
          c.industry = Math.min(180, c.industry + 1);
      if (enacted(c, 25) && g.day % 8 === 0)
          c.supply = Math.min(100, c.supply + 1);
      if (id === g.player && g.delegated && !current(c, g.day) && g.day % 5 === 0)
          adopt(g, openNode(g));
  }
  // Replay the ordered node list against the dependency graph, never reapply rewards.
  function validProgram(c, day, id) {
      const t = c.program;
      if (t === undefined)
          return true;
      const all = nodes(id);
      if (!t || !Array.isArray(t.done) || t.done.length > all.length)
          return false;
      const sample = { ...c, program: { done: [] } };
      for (const k of t.done) {
          const v = all.find(n => n.id === k && k >= 6);
          if (!v || status$1(sample, day, all, v) !== 'ready')
              return false;
          sample.program.done.push(k);
      }
      if (t.active !== undefined) {
          const a = t.active, v = all.find(n => n.id === (a === null || a === void 0 ? void 0 : a.id) && a.id >= 6);
          if (!v || !Number.isInteger(a.since) || a.since < 0 || a.since > day || day >= a.since + v.days ||
              current(sample, day) || status$1(sample, a.since, all, v) !== 'ready')
              return false;
      }
      return true;
  }

  const N = nations.length;
  const YEAR = 365, DEADLINE = YEAR * 10;
  const yearOf = (g) => Math.min(10, 1 + Math.floor(g.day / YEAR));
  // AI decision timing only. Training, production, attrition and combat have
  // no difficulty multiplier. firstAttack is inclusive and applies to AI wars
  // against the player, never to a counterattack in a war the player started.
  const difficultyRules = [
      { firstAttack: 120, maxFronts: 1, review: 12, seek: 18, minScore: 1.12, terrainBias: 0, flank: 0 },
      { firstAttack: 40, maxFronts: 1, review: 6, seek: 13, minScore: .78, terrainBias: 1, flank: 0 },
      { firstAttack: 30, maxFronts: 2, review: 4, seek: 11, minScore: .84, terrainBias: 1.4, flank: .12 },
      { firstAttack: 15, maxFronts: 3, review: 3, seek: 8, minScore: .8, terrainBias: 1.8, flank: .2 },
      { firstAttack: 10, maxFronts: 4, review: 2, seek: 5, minScore: .75, terrainBias: 2.15, flank: .34 }
  ];
  const clamp$2 = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const name$2 = (id) => nations[id].name;
  const other = (w, id) => w.a === id ? w.b : w.a;
  const involved = (w, id) => w.a === id || w.b === id;
  const stance = (w, id) => w.a === id ? w.planA : w.planB;
  const atWar = (g, a, b) => g.wars.some(w => involved(w, a) && involved(w, b));
  const truce = (g, a, b) => { var _a; return (_a = g.truces) === null || _a === void 0 ? void 0 : _a.find(t => t.until > g.day && (t.a === a && t.b === b || t.a === b && t.b === a)); };
  // The entire evolving state, including this random stream, is JSON serializable.
  function random(g) {
      g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
      return g.seed / 4294967296;
  }
  function note(g, text, cell) {
      g.log.unshift({ day: g.day, text, cell });
      if (g.log.length > 80)
          g.log.pop();
  }
  function record$1(g) {
      var _a;
      if (((_a = g.history[g.history.length - 1]) === null || _a === void 0 ? void 0 : _a.day) === g.day)
          g.history.pop();
      const lords = allegiance(g);
      g.history.push({ day: g.day, owner: g.owner.slice(), ...(lords.some(i => i >= 0) ? { lords } : {}) });
      // Keep the opening, the latest snapshot and progressively sparser old history.
      if (g.history.length > 96)
          g.history = g.history.filter((_, i) => i >= 48 || i % 2 === 0);
  }
  function createGame(world, player, seed, difficulty = 1) {
      if (!Number.isInteger(difficulty) || !difficultyRules[difficulty])
          difficulty = 1;
      const countries = nations.map(n => ({
          industry: n.industry, manpower: n.manpower, resources: n.resources, supply: n.supply,
          tech: n.tech, troops: n.troops.slice(), org: 96, morale: 88, focus: 0,
          queue: [], alive: true, priority: -1, defeat: 0, replacements: [0, 0, 0, 0, 0, 0], research: 0
      }));
      const owner = world.cells.map(c => c.home);
      return { version: 2, campaign: { declared: false, foreign: false }, day: 0, seed: seed >>> 0, player, difficulty, countries, owner, wars: [], battles: [],
          log: [], history: [{ day: 0, owner: owner.slice() }], end: null, weather: '晴朗' };
  }
  // Migrate the former three-capital/300-day result only. No completed
  // ten-year campaign can be resumed. Old sparse snapshots cannot prove peace.
  function resumeGame(g, world) {
      if (g.campaign)
          return;
      const p = g.player;
      const foreign = (owners) => world && owners.some((v, k) => v === p && world.cells[k].home !== p);
      g.campaign = {
          declared: g.wars.some(w => w.a === p) || g.log.some(l => l.text.startsWith(name$2(p) + '向') && l.text.endsWith('宣战')),
          foreign: !!foreign(g.owner) || g.history.some(s => foreign(s.owner)),
          unknown: g.day > 0
      };
      delete g.extended;
      if (g.end === 'loss' || g.end === 'world')
          return;
      if (g.day >= DEADLINE) {
          g.end = 'timeout';
          return;
      }
      if (g.end === 'win' || g.end === 'timeout') {
          g.end = null;
          note(g, '旧战局已接续，十年内控制全部地区即可获胜');
      }
  }
  function empire(g) {
      const p = g.player;
      return !g.sprint && g.countries[p].alive && g.owner.every(i => i === p || lord(g, i) === p) && g.owner.some(i => i !== p);
  }
  function finish(g) {
      const p = g.player;
      if (g.watching) {
          if (g.owner.every(i => i === g.owner[0]))
              g.end = 'world';
          else if (g.day >= DEADLINE)
              g.end = 'timeout';
          return;
      }
      if (!g.countries[p].alive)
          g.end = 'loss';
      else if (g.owner.every(i => i === p))
          g.end = 'world';
      else if (empire(g)) {
          if (g.hegemony == null) {
              g.hegemony = g.day;
              note(g, '世界霸权 · 直辖与附属疆域已覆盖全图');
          }
          if (g.delegated)
              g.continued = true;
          if (g.day >= DEADLINE) {
              if (!g.delegated && subjects(g).some(i => !integrationBlock(g, p, i)))
                  g.lastChoice = true;
              else
                  g.end = 'hegemony';
          }
      }
      else if (g.sprint && g.day >= SPRINT_DAYS)
          g.end = 'timeout';
      else if (g.day >= DEADLINE) {
          const record = g.campaign;
          g.end = record && !record.unknown && !record.declared && !record.foreign ? 'peace' : 'timeout';
      }
  }
  function combined(c, troops = c.troops) {
      const [inf, armor, gun, mech, air, fleet] = troops;
      const army = inf + 2.05 * armor + 1.42 * gun + 1.7 * mech + 1.5 * air + .44 * fleet;
      return army * (1 + .068 * (c.tech - 1)) * (.48 + .0022 * c.supply + .0018 * c.morale + .0016 * c.org);
  }
  function power(g, id) {
      const c = g.countries[id];
      return (c === null || c === void 0 ? void 0 : c.alive) ? Math.round(combined(c)) : 0;
  }
  // Costs are locked at enlistment. Industry shortens the time in the three active slots.
  const prices = [[8, 4, 5], [4, 18, 9], [4, 11, 7], [5, 13, 8], [3, 16, 9], [4, 23, 11]];
  function quote(c, u) {
      const [manpower, resources, d] = prices[u];
      const fast = has(c, 'training') || has(c, 'draft') && (u === 0 || u === 2) || has(c, 'mech') && (u === 1 || u === 3);
      return { manpower, resources: resources - Number(has(c, 'save')), days: Math.max(2, Math.round(d * 140 / (70 + industry(c))) - Number(fast) - Number(u >= 4 && enacted(c, 23))) };
  }
  function cost(g, unit) {
      return quote(g.countries[g.player], unit);
  }
  const targetMix = [40, 13, 14, 12, 13, 8];
  function order$2(c, unit, count, mix = targetMix) {
      if (!Number.isInteger(count) || count <= 0 || !Number.isInteger(unit) || unit < -1 || unit > 5)
          return '请先选择兵种和数量';
      if (c.queue.length >= 12 || unit >= 0 && count + c.queue.length > 12)
          return '训练队列上限为12支';
      if (unit >= 0) {
          const q = quote(c, unit);
          if (c.manpower < count * q.manpower)
              return '人力不足，试试军事动员';
          if (c.resources < count * q.resources)
              return '资源不足，试试资源开发';
      }
      const have = c.troops.slice();
      for (const job of c.queue)
          have[job.unit]++;
      for (let i = 0; i < count && c.queue.length < 12; i++) {
          let u = unit;
          if (u < 0) {
              let best = Infinity;
              for (let j = 0; j < 6; j++) {
                  const [mp, res] = prices[j];
                  const ratio = (have[j] + 1) / mix[j];
                  if (c.manpower >= mp && c.resources >= res && ratio < best) {
                      best = ratio;
                      u = j;
                  }
              }
              if (u < 0)
                  return i ? '' : '人力或资源不足';
          }
          const q = quote(c, u);
          c.manpower -= q.manpower;
          c.resources -= q.resources;
          c.queue.push({ unit: u, total: q.days, left: q.days });
          have[u]++;
      }
      return '';
  }
  function train(g, unit, count) {
      return g.end ? '本局已结束' : order$2(g.countries[g.player], unit, count);
  }
  function access(world, g, a, b, expedition = false) {
      var _a, _b;
      if (a === g.player && ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly))
          return '已开启守土止步，请先调整防御计划';
      if (a === b)
          return '不能向本国宣战';
      if (!((_b = g.countries[b]) === null || _b === void 0 ? void 0 : _b.alive))
          return '对方已经退出推演';
      if (atWar(g, a, b))
          return '双方已在交战';
      if (protectedPair(g, a, b))
          return '同盟或互不侵犯条约生效中';
      const rest = truce(g, a, b);
      if (rest)
          return '双方休整中，剩余 ' + (rest.until - g.day) + ' 日';
      if (expedition && !g.sprint)
          return '';
      let sea = false;
      for (const i of world.cells) {
          if (g.owner[i.id] !== a)
              continue;
          for (const j of i.adj)
              if (g.owner[j] === b)
                  return '';
          for (const j of i.sea)
              if (g.owner[j] === b)
                  sea = true;
      }
      if (!sea)
          return '需要陆地接壤或港口航线相连';
      return g.countries[a].troops[5] ? '' : '跨海行动需要至少1支海军';
  }
  function canAttack(world, g, target, order) {
      var _a;
      if (g.end)
          return '本局已结束';
      return checkTasks(world, g, target, order) || access(world, g, g.player, target, (_a = order === null || order === void 0 ? void 0 : order.tasks) === null || _a === void 0 ? void 0 : _a.some(t => t.sea));
  }
  function airAccess(world, g, i) {
      if (g.end || g.sprint)
          return '本模式不开放远程空袭';
      return access(world, g, g.player, i, true) || (!g.countries[g.player].troops[4] ? '需航空兵' : '');
  }
  function declareAir(world, g, i) {
      const block = airAccess(world, g, i);
      if (block)
          return block;
      const w = startWar(g, g.player, i, 3);
      w.airWar = true;
      stopRaid(g, g.player);
      g.countries[g.player].raid = i;
      note(g, '向' + name$2(i) + '发起空中作战，地面部队原地防守');
      refreshFronts(world, g);
      return '';
  }
  function applyGuard(world, g, order) {
      if (g.end)
          return;
      g.guard = order;
      if (order.homeOnly) {
          stopRaid(g, g.player);
          for (const w of g.wars)
              if (involved(w, g.player)) {
                  setPlan(g, other(w, g.player), 3);
                  if (w.counterBy === g.player) {
                      delete w.counterBy;
                      delete w.until;
                  }
              }
          if (g.orders)
              for (const o of Object.values(g.orders)) {
                  o.points = [];
                  delete o.origin;
                  delete o.tasks;
              }
          note(g, '守土止步已开启，战线转入防御整补，部队仅收复本土');
      }
      refreshFronts(world, g);
  }
  function setPlan(g, target, plan) {
      var _a;
      if (g.end || !Number.isInteger(plan) || plan < 0 || plan > 3)
          return;
      for (const w of g.wars) {
          if ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly)
              plan = 3;
          if (w.a === g.player && w.b === target)
              w.planA = plan;
          if (w.b === g.player && w.a === target)
              w.planB = plan;
      }
  }
  // A prolonged stalemate can be broken by withdrawing. No free captures or
  // instant redeclaration. Keep the controlled areas but disband attack orders.
  function disengage(g, w, id) {
      var _a;
      const opponent = other(w, id);
      if (!g.sprint) {
          closeFront(g, w, 30);
          if (involved(w, g.player))
              note(g, name$2(id) + '从与' + name$2(opponent) + '的战线撤军，双方休整 30 日');
          return;
      }
      if (g.orders && involved(w, g.player))
          delete g.orders[other(w, g.player)];
      g.wars = g.wars.filter(t => t !== w);
      g.battles = g.battles.filter(b => !(involved(w, b.attacker) && involved(w, b.defender)));
      for (const i of [w.a, w.b])
          if (g.countries[i].priority === other(w, i))
              g.countries[i].priority = -1;
      ((_a = g.truces) !== null && _a !== void 0 ? _a : (g.truces = [])).push({ a: w.a, b: w.b, until: g.day + 30 });
      if (involved(w, g.player))
          note(g, name$2(id) + '从与' + name$2(opponent) + '的战线撤军，双方休整 30 日');
  }
  function withdraw(g, target) {
      const w = g.wars.find(t => involved(t, g.player) && involved(t, target));
      if (!w || g.end || target === g.player || g.day - w.since < 60)
          return false;
      disengage(g, w, g.player);
      return true;
  }
  function startWar(g, a, b, plan) {
      var _a;
      const w = { a, b, planA: plan, planB: b === g.player && ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) ? 3 : 0, since: g.day, initiative: a };
      g.wars.push(w);
      if (!g.sprint)
          dropPacts(g, a, b);
      if (a === g.player && g.campaign)
          g.campaign.declared = true;
      warRelations(g, a, b);
      if (a === g.player || b === g.player)
          note(g, name$2(a) + '向' + name$2(b) + '宣战');
      return w;
  }
  function declareWar(world, g, target, plan, order) {
      const error = canAttack(world, g, target, order);
      if (error)
          return error;
      if (!Number.isInteger(plan) || plan < 0 || plan > 3)
          return '请选择作战方针';
      if (g.campaign)
          g.campaign.declared = true;
      startWar(g, g.player, target, plan);
      if (order)
          assignOrder(g, target, order);
      refreshFronts(world, g);
      return '';
  }
  function assignOrder(g, target, order) {
      var _a, _b, _c, _d;
      if (g.end || !atWar(g, g.player, target) || ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly))
          return;
      if (!order.tactic && !order.points.length && !((_b = order.tasks) === null || _b === void 0 ? void 0 : _b.length)) {
          if (g.orders)
              delete g.orders[target];
          return;
      }
      ((_c = g.orders) !== null && _c !== void 0 ? _c : (g.orders = {}))[target] = { ...order, points: order.points.slice(), tasks: (_d = order.tasks) === null || _d === void 0 ? void 0 : _d.map(t => ({ ...t, path: t.path.slice() })) };
  }
  function preview(world, g, target, plan, order) {
      if (canAttack(world, g, target, order) || !Number.isInteger(plan) || plan < 0 || plan > 3)
          return [];
      const w = { a: g.player, b: target, planA: plan, planB: 0, since: g.day };
      const view = { ...g, wars: [...g.wars, w], orders: { ...g.orders } };
      if (order)
          assignOrder(view, target, order);
      const f = frontData(world, view);
      // Reserve artillery supplies in the same order as the live simulation.
      if ((order === null || order === void 0 ? void 0 : order.tactic) === 1)
          for (const other of g.wars)
              if (involved(other, g.player))
                  resolveFront(world, view, f, other, false);
      return resolveFront(world, view, f, w, false);
  }
  // Routing layers are read-only and shared by all games on the same map.
  function atlas(world) {
      const { cells } = world;
      const caps = new Int32Array(N).fill(-1);
      const total = new Int32Array(N);
      for (const c of cells) {
          if (c.capital)
              caps[c.home] = c.id;
          total[c.home]++;
      }
      const routes = Array.from(caps, capital => {
          const d = new Int32Array(cells.length).fill(10000);
          if (capital < 0)
              return d;
          d[capital] = 0;
          const queue = [capital];
          for (let h = 0; h < queue.length; h++) {
              const i = queue[h];
              for (const j of cells[i].adj)
                  if (d[j] > d[i] + 1) {
                      d[j] = d[i] + 1;
                      queue.push(j);
                  }
              for (const j of cells[i].sea)
                  if (d[j] > d[i] + 4) {
                      d[j] = d[i] + 4;
                      queue.push(j);
                  }
          }
          return d;
      });
      return { caps, total, routes, homeland: cells.map(c => c.home) };
  }
  const atlases = new WeakMap();
  function geography(world) {
      let a = atlases.get(world);
      if (!a) {
          a = atlas(world);
          atlases.set(world, a);
      }
      return a;
  }
  // Build both directions of each border and trace friendly supply from ALL held capitals.
  // This allows a landing to be cut off, and captured cities to support a long campaign.
  function frontData(world, g) {
      var _a, _b, _c, _d;
      var _e, _f, _g, _h;
      const { cells } = world, n = cells.length, { owner } = g;
      const geo = geography(world);
      const edges = new Array(N * N);
      const held = new Int32Array(N), home = new Int32Array(N), ports = new Int32Array(N);
      const depth = new Int32Array(n).fill(-1), q = new Int32Array(n);
      let last = 0;
      for (const c of cells) {
          const i = c.id, a = owner[i];
          if (c.capital) {
              depth[i] = 0;
              q[last++] = i;
          }
          if (c.port)
              ports[a]++;
          held[a]++;
          if (a === c.home)
              home[a]++;
          for (const j of c.adj)
              if (a !== owner[j])
                  ((_a = edges[_e = a * N + owner[j]]) !== null && _a !== void 0 ? _a : (edges[_e] = [])).push(i * n + j);
          for (const j of c.sea)
              if (a !== owner[j])
                  ((_b = edges[_f = a * N + owner[j]]) !== null && _b !== void 0 ? _b : (edges[_f] = [])).push(~(i * n + j));
      }
      // Expedition edges exist only during this engagement. They do not become supply lanes through neutral territory.
      if (!g.sprint && g.orders)
          for (const key of Object.keys(g.orders)) {
              const target = Number(key), p = g.player;
              for (const t of g.orders[target].tasks || [])
                  if (t.sea && validTask(world, g, target, t) && g.countries[p].troops[5] >= fleetNeed(world, t.path[0], t.path[1])) {
                      const [a, b] = t.path;
                      if (!cells[a].sea.includes(b)) {
                          ((_c = edges[_g = p * N + target]) !== null && _c !== void 0 ? _c : (edges[_g] = [])).push(~(a * n + b));
                          ((_d = edges[_h = target * N + p]) !== null && _d !== void 0 ? _d : (edges[_h] = [])).push(~(b * n + a));
                      }
                  }
          }
      for (let h = 0; h < last; h++) {
          const i = q[h], c = cells[i], a = owner[i];
          for (const j of c.adj)
              if (depth[j] < 0 && owner[j] === a) {
                  depth[j] = depth[i] + 1;
                  q[last++] = j;
              }
          if (c.port && g.countries[a].troops[5])
              for (const j of c.sea)
                  if (depth[j] < 0 && owner[j] === a) {
                      depth[j] = depth[i] + 1;
                      q[last++] = j;
                  }
      }
      const posts = [];
      return { ...geo, edges, held, home, ports, depth, posts, weights: [], fireBudget: g.countries[g.player].resources };
  }
  const navalMix = [32, 11, 11, 12, 16, 18], landMix = [42, 15, 16, 13, 14, 0];
  function economy(g, f, id) {
      const c = g.countries[id], day = g.day;
      const wars = g.wars.filter(w => involved(w, id));
      const defending = wars.length && wars.every(w => stance(w, id) === 3);
      const overdrive = wars.some(w => { var _a; return stance(w, id) === 1 && ((_a = w.initiative) !== null && _a !== void 0 ? _a : w.a) === id; });
      const bonus = Math.min(1.1, .6 * (f.held[id] - f.home[id]) / 80);
      const intact = Math.max(.28, f.home[id] / Math.max(1, f.total[id]));
      const output = (intact + bonus) * (.5 + .5 * industry(c) / 75);
      // At the research ceiling, avoid silently wasting the national focus for years.
      if (c.focus === 4 && c.tech >= 8) {
          c.focus = 1;
          if (id === g.player)
              note(g, '科研已满级，发展重点转为资源开发');
      }
      const focused = c.focus;
      // Integer stockpiles use unbiased random rounding, with the game seed saved.
      const round = (amount) => Math.floor(amount + random(g));
      c.industry = Math.min(180, c.industry + round((focused === 0 ? .62 : .035) * intact));
      c.manpower = Math.min(999, c.manpower + round(output * (focused === 2 ? 2.75 : .93)));
      c.resources = clamp$2(c.resources + round(output * (focused === 1 ? 5.1 : 2.22) - wars.length * .38), 0, 999);
      if (focused === 4 && c.tech < 8 && ++c.research >= 24) {
          c.tech++;
          c.research = 0;
          if (id === g.player)
              note(g, '科研提升至' + c.tech + '级');
      }
      const strain = Math.max(0, wars.length - 1);
      if (has(c, 'line') && day % 4 === 0 || has(c, 'reserve') && wars.length && day % 3 === 0)
          c.supply = Math.min(100, c.supply + 1);
      if (has(c, 'works') && day % 16 === 0)
          c.industry = Math.min(180, c.industry + 1);
      if (has(c, 'recruits') && day % 4 === 0)
          c.manpower = Math.min(999, c.manpower + 1);
      if (has(c, 'ore') && day % 4 === 0)
          c.resources = Math.min(999, c.resources + 2);
      if (has(c, 'ocean') && day % 3 === 0 && wars.some(w => { var _a; return (_a = f.edges[id * N + other(w, id)]) === null || _a === void 0 ? void 0 : _a.every(k => k < 0); }))
          c.resources = Math.min(999, c.resources + 1);
      const scarcity = c.resources < 3 ? 1 : 0;
      const supplyDelta = focused === 3 ? 1.6 : !wars.length ? .95 : defending ? .78 : .09;
      c.supply = clamp$2(c.supply + round(supplyDelta - (has(c, 'multi') ? .155 : .31) * strain - .45 * scarcity - (overdrive ? .34 : 0)), 18, 100);
      c.org = clamp$2(c.org + round((!wars.length || defending ? 3.2 : overdrive ? -0.92 : .34)
          + (c.supply - 80) / 75 - .23 * strain), 18, 100);
      const homeLost = g.owner[f.caps[id]] !== id;
      c.morale = clamp$2(c.morale + round(homeLost ? -1.45 : .42 - .19 * strain - .27 * scarcity), 18, 100);
      for (let i = Math.min(c.queue.length, 3) - 1; i >= 0; i--) {
          const job = c.queue[i];
          if (--job.left <= 0) {
              c.troops[job.unit]++;
              c.queue.splice(i, 1);
              if (id === g.player)
                  note(g, units[job.unit] + '训练完成');
          }
      }
      // Replace one lost formation at reduced cost. No automatic purchases beyond losses.
      if ((day + id) % (has(c, 'replace') ? 3 : 4) === 0) {
          for (let u = 0; u < 6; u++) {
              if (!c.replacements[u])
                  continue;
              const mp = Math.ceil(prices[u][0] / 3), res = Math.ceil(prices[u][1] / 3) - Number(has(c, 'recycle'));
              if (c.manpower < mp || c.resources < res)
                  continue;
              c.manpower -= mp;
              c.resources -= res;
              c.troops[u]++;
              c.replacements[u]--;
              break;
          }
      }
  }
  // Train for the active fronts. Read terrain at the next objectives and compare
  // forces, without changing prices or adding military bonuses on higher levels.
  function recruitMix(world, g, f, id, wars) {
      var _a, _b;
      const c = g.countries[id];
      const mix = (f.ports[id] ? nations[id].ai === 'navy' ? navalMix : targetMix : landMix).slice();
      if (!wars.length || g.difficulty === 0)
          return mix;
      for (const w of wars) {
          const rival = other(w, id), foe = g.countries[rival].troops;
          const front = g.battles.filter(x => involved(w, x.attacker) && involved(w, x.defender));
          const scale = difficultyRules[(_a = g.difficulty) !== null && _a !== void 0 ? _a : 1].terrainBias / wars.length;
          const bias = (u, k) => { mix[u] += scale * k; };
          if ((_b = f.edges[id * N + rival]) === null || _b === void 0 ? void 0 : _b.every(e => e < 0)) {
              bias(5, foe[5] >= c.troops[5] ? 16 : 6);
              bias(4, 4);
          }
          else {
              const weight = Math.min(1, 2 / Math.max(1, front.length));
              for (const b of front) {
                  const dst = world.cells[b.attacker === id ? b.to : b.from];
                  if (dst.capital || dst.terrain === 3)
                      bias(2, 6 * weight);
                  else if (dst.terrain === 0) {
                      bias(1, 4 * weight);
                      bias(3, 2 * weight);
                  }
                  else
                      bias(0, 5 * weight);
              }
              if (foe[1] > c.troops[1])
                  bias(2, 5);
          }
          if (foe[4] > c.troops[4])
              bias(4, 6);
      }
      return mix;
  }
  // Weigh a threatened home centre against opportunities for quick captures.
  // Redirecting the reserve changes the share allocated to all other fronts.
  function assignReserve(g, f, id, wars, level) {
      if (wars.length < 2 || level < 2)
          return -1;
      let priority = -1, best = 0;
      for (const w of wars) {
          const o = other(w, id);
          let threat = g.owner[f.caps[id]] === o ? 5 : 0;
          for (const b of g.battles) {
              if (b.defender === id && b.attacker === o)
                  threat = Math.max(threat, 3 / (1 + f.routes[id][b.to]) + b.progress);
              if (b.attacker === id && b.defender === o && g.owner[f.caps[o]] === o)
                  threat = Math.max(threat, 2 / (1 + f.routes[o][b.to]) + .5 * b.progress);
          }
          if (o === g.player)
              threat += level === 4 ? .78 : level === 3 ? .6 : .25;
          if (threat > best) {
              priority = o;
              best = threat;
          }
      }
      return priority;
  }
  function ai(world, g, f, id) {
      var _a, _b, _c, _d;
      const c = g.countries[id], style = nations[id].ai;
      const wars = g.wars.filter(w => involved(w, id));
      const level = (_a = g.difficulty) !== null && _a !== void 0 ? _a : 1;
      const rules = difficultyRules[level], doom = level === 4;
      if ((g.day + id) % rules.review === 0) {
          c.priority = assignReserve(g, f, id, wars, level);
          if (c.supply < (doom ? 76 : level >= 2 ? 72 : 65))
              c.focus = 3;
          else if (c.manpower < 16)
              c.focus = 2;
          else if (c.resources < 24)
              c.focus = 1;
          else if (level >= 2 && c.tech < (doom ? 7 : 5) && (wars.length || level >= 3))
              c.focus = 4;
          else if (g.day < 50 && style === 'industry' || c.industry < 60)
              c.focus = 0;
          else
              c.focus = c.tech < 7 && random(g) < (level === 0 ? .23 : .54) ? 4 : random(g) < .65 ? 1 : 0;
          if (c.queue.length < (doom ? 5 : 4)) {
              const mix = recruitMix(world, g, f, id, wars);
              order$2(c, -1, level === 0 ? 2 : doom ? 5 : style === 'rush' ? 5 : 4, mix);
          }
          for (const w of wars) {
              const o = other(w, id);
              if (w.airWar && !f.edges[id * N + o]) {
                  if (g.day - w.since >= 360)
                      disengage(g, w, id);
                  continue;
              }
              const advanced = !g.sprint && level >= 2;
              const balance = advanced ? localRatio(g, f, w, id) : 0;
              const weak = advanced ? balance < .82 : power(g, id) < power(g, o) * .82;
              if (g.day - w.since >= 360 && !c.defeat && !g.countries[o].defeat &&
                  (weak || power(g, id) < power(g, o) * 1.1 || c.supply < 43)) {
                  disengage(g, w, id);
                  continue;
              }
              const worn = c.org < 47 || c.supply < 43;
              const isolated = g.battles.some(b => b.attacker === id && b.defender === o && f.depth[b.from] < 0);
              const plan = advanced && (weak || balance < 1 && g.owner[f.caps[id]] !== id) ? 3 :
                  advanced && !worn && balance > 1.2 && c.org > 70 ? (((_b = f.edges[id * N + o]) === null || _b === void 0 ? void 0 : _b.length) > 5 && c.troops[3] > 4 ? 2 : 1) :
                      worn || weak && style === 'guard' || isolated && weak && level > 0 ? 3 :
                          level === 0 ? 0 :
                              level >= 2 && weak && (c.org < 70 || g.countries[o].org > 80) ? 3 :
                                  level >= 2 && c.org > 71 && c.supply > 66 ? 1 :
                                      level >= 2 ? 2 :
                                          c.org > 66 && random(g) < (style === 'rush' ? .6 : .26) ? 1 : random(g) < .42 ? 2 : 0;
              if (id === g.player && ((_c = g.guard) === null || _c === void 0 ? void 0 : _c.homeOnly))
                  setPlan(g, o, 3);
              else if (id === w.a)
                  w.planA = plan;
              else
                  w.planB = plan;
          }
      }
      if (c.subject || id === g.player && ((_d = g.guard) === null || _d === void 0 ? void 0 : _d.homeOnly) || wars.length || (g.day + id * 3) % rules.seek || g.day < (doom ? 10 : 14) || c.org < 57 || c.supply < 44)
          return;
      if (random(g) > (style === 'rush' ? .74 : style === 'guard' ? .32 : .5) + (doom ? .1 : 0))
          return;
      const mine = power(g, id);
      let target = -1, best = rules.minScore;
      for (let o = 0; o < N; o++) {
          const edges = f.edges[id * N + o];
          const player = o === g.player;
          if (!edges || !g.countries[o].alive || player && g.day < rules.firstAttack || truce(g, id, o) || protectedPair(g, id, o))
              continue;
          const fronts = g.wars.filter(w => involved(w, o)).length;
          if (fronts >= (player ? rules.maxFronts : 2))
              continue;
          const sea = edges.every(e => e < 0);
          if (sea && !c.troops[5])
              continue;
          // Supply and organisation signal a chance to attack an exposed flank.
          // Stagger the response so reinforcements and withdrawal remain useful.
          if (player && fronts) {
              const rival = g.countries[o];
              const exposure = (200 - rival.org - rival.supply) / 100;
              const justStarted = g.wars.some(w => involved(w, o) && g.day - w.since < (doom ? 10 : level === 3 ? 13 : 24));
              if (justStarted || random(g) > rules.flank * (1 + exposure) / fronts)
                  continue;
          }
          const noise = random(g);
          let score = mine / Math.max(1, power(g, o)) * (level >= 2 ? .95 + .1 * noise : .8 + .45 * noise) * (sea ? style === 'navy' ? 1.1 : .75 : 1)
              * (fronts ? .82 : 1) * (style === 'guard' ? .86 : 1);
          if (player && level >= 2) {
              const weakness = (100 - g.countries[o].supply) / 100;
              score *= (doom ? 1.36 : level === 3 ? 1.18 : 1.03) * (1 + fronts * .32 + weakness * .6);
          }
          if (!g.sprint && level >= 2) {
              const enemy = g.countries[o];
              if (fronts && (enemy.supply < 62 || enemy.org < 65))
                  score *= 1.22;
              if (sea && c.troops[5] < enemy.troops[5] * .5)
                  score *= .68;
          }
          if (score > best) {
              target = o;
              best = score;
          }
      }
      if (target >= 0)
          startWar(g, id, target, style === 'rush' || level >= 2 && c.org > 75 ? 1 : 0);
  }
  // Assign fixed guards before mobile forces. Automatic border detachments
  // join operations on their own sector. Manually posted guards stay on defence.
  function localRatio(g, f, w, id) {
      var _a, _b;
      const o = other(w, id), land = (_b = (_a = f.edges[id * N + o]) === null || _a === void 0 ? void 0 : _a.some(x => x >= 0)) !== null && _b !== void 0 ? _b : false;
      return combined(g.countries[id], fields$1(g, f, id, o, land).attacking) / Math.max(1, combined(g.countries[o], fields$1(g, f, o, id, land).defending));
  }
  // Integer weights keep the cumulative rounding in share() conservative.
  // A country with no transport cannot draw a full army across an ocean.
  function threat(g, f, id, i) {
      var _a, _b;
      const c = g.countries[i], crossing = f.edges[id * N + i];
      if (!crossing)
          return 1;
      const land = crossing.some(e => e >= 0);
      const divisions = g.wars.reduce((n, w) => n + Number(involved(w, i)), 0);
      const effective = combined(c) / Math.max(1, divisions);
      const sea = land ? 1 : !c.troops[5] ? 0 : Math.min(1, c.troops[5] * .2);
      const capital = g.owner[f.caps[id]] === i;
      let urgent = 0;
      for (const b of ((_a = findWar(g, id, i)) === null || _a === void 0 ? void 0 : _a.pushes) || [])
          if (b.id === i && g.owner[b.target] === id && g.day - b.date <= 2) {
              const depth = f.routes[id][b.target];
              urgent = Math.max(urgent, b.value * .45 + (depth >= 0 && depth <= 2 ? (3 - depth) * .4 : 0));
          }
      // On the two introductory settings, react to a breakthrough gradually.
      // Full emergency redeployment is reserved for the two advanced settings.
      if (((_b = g.difficulty) !== null && _b !== void 0 ? _b : 1) < 2)
          urgent *= .5;
      const danger = capital ? Math.max(24, effective) : 0;
      return Math.max(1, Math.round(3 + effective * sea * (1 + urgent) + danger));
  }
  function fields$1(g, f, id, enemy, land) {
      var _a, _b;
      const c = g.countries[id], order = id === g.player && g.guard ? g.guard : freshGuard();
      let assigned = f.posts[id];
      if (!assigned) {
          const edges = { land: [], sea: [] };
          for (let j = 0; j < N; j++) {
              const e = f.edges[id * N + j];
              if (e === null || e === void 0 ? void 0 : e.some(x => x >= 0))
                  edges.land.push(j);
              if (e === null || e === void 0 ? void 0 : e.some(x => x < 0))
                  edges.sea.push(j);
          }
          assigned = f.posts[id] = post(g, id, edges, order);
      }
      const fronts = g.wars.filter(w => involved(w, id) && (!w.airWar || f.edges[id * N + other(w, id)])).map(w => other(w, id));
      const index = fronts.indexOf(enemy);
      if (((_a = f.weights[id]) === null || _a === void 0 ? void 0 : _a.length) !== fronts.length)
          f.weights[id] = fronts.map(i => (i === c.priority ? 2 : 1) * (g.sprint || fronts.length === 1 ? 1 : threat(g, f, id, i)));
      const weights = f.weights[id];
      const share = (n, u) => {
          var _a;
          if (fronts.length === 1)
              return n;
          let sum = 0, pos = 0;
          for (let j = 0; j < fronts.length; j++) {
              if (u === 5 && ((_a = f.edges[id * N + fronts[j]]) === null || _a === void 0 ? void 0 : _a.some(x => x >= 0)) && !hasFleetTask(g, id, fronts[j]))
                  continue;
              if (j < index)
                  pos += weights[j];
              sum += weights[j];
          }
          if (sum === 0)
              return 0;
          const offset = u * 7 % sum;
          return Math.floor((n * (pos + weights[index]) + offset) / sum) - Math.floor((n * pos + offset) / sum);
      };
      const guards = (_b = (land ? assigned.land : assigned.sea)[enemy]) !== null && _b !== void 0 ? _b : [0, 0, 0, 0, 0, 0];
      const free = assigned.free.map((n, u) => { var _a; return land && u === 5 ? 0 : share(u === 4 ? Math.max(0, n - (((_a = c.sortie) === null || _a === void 0 ? void 0 : _a.count) || 0)) : n, u); });
      const defending = free.map((n, u) => n + guards[u]);
      const attacking = (land ? order.landUnits : order.coastUnits) ? free : defending;
      return { defending, attacking, guards, free };
  }
  const ground = (t) => t[0] + t[1] + t[2] + t[3];
  const weight = [1, 2.05, 1.42, 1.7, 1.5, .44];
  // Seed the main thrust on a route to a command centre. Then fill uncovered
  // stretches by farthest-point sampling of contact midpoints around the globe.
  function deploy(world, g, f, a, b, plan, land, capacity, previous, routeOrder, w, homeOnly, recover, stopped) {
      const cells = world.cells, n = cells.length;
      const objective = g.owner[f.caps[a]] === b ? a : b;
      const route = g.owner[f.caps[objective]] === b ? f.routes[objective] : null;
      const pool = [];
      for (const raw of f.edges[a * N + b]) {
          if ((raw >= 0) !== land)
              continue;
          const edge = land ? raw : ~raw, from = Math.floor(edge / n), to = edge % n;
          const src = cells[from], dst = cells[to];
          if (homeOnly && dst.home !== a)
              continue;
          let flanks = 0, old = 0;
          for (const k of dst.adj)
              if (g.owner[k] === a)
                  flanks++;
          for (const prev of previous)
              if (prev.attacker === a && prev.to === to)
                  old = prev.progress;
          // A resting front still has visible arrows. Their cached progress must
          // not reset the date of the last actual attack or freeze its decay.
          if ((!old || stopped) && w.pushes) {
              const prior = w.pushes.find(p => p.id === a && p.target === to);
              if (prior) {
                  const idle = Math.max(0, g.day - prior.date - (stopped ? 0 : 1));
                  old = idle > 30 ? 0 : prior.value * Math.pow(.96, idle);
              }
          }
          const score = (dst.capital ? (dst.home === a ? 24 : 11) : 0) + (dst.home === a ? 10 : 0) + (dst.home === b ? .5 : 0)
              + (f.depth[to] < 0 ? 3 : 0)
              + (f.depth[from] >= 0 ? .85 : 0) + flanks * (plan === 2 ? .7 : .26) - [0, .16, .55, .24][dst.terrain]
              + (old > 0 ? 1.2 + old * 7 : 0);
          const x = (src.x + ((dst.x - src.x + 5400) % 3600 - 1800) * .5 + 3600) % 3600;
          pool.push({ from, to, old, flanks, score, x, y: (src.y + dst.y) / 2, distance: Infinity });
      }
      const chosen = [], sources = new Set(), targets = new Set();
      const width = Math.min(capacity, land ? Math.ceil(Math.sqrt(pool.length) * 1.65) : pool.length);
      while (chosen.length < width) {
          let best = -Infinity, axis;
          const last = chosen[chosen.length - 1];
          for (const r of pool) {
              if (targets.has(r.to))
                  continue;
              if (last) {
                  const dx = Math.abs(r.x - last.x), dy = r.y - last.y;
                  r.distance = Math.min(r.distance, Math.min(dx, 3600 - dx) ** 2 + dy * dy);
              }
              const manual = !last && routeOrder[0] === r.from && routeOrder[1] === r.to;
              const value = (manual ? 1000 : 0) + r.score + (!last && cells[r.to].home === a ? (r.to === f.caps[a] ? 160 : recover || plan === 3 || homeOnly ? 105 : 15) : 0) + (last ? Math.sqrt(r.distance) * .11 - (sources.has(r.from) ? 8 : 0)
                  : route ? -Math.min(80, route[r.to]) * 1.65 : 0);
              if (value > best) {
                  axis = r;
                  best = value;
              }
          }
          if (!axis)
              break;
          chosen.push(axis);
          sources.add(axis.from);
          targets.add(axis.to);
      }
      return chosen;
  }
  // Pack whole formations by effective strength. Terrain breaks close ties.
  // A breakthrough moves reserves to the spearhead; the flanks still get troops.
  function distribute(world, axes, troops, plan, defending, focus = 1) {
      const rows = axes.map(() => [0, 0, 0, 0, 0, 0]), load = axes.map(() => 0);
      const shares = axes.map((r, k) => defending ? (world.cells[r.to].capital ? 1.1 : 1) :
          k === 0 ? focus * (plan === 1 ? 1.32 : plan === 2 ? 1.35 : 1) : plan === 2 && r.flanks > 1 ? 1.075 : 1);
      // Pre-allocate the common share of very large armies, then distribute
      // the remaining whole units according to terrain and relative strength.
      const scale = shares.reduce((s, n) => s + n, 0);
      const unassigned = troops.slice();
      if (ground(troops) > 300)
          for (let u = 0; u < 6; u++)
              for (let k = 0; k < axes.length; k++) {
                  const amount = Math.max(0, Math.floor(troops[u] * shares[k] / scale) - 2);
                  rows[k][u] = amount;
                  load[k] += amount * weight[u];
                  unassigned[u] -= amount;
              }
      for (const u of [1, 3, 2, 0, 4, 5])
          for (let i = 0; i < unassigned[u]; i++) {
              let pick = 0, best = Infinity;
              for (let k = 0; k < axes.length; k++) {
                  const t = world.cells[axes[k].to].terrain;
                  const bonus = u === 0 && t > 0 && t < 3 || u === 2 && t === 3 || (u === 1 || u === 3) && t === 0;
                  const cost = (load[k] + weight[u] * .5) / shares[k] + rows[k][u] * .05 - (bonus ? .26 : 0);
                  if (cost < best) {
                      best = cost;
                      pick = k;
                  }
              }
              rows[pick][u]++;
              load[pick] += weight[u];
          }
      // The number of landing axes is capped by available fleets. Strength
      // weighting alone can stack every ship on one beach and leave another bare.
      if (!defending && troops[5] >= axes.length)
          for (const row of rows)
              if (!row[5]) {
                  const donor = rows.reduce((a, b) => a[5] >= b[5] ? a : b);
                  donor[5]--;
                  row[5]++;
              }
      return rows;
  }
  // Only spent days count. Reopening a plan, reloading, or re-routing after
  // a capture must never add entrenchment or trigger a second counterattack.
  const guardDays = (w, id) => { var _a; return (_a = (w.a === id ? w.heldA : w.heldB)) !== null && _a !== void 0 ? _a : 0; };
  const rallyDays = (plan) => [14, 10, 12, 6][plan];
  const counterThreshold = (plan, atHome = false, days = 0) => atHome ?
      (plan === 3 ? .55 : .86) - Math.min(.08, Math.max(0, days - rallyDays(plan)) * .01) :
      (plan === 3 ? .65 : .93) - Math.min(.08, Math.max(0, days - rallyDays(plan)) * .01);
  function threshold(g, w, id, reclaim) {
      var _a, _b;
      const plan = stance(w, id);
      const directed = id === g.player && plan !== 3 && ((_b = (_a = g.orders) === null || _a === void 0 ? void 0 : _a[other(w, id)]) === null || _b === void 0 ? void 0 : _b.points.length);
      return counterThreshold(plan, reclaim, guardDays(w, id)) - (directed ? .08 : 0);
  }
  const threatened = (g, f, id, rival, land) => f.edges[id * N + rival].some(edge => (edge >= 0) === land && f.homeland[(edge < 0 ? ~edge : edge) % g.owner.length] === id);
  const readiness = (c) => c.org >= 50 && c.supply >= 40;
  function direction(g, f, w, ta, tb, land, advance) {
      var _a, _b, _c, _d;
      const { a, b } = w;
      const men = (i) => (i === a ? ta : tb).attacking;
      const can = (i) => {
          var _a;
          return ground(men(i)) > 0 && (land || !!men(i)[5]) &&
              (i !== g.player || !((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) || threatened(g, f, i, other(w, i), land));
      };
      const force = (i) => combined(g.countries[i], men(i));
      const last = (_a = w.initiative) !== null && _a !== void 0 ? _a : a;
      const drive = (i) => {
          var _a;
          const c = g.countries[i], plan = stance(w, i);
          if (!can(i) || plan === 3 || i === g.player && ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly))
              return 0;
          return force(i) * [1, 1.13, 1.07][plan] * (i === last ? 1.045 : 1) * (.7 + .003 * c.org);
      };
      const ia = drive(a), ib = drive(b);
      let attacker = ia === ib ? last : ia > ib ? a : b;
      let counter = false, stopped = !ia && !ib;
      const active = w.counterBy;
      if (active != null && ((_b = w.until) !== null && _b !== void 0 ? _b : 0) > g.day && can(active)) {
          attacker = active;
          counter = true;
          stopped = false;
      }
      else if (advance) {
          delete w.counterBy;
          delete w.until;
          for (const id of [other(w, last), last]) {
              const rival = other(w, id), c = g.countries[id], plan = stance(w, id);
              if (!can(id) || !readiness(c) || guardDays(w, id) < rallyDays(plan))
                  continue;
              if (id !== g.player && g.difficulty === 0 && (g.day + id) % 6 !== 0)
                  continue;
              const reclaim = threatened(g, f, id, rival, land);
              if (force(id) < force(rival) * threshold(g, w, id, reclaim))
                  continue;
              if (stopped && !reclaim)
                  continue;
              attacker = id;
              counter = true;
              stopped = false;
              w.counterBy = id;
              w.until = g.day + (plan === 3 ? 7 : 5);
              if (involved(w, g.player))
                  note(g, (id === g.player ? '我军向' + name$2(rival) : name$2(id) + '向我军') + (reclaim ? '发起反击，优先收复失地' : '发起反击，争夺主动权'));
              break;
          }
      }
      if (advance) {
          w.initiative = attacker;
          w.heldA = counter || !stopped && attacker === a ? 0 : Math.min(20, ((_c = w.heldA) !== null && _c !== void 0 ? _c : 0) + 1);
          w.heldB = counter || !stopped && attacker === b ? 0 : Math.min(20, ((_d = w.heldB) !== null && _d !== void 0 ? _d : 0) + 1);
      }
      return { attacker, stopped, counter };
  }
  function plannedPath(world, g, f, from, to, enemy, objective) {
      const path = [from, to], d = f.routes[objective];
      let i = to;
      while (path.length < 5 && !world.cells[i].capital) {
          let next = i;
          for (const j of world.cells[i].adj) {
              if (g.owner[j] === enemy && d[j] < d[next])
                  next = j;
          }
          if (next === i)
              break;
          path.push(next);
          i = next;
      }
      return path;
  }
  function loss(g, id, probability, sea, deployed, enemy, cutOff) {
      var _a, _b;
      if (random(g) > probability)
          return;
      const c = g.countries[id];
      const available = c.troops.reduce((s, k, i) => s + (i === 5 && !sea ? 0 : k), 0);
      if (available <= 2)
          return;
      // Preserve the national weights of automatic deployments, but never
      // draw a casualty from a type absent on this front. Manual postings
      // use the exact local composition so reserved formations stay protected.
      const manual = id === g.player && (((_a = g.guard) === null || _a === void 0 ? void 0 : _a.landUnits) || ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.coastUnits));
      const pool = deployed.map((n, u) => {
          var _a;
          const free = Math.max(0, c.troops[u] - (u === 4 ? ((_a = c.sortie) === null || _a === void 0 ? void 0 : _a.count) || 0 : 0));
          return !n ? 0 : manual ? Math.min(n, free) : free;
      });
      const sum = pool.reduce((s, n) => s + n, 0);
      if (!sum)
          return;
      let pick = random(g) * sum;
      for (let u = 0; u < 6; u++)
          if ((pick -= pool[u]) < 0) {
              c.troops[u]--;
              if (!g.sprint && u < 4 && (cutOff || c.org < 40))
                  capture(g, enemy, id, u);
              else
                  c.replacements[u]++;
              return true;
          }
  }
  // Divide each national pool once, after inter-war priorities, air sorties and
  // static deployments. A given unit can be in only one local sector.
  function allocate(g, f, id, i, groups) {
      const army = fields$1(g, f, id, i, false), line = fields$1(g, f, id, i, true);
      const policy = id === g.player ? g.guard : undefined;
      const weights = groups.map(s => !s.task ? 3 : s.task.plan === 1 ? 3 : 2);
      function portion(n, k, u, coastal) {
          const matches = (s) => coastal == null || s.sea === coastal;
          if (!matches(groups[k]) || !n)
              return 0;
          let before = 0, total = 0;
          groups.forEach((s, j) => { if (matches(s)) {
              total += weights[j];
              if (j < k)
                  before += weights[j];
          } });
          const offset = (u * 7) % total;
          return Math.floor((n * (before + weights[k]) + offset) / total) - Math.floor((n * before + offset) / total);
      }
      return groups.map((s, k) => {
          const free = army.free.map((n, u) => portion(n, k, u, u === 5 ? true : undefined));
          const guards = (s.sea ? army : line).guards.map((n, u) => portion(n, k, u, s.sea));
          const defending = free.map((n, u) => n + guards[u]);
          const attacking = (s.sea ? policy === null || policy === void 0 ? void 0 : policy.coastUnits : policy === null || policy === void 0 ? void 0 : policy.landUnits) ? free : defending;
          return { free, guards, attacking, defending };
      });
  }
  function missionFront(world, g, f, w, advance, items) {
      const p = g.player, i = other(w, p), n = g.owner.length;
      const edges = f.edges[p * N + i] || [], land = edges.some(e => e >= 0);
      const branches = [], occupied = new Set(), held = new Set();
      items.forEach((task, index) => {
          if (!validTask(world, g, i, task))
              return;
          const [src, dst] = task.path, code = src * n + dst, edge = task.sea ? ~code : code;
          if (!edges.includes(edge) || occupied.has(dst))
              return;
          if (task.plan === 3)
              held.add(src);
          occupied.add(dst);
          branches.push({ edges: [edge], sea: task.sea, task, index });
      });
      if (!branches.length)
          return resolveRegular(world, g, f, w, advance);
      const rest = edges.filter(e => {
          const v = e < 0 ? ~e : e;
          return (e >= 0) === land && !occupied.has(v % n) && !held.has(Math.floor(v / n));
      });
      const groups = rest.length ? [{ edges: rest, sea: !land }, ...branches] : branches;
      const forcesA = allocate(g, f, w.a, w.b, groups), forcesB = allocate(g, f, w.b, w.a, groups);
      const result = [], budget = f.fireBudget;
      for (let k = 0; k < groups.length; k++) {
          const { edges, task, index, sea } = groups[k];
          const graph = f.edges.slice();
          graph[p * N + i] = edges;
          graph[i * N + p] = edges.map(e => {
              const v = e < 0 ? ~e : e, back = v % n * n + Math.floor(v / n);
              return e < 0 ? ~back : back;
          });
          const local = { ...f, edges: graph };
          const side = task ? { ...w, initiative: p, counterBy: undefined, until: undefined } : w;
          if (task) {
              if (side.a === p)
                  side.planA = task.plan;
              else
                  side.planB = task.plan;
          }
          const pick = resolveRegular(world, g, local, side, advance, { a: forcesA[k], b: forcesB[k], task, funded: f.fireBudget < budget });
          f.fireBudget = local.fireBudget;
          for (const b of pick) {
              b.slot = result.length;
              b.mission = index;
              b.missionPlan = task === null || task === void 0 ? void 0 : task.plan;
              result.push(b);
          }
      }
      if (advance) {
          const newer = result.filter(b => !b.stopped);
          const memory = (w.pushes || []).filter(s => g.day - s.date <= 30 && g.owner[s.target] === other(w, s.id) && !newer.some(b => b.to === s.target && b.attacker === s.id));
          for (const b of newer)
              if (b.progress > 0 && b.progress < 1)
                  memory.push({ id: b.attacker, target: b.to, date: g.day, value: b.progress });
          w.pushes = memory.slice(-36);
      }
      return result;
  }
  function resolveFront(world, g, f, w, advance) {
      var _a, _b, _c;
      const tasks = involved(w, g.player) && !((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) ? (_c = (_b = g.orders) === null || _b === void 0 ? void 0 : _b[other(w, g.player)]) === null || _c === void 0 ? void 0 : _c.tasks : undefined;
      return (tasks === null || tasks === void 0 ? void 0 : tasks.length) && !g.sprint ? missionFront(world, g, f, w, advance, tasks) : resolveRegular(world, g, f, w, advance);
  }
  function resolveRegular(world, g, f, w, advance, group) {
      var _a, _b, _c, _d, _e, _f, _g;
      const { a, b } = w, edges = f.edges[a * N + b];
      if (!(edges === null || edges === void 0 ? void 0 : edges.length))
          return [];
      const land = edges.some(e => e >= 0);
      const ta = (_a = group === null || group === void 0 ? void 0 : group.a) !== null && _a !== void 0 ? _a : fields$1(g, f, a, b, land), tb = (_b = group === null || group === void 0 ? void 0 : group.b) !== null && _b !== void 0 ? _b : fields$1(g, f, b, a, land);
      const task = group === null || group === void 0 ? void 0 : group.task;
      const landing = task === null || task === void 0 ? void 0 : task.sea;
      const fleet = (a === g.player ? ta : tb).attacking[5];
      const short = landing && fleet < fleetNeed(world, task.path[0], task.path[1]);
      const { attacker, stopped, counter } = landing ?
          { attacker: g.player, stopped: !!short || !ground((a === g.player ? ta : tb).attacking), counter: false } :
          direction(g, f, w, ta, tb, land, advance && !task);
      const defender = other(w, attacker), off = g.countries[attacker], def = g.countries[defender];
      const at = (attacker === a ? ta : tb).attacking, df = attacker === a ? tb : ta, dt = df.defending;
      const counterRatio = combined(def, df.attacking) / Math.max(.5, combined(off, at));
      const soldiers = df.guards.reduce((a, b) => a + b, 0);
      const garrison = 1 + Math.min(.11, soldiers * .009);
      const assistance = alliedHelp(g, defender);
      const cmd = attacker === g.player ? (_c = g.orders) === null || _c === void 0 ? void 0 : _c[defender] : undefined;
      const recover = counter && threatened(g, f, attacker, defender, land);
      const homeOnly = attacker === g.player && !!((_d = g.guard) === null || _d === void 0 ? void 0 : _d.homeOnly) && !stopped;
      const custom = recover || homeOnly ? [] : task ? (attacker === g.player ? task.path : []) : currentRoute(world, g, defender, cmd);
      const reclaim = threatened(g, f, defender, attacker, land);
      const needed = threshold(g, w, defender, reclaim);
      const doctrine = (_e = cmd === null || cmd === void 0 ? void 0 : cmd.tactic) !== null && _e !== void 0 ? _e : 0;
      const plan = stance(w, attacker), defense = stance(w, defender);
      const previous = g.battles.filter(x => involved(w, x.attacker) && involved(w, x.defender));
      const maxAxes = land ? clamp$2(Math.ceil(ground(at) / 6), 1, 12) : clamp$2(Math.min(at[5], Math.ceil(ground(at) / 12)), 1, 4);
      if (advance && stopped && !w.pushes) {
          // A pre-memory save can have visible progress but no last-attack dates.
          w.pushes = previous.filter(x => x.progress > 0 && x.progress < 1).map(x => ({ id: x.attacker, target: x.to, date: g.day - 1, value: x.progress }));
      }
      const axes = deploy(world, g, f, attacker, defender, plan, land, maxAxes, previous, custom, w, homeOnly, recover, stopped);
      if (!axes.length)
          return [];
      // Concentration redistributes existing units. A counterattack brings
      // reserves to one local objective instead of diluting them along 12 axes.
      const wait = g.day - ((_f = w.lastChange) !== null && _f !== void 0 ? _f : w.since);
      const regroup = clamp$2((wait - 9) / 22, 0, 1) * .38;
      const focusedCounter = counter && (plan === 3 || g.difficulty !== 0 || attacker === g.player);
      const reserveWeight = plan === 3 ? (recover ? .85 : .54) : (recover ? .38 : .24);
      const focus = axes.length === 1 ? 1 : 1 + Math.min(1.25, (focusedCounter ? reserveWeight : custom.length ? .22 : 0) + regroup);
      const reserveTotal = df.attacking.reduce((n, count) => n + count, 0);
      let hubs = 0;
      for (const cap of f.caps)
          if (g.owner[cap] === attacker)
              hubs++;
      const networks = clamp$2(Math.min((off.industry - 68) / 110, (ground(at) - 60) / 240, (hubs - 1) / 5), 0, 1);
      const mobility = networks * clamp$2((off.supply - 40) / 50, 0, 1);
      const transport = 2.55 + mobility * 6.45;
      // A large industrial rear can sustain simultaneous operations. Cap the
      // relative throughput so a smaller power still has viable counterplay.
      const rear = clamp$2((f.held[attacker] - f.held[defender]) / world.cells.length, 0, .65);
      const materiel = 1 + mobility * rear * .38;
      const attacks = distribute(world, axes, at, plan, false, focus), defences = distribute(world, axes, dt, defense, true);
      const ratio = combined(off, at) / Math.max(.5, combined(def, dt));
      const funded = doctrine === 1 && !stopped && at[2] > 0 && (!!(group === null || group === void 0 ? void 0 : group.funded) || f.fireBudget >= 1);
      if (funded && !(group === null || group === void 0 ? void 0 : group.funded))
          f.fireBudget--;
      const visibility = g.weather === '大雾' ? .15 : g.weather === '晴朗' ? 1 : .56;
      const entrenched = Math.min(1, guardDays(w, defender) / 6);
      const picks = [];
      for (let slot = 0; slot < axes.length; slot++) {
          const { from, to, flanks, old } = axes[slot], dst = world.cells[to], t = dst.terrain, depth = f.depth[from];
          const attackUnits = attacks[slot], defendUnits = defences[slot];
          const [inf, arm, gun, mech, air, fleet] = attackUnits, total = Math.max(1, ground(attackUnits));
          const mobile = Math.min(.56, (arm + mech) / total);
          const home = dst.home === attacker;
          const logistics = depth < 0 ? (home ? .91 : .73) : materiel * clamp$2(1.04 - Math.max(0, depth - 4 - 3 * mobility) * .017, .74, 1.04);
          const isolation = f.depth[to] < 0 ? 1.32 : 1;
          const airFactor = 1 + .22 * visibility * (air - defendUnits[4]) / (air + defendUnits[4] + 2);
          const navalRatio = (fleet - defendUnits[5]) / (fleet + defendUnits[5] + 1);
          const seaFactor = land ? 1 : clamp$2(.9 + .43 * navalRatio + Math.min(.15, fleet * .07), .52, 1.34);
          const weatherFactor = g.weather === '泥泞' ? .86 - mobile * .15 : g.weather === '阴雨' ? .94 : 1;
          const support = tacticMultiplier(doctrine, t, attackUnits, defendUnits, g.weather, funded);
          const tactics = support * (plan === 1 ? 1.17 + .32 * mobile : plan === 2 ? 1.14 + .29 * mobile + Math.min(.18, Math.max(0, flanks - 1) * .09) : 1.06)
              * (counter ? 1.23 : 1) * (home ? 1.16 : 1);
          const terrainFactor = [1 + .24 * mobile, .91 + inf / total * .12, .80 + inf / total * .2, .79 + Math.min(.19, gun / total * .92)][t];
          const fort = assistance * garrison * (dst.capital ? 1.1 : 1) * (defense === 3 ? 1.17 + .14 * entrenched : 1 + .045 * entrenched);
          const offensive = has(off, 'landing') && !land ? 1.12 : has(off, 'escort') && !land ? 1.07 :
              has(off, 'home') && home ? 1.12 : has(off, 'armor') && arm ? 1.09 : has(off, 'spear') && plan === 1 ? 1.1 :
                  has(off, 'flank') && plan === 2 ? 1.1 : has(off, 'air') && air > defendUnits[4] ? 1.1 :
                      has(off, 'counter') && counter ? 1.14 : has(off, 'mountain') && t === 2 ? 1.12 : 1;
          const defensive = has(def, 'port') && !land ? 1.15 : has(def, 'escort') && !land ? 1.07 :
              has(def, 'city') && (dst.capital || t === 3) ? 1.15 : has(def, 'forest') && t === 1 ? 1.18 :
                  has(def, 'mountain') && t === 2 ? 1.12 : 1;
          const attackPower = combined(off, attackUnits) * offensive * tactics * airFactor * logistics * weatherFactor * seaFactor * terrainFactor;
          const defendPower = Math.max(.5, combined(def, defendUnits)) * fort * defensive * (dst.home === defender && enacted(def, 24) ? 1.06 : 1) / isolation;
          const pressure = attackPower / defendPower;
          // Simultaneous fights share transport capacity. A longer front gives
          // options for breakthroughs but does not multiply the army's daily speed.
          const tempo = (slot === 0 ? 1 : Math.min(1, transport / axes.length) * (plan === 1 ? .76 : 1)) * (1 + .55 * mobility);
          const slow = doctrine === 3 && attackUnits[0] && attackUnits[2] ? .9 : 1;
          const rate = stopped || !ground(attackUnits) ? 0 : slow * clamp$2((pressure - .95) * .53, -0.13, .52) * tempo * (land ? 1 : .76);
          const progress = advance ? clamp$2(old + rate * (.93 + .14 * random(g)), 0, 1) : old;
          let reason = stopped ? '双方整补' : counter && pressure >= 1 ? '反击推进' :
              home && pressure >= 1 ? '收复失地' : pressure < 1.05 ?
                  depth < 0 ? '补给中断' : off.org < 54 ? '组织不足' : off.supply < 55 ? '补给吃紧' :
                      seaFactor < .95 ? '制海受阻' : ratio < .82 ? '兵力不足' : g.weather === '泥泞' ? '泥泞迟滞' :
                          t === 2 ? '山地阻击' : dst.capital || t === 3 ? '攻坚受阻' : defense === 3 ? '守军坚固' : '双方相持' :
                  !land ? '跨海登陆' : isolation > 1 ? '切断补给' : plan === 1 ? '集中突破' : plan === 2 ?
                      '侧翼迂回' : airFactor > 1.05 ? '空中支援' : t === 0 && mobile > .24 ? '装甲突击' : terrain[t] + '推进';
          if (stopped && (w.planA !== 3 || w.planB !== 3))
              reason = land ? '待援' : '舰队不足';
          const objective = g.owner[f.caps[attacker]] === defender ? attacker : defender;
          const manual = slot === 0 && custom.length > 1 && !stopped && custom[0] === from && custom[1] === to;
          const route = manual ? custom : homeOnly || recover ? [from, to] : plannedPath(world, g, f, from, to, defender, objective);
          picks.push({ attacker, defender, from, to, progress, reason, route, manual, doctrine, support, needed, reclaim, focusBonus: slot === 0 ? focus : 1, reserveTotal, reserveGround: ground(df.attacking), reserveNavy: df.attacking[5], assistance, garrison, counterRatio, shore: !land,
              slot, attackUnits, defendUnits, pressure, rate, counter, stopped, attackPower, defendPower, terrainFactor, weatherFactor,
              airFactor, seaFactor, logistics, isolation, tactics, fort });
      }
      if (advance) {
          if (group)
              return picks;
          // Retain incomplete gains by destination through a change of initiative.
          // Retire records on loss of contact, changed ownership or long inactivity.
          const memory = ((_g = w.pushes) !== null && _g !== void 0 ? _g : []).filter(p => g.day - p.date <= 30 &&
              g.owner[p.target] === other(w, p.id) &&
              (stopped || !picks.some(x => x.attacker === p.id && x.to === p.target)) &&
              (world.cells[p.target].adj.some(i => g.owner[i] === p.id) || world.cells[p.target].sea.some(i => g.owner[i] === p.id)));
          if (!stopped)
              for (const x of picks)
                  if (x.progress > 0 && x.progress < 1)
                      memory.push({ id: attacker, target: x.to, date: g.day, value: x.progress });
          w.pushes = memory.slice(-36);
      }
      return picks;
  }
  function refreshFronts(world, g) {
      const f = frontData(world, g);
      g.battles = g.wars.flatMap(w => resolveFront(world, g, f, w, false));
  }
  // Apply daily attrition only after all fronts have reserved their troops.
  // Rebuild the snapshot if losses change any allocation, without rolling again.
  function attrition(g, f) {
      var _a, _b, _c, _d;
      let changed = false;
      for (const w of g.wars) {
          const split = involved(w, g.player) && !!((_c = (_b = (_a = g.orders) === null || _a === void 0 ? void 0 : _a[other(w, g.player)]) === null || _b === void 0 ? void 0 : _b.tasks) === null || _c === void 0 ? void 0 : _c.length);
          const actions = split ? g.battles.filter(x => involved(w, x.attacker) && involved(w, x.defender) && !x.stopped) : undefined;
          const pick = actions ? (_d = actions.find(b => b.attacker === g.player)) !== null && _d !== void 0 ? _d : actions[0] : g.battles.find(x => involved(w, x.attacker) && involved(w, x.defender));
          if (!pick || pick.stopped)
              continue;
          const { attacker: a, defender: b } = pick;
          const land = actions ? !actions.some(x => x.shore) : !pick.shore;
          const deployed = (i) => [0, 0, 0, 0, 0, 0].map((_, u) => actions.reduce((n, x) => n + (x.attacker === i ? x.attackUnits : x.defendUnits)[u], 0));
          const at = actions ? deployed(a) : fields$1(g, f, a, b, land).attacking, dt = actions ? deployed(b) : fields$1(g, f, b, a, land).defending;
          const ratio = combined(g.countries[a], at) / Math.max(.5, combined(g.countries[b], dt));
          const cover = pick.doctrine === 3 && g.battles.some(x => { var _a; return x.attacker === a && x.defender === b && ((_a = x.support) !== null && _a !== void 0 ? _a : 1) > 1; }) ? .78 : 1;
          if (pick.doctrine === 1 && g.countries[a].resources >= 1 && g.battles.some(x => { var _a; return x.attacker === a && x.defender === b && ((_a = x.support) !== null && _a !== void 0 ? _a : 1) > 1; })) {
              if (--g.countries[a].resources === 0) {
                  changed = true;
                  note(g, '炮火准备暂缓，资源不足');
              }
          }
          if (loss(g, a, cover * clamp$2(.165 / ratio + (stance(w, a) === 1 ? .065 : 0), .07, .5), !land, at, b, f.depth[pick.from] < 0))
              changed = true;
          if (loss(g, b, clamp$2(.16 * ratio * (stance(w, b) === 3 ? .8 : 1), .07, .52), !land, dt, a, f.depth[pick.to] < 0))
              changed = true;
      }
      return changed;
  }
  function settle(world, g, f, losses) {
      var _a, _b;
      const { owner, countries, player } = g;
      // Decide competing claims to one cell before applying any territorial changes.
      const taken = new Map();
      for (const x of g.battles)
          if (x.progress >= 1) {
              const existing = taken.get(x.to);
              if (!existing || power(g, x.attacker) > power(g, existing.attacker))
                  taken.set(x.to, x);
          }
      for (const x of taken.values()) {
          const c = world.cells[x.to], a = x.attacker, b = x.defender;
          owner[x.to] = a;
          if (a === player && c.home !== player && g.campaign)
              g.campaign.foreign = true;
          const changed = g.wars.find(t => involved(t, a) && involved(t, b));
          if (changed) {
              changed.lastChange = g.day;
              if (changed.pushes)
                  changed.pushes = changed.pushes.filter(v => v.target !== x.to);
          }
          if (x.manual && x.mission == null && a === player && ((_a = g.orders) === null || _a === void 0 ? void 0 : _a[b]))
              g.orders[b].origin = x.to;
          if (a === c.home)
              f.home[a]++;
          if (b === c.home)
              f.home[b]--;
          if (c.capital) {
              note(g, (warName(g, changed) || name$2(a)) + '占领' + name$2(c.home) + '指挥中心', x.to);
              countries[a].morale = Math.min(100, countries[a].morale + 6);
              countries[b].morale = Math.max(18, countries[b].morale - 9);
          }
          else if (a === player || b === player) {
              note(g, (warName(g, changed) ? warName(g, changed) + ' · ' : '') + (a === player ? (c.home === player ? '收复本土' : '攻占' + name$2(b)) + '一处' + terrain[c.terrain] : name$2(a) + '突破我方防线'), x.to);
          }
      }
      let transfer = false;
      for (let id = 0; id < N; id++) {
          const c = countries[id];
          if (!c.alive)
              continue;
          const captor = owner[f.caps[id]];
          const danger = captor !== id && f.home[id] * 2 < f.total[id];
          c.defeat = danger ? c.defeat + 1 : 0;
          if (c.defeat === 1 && (id === player || captor === player))
              note(g, name$2(id) + '指挥中心失守，本土已失过半', f.caps[id]);
          if (!g.sprint && c.defeat === 2 && captor === player && atWar(g, id, player) && pressure(world, g, player, id).score >= 64)
              note(g, name$2(id) + '发来求和意向，可在外交页商议赔付或臣服', f.caps[id]);
          if (c.defeat < 10)
              continue;
          transfer = true;
          if (id === player)
              g.lastStand = { captor, remaining: f.home[id], total: f.total[id], fronts: g.wars.filter(w => involved(w, id)).length, org: c.org, supply: c.supply };
          if (!g.sprint)
              retire(g, id);
          c.alive = false;
          c.queue.length = 0;
          for (let i = 0; i < owner.length; i++) {
              if (owner[i] !== id)
                  continue;
              owner[i] = captor;
              if (captor === player && world.cells[i].home !== player && g.campaign)
                  g.campaign.foreign = true;
              if (world.cells[i].home === captor)
                  f.home[captor]++;
          }
          note(g, name$2(id) + '退出推演，余部由' + name$2(captor) + '接管', f.caps[id]);
      }
      // A border can disappear after a third country advances. Clear stale arrows
      // and front priorities, then show the next legal objective immediately.
      const after = taken.size || transfer ? frontData(world, g) : f;
      g.peak = Math.max((_b = g.peak) !== null && _b !== void 0 ? _b : f.total[player], after.held[player]);
      if (!g.sprint)
          for (const w of [...g.wars])
              if (!w.airWar && !after.edges[w.a * N + w.b])
                  closeFront(g, w);
      g.wars = g.wars.filter(w => countries[w.a].alive && countries[w.b].alive && (w.airWar || !!after.edges[w.a * N + w.b]));
      for (let i = 0; i < N; i++) {
          const c = countries[i];
          if (c.priority !== -1 && !atWar(g, i, c.priority))
              c.priority = -1;
      }
      if (g.orders)
          updateOrders(world, g);
      if (transfer && g.treaties)
          for (const k in g.treaties)
              if (!countries[Number(k)].alive)
                  delete g.treaties[k];
      if (after !== f || losses) {
          after.posts.length = after.weights.length = 0;
          after.fireBudget = countries[player].resources;
          g.battles = g.wars.flatMap(w => resolveFront(world, g, after, w, false));
      }
      if (g.campaign && after.held[player] > after.home[player])
          g.campaign.foreign = true;
      finish(g);
      if (g.end || g.day % 5 === 0)
          record$1(g);
  }
  // Called after a diplomatic change to rebuild borders and the visible day exactly once.
  function reconcile(world, g) {
      const f = frontData(world, g);
      for (const w of [...g.wars])
          if (!w.airWar && !f.edges[w.a * N + w.b])
              closeFront(g, w);
      g.peak = Math.max(g.peak || 0, f.held[g.player]);
      if (g.orders)
          updateOrders(world, g);
      refreshFronts(world, g);
      finish(g);
      record$1(g);
  }
  function summonBlock(world, g, p, i, target) {
      var _a, _b, _c;
      if (g.sprint || g.end || !atWar(g, p, target) || !((_a = g.countries[i]) === null || _a === void 0 ? void 0 : _a.alive))
          return '没有可支援的战线';
      if (p === g.player && ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly))
          return '守土止步已开启';
      if (p === target || i === target || i === p || i === g.player)
          return '无法动员';
      if (lord(g, i) !== p) {
          if (p !== g.player || !allies(g).includes(i))
              return '需结盟或直属傀儡';
          const ally = g.countries[i];
          if (ally.supply < 60 || ally.org < 60 || g.wars.some(w => involved(w, i)))
              return '盟友忙于自保';
      }
      if (target === g.player) {
          const rules = difficultyRules[(_c = g.difficulty) !== null && _c !== void 0 ? _c : 1];
          if (g.day < rules.firstAttack || g.wars.filter(w => involved(w, target)).length >= rules.maxFronts)
              return '当前处于保护期或已达战线限制';
      }
      return access(world, g, i, target);
  }
  function summon(world, g, p, i, target) {
      const error = summonBlock(world, g, p, i, target);
      if (error)
          return error;
      startWar(g, i, target, 1);
      g.wars[g.wars.length - 1].calledBy = p;
      if (p === g.player && g.campaign)
          g.campaign.declared = true;
      note(g, name$2(p) + '动员' + name$2(i) + '协同进攻' + name$2(target));
      return '';
  }
  function council(world, g) {
      var _a, _b, _c;
      const p = g.player, level = (_a = g.difficulty) !== null && _a !== void 0 ? _a : 1;
      for (let id = 0; id < N; id++) {
          const c = g.countries[id];
          if (!c.alive || id === p && !g.delegated)
              continue;
          if (id !== p && (level >= 2 || g.day >= 120))
              autoPolicy(g, id);
          const wars = g.wars.filter(w => involved(w, id));
          const hold = id === p && ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly);
          if (!hold && wars.length && (id === p || level >= 2 || g.day >= 120) && (g.day + id) % (level === 4 ? 3 : level === 3 ? 4 : 12) === 0) {
              const targets = wars.map(w => other(w, id));
              if (c.resources >= 36 && c.troops[4] >= 5 && c.supply >= 60) {
                  const priority = (i) => {
                      const r = g.countries[i];
                      return industry(r) - r.troops[4] * 3 + (i === c.priority ? 8 : 0);
                  };
                  c.raid = level >= 3 ? targets.sort((a, b) => priority(b) - priority(a))[0] : targets[0];
              }
              else
                  stopRaid(g, id);
              if (!c.subject) {
                  for (const i of subjects(g, id)) {
                      const target = targets.find(o => !summonBlock(world, g, id, i, o));
                      if (target != null) {
                          summon(world, g, id, i, target);
                          break;
                      }
                  }
              }
          }
          if (c.subject) {
              const parent = c.subject.lord;
              if ((parent !== p || g.delegated) && !integrationBlock(g, parent, id) &&
                  (g.day >= c.subject.since + 60 || g.day === DEADLINE || parent === p && empire(g)))
                  integrate(g, parent, id);
          }
          for (const w of wars) {
              if (!g.wars.includes(w) || w.calledBy != null)
                  continue;
              const o = other(w, id), enemy = g.countries[o];
              if (o === p && !g.delegated)
                  continue;
              if (!hold && !c.subject && !enemy.subject && o !== p && enemy.defeat >= 2 && enemy.defeat < 9 &&
                  (id + o + enemy.defeat) % 4 === 0 && !settleTreaty(world, g, id, o, 2, 0))
                  continue;
              if (c.defeat >= 6 && enemy.defeat === 0 && g.day - w.since > 20 && level >= 2 && power(g, id) < power(g, o) * .7)
                  settleTreaty(world, g, id, o, 0, -Math.min(c.resources, 24));
          }
      }
      if (g.delegated && g.countries[p].alive && !((_c = g.guard) === null || _c === void 0 ? void 0 : _c.homeOnly) && g.day % 10 === 0) {
          const noWar = !g.wars.some(w => involved(w, p));
          for (const i of allies(g)) {
              if (noWar && g.countries.every((v, n) => { var _a, _b, _c; return !v.alive || n === p || ((_a = v.subject) === null || _a === void 0 ? void 0 : _a.lord) === p || ((_c = (_b = g.treaties) === null || _b === void 0 ? void 0 : _b[n]) === null || _c === void 0 ? void 0 : _c.ally); }))
                  negotiate(g, i, 'leave');
              else if (g.countries[p].resources < 18)
                  negotiate(g, i, 'aid');
          }
          if (noWar && g.day % 20 === 0) {
              const targets = g.countries.map((_, i) => i).filter(i => !canAttack(world, g, i)).sort((a, b) => power(g, a) - power(g, b));
              if (targets.length)
                  declareWar(world, g, targets[0], 1);
          }
      }
  }
  function tick(world, g) {
      var _a;
      if (g.end)
          return;
      if (!g.campaign)
          resumeGame(g, world);
      if (g.end)
          return;
      if (g.day >= (g.sprint ? SPRINT_DAYS : DEADLINE)) {
          finish(g);
          return;
      }
      g.day++;
      if (g.campaign && !g.campaign.foreign && g.owner.some((id, k) => id === g.player && world.cells[k].home !== id))
          g.campaign.foreign = true;
      diplomacyDay(g);
      if (!g.sprint) {
          advanceProgram(g);
          if (g.godUsed)
              for (let id = 0; id < N; id++)
                  if (id !== g.player && g.countries[id].program)
                      advanceProgram(g, id);
          contracts(g);
          council(world, g);
      }
      if ((_a = g.truces) === null || _a === void 0 ? void 0 : _a.length)
          g.truces = g.truces.filter(t => t.until > g.day);
      if (g.day % 9 === 0)
          g.weather = ['晴朗', '晴朗', '晴朗', '阴雨', '大雾', '泥泞'][Math.floor(random(g) * 6)];
      const f = frontData(world, g);
      for (let i = 0; i < N; i++)
          if (g.countries[i].alive) {
              economy(g, f, i);
              if (i !== g.player || g.delegated)
                  ai(world, g, f, i);
              else if (g.autoTrain && g.day % 6 === 0 && g.countries[i].queue.length <= 3) {
                  const c = g.countries[i], waiting = c.queue.length;
                  order$2(c, -1, 6 - waiting);
                  if (c.queue.length > waiting)
                      note(g, `持续扩军，${c.queue.length - waiting} 支部队入列训练`);
              }
          }
      if (!g.sprint) {
          airDay(world, g);
          f.posts.length = f.weights.length = 0;
          f.fireBudget = g.countries[g.player].resources;
      }
      g.battles = g.wars.flatMap(w => resolveFront(world, g, f, w, true));
      settle(world, g, f, attrition(g, f));
  }

  const fieldLabels = ['工业', '人力', '资源', '补给'];
  function controlsAvailable(g) {
      var _a;
      return !g.end && !g.watching && !g.delegated && !g.sprint && g.countries[g.player].alive && g.policyNotice == null && !((_a = g.incidents) === null || _a === void 0 ? void 0 : _a.pending);
  }
  function values(g) {
      const c = g.countries[g.player];
      return [industry(c), c.manpower, c.resources, c.supply, ...c.troops.map(() => 0)];
  }
  function limits(g) {
      return [180, 999, 999, 100, ...g.countries[g.player].troops.map(v => Math.max(0, 2000 - v))];
  }
  function invalidField(g, nums) {
      const caps = limits(g);
      return nums.length !== caps.length ? 0 : caps.findIndex((max, i) => !Number.isSafeInteger(nums[i]) || nums[i] < 0 || nums[i] > max);
  }
  // Called only after a fresh host check. Validation is atomic, including unit counts.
  function setForces(world, g, nums) {
      if (!controlsAvailable(g) || invalidField(g, nums) !== -1)
          return false;
      const c = g.countries[g.player];
      if (industry(c) !== nums[0]) {
          c.industry = nums[0];
          delete c.damage;
      }
      c.manpower = nums[1];
      c.resources = nums[2];
      c.supply = nums[3];
      for (let i = 0; i < c.troops.length; i++)
          c.troops[i] += nums[i + 4];
      g.godUsed = true;
      refreshFronts(world, g);
      const added = nums.slice(4).reduce((a, b) => a + b, 0);
      log(g, '上帝模式 · ' + nations[g.player].name + '调整国力' + (added ? '，增援 ' + added + ' 支' : ''));
      return true;
  }
  function changeCountry(world, g, next) {
      var _a, _b, _c;
      const prev = g.player;
      if (!controlsAvailable(g) || !Number.isInteger(next) || !((_a = g.countries[next]) === null || _a === void 0 ? void 0 : _a.alive) || prev === next)
          return false;
      refocusTreaties(g, next);
      if (g.incidents)
          ((_b = g.inactiveIncidents) !== null && _b !== void 0 ? _b : (g.inactiveIncidents = {}))[prev] = g.incidents;
      g.incidents = (_c = g.inactiveIncidents) === null || _c === void 0 ? void 0 : _c[next];
      if (g.inactiveIncidents)
          delete g.inactiveIncidents[next];
      // Human players always command independent states. The confirmation names the lord.
      clearSubject(g, next);
      g.godUsed = true;
      g.player = next;
      delete g.orders;
      delete g.guard;
      delete g.autoTrain;
      for (const w of g.wars)
          delete w.tag;
      delete g.lastStand;
      delete g.hegemony;
      delete g.continued;
      delete g.lastChoice;
      g.tutorial = 4;
      // Never award the hidden pacifist ending based on another nation's record.
      g.campaign = { declared: false, foreign: false, unknown: true };
      g.peak = own(g, next);
      for (const h of g.history) {
          let count = 0;
          for (const id of h.owner)
              if (id === next)
                  count++;
          g.peak = Math.max(g.peak, count);
      }
      log(g, '上帝模式 · 从' + nations[prev].name + '切换至' + nations[next].name);
      reconcile(world, g);
      return true;
  }

  const paths = {
      crown: 'M2 6l5 4 5-7 5 7 5-4-3 12H5zM5 21h14M10 13l2 2 2-2',
      creator: 'M16 21v-2a7 6 0 0 0-14 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 10h6m-3-3v6',
      video: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zM10 8l6 4-6 4z',
      tree: 'M9 2h6v5H9zM2 17h6v5H2zM16 17h6v5h-6zM12 7v5M5 17v-5h14v5',
      lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
      trophy: 'M7 3h10v5c0 4-2 7-5 7s-5-3-5-7zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5M12 15v5m-5 1h10',
      diplomacy: 'M3 6l5-2 4 3 4-2 5 1M1 8l3 9 3-1 7 5 2-3 2-1 1-2 2-1 2-7M6 15l2-5 4-3-2 5 2 1 2-2 5 4M14 15l3 3M12 17l3 3',
      shield: 'M12 2L3 5v6q0 7 9 11 9-4 9-11V5zM8 12l3 3 5-6',
      route: 'M4 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0M8 18h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h12m-4-4 4 4-4 4',
      anchor: 'M12 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6M12 8v13M3 14q9 15 18 0M2 18l1-4 4 1m10 0 4-1 1 4M8 10h8',
      rank: 'M3 20V10h6v10m0 0V4h6v16m0 0v-7h6v7H3z',
      audio: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
      mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6', book: 'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14',
      prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', more: 'M5 6l6 6-6 6m9-12 6 6-6 6',
      globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-10 10 0 20 10-10 0-20',
      find: 'M2 12h5m10 0h5M12 2v5m0 10v5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 11v2',
      plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      people: 'M9 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6',
      industry: 'M2 20V9l6 3V9l6 3 1-9h4l2 17zM6 16h1m3 0h1m3 0h2',
      ore: 'M3 15l4-6h10l4 6-3 5H6zM7 9l3-5h5l2 5M3 15h18M12 9l-3 6 2 5',
      supply: 'M2 6h12v11H8m-5 0H2V6m12 3h4l4 5v3h-2m-6 0h2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
      war: 'M4 3l4 1 12 13-3 3L4 7zM14 20l6-6m-2 4 4 4M13 8l4-4 4-1-1 4-4 4m-8 2-4 4 3 3 4-4M4 14l6 6m-4-2-4 4',
      units: 'M4 11a8 8 0 0 1 16 0l2 2v2H2v-2zM12 4v5M6 15v3l6 3 6-3v-3',
      tech: 'M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
      report: 'M3 6h18v14H3zM3 8l9 7 9-7', close: 'M5 5l14 14M19 5 5 19',
      pause: 'M8 5v14M16 5v14', play: 'M6 4l13 8-13 8z', ok: 'M4 12l5 5 11-11',
      marker: 'M12 2l9 10-9 10-9-10zM12 9l3 3-3 3-3-3z',
      radar: 'M20 9a9 9 0 1 1-5-5m0 5a5 5 0 1 0 2 3m-5 0L21 3',
      home: 'M3 11l9-8 9 8v10h-6v-7H9v7H3z', menu: 'M4 6h16M4 12h16M4 18h16',
      replay: 'M3 4v6h6M4 9a9 9 0 1 1 0 7M10 8l6 4-6 4z',
      flag: 'M5 22V3l8 2 7-2v11l-7 2-8-2',
      save: 'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-8h9v8'
  };
  function icon(id, size = 20) { return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + (id === 'pause' ? 3.4 : 1.7) + '" aria-hidden="true"><path d="' + paths[id] + '"/></svg>'; }

  // Original single-colour insignia. All SVGs are self-contained for use in repeated UI elements.
  function emblem$1(size = 40) {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
    <path d="M50 4 80 53 58 43 58 58 50 63 42 58 42 43 20 53Z"/>
    <path d="M3 37 24 37 18 47 10 47ZM97 37 76 37 82 47 90 47ZM12 57 24 57 32 53 50 70 68 53 76 57 88 57 50 88Z"/>
    <path d="M24 77 50 93 76 77 50 99Z"/>
  </svg>`;
  }
  const silhouettes = [
      // Infantry. Helmet, chin strap and high collar.
      `<path d="M12 25C12 13 17 6 29 5L30 3H36L37 5Q51 8 52 21L57 23V26H31L26 30 11 29 8 27Z"/>
   <path d="M13 24 10 32 23 34 27 30ZM33 28H47L49 32 52 35 48 36 47 41Q46 43 39 41L35 44 31 40ZM18 35 26 34 30 30 28 40 20 39 12 44 12 41Z"/>
   <path d="M7 46 20 40 32 43 35 46Z"/>`,
      // Tracked armour.
      `<path d="M17 20 20 13 26 12V9H35V12L41 14 44 18H58V17H63V22H58V21H45L42 24H16L12 22 13 18H16ZM5 26H47L58 31 56 33H3L1 31Z"/>
   <path fill-rule="evenodd" d="M3 34H56L52 40 46 44H13L7 41ZM10 36 15 41H45L50 36Z"/>
   <circle cx="17" cy="38" r="2.5"/><circle cx="25" cy="38" r="2.5"/><circle cx="33" cy="38" r="2.5"/><circle cx="41" cy="38" r="2.5"/>
   <path d="M20 14 16 1H17.3L22 14Z"/>`,
      // Field gun.
      `<path d="M17 21 23 18 28 19 52 6 51 4 60 1 63 7 55 11 54 10 34 23 38 27 37 30H30L27 25 20 24Z"/>
   <path d="M28 9 31 8 40 25 39 33H36L34 25ZM2 42 6 39H9L23 29 26 33 10 43H2ZM27 32 30 35 18 46H10L13 43Z"/>
   <circle cx="33" cy="36" r="9" fill="none" stroke="currentColor" stroke-width="3"/>
   <circle cx="33" cy="36" r="3"/><path fill="none" stroke="currentColor" stroke-width="2" d="M25 36H41M33 28V44M27 30 39 42M27 42 39 30"/>`,
      // Mechanised infantry carrier.
      `<path fill-rule="evenodd" d="M4 19H35L38 16H47L53 24 60 26 62 33H57Q51 26 45 34H40L37 31H6L2 26V22H4ZM40 19V24H49L46 19ZM10 22H16V24H10ZM21 22H27V24H21Z"/>
   <path d="M15 19V14H21V11H29V14H41V16H30V19ZM8 20 7 7H8.5L10 20Z"/>
   <path fill-rule="evenodd" d="M4 33H38Q42 38 34 44H10Q3 41 4 33ZM9 36 12 41H33L36 36Z M45 38a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M49 38a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/>
   <circle cx="15" cy="38" r="2"/><circle cx="22" cy="38" r="2"/><circle cx="29" cy="38" r="2"/>`,
      // Propeller aircraft, plan view.
      `<path fill-rule="evenodd" d="M32 1Q37 3 37 14L57 19Q62 20 62 26L38 25 35 26 34 36 43 40V44L34 43 32 47 30 43 21 44V40L30 36 29 26 26 25 2 26Q2 20 7 19L27 14Q27 3 32 1ZM32 10Q28 13 32 21Q36 13 32 10Z"/>
   <path d="M16 4 27 3 29 4 26 5ZM48 4 37 3 35 4 38 5ZM12 17V14H14V17ZM50 17V14H52V17Z"/>`,
      // Surface fleet.
      `<path d="M2 30H40L62 26 57 32 54 40H10L4 35ZM5 28V25H10L12 22H17L19 25H21V19H25V12H30V22H35V15H33V12H35V3H37V7H42V9H37V12H40V15H39V21H42V26L27 28ZM44 25V21H51L58 17 59 19 53 22V24Z"/>
   <path d="M4 44 15 42 25 44 35 42 45 44 55 42 62 45H4Z"/>`
  ];
  function unitIcon(i, size = 36) {
      var _a;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 48" fill="currentColor" aria-hidden="true">${(_a = silhouettes[i]) !== null && _a !== void 0 ? _a : silhouettes[0]}</svg>`;
  }

  // Original heraldic silhouettes. The order follows nations.ts. All cut-outs are negative space.
  const path = (d) => `<path d="${d}"/>`;
  const pair = (d) => `${path(d)}<path transform="translate(100 0) scale(-1 1)" d="${d}"/>`;
  const crests = [
      // 龙 — swept antlers and whiskers.
      path('M59 96Q25 86 32 64Q34 56 45 47L34 48 13 62 18 51 1 57 16 39 5 38 27 30 12 17 40 22 47 29 54 24 68 25 74 34 72 39 87 43 94 38 98 45 95 56 87 57 83 63 80 56 73 53 68 57 63 51 51 49 61 55Q45 57 46 69L51 65Q47 79 59 96ZM41 39 51 39 64 43 69 38 58 38 50 34ZM86 47 92 46 89 51Z') +
          path('M45 22 34 18 20 6 35 12 31 2 42 13 57 18 64 24 53 21 46 26ZM62 21 53 11 47 1 58 9 69 12 66 18 72 25ZM6 70 27 55 22 68 29 66 32 78 39 90 18 84 12 78 28 81 17 68ZM51 58 64 60 72 64 81 64 88 61 89 67 80 72 84 78 72 74 61 67 61 74 54 70 58 64Z') +
          path('M89 51Q97 56 99 68Q97 79 86 82Q66 88 65 96L63 88Q66 82 84 79Q103 73 89 51Z'),
      // 鹰
      path('M4 46 22 25 14 26 40 10 63 7 77 14 81 24 69 25 42 22 64 29 72 35 66 44 56 48 74 48 65 56 50 61 69 62 48 77 60 76 33 97 35 80 8 91 23 68 3 74 23 51 12 50 29 37ZM42 30 55 40 64 37 58 33Z') +
          path('M75 27Q101 32 94 53L85 45 65 45 73 40 77 34 71 32ZM69 51 84 47 89 52 66 62 76 56Z'),
      // 熊
      pair('M50 15 34 17 18 10 8 13 3 25 9 36 8 55 17 74 31 84 40 94H50V85L36 84 26 73 32 58 41 51 50 50ZM11 27 14 18 24 19 15 32ZM16 34 36 38 42 46 28 44ZM15 45 26 56 22 64Z') +
          path('M37 60 42 55H58L63 60 55 69H45ZM47 73 50 70 53 73 60 76 55 79H45L40 76Z'),
      // 铁鹰 · riveted angular brow and layered feathers
      pair('M50 4 23 11 9 25 6 49 18 40 31 46 34 57 25 49 18 46 5 58 5 69 18 61 23 65 12 78 27 73 36 86 42 64 32 39 15 28 40 36 47 44 50 28ZM14 23 29 15 43 15 35 22Z') +
          path('M36 45 50 36 64 45 57 68 50 79 47 59 50 46 42 52ZM39 76 50 86 61 76 50 98Z'),
      // 狮
      pair('M50 3 23 9 7 27 12 35 2 55 9 52 5 68 32 88 28 72 50 99V80L38 78 20 56 26 42 22 26 41 18 50 21ZM15 28 21 16 34 12 22 19ZM9 57 21 64 24 73Z') +
          pair('M50 26 37 23 24 30 32 43 29 55 39 71 50 74V68L43 61 42 52 50 56ZM30 32 44 37 47 45 38 42Z') +
          path('M43 61 50 58 57 61 50 66Z'),
      // 雄鸡
      path('M23 37 11 26 8 13 26 22 23 6 43 17 49 2 60 18 77 9 76 24 85 22 80 32 67 28 49 27ZM3 79 19 58 7 58 30 39 49 31 65 32 73 40 66 48 59 46 58 53 46 58 53 72 50 89 39 76 32 96 26 78 7 94 20 71ZM42 40 52 46 61 38ZM18 65 38 53 29 64Z') +
          path('M77 40 92 46 99 56 70 51ZM68 54 92 57 73 62ZM53 59 61 54 73 69 76 83 65 88 55 80 59 72Z'),
      // 樱 · a notched five-petal blossom turned into the wind
      Array.from({ length: 5 }, (_, i) => `<g transform="rotate(${i * 72 + 10} 50 50)">${path('M47 40Q35 33 33 18Q33 9 44 3L50 12 56 3Q66 8 67 17Q65 33 53 40L50 26Z')}</g>`).join('') +
          path('M43 48 48 43 55 45 57 52 52 57 45 55Z'),
      // 象
      pair('M48 19 29 11 11 15 3 28 5 56 19 72 25 60 17 43 32 59 39 52 34 31ZM9 34 14 22 26 19 17 25Z') +
          path('M35 25 45 15H55L65 25 61 53 56 59 54 80Q55 93 68 84L67 92Q55 102 45 90L42 60 38 52ZM38 33 46 39 45 45 39 41ZM62 33 54 39 55 45 61 41ZM45 55H55V58H45ZM46 64H54V66H46Z') +
          pair('M37 54Q33 75 16 82L31 79 40 71Z'),
      // 灰狼
      pair('M50 23 37 26 8 3 13 39 2 55 14 54 6 67 25 72 45 95H50V87L40 82 34 62 22 53 35 61 45 63 50 49ZM16 19 28 32 19 32ZM18 36 41 45 45 53 34 49Z') +
          path('M40 70 44 66H56L60 70 53 79H47Z'),
      // 斗牛
      pair('M50 25 32 25Q5 22 7 5L2 15Q1 32 27 38L30 56 32 64 38 71 50 67ZM29 33 43 40 44 48 35 43ZM8 41 26 42 27 55 19 54Z') +
          path('M34 76 42 71H58L66 76 62 86 53 94H47L38 86ZM39 78 44 83 46 77ZM61 78 56 83 54 77Z'),
      // 峡湾 · inlet winding between high cliffs
      path('M1 68 13 23 28 19 36 8 45 35 33 53 51 57 18 67 49 72 14 75ZM12 56 25 27 18 54 32 57ZM43 49 58 14 63 35 81 22 94 32 99 70 84 63 64 61 75 50 57 50 56 41ZM68 46 82 32 86 52 79 40Z') +
          path('M45 54 69 54 53 63 90 70 57 75 84 83 34 94 50 81 20 79 64 71 34 64 57 58Z'),
      // 白鹰 · rising left profile
      path('M5 36Q1 18 24 15L39 20 28 25 17 25 9 31ZM15 30 28 28 40 23 34 31 21 34ZM30 13 46 6 63 9 87 25 70 21 92 43 77 39 98 60 78 54 91 76 75 66 72 89 60 77 54 97 45 74 32 84 38 63 17 72 36 45 22 44 41 30 47 19ZM48 20 54 27 68 25 56 22ZM55 29 64 44 80 51 68 41ZM52 44 51 59 60 73 57 57ZM43 40 31 53 44 47Z'),
      // 沙海 · dunes and receding sand ridges
      path('M32 42A23 23 0 1 1 74 35Q56 28 32 42ZM1 70 21 56 11 56Q36 50 54 39Q65 32 85 44L68 44Q50 45 44 66L26 71ZM48 68Q58 37 91 51L99 62Q78 54 48 68ZM9 78 32 75Q62 71 79 65L94 67 72 71 81 75Q61 83 30 82ZM31 90Q50 86 84 80L65 90Z'),
      // 稻穗 · ripe grain bowing over two blades
      path('M20 97Q9 20 59 18Q82 17 94 41Q52 4 32 48Q25 62 31 94ZM14 86Q11 57 2 49Q18 55 19 81ZM32 87Q35 56 71 49L52 67 42 70 49 71 35 91Z') +
          path('M18 40Q4 32 10 14Q24 26 18 40ZM28 24Q19 16 26 2Q39 13 28 24ZM38 18Q35 3 55 2Q52 13 38 18ZM55 14Q68 3 82 13Q72 20 55 14ZM77 20Q90 17 98 32Q86 30 77 20ZM88 38Q100 43 94 59Q85 55 88 38ZM74 30Q85 39 78 53Q67 43 74 30ZM61 26Q66 36 57 47Q49 33 61 26ZM48 29Q51 44 38 50Q36 36 48 29Z'),
      // 千岛 · wind-bent palms on islets
      path('M8 59Q22 46 43 54L49 61 37 65 14 64ZM53 70 62 52 72 48 78 54 90 55 99 67 81 71ZM6 76 14 69 29 69 40 75 24 79ZM3 82 28 84 48 77 68 80 95 75 71 87 48 84 31 91Z') +
          path('M25 54Q25 34 39 24Q30 44 34 54ZM34 23Q8 19 5 37L17 31 22 31 23 28 37 28Q50 32 49 45L54 37 53 31Q49 24 42 23L58 21 61 25 70 27Q64 11 44 19Q46 9 57 3Q40 3 37 17Q26 4 16 12L25 15ZM75 26 84 22 96 28 84 18Z'),
      // 袋鼠 · leaping silhouette with a counterweight tail
      path('M1 75Q26 69 35 50Q43 39 53 40L64 28 52 6 62 10 69 23 69 3 77 11 77 24 85 27 98 37 95 43 83 41 79 38 74 54 86 59 81 68 79 61 64 58 66 53 54 56 62 71 48 81 67 89 69 95 34 83 45 69 35 60Q21 76 1 75ZM76 30 80 35 86 34ZM43 50 51 52 58 65 54 51ZM65 37 68 46 71 35Z') +
          path('M39 69 28 79 39 91 26 87 16 76 33 65Z'),
      // 枫 · asymmetrical maple spray with deeply incised veins
      path('M26 97 41 73 14 74 19 67 2 51 19 52 11 33 37 46 33 18 44 27 64 1 64 27 77 18 63 47 93 39 85 51 99 57 73 65 78 77 51 73 60 91 45 79 32 99ZM44 68 53 31 50 61 73 53 50 67 62 69 45 70 22 59Z'),
      // 仙掌 · fluted cactus and blossom
      path('M39 84 39 60 21 57 9 47 6 25 12 18 22 20 25 40 32 46 39 47 39 20 45 12 55 12 61 20 61 58 73 55 78 47 78 32 85 25 92 31 94 51 87 65 61 72 61 83 76 84 91 93 8 93 21 86ZM46 23 50 18 50 79 46 81ZM13 30 16 45 23 49 18 43 17 29ZM83 42 89 36 87 50 79 60 83 52Z') +
          path('M64 17 60 4 69 10 78 2 77 12 86 15 71 20Z'),
      // 雨林 · split-leaf canopy
      path('M11 96 32 69 19 61 10 37 16 19 26 10 42 7 53 19 58 9 76 6 92 8 93 27 83 43 64 46 87 49 76 63 55 63 69 70 51 78 36 73 19 97ZM34 66 33 43 38 58 49 45 42 21 54 40 81 16 59 45 70 39 58 52 42 63 58 64 39 68ZM18 33 23 26 30 42ZM58 27 67 15 68 21Z') +
          path('M6 66 11 57 25 73 15 82Z'),
      // 神鹰 · a condor soaring over a ridge
      pair('M45 45 38 34 23 28 4 4 3 22 16 35 2 29 6 42 24 50 10 48 18 60 38 64 45 59ZM17 38 34 46 40 56 30 50Z') +
          path('M40 39 47 27 54 24 62 25 65 33 58 30 54 39 60 49 53 60 47 60 39 50ZM3 87 25 63 34 75 48 62 60 73 75 64 97 89 64 82 52 95 42 76 30 88ZM64 78 73 70 87 83 74 76Z'),
      // 金字塔 · terraces and paired facets
      path('M2 79 42 14 40 70ZM48 14 72 65 45 70ZM66 42A18 18 0 1 1 87 48L76 33 70 51ZM72 58 78 43 98 78 77 69ZM7 84 66 70 94 82 69 78ZM24 91 68 84 82 89 66 88Z'),
      // 金岸 · crest breaking in front of a low sun
      path('M10 50A37 37 0 0 1 78 35Q67 24 47 27Q27 30 10 50ZM1 70Q19 64 31 45Q53 15 89 44L74 40 87 55Q73 43 58 51Q42 62 66 67Q74 67 84 61Q76 80 48 77Q37 73 28 76L7 82 24 70ZM23 62Q37 60 43 44L37 49Q31 57 23 62Z') +
          path('M14 86 36 79 67 84 97 70 85 84 67 91 39 86Z'),
      // 裂谷 · opposing fault walls and a glint at the horizon
      path('M4 22 24 15 37 22 51 23 42 39 52 55 36 70 43 94 13 74 21 65 8 60 14 47ZM15 28 31 41 32 61 36 40 42 28 29 28 34 35ZM19 53 29 65 20 60ZM69 24 96 17 89 45 95 54 81 63 85 76 51 95 58 74 47 69 63 56 52 42ZM81 31 65 38 68 55 73 51 71 41ZM53 3 59 11 68 12 60 16 55 25 51 15 42 11 51 10Z'),
      // 跳羚
      pair('M41 47 30 39Q15 23 35 2L29 20 39 32 46 50ZM38 52 17 40 4 40 20 56 35 58ZM50 46 40 49 33 60 37 77 44 91 50 96V84L45 80 41 65 48 73 50 69ZM37 54 45 57 48 65 41 62Z') +
          path('M44 80 50 76 56 80 50 84Z'),
  ];
  function herald(id, size = 66) {
      var _a;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${(_a = crests[id]) !== null && _a !== void 0 ? _a : crests[0]}</svg>`;
  }

  function eclipse() {
      return '<svg class="rank eclipse" width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">' +
          '<path d="M16 0l2 5h-4zm0 32l2-5h-4zM0 16l5-2v4zm32 0l-5-2v4zM4 4l6 3-3 3zm24 0l-6 3 3 3zM4 28l6-3-3-3zm24 0l-6-3 3-3z"/>' +
          '<circle cx="16" cy="16" r="9" fill="#170f22" stroke="currentColor" stroke-width="1.5"/><path d="M9 13a8 8 0 0 0 14 6A9 9 0 0 1 9 13Z"/></svg>';
  }
  function godSwitch(on, used) {
      return '<button class="godSwitch" data-act="godToggle" role="switch" aria-checked="' + on + '">' + icon('crown', 23) +
          '<span><b>上帝模式</b><small>' + (used ? '本局结算已标记「上帝模式」，关闭后保留。' : '启用后结算标注「上帝模式」，关闭后保留。') +
          '</small></span><span class="switch ' + (on ? 'enabled' : '') + '"></span></button>';
  }
  function supportPanel(state, origin, active) {
      var _a;
      const action = origin === 'confirmCountry' ? '确认切换' : origin === 'divine' ? '应用修改' : origin === 'reset' ? '替换存档并开局' : origin === 'level' && active ? '开始推演' : '开启模式';
      const steps = ['关注作者', '点赞视频', '投币 ≥ 1', '收藏视频'];
      const jump = canVisit() ? '' : ' disabled';
      const profile = ((_a = state === null || state === void 0 ? void 0 : state.steps) === null || _a === void 0 ? void 0 : _a[0]) === false ? '去关注' : '看主页';
      const needed = ['去点赞', '去投币', '去收藏'].filter((_, i) => { var _a; return ((_a = state === null || state === void 0 ? void 0 : state.steps) === null || _a === void 0 ? void 0 : _a[i + 1]) === false; });
      const watch = needed.length === 0 ? '看视频' : needed.length === 1 ? needed[0] : '去三连';
      return '<div class="checkTitle">' + icon('crown', 30) + '<div><b>解锁上帝模式</b><small>自由切换国家，调整国力和部队</small></div></div>' +
          '<p>关注作者，再给下方视频点赞、投币至少 1 枚并收藏。</p>' +
          '<div class="checks">' + steps.map((label, i) => {
          var _a;
          const flag = (_a = state === null || state === void 0 ? void 0 : state.steps) === null || _a === void 0 ? void 0 : _a[i];
          return '<div class="' + (flag ? 'passed' : flag === false ? 'absent' : 'waiting') + '"><b aria-label="' + (flag ? '已完成' : flag === false ? '未完成' : '待确认') + '">' + (flag ? icon('ok', 15) : flag === false ? '×' : '·') + '</b>' + label + '</div>';
      }).join('') + '</div>' +
          '<button class="visit" data-act="visitSpace" aria-label="打开' + authorName + '的主页，' + profile + '"' + jump + '>' + icon('creator') +
          '<b>' + authorName + '</b><span>' + profile + icon('next', 14) + '</span></button>' +
          '<button class="visit" data-act="visitVideo" aria-label="打开《钢潮推演》介绍视频，' + watch + '"' + jump + '>' + icon('video') +
          '<b>《钢潮推演》介绍视频</b><span>' + watch + icon('next', 14) + '</span></button>' +
          '<p class="checkInfo" role="status">' + (state ? state.message : '正在向 B 站核对，请稍候…') + '</p>' +
          '<button class="primary" data-act="recheck"' + (state ? '' : ' disabled') + '>' + (state ? '重新检测并' + action : '正在检测') + '</button>' +
          '<button class="textlink" data-act="close">返回</button>';
  }
  function summary(g) {
      const i = g.player;
      return '<div class="godCountry">' + herald(i, 36) + '<b>' + nations[i].name + '</b><small>第 ' + g.day + ' 日　·　' + own(g, i) + ' 区</small>' +
          '<button data-act="godNations">切换国家' + icon('next', 15) + '</button></div>';
  }
  function forcePanel(g, nums) {
      const max = limits(g), c = g.countries[g.player];
      const field = (label, i) => {
          const troop = i >= 4, step = troop ? 5 : 10;
          const symbol = troop ? unitIcon(i - 4, 25) : icon(['industry', 'people', 'ore', 'supply'][i], 19);
          return '<div class="godField"><label for="gf' + i + '">' + symbol + label + '<small>' + (troop ? '现有 ' + c.troops[i - 4] : '上限 ' + max[i] + (i === 3 ? '%' : '')) + '</small></label>' +
              '<div><button data-act="lessGod:' + i + '" aria-label="' + label + '减少' + step + '">' + icon('minus', 16) + '</button>' +
              '<input id="gf' + i + '" type="number" min="0" max="' + max[i] + '" step="1" inputmode="numeric" data-field="' + i + '" value="' + (Number.isFinite(nums[i]) ? nums[i] : '') + '" aria-label="' + (troop ? '增援' : '') + label + '">' +
              '<button data-act="moreGod:' + i + '" aria-label="' + label + '增加' + step + '">' + icon('plus', 16) + '</button></div></div>';
      };
      return summary(g) + '<div class="fieldTitle">国力调整<small>输入目标值</small><button data-act="maxGod">全部补满</button></div>' +
          '<div class="godGrid">' + fieldLabels.map(field).join('') + '</div>' +
          '<div class="fieldTitle">部队增援<small>输入新增数量</small><button data-act="tenGod">各增 10 支</button></div>' +
          '<div class="godGrid">' + units.map((v, i) => field(v, i + 4)).join('') + '</div>' +
          '<p class="forceNote">每个兵种可增至 2,000 支。' + (c.damage ? '修改工业会清除损伤。' : '关闭后放弃未应用的修改。') + '</p>' +
          '<button class="primary" data-act="applyGod">应用至' + nations[g.player].name + '</button>';
  }
  function countryPanel(g) {
      return '<p>可接管尚未退出推演的国家，当前国家将由 AI 接管。</p><div class="godNations">' +
          g.countries.map((c, i) => !c.alive ? '' : '<button data-act="godTarget:' + i + '" ' + (i === g.player ? 'disabled' : '') + '>' + herald(i, 30) +
              '<span>' + nations[i].name + '<small>' + (i === g.player ? '当前国家' : c.subject ? nations[c.subject.lord].name + '的傀儡国' : own(g, i) + ' 区') + '</small></span></button>').join('') + '</div>';
  }
  function confirmPanel(g, next) {
      const subject = g.countries[next].subject;
      return '<div class="godTransfer">' + [g.player, next].map(i => '<div>' + herald(i, 54) + '<b>' + nations[i].name + '</b></div>').join(icon('more', 24)) + '</div>' +
          '<p>世界日期、领土、已有战事和各国国策保留。原国家交给 AI，手动部署与战线番号分配重置，未应用的调整将放弃。切换后暂停推演。</p>' +
          (subject ? '<p class="checkInfo">接管后将解除与' + nations[subject.lord].name + '的从属关系，使' + nations[next].name + '恢复独立。</p>' : '') +
          '<button class="primary" data-act="confirmGod">确认接管' + nations[next].name + '</button><button class="textlink" data-act="close">重新选择</button>';
  }

  const int = (x, max = 100000) => Number.isInteger(x) && x >= 0 && x <= max;
  const side = (i) => int(i, nations.length - 1);
  const six = (v) => Array.isArray(v) && v.length === 6 && v.every(n => int(n, 10000));
  const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const ref = (s) => side(Number(s)) && String(Number(s)) === s;
  const incidentIds = ['tracks', 'runway', 'works', 'invasion', 'centre', 'supply', 'weather', 'convoy', 'respite', 'leave', 'rail', 'cadets'];
  // Check every index used to look up a nation, map cell, order or frame. Derived
  // battle labels and unit allocations are rebuilt locally, never rendered from JSON.
  function decodeGame(raw, world, sprint = false) {
      var _a, _b, _c, _d, _e, _f, _g;
      try {
          if (!raw || raw.length > 3000000)
              return null;
          const g = JSON.parse(raw);
          const cells = world.cells.length, cell = (i) => int(i, cells - 1);
          const map = (v) => Array.isArray(v) && v.length === cells && v.every(side);
          const pair = (w) => side(w.a) && side(w.b) && w.a !== w.b;
          if (!record(g) || !side(g.player) || !int(g.day) || !int(g.seed, 0xffffffff) || !map(g.owner) ||
              !int((_a = g.difficulty) !== null && _a !== void 0 ? _a : 1, 4) || !int((_b = g.peak) !== null && _b !== void 0 ? _b : 0, cells) || !int((_c = g.tutorial) !== null && _c !== void 0 ? _c : 4, 4) ||
              !['晴朗', '阴雨', '泥泞', '大雾'].includes(g.weather) ||
              ![null, 'win', 'timeout', 'world', 'peace', 'loss', 'hegemony'].includes(g.end) ||
              ((_d = g.sprint) !== null && _d !== void 0 ? _d : false) !== sprint || sprint && (!g.campaign || g.player !== 0 || g.difficulty !== 0 || g.day > SPRINT_DAYS))
              return null;
          if (g.campaign && (!record(g.campaign) || typeof g.campaign.declared !== 'boolean' || typeof g.campaign.foreign !== 'boolean'))
              return null;
          if (!Array.isArray(g.countries) || g.countries.length !== nations.length || !g.countries.every(c => typeof c.alive === 'boolean' && six(c.troops) && six(c.replacements) && int(c.focus, 4) && int(c.tech, 8) &&
              (c.priority === -1 || side(c.priority)) && [c.industry, c.manpower, c.resources, c.supply, c.morale, c.org, c.defeat, c.research].every(v => int(v, 10000)) &&
              Array.isArray(c.queue) && c.queue.length <= 12 && c.queue.every(q => int(q.unit, 5) && int(q.left) && int(q.total) && q.left <= q.total)))
              return null;
          if (!Array.isArray(g.history) || !g.history.length || g.history.length > 512 ||
              !g.history.every((h, i) => int(h.day, g.day) && map(h.owner) &&
                  (h.lords === undefined || !sprint && Array.isArray(h.lords) && h.lords.length === nations.length &&
                      h.lords.every((n, j) => n === -1 || side(n) && n !== j && h.lords[n] === -1)) && (!i || g.history[i - 1].day <= h.day)))
              return null;
          if (!Array.isArray(g.log) || g.log.length > 1000 || !g.log.every(l => int(l.day) && typeof l.text === 'string' && l.text.length < 1024 && (l.cell == null || cell(l.cell))))
              return null;
          if (!Array.isArray(g.wars) || g.wars.length > 276 || !g.wars.every(w => pair(w) && int(w.since) && int(w.planA, 3) && int(w.planB, 3) &&
              [w.initiative, w.counterBy].every(i => i == null || i === w.a || i === w.b) &&
              [w.lastChange, w.heldA, w.heldB, w.until].every(i => i == null || int(i)) &&
              (w.pushes == null || Array.isArray(w.pushes) && w.pushes.length <= 100 && w.pushes.every(p => side(p.id) && cell(p.target) && int(p.date) && Number.isFinite(p.value) && p.value >= 0 && p.value <= 1))))
              return null;
          if (g.truces != null && (!Array.isArray(g.truces) || !g.truces.every(t => pair(t) && int(t.until))))
              return null;
          if (g.orders != null && (!record(g.orders) || !Object.entries(g.orders).every(([k, o]) => ref(k) && int(o.tactic, 4) &&
              Array.isArray(o.points) && o.points.length <= 6 && o.points.every(cell) && (o.origin == null || cell(o.origin)))))
              return null;
          if (g.godUsed != null && (sprint || g.godUsed !== true))
              return null;
          const validTreaty = (t) => record(t) && int(t.trust, 100) && (t.ally == null || typeof t.ally === 'boolean') &&
              [t.aid, t.contact, t.pact].every(v => v == null || int(v)) && (!t.trade || int(t.trade.mode, 1) && int(t.trade.next) && int(t.trade.left, 3));
          if (g.treaties != null && (!record(g.treaties) || !Object.entries(g.treaties).every(([k, t]) => ref(k) && validTreaty(t))))
              return null;
          if (g.inactiveTreaties != null) {
              const pairs = new Set();
              if (!g.godUsed || !Array.isArray(g.inactiveTreaties) || g.inactiveTreaties.length > nations.length ** 2 / 2)
                  return null;
              for (const x of g.inactiveTreaties) {
                  if (!pair(x) || x.a === g.player || x.b === g.player || !g.countries[x.a].alive || !g.countries[x.b].alive || !validTreaty(x.t))
                      return null;
                  const key = Math.min(x.a, x.b) * nations.length + Math.max(x.a, x.b);
                  if (pairs.has(key))
                      return null;
                  pairs.add(key);
              }
          }
          const d = g.guard, l = g.lastStand;
          if (d != null && (!int(d.scope, 2) || typeof d.coast !== 'boolean' || d.landUnits != null && !six(d.landUnits) || d.coastUnits != null && !six(d.coastUnits)))
              return null;
          if (g.inactiveIncidents != null && (!g.godUsed || !record(g.inactiveIncidents) || Object.keys(g.inactiveIncidents).some(k => !ref(k) || Number(k) === g.player)))
              return null;
          for (const s of [g.incidents, ...Object.values((_e = g.inactiveIncidents) !== null && _e !== void 0 ? _e : {})])
              if (s != null && (!record(s.seen) || !Object.values(s.seen).every(day => int(day)) || s.last != null && !int(s.last) ||
                  s.pending && (!incidentIds.includes(s.pending.id) || s.pending.rival != null && !side(s.pending.rival) || s.pending.cell != null && !cell(s.pending.cell)) ||
                  s.trial && (!['tracks', 'runway'].includes(s.trial.id) || !int(s.trial.day))))
                  return null;
          if (l != null && (!side(l.captor) || ![l.total, l.remaining, l.org, l.supply, l.fronts].every(n => int(n))))
              return null;
          if (!Array.isArray(g.battles) || g.battles.length > cells || !g.battles.every(b => side(b.attacker) && side(b.defender) && cell(b.from) && cell(b.to) &&
              Number.isFinite(b.progress) && b.progress >= 0 && b.progress <= 1))
              return null;
          if (g.version != null && ![1, 2].includes(g.version) || g.watching != null)
              return null;
          if (g.names != null && (!Array.isArray(g.names) || g.names.length > 48 || g.names.some(v => typeof v !== 'string' || !v.trim() || Array.from(v).length > 16 || /[<>&"'\u0000-\u001f]/.test(v)) || new Set(g.names).size !== g.names.length))
              return null;
          const used = new Set();
          for (const w of g.wars) {
              if (w.tag != null) {
                  if (!int(w.tag) || !((_f = g.names) === null || _f === void 0 ? void 0 : _f[w.tag]) || used.has(w.tag) || w.a !== g.player && w.b !== g.player)
                      return null;
                  used.add(w.tag);
              }
              if (w.airWar != null && (sprint || w.airWar !== true || w.a !== g.player && !g.godUsed))
                  return null;
              if (w.calledBy != null && (sprint || !side(w.calledBy) || w.calledBy === w.a || w.calledBy === w.b))
                  return null;
          }
          for (const [k, o] of Object.entries((_g = g.orders) !== null && _g !== void 0 ? _g : {})) {
              if (o.tasks == null)
                  continue;
              if (sprint || !Array.isArray(o.tasks) || o.tasks.length > 3 || o.tasks.some(t => !int(t.plan, 3) || typeof t.sea !== 'boolean' ||
                  !Array.isArray(t.path) || !t.path.every(cell) || !validTask(world, g, Number(k), t)))
                  return null;
          }
          if (g.policyNotice != null && (sprint || g.delegated || !nodes(g.player).some(v => v.id === g.policyNotice) ||
              !complete(g.countries[g.player], g.day, g.policyNotice)))
              return null;
          const flags = [g.delegated, g.assisted, g.continued, g.lastChoice];
          if (flags.some(v => v != null && typeof v !== 'boolean') || g.hegemony != null && !int(g.hegemony, g.day))
              return null;
          if (sprint && (flags.some(Boolean) || g.pacts || g.prisoners || g.hegemony != null || g.end === 'hegemony'))
              return null;
          for (const [i, c] of g.countries.entries()) {
              if (c.program !== undefined && (sprint || i !== g.player && !g.godUsed || !validProgram(c, g.day, i)))
                  return null;
              if (sprint && (c.agenda || c.subject || c.raid != null || c.damage || c.sortie))
                  return null;
              const a = c.agenda, r = c.sortie, s = c.subject;
              if (a && (!int(a.route, 1) || !int(a.since, g.day) || a.choice != null && !int(a.choice, 1) ||
                  a.effect !== (a.choice == null ? undefined : chapters[i][a.route ? 3 : 2][a.choice ? 3 : 2])))
                  return null;
              if (s && (!c.alive || !int(s.since, g.day) || !side(s.lord) || i === g.player || !g.countries[s.lord].alive || g.countries[s.lord].subject))
                  return null;
              if (c.damage != null && !int(c.damage, 180) || c.raid != null && (!side(c.raid) || !g.wars.some(w => w.a === i && w.b === c.raid || w.b === i && w.a === c.raid)))
                  return null;
              if (r && (r.target !== c.raid || !side(r.target) || r.day !== g.day || !int(r.count, 8) || !int(r.hits, 10)))
                  return null;
          }
          if (g.pacts != null && (!Array.isArray(g.pacts) || g.pacts.length > 96 || g.pacts.some(x => !side(x.from) || !side(x.to) || x.from === x.to || !['builders', 'subsidy', 'trade'].includes(x.kind) || !int(x.next) || !int(x.until) || !int(x.amount, 12))))
              return null;
          if (g.prisoners != null && (!record(g.prisoners) || Object.entries(g.prisoners).some(([k, v]) => !int(Number(k), nations.length ** 2 - 1) || !six(v))))
              return null;
          g.version = 2;
          resumeGame(g, world);
          refreshFronts(world, g);
          return g;
      }
      catch {
          return null;
      }
  }
  const gameKey = 'steel-tide:world-1810:v1';
  const sprintKey = 'steel-tide:hundred:v1';
  const bestKey = 'steel-tide:hundred-best:v1';
  // Keep the last observed string. An older tab must not replace a newer save
  // when it becomes hidden. A blocked browser still permits in-session play.
  function slot(world, sprint = false) {
      const key = sprint ? sprintKey : gameKey;
      let raw = null;
      try {
          raw = localStorage.getItem(key);
      }
      catch { }
      const initial = raw === null ? null : decodeGame(raw, world, sprint);
      return {
          game: initial, invalid: raw !== null && !initial,
          write(game) {
              if (!!game.sprint !== sprint)
                  throw Error('Wrong campaign slot');
              this.game = game;
              try {
                  if (localStorage.getItem(key) !== raw)
                      return 'conflict';
                  const next = JSON.stringify(game);
                  if (next.length > 3000000)
                      return 'blocked';
                  if (next !== raw)
                      localStorage.setItem(key, next);
                  raw = next;
                  this.invalid = false;
                  return 'saved';
              }
              catch {
                  return 'blocked';
              }
          }
      };
  }

  const thresholds = [170, 198, 220];
  const medals = ['铜章', '银章', '金章'];
  function hundred(world) {
      const g = createGame(world, 0, 14100, 0);
      g.sprint = true;
      g.countries[0].focus = 4;
      g.autoTrain = true;
      train(g, -1, 6);
      return g;
  }
  const held = (g, owners = g.owner) => owners.reduce((n, id) => n + Number(id === g.player), 0);
  const tier = (count) => thresholds.filter(min => count >= min).length;
  function nextMark(count) {
      const step = tier(count);
      return step < 3 ? '距' + medals[step] + ' ' + (thresholds[step] - count) + ' 区' : '已达金章线';
  }
  function markers(count) {
      return '<div class="marks">' + thresholds.map((min, i) => '<div class="mark ' + (count >= min ? 'earned' : '') + '"><i aria-hidden="true">★</i>' + medals[i] + ' <strong>' + min + '</strong></div>').join('') + '</div>';
  }
  // Plot snapshots proportionally to elapsed days. Older frames in a long
  // campaign are deliberately sparse. Include the real final state on old saves.
  function trace(g) {
      var _a;
      const data = g.history.filter(f => f.day < g.day).map(f => [f.day, held(g, f.owner)]);
      data.push([g.day, held(g)]);
      const base = data[0][1], last = data[data.length - 1][1];
      const peak = Math.max(...data.map(d => d[1]), (_a = g.peak) !== null && _a !== void 0 ? _a : 0);
      const low = Math.min(...data.map(d => d[1]));
      const span = Math.max(4, peak - low);
      const path = data.map(([day, n], i) => (i ? 'L' : 'M') + Math.round(340 * day / Math.max(1, g.day)) + ' ' + (48 - Math.round(42 * (n - low) / span))).join(' ');
      return '<div class="trajectory"><div><b>控制区变化</b><span>开局 ' + base + '　峰值 ' + peak + '　终局 ' + last + '</span></div>' +
          '<svg viewBox="0 0 340 52" preserveAspectRatio="none" aria-hidden="true"><path d="' + path + ' L340 52H0Z" fill="#efb35822"/><path d="' + path + '" stroke="#ffca71" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg></div>';
  }
  function sprintCard(g, best, record) {
      const count = held(g), stars = tier(count);
      const title = g.end === 'loss' ? '防线失守' : stars ? medals[stars - 1] + '达成' : '再试一次';
      const tip = stars === 3 ? '已达金章线，下一局能再多拿几区？' : nextMark(count) + '。' +
          (count < 198 ? '先集中兵力打通一条战线，记得持续补员。' : '首战结束后，尽快选定下一目标。');
      return '<section class="sprintCard"><div class="banner">百日挑战 · 新兵<span>龙国 · 第 ' + g.day + ' 日</span></div>' +
          '<div class="total"><div><b>' + count + '</b> 区</div><strong>' + title + '</strong></div>' + markers(count) +
          trace(g) + '<div class="personal">' + (record ? '刷新纪录　·　' : '') + '本机最佳 ' + best + ' 区</div>' +
          '<small>' + (stars && g.end !== 'loss' ? '百日旗未落，来日更可期。' : '架空推演 · 仅示战况') + '</small></section><p>' + tip + '</p>';
  }
  function briefing(best) {
      return '<section class="challengeBrief"><div class="banner">龙国　/　新兵<span>固定开局 · 独立存档</span></div>' +
          '<h2>' + SPRINT_DAYS + ' 天，能拿下 220 区吗？</h2><p>从 146 区出发。第 100 日按控制区数授章，要守到最后一天。</p>' +
          markers(0) + '<p>科研与持续扩军已开启，首批 6 支正在排队。选「出击」以 4 倍速向稻穗联邦集中突破，或先自行部署。</p>' +
          '<strong>' + (best ? '本机最佳 ' + best + ' 区' : '首次挑战') + '　·　不影响十年存档</strong></section>';
  }

  const shares = [627727,160892,165838,348468,182973,500227,394611,245620,469895,618220,543697,457879,548644,310162,178112,310090,277988,562446,666745,636417,595720,457073,373700,627606,635758,716924,403195,645984,548648,382944,382294,710598,629435,552905,465087,356395,553580,473065,491257,425435,459726,774951,437605,644939,613332,601537,291365,709898,476618,712875,285081,655122,524525,390313,672849,647679,185051,656768,682966,260966,701652,398584,601843,259194,537654,586078,461102,595227,767101,729165,488727,505579,287492,513196,806120,332750,650385,144599,374022,602521,265261,668905,163336,627882,584247,590909,486829,707224,645571,650897,684845,661940,359957,436676,582003,685415,325916,473542,480895,629292,547898,533602,606616,645294,545401,587203,539672,276421,388671,529397,540959,473679,606737,554298,412730,350838,419086,543124,407046,563346,645071,382018,490975,249620,376294,276762,476845,562292,446719,549627,445447,474498,501256,462227,206495,430282,452951,526519,362170,409292,128810,453995,437299,130548,281297,317434,899975,609174,660921,402541,321996,399945,1045992,903262,281518,620489,606018,846289,1061281,781705,583392,1018467,798182,943350,439598,266198,444686,668639,629256,937639,948494,603165,696419,732114,401580,677856,758430,1086866,705146,649777,1028312,394853,932763,1013002,1119730,984359,580857,872961,1081727,1004137,786608,1079460,669132,687553,832667,413016,207580,576600,805694,313958,937739,849515,863118,894985,725484,535625,617459,293773,795276,731717,741081,615531,738105,829266,773865,651624,812019,673842,806674,321460,584040,687466,695339,634640,626648,563695,599368,543065,159010,630657,203050,345602,212800,180962,115827,139271,51355,504284,516427,608436,380266,338060,694607,226399,303648,493405,486949,526781,126346,481596,248933,244189,138296,311707,503924,512034,233484,362742,278166,449698,247647,174630,951467,417580,555346,728272,371742,407543,1107094,655675,731598,784218,649782,593899,573243,1197689,835080,308027,1236791,215608,1120403,1139226,1078500,1024182,690239,1141503,1671977,963253,819898,622238,1110628,774957,836119,952070,963226,1696520,1112808,1650662,1442756,318376,1231875,382708,1191351,1168065,1223559,923611,1098660,1315997,1158277,819613,1049005,581687,799046,973774,894278,338225,554028,1129229,469003,884346,888586,957005,679162,902853,1406405,1328920,990130,652271,767949,1088566,527487,1544970,1335093,1751784,598147,323251,1515024,1530601,1394356,602869,306088,1071498,2111079,1363281,1335114,1927064,837799,552720,935490,1537517,766890,1322444,737249,373009,816310,931228,523850,1102979,1058981,1465994,888283,858894,944180,1364508,850866,1227441,570078,905092,923158,805282,1108708,607008,543250,1230859,1361256,943236,1106499,1186674,686607,897311,1233560,1200616,1233859,1045865,993451,1006690,281096,802563,608227,1214039,1085219,1239813,1069292,648997,820214,853727,692893,1330603,722613,1055159,893172,1316118,253065,1238543,1395393,514646,995012,873688,455012,1172530,633204,783223,994410,818666,907122,1104057,884288,453502,810198,439259,520409,787126,309329,513526,584747,701925,1160477,449098,304153,382244,690791,496185,1113905,968133,1123142,596325,860170,1218150,909326,1014721,667665,251918,202238,405710,251473,210087,573036,250803,236828,270883,172655,32588,104345,122967,99557,94545,109377,86832,203595,28911,64397,122429,114196,105649,188773,152753,165764,148495,177473,117714,160780,124175,74154,178044,150626,83482,140104,173687,91473,93585,157443,92567,61033,128542,149449,127150,94349,102740,142756,65213,71484,113924,119008,129074,39740,36416,52546,84290,64752,117400,101959,69190,97897,66750,10654,64151,48341,67176,72782,115555,118903,94020,81786,93367,38290,98407,76346,91123,18273,60821,86550,58977,42989,38601,95845,34020,94246,103465,70558,72613,72541,111236,113054,85052,149659,106451,82132,28500,106733,144536,48094,113725,123097,125903,130688,122619,109540,48351,120595,134930,153703,118555,92937,103173,62023,101760,124982,65464,55851,127118,119851,109827,99697,90384,79082,103999,115030,100776,48640,89906,96431,77485,22422,56248,64498,124940,54796,113666,195795,118513,39459,165892,153382,125194,213989,98904,125600,40534,157924,139419,67433,110286,69557,118468,42809,119818,120378,268740,167973,73122,104262,105672,136646,165365,104558,57657,42081,117144,136759,112478,120927,86029,86168,53222,493107,222908,230077,406555,388317,357224,138568,489373,618834,180956,191626,224305,447103,407632,498570,203569,297095,469235,479663,291326,457666,333043,251753,524414,516116,449877,327833,263769,520295,480237,67956,450764,600669,596444,493981,437185,240049,556647,447672,416811,441922,570576,596056,486639,313005,222867,321542,379294,537876,231964,358321,478217,472058,446206,397747,514802,391031,512666,423947,457374,511241,433609,435133,401498,418303,216302,248600,159638,350451,326916,414722,212373,415779,354735,356972,188946,427986,332181,262697,308372,372500,159331,337501,326414,399322,109875,103211,105616,80467,157413,118912,111226,193468,51802,195920,181022,72402,124939,118823,114719,126904,212653,82113,76093,137908,180610,120289,143932,234145,94685,192257,275814,115717,106463,200968,183865,160248,207431,103224,96127,143625,117029,87396,171116,91176,114397,40493,55060,82637,113573,127947,66915,104763,75223,174132,34069,81615,35150,85247,98208,68086,111826,91388,94767,63279,127027,111503,119441,104912,154345,137313,128898,92604,167374,114852,168821,119374,131652,136887,82203,100868,136291,61902,102585,109919,58872,61762,111957,82052,62069,109162,91580,94844,95166,95776,106110,94824,245487,33055,228056,145707,181474,150652,204808,101522,131064,283675,265447,224872,207408,161506,162010,250892,225139,120223,180183,179513,298121,113471,69024,278308,165667,148736,302629,212974,147426,199190,249594,105790,192346,75088,239343,221415,170960,166611,65843,278455,219379,73057,202326,98345,174489,123760,61056,99406,138158,125765,93438,131357,71243,38368,24494,83342,76702,38670,24110,51442,161190,84407,51404,223218,89048,64732,109778,109558,80469,176588,135073,69410,300329,194639,204164,264922,302994,254121,134556,181767,148075,214742,220555,110044,76834,123691,282768,290764,110726,267222,314361,266931,102037,172279,327066,229025,226114,266915,287840,204338,312906,112267,153962,196643,279893,164547,221997,157681,116900,226102,231041,95858,105413,227615,208232,218265,191976,165191,218913,78866,122441,95956,190973,116613,180658,117878,468276,224069,108101,272369,743554,643936,389271,905190,334790,496280,624548,437262,795363,661137,417145,374169,771242,302167,421237,597403,670372,572048,689267,549671,404802,717767,312468,594081,772537,675399,763758,488281,629547,423915,569240,600367,321735,580939,481025,634476,686774,836447,639760,326781,386582,742799,704545,812025,389035,902669,509187,642189,561446,512248,476551,620601,284556,382764,485115,453129,789679,786486,289902,845799,515126,44952,400640,480275,430591,380030,406349,555919,605901,540956,276841,465164,270803,568390,397000,455815,608781,616822,484911,528465,536320,610837,425667,568471,520081,584369,549380,525820,518551,188094,578399,520993,208068,138393,191811,457272,345505,173739,393789,115047,170011,276036,179465,382035,433604,207878,263245,138294,250211,359813,455379,267985,277316,304846,276703,131013,169994,357442,171385,214497,232909,340467,410931,396943,252475,226147,259851,441158,371747,337568,297834,278309,315190,377983,379063,307210,246301,312015,171764,251862,265083,185564,138394,238568,269412,376293,163180,414872,317953,178437,160103,415586,444308,452620,463703,218902,321037,353337,397091,338274,346924,379694,161205,150721,354859,386470,458887,276771,437853,310753,178461,405658,363613,248431,389207,304254,374789,479322,361110,215073,290828,282010,534929,283788,158298,330599,353706,178176,224843,353971,248750,375969,249319,277653,273590,526239,283423,324875,421781,256375,288078,490511,536981,689446,848640,640335,752487,486504,1337590,679800,1115353,1182857,780510,1379349,722092,1173975,1014006,1333073,1197913,1483690,859058,1079494,698354,1312970,764451,1288609,1633617,1244131,675177,479744,1233416,829799,1521556,1182739,848474,1206583,1424498,1267708,1119771,1071248,794280,554476,1284955,1188468,1207123,1175078,1080979,969109,1095206,1108906,821192,979114,917778,409003,1131592,475924,902121,1102760,978326,1041394,788557,716482,1190921,485964,220656,435559,696403,316594,499648,2517968,490537,956163,499785,815224,579000,567019,809324,2213146,1334696,833284,1525419,1432711,990230,887181,680049,602010,1679637,961595,1784354,1143152,1134537,1661154,255951,1778762,656211,830664,1095178,1071245,1049576,1708590,1318338,1440869,1788962,1596225,1346330,2189348,405239,850486,1630272,1248070,1366251,1106220,1180336,1425104,1399077,1249203,705850,690167,710004,681566,1006163,698946,174964,737389,406410,849805,82123,683260,262918,529031,726871,799635,459198,370111,639867,397493,702907,435025,252638,314188,753698,180896,185378,648749,953538,508708,241590,684157,40578,830559,630548,782226,638233,494155,313131,369952,743811,932136,578991,606501,50756,55479,298537,252474,223119,329595,330814,756968,264802,1293563,350846,354693,169337,243337,78711,676802,557397,823597,262114,367874,236705,201336,203573,443949,414015,353668,172638,222914,99313,328805,516813,271245,516569,572071,575895,80045,238345,589217,302357,519380,351876,218989,403035,431792,474285,254441,600459,412361,637039,562185,273015,257892,469840,410348,316606,473162,338258,301946,544839,292189,296807,181428,375428,168263,220186,444528,170949,461000,415178,381656,171745,238229,364402,375500,183528,356610,76173,202005,278791,201053,847755,834920,208642,460647,1126449,345836,388683,1024553,271470,1018799,735394,532739,743253,795554,1203112,662305,340001,731053,1083144,665231,980100,1165771,955161,996593,437914,845434,1071608,485422,633486,389106,963170,582370,993232,398813,908094,1043413,946410,446777,707246,431186,1342743,929244,1402718,989760,975311,646209,567537,1195522,855376,928476,871046,946381,1279073,1176129,1136750,1116247,913413,1049433,978810,810417,1124325,1117980,906838,983578,770723,874137,475397,794903,989608,813695,935074,824984,547460,1014413,503957,695846,940385,1090030,731239,853190,882404,551285,1021748,894573,863627,471863,715142,851579,786359,707474,679440,839081,149113,804542,823761,619859,734364,572830,709901,656214,522580,869605,802130,606404,575511,373858,362884,368108,1118306,655204,429691,832080,874876,318436,416264,972387,172109,1112826,346416,318820,325742,306777,630789,712753,793235,873750,794342,684577,499354,640580,877690,601570,785201,758694,794426,1052217,542603,863086,1244692,863457,1040602,571841,328682,521522,687666,885064,427216,410949,901151,963711,781787,694845,457991,664892,522087,301357,707394,599805,431172,658809,688745,366222,688407,222999,616593,641542,799582,744549,669204,659792,729154,484086,330981,619050,561859,405577,497614,660843,725779,654638,274910,333632,199837,775444,350463,944180,254514,780959,617620,580044,374542,464840,652905,1013163,585553,252657,946825,974912,435690,529879,837918,552182,931414,464663,799885,347533,653938,864877,738189,756467,400403,762706,815708,520627,1308838,1085427,455752,933066,1217619,737913,231261,883903,1035141,464342,733534,825507,877179,656793,513116,743623,893198,484897,635793,667758,556950,823511,751867,781537,880536,797149,427552,729451,834143,735495,810179,532383,794026,735180,759860,543881,752537,604779,747667,600048,506595,353393,582387,898217,626035,624986,1105167,634990,341577,1475447,1117286,682777,1392344,1087262,879902,586742,477412,1025431,1391502,558610,1028800,966186,1317239,1301925,544876,1252338,975609,873636,1229282,1253548,473235,950848,668350,501486,1313628,764598,1461166,592147,1326741,718546,614962,807365,905553,1134363,1074469,1071369,755786,1141110,887844,1234634,1040291,575366,932637,1065670,1095782,1007963,1008742,925821,916130,701244,872588,480089,961918,1090375,987794,457535,813543,866507,881735,456922,450136,876564,554738,554313,523263,441669,634007,1004883,850014,379032,1008674,1020827,331181,781722,545941,462805,1058231,754585,781174,993223,738605,905587,363177,400595,1048793,743939,838463,863508,1004283,729416,448870,1090492,348009,1031561,952024,1056080,789560,913414,670614,612549,957294,947038,878609,355438,862388,409839,715867,747599,705310,794114,207608,627417,586356,669984,619257,659754,430793,648112,601883,510379,683878,451553,455698,583021,1158647,900507,397298,1138687,1045168,1479682,915856,695183,1426780,1684950,712934,1499255,831303,1306062,896602,1324220,1176192,886215,1458724,1246125,786940,1088180,1703948,693514,1426693,1384125,767128,1363759,1696047,1317891,1429903,690404,1185628,1418603,1321407,1477313,1162104,1287696,1122142,1199212,1077156,1234284,921490,662433,1000412,978937,1486999,1069003,1186713,555948,671150,1169328,1058539,998202,1003713,1319603,489653,1058604,662332,266167,734397];
  const metrics = [
      ['战力', 'war', '综合兵种、科技、补给、士气和组织度'],
      ['区数', 'grid', '按当前控制区数排列，区块大小不等'],
      ['部队', 'units', '六类现役部队总数，不含训练队列'],
      ['工业', 'industry', '工业值越高，新兵训练所需时间越短'],
      ['面积', 'globe', '游戏陆地占比，变化以百分点计']
  ];
  // Use the same rounded score and competition ranking in the HUD and the sheet.
  // A tie at the top produces ranks 1, 1, 3 irrespective of the nation IDs.
  function powerRank(g) {
      if (!g.countries[g.player].alive)
          return 0;
      const mine = power(g, g.player);
      return 1 + g.countries.filter((c, i) => c.alive && power(g, i) > mine).length;
  }
  function scores$1(g, tab) {
      if (tab === 4) {
          const area = g.countries.map(() => 0);
          g.owner.forEach((id, cell) => area[id] += shares[cell]);
          return area.map(n => Math.round(n / 100000));
      }
      if (tab === 1) {
          const held = g.countries.map(() => 0);
          for (const id of g.owner)
              held[id]++;
          return held;
      }
      return g.countries.map((c, i) => tab === 2 ? c.troops.reduce((sum, v) => sum + v, 0) :
          tab === 3 ? c.industry : power(g, i));
  }
  // Compute opening totals once using the simulation itself. No extra state in saves.
  const openings = new WeakMap();
  function opening(world) {
      let values = openings.get(world);
      if (!values) {
          const initial = createGame(world, 0, 1);
          values = metrics.map((_, i) => scores$1(initial, i));
          openings.set(world, values);
      }
      return values;
  }
  function ranking(g, world, tab) {
      if (!Number.isInteger(tab) || !metrics[tab])
          tab = 0;
      const [label, , description] = metrics[tab], player = g.player;
      const values = scores$1(g, tab), base = opening(world)[tab];
      const alive = g.countries.map((_, i) => i).filter(i => g.countries[i].alive)
          .sort((a, b) => values[b] - values[a] || a - b);
      const retired = g.countries.map((_, i) => i).filter(i => !g.countries[i].alive);
      const maximum = values[alive[0]] || 0;
      const marker = (id) => '<span class="seal" style="--c:' + nations[id].color + '">' + herald(id, 32) + '</span>';
      const action = (id) => id === player ? 'country' : 'ops:' + id;
      const tabs = metrics.map(([name, glyph], i) => `<button data-act="rankTab:${i}" aria-pressed="${tab === i}">${icon(glyph, 17)}${name}</button>`).join('');
      const rank = alive.findIndex(i => values[i] === values[player]) + 1;
      const tied = alive.filter(i => values[i] === values[player]).length > 1;
      const format = (n) => tab === 4 ? (n / 100).toFixed(2) : String(n);
      const gapText = (n) => tab === 4 ? format(n) + ' 个百分点' : format(n);
      const gap = rank > 1 ? '距上一名 ' + gapText(values[alive[rank - 2]] - values[player]) :
          tied ? '并列领先' : alive.length > 1 ? '领先第二名 ' + gapText(maximum - values[alive[1]]) : '唯一在场势力';
      const summary = g.countries[player].alive ?
          `<div class="wrMine">${marker(player)}<span>我方 · ${nations[player].name}</span>
      <strong>${tied ? '并列' : ''}第 ${rank} 名</strong><span>${gap}</span></div>` : '';
      const rows = alive.map(i => {
          const value = values[i], delta = value - base[i];
          const place = alive.findIndex(id => values[id] === value) + 1;
          const change = delta > 0 ? '+' + format(delta) : delta < 0 ? format(delta) : '—';
          return `<button class="wrRow${i === player ? ' wrSelf' : ''}" data-act="${action(i)}">
      <b class="wrPlace" data-place="${place}">${place}</b>${marker(i)}
      <span class="wrName">${nations[i].name}<span class="wrTrack">
        <i style="width:${100 * value / Math.max(1, maximum)}%;--c:${nations[i].color}"></i></span></span>
      <b>${format(value)}</b><span class="wrDelta${delta > 0 ? ' wrUp' : delta < 0 ? ' wrDown' : ''}">${change}</span>${icon('next', 13)}
    </button>`;
      }).join('');
      const out = retired.length ? '<div class="wrRetired">已退出推演 · ' + retired.length + '</div>' +
          retired.map(i => `<button class="wrRow" data-act="${action(i)}"><span>—</span>${marker(i)}<span class="wrName">${nations[i].name}</span><span class="wrOut">已退出</span></button>`).join('') : '';
      return `<div class="wrBoard${tab === 4 ? ' wrArea' : ''}">
    <div class="wrTabs" role="group" aria-label="排名指标">${tabs}</div>
    ${summary}<div class="wrInfo">${description}</div>
    <div class="wrHead"><span>排名</span><span>势力 · ${alive.length}</span>
      <span>${tab === 1 ? '控制区' : tab === 2 ? '部队数' : tab === 4 ? '占比 %' : label}</span><span>较开局</span></div>
    ${rows}${out}</div>`;
  }

  // Re-establish a defeated government only in its own homeland. A preview
  // is never trusted as an order. Recheck the capital and ownership on commit.
  function restoration(world, g, i, capitalOnly = false) {
      var _a, _b, _c;
      const p = g.player, src = world.cells.filter(c => c.home === i);
      const cap = (_b = (_a = src.find(c => c.capital)) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : -1;
      const controlled = src.filter(c => g.owner[c.id] === p);
      const cells = controlled.filter(c => !capitalOnly || c.id === cap).map(c => c.id);
      const error = g.sprint || g.end || g.watching || g.delegated || !g.countries[p].alive || g.countries[p].subject ? '当前无法扶植傀儡国' :
          i === p || !g.countries[i] || cap < 0 ? '不可选择该势力' : g.countries[i].alive ? '该国仍在，需通过战时和谈建立傀儡国' :
              ((_c = g.guard) === null || _c === void 0 ? void 0 : _c.homeOnly) ? '请先关闭守土止步' : g.owner[cap] !== p ? '须控制原首都 · 现由' + nameOf(g.owner[cap]) + '控制' : '';
      const fraction = cells.length / Math.max(1, src.length);
      return { error, cells, cap, controlled: controlled.length, total: src.length,
          infantry: 1 + Math.floor(5 * fraction), industry: 8 + Math.floor(26 * fraction), manpower: 8 + Math.floor(20 * fraction) };
  }
  function restoreSubject(world, g, i, capitalOnly) {
      const v = restoration(world, g, i, capitalOnly);
      if (v.error)
          return v.error;
      // Old fleets, training orders, pacts and stockpiles are not resurrected.
      g.countries[i] = {
          alive: true, subject: { lord: g.player, since: g.day }, industry: v.industry, resources: 12, manpower: v.manpower,
          tech: Math.min(nations[i].tech, g.countries[g.player].tech), troops: [v.infantry, 0, 0, 0, 0, 0],
          morale: 65, org: 60, supply: 62, priority: -1, focus: 0, queue: [], replacements: [0, 0, 0, 0, 0, 0], research: 0, defeat: 0
      };
      if (g.treaties)
          delete g.treaties[i];
      if (g.orders)
          delete g.orders[i];
      for (const k of v.cells)
          g.owner[k] = i;
      log(g, '扶植' + nameOf(i) + '为傀儡国，移交原首都及辖区共 ' + v.cells.length + ' 区');
      return '';
  }
  const button$2 = (act, title, detail, off = false) => '<button data-act="' + act + '" class="subjectLink" ' + (off ? 'disabled' : '') + '>' + icon('crown', 22) +
      '<span><b>' + title + '</b><small>' + detail + '</small></span>' + icon('next', 15) + '</button>';
  function subjectLink(world, g, i) {
      if (g.sprint || i === g.player || !g.countries[i])
          return '';
      const p = g.player, s = lord(g, i);
      if (!g.countries[i].alive) {
          const v = restoration(world, g, i);
          return button$2('restore:' + i, '扶植傀儡国 · ' + nameOf(i), v.error || '我方控制其本土 ' + v.controlled + ' / ' + v.total + ' 区 · 预览移交方案');
      }
      if (s === p)
          return button$2('talk:' + i, '管理傀儡国 · ' + nameOf(i), integrationBlock(g, p, i) || '已可和平整合');
      if (s != null)
          return button$2('subjects', '傀儡国 · ' + nameOf(s) + '的附属国', '查看我方傀儡和扶植条件');
      if (findWar(g, p, i))
          return button$2('impose:' + i, '建立傀儡国 · ' + nameOf(i), '谈判压力 ' + pressure(world, g, p, i).score + ' / 100 · 选择臣服和约');
      return button$2('subjects', '傀儡国 · 扶植条件', '' + nameOf(i) + '尚独立，交战时可谈判，灭国后可扶植');
  }
  function subjectEntrance(world, g) {
      const mine = subjects(g).length, available = world.cells.filter(c => c.capital && !g.countries[c.home].alive && g.owner[c.id] === g.player).length;
      return button$2('subjects', '傀儡国　' + mine + ' 国', available ? '已控制 ' + available + ' 个已灭国势力的首都 · 查看扶植方案' : '战时要求臣服，灭国后从占领区扶植');
  }
  function subjectHouse(world, g) {
      const p = g.player, mine = subjects(g);
      const fallen = world.cells.filter(c => c.capital && c.home !== p && !g.countries[c.home].alive)
          .sort((a, b) => Number(g.owner[b.id] === p) - Number(g.owner[a.id] === p));
      const wars = g.countries.flatMap((c, i) => c.alive && p !== i && findWar(g, p, i) && !c.subject ? [i] : []);
      const group = (name, list, empty) => '<h4>' + name + '　' + list.length + '</h4>' +
          (list.length ? list.map(i => subjectLink(world, g, i)).join('') : '<p>' + empty + '</p>');
      return '<div class="paper"><h3>直辖 ' + own(g, p) + ' 区　·　傀儡 ' + mine.reduce((n, i) => n + own(g, i), 0) + ' 区</h3>' +
          '<p>每 10 日按结余进贡。参战由你在作战计划中指定，臣服满 30 日且没有战事时可和平整合。</p></div>' +
          (mine.length ? group('直属傀儡国', mine, '') : '') +
          group('从占领区扶植', fallen.map(c => c.home), '暂无已灭国势力。控制其原首都后，可选择移交首都或我方控制的全部原属本土。') +
          group('战时要求臣服', wars, '与独立势力交战后可提出臣服和约。围困首都、夺取本土可提高压力。无赔付时，归还首都需 78 点，归还全部本土需 64 点。') +
          '<button class="secondary" data-act="diplomacy">返回外交列表</button>';
  }
  function restorationView(world, g, i, capitalOnly) {
      const v = restoration(world, g, i, capitalOnly), mine = own(g, g.player);
      const option = (cap, label, amount) => '<button class="dealPick ' + (cap === capitalOnly ? 'active' : '') + '" data-act="restoreMode:' + Number(cap) + '">' + label + '　' + amount + ' 区' + (cap === capitalOnly ? icon('ok', 16) : '') + '</button>';
      const late = g.day + 30 > DEADLINE;
      return '<div class="profile"><i class="theaterSeal" style="background:' + nations[i].color + '">' + herald(i, 29) + '</i><div><h3>' + nameOf(i) + '</h3>原属 ' + v.total + ' 区　我方控制 ' + v.controlled + ' 区</div></div>' +
          (v.error ? '<p>' + v.error + '。只能移交由我方直接控制的原属地区。</p>' :
              '<p>选择移交范围。原首都位置不变。' + (v.total > v.controlled ? '第三方控制的 ' + (v.total - v.controlled) + ' 区不受影响。' : '') + '</p>' +
                  option(false, '我方占领的全部本土', v.controlled) + (v.controlled > 1 ? option(true, '仅原首都', 1) : '') +
                  '<div class="paper"><h3>我方直辖　' + mine + ' → ' + (mine - v.cells.length) + ' 区</h3>' +
                  '<p>' + nameOf(i) + '将以 ' + v.infantry + ' 支步兵、' + v.industry + ' 工业、' + v.manpower + ' 人力和 12 资源重建，不继承旧军队。移交后失去接壤的战线可能结束。</p>' +
                  '<p>不自动参战。第 ' + (g.day + 10) + ' 日首次核算进贡。' + (late ? '本局剩余时间不足 30 日，无法再整合。' : '最早第 ' + (g.day + 30) + ' 日可和平整合。') + '</p></div>' +
                  '<button data-act="restoreConfirm" class="primary">确认扶植' + nameOf(i) + ' · 移交 ' + v.cells.length + ' 区</button>') +
          '<button class="secondary" data-act="subjects">返回傀儡国管理</button>';
  }

  const bounds = {
      industry: ['工业', 0, 180], manpower: ['人力', 0, 999], resources: ['资源', 0, 999],
      supply: ['补给', 18, 100], org: ['组织度', 18, 100], morale: ['士气', 18, 100]
  };
  const order$1 = (label, effects, trial) => ({ label, effects, trial });
  function dispatch(g, { id, rival }) {
      var _a, _b;
      const c = g.countries[g.player];
      const opponent = rival == null ? '对方' : (_b = (_a = nations[rival]) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : '对方';
      switch (id) {
          case 'works': return {
              category: '军工署', title: '车间的第三班',
              text: '老厂长把三张工单摊在桌上。仓里只剩一批合金，今晚的汽笛为哪条生产线响？',
              choices: [
                  order$1('改造履带车间', { industry: 5 }, 'tracks'),
                  order$1('试制新式机翼', { unit: [4, 1] }, 'runway'),
                  order$1('赶制火炮，直送部队', { unit: [2, 2] })
              ]
          };
          case 'tracks': return {
              category: '军工署 · 试车回电', title: '履带碾过试车场',
              text: '上次拨给车间的合金有了成果。样车拖着满载的炮架翻过陡坡，厂里等你拍板量产方案。',
              choices: [
                  order$1('加焊装甲板', { resources: -18, manpower: -4, unit: [1, 2] }),
                  order$1('改装步兵运输车', { resources: -8, unit: [3, 2] }),
                  order$1('组建牵引炮队', { unit: [2, 1], supply: 8 })
              ]
          };
          case 'runway': return {
              category: '军工署 · 试飞回电', title: '云层之上的信号',
              text: '新机翼经受住了俯冲，第一架样机安全落地。机组还没摘下风镜，就来询问下一项任务。',
              choices: [
                  order$1('增建飞行中队', { resources: -14, manpower: -3, unit: [4, 2] }),
                  order$1('派教官训练新机组', { unit: [4, 1], org: 10 }),
                  order$1('把生产线交给运输队', { supply: 16, resources: 12 })
              ]
          };
          case 'invasion': return {
              category: '前线急电', title: opponent + '发起进攻',
              text: '“这里是前沿观察所，能听到履带声了！”末班军列正等在岔道口。该把哪支预备队送上去？',
              choices: [
                  order$1('抽调装甲增援', { resources: -14, unit: [1, 3] }),
                  order$1('派步兵抢修阵地', { unit: [0, 3], org: 12 }),
                  order$1('优先送弹药和火炮', { supply: 18, unit: [2, 2] })
              ]
          };
          case 'centre': return {
              category: '指挥部 · 紧急', title: '最后一条专线',
              text: (c.defeat ? '指挥中心失守，本土已失过半。若局势不变，' + (10 - c.defeat) + ' 日后全线将崩溃。' :
                  '指挥中心告急！' + opponent + '的动向不断从前线传来。') + '值班员还守着电话，等你调动最后的预备队。',
              choices: [
                  order$1('抽调厂卫队驰援', { industry: -6, unit: [0, 6], org: 16 }),
                  order$1('启封机动预备队', { resources: -12, unit: [1, 3], supply: 12 }),
                  order$1('重建前线指挥所', { unit: [2, 2], morale: 20, org: 12 })
              ]
          };
          case 'supply': return {
              category: '军需处', title: '见底的油桶',
              text: '车队把最后一桶油倒进了牵引车。仓库还有一批封存物资，继续送往前线，还是先让工厂开工？',
              choices: [
                  order$1('满载油料直送前沿', { supply: 24, org: 6 }),
                  order$1('优先补足原料库存', { resources: 26 }),
                  order$1('交给运输营分配', { supply: 12, unit: [3, 1] })
              ]
          };
          case 'weather': return {
              category: '气象站', title: '看不清的路标',
              text: (g.weather === '大雾' ? '大雾盖住了山口，车队只能跟着前车的尾灯走。' : '雨水冲垮了路肩，轮胎在泥里空转。') + '工兵刚刚抢通一条便道，只够一队先过。',
              choices: [
                  order$1('让给前线补给车', { supply: 18, resources: 6 }),
                  order$1('先运野战炮', { unit: [2, 2], supply: -5 }),
                  order$1('轻装步兵先行', { unit: [0, 2], org: 8 })
              ]
          };
          case 'convoy': return {
              category: '港务处', title: '夜航信号',
              text: '通往' + opponent + '战线的船队将在入夜后起锚。码头上最后一个泊位留给谁？',
              choices: [
                  order$1('增派护航舰艇', { resources: -14, unit: [5, 2] }),
                  order$1('运送航空支援队', { unit: [4, 1], supply: 6 }),
                  order$1('装载燃料和备件', { supply: 16, resources: 10 })
              ]
          };
          case 'respite': return {
              category: '战地来信', title: '前线需要一夜好眠',
              text: '几支轮值部队已经连夜行军。炊事班在车站架起炉子，后方腾出了一趟专列。',
              choices: [
                  order$1('安排轮休，整顿队伍', { org: 22, morale: 10 }),
                  order$1('送来新编步兵接防', { unit: [0, 3], manpower: -8 }),
                  order$1('增派运输车接应', { unit: [3, 1], org: 9 })
              ]
          };
          case 'leave': return {
              category: '后方通讯', title: '营门外的长队',
              text: '难得没有战报催促，车站挤满了等候休假的官兵。参谋部提议借这段空档安排一次演训。',
              choices: [
                  order$1('组织机动演训', { unit: [3, 2], resources: -10 }),
                  order$1('批准探亲，补足新兵', { manpower: 18, morale: 8 }),
                  order$1('开放营地招募志愿队', { unit: [0, 2] })
              ]
          };
          case 'rail': return {
              category: '运输署', title: '零点货列',
              text: '调度员送来一张盖着红印的时刻表。零点有一条空出来的货运线，能多运一批设备。',
              choices: [
                  order$1('运送重型机床', { industry: 6 }),
                  order$1('补充钢材和燃料', { resources: 20, supply: 6 }),
                  order$1('接回修复的装甲车', { unit: [1, 1] })
              ]
          };
          case 'cadets': return {
              category: '军校电报', title: '新一届毕业生',
              text: '操场上已经排好了队列。校长发来电报，请你为这届学员签发第一份任命。',
              choices: [
                  order$1('充实基层军官队伍', { org: 12, unit: [0, 1] }),
                  order$1('组建炮兵测绘队', { unit: [2, 1], manpower: 6 }),
                  order$1('选拔飞行学员', { unit: [4, 1] })
              ]
          };
      }
  }
  // Display exactly what can be credited. Costs are never silently discounted.
  function evaluate(c, { label, effects, trial }) {
      const credits = {};
      const parts = [];
      let disabled;
      if (effects.unit)
          parts.push(units[effects.unit[0]] + ' +' + effects.unit[1]);
      for (const key of Object.keys(bounds)) {
          const delta = effects[key];
          if (!delta)
              continue;
          const [name, min, max] = bounds[key];
          if (c[key] + delta < min)
              disabled !== null && disabled !== void 0 ? disabled : (disabled = name + '不足');
          const amount = Math.min(delta, max - c[key]);
          if (!amount)
              continue;
          credits[key] = amount;
          parts.push(name + (amount > 0 ? ' +' : ' ') + amount);
      }
      if (trial)
          parts.push('约 32 日后' + (trial === 'tracks' ? '试车' : '试飞'));
      if (!parts.length)
          disabled = '已达上限';
      return { label, detail: parts.join(' · '), disabled, credits };
  }
  function pendingEvent(g) {
      var _a;
      const ref = (_a = g.incidents) === null || _a === void 0 ? void 0 : _a.pending;
      if (!ref || g.end || !g.countries[g.player].alive)
          return;
      const card = dispatch(g, ref);
      if (!card)
          return;
      const choices = card.choices.map(o => {
          const { label, detail, disabled } = evaluate(g.countries[g.player], o);
          return { label, detail, disabled };
      });
      return { ...card, id: ref.id, choices };
  }
  function resolveEvent(g, index) {
      var _a;
      const state = g.incidents, ref = state === null || state === void 0 ? void 0 : state.pending;
      if (!state || !ref || g.end || !Number.isInteger(index) || !g.countries[g.player].alive)
          return;
      const card = dispatch(g, ref), pick = card === null || card === void 0 ? void 0 : card.choices[index];
      if (!pick)
          return;
      const c = g.countries[g.player], result = evaluate(c, pick);
      if (result.disabled)
          return;
      for (const [key, value] of Object.entries(result.credits))
          c[key] += value;
      const unit = pick.effects.unit;
      if (unit)
          c.troops[unit[0]] += unit[1];
      if (pick.trial)
          state.trial = { id: pick.trial, day: g.day + 32 };
      else if (((_a = state.trial) === null || _a === void 0 ? void 0 : _a.id) === ref.id)
          delete state.trial;
      state.last = g.day;
      state.seen[ref.id] = g.day;
      delete state.pending;
      g.log.unshift({ day: g.day, text: card.title + ' · ' + pick.label + '（' + result.detail + '）', cell: ref.cell });
      if (g.log.length > 80)
          g.log.pop();
      return pick.label + ' · ' + result.detail;
  }
  // Called once after each simulated day. Crisis messages preempt scheduled
  // dispatches, but cannot consume the pending prototype or change the RNG stream.
  function checkEvent(world, g) {
      var _a, _b, _c, _d, _e, _f;
      const p = g.player, c = g.countries[p], day = g.day;
      if (g.end || !c.alive || ((_a = g.incidents) === null || _a === void 0 ? void 0 : _a.pending) || ((_b = g.incidents) === null || _b === void 0 ? void 0 : _b.last) === day)
          return;
      const s = (_c = g.incidents) !== null && _c !== void 0 ? _c : (g.incidents = { seen: {} });
      const ready = (id, gap = 90) => { var _a; return day - ((_a = s.seen[id]) !== null && _a !== void 0 ? _a : -Infinity) >= gap; };
      const interval = day - ((_d = s.last) !== null && _d !== void 0 ? _d : -Infinity);
      const wars = g.wars.filter(w => w.a === p || w.b === p);
      if (wars.length && ready('centre', 60)) {
          const cap = world.cells.find(x => x.capital && x.home === p);
          const threat = g.battles.find(b => b.defender === p && (b.to === cap.id || cap.adj.includes(b.to)));
          if (g.owner[cap.id] !== p || threat) {
              s.pending = { id: 'centre', cell: cap.id, rival: g.owner[cap.id] !== p ? g.owner[cap.id] : threat.attacker };
              return;
          }
      }
      if (interval >= 3 && ready('invasion', 28)) {
          const war = wars.find(w => w.b === p && day - w.since <= 5);
          if (war) {
              const contact = g.battles.find(b => b.attacker === war.a && b.defender === p);
              s.pending = { id: 'invasion', rival: war.a, cell: contact === null || contact === void 0 ? void 0 : contact.to };
              return;
          }
      }
      if (s.trial && day >= s.trial.day && interval >= 6) {
          s.pending = { id: s.trial.id };
          return;
      }
      // Long campaigns keep the emergency channel open but space out routine decisions.
      if (day < 10 || interval < (day <= 300 ? 32 : day <= 730 ? 63 : 115))
          return;
      if (s.seen.works == null) {
          s.pending = { id: 'works' };
          return;
      }
      if ((c.supply < 62 || c.resources < 15) && ready('supply')) {
          s.pending = { id: 'supply' };
          return;
      }
      if (wars.length) {
          if (c.org < 62 && ready('respite')) {
              s.pending = { id: 'respite' };
              return;
          }
          const sailing = g.battles.find(b => (b.attacker === p || b.defender === p) && world.cells[b.from].sea.includes(b.to));
          if (sailing && ready('convoy')) {
              s.pending = { id: 'convoy', rival: sailing.attacker === p ? sailing.defender : sailing.attacker, cell: sailing.to };
              return;
          }
          if (g.weather !== '晴朗' && ready('weather')) {
              s.pending = { id: 'weather' };
              return;
          }
      }
      // Late-game dispatch intervals exceed every routine cooldown. Rotate
      // the least recently seen eligible card instead of repeating leave forever.
      let next;
      for (const id of ['leave', 'rail', 'cadets']) {
          if ((id === 'leave' && wars.length) || !ready(id, id === 'leave' ? 90 : 64))
              continue;
          if (!next || ((_e = s.seen[id]) !== null && _e !== void 0 ? _e : -Infinity) < ((_f = s.seen[next]) !== null && _f !== void 0 ? _f : -Infinity))
              next = id;
      }
      if (next)
          s.pending = { id: next };
  }

  const total = (v) => v.reduce((a, b) => a + b, 0);
  const num = (s) => String(s + 1).padStart(2, '0');
  const name$1 = (id) => nations[id].name;
  const emblem = (id) => '<i class="theaterSeal" style="background:' + nations[id].color + '">' + herald(id, 29) + '</i>';
  const order = (w, id) => id === w.a ? w.planA : w.planB;
  const signed = (value) => (value > 0 ? '+' : '') + value;
  const factor = (v) => signed(Math.round(100 * (v - 1))) + '%';
  const state = (g, b) => b.stopped ? 0 : (b.attacker === g.player ? 1 : -1) * (b.pressure > 1.05 ? 1 : b.pressure < .95 ? -1 : 0);
  const label = (g, b) => b.stopped ? '整补中' : ['敌方占优', '势均力敌', '我方占优'][1 + state(g, b)];
  const tone = (g, b) => b.stopped ? 'halt' : ['bad', 'even', 'good'][1 + state(g, b)];
  const intent$1 = (g, b) => b.stopped ? '整补' : b.attacker === g.player ? b.counter ? '反击' : '进攻' : '防守';
  const troops = (g, b) => b.attacker === g.player ? b.attackUnits : b.defendUnits;
  const bar = (a, b) => '<div class="balanceBar"><i style="width:' + (a + b > 0 ? a / (a + b) * 100 : 0) + '%"></i></div>';
  function frontStatus(g, w, front) {
      var _a, _b, _c, _d, _e;
      if (!front.length)
          return w.airWar ? '远程空战' : '';
      if (front.some(b => b.mission != null))
          return '多线 · 进攻 ' + front.filter(b => b.attacker === g.player && !b.stopped).length + ' 路　防守 ' + front.filter(b => b.defender === g.player || b.stopped).length + ' 路';
      const p = g.player, plan = order(w, p), b = front[0], c = g.countries[p];
      if (((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) && b.defender === p && !b.reclaim)
          return '守土止步 · 原地防守';
      if (b.counter)
          return (b.attacker === p ? '我军反击' : '敌军反击') + ' · 剩余 ' + Math.max(1, ((_b = w.until) !== null && _b !== void 0 ? _b : g.day) - g.day) + ' 日';
      if (b.stopped)
          return b.reason + ' · 等待战机';
      if (b.attacker === p) {
          const advancing = front.filter(b => b.rate > 0).length;
          return advancing ? '正在推进 ' + advancing + ' / ' + front.length + ' 路' : '全线受阻 · 点战区看原因';
      }
      const reinforcements = front.reduce((n, b) => n + total(b.defendUnits.slice(0, 4)), 0);
      const land = !b.shore;
      if (!reinforcements)
          return '无地面部队 · 请增援';
      if (b.reserveGround === 0)
          return '缺机动陆军 · 调整驻防';
      if (!land && (b.reserveNavy === 0 || !front.some(b => b.defendUnits[5])))
          return '缺少机动舰队';
      if (c.org < 50)
          return '反击需组织度 50%';
      if (c.supply < 40)
          return '反击需补给 40%';
      if (((_c = b.counterRatio) !== null && _c !== void 0 ? _c : 0) < ((_d = b.needed) !== null && _d !== void 0 ? _d : counterThreshold(plan)))
          return '机动力 ' + Math.floor(((_e = b.counterRatio) !== null && _e !== void 0 ? _e : 0) * 100) + '% · 需增援';
      const days = rallyDays(plan);
      return guardDays(w, p) < days ? '反击准备 ' + guardDays(w, p) + ' / ' + days + ' 日' : '反击就绪';
  }
  function frontBrief(g, w, front) {
      var _a, _b, _c, _d, _e, _f;
      const b = front[0], p = g.player, c = g.countries[p];
      if (!b)
          return '';
      const defending = b.defender === p;
      const field = front.reduce((m, x) => m + total(troops(g, x)), 0);
      const need = Math.round(100 * ((_a = b.needed) !== null && _a !== void 0 ? _a : counterThreshold(order(w, p))));
      const ratio = Math.floor(100 * ((_b = b.counterRatio) !== null && _b !== void 0 ? _b : 0) + 1e-6);
      const hold = ((_c = g.guard) === null || _c === void 0 ? void 0 : _c.homeOnly) && !b.reclaim;
      const stall = g.day - ((_d = w.lastChange) !== null && _d !== void 0 ? _d : w.since);
      const plan = (_e = g.orders) === null || _e === void 0 ? void 0 : _e[defending ? b.attacker : b.defender];
      const status = b.stopped ? '双方暂停推进，等待重新接敌。' : defending ? (hold ? '仅收复本土，部队不会越境。' :
          '反击战力比 <b class="' + (ratio >= need ? 'good' : 'bad') + '">' + ratio + '% / 需 ' + need + '%</b> · ' + (b.reclaim ? '收复本土' : '争夺主动') +
              '<br>组织度 ' + c.org + '% / 需 50%　补给 ' + c.supply + '% / 需 40%') :
          '主攻第 ' + (b.to + 1) + ' 区 · ' + total(b.attackUnits) + ' 支' + (((_f = b.focusBonus) !== null && _f !== void 0 ? _f : 1) > 1 ? ' · 集中兵力' : '') + (b.manual ? ' · 自定进路' : '');
      const tip = b.stopped ? b.reason === '双方整补' ? '' : '请检查机动部队和舰队数量。' :
          defending && !hold && ratio < need ? '释放部分手动驻军或补充机动部队。' :
              b.counter && b.attacker === p && (plan === null || plan === void 0 ? void 0 : plan.points.length) && !b.manual ? '先收复失地，再恢复指定进路。' :
                  !defending && b.doctrine === 1 && !c.resources ? '缺少炮火资源，建议发展资源或贸易。' :
                      stall >= 10 && !hold ? '重新集结主攻部队，次要方向继续牵制。' : '';
      const change = w.lastChange == null ? '' : stall ? ' · ' + stall + ' 日未易手' : ' · 今日易手';
      const mobile = defending && b.reserveTotal != null ? ' · 机动 ' + b.reserveTotal + ' 支' : '';
      return '<small class="frontData">' + status + '<br>本线 ' + field + ' 支' + mobile + change +
          (tip ? '<br><em>' + tip + '</em>' : '') + '</small>';
  }
  function sectors(g, w, front) {
      if (!front.length)
          return '';
      const ours = front.reduce((n, b) => n + total(troops(g, b)), 0);
      const enemy = front.reduce((n, b) => n + total(b.attacker === g.player ? b.defendUnits : b.attackUnits), 0);
      const good = front.filter(b => state(g, b) > 0).length, bad = front.filter(b => state(g, b) < 0).length;
      const title = w ? '战区实况' : '战区预判';
      const icons = front.map(b => {
          var _a;
          const task = b.mission == null ? intent$1(g, b) : (b.shore ? '登陆' : plans[(_a = b.missionPlan) !== null && _a !== void 0 ? _a : 0].slice(0, 2));
          return '<button class="sectorKey ' + tone(g, b) + '" data-act="sector:' + b.slot + '" aria-label="第 ' + (b.slot + 1) + ' 战区，' + task + '，' + label(g, b) + '">' +
              '<b>' + num(b.slot) + '</b><span>' + task[0] + ' · ' + (b.stopped ? '停' : state(g, b) > 0 ? '优' : state(g, b) < 0 ? '劣' : '平') + '</span></button>';
      }).join('');
      return '<div class="fieldGrid"><div class="fieldHeading"><b>' + title + '</b><span>我 ' + ours + ' 支　敌 ' + enemy + ' 支</span></div>' +
          '<div class="sectorKeys" style="--cols:' + Math.min(6, front.length) + '">' + icons + '</div>' +
          '<div class="fieldHeading"><small>点编号看兵力对比</small><span><b class="good">' + good + ' 优</b>　' + (front.length - good - bad) + ' 平 / 停　<b class="bad">' + bad + ' 劣</b></span></div></div>';
  }
  function intel(g, world, w, front, b, draftPlan) {
      var _a, _b, _c, _d, _e, _f;
      const p = g.player, attack = b.attacker === p, i = attack ? b.defender : b.attacker;
      const mine = troops(g, b), their = attack ? b.defendUnits : b.attackUnits;
      const left = attack ? b.attackPower : b.defendPower, right = attack ? b.defendPower : b.attackPower;
      const c = g.countries[p], r = g.countries[i], dst = world.cells[b.to];
      const col = tone(g, b), area = dst.capital ? '指挥中心' : dst.port ? '港口' : terrain[dst.terrain];
      const row = (desc, x, y, u = '', glyph = '') => '<div class="duelRow"><b>' + x + u + '</b>' + bar(x, y) + '<span>' + glyph + desc + '</span>' + bar(y, x) + '<b>' + y + u + '</b></div>';
      const sides = (id, plan) => '<div>' + emblem(id) + '<div><strong>' + name$1(id) + '</strong><small>' + (b.stopped ? '整补' : id === b.attacker ? '攻方' : '守方') + ' · ' + plans[plan] + '</small></div></div>';
      const mods = (items) => items.map(([k, v]) => '<span>' + k + ' <b class="' + (v > 1 ? 'good' : v < 1 ? 'bad' : 'neutral') + '">' + factor(v) + '</b></span>').join('');
      const pc = Math.min(99, Math.floor(b.progress * 100));
      const step = Math.round(b.rate * 1000) / 10;
      return '<div class="battleIntel">' +
          '<div class="intelNav"><button data-act="step:-1" aria-label="上一战区">' + icon('prev', 17) + '</button><b>' + num(b.slot) + ' / ' + front.length + '　' + area + ' · ' + g.weather + '</b><button data-act="step:1" aria-label="下一战区">' + icon('next', 17) + '</button></div>' +
          '<div class="duelFlags">' + sides(p, w ? order(w, p) : draftPlan) +
          '<div class="verdict ' + col + '">' + label(g, b) + '</div>' + sides(i, w ? order(w, i) : 0) + '</div>' +
          '<div class="duelScore"><b>' + left.toFixed(1) + '</b><small>战区有效战力</small><b>' + right.toFixed(1) + '</b></div>' + bar(left, right) +
          '<div class="intelReadout"><b>' + intent$1(g, b) + ' · ' + b.reason + '</b><span>' + (b.stopped ? '暂未交火' : (attack ? '我' : '敌') + '军推进 ' + pc + '%') + '</span></div>' +
          '<div class="progressTrack ' + (attack ? 'friendly' : 'hostile') + '"><i style="width:' + pc + '%"></i></div>' +
          '<div class="intelHint">' + (b.stopped ? '整补期间不推进' : step <= 0 ? (pc ? '攻势回落，预计每日 ' + signed(step) + ' 个百分点' : '守方已挡住进攻') : '预计每日 +' + step + ' 个百分点') + '　·　' + (w ? '第 ' + g.day + ' 日' : '宣战前预判') + '</div>' +
          '<div class="compareTitle"><b>我方 ' + total(mine) + ' 支</b>本区兵力<b>对方 ' + total(their) + ' 支</b></div>' +
          units.map((u, j) => row(u, mine[j], their[j], '', unitIcon(j, 24))).join('') +
          '<div class="compareTitle">我方<span>国家状态</span>对方</div>' +
          row('补给', c.supply, r.supply, '%') + row('组织度', c.org, r.org, '%') + row('士气', c.morale, r.morale, '%') + row('科技', c.tech, r.tech, ' 级') +
          '<h4>攻方修正 · ' + name$1(b.attacker) + (b.doctrine ? ' · ' + tactics$1[b.doctrine][0] : '') + '</h4><div class="factorList">' +
          mods([['方针', b.tactics / ((_a = b.support) !== null && _a !== void 0 ? _a : 1)], ['战术', (_b = b.support) !== null && _b !== void 0 ? _b : 1], [terrain[dst.terrain], b.terrainFactor], ['天气', b.weatherFactor], ['运输', b.logistics], ['制空', b.airFactor], ['海运', b.seaFactor]]) +
          '</div><h4>守方修正 · ' + name$1(b.defender) + '</h4><div class="factorList">' + mods([['阵地', b.fort / ((_c = b.assistance) !== null && _c !== void 0 ? _c : 1) / ((_d = b.garrison) !== null && _d !== void 0 ? _d : 1)], ['守备', (_e = b.garrison) !== null && _e !== void 0 ? _e : 1], ['同盟', (_f = b.assistance) !== null && _f !== void 0 ? _f : 1], ['补给线', 1 / b.isolation]]) + '</div>' +
          '<p>战区战力按本区兵种和国家状态计算，再逐项乘以上述修正。优势随增援、天气和方针变化。进度达到 100% 后控制区易手。</p></div>' +
          '<button class="primary" data-act="returnOps">返回作战计划 ' + icon('more', 19) + '</button>';
  }
  function telegram(g) {
      const card = pendingEvent(g);
      if (!card)
          return '';
      const alert = ['centre', 'invasion'].includes(card.id);
      const response = card.choices.map((o, i) => '<button class="decision" data-act="decide:' + i + '" ' + (o.disabled ? 'disabled' : '') + '><i>' + ['甲', '乙', '丙'][i] + '</i><span><b>' + o.label + '</b><small>' + o.detail + (o.disabled ? '　' + o.disabled : '') + '</small></span>' + icon('next', 18) + '</button>').join('');
      return '<div class="dispatch ' + (alert ? 'urgent' : '') + '"><div class="wire">' + icon('report', 18) + card.category + '<span>第 ' + g.day + ' 日</span></div>' +
          '<h3>' + card.title + '</h3><p>' + card.text + '</p>' + response + '<small class="dispatchNote">选择后写入战报，增援按战线优先级分配。</small></div>';
  }
  function district(world, g, id) {
      const cell = world.cells[id], src = cell.home, dst = g.owner[id], occupied = src !== dst;
      const area = world.cells.filter(c => c.home === src);
      const held = area.filter(c => g.owner[c.id] === dst).length;
      const info = (who, role) => {
          const active = g.countries[who].alive;
          return '<button class="regionLine" data-act="' + (who === g.player ? 'country' : 'ops:' + who) + '"><i>' + role + '</i>' + emblem(who) +
              '<span><b>' + mapTitle(g, who) + (who === g.player ? ' · 我方' : '') + '</b><small>' + (active ? '战力 ' + power(g, who) : '已退出推演 · 查看档案') + '</small></span>' + icon('next', 18) + '</button>';
      };
      return '<div class="districtHead">' + icon(cell.capital ? 'marker' : 'flag', 17) + ' 第 ' + (cell.id + 1) + ' 区　' + terrain[cell.terrain] + (cell.capital ? ' · 指挥中心' : cell.port ? ' · 港口' : '') +
          '<span>' + (occupied ? '占领区' : '本土') + '</span></div>' + info(dst, '现控') + (occupied ? info(src, '原属') : '') +
          (occupied && src !== g.player ? subjectLink(world, g, src) : '') +
          '<p>' + name$1(src) + '开局共 ' + area.length + ' 区，当前由' + mapTitle(g, dst) + '控制 ' + held + ' 区。</p>' +
          '<div class="controlBar">' + nations.map((n, i) => {
          const count = area.filter(c => g.owner[c.id] === i).length;
          return count ? '<span style="width:' + 100 * count / area.length + '%;background:' + n.color + '"></span>' : '';
      }).join('') + '</div><div class="controlKeys">' + nations.map((n, i) => {
          const count = area.filter(c => g.owner[c.id] === i).length;
          return count ? '<span><i style="background:' + n.color + '"></i>' + n.name + ' ' + count + '</span>' : '';
      }).join('') + '</div><p>黑网格表示傀儡国，浅斜纹表示占领区。点击势力查看详情。</p>';
  }

  const host$1 = window;
  const memory = navigator.deviceMemory || 0;
  const cores = navigator.hardwareConcurrency || 0;
  const small = () => innerWidth < 850 || innerHeight < 540 || matchMedia('(pointer:coarse)').matches;
  const lean = !!host$1.steelLite || memory > 0 && memory <= 2 || cores > 0 && cores <= 4;
  const automaticCeiling = () => lean ? 0 : small() || memory > 0 && memory <= 4 ? 1 : 2;
  const ready$1 = () => { var _a; return ((_a = host$1.mapReady) === null || _a === void 0 ? void 0 : _a.call(host$1)) !== false; };
  const qualityKey = 'steel-tide:quality';
  function preference() {
      if (host$1.steelLite)
          return 1;
      try {
          const n = Number(localStorage.getItem(qualityKey));
          if (n === 1 || n === 2)
              return n;
      }
      catch { }
      return 0;
  }
  function levelFor(choice) {
      return choice === 1 ? 0 : choice === 2 ? 2 : automaticCeiling();
  }

  const tau = Math.PI * 2;
  const rate = 24000;
  const sine = (cycles) => Math.sin(cycles * tau);
  const vary = (a, b) => a + (b - a) * Math.random();
  const clamp$1 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const duration$1 = {
      rocket: 1.42, jet: 2.1, tap: .078, bolt: .24, boot: .26, steel: .54, rifle: .56, gun: 1.88, shell: 1.06,
      tracks: 1.95, truck: 1.48, plane: 2.82, signal: .13, horn: 1.45, bugle: 1.14,
      surf: 3.85, wind: 4.8, rain: 2.85
  };
  // Unit-variance approximation to low-pass noise. The second stage softens
  // the top end of gusts and distant explosions. Samples use a local seed.
  function lowNoise(hz, seed) {
      const a = 1 - Math.exp(-tau * hz / rate), scale = Math.sqrt(3 * (2 - a) / a);
      let p = 0, q = 0;
      return () => {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
          p += a * ((seed / 2147483648 - 1) * scale - p);
          q += a * (p - q);
          return q;
      };
  }
  function waveform(key) {
      const air = lowNoise(6800, 9107), grit = lowNoise(1750, 4652), body = lowNoise(410, 2736);
      const roar = lowNoise(138, 3690), sub = lowNoise(67, 274);
      const exp = Math.exp;
      switch (key) {
          case 'tap': return t => .4 * air() * exp(-510 * t) + (.43 * sine(t * 1340) + .65 * sine(t * 746)) * exp(-102 * t);
          case 'bolt': return t => {
              const a = t - .082, b = t - .124;
              return (.6 * air() + sine(t * 1650)) * exp(-148 * t) + .23 * grit() * exp(-24 * t) +
                  (a < 0 ? 0 : (.7 * air() + .52 * sine(a * 943)) * exp(-126 * a)) +
                  (b < 0 ? 0 : (.58 * body() + sine(b * 264)) * exp(-51 * b));
          };
          case 'steel': return t => (air() + .6 * body()) * exp(-168 * t) +
              (.63 * sine(1183 * t) + .39 * sine(2207 * t) + .29 * sine(3331 * t)) * exp(-13 * t) + sine(227 * t) * exp(-52 * t);
          case 'boot': return t => {
              const toe = Math.max(0, t - .053);
              return (.96 * body() + .8 * sine(t * (121 - t * 274))) * exp(-32 * t) +
                  .39 * grit() * exp(-26 * t) + .32 * air() * (1 - exp(-150 * toe)) * exp(-23 * toe);
          };
          case 'rifle': return t => {
              // The hard muzzle transient, the report and a delayed hillside reflection.
              const d = Math.max(0, t - .112);
              return 1.4 * air() * exp(-345 * t) + 1.1 * grit() * exp(-72 * t) +
                  (.61 * body() + .65 * sine(154 * t + 1.94 * (1 - exp(-180 * t)))) * exp(-36 * t) +
                  .23 * roar() * exp(-9 * t) + .27 * grit() * (1 - exp(-240 * d)) * exp(-24 * d);
          };
          case 'gun': return t => {
              const d = Math.max(0, t - .174), tail = Math.max(0, t - .33);
              return air() * exp(-125 * t) + .93 * grit() * exp(-33 * t) + .86 * body() * exp(-12 * t) +
                  (.93 * sine(51 * t + 4.6 * (1 - exp(-19 * t))) + .25 * sine(117 * t)) * exp(-8.7 * t) +
                  .46 * roar() * exp(-3.4 * t) + .4 * sub() * exp(-2.45 * t) +
                  .36 * body() * (1 - exp(-56 * d)) * exp(-8 * d) + .18 * grit() * (1 - exp(-31 * tail)) * exp(-9 * tail);
          };
          case 'rocket': return t => {
              const rush = (1 - exp(-50 * t)) * exp(-1.8 * t);
              return (air() * .35 + grit() * .9 + body() * .5) * rush + .8 * roar() * exp(-8 * t) +
                  .17 * sine(320 * t + 1020 * t * t) * rush + .18 * sine(90 * t) * exp(-14 * t);
          };
          case 'jet': return t => {
              const env = exp(-4 * (t - .91) ** 2);
              return env * (.48 * grit() + .56 * body() + .77 * roar() + .21 * sine(780 * t - 123 * t * t));
          };
          case 'shell': return t => {
              const s = t / duration$1.shell, phase = 1190 * t - 411 * t * t;
              return (.16 * sine(phase + .5 * sine(6 * t)) + .41 * grit() + .64 * body()) * sine(.5 * s) ** 2;
          };
          case 'tracks':
          case 'truck': {
              // Diesel firing pulses and a metallic link on every other contact.
              const tank = key === 'tracks', length = duration$1[key];
              return t => {
                  const x = t / length, phase = (tank ? 39 : 60) * t + (tank ? 8 : 20) * t * t + .029 * sine(8 * t);
                  const j = (phase * (tank ? .24 : .12)) % 1;
                  const engine = .35 * sine(phase) + .24 * sine(phase * 2) + .15 * sine(phase * 3) + .1 * sine(phase * 5);
                  const contact = (.45 * grit() + .34 * sine(606 * t) + .32 * air()) * exp(-13 * j);
                  return (engine + .28 * roar() + .17 * body() + contact * (tank ? 1.1 : .33)) *
                      clamp$1(t * 12) * clamp$1((1 - x) * 4);
              };
          }
          case 'plane': return t => {
              // Propeller harmonics, Doppler sweep and turbulent slipstream.
              const x = t / duration$1.plane, pass = Math.sqrt((x - .52) ** 2 + .016);
              const phase = 86 * t - 58 * pass;
              const motor = .36 * sine(phase) + .24 * sine(phase * 2) + .14 * sine(phase * 3) + .1 * sine(phase * 5);
              return (motor * (1 + .17 * sine(.514 * phase)) + .46 * roar() + .24 * body() + .12 * grit()) *
                  sine(.5 * x) ** 2 * (.13 / pass);
          };
          case 'signal': return t => (sine(t * 880) + .05 * air()) * clamp$1(350 * t) * clamp$1((.115 - t) * 133);
          case 'horn': return t => (.53 * sine(t * 110) + .38 * sine(t * 165) + .13 * sine(331 * t) + .18 * body()) *
              clamp$1(8 * t) * clamp$1(2.3 - 2 * t);
          case 'bugle': return t => {
              const phase = 293.665 * t - .095 * (1 - exp(-40 * t)) + .021 * sine(5.4 * t) * clamp$1(5 * t - 1);
              const brass = .48 * sine(phase) + .33 * sine(phase * 2) + .24 * sine(phase * 3) +
                  .13 * sine(phase * 4) + .08 * sine(phase * 5) + .016 * grit();
              return brass * clamp$1(56 * t) * (.82 + .2 * exp(-8 * t)) * clamp$1((duration$1.bugle - t) * 6);
          };
          case 'wind': return t => (.66 * sub() + .4 * roar() + .16 * body()) * (.7 + .24 * sine(t * .43) + .1 * sine(t * .91));
          case 'rain': return t => (.53 * air() + .47 * grit() + .38 * body()) * (.7 + .2 * sine(t * .6));
          case 'surf': return t => (.44 * grit() + .6 * body() + .42 * roar()) * (.16 + .84 * sine(.5 * t / duration$1.surf) ** 2);
      }
  }
  class BattleAudio {
      constructor(ctx, destination) {
          this.bank = new Map();
          this.voices = new Map();
          this.lastCue = new Map();
          this.active = false;
          this.weather = '';
          this.unit = 0;
          this.intensity = 0;
          this.lastSpecial = -10;
          this.lastGun = -10;
          this.layers = new Map();
          this.pulse = () => {
              if (!this.active || this.ctx.state === 'closed')
                  return;
              const c = this.ctx, v = this.intensity;
              if (c.state === 'running' && c.currentTime - this.lastGun > .9) {
                  const pan = vary(-0.74, .74), gain = .11 + .095 * v;
                  if (c.currentTime - this.lastSpecial > 5.5 && Math.random() < .55) {
                      this.salvo(this.unit, gain, true);
                      this.lastSpecial = c.currentTime;
                  }
                  else if (Math.random() < .44) {
                      this.play('shell', gain * .44, 0, pan, .96, true, true);
                      this.play('gun', gain, .83, -pan, .83, true);
                  }
                  else if (Math.random() < .53) {
                      this.salvo(0, gain * .75, true);
                  }
                  else {
                      this.play('gun', gain * .78, 0, pan, vary(.64, .86), true);
                      this.play('gun', gain * .26, .33, -pan, .7, true);
                  }
                  this.lastGun = c.currentTime;
              }
              this.timer = window.setTimeout(this.pulse, vary(1550, 3700) * (1.18 - .42 * v));
          };
          this.ctx = ctx;
          this.mix = ctx.createGain();
          this.field = ctx.createGain();
          this.field.gain.value = 0;
          this.field.connect(this.mix);
          // Cut inaudible rumble on mobile. Shape peaks gently, even on overlapping
          // transients, without a delayed attack or a compressor pumping the score.
          const lowCut = ctx.createBiquadFilter();
          lowCut.type = 'highpass';
          lowCut.frequency.value = 32;
          lowCut.Q.value = .66;
          const protect = ctx.createWaveShaper();
          protect.curve = Float32Array.from({ length: 1025 }, (_, i) => .445 * Math.tanh((i / 512 - 1) * 2.32));
          this.mix.connect(lowCut).connect(protect).connect(destination);
      }
      sample(key) {
          const cached = this.bank.get(key);
          if (cached)
              return cached;
          const n = Math.round(rate * duration$1[key]);
          const out = this.ctx.createBuffer(1, n, rate), pcm = out.getChannelData(0), wave = waveform(key);
          for (let i = 0; i < n; i++) {
              const v = wave(i / rate);
              pcm[i] = Math.tanh(v * 1.27) * clamp$1(i / 12) * clamp$1((n - i) / 143);
          }
          this.bank.set(key, out);
          return out;
      }
      play(key, volume, delay = 0, pan = 0, speed = 1, field = false, swipe = false, cut = 0) {
          const c = this.ctx;
          if (c.state === 'closed' || this.voices.size >= 18)
              return;
          const src = c.createBufferSource(), amp = c.createGain();
          src.buffer = this.sample(key);
          src.playbackRate.value = speed;
          const t = c.currentTime + .008 + delay, length = src.buffer.duration / speed;
          const bus = field ? this.field : this.mix;
          src.connect(amp);
          if (typeof c.createStereoPanner === 'function' && pan !== 0) {
              const pos = c.createStereoPanner();
              pos.pan.setValueAtTime(pan, t);
              if (swipe)
                  pos.pan.linearRampToValueAtTime(-pan, t + length);
              amp.connect(pos).connect(bus);
          }
          else
              amp.connect(bus);
          amp.gain.setValueAtTime(volume, t);
          if (cut > 0 && cut < length) {
              amp.gain.setValueAtTime(volume, t + cut * .77);
              amp.gain.linearRampToValueAtTime(0, t + cut);
          }
          this.voices.set(src, field);
          src.onended = () => this.voices.delete(src);
          src.start(t);
          if (cut > 0 && cut < length)
              src.stop(t + cut + .002);
      }
      // Crossfaded noise beds. The three loops are only allocated during combat.
      layer(key, gain) {
          let amp = this.layers.get(key);
          if (!amp && gain > 0) {
              const c = this.ctx, src = c.createBufferSource();
              amp = c.createGain();
              amp.gain.value = 0;
              src.buffer = this.sample(key);
              src.loop = true;
              src.connect(amp).connect(this.field);
              this.voices.set(src, true);
              src.onended = () => this.voices.delete(src);
              src.start();
              this.layers.set(key, amp);
          }
          amp === null || amp === void 0 ? void 0 : amp.gain.setTargetAtTime(gain, this.ctx.currentTime, .29);
      }
      salvo(unit, gain, ambient) {
          const pan = vary(-0.64, .64);
          const at = (key, vol, d = 0, p = pan, speed = vary(.93, 1.08), sweep = false) => this.play(key, vol * gain, d, p, speed, ambient, sweep);
          if (unit === 0) {
              const count = Math.floor(vary(3, 6));
              for (let i = 0; i < count; i++)
                  at('rifle', vary(.52, .87), i * .095 + vary(0, .011), pan + i * .025);
              at('rifle', .26, .54, -pan, .84);
          }
          else if (unit === 1) {
              at('tracks', .58);
              at('gun', 1, .41, pan, 1.16);
              at('gun', .2, .65, -pan, .76);
          }
          else if (unit === 2) {
              at('gun', 1);
              at('gun', .27, .25, -pan, .76);
              at('gun', .32, .6, pan * .65, .88);
          }
          else if (unit === 3) {
              at('truck', .64, 0, pan, 1, true);
              for (let i = 0; i < 3; i++)
                  at('rifle', .54, .42 + i * .082, -pan, 1.14);
          }
          else if (unit === 4) {
              at('plane', 1, 0, pan > 0 ? .83 : -0.83, 1, true);
              at('rifle', .46, 1.33, -pan);
              at('rifle', .42, 1.42, -pan);
              at('gun', .5, 1.73, -pan, .86);
          }
          else {
              at('horn', .39);
              at('gun', 1, .29, -0.45, .82);
              at('gun', .81, .52, .5, .87);
              at('surf', .45, .18, -pan, 1.46);
          }
      }
      setScene(active, intensity, unit, weather) {
          if (this.ctx.state === 'closed')
              return;
          intensity = Math.round(clamp$1(intensity) * 8) / 8;
          if (active === this.active && (!active || this.unit === unit && this.weather === weather && this.intensity === intensity))
              return;
          const start = !this.active;
          this.active = active;
          this.weather = weather;
          this.unit = unit;
          this.intensity = intensity;
          if (!active) {
              this.fade(true);
              return;
          }
          this.field.gain.setTargetAtTime(.87, this.ctx.currentTime, .08);
          this.layer('wind', .036 + .026 * intensity);
          this.layer('surf', unit === 5 ? .052 : 0);
          this.layer('rain', weather === '阴雨' ? .038 : weather === '泥泞' ? .015 : 0);
          if (start)
              this.timer = window.setTimeout(this.pulse, 480);
      }
      cue(kind, unit = -1) {
          var _a;
          const t = this.ctx.currentTime;
          if (this.ctx.state === 'closed')
              return;
          const gap = kind === 'airstrike' || kind === 'missile' ? 2.9 : kind === 'click' ? .055 : kind === 'news' || kind === 'capture' ? .62 : kind === 'battle' ? .75 : .19;
          if (t - ((_a = this.lastCue.get(kind)) !== null && _a !== void 0 ? _a : -10) < gap)
              return;
          this.lastCue.set(kind, t);
          const hit = (key, vol, d = 0, speed = 1, pan = 0, cut = 0) => this.play(key, vol, d, pan, speed, false, false, cut);
          switch (kind) {
              case 'click':
                  hit('tap', .114, 0, vary(.92, 1.09));
                  break;
              case 'ok':
                  hit('bolt', .119);
                  hit('signal', .048, .1, .75);
                  break;
              case 'develop':
                  hit('steel', .123, 0, .74, -0.13);
                  hit('steel', .105, .159, 1.04, .13);
                  break;
              case 'dispatch':
                  hit('tap', .105);
                  hit('signal', .074, .038, 1.24, 0, .095);
                  hit('tap', .077, .168);
                  hit('signal', .068, .195, 1.24, 0, .13);
                  break;
              case 'policyDone':
                  hit('bolt', .122, 0, .84);
                  hit('steel', .078, .105, 1.17);
                  hit('bugle', .071, .137, 1.5, 0, .46);
                  hit('bugle', .055, .152, 2, 0, .55);
                  break;
              case 'news':
                  hit('tap', .087);
                  hit('signal', .049, .018, 1);
                  hit('signal', .045, .139, .75);
                  break;
              case 'capture':
                  hit('bolt', .13);
                  hit('bugle', .082, .08, 1.5, 0, .17);
                  hit('bugle', .094, .236, 2, 0, .4);
                  break;
              case 'retreat':
                  hit('bugle', .099, 0, 1.5, 0, .21);
                  hit('bugle', .102, .215, 1, 0, .41);
                  break;
              case 'airstrike':
                  this.play('jet', .25, 0, -0.79, 1, false, true);
                  if (unit === 0) {
                      hit('rifle', .18, .7);
                      hit('rifle', .14, .82);
                      hit('bolt', .13, 1.02);
                      break;
                  }
                  hit('rocket', .19, .43, 1, .27);
                  hit('gun', .23, 1.47, .86, .53);
                  break;
              case 'missile':
                  this.play('rocket', .32, 0, .8, .91, false, true);
                  hit('gun', .23, 1.21, .85, -0.36);
                  break;
              case 'battle':
                  hit('bolt', .11);
                  this.salvo(unit < 0 ? 2 : unit, .305, false);
                  this.lastSpecial = this.lastGun = t;
                  break;
              case 'train':
                  if (unit === 1 || unit === 3) {
                      hit('bolt', .105);
                      hit(unit === 1 ? 'tracks' : 'truck', .164, .13, 1.1, 0, 1.1);
                  }
                  else if (unit === 2) {
                      hit('steel', .092, 0, .52);
                      hit('bolt', .186, .14, .7);
                  }
                  else if (unit === 4)
                      this.play('plane', .19, 0, -0.74, 1.52, false, true);
                  else if (unit === 5) {
                      hit('steel', .079, 0, .85);
                      hit('horn', .12, .069);
                  }
                  else {
                      hit('bolt', .105);
                      for (let j = 0; j < 3; j++)
                          hit('boot', .146 - j * .016, .062 + j * .257, vary(.84, 1.05), j % 2 ? .18 : -0.18);
                  }
                  break;
              case 'victory':
              case 'loss': {
                  const won = kind === 'victory';
                  const notes = won ? [1, 1.5, 2, 2.52, 2] : [1.5, 1.189, 1, .75];
                  const times = won ? [0, .3125, .46875, .78125, 1.25] : [0, .469, .938, 1.563];
                  notes.forEach((ratio, i) => {
                      const end = i === notes.length - 1;
                      const len = end ? .94 : times[i + 1] - times[i];
                      hit('bugle', .128, times[i], ratio, -0.11, len);
                      hit('bugle', .048, times[i] + .034, ratio * .501, .31, len);
                      hit('bugle', .02, times[i] + .171, ratio * .996, .48, len);
                  });
                  hit('gun', .125, 0, .75, .21);
                  break;
              }
          }
      }
      fade(fieldOnly) {
          window.clearTimeout(this.timer);
          this.timer = undefined;
          const t = this.ctx.currentTime;
          this.field.gain.setTargetAtTime(0, t, .023);
          for (const [src, ambient] of this.voices) {
              if (!fieldOnly || ambient) {
                  src.stop(t + (fieldOnly ? .112 : .018));
                  this.voices.delete(src);
              }
          }
          this.layers.clear();
      }
      stop() {
          this.active = false;
          this.fade(false);
          this.lastCue.clear();
          this.lastSpecial = this.lastGun = -10;
      }
  }

  const host = window;
  const STORE = 'steel-tide:mix:v2:';
  function load(half) {
      try {
          const v = JSON.parse(localStorage.getItem(STORE + Number(half)) || 'null');
          if (typeof (v === null || v === void 0 ? void 0 : v.enabled) === 'boolean' && [v.music, v.fx].every(n => Number.isFinite(n) && n >= 0 && n <= 100))
              return v;
      }
      catch { }
      return { enabled: !half, music: 53, fx: 78 };
  }
  const prefs$1 = [load(false), load(true)];
  let index = 0, ready = false, hidden = document.hidden;
  let ctx, foley;
  let base, action$1, effects;
  let started = false, busy = false, sleep = 0;
  let scene = { on: false, intensity: 0, unit: 0, weather: '', quiet: false, ending: false };
  const scores = [
      { name: '雾海行军', file: 'score', seconds: 80 },
      { name: '远岸信号', file: 'signal', seconds: 48 },
      { name: '拂晓值守', file: 'dawn', seconds: 53 }
  ];
  let retryMusic = true, generation = 0;
  let sources = [];
  const bag = [];
  function draw(last) {
      if (!bag.length) {
          bag.push(...scores.map((_, i) => i));
          for (let i = bag.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [bag[i], bag[j]] = [bag[j], bag[i]];
          }
          const end = bag.length - 1;
          if (bag[end] === last) {
              const j = Math.floor(Math.random() * end);
              [bag[end], bag[j]] = [bag[j], bag[end]];
          }
      }
      return bag.pop();
  }
  let scoreIndex = draw(-1);
  const scoreName = () => scores[scoreIndex].name;
  function stopScore() {
      generation++;
      for (const s of sources) {
          s.onended = null;
          try {
              s.stop();
          }
          catch { }
          s.disconnect();
      }
      sources = [];
      started = false;
  }
  function selectScore() {
      scoreIndex = draw(scoreIndex);
      const title = document.querySelector('.listening b');
      if (title)
          title.textContent = '《' + scoreName() + '》';
  }
  function nextScore() {
      stopScore();
      selectScore();
      retryMusic = true;
      issue = '';
      void playMusic();
  }
  // Attach data to its own script. An old request can time out without
  // overwriting the next title, including when launching directly from disk.
  function loadFile(name) {
      return new Promise((ok, fail) => {
          const file = document.createElement('script');
          const timer = window.setTimeout(cleanup, 18000);
          function cleanup() {
              clearTimeout(timer);
              file.onload = file.onerror = null;
              file.remove();
              const data = file.track;
              delete file.track;
              if (data)
                  ok(data);
              else
                  fail(Error('missing track'));
          }
          file.src = './' + name + '.js';
          file.onload = file.onerror = cleanup;
          document.head.appendChild(file);
      });
  }
  async function part(audio, name, id) {
      const data = await loadFile(name);
      if (id !== generation || !active() || !settings().music)
          return;
      const binary = atob(data), arr = new Uint8Array(binary.length);
      for (let j = 0; j < arr.length; j++)
          arr[j] = binary.charCodeAt(j);
      // WebViews differ in whether they use the legacy callbacks, promises or both.
      return new Promise((ok, fail) => {
          var _a;
          const timer = window.setTimeout(() => fail(Error('decoder timeout')), 15000);
          const done = (b) => { clearTimeout(timer); ok(b); };
          const error = (e) => { clearTimeout(timer); fail(e); };
          try {
              (_a = audio.decodeAudioData(arr.buffer, done, error)) === null || _a === void 0 ? void 0 : _a.then(done, error);
          }
          catch (e) {
              error(e);
          }
      });
  }
  const params = new WeakMap();
  function fade(node, v, seconds) {
      const p = node.gain;
      if (params.get(p) === v)
          return;
      params.set(p, v);
      p.setTargetAtTime(v, ctx.currentTime, seconds);
  }
  const settings = () => prefs$1[index];
  const audible = () => settings().enabled && !!(settings().fx || settings().music);
  let issue = '';
  const active = () => ready && audible() && !hidden;
  function mix() {
      if (!ctx || !foley)
          return;
      const { fx, music } = settings();
      const enabled = active();
      const score = enabled ? music / 100 * .44 : 0;
      const immediate = !score;
      const volume = scene.ending ? .22 : scene.quiet ? .46 : scene.on ? .81 : 1;
      // Dawn measures about 2 LU quieter than the two original masters.
      fade(base, score * volume * (scoreIndex === 2 ? 1.26 : 1), immediate ? .014 : .24);
      fade(action$1, scene.on ? score * (.54 + scene.intensity * .29) : 0, immediate ? .014 : .48);
      fade(effects, enabled ? fx / 100 * 1.14 : 0, .012);
      if (!enabled || !fx)
          foley.stop();
      else
          foley.setScene(scene.on, scene.intensity, scene.unit, scene.weather);
      if (score || enabled && sleep && !started && !busy) {
          clearTimeout(sleep);
          sleep = 0;
      }
      if (!score && !sleep && (started || busy || !enabled && ctx.state === 'running'))
          sleep = window.setTimeout(() => {
              sleep = 0;
              if (!active() || !settings().music)
                  stopScore();
              if (!active() && (ctx === null || ctx === void 0 ? void 0 : ctx.state) === 'running')
                  void ctx.suspend().catch(() => { });
          }, 340);
  }
  async function playMusic() {
      if (!ctx || busy || started || !settings().music || !active() || !retryMusic)
          return;
      const audio = ctx, id = generation;
      busy = true;
      try {
          // Decode only the current title, one layer at a time. Low-memory devices
          // retain just the main part, even during battle.
          const failed = new Set();
          while (id === generation && active() && settings().music) {
              const song = scores[scoreIndex];
              let main;
              try {
                  main = await part(audio, song.file, id);
              }
              catch {
                  if (id !== generation || !active() || !settings().music)
                      return;
                  failed.add(scoreIndex);
                  if (failed.size === scores.length)
                      throw Error('no playable tracks');
                  do {
                      selectScore();
                  } while (failed.has(scoreIndex));
                  continue;
              }
              if (!main || id !== generation || !active() || !settings().music)
                  return;
              const parts = [main];
              if (scoreIndex === 0 && !lean && preference() !== 1) {
                  const drums = await part(audio, 'march', id).catch(() => undefined);
                  if (drums)
                      parts.push(drums);
              }
              if (id !== generation || !active() || !settings().music)
                  return;
              const duration = Math.min(song.seconds, ...parts.map(b => b.duration)), at = audio.currentTime + .045;
              for (let j = 0; j < parts.length; j++) {
                  const src = audio.createBufferSource();
                  src.buffer = parts[j];
                  if (!j)
                      src.onended = () => {
                          if (id !== generation || src !== sources[0])
                              return;
                          stopScore();
                          selectScore();
                          void playMusic();
                      };
                  src.connect(j === 0 ? base : action$1);
                  sources.push(src);
                  src.start(at, 0, duration);
              }
              started = true;
              issue = '';
              mix();
              return;
          }
      }
      catch {
          if (id === generation) {
              stopScore();
              issue = '配乐未能解码或加载，仍可使用音效';
              retryMusic = false;
              const note = document.querySelector('.audioNote');
              if (note)
                  note.textContent = issue;
          }
      }
      finally {
          busy = false;
          if (id !== generation)
              void playMusic();
      }
  }
  // Call exclusively from a user gesture. No background audio before the user opts in.
  function unlock() {
      ready = true;
      if (!active())
          return;
      try {
          if (!ctx) {
              const Context = window.AudioContext || host.webkitAudioContext;
              let audio;
              try {
                  audio = new Context({ sampleRate: lean || preference() === 1 ? 22050 : 32000 });
              }
              catch {
                  audio = new Context();
              }
              const master = audio.createDynamicsCompressor();
              master.threshold.value = -6;
              master.knee.value = 5;
              master.ratio.value = 8;
              master.attack.value = .002;
              master.release.value = .19;
              master.connect(audio.destination);
              function channel() {
                  const gain = audio.createGain();
                  gain.gain.value = 0;
                  gain.connect(master);
                  return gain;
              }
              base = channel();
              action$1 = channel();
              effects = channel();
              foley = new BattleAudio(audio, effects);
              ctx = audio;
              mix();
          }
          if (ctx.state !== 'running')
              void ctx.resume().catch(() => { issue = '请再次点按声音开关'; });
          void playMusic();
      }
      catch {
          issue = '当前浏览器不支持音频，已静音';
          settings().enabled = false;
      }
  }
  function setCompact(half) {
      if (index === Number(half))
          return;
      index = Number(half);
      mix();
      if (active()) {
          if ((ctx === null || ctx === void 0 ? void 0 : ctx.state) === 'suspended')
              void ctx.resume().catch(() => { });
          void playMusic();
      }
  }
  function changeSound(id, amount = 0) {
      const v = settings();
      if (id === 'enabled') {
          v.enabled = !audible();
          if (v.enabled && !v.fx && !v.music) {
              v.music = 53;
              v.fx = 78;
          }
      }
      else {
          v[id] = Math.max(0, Math.min(100, amount));
          if (amount > 0)
              v.enabled = true;
      }
      try {
          localStorage.setItem(STORE + index, JSON.stringify(v));
      }
      catch { }
      unlock();
      mix();
  }
  function setScene(next) {
      scene = next;
      mix();
  }
  function sound(kind, unit = -1) {
      if (active() && settings().fx)
          foley === null || foley === void 0 ? void 0 : foley.cue(kind, unit);
  }
  function visibility(blocked) {
      hidden = blocked;
      if (!ctx)
          return;
      mix();
      if (blocked) {
          if (lean)
              stopScore();
          foley === null || foley === void 0 ? void 0 : foley.stop();
          void ctx.suspend().catch(() => { });
      }
      else if (active()) {
          void ctx.resume().catch(() => { });
          void playMusic();
      }
  }
  document.addEventListener('visibilitychange', () => visibility(document.hidden));
  window.addEventListener('pagehide', () => visibility(true));
  window.addEventListener('pageshow', () => visibility(document.hidden));

  const W = 3600, H = 1800, TAU = 2 * Math.PI;
  const mod = (n, m = W) => (n % m + m) % m;
  const diff = (a, b) => mod(a - b + W / 2) - W / 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const islands = [[123.48, 25.75], [123.68, 25.93], [124.56, 25.92], [116.73, 20.7], [112.34, 16.83], [117.75, 15.15], [114.36, 10.38], [112.25, 3.96], [119.56, 23.57], [112.25, 9.55], [113, 6.9], [117, 11.1], [114.8, 10]];
  const badgeFont = '"Microsoft YaHei",system-ui,sans-serif';
  const widths = [810, 840, 1450, 370, 435, 440, 530, 640, 460, 420, 665, 490, 880, 480, 1030, 1150, 1380, 770, 930, 800, 990, 690, 630, 830];
  const centers = [[2850, 572], [828, 514], [2580, 390], [1915, 408], [1772, 363], [1815, 431], [3164, 536], [2580, 664], [1975, 473], [1764, 499], [1965, 276], [2050, 402], [2280, 602], [2830, 753], [2969, 923], [3161, 1167], [774, 342], [825, 681], [1246, 997], [1144, 1175], [1880, 627], [1840, 807], [2160, 872], [2050, 1078]];
  const colors = nations.map(n => n.color);
  function extents(w) {
      // Stand-alone chart tests can supply a different atlas without Vite defines.
      try {
          const boxes = [[2907.58,2941.66,589.53,626.6],[2536.02,2552.92,494.88,529.05],[3125.89,3147.73,416.19,437.03],[2739.58,2771.69,453.83,486],[2955.15,2981.77,401.77,442.22],[2645.61,2682.7,596.6,621.96],[2787.3,2812.43,659.04,685.72],[2994.43,3026.88,507.35,543.94],[2620.21,2650.22,427.85,463.73],[2855.32,2890.05,475.46,514.87],[2770.43,2805.11,542.33,578.59],[3037.25,3071.53,367.89,404.73],[2667.97,2703.56,509.87,542.91],[2993.49,3024.08,596.53,629.42],[2890.96,2915.96,674.34,697.52],[2583.81,2604.56,557.44,595.11],[3067,3097.39,465.62,486.24],[2718.41,2755.79,597.68,631.48],[2920.56,2958.17,517.05,558.84],[2832.35,2864.74,594.79,630.35],[2943.13,2980.44,642.49,693.73],[2598.74,2627.68,492.85,525.12],[2677.6,2710.47,415.27,444.47],[3008.42,3040.06,442.17,480.33],[2924.84,2960.09,462.46,499.48],[2828.5,2866.43,534.61,567.49],[2794.24,2829.94,473.23,496.25],[2722.17,2756.99,514.14,552.16],[2954.44,2988.86,566.2,600.7],[2838.57,2872.75,654.29,680.83],[3068.3,3102.11,415.32,440.67],[2625.74,2664.83,543.99,574.78],[2688.41,2727.59,560.25,593.51],[2779.91,2811.7,606.28,635.83],[2686.89,2724.26,465.81,496.34],[2991.41,3017.99,369.84,410.79],[2866.74,2900.64,566.91,598.77],[2558.46,2593.53,522.48,554.98],[2772.38,2801.59,503.45,537.2],[2645.56,2679.83,476.9,503.89],[2872.08,2902.41,518.45,546.92],[2891.84,2932.15,640.5,675.55],[2968.1,3000.18,474.67,508.61],[2818.19,2850.85,494.45,537.74],[3014.78,3049.54,406.35,445.12],[2808.17,2839.34,565.94,600.91],[2996.47,3025.31,562.05,596.55],[2951.79,2992.66,608.83,647.98],[2882.05,2927.34,465.67,493.39],[2732.92,2770.26,556.39,599.66],[2609.15,2646.56,586.58,612.91],[2955.85,2998.19,529.46,565.02],[2959.84,2992.68,435.71,473.93],[2681.46,2721.17,601.63,626.88],[2587.03,2629.6,534.49,565.55],[3035.51,3073.75,431.56,466.39],[2552.57,2584.77,485.68,505.49],[2862.84,2897.17,612.3,645.1],[2904.67,2941.23,485.48,521.3],[3093.29,3116.66,443.38,474.7],[2895.77,2934.77,550.7,590.18],[3014.6,3051.99,479.02,510.55],[2807.46,2837.38,630.28,660.39],[2655.15,2682.84,408.34,429.99],[2638.25,2668.89,510.86,545.93],[2728.87,2765.7,481.5,517.84],[2601.62,2628.63,457.86,493.65],[2656.25,2689.87,566.02,599.08],[2696.01,2737.77,491.85,531.81],[2935.67,2974.28,492.78,531.91],[2663.57,2692.41,432.88,478.11],[2909.79,2967.7,655.49,737.03],[2933.77,2965.07,440.11,463.94],[2981.72,3018.53,409.3,445.7],[2924.65,2960.7,616.81,657.68],[3004.63,3049.24,364.32,384.54],[2788,2833.8,523.57,552.77],[2775.14,2790.23,641.62,662.19],[2973.56,3003.86,622.76,657.71],[2746.83,2785.1,591.7,622.57],[2712.39,2742.43,448.54,467.84],[2761.7,2801.05,472.13,505.56],[2598.58,2622.64,446.52,464.45],[2835.02,2868.03,565.62,598.95],[2869.87,2906.5,654.48,685.91],[2921.38,2956.24,568.61,603.78],[3044.21,3076.26,397.68,433.42],[2690.35,2726.84,526.56,562.76],[2750.07,2790.37,529.32,565.74],[2658.61,2694.11,537.63,569.96],[2838.92,2878.7,504.24,544.92],[2834.25,2868.74,626.23,658.35],[2964.36,2996.07,505.56,538.02],[2826.28,2860.16,479.58,506.79],[2782.17,2814.64,575.68,608.32],[2973.31,3011.62,584.77,622.97],[3099.6,3127.96,422.02,446.57],[2810.38,2842.75,655.79,688.66],[2622.27,2653.77,488.21,518.74],[2600.72,2631.62,561.33,597.24],[2861.87,2891.97,539.63,572.54],[2875.26,2906.53,486.11,522.16],[2717.74,2753.86,544.25,582.82],[2705.68,2743.58,579.61,618.39],[3035.66,3069.84,461.26,494.05],[2931.95,2968.87,542.13,578.79],[2673.95,2704.96,475.04,512.97],[2967.67,3001.76,399.75,422.03],[2571.87,2599.84,497.8,525.11],[2790.82,2822.18,493.73,526.84],[2851.8,2884.8,584.84,620.61],[3071.31,3101.44,439.03,468.59],[2882.52,2916.62,583.89,618.04],[2628.98,2661.39,572.5,605.05],[2639.7,2678.88,425.22,453.71],[2992.66,3025.71,473.95,506.29],[2685.95,2713.72,441.43,474.71],[2968.61,3004.45,547.06,585.08],[3014.33,3044.41,382.31,412.61],[2938.59,2974.5,589.79,623.24],[2806.66,2838.09,599.04,633.81],[2625.93,2651.7,462.33,490.87],[2544.51,2574.53,495.6,533.58],[2913.2,2936.88,449.13,476.68],[2653.46,2684.1,498.59,530.06],[2583.82,2610.48,473.35,502.08],[2861.46,2893.32,638,665.79],[2894.73,2927.35,613.42,643.11],[2900.73,2930.1,516.6,548.85],[2672.35,2707.03,580.23,613.62],[2716.8,2748.75,461.26,495.17],[2763.43,2791.39,565.73,598.71],[2613.82,2642.64,513.89,551.02],[2743.52,2775.2,499.06,532.83],[3068.95,3095.77,391.1,419.69],[2889.07,2921.27,538.18,570.11],[2785.16,2810.49,631.31,660.23],[2800.4,2834.19,545.3,576.3],[2645.37,2676.82,452.59,478.74],[2585.36,2614.82,513.22,545.15],[3116.26,3139.02,431.77,449.76],[2954.47,2986.16,458.5,496.47],[2985.87,3013.74,443.19,478.12],[3092.24,3113.45,407.2,428.21],[2977,3046.42,640.04,748.93],[2886.15,2978.3,698.36,861.83],[788,820.27,544.16,593.87],[1090.24,3597.81,369.84,465.95],[556.31,594.6,422.86,464.04],[975.1,999.68,613.28,650.5],[905.48,948.19,425.35,455.89],[715.02,762.65,410.07,433.82],[638.35,689.69,542.43,580.23],[890.89,936.74,526.51,568.75],[1026.54,1049.56,513.93,553.84],[804.73,840.32,453.25,493.47],[640.84,675.5,444.53,493.15],[719.96,760.06,487.52,525.4],[579.48,618.57,491.48,548.67],[952.28,991.3,475.27,520.77],[1009.43,1062.99,449.9,484.17],[955.25,1003.7,546.87,585.96],[708.62,755.21,556.26,595.3],[865.59,912.33,467.44,510.23],[612.54,656.86,410.07,430.34],[806.11,829.79,617,641.48],[826.23,870.39,406.31,434],[857.74,902.73,578.52,609.13],[764.48,809.77,410.07,441.22],[840.25,882.47,525.94,571.92],[786.8,833.55,499.05,542.7],[689.77,725.6,449.18,484.16],[663.67,705.4,495.44,539.95],[923.54,962.62,566.43,603.22],[751.33,790.06,589.34,610.15],[855.19,887.33,426.82,472.14],[753.35,794.8,451.77,492.71],[576.89,620.33,442.75,498.62],[649.07,695.95,410.07,444.9],[554.52,588.92,460.49,500.4],[612.77,664.36,487.32,531.09],[1062.69,1153.44,463.26,577.52],[748.06,796.35,525.9,566.03],[989.08,1031.65,468.61,515.65],[593.27,644.89,524.19,574.68],[907.1,957.86,494.3,536.22],[934.82,975.85,432.14,477.55],[961.66,1003.24,507.32,547.48],[684.88,728.1,519.06,567.45],[825.87,873.02,489.7,528.41],[819.2,859.71,581.65,621.09],[930.64,973.32,520.4,569.16],[668.7,713.08,557.16,586.73],[957.18,993.57,582.89,628.45],[737.16,780.06,410.07,458.88],[1053.92,1092.81,446.57,473.29],[869.48,915.45,413.79,436.3],[582.43,618.38,410.07,445.11],[603.14,656.74,427.69,462.49],[997.2,1035.78,546.67,571.11],[868.67,915.61,507.06,547.06],[755.96,794.69,490.08,533.07],[860.42,904.01,543.78,585.65],[796.17,843.93,522.07,563.69],[1028.45,1081.43,473.26,515.24],[899.74,935.87,455.12,500.1],[802.84,839.36,410.07,454.02],[681.83,717.5,410.07,430.41],[720.94,758.27,445.57,489],[788.71,825.06,591.74,630.14],[692.19,728.11,480.7,521.15],[772.52,815.1,436.96,473.26],[892.1,935.85,566.24,610.72],[751.38,791.86,558.01,594.98],[817.97,861.06,552.67,589.11],[831.12,874.69,458.9,493.03],[638.4,685.96,505.91,546.95],[784.01,826.79,469.88,507.62],[722.53,759.86,523.19,562.64],[560.18,585.58,495.85,534.92],[660.37,699.39,432.29,468.02],[658.67,699.75,465.86,502.35],[995.53,1030.51,514.62,550.11],[694.27,738.32,419.4,454.94],[883.63,921.19,431.97,473.3],[927.78,963.11,461.62,501.8],[614.87,650.87,459.66,496.59],[823.94,857.6,428.58,463.47],[552.65,588.96,410.07,426.11],[69.62,194.49,249.55,334.59],[462.21,500.11,329.48,353.26],[328.38,371.79,198.21,236.91],[219.47,257.33,185.87,214.79],[261.67,302.52,281.03,321.14],[391.84,434.51,296.53,317.52],[189.06,230.08,325,351.28],[131.88,157.71,210.54,221.29],[217.4,255.84,238.62,285.21],[269.56,319.46,209.39,252.21],[326.51,371.7,247.84,297.55],[179.03,222.51,210.04,249.19],[433,478.26,302.08,341.82],[218.51,278.53,282.9,342.4],[367.93,389.98,244.64,282.02],[254.34,300.09,190.71,222.65],[178.2,221.22,280.82,316.02],[284.17,328.26,248.78,290.84],[220.69,272.82,204.53,246.78],[367.91,389.95,198.89,224.27],[250.69,293.92,231.9,279.02],[299.08,338.03,194.77,224.16],[81.47,170.41,235.07,281.86],[163.52,195.82,194.98,217.28],[350.8,394.36,273.65,302.61],[309.42,356.41,221.79,266.69],[179.84,222.61,237.21,283.56],[150.92,181.19,208.89,251.28],[353.17,389.96,215.76,256.49],[11.41,251.83,339.83,710.94],[239.86,286.04,266.82,312.26],[192.75,227.64,191.13,223.64],[298.21,338.59,280.92,303.33],[2873.86,2926.43,293.93,347.12],[2084.1,2125.33,200.35,252.81],[3555.82,3600,214.67,277.1],[2400.39,2447.9,516.82,548.52],[2498.78,2567.54,164.21,212.28],[3197.67,3266.89,160.83,209.34],[3103.8,3182.53,427.57,477.05],[2165.93,2214.69,426.51,466.67],[2623.88,2691.99,398.09,431.82],[3370.96,3421.3,316.78,372.65],[2281.38,2345.29,204.83,253.58],[2714.62,2777.79,123.56,193.45],[3005.23,3080.32,160.5,207.59],[2426.58,2480.01,326.83,388.08],[2823.32,2880.47,451.21,484.14],[3374.06,3429.8,189.25,228.93],[3036.58,3090.74,298.55,368.98],[2883.94,2938.73,132.35,160.76],[2716.88,2772.82,273.01,338.52],[2290.58,2348.03,361.64,414.1],[2159.95,2227.41,282.32,337.49],[3164,3229.25,275.15,335.76],[2936.12,2999.04,416.15,449.76],[2572.35,2627.84,259.74,327.01],[2493.94,2562.02,433.05,494.53],[2398.31,2460.2,204.15,270.23],[3454.89,3520.23,249.41,301.74],[1996.1,2114.99,304.89,356.57],[3283.88,3353.18,251.11,311.67],[2612.75,2682.06,159.52,230.15],[2802.51,2858.65,189.18,252.18],[2959.79,3026.82,234.32,295.57],[2312.66,2362.35,460.28,526.76],[2737.69,2797.41,386.76,444.49],[3091.3,3165.2,212.15,271.1],[2383.61,2442.52,414.9,475.66],[2517.24,2577.67,333.84,394.7],[2171.05,2238.36,212.06,249.35],[2333.96,2402.7,277.75,345.42],[3485.31,3543.58,198.6,229],[2842.77,2903.46,371.81,422.15],[2469.72,2537.32,259.08,316.94],[3102.47,3171.85,334.38,394.78],[2112.47,2175.99,349.72,397.96],[2248.27,2317.05,287.85,338.98],[2638.99,2707.88,303.33,365.12],[2947.92,3002.82,298.98,367.72],[3351.49,3419.47,238.55,316.68],[2213.39,2264.18,355.07,405.36],[2948.74,3006.5,156.22,206.54],[2888.75,2946.92,205.05,263.94],[2793.83,2851.73,301.87,359.56],[2708.58,2759.88,197.51,272.12],[2796.5,2847.46,122.62,171.72],[3296.97,3342.27,186.14,239.83],[3207.57,3270.07,220.06,291.35],[2579.38,2607.88,446.51,489.6],[2246.5,2288.8,429.29,488.07],[2638.74,2696.67,239.59,303.61],[2495.26,2551.64,490.46,533.21],[3166.51,3215.51,348,394.11],[2102.2,2158.1,239.15,305.84],[2357.98,2415.34,358.95,424.36],[3024.03,3099.12,237.43,300.14],[2223.9,2289.24,214.06,290.89],[2559.7,2614.66,201.62,257.01],[3429.7,3494.53,199.76,254.14],[2878.86,2941.46,430.37,476.02],[3054.07,3101.12,366.44,408.93],[2554.13,2609.56,377.38,450.13],[2458.84,2511.37,381.79,449.47],[2680.28,2749.69,357.05,420.59],[3157.54,3209.92,171.03,230.38],[2643.87,2719.59,126.87,178.05],[2449.67,2512.01,454.48,504.45],[2572.2,2643.37,324.66,377.06],[3077.01,3149.49,263.32,327.53],[2446.22,2517.5,164.83,226.17],[2560.51,2641.38,90.2,202.03],[2770.76,2838.3,241.76,302.21],[2321.91,2387.36,404.34,475.17],[2405.4,2476.26,268.11,333.08],[2897.68,2960.57,342.02,401.73],[2357.29,2415.01,461.02,530.01],[2342.3,2401.65,212.49,272.04],[3518.77,3574.91,241.49,291.59],[2502.66,2562.23,209.36,279.21],[2794.8,2851.32,396.53,459.02],[2695.62,2748.43,416.67,453.43],[2743.52,2797.98,332.2,392.41],[2741.54,2815.03,177.96,224.18],[3071.31,3122.81,165.24,221.57],[2831.96,2890.78,240.48,289.76],[2775.95,2824.39,436.74,478.78],[2871.73,2922.12,159.94,211.84],[2981.99,3050.67,266.72,325.07],[2309.98,2369.03,242.87,306.17],[2106.49,2173.41,298.98,359.03],[2987.44,3043.46,177.5,252.46],[2170.25,2223.13,374.92,429.22],[3314.23,3380.21,225.22,291.29],[2520.96,2587.38,277.74,340.15],[3226.12,3294.99,266.9,308.61],[3144.79,3209.63,226.41,290.67],[2972.12,3015.51,353.52,400.51],[2451.52,2505.33,221.98,279],[2923.71,2982.26,249.27,302.99],[3416.8,3470.79,246.48,299.46],[2216.73,2273.35,296.87,357.83],[2118.7,2173.29,98.25,252.95],[3540.31,3600,184.64,242.12],[2505.44,2556.86,385.15,438.32],[2405.48,2463.37,374.84,430.38],[3252.22,3314.72,209.15,270.61],[2683.35,2748.94,250.17,317.18],[2290.48,2354.97,304.14,363.25],[2676.85,2742.11,155.27,214.18],[3479.09,3552.64,222.95,276.36],[2462.7,2527.61,312.87,365.82],[3118,3180.84,283.84,349.53],[2165.2,2229.89,329.83,380.93],[2840.56,2907.26,325.76,374.4],[2366.68,2431.82,245.86,310.6],[3136.47,3180.91,374.53,430.68],[2379.18,2438.71,195.2,231.73],[3038.99,3099.51,192.38,246.26],[3388.02,3481.02,295.35,354.78],[2697.96,2754.39,313.75,374.94],[2252.12,2305.71,336.48,391.39],[2627.12,2686.43,342.63,400.2],[2200.78,2252.73,402.04,449.84],[2148.41,2197.64,248.09,299.93],[2285.54,2334.38,405.23,465.59],[2601.8,2660.9,204.93,272.95],[3187.76,3255.24,183.26,242.1],[2374.45,2438.57,309.29,376.74],[2660.49,2712.17,200.24,255.15],[2620.86,2678.26,272.21,336.16],[2747.76,2812.11,221.5,279.22],[2786.83,2849.63,349.91,401.39],[3317.05,3385.98,363.08,432.34],[2839.86,2893.83,411.92,468.84],[2407.12,2455.19,464.34,518.9],[2818.07,2877.9,153.16,205.39],[2194.14,2249.24,235.63,304.35],[2440.67,2498.99,502.04,530.69],[2589.73,2636.28,421.17,456.92],[3061.98,3119.09,322.12,381.49],[3339.04,3391.11,128.74,240.44],[2934.75,2992.88,203.42,256],[2474.17,2532.93,354.11,403.3],[2257.31,2314.39,236.36,297.71],[2996.58,3046.86,320.08,368.1],[2887.93,2940.98,385.04,433.57],[2827.86,2886.99,281.88,330.14],[3114.94,3162.7,180.29,222.07],[3098.48,3142.09,380.65,459.22],[3253.7,3328.84,138.09,216.06],[2740.57,2777.95,436.84,472.79],[2541.33,2602.56,234.75,290.66],[2078.08,2119.03,252.72,314.05],[2767.73,2821.9,134.79,195.63],[2852.36,2898.69,199.08,249.83],[3383.49,3447.82,206.01,261.1],[2436.09,2494.6,419.23,471.09],[2550.16,2604.21,173.65,223.71],[2845.23,2891.23,116.57,165.76],[3339.46,3379.72,304.68,366.51],[2881.85,2926.36,252.15,295.49],[2904.39,2951.86,141.35,213.58],[2576.54,2637.46,373.91,424.81],[2917.83,2978.62,295.25,351.34],[2327.37,2380.7,337.59,405.57],[3170.38,3206.86,388.46,435.03],[2936.34,2986.59,363.15,418.62],[2530.21,2584.68,443.53,504.26],[2767.25,2816.01,282.86,342.82],[2244.66,2295.74,386.82,433.03],[2213.24,2262.12,443.28,480.16],[58.21,110.05,228.84,257.59],[0,25.57,184,249.34],[2.86,59.96,216.41,254.37],[2344.17,2490.34,81.41,155.56],[2248.57,2390.7,88.3,167.53],[3216.39,3305.69,355.79,444.16],[2314.01,2376.39,165.75,195.03],[3153.54,3309.58,132.3,161.21],[2698.94,2854.16,87.11,120.56],[1886.45,1907.14,377.93,397.17],[2017.1,2028.78,413.56,424.21],[1945.41,1965.6,422.02,435.45],[1859.59,1880.03,425.01,441.2],[1928.04,1946.45,358.26,376.8],[1975.69,1993.78,396.88,414.9],[1896.96,1922.83,419.54,436.56],[1980.15,1997.84,431.65,442.57],[1920.39,1939.26,388.72,412.84],[1879.27,1897.14,349.65,363.23],[1859.73,1872.28,391.03,406.01],[1951.36,1970.4,392,409.65],[1905.07,1924.24,354.64,374.61],[1866.72,1882.38,362.8,382.4],[1874.26,1894.9,406.75,429.12],[1989.95,2012,413.06,431.14],[1902.63,1921.64,393.39,413.87],[1965.84,1985.04,411.98,430.75],[1920.42,1941.78,410.95,433.49],[1878.9,1901.59,426.91,441.79],[1906.43,1926.93,374.44,396.27],[1932.86,1954.16,375.97,394.75],[1996.61,2012.87,428.7,438.92],[1868.63,1887.47,377.78,399.91],[1879.57,1900.11,361.45,380.66],[2008.56,2025.4,405.51,417.65],[1937.51,1956.29,406.03,424.88],[1917.36,1941.04,365.77,389.29],[1964.15,1981.24,429.1,442.27],[1865.34,1885.05,398.45,416.22],[1884.03,1904.15,395.62,413.3],[1926.41,1946.66,422.95,436.21],[1919.14,1937.66,353.12,366.59],[1963.22,1981.49,395.93,414.39],[1892.69,1910.71,409.3,430.53],[1951.7,1968.74,408.97,429.72],[1890.89,1906.87,351.89,369.16],[2005.19,2021.47,417.17,434.6],[1978.62,1996.77,414.55,434.03],[1858.52,1873.07,378.88,392.18],[1991.19,2009.49,403.98,414.05],[1937.76,1952.21,393.48,410.2],[1897.1,1915.71,368.37,386.9],[1910.02,1926.9,406.49,426.74],[1747.09,1760.39,368.31,384.61],[1757.99,1792.42,291.55,323.7],[1805.9,1817.71,370.26,382.18],[1771.22,1791.52,342.25,359.53],[1724.43,1753.55,325.1,351.02],[1775.31,1797.7,380.26,394.17],[1787.28,1803.57,355.78,376.72],[1766.39,1782.41,322.95,340.94],[1754.29,1777.66,357.58,375.12],[1724.55,1758.18,313.72,326.74],[1742.91,1751.72,394.56,400.41],[1760.8,1779.79,385.68,408.29],[1797.35,1814.48,380.87,392.53],[1748.36,1768.3,344.12,359.43],[1754.62,1769.77,316.03,332.49],[1773.43,1791.5,368.66,384.68],[1791.15,1808.84,370.3,390.07],[1763.98,1780.12,337.92,357.75],[1752.71,1768.63,331.79,344.97],[1759.35,1775.85,371.82,386.17],[1750.16,1761.74,387.68,397.7],[1774.97,1794.78,354.27,370.04],[1732.16,1756.81,322.54,335.78],[1721.8,1737.27,351.48,368.48],[1695.39,1703.7,374.08,385.54],[1697.34,1712.52,356.62,369.07],[1715.2,1731.92,368.04,382.88],[1728.91,1740.03,362.49,378.2],[1712.04,1724.96,347.44,358.39],[1735.3,1745.67,347.78,362.55],[1701.65,1716.24,368.26,385.26],[1722.38,1737.65,346.14,353.6],[1709.53,1727.23,357.54,372.42],[1853.97,1870.22,429.86,448.25],[1752.17,1768.73,411.28,422.27],[1847.68,1869,365.26,376.9],[1785.12,1805.96,462.76,473.31],[1806.3,1822.82,399.61,417.49],[1823.4,1841.04,453.86,469.48],[1850.42,1865.7,399.06,413.88],[1779.07,1798.93,424.74,447.64],[1813.28,1828.23,429.32,446.14],[1854.68,1873.51,458.02,469.55],[1780.54,1793.17,402.76,409.79],[1825.53,1843.93,384.32,400.6],[1831.43,1850.59,415.46,433.22],[1866.17,1877.52,414.67,428.58],[1793.09,1810.12,441.87,457.01],[1833.91,1851.01,435.02,455.04],[1764.79,1786.96,411.29,431.9],[1788.49,1804.62,409.7,429.56],[1806.16,1824,460.75,476.08],[1843.51,1861.96,375.77,393.49],[1813.22,1826.59,388.58,400.57],[1850.23,1867.98,413.82,431.08],[1796.42,1815.7,425.52,442.17],[1815.2,1833.15,413.09,430.52],[1838.45,1858.74,453.53,467.89],[1860.09,1876.92,443.72,462.85],[1830.24,1846.76,399.92,416.84],[1858.01,1871.99,366.46,381.72],[1782.03,1797.54,446.65,467.48],[1818.14,1837,442.81,460.4],[1792.8,1810.21,400.71,413.42],[1834.9,1851.56,368.12,389.48],[1818.09,1835.65,393.72,414.28],[1844.35,1861.04,442.21,458.86],[1840.94,1858.06,426.13,442.51],[1808.32,1824.15,447.51,461.64],[1842.87,1858.56,405.36,422.88],[1859.31,1873.88,406.34,421.28],[1802.37,1817.37,411.56,428.29],[1826.4,1841.45,428.13,448.08],[1795.82,1810.73,456.18,473.15],[1819.51,1831.81,468.09,476.74],[1801.4,1818.45,435.18,449.67],[1837.16,1852.61,390.2,406.53],[1778.3,1793.14,408.9,425.37],[1873.41,1882,408.3,415.69],[1851.56,1863.75,385.14,399.6],[1885.49,1895.6,469.83,486.27],[3116.85,3135.88,536.58,560.5],[3202.94,3217.95,484.53,498.58],[3178.23,3201.19,538.72,569.53],[3193.35,3211.75,506.84,528.55],[3150,3166.05,547.56,565.67],[3163.11,3176.37,524.69,536.75],[3191.85,3210.26,526.92,549],[3132.1,3157.48,542.28,558.09],[3206.08,3220.69,496.95,517.32],[3156.98,3180.33,536.07,557.54],[3197.01,3210.8,488.64,507.47],[3180.47,3198.96,516.77,537.49],[3108.62,3124.69,553.25,562.24],[3168.8,3192.31,528.73,546.1],[3046.24,3074.19,513.04,533.27],[3091.51,3107,469.92,484.35],[3080.72,3095.87,535.89,559.11],[3061.96,3077.23,481.99,493.12],[3061.03,3081.58,542.52,568],[3043.22,3053.09,494.17,504.92],[3077.7,3098.06,483.03,499.82],[3072.3,3088.73,509.17,526.48],[3062.73,3085.95,523.29,548.76],[3062.69,3081.27,491.38,513.93],[3075.94,3093.89,478.27,491.72],[3080.45,3109.19,521.41,536.76],[3051.61,3068.75,488.86,502.57],[3046.74,3068.21,501.16,518.9],[3203.29,3227.37,455.82,477],[3240.24,3288.56,444.75,470.76],[3194.14,3211.9,471.26,485.99],[3209.94,3225.75,444.84,456.2],[3223.9,3247.04,464.08,480.68],[3219.14,3241,450.34,468.06],[3107.24,3120.25,560.34,580.52],[3036.83,3114.75,574.67,657.42],[3086,3108.43,560.63,578.09],[3128.13,3147.51,554.46,567.52],[3120.11,3133.17,559.76,572.79],[2484.71,2512.7,585.69,616.91],[2742.29,2771.35,617.37,637.14],[2563.15,2582.35,797.74,819.24],[2606.04,2633.21,664.5,694.68],[2527.2,2553.27,703.86,735.6],[2567.13,2592.4,545.05,576.54],[2415.88,2435.59,634.26,649.87],[2680.55,2710.43,655.47,684.69],[2537.85,2570.98,632.51,666.54],[2511.66,2542.78,530.69,546.92],[2627.49,2651.68,603.13,622.49],[2481.91,2506.28,656.48,683.55],[2581.77,2610.7,723.7,748.35],[2536.98,2565.77,585.35,613.72],[2544.8,2574.61,750.89,783.2],[2439.08,2464.77,601.78,619.27],[2686.64,2716.66,617.6,636.05],[2563.45,2592.17,680.57,712.66],[2585.88,2616.53,610.94,644.81],[2640.77,2668.25,684.62,707.8],[2644.46,2673.74,632.78,662.74],[2714.61,2742.86,647.41,674.14],[2443.21,2472.5,633.32,652.1],[2493.85,2530.59,625.37,650.93],[2515.32,2546.41,666.78,702.71],[2574.45,2602.23,768.36,794.21],[2516.24,2546.39,557.04,583.09],[2584.31,2610.67,580.41,609.75],[2607.12,2633.79,694.45,725.36],[2567.28,2597.06,652.33,681.05],[2408.44,2423.92,601.42,614.78],[2541.01,2574.9,529.46,560.05],[2469.29,2499.64,608.2,639.88],[2550.31,2585.65,721.03,750.24],[2614.99,2645.38,619.64,649.86],[2545.39,2575.54,555.33,586.21],[2490.11,2513.29,559.56,586.22],[2524.99,2554.53,609.41,641.18],[2632.96,2660.68,654.54,687.17],[2552.42,2586.01,619.02,644.4],[2461.42,2491.3,581.74,610.82],[2527.53,2564.58,683.68,716.4],[2545.06,2578.69,662.17,692.77],[2672.38,2704.47,628.93,656.92],[2660.48,2687.88,618.43,639.05],[2709.84,2731.69,667.05,794.92],[2712.79,2744.83,624.52,648.09],[2596.26,2623.72,636.64,665.48],[2562.08,2590.87,740.09,773.86],[2495.77,2527.71,675.26,704.31],[2654.92,2685.68,667.91,694.51],[2516.56,2546.02,639.9,668.49],[2600.42,2629.45,595.86,626.19],[2555.36,2583.62,774.47,805.16],[2425.24,2453.69,618.79,647.1],[2580.18,2609.66,700.68,727.87],[2511.31,2539.33,583.94,612.91],[2697.71,2725.53,632.89,668.17],[2560.73,2586.81,574.1,602.47],[2469.96,2498.35,638.01,664.02],[2584.87,2617.31,678.12,706.09],[2533.39,2562.08,728.66,759.1],[2498,2531.79,605.58,630.1],[2449.25,2473.57,606.59,635.48],[2496.17,2523.16,649.52,676.59],[2503.29,2525.97,540.91,570.3],[2588.62,2603.48,747.56,773.35],[2609.14,2629.84,722.16,741.32],[2573.8,2600.97,599.15,628.51],[2522,2547.99,534.72,562.5],[2569.67,2600.36,629.57,654.19],[2630.56,2648.73,699.14,724.16],[2550.57,2580.57,697.61,724.04],[2657.75,2684.8,645.24,672.36],[2634.62,2662.16,614.7,640.49],[2732.97,2751.51,631.94,657.09],[2618.44,2650.71,674.69,701.58],[2590.04,2614.46,653.9,680.06],[2419.49,2445.56,605.03,627.44],[2497.16,2527.8,569.33,596.32],[2616.64,2646.22,644.65,671.48],[2579.17,2598.64,792.91,810.43],[2550.7,2575.93,598.94,625.01],[2527.7,2558.03,568.73,595.46],[2596.97,2739.3,807.36,840.76],[2597.03,2612.43,801.7,817.38],[1904.5,1925.12,429.2,440.53],[2067.68,2086.04,458.23,472.89],[1956.24,1972.06,504.87,520.81],[1981.51,2007.61,438.32,452.63],[2028.56,2082.36,509.58,546.47],[1916.57,1933.67,471.36,487.72],[1993.1,2015.11,474.73,494.51],[1866.03,1877.68,448.26,461.97],[1937.89,1963.57,436.31,461.12],[2025.34,2049.3,458.85,477.05],[1963.72,1985.88,462.05,474.87],[1891.73,1912.89,448.56,466.27],[1944.07,1963.64,477.93,494.51],[2050.21,2066.37,478.37,510.33],[2024.16,2054.5,482.25,502.12],[2002.23,2029.41,442.33,466.77],[2003.39,2019.12,504,523.48],[1964.35,1985.17,487.27,506],[1913.78,1934.6,449.31,471.66],[1962.93,1984.14,438.58,459.92],[1877.11,1895.69,435.48,451.64],[1923.02,1948.4,433.36,450.57],[1988.52,2011.36,450.69,476.14],[1947.83,1970.85,431.36,443.53],[2048.29,2068.32,458.66,479.83],[2008.61,2031.78,464.48,488.29],[1927.14,1946.2,463.67,481.86],[2017.01,2063.12,524.31,550.68],[2010.26,2027.27,486.82,510.42],[1904.07,1926,439.75,462.07],[2012.02,2030.75,509.55,531.59],[2031.02,2054.75,471.88,494.29],[1901.07,1920.99,461.84,477.2],[1983.32,2001.87,469.16,484.35],[1949.1,1969.26,486.98,506.44],[1954.11,1974.54,452.01,469.87],[2060.3,2080.17,468.47,481.81],[1973.65,1995.62,447.4,469.65],[1874.97,1893.63,447.43,462.09],[1892.38,1909.57,431.43,449.35],[1866.18,1878.49,440.16,448.9],[2022.27,2039.72,500.89,516.35],[1931.41,1949.16,480.49,494.61],[1992.9,2011.35,492.86,507.13],[1937.76,1956.52,517,541.99],[1919.22,1939.15,517.79,532.59],[1881.41,1897.2,493.52,511.22],[1881.34,1898.27,487.37,499.45],[1732.84,1753.36,484.14,500.43],[1823.4,1843.37,475.3,501.84],[1780.45,1796.46,513.67,526.58],[1627.48,1717.62,520.87,573.56],[1773.04,1790.02,466.08,478.49],[1743.74,1759.88,523.92,539.91],[1707.08,1721.56,464.16,476.34],[1795.86,1812.53,482.53,500.1],[1766.73,1781.26,488.99,504.83],[1706.02,1720.94,490.77,507.22],[1732.22,1746.32,463.37,472.9],[1723.5,1738.84,508.93,526.71],[1759.15,1776.1,509.63,522.43],[1749.57,1765.97,468.87,486.84],[1801.4,1818.97,471.55,485.19],[1717.47,1734.06,473.71,493.56],[1743.31,1759.34,497.91,515.89],[1783.36,1799.91,478.2,496.74],[1769.07,1783.14,519.98,533.2],[1718.66,1736.87,491.71,510.14],[1786.79,1816.23,497.37,515.48],[1487.19,1724.33,504.78,530.66],[1810.75,1834.74,475.54,507.31],[1750.68,1767.45,486.51,504.9],[1772.63,1787.99,504.01,521.53],[1730.95,1744.68,524.57,539.94],[1764.79,1781.12,468.88,484.17],[1732.71,1751.98,472.01,486.99],[1717.82,1732.34,462.07,473.6],[1786.61,1802.78,470.33,484.28],[1736.89,1750.42,512.94,528.83],[1757.84,1774.24,464.83,473.44],[1711.01,1718.99,475.76,491.16],[1729.96,1744.79,499.54,515.55],[1716.44,1731.55,518.06,530.01],[1745.71,1759.06,464.6,475.49],[1778.79,1795.87,491.95,506.49],[1757.46,1771.37,520.67,533.04],[1755.49,1772.28,479.4,494.01],[1749.79,1762.78,511.72,527.63],[1721.47,1738.23,466.21,481.77],[1757.98,1776.05,498.19,510.98],[1771.74,1785.36,478.38,493.01],[1849.41,1879.88,290.3,320.03],[2093.08,2110.77,192.87,206.88],[1941.98,1983.81,206.85,240.17],[2029.94,2058.48,280.49,301.76],[1945.47,1971.25,316.48,339.98],[2025.05,2062.09,188.35,216.55],[1896.71,1929.77,246.69,272.67],[2089.84,2115.7,257.22,280.03],[1994.33,2019,243.09,272.22],[1945.38,1981.6,266.13,293.91],[2051.05,2084.52,231.3,261.71],[1897.41,1929.05,294.4,326.09],[2025.02,2054.48,214.67,244.17],[2055.53,2089.13,189.74,215.41],[1995.4,2027.31,204.28,229.23],[1917.59,1958.83,216.63,256.1],[1870.28,1901.04,261.79,292.02],[1970.94,2002.78,289.82,330.85],[2063.04,2089.84,258.58,289.9],[1908.75,1951.51,330.49,354.3],[1926.49,1954.98,285.01,316.58],[2002.81,2030.94,271.71,301.89],[2083.89,2100.09,206.37,238.71],[1969.49,1997.92,236.66,272.28],[2026.81,2060.35,248.15,274.05],[1846.45,1874.02,270.33,295.4],[1921.61,1951.76,254.05,287.91],[2077.91,2103.96,235.47,268.96],[1873.19,1899.45,298.55,319.82],[2034.91,2066.63,200.01,235.01],[1898.41,1930.18,271.28,296.08],[1967.8,2002.36,197.43,217.2],[1975.83,2004.38,215.78,244.76],[2080.01,2103.5,269.02,292.6],[1944.41,1973.26,235.83,268.01],[2016.23,2045.17,262.97,296.79],[2000.74,2026.75,220.31,246.08],[2060.14,2085.94,211.81,236.22],[2074.31,2098.05,188.73,208.57],[1919.23,1950.33,309.42,336.95],[1949.67,1975.29,291,318.69],[1995.37,2034.6,191.36,214.81],[1876.95,1906.91,279.7,304.84],[2057.27,2081.21,282.94,297.55],[2044.8,2066.86,260.81,288.51],[1591.51,1625.62,237.95,252.52],[1554.6,1581.49,235.33,252.74],[1642.99,1736.13,188.25,286.06],[1572.52,1598.21,238.07,263.49],[1619.51,1645.26,245.93,264.92],[1624.91,1654.36,234.63,250.29],[1595.51,1620.55,249.2,266.03],[1944.59,1992.97,114.4,156.53],[1904.84,1931.18,101.55,117.97],[1983.28,2015.52,107.66,123],[1957.02,1989.13,99.33,122.1],[1927.93,1959.49,101.18,128.19],[2040.11,2136.4,94.88,113.74],[1978.02,2009.78,92.3,106.65],[2006.52,2042.79,92.89,108.11],[1882.63,1911.89,322.49,349.7],[1833.46,1909.57,331.75,1444.56],[2001.54,2055.81,113.72,135.55],[2038.03,2061.13,368.39,393.29],[2182.58,2200.54,410.49,424.67],[1941.24,1953.62,359.87,384.79],[2072.05,2088.83,445.86,462.65],[2051.09,2081.86,303.3,317.1],[2112.66,2134.1,358.46,380.39],[2002.43,2026.67,431.44,453.11],[2133.75,2160.44,439.75,456.17],[2009.25,2021.05,326.43,348.06],[2092.83,2122.18,403.45,426.66],[1984.43,2003.25,375.44,403.87],[2069.99,2094.92,334.47,357.5],[2141.18,2166.29,395.29,418.9],[2045.59,2074.07,406.68,435.99],[2075.09,2103.28,374.01,397.28],[1966.56,1988.34,351.62,366.75],[2031.78,2057.33,325.73,347.78],[2034.86,2055.91,445.1,463.46],[2015.59,2039.99,396.5,419.37],[2004.43,2027.74,356.04,379.39],[1948.1,1973.56,383.5,399.07],[2018.32,2049.28,304.29,320.86],[2158.23,2182.92,417.57,449.92],[2072.09,2098.97,416.83,443.21],[2105.27,2131.36,379.32,405.94],[2093.02,2114.85,340.42,359.06],[2118.75,2143.39,416.01,438.8],[2062.53,2093.92,395.16,422.61],[2052.59,2077.8,352.97,379.83],[2158.7,2182.98,395.7,408.26],[2057.67,2080.9,313.85,338.96],[2026.13,2053.55,416.63,446.16],[1983.51,2010.01,355.43,377.7],[2028.77,2057.76,347.02,370.38],[2092.19,2114.28,355.22,385.71],[2035.18,2062.23,390.45,418.63],[2130.05,2154.71,376.42,402.34],[2048.8,2080.6,428.49,452.81],[1946.98,1969.32,354.35,369.7],[2095.97,2120.99,425.33,442.06],[2015.57,2038.99,376.64,398.36],[2052.36,2078.68,377.39,406.79],[2015.26,2038.37,335.32,360.94],[1967.25,1990.71,365.87,388.18],[2040.41,2063.27,304.82,331.87],[1990.98,2017.02,395.99,408.27],[2086.65,2112.14,385.62,413.19],[2118.73,2143.54,395.2,417.47],[2014.96,2035.82,322.4,337.06],[2015.85,2033.99,414.23,435.08],[2162.59,2187.57,403.94,426.54],[2049.73,2071.78,331.74,357.86],[2140.85,2162.66,417.31,440.5],[2075.83,2098.13,352.87,375.38],[2023.32,2044.16,359.87,385.65],[2016.55,2045.52,439.01,461.66],[2181.9,2201.6,399.39,410.86],[2080.48,2099.58,437.14,454.52],[2115.22,2141.53,433.67,450.08],[1947.28,1968.86,366.83,390.7],[2052.78,2073.7,449.31,463.16],[1999.8,2018.4,374.23,398.26],[1972.93,1991.64,387,406.11],[2279.24,2323.88,728.81,778.51],[2056.63,2085.42,493.37,517.84],[2507.56,2548.92,515.26,533.9],[2271.23,2303.88,481.55,505.99],[2165.66,2201.25,603.75,640.98],[2380.58,2414.8,611.06,647.51],[2271.06,2308.19,584.52,616.64],[2155.64,2199.34,489.83,533.66],[2363.85,2394.09,517.24,540.61],[2203.97,2235.09,687.63,721.62],[2444.27,2481.39,552.66,581.98],[2357.13,2391.57,684.15,715.57],[2269.61,2306.65,650.91,691.55],[2217.59,2252.5,536.12,571.99],[2226.88,2253.06,748.4,774.02],[2142,2171.55,560.35,593.09],[2328.84,2373.29,559.02,591.39],[2214.02,2247.04,467.64,488.59],[2110.56,2144.88,479.81,504.71],[2222.45,2255.77,611.03,646.57],[2281.64,2323.81,525.26,561.8],[2327.82,2367.12,643.13,676.34],[2380.69,2417.46,555.55,590.24],[2232.64,2270.52,500.91,532.38],[2088.93,2125.47,510.55,539],[2310.17,2347.51,688.79,721.27],[2471.89,2508.42,515.49,545.53],[2243.64,2281.03,696.26,728.13],[2176.42,2214.31,528.68,572.34],[2193.09,2221.87,638.12,675.84],[2233.53,2274.41,571.6,611.87],[2310.27,2346.13,603.4,635.12],[2193.34,2229.73,578.17,606.81],[2419.03,2449.89,583.09,606.13],[2341.99,2382.32,606.6,643.98],[2236.59,2271.15,658.43,690.93],[2480.57,2510.5,549.23,583.94],[2323.68,2364.26,526.28,560.5],[2364.88,2398.45,660.28,686.45],[2269.68,2306.35,614.97,653.84],[2122.76,2165.23,503.69,554.31],[2193.03,2237.86,504.85,545.14],[2249.86,2287.29,542.22,579.53],[2415.05,2448.04,537.71,559.65],[2143.91,2168.95,591.46,626.29],[2355.33,2392.53,537.12,578.24],[2278.61,2312.38,691.46,729.06],[2363.72,2400.46,576.57,619.24],[2294.41,2329.16,638.4,666.62],[2154.4,2195.93,569.28,608.09],[2250.44,2283.63,741.78,769.67],[2217.57,2248.27,711.08,749.86],[2060.44,2113.29,479.08,512.75],[2297.02,2329.93,557.97,589],[2384.25,2416.42,527.12,557.56],[2265.5,2298.08,500,542.97],[2407.89,2433.2,615.72,649.41],[2143.18,2178.9,479.01,506.18],[2443.51,2474.87,524.22,553.45],[2240.52,2272.98,472.4,502.42],[2334.58,2373.12,665.7,701.74],[2296.24,2336.7,664.65,699.33],[2064.24,2091.63,509.37,534.4],[2196.59,2236.18,604.08,639.48],[2307.01,2345.28,719.13,776.95],[2199.86,2217.58,464.24,472.54],[2171.49,2198.28,638.53,671.87],[2337.76,2366.33,700.19,730.49],[2188.37,2223.03,483.52,511.25],[2494.03,2520.55,518,559.52],[2189.27,2214.17,669.41,699.39],[2156.01,2180.12,526.76,570.47],[2247.07,2281.86,631.4,664.36],[2310.49,2344.71,533.49,573.76],[2361.51,2399.99,625.07,660.77],[2207.78,2237.81,660.44,689.97],[2156.37,2180.21,618.51,647.99],[2332.87,2367.8,589.57,619.97],[2442.03,2481.51,579.61,604.6],[2463.39,2495.3,537.31,574.23],[2257.39,2293.45,675.9,708.35],[2414.4,2446.61,556.67,586.67],[2396.37,2423.36,585.95,620.95],[2103.21,2141.79,498.13,536.07],[2267.46,2303.44,713.03,747.21],[2238.07,2279.79,602.4,633.2],[2220.89,2249.63,483.51,515.33],[2265.92,2300.06,555.33,592.48],[2236.39,2277.58,524.34,554.67],[2190.68,2224.64,544.1,580.4],[2218.5,2249.65,638.53,670.25],[2243.53,2273.44,722.31,751.67],[2219.3,2251.13,569.69,605.56],[2343.85,2367.41,517.43,534],[2224.51,2258.38,678.22,713.53],[2305.85,2335.47,579.8,612.32],[2775.38,2795.38,658.54,680.58],[2799.79,2820.73,824.73,843.62],[2865.98,2885.66,729.86,751.93],[2777.26,2804.88,740.16,765.74],[2841.61,2867.9,666.34,692.07],[2721.75,2739.02,673.59,698.75],[2845.38,2868.74,780.88,814.34],[2768.62,2786.98,614.62,629.65],[2742.15,2755.97,720.31,742.85],[2813.01,2834.54,706.09,731.61],[2780.77,2800.9,784.5,810.78],[2822.12,2848.4,750.92,775.61],[2768.51,2794.97,701.22,728.77],[2741.34,2760.17,640.76,663.29],[2874.88,2894.72,765.54,788.66],[2810.6,2830.2,674.14,689.81],[2846.08,2865.93,691.21,720.59],[2748.28,2770.75,672.59,700.81],[2847.88,2879.74,753.77,779.82],[2840.17,2862.14,720.45,746.42],[2766.81,2787.56,626.33,651.92],[2787.88,2812.1,693.32,713.52],[2781.99,2804.29,807.16,835.08],[2859.29,2879.91,672.74,696.71],[2729.09,2752.22,697.25,720.31],[2800.64,2826.86,726.26,748.42],[2797.96,2825.96,761.02,780.39],[2824.01,2847.11,774.49,799.92],[2750.05,2773.86,624.77,646.3],[2827.31,2855.46,681.35,702.71],[2778.98,2805.93,717.32,744.66],[2752.48,2779.32,645.2,673.52],[2875.16,2893.4,744.01,766.79],[2753.82,2779.97,723.13,745.3],[2779.4,2799.65,760.12,785.54],[2745.82,2771.05,699.64,727.76],[2768.73,2793.59,679.3,702.51],[2730.71,2755.44,659.2,682.86],[2808.59,2830.26,689.1,709.42],[2861.86,2885.12,773.95,796.77],[2823.19,2847.26,732.52,752.53],[2834.39,2861.89,760.63,788.82],[2845.24,2875.98,735.9,759.18],[2793.41,2817.4,708.16,732.05],[2828.23,2850.33,701.1,719.58],[2803.62,2827.22,746.87,768.28],[2851.82,2871.24,715.73,736.42],[2757.87,2782.75,666.79,688.28],[2730.98,2753.48,681.72,702.35],[2792.11,2813.85,678.76,694.14],[2823.46,2843.19,671.75,685.91],[2825.53,2851.32,716.37,734.21],[2925.04,2957.38,921.55,941.71],[2954.36,2997.25,785.77,852.19],[2879.85,2901.75,857.55,902.98],[2961.83,2990.06,874.51,908.35],[2916.28,2940.71,860.32,887.57],[2899.04,2912.46,911.54,930.87],[2973.15,3002.53,839.39,857.68],[2915.6,2940.9,885.37,912.44],[2948.36,2974.55,900.73,940.67],[2956.09,2979.35,851.23,881.35],[2935.42,2963.46,881.01,905.63],[2936.99,2961.46,845.51,864.47],[2899.72,2926.98,871.82,897.59],[2888.07,2916.72,891.68,916.62],[2911.1,2934.33,907.02,935.72],[2937.57,2961.18,862.37,882.96],[2930.57,2952.76,899.33,925.27],[2795.31,2829.66,906.59,933.34],[2750.58,2770.52,840.97,861.11],[2839.93,2859.1,945.92,959.28],[2784.35,2817.76,864.17,888.21],[2827.87,2856.35,903.32,935.24],[2811.66,2850.11,883.29,914.86],[2756.98,2790.19,860.04,894.37],[2782.96,2816.47,885.74,917.99],[2817.36,2843.18,925.14,954.99],[2766.95,2791.01,847.48,864.86],[2839.55,2882.89,914.89,948.7],[3176.37,3209.77,967.95,991.06],[3073.79,3127.58,899.52,937.72],[3153.7,3197.43,906.36,937.43],[3137.94,3168.07,923.08,969.19],[3188.94,3209.77,923.2,950.07],[3166.78,3196.13,936.37,972.3],[3078.42,3141.37,917.58,980.18],[3125.46,3153.34,903.58,926.68],[3155.43,3178.51,921.16,946.54],[3191.73,3209.77,948.49,970.27],[2987.57,3021.33,902.14,937.86],[3032.45,3088.8,862.63,909.09],[2990.23,3018.35,936.56,988.02],[2996.34,3063.44,886.46,924.74],[3009.03,3072.69,923.46,960.27],[2825.88,2862.94,866.32,892.92],[2796.45,2822.68,833.05,858.64],[2814.13,2834.94,837.92,868.92],[2807.01,2829.7,856.34,880.09],[2876.68,2913.19,962.28,982.83],[2851.18,2879.92,958.81,1005.65],[2930.14,2992.04,968.35,991.07],[2911.97,2941.25,957.26,984.47],[2997.16,3057.8,749.5,795.67],[3003.34,3025.29,691.72,734.48],[2997.56,3022.9,729.75,761.08],[3004.95,3051.21,787.31,841.41],[3042.38,3069.22,820.14,862.68],[3038.08,3064.63,784.43,823.14],[2989.42,3111.82,970.63,1009.21],[3140.6,3189.16,1220.16,1260.83],[2933.85,2967.7,1106.68,1149.08],[3214.68,3254.62,1000.5,1064.77],[3306.81,3336.31,1171.69,1209.07],[3047.42,3094.26,1037.24,1072.16],[2975.01,3022.83,1217.99,1251.38],[3046.39,3100.02,1148.01,1191.99],[3239.85,3295.79,1262.8,1291.36],[3204.83,3254.05,1123.52,1165.55],[3122.82,3169.32,1091.8,1139.38],[3134.89,3169.84,1010.3,1058.04],[2999.44,3056.24,1089.95,1138.65],[3279.5,3316.44,1100.42,1151.58],[3231.12,3282.68,1186.81,1228.11],[3144.13,3192.25,1155.9,1194.07],[2963.46,3024.05,1162.1,1206.18],[3170.39,3216.31,1063.98,1116.44],[3184.54,3238.95,1222.61,1270.05],[3281.36,3314.51,1222.7,1277.38],[3057.12,3103.98,1082.17,1125.13],[3086.36,3124.87,1185.57,1220.33],[3021.55,3057.42,1181.55,1240.02],[3239.08,3285.15,1061.1,1105.08],[3106.51,3147.85,1046.68,1097.17],[3096.7,3150.14,1138.17,1192.57],[3191.14,3237.23,1178.15,1224.53],[2947.11,2979.21,1185.26,1226.04],[3015.49,3055.83,1052.44,1090.31],[3252.11,3303.63,1134.57,1182.24],[2960.45,3005.5,1098.32,1131.92],[3015.38,3063.19,1127.58,1184.89],[3163.9,3208.06,1108.33,1156.67],[0,2970.77,860.67,1343.41],[3055.57,3108.96,1117.48,1159.85],[3137.5,3182.48,1055.93,1108.77],[3235.3,3283.83,1224.56,1264.14],[3119.9,3164.43,1179.27,1227.76],[3093.88,3137.68,1009.82,1054.55],[3299.79,3485.85,1054.62,1174.35],[3197.22,3243,1261.51,1301.27],[3270.38,3311.58,1168.28,1227.19],[3202.67,3248.34,1082.63,1125.96],[3238.61,3284.1,1101.12,1145.7],[2977.74,3024.41,1185.58,1239.53],[3158.74,3200.1,1188.65,1238.97],[2987.72,3024.88,1123.82,1169.56],[3225.52,3270.93,1150.11,1198.2],[3090.49,3129.64,1092.46,1144.94],[3055.03,3095.5,1188.73,1224.55],[3184.66,3227.67,1143.26,1187.3],[2954.73,2990.5,1127.23,1173.06],[2532.36,2976.76,1222.7,1431.89],[3025.58,3069.44,1066.8,1125.66],[3296.39,3330.85,1203.71,1234.28],[3206.65,3248.19,1046.15,1087.03],[3064.96,3110.8,1047.99,1097.1],[3135.65,3182.51,1121.94,1168.02],[3144.88,3258.36,711.91,966.57],[3263.27,3481.94,950.13,1057.51],[3208.49,3245.08,962.36,994.28],[3237.3,3430.43,830.21,985.08],[3388.32,3509.81,1340.6,1447.5],[3520.57,3543.97,1305.02,1331.18],[3483.71,3588.44,1314.23,1397.2],[3540.04,3585.64,1266.27,1316.14],[3470.21,3600,1061.49,1295.47],[3246.06,3284.85,1297.12,1336.4],[919.7,1000.06,342.47,435.82],[389.94,441.06,203.46,241.88],[612.77,685.12,374.77,410.07],[1202.01,1243.83,346.68,389.9],[733.1,803.94,210.56,267.56],[571.67,623.77,201.81,252.06],[919.46,987.67,201.38,252.51],[1058.43,1130.93,275.18,328.79],[768,849.25,335.99,410.07],[463.12,530.5,303.51,380.46],[1047.23,1101.25,403.75,451.41],[668.69,744.47,274.51,342.74],[568.9,633.19,298.63,354.99],[824.59,902.93,228.2,294.27],[472.62,531.09,193.4,258.14],[389.98,463.52,273.54,314.38],[665.76,734.53,211.46,266.87],[1102.61,1164.72,324.09,397.26],[958.49,1031.5,423.04,482.71],[846.25,936.47,318.47,380.94],[683.79,774.13,372.57,410.07],[998.95,1057.71,314.11,389.29],[507.08,582.8,350.94,416.87],[825.13,877.73,179.98,220.78],[742.18,817.75,265.42,338.91],[996.58,1061.94,264.81,325.66],[1129.28,1190.59,295.08,347.62],[829.61,891.46,368.37,419.64],[522.85,576.37,246.14,299.4],[429.17,485.31,231.14,299.01],[620.09,685.4,311.17,384.24],[618.32,694.64,250.63,313.55],[690.36,770.95,213.96,301.4],[719.89,788.3,312.64,393.42],[799.17,871.27,276.86,358.49],[1038.21,1107.18,356.91,406.35],[987.26,1056.36,384.38,459.38],[437.52,490.58,199.24,235],[859.32,926.2,193.86,260.54],[570.99,632.71,352.49,410.07],[882.55,946.92,362.42,422.53],[669.17,726.87,337.11,403.62],[795.06,862.22,201.04,277.42],[459.57,526.37,250.18,308.67],[1036.62,1114.24,300.14,361.95],[1154.89,1211.9,340.38,409.32],[520.75,575.78,297.98,355.27],[525.38,576.87,196.57,251.49],[619.01,673.66,209.9,257.11],[389.96,432.39,230.52,285.8],[1091.38,1144.49,377.51,421.29],[572.56,626.65,246.99,302.83],[1509.56,1583.1,99.88,172.22],[1086.97,1135.58,108.42,140.71],[1305.64,1375.95,256.75,302.04],[1277.74,1344.3,69.03,129.82],[1384.92,1455.62,135.43,208.6],[1617.19,1686.04,81.61,98.37],[1237.74,1309.13,155.54,228.98],[1393.33,1485.3,63.66,101.63],[1179.99,1240.99,78.41,150.93],[1457.61,1523.49,169.41,228.18],[1306.49,1390.47,174.79,227.99],[1388.52,1444.16,206.38,262.95],[1481.51,1559.03,63.98,116.37],[1322.5,1405.52,67.19,138.78],[1521.58,1585.23,166.04,215.27],[1439.94,1510.23,89.24,170.94],[1260.35,1311.99,224.41,280.15],[1554.23,1626.83,115.25,173.15],[1550.44,1627.39,70.83,129.33],[1280.03,1346.36,117.52,191.91],[1221.47,1288.1,76.27,106.54],[1124.81,1195.13,80.83,114.79],[1224.44,1297.34,101.68,164.34],[1342.09,1394.61,205.35,284.46],[1396.16,1457.56,76.79,147.49],[1132.4,1187.56,111.45,140.83],[1473.61,1547.16,122.46,200.87],[1069.43,1101.16,111.96,131.35],[1288.22,1346.39,202.53,268.82],[1336.25,1389.57,128.78,193.7],[1399.26,1464.84,169.34,238.78],[946.83,1039.42,161.81,205],[1118.28,1187.3,206.07,276.3],[1017.01,1080.91,215.77,266.3],[898.95,950.1,161.45,200.29],[1052.23,1130.26,182.22,236.1],[1072.06,1153.5,225.76,286.66],[1003.25,1063.97,172.44,227.72],[978.69,1058.67,69.46,142.04],[1138.72,1189.14,70.9,87.71],[880.43,933.83,77.68,93.68],[1054.43,1141.63,68.83,109.63],[887.91,989.34,110.78,138.71],[930.61,986.44,71.7,122.47],[728.66,800.06,179.33,214.28],[608.62,658.44,166.15,207.57],[652.63,728.8,167.14,218.7],[698.72,755.1,162.29,202.48],[1106.26,1202.93,407.34,465.29],[1052.87,1107.02,419.84,450.02],[541.22,598.78,140.64,189.15],[592.08,646.79,157.19,185.22],[865.68,950.81,86.24,118.55],[798.06,869.94,86.13,114.1],[743.72,1006.66,106.37,155.42],[569.59,790.42,112.34,156.04],[1205.97,1273.83,379.94,433.82],[772.44,836.96,132.4,187.28],[927.76,998.17,239.72,278.55],[833.84,898.04,143.55,180.34],[661.48,686.82,618.75,643.37],[1004.3,1028.31,803.76,827.65],[830.97,867.21,707.64,739.76],[769.22,804.6,601.06,627.12],[932.94,965.21,734.83,760.39],[743.01,760.34,689.06,710.38],[896.2,930.1,674.17,698.63],[628.75,645,573.46,586.67],[708.59,739.91,582.22,600.84],[798.54,823.96,654.1,684.75],[948.68,979.66,795.32,819.76],[724.43,755.19,625.69,652.9],[877.23,909.33,737.13,764.85],[782.33,815.79,703.85,733.33],[689.33,705.74,656.26,712.83],[662.55,686.64,579.49,602.11],[752.82,788.35,640.57,674.57],[733.36,773.76,586.02,616],[933.6,965.5,771.85,804.16],[865.87,896.73,707.7,733.64],[903.42,922.73,710.82,736.56],[770.46,791.28,675,704.79],[799.91,828.61,624,657.13],[698.79,727.1,599.53,627.34],[903.93,932.05,755.95,777.84],[805.23,838.4,681.72,717.83],[733.44,762.21,650.71,685.79],[749.98,781.1,609.22,646.53],[806.31,845.07,715.64,743.41],[978.08,1005.51,803.8,827.84],[646.42,672.01,600.46,630.31],[844.99,883.42,720.73,754.18],[758.38,787.89,698.77,721.76],[685.02,712.77,585.28,607.43],[776.71,802.13,625.39,654.24],[908.53,935.14,735.86,757.38],[950.02,968.7,747.08,780.63],[724.88,755.98,596.1,629.14],[671.88,699.95,596.04,619.71],[705.59,726.46,626.18,651.33],[616.43,654.91,584.55,611.07],[891.2,915.02,690.59,720.31],[676.95,698.2,639.28,660.88],[718.62,746.93,644.97,667.76],[747.47,772.27,668.85,702.09],[641.56,666.31,572.87,589.76],[788.79,815.28,676.25,706.12],[772.1,800.15,653.16,680.94],[927.98,952.87,753.69,780.25],[687.79,711.02,612.58,633.63],[912.06,932.65,684.47,713.35],[882.26,910.58,717.71,741.68],[1016.25,1059.84,644.36,722.9],[950.53,987.6,667.99,685.63],[985.83,1029.85,630.73,707.34],[1043.45,1072.45,672.67,701.2],[1055.11,1093.05,680.41,719.74],[1092.03,1205.7,702.04,779.92],[1068.72,1098.83,704,723.95],[1092.6,1132.04,913.61,951.07],[1416.22,1452.03,963.95,1010.24],[1249.89,1280.2,1209.66,1237.42],[1265.47,1293.88,848.8,879.67],[1247.66,1289.32,1020.36,1070.17],[1068.41,1101.78,773.68,803.55],[1367.18,1395.06,1103.1,1129.83],[1154.34,1195.36,815.31,858.82],[1009.78,1031.15,864.6,896.53],[1202.92,1243.43,923.61,960.66],[1308.46,1347.62,943.67,974.32],[1145.98,1180.46,1002.2,1031.42],[1274.51,1310.1,1118.09,1157.13],[1342.88,1374.34,1014.71,1055.37],[1061.58,1101.28,836.93,882.96],[1064.58,1108.29,975.81,1010.65],[1218.41,1240.59,1094.5,1123.04],[1366.41,1412.23,923.52,955.66],[1148.2,1194.52,884.54,923.9],[1021.04,1056.04,804.7,839.75],[1311.79,1351.21,1072.57,1115.68],[1209.74,1257.15,859.18,899.78],[1258.46,1297.41,905.19,952.69],[1138.1,1177.48,944.9,987.33],[1389.12,1411.36,1040.8,1079.36],[1243.06,1282.81,967.31,1003.88],[1363.59,1408.06,961.42,1004.05],[1233.78,1264.24,1172.43,1208.14],[1194.18,1225.6,1033.23,1071.49],[1289.25,1316.23,1169.46,1203.35],[1100.87,1139.53,797.44,838.51],[1045.65,1078.27,882.96,924.19],[1291,1328.47,990.32,1038.52],[1321.56,1367.06,905.42,929.13],[1190.85,1228.82,982.09,1023.75],[1253.01,1296.25,1063.45,1103.76],[1112.05,1152.11,860.78,904.01],[1326.63,1368.04,1114.83,1145.74],[1059.82,1093.75,941.55,983.29],[1150.57,1194.77,781.01,816.05],[1275.99,1321.88,1035.88,1083.77],[1393.55,1429.34,995.42,1041.49],[1054.22,1102.8,797.07,842.32],[1103.89,1150.94,974.09,1011.41],[1193.54,1237.02,825.81,867.33],[1408.07,1450.14,935.74,969.39],[1242.95,1275.4,1123.89,1159.89],[1129.41,1174.03,902.95,949.05],[1345.5,1390.44,1052.4,1088.82],[1248.08,1281.89,871.19,913.12],[1231.57,1274.15,840.09,873.59],[1070.75,1113.18,871.88,907.82],[1343.59,1388.49,925.07,976.43],[1192.3,1229.67,881.51,930.45],[1024.48,1065.02,830.03,868.95],[1329.67,1367.68,969.11,1016.62],[1259.35,1299.84,1149.83,1188.83],[1172.35,1213.42,847.77,888.93],[1271.38,1312.33,954.38,993.73],[1215.96,1257.42,1063.68,1100.29],[1165.96,1208.48,917.7,957.13],[1237.23,1282.79,932.01,971.86],[1175.81,1211.46,953.65,993.39],[1086,1125.86,945.54,990.12],[1251.66,1297.43,1184.92,1220.54],[1121.19,1159.68,827.64,867.06],[1042.95,1072.12,785.89,814.54],[1211.68,1253.19,1010.79,1043.52],[1226.97,1265.15,893.91,935.7],[1319.1,1357.26,1042.29,1076.2],[1026.16,1069.5,866.91,900.55],[1286.84,1323.21,1082.57,1123.37],[1293.86,1328.76,906.34,938.95],[1148.63,1192.53,975.55,1012.97],[1176.84,1214.67,802.65,836.96],[1233.49,1266.05,1089.33,1126.53],[1095.77,1130.59,833.75,876.61],[1387.47,1430.46,950.37,996.82],[1178.2,1213.98,1007.66,1045.71],[1339.31,1380.63,1084.61,1124.88],[1143.37,1178.42,851.02,897.06],[1093.11,1138.47,776.08,810.62],[1257.99,1294.96,992.79,1038.46],[1207.07,1245.57,955.86,990.42],[1307.75,1349.23,1006.81,1044.84],[1294.93,1327.47,1138.57,1171.39],[1223.23,1258.64,1039.56,1071.27],[1110.92,1151.12,934.5,975.54],[1359.64,1395.11,1001.43,1033.09],[1279.85,1316.31,878.13,918.31],[1305.09,1338.47,1106.6,1143.93],[1226.79,1262.43,982.36,1022.91],[1223.88,1251.77,1191.68,1213.27],[1364.35,1404.59,1031.74,1068.37],[1103.69,1145.98,885.1,919.02],[1377.06,1405.67,1069.99,1106.68],[1305.96,1340.49,972.5,1007.17],[1260.53,1291.86,1101.81,1134.63],[1282.15,1319.53,931.84,965.14],[1317.32,1358.64,921.08,954.6],[1070.99,1104.84,901.65,926.67],[1133.18,1171.44,790.24,836.28],[1114.88,1156.17,1286.07,1321.74],[1006.84,1039.14,885.66,919.95],[1185.07,1222.57,1048.63,1082.28],[1245.02,1537.54,1218,1490.63],[1052.5,1109.82,1412.56,1441.34],[1036.06,1068.48,1037.05,1062.6],[1092.44,1135.53,1144.22,1188.45],[1109.24,1147.12,996.81,1034.45],[1227.14,1257.55,1130.72,1160.69],[1159.15,1200.44,1209.88,1250.88],[1030.71,1068.02,950.74,987.86],[1042.93,1073.75,1343.94,1387.06],[1074.74,1102.86,1229.48,1263.49],[1096,1132.5,1070.72,1117.57],[1119.03,1142.87,1367.68,1390.15],[1159.83,1200.22,1111.51,1154.61],[705.46,1007.06,934.92,1172.01],[1060.53,1081.68,1284.62,1317.56],[1184.71,1222.09,1267.67,1290.01],[1070.89,1100.37,921.38,943.43],[1202.1,1243.06,1174.67,1207.67],[1086.06,1124.3,1317.73,1357.05],[1112.97,1159.19,1225.1,1263.59],[1128.97,1171.65,1037.45,1072.3],[1155.66,1193.54,1154.58,1203.73],[1062.54,1095.52,994.31,1029.08],[1014.08,1041.8,987.3,1025.33],[1198.99,1248.36,1226.22,1262.23],[1090.64,1131.27,1031.25,1069.78],[1086.37,1124.45,1379.95,1423.91],[1098.62,1136.82,1186.98,1226.25],[1093.02,1121.08,1104.57,1157.5],[1151.4,1180.98,1075.89,1117.53],[1029.25,1071.55,916.12,953.48],[1198.73,1225.33,1077.23,1120.41],[1151.77,1187.8,1245.31,1293.26],[1118.33,1162.44,1109.22,1150.8],[1084.22,1123.28,1254.19,1295.29],[997.01,1035.68,949.67,991.99],[1121.96,1163.8,1315.58,1352.53],[1153.51,1185.59,1287.43,1327.5],[1064.69,1105.55,1052.44,1083.39],[1043.52,1088.37,1377.38,1424.42],[1175.26,1220.65,1141.49,1182.55],[1166.8,1197.2,1028.46,1054.25],[1083.1,1106.56,1167.56,1206.06],[1130.98,1173.54,1197.68,1243.47],[992.14,1031.99,911.46,950.7],[1075.52,1116.5,1284.77,1326.04],[1122.65,1162.45,1171.96,1205.46],[1051.75,1089.42,1312.72,1352.17],[1064.21,1104.58,1349.55,1392.2],[1053.92,1091.19,928.28,965.43],[1241.25,1263.33,1155.01,1181.49],[1059.42,1092.6,1026.74,1058.5],[1130.04,1170.45,1007.66,1039.79],[1010.08,1090.65,1235.76,1287.86],[1032.37,1066.55,1008.56,1038.74],[1168.95,1206.42,1180.12,1220.03],[1035.53,1068.41,896.36,919.49],[1193.77,1227.38,1114.8,1153.32],[1211.65,1233.35,1259.14,1282.57],[1193.06,1227.66,1201.41,1237.51],[1086.03,1122.58,1009.19,1039.21],[1132.38,1173.85,1144.49,1180.64],[1179.34,1211.27,1078.22,1114.3],[1174.37,1212.87,1242.17,1282.6],[1121.21,1156.21,1256.47,1291.97],[1031.94,1074.04,983.36,1012.89],[1098.56,1130.8,1344.91,1382.02],[1082.87,1103.62,1204.52,1233.23],[1211.86,1243.67,1148.09,1183.86],[1095.14,1130.09,1218.06,1255.87],[883.31,1010.87,889.17,923.77],[1226.2,1256.97,1202.19,1239.62],[1151.84,1187.06,1048.15,1083.15],[1127.09,1155.57,1071.89,1110.17],[1105.27,1144.77,1047.57,1082.42],[1217.03,1244,1119.12,1142.53],[1074.58,1124.42,1424.51,1457.16],[1116.55,1222.66,1412.41,1459.15],[1731.06,1767.93,591.69,633.63],[2134.71,2168.95,659.5,680.05],[1936.17,1978.24,599.37,645.04],[1634.58,1649.63,705.76,741.91],[1831.02,1877.01,529.06,562.85],[1835.08,1869.63,680.42,709.9],[2056.63,2098.96,583.83,613.76],[2024.89,2058.44,677.79,705.04],[1722.54,1746.47,715.37,745.06],[1618.4,1679.49,607.57,662.69],[1838.16,1883.64,603.73,649.33],[1772.77,1814.42,655.96,683.57],[1733.3,1761.11,540.75,563.14],[1999.69,2039.18,597.7,644.38],[1693.56,1737.34,652.04,694.08],[2122.13,2148.87,588.71,630.63],[1896.02,1933.86,561.04,593.81],[1778.93,1818.96,554.04,592.46],[1889.92,1931.1,646.29,676.88],[2069.4,2111.8,641.53,680.05],[1968.24,2001.53,657.06,685.53],[1668.83,1714.18,700.3,735.25],[1694.13,1723.3,575.11,610.17],[1999.2,2047.91,570.5,600.61],[1794.69,1839.25,609.41,647.03],[1629,1660.45,659.09,706.4],[1883.12,1926.82,598,642.59],[1874.27,1912.99,526.55,553.37],[1847.8,1884.12,558.87,605.62],[2053.49,2088.73,607.49,646.82],[1793.16,1835,531.87,558.15],[1810.41,1854.78,635.24,686.67],[1675.71,1720.07,608.99,654.04],[1933.05,1973.56,571.12,601.37],[1654.96,1695.51,646.95,687.39],[2085.37,2129.07,606.66,652.76],[2017.58,2050.24,642.2,682.05],[1667.62,1694.9,734.31,752.66],[1967.75,2012.73,583.5,625.43],[1732.42,1781.29,556.39,598.86],[1739.15,1776,632.75,663.69],[1928.49,1971.71,641.51,673.82],[1850.2,1890.24,645.87,684.02],[1964.16,2007.71,622.87,657.81],[2097.27,2142.79,583.92,612.89],[1803.18,1839.09,673.42,710.18],[1764.36,1801.33,586.08,626.73],[1816.22,1857.55,545.95,587.14],[1758.72,1798.03,542.31,571.4],[2118.47,2155.96,630.33,665.57],[1713.57,1741.66,677.76,718.76],[2099.19,2137.33,652.58,680.06],[1823.4,1861.25,585.64,627.81],[1690.44,1727.05,710.89,746.35],[1704.41,1742.96,625,663.05],[2024.99,2070.82,579.92,621.38],[2045.83,2077.74,642.24,680.05],[1707.21,1740.55,557.24,587.29],[1911.97,1952.84,579.77,617.58],[1909.66,1949.78,616.39,657.8],[1863.38,1909.02,541.46,579.03],[1868.25,1912.24,576.35,618.27],[2000.31,2035.15,667.9,697.67],[1864.87,1910.78,620.08,663.68],[1704.25,1739.47,586.12,626.08],[1772.69,1814.15,623.92,658.84],[1751.77,1787.15,610.35,646.41],[1642.52,1680.73,682.78,716],[1790.73,1825.23,582.09,615.65],[1675.33,1715.96,671.11,710.8],[1990.02,2020.32,637.49,673.65],[1648.01,1678.96,714.24,743.71],[1864.45,1899.25,665.77,695.54],[2026.56,2059.61,619.46,652.5],[1927.15,1969.9,715.86,754.21],[1628.93,1663.12,754.66,792.08],[1898.06,1936.22,915.92,950.2],[1748.25,1803.02,656.95,706.07],[1755.65,1802.15,823.52,852.63],[2043.94,2074.41,827.39,850.8],[1874.18,1920.22,808.88,868.03],[1834.12,1867.99,710.07,761.48],[2015.7,2039.84,697.42,743.66],[1707.09,1751.88,740.6,787.08],[1965.27,2008.53,799.47,841.5],[1670.48,1719.41,809.82,850.97],[1954.74,1981.27,876.18,917.47],[1904.84,1939.48,664.83,692.21],[1811.4,1850.23,777.01,823.83],[1759.16,1806.62,705.51,764.11],[1969.66,2015.84,672.53,701.16],[1878.06,1918.2,748.92,791.92],[1972.38,2009.69,740.07,788.21],[1895.46,1938.96,851.25,900.21],[1746.18,1800.96,774.15,819.43],[2014.03,2042.44,779.75,817.45],[1738.09,1779.83,681.36,742.67],[1916.72,1974.62,764.99,802.28],[1875.85,1922.74,696.13,730.01],[1656.54,1710.32,743.12,781.88],[1916.42,1967.48,821.71,860.61],[1996.65,2038.12,830.43,858.71],[1784.85,1839.98,683.46,719.68],[1711.66,1755.82,828.34,856.56],[1933.73,1966.04,914.12,949.04],[1704.32,1750.94,784.8,830.61],[1839.44,1886.44,826.87,857.22],[1977.99,2024.87,693.2,745.08],[1734.07,1762.47,650.05,684.16],[1795.18,1848.26,745.66,786.99],[1546.45,1668.17,728.03,761.7],[1799.39,1840.76,816.65,842.59],[1649.71,1688.82,775.89,822.58],[1957.81,1998.09,839.16,877.61],[1838.65,1880.42,756.09,795.61],[1912.88,1957.12,676.43,720.53],[1735.05,1780.83,803.05,847.41],[1864.62,1920.22,879.16,925.81],[1676.47,1721.65,765.32,811.34],[1894.38,1931.29,715.29,759.31],[1747.82,1796.88,737.04,784.2],[1918.43,1962.54,892.18,933.4],[1839.88,1883.92,689.58,721.43],[1908.73,1944.9,788.64,831.64],[1974.4,2018.76,778.88,821.69],[1780.75,1823.55,782.63,831.29],[1839.84,1882.02,792.64,829.88],[1948.23,1988.02,690.2,736.34],[1873.93,1914.53,781.85,818.06],[1864.14,1898.17,718.13,758.59],[2000.83,2030.26,735.3,780.98],[1799.92,1836.91,713.9,751.4],[1938.04,1973.98,665.55,690.67],[1935.04,1970.23,856.02,901.88],[2005.77,2055.26,815.24,851.82],[1948.53,1984.81,734.14,784.13],[1877.69,1913.56,673.58,698.2],[1911.51,1950.51,742.75,784],[1940.51,1978.36,789.14,834.78],[2071.04,2110.69,715.5,752.25],[2171.19,2265.25,990.39,1023.8],[2283.15,2309.13,795.31,833.49],[2098.02,2135.15,856.21,906.97],[2187.11,2223.33,738.97,775.9],[2213.06,2243.37,874.58,910.6],[2034.36,2067.48,799.21,839.9],[2098.34,2130.73,961.27,988.6],[2140.63,2173.05,680.04,706.6],[2119.54,2157.36,781.11,828.08],[2156.32,2189.47,907.19,954.22],[2039.81,2075.49,680.05,702.64],[2214.55,2249.7,803.21,844.67],[2160.18,2202.77,838.77,879.51],[2018.09,2042.98,747.95,777.21],[2129.26,2165.92,724.03,764.84],[2258.87,2355.38,832.34,948.04],[2075.48,2112.33,680.05,705.55],[2067.03,2114.8,820.65,860.93],[2088.59,2121.64,898.22,942.7],[2078.63,2119.73,774.68,808.92],[2130.27,2173.91,950.54,993.25],[2180.84,2217.46,784.17,817.67],[2039.81,2076.64,700.25,740.86],[2168.26,2192.92,706.76,740.64],[2239.72,2270.34,790.98,812.02],[2109.09,2154.79,822.87,864.5],[2042.43,2076.18,740.68,778.57],[2145.98,2179.37,873.38,910.81],[2139.34,2178.5,757.23,791.82],[2118.87,2160.39,922.51,964.23],[2102.41,2145.34,696.07,724.25],[2143.82,2172.46,990.98,1017.31],[2103.33,2143.1,747.04,790.41],[2172.42,2199.11,957.18,991.16],[2199.55,2237.58,839.82,882.96],[2143.95,2186.38,813.71,850.82],[2176.56,2214.28,868.8,909.35],[2206.91,2241.08,765.64,806.31],[2248.02,2291.17,807.34,841.33],[2182.98,2219.57,903.12,938.74],[2024.48,2053.36,768.3,805.31],[2182.3,2218.92,810.08,851.18],[2060.09,2104.87,680.11,726.43],[2093.13,2132.16,791.53,834.83],[2234.8,2268.03,862.6,886.07],[2126.08,2166.59,845.98,885.07],[2116.11,2148.83,967.52,998.09],[2156.57,2193.46,734.24,766.04],[2230.65,2264.69,833.21,870.68],[2074.39,2106.1,748.96,779.47],[2061.82,2095.8,797.55,839.34],[2290.2,2314.17,780.11,797.27],[2049.76,2081.16,775.47,805.8],[2029.07,2068.06,727.42,766.55],[2152.66,2184.5,787.48,817.3],[2128.25,2171.05,902.86,936.12],[2136.52,2173.14,703.71,736.36],[2109.95,2148.49,878.52,914.71],[2095.83,2126.59,932.46,963.79],[2175.35,2209.61,759.74,790.65],[2268.22,2296.06,786.69,817.97],[2102.01,2136.66,713.92,748.76],[2111.54,2141.98,677.76,699.07],[2167.33,2198.78,933.94,964.7],[2157.95,2191.59,968.71,1006.15],[1655.82,1961.1,942.78,990.31],[2028.33,2179.76,1209.06,1369.59],[2185.12,2206.55,1004.75,1037.86],[2073,2112.71,853.32,909.14],[1933.24,1976.27,1098.56,1149.22],[2040.02,2082.64,1015.4,1066.84],[2120.49,2156.06,1105.17,1151.2],[1969.6,2012.25,864.22,911.61],[2029.17,2077.91,1093.29,1149.55],[2008.05,2065.7,929.4,979.13],[1960.71,1999.39,1174,1218.31],[2112.7,2166.81,1023.94,1076],[1742.1,1952.98,1025,1068.04],[1974.83,2020.22,1042.19,1091.82],[2070.1,2118.41,951.69,1000.04],[1968.27,2015.2,986.42,1038.53],[2077.8,2126.03,1157.38,1214.21],[2017.67,2055.26,848.78,885.43],[1953.15,2010.16,910.72,961.83],[1975.95,2033.17,1123.45,1164.45],[2167.37,2208.48,1036.43,1074.23],[2021.78,2061.97,1149.25,1208.87],[2064.08,2119.63,1051.4,1097.53],[1978.44,2028.52,1212.43,1248.19],[2016.79,2062.16,882.19,932.67],[2071.18,2122.09,1095.53,1144.29],[2110.32,2151.89,989.07,1026.79],[2035.73,2076.93,962.58,1017.52],[2048.29,2095.81,903.53,964.46],[1938.92,1980.3,1053.81,1103.01],[2015.02,2066.99,1061.83,1105.86],[2142.47,2177.98,1056.78,1107.17],[1676.65,1992.05,1134.12,1303.98],[1941.66,1993.83,1009.73,1059.66],[2080.6,2127.03,1007.3,1057.24],[1993.33,2046.62,1021.9,1068.96],[1962.48,2009.17,1086.27,1133.69],[2037.36,2094.27,1130.71,1175.53],[1993.22,2047.55,1190.14,1239.57],[2146.89,2195.53,1012.56,1056.78],[1984.68,2024.58,943.74,992.03],[2102.09,2145.45,1068.18,1117.38],[1929.92,1969.83,987.18,1029.87],[1916.71,1945.92,1063.18,1105.97],[2090.66,2136.98,1128.27,1178.32],[1986.32,2026.08,1159.26,1203.53],[1972.48,2026.28,884.33,941.89],[1952.13,1989.85,956.07,1000.47],[2005.32,2045.48,975.59,1024.41],[2050.86,2090.41,846.25,870.82],[1985.37,2019.84,848.45,884.4],[2047.52,2098.3,1172.75,1223.29],[2037.03,2083.94,868.78,909.32],[2002.18,2039.63,1088.46,1139.32],[2062.13,2113.01,983.53,1025.54],[2244.01,2434.94,1039.61,1097.67],[2233.17,2318.68,1125.4,1364.51],[2232.25,2268.6,1067.22,1127.01],[2263.82,2377.96,1077.71,1118.05],[2250.42,2302.13,1019.44,1044.87],[2244.45,2575.85,1107.79,1397.14],[2536.02,3147.73,364.32,861.83],[11.41,3597.81,185.87,710.94],[0,3600,81.41,548.52],[1858.52,2028.78,349.65,442.57],[1695.39,1817.71,291.55,408.29],[1752.17,1895.6,365.26,486.27],[3036.83,3288.56,444.75,657.42],[2408.44,2771.35,529.46,840.76],[1866.03,2086.04,429.2,550.68],[1487.19,1843.37,462.07,573.56],[1554.6,2136.4,92.3,1444.56],[1941.24,2201.6,303.3,463.46],[2056.63,2548.92,464.24,778.51],[2721.75,2894.72,614.62,843.62],[2750.58,3209.77,691.72,1009.21],[0,3600,711.91,1447.5],[389.94,1686.04,63.66,482.71],[616.43,1205.7,572.87,827.84],[1009.78,1452.03,773.68,1237.42],[705.46,1537.54,885.66,1490.63],[1618.4,2168.95,526.55,752.66],[1546.45,2074.41,650.05,950.2],[2018.09,2355.38,677.76,1023.8],[1655.82,2575.85,846.25,1397.14]];
          if (boxes.length === w.cells.length + w.land.length)
              return boxes;
      }
      catch { }
      return [...w.cells.map(c => c.path), ...w.land].map(path => {
          var _a;
          const pts = (_a = path.match(/-?[0-9]+(?:[.][0-9]+)?/g)) !== null && _a !== void 0 ? _a : [];
          let l = W, r = 0, t = H, b = 0;
          for (let i = 0; i < pts.length; i += 2) {
              const x = Number(pts[i]), y = Number(pts[i + 1]);
              l = Math.min(l, x);
              r = Math.max(r, x);
              t = Math.min(t, y);
              b = Math.max(b, y);
          }
          return [l, r, t, b];
      });
  }
  function sprite(src) {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.replace(/currentColor/g, '#fff1ce'));
      return img;
  }
  function stroke(c, path, color, width) { c.lineWidth = width; c.strokeStyle = color; c.stroke(path); }
  function dot(c, x, y, r, col) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = col;
      c.fill();
  }
  function rect(c, w, h) {
      c.beginPath();
      c.moveTo(-w / 2 + 4, -h / 2);
      c.lineTo(w / 2, -h / 2);
      c.lineTo(w / 2, h / 2 - 4);
      c.lineTo(w / 2 - 4, h / 2);
      c.lineTo(-w / 2, h / 2);
      c.lineTo(-w / 2, -h / 2 + 4);
      c.closePath();
  }
  class Chart {
      path(id) { var _a; return (_a = this.cells[id]) !== null && _a !== void 0 ? _a : (this.cells[id] = new Path2D(this.world.cells[id].path)); }
      outline(i) { var _a; return (_a = this.land[i]) !== null && _a !== void 0 ? _a : (this.land[i] = new Path2D(this.world.land[i])); }
      contains(i, x, y) {
          const b = this.bounds[i];
          return x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3];
      }
      territory(i) { var _a; return colors[(_a = this.masters[i]) !== null && _a !== void 0 ? _a : -1] || colors[i]; }
      paintName(i) { return realmName(i, this.masters[i]); }
      invalidate() {
          this.paintedView = '';
          this.paintedOwners = [];
          this.dirty = true;
      }
      mapCell(pt, filter) {
          var _a;
          const X = mod(this.center.x + (pt.x - this.ax) / this.z), Y = this.center.y + (pt.y - this.ay) / this.z;
          const c = this.c;
          c.save();
          c.setTransform(1, 0, 0, 1, 0, 0);
          const home = this.world.land.findIndex((_, i) => this.contains(this.world.cells.length + i, X, Y) && c.isPointInPath(this.outline(i), X, Y, 'evenodd'));
          let cell;
          if (home >= 0)
              cell = this.world.cells.find(v => v.home === home && this.contains(v.id, X, Y) && c.isPointInPath(this.path(v.id), X, Y, 'evenodd'));
          if (!cell && filter != null) {
              let best = 17 / this.z;
              for (const v of this.world.cells)
                  if (((_a = this.g) === null || _a === void 0 ? void 0 : _a.owner[v.id]) === filter) {
                      const d = Math.hypot(diff(v.x, X), v.y - Y);
                      if (d < best) {
                          best = d;
                          cell = v;
                      }
                  }
          }
          c.restore();
          return { cell, home };
      }
      fitRoute() {
          const edit = this.edit;
          if (!(edit === null || edit === void 0 ? void 0 : edit.route.length))
              return;
          const start = this.world.cells[edit.route[0]];
          const pts = this.world.cells.filter(c => { var _a; return ((_a = this.g) === null || _a === void 0 ? void 0 : _a.owner[c.id]) === edit.target || c.id === start.id; });
          const xs = pts.map(c => diff(c.x, start.x)), ys = pts.map(c => c.y);
          const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
          this.move(start.x + (l + r) * .5, (t + b) * .5, Math.min((this.area.w - 45) / (r - l + 40), (this.area.h - 38) / (b - t + 40), 4.5), true);
      }
      drawOrder() {
          var _a;
          const ed = this.edit, c = this.f;
          if (!ed.route.length)
              return;
          const pts = ed.route.map(i => this.screen(this.world.cells[i]));
          const first = pts[0], last = pts[pts.length - 1];
          if (ed.cursor && ed.invalid)
              pts.push(ed.cursor);
          c.save();
          c.lineJoin = 'round';
          c.lineCap = 'round';
          for (let k = 1; k < pts.length; k++) {
              const pos = pts[k], prev = pts[k - 1];
              if (Math.abs(pos.x - prev.x) > W * this.z / 2)
                  continue;
              const col = ed.invalid && k === pts.length - 1 ? '#ff8472' : '#ffcb61';
              c.beginPath();
              c.moveTo(prev.x, prev.y);
              c.lineTo(pos.x, pos.y);
              c.lineWidth = 8;
              c.strokeStyle = '#061322db';
              c.stroke();
              c.lineWidth = 4.8;
              c.strokeStyle = col;
              c.stroke();
              const len = Math.hypot(pos.x - prev.x, pos.y - prev.y);
              if (len > 13) {
                  c.save();
                  c.translate((pos.x + prev.x) * .5, (pos.y + prev.y) * .5);
                  c.rotate(Math.atan2(pos.y - prev.y, pos.x - prev.x));
                  c.fillStyle = col;
                  c.beginPath();
                  c.moveTo(6, 0);
                  c.lineTo(-5, -6);
                  c.lineTo(-5, 6);
                  c.closePath();
                  c.fill();
                  c.restore();
              }
          }
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = 'bold 12px ' + badgeFont;
          const marker = (p, label, r, col) => {
              var _a;
              dot(c, p.x, p.y, r + 2, '#071525');
              dot(c, p.x, p.y, r, col);
              dot(c, p.x, p.y, r - 2, '#0a1925');
              c.fillStyle = col;
              if (label === '➤') {
                  const prev = (_a = pts[pts.length - 2]) !== null && _a !== void 0 ? _a : first;
                  c.save();
                  c.translate(p.x, p.y);
                  c.rotate(Math.atan2(p.y - prev.y, p.x - prev.x));
                  c.font = 'bold 18px ' + badgeFont;
                  c.fillText(label, 0, 0);
                  c.restore();
              }
              else
                  c.fillText(label, p.x, p.y);
          };
          if (ed.ports)
              for (const cell of this.world.cells)
                  if (cell.port && ((_a = this.g) === null || _a === void 0 ? void 0 : _a.owner[cell.id]) === ed.target) {
                      const at = this.screen(cell);
                      dot(c, at.x, at.y, 5, '#061827');
                      dot(c, at.x, at.y, 3.5, '#ffce62');
                  }
          marker(first, '起', 12, '#72dfc7');
          ed.points.slice(0, -1).forEach((id, k) => marker(this.screen(this.world.cells[id]), String(k + 1), 12, '#ffcb61'));
          const end = ed.cursor && ed.invalid ? ed.cursor : last;
          marker(end, ed.invalid ? '×' : '➤', 17, ed.invalid ? '#ff8c79' : '#ffcf6b');
          c.beginPath();
          c.arc(end.x, end.y, 22, 0, TAU);
          c.setLineDash([3, 4]);
          c.strokeStyle = '#fff4c9';
          c.lineWidth = 1.7;
          c.stroke();
          c.restore();
      }
      constructor(w, quality = 2) {
          this.land = [];
          this.cells = [];
          this.relief = new Image();
          this.armies = [0, 1, 2, 3, 4, 5].map(i => sprite(unitIcon(i, 64)));
          this.center = { x: 2860, y: 568 };
          this.z = 1;
          this.dpr = 1;
          this.width = 1;
          this.height = 1;
          this.area = { x: 0, y: 0, w: 1, h: 1 };
          this.target = null;
          this.quality = 2;
          this.occupied = [];
          this.mixed = [];
          this.homeland = [];
          this.masters = [];
          this.frozenLords = [];
          this.bordersChanged = new Path2D();
          this.bounds = [];
          this.motion = true;
          this.visualTime = 0;
          this.lastFrame = 0;
          this.slides = new Map();
          this.frame = 0;
          this.dirty = true;
          this.selected = 0;
          this.pick = true;
          this.g = null;
          this.draft = [];
          this.frozen = null;
          this.start = performance.now();
          this.hit = [];
          this.badges = [];
          this.inspectedCell = -1;
          this.onRoute = () => { };
          this.onDragOrder = () => { };
          this.onCancelOrder = () => { };
          this.onPick = () => { };
          this.onMove = () => { };
          this.baseLabels = [];
          this.extraBorders = [];
          this.terrainRequested = false;
          this.seams = new Map();
          this.paintedView = '';
          this.paintedOwners = [];
          this.world = w;
          this.quality = quality;
          this.bounds = extents(w);
          this.base = document.querySelector('#chart');
          this.fx = document.querySelector('#front');
          this.c = this.base.getContext('2d', { alpha: false }) || this.base.getContext('2d');
          this.f = this.fx.getContext('2d');
          if (!this.c || !this.f)
              throw Error('Canvas unavailable');
          this.base.addEventListener('contextrestored', () => { this.paintedView = ''; this.dirty = true; });
          this.caps = nations.map((_, i) => w.cells.find(c => c.home === i && c.capital));
          this.borders = new Path2D(w.borders);
          this.lines = new Path2D(w.lines);
          this.water = new Path2D(w.water || '');
          this.relief.onload = () => this.invalidate();
          const t = document.createElement('canvas');
          t.width = t.height = 10;
          const c = t.getContext('2d');
          c.lineWidth = 1.35;
          c.strokeStyle = '#fff3d238';
          c.beginPath();
          for (let n = -10; n <= 10; n += 10) {
              c.moveTo(n, 10);
              c.lineTo(n + 10, 0);
          }
          c.stroke();
          this.pattern = this.c.createPattern(t, 'repeat');
          const grid = document.createElement('canvas');
          grid.width = grid.height = 10;
          const ink = grid.getContext('2d');
          ink.fillStyle = 'rgba(5,9,13,.08)';
          ink.fillRect(0, 0, 10, 10);
          ink.fillStyle = 'rgba(0,0,0,.24)';
          ink.fillRect(0, 0, 10, 1);
          ink.fillRect(0, 1, 1, 9);
          this.grid = this.c.createPattern(grid, 'repeat');
          this.inputs();
      }
      resize(area) {
          var _a;
          const { width, height, left, top } = this.base.getBoundingClientRect();
          const tools = (_a = document.querySelector('.tools')) === null || _a === void 0 ? void 0 : _a.getBoundingClientRect();
          this.toolBox = tools && tools.width ? { x: tools.left - left + tools.width / 2, y: tools.top - top + tools.height / 2, width: tools.width, height: tools.height } : undefined;
          if (!width || !height)
              return;
          const ratio = this.area.w > 1 ? Math.min(area.w / this.area.w, area.h / this.area.h) : 1;
          this.area = area;
          this.width = width;
          this.height = height;
          this.dpr = Math.min(devicePixelRatio || 1, [1, 1.65, 2][this.quality], Math.sqrt([850000, 2000000, 3000000][this.quality] / (width * height)));
          if (!this.quality && this.terrainRequested) {
              this.terrainRequested = false;
              this.relief.removeAttribute('src');
          }
          const px = Math.round(width * this.dpr), py = Math.round(height * this.dpr);
          // Changing either attribute erases the bitmap, even if another resize
          // restores the previous dimensions before the next animation frame.
          if (this.base.width !== px || this.base.height !== py)
              this.paintedView = '';
          for (const canvas of [this.base, this.fx]) {
              if (canvas.width !== px)
                  canvas.width = px;
              if (canvas.height !== py)
                  canvas.height = py;
          }
          this.z = this.limit(this.z * ratio);
          this.target = null;
          this.dirty = true;
      }
      get ax() { return this.area.x + this.area.w / 2; }
      get ay() { return this.area.y + this.area.h / 2; }
      limit(z) { return clamp(z, Math.min(this.area.w / 3500, this.area.h / 1480) * .96, 6); }
      move(x, y, z = this.z, instant = false) {
          // The northernmost playable centres are at y=77. Keep them reachable
          // even at maximum zoom inside a short embedded player.
          z = this.limit(z);
          y = clamp(y, 60, 1470);
          if (instant) {
              this.center = { x: mod(x), y };
              this.z = z;
              this.target = null;
              this.dirty = true;
          }
          else
              this.target = { x: mod(x), y, z };
      }
      nation(i, instant = false) {
          const [x, y] = centers[i], span = widths[i];
          this.move(x, y, Math.min(this.area.w / span, this.area.h / (span * (i === 19 ? 1.1 : .74))), instant);
      }
      global() { this.move(1790, 747, Math.min(this.area.w / 3600, this.area.h / 1540)); }
      battle(b, instant = false) {
          var _a;
          this.inspecting = undefined;
          const a = this.world.cells[b.from], e = this.world.cells[b.to];
          const more = (this.draft.length ? this.draft : ((_a = this.g) === null || _a === void 0 ? void 0 : _a.battles) || []).filter(t => t.attacker === b.attacker && t.defender === b.defender);
          const points = [a, e, ...more.flatMap(t => [this.world.cells[t.from], this.world.cells[t.to]])];
          const xs = points.map(t => diff(t.x, a.x)), ys = points.map(t => t.y);
          const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
          const size = Math.min((this.area.w - 39) / (right - left + 95), (this.area.h - 31) / (bottom - top + 88), 3.6);
          this.move(a.x + (left + right) / 2, (top + bottom) / 2 + 7, size, instant);
      }
      sector(b, instant = false) {
          var _a;
          this.inspecting = { enemy: b.attacker === ((_a = this.g) === null || _a === void 0 ? void 0 : _a.player) ? b.defender : b.attacker, slot: b.slot };
          const a = this.world.cells[b.from], e = this.world.cells[b.to];
          const dx = diff(e.x, a.x), dy = e.y - a.y;
          const z = clamp(Math.min(this.area.w / (Math.abs(dx) + 65), this.area.h / (Math.abs(dy) + 56)), 1.45, 5.3);
          // A long crossing may span the entire map. Inspect the landing site.
          const beach = Math.abs(dx) * z > this.area.w - 48 || Math.abs(dy) * z > this.area.h - 42;
          this.move(a.x + dx * (beach ? 1 : .5), a.y + dy * (beach ? 1 : .5), z, instant);
      }
      zoom(k, x = this.ax, y = this.ay) {
          const nz = this.limit(this.z * k);
          this.move(this.center.x + (x - this.ax) * (1 / this.z - 1 / nz), this.center.y + (y - this.ay) * (1 / this.z - 1 / nz), nz, true);
          this.onMove();
      }
      screen(p) { return { x: this.ax + diff(p.x, this.center.x) * this.z, y: this.ay + (p.y - this.center.y) * this.z }; }
      inputs() {
          const el = this.base, points = new Map();
          let down = { x: 0, y: 0 }, drag = false, editing = false, arrow;
          let pressedAt = 0, pinch = { x: 0, y: 0, scale: 1 };
          const pt = (e) => { const box = el.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };
          const pair = () => {
              const [a, b] = points.values();
              return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
          };
          el.onpointerdown = e => {
              var _a, _b;
              if (e.isPrimary && points.size) {
                  points.clear();
                  cancel();
              }
              if (e.button !== 0 || points.size >= 2)
                  return;
              this.target = null;
              pressedAt = performance.now();
              try {
                  el.setPointerCapture(e.pointerId);
              }
              catch { }
              down = pt(e);
              points.set(e.pointerId, down);
              drag = points.size > 1;
              if (drag && editing)
                  this.onCancelOrder();
              if (drag) {
                  // Anchor the map position under the initial midpoint. Pointer events
                  // arrive one finger at a time, including when both move in parallel.
                  const { x, y, d } = pair();
                  pinch = { x: this.center.x + (x - this.ax) / this.z, y: this.center.y + (y - this.ay) / this.z, scale: this.z / d };
              }
              const end = (_a = this.edit) === null || _a === void 0 ? void 0 : _a.route[this.edit.route.length - 1];
              const tip = end != null ? this.screen(this.world.cells[end]) : null;
              editing = !drag && !!tip && Math.hypot(tip.x - down.x, tip.y - down.y) < 29;
              arrow = !drag && !this.edit ? (_b = this.hit.find(h => { var _a; return h.b && !h.w && h.b.attacker === ((_a = this.g) === null || _a === void 0 ? void 0 : _a.player) && Math.hypot(h.x - down.x, h.y - down.y) < h.r; })) === null || _b === void 0 ? void 0 : _b.b : undefined;
          };
          el.onpointermove = e => {
              var _a, _b;
              const old = points.get(e.pointerId);
              if (!old)
                  return;
              const next = pt(e);
              if (points.size === 1 && arrow && Math.hypot(next.x - down.x, next.y - down.y) > 7) {
                  if (e.pointerType !== 'touch' || performance.now() - pressedAt >= 360)
                      this.onDragOrder(arrow);
                  arrow = undefined;
                  editing = !!this.edit;
              }
              if (editing && this.edit) {
                  points.set(e.pointerId, next);
                  drag = true;
                  this.onRoute((_b = (_a = this.mapCell(next, this.edit.target).cell) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : -1, false, next);
                  return;
              }
              if (points.size === 2) {
                  points.set(e.pointerId, next);
                  const { x, y, d } = pair(), z = this.limit(pinch.scale * d);
                  this.move(pinch.x - (x - this.ax) / z, pinch.y - (y - this.ay) / z, z, true);
                  drag = true;
                  this.onMove();
              }
              else {
                  if (!drag && Math.hypot(next.x - down.x, next.y - down.y) < 5)
                      return;
                  this.move(this.center.x + (old.x - next.x) / this.z, this.center.y + (old.y - next.y) / this.z, this.z, true);
                  points.set(e.pointerId, next);
                  drag = true;
                  this.onMove();
              }
          };
          el.onpointerup = e => {
              var _a, _b, _c;
              if (!points.delete(e.pointerId))
                  return;
              if (points.size === 1) {
                  down = points.values().next().value;
                  drag = true;
                  editing = false;
                  arrow = undefined;
                  return;
              }
              arrow = undefined;
              const { x, y } = pt(e);
              if (this.edit && (editing || !drag)) {
                  editing = false;
                  let id = (_b = (_a = this.mapCell({ x, y }, this.edit.target).cell) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : -1;
                  if (this.edit.ports) {
                      let best = 11;
                      for (const cell of this.world.cells)
                          if (cell.port && ((_c = this.g) === null || _c === void 0 ? void 0 : _c.owner[cell.id]) === this.edit.target) {
                              const p = this.screen(cell), d = Math.hypot(x - p.x, y - p.y);
                              if (d < best) {
                                  id = cell.id;
                                  best = d;
                              }
                          }
                  }
                  this.onRoute(id, true, { x, y });
                  return;
              }
              if (drag)
                  return;
              // The front layer is above the map. Exact badge hits win, but the
              // invisible touch padding around arrows must not steal a capital or label.
              let nearest, score = Infinity;
              for (const h of this.hit) {
                  const dx = Math.abs(x - h.x), dy = Math.abs(y - h.y);
                  const dist = h.w ? Math.max(dx / h.w, dy / 12) : h.labelWidth ? Math.max(dx / h.labelWidth, dy / h.r) : Math.hypot(dx, dy) / h.r;
                  if (h.w ? (dx > h.w + 4 || dy > 16) : dist > 1)
                      continue;
                  const rank = dist + (h.w ? (dist <= 1 ? 0 : 5) : h.b ? 6 : h.labelWidth ? 4 : 2);
                  if (rank < score) {
                      nearest = h;
                      score = rank;
                  }
              }
              if (nearest) {
                  this.onPick(nearest.i, nearest.b, nearest.cell);
                  return;
              }
              const { cell, home } = this.mapCell({ x, y });
              if (cell && this.g)
                  this.onPick(this.g.owner[cell.id], undefined, cell.id);
              else if (home >= 0)
                  this.onPick(home);
          };
          const cancel = () => {
              drag = true;
              arrow = undefined;
              if (editing)
                  this.onCancelOrder();
              editing = false;
          };
          el.onpointercancel = el.onlostpointercapture = e => { if (points.delete(e.pointerId))
              cancel(); };
          const reset = () => { if (points.size) {
              points.clear();
              cancel();
          } };
          document.addEventListener('visibilitychange', reset);
          window.addEventListener('blur', reset);
          window.addEventListener('pagehide', reset);
          el.onwheel = e => {
              e.preventDefault();
              const b = el.getBoundingClientRect();
              const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? b.height : 1;
              this.zoom(Math.exp(-clamp(e.deltaY * unit, -220, 220) * .0015), e.clientX - b.left, e.clientY - b.top);
          };
      }
      draw(t) {
          var _a, _b, _c, _d, _e;
          const a = this.target;
          const dt = Math.min(90, t - this.lastFrame);
          this.lastFrame = t;
          this.frame++;
          if (this.quality && !this.terrainRequested && !this.relief.src) {
              this.terrainRequested = true;
              // Let the playable vector layer reach the screen first.
              requestAnimationFrame(() => {
                  if (this.quality && this.terrainRequested && !this.relief.src) {
                      this.relief.src = this.quality === 1 || innerWidth < 850 || innerHeight < 540 || matchMedia('(pointer:coarse)').matches ? './relief-small.webp' : './relief.webp';
                  }
              });
          }
          if (this.motion || this.draft.length)
              this.visualTime += dt;
          if (this.frame % 90 === 0)
              for (const [id, s] of this.slides)
                  if (s.frame < this.frame - 120)
                      this.slides.delete(id);
          if (a) {
              const dx = diff(a.x, this.center.x), dy = a.y - this.center.y, ds = a.z - this.z;
              if (Math.abs(dx) * this.z + Math.abs(dy) * this.z + Math.abs(ds) * 200 < 1)
                  this.move(a.x, a.y, a.z, true);
              else {
                  this.center.x = mod(this.center.x + dx * .23);
                  this.center.y += dy * .23;
                  this.z += ds * .23;
                  this.dirty = true;
              }
          }
          if (this.dirty) {
              // Daily updates and route previews can change only the foreground.
              // Compare values because the simulation mutates its owner array in place.
              const owner = this.frozen || ((_a = this.g) === null || _a === void 0 ? void 0 : _a.owner) || [];
              this.masters = this.pick ? [] : this.frozen ? this.frozenLords : allegiance(this.g);
              const view = [this.masters.join(','), this.width, this.height, this.dpr, this.ax, this.ay, this.center.x, this.center.y, this.z,
                  this.quality, this.pick, this.selected, (_b = this.toolBox) === null || _b === void 0 ? void 0 : _b.x, (_c = this.toolBox) === null || _c === void 0 ? void 0 : _c.y, (_d = this.g) === null || _d === void 0 ? void 0 : _d.player, !!this.frozen, this.inspectedCell, (_e = this.edit) === null || _e === void 0 ? void 0 : _e.target, this.relief.naturalWidth].join('/');
              const changed = owner.length !== this.paintedOwners.length || owner.some((n, i) => n !== this.paintedOwners[i]);
              if (changed) {
                  this.occupied = owner.length ? this.world.cells.filter(p => owner[p.id] !== p.home) : [];
                  // A wholly occupied country needs just one fill and no interior frontier.
                  this.homeland = this.caps.map(p => { var _a; return (_a = owner[p.id]) !== null && _a !== void 0 ? _a : p.home; });
                  if (owner.length)
                      for (const cell of this.world.cells)
                          if (this.homeland[cell.home] !== owner[cell.id])
                              this.homeland[cell.home] = -1;
                  this.mixed = this.occupied.filter(p => this.homeland[p.home] === -1);
                  this.bordersChanged = new Path2D();
                  this.extraBorders = [];
                  for (const home of new Set(this.mixed.map(p => p.home))) {
                      for (const edge of this.controlEdges(home))
                          if (owner[edge.a] !== owner[edge.b]) {
                              if (this.bordersChanged.addPath)
                                  this.bordersChanged.addPath(edge.path);
                              else
                                  this.extraBorders.push(edge.path);
                          }
                  }
                  this.paintedOwners = owner.slice();
              }
              if (view !== this.paintedView || changed) {
                  this.paint();
                  this.paintedView = view;
              }
              this.dirty = false;
          }
          const c = this.f;
          c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
          c.clearRect(0, 0, this.width, this.height);
          this.hit = [];
          this.badges = [];
          if (this.pick) {
              const pos = this.screen(this.caps[this.selected]);
              c.save();
              c.translate(pos.x, pos.y);
              const phase = (t % 2450) / 2450;
              c.strokeStyle = 'rgba(255,223,144,' + (.83 - phase * .83) + ')';
              c.lineWidth = 1.5;
              c.beginPath();
              c.arc(0, 0, 14 + phase * 28, 0, TAU);
              c.stroke();
              c.restore();
          }
          else if (this.edit) {
              this.drawOrder();
          }
          else if (this.g && !this.frozen) {
              const mine = this.g.player;
              for (const b of this.g.battles)
                  if (b.attacker !== mine && b.defender !== mine)
                      this.attack(b, this.visualTime, false, false);
              if (!this.draft.length)
                  for (const b of this.g.battles)
                      if (b.attacker === mine || b.defender === mine)
                          this.attack(b, this.visualTime, true, false);
              for (const b of this.draft)
                  this.attack(b, this.visualTime, true, true);
              this.drawBadges();
          }
          this.hit.push(...this.baseLabels);
      }
      // Sectors share the same snapped vertices in world.json. Extract their
      // common edges once, lazily, for each country that loses land. Drawing an
      // outline around every occupied cell would imply borders inside a conquest.
      controlEdges(home) {
          const cached = this.seams.get(home);
          if (cached)
              return cached;
          const edges = [];
          const regions = this.world.cells.filter(v => v.home === home);
          const rings = new Map(regions.map(v => [v.id, v.path.split('Z').filter(Boolean).map(r => r.slice(1).split(' '))]));
          for (const a of regions) {
              const next = new Map();
              for (const ring of rings.get(a.id)) {
                  let p = ring[ring.length - 1];
                  for (const q of ring) {
                      next.set(p, q);
                      p = q;
                  }
              }
              for (const b of a.adj) {
                  if (b >= a.id || !rings.has(b))
                      continue;
                  let line = '';
                  for (const ring of rings.get(b)) {
                      let p = ring[ring.length - 1], drawing = false;
                      for (const q of ring) {
                          const shared = next.get(q) === p;
                          if (shared)
                              line += (drawing ? ' ' : 'M' + p + ' ') + q;
                          drawing = shared;
                          p = q;
                      }
                  }
                  if (line)
                      edges.push({ a: a.id, b, path: new Path2D(line) });
              }
          }
          this.seams.set(home, edges);
          return edges;
      }
      paint() {
          var _a, _b, _c, _d, _e, _f, _g;
          const { c, width: w, height: h, z, dpr, world } = this;
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.lineCap = 'round';
          c.lineJoin = 'round';
          const bg = c.createRadialGradient(this.ax, this.ay, 0, this.ax, this.ay, Math.max(w, h) * .78);
          bg.addColorStop(0, '#18394b');
          bg.addColorStop(.62, '#0d2636');
          bg.addColorStop(1, '#06131f');
          c.fillStyle = bg;
          c.fillRect(0, 0, w, h);
          const left = this.ax - this.center.x * z, top = this.ay - this.center.y * z;
          const sel = this.pick ? this.selected : (_b = (_a = this.g) === null || _a === void 0 ? void 0 : _a.player) !== null && _b !== void 0 ? _b : 0;
          const owner = this.frozen || ((_c = this.g) === null || _c === void 0 ? void 0 : _c.owner);
          const occupied = this.occupied, fronts = this.bordersChanged;
          if (typeof DOMMatrix !== 'undefined') {
              const matrix = new DOMMatrix().scale(1 / z);
              if (occupied.length)
                  (_e = (_d = this.pattern) === null || _d === void 0 ? void 0 : _d.setTransform) === null || _e === void 0 ? void 0 : _e.call(_d, matrix);
              if (this.masters.some(i => i >= 0))
                  (_g = (_f = this.grid) === null || _f === void 0 ? void 0 : _f.setTransform) === null || _g === void 0 ? void 0 : _g.call(_f, matrix);
          }
          const start = Math.floor(-left / (W * z)), end = Math.ceil((w - left) / (W * z));
          for (let m = start; m < end; m++) {
              const ox = left + m * W * z;
              c.save();
              c.translate(ox, top);
              c.scale(z, z);
              // A single soft silhouette avoids tessellating three wide strokes
              // around every island at world scale. Shadow blur uses bitmap pixels.
              if (this.quality === 2 && typeof Path2D.prototype.addPath === 'function') {
                  if (!this.coast) {
                      this.coast = new Path2D();
                      for (let i = 0; i < world.land.length; i++)
                          this.coast.addPath(this.outline(i));
                  }
                  c.save();
                  c.shadowColor = '#8bd2df88';
                  c.shadowBlur = 6 * dpr;
                  c.fillStyle = '#18394b';
                  c.fill(this.coast, 'evenodd');
                  c.restore();
              }
              const visible = (p) => {
                  const box = this.bounds[p.id];
                  return ox + box[1] * z >= -16 && ox + box[0] * z <= w + 16 && top + box[3] * z >= -16 && top + box[2] * z <= h + 16;
              };
              const shown = [];
              for (let i = 0; i < world.land.length; i++) {
                  const box = this.bounds[world.cells.length + i];
                  if (ox + box[1] * z < -16 || ox + box[0] * z > w + 16 || top + box[3] * z < -16 || top + box[2] * z > h + 16)
                      continue;
                  shown.push(i);
                  const p = this.outline(i), holder = !this.pick && this.homeland[i] >= 0 ? this.homeland[i] : i;
                  c.fillStyle = this.territory(holder);
                  c.fill(p, 'evenodd');
                  c.fillStyle = holder === sel ? '#ff853b0b' : this.pick ? '#09182745' : '#0918272b';
                  c.fill(p, 'evenodd');
                  if (this.masters[holder] >= 0) {
                      c.fillStyle = this.grid || '#050a1244';
                      c.fill(p, 'evenodd');
                  }
              }
              // Full controller colour under the same relief pass as the homeland.
              if (owner)
                  for (const cell of this.mixed) {
                      if (!visible(cell))
                          continue;
                      const n = owner[cell.id], p = this.path(cell.id), color = this.territory(n);
                      c.fillStyle = color;
                      c.fill(p, 'evenodd');
                      stroke(c, p, color, .65 / z);
                      c.fillStyle = n === sel ? '#ff853b0b' : '#0918272b';
                      c.fill(p, 'evenodd');
                      if (this.masters[n] >= 0) {
                          c.fillStyle = this.grid || '#050a1244';
                          c.fill(p, 'evenodd');
                      }
                  }
              if (this.quality && this.relief.naturalWidth) {
                  c.save();
                  c.globalCompositeOperation = 'overlay';
                  c.globalAlpha = .59;
                  c.drawImage(this.relief, 0, 0, W, H);
                  c.restore();
              }
              const step = z > 1.6 ? 50 : z > .66 ? 100 : 200;
              c.beginPath();
              for (let x = 0; x < W; x += step) {
                  c.moveTo(x, -1800);
                  c.lineTo(x, 3600);
              }
              for (let y = -1800; y < 3600; y += step) {
                  c.moveTo(0, y);
                  c.lineTo(W, y);
              }
              c.strokeStyle = '#c6e6ed12';
              c.lineWidth = .75 / z;
              c.stroke();
              c.beginPath();
              for (let x = 0; x < W; x += step)
                  for (let y = 0; y < H; y += step) {
                      c.moveTo(x - 2.6 / z, y);
                      c.lineTo(x + 2.6 / z, y);
                      c.moveTo(x, y - 2.6 / z);
                      c.lineTo(x, y + 2.6 / z);
                  }
              c.strokeStyle = '#c2e0e543';
              c.lineWidth = .8 / z;
              c.stroke();
              if (this.quality && z > .36)
                  stroke(c, this.water, '#91c3ce77', Math.min(1.25, .66 * z + .19) / z);
              if (!this.pick && z > (this.quality ? .74 : 1.1)) {
                  c.lineWidth = .63 / z;
                  c.strokeStyle = '#0b14263f';
                  for (const cell of world.cells)
                      if (visible(cell))
                          c.stroke(this.path(cell.id));
              }
              if (this.edit && this.g) {
                  for (const cell of world.cells) {
                      if (!visible(cell))
                          continue;
                      const p = this.path(cell.id);
                      if (this.g.owner[cell.id] === this.edit.target) {
                          stroke(c, p, '#ffe5a994', 1.1 / z);
                      }
                      else if (this.g.owner[cell.id] !== this.g.player) {
                          c.fillStyle = '#03101c83';
                          c.fill(p, 'evenodd');
                      }
                  }
              }
              if (occupied.length) {
                  c.fillStyle = this.pattern || '#fff3d21a';
                  for (const i of shown)
                      if (this.homeland[i] >= 0 && this.homeland[i] !== i)
                          c.fill(this.outline(i), 'evenodd');
                  for (const cell of this.mixed)
                      if (visible(cell))
                          c.fill(this.path(cell.id), 'evenodd');
                  for (const edge of this.extraBorders) {
                      stroke(c, edge, '#08121ee8', 3.5 / z);
                      stroke(c, edge, '#fff2b9', 1.7 / z);
                  }
                  stroke(c, fronts, '#08121ee8', 3.5 / z);
                  stroke(c, fronts, '#fff2b9', 1.7 / z);
              }
              c.lineJoin = 'round';
              stroke(c, this.borders, '#041220bc', 2 / z);
              stroke(c, this.borders, '#eee5ca99', .7 / z);
              shown.forEach(i => {
                  const p = this.outline(i);
                  if (i === sel) {
                      stroke(c, p, '#ffa2482e', 5 / z);
                      stroke(c, p, '#ffbe5fb0', 2.2 / z);
                      stroke(c, p, '#ffe3a5', 1.25 / z);
                  }
                  else if (this.quality)
                      stroke(c, p, '#c2e0e23b', .75 / z);
              });
              stroke(c, this.lines, '#f9d8a5', 1.3 / z);
              for (const [x, y] of islands)
                  dot(c, 1800 + 10 * x, 900 - 10 * y, Math.max(1.12 / z, .72), this.territory(0));
              if (!this.pick && !this.frozen && world.cells[this.inspectedCell]) {
                  const p = this.path(this.inspectedCell);
                  c.fillStyle = '#fff3ad47';
                  c.fill(p, 'evenodd');
                  stroke(c, p, '#0e1a27c9', 4 / z);
                  stroke(c, p, '#fff8cd', 2.1 / z);
              }
              if (z > .91)
                  for (const p of world.cells)
                      if (!p.capital && visible(p)) {
                          if (p.terrain === 3) {
                              dot(c, p.x, p.y, 2.4 / z, '#070f1aaf');
                              dot(c, p.x, p.y, 1.45 / z, '#f5e6c0');
                          }
                          if (!this.pick && p.port && p.id !== 144 && p.id !== 145) {
                              c.save();
                              c.translate(p.x, p.y);
                              c.scale(1 / z, 1 / z);
                              dot(c, 0, 0, 6, '#052034bf');
                              c.strokeStyle = '#d2f3ff';
                              c.lineWidth = 1.15;
                              c.beginPath();
                              c.arc(0, -2.4, 1.25, 0, TAU);
                              c.moveTo(0, -1);
                              c.lineTo(0, 4);
                              c.moveTo(-3.7, 1);
                              c.quadraticCurveTo(0, 6.7, 3.7, 1);
                              c.stroke();
                              c.restore();
                          }
                      }
              c.restore();
          }
          const taken = [];
          if (this.toolBox)
              taken.push(this.toolBox);
          this.baseLabels = [];
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const points = this.caps.map(p => this.screen(p));
          const free = (x, y, width, height, ignore = -1) => x - width / 2 > 2 && x + width / 2 < w - 2 && y - height / 2 > 2 && y + height / 2 < h - 2 &&
              !taken.some(p => Math.abs(p.x - x) < (width + p.width) / 2 + 6 && Math.abs(p.y - y) < (height + p.height) / 2 + 5) &&
              (this.pick || !points.some((p, i) => i !== ignore && Math.abs(p.x - x) < width / 2 + 7 && Math.abs(p.y - y) < height / 2 + 7));
          const labelHit = (x, y, width, height, cell, i) => {
              taken.push({ x, y, width, height });
              this.baseLabels.push({ x, y, r: height / 2, labelWidth: width / 2, i, cell: this.pick ? undefined : cell.id });
          };
          const order = nations.map((_, i) => i).filter(i => i !== sel);
          if (owner && !this.pick) {
              const priority = (i) => this.masters[i] === sel ? 3 : owner[this.caps[i].id] !== i ? 2 : this.masters[i] >= 0 ? 1 : 0;
              order.sort((a, b) => priority(b) - priority(a));
          }
          for (const i of [sel, ...order]) {
              const p = this.caps[i], { x, y } = points[i], key = sel === i;
              if (x < -60 || y < -60 || x > w + 60 || y > h + 60)
                  continue;
              const label = this.paintName(i), dependent = this.masters[i] >= 0;
              const size = dependent ? clamp(12 + Math.sqrt(z) * 2.2, 12, 16) : key ? (this.pick ? clamp(20 + z * 5, 21, 32) : 19) : clamp(12 + Math.sqrt(z) * 3.4, 12, 19);
              const offset = key ? size * .8 + 10 : size * .75 + 6;
              const tw = label.length * (size + 2) + (dependent ? 12 : 0);
              let ty = y - offset;
              if (this.toolBox && Math.abs(x - this.toolBox.x) < (tw + this.toolBox.width) / 2 + 6 &&
                  Math.abs(ty - this.toolBox.y) < (size + this.toolBox.height) / 2 + 6)
                  ty = y + offset;
              c.save();
              c.translate(x, y);
              const capitalOwner = owner && !this.pick ? owner[p.id] : i;
              const marked = capitalOwner !== i;
              const r = key ? 8 : marked || dependent ? 5.5 : 4.1;
              c.rotate(Math.PI / 4);
              c.lineWidth = key ? 1.8 : 1.2;
              c.strokeStyle = key ? '#ffde8b' : '#fff5d9';
              c.fillStyle = '#101b26';
              c.fillRect(-r, -r, 2 * r, 2 * r);
              c.strokeRect(-r, -r, 2 * r, 2 * r);
              c.fillStyle = marked || dependent ? this.territory(capitalOwner) : key ? '#ffcc66' : '#fff1cb';
              c.fillRect(-r * .52, -r * .52, r * 1.04, r * 1.04);
              c.restore();
              // A visible capital remains tappable when its label has been suppressed.
              this.baseLabels.push(this.pick ? { x, y, r: 10, i } : { x, y, r: r * 1.42 + 1, i: capitalOwner, cell: p.id });
              if (this.edit && i === this.edit.target)
                  continue;
              if (marked) {
                  // A two-line locator is also the hit target for the original capital,
                  // even if only a fragment of its former homeland is still held.
                  const controller = this.paintName(capitalOwner);
                  const font = key || z >= 1.5 ? 14 : 12;
                  const width = font * (Math.max(label.length, controller.length) + 2) + 23, height = font * 2 + 12;
                  const dy = height / 2 + (key ? 16 : 11), dx = width / 2 + (key ? 16 : 11);
                  const places = [[x, y - dy], [x, y + dy], [x + dx, y], [x - dx, y]];
                  const pos = places.find(([a, b]) => free(a, b, width, height, i));
                  if (!pos)
                      continue;
                  const [a, b] = pos;
                  labelHit(a, b, width, height, p, capitalOwner);
                  c.save();
                  c.translate(a, b);
                  rect(c, width, height);
                  c.fillStyle = '#091621e6';
                  c.fill();
                  c.strokeStyle = capitalOwner === sel ? '#ffcc78' : '#c5dce382';
                  c.lineWidth = 1;
                  c.stroke();
                  c.textAlign = 'left';
                  c.font = '12px ' + badgeFont;
                  c.fillStyle = '#c1d1d8';
                  c.fillText('原属 ' + label, -width / 2 + 8, -font * .6);
                  c.fillStyle = this.territory(capitalOwner);
                  c.fillRect(-width / 2 + 6, 2, 5, font);
                  c.fillStyle = capitalOwner === sel ? '#ffda8d' : '#fff6df';
                  c.font = 'bold ' + font + 'px ' + badgeFont;
                  c.fillText('现控 ' + controller, -width / 2 + 14, font * .6);
                  c.restore();
                  continue;
              }
              if (this.pick) {
                  if (taken.some(t => Math.abs(t.x - x) < (tw + t.width) / 2 + 11 && Math.abs(t.y - ty) < size + 17) ||
                      x - tw / 2 < 2 || x + tw / 2 > w - 2 || ty < size / 2 + 3 || ty > h - size / 2 - 3)
                      continue;
                  taken.push({ x, y: ty, width: tw, height: size });
                  this.baseLabels.push({ x, y: ty, r: size / 2 + 3, labelWidth: tw / 2, i });
              }
              else {
                  if (dependent) {
                      const height = size + 10, gap = height / 2 + 9;
                      const choices = [[x, y - gap], [x, y + gap], [x - tw / 2 - 11, y], [x + tw / 2 + 11, y], [clamp(x, tw / 2 + 5, w - tw / 2 - 5), y - 2 * gap]];
                      const spot = choices.find(([cx, cy]) => free(cx, cy, tw, height, i));
                      if (!spot)
                          continue;
                      const [cx, cy] = spot;
                      labelHit(cx, cy, tw, height, p, capitalOwner);
                      c.save();
                      c.translate(cx, cy);
                      rect(c, tw, height);
                      c.fillStyle = '#07131eee';
                      c.fill();
                      c.strokeStyle = this.masters[i] === sel ? '#f7c574' : '#beb695';
                      c.lineWidth = 1;
                      c.stroke();
                      c.fillStyle = this.territory(i);
                      c.fillRect(-tw / 2 + 4, -height / 2 + 4, 4, height - 8);
                      c.font = 'bold ' + size + 'px ' + badgeFont;
                      c.fillStyle = '#ffe1a0';
                      c.fillText(label, 3, 0);
                      c.restore();
                      continue;
                  }
                  if (!free(x, ty, tw, size + 4, i))
                      continue;
                  labelHit(x, ty, tw, size + 4, p, capitalOwner);
              }
              c.save();
              c.translate(x, ty);
              c.font = 'bold ' + size + 'px ' + badgeFont;
              c.shadowColor = '#040812';
              c.shadowBlur = this.quality === 2 ? 5 : 0;
              c.lineWidth = 3;
              c.strokeStyle = '#050d1975';
              c.fillStyle = key ? '#ffedb7' : '#fff8e9';
              c.strokeText(label, 0, 0);
              c.fillText(label, 0, 0);
              c.restore();
          }
          if (!owner || !occupied.length || z < .38)
              return;
          // One compact map tag per substantial connected pocket. Anchor it to
          // an actual cell, never a centroid in water or another country's enclave.
          const seen = new Uint8Array(world.cells.length);
          for (const seed of occupied) {
              if (seen[seed.id])
                  continue;
              const group = [seed], n = owner[seed.id];
              seen[seed.id] = 1;
              let sx = 0, sy = 0, capital = false;
              for (const p of group) {
                  sx += diff(p.x, seed.x);
                  sy += p.y;
                  if (p.capital && taken.some(t => Math.hypot(t.x - points[p.home].x, t.y - points[p.home].y) < 75))
                      capital = true;
                  for (const j of p.adj)
                      if (!seen[j] && owner[j] === n && world.cells[j].home === seed.home) {
                          seen[j] = 1;
                          group.push(world.cells[j]);
                      }
              }
              if (group.length < Math.max(capital ? 14 : 4, Math.ceil(3 / z)))
                  continue;
              const cx = seed.x + sx / group.length, cy = sy / group.length;
              const label = this.paintName(n) + '控制', width = label.length * 12 + 22;
              let score = Infinity, anchor;
              for (const p of group) {
                  if (p.capital)
                      continue;
                  const { x, y } = this.screen(p);
                  if (!free(x, y, width + 4, 24))
                      continue;
                  if (capital && Math.hypot(x - points[p.home].x, y - points[p.home].y) < width + 50)
                      continue;
                  const d = diff(p.x, cx) ** 2 + (p.y - cy) ** 2;
                  if (d < score) {
                      score = d;
                      anchor = p;
                  }
              }
              if (!anchor)
                  continue;
              const { x, y } = this.screen(anchor);
              labelHit(x, y, width, 21, anchor, n);
              c.save();
              c.translate(x, y);
              rect(c, width, 21);
              c.fillStyle = '#0a1b2dd6';
              c.fill();
              c.fillStyle = this.territory(n);
              c.fillRect(-width / 2 + 5, -6, 5, 12);
              c.fillStyle = n === sel ? '#ffda8d' : '#fffcec';
              c.font = 'bold 12px ' + badgeFont;
              c.fillText(label, 4, 0);
              c.restore();
          }
      }
      unitFor(b, ourSide = false) {
          var _a;
          const raid = !ourSide || b.attacker === ((_a = this.g) === null || _a === void 0 ? void 0 : _a.player);
          const troops = raid ? b.attackUnits : b.defendUnits;
          const r = b.reason;
          const role = this.world.cells[b.from].sea.includes(b.to) ? 5 :
              this.world.cells[b.to].terrain === 3 || r.includes('攻坚') ? 2 :
                  raid && (r.includes('装甲') || r.includes('突破')) ? 1 :
                      raid && r.includes('侧翼') ? 3 : raid && r.includes('空中') ? 4 : 0;
          return troops[role] > 0 ? role : troops.indexOf(Math.max(...troops));
      }
      selectedSector(b) {
          var _a, _b;
          return ((_a = this.inspecting) === null || _a === void 0 ? void 0 : _a.slot) === b.slot && this.inspecting.enemy === (b.attacker === ((_b = this.g) === null || _b === void 0 ? void 0 : _b.player) ? b.defender : b.attacker);
      }
      attack(b, now, strong, draft) {
          var _a;
          const { f: c, world, z } = this;
          const from = world.cells[b.from], to = world.cells[b.to], start = this.screen(from);
          const goal = { x: start.x + diff(to.x, from.x) * z, y: start.y + (to.y - from.y) * z };
          const tx = goal.x - start.x, ty = goal.y - start.y, len = Math.hypot(tx, ty) || 1, nx = tx / len, ny = ty / len;
          if (Math.max(start.x, goal.x) < -110 || Math.min(start.x, goal.x) > this.width + 110 || Math.max(start.y, goal.y) < -110 || Math.min(start.y, goal.y) > this.height + 110)
              return;
          const sea = !!b.shore || from.sea.includes(b.to), mine = b.attacker === ((_a = this.g) === null || _a === void 0 ? void 0 : _a.player);
          const col = strong ? mine ? '#ffba43' : '#ff6f60' : '#ffc66c';
          const slot = b.attacker + '-' + b.from + '-' + b.to;
          let p = clamp(b.progress, 0, 1);
          if (!draft) {
              const prev = this.slides.get(slot);
              if (prev && prev.frame === this.frame - 1 && this.motion)
                  p = prev.p + (p - prev.p) * .105;
              this.slides.set(slot, { p, frame: this.frame });
          }
          const phase = now / 1000 + b.slot * .37;
          const selected = strong && this.selectedSector(b);
          const small = z < .8 || len < 17;
          if (!strong && small) {
              dot(c, start.x + tx * .5, start.y + ty * .5, 1.8, '#ffd885a1');
              return;
          }
          c.save();
          c.globalAlpha = strong ? 1 : .49;
          if (!draft && p > 0 && (!sea || p > .78) && (!small || strong)) {
              c.save();
              c.translate(goal.x - to.x * z, goal.y - to.y * z);
              c.scale(z, z);
              c.clip(this.path(to.id), 'evenodd');
              const depth = Math.max(15, Math.min(48, len / z * .52));
              const radius = sea ? (p * 1.3) * depth : (.65 + p * 1.05) * depth;
              c.beginPath();
              c.arc(to.x - nx * (1 - p) * depth, to.y - ny * (1 - p) * depth, radius, 0, TAU);
              c.fillStyle = this.territory(b.attacker) + 'b8';
              c.fill();
              c.lineWidth = (small ? 1.5 : 2.8) / z;
              c.strokeStyle = col;
              if (this.quality === 2 && strong && !small) {
                  c.shadowBlur = 8;
                  c.shadowColor = col;
              }
              c.stroke();
              c.restore();
          }
          const fraction = draft ? .95 : .48 + .51 * p;
          const x = start.x + tx * fraction, y = start.y + ty * fraction;
          if (!b.stopped) {
              // Keep the full plan for the leading axis and close views. In overview,
              // suppress the far end of overlapping routes on supporting axes.
              const full = strong && (selected || b.slot === 0 || z >= 2.5 || draft && z >= 1.2);
              const line = new Path2D();
              line.moveTo(start.x, start.y);
              let q = start, last = from;
              for (let i = 1; i < b.route.length && i < (b.manual ? b.route.length : full ? 5 : small ? 2 : 3); i++) {
                  const cell = world.cells[b.route[i]], x = q.x + diff(cell.x, last.x) * z, y = q.y + (cell.y - last.y) * z;
                  line.lineTo(x, y);
                  q = { x, y };
                  last = cell;
              }
              c.lineCap = 'round';
              c.lineJoin = 'round';
              c.setLineDash(small ? [3, 4] : [6, 6]);
              c.lineDashOffset = b.rate > 0 || draft ? -phase * 16 : 0;
              stroke(c, line, '#211322a0', full ? 3.5 : 2.4);
              stroke(c, line, b.manual ? '#ffe561' : mine || !strong ? '#ffe7a7' : '#ffc2b0', b.manual ? 3 : full ? 1.8 : 1.15);
              c.setLineDash([]);
              if (full) {
                  c.strokeStyle = col;
                  c.lineWidth = 1.4;
                  c.beginPath();
                  c.arc(q.x, q.y, small ? 5 : 8, 0, TAU);
                  c.stroke();
                  dot(c, q.x, q.y, small ? 1.6 : 2.5, col);
              }
              const head = Math.min(strong ? 15 : 8, Math.max(4, len * .28)), tail = Math.max(0, len * fraction - head * .8);
              c.save();
              c.translate(x, y);
              c.rotate(Math.atan2(ty, tx));
              if (draft)
                  c.globalAlpha = .78;
              c.beginPath();
              c.moveTo(-head - tail, -head * .19);
              c.lineTo(-head, -head * .26);
              c.lineTo(-head, -head * .63);
              c.lineTo(0, 0);
              c.lineTo(-head, head * .63);
              c.lineTo(-head, head * .26);
              c.lineTo(-head - tail, head * .19);
              c.closePath();
              if (this.quality === 2 && strong && !small) {
                  c.shadowBlur = 8;
                  c.shadowColor = col;
              }
              c.lineWidth = small ? 1 : 1.2;
              c.strokeStyle = '#fff6ce';
              c.fillStyle = col;
              c.fill();
              c.stroke();
              if (strong && !small && !draft && b.rate > 0) {
                  for (let j = 0; j < 4; j++) {
                      const time = mod(phase * 1.5 + .37 * j, 1);
                      dot(c, Math.sin(j * 9) * 12 * time, Math.cos(j * 3) * 11 * time, (1 - time) * 2.7, '#fff3bd');
                  }
              }
              c.restore();
          }
          if (strong) {
              const enemy = mine ? b.defender : b.attacker;
              const at = sea ? { x, y } : mine ? start : goal;
              // Defenders sit on the friendly shore. Draw a visible blocking line when
              // the attack cannot advance, so a held position never looks like a rout.
              if (b.rate <= 0 || b.stopped) {
                  c.save();
                  c.translate(x, y);
                  c.rotate(Math.atan2(ty, tx));
                  c.beginPath();
                  c.moveTo(-2, -7);
                  c.lineTo(3, -5);
                  c.lineTo(3, 5);
                  c.lineTo(-2, 7);
                  c.strokeStyle = '#161d2b';
                  c.lineWidth = 4.3;
                  c.stroke();
                  c.strokeStyle = mine ? '#ff9686' : '#ffdd87';
                  c.lineWidth = 2.3;
                  c.stroke();
                  c.restore();
              }
              if (selected) {
                  c.strokeStyle = '#fff6d2';
                  c.lineWidth = 1.6;
                  c.beginPath();
                  c.arc(x, y, 15 + Math.sin(phase * 3) * 2, 0, TAU);
                  c.stroke();
              }
              this.hit.push({ x, y, i: enemy, r: 14, b });
              this.badges.push({ x: 0, y: 0, at, head: { x, y }, b, col, ownAttack: mine, enemy, w: 0 });
          }
          c.restore();
      }
      drawBadges() {
          const { f: c, area, z, badges } = this;
          if (!badges.length)
              return;
          const right = area.x + area.w, bottom = area.y + area.h;
          const mini = area.h < 205 || area.w < 420;
          const wide = this.width >= 850 && this.height > 535;
          const taken = [];
          // Layout labels after drawing ALL arrows. Prioritise the selected sector,
          // keep each leader line short, and shrink individual tags in dense regions.
          badges.sort((a, b) => Number(this.selectedSector(b.b)) - Number(this.selectedSector(a.b)));
          for (const tag of badges) {
              const { at, head, b } = tag;
              if (at.x < area.x - 38 || at.x > right + 38 || at.y < area.y - 38 || at.y > bottom + 38) {
                  if (head.x < area.x || head.x > right || head.y < area.y || head.y > bottom)
                      continue;
                  tag.at = head;
              }
              const ax = tag.at.x, ay = tag.at.y;
              const sy = ay > head.y ? 1 : -1, sx = ax < head.x ? -1 : 1;
              const dense = z < .72 || mini && badges.length > 5;
              const widths = this.selectedSector(b) || !dense && z >= 1.37 ? [104, 57, 36, 23] :
                  z > .33 && !(mini && badges.length > 8) ? [57, 36, 23] : area.h < 165 && badges.length >= 10 ? [23] : [36, 23];
              const free = (x, y, w, relax) => {
                  if (taken.some(t => Math.abs(t.x - x) < (t.w + w) / 2 + 4 && Math.abs(t.y - y) < 28))
                      return false;
                  if ((wide ? y > this.height * .4 - 16 && y < this.height * .4 + 214 : y < area.y + 66) && x + w / 2 > right - 53)
                      return false;
                  if (!relax && badges.some(t => Math.abs(t.head.x - x) < w / 2 + 7 && Math.abs(t.head.y - y) < 19))
                      return false;
                  return !this.baseLabels.some(t => Math.abs(t.x - x) < w / 2 + (relax ? 12 : 31) && Math.abs(t.y - y) < (relax ? 16 : 26));
              };
              outer: for (const w of widths) {
                  const extent = w / 2 + 5;
                  const offsets = [[0, sy * 23], [sx * extent, sy * 14], [0, -sy * 24], [sx * extent, -sy * 15], [-sx * extent, sy * 14], [-sx * extent, -sy * 15],
                      [0, sy * 50], [sx * extent, sy * 45], [-sx * extent, sy * 45], [0, -sy * 50], [sx * extent, -sy * 45], [-sx * extent, -sy * 45]];
                  if (w <= 36)
                      for (const dx of [sx * 43, -sx * 43, sx * 64, -sx * 64]) {
                          for (const dy of [0, sy * 31, -sy * 31, sy * 58, -sy * 58, sy * 16, -sy * 16])
                              offsets.push([dx, dy]);
                      }
                  for (let k = 0; k < offsets.length * (w === 36 || widths.length === 1 ? 2 : 1); k++) {
                      const [dx, dy] = offsets[k % offsets.length];
                      const x = clamp(ax + dx, area.x + extent, right - extent), y = clamp(ay + dy, area.y + 20, bottom - 18);
                      if (!free(x, y, w, w === 23 && widths.length > 1 || k >= offsets.length))
                          continue;
                      tag.x = x;
                      tag.y = y;
                      tag.w = w;
                      taken.push(tag);
                      break outer;
                  }
              }
              if (!tag.w) {
                  dot(c, head.x, head.y, 4, '#101d29');
                  dot(c, head.x, head.y, 2.8, tag.col);
                  continue;
              }
              c.beginPath();
              c.moveTo(ax, ay);
              c.lineTo(tag.x, tag.y);
              c.strokeStyle = '#061728b8';
              c.lineWidth = 2.7;
              c.stroke();
              c.strokeStyle = tag.col;
              c.lineWidth = 1.2;
              c.stroke();
              dot(c, ax, ay, 2.4, tag.col);
          }
          for (const tag of taken) {
              const { b, x, y, w, col, ownAttack, enemy } = tag;
              const swing = (ownAttack ? 1 : -1) * (b.pressure > 1.05 ? 1 : b.pressure < .95 ? -1 : 0);
              const state = b.stopped ? '停' : swing > 0 ? '优' : swing < 0 ? '劣' : '平';
              const tint = b.stopped ? '#b3c5d1' : swing > 0 ? '#66e4be' : swing < 0 ? '#ff8576' : '#ffe0a5';
              const intent = b.stopped ? '整' : ownAttack ? b.counter ? '反' : '攻' : '守';
              const number = String(b.slot + 1).padStart(2, '0');
              const left = -w / 2;
              c.save();
              c.translate(x, y);
              rect(c, w, 23);
              c.fillStyle = '#081520f7';
              c.fill();
              c.strokeStyle = this.selectedSector(b) ? '#fff6d2' : col;
              c.lineWidth = this.selectedSector(b) ? 2 : 1.2;
              c.stroke();
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.font = 'bold 12px ' + badgeFont;
              if (w > 36) {
                  c.fillStyle = col + '28';
                  c.fillRect(left + 1, -9, 18, 19);
                  c.fillStyle = col;
                  c.fillText(intent, left + 10, 0);
              }
              c.fillStyle = w === 23 ? tint : '#fff3db';
              c.fillText(number, w === 23 ? 0 : left + (w > 36 ? 29 : 10), 0);
              if (w > 57) {
                  const units = ownAttack ? b.attackUnits : b.defendUnits;
                  const count = units.reduce((s, v) => s + v, 0), unit = this.unitFor(b, true);
                  if (count && this.armies[unit].naturalWidth)
                      c.drawImage(this.armies[unit], left + 40, -8, 22, 16);
                  c.font = 'bold 11px ' + badgeFont;
                  c.fillText('×' + count, left + 73, 0, 25);
              }
              if (w >= 36) {
                  c.fillStyle = tint + '23';
                  c.fillRect(w / 2 - 18, -9, 16, 18);
                  c.fillStyle = tint;
                  c.font = 'bold 12px ' + badgeFont;
                  c.fillText(state, w / 2 - 10, 0);
              }
              c.restore();
              this.hit.push({ x, y, w: w / 2, i: enemy, r: 16, b });
          }
      }
  }

  const name = (i) => nations[i].name;
  const sum$1 = (v) => v.reduce((a, b) => a + b, 0);
  const crest = (id) => '<i class="theaterSeal" style="background:' + nations[id].color + '">' + herald(id, 27) + '</i>';
  const button$1 = (key, text, cls = '', disabled = false) => '<button data-act="' + key + '" class="' + cls + '" ' + (disabled ? 'disabled' : '') + '>' + text + '</button>';
  const intent = (b) => b ? ' on' : '';
  function directives(order) {
      return '<div class="cmdLinks">' +
          button$1('editRoute', icon('route', 18) + '<span>' + (order.points.length ? '目标 · 第 ' + (order.points[order.points.length - 1] + 1) + ' 区' : '拖箭头规划进路') + '</span>') +
          button$1('doctrine', icon('flag', 18) + tactics$1[order.tactic][0] + icon('next', 13)) + '</div>';
  }
  function doctrineList(order) {
      return '<p>同一战线的各路部队共用战术，实际加成取决于本区兵种与地形。</p>' +
          tactics$1.map(([t, d], j) => button$1('doctrinePick:' + j, (j === 0 ? icon('radar', 28) : unitIcon([0, 2, 1, 0, 4][j], 30)) +
              '<div><b>' + t + '</b><small>' + d + '</small></div>' + (order.tactic === j ? icon('ok', 17) : ''), 'row' + intent(order.tactic === j))).join('') +
          '<p>选好战术后，回到作战计划确认下达。</p>';
  }
  function planning(world, target, order, path, adding, task) {
      const id = path[path.length - 1], tags = order.points;
      const label = id != null ? '第 ' + (id + 1) + ' 区 · ' + terrain[world.cells[id].terrain] + (world.cells[id].capital ? ' · 指挥中心' : '') : '选择目标';
      return '<div class="routeTitle"><div>' + icon('route', 20) + '<strong>' + name(target) + ' · 进路规划</strong><span>已暂停</span>' + button$1('routeCancel', icon('close', 19)) + '</div>' +
          '<small>' + (adding ? '点选下一个目标，部队将依次通过各点' : (task === null || task === void 0 ? void 0 : task.sea) ? '点金色港口改登陆点，点内陆选后续目标' : task ? '接敌区已固定，点敌方地块延长路线' : '拖金色箭头或点敌区改终点，点己方前沿改起点') + '</small></div>' +
          '<div class="routeFoot"><div class="routeDesc"><b>' + label + '</b><span>' + Math.max(0, path.length - 1) + ' 段 · ' + tags.length + ' / 6 点</span></div>' +
          '<div class="routeKeys">' + button$1('routeAdd', icon('plus', 15) + (adding ? '点选中' : '途经点'), intent(adding), tags.length >= 6) +
          button$1('routeUndo', '撤销', '', tags.length <= 1) + button$1('routeFit', icon('find', 16) + '全线') +
          button$1('routeReset', task ? '撤下' : '自动') + button$1('routeApply', '采用进路', 'routeApply', !path.length) + '</div></div>';
  }
  function guardView(world, g, order, coast) {
      const id = g.player, edges = neighbors(world, g), counts = guardCounts(g, id, order, edges);
      const staged = post(g, id, edges, order), branch = coast ? 'sea' : 'land';
      const list = staged[branch], manual = coast ? order.coastUnits : order.landUnits;
      const targets = counts.targets[branch], troops = g.countries[id].troops;
      const available = counts.free, other = coast ? counts.land : counts.sea;
      const preset = guardPreset(troops, order, coast, other);
      const tab = (v, n, active, k) => button$1('guardTab:' + k, v + ' ' + n + ' 支', intent(active));
      const selector = (u) => {
          const n = preset[u], limit = troops[u] - other[u];
          return '<div class="forceLine">' + unitIcon(u, 27) + '<b>' + units[u] + '</b><span>可调 ' + limit + '</span>' +
              button$1('less:' + u, icon('minus', 14), '', n === 0) +
              '<input aria-label="' + units[u] + '守备数量" inputmode="numeric" type="number" min="0" max="' + limit + '" value="' + n + '" data-unit="' + u + '">' +
              button$1('plus:' + u, icon('plus', 14), '', n >= limit) + '</div>';
      };
      const regions = targets.map(i => '<span class="' + (atWar$1(g, id, i) ? 'busy' : '') + '">' + name(i) + ' <b>' + sum$1(list[i]) + '</b></span>').join('');
      const busy = targets.filter(i => atWar$1(g, id, i)).length;
      const warning = counts.free.slice(0, 4).every(n => !n) ? '<p class="caution">机动陆军已用尽，可能无法进攻或反击。</p>' : '';
      return '<div class="guardTotal"><b>' + icon('shield', 20) + '现役 ' + sum$1(troops) + ' 支</b><span>守备 ' + (sum$1(troops) - sum$1(available)) + '　机动 ' + sum$1(available) + '</span></div>' +
          '<h4>陆地防线</h4><div class="guardScopes">' + scopeNames.map((s, j) => button$1('scope:' + j, (order.scope === j ? icon('ok', 16) : '<i></i>') + s, intent(order.scope === j))).join('') + '</div>' +
          button$1('homeOnly', icon('shield', 18) + '守土止步 <b>' + (order.homeOnly ? '已开启' : '已关闭') + '</b><span class="switch ' + (order.homeOnly ? 'enabled' : '') + '"></span>', 'pref guardCoast') +
          '<small class="standNote">开启后禁止主动宣战，所有战线改为防御整补并撤销进路。反击只收复本土，守到边界即止。</small>' +
          button$1('coast', icon('anchor', 18) + '海岸线防御 <b>' + (order.coast ? '已开启' : '已关闭') + '</b><span class="switch ' + (order.coast ? 'enabled' : '') + '"></span>', 'pref guardCoast') +
          '<div class="guardTabs">' + tab('边防', sum$1(counts.land), !coast, '0') + tab('海防', sum$1(counts.sea), coast, '1') + '</div>' +
          '<div class="guardPost">' + (coast ? '驻防港口航线' : '驻防陆地边境') + ' · ' + targets.length + ' 国 / ' + busy + ' 线交战</div>' +
          '<div class="posts">' + (regions || '<small>' + (coast && !order.coast ? '海岸线防御已关闭，海防部队返回机动队。' : '当前没有符合条件的边境，预设兵力暂留机动队。') + '</small>') + '</div>' +
          '<div class="fieldHeading"><b>' + (manual ? '手动定编' : '自动调配') + '</b>' + button$1('guardAuto', '恢复自动', 'textlink', !manual) + '</div>' +
          (!coast || order.coast ? units.map((_, u) => u === 5 && !coast ? '' : selector(u)).join('') : '') + warning +
          '<p>可调上限已扣除另一组守军。没有对应边境时仅保存预设，接敌后自动派驻。战时驻防权重为平时的 4 倍，驻军最高提供 11% 防守加成。手动定编的部队只守不攻，战损后按实际可用数派驻。</p>' +
          '<p>敌对包括交战和关系低于 30 的势力。敌对与中立模式会撤回同盟及互不侵犯边境的守军。海防单独保护可登陆的港口。关闭后撤回海防驻军，遭遇登陆仍可由机动队应战。</p>' +
          button$1('saveGuard', '应用防御计划', 'primary');
  }
  function diplomacyList(g, world) {
      const contacts = neighbors(world, g);
      const local = (i) => contacts.land.includes(i) || contacts.sea.includes(i);
      const priority = (i) => { var _a; return atWar$1(g, g.player, i) ? 6 : ((_a = g.countries[i].subject) === null || _a === void 0 ? void 0 : _a.lord) === g.player ? 5 : treaty(g, i).ally ? 4 : treaty(g, i).trade ? 3 : local(i) ? 2 : 0; };
      const ids = g.countries.map((_, i) => i).filter(i => i !== g.player && g.countries[i].alive).sort((a, b) => priority(b) - priority(a));
      return '<div class="guardTotal"><b>' + icon('diplomacy', 19) + '同盟 ' + allies(g).length + ' / 2</b><span>贸易 ' + ids.filter(i => treaty(g, i).trade).length + ' / 3</span></div>' +
          '<p>派出代表团改善关系，交换物资，或与邻国签订条约。外交面板内时间暂停。</p>' +
          ids.map(i => button$1('talk:' + i, crest(i) + '<div><b>' + name(i) + '</b><small>' + (contacts.land.includes(i) ? '陆地邻国' : local(i) ? '航路相连' : '远方势力') + ' · 关系 ' + treaty(g, i).trust + (treaty(g, i).trade ? ' · 贸易中' : '') + '</small></div><strong>' + relation(g, i) + '</strong>' + icon('next', 15), 'row')).join('');
  }
  function embassy(g, i, extra = '') {
      var _a;
      const t = treaty(g, i), c = g.countries[g.player], rest = ((_a = t.pact) !== null && _a !== void 0 ? _a : 0) - g.day, deal = t.trade;
      const act = (key, title, desc, svg) => {
          const error = diplomacyStatus(g, i, key);
          return button$1('treat:' + key, icon(svg, 21) + '<div><b>' + title + '</b><small>' + desc + '</small></div>' +
              (error ? '<strong>' + error + '</strong>' : icon('next', 16)), 'row deal', !!error);
      };
      return '<div class="embassyTop">' + crest(i) + '<div><b>' + name(i) + '</b><small>' + relation(g, i) + (rest > 0 ? ' · ' + rest + ' 日' : '') + (deal ? ' · 贸易中' : '') + '</small></div><span>关系 <strong>' + t.trust + '</strong></span></div>' +
          '<div class="trustLine"><i style="width:' + t.trust + '%"></i></div><div class="wallet">我方人力 ' + c.manpower + '　资源 ' + c.resources + '</div>' +
          extra + (atWar$1(g, g.player, i) ? '<p>当前正在交战。交战满 60 日可撤军休整，停战后可重启谈判。</p>' :
          act('contact', '派出代表团', '花费 8 资源，关系 +15，每 8 日一次', 'diplomacy') +
              (deal ? '<div class="shipment">下批还有 ' + (deal.next - g.day) + ' 日 · 剩余 ' + deal.left + ' 批<br>' + (deal.mode === 0 ? '每批人力 −6，资源 +12' : '每批资源 −12，人力 +6') + '</div>' + act('cancel', '结束贸易', '取消未结算批次，关系 −5', 'close') :
                  '<h4>双边贸易 · 每批关系 +5</h4><p>立即交割首批，随后每 10 日交割，共 3 批。库存不足或已满时停止。</p>' +
                      act('buy', '进口物资', '每批付 6 人力，换 12 资源', 'ore') + act('sell', '出口物资', '每批付 12 资源，换 6 人力', 'people')) +
              '<h4>安全条约</h4>' +
              (t.ally ? act('aid', '请求盟友援助', '接收 12 资源，关系 −6，每 24 日一次', 'supply') +
                  act('leave', '解除同盟', '同时终止贸易，关系 −35，双方休整 10 日', 'close') :
                  (rest > 0 ? '<p>互不侵犯条约剩余 ' + rest + ' 日，期间双方不能宣战。</p>' : act('pact', '互不侵犯', '45 日内双方不能宣战，关系 +5', 'shield')) +
                      act('ally', '缔结防御同盟', '双方防守战力 +6%，互不宣战，可请求援助', 'flag'))) +
          button$1('ops:' + i, icon('war', 17) + ' 查看作战计划', 'secondary') + button$1('diplomacy', '返回外交列表', 'textlink');
  }

  const category = (id) => id < 11 ? 0 : id < 20 ? 1 : 2;
  function layout$1(id) {
      return [major(id) ? [[0, 1], [2, 3, 4, 5], [6, 7, 8, 9], [10]] : [[0, 1], [2, 3, 4, 5]], [[11], [12, 13], [14, 15], [16]], [[20], [21, 22], [23, 24], [25]]];
  }
  function sectionDefault(g, section) {
      return openNode(g, layout$1(g.player)[section].flat());
  }
  function treePulse(g) {
      var _a, _b;
      const c = g.countries[g.player];
      if (current(c, g.day))
          return 'working';
      return !((_a = c.program) === null || _a === void 0 ? void 0 : _a.done.includes(16)) || !c.program.done.includes(25) || !c.program.done.includes(21) ||
          !c.program.done.includes(22) || (major(g.player) ? !c.program.done.includes(10) : ((_b = c.agenda) === null || _b === void 0 ? void 0 : _b.choice) == null) ? 'available' : '';
  }
  function policyTree(g, focus) {
      const id = g.player, c = g.countries[id], day = g.day, all = nodes(id), chapter = chapters[id], section = category(focus);
      const lookup = (k) => all.find(v => v.id === k);
      const state = (k) => status$1(c, day, all, lookup(k));
      const selected = lookup(focus), active = current(c, day), progress = active && lookup(active.id);
      const left = active && progress ? active.since + progress.days - day : 0;
      const titles = [chapter[0], groups[1], groups[2]];
      const blocks = layout$1(id);
      const ribbon = blocks.map((rows, j) => {
          const keys = rows.flat();
          const tag = active && keys.includes(active.id) ? '余 ' + left + ' 日' : keys.some(k => state(k) === 'ready') ? (active ? '待推进' : '可推进') : '已完成';
          return '<button class="' + (section === j ? 'selected' : '') + '" data-act="treeTab:' + j + '" aria-pressed="' + (section === j) + '"><b>' + groups[j] + '</b><small>' + tag + '</small></button>';
      }).join('');
      // Connector coordinates use each card's centre in its row, independent
      // of screen size. SVG stretches only the lines, never the labels.
      function links(a, b) {
          const x = (r, k) => 1000 * (r.indexOf(k) + .5) / r.length;
          return '<svg class="treeLines" viewBox="0 0 1000 30" preserveAspectRatio="none" aria-hidden="true">' + b.map(k => lookup(k).parents.map(parent => {
              const y = x(b, k), ink = state(k) === 'closed' || state(parent) === 'closed' ? 'closed' : complete(c, day, parent) ? 'live' : '';
              return '<path class="' + ink + '" vector-effect="non-scaling-stroke" d="M' + x(a, parent) + ' 0V14H' + y + 'V30"/>';
          }).join('')).join('') + '</svg>';
      }
      function card(k) {
          const v = lookup(k), s = state(k), lit = k === focus, ready = s === 'ready', isActive = s === 'running';
          const tag = ready ? (v.days ? v.days + ' 日' : '抉择') : s === 'done' ? '已完成' : s === 'closed' ? '已封锁' : isActive ? '余 ' + left + ' 日' : v.days ? v.days + ' 日' : '抉择';
          const flag = s === 'done' ? 'ok' : s === 'closed' || s === 'wait' ? 'lock' : isActive ? 'play' : '';
          return '<button aria-pressed="' + lit + '" class="treeCard ' + s + (lit ? ' inspectNode' : '') + '" data-act="treeNode:' + k + '">' +
              '<span class="medallion">' + icon(v.icon, 20) + '</span><b>' + v.name + '</b><small>' + (flag ? icon(flag, 11) : '') + tag + '</small>' +
              (isActive ? '<i style="width:' + Math.round(100 * (v.days - left) / v.days) + '%"></i>' : '') + '</button>';
      }
      function branch(rows, j) {
          const colors = ['#efbc73', '#79c7bf', '#86b8ec'];
          return '<section class="treeColumn ' + (section === j ? 'viewing' : '') + '" style="--accent:' + colors[j] + '">' +
              '<div class="treeLabel"><b>' + icon(['flag', 'industry', 'war'][j], 16) + titles[j] + '</b><small>' + ['专属路线', '建设路线', '军备路线'][j] + '</small></div>' +
              rows.map((r, y) => {
                  const marks = r.flatMap((k, t) => lookup(k).excludes === r[t + 1] && t < r.length - 1 ?
                      ['<i class="either" style="left:' + 100 * (t + 1) / r.length + '%" title="互斥，只能选择一项">×</i>'] : []).join('');
                  return (y ? links(rows[y - 1], r) : '') + '<div class="treeLevel" style="--cols:' + r.length + '">' + r.map(card).join('') + marks + '</div>';
              }).join('') + '</section>';
      }
      const s = state(focus), pick = s === 'ready' && !active;
      const parents = selected.parents.map(k => lookup(k).name);
      const gate = s === 'closed' ? '另一条路线已确定，本局无法再选择这条分支。' :
          parents.length ? '前置 · ' + parents.join(' / ') + (parents.length > 1 ? '（任一）' : '') : '独立起点 · 无前置';
      const exclusive = selected.excludes == null || s === 'closed' ? '' : '<span class="treeWarning">' + (s === 'done' || s === 'running' ? '已锁定' : '选定后锁定') + '「' + lookup(selected.excludes).name + '」</span>';
      const info = s === 'running' ? '推行中 · 余 ' + left + ' 日' : s === 'done' ? '已完成' : s === 'closed' ? '路线已封锁' : s === 'wait' ? '需先完成前置' : active ? '另有国策推行中' :
          selected.days ? '推行国策 · ' + selected.days + ' 日' : '确认抉择 · 立即生效';
      const tale = focus >= 2 && focus < 6 && s === 'done' ? epilogue(id, Math.floor((focus - 2) / 2), focus % 2) : undefined;
      const done = all.filter(v => state(v.id) === 'done').length;
      const ongoing = progress ? '「' + progress.name + '」余 ' + left + ' 日' : '';
      const header = '<div class="treeStatus"><b>' + nations[id].name + '　·　第 ' + day + ' 日</b>' +
          '<span>' + done + ' 项完成</span>' + (progress ? '<button data-act="treeLocate">' + icon('find', 15) + ongoing + '</button>' : '<span class="idleTree">' + (treePulse(g) ? '可选择新国策' : '本局国策全部完成') + '</span>') + '</div>';
      return header + '<div class="treeTabs">' + ribbon + '</div><div class="treeBoard">' + blocks.map(branch).join('') + '</div>' +
          '<div class="treeLegend"><span><i>×</i> 互斥二选一</span><span>' + icon('lock', 13) + ' 前置未达或已封锁</span><span>同时推行一项</span></div>' +
          '<div class="treeDetail"><div class="treeCopy"><h3>' + icon(selected.icon, 18) + selected.name + '</h3>' +
          '<p>' + (tale ? '终章 · ' + tale[0] + '　' + tale[1] : selected.detail) + '</p><strong>' + selected.effect + '</strong>' +
          '<small>' + gate + exclusive + '</small></div><div class="treeActions">' +
          '<button data-act="adopt:' + focus + '" class="primary" ' + (!pick ? 'disabled' : '') + '>' + info + '</button>' +
          '<button data-act="resume" class="secondary">' + icon('play', 16) + '返回沙盘并继续</button></div></div>';
  }
  function completionView(g) {
      const c = g.countries[g.player], all = nodes(g.player);
      const v = all.find(n => n.id === g.policyNotice);
      const next = all.filter(n => n.parents.includes(v.id) && status$1(c, g.day, all, n) === 'ready');
      const tale = v.days ? undefined : epilogue(g.player, Math.floor((v.id - 2) / 2), v.id % 2);
      const detail = tale ? tale[0] + '　' + tale[1] : v.detail;
      return '<div class="decree"><small>' + nations[g.player].name + '　·　第 ' + g.day + ' 日</small>' +
          '<div class="decreeSeal">' + icon(v.icon, 30) + '</div><h2>' + v.name + '</h2><p>' + detail + '</p>' +
          '<strong>' + icon('ok', 16) + v.effect + '</strong>' +
          (next.length && v.id >= 2 ? '<p>后续可选　' + next.map(v => v.name).join(' / ') + '</p>' : '') +
          '<div class="decreeBtns"><button class="secondary" data-act="ackPolicy">返回沙盘</button>' +
          '<button class="primary" data-act="nextPolicy">' + (next.length ? '选择后续国策' : '查看国策树') + '</button></div></div>';
  }
  function followupNode(g) {
      var _a, _b;
      const all = nodes(g.player), c = g.countries[g.player];
      return (_b = (_a = all.find(v => v.parents.includes(g.policyNotice) && status$1(c, g.day, all, v) === 'ready')) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : openNode(g);
  }

  const button = (action, label, cls = '', disabled = false) => '<button data-act="' + action + '" class="' + cls + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button>';
  const row = (a, t, d, off = false, cls = '') => button(a, '<div><b>' + t + '</b><small>' + d + '</small></div>' + icon('next', 16), 'row choice ' + cls, off);
  const bands = (label, detail) => '<div class="bands"><strong>' + label + '</strong><span>' + detail + '</span></div>';
  const cards = (title, desc) => '<div class="paper"><h3>' + title + '</h3><p>' + desc + '</p></div>';
  const pills = (items) => '<div class="quality chips">' + items.join('') + '</div>';
  function presetName(g, kind) {
      var _a;
      const patterns = ['联队', '师', '师团'];
      if (!Number.isInteger(kind) || !patterns[kind])
          return '';
      let index = 1;
      while ((_a = g.names) === null || _a === void 0 ? void 0 : _a.includes('第' + index + patterns[kind]))
          index++;
      return '第' + index + patterns[kind];
  }
  function namesView(g, i, edit, online = false) {
      const w = findWar(g, g.player, i), list = g.names || [];
      const editing = edit >= 0;
      const title = online ? '检测并保存' : editing && edit < list.length ? '修改番号' : '新建番号';
      return bands(w ? '对' + nameOf(i) + '战线' : '军队名册', warName(g, w) || '自动番号') +
          '<p>同一番号只能分配给一条战线。停战后可再次使用，旧战报保留当时名称。</p>' +
          (editing ? '<div class="nameField"><input maxlength="32" id="unitName" placeholder="例如 北境第一师" aria-label="军队番号" value="' + (list[edit] || '') + '">' + button('saveName', title, 'secondary') + '</div><p>最多 16 字。新建时自动分配给当前战线。' + (online ? '点击「检测并保存」会将该番号交给 B 站检测，请勿填写个人信息。' : '') + '</p>' +
              '<p>点选预设可直接保存，无需输入。</p>' + pills([0, 1, 2].map(k => button('presetName:' + k, presetName(g, k)))) : button('editName:' + list.length, '＋ 新建番号', 'secondary', list.length >= 48)) +
          list.map((n, k) => {
              const busy = g.wars.find(x => x.tag === k);
              return '<div class="ledgerRow"><div><b>' + n + '</b><small>' + (busy ? '对' + nameOf(rival(busy, g.player)) + '战线' : '待命') + '</small></div>' +
                  button('editName:' + k, '改名') + (w ? button('assignName:' + (busy === w ? -1 : k), busy === w ? '撤下' : '调派', '', !!busy && busy !== w) : '') + '</div>';
          }).join('') + (w ? button('returnOps', '返回作战计划', 'secondary') : '');
  }
  function warOptions(world, g, i, w) {
      var _a, _b;
      const c = g.countries[g.player], target = g.countries[i], sent = c.raid === i;
      const count = Math.min(8, Math.ceil(c.troops[4] / 2), readyAir(world, g, g.player));
      const reason = ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) ? '守土止步已开启' : !count ? '无可用航空兵' : sent ? raidBlock(g, g.player) : '';
      const air = sent ? '停止轰炸' : c.raid != null ? '转移轰炸目标' : '战略轰炸';
      const other = sent ? '正在出击' : c.raid != null ? '当前目标 · ' + nameOf(c.raid) : '敌方工业 ' + industry(target) + ' / ' + target.industry;
      const sorties = ((_b = c.sortie) === null || _b === void 0 ? void 0 : _b.target) === i ? ' · 本日命中 ' + c.sortie.hits : '';
      return '<div class="orderBand">' + button('names:' + i, warName(g, w) || '军队番号') + button('peace:' + i, '停战 / 傀儡') + button('mobilize:' + i, '协同参战') + '</div>' +
          row('air:' + i, air + '　·　' + (reason || other), count + ' 支航空兵 · 每出击日 ' + (has(c, 'fuel') ? 1 : 2) + ' 资源 · 分走前线空中支援' + sorties, !!reason && !sent, sent ? 'accent' : '');
  }
  function partners(world, g, o) {
      const ids = [...new Set([...subjects(g), ...allies(g)])];
      return cards('协同进攻 · ' + nameOf(o), '点名后由对方自行作战。各自承担补给与战损，领土归实际占领者。') +
          (ids.length ? ids.map(i => {
              const block = summonBlock(world, g, g.player, i, o);
              return row('call:' + i, nameOf(i) + ' · ' + (lord(g, i) != null ? '直属' : '盟友'), block || '点名参战', !!block);
          }).join('') : '<p>暂无傀儡国或防御同盟。</p>') + button('returnOps', '返回作战计划', 'secondary');
  }
  function conferenceView(world, g, i, mode, demand) {
      const p = g.player, v = conference(world, g, p, i, mode, demand);
      const change = (id, list) => list.filter(k => g.owner[k] === id).length;
      const mine = own(g, p) + v.back.length - change(p, v.give), theirs = own(g, i) + v.give.length - change(i, v.back);
      const extra = [...v.give, ...v.back].filter(k => g.owner[k] !== i && g.owner[k] !== p).map(k => nameOf(g.owner[k]) + '将交还占领的首都');
      const newSubjects = mode ? subjects(g, i).map(nameOf) : [];
      const outstanding = g.wars.filter(w => w.a === i || w.b === i).filter(w => rival(w, i) !== p && w.calledBy !== p).map(w => nameOf(rival(w, i)));
      const risk = [p, i].filter(k => g.countries[k].defeat && !((k === p ? v.back : v.give).some(cell => world.cells[cell].capital))).map(k => nameOf(k) + '失都风险仍在，余 ' + (10 - g.countries[k].defeat) + ' 日。').join('');
      const cost = demand ? nameOf(demand > 0 ? i : p) + '支付 ' + Math.abs(demand) + ' 资源' : '无赔付';
      return bands('与' + nameOf(i) + '谈判', '推演已暂停') +
          '<div class="paper"><h3>谈判压力　' + v.score + ' / 100</h3><div class="gauge"><i style="width:' + v.score + '%"></i></div><small>本土失地 ' + v.lost + ' / ' + v.total + '　·　' + (v.occupation ? '首都已被我方控制' : '首都包围 ' + v.ring + '%') + '　·　兵力修正 ' + (v.advantage > 0 ? '+' : '') + v.advantage + '　·　所需 ' + v.needed + '</small></div>' +
          terms.map((t, k) => button('term:' + k, t + (mode === k ? icon('ok', 17) : ''), 'dealPick ' + (mode === k ? 'active' : ''))).join('') +
          bands('一次性资源赔付', cost) + pills([-24, -12, 0, 12, 24].map(n => button('demand:' + n, n > 0 ? '索 ' + n : n ? '付 ' + (-n) : '无', n === demand ? 'on' : ''))) +
          cards('签约后 · ' + nameOf(p) + ' ' + mine + ' 区　' + nameOf(i) + ' ' + theirs + ' 区', (mode === 2 ? '归还我方占领的对方本土' : '签约方交还彼此占领的首都，其他地区维持现状') + '。休整至第 ' + (g.day + 30) + ' 日。' +
              (mode ? '对方成为我方傀儡国，每 10 天按盈余进贡。第 ' + (g.day + 30) + ' 日起可和平整合。' + (g.day + 30 > DEADLINE ? '超过十年期限，无法在本局整合。' : '') : '双方政治身份不变。') +
              risk + (mode && outstanding.length ? '仍与' + outstanding.join('、') + '交战，须结束战事才能整合。' : '') +
              (v.isolated ? '首都与其余陆地隔离，请留意补给。' : '') + (v.otherCapital ? v.otherCapital + '，失守风险可能持续。' : '') + extra.join('。') +
              (newSubjects.length ? newSubjects.join('、') + '将恢复独立。' : '')) +
          button('sign', v.error || '确认签约 · ' + cost, 'primary', !!v.error) + button('talk:' + i, '返回双边关系', 'secondary');
  }
  function restList(g, id) {
      const p = g.player;
      const pauses = g.countries.map((c, i) => ({ i, n: c.alive && i !== p ? pauseUntil(g, p, i) : 0 })).filter(x => x.n > g.day && (id == null || id === x.i));
      return pauses.length ? '<div class="peaceClock">' + pauses.map(x => '<div>' + nameOf(x.i) + ' · 休整余 ' + (x.n - g.day) + ' 日，第 ' + x.n + ' 日解禁</div>').join('') + button('resume', '返回地图并继续', 'secondary') + '</div>' : '';
  }
  function empirePanel(g) {
      const p = g.player, ids = subjects(g), mine = own(g, p), other = ids.reduce((n, id) => n + own(g, id), 0);
      return bands('直辖 ' + mine + '　附属 ' + other, (mine + other) + ' / ' + g.owner.length) +
          (empire(g) ? button('hegemony', '世界霸权 · 选择结算', 'secondary') : '') +
          ids.map(i => row('talk:' + i, nameOf(i) + ' · ' + own(g, i) + ' 区', integrationBlock(g, p, i) || '可和平整合')).join('');
  }
  function expandedEmbassy(world, g, i, amount, duration) {
      const p = g.player, s = g.countries[i].subject, w = findWar(g, p, i), block = integrationBlock(g, p, i);
      const ours = prisoners(g, p, i), theirs = prisoners(g, i, p);
      let html = (s ? '' : subjectLink(world, g, i)) + restList(g, i);
      if (s) {
          html += cards(nameOf(s.lord) + '的傀儡国', '第 ' + s.since + ' 日臣服。每 10 日缴纳超过 24 点资源部分的一成，每期最多 6。');
          if (s.lord === p)
              html += row('integration:' + i, '整合 ' + own(g, i) + ' 个地区', block || '查看交接明细', !!block);
      }
      if (w) {
          const v = pressure(world, g, p, i);
          html += row('peace:' + i, '停战谈判 · 压力 ' + v.score, (v.score >= 64 ? '对方愿意求和 · ' : '') + '停战、赔付或提出臣服条件', false, 'accent');
      }
      else {
          html += '<h4>双边合作</h4>';
          for (const x of g.pacts || [])
              if (x.to === i || x.from === i)
                  html += bands(pactLabels[x.kind], (x.kind === 'subsidy' ? x.amount + ' / 期 · 余 ' + Math.ceil((x.until - x.next + 1) / 10) + ' 期 · ' : '') + '至第 ' + x.until + ' 日');
          html += pills([20, 30, 60].map(d => button('duration:' + d, d + ' 日', d === duration ? 'on' : '')));
          html += pills([2, 4, 8].map(n => button('amount:' + n, '补贴 ' + n, n === amount ? 'on' : '')));
          for (const k of ['subsidy', 'trade', 'builders']) {
              const error = pactBlock(g, i, k, amount);
              const desc = k === 'subsidy' ? '每 10 日付 ' + amount + ' 资源，改善关系' : k === 'trade' ? '付 6 资源 · 贸易免关系门槛，每批多换 2 资源' : '对方派出 12 人力，每 10 日工业 +1，每日修复 +1，到期返还';
              html += row('pact:' + k, pactLabels[k] + ' · ' + duration + ' 日', error || desc, !!error);
          }
      }
      return html + bands('战俘 · 按国办理', '我方扣押 ' + ours + ' 支　对方扣押 ' + theirs + ' 支') +
          (ours ? pills([button('swap', '等量交换', '', !theirs), button('free', '全部遣返')]) : '') +
          (theirs ? button('redeem', '赎回全部被俘部队 · ' + theirs * 2 + ' 资源', 'secondary', g.countries[p].resources < theirs * 2 || g.countries[i].resources + theirs * 2 > 999) : '');
  }
  function integrateView(g, i) {
      return cards('和平整合 · ' + nameOf(i), '接收该国当前控制的 ' + own(g, i) + ' 区。保留第三方占领区，清算条约和战俘。原部队、库存和队列不转入我方，整合后不再进贡。') +
          button('merge', '确认整合', 'primary') + button('talk:' + i, '返回双边关系', 'secondary');
  }
  function crown(g) {
      const ids = subjects(g);
      return cards('世界霸权', '你和 ' + ids.length + ' 个傀儡国已控制全部地区。首次达成于第 ' + g.hegemony + ' 日。') +
          (g.lastChoice ? ids.filter(i => !integrationBlock(g, g.player, i)).map(i => button('mergeLast:' + i, '和平整合 · ' + nameOf(i), 'secondary')).join('') : button('hegContinue', '继续争取世界统一', 'primary')) +
          button('claim', '以世界霸权结算', 'secondary');
  }

  var _a, _b;
  const $ = (s) => document.querySelector(s);
  const app = $('#app'), ui = $('#ui'), notice = $('#notice');
  const world = window.ATLAS;
  let quality = preference(), slow = 0, stable = 0, windowMs = 0, work = 0, frames = 0;
  const chart = new Chart(world, levelFor(quality));
  let firstFrame = true;
  function performanceControls() {
      return (lean && !quality ? '<p>低配设备已自动启用流畅画质，保留全部推演规则。</p>' : '') + '<div class="capline">地图画质 <small>' + ['节能绘制', '标准绘制', '完整绘制'][chart.quality] + '</small></div><div class="quality">' + ['自动', '流畅', '精细'].map((v, i) => btn('quality:' + i, v, i === quality ? 'on' : '')).join('') + '</div>';
  }
  function sample(ms, drawTime) {
      if (quality || document.hidden || paused || freeze() || !g || !ms || ms > 1000)
          return;
      windowMs += ms;
      work += Math.max(drawTime, ms > 35 ? ms : 0);
      frames++;
      if (windowMs < 2400)
          return;
      const load = work / windowMs;
      slow = load > .54 ? slow + 1 : 0;
      stable = load < .18 && windowMs / frames < 25 ? stable + 1 : 0;
      windowMs = work = frames = 0;
      if ((slow >= 2 && chart.quality > 0) || (stable >= 6 && chart.quality < automaticCeiling())) {
          chart.quality = slow ? (chart.quality === 2 ? 1 : 0) : (chart.quality === 0 ? 1 : 2);
          chart.resize(chart.area);
          slow = stable = 0;
      }
  }
  const normal = slot(world), short = slot(world, true);
  let newBest = false;
  let best = bestScore(), conflict = false;
  function bestScore() {
      try {
          const v = Number(localStorage.getItem(bestKey));
          if (Number.isInteger(v) && v > 0 && v <= world.cells.length)
              return v;
      }
      catch { }
      return 0;
  }
  const deadline = () => (g === null || g === void 0 ? void 0 : g.sprint) ? SPRINT_DAYS : DEADLINE;
  const title = '钢潮推演';
  const nf = (i) => nations[i].name;
  const brief = '纯属架空推演，战况不代表现实疆域。';
  const disclaimer = '本作品为虚构战略沙盘游戏。势力、人物、事件、军事编制及数值均为虚构设定。地图上的动态色块仅表示游戏中的模拟战况，不代表现实领土归属或政治主张。本作品仅供娱乐，不宣扬战争、暴力及民族对立。珍爱和平，理性游玩。';
  const hints = ['提升工业，缩短后续训练时间', '增加每日资源产出，维持前线消耗', '增加每日人力，快速补齐兵力', '提高前线补给，缓解长线作战压力', '累计研究 24 天升一级，提高战力'];
  const planHints = ['平衡速度和损耗，适合长期作战', '装甲集结，快速突进，消耗组织度', '优先攻击暴露的侧翼，扩大包围', '加固阵地，守满 6 日后择机反击'];
  const unitHints = ['低消耗 · 山林作战', '平原突破', '攻坚压制', '高速迂回', '制空支援', '护航登陆'];
  const names = ['industry', 'ore', 'people', 'supply', 'tech'];
  const prefs = ['平稳开局', '平稳开局', '均衡开局', '平稳开局', '海上强国', '平稳开局', '海上强国', '均衡开局'];
  const guideTarget = [13, 17, 11, 5, 5, 9, 14, 13, 11, 20, 11, 3, 20, 7, 15, 14, 1, 18, 19, 18, 21, 20, 21, 22];
  const statIcons = ['industry', 'people', 'ore', 'supply', 'war'];
  const statNames = ['工业', '人力', '资源', '补给', '战力'];
  const sum = (arr) => arr.reduce((s, n) => s + n, 0);
  const pad = (n) => String(n).padStart(2, '0');
  const my = (b) => b.attacker === g.player || b.defender === g.player;
  const enemy = (b) => b.attacker === g.player ? b.defender : b.attacker;
  const war = (i) => g.wars.find(w => w.a === i && w.b === g.player || w.b === i && w.a === g.player);
  const myWars = () => g.wars.filter(w => w.a === g.player || w.b === g.player).map(w => w.a === g.player ? w.b : w.a);
  const myBattles = () => g.battles.filter(my);
  const me = () => g.countries[g.player];
  const capCount = () => chart.caps.filter(c => g.owner[c.id] === g.player).length;
  let g = null, sel = 0, panel = '', focus = -1, plan = 1, paused = true, speed = 1, follow = false, guide = 0, qty = 1;
  const levels = ['新兵', '老兵', '将军', '炼狱', '末日'];
  const ranks = ['简单', '中等', '困难', '极难', '绝境'];
  const tactics = ['留足备战时间，适合首次推演', '按地形配兵，攻守平衡', '会趁你分兵开辟第二条战线', '抢先科研，最多三线同时施压', '对手每两日调整部署，最多四线同时施压'];
  const guideKey = 'steel-tide:lesson:v2';
  let tutorial = true;
  let rankTab = 0, dispatchFrom = '', region = -1;
  let observed;
  let proposed = { tactic: 0, points: [] }, pencil = { tactic: 0, points: [] };
  let pinnedStart = false, addingPoint = false, guardDraft = freshGuard(), coastal = false, partner = 0, guardFrom = '', dirtyCommand = false;
  const editing = () => panel === 'route';
  const inPlanning = () => ['route', 'doctrine'].includes(panel);
  let taskSlot = -1, entryCell = -1, taskSea = false, taskPlan = 1, taskPage = 0;
  const copyOrder = (o) => { var _a; return o ? { ...o, points: [...o.points], tasks: (_a = o.tasks) === null || _a === void 0 ? void 0 : _a.map(t => ({ ...t, path: [...t.path] })) } : { tactic: 0, points: [] }; };
  function resetProposed(i) {
      var _a;
      proposed = copyOrder((_a = g === null || g === void 0 ? void 0 : g.orders) === null || _a === void 0 ? void 0 : _a[i]);
      dirtyCommand = false;
  }
  const previewNow = () => { var _a, _b; return ((_b = (_a = g.countries[focus]) === null || _a === void 0 ? void 0 : _a.subject) === null || _b === void 0 ? void 0 : _b.lord) === g.player ? [] : preview(world, g, focus, plan, proposed); };
  const frontOf = (id) => myBattles().filter(b => enemy(b) === id);
  const intelFront = () => war(focus) ? frontOf(focus) : chart.draft;
  function selectedEngagement() {
      var _a, _b;
      const list = intelFront();
      return (_b = (_a = list.find(b => observed && b.from === observed.from && b.to === observed.to)) !== null && _a !== void 0 ? _a : list.find(b => b.slot === (observed === null || observed === void 0 ? void 0 : observed.slot))) !== null && _b !== void 0 ? _b : list[0];
  }
  function inspect(b) {
      focus = enemy(b);
      observed = b;
      follow = false;
      open('intel');
      chart.sector(b);
      $('.scroll').scrollTop = 0;
  }
  function areaHint() {
      if (region < 0)
          return '';
      const c = world.cells[region];
      return btn('district', icon('marker', 15) + '第 ' + (region + 1) + ' 区 · ' + terrain[c.terrain] + '　' + mapTitle(g, g.owner[region]) + '控制' + icon('next', 14), 'areaHint');
  }
  function rememberGuide() {
      try {
          localStorage.setItem(guideKey, '1');
      }
      catch { }
      tutorial = false;
  }
  const lesson = () => guide >= 0 && guide < 3;
  let policyFocus = 0;
  let capitalOnly = false;
  let term = 0, demand = 0, editName = -1, subsidy = 4, duration = 30;
  let defeated = null;
  const ruling = () => !!(g === null || g === void 0 ? void 0 : g.delegated) || !!(g === null || g === void 0 ? void 0 : g.watching);
  const modals = ['support', 'divine', 'switchCountry', 'confirmCountry', 'subjects', 'restore', 'missions', 'airConfirm', 'names', 'policyTree', 'peace', 'mobilize', 'hegemony', 'integration', 'challenge', 'retry', 'privacy', 'erase', 'help', 'menu', 'reset', 'over', 'list', 'level', 'sound', 'rank', 'dispatchBox', 'policyComplete', 'guard'];
  const freeze = () => modals.includes(panel) || inPlanning() || dirtyCommand && ['ops', 'intel'].includes(panel) || ['diplomacy', 'embassy'].includes(panel);
  let soundFrom = '';
  let level = 1;
  let compact = false, wide = false, loaded = false, replaying = false, elapsed = 0, animStart = 0, replayIndex = -1;
  let last = performance.now(), prevSave = last, toastTimer = 0, manual = false, saveFail = false;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function toast(t) {
      notice.textContent = t;
      notice.className = 'show';
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => notice.className = '', 2650);
  }
  try {
      tutorial = localStorage.getItem(guideKey) !== '1';
  }
  catch { }
  level = (_b = (_a = normal.game) === null || _a === void 0 ? void 0 : _a.difficulty) !== null && _b !== void 0 ? _b : (tutorial ? 0 : 1);
  function save() {
      if (!g || g.watching)
          return;
      g.tutorial = guide;
      prevSave = performance.now();
      const state = (g.sprint ? short : normal).write(g);
      if (state === 'conflict' && !conflict)
          toast('另一页面已更改存档，本页进度仅临时保留');
      if (state === 'blocked' && !saveFail)
          toast('当前环境不能保存，请勿关闭页面');
      conflict = state === 'conflict';
      saveFail = state !== 'saved';
  }
  function dataOptions() {
      return '<article><h3>数据留在本机</h3><p>游戏只保存十年推演、百日挑战及最佳区数、教程进度、画质和两种布局的声音设置。没有账号、联网排行榜、广告或战报上传。清除浏览器数据可能导致进度丢失。</p>' +
          '<p>在平台页面内，游戏会使用 Toy 接口适配窗口和安全区。若未注入接口，可能从平台加载官方 SDK。启用上帝模式、带此模式开局及每次应用改动时，会向 B 站核对关注作者和指定视频的点赞、投币、收藏状态。游戏不保存这些状态，存档只标记本局是否启用过上帝模式。提交自定义番号时只将该番号交给 B 站检测，预设番号无需提交。平台自身的数据处理由平台管理。</p>' +
          '<p>清除前请先关闭其他游戏页面。此操作只移除本游戏在当前浏览器中的上述数据。</p></article>' +
          btn('erase', '清除本机游戏数据', 'secondary dangerAction');
  }
  function clearData() {
      try {
          for (const k of [gameKey, sprintKey, bestKey, guideKey, qualityKey, 'steel-tide:mix:v2:0', 'steel-tide:mix:v2:1'])
              localStorage.removeItem(k);
          location.reload();
      }
      catch {
          toast('无法清除全部数据，请检查浏览器的存储设置');
      }
  }
  function badge(id, size = 36) { return '<span class="seal" style="--c:' + nations[id].color + '">' + herald(id, size) + '</span>'; }
  function btn(a, html, cls = '', label = '', disabled = false) {
      return '<button data-act="' + a + '" class="' + cls + '" ' + (label ? 'aria-label="' + label + '" title="' + label + '" ' : '') + (disabled ? 'disabled' : '') + '>' + html + '</button>';
  }
  function ib(a, i, label, cls = '') { return btn(a, icon(i), 'ib ' + cls, label); }
  const metric = (n, l, v) => '<div class="metric">' + icon(statIcons[n], 17) + '<span>' + l + '</span><b>' + v + '</b></div>';
  function layout() {
      var _a;
      const w = app.clientWidth, h = ui.clientHeight, cover = app.clientHeight - h;
      if (!w || !h)
          return;
      const change = compact !== (h <= 535);
      compact = h <= 535;
      wide = w >= 850 && !compact;
      setCompact(compact);
      if (change && loaded && !((_a = document.activeElement) === null || _a === void 0 ? void 0 : _a.matches('#unitName,[data-field]')))
          drawUI();
      app.classList.toggle('wide', wide);
      app.classList.toggle('mini', compact);
      const playing = !!g;
      if (editing()) {
          const top = cover + (compact ? 72 : 104), bottom = compact ? 71 : 108;
          chart.resize({ x: 6, y: top, w: w - 12, h: Math.max(100, h + cover - top - bottom) });
          chart.fitRoute();
          return;
      }
      const left = wide ? playing ? 0 : Math.min(360, w * .32) : 0;
      const right = wide && playing && panel && !modals.includes(panel) ? (panel === 'intel' ? 382 : 360) : 0;
      const top = wide ? playing ? 106 : 84 : compact ? playing ? 76 : 48 : playing ? 103 : 63;
      const bottom = wide ? playing ? 124 : 152 : compact ? playing ? 132 : 117 : playing ? 161 : h <= 660 ? 223 : 294;
      const area = { x: left + (wide ? 12 : 4), y: top + cover, w: Math.max(150, w - left - right - (wide ? 46 : 8)), h: Math.max(110, h - top - bottom) };
      chart.resize(area);
      if (!playing && !manual)
          chart.nation(sel, true);
      if (playing && panel === 'intel' && selectedEngagement())
          chart.sector(selectedEngagement(), true);
      else if (playing && follow)
          focusBattle(true);
  }
  function topActions() {
      return '<div class="actions">' + (!g ? btn('level', levels[level] + icon('next', 12), 'level', '选择难度') : '') + ib('sound', audible() ? 'audio' : 'mute', '声音设置') + ib('help', 'book', '玩法说明') + (g ? ib('menu', 'menu', '游戏菜单') : '') + '</div>';
  }
  function atlasCard() {
      const n = nations[sel];
      const metrics = [n.industry, n.manpower, n.resources, n.supply];
      return `<section class="pickcard panel" style="--c:${n.color}">
  <header class="faction">${badge(sel, 65)}<div><div class="eyebrow">势力档案　 /　${pad(sel + 1)}</div><h2 class="${n.name.length >= 4 ? 'long' : ''}">${n.name}</h2><small class="minitrait">${n.trait}</small></div><span class="difficulty">${sel === 0 ? '新手推荐' : prefs[sel] || ([10, 14, 15, 16].includes(sel) ? '进阶挑战' : '均衡开局')}</span></header>
  <div class="summary"><span class="trait">${icon('plus', 14)}${n.trait}</span><span class="weak">${icon('minus', 14)}${n.weakness}</span></div>
  <div class="stats">${metrics.map((m, i) => metric(i, statNames[i], i === 3 ? m + '%' : m)).join('')}</div>
  <div class="formation"><span>初始兵力</span><b>${sum(n.troops)} 支</b></div>
  <div class="forces">${n.troops.map((v, i) => '<div title="' + units[i] + '">' + unitIcon(i, 32) + '<b>' + v + '</b></div>').join('')}</div>
  <div class="launch">${btn('start', '开始推演 ' + icon('more', 22), 'primary')}${normal.game ? btn('load', icon('replay', 17) + ' 继续存档', 'secondary') : ''}</div>
  <small class="terms">${btn('help', '架空声明', 'textlink')} · 仅为虚构战局，不代表现实疆域</small>
 </section>`;
  }
  function mapTools() {
      return `<div class="tools">${ib('all', 'globe', '全图')}${ib('center', 'find', g ? '定位本土' : '定位势力')}${ib('in', 'plus', '放大', 'zooms')}${ib('out', 'minus', '缩小', 'zooms')}${g && godOn && controlsAvailable(g) ? btn('god', icon('crown', 18) + '上帝', 'godTool', '上帝模式') : ''}</div>`;
  }
  function pickUI() {
      return `<header class="mast"><div class="brand">${emblem$1(48)}<h1>${title}</h1><span class="fiction">纯属架空</span><div><b>架空军事沙盘</b><small>STEEL TIDE</small></div></div>${topActions()}</header>
 <div class="mapcue">${icon('find', 15)} 点击地图选择势力</div>
 ${mapTools()}${atlasCard()}
 ${btn('challenge', icon('trophy', 24) + '<div><b>百日挑战</b><span>' + (short.game && !short.game.end ? '继续第 ' + short.game.day + ' 日' : best ? '最佳 ' + best + ' 区' : '冲击 220 区') + '</span></div>' + icon('next', 14), 'challengeEntry')}
 <footer class="roster">
 <div class="rosthead"><b><i></i>选择势力　<span>${pad(sel + 1)} / 24</span></b>${btn('list', icon('grid', 15) + '全部势力', 'all', '全部势力')}</div>
 <div class="strip">${ib('prev', 'prev', '上一势力')}<div class="rail">${nations.map((n, i) => btn('choose:' + i, badge(i, 36) + '<b>' + n.name + '</b>', 'nation' + (i === sel ? ' selected' : ''))).join('')}</div>${ib('next', 'next', '下一势力')}</div></footer>`;
  }
  function gameStats(i) {
      const c = g.countries[i];
      return [industry(c), c.manpower, c.resources, c.supply + '%', power(g, i)];
  }
  function gameHeader() {
      const p = g.player, vals = gameStats(p);
      return `<header class="bar">
 ${btn('country', badge(p, 38) + '<b>' + nf(p) + '</b>', 'flag')}
 ${btn('country', vals.map((v, i) => metric(i, statNames[i], v)).join(''), 'metrics')}
 <div class="clock">
 <div class="day">第 <b>${g.day}</b> 日 <small>第${yearOf(g)}年 · ${g.weather}</small></div>
 ${ib('pause', paused ? 'play' : 'pause', paused ? '继续' : '暂停')}${btn('speed', speed + '×', 'speed', '改变倍速')}
 </div>${topActions()}</header>`;
  }
  function status() {
      const count = held(g);
      const obj = g.sprint ? btn('sprintStatus', icon('trophy', 16) + '百日 · ' + count + ' 区<span>余 ' + (SPRINT_DAYS - g.day) + ' 日</span><strong>' + nextMark(count) + '</strong>', 'runCounter') :
          btn('help', icon('marker', 16) + '控制 ' + count + ' / ' + world.cells.length + '<span class="raceTime">距终局 ' + Math.max(0, DEADLINE - g.day) + ' 日</span>');
      return '<div class="objective">' + obj + (me().alive ? btn('rank', icon('rank', 17) + '世界排名 <strong>#' + powerRank(g) + '</strong>', 'rankLaunch', '世界战力排名') : '') + (me().defeat ? '<b class="danger">本土危急　' + me().defeat + ' / 10 日</b>' : '') + '</div>';
  }
  function nav() {
      const items = [['country', 'flag', '国力'], ['dev', 'industry', '发展'], ['train', 'units', '训练'], ['targets', 'war', '作战'], ['diplomacy', 'diplomacy', '外交'], ['log', 'report', '战报']];
      if (!g.sprint)
          items.splice(1, 0, ['policyTree', 'tree', '国策']);
      return '<nav>' + items.map(([id, ic, label]) => {
          const teach = !panel && lesson() && ['dev', 'train', 'targets'][guide] === id;
          const active = panel === id || id === 'targets' && ['ops', 'intel', 'doctrine'].includes(panel) || id === 'diplomacy' && panel === 'embassy';
          const pulse = id === 'policyTree' ? treePulse(g) : '';
          const count = id === 'train' ? me().queue.length : id === 'targets' ? myWars().length : 0;
          return btn(id, icon(ic, 24) + '<b>' + label + '</b>' + (count ? '<em>' + count + '</em>' : ''), 'tab ' + (teach ? 'teach ' : '') + (active ? 'active ' : '') + (pulse ? 'policyBadge ' + pulse : ''));
      }).join('') + '</nav>';
  }
  function rankMark(i) {
      if (i === 4)
          return eclipse();
      const bars = Array.from({ length: Math.min(3, i + 1) }, (_, j) => '<path d="M3 ' + (10 + j * 6) + 'l13 -6 13 6v4l-13 -6 -13 6z"/>').join('');
      return '<svg class="rank" width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">' + (i === 3 ? '<path d="M16 1l3.7 10 10 .3-8 6 3 10L16 21l-8.7 6.3 3-10-8-6 10-.3z"/>' : bars) + '</svg>';
  }
  function preflight() {
      return '<div class="ranks">' + levels.map((v, i) => btn('mode:' + i, rankMark(i) + '<b>' + v + '</b><small>' + ranks[i] + '</small>' + (level === i ? icon('ok', 15) : ''), 'rankBtn tier' + i + (level === i ? ' picked' : ''), v + ' · ' + ranks[i])).join('') + '</div>' +
          '<div class="tactic"><b>' + tactics[level] + '</b><small>对手最早第 ' + difficultyRules[level].firstAttack + ' 日主动宣战。你先开战，对手会立即应战。</small></div>' +
          '<div class="options">' + btn('tutorial', icon('book', 18) + '新手教程<span class="switch ' + (tutorial ? 'enabled' : '') + '"></span>', 'pref' + (tutorial ? ' checked' : ''), '新手教程' + (tutorial ? '已开启' : '已关闭')) +
          btn('quickSound', icon(audible() ? 'audio' : 'mute', 18) + '游戏声音<span class="switch ' + (audible() ? 'enabled' : '') + '"></span>', 'pref' + (audible() ? ' checked' : ''), '游戏声音' + (audible() ? '已开启' : '已关闭')) + '</div>' +
          godSwitch(godOn, false) + btn('launch', (tutorial ? '跟着教程开始' : '开始推演') + icon('more', 21), 'primary');
  }
  function mixer() {
      const row = (id, label, v) => '<label class="dial"><b>' + label + '</b><input aria-label="' + label + '" type="range" min="0" max="100" step="1" value="' + v + '" data-mix="' + id + '"/><output>' + v + '%</output></label>';
      return btn('toggleMix', icon(audible() ? 'audio' : 'mute', 22) + '游戏声音<span class="switch ' + (audible() ? 'enabled' : '') + '"></span>', 'pref master') +
          '<p>' + (compact ? '半屏音量单独保存，默认静音，方便边看边玩。' : '全屏音量单独保存，切换半屏时默认静音。') + '</p>' +
          row('music', '背景音乐', settings().music) + row('fx', '游戏音效', settings().fx) +
          '<div class="listening"><b>《' + scoreName() + '》</b>　三首随机轮播</div>' +
          '<div class="quality">' + btn('nextMusic', '切换曲目') + btn('jet', '飞机出动') + btn('missile', '导弹发射') + '</div>' +
          '<div class="sampleStrip">' + units.map((u, i) => btn('demo:' + i, unitIcon(i, 26) + '<span>' + u + '</span>', 'testUnit', '试听' + u)).join('') +
          btn('hearEvent', icon('report', 24) + '<span>来电</span>', 'testUnit', '试听事件来电') +
          btn('hearPolicy', icon('tree', 24) + '<span>国策</span>', 'testUnit', '试听国策完成') + '</div>' +
          '<p class="audioNote">' + (issue || '每轮三首各播一次。游戏音效包含来电、国策和战场提示。') + '</p>';
  }
  function lessonTip(i, desc) {
      return '<div class="lessonTip"><div><b>0' + (i + 1) + '　' + ['发展', '训练', '作战'][i] + '</b>' + btn('skip', '跳过教程', 'skip') + '</div><span>' + desc + '</span></div>';
  }
  function coach() {
      const final = guide === 3;
      const entries = [
          ['发展国力', '十年内控制全部地区即可获胜。先选发展方向。', 'dev', '选择发展方向'],
          ['训练部队', '建议先开「持续扩军」，再点「均衡扩军」。两者会消耗人力和资源。', 'train', '前往训练'],
          ['制定计划', '点「作战」比较战力。选好目标和方针，部队会自动推进。', 'targets', '选择作战目标'],
          ['读懂战线', '金箭头是我军，红箭头是敌军。点兵牌看优劣，点底部战线换方针。', 'skip', '我知道了']
      ];
      const [head, tip, act, cta] = entries[guide];
      return '<aside class="coachCard panel"><div><b><i>0' + (guide + 1) + ' / 04</i>' + head + '</b>' + (!final ? btn('skip', '跳过教程', 'skip') : '') + '</div><p>' + tip + '</p>' + btn(act, cta + icon('next', 15), 'coachNext') + '</aside>';
  }
  function frontUnit(b) {
      return g && b ? chart.unitFor(b) : 2;
  }
  function syncAudio() {
      var _a, _b;
      const quiet = !!g && (paused || freeze()) && !replaying;
      const fronts = g ? myBattles() : [];
      const b = (_a = fronts.find(b => enemy(b) === focus)) !== null && _a !== void 0 ? _a : fronts[0];
      const settled = !!(g === null || g === void 0 ? void 0 : g.end) && !replaying;
      const on = !!b && !quiet && !settled && !replaying;
      setScene({ on, quiet, ending: settled, unit: frontUnit(b), weather: (_b = g === null || g === void 0 ? void 0 : g.weather) !== null && _b !== void 0 ? _b : '',
          intensity: on ? Math.min(1, .34 + .13 * fronts.length + .31 * b.progress) : 0 });
  }
  function directive() {
      var _a, _b;
      const b = (_a = myBattles().find(x => enemy(x) === focus)) !== null && _a !== void 0 ? _a : myBattles()[0];
      if (chart.draft.length)
          return '<div class="directive">' + btn('backPlan', '<i>未宣战</i> 返回作战计划' + icon('next', 16)) + ib('cancelPlan', 'close', '取消预览') + '</div>';
      if (lesson() || guide === 3)
          return coach();
      if (b) {
          const i = enemy(b), front = frontOf(i), w = war(i), att = b.attacker === g.player;
          const status = frontStatus(g, w, front);
          const custom = warName(g, w);
          const label = custom ? esc(Array.from(custom).slice(0, 4).join('')) : b.stopped ? '整补' : att ? b.counter ? '反击' : '进攻' : '防守';
          return '<div class="directive live">' + btn('ops:' + i, '<i>' + label + '</i><b>' + nf(i) + '</b>' + status) + ib('track', 'find', follow ? '取消跟随' : '跟随主战线', follow ? 'active' : '') + '</div>';
      }
      const last = g.log[0];
      if (g.sprint && ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly))
          return '<div class="directive">' + btn('guard', '<i>守土止步</i> 修改防御计划' + icon('next', 14)) + '</div>';
      if (g.sprint && !g.countries[13].alive && capCount() < 3 && !canAttack(world, g, 7))
          return '<div class="directive">' + btn('ops:7', '<i>' + nextMark(held(g)) + '</i> 查看象国战线' + icon('next', 14)) + '</div>';
      if (!g.sprint && g.day > 0 && g.player === 0 && g.owner[chart.caps[13].id] === 0 && !g.countries[13].alive && capCount() < 3 && !canAttack(world, g, 7))
          return '<div class="directive">' + btn('ops:7', '<i>建议</i>整补后向象国侧翼迂回' + icon('next', 15)) + '</div>';
      if (g.sprint)
          return '<div class="directive">' + btn('targets', '<i>' + nextMark(held(g)) + '</i> 选择作战目标' + icon('next', 14)) + '</div>';
      if (last && g.day - last.day < 5)
          return '<div class="directive reportline">' + btn('log', '<i>战报</i><span>' + esc(last.text) + '</span>' + icon('next', 15)) + '</div>';
      return '<div class="directive">' + btn('targets', '<i>待命</i>点击邻国或查看可进攻目标' + icon('next', 15)) + '</div>';
  }
  function observerUI() {
      const game = g, winner = game.owner[0];
      return gameHeader() + mapTools() + '<div class="objective">' + btn('rank', icon('rank', 17) + '世界排名 · 第 ' + game.day + ' 日', 'rankLaunch') + '</div>' +
          '<div class="watchBar"><div><b>' + (game.watching ? '战后观战' : 'AI 托管 · ' + nf(game.player)) + '</b><small>' + (game.end ? game.end === 'world' ? nf(winner) + '统一世界' : '十年期满' : game.countries.filter(c => c.alive).length + ' 国存续　' + game.wars.length + ' 条战线') + '</small></div>' +
          btn('log', '战报', 'secondary') + btn(game.watching ? 'watchEnd' : 'take', game.watching ? '返回结算' : '收回指挥', 'secondary') + '</div>';
  }
  function gameUI() {
      var _a, _b, _c;
      if (editing() && chart.edit)
          return planning(world, focus, pencil, chart.edit.route, addingPoint, (_a = proposed.tasks) === null || _a === void 0 ? void 0 : _a[taskSlot]) + '<div class="planningTools">' + ib('in', 'plus', '放大') + ib('out', 'minus', '缩小') + '</div>';
      if (replaying)
          return '<div class="replaybar"><b>战局回放　<span id="replayday">第 ' + ((_c = (_b = g === null || g === void 0 ? void 0 : g.history[replayIndex]) === null || _b === void 0 ? void 0 : _b.day) !== null && _c !== void 0 ? _c : 0) + ' 日</span></b>' + btn('finish', '结束回放', 'secondary') + '</div>';
      if (ruling() && (!(g === null || g === void 0 ? void 0 : g.end) || (g === null || g === void 0 ? void 0 : g.watching)))
          return observerUI();
      return gameHeader() + status() + mapTools() + '<small class="watermark">架空推演 · 仅示战况</small>' + (!panel ? directive() : '') + nav();
  }
  function tiles() {
      return '<div class="atlasgrid">' + nations.map((n, i) => btn('choose:' + i, badge(i, 46) + '<b>' + n.name + '</b>', 'tile ' + (i === sel ? 'on' : ''))).join('') + '</div>';
  }
  function statRows(i) {
      const c = g.countries[i];
      return '<div class="figures">' + [...gameStats(i), c.org + '%', c.morale + '%', c.tech + ' 级'].map((v, j) => '<div><small>' + [...statNames, '组织度', '士气', '科技'][j] + '</small><b>' + v + '</b></div>').join('') + '</div>';
  }
  function country() {
      const p = g.player, c = me(), total = world.cells.filter(x => x.home === p).length;
      return areaHint() + '<div class="profile">' + badge(p, 46) + '<div><h3>' + nf(p) + '</h3>' + nations[p].trait + '</div></div>' + statRows(p) +
          btn('names:-1', '查看军队番号', 'secondary') + (g.sprint ? '' : empirePanel(g) + '<p>可用工业 ' + industry(c) + ' / 基础 ' + c.industry + '　持续损伤 ' + (c.damage || 0) + '</p>') + '<p>守住本土 ' + world.cells.filter(x => x.home === p && g.owner[x.id] === p).length + ' / ' + total + ' 区　·　指挥中心 ' + capCount() + ' 座</p>' +
          '<div class="capline">部队编成 <b>' + sum(c.troops) + ' 支</b></div><div class="roster6">' + units.map((u, i) => '<span>' + unitIcon(i, 25) + u + ' <b>' + c.troops[i] + '</b></span>').join('') + '</div>' +
          '<p>战损自动补员，每 4 天尝试补回 1 支，消耗少量人力和资源。待补 ' + sum(c.replacements) + ' 支。</p>' +
          btn('dev', icon('industry') + '当前发展 · ' + policies[c.focus] + icon('next'), 'row') + btn('rank', icon('rank') + '世界战力排名 · 第 ' + powerRank(g) + ' 名' + icon('next'), 'row');
  }
  function development() {
      const c = me(), vals = [industry(c), c.resources, c.manpower, c.supply + '%', c.tech + ' 级'];
      return (lesson() ? lessonTip(0, '工业加快训练，科研提升战力。先选一个，随时能换。') : '<p>选择长期发展重点，其他部门维持基础产出。</p>') + (lesson() ? [4, 0, 1, 2, 3] : [0, 1, 2, 3, 4]).map(i => btn('policy:' + i, icon(names[i], 22) + '<div><b>' + policies[i] + '　' + vals[i] + '</b><small>' + hints[i] + (i === 4 ? ' · ' + (c.tech === 8 ? '已满级' : c.research + '/24') : '') + '</small></div>' + (c.focus === i ? icon('ok', 20) : ''), 'row ' + (i === c.focus ? 'on' : '') + (lesson() && i === 4 ? ' recommend' : ''))).join('') +
          btn('doneDev', lesson() ? '确认' + policies[c.focus] + '，前往训练' : '返回沙盘', 'primary');
  }
  function expansionToggle() {
      return btn('autoTrain', '<div><b>持续扩军 · ' + (g.autoTrain ? '已开启' : '已关闭') + '</b><small>每 6 日检查，排队不超过 3 支时消耗人力和资源补至 6 支</small></div><span class="switch ' + (g.autoTrain ? 'enabled' : '') + '"></span>', 'row autoFill');
  }
  function training() {
      const c = me();
      return (lesson() ? lessonTip(1, '可先开启持续扩军，再点「均衡扩军」。练好即参战。') : '') + '<div class="capline">每次训练 <span class="quant">' + [1, 3, 5].map(i => btn('qty:' + i, i + ' 支', qty === i ? 'on' : '')).join('') + '</span></div>' +
          expansionToggle() +
          '<div class="training">' + units.map((u, i) => {
          const q = cost(g, i);
          return btn('trainUnit:' + i, unitIcon(i, 36) + '<div><b>' + u + ' · ' + c.troops[i] + '</b><small>' + unitHints[i] + '</small><span>人力 ' + q.manpower * qty + '　资源 ' + q.resources * qty + '　' + q.days + '日/支</span></div>' + icon('plus', 16), 'row');
      }).join('') + '</div>' +
          '<div class="capline">训练队列　' + c.queue.length + ' / 12 <small>同时训练 3 支</small></div>' +
          (c.queue.length ? '<div class="queue">' + c.queue.map((q, i) => '<span>' + units[q.unit] + (i < 3 ? ' ' + q.left + ' 日' : ' · 等待') + '</span>').join('') + '</div>' : '<p>点击兵种加入队列，完成后自动编入部队。</p>') +
          btn('balance', '均衡扩军 · 最多 6 支', 'primary');
  }
  function reachable() {
      const f = guideTarget[g.player];
      return nations.map((_, i) => i).filter(i => !canAttack(world, g, i)).sort((a, b) => a === f ? -1 : b === f ? 1 : power(g, a) - power(g, b));
  }
  function approach(i) {
      let sea = false;
      for (const c of world.cells)
          if (g.owner[c.id] === g.player) {
              if (c.adj.some(id => g.owner[id] === i))
                  return '陆地接壤';
              if (c.sea.some(id => g.owner[id] === i))
                  sea = true;
          }
      return sea ? '跨海行动' : '暂无通路';
  }
  function targets() {
      var _a;
      const open = myWars(), avail = reachable();
      const list = (arr) => arr.map(i => { var _a; return btn('ops:' + i, badge(i, 30) + '<div><b>' + nf(i) + (i === ((_a = open[0]) !== null && _a !== void 0 ? _a : avail[0]) && lesson() ? ' · 推荐' : '') + '</b><small>' + approach(i) + '　战力 ' + power(g, i) + '</small></div>' + (war(i) ? '<strong>交战中</strong>' : '') + icon('next', 17), 'row'); }).join('');
      return restList(g) + '<div class="ordersPair">' + btn('guard', icon('shield', 19) + '防御计划', 'row') + btn('diplomacy', icon('diplomacy', 19) + '外交与贸易', 'row') + '</div>' + (lesson() ? lessonTip(2, open.length ? '选择当前战线，就能调整方针。' : '先看战力，选一个相邻对手。跨海作战还要有舰队和航线。') : '<p>先比较战力，再选进攻路线。开辟多条战线会分散兵力。</p>') + (open.length ? '<h4>当前战线</h4>' + list(open) : '') + (g.sprint ? '' : btn('worldlist', '远征 · 选择登陆或空袭目标', 'secondary')) + '<h4>可进攻势力</h4>' + (avail.length ? list(avail) : ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) ? '<p>守土止步已开启。若要对外宣战，请先在防御计划中解除限制。</p>' : '<p>没有新的相邻目标。可在全部势力中查找远方对手。</p>') + btn('rank', icon('rank', 18) + ' 世界排名', 'secondary') + btn('worldlist', '查看全部势力', 'textlink');
  }
  function operations() {
      var _a, _b, _c;
      const i = focus, w = war(i), p = g.player, vs = power(g, i), own = power(g, p);
      if (!g.countries[i].alive)
          return '<div class="profile">' + badge(i, 46) + '<div><h3>' + nf(i) + '</h3>已退出推演 · ' + nations[i].trait + '</div></div>' +
              district(world, g, region >= 0 && world.cells[region].home === i ? region : chart.caps[i].id) + btn('rank', '查看世界排名', 'secondary');
      if (!g.sprint && ((_a = g.countries[i].subject) === null || _a === void 0 ? void 0 : _a.lord) === p) {
          const since = g.countries[i].subject.since;
          const t = g.countries[i];
          return areaHint() + '<div class="paper"><h3>' + mapTitle(g, i) + '</h3><p>第 ' + since + ' 日臣服　·　战力 ' + vs + '　·　资源 ' + t.resources + '</p>' +
              '<p>地图上以宗主国底色和深色网格标示。每 10 日结算进贡，下次在第 ' + (since + 10 * (1 + Math.floor((g.day - since) / 10))) + ' 日。</p></div>' +
              subjectLink(world, g, i) + '<h4>指定协同参战</h4>' +
              (myWars().map(w => btn('assistTarget:' + w, '对' + nf(w) + '作战 · 选择参战方', 'secondary')).join('') || '<p>暂无我方战线。发生战争后可在此指定参战。</p>') +
              btn('subjects', '查看全部傀儡国', 'secondary');
      }
      const blocked = w ? '' : canAttack(world, g, i, proposed);
      const remote = !!(w === null || w === void 0 ? void 0 : w.airWar) && !frontOf(i).length;
      const tasks = proposed.tasks || [];
      const orders = g.sprint || ((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly) ? '' : '<div class="missionLinks">' +
          btn('missions', '多线任务　' + tasks.length + ' / 3') + btn('landing', '海军登陆') +
          (!w ? btn('airConfirm', '远程空袭') : '') + '</div>' +
          tasks.map((t, k) => '<small class="taskSummary">' + (k + 1) + ' · ' + (t.sea ? '登陆 · ' : '') + plans[t.plan] + '　' + (t.path[0] + 1) + ' → ' + (t.path[t.path.length - 1] + 1) + '</small>').join('') +
          (remote ? '<p>远程交战中。空袭只损伤工业，进占领土需要建立地面或登陆战线。</p>' : '');
      const battle = w ? frontOf(i) : chart.draft;
      const a = battle[0], active = w ? (w.a === p ? w.planA : w.planB) : -1;
      const prop = Math.round(own * 100 / Math.max(1, vs + own));
      const heading = w ? '交战 ' + (g.day - w.since) + ' 日' : blocked || (prop >= 55 ? '我方占优' : prop < 45 ? '谨慎出击' : '势均力敌');
      const briefing = w ? '<div class="readyPanel">现行 · <b>' + plans[active] + '</b>　' + frontStatus(g, w, battle) +
          frontBrief(g, w, battle) + '</div>' : '';
      const help = plan === 3 ? '保留机动兵力，满足条件时自动反击 7 日。' : a && a.defender === p ? '敌军在推进，防御整补能加固阵地。' : '';
      return (lesson() ? lessonTip(2, w ? '选好方针就能改变攻防节奏。' : '选方针后自动推进。点预判看路线。') : '') + areaHint() +
          '<div class="versus"><b>' + nf(p) + '　' + own + '</b><span>总战力</span><b>' + vs + '　' + nf(i) + '</b></div><div class="meter"><i style="width:' + prop + '%"></i></div>' +
          '<div class="tally"><span>' + approach(i) + ' · ' + heading + '</span>' + (!w ? btn('talk:' + i, g.sprint ? '外交' : '外交 / 傀儡', 'diplomatLink') : btn('guard', '防御计划', 'diplomatLink')) + (a ? btn('locate', icon('find', 15) + (w ? '定位' : '预判')) : '') + '</div>' +
          (w ? g.sprint ? btn('names:' + i, warName(g, w) || '军队番号', 'secondary') : warOptions(world, g, i, w) : '') + orders + briefing + (((_c = g.guard) === null || _c === void 0 ? void 0 : _c.homeOnly) ? '<div class="commandSummary">守土止步已开启，部队不会越境。</div>' + btn('guard', icon('shield', 18) + ' 修改防御计划', 'secondary') + sectors(g, w, battle) : blocked ? '<p>' + blocked + '。可查看外交关系' + (g.sprint ? '' : '，或尝试海军登陆和远程空袭') + '。</p>' + btn('talk:' + i, icon('diplomacy', 18) + ' 前往外交面板', 'secondary') : '<div class="orders">' + plans.map((v, j) => btn('plan:' + j, icon(['more', 'war', 'radar', 'units'][j], 17) + v, plan === j ? 'on' : '')).join('') + '</div>' +
          directives(proposed) +
          (dirtyCommand ? '<div class="commandSummary">已暂停 · 进路或战术待下达，退出计划将放弃修改。</div>' :
              proposed.points.length && a && a.defender === p ? '<div class="commandSummary">进路已待命，夺回主动权后执行。</div>' : '') +
          '<p>' + planHints[plan] + '。' + help + '</p>' + sectors(g, w, battle)) +
          (w ? expansionToggle() + btn('priority', (me().priority === i ? '取消优先增援' : '设为优先战线'), 'secondary') +
              '<p>' + (myWars().length > 1 ? '优先战线分兵权重加倍，其余战线相应减兵。' : '目前只有一条战线。优先增援在多线作战时生效，驻防部队按防御计划分配。') + '</p>' : '') +
          btn('commit', w ? '执行' + plans[plan] : blocked ? '暂无进攻条件' : '确认宣战', 'primary', '', !!blocked) +
          (w && g.day - w.since >= 60 ? ((me().defeat || g.countries[i].defeat) ? '<p class="danger">撤军不会归还首都，30 日内无法再宣战。失都倒计时可能继续，建议先谈判。</p>' : '') + btn('withdraw', '撤军并休整 30 日', 'secondary') : '') +
          btn('targets', '查看其他战线', 'textlink');
  }
  function help() {
      const summary = (g === null || g === void 0 ? void 0 : g.sprint) ? '<h3>百日挑战</h3><p>第 100 日按当时的控制区数授章，170 区铜章、198 区银章、220 区金章。点奖杯可查看当前目标。挑战和十年推演各自保存。</p>' : '';
      return summary + ((g === null || g === void 0 ? void 0 : g.sprint) ? '' : '<article><h3>十年推演 · 新指令</h3><p>底栏「国策」有国家路线、工业建设、军备改革三个方向。点节点看前置与效果，点推行后才生效。× 表示互斥，一次只能推行一项。完成时会暂停并显示效果，可直接查看后续国策。托管时由 AI 继续选择。在「作战」中选已交战国家，可分配番号、指定协同、发起轰炸或谈判。普通停战归还彼此首都。可在「外交 → 傀儡国」要求交战国臣服，也可控制已灭国的原首都后从占领区扶植。臣服满 30 日且没有战事可和平整合。直辖与附属覆盖全图时可选择世界霸权。</p><p>十年推演可在选难度或暂停菜单开启上帝模式，点地图右侧「上帝」调整国力、增援或切换国家。需在 B 站内关注作者，并完成指定视频的点赞、投币和收藏。本局一经启用，结算会显示标记。读档需重新检测。百日挑战保持经典规则。</p><p>在菜单切换画质或托管。地图上单指平移，双指缩放，触屏长按进攻箭头再拖动可改线。</p></article>') + (!g ? btn('privacy', icon('shield', 18) + ' 隐私与本机数据', 'secondary') : '') + ((g === null || g === void 0 ? void 0 : g.sprint) ? '' : g ? btn('restartGuide', icon('book', 17) + ' 重温新手教程', 'secondary') : btn('guideStart', icon('book', 17) + ' 带教程开局', 'secondary')) + '<article><h3>十年推演 · 控制全部 1,810 区</h3><p>每年 365 日，第 3,650 日强制结算。占领全部地区立即获胜。指挥中心是补给与防守据点。失去本方中心且本土被控制过半，持续 10 日将出局。</p>' +
          '<h4>01　发展与训练</h4><p>选择一项重点发展。工业加快训练，动员增加人力，资源开发负担军费，后勤和科研提高持续作战能力。新手可以选龙国，优先科研，再均衡扩军。</p>' +
          '<h4>02　选择战线</h4><p>点地图或「作战」挑选接壤势力，确认宣战。推荐先向稻穗联邦集中突破。自动跨海需要航线和舰队。十年局可选「海军登陆」指定目标港，即使已有陆路也可出航。「多线任务」最多另分三路，在各路指定防守、突破或迂回。远程空袭会正式宣战。兵力分散、长途运输、山地和恶劣天气都可能减慢推进。交战满 60 日，可在战线面板选择撤军。双方保留现有控制区，30 日内不能互相宣战。</p>' +
          '<h4>03　阅读战况</h4><p>菱形代表指挥中心，圆点代表据点，锚标代表港口。虚线表示计划，金色箭头代表我方推进，红色表示敌方反推，斜纹表示战役控制区。点地图兵牌或作战面板里的战区编号看双方对比。牌上数字是战区编号，× 后是本区我方部队总数。优、平、劣从我方视角显示。点底部战线可换方针，拖动地图取消跟随。</p>' +
          '<h4>04　守住阵地，再反击</h4><p>防御整补会加固阵地。通常守满 6 日，组织度至少 50%、补给至少 40%，机动战力达标后可自动反击 7 日。优先收复本土，再执行原进路。反击时集中机动队，阵地易手前保留部分推进进度。跨海反击还需舰队。敌军反击时先稳住阵线。多线作战可设优先增援，在训练或交战计划中开启持续扩军。推进仍取决于各区的实际兵力。</p>' +
          '<h4>05　地图与决策</h4><p>傀儡国采用宗主国底色和深色方格。点「龙属稻穗联邦」这类标签可查看所属关系。斜纹区域可点开查看原属、现控和双方资料。左上角世界排名可比较战力、区数、部队、工业和控制面积。战时急电会暂停推演，点选一项后立即生效，部分决定会引出后续事件。</p>' +
          '<h4>06　自定进路与战术</h4><p>在作战计划点「拖箭头规划进路」，也可长按我方进攻箭头后拖动，电脑上可直接拖动。点敌方地区改终点，点己方前沿固定起点，点「途经点」再选下一站，最多 6 点。采用后回到计划面板确认执行。主攻部队按路线逐区推进，其余战区自动配合。失去主动权时进路待命。战术单独选择，点战区兵牌看实际加成。</p>' +
          '<h4>07　分配守军</h4><p>从「作战」打开「防御计划」。默认驻守全部边境和海岸。仅守敌对边境能集中兵力，敌对与中立模式会略过同盟与互不侵犯边境。可分别给陆地、海岸预设各兵种数量。手动驻军只守不攻，记得给进攻和反击留机动部队。选择「守土止步」可限制部队只收复本土。</p>' +
          '<h4>08　外交与贸易</h4><p>从「外交」派出代表团或签订贸易协定。关系达到 55 可签订 45 日互不侵犯条约，达到 70 可缔结防御同盟。盟友提供防守加成和物资援助，双方不会被自动卷入对方的战事。开战将中止双方贸易。</p>' +
          '<p>工业、补给、指挥中心和机动兵力能提升多路运输效率。常速每 2 秒前进 1 日。点倍速可切换至 2、4、8 或 16 倍。长期科研达到满级后转为资源开发。电脑端用空格暂停、加减号缩放、Esc 返回。推演每 15 秒和关键操作后存入本机，清除缓存会丢失进度。</p>' +
          '<h4>架空世界观声明</h4><p>' + disclaimer + '</p><p>地形数据源自 Natural Earth 公共领域资料。原创配乐《雾海行军》《远岸信号》《拂晓值守》随机轮播，声音设置可切换曲目、试听来电和国策完成提示。手机端点倍速旁的喇叭调整音量。</p></article>';
  }
  function result() {
      var _a, _b;
      if (g.sprint)
          return '<div class="sprintResult">' + sprintCard(g, best, newBest) + '<div class="resultActions">' + btn('again', icon('replay') + '再战百日', 'primary') +
              btn('replay', compact ? '看回放' : '观看战局回放', 'secondary') + btn('exit', '返回选国', 'secondary') + '</div></div>';
      const title = { hegemony: '世界霸权', win: '全域控制', timeout: '十年期满', loss: '指挥中心陷落', world: '全域胜利', peace: '十年守望' }[g.end];
      const loss = g.lastStand, grade = (_a = g.difficulty) !== null && _a !== void 0 ? _a : 1;
      const success = ['world', 'win', 'hegemony', 'peace'].includes(g.end);
      const doom = grade === 4;
      const ribbon = '<div class="resultGrade"><b>难度 · ' + levels[grade] + (doom ? '　绝境' : '') + '</b>' + (success ? '<span>' + victoryLines[grade] + '</span>' : '') + '</div>';
      const own = (arr) => arr.filter(v => v === g.player).length;
      return '<div class="result' + (doom ? ' doomResult' : '') + '">' + (doom ? '<div class="doomMark">' + eclipse() + '</div>' : '') + badge(g.player, 76) + '<h2>' + title + '</h2>' + ribbon +
          (g.godUsed ? '<div class="godStamp">' + icon('crown', 16) + '上帝模式</div>' : '') + '<p>' + nf(g.player) + '　·　第 ' + g.day + ' 日　·　控制 ' + capCount() + ' 座指挥中心</p><p>当前控制 ' + own(g.owner) + ' 区　·　最高记录 ' + Math.max(own(g.owner), (_b = g.peak) !== null && _b !== void 0 ? _b : Math.max(...g.history.map(s => own(s.owner)))) + ' 区</p></div>' +
          (loss && g.end === 'loss' ? '<div class="snapshot"><b>' + nf(loss.captor) + '控制了我方指挥中心</b><p>指挥中心失守且本土失去过半，已持续 10 日。结算前仍控制本土 ' + loss.remaining + ' / ' + loss.total + ' 区，剩余地区随后移交。</p>交战 ' + loss.fronts + ' 线　组织度 ' + loss.org + '%　补给 ' + loss.supply + '%</div>' : '') +
          (g.end === 'peace' ? '<div class="peaceEnd"><strong>' + icon('diplomacy', 22) + ' 隐藏结局 · 和平</strong><p>十年过去，最后一班守军换下了岗。列车重新载满旅客，家书先于军报抵达。你从未主动宣战，也从未控制他方领土。</p></div>' :
              g.end === 'world' ? '<div class="snapshot victoryEnd">世界统一 · 控制 ' + world.cells.length + ' 区 · 历时 ' + g.day + ' 日</div>' :
                  g.end === 'timeout' ? '<div class="snapshot">十年推演已结束。尚有 ' + (world.cells.length - own(g.owner)) + ' 区未控制。可回放战局，或返回选国开启新一局。</div>' : '') +
          (g.end === 'hegemony' ? '<div class="snapshot victoryEnd">直辖与附属覆盖全图 · 首次达成于第 ' + g.hegemony + ' 日</div>' : '') +
          (g.assisted ? '<p>本局曾交由 AI 托管</p>' : '') +
          (g.end === 'loss' && g.day < DEADLINE ? btn('watch', '继续观战', 'primary') : '') +
          trace(g) + btn('replay', icon('replay') + '观看战局回放', 'secondary') + btn('exit', '返回选国', 'secondary') + '<p>' + brief + '</p>';
  }
  function body() {
      var _a, _b;
      switch (panel) {
          case 'support': return supportPanel(gate, origin, godOn);
          case 'divine': return forcePanel(g, fields);
          case 'switchCountry': return countryPanel(g);
          case 'confirmCountry': return confirmPanel(g, nextCountry);
          case 'policyTree': return policyTree(g, policyFocus);
          case 'hegemony': return crown(g);
          case 'peace': return conferenceView(world, g, partner, term, demand);
          case 'missions': return missionBoard(world, g, focus, proposed, taskSea, taskPlan, taskPage);
          case 'airConfirm': {
              const error = airAccess(world, g, focus);
              return '<div class="paper"><h3>空袭 · ' + nf(focus) + '</h3><p>此举将正式宣战并中止双边合作，替换原有轰炸目标。无需陆地接壤，交战双方均可出动航空兵。空袭只破坏工业，地面部队采用防御整补。</p><p>最多出动 8 支航空兵，每次消耗 2 资源，轻载航线减至 1。无可用兵力、资源不足或大雾时停飞。</p></div>' +
                  btn('airDeclare', error || '确认宣战并轰炸', 'primary', '', !!error) + btn('taskBack', '返回作战计划', 'secondary');
          }
          case 'names': return namesView(g, focus, editName, onToy());
          case 'mobilize': return partners(world, g, focus);
          case 'integration': return integrateView(g, partner);
          case 'subjects': return subjectHouse(world, g);
          case 'restore': return restorationView(world, g, partner, capitalOnly);
          case 'diplomacy': return (g.sprint ? '' : subjectEntrance(world, g)) + restList(g) + (g.sprint ? '' : empirePanel(g)) + diplomacyList(g, world);
          case 'embassy': return embassy(g, partner, g.sprint ? restList(g, partner) : expandedEmbassy(world, g, partner, subsidy, duration));
          case 'guard': return guardView(world, g, guardDraft, coastal);
          case 'doctrine': return doctrineList(proposed);
          case 'policyComplete': return completionView(g);
          case 'dispatchBox': return telegram(g);
          case 'rank': return ranking(g, world, rankTab);
          case 'district': return district(world, g, region);
          case 'intel': {
              const b = selectedEngagement();
              const label = warName(g, war(focus));
              return b ? (label ? '<div class="orderBand">' + btn('names:' + focus, label) + '</div>' : '') + intel(g, world, war(focus), intelFront(), b, plan) : '<p>该战区已结束。</p>' + btn('targets', '查看当前战线', 'secondary');
          }
          case 'list': return tiles();
          case 'level': return preflight();
          case 'sound': return mixer();
          case 'help': return help();
          case 'country': return country();
          case 'dev': return development();
          case 'train': return training();
          case 'targets': return targets();
          case 'ops': return operations();
          case 'worldlist': return nations.map((n, i) => btn('ops:' + i, badge(i, 28) + '<b>' + n.name + '</b><span>' + (g.countries[i].alive ? '战力 ' + power(g, i) : '已退出') + '</span>', 'row')).join('');
          case 'log': return g.log.length ? g.log.map(l => btn(l.cell != null ? 'jump:' + l.cell : 'noop', '<time>第 ' + l.day + ' 日</time><div>' + esc(l.text) + '</div>' + (l.cell != null ? icon('find', 17) : ''), 'row log')).join('') : '<p>暂无战报。开始训练或作战后，这里会记录重要进展。</p>';
          case 'privacy': return dataOptions();
          case 'erase': return '<p>确认永久删除当前浏览器内的十年存档、百日存档、挑战纪录、教程和声音设置？此操作无法撤销。</p>' + btn('privacy', '取消，保留数据', 'primary') + btn('clearData', '确认全部清除', 'secondary dangerAction');
          case 'challenge': {
              const run = short.game;
              return (run ? btn('loadShort', run.end ? '查看上次成绩' : '继续挑战 · 第 ' + run.day + ' 日', 'secondary') : '') +
                  briefing(best) + btn('customShort', '自行部署 · 暂停开局', 'secondary') +
                  btn('startShort', icon('war') + '出击稻穗联邦', 'primary');
          }
          case 'retry': return '<p>' + (short.invalid ? '百日存档无法读取。' : '当前挑战到第 ' + short.game.day + ' 日。') + '重新挑战会覆盖此存档，保留本机最佳成绩。</p>' +
              btn('newShort', '确认重新挑战', 'primary') + btn('challenge', '返回挑战', 'secondary');
          case 'menu': return '<p>' + (g.sprint ? '百日挑战 · ' : '') + levels[(_a = g.difficulty) !== null && _a !== void 0 ? _a : 1] + '　·　第 ' + g.day + ' 日　·　' + (((_b = g.guard) === null || _b === void 0 ? void 0 : _b.homeOnly) ? '守土止步 · ' : '') + '距终局 ' + Math.max(0, deadline() - g.day) + ' 日</p>' +
              (g.sprint ? '<p>当前 ' + held(g) + ' 区 · ' + nextMark(held(g)) + '。第 100 日按控制区数结算。</p>' : '') +
              (saveFail ? '<p class="saveAlert">' + (conflict ? '另一页面已更改存档。为避免覆盖，本页进度只保留到刷新或关闭。' : '本地存档不可用。关闭页面将丢失当前进度。') + '</p>' : '<p>仅限本机续玩，清理缓存会删除存档。</p>') +
              performanceControls() + (controlsAvailable(g) ? godSwitch(godOn, !!g.godUsed) : '') + (!g.sprint && !g.watching && !g.end ? btn(g.delegated ? 'take' : 'delegate', g.delegated ? '收回指挥权' : '交由 AI 托管 · 随时收回', 'secondary') : '') +
              btn('close', '返回战局', 'primary') + (g.sprint || ruling() ? '' : btn('restartGuide', icon('book', 18) + ' 重温新手教程', 'secondary')) + btn('help', '玩法说明与架空声明', 'secondary') +
              btn(g.watching ? 'watchEnd' : 'exit', saveFail ? '返回选国 · 本页临时保留' : '保存并返回选国', 'secondary');
          case 'reset': return '<p>' + (normal.invalid ? '本机十年存档无法读取。新开局将覆盖原数据。' : '新一局将覆盖现有的 ' + nf(normal.game.player) + ' 第 ' + normal.game.day + ' 日存档。') + '</p>' + btn('new', '确认新开一局', 'primary') +
              (normal.invalid ? btn('close', '取消，保留原数据', 'secondary') : btn('load', '继续上次存档', 'secondary'));
          case 'over': return result();
      }
      return '';
  }
  function drawUI() {
      var _a, _b, _c, _d, _e, _f;
      repaintDue = false;
      hudDue = false;
      const focused = document.activeElement;
      const keyFocus = (focused === null || focused === void 0 ? void 0 : focused.matches('button[data-act]:focus-visible')) ? focused.dataset.act : null;
      const scroll = ((_a = $('.scroll')) === null || _a === void 0 ? void 0 : _a.scrollTop) || 0, rail = ((_b = $('.rail')) === null || _b === void 0 ? void 0 : _b.scrollLeft) || 0;
      const titles = { support: 'B 站互动检测', divine: '上帝模式　·　推演已暂停', switchCountry: '切换国家', confirmCountry: '确认切换', subjects: '傀儡国管理', restore: '扶植傀儡国', missions: '多线作战任务', airConfirm: '远程空袭', hegemony: '世界霸权', policyTree: '国策树　·　推演已暂停', peace: '和谈桌', integration: '和平整合', mobilize: '协同参战', names: '军队番号', challenge: '百日挑战', retry: '替换挑战存档', privacy: '隐私与本机数据', erase: '清除本机数据', guard: '防御计划　·　兵力部署', doctrine: '战术选择', diplomacy: '外交与贸易', embassy: '双边关系', policyComplete: '国策完成　·　推演已暂停', dispatchBox: '指挥部来电　·　推演已暂停', intel: g && war(focus) ? '战区详情' : '战区预判', district: '地区情报', rank: '世界排名　·　第 ' + ((_c = g === null || g === void 0 ? void 0 : g.day) !== null && _c !== void 0 ? _c : 0) + ' 日', sound: '声音设置', level: nf(sel) + '　·　选择难度', list: '选择势力', help: '推演手册', dev: '国家发展', country: '国力总览', train: '训练部队', targets: '作战指挥', worldlist: '全球态势', ops: focus >= 0 && ((_e = (_d = g === null || g === void 0 ? void 0 : g.countries[focus]) === null || _d === void 0 ? void 0 : _d.subject) === null || _e === void 0 ? void 0 : _e.lord) === (g === null || g === void 0 ? void 0 : g.player) && g ? '直属傀儡国' : focus >= 0 ? nf(focus) + ' · 作战计划' : '作战计划', log: '战报', menu: '暂停推演', reset: '替换存档', over: '战局结算' };
      const modal = modals.includes(panel);
      const prev = ui.dataset.panel;
      ui.dataset.panel = panel;
      app.classList.toggle('playing', !!g);
      app.classList.toggle('side', !!panel && !modal);
      const draftName = panel === 'names' && editName >= 0 ? (_f = $('#unitName')) === null || _f === void 0 ? void 0 : _f.value : null;
      ui.innerHTML = (g ? gameUI() : pickUI()) + (panel && !editing() ? `<div class="overlay ${modal ? 'modal' : ''} ${panel}" ${modal && panel !== 'over' && panel !== 'dispatchBox' && panel !== 'policyComplete' && panel !== 'hegemony' ? 'data-act="close"' : ''}>
 <section class="panel sheet" role="dialog" aria-modal="${modal}" aria-label="${titles[panel]}"><div class="sheethead"><b>${titles[panel]}</b>${panel === 'over' || panel === 'dispatchBox' || panel === 'policyComplete' || panel === 'hegemony' ? '' : ib('close', 'close', '关闭')}</div>
 <div class="scroll">${body()}</div></section></div>` : '');
      if (draftName != null && $('#unitName'))
          $('#unitName').value = draftName;
      if (modal)
          for (const child of ui.children)
              if (!child.classList.contains('overlay'))
                  child.setAttribute('inert', '');
      if (panel && ['ops', 'dev', 'train', 'level', 'intel', 'guard', 'challenge', 'missions', 'divine'].includes(panel)) {
          const fixed = $('.scroll .primary');
          if (fixed) {
              fixed.classList.add('anchored');
              $('.sheet').append(fixed);
          }
      }
      if (compact && panel === 'over' && (g === null || g === void 0 ? void 0 : g.sprint))
          $('.sheet').append($('.resultActions'));
      if (panel && !editing() && prev === panel)
          $('.scroll').scrollTop = scroll;
      if (!g) {
          const p = $('.rail'), el = $('.selected');
          p.scrollLeft = rail;
          if (el) {
              const x = el.offsetLeft;
              if (x < rail || x + el.offsetWidth > rail + p.offsetWidth)
                  p.scrollLeft = x - (p.offsetWidth - el.offsetWidth) / 2;
          }
      }
      if (keyFocus && panel === prev) {
          const replacement = ui.querySelector('button[data-act="' + keyFocus + '"]');
          replacement === null || replacement === void 0 ? void 0 : replacement.focus({ preventScroll: true });
      }
      syncAudio();
      if (loaded && prev !== panel && (wide || editing() || prev === 'route'))
          layout();
  }
  function pick(i) {
      sel = (i + 24) % 24;
      chart.selected = sel;
      chart.dirty = true;
      panel = '';
      manual = false;
      drawUI();
      chart.nation(sel);
  }
  function open(v) {
      if (v !== 'route')
          chart.edit = undefined;
      if (v !== 'intel')
          chart.inspecting = undefined;
      if (!['ops', 'district', 'country', 'dispatchBox', 'policyComplete'].includes(v) && region !== -1) {
          region = -1;
          chart.inspectedCell = -1;
          chart.dirty = true;
      }
      panel = v;
      if (['dispatchBox', 'policyComplete', 'support', 'divine', 'switchCountry', 'menu'].includes(v)) {
          clearTimeout(toastTimer);
          notice.textContent = '';
      }
      if (!['ops', 'intel', 'route', 'doctrine'].includes(v))
          chart.draft = [];
      notice.className = '';
      if (v === 'menu' || v === 'help')
          save();
      drawUI();
  }
  function ops(i, b, cell = -1) {
      var _a;
      region = cell;
      chart.inspectedCell = cell;
      chart.dirty = true;
      follow = false;
      const wasDraft = b && chart.draft.includes(b);
      if (i === g.player) {
          open('country');
          return;
      }
      focus = i;
      notice.className = '';
      const w = war(i);
      if (!wasDraft)
          resetProposed(i);
      plan = w ? (w.a === g.player ? w.planA : w.planB) : wasDraft ? plan : g.player === 0 && i === 7 && g.owner[chart.caps[13].id] === 0 ? 2 : 1;
      chart.draft = w ? [] : previewNow();
      open('ops');
      const goal = (_a = b !== null && b !== void 0 ? b : chart.draft[0]) !== null && _a !== void 0 ? _a : myBattles().find(b => enemy(b) === i);
      if (cell < 0) {
          if (goal)
              chart.battle(goal);
          else
              chart.nation(i);
      }
  }
  function focusBattle(instant = false) {
      var _a, _b;
      const b = (_b = (_a = chart.draft[0]) !== null && _a !== void 0 ? _a : myBattles().find(x => enemy(x) === focus)) !== null && _b !== void 0 ? _b : myBattles()[0];
      if (b)
          chart.battle(b, instant);
  }
  let quickStart = false;
  function reportCue() {
      if (panel === 'dispatchBox')
          sound('dispatch');
      if (panel === 'policyComplete')
          sound('policyDone');
  }
  function showCompletion() {
      elapsed = 0;
      save();
      open('policyComplete');
      reportCue();
  }
  function begin(old = false, sprint = false, attack = false) {
      var _a;
      const source = sprint ? short : normal;
      if (old && !source.game)
          return;
      if (old || sprint)
          resetGod();
      g = old ? source.game : sprint ? hundred(world) : createGame(world, sel, (Date.now() ^ Math.floor(performance.now() * 391)) >>> 0, level);
      if (godOn)
          g.godUsed = true;
      newBest = false;
      manual = false;
      conflict = false;
      sel = g.player;
      chart.pick = false;
      chart.selected = sel;
      chart.g = g;
      chart.dirty = true;
      chart.draft = [];
      focus = -1;
      follow = false;
      guide = sprint ? 4 : old && [0, 1, 2, 3].includes((_a = g.tutorial) !== null && _a !== void 0 ? _a : 4) ? g.tutorial : !old && tutorial ? 0 : 4;
      if (!old && !sprint)
          rememberGuide();
      if (attack && sprint && !old) {
          const error = declareWar(world, g, 13, 1);
          if (!error) {
              focus = 13;
              follow = true;
          }
      }
      region = chart.inspectedCell = -1;
      chart.inspecting = undefined;
      rankTab = 0;
      dispatchFrom = '';
      resetProposed(-1);
      paused = old || lesson() || sprint && !follow;
      elapsed = 0;
      speed = sprint ? 4 : 1;
      saveFail = false;
      qty = 1;
      panel = g.end ? 'over' : !g.delegated && g.hegemony != null && (!g.continued || g.lastChoice) && empire(g) ? 'hegemony' : !g.delegated && pendingEvent(g) ? 'dispatchBox' : g.policyNotice != null ? 'policyComplete' : '';
      drawUI();
      layout();
      chart.nation(sel, true);
      reportCue();
      if (!g.end && myBattles().length) {
          follow = true;
          focusBattle(true);
      }
      if (sprint && !old && follow)
          sound('battle', frontUnit(myBattles()[0]));
      save();
  }
  function guardEdit(u, value) {
      if (!g || !Number.isInteger(u) || u < 0 || u >= 6 || !Number.isFinite(value) || !coastal && u === 5)
          return;
      const { land, sea } = guardCounts(g, g.player, guardDraft, neighbors(world, g));
      const counts = guardPreset(me().troops, guardDraft, coastal, coastal ? land : sea);
      const max = me().troops[u] - (coastal ? land : sea)[u];
      counts[u] = Math.max(0, Math.min(max, Math.round(value)));
      if (coastal)
          guardDraft.coastUnits = counts;
      else
          guardDraft.landUnits = counts;
  }
  function planBack() {
      chart.edit = undefined;
      chart.dirty = true;
      chart.draft = war(focus) ? [] : previewNow();
      open('ops');
      focusBattle();
  }
  function editMission(i) {
      var _a;
      const t = (_a = proposed.tasks) === null || _a === void 0 ? void 0 : _a[i];
      if (!t || t.plan === 3 || !g)
          return;
      taskSlot = i;
      entryCell = t.path[1];
      pinnedStart = true;
      addingPoint = false;
      follow = false;
      pencil = { tactic: proposed.tactic, points: [t.path[t.path.length - 1]], origin: t.path[0] };
      chart.edit = { target: focus, route: t.path.slice(), points: pencil.points, ports: t.sea };
      open('route');
      chart.dirty = true;
  }
  function editorRoute(order) {
      var _a;
      const task = (_a = proposed.tasks) === null || _a === void 0 ? void 0 : _a[taskSlot];
      return task ? routeTo(world, g, focus, order.points, order.origin, entryCell) : currentRoute(world, g, focus, order);
  }
  function startEditor(b) {
      if (!g)
          return;
      taskSlot = -1;
      const i = b ? enemy(b) : focus;
      if (b && !(chart.draft.includes(b) || panel === 'ops' && focus === i)) {
          resetProposed(i);
          const w = war(i);
          if (w)
              plan = w.a === g.player ? w.planA : w.planB;
      }
      focus = i;
      const battle = b !== null && b !== void 0 ? b : intelFront()[0];
      if (!battle)
          return;
      if ((b === null || b === void 0 ? void 0 : b.mission) != null) {
          editMission(b.mission);
          return;
      }
      const attack = battle.attacker === g.player;
      pencil = copyOrder(proposed);
      const original = currentRoute(world, g, i, pencil);
      pinnedStart = original.length > 0 && pencil.origin != null;
      if (!original.length || b && !b.manual) {
          pinnedStart = false;
          pencil.points = [attack ? battle.to : battle.from];
          pencil.origin = attack ? battle.from : battle.to;
      }
      const route = routeTo(world, g, i, pencil.points, pencil.origin);
      if (!route.length) {
          toast('当前无法规划该进路，请检查接壤和舰队');
          return;
      }
      const pos = { ...chart.center }, zoom = chart.z;
      const ax = chart.ax, ay = chart.ay;
      follow = false;
      addingPoint = false;
      chart.edit = { target: focus, route, points: pencil.points };
      open('route');
      chart.dirty = true;
      if (b)
          chart.move(pos.x + (chart.ax - ax) / zoom, pos.y + (chart.ay - ay) / zoom, zoom, true);
  }
  chart.onDragOrder = b => {
      var _a;
      if (g && !g.end && !ruling() && !((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly) && !replaying && (!panel || panel === 'ops') && !lesson())
          startEditor(b);
  };
  chart.onCancelOrder = () => {
      var _a, _b;
      if (!g || !chart.edit)
          return;
      chart.edit = { target: focus, route: editorRoute(pencil), points: pencil.points, ports: (_b = (_a = proposed.tasks) === null || _a === void 0 ? void 0 : _a[taskSlot]) === null || _b === void 0 ? void 0 : _b.sea };
      chart.dirty = true;
  };
  chart.onRoute = (id, final, cursor) => {
      var _a;
      if (!g || !editing() || !chart.edit)
          return;
      const ed = chart.edit;
      const pickingOrigin = g.owner[id] === g.player && taskSlot < 0;
      const order = copyOrder(pencil);
      let entrance = taskSlot >= 0 ? entryCell : undefined;
      if (ed.ports && !addingPoint && order.points.length === 1 && g.owner[id] === focus && ((_a = world.cells[id]) === null || _a === void 0 ? void 0 : _a.port)) {
          const port = routes(world, g, focus, true).find(t => t.path[1] === id);
          if (port) {
              entrance = id;
              order.origin = port.path[0];
          }
      }
      if (pickingOrigin)
          order.origin = id;
      else if (g.owner[id] === focus) {
          if (addingPoint && id !== order.points[order.points.length - 1])
              order.points.push(id);
          else
              order.points[order.points.length - 1] = id;
          if (!pinnedStart && order.points.length === 1)
              delete order.origin;
      }
      const path = pickingOrigin || g.owner[id] === focus ? routeTo(world, g, focus, order.points, order.origin, entrance) : [];
      ed.cursor = cursor;
      ed.invalid = !path.length;
      if (path.length) {
          ed.route = path;
          ed.points = order.points;
      }
      if (final) {
          if (!path.length) {
              toast(pickingOrigin ? '起点必须在能接敌的己方前沿' : '请选择相连的敌方地块，避开第三方和重复路径');
              ed.route = editorRoute(pencil);
              ed.points = pencil.points;
          }
          else {
              pencil = order;
              if (entrance != null)
                  entryCell = entrance;
              if (pickingOrigin)
                  pinnedStart = true;
              else
                  addingPoint = false;
          }
          ed.invalid = false;
          ed.cursor = undefined;
          drawUI();
      }
      chart.dirty = true;
  };
  function closePanel() {
      if ((g === null || g === void 0 ? void 0 : g.end) && !g.watching || panel === 'dispatchBox' || panel === 'policyComplete' || panel === 'hegemony')
          return;
      if (panel === 'support') {
          cancelCheck();
          open(origin);
          return;
      }
      if (panel === 'confirmCountry') {
          open('switchCountry');
          return;
      }
      if (panel === 'switchCountry') {
          open('divine');
          return;
      }
      if (panel === 'level' || panel === 'reset')
          resetGod();
      if (panel === 'subjects') {
          open('diplomacy');
          return;
      }
      if (panel === 'restore') {
          open('subjects');
          return;
      }
      if (panel === 'privacy') {
          open('help');
          return;
      }
      if (panel === 'retry') {
          open('challenge');
          return;
      }
      if (panel === 'erase') {
          open('privacy');
          return;
      }
      if (editing() && taskSlot >= 0) {
          taskSlot = -1;
          open('missions');
          return;
      }
      if (editing() || panel === 'missions' || panel === 'airConfirm' || panel === 'doctrine') {
          planBack();
          return;
      }
      if (panel === 'guard') {
          open(guardFrom);
          if (guardFrom === 'ops' && !war(focus)) {
              chart.draft = previewNow();
              drawUI();
          }
          return;
      }
      if (panel === 'intel') {
          open('');
          focusBattle();
          return;
      }
      if (panel === 'sound') {
          panel = soundFrom;
          soundFrom = '';
          drawUI();
          return;
      }
      open('');
      if (follow)
          focusBattle();
  }
  function refreshCouncil(next) {
      if (!g)
          return;
      reconcile(world, g);
      chart.dirty = true;
      if (g.end) {
          paused = true;
          next = 'over';
      }
      else if (empire(g) && (!g.continued || g.lastChoice))
          next = 'hegemony';
      save();
      open(next);
  }
  function decideAutomatically() {
      if (!g)
          return;
      const card = pendingEvent(g);
      if (!card)
          return;
      const pick = card.choices.findIndex(c => !c.disabled);
      if (pick >= 0) {
          resolveEvent(g, pick);
          refreshFronts(world, g);
      }
  }
  // A successful check grants just the pending action. No account data is saved.
  let godOn = false, requested = 0, origin = '', resumeCheck;
  let gate = null, fields = [], nextCountry = -1;
  function cancelCheck() {
      requested++;
      gate = null;
      resumeCheck = undefined;
  }
  async function askSupport(done) {
      if (panel !== 'support')
          origin = panel;
      const id = ++requested, session = g;
      gate = null;
      resumeCheck = done;
      open('support');
      const result = await verifySupport();
      if (id !== requested || panel !== 'support' || session !== g)
          return;
      if (document.hidden) {
          gate = { ok: false, message: '已暂停检测，返回后请重新检测。' };
          drawUI();
          return;
      }
      if (!result.ok) {
          gate = result;
          drawUI();
          return;
      }
      cancelCheck();
      done();
  }
  function resetGod() {
      cancelCheck();
      godOn = false;
      fields = [];
      nextCountry = -1;
  }
  function newCampaign() {
      if (godOn)
          void askSupport(() => begin());
      else
          begin();
  }
  function control(a, i) {
      var _a;
      if (panel === 'support') {
          if (a === 'close')
              closePanel();
          if (a === 'recheck' && gate && resumeCheck)
              void askSupport(resumeCheck);
          if (a === 'visitSpace' || a === 'visitVideo') {
              const id = requested;
              void visit(a === 'visitSpace' ? 'space' : 'video').then(ok => {
                  if (!ok && panel === 'support' && requested === id)
                      toast(a === 'visitSpace' ? '作者主页打开失败，请稍后重试' : '视频打开失败，请稍后重试');
              });
          }
          return true;
      }
      if (a === 'godToggle') {
          if (panel !== 'level' && panel !== 'menu' || g && !controlsAvailable(g))
              return true;
          if (godOn) {
              resetGod();
              drawUI();
              return true;
          }
          const back = panel;
          void askSupport(() => {
              godOn = true;
              if (g) {
                  g.godUsed = true;
                  save();
              }
              open(back);
              sound('ok');
              toast('上帝模式已启用');
          });
          return true;
      }
      if (!g || !godOn || !controlsAvailable(g))
          return false;
      const session = g;
      if (a === 'god') {
          fields = values(g);
          open('divine');
          return true;
      }
      if (panel === 'divine') {
          const caps = limits(g);
          if (a === 'godNations') {
              open('switchCountry');
              return true;
          }
          if (a === 'maxGod')
              fields.splice(0, 4, ...caps.slice(0, 4));
          else if (a === 'tenGod') {
              for (let k = 4; k < caps.length; k++)
                  fields[k] = Math.min(caps[k], Math.max(0, (fields[k] || 0) + 10));
          }
          else if ((a === 'moreGod' || a === 'lessGod') && Number.isInteger(i) && caps[i] != null) {
              fields[i] = Math.min(caps[i], Math.max(0, (fields[i] || 0) + (a === 'moreGod' ? 1 : -1) * (i < 4 ? 10 : 5)));
          }
          else if (a === 'applyGod') {
              const bad = invalidField(g, fields);
              if (bad >= 0) {
                  const el = $('#gf' + bad);
                  el.focus();
                  el.scrollIntoView({ block: 'nearest' });
                  toast((bad < 4 ? fieldLabels[bad] : units[bad - 4]) + '请输入 0 至 ' + caps[bad] + ' 的整数');
                  return true;
              }
              const nums = fields.slice();
              if (values(g).every((v, k) => v === nums[k])) {
                  toast('请先调整国力或填写增援数量');
                  return true;
              }
              void askSupport(() => {
                  if (!godOn || !setForces(world, session, nums)) {
                      open('');
                      return;
                  }
                  chart.dirty = true;
                  save();
                  open('');
                  sound('ok');
                  toast('国力与部队已更新');
              });
              return true;
          }
          else
              return false;
          drawUI();
          return true;
      }
      if (a === 'godTarget' && panel === 'switchCountry' && Number.isInteger(i) && ((_a = g.countries[i]) === null || _a === void 0 ? void 0 : _a.alive) && i !== g.player) {
          nextCountry = i;
          open('confirmCountry');
          return true;
      }
      if (a === 'confirmGod' && panel === 'confirmCountry') {
          const target = nextCountry;
          void askSupport(() => {
              if (!godOn || !changeCountry(world, session, target)) {
                  open('');
                  return;
              }
              fields = [];
              nextCountry = -1;
              sel = chart.selected = session.player;
              chart.g = session;
              chart.dirty = true;
              chart.draft = [];
              chart.inspecting = observed = undefined;
              chart.inspectedCell = region = focus = -1;
              resetProposed(-1);
              guardDraft = freshGuard();
              taskSlot = editName = -1;
              policyFocus = 0;
              follow = manual = false;
              guide = 4;
              paused = true;
              elapsed = 0;
              plan = 1;
              rankTab = 0;
              dispatchFrom = '';
              save();
              open(session.end ? 'over' : empire(session) ? 'hegemony' : '');
              layout();
              chart.nation(sel, true);
              sound('ok');
              toast('已接管' + nf(sel) + '，推演已暂停');
          });
          return true;
      }
      return false;
  }
  async function submitName(preset) {
      var _a, _b;
      if (!g || panel !== 'names' || editName < 0)
          return;
      const session = g, id = editName, target = focus, next = id === (((_a = g.names) === null || _a === void 0 ? void 0 : _a.length) || 0);
      const input = $('#unitName');
      const text = preset == null ? cleanName(input.value) : presetName(g, preset);
      if (!text || ((_b = g.names) === null || _b === void 0 ? void 0 : _b.some((n, i) => i !== id && text === n))) {
          toast('请输入不重复的番号，最多 16 字');
          return;
      }
      if (preset == null && onToy()) {
          const button = $('[data-act="saveName"]');
          if (button.disabled)
              return;
          button.disabled = true;
          button.textContent = '检测中…';
          const message = await validateLabel(text);
          if (!button.isConnected || session !== g || editName !== id || focus !== target || panel !== 'names')
              return;
          button.disabled = false;
          button.textContent = '检测并保存';
          if (cleanName(input.value) !== text) {
              toast('番号已修改，请重新提交');
              return;
          }
          if (message) {
              toast(message);
              return;
          }
      }
      const msg = setName(g, id, text);
      if (msg) {
          toast(msg);
          return;
      }
      if (next && target >= 0)
          assignName(g, target, id);
      editName = -1;
      save();
      drawUI();
  }
  function action(v) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
      if (blocked)
          return;
      const [a, x] = v.split(':'), i = Number(x);
      if (panel === 'dispatchBox' && a !== 'decide')
          return;
      if (panel === 'policyComplete' && a !== 'ackPolicy' && a !== 'nextPolicy')
          return;
      if (editing() && !a.startsWith('route') && a !== 'in' && a !== 'out')
          return;
      if ((g === null || g === void 0 ? void 0 : g.end) && !['exit', 'replay', 'finish', 'again', 'watch', 'watchEnd'].includes(a) && !g.watching)
          return;
      if (ruling() && !(g === null || g === void 0 ? void 0 : g.end) && !['watchEnd', 'take', 'close', 'pause', 'speed', 'rank', 'rankTab', 'menu', 'log', 'jump', 'help', 'sound', 'toggleMix', 'demo', 'quality', 'nextMusic', 'hearEvent', 'hearPolicy', 'jet', 'missile', 'exit', 'all', 'center', 'in', 'out', 'noop'].includes(a)) {
          toast((g === null || g === void 0 ? void 0 : g.watching) ? '仅可观战' : '请先收回指挥权');
          return;
      }
      if (a !== 'quickSound' && a !== 'toggleMix')
          unlock();
      if (!['quickSound', 'toggleMix', 'demo', 'hearEvent', 'hearPolicy', 'commit', 'trainUnit', 'balance', 'policy', 'withdraw'].includes(a))
          sound('click');
      if (control(a, i))
          return;
      if (['country', 'dev', 'train', 'log', 'targets', 'help', 'menu', 'list', 'worldlist', 'level', 'rank', 'diplomacy'].includes(a)) {
          if (a === 'country' && region >= 0) {
              region = chart.inspectedCell = -1;
              chart.dirty = true;
          }
          if (panel === a) {
              closePanel();
              return;
          }
          open(a);
          return;
      }
      switch (a) {
          case 'quality':
              quality = i;
              chart.quality = levelFor(i);
              slow = stable = windowMs = work = frames = 0;
              try {
                  localStorage.setItem(qualityKey, String(i));
              }
              catch { }
              slow = stable = work = frames = windowMs = 0;
              chart.resize(chart.area);
              drawUI();
              return;
          case 'sound':
              if (panel === 'sound') {
                  closePanel();
                  return;
              }
              soundFrom = panel;
              panel = 'sound';
              drawUI();
              return;
          case 'quickSound':
          case 'toggleMix':
              changeSound('enabled');
              sound('ok');
              drawUI();
              return;
          case 'nextMusic':
              nextScore();
              drawUI();
              return;
          case 'hearEvent':
          case 'hearPolicy':
              if (!audible() || !settings().fx) {
                  toast('请先开启游戏音效');
                  return;
              }
              sound(a === 'hearEvent' ? 'dispatch' : 'policyDone');
              return;
          case 'jet':
          case 'missile':
              sound(a === 'jet' ? 'airstrike' : 'missile', 1);
              return;
          case 'demo':
              if (!audible() || !settings().fx) {
                  toast('请先打开声音并调高战场音量');
                  return;
              }
              sound('battle', i);
              return;
          case 'mode':
              if (Number.isInteger(i) && levels[i])
                  level = i;
              drawUI();
              return;
          case 'tutorial':
              tutorial = !tutorial;
              drawUI();
              return;
          case 'guideStart':
              tutorial = true;
              open('level');
              return;
          case 'prev':
              pick(sel - 1);
              return;
          case 'next':
              pick(sel + 1);
              return;
          case 'choose':
              pick(i);
              return;
          case 'all':
              manual = true;
              follow = false;
              chart.global();
              drawUI();
              return;
          case 'center':
              manual = false;
              follow = false;
              chart.nation(sel);
              drawUI();
              return;
          case 'in':
              chart.zoom(1.4);
              return;
          case 'out':
              chart.zoom(1 / 1.4);
              return;
          case 'close':
              closePanel();
              return;
          case 'start':
              open('level');
              return;
          case 'privacy':
          case 'erase':
          case 'challenge':
              if (!g)
                  open(a);
              return;
          case 'clearData':
              if (!g && panel === 'erase')
                  clearData();
              return;
          case 'launch':
              if (normal.invalid || normal.game && !normal.game.end) {
                  open('reset');
                  return;
              }
              newCampaign();
              return;
          case 'new':
              newCampaign();
              return;
          case 'load':
              begin(true);
              return;
          case 'loadShort':
              begin(true, true);
              return;
          case 'customShort':
          case 'startShort':
              quickStart = a === 'startShort';
              if (short.invalid || short.game && !short.game.end) {
                  open('retry');
                  return;
              }
              begin(false, true, quickStart);
              return;
          case 'newShort':
              begin(false, true, quickStart);
              return;
          case 'again':
              if ((g === null || g === void 0 ? void 0 : g.sprint) && g.end)
                  begin(false, true, true);
              return;
      }
      if (!g)
          return;
      switch (a) {
          case 'watch':
              if (g.end !== 'loss' || g.day >= DEADLINE)
                  return;
              defeated = g;
              g = JSON.parse(JSON.stringify(g));
              g.watching = true;
              g.delegated = false;
              g.end = null;
              chart.g = g;
              chart.global();
              guide = 4;
              paused = false;
              follow = false;
              elapsed = 0;
              open('');
              return;
          case 'watchEnd':
              if (!defeated)
                  return;
              g = defeated;
              defeated = null;
              chart.g = g;
              chart.dirty = true;
              paused = true;
              open('over');
              return;
          case 'delegate':
              if (g.sprint || g.end)
                  return;
              g.delegated = g.assisted = true;
              guide = 4;
              paused = false;
              follow = false;
              elapsed = 0;
              log(g, '指挥权交由 AI 托管');
              decideAutomatically();
              save();
              open('');
              return;
          case 'take':
              if (g.watching || g.end)
                  return;
              g.delegated = false;
              paused = true;
              log(g, '已收回指挥权 · 推演暂停');
              save();
              open('');
              return;
          case 'hegemony':
              if (empire(g))
                  open(a);
              return;
          case 'claim':
              if (!empire(g))
                  return;
              g.end = 'hegemony';
              g.lastChoice = false;
              paused = true;
              save();
              open('over');
              return;
          case 'hegContinue':
              if (g.lastChoice)
                  return;
              g.continued = true;
              save();
              if (g.policyNotice != null)
                  showCompletion();
              else
                  open('');
              return;
          case 'mergeLast':
              if (g.lastChoice && integrate(g, g.player, i))
                  refreshCouncil('hegemony');
              return;
          case 'resume':
              paused = false;
              elapsed = 0;
              if (panel !== 'policyTree')
                  guide = 4;
              open('');
              return;
          case 'policyTree':
              if (!g.sprint) {
                  policyFocus = openNode(g);
                  open(a);
              }
              return;
          case 'treeTab':
          case 'treeNode':
          case 'treeLocate': {
              if (panel !== 'policyTree')
                  return;
              policyFocus = a === 'treeNode' ? i : a === 'treeLocate' ? openNode(g) : sectionDefault(g, i);
              drawUI();
              if (a === 'treeTab')
                  $('.scroll').scrollTop = 0;
              else if (a === 'treeLocate')
                  $('.inspectNode').scrollIntoView({ block: 'center' });
              else
                  $('.treeDetail').scrollIntoView({ block: 'nearest' });
              return;
          }
          case 'ackPolicy':
          case 'nextPolicy':
              if (panel !== 'policyComplete' || g.policyNotice == null)
                  return;
              policyFocus = followupNode(g);
              delete g.policyNotice;
              save();
              elapsed = 0;
              open(a === 'nextPolicy' ? 'policyTree' : '');
              if (a === 'ackPolicy' && follow)
                  focusBattle();
              return;
          case 'adopt':
              if (panel === 'policyTree' && policyFocus === i && adopt(g, i)) {
                  refreshFronts(world, g);
                  if (!current(me(), g.day)) {
                      g.policyNotice = i;
                      showCompletion();
                      return;
                  }
                  sound('develop');
                  save();
                  drawUI();
                  $('.treeDetail').scrollIntoView({ block: 'nearest' });
              }
              return;
          case 'names':
              focus = i;
              editName = -1;
              open('names');
              return;
          case 'editName':
              editName = i;
              drawUI();
              $('#unitName').focus();
              return;
          case 'saveName':
              void submitName();
              return;
          case 'presetName':
              void submitName(i);
              return;
          case 'assignName':
              if (assignName(g, focus, i)) {
                  save();
                  drawUI();
              }
              return;
          case 'air':
              if (!war(i) || g.sprint || ((_a = g.guard) === null || _a === void 0 ? void 0 : _a.homeOnly))
                  return;
              if (me().raid === i)
                  stopRaid(g, g.player);
              else {
                  stopRaid(g, g.player);
                  me().raid = i;
              }
              refreshFronts(world, g);
              log(g, (me().raid === i ? '启用' : '停止') + '对' + nf(i) + '的工业轰炸');
              save();
              drawUI();
              return;
          case 'mobilize':
              focus = i;
              open(a);
              return;
          case 'call': {
              const error = summon(world, g, g.player, i, focus);
              if (error) {
                  toast(error);
                  return;
              }
              refreshCouncil('ops');
              toast(nf(i) + '已参战');
              return;
          }
          case 'assistTarget':
              if (panel !== 'ops' || ((_c = (_b = g.countries[focus]) === null || _b === void 0 ? void 0 : _b.subject) === null || _c === void 0 ? void 0 : _c.lord) !== g.player || !war(i))
                  return;
              focus = i;
              resetProposed(i);
              plan = war(i).a === g.player ? war(i).planA : war(i).planB;
              open('mobilize');
              return;
          case 'subjects':
              if (!g.sprint)
                  open(a);
              return;
          case 'restore':
              partner = i;
              capitalOnly = false;
              open(a);
              return;
          case 'restoreMode':
              capitalOnly = !!i;
              break;
          case 'restoreConfirm': {
              if (panel !== 'restore')
                  return;
              const err = restoreSubject(world, g, partner, capitalOnly);
              if (err) {
                  toast(err);
                  return;
              }
              dirtyCommand = false;
              follow = false;
              focus = -1;
              refreshCouncil('embassy');
              toast(nf(partner) + '已成为我方傀儡国');
              return;
          }
          case 'impose':
              partner = i;
              term = 2;
              demand = 0;
              open('peace');
              return;
          case 'peace':
              partner = i;
              term = demand = 0;
              open('peace');
              return;
          case 'term':
              term = i;
              break;
          case 'demand':
              demand = i;
              break;
          case 'sign': {
              const err = settleTreaty(world, g, g.player, partner, term, demand);
              if (err) {
                  toast(err);
                  return;
              }
              dirtyCommand = false;
              follow = false;
              focus = -1;
              refreshCouncil('embassy');
              toast(term ? '臣服和约已生效' : '已停战 · 休整 30 日');
              return;
          }
          case 'integration':
              partner = i;
              open(a);
              return;
          case 'merge':
              if (integrate(g, g.player, partner))
                  refreshCouncil('diplomacy');
              return;
          case 'duration':
              duration = i;
              break;
          case 'amount':
              subsidy = i;
              break;
          case 'pact':
              if ((x === 'trade' || x === 'builders' || x === 'subsidy') && signPact(g, partner, x, subsidy, duration)) {
                  save();
                  toast('协议生效');
              }
              break;
          case 'redeem':
              if (redeem(g, partner)) {
                  save();
                  toast('被俘部队已转入补充队列');
              }
              break;
          case 'swap':
          case 'free':
              if (returnPOW(g, partner, a === 'swap')) {
                  save();
                  toast('战俘已移交');
              }
              break;
          case 'sprintStatus':
              open('menu');
              return;
          case 'talk':
              partner = i;
              open('embassy');
              return;
          case 'treat': {
              const result = negotiate(g, partner, x);
              if (result.error) {
                  toast(result.error);
                  return;
              }
              refreshFronts(world, g);
              save();
              sound('ok');
              drawUI();
              if (result.text)
                  toast(result.text);
              return;
          }
          case 'guard':
              guardFrom = panel === 'ops' ? 'ops' : 'targets';
              guardDraft = g.guard ? JSON.parse(JSON.stringify(g.guard)) : freshGuard();
              coastal = false;
              open('guard');
              return;
          case 'scope':
              guardDraft.scope = i;
              break;
          case 'homeOnly':
              guardDraft.homeOnly = !guardDraft.homeOnly;
              break;
          case 'coast':
              guardDraft.coast = !guardDraft.coast;
              break;
          case 'guardTab':
              coastal = i === 1;
              break;
          case 'guardAuto':
              if (coastal)
                  delete guardDraft.coastUnits;
              else
                  delete guardDraft.landUnits;
              break;
          case 'less':
          case 'plus': {
              const current = guardCounts(g, g.player, guardDraft, neighbors(world, g));
              guardEdit(i, guardPreset(me().troops, guardDraft, coastal, coastal ? current.land : current.sea)[i] + (a === 'plus' ? 1 : -1));
              break;
          }
          case 'saveGuard': {
              applyGuard(world, g, guardDraft);
              if ((_d = g.guard) === null || _d === void 0 ? void 0 : _d.homeOnly) {
                  plan = 3;
                  resetProposed(focus);
              }
              else if (guardFrom === 'ops' && !war(focus))
                  plan = 1;
              save();
              sound('ok');
              closePanel();
              toast((guardDraft.homeOnly ? '守土止步' : '防御计划已执行') + ' · 海防' + (guardDraft.coast ? '开启' : '关闭'));
              return;
          }
          case 'missions':
          case 'landing':
              if (g.sprint || ((_e = g.guard) === null || _e === void 0 ? void 0 : _e.homeOnly))
                  return;
              taskSea = a === 'landing';
              taskPlan = 1;
              taskPage = 0;
              taskSlot = -1;
              open('missions');
              return;
          case 'airConfirm':
              open(a);
              return;
          case 'airDeclare': {
              const err = declareAir(world, g, focus);
              if (err) {
                  toast(err);
                  return;
              }
              dirtyCommand = false;
              paused = false;
              follow = false;
              guide = 4;
              elapsed = 0;
              plan = 3;
              resetProposed(focus);
              save();
              open('');
              toast('已向' + nf(focus) + '宣战，工业轰炸任务已下达');
              return;
          }
          case 'taskType':
              taskSea = !!i;
              taskPage = 0;
              if (taskSea && taskPlan === 3)
                  taskPlan = 1;
              break;
          case 'taskPage':
              taskPage = i;
              drawUI();
              $('.scroll').scrollTop = 0;
              return;
          case 'taskPlan':
              taskPlan = i;
              break;
          case 'taskEdit':
              editMission(i);
              return;
          case 'taskAdd': {
              const t = routes(world, g, focus, taskSea)[i];
              if (!t)
                  return;
              t.plan = taskPlan;
              const tasks = [...proposed.tasks || [], t];
              const err = checkTasks(world, g, focus, { ...proposed, tasks });
              if (err) {
                  toast(err);
                  return;
              }
              proposed.tasks = tasks;
              dirtyCommand = true;
              drawUI();
              $('.scroll').scrollTop = 0;
              return;
          }
          case 'taskDrop':
              (_f = proposed.tasks) === null || _f === void 0 ? void 0 : _f.splice(i, 1);
              dirtyCommand = true;
              break;
          case 'taskBack':
              taskSlot = -1;
              planBack();
              return;
          case 'doctrine':
              open('doctrine');
              return;
          case 'doctrinePick':
              if (!tactics$1[i])
                  return;
              proposed.tactic = i;
              dirtyCommand = true;
              planBack();
              return;
          case 'editRoute':
              if (!((_g = g.guard) === null || _g === void 0 ? void 0 : _g.homeOnly))
                  startEditor();
              return;
          case 'routeCancel':
              closePanel();
              return;
          case 'routeFit':
              chart.fitRoute();
              return;
          case 'routeReset':
              if (taskSlot >= 0) {
                  (_h = proposed.tasks) === null || _h === void 0 ? void 0 : _h.splice(taskSlot, 1);
                  taskSlot = -1;
                  dirtyCommand = true;
                  open('missions');
                  return;
              }
              proposed.points = [];
              delete proposed.origin;
              dirtyCommand = true;
              planBack();
              return;
          case 'routeUndo':
              if (chart.edit && pencil.points.length > 1) {
                  pencil.points.pop();
                  chart.edit.points = pencil.points;
                  chart.edit.route = editorRoute(pencil);
              }
              addingPoint = false;
              break;
          case 'routeAdd':
              addingPoint = !addingPoint;
              break;
          case 'routeApply':
              if (taskSlot >= 0 && proposed.tasks && ((_j = chart.edit) === null || _j === void 0 ? void 0 : _j.route.length)) {
                  const next = copyOrder(proposed);
                  next.tasks[taskSlot].path = chart.edit.route.slice();
                  const error = checkTasks(world, g, focus, next);
                  if (error) {
                      toast(error);
                      return;
                  }
                  proposed = next;
                  taskSlot = -1;
                  dirtyCommand = true;
                  open('missions');
                  return;
              }
              proposed = copyOrder(pencil);
              dirtyCommand = true;
              planBack();
              return;
          case 'rankTab':
              rankTab = i;
              drawUI();
              $('.scroll').scrollTop = 0;
              return;
          case 'autoTrain':
              g.autoTrain = !g.autoTrain;
              sound('ok');
              save();
              toast(g.autoTrain ? '持续扩军已开启 · 将消耗人力和资源' : '持续扩军已关闭 · 保留现有队列');
              break;
          case 'district':
              if (region >= 0)
                  open('district');
              return;
          case 'decide': {
              if (panel !== 'dispatchBox')
                  return;
              const outcome = resolveEvent(g, i);
              if (!outcome)
                  return;
              refreshFronts(world, g);
              chart.dirty = true;
              const back = dispatchFrom;
              dispatchFrom = '';
              if (g.policyNotice != null) {
                  showCompletion();
                  return;
              }
              save();
              sound('ok');
              if (back === 'ops' && !war(focus))
                  chart.draft = previewNow();
              open(back);
              if (follow)
                  focusBattle();
              toast(outcome);
              return;
          }
          case 'sector': {
              const b = intelFront().find(b => b.slot === i);
              if (b)
                  inspect(b);
              return;
          }
          case 'step': {
              const line = intelFront(), b = selectedEngagement();
              if (b)
                  inspect(line[(line.indexOf(b) + line.length + i) % line.length]);
              return;
          }
          case 'returnOps': {
              const active = war(focus);
              if (!active && !chart.draft.length) {
                  open('targets');
                  return;
              }
              open('ops');
              focusBattle();
              return;
          }
          case 'pause':
              paused = !paused;
              if (paused)
                  save();
              break;
          case 'speed':
              speed = speed >= 16 ? 1 : speed * 2;
              break;
          case 'restartGuide':
              guide = 0;
              paused = true;
              open('');
              save();
              return;
          case 'skip':
              if (lesson())
                  paused = false;
              guide = 4;
              rememberGuide();
              open('');
              save();
              return;
          case 'policy':
              if (i === 4 && me().tech >= 8) {
                  toast('科研已满级，请选择其他发展方向');
                  return;
              }
              me().focus = i;
              sound('develop');
              toast('发展重点已调整为' + policies[i]);
              save();
              break;
          case 'doneDev':
              if (lesson()) {
                  guide = 1;
                  save();
                  open('train');
                  return;
              }
              closePanel();
              return;
          case 'qty':
              qty = i;
              break;
          case 'trainUnit':
          case 'balance': {
              const count = me().queue.length;
              const error = train(g, a === 'balance' ? -1 : i, a === 'balance' ? 6 : qty);
              if (error) {
                  toast(error);
                  return;
              }
              toast((me().queue.length - count) + ' 支部队已排入训练');
              sound('train', a === 'balance' ? -1 : i);
              if (lesson()) {
                  guide = 2;
                  panel = '';
                  save();
                  drawUI();
                  return;
              }
              save();
              break;
          }
          case 'ops':
              ops(i, undefined, panel === 'district' ? region : -1);
              return;
          case 'backPlan':
              if (chart.draft[0])
                  ops(focus, chart.draft[0]);
              else
                  open('targets');
              return;
          case 'cancelPlan':
              chart.draft = [];
              follow = false;
              chart.nation(sel);
              break;
          case 'plan':
              if (((_k = g.guard) === null || _k === void 0 ? void 0 : _k.homeOnly) && i !== 3)
                  return;
              plan = i;
              if (!war(focus)) {
                  chart.draft = previewNow();
                  focusBattle();
              }
              break;
          case 'priority':
              me().priority = me().priority === focus ? -1 : focus;
              refreshFronts(world, g);
              save();
              break;
          case 'withdraw': {
              if (withdraw(g, focus)) {
                  refreshFronts(world, g);
                  follow = false;
                  focus = -1;
                  sound('retreat');
                  save();
                  open('targets');
                  chart.nation(sel);
                  toast('已撤军，双方休整 30 日');
              }
              return;
          }
          case 'commit': {
              const err = checkTasks(world, g, focus, proposed);
              if (err) {
                  toast(err);
                  return;
              }
              if (war(focus)) {
                  setPlan(g, focus, plan);
                  assignOrder(g, focus, proposed);
                  refreshFronts(world, g);
              }
              else {
                  const error = declareWar(world, g, focus, plan, proposed);
                  if (error) {
                      toast(error);
                      return;
                  }
              }
              dirtyCommand = false;
              chart.start = chart.visualTime;
              follow = true;
              guide = lesson() ? 3 : 4;
              paused = false;
              chart.draft = [];
              sound(plan === 3 ? 'retreat' : 'battle', frontUnit(myBattles().find(b => enemy(b) === focus)));
              save();
              open('');
              focusBattle();
              toast(plans[plan] + '　·　' + frontStatus(g, war(focus), frontOf(focus)));
              return;
          }
          case 'locate': {
              const b = (_l = chart.draft[0]) !== null && _l !== void 0 ? _l : myBattles().find(q => enemy(q) === focus);
              if (!b)
                  return;
              if (war(focus)) {
                  follow = true;
                  open('');
                  chart.battle(b);
              }
              else {
                  chart.battle(b);
                  if (!wide) {
                      panel = '';
                      drawUI();
                      toast('虚线为推进计划，尚未宣战');
                  }
              }
              return;
          }
          case 'track':
              follow = !follow;
              if (follow)
                  focusBattle();
              break;
          case 'jump': {
              const c = world.cells[i];
              follow = false;
              open('');
              chart.move(c.x, c.y, 1.8);
              return;
          }
          case 'exit':
              save();
              resetGod();
              notice.className = '';
              chart.inspectedCell = region = -1;
              chart.inspecting = undefined;
              g = null;
              chart.g = null;
              chart.draft = [];
              chart.pick = true;
              chart.dirty = true;
              follow = false;
              manual = false;
              focus = -1;
              panel = '';
              drawUI();
              layout();
              return;
          case 'replay':
              replaying = true;
              follow = false;
              panel = '';
              animStart = performance.now();
              replayIndex = -1;
              chart.frozen = g.history[0].owner;
              chart.frozenLords = g.history[0].lords || [];
              drawUI();
              layout();
              chart.global();
              return;
          case 'finish':
              replaying = false;
              chart.frozen = null;
              chart.frozenLords = [];
              chart.dirty = true;
              open('over');
              return;
      }
      drawUI();
  }
  // Do not replace an active control between pointerdown and click at 4×.
  // A touch on the canvas opens a sheet at pointerup. A subsequent synthetic
  // click can be retargeted to a newly mounted button under that same finger.
  let fromMap = false;
  // A touchscreen can suppress the click immediately after a drag. Commit
  // editor buttons on pointerup, then absorb the compatibility click.
  let editorTouch = -1;
  document.addEventListener('pointerdown', e => {
      fromMap = e.target === chart.base;
      editorTouch = -1;
      if (editing() && e.pointerType === 'touch' && e.target.closest('button[data-act]'))
          editorTouch = e.pointerId;
  }, true);
  ui.addEventListener('pointerup', e => {
      if (!editing() || e.pointerId !== editorTouch)
          return;
      const button = e.target.closest('button[data-act]');
      if (!button || button.disabled || !button.contains(document.elementFromPoint(e.clientX, e.clientY)))
          return;
      fromMap = true;
      action(button.dataset.act);
  });
  document.addEventListener('click', e => {
      if (fromMap && e.detail > 0) {
          fromMap = false;
          if (e.target !== chart.base) {
              e.preventDefault();
              e.stopImmediatePropagation();
          }
      }
  }, true);
  const pressing = new Set();
  let repaintDue = false;
  ui.addEventListener('pointerdown', e => pressing.add(e.pointerId));
  function released(e) {
      if (!pressing.delete(e.pointerId))
          return;
      if (repaintDue)
          window.setTimeout(() => { if (repaintDue && !pressing.size) {
              repaintDue = false;
              drawUI();
          } }, 60);
  }
  window.addEventListener('pointerup', released);
  window.addEventListener('pointercancel', released);
  window.addEventListener('blur', () => pressing.clear());
  ui.oninput = e => {
      const el = e.target, id = el.dataset.mix;
      if (el.dataset.field !== undefined && panel === 'divine') {
          fields[Number(el.dataset.field)] = el.valueAsNumber;
          return;
      }
      if (el.dataset.unit !== undefined && panel === 'guard') {
          guardEdit(Number(el.dataset.unit), Number(el.value));
          return;
      }
      if (id !== 'music' && id !== 'fx')
          return;
      changeSound(id, Number(el.value));
      if (el.nextElementSibling)
          el.nextElementSibling.textContent = el.value + '%';
      const sw = $('.master .switch');
      if (sw)
          sw.classList.toggle('enabled', audible());
  };
  ui.onchange = e => {
      const target = e.target;
      if (target.dataset.unit !== undefined && panel === 'guard') {
          guardEdit(Number(target.dataset.unit), Number(target.value));
          // Blur may occur between a tap and its compatibility click. Keep the
          // button alive until that click was handled, including touch keyboards.
          window.setTimeout(() => {
              var _a;
              if (!target.isConnected || panel !== 'guard')
                  return;
              if (pressing.size)
                  repaintDue = true;
              else if (!((_a = document.activeElement) === null || _a === void 0 ? void 0 : _a.hasAttribute('data-unit')))
                  drawUI();
          }, 350);
          return;
      }
      const id = target.dataset.mix;
      if (id === 'fx')
          sound('ok');
      if (id === 'music' || id === 'fx')
          drawUI();
  };
  ui.onclick = e => {
      const t = e.target;
      const btnEl = t.closest('button[data-act]');
      if (btnEl && !btnEl.disabled)
          action(btnEl.dataset.act);
      else if (t.classList.contains('overlay') && t.dataset.act)
          action(t.dataset.act);
  };
  chart.onPick = (i, b, cell) => {
      if (replaying || (g === null || g === void 0 ? void 0 : g.end) || ruling() || modals.includes(panel) || editing())
          return;
      unlock();
      if (!g) {
          pick(i);
          return;
      }
      if (b) {
          if (!chart.draft.includes(b)) {
              const w = war(i);
              if (!w)
                  return;
              if (panel !== 'ops' || focus !== i) {
                  plan = w.a === g.player ? w.planA : w.planB;
                  resetProposed(i);
              }
              chart.draft = [];
          }
          inspect(b);
          return;
      }
      follow = false;
      if (cell != null && world.cells[cell].home !== i) {
          region = cell;
          chart.inspectedCell = cell;
          chart.dirty = true;
          open('district');
          $('.scroll').scrollTop = 0;
          return;
      }
      ops(i, undefined, cell);
      $('.scroll').scrollTop = 0;
  };
  chart.onMove = () => { manual = true; if (follow) {
      follow = false;
      drawUI();
  } };
  document.addEventListener('visibilitychange', () => {
      if (document.hidden && panel === 'support') {
          requested++;
          gate = { ok: false, message: '返回后请重新检测四项状态。' };
          drawUI();
      }
      if (document.hidden && g) {
          paused = true;
          save();
          drawUI();
      }
      else if (!document.hidden) {
          chart.invalidate();
          layout();
      }
      last = performance.now();
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('keydown', e => {
      var _a, _b;
      if (((_a = e.target) === null || _a === void 0 ? void 0 : _a.tagName) === 'INPUT') {
          if (e.key === 'Enter' || e.key === 'Escape')
              e.target.blur();
          return;
      }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey)
          return;
      if (e.key === 'Escape' && replaying) {
          action('finish');
          return;
      }
      if (e.key === 'Escape' && panel) {
          closePanel();
          return;
      }
      if (replaying || (g === null || g === void 0 ? void 0 : g.end) || modals.includes(panel) || e.target instanceof HTMLInputElement)
          return;
      if (e.code === 'Space' && g && !freeze() && !((_b = e.target) === null || _b === void 0 ? void 0 : _b.matches('button:focus-visible'))) {
          e.preventDefault();
          action('pause');
      }
      if (['+', '='].includes(e.key))
          action('in');
      if (e.key === '-')
          action('out');
      if (!g && !panel && e.key === 'ArrowRight')
          pick(sel + 1);
      if (!g && !panel && e.key === 'ArrowLeft')
          pick(sel - 1);
  });
  function advance() {
      var _a, _b, _c, _d, _e, _f;
      if (!g)
          return;
      const research = current(me(), g.day);
      const previousTier = g.sprint ? tier(held(g)) : 0;
      const prior = myWars(), first = g.log[0], prev = (_b = ((_a = myBattles().find(b => enemy(b) === focus)) !== null && _a !== void 0 ? _a : myBattles()[0])) === null || _b === void 0 ? void 0 : _b.to;
      tick(world, g);
      const sortie = me().sortie || ((_c = g.countries.find(c => { var _a; return ((_a = c.sortie) === null || _a === void 0 ? void 0 : _a.target) === g.player; })) === null || _c === void 0 ? void 0 : _c.sortie);
      if (sortie)
          sound('airstrike', sortie.hits);
      chart.dirty = true;
      if (g.watching) {
          if (g.end) {
              paused = true;
              drawUI();
          }
          else
              updateObserver();
          return;
      }
      if (!g.end && !g.delegated && research && !current(me(), g.day))
          g.policyNotice = research.id;
      if (!g.end && !g.delegated && g.hegemony != null && (!g.continued || g.lastChoice) && empire(g)) {
          save();
          open('hegemony');
          return;
      }
      if (g.delegated && !g.end) {
          checkEvent(world, g);
          decideAutomatically();
          updateObserver();
          return;
      }
      const next = myWars();
      if (!prior.length && next.length) {
          guide = 4;
          if (panel !== 'ops') {
              focus = next[0];
              follow = true;
          }
          toast(nf(next[0]) + ' 向我方宣战');
      }
      if (!g.end && prior.length > next.length && !next.length) {
          guide = 4;
          follow = false;
          toast('战线结束 · 可在作战面板选择下一目标');
          if (!manual)
              chart.nation(g.player);
      }
      if (prior.length !== next.length && !g.end)
          save();
      if (g.log[0] !== first && ((_d = g.log[0]) === null || _d === void 0 ? void 0 : _d.cell) != null) {
          const entry = g.log[0];
          if (world.cells[entry.cell].capital && !panel && prior.length === next.length)
              toast(entry.text);
          if (!g.end && (myBattles().length || world.cells[entry.cell].capital))
              sound(world.cells[entry.cell].capital && g.owner[entry.cell] === g.player ? 'capture' : 'news');
      }
      if (g.sprint && !g.end && tier(held(g)) > previousTier)
          toast('达到' + ['', '铜章', '银章', '金章'][tier(held(g))] + '线 · 守到第 100 日');
      if (g.end && g.sprint) {
          best = Math.max(best, bestScore());
          newBest = held(g) > best;
          if (newBest) {
              best = held(g);
              try {
                  localStorage.setItem(bestKey, String(best));
              }
              catch { }
          }
      }
      if (g.end) {
          clearTimeout(toastTimer);
          notice.className = '';
          notice.textContent = '';
          guide = 4;
          save();
          sound(g.end === 'loss' ? 'loss' : g.end === 'timeout' && !(g.sprint && tier(held(g))) ? 'news' : 'victory');
          follow = false;
          chart.draft = [];
          panel = 'over';
          paused = true;
          drawUI();
          return;
      }
      if ((panel === 'ops' || panel === 'intel') && prior.includes(focus) && !next.includes(focus)) {
          follow = false;
          open('targets');
      }
      if (panel === 'ops' || panel === 'intel') {
          if (!dirtyCommand && war(focus))
              resetProposed(focus);
          chart.draft = war(focus) ? [] : previewNow();
      }
      if (panel === 'intel') {
          const next = selectedEngagement();
          if (!next) {
              open('targets');
          }
          else if (next.from !== (observed === null || observed === void 0 ? void 0 : observed.from) || next.to !== (observed === null || observed === void 0 ? void 0 : observed.to) || next.slot !== (observed === null || observed === void 0 ? void 0 : observed.slot)) {
              observed = next;
              chart.sector(next);
          }
      }
      checkEvent(world, g);
      if (pendingEvent(g)) {
          dispatchFrom = panel === 'intel' ? 'ops' : panel;
          elapsed = 0;
          save();
          open('dispatchBox');
          reportCue();
          return;
      }
      if (g.policyNotice != null) {
          showCompletion();
          return;
      }
      if (chart.draft.length && war(focus))
          chart.draft = [];
      if (!panel && chart.draft.length)
          chart.draft = previewNow();
      if (panel !== 'intel' && follow && prev !== ((_f = ((_e = myBattles().find(b => enemy(b) === focus)) !== null && _e !== void 0 ? _e : myBattles()[0])) === null || _f === void 0 ? void 0 : _f.to))
          focusBattle();
      if (pressing.size)
          repaintDue = true;
      else if (panel || lesson() || guide === 3 || !$('.day b'))
          drawUI();
      else
          hudDue = true;
  }
  function updateObserver() {
      if (pressing.size)
          repaintDue = true;
      else if (panel || !$('.watchBar'))
          drawUI();
      else
          hudDue = true;
  }
  const hudSignatures = new WeakMap();
  let hudDue = false, blocked = false;
  function updateHud() {
      hudDue = false;
      if (!g || panel || replaying || pressing.size || !$('.day b'))
          return;
      const day = $('.day b');
      day.textContent = String(g.day);
      $('.day small').textContent = '第' + yearOf(g) + '年 · ' + g.weather;
      const values = gameStats(g.player);
      document.querySelectorAll('.bar .metric b').forEach((e, i) => {
          if (e.textContent !== String(values[i]))
              e.textContent = String(values[i]);
      });
      if (ruling()) {
          $('.watchBar small').textContent = g.countries.filter(c => c.alive).length + ' 国存续　' + g.wars.length + ' 条战线';
          const label = $('.objective .rankLaunch').lastChild;
          if ((label === null || label === void 0 ? void 0 : label.nodeType) === Node.TEXT_NODE)
              label.textContent = '世界排名 · 第 ' + g.day + ' 日';
          syncAudio();
          return;
      }
      for (const [selector, next] of [['.objective', status()], ['.directive', directive()], ['nav', nav()]]) {
          const node = $(selector);
          if (!node) {
              drawUI();
              return;
          }
          if (hudSignatures.get(node) !== next) {
              node.outerHTML = next;
              const replacement = $(selector);
              if (replacement)
                  hudSignatures.set(replacement, next);
          }
      }
      syncAudio();
  }
  const lost = new Set();
  function interrupted() {
      var _a;
      if (blocked)
          return;
      blocked = true;
      paused = true;
      pressing.clear();
      if (firstFrame)
          (_a = document.getElementById('intro')) === null || _a === void 0 ? void 0 : _a.remove();
      if (g)
          save();
      const box = document.createElement('div');
      box.className = 'recovery';
      box.innerHTML = '<b>画面已暂停</b><p>地图显示中断，请恢复后继续推演。</p><button class="primary">重新绘制地图</button><button class="secondary">重新加载页面</button>';
      app.append(box);
      box.querySelector('button').onclick = () => {
          var _a;
          if (lost.size) {
              toast('画布暂未恢复');
              return;
          }
          try {
              chart.quality = 0;
              chart.invalidate();
              layout();
              drawUI();
              chart.draw(performance.now());
              if (firstFrame && ready$1()) {
                  firstFrame = false;
                  (_a = document.getElementById('intro')) === null || _a === void 0 ? void 0 : _a.remove();
              }
              blocked = false;
              box.remove();
          }
          catch {
              box.querySelector('p').textContent = '重新绘制失败。请重新加载页面或用浏览器打开。';
          }
      };
      box.querySelectorAll('button')[1].onclick = () => location.reload();
  }
  for (const surface of [chart.base, chart.fx]) {
      surface.addEventListener('contextlost', e => { e.preventDefault(); lost.add(surface); interrupted(); });
      surface.addEventListener('contextrestored', () => { lost.delete(surface); chart.invalidate(); });
  }
  function loop(now) {
      var _a;
      requestAnimationFrame(loop);
      if (blocked)
          return;
      const start = performance.now();
      const dt = Math.max(0, Math.min(500, now - last));
      last = now;
      if (g) {
          if (replaying) {
              const index = Math.min(g.history.length - 1, Math.max(0, Math.floor((now - animStart) / 10000 * g.history.length)));
              if (index !== replayIndex) {
                  replayIndex = index;
                  chart.frozen = g.history[index].owner;
                  chart.frozenLords = g.history[index].lords || [];
                  chart.dirty = true;
                  $('#replayday').textContent = '第 ' + g.history[index].day + ' 日';
              }
              if (now - animStart > 10500)
                  action('finish');
          }
          else if (!paused && !g.end && !document.hidden && !freeze()) {
              elapsed += dt * speed;
              for (let n = 0; n < 4 && elapsed >= 2000 && !paused && !g.end && !freeze(); n++) {
                  elapsed -= 2000;
                  advance();
              }
              if (now - prevSave >= 15000)
                  save();
          }
      }
      chart.motion = !paused && !document.hidden && !freeze();
      if (hudDue)
          updateHud();
      const interval = chart.pick ? 42 : chart.quality === 0 ? 48 : chart.quality === 1 ? 32 : 22;
      const animate = chart.quality !== 0 && (chart.pick || chart.motion && !!(g === null || g === void 0 ? void 0 : g.battles.length) || chart.draft.length);
      if (!document.hidden && (!chart.lastFrame || chart.quality !== 0 || now - chart.lastFrame >= 32) && (chart.dirty || chart.target || animate && now - chart.lastFrame >= interval)) {
          try {
              if (chart.width < 2 || chart.height < 2) {
                  layout();
                  return;
              }
              chart.draw(now);
              if (firstFrame && ready$1()) {
                  firstFrame = false;
                  (_a = document.getElementById('intro')) === null || _a === void 0 ? void 0 : _a.remove();
              }
          }
          catch {
              if (chart.quality && !lost.size) {
                  chart.quality = 0;
                  chart.invalidate();
                  layout();
              }
              else
                  interrupted();
          }
      }
      sample(dt, performance.now() - start);
  }
  connect(() => {
      var _a;
      if (loaded) {
          if ((panel === 'names' || panel === 'divine') && ((_a = document.activeElement) === null || _a === void 0 ? void 0 : _a.matches('#unitName,[data-field]'))) {
              layout();
              document.activeElement.scrollIntoView({ block: 'nearest' });
              return;
          }
          drawUI();
          layout();
      }
  });
  drawUI();
  loaded = true;
  layout();
  requestAnimationFrame(loop);

})();
