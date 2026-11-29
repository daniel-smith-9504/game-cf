/* ===========================================================
   iOS · 设置（四）：墙纸、通知（预览方式、按 App 开关）、声音与触感（铃声可试听）、专注模式、屏幕使用时间、隐私与安全性、App 列表
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const P = NS.settingsPages;
  const K = NS.stKit;
  [['墙纸', 'wallpaper'], ['景深效果', 'wallpaper'], ['通知', 'notifications'], ['显示预览', 'notifications'], ['声音与触感', 'sounds'], ['静音模式', 'sounds'], ['铃声', 'sounds'],
    ['专注模式', 'focus'], ['勿扰模式', 'focus'], ['屏幕使用时间', 'screentime'], ['隐私与安全性', 'privacy'], ['定位服务', 'privacy']].forEach(a => NS.settingsIndex.push(a));

  /* ---------- 墙纸 ---------- */
  P.wallpaper = c => ({
    title: '墙纸', bg: 'grouped',
    render(el, page) {
      const draw = () => {
        const s = c.sys.settings;
        el.innerHTML = '';
        const lw = NS.wallpaper(s.wallLock, { dark: s.dark }), hw = NS.wallpaper(s.wallHome, { dark: s.dark });
        const d = new Date();
        el.appendChild(U.h('<div class="ios-group"><div class="grp-body st-wall-pair">' +
          '<div class="st-wall-ph" style="background-image:url(\'' + lw.bg + '\')"><div class="st-wp-time"><small>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + '</small>' + d.getHours() + ':' + U.pad(d.getMinutes()) + '</div>' + (lw.fg && s.wallDepth ? '<div class="st-wp-fg" style="background-image:url(\'' + lw.fg + '\')"></div>' : '') + '</div>' +
          '<div class="st-wall-ph" style="background-image:url(\'' + hw.bg + '\')"><div class="st-wp-icons">' + '<i></i>'.repeat(16) + '</div><div class="st-wp-dock"><i></i><i></i><i></i><i></i></div></div>' +
          '<div class="st-wall-btns"><button class="ios-btn" data-w="lock">自定</button><button class="ios-btn" data-w="home">自定</button></div></div></div>'));
        c.ui.list(el, [{ rows: [{ title: '添加新墙纸', tint: true, onTap: () => gallery('both') }] },
          { rows: [{ title: '景深效果', toggle: { on: s.wallDepth, onChange: v => { c.sys.set('wallDepth', v); draw(); } } }, { title: '深色外观使墙纸变暗', toggle: { on: s.wallDim, onChange: v => c.sys.set('wallDim', v) } }],
            footer: '景深效果会让锁定屏幕上的时间显示在照片主体的后面（需要支持景深的墙纸）。' }]);
        U.qa('[data-w]', el).forEach(b => b.addEventListener('click', () => gallery(b.getAttribute('data-w'))));
      };
      function gallery(which) {
        c.api.ui.sheet({
          title: which === 'lock' ? '锁定屏幕墙纸' : which === 'home' ? '主屏幕墙纸' : '添加新墙纸', cls: 'grouped', left: [{ text: '取消' }],
          render(box, sh) {
            const list = NS.wallpaperList();
            box.appendChild(U.h('<div class="st-wp-grid">' + list.map(w => {
              const u = NS.wallpaper(w.id, {}).bg;
              return '<button class="st-wp-item" data-id="' + U.esc(w.id) + '"><span style="background-image:url(\'' + u + '\')"></span><b>' + U.esc(w.name) + '</b></button>';
            }).join('') + '</div>'));
            U.on(box, 'click', '.st-wp-item', (e, b) => {
              const id = b.getAttribute('data-id');
              const p = {};
              if (which !== 'home') p.wallLock = id;
              if (which !== 'lock') p.wallHome = id;
              c.sys.set(p); sh.close(); draw(); c.toast('已设定墙纸');
            });
          }
        });
      }
      draw();
    }
  });


  /* ---------- 通知 ---------- */
  const notifApps = () => NS.apps.filter(a => a.id !== 'settings' && a.id !== 'vm' && a.id !== 'calculator' && a.id !== 'compass');
  P.notifications = c => K.page('通知', el => {
    const off = K.get(c, 'notifOff', {});
    c.ui.list(el, [
      { rows: [K.CH(c, '显示预览', 'notifPreview', [['always', '始终'], ['unlocked', '解锁时'], ['never', '从不']], 'always', { footer: '锁定时隐藏预览，通知只显示 App 名称。' })] },
      { header: '通知样式', rows: notifApps().map(a => ({ title: a.name, icon: { app: a.icon || a.id }, subtitle: off[a.id] ? '关闭' : '横幅、声音、标记', chevron: true, onTap: () => c.go('notifApp:' + a.id) })) }
    ]);
  });
  P.notifApp = (c, id) => {
    const a = NS.app(id);
    return K.page(a ? a.name : '通知', el => {
      const off = Object.assign({}, K.get(c, 'notifOff', {}));
      c.ui.list(el, [{ rows: [{ title: '允许通知', toggle: { on: !off[id], onChange: v => { const o = Object.assign({}, K.get(c, 'notifOff', {})); if (v) delete o[id]; else o[id] = true; c.sys.set('notifOff', o); } } }],
        footer: '关闭后，"' + (a ? a.name : '') + '"发来的通知不会显示横幅，也不会出现在通知中心。' }]);
    });
  };

  /* ---------- 声音与触感 ---------- */
  P.sounds = c => K.page('声音与触感', el => {
    const s = c.sys.settings;
    const vol = c.ui.slider({ value: s.ringVolume, left: 'speaker-fill', right: 'speaker-wave-fill', onInput: v => c.sys.setLive('ringVolume', v), onChange: () => c.sys.commit() || c.sys.tones && c.sys.tones.preview(K.get(c, 'o.ringtone', '反射')) });
    const tone = (title, key, def) => K.CH(c, title, key, NS.TONE_NAMES.concat(['无']), def, { preview: v => c.sys.tones && (v === '无' ? c.sys.tones.stop() : c.sys.tones.preview(v)), onLeave: () => c.sys.tones && c.sys.tones.stop() });
    c.ui.list(el, [
      { rows: [{ title: '静音模式', icon: NS.settingsIcon('bell-fill', '#ff3b30'), toggle: { on: s.silent, onChange: v => { c.sys.set('silent', v); c.sys.island && c.sys.island.flash(NS.silentFlash(v)); } } }],
        footer: '静音模式下来电和通知不响铃（闹钟和计时器仍会响）。' }
    ]);
    el.appendChild(c.ui.group({ header: '铃声和提醒音量', rows: [{ title: '', cls: 'st-slider-row', mount: r => { const m = U.q('.row-main', r); m.innerHTML = ''; m.appendChild(vol.el); } }, K.T(c, '用按钮调整', 'volButtonsRing', true)],
      footer: '打开后，侧边的音量按钮也会调整铃声音量。' }));
    c.ui.list(el, [{ header: '声音', rows: [tone('电话铃声', 'o.ringtone', '反射'), tone('短信铃声', 'o.texttone', '信号'), tone('日历提醒', 'o.caltone', '和弦'), tone('提醒事项的提醒', 'o.remtone', '和弦')] },
      { rows: [K.T(c, '锁定声', 'lockSound', true)] },
      { header: '系统触感', rows: [K.T(c, '系统触感', 'haptics', true)], footer: '在系统控制和互动时播放触感反馈（支持振动的设备）。' }]);
  });
  NS.silentFlash = on => ({ lead: '<span class="isl-silent' + (on ? ' on' : '') + '">' + NS.sf('bell-fill', { size: 15, color: '#fff' }) + '</span>', trail: '<span class="isl-silent-t' + (on ? ' on' : '') + '">' + (on ? '静音' : '响铃') + '</span>', ms: 1600, wide: false });

  /* ---------- 专注模式 ---------- */
  P.focus = c => K.page('专注模式', (el, page) => {
    const f = c.sys.settings.focus;
    const modes = [['dnd', '勿扰模式', 'moon-fill', '#5e5ce6'], ['personal', '个人', 'person-fill', '#bf5af2'], ['sleep', '睡眠', 'moon-fill', '#30b0c7'], ['work', '工作', 'briefcase', '#34aadc']];
    c.ui.list(el, [{ rows: modes.map(m => ({ title: m[1], icon: NS.settingsIcon(m[2], m[3]), value: f === m[0] ? '打开' : '', onTap: () => { c.sys.set('focus', f === m[0] ? null : m[0]); page.refresh(); c.toast(f === m[0] ? '专注模式已关闭' : m[1] + '已打开'); } })),
      footer: '打开专注模式后，状态栏会显示月亮，横幅通知不再弹出（仍会进入通知中心）。也可以在控制中心里开关。' }]);
  });

  /* ---------- 屏幕使用时间 ---------- */
  P.screentime = c => K.page('屏幕使用时间', el => {
    const days = [3.6, 4.4, 2.9, 5.1, 4.2, 6.0, 3.2], wd = ['一', '二', '三', '四', '五', '六', '日'];
    el.appendChild(U.h('<div class="ios-group"><div class="grp-body st-st-card"><div class="st-stc-head">每日平均使用<b>4 小时 12 分钟</b><span>' + NS.sf('arrow-down', { size: 12, weight: 2.6 }) + '比上周少 8%</span></div>' +
      '<div class="st-stc-bars">' + days.map((d, i) => '<div><i style="height:' + (d / 6.5 * 100) + '%"><em style="height:42%"></em><em style="height:28%"></em></i><span>' + wd[i] + '</span></div>').join('') + '</div>' +
      '<div class="st-stc-leg"><span><i style="background:#007aff"></i>社交 9 小时</span><span><i style="background:#5ac8fa"></i>效率与财务 6 小时</span><span><i style="background:#ff9500"></i>娱乐 3 小时</span></div></div></div>'));
    const use = [['messages', 312], ['safari', 204], ['music', 166], ['photos', 98], ['maps', 61], ['weather', 22]].filter(a => NS.app(a[0]));
    c.ui.list(el, [{ header: '最常使用（本周）', rows: use.map(a => ({ title: NS.app(a[0]).name, icon: { app: a[0] }, value: Math.floor(a[1] / 60) + ' 小时 ' + a[1] % 60 + ' 分钟' })) }]);
  });

  /* ---------- 隐私与安全性 ---------- */
  const PERMS = [['location', '定位服务', 'location-fill', '#007aff', ['maps', 'weather', 'camera', 'photos', 'compass']], ['contacts', '通讯录', 'person-crop-circle-fill', '#8e8e93', ['messages', 'phone', 'mail']],
    ['calendars', '日历', 'calendar', '#ff3b30', ['calendar', 'mail']], ['photosP', '照片', 'photo', '#ff9500', ['messages', 'notes', 'mail']], ['mic', '麦克风', 'mic-fill', '#ff9500', ['voice-memos', 'camera', 'messages', 'translate']],
    ['cameraP', '相机', 'camera-fill', '#8e8e93', ['messages', 'notes', 'facetime']]];
  P.privacy = c => K.page('隐私与安全性', el => {
    el.appendChild(K.hero('hand-raised-fill', '#007aff', '隐私与安全性', '控制哪些 App 可以访问你的位置、照片、相机和麦克风。'));
    c.ui.list(el, [{ rows: PERMS.map(p => ({ title: p[1], icon: NS.settingsIcon(p[2], p[3]), value: p[0] === 'location' ? (K.get(c, 'o.locOn', true) ? '打开' : '关闭') : '', chevron: true, onTap: () => c.go('perm:' + p[0]) })) },
      { rows: [K.T(c, '允许 App 请求跟踪', 'o.tracking', false)], footer: '关闭后，所有 App 想跟踪你的活动时都会被自动拒绝。' }]);
  });
  P.perm = (c, id) => {
    const p = PERMS.find(x => x[0] === id);
    return K.page(p[1], (el, page) => {
      const apps = p[4].filter(a => NS.app(a));
      if (id === 'location') {
        c.ui.list(el, [{ rows: [K.T(c, '定位服务', 'o.locOn', true, { after: () => page.refresh() })], footer: '定位服务会使用 GPS、无线局域网和蜂窝网络来确定你的大致位置。' }]);
        if (!K.get(c, 'o.locOn', true)) return;
        c.ui.list(el, [{ rows: apps.map(a => K.CH(c, NS.app(a).name, 'o.loc.' + a, [['never', '永不'], ['ask', '下次询问'], ['using', '使用 App 期间']], 'using', { row: { icon: { app: a } } })) }]);
        return;
      }
      c.ui.list(el, [{ rows: apps.map(a => Object.assign(K.T(c, NS.app(a).name, 'o.perm.' + id + '.' + a, true), { icon: { app: a } })), footer: '已请求访问' + p[1] + '的 App 会显示在这里。' }]);
    });
  };

  /* ---------- App 列表 ---------- */
  P.apps = c => K.page('App', el => {
    const list = NS.apps.filter(a => a.id !== 'settings').slice().sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    c.ui.list(el, [{ rows: list.map(a => ({ title: a.name, icon: { app: a.icon || a.id }, chevron: true, onTap: () => c.go('app:' + a.id) })) }]);
  });
  P.app = (c, id) => {
    const a = NS.app(id);
    return K.page(a.name, el => {
      const off = K.get(c, 'notifOff', {});
      c.ui.list(el, [{ header: '允许"' + a.name + '"访问', rows: [
        { title: '通知', icon: NS.settingsIcon('bell-fill', '#ff3b30'), value: off[id] ? '关闭' : '打开', chevron: true, onTap: () => c.go('notifApp:' + id) },
        Object.assign(K.T(c, '蜂窝数据', 'o.cell.' + id, true), { icon: NS.settingsIcon('antenna', '#34c759') })
      ] }]);
      if (NS.isStoreApp && NS.isStoreApp(id)) c.ui.list(el, [{ rows: [{ title: '删除 App', danger: true, center: true, onTap: () => NS.removeAppDialog(c.sys, id, null) }] }]);
    });
  };
})();
