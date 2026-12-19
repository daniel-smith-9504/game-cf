/* OSSim · Ubuntu —— 设置页面（第三部分）：应用、通知、搜索、共享、鼠标、键盘、颜色、打印机、无障碍、隐私、系统 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const P = NS.SETTINGS_PAGES, B = NS.SB;
  const appIc = icon => '<img class="ub-row-appic" src="' + ui.appIconUrl(icon) + '">';
  const sortApps = () => NS.allApps().slice().sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  NS.INPUT_SOURCES = { zh: '汉语', pinyin: '中文（智能拼音）', us: '英语（美国）', jp: '日语（Anthy）', kr: '韩语（Hangul）', wubi: '中文（五笔）' };
  const RO = (t, v, sub) => B.row(t, sub || null, '<span class="ub-row-value">' + esc(v) + '</span>');

  P.apps = {
    name: '应用', icon: 'preferences-desktop-apps', kw: 'apps 应用 默认应用 卸载',
    render() {
      return B.group(null, [B.link('默认应用', '打开各类文件时使用的应用', 'sub:defaults')]) +
        B.group('已安装的应用', sortApps().map(a => B.link(a.name, a.store ? '来自应用中心' : '系统应用', 'fn:app', { icon: appIc(a.icon), attrs: 'data-go="fn:app" data-app="' + esc(a.id) + '"' })));
    },
    actions: {
      app(c, r) {
        const id = r.getAttribute('data-app'), a = NS.appDef(id);
        c.api.alert({ title: a.name, html: '<div class="ub-list" style="text-align:left;margin-top:12px">' + B.row('通知', '允许此应用显示通知横幅', ui.switchHtml(c.set.appNotif[id] !== false)) + B.prop('来源', a.store ? '应用中心（Snap）' : '系统预装') + '</div>',
          buttons: (a.store ? [{ id: 'rm', label: '卸载', style: 'destructive' }] : []).concat([{ id: 'ac', label: '在应用中心中查看' }, { id: 'ok', label: '关闭', style: 'suggested' }]),
          extra: d => ui.bindSwitch(q('.ub-switch', d), on => { const m = Object.assign({}, c.set.appNotif); m[id] = on; c.S.setOpt('appNotif', m); }) })
          .then(r2 => { if (r2 === 'ac') c.api.launch('app-center', { app: id }); else if (r2 === 'rm') { c.S.uninstallStoreApp(a.sid); c.refresh(); } });
      }
    },
    subs: {
      defaults: {
        name: '默认应用',
        render() { return B.group(null, [['网页', 'firefox'], ['文本文件', 'text-editor'], ['音乐', 'rhythmbox'], ['视频', 'videos'], ['照片', 'image-viewer'], ['文件夹', 'files']].map(x => B.row(x[0], null, '<span class="ub-dd-static">' + appIc(NS.apps[x[1]].icon) + '<span>' + esc(NS.apps[x[1]].name) + '</span></span>'))); }
      }
    }
  };
  P.notifications = {
    name: '通知', icon: 'preferences-system-notifications', kw: 'notifications 通知 请勿打扰 横幅',
    render(c) {
      return B.group(null, [B.sw('dnd', '请勿打扰', '启用后不再弹出通知横幅（仍会记录在通知列表中）', c.set.dnd), B.sw('notifLock', '锁屏通知', '在锁屏上显示通知', c.set.notifLock)]) +
        B.group('应用通知', sortApps().map(a => B.row(a.name, null, ui.switchHtml(c.set.appNotif[a.id] !== false, 'data-an="' + esc(a.id) + '"'), { icon: appIc(a.icon) })), { desc: '关闭后，该应用的通知将不再显示。' });
    },
    bind(c, el) { qa('[data-an]', el).forEach(sw => ui.bindSwitch(sw, on => { const m = Object.assign({}, c.set.appNotif); m[sw.getAttribute('data-an')] = on; c.S.setOpt('appNotif', m); })); }
  };
  P.search = {
    name: '搜索', icon: 'system-search', kw: 'search 搜索 概览',
    render(c) {
      const sp = c.set.searchProv || {};
      return '<div class="ub-set-hint">在活动概览中输入即可搜索。可以选择显示哪些类型的结果。</div>' +
        B.group('搜索结果', [['apps', '应用', 'app-center'], ['settings', '设置', 'settings'], ['files', '文件', 'files'], ['calc', '计算器', 'calculator']].map(p => B.row(p[1], null, ui.switchHtml(sp[p[0]] !== false, 'data-sp="' + p[0] + '"'), { icon: appIc(p[2]) })));
    },
    bind(c, el) { qa('[data-sp]', el).forEach(sw => ui.bindSwitch(sw, on => { const m = Object.assign({}, c.set.searchProv); m[sw.getAttribute('data-sp')] = on; c.S.setOpt('searchProv', m); })); }
  };
  P.sharing = {
    name: '共享', icon: 'preferences-system-sharing', kw: 'sharing 共享 设备名 hostname',
    render(c) { return '<div class="ub-set-hint">设备名称用于在网络和蓝牙中识别此计算机，也会显示在终端提示符中。</div>' + B.group(null, [B.row('设备名称', null, '<span class="ub-row-value">' + esc(c.set.hostname) + '</span>' + ui.ic('document-edit', 'ub-row-arrow'), { act: true, attrs: 'data-go="fn:name"' })]); },
    actions: { name: c => renameHost(c) }
  };
  function renameHost(c) {
    c.api.prompt({ title: '重命名设备', body: '只能包含字母、数字和连字符。', value: c.set.hostname, okLabel: '重命名' }).then(v => {
      v = (v || '').trim().replace(/[^\w.-]/g, '-'); if (!v) return;
      c.S.setOpt('hostname', v); try { c.S.fs.write('/etc/hostname', v + '\n'); } catch (e) {}
      c.refresh();
    });
  }
  P.mouse = {
    name: '鼠标和触摸板', icon: 'input-mouse', kw: 'mouse touchpad 鼠标 触摸板 滚动',
    render(c) {
      return B.group('滚动方向', [B.radio('naturalScroll', 'trad', '传统', '滚动会移动视图', !c.set.naturalScroll), B.radio('naturalScroll', 'nat', '自然', '滚动会移动内容，类似触屏', c.set.naturalScroll)]) +
        B.group('测试设置', null, { after: '<div class="ub-mouse-test"><div class="pad" tabindex="0"><span class="hint">在此区域单击、双击或滚动</span><span class="ev"></span></div></div>' }) +
        '<div class="ub-set-hint">未检测到触摸板。</div>';
    },
    onRadio(c, key, v) { if (key === 'naturalScroll') { c.S.setOpt('naturalScroll', v === 'nat'); return true; } },
    bind(c, el) {
      const pad = q('.ub-mouse-test .pad', el), ev = q('.ev', pad);
      const show = (t, cls) => { ev.textContent = t; pad.className = 'pad ' + cls; clearTimeout(pad._t); pad._t = setTimeout(() => { pad.className = 'pad'; ev.textContent = ''; }, 900); };
      pad.addEventListener('click', e => { if (e.detail === 1) show('单击', 'c1'); });
      pad.addEventListener('dblclick', () => show('双击', 'c2'));
      pad.addEventListener('contextmenu', e => { e.preventDefault(); show('右键单击', 'c3'); });
      pad.addEventListener('wheel', e => { e.preventDefault(); show(e.deltaY < 0 ? '向上滚动' : '向下滚动', 'c4'); }, { passive: false });
    }
  };
  P.keyboard = {
    name: '键盘', icon: 'input-keyboard', kw: 'keyboard 键盘 输入法 快捷键 拼音 input method shortcut',
    render(c) {
      const src = c.set.inputSources || ['zh', 'pinyin'];
      return B.group('输入源', src.map((s, i) => B.row(NS.INPUT_SOURCES[s] || s, i === 0 ? '默认' : null, '<button class="ub-btn flat circular" data-src="' + i + '">' + ui.ic('view-more') + '</button>', { icon: 'preferences-desktop-locale' })).concat([B.btnRow('+ 添加输入源…', 'data-go="fn:add"')]), { desc: '在顶栏的输入法指示器中切换。' }) +
        B.group('键盘快捷键', [B.link('查看快捷键', null, 'fn:sc')]);
    },
    actions: {
      add(c, r) {
        const have = c.set.inputSources || ['zh', 'pinyin'];
        c.api.menu(Object.keys(NS.INPUT_SOURCES).filter(k => !have.includes(k)).map(k => ({ label: NS.INPUT_SOURCES[k], action: () => { c.S.setOpt('inputSources', have.concat(k)); c.refresh(); } })), { anchor: r, side: 'bottom', align: 'center', gap: 4 });
      },
      sc: c => c.api.alert({ title: '键盘快捷键', body: 'Super  活动概览（也可用 Alt+F1）\nSuper+A  显示应用\nCtrl+Alt+T  终端\nSuper+L / Ctrl+Alt+L  锁定屏幕\nCtrl+Alt+Del  注销\nCtrl+Alt+← / →  切换工作区\nPrint  截图（Shift 全屏，Alt 当前窗口）\nAlt+F4  关闭窗口\nSuper+↑ / ↓  最大化 / 还原\nSuper+D  显示桌面\nSuper+V  通知列表' })
    },
    bind(c, el) {
      qa('[data-src]', el).forEach(b => b.addEventListener('click', () => {
        const i = +b.getAttribute('data-src'), l = (c.set.inputSources || ['zh', 'pinyin']).slice();
        const mv = d => { const j = i + d; [l[i], l[j]] = [l[j], l[i]]; c.S.setOpt('inputSources', l); c.refresh(); };
        c.api.menu([{ label: '上移', disabled: i === 0, action: () => mv(-1) }, { label: '下移', disabled: i === l.length - 1, action: () => mv(1) }, { sep: true }, { label: '移除', disabled: l.length < 2, action: () => { l.splice(i, 1); c.S.setOpt('inputSources', l); c.refresh(); } }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      }));
    }
  };
  P.color = { name: '颜色', icon: 'preferences-color', kw: 'color 颜色 icc', render: () => '<div class="ub-set-hint">每个设备都使用默认的颜色配置文件。</div>' + B.group(null, [RO('内置显示器', 'sRGB'), RO('笔记本摄像头', '未校准')]) };
  P.printers = { name: '打印机', icon: 'printer', kw: 'printer 打印机', render: () => B.status('printer', '没有打印机', '未检测到本地或网络打印机。') };
  P.accessibility = {
    name: '无障碍', icon: 'preferences-desktop-accessibility', kw: 'accessibility 无障碍 大号文本 对比度 动画 滚动条',
    render(c) {
      return B.group(null, [B.sw('a11yMenu', '无障碍菜单', '在顶栏中显示无障碍菜单', !!c.set.a11yMenu)]) +
        B.group('视觉', [B.sw('hiContrast', '高对比度', '提高前景和背景的对比度', c.set.hiContrast), B.sw('animations', '动画效果', '启用窗口与概览动画', c.set.animations), B.sw('largeText', '大号文本', '放大界面文字', c.set.largeText), B.sw('bigScroll', '总是显示滚动条', '显示更宽、始终可见的滚动条', !!c.set.bigScroll)]);
    }
  };

  /* ================= 隐私和安全 ================= */
  P.privacy = {
    name: '隐私和安全', icon: 'preferences-system-privacy', kw: 'privacy 隐私 安全 屏幕锁定 回收站 历史',
    render(c) {
      return B.group(null, [B.link('屏幕锁定', c.set.screenLock ? '自动锁定已开启' : '自动锁定已关闭', 'sub:lock', { icon: 'system-lock-screen' }), B.link('文件历史和回收站', '最近使用的文件、回收站与临时文件', 'sub:history', { icon: 'user-trash' }), B.link('设备安全', '安全启动已启用', 'sub:security', { icon: 'dialog-password' })]);
    },
    subs: {
      lock: {
        name: '屏幕锁定',
        render: c => '<div class="ub-set-hint">屏幕锁定可以在您离开时保护您的隐私。</div>' + B.group(null, [B.dd('blankDelay', '黑屏延迟', '屏幕关闭前的非活动时长', [[60, '1 分钟'], [120, '2 分钟'], [300, '5 分钟'], [900, '15 分钟'], [0, '从不']], c.set.blankDelay), B.sw('screenLock', '自动屏幕锁定', '屏幕关闭后锁定屏幕', c.set.screenLock), B.dd('lockDelay', '自动屏幕锁定延迟', '屏幕关闭后到锁定的时间', [[0, '屏幕关闭时'], [30, '30 秒'], [60, '1 分钟'], [300, '5 分钟']], c.set.lockDelay), B.sw('notifLock', '锁屏通知', null, c.set.notifLock)]) + '<div class="ub-center"><button class="ub-btn pill" data-go="fn:lock">立即锁定屏幕</button></div>',
        actions: { lock: c => NS.screens.lock(c.S) }
      },
      history: {
        name: '文件历史和回收站',
        render: c => B.group('文件历史', [B.sw('fileHistory', '文件历史', '记住最近使用的文件（显示在“文件 → 最近”中）', c.set.fileHistory !== false), B.btnRow('清除历史…', 'data-go="fn:clearhist"', { danger: true })]) +
          B.group('回收站和临时文件', [B.btnRow('清空回收站…', 'data-go="fn:empty"', { danger: true }), B.btnRow('删除临时文件…', 'data-go="fn:tmp"', { danger: true })]),
        onSwitch(c, key, on) { if (key === 'fileHistory') { c.S.setOpt('fileHistory', on); if (!on) c.S.setOpt('recent', []); return true; } },
        actions: {
          clearhist: c => c.api.alert({ title: '清除文件历史？', body: '最近使用的文件列表将被清空。', buttons: [{ id: 'c', label: '取消' }, { id: 'x', label: '清除历史', style: 'destructive' }] }).then(r => { if (r === 'x') { c.S.setOpt('recent', []); c.api.toast('已清除文件历史'); } }),
          empty: c => NS.confirmEmptyTrash(c.S),
          tmp: c => { const fs = c.S.fs; let n = 0; try { fs.list('/tmp', null, { hidden: true }).forEach(s => { fs.rm(s.path, { recursive: true, force: true }); n++; }); } catch (e) {} c.api.toast(n ? '已删除 ' + n + ' 个临时文件' : '没有临时文件'); }
        }
      },
      security: { name: '设备安全', render: () => B.group(null, [RO('安全启动', '已启用'), RO('TPM', '2.0'), RO('磁盘加密', '未启用'), RO('固件更新', '最新')]) }
    }
  };

  /* ================= 系统 ================= */
  P.system = {
    name: '系统', icon: 'emblem-system', kw: 'system 系统 关于 语言 区域 日期 时间 用户 about region users',
    render() {
      return B.group(null, [B.link('区域与语言', '系统语言和本地化', 'sub:region', { icon: 'preferences-desktop-locale' }), B.link('日期和时间', '时钟格式与日历', 'sub:datetime', { icon: 'preferences-system-time' }),
        B.link('用户', '账户、密码与自动登录', 'sub:users', { icon: 'system-users' }), B.link('软件更新', '系统更新', 'app:app-center', { icon: 'software-updates' }), B.link('关于', '设备名称、系统详细信息与硬件', 'sub:about', { icon: 'help-about' })]);
    },
    subs: {
      region: { name: '区域与语言', render: () => B.group('您的账户', [RO('语言', '汉语（中国）'), RO('格式', '中国')]) + B.group('登录界面', [RO('语言', '汉语（中国）'), RO('格式', '中国')]) },
      datetime: {
        name: '日期和时间',
        render: c => B.group(null, [RO('日期和时间', OSSim.u.fmtDate(new Date(), 'YYYY年M月D日 HH:mm')), RO('时区', 'CST（上海，中国）')], { desc: '时间与浏览器所在电脑同步。' }) +
          B.group('时钟和日历', [B.dd('h24', '时间格式', null, [[true, '24 小时制'], [false, '上午/下午']], c.set.h24), B.sw('clockWeekday', '星期', '在顶栏时钟中显示星期', c.set.clockWeekday), B.sw('clockDate', '日期', '在顶栏时钟中显示日期', c.set.clockDate), B.sw('clockSeconds', '秒', '在顶栏时钟中显示秒', c.set.clockSeconds), B.sw('weekNum', '周数', '在顶栏日历中显示周数', !!c.set.weekNum)])
      },
      users: {
        name: '用户',
        render: c => '<div class="ub-user-head"><span class="ub-avatar big">' + NS.art.avatar() + '</span><div class="nm">' + esc(c.S.user.full) + '</div><div class="dim">管理员</div></div>' +
          B.group(null, [B.row('全名', null, '<span class="ub-row-value">' + esc(c.S.user.full) + '</span>' + ui.ic('document-edit', 'ub-row-arrow'), { act: true, attrs: 'data-go="fn:name"' }), RO('用户名', c.S.user.name), B.link('密码', c.set.password ? '已设置' : '未设置（任意密码均可登录）', 'fn:pw'), B.sw('autoLogin', '自动登录', '开机时跳过登录界面', !!c.set.autoLogin)]),
        actions: {
          name: c => c.api.prompt({ title: '更改全名', value: c.S.user.full, okLabel: '更改' }).then(v => { v = (v || '').trim(); if (!v) return; c.S.setOpt('fullName', v); c.S.user.full = v; c.refresh(); }),
          pw: c => c.api.alert({ title: '更改密码', html: (c.set.password ? '<input class="ub-entry ub-alert-entry" type="password" data-p="old" placeholder="当前密码">' : '') + '<input class="ub-entry ub-alert-entry" type="password" data-p="new" placeholder="新密码（留空则取消密码）"><input class="ub-entry ub-alert-entry" type="password" data-p="re" placeholder="确认新密码"><div class="ub-alert-hint pwmsg"></div>',
            buttons: [{ id: 'c', label: '取消' }, { id: 'ok', label: '更改', style: 'suggested' }], extra: d => { c._pwd = d; } }).then(r => {
            if (r !== 'ok') return;
            const d = c._pwd, v = k => { const e = q('[data-p="' + k + '"]', d); return e ? e.value : ''; };
            if (c.set.password && v('old') !== c.set.password) { c.api.alert({ title: '无法更改密码', body: '当前密码不正确。' }); NS.audio.beep(c.set.alertSound); return; }
            if (v('new') !== v('re')) { c.api.alert({ title: '无法更改密码', body: '两次输入的新密码不一致。' }); return; }
            c.S.setOpt('password', v('new') || null); c.api.toast(v('new') ? '密码已更改，登录和解锁时需要输入' : '已取消密码'); c.refresh();
          })
        }
      },
      about: {
        name: '关于',
        render(c) {
          const used = c.S.fs.usage('/');
          return '<div class="ub-about-logo"><span class="cof">' + NS.art.cof({ color: '#E95420' }) + '</span><span class="word">ubuntu</span></div>' +
            B.group(null, [B.row('设备名称', null, '<span class="ub-row-value">' + esc(c.set.hostname) + '</span>' + ui.ic('go-next', 'ub-row-arrow'), { act: true, attrs: 'data-go="fn:name"' })]) +
            B.group(null, [B.prop('操作系统', 'Ubuntu 24.04.1 LTS'), B.prop('硬件型号', 'BiliBiliOS 虚拟平台'), B.prop('处理器', '12th Gen Intel® Core™ i5-1240P × 4'), B.prop('内存', '8.0 GiB'), B.prop('磁盘容量', '64.0 GB（已用 ' + ui.fmtSize(18.6e9 + used) + '）')]) +
            B.group(null, [B.link('系统详细信息', null, 'sub:details')]) +
            '<div class="ub-about-note">本界面为 BiliBiliOS 的 Ubuntu 界面复刻学习作品，与 Canonical Ltd. 及 GNOME 基金会无关；不含任何真实系统文件。<br>Ubuntu 是 Canonical Ltd. 的注册商标。图标来自 Yaru 图标主题（CC BY-SA 4.0）。</div>';
        },
        actions: { name: c => renameHost(c) }
      },
      details: {
        name: '系统详细信息',
        render: c => B.group('软件', [B.prop('固件版本', 'BiliBiliOS 1.0.0（2024-04-01）'), B.prop('操作系统名称', 'Ubuntu 24.04.1 LTS'), B.prop('操作系统类型', '64 位'), B.prop('GNOME 版本', '46'), B.prop('窗口系统', 'Wayland'), B.prop('内核版本', 'Linux ' + NS.KERNEL), B.prop('虚拟化层级', OSSim.vm && OSSim.vm.depth ? '第 ' + OSSim.vm.depth + ' 层虚拟机' : '物理机（最外层）')]) +
          B.group('硬件', [B.prop('硬件型号', 'BiliBiliOS 虚拟平台'), B.prop('内存', '8.0 GiB'), B.prop('处理器', '12th Gen Intel® Core™ i5-1240P × 4'), B.prop('显卡', 'Intel® Iris® Xe Graphics (ADL GT2)'), B.prop('磁盘容量', '64.0 GB'), B.prop('分辨率', Math.round(c.S.ctx.screen.w) + ' × ' + Math.round(c.S.ctx.screen.h))]) +
          '<div class="ub-center"><button class="ub-btn" data-go="fn:copy">' + ui.ic('edit-copy') + '复制</button></div>',
        actions: { copy: c => { try { navigator.clipboard.writeText('Ubuntu 24.04.1 LTS, GNOME 46, Linux ' + NS.KERNEL); c.api.toast('已复制到剪贴板'); } catch (e) { c.api.toast('无法访问剪贴板'); } } }
      }
    }
  };
})();
