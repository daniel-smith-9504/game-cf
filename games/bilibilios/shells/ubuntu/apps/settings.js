/* OSSim · Ubuntu —— 设置（gnome-control-center 46）：框架 + 页面（第一部分）
   页面以数据描述：NS.SETTINGS_PAGES[id] = { name, icon, kw, render(ctx) → html, bind(ctx, el), header, subs } */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  /* ---------------- 行/组 构建器 ---------------- */
  const B = NS.SB = {
    group(title, rows, o) {
      o = o || {};
      return '<div class="ub-group">' + (title || o.desc || o.suffix ? '<div class="ub-group-head"><div class="txt">' + (title ? '<div class="ub-group-title">' + esc(title) + '</div>' : '') + (o.desc ? '<div class="ub-group-desc">' + esc(o.desc) + '</div>' : '') + '</div>' + (o.suffix || '') + '</div>' : '') +
        (rows ? '<div class="ub-list">' + rows.join('') + '</div>' : '') + (o.after || '') + '</div>';
    },
    row(title, sub, suffix, o) {
      o = o || {};
      return '<div class="ub-row' + (o.act ? ' act' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.attrs ? ' ' + o.attrs : '') + '>' + (o.icon ? '<span class="ub-row-icon">' + (o.icon[0] === '<' ? o.icon : ui.ic(o.icon)) + '</span>' : '') +
        '<div class="ub-row-text"><div class="ub-row-title">' + esc(title) + '</div>' + (sub ? '<div class="ub-row-sub">' + esc(sub) + '</div>' : '') + '</div>' + (suffix || '') + '</div>';
    },
    sw(key, title, sub, on, o) { return B.row(title, sub, ui.switchHtml(on, 'data-sw="' + key + '"'), Object.assign({ attrs: 'data-swrow="' + key + '"' }, o)); },
    link(title, sub, target, o) { return B.row(title, sub, (o && o.value ? '<span class="ub-row-value">' + esc(o.value) + '</span>' : '') + ui.ic('go-next', 'ub-row-arrow'), Object.assign({ act: true, attrs: 'data-go="' + target + '"' }, o)); },
    val(title, value, o) { return B.row(title, null, '<span class="ub-row-value">' + esc(value) + '</span>', o); },
    prop(title, value) { return '<div class="ub-row property"><div class="ub-row-text"><div class="ub-row-title">' + esc(title) + '</div><div class="ub-row-sub">' + esc(value) + '</div></div></div>'; },
    dd(key, title, sub, options, value, o) {
      return B.row(title, sub, '<button class="ub-btn flat ub-dd" data-dd="' + key + '" data-opts="' + esc(JSON.stringify(options)) + '" data-val="' + esc(JSON.stringify(value)) + '"></button>', o);
    },
    scale(key, title, value, o) {
      o = o || {};
      return '<div class="ub-row ub-scale-row">' + (o.icon ? '<span class="ub-row-icon">' + ui.ic(o.icon) + '</span>' : '') + '<div class="ub-row-text"><div class="ub-row-title">' + esc(title) + '</div></div>' +
        '<div class="ub-scale-wrap">' + ui.sliderHtml(value).replace('class="ub-scale"', 'class="ub-scale" data-scale="' + key + '"') + (o.marks ? '<div class="ub-scale-marks">' + o.marks.map(m => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') + '</div></div>';
    },
    radio(key, value, title, sub, on, o) { return B.row(title, sub, '', Object.assign({ act: true, icon: '<span class="ub-radio' + (on ? ' on' : '') + '"></span>', attrs: 'data-radio="' + key + '" data-v="' + esc(value) + '"' }, o)); },
    btnRow(label, attrs, o) { return '<div class="ub-row act ub-btn-row' + (o && o.danger ? ' danger' : '') + '" ' + attrs + '><div class="ub-row-text center">' + esc(label) + '</div></div>'; },
    status(icon, t, d) { return '<div class="ub-set-status">' + ui.ic(icon, 'big') + '<div class="t">' + esc(t) + '</div><div class="d">' + esc(d) + '</div></div>'; }
  };

  NS.SETTINGS_PAGES = NS.SETTINGS_PAGES || {};
  const P = NS.SETTINGS_PAGES;
  NS.SETTINGS_ORDER = ['wifi', 'network', 'bluetooth', '-', 'displays', 'sound', 'power', 'multitasking', 'appearance', 'ubuntu-desktop', 'apps', 'notifications', 'search', 'online-accounts', 'sharing', '-', 'mouse', 'keyboard', 'color', 'printers', 'accessibility', 'privacy', 'system'];
  const ALIAS = { display: 'displays', about: 'system/about', users: 'system/users', datetime: 'system/datetime', region: 'system/region' };

  NS.defineApp({
    id: 'settings', name: '设置', icon: 'settings', desc: '控制计算机的各项设置', keywords: ['settings', 'control', 'preferences', 'gnome-control-center', '设置', '控制中心', 'shezhi'],
    w: 1000, h: 690, minW: 640, minH: 420, single: true, winCls: 'ub-settings-win',
    render(body, api, opts) {
      const S = api.S;
      opts = opts || {};
      api.setSidebar(282);
      body.innerHTML = '<div class="ub-split"><div class="ub-sidebar ub-set-side"><div class="ub-set-search"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索设置"></div></div><div class="ub-side-list"></div></div><div class="ub-set-main"><div class="ub-page ub-set-page"></div></div></div>';
      api.hb.side.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="search" title="搜索">' + ui.ic('edit-find') + '</button><span class="ub-set-side-title">设置</span><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      const side = q('.ub-side-list', body), page = q('.ub-set-page', body), sIn = q('.ub-set-search input', body);
      let cur = null, sub = null, filter = '';
      const ctx = { S, api, set: S.set, B, go: id => go(id), refresh: () => render(), ui, NS };

      function paintSide() {
        const fl = filter.toLowerCase();
        side.innerHTML = NS.SETTINGS_ORDER.map(id => {
          if (id === '-') return fl ? '' : '<div class="ub-side-sep"></div>';
          const p = P[id]; if (!p) return '';
          if (fl && (p.name + ' ' + (p.kw || '') + ' ' + id).toLowerCase().indexOf(fl) < 0) return '';
          return '<button class="ub-side-item' + (id === cur ? ' on' : '') + '" data-p="' + id + '">' + ui.ic(p.icon) + '<span>' + esc(p.name) + '</span></button>';
        }).join('') || '<div class="ub-set-noresult">没有结果</div>';
      }
      function go(id) {
        id = ALIAS[id] || id || 'wifi';
        const parts = String(id).split('/');
        if (!P[parts[0]]) parts[0] = 'wifi';
        cur = parts[0]; sub = parts[1] || null;
        if (sub && !(P[cur].subs && P[cur].subs[sub])) sub = null;
        paintSide(); render();
        page.scrollTop = 0;
      }
      function render() {
        const p = P[cur];
        const sp = sub && p.subs && p.subs[sub];
        api.hb.start.innerHTML = sp ? '<button class="ub-btn flat ub-hb-btn" data-a="back" title="返回">' + ui.ic('go-previous') + '</button>' : '';
        const target = sp || p;
        api.setTitle(target.name);
        page.innerHTML = '<div class="ub-clamp' + (target.wide ? ' wide' : '') + '">' + target.render(ctx) + '</div>';
        api.hb.end.innerHTML = target.header ? target.header(ctx) : '';
        bindCommon(page, target);
        bindCommon(api.hb.end, target);
        target.bind && target.bind(ctx, page);
      }
      function bindCommon(el, target) {
        qa('[data-sw]', el).forEach(sw => {
          const key = sw.getAttribute('data-sw');
          ui.bindSwitch(sw, on => { if (target.onSwitch && target.onSwitch(ctx, key, on) !== undefined) return; S.setOpt(key, on); });
        });
        qa('[data-swrow]', el).forEach(r => r.addEventListener('click', e => { if (e.target.closest('.ub-switch')) return; q('.ub-switch', r).click(); }));
        qa('[data-dd]', el).forEach(b => {
          const key = b.getAttribute('data-dd');
          ui.dropdown(b, { options: JSON.parse(b.getAttribute('data-opts')).map(o => Array.isArray(o) ? { value: o[0], label: o[1] } : { value: o, label: String(o) }), value: JSON.parse(b.getAttribute('data-val')),
            onChange: v => { if (target.onDropdown && target.onDropdown(ctx, key, v) !== undefined) return; S.setOpt(key, v); } });
        });
        qa('[data-scale]', el).forEach(sc => {
          const key = sc.getAttribute('data-scale');
          const cfg = (target.scales && target.scales[key]) || {};
          ui.slider(sc, { value: parseFloat(sc.style.getPropertyValue('--v')) || 0, onInput: v => cfg.input && cfg.input(ctx, v), onChange: v => { if (cfg.change) cfg.change(ctx, v); else if (!cfg.input) S.setOpt(key, v); } });
        });
        qa('[data-radio]', el).forEach(r => r.addEventListener('click', () => {
          const key = r.getAttribute('data-radio'), v = r.getAttribute('data-v');
          qa('[data-radio="' + key + '"] .ub-radio', el).forEach(x => x.classList.remove('on'));
          q('.ub-radio', r).classList.add('on');
          if (target.onRadio && target.onRadio(ctx, key, v) !== undefined) return;
          S.setOpt(key, v);
        }));
        qa('[data-go]', el).forEach(r => r.addEventListener('click', e => {
          if (e.target.closest('.ub-switch')) return;
          const g = r.getAttribute('data-go');
          if (g.indexOf('sub:') === 0) { sub = g.slice(4); render(); page.scrollTop = 0; }
          else if (g.indexOf('app:') === 0) api.launch(g.slice(4));
          else if (g.indexOf('fn:') === 0) { target.actions && target.actions[g.slice(3)] && target.actions[g.slice(3)](ctx, r, e); }
          else go(g);
        }));
      }
      side.addEventListener('click', e => { const b = e.target.closest('.ub-side-item'); if (b) go(b.getAttribute('data-p')); });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'back') { sub = null; render(); }
        else if (a === 'search') { const on = !body.classList.contains('searching'); body.classList.toggle('searching', on); b.classList.toggle('checked', on); if (on) setTimeout(() => sIn.focus(), 0); else { sIn.value = ''; filter = ''; paintSide(); } }
        else if (a === 'menu') api.menu([{ label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Ctrl+F  搜索\nAlt+←  返回' }) }, { label: '帮助', action: () => api.launch('help') }, { label: '关于 设置', action: () => api.alert({ title: '设置', body: '46.4（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      sIn.addEventListener('input', () => { filter = sIn.value.trim(); paintSide(); });
      sIn.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = q('.ub-side-item', side); f && f.click(); } if (e.key === 'Escape') { e.stopPropagation(); q('[data-a="search"]', api.hb.side).click(); } });
      body.addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); if (!body.classList.contains('searching')) q('[data-a="search"]', api.hb.side).click(); else sIn.focus(); } if (e.altKey && e.key === 'ArrowLeft' && sub) { sub = null; render(); } });
      const watch = ['dark', 'accent', 'wifi', 'bt', 'airplane', 'power', 'night', 'volume', 'mute', 'dockPos', 'dockSize', 'dockAutohide', 'dockPanel', 'dnd', 'wallpaper', 'wallpaperFile', 'btDevices', 'hostname', 'installed', 'batteryPct'];
      const rer = OSSim.u.debounce(() => {
        if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.ub-set-page input')) return;
        if (q('.ub-scale.dragging', page) || q('.ub-menu', S.el.popups)) return;
        const st = page.scrollTop; render(); page.scrollTop = st;
      }, 80);
      watch.forEach(k => api.on('set:' + k, rer));
      api.win.reopen = o => { if (o && o.page) go(o.page); };
      go(opts.page || 'wifi');
    }
  });

  /* ================= 页面：网络类 ================= */
  const NETS = [['BiliBiliOS-5G', 'network-wireless-signal-excellent', true], ['ChinaNet-7F2A', 'network-wireless-signal-good', true], ['CMCC-家里', 'network-wireless-signal-ok', true], ['TP-LINK_5G_88', 'network-wireless-signal-weak', true], ['Xiaomi_Guest', 'network-wireless-signal-weak', false], ['DIRECT-roku-123', 'network-wireless-signal-none', true]];
  P.wifi = {
    name: 'Wi-Fi', icon: 'network-wireless-signal-excellent', kw: 'wifi 无线 网络 wlan',
    header: c => ui.switchHtml(c.set.wifi && !c.set.airplane, 'data-sw="wifi" title="Wi-Fi"'),
    onSwitch(c, key, on) { if (key === 'wifi') { c.S.setOpt({ wifi: on, airplane: on ? false : c.set.airplane }); return true; } },
    render(c) {
      const on = c.set.wifi && !c.set.airplane;
      let html = B.group(null, [B.sw('airplane', '飞行模式', '禁用 Wi-Fi、蓝牙和移动宽带', c.set.airplane)]);
      if (!on) return html + B.status(c.set.airplane ? 'airplane-mode' : 'network-wireless-offline', c.set.airplane ? '飞行模式已开启' : 'Wi-Fi 已关闭', c.set.airplane ? '启用飞行模式时，Wi-Fi 被禁用。' : '要连接到 Wi-Fi 网络，请先打开 Wi-Fi。');
      html += B.group('可见网络', NETS.map(n => B.row(n[0], n[0] === c.set.wifiNet ? '已连接' : null,
        (n[2] ? ui.ic('dialog-password', 'ub-row-lock') : '') + (n[0] === c.set.wifiNet ? ui.ic('object-select', 'ub-row-check') + '<button class="ub-btn flat circular" data-net-info="1">' + ui.ic('emblem-system') + '</button>' : ''),
        { act: true, icon: n[1], attrs: 'data-net="' + esc(n[0]) + '"' })), { suffix: '<button class="ub-btn flat small" data-go="fn:saved">已保存的网络…</button>' });
      return html;
    },
    actions: { saved: c => c.api.alert({ title: '已保存的网络', body: c.set.wifiNet + '\nChinaNet-7F2A\nCMCC-家里' }) },
    bind(c, el) {
      qa('[data-net]', el).forEach(r => r.addEventListener('click', e => {
        const n = r.getAttribute('data-net');
        if (e.target.closest('[data-net-info]')) {
          c.api.alert({ title: n, html: '<div class="ub-list" style="text-align:left;margin-top:12px">' + B.prop('信号强度', '极好') + B.prop('连接速度', '866 Mb/s (5 GHz)') + B.prop('安全', 'WPA2') + B.prop('IPv4 地址', '192.168.1.105') + B.prop('硬件地址', 'A0:B3:C4:5D:6E:7F') + B.prop('默认路由', '192.168.1.1') + B.prop('DNS', '192.168.1.1') + '</div>', buttons: [{ id: 'ok', label: '关闭', style: 'suggested' }] });
          return;
        }
        if (n === c.set.wifiNet) return;
        const net = NETS.find(x => x[0] === n);
        if (net[2]) c.api.prompt({ title: '需要 Wi-Fi 网络认证', body: '需要密码或加密密钥才能访问 Wi-Fi 网络“' + n + '”。', placeholder: '密码', okLabel: '连接' }).then(pw => { if (pw != null) { c.S.setOpt('wifiNet', n); c.S.notify({ app: '网络', icon: 'png:settings', title: '已连接到“' + n + '”' }); } });
        else c.S.setOpt('wifiNet', n);
      }));
    }
  };
  P.network = {
    name: '网络', icon: 'network-wired', kw: '有线 以太网 vpn 代理 ethernet proxy',
    render() {
      return B.group('有线', [B.row('已连接 - 1000 Mb/s', null, ui.switchHtml(true, 'data-sw="__wired"') + '<button class="ub-btn flat circular" data-go="fn:wired">' + ui.ic('emblem-system') + '</button>')], { suffix: '<button class="ub-btn flat circular" data-go="fn:add">' + ui.ic('list-add') + '</button>' }) +
        B.group('VPN', [B.row('未设置', null, '', { cls: 'dimrow' })], { suffix: '<button class="ub-btn flat circular" data-go="fn:vpn">' + ui.ic('list-add') + '</button>' }) +
        B.group(null, [B.link('网络代理', null, 'fn:proxy', { value: '关' })]);
    },
    onSwitch(c, key, on) { if (key === '__wired') { c.api.toast(on ? '有线连接已启用' : '有线连接已断开'); return true; } },
    actions: {
      wired: c => c.api.alert({ title: '有线', html: '<div class="ub-list" style="text-align:left;margin-top:12px">' + B.prop('连接速度', '1000 Mb/s') + B.prop('IPv4 地址', '192.168.1.42') + B.prop('硬件地址', '52:54:00:12:34:56') + B.prop('默认路由', '192.168.1.1') + B.prop('DNS', '192.168.1.1') + '</div>' }),
      add: c => c.api.toast('没有可添加的有线设备'),
      vpn: c => c.api.alert({ title: '添加 VPN', body: 'OpenVPN\n点到点隧道协议 (PPTP)\nWireGuard\n从文件导入…\n\n（BiliBiliOS 中不支持创建 VPN）' }),
      proxy: c => c.api.alert({ title: '网络代理', body: '自动 / 手动 / 关\n当前：关' })
    }
  };
  P.bluetooth = {
    name: '蓝牙', icon: 'bluetooth-active', kw: 'bluetooth 耳机 鼠标 配对',
    header: c => ui.switchHtml(c.set.bt && !c.set.airplane, 'data-sw="bt" title="蓝牙"'),
    render(c) {
      if (!c.set.bt || c.set.airplane) return B.status('bluetooth-disabled', '蓝牙已关闭', '打开以连接设备并接收文件传输。');
      const devs = c.set.btDevices || {};
      return '<div class="ub-set-hint">可被发现为“' + esc(c.set.hostname) + '”，并允许文件传输。下载的文件可以在“下载”文件夹中找到。</div>' +
        B.group('设备', Object.keys(devs).map(n => B.row(n, null, '<span class="ub-row-value">' + (devs[n] ? '已连接' : '未连接') + '</span>', { act: true, icon: /耳机/.test(n) ? 'audio-headphones' : 'input-mouse', attrs: 'data-bt="' + esc(n) + '"' })).concat([B.row('正在搜索设备…', null, ui.spinner(16), { cls: 'dimrow', icon: 'bluetooth-active' })]));
    },
    bind(c, el) {
      qa('[data-bt]', el).forEach(r => r.addEventListener('click', () => {
        const n = r.getAttribute('data-bt'), d = Object.assign({}, c.set.btDevices);
        d[n] = !d[n];
        c.S.setOpt('btDevices', d);
        c.S.notify({ app: '蓝牙', icon: 'png:settings', title: d[n] ? '已连接“' + n + '”' : '已断开“' + n + '”' });
      }));
    }
  };
})();
