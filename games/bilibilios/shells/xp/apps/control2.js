/* ===========================================================
   OSSim · Windows XP —— 控制面板小程序（一）：声音和音频设备 / 添加或删除程序 / Internet 选项
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, fmtDate } = OSSim.u;

  /* 属性页框架：确定 / 取消 / 应用 */
  NS.propSheet = function (api, names, fn, apply) {
    api.win.body.innerHTML = '<div class="xp-dlg" style="padding:6px 6px 8px"></div>';
    const box = api.win.body.firstChild;
    const t = NS.tabs(box, names, fn);
    t.el.style.flex = '1'; t.el.style.minHeight = '0';
    box.appendChild(h('<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button>' + (apply ? '<button class="xp-btn" data-apply disabled>应用(<u>A</u>)</button>' : '') + '</div>'));
    q('[data-ok]', box).addEventListener('click', () => { if (apply) apply(); api.close(true); });
    q('[data-cancel]', box).addEventListener('click', () => api.close(true));
    const ab = q('[data-apply]', box);
    if (ab) { ab.addEventListener('click', () => { apply(); ab.disabled = true; }); box.addEventListener('input', () => { ab.disabled = false; }); box.addEventListener('change', () => { ab.disabled = false; }); }
    if (api.args.tab && api.args.tab < names.length) t.sel(api.args.tab);
    return t;
  };
  NS.dlgDef = (id, name, icon, w, hh, render) => ({ id, name, icon, w, h: hh, resizable: false, maximizable: false, minimizable: false, help: true, single: true, noMfu: true, render });

  /* ================= 声音和音频设备 ================= */
  NS.apps.sndprops = NS.dlgDef('sndprops', '声音和音频设备 属性', 'sound', 400, 430, (body, api) => {
    const S = api.S;
    const pend = { volume: S.settings.volume, muted: S.settings.muted, sounds: S.settings.sounds !== false };
    NS.propSheet(api, ['音量', '声音'], (i, p) => {
      if (i === 0) {
        p.innerHTML = '<div style="display:flex;gap:12px;align-items:center">' + NS.ico('sound', 32) + '<b>BiliBiliOS 虚拟声卡</b></div><br><fieldset><legend>设备音量</legend><div style="display:flex;gap:10px;align-items:center">' + NS.ico('volume', 32) +
          '<div style="flex:1">低 <input type="range" class="sv" min="0" max="100" style="width:200px;vertical-align:middle"> 高</div></div><label><input type="checkbox" class="sm">静音(<u>M</u>)</label></fieldset>';
        const sv = q('.sv', p), sm = q('.sm', p);
        sv.value = pend.volume; sm.checked = pend.muted;
        sv.addEventListener('input', () => { pend.volume = +sv.value; });
        sv.addEventListener('change', () => { S.set('volume', pend.volume); S.sound('ding'); });
        sm.addEventListener('change', () => { pend.muted = sm.checked; });
      } else {
        p.innerHTML = '声音方案是应用于 Windows 和程序事件中的一组声音。<br><br>声音方案(<u>H</u>):<br><select class="sch" style="width:100%"><option value="1">Windows 默认</option><option value="0">无声</option></select><br><br>程序事件(<u>E</u>):<div class="xp-list snd-ev" style="height:150px">' +
          [['默认声音', 'ding'], ['关键性停止', 'error'], ['感叹号', 'warning'], ['Windows 登录', 'logon'], ['Windows 注销', 'logoff'], ['清空回收站', 'recycle']].map(([n, s], k) => '<div class="row' + (k === 0 ? ' sel' : '') + '" data-s="' + s + '">' + NS.ico('sound', 16) + ' ' + n + '</div>').join('') +
          '</div><br><button class="xp-btn snd-play">▶ 播放(<u>P</u>)</button>';
        const sch = q('.sch', p); sch.value = pend.sounds ? '1' : '0';
        sch.addEventListener('change', () => { pend.sounds = sch.value === '1'; });
        let cur = 'ding';
        q('.snd-ev', p).addEventListener('click', e => { const r = e.target.closest('.row'); if (!r) return; qa('.row', p).forEach(x => x.classList.toggle('sel', x === r)); cur = r.getAttribute('data-s'); });
        q('.snd-play', p).addEventListener('click', () => S.sound(cur, true));
      }
    }, () => { S.set('volume', pend.volume); S.set('muted', pend.muted); S.set('sounds', pend.sounds); });
  });

  /* ================= 添加或删除程序 ================= */
  const LEGACY = [
    ['WinRAR 压缩文件管理器', '3.12MB', 'zip'], ['千千静听', '6.70MB', 'audio'], ['金山词霸 2007', '210.00MB', 'doc'], ['暴风影音', '24.50MB', 'video'], ['搜狗拼音输入法', '18.10MB', 'keyboard'], ['迅雷 5', '19.80MB', 'internet']
  ];
  NS.apps.addremove = {
    id: 'addremove', name: '添加或删除程序', icon: 'addremove', w: 680, h: 500, minW: 520, minH: 360, single: true, noMfu: true,
    render(body, api) {
      const S = api.S, X = NS.xpStore;
      let sel = null, tab = 0, sort = 'name';
      body.innerHTML = '<div class="ar"><div class="ar-bar">' + [['addremove', '更改或<br>删除<br>程序'], ['internet', '添加新<br>程序']].map((b, i) => '<div class="ar-b' + (i === 0 ? ' sel' : '') + '" data-b="' + i + '">' + NS.ico(b[0], 32) + '<span>' + b[1] + '</span></div>').join('') + '</div><div class="ar-main"></div></div>';
      const main = q('.ar-main', body);
      function entries() {
        const removed = S.settings.removedLegacy || [];
        const list = LEGACY.filter(l => !removed.includes(l[0])).map(l => ({ key: 'l:' + l[0], name: l[0], size: l[1], icon: l[2] }));
        (X ? X.list() : []).filter(a => X.isInstalled(S, a.id)).forEach(a => {
          const inf = X.info(S, a.id);
          list.push({ key: 's:' + a.id, id: a.id, name: a.name, size: (inf.size / 1048576).toFixed(2) + 'MB', icon: 'sa:' + a.id, date: inf.date, dev: a.developer });
        });
        return list.sort((a, b) => sort === 'size' ? parseFloat(b.size) - parseFloat(a.size) : a.name.localeCompare(b.name, 'zh-CN'));
      }
      function paint() {
        qa('.ar-b', body).forEach(b => b.classList.toggle('sel', +b.getAttribute('data-b') === tab));
        if (tab === 0) {
          const l = entries();
          main.innerHTML = '<div class="ar-top"><span>当前安装的程序:</span><span style="margin-left:auto">排序方式(<u>O</u>):</span><select class="ar-sort"><option value="name">名称</option><option value="size">大小</option></select></div><div class="ar-list xp-sunken">' +
            (l.length ? l.map(e => '<div class="ar-it' + (e.key === sel ? ' sel' : '') + '" data-k="' + esc(e.key) + '">' + NS.ico(e.icon, 16) + '<span class="n">' + esc(e.name) + '</span><span class="s">大小 <b>' + e.size + '</b></span>' +
              (e.key === sel ? '<div class="ar-x"><div>' + (e.date ? '安装日期 <b>' + fmtDate(new Date(e.date), 'YYYY-M-D') + '</b><br>发行者 <b>' + esc(e.dev) + '</b>' : '') + '</div><div class="ar-xb">要将这个程序从您的计算机删除，请单击“删除”。<button class="xp-btn" data-rm>删除</button></div></div>' : '') + '</div>').join('') : '<div style="padding:20px;color:#555">没有安装程序。</div>') + '</div>';
          q('.ar-sort', main).value = sort;
          q('.ar-sort', main).addEventListener('change', e => { sort = e.target.value; paint(); });
        } else {
          const avail = X ? X.list() : [];
          /* 可下载的程序直接列在这里（浏览器只能上哔哩哔哩，不再有软件下载站网页） */
          main.innerHTML = '<div class="ar-add"><div class="r">' + NS.ico('setup', 32) + '<div><b>从 BiliBiliOS 软件库添加程序</b><br>下列程序可以免费下载。单击“下载”，然后运行下载的安装程序并按向导操作；安装后的程序出现在“开始”菜单的“所有程序”中。</div></div>' +
            '<div class="ar-cat">' + avail.map(a => '<div class="ar-ci">' + NS.ico('sa:' + a.id, 32) + '<div><b>' + esc(a.name) + '</b><br><span>' + esc(a.desc) + '</span></div>' + (X.isInstalled(S, a.id) ? '<i>已安装</i>' : '<button class="xp-btn" data-get="' + a.id + '">下载(<u>D</u>)</button>') + '</div>').join('') + '</div></div>';
        }
      }
      async function remove(e) {
        if (e.id) { S.launch('setup', { uninstall: e.id }); return; }
        const r = await api.msgbox({ title: '添加或删除程序', icon: 'question', text: '确实要从您的计算机上删除“' + e.name + '”吗?', buttons: ['是(&Y)', '否(&N)'] });
        if (r !== 0) return;
        S.set('removedLegacy', (S.settings.removedLegacy || []).concat(e.name)); sel = null; paint();
      }
      body.addEventListener('click', e => {
        const b = e.target.closest('.ar-b'); if (b) { tab = +b.getAttribute('data-b'); paint(); return; }
        if (e.target.closest('[data-rm]')) { const en = entries().find(x => x.key === sel); if (en) remove(en); return; }
        const g = e.target.closest('[data-get]'); if (g) { NS.xpDownload(S, api.win, g.getAttribute('data-get')); return; }
        const it = e.target.closest('.ar-it'); if (it && !e.target.closest('.ar-x')) { sel = it.getAttribute('data-k'); paint(); }
      });
      const off = S.em.on('store', paint); api.cleanup(off);
      paint();
    }
  };

  /* ================= Internet 选项 ================= */
  NS.apps.inetopts = NS.dlgDef('inetopts', 'Internet 属性', 'internet', 400, 420, (body, api) => {
    const S = api.S;
    const IE_DEF_HOME = 'https://www.bilibili.com/';   // 与 iexplore.js 的 BH 一致：默认主页 = 站内哔哩哔哩
    const pend = { ieHome: S.settings.ieHome || IE_DEF_HOME, ieZoom: S.settings.ieZoom || 100 };
    NS.propSheet(api, ['常规', '高级'], (i, p) => {
      if (i === 0) {
        p.innerHTML = '<fieldset><legend>主页</legend><div style="display:flex;gap:10px">' + NS.ico('home', 32) + '<div style="flex:1">您可以更改用作主页的页。<div class="dp-row">地址(<u>R</u>): <input type="text" class="hm" style="flex:1"></div><div class="dp-row"><button class="xp-btn" data-c>使用当前页(<u>C</u>)</button><button class="xp-btn" data-d>使用默认页(<u>F</u>)</button><button class="xp-btn" data-b>使用空白页(<u>B</u>)</button></div></div></div></fieldset><br>' +
          '<fieldset><legend>Internet 临时文件</legend><div style="display:flex;gap:10px">' + NS.ico('folder', 32) + '<div>您所查看的网页存储在特定的文件夹中，这样可以提高以后浏览的速度。<div class="dp-row"><button class="xp-btn" data-ck>删除 Cookies(<u>I</u>)...</button><button class="xp-btn" data-tf>删除文件(<u>F</u>)...</button></div></div></div></fieldset><br>' +
          '<fieldset><legend>历史记录</legend><div style="display:flex;gap:10px">' + NS.ico('history', 32) + '<div>“历史记录”中包含有已访问网页的链接。<div class="dp-row"><button class="xp-btn" data-hc>清除历史记录(<u>H</u>)</button></div></div></div></fieldset>';
        const hm = q('.hm', p); hm.value = pend.ieHome;
        hm.addEventListener('input', () => { pend.ieHome = hm.value; });
        q('[data-d]', p).addEventListener('click', () => { hm.value = pend.ieHome = IE_DEF_HOME; });
        q('[data-b]', p).addEventListener('click', () => { hm.value = pend.ieHome = 'about:blank'; });
        const ie = S.wm.find('iexplore'); q('[data-c]', p).disabled = !(ie && ie.data.url);
        q('[data-c]', p).addEventListener('click', () => { const w = S.wm.find('iexplore'); if (w && w.data.url) hm.value = pend.ieHome = w.data.url; });
        q('[data-hc]', p).addEventListener('click', async () => { const r = await api.msgbox({ title: 'Internet 选项', icon: 'question', text: '确实要让 Windows 删除已访问网站的历史记录吗?', buttons: ['是(&Y)', '否(&N)'] }); if (r === 0) S.set('ieHistory', []); });
        q('[data-ck]', p).addEventListener('click', async () => { const r = await api.msgbox({ title: '删除 Cookies', icon: 'question', text: '删除 Temporary Internet Files 文件夹中所有的 Cookies 吗?\n（网站保存的数据，例如个人主页留言板，将被清除）', buttons: ['确定', '取消'] }); if (r === 0) { S.ctx.store.del('app:iexplore:guestbook'); S.settings.ieVisits = 122; S.save(); } });
        q('[data-tf]', p).addEventListener('click', async () => {
          const dir = S.paths.home + '\\Local Settings\\Temporary Internet Files';
          const r = await api.msgbox({ title: '删除文件', icon: 'question', text: '删除 Temporary Internet Files 文件夹中的所有文件吗?', buttons: ['确定', '取消'] });
          if (r === 0) { try { S.fs.list(dir, null, { hidden: true }).forEach(st => S.fs.rm(st.path, { recursive: true, force: true })); } catch (e) {} }
        });
      } else {
        p.innerHTML = '设置:<div class="xp-list" style="height:200px;padding:6px;line-height:22px"><b>浏览</b><br><label><input type="checkbox" class="ad-go"' + (S.settings.ieGoBtn !== false ? ' checked' : '') + '>在地址栏中显示“转到”按钮</label><br><label><input type="checkbox" class="ad-st"' + (S.settings.ieStatus !== false ? ' checked' : '') + '>显示状态栏</label><br><b>多媒体</b><br>网页文字大小: <select class="ad-z"><option value="125">较大</option><option value="100">中</option><option value="85">较小</option></select></div>';
        q('.ad-z', p).value = String(pend.ieZoom);
        q('.ad-z', p).addEventListener('change', e => { pend.ieZoom = +e.target.value; });
        q('.ad-go', p).addEventListener('change', e => { pend.ieGoBtn = e.target.checked; });
        q('.ad-st', p).addEventListener('change', e => { pend.ieStatus = e.target.checked; });
      }
    }, () => { Object.keys(pend).forEach(k => { S.settings[k] = pend[k]; }); if (!S.settings.ieHome) S.settings.ieHome = 'about:blank'; S.save(); S.em.emit('settings', 'ie'); });
  });
})();
