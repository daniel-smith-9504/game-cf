/* OSSim · Ubuntu —— 系统监视器（GNOME System Monitor 46）：进程（可结束）/ 资源（实时曲线）/ 文件系统 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const CPU_COLORS = ['#e01b24', '#ff7800', '#2ec27e', '#3584e4'];

  NS.defineApp({
    id: 'system-monitor', name: '系统监视器', icon: 'system-monitor', desc: '查看当前进程并监视系统状态', keywords: ['task', 'manager', 'process', 'top', 'monitor', '任务管理器', '进程', 'xitong'],
    w: 900, h: 620, minW: 560, minH: 380, single: true, winCls: 'ub-sm-win',
    render(body, api) {
      const S = api.S;
      let tab = 'proc', sortK = 'cpu', sortD = -1, sel = null, filter = '';
      const hist = { cpu: [[], [], [], []], mem: [], swap: [], rx: [], tx: [] };
      const N = 60;
      for (let i = 0; i < N; i++) { hist.cpu.forEach((a, k) => a.push(8 + Math.random() * 10 + k * 2)); hist.mem.push(38 + Math.random()); hist.swap.push(0); hist.rx.push(Math.random() * 20); hist.tx.push(Math.random() * 6); }
      const procExtra = {};
      api.hb.center.innerHTML = '<div class="ub-viewswitch"><button data-tab="proc">' + ui.ic('view-list') + '进程</button><button data-tab="res">' + ui.ic('system-monitor-app') + '资源</button><button data-tab="fs">' + ui.ic('drive-harddisk') + '文件系统</button></div>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="search" title="搜索">' + ui.ic('edit-find') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-sm-search"><div class="ub-search-entry">' + ui.ic('edit-find') + '<input placeholder="搜索进程"></div></div><div class="ub-sm-body"></div><div class="ub-sm-bar"><span class="info"></span><span class="flex"></span><button class="ub-btn destructive-flat" data-a="end" disabled>结束进程</button></div>';
      const main = q('.ub-sm-body', body), bar = q('.ub-sm-bar', body), sIn = q('.ub-sm-search input', body);

      function procs() {
        return NS.processList(S).map(p => {
          const ex = procExtra[p.pid] || (procExtra[p.pid] = { mem: Math.round((p.mem || .2) * 80 + Math.random() * 30), rd: Math.round(Math.random() * 300) / 10, wr: Math.round(Math.random() * 90) / 10, nice: 0 });
          const cpu = Math.max(0, (p.cpu || 0) + (p.cpu ? (Math.random() - .5) * p.cpu : Math.random() < .1 ? Math.random() : 0));
          return Object.assign({}, p, { cpuNow: cpu, memMB: ex.mem + (p.name === 'gnome-shell' ? 260 : p.name === 'firefox' ? 420 : 0), rd: ex.rd, wr: ex.wr, nice: ex.nice });
        });
      }
      function paintProc() {
        const cols = [['name', '进程名'], ['user', '用户'], ['cpu', '% CPU'], ['pid', 'ID'], ['mem', '内存'], ['rd', '磁盘读取总计'], ['wr', '磁盘写入总计'], ['nice', '优先级']];
        let list = procs();
        if (filter) list = list.filter(p => (p.name + ' ' + p.pid + ' ' + p.user).toLowerCase().indexOf(filter.toLowerCase()) >= 0);
        const val = (p, k) => k === 'cpu' ? p.cpuNow : k === 'mem' ? p.memMB : p[k];
        list.sort((a, b) => { const x = val(a, sortK), y = val(b, sortK); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sortD; });
        const st = q('.ub-sm-table', main) ? q('.ub-sm-table', main).scrollTop : 0;
        main.innerHTML = '<div class="ub-sm-table"><table><thead><tr>' + cols.map(c => '<th data-k="' + c[0] + '" class="' + (sortK === c[0] ? 'on' : '') + '">' + c[1] + (sortK === c[0] ? ui.ic(sortD < 0 ? 'pan-down' : 'pan-up') : '') + '</th>').join('') + '</tr></thead><tbody>' +
          list.map(p => '<tr data-pid="' + p.pid + '" class="' + (sel === p.pid ? 'sel' : '') + '"><td class="n">' + ui.ic(p.win ? 'application-exit' : 'emblem-system', 'pi') + esc(p.name) + '</td><td>' + esc(p.user) + '</td><td class="r">' + p.cpuNow.toFixed(1) + '</td><td class="r">' + p.pid + '</td><td class="r">' + (p.memMB > 1024 ? (p.memMB / 1024).toFixed(1) + ' GB' : p.memMB.toFixed(1) + ' MB') + '</td><td class="r">' + p.rd.toFixed(1) + ' MB</td><td class="r">' + p.wr.toFixed(1) + ' MB</td><td>' + (p.nice ? (p.nice < 0 ? '高' : '低') : '普通') + '</td></tr>').join('') + '</tbody></table></div>';
        q('.ub-sm-table', main).scrollTop = st;
        const cur = list.find(p => p.pid === sel);
        q('[data-a="end"]', bar).disabled = !cur;
        q('.info', bar).textContent = cur ? '已选择“' + cur.name + '”（ID ' + cur.pid + '）' : '共 ' + list.length + ' 个进程';
      }
      function graph(cv, series, colors, max, fill) {
        const r = cv.getBoundingClientRect(), sc = OSSim.screen.scale, dpr = window.devicePixelRatio || 1;
        const W = Math.max(10, r.width / sc), H = Math.max(10, r.height / sc);
        if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, W, H);
        const dark = S.set.dark;
        c.strokeStyle = dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'; c.lineWidth = 1;
        for (let i = 0; i <= 4; i++) { const y = Math.round(i * (H - 1) / 4) + .5; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        for (let i = 0; i <= 6; i++) { const x = Math.round(i * (W - 1) / 6) + .5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
        series.forEach((s, k) => {
          c.beginPath();
          s.forEach((v, i) => { const x = i / (N - 1) * W, y = H - Math.min(1, v / max) * (H - 2) - 1; i ? c.lineTo(x, y) : c.moveTo(x, y); });
          c.strokeStyle = colors[k]; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
          if (fill) { c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = colors[k] + '33'; c.fill(); }
        });
      }
      function paintRes(first) {
        if (first) {
          const axis = '<div class="xa"><span>60 秒</span><span>50</span><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div>';
          main.innerHTML = '<div class="ub-sm-res">' +
            '<div class="sec"><div class="h">CPU</div><div class="gw"><div class="ya"><span>100%</span><span>50%</span><span>0%</span></div><canvas data-g="cpu"></canvas></div>' + axis + '<div class="leg" data-l="cpu"></div></div>' +
            '<div class="sec"><div class="h">内存和交换空间</div><div class="gw"><div class="ya"><span>100%</span><span>50%</span><span>0%</span></div><canvas data-g="mem"></canvas></div>' + axis + '<div class="leg" data-l="mem"></div></div>' +
            '<div class="sec"><div class="h">网络</div><div class="gw"><div class="ya"><span>64 KiB/s</span><span>32 KiB/s</span><span>0</span></div><canvas data-g="net"></canvas></div>' + axis + '<div class="leg" data-l="net"></div></div></div>';
        }
        graph(q('[data-g="cpu"]', main), hist.cpu, CPU_COLORS, 100);
        graph(q('[data-g="mem"]', main), [hist.mem, hist.swap], ['#9141ac', '#2ec27e'], 100, true);
        graph(q('[data-g="net"]', main), [hist.rx, hist.tx], ['#1c71d8', '#e01b24'], 64, true);
        q('[data-l="cpu"]', main).innerHTML = hist.cpu.map((a, k) => '<span class="it"><i style="background:' + CPU_COLORS[k] + '"></i>CPU' + (k + 1) + '　' + a[N - 1].toFixed(1) + '%</span>').join('');
        const m = hist.mem[N - 1];
        q('[data-l="mem"]', main).innerHTML = '<span class="it big"><i style="background:#9141ac"></i><b>内存</b>　' + (m * 7.7 / 100).toFixed(1) + ' GB（' + m.toFixed(1) + '%），共 7.7 GB<small>缓存 2.2 GB</small></span><span class="it big"><i style="background:#2ec27e"></i><b>交换空间</b>　0 字节（0.0%），共 2.0 GB</span>';
        q('[data-l="net"]', main).innerHTML = '<span class="it big"><i style="background:#1c71d8"></i><b>接收</b>　' + hist.rx[N - 1].toFixed(1) + ' KiB/s<small>总计已接收 1.2 GB</small></span><span class="it big"><i style="background:#e01b24"></i><b>发送</b>　' + hist.tx[N - 1].toFixed(1) + ' KiB/s<small>总计已发送 86.4 MB</small></span>';
      }
      function paintFs() {
        const used = 18.6e9 + S.fs.usage('/');
        const rows = [['/dev/sda2', '/', 'ext4', 64e9, used], ['/dev/sda1', '/boot/efi', 'vfat', 1.1e9, 6.3e6]];
        main.innerHTML = '<div class="ub-sm-table"><table><thead><tr><th>设备</th><th>目录</th><th>类型</th><th>总计</th><th>可用</th><th>已用</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td class="n">' + ui.ic('drive-harddisk', 'pi') + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td class="r">' + ui.fmtSize(r[3]) + '</td><td class="r">' + ui.fmtSize(r[3] - r[4]) + '</td><td class="u"><span>' + ui.fmtSize(r[4]) + '</span><div class="ub-progress" style="--p:' + (r[4] / r[3]).toFixed(3) + '"><i></i></div><span class="pc">' + Math.round(r[4] / r[3] * 100) + '%</span></td></tr>').join('') + '</tbody></table></div>';
      }
      function setTab(t) {
        tab = t;
        qa('[data-tab]', api.hb.center).forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === t));
        body.classList.toggle('proc', t === 'proc');
        q('[data-a="search"]', api.hb.end).style.visibility = t === 'proc' ? '' : 'hidden';
        if (t === 'proc') paintProc(); else if (t === 'res') paintRes(true); else paintFs();
      }
      function tick() {
        const busy = S.wm ? S.wm.list().length : 0;
        hist.cpu.forEach((a, k) => { const last = a[a.length - 1]; a.push(Math.max(1, Math.min(100, last + (Math.random() - .5) * 14 + (6 + busy * 3 + k * 2 - last) * .15))); a.shift(); });
        const lm = hist.mem[N - 1]; hist.mem.push(Math.max(20, Math.min(90, lm + (Math.random() - .5) * .8 + (36 + busy * 2.4 - lm) * .05))); hist.mem.shift();
        hist.swap.push(0); hist.swap.shift();
        hist.rx.push(Math.max(0, hist.rx[N - 1] * .6 + Math.random() * (Math.random() < .2 ? 50 : 12))); hist.rx.shift();
        hist.tx.push(Math.max(0, hist.tx[N - 1] * .5 + Math.random() * 6)); hist.tx.shift();
        if (!api.win.el.isConnected || api.win.state === 'min') return;
        if (tab === 'res') paintRes(false);
        else if (tab === 'proc' && !q('.ub-menu', S.el.popups)) paintProc();
      }
      api.interval(tick, 1000);
      function endSel(kill) {
        const p = procs().find(x => x.pid === sel); if (!p) return;
        api.alert({ title: (kill ? '杀死' : '结束') + '所选进程“' + p.name + '”（PID：' + p.pid + '）？', body: (kill ? '杀死进程可能会损坏数据、破坏会话或带来安全风险。' : '结束进程可能会损坏数据、破坏会话或带来安全风险。') + '只有无响应的进程才应被' + (kill ? '杀死' : '结束') + '。', buttons: [{ id: 'c', label: '取消' }, { id: 'e', label: kill ? '杀死进程' : '结束进程', style: 'destructive' }] })
          .then(r => {
            if (r !== 'e') return;
            if (p.user !== S.user.name) { api.alert({ title: '无法结束进程', body: '结束进程“' + p.name + '”（PID ' + p.pid + '）需要管理员权限。\n\n操作不允许' }); return; }
            NS.killPid(S, p.pid); sel = null; paintProc();
          });
      }
      main.addEventListener('click', e => {
        const th = e.target.closest('th[data-k]');
        if (th) { const k = th.getAttribute('data-k'); if (sortK === k) sortD = -sortD; else { sortK = k; sortD = k === 'name' || k === 'user' ? 1 : -1; } paintProc(); return; }
        const tr = e.target.closest('tr[data-pid]');
        if (tr) { sel = +tr.getAttribute('data-pid'); paintProc(); }
      });
      main.addEventListener('contextmenu', e => {
        const tr = e.target.closest('tr[data-pid]'); if (!tr) return;
        e.preventDefault();
        sel = +tr.getAttribute('data-pid'); paintProc();
        const p = procs().find(x => x.pid === sel);
        api.menu([{ label: '属性', action: () => api.alert({ title: '“' + p.name + '”的属性', body: '进程名：' + p.name + '\n用户：' + p.user + '\n状态：运行中\n内存：' + p.memMB.toFixed(1) + ' MB\nCPU：' + p.cpuNow.toFixed(1) + '%\nID：' + p.pid + '\n命令行：' + (p.cmd || p.name) }) },
          { label: '内存映射', disabled: true }, { label: '打开的文件', disabled: true }, { sep: true },
          { label: '更改优先级', submenu: [['非常高', -20], ['高', -5], ['普通', 0], ['低', 5], ['非常低', 19]].map(x => ({ label: x[0], radio: (procExtra[p.pid] || {}).nice === x[1], action: () => { procExtra[p.pid].nice = x[1]; paintProc(); } })) },
          { sep: true }, { label: '停止', accel: 'Ctrl+S', disabled: true }, { label: '继续', accel: 'Ctrl+C', disabled: true }, { label: '结束', accel: 'Ctrl+E', action: () => endSel(false) }, { label: '杀死', accel: 'Ctrl+K', action: () => endSel(true) }], api.point(e));
      });
      body.addEventListener('keydown', e => { if (tab === 'proc' && sel && e.ctrlKey && (e.key === 'e' || e.key === 'k')) { e.preventDefault(); endSel(e.key === 'k'); } if (e.key === 'Delete' && sel) endSel(false); });
      api.hb.el.addEventListener('click', e => {
        const t = e.target.closest('[data-tab]'); if (t) { setTab(t.getAttribute('data-tab')); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'search') { body.classList.toggle('searching'); b.classList.toggle('checked'); if (body.classList.contains('searching')) sIn.focus(); else { sIn.value = ''; filter = ''; paintProc(); } }
        else if (a === 'menu') api.menu([{ label: '显示所有进程', radio: false }, { label: '显示我的进程', radio: true }, { label: '显示活动进程', radio: false }, { sep: true }, { label: '首选项', action: () => api.alert({ title: '首选项', body: '更新间隔：1 秒\n显示进程依赖关系：否' }) }, { label: '帮助', action: () => api.launch('help') }, { label: '关于 系统监视器', action: () => api.alert({ title: '系统监视器', body: '46.0（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      bar.addEventListener('click', e => { if (e.target.closest('[data-a="end"]')) endSel(false); });
      sIn.addEventListener('input', () => { filter = sIn.value.trim(); paintProc(); });
      api.on('windows', () => { if (tab === 'proc') paintProc(); });
      setTab('proc');
    }
  });
})();
