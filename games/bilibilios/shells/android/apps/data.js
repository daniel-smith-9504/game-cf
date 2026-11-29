/* ===========================================================
   Android · 应用共享数据：联系人、通话记录、短信会话（电话/信息/通讯录共用）
   数据存在 ctx.store 里；这里只放纯函数和种子数据
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;

  const SEED_CONTACTS = [
    { id: 'c1', name: '妈妈', phone: '138 0000 1234', fav: true, email: '' },
    { id: 'c2', name: '小林', phone: '139 1234 5678', fav: true, email: 'lin@example.com' },
    { id: 'c3', name: '王老师', phone: '137 7777 8888', fav: false, email: 'wang@example.edu' },
    { id: 'c4', name: '陈晓', phone: '186 2020 3030', fav: true, email: '' },
    { id: 'c5', name: 'Alex', phone: '+1 415 555 0134', fav: false, email: 'alex@example.com' },
    { id: 'c6', name: '张师傅（快递）', phone: '135 0101 0202', fav: false, email: '' },
    { id: 'c7', name: '刘洋', phone: '188 6666 1212', fav: false, email: 'liuyang@example.com' },
    { id: 'c8', name: '赵敏', phone: '152 3434 5656', fav: false, email: '' },
    { id: 'c9', name: '爸爸', phone: '138 0000 4321', fav: true, email: '' },
    { id: 'c10', name: '物业服务中心', phone: '021 6123 4567', fav: false, email: '' },
    { id: 'c11', name: 'Mia', phone: '173 1111 2222', fav: false, email: 'mia@example.com' },
    { id: 'c12', name: '孙悦', phone: '158 9090 8080', fav: false, email: '' }
  ];

  /* 拼音首字母（利用 zh-CN 排序规则的边界字） */
  const BOUND = '阿八嚓哒妸发旮哈讥咔垃妈拏噢妑七呥扨它穵夕丫帀';
  const LET = 'ABCDEFGHJKLMNOPQRSTWXYZ';
  function initial(name) {
    const c = String(name || '').trim().charAt(0);
    if (!c) return '#';
    if (/[a-z]/i.test(c)) return c.toUpperCase();
    if (!/[一-龥]/.test(c)) return '#';
    let r = '#';
    for (let i = 0; i < BOUND.length; i++) { if (c.localeCompare(BOUND[i], 'zh-CN') >= 0) r = LET[i] || r; else break; }
    return r;
  }
  const cmpName = (a, b) => { const ia = initial(a.name), ib = initial(b.name); return ia === ib ? a.name.localeCompare(b.name, 'zh-CN') : ia.localeCompare(ib); };

  function contacts(sys) { return sys.ctx.store.get('app.contacts.list', null) || SEED_CONTACTS.slice(); }
  function saveContacts(sys, list) { sys.ctx.store.set('app.contacts.list', list); sys.emit('contacts'); }
  function byPhone(sys, num) { const n = String(num).replace(/\D/g, ''); return contacts(sys).find(c => c.phone.replace(/\D/g, '') === n) || null; }

  function seedCalls() {
    const now = Date.now(), H = 3600e3;
    return [
      { num: '139 1234 5678', type: 'in', t: now - 1.5 * H, dur: 312 },
      { num: '138 0000 1234', type: 'out', t: now - 5 * H, dur: 640 },
      { num: '400 820 8820', type: 'missed', t: now - 22 * H, dur: 0 },
      { num: '135 0101 0202', type: 'in', t: now - 26 * H, dur: 45 },
      { num: '186 2020 3030', type: 'out', t: now - 50 * H, dur: 128 },
      { num: '021 6123 4567', type: 'missed', t: now - 74 * H, dur: 0 }
    ];
  }
  function calls(sys) { return sys.ctx.store.get('app.phone.calls', null) || seedCalls(); }
  function addCall(sys, c) { const l = calls(sys); l.unshift(c); sys.ctx.store.set('app.phone.calls', l.slice(0, 60)); sys.emit('calls'); }

  function seedThreads() {
    const now = Date.now(), M = 60e3, H = 60 * M, D = 24 * H;
    return [
      { id: 't2', name: '小林', num: '139 1234 5678', unread: 0, msgs: [
        { me: 0, text: '周末一起去爬山吗？', t: now - D - 3 * H },
        { me: 1, text: '好呀，几点出发？', t: now - D - 3 * H + 4 * M },
        { me: 0, text: '早上 8 点地铁站见 🙌', t: now - D - 3 * H + 6 * M },
        { me: 1, text: '没问题，我带点水果', t: now - D - 2 * H }] },
      { id: 't1', name: '妈妈', num: '138 0000 1234', unread: 1, msgs: [
        { me: 0, text: '天冷了记得多穿点衣服', t: now - 2 * H - 10 * M },
        { me: 1, text: '知道啦，你们也注意身体', t: now - 2 * H },
        { me: 0, text: '周日回家吃饭吗？做你爱吃的红烧肉', t: now - 40 * M }] },
      { id: 't3', name: '10086', num: '10086', unread: 0, msgs: [
        { me: 0, text: '【中国移动】尊敬的客户，您本月套餐内通用流量已使用 62%，剩余 38.4GB。', t: now - 3 * D }] },
      { id: 't4', name: '95588', num: '95588', unread: 0, msgs: [
        { me: 0, text: '您尾号 8866 的账户于 11月15日 收入 2,000.00 元。（示例短信，非真实）', t: now - 4 * D }] },
      { id: 't5', name: '陈晓', num: '186 2020 3030', unread: 0, msgs: [
        { me: 1, text: '文档我发你邮箱了，有空看看', t: now - 6 * D },
        { me: 0, text: '收到，谢谢！', t: now - 6 * D + 20 * M }] }
    ];
  }
  function threads(sys) { return sys.ctx.store.get('app.messages.threads', null) || seedThreads(); }
  function saveThreads(sys, l) { sys.ctx.store.set('app.messages.threads', l); sys.emit('threads'); }

  const REPLIES = [
    [/吃|饭|餐/, ['好呀，去哪家？', '我刚吃完 😋', '那就老地方见']],
    [/在吗|在不在|hello|hi|你好/i, ['在的，怎么了？', '在呢～']],
    [/明天|周末|时间/, ['可以，我看看安排', '我那天有空', '要不周六下午？']],
    [/谢谢|多谢|thx/i, ['不客气 😊', '小事一桩']],
    [/哈哈|😂|笑/, ['哈哈哈哈', '笑死我了']],
    [/\?|？|吗/, ['嗯……让我想想', '好问题，我也不确定', '应该可以吧']]
  ];
  function reply(text) {
    for (const [re, arr] of REPLIES) if (re.test(text)) return arr[Math.floor(Math.random() * arr.length)];
    const any = ['好的👌', '收到', '嗯嗯', '真的吗？', '明白了', '👍'];
    return any[Math.floor(Math.random() * any.length)];
  }

  NS.data = { SEED_CONTACTS, initial, cmpName, contacts, saveContacts, byPhone, calls, addCall, threads, saveThreads, reply };
})();
