/* ===========================================================
   OSSim · Windows XP —— 共享商店应用的安装 / 卸载 / 快捷方式 / 运行宿主窗口
   NS.xpStore：install(S,id,opts) uninstall(S,id) readJson(S,path) shortcut(S,dir,name,target) launch(S,id)
   应用 storeapp：用 XP 窗口包住 OSSim.storeApps.mount()
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { esc, fmtDate } = OSSim.u;
  const SA = () => OSSim.storeApps;
  const safe = s => String(s || '').replace(/[\\/:*?"<>|]/g, '').trim() || '应用';

  const X = NS.xpStore = {
    OS: 'xp',
    app: id => (SA() ? SA().get(id) : null),
    list: () => (SA() ? SA().list() : []),
    isInstalled: (S, id) => !!(SA() && SA().isInstalled('xp', id) && S.settings.installs && S.settings.installs[id]),
    info: (S, id) => (S.settings.installs || {})[id] || null,
    setupName: app => safe(app.name) + '_setup.exe',
    defaultDir: app => 'C:\\Program Files\\' + safe(app.developer) + '\\' + safe(app.name),
    sizeBytes: app => Math.round(parseFloat(app.size || '2') * 1048576),
    /* 读取 JSON 内容的伪可执行文件 / 快捷方式 */
    readJson(S, path) {
      try { const t = S.fs.read(path); if (!/^\s*\{/.test(t)) return null; return JSON.parse(t); } catch (e) { return null; }
    },
    shortcut(S, dir, name, target) {
      if (!S.fs.exists(dir)) S.fs.mkdir(dir, { parents: true });
      const fname = S.fs.uniqueName(dir, safe(name), '.lnk');
      const p = S.fs.join(S.fs.split(dir).concat(fname));
      S.fs.write(p, JSON.stringify({ ossimLnk: 1, target }), { mime: 'application/x-ms-shortcut' });
      return p;
    },
    /* 下载得到的安装程序文件内容 */
    setupFile: app => JSON.stringify({ ossimSetup: 1, app: app.id, name: app.name, version: app.version, publisher: app.developer }),
    install(S, id, o) {
      const app = X.app(id); if (!app) throw new Error('未知应用');
      o = Object.assign({ dir: X.defaultDir(app), desktop: true, startmenu: true }, o || {});
      const fs = S.fs, dir = fs.norm(o.dir);
      fs.mkdir(dir, { parents: true });
      const exe = fs.join(fs.split(dir).concat(id + '.exe'));
      const un = fs.join(fs.split(dir).concat('uninst.exe'));
      fs.write(exe, JSON.stringify({ ossimApp: 1, app: id }), { mime: 'application/x-msdownload' });
      fs.write(un, JSON.stringify({ ossimUninst: 1, app: id }), { mime: 'application/x-msdownload' });
      fs.write(fs.join(fs.split(dir).concat('说明.txt')), app.name + ' ' + app.version + '\r\n' + app.developer + '\r\n\r\n' + (app.longDesc || app.desc) + '\r\n\r\n安装日期: ' + fmtDate(new Date(), 'YYYY-M-D H:mm') + '\r\n');
      const links = [];
      if (o.desktop) links.push(X.shortcut(S, S.paths.desktop, app.name, exe));
      if (o.startmenu) {
        const smDir = S.paths.startmenu + '\\程序\\' + safe(app.name);
        links.push(X.shortcut(S, smDir, app.name, exe));
        links.push(X.shortcut(S, smDir, '卸载 ' + app.name, un));
        links.push(smDir);
      }
      S.settings.installs = Object.assign({}, S.settings.installs, { [id]: { dir, exe, links, date: Date.now(), size: X.sizeBytes(app) } });
      S.save();
      SA().install('xp', id);
      S.em.emit('store', id);
      return exe;
    },
    uninstall(S, id) {
      const inf = X.info(S, id);
      S.wm.list().filter(w => w.data.saId === id).forEach(w => w.close(true));
      if (inf) {
        (inf.links || []).forEach(p => { try { S.fs.rm(p, { recursive: true, force: true }); } catch (e) {} });
        try { S.fs.rm(inf.dir, { recursive: true, force: true }); } catch (e) {}
        // 空的厂商文件夹一并删除
        try { const par = S.fs.dirname(inf.dir); if (/^C:\\Program Files\\[^\\]+$/i.test(par) && !S.fs.list(par).length) S.fs.rm(par, { recursive: true }); } catch (e) {}
      }
      const all = Object.assign({}, S.settings.installs); delete all[id]; S.settings.installs = all; S.save();
      if (SA()) SA().uninstall('xp', id);
      S.em.emit('store', id);
    },
    launch(S, id) {
      if (!X.app(id)) return null;
      if (!X.isInstalled(S, id)) { S.ui.msgbox({ title: '快捷方式出错', icon: 'error', text: '此快捷方式所指向的程序已经被删除。' }); return null; }
      return S.launch('storeapp', { id });
    },
    /* 资源管理器里显示的图标名 */
    iconForFile(S, st) {
      if (!st || st.isDir) return null;
      if (st.ext !== 'exe' && st.ext !== 'lnk') return null;
      const j = X.readJson(S, st.path); if (!j) return null;
      if (j.ossimLnk) {
        const t = S.fs.stat(j.target);
        if (!t) return 'unknown';
        return X.iconForFile(S, t) || S.iconFor(t);
      }
      if (j.ossimApp) return 'sa:' + j.app;
      if (j.ossimSetup) return 'setup';
      if (j.ossimUninst) return 'setup';
      return null;
    },
    /* 双击 .exe / .lnk —— 返回 true 表示已处理 */
    open(S, st) {
      const j = X.readJson(S, st.path); if (!j) return false;
      if (j.ossimLnk) {
        if (!S.fs.exists(j.target)) { S.ui.msgbox({ title: '快捷方式出错', icon: 'warning', text: '快捷方式“' + S.displayName(st.path, st) + '”指向的项目“' + S.fs.basename(j.target) + '”已经更改或移动，所以该快捷方式无法正常工作。' }); return true; }
        S.openPath(j.target); return true;
      }
      if (j.ossimApp) { X.launch(S, j.app); return true; }
      if (j.ossimSetup) { S.launch('setup', { path: st.path }); return true; }
      if (j.ossimUninst) { S.launch('setup', { uninstall: j.app }); return true; }
      return false;
    }
  };

  /* ---------- 商店应用宿主窗口 ---------- */
  NS.apps.storeapp = {
    id: 'storeapp', name: '应用程序', icon: 'app', noMfu: true,
    reuseBy: (w, a) => w.data.saId === a.id,
    size: a => { const m = X.app(a.id) || {}; return { w: (m.w || 600) + 6, h: (m.h || 440) + 32, minW: (m.minW || 320) + 6, minH: (m.minH || 300) + 32, resizable: !!m.resizable, maximizable: !!m.resizable }; },
    title: a => (X.app(a.id) || {}).name || '应用程序',
    render(body, api) {
      const S = api.S, id = api.args.id, meta = X.app(id);
      api.win.data.saId = id; api.win.data.exe = id + '.exe';
      api.setIcon('sa:' + id);
      body.classList.add('xp-sa-host');
      if (!meta) { body.textContent = '找不到应用程序。'; return; }
      let inst = null, dead = false;
      SA().mount(id, body, {
        os: 'xp', fs: S.fs,
        theme: { dark: false, accent: '#316ac5', font: 'Tahoma, "宋体", SimSun, "Microsoft YaHei", sans-serif', radius: 3, platform: 'xp' },
        setTitle: t => api.setTitle(t || meta.name),
        close: () => api.close(),
        notify: (t, b) => S.balloon(t, b || '', 'info')
      }).then(h => { if (dead) h.destroy(); else inst = h; }).catch(e => {
        body.innerHTML = '<div class="xp-sa-err">' + NS.ico('error', 32) + '<div>无法启动“' + esc(meta.name) + '”。<br>' + esc(e.message || e) + '</div></div>';
      });
      api.cleanup(() => { dead = true; if (inst) inst.destroy(); });
    }
  };
})();
