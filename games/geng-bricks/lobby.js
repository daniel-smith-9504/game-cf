'use strict';
const main=document.querySelector('main');
let displayed='';
function refreshHome(){
 const n=highestGate();
 $('journey').textContent=book.clear?'十关已破  ·  挑战速通':n===1?'岁末点灯  ·  迎 2027':'第 '+n+' 关  ·  '+gates[n-1][0];
 $('begin').textContent=book.clear?'再闯十关':n>1?'继续闯关':'开始闯关';
 $('sync').textContent=syncLabel;
}
function switchScreen(){
 if(mode===displayed)return;
 displayed=mode;main.dataset.screen=mode;
 $('home').hidden=mode!=='ready';
 $('lobby').hidden=mode!=='pause';
 $('quickRank').hidden=$('goHome').hidden=!['end','pass'].includes(mode);
 if(mode==='ready')refreshHome();
 if(mode==='pass'&&stage===2&&hosted&&!granted)$('again').textContent='验证后进入第三关';
}
function toLobby(){
 stopSpeech();clearInput();closePanel();stage=1;mode='ready';init();homeButtons();switchScreen()
}
function setupUI(){
 if(hosted){
  const pending=localRead(CLOUD_KEY+'.guest');
  if(pending?.v===3&&!pending.owner){
   try{merge(decodeSave(JSON.stringify({...pending,owner:'guest'})))}catch{}
  }
 }
 $('begin').onclick=()=>enterGate(book.clear?1:highestGate(),book.clear?null:book.pages[highestGate()]);
 $('chapters').onclick=showMap;
 $('lobby').onclick=$('goHome').onclick=toLobby;
 $('quickRank').onclick=$('rank').onclick=()=>showPanel('speed');
 $('cloud').onclick=$('sync').onclick=()=>showPanel('archive');
 $('author').onclick=()=>openSupport(0);
 $('refresh').onclick=()=>showPanel('speed');
 $('follow').onclick=()=>visit(false);$('triple').onclick=()=>visit(true);
 $('who').textContent=toyConfig.name;
 $('retry').onclick=()=>{backoff=0;syncCloud()};
 $('check').onclick=()=>{if(hosted)checkPass(++viewId);else closePanel()};
 $('retry').hidden=!hosted;
 if(!hosted)$('check').textContent='返回游戏';
 for(const btn of document.querySelectorAll('#sheet .close'))btn.onclick=closePanel;
 $('sheet').onclick=e=>{if(e.target===$('sheet'))closePanel()};
 for(const id of ['fx','auto'])$(id).addEventListener('click',savePrefs);
 window.addEventListener('focus',()=>{
  if(activePanel==='patron'&&hosted&&!$('check').disabled)checkPass(++viewId)
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&dirty)syncCloud();
  if(!document.hidden&&hosted&&Date.now()-syncedAt>60000)syncCloud()
 });
 switchScreen();applyPrefs();refreshHome();
 if(hosted){
  if(api())syncCloud();
  else window.addEventListener('load',syncCloud,{once:true})
 }
}
