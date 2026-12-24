'use strict';
const zones=['海岛滑道','滨海高速','工业园区','军事基地','城市中心','巨型港口','末日废土'];
const zoneAt=d=>d<500?0:d<1000?1:d<2000?2:d<3000?3:d<5000?4:d<8000?5:6;
const ranges=[[0,1,2,3,4,5,8,9,18,19],[1,6,7,9,11,13,18],[11,12,17,24,7,13],[14,11,16,23,12,17],[20,13,12,24,11,9,16],[21,17,24,12,17,14,11],[22,25,14,15,16,12,20,21]];
const areaColors=[0xffffff,0x8e999f,0xc2b49e,0x89958c,0x98a0ad,0xa8bdbe,0xc6886d];
const sceneSets=[],trackParts=[],props=[],pickups=[],scrapPickups=[],rings=[];
const getRoadTile=(flat)=>{
 buildRoad({start:-4,end:flat?96:80,s:22},1);
 const m=roads.pop();m.visible=false;scene.remove(m);
 return m
};
const tiles=[getRoadTile(false),getRoadTile(true)];
for(let i=0;i<5;i++){
 const panel=[tiles[0].clone(),tiles[1].clone()];
 for(let m of panel){
  m.visible=false;m.children[0].material=roadMat.clone();scene.add(m)
 }
 trackParts.push(panel)
}
function scenery(z){
 if(sceneSets[z])return sceneSets[z];
 let b=new Batch(),rnd=randGen(5182+z);
 for(let s of [-1,1]){
  let x=s*4.58;
  b.box(x,.011,-39,.096,.015,82,0xfff4c9);
  for(let k=0;k<10;k++){
   const d=-k*8;
   if(z!==0)b.box(s*2.28,.012,d,.083,.018,3.65,0xfff6dd);
   if(k%2===0){
    b.box(10.13*s,6.075,d,.11,.66,2.1,black);
    for(let i=-1;i<=1;i++)b.box(9.996*s,6.08,d+i*.58,.09,.614,.24,z===3?0xff6513:yellow)
   }
  }
  if(z===1||z===4)for(let i=0;i<4;i++){
   b.rod([s*10.3,4,-i*22],[s*10.3,10,-i*22],.082,trim);
   b.rod([s*10.3,9.99,-i*22],[s*7.17,10.51,-i*22],.082,trim);
   b.box(s*7.14,10.41,-i*22,1.232,.141,.43,0xf7f2db)
  }
  if(z===2||z===5){
   let ink=z===2?yellow:railRed;
   for(let i=0;i<2;i++){
    let p=-i*47-8;
    for(let j=0;j<=1;j++)b.box(s*14,2,p-8*j,.782,33,.807,ink);
    b.box(s*14,18.32,p-3.956,1.116,1.121,10,ink);
    b.box(s*14,17.29,p-3.73,1.043,.73,29.8,ink);
    b.rod([s*14,17,p-15],[s*14,10,p-15],.079,trim);
    b.box(s*14,9.81,p-15,2.9,2.84,5.42,0x2278ae);
    for(let j=0;j<6;j++)b.box(s*13.93,2.43,p-24-j*3.18,3.9,12+rnd()*3,3.059,[railRed,0x156a81,yellow][j%3])
   }
  }
  if(z===3){
   for(let j=0;j<5;j++){
    let p=-16*j;b.box(s*12.86,3,p,2.23,16,2.52,0x5c6741);b.box(s*12.86,11.55,p,4.544,1.99,3.932,0x3b4a2e);b.box(s*12.86,11.826,p,4.557,.862,3.976,glass);
    b.rod([s*12.79,12.4,p],[s*14.51,15.74,p],.1,trim);
    b.box(s*14,14.96,p,1.378,.78,.052,railRed)
   }
  }
  if(z===4||z===6)for(let j=0;j<5;j++){
   const x=s*(16+rnd()*5),p=-j*18,h=9+rnd()*21;
   b.box(x,h/2-5,p,9.8,h+10,9.1,z===4?0x56758a:0x675448);
   for(let k=6;k<h-1;k+=1.76){
    b.box(x,k,p,9.98,.27,9.24,z===4?0x9eb1ba:0x373531);
    for(let a=0;a<4;a++)b.box(x-3.77+a*2.44,k-.84,p+4.57,1.7,.987,.086,rnd()<.33?0xffcc71:glass)
   }
   b.rod([x,h,p],[x,h+6,p],.095,black)
  }
 }
 if(z===1||z===3||z===5){
  b.box(0,15.83,-48,20.95,.656,.45,trim);
  for(let s of [-1,1])b.box(10.21*s,10.73,-48,.323,10.21,.39,trim);
  for(let x of [-7,7]){
   b.box(x,15.54,-47.655,4.21,1.96,.224,0x13493f);
   for(let a=-1;a<=1;a++)for(let k of [-1,1])b.rod([x+a*1.15,15.9,-47.48],[x+a*1.15+k*.45,15.13,-47.48],.085,0x94ffc9)
  }
 }
 const o=b.mesh(frameMat);o.castShadow=o.receiveShadow=false;return sceneSets[z]=o
}
function drawWorld(s){
 const sand=tour.type==='lab';
 trees.visible=false;roads.forEach(m=>m.visible=false);
 terrain.position.z=-s-367-111*cos(.0037*s);
 const n=Math.floor((s+4)/100);
 for(let j=0;j<5;j++){
  const i=n+j-1,a=trackParts[j],chunk=i*100;
  let tile=a[+sand];a[+!sand].visible=false;
   tile.visible=i>=0&&chunk<s+239&&chunk+100>s-22;tile.scale.x=roadFactor();
  if(!tile.visible){if(props[j])props[j].visible=false;continue}
  const z=sand?0:zoneAt(max(0,chunk+43));
  tile.position.z=-chunk;tile.children[0].material.color.setHex(areaColors[z]);tile.children[1].castShadow=chunk<s+27;
  if(!props[j]||props[j].userData.z!==z){
   if(props[j])scene.remove(props[j]);let p=scenery(z).clone();p.userData.z=z;scene.add(p);props[j]=p
  }
   props[j].visible=true;props[j].position.z=-chunk;props[j].scale.x=roadFactor()
 }
}
function pickupShape(){
 const b=new Batch(),edge=0xffa904;
 for(let k=0;k<6;k++){
  let p=a=>[.84*cos(a),.84*sin(a),0];
  b.rod(p(k*TAU/6),p((k+1)*TAU/6),.088,edge,.62,6)
 }
 b.rod([0,0,-.15],[0,0,.15],.77,0x9a4509,.34,6);
 for(let s of [-1,1]){
  for(let k=-1;k<2;k++)b.box(k*.312,.11*k,.169*s,.202,.694,.047,0xffdf4e)
 }
 let m=b.mesh();m.castShadow=false;return m
}
const supplies=[pickupShape()];
function addSupply(x,s){
 let p=scrapPickups.find(m=>!m.used);
 if(!p){
  const node=supplies[0].clone(),under=shade(2.69,1.46,.63);
  scene.add(node,under);p={node,under};scrapPickups.push(p)
 }
 Object.assign(p,{x,s,used:true});p.node.visible=p.under.visible=true;p.under.position.set(x,.025,-s);
 pickups.push(p)
}
function throwAway(p){p.used=p.node.visible=p.under.visible=false}
// Keep the base encounter stream and the density tree's extra rows independent.
// Cars face across the track, so their length (not their width) takes up a lane.
function widenRow(lead,index,guaranteed=false){
 const wide=roadFactor(),pct=Math.round((wide-1)*100);
 if(pct<10||lead.id>=15||lead.boss)return;
 const seed=(tour.rowSeed+Math.imul(index,0x85ebca6b))>>>0;
 const random=randGen(Math.imul(seed^(seed>>>16),0x7feb352d)>>>0);
 if(!guaranteed&&random()>min(1,.14+pct*.016))return;
 const three=pct>=35&&(!index||random()<.26+(pct-35)*.025);
 // The noses may overhang the flat by 54 cm. The wheels stay on level ground.
 const road=2*(floorHalf*wide+(three?.54:-.07)),space=.49,ids=[2,0,3,5,6,8,1,7,9];
 let free=road-lead.L;
 const pack=[lead];
 for(let n=three?2:1;n>0;n--){
  const fit=ids.filter(id=>models[id].L+space<=free);
  if(!fit.length)break;
  const pairs=n===2?fit.filter(id=>models[id].L+2*space+models[2].L<=free):fit;
  const choices=pairs.length?pairs:fit;
  const id=!index&&!three?2:choices[Math.floor(random()*choices.length)];
  const other=borrow(id,0,lead.s);
  const onLeft=pack.length===1?index>0&&lead.x>0:pack[0]===lead;
  if(onLeft)pack.unshift(other);else pack.push(other);
  free-=other.L+space
 }
 if(pack.length<2)return;
 const gap=space+min(.94,free*.55/(pack.length-1));
 const spare=free-(gap-space)*(pack.length-1);
 let edge=-road*.5+spare*(!index&&pack.length===2?1:random());
 for(const c of pack){
  c.row=pack;c.sway=c.yaw=0;c.x=c.baseX=edge+c.L*.5;
  c.root.rotation.y=0;c.root.position.set(c.x,.025,-c.s);
  edge+=c.L+gap
 }
}
function roadTraffic(i,first,second){
 if(roadFactor()<1.1)return;
 // Pick the guaranteed row using the *first* width upgrade. Higher ranks
 // keep this row and can widen the remaining encounters on top of it.
 const compact=[first,second].find(c=>c&&c.id<15&&c.L+models[2].L+.49<=2*floorHalf*1.1-.14);
 widenRow(first,i*2,compact===first);
 if(second)widenRow(second,i*2+1,compact===second);
 if(compact)return;
 // Long vehicles and late-game scenery may fill both main slots. Reserve a
 // compact row in the open stretch before the scanner, away from the jump.
 const s=[35,41.4].map(offset=>100*i+offset).find(s=>cars.every(c=>abs(c.s-s)>c.w+2.55));
 if(s!==undefined)widenRow(borrow(1,0,s),i*2+20001,true)
}
function unitsAt(i){
 let rnd=tour.random,z=zoneAt(i*100),set=ranges[z],base=i*100;
 let choose=()=>set[Math.floor(rnd()*set.length)],sign=()=>rnd()<.5?-1:1;
 function put(id,x,s){
  const lim=(id===15?1.1:5.15)*roadFactor();
  let m=borrow(id,clamp(x,-lim,lim),s,(rnd()-.5)*.27);
  if(z>0&&id<12&&rnd()<.48){m.sway=1.19+rnd()*.6;m.rate=1.5+rnd()*1.3}
  return m
 }
 const first=put(i===0?1:i===1?12:choose(),i===0?.18:i===1?.6:(1.35+rnd()*2.91)*sign(),base+(i===0?43:24));
 // Separate traffic slots from both the main vehicles and the jump at 80 m.
 const slots=[12,46,54,5];
 const extras=tour.traffic[i%10];
 for(let j=0;j<extras.length;j++){
  const x=(.7+rnd()*3.58)*sign();
  put(extras[j],x,base+slots[j])
 }
 if(i%10===9){
  let boss=put(15,0,base+64);boss.boss=true;boss.sway=2.45;boss.rate=.81;boss.baseX=sign()*1.36;boss.yaw=0;
  addSupply(-Math.sign(first.x)*3.61*roadFactor(),base+31);roadTraffic(i,first);return
 }
 if(i===1)put(3,-1.61,base+33);
 let second=put(i===0?8:i===1?11:choose(),i===0?-3.037:i===1?1.47:-Math.sign(first.x)*(rnd()*3.76+.49),base+(i===0?70:61));
 if(i>=3&&rnd()<.43&&first.L<6)put(choose(),first.x*-.76,base+34.42);
 if(i>=3&&rnd()<.25&&second.L<6)put(12,-second.x*.63,base+70);
 addSupply(-Math.sign(second.x)*(2.6+rnd()*1.635)*roadFactor(),base+(i?57:68));
 roadTraffic(i,first,second)
}
function trafficPlan(mods){
 const plan=Array.from({length:10},()=>[]);
 let index=0;
 // Reserve the tutorial segment. Coprime strides distribute extra vehicles evenly.
 [1,3,7,1,0,9,11].forEach((id,i)=>{
  for(let j=0;j<mods['traffic'+(i+1)];j++)plan[1+(index++*5)%9].push(id)
 });
 return plan
}
function stream(r,dt){
 const a=tour;
 for(let i=cars.length-1;i>=0;i--)if(cars[i].s<r.s-34){
  const c=cars[i];recycle(c);cars.splice(i,1);
  for(let j=movers.length-1;j>=0;j--)if(movers[j].owner===c)movers.splice(j,1)
 }
 if(a.type==='lab'){
  while(a.next<a.plan.length&&a.plan[a.next].s<r.s+102){
   let p=a.plan[a.next++];borrow(p.id,p.x,p.s)
  }
 }else while(a.next*100<r.s+166)unitsAt(a.next++);
 let mag=(a.skills.magnet||0)+(a.skin===5?2:0);
 pullTraffic(a,r,dt,mag);
 for(let c of cars){
  let dz=c.s-r.s;if(c.hit||dz< -4||dz>111)continue;
  if(c.sway)c.x=c.baseX+c.sway*sin(c.rate*r.elapsed+c.s);
  if(mag&&dz<23&&dz>0&&!c.boss&&!c.field){
   const amount=1-exp(-mag*1.4*dt);
   if(c.row){
    if(c===c.row.find(o=>!o.hit&&!o.field))shiftRow(c.row,r,amount)
   }else{c.x=mix(c.x,r.x,amount);c.baseX=c.x;c.sway=0}
  }
  c.root.position.set(c.x,floorY(c.x)+.025,-c.s)
 }
 for(let j=pickups.length-1;j>=0;j--){
  let p=pickups[j],d=p.s-r.s;
  if(d<1.07&&d> -1.22&&abs(p.x-r.x)<a.size+1+mag*.48+a.mods.salvage2){
    const iron=6+a.mods.salvage1;
    a.extraIron+=iron;a.value+=1200+a.mods.salvage4;setCombo('废铁 +'+iron)
    ping(940);vapor.dust(p.x,.026,-p.s,5)
  }else if(d>=-2.32){
   p.node.position.set(p.x,1.38+.157*sin(6*r.elapsed+p.x),-p.s);p.node.rotation.y=.5*sin(r.elapsed*3.95+p.s);continue
  }
  throwAway(p);pickups.splice(j,1)
 }
}
function clearWorld(){
 $('submission')?.remove();
 if(tour){
  for(let c of cars)recycle(c);
  cars.splice(0,cars.length,...classics);
   trackParts.flat().forEach(t=>{t.visible=false;t.scale.x=1});props.forEach(p=>{p.visible=false;p.scale.x=1});
  pickups.forEach(throwAway);pickups.length=0;terrain.position.z=-finish-31
 }
 tour=null;document.body.removeAttribute('data-tour');steel.uniforms.finishId.value=steel.uniforms.fuel.value=0;
 roll.group.scale.setScalar(1);roll.shadow.scale.set(3.35,1.32,1);roll.shadow.material.opacity=.76;
 wreckDetails.hide();
  hideEffects();$('loadout').textContent='';$('reedit').hidden=true;$('resultTree').hidden=true
}

