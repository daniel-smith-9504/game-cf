/* ===========================================================
   macOS 应用 · 通讯录 + 共享联系人库
   NS.people(S) → { all(), get(id), find(q), save(c), remove(id), initial(name), avatar(c, size), me }
   信息、邮件、FaceTime 通话共用这份数据（S.appStore('contacts')，变化时 S.emit('people')）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, uid } = OSSim.u;

  /* 中文名按拼音首字母分节：用 zh-CN 排序规则和每个字母的边界字比较 */
  const BOUND = '阿八嚓哒妸发旮哈讥咔垃妈拏噢妑七呥扨它穵夕丫帀', LET = 'ABCDEFGHJKLMNOPQRSTWXYZ';
  const col = new Intl.Collator('zh-CN');
  function initial(name) {
    const c = String(name || '').trim()[0] || '#';
    if (/[a-z]/i.test(c)) return c.toUpperCase();
    if (!/[一-龥]/.test(c)) return '#';
    let r = '#';
    for (let i = 0; i < BOUND.length; i++) { if (col.compare(c, BOUND[i]) >= 0) r = LET[i]; else break; }
    return r;
  }
  NS.pyInitial = initial;
  const GRADS = [['#a8adb8', '#858b97'], ['#f5a3a3', '#e0717a'], ['#9fc7f5', '#5d97e6'], ['#b5e0a5', '#6cbf68'], ['#f7cf8c', '#ee9f45'], ['#d3b3f2', '#a476e0']];
  NS.monogram = function (name, size, colorIdx) {
    const s = size || 40, n = String(name || '?').trim();
    const txt = /^[a-z]/i.test(n) ? n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() : n.slice(0, 1);
    const g = GRADS[colorIdx == null ? 0 : colorIdx % GRADS.length], id = 'mg' + Math.random().toString(36).slice(2, 7);
    return '<svg class="mx-mono" width="' + s + '" height="' + s + '" viewBox="0 0 40 40"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient></defs><circle cx="20" cy="20" r="20" fill="url(#' + id + ')"/><text x="20" y="' + (txt.length > 1 ? 25.5 : 26.5) + '" text-anchor="middle" font-size="' + (txt.length > 1 ? 15 : 17) + '" font-weight="500" fill="#fff" font-family="-apple-system,\'OSSim Inter\',\'PingFang SC\',sans-serif">' + esc(txt) + '</text></svg>';
  };

  function seed() {
    const c = (name, o) => Object.assign({ id: uid('c'), name, phones: [], emails: [], address: '', company: '', group: 'friends', note: '', birthday: '', color: 0 }, o);
    return [
      c('妈妈', { phones: [['手机', '+86 138 0013 8000']], address: '江苏省苏州市姑苏区平江路 88 号', group: 'family', color: 1, fav: true }),
      c('爸爸', { phones: [['手机', '+86 139 0013 9000']], address: '江苏省苏州市姑苏区平江路 88 号', group: 'family', color: 2 }),
      c('王小明', { phones: [['手机', '+86 136 1234 5678']], emails: [['工作', 'xiaoming.wang@example.com']], company: '星河科技 · 产品经理', group: 'work', color: 2, birthday: '5月12日' }),
      c('李华', { phones: [['手机', '+86 137 2233 4455']], emails: [['个人', 'lihua@example.com']], group: 'friends', color: 3 }),
      c('张伟', { phones: [['手机', '+86 135 8899 0011']], emails: [['工作', 'zhangwei@example.com']], company: '星河科技 · 设计师', group: 'work', color: 4 }),
      c('刘洋', { phones: [['手机', '+86 150 6677 8899']], group: 'friends', color: 5 }),
      c('陈静', { phones: [['手机', '+86 151 2468 1357']], emails: [['个人', 'chenjing@example.com']], group: 'friends', color: 1, birthday: '11月27日' }),
      c('杨帆', { phones: [['手机', '+86 152 1111 2222']], emails: [['工作', 'yangfan@example.com']], company: '星河科技 · 工程师', group: 'work', color: 2 }),
      c('赵敏', { phones: [['手机', '+86 158 3333 4444']], group: 'friends', color: 3 }),
      c('黄磊', { phones: [['手机', '+86 159 5555 6666']], emails: [['工作', 'huanglei@example.com']], company: '云帆咨询', group: 'work', color: 4 }),
      c('周婷', { phones: [['手机', '+86 186 7777 8888']], emails: [['个人', 'zhouting@example.com']], group: 'friends', color: 5 }),
      c('吴昊', { phones: [['手机', '+86 187 9999 0000']], group: 'friends', color: 0 }),
      c('孙悦', { phones: [['手机', '+86 188 1212 3434']], emails: [['工作', 'sunyue@example.com']], company: '读书会', group: 'friends', color: 1 }),
      c('Emma Wilson', { phones: [['手机', '+1 (415) 555-0132']], emails: [['工作', 'emma.wilson@example.com']], company: 'Paper Planes Studio', group: 'work', color: 3 })
    ];
  }

  NS.people = function (S) {
    if (S._people) return S._people;
    const st = S.appStore('contacts');
    let list = st.get('data', null);
    if (!list) { list = seed(); st.set('data', list); }
    const save = () => { st.set('data', list); S.emit('people'); };
    const P = S._people = {
      all: () => list.slice().sort((a, b) => col.compare(initial(a.name) + a.name, initial(b.name) + b.name)),
      get: id => list.find(c => c.id === id) || null,
      find: q => { q = String(q || '').trim().toLowerCase(); return q ? list.filter(c => (c.name + ' ' + c.phones.map(p => p[1]).join(' ') + ' ' + c.emails.map(e => e[1]).join(' ')).toLowerCase().indexOf(q) >= 0) : []; },
      byEmail: e => list.find(c => c.emails.some(x => x[1] === e)) || null,
      save(c) { const i = list.findIndex(x => x.id === c.id); if (i >= 0) list[i] = c; else list.push(c); save(); return c; },
      remove(id) { list = list.filter(c => c.id !== id); save(); },
      blank: () => ({ id: uid('c'), name: '', phones: [['手机', '']], emails: [['个人', '']], address: '', company: '', group: 'friends', note: '', birthday: '', color: Math.floor(Math.random() * 6) }),
      initial,
      avatar: (c, size) => c ? NS.monogram(c.name, size, c.color) : NS.monogram('?', size),
      me: () => ({ name: S.settings.userName, phones: [['手机', '+86 131 0000 0000']], emails: [['iCloud', 'user@example.com']] })
    };
    return P;
  };

  const GROUPS = [['all', '所有联系人'], ['family', '家人'], ['work', '同事'], ['friends', '朋友']];

  NS.defineApp({
    id: 'contacts', name: '通讯录', icon: 'contacts', bundle: '通讯录.app', procName: 'Contacts', keywords: 'contacts 通讯录 联系人 电话',
    titlebar: 'toolbar', sidebar: 190, w: 860, h: 560, minW: 620, minH: 360, single: true,
    about: { version: '14.0', build: '2662' },
    menus(api, S) {
      const C = api.ct, has = !!(C && api.win);
      return [
        { title: '文件', items: [{ label: '新建名片', key: '⌘N', disabled: !has, action: () => C.create() }, { label: '新建群组', key: '⇧⌘N', disabled: true }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }, '-', { label: '导出 vCard…', disabled: true }] },
        S.stdEditMenu(['-', { label: '编辑名片', key: '⌘L', disabled: !has || !C.sel, action: () => C.edit() }, { label: '删除名片', disabled: !has || !C.sel, action: () => C.del() }]),
        { title: '名片', items: [{ label: '前往我的名片', disabled: true }, '-', { label: '发信息', disabled: !has || !C.sel, action: () => S.openApp('messages', { contact: C.sel }) }, { label: 'FaceTime 通话', disabled: !has || !C.sel, action: () => S.openApp('facetime', { call: C.sel }) }, { label: '写邮件', disabled: !has || !C.sel, action: () => C.mail() }] }
      ];
    },
    render(body, api) {
      const S = api.shell, P = NS.people(S);
      const C = api.ct = { group: 'all', sel: null, editing: false, q: '' };
      api.toolbar.innerHTML = '<span class="mx-spacer"></span><button class="mx-tbtn" data-a="new" title="新建名片">' + NS.sym('plus') + '</button><button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button>';
      body.innerHTML = '<div class="mx-sidebar ct-sb"><div class="mx-sb-head">iCloud</div>' + GROUPS.map(([k, n]) => '<div class="mx-sb-item" data-g="' + k + '">' + NS.sym(k === 'all' ? 'person-circle' : 'users') + '<span class="mx-sb-label">' + n + '</span></div>').join('') + '</div>' +
        '<div class="mx-main ct-main"><div class="ct-list"><div class="mx-search mx-small ct-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div><div class="ct-rows"></div></div><div class="ct-card"></div></div>';
      const rows = body.querySelector('.ct-rows'), card = body.querySelector('.ct-card'), sb = body.querySelector('.ct-sb');
      function filtered() {
        let arr = P.all();
        if (C.group !== 'all') arr = arr.filter(c => c.group === C.group);
        if (C.q) arr = arr.filter(c => P.find(C.q).includes(c));
        return arr;
      }
      function renderList() {
        sb.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('mx-sel', x.dataset.g === C.group));
        const arr = filtered();
        if (C.sel && !arr.some(c => c.id === C.sel) && !C.editing) C.sel = arr[0] ? arr[0].id : null;
        if (!C.sel && arr[0]) C.sel = arr[0].id;
        let html = '', L = '';
        arr.forEach(c => { const l = initial(c.name); if (l !== L) { L = l; html += '<div class="ct-letter">' + l + '</div>'; } html += '<div class="ct-row' + (c.id === C.sel ? ' mx-sel' : '') + '" data-c="' + c.id + '">' + esc(c.name || '无姓名') + '</div>'; });
        rows.innerHTML = html || '<div class="ct-none">没有联系人</div>';
        renderCard();
      }
      const field = (label, val, k, i) => C.editing
        ? '<div class="ct-f"><span>' + esc(label) + '</span><input class="mx-field" data-k="' + k + '"' + (i != null ? ' data-i="' + i + '"' : '') + ' value="' + esc(val || '') + '"></div>'
        : (val ? '<div class="ct-f"><span>' + esc(label) + '</span><b class="mx-selectable">' + esc(val) + '</b></div>' : '');
      function renderCard() {
        const c = C.editing && C.draft ? C.draft : P.get(C.sel);
        if (!c) { card.innerHTML = '<div class="ct-none">未选择名片</div>'; return; }
        card.innerHTML = '<div class="ct-head">' + P.avatar(c, 72) + '<div><h1>' + (C.editing ? '<input class="mx-field ct-name" data-k="name" placeholder="姓名" value="' + esc(c.name) + '">' : esc(c.name)) + '</h1>' +
          (C.editing ? '<input class="mx-field ct-co" data-k="company" placeholder="公司" value="' + esc(c.company) + '">' : (c.company ? '<span>' + esc(c.company) + '</span>' : '')) + '</div></div>' +
          (C.editing ? '' : '<div class="ct-acts">' + [['message', '信息', 'msg'], ['phone', '呼叫', 'call'], ['video', '视频', 'video'], ['envelope', '邮件', 'mail']].map(([ic, n, k]) => '<button data-act="' + k + '"><i>' + S.A.glyph(ic, { size: 16 }) + '</i>' + n + '</button>').join('') + '</div>') +
          '<div class="ct-fields">' + c.phones.map((p, i) => field(p[0], p[1], 'phone', i)).join('') + c.emails.map((e, i) => field(e[0], e[1], 'email', i)).join('') +
          field('生日', c.birthday, 'birthday') + field('住址', c.address, 'address') + field('备注', c.note, 'note') +
          (C.editing ? '<div class="ct-f"><span>群组</span>' + NS.ui.popupHtml(GROUPS.slice(1).map(([v, label]) => ({ v, label })), c.group, 'data-k="group"') + '</div>' : '') + '</div>' +
          '<div class="ct-bar">' + (C.editing ? '<button class="mx-btn mx-danger" data-act="del">删除名片</button><span class="mx-spacer"></span><button class="mx-btn" data-act="cancel">取消</button><button class="mx-btn mx-primary" data-act="done">完成</button>' : '<button class="mx-btn" data-act="share">共享</button><span class="mx-spacer"></span><button class="mx-btn" data-act="edit">编辑</button>') + '</div>';
        if (C.editing) { NS.ui.bindControls(card, () => {}); card.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation())); const n = card.querySelector('.ct-name'); if (n && !n.value) n.focus(); }
      }
      function collect() {
        const d = C.draft;
        card.querySelectorAll('input[data-k]').forEach(inp => {
          const k = inp.dataset.k, v = inp.value.trim();
          if (k === 'phone') d.phones[+inp.dataset.i][1] = v; else if (k === 'email') d.emails[+inp.dataset.i][1] = v; else d[k] = v;
        });
        const g = card.querySelector('[data-k="group"] select'); if (g) d.group = g.value;
        d.phones = d.phones.filter(p => p[1]); d.emails = d.emails.filter(e => e[1]);
      }
      C.create = () => { C.draft = P.blank(); C.editing = true; C.isNew = true; C.sel = C.draft.id; renderCard(); };
      C.edit = () => { const c = P.get(C.sel); if (!c) return; C.draft = JSON.parse(JSON.stringify(c)); if (!C.draft.phones.length) C.draft.phones.push(['手机', '']); if (!C.draft.emails.length) C.draft.emails.push(['个人', '']); C.editing = true; C.isNew = false; renderCard(); };
      C.del = async () => {
        const c = P.get(C.sel) || C.draft; if (!c) return;
        const r = await api.alert({ icon: S.icon('contacts', 64), title: '你确定要删除"' + (c.name || '无姓名') + '"的名片吗？', buttons: [{ label: '删除', primary: true }, { label: '取消', cancel: true }] });
        if (r.index !== 0) return;
        C.editing = false; C.draft = null; P.remove(c.id); C.sel = null; renderList();
      };
      C.mail = () => { const c = P.get(C.sel); if (c) S.openApp('mail', { compose: { to: c.emails[0] ? c.emails[0][1] : c.name } }); };
      body.addEventListener('click', e => {
        const g = e.target.closest('[data-g]'); if (g) { C.group = g.dataset.g; C.editing = false; renderList(); return; }
        const r = e.target.closest('[data-c]'); if (r) { if (C.editing) return; C.sel = r.dataset.c; rows.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('mx-sel', x === r)); renderCard(); api.refreshMenus(); return; }
        const a = e.target.closest('[data-act]'); if (!a) return;
        const k = a.dataset.act;
        if (k === 'edit') C.edit();
        else if (k === 'cancel') { C.editing = false; C.draft = null; if (C.isNew) C.sel = null; renderList(); }
        else if (k === 'done') { collect(); if (!C.draft.name) C.draft.name = '无姓名'; P.save(C.draft); C.sel = C.draft.id; C.editing = false; C.draft = null; renderList(); }
        else if (k === 'del') C.del();
        else if (k === 'msg') S.openApp('messages', { contact: C.sel });
        else if (k === 'call' || k === 'video') S.openApp('facetime', { call: C.sel, audio: k === 'call' });
        else if (k === 'mail') C.mail();
        else if (k === 'share') S.shareSheet && S.shareSheet(['/Users/user/Documents'], a);
      });
      api.toolbar.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'new') C.create(); else S.shareSheet && S.shareSheet(['/Users/user/Documents'], b); });
      const si = body.querySelector('.ct-search input');
      si.addEventListener('input', () => { C.q = si.value.trim(); renderList(); });
      si.addEventListener('keydown', e => e.stopPropagation());
      api.sub('people', () => { if (!C.editing) renderList(); });
      api.onArgs(a => { if (a && a.select) { C.sel = a.select; renderList(); } });
      if (api.args && api.args.select) C.sel = api.args.select;
      renderList();
    }
  });
})();
