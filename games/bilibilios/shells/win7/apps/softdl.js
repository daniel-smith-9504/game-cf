/* ===========================================================
   Win7 · 软件下载（本地程序，不是网页）
   入口：「开始」菜单 → 所有程序 → 软件下载；控制面板 → 程序 → 获取程序；程序和功能 → 获取新程序
   列出共享商店应用（OSSim.storeApps）；下载 → 文件下载对话框（ie-dl.js）→「下载」文件夹里的 xxx-setup.exe
   → 运行 → UAC → 安装向导（store.js）→ 出现在「所有程序」；已安装的程序可直接打开
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;
  const S = OSSim.storeApps;
  const OSID = 'win7';
  const ALL = '全部程序';

  function render(body, api) {
    const { sys } = api;
    const back = [], fwd = [];
    let cat = ALL, kw = '', sel = null;
    body.innerHTML = '<div class="ex cp sdl"><div class="ex-top" data-drag><div class="ex-nb"><button class="ex-orb ex-back" data-tip="后退"></button><button class="ex-orb ex-fwd" data-tip="前进"></button></div>' +
      '<div class="ex-addr"><span class="ex-aico">' + NS.icon('setup', 16) + '</span><div class="ex-crumbs"></div><button class="ex-refresh" data-tip="刷新">' + NS.REFRESH_SVG + '</button></div>' +
      '<div class="ex-search"><input spellcheck="false" placeholder="搜索程序"><span class="ex-sic">' + NS.SEARCH_SVG + '</span></div></div>' +
      '<div class="ex-main w7-cl cp-mainw"><div class="cp-side"></div><div class="sdl-r" data-dlbar><div class="cp-page"></div></div></div></div>';
    const q = s => body.querySelector(s);
    api.drag(q('.ex-top'));
    const side = q('.cp-side'), page = q('.cp-page'), sin = q('.ex-search input'), sic = q('.ex-sic');
    const list = () => S ? S.list() : [];
    const cats = () => [ALL].concat(list().map(a => a.category).filter((c, i, arr) => c && arr.indexOf(c) === i));
    const inst = id => S.isInstalled(OSID, id);
    const hay = a => (a.name + ' ' + (a.short || '') + ' ' + (a.desc || '') + ' ' + (a.developer || '') + ' ' + (a.category || '')).toLowerCase();
    const shown = () => list().filter(a => (cat === ALL || a.category === cat) && (!kw || hay(a).indexOf(kw) >= 0));

    function crumbs() {
      q('.ex-crumbs').innerHTML = '<span class="ex-cr" data-c="' + ALL + '">软件下载</span><span class="ex-cs" data-m></span>' +
        (cat !== ALL ? '<span class="ex-cr" data-c="' + esc(cat) + '">' + esc(cat) + '</span>' : '<span class="ex-cr" data-c="' + ALL + '">' + ALL + '</span>') +
        (kw ? '<span class="ex-cs"></span><span class="ex-cr ex-crs">“' + esc(sin.value.trim()) + '”的搜索结果</span>' : '');
    }
    function sidebar() {
      const n = c => list().filter(a => c === ALL || a.category === c).length;
      side.innerHTML = cats().map((c, i) => '<a class="cp-sl' + (c === cat ? ' on' : '') + (i === 0 ? ' home' : '') + '" data-c="' + esc(c) + '">' + esc(c) + ' (' + n(c) + ')</a>').join('') +
        '<div class="cp-see">另请参阅</div><a class="cp-sl" data-x="programs">程序和功能</a><a class="cp-sl" data-x="downloads">下载文件夹</a>';
    }
    function detail() {
      const a = sel && S.get(sel), all = list(), n = all.filter(x => inst(x.id)).length;
      const det = q('.sdl-det'); if (!det) return;
      det.innerHTML = a ? NS.storeIcon(a.id, 48) + '<span><b>' + esc(a.name) + '</b>　产品版本: ' + esc(a.version || '') + '　大小: ' + esc(a.size || '') + '<br>发布者: ' + esc(a.developer || '') + '　类别: ' + esc(a.category || '') + '<br>' + esc(a.desc || '') + '</span>'
        : NS.icon('setup', 48) + '<span>BiliBiliOS 软件库<br>共 ' + all.length + ' 个程序，已安装 ' + n + ' 个</span>';
      const on = !!a, ins = on && inst(a.id);
      q('.sdl-dl').style.display = on ? '' : 'none';
      q('.sdl-dl span').textContent = ins ? '重新下载' : '下载';
      q('.sdl-open').style.display = ins ? '' : 'none';
      page.querySelectorAll('.sdl-tr').forEach(r => r.classList.toggle('sel', r.getAttribute('data-id') === sel));
    }
    function paint() {
      const rows = shown();
      if (sel && !rows.some(a => a.id === sel)) sel = null;
      crumbs(); sidebar();
      const top = page.scrollTop;
      page.innerHTML = NS.cpHead('获取程序', '选择一个程序，然后单击“下载”。下载完成后运行安装程序并按向导操作；安装后的程序会出现在“开始”菜单的“所有程序”中。') +
        '<div class="cp-tb"><span class="ex-cb sdl-dl">' + NS.icon('downloads', 16) + '<span>下载</span></span><span class="ex-cb sdl-open">' + NS.icon('setup', 16) + '<span>打开</span></span><span class="ex-cb sdl-dir">' + NS.icon('folder-open', 16) + '<span>打开下载文件夹</span></span></div>' +
        (rows.length ? '<div class="cp-tbl sdl-tbl"><div class="cp-tr cp-th"><span>名称</span><span>发布者</span><span>类别</span><span>大小</span><span>状态</span></div>' +
          rows.map(a => '<div class="cp-tr sdl-tr" data-id="' + a.id + '"><span>' + NS.storeIcon(a.id, 32) + '<span class="sdl-nm"><b>' + esc(a.name) + '</b><small>' + esc(a.desc || '') + '</small></span></span>' +
            '<span>' + esc(a.developer || '') + '</span><span>' + esc(a.category || '') + '</span><span>' + esc(a.size || '') + '</span><span>' + (inst(a.id) ? '<i class="sdl-ok">已安装</i>' : '可以下载') + '</span></div>').join('') + '</div>'
          : '<p class="cp-sub sdl-none">没有与“' + esc(sin.value.trim()) + '”匹配的程序。</p>') +
        '<div class="cp-det sdl-det"></div>';
      page.scrollTop = top;
      sic.innerHTML = kw ? '<span class="ex-sx" data-tip="清除">✕</span>' : NS.SEARCH_SVG;
      q('.ex-back').disabled = !back.length; q('.ex-fwd').disabled = !fwd.length;
      detail();
    }
    function go(c, nohist) {
      if (cats().indexOf(c) < 0) c = ALL;
      if (!nohist && c !== cat) { back.push(cat); fwd.length = 0; }
      cat = c; sel = null; page.scrollTop = 0; paint();
    }
    const download = id => { if (id) NS.softDownload(api, id); };
    const openApp = id => { if (id && inst(id)) sys.launch('sa-' + id); };

    body.addEventListener('click', e => {
      const t = e.target;
      const c = t.closest('[data-c]'); if (c) { e.preventDefault(); go(c.getAttribute('data-c')); return; }
      const x = t.closest('[data-x]');
      if (x) { if (x.getAttribute('data-x') === 'programs') sys.launch('control', { page: 'programs' }); else sys.launch('explorer', { path: sys.F.P.downloads }); return; }
      const m = t.closest('[data-m]');
      if (m) { sys.ui.menu(cats().map(k => ({ label: k, radio: true, checked: k === cat, action: () => go(k) })), { anchor: m }); return; }
      if (t.closest('.sdl-dl')) { download(sel); return; }
      if (t.closest('.sdl-open')) { openApp(sel); return; }
      if (t.closest('.sdl-dir')) { sys.launch('explorer', { path: sys.F.P.downloads }); return; }
      if (t.closest('.ex-sx')) { sin.value = ''; kw = ''; paint(); sin.focus(); return; }
      const r = t.closest('.sdl-tr'); if (r) { sel = r.getAttribute('data-id'); detail(); }
    });
    body.addEventListener('dblclick', e => {
      const r = e.target.closest('.sdl-tr'); if (!r) return;
      const id = r.getAttribute('data-id');
      if (inst(id)) openApp(id); else download(id);
    });
    q('.ex-back').onclick = () => { if (!back.length) return; fwd.push(cat); go(back.pop(), true); };
    q('.ex-fwd').onclick = () => { if (!fwd.length) return; back.push(cat); go(fwd.pop(), true); };
    q('.ex-refresh').onclick = () => paint();
    sin.addEventListener('input', () => { kw = sin.value.trim().toLowerCase(); paint(); });
    sin.addEventListener('keydown', e => { if (e.key === 'Escape' && sin.value) { e.stopPropagation(); sin.value = ''; kw = ''; paint(); } });
    if (S) api.cleanup(S.on('change', ev => { if (!ev || ev.os === OSID) paint(); }));
    paint();
  }

  NS.defineApp({
    id: 'softdl', name: '软件下载', icon: 'setup', menu: '', exe: 'softdl', single: true, glass: true,
    keywords: '软件下载 下载 获取程序 安装程序 软件 应用 商店 store download',
    w: 860, h: 580, minW: 560, minH: 360, title: '软件下载', render
  });
})();
