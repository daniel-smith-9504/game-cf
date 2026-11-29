/* Win10 · 小应用：运行、关于 Windows、属性、控制面板（转到设置） */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const esc = OSSim.u.esc;
  const ALIAS = { notepad: 'notepad', calc: 'calc', mspaint: 'paint', explorer: 'explorer', cmd: 'cmd', powershell: 'powershell', taskmgr: 'taskmgr', control: 'control', winver: 'winver', msedge: 'edge', settings: 'settings', clock: 'clock', 'virtmgmt.msc': 'hyperv', photos: 'photos', regedit: null };

  NS.defineApp({ id: 'run', name: '运行', icon: 'run', hidden: true, keywords: 'run 运行', title: '运行', dialog: true, w: 420, h: 200, resizable: false, minimizable: false, center: true,
    render(body, api) {
      const { sys } = api;
      body.innerHTML = '<div class="w10-dlg"><div class="w10-dlg-main"><div class="di">' + NS.icon('run', 32) + '</div><div class="dt">Windows 将根据你所输入的名称，为你打开相应的程序、文件夹、文档或 Internet 资源。<br><br><label>打开(O): <input class="w10-input" style="width:260px"></label></div></div><div class="w10-dlg-btns"><button class="w10-btn default" data-ok>确定</button><button class="w10-btn" data-no>取消</button></div></div>';
      const inp = body.querySelector('input');
      const go = () => {
        const v = inp.value.trim(); if (!v) return; const k = v.toLowerCase().replace(/\.exe$/, '');
        api.close();
        if (ALIAS[k] !== undefined && sys.appDef(ALIAS[k] || '')) sys.launch(ALIAS[k]);
        else if (/^(https?:|www\.)/i.test(v)) sys.launch('edge', { url: v });
        else if (sys.fs.exists(v)) sys.open(v);
        else sys.ui.msgbox({ title: v, icon: 'error', text: 'Windows 找不到“' + v + '”。请确定你输入的名称是否正确，然后再试一次。' });
      };
      body.querySelector('[data-ok]').onclick = go; body.querySelector('[data-no]').onclick = () => api.close();
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') api.close(); e.stopPropagation(); });
      setTimeout(() => inp.focus(), 50);
    } });

  NS.defineApp({ id: 'winver', name: '关于“Windows”', icon: 'winlogo', hidden: true, dialog: true, title: '关于“Windows”', w: 460, h: 380, resizable: false, minimizable: false, center: true,
    render(body, api) {
      body.innerHTML = '<div class="w10-dlg"><div class="wv-h">' + NS.logo(110) + '</div><div class="w10-dlg-main col" style="flex:none"><b style="font-size:16px">Microsoft Windows</b><div>版本 22H2 (OS 内部版本 19045.3693)</div><div>界面复刻学习作品，与 Microsoft 无关。</div><div>授予: <b>' + esc(api.sys.user().name) + '</b></div></div><div class="w10-dlg-btns"><button class="w10-btn default">确定</button></div></div>';
      body.querySelector('button').onclick = () => api.close();
    } });

  NS.defineApp({ id: 'props', name: '属性', icon: 'folder', hidden: true, title: a => (a.path ? NS.files.dispName(a.path) : '') + ' 属性', w: 400, h: 500, resizable: false, maximizable: false, minimizable: false, dialog: true, center: true,
    render(body, api) {
      const { sys, fs } = api, F = sys.F, p = api.args.path, st = fs.stat(p);
      if (!st) { body.innerHTML = '<div class="w10-dlg-main">项目不存在。</div>'; return; }
      const m = st.isDir ? F.measure(fs, st.path) : null, drive = /^[a-z]:\\?$/i.test(st.path) ? F.driveInfo(fs, st.path[0].toUpperCase()) : null;
      const row = (a, b) => '<div class="pr"><span>' + a + '</span><b>' + esc(b) + '</b></div>';
      body.innerHTML = '<div class="w10-dlg"><div class="pr-h">' + NS.icon(F.iconOf(st, fs), 32) + '<input class="w10-input pn" value="' + esc(st.name) + '" ' + (drive ? 'disabled' : '') + '></div><div class="pr-b">' +
        row('类型:', F.typeOf(st).name) + row('位置:', fs.dirname(st.path) || '') + row('大小:', drive ? F.fmtSize(drive.used) + ' 已用' : F.fmtSize(m ? m.size : st.size)) + (m ? row('包含:', m.files + ' 个文件，' + m.dirs + ' 个文件夹') : '') + row('创建时间:', F.fmtDate(st.ctime || st.mtime)) + row('修改时间:', F.fmtDate(st.mtime)) +
        (drive ? row('可用空间:', F.fmtSize(drive.free)) + row('容量:', F.fmtSize(drive.total)) + row('文件系统:', drive.fs) : '') + '</div><div class="w10-dlg-btns"><button class="w10-btn default" data-ok>确定</button><button class="w10-btn" data-no>取消</button><button class="w10-btn" data-ap>应用(A)</button></div></div>';
      const apply = () => { let np = st.path; const n = body.querySelector('.pn').value; if (!drive && n !== st.name) np = sys.renameFile(st.path, n); };
      body.querySelector('[data-ok]').onclick = () => { apply(); api.close(); }; body.querySelector('[data-no]').onclick = () => api.close(); body.querySelector('[data-ap]').onclick = apply;
    } });

  NS.defineApp({ id: 'control', name: '控制面板', icon: 'control', keywords: 'control 控制面板', launch(sys, a) { return sys.launch('settings', { page: a && a.page === 'power' ? 'power' : a && a.page === 'sound' ? 'sound' : '' }); } });
})();
