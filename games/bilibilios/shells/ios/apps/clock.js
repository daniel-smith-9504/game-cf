/* ===========================================================
   iOS · 时钟（一）：公共件——图标、滚轮选择器、圆形按钮、左滑删除、城市与时区；世界时钟
   文件由几个独立 IIFE 块组成，块之间通过 NS.clockParts（下称 C）互相引用：
     C.wheel(api, { columns:[{ values, fmt, loop, width, label, align }], value:[], onChange, rowH, height }) → { el, get(), set(vals, anim) }
     C.roundBtn(kind, text, act)   iOS 圆形按钮（带内圈描边）kind = gray | green | red | orange
     C.swipeRow(api, row, { onDelete, list })   左滑出现"删除"
     C.CITIES / C.cityNow(tz)      城市表与时区换算（Intl，自动夏令时）
     C.world(host, c) / C.alarms / C.stopwatch / C.timer   四个标签页
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.clockParts = NS.clockParts || {};

  /* ---------- 图标（标签栏用实心款，镂空用 evenodd 真挖洞，深浅色都对） ---------- */
  NS.sfDefine('clk-alarm', 'e:M12 4.4a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM11.05 8h1.9v4.55l3.05 1.95-1 1.6-3.95-2.5z|s:M3.6 6.6 7 3.6M20.4 6.6 17 3.6|s:M6.6 19.7l-1.6 1.8M17.4 19.7l1.6 1.8');
  NS.sfDefine('clk-stopwatch', 'e:M12 5a8.4 8.4 0 1 0 0 16.8A8.4 8.4 0 0 0 12 5zM11.1 7.9h1.8v6.3h-1.8z|R:9.6,1.7,4.8,2,.9|R:11.1,3,1.8,2.6,.4|s:M18.6 6.3l1.5-1.5');
  NS.sfDefine('clk-timer', 's:M12 3.3a8.8 8.8 0 1 1-6.3 2.7|s:M12 3.3v3.4|f:M6.9 7.2l5.9 4.3a1.25 1.25 0 1 1-1.6 1.7z');
  NS.sfDefine('clk-bed', 'f:M2.5 5.5c.6 0 1.1.5 1.1 1.1v6.2h16.8v-1.4a3 3 0 0 0-3-3h-6.6a1 1 0 0 0-1 1v3.1H8.5V9.6a1 1 0 0 0-1-1H6.1a1 1 0 0 0-1 1v1.2H3.6V6.6c0-.6.5-1.1 1.1-1.1zM1.4 6.6c0-.6.5-1.1 1.1-1.1v13.3a1.1 1.1 0 0 1-2.2 0zM3.6 14.4h18.9V18.8a1.1 1.1 0 0 1-2.2 0v-2.2H3.6z|C:6.8,10.7,1.8');
  NS.sfDefine('clk-bell-fill', 'f:M12 2.6c.7 0 1.2.5 1.2 1.2v.7a6 6 0 0 1 4.8 5.9v4.1l1.7 2.4c.4.6 0 1.4-.7 1.4H5c-.7 0-1.1-.8-.7-1.4L6 14.5v-4.1a6 6 0 0 1 4.8-5.9v-.7c0-.7.5-1.2 1.2-1.2zM9.6 19.2h4.8a2.4 2.4 0 0 1-4.8 0z');
  NS.sfDefine('clk-grip', 's:M4.5 8h15M4.5 12h15M4.5 16h15');
  NS.sfDefine('clk-play-small', 'f:M8.2 5.4v13.2c0 .7.8 1.1 1.3.7l10-6.6a.8.8 0 0 0 0-1.4l-10-6.6c-.5-.4-1.3 0-1.3.7z');

  /* ---------- 坐标换算（指针坐标 → 设备逻辑坐标） ---------- */
  C.devRect = function (api, el) {
    const dr = api.sys.device.getBoundingClientRect(), r = el.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1;
    return { x: (r.left - dr.left) / sc, y: (r.top - dr.top) / sc, w: r.width / sc, h: r.height / sc };
  };
  const mod = (a, n) => ((a % n) + n) % n;

  /* ===================== 滚轮选择器（UIPickerView：圆柱透视、拖动惯性吸附、滚轮、点按跳转） ===================== */
  C.wheel = function (api, o) {
    const rowH = o.rowH || 32, H = o.height || 216, R = H / 2 - 2, step = rowH / R;
    const el = U.h('<div class="clk-wheel ios-noscrolldrag ios-touch-none" style="height:' + H + 'px"><div class="clk-wh-band"></div><div class="clk-wh-cols"></div></div>');
    const colsEl = U.q('.clk-wh-cols', el);
    const cols = o.columns.map((cd, ci) => {
      const c = U.h('<div class="clk-wh-col' + (cd.align === 'left' ? ' al-l' : cd.align === 'center' ? ' al-c' : '') + '" style="' + (cd.width ? 'flex:0 0 ' + cd.width + 'px;' : 'flex:1;') +
        (cd.pad != null ? '--whp:' + (typeof cd.pad === 'number' ? cd.pad + 'px' : cd.pad) : '') + '">' +
        '<div class="clk-wh-items"></div>' + (cd.label ? '<span class="clk-wh-label"' + (cd.labelX ? ' style="left:' + cd.labelX + '"' : '') + '>' + U.esc(cd.label) + '</span>' : '') + '</div>');
      colsEl.appendChild(c);
      const col = { cd, el: c, items: U.q('.clk-wh-items', c), n: cd.values.length, pos: 0, anim: null, nodes: new Map(), last: 0, ci };
      bind(col);
      return col;
    });
    const fmt = (col, i) => { const v = col.cd.values[mod(i, col.n)]; return col.cd.fmt ? col.cd.fmt(v) : String(v); };
    function paint(col) {
      const lo = Math.floor(col.pos) - 6, hi = Math.ceil(col.pos) + 6, keep = new Set();
      for (let i = lo; i <= hi; i++) {
        if (!col.cd.loop && (i < 0 || i >= col.n)) continue;
        const a = (i - col.pos) * step;
        if (Math.abs(a) > Math.PI / 2 - 0.03) continue;
        keep.add(i);
        let nd = col.nodes.get(i);
        if (!nd) { nd = document.createElement('div'); nd.className = 'clk-wh-item'; nd.textContent = fmt(col, i); col.items.appendChild(nd); col.nodes.set(i, nd); }
        nd.style.transform = 'translateZ(' + (-R) + 'px) rotateX(' + (-a).toFixed(4) + 'rad) translateZ(' + R + 'px)';
        nd.style.opacity = Math.max(0.12, Math.pow(Math.cos(a), 1.6)).toFixed(3);
      }
      col.nodes.forEach((nd, i) => { if (!keep.has(i)) { nd.remove(); col.nodes.delete(i); } });
      const idx = Math.round(col.pos);
      if (idx !== col.last) { col.last = idx; NS.haptic(3); }
    }
    function clampPos(col, p) { return col.cd.loop ? p : U.clamp(p, 0, col.n - 1); }
    function settleTo(col, target, v) {
      if (col.anim) col.anim.stop();
      target = clampPos(col, Math.round(target));
      col.anim = NS.spring({
        from: col.pos, to: target, velocity: v || 0, response: 0.42, damping: 1,
        onUpdate: x => { col.pos = x; paint(col); },
        onDone: () => { col.anim = null; col.pos = target; paint(col); o.onChange && o.onChange(get(), col.ci); }
      });
    }
    function bind(col) {
      api.pan(col.el, {
        axis: 'y', threshold: 2,
        start() { if (col.anim) { col.anim.stop(); col.anim = null; } col.p0 = col.pos; },
        move(p) {
          let np = col.p0 - p.dy / rowH;
          if (!col.cd.loop) np = NS.rubberBand(np, 0, col.n - 1, 3);
          col.pos = np; paint(col);
        },
        end(p) {
          const v = U.clamp(-p.vy / rowH, -40, 40);
          settleTo(col, col.pos + v * 0.26, v);
        },
        tap(p) {
          const r = C.devRect(api, col.el);
          const yy = U.clamp((p.y - (r.y + r.h / 2)) / R, -0.98, 0.98);
          const rows = Math.asin(yy) / step;
          if (Math.abs(rows) > 0.5) settleTo(col, col.pos + rows);
        }
      });
      let acc = 0, accT = 0;
      col.el.addEventListener('wheel', e => {
        e.preventDefault();
        const now = performance.now();
        if (now - accT > 300) acc = 0;
        accT = now; acc += e.deltaY;
        if (Math.abs(acc) >= 30) { const s = Math.sign(acc); acc = 0; settleTo(col, Math.round(col.pos) + s); }
      }, { passive: false });
    }
    function get() { return cols.map(col => col.cd.values[mod(Math.round(col.pos), col.n)]); }
    function set(vals, anim) {
      cols.forEach((col, i) => {
        let k = col.cd.values.indexOf(vals[i]);
        if (k < 0) k = 0;
        let target = k;
        if (col.cd.loop) { const base = Math.round(col.pos); target = base + mod(k - base + Math.floor(col.n / 2), col.n) - Math.floor(col.n / 2); }
        if (anim) settleTo(col, target); else { if (col.anim) col.anim.stop(); col.pos = target; col.last = target; paint(col); }
      });
    }
    set(o.value || cols.map(c => c.cd.values[0]), false);
    return { el, get, set, cols };
  };

  /* ===================== 圆形按钮 ===================== */
  C.roundBtn = (kind, text, act, extra) => '<button class="clk-rbtn clk-rb-' + kind + (extra ? ' ' + extra : '') + '" data-act="' + act + '"><span>' + U.esc(text) + '</span></button>';
  C.setRoundBtn = (btn, kind, text, act) => {
    btn.className = btn.className.replace(/clk-rb-\w+/, 'clk-rb-' + kind);
    U.q('span', btn).textContent = text;
    if (act) btn.setAttribute('data-act', act);
  };

  /* ===================== 左滑删除（UITableView trailing swipe） =====================
     row 结构：.clk-swrow > .clk-sw-act > button.clk-sw-del  +  .clk-sw-main */
  C.swipeRow = function (api, row, o) {
    const main = U.q('.clk-sw-main', row), del = U.q('.clk-sw-del', row);
    let x = 0, open = false;
    const W = () => row.offsetWidth || 360;
    const setX = v => { x = v; main.style.transform = v ? 'translateX(' + v + 'px)' : ''; del.style.width = Math.max(0, -v) + 'px'; row.classList.toggle('sw-open', v < -2); };
    const animTo = (to, done) => NS.spring({ from: x, to, response: 0.35, damping: 1, onUpdate: setX, onDone: done });
    const ctl = {
      close() { if (open || x) { open = false; animTo(0); } },
      openIt() { open = true; animTo(-82); if (o.list) { if (o.list.openRow && o.list.openRow !== ctl) o.list.openRow.close(); o.list.openRow = ctl; } },
      remove() {
        animTo(-W(), () => {
          const h = row.offsetHeight;
          NS.tween({ from: h, to: 0, duration: 260, onUpdate: v => { row.style.height = v + 'px'; row.style.opacity = String(v / h); }, onDone: () => o.onDelete && o.onDelete() });
        });
      },
      get isOpen() { return open; }
    };
    api.pan(row, {
      axis: 'x', threshold: 8,
      filter: () => !(o.enabled && !o.enabled()),
      start() { if (o.list && o.list.openRow && o.list.openRow !== ctl) o.list.openRow.close(); this.x0 = x; },
      move(p) { let v = this.x0 + p.dx; if (v > 0) v = v * 0.2; setX(v); },
      end(p) {
        if (x < -W() * 0.62) { ctl.remove(); return; }
        if ((x < -40 && p.vx < 400) || p.vx < -500) ctl.openIt(); else { open = false; animTo(0); }
      }
    });
    del.addEventListener('click', e => { e.stopPropagation(); ctl.remove(); });
    main.addEventListener('click', e => { if (open) { e.stopPropagation(); e.preventDefault(); ctl.close(); } }, true);
    return ctl;
  };

  /* ===================== 城市与时区 ===================== */
  /* [城市, 国家/地区, IANA 时区, 拼音首字母] */
  C.CITIES = [
    ['阿布扎比', '阿拉伯联合酋长国', 'Asia/Dubai', 'A'], ['阿姆斯特丹', '荷兰', 'Europe/Amsterdam', 'A'], ['奥克兰', '新西兰', 'Pacific/Auckland', 'A'],
    ['巴黎', '法国', 'Europe/Paris', 'B'], ['北京', '中国', 'Asia/Shanghai', 'B'], ['柏林', '德国', 'Europe/Berlin', 'B'], ['波士顿', '美国', 'America/New_York', 'B'],
    ['成都', '中国', 'Asia/Shanghai', 'C'], ['重庆', '中国', 'Asia/Shanghai', 'C'], ['大阪', '日本', 'Asia/Tokyo', 'D'], ['迪拜', '阿拉伯联合酋长国', 'Asia/Dubai', 'D'],
    ['东京', '日本', 'Asia/Tokyo', 'D'], ['多伦多', '加拿大', 'America/Toronto', 'D'], ['广州', '中国', 'Asia/Shanghai', 'G'], ['杭州', '中国', 'Asia/Shanghai', 'H'],
    ['火奴鲁鲁', '美国', 'Pacific/Honolulu', 'H'], ['加德满都', '尼泊尔', 'Asia/Kathmandu', 'J'], ['旧金山', '美国', 'America/Los_Angeles', 'J'], ['开罗', '埃及', 'Africa/Cairo', 'K'],
    ['库比蒂诺', '美国', 'America/Los_Angeles', 'K'], ['雷克雅未克', '冰岛', 'Atlantic/Reykjavik', 'L'], ['里约热内卢', '巴西', 'America/Sao_Paulo', 'L'], ['伦敦', '英国', 'Europe/London', 'L'],
    ['罗马', '意大利', 'Europe/Rome', 'L'], ['洛杉矶', '美国', 'America/Los_Angeles', 'L'], ['马德里', '西班牙', 'Europe/Madrid', 'M'], ['曼谷', '泰国', 'Asia/Bangkok', 'M'],
    ['孟买', '印度', 'Asia/Kolkata', 'M'], ['墨尔本', '澳大利亚', 'Australia/Melbourne', 'M'], ['莫斯科', '俄罗斯', 'Europe/Moscow', 'M'], ['纽约', '美国', 'America/New_York', 'N'],
    ['上海', '中国', 'Asia/Shanghai', 'S'], ['深圳', '中国', 'Asia/Shanghai', 'S'], ['首尔', '韩国', 'Asia/Seoul', 'S'], ['台北', '中国台湾', 'Asia/Taipei', 'T'],
    ['温哥华', '加拿大', 'America/Vancouver', 'W'], ['乌鲁木齐', '中国', 'Asia/Urumqi', 'W'], ['悉尼', '澳大利亚', 'Australia/Sydney', 'X'], ['香港', '中国香港', 'Asia/Hong_Kong', 'X'],
    ['新德里', '印度', 'Asia/Kolkata', 'X'], ['新加坡', '新加坡', 'Asia/Singapore', 'X'], ['伊斯坦布尔', '土耳其', 'Europe/Istanbul', 'Y'], ['芝加哥', '美国', 'America/Chicago', 'Z']
  ];
  C.city = name => C.CITIES.find(c => c[0] === name);
  const fmtCache = {};
  function parts(tz, d) {
    let f = fmtCache[tz];
    if (f === undefined) {
      try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); }
      catch (e) { f = null; }
      fmtCache[tz] = f;
    }
    if (!f) return { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    const o = {};
    f.formatToParts(d).forEach(p => { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: (+o.hour) % 24, m: +o.minute, s: +o.second };
  }
  /* 某时区的"墙上时间"与相对本地的差：{ h, m, s, dayDiff, offMin } */
  C.cityNow = function (tz, now) {
    now = now || new Date();
    const p = parts(tz, now);
    const there = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.m);
    const here = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
    const dayDiff = Math.round((Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    return { h: p.h, m: p.m, s: p.s, dayDiff, offMin: Math.round((there - here) / 60000), y: p.y, mo: p.mo, d: p.d };
  };
  C.offsetLabel = function (t) {
    const day = t.dayDiff === 0 ? '今天' : t.dayDiff > 0 ? '明天' : '昨天';
    const sign = t.offMin < 0 ? '-' : '+', a = Math.abs(t.offMin), hh = Math.floor(a / 60), mm = a % 60;
    return day + '，' + sign + hh + '小时' + (mm ? mm + '分' : '');
  };

  /* ===================== 世界时钟 ===================== */
  C.world = function (host, c) {
    const { api, ui } = c;
    let list = api.store.get('world', null) || ['北京', '东京', '伦敦', '纽约', '悉尼'];
    let editing = false, page = null, listEl = null;
    const lst = { openRow: null };
    const save = () => api.store.set('world', list);
    const nav = ui.nav(host, {
      title: '世界时钟', large: true, bg: 'var(--ios-clk-bg)', cls: 'clk-pg',
      left: [{ text: '编辑', onTap: () => setEdit(!editing) }],
      right: [{ icon: 'plus', size: 25, weight: 2, onTap: addCity }],
      render(el, pg) { page = pg; listEl = U.h('<div class="clk-wc-list"></div>'); el.appendChild(listEl); paint(); }
    });
    function setEdit(v) {
      editing = v;
      if (lst.openRow) lst.openRow.close();
      page.setLeft([{ text: v ? '完成' : '编辑', bold: v, onTap: () => setEdit(!editing) }]);
      listEl.classList.toggle('editing', v);
      U.qa('.del-armed', listEl).forEach(r => r.classList.remove('del-armed'));
    }
    function rowHTML(name, i) {
      const cy = C.city(name) || [name, '', 'Asia/Shanghai'];
      return '<div class="clk-swrow clk-wc-row" data-i="' + i + '"><div class="clk-sw-act"><button class="clk-sw-del">删除</button></div><div class="clk-sw-main">' +
        '<button class="clk-ed-minus">' + NS.sf('minus-circle-fill', { size: 23, color: 'var(--ios-red)' }) + '</button>' +
        '<div class="clk-wc-l"><div class="clk-wc-sub"></div><div class="clk-wc-city">' + U.esc(cy[0]) + '</div></div>' +
        '<div class="clk-wc-t"></div><span class="clk-ed-grip">' + NS.sf('clk-grip', { size: 22, weight: 1.6 }) + '</span></div></div>';
    }
    function paint() {
      lst.openRow = null;
      if (!list.length) { listEl.innerHTML = '<div class="clk-empty">无世界时钟</div>'; return; }
      listEl.innerHTML = list.map(rowHTML).join('');
      U.qa('.clk-wc-row', listEl).forEach(row => {
        const i = +row.getAttribute('data-i');
        C.swipeRow(api, row, { list: lst, enabled: () => !editing, onDelete: () => { list.splice(i, 1); save(); paint(); } });
        U.q('.clk-ed-minus', row).addEventListener('click', e => {
          e.stopPropagation();
          const armed = row.classList.contains('del-armed');
          U.qa('.del-armed', listEl).forEach(r => r.classList.remove('del-armed'));
          if (!armed) row.classList.add('del-armed');
        });
        U.q('.clk-sw-del', row).addEventListener('click', e => {
          if (!row.classList.contains('del-armed')) return;
          e.stopPropagation();
          C.collapseRow(row, () => { list.splice(i, 1); save(); paint(); listEl.classList.toggle('editing', editing); });
        }, true);
        U.q('.clk-sw-main', row).addEventListener('click', () => { if (row.classList.contains('del-armed')) row.classList.remove('del-armed'); });
        bindReorder(row, i);
      });
      tick();
    }
    function bindReorder(row, i) {
      const grip = U.q('.clk-ed-grip', row);
      api.pan(grip, {
        axis: 'any', threshold: 1,
        filter: () => editing,
        start() { this.h = row.offsetHeight; row.classList.add('dragging'); this.to = i; },
        move(p) {
          const n = list.length, h = this.h;
          row.style.transform = 'translateY(' + U.clamp(p.dy, -i * h, (n - 1 - i) * h) + 'px)';
          const to = U.clamp(i + Math.round(p.dy / h), 0, n - 1);
          this.to = to;
          U.qa('.clk-wc-row', listEl).forEach(r => {
            const j = +r.getAttribute('data-i'); if (j === i) return;
            const shift = (to > i && j > i && j <= to) ? -h : (to < i && j < i && j >= to) ? h : 0;
            r.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
          });
        },
        end() { const to = this.to; const it = list.splice(i, 1)[0]; list.splice(to, 0, it); save(); paint(); }
      });
    }
    function tick() {
      if (!listEl) return;
      const now = new Date();
      U.qa('.clk-wc-row', listEl).forEach(row => {
        const cy = C.city(list[+row.getAttribute('data-i')]); if (!cy) return;
        const t = C.cityNow(cy[2], now);
        const s = C.offsetLabel(t), tt = U.pad(t.h) + ':' + U.pad(t.m);
        const a = U.q('.clk-wc-sub', row), b = U.q('.clk-wc-t', row);
        if (a.textContent !== s) a.textContent = s;
        if (b.textContent !== tt) b.textContent = tt;
      });
    }
    function addCity() {
      if (editing) setEdit(false);
      ui.sheet({
        cls: 'clk-city-sheet', title: '选取城市', onClose: () => api.setStatusBar(null),
        render(el, sh) {
          api.setStatusBar('light');
          const head = U.h('<div class="clk-cs-head"></div>');
          const sb = ui.searchBar({ placeholder: '搜索', mic: false, onInput: q => fill(q), onCancel: () => sh.close() });
          sb.el.classList.add('focused');
          head.appendChild(sb.el); el.appendChild(head);
          const box = U.h('<div class="clk-cs-list"></div>'); el.appendChild(box);
          function fill(q) {
            const hits = C.CITIES.filter(cy => !q || (cy[0] + cy[1]).indexOf(q) >= 0).sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0].localeCompare(b[0], 'zh'));
            let html = '', last = '';
            hits.forEach(cy => {
              if (!q && cy[3] !== last) { last = cy[3]; html += '<div class="clk-cs-sec">' + last + '</div>'; }
              html += '<div class="clk-cs-item ios-pressable" data-n="' + U.esc(cy[0]) + '">' + U.esc(cy[0]) + '，' + U.esc(cy[1]) + '</div>';
            });
            box.innerHTML = html || '<div class="clk-cs-none">无结果</div>';
          }
          fill('');
          const letters = Array.from(new Set(C.CITIES.map(cy => cy[3]))).sort();
          const idxEl = U.h('<div class="clk-cs-idx">' + letters.map(l => '<b>' + l + '</b>').join('') + '</div>');
          sh.el.appendChild(idxEl);
          U.on(idxEl, 'click', 'b', (e, b) => {
            const sec = U.qa('.clk-cs-sec', box).find(x => x.textContent === b.textContent);
            const sc = U.q('.sh-content', sh.el);
            if (sec && sc) sc.scrollTop = sec.offsetTop - head.offsetHeight;
          });
          sb.input.addEventListener('input', () => idxEl.classList.toggle('off', !!sb.input.value));
          U.on(box, 'click', '.clk-cs-item', (e, it) => {
            const n = it.getAttribute('data-n');
            if (list.indexOf(n) < 0) { list.push(n); save(); paint(); }
            sh.close();
          });
        }
      });
    }
    api.on('second', () => { if (c.visible('world')) tick(); });
    return { nav, tick, onShow: tick };
  };
})();

