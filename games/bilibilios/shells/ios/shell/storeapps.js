/* ===========================================================
   iOS · shell/storeapps.js —— App Store 下载的应用（来自共享目录 OSSim.storeApps）
   · 下载：图标先出现在主屏幕（变暗 + 饼状进度），完成后名字前有蓝点，第一次打开后消失
   · 运行：全屏运行 storeApps.mount()，theme.platform = 'ios'，深浅色跟随系统
   · 删除：长按图标 → 删除 App（storeApps.uninstall）
   主屏幕/应用注册里的 id 为 'sa-<目录 id>'
   sys.storeApps = { download(id), pause(id), state(id) → 'none'|'wait'|'load'|'paused'|'installed', progress(id), remove(id), open(id) }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const OS = 'ios';
  NS.storeAppId = id => 'sa-' + id;
  NS.isStoreApp = appId => typeof appId === 'string' && appId.indexOf('sa-') === 0;

  /* 应用定义（安装或下载中才注册，主屏幕/资源库/搜索才看得到） */
  function defFor(meta) {
    return {
      id: NS.storeAppId(meta.id), name: meta.name, short: meta.short || meta.name, icon: NS.storeAppId(meta.id),
      category: meta.category, storeApp: meta.id, statusBar: 'auto', bg: 'var(--ios-bg)',
      render(view, api) {
        const sys = api.sys;
        const box = U.h('<div class="ios-sa-host"><div class="ios-sa-load">' + NS.spinnerHTML(26) + '</div></div>');
        view.appendChild(box);
        let inst = null, dead = false;
        const theme = () => ({ dark: !!sys.settings.dark, accent: sys.settings.dark ? '#0a84ff' : '#007aff', radius: 12, platform: 'ios',
          font: '-apple-system, "SF Pro Text", "OSSim Inter", "PingFang SC", "Microsoft YaHei", sans-serif' });
        function start() {
          OSSim.storeApps.mount(meta.id, box, {
            os: OS, theme: theme(), fs: sys.fs,
            setTitle() {}, close: () => api.close(),
            notify: (t, b) => sys.notifs.push({ app: NS.storeAppId(meta.id), title: t || meta.name, body: b || '' })
          }).then(i => {
            if (dead) { i.destroy(); return; }
            inst = i; const ld = U.q('.ios-sa-load', box); if (ld) ld.remove();
            // 状态栏和底部横条区域用应用自己的背景色，看起来是一整块
            const fit = () => { try { const bgc = getComputedStyle(i.root || box.firstElementChild).backgroundColor; if (bgc && bgc !== 'rgba(0, 0, 0, 0)') view.style.background = bgc; } catch (e) {} };
            setTimeout(fit, 50); inst.__fit = fit;
          }).catch(err => {
            console.warn('[ios storeApp]', err);
            const ld = U.q('.ios-sa-load', box); if (ld) ld.remove();
            box.innerHTML = '<div class="ios-sa-err">' + NS.iconHTML(NS.storeAppId(meta.id), 72) + '<b>无法打开"' + U.esc(meta.name) + '"</b><p>App 数据加载失败，请检查网络后重试。</p><button class="ios-btn ios-sa-retry">重试</button></div>';
            U.q('.ios-sa-retry', box).addEventListener('click', () => { box.innerHTML = '<div class="ios-sa-load">' + NS.spinnerHTML(26) + '</div>'; start(); });
          });
        }
        start();
        api.on('theme', () => { if (inst && inst.setTheme) { inst.setTheme(theme()); setTimeout(() => inst.__fit && inst.__fit(), 60); } });
        return {
          onShow() { sys.storeApps && sys.storeApps.seen(meta.id); },
          onTerminate() { dead = true; if (inst) inst.destroy(); }
        };
      }
    };
  }
  NS.storeAppsShell = function (sys) {
    const S = OSSim.storeApps;
    if (!S) return;
    const dl = {}; // id → { p, ph:'wait'|'load'|'paused', t0, dur, done }
    const fresh = sys.store.get('saFresh', {}); // 新安装还没打开过（名字前蓝点）
    const reg = id => { const m = S.get(id); if (m && !NS.app(NS.storeAppId(id))) NS.defineApp(defFor(m)); };
    const unreg = id => { const i = NS.apps.findIndex(a => a.id === NS.storeAppId(id)); if (i >= 0) NS.apps.splice(i, 1); };
    S.installed(OS).forEach(reg);

    function addToHome(id) {
      const hid = NS.storeAppId(id), d = sys.home.data;
      if (sys.settings.newAppsTo === 'library') { sys.emit('apps-changed'); return; }
      if (d.dock.indexOf(hid) >= 0 || d.pages.some(p => p.indexOf(hid) >= 0)) return;
      // 放进第一个还有空位的主屏幕页（和 iOS 一样落在已有图标后面）
      const rows = sys.metrics.rows;
      const pg = d.pages.find(p => !sys.home.flow(p.concat([hid]), rows).over.length);
      (pg || d.pages[d.pages.length - 1]).push(hid);
      sys.home.save(); sys.home.build();
    }
    function removeFromHome(id) {
      const hid = NS.storeAppId(id), d = sys.home.data;
      d.pages.forEach(p => { const i = p.indexOf(hid); if (i >= 0) p.splice(i, 1); });
      const j = d.dock.indexOf(hid); if (j >= 0) d.dock.splice(j, 1);
      sys.home.save(); sys.home.build();
    }
    function emit(id) { sys.emit('store-progress', { id, state: api.state(id), p: api.progress(id) }); paintHome(id); }
    /* 主屏幕图标上的下载进度（饼图） */
    function paintHome(id) {
      const hid = NS.storeAppId(id);
      U.qa('.hs-app[data-app="' + hid + '"]', sys.home.el).forEach(n => {
        const d = dl[id];
        n.classList.toggle('hs-dl', !!d);
        n.classList.toggle('hs-fresh', !d && !!fresh[id]);
        let pie = U.q('.hs-pie', n);
        if (d) {
          if (!pie) { pie = U.h('<svg class="hs-pie" viewBox="0 0 40 40"><circle cx="20" cy="20" r="11" class="bg"/><circle cx="20" cy="20" r="5.5" class="fg"/></svg>'); U.q('.hs-icon-wrap', n).appendChild(pie); }
          const c = 2 * Math.PI * 5.5;
          const fg = U.q('.fg', pie);
          fg.style.strokeDasharray = c.toFixed(2); fg.style.strokeDashoffset = (c * (1 - d.p)).toFixed(2);
          pie.classList.toggle('paused', d.ph === 'paused'); pie.classList.toggle('waiting', d.ph === 'wait');
        } else if (pie) pie.remove();
        const lab = U.q('.hs-label', n);
        if (lab) lab.textContent = d ? (d.ph === 'paused' ? '已暂停' : d.ph === 'wait' ? '等待中…' : '正在载入…') : NS.shortName(NS.app(hid) || { name: '' });
      });
    }
    sys.on('home-built', () => { Object.keys(dl).concat(Object.keys(fresh)).forEach(paintHome); });

    let ticking = null;
    function tick() {
      const now = Date.now();
      let any = false;
      Object.keys(dl).forEach(id => {
        const d = dl[id];
        if (d.ph !== 'load') { any = any || d.ph === 'wait'; return; }
        any = true;
        d.p = Math.min(1, d.acc + (now - d.t0) / d.dur);
        if (d.p >= 1) {
          delete dl[id];
          S.install(OS, id);
          fresh[id] = Date.now(); sys.store.set('saFresh', fresh);
          NS.haptic(10);
        }
        emit(id);
      });
      if (!any) { clearInterval(ticking); ticking = null; }
    }
    const api = sys.storeApps = {
      state(id) { if (dl[id]) return dl[id].ph; return S.isInstalled(OS, id) ? 'installed' : 'none'; },
      progress: id => dl[id] ? dl[id].p : (S.isInstalled(OS, id) ? 1 : 0),
      download(id) {
        if (dl[id] || S.isInstalled(OS, id) || !S.get(id)) return;
        const dur = 2400 + (NS.hash(id) % 1800);
        dl[id] = { ph: 'wait', p: 0, acc: 0, dur };
        reg(id); addToHome(id); emit(id);
        setTimeout(() => { const d = dl[id]; if (!d || d.ph !== 'wait') return; d.ph = 'load'; d.t0 = Date.now(); emit(id); if (!ticking) ticking = setInterval(tick, 80); }, 900);
        if (!ticking) ticking = setInterval(tick, 80);
      },
      pause(id) { const d = dl[id]; if (!d) return; if (d.ph === 'load') { d.acc = d.p; d.ph = 'paused'; } else if (d.ph === 'paused') { d.ph = 'load'; d.t0 = Date.now(); if (!ticking) ticking = setInterval(tick, 80); } emit(id); },
      cancel(id) { if (!dl[id]) return; delete dl[id]; unreg(id); removeFromHome(id); emit(id); },
      remove(id) {
        if (dl[id]) return api.cancel(id);
        sys.apps.terminate(NS.storeAppId(id));
        S.uninstall(OS, id);
        delete fresh[id]; sys.store.set('saFresh', fresh);
      },
      seen(id) { if (fresh[id]) { delete fresh[id]; sys.store.set('saFresh', fresh); paintHome(id); } },
      open(id, o) { sys.openApp(NS.storeAppId(id), o); }
    };
    // 别的入口（比如别的系统合并后）安装/卸载时同步
    const off = S.on('change', e => {
      if (e.os !== OS) return;
      if (e.installed) { reg(e.id); addToHome(e.id); }
      else { unreg(e.id); removeFromHome(e.id); }
      emit(e.id); sys.emit('apps-changed');
    });
    sys.ctx.cleanup(() => { off && off(); clearInterval(ticking); });
    // 主屏幕上点下载中的图标：暂停 / 继续
    sys.home.el.addEventListener('click', e => {
      const n = e.target.closest('.hs-app.hs-dl');
      if (!n) return;
      e.stopPropagation();
      api.pause(n.getAttribute('data-app').slice(3));
    }, true);
  };
})();

