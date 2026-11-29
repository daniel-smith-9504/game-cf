/* ===========================================================
   Win7 · 文件下载对话框 / 下载进度 / 下载栏
   「软件下载」程序（softdl.js）点“下载”→ 文件下载 - 安全警告（运行/保存）→ 进度 → 保存到「下载」文件夹（xxx-setup.exe）
   → 下载栏（运行 / 打开文件夹）；运行安装包 → UAC → 安装向导（store.js）
   IE 不再有软件下载站（浏览器只能上哔哩哔哩），NS.ieDownload 只是保留的兼容别名
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const S = OSSim.storeApps;
  const SRC = 'BiliBiliOS 软件库';

  function saveSetup(sys, id) {
    const dir = sys.F.P.downloads;
    if (!sys.fs.exists(dir)) sys.fs.mkdir(dir, { parents: true });
    let path = dir + '\\' + NS.setupName(id);
    if (sys.fs.exists(path)) path = sys.fs.norm(sys.fs.uniqueName(dir, id + '-setup', '.exe'), dir);
    sys.fs.write(path, 'setup:' + id);
    return path;
  }

  /* 文件下载对话框 + 进度 + 下载栏。api 为发起下载的窗口的 api；o.done(path) 下载完成后回调 */
  NS.softDownload = function (api, id, o) {
    o = o || {};
    const sys = api.sys, a = S && S.get(id);
    if (!a) return;
    const name = NS.setupName(id);
    const row = '<div class="fd-r">' + NS.icon('file-exe', 32) + '<div><b>名称:</b> ' + esc(name) + '<br><b>类型:</b> 应用程序，' + esc(a.size || '') + '<br><b>来源:</b> ' + SRC + '</div></div>';
    sys.ui.dialog({
      title: '文件下载 - 安全警告', owner: api.win, w: 440, cancelValue: 'cancel',
      render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column"><div class="dt"><span class="inst">您想运行或保存此文件吗?</span>' + row + '</div></div>' +
          '<div class="w7-dlg-btns"><button class="default fd-run">运行(R)</button><button class="fd-save">保存(S)</button><button class="fd-no">取消</button></div></div>';
        b.querySelector('.fd-run').onclick = () => done('run');
        b.querySelector('.fd-save').onclick = () => done('save');
        b.querySelector('.fd-no').onclick = () => done('cancel');
      }
    }).then(r => {
      if (r === 'cancel' || !r) return;
      progress(api, a, name, r === 'run' ? 'run' : 'save', o);
    });
  };
  NS.ieDownload = NS.softDownload;

  function progress(api, a, name, mode, o) {
    const sys = api.sys, id = a.id;
    let cancelled = false, timer = 0;
    sys.ui.dialog({
      title: '文件下载', owner: api.win, w: 420, cancelValue: false,
      render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column"><div class="dt"><span class="inst">正在下载 ' + esc(name) + '</span>来源: ' + SRC + '<br><div class="su-bar" style="margin:10px 0"><i></i></div><span class="fd-st">已下载 0%</span></div></div>' +
          '<div class="w7-dlg-btns"><button class="fd-cancel">取消</button></div></div>';
        let p = 0;
        w.on && w.on('close', () => clearInterval(timer));
        b.querySelector('.fd-cancel').onclick = () => { cancelled = true; clearInterval(timer); done(false); };
        timer = setInterval(() => {
          p = Math.min(100, p + 6 + Math.random() * 9);
          b.querySelector('.su-bar i').style.width = p + '%'; b.querySelector('.fd-st').textContent = '已下载 ' + Math.floor(p) + '%';
          if (p >= 100) { clearInterval(timer); done(true); }
        }, sys.ctx.fast ? 15 : 110);
      }
    }).then(ok => {
      if (!ok || cancelled) return;
      const path = saveSetup(sys, id);
      showBar(api, a, path);
      if (o.done) o.done(path);
      if (mode === 'run') sys.open(path);
    });
  }

  /* 下载栏：放进窗口里的 [data-dlbar] 容器末尾（IE 是 .ie-view，放在状态栏前）；窗口已关闭就不显示 */
  function showBar(api, a, path) {
    const body = api.win.body;
    if (!body || !body.isConnected) return;
    const slot = body.querySelector('[data-dlbar]'), view = slot || body.querySelector('.ie-view');
    if (!view) return;
    const old = view.querySelector('.ie-dlbar'); if (old) old.remove();
    const bar = document.createElement('div'); bar.className = 'ie-dlbar';
    bar.innerHTML = NS.icon('file-exe', 16) + '<span>已完成 ' + esc(api.sys.fs.basename(path)) + ' 的下载。</span><button class="b-run">运行(R)</button><button class="b-dir">打开文件夹(F)</button><span class="b-x" data-tip="关闭">✕</span>';
    if (slot) view.appendChild(bar); else view.insertBefore(bar, view.querySelector('.ie-sb'));
    bar.querySelector('.b-run').onclick = () => {
      bar.remove();
      if (api.sys.fs.exists(path)) api.sys.open(path);
      else api.sys.ui.msgbox({ title: '软件下载', icon: 'error', text: '找不到“' + path + '”。该文件可能已被移动或删除。', owner: api.win });
    };
    bar.querySelector('.b-dir').onclick = () => api.sys.launch('explorer', { path: api.sys.F.P.downloads });
    bar.querySelector('.b-x').onclick = () => bar.remove();
  }
})();
