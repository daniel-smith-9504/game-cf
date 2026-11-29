(function(root){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const MAX_RANK_SCORE=16777215;
  function random(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
  class EndlessRun{
    constructor(seed=Date.now()){
      this.seed=seed>>>0;this.rng=random(this.seed);this.distance=0;this.x=0;this.targetX=0;this.strength=18;this.peak=18;this.points=0;this.score=0;this.collected=0;this.combo=0;this.maxCombo=0;this.state='running';this.events=[];this.items=[];this.row=0;this.nextZ=30;this.serial=0;this.speed=22;this.elapsed=0;this.invulnerable=0;this.epoch=0;this.generate();
    }
    emit(type,data={}){this.events.push({type,...data});}
    move(x){this.targetX=clamp(x,-1.16,1.16);}
    add(type,x,z){this.items.push({id:++this.serial,type,x,z,done:false});}
    generate(){
      while(this.nextZ<this.distance+330){
        const z=this.nextZ,row=this.row++,lane=Math.floor(this.rng()*3)-1;
        this.add(row%4===3?'milk':'weight',lane,z);this.add('weight',lane,z+6);
        if(row>4){const other=[-1,0,1].filter(x=>x!==lane),hazard=other[Math.floor(this.rng()*2)];this.add(row%3===0?'blackhole':'spike',hazard,z+1);
          if(row>24&&row%7===0)this.add('blackhole',other.find(x=>x!==hazard),z+1);
        }
        this.nextZ+=18;this.epoch++;
      }
      this.items.sort((a,b)=>a.z-b.z||a.id-b.id);
    }
    finish(reason){if(this.state!=='running')return;this.state='ended';this.reason=reason;this.score=Math.floor(this.distance*2)+this.points;this.emit('ended',{reason});}
    tick(dt){
      if(this.state!=='running'||!Number.isFinite(dt)||dt<=0)return;
      dt=Math.min(dt,.05);this.elapsed+=dt;this.speed=22+Math.min(16,this.elapsed/22);this.invulnerable=Math.max(0,this.invulnerable-dt);
      const previous=this.distance,next=previous+this.speed*dt;this.x+=(this.targetX-this.x)*Math.min(1,dt*14);this.distance=next;
      // Black holes are checked first, even during red-spike invulnerability.
      const crossed=this.items.filter(i=>!i.done&&i.z>=previous-.001&&i.z<=next);
      const hole=crossed.find(i=>i.type==='blackhole'&&Math.abs(i.x-this.x)<=.51);
      if(hole){hole.done=true;this.distance=hole.z;this.finish('blackhole');return;}
      for(const item of crossed){item.done=true;if(Math.abs(item.x-this.x)>.46)continue;
        if(item.type==='milk'||item.type==='weight'){
          const gain=(item.type==='milk'?45:18)+(++this.combo%5===0?6:0);this.strength+=gain;this.peak=Math.max(this.peak,this.strength);this.collected++;this.maxCombo=Math.max(this.maxCombo,this.combo);this.points+=(item.type==='milk'?150:70)+Math.min(this.combo,40)*3;this.emit('collect',{item,gain,combo:this.combo});
        }else if(item.type==='spike'&&this.invulnerable<=0){this.strength=Math.max(18,this.strength-14);this.combo=0;this.invulnerable=.45;this.emit('hurt',{item,loss:14});}
      }
      const oldLength=this.items.length;this.items=this.items.filter(i=>i.z>this.distance-28);if(oldLength!==this.items.length)this.epoch++;
      this.generate();this.score=Math.floor(this.distance*2)+this.points;
    }
    get rankScore(){return Math.min(MAX_RANK_SCORE,Math.max(0,Math.floor(this.score)));}
  }
  const api={EndlessRun,clamp,MAX_RANK_SCORE};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NaiwaEndless=api;
})(typeof window!=='undefined'?window:globalThis);
