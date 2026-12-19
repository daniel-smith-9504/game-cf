/* iPadOS · Safari 浏览器：多标签、书签/阅读列表/历史、查找、标签概览、隐私浏览；网页只有哔哩哔哩（真实网页） */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const HOME = 'about:start';   // 起始页（隐私浏览标签页从这里开始；地址栏清空回车也回到这里）
  /* 网络策略（shared/web/bilibili.js）：哔哩哔哩 = 真实网页（iframe）；启动/新标签页 = 哔哩哔哩；其它任何网址 → "无法打开页面" */
  const BH = 'https://www.bilibili.com/';
  const bili = () => OSSim.web && OSSim.web.bilibili;
  const biliReady = () => bili() ? Promise.resolve(bili()) : OSSim.u.loadScript(OSSim.url('shared/web/bilibili.js')).then(bili, e => { console.error(e); return null; });
  const isBili = u => { const B = bili(); return !!(B && B.match(u)); };
  const accentOf = u => isBili(u) ? '#fb7299' : '#8e8e93';
  const hostOf = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return u; } };
  const sfi = (n, s, w) => NS.sf(n, { size: s || 22, weight: w || 1.9 });

  NS.defineApp({
    id: 'safari', name: 'Safari 浏览器', category: '网络', statusBar: 'auto', bg: '#fff',
    render(view, api) {
      const ST = api.store, ui = api.ui, sys = api.sys;
      const D = {
        bm: ST.get('bm', [{ id: 'b0', t: '哔哩哔哩', u: BH, f: '收藏夹' }]),
        folders: ST.get('folders', ['收藏夹']),
        rl: ST.get('rl', []),
        hist: ST.get('hist', []),
        blocked: ST.get('blocked', 126), zoom: ST.get('zoom', 100)
      };
      let tabs = ST.get('tabs', null) || [mk(false)], cur = ST.get('cur', null), group = false, stop = null, lastParams = null;
      if (!tabs.length) tabs = [mk(false)];
      /* 旧存档清理（只做一次，等 bilibili.js 加载后）：标签页、书签、阅读列表、历史里只留哔哩哔哩；书签"收藏夹"第一个是哔哩哔哩 */
      function migrate() {
        if (ST.get('webv', 0) >= 2) return;
        tabs.forEach(t => { const h = t.hist.filter(e => e && isBili(e.u)); if (h.length !== t.hist.length || (!t.priv && t.hist[t.idx] && t.hist[t.idx].u === HOME)) { t.hist = h.length ? h : [{ u: BH, t: '哔哩哔哩' }]; t.idx = t.hist.length - 1; } });
        D.bm = D.bm.filter(b => isBili(b.u)); if (!D.bm.some(b => b.u === BH)) D.bm.unshift({ id: 'b0', t: '哔哩哔哩', u: BH, f: '收藏夹' });
        D.folders = D.folders.filter(f => f === '收藏夹' || D.bm.some(b => b.f === f)); if (D.folders.indexOf('收藏夹') < 0) D.folders.unshift('收藏夹');
        D.rl = D.rl.filter(r => isBili(r.u)); D.hist = D.hist.filter(r => isBili(r.u));
        ST.set('webv', 2); flush();
      }
      tabs.forEach(t => { t.loading = 0; });
      if (!tabs.find(t => t.id === cur)) cur = tabs[0].id;
      function mk(priv) { return { id: U.uid('t'), priv: !!priv, hist: [priv ? { u: HOME, t: '起始页' } : { u: BH, t: '哔哩哔哩' }], idx: 0, sy: 0 }; }   // 隐私标签页仍从起始页（隐私说明）开始
      const tab = () => tabs.find(t => t.id === cur);
      const entry = t => t.hist[t.idx];
      let sv = 0;
      const save = () => { clearTimeout(sv); sv = setTimeout(flush, 200); };
      function flush() {
        ['bm', 'folders', 'rl', 'hist', 'blocked', 'zoom'].forEach(k => ST.set(k, D[k]));
        ST.set('tabs', tabs.filter(t => !t.priv).map(t => ({ id: t.id, priv: false, hist: t.hist.slice(-30), idx: Math.min(t.idx, t.hist.slice(-30).length - 1), sy: 0 })));
        ST.set('cur', tab() && !tab().priv ? cur : null);
      }
      api.cleanup(flush);

      view.innerHTML = '<div class="sf"><div class="sf-top"><div class="sf-bar"><button class="sf-b" data-a="side" title="边栏">' + sfi('book') + '</button><button class="sf-b" data-a="back" title="后退">' + sfi('chevron-left', 22, 2.4) + '</button><button class="sf-b sf-fwd" data-a="fwd" title="前进">' + sfi('chevron-right', 22, 2.4) + '</button>' +
        '<div class="sf-addr"><button class="sf-aa" data-a="aa">aA</button><span class="sf-lock"></span><input class="sf-in" spellcheck="false" placeholder="在哔哩哔哩中搜索，或输入网站名称"><button class="sf-rl" data-a="reload" title="刷新"></button></div>' +
        '<button class="sf-b" data-a="share" title="分享">' + sfi('share') + '</button><button class="sf-b" data-a="newtab" title="新建标签页">' + sfi('plus') + '</button><button class="sf-b" data-a="tabs" title="标签页概览">' + sfi('square-on-square') + '</button></div>' +
        '<div class="sf-strip"></div><div class="sf-prog"><i></i></div></div><div class="sf-view pd-scroll"><div class="sf-page"></div></div><div class="sf-find"></div><div class="sf-side"></div><div class="sf-ov"></div></div>';
      const $ = s => U.q(s, view), root = $('.sf'), inp = $('.sf-in'), strip = $('.sf-strip'), vw = $('.sf-view'), pg = $('.sf-page'), prog = $('.sf-prog i'), findEl = $('.sf-find'), sideEl = $('.sf-side'), ovEl = $('.sf-ov'), rlb = $('.sf-rl');
      const ro = new ResizeObserver(() => { root.classList.toggle('compact', root.clientWidth < 700); root.classList.toggle('tiny', root.clientWidth < 480); });
      ro.observe(root); api.cleanup(() => ro.disconnect());

      /* ---------- 导航 ---------- */
      /* 地址栏输入 → 地址：空 = 起始页；B 站 → 真实 B 站；不像网址 → 哔哩哔哩搜索；其它网址原样（打开时显示错误页） */
      function normalize(s) {
        s = String(s || '').trim();
        if (!s || s === HOME) return HOME;
        const B = bili();
        return B ? B.fromInput(s) || B.address(s) : s;
      }
      const searchURL = q => bili() ? bili().search(q) : HOME;
      function go(s, o) {
        o = o || {};
        const t = o.tab || tab(), u = normalize(s);
        if (o.replace) t.hist[t.idx] = { u, t: u }; else { t.hist.splice(t.idx + 1); t.hist.push({ u, t: u }); t.idx = t.hist.length - 1; }
        load(t);
      }
      function load(t, reload) {
        if (stop) { stop(); stop = null; }
        const e = entry(t);
        t.loading = 1; paintBar();
        if (t.id === cur) { prog.style.transition = 'none'; prog.style.width = '8%'; requestAnimationFrame(() => { prog.style.transition = 'width .35s'; prog.style.width = '70%'; }); }
        const tm = setTimeout(() => { stop = null; finish(t); }, e.u === HOME ? 30 : 260);
        stop = () => { clearTimeout(tm); t.loading = 0; paintBar(); };
        if (t.id === cur) { renderBlank(); }
        paintBar();
      }
      function finish(t) {
        if (!bili()) { biliReady().then(() => finish(t)); return; }
        t.loading = 0;
        const e = entry(t), r = resolve(e.u);
        e.t = r.title;
        if (!t.priv && e.u !== HOME && r.ok) { D.hist.unshift({ u: e.u, t: r.title, ts: Date.now() }); D.hist.length = Math.min(D.hist.length, 500); D.blocked += 1 + (NS.hash(e.u) % 4); }
        save();
        if (t.id === cur) { if (!r.bili) progress(false); draw(); }   // 真实网页的进度由 iframe 接着报
        paintBar();
      }
      /* 地址栏下的进度条 */
      function progress(on) {
        if (on) { prog.style.transition = 'none'; prog.style.width = '8%'; requestAnimationFrame(() => { prog.style.transition = 'width 3s cubic-bezier(.1,.7,.3,1)'; prog.style.width = '75%'; }); }
        else { prog.style.transition = 'width .25s'; prog.style.width = '100%'; setTimeout(() => { if (!tab().loading) prog.style.width = '0'; }, 280); }
      }
      function resolve(u) {
        if (u === HOME) return { title: '起始页', ok: true, start: true };
        if (isBili(u)) return { title: bili().title(u), ok: true, bili: true };
        return err(u);
      }
      const err = u => ({ title: '无法打开页面', ok: false, html: '<div class="sf-err"><i style="display:flex;justify-content:center">' + sfi('exclamation-circle-fill', 64, 1.4) + '</i><h2>无法打开页面</h2><p>Safari 无法打开页面，因为“' + esc(hostOf(u)) + '”的服务器无法找到。iPad 未接入互联网，目前只能访问哔哩哔哩。</p><button data-u="' + BH + '">打开哔哩哔哩</button> <button data-act="retry">重试</button></div>' });
      function renderBlank() { pg.innerHTML = ''; }

      /* ---------- 绘制页面 ---------- */
      function draw(keepY) {
        if (!bili()) { biliReady().then(() => draw(keepY)); return; }
        if (pg.__bili) pg.__bili.destroy();
        const t = tab(), y = keepY ? vw.scrollTop : 0;
        const e = entry(t), r = resolve(e.u);
        root.classList.toggle('priv', t.priv);
        pg.style.zoom = D.zoom === 100 ? '' : D.zoom / 100;
        pg.className = 'sf-page' + (r.start ? ' is-start' : '');
        pg.innerHTML = r.start ? startHTML(t) : (r.html || '');
        /* 哔哩哔哩是真实网页：地址栏进度条和刷新/停止按钮跟着 iframe 的加载走 */
        if (r.bili) bili().render(pg, e.u, { spin: 'spokes', onLoading: v => { if (tab() !== t || entry(t) !== e) return; t.loading = v ? 1 : 0; progress(v); paintBar(); } });
        pg.dataset.dark = '';
        vw.scrollTop = y;
        paintBar(); closeFind();
      }
      function startHTML(t) {
        const favs = D.bm.filter(b => b.f === '收藏夹');
        const col = h => 'hsl(' + (NS.hash(h) % 360) + ',55%,52%)';
        const pv = '<div class="sf-card sf-priv"><h3>隐私报告</h3><div class="sf-pv"><div>' + sfi('eye-slash', 26) + '</div><p>过去 7 天内，Safari 已阻止 <b>' + D.blocked + '</b> 个跟踪器对你的画像，并隐藏了你的 IP 地址。</p></div></div>';
        return '<div class="sf-start">' + (t.priv ? '<div class="sf-pvmode"><h2>已开启隐私浏览</h2><p>Safari 不会记住你在隐私浏览时访问的页面、搜索记录和自动填充信息，关闭标签页后相关数据将被清除。</p></div>' :
          '<h3>个人收藏</h3><div class="sf-favs">' + favs.map(b => '<button class="sf-fav" data-u="' + esc(b.u) + '"><i style="background:' + (isBili(b.u) ? '#fb7299' : col(hostOf(b.u))) + '">' + esc(b.u === BH ? 'b' : b.t.slice(0, 1)) + '</i><span>' + esc(b.t) + '</span></button>').join('') + '</div>' + pv +
          (D.rl.length ? '<div class="sf-card"><h3>阅读列表</h3>' + D.rl.slice(0, 4).map(r => '<button class="sf-rlr" data-u="' + esc(r.u) + '"><i style="background:' + accentOf(r.u) + '"></i><div><b>' + esc(r.t) + '</b><small>' + esc(hostOf(r.u)) + '</small></div></button>').join('') + '</div>' : '') +
          (D.hist.length ? '<div class="sf-card"><h3>最近访问</h3>' + D.hist.slice(0, 4).map(r => '<button class="sf-rlr" data-u="' + esc(r.u) + '"><i style="background:' + accentOf(r.u) + '"></i><div><b>' + esc(r.t) + '</b><small>' + esc(hostOf(r.u)) + '</small></div></button>').join('') + '</div>' : '')) + '</div>';
      }
      function paintBar() {
        const t = tab(), e = entry(t);
        const kw = (/[?&]keyword=([^&#]*)/.exec(e.u) || [])[1];
        let shown = e.u;
        try { const x = new URL(e.u); shown = x.host.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname : ''); } catch (er) {}
        if (document.activeElement !== inp) inp.value = e.u === HOME ? '' : kw != null && isBili(e.u) ? (() => { try { return decodeURIComponent(kw); } catch (er) { return kw; } })() : shown;
        root.querySelector('.sf-lock').innerHTML = e.u === HOME || (kw != null && isBili(e.u)) ? sfi('magnifyingglass', 13, 2.2) : isBili(e.u) ? sfi('lock-fill', 13, 1.5) : '';
        rlb.innerHTML = t.loading ? sfi('xmark', 15, 2.4) : (e.u === HOME ? '' : sfi('arrow-clockwise', 16, 2.2));
        rlb.dataset.a = t.loading ? 'stop' : 'reload';
        $('[data-a=back]').disabled = t.idx <= 0; $('[data-a=fwd]').disabled = t.idx >= t.hist.length - 1;
        const vis = tabs.filter(x => x.priv === t.priv);
        strip.innerHTML = vis.map(x => '<div class="sf-tab' + (x.id === cur ? ' on' : '') + '" data-id="' + x.id + '"><i class="sf-fv" style="background:' + (entry(x).u === HOME ? '#8e8e93' : accentOf(entry(x).u)) + '"></i><span>' + esc(entry(x).u === HOME ? '起始页' : entry(x).t) + '</span><button data-close="' + x.id + '">' + sfi('xmark', 12, 2.6) + '</button></div>').join('') + '<button class="sf-newtab" data-a="newtab">' + sfi('plus', 16, 2.4) + '</button>';
        root.dataset.n = tabs.length;
      }
      const bookmarked = u => D.bm.find(b => b.u === u);
      /* ---------- 页面内事件（起始页、错误页） ---------- */
      pg.addEventListener('click', ev => {
        const fv = ev.target.closest('[data-u]'); if (fv) { go(fv.dataset.u); return; }
        const el = ev.target.closest('[data-act]'); if (el && el.dataset.act === 'retry') load(tab(), true);
      });

      /* ---------- 标签 ---------- */
      function newTabAt(u, priv) {
        const t = mk(priv === undefined ? tab().priv : priv); tabs.push(t); cur = t.id; if (u) { t.hist = [{ u: HOME, t: '' }]; go(u, { tab: t }); } else draw();
        save(); if (!u && entry(t).u === HOME) inp.focus();
      }
      function closeTab(id) {
        const i = tabs.findIndex(t => t.id === id), t = tabs[i]; if (!t) return;
        tabs.splice(i, 1);
        if (!tabs.some(x => x.priv === t.priv) && !t.priv) tabs.push(mk(false));
        if (cur === id) { const same = tabs.filter(x => x.priv === t.priv); cur = (same[Math.min(i, same.length - 1)] || tabs[0]).id; }
        if (!tabs.length) { tabs.push(mk(false)); cur = tabs[0].id; }
        draw(); save(); if (ovEl.classList.contains('on')) paintOv();
      }
      strip.addEventListener('click', ev => {
        const c = ev.target.closest('[data-close]'); if (c) { closeTab(c.dataset.close); return; }
        const t = ev.target.closest('.sf-tab'); if (t) { cur = t.dataset.id; draw(); save(); }
      });

      /* ---------- 工具栏 ---------- */
      inp.addEventListener('focus', () => { inp.select(); root.classList.add('typing'); });
      inp.addEventListener('blur', () => { root.classList.remove('typing'); paintBar(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const v = inp.value; inp.blur(); go(v); } else if (e.key === 'Escape') inp.blur(); });
      const act = {
        side() { toggleSide(); },
        back() { const t = tab(); if (t.idx > 0) { t.idx--; load(t); } },
        fwd() { const t = tab(); if (t.idx < t.hist.length - 1) { t.idx++; load(t); } },
        reload() { load(tab(), true); },
        stop() { if (stop) stop(); draw(); },
        newtab() { newTabAt(null); },
        tabs() { openOv(); },
        share(el) { shareMenu(el); },
        aa(el) {
          ui.menu(el, [{ title: '放大文字 (' + D.zoom + '%)', icon: 'textformat', onTap: () => { D.zoom = Math.min(200, D.zoom + 10); draw(true); save(); } }, { title: '缩小文字', icon: 'textformat', onTap: () => { D.zoom = Math.max(50, D.zoom - 10); draw(true); save(); } }, { title: '实际大小', disabled: D.zoom === 100, onTap: () => { D.zoom = 100; draw(true); save(); } }, '-',
            { title: '在页面中查找', icon: 'magnifyingglass', onTap: openFind }, { title: '刷新', icon: 'arrow-clockwise', onTap: () => load(tab(), true) },
            { title: '隐私报告', icon: 'eye-slash', onTap: () => api.alert({ title: '隐私报告', message: '过去 7 天内，Safari 已阻止 ' + D.blocked + ' 个跟踪器，并保护了你的隐私。', buttons: [{ text: '好' }] }) }]);
        }
      };
      view.addEventListener('click', ev => { const b = ev.target.closest('.sf-top [data-a]'); if (b && act[b.dataset.a]) { ev.stopPropagation(); act[b.dataset.a](b); } });
      function shareMenu(el) {
        const e = entry(tab()), real = e.u !== HOME, bk = bookmarked(e.u), inRl = D.rl.find(r => r.u === e.u);
        ui.menu(el, [
          { title: '拷贝链接', icon: 'link', disabled: !real, onTap: () => { try { navigator.clipboard.writeText(e.u); } catch (x) {} api.toast('链接已拷贝', { icon: 'link' }); } },
          { title: bk ? '删除书签' : '添加书签', icon: 'book', disabled: !real, onTap: () => { if (bk) { D.bm = D.bm.filter(b => b !== bk); api.toast('已删除书签'); } else addBm(e); save(); } },
          { title: inRl ? '已在阅读列表' : '添加到阅读列表', icon: 'list-bullet', disabled: !real || !!inRl, onTap: () => { D.rl.unshift({ u: e.u, t: e.t, read: 0, ts: Date.now() }); api.toast('已添加到阅读列表', { icon: 'checkmark-circle-fill' }); save(); } },
          { title: '添加到收藏夹', icon: 'star', disabled: !real, onTap: () => { if (!bk) addBm(e); else bk.f = '收藏夹'; api.toast('已添加到收藏夹', { icon: 'star-fill' }); save(); } }, '-',
          { title: '在页面中查找', icon: 'magnifyingglass', onTap: openFind }, { title: '在新标签页中打开', icon: 'plus', disabled: !real, onTap: () => newTabAt(e.u) }]);
      }
      function addBm(e) { api.alert({ title: '添加书签', message: '为这个页面命名', input: { value: e.t }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => { D.bm.push({ id: U.uid('b'), t: (typeof v === 'string' && v.trim()) || e.t, u: e.u, f: '收藏夹' }); api.toast('已添加书签', { icon: 'book' }); save(); } }] }); }
      /* ---------- 页内查找 ---------- */
      let hits = [], hi = 0;
      function clearMarks() { U.qa('mark.sf-hit', pg).forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); }); hits = []; }
      function openFind() {
        findEl.classList.add('on');
        findEl.innerHTML = '<div class="sf-fbar"><div class="sf-fin">' + sfi('magnifyingglass', 15, 2.2) + '<input placeholder="在页面中查找"></div><span class="sf-fc"></span><button data-f="prev">' + sfi('chevron-up', 20, 2.4) + '</button><button data-f="next">' + sfi('chevron-down', 20, 2.4) + '</button><button data-f="done" class="txt">完成</button></div>';
        const fi = U.q('input', findEl); fi.focus();
        fi.addEventListener('input', () => runFind(fi.value));
        fi.addEventListener('keydown', e => { if (e.key === 'Enter') stepFind(e.shiftKey ? -1 : 1); });
        findEl.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; if (b.dataset.f === 'done') closeFind(); else stepFind(b.dataset.f === 'next' ? 1 : -1); };
      }
      function closeFind() { findEl.classList.remove('on'); findEl.innerHTML = ''; clearMarks(); }
      function runFind(q) {
        clearMarks();
        if (q) {
          const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT), nodes = [];
          let n; while ((n = w.nextNode())) if (n.nodeValue.toLowerCase().indexOf(q.toLowerCase()) >= 0 && !/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)) nodes.push(n);
          nodes.forEach(n => {
            const s = n.nodeValue, low = s.toLowerCase(), ql = q.toLowerCase(), frag = document.createDocumentFragment(); let i = 0, j;
            while ((j = low.indexOf(ql, i)) >= 0) { frag.appendChild(document.createTextNode(s.slice(i, j))); const m = document.createElement('mark'); m.className = 'sf-hit'; m.textContent = s.slice(j, j + q.length); frag.appendChild(m); i = j + q.length; }
            frag.appendChild(document.createTextNode(s.slice(i))); n.parentNode.replaceChild(frag, n);
          });
          hits = U.qa('mark.sf-hit', pg);
        }
        hi = 0; markCur();
      }
      function markCur() {
        hits.forEach((m, i) => m.classList.toggle('cur', i === hi));
        const c = U.q('.sf-fc', findEl); if (c) c.textContent = hits.length ? (hi + 1) + '/' + hits.length : '无结果';
        if (hits[hi]) hits[hi].scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      function stepFind(d) { if (!hits.length) return; hi = (hi + d + hits.length) % hits.length; markCur(); }

      /* ---------- 边栏：书签 / 阅读列表 / 历史 ---------- */
      let sideTab = 0, folder = null, sideQ = '';
      function toggleSide(force) {
        const on = force === undefined ? !sideEl.classList.contains('on') : force;
        sideEl.classList.toggle('on', on); root.classList.toggle('side-on', on);
        if (on) paintSide();
      }
      function paintSide() {
        const seg = ui.segmented(['书签', '阅读列表', '历史记录'], sideTab, i => { sideTab = i; folder = null; paintSide(); });
        sideEl.innerHTML = '<div class="sf-sh"><div class="sf-seg"></div><button class="sf-sx" data-s="close">完成</button></div><div class="sf-sq"><input placeholder="搜索" value="' + esc(sideQ) + '"></div><div class="sf-sl pd-scroll"></div><div class="sf-sf"></div>';
        U.q('.sf-seg', sideEl).appendChild(seg.el);
        U.q('.sf-sq input', sideEl).addEventListener('input', e => { sideQ = e.target.value; paintSideList(); });
        paintSideList();
      }
      const row = (ic, t, sub, attrs, more) => '<div class="sf-row" ' + attrs + '><span class="sf-ri">' + ic + '</span><div class="sf-rt"><b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + (more ? '<button class="sf-rm" data-more>' + sfi('ellipsis', 20, 2) + '</button>' : '') + '</div>';
      function paintSideList() {
        const L = U.q('.sf-sl', sideEl), F = U.q('.sf-sf', sideEl), q = sideQ.trim().toLowerCase(), m = s => !q || s.toLowerCase().indexOf(q) >= 0;
        let h = '', foot = '';
        if (sideTab === 0) {
          if (folder) h += row(sfi('chevron-left', 18, 2.4), '返回', '', 'data-up="1"');
          else if (!q) h += D.folders.map(f => row(sfi('folder', 22), f, D.bm.filter(b => b.f === f).length + ' 项', 'data-folder="' + esc(f) + '"', f !== '收藏夹')).join('');
          const list = D.bm.filter(b => (q ? true : b.f === folder || (!folder && !b.f)) && (m(b.t) || m(b.u)));
          h += list.map(b => row('<i class="sf-fv" style="background:' + accentOf(b.u) + '"></i>', b.t, hostOf(b.u), 'data-bm="' + b.id + '"', true)).join('');
          if (!list.length && (folder || q)) h += '<div class="sf-emp">没有书签</div>';
          foot = '<button data-s="newfolder">新建文件夹</button>';
        } else if (sideTab === 1) {
          const list = D.rl.filter(r => m(r.t));
          h = list.map(r => row('<i class="sf-fv" style="background:' + accentOf(r.u) + '"></i>', r.t, hostOf(r.u) + (r.read ? ' · 已读' : ''), 'data-rl="' + esc(r.u) + '" ' + (r.read ? 'class-read' : ''), true)).join('') || '<div class="sf-emp">阅读列表为空<br><small>在分享菜单中选择“添加到阅读列表”</small></div>';
          foot = '<button data-s="clearread" ' + (D.rl.some(r => r.read) ? '' : 'disabled') + '>清除已读</button>';
        } else {
          const list = D.hist.filter(r => m(r.t) || m(r.u)); let lastDay = '';
          h = list.slice(0, 200).map(r => { const d = NS.photoLib.dayLabel(r.ts); const hd = d !== lastDay ? '<div class="sf-day">' + d + '</div>' : ''; lastDay = d; return hd + row('<i class="sf-fv" style="background:' + accentOf(r.u) + '"></i>', r.t, hostOf(r.u), 'data-h="' + esc(r.u) + '"', false); }).join('') || '<div class="sf-emp">没有历史记录</div>';
          foot = '<button data-s="clearhist" ' + (D.hist.length ? '' : 'disabled') + '>清除</button>';
        }
        L.innerHTML = h; F.innerHTML = foot;
      }
      function openFromSide(u) { go(u); if (root.classList.contains('compact')) toggleSide(false); }
      sideEl.addEventListener('click', ev => {
        const t = ev.target, s = t.closest('[data-s]'), r = t.closest('.sf-row');
        if (s) {
          const k = s.dataset.s;
          if (k === 'close') toggleSide(false);
          else if (k === 'newfolder') api.alert({ title: '新建文件夹', input: { placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => { v = (v || '').trim(); if (v && D.folders.indexOf(v) < 0) { D.folders.push(v); save(); paintSideList(); } } }] });
          else if (k === 'clearread') { D.rl = D.rl.filter(x => !x.read); save(); paintSideList(); }
          else if (k === 'clearhist') ui.menu(s, [{ title: '最近一小时', onTap: () => clr(36e5) }, { title: '今天', onTap: () => clr(864e5) }, { title: '所有历史记录', danger: true, onTap: () => clr(0) }]);
          return;
        }
        if (!r) return;
        const more = t.closest('[data-more]');
        if (r.dataset.up) { folder = null; paintSideList(); return; }
        if (r.dataset.folder) { if (more) { const f = r.dataset.folder; ui.menu(more, [{ title: '重命名', onTap: () => api.alert({ title: '重命名文件夹', input: { value: f }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => { v = (v || '').trim(); if (v && D.folders.indexOf(v) < 0) { D.folders[D.folders.indexOf(f)] = v; D.bm.forEach(b => { if (b.f === f) b.f = v; }); save(); paintSideList(); } } }] }) }, { title: '删除', danger: true, onTap: () => { D.folders = D.folders.filter(x => x !== f); D.bm = D.bm.filter(b => b.f !== f); save(); paintSideList(); } }]); } else { folder = r.dataset.folder; paintSideList(); } return; }
        if (r.dataset.bm) {
          const b = D.bm.find(x => x.id === r.dataset.bm);
          if (more) ui.menu(more, [{ title: '在新标签页打开', onTap: () => newTabAt(b.u) }, { title: '重命名', onTap: () => api.alert({ title: '重命名书签', input: { value: b.t }, buttons: [{ text: '取消', style: 'cancel' }, { text: '好', onTap: v => { if ((v || '').trim()) { b.t = v.trim(); save(); paintSideList(); } } }] }) }, { title: '移到文件夹', onTap: () => ui.menu(more, D.folders.map(f => ({ title: f, checked: b.f === f, onTap: () => { b.f = f; save(); paintSideList(); } }))) }, { title: '删除', danger: true, onTap: () => { D.bm = D.bm.filter(x => x !== b); save(); paintSideList(); } }]);
          else openFromSide(b.u);
        } else if (r.dataset.rl) {
          const it = D.rl.find(x => x.u === r.dataset.rl);
          if (more) ui.menu(more, [{ title: it.read ? '标记为未读' : '标记为已读', onTap: () => { it.read = it.read ? 0 : 1; save(); paintSideList(); } }, { title: '在新标签页打开', onTap: () => newTabAt(it.u) }, { title: '删除', danger: true, onTap: () => { D.rl = D.rl.filter(x => x !== it); save(); paintSideList(); } }]);
          else { it.read = 1; save(); openFromSide(it.u); }
        } else if (r.dataset.h) openFromSide(r.dataset.h);
      });
      function clr(ms) { const lim = ms ? Date.now() - ms : 0; D.hist = D.hist.filter(h => h.ts < lim); save(); paintSideList(); api.toast('历史记录已清除', { icon: 'trash' }); }

      /* ---------- 标签概览 ---------- */
      function openOv() { ovEl.classList.add('on'); group = tab().priv; paintOv(); }
      function paintOv() {
        const list = tabs.filter(t => t.priv === group);
        ovEl.classList.toggle('priv', group);
        ovEl.innerHTML = '<div class="sf-ovh"><button data-o="new">' + sfi('plus', 22) + '</button><div class="sf-ovs"><button data-o="g0" class="' + (!group ? 'on' : '') + '">' + tabs.filter(t => !t.priv).length + ' 个标签页</button><button data-o="g1" class="' + (group ? 'on' : '') + '">隐私</button></div><button data-o="done" class="txt">完成</button></div>' +
          '<div class="sf-ovg pd-scroll">' + (list.length ? list.map(t => { const e = entry(t), home = e.u === HOME; return '<div class="sf-card-t' + (t.id === cur ? ' on' : '') + '" data-id="' + t.id + '"><div class="sf-ct"><i class="sf-fv" style="background:' + (home ? '#8e8e93' : accentOf(e.u)) + '"></i><span>' + esc(home ? '起始页' : e.t) + '</span><button data-x="' + t.id + '">' + sfi('xmark', 14, 2.6) + '</button></div><div class="sf-cb" style="--c:' + (home ? '#8e8e93' : accentOf(e.u)) + '"><b>' + esc(home ? '起始页' : hostOf(e.u)) + '</b><small>' + esc(home ? '' : e.t) + '</small></div></div>'; }).join('') : '<div class="sf-emp">' + (group ? '没有隐私标签页' : '没有标签页') + '</div>') + '</div>';
      }
      ovEl.addEventListener('click', ev => {
        const t = ev.target, o = t.closest('[data-o]'), x = t.closest('[data-x]'), c = t.closest('[data-id]');
        if (x) { closeTab(x.dataset.x); return; }
        if (o) { const k = o.dataset.o; if (k === 'done') ovEl.classList.remove('on'); else if (k === 'new') { ovEl.classList.remove('on'); newTabAt(null, group); } else { group = k === 'g1'; if (group && !tabs.some(t => t.priv)) { ovEl.classList.remove('on'); newTabAt(null, true); } else paintOv(); } return; }
        if (c) { cur = c.dataset.id; ovEl.classList.remove('on'); draw(); save(); }
      });

      /* ---------- 生命周期 ---------- */
      sys.on && api.on('settings', () => {});
      biliReady().then(() => { migrate(); draw(); if (entry(tab()).u !== HOME) load(tab()); });
      return {
        onShow(p) {
          if (!p || p === lastParams) return; lastParams = p;
          if (p.q) newTabAt(searchURL(String(p.q)), false);
          else if (p.url) newTabAt(String(p.url), false);
        },
        onHide() { flush(); },
        onTerminate() { flush(); if (pg.__bili) pg.__bili.destroy(); }
      };
    }
  });
})();
