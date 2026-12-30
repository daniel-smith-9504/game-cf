'use strict';
// Training has its own results. It cannot consume a run save or unlock items.
const timeGoals=chapters.map(d=>BALANCE.首领[d.boss].速胜秒);
const trainingBuilds=[
 {sun:1,swift:1,fly:1,body:1},
 {sun:2,swift:2,body:1,fly:2,palm:1},
 {sun:2,swift:2,body:2,palm:2,fly:2,ring:1},
 {sun:3,swift:3,body:2,bolt:2,fly:3,ring:2},
 {sun:3,swift:3,body:3,fly:3,bolt:3,ring:3},
 {moon:4,swift:4,flow:3,fly:4,bolt:3,ring:3},
 {sun:4,swift:4,body:4,fan:3,bolt:4,ring:3},
 {sun:4,swift:4,body:4,fly:4,bolt:4,ring:4}
];
function seconds(n){return Number.isFinite(n)?n.toFixed(1)+' 秒':'—'}
function stars(n){return '★'.repeat(n)+'☆'.repeat(3-n)}
function sealGrade(j){
 const lapse=j.victoryAt-j.launch;
 return 1+Number(!j.injuries)+Number(lapse<=timeGoals[j.id])
}
function recordLord(o){
 const j=o.route;
 if(j.recorded)return;
 j.recorded=true;
 let entry=prefs.records[j.id];
 if(!entry)entry=prefs.records[j.id]={wins:0,hard:0,stars:0};
 const elapsed=j.victoryAt-j.launch;
 if(j.training){
  entry.bestPractice=min(entry.bestPractice||Infinity,elapsed);
 }else{
  entry.wins++;if(j.hard)entry.hard++;
  entry.stars=max(entry.stars,sealGrade(j));
  entry.fast=min(entry.fast||Infinity,elapsed)
 }
 save()
}
function inspectBoss(id){
 if(!['road','statue'].includes(mode)||!chapters[id])return;
 const d=chapters[id],entry=prefs.records[id]||{},available=id<=max(prefs.reached||0,prefs.cleared||0);
 const last=d.attacks.join('　·　');
 menu('scroll',d.boss,'<div class="manual"><div>'+lordArt(id)+'</div><div><h2>'+last+'</h2><p>'+d.counter+'</p>'+
 '<div class="rule"></div><p>破关 '+(entry.wins||0)+' 次　·　修罗 '+(entry.hard||0)+' 次</p>'+
 '<p>正式最快 '+seconds(entry.fast)+'　·　试炼 '+seconds(entry.bestPractice)+'</p>'+
 '<p class="scoreMarks">'+stars(entry.stars||0)+'　击破 / 无伤 / '+timeGoals[id]+' 秒内</p></div></div>'+
 '<p class="sub">'+(g?'可在山门进入首领试炼':available?'试炼使用当前主修与预设功法，不影响行程和解锁':'在正式行程中遇见首领后开放试炼')+'</p>'+
 actions(btn('toRoad','返回行卷'),btn('model'+id,'观真容'),!g&&available?btn('train'+id,'单独试炼',true):''),chapterTitle(id)+' · '+d.title,'toRoad')
}
function training(id){
 if(!Number.isInteger(id)||id<0||id>7||id>max(prefs.reached||0,prefs.cleared||0))return;
 if(id>0)return patron.require(()=>beginTraining(id));
 beginTraining(id)
}
function beginTraining(id){
 if(!glDraw&&!lost)initGL();
 g=journey(fresh(prefs.weapon,prefs.skin),id,null,false);
 let j=g.route;
 clearBattle(g);
 g.learn=Object.assign({},trainingBuilds[id]);
 g.arts.known=techniques.concat(seals).map((_,i)=>i);
 g.lv=[9,15,19,24,27,30,32,35][id];g.rank=min(9,[5,7,8,9,9,9,9,9][id]);
 g.rackVersion++;
 g.hp=g.maxHp=heroMaxHp(g);g.bosses=id;g.charge=100;
 if(id>=3)j.bag[0]=1;if(id>=4)j.bag[7]=1;
 if(id>=5)j.bag[5]=1;if(id>=6)j.bag[0]=2;
 j.phase='intro';j.training=true;
 mode='intro';engage()
}
function trainingResult(){
 const j=g.route,won=j.phase==='loot';
 if(won)recordLord(g);
 const t=(won?j.victoryAt:g.t)-j.launch;
 menu('trainEnd',won?'试炼告捷':'再接再厉','<div class="trialTime">'+seconds(t)+'</div><h2>'+j.def.boss+' · '+forms[g.weapon][1]+'</h2>'+
 '<div class="slot">'+(won?'受击 '+j.injuries+' 次　·　看破 '+j.perfects+' 次　·　破绽 '+j.breaks+' 次　·　最快 '+seconds(prefs.records[j.id].bestPractice):'剩余气血 '+Math.ceil(100*j.boss.hp/j.boss.max)+'%')+'</div>'+
 '<p>'+j.def.counter+'</p>'+actions(btn('home','返回山门'),btn('train'+j.id,'重试',true)),'演武 · 独立计时','home')
}
function storyVictory(){
 const j=g.route;j.storySeen=true;
 switchTo('story');panel.className='cinema';
 panel.innerHTML='<div class="splash">'+lordArt(7)+'<div class="curtain"></div><div class="lordCopy">'+
 '<div class="minor">上下两卷 · 第 '+(j.cycle+1)+' 轮</div><h1>墨尽天明</h1><p>墨龙散作春雨，渡口又亮起了渔火。</p>'+
 '<div class="moveLine">斩敌 '+g.kills+'　·　破关 '+g.bosses+'　·　上卷 '+format(g.upperTime)+'　下卷 '+format(g.played-g.upperTime)+'</div>'+
 '<p>可收功归隐，或携此身功法再入轮回。</p><button class="brush" data-do="endingLoot">收取秘宝</button></div></div>'
}
function inspectSculpt(id){
 if(!glDraw&&!lost)initGL();
 if(!glDraw){toast('当前设备处于轻量模式');return}
 const d=chapters[id];
 preview={x:0,z:0,land:0,statue:id,rotation:-.42};
 menu('statue',d.boss,'<div class="modelCard"><p>'+d.story+'</p><div class="rule"></div><h2>'+d.attacks.join(' · ')+'</h2><p>'+d.counter+'</p></div>'+
 actions(btn('model'+(id+7)%8,'上一位'),btn('model'+(id+1)%8,'下一位'))+actions(btn('codex'+id,'返回首领录',true)),d.title+' · 镇关首领','codex'+id)
}
function trialClick(a){
 if(a.startsWith('model')&&(mode==='scroll'||mode==='statue'))inspectSculpt(Number(a.slice(5)));
 if(a.startsWith('codex'))inspectBoss(Number(a.slice(5)));
 if(a.startsWith('train')&&(mode==='scroll'||mode==='trainEnd'))training(Number(a.slice(5)));
 if(a==='endingLoot'&&mode==='story')spoils()
}

