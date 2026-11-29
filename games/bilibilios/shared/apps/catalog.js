/* ===========================================================
   OSSim 共享商店应用库 —— 各系统"软件下载"里能真正安装、真正能用的应用
   每个系统的应用商店（Microsoft Store / App Store / 应用中心 / 应用商店 / Play 商店 / XP·Win7 的 IE 下载页）
   都从这里取应用列表；安装后出现在该系统的启动器里，打开时在该系统原生窗口里运行同一份应用代码。

   系统外壳只需在 defineShell.scripts 里加载 '/shared/apps/catalog.js'。应用代码按需懒加载（shared/apps/<id>.js）。

   const S = OSSim.storeApps;
   S.list()                      → [{ id, name, short, desc, longDesc, category, developer, version, size, rating, ratings, age, w, h, minW, minH, resizable, shots: [...] }]
   S.get(id)
   S.icon(id, { size, style })   → SVG 字符串；style: 'apple'（圆角方块满幅）| 'android'（圆形自适应）| 'win'（Win10/11 扁平）| 'xp'（立体 32px 风）| 'gnome'（Adwaita 圆角）| 'chrome'（圆形）
   S.installed(osId)             → 已安装 id 数组（按该系统分别保存）
   S.isInstalled(osId, id)
   S.install(osId, id)           → Promise（立即完成；进度条动画由各系统商店自己做）
   S.uninstall(osId, id)
   S.on('change', fn({ os, id, installed }))
   S.mount(id, container, opts)  → Promise<{ destroy(), setTheme(t) }>
       opts = {
         os,                       // 系统 id
         theme: { dark, accent, font, radius, platform },   // platform: 'win'|'mac'|'ios'|'android'|'gnome'|'chrome'|'xp'|'win7'
         store,                    // 该应用的持久化：OSSim.store.ns(os + ':app:' + id) 一类对象（不给就自动用这个）
         fs,                       // 可选：系统的 VFS（导出/导入文件用）
         setTitle(t), close(), notify(title, body)
       }
   应用文件写法（shared/apps/<id>.js）：
     OSSim.storeApps.define('<id>', { mount(root, api) { ...; return { destroy(), setTheme(t) } } });
     root 是一个空的 div（应用自己负责全部内容与样式，样式必须写在 .ossim-sa-<id> 之下）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  if (OSSim.storeApps && OSSim.storeApps.__real) return;

  /* ---------- 应用目录（元数据） ---------- */
  const CATALOG = [
    { id: 'game2048', name: '2048', short: '2048', category: '游戏', developer: '方块工坊', desc: '滑动合并数字，挑战 2048。', w: 420, h: 600, resizable: false, color: '#edc22e' },
    { id: 'snake', name: '贪吃蛇', short: '贪吃蛇', category: '游戏', developer: '像素小屋', desc: '经典贪吃蛇，越吃越长。', w: 520, h: 600, resizable: false, color: '#43a047' },
    { id: 'gomoku', name: '五子棋', short: '五子棋', category: '游戏', developer: '黑白棋社', desc: '人机对弈的五子棋，三档难度。', w: 560, h: 640, resizable: false, color: '#8d6e63' },
    { id: 'sudoku', name: '数独', short: '数独', category: '游戏', developer: '格子实验室', desc: '每日新题，笔记模式与提示。', w: 480, h: 640, resizable: false, color: '#3949ab' },
    { id: 'memory', name: '记忆翻牌', short: '翻牌', category: '游戏', developer: '像素小屋', desc: '翻开两张相同的牌，考验记忆力。', w: 520, h: 620, resizable: false, color: '#e91e63' },
    { id: 'breakout', name: '打砖块', short: '打砖块', category: '游戏', developer: '方块工坊', desc: '挡板接球，击碎所有砖块。', w: 560, h: 640, resizable: false, color: '#ff7043' },
    { id: 'pomodoro', name: '番茄专注', short: '番茄钟', category: '效率', developer: '时间管理局', desc: '25 分钟专注 + 5 分钟休息，附统计。', w: 420, h: 560, resizable: true, color: '#e53935' },
    { id: 'todo', name: '待办清单', short: '待办', category: '效率', developer: '清单工作室', desc: '列表、截止日期、提醒与完成统计。', w: 720, h: 520, resizable: true, color: '#1e88e5' },
    { id: 'ledger', name: '小账本', short: '记账', category: '财务', developer: '算盘科技', desc: '记一笔、分类统计、月度图表。', w: 760, h: 560, resizable: true, color: '#00897b' },
    { id: 'whiteboard', name: '白板', short: '白板', category: '创意', developer: '画布工作室', desc: '无限画布手绘、形状、文字，导出 PNG。', w: 900, h: 620, resizable: true, color: '#fdd835' },
    { id: 'markdown', name: 'Markdown 笔记', short: 'MD 笔记', category: '效率', developer: '纯文本社', desc: '左写右看的 Markdown 编辑器，自动保存。', w: 900, h: 600, resizable: true, color: '#424242' },
    { id: 'converter', name: '单位换算', short: '换算', category: '工具', developer: '算盘科技', desc: '长度、重量、温度、面积、速度等换算。', w: 480, h: 600, resizable: true, color: '#7cb342' },
    { id: 'qrcode', name: '二维码生成器', short: '二维码', category: '工具', developer: '码上工具', desc: '文字或网址生成二维码，可导出图片。', w: 480, h: 620, resizable: true, color: '#212121' },
    { id: 'piano', name: '钢琴', short: '钢琴', category: '音乐', developer: '黑白键', desc: '可以真正弹响的钢琴，支持键盘弹奏与录制。', w: 860, h: 420, resizable: true, color: '#5e35b1' },
    { id: 'whitenoise', name: '白噪音', short: '白噪音', category: '健康', developer: '安眠实验室', desc: '雨声、海浪、篝火等环境声混音，定时关闭。', w: 480, h: 620, resizable: true, color: '#26a69a' }
  ];
  CATALOG.forEach(a => {
    a.version = a.version || '1.' + (a.id.length % 5) + '.' + (a.name.length % 7);
    a.size = a.size || (1.2 + (a.id.charCodeAt(0) % 30) / 4).toFixed(1) + ' MB';
    a.rating = a.rating || +(4.1 + (a.id.charCodeAt(1) % 9) / 10).toFixed(1);
    a.ratings = a.ratings || (1000 + a.id.length * 3711) % 98000 + 1200;
    a.age = a.age || '4+';
    a.minW = a.minW || 320; a.minH = a.minH || 360;
    a.longDesc = a.longDesc || a.desc;
    a.shots = a.shots || [];
  });

  const em = new OSSim.Emitter();
  const defs = Object.create(null);
  const waiting = Object.create(null);

  /* ---------- 图标（占位版，正式版由商店应用任务替换 iconArt） ---------- */
  function placeholderArt(app) {
    return '<rect width="100" height="100" fill="' + app.color + '"/><text x="50" y="62" font-size="34" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">' + app.short.slice(0, 2) + '</text>';
  }
  /* ---------- 自绘图标：100×100 满幅（背景渐变 + 图形） ---------- */
  const bgG = (id, a, b) => '<defs><linearGradient id="g-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="100" height="100" fill="url(#g-' + id + ')"/>';
  const ICONS = {
    game2048: () => bgG('2048', '#f6d365', '#f0a81c') + '<g font-family="Arial,sans-serif" font-weight="800" text-anchor="middle"><rect x="14" y="14" width="34" height="34" rx="6" fill="#fff8e1"/><rect x="52" y="14" width="34" height="34" rx="6" fill="#ffe082"/><rect x="14" y="52" width="34" height="34" rx="6" fill="#ffb74d"/><rect x="52" y="52" width="34" height="34" rx="6" fill="#e65100"/><text x="31" y="39" font-size="20" fill="#8d6e63">2</text><text x="69" y="39" font-size="20" fill="#8d6e63">4</text><text x="31" y="77" font-size="20" fill="#fff">8</text><text x="69" y="75" font-size="15" fill="#fff">2048</text></g>',
    snake: () => bgG('snake', '#81c784', '#2e7d32') + '<path d="M18 74 H58 a14 14 0 0 0 0 -28 H42 a8 8 0 0 1 0 -16 H70" fill="none" stroke="#c8e6c9" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 74 H58 a14 14 0 0 0 0 -28 H42 a8 8 0 0 1 0 -16 H70" fill="none" stroke="#1b5e20" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/><circle cx="72" cy="30" r="9" fill="#a5d6a7"/><circle cx="74" cy="27" r="2.5" fill="#1b1b1b"/><circle cx="78" cy="31" r="2.5" fill="#1b1b1b"/><path d="M80 34 l8 3 m-8 -1 l7 5" stroke="#e53935" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="28" r="6" fill="#ef5350"/>',
    gomoku: () => bgG('gomoku', '#e3b36b', '#c58b3f') + '<g stroke="#6d4c1d" stroke-width="1.4">' + [18, 34, 50, 66, 82].map(p => '<path d="M' + p + ' 14V86M14 ' + p + 'H86"/>').join('') + '</g><circle cx="34" cy="34" r="9" fill="#212121"/><circle cx="50" cy="50" r="9" fill="#212121"/><circle cx="66" cy="66" r="9" fill="#212121"/><circle cx="50" cy="34" r="9" fill="#fafafa" stroke="#999"/><circle cx="66" cy="50" r="9" fill="#fafafa" stroke="#999"/><circle cx="34" cy="66" r="9" fill="#fafafa" stroke="#999"/><circle cx="31" cy="31" r="3" fill="#555"/>',
    sudoku: () => bgG('sudoku', '#7986cb', '#303f9f') + '<rect x="14" y="14" width="72" height="72" rx="7" fill="#fff"/><g stroke="#9fa8da" stroke-width="1">' + [1, 2, 4, 5, 7, 8].map(i => '<path d="M' + (14 + i * 8) + ' 14V86M14 ' + (14 + i * 8) + 'H86"/>').join('') + '</g><g stroke="#283593" stroke-width="2.4"><path d="M38 14V86M62 14V86M14 38H86M14 62H86"/></g><g font-family="Arial,sans-serif" font-weight="700" font-size="14" fill="#3949ab" text-anchor="middle"><text x="26" y="33">5</text><text x="50" y="57">3</text><text x="74" y="81">9</text><text x="74" y="33" fill="#e53935">7</text><text x="26" y="81" fill="#e53935">1</text></g>',
    memory: () => bgG('memory', '#f48fb1', '#c2185b') + '<g transform="rotate(-12 38 52)"><rect x="16" y="26" width="38" height="52" rx="6" fill="#fff"/><text x="35" y="62" font-size="26" text-anchor="middle" font-family="Arial">★</text></g><g transform="rotate(10 64 50)"><rect x="46" y="22" width="38" height="52" rx="6" fill="#ffd54f"/><rect x="51" y="27" width="28" height="42" rx="3" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M65 38 l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" transform="translate(-1 -3) scale(.7) translate(27 17)" fill="#e91e63"/></g>',
    breakout: () => bgG('breakout', '#37474f', '#102027') + ['#ef5350', '#ff9800', '#ffeb3b', '#66bb6a'].map((c, r) => [0, 1, 2, 3, 4].map(i => '<rect x="' + (12 + i * 15.5) + '" y="' + (14 + r * 9) + '" width="14" height="7" rx="2" fill="' + c + '"/>').join('')).join('') + '<circle cx="62" cy="64" r="5.5" fill="#fff"/><path d="M58 70 L40 84" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/><rect x="34" y="82" width="34" height="7" rx="3.5" fill="#4fc3f7"/>',
    pomodoro: () => bgG('pomodoro', '#ef5350', '#b71c1c') + '<circle cx="50" cy="55" r="31" fill="#fff"/><circle cx="50" cy="55" r="26" fill="none" stroke="#ffcdd2" stroke-width="5"/><path d="M50 55 V35 M50 55 L64 63" stroke="#c62828" stroke-width="5" stroke-linecap="round"/><path d="M50 55 m0 -26 a26 26 0 0 1 22 13" fill="none" stroke="#e53935" stroke-width="5" stroke-linecap="round"/><path d="M50 24 c-2 -8 -9 -10 -14 -8 c5 1 8 4 9 9 c-5 -2 -11 0 -14 4 c6 -1 10 0 13 2z M50 24 c2 -7 9 -9 14 -7 c-5 1 -8 4 -9 8z" fill="#43a047" transform="translate(0 -2)"/>',
    todo: () => bgG('todo', '#64b5f6', '#1565c0') + '<rect x="20" y="14" width="60" height="74" rx="8" fill="#fff"/><g fill="none" stroke="#1976d2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M28 35 l5 5 9 -10"/><path d="M28 56 l5 5 9 -10"/></g><g stroke="#90caf9" stroke-width="5" stroke-linecap="round"><path d="M52 34H72M52 55H72M52 76H72"/></g><circle cx="35" cy="76" r="5" fill="none" stroke="#1976d2" stroke-width="3"/>',
    ledger: () => bgG('ledger', '#4db6ac', '#00695c') + '<rect x="22" y="12" width="56" height="76" rx="6" fill="#fff8e1"/><rect x="22" y="12" width="9" height="76" rx="3" fill="#00897b"/><g fill="#26a69a"><rect x="38" y="24" width="30" height="5" rx="2"/><rect x="38" y="38" width="22" height="4" rx="2" opacity=".5"/><rect x="38" y="48" width="26" height="4" rx="2" opacity=".5"/></g><circle cx="58" cy="70" r="14" fill="#ffc107"/><circle cx="58" cy="70" r="10.5" fill="none" stroke="#ff8f00" stroke-width="1.5"/><text x="58" y="76" font-size="16" font-weight="800" text-anchor="middle" fill="#e65100" font-family="Arial">¥</text>',
    whiteboard: () => bgG('whiteboard', '#fff9c4', '#fbc02d') + '<rect x="14" y="20" width="72" height="54" rx="6" fill="#fff" stroke="#bdbdbd" stroke-width="2"/><path d="M22 58 q10 -26 20 -8 t18 -4 t18 -14" fill="none" stroke="#1e88e5" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="34" r="6" fill="none" stroke="#e53935" stroke-width="3"/><g transform="rotate(-40 70 76)"><rect x="58" y="70" width="40" height="9" rx="3" fill="#43a047"/><path d="M58 70 l-10 4.5 10 4.5z" fill="#ffe0b2"/></g>',
    markdown: () => bgG('markdown', '#616161', '#212121') + '<rect x="12" y="26" width="76" height="48" rx="8" fill="none" stroke="#fff" stroke-width="5"/><path d="M24 62V38l11 14 11 -14v24" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M62 38v22 m-9 -9 l9 10 9 -10" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>',
    converter: () => bgG('converter', '#aed581', '#558b2f') + '<rect x="14" y="30" width="72" height="26" rx="4" fill="#fff59d"/><g stroke="#827717" stroke-width="2">' + Array.from({ length: 13 }, (_, i) => '<path d="M' + (20 + i * 5) + ' 30v' + (i % 4 === 0 ? 14 : i % 2 ? 6 : 9) + '"/>').join('') + '</g><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M30 72 H70 m-8 -7 l8 7 -8 7"/></g><path d="M70 82 H30 m8 -7 l-8 7 8 7" fill="none" stroke="#dcedc8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2)"/>',
    qrcode: () => bgG('qrcode', '#fafafa', '#cfd8dc') + (() => { const f = (x, y) => '<rect x="' + x + '" y="' + y + '" width="26" height="26" rx="4" fill="#212121"/><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="16" height="16" rx="2" fill="#fafafa"/><rect x="' + (x + 9) + '" y="' + (y + 9) + '" width="8" height="8" rx="1.5" fill="#212121"/>'; let s = f(12, 12) + f(62, 12) + f(12, 62); [[46, 12], [46, 24], [12, 46], [24, 46], [46, 46], [58, 46], [70, 46], [46, 58], [58, 70], [70, 62], [82, 62], [70, 78], [82, 78], [46, 78], [58, 82]].forEach(p => s += '<rect x="' + p[0] + '" y="' + p[1] + '" width="9" height="9" rx="1.5" fill="#212121"/>'); return s; })(),
    piano: () => bgG('piano', '#7e57c2', '#311b92') + '<rect x="12" y="24" width="76" height="56" rx="6" fill="#fff"/><g stroke="#bdbdbd" stroke-width="1.5">' + [24, 36, 48, 60, 72].map(x => '<path d="M' + x + ' 24V80"/>').join('') + '</g><g fill="#212121">' + [20, 32, 56, 68].map(x => '<rect x="' + x + '" y="24" width="8" height="34" rx="2"/>').join('') + '</g><rect x="12" y="24" width="76" height="6" fill="#ede7f6" opacity=".35"/><g fill="#ffd54f"><circle cx="30" cy="14" r="3.5"/><path d="M33.5 14V6l7 2" stroke="#ffd54f" stroke-width="2" fill="none"/></g>',
    whitenoise: () => bgG('whitenoise', '#4db6ac', '#004d40') + '<path d="M62 20 a30 30 0 1 0 14 48 a24 24 0 0 1 -14 -48z" fill="#e0f2f1"/><g fill="none" stroke="#b2dfdb" stroke-width="3.5" stroke-linecap="round"><path d="M14 56 q9 -12 18 0 t18 0 t18 0 t18 0" transform="translate(0 14)"/><path d="M14 56 q9 -12 18 0 t18 0 t18 0 t18 0" transform="translate(0 26)" opacity=".55"/></g><circle cx="74" cy="26" r="2" fill="#fff"/><circle cx="84" cy="38" r="1.4" fill="#fff"/>'
  };
  const S = {
    __real: true,
    CATALOG,
    /* iconArt(id) → 100×100 视框里的满幅 SVG 内容（不含 <svg>） */
    iconArt: id => ICONS[id] ? ICONS[id]() : null,
    list: () => CATALOG.slice(),
    get: id => CATALOG.find(a => a.id === id) || null,
    on: (t, f) => em.on(t, f),
    icon(id, o) {
      o = o || {};
      const app = S.get(id); if (!app) return '';
      const size = o.size || 64, style = o.style || 'apple';
      const art = (S.iconArt && S.iconArt(id)) || placeholderArt(app);
      const uid = 'sa' + Math.random().toString(36).slice(2, 8);
      let clip;
      if (style === 'android' || style === 'chrome') clip = '<circle cx="50" cy="50" r="50"/>';
      else if (style === 'win' || style === 'xp') clip = '<rect x="6" y="6" width="88" height="88" rx="' + (style === 'win' ? 14 : 18) + '"/>';
      else if (style === 'gnome') clip = '<rect x="6" y="8" width="88" height="86" rx="20"/>';
      else clip = '<rect width="100" height="100" rx="' + (o.rounded === false ? 0 : 22.4) + '"/>';
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 100 100"><defs><clipPath id="' + uid + '">' + clip + '</clipPath></defs><g clip-path="url(#' + uid + ')">' + art + '</g></svg>';
    },
    installed(os) { return (OSSim.store.ns(os).get('storeApps', []) || []).filter(id => S.get(id)); },
    isInstalled(os, id) { return S.installed(os).indexOf(id) >= 0; },
    install(os, id) {
      const st = OSSim.store.ns(os);
      const list = st.get('storeApps', []) || [];
      if (list.indexOf(id) < 0) { list.push(id); st.set('storeApps', list); }
      em.emit('change', { os, id, installed: true });
      return S.load(id).catch(() => {});
    },
    uninstall(os, id) {
      const st = OSSim.store.ns(os);
      st.set('storeApps', (st.get('storeApps', []) || []).filter(x => x !== id));
      OSSim.store.ns(os + ':app:' + id).clear();
      em.emit('change', { os, id, installed: false });
    },
    define(id, def) {
      defs[id] = def;
      if (waiting[id]) { waiting[id].forEach(fn => fn(def)); delete waiting[id]; }
    },
    load(id) {
      if (defs[id]) return Promise.resolve(defs[id]);
      return new Promise((res, rej) => {
        (waiting[id] || (waiting[id] = [])).push(res);
        OSSim.u.loadScript(OSSim.url('shared/apps/' + id + '.js')).catch(rej);
      });
    },
    async mount(id, container, opts) {
      opts = Object.assign({}, opts || {});
      const app = S.get(id);
      if (!app) throw new Error('未知应用 ' + id);
      const def = await S.load(id);
      const root = document.createElement('div');
      root.className = 'ossim-sa ossim-sa-' + id + (opts.theme && opts.theme.dark ? ' sa-dark' : '');
      root.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
      container.appendChild(root);
      const theme = Object.assign({ dark: false, accent: '#0a84ff', font: '', radius: 8, platform: 'generic' }, opts.theme || {});
      const api = {
        app, os: opts.os, theme,
        store: opts.store || OSSim.store.ns((opts.os || '_') + ':app:' + id),
        fs: opts.fs || null,
        setTitle: t => opts.setTitle && opts.setTitle(t),
        close: () => opts.close && opts.close(),
        notify: (t, b) => opts.notify && opts.notify(t, b)
      };
      const applyTheme = th => {
        Object.assign(theme, th || {});
        root.classList.toggle('sa-dark', !!theme.dark);
        root.style.setProperty('--sa-accent', theme.accent);
        if (theme.font) root.style.setProperty('--sa-font', theme.font);
        root.style.setProperty('--sa-radius', (theme.radius || 8) + 'px');
        root.setAttribute('data-platform', theme.platform);
      };
      applyTheme();
      let inst = null;
      try { inst = def.mount(root, api) || {}; }
      catch (e) { console.error(e); root.textContent = '应用启动失败：' + e.message; inst = {}; }
      return {
        root,
        setTheme(th) { applyTheme(th); inst.setTheme && inst.setTheme(theme); },
        destroy() { try { inst.destroy && inst.destroy(); } catch (e) {} root.remove(); }
      };
    }
  };
  OSSim.storeApps = S;
})();
