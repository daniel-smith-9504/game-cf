/* OSSim · Android —— 文档 / 表格 / 幻灯片（共享办公引擎 OSSim.office，皮肤 gdocs，手机布局）
   先是 Material 风格文稿列表（轻点打开、长按删除/重命名、右下角 + 新建），进编辑器后"完成"回列表 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;
  const DOCS = '/storage/emulated/0/Documents';
  const DEFS = [
    { id: 'gdoc', kind: 'doc', name: '文档', py: 'wendang' },
    { id: 'gsheet', kind: 'sheet', name: '表格', py: 'biaoge' },
    { id: 'gslides', kind: 'slides', name: '幻灯片', py: 'huandengpian' }
  ];
  NS.officeAppOf = kind => (DEFS.find(d => d.kind === kind) || {}).id || null;
  const dataIcon = kind => { try { return OSSim.office.iconUrl(kind, 'gdocs', 96); } catch (e) { return ''; } };
  /* 注册自绘图标：art.appIcon 按 ICONS[id] 渲染 */
  DEFS.forEach(d => {
    NS.art.ICONS[d.id] = { bg: ['#ffffff', '#eef1f6'], g: () => '<image href="' + dataIcon(d.kind) + '" x="7" y="7" width="34" height="34"/>' };
  });
  const fmtT = t => { const d = new Date(t); return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  DEFS.forEach(d => {
    NS.defineApp({
      id: d.id, name: d.name, py: d.py, icon: d.id, small: 'description.f',
      render(view, api, args) {
        const { sys, ui, ic } = api, fs = sys.fs;
        let editor = null, unback = null, gone = false;
        view.innerHTML = '<div class="m-page of-home"><div class="m-topbar"><div class="of-title">' + esc(d.name) + '</div></div><div class="m-body scroll of-list"></div>' +
          '<button class="m-fab rp of-fab" title="新建">' + ic('add', 's32') + '</button></div>';
        const list = q('.of-list', view), page = q('.of-home', view);
        const files = () => { try { return fs.list(DOCS).filter(s => !s.isDir && OSSim.office.kindOfPath(s.name) === d.kind).sort((a, b) => b.mtime - a.mtime); } catch (e) { return []; } };
        function draw() {
          const fl = files();
          list.innerHTML = fl.length ? fl.map(s => '<div class="of-row rp" data-p="' + esc(s.path) + '"><img src="' + dataIcon(d.kind) + '"><div class="t"><b>' + esc(s.name) + '</b><span>' + fmtT(s.mtime) + '</span></div></div>').join('') :
            '<div class="of-empty">还没有' + esc(d.name) + '，点右下角“+”新建</div>';
        }
        function close() { if (editor) { editor.destroy(); editor = null; } const e = q('.of-edit', view); e && e.remove(); if (unback) { unback(); unback = null; } page.style.display = ''; draw(); }
        function openEditor(path) {
          page.style.display = 'none';
          const host = h('<div class="of-edit" style="position:absolute;left:0;right:0;bottom:0;top:var(--android-sb,44px);z-index:5;background:#fff"></div>');
          view.appendChild(host);
          OSSim.office.mount(host, {
            kind: d.kind, skin: 'gdocs', mobile: true, dark: false, appName: d.name, fs, path: path || null, dir: DOCS,
            onClose: () => close(), onSaved: () => {}
          }).then(a => { if (gone || !q('.of-edit', view)) { a.destroy(); return; } editor = a; }).catch(e => { console.error(e); api.toast('无法启动' + d.name); close(); });
          unback = api.onBack(() => { if (editor && editor.isDirty()) editor.close(); else close(); });
        }
        function create() {
          if (!fs.exists(DOCS)) fs.mkdir(DOCS, { parents: true });
          const ext = OSSim.office.EXT[d.kind];
          let name = fs.uniqueName(DOCS, '无标题' + d.name, '.' + ext);
          if (name.indexOf('.') < 0) name += '.' + ext;
          const p = DOCS + '/' + name;
          fs.write(p, OSSim.office.newContent(d.kind, d.name), { mime: 'application/json' });
          openEditor(p);
        }
        q('.of-fab', view).addEventListener('click', create);
        let lp = null, longed = false, p0 = null;
        list.addEventListener('pointerdown', e => { const r = e.target.closest('.of-row'); longed = false; if (!r) return; p0 = [e.clientX, e.clientY]; lp = setTimeout(() => { longed = true; rowMenu(r.dataset.p); }, 600); });
        // 手指按住时总会有细微抖动：移动超过 10px 才算滑动、取消长按
        list.addEventListener('pointermove', e => { if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 10) clearTimeout(lp); });
        ['pointerup', 'pointercancel'].forEach(t => list.addEventListener(t, () => { clearTimeout(lp); p0 = null; }));
        // 长按弹出菜单后，松手时浏览器补发的 click 会落在菜单遮罩上把菜单立刻关掉：吞掉它
        list.addEventListener('pointerup', () => { if (longed && sys.swallowClick) sys.swallowClick(); });
        list.addEventListener('click', e => { const r = e.target.closest('.of-row'); if (r && !longed) openEditor(r.dataset.p); });
        function rowMenu(p) {
          ui.dialog(view, { title: fs.basename(p), options: [{ label: '打开', value: 'open' }, { label: '重命名', value: 'rename' }, { label: '删除', value: 'del' }] }).then(v => {
            if (v === 'open') openEditor(p);
            else if (v === 'del') ui.dialog(view, { title: '删除“' + fs.basename(p) + '”？', text: '文件将被永久删除。', actions: [{ label: '取消', value: false }, { label: '删除', value: true, danger: true }] }).then(ok => { if (ok) { fs.rm(p); draw(); api.toast('已删除'); } });
            else if (v === 'rename') {
              const inp = h('<input class="of-inp" spellcheck="false">'); inp.value = fs.basename(p);
              ui.dialog(view, { title: '重命名', body: inp, actions: [{ label: '取消', value: false }, { label: '确定', value: true }] }).then(ok => {
                let n = inp.value.trim();
                if (!ok || !n || n === fs.basename(p)) return;
                if (/[\\/:*?"<>|]/.test(n)) { api.toast('文件名不能包含 \\ / : * ? " < > |'); return; }
                // 去掉了扩展名的话补回来，否则文件会从这个列表里消失
                if (!OSSim.office.kindOfPath(n)) n += '.' + OSSim.office.EXT[d.kind];
                if (fs.exists(DOCS + '/' + n)) { api.toast('已有同名文件'); return; }
                try { fs.mv(p, DOCS + '/' + n); draw(); } catch (e) { api.toast('重命名失败'); }
              });
              setTimeout(() => inp.focus(), 200);
            }
          });
        }
        draw();
        /* 从"文件"等应用打开某个文稿：应用已在后台运行时只会收到 args 事件（不会重新 render） */
        function openPath(p) {
          if (!p || !fs.isFile(p)) return;
          if (editor && editor.path === p) return;
          if (editor && editor.isDirty()) { editor.close().then(ok => { if (ok) openEditor(p); }); return; }
          if (editor || q('.of-edit', view)) close();
          openEditor(p);
        }
        if (args && args.path) openPath(args.path);
        api.on('args', a => { if (a && a.path) openPath(a.path); });
        api.on('resume', () => { if (!editor) draw(); });
        if (api.cleanup) api.cleanup(() => { gone = true; if (editor) editor.destroy(); });
      }
    });
  });
})();
