/* ===========================================================
   OSSim · Windows XP —— Internet Explorer 文件下载：
   “文件下载”询问框（打开/保存）→ 下载进度框 → 安全警告 → 运行安装程序
   NS.xpDownload(S, ownerWin, appId)
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  const { q, esc } = OSSim.u;
  const HOST = 'BiliBiliOS 软件库';   // 下载来源（“添加或删除程序 → 添加新程序”里下载；不再有软件下载站网页）

  function securityWarning(S, owner, app, file) {
    return new Promise(res => {
      let done = false;
      const w = S.ui.dialog({
        title: 'Internet Explorer - 安全警告', owner, w: 420, h: 236, noEsc: true,
        html: '<div class="dl-sec"><div class="dl-q">您想运行此软件吗?</div><div class="dl-kv"><span>名称:</span><b>' + esc(file) + '</b><span>发行者:</span><b class="lnk">' + esc(app.developer) + '</b></div>' +
          '<div class="xp-dlg-btns"><button class="xp-btn def" data-r>运行(<u>R</u>)</button><button class="xp-btn" data-cancel>不运行(<u>D</u>)</button></div>' +
          '<div class="dl-warn">' + NS.ico('security', 32) + '<div>来自 Internet 的文件可能对您有所帮助，但此文件类型可能危害您的计算机。请仅运行来自您信任的发行者的软件。</div></div></div>',
        onClose: () => { if (!done) { done = true; res(false); } }
      });
      q('[data-r]', w.body).addEventListener('click', () => { done = true; w.close(true); res(true); });
      q('[data-cancel]', w.body).addEventListener('click', () => { done = true; w.close(true); res(false); });
    });
  }

  function progress(S, owner, app, file, dest, run) {
    const total = NS.xpStore.sizeBytes(app);
    let got = 0, timer = null, finished = false;
    const w = S.ui.dialog({
      title: '已完成 0% - ' + file, owner: null, w: 400, h: 292, noTask: false, minimizable: true,
      html: '<div class="dl-pr"><div class="dl-anim"><span class="g">' + NS.ico('internet', 32) + '</span><span class="dots"><i></i><i></i><i></i><i></i><i></i></span><span class="f">' + NS.ico('folder-open', 32) + '</span></div>' +
        '<div class="dl-what">正在保存:<br>' + esc(file) + ' 来自 ' + HOST + '</div><div class="dl-bar"><i></i></div>' +
        '<div class="dl-kv2"><span>估计剩余时间:</span><b class="eta"></b><span>下载到:</span><b class="to">' + esc(dest) + '</b><span>传输速度:</span><b class="rate"></b></div>' +
        '<label class="dl-cl"><input type="checkbox" class="cl">下载完成后关闭此对话框(<u>C</u>)</label>' +
        '<div class="xp-dlg-btns"><button class="xp-btn" data-open disabled>打开(<u>O</u>)</button><button class="xp-btn" data-folder disabled>打开文件夹(<u>F</u>)</button><button class="xp-btn" data-cancel>取消</button></div></div>',
      onClose: () => { clearInterval(timer); }
    });
    const b = w.body, fmt = n => (n / 1048576).toFixed(1) + ' MB';
    const rate = 380 + Math.round(Math.random() * 300);
    function tick() {
      got = Math.min(total, got + rate * 1024 * 0.25 * (0.8 + Math.random() * 0.4));
      const pct = Math.floor(got / total * 100);
      q('.dl-bar i', b).style.width = pct + '%';
      w.setTitle('已完成 ' + pct + '% - ' + file);
      q('.eta', b).textContent = Math.max(0, Math.ceil((total - got) / (rate * 1024))) + ' 秒 (已复制 ' + fmt(got) + '，共 ' + fmt(total) + ')';
      q('.rate', b).textContent = rate + ' KB/秒';
      if (got >= total) finish();
    }
    function finish() {
      clearInterval(timer); finished = true;
      S.fs.write(dest, NS.xpStore.setupFile(app), { mime: 'application/x-msdownload' });
      w.setTitle('下载完毕');
      b.querySelector('.dl-anim').classList.add('done');
      q('.dl-what', b).innerHTML = '下载完毕<br>' + esc(file) + ' 来自 ' + HOST;
      q('.eta', b).textContent = '已下载 ' + fmt(total) + '，用时 ' + Math.max(1, Math.round(total / (rate * 1024))) + ' 秒';
      q('[data-open]', b).disabled = false; q('[data-folder]', b).disabled = false;
      q('[data-cancel]', b).innerHTML = '关闭';
      if (run) { w.close(true); runSetup(); return; }
      if (q('.cl', b).checked) w.close(true);
    }
    async function runSetup() { if (await securityWarning(S, null, app, file)) S.launch('setup', { path: dest }); }
    q('[data-open]', b).addEventListener('click', () => { w.close(true); runSetup(); });
    q('[data-folder]', b).addEventListener('click', () => { w.close(true); S.launch('explorer', { path: S.fs.dirname(dest) }); });
    q('[data-cancel]', b).addEventListener('click', () => { w.close(true); });
    timer = setInterval(tick, 250); tick();
    void owner; void finished;
  }

  NS.xpDownload = function (S, owner, id) {
    const app = NS.xpStore.app(id); if (!app) return;
    const file = NS.xpStore.setupName(app);
    const w = S.ui.dialog({
      title: '文件下载', owner, w: 400, h: 278,
      html: '<div class="dl-ask"><div class="dl-q">您想打开或保存此文件吗?</div><div class="dl-file">' + NS.ico('setup', 32) + '<div class="dl-kv"><span>名称:</span><b>' + esc(file) + '</b><span>类型:</span><b>应用程序, ' + esc(app.size) + '</b><span>发送者:</span><b>' + HOST + '</b></div></div>' +
        '<div class="xp-dlg-btns"><button class="xp-btn" data-open>打开(<u>O</u>)</button><button class="xp-btn def" data-save>保存(<u>S</u>)</button><button class="xp-btn" data-cancel>取消</button></div>' +
        '<label class="dl-cl"><input type="checkbox" checked disabled>打开此类文件前总是询问(<u>W</u>)</label>' +
        '<div class="dl-warn">' + NS.ico('security', 32) + '<div>来自 Internet 的文件可能对您有所帮助，但某些文件可能危害您的计算机。如果您不信任其来源，请不要打开或保存该软件。</div></div></div>'
    });
    q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
    q('[data-open]', w.body).addEventListener('click', () => {
      w.close(true);
      const dir = S.paths.home + '\\Local Settings\\Temporary Internet Files';
      if (!S.fs.exists(dir)) S.fs.mkdir(dir, { parents: true });
      progress(S, owner, app, file, dir + '\\' + file, true);
    });
    q('[data-save]', w.body).addEventListener('click', async () => {
      w.close(true);
      const p = await S.ui.fileDialog({ mode: 'save', title: '另存为', owner, dir: S.paths.desktop, name: file, filters: [{ label: '应用程序', ext: ['exe'] }] });
      if (p) progress(S, owner, app, file, p, false);
    });
  };
})();
