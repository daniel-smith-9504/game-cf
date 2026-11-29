/* ===========================================================
   OSSim · Windows XP —— 命令提示符（接内核 OSSim.Term，cmd 方言）
   NS.termSys(S)：终端系统钩子；NS.procList(S)：进程列表（任务管理器也用）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};

  /* 命令名 → 应用 id（null = 此复刻未包含；undefined = XP 上没有这个命令） */
  const CMD_APP = {
    notepad: 'notepad', calc: 'calc', mspaint: 'paint', explorer: 'explorer', write: 'wordpad', wordpad: 'wordpad', iexplore: 'iexplore', winword: 'winword', excel: 'excel', powerpnt: 'powerpnt',
    winver: 'winver', taskmgr: 'taskmgr', control: 'control', osk: 'osk', wmplayer: 'wmplayer', winmine: 'winmine', sol: 'sol', cmd: 'cmd',
    msinfo32: 'sysprops', sndvol: 'sndvol', sndvol32: 'sndvol', 'desk.cpl': 'display', 'sysdm.cpl': 'sysprops', 'timedate.cpl': 'datetime', 'ncpa.cpl': 'netconn',
    regedit: null, msconfig: null, magnify: null, charmap: null, freecell: null, mshearts: null, spider: null, mstsc: null, dxdiag: null,
    'devmgmt.msc': null, 'services.msc': null, 'compmgmt.msc': null, eventvwr: null, cleanmgr: null, dfrgui: null
  };
  const NAMES = { regedit: '注册表编辑器', msconfig: '系统配置实用程序', magnify: '放大镜', charmap: '字符映射表', freecell: '空当接龙', mshearts: '红心大战', spider: '蜘蛛纸牌', mstsc: '远程桌面连接', dxdiag: 'DirectX 诊断工具' };

  NS.procList = function (S) {
    return S.wm.list().filter(w => w.data.appDef && (w.data.exe || w.data.appDef.exe) && !w.data.noTask).map(w => ({
      pid: w.data.pid, name: (w.data.exe || w.data.appDef.exe).replace(/\.exe$/i, ''), exe: w.data.exe || w.data.appDef.exe, win: w,
      mem: w.data.appDef.mem || 3, cpu: 0
    }));
  };
  NS.termSys = function (S, self) {
    return {
      os: 'Microsoft Windows XP Professional', winver: 'xp', kernel: '5.1.2600', arch: 'x86', hostname: 'BILIBILIOS-XP',
      cpu: 'Intel(R) Pentium(R) 4 CPU 2.40GHz', memory: 512 * 1048576,
      uptime: () => Math.round((Date.now() - S.bootTime) / 1000),
      processes: () => NS.procList(S).filter(p => p.win !== self).map(p => ({ pid: p.pid, name: p.name, mem: p.mem })),
      kill: pid => { const p = NS.procList(S).find(x => String(x.pid) === String(pid)); if (!p) return false; p.win.close(true); return true; },
      open(target, o) {
        const a = o && o.app ? String(o.app).toLowerCase() : null;
        if (a) {
          if (!(a in CMD_APP)) return false;
          const id = CMD_APP[a];
          if (id === null) { S.ui.msgbox({ title: NAMES[a] || a, icon: 'info', text: '此复刻版本中没有包含“' + (NAMES[a] || a) + '”。' }); return true; }
          if (id === 'explorer') { S.launch('explorer', { path: target || S.paths.docs, folders: !target }); return true; }
          if (id === 'iexplore') { S.launch('iexplore', target ? (/^[a-z]:\\/i.test(target) ? { path: target } : { url: target }) : {}); return true; }
          if (id === 'sndvol') { S.launch('control', { page: 'sound' }); return true; }
          S.launch(id, target ? { path: target } : {});
          return true;
        }
        if (target) {
          if (/^\w+:\/\//.test(target) || /^www\./i.test(target)) S.launch('iexplore', { url: target });
          else S.openPath(target);
          return true;
        }
        return false;
      },
      edit(path) { S.launch('notepad', { path }); return true; },
      power(act) { if (act === 'logoff') S.logoff(); else S.powerOff(act === 'restart' ? 'restart' : 'off'); }
    };
  };

  /* XP 特有的几个命令 */
  function xpCommands(S) {
    return {
      logoff(args, io) { setTimeout(() => S.logoff(), 300); return 0; },
      mem(args, io) {
        io.out('\n    655360 字节的常规内存总数\n    655360 可用于 MS-DOS 的字节\n    633856 最大可执行程序的大小\n\n   1048576 字节的连续扩展内存总数\n         0 字节的可用连续扩展内存\n    941056 字节的可用 XMS 内存\n    MS-DOS 驻留在高端内存区\n');
        return 0;
      },
      async chkdsk(args, io) {
        io.out('文件系统的类型是 NTFS。\n\n警告! 未指定 F 参数。\n正在以只读模式运行 CHKDSK。\n\nCHKDSK 正在校验文件(第 1 阶段，共 3 阶段)...\n');
        await io.sleep(500); io.out('文件校验完成。\nCHKDSK 正在校验索引(第 2 阶段，共 3 阶段)...\n');
        await io.sleep(500); io.out('索引校验完成。\nCHKDSK 正在校验安全描述符(第 3 阶段，共 3 阶段)...\n');
        await io.sleep(400);
        io.out('安全描述符校验完成。\nWindows 已检查文件系统并确定没有问题。\n\n  41929650 KB 磁盘总空间。\n   3802396 KB 位于 13764 个文件中。\n      4572 KB 位于 1120 个索引中。\n         0 KB 位于坏扇区中。\n     76128 KB 正在被系统使用。\n     65536 KB 被日志文件占用。\n  38046554 KB 磁盘可用空间。\n\n      4096 每个分配单元中的字节数。\n  10482412 磁盘上的总分配单元。\n   9511638 磁盘上的可用分配单元。\n');
        return 0;
      },
      async defrag(args, io) {
        const v = (args[0] || 'C:').toUpperCase();
        io.out('Windows 磁盘碎片整理程序\n版权所有 (c) 2001 Microsoft Corp. 和 Executive Software International, Inc.\n\n正在分析卷 ' + v + '...\n');
        await io.sleep(800);
        io.out('\n分析报告\n    40.0 GB 总共,  36.3 GB (90%) 可用,  2% 碎片 (4% 文件碎片)\n\n您不需要对该卷进行碎片整理。\n');
        return 0;
      },
      net(args, io) {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'user') { io.out('\n\\\\BILIBILIOS-XP 的用户帐户\n\n-------------------------------------------------------------------------------\nAdministrator            Guest                    HelpAssistant\nSUPPORT_388945a0         ' + S.settings.userName + '\n命令成功完成。\n'); return 0; }
        if (sub === 'start') { io.out('已经启动以下 Windows 服务:\n\n   Automatic Updates\n   COM+ Event System\n   DHCP Client\n   DNS Client\n   Event Log\n   Plug and Play\n   Print Spooler\n   Security Center\n   Themes\n   Windows Audio\n   Windows Firewall/Internet Connection Sharing (ICS)\n   Workstation\n\n命令成功完成。\n'); return 0; }
        if (sub === 'view') { io.out('服务器名称            注释\n\n-------------------------------------------------------------------------------\n\\\\BILIBILIOS-XP\n命令成功完成。\n'); return 0; }
        io.out('此命令的语法是:\n\nNET [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | NAME | PAUSE | PRINT | SEND | SESSION |\n      SHARE | START | STATISTICS | STOP | TIME | USE | USER | VIEW ]\n');
        return 1;
      },
      edit(args, io, t) { const p = args[0] ? io.fs.norm(args[0], t.cwd) : null; S.launch('notepad', p ? { path: p } : {}); return 0; },
      msg(args, io) { const text = args.slice(1).join(' ') || '(空消息)'; S.ui.msgbox({ title: '来自 ' + S.settings.userName + ' 的消息', icon: 'info', text }); return 0; },
      sfc(args, io) { io.out('\nWindows 文件保护\n\n系统文件检查器只能由管理员在控制台会话中运行。（模拟）\n'); return 0; },
      format(args, io) { io.err('\n拒绝访问 —— 此复刻版本不允许格式化驱动器。\n'); return 1; },
      winver() { S.launch('winver'); return 0; }
    };
  }

  NS.apps.cmd = {
    id: 'cmd', name: '命令提示符', icon: 'cmd', exe: 'cmd.exe', mem: 2, w: 670, h: 420, minW: 300, minH: 160,
    title: () => 'C:\\WINDOWS\\system32\\cmd.exe',
    render(body, api) {
      const S = api.S;
      body.classList.add('cmd-body');
      const host = document.createElement('div'); host.className = 'cmd-host'; body.appendChild(host);
      const term = OSSim.Term.create(host, {
        fs: api.fs, dialect: 'cmd', user: S.settings.userName, host: 'BILIBILIOS-XP', cwd: api.args.cwd || (api.args.path && api.fs.isDir(api.args.path) ? api.args.path : S.paths.home),
        banner: 'Microsoft Windows XP [版本 5.1.2600]\n(C) 版权所有 1985-2001 Microsoft Corp.\n',
        sys: NS.termSys(S, api.win),
        commands: xpCommands(S),
        onExit: () => api.close(),
        onTitle: t => api.setTitle(t || 'C:\\WINDOWS\\system32\\cmd.exe')
      });
      api.win.on('focus', () => setTimeout(() => term.focus(), 0));
      api.cleanup(() => term.dispose());
      setTimeout(() => term.focus(), 0);
      if (api.args.run) term.exec(api.args.run);
    }
  };
})();
