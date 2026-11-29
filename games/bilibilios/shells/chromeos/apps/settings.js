/* ===========================================================
   ChromeOS · apps/settings.js —— 设置：框架 + 网络 / 蓝牙 / 设备（显示、键盘、触控板、声音）/ 无障碍
   页面定义：NS.settingsPageDefs[id] = { name, icon, keywords, render(el, S, api) }（settings2.js 里还有更多页面）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const defs = NS.settingsPageDefs = {};
  NS.settingsOrder = ['network', 'bluetooth', 'device', 'personal', 'privacy', 'apps', 'linux', 'a11y', 'system', 'accounts', 'about'];
  NS.settingsPages = [];

  /* 行：标题 + 说明 + 右侧控件 */
  NS.sRow = (title, sub, ctl, attrs) => '<div class="st-row" ' + (attrs || '') + '><div class="st-tx"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><div class="st-ct">' + (ctl || '') + '</div></div>';
  NS.sCard = (title, rows) => (title ? '<div class="st-sec">' + title + '</div>' : '') + '<div class="st-card">' + rows + '</div>';
  NS.sOpts = (opts, cur, key) => '<select class="cr-select" data-k="' + key + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
  NS.defSettings = (id, d) => { defs[id] = d; NS.settingsPages.push({ id, name: d.name, icon: d.icon, keywords: d.keywords || '' }); (d.sub || []).forEach(s => NS.settingsPages.push({ id, name: s[0], icon: d.icon, keywords: s[1] || '' })); };
  /* 通用绑定：data-sw="设置键" 开关；data-k="键" 下拉；data-sl="键" 滑块 */
  NS.sBind = function (el, S, repaint) {
    el._sbR = repaint;
    if (!el._sb) el.addEventListener('change', e => {
      const repaint = el._sbR;
      const sw = e.target.closest('[data-sw]');
      if (sw) { const k = sw.getAttribute('data-sw'), v = e.target.checked; if (/^(a11y|perm)./.test(k)) { const g = k.split('.')[0], a = Object.assign({}, S.set[g]); a[k.split('.')[1]] = v; S.setKey(g, a); } else S.setKey(k, v); repaint && repaint(); return; }
      const sel = e.target.closest('select[data-k]');
      if (sel) { let v = sel.value; if (/^(displayScale|nightTemp)$/.test(sel.getAttribute('data-k'))) v = +v; S.setKey(sel.getAttribute('data-k'), v); repaint && repaint(); }
    });
    el._sb = true;
    qa('[data-sl]', el).forEach(s => { const k = s.getAttribute('data-sl'); NS.ui.slider(s, { value: S.set[k], min: +s.getAttribute('data-min') || 0, onInput: v => { S.set[k] = v; if (k === 'volume') S.set.muted = v === 0; S.save(); S.emit('set', k); } }); });
  };
  const sw = (on, key) => NS.ui.sw(on, 'data-sw="' + key + '"');

  NS.defSettings('network', { name: '网络', icon: 'wifi', keywords: 'wifi wi-fi 无线 飞行模式 network', sub: [['Wi-Fi', 'wifi 无线网络'], ['飞行模式', 'airplane']],
    render(el, S) {
      const s = S.set, ap = '<div class="st-ap">';
      el.innerHTML = NS.sCard('', NS.sRow('Wi-Fi', s.wifi ? '已开启' : '已关闭', sw(s.wifi, 'wifi')) + NS.sRow('飞行模式', '关闭所有无线连接', sw(s.airplane, 'airplane'))) +
        (s.wifi && !s.airplane ? NS.sCard('可用网络', NS.NETS.map(n => NS.sRow(esc(n.n), (s.wifiNet === n.n ? '已连接' : s.knownNets.indexOf(n.n) >= 0 ? '已保存' : n.lock ? '已加密' : '开放网络'), s.wifiNet === n.n ? '<button class="cr-btn tonal sm" data-dis="' + esc(n.n) + '">断开连接</button>' : '<button class="cr-btn text sm" data-con="' + esc(n.n) + '">连接</button>' + (s.knownNets.indexOf(n.n) >= 0 ? '<button class="cr-btn text sm" data-forget="' + esc(n.n) + '">忘记</button>' : ''))).join('')) : '');
      void ap;
      el.onclick = e => {
        const c = e.target.closest('[data-con]'), d = e.target.closest('[data-dis]'), f = e.target.closest('[data-forget]');
        if (c) { const n = NS.NETS.find(x => x.n === c.getAttribute('data-con')); if (n.lock && s.knownNets.indexOf(n.n) < 0) S.joinWifi(n); else { S.setKey('wifiNet', n.n); S.toast('已连接到“' + n.n + '”', { icon: 'wifi' }); } }
        else if (d) { S.setKey('wifiNet', ''); } else if (f) { const n = f.getAttribute('data-forget'); S.setKey('knownNets', s.knownNets.filter(x => x !== n)); if (s.wifiNet === n) S.setKey('wifiNet', ''); }
      };
      const again = k => { if (/^(wifi|wifiNet|airplane|knownNets)$/.test(k)) NS.settingsPageDefs.network.render(el, S); };
      NS.sBind(el, S, () => {});
      return S.on('set', again);
    } });

  NS.defSettings('bluetooth', { name: '蓝牙', icon: 'bluetooth', keywords: 'bluetooth 蓝牙 鼠标 耳机 键盘',
    render(el, S) {
      const s = S.set;
      el.innerHTML = NS.sCard('', NS.sRow('蓝牙', s.bt ? '已开启' : '已关闭', sw(s.bt, 'bt'))) + (s.bt ? NS.sCard('设备', NS.BT.map(d => NS.sRow(ic(d.i) + ' ' + esc(d.n), s.btDevices[d.id] ? '已连接' : '未连接', '<button class="cr-btn ' + (s.btDevices[d.id] ? 'tonal' : 'text') + ' sm" data-bt="' + d.id + '">' + (s.btDevices[d.id] ? '断开连接' : '连接') + '</button>')).join('')) : '');
      el.onclick = e => { const b = e.target.closest('[data-bt]'); if (!b) return; const id = b.getAttribute('data-bt'), m = Object.assign({}, s.btDevices); m[id] = !m[id]; S.setKey('btDevices', m); };
      NS.sBind(el, S);
      return S.on('set', k => { if (/^(bt|btDevices)$/.test(k)) NS.settingsPageDefs.bluetooth.render(el, S); });
    } });

  NS.defSettings('device', { name: '设备', icon: 'laptop_chromebook', keywords: '显示 亮度 夜灯 缩放 音量 键盘 触控板 鼠标 声音 display', sub: [['显示器', '亮度 分辨率 缩放 夜灯'], ['声音', '音量 静音'], ['触控板', '自然滚动 鼠标 滚轮'], ['键盘', '按键重复']],
    render(el, S) {
      const s = S.set;
      el.innerHTML = NS.sCard('显示', NS.sRow('亮度', '', '<div class="cr-slider st-sl" data-sl="brightness" data-min="5"></div>') + NS.sRow('显示器缩放', '调整界面元素的大小', NS.sOpts([[90, '90%'], [100, '100%（默认）'], [110, '110%'], [125, '125%']], s.displayScale, 'displayScale')) +
        NS.sRow('夜灯', '让屏幕颜色变暖，减少蓝光', sw(s.night, 'night')) + (s.night ? NS.sRow('色温', '', '<div class="cr-slider st-sl" data-sl="nightTemp"></div>') : '')) +
        NS.sCard('声音', NS.sRow('输出音量', '', '<div class="cr-slider st-sl" data-sl="volume"></div>') + NS.sRow('静音', '', sw(s.muted, 'muted')) + NS.sRow('试听', '播放一段提示音', '<button class="cr-btn tonal sm" data-snd="1">播放</button>')) +
        NS.sCard('触控板和鼠标', NS.sRow('自然滚动', '内容跟随手指方向滚动（滚轮方向反转）', sw(s.naturalScroll, 'naturalScroll'))) +
        NS.sCard('键盘', NS.sRow('启用自动重复', '按住按键时重复输入；关闭后按住只输入一次', sw(s.keyRepeat, 'keyRepeat')));
      NS.sBind(el, S, () => { const t = el.parentNode.scrollTop; NS.settingsPageDefs.device.render(el, S); el.parentNode.scrollTop = t; });
      el.onclick = e => { if (e.target.closest('[data-snd]')) S.sound('notify'); };
    } });

  NS.defSettings('a11y', { name: '无障碍', icon: 'accessibility_new', keywords: '高对比度 光标 灰度 大号文字 减少动画 ChromeVox 朗读 accessibility',
    render(el, S) {
      const a = S.set.a11y;
      el.innerHTML = NS.sCard('显示', NS.sRow('高对比度模式', '加深边框与分隔线', sw(a.contrast, 'a11y.contrast')) + NS.sRow('大号鼠标光标', '', sw(a.cursor, 'a11y.cursor')) + NS.sRow('灰度显示', '以黑白色调显示界面', sw(a.mono, 'a11y.mono')) + NS.sRow('大号文字', '', sw(a.bigText, 'a11y.bigText')) + NS.sRow('减少动画', '', sw(a.reduceMotion, 'a11y.reduceMotion'))) +
        NS.sCard('屏幕阅读', NS.sRow('ChromeVox（语音反馈）', '点按或聚焦控件时朗读文字（使用本机语音）', sw(a.vox, 'a11y.vox')));
      NS.sBind(el, S, () => {});
    } });

  /* ---------- 框架 ---------- */
  NS.defineApp({
    id: 'settings', name: '设置', w: 960, h: 640, minW: 640, minH: 420, single: true, keywords: ['settings', 'shezhi', '偏好', '设置'],
    reuse(win, opts) { if (win.api.nav) win.api.nav(opts.page || 'network', opts); },
    render(body, api) {
      const S = api.S; let page = null, cleanup = null;
      body.classList.add('cr-settings');
      body.innerHTML = '<div class="se-side"><label class="se-search">' + ic('search') + '<input placeholder="搜索设置" spellcheck="false"></label><div class="se-nav"></div></div><div class="se-main"><div class="se-h"></div><div class="se-c"></div></div>';
      const nav = q('.se-nav', body), main = q('.se-c', body), hd = q('.se-h', body), inp = q('.se-search input', body);
      const order = () => NS.settingsOrder.filter(id => defs[id]);
      function drawNav() { nav.innerHTML = order().map(id => '<div class="se-n' + (page === id ? ' on' : '') + '" data-p="' + id + '">' + ic(defs[id].icon) + '<span>' + defs[id].name + '</span></div>').join(''); }
      function nav2(id, opts) {
        if (!defs[id]) id = 'network'; if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
        page = id; main.innerHTML = ''; main.scrollTop = 0; hd.textContent = defs[id].name; drawNav(); inp.value = '';
        const box = h('<div class="se-box"></div>'); main.appendChild(box);
        const r = defs[id].render(box, S, api, opts || {}); if (typeof r === 'function') cleanup = r;
      }
      api.nav = nav2;
      function search(t) {
        t = t.trim().toLowerCase(); if (!t) { nav2(page || 'network'); return; }
        const rs = NS.settingsPages.filter(p => (p.name + ' ' + p.keywords).toLowerCase().indexOf(t) >= 0);
        hd.textContent = '搜索结果'; main.innerHTML = '<div class="se-box">' + (rs.length ? '<div class="st-card">' + rs.map(p => NS.sRow(ic(p.icon) + ' ' + esc(p.name), esc(defs[p.id].name), '', 'data-go="' + p.id + '"')).join('') + '</div>' : '<div class="cr-empty-page"><div class="t">没有找到相关设置</div></div>') + '</div>';
      }
      inp.addEventListener('input', () => search(inp.value));
      body.addEventListener('click', e => { const n = e.target.closest('.se-n'); if (n) nav2(n.getAttribute('data-p')); const g = e.target.closest('[data-go]'); if (g) nav2(g.getAttribute('data-go'));
        /* 和真机一样：点开关所在的整行也能切换 */
        const r = !n && !g && e.target.closest('.st-row'); if (r && !e.target.closest('input,button,select,label,a,.cr-slider,img')) { const s = r.querySelectorAll('.cr-switch input'); if (s.length === 1) s[0].click(); } });
      api.onClose(() => { if (cleanup) { try { cleanup(); } catch (e) {} } });
      nav2(api.opts.page || 'network', api.opts);
    }
  });
})();
