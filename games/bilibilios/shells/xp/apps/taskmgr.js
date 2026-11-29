/* ===========================================================
   OSSim · Windows XP —— Windows 任务管理器（应用程序 / 进程 / 性能 / 联网 / 用户）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc } = OSSim.u;

  const SYS = [
    ['System Idle Process', 'SYSTEM', 0, 28], ['System', 'SYSTEM', 4, 236], ['smss.exe', 'SYSTEM', 520, 388], ['csrss.exe', 'SYSTEM', 584, 3612], ['winlogon.exe', 'SYSTEM', 608, 4980],
    ['services.exe', 'SYSTEM', 652, 3480], ['lsass.exe', 'SYSTEM', 664, 1324], ['svchost.exe', 'SYSTEM', 836, 4920], ['svchost.exe', 'NETWORK SERVICE', 904, 4256], ['svchost.exe', 'SYSTEM', 1000, 17320],
    ['svchost.exe', 'NETWORK SERVICE', 1068, 3088], ['svchost.exe', 'LOCAL SERVICE', 1124, 4396], ['spoolsv.exe', 'SYSTEM', 1384, 5408], ['alg.exe', 'LOCAL SERVICE', 1720, 3528],
    ['explorer.exe', '@', 1568, 21844], ['ctfmon.exe', '@', 1672, 3172], ['wscntfy.exe', '@', 1696, 2056]
  ];

  NS.apps.taskmgr = {
    id: 'taskmgr', name: 'Windows 任务管理器', icon: 'taskmgr', exe: 'taskmgr.exe', mem: 4, w: 412, h: 470, minW: 340, minH: 360, maximizable: true, single: true,
    render(body, api) {
      const S = api.S;
      let tab = 0, selApp = null, selPid = null, sortK = 0, sortD = 1, speed = 1000;
      const cpuHist = [], pfHist = [], netHist = [];
      let cpu = 3, kernel = 1;
      body.innerHTML = '<div class="tm-wrap"><div class="tm-tabs"></div></div><div class="xp-status tm-st"><div class="fx" style="width:96px"></div><div class="fx" style="width:110px"></div><div></div></div>';
      api.menubar([
        { label: '文件(&F)', items: [{ label: '新建任务(运行...)(&N)', action: () => api.open('run') }, '-', { label: '退出任务管理器(&X)', action: () => api.close() }] },
        { label: '选项(&O)', items: [{ label: '前端显示(&A)', checked: true }, { label: '最小化时隐藏(&M)', checked: false }, { label: '隐藏时最小化(&H)', checked: true }] },
        { label: '查看(&V)', items: () => [{ label: '立即刷新(&R)', key: 'F5', action: tick }, { label: '更新速度(&U)', sub: [['高(&H)', 500], ['正常(&N)', 1000], ['低(&L)', 4000], ['暂停(&P)', 0]].map(([l, v]) => ({ label: l, radio: speed === v, action: () => setSpeed(v) })) }, '-', { label: '选择列(&S)...', disabled: true }] },
        { label: '窗口(&W)', items: [{ label: '横向平铺(&H)', disabled: true }, { label: '纵向平铺(&V)', disabled: true }, { label: '最小化(&M)', disabled: !selApp, action: () => selApp && selApp.minimize() }, { label: '最大化(&X)', disabled: !selApp, action: () => selApp && selApp.maximize() }, { label: '层叠(&C)', disabled: true }, { label: '置前(&B)', disabled: !selApp, action: () => selApp && selApp.focus() }] },
        { label: '关机(&U)', items: [{ label: '待机(&S)', action: () => S.shutdownDialog() }, { label: '休眠(&H)', disabled: true }, { label: '关闭(&U)', action: () => S.powerOff('off') }, { label: '重新启动(&R)', action: () => S.powerOff('restart') }, { label: '注销 ' + S.settings.userName + '(&L)', action: () => S.logoff() }, { label: '切换用户(&W)', action: () => S.logoffDialog() }] },
        { label: '帮助(&H)', items: [{ label: '任务管理器帮助主题(&H)', action: () => S.launch('help') }, '-', { label: '关于任务管理器(&A)', action: () => api.about({ app: '任务管理器', icon: 'taskmgr' }) }] }
      ]);
      const tabsEl = q('.tm-tabs', body);
      const t = api.ui.tabs(tabsEl, ['应用程序', '进程', '性能', '联网', '用户'], (i, p) => { tab = i; build(p); });
      t.el.style.height = '100%';
      function procs() {
        const user = S.settings.userName;
        const list = SYS.map(([n, u, pid, mem]) => ({ name: n, user: u === '@' ? user : u, pid, mem, cpu: 0 }));
        NS.procList(S).forEach(p => list.push({ name: p.exe, user, pid: p.pid, mem: Math.round((p.mem || 3) * 1024 * (1 + (p.pid % 7) / 10)), cpu: 0, win: p.win }));
        list.push({ name: 'taskmgr.exe', user, pid: api.win.data.pid, mem: 4532, cpu: 0 });
        return list;
      }
      function build(p) {
        if (tab === 0) {
          p.innerHTML = '<div class="tm-list xp-sunken tm-apps"><div class="tm-hd"><span style="flex:1">任务</span><span style="width:80px">状态</span></div><div class="tm-rows"></div></div><div class="tm-btns"><button class="xp-btn" data-end>结束任务(<u>E</u>)</button><button class="xp-btn" data-sw>切换至(<u>S</u>)</button><button class="xp-btn" data-new>新任务(<u>N</u>)...</button></div>';
          q('[data-end]', p).addEventListener('click', () => { if (selApp) { selApp.close(); selApp = null; setTimeout(tick, 50); } });
          q('[data-sw]', p).addEventListener('click', () => { if (selApp) { if (selApp.state === 'min') selApp.restore(); selApp.focus(); } });
          q('[data-new]', p).addEventListener('click', () => api.open('run'));
          q('.tm-rows', p).addEventListener('click', e => { const r = e.target.closest('.tm-r'); if (!r) return; selApp = S.wm.byId(r.getAttribute('data-w')); paintApps(); });
          q('.tm-rows', p).addEventListener('dblclick', e => { const r = e.target.closest('.tm-r'); if (!r) return; const w = S.wm.byId(r.getAttribute('data-w')); if (w) { if (w.state === 'min') w.restore(); w.focus(); } });
          paintApps();
        } else if (tab === 1) {
          p.innerHTML = '<div class="tm-list xp-sunken tm-procs"><div class="tm-hd">' + ['映像名称', '用户名', 'CPU', '内存使用'].map((c, i) => '<span data-k="' + i + '" class="c' + i + '">' + c + '</span>').join('') + '</div><div class="tm-rows"></div></div>' +
            '<div class="tm-btns"><label style="margin-right:auto"><input type="checkbox" checked>显示所有用户的进程(<u>S</u>)</label><button class="xp-btn" data-kill>结束进程(<u>E</u>)</button></div>';
          q('.tm-hd', p).addEventListener('click', e => { const c = e.target.closest('[data-k]'); if (!c) return; const k = +c.getAttribute('data-k'); if (sortK === k) sortD = -sortD; else { sortK = k; sortD = 1; } paintProcs(); });
          q('.tm-rows', p).addEventListener('click', e => { const r = e.target.closest('.tm-r'); if (!r) return; selPid = +r.getAttribute('data-p'); paintProcs(); });
          q('[data-kill]', p).addEventListener('click', killSel);
          paintProcs();
        } else if (tab === 2) {
          p.innerHTML = '<div class="tm-perf"><fieldset class="m"><legend>CPU 使用</legend><canvas class="mcpu"></canvas></fieldset><fieldset class="g"><legend>CPU 使用记录</legend><canvas class="gcpu"></canvas></fieldset>' +
            '<fieldset class="m"><legend>PF 使用</legend><canvas class="mpf"></canvas></fieldset><fieldset class="g"><legend>页面文件使用记录</legend><canvas class="gpf"></canvas></fieldset></div>' +
            '<div class="tm-nums"><fieldset><legend>总数</legend><div><span>句柄数</span><b class="n-h"></b></div><div><span>线程数</span><b class="n-t"></b></div><div><span>进程数</span><b class="n-p"></b></div></fieldset>' +
            '<fieldset><legend>物理内存 (K)</legend><div><span>总数</span><b>523760</b></div><div><span>可用数</span><b class="n-a"></b></div><div><span>系统缓存</span><b>186452</b></div></fieldset>' +
            '<fieldset><legend>认可用量 (K)</legend><div><span>总数</span><b class="n-c"></b></div><div><span>限制</span><b>1276032</b></div><div><span>峰值</span><b>214508</b></div></fieldset>' +
            '<fieldset><legend>核心内存 (K)</legend><div><span>总数</span><b>38916</b></div><div><span>分页数</span><b>29440</b></div><div><span>未分页</span><b>9476</b></div></fieldset></div>';
          paintPerf();
        } else if (tab === 3) {
          p.innerHTML = '<fieldset class="tm-net"><legend>本地连接</legend><canvas class="gnet"></canvas><div class="tm-netl">0 %</div></fieldset><div class="tm-list xp-sunken" style="height:90px"><div class="tm-hd"><span style="width:90px">适配器名称</span><span style="width:80px">网络使用</span><span style="width:70px">链接速度</span><span>状态</span></div><div class="tm-r"><span style="width:90px">本地连接</span><span style="width:80px" class="nu">0 %</span><span style="width:70px">100 Mbps</span><span>已连接上</span></div></div>';
          paintNet();
        } else {
          p.innerHTML = '<div class="tm-list xp-sunken" style="flex:1"><div class="tm-hd"><span style="width:110px">用户</span><span style="width:40px">ID</span><span style="width:60px">状态</span><span style="width:90px">客户端名</span><span>会话</span></div><div class="tm-r sel">' + NS.ico('user', 16) + '<span style="width:92px">' + esc(S.settings.userName) + '</span><span style="width:40px">0</span><span style="width:60px">活动</span><span style="width:90px"></span><span>Console</span></div></div>' +
            '<div class="tm-btns"><button class="xp-btn" disabled>断开(<u>I</u>)</button><button class="xp-btn" data-lo>注销(<u>L</u>)</button><button class="xp-btn" disabled>发送消息(<u>M</u>)...</button></div>';
          q('[data-lo]', p).addEventListener('click', () => S.logoff());
        }
        status();
      }
      async function killSel() {
        const pr = procs().find(x => x.pid === selPid); if (!pr) return;
        const r = await api.msgbox({ title: '任务管理器警告', icon: 'warning', text: '警告: 终止进程会导致不希望发生的结果，\n包括数据丢失和系统不稳定。在被终止前，\n进程将没有机会保存其状态和数据。确实\n想终止该进程吗?', buttons: ['是(&Y)', '否(&N)'], def: 1 });
        if (r !== 0) return;
        if (pr.win) { pr.win.close(true); selPid = null; setTimeout(tick, 50); return; }
        if (pr.name === 'taskmgr.exe') { api.close(); return; }
        if (pr.name === 'explorer.exe') { S.taskbarEl.style.visibility = 'hidden'; S.iconsEl.style.visibility = 'hidden'; setTimeout(() => { S.taskbarEl.style.visibility = ''; S.iconsEl.style.visibility = ''; }, 2500); return; }
        api.msgbox({ title: '无法完成操作', icon: 'error', text: '无法完成操作。\n\n拒绝访问。' });
      }
      function paintApps() {
        const rows = q('.tm-apps .tm-rows', body); if (!rows) return;
        const wins = S.wm.list().filter(w => !w.data.noTask);
        if (selApp && !wins.includes(selApp)) selApp = null;
        rows.innerHTML = wins.map(w => '<div class="tm-r' + (w === selApp ? ' sel' : '') + '" data-w="' + w.id + '">' + (w.icon || '') + '<span style="flex:1" class="tt">' + esc(w.title) + '</span><span style="width:80px">正在运行</span></div>').join('');
      }
      function paintProcs() {
        const rows = q('.tm-procs .tm-rows', body); if (!rows) return;
        const list = procs();
        const tot = list.length;
        list.forEach(p => { p.cpu = p.name === 'System Idle Process' ? Math.max(0, 99 - Math.round(cpu)) : 0; });
        if (cpu > 1) { const busy = list.filter(p => p.win || p.name === 'taskmgr.exe' || p.name === 'explorer.exe'); let left = Math.round(cpu); busy.forEach((p, i) => { const c = i === busy.length - 1 ? left : Math.min(left, Math.round(Math.random() * left)); p.cpu = c; left -= c; }); }
        const key = [p => p.name.toLowerCase(), p => p.user, p => p.cpu, p => p.mem][sortK];
        list.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * sortD; });
        rows.innerHTML = list.map(p => '<div class="tm-r' + (p.pid === selPid ? ' sel' : '') + '" data-p="' + p.pid + '"><span class="c0">' + esc(p.name) + '</span><span class="c1">' + esc(p.user) + '</span><span class="c2">' + String(p.cpu).padStart(2, '0') + '</span><span class="c3">' + p.mem.toLocaleString('en-US') + ' K</span></div>').join('');
        qa('.tm-procs .tm-hd span', body).forEach(s => s.classList.toggle('srt', +s.getAttribute('data-k') === sortK));
        void tot;
      }
      function meter(cv, val, text) {
        const W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight, g = cv.getContext('2d');
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        const bw = 32, bx = (W - bw) / 2, rows = Math.floor((H - 22) / 3), lit = Math.round(rows * val);
        for (let r = 0; r < rows; r++) {
          const y = H - 20 - r * 3;
          g.fillStyle = r < lit ? '#00ff00' : '#007f00';
          g.fillRect(bx, y, bw / 2 - 1, 2); g.fillRect(bx + bw / 2, y, bw / 2 - 1, 2);
        }
        g.fillStyle = '#00ff00'; g.font = '11px Tahoma, sans-serif'; g.textAlign = 'center'; g.fillText(text, W / 2, H - 4);
      }
      function graph(cv, data, color, data2, color2) {
        const W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight, g = cv.getContext('2d');
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        g.strokeStyle = '#008040'; g.lineWidth = 1;
        const off = (cpuHist.length * 3) % 12;
        for (let x = W - off; x > 0; x -= 12) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, H); g.stroke(); }
        for (let y = 0; y < H; y += 12) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
        const line = (arr, col) => { g.strokeStyle = col; g.beginPath(); arr.forEach((v, i) => { const x = W - (arr.length - 1 - i) * 3, y = H - 1 - v * (H - 2); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
        if (data2) line(data2, color2);
        line(data, color);
      }
      function paintPerf() {
        const p = q('.tm-perf', body); if (!p) return;
        meter(q('.mcpu', p), cpu / 100, Math.round(cpu) + ' %');
        const pf = 160 + S.wm.list().length * 6;
        meter(q('.mpf', p), pf / 1246, pf + ' MB');
        graph(q('.gcpu', p), cpuHist.map(v => v / 100), '#00ff00', cpuHist.map((v, i) => (v * 0.3 + (i % 3)) / 100), '#ff0000');
        graph(q('.gpf', p), pfHist.map(v => v / 1246), '#ffff00');
        const n = procs().length;
        q('.n-h', body).textContent = 6800 + n * 120; q('.n-t', body).textContent = 300 + n * 12; q('.n-p', body).textContent = n;
        q('.n-a', body).textContent = 523760 - 200000 - n * 3000; q('.n-c', body).textContent = pf * 1024;
      }
      function paintNet() {
        const cv = q('.gnet', body); if (!cv) return;
        graph(cv, netHist.map(v => v / 100), '#00ff00');
        q('.tm-netl', body).textContent = (netHist[netHist.length - 1] || 0).toFixed(2) + ' %';
        q('.nu', body).textContent = (netHist[netHist.length - 1] || 0).toFixed(2) + ' %';
      }
      function status() {
        const st = qa('.tm-st > div', body);
        st[0].textContent = '进程数: ' + procs().length; st[1].textContent = 'CPU 使用: ' + Math.round(cpu) + '%';
        st[2].textContent = '提交更改: ' + (160 + S.wm.list().length * 6) + 'M / 1246M';
      }
      function tick() {
        const n = S.wm.list().length;
        cpu = Math.max(0, Math.min(100, cpu * 0.6 + (1 + Math.random() * 4 + n * 0.6) * 0.4 + (Math.random() < 0.08 ? Math.random() * 25 : 0)));
        kernel = cpu * 0.3;
        cpuHist.push(cpu); if (cpuHist.length > 200) cpuHist.shift();
        pfHist.push(160 + n * 6); if (pfHist.length > 200) pfHist.shift();
        netHist.push(Math.random() < 0.15 ? Math.random() * 3 : Math.random() * 0.2); if (netHist.length > 200) netHist.shift();
        if (tab === 0) paintApps(); else if (tab === 1) paintProcs(); else if (tab === 2) paintPerf(); else if (tab === 3) paintNet();
        status();
      }
      let timer = null;
      function setSpeed(v) { speed = v; clearInterval(timer); if (v) timer = setInterval(tick, v); }
      api.cleanup(() => clearInterval(timer));
      for (let i = 0; i < 40; i++) { cpuHist.push(2 + Math.random() * 5); pfHist.push(160); netHist.push(0); }
      setSpeed(1000);
      const off = S.wm.on('open', () => setTimeout(tick, 30)), off2 = S.wm.on('close', () => setTimeout(tick, 30)), off3 = S.wm.on('title', () => { if (tab === 0) paintApps(); });
      api.cleanup(off); api.cleanup(off2); api.cleanup(off3);
      api.win.data.reuse = a => { if (a.tab != null) t.sel(a.tab); };
      tick();
    }
  };
})();
