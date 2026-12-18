/* Win11 · 任务管理器：进程（结束任务）/ 性能（实时曲线）/ 运行新任务 */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const SYSP = [['System', 0.1, 1.2], ['Registry', 0, 38], ['csrss.exe', 0.1, 5], ['winlogon.exe', 0, 6], ['dwm.exe', 0.8, 62], ['explorer.exe', 0.4, 96], ['svchost.exe', 0.2, 18], ['SearchHost.exe', 0, 54], ['StartMenuExperienceHost.exe', 0, 31]];

  NS.defineApp({
    id: 'taskmgr', name: '任务管理器', icon: 'taskmgr', w: 900, h: 600, minW: 560, minH: 360, single: true, ctb: true, py: 'R', keywords: 'task manager 任务管理器 进程 性能',
    render(body, api) {
      const sys = api.sys; let tab = 'proc', selId = null, cpuH = Array(60).fill(0), memH = Array(60).fill(40), sortK = 'cpu';
      body.innerHTML = '<div class="tk"><div class="tk-top" data-wm-drag><b>任务管理器</b></div><div class="tk-main"><div class="tk-nav"><button data-t="proc" class="on">' + NS.gl('list', 18) + '<span>进程</span></button><button data-t="perf">' + NS.gl('chart', 18) + '<span>性能</span></button></div><div class="tk-c"></div></div></div>';
      const c = body.querySelector('.tk-c');
      const procs = () => {
        const ws = sys.wm.list().filter(w => !w.opts.dialog && !w.owner);
        const apps = ws.map((w, i) => ({ id: 'w' + w.id, win: w, name: w.title, icon: NS.defIcon(NS.apps[w.app] || { icon: 'explorer' }, 16), cpu: +(Math.random() * 2 + (w === sys.wm.active() ? sys.cpu / 4 : 0)).toFixed(1), mem: 38 + ((parseInt(String(w.id).replace(/\D/g, ''), 10) || 1) * 13 % 90), group: 'app' }));
        const bg = SYSP.map((p, i) => ({ id: 's' + i, name: p[0], icon: NS.icon('winlogo', 16), cpu: +(p[1] + Math.random() * .4).toFixed(1), mem: p[2], group: 'sys' }));
        return { apps, bg };
      };
      function drawProc() {
        const { apps, bg } = procs(), all = apps.concat(bg), cpu = sys.cpu, mem = 41 + apps.length * 2;
        const row = p => '<div class="tr' + (selId === p.id ? ' sel' : '') + '" data-id="' + p.id + '"><span class="n">' + p.icon + '<span>' + esc(p.name) + '</span></span><span class="v' + (p.cpu > 5 ? ' hot' : '') + '">' + p.cpu.toFixed(1) + '%</span><span class="v">' + p.mem.toFixed(1) + ' MB</span><span class="v">0 MB/秒</span></div>';
        const keep = c.querySelector('.tk-list'), st = keep ? keep.scrollTop : 0;
        c.innerHTML = '<div class="tk-h"><h2>进程</h2><button class="w11-btn" data-a="run">' + NS.gl('run', 16) + '运行新任务</button><button class="w11-btn" data-a="end"' + (selId && selId[0] === 'w' ? '' : ' disabled') + '>结束任务</button></div>' +
          '<div class="tk-hd"><span>名称</span><span>CPU<b>' + cpu + '%</b></span><span>内存<b>' + mem + '%</b></span><span>网络<b>0%</b></span></div><div class="tk-list"><div class="tk-g">应用 (' + apps.length + ')</div>' + apps.map(row).join('') + '<div class="tk-g">Windows 进程 (' + bg.length + ')</div>' + bg.map(row).join('') + '</div>';
        c.querySelector('.tk-list').scrollTop = st;
      }
      function graph(data, color) { return '<svg viewBox="0 0 300 100" preserveAspectRatio="none" class="tk-g2"><polyline fill="' + color + '33" stroke="' + color + '" stroke-width="1.5" points="0,100 ' + data.map((v, i) => (i * 300 / 59).toFixed(1) + ',' + (100 - v).toFixed(1)).join(' ') + ' 300,100"/></svg>'; }
      function drawPerf() {
        c.innerHTML = '<div class="tk-h"><h2>性能</h2></div><div class="tk-perf"><div class="pcard"><div class="pct">CPU <b>' + sys.cpu + '%</b></div>' + graph(cpuH, '#1b86d9') + '<div class="ps">BiliBiliOS Virtual CPU @ 3.40GHz · 利用率 ' + sys.cpu + '% · 进程 ' + (sys.wm.list().length + SYSP.length) + ' · 运行时间 ' + Math.floor((Date.now() - sys.bootTime) / 60000) + ' 分</div></div>' +
          '<div class="pcard"><div class="pct">内存 <b>' + Math.round(memH[59] / 100 * 16 * 10) / 10 + ' / 16.0 GB</b></div>' + graph(memH, '#8c5ad8') + '<div class="ps">已用 ' + Math.round(memH[59]) + '%</div></div>' +
          '<div class="pcard"><div class="pct">磁盘 0 (C:) <b>' + (sys.fs.usage ? '' : '') + '1%</b></div>' + graph(cpuH.map(v => v / 5), '#2d9d4b') + '<div class="ps">SSD (NVMe)</div></div></div>';
      }
      const draw = () => tab === 'proc' ? drawProc() : drawPerf();
      body.querySelector('.tk-nav').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; body.querySelectorAll('.tk-nav button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
      c.onclick = async e => {
        const r = e.target.closest('.tr'), a = e.target.closest('[data-a]');
        if (r) { selId = r.dataset.id; return drawProc(); }
        if (!a) return;
        if (a.dataset.a === 'end') { const w = sys.wm.list().find(x => 'w' + x.id === selId); if (w) { w.close(true); selId = null; setTimeout(draw, 300); } }
        if (a.dataset.a === 'run') { const t = await api.prompt({ title: '新建任务', text: '键入程序、文件夹、文档或 Internet 资源的名称，Windows 将为你打开它。', placeholder: 'notepad', ok: '确定' }); if (t) { const id = t.trim().replace(/\.exe$/i, '').toLowerCase(); if (NS.apps[id]) sys.launch(id, {}); else if (sys.fs.exists(t.trim())) sys.open(t.trim()); else if (/^(https?:|www\.)/.test(t)) sys.open(t.trim()); else api.msgbox({ title: t, icon: 'error', text: 'Windows 找不到“' + t + '”。请确定你键入的名称是否正确，然后再试一次。' }); } }
      };
      api.sub('tick', cpu => { cpuH.push(cpu); cpuH.shift(); memH.push(Math.min(95, 41 + sys.wm.list().length * 2 + Math.random() * 2)); memH.shift(); if (tab === 'perf' || !c.querySelector('.tr.sel')) draw(); else draw(); });
      draw();
    }
  });
})();
