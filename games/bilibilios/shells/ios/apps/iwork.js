/* ===========================================================
   iOS · Pages / Numbers / Keynote（共享办公引擎 OSSim.office，皮肤 iwork，手机布局）
   打开先是"文稿浏览器"（最近项目 / 浏览，"+"新建，轻点打开，长按：重新命名/复制/删除），
   点文件进编辑器，引擎的"完成"回到浏览器。"文件"应用里轻点这些文件也会用对应 App 打开：
   NS.officeAppOf(stat) → 'pages'|'numbers'|'keynote'|null；sys.openApp(id, { params: { path } })。
   老存档里的旧格式 iWork 示例（{type:'pages'|'numbers'|'keynote',…}）在打开时转换成引擎格式。
   （iPadOS 有一份同结构的副本：shells/ipados/apps/iwork.js，只有顶部 CFG 不同）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim, U = OSSim.u;
  const CFG = { shell: 'ios', mobile: true, docs: '/var/mobile/Documents', roots: [['/var/mobile/Documents', '我的 iPhone'], ['/var/mobile/iCloud', 'iCloud 云盘']], fnIcons: true };
  const NS = OSSim.ns[CFG.shell];
  const O = () => OSSim.office;
  const P = 'iw';
  const APPS = {
    pages: { kind: 'doc', name: 'Pages 文稿', short: 'Pages', ext: ['pages', 'docx'], newExt: 'pages' },
    numbers: { kind: 'sheet', name: 'Numbers 表格', short: 'Numbers', ext: ['numbers', 'xlsx'], newExt: 'numbers' },
    keynote: { kind: 'slides', name: 'Keynote 讲演', short: 'Keynote', ext: ['key', 'pptx'], newExt: 'key' }
  };
  const EXT_APP = { pages: 'pages', docx: 'pages', numbers: 'numbers', xlsx: 'numbers', key: 'keynote', pptx: 'keynote' };
  const extOf = n => { const i = String(n).lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  NS.officeAppOf = st => (st && !st.isDir && EXT_APP[extOf(st.name)]) || null;
  NS.officeFileIconURL = st => { const a = NS.officeAppOf(st); return a ? O().fileIconUrl(APPS[a].kind, 'iwork', 96) : ''; };

  /* 图标：引擎自绘 iwork 风格（iOS 的 customIcons 是函数，iPadOS 是字符串） */
  NS.customIcons = NS.customIcons || {};
  Object.keys(APPS).forEach(id => {
    if (CFG.fnIcons) NS.customIcons[id] = () => O().icon(APPS[id].kind, 'iwork', 180);
    else NS.customIcons[id] = O().icon(APPS[id].kind, 'iwork', 180);
  });

  /* 旧格式示例文件 → 引擎格式（就地改写，只做一次） */
  async function upgrade(fs, path, kind, appName) {
    let j; try { j = JSON.parse(fs.read(path)); } catch (e) { return; }
    if (!j || j.format === 'ossim-office' || !j.type) return;
    await O().ready(kind);
    const of = O(), esc = U.esc;
    let data;
    if (kind === 'doc') data = Object.assign(of.blank('doc'), { html: (j.title ? '<h1>' + esc(j.title) + '</h1>' : '') + (j.body || []).map(p => '<p>' + esc(p) + '</p>').join('') || '<p><br></p>' });
    else if (kind === 'sheet') {
      data = of.blank('sheet');
      const c = data.sheets[0].cells;
      (j.sheet || []).forEach((r, i) => r.forEach((v, k) => {
        if (v === '' || v == null) return;
        const n = Number(v), val = typeof v === 'string' && v.trim() !== '' && !isNaN(n) ? n : v;
        c[of.colName(k) + (i + 1)] = i === 0 ? { v: val, s: { b: true } } : { v: val };
      }));
      if (j.title) data.sheets[0].name = String(j.title).slice(0, 31);
    } else {
      data = of.blank('slides');
      const sl = (j.slides || []).map(s => {
        const x = of.newSlide('title', data.ratio), tx = x.items.filter(it => it.t === 'text');
        if (tx[0]) tx[0].html = esc(s.title || ''); if (tx[1]) tx[1].html = esc(s.sub || '');
        return x;
      });
      if (sl.length) data.slides = sl;
    }
    try { fs.write(path, of.serialize(kind, data, appName), { mime: 'application/x-ossim-office' }); } catch (e) { console.warn('[' + CFG.shell + '] 转换', e); }
  }
  NS.officeUpgrade = (fs, path) => { const a = NS.officeAppOf(fs.stat(path)); return a ? upgrade(fs, path, APPS[a].kind, APPS[a].short) : Promise.resolve(); };

  const dateText = t => {
    const d = new Date(t), now = new Date(), day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (t >= day) return '今天 ' + hm;
    if (t >= day - 864e5) return '昨天 ' + hm;
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  };

  function define(id) {
    const M = APPS[id];
    NS.defineApp({
      id, name: M.short, short: M.short, icon: id, category: '效率与财务', bg: '#f2f2f7',
      render(view, api) {
        const fs = api.fs;
        let tab = api.store.get('tab', 'recent'), query = '', app = null, curPath = null, lastParams = null, busy = false;
        view.innerHTML = '<div class="' + P + '-app ' + P + '-' + id + (CFG.mobile ? ' ' + P + '-phone' : ' ' + P + '-pad') + '">' +
          '<div class="' + P + '-br"><div class="' + P + '-nav"><div class="' + P + '-nav-r"><button class="' + P + '-new" data-a="new" aria-label="新建">' + NS.sf('plus', { size: 22, weight: 2.2 }) + '</button></div>' +
          '<h1></h1><label class="' + P + '-search">' + NS.sf('magnifyingglass', { size: 15, weight: 2.2 }) + '<input type="search" placeholder="搜索"></label></div>' +
          '<div class="' + P + '-list ios-scroll"></div>' +
          '<div class="' + P + '-tabs"><button data-tab="recent">' + NS.sf('clock', { size: 24 }) + '<span>最近项目</span></button><button data-tab="browse">' + NS.sf('folder', { size: 24 }) + '<span>浏览</span></button></div></div>' +
          '<div class="' + P + '-ed" hidden></div></div>';
        const root = view.firstChild, br = U.q('.' + P + '-br', root), list = U.q('.' + P + '-list', root), ed = U.q('.' + P + '-ed', root), h1 = U.q('h1', root);

        function files() {
          const out = [];
          CFG.roots.forEach(([dir, loc]) => {
            if (!fs.isDir(dir)) return;
            fs.walk(dir, st => { if (!st.isDir && M.ext.indexOf(extOf(st.name)) >= 0) out.push(Object.assign({ loc }, st)); });
          });
          return out.filter(s => !query || s.name.toLowerCase().indexOf(query) >= 0);
        }
        function card(st) {
          return '<button class="' + P + '-card" data-p="' + U.esc(st.path) + '"><div class="' + P + '-thumb"><img src="' + O().fileIconUrl(M.kind, 'iwork', 96) + '" alt="" draggable="false"></div>' +
            '<b>' + U.esc(st.name.replace(/\.[^.]+$/, '')) + '</b><span>' + U.esc(dateText(st.mtime)) + '</span></button>';
        }
        function paint() {
          if (!O()) { list.innerHTML = '<div class="' + P + '-empty">无法载入。</div>'; return; }
          h1.textContent = tab === 'recent' ? '最近项目' : '浏览';
          U.qa('.' + P + '-tabs button', root).forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
          const all = files();
          let html = '';
          if (tab === 'recent') {
            all.sort((a, b) => b.mtime - a.mtime);
            html = all.length ? '<div class="' + P + '-grid">' + all.map(card).join('') + '</div>' : '';
          } else {
            CFG.roots.forEach(([dir, loc]) => {
              const g = all.filter(s => s.loc === loc).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
              html += '<div class="' + P + '-sec">' + U.esc(loc) + '</div>' + (g.length ? '<div class="' + P + '-grid">' + g.map(card).join('') + '</div>' : '<div class="' + P + '-none">没有' + U.esc(M.short) + '文稿</div>');
            });
          }
          if (!all.length && tab === 'recent') html = '<div class="' + P + '-empty"><img src="' + O().iconUrl(M.kind, 'iwork', 120) + '" alt=""><b>' + (query ? '无结果' : '还没有文稿') + '</b><span>' + (query ? '' : '轻点右上角的"+"新建' + U.esc(M.name) + '。') + '</span></div>';
          list.innerHTML = html;
        }

        async function openDoc(path) {
          if (busy) return;
          busy = true;
          try {
            if (app) { if (curPath === path) return; if (!(await app.close())) return; }
            await O().ready(M.kind);
            if (path) await upgrade(fs, path, M.kind, M.short);
            else {   // 新建：像真 iOS 一样立刻在"我的 iPhone"里建好文件
              if (!fs.isDir(CFG.docs)) fs.mkdir(CFG.docs, { parents: true });
              path = CFG.docs + '/' + fs.uniqueName(CFG.docs, '未命名', '.' + M.newExt);
              fs.write(path, O().newContent(M.kind, M.short), { mime: 'application/x-ossim-office' });
            }
            curPath = path;
            ed.hidden = false; br.hidden = true; ed.innerHTML = '';
            let host = ed;
            if (!CFG.mobile) {   // iPad：编辑器上方的返回栏（桌面布局的引擎没有"完成"按钮）
              ed.innerHTML = '<div class="' + P + '-edbar"><button data-a="back">' + NS.sf('chevron-left', { size: 18, weight: 2.4 }) + '<span>文稿</span></button><b></b></div><div class="' + P + '-edhost"></div>';
              host = U.q('.' + P + '-edhost', ed);
              U.q('[data-a="back"]', ed).onclick = () => { if (app) app.close(); };
            }
            app = await O().mount(host, {
              kind: M.kind, skin: 'iwork', mobile: CFG.mobile, dark: api.isDark(), appName: M.short, fs, path, dir: CFG.docs,
              onClose: closeDoc, onSaved: () => {}, onTitle: t => { const b = U.q('.' + P + '-edbar b', ed); if (b) b.textContent = t; }
            });
          } catch (e) { console.error('[' + CFG.shell + '] ' + M.short, e); api.toast && api.toast('无法打开文稿'); closeDoc(); }
          finally { busy = false; }
        }
        function closeDoc() {
          if (app) { try { app.destroy(); } catch (e) { /* 忽略 */ } }
          app = null; curPath = null; ed.innerHTML = ''; ed.hidden = true; br.hidden = false; paint();
        }

        /* 长按：操作菜单 */
        function actions(path, anchor) {
          const st = fs.stat(path); if (!st) return;
          const acts = [
            ['重新命名', 'pencil', () => rename(st)],
            ['复制', 'plus.square.on.square', () => { const dir = fs.dirname(path), ext = '.' + extOf(st.name); fs.cp(path, dir + '/' + fs.uniqueName(dir, st.name.replace(/\.[^.]+$/, '') + ' 副本', ext)); paint(); }],
            ['删除', 'trash', () => { fs.rm(path); paint(); api.toast && api.toast('已删除"' + st.name + '"'); }, true]
          ];
          if (api.sheet) api.sheet({ title: st.name, items: acts.map(([t, , f, d]) => ({ text: t, style: d ? 'destructive' : undefined, onTap: f })).concat([{ text: '取消', style: 'cancel' }]) });
          else if (api.menu) api.menu(anchor, acts.map(([t, i, f, d]) => ({ title: t, icon: i, onTap: f, danger: !!d })));
        }
        function rename(st) {
          const ext = '.' + extOf(st.name);
          api.alert({ title: '重新命名', input: { value: st.name.replace(/\.[^.]+$/, ''), placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '完成', bold: true, onTap: v => {
            v = String(v == null ? '' : v).trim().replace(/[\/]/g, '-'); if (!v) return;
            const np = fs.dirname(st.path) + '/' + v + ext; if (np === st.path) return;
            if (fs.exists(np)) { api.alert({ title: '名称"' + v + ext + '"已被使用。', message: '请选取一个不同的名称。' }); return; }
            fs.mv(st.path, np); paint();
          } }] });
        }

        let lp = null, lpFired = false;
        api.listen(list, 'pointerdown', e => {
          const c = e.target.closest('.' + P + '-card'); if (!c) return;
          lpFired = false; clearTimeout(lp);
          lp = setTimeout(() => { lpFired = true; c.classList.add('lp'); setTimeout(() => c.classList.remove('lp'), 250); actions(c.dataset.p, c); }, 520);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => api.listen(list, t, () => clearTimeout(lp)));
        api.listen(list, 'contextmenu', e => { const c = e.target.closest('.' + P + '-card'); if (!c) return; e.preventDefault(); if (!lpFired) { clearTimeout(lp); lpFired = true; actions(c.dataset.p, c); } });
        api.listen(list, 'click', e => {
          const c = e.target.closest('.' + P + '-card'); if (!c) return;
          if (lpFired) { lpFired = false; return; }
          openDoc(c.dataset.p);
        });
        api.listen(root, 'click', e => {
          const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; api.store.set('tab', tab); paint(); return; }
          if (e.target.closest('[data-a="new"]')) openDoc(null);
        });
        api.listen(U.q('input', root), 'input', e => { query = e.target.value.trim().toLowerCase(); paint(); });
        const off = fs.on ? fs.on('change', () => { if (!app) paint(); }) : null;
        api.on('theme', d => { if (app) app.el.classList.toggle('ofx-dark', !!d); });
        paint();
        return {
          onShow(p) {
            if (p && p.path && p !== lastParams) { lastParams = p; if (fs.isFile(p.path)) openDoc(p.path); }
            else if (!app) paint();
          },
          onTerminate() { if (off) off(); if (app) { try { app.destroy(); } catch (e) { /* 忽略 */ } app = null; } }
        };
      }
    });
  }
  Object.keys(APPS).forEach(define);
})();
