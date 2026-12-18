/* ===========================================================
   OSSim · Windows XP —— 安装向导 / 卸载程序（Wizard 97 风格）
   S.launch('setup', { path: 'xxx_setup.exe' })  安装
   S.launch('setup', { uninstall: id })          卸载
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, sleep } = OSSim.u;

  const LICENSE = n => '最终用户许可协议\r\n\r\n请仔细阅读以下条款。安装或使用“' + n + '”即表示您同意本协议的全部条款。\r\n\r\n1. 授权：开发者授予您在本计算机上安装和使用本软件的非独占许可。\r\n2. 限制：不得对本软件进行反向工程、出租或转售。\r\n3. 数据：本软件只在本机保存您的数据，不会上传任何信息。\r\n4. 免责：本软件按“现状”提供，不附带任何明示或暗示的担保。\r\n5. 终止：您可以随时通过“控制面板 → 添加或删除程序”卸载本软件，本协议随即终止。\r\n\r\n（本软件来自 BiliBiliOS 共享应用库，在 Windows XP 复刻环境中运行。）';

  /* 浏览文件夹对话框 */
  NS.browseFolder = function (S, owner, start, title) {
    return new Promise(res => {
      let target = start && S.fs.isDir(start) ? start : 'C:\\Program Files';
      let done = false;
      const exp = new Set(['c:', 'd:', 'c:\\program files']);
      const w = S.ui.dialog({
        title: title || '浏览文件夹', owner, w: 320, h: 360,
        html: '<div class="xp-dlg"><div>选择要安装到的文件夹:</div><div class="xp-list bf" style="flex:1"></div><div class="xp-dlg-btns"><button class="xp-btn" data-new style="margin-right:auto">新建文件夹(<u>M</u>)</button><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>',
        onClose: () => { if (!done) { done = true; res(null); } }
      });
      const list = q('.bf', w.body);
      function paint() {
        const node = (p, name, icon, d) => {
          let s = '<div class="row' + (p.toLowerCase() === target.toLowerCase() ? ' sel' : '') + '" data-p="' + esc(p) + '" style="padding-left:' + (4 + d * 16) + 'px">' + NS.ico(icon, 16) + ' ' + esc(name) + '</div>';
          if (exp.has(p.toLowerCase())) { try { S.fs.list(p).filter(x => x.isDir).forEach(x => { s += node(x.path, x.name, S.iconFor(x), d + 1); }); } catch (e) {} }
          return s;
        };
        list.innerHTML = node('C:', S.driveLabel('C:'), 'harddrive', 0) + node('D:', S.driveLabel('D:'), 'harddrive', 0);
        const cur = q('.row.sel', list); if (cur) cur.scrollIntoView({ block: 'nearest' });
      }
      paint();
      list.addEventListener('click', e => { const r = e.target.closest('.row'); if (!r) return; target = r.getAttribute('data-p'); const k = target.toLowerCase(); exp.has(k) ? exp.delete(k) : exp.add(k); paint(); });
      q('[data-new]', w.body).addEventListener('click', () => { const n = S.fs.uniqueName(target, '新建文件夹'); S.fs.mkdir(S.fs.join(S.fs.split(target).concat(n))); exp.add(target.toLowerCase()); paint(); });
      q('[data-ok]', w.body).addEventListener('click', () => { done = true; w.close(true); res(target); });
      q('[data-cancel]', w.body).addEventListener('click', () => { done = true; w.close(true); res(null); });
    });
  };

  NS.apps.setup = {
    id: 'setup', name: '安装程序', icon: 'setup', exe: 'setup.exe', w: 503, h: 392, resizable: false, maximizable: false, noMfu: true,
    title: (a, S) => {
      const X = NS.xpStore;
      if (a.uninstall) { const m = X.app(a.uninstall); return (m ? m.name : '') + ' 卸载'; }
      const j = a.path && X.readJson(S, a.path); const m = j && X.app(j.app);
      return m ? '安装 - ' + m.name : '安装程序';
    },
    render(body, api) {
      const S = api.S, X = NS.xpStore, fs = api.fs;
      let id = api.args.uninstall;
      if (!id && api.args.path) { const j = X.readJson(S, api.args.path); id = j && j.app; api.win.data.exe = fs.basename(api.args.path); }
      const app = id && X.app(id);
      body.classList.add('su');
      if (!app) {
        body.innerHTML = '';
        api.timeout(() => { api.close(true); S.ui.msgbox({ title: '安装程序', icon: 'error', text: api.args.uninstall ? '找不到要卸载的程序。' : '安装程序已损坏，无法继续。\n\n请重新下载安装程序。' }); }, 0);
        return;
      }
      api.setIcon('setup');
      const big = NS.iconUrl('sa:' + id);
      const st = { page: 0, accept: false, dir: (X.info(S, id) || {}).dir || X.defaultDir(app), desktop: true, startmenu: true, run: true, busy: false };
      body.innerHTML = '<div class="su-page"></div><div class="su-foot"><button class="xp-btn su-back">&lt; 上一步(<u>B</u>)</button><button class="xp-btn def su-next">下一步(<u>N</u>) &gt;</button><button class="xp-btn su-cancel">取消</button></div>';
      const pg = q('.su-page', body), bBack = q('.su-back', body), bNext = q('.su-next', body), bCancel = q('.su-cancel', body);
      const banner = (title, html) => '<div class="su-ban"><div class="su-side"><img src="' + big + '" width="64" height="64" alt=""></div><div class="su-bt"><h1>' + title + '</h1>' + html + '</div></div>';
      const inner = (title, sub, html) => '<div class="su-in"><div class="su-head"><div><b>' + title + '</b><span>' + sub + '</span></div><img src="' + big + '" width="40" height="40" alt=""></div><div class="su-body">' + html + '</div></div>';
      const needMB = (X.sizeBytes(app) / 1048576 * 1.4).toFixed(1);

      if (api.args.uninstall) return uninstall();

      function render() {
        const p = st.page;
        bBack.style.visibility = p > 0 && p < 4 ? 'visible' : 'hidden';
        bNext.disabled = false; bCancel.disabled = false;
        bNext.innerHTML = p === 3 ? '安装(<u>I</u>)' : p === 5 ? '完成(<u>F</u>)' : '下一步(<u>N</u>) &gt;';
        bCancel.style.visibility = p === 5 ? 'hidden' : 'visible';
        if (p === 0) pg.innerHTML = banner('欢迎使用 ' + esc(app.name) + ' 安装向导', '<p>现在将安装 ' + esc(app.name) + ' ' + esc(app.version) + ' 到您的电脑中。</p><p>推荐您在继续安装前关闭所有其它应用程序。</p><p>单击“下一步”继续，或单击“取消”退出安装程序。</p>');
        else if (p === 1) {
          pg.innerHTML = inner('许可协议', '继续安装前请阅读下列重要信息。', '<p>请仔细阅读下列许可协议。您在继续安装前必须同意这些协议条款。</p><textarea class="su-lic" readonly>' + esc(LICENSE(app.name)) + '</textarea><label><input type="radio" name="su-a" value="1"' + (st.accept ? ' checked' : '') + '>我同意此协议(<u>A</u>)</label><label><input type="radio" name="su-a" value="0"' + (st.accept ? '' : ' checked') + '>我不同意此协议(<u>D</u>)</label>');
          qa('[name=su-a]', pg).forEach(r => r.addEventListener('change', () => { st.accept = r.value === '1' && r.checked; bNext.disabled = !st.accept; }));
          bNext.disabled = !st.accept;
        } else if (p === 2) {
          pg.innerHTML = inner('选择目标位置', '将 ' + esc(app.name) + ' 安装到什么地方?', '<p>' + NS.ico('folder', 32) + ' 安装程序将把 ' + esc(app.name) + ' 安装到下列文件夹中。</p><p>单击“下一步”继续。如果您要选择不同的文件夹，请单击“浏览”。</p><div class="su-row"><input type="text" class="su-dir"><button class="xp-btn su-br">浏览(<u>R</u>)...</button></div>' +
            '<label><input type="checkbox" class="su-dt"' + (st.desktop ? ' checked' : '') + '>创建桌面快捷方式(<u>D</u>)</label><label><input type="checkbox" class="su-sm"' + (st.startmenu ? ' checked' : '') + '>在「开始」菜单中创建程序文件夹(<u>S</u>)</label><p class="su-need">至少需要 ' + needMB + ' MB 的空闲磁盘空间。</p>');
          const d = q('.su-dir', pg); d.value = st.dir;
          d.addEventListener('input', () => { st.dir = d.value; });
          q('.su-dt', pg).addEventListener('change', e => { st.desktop = e.target.checked; });
          q('.su-sm', pg).addEventListener('change', e => { st.startmenu = e.target.checked; });
          q('.su-br', pg).addEventListener('click', async () => { const f = await NS.browseFolder(S, api.win, fs.isDir(st.dir) ? st.dir : fs.dirname(st.dir)); if (f) { st.dir = f.replace(/\\$/, '') + '\\' + app.name.replace(/[\\/:*?"<>|]/g, ''); d.value = st.dir; } });
        } else if (p === 3) {
          pg.innerHTML = inner('准备安装', '安装程序现在准备开始安装 ' + esc(app.name) + ' 到您的电脑中。', '<p>单击“安装”继续此安装程序。如果您想要回顾或改变设置，请单击“上一步”。</p><textarea class="su-sum" readonly>目标位置:\r\n      ' + esc(st.dir) + '\r\n\r\n' + (st.startmenu ? '「开始」菜单文件夹:\r\n      ' + esc(app.name) + '\r\n\r\n' : '') + '附加任务:\r\n      ' + (st.desktop ? '创建桌面快捷方式' : '（无）') + '</textarea>');
        } else if (p === 4) {
          pg.innerHTML = inner('正在安装', '安装程序正在安装 ' + esc(app.name) + ' 到您的电脑中，请等待。', '<p class="su-file">正在解压缩文件...</p><div class="su-bar"><i></i></div>');
          bNext.disabled = true; bCancel.disabled = true; bBack.style.visibility = 'hidden';
          doInstall();
        } else {
          pg.innerHTML = banner(esc(app.name) + ' 安装向导完成', '<p>安装程序已在您的电脑中安装了 ' + esc(app.name) + '。此应用程序可以通过选择安装的快捷方式运行。</p><p>单击“完成”退出安装程序。</p><label><input type="checkbox" class="su-run"' + (st.run ? ' checked' : '') + '>运行 ' + esc(app.name) + '(<u>R</u>)</label>');
          q('.su-run', pg).addEventListener('change', e => { st.run = e.target.checked; });
        }
      }
      async function doInstall() {
        st.busy = true;
        const files = [id + '.exe', 'core.dll', 'resources.pak', 'zh-CN.lng', 'uninst.exe', '说明.txt'];
        const bar = q('.su-bar i', pg), lab = q('.su-file', pg);
        for (let i = 0; i < files.length; i++) {
          lab.textContent = '正在解压缩文件...\n' + st.dir + '\\' + files[i];
          bar.style.width = Math.round((i + 1) / (files.length + 1) * 100) + '%';
          await sleep(260 + Math.random() * 260);
          if (!body.isConnected) return;
        }
        try { X.install(S, id, { dir: st.dir, desktop: st.desktop, startmenu: st.startmenu }); }
        catch (e) { st.busy = false; S.ui.msgbox({ owner: api.win, title: '安装', icon: 'error', text: '无法创建目录“' + st.dir + '”。\n\n' + e.message }); st.page = 2; render(); return; }
        lab.textContent = '正在创建快捷方式...'; bar.style.width = '100%';
        await sleep(350);
        st.busy = false; st.page = 5; render();
        S.sound('ding');
      }
      async function confirmCancel() {
        const r = await api.msgbox({ title: '退出安装程序', icon: 'question', text: '安装程序还没有完成安装。如果您现在退出，' + app.name + ' 将不会被安装。\n\n您可以以后再运行安装程序完成安装。\n\n退出安装程序吗?', buttons: ['是(&Y)', '否(&N)'], def: 1 });
        if (r === 0) api.close(true);
      }
      bBack.addEventListener('click', () => { if (st.page > 0) { st.page--; render(); } });
      bNext.addEventListener('click', () => {
        if (st.page === 2) {
          const d = (st.dir || '').trim();
          if (!/^[a-z]:\\/i.test(d) || /[*?"<>|]/.test(d.slice(2))) { S.ui.msgbox({ owner: api.win, title: '安装', icon: 'error', text: '您必须输入一个包含盘符的完整路径，例如:\n\nC:\\APP' }); return; }
          if (fs.isFile(d)) { S.ui.msgbox({ owner: api.win, title: '安装', icon: 'error', text: '目标位置是一个文件。' }); return; }
        }
        if (st.page === 5) { api.close(true); if (st.run) X.launch(S, id); return; }
        st.page++; render();
      });
      bCancel.addEventListener('click', confirmCancel);
      api.onClose(() => { if (st.busy) return false; if (st.page > 0 && st.page < 5) { confirmCancel(); return false; } return true; });
      if (X.isInstalled(S, id)) {
        api.msgbox({ title: '安装', icon: 'question', text: app.name + ' 已经安装在这台计算机上。\n\n要重新安装吗?', buttons: ['是(&Y)', '否(&N)'] }).then(r => { if (r !== 0) api.close(true); });
      }
      render();

      /* ---------- 卸载 ---------- */
      async function uninstall() {
        api.win.data.exe = 'uninst.exe';
        q('.su-foot', body).style.display = 'none';
        pg.innerHTML = inner(esc(app.name) + ' 卸载', '正在从您的电脑中删除 ' + esc(app.name) + '。', '<p class="su-file">等待确认...</p><div class="su-bar"><i></i></div>');
        const r = await api.msgbox({ title: app.name + ' 卸载', icon: 'question', text: '您确实要完全删除 ' + app.name + '，及其所有的组件?', buttons: ['是(&Y)', '否(&N)'] });
        if (r !== 0) { api.close(true); return; }
        const bar = q('.su-bar i', pg), lab = q('.su-file', pg);
        const steps = ['正在关闭正在运行的程序...', '正在删除快捷方式...', '正在删除文件...', '正在删除注册表项...'];
        for (let i = 0; i < steps.length; i++) { lab.textContent = steps[i]; bar.style.width = (i + 1) * 25 + '%'; await sleep(320); if (!body.isConnected) return; }
        X.uninstall(S, id);
        api.close(true);
        S.ui.msgbox({ title: app.name + ' 卸载', icon: 'info', text: app.name + ' 已顺利地从您的电脑中删除。' });
      }
    }
  };
})();
