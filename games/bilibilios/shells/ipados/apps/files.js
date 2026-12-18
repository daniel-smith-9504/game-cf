/* iPadOS · 文件：侧边栏（最近项目/位置/标签）、网格/列表、面包屑、排序、新建/重命名/删除（最近删除可恢复）、拷贝/移动/粘贴、多选、搜索、快速预览（图片/文本编辑/PDF/信息卡）、长按菜单、文件信息 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const HOME = '/var/mobile', TRASH = HOME + '/.Trash';
  const ROOTS = [
    { id: 'ipad', name: '我的 iPad', path: HOME + '/Documents', icon: 'ipad', color: '#8e8e93' },
    { id: 'icloud', name: 'iCloud 云盘', path: HOME + '/iCloud', icon: 'cloud-fill', color: '#32ade6' }
  ];
  const TAGS = [['red', '红色', '#ff3b30'], ['orange', '橙色', '#ff9500'], ['yellow', '黄色', '#ffcc00'], ['green', '绿色', '#34c759'], ['blue', '蓝色', '#007aff'], ['purple', '个人', '#af52de'], ['gray', '工作', '#8e8e93']];
  const KINDS = {
    folder: ['文件夹', '#3b9cf5'], image: ['图像', '#34c759'], text: ['纯文本文稿', '#8e8e93'], md: ['Markdown 文稿', '#5856d6'], code: ['源代码', '#ff9500'],
    pdf: ['PDF 文稿', '#ff3b30'], key: ['Keynote 演示文稿', '#007aff'], pages: ['Pages 文稿', '#ff9500'], numbers: ['Numbers 表格', '#34c759'],
    zip: ['ZIP 归档', '#a2845e'], audio: ['音频', '#ff2d55'], video: ['视频', '#af52de'], other: ['文稿', '#8e8e93']
  };
  const EXT = {
    image: 'svg png jpg jpeg gif webp bmp heic', text: 'txt log rtf', md: 'md markdown', code: 'js json css html htm csv xml yml yaml sh py ts ini',
    pdf: 'pdf', key: 'key pptx', pages: 'pages docx', numbers: 'numbers xlsx', zip: 'zip rar 7z tar gz', audio: 'mp3 m4a wav aac flac ogg', video: 'mp4 mov webm mkv'
  };
  const EXT2K = {};
  Object.keys(EXT).forEach(k => EXT[k].split(' ').forEach(e => { EXT2K[e] = k; }));
  const kindOf = st => st.isDir ? 'folder' : (EXT2K[st.ext] || (/^image\//.test(st.mime || '') ? 'image' : /^text\//.test(st.mime || '') ? 'text' : 'other'));
  const isTextKind = k => k === 'text' || k === 'md' || k === 'code';
  const kindName = st => { const k = kindOf(st); return k === 'other' && st.ext ? st.ext.toUpperCase() + ' 文稿' : KINDS[k][0]; };
  const baseExt = name => { const i = name.lastIndexOf('.'); return i > 0 ? [name.slice(0, i), name.slice(i)] : [name, '']; };
  const parentOf = p => p.replace(/\/[^/]+$/, '') || '/';
  const nameOf = p => p.replace(/^.*\//, '');
  const under = (p, d) => p === d || p.indexOf(d + '/') === 0;
  function when(t) {
    const d = new Date(t), n = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(n) - day(d)) / 864e5), hm = U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    if (diff === 0) return '今天 ' + hm;
    if (diff === 1) return '昨天 ' + hm;
    if (d.getFullYear() !== n.getFullYear()) return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm;
  }
  const fullDate = t => { const d = new Date(t); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };

  /* ---------- 自绘文件图标 ---------- */
  const iconCache = {};
  function fileSvg(kind, ext) {
    const key = kind + ':' + ext;
    if (iconCache[key]) return iconCache[key];
    let svg;
    if (kind === 'folder') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6bc0fb"/><stop offset="1" stop-color="#2f8ff0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa8f6"/><stop offset="1" stop-color="#1f7ae6"/></linearGradient></defs>' +
        '<path d="M8 14a8 8 0 0 1 8-8h27a8 8 0 0 1 6 2.7l5 5.6a8 8 0 0 0 6 2.7H104a8 8 0 0 1 8 8v8H8z" fill="#2f86ec"/><rect x="8" y="26" width="104" height="62" rx="8" fill="url(#b)"/><path d="M8 34a8 8 0 0 1 8-8h88a8 8 0 0 1 8 8v46a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="url(#a)"/></svg>';
    } else {
      const c = KINDS[kind][1], lab = (ext || '').slice(0, 5).toUpperCase();
      svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 120"><path d="M10 10a6 6 0 0 1 6-6h42l28 28v78a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#fff" stroke="#d4d4d9" stroke-width="2"/><path d="M58 4l28 28H64a6 6 0 0 1-6-6z" fill="#e4e4ea"/>' +
        '<rect x="10" y="78" width="76" height="26" fill="' + c + '"/><text x="48" y="97" font-family="sans-serif" font-size="' + (lab.length > 3 ? 15 : 18) + '" font-weight="700" fill="#fff" text-anchor="middle">' + U.esc(lab) + '</text>' +
        '<g stroke="#c9c9d0" stroke-width="3" stroke-linecap="round"><path d="M22 42h40M22 52h52M22 62h46"/></g></svg>';
    }
    return (iconCache[key] = U.svgUrl(svg));
  }
  const icoImg = (st, cls) => '<img class="' + (cls || 'fl-ico') + '" draggable="false" src="' + fileSvg(kindOf(st), st.ext) + '" alt="">';

  NS.sfDefine('ipad', 'r:3.5,3.5,17,17,2.8|C:12,17.4,.95');
  NS.sfDefine('tag-dot', 'C:12,12,8');
  NS.defineApp({
    id: 'files', name: '文件', category: '效率', statusBar: 'auto', bg: '#fff',
    render(view, api) {
      const ui = api.ui, sys = api.sys;
      const FS = () => api.fs;
      let loc = { t: 'dir', path: ROOTS[0].path };
      let viewMode = api.store.get('view', 'grid'), sort = api.store.get('sort', { by: 'name', asc: true });
      let sel = new Set(), selecting = false, clip = null, query = '', narrow = false, sideOpen = true, items = [];
      const tags = () => api.store.get('tags', {});
      const trashMeta = () => api.store.get('trash', {});
      const recentOpened = () => api.store.get('opened', {});
      let tagMap = tags();
      const saveTags = () => api.store.set('tags', tagMap);

      /* ---------- 文件操作 ---------- */
      const exists = p => FS().exists(p);
      const stat = p => { try { return FS().stat(p); } catch (e) { return null; } };
      const listDir = p => { try { return FS().list(p); } catch (e) { return []; } };
      const err = e => api.toast((e && e.message) || '操作失败', { icon: 'exclamation-circle-fill' });
      function uniqueIn(dir, name) { const be = baseExt(name); return dir + '/' + FS().uniqueName(dir, be[0], be[1]); }
      function moveTags(from, to) {
        let ch = false; const nm = {};
        Object.keys(tagMap).forEach(k => {
          if (under(k, from)) { ch = true; if (to) nm[to + k.slice(from.length)] = tagMap[k]; } else nm[k] = tagMap[k];
        });
        if (ch) { tagMap = nm; saveTags(); }
      }
      function touchOpened(p) { const o = recentOpened(); o[p] = Date.now(); const ks = Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, 60); const n = {}; ks.forEach(k => { n[k] = o[k]; }); api.store.set('opened', n); }
      function toTrash(p) {
        try {
          FS().mkdir(TRASH, { parents: true });
          const dst = uniqueIn(TRASH, nameOf(p));
          FS().mv(p, dst);
          const m = trashMeta(); m[nameOf(dst)] = { from: p, t: Date.now() }; api.store.set('trash', m);
          moveTags(p, null);
          return true;
        } catch (e) { err(e); return false; }
      }
      function restore(name) {
        const m = trashMeta(), e = m[name], src = TRASH + '/' + name;
        if (!exists(src)) { delete m[name]; api.store.set('trash', m); return; }
        let dir = e ? parentOf(e.from) : ROOTS[0].path;
        if (!FS().isDir(dir)) dir = ROOTS[0].path;
        try { FS().mv(src, uniqueIn(dir, name)); delete m[name]; api.store.set('trash', m); } catch (x) { err(x); }
      }
      function purge(name) { try { FS().rm(TRASH + '/' + name, { recursive: true, force: true }); } catch (e) {} const m = trashMeta(); delete m[name]; api.store.set('trash', m); }
      function purgeOld() { const m = trashMeta(), lim = Date.now() - 30 * 864e5; Object.keys(m).forEach(k => { if (m[k].t < lim) purge(k); }); }
      function doCopy(paths, destDir, move) {
        let n = 0;
        paths.forEach(p => {
          try {
            if (move && parentOf(p) === destDir) return;
            if (FS().isDir(p) && under(destDir, p)) { api.toast('不能把文件夹放进它自己里面', { icon: 'exclamation-circle-fill' }); return; }
            const dst = (exists(destDir + '/' + nameOf(p)) || !move) ? uniqueIn(destDir, nameOf(p)) : destDir + '/' + nameOf(p);
            if (move) { FS().mv(p, dst); moveTags(p, dst); } else FS().cp(p, dst, { recursive: true });
            n++;
          } catch (e) { err(e); }
        });
        if (n) api.toast((move ? '已移动 ' : '已拷贝 ') + n + ' 项', { icon: 'checkmark-circle-fill' });
        return n;
      }
      function paste() {
        if (!clip || loc.t !== 'dir') return;
        const n = doCopy(clip.paths, loc.path, clip.cut);
        if (clip.cut && n) clip = null;
        refresh();
      }
      function download(p) {
        const st = stat(p); if (!st || st.isDir) return;
        let d = ''; try { d = FS().read(p); } catch (e) { return; }
        let blob;
        if (/^data:/.test(d)) { const i = d.indexOf(','), mime = d.slice(5, i).split(';')[0]; const bin = atob(d.slice(i + 1)), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); blob = new Blob([a], { type: mime }); }
        else blob = new Blob([d], { type: st.mime || 'text/plain' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = st.name; document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        api.toast('已下载「' + st.name + '」', { icon: 'square-and-arrow-down' });
      }
      function rename(p) {
        const st = stat(p); if (!st) return;
        ui.alert({ title: '重命名', message: '输入新名称', input: { value: st.name }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => {
          const nn = (typeof v === 'string' ? v : '').trim();
          if (!nn || nn === st.name) return;
          if (nn.indexOf('/') >= 0) return api.toast('名称不能包含 /', { icon: 'exclamation-circle-fill' });
          const dst = parentOf(p) + '/' + nn;
          if (exists(dst)) return api.toast('已存在同名项目', { icon: 'exclamation-circle-fill' });
          try { FS().mv(p, dst); moveTags(p, dst); if (prev && prev.path === p) { prev.path = dst; prev.list = prev.list.map(x => x === p ? dst : x); paintPrevTitle(); } refresh(); } catch (e) { err(e); }
        } }] });
      }
      function newFolder() {
        if (loc.t !== 'dir') return;
        const base = FS().uniqueName(loc.path, '未命名文件夹', '');
        ui.alert({ title: '新建文件夹', input: { value: base, placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '创建', onTap: v => {
          const nn = (typeof v === 'string' ? v : '').trim() || base;
          try { FS().mkdir(uniqueIn(loc.path, nn)); refresh(); } catch (e) { err(e); }
        } }] });
      }
      function newText() {
        if (loc.t !== 'dir') return;
        const p = uniqueIn(loc.path, '无标题.txt');
        try { FS().write(p, '', { parents: true }); refresh(); openPreview(p, [p]); } catch (e) { err(e); }
      }
      function confirmDelete(paths) {
        const one = paths.length === 1 ? '「' + nameOf(paths[0]) + '」' : paths.length + ' 项';
        ui.alert({ title: '删除 ' + one + '？', message: '项目将移到“最近删除”，30 天内可恢复。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => {
          closePreviewIf(paths); paths.forEach(toTrash); exitSel(); refresh(); api.toast('已移到最近删除', { icon: 'trash' });
        } }] });
      }
      function confirmPurge(names) {
        ui.alert({ title: '永久删除 ' + (names.length === 1 ? '「' + names[0] + '」' : names.length + ' 项') + '？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap: () => { names.forEach(purge); exitSel(); refresh(); } }] });
      }
      function tagMenu(anchor, paths) {
        ui.menu(anchor, TAGS.map(t => ({ title: t[1], icon: 'checkmark-circle-fill', checked: paths.every(p => (tagMap[p] || []).indexOf(t[0]) >= 0), onTap: () => {
          const all = paths.every(p => (tagMap[p] || []).indexOf(t[0]) >= 0);
          paths.forEach(p => { const a = (tagMap[p] || []).filter(x => x !== t[0]); if (!all) a.push(t[0]); if (a.length) tagMap[p] = a; else delete tagMap[p]; });
          saveTags(); refresh();
        } })));
      }

      /* ---------- 目录选择器（移动/拷贝到…） ---------- */
      function picker(paths, copy) {
        let cur = loc.t === 'dir' ? loc.path : null;
        ui.sheet({
          title: copy ? '拷贝到' : '移动到', width: 460, height: 560, grouped: true,
          left: [{ text: '取消' }],
          right: [{ text: copy ? '拷贝' : '移动', bold: true, onTap: (e, el, ctl) => { if (!cur) return api.toast('请先选择一个位置'); doCopy(paths, cur, !copy); ctl.close(); exitSel(); refresh(); } }],
          render(el) {
            const draw = () => {
              el.innerHTML = '';
              const rows = [];
              if (cur) rows.push({ title: '上一级', icon: { sf: 'chevron-up', color: 'var(--ipados-label2)' }, onTap: () => { cur = ROOTS.some(r => r.path === cur) ? null : parentOf(cur); draw(); } });
              (cur ? listDir(cur).filter(s => s.isDir && !paths.some(p => under(s.path, p))).map(s => ({ title: s.name, icon: { html: icoImg(s) }, chevron: true, onTap: () => { cur = s.path; draw(); } }))
                : ROOTS.map(r => ({ title: r.name, icon: { sf: r.icon, color: r.color }, chevron: true, onTap: () => { cur = r.path; draw(); } }))).forEach(r => rows.push(r));
              el.appendChild(ui.group({ header: cur ? '当前位置：' + cur.replace(HOME + '/', '') : '位置', rows }));
              if (cur && rows.length === 1) { const d = document.createElement('div'); d.className = 'fl-pick-empty'; d.textContent = '没有子文件夹，点右上角按钮放到此处'; el.appendChild(d); }
            };
            draw();
          }
        });
      }

      /* ---------- 文件信息 ---------- */
      function info(p) {
        const st = stat(p); if (!st) return;
        let cnt = 0, total = st.size || 0;
        if (st.isDir) { total = 0; const w = d => listDir(d).forEach(s => { cnt++; if (s.isDir) w(s.path); else total += s.size || 0; }); w(p); }
        const tg = (tagMap[p] || []).map(id => (TAGS.find(t => t[0] === id) || [])[1]).filter(Boolean).join('、') || '无';
        ui.sheet({ title: '信息', width: 480, height: 560, grouped: true, right: [{ text: '完成', bold: true }],
          render(el) {
            el.innerHTML = '<div class="fl-info-head">' + icoImg(st, 'fl-ico big') + '<b>' + U.esc(st.name) + '</b><span>' + kindName(st) + (st.isDir ? ' · ' + cnt + ' 项' : ' · ' + U.fmtBytes(st.size)) + '</span></div>';
            el.appendChild(ui.group({ rows: [
              { title: '种类', value: kindName(st) }, { title: '大小', value: U.fmtBytes(total) },
              { title: '位置', value: parentOf(p).replace(HOME, '').replace(/^\//, '') || '/' }, { title: '创建时间', value: fullDate(st.ctime || st.mtime) },
              { title: '修改时间', value: fullDate(st.mtime) }, { title: '标签', value: tg }
            ] }));
          } });
      }

      /* ---------- 骨架 ---------- */
      view.innerHTML = '<div class="fl"><div class="fl-side"><div class="fl-side-in"></div></div><div class="fl-dim"></div>' +
        '<div class="fl-main"><div class="fl-bar"><div class="fl-bl"></div><div class="fl-title"></div><div class="fl-br"></div></div><div class="fl-search"></div><div class="fl-crumb"></div>' +
        '<div class="fl-body pd-scroll"></div><div class="fl-selbar"></div></div><div class="fl-prev"></div></div>';
      const root = U.q('.fl', view), sideIn = U.q('.fl-side-in', view), bl = U.q('.fl-bl', view), br = U.q('.fl-br', view), titleEl = U.q('.fl-title', view);
      const crumbEl = U.q('.fl-crumb', view), body = U.q('.fl-body', view), selbar = U.q('.fl-selbar', view), prevEl = U.q('.fl-prev', view);
      const sb = ui.searchBar({ placeholder: '搜索', mic: false, onInput: q => { query = q; paintMain(); }, onCancel: () => { query = ''; paintMain(); } });
      U.q('.fl-search', view).appendChild(sb.el);
      let prev = null;
      const layout = () => {
        const nw = root.clientWidth < 700;
        if (nw !== narrow || !root.dataset.init) { narrow = nw; sideOpen = !nw; root.dataset.init = '1'; }
        root.classList.toggle('narrow', narrow); root.classList.toggle('side-on', sideOpen);
      };

      /* ---------- 数据收集 ---------- */
      function walkFiles(dir, out, depth) {
        listDir(dir).forEach(s => { out.push(s); if (s.isDir && depth < 8) walkFiles(s.path, out, depth + 1); });
        return out;
      }
      const allEntries = () => { let o = []; ROOTS.forEach(r => { o = o.concat(walkFiles(r.path, [], 0)); }); return o; };
      const sortFn = () => {
        const f = sort.asc ? 1 : -1, by = sort.by;
        return (a, b) => {
          if (a.isDir !== b.isDir && by !== 'date') return a.isDir ? -1 : 1;
          let r = 0;
          if (by === 'date') r = a.mtime - b.mtime; else if (by === 'size') r = (a.size || 0) - (b.size || 0);
          else if (by === 'kind') r = kindName(a).localeCompare(kindName(b), 'zh-CN') || a.name.localeCompare(b.name, 'zh-CN');
          else r = a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' });
          return r * f;
        };
      };
      function collect() {
        let list = [];
        const q = query.toLowerCase();
        if (loc.t === 'trash') {
          const m = trashMeta();
          list = listDir(TRASH).map(s => ({ st: s, sub: '删除于 ' + when((m[s.name] || {}).t || s.mtime) }));
          if (q) list = list.filter(x => x.st.name.toLowerCase().indexOf(q) >= 0);
          return list.sort((a, b) => ((trashMeta()[b.st.name] || {}).t || 0) - ((trashMeta()[a.st.name] || {}).t || 0));
        }
        if (loc.t === 'recents') {
          const op = recentOpened();
          list = allEntries().filter(s => !s.isDir).map(s => ({ st: s, t: Math.max(op[s.path] || 0, s.mtime) }));
          if (q) list = list.filter(x => x.st.name.toLowerCase().indexOf(q) >= 0);
          return list.sort((a, b) => b.t - a.t).slice(0, 60).map(x => ({ st: x.st, sub: parentOf(x.st.path).replace(HOME + '/', '') }));
        }
        if (loc.t === 'tag') {
          list = Object.keys(tagMap).filter(p => tagMap[p].indexOf(loc.tag) >= 0).map(stat).filter(Boolean).map(s => ({ st: s, sub: parentOf(s.path).replace(HOME + '/', '') }));
          if (q) list = list.filter(x => x.st.name.toLowerCase().indexOf(q) >= 0);
          return list.sort((a, b) => sortFn()(a.st, b.st));
        }
        if (q) {
          list = walkFiles(loc.path, [], 0).filter(s => s.name.toLowerCase().indexOf(q) >= 0).map(s => ({ st: s, sub: parentOf(s.path).replace(HOME + '/', '') }));
        } else list = listDir(loc.path).map(s => ({ st: s }));
        return list.sort((a, b) => sortFn()(a.st, b.st));
      }

      /* ---------- 绘制 ---------- */
      function locTitle() {
        if (loc.t === 'recents') return '最近项目';
        if (loc.t === 'trash') return '最近删除';
        if (loc.t === 'tag') return (TAGS.find(t => t[0] === loc.tag) || [])[1] || '标签';
        const r = ROOTS.find(x => x.path === loc.path); return r ? r.name : nameOf(loc.path);
      }
      function paintSide() {
        const row = (attr, icon, color, text, active, extra) => '<div class="fl-srow' + (active ? ' on' : '') + '" ' + attr + '>' + (typeof icon === 'string' && icon.indexOf('<') === 0 ? icon : NS.sf(icon, { size: 22, color: color, weight: 1.8 })) + '<span>' + U.esc(text) + '</span>' + (extra || '') + '</div>';
        const tc = Object.keys(trashMeta()).length;
        sideIn.innerHTML = '<div class="fl-side-h">文件</div>' +
          row('data-l="recents"', 'clock', '#007aff', '最近项目', loc.t === 'recents') +
          '<div class="fl-sgrp">位置</div>' +
          ROOTS.map(r => row('data-l="dir" data-p="' + r.path + '"', r.icon, r.color, r.name, loc.t === 'dir' && under(loc.path, r.path))).join('') +
          row('data-l="trash"', 'trash', '#8e8e93', '最近删除', loc.t === 'trash', tc ? '<em>' + tc + '</em>' : '') +
          '<div class="fl-sgrp">标签</div>' +
          TAGS.map(t => row('data-l="tag" data-tag="' + t[0] + '"', '<i class="fl-dot" style="background:' + t[2] + '"></i>', '', t[1], loc.t === 'tag' && loc.tag === t[0])).join('');
      }
      function tagDots(p) { return (tagMap[p] || []).map(id => '<i class="fl-dot s" style="background:' + (TAGS.find(t => t[0] === id) || [0, 0, '#999'])[2] + '"></i>').join(''); }
      function thumb(st) {
        const k = kindOf(st);
        if (k === 'image') { const u = NS.photoLib.url(FS(), { path: st.path, m: st.mtime, size: st.size, mime: st.mime }); if (u) return '<img class="fl-pic" draggable="false" src="' + u + '" alt="">'; }
        if (k === 'text' || k === 'md' || k === 'code') { let t = ''; try { t = FS().read(st.path).slice(0, 160); } catch (e) {} return '<div class="fl-snip">' + U.esc(t) + '</div>'; }
        return icoImg(st);
      }
      function paintBar() {
        const L = [], R = [];
        const dirRoot = loc.t === 'dir' && ROOTS.some(r => r.path === loc.path);
        if (selecting) {
          L.push({ text: sel.size ? '已选择 ' + sel.size + ' 项' : '选择项目', color: 'var(--ipados-label)' });
          R.push({ text: sel.size === items.length ? '取消全选' : '全选', onTap: () => { if (sel.size === items.length) sel.clear(); else items.forEach(x => sel.add(x.st.path)); paintMain(); } });
          R.push({ text: '完成', bold: true, onTap: () => { exitSel(); paintMain(); } });
        } else {
          L.push({ icon: 'line-3-horizontal', title: '侧边栏', onTap: () => { sideOpen = !sideOpen; layout(); } });
          if (loc.t === 'dir' && !dirRoot) L.push({ icon: 'chevron-left', title: '上一级', onTap: () => go({ t: 'dir', path: parentOf(loc.path) }) });
          R.push({ icon: viewMode === 'grid' ? 'list-bullet' : 'square-grid-2x2', title: '切换视图', onTap: () => { viewMode = viewMode === 'grid' ? 'list' : 'grid'; api.store.set('view', viewMode); paintMain(); } });
          if (loc.t === 'dir') R.push({ icon: 'plus', title: '新建', onTap: (e, el) => ui.menu(el, [
            { title: '新建文件夹', icon: 'folder', onTap: newFolder }, { title: '新建文本文档', icon: 'doc-text', onTap: newText },
            clip ? '-' : null, clip ? { title: '粘贴 ' + clip.paths.length + ' 项', icon: 'square-on-square', onTap: paste } : null]) });
          R.push({ icon: 'ellipsis-circle', title: '更多', onTap: (e, el) => moreMenu(el) });
        }
        NS.UI.bindBtns(bl, L); NS.UI.bindBtns(br, R);
        titleEl.textContent = selecting ? '' : locTitle();
      }
      function moreMenu(el) {
        const m = [{ title: '选择', icon: 'checkmark-circle', onTap: () => { selecting = true; sel.clear(); paintMain(); } }];
        if (loc.t === 'trash') {
          m.push({ title: '全部恢复', icon: 'arrow-clockwise', disabled: !items.length, onTap: () => { items.forEach(x => restore(x.st.name)); refresh(); api.toast('已恢复全部项目'); } });
          m.push({ title: '清空最近删除', icon: 'trash', danger: true, disabled: !items.length, onTap: () => confirmPurge(items.map(x => x.st.name)) });
        } else {
          m.push('-');
          [['name', '名称'], ['kind', '种类'], ['date', '修改日期'], ['size', '大小']].forEach(s => m.push({ title: s[1] + (sort.by === s[0] ? (sort.asc ? '  ↑' : '  ↓') : ''), checked: sort.by === s[0], onTap: () => {
            sort = sort.by === s[0] ? { by: s[0], asc: !sort.asc } : { by: s[0], asc: s[0] === 'name' || s[0] === 'kind' }; api.store.set('sort', sort); paintMain(); } }));
          if (loc.t === 'dir') { m.push('-'); m.push({ title: '新建文件夹', icon: 'folder', onTap: newFolder }); if (clip) m.push({ title: '粘贴', icon: 'square-on-square', onTap: paste }); }
        }
        ui.menu(el, m);
      }
      function paintCrumb() {
        if (loc.t !== 'dir') { crumbEl.style.display = query ? '' : 'none'; crumbEl.innerHTML = query ? '<span class="fl-cr">搜索结果</span>' : ''; return; }
        const root_ = ROOTS.find(r => under(loc.path, r.path)) || ROOTS[0];
        const segs = loc.path.slice(root_.path.length).split('/').filter(Boolean);
        let acc = root_.path, h = '<button class="fl-cr" data-p="' + acc + '">' + U.esc(root_.name) + '</button>';
        segs.forEach(s => { acc += '/' + s; h += NS.sf('chevron-right', { size: 11, weight: 3, color: 'var(--ipados-label3)' }) + '<button class="fl-cr" data-p="' + acc + '">' + U.esc(s) + '</button>'; });
        crumbEl.style.display = ''; crumbEl.innerHTML = (query ? '<span class="fl-cr q">在“' + U.esc(locTitle()) + '”中搜索：</span>' : '') + h;
        crumbEl.scrollLeft = 99999;
      }
      function paintMain() {
        items = collect();
        sel.forEach(p => { if (!items.some(x => x.st.path === p)) sel.delete(p); });
        paintBar(); paintCrumb();
        const grid = viewMode === 'grid';
        if (!items.length) {
          body.innerHTML = ui.empty(query ? 'magnifyingglass' : loc.t === 'trash' ? 'trash' : 'folder', query ? '无结果' : loc.t === 'trash' ? '最近删除为空' : loc.t === 'tag' ? '没有带此标签的项目' : loc.t === 'recents' ? '没有最近项目' : '文件夹为空', query ? '没有找到“' + query + '”。' : loc.t === 'dir' ? '点按右上角 + 新建文件夹或文本文档。' : '');
        } else {
          body.innerHTML = '<div class="fl-' + (grid ? 'grid' : 'list') + '">' + items.map(x => {
            const st = x.st, on = sel.has(st.path), meta = st.isDir ? (listDir(st.path).length + ' 项') : U.fmtBytes(st.size);
            if (grid) return '<div class="fl-item' + (on ? ' sel' : '') + '" data-p="' + U.esc(st.path) + '"><div class="fl-thumb' + (st.isDir ? ' dir' : '') + '">' + thumb(st) + '<i class="fl-chk">' + NS.sf('checkmark', { size: 13, weight: 3.4, color: '#fff' }) + '</i></div>' +
              '<div class="fl-name">' + tagDots(st.path) + U.esc(st.name) + '</div><div class="fl-meta">' + U.esc(x.sub || (when(st.mtime).replace(/ \d+:\d+$/, '') + ' · ' + meta)) + '</div></div>';
            return '<div class="fl-item row' + (on ? ' sel' : '') + '" data-p="' + U.esc(st.path) + '"><i class="fl-chk">' + NS.sf('checkmark', { size: 13, weight: 3.4, color: '#fff' }) + '</i><div class="fl-thumb mini">' + (kindOf(st) === 'image' ? thumb(st) : icoImg(st)) + '</div>' +
              '<div class="fl-rt"><div class="fl-name">' + tagDots(st.path) + U.esc(st.name) + '</div><div class="fl-meta">' + U.esc(x.sub || when(st.mtime)) + '</div></div><div class="fl-rs">' + (st.isDir ? meta : kindName(st) + ' · ' + meta) + '</div></div>';
          }).join('') + '</div>';
        }
        paintSelbar(); paintSide();
        root.classList.toggle('selecting', selecting);
      }
      function paintSelbar() {
        const n = sel.size, paths = Array.from(sel), dis = n ? '' : ' disabled';
        selbar.style.display = selecting ? '' : 'none';
        if (!selecting) return;
        const b = (id, ic, t, cls) => '<button class="fl-sb ' + (cls || '') + '" data-a="' + id + '"' + dis + '>' + NS.sf(ic, { size: 22 }) + '<span>' + t + '</span></button>';
        selbar.innerHTML = loc.t === 'trash' ? b('restore', 'arrow-clockwise', '恢复') + b('purge', 'trash', '删除', 'danger')
          : b('copy', 'square-on-square', '拷贝') + b('move', 'folder', '移动') + b('tag', 'checkmark-circle-fill', '标签') + b('del', 'trash', '删除', 'danger');
        selbar._paths = paths;
      }
      function refresh() { tagMap = tags(); paintMain(); }
      function exitSel() { selecting = false; sel.clear(); }
      function go(l) { loc = l; query = ''; sb.clear(); exitSel(); if (narrow) { sideOpen = false; layout(); } paintMain(); body.scrollTop = 0; }

      /* ---------- 菜单与交互 ---------- */
      function targetsOf(p) { return selecting && sel.has(p) && sel.size > 1 ? Array.from(sel) : [p]; }
      function itemMenu(anchor, p) {
        const st = stat(p); if (!st) return;
        const ts = targetsOf(p), multi = ts.length > 1;
        if (loc.t === 'trash') {
          return ui.menu(anchor, [{ title: '恢复', icon: 'arrow-clockwise', onTap: () => { ts.forEach(q => restore(nameOf(q))); exitSel(); refresh(); api.toast('已恢复', { icon: 'checkmark-circle-fill' }); } },
            '-', { title: '立即删除', icon: 'trash', danger: true, onTap: () => confirmPurge(ts.map(nameOf)) }]);
        }
        ui.menu(anchor, [
          multi ? null : { title: '打开', icon: st.isDir ? 'folder' : 'eye', onTap: () => openItem(p) },
          multi ? null : { title: '获取信息', icon: 'info-circle', onTap: () => info(p) },
          multi ? null : { title: '重命名', icon: 'pencil', onTap: () => rename(p) },
          '-',
          { title: '拷贝', icon: 'square-on-square', onTap: () => { clip = { paths: ts, cut: false }; api.toast('已拷贝 ' + ts.length + ' 项，可在目标文件夹粘贴'); } },
          { title: '剪切', icon: 'arrow-left-right', onTap: () => { clip = { paths: ts, cut: true }; api.toast('已剪切 ' + ts.length + ' 项，可在目标文件夹粘贴'); } },
          { title: '拷贝到…', icon: 'folder', onTap: () => picker(ts, true) },
          { title: '移动到…', icon: 'folder-fill', onTap: () => picker(ts, false) },
          { title: '标签', icon: 'checkmark-circle-fill', onTap: () => tagMenu(anchor, ts) },
          multi || st.isDir ? null : { title: '下载到本机', icon: 'square-and-arrow-down', onTap: () => download(p) },
          '-',
          { title: '删除', icon: 'trash', danger: true, onTap: () => confirmDelete(ts) }
        ]);
      }
      function openItem(p) {
        const st = stat(p); if (!st) return;
        if (loc.t === 'trash') return api.toast('请先恢复“' + st.name + '”再打开', { icon: 'exclamation-circle-fill' });
        if (st.isDir) return go({ t: 'dir', path: p });
        if (NS.officeAppOf && NS.officeAppOf(st)) return api.sys.openApp(NS.officeAppOf(st), { params: { path: p } });
        openPreview(p, items.filter(x => !x.st.isDir).map(x => x.st.path));
      }
      U.on(sideIn, 'click', '.fl-srow', (e, el) => {
        const l = el.getAttribute('data-l');
        go(l === 'dir' ? { t: 'dir', path: el.getAttribute('data-p') } : l === 'tag' ? { t: 'tag', tag: el.getAttribute('data-tag') } : { t: l });
      });
      U.on(crumbEl, 'click', '.fl-cr[data-p]', (e, el) => go({ t: 'dir', path: el.getAttribute('data-p') }));
      U.on(U.q('.fl-dim', view), 'click', () => { sideOpen = false; layout(); });
      let lpFired = false;
      U.on(body, 'click', '.fl-item', (e, el) => {
        if (lpFired) { lpFired = false; return; }
        const p = el.getAttribute('data-p');
        if (selecting) { if (sel.has(p)) sel.delete(p); else sel.add(p); el.classList.toggle('sel', sel.has(p)); paintBar(); paintSelbar(); return; }
        openItem(p);
      });
      body.addEventListener('contextmenu', e => {
        e.preventDefault();
        const el = e.target.closest && e.target.closest('.fl-item');
        if (el) return itemMenu(el, el.getAttribute('data-p'));
        if (loc.t === 'dir') ui.menu(body, [{ title: '新建文件夹', icon: 'folder', onTap: newFolder }, { title: '新建文本文档', icon: 'doc-text', onTap: newText }, clip ? { title: '粘贴 ' + clip.paths.length + ' 项', icon: 'square-on-square', onTap: paste } : null]);
      });
      U.longPress(body, 480, e => {
        const el = e.target.closest && e.target.closest('.fl-item');
        if (!el || selecting) return;
        lpFired = true; setTimeout(() => { lpFired = false; }, 700);
        NS.haptic(10); itemMenu(el, el.getAttribute('data-p'));
      });
      U.on(selbar, 'click', '.fl-sb', (e, el) => {
        const ps = Array.from(sel); if (!ps.length) return;
        const a = el.getAttribute('data-a');
        if (a === 'copy') { clip = { paths: ps, cut: false }; exitSel(); paintMain(); api.toast('已拷贝 ' + ps.length + ' 项'); }
        else if (a === 'move') picker(ps, false);
        else if (a === 'tag') tagMenu(el, ps);
        else if (a === 'del') confirmDelete(ps);
        else if (a === 'restore') { ps.forEach(q => restore(nameOf(q))); exitSel(); refresh(); }
        else if (a === 'purge') confirmPurge(ps.map(nameOf));
      });

      /* ---------- 快速预览 ---------- */
      let saveTimer = null, dirty = null;
      function flushSave() { clearTimeout(saveTimer); if (dirty) { try { FS().write(dirty.p, dirty.v); } catch (e) { err(e); } dirty = null; } }
      function paintPrevTitle() {
        const st = prev && stat(prev.path); if (!st) return;
        U.q('.pv-t b', prevEl).textContent = st.name;
        U.q('.pv-t span', prevEl).textContent = kindName(st) + ' · ' + U.fmtBytes(st.size);
      }
      function openPreview(p, list) {
        flushSave();
        const st = stat(p); if (!st || st.isDir) return;
        list = (list && list.indexOf(p) >= 0) ? list : [p];
        prev = { path: p, list };
        touchOpened(p);
        prevEl.innerHTML = '<div class="pv-bar"><button class="pd-btn pv-done">完成</button><div class="pv-t"><b></b><span></span></div><div class="pv-act"></div></div><div class="pv-body"></div>';
        U.q('.pv-done', prevEl).addEventListener('click', closePreview);
        const i = list.indexOf(p);
        NS.UI.bindBtns(U.q('.pv-act', prevEl), [
          { icon: 'chevron-left', title: '上一个', disabled: i <= 0, onTap: () => openPreview(list[i - 1], list) },
          { icon: 'chevron-right', title: '下一个', disabled: i >= list.length - 1, onTap: () => openPreview(list[i + 1], list) },
          { icon: 'share', title: '共享', onTap: (e, el) => ui.menu(el, [
            { title: '拷贝', icon: 'square-on-square', onTap: () => { clip = { paths: [p], cut: false }; api.toast('已拷贝'); } },
            { title: '拷贝到…', icon: 'folder', onTap: () => picker([p], true) }, { title: '移动到…', icon: 'folder-fill', onTap: () => picker([p], false) },
            { title: '重命名', icon: 'pencil', onTap: () => rename(prev.path) }, { title: '标签', icon: 'checkmark-circle-fill', onTap: () => tagMenu(el, [p]) },
            { title: '获取信息', icon: 'info-circle', onTap: () => info(p) }, { title: '下载到本机', icon: 'square-and-arrow-down', onTap: () => download(p) }, '-',
            { title: '删除', icon: 'trash', danger: true, onTap: () => confirmDelete([p]) }]) }
        ]);
        paintPrevTitle();
        const pb = U.q('.pv-body', prevEl), k = kindOf(st);
        if (k === 'image') pvImage(pb, st);
        else if (isTextKind(k)) pvText(pb, st, k);
        else pvInfo(pb, st, k);
        prevEl.classList.add('on');
      }
      function closePreview() { flushSave(); prev = null; prevEl.classList.remove('on'); setTimeout(() => { if (!prev) prevEl.innerHTML = ''; }, 260); refresh(); }
      function closePreviewIf(paths) { if (prev && paths.some(q => under(prev.path, q))) { prev = null; prevEl.classList.remove('on'); prevEl.innerHTML = ''; } }
      function pvImage(pb, st) {
        const u = NS.photoLib.url(FS(), { path: st.path, m: st.mtime, size: st.size, mime: st.mime });
        pb.innerHTML = '<div class="pv-img"><img draggable="false" alt="" src="' + u + '"></div><div class="pv-zoom"><button data-z="-">−</button><span>100%</span><button data-z="+">+</button><button data-z="0">适应</button></div>';
        const box = U.q('.pv-img', pb), img = U.q('img', pb), lab = U.q('.pv-zoom span', pb);
        let z = 1, x = 0, y = 0;
        const apply = () => { img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')'; lab.textContent = Math.round(z * 100) + '%'; };
        const setZ = nz => { z = U.clamp(nz, 0.5, 6); if (z <= 1) { x = 0; y = 0; } apply(); };
        U.on(pb, 'click', '.pv-zoom button', (e, b) => { const d = b.getAttribute('data-z'); if (d === '0') { z = 1; x = 0; y = 0; apply(); } else setZ(z * (d === '+' ? 1.4 : 1 / 1.4)); });
        box.addEventListener('wheel', e => { e.preventDefault(); setZ(z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)); }, { passive: false });
        box.addEventListener('dblclick', () => { if (z > 1) { z = 1; x = 0; y = 0; } else z = 2.5; apply(); });
        let drag = null;
        box.addEventListener('pointerdown', e => { if (z <= 1) return; drag = { sx: e.clientX, sy: e.clientY, x, y }; box.setPointerCapture(e.pointerId); });
        box.addEventListener('pointermove', e => { if (!drag) return; const sc = (OSSim.screen && OSSim.screen.scale) || 1; x = drag.x + (e.clientX - drag.sx) / sc; y = drag.y + (e.clientY - drag.sy) / sc; apply(); });
        ['pointerup', 'pointercancel'].forEach(t => box.addEventListener(t, () => { drag = null; }));
      }
      function pvText(pb, st, k) {
        let txt = ''; try { txt = FS().read(st.path); } catch (e) {}
        pb.innerHTML = '<div class="pv-ed"><textarea spellcheck="false" class="' + (k === 'code' ? 'mono' : '') + '" placeholder="开始输入…"></textarea><div class="pv-stat">已存储</div></div>';
        const ta = U.q('textarea', pb), stt = U.q('.pv-stat', pb);
        ta.value = txt;
        ta.addEventListener('input', () => {
          dirty = { p: prev.path, v: ta.value }; stt.textContent = '正在存储…'; clearTimeout(saveTimer);
          saveTimer = setTimeout(() => { flushSave(); stt.textContent = '已存储 ' + U.pad(new Date().getHours()) + ':' + U.pad(new Date().getMinutes()); paintPrevTitle(); }, 500);
        });
        if (!txt) setTimeout(() => ta.focus(), 300);
      }
      function pvInfo(pb, st, k) {
        let txt = ''; try { txt = FS().read(st.path); } catch (e) {}
        const printable = txt && !/[\x00-\x08\x0e-\x1f]/.test(txt.slice(0, 400));
        let main = '';
        if (k === 'pdf' && printable) {
          const lines = txt.split('\n').filter(l => l.charAt(0) !== '%'), title = (lines.shift() || st.name).trim(), paras = lines.join('\n').split(/\n{2,}/).filter(s => s.trim());
          const pages = []; let cur = '';
          paras.forEach(s => { if ((cur + s).length > 520 && cur) { pages.push(cur); cur = ''; } cur += s + '\n\n'; }); if (cur || !pages.length) pages.push(cur);
          main = '<div class="pv-pdf">' + pages.map((pg, i) => '<div class="pv-page">' + (i === 0 ? '<h2>' + U.esc(title) + '</h2>' : '') + '<div class="pv-pt">' + U.esc(pg.trim()) + '</div><em>第 ' + (i + 1) + ' 页，共 ' + pages.length + ' 页</em></div>').join('') + '</div>';
        } else {
          const ex = printable ? txt.split('\n').filter(l => l.trim()).slice(0, k === 'zip' ? 14 : 8).join('\n') : '';
          main = '<div class="pv-card">' + icoImg(st, 'fl-ico big') + '<b>' + U.esc(st.name) + '</b><span>' + kindName(st) + ' · ' + U.fmtBytes(st.size) + '</span><span>修改于 ' + fullDate(st.mtime) + '</span>' +
            (ex ? '<h4>' + (k === 'zip' ? '归档内容' : '内容摘要') + '</h4><pre>' + U.esc(ex.slice(0, 600)) + '</pre>' : '<p>此类型暂无内置预览，可下载到本机查看。</p>') + '<button class="pv-dl">下载到本机</button></div>';
        }
        pb.innerHTML = main;
        const dl = U.q('.pv-dl', pb); if (dl) dl.addEventListener('click', () => download(st.path));
      }
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || !prev || (e.target && e.target.tagName === 'TEXTAREA')) { if (e.key === 'Escape' && prev && api.isActive()) closePreview(); return; }
        const i = prev.list.indexOf(prev.path);
        if (e.key === 'Escape') closePreview();
        else if (e.key === 'ArrowLeft' && i > 0) openPreview(prev.list[i - 1], prev.list);
        else if (e.key === 'ArrowRight' && i < prev.list.length - 1) openPreview(prev.list[i + 1], prev.list);
      });

      /* ---------- 生命周期 ---------- */
      let ro = null, chT = null, started = false, pending = null;
      try { ro = new ResizeObserver(() => { layout(); }); ro.observe(root); api.cleanup(() => ro.disconnect()); } catch (e) {}
      function start() {
        if (started || !FS()) return;
        started = true; purgeOld();
        try { const off = FS().on('change', () => { clearTimeout(chT); chT = setTimeout(() => { if (!prev && !selecting) refresh(); }, 120); }); if (typeof off === 'function') api.cleanup(off); } catch (e) {}
        paintMain();
        if (pending) { const p = pending; pending = null; showParams(p); }
      }
      layout(); paintMain(); start();
      if (!started) api.on('fs', start);
      api.cleanup(() => { clearTimeout(chT); flushSave(); });
      function showParams(pr) {
        const p = pr && pr.path; if (!p) return;
        if (!FS()) { pending = pr; return; }
        const st = stat(p); if (!st) return api.toast('找不到该文件', { icon: 'exclamation-circle-fill' });
        if (st.isDir) { go({ t: 'dir', path: p }); return; }
        go({ t: 'dir', path: parentOf(p) });
        openPreview(p, items.filter(x => !x.st.isDir).map(x => x.st.path));
      }
      return {
        onShow(pr) { layout(); showParams(pr); },
        onHide() { flushSave(); },
        onTerminate() { flushSave(); }
      };
    }
  });
})();
