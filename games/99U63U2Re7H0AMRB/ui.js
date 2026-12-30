/* Desktop controls shared with the Toy UI. */
(function(){'use strict';
const $=id=>document.getElementById(id);
const body=document.body;
const wallpaper=typeof window.wallpaperRegisterAudioListener==='function';
const mobile=!!(window.ReactorDevice&&window.ReactorDevice.mobile);
const reducedQuery=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};

/* ── 能力探测：只做特性检测，不请求任何权限 ── */
function capabilities(){
 const ua=navigator.userAgent||'',nav=navigator;
 const ios=/iPhone|iPad|iPod/i.test(ua)||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 const webview=/BiliApp|bili-universal|bili-inter|BiliComic/i.test(ua)?'bilibili':/MicroMessenger/i.test(ua)?'wechat':(/; wv\)|WebView/i.test(ua)?'other':null);
 let embedded=false;try{embedded=window.top!==window.self;}catch(_){embedded=true;}
 const secure=!!window.isSecureContext;
 const displayCapture=secure&&!!(nav.mediaDevices&&nav.mediaDevices.getDisplayMedia);
 const chromium=!!(nav.userAgentData&&nav.userAgentData.brands&&nav.userAgentData.brands.some(b=>/Chromium|Chrome|Edge/.test(b.brand)))||/Chrome\/|Edg\//.test(ua);
 const firefox=/Firefox\//.test(ua);
 const phone=ios||android;
 let systemAudio='none';
 if(wallpaper)systemAudio='host';
 else if(displayCapture&&!phone)systemAudio=chromium&&!firefox?'likely':'none';
 return{platform:ios?'ios':android?'android':'desktop',webview,embedded,secure,wallpaper,
  audioContext:!!(window.AudioContext||window.webkitAudioContext),
  fileInput:true,displayCapture,systemAudio,
  fullscreen:!!document.fullscreenEnabled,reducedMotion:!!reducedQuery.matches,chromium,firefox};
}

/* ── 设置镜像：仅用于界面显示 ───────────── */
let settings={};
function applySettings(s){
 settings=Object.assign({},settings,s||{});
}
addEventListener('reactor:settings',e=>applySettings(e.detail));
addEventListener('reactor:ready',e=>{const d=e.detail||{};if(d.settings)applySettings(d.settings);if(d.capabilities)caps=Object.assign(caps,d.capabilities);});

/* ── 参数面板 ───────────────────────────── */
const panel=$('panel'),toggle=$('toggle');
if(mobile){
 document.querySelector('.playback').appendChild(toggle);
 $('displaySettings').open=false;
 const meter=$('meter');meter.classList.add('stage-meter');
 document.querySelector('.identity').appendChild(meter);
}
function syncPanel(){
 const open=!panel.hidden;body.classList.toggle('panel-open',open);
 if(open){if(mobile&&document.activeElement===toggle)panel.focus({preventScroll:true});}
 else if(panel.contains(document.activeElement))toggle.focus({preventScroll:true});
}
new MutationObserver(syncPanel).observe(panel,{attributes:true,attributeFilter:['hidden']});
syncPanel();
$('panelClose').addEventListener('click',()=>{if(!panel.hidden)toggle.click();});
$('displaySettings').addEventListener('toggle',()=>{if(mobile&&!panel.hidden)dispatchEvent(new Event('resize'));});
(function swipe(){
 let start=null;const zone=e=>e.target.closest('.sheet-grip,.panel-heading')&&!e.target.closest('button');
 panel.addEventListener('pointerdown',e=>{if(!mobile||e.pointerType==='mouse'||!zone(e)||innerWidth>innerHeight)return;start={y:e.clientY,t:e.timeStamp,id:e.pointerId};});
 panel.addEventListener('pointermove',e=>{if(!start||e.pointerId!==start.id)return;const dy=Math.max(0,e.clientY-start.y);panel.style.transform=dy?'translateY('+dy+'px)':'';});
 const end=e=>{if(!start||e.pointerId!==start.id)return;const dy=e.clientY-start.y,v=dy/Math.max(1,e.timeStamp-start.t);panel.style.transform='';start=null;if(dy>90||(dy>30&&v>.6))toggle.click();};
 panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',e=>{if(start&&e.pointerId===start.id){panel.style.transform='';start=null;}});
})();

/* ── 声音来源说明 ───────────────────────── */
let caps=capabilities();
window.ReactorUI=Object.freeze({capabilities:()=>Object.assign({},caps)});
})();
