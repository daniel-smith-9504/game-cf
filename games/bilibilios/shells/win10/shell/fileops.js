/* ===========================================================
   Win10 · 文件操作：删除（进回收站）/ 剪贴板 / 粘贴 / 新建 / 重命名 / 快捷方式 / 压缩
   NS.mkFileOps(sys) 把方法挂到 sys 上
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;

  NS.mkFileOps = function (sys) {
    const fs = sys.fs, F = sys.F, em = sys.em;
    const err = (t, e) => sys.ui.msgbox({ title: t, icon: 'error', text: String(e && e.message || e) });

    /* Win10 默认删除到回收站时不再确认；Shift+Delete 永久删除要确认 */
    sys.deleteFiles = function (paths, owner, permanent) {
      paths = paths.filter(p => fs.exists(p));
      if (!paths.length) return Promise.resolve(false);
      const inBin = paths.every(p => p.toLowerCase().indexOf(F.P.bin.toLowerCase()) === 0);
      if (!permanent && !inBin && !sys.cfg().confirmDelete) {
        try { sys.bin.recycle(paths); } catch (e) { err('删除', e); }
        return Promise.resolve(true);
      }
      const one = paths.length === 1 ? fs.stat(paths[0]) : null;
      const text = permanent || inBin
        ? (one ? '确实要永久性地删除此' + (one.isDir ? '文件夹' : '文件') + '吗?\n\n' + one.name : '确实要永久删除这 ' + paths.length + ' 项吗?')
        : (one ? '确实要把此' + (one.isDir ? '文件夹' : '文件') + '放入回收站吗?\n\n' + one.name : '确实要将这 ' + paths.length + ' 项移动到回收站吗?');
      return sys.ui.msgbox({ title: one ? '删除' + (one.isDir ? '文件夹' : '文件') : '删除多个项目', icon: permanent ? 'warn' : 'question', text, buttons: ['是(Y)', '否(N)'], owner }).then(r => {
        if (r !== '是(Y)') return false;
        try { if (permanent || inBin) paths.forEach(p => fs.rm(p, { recursive: true })); else sys.bin.recycle(paths); } catch (e) { err('删除', e); }
        return true;
      });
    };
    sys.setClip = (op, paths) => { sys.clip = { op, paths: paths.slice() }; em.emit('clip', sys.clip); };
    sys.paste = function (dir) {
      const c = sys.clip; if (!c || !c.paths.length) return [];
      const out = [];
      c.paths.forEach(p => {
        const st = fs.stat(p); if (!st) return;
        let name = st.name;
        if (fs.exists(fs.norm(name, dir))) {
          if (c.op === 'cut' && fs.norm(fs.dirname(p)).toLowerCase() === fs.norm(dir).toLowerCase()) return;
          const dot = st.isDir ? -1 : name.lastIndexOf('.');
          const base = dot > 0 ? name.slice(0, dot) : name, ex = dot > 0 ? name.slice(dot) : '';
          name = fs.uniqueName(dir, base + ' - 副本', ex);
        }
        try {
          const dst = fs.norm(name, dir);
          if (c.op === 'cut') fs.mv(p, dst); else fs.cp(p, dst, { recursive: true });
          out.push(dst);
        } catch (e) { err(c.op === 'cut' ? '移动文件' : '复制文件', e.code === 'EINVAL' ? '目标文件夹是源文件夹的子文件夹。' : e); }
      });
      if (c.op === 'cut') { sys.clip = null; em.emit('clip', null); }
      return out;
    };
    sys.pasteShortcut = function (dir) {
      const c = sys.clip; if (!c) return;
      c.paths.forEach(p => { const st = fs.stat(p); if (!st) return; const n = fs.uniqueName(dir, F.stripExt(st.name) + ' - 快捷方式', '.lnk'); fs.write(fs.norm(n, dir), JSON.stringify({ target: st.path })); });
    };
    sys.createShortcut = function (path, dir) {
      const st = fs.stat(path); if (!st) return null;
      dir = dir || fs.dirname(path);
      const n = fs.uniqueName(dir, (st.isDir ? st.name : F.stripExt(st.name)) + ' - 快捷方式', '.lnk');
      const p = fs.norm(n, dir);
      fs.write(p, JSON.stringify({ target: st.path }));
      return p;
    };
    sys.newItem = function (dir, kind) {
      const mk = (base, ext, data) => { const n = fs.uniqueName(dir, base, ext); const p = fs.norm(n, dir); fs.write(p, data || ''); return p; };
      try {
        if (kind === 'folder') { const n = fs.uniqueName(dir, '新建文件夹'); fs.mkdir(fs.norm(n, dir)); return fs.norm(n, dir); }
        if (kind === 'txt') return mk('新建文本文档', '.txt');
        if (kind === 'bmp') {
          const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240);
          const n = fs.uniqueName(dir, '新建 BMP 图像', '.bmp'); const p = fs.norm(n, dir); fs.write(p, c.toDataURL('image/png'), { mime: 'image/bmp' }); return p;
        }
        if (kind === 'zip') return mk('新建 压缩(zipped)文件夹', '.zip', JSON.stringify({ zip: 1, items: {} }));
        if (kind === 'lnk') return mk('新建快捷方式', '.lnk', JSON.stringify({ app: 'explorer' }));
        if (NS.officeNew) { const o = NS.officeNew.find(x => x[0] === kind); if (o) return mk(o[2], '.' + kind, NS.officeContent(kind)); }
        if (kind === 'rtf') return mk('新建 RTF 文档', '.rtf', '');
        if (kind === 'contact') return mk('新建 联系人', '.txt', '姓名：\r\n电话：\r\n邮箱：\r\n');
      } catch (e) { err('新建', e); }
      return null;
    };
    sys.renameFile = function (path, newName) {
      newName = String(newName || '').trim();
      const st = fs.stat(path); if (!st || !newName || newName === st.name) return path;
      if (/[\\/:*?"<>|]/.test(newName)) { sys.ui.msgbox({ title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符:\n\\ / : * ? " < > |' }); return path; }
      const oldExt = st.isDir ? '' : F.ext(st.name), newExt = F.ext(newName);
      const dst = fs.norm(newName, fs.dirname(path));
      if (fs.exists(dst) && dst.toLowerCase() !== st.path.toLowerCase()) { sys.ui.msgbox({ title: '重命名', icon: 'warn', text: '此位置已经存在同名文件或文件夹“' + newName + '”。' }); return path; }
      const go = () => { try { fs.mv(st.path, dst); } catch (e) { err('重命名', e); return path; } return dst; };
      if (!st.isDir && oldExt !== newExt && sys.cfg().showExt) {
        sys.ui.msgbox({ title: '重命名', icon: 'warn', text: '如果改变文件扩展名，可能会导致文件不可用。\n\n确实要更改吗?', buttons: ['是(Y)', '否(N)'] }).then(r => { if (r === '是(Y)') go(); });
        return path;
      }
      return go();
    };
    /* 压缩：.zip 里存 JSON 树，资源管理器能"全部解压缩" */
    function packNode(p) {
      const st = fs.stat(p);
      if (!st.isDir) return { f: fs.read(p), m: st.mime };
      const o = { d: {} };
      fs.list(p, null, { hidden: true }).forEach(s => { o.d[s.name] = packNode(s.path); });
      return o;
    }
    sys.zip = function (paths, dir) {
      if (!paths.length) return null;
      const first = fs.stat(paths[0]);
      const items = {};
      paths.forEach(p => { const s = fs.stat(p); if (s) items[s.name] = packNode(s.path); });
      const n = fs.uniqueName(dir, first.isDir ? first.name : F.stripExt(first.name), '.zip');
      const dst = fs.norm(n, dir);
      fs.write(dst, JSON.stringify({ zip: 1, items }));
      return dst;
    };
    sys.unzipData = function (path) { try { const o = JSON.parse(fs.read(path)); return o && o.zip ? o.items : null; } catch (e) { return null; } };
    sys.unzip = function (path, dir) {
      const items = sys.unzipData(path);
      if (!items) { sys.ui.msgbox({ title: '压缩(zipped)文件夹', icon: 'error', text: 'Windows 无法打开文件夹。\n\n压缩(zipped)文件夹“' + path + '”无效。' }); return null; }
      dir = dir || fs.norm(F.stripExt(fs.basename(path)), fs.dirname(path));
      if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
      (function un(obj, into) {
        Object.keys(obj).forEach(k => {
          const v = obj[k], p = fs.norm(k, into);
          if (v.d) { if (!fs.exists(p)) fs.mkdir(p); un(v.d, p); } else fs.write(p, v.f, { mime: v.m });
        });
      })(items, dir);
      return dir;
    };
    sys.properties = function (path) { sys.launch('props', { path }); };
  };
})();
