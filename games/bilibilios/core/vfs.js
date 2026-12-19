/* ===========================================================
   OSSim 内核 · vfs.js —— 虚拟文件系统
   const fs = await OSSim.VFS.open({ ns:'macos', style:'posix', home:'/Users/user', seed:{...} })
   · style 'posix'：/home/user/a.txt ，大小写敏感
   · style 'win'  ：C:\Users\用户\a.txt ，大小写不敏感，根下一层是盘符 'C:' 'D:'
   · seed：目录 = 普通对象，文件 = 字符串，或 { $file:true, data, mime }
   · 每个 ns 一棵树，存 IndexedDB 键 fs:<ns>；树结构统一，将来"系统合并"可直接挂载到同一棵树
   错误：throw new OSSim.VFS.Error(code, path)，code ∈ ENOENT EEXIST ENOTDIR EISDIR ENOTEMPTY EINVAL EACCES
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;

  class VFSError extends Error {
    constructor(code, path, extra) {
      super(code + ': ' + path + (extra ? ' (' + extra + ')' : ''));
      this.code = code; this.path = path;
    }
  }

  const now = () => Date.now();
  function mkDir(name) { const t = now(); return { t: 'd', n: name, c: {}, m: t, ct: t }; }
  function mkFile(name, data, mime) { const t = now(); const f = { t: 'f', n: name, d: data == null ? '' : String(data), m: t, ct: t }; if (mime) f.mime = mime; return f; }

  /* 种子：目录对象里的 $hidden:true、文件 { $file:true, hidden:true } 表示隐藏（Windows 隐藏属性） */
  function fromSeed(name, seed) {
    if (typeof seed === 'string') return mkFile(name, seed);
    if (seed && seed.$file) { const f = mkFile(name, seed.data, seed.mime); if (seed.hidden) f.h = 1; return f; }
    const d = mkDir(name);
    if (seed && seed.$hidden) d.h = 1;
    Object.keys(seed || {}).forEach(k => { if (k === '$hidden') return; d.c[k] = fromSeed(k, seed[k]); });
    return d;
  }

  function sizeOf(node) {
    if (node.t !== 'f') return 0;
    const d = node.d || '';
    const m = /^data:[^,]*;base64,/.exec(d);
    if (m) return Math.floor((d.length - m[0].length) * 3 / 4);
    let n = 0; for (let i = 0; i < d.length; i++) { const c = d.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : 3; }
    return n;
  }

  function guessMime(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    return ({
      txt: 'text/plain', md: 'text/markdown', log: 'text/plain', ini: 'text/plain', cfg: 'text/plain', conf: 'text/plain',
      js: 'text/javascript', json: 'application/json', html: 'text/html', htm: 'text/html', css: 'text/css', py: 'text/x-python',
      sh: 'text/x-shellscript', c: 'text/x-c', cpp: 'text/x-c++', rtf: 'text/rtf', csv: 'text/csv', xml: 'text/xml',
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp',
      mp3: 'audio/mpeg', wav: 'audio/wav', wma: 'audio/x-ms-wma', mp4: 'video/mp4', wmv: 'video/x-ms-wmv', avi: 'video/x-msvideo',
      pdf: 'application/pdf', zip: 'application/zip', exe: 'application/x-msdownload', doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', dmg: 'application/x-apple-diskimage',
      app: 'application/x-apple-app', deb: 'application/vnd.debian.binary-package', apk: 'application/vnd.android.package-archive',
      lnk: 'application/x-ms-shortcut'
    })[ext] || 'application/octet-stream';
  }

  function create(opts, tree) {
    const style = opts.style === 'win' ? 'win' : 'posix';
    const win = style === 'win';
    const sep = win ? '\\' : '/';
    const em = new OSSim.Emitter();
    const key = 'fs:' + opts.ns;
    let root = tree;

    const save = OSSim.u.debounce(() => {
      if (opts.persist === false) return;
      OSSim.kv.set(key, { v: 1, style, root }).catch(() => {});
    }, 300);
    window.addEventListener('pagehide', () => save.flush());

    /* ---------- 路径 ---------- */
    const home = opts.home || (win ? 'C:\\Users\\用户' : '/home/user');

    function split(path, cwd) {
      path = String(path == null ? '' : path);
      cwd = cwd || home;
      if (!win) {
        if (path === '~' || path.indexOf('~/') === 0) path = home + path.slice(1);
        const abs = path[0] === '/';
        const parts = (abs ? [] : split0(cwd)).concat(path.split('/'));
        return resolveDots(parts);
      }
      path = path.replace(/\//g, '\\');
      if (path === '~' || path.indexOf('~\\') === 0) path = home + path.slice(1);
      let parts;
      if (/^[a-z]:/i.test(path)) {
        const drive = path.slice(0, 2).toUpperCase();
        const rest = path.slice(2);
        // "C:foo" 视为相对于该盘根（简化）
        parts = [drive].concat(rest.split('\\'));
      } else if (path[0] === '\\') {
        const cw = split0(cwd);
        parts = [cw[0] || 'C:'].concat(path.split('\\'));
      } else {
        parts = split0(cwd).concat(path.split('\\'));
      }
      return resolveDots(parts, true);
    }
    function split0(abs) { // 已是绝对路径的规范拆分
      if (!win) return abs.split('/').filter(Boolean);
      const p = abs.replace(/\//g, '\\').split('\\').filter(Boolean);
      if (p[0]) p[0] = p[0].toUpperCase();
      return p;
    }
    function resolveDots(parts, keepDrive) {
      const out = [];
      parts.forEach((p, i) => {
        if (!p || p === '.') return;
        if (p === '..') { if (out.length > (keepDrive ? 1 : 0)) out.pop(); return; }
        out.push(p);
      });
      return out;
    }
    function joinParts(parts) {
      if (!win) return '/' + parts.join('/');
      if (!parts.length) return '';
      return parts[0] + '\\' + parts.slice(1).join('\\');
    }
    function norm(path, cwd) { return joinParts(realParts(split(path, cwd))); }
    /* 用树中真实大小写替换（win 大小写不敏感时） */
    function realParts(parts) {
      if (!win) return parts;
      const out = []; let n = root;
      for (let i = 0; i < parts.length; i++) {
        const c = n && n.t === 'd' ? child(n, parts[i]) : null;
        out.push(c ? c.n : parts[i]);
        n = c;
      }
      return out;
    }
    function child(dir, name) {
      if (!dir || dir.t !== 'd') return null;
      if (Object.prototype.hasOwnProperty.call(dir.c, name)) return dir.c[name];
      if (win) {
        const low = name.toLowerCase();
        for (const k in dir.c) if (k.toLowerCase() === low) return dir.c[k];
      }
      return null;
    }
    function childKey(dir, name) {
      if (Object.prototype.hasOwnProperty.call(dir.c, name)) return name;
      if (win) { const low = name.toLowerCase(); for (const k in dir.c) if (k.toLowerCase() === low) return k; }
      return null;
    }
    function nodeAt(parts) {
      let n = root;
      for (let i = 0; i < parts.length; i++) { n = child(n, parts[i]); if (!n) return null; }
      return n;
    }
    function parentOf(path, cwd) {
      const parts = split(path, cwd);
      if (!parts.length) throw new VFSError('EINVAL', path);
      const name = parts[parts.length - 1];
      const pp = parts.slice(0, -1);
      const parent = nodeAt(pp);
      if (!parent) throw new VFSError('ENOENT', joinParts(pp));
      if (parent.t !== 'd') throw new VFSError('ENOTDIR', joinParts(pp));
      return { parent, name, parts };
    }

    function statOf(node, parts) {
      return {
        name: node.n, path: joinParts(parts), type: node.t === 'd' ? 'dir' : 'file',
        isDir: node.t === 'd', size: sizeOf(node), mtime: node.m, ctime: node.ct || node.m,
        mime: node.t === 'f' ? (node.mime || guessMime(node.n)) : 'inode/directory',
        hidden: node.n[0] === '.' || !!node.h, ext: node.t === 'f' && node.n.indexOf('.') > 0 ? node.n.split('.').pop().toLowerCase() : ''
      };
    }
    function touchUp(parts) { const t = now(); let n = root; n.m = t; for (const p of parts) { n = child(n, p); if (!n) break; n.m = t; } }
    function changed(op, path, path2) { save(); em.emit('change', { op, path, path2 }); }

    const fs = {
      ns: opts.ns, style, sep, home, Error: VFSError,
      get root() { return root; },
      on: (t, f) => em.on(t, f),
      norm, split: (p, cwd) => realParts(split(p, cwd)), join: joinParts,
      basename(p) { const s = split(p, '/'); return s.length ? s[s.length - 1] : (win ? '' : '/'); },
      dirname(p, cwd) { const s = realParts(split(p, cwd)); return joinParts(s.slice(0, -1)) || (win ? s[0] + '\\' : '/'); },
      display(p) { // 给 UI 显示的规范路径（win 盘根带反斜杠）
        const s = realParts(split(p)); if (win && s.length === 1) return s[0] + '\\'; return joinParts(s);
      },
      exists(p, cwd) { return !!nodeAt(split(p, cwd)); },
      isDir(p, cwd) { const n = nodeAt(split(p, cwd)); return !!n && n.t === 'd'; },
      isFile(p, cwd) { const n = nodeAt(split(p, cwd)); return !!n && n.t === 'f'; },
      stat(p, cwd) { const parts = split(p, cwd); const n = nodeAt(parts); return n ? statOf(n, realParts(parts)) : null; },
      list(p, cwd, o) {
        const parts = split(p, cwd); const n = nodeAt(parts);
        if (!n) throw new VFSError('ENOENT', joinParts(parts));
        if (n.t !== 'd') throw new VFSError('ENOTDIR', joinParts(parts));
        const rp = realParts(parts);
        let arr = Object.keys(n.c).map(k => statOf(n.c[k], rp.concat(k)));
        if (!(o && o.hidden)) arr = arr.filter(s => !s.hidden || (o && o.hidden));
        arr.sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' }));
        return arr;
      },
      read(p, cwd) {
        const parts = split(p, cwd); const n = nodeAt(parts);
        if (!n) throw new VFSError('ENOENT', joinParts(parts));
        if (n.t === 'd') throw new VFSError('EISDIR', joinParts(parts));
        return n.d;
      },
      write(p, data, o) {
        o = o || {};
        if (o.parents) { const dp = split(p, o.cwd).slice(0, -1); if (dp.length) fs.mkdir(joinParts(dp), { parents: true, silent: true }); }
        const { parent, name, parts } = parentOf(p, o.cwd);
        const k = childKey(parent, name);
        const ex = k != null ? parent.c[k] : null;
        if (ex && ex.t === 'd') throw new VFSError('EISDIR', joinParts(parts));
        if (ex) { ex.d = o.append ? ex.d + String(data) : String(data == null ? '' : data); ex.m = now(); if (o.mime) ex.mime = o.mime; }
        else parent.c[name] = mkFile(name, data, o.mime);
        touchUp(parts.slice(0, -1));
        changed(ex ? 'write' : 'create', joinParts(realParts(parts)));
        return fs.stat(joinParts(parts));
      },
      append(p, data, o) { return fs.write(p, data, Object.assign({}, o, { append: true })); },
      mkdir(p, o) {
        o = o || {};
        const parts = split(p, o.cwd);
        if (o.parents) {
          let n = root;
          for (let i = 0; i < parts.length; i++) {
            let c = child(n, parts[i]);
            if (!c) { c = n.c[parts[i]] = mkDir(parts[i]); }
            else if (c.t !== 'd') throw new VFSError('ENOTDIR', joinParts(parts.slice(0, i + 1)));
            n = c;
          }
          if (!o.silent) changed('mkdir', joinParts(realParts(parts)));
          return fs.stat(joinParts(parts));
        }
        const { parent, name } = parentOf(p, o.cwd);
        if (child(parent, name)) throw new VFSError('EEXIST', joinParts(parts));
        parent.c[name] = mkDir(name);
        touchUp(parts.slice(0, -1));
        changed('mkdir', joinParts(realParts(parts)));
        return fs.stat(joinParts(parts));
      },
      rm(p, o) {
        o = o || {};
        const { parent, name, parts } = parentOf(p, o.cwd);
        const k = childKey(parent, name);
        if (k == null) { if (o.force) return false; throw new VFSError('ENOENT', joinParts(parts)); }
        const n = parent.c[k];
        if (n.t === 'd' && !o.recursive && Object.keys(n.c).length) throw new VFSError('ENOTEMPTY', joinParts(parts));
        if (n.t === 'd' && o.filesOnly) throw new VFSError('EISDIR', joinParts(parts));
        const path = joinParts(realParts(parts));
        delete parent.c[k];
        touchUp(parts.slice(0, -1));
        changed('rm', path);
        return true;
      },
      mv(src, dst, o) {
        o = o || {};
        const s = parentOf(src, o.cwd); const sk = childKey(s.parent, s.name);
        if (sk == null) throw new VFSError('ENOENT', joinParts(s.parts));
        let dparts = split(dst, o.cwd);
        const dn = nodeAt(dparts);
        if (dn && dn.t === 'd') dparts = dparts.concat(s.parent.c[sk].n);
        const srcPath = joinParts(realParts(s.parts));
        const dstPath = joinParts(dparts);
        if ((dstPath + sep).toLowerCase().indexOf((srcPath + sep).toLowerCase()) === 0 && dstPath.length > srcPath.length) throw new VFSError('EINVAL', dstPath, '不能移到自身内部');
        const d = parentOf(dstPath);
        const dk = childKey(d.parent, d.name);
        if (dk != null && d.parent.c[dk] !== s.parent.c[sk]) {
          if (!o.overwrite) throw new VFSError('EEXIST', dstPath);
          delete d.parent.c[dk];
        }
        const node = s.parent.c[sk];
        delete s.parent.c[sk];
        node.n = d.name; node.m = now();
        d.parent.c[d.name] = node;
        touchUp(s.parts.slice(0, -1)); touchUp(d.parts.slice(0, -1));
        changed('mv', srcPath, joinParts(realParts(d.parts)));
        return fs.stat(joinParts(d.parts));
      },
      cp(src, dst, o) {
        o = o || {};
        const sparts = split(src, o.cwd); const sn = nodeAt(sparts);
        if (!sn) throw new VFSError('ENOENT', joinParts(sparts));
        if (sn.t === 'd' && !o.recursive) throw new VFSError('EISDIR', joinParts(sparts));
        let dparts = split(dst, o.cwd);
        const dn = nodeAt(dparts);
        if (dn && dn.t === 'd') dparts = dparts.concat(sn.n);
        const d = parentOf(joinParts(dparts));
        const dk = childKey(d.parent, d.name);
        if (dk != null && !o.overwrite && d.parent.c[dk].t === 'd') throw new VFSError('EEXIST', joinParts(dparts));
        const clone = JSON.parse(JSON.stringify(sn)); clone.n = d.name; clone.m = clone.ct = now();
        if (dk != null) delete d.parent.c[dk];
        d.parent.c[d.name] = clone;
        touchUp(d.parts.slice(0, -1));
        changed('cp', joinParts(realParts(sparts)), joinParts(realParts(d.parts)));
        return fs.stat(joinParts(d.parts));
      },
      /* 生成不冲突的名字：'新建文件夹' → '新建文件夹 (2)' */
      uniqueName(dir, base, ext) {
        ext = ext || '';
        let name = base + ext, i = 2;
        while (fs.exists(fs.norm(name, dir))) name = base + ' (' + (i++) + ')' + ext;
        return name;
      },
      walk(p, fn, cwd) {
        const parts = split(p, cwd); const n = nodeAt(parts); if (!n) return;
        (function rec(node, ps, depth) {
          if (fn(statOf(node, ps), depth) === false) return;
          if (node.t === 'd') Object.keys(node.c).sort().forEach(k => rec(node.c[k], ps.concat(k), depth + 1));
        })(n, realParts(parts), 0);
      },
      /* 磁盘统计（给"此电脑/关于本机"之类显示）：模拟总量，已用 = 种子基数 + 真实数据 */
      usage(drive) {
        let used = 0;
        fs.walk(drive || (win ? 'C:' : '/'), s => { used += s.size; });
        return used;
      },
      reset() { root = buildRoot(opts); changed('reset', win ? 'C:\\' : '/'); },
      flush() { save.flush(); },
      export() { return JSON.parse(JSON.stringify(root)); }
    };
    return fs;
  }

  function buildRoot(opts) {
    const seed = typeof opts.seed === 'function' ? opts.seed() : (opts.seed || {});
    const r = fromSeed('', seed);
    r.n = '';
    return r;
  }

  async function open(opts) {
    if (!opts || !opts.ns) throw new Error('VFS.open 需要 ns');
    let tree = null;
    if (opts.persist !== false && !opts.fresh) {
      try {
        const saved = await OSSim.kv.get('fs:' + opts.ns);
        if (saved && saved.root && saved.root.t === 'd') tree = saved.root;
      } catch (e) {}
    }
    const fresh = !tree;
    if (fresh) tree = buildRoot(opts);
    const fs = create(opts, tree);
    if (fresh && opts.persist !== false) OSSim.kv.set('fs:' + opts.ns, { v: 1, style: fs.style, root: tree }).catch(() => {});
    return fs;
  }

  OSSim.VFS = { open, Error: VFSError, guessMime };
})();
