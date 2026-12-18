/* ===========================================================
   Win7 · 命令提示符 / Windows PowerShell（命令引擎由 OSSim.Term 提供，这里接 sys 钩子）
   NS.procs(sys) → 由窗口生成的进程列表（任务管理器、tasklist、Get-Process 共用）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;

  /* 命令名/程序名 → 应用 id */
  const APP_ALIAS = {
    notepad: 'notepad', write: 'notepad', wordpad: 'notepad', calc: 'calc', mspaint: 'paint', explorer: 'explorer', iexplore: 'ie', winver: 'winver',
    taskmgr: 'taskmgr', control: 'control', snippingtool: 'snip', stikynot: 'sticky', wmplayer: 'wmp', winmine: 'mines', minesweeper: 'mines', sol: 'solitaire',
    solitaire: 'solitaire', cmd: 'cmd', powershell: 'powershell', sidebar: 'gadgets', msinfo32: 'system', 'desk.cpl': 'personalize', 'sysdm.cpl': 'system',
    'appwiz.cpl': ['control', { page: 'programs' }], 'ncpa.cpl': ['control', { page: 'network' }], 'timedate.cpl': ['control', { page: 'datetime' }],
    'mmsys.cpl': ['control', { page: 'sound' }], sndvol: ['control', { page: 'sound' }], 'main.cpl': ['control', { page: 'devices' }], 'firewall.cpl': ['control', { page: 'action' }],
    'devmgmt.msc': ['control', { page: 'devices' }], 'compmgmt.msc': ['control', { page: 'system' }], dxdiag: 'system', winhlp32: 'help', hh: 'help', magnify: 'magnifier'
  };
  NS.APP_ALIAS = APP_ALIAS;
  const EXE = { explorer: 'explorer', notepad: 'notepad', calc: 'calc', paint: 'mspaint', cmd: 'cmd', powershell: 'powershell', ie: 'iexplore', wmp: 'wmplayer', taskmgr: 'taskmgr',
    snip: 'SnippingTool', sticky: 'StikyNot', control: 'explorer', personalize: 'explorer', system: 'explorer', mines: 'MineSweeper', solitaire: 'Solitaire', photos: 'dllhost',
    gadgets: 'sidebar', help: 'HelpPane', run: 'explorer', winver: 'winver', props: 'explorer' };

  NS.procs = function (sys) {
    const pids = sys._pids || (sys._pids = new Map());
    let next = sys._pidNext || 2000;
    const out = [];
    sys.wm.list().forEach(w => {
      if (!w.app || w.app[0] === '_' || w.opts.noTask) return;
      let p = pids.get(w);
      if (!p) { next += 4 * (3 + Math.floor(Math.random() * 60)); p = next; pids.set(w, p); }
      const def = NS.apps[w.app] || {};
      const memMB = { ie: 38, wmp: 26, explorer: 18, paint: 22, photos: 15, taskmgr: 4.6, cmd: 2.1, powershell: 31, solitaire: 9, mines: 8 }[w.app] || 6.5;
      out.push({ pid: p, name: EXE[w.app] || w.app, title: w.title, app: w.app, desc: def.name, win: w, cpu: 0, mem: memMB * (1 + (p % 7) / 20) });
    });
    sys._pidNext = next;
    return out;
  };

  function makeSys(sys, api) {
    return {
      os: 'Microsoft Windows 7 旗舰版', winver: '7', hostname: sys.pcName(), arch: 'x64', cpu: 'Intel(R) Core(TM) i7 CPU @ 3.20GHz', cores: Math.min(8, navigator.hardwareConcurrency || 4),
      memory: 8 * 1024 ** 3, model: 'BiliBiliOS Virtual PC',
      uptime: () => (Date.now() - sys.bootTime) / 1000,
      open(target, o) {
        o = o || {};
        const app = o.app ? APP_ALIAS[String(o.app).toLowerCase()] : null;
        if (app) { const a = Array.isArray(app) ? app : [app, {}]; if (!NS.apps[a[0]]) return false; sys.launch(a[0], Object.assign({}, a[1], target ? { path: target } : {})); return true; }
        if (o.app && String(o.app).toLowerCase() === 'regedit') { sys.ui.msgbox({ title: '注册表编辑器', icon: 'shield', inst: '用户帐户控制', text: '注册表编辑器在本复刻中不可用。' }); return true; }
        if (o.app && String(o.app).toLowerCase() === 'msconfig') { sys.launch('system', {}); return true; }
        if (o.app) return false;
        if (!target) return false;
        if (/^(\w+:\/\/|www\.)/i.test(target)) { sys.launch('ie', { url: target }); return true; }
        if (!sys.fs.exists(target)) return false;
        sys.open(target); return true;
      },
      edit(path) { sys.launch('notepad', { path }); return true; },
      processes: () => NS.procs(sys).map(p => ({ pid: p.pid, name: p.name, cpu: p.cpu, mem: p.mem })),
      kill(pid) { const p = NS.procs(sys).find(x => x.pid === +pid); if (!p) return false; p.win.close(true); return true; },
      power(act) { sys.session.shutdown(act === 'shutdown' ? 'off' : act); }
    };
  }

  function termApp(body, api, dialect) {
    const { sys, win } = api;
    const isPs = dialect === 'powershell';
    body.classList.add('w7-con', isPs ? 'w7-con-ps' : 'w7-con-cmd');
    const t = OSSim.Term.create(body, {
      fs: sys.fs, dialect, user: sys.user().name, host: sys.pcName(), cwd: api.args.cwd || sys.F.HOME,
      banner: isPs ? 'Windows PowerShell\n版权所有 (C) 2009 Microsoft Corporation。保留所有权利。\n' : 'Microsoft Windows [版本 6.1.7601]\n版权所有 (c) 2009 Microsoft Corporation。保留所有权利。\n',
      sys: makeSys(sys, api),
      commands: {
        winsat(args, io) {
          if (!/formal/i.test(args.join(' '))) { io.out('Windows 系统评估工具\n用法: winsat formal\n'); return; }
          io.out('Windows 系统评估工具\n> 正在运行: 功能枚举 \'\'\n> 运行时间 00:00:00.00\n> 正在运行: WinSAT 直接部署评估\n> 运行时间 00:00:00.31\n> CPU LZW 压缩                              172.31 MB/s\n> CPU AES256 加密                           246.04 MB/s\n> 内存性能                                  18640.66 MB/s\n> Direct3D Batch 性能                       42.00 F/s\n> 磁盘顺序 64.0 读取                        512.42 MB/s          7.9\n> 总运行时间 00:00:47.72\n');
        },
        'desk.cpl'(a, io) { sys.launch('personalize'); }
      },
      onExit: () => win.close(true),
      onTitle: s => win.setTitle(s || (isPs ? 'Windows PowerShell' : 'C:\\Windows\\system32\\cmd.exe')),
      onPowerShell: () => { win.setTitle('Windows PowerShell'); }
    });
    win.on('focus', () => setTimeout(() => t.focus(), 0));
    win.on('close', () => { try { t.dispose(); } catch (e) {} });
    setTimeout(() => t.focus(), 30);
    api.term = t;
  }

  NS.defineApp({ id: 'cmd', name: '命令提示符', icon: 'cmd', exe: 'cmd', menu: '附件', keywords: 'cmd 命令提示符 dos 终端', title: 'C:\\Windows\\system32\\cmd.exe', w: 680, h: 400, minW: 300, minH: 160,
    render: (b, api) => termApp(b, api, 'cmd') });
  NS.defineApp({ id: 'powershell', name: 'Windows PowerShell', icon: 'powershell', exe: 'powershell', menu: '附件/Windows PowerShell', keywords: 'powershell ps 终端', w: 700, h: 420, minW: 300, minH: 160,
    render: (b, api) => termApp(b, api, 'powershell') });
})();
