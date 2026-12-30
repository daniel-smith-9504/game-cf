(function () {
"use strict";
/* Procedural idle expressions for the original unmodified 512px paper sprite. */
const NS='http://www.w3.org/2000/svg';
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(x,n)=>((x%n)+n)%n;
const unit=x=>{x=cap(x,0,1);return x*x*(3-2*x)};
function sampleIdleFace(face,ms,phase=true){
 if(!face || face.keep)return 0;
 const t=mod(ms+(phase?(face.phaseMs||0):0),face.periodMs);
 let k=0;
 for(const [at,len] of face.blinks){
  const u=t-at;if(u<0||u>len)continue;
  k=Math.max(k,u<len*.27?unit(u/(len*.27)):u<=len*.64?1:unit((len-u)/(len*.36)));
 }
 return k;
}
function tag(n,props={}){
 const el=document.createElementNS(NS,n);
 for(const [k,v] of Object.entries(props))el.setAttribute(k,String(v));
 return el;
}
let faceSeq=0;
function createIdleFace(face){
 if(!face||face.keep)return null;
 const id='paperface'+(++faceSeq);
 const svg=tag('svg',{viewBox:'0 0 512 512','aria-hidden':'true',class:'face-overlay',focusable:'false'});
 const def=tag('defs');svg.append(def);
 const eyeStates=[];
 for(const [i,p] of (face.eyes||[]).entries()){
  const k=id+'eye'+i, mask=tag('clipPath',{id:k});
  mask.append(tag('ellipse',{cx:0,cy:0,rx:p.rx,ry:p.ry}));def.append(mask);
  const e=tag('g',{transform:'translate('+p.x+' '+p.y+') rotate('+(p.angle||0)+')'});
  const inside=tag('g',{'clip-path':'url(#'+k+')'});
  const lid=tag('rect',{x:-p.rx-1,y:-p.ry-1,width:2*p.rx+2,height:0,fill:p.lid});
  const fold=tag('path',{d:'M '+(-p.rx*.91)+' '+(p.ry*.14)+' Q 0 '+(p.ry*.70)+' '+(p.rx*.91)+' '+(p.ry*.11),fill:'none',stroke:p.line,'stroke-width':cap(p.ry*.27,1.6,4.1),'stroke-linecap':'round',opacity:0});
  inside.append(lid,fold);e.append(inside);svg.append(e);eyeStates.push({p,lid,fold});
 }
 let mouth=null;
 if(face.mouth){
  const p=face.mouth,k=id+'mouth',mask=tag('clipPath',{id:k});
  mask.append(tag('ellipse',{cx:0,cy:0,rx:p.rx,ry:p.ry}));def.append(mask);
  const group=tag('g',{transform:'translate('+p.x+' '+p.y+') rotate('+(p.angle||0)+')',opacity:0});
  const inside=tag('g',{'clip-path':'url(#'+k+')'});
  const skin=tag('ellipse',{cx:0,cy:0,rx:p.rx,ry:p.ry,fill:p.lid,'fill-opacity':.97});
  const pout=tag('path',{d:'M '+(-p.rx*.83)+' 0 Q 0 '+(p.ry*.85)+' '+(p.rx*.79)+' '+(-p.ry*.23),stroke:p.line,'stroke-width':cap(p.ry*.37,1.8,4.2),'stroke-linecap':'round',fill:'none'});
  inside.append(skin,pout);group.append(inside);svg.append(group);mouth={group,p,pout};
 }
 let gl=null;
 if(face.glint){
  const p=face.glint,k=id+'glint',mask=tag('clipPath',{id:k});
  mask.append(tag('ellipse',{cx:0,cy:0,rx:p.rx,ry:p.ry}));def.append(mask);
  const g=tag('g',{transform:'translate('+p.x+' '+p.y+') rotate('+(p.angle||0)+')'});
  const line=tag('path',{d:'M -9 9 L 2 -11 M -4 12 L 7 -8',stroke:p.color,'stroke-width':3.6,'stroke-linecap':'round',opacity:0,'clip-path':'url(#'+k+')'});
  g.append(line);svg.append(g);gl=line;
 }
 let prev=-1;
 return {svg,render(k){
  k=Math.round(cap(k,0,1)*32)/32;if(k===prev)return;prev=k;
  svg.dataset.faceState=k===0?'rest':k>=.85?'closed':'moving';svg.style.visibility=k===0?'hidden':'visible';
  for(const {p,lid,fold} of eyeStates){
   lid.setAttribute('height',(2*p.ry+2)*k);
   fold.setAttribute('opacity',cap((k-.54)*2.2,0,1));
  }
  if(gl){gl.setAttribute('opacity',k*.78);gl.setAttribute('transform','translate('+((k-.5)*9)+' 0)');}
  if(mouth){
   mouth.group.setAttribute('opacity',k);
   const p=mouth.p, open=face.mouth.mode==='open';
   if(open){mouth.pout.setAttribute('d','M '+(-p.rx*.79)+' 0 Q 0 '+(-p.ry*.54*k)+' '+(p.rx*.77)+' '+(-p.ry*.18)+' Q 0 '+(p.ry*.67*k)+' '+(-p.rx*.79)+' 0');mouth.pout.setAttribute('fill',p.line);}
  }
 }};
}

function cueMotion(actor, range, ms) {
 const motion=actor.row.duoMotion, style=actor.img.style;
 if(!motion || !style) return;
 if(!range){
  style.translate=style.rotate=style.scale="";
  return;
 }
 const progress=(ms-range[0])/(range[1]-range[0]);
 const arc=Math.sin(Math.PI*progress);
 if(motion==="hop"){
  style.translate="0 "+Math.round(-12*arc)+"%";
  style.scale=(1-.04*arc).toFixed(3)+" "+(1+.06*arc).toFixed(3);
 }else{
  style.rotate=(Math.sin(2*Math.PI*progress)*3).toFixed(1)+"deg";
 }
}

function flockSway(ranges, position) {
 const index=ranges.findIndex(([start,end])=>position>=start && position<end);
 if(index<0) return [0,0];
 const [start,end]=ranges[index];
 const swing=Math.sin(Math.PI*(position-start)/(end-start));
 return [Math.round((index%2 ? 11 : -11)*swing), Math.round(-5*swing)];
}

// Delays follow the lead's recorded syllables or dance steps, in milliseconds.
const pastureParts = {
  meadow: {
    cowlai: { delay: 30, lean: -8, side: -3 },
    "grass-cow": { delay: 85, lean: 8, lift: 3 },
    kangaroo: { delay: 40, lean: -9, lift: 4 },
    "classmate-dog": { delay: 145, lean: -12, side: -8 }
  },
  pond: {
    "milk-frog": { delay: 55, lift: 10 },
    "cicada-seal": { delay: 140, lift: 5, lean: 7 },
    "night-heron": { delay: 230, lift: 9, lean: -5 },
    "happy-frog": { delay: 45, lift: 12 }
  },
  barn: {
    "administrator-penguin": { delay: 0, side: 7, lift: 4, lean: 7 },
    "bugles-cat": { delay: 209, lift: 3, lean: -9 },
    "crying-horse": { delay: 80, lift: 2, lean: 10 }
  }
};
const leadParts = {
  cowlai: pastureParts.meadow, kangaroo: pastureParts.meadow,
  "happy-frog": pastureParts.pond, "cicada-seal": pastureParts.pond,
  "elegant-penguin": pastureParts.barn
};

function respondToLead(actor, lead, ranges, position) {
  if (!actor.art) return;
  const part = actor.row.slug !== lead && leadParts[lead]?.[actor.row.slug];
  let pulse = 0, direction = 1;
  if (part) {
    const ms = position - part.delay;
    const index = ranges.findIndex(([lo, hi]) => ms >= lo && ms < Math.min(hi,lo+700));
    if (index >= 0) {
      const [lo, hi] = ranges[index];
      pulse = Math.sin(Math.PI * (ms-lo) / Math.min(hi-lo,700));
      if (lead === "elegant-penguin" && index % 2) direction = -1;
    }
  }
  if (pulse > 0) {
    actor.art.style.translate = Math.round((part.side || 0)*pulse*direction)+"px "+Math.round(-(part.lift || 0)*pulse)+"px";
    actor.art.style.rotate = ((part.lean || 0)*pulse*direction).toFixed(1)+"deg";
    actor.reacting = true;
  } else if (actor.reacting) {
    actor.art.style.translate = "";
    actor.art.style.rotate = "";
    actor.reacting = false;
  }
}

window.PaperFace = { create: createIdleFace, sample: sampleIdleFace, cueMotion, flockSway, respondToLead };
}());
