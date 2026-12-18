/* ===========================================================
   iOS · 信息（iOS 18）
   文件分几段 IIFE，用 NS.messagesParts（M）互相引用：
     (1) 种子会话、自动回复库、格式化小工具
     (2) 会话列表（置顶、左右滑、选择模式、搜索）
     (3) 聊天页（气泡/尾巴/时间戳/已读/正在输入/输入栏/轻点回应）
     (4) 新信息、"+" 应用菜单、App 定义
   联系人数据来自 phone.js 的 NS.contactsOf(sys)
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.messagesParts = NS.messagesParts || {};

  /* ---------- 种子会话（时间相对于"现在"生成，第一次打开时写入存储） ---------- */
  M.seed = function (now) {
    const at = (days, hh, mm) => { const d = new Date(now - days * 864e5); d.setHours(hh, mm, 0, 0); return Math.min(d.getTime(), now - days * 3600e3 - 60e3); };
    const ago = min => now - min * 60e3;
    let n = 0;
    const m = (from, text, t, x) => Object.assign({ id: 's' + (n++), from, text, t }, x || {});
    return [
      { id: 'mom', type: 'imessage', cid: 'mom', pinned: true, unread: 1, msgs: [
        m('me', '妈，这周末公司可能要加班', at(1, 20, 12)),
        m('mom', '那也要注意身体，别老熬夜', at(1, 20, 14)),
        m('mom', '冰箱里给你冻了饺子，上次回来又忘拿了', at(1, 20, 15)),
        m('me', '知道啦～下次一定拿', at(1, 20, 31), { status: 'read', readAt: at(1, 20, 33) }),
        m('mom', '周末回家吃饭吗？给你炖了排骨汤。', ago(22))
      ] },
      { id: 'work', type: 'group', name: '星河产品组', members: ['wang', 'lina', 'chenhao'], pinned: true, unread: 2, msgs: [
        m('wang', '各位，明天上午 10 点的周会改到 3 号会议室', ago(300)),
        m('lina', '收到', ago(298)),
        m('chenhao', '收到👌', ago(297)),
        m('chenhao', '新版首页的设计稿我放共享盘了，大家有空看看', ago(240)),
        m('me', '好的，我上午过一遍', ago(236), { status: 'read', readAt: ago(235) }),
        m('lina', '交互稿里的返回手势记得标一下～', ago(95)),
        m('wang', '需求文档下午两点前定稿发我，辛苦大家', ago(94))
      ] },
      { id: 'zhou', type: 'imessage', cid: 'zhou', pinned: true, unread: 0, msgs: [
        m('zhou', '周六去爬北高峰吗？', at(2, 21, 3)),
        m('me', '几点？', at(2, 21, 5)),
        m('zhou', '早上六点山脚集合，看日出🌅', at(2, 21, 5)),
        m('me', '太早了吧哈哈哈', at(2, 21, 6)),
        m('zhou', '日出啊兄弟！拍照绝了', at(2, 21, 7)),
        m('me', '行，我定个闹钟', at(2, 21, 9), { react: { them: '👍' } }),
        m('zhou', '照片修好了，发你看看', ago(130)),
        m('zhou', '', ago(129), { kind: 'image', img: 'sunrise' }),
        m('zhou', '这张可以当壁纸', ago(129))
      ] },
      { id: 'kd', type: 'sms', num: '10690000880', unread: 1, msgs: [
        m('them', '【蜂鸟驿站】您的包裹已由本人签收，感谢使用，期待再次为您服务。', at(4, 14, 2)),
        m('them', '【蜂鸟驿站】您的包裹已到翠苑小区南门驿站，请凭取件码 6-2-3018 及时领取，营业时间 08:00-21:00。', ago(140))
      ] },
      { id: 'code', type: 'sms', num: '106550200088', unread: 1, msgs: [
        m('them', '【星河云】验证码 730215，用于登录验证，5 分钟内有效。', at(1, 18, 40)),
        m('them', '【星河云】验证码 482916，用于登录验证，5 分钟内有效。如非本人操作，请忽略本短信。', ago(48))
      ] },
      { id: 'chenyt', type: 'imessage', cid: 'chenyt', unread: 0, msgs: [
        m('chenyt', '下周六我生日，来家里吃火锅呀🎂', at(1, 22, 10)),
        m('me', '必须的！礼物都准备好了', at(1, 22, 12), { react: { them: '❤️' } }),
        m('chenyt', '期待！！', at(1, 22, 12))
      ] },
      { id: 'kefu', type: 'sms', cid: 'kefu', unread: 0, msgs: [
        m('them', '【中国移动】尊敬的客户，您本月套餐内通用流量已使用 80%，剩余 4.12GB。如需更多流量，可回复 KTLL 办理流量包。', at(3, 10, 0))
      ] },
      { id: 'sister', type: 'imessage', cid: 'sister', unread: 0, msgs: [
        m('sister', '妈说你国庆不回来？', at(4, 19, 30)),
        m('me', '回！票早买好了', at(4, 19, 35)),
        m('sister', '👍', at(4, 19, 36))
      ] },
      { id: 'zhangls', type: 'imessage', cid: 'zhangls', unread: 0, msgs: [
        m('zhangls', '明晚的课改到 19:30，记得带瑜伽垫哦', at(5, 16, 20)),
        m('me', '好的张老师，谢谢提醒', at(5, 16, 41), { status: 'read', readAt: at(5, 16, 50) })
      ] },
      { id: 'dad', type: 'imessage', cid: 'dad', unread: 0, msgs: [
        m('dad', '到了没', at(7, 11, 2)),
        m('me', '到了，刚出地铁', at(7, 11, 30)),
        m('dad', '好', at(7, 11, 31))
      ] }
    ];
  };

  /* ---------- 自动回复库（按关键词 + 人设） ---------- */
  const P = {
    mom: { greet: ['在呢，怎么啦？'], thanks: ['跟妈还客气啥'], food: ['排骨汤给你留着，回来热一下就能喝', '想吃什么跟妈说，周末给你做'], plan: ['好嘞！那妈周六早上去买菜', '那你几点到？让你爸去车站接你'],
      ok: ['嗯嗯，路上注意安全', '好的好的'], night: ['晚安，早点睡，别老玩手机'], miss: ['妈也想你❤️'], busy: ['工作再忙也要按时吃饭啊', '别太累了，身体要紧'], money: ['钱够不够花？不够跟妈说'],
      laugh: ['你这孩子😄'], q: ['妈也不太懂，你问问你爸？', '你自己拿主意就好'], def: ['天冷了记得加衣服', '你爸让你有空多打电话回来', '好的好的', '嗯嗯，知道啦'] },
    dad: { greet: ['嗯'], ok: ['好'], night: ['早点睡'], q: ['问你妈'], def: ['嗯', '好', '注意安全', '知道了'] },
    zhou: { greet: ['在！咋了'], thanks: ['客气啥，请我喝奶茶就行🧋'], food: ['走啊，楼下新开那家烤肉？', '饿了，一起点外卖？'], plan: ['可以啊，几点？', '我都行，你定'], ok: ['👌', '妥了'],
      laugh: ['哈哈哈哈哈哈哈', '笑死'], photo: ['原图有点大，我回头用隔空投送发你', '还有好多张，晚上一起发你'], night: ['晚安～'], busy: ['打工人辛苦了😂'], q: ['我也不知道啊', '你猜'],
      def: ['哈哈好', '真的假的', '我觉得可以', '等我打完这局', '有道理'] },
    chenyt: { greet: ['在的～'], food: ['火锅！我已经买好毛肚了'], plan: ['好呀好呀，几点？', '那就这么说定了！'], ok: ['好嘞', '么么～'], laugh: ['哈哈哈哈你好好笑'], thanks: ['嘿嘿不客气'],
      def: ['好呀～', '真的吗！', '期待期待', '😆'] },
    group: { greet: ['在的'], ok: ['👌', '收到'], thanks: ['辛苦了'], work: ['收到，我下午前同步进度', '文档我已经更新到共享盘了', '这个我来跟进一下', '好的，会上一起过一下'], laugh: ['哈哈哈'],
      def: ['收到', '好的', '+1', '👌', '收到～'] },
    default: { greet: ['在的～'], thanks: ['不客气～'], food: ['好呀，吃什么？'], plan: ['可以呀，几点？', '好，到时候见'], ok: ['好的', '👌'], night: ['晚安😴'], laugh: ['哈哈哈哈'], q: ['我想想哈…', '应该可以吧'],
      def: ['哈哈好', '好的～', '嗯嗯', '收到！'] }
  };
  const RULES = [
    [/晚安/, 'night'], [/早(上好|安)/, 'morning'], [/谢谢|感谢|多谢|thx|thanks/i, 'thanks'], [/哈哈|hhh|笑死|233/i, 'laugh'], [/想你|爱你|想家/, 'miss'],
    [/会议|开会|周会|文档|需求|设计|上线|bug|方案|进度|评审/i, 'work'], [/吃|饭|饿|火锅|烤肉|饺子|汤/, 'food'], [/回家|周末|明天|今晚|有空|周[一二三四五六日天]|国庆|放假/, 'plan'],
    [/加班|忙|累|困/, 'busy'], [/钱|红包|转账/, 'money'], [/照片|图|拍|壁纸/, 'photo'], [/^(你好|您好|hi|hello|在吗|在不在|喂)/i, 'greet'],
    [/^(好|嗯|行|ok|okay|好的|可以|收到|知道了?|好嘞|没问题)[!！。～~]*$/i, 'ok'], [/[?？]|吗$/, 'q']
  ];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  M.replyFor = function (conv, text) {
    if (conv.type === 'sms') return null;
    const persona = conv.type === 'group' ? P.group : P[conv.cid] || P.default;
    let key = null;
    for (const [re, k] of RULES) if (re.test(text)) { key = k; break; }
    let list = key === 'morning' ? ['早呀☀️'] : key && persona[key] ? persona[key] : null;
    if (!list && key && P.default[key] && conv.type !== 'group' && persona !== P.dad) list = P.default[key];
    if (!list && key === 'busy') list = ['辛苦啦，早点休息'];
    if (!list && key === 'miss') list = ['❤️'];
    if (!list) list = persona.def;
    const from = conv.type === 'group' ? pick(conv.members) : conv.cid;
    return { from, text: pick(list) };
  };

  /* ---------- 小工具 ---------- */
  M.shortNum = d => /^10[0-9]{3,}$/.test(d) || /^9\d{4}$/.test(d) ? d : NS.fmtPhone(d);
  M.fmtStamp = function (ts) {
    const d = new Date(ts), now = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(now) - day(d)) / 864e5);
    const hm = U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    if (diff === 0) return '<b>今天</b> ' + hm;
    if (diff === 1) return '<b>昨天</b> ' + hm;
    if (diff < 7) return '<b>' + U.WD_L[d.getDay()] + '</b> ' + hm;
    return '<b>' + (d.getFullYear() === now.getFullYear() ? '' : d.getFullYear() + '年') + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + '</b> ' + hm;
  };
  const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*){1,3}$/u;
  M.isJumbo = t => !!t && t.length <= 12 && EMOJI_ONLY.test(t.trim());
  /* 数据检测：验证码、取件码、电话号码加下划线 */
  M.richText = function (t, them) {
    let s = U.esc(t);
    if (them) s = s.replace(/(\d-\d-\d{4}|(?<![\d:.])\d{4,11}(?![\d:.]))/g, '<u>$1</u>');
    return s.replace(/(https?:\/\/[^\s<]+)/g, '<u class="msg-link">$1</u>');
  };
  /* 自绘"照片"（会话里发的图片） */
  const PICS = {
    sunrise: '<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a67"/><stop offset=".45" stop-color="#f08a5d"/><stop offset=".7" stop-color="#ffd38a"/></linearGradient><radialGradient id="s" cx=".55" cy=".62" r=".3"><stop offset="0" stop-color="#fff6d5"/><stop offset=".35" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs><rect width="300" height="200" fill="url(#a)"/><rect width="300" height="200" fill="url(#s)"/><path d="M0 150 60 112l38 22 54-46 50 40 36-24 62 42v74H0z" fill="#3b3550"/><path d="M0 170 48 146l52 18 58-30 64 34 44-16 34 18v30H0z" fill="#241f33"/>',
    lake: '<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5fc"/><stop offset=".55" stop-color="#e0f0ff"/><stop offset=".56" stop-color="#5f8fb5"/><stop offset="1" stop-color="#2d5578"/></linearGradient></defs><rect width="300" height="200" fill="url(#a)"/><path d="M0 112 70 70l40 28 50-40 60 46 34-20 46 28z" fill="#6f8f6a"/><path d="M0 112h300v4H0z" fill="#fff" opacity=".35"/><circle cx="240" cy="40" r="14" fill="#fff" opacity=".8"/>',
    cat: '<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d365"/><stop offset="1" stop-color="#fda085"/></linearGradient></defs><rect width="300" height="200" fill="url(#a)"/><ellipse cx="150" cy="150" rx="70" ry="44" fill="#4a3b35"/><circle cx="150" cy="96" r="40" fill="#4a3b35"/><path d="M118 70l6-30 22 22zM182 70l-6-30-22 22z" fill="#4a3b35"/><circle cx="136" cy="94" r="5" fill="#f6e27a"/><circle cx="164" cy="94" r="5" fill="#f6e27a"/>'
  };
  M.picURL = name => U.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">' + (PICS[name] || PICS.lake) + '</svg>');
  M.PIC_NAMES = Object.keys(PICS);
})();

