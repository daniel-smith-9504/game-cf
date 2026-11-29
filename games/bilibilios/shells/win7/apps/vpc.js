/* ===========================================================
   Win7 · 虚拟机（系统套娃，内核 OSSim.vm + 通用小工具 OSSim.vmKit）
   app id 仍是 'vpc'（兼容旧存档）。一打开就是"选择要启动的系统"（大图标列表），单击即开机；
   运行时命令栏：返回 / 重新启动 / 关机 / 全屏 / 第 N 层。
   兼容：「虚拟机」文件夹（C:\Users\用户\虚拟机）里的 .vmcx 双击直接启动对应系统；创建向导收进"更多"
   NS.vmMigrate(sys)：老存档补一次桌面快捷方式 + 「开始」菜单固定项（store 'vmIconV'，只补一次）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const K = () => OSSim.vmKit;
  const MIGRATE_V = 1;
  const LNK = '虚拟机.lnk';

  /* 命令栏小图标（Aero 风格，自绘） */
  const GL = {
    back: '<svg width="16" height="16" viewBox="0 0 16 16"><defs><radialGradient id="w7vb" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#1c5fb8"/></radialGradient></defs><circle cx="8" cy="8" r="7.3" fill="url(#w7vb)" stroke="#164b8f"/><path d="M9.6 4.4L5.8 8l3.8 3.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    restart: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M12.6 6.2A5 5 0 1 0 13 9.6" fill="none" stroke="#2f8f1f" stroke-width="2.2" stroke-linecap="round"/><path d="M10 6.6h4.2V2.4z" fill="#2f8f1f"/></svg>',
    off: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.3" fill="#d23b2a" stroke="#8a1a10"/><path d="M8 3.6V8M5.3 5.4a3.6 3.6 0 1 0 5.4 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>',
    full: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="10" rx="1" fill="#e7f1fc" stroke="#2c5d93"/><path d="M4 7V5h2M12 7V5h-2M4 8v2h2M12 8v2h-2" fill="none" stroke="#2c5d93" stroke-width="1.2"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.3" fill="#3b9c2b" stroke="#21661a"/><path d="M6.3 4.6L11.2 8l-4.9 3.4z" fill="#fff"/></svg>',
    help: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.3" fill="#3b78c8" stroke="#1d4f91"/><path d="M6 6.2a2 2 0 1 1 2.6 1.9c-.5.2-.6.5-.6 1.1" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".95" fill="#fff"/></svg>'
  };

  function readVm(sys, path) { try { return Object.assign({ name: NS.files.stripExt(sys.fs.basename(path)), os: 'win7' }, JSON.parse(sys.fs.read(path))); } catch (e) { return null; } }

  /* ---------- 老存档迁移 ---------- */
  NS.vmMigrate = function (sys) {
    const st = sys.store;
    if ((st.get('vmIconV', 0) || 0) >= MIGRATE_V) return;
    try {
      const F = sys.F, fs = sys.fs, p = F.P.desktop + '\\' + LNK;
      if (!fs.exists(F.P.desktop)) fs.mkdir(F.P.desktop, { parents: true });
      if (!fs.exists(p)) fs.write(p, JSON.stringify({ app: 'vpc' }));
      const pos = Object.assign({}, st.get('deskpos', {})), key = 'f:' + LNK.toLowerCase();
      if (!pos[key] && !Object.keys(pos).some(k => pos[k] && pos[k][0] === 0 && pos[k][1] === 4)) { pos[key] = [0, 4]; st.set('deskpos', pos); }
      const pin = st.get('smPinned', []);
      if (pin.indexOf('vpc') < 0) st.set('smPinned', ['vpc'].concat(pin));
    } catch (e) { console.warn('[win7 vm] 迁移失败', e); }
    st.set('vmIconV', MIGRATE_V);
  };

  /* ---------- 创建虚拟机文件向导（"更多"里；生成 .vmcx，双击即启动） ---------- */
  NS.vpcWizard = function (sys, owner) {
    const F = sys.F, fs = sys.fs;
    if (!fs.exists(F.P.vms)) fs.mkdir(F.P.vms, { parents: true });
    const list = K() ? K().list(null) : [];
    const st = { name: '我的虚拟机', os: list[0] ? list[0].id : 'win7' };
    return sys.ui.dialog({
      title: '创建虚拟机快捷文件', owner, w: 500, autoHeight: false, h: 420, cls: 'w7-wiz',
      render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui wz"><div class="wz-head">' + NS.icon('vpc', 32) + '<span>创建虚拟机快捷文件</span></div><div class="wz-body">' +
          '<p>名称(A):</p><input type="text" class="wz-name" style="width:100%"><p>要启动的系统:</p><div class="wz-os">' +
          list.map(o => '<div class="field-row"><input type="radio" name="os' + w.id + '" id="os' + o.id + w.id + '" value="' + o.id + '"' + (o.id === st.os ? ' checked' : '') + '><label for="os' + o.id + w.id + '">' + esc(o.name) + '</label><small>' + o.formName + '</small></div>').join('') +
          '</div><p class="wz-note">文件保存在“' + esc(F.P.vms) + '”，双击它就会在“虚拟机”窗口里启动所选系统。</p></div>' +
          '<div class="w7-dlg-btns"><button class="default wz-next">创建(C)</button><button class="wz-no">取消</button></div></div>';
        const nm = b.querySelector('.wz-name'); nm.value = st.name; setTimeout(() => { nm.focus(); nm.select(); }, 30);
        b.querySelector('.wz-no').onclick = () => done(null);
        b.querySelector('.wz-next').onclick = () => {
          const name = nm.value.trim(), os = (b.querySelector('input[name="os' + w.id + '"]:checked') || {}).value || st.os;
          if (!name || /[\\/:*?"<>|]/.test(name)) { sys.ui.msgbox({ title: '虚拟机', icon: 'warn', text: '请输入有效的名称。', owner: w }); return; }
          const p = F.P.vms + '\\' + name + '.vmcx';
          if (fs.exists(p)) { sys.ui.msgbox({ title: '虚拟机', icon: 'warn', text: '已存在名为“' + name + '”的文件。', owner: w }); return; }
          fs.write(p, JSON.stringify({ name, os, created: Date.now() }));
          done(p);
          sys.launch('vpc', { path: p });
        };
      }
    });
  };

  /* ---------- 虚拟机窗口 ---------- */
  function render(body, api) {
    const { sys, win } = api, store = sys.store;
    let inst = null, cur = null, full = null, note = '';
    const pickerShown = () => !cur;
    win.data.vmApi = { pickerShown, boot: os => boot(os), path: api.args.path || null };
    const cb = (a, ic, t, tip, dd) => '<span class="ex-cb" data-a="' + a + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + (ic || '') + (t ? '<span class="t">' + t + '</span>' : '') + (dd ? '<i class="dd"></i>' : '') + '</span>';

    function showPicker() {
      if (inst) { inst.destroy(); inst = null; }
      if (full) setFull(false);
      cur = null; win.data.vmApi.path = null;
      api.setTitle('虚拟机');
      const last = store.get('vm:last', null), L = K().layer(), all = K().list(last), lastO = all.find(o => o.last);
      const tile = o => '<div class="w7vm-it" data-os="' + o.id + '" role="button" tabindex="0">' + K().logo(o.id, 48) +
        '<div class="tx"><div class="nm">' + esc(o.name) + '</div><div class="sub">' + esc(o.sub ? o.sub + ' · ' + o.formName : o.formName) + '</div>' + (o.last ? '<div class="lst">上次使用</div>' : '') + '</div></div>';
      body.innerHTML = '<div class="w7vm"><div class="ex-cmd"><div class="ex-cmdl">' +
        (lastO ? cb('last', GL.play, '启动 ' + esc(lastO.name)) : '') + cb('more', '', '更多', '', true) +
        '</div><div class="ex-cmdr"><span class="w7vm-layer" data-tip="这里启动的虚拟机运行在第 ' + L + ' 层">第 ' + L + ' 层</span>' + cb('help', GL.help, '', '帮助') + '</div></div>' +
        '<div class="w7vm-body"><div class="w7vm-head">' + NS.icon('vpc', 48) + '<div><h1>选择要启动的系统</h1><p>单击一个系统，它就会在这个窗口里开机。虚拟机里是一台全新的电脑，和这台电脑互不影响。</p>' + (note ? '<p class="note">' + esc(note) + '</p>' : '') + '</div></div>' +
        '<div class="ex-grp">电脑</div><div class="w7vm-grid">' + all.filter(o => o.form === 'desktop').map(tile).join('') + '</div>' +
        '<div class="ex-grp">手机和平板</div><div class="w7vm-grid">' + all.filter(o => o.form !== 'desktop').map(tile).join('') + '</div></div></div>';
      note = '';
    }
    function boot(os, path) {
      if (!OSSim.vm || !K()) return;
      store.set('vm:last', os);
      const rec = store.get('vm:recent', []).filter(x => x !== os); rec.unshift(os); store.set('vm:recent', rec.slice(0, 5));
      cur = os; win.data.vmApi.path = path || null;
      let name = K().short(os);
      const L = K().layer();
      api.setTitle('虚拟机 - ' + name);
      body.innerHTML = '<div class="w7vm run"><div class="ex-cmd"><div class="ex-cmdl">' +
        cb('back', GL.back, '返回', '关掉虚拟机，回到系统列表') + cb('restart', GL.restart, '重新启动') + cb('off', GL.off, '关机', '关闭虚拟机电源') + cb('full', GL.full, '全屏') +
        '</div><div class="ex-cmdr"><span class="w7vm-st"></span><span class="w7vm-who">' + K().logo(os, 18) + esc(name) + '</span><span class="w7vm-layer" data-tip="这台虚拟机运行在第 ' + L + ' 层">第 ' + L + ' 层</span></div></div>' +
        '<div class="w7vm-scr"></div></div>';
      const st = body.querySelector('.w7vm-st');
      inst = K().run(body.querySelector('.w7vm-scr'), os, {
        onState(s, os2) {
          if (os2 && os2 !== cur) { cur = os2; name = K().short(os2); api.setTitle('虚拟机 - ' + name); const w = body.querySelector('.w7vm-who'); if (w) w.innerHTML = K().logo(os2, 18) + esc(name); }   // 客户机在自己的选择页里换了系统
          if (s === 'off' || s === 'denied') { note = s === 'off' ? name + ' 已关机。' : ''; setTimeout(showPicker, 0); return; }
          st.textContent = K().STATE[s] || '';
        }
      });
    }
    function setFull(on) {
      if (on && !full) {
        full = win.getRect();
        win.el.classList.add('w7vm-full'); sys.root.classList.add('w7vm-fullscreen');
        win.setRect({ x: 0, y: 0, w: sys.root.clientWidth, h: sys.root.clientHeight });
      } else if (!on && full) {
        win.el.classList.remove('w7vm-full'); sys.root.classList.remove('w7vm-fullscreen');
        win.setRect(full); full = null;
      }
      const b = body.querySelector('[data-a=full] .t'); if (b) b.textContent = full ? '退出全屏' : '全屏';
      if (inst) inst.focus();
    }
    function more(anchor) {
      sys.ui.menu([
        { label: '在新窗口中再开一台虚拟机(N)', action: () => sys.launch('vpc', { newWin: true }) },
        { label: '清除虚拟机里的数据(D)', sub: K().list(null).map(o => ({ label: o.name, action: () => wipe(o) })) },
        '-',
        { label: '创建虚拟机快捷文件(C)...', action: () => NS.vpcWizard(sys, win) },
        { label: '打开“虚拟机”文件夹(F)', action: () => { if (!sys.fs.exists(sys.F.P.vms)) sys.fs.mkdir(sys.F.P.vms, { parents: true }); sys.launch('explorer', { path: sys.F.P.vms }); } }
      ], { anchor });
    }
    function wipe(o) {
      sys.ui.msgbox({ title: '清除虚拟机里的数据', icon: 'warn', inst: '确实要清除虚拟机里“' + o.name + '”的全部数据吗？', text: '其中的所有文件和设置都会被删除，下次启动时是一台全新的电脑。此操作不能撤消。', buttons: ['清除(D)', '取消'], def: 1, owner: win })
        .then(r => { if (r !== '清除(D)') return; Promise.resolve(OSSim.vm.wipe(o.id)).then(() => sys.ui.msgbox({ title: '虚拟机', icon: 'info', text: '“' + o.name + '”的数据已清除。', owner: win })); });
    }
    body.addEventListener('click', e => {
      const it = e.target.closest('.w7vm-it'); if (it) { boot(it.getAttribute('data-os')); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.getAttribute('data-a');
      if (a === 'last') boot(store.get('vm:last', 'win7'));
      else if (a === 'more') more(b);
      else if (a === 'help') sys.ui.msgbox({ title: '虚拟机', icon: 'info', inst: '虚拟机可以在窗口里运行另一台电脑', text: '单击一个系统即可开机，不用填任何设置。\n\n返回：关掉虚拟机，回到系统列表\n重新启动：重启虚拟机\n关机：关闭虚拟机电源\n全屏：让虚拟机铺满屏幕，命令栏保留在顶部\n第 N 层：虚拟机所在的层数，虚拟机里还可以再开虚拟机', owner: win });
      else if (a === 'back') showPicker();
      else if (a === 'off') { note = K().short(cur) + ' 已关机。'; showPicker(); }
      else if (a === 'restart' && inst) inst.restart();
      else if (a === 'full') setFull(!full);
    });
    body.addEventListener('keydown', e => { const it = e.target.closest && e.target.closest('.w7vm-it'); if (it && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); boot(it.getAttribute('data-os')); } });
    api.listen(document, 'keydown', e => { if (full && e.ctrlKey && e.altKey && (e.key === 'Pause' || e.key === 'Cancel')) setFull(false); });
    api.on('resize', () => { if (full) win.setRect({ x: 0, y: 0, w: sys.root.clientWidth, h: sys.root.clientHeight }); });
    win.on('close', () => { if (full) sys.root.classList.remove('w7vm-fullscreen'); if (inst) inst.destroy(); inst = null; });
    win.on('focus', () => inst && setTimeout(() => inst && inst.focus(), 0));
    const cfg = api.args.path ? readVm(sys, api.args.path) : null;
    if (cfg) boot(cfg.os, api.args.path); else if (api.args.os) boot(api.args.os); else showPicker();
  }

  NS.defineApp({
    id: 'vpc', name: '虚拟机', icon: 'vpc', exe: 'vpc', menu: '', keywords: 'virtual pc windows virtual pc vpc 虚拟机 vm 套娃 xp mode 模拟器', w: 1024, h: 720, minW: 420, minH: 320,
    title: () => '虚拟机',
    launch(sys, args) {
      args = args || {};
      const wins = sys.wm.findAll('vpc');
      if (args.path) {
        const ex = wins.find(w => w.data.vmApi && w.data.vmApi.path && w.data.vmApi.path.toLowerCase() === String(args.path).toLowerCase());
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); return ex; }
      } else if (!args.newWin && wins.length) {
        const ex = (args.os && wins.find(w => w.data.vmApi && w.data.vmApi.pickerShown())) || (!args.os && wins[wins.length - 1]);
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); if (args.os) ex.data.vmApi.boot(args.os); return ex; }
      }
      const d = NS.apps.vpc, l = d.launch; d.launch = null;
      try { return sys.launch('vpc', args); } finally { d.launch = l; }
    },
    render,
    jump(sys) {
      const rec = sys.store.get('vm:recent', []).filter(id => K() && K().list(null).some(o => o.id === id));
      return [{ header: '最近', empty: '（无）', items: rec.map(id => ({ label: K().short(id), icon: 'vpc', action: () => sys.launch('vpc', { os: id }) })) },
        { header: '任务', items: [{ label: '在新窗口中再开一台虚拟机', icon: 'vpc', action: () => sys.launch('vpc', { newWin: true }) }] }];
    }
  });
})();