/* ===========================================================
   时钟（二）：闹钟——列表（睡眠|起床、其他）、开关、编辑模式、左滑删除；添加/编辑卡片页（滚轮时间、重复、标签、铃声、稍后提醒）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.clockParts;

  C.collapseRow = function (row, done) {
    const h = row.offsetHeight;
    NS.tween({ from: h, to: 0, duration: 260, onUpdate: v => { row.style.height = v + 'px'; row.style.opacity = String(v / h); }, onDone: done });
  };
  const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const ORDER = [1, 2, 3, 4, 5, 6, 0];
  C.repText = function (days) {
    const s = days.slice().sort().join(',');
    if (!days.length) return '永不';
    if (s === '1,2,3,4,5') return '工作日';
    if (s === '0,6') return '周末';
    if (days.length === 7) return '每天';
    return ORDER.filter(d => days.indexOf(d) >= 0).map(d => WD[d]).join(' ');
  };
  C.TONES = ['雷达', '顶峰', '信号', '公告', '海边', '钟声', '电路', '星座', '宇宙', '水晶', '山坡', '照耀', '夜猫子', '开场', '游戏时间', '急板', '辐射', '涟漪', '煎茶', '丝绸', '缓慢上升', '观星', '顶点', '闪烁', '振奋', '波浪'];
  const HOURS = Array.from({ length: 24 }, (_, i) => i), MINS = Array.from({ length: 60 }, (_, i) => i);

  function norm(a) { // 兼容系统服务里的默认数据（rep 字符串）
    if (!Array.isArray(a.days)) a.days = a.rep === '工作日' ? [1, 2, 3, 4, 5] : a.rep === '周末' ? [0, 6] : a.rep === '每天' ? [0, 1, 2, 3, 4, 5, 6] : [];
    if (!a.sound) a.sound = '雷达';
    if (a.snooze == null) a.snooze = true;
    if (!a.label) a.label = '闹钟';
    return a;
  }
  /* 卡片页里放一个导航栈（重复 / 铃声 可以推进去） */
  C.sheetNav = function (c, spec, o) {
    o = o || {};
    return c.ui.sheet({
      cls: 'clk-navsheet' + (o.cls ? ' ' + o.cls : ''), modal: o.modal,
      render(el, s) { s.nav = c.ui.nav(s.el, spec(s)); c.api.setStatusBar('light'); },
      onClose() { c.api.setStatusBar(null); o.onClose && o.onClose(); }
    });
  };

  C.alarms = function (host, c) {
    const { api, ui, sys } = c;
    let editing = false, page = null, listEl = null, selfSave = false;
    const lst = { openRow: null };
    const load = () => sys.clock.alarms.filter(a => a.id !== 'sleep-wake').map(a => norm(Object.assign({}, a))).sort((a, b) => (a.h * 60 + a.m) - (b.h * 60 + b.m));
    const save = list => {
      list.forEach(a => { const t = C.repText(a.days); a.rep = t === '永不' ? '' : t; });
      const sw = sys.clock.alarms.find(a => a.id === 'sleep-wake');
      if (sw && !list.some(a => a.id === 'sleep-wake')) list.push(sw);
      selfSave = true; sys.clock.setAlarms(list); selfSave = false;
    };
    const nav = ui.nav(host, {
      title: '闹钟', large: true, bg: 'var(--ios-clk-bg)', cls: 'clk-pg',
      left: [{ text: '编辑', onTap: () => setEdit(!editing) }],
      right: [{ icon: 'plus', size: 25, weight: 2, onTap: () => edit(null) }],
      render(el, pg) { page = pg; listEl = U.h('<div class="clk-al-list"></div>'); el.appendChild(listEl); paint(); }
    });
    function setEdit(v) {
      editing = v;
      if (lst.openRow) lst.openRow.close();
      page.setLeft([{ text: v ? '完成' : '编辑', bold: v, onTap: () => setEdit(!editing) }]);
      listEl.classList.toggle('editing', v);
      U.qa('.del-armed', listEl).forEach(r => r.classList.remove('del-armed'));
    }
    function subText(a) { return a.label + (a.days.length ? '，' + C.repText(a.days) : ''); }
    function paint() {
      if (!listEl) return;
      lst.openRow = null;
      const list = load().filter(a => a.id !== 'sleep-wake');
      listEl.innerHTML = '<div class="clk-al-sec">' + NS.sf('clk-bed', { size: 22 }) + '<span>睡眠 | 起床</span></div>' +
        C.sleepHTML(sys) +
        (list.length ? '<div class="clk-al-sec clk-al-sec2"><span>其他</span></div>' : '') +
        list.map(a => '<div class="clk-swrow clk-al-row' + (a.on ? '' : ' off') + '" data-id="' + a.id + '"><div class="clk-sw-act"><button class="clk-sw-del">删除</button></div><div class="clk-sw-main">' +
          '<button class="clk-ed-minus">' + NS.sf('minus-circle-fill', { size: 23, color: 'var(--ios-red)' }) + '</button>' +
          '<div class="clk-al-l"><div class="clk-al-t">' + U.pad(a.h) + ':' + U.pad(a.m) + '</div><div class="clk-al-sub">' + U.esc(subText(a)) + '</div></div>' +
          '<span class="clk-al-tg"></span><span class="clk-al-chev">' + NS.sf('chevron-right', { size: 14, weight: 3 }) + '</span></div></div>').join('');
      C.bindSleep(c, listEl, paint);
      U.qa('.clk-al-row', listEl).forEach(row => {
        const id = row.getAttribute('data-id');
        const a = list.find(x => x.id === id);
        const tg = ui.toggle(a.on, v => {
          const l = load(); const x = l.find(y => y.id === id); if (!x) return;
          x.on = v; save(l); row.classList.toggle('off', !v);
        });
        U.q('.clk-al-tg', row).appendChild(tg.el);
        const del = () => { save(load().filter(x => x.id !== id)); paint(); };
        C.swipeRow(api, row, { list: lst, enabled: () => !editing, onDelete: del });
        U.q('.clk-ed-minus', row).addEventListener('click', e => {
          e.stopPropagation();
          const armed = row.classList.contains('del-armed');
          U.qa('.del-armed', listEl).forEach(r => r.classList.remove('del-armed'));
          if (!armed) row.classList.add('del-armed');
        });
        U.q('.clk-sw-del', row).addEventListener('click', e => { if (row.classList.contains('del-armed')) { e.stopPropagation(); C.collapseRow(row, del); } }, true);
        U.q('.clk-sw-main', row).addEventListener('click', e => {
          if (e.target.closest('.ios-switch, .clk-ed-minus')) return;
          if (row.classList.contains('del-armed')) { row.classList.remove('del-armed'); return; }
          edit(a);
        });
      });
    }
    api.on('alarms', () => { if (!selfSave) paint(); });

    /* ---------- 添加 / 编辑 ---------- */
    function edit(src) {
      const isNew = !src, now = new Date();
      const a = src ? norm(JSON.parse(JSON.stringify(src))) : { id: U.uid('al'), h: now.getHours(), m: now.getMinutes(), label: '闹钟', on: true, days: [], sound: '雷达', snooze: true };
      let root = null, wheel = null;
      return C.sheetNav(c, s => ({
        title: isNew ? '添加闹钟' : '编辑闹钟', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg',
        left: [{ text: '取消', onTap: () => s.close() }],
        right: [{ text: '存储', bold: true, onTap: () => {
          const v = wheel.get(); a.h = v[0]; a.m = v[1]; a.on = true;
          const inp = U.q('.clk-al-lbl', root.content); a.label = (inp && inp.value.trim()) || '闹钟';
          const l = load().filter(x => x.id !== a.id); l.push(a); save(l); paint(); s.close();
        } }],
        render(el, pg) { root = pg; build(el, s); },
        onShow() { if (root) refreshRows(); }
      }));
      function build(el, s) {
        wheel = C.wheel(c.api, {
          columns: [{ values: HOURS, fmt: U.pad, loop: true, pad: 18 }, { values: MINS, fmt: U.pad, loop: true, align: 'left', pad: 18 }],
          value: [a.h, a.m]
        });
        const wb = U.h('<div class="clk-al-wheel"></div>'); wb.appendChild(wheel.el); el.appendChild(wb);
        el.appendChild(ui.group({ cls: 'clk-al-grp', rows: [
          { title: '重复', value: C.repText(a.days), chevron: true, id: 'rep', onTap: () => repeatPage() },
          { title: '标签', html: '<input class="clk-al-lbl" type="text" placeholder="闹钟" value="' + U.esc(a.label === '闹钟' ? '' : a.label) + '">', id: 'lbl' },
          { title: '提醒铃声', value: a.sound, chevron: true, id: 'snd', onTap: () => tonePage() },
          { title: '稍后提醒', toggle: { on: a.snooze, onChange: v => { a.snooze = v; } } }
        ] }));
        if (!isNew) {
          el.appendChild(ui.group({ cls: 'clk-al-grp', rows: [{ title: '删除闹钟', danger: true, center: true, onTap: () => { save(load().filter(x => x.id !== a.id)); paint(); s.close(); } }] }));
        }
      }
      function refreshRows() {
        const r1 = U.q('[data-id="rep"] .row-value', root.content), r2 = U.q('[data-id="snd"] .row-value', root.content);
        if (r1) r1.textContent = C.repText(a.days);
        if (r2) r2.textContent = a.sound;
      }
      function repeatPage() {
        root.nav.push({
          title: '重复', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg', backTitle: '返回',
          render(el) {
            const g = ui.group({ cls: 'clk-al-grp', rows: ORDER.map(d => ({ title: '每' + WD[d], cls: 'clk-tone' + (a.days.indexOf(d) >= 0 ? ' on' : ''), onTap: (e, rowEl) => {
              const i = a.days.indexOf(d); if (i >= 0) a.days.splice(i, 1); else a.days.push(d);
              rowEl.classList.toggle('on', a.days.indexOf(d) >= 0);
            } })) });
            U.qa('.clk-tone', g).forEach(r => U.q('.row-right', r).insertAdjacentHTML('beforeend', '<span class="clk-rep-ck">' + NS.sf('checkmark', { size: 18, weight: 2.6 }) + '</span>'));
            el.appendChild(g);
          }
        });
      }
      function tonePage() {
        root.nav.push({
          title: '提醒铃声', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg', backTitle: '返回',
          render(el) { C.toneList(ui, el, a.sound, v => { a.sound = v; }); }
        });
      }
    }
    return { nav, onShow() {}, newAlarm: () => edit(null) };
  };

  /* 铃声列表（闹钟 / 计时器共用）：左侧打勾 */
  C.toneList = function (ui, el, cur, onPick, extra, sys) {
    sys = sys || NS.current;
    const rows = (extra || []).concat(C.TONES.map((t, i) => (i === 0 ? t + '（默认）' : t))).concat(['无']);
    const g = ui.group({ cls: 'clk-al-grp clk-tones', header: '铃声', rows: rows.map(t => ({ title: t, cls: 'clk-tone' + (t.replace('（默认）', '') === cur ? ' on' : ''), onTap: (e, r) => {
      U.qa('.clk-tone', g).forEach(x => x.classList.remove('on')); r.classList.add('on'); onPick(t.replace('（默认）', ''));
      const nm = t.replace('（默认）', '');
      if (sys && sys.tones) { if (nm === '无' || nm === '停止播放') sys.tones.stop(); else sys.tones.preview(nm); }
    } })) });
    U.qa('.clk-tone', g).forEach(r => r.insertAdjacentHTML('afterbegin', '<span class="clk-tone-ck">' + NS.sf('checkmark', { size: 17, weight: 2.6 }) + '</span>'));
    el.appendChild(g);
    return g;
  };
})();