/* ===================== (2) 会话列表 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.messagesParts;

  M.listSpec = function (cx) {
    const api = cx.api;
    let page = null, query = '', mode = null; // mode: null | 'select' | 'pins'
    const sel = new Set();
    const chev = NS.sf('chevron-right', { size: 12, weight: 3 });

    function previewHTML(c) {
      if (cx.typing[c.id]) return '<span class="msg-li-typing"><i></i><i></i><i></i></span>';
      if (c.draft) return '<span class="msg-li-draft">草稿：</span>' + U.esc(c.draft);
      const m = cx.last(c);
      if (!m) return '';
      if (query) { const hit = c.msgs.slice().reverse().find(x => x.text && x.text.toLowerCase().indexOf(query.toLowerCase()) >= 0); if (hit) return U.esc(hit.text); }
      return U.esc(cx.previewText(m));
    }
    function rowHTML(c) {
      const m = cx.last(c);
      return '<div class="sw-wrap" data-id="' + c.id + '"><div class="sw-front msg-li ios-pressable' + (c.unread ? ' unread' : '') + (sel.has(c.id) ? ' picked' : '') + '" data-id="' + c.id + '">' +
        '<span class="msg-dot"></span><span class="msg-sel">' + NS.sf('checkmark-circle-fill', { size: 24, knock: '#fff' }) + '</span>' + cx.avatar(c, 44) +
        '<div class="msg-li-main"><div class="msg-li-top"><b>' + U.esc(cx.title(c)) + '</b>' + (c.muted ? NS.sf('bell-slash-fill', { size: 13 }) : '') +
        '<span class="msg-li-time">' + (m ? NS.relTime(m.t) : '') + '</span><span class="msg-li-chev">' + chev + '</span></div>' +
        '<div class="msg-li-prev">' + previewHTML(c) + '</div></div></div></div>';
    }
    function pinHTML(c) {
      const m = cx.last(c);
      return '<div class="msg-pin" data-id="' + c.id + '"><div class="msg-pin-av">' + cx.avatar(c, 76) +
        (c.unread && m && m.from !== 'me' ? '<div class="msg-pin-bub"><span>' + U.esc(cx.previewText(m)) + '</span></div><span class="msg-pin-dot"></span>' : '') +
        (cx.typing[c.id] ? '<div class="msg-pin-bub typing"><span class="msg-li-typing"><i></i><i></i><i></i></span></div>' : '') +
        '<button class="msg-pin-x">' + NS.sf('minus-circle-fill', { size: 24, color: '#8e8e93', knock: '#fff' }) + '</button></div>' +
        '<span class="msg-pin-n">' + U.esc(cx.title(c)) + '</span></div>';
    }
    function paint() {
      if (!page) return;
      const el = page.content;
      const all = cx.sorted();
      let html = '';
      if (query) {
        const q = query.toLowerCase();
        const hits = all.filter(c => cx.title(c).toLowerCase().indexOf(q) >= 0 || c.msgs.some(m => m.text && m.text.toLowerCase().indexOf(q) >= 0));
        html = hits.length ? '<div class="msg-ls">' + hits.map(rowHTML).join('') + '</div>' : '<div class="msg-noresult">无结果</div>';
      } else {
        const pins = all.filter(c => c.pinned).slice(0, 9);
        if (pins.length) html += '<div class="msg-pins n' + Math.min(3, pins.length) + '">' + pins.map(pinHTML).join('') + '</div>';
        html += '<div class="msg-ls">' + all.filter(c => !c.pinned || pins.indexOf(c) < 0).map(rowHTML).join('') + '</div>';
        if (!all.length) html = '<div class="msg-noresult">无信息</div>';
      }
      el.innerHTML = html;
      el.classList.toggle('msg-mode-select', mode === 'select');
      el.classList.toggle('msg-mode-pins', mode === 'pins');
      U.qa('.msg-ls .sw-wrap', el).forEach(w => {
        const c = cx.get(w.getAttribute('data-id'));
        NS.swipeRow(api, w, {
          full: true,
          right: [{ icon: 'trash-fill', color: '#ff3b30', onTap: () => askDelete([c]) }, { icon: c.muted ? 'bell-fill' : 'bell-slash-fill', color: '#5e5ce6', onTap: () => { c.muted = !c.muted; cx.changed(); } }],
          left: [{ icon: c.unread ? 'message-fill' : 'message-unread', color: '#007aff', onTap: () => { c.unread = c.unread ? 0 : 1; cx.changed(); } }, { icon: 'pin-fill', color: '#ff9f0a', onTap: () => { c.pinned = !c.pinned; cx.changed(); } }]
        });
      });
      paintBar();
    }
    function askDelete(list) {
      api.sheet({ message: list.length > 1 ? '这些对话将从你的所有设备上删除。你可以在 30 天内从"最近删除"中恢复。' : '此对话将从你的所有设备上删除。你可以在 30 天内从"最近删除"中恢复。',
        items: [{ text: list.length > 1 ? '删除 ' + list.length + ' 个对话' : '删除', style: 'destructive', onTap: () => { list.forEach(c => cx.remove(c)); sel.clear(); if (mode === 'select') setMode(null); } }] });
    }
    /* 选择模式的底部工具栏 */
    let bar = null;
    function paintBar() {
      if (!bar) return;
      bar.classList.toggle('on', mode === 'select');
      U.q('.msg-tb-read', bar).textContent = sel.size ? '已读' : '全部已读';
      U.q('.msg-tb-del', bar).disabled = !sel.size;
    }
    function setMode(m) {
      mode = m; sel.clear();
      page.setLeft([m ? { text: '完成', bold: true, onTap: () => setMode(null) } : { text: '编辑', onTap: (e, b) => editMenu(b) }]);
      page.setRight(m ? [] : [{ icon: 'square-and-pencil', size: 25, onTap: () => cx.compose() }]);
      paint();
    }
    function editMenu(b) {
      api.sheet({ menu: true, anchor: b, items: [
        { text: '选择信息', icon: 'checkmark-circle', onTap: () => setMode('select') },
        { text: '编辑置顶', icon: 'pin-fill', onTap: () => setMode('pins') },
        { text: '显示最近删除', icon: 'trash', onTap: () => page.nav.push(M.trashSpec(cx)) }
      ] });
    }
    return {
      title: '信息', large: true, cls: 'msg-list-page', backLabel: '信息',
      left: [{ text: '编辑', onTap: (e, b) => editMenu(b) }],
      right: [{ icon: 'square-and-pencil', size: 25, onTap: () => cx.compose() }],
      search: { placeholder: '搜索', onInput: q => { query = q; paint(); }, onCancel: () => { query = ''; paint(); } },
      render(el, pg) {
        page = pg;
        bar = U.h('<div class="msg-toolbar"><button class="ios-btn msg-tb-read"></button><button class="ios-btn msg-tb-del">删除</button></div>');
        pg.el.appendChild(bar);
        U.q('.msg-tb-read', bar).addEventListener('click', () => { (sel.size ? Array.from(sel).map(cx.get) : cx.convs).forEach(c => { if (c) c.unread = 0; }); setMode(null); cx.changed(); });
        U.q('.msg-tb-del', bar).addEventListener('click', () => askDelete(Array.from(sel).map(cx.get).filter(Boolean)));
        paint();
        U.on(el, 'click', '.msg-li', (e, r) => {
          const c = cx.get(r.getAttribute('data-id'));
          if (!c) return;
          if (mode === 'select') { if (sel.has(c.id)) sel.delete(c.id); else sel.add(c.id); r.classList.toggle('picked', sel.has(c.id)); paintBar(); return; }
          cx.openChat(c);
        });
        U.on(el, 'click', '.msg-pin', (e, r) => {
          const c = cx.get(r.getAttribute('data-id'));
          if (!c) return;
          if (mode === 'pins') { if (e.target.closest('.msg-pin-x')) { c.pinned = false; cx.changed(); } return; }
          if (mode !== 'select') cx.openChat(c);
        });
        const pinMenu = (r, anchor) => {
          const c = cx.get(r.getAttribute('data-id'));
          if (!c || mode) return;
          NS.haptic(10);
          api.sheet({ menu: true, anchor, items: [
            { text: '取消置顶', icon: 'pin-fill', onTap: () => { c.pinned = false; cx.changed(); } },
            { text: c.unread ? '标记为已读' : '标记为未读', icon: 'message', onTap: () => { c.unread = c.unread ? 0 : 1; cx.changed(); } },
            { text: c.muted ? '显示提醒' : '隐藏提醒', icon: c.muted ? 'bell' : 'bell-slash-fill', onTap: () => { c.muted = !c.muted; cx.changed(); } },
            { text: '删除', icon: 'trash', style: 'destructive', sep: true, onTap: () => askDelete([c]) }
          ] });
        };
        U.on(el, 'contextmenu', '.msg-pin', (e, r) => { e.preventDefault(); pinMenu(r, U.q('.msg-pin-av', r)); });
        let lpT = null;
        U.on(el, 'pointerdown', '.msg-pin', (e, r) => { clearTimeout(lpT); lpT = setTimeout(() => pinMenu(r, U.q('.msg-pin-av', r)), 520); });
        ['pointerup', 'pointercancel', 'pointermove'].forEach(t => el.addEventListener(t, ev => { if (t !== 'pointermove' || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 2) clearTimeout(lpT); }));
        cx.on(() => { if (pg.el.isConnected) paint(); });
      },
      onShow() { cx.activeId = null; }
    };
  };

  /* "最近删除" */
  M.trashSpec = function (cx) {
    const api = cx.api;
    return {
      title: '最近删除', large: false, cls: 'msg-trash-page', backTitle: '信息',
      render(el, pg) {
        const paint = () => {
          el.innerHTML = cx.trash.length ? '<div class="msg-trash-tip">对话在删除 30 天后将被永久删除。</div><div class="msg-ls">' + cx.trash.map(c => '<div class="sw-wrap"><div class="sw-front msg-li ios-pressable" data-id="' + c.id + '"><span class="msg-dot"></span>' + cx.avatar(c, 44) +
            '<div class="msg-li-main"><div class="msg-li-top"><b>' + U.esc(cx.title(c)) + '</b><span class="msg-li-time">30 天</span></div><div class="msg-li-prev">' + U.esc(cx.previewText(cx.last(c) || { text: '' })) + '</div></div></div></div>').join('') + '</div>'
            : '<div class="msg-noresult">无最近删除的信息</div>';
        };
        paint();
        U.on(el, 'click', '.msg-li', (e, r) => {
          const c = cx.trash.find(x => x.id === r.getAttribute('data-id'));
          if (!c) return;
          api.sheet({ items: [{ text: '恢复信息', onTap: () => { cx.restore(c); paint(); } }, { text: '删除', style: 'destructive', onTap: () => { cx.trash.splice(cx.trash.indexOf(c), 1); cx.changed(); paint(); } }] });
        });
      }
    };
  };
})();

