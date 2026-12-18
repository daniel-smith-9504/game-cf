/* OSSim · Ubuntu —— 设置页面（第二部分）：显示器、声音、电源、多任务、外观、Ubuntu 桌面
   每个控件都对应真实生效的系统状态（见 shell.js 的空闲/音频/程序坞实现） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const P = NS.SETTINGS_PAGES, B = NS.SB;
  const DELAYS = [[60, '1 分钟'], [120, '2 分钟'], [300, '5 分钟'], [600, '10 分钟'], [900, '15 分钟'], [0, '从不']];

  P.displays = {
    name: '显示器', icon: 'video-display', kw: 'display 分辨率 夜灯 亮度 monitor resolution night light',
    render(c) {
      return '<div class="ub-disp-preview"><div class="mon"><span class="num">1</span></div><div class="lbl">内置显示器</div></div>' +
        B.group(null, [B.val('分辨率', Math.round(c.S.ctx.screen.w) + ' × ' + Math.round(c.S.ctx.screen.h)), B.val('刷新率', '60.00 Hz'), B.scale('brightness', '亮度', c.set.brightness, { icon: 'display-brightness' })], { desc: '分辨率跟随浏览器窗口大小。' }) +
        B.group(null, [B.link('夜灯', c.set.night ? '已开启' : '关', 'sub:night')]);
    },
    /* 滑块跟手：拖动中只改内存值和遮罩（夜灯遮罩去掉 1.2s 过渡），松手才 setOpt 写存储 */
    scales: { brightness: { input: (c, v) => { c.S.set.brightness = Math.max(.05, v); c.S.applyFilters(); }, change: (c, v) => c.S.setOpt('brightness', Math.max(.05, v)) } },
    subs: {
      night: {
        name: '夜灯',
        render(c) {
          return '<div class="ub-set-hint">夜灯会让屏幕颜色更暖。这有助于减少眼睛疲劳，改善睡眠。</div>' +
            B.group(null, [B.sw('night', '夜灯', null, c.set.night), B.scale('nightTemp', '色温', c.set.nightTemp, { marks: ['更冷', '更暖'] })]);
        },
        scales: { nightTemp: {
          input: (c, v) => { const n = c.S.el.overlay.querySelector('.ub-night'); if (n) n.style.transition = 'none'; c.S.set.nightTemp = v; c.S.applyFilters(); },
          change: (c, v) => { const n = c.S.el.overlay.querySelector('.ub-night'); c.S.setOpt('nightTemp', v); if (n) requestAnimationFrame(() => { n.style.transition = ''; }); } } }
      }
    }
  };
  P.sound = {
    name: '声音', icon: 'audio-speakers', kw: 'sound 音量 扬声器 麦克风 提示音 volume audio',
    render(c) {
      return B.group('输出', [B.dd('audioOut', '输出设备', null, [['spk', '扬声器 - 内置音频'], ['hdmi', 'HDMI / DisplayPort - 内置音频']], c.set.audioOut || 'spk'),
        B.scale('volume', '输出音量', c.set.mute ? 0 : c.set.volume, { icon: 'audio-volume-high' }), B.sw('mute', '静音', null, c.set.mute),
        B.scale('balance', '平衡', c.set.balance != null ? c.set.balance : .5, { marks: ['左', '右'] }), B.row('测试扬声器', '在左右声道依次播放测试音', '<button class="ub-btn" data-go="fn:test">测试</button>')]) +
        B.group('输入', [B.val('输入设备', '麦克风 - 内置音频'), B.scale('mic', '输入音量', c.set.mic, { icon: 'audio-input-microphone' })]) +
        B.group('提示音', [B.dd('alertSound', '提示音', '用于警告、错误与密码错误等提醒', ['默认', '点击', '弦乐', '水滴'], c.set.alertSound || '默认'), B.sw('eventSounds', '系统事件声音', '截图、通知等事件时播放声音', c.set.eventSounds !== false)]);
    },
    scales: {
      volume: { input: (c, v) => { c.S.set.volume = v; c.S.set.mute = false; c.S.emit('set:volume', v); }, change: (c, v) => c.S.setOpt({ volume: v, mute: false }) },
      mic: { change: (c, v) => c.S.setOpt('mic', v) },
      balance: { input: (c, v) => c.S.setOpt('balance', Math.abs(v - .5) < .04 ? .5 : v) }
    },
    onDropdown(c, key, v) { if (key === 'alertSound') { c.S.setOpt('alertSound', v); NS.audio.beep(v); return true; } },
    actions: { test: () => NS.audio.testSpeakers() }
  };
  P.power = {
    name: '电源', icon: 'ac-adapter', kw: 'power 电池 节能 挂起 熄屏 battery suspend',
    render(c) {
      return B.group(null, null, { after: '<div class="ub-list ub-batt"><div class="ub-batt-top"><span class="ub-batt-ic">' + ui.ic('battery-level-90-charging') + '</span><div class="ub-batt-t"><div class="a">92%</div><div class="b">正在充电 — 预计 18 分钟后充满</div></div></div><div class="ub-progress" style="--p:.92"><i></i></div></div>' }) +
        B.group('电源模式', [
          B.radio('power', 'performance', '性能', '高性能和功耗', c.set.power === 'performance'),
          B.radio('power', 'balanced', '平衡', '标准性能和功耗', c.set.power === 'balanced'),
          B.radio('power', 'power-saver', '节能', '降低性能和功耗；屏幕亮度降低', c.set.power === 'power-saver')]) +
        B.group('节能选项', [B.sw('dimScreen', '变暗屏幕', '熄屏前一段时间降低屏幕亮度', c.set.dimScreen),
          B.dd('blankDelay', '熄屏', '屏幕关闭前的非活动时长', DELAYS, c.set.blankDelay),
          B.sw('autoSuspend', '自动挂起', '非活动 15 分钟后挂起（挂起后需要解锁）', c.set.autoSuspend)]) +
        B.group('常规', [B.sw('batteryPct', '显示电池百分比', '在顶栏中显示电池剩余电量百分比', c.set.batteryPct)]);
    }
  };
  P.multitasking = {
    name: '多任务', icon: 'multitasking', kw: '热角 工作区 hot corner workspace',
    render(c) {
      return B.group('常规', [B.sw('hotCorner', '热角', '触碰左上角以打开活动概览', c.set.hotCorner)]) +
        B.group('工作区', [B.radio('dynamicWs', 'dyn', '动态工作区', '自动删除空的工作区', c.set.dynamicWs), B.radio('dynamicWs', 'fixed', '固定工作区数量', '指定工作区的数量', !c.set.dynamicWs)].concat(c.set.dynamicWs ? [] : [B.row('工作区数量', null, '<div class="ub-spin"><button class="ub-btn flat circular" data-ws="-1">' + ui.ic('list-remove') + '</button><b>' + (c.set.wsCount || 4) + '</b><button class="ub-btn flat circular" data-ws="1">' + ui.ic('list-add') + '</button></div>')]));
    },
    onRadio(c, key, v) { if (key === 'dynamicWs') { c.S.setOpt('dynamicWs', v === 'dyn'); NS.syncWs(c.S); c.refresh(); return true; } },
    bind(c, el) { qa('[data-ws]', el).forEach(b => b.addEventListener('click', () => { const n = Math.max(1, Math.min(8, (c.set.wsCount || 4) + +b.getAttribute('data-ws'))); c.S.setOpt('wsCount', n); NS.syncWs(c.S); c.refresh(); })); }
  };

  /* ================= 外观 ================= */
  function stylePreview(c, dark) {
    return '<div class="ub-style-prev' + (dark ? ' dark' : '') + '" style="background-image:url(&quot;' + NS.art.wallpaperUrl(c.set.wallpaper, dark) + '&quot;)"><div class="w2"></div><div class="w1"><div class="hb"></div></div></div>';
  }
  P.appearance = {
    name: '外观', icon: 'preferences-desktop-appearance', kw: '主题 深色 浅色 强调色 背景 壁纸 dark theme accent wallpaper background',
    render(c) {
      const acc = Object.keys(NS.ACCENTS);
      const custom = c.set.wallpaperFile ? [c.set.wallpaperFile] : [];
      return B.group('样式', null, { after: '<div class="ub-list ub-styles"><button class="ub-style' + (!c.set.dark ? ' on' : '') + '" data-style="light">' + stylePreview(c, false) + '<span>默认</span></button>' +
          '<button class="ub-style' + (c.set.dark ? ' on' : '') + '" data-style="dark">' + stylePreview(c, true) + '<span>深色</span></button></div>' }) +
        B.group('颜色', null, { after: '<div class="ub-list ub-accents">' + acc.map(k => '<button class="ub-accent' + (c.set.accent === k ? ' on' : '') + '" data-acc="' + k + '" title="' + NS.ACCENTS[k].name + '" style="--c:' + NS.ACCENTS[k].c + '">' + ui.ic('object-select') + '</button>').join('') + '</div>' }) +
        B.group('背景', null, { suffix: '<button class="ub-btn" data-go="fn:add">' + ui.ic('list-add') + '添加图片…</button>',
          after: '<div class="ub-walls">' + NS.art.wallpapers.map(w => '<button class="ub-wall' + (!c.set.wallpaperFile && c.set.wallpaper === w.id ? ' on' : '') + '" data-wp="' + w.id + '" title="' + esc(w.name) + '"><span class="img" style="background-image:url(&quot;' + NS.art.wallpaperUrl(w.id, c.set.dark) + '&quot;)"></span>' + ui.ic('object-select', 'chk') + '</button>').join('') +
            custom.map(p => { let src = ''; try { src = NS.imageSrc(c.S.fs.read(p)); } catch (e) {} return '<button class="ub-wall on custom" title="' + esc(p) + '"><span class="img" style="background-image:url(&quot;' + src + '&quot;)"></span>' + ui.ic('object-select', 'chk') + '</button>'; }).join('') + '</div>' });
    },
    actions: { add: c => NS.fileChooser(c.api, { mode: 'open', title: '选择图片', dir: NS.HOME + '/图片', accept: s => /^image\//.test(s.mime) }).then(p => { if (p) c.S.setOpt('wallpaperFile', p); }) },
    bind(c, el) {
      qa('[data-style]', el).forEach(b => b.addEventListener('click', () => c.S.setOpt('dark', b.getAttribute('data-style') === 'dark')));
      qa('[data-acc]', el).forEach(b => b.addEventListener('click', () => c.S.setOpt('accent', b.getAttribute('data-acc'))));
      qa('[data-wp]', el).forEach(b => b.addEventListener('click', () => c.S.setOpt({ wallpaper: b.getAttribute('data-wp'), wallpaperFile: null })));
    }
  };

  /* ================= Ubuntu 桌面 ================= */
  P['ubuntu-desktop'] = {
    name: 'Ubuntu 桌面', icon: 'preferences-ubuntu-panel', kw: 'dock 程序坞 桌面图标 ubuntu desktop',
    render(c) {
      return B.group('桌面图标', [
          B.sw('desktopHome', '显示个人文件夹', '在桌面上显示个人文件夹', c.set.desktopHome),
          B.sw('desktopTrash', '显示回收站', '在桌面上显示回收站', c.set.desktopTrash),
          B.dd('desktopIconSize', '图标大小', null, [['tiny', '极小'], ['small', '小'], ['standard', '标准'], ['large', '大']], c.set.desktopIconSize),
          B.dd('newIconPos', '新图标的位置', null, [['tl', '左上角'], ['tr', '右上角'], ['bl', '左下角'], ['br', '右下角']], c.set.newIconPos || 'tl')]) +
        B.group('程序坞', [
          B.sw('dockAutohide', '自动隐藏程序坞', '程序坞隐藏，鼠标移到屏幕边缘时显示', c.set.dockAutohide),
          B.sw('dockPanel', '面板模式', '程序坞扩展到屏幕边缘', c.set.dockPanel),
          '<div class="ub-row ub-scale-row"><div class="ub-row-text"><div class="ub-row-title">图标大小</div></div><div class="ub-scale-wrap"><div class="ub-scale-val">' + c.set.dockSize + '</div>' + ui.sliderHtml((c.set.dockSize - 16) / 48).replace('class="ub-scale"', 'class="ub-scale" data-scale="dockSize"') + '</div></div>',
          B.dd('dockPos', '屏幕上的位置', null, [['left', '左'], ['bottom', '底部'], ['right', '右']], c.set.dockPos),
          B.link('配置程序坞行为', '回收站、单击与滚动操作', 'sub:dock')]);
    },
    scales: { dockSize: { input: (c, v) => { const n = Math.round(16 + v * 48); const lab = q('.ub-scale-val'); if (lab) lab.textContent = n; c.S.setOpt('dockSize', n); } } },
    subs: {
      dock: {
        name: '程序坞行为',
        render(c) {
          return B.group('显示', [B.sw('dockTrash', '显示回收站', '在程序坞中显示回收站', c.set.dockTrash)]) +
            B.group('行为', [B.dd('dockClick', '单击操作', '单击正在运行的应用图标时', [['focus', '聚焦、最小化或显示预览'], ['minimize', '最小化或显示预览'], ['previews', '显示窗口预览']], c.set.dockClick || 'focus'),
              B.dd('dockScroll', '滚动操作', '在应用图标上滚动鼠标滚轮时', [['none', '不做任何事'], ['cycle', '在窗口间循环']], c.set.dockScroll || 'none')]);
        }
      }
    }
  };
})();
