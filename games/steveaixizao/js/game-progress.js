
const campaignKey='croco-campaign-v1',optionsKey='croco-game-options-v1';
const campaignId=n=>Number.isInteger(n)&&n>=0&&n<=1023;
const PLAYBACK_SPEEDS=Object.freeze([1,2,4,8,.5]);
// Temporary release switch: retain the testing tools for later re-enabling.
const TESTING_FEATURES_ENABLED=false;
function nextPlaybackSpeed(speed){return PLAYBACK_SPEEDS[(PLAYBACK_SPEEDS.indexOf(speed)+1)%PLAYBACK_SPEEDS.length];}
function formatRunTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return'—';const n=Math.floor(seconds);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function loadGameOptions(storage){let value={};try{value=JSON.parse(storage.getItem(optionsKey)||'{}')||{};}catch{}return{quality:['smooth','balanced','sharp'].includes(value.quality)?value.quality:'balanced',hints:value.hints!==false,unlockAll:value.unlockAll===true,unlimitedItems:value.unlimitedItems===true};}
function saveGameOptions(storage,options){try{storage.setItem(optionsKey,JSON.stringify(options));return true;}catch{return false;}}
function renderProfile(quality,width,height,dpr){const [budget,cap]=quality==='smooth'?[800000,1]:quality==='sharp'?[2200000,1.5]:[1400000,1.25];return Math.max(.5,Math.min(dpr,cap,Math.sqrt(budget/Math.max(1,width*height))));}
class CampaignProgress{
 constructor(storage,ids){
  this.storage=storage;this.ids=[...new Set(ids.filter(campaignId))];this.cleared=new Set;this.stars={};this.bestTimes={};this.bestSteps={};this.lastLevel=null;this.persistent=true;
  const read=key=>{try{return JSON.parse(storage.getItem(key)||'null');}catch{return null;}};
  const old=read('croco-bath-v1'),scores=read('croco-bath-stars-v1'),data=read(campaignKey);
  if(Array.isArray(old))for(const id of old)if(campaignId(id))this.cleared.add(id);
  // The legacy game only wrote ratings after a clear, including zero-star clears.
  if(scores&&typeof scores==='object'&&!Array.isArray(scores))for(const[k,n]of Object.entries(scores))if(campaignId(Number(k))&&Number.isInteger(n)&&n>=0&&n<=3){this.stars[k]=n;this.cleared.add(Number(k));}
  if(data&&data.version===1){if(Array.isArray(data.cleared))for(const id of data.cleared)if(campaignId(id))this.cleared.add(id);if(campaignId(data.lastLevel))this.lastLevel=data.lastLevel;if(data.bestTimes&&typeof data.bestTimes==='object')for(const[k,n]of Object.entries(data.bestTimes))if(campaignId(Number(k))&&Number.isFinite(n)&&n>0)this.bestTimes[k]=n;}
  if(data?.version===1&&data.bestSteps&&typeof data.bestSteps==='object')for(const[k,r]of Object.entries(data.bestSteps))if(campaignId(Number(k))&&r&&Number.isInteger(r.stars)&&r.stars>=0&&r.stars<=3&&validOperationSteps(r.steps))this.bestSteps[k]={stars:r.stars,steps:r.steps};
 }
 get frontier(){let n=0;this.ids.forEach((id,i)=>{if(this.cleared.has(id))n=Math.max(n,i+1);});return Math.min(n,this.ids.length-1);}
 unlocked(id){const at=this.ids.indexOf(id);return at>=0&&at<=this.frontier;}
 get completedCount(){return this.ids.filter(id=>this.cleared.has(id)).length;}
 get totalStars(){return this.ids.reduce((sum,id)=>sum+(this.stars[id]||0),0);}
 recommended(){if(this.lastLevel!==null&&this.unlocked(this.lastLevel)&&!this.cleared.has(this.lastLevel))return this.lastLevel;return this.ids.find(id=>this.unlocked(id)&&!this.cleared.has(id))??this.ids.at(-1)??0;}
 next(id){const i=this.ids.indexOf(id);return i>=0?this.ids[i+1]??null:null;}
 remember(id){if(!this.unlocked(id))return false;this.lastLevel=id;this.save();return true;}
 complete(id,stars,seconds,steps){
  if(!this.unlocked(id))return{first:false,unlocked:null,trial:id<0};const before=this.frontier,first=!this.cleared.has(id);this.cleared.add(id);this.lastLevel=id;
  this.stars[id]=Math.max(this.stars[id]||0,Math.max(0,Math.min(3,Math.floor(Number(stars)||0))));if(Number.isFinite(seconds)&&seconds>0)this.bestTimes[id]=Math.min(this.bestTimes[id]??Infinity,seconds);
  this.recordSteps(id,stars,steps);
  const unlocked=this.frontier>before?this.ids[this.frontier]:null;this.save();return{first,unlocked,trial:false};
 }
 recordSteps(id,stars,steps){if(!this.ids.includes(id)||!this.cleared.has(id)||stars!==this.stars[id]||!validOperationSteps(steps))return false;const r=this.bestSteps[id];if(!r||r.stars!==stars||steps<r.steps){this.bestSteps[id]={stars,steps};return true;}return false;}
 rate(id,stars,steps){if(!this.ids.includes(id)||!this.cleared.has(id))return;const n=Math.max(0,Math.min(3,Math.floor(Number(stars)||0))),raised=n>(this.stars[id]||0);if(raised)this.stars[id]=n;const changed=this.recordSteps(id,n,steps);if(raised||changed)this.save();}
 save(){try{this.storage.setItem(campaignKey,JSON.stringify({version:1,cleared:[...this.cleared],lastLevel:this.lastLevel,bestTimes:this.bestTimes,bestSteps:this.bestSteps}));this.storage.setItem('croco-bath-v1',JSON.stringify([...this.cleared]));this.storage.setItem('croco-bath-stars-v1',JSON.stringify(this.stars));this.persistent=true;}catch{this.persistent=false;}}
}
