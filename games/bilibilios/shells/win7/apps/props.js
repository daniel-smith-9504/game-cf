/* ===========================================================
   Win7 · 文件 / 文件夹 / 驱动器 属性对话框
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;

  function pie(usedPct) {
    // 立体饼图：蓝色已用、洋红可用（Win7 驱动器属性风格）
    const a = usedPct * Math.PI * 2, cx = 60, cy = 30, rx = 56, ry = 26, d = 12;
    const x = cx + rx * Math.sin(a), y = cy - ry * Math.cos(a), large = usedPct > 0.5 ? 1 : 0;
    return '<svg width="124" height="76" viewBox="0 0 124 76"><defs>' +
      '<linearGradient id="pu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa9f0"/><stop offset="1" stop-color="#1c5fb5"/></linearGradient>' +
      '<linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08aec"/><stop offset="1" stop-color="#b03aaa"/></linearGradient></defs>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + d) + '" rx="' + rx + '" ry="' + ry + '" fill="#8a2a86"/>' +
      '<rect x="' + (cx - rx) + '" y="' + cy + '" width="' + rx * 2 + '" height="' + d + '" fill="#8a2a86"/>' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#pf)" stroke="#7a2276" stroke-width=".6"/>' +
      '<path d="M' + cx + ' ' + cy + ' L' + cx + ' ' + (cy - ry) + ' A' + rx + ' ' + ry + ' 0 ' + large + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Z" fill="url(#pu)" stroke="#123f7a" stroke-width=".6"/></svg>';
  }

  NS.defineApp({
    id: 'props', name: '属性', icon: 'file', hidden: true, noRecent: true,
    launch(sys, args) {
      const fs = sys.fs, F = sys.F;
      const p = args.path;
      const isDrive = /^[a-z]:\\?$/i.test(p || '');
      const st = fs.stat(p);
      if (!st && !isDrive) return;
      const binMeta = sys.store.get('bin', {});
      const binName = st && binMeta[st.name] ? binMeta[st.name] : null;
      const name = isDrive ? '' : (binName ? binName.name : st.name);
      const title = (isDrive ? F.driveName(p[0].toUpperCase()) : name) + ' 属性';
      sys.ui.dialog({
        title, w: 380, task: true, cls: 'w7-app-props',
        render(b, w, done) {
          w.setIcon && w.setIcon(NS.icon(isDrive ? 'drive-c' : F.iconOf(st, fs), 16));
          const tabs = isDrive ? ['常规', '硬件', '安全', '以前的版本'] : st.isDir ? ['常规', '安全', '以前的版本'] : ['常规', '安全', '详细信息', '以前的版本'];
          let det = null;   // 详细信息页用到的数据（文件）
          let html = '<div class="w7-dlg w7ui pp"><div class="pp-tabs">' + tabs.map((t, i) => '<span class="pp-tab' + (i ? '' : ' on') + '" data-i="' + i + '">' + t + '</span>').join('') + '</div><div class="pp-page">';
          if (isDrive) {
            const used = fs.usage('C:') + 23.8 * 1073741824, total = 100 * 1073741824, free = total - used;
            const gb = n => (n / 1073741824).toFixed(1) + ' GB';
            const bytes = n => Math.round(n).toLocaleString('en-US') + ' 字节';
            html += '<div class="pp-r pp-head">' + NS.icon('drive-c', 32) + '<input type="text" value="" placeholder=""></div><hr>' +
              '<div class="pp-g"><span>类型:</span><span>本地磁盘</span><span>文件系统:</span><span>NTFS</span></div><hr>' +
              '<div class="pp-g pp-sp"><span><i class="sw u"></i>已用空间:</span><span>' + bytes(used) + '</span><span>' + gb(used) + '</span>' +
              '<span><i class="sw f"></i>可用空间:</span><span>' + bytes(free) + '</span><span>' + gb(free) + '</span></div><hr>' +
              '<div class="pp-g pp-sp"><span>容量:</span><span>' + bytes(total) + '</span><span>' + gb(total) + '</span></div>' +
              '<div class="pp-pie">' + pie(used / total) + '<div>驱动器 C:</div><button class="pp-clean">磁盘清理(D)</button></div><hr>' +
              '<div class="field-row"><input type="checkbox" id="pc1' + w.id + '"><label for="pc1' + w.id + '">压缩此驱动器以节约磁盘空间(C)</label></div>' +
              '<div class="field-row"><input type="checkbox" id="pc2' + w.id + '" checked><label for="pc2' + w.id + '">除了文件属性外，还允许索引此驱动器上文件的内容(I)</label></div>';
          } else {
            const t = F.typeOf(Object.assign({}, st, binName ? { ext: F.ext(binName.name) } : {}));
            const m = st.isDir ? F.measure(fs, st.path) : null;
            const size = m ? m.size : st.size;
            const kb = n => (n < 1024 ? n + ' 字节' : F.fmtSize(n) + ' (' + n.toLocaleString('en-US') + ' 字节)');
            const onDisk = Math.ceil(size / 4096) * 4096;
            const dt = ms => { const d = new Date(ms); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日，' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); };
            const assoc = sys.store.get('assoc', {})[st.ext];
            const openWith = !st.isDir && (assoc || t.app) && NS.apps[assoc || t.app] ? NS.apps[assoc || t.app] : null;
            det = [['名称', name], ['项目类型', t.name], ['文件夹路径', binName ? binName.orig : fs.dirname(st.path)], ['创建日期', dt(st.ctime)], ['修改日期', dt(st.mtime)], ['大小', kb(size)], ['属性', 'A'], ['所有者', sys.pcName() + '\\' + F.USER], ['计算机', sys.pcName() + '（这台计算机）']];
            html += '<div class="pp-r pp-head">' + NS.icon(F.iconOf(st, fs), 32) + '<input type="text" class="pp-name" value="' + esc(name) + '"></div><hr>' +
              '<div class="pp-g">' + (st.isDir ? '<span>类型:</span><span>文件夹</span>' : '<span>文件类型:</span><span>' + esc(t.name) + (st.ext ? ' (.' + esc(st.ext) + ')' : '') + '</span>' +
                '<span>打开方式:</span><span class="pp-ow">' + (openWith ? NS.icon(openWith.icon, 16) + esc(openWith.name) : '未知应用程序') + '<button class="pp-chg">更改(C)...</button></span>') + '</div><hr>' +
              '<div class="pp-g"><span>位置:</span><span class="pp-loc">' + esc(binName ? binName.orig : fs.dirname(st.path)) + '</span><span>大小:</span><span>' + kb(size) + '</span>' +
              '<span>占用空间:</span><span>' + kb(onDisk) + '</span>' + (m ? '<span>包含:</span><span>' + m.files + ' 个文件，' + m.dirs + ' 个文件夹</span>' : '') + '</div><hr>' +
              '<div class="pp-g"><span>创建时间:</span><span>' + dt(st.ctime) + '</span>' + (st.isDir ? '' : '<span>修改时间:</span><span>' + dt(st.mtime) + '</span><span>访问时间:</span><span>' + dt(Date.now()) + '</span>') + '</div><hr>' +
              '<div class="pp-g"><span>属性:</span><span class="pp-attr"><span class="field-row"><input type="checkbox" id="pa1' + w.id + '"' + (st.isDir ? '' : '') + '><label for="pa1' + w.id + '">只读(R)</label></span><span class="field-row"><input type="checkbox" id="pa2' + w.id + '"' + (st.hidden ? ' checked' : '') + '><label for="pa2' + w.id + '">隐藏(H)</label></span><button>高级(D)...</button></span></div>';
          }
          html += '</div><div class="w7-dlg-btns" style="border:0"><button class="default pp-ok">确定</button><button class="pp-no">取消</button><button class="pp-ap" disabled>应用(A)</button></div></div>';
          b.innerHTML = html;
          /* 其它选项卡：安全（只读的权限表）、详细信息、以前的版本、硬件——都是真实内容 */
          const pgEl = b.querySelector('.pp-page');
          const pg0 = document.createElement('div'); pg0.className = 'pp-p0'; while (pgEl.firstChild) pg0.appendChild(pgEl.firstChild); pgEl.appendChild(pg0);
          const pgX = document.createElement('div'); pgX.className = 'pp-px'; pgX.hidden = true; pgEl.appendChild(pgX);
          const pc = esc(sys.pcName()), me = esc(F.USER);
          const objPath = isDrive ? p[0].toUpperCase() + ':\\' : (binName ? binName.orig + '\\' + binName.name : st.path);
          const tbl = (head, rows) => '<table class="pp-tbl"><tr>' + head.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table>';
          function page(nm) {
            if (nm === '安全') {
              const who = ['SYSTEM', 'Administrators (' + pc + '\\Administrators)', me + ' (' + pc + '\\' + me + ')', 'Users (' + pc + '\\Users)'];
              return '<div class="pp-x"><div>对象名称:　' + esc(objPath) + '</div><div class="pp-lbl">组或用户名(G):</div><div class="pp-users">' + who.map(u => '<div>' + NS.icon('cp-users', 16) + u + '</div>').join('') + '</div>' +
                '<div class="pp-lbl">' + me + ' 的权限(P)</div>' + tbl(['', '允许', '拒绝'], ['完全控制', '修改', '读取和执行', '读取', '写入'].map(x => [x, '✓', ''])) +
                '<p class="pp-note">您是此计算机的管理员，对此对象拥有完全控制权限。</p></div>';
            }
            if (nm === '以前的版本') return '<div class="pp-x"><div class="pp-r">' + NS.icon(isDrive ? 'drive-c' : F.iconOf(st, fs), 32) + '<span>以前的版本来自还原点或 Windows 备份。</span></div><div class="pp-lbl">' + (isDrive || st.isDir ? '文件夹版本(F):' : '文件版本(F):') + '</div>' +
              tbl(['名称', '修改日期', '位置'], []) + '<div class="pp-empty">没有可用的以前版本。</div></div>';
            if (nm === '详细信息') return '<div class="pp-x">' + tbl(['属性', '值'], (det || []).map(r => [r[0], esc(r[1])])) + '</div>';
            if (nm === '硬件') return '<div class="pp-x"><div class="pp-lbl">所有磁盘驱动器(D):</div>' + tbl(['名称', '类型'], [['BiliBiliOS Virtual Disk ATA Device', '磁盘驱动器'], ['BiliBiliOS DVD RW ATA Device', 'DVD/CD-ROM 驱动器']]) +
              '<div class="pp-lbl">设备属性</div><div class="pp-g"><span>制造商:</span><span>(标准磁盘驱动器)</span><span>位置:</span><span>位置 0 (Channel 0, 目标 0, Lun 0)</span><span>设备状态:</span><span>这个设备运转正常。</span></div></div>';
            return '';
          }
          const nameIn = b.querySelector('.pp-name');
          if (nameIn) nameIn.addEventListener('input', () => { b.querySelector('.pp-ap').disabled = false; });
          b.querySelectorAll('.pp-tab').forEach(tb => tb.onclick = () => {
            b.querySelectorAll('.pp-tab').forEach(x => x.classList.toggle('on', x === tb));
            const pg = b.querySelector('.pp-page');
            if (tb.getAttribute('data-i') !== '0') { pg0.hidden = true; pgX.innerHTML = page(tb.textContent); pgX.hidden = false; }
            else { pgX.hidden = true; pg0.hidden = false; }
          });
          const apply = () => {
            const n = nameIn && nameIn.value.trim();
            if (n && n !== name && !binName) {
              if (/[\\/:*?"<>|]/.test(n)) { sys.ui.msgbox({ title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符:\n\\ / : * ? " < > |', owner: w }); return false; }
              try { fs.mv(st.path, fs.norm(n, fs.dirname(st.path))); } catch (e) { sys.ui.msgbox({ title: '重命名', icon: 'error', text: String(e.message || e), owner: w }); return false; }
            }
            return true;
          };
          b.querySelector('.pp-ok').onclick = () => { if (apply()) done(true); };
          b.querySelector('.pp-no').onclick = () => done(null);
          b.querySelector('.pp-ap').onclick = e => { if (apply()) e.target.disabled = true; };
          /* 磁盘清理：真的清回收站 */
          const cl = b.querySelector('.pp-clean'); if (cl) cl.onclick = () => {
            const items = sys.bin.list(), bytes = items.reduce((a, x) => a + (x.size || 0), 0);
            if (!items.length) { sys.ui.msgbox({ title: '磁盘清理', icon: 'info', text: '磁盘清理已计算完 本地磁盘 (C:) 上可以释放的空间。\n\n没有可以清理的文件。', owner: w }); return; }
            sys.ui.msgbox({ title: '本地磁盘 (C:) 的磁盘清理', icon: 'question', inst: '可以释放 ' + F.fmtSize(Math.max(1, bytes)) + ' 的磁盘空间', text: '要删除的文件: 回收站（' + items.length + ' 项）\n\n确实要永久删除这些文件吗?', buttons: ['删除文件', '取消'], owner: w })
              .then(r => { if (r === '删除文件') { sys.bin.empty(); sys.emit('bin'); } });
          };
          /* 打开方式：选程序，写进文件关联（sys.open 按 assoc 打开） */
          const owEl = b.querySelector('.pp-ow');
          const pickApp = () => NS.openWith(sys, st, w).then(id => {
            if (!id || !owEl) return;
            owEl.innerHTML = NS.icon(NS.apps[id].icon, 16) + esc(NS.apps[id].name) + '<button class="pp-chg">更改(C)...</button>';
            owEl.querySelector('.pp-chg').onclick = pickApp;
          });
          const ch = b.querySelector('.pp-chg'); if (ch) ch.onclick = pickApp;
        }
      });
    },
    render() {}
  });

  /* 打开方式：从本机程序里选一个，写进文件关联（store.assoc，sys.open 按它打开）。返回 Promise<应用 id | null> */
  const OPEN_WITH = ['notepad', 'paint', 'photos', 'wmp', 'ie'];
  NS.openWith = function (sys, st, owner) {
    const list = OPEN_WITH.filter(id => NS.apps[id]);
    let sel = sys.store.get('assoc', {})[st.ext] || sys.F.typeOf(st).app;
    if (list.indexOf(sel) < 0) sel = null;
    return sys.ui.dialog({
      title: '打开方式', owner, w: 420, h: 400, autoHeight: false, cancelValue: null,
      render(b, w, done) {
        b.innerHTML = '<div class="w7-dlg w7ui ow"><div class="w7-dlg-main" style="flex-direction:column;gap:8px"><div>选择要用来打开此文件的程序:</div><div class="ow-f">文件: ' + esc(st.name) + '</div>' +
          '<div class="ow-list">' + list.map(id => '<div class="ow-it' + (id === sel ? ' sel' : '') + '" data-id="' + id + '">' + NS.icon(NS.apps[id].icon, 32) + '<span>' + esc(NS.apps[id].name) + '</span></div>').join('') + '</div>' +
          '<div class="field-row"><input type="checkbox" id="owa' + w.id + '" checked disabled><label for="owa' + w.id + '">始终使用选择的程序打开这种文件(A)</label></div></div>' +
          '<div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button></div></div>';
        const ok = () => {
          if (!sel) return;
          if (st.ext) { const a = sys.store.get('assoc', {}); a[st.ext] = sel; sys.store.set('assoc', a); }
          done(sel);
        };
        b.querySelectorAll('.ow-it').forEach(it => {
          it.onclick = () => { sel = it.getAttribute('data-id'); b.querySelectorAll('.ow-it').forEach(x => x.classList.toggle('sel', x === it)); };
          it.ondblclick = ok;
        });
        b.querySelector('.ok').onclick = ok;
        b.querySelector('.no').onclick = () => done(null);
      }
    });
  };
})();
