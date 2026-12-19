/* ===========================================================
   OSSim 内核 · vm.js —— 系统套娃（虚拟机）
   每个系统里的"虚拟机 / 模拟器"应用用它在一个窗口里启动另一个（或同一个）系统。
   实现：iframe 加载 index.html?os=<id>&nest=<当前层数+1>，内层用独立的存储（与外层隔离），层数不限（OSSim.MAX_NEST = Infinity）。

   const vm = OSSim.vm.create(container, { os: 'win11', fast: false, onPower(action), onReady(), onDenied(os) });
     vm.el          iframe 元素（铺满 container）
     vm.os          当前系统 id
     vm.start(os?)  （重新）开机，可换系统；先过关注验证（core/gate.js），没通过就不开机并调 onDenied（没有则 onPower('off')）。返回 Promise<boolean>
     vm.powerOff()  拔电源（显示关机状态，不经过系统自己的关机流程）
     vm.restart()   重启
     vm.focus()     把键盘焦点交给虚拟机
     vm.destroy()   移除
     vm.running     是否在运行
   OSSim.vm.list()       → 可启动的系统 [{ id, name, sub, form }]
   OSSim.vm.canNest()    → 当前层还能不能再开虚拟机
   OSSim.vm.depth        → 当前所在层数（0 = 最外层）
   OSSim.vm.wipe(os)     → 清空下一层里某个系统的数据（"删除虚拟硬盘"）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;

  function list() { return (OSSim.SHELLS || []).map(s => ({ id: s.id, name: s.name, sub: s.sub, form: s.form, label: (s.name + ' ' + (s.sub || '')).trim() })); }
  function canNest() { const m = OSSim.MAX_NEST; return m == null || !isFinite(m) || (OSSim.nest || 0) < m; }

  function create(container, opts) {
    opts = opts || {};
    const depth = (OSSim.nest || 0) + 1;
    const el = document.createElement('iframe');
    el.className = 'ossim-vm-frame';
    el.setAttribute('allow', 'autoplay; fullscreen; camera; microphone; clipboard-read; clipboard-write');
    el.setAttribute('title', '虚拟机');
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000;';
    container.appendChild(el);
    const vm = { el, os: opts.os || null, running: false, depth };

    const onMsg = e => {
      if (e.source !== el.contentWindow || !e.data || !e.data.ossim) return;
      if (e.data.ossim === 'power') {
        if (e.data.action === 'off' || e.data.action === 'menu') vm.running = e.data.action !== 'off';
        opts.onPower && opts.onPower(e.data.action, e.data.os);
      } else if (e.data.ossim === 'ready') {
        opts.onReady && opts.onReady();
      }
    };
    window.addEventListener('message', onMsg);

    let seq = 0, dead = false;   // seq：每次开机/关机加一，作废还在等验证的那次开机
    function load() {
      const q = new URLSearchParams();
      if (vm.os) q.set('os', vm.os);
      q.set('nest', String(depth));
      if (opts.fast) q.set('fast', '1');
      const tp = new URLSearchParams(location.search).get('touch');   // 触屏模式开关传给下一层
      if (tp === '0' || tp === '1') q.set('touch', tp);
      el.removeAttribute('srcdoc');
      el.src = OSSim.url('index.html') + '?' + q.toString();
    }
    // 返回 Promise<boolean>：是否真的开机了（关注验证没通过 = false）
    vm.start = function (os) {
      if (os) vm.os = os;
      const my = ++seq;
      if (!canNest()) {
        el.removeAttribute('src');
        el.srcdoc = '<body style="margin:0;background:#000;color:#bbb;font:14px/1.6 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center">无法再启动一层虚拟机。<br>套娃层数本身不限，但外层电脑的资源不够再启动一台虚拟机了。</body>';
        return Promise.resolve(false);
      }
      vm.running = true;
      // 关注验证（core/gate.js）：已验证 / 不在 Toy 里时同步通过，照常立即开机；否则先黑屏等验证框的结果
      const G = OSSim.gate;
      if (!G || G.passed()) { load(); return Promise.resolve(true); }
      el.removeAttribute('src');
      el.srcdoc = '<body style="margin:0;background:#000"></body>';
      return Promise.resolve(G.vm()).catch(() => true).then(ok => {
        if (my !== seq || dead) return false;   // 等验证期间又重启/换系统/关机/关掉了
        if (ok) { load(); return true; }
        vm.running = false;
        // 没通过：让虚拟机应用回到系统列表（没传 onDenied 的应用按"已关机"处理）
        if (opts.onDenied) opts.onDenied(vm.os); else if (opts.onPower) opts.onPower('off', vm.os);
        return false;
      });
    };
    vm.restart = () => vm.start();
    vm.powerOff = function () {
      seq++;
      el.removeAttribute('src');
      el.srcdoc = '<body style="margin:0;background:#000"></body>';
      vm.running = false;
      opts.onPower && opts.onPower('off', vm.os);
    };
    vm.focus = () => { try { el.focus(); el.contentWindow && el.contentWindow.focus(); } catch (e) {} };
    vm.destroy = () => { dead = true; window.removeEventListener('message', onMsg); el.remove(); vm.running = false; };
    if (opts.autostart !== false && vm.os) vm.start();
    return vm;
  }

  /* 清空下一层（虚拟机里）某个系统的数据 */
  async function wipe(os) {
    const depth = (OSSim.nest || 0) + 1;
    const pre = 'ossim:vm' + depth + ':' + os + ':';
    try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.indexOf(pre) === 0) localStorage.removeItem(k); } } catch (e) {}
    await new Promise(res => {
      try {
        const r = indexedDB.open('ossim-vm' + depth, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { try { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').delete('fs:' + os); t.oncomplete = res; t.onerror = res; } catch (e) { res(); } };
        r.onerror = res;
      } catch (e) { res(); }
    });
  }

  OSSim.vm = { create, list, canNest, wipe, get depth() { return OSSim.nest || 0; } };
})();
