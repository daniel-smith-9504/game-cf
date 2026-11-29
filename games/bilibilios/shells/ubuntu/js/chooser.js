/* OSSim · Ubuntu —— GTK4 文件选择器（附着在窗口上的模态面板）
   NS.fileChooser(api, { mode:'open'|'save'|'folder', title, name, dir, accept(stat)→bool }) → Promise<path|null> */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  NS.fileChooser = function (api, o) {
    o = o || {};
    const fs = api.fs, HOME = NS.HOME;
    const mode = o.mode || 'open';
    return new Promise(resolve => {
      let cur = o.dir && fs.isDir(o.dir) ? o.dir : HOME;
      let sel = null;
      const places = [['最近', 'document-open-recent', 'recent'], ['主目录', 'user-home', HOME], ['桌面', 'user-desktop', HOME + '/桌面'], ['文档', 'folder-documents', HOME + '/文档'],
        ['下载', 'folder-download', HOME + '/下载'], ['音乐', 'folder-music', HOME + '/音乐'], ['图片', 'folder-pictures', HOME + '/图片'], ['视频', 'folder-videos', HOME + '/视频'], ['其他位置', 'list-add', '/']];
      const okLabel = mode === 'save' ? '保存' : mode === 'folder' ? '选择' : '打开';
      const scrim = h('<div class="ub-sheet-scrim ub-fc-scrim"><div class="ub-fc">' +
        '<div class="ub-fc-hb"><button class="ub-btn" data-x>取消</button><div class="ub-fc-title">' + esc(o.title || (mode === 'save' ? '保存文件' : '打开文件')) + '</div><button class="ub-btn suggested" data-ok>' + okLabel + '</button></div>' +
        (mode === 'save' ? '<div class="ub-fc-name"><span>名称</span><input class="ub-entry" type="text"></div>' : '') +
        '<div class="ub-fc-main"><div class="ub-fc-side"></div><div class="ub-fc-right"><div class="ub-fc-path"></div><div class="ub-fc-head"><span>名称</span><span>大小</span><span>修改时间</span></div><div class="ub-fc-list"></div></div></div>' +
      '</div></div>');
      q('.ub-frame', api.win.el).appendChild(scrim);
      requestAnimationFrame(() => scrim.classList.add('show'));
      const nameIn = q('.ub-fc-name input', scrim);
      if (nameIn) { nameIn.value = o.name || '未命名文档.txt'; setTimeout(() => { nameIn.focus(); const i = nameIn.value.lastIndexOf('.'); nameIn.setSelectionRange(0, i > 0 ? i : nameIn.value.length); }, 60); }
      const okBtn = q('[data-ok]', scrim);
      function paint() {
        q('.ub-fc-side', scrim).innerHTML = places.map(p => '<button class="ub-side-item' + (p[2] === cur ? ' on' : '') + '" data-p="' + esc(p[2]) + '">' + ui.ic(p[1]) + '<span>' + p[0] + '</span></button>').join('');
        let items = [];
        if (cur === 'recent') items = (api.settings.recent || []).map(p => fs.stat(p)).filter(Boolean);
        else { try { items = fs.list(cur); } catch (e) {} }
        if (mode === 'folder') items = items.filter(s => s.isDir);
        const rel = cur === 'recent' ? '最近' : cur === HOME ? '主目录' : cur.replace(HOME + '/', '').replace(HOME, '~');
        q('.ub-fc-path', scrim).innerHTML = (cur !== 'recent' && cur !== '/' ? '<button class="ub-btn flat small" data-up>' + ui.ic('go-up') + '</button>' : '') + '<span class="pp">' + esc(rel) + '</span>' +
          (mode !== 'open' && cur !== 'recent' ? '<button class="ub-btn flat small" data-mk title="新建文件夹">' + ui.ic('folder-new') + '</button>' : '');
        q('.ub-fc-list', scrim).innerHTML = items.length ? items.map(s => {
          const ok = s.isDir || !o.accept || o.accept(s);
          return '<button class="ub-fc-row' + (sel === s.path ? ' sel' : '') + (ok ? '' : ' dis') + '" data-p="' + esc(s.path) + '" data-dir="' + (s.isDir ? 1 : 0) + '"><span class="n"><img src="' + ui.fileIconUrl(s, { home: HOME }) + '">' + esc(s.name) + '</span><span class="s">' + (s.isDir ? '' : ui.fmtSize(s.size)) + '</span><span class="t">' + ui.fmtTime(s.mtime) + '</span></button>';
        }).join('') : '<div class="ub-fc-empty">文件夹为空</div>';
        okBtn.disabled = mode === 'open' ? !sel : mode === 'save' ? cur === 'recent' : false;
      }
      paint();
      function close(v) { scrim.classList.remove('show'); setTimeout(() => scrim.remove(), 180); document.removeEventListener('keydown', key, true); resolve(v); }
      function accept() {
        if (mode === 'open') { if (sel) close(sel); return; }
        if (mode === 'folder') { close(sel && fs.isDir(sel) ? sel : cur); return; }
        const nm = (nameIn.value || '').trim();
        if (!nm || cur === 'recent') return;
        const p = (cur === '/' ? '' : cur) + '/' + nm;
        if (fs.isDir(p)) { cur = p; sel = null; paint(); return; }
        if (fs.exists(p)) {
          ui.alert({ parent: api.win.el, title: '替换“' + nm + '”？', body: '该文件已存在于“' + fs.basename(cur) + '”中。替换它将覆盖其内容。', buttons: [{ id: 'c', label: '取消' }, { id: 'r', label: '替换', style: 'destructive' }] })
            .then(id => { if (id === 'r') close(p); });
          return;
        }
        close(p);
      }
      scrim.addEventListener('click', e => {
        if (e.target.closest('[data-x]')) return close(null);
        if (e.target.closest('[data-ok]')) return accept();
        if (e.target.closest('[data-up]')) { cur = fs.dirname(cur); sel = null; paint(); return; }
        if (e.target.closest('[data-mk]')) {
          ui.prompt({ parent: api.win.el, title: '新建文件夹', value: fs.uniqueName(cur, '未命名文件夹'), okLabel: '创建' }).then(n => { if (n) { try { fs.mkdir(cur + '/' + n); cur = cur + '/' + n; paint(); } catch (er) {} } });
          return;
        }
        const sp = e.target.closest('.ub-fc-side .ub-side-item');
        if (sp) { cur = sp.getAttribute('data-p'); sel = null; paint(); return; }
        const r = e.target.closest('.ub-fc-row');
        if (r && !r.classList.contains('dis')) {
          sel = r.getAttribute('data-p');
          if (mode === 'save' && r.getAttribute('data-dir') !== '1') nameIn.value = fs.basename(sel);
          qa('.ub-fc-row', scrim).forEach(x => x.classList.toggle('sel', x === r));
          okBtn.disabled = mode === 'save' ? false : false;
        }
      });
      scrim.addEventListener('dblclick', e => {
        const r = e.target.closest('.ub-fc-row');
        if (!r || r.classList.contains('dis')) return;
        if (r.getAttribute('data-dir') === '1') { cur = r.getAttribute('data-p'); sel = null; paint(); }
        else if (mode === 'open') close(r.getAttribute('data-p'));
        else if (mode === 'save') { nameIn.value = fs.basename(r.getAttribute('data-p')); accept(); }
      });
      const key = e => {
        if (!document.body.contains(scrim)) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); }
        else if (e.key === 'Enter' && !e.target.closest('.ub-alert')) { e.preventDefault(); e.stopPropagation(); accept(); }
      };
      document.addEventListener('keydown', key, true);
    });
  };
})();
