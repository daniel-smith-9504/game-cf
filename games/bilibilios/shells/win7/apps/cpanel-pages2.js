/* ===========================================================
   Win7 · 控制面板设置页（二）：默认程序、通知区域图标、任务栏和「开始」菜单、操作中心
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const P = NS.cpPages = NS.cpPages || {};
  const home = () => [['控制面板主页', 'home']];
  const chk = (id, label, on) => '<div class="field-row"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><label for="' + id + '">' + label + '</label></div>';
  const OPENERS = ['notepad', 'paint', 'photos', 'ie', 'wmp'];

  /* 默认程序：真正改变"双击文件用什么打开" */
  P.defaults = { title: '默认程序', parent: 'cat-prog', icon: 'defaults', side: home,
    render(el, cp) {
      el.innerHTML = NS.cpHead('选择 Windows 默认使用的程序') +
        '<div class="cp-def" data-p="assoc">' + NS.icon('file-exe', 32) + '<div><a class="cp-cat-t" data-p="assoc">将文件类型或协议与程序关联</a><span>使文件类型或协议始终在特定程序中打开</span></div></div>' +
        '<div class="cp-def" data-p="setdef">' + NS.icon('defaults', 32) + '<div><a class="cp-cat-t" data-p="setdef">设置默认程序</a><span>使某个程序打开所有它能打开的文件类型</span></div></div>';
    } };
  P.assoc = { title: '设置关联', parent: 'defaults', icon: 'defaults', side: home,
    render(el, cp) {
      const sys = cp.sys, F = sys.F, map = sys.store.get('assoc', {});
      const exts = Object.keys(F.TYPES).filter(k => F.TYPES[k][2] || map[k]);
      el.innerHTML = NS.cpHead('将文件类型或协议与特定程序关联', '选择一个扩展名，然后在下拉列表中选择默认打开它的程序。') +
        '<div class="cp-tbl small cp-assoc"><div class="cp-tr cp-th"><span>名称</span><span>当前默认值</span></div>' +
        exts.map(k => { const cur = map[k] || F.TYPES[k][2]; return '<div class="cp-tr"><span>' + NS.icon(F.TYPES[k][1], 16) + '.' + k + ' <small>' + esc(F.TYPES[k][0]) + '</small></span><span class="w7ui"><select data-ext="' + k + '">' + OPENERS.map(a => '<option value="' + a + '"' + (a === cur ? ' selected' : '') + '>' + esc(NS.apps[a].name) + '</option>').join('') + '</select></span></div>'; }).join('') + '</div>';
      el.querySelectorAll('select[data-ext]').forEach(s => s.onchange = () => { const m = sys.store.get('assoc', {}); m[s.getAttribute('data-ext')] = s.value; sys.store.set('assoc', m); });
    } };
  P.setdef = { title: '设置默认程序', parent: 'defaults', icon: 'defaults', side: home,
    render(el, cp) {
      const sys = cp.sys, F = sys.F;
      let cur = OPENERS[0];
      const draw = () => {
        const exts = Object.keys(F.TYPES).filter(k => F.TYPES[k][2] === cur || (sys.store.get('assoc', {})[k] === cur));
        el.innerHTML = NS.cpHead('设置默认程序') + '<div class="cp-sd"><div class="cp-sdl">' + OPENERS.map(a => '<div class="cp-sdi' + (a === cur ? ' sel' : '') + '" data-a="' + a + '">' + NS.icon(NS.apps[a].icon, 32) + '<span>' + esc(NS.apps[a].name) + '</span></div>').join('') + '</div>' +
          '<div class="cp-sdr"><h3>' + esc(NS.apps[cur].name) + '</h3><p>此程序当前默认打开: ' + (exts.length ? exts.map(x => '.' + x).join('、') : '（无）') + '</p><p><button class="sd-all">将此程序设置为默认值(S)</button></p></div></div>';
        el.querySelectorAll('.cp-sdi').forEach(d => d.onclick = () => { cur = d.getAttribute('data-a'); draw(); });
        el.querySelector('.sd-all').onclick = () => {
          const m = sys.store.get('assoc', {}), can = { notepad: ['txt', 'log', 'ini', 'xml', 'css', 'js', 'json', 'md', 'htm', 'html'], paint: ['png', 'jpg', 'jpeg', 'bmp', 'gif'], photos: ['png', 'jpg', 'jpeg', 'bmp', 'gif', 'svg', 'webp'], ie: ['htm', 'html', 'svg', 'txt', 'png', 'jpg'], wmp: ['mp3', 'wma', 'wav', 'mid', 'mp4', 'wmv', 'avi'] }[cur];
          can.forEach(x => { m[x] = cur; }); sys.store.set('assoc', m); draw();
        };
      };
      draw();
    } };

  /* 通知区域图标：真正显示/隐藏托盘图标 */
  P.tray = { title: '通知区域图标', parent: 'cat-look', icon: 'control', side: home,
    render(el, cp) {
      const sys = cp.sys, cfg = Object.assign({ flag: 'show', net: 'show', vol: 'show' }, sys.store.get('tray', {}));
      const rows = [['flag', 'tray-flag', '操作中心'], ['net', 'tray-net', '网络'], ['vol', 'tray-vol', '音量']];
      el.innerHTML = NS.cpHead('选择在任务栏上出现的图标和通知', '如果选择隐藏图标和通知，则不会向您通知更改和更新。') + '<div class="cp-tbl small"><div class="cp-tr cp-th"><span>图标</span><span>行为</span></div>' +
        rows.map(r => '<div class="cp-tr"><span><span class="cp-trayic">' + NS.icon(r[1], 16) + '</span>' + r[2] + '</span><span class="w7ui"><select data-k="' + r[0] + '"><option value="show">显示图标和通知</option><option value="hide">隐藏图标和通知</option></select></span></div>').join('') + '</div>' + NS.cpBtns(['确定', '取消']);
      el.querySelectorAll('select[data-k]').forEach(s => { s.value = cfg[s.getAttribute('data-k')]; });
      el.querySelector('.cp-b0').onclick = () => { const c = {}; el.querySelectorAll('select[data-k]').forEach(s => { c[s.getAttribute('data-k')] = s.value; }); sys.store.set('tray', c); sys.emit('traycfg'); cp.go('taskbar'); };
      el.querySelector('.cp-b1').onclick = () => cp.go('taskbar');
    } };

  /* 任务栏和「开始」菜单：自动隐藏、小图标、Aero Peek、清除最近程序 */
  P.taskbar = { title: '任务栏和「开始」菜单属性', parent: 'cat-look', icon: 'control', side: home,
    render(el, cp) {
      const sys = cp.sys, t = Object.assign({ autohide: false, small: false, peek: true }, sys.store.get('tbcfg', {})), id = cp.win.id;
      el.innerHTML = NS.cpHead('任务栏和「开始」菜单属性') + '<div class="cp-form w7ui"><fieldset><legend>任务栏外观</legend>' + chk('tb2' + id, '自动隐藏任务栏(U)', t.autohide) + chk('tb3' + id, '使用小图标(I)', t.small) + '</fieldset>' +
        '<fieldset><legend>通知区域</legend><div class="field-row">自定义通知区域中出现的图标和通知。 <button class="cp-tray">自定义(C)...</button></div></fieldset>' +
        '<fieldset><legend>使用 Aero Peek 预览桌面</legend>' + chk('tb4' + id, '使用 Aero Peek 预览桌面(P)', t.peek) + '</fieldset>' +
        '<fieldset><legend>「开始」菜单</legend><div class="field-row"><button class="cp-clr">清除最近打开的程序列表</button> <span class="cp-clrmsg"></span></div></fieldset></div>' + NS.cpBtns(['确定', '应用']);
      const save = () => { sys.store.set('tbcfg', { autohide: el.querySelector('#tb2' + id).checked, small: el.querySelector('#tb3' + id).checked, peek: el.querySelector('#tb4' + id).checked }); sys.emit('tbcfg'); };
      el.querySelector('.cp-tray').onclick = () => cp.go('tray');
      el.querySelector('.cp-clr').onclick = () => { sys.clearRecent(); el.querySelector('.cp-clrmsg').textContent = '已清除。'; };
      el.querySelector('.cp-b0').onclick = () => { save(); cp.go('cat-look'); };
      el.querySelector('.cp-b1').onclick = save;
    } };

  /* 操作中心 */
  P.action = { title: '操作中心', parent: 'cat-sys', icon: 'shield', side: () => [['控制面板主页', 'home'], ['查看性能信息', 'wei'], ['Windows 防火墙', 'firewall'], ['Windows Update', 'update'], ['备份和还原', 'backup']],
    render(el, cp) {
      const sys = cp.sys, msgs = NS.acMessages(sys);
      const sec = name => { const m = msgs.filter(x => x.sec === name); return '<div class="cp-acsec"><div class="cp-acbar"><b>' + name + '</b></div>' + (m.length ? m.map(x => '<div class="cp-msg ' + x.lvl + '"><div><b>' + x.t + '</b><p>' + x.d + '</p></div><button data-i="' + msgs.indexOf(x) + '">' + x.btn + '</button></div>').join('') : '<div class="cp-ok">' + NS.icon('shield', 16) + '没有需要注意的' + name + '问题。</div>') + '</div>'; };
      el.innerHTML = NS.cpHead('查看最新消息并解决问题', msgs.length ? '操作中心已检测到 ' + msgs.length + ' 个问题，需要您进行检查。' : '操作中心未检测到任何问题。') + sec('安全') + sec('维护');
      el.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { const m = msgs[+b.getAttribute('data-i')]; if (m.page) cp.go(m.page); else { m.act(); cp.refresh(); } });
    } };
})();
