/* ===========================================================
   Win7 · Windows 任务管理器（应用程序 / 进程 / 服务 / 性能 / 联网 / 用户）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;

  const SYSPROCS = [['csrss.exe', 'SYSTEM', 1.8, 'Client Server Runtime Process'], ['dwm.exe', '用户', 22.4, '桌面窗口管理器'], ['explorer.exe', '用户', 31.2, 'Windows 资源管理器'],
    ['lsass.exe', 'SYSTEM', 3.1, 'Local Security Authority Process'], ['SearchIndexer.exe', 'SYSTEM', 12.6, 'Microsoft Windows Search 索引器'], ['services.exe', 'SYSTEM', 4.2, '服务和控制器应用程序'],
    ['smss.exe', 'SYSTEM', 0.3, 'Windows 会话管理器'], ['spoolsv.exe', 'SYSTEM', 5.0, '后台处理程序子系统应用'], ['svchost.exe', 'SYSTEM', 14.1, 'Windows 服务主进程'], ['svchost.exe', 'NETWORK SERVICE', 6.6, 'Windows 服务主进程'],
    ['svchost.exe', 'LOCAL SERVICE', 9.8, 'Windows 服务主进程'], ['System', 'SYSTEM', 0.1, 'NT Kernel & System'], ['System Idle Process', 'SYSTEM', 0.02, '处理器空闲时间百分比'], ['taskhost.exe', '用户', 4.9, 'Windows 任务的主机进程'],
    ['taskmgr.exe', '用户', 3.6, 'Windows 任务管理器'], ['wininit.exe', 'SYSTEM', 1.2, 'Windows 启动应用程序'], ['winlogon.exe', 'SYSTEM', 2.4, 'Windows 登录应用程序'], ['ctfmon.exe', '用户', 2.9, 'CTF 加载程序']];
  const SERVICES = [['AudioSrv', 868, 'Windows Audio', '正在运行', 'LocalServiceNetworkRestricted'], ['BITS', '', 'Background Intelligent Transfer Service', '已停止', 'netsvcs'], ['Dhcp', 868, 'DHCP Client', '正在运行', 'LocalServiceNetworkRestricted'],
    ['Dnscache', 1124, 'DNS Client', '正在运行', 'NetworkService'], ['EventLog', 868, 'Windows Event Log', '正在运行', 'LocalServiceNetworkRestricted'], ['MpsSvc', 1220, 'Windows Firewall', '正在运行', 'LocalServiceNoNetwork'],
    ['Spooler', 1360, 'Print Spooler', '正在运行', ''], ['Themes', 952, 'Themes', '正在运行', 'netsvcs'], ['UxSms', 744, 'Desktop Window Manager Session Manager', '正在运行', 'LocalSystemNetworkRestricted'],
    ['WSearch', 2340, 'Windows Search', '正在运行', ''], ['wuauserv', 952, 'Windows Update', '正在运行', 'netsvcs'], ['WinDefend', '', 'Windows Defender', '已停止', 'secsvcs']];

  function render(body, api) {
    const { sys, win } = api;
    let tab = api.args.tab || 0, sel = null;
    const hist = { cpu: [], mem: [], net: [] };
    body.innerHTML = '<div class="tm w7ui"><div class="tm-mb"></div><div class="tm-tabs">' + ['应用程序', '进程', '服务', '性能', '联网', '用户'].map((t, i) => '<span class="tm-tab" data-i="' + i + '">' + t + '</span>').join('') + '</div>' +
      '<div class="tm-page"></div><div class="tm-sb"><span class="s1"></span><span class="s2"></span><span class="s3"></span></div></div>';
    const q = s => body.querySelector(s);
    const page = q('.tm-page');
    const memPct = () => 28 + Math.min(40, sys.wm.list().length * 2.5) + (sys.cpu % 3);

    function listView(cols, rows, cls) {
      return '<div class="tm-lv ' + (cls || '') + '"><div class="tm-lh">' + cols.map(c => '<span style="width:' + c[1] + 'px">' + c[0] + '</span>').join('') + '</div><div class="tm-lb">' +
        rows.map(r => '<div class="tm-lr' + (sel != null && String(sel) === String(r.key) ? ' sel' : '') + '" data-k="' + esc(r.key) + '">' + r.cells.map((c, i) => '<span style="width:' + cols[i][1] + 'px">' + c + '</span>').join('') + '</div>').join('') + '</div></div>';
    }
    function draw() {
      body.querySelectorAll('.tm-tab').forEach(t => t.classList.toggle('on', +t.getAttribute('data-i') === tab));
      const procs = NS.procs(sys);
      if (tab === 0) {
        const rows = sys.wm.list().filter(w => !w.opts.noTask && w.app && w.app[0] !== '_').map(w => ({ key: w.id, cells: [(w.icon || '') + '<span class="tm-t">' + esc(w.title) + '</span>', '正在运行'] }));
        page.innerHTML = listView([['任务', 270], ['状态', 90]], rows, 'apps') + '<div class="tm-btns"><button class="b-end">结束任务(E)</button><button class="b-sw">切换至(S)</button><button class="b-new">新任务(N)...</button></div>';
      } else if (tab === 1) {
        const all = SYSPROCS.map((p, i) => ({ name: p[0], user: p[1] === '用户' ? sys.user().name : p[1], mem: p[2], desc: p[3], pid: 100 + i * 64, sys: true }))
          .concat(procs.map(p => ({ name: p.name + '.exe', user: sys.user().name, mem: p.mem, desc: p.desc, pid: p.pid })));
        all.sort((a, b) => a.name.localeCompare(b.name));
        const rows = all.map(p => ({ key: p.pid, cells: [esc(p.name), esc(p.user), String(p.name === 'System Idle Process' ? 100 - sys.cpu : (p.sys ? (Math.random() < 0.15 ? 1 : 0) : Math.round(Math.random() * sys.cpu / 3))).padStart(2, '0'), Math.round(p.mem * 1024).toLocaleString('en-US') + ' K', esc(p.desc || '')] }));
        page.innerHTML = listView([['映像名称', 130], ['用户名', 80], ['CPU', 36], ['内存(专用...', 84], ['描述', 170]], rows, 'procs') +
          '<div class="tm-btns"><span class="field-row" style="margin-right:auto"><input type="checkbox" id="tmall' + win.id + '" checked><label for="tmall' + win.id + '">显示所有用户的进程(S)</label></span><button class="b-kill">结束进程(E)</button></div>';
      } else if (tab === 2) {
        page.innerHTML = listView([['名称', 90], ['PID', 44], ['描述', 190], ['状态', 64], ['工作组', 150]], SERVICES.map(s => ({ key: s[0], cells: s.map(String).map(esc) })), 'svc') + '<div class="tm-btns"><button>服务(S)...</button></div>';
      } else if (tab === 3) {
        page.innerHTML = '<div class="tm-perf"><fieldset class="tm-g"><legend>CPU 使用率</legend><div class="tm-meter"><canvas class="m-cpu" width="70" height="88"></canvas></div></fieldset>' +
          '<fieldset class="tm-g wide"><legend>CPU 使用记录</legend><canvas class="g-cpu" width="300" height="88"></canvas></fieldset>' +
          '<fieldset class="tm-g"><legend>内存</legend><div class="tm-meter"><canvas class="m-mem" width="70" height="88"></canvas></div></fieldset>' +
          '<fieldset class="tm-g wide"><legend>物理内存使用记录</legend><canvas class="g-mem" width="300" height="88"></canvas></fieldset></div>' +
          '<div class="tm-stats"><fieldset><legend>物理内存(MB)</legend><div class="kv"><span>总数</span><b>8183</b><span>已缓存</span><b class="v-cache"></b><span>可用</span><b class="v-av"></b><span>空闲</span><b class="v-free"></b></div></fieldset>' +
          '<fieldset><legend>系统</legend><div class="kv"><span>句柄数</span><b class="v-h"></b><span>线程数</span><b class="v-t"></b><span>进程数</span><b class="v-p"></b><span>开机时间</span><b class="v-up"></b><span>提交(MB)</span><b class="v-c"></b></div></fieldset>' +
          '<fieldset><legend>内核内存(MB)</legend><div class="kv"><span>分页数</span><b>214</b><span>未分页</span><b>67</b></div></fieldset></div><div class="tm-btns"></div>';
        perf();
      } else if (tab === 4) {
        page.innerHTML = '<fieldset class="tm-g net"><legend>无线网络连接</legend><canvas class="g-net" width="560" height="150"></canvas></fieldset>' +
          listView([['适配器名称', 150], ['网络使用率', 80], ['链接速度', 80], ['状态', 80]], [{ key: 'n', cells: ['无线网络连接', '0.' + (sys.cpu % 9) + ' %', '72 Mbps', '已连接'] }], 'net');
        perf();
      } else {
        page.innerHTML = listView([['用户', 150], ['标识', 40], ['状态', 80], ['客户端名', 100], ['会话', 80]], [{ key: 'u', cells: [NS.icon('cp-users', 16) + esc(sys.user().name), '1', '活动', '', 'Console'] }], 'users') + '<div class="tm-btns"><button disabled>断开(D)</button><button>注销(L)</button><button disabled>发送消息(M)...</button></div>';
      }
      const pCount = SYSPROCS.length + procs.length;
      q('.s1').textContent = '进程数: ' + pCount; q('.s2').textContent = 'CPU 使用率: ' + sys.cpu + '%'; q('.s3').textContent = '物理内存: ' + Math.round(memPct()) + '%';
    }
    function grid(g, w, hh, data, color, off) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, hh);
      g.strokeStyle = '#008040'; g.lineWidth = 1;
      const step = 12, o = (off || 0) % step;
      for (let x = w - o; x > 0; x -= step) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, hh); g.stroke(); }
      for (let y = 0; y < hh; y += step) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
      g.strokeStyle = color; g.lineWidth = 1.2; g.beginPath();
      data.forEach((v, i) => { const x = w - (data.length - 1 - i) * 3, y = hh - 1 - v / 100 * (hh - 2); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke();
    }
    function meter(g, pct, label) {
      const w = 70, hh = 88; g.fillStyle = '#000'; g.fillRect(0, 0, w, hh);
      const bars = 18, on = Math.round(pct / 100 * bars);
      for (let i = 0; i < bars; i++) {
        const y = hh - 18 - i * 3.7;
        g.fillStyle = i < on ? '#00ff00' : '#004000';
        g.fillRect(14, y, 18, 2.4); g.fillRect(36, y, 18, 2.4);
      }
      g.fillStyle = '#00ff00'; g.font = '11px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText(label, w / 2, hh - 4);
    }
    let tickN = 0;
    function perf() {
      const c = s => { const e = page.querySelector(s); return e && e.getContext('2d'); };
      const m = memPct();
      if (c('.m-cpu')) meter(c('.m-cpu'), sys.cpu, sys.cpu + ' %');
      if (c('.m-mem')) meter(c('.m-mem'), m, (m * 81.83 / 1000).toFixed(2) + ' GB');
      if (c('.g-cpu')) grid(c('.g-cpu'), 300, 88, hist.cpu, '#00ff00', tickN * 3);
      if (c('.g-mem')) grid(c('.g-mem'), 300, 88, hist.mem, '#ffff00', tickN * 3);
      if (c('.g-net')) grid(c('.g-net'), 560, 150, hist.net, '#ffff00', tickN * 3);
      const set = (s, v) => { const e = page.querySelector(s); if (e) e.textContent = v; };
      set('.v-cache', 2410 + (tickN % 7)); set('.v-av', Math.round(8183 * (1 - m / 100))); set('.v-free', Math.round(8183 * (1 - m / 100) * 0.4));
      set('.v-h', 18342 + sys.wm.list().length * 120); set('.v-t', 742 + sys.wm.list().length * 9); set('.v-p', SYSPROCS.length + NS.procs(sys).length);
      const up = Math.floor((Date.now() - sys.bootTime) / 1000);
      set('.v-up', Math.floor(up / 86400) + ':' + String(Math.floor(up / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(up / 60) % 60).padStart(2, '0') + ':' + String(up % 60).padStart(2, '0'));
      set('.v-c', Math.round(2380 + m * 12) + ' / 16364');
    }
    api.on('tick', cpu => {
      tickN++;
      hist.cpu.push(cpu); hist.mem.push(memPct()); hist.net.push(Math.random() < 0.2 ? Math.random() * 12 : Math.random() * 2);
      ['cpu', 'mem', 'net'].forEach(k => { if (hist[k].length > 200) hist[k].shift(); });
      if (tab === 3 || tab === 4) perf();
      else if (tab === 1 && tickN % 2 === 0) { const st = page.querySelector('.tm-lb') && page.querySelector('.tm-lb').scrollTop; draw(); const lb = page.querySelector('.tm-lb'); if (lb) lb.scrollTop = st; }
      q('.s2').textContent = 'CPU 使用率: ' + sys.cpu + '%'; q('.s3').textContent = '物理内存: ' + Math.round(memPct()) + '%';
    });
    ['open', 'close', 'title'].forEach(t => api.cleanup(sys.wm.on(t, w => { if (tab === 0 && w !== win) setTimeout(draw, 0); })));
    body.addEventListener('click', e => {
      const t = e.target.closest('.tm-tab'); if (t) { tab = +t.getAttribute('data-i'); sel = null; draw(); return; }
      const r = e.target.closest('.tm-lr'); if (r) { sel = r.getAttribute('data-k'); page.querySelectorAll('.tm-lr').forEach(x => x.classList.toggle('sel', x === r)); return; }
      const b = e.target.closest('button'); if (!b || !page.contains(b)) return;
      if (b.classList.contains('b-new')) sys.launch('run');
      if (sel == null) return;
      if (b.classList.contains('b-end')) { const w = sys.wm.byId(sel); if (w) w.close(); sel = null; }
      if (b.classList.contains('b-sw')) { const w = sys.wm.byId(sel); if (w) { if (w.state === 'min') w.restore(); w.focus(); } }
      if (b.classList.contains('b-kill')) {
        const p = NS.procs(sys).find(x => String(x.pid) === String(sel));
        if (!p) { api.msg({ icon: 'warn', title: '无法完成操作', text: '无法完成操作。\n\n拒绝访问。' }); return; }
        api.msg({ title: 'Windows 任务管理器', icon: 'warn', inst: '是否要结束“' + p.name + '.exe”?', text: '如果某个打开的程序与此进程关联，则该程序将关闭并且将丢失所有未保存的数据。', buttons: ['结束进程', '取消'] })
          .then(r2 => { if (r2 === '结束进程') { p.win.close(true); sel = null; draw(); } });
      }
    });
    body.addEventListener('dblclick', e => { const r = e.target.closest('.tm-lr'); if (r && tab === 0) { const w = sys.wm.byId(r.getAttribute('data-k')); if (w) { if (w.state === 'min') w.restore(); w.focus(); } } });
    let onTop = false;
    api.menubar([
      { label: '文件(F)', items: () => [{ label: '新建任务(运行...)', action: () => sys.launch('run') }, '-', { label: '退出任务管理器(X)', action: () => win.close() }] },
      { label: '选项(O)', items: () => [{ label: '前端显示(A)', checked: onTop, action: () => { onTop = !onTop; win.el.style.zIndex = onTop ? '99999' : ''; } }, { label: '使用时最小化(M)', checked: true }, { label: '最小化时隐藏(H)' }] },
      { label: '查看(V)', items: () => [{ label: '立即刷新(R)', key: 'F5', action: draw }, { label: '更新速度(U)', sub: [{ label: '高(H)' }, { label: '正常(N)', radio: true, checked: true }, { label: '低(L)' }, { label: '暂停(P)' }] }] },
      { label: '窗口(W)', items: () => [{ label: '层叠(C)' }, { label: '横向平铺(H)' }, { label: '纵向平铺(V)' }, { label: '最小化(M)', action: () => win.minimize() }] },
      { label: '帮助(H)', items: () => [{ label: '任务管理器帮助主题(H)', action: () => sys.launch('help') }, '-', { label: '关于任务管理器(A)', action: () => sys.launch('winver', { app: '任务管理器', owner: win }) }] }
    ], q('.tm-mb'));
    for (let i = 0; i < 60; i++) { hist.cpu.push(2 + Math.random() * 5); hist.mem.push(memPct()); hist.net.push(Math.random()); }
    draw();
  }

  NS.defineApp({ id: 'taskmgr', name: 'Windows 任务管理器', icon: 'taskmgr', exe: 'taskmgr', menu: '附件/系统工具', keywords: 'taskmgr 任务管理器 进程', single: true, w: 430, h: 540, minW: 380, minH: 420, render });
})();
