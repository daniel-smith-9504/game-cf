/* ===========================================================
   macOS 应用 · 磁盘工具
   侧栏：内置（Macintosh HD 宗卷组 → Macintosh HD / Macintosh HD - 数据，自建 APFS 宗卷）/ 外置（U 盘分区）/ 磁盘映像
   显示：只显示宗卷 / 显示所有设备（媒体、容器）；右侧：大图标、容量条、属性表
   工具栏：宗卷 +/−、急救（逐行日志 + 进度）、分区（饼图）、抹掉、恢复、装载/卸载、信息
   外置宗卷的内容真实存在 VFS：装载时在 /Volumes/<名称>，卸载时移到 /private/var/db/.ossim-volumes/<id>
   "数据"宗卷的已用量 = S.fs.usage() 真实值（扣掉 /Volumes 下的外置内容）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp } = OSSim.u;
  const CAP = 494.38e9, SYS_USED = 11.21e9, OTHER_SYS = 6.13e9 + 1.03e9 + 2.05e4;   // 容器总量、系统宗卷、Preboot+Recovery+VM
  const STASH = '/private/var/db/.ossim-volumes';
  const IMG_PATH = '/Users/user/Downloads/BiliBiliOS-1.0.dmg';
  const IMG_PATH_OLD = '/Users/user/Downloads/OSSim-1.0.dmg';   // 改名前的老存档里映像还叫这个
  const IMG_VOL = '/Volumes/BiliBiliOS 1.0', IMG_VOL_OLD = '/Volumes/OSSim 1.0';   // 映像装载点（老存档可能还装在旧路径）
  const FMTS = ['APFS', 'APFS（加密）', 'Mac OS 扩展（日志式）', 'ExFAT', 'MS-DOS (FAT)'];
  const FMT_SHORT = { 'APFS': 'APFS', 'APFS（加密）': 'APFS（加密）', 'Mac OS 扩展（日志式）': 'Mac OS 扩展', 'ExFAT': 'ExFAT', 'MS-DOS (FAT)': 'MS-DOS (FAT32)' };
  const COLORS = ['#3b82f6', '#ff9f0a', '#34c759', '#af52de', '#ff375f', '#5ac8fa', '#ffcc00', '#8e8e93'];

  /* 十进制容量（和真 Mac 一样 1 GB = 10^9 字节） */
  function size(b) {
    b = Math.max(0, b || 0);
    if (b >= 1e12) return (b / 1e12).toFixed(2) + ' TB';
    if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB';
    if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB';
    if (b >= 1e3) return (b / 1e3).toFixed(1) + ' KB';
    return Math.round(b) + ' 字节';
  }
  const bytesTxt = b => Math.round(b).toLocaleString('en-US') + ' 字节';

  /* ---------------- 自绘图标 ---------------- */
  function usbIcon(s) {
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64"><defs><linearGradient id="duU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfdfd"/><stop offset="1" stop-color="#d6d6da"/></linearGradient></defs>' +
      '<rect x="8" y="16" width="48" height="36" rx="5" fill="url(#duU)" stroke="#a8a8ae" stroke-width="1"/><rect x="8" y="40" width="48" height="12" rx="4" fill="#f4a338"/><rect x="8" y="40" width="48" height="4" fill="#f4a338"/>' +
      '<circle cx="48" cy="46" r="1.8" fill="#7cf06a"/><path d="M18 24h20" stroke="#c4c4ca" stroke-width="2" stroke-linecap="round"/></svg>';
  }
  function imgIcon(s) {
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64"><defs><linearGradient id="duI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset="1" stop-color="#cfd0d6"/></linearGradient></defs>' +
      '<rect x="10" y="20" width="44" height="30" rx="4" fill="url(#duI)" stroke="#a5a6ad"/><rect x="10" y="42" width="44" height="8" rx="3" fill="#b9bac2"/><circle cx="46" cy="46" r="1.6" fill="#62d26f"/>' +
      '<rect x="20" y="8" width="24" height="16" rx="2" fill="#fff" stroke="#a5a6ad"/><path d="M25 14h14M25 18h10" stroke="#b5b6bd" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }
  function boxIcon(s, color) {
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="36" rx="6" fill="' + (color || '#8e8e93') + '" opacity=".18" stroke="' + (color || '#8e8e93') + '" stroke-width="2"/><path d="M8 38h48" stroke="' + (color || '#8e8e93') + '" stroke-width="2"/><circle cx="48" cy="44" r="2" fill="' + (color || '#8e8e93') + '"/></svg>';
  }
  const tsv = d => '<svg width="18" height="18" viewBox="0 0 16 16"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + d + '</g></svg>';
  const TB = {
    aid: tsv('<path d="M4 2v4a3 3 0 0 0 6 0V2"/><path d="M7 9v1.5a3.5 3.5 0 0 0 7 0V9"/><circle cx="14" cy="7.5" r="1.4"/>'),
    part: tsv('<circle cx="8" cy="8" r="6"/><path d="M8 2v6l5.2 3"/>'),
    erase: tsv('<path d="M9.5 2.5 13.5 6.5 7 13H3.5L2 11.5Z"/><path d="M6 6l4 4M7 13h7"/>'),
    restore: tsv('<path d="M3 8a5 5 0 1 0 1.5-3.6"/><path d="M2.5 2v3h3"/>'),
    eject: tsv('<path d="M8 3 13 9H3Z"/><path d="M3 12.5h10"/>'),
    info: tsv('<circle cx="8" cy="8" r="6"/><path d="M8 7.2V11.5"/><circle cx="8" cy="4.8" r=".5" fill="currentColor"/>'),
    plus: tsv('<path d="M8 3.5v9M3.5 8h9"/>'),
    minus: tsv('<path d="M3.5 8h9"/>')
  };

  /* 磁盘映像里的内容（只读，推出后丢弃改动） */
  const IMG_FILES = {
    '欢迎使用 BiliBiliOS.txt': '感谢下载 BiliBiliOS 1.0！\n\n这是一个用网页技术复刻多种操作系统界面的学习作品。\n把"BiliBiliOS"拖到"应用程序"文件夹即可完成安装。\n',
    '许可协议.txt': 'BiliBiliOS 1.0 许可协议\n\n本软件仅供学习交流使用，与任何操作系统厂商无关。\n',
    '版本说明.txt': '1.0 版\n· 新增 macOS、iOS、Windows 等多个系统\n· 每个系统都可以在虚拟机里套娃运行\n'
  };
  const EXT_SEED = (S) => ({
    'U 盘使用说明.txt': '这是一个外置 U 盘（ExFAT 格式），在 Mac 和 Windows 上都能读写。\n\n在"磁盘工具"里可以：\n· 抹掉并改成其他格式\n· 分区\n· 装载/卸载、推出\n',
    '资料': { '课程表.csv': '节次,周一,周二,周三\n1,语文,数学,英语\n2,数学,物理,化学\n', '会议纪要（备份）.txt': '产品周会 · 备份\n\n1. 首页设计稿评审通过。\n2. 登录流程改为短信验证码 + 密码。\n' },
    '照片备份': NS.photo ? { '海边.jpg': { $svg: NS.photo(311, 'sea') }, '雪山.jpg': { $svg: NS.photo(57, 'snow') } } : {}
  });
  /* 把 {名称: 字符串 | {子项} | {$svg}} 写进 VFS 目录 */
  function writeTree(fs, dir, tree) {
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    Object.keys(tree).forEach(k => {
      const v = tree[k], p = dir + '/' + k;
      if (typeof v === 'string') fs.write(p, v);
      else if (v && v.$svg) fs.write(p, v.$svg, { mime: 'image/svg+xml' });
      else writeTree(fs, p, v || {});
    });
  }

  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  NS.defineApp({
    id: 'diskutility', name: '磁盘工具', icon: 'disk-utility', bundle: '磁盘工具.app', utility: true, procName: 'Disk Utility', keywords: 'disk utility 磁盘工具 分区 抹掉 格式化 急救 U盘 cpgj',
    titlebar: 'toolbar', sidebar: 230, w: 960, h: 600, minW: 760, minH: 440, single: true, cls: 'du-win',
    about: { version: '22.7', build: '2262.1.1' },
    /* 开机时就"插着"U 盘：第一次启动写入默认磁盘状态并在 /Volumes 下装载"未命名"（访达、系统信息都能看到） */
    init(S) {
      const st = S.appStore('diskutility');
      if (st.get('data', null)) return;
      st.set('data', { showAll: false, sb: true, open: { group: true, disk0: true, disk3: true, disk4: true, disk5: true }, extra: [], seq: 7, img: false,
        ext: { name: 'USB DISK 3.0', scheme: 'GUID 分区图', cap: 32.01e9, parts: [{ id: 'p1', name: '未命名', fmt: 'ExFAT', size: 31.8e9, mounted: true }] } });
      try { writeTree(S.fs, '/Volumes/未命名', EXT_SEED(S)); } catch (e) { console.warn('[diskutility] 外置盘', e); }
    },
    menus(api, S) {
      const U = api.du, has = !!(U && api.win), en = k => has && U.can(k);
      return [
        { title: '文件', items: [
          { label: '打开磁盘映像…', key: '⌥⌘O', disabled: !has, action: () => U.openImage() },
          { label: '推出', key: '⌘E', disabled: !en('eject'), action: () => U.eject() },
          { label: has && U.can('unmount') ? '卸载' : '装载', disabled: !en('mount') && !en('unmount'), action: () => U.mountToggle() }, '-',
          { label: '获取信息', key: '⌘I', disabled: !has, action: () => U.info() },
          { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S, ['-',
          { label: '添加 APFS 宗卷…', key: '⇧⌘N', disabled: !en('add'), action: () => U.addVol() },
          { label: '删除 APFS 宗卷…', disabled: !en('rm'), action: () => U.rmVol() }, '-',
          { label: '急救…', key: '⌥⌘F', disabled: !has, action: () => U.firstAid() },
          { label: '分区…', key: '⇧⌘P', disabled: !en('part'), action: () => U.partition() },
          { label: '抹掉…', key: '⇧⌘E', disabled: !en('erase'), action: () => U.erase() },
          { label: '恢复…', key: '⇧⌘R', disabled: !en('restore'), action: () => U.restore() }]),
        { title: '显示', items: [
          { label: '只显示宗卷', key: '⌘1', checked: has && !U.D.showAll, disabled: !has, action: () => U.setShowAll(false) },
          { label: '显示所有设备', key: '⌘2', checked: has && U.D.showAll, disabled: !has, action: () => U.setShowAll(true) }, '-',
          { label: '显示边栏', key: '⌃⌘S', checked: has && U.D.sb !== false, disabled: !has, action: () => U.toggleSb() }] }
      ];
    },
    render(body, api) {
      const S = api.shell, fs = S.fs, store = api.store;
      if (!store.get('data', null)) NS.apps.diskutility.init(S);
      const D = store.get('data', null);
      const save = () => store.set('data', D);
      const U = api.du = { D, sel: store.get('sel', 'group') };

      /* ---------- 模型 ---------- */
      const usage = p => { try { return fs.exists(p) ? fs.usage(p) : 0; } catch (e) { return 0; } };
      const volPath = v => '/Volumes/' + v.name;
      const stash = v => STASH + '/' + v.id;
      const OVER = { 'APFS': 1.1e6, 'APFS（加密）': 1.2e6, 'Mac OS 扩展（日志式）': 8.4e6, 'ExFAT': 1.6e6, 'MS-DOS (FAT)': 0.5e6 };
      function contentUsed(v) { return usage(v.mounted === false ? stash(v) : volPath(v)); }
      function item(id) {
        const ext = D.ext, part = ext && ext.parts.find(p => p.id === id), xv = D.extra.find(x => x.id === id);
        const extraUsed = D.extra.reduce((a, x) => a + contentUsed(x) + 1.1e6, 0);
        const dataUsed = Math.max(0, usage('/') - usage('/Volumes') - usage(STASH));
        const groupUsed = SYS_USED + dataUsed, other = OTHER_SYS + extraUsed, free = CAP - groupUsed - other;
        const T = (a, b, c, d) => [[a, b], [c, d]];
        if (id === 'disk0') return { id, kind: 'media', name: 'APPLE SSD AP0512Z 媒体', sub: 'Apple Fabric 内置物理磁盘 • GUID 分区图', icon: s => S.icon('hd', s), cap: 500.28e9, dev: 'disk0', internal: true,
          rows: [['位置', '内置'], ['容量', '500.28 GB'], ['连接', 'Apple Fabric'], ['子数量', '3'], ['分区图', 'GUID 分区图'], ['类型', 'SSD'], ['S.M.A.R.T. 状态', '已验证'], ['设备', 'disk0']] };
        if (id === 'disk3') return { id, kind: 'container', name: '容器 disk3', sub: 'APFS 容器', icon: s => boxIcon(s, '#3b82f6'), cap: CAP, used: groupUsed + other, internal: true, dev: 'disk3',
          rows: [['物理存储', 'disk0s2'], ['容量', size(CAP)], ['宗卷数', String(5 + D.extra.length)], ['可用', size(free)], ['类型', 'APFS 容器'], ['已使用', size(groupUsed + other)], ['连接', 'Apple Fabric'], ['设备', 'disk3']] };
        if (id === 'group' || id === 'sys' || id === 'data') {
          const g = id === 'group', sys = id === 'sys', used = g ? groupUsed : sys ? SYS_USED : dataUsed;
          return { id, kind: 'apfs', name: id === 'data' ? 'Macintosh HD - 数据' : 'Macintosh HD', sub: (g ? 'APFS 宗卷组' : sys ? 'APFS 系统快照' : 'APFS 宗卷') + ' • APFS' + (sys ? '（只读）' : ''), icon: s => S.icon('hd', s), internal: true, boot: true,
            cap: CAP, used, other: CAP - free - used, free, shared: 5 + D.extra.length, color: '#3b82f6', dev: g || sys ? 'disk3s1s1' : 'disk3s5', mount: id === 'data' ? '/System/Volumes/Data' : '/', fmt: 'APFS', mounted: true,
            rows: [['装载点', id === 'data' ? '/System/Volumes/Data' : '/'], ['容量', size(CAP)], ['可用', size(free)], ['已使用', size(used)], ['类型', g ? 'APFS 宗卷组' : sys ? 'APFS 系统快照' : 'APFS 宗卷'], ['所有者', '已停用'], ['连接', 'Apple Fabric'], ['设备', g || sys ? 'disk3s1s1' : 'disk3s5']] };
        }
        if (xv) {
          const used = contentUsed(xv) + 1.1e6, dev = 'disk3s' + xv.n;
          return { id, kind: 'apfs', extra: true, name: xv.name, sub: 'APFS 宗卷 • ' + xv.fmt, icon: s => S.icon('hd', s), internal: true, cap: CAP, used, other: CAP - free - used, free, shared: 5 + D.extra.length, color: '#34c759', dev, mount: xv.mounted ? volPath(xv) : '', fmt: xv.fmt, mounted: xv.mounted, vol: xv,
            rows: [['装载点', xv.mounted ? volPath(xv) : '未装载'], ['容量', size(CAP)], ['可用', size(free)], ['已使用', size(used)], ['类型', 'APFS 宗卷'], ['所有者', '已启用'], ['连接', 'Apple Fabric'], ['设备', dev]] };
        }
        if (id === 'disk4' && ext) return { id, kind: 'media', ext: true, name: ext.name + ' 媒体', sub: 'USB 外置物理磁盘 • ' + ext.scheme, icon: usbIcon, cap: ext.cap, dev: 'disk4',
          rows: [['位置', '外置'], ['容量', size(ext.cap)], ['连接', 'USB'], ['子数量', String(ext.parts.length)], ['分区图', ext.scheme], ['类型', '磁盘'], ['S.M.A.R.T. 状态', '不支持'], ['设备', 'disk4']] };
        if (part) {
          const i = ext.parts.indexOf(part), used = contentUsed(part) + (OVER[part.fmt] || 1e6), dev = 'disk4s' + (i + 2);
          return { id, kind: 'vol', ext: true, name: part.name, sub: 'USB 外置物理宗卷 • ' + (FMT_SHORT[part.fmt] || part.fmt), icon: usbIcon, cap: part.size, used, other: 0, free: part.size - used, color: COLORS[(i + 1) % COLORS.length], dev, mount: part.mounted ? volPath(part) : '', fmt: part.fmt, mounted: part.mounted, vol: part,
            rows: [['装载点', part.mounted ? volPath(part) : '未装载'], ['容量', size(part.size)], ['可用', size(part.size - used)], ['已使用', size(used)], ['类型', 'USB 外置物理宗卷'], ['所有者', '已停用'], ['连接', 'USB'], ['设备', dev]] };
        }
        if (id === 'disk5' && D.img) return { id, kind: 'media', image: true, name: 'Apple 磁盘映像 媒体', sub: '磁盘映像 • GUID 分区图', icon: imgIcon, cap: 52.4e6, dev: 'disk5',
          rows: [['位置', '外置'], ['容量', '52.4 MB'], ['连接', '磁盘映像'], ['子数量', '1'], ['分区图', 'GUID 分区图'], ['类型', '磁盘映像'], ['S.M.A.R.T. 状态', '不支持'], ['设备', 'disk5']] };
        if (id === 'img' && D.img) {
          const used = usage(IMG_VOL) + usage(IMG_VOL_OLD) + 9.1e6;
          return { id, kind: 'vol', image: true, name: 'BiliBiliOS 1.0', sub: '磁盘映像 • Mac OS 扩展（只读）', icon: imgIcon, cap: 52.2e6, used, other: 0, free: 52.2e6 - used, color: '#af52de', dev: 'disk5s1', mount: IMG_VOL, fmt: 'Mac OS 扩展（日志式）', mounted: true, ro: true,
            rows: [['装载点', IMG_VOL], ['容量', '52.2 MB'], ['可用', size(52.2e6 - used)], ['已使用', size(used)], ['类型', '磁盘映像'], ['所有者', '已停用'], ['连接', '磁盘映像'], ['设备', 'disk5s1']] };
        }
        return null;
      }
      U.item = item;
      /* 侧栏结构：[分组标题, [[id, 深度, 是否可展开]]] */
      function tree() {
        const A = D.showAll, out = [];
        const inner = [];
        if (A) inner.push(['disk0', 0, true]);
        if (!A || D.open.disk0) {
          if (A) inner.push(['disk3', 1, true]);
          if (!A || D.open.disk3) {
            const d = A ? 2 : 0;
            inner.push(['group', d, true]);
            if (D.open.group) { inner.push(['sys', d + 1]); inner.push(['data', d + 1]); }
            D.extra.forEach(x => inner.push([x.id, d]));
          }
        }
        out.push(['内置', inner]);
        if (D.ext) {
          const ex = [];
          if (A) ex.push(['disk4', 0, true]);
          if (!A || D.open.disk4) D.ext.parts.forEach(p => ex.push([p.id, A ? 1 : 0]));
          out.push(['外置', ex]);
        }
        if (D.img) out.push(['磁盘映像', A ? [['disk5', 0, true]].concat(D.open.disk5 ? [['img', 1]] : []) : [['img', 0]]]);
        return out;
      }
      U.can = function (k) {
        const it = item(U.sel); if (!it) return k === 'info';
        if (k === 'add') return !!it.internal;
        if (k === 'rm') return !!it.extra;
        if (k === 'part') return !!it.ext;
        if (k === 'erase') return !!(it.ext || it.extra);
        if (k === 'restore') return it.kind === 'vol' && it.ext || !!it.extra;
        if (k === 'mount') return (it.vol && !it.mounted) || (it.id === 'disk4' && D.ext.parts.some(p => !p.mounted));
        if (k === 'unmount') return (it.vol && it.mounted) || it.image || (it.id === 'disk4' && D.ext.parts.some(p => p.mounted));
        if (k === 'eject') return !!(it.ext || it.image);
        return true;
      };

      /* ---------- 界面骨架 ---------- */
      api.toolbar.innerHTML = '<button class="mx-tbtn du-view" data-a="view" title="显示">' + NS.sym('sidebar-left') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
        '<div class="du-tbtitle"><b>磁盘工具</b></div><span class="mx-spacer"></span>' +
        '<div class="du-tg"><div class="du-pm"><button data-a="add" title="添加 APFS 宗卷">' + TB.plus + '</button><button data-a="rm" title="删除 APFS 宗卷">' + TB.minus + '</button></div><span>宗卷</span></div>' +
        [['aid', '急救'], ['part', '分区'], ['erase', '抹掉'], ['restore', '恢复'], ['mount', '卸载'], ['info', '信息']].map(([k, n]) => '<button class="du-tb" data-a="' + k + '" title="' + n + '">' + TB[k === 'mount' ? 'eject' : k] + '<span>' + n + '</span></button>').join('');
      body.innerHTML = '<div class="mx-sidebar du-sb"></div><div class="mx-main du-main"><div class="du-pane"></div></div>';
      const sb = body.querySelector('.du-sb'), pane = body.querySelector('.du-pane'), tb = api.toolbar;

      function renderSb() {
        sb.innerHTML = tree().map(([hd, items]) => '<div class="mx-sb-head">' + hd + '</div>' + items.map(([id, d, ex]) => {
          const it = item(id); if (!it) return '';
          const ej = (it.ext && it.kind === 'vol' && it.mounted) || id === 'img' || (id === 'disk4' && D.ext.parts.some(p => p.mounted));
          return '<div class="mx-sb-item du-it' + (id === U.sel ? ' mx-sel' : '') + (it.mounted === false ? ' du-off' : '') + '" data-id="' + id + '" style="padding-left:' + (4 + d * 14) + 'px">' +
            '<span class="du-tw">' + (ex ? '<button data-tw="' + id + '" class="' + (D.open[id] ? 'du-open' : '') + '">' + NS.symSvg('chev-right-sm', 10) + '</button>' : '') + '</span>' +
            '<span class="du-sic">' + it.icon(18) + '</span><span class="mx-sb-label">' + esc(it.name) + '</span>' + (ej ? '<button class="du-ej" data-ej="' + id + '" title="推出">' + TB.eject + '</button>' : '') + '</div>';
        }).join('')).join('');
      }
      function bar(segs) { return '<div class="du-bar">' + segs.filter(s => s[2] > 0).map(s => '<i style="flex:' + Math.max(.004, s[2]).toFixed(4) + ';background:' + s[0] + '" title="' + esc(s[1] + '：' + size(s[3])) + '"></i>').join('') + '</div>'; }
      function legend(segs) { return '<div class="du-legend">' + segs.map(s => '<div><i style="background:' + s[0] + '"></i><span>' + esc(s[1]) + '</span><b>' + size(s[3]) + '</b></div>').join('') + '</div>'; }
      function renderPane() {
        let it = item(U.sel);
        if (!it) { U.sel = 'group'; it = item('group'); }
        let capTxt = size(it.cap), capSub = '', viz = '';
        if (it.used != null) {
          const free = Math.max(0, it.free), segs = [[it.color || '#3b82f6', it.kind === 'container' ? '已使用' : '已使用', it.used / it.cap, it.used]];
          if (it.other > 0) segs.push(['#a1a1a8', '其他宗卷', it.other / it.cap, it.other]);
          segs.push(['var(--du-free)', '可用', free / it.cap, free]);
          viz = bar(segs) + legend(segs);
          if (it.shared) capSub = it.shared + ' 个宗卷共享';
        } else if (it.kind === 'container') {
          const free = it.cap - it.used, segs = [['#3b82f6', '已使用', it.used / it.cap, it.used], ['var(--du-free)', '可用', free / it.cap, free]];
          viz = bar(segs) + legend(segs);
        } else {
          const segs = it.ext ? D.ext.parts.map((p, i) => [COLORS[(i + 1) % COLORS.length], p.name, p.size / it.cap, p.size]).concat([['#c7c7cc', 'EFI 等系统分区', .21e9 / it.cap, .21e9]])
            : it.image ? [['#af52de', 'BiliBiliOS 1.0', .996, 52.2e6]] : [['#3b82f6', '容器 disk3', CAP / it.cap, CAP], ['#c7c7cc', 'Apple_APFS_ISC', 524e6 / it.cap, 524e6], ['#8e8e93', 'Apple_APFS_Recovery', 5.37e9 / it.cap, 5.37e9]];
          viz = bar(segs) + legend(segs);
        }
        const R = it.rows;
        pane.innerHTML = '<div class="du-head"><span class="du-bigic">' + it.icon(64) + '</span><div class="du-ht"><b>' + esc(it.name) + '</b><span>' + esc(it.sub) + '</span>' + (it.mounted === false ? '<em>未装载</em>' : '') + '</div>' +
          '<div class="du-cap"><b>' + capTxt + '</b><span>' + capSub + '</span></div></div>' + viz +
          '<div class="du-table">' + [0, 1, 2, 3].map(i => '<div class="du-tr"><span>' + R[i][0] + '：</span><b>' + esc(R[i][1]) + '</b><span>' + R[i + 4][0] + '：</span><b>' + esc(R[i + 4][1]) + '</b></div>').join('') + '</div>';
      }
      function renderTb() {
        ['add', 'rm', 'part', 'erase', 'restore'].forEach(k => { tb.querySelector('[data-a="' + k + '"]').disabled = !U.can(k); });
        const mb = tb.querySelector('[data-a="mount"]'), un = U.can('unmount');
        mb.disabled = !un && !U.can('mount'); mb.querySelector('span').textContent = un ? '卸载' : '装载'; mb.title = un ? '卸载' : '装载';
      }
      function renderAll() { renderSb(); renderPane(); renderTb(); api.refreshMenus(); }
      U.render = renderAll;
      U.select = id => { U.sel = id; store.set('sel', id); renderAll(); };
      U.setShowAll = v => { D.showAll = v; save(); if (!v && ['disk0', 'disk3', 'disk4', 'disk5'].includes(U.sel)) U.sel = U.sel === 'disk4' ? (D.ext.parts[0] || {}).id || 'group' : U.sel === 'disk5' ? 'img' : 'group'; renderAll(); };
      function applySb() { api.el.style.setProperty('--mx-sb-w', D.sb === false ? '0px' : '230px'); api.el.classList.toggle('du-nosb', D.sb === false); }
      U.toggleSb = () => { D.sb = D.sb === false; save(); applySb(); api.refreshMenus(); };

      /* ---------- 装载 / 卸载 / 推出 / 磁盘映像 ---------- */
      function mountVol(v, on) {
        if (on && !v.mounted) {
          if (fs.exists(volPath(v))) v.name = fs.uniqueName('/Volumes', v.name);
          if (fs.exists(stash(v))) fs.mv(stash(v), volPath(v)); else fs.mkdir(volPath(v), { parents: true });
          v.mounted = true;
        } else if (!on && v.mounted) {
          if (fs.exists(volPath(v))) {
            if (!fs.exists(STASH)) fs.mkdir(STASH, { parents: true });
            if (fs.exists(stash(v))) fs.rm(stash(v), { recursive: true, force: true });
            fs.mv(volPath(v), stash(v));
          }
          v.mounted = false;
        }
      }
      function wipeVol(v) {
        [volPath(v), stash(v)].forEach(p => { if (fs.exists(p)) fs.rm(p, { recursive: true, force: true }); });
        if (v.mounted) fs.mkdir(volPath(v), { parents: true });
      }
      function renameVol(v, name) {
        name = String(name || '').trim().replace(/\//g, ':');
        if (!name || name === v.name) return;
        if (v.mounted) { const np = '/Volumes/' + name; if (fs.exists(np)) { api.alert({ title: '名称“' + name + '”已被使用。', message: '请选取其他名称。' }); return; } if (fs.exists(volPath(v))) fs.mv(volPath(v), np); }
        v.name = name;
      }
      U.mountToggle = function () {
        const it = item(U.sel); if (!it) return;
        if (it.image) { U.eject(); return; }
        if (it.id === 'disk4') { const any = D.ext.parts.some(p => p.mounted); D.ext.parts.forEach(p => mountVol(p, !any)); }
        else if (it.vol) mountVol(it.vol, !it.mounted);
        save(); renderAll();
      };
      U.eject = function (id) {
        const it = item(id || U.sel); if (!it) return;
        if (it.image) {
          [IMG_VOL, IMG_VOL_OLD].forEach(p => { if (fs.exists(p)) fs.rm(p, { recursive: true, force: true }); });
          D.img = false; if (U.sel === 'img' || U.sel === 'disk5') U.sel = 'group';
        } else if (it.ext) D.ext.parts.forEach(p => mountVol(p, false));
        save(); renderAll();
      };
      U.openImage = function () {
        const list = [];
        fs.walk('/Users/user', st => { if (!st.isDir && st.ext === 'dmg') list.push(st.path); if (st.isDir && st.name === '.Trash') return false; });
        if (!list.length) { api.alert({ title: '没有找到磁盘映像', message: '你的个人文件夹中没有 .dmg 文件。' }); return; }
        const sh = api.sheet('<div class="mx-sheet-pad du-sh"><div class="du-sh-t">打开磁盘映像</div><div class="du-sh-m">选择要装载的磁盘映像：</div>' +
          NS.ui.popupHtml(list.map(p => ({ v: p, label: p.replace('/Users/user', '~') })), list[0], 'data-k="img" class="du-wide"') + '</div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">打开</button></div>', { width: 420 });
        let pick = list[0];
        NS.ui.bindControls(sh.el, (k, v) => { pick = v; });
        sh.el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        sh.el.querySelector('[data-b="1"]').addEventListener('click', () => {
          sh.close();
          const data = String(fs.read(pick) || '');
          if (!/^koly/.test(data)) { api.alert({ title: '无法打开“' + fs.basename(pick) + '”', message: '这不是可识别的磁盘映像。' }); return; }
          if (D.img) { api.alert({ title: '磁盘映像“BiliBiliOS 1.0”已装载。' }); return; }
          writeTree(fs, IMG_VOL, IMG_FILES);
          D.img = true; save(); U.select('img');
        });
      };
      U.addVol = async function () {
        const r = await api.alert({ icon: S.icon('hd', 64), title: '添加 APFS 宗卷到容器“disk3”', message: 'APFS 宗卷共享容器中的可用空间。', input: { value: '未命名', placeholder: '名称' }, buttons: [{ label: '添加', primary: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        const name = String(r.value || '').trim().replace(/\//g, ':') || '未命名';
        if (fs.exists('/Volumes/' + name) || D.extra.some(x => x.name === name)) { api.alert({ title: '名称“' + name + '”已被使用。', message: '请选取其他名称。' }); return; }
        const v = { id: 'x' + D.seq, n: D.seq, name, fmt: 'APFS', mounted: true };
        D.seq++; D.extra.push(v); fs.mkdir(volPath(v), { parents: true }); save(); U.select(v.id);
      };
      U.rmVol = async function () {
        const it = item(U.sel); if (!it || !it.extra) return;
        const r = await api.alert({ icon: S.icon('hd', 64), title: '要删除 APFS 宗卷“' + it.name + '”吗？', message: '删除此宗卷将永久抹掉其中储存的所有数据，并且无法撤销。', buttons: [{ label: '删除', primary: true, danger: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        const v = it.vol; v.mounted = true; [volPath(v), stash(v)].forEach(p => { if (fs.exists(p)) fs.rm(p, { recursive: true, force: true }); });
        D.extra = D.extra.filter(x => x !== v); save(); U.select('group');
      };

      /* ---------- 进度 sheet：逐行输出日志，最后"操作成功" ---------- */
      function progress(title, steps, done) {
        const sh = api.sheet('<div class="mx-sheet-pad du-sh du-prog"><div class="du-sh-t">' + esc(title) + '</div><div class="du-pbar"><i></i></div>' +
          '<button class="du-detail du-open" data-t="1">' + NS.symSvg('chev-right-sm', 10) + '<span>隐藏详细信息</span></button><pre class="du-log"></pre></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn mx-primary" data-b="ok" disabled>完成</button></div>', { width: 520 });
        const el = sh.el, log = el.querySelector('.du-log'), fill = el.querySelector('.du-pbar i'), ok = el.querySelector('[data-b="ok"]');
        el.querySelector('[data-t]').addEventListener('click', e => { const b = e.currentTarget, open = !b.classList.contains('du-open'); b.classList.toggle('du-open', open); log.style.display = open ? '' : 'none'; b.querySelector('span').textContent = open ? '隐藏详细信息' : '显示详细信息'; });
        ok.addEventListener('click', () => sh.close());
        let i = 0;
        (function next() {
          if (i >= steps.length) {
            try { if (done) done(); } catch (e) { console.error(e); }
            log.textContent += '\n操作成功。\n'; log.scrollTop = log.scrollHeight;
            fill.style.width = '100%'; el.querySelector('.du-sh-t').textContent = title.replace(/^正在/, '') + ' — 操作成功';
            ok.disabled = false; ok.focus(); renderAll();
            return;
          }
          const s = steps[i++], line = typeof s === 'function' ? s() : s;
          if (line) { log.textContent += (log.textContent ? '\n' : '') + line; log.scrollTop = log.scrollHeight; }
          fill.style.width = Math.round(i / (steps.length + 1) * 100) + '%';
          api.timeout(next, 120 + Math.random() * 260);
        })();
      }
      function counts(p) { let f = 0, d = 0; if (p && fs.exists(p)) fs.walk(p, st => { if (st.isDir) d++; else f++; }); return [f, Math.max(0, d - 1)]; }
      const askRun = (it, msg, btn) => api.alert({ icon: it.icon(64), title: msg, message: '', buttons: [{ label: btn, primary: true }, { label: '取消', cancel: true }] }).then(r => r.index === 0);

      U.firstAid = async function () {
        const it = item(U.sel); if (!it) return;
        if (!(await askRun(it, '要在“' + it.name + '”上运行急救吗？', '运行'))) return;
        const dev = '/dev/r' + it.dev, L = [];
        L.push('正在对“' + it.name + '”（' + it.dev + '）运行急救');
        if (it.kind === 'media') L.push('正在检查分区图。', '分区图似乎正常。', '正在检查子宗卷……', '已检查 ' + (it.ext ? D.ext.parts.length : it.image ? 1 : 3) + ' 个分区。');
        else if (it.kind === 'container') L.push('正在验证存储系统', '正在检查容器超级块。', '正在检查空间管理器。', '正在检查空间管理器空闲队列树。', '正在检查对象映射。', '正在检查加密密钥结构。', '储存系统验证或修复已完成。');
        else if (/APFS/.test(it.fmt)) {
          const [f, d] = it.id === 'sys' ? [394218, 98411] : it.id === 'data' || it.id === 'group' ? counts('/Users') : counts(it.mounted ? it.mount : stash(it.vol));
          L.push('正在检查是否需要检查快照。', '正在检查容器超级块。', '正在检查空间管理器。', '正在检查对象映射。', '正在检查宗卷 ' + dev + '。', '正在检查 APFS 宗卷超级块。',
            '宗卷“' + it.name + '”是由 apfs_kext（2317.41.1）格式化的，最后由 apfs_kext（2317.41.1）修改。', '正在检查对象映射。', '正在检查快照元数据树。', '正在检查快照元数据。', '正在检查文件系统树。',
            '已检查 ' + f.toLocaleString('en-US') + ' 个文件，' + d.toLocaleString('en-US') + ' 个文件夹。', '正在验证分配的空间。', '宗卷 ' + dev + ' 似乎正常。');
        } else {
          const [f, d] = counts(it.mounted ? it.mount : (it.vol ? stash(it.vol) : ''));
          L.push(it.mounted ? '正在卸载宗卷以便检查。' : '宗卷未装载。', '正在执行 fsck_' + (it.fmt === 'ExFAT' ? 'exfat' : it.fmt === 'MS-DOS (FAT)' ? 'msdos' : 'hfs') + ' -fy ' + dev,
            it.fmt === 'ExFAT' ? '正在检查卷引导记录。' : it.fmt === 'MS-DOS (FAT)' ? '正在检查 FAT 表。' : '正在检查日志式 HFS Plus 宗卷。', '正在检查分配位图。', '正在检查目录结构。',
            '已检查 ' + f + ' 个文件，' + d + ' 个文件夹。', '文件系统检查退出代码为 0。', '宗卷 ' + dev + ' 似乎正常。', it.mounted ? '正在重新装载“' + it.name + '”。' : '');
        }
        progress('正在对“' + it.name + '”运行急救', L);
      };

      /* 抹掉：外置宗卷/整个 U 盘/自建 APFS 宗卷 */
      U.erase = function () {
        const it = item(U.sel); if (!it || !U.can('erase')) return;
        const disk = it.id === 'disk4', apfsOnly = !!it.extra, fmts = apfsOnly ? FMTS.slice(0, 2) : FMTS;
        const curFmt = disk ? 'ExFAT' : it.fmt, curName = disk ? '未命名' : it.name;
        const sh = api.sheet('<div class="mx-sheet-pad du-sh"><div class="du-sh-head">' + it.icon(48) + '<div><div class="du-sh-t">要抹掉“' + esc(it.name) + '”吗？</div>' +
          '<div class="du-sh-m">抹掉“' + esc(it.name) + '”将永久删除储存在其上的所有数据，并且无法撤销。请为它提供名称，然后选取' + (disk ? '分区图和' : '') + '格式。</div></div></div>' +
          '<div class="du-form"><label>名称：</label><input class="mx-field" value="' + esc(curName) + '">' +
          '<label>格式：</label>' + NS.ui.popupHtml(fmts.map(f => ({ v: f, label: f })), curFmt, 'data-k="fmt"') +
          (disk ? '<label>方案：</label>' + NS.ui.popupHtml(['GUID 分区图', '主引导记录', 'Apple 分区图'].map(f => ({ v: f, label: f })), D.ext.scheme, 'data-k="scheme"') : '') + '</div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">抹掉</button></div>', { width: 470 });
        const o = { fmt: curFmt, scheme: D.ext.scheme }, inp = sh.el.querySelector('input');
        NS.ui.bindControls(sh.el, (k, v) => { o[k] = v; });
        setTimeout(() => { inp.focus(); inp.select(); }, 60);
        const go = () => {
          let name = inp.value.trim().replace(/\//g, ':') || '未命名';
          if (o.fmt === 'MS-DOS (FAT)') name = name.toUpperCase().slice(0, 11);
          sh.close();
          const dev = it.dev, steps = [];
          if (it.mounted !== false || disk) steps.push('正在卸载“' + it.name + '”（' + dev + '）…');
          if (disk) steps.push('正在创建“' + o.scheme + '”分区图', '正在准备抹掉', '正在创建 EFI 系统分区', '正在使用 newfs 格式化 disk4s2');
          steps.push('正在抹掉“' + it.name + '”（' + dev + '）并创建“' + name + '”', '正在初始化 /dev/r' + (disk ? 'disk4s2' : dev) + '（' + (FMT_SHORT[o.fmt] || o.fmt) + '）', '已初始化 /dev/r' + (disk ? 'disk4s2' : dev), '正在装载“' + name + '”');
          progress('正在抹掉“' + it.name + '”', steps, () => {
            if (disk) {
              D.ext.parts.forEach(p => { p.mounted = true; [volPath(p), stash(p)].forEach(x => { if (fs.exists(x)) fs.rm(x, { recursive: true, force: true }); }); });
              const p = { id: 'p' + D.seq++, name, fmt: o.fmt, size: D.ext.cap - .21e9, mounted: true };
              D.ext.parts = [p]; D.ext.scheme = o.scheme; fs.mkdir(volPath(p), { parents: true }); U.sel = p.id;
            } else {
              const v = it.vol; v.mounted = true; [volPath(v), stash(v)].forEach(x => { if (fs.exists(x)) fs.rm(x, { recursive: true, force: true }); });
              v.name = fs.exists('/Volumes/' + name) ? fs.uniqueName('/Volumes', name) : name; v.fmt = o.fmt; fs.mkdir(volPath(v), { parents: true });
            }
            save(); store.set('sel', U.sel);
          });
        };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') sh.close(); });
        sh.el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        sh.el.querySelector('[data-b="1"]').addEventListener('click', go);
      };

      /* 分区：只对外置 U 盘；饼图可点选，+ 拆分、− 合并，右侧改名称/格式/大小 */
      U.partition = function () {
        if (!U.can('part')) return;
        const E = D.ext, W = E.parts.map(p => Object.assign({}, p));
        let si = Math.max(0, W.findIndex(p => p.id === U.sel));
        const sh = api.sheet('<div class="mx-sheet-pad du-sh du-psh"><div class="du-sh-t">要对“' + esc(E.name) + '”进行分区吗？</div><div class="du-sh-m">点按饼图中的分区进行选择；用“+”添加分区、“−”删除分区，在右侧更改名称、格式和大小。</div>' +
          '<div class="du-pbody"><div class="du-pieb"><svg class="du-pie" viewBox="-110 -110 220 220"></svg><div class="du-pm"><button data-p="add" title="添加分区">' + TB.plus + '</button><button data-p="del" title="删除分区">' + TB.minus + '</button></div></div>' +
          '<div class="du-pform"><b>分区信息</b><div class="du-form"><label>名称：</label><input class="mx-field" data-f="name"><label>格式：</label><span class="du-fmtbox"></span>' +
          '<label>大小：</label><span class="du-szbox"><input class="mx-field" data-f="size" type="number" min="1" step="0.5"> GB</span></div><p class="du-pnote"></p></div></div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">应用</button></div>', { width: 620 });
        const el = sh.el, svg = el.querySelector('.du-pie'), nameIn = el.querySelector('[data-f="name"]'), sizeIn = el.querySelector('[data-f="size"]'), note = el.querySelector('.du-pnote');
        const changed = p => { const o = E.parts.find(x => x.id === p.id); return !o || Math.abs(o.size - p.size) > 1e6 || o.fmt !== p.fmt; };
        function paint() {
          const total = W.reduce((a, p) => a + p.size, 0), r = 100;
          let a0 = -Math.PI / 2, html = '';
          W.forEach((p, i) => {
            const ang = p.size / total * Math.PI * 2, a1 = a0 + ang, mid = (a0 + a1) / 2, off = i === si && W.length > 1 ? 6 : 0, dx = Math.cos(mid) * off, dy = Math.sin(mid) * off;
            const P = a => (dx + r * Math.cos(a)).toFixed(2) + ' ' + (dy + r * Math.sin(a)).toFixed(2);
            const d = W.length === 1 ? 'M-100 0A100 100 0 1 1 100 0A100 100 0 1 1 -100 0Z' : 'M' + dx.toFixed(2) + ' ' + dy.toFixed(2) + 'L' + P(a0) + 'A100 100 0 ' + (ang > Math.PI ? 1 : 0) + ' 1 ' + P(a1) + 'Z';
            html += '<path data-i="' + i + '" d="' + d + '" fill="' + COLORS[(i + 1) % COLORS.length] + '" class="' + (i === si ? 'du-psel' : '') + '"/>';
            if (ang > .45) { const tx = dx + Math.cos(mid) * 58, ty = dy + Math.sin(mid) * 58; html += '<text x="' + tx.toFixed(1) + '" y="' + (ty - 2).toFixed(1) + '" class="du-pl">' + esc(p.name.slice(0, 10)) + '</text><text x="' + tx.toFixed(1) + '" y="' + (ty + 11).toFixed(1) + '" class="du-ps">' + size(p.size) + '</text>'; }
            a0 = a1;
          });
          svg.innerHTML = html;
          const p = W[si];
          if (document.activeElement !== nameIn) nameIn.value = p.name;
          if (document.activeElement !== sizeIn) sizeIn.value = (p.size / 1e9).toFixed(2);
          el.querySelector('.du-fmtbox').innerHTML = NS.ui.popupHtml(FMTS.map(f => ({ v: f, label: f })), p.fmt, 'data-k="fmt"');
          note.textContent = '“' + p.name + '”：' + p.fmt + '，' + size(p.size) + '。' + (changed(p) ? '应用后此分区上的数据将被抹掉。' : '此分区的内容将保留。');
          el.querySelector('[data-p="del"]').disabled = W.length < 2;
          el.querySelector('[data-p="add"]').disabled = W.length >= 8 || p.size < 2e9;
        }
        NS.ui.bindControls(el, (k, v) => { if (k === 'fmt') { W[si].fmt = v; paint(); } });
        svg.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) { si = +t.dataset.i; paint(); } });
        nameIn.addEventListener('input', () => { W[si].name = nameIn.value.replace(/\//g, ':'); paint(); });
        [nameIn, sizeIn].forEach(x => x.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') x.blur(); }));
        sizeIn.addEventListener('change', () => {
          if (W.length < 2) { paint(); return; }
          const j = si + 1 < W.length ? si + 1 : si - 1, avail = W[si].size + W[j].size;
          const ns = clamp((parseFloat(sizeIn.value) || 0) * 1e9, 1e9, avail - 1e9);
          W[si].size = ns; W[j].size = avail - ns; paint();
        });
        el.querySelector('[data-p="add"]').addEventListener('click', () => {
          const p = W[si], half = Math.round(p.size / 2);
          let n = 2; while (W.some(x => x.name === '未命名 ' + n)) n++;
          p.size -= half; W.splice(si + 1, 0, { id: 'p' + D.seq++, name: '未命名 ' + n, fmt: p.fmt, size: half, mounted: true }); si++; paint();
        });
        el.querySelector('[data-p="del"]').addEventListener('click', () => {
          if (W.length < 2) return;
          const j = si > 0 ? si - 1 : 1; W[j].size += W[si].size; W.splice(si, 1); si = si > 0 ? si - 1 : 0; paint();
        });
        el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        el.querySelector('[data-b="1"]').addEventListener('click', async () => {
          W.forEach(p => { if (p.fmt === 'MS-DOS (FAT)') p.name = p.name.toUpperCase().slice(0, 11); if (!p.name.trim()) p.name = '未命名'; });
          const wipe = W.filter(changed), gone = E.parts.filter(o => !W.some(p => p.id === o.id));
          sh.close();
          const r = await api.alert({ icon: usbIcon(64), title: '要对“' + E.name + '”进行分区吗？', message: wipe.length || gone.length ? '以下分区上的数据将被抹掉：' + wipe.concat(gone).map(p => '“' + p.name + '”').join('、') + '。' : '只会更改分区名称，数据不受影响。', buttons: [{ label: '分区', primary: true }, { label: '取消', cancel: true }] });
          if (r.index !== 0) return;
          const steps = ['正在准备对“' + E.name + '”（disk4）进行分区'].concat(E.parts.filter(p => p.mounted).map(p => '正在卸载“' + p.name + '”'), ['正在修改分区图', '正在调整分区大小'],
            wipe.map((p, i) => '正在将“' + p.name + '”（disk4s' + (W.indexOf(p) + 2) + '）格式化为 ' + (FMT_SHORT[p.fmt] || p.fmt)), W.map(p => '正在装载“' + p.name + '”'));
          progress('正在对“' + E.name + '”分区', steps, () => {
            const old = E.parts;
            old.forEach(o => { const n = W.find(p => p.id === o.id); if (!n || changed(n)) [volPath(o), stash(o)].forEach(x => { if (fs.exists(x)) fs.rm(x, { recursive: true, force: true }); }); });
            W.forEach(p => {
              const o = old.find(x => x.id === p.id);
              if (o && !changed(p)) { const nm = p.name; p.name = o.name; p.mounted = o.mounted; renameVol(p, nm); mountVol(p, true); }
              else { p.mounted = true; if (fs.exists(volPath(p))) p.name = fs.uniqueName('/Volumes', p.name); fs.mkdir(volPath(p), { parents: true }); }
            });
            E.parts = W; if (!W.some(p => p.id === U.sel) && U.sel !== 'disk4') U.sel = W[0].id;
            save(); store.set('sel', U.sel);
          });
        });
        paint();
      };

      /* 恢复：把来源宗卷/磁盘映像的内容复制到目标（目标先被抹掉并改用来源的名称） */
      U.restore = function () {
        const it = item(U.sel); if (!it || !U.can('restore')) return;
        const tgt = it.vol, srcs = [];
        D.ext.parts.forEach(p => { if (p !== tgt && p.mounted) srcs.push({ v: 'vol:' + p.id, label: p.name + '（USB 宗卷）', vol: p }); });
        D.extra.forEach(x => { if (x !== tgt && x.mounted) srcs.push({ v: 'vol:' + x.id, label: x.name + '（APFS 宗卷）', vol: x }); });
        if (D.img) srcs.push({ v: 'img', label: 'BiliBiliOS 1.0（已装载的磁盘映像）' });
        const dmg = [IMG_PATH, IMG_PATH_OLD].find(p => fs.exists(p) && /^koly/.test(String(fs.read(p))));
        if (dmg) srcs.push({ v: 'dmg', label: '映像文件：' + dmg.replace('/Users/user', '~') });
        if (!srcs.length) { api.alert({ title: '没有可用于恢复的来源', message: '请先装载另一个宗卷或磁盘映像。' }); return; }
        const sh = api.sheet('<div class="mx-sheet-pad du-sh"><div class="du-sh-head">' + it.icon(48) + '<div><div class="du-sh-t">恢复“' + esc(it.name) + '”</div>' +
          '<div class="du-sh-m">选取要恢复到“' + esc(it.name) + '”上的来源。“' + esc(it.name) + '”将被抹掉，并替换为来源的内容。</div></div></div>' +
          '<div class="du-form"><label>恢复自：</label>' + NS.ui.popupHtml(srcs, srcs[0].v, 'data-k="src"') + '</div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="0">取消</button><button class="mx-btn mx-primary" data-b="1">恢复</button></div>', { width: 470 });
        let pick = srcs[0].v;
        NS.ui.bindControls(sh.el, (k, v) => { pick = v; });
        sh.el.querySelector('[data-b="0"]').addEventListener('click', () => sh.close());
        sh.el.querySelector('[data-b="1"]').addEventListener('click', () => {
          sh.close();
          const s = srcs.find(x => x.v === pick), sv = s.vol, srcName = sv ? sv.name : 'BiliBiliOS 1.0';
          const n = sv ? counts(volPath(sv))[0] : Object.keys(IMG_FILES).length;
          progress('正在恢复“' + it.name + '”', ['正在验证来源“' + srcName + '”和目标“' + it.name + '”', '正在卸载目标宗卷', '正在抹掉目标宗卷', '正在复制 ' + n + ' 个文件…', '复制已完成（100%）', '正在验证副本', '正在装载“' + srcName + '”'], () => {
            tgt.mounted = true; [volPath(tgt), stash(tgt)].forEach(x => { if (fs.exists(x)) fs.rm(x, { recursive: true, force: true }); });
            tgt.name = fs.exists('/Volumes/' + srcName) ? fs.uniqueName('/Volumes', srcName) : srcName;
            fs.mkdir(volPath(tgt), { parents: true });
            if (sv) fs.list(volPath(sv), null, { hidden: true }).forEach(c => fs.cp(c.path, volPath(tgt) + '/' + c.name, { recursive: true }));
            else writeTree(fs, volPath(tgt), IMG_FILES);
            save();
          });
        });
      };

      /* ---------- 信息 ---------- */
      function uuid(seed) {
        let h = 2166136261; const out = [];
        for (let k = 0; k < 32; k++) { h ^= (seed.charCodeAt(k % seed.length) + k * 31); h = Math.imul(h, 16777619) >>> 0; out.push((h >>> 7 & 15).toString(16).toUpperCase()); }
        const s = out.join(''); return s.slice(0, 8) + '-' + s.slice(8, 12) + '-4' + s.slice(13, 16) + '-A' + s.slice(17, 20) + '-' + s.slice(20, 32);
      }
      U.info = function () {
        const it = item(U.sel); if (!it) return;
        const internal = !!it.internal, yes = b => b ? '是' : '否';
        let rows;
        if (it.kind === 'media' || it.kind === 'container') {
          rows = [['名称', it.name], ['类型', it.kind === 'container' ? 'APFS 容器' : '磁盘'], ['BSD 设备节点', it.dev], ['分区图', it.kind === 'container' ? '—' : it.ext ? D.ext.scheme : 'GUID 分区图'],
            ['协议', internal ? 'Apple Fabric' : it.image ? '磁盘映像' : 'USB'], ['设备位置', internal ? '内置' : '外置'], ['可移除介质', internal ? '固定' : '可移除'], ['可推出', yes(!internal)],
            ['介质总空间', bytesTxt(it.cap)], ['介质类型', internal ? 'SSD' : it.image ? '磁盘映像' : '通用'], ['设备块大小', internal ? '4096 字节' : '512 字节'], ['子数量', it.rows[3][1]],
            ['S.M.A.R.T. 状态', internal ? '已验证' : '不支持'], ['磁盘 / 分区 UUID', uuid(it.id + 'disk')], ['固件版本', internal ? '2023.1.3' : it.image ? '—' : '1100'], ['写入状态', it.image ? '只读' : '可写']];
          if (it.kind === 'container') rows.push(['APFS 物理存储', 'disk0s2'], ['APFS 宗卷数', String(5 + D.extra.length)], ['容器已使用空间', bytesTxt(it.used)], ['容器可用空间', bytesTxt(it.cap - it.used)]);
        } else {
          const fsName = it.fmt === 'MS-DOS (FAT)' ? 'MS-DOS (FAT32)' : it.fmt;
          rows = [['宗卷名称', it.name], ['宗卷类型', it.rows[4][1]], ['BSD 设备节点', it.dev], ['装载点', it.mount || '未装载'], ['文件系统', fsName], ['协议', internal ? 'Apple Fabric' : it.image ? '磁盘映像' : 'USB'],
            ['设备位置', internal ? '内置' : '外置'], ['可移除介质', internal ? '固定' : '可移除'], ['可推出', yes(!internal)], ['只读介质', yes(it.image)], ['只读宗卷', yes(it.image || it.id === 'sys')],
            ['宗卷总空间', bytesTxt(it.cap)], ['宗卷可用空间', bytesTxt(Math.max(0, it.free))], ['已使用空间', bytesTxt(it.used)], ['所有者已启用', yes(!!it.extra)], ['加密', yes(it.fmt === 'APFS（加密）' || it.id === 'data')],
            ['可引导', yes(!!it.boot)], ['宗卷 UUID', uuid(it.id + (it.name || ''))], ['磁盘 / 分区 UUID', uuid(it.id + 'part')], ['设备块大小', '4096 字节'], ['分配块大小', it.fmt === 'ExFAT' ? '131072 字节' : it.fmt === 'MS-DOS (FAT)' ? '32768 字节' : '4096 字节'],
            ['介质类型', internal ? 'SSD' : it.image ? '磁盘映像' : '通用'], ['S.M.A.R.T. 状态', internal ? '已验证' : '不支持']];
          if (/APFS/.test(it.fmt)) rows.push(['APFS 容器引用', 'disk3'], ['APFS 物理存储', 'disk0s2'], ['APFS 宗卷角色', it.id === 'sys' || it.id === 'group' ? '系统' : it.id === 'data' ? '数据' : '无'], ['APFS 快照数', it.id === 'sys' || it.id === 'group' ? '1' : '0'], ['FileVault', it.id === 'data' ? '已关闭' : '否']);
        }
        const sh = api.sheet('<div class="mx-sheet-pad du-sh"><div class="du-sh-head">' + it.icon(48) + '<div><div class="du-sh-t">' + esc(it.name) + '</div><div class="du-sh-m">' + esc(it.sub) + '</div></div></div>' +
          '<div class="du-info"><table>' + rows.map(r => '<tr><th>' + esc(r[0]) + '</th><td class="mx-selectable">' + esc(r[1]) + '</td></tr>').join('') + '</table></div></div>' +
          '<div class="mx-sheet-btns"><button class="mx-btn" data-b="copy">拷贝</button><button class="mx-btn mx-primary" data-b="ok">完成</button></div>', { width: 500 });
        sh.el.querySelector('[data-b="ok"]').addEventListener('click', () => sh.close());
        sh.el.querySelector('[data-b="copy"]').addEventListener('click', () => { S.setTextClip(rows.map(r => r[0] + '：' + r[1]).join('\n')); sh.close(); });
      };

      /* ---------- 事件 ---------- */
      function ctxMenu(it) {
        const un = U.can('unmount');
        return [{ label: '急救…', action: () => U.firstAid() }, { label: '分区…', disabled: !U.can('part'), action: () => U.partition() },
          { label: '抹掉…', disabled: !U.can('erase'), action: () => U.erase() }, { label: '恢复…', disabled: !U.can('restore'), action: () => U.restore() }, '-',
          { label: un ? '卸载' : '装载', disabled: !un && !U.can('mount'), action: () => U.mountToggle() }, { label: '推出', disabled: !U.can('eject'), action: () => U.eject() },
          { label: '重命名…', disabled: !it.vol, action: () => renameAsk(it) }, '-',
          { label: '获取信息', action: () => U.info() },
          { label: '在访达中显示', disabled: !it.mount || it.mounted === false, action: () => { S.openWindow('finder', { path: it.id === 'data' ? '/Users' : it.mount }); S.setActiveApp('finder'); } }];
      }
      async function renameAsk(it) {
        const r = await api.alert({ icon: it.icon(64), title: '重命名宗卷', input: { value: it.name }, buttons: [{ label: '重命名', primary: true }, { label: '取消', cancel: true }] });
        if (r.index === 0) { let nm = r.value; if (it.fmt === 'MS-DOS (FAT)') nm = String(nm || '').toUpperCase().slice(0, 11); renameVol(it.vol, nm); save(); renderAll(); }
      }
      sb.addEventListener('click', e => {
        const tw = e.target.closest('[data-tw]'); if (tw) { D.open[tw.dataset.tw] = !D.open[tw.dataset.tw]; save(); renderSb(); return; }
        const ej = e.target.closest('[data-ej]'); if (ej) { U.eject(ej.dataset.ej); return; }
        const row = e.target.closest('[data-id]'); if (row) U.select(row.dataset.id);
      });
      sb.addEventListener('dblclick', e => { const row = e.target.closest('[data-id]'); const it = row && item(row.dataset.id); if (it && it.vol) renameAsk(it); });
      sb.addEventListener('contextmenu', e => { const row = e.target.closest('[data-id]'); if (!row) return; e.preventDefault(); U.select(row.dataset.id); api.menu(ctxMenu(item(row.dataset.id)), S.evPos(e)); });
      tb.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
        const k = b.dataset.a;
        if (k === 'view') api.menu([{ label: '只显示宗卷', checked: !D.showAll, action: () => U.setShowAll(false) }, { label: '显示所有设备', checked: D.showAll, action: () => U.setShowAll(true) }, '-', { label: D.sb === false ? '显示边栏' : '隐藏边栏', action: () => U.toggleSb() }], { anchor: b, side: 'bottom', align: 'start' });
        else if (k === 'add') U.addVol(); else if (k === 'rm') U.rmVol(); else if (k === 'aid') U.firstAid(); else if (k === 'part') U.partition();
        else if (k === 'erase') U.erase(); else if (k === 'restore') U.restore(); else if (k === 'mount') U.mountToggle(); else if (k === 'info') U.info();
      });
      const refresh = OSSim.u.debounce(() => { if (!api.el.isConnected) return; renderPane(); }, 400);
      api.cleanup(fs.on('change', refresh));
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || NS.ui.menuOpen() || e.metaKey || e.ctrlKey || e.altKey || api.el.classList.contains('mx-has-sheet')) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const ids = tree().reduce((a, g) => a.concat(g[1].map(x => x[0])), []), i = ids.indexOf(U.sel);
        e.preventDefault(); U.select(ids[clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, ids.length - 1)]);
      });
      applySb(); renderAll();
    }
  });
})();
