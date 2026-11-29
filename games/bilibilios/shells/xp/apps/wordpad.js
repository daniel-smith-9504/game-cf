/* ===========================================================
   OSSim · Windows XP —— 写字板（带格式文字：字体、字号、粗斜下划线、颜色、对齐、项目符号）
   保存格式：.rtf 文件内存放 "{\rtf1\ossim}" 前缀 + HTML（本复刻私有格式）；也可存为纯文本
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc, fmtDate } = OSSim.u;
  const MAGIC = '{\\rtf1\\ossim}';
  const FONTS = ['宋体', '黑体', '楷体', '仿宋', 'Arial', 'Times New Roman', 'Courier New', 'Tahoma', 'Verdana'];
  const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const COLORS = ['#000000', '#800000', '#008000', '#808000', '#000080', '#800080', '#008080', '#808080', '#c0c0c0', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff'];
  const tb = (k, title, svg) => '<button class="xp-tbtn wp-b" data-c="' + k + '" title="' + title + '"><svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges">' + svg + '</svg></button>';
  const ICONS = {
    new: '<path d="M3.5 1.5H10L12.5 4V14.5H3.5Z" fill="#fff" stroke="#000"/>',
    open: '<path d="M1.5 4.5H6L7 5.5H13.5V13.5H1.5Z" fill="#f5cf62" stroke="#7a5a10"/>',
    save: '<rect x="2.5" y="2.5" width="11" height="11" fill="#2a4a8a" stroke="#000"/><rect x="4" y="3" width="8" height="5" fill="#fff"/><rect x="5" y="10" width="6" height="3" fill="#ccc"/>',
    print: '<rect x="2.5" y="6.5" width="11" height="5" fill="#ddd" stroke="#000"/><rect x="4.5" y="2.5" width="7" height="4" fill="#fff" stroke="#000"/><rect x="4.5" y="10.5" width="7" height="3" fill="#fff" stroke="#000"/>',
    find: '<circle cx="6.5" cy="6.5" r="3.5" fill="#cfe8ff" stroke="#000"/><path d="M9 9L14 14" stroke="#000" stroke-width="2"/>',
    cut: '<circle cx="4.5" cy="12" r="2.2" fill="none" stroke="#000"/><circle cx="11.5" cy="12" r="2.2" fill="none" stroke="#000"/><path d="M5.5 10L11 2M10.5 10L5 2" stroke="#000"/>',
    copy: '<path d="M1.5 1.5H8.5V10.5H1.5Z" fill="#fff" stroke="#000"/><path d="M6.5 5.5H14.5V14.5H6.5Z" fill="#fff" stroke="#000"/>',
    paste: '<rect x="2.5" y="3.5" width="9" height="11" fill="#c49a5a" stroke="#000"/><rect x="7.5" y="7.5" width="7" height="7" fill="#fff" stroke="#000"/>',
    undo: '<path d="M4 7H10A3 3 0 0 1 10 13H6" fill="none" stroke="#1d5fd0" stroke-width="2"/><path d="M1 7L5 3V11Z" fill="#1d5fd0"/>',
    date: '<rect x="2.5" y="2.5" width="11" height="11" fill="#fff" stroke="#000"/><rect x="3" y="3" width="10" height="3" fill="#d84a2a"/><path d="M5 8H7M9 8H11M5 11H7M9 11H11" stroke="#555"/>',
    bold: '<text x="8" y="13" text-anchor="middle" font-family="Times New Roman" font-weight="bold" font-size="13">B</text>',
    italic: '<text x="8" y="13" text-anchor="middle" font-family="Times New Roman" font-style="italic" font-size="13">I</text>',
    underline: '<text x="8" y="12" text-anchor="middle" font-family="Times New Roman" font-size="12">U</text><path d="M4 14.5H12" stroke="#000"/>',
    color: '<text x="8" y="11" text-anchor="middle" font-family="Times New Roman" font-size="11">A</text><rect x="2" y="12" width="12" height="3" fill="#d00"/>',
    left: '<path d="M2 3H14M2 6H10M2 9H14M2 12H10" stroke="#000"/>', center: '<path d="M2 3H14M4 6H12M2 9H14M4 12H12" stroke="#000"/>', right: '<path d="M2 3H14M6 6H14M2 9H14M6 12H14" stroke="#000"/>',
    bullets: '<rect x="2" y="3" width="2" height="2"/><rect x="2" y="7" width="2" height="2"/><rect x="2" y="11" width="2" height="2"/><path d="M6 4H14M6 8H14M6 12H14" stroke="#000"/>'
  };

  NS.apps.wordpad = {
    id: 'wordpad', name: '写字板', icon: 'wordpad', exe: 'wordpad.exe', mem: 7, w: 700, h: 520, minW: 360, minH: 260,
    title: (a, S) => (a.path ? S.displayName(a.path) : '文档') + ' - 写字板',
    render(body, api) {
      const S = api.S, fs = api.fs;
      let path = api.args.path || null, dirty = false;
      body.innerHTML = '<div class="ex-bar wp-bar">' + ['new', 'open', 'save', '|', 'print', 'find', '|', 'cut', 'copy', 'paste', 'undo', '|', 'date'].map(k => k === '|' ? '<span class="ex-sep"></span>' : tb(k, { new: '新建', open: '打开', save: '保存', print: '打印', find: '查找', cut: '剪切', copy: '复制', paste: '粘贴', undo: '撤消', date: '日期/时间' }[k], ICONS[k])).join('') + '</div>' +
        '<div class="ex-bar wp-bar"><select class="wf">' + FONTS.map(f => '<option>' + f + '</option>').join('') + '</select><select class="ws">' + SIZES.map(s => '<option' + (s === 10 ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><select><option>中文 GB2312</option><option>西方</option></select><span class="ex-sep"></span>' +
        ['bold', 'italic', 'underline', 'color', '|', 'left', 'center', 'right', 'bullets'].map(k => k === '|' ? '<span class="ex-sep"></span>' : tb(k, { bold: '粗体', italic: '斜体', underline: '下划线', color: '颜色', left: '左对齐', center: '居中', right: '右对齐', bullets: '项目符号' }[k], ICONS[k])).join('') + '</div>' +
        '<div class="wp-ruler"><div class="wp-rin"></div></div><div class="wp-doc"><div class="wp-page" contenteditable="true" spellcheck="false"></div></div><div class="xp-status"><div>按 F1 获取帮助</div><div class="fx" style="width:60px">数字</div></div>';
      const ed = q('.wp-page', body);
      /* 网络策略：Ctrl+V / 拖入网页内容时只留文字和基本格式，去掉远程图片等外部资源（shared/web/safehtml.js） */
      if (OSSim.web && OSSim.web.guardEditable) OSSim.web.guardEditable(ed);
      q('.wp-rin', body).innerHTML = Array.from({ length: 40 }, (_, i) => '<i style="left:' + i * 19 + 'px" class="' + (i % 4 ? '' : 'm') + '">' + (i % 4 ? '' : '<b>' + i / 4 + '</b>') + '</i>').join('');
      document.execCommand('styleWithCSS', false, true);
      function cmd(c, v) { ed.focus(); document.execCommand(c, false, v); dirty = true; }
      function title() { api.setTitle((path ? S.displayName(path) : '文档') + ' - 写字板'); }
      function load(p) {
        let t = ''; try { t = fs.read(p); } catch (e) { api.msgbox({ icon: 'warning', text: '无法打开 ' + p }); return; }
        if (t.indexOf(MAGIC) === 0) ed.innerHTML = OSSim.web && OSSim.web.stripExternal ? OSSim.web.stripExternal(t.slice(MAGIC.length)) : t.slice(MAGIC.length);
        else if (/^\{\\rtf/.test(t)) ed.textContent = t.replace(/\{\\\*[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/gi, '').trim();
        else ed.innerHTML = esc(t).replace(/\r?\n/g, '<br>');
        path = fs.norm(p); dirty = false; title(); S.addRecent(path);
      }
      function writeTo(p) {
        const txt = /\.txt$/i.test(p);
        fs.write(p, txt ? ed.innerText.replace(/\n/g, '\r\n') : MAGIC + ed.innerHTML, { mime: txt ? 'text/plain' : 'text/rtf' });
        path = fs.norm(p); dirty = false; title(); return true;
      }
      async function saveAs() { const p = await api.fileDialog({ mode: 'save', title: '保存为', dir: path ? fs.dirname(path) : S.paths.docs, name: path ? fs.basename(path).replace(/\.[^.]+$/, '') : '文档', filters: [{ label: 'RTF 格式 (RTF)', ext: ['rtf'] }, { label: '文本文档', ext: ['txt'] }] }); return p ? writeTo(p) : false; }
      async function save() { return path ? writeTo(path) : saveAs(); }
      async function confirm() { if (!dirty) return true; const r = await api.msgbox({ icon: 'warning', text: '是否保存对 ' + (path ? fs.basename(path) : '文档') + ' 的更改?', buttons: ['是(&Y)', '否(&N)', '取消'] }); if (r === 0) return await save(); return r === 1; }
      api.onClose(() => { if (!dirty) return true; confirm().then(ok => { if (ok) api.close(true); }); return false; });
      async function open() { if (!(await confirm())) return; const p = await api.fileDialog({ title: '打开', dir: S.paths.docs, filters: [{ label: '所有文档 (*.rtf;*.txt)', ext: ['rtf', 'txt', 'doc'] }, { label: '所有文件', ext: ['*'] }] }); if (p) load(p); }
      async function newDoc() { if (await confirm()) { ed.innerHTML = ''; path = null; dirty = false; title(); } }
      function colorPop(anchor) {
        api.menu(COLORS.map((c, i) => ({ label: ['黑色', '暗红', '绿色', '橄榄色', '深蓝', '紫色', '青色', '灰色', '银色', '红色', '亮绿', '黄色', '蓝色', '紫红', '浅蓝', '白色'][i], icon: null, action: () => cmd('foreColor', c) })), { anchor });
      }
      function actOn(k, el) {
        if (k === 'new') newDoc(); else if (k === 'open') open(); else if (k === 'save') save();
        else if (k === 'print') api.msgbox({ icon: 'warning', text: '没有安装打印机。' });
        else if (k === 'find') api.prompt({ title: '查找', label: '查找内容(N):' }).then(v => { if (v && !window.find(v)) api.msgbox({ icon: 'info', text: '写字板已完成对文档的搜索。' }); });
        else if (k === 'cut') cmd('cut'); else if (k === 'copy') cmd('copy'); else if (k === 'paste') { navigator.clipboard && navigator.clipboard.readText().then(t => cmd('insertText', t)).catch(() => {}); }
        else if (k === 'undo') cmd('undo'); else if (k === 'date') cmd('insertText', fmtDate(new Date(), 'YYYY-M-D'));
        else if (k === 'bold' || k === 'italic' || k === 'underline') cmd(k);
        else if (k === 'color') colorPop(el);
        else if (k === 'left') cmd('justifyLeft'); else if (k === 'center') cmd('justifyCenter'); else if (k === 'right') cmd('justifyRight'); else if (k === 'bullets') cmd('insertUnorderedList');
      }
      qa('.wp-b', body).forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => actOn(b.getAttribute('data-c'), b)); });
      q('.wf', body).addEventListener('change', e => cmd('fontName', e.target.value));
      q('.ws', body).addEventListener('change', e => { const pt = +e.target.value; cmd('fontSize', 7); qa('font[size="7"]', ed).forEach(f => { f.removeAttribute('size'); f.style.fontSize = pt + 'pt'; }); qa('[style*="xxx-large"]', ed).forEach(f => { f.style.fontSize = pt + 'pt'; }); });
      ed.addEventListener('input', () => { dirty = true; });
      const syncState = () => { ['bold', 'italic', 'underline'].forEach(k => { const b = q('.wp-b[data-c=' + k + ']', body); if (b) b.classList.toggle('on', document.queryCommandState(k)); }); };
      ed.addEventListener('keyup', syncState); ed.addEventListener('mouseup', syncState);
      api.menubar([
        { label: '文件(&F)', items: [{ label: '新建(&N)...', key: 'Ctrl+N', action: newDoc }, { label: '打开(&O)...', key: 'Ctrl+O', action: open }, { label: '保存(&S)', key: 'Ctrl+S', action: save }, { label: '另存为(&A)...', action: saveAs }, '-', { label: '打印(&P)...', key: 'Ctrl+P', action: () => actOn('print') }, { label: '打印预览(&V)', disabled: true }, { label: '页面设置(&U)...', disabled: true }, '-', { label: '退出(&X)', action: () => api.close() }] },
        { label: '编辑(&E)', items: [{ label: '撤消(&U)', key: 'Ctrl+Z', action: () => cmd('undo') }, '-', { label: '剪切(&T)', key: 'Ctrl+X', action: () => cmd('cut') }, { label: '复制(&C)', key: 'Ctrl+C', action: () => cmd('copy') }, { label: '粘贴(&P)', key: 'Ctrl+V', action: () => actOn('paste') }, { label: '清除(&A)', key: 'Del', action: () => cmd('delete') }, { label: '全选(&L)', key: 'Ctrl+A', action: () => cmd('selectAll') }, '-', { label: '查找(&F)...', key: 'Ctrl+F', action: () => actOn('find') }] },
        { label: '查看(&V)', items: [{ label: '工具栏(&T)', checked: true }, { label: '格式栏(&F)', checked: true }, { label: '标尺(&R)', checked: true }, { label: '状态栏(&S)', checked: true }] },
        { label: '插入(&I)', items: [{ label: '日期和时间(&D)...', action: () => actOn('date') }, { label: '对象(&O)...', disabled: true }] },
        { label: '格式(&O)', items: [{ label: '字体(&F)...', disabled: true }, { label: '项目符号样式(&B)', action: () => actOn('bullets') }, { label: '段落(&P)...', disabled: true }, { label: '制表符(&T)...', disabled: true }] },
        { label: '帮助(&H)', items: [{ label: '帮助主题(&H)', action: () => S.launch('help', { topic: 'tools' }) }, '-', { label: '关于写字板(&A)', action: () => api.about({ app: '写字板', icon: 'wordpad' }) }] }
      ]);
      api.listen(body, 'keydown', e => { const k = e.key.toLowerCase(); if (e.ctrlKey && k === 's') { e.preventDefault(); save(); } else if (e.ctrlKey && k === 'o') { e.preventDefault(); open(); } else if (e.ctrlKey && k === 'n') { e.preventDefault(); newDoc(); } });
      api.win.on('focus', () => setTimeout(() => ed.focus({ preventScroll: true }), 0));
      if (path) load(path); else title();
      setTimeout(() => ed.focus(), 0);
    }
  };
})();
