/* ===========================================================
   Android · 文件（类别 / 存储设备 / 浏览 VFS / 打开文本和图片 / 新建、重命名、删除）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, fmtBytes, fmtDate } = OSSim.u;
  const ROOT = '/storage/emulated/0';
  const CATS = [
    { id: 'dl', name: '下载内容', icon: 'download', dir: ROOT + '/Download' },
    { id: 'img', name: '图片', icon: 'image', test: s => /^image\//.test(s.mime) },
    { id: 'vid', name: '视频', icon: 'movie', test: s => /^video\//.test(s.mime) },
    { id: 'aud', name: '音频', icon: 'music_note', test: s => /^audio\//.test(s.mime) },
    { id: 'doc', name: '文档', icon: 'description', test: s => /^(text\/|application\/(pdf|msword|vnd))/.test(s.mime) },
    { id: 'apk', name: '应用', icon: 'android', test: s => /\.apk$/i.test(s.name) }
  ];
  function typeIcon(s) {
    if (s.isDir) return 'folder.f';
    if (/^image\//.test(s.mime)) return 'image_f';
    if (/^video\//.test(s.mime)) return 'video_file';
    if (/^audio\//.test(s.mime)) return 'audio_file_f';
    if (/pdf/.test(s.mime)) return 'picture_as_pdf';
    if (/zip/.test(s.mime)) return 'folder_zip';
    if (/^text\//.test(s.mime) || /json/.test(s.mime)) return 'description_f';
    return 'insert_drive_file';
  }
  const ZH = { DCIM: 'DCIM', Download: 'Download', Documents: 'Documents', Pictures: 'Pictures', Music: 'Music', Movies: 'Movies' };

  NS.defineApp({
    id: 'files', name: '文件', py: 'wenjian', icon: 'files', small: 'folder.f',
    render(view, api) {
      const { sys, ui, ic } = api;
      const fs = sys.fs;
      const st = api.stack(view);
      const home = ui.page({ title: '文件', back: false, bar: false, cls: 'fl-home' });
      home.content.innerHTML = '<div class="nt-top"><div class="m-search rp fl-sb">' + ic('search') + '<span class="ph">在文件中搜索</span><div class="st-me">' + ic('account_circle.f', 's32') + '</div></div></div>' +
        '<div class="m-sub flat">类别</div><div class="fl-cats">' + CATS.map(c => '<div class="fc rp" data-cat="' + c.id + '">' + ic(c.icon) + '<span>' + c.name + '</span></div>').join('') + '</div>' +
        '<div class="m-sub flat">存储设备</div><div class="fl-stor rp"><div class="fs-ic">' + ic('smartphone') + '</div><div class="fs-t"><b>内部存储</b><span class="fs-u"></span><div class="m-linear"><i></i></div></div>' + ic('chevron_right', 's20') + '</div>' +
        '<div class="m-sub flat">收藏</div><div class="fl-favs"></div><div style="height:90px"></div>';
      function drawHome() {
        let bytes = 0; try { fs.walk(ROOT, s => { if (!s.isDir) bytes += s.size; }); } catch (e) {}
        const used = 43.5 + bytes / 1e9;
        q('.fs-u', home).textContent = '已使用 ' + used.toFixed(1) + ' GB，共 128 GB';
        q('.fl-stor .m-linear', home).style.setProperty('--v', used / 128);
        q('.fl-favs', home).innerHTML = ['Download', 'DCIM/Camera', 'Documents'].map(p => '<div class="m-li rp" data-dir="' + ROOT + '/' + p + '"><div class="lead"><div class="fl-ic">' + ic('folder.f') + '</div></div><div class="txt"><div class="hd">' + p.split('/').pop() + '</div><div class="sp">内部存储/' + p + '</div></div></div>').join('');
      }
      drawHome();
      home.addEventListener('click', e => {
        const c = e.target.closest('[data-cat]'); if (c) { st.push(catPage(CATS.find(x => x.id === c.dataset.cat))); return; }
        if (e.target.closest('.fl-stor')) { st.push(dirPage(ROOT)); return; }
        const d = e.target.closest('[data-dir]'); if (d) { st.push(dirPage(d.dataset.dir)); return; }
        if (e.target.closest('.fl-sb')) st.push(searchPage());
      });
      st.push(home);

      function rowHtml(s) {
        const sub = s.isDir ? (() => { try { return fs.list(s.path).length + ' 项'; } catch (e) { return ''; } })() : fmtBytes(s.size) + ' · ' + fmtDate(new Date(s.mtime), 'M月D日');
        const isImg = !s.isDir && /^image\//.test(s.mime);
        return '<div class="m-li rp fl-row" data-p="' + esc(s.path) + '"><div class="lead">' + (isImg ? '<div class="fl-th" style="background-image:url(&quot;' + fs.read(s.path) + '&quot;)"></div>' : '<div class="fl-ic' + (s.isDir ? '' : ' f') + '">' + ic(typeIcon(s)) + '</div>') + '</div>' +
          '<div class="txt"><div class="hd">' + esc(s.name) + '</div><div class="sp">' + esc(sub) + '</div></div><div class="tr"><button class="m-icbtn rp" data-more="1">' + ic('more_vert') + '</button></div></div>';
      }
      function bindRows(el, refresh) {
        el.addEventListener('click', e => {
          const r = e.target.closest('.fl-row'); if (!r) return;
          const s = fs.stat(r.dataset.p); if (!s) return;
          if (e.target.closest('[data-more]')) { rowMenu(s, e.target.closest('[data-more]'), refresh); return; }
          if (s.isDir) st.push(dirPage(s.path)); else openFile(s);
        });
      }
      function rowMenu(s, anchor, refresh) {
        api.menu(anchor, [{ label: '打开', icon: 'open_in_new' }, { label: '重命名', icon: 'drive_file_rename' }, { label: '详细信息', icon: 'info' }, { label: '分享', icon: 'share' }, { label: '删除', icon: 'delete' }]).then(it => {
          if (!it) return;
          if (it.label === '打开') { if (s.isDir) st.push(dirPage(s.path)); else openFile(s); }
          else if (it.label === '重命名') api.dialog({ title: '重命名', html: '<label class="m-field"><input value="' + esc(s.name) + '" placeholder=" "><label>名称</label></label>', actions: [{ label: '取消' }, { label: '确定', onClick: d => { const v = q('input', d).value.trim(); if (!v || v === s.name) return; try { fs.mv(s.path, fs.dirname(s.path) + '/' + v); refresh(); } catch (er) { api.toast('无法重命名：' + er.code); return false; } } }] });
          else if (it.label === '详细信息') api.dialog({ title: s.name, html: '<div class="fl-info"><div><span>类型</span><b>' + (s.isDir ? '文件夹' : esc(s.mime)) + '</b></div><div><span>大小</span><b>' + (s.isDir ? '-' : fmtBytes(s.size)) + '</b></div><div><span>位置</span><b>' + esc(s.path.replace(ROOT, '内部存储')) + '</b></div><div><span>修改时间</span><b>' + fmtDate(new Date(s.mtime), 'YYYY年M月D日 HH:mm') + '</b></div></div>', actions: [{ label: '关闭' }] });
          else if (it.label === '分享') api.toast('分享（模拟）');
          else api.dialog({ title: '要删除“' + s.name + '”吗？', text: s.isDir ? '文件夹中的所有内容也会被删除。' : '此文件会被永久删除。', actions: [{ label: '取消' }, { label: '删除', value: 1 }] }).then(v => { if (v) { try { fs.rm(s.path, { recursive: true }); } catch (er) {} refresh(); api.snack('已删除“' + s.name + '”'); } });
        });
      }
      function dirPage(path) {
        const rel = path.replace(ROOT, '').split('/').filter(Boolean);
        const p = ui.page({ title: rel.length ? rel[rel.length - 1] : '内部存储', cls: 'fl-dir', actions: [{ id: 'sort', icon: 'sort', title: '排序' }, { id: 'more', icon: 'more_vert' }],
          onAction: (a, el) => { if (a === 'sort') api.toast('按名称排序'); else api.menu(el, [{ label: '新建文件夹', icon: 'create_new_folder' }, { label: '新建文本文档', icon: 'note_add' }]).then(it => it && create(it.label === '新建文件夹')); } });
        p.content.innerHTML = '<div class="fl-crumb">' + ['内部存储'].concat(rel).map((x, i) => '<button class="m-chip rp" data-i="' + i + '">' + esc(x) + '</button>').join(ic('chevron_right', 's16')) + '</div><div class="fl-list"></div><div style="height:90px"></div>';
        p.appendChild(h('<button class="m-fab rp" title="新建">' + ic('add') + '</button>'));
        const list = q('.fl-list', p);
        function draw() {
          let items = []; try { items = fs.list(path); } catch (e) {}
          list.innerHTML = items.length ? items.map(rowHtml).join('') : '<div class="st-empty">' + ic('folder_open', 's48') + '<div>此文件夹是空的</div></div>';
        }
        function create(folder) {
          api.dialog({ title: folder ? '新建文件夹' : '新建文本文档', html: '<label class="m-field"><input value="' + (folder ? '新建文件夹' : '新建文本.txt') + '" placeholder=" "><label>名称</label></label>', actions: [{ label: '取消' }, { label: '创建', onClick: d => {
            const v = q('input', d).value.trim(); if (!v) return false;
            const name = fs.uniqueName(path, v.replace(/\.txt$/, ''), folder ? '' : '.txt');
            try { if (folder) fs.mkdir(path + '/' + name); else fs.write(path + '/' + name, ''); } catch (er) { api.toast('无法创建'); }
            draw(); if (!folder) setTimeout(() => openFile(fs.stat(path + '/' + name)), 250);
          } }] });
        }
        q('.fl-crumb', p).addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (!c) return; const back = rel.length - +c.dataset.i; for (let i = 0; i < back; i++) st.pop(i === back - 1); });
        q('.m-fab', p).addEventListener('click', e => api.menu(e.currentTarget, [{ label: '新建文件夹', icon: 'create_new_folder' }, { label: '新建文本文档', icon: 'note_add' }]).then(it => it && create(it.label === '新建文件夹')));
        bindRows(list, draw);
        p._onResume = draw;
        draw();
        return p;
      }
      function catPage(c) {
        if (c.dir) return dirPage(c.dir);
        const p = ui.page({ title: c.name, cls: 'fl-dir' });
        const list = h('<div class="fl-list"></div>'); p.content.appendChild(list);
        function draw() {
          const out = []; try { fs.walk(ROOT, s => { if (!s.isDir && c.test(s)) out.push(s); }); } catch (e) {}
          out.sort((a, b) => b.mtime - a.mtime);
          list.innerHTML = out.length ? (c.id === 'img' ? '<div class="pt-grid fl-grid">' + out.map(s => '<div class="pt-c fl-row" data-p="' + esc(s.path) + '" style="background-image:url(&quot;' + fs.read(s.path) + '&quot;)"></div>').join('') + '</div>' : out.map(rowHtml).join('')) : '<div class="st-empty">' + ic(c.icon, 's48') + '<div>没有' + c.name + '</div></div>';
        }
        bindRows(list, draw); draw(); p._onResume = draw;
        return p;
      }
      function searchPage() {
        const p = ui.page({ title: '', bar: false });
        p.content.innerHTML = '<div class="st-sbar"><button class="m-icbtn rp" data-x="back">' + ic('arrow_back') + '</button><input placeholder="在文件中搜索" spellcheck="false"></div><div class="fl-list"></div>';
        const inp = q('input', p), list = q('.fl-list', p);
        const draw = () => { const v = inp.value.trim().toLowerCase(); if (!v) { list.innerHTML = ''; return; } const out = []; try { fs.walk(ROOT, s => { if (s.path !== ROOT && s.name.toLowerCase().includes(v)) out.push(s); }); } catch (e) {} list.innerHTML = out.slice(0, 40).map(rowHtml).join('') || '<div class="st-hint">没有找到“' + esc(inp.value) + '”</div>'; };
        inp.addEventListener('input', draw); setTimeout(() => inp.focus(), 380);
        q('[data-x="back"]', p).addEventListener('click', () => st.pop());
        bindRows(list, draw);
        return p;
      }
      function openFile(s) {
        if (!s) return;
        const ok = OSSim.office && OSSim.office.kindOfPath(s.name);
        if (ok && NS.officeAppOf) { sys.openApp(NS.officeAppOf(ok), { args: { path: s.path }, from: null }); return; }
        if (/^(image|video)\//.test(s.mime) && /^data:image/.test(fs.read(s.path))) { sys.openApp('photos', { args: { open: s.path }, from: null }); return; }
        if (/^text\/|json/.test(s.mime) || /\.(txt|md|csv|log|prop)$/i.test(s.name)) { st.push(textPage(s)); return; }
        if (/^audio\//.test(s.mime)) { api.snack('正在播放“' + s.name + '”（模拟）'); return; }
        api.dialog({ title: '无法打开文件', text: '没有可以打开“' + s.name + '”的应用。', actions: [{ label: '确定' }] });
      }
      function textPage(s) {
        const p = ui.page({ title: s.name, cls: 'fl-text', actions: [{ id: 'save', icon: 'save', title: '保存' }], onAction: () => { fs.write(s.path, q('textarea', p).value); api.toast('已保存'); } });
        p.content.innerHTML = '<textarea class="fl-ta" spellcheck="false"></textarea>';
        q('textarea', p).value = fs.read(s.path);
        p._onPop = () => { const v = q('textarea', p).value; if (v !== fs.read(s.path)) { fs.write(s.path, v); api.toast('已自动保存'); } };
        return p;
      }
      api.on('resume', drawHome);
    }
  });
})();
