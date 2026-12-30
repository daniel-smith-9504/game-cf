'use strict';
(function(){
 if(location.protocol!=='https:')return;
 let script=document.createElement('script');
 script.src='_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
 script.onload=async function(){
  let sdk=window.toy||window.Toy?.toy;
  if(!sdk||!sdk.isSupport)return;
  function update(state){
   if(!state)return;
   document.documentElement.dataset.container=state.orientation||'';
   window.dispatchEvent(new Event('resize'))
  }
  try{
   if(await sdk.isSupport('onContainerChange'))sdk.onContainerChange(update);
   if(await sdk.isSupport('getContainerState'))update(await sdk.getContainerState());
   if(await sdk.isSupport('setContainerMode')){
    window.requestLandscape=()=>sdk.setContainerMode({orientation:'landscape',immersive:true});
    await window.requestLandscape()
   }
  }catch(e){/* The actual viewport always decides the layout. */}
 };
 document.head.appendChild(script);
})();
