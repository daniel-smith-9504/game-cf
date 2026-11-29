/* Win11 · 商店应用包装：用 Win11 窗口包裹 OSSim.storeApps.mount()   NS.storeDef(sys, id) */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  NS.storeDef = function (sys, id) {
    const m = OSSim.storeApps.get(id); if (!m) return null;
    sys._sd = sys._sd || {};
    if (sys._sd[id]) return sys._sd[id];
    const theme = () => { const p = sys.prefs(); return { dark: p.appMode === 'dark', accent: p.accent, font: '"Segoe UI Variable Text","Segoe UI","Microsoft YaHei UI",sans-serif', radius: 8, platform: 'win' }; };
    return sys._sd[id] = {
      id: 'sa-' + id, name: m.name, py: m.py, keywords: (m.category || '') + ' ' + (m.short || ''), storeId: id,
      iconHtml: s => OSSim.storeApps.icon(id, { size: s, style: 'win' }),
      w: m.w || 520, h: (m.h || 600) + 32, minW: m.minW || 320, minH: m.minH || 300, resizable: m.resizable !== false, single: false,
      render(body, api) {
        body.style.cssText += ';position:relative;overflow:hidden';
        const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;overflow:auto'; body.appendChild(box);
        let inst = null, dead = false;
        OSSim.storeApps.mount(id, box, { os: 'win11', theme: theme(), fs: sys.fs, setTitle: api.setTitle, close: api.close, notify: (t, b) => sys.notify({ title: t, body: b, appName: m.name, app: 'sa-' + id }) })
          .then(i => { inst = i; if (dead) i.destroy(); }).catch(e => { box.textContent = '应用无法启动：' + e.message; });
        api.sub('prefs', () => inst && inst.setTheme && inst.setTheme(theme()));
        api.onClose(() => { dead = true; if (inst) inst.destroy(); });
      }
    };
  };
})();