/* ---------- 删除 / 移除 App 的对话框（主屏幕编辑与 App 资源库共用）、拷贝到剪贴板 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  /* drop：从主屏幕移除的回调；没有它表示这个图标本来就不在主屏幕上（App 资源库里） */
  NS.removeAppDialog = function (sys, id, drop) {
    const def = NS.app(id);
    if (!def) return;
    const store = NS.isStoreApp(id) || !!def.webclip;
    const del = () => def.webclip ? sys.webClips && sys.webClips.remove(id) : sys.alert({ title: '删除"' + def.name + '"？', message: '删除此 App 也将删除其数据。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => sys.storeApps.remove(id.slice(3)) }] });
    const btns = [];
    if (store) btns.push({ text: def.webclip ? '删除书签' : '删除 App', style: 'destructive', onTap: del });
    if (drop) btns.push({ text: '从主屏幕移除', onTap: drop });
    btns.push({ text: '取消', style: 'cancel' });
    if (!drop && !store) return;
    sys.alert({ title: (drop ? '移除' : '删除') + '"' + def.name + '"？', message: def.webclip ? '删除后，可以在 Safari 浏览器里重新"添加到主屏幕"。' : drop ? '从主屏幕移除会将 App 保留在 App 资源库中。' : '删除此 App 也将删除其数据。', buttons: btns });
  };
  NS.copyText = function (text, msg, sys) {
    const done = () => sys.toast(msg || '已拷贝');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, () => { fallback(); done(); }); return; }
    } catch (e) {}
    fallback(); done();
    function fallback() { try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } catch (e) {} }
  };
})();
