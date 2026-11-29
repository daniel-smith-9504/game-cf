/* ===========================================================
   Win10 · 虚拟机（系统套娃，内核 OSSim.vm + 通用小工具 OSSim.vmKit）
   app id 仍是 'hyperv'（兼容旧存档、开始菜单磁贴、virtmgmt.msc）。
   一打开就是"选择要启动的系统"（Fluent 扁平卡片），单击即开机；运行时顶栏：返回 / 重新启动 / 关机 / 全屏 / 第 N 层。
   NS.vmMigrate(sys)：老存档补一次桌面快捷方式 + 开始屏幕磁贴（store 'vmIconV'，只补一次）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;
  const K = () => OSSim.vmKit;
  const MIGRATE_V = 1;
  const LNK = '虚拟机.lnk';

  NS.vmMigrate = function (sys) {
    const st = sys.store;
    if ((st.get('vmIconV', 0) || 0) >= MIGRATE_V) return;
    try {
      const F = sys.F, fs = sys.fs, p = F.P.desktop + '\\' + LNK;
      if (!fs.exists(F.P.desktop)) fs.mkdir(F.P.desktop, { parents: true });
      if (!fs.exists(p)) fs.write(p, JSON.stringify({ app: 'hyperv' }));
      const tiles = st.get('tiles', null);   // 用户改过磁贴才会存；没存就用默认（默认里已有）
      if (tiles && Array.isArray(tiles) && !tiles.some(g => g.t && g.t.some(x => x[0] === 'hyperv'))) {
        if (tiles[0]) tiles[0].t.unshift(['hyperv', 'w']); else tiles.push({ g: '', t: [['hyperv', 'w']] });
        st.set('tiles', tiles);
      }
    } catch (e) { console.warn('[win10 vm] 迁移失败', e); }
    st.set('vmIconV', MIGRATE_V);
  };

  NS.defineApp({
    id: 'hyperv', name: '虚拟机', icon: 'hyperv', keywords: 'hyper-v hyperv 虚拟机 vm virtual pc virtmgmt 套娃 模拟器', w: 1024, h: 720, minW: 420, minH: 320, title: '虚拟机',
    launch(sys, args) {
      args = args || {};
      const wins = sys.wm.list().filter(w => w.app === 'hyperv');
      if (!args.newWin && wins.length) {
        const ex = (args.os && wins.find(w => w.data.vmApi && w.data.vmApi.pickerShown())) || (!args.os && wins[wins.length - 1]);
        if (ex) { if (ex.data.desk !== sys.curDesk && sys.taskview) sys.taskview.switchTo(ex.data.desk); if (ex.state === 'min') ex.restore(); ex.focus(); if (args.os) ex.data.vmApi.boot(args.os); return ex; }
      }
      const d = NS.apps.hyperv, l = d.launch; d.launch = null;
      try { return sys.launch('hyperv', args); } finally { d.launch = l; }
    },
    render(body, api) {
      const { sys, win } = api, store = sys.store;
      let inst = null, cur = null, full = null, note = '';
      win.data.vmApi = { pickerShown: () => !cur, boot: os => boot(os) };
      const B = (a, g, t, tip) => '<button class="v10-b" data-a="' + a + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + NS.g(g, 16) + (t ? '<span>' + t + '</span>' : '') + '</button>';
      const layerPill = L => '<span class="v10-layer" data-tip="虚拟机运行在第 ' + L + ' 层">' + NS.g('windowapp', 14) + '第 ' + L + ' 层</span>';

      function showPicker() {
        if (inst) { inst.destroy(); inst = null; }
        if (full) setFull(false);
        cur = null;
        api.setTitle('虚拟机');
        const last = store.get('vm:last', null), L = K().layer(), all = K().list(last), lastO = all.find(o => o.last);
        const card = o => '<button class="v10-card' + (o.last ? ' last' : '') + '" data-os="' + o.id + '">' + K().logo(o.id, 56) +
          '<span class="nm">' + esc(o.name) + '</span><span class="sub">' + esc(o.sub ? o.sub + ' · ' + o.formName : o.formName) + '</span>' + (o.last ? '<span class="lst">上次使用</span>' : '') + '</button>';
        body.innerHTML = '<div class="v10"><div class="v10-bar">' + (lastO ? B('last', 'play', '启动 ' + esc(lastO.name)) : '') + '<span class="v10-sp"></span>' + layerPill(L) + B('more', 'more', '更多') + '</div>' +
          '<div class="v10-body"><h1>选择要启动的系统</h1><p class="v10-intro">单击一个系统，它就会在这个窗口里开机。虚拟机里是一台全新的电脑，和这台电脑互不影响。</p>' + (note ? '<p class="v10-note">' + NS.g('info', 14) + esc(note) + '</p>' : '') +
          '<h2>电脑</h2><div class="v10-grid">' + all.filter(o => o.form === 'desktop').map(card).join('') + '</div>' +
          '<h2>手机和平板</h2><div class="v10-grid">' + all.filter(o => o.form !== 'desktop').map(card).join('') + '</div></div></div>';
        note = '';
      }
      function boot(os) {
        if (!OSSim.vm || !K()) return;
        store.set('vm:last', os);
        cur = os;
        let name = K().short(os);
        const L = K().layer();
        api.setTitle('虚拟机 - ' + name);
        body.innerHTML = '<div class="v10 run"><div class="v10-bar">' + B('back', 'back', '返回', '关掉虚拟机，回到系统列表') + B('restart', 'restart', '重新启动') + B('off', 'power', '关机', '关闭虚拟机电源') + B('full', 'fullscreen', '全屏') +
          '<span class="v10-sp"></span><span class="v10-st"></span><span class="v10-who">' + K().logo(os, 18) + esc(name) + '</span>' + layerPill(L) + '</div><div class="v10-scr"></div></div>';
        const st = body.querySelector('.v10-st');
        inst = K().run(body.querySelector('.v10-scr'), os, {
          onState(s, os2) {
            if (os2 && os2 !== cur) { cur = os2; name = K().short(os2); api.setTitle('虚拟机 - ' + name); const w = body.querySelector('.v10-who'); if (w) w.innerHTML = K().logo(os2, 18) + esc(name); }   // 客户机在自己的选择页里换了系统
            if (s === 'off' || s === 'denied') { note = s === 'off' ? name + ' 已关机。' : ''; setTimeout(showPicker, 0); return; }
            st.textContent = K().STATE[s] || '';
          }
        });
      }
      function setFull(on) {
        if (on && !full) {
          full = { rect: win.getRect(), max: win.state === 'max' };
          win.el.classList.add('v10-full'); sys.root.classList.add('v10-fullscreen');
          win.setRect({ x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight });
        } else if (!on && full) {
          win.el.classList.remove('v10-full'); sys.root.classList.remove('v10-fullscreen');
          win.setRect(full.rect); full = null;
        }
        const b = body.querySelector('[data-a=full]');
        if (b) b.innerHTML = NS.g(full ? 'exitfull' : 'fullscreen', 16) + '<span>' + (full ? '退出全屏' : '全屏') + '</span>';
        if (inst) inst.focus();
      }
      function wipe(o) {
        sys.ui.msgbox({ owner: win, title: '清除虚拟机里的数据', icon: 'warn', text: '确实要清除虚拟机里“' + o.name + '”的全部数据吗？\n其中的设置和文件都会被删除，下次启动时是一台全新的电脑。', buttons: ['清除', '取消'], def: 1 })
          .then(r => { if (r !== '清除') return; Promise.resolve(OSSim.vm.wipe(o.id)).then(() => sys.ui.msgbox({ owner: win, title: '虚拟机', icon: 'info', text: '“' + o.name + '”的数据已清除。' })); });
      }
      function more(anchor) {
        sys.ui.menu([
          { label: '在新窗口中再开一台虚拟机', icon: NS.g('windowapp', 14), action: () => sys.launch('hyperv', { newWin: true }) },
          { label: '清除虚拟机里的数据', icon: NS.g('trash', 14), sub: K().list(null).map(o => ({ label: o.name, action: () => wipe(o) })) },
          '-',
          { label: '关于虚拟机', icon: NS.g('info', 14), action: () => sys.ui.msgbox({ owner: win, title: '虚拟机', icon: 'info', text: '虚拟机可以在窗口里运行另一台电脑：单击一个系统即可开机，不用填任何设置。\n虚拟机里还可以再打开虚拟机，一层套一层。\n\n（界面复刻学习作品，与 Microsoft 无关。）' }) }
        ], { anchor, side: 'bottom', align: 'end' }, { dark: sys.appDark() });
      }
      body.addEventListener('click', e => {
        const c = e.target.closest('.v10-card'); if (c) { boot(c.dataset.os); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'last') boot(store.get('vm:last', 'win10'));
        else if (a === 'more') more(b);
        else if (a === 'back') showPicker();
        else if (a === 'off') { note = K().short(cur) + ' 已关机。'; showPicker(); }
        else if (a === 'restart' && inst) inst.restart();
        else if (a === 'full') setFull(!full);
      });
      api.on('resize', () => { if (full) win.setRect({ x: 0, y: 0, w: sys.layer.clientWidth, h: sys.layer.clientHeight }); });
      win.on('close', () => { if (full) sys.root.classList.remove('v10-fullscreen'); if (inst) inst.destroy(); inst = null; });
      win.on('focus', () => inst && setTimeout(() => inst && inst.focus(), 0));
      if (api.args.os) boot(api.args.os); else showPicker();
    }
  });
})();
