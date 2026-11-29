/* OSSim · Ubuntu —— 界面零件（libadwaita / GNOME Shell 风格）
   NS.ui：图标、弹出菜单、对话框、Toast、开关、滑块、下拉框、确认/输入框
   所有函数都是纯工具，状态由调用者持有；弹层容器由外壳在 mount 时设置 NS.ui.layer */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const { h, esc, clamp } = OSSim.u;
  const ui = NS.ui = {};

  const BASE = OSSim.url('shells/ubuntu/icons/');
  ui.base = BASE;

  /* ---------- 图标 ---------- */
  // 符号图标：CSS mask + currentColor
  ui.ic = function (name, cls, size) {
    return '<span class="ub-ic' + (cls ? ' ' + cls : '') + '" style="-webkit-mask-image:url(' + BASE + 'sym/' + name + '.svg);mask-image:url(' + BASE + 'sym/' + name + '.svg)' + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '"></span>';
  };
  ui.symUrl = name => BASE + 'sym/' + name + '.svg';
  // 彩色图标
  ui.appIconUrl = function (icon) {
    if (!icon) return BASE + 'mime/application-x-executable.png';
    if (icon.indexOf('svg:') === 0) return OSSim.u.svgUrl(icon.slice(4));
    if (icon.indexOf('data:') === 0 || icon.indexOf('http') === 0) return icon;
    return BASE + 'apps/' + icon + '.png';
  };
  ui.appImg = (icon, cls) => '<img class="' + (cls || 'ub-appic') + '" src="' + ui.appIconUrl(icon) + '" alt="" draggable="false">';

  /* 文件图标：依据目录/扩展名/MIME 选择 Yaru 图标；文件夹跟随强调色 */
  const PLACE_ICONS = { 文档: 'folder-documents', 下载: 'folder-download', 音乐: 'folder-music', 图片: 'folder-pictures', 视频: 'folder-videos', 模板: 'folder-templates', 公共: 'folder-publicshare', 桌面: 'user-desktop' };
  const EXT_ICONS = {
    txt: 'text-x-generic', log: 'text-x-log', md: 'text-markdown', html: 'text-html', htm: 'text-html', css: 'text-css', js: 'text-x-javascript',
    py: 'text-x-python', json: 'application-json', sh: 'application-x-shellscript', c: 'text-x-c', h: 'text-x-c', xml: 'text-xml', csv: 'text-csv',
    pdf: 'application-pdf', deb: 'application-vnd.debian.binary-package', snap: 'application-vnd.snap', zip: 'application-x-zip',
    gz: 'application-x-gzip', tgz: 'application-x-gzip', xz: 'application-x-gzip', iso: 'application-x-cd-image', desktop: 'application-x-desktop',
    doc: 'x-office-document', docx: 'x-office-document', odt: 'x-office-document', rtf: 'x-office-document',
    xls: 'x-office-spreadsheet', xlsx: 'x-office-spreadsheet', ods: 'x-office-spreadsheet',
    ppt: 'x-office-presentation', pptx: 'x-office-presentation', odp: 'x-office-presentation',
    svg: 'image-svg+xml', so: 'application-x-sharedlib', conf: 'text-x-generic', cfg: 'text-x-generic', ini: 'text-x-generic'
  };
  ui.accent = 'orange';
  ui.folderIcon = function (name, home) {
    const dir = ui.accent && ui.accent !== 'orange' ? 'places-' + ui.accent : 'places';
    if (name === '__home') return BASE + dir + '/user-home.png';
    if (name === '__open') return BASE + dir + '/folder-open.png';
    const n = home && PLACE_ICONS[name] ? PLACE_ICONS[name] : 'folder';
    return BASE + dir + '/' + n + '.png';
  };
  ui.fileIconUrl = function (st, o) {
    o = o || {};
    if (!st) return BASE + 'mime/unknown.png';
    if (st.isDir) {
      if (o.home && st.path === o.home) return ui.folderIcon('__home');
      return ui.folderIcon(st.name, o.home && st.path.replace(/\/[^/]+$/, '') === o.home);
    }
    const ok0 = OSSim.office && OSSim.office.kindOfPath && OSSim.office.kindOfPath(st.path || st.name || '');
    if (ok0) { try { return OSSim.office.fileIconUrl(ok0, 'libre', 64); } catch (e) {} }
    if (o.thumb && /^image\//.test(st.mime) && o.data) return o.data;
    const ext = st.ext || '';
    if (EXT_ICONS[ext]) return BASE + 'mime/' + EXT_ICONS[ext] + '.png';
    if (/^image\//.test(st.mime)) return BASE + 'mime/image-x-generic.png';
    if (/^audio\//.test(st.mime)) return BASE + 'mime/audio-x-generic.png';
    if (/^video\//.test(st.mime)) return BASE + 'mime/video-x-generic.png';
    if (/^text\//.test(st.mime)) return BASE + 'mime/text-x-generic.png';
    if (!ext) return BASE + 'mime/text-x-generic.png';
    return BASE + 'mime/unknown.png';
  };
  ui.fileKind = function (st) {
    if (!st) return '';
    if (st.isDir) return '文件夹';
    const ext = st.ext;
    const ok = OSSim.office && OSSim.office.kindOfPath && OSSim.office.kindOfPath(st.path || st.name || '');
    if (ok && !/^od/.test(ext)) return { doc: 'Word 2007-365 文档', sheet: 'Excel 2007-365 电子表格', slides: 'PowerPoint 2007-365 演示文稿' }[ok];
    const map = { txt: '纯文本文档', md: 'Markdown 文档', log: '应用程序日志', html: 'HTML 文档', css: 'CSS 样式表', js: 'JavaScript 程序', py: 'Python 脚本',
      json: 'JSON 文档', sh: 'shell 脚本', csv: 'CSV 文档', pdf: 'PDF 文档', deb: 'Debian 软件包', snap: 'Snap 软件包', zip: 'Zip 归档文件',
      iso: '原始 CD 映像', png: 'PNG 图像', jpg: 'JPEG 图像', jpeg: 'JPEG 图像', svg: 'SVG 图像', gif: 'GIF 图像', mp3: 'MP3 音频', ogg: 'Ogg 音频', flac: 'FLAC 音频',
      wav: 'WAV 音频', mp4: 'MPEG-4 视频', webm: 'WebM 视频', mkv: 'Matroska 视频', odt: 'ODT 文档', docx: 'Word 2007-365 文档', ods: '电子表格',
      odp: '演示文稿', desktop: '桌面配置文件', gz: 'Gzip 归档文件', xz: 'XZ 归档文件', conf: '纯文本文档' };
    if (map[ext]) return map[ext];
    if (/^text\//.test(st.mime) || !ext) return '纯文本文档';
    return '二进制';
  };

  /* ---------- 弹层容器 ---------- */
  ui.layer = null; // 外壳设置：root 下的 .ub-popups
  function layer() { return ui.layer || (OSSim.screen && OSSim.screen.root); }

  /* ---------- 菜单（GTK 弹出菜单 / Shell 菜单） ----------
     items: [{ label, icon, accel, action(), disabled, checked, radio, sep, submenu:[...], danger, header }]
     pos: { x, y } 或 { anchor, side, align }；opts: { shell:true, cls, onClose } */
  let openMenus = [];
  ui.closeMenus = function () { openMenus.splice(0).forEach(m => m.close()); };
  ui.menu = function (items, pos, opts) {
    opts = opts || {};
    if (!opts.keep) ui.closeMenus();
    const el = h('<div class="ub-menu' + (opts.shell ? ' ub-shmenu' : ' ub-popover') + (opts.cls ? ' ' + opts.cls : '') + '" role="menu"></div>');
    let sub = null;
    function build(list, host) {
      host.innerHTML = '';
      const anyCheck = list.some(it => it && (it.checked != null || it.radio != null));
      list.forEach((it, i) => {
        if (!it) return;
        if (it.sep) { host.appendChild(h('<div class="ub-menu-sep"></div>')); return; }
        if (it.header) { host.appendChild(h('<div class="ub-menu-header">' + esc(it.header) + '</div>')); return; }
        if (it.html) { const x = h('<div class="ub-menu-custom">' + it.html + '</div>'); host.appendChild(x); it.mount && it.mount(x); return; }
        const row = h('<div class="ub-menu-item' + (it.disabled ? ' disabled' : '') + (it.danger ? ' danger' : '') + (it.submenu ? ' has-sub' : '') + '" data-i="' + i + '">' +
          (it.checked != null || it.radio != null ? '<span class="ub-menu-check">' + ((it.checked || it.radio) ? (it.radio != null ? '<span class="dot"></span>' : ui.ic('object-select')) : '') + '</span>' : anyCheck ? '<span class="ub-menu-check"></span>' : '') +
          (it.icon ? '<span class="ub-menu-icon">' + (it.icon.indexOf('<') === 0 ? it.icon : ui.ic(it.icon)) + '</span>' : '') +
          '<span class="ub-menu-label">' + esc(it.label) + '</span>' +
          (it.accel ? '<span class="ub-menu-accel">' + esc(it.accel) + '</span>' : '') +
          (it.submenu ? ui.ic('pan-end', 'ub-menu-arrow') : '') + '</div>');
        host.appendChild(row);
        row.addEventListener('click', e => {
          e.stopPropagation();
          if (it.disabled) return;
          if (it.submenu) { openSub(it, row); return; }
          close();
          it.action && setTimeout(() => it.action(), 0);
        });
        if (!opts.shell) row.addEventListener('pointerenter', () => { if (it.submenu) openSub(it, row); else if (sub) { sub(); sub = null; } });
      });
    }
    function openSub(it, row) {
      if (opts.inlineSub || opts.shell) {
        // GTK4 popover 菜单：子菜单在同一弹层中滑入
        const back = { label: it.label, back: true };
        const list = [{ html: '<div class="ub-menu-back">' + ui.ic('pan-start') + '<span>' + esc(it.label) + '</span></div>', mount: x => x.addEventListener('click', ev => { ev.stopPropagation(); build(items, el); }) }].concat(it.submenu);
        build(list, el); void back;
        return;
      }
      if (sub) sub();
      const m = ui.menu(it.submenu, { anchor: row, side: 'right', align: 'start', gap: 2 }, { keep: true, cls: opts.cls });
      sub = m.close;
    }
    build(items, el);
    const close0 = OSSim.u.popup(el, pos, { container: opts.container || layer(), onClose: () => { if (sub) sub(); const k = openMenus.indexOf(api); if (k >= 0) openMenus.splice(k, 1); opts.onClose && opts.onClose(); } });
    function close() { close0(); }
    if (opts.minY != null && parseFloat(el.style.top) < opts.minY) el.style.top = opts.minY + 'px';
    requestAnimationFrame(() => el.classList.add('show'));
    const api = { el, close };
    openMenus.push(api);
    return api;
  };

  /* ---------- 对话框（AdwAlertDialog） ----------
     ui.alert({ title, body, html, buttons:[{id,label,style:'suggested'|'destructive'}], parent: winEl|null, extra(el) }) → Promise<id> */
  ui.alert = function (o) {
    return new Promise(resolve => {
      const host = o.parent ? o.parent : layer();
      const scrim = h('<div class="ub-dialog-scrim' + (o.parent ? ' in-win' : '') + '"></div>');
      const btns = (o.buttons || [{ id: 'ok', label: '确定', style: 'suggested' }]);
      const dlg = h('<div class="ub-alert" role="dialog">' +
        '<div class="ub-alert-body"><div class="ub-alert-title">' + esc(o.title || '') + '</div>' +
        (o.body ? '<div class="ub-alert-text">' + esc(o.body) + '</div>' : '') + (o.html || '') + '</div>' +
        '<div class="ub-alert-btns' + (btns.length > 2 ? ' many' : '') + '">' + btns.map(b => '<button class="ub-alert-btn ' + (b.style || '') + '" data-id="' + esc(b.id) + '">' + esc(b.label) + '</button>').join('') + '</div></div>');
      scrim.appendChild(dlg);
      host.appendChild(scrim);
      requestAnimationFrame(() => scrim.classList.add('show'));
      const done = id => {
        scrim.classList.remove('show'); scrim.classList.add('hide');
        setTimeout(() => scrim.remove(), 180);
        document.removeEventListener('keydown', key, true);
        resolve(id);
      };
      dlg.querySelectorAll('.ub-alert-btn').forEach(b => b.addEventListener('click', () => done(b.getAttribute('data-id'))));
      const key = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(o.cancel || 'cancel'); }
        else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) {
          const def = btns.find(b => b.style === 'suggested') || btns.find(b => b.def);
          if (def) { e.preventDefault(); e.stopPropagation(); done(def.id); }
        }
      };
      document.addEventListener('keydown', key, true);
      if (o.extra) o.extra(dlg);
      const inp = dlg.querySelector('input');
      if (inp) setTimeout(() => { inp.focus(); inp.select && inp.select(); }, 30);
      else { const def = dlg.querySelector('.ub-alert-btn.suggested'); def && def.focus({ preventScroll: true }); }
    });
  };
  ui.prompt = function (o) {
    let input = null;
    return ui.alert(Object.assign({}, o, {
      html: '<input class="ub-entry ub-alert-entry" type="text" value="' + esc(o.value || '') + '" placeholder="' + esc(o.placeholder || '') + '">' + (o.hint ? '<div class="ub-alert-hint">' + esc(o.hint) + '</div>' : ''),
      buttons: [{ id: 'cancel', label: '取消' }, { id: 'ok', label: o.okLabel || '确定', style: 'suggested' }],
      extra: dlg => {
        input = dlg.querySelector('input');
        if (o.selectBase && o.value) {
          setTimeout(() => { const i = o.value.lastIndexOf('.'); input.setSelectionRange(0, i > 0 ? i : o.value.length); }, 40);
        }
      }
    })).then(id => (id === 'ok' ? input.value : null));
  };

  /* ---------- Toast（AdwToast） ---------- */
  ui.toast = function (host, text, o) {
    o = o || {};
    host = host || layer();
    let wrap = host.querySelector(':scope > .ub-toasts');
    if (!wrap) { wrap = h('<div class="ub-toasts"></div>'); host.appendChild(wrap); }
    wrap.innerHTML = '';
    const t = h('<div class="ub-toast"><span class="ub-toast-text">' + esc(text) + '</span>' +
      (o.action ? '<button class="ub-btn flat ub-toast-act">' + esc(o.action) + '</button>' : '') +
      '<button class="ub-btn flat circular ub-toast-x">' + ui.ic('window-close') + '</button></div>');
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    let timer = setTimeout(close, o.timeout || 4000);
    function close() { clearTimeout(timer); t.classList.remove('show'); setTimeout(() => t.remove(), 220); }
    t.querySelector('.ub-toast-x').addEventListener('click', close);
    if (o.action) t.querySelector('.ub-toast-act').addEventListener('click', () => { close(); o.onAction && o.onAction(); });
    return close;
  };

  /* ---------- 开关 / 滑块 / 下拉 ---------- */
  ui.switchHtml = (on, attrs) => '<button class="ub-switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '" ' + (attrs || '') + '><span class="knob"></span></button>';
  // 绑定开关：点击切换，回调 fn(on, el)
  ui.bindSwitch = function (el, fn) {
    el.addEventListener('click', e => {
      e.stopPropagation();
      const on = !el.classList.contains('on');
      ui.setSwitch(el, on);
      fn && fn(on, el);
    });
  };
  ui.setSwitch = (el, on) => { el.classList.toggle('on', !!on); el.setAttribute('aria-checked', !!on); };

  /* 滑块：ui.slider(el, { value(0..1), onInput(v), onChange(v), marks }) */
  ui.sliderHtml = (v, cls) => '<div class="ub-scale' + (cls ? ' ' + cls : '') + '" style="--v:' + clamp(v, 0, 1) + '"><div class="trough"><div class="fill"></div></div><div class="knob"></div></div>';
  ui.slider = function (el, o) {
    let v = o.value != null ? o.value : 0;
    const set = (nv, emit) => { v = clamp(nv, 0, 1); el.style.setProperty('--v', v); if (emit) o.onInput && o.onInput(v); };
    set(v);
    let tr = null;   // 拖动中缓存轨道矩形，避免每次移动强制布局
    const fromEvent = e => {
      const r = tr || el.querySelector('.trough').getBoundingClientRect();
      return (e.clientX - r.left) / r.width;
    };
    /* 跟手：按下时量一次轨道、捕获指针；拖动中只改 --v（填充/圆钮无过渡），值没变不回调；松手才 onChange（写存储） */
    el.addEventListener('pointerdown', e => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      el.classList.add('dragging');
      tr = el.querySelector('.trough').getBoundingClientRect();
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      set(fromEvent(e), true);
      const mv = ev => { const nv = clamp(fromEvent(ev), 0, 1); if (nv !== v) set(nv, true); };
      const up = () => { el.classList.remove('dragging'); tr = null; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); o.onChange && o.onChange(v); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    el.addEventListener('wheel', e => { e.preventDefault(); set(v + (e.deltaY < 0 ? .05 : -.05), true); o.onChange && o.onChange(v); }, { passive: false });
    return { set: x => set(x), get: () => v };
  };

  /* 下拉按钮：ui.dropdown(btn, { options:[{value,label}], value, onChange }) */
  ui.dropdown = function (btn, o) {
    let value = o.value;
    const paint = () => { const opt = o.options.find(x => x.value === value) || o.options[0]; btn.querySelector('.ub-dd-label').textContent = opt ? opt.label : ''; };
    if (!btn.querySelector('.ub-dd-label')) btn.innerHTML = '<span class="ub-dd-label"></span>' + ui.ic('pan-down');
    btn.classList.add('ub-dropdown');
    paint();
    btn.addEventListener('click', e => {
      e.stopPropagation();
      ui.menu(o.options.map(opt => ({ label: opt.label, checked: opt.value === value, action: () => { value = opt.value; paint(); o.onChange && o.onChange(value); } })),
        { anchor: btn, side: 'bottom', align: 'end', gap: 4 }, { cls: 'ub-dd-menu' });
    });
    return { set: v => { value = v; paint(); }, get: () => value };
  };

  ui.spinner = (size) => '<span class="ub-spinner"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '></span>';

  /* 键盘可达：Esc 关闭最上层菜单 */
  ui.onKey = function (e) {
    if (e.key === 'Escape' && openMenus.length) { e.preventDefault(); e.stopPropagation(); ui.closeMenus(); return true; }
    return false;
  };

  /* 相对时间（文件管理器"修改时间"列） */
  ui.fmtTime = function (t) {
    const d = new Date(t), now = new Date();
    const same = d.toDateString() === now.toDateString();
    if (same) return OSSim.u.fmtDate(d, 'HH:mm');
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return '昨天';
    if (d.getFullYear() === now.getFullYear()) return OSSim.u.fmtDate(d, 'M月D日');
    return OSSim.u.fmtDate(d, 'YYYY年M月D日');
  };
  ui.fmtSize = function (n) {
    if (n < 1000) return n + ' 字节';
    const u = ['kB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1000; i++; } while (n >= 1000 && i < u.length - 1);
    return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' ' + u[i];
  };
})();
