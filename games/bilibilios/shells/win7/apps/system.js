/* ===========================================================
   Win7 · 系统（计算机属性）与 Windows 体验指数 —— 控制面板页面
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const P = NS.cpPages = NS.cpPages || {};

  const DEF_WEI = { cpu: 7.4, mem: 7.5, gfx: 6.8, game: 6.8, disk: 5.9 };
  const wei = sys => Object.assign({}, DEF_WEI, sys.store.get('wei', {}));
  const base = w => Math.min(w.cpu, w.mem, w.gfx, w.game, w.disk).toFixed(1);
  const cpuName = 'Intel(R) Core(TM) i7 CPU       870  @ 2.93GHz   2.93 GHz';
  const ram = () => (navigator.deviceMemory ? Math.max(4, navigator.deviceMemory) : 8).toFixed(2) + ' GB';

  P.system = {
    title: '系统', parent: 'cat-sys', icon: 'computer',
    side: () => [['控制面板主页', 'home'], ['设备管理器', 'devices'], ['远程设置'], ['系统保护'], ['高级系统设置'], null, ['另请参阅'], ['操作中心', 'action'], ['Windows Update', 'update'], ['性能信息和工具', 'wei']],
    render(el, cp) {
      const sys = cp.sys, w = wei(sys);
      el.innerHTML = '<div class="sy">' + NS.cpHead('查看有关计算机的基本信息') +
        '<div class="sy-sec">Windows 版本</div><div class="sy-ver"><div class="sy-kv"><div>Windows 7 旗舰版</div><div>界面复刻学习作品（BiliBiliOS），与 Microsoft 公司无关。</div><div>Service Pack 1</div></div><div class="sy-logo">' + NS.flag.svg(72) + '<span class="wv-w">Windows</span><span class="wv-7">7</span></div></div>' +
        '<div class="sy-sec">系统</div><div class="sy-grid">' +
        '<span>分级:</span><span class="sy-wei"><b class="sy-tile">' + base(w) + '</b><a class="w7-link" data-p="wei">Windows 体验指数</a></span>' +
        '<span>处理器:</span><span>' + cpuName + '</span>' +
        '<span>安装内存(RAM):</span><span>' + ram() + '</span>' +
        '<span>系统类型:</span><span>64 位操作系统</span>' +
        '<span>笔和触摸:</span><span>' + (matchMedia('(pointer: coarse)').matches ? '可用于此显示器的完全触控支持' : '没有可用于此显示器的笔或触控输入') + '</span></div>' +
        '<div class="sy-sec">计算机名称、域和工作组设置</div><div class="sy-grid"><span>计算机名:</span><span>' + esc(sys.pcName()) + '</span><span>计算机全名:</span><span>' + esc(sys.pcName()) + '</span><span>计算机描述:</span><span></span><span>工作组:</span><span>WORKGROUP</span></div>' +
        '<a class="w7-link sy-chg">' + NS.icon('shield', 16) + '更改设置</a>' +
        '<div class="sy-sec">Windows 激活</div><div class="sy-grid"><span></span><span>Windows 已激活</span><span>产品 ID:</span><span>00426-OEM-8992662-00006</span></div></div>';
      el.querySelector('.sy-chg').onclick = () => NS.uac(sys, { name: '系统属性', icon: NS.icon('cp-system', 48), publisher: 'Microsoft Windows', path: 'C:\\Windows\\System32\\SystemPropertiesComputerName.exe' }).then(ok => { if (ok) renamePc(sys, cp); });
    }
  };

  P.wei = {
    title: '性能信息和工具', parent: 'system', icon: 'computer',
    side: () => [['控制面板主页', 'home'], ['管理启动程序'], ['调整视觉效果'], ['调整索引选项'], ['调整电源设置'], ['打开磁盘清理'], ['高级工具']],
    render(el, cp) {
      const sys = cp.sys, w = wei(sys);
      const rows = [['处理器:', '每秒计算', 'cpu'], ['内存 (RAM):', '每秒内存操作', 'mem'], ['图形:', 'Windows Aero 的桌面性能', 'gfx'], ['游戏图形:', '3D 商业和游戏图形性能', 'game'], ['主硬盘:', '磁盘数据传输速率', 'disk']];
      const low = Object.keys(DEF_WEI).reduce((a, k) => (w[k] < w[a] ? k : a), 'cpu');
      el.innerHTML = NS.cpHead('评估和提高计算机的性能') + '<div class="wi-top"><div class="wi-tb"><div class="wi-hd"><span>组件</span><span>评估项目</span><span>子分数</span><span>基础分数</span></div>' +
        rows.map((r, i) => '<div class="wi-r' + (r[2] === low ? ' low' : '') + '"><span>' + r[0] + '</span><span>' + r[1] + '</span><span class="wi-s">' + w[r[2]].toFixed(1) + '</span>' + (i === 0 ? '<span class="wi-base" style="grid-row:span 5"><b class="sy-tile big">' + base(w) + '</b><small>由最低分决定</small></span>' : '') + '</div>').join('') + '</div></div>' +
        '<p class="cp-sub" style="margin-top:12px">分数范围为 1.0 到 7.9。上次更新: ' + new Date(sys.store.get('weiTime', sys.bootTime)).toLocaleString('zh-CN', { hour12: false }) + '</p>' +
        '<div class="wi-act"><a class="w7-link">这些数字意味着什么?</a><button class="wi-run">' + NS.icon('shield', 16) + '重新运行评估</button></div>';
      el.querySelector('.wi-run').onclick = () => {
        sys.ui.dialog({
          title: 'Windows 体验指数', owner: cp.win, w: 420,
          render(b, dw, done) {
            b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:10px;padding:18px 20px"><b style="font-weight:400;color:#1e3287;font-size:14px">Windows 正在评估计算机的性能...</b><span class="st">正在评估处理器</span><div role="progressbar" class="animate"><div style="width:0%"></div></div></div><div class="w7-dlg-btns"><button class="no">取消</button></div></div>';
            const steps = ['正在评估处理器', '正在评估内存', '正在评估图形', '正在评估游戏图形', '正在评估主硬盘', '正在完成'];
            let i = 0;
            const bar = b.querySelector('[role=progressbar] div');
            const t = setInterval(() => {
              i++; bar.style.width = Math.min(100, i * 100 / steps.length) + '%';
              if (i < steps.length) b.querySelector('.st').textContent = steps[i];
              else {
                clearInterval(t);
                const r = v => Math.round(Math.min(7.9, Math.max(1, v + (Math.random() - 0.4) * 0.4)) * 10) / 10;
                sys.store.set('wei', { cpu: r(7.4), mem: r(7.5), gfx: r(6.8), game: r(6.8), disk: r(5.9) }); sys.store.set('weiTime', Date.now());
                done(true); cp.refresh();
              }
            }, 650);
            b.querySelector('.no').onclick = () => { clearInterval(t); done(null); };
          }
        });
      };
    }
  };

  /* 计算机名/域更改：1~15 个字符，字母数字和连字符；保存后提示重新启动 */
  function renamePc(sys, cp) {
    sys.ui.dialog({
      title: '计算机名/域更改', owner: cp.win, w: 380, h: 370, autoHeight: false, cancelValue: null,
      render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui"><div class="w7-dlg-main" style="flex-direction:column;gap:8px"><div>可以更改这台计算机的名称和成员身份。更改可能会影响网络资源的访问。</div>' +
          '<label>计算机名(C):<br><input type="text" class="pcn" maxlength="15" style="width:100%"></label><div>计算机全名:<br><b class="pcf"></b></div>' +
          '<fieldset><legend>隶属于</legend><div class="field-row"><input type="radio" checked id="pcw' + w.id + '"><label for="pcw' + w.id + '">工作组(W):</label></div><input type="text" value="WORKGROUP" disabled style="width:100%"></fieldset></div>' +
          '<div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button></div></div>';
        const inp = b.querySelector('.pcn'), full = b.querySelector('.pcf');
        inp.value = sys.pcName(); full.textContent = inp.value;
        inp.oninput = () => { full.textContent = inp.value.toUpperCase(); };
        setTimeout(() => { inp.focus(); inp.select(); }, 30);
        b.querySelector('.no').onclick = () => done(null);
        b.querySelector('.ok').onclick = () => {
          const v = inp.value.trim().toUpperCase();
          if (v === sys.pcName()) { done(null); return; }
          if (!/^[A-Z0-9][A-Z0-9-]{0,14}$/.test(v) || /^[0-9]+$/.test(v)) { sys.ui.msgbox({ title: '计算机名/域更改', icon: 'error', text: '新计算机名“' + v + '”无效。\n\n计算机名只能包含字母(A-Z)、数字(0-9)和连字符(-)，最多 15 个字符，且不能全是数字。', owner: w }); return; }
          sys.store.set('pcname', v);
          done(v);
          sys.ui.msgbox({ title: '计算机名/域更改', icon: 'info', text: '必须重新启动计算机才能应用这些更改。\n\n重新启动之前，请保存所有打开的文件并关闭所有程序。', buttons: ['立即重新启动(R)', '稍后重新启动(L)'] })
            .then(r => { if (r === '立即重新启动(R)') sys.session.shutdown('restart'); else cp.refresh && cp.refresh(); });
        };
      }
    });
  }

  NS.defineApp({ id: 'system', name: '系统', icon: 'system', exe: 'msinfo32', hidden: true, keywords: '系统 属性 计算机信息 体验指数', launch: (sys, a) => sys.launch('control', { page: a && a.page === 'wei' ? 'wei' : 'system' }) });
})();
