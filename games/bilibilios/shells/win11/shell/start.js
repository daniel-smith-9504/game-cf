/* Win11 · 开始菜单：已固定 / 推荐 / 所有应用 / 搜索 / 用户与电源  sys.start */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  const DEF_PINS = ['edge', 'word', 'excel', 'powerpoint', 'explorer', 'hyperv', 'store', 'settings', 'notepad', 'calc', 'paint', 'photos', 'clock', 'terminal', 'taskmgr'];

  /* 所有应用（系统应用 + 已安装的商店应用） */
  NS.allApps = function (sys) {
    const out = Object.keys(NS.apps).map(id => NS.apps[id]).filter(d => d.start !== false);
    let ids = []; try { ids = OSSim.storeApps.installed('win11'); } catch (e) {}
    ids.forEach(id => { const d = NS.storeDef(sys, id); if (d) out.push(d); });
    return out;
  };
  const letter = d => { if (d.py) return d.py[0].toUpperCase(); const c = d.name[0].toUpperCase(); return /[A-Z]/.test(c) ? c : /[0-9]/.test(c) ? '#' : '#'; };

  NS.mkStart = function (sys) {
    const { ctx, ui, store } = sys;
    const el = sys.sysScope(h('<div class="w11-start w11-acrylic"></div>'));
    sys.overlay.appendChild(el);
    let open = false, view = 'pins', pins = store.get('startpins', DEF_PINS), q = '';
    const defOf = id => NS.apps[id] || (/^sa-/.test(id) ? NS.storeDef(sys, id.slice(3)) : null);
    const ico = (d, s) => NS.defIcon(d, s);

    function pos() {
      const left = sys.prefs().taskAlign === 'left';
      el.style.left = left ? '12px' : Math.round((sys.root.clientWidth - 640) / 2) + 'px';
      el.style.bottom = (sys.barH() + 12) + 'px';
    }
    function pinsHtml() {
      return '<div class="st-sec"><b>已固定</b><button class="st-more" data-a="all">所有应用' + NS.gl('chev-r', 12) + '</button></div><div class="st-grid">' +
        pins.map(defOf).filter(Boolean).map(d => '<button class="st-app" data-id="' + d.id + '">' + ico(d, 30) + '<span>' + esc(d.name) + '</span></button>').join('') + '</div>' +
        '<div class="st-sec"><b>推荐</b></div>' + recHtml();
    }
    function recHtml() {
      const p = sys.prefs(), rows = [];
      if (p.startRecApps) sys.recentApps().slice(0, 3).forEach(id => { const d = defOf(id); if (d) rows.push('<button class="st-rec" data-id="' + id + '">' + ico(d, 28) + '<div><b>' + esc(d.name) + '</b><span>最近添加</span></div></button>'); });
      if (p.startRecent) sys.recentFiles().slice(0, 6 - rows.length).forEach(f => { const st = sys.fs.stat(f); if (st) rows.push('<button class="st-rec" data-f="' + esc(f) + '">' + NS.icon(sys.F.iconOf(st, sys.fs), 28) + '<div><b>' + esc(sys.F.shownName(st, true)) + '</b><span>' + esc(sys.F.fmtDate(st.mtime)) + '</span></div></button>'); });
      return rows.length ? '<div class="st-recs">' + rows.join('') + '</div>' : '<div class="st-empty">' + NS.gl('history', 22) + '<span>你使用设备的次数越多，我们就会在此处显示更多你最近使用的应用和文件。</span></div>';
    }
    function allHtml() {
      const list = NS.allApps(sys).sort((a, b) => a.name.localeCompare(b.name, 'zh')), groups = {};
      list.forEach(d => (groups[letter(d)] = groups[letter(d)] || []).push(d));
      const keys = Object.keys(groups).sort((a, b) => a === '#' ? -1 : b === '#' ? 1 : a.localeCompare(b));
      return '<div class="st-sec"><b>所有应用</b><button class="st-more" data-a="back">' + NS.gl('chev-l', 12) + '返回</button></div><div class="st-all">' +
        keys.map(k => '<div class="st-let">' + k + '</div>' + groups[k].map(d => '<button class="st-row" data-id="' + d.id + '">' + ico(d, 24) + '<span>' + esc(d.name) + '</span></button>').join('')).join('') + '</div>';
    }
    function searchHtml() {
      const t = q.trim().toLowerCase();
      const apps = NS.allApps(sys).filter(d => d.name.toLowerCase().indexOf(t) >= 0 || (d.keywords || '').toLowerCase().indexOf(t) >= 0 || (d.py || '').toLowerCase().indexOf(t) === 0);
      const files = []; try { sys.fs.walk(sys.F.HOME, st => { if (files.length < 8 && !st.isDir && st.name.toLowerCase().indexOf(t) >= 0 && st.path.indexOf('AppData') < 0) files.push(st); }); } catch (e) {}
      let s = '<div class="st-sec"><b>最佳匹配</b></div><div class="st-all">';
      s += apps.map(d => '<button class="st-row big" data-id="' + d.id + '">' + ico(d, 28) + '<div><b>' + esc(d.name) + '</b><span>应用</span></div></button>').join('');
      s += files.map(f => '<button class="st-row big" data-f="' + esc(f.path) + '">' + NS.icon(sys.F.iconOf(f, sys.fs), 28) + '<div><b>' + esc(f.name) + '</b><span>' + esc(sys.fs.dirname(f.path)) + '</span></div></button>').join('');
      s += '<button class="st-row big" data-web="' + esc(q) + '">' + NS.icon('edge', 28) + '<div><b>搜索网页：' + esc(q) + '</b><span>使用 Edge 搜索</span></div></button></div>';
      return s;
    }
    function render() {
      const u = sys.userName();
      el.innerHTML = '<div class="st-search">' + NS.gl('search', 16) + '<input placeholder="在此键入以搜索" value="' + esc(q) + '"></div><div class="st-body">' +
        (q.trim() ? searchHtml() : view === 'all' ? allHtml() : pinsHtml()) + '</div>' +
        '<div class="st-foot"><button class="st-user" data-a="user">' + NS.icon('avatar', 28) + '<span>' + esc(u) + '</span></button><button class="w11-ib st-pw" data-a="power" data-tip="电源">' + NS.gl('power', 18) + '</button></div>';
      const inp = el.querySelector('input'); inp.oninput = () => { q = inp.value; const pos = inp.selectionStart; render(); const n = el.querySelector('input'); n.focus(); n.setSelectionRange(pos, pos); };
      inp.onkeydown = e => { if (e.key === 'Enter') { const f = el.querySelector('.st-body [data-id],.st-body [data-f],.st-body [data-web]'); if (f) f.click(); } };
    }
    function launchEl(b) {
      close();
      if (b.dataset.id) sys.launch(b.dataset.id, {});
      else if (b.dataset.f) sys.open(b.dataset.f);
      else if (b.dataset.web) sys.launch('edge', { url: 'https://www.bing.com/search?q=' + encodeURIComponent(b.dataset.web) });
    }
    function powerMenu(anchor) {
      ui.menu([{ label: '睡眠', icon: 'sleep', action: () => sys.power('sleep') }, { label: '关机', icon: 'shutdown', action: () => sys.power('shutdown') }, { label: '重新启动', icon: 'restart', action: () => sys.power('restart') }],
        { anchor, side: 'top', align: 'end' });
    }
    ctx.listen(el, 'click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'all') { view = 'all'; return render(); }
      if (a === 'back') { view = 'pins'; return render(); }
      if (a === 'power') return powerMenu(b);
      if (a === 'user') return ui.menu([{ label: '更改账户设置', icon: 'user', action: () => { close(); sys.launch('settings', { page: 'accounts' }); } }, { label: '锁定', icon: 'lock', action: () => sys.power('lock') },
        { label: '注销', icon: 'signout', action: () => sys.power('logoff') }], { anchor: b, side: 'top', align: 'start' });
      if (b.dataset.id || b.dataset.f || b.dataset.web) launchEl(b);
    });
    ctx.listen(el, 'contextmenu', e => {
      e.preventDefault(); const b = e.target.closest('[data-id]'); if (!b) return;
      const id = b.dataset.id, d = defOf(id), pin = pins.indexOf(id) >= 0, tb = sys.taskbar.isPinned(id);
      const items = [{ label: '打开', icon: 'open', action: () => { close(); sys.launch(id, {}); } }, '-',
        pin ? { label: '从“开始”屏幕取消固定', icon: 'unpin', action: () => { pins = pins.filter(x => x !== id); store.set('startpins', pins); render(); } } : { label: '固定到“开始”屏幕', icon: 'pin', action: () => { pins.push(id); store.set('startpins', pins); render(); } },
        { label: tb ? '从任务栏取消固定' : '固定到任务栏', icon: tb ? 'unpin' : 'pin', action: () => (tb ? sys.taskbar.unpin(id) : sys.taskbar.pin(id)) }];
      if (/^sa-/.test(id)) items.push('-', { label: '卸载', icon: 'delete', action: async () => { const r = await sys.msgbox({ title: '卸载', icon: 'question', inst: '确定要卸载“' + d.name + '”吗？', buttons: ['卸载', '取消'] }); if (r === '卸载') OSSim.storeApps.uninstall('win11', id.slice(3)); } });
      ui.menu(items, ui.local(e.clientX, e.clientY));
    });
    function onDoc(e) { if (open && !el.contains(e.target) && !e.target.closest('[data-k="start"]') && !e.target.closest('.w11-menu')) close(); }
    ctx.listen(document, 'pointerdown', onDoc, true);
    ctx.listen(document, 'keydown', e => { if (open && e.key === 'Escape') close(); });   // Win 键（单独按下松开）在 keys.js
    function openMenu() { if (open) return; sys.flyouts.closeAll(); open = true; view = 'pins'; q = ''; pos(); render(); el.classList.add('open'); sys.taskbar.markOn(); setTimeout(() => { const i = el.querySelector('input'); i && i.focus(); }, 60); }
    function close() { if (!open) return; open = false; el.classList.remove('open'); sys.ui.closeMenus(); sys.taskbar.markOn(); }
    function toggle() { open ? close() : openMenu(); }
    sys.on('prefs', () => { if (open) { pos(); render(); } });
    OSSim.storeApps.on('change', () => { if (open) render(); sys.taskbar.render(); });
    return { toggle, close, open: openMenu, isOpen: () => open };
  };
})();
