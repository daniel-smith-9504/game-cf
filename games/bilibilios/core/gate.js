/* ===========================================================
   OSSim 内核 · gate.js —— 使用虚拟机前的验证：三连宣传视频 + 关注 UP 主
   用户要求：所有系统里，只要打开虚拟机、要使用虚拟机，就先验证有没有给宣传视频（VIDEO）一键三连（点赞+投币+收藏），
   并且关注了 UP 主「土豆味小哲」（Toy 作者）。两样都要。

   OSSim.gate.vm()      → Promise<boolean>  true = 可以开机（core/vm.js 的 vm.start() 在加载 iframe 前调用）
   OSSim.gate.passed()  → boolean           已确定可以直接放行（已验证 / 不在 Toy 里 / 本次已放行），vm.start() 据此同步开机
   OSSim.gate.forget()  清掉验证记录（调试用）

   - 只由最外层 OSSim 窗口检查和弹框：从当前窗口沿 window.parent 往上找到最外层同源 OSSim 窗口（它的 parent 才是 Toy 宿主）。
     横屏舞台（rot=1）的内层和顶层是同一个应用：检查在顶层做，框画在 rot 内层里（用户看到的是转过来的那一层）。
   - Toy SDK（shared/toy/toy.js）只在最外层加载；内层的 OSSim.toy 指向最外层的那个。加载完就在后台静默查一次（不弹框）。
   - 不在 Toy 里（本地开发、普通网页）→ 放行。
   - 在 Toy 里：三连 + 关注都查到 → 放行，记在全局 localStorage 'ossim-gate:vm'（不带 nest 前缀，各层共用，带视频 BV 号），
     永久有效、不再重查（用户 11-21）；老记录（只有关注）要再查一次。明确查到没三连或没关注 → 弹验证框
     （两项状态 / 三连+去关注 / 我已完成，重新检查 / 取消）。
   - 拿不到状态（手机外部浏览器 phoneWeb：问了宿主会弹"去 App 打开"，所以不问；宿主回答 unsupported 或读不懂）或出错
     （未登录、超时……）→ 提示原因，可以「继续使用」（照 MC 项目：查不到的不锁人），本次不再提示。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  const KEY = 'ossim-gate:vm';
  const VIDEO = 'BV1H5ytzkEC2';   // 宣传视频，与 core/entry.js 的 PROMO_BV 相同
  const BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/core\/(?:gate|bundle)\.js.*$/, '') : location.href.replace(/[^/]*$/, '');   // 发布包里本文件在 core/bundle.js 中
  })();

  /* ---------- 窗口链：[自己, 父, …, 最外层]（只算同源且加载了 gate 的 OSSim 窗口） ---------- */
  function chain() {
    const out = [window];
    let w = window;
    for (let i = 0; i < 100; i++) {
      let p = null, ok = false;
      try { p = w.parent; ok = !!(p && p !== w && p.OSSim && p.OSSim.gate); } catch (e) { ok = false; }   // 跨域（Toy 宿主）一读就抛异常
      if (!ok) break;
      out.push(p); w = p;
    }
    return out;
  }
  const outer = () => chain().pop();
  // 画框的窗口：链上有横屏舞台内层（OSSim.rot）就画在它里面，否则画在最外层
  function uiWin() {
    const c = chain();
    for (let i = c.length - 1; i >= 0; i--) { try { if (c[i].OSSim && c[i].OSSim.rot) return c[i]; } catch (e) {} }
    return c[c.length - 1];
  }

  /* ---------- 以下状态只在最外层使用 ---------- */
  const S = { loading: null, mem: false, pending: null, pre: null, inToy: undefined };
  function loadToy() {
    if (OSSim.toy) return Promise.resolve(OSSim.toy);
    if (!S.loading) {
      S.loading = OSSim.u.loadScript(BASE + 'shared/toy/toy.js').then(() => {
        const T = OSSim.toy || null;
        if (T && !T.mock) T.ready().then(v => { S.inToy = v; });   // 一加载就和宿主握手，开虚拟机时不用再等
        if (T) precheck(T);
        return T;
      }, e => { console.warn('[gate] Toy SDK 加载失败，虚拟机直接放行', e); return null; });
    }
    return S.loading;
  }
  const modeOf = T => (T && T.mock ? 'mock' : 'toy');   // 模拟模式下的记录不算真的
  // 记录 = 这个视频的三连 + 关注都查到过；永久有效。老记录（只有关注，没有 v）不算，要再查一次
  function readRec(T) {
    try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.t && r.m === modeOf(T) && r.f && r.v === VIDEO ? r : null; } catch (e) { return null; }
  }
  function saveRec(T) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), m: modeOf(T), f: 1, v: VIDEO })); } catch (e) {} }
  function dropRec() { try { localStorage.removeItem(KEY); } catch (e) {} }

  // 问宿主：关注 + 三连（照 MC 项目依次问）；{ f: true|false|null, t: {like,coin,fav,all}|null, err }
  async function status(T) {
    const r = { f: null, t: null, err: null };
    try { r.f = await T.following(); } catch (e) { r.err = e; }
    if (!(r.err && r.err.type === 'timeout')) { try { r.t = await T.triple([VIDEO]); } catch (e) { r.err = r.err || e; } }
    return r;
  }
  // ok 两样都有；need 明确查到没关注或没三连（只有这种才拦）；soft 拿不到 / 出错（不锁人，提示后可继续使用）
  const verdict = r => (r.f === true && r.t && r.t.all ? 'ok' : r.f === false || (r.t && r.t.all === false) ? 'need' : 'soft');

  // 不用问就能放行？
  function quick() {
    return true;   /* 本地化：已去除三连/关注检测 */
    const T = OSSim.toy;
    if (!T) return false;
    if (S.mem) return true;
    if (T.mock ? T.mock.env === 'none' : (!T.inIframe || S.inToy === false)) return true;
    return !!readRec(T);
  }
  // 进页面就在后台静默查一次（不弹框）：通过就写记录，之后开虚拟机直接开机
  function precheck(T) {
    if (S.pre || quick()) return;
    S.pre = (async () => {
      if (T.phoneWeb || !(await T.ready())) return;
      if (verdict(await status(T)) === 'ok') saveRec(T);
    })().catch(() => {});
  }

  function run(ui) {
    if (S.pending) return S.pending;
    S.pending = (async () => {
      const T = await loadToy();
      if (!T || quick()) return true;
      if (S.pre) { await Promise.race([S.pre, new Promise(r => setTimeout(r, 2500))]); if (quick()) return true; }   // 后台那次刚查完就不再问
      const inToy = await Promise.race([T.ready(), new Promise(r => setTimeout(() => r(false), 2500))]);
      if (!inToy) return true;
      if (T.phoneWeb) return dialog(ui, T, 'unknown').result;
      let d = null;
      const slow = setTimeout(() => { d = dialog(ui, T, 'checking'); }, 900);   // 宿主回得慢：先告诉用户在查
      const st = await status(T);
      clearTimeout(slow);
      if (d && d.done) return d.result;                       // "正在确认"时点了取消
      const v = verdict(st);
      if (v === 'ok') { saveRec(T); if (d) d.close(true); return true; }
      d = d || dialog(ui, T, v === 'need' ? 'need' : 'unknown', st);
      d.setMode(v === 'need' ? 'need' : 'unknown', st);
      return d.result;
    })().catch(e => { console.warn('[gate] 验证出错，放行', e); return true; }).finally(() => { S.pending = null; });
    return S.pending;
  }

  /* ---------- 验证框（画在 ui 窗口里，独立 Shadow DOM，不受各系统样式影响） ----------
     mode：checking 正在查 / need 明确查到还差（三连或关注）/ unknown 拿不到状态或出错（可以继续使用）
     st：{ f: true|false|null, t: {like,coin,fav,all}|null, err }（status() 的结果） */
  const TEXT = {
    checking: { h: '正在确认三连和关注状态…', sub: '稍等一下，马上就好' },
    need: { h: '三连 + 关注即可使用虚拟机', sub: '在哔哩哔哩里完成后回到这里，会自动检查' },
    unknown: { h: '请在哔哩哔哩 App 里打开', sub: '这个浏览器查不到三连和关注状态；在哔哩哔哩 App 里打开就能完成验证' }
  };
  function dialog(ui, T, mode, st) {
    const doc = ui.document, top = window;
    st = st || { f: null, t: null, err: null };
    let resolve, checking = false, went = false, retries = 0, timer = 0, noteText = '', noteCls = '', ok = false, lastVideo = false;
    const d = { done: false, result: new Promise(r => { resolve = r; }) };
    const host = doc.createElement('div');
    host.setAttribute('data-ossim-gate', '');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:block;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style><div class="scrim"></div><div class="wrap"><div class="card" role="dialog" aria-modal="true" aria-labelledby="gt"></div></div>';
    const card = root.querySelector('.card');
    (doc.body || doc.documentElement).appendChild(host);
    const canCheck = () => (mode === 'need' || mode === 'unknown') && !T.phoneWeb;   // 手机外部浏览器问宿主会弹"去 App 打开"，不问
    // 主按钮去哪：还没三连 → 视频页；三连了但没关注 → 空间页；查不到时先视频、再空间，轮流
    const target = () => {
      if (st.t && st.t.all === false) return 'video';
      if (st.f === false) return 'space';
      if (!(st.t && st.t.all) && !lastVideo) return 'video';
      return st.f !== true ? 'space' : 'video';
    };
    function heading() {
      if (mode !== 'unknown' || T.phoneWeb || (!st.err && st.f === null && !st.t)) return TEXT[mode] || TEXT.need;
      const which = st.f === true ? '三连' : st.t && st.t.all ? '关注' : '三连和关注';
      return { h: '暂时查不到' + which + '状态', sub: (st.err ? T.explain(st.err) : 'B站没有返回能看懂的数据') + '；可以先继续使用' };
    }
    function steps() {
      const t = st.t, tri = t ? (t.all ? 'ok' : 'no') : 'unk', fol = st.f === true ? 'ok' : st.f === false ? 'no' : 'unk';
      const miss = t && !t.all && (t.like || t.coin || t.fav) ? '还差' + [t.like ? '' : '点赞', t.coin ? '' : '投币', t.fav ? '' : '收藏'].filter(Boolean).join('、') : '点赞、投币、收藏';
      const P = { ok: '✓ 已完成', no: '还没完成', unk: '查不到' };
      const li = (n, cls, b, s) => '<li class="' + cls + '"><i class="n">' + n + '</i><span class="tx"><b>' + b + '</b><small>' + s + '</small></span><em class="pill">' + P[cls] + '</em></li>';
      return '<ol class="steps">' + li(1, tri, '给宣传视频一键三连', miss) + li(2, fol, '关注 UP 主 土豆味小哲', '在 UP 主空间页点「关注」') + '</ol>';
    }
    function paint() {
      const t = heading();
      const B = (a, cls, label, dis) => '<button class="' + cls + '" data-a="' + a + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
      let btns = '';
      if (mode === 'checking') btns = B('cancel', 'sec', '取消');
      else if (mode === 'need') btns = B('go', 'pri', '三连+去关注') + B('check', 'sec', checking ? '正在检查…' : '我已完成，重新检查', checking) + B('cancel', 'ter', '取消');
      else btns = B('go', 'pri', '三连+去关注') + B('cont', 'sec', '继续使用') + B('cancel', 'ter', '取消');
      card.innerHTML = '<div class="av"><span class="ch">土</span><i class="badge' + (ok ? ' ok' : '') + '">' + (ok ? '✓' : '+') + '</i></div>' +
        '<div class="who"><b>土豆味小哲</b><span class="tag">UP 主</span></div>' +
        '<h2 id="gt">' + t.h + '</h2>' +
        (mode === 'checking' ? '<div class="spin"></div>' : steps()) +
        '<p class="sub"' + (noteText ? ' hidden' : '') + '>' + t.sub + '</p>' +
        '<p class="note ' + noteCls + '" role="status">' + noteText + '</p>' +
        '<div class="btns">' + btns + '</div>' +
        (mode === 'need' ? '<div class="foot">验证一次就行，以后在任何一层打开虚拟机都不用再验证</div>' : '');
    }
    function note(s, cls) {   // 状态/错误一行；有它时默认提示行让位，免得两行说同一件事
      noteText = s || ''; noteCls = cls || '';
      const n = root.querySelector('.note'), sub = root.querySelector('.sub');
      if (n) { n.textContent = noteText; n.className = 'note ' + noteCls; }
      if (sub) sub.hidden = !!noteText;
    }
    function focusMain() { const b = root.querySelector('.pri') || root.querySelector('button'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} }

    let going = false;
    async function go() {
      if (going) return;   // App 里依次试几种打开方式要几秒，期间别重复打开
      const kind = target();
      going = went = true;
      try {
        await (kind === 'video' ? T.openVideo(VIDEO) : T.openAuthor());
        lastVideo = kind === 'video';
        note(canCheck() ? T.backHint(kind === 'video' ? 'triple' : 'follow') : '完成后回来点「继续使用」', 'muted');
      } catch (e) { went = false; note(T.explain(e), 'err'); }
      going = false;
      clearTimeout(timer);
      // 页面没被切走（例如电脑网页在新窗口打开）：过一会儿自己查一次
      timer = setTimeout(() => { if (went && !d.done && canCheck()) { went = false; retries = 3; check(true); } }, 8000);
    }
    async function check(quiet) {
      if (checking || d.done || !canCheck()) return;
      checking = true; if (mode === 'need') paint();
      const prev = st, r = await status(T);
      checking = false;
      if (d.done) return;
      st = r;
      const v = verdict(r);
      if (v === 'ok') { saveRec(T); ok = true; noteText = '都完成了，正在开机…'; noteCls = 'ok'; paint(); setTimeout(() => close(true), 450); return; }
      if (v === 'soft') { mode = 'unknown'; noteText = ''; paint(); return; }   // 查不到 / 出错：提示，可以继续使用（照 MC：不锁人）
      mode = 'need'; paint();
      if (retries > 0) { retries--; clearTimeout(timer); timer = setTimeout(() => { if (!d.done) check(true); }, 4000); }
      const triNow = !!(r.t && r.t.all), triWas = !!(prev.t && prev.t.all);
      if (triNow && !triWas && r.f === false) return note('三连完成了！再点「三连+去关注」去关注 UP 主', 'ok');
      if (r.f === true && prev.f !== true && !triNow) return note('关注好了！再点「三连+去关注」去给视频三连', 'ok');
      if (!quiet || !retries) {
        const miss = [], t = r.t;
        if (!triNow) { if (!t || !t.like) miss.push('点赞'); if (!t || !t.coin) miss.push('投币'); if (!t || !t.fav) miss.push('收藏'); }
        if (r.f === false) miss.push('关注');
        note('还差：' + miss.join('、') + '（刚完成可能要等几秒，再点一次检查）', 'err');
      }
    }
    // 从视频页/空间页回来（页面重新可见 / 重新获得焦点）：再查一次
    const onBack = () => {
      if (d.done || !went || !canCheck() || top.document.visibilityState !== 'visible') return;
      went = false; retries = 3; setTimeout(() => check(true), 600);
    };
    const onHide = () => close(false);
    function close(v) {
      if (d.done) return;
      d.done = true; clearTimeout(timer);
      top.document.removeEventListener('visibilitychange', onBack); top.removeEventListener('focus', onBack);
      if (ui !== top) ui.removeEventListener('focus', onBack);
      ui.removeEventListener('pagehide', onHide);
      root.querySelector('.scrim').classList.add('out'); card.classList.add('out');
      setTimeout(() => host.remove(), 170);
      resolve(v);
    }
    root.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('button[data-a]');
      if (!b || b.disabled || d.done) return;
      const a = b.dataset.a;
      if (a === 'go') go();
      else if (a === 'check') { retries = 0; check(false); }
      else if (a === 'cont') { S.mem = true; close(true); }
      else if (a === 'cancel') close(false);
    });
    // 键盘只留给验证框：Esc = 取消；不让按键冒泡到系统外壳的快捷键
    host.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(false); } });
    top.document.addEventListener('visibilitychange', onBack); top.addEventListener('focus', onBack);
    if (ui !== top) ui.addEventListener('focus', onBack);
    ui.addEventListener('pagehide', onHide);

    d.setMode = (m, s) => { mode = m; if (s) st = s; noteText = ''; noteCls = ''; paint(); focusMain(); };
    d.close = close;
    paint(); focusMain();
    setTimeout(() => { if (!d.done && !host.contains(doc.activeElement) && doc.activeElement !== host) focusMain(); }, 420);   // 虚拟机应用 300ms 后会把焦点交给 iframe
    return d;
  }

  const CSS = `
.scrim{position:fixed;inset:0;background:rgba(12,14,18,.46);-webkit-backdrop-filter:blur(8px) saturate(1.1);backdrop-filter:blur(8px) saturate(1.1);animation:g-fade .18s ease-out}
.wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;overflow:auto;
  font:14px/1.55 "OSSim Inter",system-ui,-apple-system,"Segoe UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif;letter-spacing:normal;text-transform:none;cursor:default;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.card{position:relative;width:min(360px,100%);box-sizing:border-box;margin:auto;padding:28px 24px 16px;border-radius:22px;background:#fff;color:#1b1d22;text-align:center;
  box-shadow:0 24px 64px rgba(0,0,0,.28),0 2px 8px rgba(0,0,0,.12),inset 0 0 0 1px rgba(0,0,0,.04);animation:g-pop .24s cubic-bezier(.2,.8,.2,1)}
.av{position:relative;width:72px;height:72px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,#ffd57e 0%,#f2ad52 55%,#e38a35 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.5),0 6px 18px rgba(227,138,53,.32)}
.ch{color:#fff;font-size:31px;font-weight:800;line-height:1;text-shadow:0 1px 2px rgba(140,70,10,.35)}
.badge{position:absolute;right:-3px;bottom:-3px;width:24px;height:24px;box-sizing:border-box;border-radius:50%;border:3px solid #fff;background:#2f6bff;color:#fff;font:700 15px/18px system-ui,sans-serif;font-style:normal;text-align:center;transition:background .2s}
.badge.ok{background:#1f9d55;font-size:12px}
.who b{font-size:16px;font-weight:650}
.tag{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;font-size:11px;line-height:18px;background:#eef2ff;color:#3d55c9;vertical-align:2px}
h2{margin:14px 0 6px;font-size:19px;font-weight:700;line-height:1.35}
p{margin:0;color:#4a4f5a}
p b{color:inherit;font-weight:650}
.sub{margin-top:6px;font-size:12.5px;color:#8a8f99}
.note{min-height:20px;margin-top:8px;font-size:13px}
.note.err{color:#d93b3b}.note.ok{color:#1f9d55}.note.muted{color:#8a8f99}
.btns{display:flex;flex-direction:column;gap:8px;margin-top:10px}
button{-webkit-appearance:none;appearance:none;border:0;margin:0;font:inherit;font-size:15px;font-weight:600;height:44px;border-radius:12px;cursor:pointer;transition:background .15s,transform .1s,opacity .15s}
button:active{transform:scale(.98)}
.pri{background:#2f6bff;color:#fff;box-shadow:0 4px 14px rgba(47,107,255,.32)}.pri:hover{background:#255de6}
.sec{background:#eef1f6;color:#1b1d22}.sec:hover{background:#e4e8ef}
.ter{background:transparent;color:#6b717c;height:36px;font-weight:500;font-size:14px}.ter:hover{color:#1b1d22}
button:disabled{opacity:.55;cursor:default}
button:focus-visible{outline:2px solid #2f6bff;outline-offset:2px}
.foot{margin-top:8px;padding-top:10px;border-top:1px solid rgba(0,0,0,.06);font-size:11.5px;color:#9aa0aa}
.spin{width:22px;height:22px;margin:14px auto 2px;border-radius:50%;border:2.5px solid rgba(47,107,255,.18);border-top-color:#2f6bff;animation:g-spin .8s linear infinite}
.steps{list-style:none;margin:12px 0 0;padding:0;text-align:left;display:flex;flex-direction:column;gap:8px}
.steps li{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:12px;background:#f4f6fa}
.steps .n{flex:none;width:22px;height:22px;border-radius:50%;background:#2f6bff;color:#fff;font:700 12px/22px system-ui,sans-serif;font-style:normal;text-align:center}
.steps .tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}
.steps .tx b{font-size:14px;font-weight:650;line-height:1.35}
.steps .tx small{font-size:12px;color:#8a8f99;line-height:1.35}
.steps .pill{flex:none;font-style:normal;font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:#fdecec;color:#d93b3b;white-space:nowrap}
.steps li.ok .pill{background:#e6f6ec;color:#1f9d55}.steps li.ok .n{background:#1f9d55}
.steps li.unk .pill{background:#eef1f6;color:#6b717c}.steps li.unk .n{background:#9aa0aa}
.out{transition:opacity .16s,transform .16s;opacity:0}.card.out{transform:scale(.97)}
@keyframes g-fade{from{opacity:0}}
@keyframes g-pop{from{opacity:0;transform:translateY(8px) scale(.97)}}
@keyframes g-spin{to{transform:rotate(360deg)}}
@media (prefers-color-scheme:dark){
  .card{background:#1f2126;color:#eceef2;box-shadow:0 24px 64px rgba(0,0,0,.5),0 2px 8px rgba(0,0,0,.3),inset 0 0 0 1px rgba(255,255,255,.07)}
  p{color:#b5bac4}.sub,.note.muted{color:#8d939e}.badge{border-color:#1f2126}
  .tag{background:rgba(122,150,255,.16);color:#a9bbff}
  .sec{background:#2c2f36;color:#eceef2}.sec:hover{background:#353942}
  .steps li{background:#2a2d33}.steps li.no .pill{background:rgba(217,59,59,.18);color:#ff8a8a}.steps li.ok .pill{background:rgba(31,157,85,.2);color:#6fdc9c}.steps li.unk .pill{background:#353942;color:#aab0ba}
  .ter{color:#9aa0aa}.ter:hover{color:#eceef2}.foot{border-color:rgba(255,255,255,.08);color:#7d838e}
}
@media (max-height:540px){.card{padding:16px 20px 10px}.av{width:54px;height:54px;margin-bottom:6px}.ch{font-size:24px}h2{margin:8px 0 4px;font-size:17px}button{height:38px}.foot{display:none}}
@media (max-height:440px){.av,.who,.sub{display:none}h2{margin-top:0}.steps{margin-top:6px;gap:5px}.steps li{padding:5px 8px}.steps .tx small{display:none}button{height:34px}.btns{gap:5px}}
@media (prefers-reduced-motion:reduce){.scrim,.card,.spin{animation:none}}
`;

  OSSim.gate = {
    vm() {
      const top = outer();
      if (top === window) return run(uiWin());
      try { return Promise.resolve(top.OSSim.gate._run(uiWin())); } catch (e) { return Promise.resolve(true); }
    },
    passed() {
      const top = outer();
      try { return top === window ? quick() : !!top.OSSim.gate._quick(); } catch (e) { return false; }
    },
    forget() {
      dropRec();
      const top = outer();
      try { if (top === window) S.mem = false; else top.OSSim.gate.forget(); } catch (e) {}
    },
    _run: ui => run(ui),
    _quick: () => quick(),
    _toy: () => loadToy()   // 最外层的 Toy SDK（Promise<OSSim.toy|null>），core/safety.js 用
  };

  if (outer() === window) loadToy();   // 最外层：一开始就加载 SDK（模拟面板也在这时出现）
  else if (!('toy' in OSSim)) Object.defineProperty(OSSim, 'toy', { configurable: true, get() { try { return outer().OSSim.toy; } catch (e) { return undefined; } } });
})();
