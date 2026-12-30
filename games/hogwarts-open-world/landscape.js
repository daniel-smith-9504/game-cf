// One viewport for input, the scene and the native Toy safe area. Keep the
// same iframe alive across orientation changes, including the lock fallback.
;(()=>{
 const $=id=>document.getElementById(id)
 const frame=$('game'),bounds=$('bounds'),guide=$('turn-guide'),retry=$('retry')
 const preview=['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('toyPreview')
 const host=/(^|\.)bilibili(?:toy)?\.com$/i.test(location.hostname)&&location.pathname.startsWith('/toy/')
 let insets={top:0,right:0,bottom:0,left:0}
 let state=null,off,revision=0,queued=false,manual=false,controller=null
 let manualExit=false,waiting=false,topGap=0,noticeTimer,requestTimer,pending=null
 function note(message){
   const box=$('turn-note')
   clearTimeout(noticeTimer)
   box.textContent=message
   box.hidden=false
   noticeTimer=setTimeout(()=>box.hidden=true,3200)
 }
 const nativeFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
 const active=()=>nativeFull()||!!state?.immersive
 function sync(){
   const data={waiting,topGap,insets,active:active()}
   window.moonView.state=data
   try{frame.contentWindow?.dispatchEvent(new frame.contentWindow.Event('moon-view'))}catch{}
 }
 function canNative(){
   return !!((document.fullscreenEnabled&&document.documentElement.requestFullscreen)||
      (document.webkitFullscreenEnabled&&document.documentElement.webkitRequestFullscreen))
 }
 async function toggle(force=false){
   const enter=force||!active()
   manualExit=!enter
   if(controller&&!nativeFull()){
     pending=enter
     clearTimeout(requestTimer)
     requestTimer=setTimeout(()=>{
       if(pending===enter){
         pending=null
         if(active()!==enter||waiting)note(waiting?'请横握手机，并检查竖屏锁定':'未确认全屏切换，请检查 B 站版本')
       }
     },2800)
     try{
       await controller.setContainerMode({orientation:enter?'landscape':'auto',immersive:enter})
       if(pending!==null&&controller.getContainerState){
         const id=revision
         const next=await controller.getContainerState()
         if(id===revision)accept(next)
       }
     }catch{
       pending=null
       note('容器未切换，请检查 B 站版本或手动横屏')
     }
     return
   }
   try{
     if(nativeFull()&&!force){
       if(document.exitFullscreen)await document.exitFullscreen()
       else await document.webkitExitFullscreen()
     }else if(canNative()){
       const el=document.documentElement
       if(!nativeFull()){
         if(el.requestFullscreen)await el.requestFullscreen()
         else await el.webkitRequestFullscreen()
       }
       if(force||innerWidth<innerHeight){
         try{await screen.orientation.lock('landscape')}catch{}
       }
     }else note('当前环境不支持全屏，请横握手机游玩')
   }catch{note('全屏未开启，请使用浏览器或 B 站的全屏功能')}
   queue()
 }
 window.moonView={state:{},toggle,play(){
   if(!manualExit&&!active()&&!waiting&&(controller||canNative())&&
      (matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0))toggle(true)
 }}
 function layout(){
   queued=false
   const w=innerWidth,h=innerHeight,css=bounds.getBoundingClientRect()
   if(w<2||h<2)return
   const v=state?.viewport
   const safe=v?.width&&v?.height&&(v.width>=v.height)!==(w>=h)?null:state?.safeArea
   function inset(edge,min,total){
     const value=Number(safe?.[edge])
     return Math.ceil(Math.max(min,Number.isFinite(value)&&value>=0&&value<total*.38?value:0))
   }
   const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
   const handset=touch||/mobile|phone|pad|tablet/i.test(state?.deviceType||'')
   const toyMobile=preview||handset&&(host||!!window.toy||!!window.Toy?.toy)
   const portrait=h>w
   if(!portrait)manual=false
   waiting=handset&&portrait&&!manual
   const rotate=handset&&portrait
   const x=inset('left',css.left,w)
   const y=Math.max(inset('top',css.top,h),rotate&&toyMobile?Math.min(106,Math.round(h*.15)):0)
   const right=inset('right',w-css.right,w),bottom=inset('bottom',h-css.bottom,h)
   // Give WebGL the whole viewport. Only controls use the safe rectangle.
   // In the clockwise fallback the phone's top becomes the game's left.
   const edges=rotate?[right,bottom,x,y]:[y,right,bottom,x]
   const wide=rotate?h:w,short=rotate?w:h
   const scale=Math.min(1,(wide-edges[1]-edges[3])/568,(short-edges[0]-edges[2])/320)
   if(!(scale>0))return
   const [t,r,b,l]=edges.map(edge=>Math.ceil(edge/scale))
   insets={top:t,right:r,bottom:b,left:l}
   topGap=toyMobile&&!portrait?Math.ceil(Math.max(0,52-y)/scale):0
   frame.style.left=(rotate?w:0)+'px'
   frame.style.top='0px'
   frame.style.width=Math.ceil(wide/scale)+'px'
   frame.style.height=Math.ceil(short/scale)+'px'
   frame.style.transform=(rotate?'rotate(90deg) ':'')+'scale('+scale+')'
   frame.dataset.orientation=waiting?'portrait':rotate?'rotated':'landscape'
   if(guide.hidden===waiting){
     guide.hidden=!waiting
     frame.inert=waiting
     if(waiting)$('turn-full').focus({preventScroll:true})
     else frame.focus({preventScroll:true})
   }
   sync()
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(layout)}}
 function accept(next){
   if(!next||typeof next!=='object')return
   state={...state,...next}
   if(pending===state.immersive){pending=null;clearTimeout(requestTimer)}
   revision++;queue()
 }
 $('turn-full').onclick=()=>toggle(true)
 $('turn-play').onclick=()=>{manual=true;$('turn-note').hidden=true;layout()}
 window.moonToy=Promise.resolve().then(async()=>{
   if(!window.toy&&!window.Toy?.toy&&host)await new Promise(done=>{
     const script=document.createElement('script')
     script.src='_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
     script.onload=script.onerror=done;document.head.append(script)
     setTimeout(done,4500)
   })
   return window.toy||window.Toy?.toy||null
 })
 window.moonToy.then(async api=>{
   if(!api)return
   async function support(k){
     try{return typeof api[k]==='function'&&(!api.isSupport||await api.isSupport(k)===true)}
     catch{return false}
   }
   const [observe,read,control]=await Promise.all(['onContainerChange','getContainerState','setContainerMode'].map(support))
   if(observe)try{off=api.onContainerChange(accept)}catch{}
   if(read){
     const id=revision
     Promise.resolve().then(()=>api.getContainerState()).then(answer=>{if(id===revision)accept(answer)}).catch(()=>{})
   }
   if(control){
     controller=api
     queue()
     try{await api.setContainerMode({orientation:'landscape',immersive:true})}catch{}
   }
 })
 window.addEventListener('resize',queue)
 window.visualViewport?.addEventListener('resize',queue)
 window.addEventListener('orientationchange',queue)
 screen.orientation?.addEventListener?.('change',queue)
 document.addEventListener('fullscreenchange',queue)
 document.addEventListener('webkitfullscreenchange',queue)
 window.addEventListener('pageshow',queue)
 window.addEventListener('pagehide',e=>{if(!e.persisted&&typeof off==='function')off()})
 layout()
 const timeout=setTimeout(()=>{retry.hidden=false},60000)
 frame.addEventListener('load',()=>{clearTimeout(timeout);retry.hidden=true;queue()})
 frame.src='./play.html'+location.search+location.hash
})()
