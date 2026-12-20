
// Use the platform's current SDK. Do not block the 2D game on a slow CDN.
const officialToy = (() => {
  let pending;
  return function load() {
    // 本地化：去掉 https 限制（本地 http 预览也要能读取解锁状态）
    if(pending) return pending;
    // 本地化：已装本地桩时直接复用，避免离线再去请求远端 SDK
    if(window.toy&&typeof window.toy.isSupport==='function'&&window.toy.__toyStub){return Promise.resolve(window.toy);}

    pending=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      const finish=(error)=>{
        clearTimeout(deadline);
        script.onload=script.onerror=null;
        if(error){script.remove();reject(Error(error))}
        else resolve(window.toy)
      };
      const deadline=setTimeout(()=>finish('检查超时'),6100);
      script.async=true;
      script.onload=()=>finish(typeof window.toy?.isSupport==='function'?null:'不支持');
      script.onerror=()=>finish('网络失败');
      script.src='_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
      document.head.appendChild(script);
    }).catch(error=>{pending=undefined;throw error});
    return pending;
  }
})();
