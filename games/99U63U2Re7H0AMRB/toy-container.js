/* Optional Toy container integration. Official API checked 2026-11-14:
 * https://www.bilibili.com/toy/publish/sdk#api-oncontainerchange
 * Preloads Toy SDK for safe-area layout and user-gesture microphone capture (requestMicrophone/stopMedia). */
(function(root){'use strict';
 let off=null,active=true,version=0,last='',sdkReady=null;
 let framed=false;try{framed=!!(root.top&&root.self&&root.top!==root.self);}catch(_){framed=true;}
 const host=String(location.hostname||'');
 const nativeToy=!!root.toy||((/(^|\.)(bilibili|bilibilitoy|hdslb)\.com$/i.test(host))&&(/^\/toy(\/|$)/i.test(location.pathname||'')||framed));
 if(!nativeToy)return;
 root.ReactorToy={native:true,framed,ready:!!root.toy,micSupported:false};
 function notify(){
  if(!active||typeof root.dispatchEvent!=='function')return;
  const detail={...root.ReactorToy};
  let ev=null;
  if(typeof root.CustomEvent==='function')ev=new root.CustomEvent('reactor:toy',{detail});
  else if(typeof CustomEvent==='function')ev=new CustomEvent('reactor:toy',{detail});
  else if(typeof Event==='function'){ev=new Event('reactor:toy');ev.detail=detail;}
  if(ev)try{root.dispatchEvent(ev);}catch(_){}
 }
 function apply(state){
  if(!active||!state)return;
  const area=state.safeArea||{},viewport=state.viewport||{},key=JSON.stringify([area,viewport,state.orientation]);
  if(key===last)return;last=key;
  for(const side of ['top','right','bottom','left']){
   const value=Number(area[side]??0);if(Number.isFinite(value)&&value>=0&&value<=500)document.documentElement.style.setProperty('--safe-'+side[0],'max(env(safe-area-inset-'+side+', 0px), '+value+'px)');
  }
  root.dispatchEvent(new Event('resize'));
 }
 function load(){
  if(root.toy)return Promise.resolve(root.toy);
  if(!sdkReady)sdkReady=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';s.async=true;s.onload=()=>resolve(root.toy);s.onerror=()=>{root.ReactorToy.ready=false;root.ReactorToy.micSupported=false;notify();reject(new Error('toy-sdk load failed'));};document.head.appendChild(s);});
  return sdkReady;
 }
 async function start(){
  const token=++version;
  try{
   const sdk=await load();
   if(!active||token!==version)return;
   root.ReactorToy.ready=!!sdk;
   if(!sdk){root.ReactorToy.micSupported=false;notify();return;}
   if(typeof sdk.onContainerChange==='function'&&await sdk.isSupport('onContainerChange')){
    if(!active||token!==version)return;
    off?.();off=sdk.onContainerChange(apply);
   }
   let micSupported=typeof sdk.requestMicrophone==='function';
   if(micSupported&&typeof sdk.isSupport==='function'){
    micSupported=!!(await sdk.isSupport('requestMicrophone'));
   }
   if(!active||token!==version)return;
   root.ReactorToy.micSupported=micSupported;
   notify();
  }catch(_){
   if(active&&token===version){root.ReactorToy.ready=!!root.toy;root.ReactorToy.micSupported=false;notify();}
  }
 }
 root.addEventListener('pagehide',()=>{active=false;version++;off?.();off=null;});
 root.addEventListener('pageshow',e=>{if(e.persisted){active=true;last='';start();}});
 start();
})(window);
