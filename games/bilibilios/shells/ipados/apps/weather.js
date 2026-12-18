/* iPadOS · 天气：左侧城市列表 + 右侧详情（渐变天空动画、逐小时、10 日、各项指标卡片）；数据来自 NS.wx（确定性生成） */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  // 补充更多城市（供搜索添加）
  const EXTRA = [{ id: 'sz', name: '深圳', base: 24, amp: 6, seed: 19 }, { id: 'wh', name: '武汉', base: 18, amp: 10, seed: 23 }, { id: 'cq', name: '重庆', base: 19, amp: 8, seed: 29 },
    { id: 'nj', name: '南京', base: 17, amp: 10, seed: 31 }, { id: 'hrb', name: '哈尔滨', base: 5, amp: 16, seed: 37 }, { id: 'km', name: '昆明', base: 16, amp: 5, seed: 41 },
    { id: 'ls', name: '拉萨', base: 9, amp: 8, seed: 43 }, { id: 'wlmq', name: '乌鲁木齐', base: 8, amp: 14, seed: 47 }];
  const addExtra = () => EXTRA.forEach(c => { if (!NS.wx.cities.some(x => x.id === c.id)) NS.wx.cities.push(c); });
  NS.sfDefine('sunrise', 's:M3 19h18M7 19a5 5 0 0 1 10 0M12 7v3M4.8 11.8l1.6 1.6M19.2 11.8l-1.6 1.6');
  NS.sfDefine('wx-rain', 'f:M7 17.5a4.2 4.2 0 0 1-.7-8.3 5.6 5.6 0 0 1 10.8-1.3A5 5 0 0 1 17 17.5z|s:M8 19.8l-.9 2.2M12.5 19.8l-.9 2.2M17 19.8l-.9 2.2');
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const SKY = {
    sun: { d: ['#2d7fe0', '#6cc0f7'], n: ['#08142f', '#1d3a70'] }, pc: { d: ['#4f82b8', '#9cc0df'], n: ['#141d33', '#35476a'] },
    cl: { d: ['#667585', '#a3afbb'], n: ['#1b2028', '#394350'] }, rain: { d: ['#43556a', '#75899e'], n: ['#10151f', '#273243'] }
  };
  const hash = n => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
  const icon = (cond, night, size, nocolor) => NS.sf(cond.k === 'rain' ? 'wx-rain' : (cond.k === 'sun' && night ? 'moon-fill' : cond.sf), { size, color: nocolor ? undefined : (cond.k === 'rain' ? '#7fbcff' : night && cond.k === 'sun' ? '#dfe6f0' : cond.c) });

  function skyHTML(cond, night) {
    const g = SKY[cond.k][night ? 'n' : 'd'];
    let h = '<div class="wx-sky" style="background:linear-gradient(180deg,' + g[0] + ',' + g[1] + ')">';
    if (night) { for (let i = 0; i < 40; i++) h += '<i class="wx-star" style="left:' + (hash(i) * 100).toFixed(1) + '%;top:' + (hash(i + 70) * 55).toFixed(1) + '%;animation-delay:' + (hash(i + 9) * 3).toFixed(1) + 's;opacity:' + (cond.k === 'sun' ? 0.9 : 0.3) + '"></i>'; }
    if (cond.k === 'sun') h += night ? '<div class="wx-moon"></div>' : '<div class="wx-sun"><i></i></div>';
    if (cond.k === 'pc') { h += night ? '<div class="wx-moon" style="opacity:.7"></div>' : '<div class="wx-sun" style="opacity:.75"><i></i></div>'; }
    const nc = { sun: 0, pc: 4, cl: 7, rain: 8 }[cond.k];
    for (let i = 0; i < nc; i++) h += '<div class="wx-cloud ' + (night ? 'n' : '') + (cond.k === 'cl' || cond.k === 'rain' ? ' dark' : '') + '" style="top:' + (4 + hash(i + 3) * 38).toFixed(0) + '%;width:' + (160 + hash(i + 5) * 220).toFixed(0) + 'px;animation-duration:' + (70 + hash(i) * 80).toFixed(0) + 's;animation-delay:-' + (hash(i + 8) * 100).toFixed(0) + 's"></div>';
    if (cond.k === 'rain') for (let i = 0; i < 70; i++) h += '<i class="wx-drop" style="left:' + (hash(i + 200) * 100).toFixed(1) + '%;animation-delay:-' + (hash(i + 300) * 1.2).toFixed(2) + 's;animation-duration:' + (0.55 + hash(i + 400) * 0.4).toFixed(2) + 's"></i>';
    return h + '</div>';
  }
  const dayLenH = (d) => 12 + 2.3 * Math.sin(((d.getMonth() * 30.4 + d.getDate()) - 80) / 365 * Math.PI * 2);
  const hm = x => U.pad(Math.floor(x)) + ':' + U.pad(Math.floor((x % 1) * 60));
  NS.weatherUtil = { skyHTML, icon, hash, dayLenH, hm, WD };

  NS.defineApp({
    id: 'weather', name: '天气', category: '实用工具', statusBar: 'light', bg: '#2d7fe0',
    render(view, api) {
      const sys = api.sys, wx = NS.wx; addExtra();
      view.innerHTML = '<div class="wx-root"><div class="wx-side"><div class="wx-sh"><b>天气</b><span class="wx-sbtns"><button class="wx-add" title="添加城市">' + NS.sf('plus', { size: 22, weight: 2.2 }) + '</button><button class="wx-more" title="更多">' + NS.sf('ellipsis-circle', { size: 22 }) + '</button></span></div><div class="wx-clist"></div></div><div class="wx-detail"><button class="wx-back">' + NS.sf('chevron-left', { size: 22, weight: 2.6 }) + '<span>城市</span></button><div class="wx-skyhost"></div><div class="wx-scroll"></div></div></div>';
      const root = U.q('.wx-root', view), clist = U.q('.wx-clist', view), host = U.q('.wx-skyhost', view), scroll = U.q('.wx-scroll', view);
      let ids = api.store.get('cities', null) || ['bj', 'sh', 'gz', 'cd'];
      let cur = sys.store.get('wxCity', 'bj');
      if (ids.indexOf(cur) < 0) ids.unshift(cur);
      let unit = api.store.get('unit', 'C');
      let pane = 'detail';
      const city = id => wx.cities.find(c => c.id === id) || wx.cities[0];
      const T = c => unit === 'C' ? c : Math.round(c * 9 / 5 + 32);
      const save = () => api.store.set('cities', ids);
      const ctx = { api, sys, U, wx, city, T, get unit() { return unit; }, get cur() { return cur; } };
      NS.weatherDetail && (ctx.detail = NS.weatherDetail);

      function paintList() {
        const h = new Date().getHours();
        clist.innerHTML = ids.map(id => {
          const c = city(id), n = wx.now(c), night = h >= 19 || h < 6, g = SKY[n.cond.k][night ? 'n' : 'd'];
          return '<div class="wx-card' + (id === cur ? ' on' : '') + '" data-id="' + id + '" style="background:linear-gradient(135deg,' + g[0] + ',' + g[1] + ')"><div class="wc-l"><b>' + c.name + '</b><span>' + n.cond.t + '</span><small>最高 ' + T(n.day.hi) + '°  最低 ' + T(n.day.lo) + '°</small></div><div class="wc-t">' + T(n.temp) + '°</div><button class="wc-x" data-del="' + id + '" title="移除">' + NS.sf('xmark', { size: 14, weight: 2.6 }) + '</button></div>';
        }).join('');
      }
      function paintDetail(animate) {
        const c = city(cur), n = wx.now(c), h = new Date().getHours(), night = h >= 19 || h < 6;
        host.innerHTML = skyHTML(n.cond, night);
        NS.weatherDetail(scroll, ctx, c, n, night);
        scroll.scrollTop = 0;
        const g = SKY[n.cond.k][night ? 'n' : 'd'];
        view.style.setProperty('--wx-c0', g[0]);
      }
      function select(id, openPane) {
        cur = id; sys.store.set('wxCity', id); sys.emit('widgets-changed');
        paintList(); paintDetail();
        if (openPane) setPane('detail');
      }
      function setPane(p) { pane = p; root.classList.toggle('pane-list', p === 'list'); }
      function layout() { const nar = (view.clientWidth || 1000) < 640; root.classList.toggle('wx-narrow', nar); if (!nar) root.classList.remove('pane-list'); else if (pane === 'list') root.classList.add('pane-list'); }
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(layout); ro.observe(view); api.cleanup(() => ro.disconnect()); }
      U.on(clist, 'click', '.wx-card', (e, el) => {
        if (e.target.closest('[data-del]')) return;
        select(el.getAttribute('data-id'), true);
      });
      U.on(clist, 'click', '[data-del]', (e, b) => {
        const id = b.getAttribute('data-del');
        if (ids.length <= 1) { api.toast('至少保留一个城市', { icon: 'cloud-fill' }); return; }
        ids = ids.filter(x => x !== id); save();
        if (cur === id) select(ids[0]); else paintList();
      });
      U.q('.wx-back', view).addEventListener('click', () => setPane('list'));
      U.q('.wx-add', view).addEventListener('click', e => openAdd());
      U.q('.wx-more', view).addEventListener('click', (e, ) => {
        const a = U.q('.wx-more', view);
        api.menu(a, [{ title: '摄氏度 °C', checked: unit === 'C', onTap() { unit = 'C'; api.store.set('unit', unit); paintList(); paintDetail(); } },
          { title: '华氏度 °F', checked: unit === 'F', onTap() { unit = 'F'; api.store.set('unit', unit); paintList(); paintDetail(); } }, '-',
          { title: '刷新', icon: 'arrow-clockwise', onTap() { paintList(); paintDetail(); api.toast('已更新', { icon: 'cloud-fill' }); } }], { align: 'end' });
      });
      function openAdd() {
        api.ui.sheet({
          title: '添加城市', width: 440, height: 560, grouped: true, left: [{ text: '取消' }],
          render(el, sh) {
            el.innerHTML = '<div class="wx-search"><input type="search" placeholder="搜索城市"></div><div class="wx-addlist"></div>';
            const inp = U.q('input', el), lst = U.q('.wx-addlist', el);
            const draw = () => {
              const q = inp.value.trim(), rows = wx.cities.filter(c => !q || c.name.indexOf(q) >= 0 || c.id.indexOf(q.toLowerCase()) >= 0);
              lst.innerHTML = rows.length ? rows.map(c => { const n = wx.now(c), has = ids.indexOf(c.id) >= 0; return '<button class="wx-arow' + (has ? ' has' : '') + '" data-id="' + c.id + '"><span>' + c.name + '<small>' + n.cond.t + ' · ' + T(n.temp) + '°</small></span><i>' + (has ? '已添加' : '添加') + '</i></button>'; }).join('') : '<div class="wx-noc">没有找到匹配的城市</div>';
            };
            inp.addEventListener('input', draw); draw(); setTimeout(() => inp.focus(), 100);
            U.on(lst, 'click', '.wx-arow', (e, b) => { const id = b.getAttribute('data-id'); if (ids.indexOf(id) < 0) { ids.push(id); save(); } sh.close(); select(id, true); });
          }
        });
      }
      layout(); paintList(); paintDetail();
      api.interval(() => { if (api.isActive()) paintList(); }, 60000);
      return {
        onShow(p) { if (p && p.city && ids.indexOf(p.city) >= 0) select(p.city, true); else { const w = sys.store.get('wxCity', 'bj'); if (w !== cur) { if (ids.indexOf(w) < 0) { ids.push(w); save(); } select(w); } } },
        onTheme() {}
      };
    }
  });
})();

