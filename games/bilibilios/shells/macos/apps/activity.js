/* ===========================================================
   macOS 应用 · 活动监视器（进程表按运行中的应用和窗口生成；CPU/内存/能耗/磁盘/网络 五个标签；底部统计和图表；退出进程）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, pad } = OSSim.u;
  const TABS = [['cpu', 'CPU'], ['mem', '内存'], ['energy', '能耗'], ['disk', '磁盘'], ['net', '网络']];
  const COLS = {
    cpu: [['name', '进程名称', 34], ['cpu', '% CPU', 10, 1], ['ctime', 'CPU 时间', 12], ['threads', '线程', 8, 1], ['wakes', '闲置唤醒', 10, 1], ['gpu', '% GPU', 8, 1], ['pid', 'PID', 8, 1], ['user', '用户', 10]],
    mem: [['name', '进程名称', 34], ['mem', '内存', 14, 1], ['threads', '线程', 8, 1], ['ports', '端口', 10, 1], ['pid', 'PID', 10, 1], ['user', '用户', 14]],
    energy: [['name', '应用名称', 40], ['eimp', '能耗影响', 14, 1], ['e12', '12 小时能耗', 14, 1], ['nap', '应用小憩', 12], ['sleep', '防止睡眠', 12]],
    disk: [['name', '进程名称', 36], ['bw', '写入字节', 14, 1], ['br', '读取字节', 14, 1], ['kind', '种类', 12], ['pid', 'PID', 10, 1], ['user', '用户', 14]],
    net: [['name', '进程名称', 36], ['sb', '发送字节', 14, 1], ['rb', '接收字节', 14, 1], ['sp', '发送数据包', 12, 1], ['rp', '接收数据包', 12, 1], ['pid', 'PID', 10, 1]]
  };
  const fmtMB = v => v >= 1024 ? (v / 1024).toFixed(2) + ' GB' : v.toFixed(1) + ' MB';
  const fmtB = v => v >= 1048576 ? (v / 1048576).toFixed(1) + ' MB' : v >= 1024 ? (v / 1024).toFixed(1) + ' KB' : Math.round(v) + ' 字节';

  NS.defineApp({
    id: 'activity', name: '活动监视器', icon: 'activity-monitor', bundle: '活动监视器.app', utility: true, procName: 'Activity Monitor', keywords: 'activity monitor 任务管理器 进程',
    titlebar: 'toolbar', w: 880, h: 600, minW: 640, minH: 360, single: true,
    about: { version: '10.14', build: '1144.60.2' },
    menus(api, S) {
      const A = api.am, has = !!(A && api.win);
      return [{ title: '文件', items: [{ label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] }, S.stdEditMenu(),
        { title: '显示', items: TABS.map(([k, n], i) => ({ label: n, key: '⌘' + (i + 1), checked: has && A.tab === k, disabled: !has, action: () => A.go(k) })).concat(['-', { label: '退出进程', key: '⌥⌘Q', disabled: !has || !A.sel, action: () => A.kill() }, { label: '获取进程信息', key: '⌘I', disabled: !has || !A.sel, action: () => A.info() }]) }];
    },
    render(body, api) {
      const S = api.shell;
      const A = api.am = { tab: 'cpu', sel: null, sort: { k: 'cpu', d: -1 }, q: '' };
      const hist = { cpu: Array(60).fill(0).map(() => [Math.random() * 8, Math.random() * 12]), mem: Array(60).fill(0).map(() => 52 + Math.random() * 4) };
      api.toolbar.innerHTML = '<div class="am-title"><b>活动监视器</b><span>所有进程</span></div>' +
        '<button class="mx-tbtn" data-a="kill" title="停止">' + NS.sym('xmark') + '</button><button class="mx-tbtn" data-a="info" title="信息">' + NS.sym('info') + '</button><button class="mx-tbtn" data-a="more">' + NS.sym('ellipsis-circle') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
        '<span class="mx-spacer"></span>' + NS.ui.segHtml(TABS.map(([v, label]) => ({ v, label })), 'cpu', 'class="am-tabs"') + '<span class="mx-spacer"></span><div class="mx-search am-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>';
      body.innerHTML = '<div class="am"><div class="am-table"></div><div class="am-foot"></div></div>';
      const tbl = body.querySelector('.am-table'), foot = body.querySelector('.am-foot');
      const rand = (seed, a, b) => { const x = Math.sin(seed * 9301 + Date.now() / 2000 | 0) * 10000; return a + (x - Math.floor(x)) * (b - a); };
      function procs() {
        const list = S.termSys.processes().map(p => {
          const appId = p.app, def = NS.apps[appId];
          const wins = appId ? S.wm.findAll(appId).length : 0;
          const cpu = p.app ? Math.max(0, (p.cpu || 0) + rand(p.pid, 0, 3) + wins * .6) : rand(p.pid, 0, p.name === 'WindowServer' ? 9 : p.name === 'kernel_task' ? 6 : 1.2);
          const mem = p.app ? 80 + wins * 60 + rand(p.pid, 10, 120) + (appId === 'safari' ? 380 : appId === 'photos' ? 240 : 0) : (p.name === 'WindowServer' ? 420 : p.name === 'kernel_task' ? 1100 : rand(p.pid, 4, 60));
          return { pid: p.pid, name: def ? def.name : p.name, app: appId, icon: def ? def.icon : null, user: p.user || 'root', cpu, mem, threads: Math.round(rand(p.pid + 1, 3, p.app ? 40 : 12)), ports: Math.round(rand(p.pid + 2, 40, 900)),
            ctime: Math.floor(rand(p.pid + 3, 1, 600)), wakes: Math.round(rand(p.pid + 4, 0, 30)), gpu: p.name === 'WindowServer' ? rand(1, 3, 12) : 0, eimp: cpu * .8, e12: cpu * .5 + 1, nap: p.app ? '是' : '-', sleep: appId === 'music' ? '是' : '否',
            bw: rand(p.pid + 5, 0, 5e6), br: rand(p.pid + 6, 0, 2e7), kind: p.app ? '64 位' : 'Apple', sb: rand(p.pid + 7, 0, 3e6), rb: rand(p.pid + 8, 0, 9e6), sp: Math.round(rand(p.pid + 9, 0, 5000)), rp: Math.round(rand(p.pid + 10, 0, 9000)) };
        });
        return list.filter(p => !A.q || p.name.toLowerCase().indexOf(A.q.toLowerCase()) >= 0);
      }
      function cell(p, k) {
        if (k === 'name') return (p.icon ? '<span class="am-ic">' + NS.iconSvg(p.icon, { size: 16 }) + '</span>' : '<span class="am-ic"></span>') + esc(p.name);
        if (k === 'cpu' || k === 'gpu' || k === 'eimp' || k === 'e12') return p[k].toFixed(1);
        if (k === 'mem') return fmtMB(p.mem);
        if (k === 'ctime') return Math.floor(p.ctime / 60) + ':' + pad(p.ctime % 60) + '.' + pad(p.pid % 100);
        if (['bw', 'br', 'sb', 'rb'].includes(k)) return fmtB(p[k]);
        return esc(String(p[k]));
      }
      function render() {
        const cols = COLS[A.tab], list = procs();
        const k = cols.some(c => c[0] === A.sort.k) ? A.sort.k : cols[1][0];
        list.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * A.sort.d);
        const st = tbl.scrollTop;
        tbl.innerHTML = '<table class="mx-table am-t"><colgroup>' + cols.map(c => '<col style="width:' + c[2] + '%">').join('') + '</colgroup><thead><tr>' + cols.map(c => '<th data-k="' + c[0] + '" class="' + (c[3] ? 'am-r' : '') + (c[0] === k ? ' am-sorted' : '') + '">' + c[1] + (c[0] === k ? '<span>' + NS.symSvg(A.sort.d < 0 ? 'chev-down' : 'chev-updown', 8) + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
          list.map(p => '<tr data-pid="' + p.pid + '" class="' + (A.sel === p.pid ? 'mx-sel' : '') + '">' + cols.map(c => '<td class="' + (c[3] ? 'am-r' : '') + '">' + cell(p, c[0]) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
        tbl.scrollTop = st;
        renderFoot(list);
        A.list = list;
      }
      function renderFoot(list) {
        if (A.tab === 'cpu' || A.tab === 'energy') {
          const tot = Math.min(95, list.reduce((a, p) => a + p.cpu, 0) / 8);
          const sys = tot * .4, usr = tot * .6;
          hist.cpu.push([sys, usr]); hist.cpu.shift();
          foot.innerHTML = '<div class="am-stats"><div><span>系统：</span><b style="color:#ff3b30">' + sys.toFixed(2) + '%</b></div><div><span>用户：</span><b style="color:#007aff">' + usr.toFixed(2) + '%</b></div><div><span>闲置：</span><b>' + (100 - tot).toFixed(2) + '%</b></div></div>' +
            '<div class="am-graph"><div class="am-gt">CPU 负载</div><svg viewBox="0 0 120 50" preserveAspectRatio="none">' + hist.cpu.map((v, i) => '<rect x="' + (i * 2) + '" y="' + (50 - v[0] / 2 - v[1] / 2) + '" width="1.6" height="' + (v[1] / 2) + '" fill="#007aff"/><rect x="' + (i * 2) + '" y="' + (50 - v[0] / 2) + '" width="1.6" height="' + (v[0] / 2) + '" fill="#ff3b30"/>').join('') + '</svg></div>' +
            '<div class="am-stats"><div><span>线程：</span><b>' + (1800 + list.length * 12) + '</b></div><div><span>进程：</span><b>' + (430 + list.length) + '</b></div></div>';
        } else if (A.tab === 'mem') {
          const used = list.reduce((a, p) => a + p.mem, 0) / 1024 + 6.2;
          hist.mem.push(Math.min(90, used / 16 * 100)); hist.mem.shift();
          foot.innerHTML = '<div class="am-graph"><div class="am-gt">内存压力</div><svg viewBox="0 0 120 50" preserveAspectRatio="none"><path d="M0 50 ' + hist.mem.map((v, i) => 'L' + (i * 2) + ' ' + (50 - v / 2.2)).join(' ') + ' L118 50Z" fill="rgba(52,199,89,.7)" stroke="#34c759"/></svg></div>' +
            '<div class="am-stats"><div><span>物理内存：</span><b>16.00 GB</b></div><div><span>已使用内存：</span><b>' + used.toFixed(2) + ' GB</b></div><div><span>已缓存文件：</span><b>3.84 GB</b></div><div><span>已使用的交换：</span><b>0 字节</b></div></div>' +
            '<div class="am-stats"><div><span>App 内存：</span><b>' + (used * .55).toFixed(2) + ' GB</b></div><div><span>联动内存：</span><b>' + (used * .2).toFixed(2) + ' GB</b></div><div><span>被压缩：</span><b>' + (used * .1).toFixed(2) + ' GB</b></div></div>';
        } else {
          const r = list.reduce((a, p) => a + (A.tab === 'disk' ? p.br : p.rb), 0), w = list.reduce((a, p) => a + (A.tab === 'disk' ? p.bw : p.sb), 0);
          foot.innerHTML = '<div class="am-stats"><div><span>' + (A.tab === 'disk' ? '读取' : '接收') + '：</span><b>' + fmtB(r) + '</b></div><div><span>' + (A.tab === 'disk' ? '写入' : '发送') + '：</span><b>' + fmtB(w) + '</b></div></div>' +
            '<div class="am-graph"><div class="am-gt">' + (A.tab === 'disk' ? '数据' : '数据包') + '</div><svg viewBox="0 0 120 50" preserveAspectRatio="none">' + Array.from({ length: 60 }, (_, i) => '<rect x="' + (i * 2) + '" y="' + (25 - Math.random() * 20) + '" width="1.6" height="' + (Math.random() * 20) + '" fill="#007aff"/><rect x="' + (i * 2) + '" y="25" width="1.6" height="' + (Math.random() * 15) + '" fill="#ff3b30"/>').join('') + '</svg></div>' +
            '<div class="am-stats"><div><span>' + (A.tab === 'disk' ? '读取/秒' : '接收/秒') + '：</span><b>' + fmtB(r / 600) + '</b></div><div><span>' + (A.tab === 'disk' ? '写入/秒' : '发送/秒') + '：</span><b>' + fmtB(w / 600) + '</b></div></div>';
        }
      }
      A.go = t => { A.tab = t; api.toolbar.querySelectorAll('.am-tabs button').forEach(b => b.classList.toggle('mx-on', b.dataset.v === t)); render(); api.refreshMenus(); };
      A.kill = async () => {
        const p = (A.list || []).find(x => x.pid === A.sel); if (!p) return;
        const r = await api.alert({ icon: p.icon ? S.icon(p.icon, 64) : S.icon('activity-monitor', 64), title: '你确定要退出此进程吗？', message: '"' + p.name + '"', buttons: [{ label: '退出', primary: true }, { label: '取消', cancel: true }, '强制退出'] });
        if (r.index === 0 || r.index === 2) {
          if (!S.termSys.kill(p.pid, p)) api.alert({ icon: S.icon('activity-monitor', 64), title: '无法退出"' + p.name + '"', message: '这是系统进程，复刻中不允许退出。' });
          A.sel = null; render();
        }
      };
      A.info = () => { const p = (A.list || []).find(x => x.pid === A.sel); if (p) api.alert({ icon: p.icon ? S.icon(p.icon, 64) : S.icon('activity-monitor', 64), title: p.name + '（' + p.pid + '）', message: '父进程：launchd (1)\n用户：' + p.user + '\n% CPU：' + p.cpu.toFixed(1) + '\n真实内存大小：' + fmtMB(p.mem) + '\n线程：' + p.threads }); };
      api.toolbar.addEventListener('click', e => {
        const t = e.target.closest('.am-tabs > button'); if (t) { A.go(t.dataset.v); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'kill') A.kill(); else if (b.dataset.a === 'info') A.info();
        else api.menu([{ label: '对进程取样', disabled: true }, { label: '运行系统诊断', disabled: true }, '-', { label: '所有进程', checked: true }, { label: '我的进程' }, { label: '系统进程' }, { label: '活跃进程' }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
      });
      tbl.addEventListener('click', e => {
        const th = e.target.closest('th[data-k]'); if (th) { const k = th.dataset.k; A.sort = { k, d: A.sort.k === k ? -A.sort.d : (k === 'name' || k === 'user' ? 1 : -1) }; render(); return; }
        const tr = e.target.closest('tr[data-pid]'); if (tr) { A.sel = +tr.dataset.pid; tbl.querySelectorAll('tr[data-pid]').forEach(x => x.classList.toggle('mx-sel', x === tr)); api.refreshMenus(); }
      });
      tbl.addEventListener('dblclick', e => { if (e.target.closest('tr[data-pid]')) A.info(); });
      const si = api.toolbar.querySelector('input');
      si.addEventListener('input', () => { A.q = si.value.trim(); render(); });
      si.addEventListener('keydown', e => e.stopPropagation());
      api.interval(render, 2000);
      api.sub('running', render);
      render();
    }
  });
})();