/* ===========================================================
   时钟（三）：秒表——数字页 / 模拟表盘页（左右滑，页码点在两个圆钮之间）、计次列表（最快绿、最慢红）
   计时本体在系统服务 sys.clock.sw 里跑，这里只负责显示
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.clockParts;
  const f2 = n => (n < 10 ? '0' : '') + n;
  C.fmtCS = function (ms) {
    ms = Math.max(0, ms);
    const cs = Math.floor(ms / 10) % 100, s = Math.floor(ms / 1000) % 60, m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000);
    return (h ? h + ':' + f2(m % 60) : f2(m)) + ':' + f2(s) + '.' + f2(cs);
  };

  /* 模拟表盘（SVG 200×200）：240 条刻度、5 秒一个数字、上方 30 分钟小表盘、下方数字读数 */
  function dialSVG() {
    let s = '<svg class="clk-dial" viewBox="0 0 200 200" aria-hidden="true">';
    for (let i = 0; i < 240; i++) {
      const a = i / 240 * Math.PI * 2, big = i % 20 === 0, sec = i % 4 === 0;
      const r1 = 97, r2 = big ? 88 : sec ? 90.5 : 92.5;
      const x1 = 100 + Math.sin(a) * r1, y1 = 100 - Math.cos(a) * r1, x2 = 100 + Math.sin(a) * r2, y2 = 100 - Math.cos(a) * r2;
      s += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" class="' + (big || sec ? 'tk-a' : 'tk-b') + '" stroke-width="' + (big ? 1.1 : sec ? .7 : .5) + '"/>';
    }
    for (let k = 1; k <= 12; k++) {
      const a = k / 12 * Math.PI * 2;
      s += '<text x="' + (100 + Math.sin(a) * 79).toFixed(2) + '" y="' + (100 - Math.cos(a) * 79 + 3.6).toFixed(2) + '" class="num">' + (k * 5) + '</text>';
    }
    // 小表盘（分钟，30 格）
    const cx = 100, cy = 63, r = 21;
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, big = i % 10 === 0, mid = i % 2 === 0;
      const r2 = big ? r - 4.2 : mid ? r - 2.8 : r - 1.8;
      s += '<line x1="' + (cx + Math.sin(a) * r).toFixed(2) + '" y1="' + (cy - Math.cos(a) * r).toFixed(2) + '" x2="' + (cx + Math.sin(a) * r2).toFixed(2) + '" y2="' + (cy - Math.cos(a) * r2).toFixed(2) + '" class="' + (mid ? 'tk-a' : 'tk-b') + '" stroke-width="' + (big ? .7 : .45) + '"/>';
    }
    [[30, 0], [10, 1 / 3], [20, 2 / 3]].forEach(([t, f]) => {
      const a = f * Math.PI * 2;
      s += '<text x="' + (cx + Math.sin(a) * 12.4).toFixed(2) + '" y="' + (cy - Math.cos(a) * 12.4 + 2).toFixed(2) + '" class="num sm">' + t + '</text>';
    });
    s += '<text x="100" y="137" class="dig">00:00.00</text>';
    s += '<g class="h-min"><line x1="' + cx + '" y1="' + (cy + 3) + '" x2="' + cx + '" y2="' + (cy - r + 1) + '" stroke-width="1.3"/><circle cx="' + cx + '" cy="' + cy + '" r="1.6"/></g>';
    s += '<g class="h-lap"><line x1="100" y1="116" x2="100" y2="4" stroke-width="1.2"/></g>';
    s += '<g class="h-sec"><line x1="100" y1="116" x2="100" y2="4" stroke-width="1.2"/><circle cx="100" cy="100" r="3.6"/><circle cx="100" cy="100" r="1.3" class="hole"/></g>';
    return s + '</svg>';
  }

  C.stopwatch = function (host, c) {
    const { api, sys } = c;
    const sw = sys.clock.sw;
    const root = U.h('<div class="clk-sw">' +
      '<div class="clk-sw-pages ios-hscroll" data-snap data-norubber><div class="clk-sw-strip">' +
      '<div class="clk-sw-pg"><div class="clk-sw-digits">00:00.00</div></div>' +
      '<div class="clk-sw-pg clk-sw-pg2">' + dialSVG() + '</div></div></div>' +
      '<div class="clk-sw-ctl">' + C.roundBtn('gray', '计次', 'lap', 'is-dis') + '<div class="clk-dots"><i class="on"></i><i></i></div>' + C.roundBtn('green', '启动', 'start') + '</div>' +
      '<div class="clk-sw-laps ios-scroll"><div class="clk-sw-lapin"></div></div></div>');
    host.appendChild(root);
    const pages = U.q('.clk-sw-pages', root), digits = U.q('.clk-sw-digits', root), lapIn = U.q('.clk-sw-lapin', root);
    const bL = U.q('[data-act=lap]', root), bR = U.q('[data-act=start]', root), dots = U.qa('.clk-dots i', root);
    const svg = U.q('.clk-dial', root), hSec = U.q('.h-sec', svg), hMin = U.q('.h-min', svg), hLap = U.q('.h-lap', svg), dig = U.q('.dig', svg);
    let raf = 0, lastLapSig = '', page = 0;

    pages.addEventListener('scroll', () => {
      const p = Math.round(pages.scrollLeft / Math.max(1, pages.clientWidth));
      if (p !== page) { page = p; dots.forEach((d, i) => d.classList.toggle('on', i === p)); paintTime(); }
    }, { passive: true });
    U.q('.clk-dots', root).addEventListener('click', () => pages.scrollTo({ left: page ? 0 : pages.clientWidth, behavior: 'smooth' }));

    function paintButtons(st) {
      if (st.running) { C.setRoundBtn(bL, 'gray', '计次', 'lap'); bL.classList.remove('is-dis'); C.setRoundBtn(bR, 'red', '停止', 'stop'); }
      else if (st.elapsed > 0) { C.setRoundBtn(bL, 'gray', '复位', 'reset'); bL.classList.remove('is-dis'); C.setRoundBtn(bR, 'green', '启动', 'start'); }
      else { C.setRoundBtn(bL, 'gray', '计次', 'lap'); bL.classList.add('is-dis'); C.setRoundBtn(bR, 'green', '启动', 'start'); }
    }
    function paintLaps(st) {
      const laps = st.laps; // 最新在前，存的是累计时间
      const durs = laps.map((t, i) => t - (laps[i + 1] || 0));
      const sig = laps.join(',') + '|' + (st.elapsed > 0 || st.running ? 1 : 0);
      if (sig === lastLapSig) return;
      lastLapSig = sig;
      let mn = -1, mx = -1;
      if (durs.length >= 2) { mn = durs.indexOf(Math.min.apply(null, durs)); mx = durs.indexOf(Math.max.apply(null, durs)); }
      const cur = (st.elapsed > 0 || st.running) ? '<div class="clk-lap cur"><span>计次 ' + (laps.length + 1) + '</span><b class="clk-lap-cur"></b></div>' : '';
      lapIn.innerHTML = cur + durs.map((d, i) => '<div class="clk-lap' + (i === mn ? ' fast' : i === mx ? ' slow' : '') + '"><span>计次 ' + (laps.length - i) + '</span><b>' + C.fmtCS(d) + '</b></div>').join('');
    }
    function paintTime() {
      const el = sw.elapsed(), st = sw.state();
      digits.textContent = C.fmtCS(el);
      const curEl = U.q('.clk-lap-cur', lapIn);
      const lapStart = st.laps[0] || 0;
      if (curEl) curEl.textContent = C.fmtCS(el - lapStart);
      if (page === 1) {
        hSec.setAttribute('transform', 'rotate(' + ((el / 1000) % 60 * 6).toFixed(2) + ' 100 100)');
        hMin.setAttribute('transform', 'rotate(' + ((el / 60000) % 30 * 12).toFixed(2) + ' 100 63)');
        hLap.style.display = st.laps.length ? '' : 'none';
        hLap.setAttribute('transform', 'rotate(' + (((el - lapStart) / 1000) % 60 * 6).toFixed(2) + ' 100 100)');
        dig.textContent = C.fmtCS(el);
      }
    }
    function loop() {
      raf = 0;
      paintTime();
      if (sw.state().running && c.visible('stopwatch') && c.active()) raf = requestAnimationFrame(loop);
    }
    function sync() {
      const st = sw.state();
      paintButtons(st); paintLaps(st); paintTime();
      if (st.running && !raf) raf = requestAnimationFrame(loop);
    }
    U.on(root, 'click', '.clk-rbtn', (e, b) => {
      if (b.classList.contains('is-dis')) return;
      const a = b.getAttribute('data-act');
      NS.haptic(6);
      if (a === 'start') sw.start(); else if (a === 'stop') sw.stop(); else if (a === 'lap') sw.lap(); else if (a === 'reset') sw.reset();
    });
    api.on('stopwatch', sync);
    sync();
    return {
      onShow() { lastLapSig = ''; sync(); },
      onHide() { if (raf) cancelAnimationFrame(raf); raf = 0; },
      start() { if (!sw.state().running) sw.start(); }
    };
  };
})();

