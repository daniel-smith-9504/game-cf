/* ===========================================================
   Win10 · 命令提示符 / Windows PowerShell（引擎 OSSim.Term）+ 进程列表 NS.procs（任务管理器共用）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const ALIAS = {
    notepad: 'notepad', calc: 'calc', mspaint: 'paint', explorer: 'explorer', winver: 'winver', taskmgr: 'taskmgr', control: 'control', cmd: 'cmd', powershell: 'powershell',
    snippingtool: 'snip', msedge: 'edge', edge: 'edge', ms: 'store', mmc: 'hyperv', virtmgmt: 'hyperv', 'virtmgmt.msc': 'hyperv', 'ms-settings:': 'settings', settings: 'settings', clock: 'clock', photos: 'photos'
  };
  const EXE = { explorer: 'explorer', notepad: 'notepad', calc: 'Calculator', paint: 'mspaint', cmd: 'cmd', powershell: 'powershell', edge: 'msedge', taskmgr: 'Taskmgr', settings: 'SystemSettings', store: 'WinStore.App', photos: 'Microsoft.Photos', clock: 'Time', hyperv: 'mmc', snip: 'SnippingTool', control: 'explorer' };

  NS.procs = function (sys) {
    const pids = sys._pids || (sys._pids = new Map());
    let next = sys._pidNext || 2000; const out = [];
    sys.wm.list().forEach(w => {
      if (!w.app || w.app[0] === '_' || w.opts.noTask) return;
      let p = pids.get(w); if (!p) { next += 4 * (3 + Math.floor(Math.random() * 60)); p = next; pids.set(w, p); }
      const def = sys.appDef(w.app) || {};
      const memMB = { edge: 142, store: 64, photos: 48, paint: 28, explorer: 52, taskmgr: 22, cmd: 3.1, powershell: 38, hyperv: 55 }[w.app] || 14;
      out.push({ pid: p, name: EXE[w.app] || w.app, title: w.title, app: w.app, desc: def.name, win: w, cpu: 0, mem: memMB * (1 + (p % 7) / 20) });
    });
    sys._pidNext = next; return out;
  };

  function makeSys(sys) {
    return {
      os: 'Microsoft Windows 10 专业版', winver: '7', hostname: 'BILIBILIOS-PC', arch: 'x64', cpu: 'Intel(R) Core(TM) i7-10700 CPU @ 2.90GHz', cores: Math.min(8, navigator.hardwareConcurrency || 4),
      memory: 16 * 1024 ** 3, model: 'BiliBiliOS Virtual PC', uptime: () => (Date.now() - sys.bootTime) / 1000,
      open(target, o) {
        o = o || {};
        if (o.app) { const a = ALIAS[String(o.app).toLowerCase()]; if (!a || !sys.appDef(a)) return false; sys.launch(a, target ? { path: target } : {}); return true; }
        if (!target) return false;
        if (/^(\w+:\/\/|www\.)/i.test(target)) { sys.launch('edge', { url: target }); return true; }
        if (!sys.fs.exists(target)) return false;
        sys.open(target); return true;
      },
      edit(path) { sys.launch('notepad', { path }); return true; },
      processes: () => NS.procs(sys).map(p => ({ pid: p.pid, name: p.name, cpu: p.cpu, mem: p.mem })),
      kill(pid) { const p = NS.procs(sys).find(x => x.pid === +pid); if (!p) return false; p.win.close(true); return true; },
      power(act) { sys.session.shutdown(act === 'shutdown' ? 'off' : act === 'logoff' ? 'logoff' : act); }
    };
  }
  function termApp(body, api, dialect) {
    const { sys, win } = api, ps = dialect === 'powershell';
    body.classList.add('w10-con', ps ? 'w10-con-ps' : 'w10-con-cmd');
    const t = OSSim.Term.create(body, {
      fs: sys.fs, dialect, user: sys.user().name, host: 'BILIBILIOS-PC', cwd: api.args.cwd || sys.F.HOME,
      banner: ps ? 'Windows PowerShell\n版权所有 (C) Microsoft Corporation。保留所有权利。\n\n尝试新的跨平台 PowerShell https://aka.ms/pscore6\n\n' : 'Microsoft Windows [版本 10.0.19045.3693]\n(c) Microsoft Corporation。保留所有权利。\n',
      sys: makeSys(sys),
      commands: { ver(a, io) { io.out('\nMicrosoft Windows [版本 10.0.19045.3693]\n'); } },
      onExit: () => win.close(true),
      onTitle: s => win.setTitle(s || (ps ? 'Windows PowerShell' : '命令提示符'))
    });
    win.on('focus', () => setTimeout(() => t.focus(), 0));
    win.on('close', () => { try { t.dispose(); } catch (e) {} });
    setTimeout(() => t.focus(), 30);
  }
  NS.defineApp({ id: 'cmd', name: '命令提示符', icon: 'cmd', keywords: 'cmd 终端 dos', title: '命令提示符', w: 680, h: 400, minW: 300, minH: 160, render: (b, api) => termApp(b, api, 'cmd') });
  NS.defineApp({ id: 'powershell', name: 'Windows PowerShell', icon: 'powershell', keywords: 'powershell ps 终端', title: 'Windows PowerShell', w: 700, h: 420, minW: 300, minH: 160, render: (b, api) => termApp(b, api, 'powershell') });
})();
