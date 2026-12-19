/* Win11 · 文件操作：剪切/复制/粘贴/删除/新建/属性（桌面与资源管理器共用）  sys.fops */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;

  NS.NEW_TYPES = [
    { label: '文件夹', icon: 'folder', dir: true, base: '新建文件夹' },
    { label: '快捷方式', icon: 'file-exe', lnk: true, base: '新建快捷方式' },
    { label: '文本文档', icon: 'file-txt', ext: '.txt', base: '新建文本文档', data: '' },
    { label: 'Markdown 文档', icon: 'file-txt', ext: '.md', base: '新建 Markdown 文档', data: '' },
    { label: 'CSV 文件', icon: 'file-xls', ext: '.csv', base: '新建 CSV 文件', data: '' },
    { label: 'HTML 文档', icon: 'file-html', ext: '.html', base: '新建 HTML 文档', data: '<!DOCTYPE html>\r\n<html>\r\n<body>\r\n\r\n</body>\r\n</html>\r\n' }
  ];
  if (NS.officeNewTypes) { const o = NS.officeNewTypes(); if (o.length === 3) NS.NEW_TYPES.splice(2, 0, o[0], o[1]); NS.NEW_TYPES.splice(o.length === 3 ? 5 : 99, 0, ...o.slice(2)); }   // Word / PowerPoint / Excel（apps/office.js）

  NS.mkFileOps = function (sys) {
    const fs = sys.fs, F = sys.F;
    const fops = sys.fops = {};
    sys.setClip = (op, paths) => { sys.clip = { op, paths: paths.slice() }; sys.emit('clip', sys.clip); };
    fops.copy = paths => paths.length && sys.setClip('copy', paths);
    fops.cut = paths => paths.length && sys.setClip('cut', paths);
    fops.canPaste = () => !!(sys.clip && sys.clip.paths.some(p => fs.exists(p)));
    fops.paste = function (dir) {
      const c = sys.clip; if (!c) return [];
      const made = [];
      c.paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        const same = fs.dirname(st.path).toLowerCase() === fs.norm(dir).toLowerCase();
        if (c.op === 'cut' && same) { made.push(st.path); return; }
        if (st.isDir && (fs.norm(dir).toLowerCase() + '\\').indexOf(st.path.toLowerCase() + '\\') === 0) { sys.msgbox({ title: '目标文件夹', icon: 'error', text: '无法将文件夹复制到其自身的子文件夹中。' }); return; }
        const dot = st.isDir ? -1 : st.name.lastIndexOf('.');
        const base = dot > 0 ? st.name.slice(0, dot) : st.name, ex = dot > 0 ? st.name.slice(dot) : '';
        let name = st.name;
        if (fs.exists(fs.norm(name, dir))) name = fs.uniqueName(dir, base + (c.op === 'copy' ? ' - 副本' : ''), ex);
        const dst = fs.norm(name, dir);
        try { if (c.op === 'cut') fs.mv(st.path, dst); else fs.cp(st.path, dst, { recursive: true }); made.push(dst); } catch (e) { sys.msgbox({ title: '文件操作', icon: 'error', text: '无法完成操作：' + e.message }); }
      });
      if (c.op === 'cut') { sys.clip = null; sys.emit('clip', null); }
      return made;
    };
    fops.del = async function (paths, o) {
      o = o || {};
      if (!paths.length) return false;
      const perm = o.perm || paths.every(p => p.toLowerCase().indexOf(F.P.bin.toLowerCase()) === 0) || /^[a-z]:\\?$/i.test(paths[0]);
      if (perm) {
        const r = await sys.msgbox({ title: '删除多个项目', icon: 'warn', inst: '确定要永久删除' + (paths.length > 1 ? '这 ' + paths.length + ' 项吗？' : '“' + fs.basename(paths[0]) + '”吗？'), text: '', buttons: ['是', '否'], owner: o.owner });
        if (r !== '是') return false;
        paths.forEach(p => { try { fs.rm(p, { recursive: true, force: true }); } catch (e) {} });
        sys.emit('bin');
      } else sys.bin.recycle(paths);
      return true;
    };
    fops.newItem = function (dir, type) {
      if (type.lnk) return fops.newShortcut(dir);
      const name = type.dir ? fs.uniqueName(dir, type.base) : fs.uniqueName(dir, type.base, type.ext);
      const p = fs.norm(name, dir);
      if (type.dir) fs.mkdir(p); else fs.write(p, type.data || '');
      return p;
    };
    fops.newShortcut = async function (dir) {
      const t = await sys.dlg.prompt({ title: '创建快捷方式', text: '请键入项目的位置（路径、网址或程序名，如 notepad）：', ok: '下一页' });
      if (!t) return null;
      let data;
      if (/^(https?:|www\.)/i.test(t)) data = JSON.stringify({ app: 'edge', args: { url: t }, icon: 'edge' });
      else if (NS.apps[t.replace(/\.exe$/i, '')]) data = JSON.stringify({ app: t.replace(/\.exe$/i, '') });
      else if (fs.exists(t)) data = JSON.stringify({ target: fs.norm(t) });
      else { sys.msgbox({ title: '创建快捷方式', icon: 'error', text: '系统找不到“' + t + '”。请确认路径是否正确。' }); return null; }
      const p = fs.norm(fs.uniqueName(dir, fs.basename(t).replace(/\.exe$/i, '') + ' - 快捷方式', '.lnk'), dir);
      fs.write(p, data); return p;
    };
    fops.rename = function (p, name) {
      name = String(name || '').trim();
      if (!name || /[\\/:*?"<>|]/.test(name)) { sys.msgbox({ title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符：\n\\ / : * ? " < > |' }); return null; }
      const st = fs.stat(p); if (!st || st.name === name) return p;
      const dst = fs.norm(name, fs.dirname(p));
      if (fs.exists(dst)) { sys.msgbox({ title: '重命名', icon: 'error', text: '已存在同名的文件或文件夹。' }); return null; }
      fs.mv(p, dst); return dst;
    };
    fops.props = function (path, owner) {
      const st = fs.stat(path); if (!st) return;
      const m = st.isDir ? F.measure(fs, path) : null;
      const rows = [['类型', st.isDir ? '文件夹' : F.typeName(st)], ['位置', fs.dirname(path)], ['大小', F.fmtSize(m ? m.size : st.size) + (m ? '（' + m.files + ' 个文件，' + m.dirs + ' 个文件夹）' : '')],
        ['创建时间', F.fmtDate(st.ctime)], ['修改时间', F.fmtDate(st.mtime)]];
      return sys.dlg.dialog({
        title: st.name + ' 属性', owner, w: 400, h: 400,
        render(body, win, done) {
          body.innerHTML = '<div class="w11-dlg"><div class="dm col"><div style="display:flex;gap:12px;align-items:center">' + NS.icon(F.iconOf(st, fs), 40) + '<b style="font-size:16px;word-break:break-all">' + esc(st.name) + '</b></div>' +
            '<div class="w11-propg">' + rows.map(r => '<span>' + r[0] + ':</span><span>' + esc(r[1]) + '</span>').join('') + '</div></div>' +
            '<div class="db"><button class="w11-btn accent" data-ok>确定</button></div></div>';
          body.querySelector('[data-ok]').onclick = () => done(true);
        }
      });
    };
    fops.sortList = function (list, by) {
      const k = { name: (a, b) => a.name.localeCompare(b.name, 'zh'), size: (a, b) => a.size - b.size, type: (a, b) => F.typeName(a).localeCompare(F.typeName(b), 'zh'), date: (a, b) => b.mtime - a.mtime }[by || 'name'];
      return list.slice().sort((a, b) => (b.isDir - a.isDir) || k(a, b));
    };
  };
})();
