'use strict';
// One field per coil. Cars keep their physics bodies, hit tests and score values.
const canPull=c=>!c.boss&&(c.id<15||c.id===18||c.id===19);
function lockPack(a,r,rank){
 const ahead=cars.filter(c=>!c.hit&&c.s-r.s>3&&c.s-r.s<rank.range+40)
  .sort((p,q)=>p.s-q.s||abs(p.x-r.x)-abs(q.x-r.x));
 for(let i=0;i<ahead.length-1;i++){
  const first=ahead[i],dist=first.s-r.s;
  if(dist>rank.range)return;
  if(dist<8||!canPull(first))continue;
  const slab=Math.floor(first.s/100)*100,parts=[];
  let length=0,extent=0,limit=slab+79;
  for(let j=i;j<ahead.length;j++){
   const c=ahead[j];
   if(c.s>slab+80)break;
   if(!canPull(c)||parts.length>=rank.count||c.s-first.s>38){
    if(c.s!==parts.at(-1)?.s)limit=min(limit,c.s-c.w-.65);
    break
   }
   const depth=c.w+.24;
   parts.push({c,x:c.x,s:c.s,yaw:c.yaw,offset:length+depth});
   extent=max(extent,c.L*.5);length+=2*depth
  }
  if(parts.length<2)continue;
  // Stagger axles longitudinally before closing the lateral gap. Keep the pack
  // on one continuous piece of road and clear of neighboring traffic.
  const prev=ahead[i-1];
  const back=max(slab+.3,r.s+4,prev?prev.s+prev.w+.55:0);
  const start=min(first.s-parts[0].offset,limit-length);
  if(start<back)continue;
  const f=a.field={parts,start,from:r.s,extent,u:0,x:r.x,live:parts.length};
  for(const part of parts){part.c.field=f;part.c.sway=0}
  ping(548);return
 }
}
function releasePack(a){
 for(const {c} of a.field.parts)if(c.field===a.field){c.field=null;c.baseX=c.x}
 a.field=null
}
function pullTraffic(a,r,dt,mag){
 const rank=pullRanks[a.mods.pull1];if(!rank)return;
 if(a.field){
  const f=a.field;
  f.live=0;
  for(const {c} of f.parts)if(!c.hit&&c.used&&c.field===f&&c.s>r.s-3)f.live++;
  if(f.live<2)releasePack(a)
 }
 if(!a.field){
  if(r.s<(a.nextPull||0))return;
  a.nextPull=r.s+1;lockPack(a,r,rank);
  if(!a.field)return
 }
 const f=a.field;
 f.u=clamp((r.s-f.from)/max(1,f.start-f.from-4));
 const close=smooth(.17,.97,f.u),gather=smooth(0,.64,f.u);
 const edge=max(.1,floorHalf*roadFactor()-f.extent);
 f.x=mix(f.x,clamp(r.x,-edge,edge),1-exp(-dt*(5+mag*2+a.mods.pull1)));
 for(const {c,x,s,yaw,offset} of f.parts){
  if(c.hit||c.field!==f)continue;
  c.x=mix(x,f.x,close);c.s=mix(s,f.start+offset,gather);
  c.root.rotation.y=c.yaw=yaw*(1-gather)
 }
}
function breakPack(a,c){
 const f=a.field;
 if(!f||c.field!==f||f.u<.93)return;
 releasePack(a);
 let n=1;
 for(const {c:other} of f.parts)if(other!==c&&!other.hit&&other.used&&!a.fatal){
  obliterate(other,other.x,'pull');n++
 }
 if(n>1){
  wildLabel(a,'磁场连破 ×'+n);ping(864)
 }
}
// The existing single-car magnet can steer a wide row without stacking
// its models on top of one another. The new field takes over once locked.
function shiftRow(row,r,amount){
 let left=Infinity,right=-Infinity,nearest=Infinity;
 for(const c of row)if(!c.hit&&!c.field){
  left=min(left,c.x-c.L*.5);right=max(right,c.x+c.L*.5);
  if(abs(c.x-r.x)<abs(nearest-r.x))nearest=c.x
 }
 const edge=floorHalf*roadFactor()+.54;
 const dx=clamp((r.x-nearest)*amount,-edge-left,edge-right);
 for(const c of row)if(!c.hit&&!c.field){
  c.baseX=c.x+=dx;c.root.position.x=c.x
 }
}