/* ===================== (3) 聊天页 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.messagesParts;
  const GAP = 45 * 60e3; // 超过这个间隔就插入时间戳并断开气泡组
  const hm = t => { const d = new Date(t); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };

  /* 输入栏（聊天页和"新信息"共用）：{ el, ta, focus(), set(text), get() } */
  M.composer = function (cx, o) {
    const sms = o.sms;
    const el = U.h('<div class="msg-bar' + (sms ? ' sms' : '') + '"><button class="msg-plus">' + NS.sf('plus', { size: 20, weight: 2.4 }) + '</button>' +
      '<div class="msg-field"><textarea rows="1" placeholder="' + (sms ? '短信' : 'iMessage 信息') + '"></textarea>' +
      '<button class="msg-send">' + NS.sf('arrow-up-circle-fill', { size: 29, knock: '#fff' }) + '</button></div></div>');
    const ta = U.q('textarea', el);
    const fit = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 112) + 'px';
      el.classList.toggle('has-text', !!ta.value.trim());
      o.onResize && o.onResize(el.offsetHeight);
    };
    // 发出去之前过内容安全检查（core/safety.js）：查的时候发送键转圈、输入框只读；不通过 → 发送键变成红色感叹号 +「无法发送信息」警告框，文字留着改
    const sb = U.q('.msg-send', el), ARROW = sb.innerHTML;
    let busy = false;
    const send = () => {
      const v = ta.value.trim(); if (!v || busy) return;
      busy = true; ta.readOnly = true;
      OSSim.safety.busy(v, 'chat', on => { el.classList.toggle('checking', on); sb.innerHTML = on ? NS.spinnerHTML(20) : ARROW; }).then(r => {
        busy = false; ta.readOnly = false;
        if (!r.ok) {
          el.classList.add('blocked'); sb.innerHTML = NS.sf('exclamation-circle-fill', { size: 29, knock: '#fff' });
          cx.api.alert({ title: '无法发送信息', message: r.reason + '。请修改后再试。' });
          return;
        }
        ta.value = ''; fit(); o.onSend({ text: v });
      });
    };
    ta.addEventListener('input', () => { if (el.classList.contains('blocked')) { el.classList.remove('blocked'); sb.innerHTML = ARROW; } fit(); o.onInput && o.onInput(ta.value); });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    U.q('.msg-send', el).addEventListener('click', e => { e.preventDefault(); send(); ta.focus(); });
    U.q('.msg-send', el).addEventListener('pointerdown', e => e.preventDefault());
    U.q('.msg-plus', el).addEventListener('click', () => M.plusMenu(cx, o.onSend));
    return { el, ta, fit, focus() { ta.focus(); }, set(t) { ta.value = t || ''; fit(); }, get: () => ta.value };
  };

  M.chatSpec = function (cx, conv) {
    const api = cx.api;
    let page = null, comp = null, animId = null;
    const contact = cx.contact(conv);
    const tv = U.h('<button class="msg-tv">' + cx.avatar(conv, 40) + '<span>' + U.esc(cx.title(conv)) + NS.sf('chevron-right', { size: 9, weight: 3 }) + '</span></button>');
    const canVideo = conv.type !== 'sms' || (contact && contact.phones && contact.phones.length);
    function rowsHTML() {
      const msgs = conv.msgs;
      let html = '<div class="msg-ts msg-ts-kind">' + (conv.type === 'sms' ? '短信' : 'iMessage 信息') + '</div>';
      msgs.forEach((m, i) => {
        const prev = msgs[i - 1], next = msgs[i + 1];
        const stamp = !prev || m.t - prev.t > GAP;
        if (stamp) html += '<div class="msg-ts">' + M.fmtStamp(m.t) + '</div>';
        const first = stamp || prev.from !== m.from;
        const last = !next || next.from !== m.from || next.t - m.t > GAP;
        const mine = m.from === 'me';
        const img = m.kind === 'image';
        const jumbo = !img && M.isJumbo(m.text);
        const grp = conv.type === 'group' && !mine;
        const rs = m.react ? [m.react.them ? '<i class="them">' + m.react.them + '</i>' : '', m.react.me ? '<i class="me">' + m.react.me + '</i>' : ''].join('') : '';
        const react = rs ? '<span class="msg-react' + (mine ? '' : ' right') + '">' + rs + '</span>' : '';
        html += '<div class="msg-r ' + (mine ? 'me' : 'them') + (first ? ' first' : '') + (last ? ' tail' : '') + (jumbo ? ' jumbo' : '') + (img ? ' img' : '') + (grp ? ' grp' : '') + (react ? ' reacted' : '') + (m.id === animId ? ' pop' : '') + '" data-id="' + m.id + '">' +
          (grp && first ? '<div class="msg-from">' + U.esc((cx.repo.get(m.from) || {}).name || '') + '</div>' : '') +
          (grp && last ? '<span class="msg-av">' + NS.contactAvatar(cx.repo.get(m.from), 28) + '</span>' : '') +
          (img ? '<div class="msg-b msg-img" style="background-image:url(\'' + M.picURL(m.img) + '\')">' : '<div class="msg-b">' + M.richText(m.text, !mine)) +
          react + '</div></div>';
      });
      const lastM = msgs[msgs.length - 1];
      if (lastM && lastM.from === 'me' && conv.type !== 'sms' && lastM.status && lastM.status !== 'sent') {
        html += '<div class="msg-status">' + (lastM.status === 'read' ? '<b>已读</b> ' + hm(lastM.readAt || lastM.t) : '已送达') + '</div>';
      }
      if (cx.typing[conv.id]) {
        const who = cx.typing[conv.id];
        html += '<div class="msg-r them first tail typing pop' + (conv.type === 'group' ? ' grp' : '') + '">' + (conv.type === 'group' ? '<span class="msg-av">' + NS.contactAvatar(cx.repo.get(who), 28) + '</span>' : '') +
          '<div class="msg-b"><i></i><i></i><i></i></div></div>';
      }
      return html;
    }
    function paint(anim) {
      if (!page) return;
      animId = anim || null;
      const sc = page.scroll;
      const atBottom = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 80;
      page.content.innerHTML = '<div class="msg-thread">' + rowsHTML() + '</div>';
      if (atBottom || anim) toBottom();
      paintBack();
    }
    function toBottom() { const sc = page.scroll; sc.scrollTop = sc.scrollHeight; requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; }); }
    function paintBack() {
      const n = cx.unreadTotal(conv.id);
      const b = U.q('.msg-back-n', page.el);
      if (b) { b.textContent = n > 99 ? '99+' : n || ''; b.classList.toggle('on', !!n); }
    }
    function openInfo() {
      const acts = {
        message: () => page.nav.pop(),
        call: (c, p) => api.open('phone', { call: c.id, num: p ? p.n : null }),
        video: c => api.open('facetime', { call: c.id }),
        mail: () => NS.app('mail') ? api.open('mail') : null
      };
      if (conv.type === 'group') { page.nav.push(M.groupInfoSpec(cx, conv)); return; }
      const c = contact || { unknown: true, name: cx.title(conv), phones: [{ l: '电话', n: conv.num }] };
      page.nav.push(NS.ContactsUI.detailSpec(api, c, { actions: acts, backTitle: ' ' }));
    }
    return {
      title: cx.title(conv), cls: 'msg-chat' + (conv.type === 'sms' ? ' is-sms' : ''), titleView: tv, convId: conv.id,
      right: canVideo ? [{ icon: 'video', size: 27, weight: 1.7, onTap: () => api.open('facetime', { call: conv.type === 'group' ? conv.members[0] : conv.cid, num: conv.num }) }] : [],
      render(el, pg) {
        page = pg;
        const left = U.q('.nb-left', pg.el);
        left.innerHTML = '<button class="ios-btn ios-back msg-back">' + NS.sf('chevron-left', { size: 23, weight: 2.7 }) + '<span class="msg-back-n"></span></button>';
        left.firstChild.addEventListener('click', () => pg.nav.pop());
        tv.addEventListener('click', openInfo);
        comp = M.composer(cx, {
          sms: conv.type === 'sms',
          onSend: p => cx.send(conv, p),
          onInput: v => { conv.draft = v.trim() ? v : ''; },
          onResize: h => pg.el.style.setProperty('--ios-msg-bar-h', h + 'px')
        });
        pg.el.appendChild(comp.el);
        if (conv.draft) comp.set(conv.draft);
        paint();
        conv.unread = 0;
        cx.activeId = conv.id;
        cx.changed();
        cx.on(info => { if (!pg.el.isConnected) return false; if (!info || !info.conv || info.conv === conv.id) paint(info && info.conv === conv.id ? info.anim : null); else paintBack(); });
        // 气泡：双击 / 长按 / 右键 → 轻点回应；点图片 → 大图
        U.on(el, 'dblclick', '.msg-b', (e, b) => tapback(b));
        U.on(el, 'contextmenu', '.msg-b', (e, b) => { e.preventDefault(); tapback(b); });
        let lp = null;
        U.on(el, 'pointerdown', '.msg-b', (e, b) => { clearTimeout(lp); lp = setTimeout(() => tapback(b), 480); });
        ['pointerup', 'pointercancel', 'scroll'].forEach(t => el.addEventListener(t, () => clearTimeout(lp), true));
        pg.scroll.addEventListener('scroll', () => clearTimeout(lp), { passive: true });
        U.on(el, 'click', '.msg-img', (e, b) => M.viewer(cx, b, page));
        api.timeout(toBottom, 30);
      },
      onShow() { cx.activeId = conv.id; if (conv.unread) { conv.unread = 0; cx.changed(); } toBottom(); },
      onHide() { if (cx.activeId === conv.id) cx.activeId = null; cx.changed(); }
    };
    function tapback(b) {
      const row = b.closest('.msg-r');
      if (!row || row.classList.contains('typing')) return;
      const m = conv.msgs.find(x => x.id === row.getAttribute('data-id'));
      if (!m) return;
      NS.haptic(12);
      M.tapback(cx, page, row, m, conv);
    }
  };

  /* 群组信息页 */
  M.groupInfoSpec = function (cx, conv) {
    return {
      title: '', bg: 'grouped', cls: 'msg-ginfo', backTitle: ' ',
      render(el) {
        const mem = conv.members.map(id => cx.repo.get(id)).filter(Boolean);
        el.innerHTML = '<div class="msg-ginfo-hero">' + NS.groupAvatar(mem, 96) + '<b>' + U.esc(conv.name) + '</b><span>' + (mem.length + 1) + ' 人</span></div>';
        cx.api.ui.list(el, [
          { rows: mem.map(c => ({ title: c.name, icon: { html: NS.contactAvatar(c, 30) }, iconSize: 30, chevron: true, onTap: () => cx.api.open('contacts', { id: c.id }) })).concat([{ title: '添加联系人', tint: true, icon: { sf: 'plus-circle-fill' } }]) },
          { rows: [{ title: '隐藏提醒', toggle: { on: !!conv.muted, onChange: v => { conv.muted = v; cx.changed(); } } }, { title: '共享我的位置', tint: true }] },
          { rows: [{ title: '离开此对话', danger: true, onTap: () => cx.api.toast('群组对话至少需要 3 人') }] }
        ]);
      }
    };
  };

  /* 轻点回应（Tapback）+ 菜单 */
  const TB = ['❤️', '👍', '👎', '😂', '‼️', '❓'];
  M.tapback = function (cx, page, row, m, conv) {
    const api = cx.api, sc = (OSSim.screen && OSSim.screen.scale) || 1;
    const b = U.q('.msg-b', row);
    const pr = page.el.getBoundingClientRect(), r = b.getBoundingClientRect();
    const box = { x: (r.left - pr.left) / sc, y: (r.top - pr.top) / sc, w: r.width / sc, h: r.height / sc };
    const mine = m.from === 'me';
    const cur = mine ? m.react && m.react.me : m.react && m.react.me;
    const ov = U.h('<div class="msg-tb-ov"><div class="msg-tb-dim"></div><div class="msg-tb-focus ' + (mine ? 'me' : 'them') + '"></div>' +
      '<div class="msg-tb-bar">' + TB.map(e => '<button class="' + (cur === e ? 'on' : '') + '" data-e="' + e + '">' + e + '</button>').join('') + '</div>' +
      '<div class="msg-tb-menu">' + [['reply', '回复', 'arrow-up-right'], ['copy', '拷贝', 'square-on-square'], ['more', '更多…', 'ellipsis-circle']].map(a => '<button data-a="' + a[0] + '"><span>' + a[1] + '</span>' + NS.sf(a[2], { size: 19 }) + '</button>').join('') + '</div></div>');
    const focus = U.q('.msg-tb-focus', ov);
    focus.appendChild(b.cloneNode(true));
    Object.assign(focus.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px' });
    page.el.appendChild(ov);
    const H = api.screen.h, W = api.screen.w;
    const bar = U.q('.msg-tb-bar', ov), menu = U.q('.msg-tb-menu', ov);
    const bw = bar.offsetWidth, mh = menu.offsetHeight;
    let by = box.y - 56;
    if (by < api.screen.sat + 8) by = box.y + box.h + 8;
    bar.style.top = by + 'px';
    bar.style.left = U.clamp(mine ? box.x + box.w - bw : box.x, 10, W - bw - 10) + 'px';
    let my = (by > box.y ? by + 52 : box.y + box.h + 10);
    if (my + mh > H - api.screen.sab - 10) my = Math.max(api.screen.sat, box.y - mh - 64);
    menu.style.top = my + 'px';
    menu.style.left = (mine ? Math.max(10, box.x + box.w - menu.offsetWidth) : Math.min(box.x, W - menu.offsetWidth - 10)) + 'px';
    requestAnimationFrame(() => ov.classList.add('on'));
    const close = () => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 220); };
    U.q('.msg-tb-dim', ov).addEventListener('click', close);
    U.on(bar, 'click', 'button', (e, x) => {
      const em = x.getAttribute('data-e');
      m.react = m.react || {};
      if (m.react.me === em) delete m.react.me; else m.react.me = em;
      if (mine) { /* 给自己的消息回应：iOS 也允许，徽标显示在对侧 */ m.react.them = m.react.them; }
      cx.changed({ conv: conv.id });
      close();
    });
    U.on(menu, 'click', 'button', (e, x) => {
      const a = x.getAttribute('data-a');
      close();
      if (a === 'copy') { try { navigator.clipboard && navigator.clipboard.writeText(m.text || ''); } catch (err) {} api.toast('已拷贝'); }
      else if (a === 'reply') { const ta = U.q('.msg-bar textarea', page.el); if (ta) ta.focus(); }
      else api.sheet({ items: [{ text: '删除', style: 'destructive', onTap: () => { conv.msgs.splice(conv.msgs.indexOf(m), 1); cx.changed({ conv: conv.id }); } }] });
    });
  };

  /* 大图查看 */
  M.viewer = function (cx, b, page) {
    const url = b.style.backgroundImage;
    const v = U.h('<div class="msg-viewer"><div class="msg-viewer-img" style="background-image:' + url.replace(/"/g, '\'') + '"></div><button class="ios-btn msg-viewer-done">完成</button></div>');
    page.el.appendChild(v);
    requestAnimationFrame(() => v.classList.add('on'));
    const close = () => { v.classList.remove('on'); setTimeout(() => v.remove(), 250); };
    v.addEventListener('click', close);
  };
})();

