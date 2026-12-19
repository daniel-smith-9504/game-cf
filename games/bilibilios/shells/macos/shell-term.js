/* ===========================================================
   macOS · 终端接线：S.makeTerm(container, o) → OSSim.Term（zsh 方言）
   sys 钩子（os/kernel/hostname/uptime/processes/kill/open/edit/power）+ mac 特有命令
   （brew、sw_vers、say、pbcopy/pbpaste、defaults、caffeinate、system_profiler、osascript、pmset、diskutil …）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;

  const APP_ALIASES = {
    finder: 'finder', '访达': 'finder', safari: 'safari', 'safari浏览器': 'safari', textedit: 'textedit', '文本编辑': 'textedit', terminal: 'terminal', '终端': 'terminal',
    calculator: 'calculator', '计算器': 'calculator', 'system settings': 'settings', 'system preferences': 'settings', '系统设置': 'settings', notes: 'notes', '备忘录': 'notes',
    calendar: 'calendar', '日历': 'calendar', reminders: 'reminders', '提醒事项': 'reminders', photos: 'photos', '照片': 'photos', preview: 'preview', '预览': 'preview',
    music: 'music', '音乐': 'music', weather: 'weather', '天气': 'weather', clock: 'clock', '时钟': 'clock', 'activity monitor': 'activity', '活动监视器': 'activity',
    'app store': 'appstore', launchpad: 'launchpad', '启动台': 'launchpad'
  };
  const SYS_PROCS = [['kernel_task', 0, 2.1, 0.8], ['launchd', 1, 0.1, 0.1], ['WindowServer', 152, 3.4, 1.2], ['loginwindow', 161, 0.1, 0.3], ['Dock', 412, 0.2, 0.4],
    ['SystemUIServer', 418, 0.1, 0.2], ['ControlCenter', 421, 0.3, 0.3], ['NotificationCenter', 455, 0.0, 0.3], ['Spotlight', 467, 0.1, 0.2], ['mds_stores', 503, 0.4, 0.5], ['coreaudiod', 220, 0.2, 0.1]];

  NS.mod.term = function (S) {
    const fs = S.fs;
    S.bootTime = Date.now() - 37 * 60e3;
    const hostname = () => (S.settings.account || 'user') + 's-MacBook-Air';
    const pidOf = id => 600 + (Math.abs([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 9000);
    const findApp = name => {
      if (!name) return null;
      const k = String(name).toLowerCase().replace(/\.app$/, '').replace(/^\/applications\/(utilities\/)?/, '');
      if (APP_ALIASES[k]) return APP_ALIASES[k];
      return NS.appList.find(id => NS.apps[id].name.toLowerCase() === k || id === k) || null;
    };
    S.findAppByName = findApp;

    const sys = {
      os: 'macOS 15.1 Sequoia', kernel: 'Darwin 24.1.0', arch: 'arm64', cpu: 'Apple M3', model: 'MacBook Air (M3, 2024)', memory: 16 * 1024 ** 3,
      get hostname() { return hostname(); },
      uptime: () => Math.floor((Date.now() - S.bootTime) / 1000),
      processes() {
        const list = SYS_PROCS.map(([name, pid, cpu, mem]) => ({ pid, name, cpu, mem, user: pid < 300 ? 'root' : S.settings.account }));
        list.push({ pid: pidOf('finder'), name: 'Finder', cpu: 0.2, mem: 0.9, user: S.settings.account, app: 'finder' });
        S.running.forEach((r, id) => {
          if (id === 'finder' || !NS.apps[id]) return;
          const n = NS.apps[id].procName || NS.apps[id].name;
          list.push({ pid: pidOf(id), name: n, cpu: +(Math.random() * 2.5).toFixed(1), mem: +(0.4 + (id.length % 5) * 0.37).toFixed(1), user: S.settings.account, app: id });
        });
        return list;
      },
      kill(pid, proc) {
        let id = null;
        S.running.forEach((r, k) => { if (pidOf(k) === +pid) id = k; });
        if (!id && proc && proc.app) id = proc.app;
        if (id && id !== 'finder') { S.quitApp(id, true); return true; }
        if (id === 'finder') { S.wm.findAll('finder').forEach(w => w.close(true)); return true; }
        return false;
      },
      open(target, o) {
        o = o || {};
        if (o.app) {
          const id = findApp(o.app);
          if (!id) return false;
          if (target && !/^\w+:\/\//.test(target)) { S.openFile(target, id === 'finder' ? null : id); return true; }
          if (target) { S.openApp(id, { url: target }); return true; }
          S.openApp(id); return true;
        }
        if (!target) return false;
        if (/^\w+:\/\//.test(target)) { S.openApp('safari', { url: target }); return true; }
        if (o.reveal) { S.reveal(target); return true; }
        return S.openFile(target);
      },
      edit(path, o) {
        if (!path) { S.openApp('textedit'); return true; }
        if (!fs.exists(path)) { try { fs.write(path, ''); } catch (e) { return false; } }
        S.openFile(path, 'textedit'); return true;
      },
      power(action) { S.powerNow && S.powerNow(action === 'reboot' || action === 'restart' ? 'restart' : 'off'); return true; }
    };

    /* ---------- mac 命令 ---------- */
    const brewDir = '/opt/homebrew/Cellar';
    const FORMULAE = { wget: '1.24.5', git: '2.47.0', node: '23.1.0', python: '3.13.0', 'python@3.13': '3.13.0', ffmpeg: '7.1', htop: '3.3.0', tree: '2.1.3', jq: '1.7.1', go: '1.23.2', rust: '1.82.0', neofetch: '7.1.0', cowsay: '3.04', sl: '5.02', redis: '7.2.6', mysql: '9.1.0', nginx: '1.27.2', vim: '9.1.0800', tmux: '3.5a', curl: '8.11.0' };
    const sleep = (io, ms) => io.sleep ? io.sleep(ms) : new Promise(r => setTimeout(r, ms));
    const commands = {
      async brew(args, io) {
        const sub = args[0];
        if (!sub || sub === 'help' || sub === '--help') { io.out('Example usage:\n  brew search TEXT|/REGEX/\n  brew info [FORMULA|CASK...]\n  brew install FORMULA|CASK...\n  brew update\n  brew upgrade [FORMULA|CASK...]\n  brew uninstall FORMULA|CASK...\n  brew list [FORMULA|CASK...]\n\nTroubleshooting:\n  brew config\n  brew doctor\n'); return 0; }
        if (sub === '--version' || sub === '-v') { io.out('Homebrew 4.4.6\n'); return 0; }
        if (sub === 'doctor') { await sleep(io, 600); io.out('Your system is ready to brew.\n'); return 0; }
        if (sub === 'update') { io.out('==> Updating Homebrew...\n'); await sleep(io, 900); io.out('Already up-to-date.\n'); return 0; }
        if (sub === 'list' || sub === 'ls') { let l = []; try { l = fs.list(brewDir).map(s => s.name); } catch (e) {} io.out(l.length ? '\x1b[1m==> Formulae\x1b[0m\n' + l.join('\n') + '\n' : ''); return 0; }
        if (sub === 'search') { const q = (args[1] || '').toLowerCase(); const r = Object.keys(FORMULAE).filter(k => k.indexOf(q) >= 0); io.out(r.length ? '\x1b[1m==> Formulae\x1b[0m\n' + r.join('\n') + '\n' : 'Error: No formulae or casks found for "' + q + '".\n'); return r.length ? 0 : 1; }
        if (sub === 'info') { const n = args[1]; if (!FORMULAE[n]) { io.err('Error: No available formula with the name "' + n + '".\n'); return 1; } io.out('\x1b[1m==> ' + n + ': stable ' + FORMULAE[n] + ' (bottled)\x1b[0m\nhttps://formulae.brew.sh/formula/' + n + '\n' + (fs.exists(brewDir + '/' + n) ? 'Installed\n' : 'Not installed\n') + 'License: MIT\n'); return 0; }
        if (sub === 'install' || sub === 'reinstall' || sub === 'upgrade') {
          const names = args.slice(1).filter(a => a[0] !== '-');
          if (!names.length) { io.err('Error: Invalid usage: This command requires at least 1 formula or cask argument.\n'); return 1; }
          for (const n of names) {
            const ver = FORMULAE[n] || '1.0.' + (n.length % 9);
            if (fs.exists(brewDir + '/' + n) && sub === 'install') { io.out('\x1b[33mWarning:\x1b[0m ' + n + ' ' + ver + ' is already installed and up-to-date.\nTo reinstall ' + ver + ', run:\n  brew reinstall ' + n + '\n'); continue; }
            io.out('\x1b[34m==>\x1b[0m \x1b[1mDownloading https://ghcr.io/v2/homebrew/core/' + n + '/manifests/' + ver + '\x1b[0m\n');
            await sleep(io, 500);
            io.out('######################################################################## 100.0%\n');
            io.out('\x1b[34m==>\x1b[0m \x1b[1mFetching ' + n + '\x1b[0m\n\x1b[34m==>\x1b[0m \x1b[1mDownloading https://ghcr.io/v2/homebrew/core/' + n + '/blobs/sha256:' + Math.random().toString(16).slice(2, 14) + '…\x1b[0m\n');
            for (let i = 1; i <= 4; i++) { if (io.aborted) return 130; await sleep(io, 260); }
            io.out('######################################################################## 100.0%\n');
            io.out('\x1b[34m==>\x1b[0m \x1b[1mPouring ' + n + '--' + ver + '.arm64_sequoia.bottle.tar.gz\x1b[0m\n');
            await sleep(io, 400);
            fs.mkdir(brewDir + '/' + n + '/' + ver + '/bin', { parents: true });
            fs.write('/opt/homebrew/bin/' + n, '#!/bin/sh\necho "' + n + ' ' + ver + '"\n', { parents: true });
            io.out('🍺  ' + brewDir + '/' + n + '/' + ver + ': ' + (20 + n.length * 7) + ' files, ' + (n.length * 1.3).toFixed(1) + 'MB\n');
          }
          return 0;
        }
        if (sub === 'uninstall' || sub === 'remove' || sub === 'rm') {
          for (const n of args.slice(1)) {
            if (!fs.exists(brewDir + '/' + n)) { io.err('Error: No such keg: ' + brewDir + '/' + n + '\n'); return 1; }
            fs.rm(brewDir + '/' + n, { recursive: true }); fs.rm('/opt/homebrew/bin/' + n, { force: true });
            io.out('Uninstalling ' + brewDir + '/' + n + '/' + (FORMULAE[n] || '1.0') + '... (' + (20 + n.length * 7) + ' files, ' + (n.length * 1.3).toFixed(1) + 'MB)\n');
          }
          return 0;
        }
        if (sub === 'config') { io.out('HOMEBREW_VERSION: 4.4.6\nORIGIN: https://github.com/Homebrew/brew\nHOMEBREW_PREFIX: /opt/homebrew\nCPU: octa-core 64-bit arm_ibiza\nmacOS: 15.1-arm64\nRosetta 2: false\n'); return 0; }
        io.err('Error: Unknown command: ' + sub + '\n'); return 1;
      },
      sw_vers(args, io) {
        const m = { '-productName': 'macOS', '-productVersion': '15.1', '-buildVersion': '24B83' };
        if (args[0] && m[args[0]]) { io.out(m[args[0]] + '\n'); return 0; }
        io.out('ProductName:\t\tmacOS\nProductVersion:\t\t15.1\nBuildVersion:\t\t24B83\n'); return 0;
      },
      async say(args, io) {
        const text = args.filter(a => a[0] !== '-').join(' ') || io.stdin || '';
        if (!text) return 0;
        try {
          if (window.speechSynthesis) {
            const u = new SpeechSynthesisUtterance(text); u.lang = /[一-龥]/.test(text) ? 'zh-CN' : 'en-US';
            speechSynthesis.speak(u);
            await new Promise(r => { u.onend = r; u.onerror = r; setTimeout(r, Math.min(15000, 300 + text.length * 180)); });
          }
        } catch (e) {}
        return 0;
      },
      pbcopy(args, io) { S.setTextClip(io.stdin || ''); return 0; },
      pbpaste(args, io) { io.out(S.getTextClip()); return 0; },
      defaults(args, io) {
        const [cmd, dom, key, ...rest] = args;
        const store = S.ctx.store.get('defaults', {}) || {};
        if (cmd === 'read') {
          if (!dom) { io.out('{\n    "com.apple.dock" = {...};\n    "com.apple.finder" = {...};\n}\n'); return 0; }
          const d = store[dom] || {};
          if (key) { if (!(key in d)) { io.err('\nThe domain/default pair of (' + dom + ', ' + key + ') does not exist\n'); return 1; } io.out(d[key] + '\n'); return 0; }
          io.out('{\n' + Object.keys(d).map(k => '    ' + k + ' = ' + d[k] + ';').join('\n') + '\n}\n'); return 0;
        }
        if (cmd === 'write' && dom && key) {
          let v = rest.filter(a => !/^-(bool|int|string|float)$/.test(a)).join(' ');
          (store[dom] = store[dom] || {})[key] = v; S.ctx.store.set('defaults', store);
          if (dom === 'com.apple.dock' && key === 'autohide') S.set('dockAutohide', /^(1|true|yes)$/i.test(v));
          if (dom === 'com.apple.dock' && key === 'tilesize') S.set('dockSize', Math.max(24, Math.min(110, +v || 50)));
          if (dom === 'com.apple.dock' && key === 'orientation') S.set('dockPos', ['left', 'bottom', 'right'].includes(v) ? v : 'bottom');
          if (dom === 'com.apple.finder' && key === 'AppleShowAllFiles') S.set('finderHidden', /^(1|true|yes)$/i.test(v));
          if (dom === 'NSGlobalDomain' && key === 'AppleInterfaceStyle') S.set('appearance', /dark/i.test(v) ? 'dark' : 'light');
          return 0;
        }
        if (cmd === 'delete' && dom) { if (store[dom]) { if (key) delete store[dom][key]; else delete store[dom]; S.ctx.store.set('defaults', store); } return 0; }
        io.err('Command line interface to a user\'s defaults.\nSyntax:\n\'defaults\' [-currentHost | -host <hostname>] followed by one of the following:\n  read                                 shows all defaults\n  read <domain>                        shows defaults for given domain\n  write <domain> <key> <value>         writes key for domain\n  delete <domain> [<key>]              deletes domain or a key in the domain\n');
        return 1;
      },
      async caffeinate(args, io) {
        const t = args.indexOf('-t'); const sec = t >= 0 ? +args[t + 1] || 0 : 0;
        S.caffeinated = true;
        const start = Date.now();
        while (!io.aborted && (!sec || Date.now() - start < sec * 1000)) await sleep(io, 200);
        S.caffeinated = false;
        return io.aborted ? 130 : 0;
      },
      system_profiler(args, io) {
        const t = args[0] || 'SPHardwareDataType';
        if (t === 'SPSoftwareDataType') { io.out('Software:\n\n    System Software Overview:\n\n      System Version: macOS 15.1 (24B83)\n      Kernel Version: Darwin 24.1.0\n      Boot Volume: Macintosh HD\n      Computer Name: ' + S.settings.computerName + '\n      User Name: ' + S.settings.userName + ' (' + S.settings.account + ')\n      Time since boot: ' + Math.floor(sys.uptime() / 60) + ' minutes\n\n'); return 0; }
        if (t === 'SPDisplaysDataType') { io.out('Graphics/Displays:\n\n    Apple M3:\n\n      Chipset Model: Apple M3\n      Type: GPU\n      Total Number of Cores: 10\n      Metal Support: Metal 3\n      Displays:\n        Color LCD:\n          Display Type: Built-in Liquid Retina Display\n          Resolution: 2560 x 1664 Retina\n\n'); return 0; }
        io.out('Hardware:\n\n    Hardware Overview:\n\n      Model Name: MacBook Air\n      Model Identifier: Mac15,12\n      Model Number: MRXN3CH/A\n      Chip: Apple M3\n      Total Number of Cores: 8 (4 performance and 4 efficiency)\n      Memory: 16 GB\n      System Firmware Version: 11881.41.5\n      OS Loader Version: 11881.41.5\n      Serial Number (system): BILIBILIOS2024M3\n      Hardware UUID: 0A1B2C3D-0000-4E5F-8A9B-0C1D2E3F4A5B\n      Activation Lock Status: Disabled\n\n');
        return 0;
      },
      osascript(args, io) {
        const src = args.slice(args.indexOf('-e') + 1).join(' ');
        let m = /display notification "([^"]*)"(?: with title "([^"]*)")?/.exec(src);
        if (m) { S.notify({ app: 'terminal', title: m[2] || '脚本编辑器', body: m[1] }); return 0; }
        m = /display dialog "([^"]*)"/.exec(src);
        if (m) { S.alert({ icon: S.icon('terminal', 64), title: m[1], buttons: ['好', { label: '取消', cancel: true }] }); io.out('button returned:好\n'); return 0; }
        m = /tell application "([^"]+)" to (activate|quit)/.exec(src);
        if (m) { const id = findApp(m[1]); if (!id) { io.err('execution error: 找不到应用程序"' + m[1] + '"。 (-2700)\n'); return 1; } m[2] === 'quit' ? S.quitApp(id) : S.openApp(id); return 0; }
        m = /set volume output volume (\d+)/.exec(src);
        if (m) { S.set('volume', Math.min(100, +m[1]) / 100); return 0; }
        io.err('0:' + src.length + ': syntax error: 在此复刻中只支持 display notification / display dialog / tell application … to activate|quit / set volume。 (-2741)\n');
        return 1;
      },
      pmset(args, io) { if (args[0] === '-g' && args[1] === 'batt') { io.out("Now drawing from 'Battery Power'\n -InternalBattery-0 (id=12345678)\t87%; discharging; 6:12 remaining present: true\n"); return 0; } if (args[0] === 'sleepnow') { S.sleep && S.sleep(); io.out('Sleeping now...\n'); return 0; } io.out('System-wide power settings:\nCurrently in use:\n standby              1\n displaysleep         2\n sleep                1\n powernap             1\n lowpowermode         ' + (S.settings.lowPower ? 1 : 0) + '\n'); return 0; },
      diskutil(args, io) { io.out('/dev/disk3 (synthesized):\n   #:                       TYPE NAME                    SIZE       IDENTIFIER\n   0:      APFS Container Scheme -                      +494.4 GB   disk3\n                                 Physical Store disk0s2\n   1:                APFS Volume Macintosh HD            11.2 GB    disk3s1\n   2:              APFS Snapshot com.apple.os.update-…   11.2 GB    disk3s1s1\n   3:                APFS Volume Preboot                 6.1 GB     disk3s2\n   4:                APFS Volume Recovery                1.0 GB     disk3s3\n   5:                APFS Volume Data                    126.3 GB   disk3s5\n   6:                APFS Volume VM                      20.5 KB    disk3s6\n\n'); return 0; },
      screencapture(args, io) { S.screenshot && S.screenshot(); return 0; },
      networksetup(args, io) { if (args[0] === '-getairportnetwork') { io.out(S.settings.wifi ? 'Current Wi-Fi Network: ' + S.settings.wifiName + '\n' : 'You are not associated with an AirPort network.\nWi-Fi power is currently off.\n'); return 0; } if (args[0] === '-setairportpower') { S.set('wifi', /on/i.test(args[2] || '')); return 0; } io.out('networksetup -getairportnetwork <device>\nnetworksetup -setairportpower <device> <on off>\n'); return 0; },
      mdfind(args, io) { const q = args.join(' ').toLowerCase(); if (!q) { io.err('mdfind: no query specified.\n'); return 1; } fs.walk('/Users/user', st => { if (st.name.toLowerCase().indexOf(q) >= 0) io.out(st.path + '\n'); }); return 0; },
      softwareupdate(args, io) { io.out('Software Update Tool\n\nFinding available software\nNo new software available.\n'); return 0; },
      scutil(args, io) { if (args[1] === 'ComputerName') { io.out(S.settings.computerName + '\n'); return 0; } if (args[1] === 'LocalHostName') { io.out(hostname() + '\n'); return 0; } io.out(hostname() + '\n'); return 0; }
    };

    S.makeTerm = function (container, o) {
      o = o || {};
      return OSSim.Term.create(container, Object.assign({
        fs, dialect: 'zsh', user: S.settings.account || 'user', host: hostname(), cwd: o.cwd || fs.home,
        banner: 'Last login: ' + lastLogin() + ' on ttys00' + (o.tty || 0),
        sys, commands
      }, o));
    };
    function lastLogin() {
      const d = new Date(S.bootTime);
      return OSSim.u.fmtDate(d, 'EEE MMM D HH:mm:ss').replace(/ (\d) /, '  $1 ');
    }
    S.termSys = sys;
  };
})();
