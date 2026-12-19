/* ===========================================================
   Android · 通讯录（字母分组列表 / 详情 / 新建与编辑 / 收藏）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;

  NS.defineApp({
    id: 'contacts', name: '通讯录', py: 'tongxunlu', icon: 'contacts', small: 'person.f',
    shortcuts: [{ label: '新建联系人', icon: 'person_add', args: { create: 1 } }],
    render(view, api, args) {
      const { sys, ui, ic } = api;
      const D = NS.data;
      const st = api.stack(view);

      const home = ui.page({ title: '通讯录', back: false, bar: false, cls: 'ct-home' });
      home.content.innerHTML = '<div class="ct-top"><div class="m-search rp">' + ic('search') + '<input placeholder="搜索通讯录" spellcheck="false"><div class="st-me">' + ic('account_circle.f', 's32') + '</div></div></div>' +
        '<div class="ct-count"></div><div class="ct-list"></div><div style="height:100px"></div>';
      home.appendChild(h('<button class="m-fab rp ct-fab" title="新建联系人">' + ic('person_add') + '</button>'));
      const list = q('.ct-list', home), inp = q('.ct-top input', home);
      function draw() {
        const n = D.contacts(sys).length;
        q('.ct-count', home).textContent = inp.value.trim() ? '' : '共 ' + n + ' 位联系人';
        list.innerHTML = NS.contactList(sys, ui, inp.value.trim());
      }
      draw();
      inp.addEventListener('input', draw);
      const off = sys.on('contacts', () => { draw(); }); api.on('destroy', off);
      list.addEventListener('click', e => { const r = e.target.closest('[data-c]'); if (r) st.push(detail(r.dataset.c)); });
      q('.ct-fab', home).addEventListener('click', () => st.push(editor(null)));
      st.push(home);

      function detail(id) {
        const c = D.contacts(sys).find(x => x.id === id); if (!c) return home;
        const p = ui.page({ title: '', cls: 'ct-det', actions: [{ id: 'fav', icon: c.fav ? 'star.f' : 'star', title: '收藏' }, { id: 'edit', icon: 'edit', title: '修改' }, { id: 'more', icon: 'more_vert' }],
          onAction: (a, el) => {
            const l = D.contacts(sys), cc = l.find(x => x.id === id);
            if (a === 'fav') { cc.fav = !cc.fav; D.saveContacts(sys, l); el.innerHTML = ic(cc.fav ? 'star.f' : 'star'); el.classList.toggle('on', cc.fav); api.toast(cc.fav ? '已添加到收藏' : '已从收藏中移除'); }
            else if (a === 'edit') st.push(editor(id));
            else api.menu(el, [{ label: '分享', icon: 'share' }, { label: '删除', icon: 'delete' }]).then(it => {
              if (it && it.label === '删除') api.dialog({ title: '要删除此联系人吗？', text: '“' + cc.name + '”将从您的设备中删除。', actions: [{ label: '取消' }, { label: '删除', value: 'del' }] }).then(v => { if (v === 'del') { D.saveContacts(sys, l.filter(x => x.id !== id)); st.pop(); api.toast('已删除联系人'); } });
              else if (it) api.toast('已复制联系人名片');
            });
          } });
        if (c.fav) q('[data-act="fav"]', p).classList.add('on');
        p.content.innerHTML = '<div class="cd-hero">' + ui.avatar(c.name, 120) + '<div class="cd-n">' + esc(c.name) + '</div></div>' +
          '<div class="cd-acts">' + [['call', '通话', 'call'], ['chat', '短信', 'sms'], ['videocam', '视频', 'video'], ['mail', '电子邮件', 'mail']].map(b => '<button class="cd-a rp" data-a="' + b[2] + '"><span>' + ic(b[0]) + '</span><small>' + b[1] + '</small></button>').join('') + '</div>' +
          '<div class="cd-card"><div class="cd-h">联系信息</div>' +
          '<div class="m-li static">' + '<div class="lead ic">' + ic('call') + '</div><div class="txt"><div class="hd">' + esc(c.phone) + '</div><div class="sp">手机</div></div><div class="tr"><button class="m-icbtn rp" data-a="video">' + ic('videocam') + '</button><button class="m-icbtn rp" data-a="sms">' + ic('chat') + '</button></div></div>' +
          (c.email ? '<div class="m-li static"><div class="lead ic">' + ic('mail') + '</div><div class="txt"><div class="hd">' + esc(c.email) + '</div><div class="sp">个人</div></div></div>' : '') + '</div>' +
          '<div class="cd-card"><div class="cd-h">通话记录</div>' + (D.calls(sys).filter(x => x.num.replace(/\D/g, '') === c.phone.replace(/\D/g, '')).slice(0, 3).map(x => '<div class="m-li static"><div class="lead ic">' + ic(x.type === 'in' ? 'call_received' : x.type === 'out' ? 'call_made' : 'call_missed') + '</div><div class="txt"><div class="hd">' + ({ in: '来电', out: '去电', missed: '未接来电' })[x.type] + '</div><div class="sp">' + ui.ago(x.t) + '</div></div></div>').join('') || '<div class="cd-none">暂无通话记录</div>') + '</div>';
        p.content.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b) return;
          const a = b.dataset.a;
          if (a === 'call') sys.openApp('phone', { args: { call: c.phone, name: c.name }, from: null });
          else if (a === 'sms') sys.openApp('messages', { args: { to: c.phone, name: c.name }, from: null });
          else if (a === 'video') api.toast('对方未开启视频通话');
          else api.toast(c.email ? '正在打开邮件…' : '没有电子邮件地址');
        });
        return p;
      }

      function editor(id, preset) {
        const c = id ? D.contacts(sys).find(x => x.id === id) : Object.assign({ name: '', phone: '', email: '' }, preset || {});
        const p = ui.page({ title: id ? '修改联系人' : '新建联系人', cls: 'ct-edit' });
        q('[data-act="back"]', p).innerHTML = ic('close');
        q('.m-topbar', p).appendChild(h('<button class="m-btn rp ce-save">保存</button>'));
        p.content.innerHTML = '<div class="ce-av"><div class="ce-ph">' + ic('add_circle', 's32') + '</div><span>添加照片</span></div>' +
          '<div class="ce-f">' + ic('person') + '<label class="m-field"><input name="name" value="' + esc(c.name) + '" placeholder=" "><label>姓名</label></label></div>' +
          '<div class="ce-f">' + ic('call') + '<label class="m-field"><input name="phone" inputmode="tel" value="' + esc(c.phone) + '" placeholder=" "><label>电话</label></label></div>' +
          '<div class="ce-f">' + ic('mail') + '<label class="m-field"><input name="email" value="' + esc(c.email || '') + '" placeholder=" "><label>电子邮件</label></label></div>';
        q('.ce-save', p).addEventListener('click', () => {
          const v = n => q('[name="' + n + '"]', p).value.trim();
          if (!v('name') && !v('phone')) { api.toast('请输入姓名或电话号码'); return; }
          const l = D.contacts(sys);
          if (id) { const cc = l.find(x => x.id === id); cc.name = v('name') || v('phone'); cc.phone = v('phone'); cc.email = v('email'); }
          else l.push({ id: 'c' + Date.now(), name: v('name') || v('phone'), phone: v('phone'), email: v('email'), fav: false });
          D.saveContacts(sys, l);
          api.toast('已保存联系人');
          st.pop();
          if (id) { st.pop(false); st.push(detail(id), { anim: false }); }
        });
        setTimeout(() => { const i = q('input', p); if (i && !id) i.focus(); }, 420);
        return p;
      }

      function handle(a) {
        if (!a) return;
        if (a.show) { st.reset(); st.push(detail(a.show)); }
        else if (a.create) { st.reset(); st.push(editor(null, { phone: a.phone || '' })); }
      }
      handle(args);
      api.on('args', handle);
    }
  });
})();
