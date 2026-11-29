/* Win11 · 设置：导航 + 页面渲染（页面数据见 settings-pages.js），所有控件直接读写 sys.prefs() */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;
  const ALIAS = { control: 'system', hyperv: 'system', apps: 'apps', display: 'display', personalize: 'personalize', taskbar: 'taskbar', accounts: 'accounts', time: 'time', access: 'access', about: 'about', system: 'system', sound: 'sound' };

  NS.defineApp({
    id: 'settings', name: '设置', icon: 'settings', w: 1000, h: 660, minW: 640, minH: 420, single: true, ctb: true, py: 'S', keywords: 'settings 设置 个性化 控制面板',
    reuse(win, a) { win.api && win.api.goto && win.api.goto(a.page || 'system'); },
    render(body, api) {
      const sys = api.sys, P = NS.SPAGES, pr = () => sys.prefs();
      let page = ALIAS[api.args.page] || api.args.page || 'system', hist = [], query = '';
      const navIds = Object.keys(P).filter(k => P[k].group === 'nav');
      body.innerHTML = '<div class="st"><div class="st-nav"><div class="st-me" data-wm-drag>' + NS.icon('avatar', 48) + '<div><b>' + esc(sys.userName()) + '</b><span>本地帐户</span></div></div><div class="st-sr">' + NS.gl('search', 14) + '<input placeholder="查找设置"></div><div class="st-nl"></div></div>' +
        '<div class="st-main"><div class="st-top" data-wm-drag><button class="w11-ib" data-b="back" data-tip="返回">' + NS.gl('back', 16) + '</button></div><div class="st-h"></div><div class="st-c"></div></div></div>';
      const q = s => body.querySelector(s), box = q('.st-c');
      const parentOf = id => { if (P[id].group === 'nav') return id; const t = P[id].title.split(' > ')[0]; return navIds.find(k => P[k].title === t) || 'system'; };
      function go(id, noHist) { if (!P[id]) id = 'system'; if (!noHist && id !== page) hist.push(page); page = id; query = ''; q('.st-sr input').value = ''; draw(); }
      api.goto = id => go(ALIAS[id] || id);
      function drawNav() { const cur = parentOf(page); q('.st-nl').innerHTML = navIds.map(k => '<div class="sn' + (k === cur ? ' on' : '') + '" data-p="' + k + '">' + (NS.navIcon ? NS.navIcon(P[k].icon, 18) : NS.gl(P[k].icon, 18)) + '<span>' + P[k].title + '</span></div>').join(''); }
      function ctlHtml(r, i) {
        const p = pr();
        if (r.type === 'toggle') return '<label class="w11-toggle"><span>' + (p[r.k] ? '开' : '关') + '</span><input type="checkbox" data-i="' + i + '"' + (p[r.k] ? ' checked' : '') + '><i></i></label>';
        if (r.type === 'select') { const cur = r.opts.findIndex(o => String(o[0]) === String(p[r.k])); return '<select class="w11-select" data-i="' + i + '">' + r.opts.map((o, j) => '<option value="' + j + '"' + (j === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>'; }
        if (r.type === 'range') return '<input type="range" class="w11-range" style="width:220px" data-i="' + i + '" min="' + r.min + '" max="' + r.max + '" value="' + p[r.k] + '"><b class="rv">' + p[r.k] + '</b>';
        if (r.type === 'button') return '<button class="w11-btn" data-i="' + i + '">' + esc(r.label) + '</button>';
        if (r.type === 'info') return '<span class="st-v">' + esc((typeof r.v === 'function' ? r.v() : r.v) || '') + '</span>';
        return '';
      }
      function rowsHtml(rows, base) {
        const out = [];
        rows.forEach((r, i) => {
          const id = base + i;
          if (r.type === 'card') return;
          if (r.type === 'sec') out.push('<div class="st-sec">' + esc(r.t) + '</div>');
          else if (r.type === 'cond') { if (r.when(pr())) out.push(rowsHtml(r.rows, id * 10 + 100).join('')); }
          else if (r.type === 'custom' || r.type === 'wall' || r.type === 'accent' || r.type === 'lockwall' || r.type === 'apps') out.push('<div class="st-cx" data-cx="' + id + '"></div>');
          else out.push('<div class="st-row" data-r="' + id + '">' + (r.ic ? '<span class="ri">' + NS.gl(r.ic, 20) + '</span>' : '') + '<div class="rt"><b>' + esc(r.t) + '</b>' + (r.d ? '<span>' + esc(r.d) + '</span>' : '') + '</div><div class="rc">' + ctlHtml(r, id) + '</div></div>');
        });
        return out;
      }
      const flat = () => { const m = {}; (function walk(rows, base) { rows.forEach((r, i) => { const id = base + i; m[id] = r; if (r.type === 'cond') walk(r.rows, id * 10 + 100); }); })(P[page].rows, 0); return m; };
      function draw() {
        drawNav(); const pg = P[page];
        q('.st-h').innerHTML = pg.title.split(' > ').map((t, i, a) => i < a.length - 1 ? '<span class="bc">' + t + '</span><i>' + NS.gl('chev-r', 12) + '</i>' : '<b>' + t + '</b>').join('');
        q('[data-b=back]').disabled = !hist.length;
        if (query) return drawSearch();
        box.innerHTML = rowsHtml(pg.rows, 0).join('');
        const m = flat();
        box.querySelectorAll('[data-cx]').forEach(el => custom(el, m[+el.dataset.cx]));
      }
      function drawSearch() {
        const res = []; Object.keys(P).forEach(id => { P[id].rows.forEach(r => { const t = (r.t || '') + ' ' + (r.d || ''); if (r.t && t.toLowerCase().indexOf(query.toLowerCase()) >= 0 || (P[id].title.toLowerCase().indexOf(query.toLowerCase()) >= 0 && r === P[id].rows[0] && r.t)) res.push([id, r]); }); });
        box.innerHTML = res.length ? res.map(x => '<div class="st-row link" data-go="' + x[0] + '"><span class="ri">' + NS.gl(P[x[0]].icon, 20) + '</span><div class="rt"><b>' + esc(x[1].t) + '</b><span>' + esc(P[x[0]].title) + '</span></div></div>').join('') : '<div class="st-none">找不到“' + esc(query) + '”的相关设置</div>';
      }
      function custom(el, r) {
        const re = () => draw();
        if (r.type === 'custom') return r.render(el, sys, api, re);
        if (r.type === 'wall' || r.type === 'lockwall') {
          const key = r.type === 'wall' ? 'wall' : 'lockWall', cur = pr()[key];
          el.innerHTML = '<div class="st-wg">' + NS.walls.list.map(w => '<div class="wt' + (cur === w.id ? ' on' : '') + '" data-w="' + w.id + '" data-tip="' + esc(w.name) + '"></div>').join('') + '</div><div class="st-wb"><button class="w11-btn" data-pick>浏览照片</button></div>';
          NS.walls.list.forEach(w => NS.walls.url(w.id, 200, 120).then(u => { const t = el.querySelector('[data-w="' + w.id + '"]'); if (t) t.style.backgroundImage = 'url("' + u + '")'; }));
          el.onclick = async e => {
            const t = e.target.closest('[data-w]'); if (t) { sys.setPref({ [key]: t.dataset.w }); return re(); }
            if (e.target.closest('[data-pick]')) { const p = await api.fileDialog({ mode: 'open', title: '打开', dir: sys.F.P.pics, filters: [{ name: '图片文件', ext: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'] }] }); if (p) { sys.setPref({ [key]: p }); re(); } }
          };
        } else if (r.type === 'accent') {
          const cur = pr().accent.toLowerCase();
          el.innerHTML = '<div class="st-row"><div class="rt"><b>主题色</b></div></div><div class="st-ac">' + NS.ACCENTS.map(c => '<button class="ac' + (c === cur ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div><div class="st-row"><div class="rt"><b>自定义颜色</b></div><div class="rc"><input type="color" value="' + cur + '"></div></div>';
          el.onclick = e => { const c = e.target.closest('[data-c]'); if (c) { sys.setPref({ accent: c.dataset.c, accentAuto: false }); re(); } };
          el.querySelector('input[type=color]').onchange = e => { sys.setPref({ accent: e.target.value, accentAuto: false }); re(); };
        } else if (r.type === 'apps') {
          const all = NS.allApps(sys);
          el.innerHTML = all.map(d => '<div class="st-row">' + '<span class="ri">' + NS.defIcon(d, 28) + '</span><div class="rt"><b>' + esc(d.name) + '</b><span>' + (d.storeId ? 'Microsoft Store 应用' : '系统应用') + '</span></div><div class="rc">' + (d.storeId ? '<button class="w11-btn" data-u="' + d.storeId + '">卸载</button>' : '<button class="w11-btn" data-o="' + d.id + '">打开</button>') + '</div></div>').join('');
          el.onclick = async e => {
            const u = e.target.closest('[data-u]'), o = e.target.closest('[data-o]');
            if (o) sys.launch(o.dataset.o, {});
            if (u) { const r2 = await api.msgbox({ title: '卸载', icon: 'question', inst: '确定要卸载此应用吗？', buttons: ['卸载', '取消'] }); if (r2 === '卸载') { OSSim.storeApps.uninstall('win11', u.dataset.u); re(); } }
          };
        }
      }
      body.addEventListener('click', e => {
        const sn = e.target.closest('.sn'), g = e.target.closest('[data-go]'), b = e.target.closest('[data-b=back]'), btn = e.target.closest('.st-row button[data-i]');
        if (sn) go(sn.dataset.p); else if (g) go(g.dataset.go); else if (b) { const p = hist.pop(); if (p) go(p, true); }
        else if (btn) { const r = flat()[+btn.dataset.i]; if (r && r.fn) r.fn(sys, api, id => go(id || page, !id)); }
      });
      body.addEventListener('change', e => {
        const i = e.target.dataset.i; if (i == null) return; const r = flat()[+i]; if (!r || !r.k) return;
        const t = e.target;
        if (r.type === 'toggle') sys.setPref({ [r.k]: t.checked }); else if (r.type === 'select') sys.setPref({ [r.k]: r.opts[+t.value][0] });
        if (r.type !== 'range') draw();
      });
      body.addEventListener('input', e => {
        const i = e.target.dataset.i; if (i == null || e.target.type !== 'range') return; const r = flat()[+i];
        sys.setPref({ [r.k]: +e.target.value }, { live: true }); e.target.nextElementSibling.textContent = e.target.value;
      });
      q('.st-sr input').oninput = e => { query = e.target.value.trim(); draw(); };
      api.sub('prefs', c => { if (c.indexOf('wall') >= 0 || c.indexOf('accent') >= 0) { /* 保持滚动位置 */ const y = box.scrollTop; draw(); box.scrollTop = y; } });
      draw();
    }
  });
})();
