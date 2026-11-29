/* ===========================================================
   Win7 · 运行 / 关于 Windows / 关闭 Windows 对话框
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;

  /* 运行一条命令：返回 true 表示已处理 */
  NS.runCommand = function (sys, cmd, owner) {
    const F = sys.F, fs = sys.fs;
    let c = cmd.trim(); if (!c) return false;
    c = c.replace(/%userprofile%/ig, F.HOME).replace(/%windir%|%systemroot%/ig, 'C:\\Windows').replace(/%temp%/ig, 'C:\\Windows\\Temp').replace(/%programfiles%/ig, 'C:\\Program Files');
    const m = /^"([^"]+)"\s*(.*)$/.exec(c) || /^(\S+)\s*(.*)$/.exec(c);
    const head = m[1], rest = m[2];
    const low = head.toLowerCase().replace(/\.exe$/, '');
    if (/^(https?:\/\/|www\.)/i.test(c)) { sys.launch('ie', { url: c }); return true; }
    if (low === 'shutdown') {
      if (/[-\/]s/.test(rest)) sys.session.shutdown('off'); else if (/[-\/]r/.test(rest)) sys.session.shutdown('restart'); else if (/[-\/]l/.test(rest)) sys.session.shutdown('logoff');
      else sys.launch('cmd', {});
      return true;
    }
    const alias = NS.APP_ALIAS && NS.APP_ALIAS[low];
    if (alias) { const a = Array.isArray(alias) ? alias : [alias, {}]; if (NS.apps[a[0]]) { const p = rest ? fs.norm(rest.replace(/^"|"$/g, ''), F.HOME) : null; sys.launch(a[0], Object.assign({}, a[1], p && fs.exists(p) ? { path: p } : {})); return true; } }
    const app = Object.keys(NS.apps).map(k => NS.apps[k]).find(a => (a.exe && a.exe.toLowerCase() === low) || a.id === low);
    if (app) { sys.launch(app.id, {}); return true; }
    if (low === 'regedit') { sys.ui.msgbox({ title: '注册表编辑器', icon: 'shield', inst: '用户帐户控制', text: '注册表编辑器在本复刻中不可用。', owner }); return true; }
    const map = { '.': F.HOME, '..': 'C:\\Users', '\\': 'C:\\', 'computer': '::computer', '计算机': '::computer', 'shell:desktop': F.P.desktop, 'shell:recyclebinfolder': '::recycle', 'shell:mypictures': F.P.pics, 'shell:personal': F.P.docs, 'shell:downloads': F.P.downloads };
    if (map[c.toLowerCase()]) { sys.open(map[c.toLowerCase()]); return true; }
    const p = fs.norm(c.replace(/^"|"$/g, ''), F.HOME);
    if (fs.exists(p)) { sys.open(p); return true; }
    return false;
  };

  NS.defineApp({
    id: 'run', name: '运行', icon: 'run', menu: '附件', keywords: 'run 运行 win+r', single: true, noRecent: true,
    launch(sys, args) {
      const ex = sys.wm.find('run'); if (ex) { ex.focus(); return ex; }
      const b = sys.bounds();
      const win = sys.wm.open({
        app: 'run', title: '运行', icon: NS.icon('run', 16), w: 412, h: 206, resizable: false, maximizable: false, minimizable: false, x: 6, y: b.h - 212, cls: 'w7-dialog w7-app-run',
        render(body, w) {
          const hist = sys.store.get('runHist', ['notepad', 'cmd', 'calc']);
          body.innerHTML = '<div class="w7-dlg w7ui rn"><div class="rn-main">' + NS.icon('run', 32) + '<div class="rn-t">Windows 将根据你所输入的名称，为你打开相应的程序、文件夹、文档或 Internet 资源。</div></div>' +
            '<div class="rn-row"><label>打开(<u>O</u>):</label><div class="rn-combo"><input type="text" spellcheck="false"><button class="rn-dd"></button></div></div>' +
            '<div class="w7-dlg-btns" style="border:0;background:#f0f0f0"><button class="default rn-ok">确定</button><button class="rn-no">取消</button><button class="rn-br">浏览(<u>B</u>)...</button></div></div>';
          const inp = body.querySelector('input');
          inp.value = args.cmd || hist[0] || '';
          const go = () => {
            const v = inp.value.trim(); if (!v) return;
            if (NS.runCommand(sys, v, w)) {
              const h2 = [v].concat(hist.filter(x => x !== v)).slice(0, 10); sys.store.set('runHist', h2);
              w.close(true);
            } else sys.ui.msgbox({ title: v, icon: 'error', text: 'Windows 找不到“' + v + '”。请确定文件名是否正确后，再试一次。', owner: w });
          };
          body.querySelector('.rn-ok').onclick = go;
          body.querySelector('.rn-no').onclick = () => w.close(true);
          body.querySelector('.rn-br').onclick = () => sys.ui.fileDialog({ mode: 'open', title: '浏览', owner: w, dir: 'C:\\Program Files', filters: [{ name: '程序', ext: ['exe'] }, { name: '所有文件', ext: [] }] }).then(p => { if (p) inp.value = '"' + p + '"'; });
          body.querySelector('.rn-dd').onclick = e => sys.ui.menu(hist.map(x => ({ label: x, action: () => { inp.value = x; inp.focus(); } })), { anchor: body.querySelector('.rn-combo') });
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); if (e.key === 'Escape') w.close(true); });
          setTimeout(() => { inp.focus(); inp.select(); }, 40);
        }
      });
      return win;
    },
    render() {}
  });

  /* ---------- 关于 Windows ---------- */
  function banner() {
    return '<div class="wv-banner"><div class="wv-logo">' + NS.flag.svg(64) + '<div class="wv-txt"><span class="wv-w">Windows</span><span class="wv-7">7</span><span class="wv-e">旗舰版</span></div></div></div>';
  }
  NS.winBanner = banner;
  NS.defineApp({
    id: 'winver', name: '关于 Windows', icon: 'winver', exe: 'winver', hidden: true, noRecent: true,
    launch(sys, args) {
      const name = args.app || 'Windows';
      sys.ui.dialog({
        title: '关于“' + name + '”', owner: args.owner || null, w: 470, task: !args.owner, cls: 'w7-app-winver',
        render(b, w, done) {
          w.setIcon && w.setIcon(NS.icon('winver', 16));
          b.innerHTML = '<div class="w7-dlg wv w7ui">' + banner() + '<div class="wv-body">' +
            '<p>Microsoft Windows<br>版本 6.1 (内部版本 7601: Service Pack 1)<br>界面复刻 © BiliBiliOS。</p>' +
            '<p>本程序是 Windows 7 旗舰版的<b>界面复刻学习作品</b>，与 Microsoft 公司无关。所有图标、壁纸、徽标与示例图片均由程序绘制，不包含任何 Microsoft 原版文件、图片、字体、代码或声音。</p>' +
            '<p class="wv-lic">本复刻作品的使用者:<br><span>' + esc(sys.user().name) + '</span></p></div>' +
            '<div class="w7-dlg-btns" style="border:0;background:#fff"><button class="default">确定</button></div></div>';
          b.querySelector('button.default').onclick = () => done(true);
          setTimeout(() => b.querySelector('button.default').focus(), 30);
        }
      });
    },
    render() {}
  });

  /* ---------- 关闭 Windows（桌面上 Alt+F4） ---------- */
  NS.defineApp({
    id: 'shutdown', name: '关闭 Windows', icon: 'winver', hidden: true, noRecent: true,
    launch(sys) {
      sys.ui.dialog({
        title: '关闭 Windows', w: 420,
        render(b, w, done) {
          const opts = [['switch', '切换用户'], ['logoff', '注销'], ['lock', '锁定'], ['restart', '重新启动'], ['sleep', '睡眠'], ['off', '关机']];
          b.innerHTML = '<div class="w7-dlg wv w7ui">' + banner() + '<div class="wv-body sd-body">' + NS.icon('shield', 32).replace('w7-ico', 'w7-ico sd-ic') +
            '<div><label>希望计算机做什么(<u>W</u>)?</label><select>' + opts.map(o => '<option value="' + o[0] + '"' + (o[0] === 'off' ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
            '<p class="sd-desc">关闭所有应用程序，然后关闭计算机。</p></div></div>' +
            '<div class="w7-dlg-btns"><button class="default sd-ok">确定</button><button class="sd-no">取消</button><button class="sd-help">帮助(H)</button></div></div>';
          const sel = b.querySelector('select');
          const desc = { switch: '在不关闭程序的情况下切换用户。', logoff: '关闭所有程序并注销。', lock: '锁定计算机。', restart: '关闭所有程序，关闭 Windows，然后重新启动 Windows。', sleep: '保持会话，使计算机处于低功耗状态。', off: '关闭所有应用程序，然后关闭计算机。' };
          sel.onchange = () => { b.querySelector('.sd-desc').textContent = desc[sel.value]; };
          b.querySelector('.sd-ok').onclick = () => { done(true); sys.session.shutdown(sel.value); };
          b.querySelector('.sd-no').onclick = () => done(null);
          b.querySelector('.sd-help').onclick = () => sys.launch('help');
        }
      });
    },
    render() {}
  });
})();
