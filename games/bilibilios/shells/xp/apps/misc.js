/* ===========================================================
   OSSim · Windows XP —— 运行 / 关于 / 系统属性 / 显示属性 / 日期和时间 / 任务栏属性 / 网络连接 / 漫游 / 屏幕保护
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, fmtDate, pad } = OSSim.u;

  function okCancel(box, win, onOk, apply) {
    box.appendChild(h('<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button>' + (apply ? '<button class="xp-btn" data-apply disabled>应用(<u>A</u>)</button>' : '') + '</div>'));
    q('[data-ok]', box).addEventListener('click', () => { if (onOk) onOk(); win.close(true); });
    q('[data-cancel]', box).addEventListener('click', () => win.close(true));
    if (apply) { const b = q('[data-apply]', box); b.addEventListener('click', () => { apply(); b.disabled = true; }); box.addEventListener('input', () => { b.disabled = false; }); box.addEventListener('change', () => { b.disabled = false; }); box.addEventListener('click', e => { if (e.target.closest('.dp-list .row,.dp-swatch')) b.disabled = false; }); }
  }
  function tabbed(body, names, fn) {
    body.innerHTML = '<div class="xp-dlg" style="padding:6px 6px 8px"></div>';
    const box = body.firstChild;
    const t = NS.tabs(box, names, fn);
    t.el.style.flex = '1'; t.el.style.minHeight = '0';
    return { box, tabs: t };
  }

  /* ================= 运行 ================= */
  NS.apps.run = {
    id: 'run', name: '运行', icon: 'run', w: 347, h: 182, resizable: false, maximizable: false, minimizable: false, noMfu: true, help: true, single: true,
    render(body, api) {
      const S = api.S;
      const hist = api.store.get('hist', ['notepad', 'cmd', 'calc', 'mspaint', 'winmine']);
      body.innerHTML = '<div class="run-dlg"><div class="t">' + NS.ico('run', 32) + '<span>请键入程序、文件夹、文档或 Internet 资源的名称，Windows 将为您打开它。</span></div>' +
        '<div class="r"><label>打开(<u>O</u>):</label><div class="cb"><input type="text" spellcheck="false"><span class="dd"></span></div></div>' +
        '<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button><button class="xp-btn" data-br>浏览(<u>B</u>)...</button></div></div>';
      const inp = q('input', body);
      inp.value = hist[0] || '';
      const W = api.S.wm.layer;
      api.win.setRect({ x: 4, y: W.clientHeight - 182 - 6 });
      q('.dd', body).addEventListener('click', () => api.menu(hist.map(x => ({ label: x.replace(/&/g, '&&'), action: () => { inp.value = x; inp.focus(); } })), { anchor: q('.cb', body) }));
      q('[data-cancel]', body).addEventListener('click', () => api.close());
      q('[data-br]', body).addEventListener('click', async () => { const p = await api.fileDialog({ title: '浏览', mode: 'open', dir: S.paths.system32, filters: [{ label: '程序', ext: ['exe', 'com', 'bat'] }, { label: '所有文件', ext: ['*'] }] }); if (p) inp.value = '"' + p + '"'; });
      const go = () => {
        let v = inp.value.trim(); if (!v) return;
        let args = '';
        const m = /^"([^"]+)"\s*(.*)$/.exec(v); if (m) { v = m[1]; args = m[2]; } else { const sp = v.indexOf(' '); if (sp > 0 && !/^[a-z]:\\/i.test(v)) { args = v.slice(sp + 1); v = v.slice(0, sp); } }
        const sys = NS.termSys(S);
        const name = v.toLowerCase().replace(/\.exe$/, '');
        let ok = false;
        if (/^(https?:\/\/|www\.|ossim:)/i.test(v)) { S.launch('iexplore', { url: v }); ok = true; }
        else if (/^[a-z]:$/i.test(v) || /^[a-z]:\\/i.test(v) || v === '\\' || v === '.' || v === '..') {
          const p = v === '.' ? S.paths.home : v === '..' ? 'C:\\Documents and Settings' : v === '\\' ? 'C:' : v;
          if (api.fs.exists(p)) { S.openPath(p); ok = true; }
        } else if (name === 'cmd' || name === 'command') { S.launch('cmd', args ? { run: args.replace(/^\/[ck]\s*/i, '') } : {}); ok = true; }
        else ok = sys.open(args ? api.fs.norm(args.replace(/^"|"$/g, ''), S.paths.home) : null, { app: name });
        if (!ok) {
          const p = api.fs.norm(v, S.paths.system32);
          if (api.fs.exists(p)) { S.openPath(p); ok = true; }
        }
        if (!ok) { api.msgbox({ title: v, icon: 'error', text: 'Windows 找不到文件 \'' + v + '\'。请确定文件名是否正确后，再试一次。要搜索文件，请单击“开始”按钮，然后单击“搜索”。' }); return; }
        const nh = [inp.value.trim()].concat(hist.filter(x => x !== inp.value.trim())).slice(0, 12); api.store.set('hist', nh);
        api.close();
      };
      q('[data-ok]', body).addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') api.close(); });
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
    }
  };

  /* ================= 关于 Windows ================= */
  NS.apps.winver = {
    id: 'winver', name: '关于 Windows', icon: 'windows', w: 430, h: 440, resizable: false, maximizable: false, minimizable: false, noMfu: true, exe: 'winver.exe',
    title: a => '关于 ' + (a.app || 'Windows'),
    render(body, api) {
      const S = api.S, a = api.args;
      body.innerHTML = '<div class="about"><div class="ab-banner">' + NS.logoHtml('about', 'Professional') + '</div>' +
        '<div class="ab-line"></div><div class="ab-body"><div class="ab-ic">' + NS.ico(a.icon || 'windows', 32) + '</div><div class="ab-tx">' +
        'Microsoft ® Windows<br>版本 5.1 (内部版本 2600.xpsp_sp3_gdr.080814-1236 : Service Pack 3)<br>版权所有 © 1985-2008 Microsoft Corporation<br>' +
        '<div class="ab-note">本系统是 Windows XP 界面的<b>复刻学习作品</b>（BiliBiliOS），与 Microsoft 无关；图标、壁纸与图片均为原创绘制，不含任何原版文件。' + (a.app ? '<br>“' + esc(a.app) + '”同为复刻实现。' : '') + '</div>' +
        '此产品使用权属于:<div class="ab-u">' + esc(S.settings.userName) + '<br>BiliBiliOS</div><div class="ab-hr"></div>可供 Windows 使用的物理内存:&nbsp;&nbsp;&nbsp;&nbsp;523,760 KB</div></div>' +
        '<div class="xp-dlg-btns" style="padding:0 12px 10px"><button class="xp-btn def" data-ok>确定</button></div></div>';
      q('[data-ok]', body).addEventListener('click', () => api.close());
      setTimeout(() => q('[data-ok]', body).focus(), 30);
    }
  };

  /* ================= 系统属性 ================= */
  NS.apps.sysprops = {
    id: 'sysprops', name: '系统属性', icon: 'system', w: 410, h: 470, resizable: false, maximizable: false, minimizable: false, help: true, single: true, noMfu: true,
    render(body, api) {
      const S = api.S;
      const { box } = tabbed(body, ['常规', '计算机名', '硬件', '高级', '系统还原', '自动更新', '远程'], (i, p) => {
        if (i === 0) {
          p.innerHTML = '<div class="sp-gen"><div class="sp-logo"><div class="sp-mon">' + NS.ico('mycomputer', 48) + '</div><div class="sp-flag">' + NS.flagSvg({ w: 70 }) + '</div><div class="sp-word">Microsoft<sup>®</sup><br><b>Windows</b><i>xp</i></div></div>' +
            '<div class="sp-info"><div class="h">系统:</div><div class="v">Microsoft Windows XP<br>Professional<br>版本 2002<br>Service Pack 3</div>' +
            '<div class="h">注册到:</div><div class="v">' + esc(S.settings.userName) + '<br><br>55274-640-1011873-23081</div>' +
            '<div class="h">计算机:</div><div class="v">Intel(R) Pentium(R) 4 CPU 2.40GHz<br>2.40 GHz，512 MB 的内存<br>物理地址扩展</div>' +
            '<div class="sp-note">界面复刻学习作品 · 与 Microsoft 无关</div></div></div>';
        } else if (i === 1) {
          p.innerHTML = '<div style="display:flex;gap:10px;align-items:flex-start">' + NS.ico('mycomputer', 32) + '<div>Windows 使用以下信息在网络中标识这台计算机。</div></div><br>' +
            '<div class="sp-row"><label>计算机描述(<u>D</u>):</label><input type="text" style="flex:1"></div><div class="sp-hint">例如: "厨房计算机" 或 "Mary 的计算机"。</div><br>' +
            '<div class="sp-row"><span style="width:110px">完整的计算机名称:</span><span>BILIBILIOS-XP.</span></div><div class="sp-row"><span style="width:110px">工作组:</span><span>WORKGROUP</span></div><br>' +
            '<div class="sp-row2"><span>要使用向导将计算机加入域并创建本地用户帐户，请单击“网络 ID”。</span><button class="xp-btn">网络 ID(<u>N</u>)</button></div>' +
            '<div class="sp-row2"><span>要重新命名此计算机或加入域，单击“更改”。</span><button class="xp-btn">更改(<u>C</u>)...</button></div>';
        } else if (i === 2) {
          p.innerHTML = ['设备管理器|设备管理器列出所有安装在计算机上的硬件设备。请使用设备管理器来更改设备的属性。|设备管理器(<u>D</u>)|hardware', '驱动程序|“驱动程序签名”能够确保安装的驱动程序与 Windows 兼容。|驱动程序签名(<u>S</u>)|bat', '硬件配置文件|硬件配置文件可以让您设置和存储不同的硬件配置。|硬件配置文件(<u>P</u>)|mycomputer']
            .map(x => { const [t, d, b, ic] = x.split('|'); return '<fieldset><legend>' + t + '</legend><div style="display:flex;gap:10px">' + NS.ico(ic, 32) + '<div>' + d + '<div style="text-align:right;margin-top:8px"><button class="xp-btn">' + b + '</button></div></div></div></fieldset><br>'; }).join('');
        } else if (i === 3) {
          p.innerHTML = '您必须作为管理员登录才能进行下列大多数改动。<br><br>' + ['性能|视觉效果，处理器计划，内存使用，以及虚拟内存', '用户配置文件|与您登录有关的桌面设置', '启动和故障恢复|系统启动，系统失败和调试信息']
            .map(x => { const [t, d] = x.split('|'); return '<fieldset><legend>' + t + '</legend>' + d + '<div style="text-align:right;margin-top:6px"><button class="xp-btn">设置(<u>S</u>)</button></div></fieldset><br>'; }).join('') +
            '<div style="display:flex;justify-content:center;gap:12px"><button class="xp-btn">环境变量(<u>N</u>)</button><button class="xp-btn">错误报告(<u>R</u>)</button></div>';
        } else if (i === 4) {
          p.innerHTML = '<div style="display:flex;gap:10px">' + NS.ico('history', 32) + '<div>系统还原可以跟踪并更正对您的计算机进行的有害更改。</div></div><br><label><input type="checkbox">在所有驱动器上关闭系统还原(<u>T</u>)</label><br><br><fieldset><legend>可用的驱动器</legend><div class="xp-list" style="height:90px"><div class="row">' + NS.ico('harddrive', 16) + ' 本地磁盘 (C:)　　　监视</div><div class="row">' + NS.ico('harddrive', 16) + ' 本地磁盘 (D:)　　　监视</div></div></fieldset>';
        } else if (i === 5) {
          p.innerHTML = '<div style="display:flex;gap:10px">' + NS.ico('security', 32) + '<div><b>帮助保护您的电脑</b><br>Windows 可以定期检查重要的更新并安装它们。（此复刻版本处于离线状态。）</div></div><br>' +
            ['自动(推荐)', '下载更新，但是由我来决定什么时候安装。', '有可用下载时通知我，但是不要自动下载或安装更新。', '关闭自动更新。'].map((t, k) => '<label><input type="radio" name="au"' + (k === 3 ? ' checked' : '') + '>' + t + '</label><br>').join('');
        } else {
          p.innerHTML = '<fieldset><legend>远程协助</legend><label><input type="checkbox" checked>允许从这台计算机发送远程协助邀请(<u>R</u>)</label></fieldset><br><fieldset><legend>远程桌面</legend><label><input type="checkbox">允许用户远程连接到此计算机(<u>C</u>)</label><br><br>完整的计算机名称:<br>BILIBILIOS-XP</fieldset>';
        }
      });
      okCancel(box, api.win, null, () => {});
    }
  };

  /* ================= 显示 属性 ================= */
  const thumbCache = {};
  async function wallThumb(S, id) {
    if (!id || id === 'none') return null;
    if (id.indexOf(':') > 0) return S.imageUrl(id);
    if (thumbCache[id]) return thumbCache[id];
    const p = S.wallpaperPath(id);
    if (p && S.fs.exists(p)) return (thumbCache[id] = S.imageUrl(p));
    const cv = await NS.genWallpaper(id, 320, 200);
    return (thumbCache[id] = cv.toDataURL('image/jpeg', 0.85));
  }
  NS.wallThumb = wallThumb;
  const SAVERS = [['none', '(无)'], ['blank', '空白'], ['logo', 'Windows XP'], ['mystify', '变幻线'], ['starfield', '星空模拟'], ['marquee', '字幕']];
  const SCHEMES = [['blue', '默认(蓝)'], ['olive', '橄榄绿'], ['silver', '银色']];
  function monitorHtml(inner) {
    return '<div class="dp-monitor"><div class="dp-scr">' + inner + '</div><div class="dp-led"></div><div class="dp-neck"></div><div class="dp-base"></div></div>';
  }
  NS.apps.display = {
    id: 'display', name: '显示 属性', icon: 'display', w: 404, h: 474, resizable: false, maximizable: false, minimizable: false, help: true, single: true, noMfu: true,
    render(body, api) {
      const S = api.S;
      const pend = { wallpaper: S.settings.wallpaper, wpPos: S.settings.wpPos, bgColor: S.settings.bgColor, scheme: S.settings.scheme, saver: S.settings.saver, saverWait: S.settings.saverWait };
      let stopPrev = null;
      const tabIdx = api.args.tab || 0;
      const { box, tabs } = tabbed(body, ['主题', '桌面', '屏幕保护程序', '外观', '设置'], (i, p) => {
        if (stopPrev) { stopPrev(); stopPrev = null; }
        if (i === 0) {
          p.innerHTML = '主题是背景加一组声音、图标，以及只需要单击即可帮您个性化您的计算机的元素。<br><br>主题(<u>T</u>):<div class="dp-row"><select class="th" style="flex:1"><option>Windows XP</option><option>我的当前主题</option><option disabled>Windows 经典</option><option>浏览...</option></select><button class="xp-btn">另存为(<u>S</u>)...</button><button class="xp-btn" disabled>删除(<u>D</u>)</button></div>示例:' +
            '<div class="dp-sample"><div class="dp-sbg"></div><div class="dp-win"><div class="dp-wt">活动窗口</div><div class="dp-wb">窗口文字</div></div>' + '<div class="dp-sicons">' + NS.ico('mydocs', 32) + NS.ico('recycle', 32) + '</div></div>';
          wallThumb(S, pend.wallpaper).then(u => { const b = q('.dp-sbg', p); if (b) b.style.cssText = 'background:' + pend.bgColor + (u ? ' url("' + u + '") center/cover' : ''); });
        } else if (i === 1) {
          const imgs = [];
          try { S.fs.list(S.paths.pics).forEach(st => { if (!st.isDir && /^(png|jpe?g|bmp|gif|svg)$/.test(st.ext)) imgs.push([st.path, S.displayName(st.path, st), 'image']); }); } catch (e) {}
          const list = [['none', '(无)', null]].concat(NS.WALLPAPERS.map(w => [w.id, w.name, 'image'])).concat(imgs);
          p.innerHTML = monitorHtml('<div class="dp-prev"></div>') + '<div class="dp-desk"><div><label>背景(<u>K</u>):</label><div class="xp-list dp-list">' +
            list.map(([id, n, ic]) => '<div class="row" data-v="' + esc(id) + '">' + (ic ? NS.ico('image', 16) : '<span style="width:16px;display:inline-block"></span>') + esc(n) + '</div>').join('') + '</div></div>' +
            '<div class="dp-side"><button class="xp-btn" data-br>浏览(<u>B</u>)...</button><label>位置(<u>P</u>):</label><select class="pos"><option value="center">居中</option><option value="tile">平铺</option><option value="stretch">拉伸</option></select><label>颜色(<u>C</u>):</label><span class="dp-swatch"><i></i><b></b></span></div></div>' +
            '<button class="xp-btn" style="margin-top:6px">自定义桌面(<u>D</u>)...</button>';
          const prev = q('.dp-prev', p);
          const paintPrev = async () => {
            const u = await wallThumb(S, pend.wallpaper);
            prev.style.backgroundColor = pend.bgColor;
            prev.style.backgroundImage = u ? 'url("' + u + '")' : 'none';
            prev.style.backgroundSize = pend.wpPos === 'tile' ? '24px' : pend.wpPos === 'center' ? '60%' : '100% 100%';
            prev.style.backgroundRepeat = pend.wpPos === 'tile' ? 'repeat' : 'no-repeat';
            q('.dp-swatch i', p).style.background = pend.bgColor;
            qa('.dp-list .row', p).forEach(r => r.classList.toggle('sel', r.getAttribute('data-v') === pend.wallpaper));
          };
          q('.pos', p).value = pend.wpPos;
          q('.pos', p).addEventListener('change', e => { pend.wpPos = e.target.value; paintPrev(); });
          q('.dp-list', p).addEventListener('click', e => { const r = e.target.closest('.row'); if (!r) return; pend.wallpaper = r.getAttribute('data-v'); paintPrev(); });
          q('[data-br]', p).addEventListener('click', async () => { const f = await api.fileDialog({ title: '浏览', dir: S.paths.pics, filters: [{ label: '背景文件 (*.bmp;*.gif;*.jpg;*.png;*.svg)', ext: ['bmp', 'gif', 'jpg', 'jpeg', 'png', 'svg'] }] }); if (f) { pend.wallpaper = f; paintPrev(); } });
          q('.dp-swatch', p).addEventListener('click', e => {
            const cols = ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#004e98', '#3a6ea5', '#5a7edc', '#2f8a2f'];
            const pop = h('<div class="dp-pal xp-menu">' + cols.map(c => '<i data-c="' + c + '" style="background:' + c + '"></i>').join('') + '<button class="xp-btn">其它(<u>O</u>)...</button></div>');
            S.root.appendChild(pop);
            const r = S.ui.rectIn(e.currentTarget); pop.style.left = r.x + 'px'; pop.style.top = (r.y + r.h) + 'px'; pop.style.zIndex = 9000;
            const off = ev => { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('pointerdown', off, true); } };
            setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
            pop.addEventListener('click', ev => { const c = ev.target.closest('[data-c]'); if (c) { pend.bgColor = c.getAttribute('data-c'); paintPrev(); pop.remove(); document.removeEventListener('pointerdown', off, true); q('[data-apply]', box).disabled = false; } });
          });
          paintPrev();
        } else if (i === 2) {
          p.innerHTML = monitorHtml('<canvas class="dp-sv"></canvas>') + '<fieldset><legend>屏幕保护程序(<u>S</u>)</legend><div class="dp-row"><select class="sv" style="flex:1">' + SAVERS.map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join('') + '</select><button class="xp-btn" data-set>设置(<u>T</u>)</button><button class="xp-btn" data-pv>预览(<u>V</u>)</button></div>' +
            '<div class="dp-row">等待(<u>W</u>): <input type="number" class="wt" min="1" max="999" style="width:48px"> 分钟　<label><input type="checkbox">在恢复时使用密码保护(<u>P</u>)</label></div></fieldset>' +
            '<fieldset style="margin-top:6px"><legend>监视器的电源</legend><div style="display:flex;gap:10px;align-items:center">' + NS.ico('power', 32) + '<div style="flex:1">要调整监视器电源设置和节省能源，请单击“电源”。</div><button class="xp-btn">电源(<u>O</u>)...</button></div></fieldset>';
          const sel = q('.sv', p), wt = q('.wt', p), cv = q('.dp-sv', p);
          sel.value = pend.saver; wt.value = pend.saverWait;
          const run = () => { if (stopPrev) stopPrev(); stopPrev = null; const c2 = cv.getContext('2d'); c2.fillStyle = '#000'; c2.fillRect(0, 0, cv.width, cv.height); if (pend.saver !== 'none') stopPrev = NS.runSaver(cv, pend.saver, S, true); else { cv.width = cv.clientWidth; cv.height = cv.clientHeight; const g = cv.getContext('2d'); wallThumb(S, pend.wallpaper).then(u => { if (!u) { g.fillStyle = pend.bgColor; g.fillRect(0, 0, cv.width, cv.height); return; } const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, cv.width, cv.height); im.src = u; }); } };
          sel.addEventListener('change', () => { pend.saver = sel.value; run(); });
          wt.addEventListener('change', () => { pend.saverWait = Math.max(1, +wt.value || 10); });
          q('[data-pv]', p).addEventListener('click', () => { if (pend.saver !== 'none') S.previewSaver(pend.saver); });
          q('[data-set]', p).addEventListener('click', () => api.msgbox({ title: '屏幕保护程序', icon: 'info', text: pend.saver === 'marquee' ? '字幕内容: 欢迎使用 BiliBiliOS · Windows XP' : '此屏幕保护程序没有可以设置的选项。' }));
          setTimeout(run, 0);
        } else if (i === 3) {
          p.innerHTML = '<div class="dp-appear xp-scheme-prev-' + pend.scheme + '"><div class="ap-win in"><div class="ap-tb">非活动窗口<span class="ap-b"><i></i><i></i><i class="c"></i></span></div></div><div class="ap-win act"><div class="ap-tb">活动窗口<span class="ap-b"><i></i><i></i><i class="c"></i></span></div><div class="ap-body">窗口文字<div class="ap-msg"><div class="ap-tb">消息框<span class="ap-b"><i class="c"></i></span></div><div class="ap-mb">消息文字<br><button class="xp-btn">确定</button></div></div></div></div></div>' +
            '<div class="dp-ap-f"><label>窗口和按钮(<u>W</u>):</label><select><option>Windows XP 样式</option><option disabled>Windows 经典样式</option></select>' +
            '<label>色彩方案(<u>C</u>):</label><select class="sc">' + SCHEMES.map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join('') + '</select>' +
            '<label>字体大小(<u>F</u>):</label><div class="dp-row"><select style="flex:1"><option>正常</option><option disabled>大字体</option><option disabled>特大字体</option></select><button class="xp-btn" data-eff>效果(<u>E</u>)...</button></div><div class="dp-row" style="justify-content:flex-end"><button class="xp-btn" data-adv>高级(<u>D</u>)</button></div></div>';
          const sc = q('.sc', p); sc.value = pend.scheme;
          sc.addEventListener('change', () => { pend.scheme = sc.value; q('.dp-appear', p).className = 'dp-appear xp-scheme-prev-' + pend.scheme; });
          q('[data-eff]', p).addEventListener('click', () => api.msgbox({ title: '效果', icon: 'info', text: '☑ 为菜单和工具提示使用下列过渡效果\n☑ 使用下列方式使屏幕字体的边缘平滑: 标准\n☑ 在菜单下显示阴影\n☑ 拖动时显示窗口内容' }));
          q('[data-adv]', p).addEventListener('click', () => api.msgbox({ title: '高级外观', icon: 'info', text: '如果您选择了 Windows 和按钮设置而非 Windows 经典，它将覆盖下列设置。' }));
        } else {
          const sw = Math.round(S.ctx.screen.w), sh = Math.round(S.ctx.screen.h);
          p.innerHTML = '把监视器图标拖动到与您监视器的物理排列相匹配的位置。' + monitorHtml('<div class="dp-set1">1</div>') +
            '<label>显示(<u>D</u>):</label><div class="dp-dev">即插即用监视器 在 BiliBiliOS 虚拟显示适配器 上</div>' +
            '<div class="dp-two"><fieldset><legend>屏幕分辨率(<u>S</u>)</legend><div class="dp-row">少<input type="range" min="0" max="4" value="3" disabled style="flex:1">多</div><div style="text-align:center">' + sw + ' × ' + sh + ' 像素</div></fieldset>' +
            '<fieldset><legend>颜色质量(<u>C</u>)</legend><select style="width:100%"><option>最高(32 位)</option><option>中(16 位)</option></select><div class="dp-colbar"></div></fieldset></div>' +
            '<div class="dp-row" style="justify-content:flex-end;margin-top:6px"><button class="xp-btn">疑难解答(<u>T</u>)...</button><button class="xp-btn">高级(<u>V</u>)</button></div>';
        }
      });
      api.cleanup(() => { if (stopPrev) stopPrev(); });
      const apply = async () => {
        const changedWall = pend.wallpaper !== S.settings.wallpaper || pend.wpPos !== S.settings.wpPos || pend.bgColor !== S.settings.bgColor;
        Object.assign(S.settings, pend); S.save();
        S.applyScheme();
        if (changedWall) { S.root.style.cursor = 'progress'; await S.applyWallpaper(); S.root.style.cursor = ''; }
        S.em.emit('settings', 'display');
      };
      okCancel(box, api.win, apply, apply);
      if (tabIdx) tabs.sel(tabIdx);
    }
  };

  /* ================= 日期和时间 属性 ================= */
  NS.apps.datetime = {
    id: 'datetime', name: '日期和时间 属性', icon: 'datetime', w: 420, h: 400, resizable: false, maximizable: false, minimizable: false, help: true, single: true, noMfu: true,
    render(body, api) {
      let view = new Date();
      let timer = null;
      const { box } = tabbed(body, ['时间和日期', '时区', 'Internet 时间'], (i, p) => {
        clearInterval(timer);
        if (i === 0) {
          p.innerHTML = '<div class="dt-wrap"><fieldset class="dt-date"><legend>日期(<u>D</u>)</legend><div class="dp-row"><select class="mo">' + Array.from({ length: 12 }, (_, k) => '<option value="' + k + '">' + (k + 1) + '月</option>').join('') + '</select><input type="number" class="yr" style="width:62px"></div><div class="dt-cal"></div></fieldset>' +
            '<fieldset class="dt-time"><legend>时间(<u>T</u>)</legend><svg class="dt-clock" viewBox="0 0 120 120"></svg><input type="text" class="tm" readonly></fieldset></div><div class="dt-tz">当前时区: 中国标准时间</div>';
          const mo = q('.mo', p), yr = q('.yr', p), cal = q('.dt-cal', p), clk = q('.dt-clock', p), tm = q('.tm', p);
          const paintCal = () => {
            mo.value = view.getMonth(); yr.value = view.getFullYear();
            const first = new Date(view.getFullYear(), view.getMonth(), 1), days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
            const today = new Date();
            let s = '<div class="hd">' + '日一二三四五六'.split('').map(x => '<span>' + x + '</span>').join('') + '</div><div class="bd">';
            for (let k = 0; k < first.getDay(); k++) s += '<span></span>';
            for (let d = 1; d <= days; d++) s += '<span class="' + (d === view.getDate() ? 'sel' : '') + (d === today.getDate() && view.getMonth() === today.getMonth() && view.getFullYear() === today.getFullYear() ? ' tdy' : '') + '" data-d="' + d + '">' + d + '</span>';
            cal.innerHTML = s + '</div>';
          };
          const paintClock = () => {
            const d = new Date();
            let s = '<circle cx="60" cy="60" r="56" fill="#fff" stroke="#c4c4c4"/>';
            for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, r1 = k % 5 ? 50 : 47; s += k % 5 ? '<circle cx="' + (60 + Math.sin(a) * 50) + '" cy="' + (60 - Math.cos(a) * 50) + '" r="1" fill="#556"/>' : '<rect x="' + (60 + Math.sin(a) * 49 - 2.2) + '" y="' + (60 - Math.cos(a) * 49 - 2.2) + '" width="4.4" height="4.4" fill="#1b4fb0" transform="rotate(' + k * 6 + ' ' + (60 + Math.sin(a) * 49) + ' ' + (60 - Math.cos(a) * 49) + ')"/>'; }
            const hand = (ang, len, w, col) => '<path d="M60 60L' + (60 + Math.sin(ang) * len) + ' ' + (60 - Math.cos(ang) * len) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
            s += hand((d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, 28, 5, '#2a3a5a') + hand((d.getMinutes() + d.getSeconds() / 60) * Math.PI / 30, 40, 3.4, '#2a3a5a') + hand(d.getSeconds() * Math.PI / 30, 46, 1.2, '#c00') + '<circle cx="60" cy="60" r="3" fill="#2a3a5a"/>';
            clk.innerHTML = s;
            tm.value = d.getHours() + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
          };
          mo.addEventListener('change', () => { view.setMonth(+mo.value); paintCal(); });
          yr.addEventListener('change', () => { view.setFullYear(+yr.value || view.getFullYear()); paintCal(); });
          cal.addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (d) { view.setDate(+d.getAttribute('data-d')); paintCal(); } });
          paintCal(); paintClock(); timer = setInterval(paintClock, 1000);
        } else if (i === 1) {
          p.innerHTML = '<select style="width:100%"><option>(GMT+08:00) 北京，重庆，香港特别行政区，乌鲁木齐</option><option>(GMT+08:00) 台北</option><option>(GMT+09:00) 东京</option></select><div class="dt-map"><div class="mk"></div></div><label><input type="checkbox" checked disabled>自动调整夏令时的时钟(<u>U</u>)</label>';
        } else {
          p.innerHTML = '<label><input type="checkbox" checked>自动与 Internet 时间服务器同步(<u>S</u>)</label><br><br>服务器(<u>E</u>): <select><option>time.windows.com</option><option>time.nist.gov</option></select> <button class="xp-btn">立即更新(<u>U</u>)</button><br><br>计算机离线，无法与时间服务器同步。（离线模拟）';
        }
      });
      api.cleanup(() => clearInterval(timer));
      okCancel(box, api.win, null, () => {});
    }
  };

  /* ================= 任务栏和「开始」菜单属性 ================= */
  NS.apps.taskbarprops = {
    id: 'taskbarprops', name: '任务栏和「开始」菜单属性', icon: 'taskbar', w: 400, h: 450, resizable: false, maximizable: false, minimizable: false, help: true, single: true, noMfu: true,
    render(body, api) {
      const S = api.S;
      const pend = { lockTaskbar: S.settings.lockTaskbar, quickLaunch: S.settings.quickLaunch };
      const { box, tabs } = tabbed(body, ['任务栏', '「开始」菜单'], (i, p) => {
        if (i === 0) {
          p.innerHTML = '<fieldset><legend>任务栏外观</legend><div class="tbp-prev"><span class="st">' + NS.flagSvg({ w: 14 }) + '开始</span><span class="ql">' + NS.ico('ie', 16) + NS.ico('desktop', 16) + '</span><span class="tk">' + NS.ico('folder', 16) + ' 2 Internet...</span><span class="tk">' + NS.ico('folder', 16) + ' 我的文档</span></div>' +
            '<label><input type="checkbox" data-k="lockTaskbar">锁定任务栏(<u>L</u>)</label><br><label><input type="checkbox">自动隐藏任务栏(<u>U</u>)</label><br><label><input type="checkbox" checked>将任务栏保持在其它窗口的前端(<u>T</u>)</label><br><label><input type="checkbox" checked>分组相似任务栏按钮(<u>G</u>)</label><br><label><input type="checkbox" data-k="quickLaunch">显示快速启动(<u>Q</u>)</label></fieldset><br>' +
            '<fieldset><legend>通知区域</legend><div class="tbp-tray">' + NS.ico('volume', 16) + NS.ico('network16', 16) + ' <span>' + new Date().getHours() + ':' + pad(new Date().getMinutes()) + '</span></div><label><input type="checkbox" checked>显示时钟(<u>K</u>)</label><br>您可以将最近没有点击过的图标隐藏起来以便保持通知区域的整洁。<br><div style="display:flex;justify-content:space-between;align-items:center"><label><input type="checkbox" checked>隐藏不活动的图标(<u>H</u>)</label><button class="xp-btn">自定义(<u>C</u>)...</button></div></fieldset>';
          qa('[data-k]', p).forEach(c => { c.checked = pend[c.getAttribute('data-k')]; c.addEventListener('change', () => { pend[c.getAttribute('data-k')] = c.checked; }); });
        } else {
          p.innerHTML = '<div class="tbp-sm">' + NS.ico('avatar-' + S.settings.avatar, 32) + '<div class="tbp-smbody"></div></div><label><input type="radio" name="smk" checked>「开始」菜单(<u>S</u>)</label><div class="tbp-d">选择此菜单样式可以轻松访问 Internet、电子邮件和您最喜爱的程序。<button class="xp-btn">自定义(<u>C</u>)...</button></div><br><label><input type="radio" name="smk" disabled>经典「开始」菜单(<u>M</u>)</label><div class="tbp-d">选择此选项将使用以前版本的 Windows 中的菜单样式。<button class="xp-btn" disabled>自定义(<u>U</u>)...</button></div>';
        }
      });
      const apply = () => { S.set('lockTaskbar', pend.lockTaskbar); S.set('quickLaunch', pend.quickLaunch); const ql = S.taskbarEl.querySelector('.xp-ql'); if (ql) ql.style.display = pend.quickLaunch ? '' : 'none'; };
      okCancel(box, api.win, apply, apply);
      if (api.args.tab) tabs.sel(api.args.tab);
    }
  };

  /* ================= 网络连接 ================= */
  NS.apps.netconn = {
    id: 'netconn', name: '网络连接', icon: 'netconn', w: 560, h: 380, single: true, noMfu: true,
    render(body, api) {
      body.innerHTML = '<div class="ex-main"><div class="ex-side"><div class="tp strong"><div class="tph"><span>网络任务</span></div><div class="tpbody"><div class="tpl">' + NS.ico('netconn', 16) + '<span>创建一个新的连接</span></div><div class="tpl">' + NS.ico('netconn', 16) + '<span>设置家庭或小型办公网络</span></div><div class="tpl">' + NS.ico('security', 16) + '<span>更改 Windows 防火墙设置</span></div></div></div>' +
        '<div class="tp"><div class="tph"><span>其它位置</span></div><div class="tpbody"><div class="tpl" data-a="control">' + NS.ico('control', 16) + '<span>控制面板</span></div><div class="tpl" data-a="net">' + NS.ico('network', 16) + '<span>网上邻居</span></div></div></div></div>' +
        '<div class="ex-view v-tiles"><div class="ex-grp">LAN 或高速 Internet</div><div class="ex-it" data-c>' + NS.ico('netconn', 48) + '<div class="tx"><div class="nm">本地连接</div><div class="sub">已连接上，有防火墙保护</div><div class="sub">BiliBiliOS 虚拟以太网卡</div></div></div></div></div>';
      q('[data-a=control]', body).addEventListener('click', () => api.open('control'));
      q('[data-a=net]', body).addEventListener('click', () => api.openPath('::network'));
      const it = q('[data-c]', body);
      it.addEventListener('click', () => it.classList.add('sel'));
      it.addEventListener('dblclick', () => {
        const t0 = Date.now();
        const w = api.dialog({ title: '本地连接 状态', w: 330, h: 380, help: true, noTask: true,
          render(b, win) {
            const { box } = tabbed(b, ['常规', '支持'], (i, p) => {
              if (i === 0) p.innerHTML = '<fieldset><legend>连接</legend><div class="nc-r"><span>状态:</span><span>已连接上</span></div><div class="nc-r"><span>持续时间:</span><span class="dur">00:12:41</span></div><div class="nc-r"><span>速度:</span><span>100.0 Mbps</span></div></fieldset><br>' +
                '<fieldset><legend>活动</legend><div class="nc-act"><span>发送 —</span>' + NS.ico('netconn', 48) + '<span>— 收到</span></div><div class="nc-r"><span>数据包:</span><span>1,284</span><span>2,931</span></div></fieldset><br><button class="xp-btn">属性(<u>P</u>)</button> <button class="xp-btn">禁用(<u>D</u>)</button>';
              else p.innerHTML = '<fieldset><legend>连接状态</legend><div class="nc-r"><span>地址类型:</span><span>通过 DHCP 指派</span></div><div class="nc-r"><span>IP 地址:</span><span>192.168.1.105</span></div><div class="nc-r"><span>子网掩码:</span><span>255.255.255.0</span></div><div class="nc-r"><span>默认网关:</span><span>192.168.1.1</span></div></fieldset>';
            });
            box.appendChild(h('<div class="xp-dlg-btns"><button class="xp-btn def" data-ok>关闭(<u>C</u>)</button></div>'));
            q('[data-ok]', box).addEventListener('click', () => win.close(true));
          } });
      });
    }
  };

  /* ================= 漫游 Windows XP ================= */
  const TOUR = [
    { t: '欢迎使用 Windows XP', ic: 'windows', d: '欢迎来到 Windows XP 的世界！这次漫游将带您了解 Windows XP 的新外观和新功能。<br><br>单击左侧的主题开始，或单击“下一步”。' },
    { t: 'Windows XP 基础', ic: 'mycomputer', d: '「开始」菜单是通往所有程序和文件的入口。经常使用的程序会自动显示在菜单左侧；“我的文档”“我的电脑”等常用位置在右侧。<br><br>任务栏会把同一程序的多个窗口分组，让桌面保持整洁。' },
    { t: '最佳娱乐体验', ic: 'wmp', d: '使用 Windows Media Player 播放音乐、观看可视化效果。打开“我的音乐”中的示例曲目试试吧——它们由合成器实时演奏。' },
    { t: '个性化您的电脑', ic: 'appearance', d: '在桌面上单击右键，选择“属性”，可以更换桌面背景、配色方案（蓝色、橄榄绿、银色）和屏幕保护程序。' },
    { t: '游戏与附件', ic: 'solitaire', d: '休息一下！「开始」→ 所有程序 → 游戏 中有纸牌和扫雷。附件中有记事本、画图、计算器和命令提示符。' },
    { t: '关于本作品', ic: 'info', d: 'BiliBiliOS · Windows XP 是一个界面复刻学习作品，与 Microsoft 无关。所有图标、壁纸、图片和声音都是原创绘制或合成的。' }
  ];
  NS.apps.tour = {
    id: 'tour', name: '漫游 Windows XP', icon: 'tour', w: 640, h: 460, resizable: false, maximizable: false, noMfu: true,
    render(body, api) {
      let i = 0;
      body.innerHTML = '<div class="tour"><div class="tour-l"><div class="tour-logo">' + NS.flagSvg({ w: 44 }) + '<span>Windows<i>xp</i></span></div><div class="tour-nav"></div></div><div class="tour-r"><div class="tour-ic"></div><h2></h2><div class="tour-d"></div><div class="tour-b"><button class="xp-btn" data-p>上一步</button><button class="xp-btn def" data-n>下一步</button><button class="xp-btn" data-x>退出漫游</button></div></div></div>';
      const paint = () => {
        q('.tour-nav', body).innerHTML = TOUR.map((x, k) => '<div class="' + (k === i ? 'sel' : '') + '" data-k="' + k + '">' + x.t + '</div>').join('');
        q('.tour-ic', body).innerHTML = NS.ico(TOUR[i].ic, 48); q('h2', body).textContent = TOUR[i].t; q('.tour-d', body).innerHTML = TOUR[i].d;
        q('[data-p]', body).disabled = i === 0; q('[data-n]', body).disabled = i === TOUR.length - 1;
        const r = q('.tour-r', body); r.classList.remove('in'); void r.offsetWidth; r.classList.add('in');
      };
      q('.tour-nav', body).addEventListener('click', e => { const d = e.target.closest('[data-k]'); if (d) { i = +d.getAttribute('data-k'); paint(); } });
      q('[data-p]', body).addEventListener('click', () => { if (i > 0) { i--; paint(); } });
      q('[data-n]', body).addEventListener('click', () => { if (i < TOUR.length - 1) { i++; paint(); } });
      q('[data-x]', body).addEventListener('click', () => api.close());
      paint();
    }
  };

  /* ================= 屏幕保护程序 ================= */
  NS.runSaver = function (cv, kind, S, small) {
    const g = cv.getContext('2d');
    const W = cv.width = Math.max(40, cv.clientWidth || 200), H = cv.height = Math.max(30, cv.clientHeight || 150);
    const k = small ? W / 1000 : 1;
    let raf = 0, alive = true;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const loop = fn => { const f = t => { if (!alive) return; fn(t); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    if (kind === 'blank') return () => { alive = false; };
    if (kind === 'logo') {
      const img = new Image(); img.src = OSSim.u.svgUrl(NS.flagSvg({ w: 120, h: 110 }));
      let x = W * 0.3, y = H * 0.3, a = 0, phase = 0, t0 = 0;
      loop(t => {
        if (!t0) t0 = t;
        const e = (t - t0) / 1000;
        phase = e % 6;
        a = phase < 1 ? phase : phase > 5 ? 6 - phase : 1;
        if (phase < 0.02) { x = Math.random() * (W - 300 * k * 2) + 20 * k; y = Math.random() * (H - 140 * k * 2) + 20 * k; }
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        g.globalAlpha = a;
        const s = small ? 0.25 : 1;
        if (img.complete && img.naturalWidth) g.drawImage(img, x, y, 90 * s, 82 * s);
        g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(38 * s) + 'px "Franklin Gothic Medium", Arial'; g.fillText('Microsoft', x + 98 * s, y + 30 * s);
        g.font = 'bold ' + Math.round(62 * s) + 'px "Franklin Gothic Medium", Arial'; g.fillText('Windows', x + 96 * s, y + 82 * s);
        g.fillStyle = '#ff7a1a'; g.font = 'italic bold ' + Math.round(40 * s) + 'px Arial'; g.fillText('xp', x + 345 * s, y + 52 * s);
        g.globalAlpha = 1;
      });
    } else if (kind === 'mystify') {
      const mk = () => ({ p: Array.from({ length: 4 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() * 2 + 1) * (Math.random() < .5 ? -1 : 1) * (small ? .5 : 3), vy: (Math.random() * 2 + 1) * (Math.random() < .5 ? -1 : 1) * (small ? .5 : 3) })), hist: [], hue: Math.random() * 360 });
      const shapes = [mk(), mk()];
      loop(() => {
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, W, H);
        shapes.forEach(s => {
          s.p.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; });
          s.hue = (s.hue + 0.4) % 360;
          g.strokeStyle = 'hsl(' + s.hue + ',90%,60%)'; g.lineWidth = small ? 1 : 1.5;
          g.beginPath(); s.p.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.stroke();
        });
      });
    } else if (kind === 'starfield') {
      const stars = Array.from({ length: small ? 80 : 500 }, () => ({ x: (Math.random() - .5) * W, y: (Math.random() - .5) * H, z: Math.random() * W }));
      loop(() => {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        stars.forEach(s => {
          s.z -= small ? 2 : 8; if (s.z <= 1) { s.x = (Math.random() - .5) * W; s.y = (Math.random() - .5) * H; s.z = W; }
          const sx = W / 2 + s.x / s.z * W * .5, sy = H / 2 + s.y / s.z * W * .5;
          const r = Math.max(0.4, (1 - s.z / W) * (small ? 1.6 : 3.2));
          g.fillStyle = 'rgba(255,255,255,' + (1 - s.z / W) + ')'; g.fillRect(sx, sy, r, r);
        });
      });
    } else if (kind === 'marquee') {
      const text = '欢迎使用 BiliBiliOS · Windows XP';
      let x = W, y = H / 2;
      loop(() => {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        g.font = (small ? 14 : 48) + 'px "Times New Roman", "宋体", serif'; g.fillStyle = '#fff';
        g.fillText(text, x, y);
        x -= small ? 1.2 : 4;
        if (x < -g.measureText(text).width) { x = W; y = Math.random() * (H * 0.7) + H * 0.2; }
      });
    }
    return () => { alive = false; cancelAnimationFrame(raf); };
  };
})();
