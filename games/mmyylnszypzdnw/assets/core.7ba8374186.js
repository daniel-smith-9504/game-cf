(function(root){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function random(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
  function makeLevel(level){
    const rng=random(61023+level*137),length=540+(level-1)*70,items=[];
    const walls=[156,316,476].filter(z=>z<length-40);
    for(let z=32,row=0;z<length-30;z+=16,row++){
      if(walls.some(w=>Math.abs(w-z)<15))continue;
      const safe=(Math.floor(row/3)+level-1)%3-1;
      items.push({type:row%5===3?'milk':'weight',x:safe,z});
      if(row%3===1)items.push({type:'weight',x:safe,z:z+5});
      if(row>2){let hazard=[-1,0,1].filter(x=>x!==safe)[rng()>.5?1:0];items.push({type:row%6===0?'gate':'spike',x:hazard,z:z+2});}
      if(level>1&&row%4===0)items.push({type:'spike',x:[-1,0,1].find(x=>x!==safe&&!items.some(a=>a.z===z+2&&a.x===x)),z:z+3});
    }
    walls.forEach((z,i)=>{items.push({type:'wall',x:0,z,need:22+i*12+(level-1)*5});items.push({type:'milk',x:0,z:z-10});});
    return{length,items:items.sort((a,b)=>a.z-b.z)};
  }
  class Run{
    constructor(level=1){this.level=level;Object.assign(this,makeLevel(level));this.distance=0;this.x=0;this.targetX=0;this.strength=18;this.score=0;this.combo=0;this.maxCombo=0;this.walls=0;this.state='running';this.invulnerable=0;this.events=[];this.speed=22+(level-1)*2;}
    emit(type,data={}){this.events.push({type,...data});}
    move(x){this.targetX=clamp(x,-1.16,1.16);}
    tick(dt){
      if(this.state!=='running')return;
      this.invulnerable=Math.max(0,this.invulnerable-dt);
      this.x+=(this.targetX-this.x)*Math.min(1,dt*14);this.distance+=this.speed*dt;
      for(const item of this.items){
        if(item.done||item.z>this.distance)continue;item.done=true;
        if(item.z<this.distance-this.speed*dt-.1)continue;
        if(item.type==='wall'){if(this.strength<item.need){this.state='failed';this.emit('failed',{reason:'wall',need:item.need});break;}this.strength-=6;this.score+=250;this.walls++;this.emit('break',{item});continue;}
        if(Math.abs(item.x-this.x)>.46)continue;
        if(item.type==='weight'||item.type==='milk'){
          this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);const gain=(item.type==='milk'?12:6)+(this.combo%5===0?3:0);this.strength=clamp(this.strength+gain,0,180);this.score+=(item.type==='milk'?120:60)+Math.min(this.combo,20)*5;this.emit('collect',{item,gain,combo:this.combo});
        }else if(this.invulnerable<=0){const loss=item.type==='gate'?18:14;this.strength=Math.max(0,this.strength-loss);this.combo=0;this.invulnerable=.45;this.emit('hurt',{item,loss});if(this.strength<=0){this.state='failed';this.emit('failed',{reason:'empty'});break;}}
      }
      if(this.state==='running'&&this.distance>=this.length){this.distance=this.length;this.state='battle';this.emit('finish');}
    }
    push(position){if(this.state!=='battle')return null;const accuracy=clamp(1-Math.abs(position-.5)*2,0,1),multiplier=1+accuracy*3,force=Math.round(this.strength*multiplier),opponent=110+(this.level-1)*24,won=force>=opponent;const meters=Math.round(8+force*.35);this.score+=Math.round(force*10)+(won?1000:0);this.state=won?'won':'failed';return{won,accuracy,multiplier,force,opponent,meters,score:this.score,stars:won?(accuracy>.8?3:accuracy>.45?2:1):0};}
  }
  class Duel{
    constructor(strength,level=1){this.strength=strength;this.level=level;this.playerMax=400;this.playerHp=400;this.enemyMax=512+(level-1)*42;this.enemyHp=this.enemyMax;this.turn='player';this.round=1;this.score=0;this.lastDamage=0;}
    playerHit(position){if(this.turn!=='player')return null;const accuracy=clamp(1-Math.abs(position-.5)*2,0,1);const damage=Math.round(63+accuracy*(120+this.strength*.54));this.enemyHp=Math.max(0,this.enemyHp-damage);this.lastDamage=damage;this.score+=damage*10;this.turn=this.enemyHp===0?'won':'enemy';return{damage,accuracy,perfect:accuracy>.82,knockout:this.enemyHp===0};}
    enemyHit(){if(this.turn!=='enemy')return null;const damage=82+(this.level-1)*9;this.playerHp=Math.max(0,this.playerHp-damage);this.turn=this.playerHp===0?'lost':'player';this.round++;return{damage,knockout:this.playerHp===0};}
  }
  const api={Run,Duel,makeLevel,clamp};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NaiwaCore=api;
})(typeof window!=='undefined'?window:globalThis);