/* ===========================================================
   时钟（四）：计时器——时/分/秒滚轮、取消/开始圆钮、标签、计时结束时（铃声卡片页）、最近项目；
   运行中：圆环进度倒计时 + 结束时刻 + 暂停/继续。计时本体在系统服务 sys.clock.timer（灵动岛、结束通知都在服务里）
   以及应用定义（标签栏、快捷操作）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.clockParts;
  const range = n => Array.from({ length: n }, (_, i) => i);

  C.durLabel = function (ms) {
    const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    return ((h ? h + '小时' : '') + (m ? m + '分钟' : '') + (s ? s + '秒' : '')) || '0秒';
  };
  C.fmtTimer = function (ms, lead) {
    const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    return h ? h + ':' + U.pad(m) + ':' + U.pad(s) : (lead ? U.pad(m) : m) + ':' + U.pad(s);
  };

  C.timer = function (host, c) {
    const { api, ui, sys } = c;
    const tm = sys.clock.timer;
    let last = api.store.get('timerLast', [0, 5, 0]);
    let tone = api.store.get('timerTone', '雷达');
    let recents = api.store.get('timerRecents', null) || [{ ms: 15 * 60e3, label: '' }, { ms: 3 * 60e3, label: '煮鸡蛋' }, { ms: 25 * 60e3, label: '专注' }];
    const RING = 300, RR = 146, CIRC = 2 * Math.PI * RR;
    const root = U.h('<div class="clk-tm ios-scroll"><div class="clk-tm-in">' +
      '<div class="clk-tm-top"><div class="clk-tm-setup"></div>' +
      '<div class="clk-tm-run"><svg class="clk-ring" viewBox="0 0 ' + RING + ' ' + RING + '"><circle class="trk" cx="150" cy="150" r="' + RR + '"/><circle class="prg" cx="150" cy="150" r="' + RR + '" stroke-dasharray="' + CIRC.toFixed(2) + ' ' + CIRC.toFixed(2) + '" transform="rotate(-90 150 150)"/></svg>' +
      '<div class="clk-tm-mid"><div class="clk-tm-time">0:00</div><div class="clk-tm-end">' + NS.sf('clk-bell-fill', { size: 15 }) + '<span></span></div></div></div></div>' +
      '<div class="clk-tm-ctl">' + C.roundBtn('gray', '取消', 'cancel', 'is-dis') + C.roundBtn('green', '开始', 'start') + '</div>' +
      '<div class="clk-tm-grp"></div><div class="clk-tm-rec"></div></div></div>');
    host.appendChild(root);
    const top = U.q('.clk-tm-top', root), timeEl = U.q('.clk-tm-time', root), endEl = U.q('.clk-tm-end', root), endT = U.q('.clk-tm-end span', root);
    const prg = U.q('.prg', root), bL = U.q('[data-act=cancel]', root), bR = U.q('[data-act=start]', root);
    const wheel = C.wheel(api, {
      height: 216, rowH: 32,
      columns: [
        { values: range(24), loop: true, label: '小时', pad: '56%', labelX: '47%' },
        { values: range(60), loop: true, label: '分钟', pad: '56%', labelX: '47%' },
        { values: range(60), loop: true, label: '秒', pad: '56%', labelX: '47%' }
      ],
      value: last, onChange: v => { last = v; api.store.set('timerLast', v); paintBtns(); }
    });
    wheel.el.classList.add('clk-tm-wheel');
    U.q('.clk-tm-setup', root).appendChild(wheel.el);
    const grp = ui.group({ cls: 'clk-tm-rows', rows: [
      { title: '标签', html: '<input class="clk-tm-lbl" type="text" placeholder="计时器" value="' + U.esc(api.store.get('timerLabel', '')) + '">' },
      { title: '计时结束时', value: tone, chevron: true, id: 'tone', onTap: chooseTone }
    ] });
    U.q('.clk-tm-grp', root).appendChild(grp);
    const lbl = U.q('.clk-tm-lbl', grp);
    lbl.addEventListener('change', () => api.store.set('timerLabel', lbl.value.trim()));
    let raf = 0, mode = '';

    const durMs = () => (last[0] * 3600 + last[1] * 60 + last[2]) * 1000;
    function setMode(m) {
      if (m === mode) return;
      mode = m;
      top.classList.toggle('running', m !== 'setup');
    }
    function paintBtns() {
      const st = tm.state();
      if (!st.running) { C.setRoundBtn(bL, 'gray', '取消', 'cancel'); bL.classList.add('is-dis'); C.setRoundBtn(bR, 'green', '开始', 'start'); bR.classList.toggle('is-dis', durMs() === 0); }
      else { bL.classList.remove('is-dis'); bR.classList.remove('is-dis'); if (st.paused) C.setRoundBtn(bR, 'green', '继续', 'resume'); else C.setRoundBtn(bR, 'orange', '暂停', 'pause'); }
    }
    function paintRun() {
      const st = tm.state();
      if (!st.running) return;
      const p = st.total ? U.clamp(st.remain / st.total, 0, 1) : 0;
      prg.setAttribute('stroke-dashoffset', (-(1 - p) * CIRC).toFixed(2));
      const t = C.fmtTimer(st.remain, true);
      if (timeEl.textContent !== t) { timeEl.textContent = t; timeEl.classList.toggle('long', t.length > 5); }
      const end = new Date(Date.now() + st.remain), et = U.pad(end.getHours()) + ':' + U.pad(end.getMinutes());
      if (endT.textContent !== et) endT.textContent = et;
      endEl.classList.toggle('paused', st.paused);
    }
    function loop() {
      raf = 0; paintRun();
      const st = tm.state();
      if (st.running && !st.paused && c.visible('timer')) raf = requestAnimationFrame(loop);
    }
    function sync() {
      const st = tm.state();
      setMode(st.running ? 'run' : 'setup');
      paintBtns(); paintRun();
      if (st.running && !st.paused && !raf) raf = requestAnimationFrame(loop);
    }
    function start(ms, label) {
      if (!ms) return;
      label = label || lbl.value.trim();
      tm.start(ms, label || '计时器');
      recents = recents.filter(r => !(r.ms === ms && (r.label || '') === (label || '')));
      recents.unshift({ ms, label: label || '' });
      recents = recents.slice(0, 8);
      api.store.set('timerRecents', recents);
      paintRecents();
    }
    U.on(U.q('.clk-tm-ctl', root), 'click', '.clk-rbtn', (e, b) => {
      if (b.classList.contains('is-dis')) return;
      const a = b.getAttribute('data-act');
      NS.haptic(6);
      if (a === 'start') start(durMs());
      else if (a === 'cancel') tm.cancel();
      else if (a === 'pause') tm.pause();
      else if (a === 'resume') tm.resume();
    });

    /* 最近项目 */
    const recEl = U.q('.clk-tm-rec', root), lst = { openRow: null };
    function paintRecents() {
      lst.openRow = null;
      if (!recents.length) { recEl.innerHTML = ''; return; }
      recEl.innerHTML = '<div class="clk-rec-h">最近项目</div><div class="clk-rec-list">' + recents.map((r, i) =>
        '<div class="clk-swrow clk-rec-row" data-i="' + i + '"><div class="clk-sw-act"><button class="clk-sw-del">删除</button></div><div class="clk-sw-main">' +
        '<div class="clk-rec-l"><div class="clk-rec-t">' + C.fmtTimer(r.ms) + '</div><div class="clk-rec-sub">' + U.esc(r.label || C.durLabel(r.ms)) + '</div></div>' +
        '<button class="clk-rec-play">' + NS.sf('clk-play-small', { size: 20 }) + '</button></div></div>').join('') + '</div>';
      U.qa('.clk-rec-row', recEl).forEach(row => {
        const i = +row.getAttribute('data-i');
        C.swipeRow(api, row, { list: lst, onDelete: () => { recents.splice(i, 1); api.store.set('timerRecents', recents); paintRecents(); } });
        U.q('.clk-rec-play', row).addEventListener('click', e => { e.stopPropagation(); const r = recents[i]; start(r.ms, r.label); });
      });
    }
    paintRecents();

    /* 计时结束时：铃声卡片页（取消 / 设定） */
    function chooseTone() {
      let pick = tone;
      C.sheetNav(c, s => ({
        title: '计时结束时', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg',
        left: [{ text: '取消', onTap: () => s.close() }],
        right: [{ text: '设定', bold: true, onTap: () => {
          tone = pick; api.store.set('timerTone', tone);
          const v = U.q('[data-id="tone"] .row-value', grp); if (v) v.textContent = tone;
          s.close();
        } }],
        render(el) { C.toneList(ui, el, tone, v => { pick = v; }, ['停止播放']); }
      }));
    }

    api.on('timer', sync);
    sync();
    return {
      onShow() { sync(); },
      onHide() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    };
  };

  /* ===================== 应用定义 ===================== */
  NS.defineApp({
    id: 'clock', name: '时钟', icon: 'clock', category: 'util', statusBar: 'auto', bg: 'var(--ios-bg)',
    shortcuts: [
      { title: '创建闹钟', icon: 'alarm-fill', action: 'new-alarm' },
      { title: '启动秒表', icon: 'stopwatch', action: 'stopwatch' },
      { title: '启动计时器', icon: 'timer', action: 'timer' }
    ],
    render(view, api) {
      const root = U.h('<div class="clk"></div>');
      view.appendChild(root);
      let tabs = null;
      const parts = {};
      const c = {
        api, ui: api.ui, sys: api.sys,
        active: () => api.isActive(),
        visible: id => !!tabs && tabs.selected === id && api.isActive()
      };
      const showPart = id => {
        Object.keys(parts).forEach(k => { if (k !== id && parts[k].onHide) parts[k].onHide(); });
        if (parts[id] && parts[id].onShow) parts[id].onShow();
      };
      tabs = api.ui.tabs(root, [
        { id: 'world', title: '世界时钟', icon: 'globe', iconSize: 26, render: el => (parts.world = C.world(el, c)).nav },
        { id: 'alarm', title: '闹钟', icon: 'clk-alarm', render: el => (parts.alarm = C.alarms(el, c)).nav },
        { id: 'stopwatch', title: '秒表', icon: 'clk-stopwatch', render: el => { parts.stopwatch = C.stopwatch(el, c); } },
        { id: 'timer', title: '计时器', icon: 'clk-timer', render: el => { parts.timer = C.timer(el, c); } }
      ], { selected: 'world', persist: true, onChange: id => showPart(id) });
      return {
        onShow(params) { if (params && params.tab) tabs.select(params.tab); showPart(tabs.selected); },
        onHide() { Object.keys(parts).forEach(k => parts[k].onHide && parts[k].onHide()); },
        onAction(a) {
          if (a === 'new-alarm') { tabs.select('alarm'); parts.alarm.newAlarm(); }
          else if (a === 'stopwatch') { tabs.select('stopwatch'); parts.stopwatch.start(); }
          else if (a === 'timer') tabs.select('timer');
        }
      };
    }
  });
})();