/* ---------- 天气详情卡片 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  NS.weatherDetail = function (el, ctx, c, n, night) {
    const { wx, T } = ctx, { icon, hash, dayLenH, hm, WD } = NS.weatherUtil;
    const now = new Date(), H = now.getHours(), d0 = n.day;
    const head = (ic, t) => '<div class="wx-ch">' + NS.sf(ic, { size: 14 }) + '<span>' + t + '</span></div>';
    const hr = wx.hour(c, H);
    const feels = Math.round(n.temp + (d0.hum - 50) / 12 - d0.wind * 0.9);
    // 逐小时
    let hours = '';
    for (let i = 0; i < 24; i++) {
      const h = (H + i) % 24, x = wx.hour(c, h), nt = h >= 19 || h < 6;
      hours += '<div class="wx-hr"><span>' + (i ? h + '时' : '现在') + '</span>' + icon(x.cond, nt, 26) + '<small>' + (x.cond.k === 'rain' ? Math.round(d0.pop) + '%' : '&nbsp;') + '</small><b>' + T(x.temp) + '°</b></div>';
    }
    // 10 日
    const days = []; for (let i = 0; i < 10; i++) days.push(wx.day(c, i));
    const mn = Math.min.apply(null, days.map(d => d.lo)), mx = Math.max.apply(null, days.map(d => d.hi)), rg = Math.max(1, mx - mn);
    const dayRows = days.map((d, i) => {
      const l = (d.lo - mn) / rg * 100, w = (d.hi - d.lo) / rg * 100;
      const cur = i === 0 ? '<i class="wx-dot" style="left:' + U.clamp((n.temp - d.lo) / Math.max(1, d.hi - d.lo) * 100, 0, 100) + '%"></i>' : '';
      return '<div class="wx-day"><span class="wd-n">' + (i === 0 ? '今天' : '周' + WD[d.date.getDay()]) + '</span><span class="wd-i">' + icon(d.cond, false, 24) + (d.cond.k === 'rain' ? '<small>' + d.pop + '%</small>' : '') + '</span><span class="wd-lo">' + T(d.lo) + '°</span><span class="wd-bar"><i style="left:' + l.toFixed(1) + '%;width:' + w.toFixed(1) + '%">' + cur + '</i></span><span class="wd-hi">' + T(d.hi) + '°</span></div>';
    }).join('');
    // 空气质量
    const aqi = d0.aqi, aq = aqi <= 50 ? ['优', '空气质量令人满意，基本无污染。'] : aqi <= 100 ? ['良', '空气质量可接受，极少数敏感人群需注意。'] : ['轻度污染', '敏感人群应减少长时间户外活动。'];
    // 紫外线
    const uvNow = night ? 0 : Math.max(0, Math.round(d0.uv * Math.sin((H - 6) / 12 * Math.PI)));
    const uvT = uvNow <= 2 ? '低' : uvNow <= 5 ? '中等' : uvNow <= 7 ? '高' : '很高';
    // 风
    const dir = Math.floor(hash(c.seed + now.getDate()) * 360), speed = d0.wind * 6 + Math.floor(hash(c.seed) * 5);
    const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'], dname = dirs[Math.round(dir / 45) % 8] + '风';
    const comp = '<svg viewBox="0 0 100 100" width="104" height="104"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="1 5.6" stroke-linecap="round"/><text x="50" y="17" text-anchor="middle" font-size="9" fill="#fff">北</text><text x="50" y="91" text-anchor="middle" font-size="9" fill="#fff">南</text><text x="9" y="53" text-anchor="middle" font-size="9" fill="#fff">西</text><text x="91" y="53" text-anchor="middle" font-size="9" fill="#fff">东</text><g transform="rotate(' + dir + ' 50 50)"><path d="M50 22v56" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M43 34l7-12 7 12z" fill="#fff"/></g><circle cx="50" cy="50" r="17" fill="rgba(0,0,0,.28)"/><text x="50" y="54" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">' + speed + '</text></svg>';
    // 日出日落
    const dl = dayLenH(now), rise = 12.25 - dl / 2, set = 12.25 + dl / 2, fh = H + now.getMinutes() / 60;
    const fr = U.clamp((fh - rise) / (set - rise), 0, 1), ang = Math.PI * (1 - fr), sx = 110 + Math.cos(ang) * 90, sy = 100 - Math.sin(ang) * 80;
    const arc = '<svg viewBox="0 0 220 112" width="100%" height="112"><path d="M20 100A90 80 0 0 1 200 100" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-dasharray="3 5"/><line x1="8" y1="100" x2="212" y2="100" stroke="rgba(255,255,255,.5)"/>' + (fh >= rise && fh <= set ? '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="8" fill="#ffd54a"/><circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="14" fill="#ffd54a" opacity=".25"/>' : '') + '</svg>';
    const precipMm = d0.cond.k === 'rain' ? Math.round(d0.pop / 8) : 0;
    const dew = Math.round(n.temp - (100 - d0.hum) / 5);
    const vis = Math.max(2, Math.round(30 - aqi / 6)), press = 1002 + Math.floor(hash(c.seed + 5) * 24);
    const card = (cls, ic, t, body) => '<div class="wx-c ' + cls + '">' + head(ic, t) + body + '</div>';
    el.innerHTML =
      '<div class="wx-hero"><div class="wh-city">' + c.name + '</div><div class="wh-temp">' + T(n.temp) + '°</div><div class="wh-cond">' + n.cond.t + '</div><div class="wh-hl">最高 ' + T(d0.hi) + '°  最低 ' + T(d0.lo) + '°</div></div>' +
      '<div class="wx-grid">' +
      card('wide', 'clock', '逐小时预报', '<div class="wx-sum">' + (d0.cond.k === 'rain' ? '今天有降水，降水概率 ' + d0.pop + '%，出门请带伞。' : '今天' + d0.cond.t + '，最高气温 ' + T(d0.hi) + '°，预计 ' + (H < 18 ? '傍晚前' : '夜间') + '天气稳定。') + '</div><div class="wx-hours">' + hours + '</div>') +
      card('wide', 'calendar', '10 日天气预报', '<div class="wx-days">' + dayRows + '</div>') +
      card('', 'sparkles', '空气质量', '<div class="wx-big">' + aqi + '</div><div class="wx-sub">' + aq[0] + '</div><div class="wx-meter aq"><i style="left:' + U.clamp(aqi / 200 * 100, 2, 98) + '%"></i></div><div class="wx-note">' + aq[1] + '</div>') +
      card('', 'sun-max-fill', '紫外线指数', '<div class="wx-big">' + uvNow + '</div><div class="wx-sub">' + uvT + '</div><div class="wx-meter uv"><i style="left:' + U.clamp(uvNow / 11 * 100, 2, 98) + '%"></i></div><div class="wx-note">' + (uvNow >= 6 ? '建议涂抹防晒霜，避免长时间暴晒。' : uvNow ? '今天无需特别防护。' : '夜间无紫外线。') + '</div>') +
      card('', 'wave-3-right', '风', '<div class="wx-wind">' + comp + '<div><b>' + dname + '</b><div class="wx-sub">' + d0.wind + ' 级 · ' + speed + ' 公里/时</div></div></div>') +
      card('', 'sunrise', '日出日落', '<div class="wx-big sm">' + hm(rise) + ' <small>日出</small></div>' + arc + '<div class="wx-note">日落 ' + hm(set) + '</div>') +
      card('', 'info-circle', '体感温度', '<div class="wx-big">' + T(feels) + '°</div><div class="wx-note">' + (feels < n.temp ? '风让体感比实际温度低一些。' : '湿度使体感比实际温度略高。') + '</div>') +
      card('', 'sparkles', '湿度', '<div class="wx-big">' + d0.hum + '%</div><div class="wx-note">目前露点为 ' + T(dew) + '°。</div>') +
      card('', 'cloud-fill', '降水', '<div class="wx-big">' + precipMm + ' <small>毫米</small></div><div class="wx-sub">今天</div><div class="wx-note">' + (precipMm ? '预计未来 24 小时有 ' + precipMm + ' 毫米降水。' : '未来 24 小时预计无降水。') + '</div>') +
      card('', 'eye', '能见度', '<div class="wx-big">' + vis + ' <small>公里</small></div><div class="wx-note">' + (vis >= 15 ? '视野非常清晰。' : '空气略有霾，能见度一般。') + '</div>') +
      card('', 'chart-bar', '气压', '<div class="wx-big">' + press + ' <small>hPa</small></div><div class="wx-note">' + (press > 1013 ? '气压偏高，天气趋于稳定。' : '气压偏低，注意天气变化。') + '</div>') +
      '</div><div class="wx-foot">数据为模拟生成 · ' + U.fmtDate(now, 'M月D日 HH:mm') + ' 更新</div>';
  };
})();
