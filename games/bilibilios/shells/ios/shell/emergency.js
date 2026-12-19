/* ===========================================================
   iOS · shell/emergency.js —— 紧急情况：医疗急救卡、紧急呼叫拨号盘、SOS 紧急联络
   sys.emergency = { medical(), dialer(), sos(), call(num) }
   入口：关机界面的"医疗急救卡""SOS 紧急联络"滑块、锁屏密码页的"紧急情况"
   拨打 = 打开"电话"的通话界面（不会真的拨出）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const EMERG = ['110', '119', '120', '122', '112', '911', '999'];
  const SERVICES = [['报警', '110'], ['急救', '120'], ['火警', '119'], ['交通事故', '122']];

  NS.emergency = function (sys) {
    const layer = sys.layer('emergency', 'ios-emerg');
    layer.style.zIndex = 79;
    let cur = null;
    function close() {
      if (!cur) return;
      const el = cur; cur = null;
      el.classList.remove('in');
      setTimeout(() => el.remove(), 320);
    }
    function mount(html, cls) {
      if (cur) cur.remove();
      cur = U.h('<div class="em-page ' + cls + '">' + html + '</div>');
      layer.appendChild(cur);
      requestAnimationFrame(() => cur && cur.classList.add('in'));
      return cur;
    }
    function call(num) {
      close();
      const go = () => sys.openApp('phone', { params: { num } });
      if (sys.state.locked) sys.lock.finishUnlock(true).then(go); else go();
    }

    /* ---------- 医疗急救卡 ---------- */
    function medical() {
      const s = sys.settings;
      const repo = NS.contactsOf ? NS.contactsOf(sys) : null;
      const mom = repo && repo.get('mom');
      const ec = mom ? [{ name: mom.name, rel: '母亲', n: mom.phones[0].n }] : [];
      const row = (k, v) => '<div class="em-row"><b>' + k + '</b><span>' + U.esc(v) + '</span></div>';
      const el = mount('<div class="em-top"><span class="em-ttl"><i>✱</i>医疗急救卡</span><button class="em-done ios-btn">完成</button></div>' +
        '<div class="em-scroll"><div class="em-who"><div class="em-ava">' + U.esc((s.userName || '我').slice(-1)) + '</div><div><div class="em-name">' + U.esc(s.userName || '机主') + '</div><div class="em-sub">1998年5月16日（' + (new Date().getFullYear() - 1998) + ' 岁）</div></div></div>' +
        '<div class="em-card">' + row('医疗状况', '无') + row('医疗笔记', '轻度哮喘，随身携带沙丁胺醇气雾剂。') + row('过敏反应', '青霉素、花生') + row('用药', '沙丁胺醇（必要时）') + '</div>' +
        '<div class="em-card em-grid">' + row('血型', 'A+') + row('器官捐献者', '是') + row('体重', '52 公斤') + row('身高', '165 厘米') + row('主要语言', '中文（普通话）') + '</div>' +
        (ec.length ? '<div class="em-h">紧急联系人</div><div class="em-card">' + ec.map(c => '<button class="em-ec" data-n="' + c.n + '"><div><b>' + U.esc(c.rel) + '</b><span>' + U.esc(c.name) + '</span><em>' + U.esc(NS.fmtPhone ? NS.fmtPhone(c.n) : c.n) + '</em></div><i>' + NS.sf('phone-fill', { size: 18, color: '#fff' }) + '</i></button>').join('') + '</div>' : '') +
        '<div class="em-foot">医疗急救卡可在锁屏状态下查看，急救人员可以据此了解你的健康状况。</div></div>', 'em-med');
      U.q('.em-done', el).addEventListener('click', close);
      U.on(el, 'click', '.em-ec', (e, b) => call(b.getAttribute('data-n')));
    }

    /* ---------- 紧急呼叫拨号盘（锁屏"紧急情况"） ---------- */
    function dialer() {
      let num = '';
      const keys = NS.PHONE_KEYS || [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
      const face = k => NS.keyFace ? NS.keyFace(k) : '<b>' + k[0] + '</b><small>' + (k[1] || '') + '</small>';
      const el = mount('<div class="em-dhead">紧急呼叫</div><div class="em-num"></div><div class="em-hint"></div>' +
        '<div class="em-keys">' + keys.map(k => '<button class="em-key" data-k="' + k[0] + '">' + face(k) + '</button>').join('') + '</div>' +
        '<div class="em-drow"><button class="em-medbtn">医疗急救卡</button><button class="em-call">' + NS.sf('phone-fill', { size: 34, color: '#fff' }) + '</button><button class="em-del">' + NS.sf('delete-left-fill', { size: 26, color: '#fff' }) + '</button></div>' +
        '<button class="em-cancel">取消</button>', 'em-dial');
      const numEl = U.q('.em-num', el), hint = U.q('.em-hint', el), del = U.q('.em-del', el);
      const paint = () => { numEl.textContent = num; del.style.visibility = num ? 'visible' : 'hidden'; hint.textContent = ''; };
      paint();
      U.on(el, 'click', '.em-key', (e, b) => { if (num.length < 16) { num += b.getAttribute('data-k'); paint(); NS.haptic && NS.haptic(5); } });
      del.addEventListener('click', () => { num = num.slice(0, -1); paint(); });
      U.q('.em-cancel', el).addEventListener('click', close);
      U.q('.em-medbtn', el).addEventListener('click', medical);
      U.q('.em-call', el).addEventListener('click', () => {
        if (!num) { hint.textContent = '请输入紧急号码，例如 110、120、119'; return; }
        if (EMERG.indexOf(num) < 0) { hint.textContent = '锁定状态下只能拨打紧急电话'; el.classList.add('em-shake'); setTimeout(() => el.classList.remove('em-shake'), 400); return; }
        call(num);
      });
    }

    /* ---------- SOS 紧急联络：选择紧急服务后拨打 ---------- */
    function sos() {
      sys.actionSheet({ title: 'SOS 紧急联络', message: '选择要拨打的紧急服务', dark: true,
        items: SERVICES.map(s => ({ text: s[0] + ' ' + s[1], onTap: () => call(s[1]) })) });
    }

    sys.emergency = { medical, dialer, sos, call, close };
  };
})();