/* ===========================================================
   时钟（五）：睡眠 | 起床——睡眠计划（就寝/起床时间、日期、就寝提醒、起床铃声）
   起床闹钟是 sys.clock.alarms 里 id 为 'sleep-wake' 的闹钟（sleep:true），由 shell/alarm.js 统一响铃
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.clockParts;
  const HOURS = Array.from({ length: 24 }, (_, i) => i), MINS = Array.from({ length: 12 }, (_, i) => i * 5);
  C.sleepPlan = sys => sys.store.get('sleepPlan', null);
  /* 睡眠区块的 HTML（列表顶部） */
  C.sleepHTML = function (sys) {
    const p = C.sleepPlan(sys);
    if (!p) return '<div class="clk-al-sleep"><span>无闹钟</span><button class="clk-pill" data-sleep="set">设定</button></div>';
    const dur = ((p.wh * 60 + p.wm) - (p.bh * 60 + p.bm) + 1440) % 1440;
    return '<div class="clk-al-sleep clk-sl-on' + (p.on ? '' : ' off') + '"><div class="clk-sl-l"><div class="clk-al-t">' + U.pad(p.wh) + ':' + U.pad(p.wm) + '</div>' +
      '<div class="clk-al-sub">起床 · ' + U.esc(C.repText(p.days)) + ' · 睡眠 ' + Math.floor(dur / 60) + ' 小时' + (dur % 60 ? ' ' + dur % 60 + ' 分钟' : '') + '</div></div>' +
      '<span class="clk-sl-tg"></span><button class="clk-pill" data-sleep="set">更改</button></div>';
  };
  /* 把睡眠计划同步成一个起床闹钟 */
  C.syncSleep = function (sys, p) {
    const list = sys.clock.alarms.filter(a => a.id !== 'sleep-wake');
    if (p) list.push({ id: 'sleep-wake', sleep: true, h: p.wh, m: p.wm, label: '起床', on: !!p.on, days: p.days.slice(), sound: p.sound || '雷达', snooze: true, rep: C.repText(p.days) });
    sys.clock.setAlarms(list);
  };
  C.bindSleep = function (c, listEl, repaint) {
    const { sys, ui } = c;
    const p = C.sleepPlan(sys);
    const tgHost = U.q('.clk-sl-tg', listEl);
    if (tgHost && p) tgHost.appendChild(ui.toggle(p.on, v => { p.on = v; sys.store.set('sleepPlan', p); C.syncSleep(sys, p); repaint(); }).el);
    U.qa('[data-sleep]', listEl).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); C.editSleep(c, repaint); }));
  };
  C.editSleep = function (c, repaint) {
    const { sys, ui } = c;
    const p = Object.assign({ on: true, bh: 23, bm: 0, wh: 7, wm: 0, days: [1, 2, 3, 4, 5], remind: true, sound: '雷达' }, C.sleepPlan(sys) || {});
    let wb = null, ww = null, root = null;
    const isNew = !C.sleepPlan(sys);
    C.sheetNav(c, s => ({
      title: '睡眠计划', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg',
      left: [{ text: '取消', onTap: () => s.close() }],
      right: [{ text: '完成', bold: true, onTap: () => {
        const b = wb.get(), w = ww.get();
        p.bh = b[0]; p.bm = b[1]; p.wh = w[0]; p.wm = w[1]; p.on = true;
        sys.store.set('sleepPlan', p); C.syncSleep(sys, p); repaint(); s.close();
        c.api.toast('起床闹钟：' + U.pad(p.wh) + ':' + U.pad(p.wm));
      } }],
      render(el, pg) {
        root = pg;
        const mk = (label, ic, h, m) => {
          const w = C.wheel(c.api, { columns: [{ values: HOURS, fmt: U.pad, loop: true, pad: 18 }, { values: MINS, fmt: U.pad, loop: true, align: 'left', pad: 18 }], value: [h, Math.round(m / 5) * 5 % 60] });
          const box = U.h('<div class="clk-sl-box"><div class="clk-sl-h">' + NS.sf(ic, { size: 18 }) + '<span>' + label + '</span></div><div class="clk-al-wheel clk-sl-wheel"></div></div>');
          U.q('.clk-sl-wheel', box).appendChild(w.el); el.appendChild(box);
          return w;
        };
        wb = mk('就寝', 'moon-fill', p.bh, p.bm);
        ww = mk('起床', 'alarm-fill', p.wh, p.wm);
        const WD = ['日', '一', '二', '三', '四', '五', '六'];
        const days = U.h('<div class="clk-sl-days">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button data-d="' + d + '" class="' + (p.days.indexOf(d) >= 0 ? 'on' : '') + '">' + WD[d] + '</button>').join('') + '</div>');
        U.on(days, 'click', 'button', (e, b) => { const d = +b.getAttribute('data-d'); const i = p.days.indexOf(d); if (i >= 0) p.days.splice(i, 1); else p.days.push(d); b.classList.toggle('on', i < 0); });
        el.appendChild(U.h('<div class="clk-sl-cap">日期</div>')); el.appendChild(days);
        el.appendChild(ui.group({ cls: 'clk-al-grp', rows: [
          { title: '就寝提醒', subtitle: '就寝前 15 分钟发通知', toggle: { on: p.remind, onChange: v => { p.remind = v; } } },
          { title: '起床铃声', value: p.sound, chevron: true, id: 'slsnd', onTap: () => root.nav.push({ title: '起床铃声', bg: 'var(--ios-clk-sheet-bg)', cls: 'clk-sheetpg', backTitle: '返回',
            render(e2) { C.toneList(ui, e2, p.sound, v => { p.sound = v; const r = U.q('[data-id="slsnd"] .row-value', root.content); if (r) r.textContent = v; }, null, sys); } }) }
        ] }));
        if (!isNew) el.appendChild(ui.group({ cls: 'clk-al-grp', rows: [{ title: '删除睡眠计划', danger: true, center: true, onTap: () => { sys.store.del('sleepPlan'); C.syncSleep(sys, null); repaint(); s.close(); } }] }));
      }
    }));
  };
})();
