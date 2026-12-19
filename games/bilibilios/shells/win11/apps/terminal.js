/* Win11 · Windows 终端：PowerShell / 命令提示符 多标签（core/term.js） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const KINDS = { powershell: { n: 'Windows PowerShell', d: 'powershell', i: 'powershell' }, cmd: { n: '命令提示符', d: 'cmd', i: 'cmd' } };

  function mkTerm(sys, kind, host, cwd, onExit, onTitle) {
    const fs = sys.fs;
    const banner = kind === 'cmd' ? 'Microsoft Windows [版本 10.0.26100.2033]\n(c) Microsoft Corporation。保留所有权利。\n' : 'Windows PowerShell\n版权所有 (C) Microsoft Corporation。保留所有权利。\n\n安装最新的 PowerShell，了解新功能和改进！https://aka.ms/PSWindows\n';
    return OSSim.Term.create(host, {
      fs, dialect: KINDS[kind].d, user: sys.userName(), host: sys.pcName(), cwd: cwd || sys.F.HOME, banner, onExit, onTitle,
      sys: {
        os: 'Windows 11 专业版', kernel: '10.0.26100', arch: 'x64', hostname: sys.pcName(), winver: '7', cpu: 'BiliBiliOS Virtual CPU @ 3.40GHz', memory: 16 * 1073741824,
        uptime: () => Math.round((Date.now() - sys.bootTime) / 1000),
        processes: () => sys.wm.list().filter(w => !w.opts.dialog).map((w, i) => ({ pid: 4100 + i * 12, name: (w.app || 'app') + '.exe', user: sys.userName(), cpu: 1, mem: 40000 + i * 8000, cmd: w.title })).concat([{ pid: 4, name: 'System', user: 'SYSTEM', cpu: 0, mem: 1200 }, { pid: 880, name: 'explorer.exe', user: sys.userName(), cpu: 1, mem: 90000 }]),
        kill: pid => { const ws = sys.wm.list().filter((w, i) => 4100 + i * 12 === +pid); if (ws[0]) { ws[0].close(true); return true; } return false; },
        open: (target, o) => { o = o || {}; if (o.app && NS.apps[String(o.app).replace(/\.exe$/i, '')]) { sys.launch(String(o.app).replace(/\.exe$/i, ''), target ? { path: target } : {}); return true; } if (target) { sys.open(target); return true; } return false; },
        edit: path => { sys.launch('notepad', { path }); return true; },
        power: a => sys.power(a === 'restart' ? 'restart' : a === 'logoff' ? 'logoff' : 'shutdown')
      }
    });
  }

  NS.defineApp({
    id: 'terminal', name: '终端', icon: 'terminal', w: 860, h: 520, minW: 400, minH: 240, ctb: true, py: 'Z', keywords: 'terminal powershell cmd 终端 命令提示符',
    render(body, api) {
      const sys = api.sys; let tabs = [], cur = null, n = 0;
      body.innerHTML = '<div class="tm"><div class="tm-bar" data-wm-drag><div class="tm-tl"></div><button class="w11-ib tm-add" data-tip="新建标签页">' + NS.gl('add', 14) + '</button><button class="w11-ib tm-dd" data-tip="打开新选项卡下拉菜单">' + NS.gl('chev-d', 12) + '</button></div><div class="tm-body"></div></div>';
      const tl = body.querySelector('.tm-tl'), bd = body.querySelector('.tm-body');
      const draw = () => { tl.innerHTML = tabs.map(t => '<div class="tm-tab' + (t === cur ? ' on' : '') + '" data-id="' + t.id + '">' + NS.icon(KINDS[t.kind].i, 16) + '<span>' + esc(t.title) + '</span><button class="tm-x" data-x="' + t.id + '">' + NS.gl('close', 10) + '</button></div>').join(''); };
      function sel(t) { cur = t; tabs.forEach(x => x.el.style.display = x === t ? '' : 'none'); draw(); api.setTitle(t.title); setTimeout(() => t.term.focus(), 20); }
      function close(t) { const i = tabs.indexOf(t); tabs.splice(i, 1); try { t.term.dispose(); } catch (e) {} t.el.remove(); if (!tabs.length) return api.close(); if (cur === t) sel(tabs[Math.max(0, i - 1)]); else draw(); }
      function add(kind, cwd) {
        const t = { id: ++n, kind, title: KINDS[kind].n, el: document.createElement('div') };
        t.el.className = 'tm-pane'; bd.appendChild(t.el); tabs.push(t);
        t.term = mkTerm(sys, kind, t.el, cwd, () => close(t), s => { t.title = s || KINDS[kind].n; draw(); if (cur === t) api.setTitle(t.title); });
        sel(t);
      }
      body.addEventListener('click', e => {
        const x = e.target.closest('[data-x]'), tb = e.target.closest('.tm-tab');
        if (x) return close(tabs.find(t => t.id === +x.dataset.x));
        if (tb) return sel(tabs.find(t => t.id === +tb.dataset.id));
        if (e.target.closest('.tm-add')) return add(cur ? cur.kind : 'powershell', cur && cur.term.cwd);
        const dd = e.target.closest('.tm-dd');
        if (dd) api.ui.menu(Object.keys(KINDS).map(k => ({ label: KINDS[k].n, icon: NS.icon(KINDS[k].i, 16), action: () => add(k) })), { anchor: dd });
      });
      api.win.on('focus', () => cur && cur.term.focus());
      api.onClose(() => tabs.forEach(t => { try { t.term.dispose(); } catch (e) {} }));
      add(api.args.kind || 'powershell', api.args.cwd);
    }
  });
  ['cmd', 'powershell'].forEach(k => NS.defineApp({ id: k, name: KINDS[k].n, icon: KINDS[k].i, start: false, launch: (sys, a) => sys.launch('terminal', Object.assign({ kind: k }, a)) }));
})();
