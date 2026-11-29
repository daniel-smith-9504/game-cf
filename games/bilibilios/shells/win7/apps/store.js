/* ===========================================================
   Win7 · 共享商店应用接入：注册 sa-<id> 应用、UAC 提示、安装向导、卸载
   安装包是下载文件夹里的 xxx-setup.exe（内容 "setup:<id>"）；双击 → UAC → 安装向导 → 出现在「所有程序」
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc, svgUrl } = OSSim.u;
  const S = OSSim.storeApps;
  const OSID = 'win7';
  const iconCache = {};

  NS.storeIconUrl = id => iconCache[id] || (iconCache[id] = svgUrl(S.icon(id, { size: 48, style: 'xp' })));
  NS.storeIcon = (id, s) => '<img class="w7-ico" width="' + s + '" height="' + s + '" src="' + NS.storeIconUrl(id) + '">';
  NS.setupName = id => id + '-setup.exe';

  const THEME = { dark: false, accent: '#3399ff', font: '"Segoe UI", "Microsoft YaHei", sans-serif', radius: 3, platform: 'win7' };

  /* ---------- 把目录里每个应用注册成 Win7 应用（未安装时在菜单里隐藏） ---------- */
  function register() {
    if (!S) return;
    S.list().forEach(a => {
      NS.defineApp({
        id: 'sa-' + a.id, name: a.name, icon: 'sa:' + a.id, menu: '', keywords: (a.short || '') + ' ' + (a.category || '') + ' ' + (a.desc || ''),
        get hidden() { return !S.isInstalled(OSID, a.id); },
        w: Math.min(a.w || 640, 900), h: Math.min((a.h || 480) + 30, 700), minW: a.minW || 320, minH: a.minH || 240, resizable: a.resizable !== false, single: true,
        render(body, api) {
          body.classList.add('w7-sa-host');
          const box = document.createElement('div'); box.className = 'w7-sa-box'; body.appendChild(box);
          let inst = null, dead = false;
          api.cleanup(() => { dead = true; if (inst && inst.destroy) inst.destroy(); });
          S.mount(a.id, box, {
            os: OSID, theme: THEME, fs: api.fs, setTitle: t => api.setTitle(t), close: () => api.close(),
            notify: (t, b) => api.msg({ title: t, icon: 'info', text: b || '' })
          }).then(r => { if (dead) { if (r && r.destroy) r.destroy(); } else inst = r; })
            .catch(e => { box.innerHTML = '<div style="padding:20px">无法启动该程序：' + esc(String(e && e.message || e)) + '</div>'; });
        }
      });
    });
  }
  /* NS.icon('sa:xxx') 使用商店图标 */
  const baseIcon = NS.icon;
  NS.icon = function (id, s) { return typeof id === 'string' && id.slice(0, 3) === 'sa:' ? NS.storeIcon(id.slice(3), s || 32) : baseIcon.apply(this, arguments); };
  const isSa = id => typeof id === 'string' && id.slice(0, 3) === 'sa:';
  NS.icon.url = (id, s) => isSa(id) ? NS.storeIconUrl(id.slice(3)) : baseIcon.url(id, s);
  NS.icon.hot = id => isSa(id) ? '#5aa9e8' : baseIcon.hot(id);
  NS.icon.has = id => isSa(id) || baseIcon.has(id);
  Object.defineProperty(NS.icon, 'ids', { get: () => baseIcon.ids });
  register();

  /* ---------- 用户帐户控制 ----------
     级别（store 'uacLevel'）：3 始终通知 / 2 仅程序更改时通知（默认，安全桌面）/ 1 同上但不降低桌面亮度 / 0 从不通知
     安全桌面：桌面"截图"变暗并冻结（滤镜 + 暂停动画），只有对话框能点、能接收键盘 */
  NS.uacLevel = sys => { const v = sys.store.get('uacLevel', 2); return v >= 0 && v <= 3 ? v : 2; };
  NS.uac = function (sys, o) {
    const lv = NS.uacLevel(sys);
    if (lv === 0) return Promise.resolve(true);
    return new Promise(resolve => {
      const secure = lv >= 2, root = sys.root;
      sys.ui.closeMenus();
      if (sys.start) sys.start.close();
      const el = document.createElement('div');
      el.className = 'w7-uac' + (secure ? ' secure' : '');
      el.innerHTML = '<div class="uac-win wm-win wm-active w7-dialog" role="dialog"><div class="w7-tbar"><span class="w7-tglow"><span class="w7-ttext">用户帐户控制</span></span>' +
        '<div class="w7-caps"><button class="w7-cb w7-close uac-x" data-tip="关闭"></button></div></div>' +
        '<div class="uac-body w7ui">' +
        '<div class="uac-band">' + NS.DLG_ICONS.shield + '<span>您要允许以下程序对此计算机进行更改吗?</span></div>' +
        '<div class="uac-prog"><div class="uac-ico">' + (o.icon || '') + '</div><table>' +
        '<tr><td>程序名称:</td><td><b>' + esc(o.name) + '</b></td></tr>' +
        '<tr><td>已验证的发布者:</td><td>' + esc(o.publisher || 'BiliBiliOS 软件库') + '</td></tr>' +
        '<tr><td>文件源:</td><td>此计算机上的硬盘驱动器</td></tr>' +
        '<tr class="uac-det" hidden><td>程序位置:</td><td>"' + esc(o.path || 'C:\\Windows\\System32\\' + o.name) + '"</td></tr></table></div>' +
        '<div class="uac-btns"><button class="uac-more"><i></i><span>显示详细信息(<u>D</u>)</span></button><button class="default uac-yes">是(<u>Y</u>)</button><button class="uac-no">否(<u>N</u>)</button></div>' +
        '<div class="uac-foot"><a class="w7-link uac-set" tabindex="0">更改这些通知的出现时间</a></div></div></div>';
      root.appendChild(el);
      if (secure) root.classList.add('w7-securedesk');
      const q = s => el.querySelector(s);
      const det = q('.uac-det'), more = q('.uac-more');
      const toggleDet = () => { det.hidden = !det.hidden; more.classList.toggle('open', !det.hidden); q('.uac-more span').innerHTML = (det.hidden ? '显示' : '隐藏') + '详细信息(<u>D</u>)'; };
      const focusables = () => Array.from(el.querySelectorAll('.uac-more, .uac-yes, .uac-no, .uac-set'));
      let done = false;
      const fin = v => {
        if (done) return; done = true;
        document.removeEventListener('keydown', cap, true); document.removeEventListener('keyup', cap, true); document.removeEventListener('focusin', trap, true);
        el.classList.add('out');
        setTimeout(() => { el.remove(); if (!root.querySelector('.w7-uac.secure')) root.classList.remove('w7-securedesk'); resolve(v); }, secure ? 180 : 0);
      };
      /* 安全桌面独占键盘：对话框外的按键一律吞掉；对话框内的按键不再冒泡到外壳（Win 键、Alt+Tab 等都无效） */
      const cap = e => {
        if (e.type === 'keydown') {
          const k = (e.key || '').toLowerCase();
          if (k === 'escape') { e.preventDefault(); e.stopPropagation(); fin(false); return; }
          if (e.altKey && (k === 'y' || k === 'n' || k === 'd')) { e.preventDefault(); e.stopPropagation(); if (k === 'd') toggleDet(); else fin(k === 'y'); return; }
          if (k === 'tab') {
            e.preventDefault(); e.stopPropagation();
            const f = focusables(), i = f.indexOf(document.activeElement);
            f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
            return;
          }
        }
        if (!el.contains(e.target)) { e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') q('.uac-yes').focus(); }
      };
      const trap = e => { if (!el.contains(e.target)) setTimeout(() => { if (!done) q('.uac-yes').focus(); }, 0); };
      document.addEventListener('keydown', cap, true);
      document.addEventListener('keyup', cap, true);
      document.addEventListener('focusin', trap, true);
      ['keydown', 'keyup'].forEach(t => el.addEventListener(t, e => e.stopPropagation()));
      el.addEventListener('contextmenu', e => e.preventDefault());
      q('.uac-yes').onclick = () => fin(true);
      q('.uac-no').onclick = () => fin(false);
      q('.uac-x').onclick = () => fin(false);
      more.onclick = toggleDet;
      const openSet = () => { fin(false); setTimeout(() => sys.launch('uacset'), secure ? 220 : 30); };
      q('.uac-set').onclick = openSet;
      q('.uac-set').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSet(); } });
      setTimeout(() => { if (!done) q('.uac-yes').focus(); }, 30);
    });
  };

  /* ---------- 用户帐户控制设置（控制面板 → 用户帐户 → 更改用户帐户控制设置；UAC 提示里的链接） ---------- */
  const UAC_LV = [
    ['从不通知', '从不通知我，在以下情况下：\n\n• 程序试图安装软件或更改我的计算机\n• 我更改了 Windows 设置', '不推荐。'],
    ['仅当程序尝试对我的计算机进行更改时通知我(不降低桌面亮度)', '• 我更改 Windows 设置时不通知我', '不推荐。仅当降低桌面亮度需要很长时间时才选择此选项。'],
    ['仅当程序尝试对我的计算机进行更改时通知我(默认)', '• 我更改 Windows 设置时不通知我', '如果使用熟悉的程序和访问熟悉的网站，则推荐使用此选项。'],
    ['始终通知', '在以下情况下始终通知我：\n\n• 程序试图安装软件或更改我的计算机\n• 我更改了 Windows 设置', '如果您定期安装新软件并访问不熟悉的网站，则推荐使用此选项。']
  ];
  NS.defineApp({
    id: 'uacset', name: '用户帐户控制设置', icon: 'shield', hidden: true, single: true, w: 640, h: 470, resizable: false, maximizable: false, center: true,
    keywords: 'UAC 用户帐户控制 通知',
    render(body, api) {
      const sys = api.sys;
      let lv = NS.uacLevel(sys);
      body.classList.add('w7ui');
      body.innerHTML = '<div class="uacs"><h2>选择何时通知您有关计算机更改的消息</h2><p>用户帐户控制有助于预防有害程序对您的计算机进行更改。</p>' +
        '<div class="uacs-main"><div class="uacs-sl"><div class="t">始终通知</div><div class="track"><i></i><i></i><i></i><i></i><b class="thumb"></b></div><div class="t">从不通知</div></div>' +
        '<div class="uacs-box"><b class="h"></b><div class="d"></div><div class="r"></div></div></div></div>' +
        '<div class="w7-dlg-btns"><button class="default ok">' + NS.DLG_ICONS.shield.replace('width="32" height="32"', 'width="14" height="14"') + ' 确定</button><button class="no">取消</button></div>';
      const q = s => body.querySelector(s);
      const track = q('.track'), thumb = q('.thumb');
      const draw = () => {
        thumb.style.top = ((3 - lv) * 33.33) + '%';
        q('.uacs-box .h').textContent = UAC_LV[lv][0];
        q('.uacs-box .d').textContent = UAC_LV[lv][1];
        q('.uacs-box .r').textContent = UAC_LV[lv][2];
      };
      const fromY = y => { const r = track.getBoundingClientRect(); lv = 3 - Math.max(0, Math.min(3, Math.round((y - r.top) / r.height * 3))); draw(); };
      track.addEventListener('pointerdown', e => {
        fromY(e.clientY);
        const mv = ev => fromY(ev.clientY), up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      });
      track.tabIndex = 0;
      track.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && lv < 3) { lv++; draw(); e.preventDefault(); }
        if (e.key === 'ArrowDown' && lv > 0) { lv--; draw(); e.preventDefault(); }
      });
      q('.ok').onclick = () => {
        const old = NS.uacLevel(sys);
        if (old === lv) { api.close(); return; }
        // 改设置本身也要经过 UAC（按旧级别）
        const go = () => { sys.store.set('uacLevel', lv); api.close(); };
        if (old === 3 || (old >= 1 && lv < old)) NS.uac(sys, { name: '用户帐户控制设置', icon: NS.icon('shield', 48), publisher: 'Microsoft Windows', path: 'C:\\Windows\\System32\\UserAccountControlSettings.exe' }).then(ok => { if (ok) go(); });
        else go();
      };
      q('.no').onclick = () => api.close();
      draw();
    }
  });

  /* ---------- 安装向导 ---------- */
  NS.runSetup = function (sys, id, path) {
    const a = S && S.get(id);
    if (!a) return sys.ui.msgbox({ title: '安装程序', icon: 'error', text: '此安装包已损坏，无法运行。' });
    const setup = () => NS.uac(sys, { name: NS.setupName(id), icon: NS.storeIcon(id, 48), publisher: a.developer, path }).then(ok => { if (ok) wizard(); });
    if (S.isInstalled(OSID, id)) {
      return sys.ui.msgbox({ title: a.name + ' 安装程序', icon: 'info', inst: a.name + ' 已经安装', text: '要重新安装吗？', buttons: ['重新安装(R)', '取消'] }).then(r => { if (r === '重新安装(R)') setup(); });
    }
    return setup();
    function wizard() {
      const dest = 'C:\\Program Files\\' + a.name;
      const st = { desk: true, step: 0, timer: 0 };
      sys.ui.dialog({
        title: a.name + ' 安装程序', icon: NS.icon('sa:' + id, 16), w: 520, h: 400, autoHeight: false, cls: 'w7-wiz', task: true, cancelValue: false,
        render(b, w, done) {
          const stop = () => clearInterval(st.timer);
          w.on && w.on('close', stop);
          const draw = () => {
            const s = st.step;
            const pages = [
              '<h2>欢迎使用 ' + esc(a.name) + ' 安装向导</h2><p>此向导将引导您完成 ' + esc(a.name) + ' ' + esc(a.version || '') + ' 的安装。</p><p>' + esc(a.desc || '') + '</p><p>建议在继续之前关闭所有其他应用程序。单击“下一步”继续。</p>',
              '<h2>许可协议</h2><textarea readonly style="width:100%;height:150px">本软件由 ' + esc(a.developer) + ' 提供，仅用于 BiliBiliOS 演示。\n\n您可以自由使用、复制本软件。本软件按“原样”提供，不提供任何形式的担保。</textarea><div class="field-row" style="margin-top:8px"><input type="checkbox" id="lic' + w.id + '"><label for="lic' + w.id + '">我接受许可协议(A)</label></div>',
              '<h2>选择安装位置</h2><p>安装程序将把 ' + esc(a.name) + ' 安装到以下文件夹：</p><input type="text" value="' + esc(dest) + '" style="width:100%" disabled><p>所需磁盘空间: ' + esc(a.size || '') + '</p><div class="field-row"><input type="checkbox" id="dk' + w.id + '"' + (st.desk ? ' checked' : '') + '><label for="dk' + w.id + '">创建桌面快捷方式(D)</label></div>',
              '<h2>正在安装</h2><p class="su-t">正在复制文件...</p><div class="su-bar"><i></i></div><p class="su-p">0%</p>',
              '<h2>已完成 ' + esc(a.name) + ' 安装向导</h2><p>' + esc(a.name) + ' 已安装在您的计算机上。可以在“开始”菜单的“所有程序”中找到它。</p><div class="field-row"><input type="checkbox" id="rn' + w.id + '" checked><label for="rn' + w.id + '">运行 ' + esc(a.name) + '(R)</label></div>'
            ];
            const last = s === 4, busy = s === 3;
            b.innerHTML = '<div class="w7-dlg w7ui wz"><div class="wz-head">' + NS.storeIcon(id, 32) + '<span>' + esc(a.name) + ' 安装程序</span></div><div class="wz-body">' + pages[s] + '</div>' +
              '<div class="w7-dlg-btns"><button class="wz-back"' + (s === 0 || busy || last ? ' disabled' : '') + '>&lt; 上一步(B)</button><button class="default wz-next"' + (busy ? ' disabled' : '') + '>' + (last ? '完成(F)' : s === 2 ? '安装(I)' : '下一步(N) &gt;') + '</button><button class="wz-no"' + (busy || last ? ' disabled' : '') + '>取消</button></div></div>';
            const q = x => b.querySelector(x);
            q('.wz-back').onclick = () => { st.step--; draw(); };
            q('.wz-no').onclick = () => sys.ui.msgbox({ title: a.name + ' 安装程序', icon: 'question', text: '确实要退出安装程序吗？', buttons: ['是(Y)', '否(N)'], owner: w, def: 1 }).then(r => { if (r === '是(Y)') { stop(); done(false); } });
            q('.wz-next').onclick = () => {
              if (s === 1 && !q('#lic' + w.id).checked) { sys.ui.msgbox({ title: a.name + ' 安装程序', icon: 'warn', text: '必须接受许可协议才能继续安装。', owner: w }); return; }
              if (s === 2) st.desk = q('#dk' + w.id).checked;
              if (last) { const run = q('#rn' + w.id).checked; done(true); if (run) sys.launch('sa-' + id); return; }
              st.step++; draw();
              if (st.step === 3) install();
            };
          };
          const install = () => {
            let p = 0; const steps = ['正在复制文件...', '正在注册组件...', '正在创建快捷方式...', '正在完成...'];
            st.timer = setInterval(() => {
              p += 4 + Math.random() * 7; if (p > 100) p = 100;
              const bar = b.querySelector('.su-bar i'); if (!bar) { clearInterval(st.timer); return; }
              bar.style.width = p + '%'; b.querySelector('.su-p').textContent = Math.floor(p) + '%'; b.querySelector('.su-t').textContent = steps[Math.min(3, Math.floor(p / 26))];
              if (p >= 100) { clearInterval(st.timer); finish(); }
            }, sys.ctx.fast ? 15 : 90);
          };
          const finish = () => {
            S.install(OSID, id).then(() => {
              const meta = sys.store.get('installMeta', {}); meta[id] = { time: Date.now(), desk: st.desk }; sys.store.set('installMeta', meta);
              if (st.desk) try { sys.fs.write(sys.F.P.desktop + '\\' + a.name + '.lnk', JSON.stringify({ app: 'sa-' + id, icon: 'sa:' + id })); } catch (e) {}
              st.step = 4; draw();
            });
          };
          draw();
        }
      });
    }
  };

  /* ---------- 卸载 ---------- */
  NS.uninstallStoreApp = function (sys, id, owner) {
    const a = S.get(id);
    return sys.ui.msgbox({ title: '程序和功能', icon: 'question', text: '确实要卸载 ' + a.name + ' 吗？', buttons: ['是(Y)', '否(N)'], owner }).then(r => {
      if (r !== '是(Y)') return false;
      return NS.uac(sys, { name: a.name + ' 卸载程序', icon: NS.storeIcon(id, 48), publisher: a.developer, path: 'C:\\Program Files\\' + a.name + '\\uninst.exe' });
    }).then(ok => {
      if (!ok) return false;
      sys.wm.findAll('sa-' + id).forEach(w => w.close(true));
      return Promise.resolve(S.uninstall(OSID, id)).then(() => {
        const meta = sys.store.get('installMeta', {}); delete meta[id]; sys.store.set('installMeta', meta);
        try { const p = sys.F.P.desktop + '\\' + a.name + '.lnk'; if (sys.fs.exists(p)) sys.fs.rm(p); } catch (e) {}
        return true;
      });
    });
  };
})();
