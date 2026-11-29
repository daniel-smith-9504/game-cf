/* ===========================================================
   OSSim 内核 · safety.js —— 发给"别人"的文字（信息、邮件）发送前的内容安全检查
   用户反馈（11-21）：玩家在各系统的信息/短信里发脏话和政治敏感内容。发送前先过 B 站 Toy 的官方内容安全接口，不合规的不让发。

   OSSim.safety.check(text, scene) → Promise<{ ok, reason, via }>
     ok      true = 可以发送
     reason  不通过时的提示（= OSSim.safety.MSG），各系统用自己原生风格的弹窗显示，输入框内容保留让用户修改
     via     'toy' 官方检查 / 'cache' 之前查过 / 'local' 本地兜底词表 / 'empty' 空文字
     scene   'chat'（信息、短信）/ 'mail'（邮件）
   OSSim.safety.busy(text, scene, onBusy) 同 check，另外在等结果时 onBusy(true)、结束时 onBusy(false)（各系统的"发送中"状态用）

   - 只由最外层 OSSim 窗口检查（同 core/gate.js：沿 window.parent 往上找最外层同源 OSSim 窗口）：嵌套虚拟机里的系统也用
     最外层的 Toy SDK（gate.js 加载的 OSSim.toy）、缓存和节流。
   - 在 Toy 里：OSSim.toy.checkText（宿主 RPC inputSafety，每段最多 500 字，长邮件最多分 4 段查）。
     平台说不可用 / 出错 / 不在 Toy 里 / 超过 3 秒没结果 → 本地兜底词表 shared/safety/words.js（第一次检查时加载；编码存储，见该文件头），
     匹配前归一化：NFKC（全角转半角、兼容字符）、小写、去掉空白/标点/符号/零宽字符。词表加载失败 → 放行（查不到的不锁人）。
   - 缓存：同一段文字（同 scene）的官方结果放在 Map 里，最多 200 条，最久没用的先丢；同一段文字正在查时共用一次请求。
   - 节流：官方请求排队，两次至少隔 0.8 秒；1 分钟最多 20 次，超出的这段时间只用本地词表；宿主回 307044（频率超限）后
     30 秒内只用本地词表。排队太久同样按 3 秒超时走本地词表，官方结果回来后照样进缓存。
   - 只管发给别人的文字；记事本、文档、文件名等只在本机的内容不检查。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  if (OSSim.safety) return;
  const MSG = '该内容不符合社区规范，无法发送';
  const TIMEOUT = 3000, GAP = 800, PER_MIN = 20, COOL = 30000, CACHE_MAX = 200, PART = 500, MAX_PARTS = 4;
  const BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/core\/(?:safety|bundle)\.js.*$/, '') : location.href.replace(/[^/]*$/, '');   // 发布包里本文件在 core/bundle.js 中
  })();

  /* ---------- 最外层窗口（只算同源且加载了本文件的 OSSim 窗口） ---------- */
  function outer() {
    let w = window;
    for (let i = 0; i < 100; i++) {
      let p = null, ok = false;
      try { p = w.parent; ok = !!(p && p !== w && p.OSSim && p.OSSim.safety); } catch (e) { ok = false; }   // 跨域（Toy 宿主）一读就抛异常
      if (!ok) break;
      w = p;
    }
    return w;
  }

  /* ---------- 归一化 + 本地兜底词表 ---------- */
  let STRIP;
  try { STRIP = new RegExp('[\\s\\p{P}\\p{S}\\p{Cf}_]+', 'gu'); }
  catch (e) { STRIP = /[\s!-\/:-@\[-`{-~ -¿ -⁯　-〿︰-﹏！-／：-＠［-｀｛-･﻿]+/g; }   // 老浏览器不认 \p{…}
  function norm(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFKC'); } catch (e) {}
    return s.toLowerCase().replace(STRIP, '');
  }
  const rev = w => Array.from(String(w)).reverse().join('');
  // 词表格式（shared/safety/words.js 的 d）：每个词倒序，换行连接，UTF-8 → base64
  function decode(d) {
    const bin = atob(d), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes).split('\n').map(rev).filter(Boolean);
  }
  function encode(list) {
    const bytes = new TextEncoder().encode([].concat(list || []).map(w => rev(String(w).trim())).filter(Boolean).join('\n'));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  const S = { words: null, wordsP: null, cache: new Map(), pending: new Map(), next: 0, recent: [], coolUntil: 0, stats: { toy: 0, cache: 0, local: 0, blocked: 0 } };
  function loadWords() {
    if (S.words) return Promise.resolve(S.words);
    if (!S.wordsP) {
      S.wordsP = (OSSim.safetyWords ? Promise.resolve() : OSSim.u.loadScript(BASE + 'shared/safety/words.js')).then(() => {
        const W = OSSim.safetyWords;
        S.words = W && W.d ? Array.from(new Set(decode(W.d).map(norm).filter(Boolean))) : [];
        return S.words;
      }).catch(e => { console.warn('[safety] 本地词表加载失败，兜底时放行', e); S.wordsP = null; return []; });
    }
    return S.wordsP;
  }
  // true = 没命中（可以发）
  async function local(text) {
    const words = await Promise.race([loadWords(), new Promise(r => setTimeout(() => r(null), 2500))]);
    if (!words) return true;
    const t = norm(text);
    return !words.some(w => t.indexOf(w) >= 0);
  }

  /* ---------- 官方检查（Toy）+ 缓存 + 节流 ---------- */
  function toy() {
    try { return Promise.resolve(OSSim.gate && OSSim.gate._toy ? OSSim.gate._toy() : OSSim.toy || null); } catch (e) { return Promise.resolve(null); }
  }
  // 排队：返回要等的毫秒数；-1 = 这段时间不再问官方（频率超限冷却中 / 1 分钟内问得太多），只用本地词表
  function slot() {
    const now = Date.now();
    if (now < S.coolUntil) return -1;
    S.recent = S.recent.filter(t => now - t < 60000);
    if (S.recent.length >= PER_MIN) return -1;
    const at = Math.max(now, S.next);
    S.next = at + GAP; S.recent.push(at);
    return at - now;
  }
  function remember(key, v) {
    S.cache.delete(key); S.cache.set(key, v);
    while (S.cache.size > CACHE_MAX) S.cache.delete(S.cache.keys().next().value);
  }
  // 一段文字的官方结果：{ v: true|false }（缓存里有）或 { p: Promise<true|false|null> }；null = 用不了（不在 Toy、不可用、出错、节流）
  function official(text, scene) {
    const key = scene + '\n' + text;
    if (S.cache.has(key)) { const v = S.cache.get(key); remember(key, v); return { v }; }
    if (S.pending.has(key)) return { p: S.pending.get(key) };
    const p = (async () => {
      const T = await toy();
      if (!T || !T.checkText || !(await T.ready())) return null;
      const wait = slot();
      if (wait < 0) return null;
      if (wait) await new Promise(r => setTimeout(r, wait));
      const r = await T.checkText(text, scene);
      if (r && r.error && r.error.code === 307044) S.coolUntil = Date.now() + COOL;
      if (!r || r.status === 'unavailable') return null;
      remember(key, !!r.passed);
      return !!r.passed;
    })().catch(() => null).finally(() => S.pending.delete(key));
    S.pending.set(key, p);
    return { p };
  }

  async function run(text, scene) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return { ok: true, via: 'empty' };
    scene = scene || 'chat';
    loadWords();   // 先加载着：要兜底时不用再等
    const parts = [];
    for (let i = 0; i < t.length && parts.length < MAX_PARTS; i += PART) parts.push(t.slice(i, i + PART));
    const rs = parts.map(x => official(x, scene));
    const cached = rs.every(r => 'v' in r);
    let vals;
    if (cached) vals = rs.map(r => r.v);
    else {
      let timer = 0;
      const late = new Promise(r => { timer = setTimeout(() => r(null), TIMEOUT); });
      vals = (await Promise.race([Promise.all(rs.map(r => ('v' in r ? r.v : r.p))), late])) || [];   // 超过 3 秒：当作用不了
      clearTimeout(timer);
    }
    const via = cached ? 'cache' : 'toy';
    if (vals.some(v => v === false)) { S.stats[via]++; S.stats.blocked++; return { ok: false, reason: MSG, via }; }
    if (vals.length === parts.length && vals.every(v => v === true) && t.length <= PART * MAX_PARTS) { S.stats[via]++; return { ok: true, via }; }
    S.stats.local++;
    if (await local(t)) return { ok: true, via: 'local' };
    S.stats.blocked++;
    return { ok: false, reason: MSG, via: 'local' };
  }

  function check(text, scene) {
    const top = outer();
    if (top !== window) { try { return Promise.resolve(top.OSSim.safety._run(String(text == null ? '' : text), scene)); } catch (e) {} }
    return run(text, scene).catch(e => { console.warn('[safety] 检查出错，放行', e); return { ok: true, via: 'error' }; });
  }

  OSSim.safety = {
    MSG,
    check,
    // 同 check；等结果期间 onBusy(true)，结束 onBusy(false)（缓存命中等很快的结果不闪"发送中"）
    busy(text, scene, onBusy) {
      let shown = false;
      const t = onBusy ? setTimeout(() => { shown = true; try { onBusy(true); } catch (e) {} }, 120) : 0;
      return check(text, scene).then(r => {
        clearTimeout(t);
        if (shown) try { onBusy(false); } catch (e) {}
        return r;
      });
    },
    _run: (text, scene) => run(text, scene).catch(() => ({ ok: true, via: 'error' })),
    _norm: norm,
    _encode: encode,
    _words: () => loadWords().then(() => (OSSim.safetyWords && OSSim.safetyWords.d ? decode(OSSim.safetyWords.d) : [])),
    _state: () => ({ cache: S.cache.size, coolUntil: S.coolUntil, recent: S.recent.length, stats: Object.assign({}, S.stats) })
  };
})();
