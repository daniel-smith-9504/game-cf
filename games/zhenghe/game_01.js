
/* v164 · Toy 的沙箱 iframe 常不带 allow-same-origin，此时裸读 localStorage 会抛
   SecurityError（实测 playerSpeak 第一句就崩，船员 AI 永远不回话，玩家只看到本地台词）。
   在最早处把 window.localStorage 换成「真 storage 可用就用、不可用退内存」的安全壳：
   存档/成就/设置/提示等 20+ 处调用点无需逐个改，PC / 本地 / Steam 行为完全不变。 */
(function(){
  var real = null, ok = false, mem = {};
  try{
    real = window.localStorage;
    if(real && typeof real.getItem === 'function'){
      real.setItem('__zh_probe__','1'); real.removeItem('__zh_probe__'); ok = true;
    }
  }catch(e){ ok = false; real = null; }
  var has = function(k){ return Object.prototype.hasOwnProperty.call(mem, k); };
  var S = {
    getItem: function(k){ try{ return ok ? real.getItem(k) : (has(k) ? mem[k] : null); }catch(e){ return has(k) ? mem[k] : null; } },
    setItem: function(k, v){ try{ if(ok){ real.setItem(k, String(v)); return; } }catch(e){} mem[k] = String(v); },
    removeItem: function(k){ try{ if(ok){ real.removeItem(k); return; } }catch(e){} delete mem[k]; },
    clear: function(){ try{ if(ok){ real.clear(); return; } }catch(e){} mem = {}; },
    key: function(i){ try{ return ok ? real.key(i) : (Object.keys(mem)[i] || null); }catch(e){ return Object.keys(mem)[i] || null; } },
    get length(){ try{ return ok ? real.length : Object.keys(mem).length; }catch(e){ return Object.keys(mem).length; } }
  };
  try{ Object.defineProperty(window, 'localStorage', { value: S, configurable: true }); }
  catch(e){ try{ window.localStorage = S; }catch(e2){} }
  /* v166 · 只读诊断钩子：Toy 真机在 F12 控制台敲 __zhStorageMode 即可定性
       real   = 存档落在浏览器 localStorage，跨刷新/重开保留，按玩家设备独立
       memory = 容器禁用了 localStorage（sandbox 无 allow-same-origin），存档只在本次会话有效 */
  window.__zhStorageMode = ok ? 'real' : 'memory';
  try{ console[ok ? 'info' : 'warn']('[郑和] 存档模式：' + window.__zhStorageMode
      + (ok ? '（本地持久，按设备独立）' : '（临时内存，关闭页面后进度不保留）')); }catch(e){}
})();
