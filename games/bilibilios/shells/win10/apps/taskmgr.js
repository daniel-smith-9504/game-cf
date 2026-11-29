/* Win10 · 任务管理器：进程（真实列出窗口、结束任务）、性能（CPU/内存实时曲线）、运行新任务 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const esc = OSSim.u.esc;
  NS.defineApp({
    id: 'taskmgr', name: '任务管理器', icon: 'taskmgr', keywords: 'taskmgr 任务管理器 进程 性能', w: 820, h: 560, minW: 520, minH: 360, single: true, title: '任务管理器',
    render(body, api) {
      const { sys, win } = api;
      let tab = 'proc', selPid = null; const cpuH = Array(60).fill(0), memH = Array(60).fill(30);
      body.innerHTML = '<div class="tm"><div class="tm-mb"></div><div class="tm-tabs"><span data-t="proc" class="on">进程</span><span data-t="perf">性能</span></div><div class="tm-body"></div><div class="tm-ft"></div></div>';
      const bd = body.querySelector('.tm-body'), ft = body.querySelector('.tm-ft');
      api.menubar([{ label: '文件(F)', items: [{ label: '运行新任务(N)', action: () => sys.launch('run') }, '-', { label: '退出(X)', action: () => win.close() }] }, { label: '查看(V)', items: [{ label: '立即刷新(R)', action: draw }, { label: '进程', action: () => setTab('proc') }, { label: '性能', action: () => setTab('perf') }] }], body.querySelector('.tm-mb'));
      const memUsed = () => 3.2 + NS.procs(sys).reduce((a, p) => a + p.mem, 0) / 1024;
      function setTab(t) { tab = t; body.querySelectorAll('.tm-tabs span').forEach(s => s.classList.toggle('on', s.dataset.t === t)); draw(); }
      function draw() {
        const ps = NS.procs(sys);
        if (tab === 'proc') {
          const cpu = sys.cpu;
          const rows = ps.map(p => '<div class="tm-r' + (p.pid === selPid ? ' sel' : '') + '" data-pid="' + p.pid + '"><span>' + NS.icon((sys.appDef(p.app) || {}).icon || 'file', 16) + esc(p.desc || p.name) + ' <small>' + esc(p.title) + '</small></span><span class="r">' + (p.win === sys.wm.active() ? (cpu * .6).toFixed(1) : '0') + '%</span><span class="r">' + p.mem.toFixed(1) + ' MB</span><span class="r">0 MB/秒</span></div>').join('');
          const bg = [['System', 1.2, 0.1], ['Desktop Window Manager', 2.6, 0.3], ['Service Host: Windows Update', 0.1, 24.3], ['Windows 资源管理器', 1.4, 56.8], ['Antimalware Service Executable', 0.4, 112.0]];
          bd.innerHTML = '<div class="tm-h"><span>名称</span><span class="r">' + cpu + '%<br>CPU</span><span class="r">' + Math.round(memUsed() / 16 * 100) + '%<br>内存</span><span class="r">1%<br>磁盘</span></div><div class="tm-l"><div class="tm-g">应用 (' + ps.length + ')</div>' + rows + '<div class="tm-g">后台进程 (' + bg.length + ')</div>' + bg.map(b => '<div class="tm-r bgp"><span>' + NS.icon('settings', 16) + b[0] + '</span><span class="r">' + b[1] + '%</span><span class="r">' + b[2] + ' MB</span><span class="r">0 MB/秒</span></div>').join('') + '</div>';
          ft.innerHTML = '<span data-tip="简略信息">' + ps.length + ' 个应用</span><button class="w10-btn" data-end ' + (selPid ? '' : 'disabled') + '>结束任务(E)</button>';
        } else {
          cpuH.push(sys.cpu); cpuH.shift(); memH.push(memUsed() / 16 * 100); memH.shift();
          bd.innerHTML = '<div class="tm-pf"><div class="pf-l"><div class="pf-i on"><b>CPU</b><small>' + sys.cpu + '% 2.90 GHz</small></div><div class="pf-i"><b>内存</b><small>' + memUsed().toFixed(1) + '/16.0 GB</small></div></div><div class="pf-r"><div class="pf-t"><b>CPU</b><span>Intel(R) Core(TM) i7-10700 CPU @ 2.90GHz</span></div><canvas class="pf-c" width="560" height="200"></canvas><div class="pf-s"><div>利用率<br><b>' + sys.cpu + '%</b></div><div>进程<br><b>' + (NS.procs(sys).length + 90) + '</b></div><div>正常运行时间<br><b>' + new Date((Date.now() - sys.bootTime)).toISOString().substr(11, 8) + '</b></div></div><div class="pf-t" style="margin-top:14px"><b>内存</b></div><canvas class="pf-c m" width="560" height="120"></canvas></div></div>';
          [['.pf-c:not(.m)', cpuH, '#17a2d4', 200], ['.pf-c.m', memH, '#8b12ae', 120]].forEach(a => { const cv = bd.querySelector(a[0]), g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 560, a[3]); g.strokeStyle = '#d9eaf4'; for (let x = 0; x < 560; x += 56) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, a[3]); g.stroke(); } for (let y = 0; y < a[3]; y += a[3] / 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(560, y); g.stroke(); } g.beginPath(); a[1].forEach((v, i) => g.lineTo(i * 560 / 59, a[3] - v / 100 * a[3])); g.strokeStyle = a[2]; g.lineWidth = 2; g.stroke(); g.lineTo(560, a[3]); g.lineTo(0, a[3]); g.fillStyle = a[2] + '33'; g.fill(); });
          ft.innerHTML = '';
        }
      }
      body.addEventListener('click', e => {
        const t = e.target.closest('[data-t]'), r = e.target.closest('.tm-r:not(.bgp)'), en = e.target.closest('[data-end]');
        if (t) setTab(t.dataset.t); else if (r) { selPid = +r.dataset.pid; draw(); } else if (en) endTask();
      });
      function endTask() { const p = NS.procs(sys).find(x => x.pid === selPid); if (p) { p.win.close(); selPid = null; setTimeout(draw, 250); } }
      body.addEventListener('contextmenu', e => { const r = e.target.closest('.tm-r:not(.bgp)'); if (!r) return; e.preventDefault(); selPid = +r.dataset.pid; draw(); sys.ui.menu([{ label: '切换到(S)', action: () => { const p = NS.procs(sys).find(x => x.pid === selPid); if (p) { if (p.win.state === 'min') p.win.restore(); p.win.focus(); } } }, { label: '结束任务(E)', action: endTask }], sys.ui.local(e.clientX, e.clientY)); });
      api.interval(draw, 1000); sys.wm.on('close', () => setTimeout(draw, 50)); draw();
    }
  });
})();
