"use strict";
// Anchor the mascot at its paws and keep its proportions on every canvas.
function drawIcePup(ctx,pup,x,feet,width){
  const height=width*pup.naturalHeight/pup.naturalWidth;
  ctx.drawImage(pup,x-width*.5,feet-height,width,height);
}
function IceRink(canvas,film=false) {
  const c=canvas.getContext("2d"), ice=document.getElementById("ice");
  const pup=document.getElementById("icePup");
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  let W,H,portrait,unit,base,keysX,boardY,line,span,near,block,travel,topbar,titleBottom;
  const title=document.querySelector("#home h1");
  function measureTitle(){titleBottom=title.getBoundingClientRect().bottom-canvas.getBoundingClientRect().top}
  if(!film)title.querySelector("img").addEventListener("load",measureTitle);
  const mist=[],particles=[],motion=new Array(8).fill(0),flash=[0,0,0,0];
  const drag=new Array(8).fill(0),direction=new Array(8).fill(0);
  const touch=film||matchMedia("(pointer: coarse)").matches;
  const still=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for(let i=0;i<64;i++) mist.push([Math.random(),Math.random(),.5+Math.random()*1.6,Math.random()*6]);
  let last=0,now=0,dt=0,pupX=0,wiggle=0,feedback=null;
  const tiles=new Map();
  // Some offline WebViews assign a different origin to each bundled image.
  // Probe on a disposable canvas so export never depends on an unreadable texture.
  const safeImages=new Map();
  function readable(img){
    if(!img.naturalWidth)return false;
    if(!film)return true;
    if(!safeImages.has(img)){
      const probe=document.createElement("canvas");probe.width=probe.height=1;
      try{
        const p=probe.getContext("2d");
        p.drawImage(img,0,0,1,1);p.getImageData(0,0,1,1);safeImages.set(img,true);
      }catch(e){safeImages.set(img,false)}
    }
    return safeImages.get(img);
  }
  function tile(shape,style){
    if(!film&&!ice.naturalWidth)return null;
    const id=shape+8*style;
    if(tiles.has(id))return tiles.get(id);
    const face=document.createElement("canvas");face.width=face.height=256;
    const x=face.getContext("2d");
    if(readable(ice))x.drawImage(ice,shape%4*256,Math.floor(shape/4)*256,256,256,0,0,256,256);
    else{
      x.beginPath();x.moveTo(9,45);x.lineTo(35,9);x.lineTo(214,5);x.lineTo(246,37);
      x.lineTo(249,211);x.lineTo(221,245);x.lineTo(40,249);x.lineTo(6,220);x.closePath();
      x.fillStyle="#adeaff";x.fill();x.strokeStyle="#f7ffff";x.lineWidth=11;x.stroke();
    }
    const tint=x.createLinearGradient(10,8,118,256);
    const palette=[
      ["#f3feff","#b8efff","#66c4e8"],
      ["#d6fcff","#80daff","#248ee9"],
      ["#fffad1","#ffdc67","#ffae16"]
    ][style];
    tint.addColorStop(0,palette[0]);tint.addColorStop(.58,palette[1]);tint.addColorStop(1,palette[2]);
    x.globalCompositeOperation="source-atop";x.globalAlpha=style===2?.78:.46;
    x.fillStyle=tint;x.fillRect(0,0,256,256);
    // Keep frost and internal cracks visible over the lane color.
    x.globalCompositeOperation="overlay";x.globalAlpha=.58;
    if(readable(ice))x.drawImage(ice,shape%4*256,Math.floor(shape/4)*256,256,256,0,0,256,256);
    else{x.fillStyle="white";x.fillRect(24,23,202,17);x.fillRect(24,40,13,137)}
    const shadow=document.createElement("canvas");shadow.width=shadow.height=288;
    const s=shadow.getContext("2d");
    s.drawImage(face,20,25);
    s.globalCompositeOperation="source-in";s.fillStyle=style===2?"#b56a1b":"#235577";s.fillRect(0,0,288,288);
    s.globalCompositeOperation="source-over";s.drawImage(face,16,16);
    tiles.set(id,shadow);return shadow;
  }
  function drawSheet(face,x,y,w,h,angle){
    if(!face)return;
    c.save();c.translate(x,y);c.rotate(angle);
    c.drawImage(face,-w*.5625,-h*.5625,w*1.125,h*1.125);
    c.restore();
  }
  function resize(song) {
    const ratio=film?1.5:Math.min(2,window.devicePixelRatio||1);
    W=film?360:canvas.clientWidth; H=film?640:canvas.clientHeight; portrait=W<=H;
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    unit=portrait?W*.12:Math.min(W/10.95,H*.138);
    base=H*(portrait?.555:.55);
    measureTitle();
    keysX=W/2-unit*(portrait?4:3.03);pupX=keysX+unit*2.4;
    topbar=film?80:document.getElementById("topbar").getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
    boardY=Math.max(topbar+H*.012,H*.125);
    line=H*.816;span=line-boardY;
    near=Math.min(W*.98,H*.73,660);
    block=Math.min(near*.216,H*.118);
    travel=Math.max(1.35,Math.min(2.35,song.seconds*3.65));
    particles.length=0;
  }
  function text(str,x,y,size,color="#fff",stroke="#104c91",angle=0){
    c.save();c.translate(x,y);c.rotate(angle);
    c.font="1000 "+size+'px "Arial Rounded MT Bold","Arial Black","Microsoft YaHei","PingFang SC",sans-serif';
    c.lineWidth=size*.21;c.lineJoin="round";c.textAlign="center";c.textBaseline="middle";
    c.strokeStyle=stroke;c.fillStyle=color;
    c.strokeText(str,0,size*.045);c.fillText(str,0,0);c.restore();
  }
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function polygon(points,color,outline="",width=1){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();c.fillStyle=color;c.fill();
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke()}
  }
  function star(x,y,r,color){
    polygon([[x-r,y],[x-r*.2,y-r*.2],[x,y-r*1.45],[x+r*.2,y-r*.2],[x+r,y],[x+r*.2,y+r*.2],[x,y+r*1.45],[x-r*.2,y+r*.2]],color);
  }
  function sparkle(x,y,w=block,hot=false,label=""){
    const colors=hot?["#fff","#ffca2b","#fff4a0"]:["#fff","#64f8ff","#bcfbff"];
    if(!still)for(let i=0;i<12;i++){
      particles.push({x,y,vx:(Math.random()-.5)*w*3.6,vy:-w*(.4+Math.random()*2.5),s:(.025+Math.random()*.065)*w,
        t:.35+Math.random()*.27,color:colors[i%3],spin:i*.8});
    }
    if(label)particles.push({x,y,vy:-w*.68,vx:w*.19,t:.64,s:Math.max(19,w*.5),label});
    if(particles.length>210)particles.splice(0,particles.length-210);
  }
  function frame(clock){
    dt=clamp(clock-last,0,.048);last=clock;now=clock;
    c.clearRect(0,0,W,H);
    if(film){
      const lake=document.getElementById("movieLake");
      if(readable(lake))c.drawImage(lake,0,0,W,H);
      else{
        const sky=c.createLinearGradient(0,0,0,H);
        sky.addColorStop(0,"#0472cb");sky.addColorStop(.48,"#aeefff");sky.addColorStop(1,"#278dc8");
        c.fillStyle=sky;c.fillRect(0,0,W,H);
        polygon([[0,201],[60,136],[110,176],[198,104],[273,180],[317,130],[360,172],[360,213],[0,213]],"#e3fbff");
      }
    }
    for(const [a,b,s,p] of mist){
      const x=W*a+12*Math.sin((still?0:clock*.59)+p),y=((H+8)*b+(still?0:clock*12*s))%(H+8)-4;
      if(y<H*.58) oval(x,y,s,s,"#ffffffb5");
      else {
        const size=still?.3:Math.max(0,Math.sin(clock*1.4+p*1.7))**8;
        if(size>.01)star(W*a,H*(.58+.41*b),s*3*size,"#ffffffdc");
      }
    }
  }
  function effects(){
    for(let i=particles.length-1;i>=0;i--){
      const a=particles[i];a.x+=dt*a.vx;a.y+=dt*a.vy;a.t-=dt;
      if(a.t<0){particles.splice(i,1);continue}
      c.save();c.globalAlpha=Math.min(1,a.t*4);
      if(a.label)text(a.label,a.x,a.y,a.s,"#fff399","#1d65b5",-.24);
      else {
        a.vy+=dt*H*1.05;
        c.translate(a.x,a.y);c.rotate(a.spin+a.t*6);star(0,0,a.s,a.color);
      }
      c.restore();
    }
  }
  function freeIndex(x,y,continueDrag=false){
    if(x<keysX-.16*unit || x>keysX+8.16*unit)return -1;
    if(!continueDrag && (y<base-unit*(portrait?1.7:1.4) || y>base+.37*unit))return -1;
    return clamp(Math.floor((x-keysX)/unit),0,7);
  }
  function freeHit(index){
    wiggle=.28;motion[index]=1;
    sparkle(keysX+(index+.5)*unit,base-unit*1.5,unit,false,index%2?"♫":"♪");
  }
  function conductor(held){
    if(!pup.naturalWidth)return;
    const u=unit,s=still?0:now;
    const x0=keysX+u*.05;
    const target=held.size?[...held].pop():1.9;
    const ratio=pup.naturalWidth/pup.naturalHeight;
    // The lower paw rests on the top edge of the foreground ice keys.
    const keyUnderPaw=clamp((pupX-x0)/u-.5,0,7);
    const by=base-(portrait?u*(1.11-keyUnderPaw*.037):0);
    const available=by-Math.max(H*.29,titleBottom+9);
    const bw=portrait?Math.min(u*4.38,Math.max(u,available*ratio)):Math.min(u*2.5,x0*.96);
    const bh=bw/ratio;
    wiggle=Math.max(0,wiggle-dt);
    const goal=clamp(x0+u*(target+.45),bw*.54,W-bw*.54);
    pupX+=(goal-pupX)*Math.min(1,dt*9);
    const bx=portrait?pupX:x0-bw*.464+u*.04*Math.sin(s*1.55);
    c.save();c.translate(bx,by);
    oval(-bw*.06,0,bw*.37,bh*.046,"#006ea645");
    c.rotate(Math.sin(s*2.2)*.019+(still?0:Math.sin(wiggle*12)*.059));
    if(!portrait){
      c.save();c.scale(1,-.44);c.globalAlpha=.112;
      drawIcePup(c,pup,0,0,bw);c.restore();
    }
    drawIcePup(c,pup,0,bh*.011*Math.sin(s*3),bw);
    c.restore();
    for(let i=0;i<3;i++){
      const side=bx>W*.5?-1:1;
      const gap=Math.min(bw*.26,(Math.max(bx,W-bx)-bw*.56)/2);
      const nx=portrait?bx+side*(bw*.47+gap*i):bx+bw*(.21*i-.36);
      let ny=by-bh*(portrait?.86+.125*Math.sin(i*1.93):1.16+.09*Math.sin(i*1.5)) + Math.sin(s*2+i)*bh*.044;
      if(portrait)ny=Math.max(ny,titleBottom+bh*.15+5);
      text(i===1?"♫":"♪",nx,ny,bh*(i===1?.21:.15),["#ff6c68","#138efb","#ffba1c"][i],"#fff",[-.28,.24,-.12][i]);
    }
  }
  function home(held,hands){
    const u=unit,s=still?0:now;
    conductor(held);
    for(let i=0;i<8;i++){
      const down=held.has(i);
      motion[i]=Math.max(0,motion[i]-dt*3.3);
      let delta=0,dx=0;
      if(down)for(const h of hands.values())if(h.key===i){
        delta=clamp((h.startY-h.y)/u,-.49,portrait?.85:.63);
        dx=clamp((h.x-h.startX)/u,-.22,.22);
      }
      const targetY=down?.17+Math.sin(s*17)*.018+delta:motion[i]*.23;
      drag[i]+=(targetY-drag[i])*Math.min(1,dt*23);
      direction[i]+=(dx-direction[i])*Math.min(1,dt*18);
      const lift=drag[i];
      const w=u*(down?1.01:.977),h=u*((portrait?1.23:1.045)-i*.037);
      const x=keysX+u*(i+.5+direction[i]),y=base-u*lift;
      const face=tile(i,0);
      const angle=[-.061,.047,-.035,.028,-.042,.045,-.056,.031][i]+direction[i]*.67;
      if(lift>.028){
        polygon([[x-w*.37,y-h*.17],[x+w*.37,y-h*.17],[x+w*.49,base+u*.14],[x-w*.49,base+u*.14]],"#e7ffff8f");
        for(let j=-2;j<=2;j++)oval(x+w*.17*j,base-u*lift*.5,u*(j%2?.021:.009),u*lift*(.67+.15*Math.cos(s*12+j*2)),"white");
      }
      c.save();c.translate(x,y);c.scale(1,-.30);c.globalAlpha=.13;
      drawSheet(face,0,-h/2,w,h,angle);c.restore();
      drawSheet(face,x,y-h/2,w,h,angle);
      text(["Do","Re","Mi","Fa","Sol","La","Si","Do"][i],x,y-h*.466,w*(i===4?.31:.34),"#145382","#f3ffff",angle);
      if(i===7)oval(x,y-h*.76,w*.039,w*.039,"#165e98");
      const pulse=Math.max(0,Math.cos(s*1.9-i*1.64))**8;
      if(pulse>.05)star(x-w*.31,y-h*.84,u*.141*pulse,"#fff");
    }
  }
  // Perspective projection at the same timestamp used for hit testing.
  const widthAt=p=>near*(.72+.28*p);
  const xpos=(lane,p)=>W/2+(lane-1.5)*widthAt(p)/4;
  const yAt=p=>boardY+span*(.76*p+.24*p*p);
  const laneAt=(x,y)=>{
    const p=clamp((y-boardY)/span,0,1.15);
    const u=(x-W/2)/widthAt(p)+.5;
    if(u<-.045||u>1.045||y<boardY)return -1;
    return clamp(Math.floor(u*4),0,3);
  };
  function panel(l,r,a,b,fill,stroke="",edge=1){
    polygon([[xpos(l,a),yAt(a)],[xpos(r,a),yAt(a)],[xpos(r,b),yAt(b)],[xpos(l,b),yAt(b)]],fill,stroke,edge);
  }
  function hit(lane,what,hot=false){
    const good=what!=="漏掉了"&&what!=="踩空了"&&what!=="松早了";
    flash[lane]=good?1:-1;
    feedback={what,time:.55,good,hot};
    if(good)sparkle(xpos(lane,1),line,block,hot);
  }
  function play(run,t,ready,count){
    const {song,combo}=run, w=near/4;
    const font=Math.min(H*.032,W*.057,31);
    const space=(W-near)/2;
    const hasSide=space>block*1.98;
    const sideX=space*.63;
    if(hasSide&&readable(pup)){
      const bw=Math.min(space*.78,block*2.14);
      const phase=still?0:Math.sin((ready?now*.56:t/song.seconds)*Math.PI*2);
      const x=space-bw*.57+bw*.024*phase, y=line+block*.43;
      oval(x-bw*.06,y,bw*.37,bw*.045,"#087ba34a");
      c.save();c.translate(x,y-Math.max(phase,0)*bw*.045);
      c.rotate(phase*.029);drawIcePup(c,pup,0,0,bw);c.restore();
    }
    const bg=c.createLinearGradient(0,boardY,0,H);
    bg.addColorStop(0,"#1866b890");bg.addColorStop(.47,"#1268a6cc");bg.addColorStop(1,"#0461bad8");
    panel(-.52,3.52,0,1.4,bg,"#edffffeb",4);
    for(let i=0;i<4;i++){
      const a=Math.max(0,Math.abs(flash[i])-dt*3.4);
      flash[i]=a*Math.sign(flash[i]);
      panel(i-.5,i+.5,0,1.35,i%2?"#72dfff28":"#ffffff22","#f8ffff87",1.5);
      panel(i-.5,i+.5,.875,1.123,"#e4fcff45","#fff8",1.6);
      if(a>0)panel(i-.5,i+.5,.28,1.19,flash[i]>0?"rgba(255,255,243,"+a*.64+")":"rgba(255,64,69,"+a*.8+")");
    }
    c.save();
    c.beginPath();c.rect(0,boardY,W,H-boardY);c.clip();
    for(let i=0;i<=song.length/song.seconds;i++){
      const p=1-(i*song.seconds-t)/travel;
      if(p>0&&p<1.22)panel(-.49,3.49,p,p+.003,"#c4f7ff6a");
    }
    panel(-.56,3.56,.993,1.008,"#fff","#87faff",1.5);
    for(let i=0;i<4;i++){
      const x=xpos(i,1);
      oval(x,line,w*.305,block*.465,"#e8fbff68");
      text(touch?"✦":"DFJK"[i],x,line,block*.47,"#fff","#358bc5");
    }
    for(let i=song.notes.length-1;i>=run.cursor;i--){
      const n=song.notes[i],active=run.hold&&run.hold.n===n;
      const p=active?1:1-(n.time-t)/travel;
      if(p<-.19||p>1.29)continue;
      c.globalAlpha=clamp((p+.045)*6,.05,1);
      const size=block*widthAt(p)/near,wide=widthAt(p)*.205;
      const y=yAt(p)+(active?run.hold.slide*size:0);
      const x=clamp(xpos(n.lane,p)+(active?run.hold.shift*w:0),wide/2+2,W-wide/2-2);
      if(n.hold){
        const tail=1-(n.time+n.hold-t)/travel;
        panel(n.lane-.27,n.lane+.27,tail,p,"#ffb620cb","#fff5c6",3);
        panel(n.lane-.12,n.lane+.12,tail,p,"#fff8a479");
        for(let j=tail+.065;j<p-.04;j+=.115){
          if(j<-.1)continue;
          const tx=xpos(n.lane,j),ty=yAt(j),d=size*.145;
          polygon([[tx-d,ty-d*.5],[tx,ty],[tx+d,ty-d*.5],[tx+d,ty],[tx,ty+d*.5],[tx-d,ty]],"#fffbed");
        }
      }
      if(active){
        star(x+wide*.42,y+size*.32,size*(.16+.08*Math.sin(38*now)),"#fff9af");
        for(let k=0;k<10;k++){
          const r=(now*3+k*.18)% .5;
          oval(x+Math.sin(k*4)*wide*.42,y+size*(.36+r),size*.022,size*(.2-r*.36),"#ffffffbc");
        }
      }
      const shape=Math.abs(n.pitch*3+n.lane)%8;
      const angle=(shape-3.5)*.022+(active?run.hold.shift*.5:0);
      drawSheet(tile(shape,n.hold?2:1),x,y,wide,size,angle);
      const label=n.hold?(active?"↔":"搓"):"♪";
      text(label,x,y,size*(n.hold?.43:.54),n.hold?"#a34508":"#0061aa","#fff",angle);
      c.globalAlpha=1;
      if(ready && !i){
        const b=y-size*.84+4*Math.cos(now*6);
        text(touch?"点我":"按 "+"DFJK"[n.lane],x,b,size*.36,"#fff595","#0d4487");
        polygon([[x-7,b+size*.25],[x+7,b+size*.25],[x,b+size*.36]],"#fff595");
      }
    }
    c.restore();
    if(ready){
      text(touch?"冰块到线时，点对应的列":"冰块到线时，点击或按键",W/2,boardY+font*1.35,font,"#fff","#0755a5");
    }else if(count){
      text(String(count),W/2,H*.41,block*1.02,"#fff195","#0859ad");
    }else{
      const fx=hasSide?sideX:W/2,fy=hasSide?line-block*2.56:boardY;
      if(combo>1)text(combo+" 连击",fx,fy+font*1.12,font*1.12,"#fff","#104484");
      if(feedback && (feedback.time-=dt)>0){
        const a=feedback.time;
        c.save();c.globalAlpha=Math.min(a*5,1);
        text(feedback.what,fx,fy+font*(2.34+a*.91),font*1.18,feedback.good?"#fff27e":"#fff",feedback.good?"#b96c04":"#d64959",-.06);
        c.restore();
      }
    }
    const help=run.hold ? (run.hold.bonus?"搓冰加分！按到冰尾滑过":
      (typeof run.hold.id==="string"?"长按到尾 · 同时按空格加分":"按住来回搓，直到冰尾滑过")) :
      (touch?"蓝冰轻点 · 金冰按住搓":"D  F  J  K   轻点蓝冰 · 长按金冰");
    if(!film)text(help,W/2,H*.949,Math.min(font*.85,w*.19),"white","#0b558e");
  }
  return {resize,frame,home,freeHit,freeIndex,play,laneAt,hit,effects,readable,
    laneSize:()=>near/4,keySize:()=>unit,reset(){
      feedback=null;flash.fill(0);particles.length=0;
      wiggle=0;motion.fill(0);drag.fill(0);direction.fill(0);
    }};
}
