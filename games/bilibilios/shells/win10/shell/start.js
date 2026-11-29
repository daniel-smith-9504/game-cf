/* ===========================================================
   Win10 · 开始菜单：左侧导航条 + 应用列表（按拼音分组）+ 磁贴；搜索；电源菜单；Win+X 菜单
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;
  const BOUND = '阿八嚓哒妸发旮哈讥咔垃妈拏噢妑七呥扨它穵夕丫帀'.split(''), LET = 'ABCDEFGHJKLMNOPQRSTWXYZ';
  function initial(name) {
    const c = name.trim()[0] || '#';
    if (/[a-z]/i.test(c)) return c.toUpperCase();
    if (/[0-9]/.test(c)) return '#';
    if (/[一-龥]/.test(c)) { let r = 'A'; for (let i = 0; i < BOUND.length; i++) { if (c.localeCompare(BOUND[i], 'zh') >= 0) r = LET[i] || 'Z'; } return r; }
    return '#';
  }
  NS.initial = initial;
  const DEF_TILES = [
    { g: '生活动态', t: [['photos', 'm'], ['edge', 'm'], ['store', 'm'], ['clock', 'm']] },
    { g: '效率和工具', t: [['hyperv', 'w'], ['explorer', 'm'], ['notepad', 'm'], ['calc', 'm'], ['paint', 'm'], ['settings', 'm'], ['cmd', 'm'], ['taskmgr', 'm']] }
  ];

  NS.mkStart = function (sys) {
    const el = h('<div class="w10-start"></div>'); sys.overlay.appendChild(el);
    const store = sys.store, ui = sys.ui;
    let open = false, query = '', tiles = store.get('tiles', null) || DEF_TILES, wideRail = false, listOpen = false;
    const saveTiles = () => store.set('tiles', tiles);
    const btn = () => sys.taskbarEl.querySelector('.tb-start');

    function allApps() {
      const out = Object.keys(NS.apps).filter(id => !NS.apps[id].hidden).map(id => ({ id, name: NS.apps[id].name }));
      ((OSSim.storeApps && OSSim.storeApps.installed('win10')) || []).forEach(id => { const d = sys.appDef('sa:' + id); if (d) out.push({ id: 'sa:' + id, name: d.name }); });
      return out.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    }
    function tileHtml(id, sz) {
      const d = sys.appDef(id); if (!d) return '';
      const w = { s: 1, m: 2, w: 4, l: 4 }[sz], hh = { s: 1, m: 2, w: 2, l: 4 }[sz];
      let live = '';
      if (id === 'calendar') { const n = sys.now(); live = '<div class="tl-live"><b>' + n.getDate() + '</b><span>' + OSSim.u.fmtDate(n, 'dddd') + '</span></div>'; }
      if (id === 'clock') live = '<div class="tl-live"><b>' + OSSim.u.fmtDate(sys.now(), 'H:mm') + '</b><span>当地时间</span></div>';
      return '<div class="tile ' + sz + '" data-app="' + esc(id) + '" style="grid-column:span ' + w + ';grid-row:span ' + hh + '"><div class="tl-ic">' + (live || NS.icon(d.icon, sz === 's' ? 24 : 36)) + '</div>' + (sz === 's' ? '' : '<div class="tl-n">' + esc(d.name) + '</div>') + '</div>';
    }
    function render() {
      const c = sys.cfg(), u = sys.user(), apps = allApps();
      const used = store.get('usage', {}), most = Object.keys(sys.usage()).sort((a, b) => sys.usage()[b] - sys.usage()[a]).slice(0, 3).filter(id => sys.appDef(id));
      let list = '', last = '';
      if (query) {
        const qq = query.toLowerCase(), hits = apps.filter(a => a.name.toLowerCase().indexOf(qq) >= 0 || a.id.indexOf(qq) >= 0 || (NS.apps[a.id] && (NS.apps[a.id].keywords || '').toLowerCase().indexOf(qq) >= 0));
        let fh = []; try { fh = sys.fs.walk ? [] : []; } catch (e) {}
        list = '<div class="st-sr"><div class="sr-h">最佳匹配</div>' + (hits.map(a => '<div class="al" data-app="' + esc(a.id) + '">' + NS.icon(sys.appDef(a.id).icon, 24) + '<span>' + esc(a.name) + '</span></div>').join('') || '<div class="sr-none">没有找到“' + esc(query) + '”的匹配项</div>') +
          '<div class="al web" data-web="' + esc(query) + '">' + NS.g('search', 20) + '<span>搜索网页: ' + esc(query) + '</span></div></div>';
      } else {
        if (c.startMostUsed && most.length) list += '<div class="lh">最常用</div>' + most.map(id => '<div class="al" data-app="' + esc(id) + '">' + NS.icon(sys.appDef(id).icon, 24) + '<span>' + esc(sys.appName(id)) + '</span></div>').join('');
        apps.forEach(a => { const L = initial(a.name); if (L !== last) { last = L; list += '<div class="lh ltr" data-l="' + L + '">' + L + '</div>'; } list += '<div class="al" data-app="' + esc(a.id) + '">' + NS.icon(sys.appDef(a.id).icon, 24) + '<span>' + esc(a.name) + '</span></div>'; });
      }
      const rail = [['menu', '展开', 'toggle'], null, ['user', u.name, 'user'], ['doc', '文档', 'docs'], ['pic', '图片', 'pics'], ['gear', '设置', 'settings'], ['power', '电源', 'power']];
      el.innerHTML = '<div class="st-rail' + (wideRail ? ' wide' : '') + '">' + rail.map(r => r ? '<div class="rl' + (r[2] === 'power' ? ' bot' : '') + (r[2] === 'user' ? ' usr' : '') + '" data-r="' + r[2] + '" data-tip="' + esc(r[1]) + '">' + (r[2] === 'user' ? NS.avatarHtml(sys, 22) : NS.g(r[0], 16)) + (wideRail ? '<span>' + esc(r[1]) + '</span>' : '') + '</div>' : '<div class="rsp"></div>').join('') + '</div>' +
        '<div class="st-list">' + list + '</div>' +
        '<div class="st-tiles">' + tiles.map((g, gi) => '<div class="tg" data-g="' + gi + '"><div class="tg-n">' + esc(g.g) + '</div><div class="tgrid">' + g.t.map(t => tileHtml(t[0], t[1])).join('') + '</div></div>').join('') + '</div>' +
        '<div class="st-bar"><span class="sb-i">' + NS.g('search', 15) + '</span><input class="st-q" placeholder="在这里输入你要搜索的内容" value="' + esc(query) + '"></div>';
      const q = el.querySelector('.st-q'); if (query && open) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      q.addEventListener('input', () => { query = q.value; render(); });
      q.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = el.querySelector('.st-sr .al'); if (f) f.click(); } if (e.key === 'Escape') { if (query) { query = ''; render(); } else close(); } });
    }
    function position() {
      const H = sys.tbH(), full = sys.cfg().startFull;
      el.style.bottom = H + 'px'; el.classList.toggle('full', !!full);
    }
    function openMenu() { open = true; query = ''; render(); position(); el.classList.add('on'); const b = btn(); b && b.classList.add('on'); sys.flyouts && sys.flyouts.close(); sys.action && sys.action.close(); const q = el.querySelector('.st-q'); setTimeout(() => q && q.focus(), 30); }
    function close() { if (!open) return; open = false; el.classList.remove('on'); const b = btn(); b && b.classList.remove('on'); query = ''; }
    const toggle = s => { open ? close() : (openMenu(), s && 0); };
    sys.ctx.listen(document, 'pointerdown', e => { if (open && !e.target.closest('.w10-start') && !e.target.closest('.tb-start') && !e.target.closest('.tb-search') && !e.target.closest('.w10-menu')) close(); }, true);
    sys.ctx.listen(document, 'keydown', e => { if (sys.session && sys.session.state !== 'desktop') return; if (e.key === 'Escape' && open) close(); });   // Win 键（单独按下松开）在 keys.js
    sys.on('wallpaper', () => {}); sys.on('settings', () => { if (open) { render(); position(); } });
    sys.on('desktop', () => { position(); });
    sys.ctx.on && 0;
    if (OSSim.storeApps) OSSim.storeApps.on('change', () => { if (open) render(); });

    function powerMenu(anchor) {
      const S = sys.session;
      ui.menu([{ label: '睡眠', icon: NS.g('moon', 14), action: () => { close(); S.sleep(); } }, { label: '关机', icon: NS.g('power', 14), action: () => { close(); S.shutdown('off'); } }, { label: '重启', icon: NS.g('restart', 14), action: () => { close(); S.shutdown('restart'); } }],
        { anchor, side: 'right', align: 'end' }, { dark: true });
    }
    el.addEventListener('click', e => {
      const t = e.target.closest('.tile, .al, .rl, .lh'); if (!t) return;
      if (t.matches('.lh.ltr')) { letterJump(); return; }
      if (t.dataset.web) { sys.launch('edge', { url: 'edge://search?q=' + encodeURIComponent(t.dataset.web) }); close(); return; }
      if (t.dataset.app) { sys.launch(t.dataset.app, {}); close(); return; }
      const r = t.dataset.r;
      if (r === 'toggle') { wideRail = !wideRail; el.classList.toggle('wide', wideRail); render(); }
      else if (r === 'docs') { sys.open(sys.F.P.docs); close(); } else if (r === 'pics') { sys.open(sys.F.P.pics); close(); }
      else if (r === 'settings') { sys.launch('settings', {}); close(); }
      else if (r === 'power') powerMenu(t);
      else if (r === 'user') ui.menu([{ label: '更改帐户设置', action: () => { close(); sys.launch('settings', { page: 'accounts' }); } }, { label: '锁定', action: () => { close(); sys.session.lock(); } }, { label: '注销', action: () => { close(); sys.session.shutdown('logoff'); } }], { anchor: t, side: 'right' }, { dark: true });
    });
    function letterJump() {
      const L = BOUND.length ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('') : [], have = [...el.querySelectorAll('.lh.ltr')].map(x => x.dataset.l);
      const pick = h('<div class="st-letters">' + L.map(l => '<i class="' + (have.indexOf(l) < 0 ? 'off' : '') + '" data-l="' + l + '">' + l + '</i>').join('') + '</div>');
      el.appendChild(pick);
      pick.addEventListener('click', e => { const i = e.target.closest('i'); pick.remove(); if (!i || i.classList.contains('off')) return; const t = el.querySelector('.lh.ltr[data-l="' + i.dataset.l + '"]'); if (t) el.querySelector('.st-list').scrollTop = t.offsetTop - 4; });
    }
    el.addEventListener('contextmenu', e => {
      e.preventDefault(); const t = e.target.closest('.tile, .al'), pt = ui.local(e.clientX, e.clientY);
      if (!t || !t.dataset.app) return; const id = t.dataset.app;
      const inTiles = () => tiles.some(g => g.t.some(x => x[0] === id));
      if (t.matches('.tile')) {
        const g = tiles[+t.closest('.tg').dataset.g], it = g.t.find(x => x[0] === id);
        ui.menu([{ label: '从“开始”屏幕取消固定', icon: NS.g('unpin', 14), action: () => { g.t.splice(g.t.indexOf(it), 1); tiles = tiles.filter(x => x.t.length); saveTiles(); render(); } },
          { label: '调整大小', sub: [['s', '小'], ['m', '中'], ['w', '宽'], ['l', '大']].map(s => ({ label: s[1], radio: true, checked: it[1] === s[0], action: () => { it[1] = s[0]; saveTiles(); render(); } })) },
          { label: '固定到任务栏', disabled: sys.taskbar.isPinned(id), action: () => sys.taskbar.togglePin(id) },
          { label: '打开(O)', action: () => { sys.launch(id); close(); } }], pt, { dark: true });
      } else ui.menu([
        inTiles() ? null : { label: '固定到“开始”屏幕', icon: NS.g('pin', 14), action: () => { (tiles[tiles.length - 1] || (tiles.push({ g: '', t: [] }), tiles[0])).t.push([id, 'm']); saveTiles(); render(); } },
        { label: sys.taskbar.isPinned(id) ? '从任务栏取消固定' : '固定到任务栏', action: () => sys.taskbar.togglePin(id) },
        /^sa:/.test(id) ? { label: '卸载', action: () => OSSim.storeApps.uninstall('win10', id.slice(3)) } : null,
        { label: '打开(O)', action: () => { sys.launch(id); close(); } }], pt, { dark: true });
    });

    /* Win+X 菜单 */
    function winx() {
      const L = (label, fn) => ({ label, action: fn });
      const b = btn(), r = ui.rectOf(b);
      ui.menu([L('应用和功能(F)', () => sys.launch('settings', { page: 'apps' })), L('电源选项(O)', () => sys.launch('control', { page: 'power' })), L('任务管理器(T)', () => sys.launch('taskmgr')), L('设置(N)', () => sys.launch('settings')),
        L('文件资源管理器(E)', () => sys.launch('explorer')), L('搜索(S)', () => openMenu()), L('运行(R)', () => sys.launch('run')), '-',
        { label: '关机或注销(U)', sub: [L('注销(S)', () => sys.session.shutdown('logoff')), L('睡眠(S)', () => sys.session.sleep()), L('关机(U)', () => sys.session.shutdown('off')), L('重启(R)', () => sys.session.shutdown('restart'))] },
        L('桌面(D)', () => sys.wm.toggleDesktop())], { x: r.x, y: r.y, side: 'top' }, { dark: true });
    }
    sys.ctx.listen(document, 'keydown', e => { if (e.metaKey && (e.key === 'x' || e.key === 'X')) { e.preventDefault(); winx(); } if (e.metaKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); sys.launch('explorer'); } });
    return { toggle, close, isOpen: () => open, open: openMenu, winx, render };
  };
})();
