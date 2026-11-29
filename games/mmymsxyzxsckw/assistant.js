'use strict';
// An offline strategy assistant: chooses a draw cadence and manages automatic flips.
// All results use the same rollResults() path as manual play.
let aiRun=null,aiReport='',aiReportVisible=false;
const AI_MODES=new Set(['SSR','collect','ten']);
function isAIRunning(session){return aiRun===session&&!session.controller.signal.aborted;}
function aiDelay(ms,session){
  if(!isAIRunning(session))return Promise.resolve(false);
  return new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);session.controller.signal.removeEventListener('abort',done);resolve(isAIRunning(session));};
    const timer=setTimeout(done,ms);session.controller.signal.addEventListener('abort',done,{once:true});
  });
}
function aiDrawCount(session){const remaining=session.budget-session.drawn;return session.mode==='ten'?Math.min(10,remaining):1;}
function aiGoalReached(session){return session.mode==='SSR'?session.ssr>0:session.mode==='collect'?session.newFriends>0:false;}
function recordAIRound(session,results){
  session.drawn+=results.length;session.ssr+=results.filter(c=>c.tier==='SSR').length;
  for(const c of results)if(!session.met.has(c.id)){session.met.add(c.id);session.newFriends++;}
  updateAssistantUI();
}
function updateAssistantUI(){
  const running=Boolean(aiRun),unlimited=running&&aiRun.budget===Infinity;
  const ready=$('#ai-mode').value==='ten'&&$('#ai-budget').value==='unlimited'?'无限连抽已就绪，金币用完或你点停止时结束。':'你定目标，我来抽卡、翻牌、收进图鉴。';
  const progress=running?(unlimited?`无限代抽中 · 已抽 ${aiRun.drawn} 次`:`小星代抽中 · ${aiRun.drawn} / ${aiRun.budget} 抽`):'';
  const message=running?`${progress} · SSR ${aiRun.ssr} 张 · 新朋友 ${aiRun.newFriends} 位`:aiReport||ready;
  $('#ai-status').textContent=message;$('#ai-result-status').textContent=message;
  $('#ai-result-bar').classList.toggle('hidden',!running&&!aiReportVisible);
  $('#ai-start').classList.toggle('hidden',running);$('#ai-stop').classList.toggle('hidden',!running);$('#ai-result-stop').classList.toggle('hidden',!running);
  $('#ai-mode').disabled=$('#ai-budget').disabled=running;
  $('#ai-start').disabled=drawBusy||importBusy||state.coins<($('#ai-mode').value==='ten'?Math.min(10,Number($('#ai-budget').value)||10):1)*PULL_COST;
  $('#draw-one').disabled=running||drawBusy||importBusy||state.coins<PULL_COST;
  $('#draw-ten').disabled=running||drawBusy||importBusy||state.coins<10*PULL_COST;
  $('#again-btn').disabled=running||drawBusy||importBusy||state.coins<lastDrawCount*PULL_COST;
  $('#result-close').textContent=running?'停止并收入图鉴 →':'收入图鉴 →';
  $('.ai-panel').classList.toggle('running',running);
}
function stopAI(reason='已停止'){
  const session=aiRun;if(!session)return;
  aiRun=null;session.controller.abort();
  aiReport=`${reason} · 本次 ${session.drawn} 抽，SSR ${session.ssr} 张，新朋友 ${session.newFriends} 位。已全部存档。`;
  aiReportVisible=true;updateAssistantUI();playSound(reason==='已停止'?'aiStop':'finish');toast(aiReport);
}
async function startAI(){
  if(aiRun||drawBusy||importBusy)return;
  const mode=$('#ai-mode').value,rawBudget=$('#ai-budget').value;
  const unlimited=rawBudget==='unlimited',budget=unlimited?Infinity:Number(rawBudget);
  if(!AI_MODES.has(mode)||(!unlimited&&![10,50,100].includes(budget)))return;
  if(mode==='collect'&&pool.every(c=>bestTier(c.id))){toast('当前卡池的朋友已经全部相遇啦，试试追 SSR 或连续十连吧。');return;}
  const session={mode,budget,drawn:0,ssr:0,newFriends:0,met:new Set(pool.filter(c=>bestTier(c.id)).map(c=>c.id)),controller:new AbortController()};
  aiRun=session;aiReport='';aiReportVisible=true;warmAudio();playSound('aiStart');updateAssistantUI();
  try{
    if(!await aiDelay(250,session))return;
    while(isAIRunning(session)&&session.drawn<session.budget){
      if(document.hidden){stopAI('离开页面，已暂停');return;}
      const results=await draw(aiDrawCount(session),session);
      if(!isAIRunning(session))return;
      if(!results){stopAI(session.drawn<session.budget&&state.coins<aiDrawCount(session)*PULL_COST?'金币不足，已停止':'本轮未完成，已停止');return;}
      for(let i=0;i<results.length;i++){
        if(!await aiDelay(130,session))return;
        reveal(i);
      }
      if(!await aiDelay(results.some(c=>c.tier==='SSR')?1400:850,session))return;
      if(aiGoalReached(session)){stopAI(mode==='SSR'?'追到 SSR 啦':'遇到新朋友啦');return;}
    }
    if(isAIRunning(session))stopAI('本次代抽完成');
  }catch(error){if(isAIRunning(session))stopAI('遇到问题，已停止');console.error(error);}
}
function setupAssistant(){
  $('#ai-start').addEventListener('click',startAI);$('#ai-stop').addEventListener('click',()=>stopAI());$('#ai-result-stop').addEventListener('click',()=>stopAI());
  for(const selector of ['#ai-mode','#ai-budget'])$(selector).addEventListener('change',()=>{aiReport='';updateAssistantUI();});
  $('#draw-dialog').addEventListener('close',()=>{if(aiRun)stopAI();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&aiRun)stopAI('离开页面，已暂停');});
  window.addEventListener('pagehide',()=>{if(aiRun)stopAI('离开页面，已暂停');});
  updateAssistantUI();
}
