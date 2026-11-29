/* iPadOS · 设置：侧边栏 + 详情（窄时导航栈）；所有开关直接读写 sys.get/set 并立即生效 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const sf = (n, s, c, w) => NS.sf(n, { size: s || 20, color: c, weight: w });
  const BG = { gray: '#8e8e93', blue: '#007aff', green: '#34c759', red: '#ff3b30', orange: '#ff9500', purple: '#af52de', indigo: '#5856d6', pink: '#ff2d55', teal: '#30b0c7', yellow: '#ffcc00' };

  NS.defineApp({
    id: 'settings', name: '设置', category: '实用工具', statusBar: 'auto', bg: 'var(--ipados-gbg)',
    render(view, api) {
      const sys = api.sys, ui = api.ui;
      const S = k => sys.get(k), set = (k, v) => sys.set(k, v);
      view.innerHTML = '<div class="st-root"></div>';
      const root = U.q('.st-root', view);
      const cols = ui.columns(root, [{ id: 'side', width: 330 }, { id: 'main' }], { compactAt: 640, minMain: 360 });
      let curId = null, query = '';
      const PAGES = {}, ORDER = [];
      const reg = (id, title, ic, keys, render) => { PAGES[id] = { id, title, ic, keys: keys || '', render }; };
      let detail = null, sideNav = null, sidePage = null;

      /* ---------- 通用小工具 ---------- */
      const group = g => ui.group(g);
      const list = (el, groups) => ui.list(el, groups.filter(Boolean));
      const sw = (title, key, extra) => Object.assign({ title, toggle: { on: !!S(key), onChange: v => set(key, v) } }, extra || {});
      const push = (title, render, o) => detail.push(Object.assign({ title, bg: 'grouped', render }, o || {}));
      const plainSlider = (val, onInput, left, right) => ({ cls: 'st-slider-row', mount(rowEl) { const s = ui.slider({ value: val, onInput, onChange: onInput, left, right }); U.q('.row-main', rowEl).innerHTML = ''; U.q('.row-main', rowEl).appendChild(s.el); U.q('.row-main', rowEl).style.padding = '10px 16px 10px 0'; U.q('.row-main', rowEl).style.flex = '1'; s.el.style.flex = '1'; } , title: ' ' });
      const choice = (title, key, opts, footer, onPick) => push(title, (el, pg) => {
        list(el, [{ footer, rows: opts.map(o => ({ title: o[1], subtitle: o[2], check: S(key) === o[0], onTap() { set(key, o[0]); onPick && onPick(o[0]); pg.refresh(); } })) }]);
      });
      const askText = (title, message, value, cb, type) => api.alert({ title, message, input: { value: value || '', type: type || 'text' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => cb((v || '').trim()) }] });
      const info = (title, value) => ({ title, value: String(value) });
      const onOff = v => v ? '开启' : '关闭';

      /* ---------- 侧边栏目录 ---------- */
      const SIDE = [
        ['account'],
        ['airplane', 'wifi', 'bt'],
        ['notif', 'sound', 'focus'],
        ['general', 'cc', 'display', 'homescreen', 'access', 'wallpaper', 'siri'],
        ['passcode', 'battery', 'privacy'],
        ['multitask']
      ];
      const sideValue = id => {
        if (id === 'wifi') return S('airplane') || !S('wifi') ? '关闭' : (S('wifiName') || '未连接');
        if (id === 'bt') return S('airplane') || !S('bt') ? '关闭' : '开启';
        if (id === 'focus') return S('focus') ? '勿扰模式' : '';
        if (id === 'passcode') return S('passcode') ? '开启' : '关闭';
        return '';
      };
      function renderSide(el) {
        const q = query.toLowerCase();
        const groups = [];
        SIDE.forEach((ids, gi) => {
          const rows = [];
          ids.forEach(id => {
            if (id === 'account') return;
            if (id === 'airplane') {
              if (q && '飞行模式 airplane'.indexOf(q) < 0) return;
              rows.push({ title: '飞行模式', icon: { sf: 'airplane', bg: BG.orange }, toggle: { on: !!S('airplane'), onChange: v => { set('airplane', v); sys.toast(v ? '飞行模式已打开' : '飞行模式已关闭', { icon: 'airplane' }); refreshSide(); refreshDetail(); } } });
              return;
            }
            const p = PAGES[id];
            if (!p || (q && (p.title + ' ' + p.keys).toLowerCase().indexOf(q) < 0)) return;
            rows.push({ id, title: p.title, value: sideValue(id), icon: { sf: p.ic[0], bg: p.ic[1] }, chevron: true, cls: 'st-side' + (id === curId && !cols.isCompact() ? ' st-sel' : ''), onTap: () => select(id) });
          });
          if (rows.length) groups.push({ rows });
        });
        if (!q) {
          const nm = S('userName') || '用户';
          const card = group({ rows: [{ cls: 'st-user', html: '', title: nm, subtitle: 'Apple ID、iCloud 与更多', chevron: true, onTap: () => select('account'), mount(rowEl) { const ic = U.h('<span class="st-avatar">' + NS.avatarHTML(nm, 56) + '</span>'); rowEl.insertBefore(ic, rowEl.firstChild); } }] });
          el.appendChild(card);
          if (curId === 'account' && !cols.isCompact()) card.classList.add('st-sel');
        }
        list(el, groups);
        if (q && !groups.length) el.insertAdjacentHTML('beforeend', ui.empty('magnifyingglass', '无结果', '没有找到「' + query + '」相关的设置'));
      }
      function refreshSide() { if (sidePage) sidePage.refresh(); }
      function refreshDetail() { if (detail && detail.top && detail.top.refresh) detail.top.refresh(); }

      /* ---------- 选中 / 导航 ---------- */
      function select(id, anim) {
        const p = PAGES[id]; if (!p) return;
        curId = id;
        detail.replaceRoot({ title: p.title, bg: 'grouped', render: (el, pg) => p.render(el, pg) });
        detail.rootBack = cols.backBtn('main', '设置');
        detail.refreshLeft();
        cols.show('main', anim);
        refreshSide();
      }
      sideNav = ui.nav(cols.col('side'), { title: '设置', large: true, bg: 'grouped', search: { placeholder: '搜索', onInput: v => { query = (v || '').trim(); refreshSide(); }, onCancel: () => { query = ''; refreshSide(); } }, render(el, pg) { sidePage = pg; renderSide(el); } });
      detail = ui.nav(cols.col('main'), null);
      cols.on(() => { detail.rootBack = cols.backBtn('main', '设置'); detail.refreshLeft(); refreshSide(); });
      api.on('settings', ch => { refreshSide(); if (ch && ('dark' in ch || 'wifiName' in ch || 'userName' in ch)) { /* 详情页按需刷新 */ } });
      /* ================= 账户 ================= */
      reg('account', 'Apple ID', ['person-fill', BG.blue], '账户 姓名 icloud', (el, pg) => {
        const nm = S('userName');
        el.insertAdjacentHTML('beforeend', '<div class="st-hero"><span>' + NS.avatarHTML(nm, 96) + '</span><b>' + U.esc(nm) + '</b><small>' + U.esc(S('appleId')) + '</small></div>');
        list(el, [
          { rows: [
            { title: '姓名', value: nm, chevron: true, onTap: () => askText('修改姓名', '这个名字会显示在设置、锁屏和联系人卡片上。', nm, v => { if (!v) return; set('userName', v); pg.refresh(); }) },
            { title: 'Apple ID', value: S('appleId'), chevron: true, onTap: () => askText('修改 Apple ID', '请输入新的电子邮件地址。', S('appleId'), v => { if (!/^\S+@\S+\.\S+$/.test(v)) return api.toast('邮箱格式不正确', { icon: 'exclamation-circle-fill' }); set('appleId', v); pg.refresh(); }) },
            { title: '设备名称', value: S('deviceName'), chevron: true, onTap: () => askText('设备名称', '', S('deviceName'), v => { if (!v) return; set('deviceName', v); pg.refresh(); }) }
          ] },
          { header: '此设备', rows: [
            { title: S('deviceName'), subtitle: 'iPad Air（BiliBiliOS）', icon: { sf: 'apps-iphone', bg: BG.gray }, chevron: true, onTap: () => push('关于本机', (e2, p2) => PAGES.general.about(e2, p2)) }
          ] }
        ]);
      });

      /* ================= Wi-Fi ================= */
      const NETS = [
        { n: 'BiliBiliOS-5G', pw: '', lock: true }, { n: 'Home-2.4G', pw: 'bilibili123', lock: true },
        { n: '咖啡馆 Free WiFi', pw: '', lock: false }, { n: 'ChinaNet-8F3A', pw: '12345678', lock: true },
        { n: 'Xiaomi_5G', pw: 'xiaomi888', lock: true }, { n: 'TP-LINK_A7C2', pw: 'tplink2024', lock: true }
      ];
      const known = () => api.store.get('wifiKnown', ['BiliBiliOS-5G']);
      const sigHTML = n => (n.lock ? sf('lock-fill', 14, 'var(--ipados-label2)') : '') + '<span class="st-sig">' + sf('wifi', 20, 'var(--ipados-label)') + '</span>';
      function joinNet(net, pg) {
        const fin = () => { const k = known(); if (k.indexOf(net.n) < 0) { k.push(net.n); api.store.set('wifiKnown', k); } set('wifiName', net.n); sys.toast('已连接「' + net.n + '」', { icon: 'wifi' }); pg.refresh(); };
        if (!net.pw || known().indexOf(net.n) >= 0) return fin();
        api.alert({ title: '输入「' + net.n + '」的密码', message: '（演示网络，密码：' + net.pw + '）', input: { placeholder: '密码', type: 'password' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '加入', onTap: v => { if (v === net.pw) fin(); else api.alert({ title: '无法加入网络', message: '密码不正确，请重试。', buttons: [{ text: '好' }] }); } }] });
      }
      reg('wifi', 'Wi-Fi', ['wifi', BG.blue], '无线 网络', (el, pg) => {
        const on = S('wifi') && !S('airplane');
        const gs = [{ rows: [{ title: 'Wi-Fi', toggle: { on, onChange: v => { if (v && S('airplane')) set('airplane', false); set('wifi', v); pg.refresh(); } } }], footer: S('airplane') ? '飞行模式已打开，打开 Wi-Fi 会同时关闭飞行模式。' : '' }];
        if (on) {
          const cur = NETS.find(n => n.n === S('wifiName'));
          if (cur) gs.push({ header: '已连接', rows: [{ title: cur.n, icon: { html: sf('checkmark', 18, 'var(--ipados-tint)', 2.6) }, html: sigHTML(cur), info: () => api.alert({ title: cur.n, message: '已连接到该网络。', buttons: [{ text: '取消', style: 'cancel' }, { text: '断开连接', onTap: () => { set('wifiName', ''); pg.refresh(); } }, { text: '忽略此网络', style: 'destructive', onTap: () => { api.store.set('wifiKnown', known().filter(x => x !== cur.n)); set('wifiName', ''); pg.refresh(); } }] }) }] });
          gs.push({ header: '我的网络与其他网络', rows: NETS.filter(n => !cur || n.n !== cur.n).map(n => ({ title: n.n, subtitle: known().indexOf(n.n) >= 0 ? '已知网络' : '', html: sigHTML(n), onTap: () => joinNet(n, pg) })) });
          gs.push({ rows: [{ title: '其他…', onTap: () => api.alert({ title: '加入其他网络', message: '输入网络名称', input: { placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '加入', onTap: v => { v = (v || '').trim(); if (!v) return; api.alert({ title: '无法加入「' + v + '」', message: '找不到这个网络，请检查名称后重试。', buttons: [{ text: '好' }] }); } }] }) }] });
        }
        list(el, gs);
      });

      /* ================= 蓝牙 ================= */
      const BTD = [
        { id: 'buds', n: 'BiliBiliOS Buds', ic: 'music-note', t: '耳机' }, { id: 'pencil', n: 'BiliBiliOS Pencil', ic: 'pencil-tip-circle', t: '触控笔' },
        { id: 'kb', n: '无线键盘', ic: 'keyboard', t: '键盘' }, { id: 'spk', n: '客厅音箱', ic: 'speaker-wave-fill', t: '扬声器' },
        { id: 'watch', n: '运动手表', ic: 'clock', t: '手表' }
      ];
      reg('bt', '蓝牙', ['bluetooth', BG.blue], '耳机 设备 bluetooth', (el, pg) => {
        const on = S('bt') && !S('airplane');
        const conn = api.store.get('btConn', { buds: true });
        const gone = api.store.get('btGone', []);
        const gs = [{ rows: [{ title: '蓝牙', toggle: { on, onChange: v => { if (v && S('airplane')) set('airplane', false); set('bt', v); pg.refresh(); } } }], footer: on ? '此 iPad 现在可被发现，名称为「' + S('deviceName') + '」。' : '' }];
        if (on) {
          const toggleDev = d => { conn[d.id] = !conn[d.id]; api.store.set('btConn', conn); sys.toast(conn[d.id] ? '已连接「' + d.n + '」' : '已断开「' + d.n + '」', { icon: 'bluetooth' }); pg.refresh(); };
          gs.push({ header: '我的设备', rows: BTD.filter(d => gone.indexOf(d.id) < 0).map(d => ({ title: d.n, icon: { sf: d.ic, bg: BG.gray }, value: conn[d.id] ? '已连接' : '未连接', onTap: () => toggleDev(d),
            info: () => api.alert({ title: d.n, message: d.t + ' · ' + (conn[d.id] ? '已连接' : '未连接'), buttons: [{ text: '取消', style: 'cancel' }, { text: conn[d.id] ? '断开连接' : '连接', onTap: () => toggleDev(d) }, { text: '忽略此设备', style: 'destructive', onTap: () => { delete conn[d.id]; api.store.set('btConn', conn); api.store.set('btGone', gone.concat(d.id)); pg.refresh(); } }] }) })) });
          const others = BTD.filter(d => gone.indexOf(d.id) >= 0);
          if (others.length) gs.push({ header: '其他设备', rows: others.map(d => ({ title: d.n, icon: { sf: d.ic, bg: BG.gray }, value: '点按以配对', onTap: () => { api.store.set('btGone', gone.filter(x => x !== d.id)); sys.toast('已配对「' + d.n + '」', { icon: 'bluetooth' }); pg.refresh(); } })) });
        }
        list(el, gs);
      });

      /* ================= 通知 ================= */
      reg('notif', '通知', ['bell', BG.red], '提醒 横幅 预览', (el, pg) => {
        const off = S('notifOff') || {};
        const apps = NS.apps.filter(a => a.id !== 'settings');
        list(el, [
          { rows: [{ title: '显示预览', value: ({ always: '始终', unlocked: '解锁时', never: '从不' })[S('notifPreview')], chevron: true, onTap: () => choice('显示预览', 'notifPreview', [['always', '始终'], ['unlocked', '解锁时'], ['never', '从不']], '决定锁屏通知里是否显示内容。') }] },
          { rows: [{ title: '清除所有通知', danger: true, subtitle: sys.notifs.list.length + ' 条通知', onTap: () => { sys.notifs.clear(); api.toast('已清除所有通知', { icon: 'checkmark-circle-fill' }); pg.refresh(); } }] },
          { header: '通知样式', footer: '关闭某个 App 后，它的现有通知与角标会被清除。', rows: apps.map(a => ({ title: a.name, icon: { app: a.icon || a.id }, toggle: { on: !off[a.id], onChange: v => { const o = Object.assign({}, S('notifOff') || {}); if (v) delete o[a.id]; else { o[a.id] = 1; sys.notifs.list.filter(n => n.app === a.id).forEach(n => sys.notifs.remove(n.id)); sys.setBadge && sys.setBadge(a.id, 0); } set('notifOff', o); } } })) }
        ]);
      });
      /* 自定义内容块（放进分组卡片里） */
      const box = (inner, header, footer, cls) => { const g = U.h('<div class="pd-group ' + (cls || '') + '">' + (header ? '<div class="grp-head">' + U.esc(header) + '</div>' : '') + '<div class="grp-body st-box"></div>' + (footer ? '<div class="grp-foot">' + U.esc(footer) + '</div>' : '') + '</div>'); const b = U.q('.st-box', g); typeof inner === 'string' ? b.innerHTML = inner : b.appendChild(inner); return g; };
      // 音量/亮度：拖动中 setLive（不写存储、不触发整页刷新），松手 commit 一次
      const sliderBox = (header, val, onInput, left, right, footer) => { const s = ui.slider({ value: val, onInput, onChange: v => { onInput(v); sys.commit(); }, left, right }); return box(s.el, header, footer, 'st-sl'); };

      /* ================= 声音与触感 ================= */
      reg('sound', '声音', ['speaker-wave-fill', BG.pink], '音量 静音 按键音 铃声', (el, pg) => {
        el.appendChild(sliderBox('铃声和提醒', S('volume'), v => sys.setLive('volume', v), 'speaker-fill', 'speaker-wave-fill', '也可以用 iPad 侧面的音量键调节。'));
        list(el, [
          { rows: [sw('静音模式', 'silent'), sw('按键音', 'keyClicks')] },
          { header: '试听', rows: [
            { title: '通知提示音', onTap: () => { sys.beep('notify'); } },
            { title: '点按音', onTap: () => { sys.beep('click'); } },
            { title: '锁定音', onTap: () => { sys.beep('lock'); } }
          ], footer: '静音模式下不会播放声音。' }
        ]);
      });

      /* ================= 专注模式 ================= */
      reg('focus', '专注模式', ['moon-fill', BG.indigo], '勿扰 睡眠', (el, pg) => {
        list(el, [
          { rows: [sw('勿扰模式', 'focus', { icon: { sf: 'moon-fill', bg: BG.indigo }, toggle: { on: !!S('focus'), onChange: v => { set('focus', v); sys.toast(v ? '勿扰模式已打开' : '勿扰模式已关闭', { icon: 'moon-fill' }); pg.refresh(); } } })], footer: '打开后，新通知不会弹出横幅，状态栏会显示月亮图标；通知仍会保存在通知中心。' },
          S('focus') ? { header: '状态', rows: [{ title: '已静音通知', value: sys.notifs.list.length + ' 条' }, { title: '立即关闭', tint: true, onTap: () => { set('focus', false); pg.refresh(); } }] } : null
        ]);
      });

      /* ================= 显示与亮度 ================= */
      const LOCK_OPTS = [[30, '30 秒'], [60, '1 分钟'], [120, '2 分钟'], [300, '5 分钟'], [600, '10 分钟'], [900, '15 分钟'], [0, '永不']];
      const lockLabel = v => (LOCK_OPTS.find(o => o[0] === v) || [0, '5 分钟'])[1];
      reg('display', '显示与亮度', ['sun-max-fill', BG.blue], '外观 深色 亮度 夜览 文字 锁定', (el, pg) => {
        const mk = (dark, label) => '<button class="st-ap' + (!!S('dark') === dark ? ' on' : '') + '" data-d="' + (dark ? 1 : 0) + '"><span class="st-ap-pv ' + (dark ? 'd' : 'l') + '"><i></i><i></i><i></i></span><b>' + label + '</b><em>' + sf('checkmark-circle-fill', 22) + '</em></button>';
        const ap = box('<div class="st-ap-row">' + mk(false, '浅色') + mk(true, '深色') + '</div>', '外观', '');
        U.on(ap, 'click', '.st-ap', (e, b) => { if (S('autoDark')) set('autoDark', false); set('dark', b.getAttribute('data-d') === '1'); pg.refresh(); });
        el.appendChild(ap);
        list(el, [
          { rows: [sw('自动', 'autoDark', { toggle: { on: !!S('autoDark'), onChange: v => { set('autoDark', v); pg.refresh(); } } })], footer: S('autoDark') ? '日落后自动切换为深色外观，日出后恢复浅色。' : '' }
        ]);
        el.appendChild(sliderBox('亮度', S('brightness'), v => sys.setLive('brightness', Math.max(0.15, v)), 'sun-min-fill', 'sun-max-fill'));
        list(el, [
          { rows: [sw('原彩显示', 'trueTone')], footer: '根据环境光自动调整显示效果，使不同环境下的颜色看起来保持一致。' },
          { rows: [sw('夜览', 'nightShift')], footer: '在夜间将显示画面调为较暖的色调。' },
          { rows: [{ title: '自动锁定', value: lockLabel(S('autoLock')), chevron: true, onTap: () => choice('自动锁定', 'autoLock', LOCK_OPTS, '无操作一段时间后自动锁定 iPad。') }, sw('粗体文本', 'boldText')] }
        ]);
      });

      /* ================= 主屏幕与程序坞 ================= */
      reg('homescreen', '主屏幕与程序坞', ['square-grid-2x2-fill', BG.indigo], '图标 程序坞 大图标 资源库', (el, pg) => {
        list(el, [
          { header: '主屏幕', rows: [sw('更大的 App 图标', 'largeIcons')], footer: '关闭后主屏幕每页会排列更多、更小的图标。' },
          { header: '新下载的 App', rows: [['home', '添加到主屏幕'], ['library', '仅 App 资源库']].map(o => ({ title: o[1], check: (S('newApps') || 'home') === o[0], onTap: () => { set('newApps', o[0]); pg.refresh(); } })) },
          { header: '程序坞', rows: [sw('在程序坞中显示最近使用的 App', 'dockRecents')] },
          { rows: [{ title: '还原主屏幕布局', danger: true, onTap: () => api.alert({ title: '还原主屏幕布局？', message: '主屏幕将恢复为默认排列，你添加的文件夹和小组件会被移除。', buttons: [{ text: '取消', style: 'cancel' }, { text: '还原', style: 'destructive', onTap: () => { sys.home.resetData(); sys.toast('主屏幕已还原', { icon: 'checkmark-circle-fill' }); } }] }) }] }
        ]);
      });

      /* ================= 多任务与手势 ================= */
      reg('multitask', '多任务与手势', ['square-on-square', BG.indigo], '台前调度 分屏 侧拉 手势', (el, pg) => {
        const rows = [sw('允许多个 App', 'multitask', { toggle: { on: !!S('multitask'), onChange: v => { set('multitask', v); pg.refresh(); } } })];
        list(el, [
          { rows, footer: '打开后可使用分屏浏览和侧拉。关闭后每次只显示一个 App。' },
          { header: '台前调度', rows: [sw('台前调度', 'stage', { toggle: { on: !!S('stage'), onChange: v => { set('stage', v); pg.refresh(); } } })], footer: '台前调度会将 App 以可调整大小的窗口排列，当前窗口位于中间，最近使用的 App 在左侧。' },
          S('stage') ? { rows: [sw('在左侧显示最近使用的 App', 'stageRecents'), sw('在台前调度中显示程序坞', 'stageDock')] } : null
        ]);
      });

      /* ================= 辅助功能 ================= */
      reg('access', '辅助功能', ['accessibility', BG.blue], '粗体 动态效果 文字', (el, pg) => {
        list(el, [
          { header: '视觉', rows: [sw('粗体文本', 'boldText'), sw('减弱动态效果', 'reduceMotion')], footer: '减弱动态效果会关闭界面切换、App 打开等动画。' },
          { header: '交互', rows: [sw('按键音', 'keyClicks')] }
        ]);
      });
      /* ================= 通用 ================= */
      const GB = 1024 * 1024 * 1024, TOTAL = 256 * GB;
      const fmtB = b => b >= GB ? (b / GB).toFixed(b >= 10 * GB ? 1 : 2).replace(/\.0+$/, '') + ' GB' : b >= 1048576 ? Math.round(b / 1048576) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
      const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
      function storage() {
        let docs = 0; try { docs = sys.fs.usage('/') || 0; } catch (e) {}
        const photos = ((NS.photoLib && NS.photoLib.length) || 48) * 3.4 * 1048576;
        const apps = NS.apps.map(a => ({ a, b: (60 + hash(a.id) % 420) * 1048576 }));
        const appsB = apps.reduce((s, x) => s + x.b, 0);
        const sysB = 14.8 * GB, other = 6.3 * GB;
        const parts = [['iPadOS', sysB, '#8e8e93'], ['App', appsB, '#ff9500'], ['照片', photos, '#34c759'], ['文稿与数据', docs + 1.1 * GB, '#5ac8fa'], ['其他', other, '#c7c7cc']];
        const used = parts.reduce((s, p) => s + p[1], 0);
        return { parts, used, apps };
      }
      reg('general', '通用', ['gear', BG.gray], '关于 本机 更新 日期 时间 储存 空间 传输 还原 关机 24小时', (el, pg) => {
        list(el, [
          { rows: [
            { title: '关于本机', chevron: true, onTap: () => push('关于本机', (e, p) => PAGES.general.about(e, p)) },
            { title: '软件更新', chevron: true, onTap: () => push('软件更新', updatePage) }
          ] },
          { rows: [
            { title: 'iPad 储存空间', chevron: true, onTap: () => push('iPad 储存空间', storagePage) },
            { title: '日期与时间', chevron: true, onTap: () => push('日期与时间', timePage) }
          ] },
          { rows: [{ title: '传输或还原 iPad', chevron: true, onTap: () => push('传输或还原 iPad', resetPage) }] },
          { rows: [{ title: '关机', tint: true, onTap: askShutdown }] }
        ]);
      });
      function askShutdown() {
        api.alert({ title: '关机', message: '确定要关闭 iPad 吗？', buttons: [{ text: '取消', style: 'cancel' }, { text: '关机', style: 'destructive', onTap: () => sys.power.shutdown() }] });
      }
      PAGES.general.about = (el, pg) => {
        const st = storage();
        list(el, [
          { rows: [{ title: '名称', value: S('deviceName'), chevron: true, onTap: () => askText('名称', '', S('deviceName'), v => { if (v) { set('deviceName', v); pg.refresh(); } }) }] },
          { rows: [info('iPadOS 版本', '18.0 (BiliBiliOS)'), info('型号名称', 'iPad Air'), info('型号编号', 'MM9L3CH/A'), info('序列号', 'BILIBILIOS' + (hash(S('deviceName') + 'sn') % 1e6 + '').padStart(6, '0') + 'X1')] },
          { rows: [info('App', NS.apps.length), info('总容量', '256 GB'), info('可用容量', fmtB(TOTAL - st.used)), info('Wi-Fi 地址', 'A4:83:E7:' + [1, 2, 3].map(i => (hash('w' + i) % 256).toString(16).padStart(2, '0').toUpperCase()).join(':')), info('蓝牙', 'A4:83:E7:' + [4, 5, 6].map(i => (hash('b' + i) % 256).toString(16).padStart(2, '0').toUpperCase()).join(':'))] },
          { rows: [info('Apple ID', S('appleId')), info('系统层数', (OSSim.nest || 0) === 0 ? '主系统' : '虚拟机（第 ' + OSSim.nest + ' 层）')] }
        ]);
      };
      function updatePage(el, pg) {
        const st = pg._st || (pg._st = { busy: false, last: api.store.get('updChecked', 0) });
        const box1 = U.h('<div class="st-upd">' + sf('gear', 60, 'var(--ipados-gray)', 1.3) + '<b>iPadOS 18.0</b><small>' + (st.busy ? '正在检查更新…' : st.last ? '已是最新版本' : '点击下方按钮检查更新') + '</small>' + (st.busy ? '<i class="st-spin"></i>' : '') + '</div>');
        el.appendChild(box1);
        list(el, [{ rows: [{ title: st.busy ? '检查中…' : '检查更新', tint: true, center: true, onTap: () => { if (st.busy) return; st.busy = true; pg.refresh(); api.timeout(() => { st.busy = false; st.last = Date.now(); api.store.set('updChecked', st.last); try { pg.refresh(); } catch (e) {} }, 1600); } }], footer: st.last ? '上次检查：' + new Date(st.last).toLocaleString('zh-CN', { hour12: false }) : '' }, { rows: [sw('自动更新', 'autoUpdate', { toggle: { on: api.store.get('autoUpd', true), onChange: v => api.store.set('autoUpd', v) } })], footer: '在 iPad 接通电源并连接 Wi-Fi 时，自动安装更新。' }]);
      }
      function storagePage(el, pg) {
        const st = storage();
        const bar = st.parts.map(p => '<i style="flex:' + p[1] + ';background:' + p[2] + '"></i>').join('') + '<i style="flex:' + (TOTAL - st.used) + '"></i>';
        el.appendChild(box('<div class="st-stor-h"><b>' + S('deviceName') + '</b><span>已使用 ' + fmtB(st.used) + '（共 256 GB）</span></div><div class="st-bar">' + bar + '</div><div class="st-leg">' + st.parts.map(p => '<span><i style="background:' + p[2] + '"></i>' + p[0] + ' ' + fmtB(p[1]) + '</span>').join('') + '</div>'));
        const apps = st.apps.sort((x, y) => y.b - x.b);
        list(el, [{ header: 'App（按占用空间排序）', rows: apps.map(x => ({ title: x.a.name, subtitle: '上次使用：' + ['今天', '昨天', '3 天前', '上周', '本月'][hash(x.a.id) % 5], icon: { app: x.a.icon || x.a.id }, value: fmtB(x.b) })) }]);
      }
      function timePage(el, pg) {
        const clock = U.h('<div class="st-clock"></div>'); el.appendChild(clock);
        const tick = () => { const d = new Date(); clock.innerHTML = '<b>' + sys.fmtClock(d) + '</b><small>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + '</small>'; };
        tick(); api.interval(tick, 1000);
        const off = -new Date().getTimezoneOffset() / 60;
        list(el, [{ rows: [sw('24 小时制', 'use24h')], footer: '锁屏、状态栏、时钟等处的时间格式都会随之改变。' }, { rows: [info('时区', '中国标准时间（UTC' + (off >= 0 ? '+' : '') + off + '）'), info('自动设置', '开启（与主机时间同步）')] }]);
      }
      function resetPage(el, pg) {
        list(el, [
          { header: '还原', rows: [
            { title: '还原所有设置', tint: true, onTap: () => api.alert({ title: '还原所有设置？', message: '所有设置（网络、显示、声音、壁纸等）将恢复为默认值，数据和 App 不会被删除。', buttons: [{ text: '取消', style: 'cancel' }, { text: '还原', style: 'destructive', onTap: () => { set(Object.assign({}, NS.DEFAULTS, { userName: S('userName'), appleId: S('appleId'), deviceName: S('deviceName'), passcode: S('passcode') })); sys.toast('所有设置已还原', { icon: 'checkmark-circle-fill' }); pg.refresh(); } }] }) },
            { title: '还原主屏幕布局', tint: true, onTap: () => api.alert({ title: '还原主屏幕布局？', message: '主屏幕将恢复为默认排列。', buttons: [{ text: '取消', style: 'cancel' }, { text: '还原', style: 'destructive', onTap: () => { sys.home.resetData(); sys.toast('主屏幕已还原', { icon: 'checkmark-circle-fill' }); } }] }) }
          ] },
          { header: '抹掉', rows: [{ title: '抹掉所有内容和设置', danger: true, onTap: () => api.alert({ title: '抹掉所有内容和设置', message: '这会删除你的所有数据（备忘录、照片、文件、设置等），并让 iPad 恢复到出厂状态。', buttons: [{ text: '取消', style: 'cancel' }, { text: '继续', style: 'destructive', onTap: () => api.alert({ title: '确定要抹掉 iPad 吗？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '抹掉 iPad', style: 'destructive', onTap: () => sys.ctx.wipe() }] }) }] }) }] }
        ]);
      }
      /* ================= 墙纸 ================= */
      const wallURL = (id, w, h) => { try { return NS.wallpaper(id, { dark: !!S('dark'), w, h }).bg; } catch (e) { return ''; } };
      reg('wallpaper', '墙纸', ['photo', BG.teal], '锁屏 主屏幕 背景', (el, pg) => {
        const pv = (kind, label) => '<button class="st-wp" data-k="' + kind + '"><span class="st-wp-dev ' + kind + '" style="background-image:url(\'' + wallURL(S(kind === 'lock' ? 'wallLock' : 'wallHome'), 360, 480) + '\')">' +
          (kind === 'lock' ? '<em><b>' + sys.fmtClock(new Date()) + '</b><small>' + (new Date().getMonth() + 1) + '月' + new Date().getDate() + '日</small></em>' : '<em class="ic"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></em>') + '</span><span class="st-wp-l">' + label + '</span></button>';
        const b = box('<div class="st-wp-row">' + pv('lock', '锁定屏幕') + pv('home', '主屏幕') + '</div>', '', '点按预览以更换墙纸。深色外观下，支持的墙纸会自动变暗。');
        U.on(b, 'click', '.st-wp', (e, btn) => push('选取墙纸', (e2, p2) => wallGrid(e2, p2, btn.getAttribute('data-k')), { onHide: null }));
        el.appendChild(b);
        list(el, [{ rows: [{ title: '同时用于锁屏与主屏幕', onTap: () => { set('wallHome', S('wallLock')); pg.refresh(); } }] }]);
      });
      function wallGrid(el, pg, kind) {
        const walls = NS.wallpaperList();
        const draw = () => {
          el.innerHTML = '';
          const key = kind === 'lock' ? 'wallLock' : 'wallHome';
          const seg = ui.segmented(['锁定屏幕', '主屏幕'], kind === 'lock' ? 0 : 1, i => { kind = i ? 'home' : 'lock'; draw(); });
          const sg = U.h('<div class="st-seg"></div>'); sg.appendChild(seg.el); el.appendChild(sg);
          el.appendChild(U.h('<div class="st-wgrid">' + walls.map(w => '<button class="st-wcell' + (S(key) === w.id ? ' on' : '') + '" data-id="' + U.esc(w.id) + '" title="' + U.esc(w.name || w.id) + '" style="background-image:url(\'' + wallURL(w.id, 240, 320) + '\')"><em>' + sf('checkmark-circle-fill', 26) + '</em><span>' + U.esc(w.name || w.id) + '</span></button>').join('') + '</div>'));
          U.on(el, 'click', '.st-wcell', (e, c) => { const id = c.getAttribute('data-id'); set(key, id); sys.toast((kind === 'lock' ? '锁屏' : '主屏幕') + '墙纸已更换', { icon: 'photo' }); draw(); });
        };
        draw();
      }

      /* ================= Siri 与搜索 ================= */
      /* 浏览器只能上哔哩哔哩（shared/web/bilibili.js），Safari 地址栏和聚焦搜索的网页搜索都走哔哩哔哩，只剩这一项 */
      reg('siri', 'Siri 与搜索', ['magnifyingglass', BG.gray], '搜索引擎 spotlight 哔哩哔哩', el => {
        list(el, [{ header: '网页搜索引擎', rows: [{ title: '哔哩哔哩', check: true }], footer: '在聚焦搜索和 Safari 地址栏中使用。' }]);
      });

      /* ================= 密码 ================= */
      const okPass = v => /^\d{4,6}$/.test(v || '');
      const askPass = (title, msg, cb) => api.alert({ title, message: msg, input: { placeholder: '4 到 6 位数字', type: 'password' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => cb((v || '').trim()) }] });
      const bad = (t, m) => api.alert({ title: t, message: m, buttons: [{ text: '好' }] });
      const checkOld = cb => askPass('输入密码', '请输入当前密码。', v => v === S('passcode') ? cb() : bad('密码错误', '你输入的密码不正确，请重试。'));
      const newPass = (pg, msg) => askPass('设定密码', msg || '请输入新的 4 到 6 位数字密码。', v => {
        if (!okPass(v)) return bad('密码无效', '密码必须是 4 到 6 位数字。');
        askPass('验证新密码', '请再次输入以确认。', v2 => { if (v2 !== v) return bad('密码不一致', '两次输入的密码不相同，请重试。'); set('passcode', v); sys.toast('密码已设定', { icon: 'lock-fill' }); pg.refresh(); });
      });
      reg('passcode', '触控 ID 与密码', ['faceid', BG.green], '密码 锁屏 passcode 锁定', (el, pg) => {
        const has = !!S('passcode');
        const rows = has ? [
          { title: '关闭密码', tint: true, onTap: () => checkOld(() => { set('passcode', ''); sys.toast('密码已关闭', { icon: 'lock-open-fill' }); pg.refresh(); }) },
          { title: '更改密码', tint: true, onTap: () => checkOld(() => newPass(pg)) }
        ] : [{ title: '打开密码', tint: true, onTap: () => newPass(pg) }];
        list(el, [{ rows, footer: has ? '密码已开启。唤醒 iPad 并上滑后，需要输入密码才能解锁。' : '打开密码后，每次解锁 iPad 都需要输入 4 到 6 位数字密码。' },
          has ? { rows: [{ title: '立即锁定并测试', tint: true, onTap: () => { api.close && 0; sys.power.press(); } }] } : null]);
      });

      /* ================= 电池 ================= */
      reg('battery', '电池', ['battery-100', BG.green], '电量 低电量模式 百分比', (el, pg) => {
        const b = sys.battery || { level: 86, charging: false };
        el.insertAdjacentHTML('beforeend', '<div class="st-bat-h"><b>' + b.level + '%</b><small>' + (b.charging ? '正在充电' : S('lowPower') ? '低电量模式已开启' : '') + '</small></div>');
        const W = 620, H = 150, pts = [];
        let lv = b.level; const now = new Date(), h0 = now.getHours() + now.getMinutes() / 60;
        for (let i = 0; i <= 48; i++) { pts.unshift(lv); const hr = ((h0 - i / 2) % 24 + 24) % 24; lv = Math.min(100, Math.max(6, lv + (hr > 1 && hr < 5 ? -7 : 1.5 + (hash('b' + i) % 10) / 12))); }
        const X = i => 8 + i * (W - 16) / 48, Y = v => 10 + (100 - v) * (H - 30) / 100;
        const line = pts.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
        const grid = [0, 50, 100].map(v => '<line x1="8" x2="' + (W - 8) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--ipados-sep)" stroke-width=".6" stroke-dasharray="3 3"/><text x="' + (W - 8) + '" y="' + (Y(v) - 3) + '" text-anchor="end" font-size="10" fill="var(--ipados-label2)">' + v + '%</text>').join('');
        const lbl = [0, 12, 24, 36, 48].map(i => '<text x="' + X(i) + '" y="' + (H - 4) + '" text-anchor="' + (i === 0 ? 'start' : i === 48 ? 'end' : 'middle') + '" font-size="10" fill="var(--ipados-label2)">' + (i === 48 ? '现在' : ((Math.floor(h0 - (48 - i) / 2) % 24 + 24) % 24) + ':00') + '</text>').join('');
        el.appendChild(box('<svg class="st-chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="stg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34c759" stop-opacity=".45"/><stop offset="1" stop-color="#34c759" stop-opacity=".02"/></linearGradient></defs>' + grid + '<path d="' + line + 'L' + X(48) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z" fill="url(#stg)"/><path d="' + line + '" fill="none" stroke="#34c759" stroke-width="2.2" stroke-linejoin="round"/>' + lbl + '</svg>', '过去 24 小时'));
        const use = NS.apps.filter(a => ['safari', 'music', 'photos', 'messages', 'notes', 'camera', 'maps', 'mail', 'freeform', 'weather'].indexOf(a.id) >= 0).map(a => ({ a, p: 4 + hash(a.id + 'u') % 26 }));
        const tot = use.reduce((s, x) => s + x.p, 0);
        list(el, [
          { rows: [sw('电池百分比', 'batteryPct'), sw('低电量模式', 'lowPower', { toggle: { on: !!S('lowPower'), onChange: v => { set('lowPower', v); sys.toast(v ? '低电量模式已打开' : '低电量模式已关闭', { icon: 'battery-25' }); pg.refresh(); } } })], footer: '低电量模式会暂时降低后台活动与视觉效果，直到 iPad 充满电。' },
          { header: '电池用量（按 App）', rows: use.sort((x, y) => y.p - x.p).map(x => ({ title: x.a.name, icon: { app: x.a.icon || x.a.id }, value: Math.round(x.p / tot * 100) + '%' })) },
          { header: '电池健康', rows: [info('最大容量', '100%'), info('峰值性能', '正常')] }
        ]);
      });

      /* ================= 隐私与安全性 / 控制中心 ================= */
      reg('privacy', '隐私与安全性', ['hand-raised-fill', BG.blue], '定位 位置 隐私', (el, pg) => {
        list(el, [
          { rows: [sw('定位服务', 'location', { icon: { sf: 'location-fill', bg: BG.blue }, toggle: { on: !!S('location'), onChange: v => { set('location', v); sys.toast(v ? '定位服务已打开' : '定位服务已关闭', { icon: 'location-fill' }); pg.refresh(); } } })], footer: S('location') ? '地图、天气等 App 可以使用你的大致位置。' : '定位服务已关闭，地图和天气将无法获取当前位置。' },
          { rows: [{ title: '密码', value: S('passcode') ? '开启' : '关闭', chevron: true, onTap: () => select('passcode') }] }
        ]);
      });
      reg('cc', '控制中心', ['switch-2', BG.gray], '隔空投送 旋转锁定', (el, pg) => {
        list(el, [
          { header: '隔空投送', rows: [['off', '接收关闭'], ['contacts', '仅限联系人'], ['everyone', '所有人（10 分钟）']].map(o => ({ title: o[1], check: S('airdrop') === o[0], onTap: () => { if (S('airplane') && o[0] !== 'off') set('airplane', false); set('airdrop', o[0]); pg.refresh(); } })) },
          { rows: [sw('锁定屏幕方向', 'rotationLock')], footer: '这些选项与控制中心里的按钮保持同步。' },
          { header: '包含的控制', footer: '关闭的项目会从控制中心移除。', rows: [['rotationLock', '旋转锁定', 'lock-rotation'], ['focus', '勿扰模式', 'moon-fill'], ['nightShift', '夜览', 'sun-min-fill'], ['dark', '深色模式', 'sun-max-fill'], ['silent', '静音模式', 'bell-fill'], ['lowPower', '低电量模式', 'battery-25'], ['flash', '手电筒', 'flashlight-on'], ['location', '定位服务', 'location-fill'], ['app:clock', '计时器', 'timer-fill'], ['app:calculator', '计算器', 'a-square'], ['app:camera', '相机', 'camera-fill'], ['app:notes', '备忘录', 'doc-text']].map(o => ({ title: o[1], icon: { sf: o[2], bg: BG.gray }, toggle: { on: (S('ccHidden') || []).indexOf(o[0]) < 0, onChange: v => { const h = (S('ccHidden') || []).filter(x => x !== o[0]); if (!v) h.push(o[0]); set('ccHidden', h); } } })) }
        ]);
      });

      /* ---------- 启动 ---------- */
      const open = pageId => {
        const map = { notif: 'notif', sound: 'sound', wifi: 'wifi', bt: 'bt', focus: 'focus', display: 'display', wallpaper: 'wallpaper', homescreen: 'homescreen', multitask: 'multitask', cc: 'cc', general: 'general', battery: 'battery', privacy: 'privacy', access: 'access' };
        select(map[pageId] || pageId, false);
      };
      if (!cols.isCompact()) select('wifi', false);
      return {
        onShow(params) {
          const p = (params && params.page) || (api.params && api.params.page);
          if (p && PAGES[p === 'notifications' ? 'notif' : p]) { open(p); if (cols.isCompact()) cols.show('main'); }
          refreshSide();
        },
        onResize() { cols.layout(); },
        onTheme() { refreshSide(); }
      };
    }
  });
})();
