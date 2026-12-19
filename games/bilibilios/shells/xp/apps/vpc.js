/* ===========================================================
   OSSim · Windows XP —— 虚拟机（系统套娃，内核 OSSim.vm + 通用小工具 OSSim.vmKit）
   app id 仍是 'vpc'（兼容旧存档）。一打开就是"选择要启动的系统"，单击即在窗口里开机；
   运行时顶部工具栏：返回 / 重新启动 / 关机 / 全屏 / 第 N 层。
   NS.vmMigrate(S)：老存档补一次桌面"虚拟机"快捷方式（settings.vmIconV 标记，只补一次）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, esc } = OSSim.u;
  const K = () => OSSim.vmKit;
  const VM_EXE = 'C:\\Program Files\\Microsoft Virtual PC\\Virtual PC.exe';
  const LNK = '虚拟机.lnk';
  const MIGRATE_V = 1;

  /* ---------- 老存档迁移：桌面放一个"虚拟机"快捷方式（用户删掉后不再补） ---------- */
  NS.vmMigrate = function (S) {
    if ((S.settings.vmIconV || 0) >= MIGRATE_V) return;
    const fs = S.fs;
    try {
      if (!fs.exists(VM_EXE)) { fs.mkdir(fs.dirname(VM_EXE), { parents: true }); fs.write(VM_EXE, 'MZ 虚拟机', { mime: 'application/x-msdownload' }); }
      const p = S.paths.desktop + '\\' + LNK;
      if (!fs.exists(p)) fs.write(p, JSON.stringify({ ossimLnk: 1, target: VM_EXE }), { mime: 'application/x-ms-shortcut' });
      // 第一列、系统图标下面（格子空着才放，避免和用户摆好的图标冲突）
      const pos = Object.assign({}, S.settings.iconPos), key = 'f:' + LNK;
      if (!pos[key] && !Object.keys(pos).some(k => pos[k] && pos[k].c === 0 && pos[k].r === 4)) { pos[key] = { c: 0, r: 4 }; S.settings.iconPos = pos; }
    } catch (e) { console.warn('[xp vm] 迁移失败', e); }
    S.settings.vmIconV = MIGRATE_V;
    S.save();
  };

  NS.apps.vpc = {
    id: 'vpc', name: '虚拟机', icon: 'vpc', exe: 'Virtual PC.exe', mem: 160, minW: 420, minH: 320,
    reuseBy: (w, a) => !a.newWin,
    size: (a, S) => ({ w: Math.min(1024, S.root.clientWidth - 40), h: Math.min(720, S.root.clientHeight - 60), minW: 420, minH: 320 }),
    title: () => '虚拟机',
    render(body, api) {
      const S = api.S, win = api.win, store = S.ctx.store;
      let inst = null, cur = null, full = null, note = '';
      body.classList.add('xvm-host');

      /* ===== 选择系统 ===== */
      function showPicker() {
        if (inst) { inst.destroy(); inst = null; }
        if (full) setFull(false);
        cur = null;
        api.setTitle('虚拟机');
        const last = store.get('vm:last', null), L = K().layer();
        const all = K().list(last);
        const tile = o => '<div class="xvm-it" data-os="' + o.id + '" role="button" tabindex="0" title="单击启动 ' + esc(o.name) + '">' + K().logo(o.id, 48) +
          '<div class="tx"><div class="nm">' + esc(o.name) + '</div><div class="sub">' + esc(o.sub ? o.sub + ' · ' + o.formName : o.formName) + '</div>' + (o.last ? '<div class="lst">上次使用</div>' : '') + '</div></div>';
        const lastO = all.find(o => o.last);
        body.innerHTML = '<div class="xvm-pick"><div class="ex-side xvm-side">' +
          '<div class="tp strong"><div class="tph">虚拟机任务</div><div class="tpbody">' +
            (lastO ? '<div class="tpl" data-a="last">' + NS.ico('go', 16) + '<span>启动 ' + esc(lastO.name) + '（上次使用）</span></div>' : '') +
            '<div class="tpl" data-a="new">' + NS.ico('vpc', 16) + '<span>在新窗口中再开一台虚拟机</span></div></div></div>' +
          '<div class="tp"><div class="tph">其他任务</div><div class="tpbody">' +
            '<div class="tpl" data-a="wipe">' + NS.ico('delete', 16) + '<span>清除虚拟机里的数据...</span></div>' +
            '<div class="tpl" data-a="help">' + NS.ico('help', 16) + '<span>虚拟机帮助</span></div></div></div>' +
          '<div class="tp"><div class="tph">详细信息</div><div class="tpbody"><div class="tpd"><b>虚拟机</b><br>虚拟机就是开在窗口里的另一台电脑。这里启动的系统运行在<b>第 ' + L + ' 层</b>，它里面还可以再打开虚拟机。</div></div></div>' +
          '</div><div class="xvm-main"><div class="xvm-head">' + NS.ico('vpc', 48) + '<div><h1>选择要启动的系统</h1><p>单击一个系统，它就会在这个窗口里开机。虚拟机里是一台全新的电脑，和这台电脑互不影响。</p>' + (note ? '<p class="xvm-note">' + esc(note) + '</p>' : '') + '</div></div>' +
          '<div class="xvm-grp">电脑</div><div class="xvm-grid">' + all.filter(o => o.form === 'desktop').map(tile).join('') + '</div>' +
          '<div class="xvm-grp">手机和平板</div><div class="xvm-grid">' + all.filter(o => o.form !== 'desktop').map(tile).join('') + '</div></div></div>';
        note = '';
        fit();
      }
      function fit() { const p = q('.xvm-pick', body); if (p) p.classList.toggle('narrow', body.clientWidth < 620); }

      /* ===== 运行 ===== */
      function boot(os) {
        if (!OSSim.vm || !K()) return;
        store.set('vm:last', os);
        cur = os;
        let name = K().short(os);
        const L = K().layer();
        api.setTitle('虚拟机 - ' + name);
        body.innerHTML = '<div class="xvm-run"><div class="ex-bar ex-tools xvm-tb">' +
          '<span class="xp-tbtn big" data-a="back" title="关掉虚拟机，回到系统列表">' + NS.ico('back', 24) + '<span>返回</span></span><span class="ex-sep"></span>' +
          '<span class="xp-tbtn big" data-a="restart" title="重新启动虚拟机">' + NS.ico('refresh', 24) + '<span>重新启动</span></span>' +
          '<span class="xp-tbtn big" data-a="off" title="关闭虚拟机电源">' + NS.ico('shutdown', 24) + '<span>关机</span></span>' +
          '<span class="xp-tbtn big" data-a="full" title="全屏">' + NS.ico('display', 24) + '<span class="fl">全屏</span></span>' +
          '<span class="xvm-sp"></span><span class="xvm-who">' + K().logo(os, 20) + '<span>' + esc(name) + '</span></span><span class="xvm-layer" title="这台虚拟机运行在第 ' + L + ' 层">第 ' + L + ' 层</span></div>' +
          '<div class="xvm-scr"></div><div class="xp-status"><div class="xvm-st"></div><div class="fx" style="width:150px">' + esc(name) + ' · 第 ' + L + ' 层</div></div></div>';
        const st = q('.xvm-st', body);
        inst = K().run(q('.xvm-scr', body), os, {
          onState(s, os2) {
            if (os2 && os2 !== cur) { cur = os2; name = K().short(os2); api.setTitle('虚拟机 - ' + name); const w = body.querySelector('.xvm-who'); if (w) w.innerHTML = K().logo(os2, 20) + '<span>' + esc(name) + '</span>'; }   // 客户机在自己的选择页里换了系统
            if (s === 'off' || s === 'denied') { note = s === 'off' ? name + ' 已关机。' : ''; setTimeout(showPicker, 0); return; }
            st.textContent = s === 'booting' ? '正在启动 ' + name + '...' : s === 'restarting' ? '正在重新启动...' : s === 'menu' ? '虚拟机回到了系统选择页' : name + ' 正在运行';
            S.em.emit('vpc');
          }
        });
      }
      function setFull(on) {
        const el = win.el;
        if (on && !full) {
          full = win.getRect();
          el.classList.add('xvm-full');
          const r = S.root; Object.assign(el.style, { left: '0px', top: '0px', width: r.clientWidth + 'px', height: r.clientHeight + 'px' });
        } else if (!on && full) {
          el.classList.remove('xvm-full'); win.setRect(full); full = null;
        }
        const b = q('[data-a=full]', body);
        if (b) { b.title = full ? '退出全屏' : '全屏'; q('.fl', b).textContent = full ? '退出全屏' : '全屏'; b.classList.toggle('on', !!full); }
        if (inst) inst.focus();
      }
      function wipeMenu(anchor) {
        const items = K().list(null).map(o => ({ label: o.name.replace(/&/g, '&&'), action: async () => {
          const r = await api.msgbox({ title: '清除虚拟机里的数据', icon: 'warning', text: '确实要清除虚拟机里“' + o.name + '”的全部数据吗?\n\n其中的设置和文件都会被删除，下次启动时是一台全新的电脑。', buttons: ['是(&Y)', '否(&N)'], def: 1 });
          if (r !== 0) return;
          await OSSim.vm.wipe(o.id);
          api.msgbox({ title: '虚拟机', icon: 'info', text: '“' + o.name + '”的数据已清除。' });
        } }));
        api.menu(items, { anchor, side: 'right' });
      }

      body.addEventListener('click', e => {
        const it = e.target.closest('.xvm-it'); if (it) { boot(it.getAttribute('data-os')); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'last') boot(store.get('vm:last', 'xp'));
        else if (a === 'new') S.launch('vpc', { newWin: true });
        else if (a === 'wipe') wipeMenu(b);
        else if (a === 'help') S.launch('help', { topic: 'vpc' });
        else if (a === 'back') showPicker();
        else if (a === 'off') { note = K().short(cur) + ' 已关机。'; showPicker(); }
        else if (a === 'restart' && inst) inst.restart();
        else if (a === 'full') setFull(!full);
      });
      body.addEventListener('keydown', e => { const it = e.target.closest && e.target.closest('.xvm-it'); if (it && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); boot(it.getAttribute('data-os')); } });
      win.data.reuse = a => { if (a && a.os && !cur) boot(a.os); };
      win.on('focus', () => { if (inst) setTimeout(() => inst && inst.focus(), 0); });
      if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(body); api.cleanup(() => ro.disconnect()); }
      const offR = S.ctx.on('resize', () => { if (full) { const r = S.root; Object.assign(win.el.style, { width: r.clientWidth + 'px', height: r.clientHeight + 'px' }); } });
      api.cleanup(() => { if (typeof offR === 'function') offR(); if (inst) inst.destroy(); inst = null; S.em.emit('vpc'); });
      api.listen(document, 'keydown', e => { if (full && e.key === 'Escape' && e.ctrlKey && e.altKey) setFull(false); });
      if (api.args.os) boot(api.args.os); else showPicker();
    }
  };
})();
