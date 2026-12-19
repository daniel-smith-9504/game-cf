/* ===========================================================
   Win7 · 控制面板里会真正改变系统状态的设置页
   防火墙 / Windows Update / 电源选项 / 备份和还原 / Internet 选项 / 字体 / 区域和语言 / 轻松访问
   默认程序（文件关联）/ 通知区域图标 / 任务栏和「开始」菜单 / 操作中心
   NS.acMessages(sys) → 操作中心消息（托盘旗帜、弹出框、操作中心页共用）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const P = NS.cpPages = NS.cpPages || {};
  const home = () => [['控制面板主页', 'home']];
  const chk = (id, label, on) => '<div class="field-row"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><label for="' + id + '">' + label + '</label></div>';
  const rad = (name, id, label, on) => '<div class="field-row"><input type="radio" name="' + name + '" id="' + id + '"' + (on ? ' checked' : '') + '><label for="' + id + '">' + label + '</label></div>';

  NS.acMessages = function (sys) {
    const st = sys.store, out = [];
    const fw = Object.assign({ home: true, pub: true }, st.get('firewall', {}));
    if (!fw.home || !fw.pub) out.push({ sec: '安全', lvl: 'red', t: 'Windows 防火墙已关闭', d: '防火墙关闭后，计算机更容易受到攻击。', btn: '立即启用', act: () => { st.set('firewall', { home: true, pub: true }); sys.emit('ac'); } });
    if (st.get('update', { auto: 'install' }).auto === 'never') out.push({ sec: '安全', lvl: 'red', t: 'Windows Update 已关闭', d: '自动更新已关闭，计算机可能缺少安全更新。', btn: '更改设置', page: 'update' });
    if (!st.get('backup', null)) out.push({ sec: '维护', lvl: 'yellow', t: '设置备份', d: '您的文件尚未备份。', btn: '设置备份', page: 'backup' });
    return out;
  };

  P.firewall = { title: 'Windows 防火墙', parent: 'cat-sys', icon: 'shield', side: home,
    render(el, cp) {
      const st = cp.sys.store, fw = Object.assign({ home: true, pub: true }, st.get('firewall', {}));
      const row = (k, name, desc) => '<div class="cp-fw ' + (fw[k] ? 'on' : 'off') + '"><div class="fwh">' + NS.icon('shield', 32) + '<b>' + name + '</b><span>' + (fw[k] ? '已连接' : '未启用防火墙') + '</span></div><div class="fwb">' + desc + '<br>Windows 防火墙状态: <b>' + (fw[k] ? '启用' : '关闭') + '</b></div></div>';
      el.innerHTML = NS.cpHead('使用 Windows 防火墙来帮助保护您的计算机', 'Windows 防火墙有助于防止黑客或恶意软件通过 Internet 或网络访问您的计算机。') +
        row('home', '家庭或工作(专用)网络', '您知道并信任的网络中的用户和设备。') + row('pub', '公用网络', '公共场所（例如机场或咖啡店）中的网络。') +
        NS.cpSec('自定义每种类型的网络的设置') + '<div class="cp-form w7ui"><fieldset><legend>家庭或工作(专用)网络位置设置</legend>' + rad('fh', 'fh1', '启用 Windows 防火墙', fw.home) + rad('fh', 'fh0', '关闭 Windows 防火墙(不推荐)', !fw.home) + '</fieldset>' +
        '<fieldset><legend>公用网络位置设置</legend>' + rad('fp', 'fp1', '启用 Windows 防火墙', fw.pub) + rad('fp', 'fp0', '关闭 Windows 防火墙(不推荐)', !fw.pub) + '</fieldset></div>' + NS.cpBtns(['确定', '取消']);
      el.querySelector('.cp-b0').onclick = () => { st.set('firewall', { home: el.querySelector('#fh1').checked, pub: el.querySelector('#fp1').checked }); cp.sys.emit('ac'); cp.refresh(); };
      el.querySelector('.cp-b1').onclick = () => cp.refresh();
    } };

  P.update = { title: 'Windows Update', parent: 'cat-sys', icon: 'shield', side: home,
    render(el, cp) {
      const st = cp.sys.store, u = Object.assign({ auto: 'install', last: 0 }, st.get('update', {}));
      const last = u.last ? new Date(u.last).toLocaleString('zh-CN', { hour12: false }) : '从未';
      el.innerHTML = NS.cpHead('Windows Update') + '<div class="cp-wu">' + NS.icon('shield', 48) + '<div><b>Windows 是最新的</b><p>没有可用于您计算机的更新。</p></div></div>' +
        '<div class="cp-kv"><span>最近检查更新的时间:</span><span>' + last + '</span><span>安装更新的时间:</span><span>' + (u.auto === 'install' ? '每天 3:00' : '不自动安装') + '</span><span>您接收更新:</span><span>仅针对 Windows</span></div>' +
        '<p><button class="wu-chk">检查更新(C)</button></p>' + NS.cpSec('更改设置') + '<div class="cp-form w7ui"><select class="wu-auto"><option value="install">自动安装更新(推荐)</option><option value="check">检查更新，但是让我选择是否下载和安装更新</option><option value="never">从不检查更新(不推荐)</option></select> <button class="wu-ok">确定</button></div>';
      el.querySelector('.wu-auto').value = u.auto;
      el.querySelector('.wu-ok').onclick = () => { st.set('update', Object.assign(u, { auto: el.querySelector('.wu-auto').value })); cp.sys.emit('ac'); cp.refresh(); };
      el.querySelector('.wu-chk').onclick = () => cp.sys.ui.dialog({ title: 'Windows Update', owner: cp.win, w: 380, render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:10px;padding:18px 20px"><span>正在检查更新...</span><div role="progressbar" class="marquee"></div></div></div>';
        setTimeout(() => { st.set('update', Object.assign(u, { last: Date.now() })); done(true); cp.refresh(); }, 2200);
      } });
    } };

  P.power = { title: '电源选项', parent: 'cat-hw', icon: 'devices', side: home,
    render(el, cp) {
      const st = cp.sys.store, pw = Object.assign({ plan: 'balanced', display: 10 }, st.get('power', {}));
      const plans = [['balanced', '平衡(推荐)', '利用可用的硬件自动平衡功耗与性能。'], ['saver', '节能', '尽可能降低计算机性能以节能。'], ['high', '高性能', '有利于提高性能，但会增加功耗。']];
      el.innerHTML = NS.cpHead('选择电源计划', '电源计划是管理计算机如何使用电源的硬件和系统设置的集合。') + '<div class="cp-form w7ui"><fieldset><legend>首选计划</legend>' +
        plans.map(p => '<div class="cp-plan">' + rad('pp', 'pp-' + p[0], '<b>' + p[1] + '</b>', pw.plan === p[0]) + '<span>' + p[2] + '</span></div>').join('') + '</fieldset>' +
        '<fieldset><legend>计划设置</legend><div class="field-row">关闭显示器: <select class="pw-d">' + [[1, '1 分钟'], [2, '2 分钟'], [5, '5 分钟'], [10, '10 分钟'], [20, '20 分钟'], [0, '从不']].map(o => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select></div></fieldset></div>' + NS.cpBtns(['保存修改', '取消']);
      el.querySelector('.pw-d').value = String(pw.display);
      el.querySelector('.cp-b0').onclick = () => { const plan = (plans.find(p => el.querySelector('#pp-' + p[0]).checked) || plans[0])[0]; st.set('power', { plan, display: +el.querySelector('.pw-d').value }); cp.sys.emit('idlecfg'); cp.refresh(); };
      el.querySelector('.cp-b1').onclick = () => cp.refresh();
    } };

  P.backup = { title: '备份和还原', parent: 'cat-sys', icon: 'drive', side: home,
    render(el, cp) {
      const sys = cp.sys, b = sys.store.get('backup', null), fs = sys.fs;
      el.innerHTML = NS.cpHead('备份或还原文件') + NS.cpSec('备份') + (b ? '<div class="cp-kv"><span>位置:</span><span>' + esc(b.path) + '</span><span>上一次备份:</span><span>' + new Date(b.last).toLocaleString('zh-CN', { hour12: false }) + '</span><span>内容:</span><span>文档、图片、桌面</span></div><p><button class="bk-run">立即备份(B)</button></p>' :
        '<p>尚未设置 Windows 备份。</p><p><button class="bk-run">' + NS.icon('shield', 16) + '设置备份(S)</button></p>') +
        NS.cpSec('还原') + (b ? '<p>可以还原备份到当前位置的文件。</p><p><button class="bk-open">打开备份文件夹(O)</button> <button class="bk-res">还原我的文件(R)</button></p>' : '<p>Windows 找不到用于此计算机的备份。</p>');
      const run = () => sys.ui.dialog({ title: 'Windows 备份', owner: cp.win, w: 400, render(bd, w, done) {
        bd.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:10px;padding:18px 20px"><span class="t">正在备份文件...</span><div role="progressbar"><div style="width:0%"></div></div></div></div>';
        const d = new Date(), dest = 'C:\\Backup\\' + sys.user().name + ' ' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        const F = sys.F, src = [[F.P.docs, '文档'], [F.P.pics, '图片'], [F.P.desktop, '桌面']];
        let i = 0;
        const step = () => {
          if (i >= src.length) { sys.store.set('backup', { path: dest, last: Date.now() }); sys.emit('ac'); done(true); cp.refresh(); return; }
          bd.querySelector('.t').textContent = '正在备份: ' + src[i][1];
          try { fs.mkdir(dest, { parents: true }); if (fs.exists(dest + '\\' + src[i][1])) fs.rm(dest + '\\' + src[i][1], { recursive: true }); fs.cp(src[i][0], dest + '\\' + src[i][1], { recursive: true }); } catch (e) {}
          i++; bd.querySelector('[role=progressbar] div').style.width = (i * 100 / src.length) + '%'; setTimeout(step, 600);
        };
        setTimeout(step, 400);
      } });
      const q = s => el.querySelector(s);
      q('.bk-run').onclick = run;
      if (b) {
        q('.bk-open').onclick = () => sys.open(b.path);
        q('.bk-res').onclick = () => sys.ui.msgbox({ title: '还原文件', icon: 'question', text: '将备份中的文档、图片和桌面还原到原位置？\n同名文件会被覆盖。', buttons: ['还原(R)', '取消'], owner: cp.win }).then(r => {
          if (r !== '还原(R)') return;
          const F = sys.F; [[F.P.docs, '文档'], [F.P.pics, '图片'], [F.P.desktop, '桌面']].forEach(x => { try { fs.list(b.path + '\\' + x[1]).forEach(s => fs.cp(s.path, x[0] + '\\' + s.name, { recursive: true, overwrite: true })); } catch (e) {} });
          sys.ui.msgbox({ title: '还原文件', icon: 'info', text: '已还原您的文件。', owner: cp.win });
        });
      }
    } };

  P.inetopt = { title: 'Internet 选项', parent: 'cat-net', icon: 'ie', side: home,
    render(el, cp) {
      const st = cp.sys.store;
      el.innerHTML = NS.cpHead('Internet 选项') + '<div class="cp-form w7ui"><fieldset><legend>主页</legend><p>若要创建多个主页选项卡，请在每行键入一个地址。</p><input type="text" class="io-h" style="width:100%"><p style="margin-top:8px"><button class="io-cur">使用默认值(F)</button> <button class="io-blank">使用空白页(B)</button></p></fieldset>' +
        '<fieldset><legend>浏览历史记录</legend><p>删除临时文件、历史记录、Cookie、保存的密码和网页表单信息。</p><button class="io-del">删除(D)...</button> <span class="io-msg"></span></fieldset></div>' + NS.cpBtns(['确定', '取消']);
      const IE_DEF_HOME = 'https://www.bilibili.com/';   // 与 ie.js 的 BH 一致：默认主页 = 站内哔哩哔哩
      const h = el.querySelector('.io-h'); h.value = st.get('ie.home', IE_DEF_HOME) || IE_DEF_HOME;
      el.querySelector('.io-cur').onclick = () => { h.value = IE_DEF_HOME; };
      el.querySelector('.io-blank').onclick = () => { h.value = 'about:blank'; };
      el.querySelector('.io-del').onclick = () => { st.set('ie.history', []); el.querySelector('.io-msg').textContent = '已删除浏览的历史记录。'; };
      el.querySelector('.cp-b0').onclick = () => { st.set('ie.home', h.value.trim() || 'about:blank'); cp.go('cat-net'); };
      el.querySelector('.cp-b1').onclick = () => cp.go('cat-net');
    } };

  P.fonts = { title: '字体', parent: 'cat-look', icon: 'file-doc', side: home,
    render(el) {
      const fonts = [['微软雅黑', 'Microsoft YaHei'], ['宋体', 'SimSun'], ['黑体', 'SimHei'], ['楷体', 'KaiTi'], ['仿宋', 'FangSong'], ['Segoe UI', 'Segoe UI'], ['Consolas', 'Consolas'], ['Arial', 'Arial'], ['Times New Roman', 'Times New Roman'], ['Courier New', 'Courier New']];
      el.innerHTML = NS.cpHead('预览、删除或者显示和隐藏计算机上安装的字体') + '<div class="cp-fonts">' + fonts.map((f, i) => '<div class="cp-font" data-i="' + i + '"><div class="smp" style="font-family:\'' + f[1] + '\'">Abg 字体</div><span>' + f[0] + '</span></div>').join('') + '</div><div class="cp-fprev"></div>';
      el.querySelector('.cp-fonts').addEventListener('click', e => {
        const d = e.target.closest('.cp-font'); if (!d) return;
        el.querySelectorAll('.cp-font').forEach(x => x.classList.toggle('sel', x === d));
        const f = fonts[+d.getAttribute('data-i')];
        el.querySelector('.cp-fprev').innerHTML = '<h3>' + f[0] + '</h3>' + [12, 18, 24, 36].map(s => '<div style="font:' + s + 'px \'' + f[1] + '\'">' + s + ' 敏捷的棕色狐狸跳过了懒狗。The quick brown fox jumps over the lazy dog. 1234567890</div>').join('');
      });
    } };

  P.region = { title: '区域和语言', parent: 'cat-clock', icon: 'cp-network', side: home,
    render(el, cp) {
      const st = cp.sys.store, r = Object.assign({ date: 'yyyy/M/d', time: 'H:mm' }, st.get('region', {}));
      const dates = ['yyyy/M/d', 'yyyy-MM-dd', 'yyyy年M月d日', 'yy/M/d'], times = ['H:mm', 'HH:mm', 'tt h:mm'];
      el.innerHTML = NS.cpHead('区域和语言') + '<div class="cp-form w7ui"><fieldset><legend>格式</legend><div class="field-row">格式(F): <select disabled><option>中文(简体，中国)</option></select></div>' +
        '<div class="field-row">短日期(S): <select class="rg-d">' + dates.map(d => '<option>' + d + '</option>').join('') + '</select></div><div class="field-row">短时间(H): <select class="rg-t">' + times.map(d => '<option>' + d + '</option>').join('') + '</select></div>' +
        '<div class="cp-kv rg-ex"></div></fieldset><fieldset><legend>键盘和语言</legend><p>中文(简体) - 美式键盘<br>中文(简体) - 微软拼音 - 简捷 2010</p></fieldset></div>' + NS.cpBtns(['确定', '取消']);
      const d = el.querySelector('.rg-d'), t = el.querySelector('.rg-t'); d.value = r.date; t.value = r.time;
      const ex = () => { const n = new Date(); el.querySelector('.rg-ex').innerHTML = '<span>短日期:</span><span>' + NS.fmtShortDate(n, d.value) + '</span><span>短时间:</span><span>' + NS.fmtShortTime(n, t.value) + '</span>'; };
      d.onchange = t.onchange = ex; ex();
      el.querySelector('.cp-b0').onclick = () => { st.set('region', { date: d.value, time: t.value }); cp.sys.emit('region'); cp.go('cat-clock'); };
      el.querySelector('.cp-b1').onclick = () => cp.go('cat-clock');
    } };
  const p2 = n => String(n).padStart(2, '0');
  NS.fmtShortDate = (d, f) => ({ 'yyyy/M/d': d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(), 'yyyy-MM-dd': d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), 'yyyy年M月d日': d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日', 'yy/M/d': String(d.getFullYear()).slice(2) + '/' + (d.getMonth() + 1) + '/' + d.getDate() })[f] || d.toLocaleDateString('zh-CN');
  NS.fmtShortTime = (d, f) => f === 'HH:mm' ? p2(d.getHours()) + ':' + p2(d.getMinutes()) : f === 'tt h:mm' ? (d.getHours() < 12 ? '上午 ' : '下午 ') + ((d.getHours() % 12) || 12) + ':' + p2(d.getMinutes()) : d.getHours() + ':' + p2(d.getMinutes());

  P.ease = { title: '轻松访问中心', parent: 'cat-ease', icon: 'cp-ease', side: home,
    render(el, cp) {
      const sys = cp.sys, e = Object.assign({ hc: false, cursor: false, anim: true }, sys.store.get('ease', {}));
      el.innerHTML = NS.cpHead('使计算机更易于使用', '选择以下设置，计算机会立即应用这些更改。') + '<div class="cp-form w7ui"><fieldset><legend>使计算机更易于查看</legend>' +
        chk('ez-hc', '启用高对比度（左 Alt+左 Shift+Print Screen 同样可用）', e.hc) + chk('ez-cu', '使用较大的鼠标指针', e.cursor) + '</fieldset><fieldset><legend>使专注于任务更加容易</legend>' +
        chk('ez-an', '关闭所有不必要的动画(如果可能)', !e.anim) + '</fieldset></div>' + NS.cpBtns(['应用', '确定']);
      const save = () => { sys.store.set('ease', { hc: el.querySelector('#ez-hc').checked, cursor: el.querySelector('#ez-cu').checked, anim: !el.querySelector('#ez-an').checked }); sys.applyEase(); };
      el.querySelector('.cp-b0').onclick = save;
      el.querySelector('.cp-b1').onclick = () => { save(); cp.go('cat-ease'); };
    } };
  P.folderopts = { title: '文件夹选项', parent: 'cat-look', icon: 'folder', side: home, render(el, cp) { cp.go('cat-look', {}, true); NS.folderOptions(cp.sys, cp.win); } };
  P.homegroup = { title: '家庭组', parent: 'cat-net', icon: 'cp-users', side: home, render(el, cp) { cp.go('cat-net', {}, true); cp.sys.open('::homegroup'); } };
})();
