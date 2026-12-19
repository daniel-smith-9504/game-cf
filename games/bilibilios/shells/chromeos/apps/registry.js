/* ===========================================================
   ChromeOS · apps/registry.js —— 应用注册表、商店应用接入、文件关联
   内置应用：NS.defineApp({ id, name, icon?, w, h, minW, minH, single, hidden, keywords, launch?(S,opts), render(body, api), reuse?(win, opts) })
   商店应用：id = 'sa:<目录 id>'，打开时用 ChromeOS 窗口包住 OSSim.storeApps.mount()（theme.platform = 'chrome'）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  NS.apps = NS.apps || {};
  NS.defineApp = def => (NS.apps[def.id] = def);

  /* 启动器默认顺序 */
  NS.LAUNCHER = ['browser', 'files', 'vm', 'store', 'camera', 'gallery', 'settings', 'calculator', 'editor', 'clock', 'terminal', 'capture', 'explore', 'personalization', 'gdoc', 'gsheet', 'gslides'];
  const SA = () => OSSim.storeApps || null;
  NS.isStore = id => typeof id === 'string' && id.indexOf('sa:') === 0;

  /* 所有可显示在启动器里的应用 id（内置 + 已安装商店应用） */
  NS.allAppIds = function (S) {
    const ids = Object.keys(NS.apps).filter(id => !NS.apps[id].hidden && (!NS.apps[id].when || NS.apps[id].when(S)));
    const st = SA() ? SA().installed('chromeos').map(x => 'sa:' + x) : [];
    return ids.concat(st);
  };

  const storeDefs = {};
  NS.appDef = function (S, id) {
    if (NS.apps[id]) return NS.apps[id];
    if (!NS.isStore(id) || !SA()) return null;
    const sid = id.slice(3), a = SA().get(sid);
    if (!a || !SA().isInstalled('chromeos', sid)) return null;
    if (storeDefs[id]) return storeDefs[id];
    return (storeDefs[id] = {
      id, sid, store: true, name: a.name, desc: a.desc, keywords: [a.short, a.category, sid, a.developer],
      w: a.w || 640, h: (a.h || 520) + 36, minW: Math.max(320, a.minW || 320), minH: (a.minH || 360) + 36,
      resizable: a.resizable !== false, single: true,
      render(body, api) {
        const S = api.S;
        body.classList.add('cr-sa-body');
        body.innerHTML = '<div class="cr-sa-load">' + NS.ui.spinner(32) + '</div>';
        const theme = () => ({ dark: S.dark, accent: getComputedStyle(S.root).getPropertyValue('--cr-primary').trim() || '#3e5f90', font: "'OSSim Roboto', \"Noto Sans SC\", sans-serif", radius: 12, platform: 'chrome' });
        let inst = null, dead = false;
        SA().mount(sid, body, {
          os: 'chromeos', theme: theme(), fs: S.fs,
          store: S.guest ? undefined : OSSim.store.ns('chromeos:app:' + sid),
          setTitle: t => api.setTitle(t || a.name),
          close: () => api.close(),
          notify: (t, b) => S.notify({ app: a.name, appId: id, iconUrl: S.iconUrl(id), title: t, body: b || '' })
        }).then(r => {
          if (dead) { r.destroy(); return; }
          inst = r; const ld = body.querySelector('.cr-sa-load'); ld && ld.remove();
        }).catch(err => {
          body.innerHTML = '<div class="cr-empty-page"><img src="' + S.iconUrl(id) + '" width="64"><div class="t">无法打开“' + OSSim.u.esc(a.name) + '”</div><div class="d">' + OSSim.u.esc(err && err.message || '应用文件加载失败') + '</div></div>';
        });
        const off = S.on('theme', () => inst && inst.setTheme(theme()));
        api.onClose(() => { dead = true; off(); inst && inst.destroy(); });
      }
    });
  };

  const iconCache = {};
  NS.appIconFor = function (S, id) {
    if (NS.apps[id] && NS.apps[id].iconUrl) return NS.apps[id].iconUrl();
    if (NS.apps[id]) return NS.appIconUrl(NS.apps[id].iconId || id);
    if (NS.isStore(id) && SA()) {
      const sid = id.slice(3);
      return iconCache[sid] || (iconCache[sid] = OSSim.u.svgUrl(SA().icon(sid, { size: 96, style: 'chrome' })));
    }
    return NS.appIconUrl('unknown');
  };

  /* 文件关联：默认用哪个应用打开 */
  NS.openWith = function (st) {
    const m = st.mime || '', ext = st.ext;
    const ok = OSSim.office && OSSim.office.kindOfPath(st.name || '');
    if (ok) return NS.officeAppOf(ok);
    if (/^image\//.test(m) || /^video\//.test(m)) return 'gallery';
    if (/^audio\//.test(m)) return 'gallery';
    if (ext === 'html' || ext === 'htm' || ext === 'pdf') return 'browser';
    if (/^text\//.test(m) || /json|javascript|x-python|x-sh|x-c|csv|xml|markdown/.test(m) || ['txt', 'md', 'log', 'ini', 'conf', 'c', 'h', 'py', 'js', 'css', 'csv', 'sh', ''].indexOf(ext) >= 0 || /^\./.test(st.name) || st.name === 'Makefile') return 'editor';
    return null;
  };
  /* "打开方式"候选 */
  NS.openWithList = function (st) {
    const m = st.mime || '', out = [];
    const ok = OSSim.office && OSSim.office.kindOfPath(st.name || '');
    if (ok) out.push(NS.officeAppOf(ok));
    if (/^image\//.test(m) || /^video\//.test(m) || /^audio\//.test(m)) out.push('gallery');
    if (/^text\/|json|javascript|csv|markdown|xml/.test(m) || NS.openWith(st) === 'editor') out.push('editor');
    if (/^text\/html|^image\/|pdf|^text\/plain/.test(m)) out.push('browser');
    return out.filter((x, i) => out.indexOf(x) === i);
  };
})();