/* ===================== (4) "+" 菜单、新信息、App 定义 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const M = NS.messagesParts;

  /* iOS 17/18 输入栏左侧 "+"：竖排 iMessage App 列表 */
  M.plusMenu = function (cx, onSend) {
    const api = cx.api;
    const host = api.sys.apps.get('messages');
    const root = host ? host.el : api.sys.device;
    const circ = (bg, sf, color) => '<span class="msg-pm-ic" style="background:' + bg + '">' + NS.sf(sf, { size: 22, color: color || '#fff' }) + '</span>';
    const items = [
      ['photo', '照片', '<span class="msg-pm-ic app">' + NS.iconHTML('photos', 42) + '</span>'],
      ['sticker', '贴纸', circ('linear-gradient(135deg,#ffd60a,#ff9f0a)', 'face-smiling')],
      ['loc', '位置', circ('#34c759', 'location-fill')]
    ];
    const ov = U.h('<div class="msg-pm"><div class="msg-pm-bg"></div><div class="msg-pm-list">' + items.map((it, i) => '<button data-a="' + it[0] + '" style="--ios-pm-i:' + i + '">' + it[2] + '<span>' + it[1] + '</span></button>').join('') + '</div></div>');
    root.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('on'));
    const close = () => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 260); };
    U.q('.msg-pm-bg', ov).addEventListener('click', close);
    U.on(ov, 'click', '.msg-pm-list button', (e, b) => {
      const a = b.getAttribute('data-a');
      close();
      if (a === 'photo') onSend({ kind: 'image', img: M.PIC_NAMES[Math.floor(Math.random() * M.PIC_NAMES.length)], text: '' });
      else if (a === 'sticker') onSend({ text: ['🥳', '😘', '🤣', '👍', '🐶'][Math.floor(Math.random() * 5)] });
      else if (a === 'loc') onSend({ text: '📍 我的位置：翠苑小区（共享 1 小时）' });
    });
  };

  /* 新信息（卡片式模态） */
  M.compose = function (cx, o) {
    o = o || {};
    const api = cx.api, repo = cx.repo;
    let to = o.to || null, comp = null;
    const sh = api.ui.sheet({
      title: '新信息', right: [{ text: '取消' }], cls: 'msg-new',
      render(el, s) {
        el.innerHTML = '<div class="msg-to"><span class="msg-to-l">收件人：</span><span class="msg-to-tok"></span><input type="text" autocomplete="off"><button class="msg-to-add">' + NS.sf('plus-circle', { size: 24, weight: 1.6 }) + '</button></div><div class="msg-sugg"></div>';
        const input = U.q('input', el), tok = U.q('.msg-to-tok', el), sugg = U.q('.msg-sugg', el);
        const paintS = () => {
          const q = input.value.trim();
          if (!q || to) { sugg.innerHTML = ''; return; }
          const list = NS.sortContacts(repo.search(q)).slice(0, 12);
          sugg.innerHTML = list.map(c => (c.phones || []).slice(0, 2).map(p => '<div class="msg-sg ios-pressable" data-id="' + U.esc(c.id) + '" data-n="' + U.esc(p.n) + '"><b>' + U.esc(c.name) + '</b><span>' + U.esc(p.l) + ' ' + U.esc(NS.fmtPhone(p.n)) + '</span></div>').join('')).join('') ||
            (/^\+?\d{5,}$/.test(q) ? '<div class="msg-sg ios-pressable" data-n="' + U.esc(q) + '"><b>' + U.esc(NS.fmtPhone(q)) + '</b><span>发送短信</span></div>' : '');
        };
        const setTo = t => {
          to = t; input.value = '';
          tok.textContent = t ? t.name : '';
          tok.classList.toggle('on', !!t);
          input.placeholder = '';
          paintS();
          if (t) comp.focus(); else input.focus();
        };
        input.addEventListener('input', paintS);
        input.addEventListener('keydown', e => {
          if (e.key === 'Backspace' && !input.value && to) setTo(null);
          if (e.key === 'Enter') { const f = U.q('.msg-sg', sugg); if (f) f.click(); }
        });
        U.on(sugg, 'click', '.msg-sg', (e, r) => {
          const c = repo.get(r.getAttribute('data-id'));
          setTo(c ? { name: c.name, cid: c.id, n: r.getAttribute('data-n') } : { name: NS.fmtPhone(r.getAttribute('data-n')), n: NS.digits(r.getAttribute('data-n')) });
        });
        U.q('.msg-to-add', el).addEventListener('click', () => {
          api.sheet({ menu: true, anchor: U.q('.msg-to-add', el), items: NS.sortContacts(repo.favs()).map(c => ({ text: c.name, onTap: () => setTo({ name: c.name, cid: c.id, n: c.phones[0].n }) })) });
        });
        comp = M.composer(cx, {
          sms: false,
          onSend: p => {
            if (!to) { api.toast('请先添加收件人'); return; }
            const conv = cx.findOrCreate(to);
            s.close();
            setTimeout(() => { cx.openChat(conv, { animated: false }); cx.send(conv, p); }, 330);
          }
        });
        s.el.appendChild(comp.el);
        if (o.text) comp.set(o.text);
        if (to) setTo(to); else setTimeout(() => input.focus(), 420);
      }
    });
    return sh;
  };

  /* ---------- App ---------- */
  NS.defineApp({
    id: 'messages', name: '信息', icon: 'messages', category: 'social', statusBar: 'auto',
    shortcuts: [{ title: '新建信息', icon: 'square-and-pencil', action: 'compose' }, { title: '妈妈', icon: 'message-fill', action: 'chat:mom' }],
    render(view, api) {
      const sys = api.sys;
      const root = U.h('<div class="msg-app"></div>');
      view.appendChild(root);
      const listeners = [];
      const saveNow = () => api.store.set('convs', cx.convs.map(c => Object.assign({}, c))), save = U.debounce(saveNow, 250);
      const cx = {
        api, sys, ui: api.ui, repo: NS.contactsOf(sys), typing: {}, activeId: null, timers: {},
        convs: api.store.get('convs', null) || M.seed(Date.now()),
        trash: api.store.get('trash', []),
        get: id => cx.convs.find(c => c.id === id) || null,
        on(fn) { listeners.push(fn); },
        changed(info) { save(); api.store.set('trash', cx.trash); if (api.sys.home && api.sys.home.setBadge) api.sys.home.setBadge('messages', cx.unreadTotal()); listeners.slice().forEach(fn => { try { if (fn(info || null) === false) listeners.splice(listeners.indexOf(fn), 1); } catch (e) { console.error(e); } }); },
        contact: c => c.cid ? cx.repo.get(c.cid) : (c.num ? cx.repo.byNumber(c.num) : null),
        title(c) {
          if (c.type === 'group') return c.name || '群组';
          const ct = cx.contact(c);
          return ct ? ct.name : M.shortNum(NS.digits(c.num || ''));
        },
        avatar(c, size) {
          if (c.type === 'group') return NS.groupAvatar(c.members.map(id => cx.repo.get(id)), size);
          return NS.contactAvatar(cx.contact(c), size);
        },
        last: c => c.msgs[c.msgs.length - 1] || null,
        previewText: m => m.kind === 'image' ? '图片' : (m.text || ''),
        sorted: () => cx.convs.slice().sort((a, b) => ((cx.last(b) || {}).t || 0) - ((cx.last(a) || {}).t || 0)),
        unreadTotal: except => cx.convs.reduce((s, c) => s + (c.id === except ? 0 : (c.unread || 0)), 0),
        remove(c) { const i = cx.convs.indexOf(c); if (i >= 0) cx.convs.splice(i, 1); cx.trash.unshift(c); cx.changed(); },
        restore(c) { cx.trash.splice(cx.trash.indexOf(c), 1); cx.convs.push(c); cx.changed(); },
        findOrCreate(to) {
          let c = to.cid ? cx.convs.find(x => x.cid === to.cid && x.type !== 'group') : cx.convs.find(x => x.num && NS.digits(x.num) === NS.digits(to.n));
          if (!c) {
            c = to.cid ? { id: U.uid('c'), type: to.cid === 'kefu' ? 'sms' : 'imessage', cid: to.cid, unread: 0, msgs: [] } : { id: U.uid('c'), type: 'sms', num: NS.digits(to.n), unread: 0, msgs: [] };
            cx.convs.push(c);
          }
          const i = cx.trash.findIndex(x => x.id === c.id); if (i >= 0) cx.trash.splice(i, 1);
          return c;
        },
        openChat(c, o) {
          o = o || {};
          if (!c) return;
          const top = nav.top;
          if (top && top.spec.convId === c.id) return;
          while (nav.stack.length > 1) nav.pop({ animated: false });
          nav.push(M.chatSpec(cx, c), { animated: o.animated !== false });
          // 无动画 push 时外壳不会隐藏下面那页，这里补上
          if (o.animated === false) nav.stack.slice(0, -1).forEach(p => p.el.classList.add('pg-hidden'));
        },
        compose: o => M.compose(cx, o),
        send(c, p) {
          const m = Object.assign({ id: U.uid('m'), from: 'me', t: Date.now() }, p);
          if (c.type !== 'sms') m.status = 'sent';
          c.msgs.push(m); c.draft = '';
          (cx.timers[c.id] || []).forEach(clearTimeout);
          delete cx.typing[c.id];
          const T = cx.timers[c.id] = [];
          cx.changed({ conv: c.id, anim: m.id });
          if (c.type === 'sms') return m;
          T.push(api.timeout(() => { m.status = 'delivered'; cx.changed({ conv: c.id }); }, 650));
          // 对方已被屏蔽（通讯录详情页"屏蔽此来电号码"）：不会收到回复
          const bl = sys.store.get('blocked', []), who = c.type !== 'group' && cx.repo.get(c.cid);
          if (who && (who.phones || []).some(x => bl.indexOf(NS.digits(x.n)) >= 0)) return m;
          const r = M.replyFor(c, m.kind === 'image' ? '照片' : m.text || '');
          if (!r) return m;
          const readAt = 1200 + Math.random() * 800, typeAt = readAt + 450, dur = 1100 + Math.min(3000, r.text.length * 85);
          T.push(api.timeout(() => { c.msgs.forEach(x => { if (x.from === 'me' && x.status && x.status !== 'read') { x.status = 'read'; x.readAt = Date.now(); } }); cx.changed({ conv: c.id }); }, readAt));
          T.push(api.timeout(() => { cx.typing[c.id] = r.from; cx.changed({ conv: c.id }); }, typeAt));
          T.push(api.timeout(() => { delete cx.typing[c.id]; cx.receive(c, r); }, typeAt + dur));
          return m;
        },
        receive(c, r) {
          const m = { id: U.uid('m'), from: r.from, text: r.text, t: Date.now() };
          c.msgs.push(m);
          const viewing = api.isActive() && cx.activeId === c.id;
          if (!viewing) {
            c.unread = (c.unread || 0) + 1;
            if (!api.isActive() && !c.muted) {
              const who = c.type === 'group' ? (cx.repo.get(r.from) || {}).name : '';
              api.notify({ title: cx.title(c), body: (who ? who + '：' : '') + r.text, params: { chat: c.id } });
            }
          }
          cx.changed({ conv: c.id, anim: m.id });
        }
      };
      const nav = api.ui.nav(root, M.listSpec(cx));
      api.on('contacts', () => cx.changed());
      function handle(params) {
        if (!params) return;
        if (params.chat) cx.openChat(cx.get(params.chat), { animated: false });
        else if (params.contact) { const ct = cx.repo.get(params.contact); if (ct) { const cv = cx.findOrCreate({ cid: ct.id, n: ct.phones && ct.phones[0] && ct.phones[0].n }); if (params.text) cv.draft = params.text; cx.openChat(cv, { animated: false }); } }
        else if (params.compose) { while (nav.stack.length > 1) nav.pop({ animated: false }); cx.compose({ text: params.text }); }
      }
      return {
        onShow(params) {
          handle(params);
          const top = nav.top;
          if (top && top.spec.convId) { const c = cx.get(top.spec.convId); cx.activeId = c ? c.id : null; if (c && c.unread) { c.unread = 0; cx.changed(); } }
        },
        onHide() { save.flush ? save.flush() : saveNow(); },
        onAction(a) {
          if (a === 'compose') cx.compose();
          else if (a.indexOf('chat:') === 0) cx.openChat(cx.get(a.slice(5)), { animated: false });
        },
        onTerminate() { saveNow(); }
      };
    }
  });
})();
