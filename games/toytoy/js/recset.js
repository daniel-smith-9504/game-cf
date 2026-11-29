/* 推荐设置（#/rec）：把 js/pick.js 的推荐算法摊开给玩家看、交给玩家调，调出自己的推荐引擎。
   电脑：左边设置、右边吸顶的「会推给你的」实时预览；手机：单列，底部常驻预览条，点开是半屏面板。
   ① 智能推荐开关 + 恢复默认
   ② 推荐风格（一键预设）
   ③ 我的口味：一句话描述；类别 / 标签 / 作者逐个设「想多看 / 跟记录学 / 不想看」，可以「忘掉」学到的分
   ④ 推荐手感：5 个大旋钮（分段按钮）+ 学哪些记录（开关）
   ⑤ 高级：全部参数滑块（标出厂值）+ 算法每一步
   ⑥ 管理：恢复默认 / 重新养号
   改动只局部重画；预设、口味、恢复、养号都有 5 秒「撤销」。 */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});
  const U = () => TS.ui;
  const PK = () => TS.pick;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => U().esc(s);
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const sg = (v) => (v > 0 ? '+' : '') + f1(v);
  const phone = () => matchMedia('(max-width:720px)').matches;
  const CAT_KEYS = ['GAME', 'INTERACTIVE_PLAY', 'TOOL', 'GUIDE', 'COLLECTION', 'OTHER', 'TEST'];

  let root = null, prevOrder = null, showRand = false, tagsAll = false, openWhy = '';

  // ---------- 骨架 ----------
  function page(el) {
    root = el; prevOrder = null; openWhy = '';
    el.innerHTML = `<div class="rs">
      <div class="rs-head"><a class="rs-crumb" href="#/settings">设置</a><h1>推荐设置</h1><p>推荐全在你自己的设备上算，只用你自己的记录，不上传。下面每一项都能改，改完马上能在「会推给你的」里看到效果。</p></div>
      <div class="rs-grid">
        <div class="rs-main">
          <section class="rs-card rs-schemes" id="rsSch"></section>
          <section class="rs-card rs-top" id="rsTop"></section>
          <section class="rs-card" id="rsStyle"></section>
          <section class="rs-card" id="rsTaste"><div id="rsTasteIn"></div>
            <div class="rs-ausearch"><input id="rsAuQ" placeholder="搜作者名，设为想多看或不想看" autocomplete="off" enterkeyhint="search"><div id="rsAuList"></div></div></section>
          <section class="rs-card" id="rsKnobs"></section>
          <details class="rs-card rs-adv" id="rsAdv"><summary><b>高级：全部参数和算法</b><span>给想把每个数都调到位的人</span></summary><div id="rsAdvIn"></div></details>
          <section class="rs-card" id="rsManage"></section>
        </div>
        <aside class="rs-side" id="rsSide"></aside>
      </div>
      <div class="rs-bar" id="rsBar"></div>
      <div class="rs-popmask" id="rsPopMask" hidden></div><div class="rs-pop" id="rsPop" hidden></div>
      <div class="rs-toast" id="rsToast" hidden></div>
    </div>`;
    renderAll();
    $('#rsAdv').addEventListener('toggle', () => { if ($('#rsAdv').open && !$('#rsAdvIn').innerHTML) renderAdv(); });
    const rs = el.querySelector('.rs'); // 事件挂在本页的根上，离开这一页就跟着没了
    window.addEventListener('hashchange', closeSheet, { once: true });
    rs.addEventListener('click', onClick);
    rs.addEventListener('input', onInput);
  }
  function renderAll() { renderSchemes(); renderTop(); renderStyle(); renderTaste(); renderKnobs(); renderManage(); if ($('#rsAdv').open) renderAdv(); renderPreview(); }
  // 参数变了：除了高级滑块（正在拖）都重画
  function changed(opt) { opt = opt || {}; renderSchemes(); renderTop(); renderStyle(); renderTaste(); renderKnobs(); renderManage(); if ($('#rsAdv').open) opt.fromSlider ? syncAdv() : renderAdv(); renderPreview(); }

  // ---------- ⓪ 推荐方案 ----------
  let schForm = ''; // '' / 'new' / 'ren'
  function presetName(v) {
    const pk = PK();
    for (const pr of pk.PRESETS) { const want = Object.assign({}, pk.DEF, pr.v); if (Object.keys(pk.DEF).every((k) => k[0] === 'o' || k === 'on' || Math.abs((typeof v[k] === 'number' ? v[k] : pk.DEF[k]) - want[k]) < 1e-6)) return pr.n; }
    return '自定义';
  }
  function renderSchemes() {
    const pk = PK(), list = pk.schemes(), cur = pk.current();
    const form = schForm === 'new' ? `<div class="rs-schf"><input id="rsSchName" maxlength="12" value="方案 ${list.length + 1}" placeholder="方案名字"><div class="rs-schf-b">
        <button class="btn-gray" data-act="schMake" data-copy="0"><b>从头养</b><small>空白，从零开始学你</small></button>
        <button class="btn-gray" data-act="schMake" data-copy="1"><b>复制「${esc(cur.n)}」</b><small>带上它的参数、口味和学到的记录，之后各学各的</small></button>
        <button class="rs-link" data-act="schCancel">取消</button></div></div>`
      : schForm === 'ren' ? `<div class="rs-schf"><input id="rsSchName" maxlength="12" value="${esc(cur.n)}"><div class="rs-schf-b"><button class="btn-green" data-act="schRenOk">保存</button><button class="rs-link" data-act="schCancel">取消</button></div></div>` : '';
    $('#rsSch').innerHTML = `<h2>推荐方案<span class="rs-sub">每个方案有自己的参数和口味，只学用它的时候玩过、挑过的；随时切换</span></h2>
      <div class="rs-schs">${list.map((sc) => `<button class="rs-sch${sc.id === cur.id ? ' on' : ''}" data-sch="${sc.id}"><b>${esc(sc.n)}</b><small>${presetName(sc.v || {})} · 学了 ${pk.schemeCount(sc)} 条</small></button>`).join('')}
        ${list.length < pk.MAX_SCHEMES ? '<button class="rs-sch add" data-act="schNew"><b>＋ 新方案</b><small>最多 ' + pk.MAX_SCHEMES + ' 个</small></button>' : ''}</div>
      ${form || `<div class="rs-schops">正在用「${esc(cur.n)}」<button class="rs-link sm" data-act="schRen">改名</button>${list.length > 1 ? '<button class="rs-link sm" data-act="schDel">删除这个方案</button>' : ''}</div>`}`;
  }

  // ---------- ① 开关 ----------
  function renderTop() {
    const p = PK().P();
    $('#rsTop').innerHTML = `<label class="rs-sw"><input type="checkbox" data-act="on"${p.on ? ' checked' : ''}><i></i>
      <span><b>智能推荐</b><small>${p.on ? '开：首页「为你推荐」、抽卡第一条、探索队列按你的口味挑' : '关：只按热门和随机挑，不看你的记录；「不想看」照样生效'}</small></span></label>
      <button class="rs-link" data-act="factory"${PK().isFactory() ? ' disabled' : ''}>恢复默认</button>`;
    root.querySelector('.rs').classList.toggle('off', !p.on);
  }

  // ---------- ② 风格 ----------
  function renderStyle() {
    const cur = PK().presetOf();
    $('#rsStyle').innerHTML = `<h2>推荐风格<span class="rs-sub">${cur ? '点一下整套换掉，手动设的口味不受影响' : '<em class="rs-custom">已自定义</em>　点一个风格可以回到预设'}</span></h2>
      <div class="rs-presets">${PK().PRESETS.map((s) => `<button class="rs-pre${s.k === cur ? ' on' : ''}" data-preset="${s.k}"><b>${s.n}</b><small>${s.d}</small><em>${s.h}</em></button>`).join('')}</div>`;
  }

  // ---------- ③ 口味 ----------
  function renderTaste() {
    const pk = PK(), u = U(), me = pk.portrait(), m = pk.M(), p = pk.P();
    const L = me.learned;
    // 一句话
    let say;
    if (me.off) say = '智能推荐关着，不会按口味推。下面设的「不想看」仍然有效。';
    else if (me.cold) say = '还没摸清你的口味（多玩几个、抽几次卡就好）。也可以直接在下面点几个「想多看」，马上生效。';
    else {
      const like = me.likeTags.slice(0, 3).map((x) => '「' + x[0] + '」');
      const ban = Object.keys(m.tag).filter((g) => m.tag[g] === -1).slice(0, 3).map((g) => '「' + g + '」').concat(Object.keys(m.cat).filter((c) => m.cat[c] === -1).map((c) => '「' + u.catName(c) + '」'));
      say = '你偏爱' + (like.join('') || '各种类型') + (me.cats[0] ? '，常玩' + u.catName(me.cats[0][0]) + '类' : '') + (ban.length ? '；已屏蔽' + ban.slice(0, 4).join('') : '') + '。';
    }
    const nSig = me.sig.pick.n + me.sig.play.n + me.sig.fav.n + me.sig.pass.n + me.sig.ign.n;
    const pool = pk.candidates().length;
    // 标签：设过的 + 学到的排前面
    const allTags = TS.TAG_NAMES.slice();
    const score = (g) => (m.tag[g] ? 100 : 0) + Math.abs(L.w[g] || 0);
    allTags.sort((a, b) => score(b) - score(a));
    const tagShow = tagsAll ? allTags : allTags.slice(0, 12);
    const authors = me.authors.map((x) => x[0]);
    Object.keys(m.au).forEach((a) => { if (authors.indexOf(a) < 0) authors.unshift(a); });
    const nSet = Object.keys(m.tag).length + Object.keys(m.cat).length + Object.keys(m.au).length;
    $('#rsTasteIn').innerHTML = `<h2>我的口味<span class="rs-sub">点一项：想多看 / 跟记录学 / 不想看${nSet ? '　·　已手动设 ' + nSet + ' 项' : ''}</span></h2>
      <p class="rs-say">${esc(say)}</p>
      <p class="rs-meta">依据 ${nSig} 条记录（记性：近 ${p.decay} 天为主）${PK().current().rz ? ' · 只算重新养号之后的' : ''}　·　<span class="${pool < 20 ? 'warn' : ''}">现在可推的 Toy：${pool.toLocaleString()} 个${pool < 20 ? '，太少了，试试少屏蔽几项' : ''}</span></p>
      <h3>类别</h3><div class="rs-chips">${CAT_KEYS.map((c) => chip('cat', c, u.catName(c), m.cat[c] || 0, L.wc[c] || 0)).join('')}</div>
      <h3>标签<button class="rs-link sm" data-act="tagsAll">${tagsAll ? '收起' : '展开全部 ' + allTags.length + ' 个'}</button></h3>
      <div class="rs-chips">${tagShow.map((g) => chip('tag', g, g, m.tag[g] || 0, L.w[g] || 0)).join('')}</div>
      <h3>作者</h3><div class="rs-chips">${authors.length ? authors.map((a) => chip('au', a, me.authorName(a), m.au[a] || 0, L.wa[a] || 0)).join('') : '<span class="rs-dim">还没有常玩的作者</span>'}</div>`;
    const q = $('#rsAuQ'); if (q && q.value.trim()) auSearch(q.value.trim());
  }
  // 一枚口味芯片：状态图标 + 名字 + 底下一条细线表示学到的分
  function chip(kind, id, name, st, learned) {
    const lv = Math.max(-1, Math.min(1, learned / 4));
    return `<button class="rs-chip ${st === 1 ? 'up' : st === -1 ? 'ban' : ''}" data-chip="${kind}" data-id="${esc(String(id))}" data-name="${esc(name)}">
      ${st === 1 ? '<i class="ic-up"></i>' : st === -1 ? '<i class="ic-ban"></i>' : ''}<span>${esc(name)}</span>${learned && st === 0 ? `<em class="rs-lv${lv < 0 ? ' neg' : ''}" style="--lv:${Math.abs(lv) * 100}%"></em>` : ''}</button>`;
  }
  // 点芯片：弹出三个选项（手机上是底部面板）
  function openPop(btn) {
    const kind = btn.dataset.chip, id = btn.dataset.id, name = btn.dataset.name;
    const pk = PK(), m = pk.M(), st = m[kind][id] || 0, L = pk.pref().learned;
    const lw = kind === 'tag' ? L.w[id] : kind === 'cat' ? L.wc[id] : L.wa[id];
    const what = kind === 'tag' ? '标签「' + name + '」' : kind === 'cat' ? '类别「' + name + '」' : '作者 ' + name;
    const pop = $('#rsPop');
    pop.innerHTML = `<div class="rs-pop-h">${esc(what)}<small>${lw ? '从你的记录里学到 ' + sg(lw) + ' 分' : '还没从记录里学到分'}</small></div>
      <button data-set="1" class="${st === 1 ? 'on' : ''}"><i class="ic-up"></i><b>想多看</b><small>直接加 ${kind === 'tag' ? pk.BOOST : pk.BOOST / 2} 分</small></button>
      <button data-set="0" class="${st === 0 ? 'on' : ''}"><i class="ic-auto"></i><b>跟记录学</b><small>按你玩过的自动算</small></button>
      <button data-set="-1" class="${st === -1 ? 'on' : ''}"><i class="ic-ban"></i><b>不想看</b><small>到处都不再推</small></button>
      ${lw ? '<button data-set="fg" class="fg"><i class="ic-fg"></i><b>忘掉学到的分</b><small>之前的记录对它不再算数</small></button>' : ''}`;
    pop.dataset.kind = kind; pop.dataset.id = id; pop.dataset.name = name;
    pop.hidden = false;
    if (phone()) { pop.classList.add('sheet'); pop.style.left = pop.style.top = ''; $('#rsPopMask').hidden = false; }
    else {
      pop.classList.remove('sheet');
      const r = btn.getBoundingClientRect(), host = root.querySelector('.rs').getBoundingClientRect();
      pop.style.left = Math.min(r.left - host.left, host.width - 250) + 'px';
      pop.style.top = r.bottom - host.top + 6 + 'px';
    }
    TS.buzz(6);
  }
  const closePop = () => { const p = $('#rsPop'); if (p) p.hidden = true; const k = $('#rsPopMask'); if (k) k.hidden = true; };

  // ---------- ④ 手感 ----------
  function renderKnobs() {
    const pk = PK(), p = pk.P(), me = pk.portrait();
    $('#rsKnobs').innerHTML = `<h2>推荐手感<span class="rs-sub">每一项都是一组参数，在「高级」里能看到具体数</span></h2>
      ${pk.KNOBS.map((kb) => { const lv = pk.knobLevel(kb); return `<div class="rs-knob"><div class="rs-kn-h"><b>${kb.n}</b>${lv < 0 ? '<em class="rs-custom">微调过</em>' : `<span>${kb.lv[lv]}</span>`}</div>
        <div class="rs-seg" style="--n:${kb.lv.length}">${kb.lv.map((t, i) => `<button data-knob="${kb.k}" data-lv="${i}" class="${i === lv ? 'on' : ''}">${t}</button>`).join('')}</div></div>`; }).join('')}
      <h3>从哪些记录里学</h3>
      <div class="rs-sigs">${pk.SIGS.map((s) => { const on = p[s[0]]; const n = me.sig[s[3]].n; return `<button class="rs-sig${on ? ' on' : ''}" data-sig="${s[0]}"><i></i><b>${s[2]}</b><small>${on ? n + ' 条 · 每条 ' + sg(p[s[1]]) : '不学'}</small></button>`; }).join('')}</div>
      <p class="rs-dim">「抽卡没挑」只是稍微少推同类，不会拉黑；关掉某种记录不会删掉它，再打开就回来。</p>`;
  }

  // ---------- ⑤ 高级 ----------
  function renderAdv() {
    const pk = PK(), groups = [];
    pk.META.forEach((m) => { let g = groups.find((x) => x.n === m.g); if (!g) groups.push((g = { n: m.g, l: [] })); g.l.push(m); });
    $('#rsAdvIn').innerHTML = `<div class="rs-tabs"><button class="on" data-advtab="p">全部参数</button><button data-advtab="a">算法说明</button></div>
      <div id="rsAdvP">${groups.map((g) => `<div class="rs-g"><h3>${g.n}</h3><div class="rs-sls">${g.l.map(slider).join('')}</div></div>`).join('')}<p class="rs-dim">灰色竖线是出厂值；改过的数字变黄，点「出厂」单独恢复这一项。</p></div>
      <div id="rsAdvA" hidden><ol class="rs-algo" id="rsAlgo"></ol></div>`;
    renderAlgo();
  }
  const fmt = (m, v) => (m.k[0] === 's' || m.k === 'kHeat' ? sg(v) : m.k === 'minPlays' ? Number(v).toLocaleString() : f1(v)) + (m.u || '');
  function slider(m) {
    const v = PK().P()[m.k], d = PK().DEF[m.k];
    if (m.opts) return `<div class="rs-sl${v !== d ? ' chg' : ''}" data-row="${m.k}"><div class="rs-sl-h"><b>${m.n}</b><span class="rs-v">${fmt(m, v)}</span><button class="rs-rk" data-rk="${m.k}">出厂 ${fmt(m, d)}</button></div>
      <div class="rs-seg sm" style="--n:${m.opts.length}">${m.opts.map((o) => `<button data-opt="${m.k}" data-v="${o}" class="${o === v ? 'on' : ''}">${o >= 1e4 ? o / 1e4 + ' 万' : o}</button>`).join('')}</div><small>${m.d}</small></div>`;
    const pos = ((d - m.min) / (m.max - m.min)) * 100;
    return `<div class="rs-sl${v !== d ? ' chg' : ''}" data-row="${m.k}"><div class="rs-sl-h"><b>${m.n}</b><span class="rs-v">${fmt(m, v)}</span><button class="rs-rk" data-rk="${m.k}">出厂 ${fmt(m, d)}</button></div>
      <div class="rs-track" style="--def:${pos}"><input type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${v}" data-k="${m.k}"></div><small>${m.d}</small></div>`;
  }
  // 大旋钮 / 预设改了参数：只同步滑块的值，不重建
  function syncAdv() {
    const pk = PK(), p = pk.P();
    pk.META.forEach((m) => {
      const row = root.querySelector(`[data-row="${m.k}"]`); if (!row) return;
      row.classList.toggle('chg', p[m.k] !== pk.DEF[m.k]);
      row.querySelector('.rs-v').textContent = fmt(m, p[m.k]);
      const inp = row.querySelector('input'); if (inp && document.activeElement !== inp) inp.value = p[m.k];
      row.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('on', +b.dataset.v === p[m.k]));
    });
    renderAlgo();
  }
  function renderAlgo() {
    const el = $('#rsAlgo'); if (!el) return;
    const p = PK().P(), B = (v) => `<b class="rs-p">${v}</b>`;
    el.innerHTML = [
      `<b>收集你的记录。</b>抽卡挑中 ${B(sg(p.sPick))}，玩过 ${B(sg(p.sPlay))}（玩了 3 次以上或窗口游玩满 10 分钟再 ${B(sg(p.sDeep))}，两样都满足再多一半），收藏 ${B(sg(p.sFav))}，抽卡挑了一个时另外两个 ${B(sg(p.sPass))}，不感兴趣 ${B(sg(p.sIgn))}。关掉的记录不算。只算用这个方案时发生的${PK().current().base ? '（加上复制来源在复制之前学到的）' : ''}${PK().current().rz ? '，重新养号之前的也不算' : ''}。`,
      `<b>越久越淡。</b>过 ${B(p.decay + ' 天')} 一条记录只剩约三分之一，过 ${p.decay * 2} 天剩约七分之一。<small>（分量 × e 的 −天数÷${p.decay} 次方）</small>`,
      `<b>记到标签、类别、作者上。</b>每条记录的分加到那个 Toy 的每个标签上，类别和作者各加一半；你点了「想多看」的标签再直接加 ${B(PK().BOOST)} 分（类别、作者加 ${PK().BOOST / 2}）；「忘掉」的项，之前学到的分不算。`,
      `<b>给每个候选打分。</b>候选：游玩人次不少于 ${B(p.minPlays.toLocaleString())}；去掉你玩过的、收藏的、抽卡挑过的、点过不感兴趣的、7 天内抽卡时没选中的，以及「不想看」里的。<br>分数 = 标签分 × ${B(f1(p.wTag))} + 类别分 × ${B(f1(p.wCat))} + 作者分 × ${B(f1(p.wAuth))} + 热度 × ${B(sg(p.kHeat))} + 近 30 天新作 ${B(sg(p.kNew))} + 随机 0～${B(f1(p.kRand))}。<small>（标签分封顶 8、类别分封顶 3、作者分封顶 2，免得一项压倒一切；热度 = 游玩人次的位数，1 万人次约算 4）</small>`,
      `<b>挑出 6 个，别推太窄。</b>从高分往下，同一个作者只要 1 个，同一个理由最多 ${B(p.maxWhy)} 个；另外留 ${B(p.hotSlots)} 个位置给近 60 天上线、每天游玩最多的。`,
      `<b>记录太少时。</b>学到的正分加起来不到 1.5（或者关了智能推荐），就不看口味，只按热门 + 随机。`,
      `<b>用在哪。</b>首页「为你推荐」用全套；抽卡第一条用同样的口味分，第二条只看近期上线和热度，第三条从游玩人次 2 万以下的里随机；探索队列用你的标签分。「不想看」在这些地方全部生效。`,
    ].map((s) => `<li>${s}</li>`).join('');
  }

  // ---------- ⑥ 管理 ----------
  function renderManage() {
    const rz = PK().current().rz;
    $('#rsManage').innerHTML = `<h2>管理</h2><div class="rs-mg">
      <div><b>恢复默认</b><p>这个方案的参数、风格和手动设的口味全部回到出厂。学到的口味还在，游玩记录不动。</p><button class="btn-gray" data-act="factory2"${PK().isFactory() ? ' disabled' : ''}>恢复默认</button></div>
      <div class="danger"><b>重新养号</b><p>这个方案之前学到的都不再算，从头认识你；别的方案不受影响。游玩记录、收藏夹、成就都不会删，玩过的也仍然不会再推。${rz ? '<br>上次：' + fmtTime(rz) : ''}</p><button class="btn-gray" data-act="restart">重新养号</button></div></div>`;
  }

  // ---------- 预览 ----------
  const PARTS = [['tag', '标签', '#5c7e10'], ['cat', '类别', '#2f7fb5'], ['auth', '作者', '#8a5cc2'], ['heat', '热度', '#b07a1e'], ['fresh', '新作', '#2aa198'], ['rand', '随机', '#6b7a88']];
  let lastList = null;
  function renderPreview(reuse) {
    const u = U(), p = PK().P();
    const l = reuse && lastList ? lastList : (lastList = PK().forYou(6, {}, { noRand: !showRand }));
    const ids = l.map((x) => x[0].id);
    const mark = (id, i) => { if (!prevOrder) return ''; const j = prevOrder.indexOf(id); if (j < 0) return '<em class="mk new">新</em>'; if (j > i) return `<em class="mk up">↑${j - i}</em>`; if (j < i) return `<em class="mk dn">↓${i - j}</em>`; return ''; };
    const changedN = prevOrder ? ids.filter((id, i) => prevOrder[i] !== id).length : 0;
    const rows = l.map((x, i) => {
      const t = x[0], ps = x[3], open = openWhy === t.id;
      let why = '';
      if (open) {
        if (ps.hot) why = '<p>近 60 天上线、每天游玩最多的之一，放在固定留的位置上。</p>';
        else {
          const segs = PARTS.map((k) => [k, ps[k[0]] || 0]).filter((z) => Math.abs(z[1]) >= 0.05);
          const pos = segs.filter((z) => z[1] > 0), tot = pos.reduce((a, z) => a + z[1], 0) || 1;
          why = (pos.length ? `<div class="rs-why-bar">` : '<div hidden>') + `${pos.map((z) => `<i style="flex:${z[1]};background:${z[0][2]}" title="${z[0][1]}"></i>`).join('')}</div>
            <div class="rs-why-l">${segs.map((z) => `<span><i style="background:${z[0][2]}"></i>${z[0][1]} ${sg(z[1])}${z[1] > 0 ? '（' + Math.round((z[1] / tot) * 100) + '%）' : ''}</span>`).join('')}</div>`;
        }
        why += `<div class="rs-why-act">${t.tags.slice(0, 3).map((g) => `<button class="rs-link sm" data-quickban="${esc(g)}">不想看「${esc(g)}」</button>`).join('')}<a class="rs-link sm" href="#/app/${t.id}">看详情</a></div>`;
      }
      return `<div class="rs-pv${open ? ' open' : ''}"><button class="rs-pv-h" data-why="${t.id}"><span class="rs-n">${i + 1}</span><img src="${esc(u.img(t.p, 192, 108))}" alt="" loading="lazy">
        <span class="rs-pv-t"><b>${esc(t.t)}</b><small>${esc(x[2])}</small></span>${mark(t.id, i)}</button>${open ? `<div class="rs-why">${why}</div>` : ''}</div>`;
    }).join('');
    const head = `<div class="rs-pv-top"><b>会推给你的</b><button class="rs-link sm" data-act="rand">${showRand ? '去掉随机' : '加上随机看看'}</button></div>
`;
    $('#rsSide').innerHTML = `<div class="rs-card rs-pvbox">${head}<div class="rs-pvs">${rows || '<p class="rs-dim">没有可以推的了，试试少屏蔽几项。</p>'}</div></div>`;
    // 手机底部预览条
    $('#rsBar').innerHTML = `<button data-act="sheet"><span class="rs-bar-im">${l.slice(0, 3).map((x) => `<img src="${esc(u.img(x[0].p, 96, 54))}" alt="">`).join('')}</span><span class="rs-bar-t"><b>会推给你的</b><small>${changedN ? '刚才变了 ' + changedN + ' 个' : '点开看全部 6 个和为什么'}</small></span><i></i></button>`;
    const sh = $('#rsSheet'); if (sh && !sh.hidden) $('#rsSheetBody').innerHTML = $('#rsSide').innerHTML;
    if (!showRand && !reuse) prevOrder = ids;
  }
  function openSheet() {
    let sh = $('#rsSheet');
    if (!sh) {
      sh = document.createElement('div'); sh.id = 'rsSheet';
      sh.innerHTML = '<div class="ss-mask"></div><div class="ss-box"><div class="ss-h"><i class="ss-grip"></i><b>实时预览</b><button class="ss-x" aria-label="关闭"></button></div><div class="ss-body1" id="rsSheetBody"></div></div>';
      root.querySelector('.rs').appendChild(sh);
      sh.querySelector('.ss-mask').onclick = sh.querySelector('.ss-x').onclick = closeSheet;
    }
    $('#rsSheetBody').innerHTML = $('#rsSide').innerHTML;
    sh.hidden = false; document.body.classList.add('ss-lock');
  }
  function closeSheet() { const sh = $('#rsSheet'); if (sh) sh.hidden = true; document.body.classList.remove('ss-lock'); }

  // ---------- 撤销 ----------
  let toastT = 0, toastHideT = 0, undoSnap = null;
  function withUndo(msg, fn) {
    const snap = PK().snapshot();
    fn();
    undoSnap = snap;
    const t = $('#rsToast');
    t.innerHTML = `<span>${esc(msg)}</span><button data-act="undo">撤销</button>`;
    t.hidden = false; t.classList.remove('out');
    clearTimeout(toastT); clearTimeout(toastHideT);
    toastT = setTimeout(() => { t.classList.add('out'); toastHideT = setTimeout(() => (t.hidden = true), 250); undoSnap = null; }, 5000);
  }

  // ---------- 事件 ----------
  function onClick(e) {
    const pk = PK();
    const pop = $('#rsPop');
    if (!pop.hidden && !e.target.closest('#rsPop')) { closePop(); if (!e.target.closest('[data-chip]')) return; }
    if (e.target.closest('#rsSheet a[href]')) closeSheet();
    const b = e.target.closest('button,[data-act]'); if (!b) return;
    if (b.closest('#rsPop') && b.dataset.set != null) {
      const kind = pop.dataset.kind, id = pop.dataset.id, name = pop.dataset.name;
      const v = b.dataset.set;
      const label = kind === 'tag' ? '「' + name + '」' : kind === 'cat' ? '「' + name + '」' : name;
      closePop();
      if (v === 'fg') withUndo('已忘掉 ' + label + ' 学到的分', () => pk.forget(kind, id));
      else withUndo(v === '1' ? '想多看 ' + label : v === '-1' ? '不再推 ' + label : label + ' 改回跟记录学', () => pk.setTaste(kind, id, +v, name));
      TS.buzz(10); changed();
      return;
    }
    if (b.dataset.chip) { openPop(b); return; }
    if (b.dataset.preset) { const pr = pk.PRESETS.find((x) => x.k === b.dataset.preset); TS.ach && TS.ach.ev('rec', { preset: pr.k }); withUndo('风格换成「' + pr.n + '」', () => pk.setParams(Object.assign({}, stripO(pk.DEF), pr.v))); TS.buzz(10); changed({ keepTaste: true }); return; }
    if (b.dataset.knob) { const kb = pk.KNOBS.find((x) => x.k === b.dataset.knob); pk.setParams(kb.v[+b.dataset.lv]); TS.buzz(6); changed({ keepTaste: true }); return; }
    if (b.dataset.sig) { const k = b.dataset.sig; pk.setParam(k, pk.P()[k] ? 0 : 1); TS.buzz(6); changed(); return; }
    if (b.dataset.opt) { pk.setParam(b.dataset.opt, +b.dataset.v); TS.ach && TS.ach.ev('rec', { adv: 1 }); changed({ keepTaste: true }); return; }
    if (b.dataset.rk) { pk.setParam(b.dataset.rk, pk.DEF[b.dataset.rk]); changed({ keepTaste: true }); return; }
    if (b.dataset.advtab) { root.querySelectorAll('[data-advtab]').forEach((x) => x.classList.toggle('on', x === b)); $('#rsAdvP').hidden = b.dataset.advtab !== 'p'; $('#rsAdvA').hidden = b.dataset.advtab !== 'a'; return; }
    if (b.dataset.why) { openWhy = openWhy === b.dataset.why ? '' : b.dataset.why; if (openWhy) TS.ach && TS.ach.ev('rec', { why: 1 }); renderPreview(true); return; }
    if (b.dataset.quickban) { const g = b.dataset.quickban; withUndo('不再推「' + g + '」', () => pk.setTaste('tag', g, -1)); openWhy = ''; changed(); return; }
    if (b.dataset.auadd) { const v = +b.dataset.v; withUndo((v > 0 ? '想多看 ' : '不再推 ') + b.dataset.name, () => pk.setTaste('au', b.dataset.auadd, v, b.dataset.name)); changed(); return; }
    if (b.dataset.sch) { const sc = pk.schemes().find((x) => x.id === b.dataset.sch); if (sc && sc.id !== pk.current().id) { withUndo('切到方案「' + sc.n + '」', () => pk.switchTo(sc.id)); schForm = ''; TS.buzz(10); prevOrder = null; changed(); } return; }
    const act = b.dataset.act;
    if (act === 'on') return; // 交给 input
    if (act === 'schNew' || act === 'schRen') { schForm = act === 'schNew' ? 'new' : 'ren'; renderSchemes(); const i = $('#rsSchName'); if (i) { i.focus(); i.select(); } return; }
    if (act === 'schCancel') { schForm = ''; renderSchemes(); return; }
    if (act === 'schMake') { const n = ($('#rsSchName').value || '').trim() || '新方案'; const copy = b.dataset.copy === '1'; withUndo('已新建方案「' + n + '」', () => pk.createScheme(n, copy)); schForm = ''; prevOrder = null; TS.buzz(12); changed(); return; }
    if (act === 'schRenOk') { pk.renameScheme(pk.current().id, ($('#rsSchName').value || '').trim()); schForm = ''; renderSchemes(); return; }
    if (act === 'schDel' || act === 'factory2') {
      if (!b.classList.contains('cf')) { const t0 = b.textContent; b.classList.add('cf'); b.textContent = '再点一次确认'; setTimeout(() => { if (b.isConnected) { b.classList.remove('cf'); b.textContent = t0; } }, 3000); return; }
      if (act === 'schDel') { const n = pk.current().n; withUndo('已删除方案「' + n + '」', () => pk.removeScheme(pk.current().id)); prevOrder = null; }
      else withUndo('已恢复默认', () => pk.factory());
      TS.buzz(15); changed(); return;
    }
    if (act === 'factory') { withUndo('已恢复默认', () => pk.factory()); TS.buzz(15); tagsAll = false; changed(); }
    else if (act === 'restart') {
      if (!b.classList.contains('cf')) { b.classList.add('cf'); b.textContent = '再点一次确认'; setTimeout(() => { if (b.isConnected) { b.classList.remove('cf'); b.textContent = '重新养号'; } }, 3000); return; }
      withUndo('已重新养号：推荐从头认识你', () => pk.restart()); TS.ach && TS.ach.ev('rec', { restart: 1 }); TS.buzz([20, 40, 20]); changed();
    }
    else if (act === 'undo') { if (undoSnap) { pk.restore(undoSnap); undoSnap = null; clearTimeout(toastT); clearTimeout(toastHideT); $('#rsToast').hidden = true; changed(); } }
    else if (act === 'tagsAll') { tagsAll = !tagsAll; renderTaste(); }
    else if (act === 'rand') { showRand = !showRand; renderPreview(); }
    else if (act === 'sheet') openSheet();
  }
  const stripO = (d) => { const o = {}; for (const k in d) if (k[0] !== 'o' && k !== 'on') o[k] = d[k]; return o; };
  let inT = 0;
  function onInput(e) {
    const t = e.target;
    if (t.dataset.act === 'on') { PK().setParam('on', t.checked ? 1 : 0); TS.buzz(10); changed(); return; }
    if (t.id === 'rsAuQ') { auSearch(t.value.trim()); return; }
    if (t.dataset.k) {
      const k = t.dataset.k, m = PK().META.find((x) => x.k === k), v = +t.value;
      const row = t.closest('.rs-sl'); row.querySelector('.rs-v').textContent = fmt(m, v); row.classList.toggle('chg', v !== PK().DEF[k]);
      clearTimeout(inT); inT = setTimeout(() => { PK().setParam(k, v); TS.ach && TS.ach.ev('rec', { adv: 1 }); changed({ keepTaste: true, fromSlider: true }); }, 180);
    }
  }
  // 作者搜索：按名字找，列出前 6 个
  let auIdx = null;
  function auSearch(q) {
    const box = $('#rsAuList'); if (!box) return;
    if (!q) { box.innerHTML = ''; return; }
    if (!auIdx) { auIdx = {}; U().toys.forEach((t) => { const a = auIdx[t.m] || (auIdx[t.m] = { m: String(t.m), a: t.a, n: 0, k: 0 }); a.n += t.n; a.k++; }); auIdx = Object.values(auIdx); }
    const ql = q.toLowerCase();
    const hit = auIdx.filter((a) => (a.a || '').toLowerCase().indexOf(ql) >= 0).sort((a, b) => b.n - a.n).slice(0, 6);
    const m = PK().M();
    box.innerHTML = hit.length ? hit.map((a) => `<div class="rs-au"><span><b>${esc(a.a)}</b><small>${a.k} 个作品 · ${U().num(a.n)} 次游玩</small></span>
      <button class="rs-link sm${m.au[a.m] === 1 ? ' on' : ''}" data-auadd="${a.m}" data-v="1" data-name="${esc(a.a)}">想多看</button><button class="rs-link sm${m.au[a.m] === -1 ? ' on' : ''}" data-auadd="${a.m}" data-v="-1" data-name="${esc(a.a)}">不想看</button></div>`).join('') : '<p class="rs-dim">没找到</p>';
  }
  function fmtTime(ms) { const d = BJ(ms); const pad = (n) => (n < 10 ? '0' : '') + n; return d.y + '-' + pad(d.m + 1) + '-' + pad(d.d) + ' ' + pad(d.h) + ':' + pad(d.mi); }

  TS.recset = { page };
})();
