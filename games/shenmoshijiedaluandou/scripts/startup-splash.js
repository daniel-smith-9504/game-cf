(()=>{
    const splash=document.getElementById('startupSplash');
    const logo=document.getElementById('startupSplashLogo');
    if(!splash||!logo)return;
    let finished=false, logoTimer=0, cleanupTimer=0;
    const detach=()=>{
      window.removeEventListener('keydown',skip,true);
      window.removeEventListener('pointerdown',skip,true);
      window.removeEventListener('touchstart',skip,true);
    };
    const removeSplash=()=>{
      if(!splash.isConnected)return;
      splash.remove();
    };
    const finish=(fast=false)=>{
      if(finished)return;
      finished=true;
      // The logo is a separate scene. Runtime systems use this signal to reveal
      // menu-only audio only after this scene has actually completed.
      window.__QSDStartupSplashFinished=true;
      window.dispatchEvent(new Event('qsd:startup-splash-finished'));
      clearTimeout(logoTimer);clearTimeout(cleanupTimer);detach();
      logo.style.animation='none';
      splash.classList.remove('playing');
      splash.classList.add(fast?'skipping':'reveal-menu');
      cleanupTimer=setTimeout(removeSplash,fast?210:20);
    };
    function skip(event){
      if(finished)return;
      // Any keyboard key, mouse/pointer click, or touch skips the splash only; do not leak that same input into the menu.
      if(event?.type==='keydown'||event?.type==='pointerdown'||event?.type==='touchstart'){
        event?.preventDefault?.();
        event?.stopImmediatePropagation?.();
        finish(true);
      }
    }
    window.addEventListener('keydown',skip,true);
    window.addEventListener('pointerdown',skip,true);
    window.addEventListener('touchstart',skip,true);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(finished)return;
      splash.classList.add('playing');
      // 4s total, fully linear: 1s fade-in + 2s hold + 1s fade-out; scale remains linear for all 4s.
      logoTimer=setTimeout(()=>finish(false),4000);
    }));
  })();
