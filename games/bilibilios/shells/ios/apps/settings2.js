/* ===========================================================
   iOS · 设置（二）：显示与亮度（深色模式、夜览、自动锁定、始终显示）、主屏幕与 App 资源库、辅助功能、控制中心、操作按钮、面容 ID 与密码
   每个开关 / 选项都改 sys.settings，效果在 shell/effects.js 等处真正生效
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const P = NS.settingsPages;
  const K = NS.stKit;
  [['显示与亮度', 'display'], ['深色模式', 'display'], ['外观', 'display'], ['亮度', 'display'], ['原彩显示', 'display'], ['夜览', 'nightshift'], ['自动锁定', 'display'], ['始终显示', 'display'],
    ['主屏幕与 App 资源库', 'homescreen'], ['辅助功能', 'accessibility'], ['粗体文本', 'accessibility'], ['按钮形状', 'accessibility'], ['减弱动态效果', 'accessibility'],
    ['控制中心', 'controlcenter'], ['操作按钮', 'actionbutton'], ['面容 ID 与密码', 'faceid'], ['密码', 'faceid']].forEach(a => NS.settingsIndex.push(a));

  /* ---------- 显示与亮度 ---------- */
  P.display = c => K.page('显示与亮度', (el, page) => {
    const s = c.sys.settings;
    const look = U.h('<div class="ios-group"><div class="grp-head">外观</div><div class="grp-body st-look">' +
      ['light', 'dark'].map(m => '<button class="st-look-opt" data-m="' + m + '"><div class="st-look-ph st-look-' + m + '"><i></i><i></i><i></i><i></i><b>9:41</b></div><span>' + (m === 'light' ? '浅色' : '深色') + '</span><em class="st-radio"></em></button>').join('') + '</div></div>');
    const paintLook = () => U.qa('.st-look-opt', look).forEach(b => b.classList.toggle('on', (b.getAttribute('data-m') === 'dark') === !!c.sys.settings.dark));
    U.on(look, 'click', '.st-look-opt', (e, b) => { c.sys.set({ dark: b.getAttribute('data-m') === 'dark', autoDark: false }); paintLook(); at.set(false); });
    paintLook();
    const at = c.ui.toggle(s.autoDark, v => { c.sys.set('autoDark', v); paintLook(); });
    const r1 = U.h('<div class="ios-row"><div class="row-main"><div class="row-text"><div class="row-title">自动</div><div class="row-subtitle">19:00 到次日 7:00 使用深色外观</div></div><div class="row-right"></div></div></div>');
    U.q('.row-right', r1).appendChild(at.el); U.q('.grp-body', look).appendChild(r1);
    el.appendChild(look);
    c.ui.list(el, [{ header: '文字', rows: [K.T(c, '粗体文本', 'boldText', false)] }]);
    const br = c.ui.slider({ value: s.brightness, left: 'sun-min-fill', right: 'sun-max-fill', onInput: v => c.sys.setLive('brightness', Math.max(0.05, v)), onChange: () => c.sys.commit() });
    el.appendChild(c.ui.group({ header: '亮度', rows: [{ title: '', cls: 'st-slider-row', mount: r => { const m = U.q('.row-main', r); m.innerHTML = ''; m.appendChild(br.el); } }, K.T(c, '原彩显示', 'trueTone', true)],
      footer: '原彩显示会让屏幕颜色稍微偏暖，在不同光线下看起来更自然。' }));
    c.ui.list(el, [
      { rows: [{ title: '夜览', value: s.nightShift ? '打开' : '关闭', chevron: true, onTap: () => c.go('nightshift') }] },
      { rows: [K.CH(c, '自动锁定', 'autoLock', [[30, '30 秒'], [60, '1 分钟'], [120, '2 分钟'], [180, '3 分钟'], [300, '5 分钟'], [0, '永不']], 120, { footer: '一段时间不操作后，iPhone 会自动锁定并关闭屏幕。' })] },
      { rows: [K.T(c, '始终显示', 'aod', true)], footer: '锁定后屏幕变暗，但继续显示时间和日期。' }
    ]);
    const off = c.api.on('settings', ch => { if ('brightness' in ch) br.set(c.sys.settings.brightness); if ('dark' in ch) paintLook(); });
    page.spec.onHide = () => { off && off(); };
  });
  P.nightshift = c => K.page('夜览', el => {
    const warm = c.ui.slider({ value: K.get(c, 'nightWarm', 0.5), onInput: v => c.sys.setLive('nightWarm', v), onChange: () => c.sys.commit() });
    c.ui.list(el, [{ rows: [K.T(c, '手动启用直到明天', 'nightShift', false)], footer: '夜览会让屏幕颜色偏暖，晚上看屏幕时眼睛更舒服。' }]);
    el.appendChild(c.ui.group({ header: '色温', rows: [{ title: '', cls: 'st-slider-row', mount: r => { const m = U.q('.row-main', r); m.innerHTML = '<span class="st-warm-l">较冷</span>'; m.appendChild(warm.el); m.insertAdjacentHTML('beforeend', '<span class="st-warm-l">较暖</span>'); } }] }));
  });

  /* ---------- 主屏幕与 App 资源库 ---------- */
  P.homescreen = c => K.page('主屏幕与 App 资源库', el => {
    c.ui.list(el, [
      { rows: [K.CH(c, '新下载的 App', 'newAppsTo', [['home', '添加到主屏幕'], ['library', '仅 App 资源库']], 'home', { footer: '从 App Store 下载的 App 放在哪里。' })] },
      { header: '通知标记', rows: [K.T(c, '在 App 资源库中显示', 'libBadges', false)] },
      { header: '搜索', rows: [K.T(c, '在主屏幕上显示', 'showSearch', true)], footer: '关闭后，主屏幕底部显示页码圆点而不是"搜索"按钮。' }
    ]);
  });

  /* ---------- 辅助功能 ---------- */
  P.accessibility = c => K.page('辅助功能', el => {
    el.appendChild(K.hero('accessibility', '#007aff', '辅助功能', '辅助功能可以根据你的需求调整 iPhone 的文字与动态效果。', 44));
    c.ui.list(el, [{ header: '视觉', rows: [
      { title: '显示与文字大小', icon: NS.settingsIcon('textformat', '#007aff'), chevron: true, onTap: () => c.nav.push(K.page('显示与文字大小', e2 => c.ui.list(e2, [
        { rows: [K.T(c, '粗体文本', 'boldText', false), K.T(c, '按钮形状', 'buttonShapes', false)], footer: '按钮形状会给文字按钮加上下划线，更容易看出哪里可以点。' }]))) },
      { title: '动态效果', icon: NS.settingsIcon('arrow-triangle-2', '#34c759'), chevron: true, onTap: () => c.nav.push(K.page('动态效果', e2 => c.ui.list(e2, [
        { rows: [K.T(c, '减弱动态效果', 'reduceMotion', false)], footer: '减弱界面的动态效果，比如打开 App、翻页时的缩放和弹簧动画。' }]))) }
    ] }]);
  });

  /* ---------- 控制中心 ---------- */
  P.controlcenter = c => K.page('控制中心', (el, page) => {
    el.appendChild(K.hero('switch-2', '#8e8e93', '控制中心', '从右上角向下轻扫打开控制中心。最后一行的 4 个控制可以在这里挑选。'));
    c.ui.list(el, [{ rows: [K.T(c, '在 App 内访问', 'ccInApps', true)], footer: '关闭后，只能在主屏幕和锁定屏幕上打开控制中心。' }]);
    const cur = NS.ccExtras(c.sys.settings);
    const avail = NS.CC_EXTRA.filter(x => !x[2] || NS.app(x[2]));
    const row = (x, on) => ({ titleHTML: '<span class="st-cc-row">' + NS.sf(on ? 'minus-circle-fill' : 'plus-circle-fill', { size: 22, color: on ? '#ff3b30' : '#34c759' }) + U.esc(x[1]) + '</span>', onTap: () => { NS.ccToggleExtra(c.sys, x[0]); page.refresh(); } });
    c.ui.list(el, [
      { header: '已包括的控制（最多 4 个）', rows: cur.map(k => row(avail.find(y => y[0] === k), true)) },
      { header: '更多控制', rows: avail.filter(x => cur.indexOf(x[0]) < 0).map(x => row(x, false)), footer: '已满 4 个时，新加入的会替换掉最早的那个。' }
    ]);
  });

  /* ---------- 操作按钮 ---------- */
  P.actionbutton = c => K.page('操作按钮', (el, page) => {
    const cur = K.get(c, 'actionFn', 'silent');
    el.appendChild(U.h('<div class="st-ab"><div class="st-ab-ph"><i></i></div><b>' + U.esc((NS.ACTION_FNS.find(x => x[0] === cur) || ['', '静音模式'])[1]) + '</b><p>按一下手机左侧最上面那颗操作按钮。</p></div>'));
    c.ui.list(el, [{ rows: NS.ACTION_FNS.filter(x => (x[0] !== 'voice' || NS.app('voice-memos')) && (x[0] !== 'translate' || NS.app('translate')))
      .map(x => ({ title: x[1], check: x[0] === cur, onTap: () => { c.sys.set('actionFn', x[0]); page.refresh(); } })) }]);
  });

  /* ---------- 面容 ID 与密码 ---------- */
  P.faceid = c => K.page('面容 ID 与密码', (el, page) => {
    const s = c.sys.settings;
    c.ui.list(el, [
      { header: '将面容 ID 用于：', rows: [K.T(c, 'iPhone 解锁', 'faceid', true, { after: () => page.refresh() })], footer: '锁定屏幕亮起约一秒后视为已识别面容，上滑即可直接进入。' },
      { rows: [K.T(c, '需要密码解锁', 'passcode', false, { after: () => page.refresh() })],
        footer: s.passcode ? (s.faceid ? '关闭上面的"iPhone 解锁"后，上滑时会显示密码页（任意 6 位数字）。' : '上滑解锁时会显示密码页，输入任意 6 位数字即可。') : '打开后，未识别面容时上滑解锁需要输入 6 位密码（任意 6 位数字）。' },
      { header: '锁定时允许访问：', rows: [K.T(c, '控制中心', 'ccOnLock', true), K.T(c, '锁定屏幕小组件', 'lockWidgets', true)] }
    ]);
  });
})();
