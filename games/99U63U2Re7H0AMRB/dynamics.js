(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ReactorLive=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const hash=x=>{let s=Math.imul((x|0)^0x3c6ef35f,0x45d9f3b);s=Math.imul(s^(s>>>16),0x45d9f3b);return((s^(s>>>16))>>>0)/4294967296;};
function noise(x){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return mix(hash(i),hash(i+1),u)*2-1;}
function field(x,z,t){const ix=Math.floor(x),iz=Math.floor(z),fx=smooth(0,1,x-ix),fz=smooth(0,1,z-iz);const n=(a,b)=>noise(t+hash(a*7127+b*4211)*91);return mix(mix(n(ix,iz),n(ix+1,iz),fx),mix(n(ix,iz+1),n(ix+1,iz+1),fx),fz);}
const Bounce=typeof module==='object'&&module.exports?require('./bounce-motion.js'):globalThis.ReactorBounce;
class Dynamics{
 constructor(channels,params={}){
  this.channels=channels;this.config=channels.config;
  this.params={response:1.08,stroke:5.2,damping:.84,chaos:0,mode:'spectrum',autoGain:true,liveCapture:false};
  this.bands=new Float32Array(64);this.radial=new Float32Array(17);this.filtered=new Float32Array(17);
  this.states=channels.map(c=>({height:0,velocity:0,spectrumHeight:0,spectrumVelocity:0,target:0,energy:0,impact:0,flux:0,r:Math.sqrt(c.x*c.x+c.z*c.z)/this.config.gridRadius,phase:hash(c.x*7127+c.z*4211),pressure:0,stuckUntil:0}));
  const rings=new Map();
  channels.forEach((c,i)=>{const key=c.x*c.x+c.z*c.z;if(!rings.has(key))rings.set(key,[]);rings.get(key).push(i);});
  this.rings=[...rings.values()];this.ringIndices=this.rings.map(r=>r[0]);this.ringWeights=new Uint16Array(channels.length);for(const r of this.rings)this.ringWeights[r[0]]=r.length;this.allIndices=channels.map((_,i)=>i);
  // Each spatial noise lattice corner is evaluated once per tick, with the
  // same double-precision interpolation as the original per-rod field().
  const nodes=new Map();this.fieldNodes=[];
  const corner=(x,z)=>{const key=x+','+z;if(!nodes.has(key)){nodes.set(key,this.fieldNodes.length);this.fieldNodes.push({offset:hash(x*7127+z*4211)*91,value:0});}return nodes.get(key);};
  this.fieldCells=channels.map(c=>{const x=c.worldX*.41,z=c.worldZ*.41,ix=Math.floor(x),iz=Math.floor(z);return{a:corner(ix,iz),b:corner(ix+1,iz),c:corner(ix,iz+1),d:corner(ix+1,iz+1),fx:smooth(0,1,x-ix),fz:smooth(0,1,z-iz)};});
  this.previous=new Float32Array(channels.length);this.bounce=new Bounce.Motion();
  this.reset();this.setParams(params);
 }
 reset(){this.time=0;this.tick=0;this.level=0;this.rawLevel=0;this.bass=0;if(this.gainEnv==null)this.gainEnv=.6;if(this.gain==null)this.gain=1;this.lastSpectrumTime=0;this.impulse=0;this.prevBass=0;this.lastBeat=-1;this.hardContacts=0;this.maxHeight=0;this.totalHeight=0;this.totalExposedLength=0;this.maxObserved=0;this.maxSpeed=0;this.maxAcceleration=0;this.fluxConsumed=true;this.chaosAmount=0;this.bounceBlend=0;this.twist=0;this.shared=true;this.bounce.reset();this.bands.fill(0);this.radial.fill(0);this.filtered.fill(0);this.previous.fill(0);for(const s of this.states)Object.assign(s,{height:0,velocity:0,spectrumHeight:0,spectrumVelocity:0,target:0,energy:0,impact:0,flux:0,pressure:0,stuckUntil:0});return this;}
 setParams(p={}){
  for(const [k,lo,hi]of[['response',.2,6],['stroke',.5,5.2],['damping',.35,1.25],['chaos',0,1]])if(p[k]!==undefined)this.params[k]=clamp(+p[k],lo,hi);
  if(['spectrum','bounce','ripple','chaos'].includes(p.mode)){
   const mode=p.mode==='bounce'?'bounce':'spectrum';
   if(mode==='bounce'&&this.params.mode!=='bounce')this.bounce.twist=this.twist;
   this.params.mode=mode;
  }
  if(p.autoGain!==undefined)this.params.autoGain=!!p.autoGain;
  if(p.liveCapture!==undefined)this.params.liveCapture=!!p.liveCapture;
  return this.params;
 }
 autoGainFor(bands,dt){
  let sum=0,peak=0;for(let i=0;i<64;i++){const v=clamp(+bands[i]);sum+=v;if(v>peak)peak=v;}const raw=sum/64;this.rawLevel=raw;
  if(this.params.autoGain===false){this.gain=1;return 1;}
  if(raw>.02&&dt>0){const k=peak>this.gainEnv?1-Math.exp(-dt/.35):1-Math.exp(-dt/4);this.gainEnv+=(peak-this.gainEnv)*k;}
  const target=clamp(.82/Math.max(.05,this.gainEnv),.7,3);if(dt>0)this.gain+=(target-this.gain)*(1-Math.exp(-dt/.5));
  return 1+(this.gain-1)*smooth(.008,.04,raw);
 }
 setSpectrum(bands){const dt=clamp(this.time-this.lastSpectrumTime,0,.25);this.lastSpectrumTime=this.time;const g=this.autoGainFor(bands,dt);let sum=0,bass=0;for(let i=0;i<64;i++){const v=clamp(clamp(+bands[i])*g);this.bands[i]=v;sum+=v;if(i<18)bass+=v;}const level=sum/64;this.level=level;this.bass=bass/18;
  const onset=Math.max(0,this.bass-this.prevBass);this.prevBass=this.bass;if(onset>.07&&this.bass>.10)this.bounce.onset(this.time);this.impulse=Math.max(this.impulse,onset*3.4);
  for(let k=0;k<17;k++){const r=k/16,hz=r<.28?35*Math.pow(180/35,r/.28):r<.83?180*Math.pow(3200/180,(r-.28)/.55):3200*Math.pow(10000/3200,(r-.83)/.17),b=clamp(Math.log(hz/35)/Math.log(14000/35)*63,0,63),j=Math.floor(b);this.radial[k]=mix(this.bands[j],this.bands[Math.min(j+1,63)],b-j);}
  for(let k=0;k<17;k++)this.filtered[k]=.12*this.radial[Math.max(0,k-1)]+.76*this.radial[k]+.12*this.radial[Math.min(16,k+1)];
  const fresh=this.fluxConsumed;this.fluxConsumed=false;
  for(const ring of this.rings){const i=ring[0],s=this.states[i],b=s.r*16,j=Math.min(16,Math.floor(b)),e=mix(this.filtered[j],this.filtered[Math.min(16,j+1)],b-j),flux=Math.max(fresh?0:s.flux,e-this.previous[i]);for(const idx of ring){this.states[idx].flux=flux;this.states[idx].energy=e;this.previous[idx]=e;}}
 }
 step(dt=1/240){this.fluxConsumed=true;const p=this.params,t=this.time,mode=p.mode,gate=smooth(.018,.16,this.level),blend=1-Math.exp(-dt*6);
  this.bounceBlend+=((mode==='bounce'?1:0)-this.bounceBlend)*blend;
  this.bounce.update(dt,mode==='bounce');
  const goalTwist=mode==='bounce'?this.bounce.twist:0;
  const angleDelta=Math.atan2(Math.sin(goalTwist-this.twist),Math.cos(goalTwist-this.twist));
  this.twist=(this.twist+angleDelta*(1-Math.exp(-dt*12)))%(Math.PI*2);
  if(this.twist<0)this.twist+=Math.PI*2;
  this.chaosAmount+=((mode==='spectrum'?p.chaos:0)-this.chaosAmount)*blend;
  this.impulse*=Math.exp(-dt*16);
  const chaos=mode==='bounce'?0:this.chaosAmount;
  if(chaos>.001)this.shared=false;if(chaos>.001&&gate>.001)for(const n of this.fieldNodes)n.value=noise(t*.85+n.offset);
  for(const i of this.shared?this.ringIndices:this.allIndices){
   const s=this.states[i],c=this.channels[i],limit=p.stroke*(1-.34*smooth(.72,1,s.r));
   const previousHeight=s.height,previousVelocity=s.velocity;
   s.height=s.spectrumHeight;s.velocity=s.spectrumVelocity;
   const floorGate=mix(.055,.026,smooth(.35,.95,s.r));
   const drive=clamp((s.energy*p.response-floorGate)/(.785-floorGate));let target=limit*clamp(Math.pow(drive,1.52)+.24*s.flux),releaseAcceleration=0;
   if(chaos>.001&&gate>.001){const cell=this.fieldCells[i],nodes=this.fieldNodes,patch=mix(mix(nodes[cell.a].value,nodes[cell.b].value,cell.fx),mix(nodes[cell.c].value,nodes[cell.d].value,cell.fx),cell.fz),local=noise(t*(3.8+s.phase*4)+s.phase*137);const force=(.65*patch+.35*local)*limit*chaos*.43*gate;target=clamp(target+force+limit*chaos*.10*gate*Math.max(0,patch),0,limit);
    if(chaos>.20&&t>s.stuckUntil&&target>s.height+.5&&s.velocity<.6&&local>.78){s.stuckUntil=t+.035+.055*s.phase;s.pressure=target-s.height;}
    if(t<s.stuckUntil)target=mix(target,s.height,.85);else if(s.pressure>0){releaseAcceleration=Math.min(65,s.pressure*20)*chaos;s.pressure=0;}
   }
   if(this.level<.002)target=0;s.target=target;
   if(p.liveCapture&&s.flux>.025&&target>s.height)s.velocity+=Math.min(1.6,s.flux*3.6)*limit*.45;
   const damping=p.damping;
   const riseBoost=p.liveCapture&&target>s.height?1.45:1;
   const omega=mix(target>s.height?22:20,target>s.height?30:29,s.r)*riseBoost*(1+chaos*(s.phase-.5)*.20),zeta=damping*(1+chaos*(s.phase-.5)*.18);
   let acceleration=clamp(omega*omega*(target-s.height)-2*zeta*omega*s.velocity+releaseAcceleration,-140,140);
   const remaining=limit-s.height,upStop=Math.max(0,s.velocity)**2/280+Math.max(0,s.velocity)*dt+.02;
   if(s.velocity>0&&remaining<upStop)acceleration=-140;
   let v=s.velocity+acceleration*dt;
   let up=Math.min(mix(13.5,14.5,s.r),Math.sqrt(280*Math.max(0,limit-.008-s.height))),down=Math.min(mix(14,15.5,s.r),Math.sqrt(280*Math.max(0,s.height)));
   const bounded=clamp(v,-down,up);v=s.velocity+clamp(bounded-s.velocity,-140*dt,140*dt);let h=s.height+v*dt;
   if(h<0){s.impact=Math.max(s.impact,Math.min(1,Math.abs(v)/12));h=0;v=0;}if(h>5.35){h=5.35;v=Math.min(0,v);this.hardContacts++;}
   if(target<.005&&h<.006&&Math.abs(v)<.20){h=0;v=0;}
   s.spectrumHeight=h;s.spectrumVelocity=v;
   if(this.bounceBlend>0){
    const bounceHeight=this.bounce.height(s.r);
    h=mix(h,bounceHeight,this.bounceBlend);v=(h-previousHeight)/dt;
    s.target=mix(target,bounceHeight,this.bounceBlend);
   }
   s.impact*=Math.exp(-dt*12);this.maxObserved=Math.max(this.maxObserved,h);this.maxSpeed=Math.max(this.maxSpeed,Math.abs(v));this.maxAcceleration=Math.max(this.maxAcceleration,Math.abs(v-previousVelocity)/dt);s.height=h;s.velocity=v;
  }
  if(this.shared){
   for(const ring of this.rings){const first=this.states[ring[0]];for(let k=1;k<ring.length;k++){
    const s=this.states[ring[k]];s.height=first.height;s.velocity=first.velocity;s.spectrumHeight=first.spectrumHeight;s.spectrumVelocity=first.spectrumVelocity;s.target=first.target;s.impact=first.impact;
   }}
  }else if(chaos<.001&&this.tick%120===0){
   this.shared=this.rings.every(ring=>{const first=this.states[ring[0]];return ring.every(i=>Math.abs(this.states[i].spectrumHeight-first.spectrumHeight)<.00001&&Math.abs(this.states[i].spectrumVelocity-first.spectrumVelocity)<.00001);});
  }
  let maxH=0,totalH=0,exposed=0;
  if(this.shared){for(const i of this.ringIndices){const h=this.states[i].height;if(h>maxH)maxH=h;totalH+=h*this.ringWeights[i];exposed+=Math.max(0,h-.20)*this.ringWeights[i];}}
  else{for(let i=0;i<this.states.length;i++){const h=this.states[i].height;if(h>maxH)maxH=h;totalH+=h;exposed+=Math.max(0,h-.20);}}
  this.maxHeight=maxH;this.totalHeight=totalH;this.totalExposedLength=exposed;
  if(mode==='spectrum'&&Math.abs(angleDelta)<.00001)this.twist=0;
  this.time+=dt;this.tick++;
 }
 get meanHeight(){return(this.totalHeight||0)/this.states.length;}
 stats(){let maxHeight=0,moving=0,mean=0;for(const s of this.states){maxHeight=Math.max(maxHeight,s.height);mean+=s.height;if(s.height>.01||Math.abs(s.velocity)>.05)moving++;}return{maxHeight,totalHeight:mean,totalExposedLength:this.totalExposedLength||0,meanHeight:mean/this.states.length,moving,hardContacts:this.hardContacts,maxObserved:this.maxObserved,maxSpeed:this.maxSpeed,maxAcceleration:this.maxAcceleration,mode:this.params.mode,time:this.time};}
}
return{Dynamics,clamp,mix,smooth,noise,field};
});
